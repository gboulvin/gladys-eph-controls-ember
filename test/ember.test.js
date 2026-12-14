import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EmberClient, parseZone } from '../src/ember.js';
import { rawZone } from './helpers.js';

function fakeFetch(routes) {
  const calls = [];
  const impl = async (url, init) => {
    const path = url.split('/ember-back/')[1];
    calls.push({ path, init });
    const data = routes[path];
    return {
      ok: data !== undefined,
      status: data === undefined ? 404 : 200,
      json: async () => data,
    };
  };
  impl.calls = calls;
  return impl;
}

const routes = {
  'appLogin/login': { status: 0, data: { token: 'tok', refresh_token: 'ref' } },
  'user/selectUser': { status: 0, data: { id: 42 } },
  'homes/list': { status: 0, data: [{ gatewayid: 'gw1' }] },
  'homes/detail': { status: 0, data: { homes: { productId: 'prod', uid: 'uid1' } } },
  'homesVT/zoneProgram': { status: 0, data: [rawZone()] },
};

test('parseZone converts tenths of a degree and the boiler state', () => {
  const zone = parseZone(rawZone({ current: 195, target: 215, mode: 3, boiler: 2 }));
  assert.equal(zone.currentTemperature, 19.5);
  assert.equal(zone.targetTemperature, 21.5);
  assert.equal(zone.mode, 3);
  assert.equal(zone.boilerOn, true);
});

test('getZones logs in, finds the home and reads the zones', async () => {
  const fetchImpl = fakeFetch(routes);
  const client = new EmberClient({ email: 'a@b.c', password: 'pw', fetchImpl });
  const zones = await client.getZones();
  assert.equal(zones.length, 1);
  assert.equal(zones[0].name, 'Living room');
  const login = fetchImpl.calls.find((c) => c.path === 'appLogin/login');
  assert.deepEqual(JSON.parse(login.init.body), { userName: 'a@b.c', password: 'pw' });
  const program = fetchImpl.calls.find((c) => c.path === 'homesVT/zoneProgram');
  assert.equal(program.init.headers.Authorization, 'tok');
});

test('a refused login raises an explicit error', async () => {
  const fetchImpl = fakeFetch({ ...routes, 'appLogin/login': { status: 1, data: null } });
  const client = new EmberClient({ email: 'a@b.c', password: 'bad', fetchImpl });
  await assert.rejects(client.getZones(), /login refused/);
});

test('commands are published on the MQTT broker as base64 point data', async () => {
  const published = [];
  const mqttClient = {
    publishAsync: async (topic, payload) => published.push({ topic, payload: JSON.parse(payload) }),
    endAsync: async () => {},
  };
  const client = new EmberClient({
    email: 'a@b.c',
    password: 'pw',
    fetchImpl: fakeFetch(routes),
    mqttConnect: async () => mqttClient,
  });
  await client.setTargetTemperature('AA:BB:CC:01', 21.5);
  await client.setMode('AA:BB:CC:01', 3);
  assert.equal(published[0].topic, 'prod/uid1/download/pointdata');
  assert.equal(published[0].payload.data.mac, 'AA:BB:CC:01');
  // [0, TARGET_TEMP, TEMPERATURE, 215 big-endian]
  assert.deepEqual(
    [...Buffer.from(published[0].payload.data.pointData, 'base64')],
    [0, 6, 4, 0, 215],
  );
  assert.deepEqual([...Buffer.from(published[1].payload.data.pointData, 'base64')], [0, 7, 1, 3]);
});
