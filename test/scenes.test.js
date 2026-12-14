import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { ACTIONS } from '../src/actions.js';
import { createService, rawZone } from './helpers.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);
const outputsOf = (key) =>
  manifest.scene_actions.find((a) => a.key === key).outputs.map((o) => o.key);

test('set_boost starts a boost on the chosen zone and returns the declared outputs', async () => {
  const { gladys, service, state } = await createService([rawZone()]);
  await service.refresh();
  const device = gladys.externalIds('thermostat', 'AA:BB:CC:01').device;
  const outputs = await SCENE_ACTIONS.set_boost(service, {
    fields: { device, hours: '2', temperature: 24 },
  });
  assert.deepEqual(state.calls, [['boost', 'AA:BB:CC:01', 2, 24]]);
  assert.deepEqual(Object.keys(outputs), outputsOf('set_boost'));
  service.stop();
});

test('set_boost refuses a duration out of range, and an unknown zone', async () => {
  const { gladys, service } = await createService([rawZone()]);
  await service.refresh();
  const device = gladys.externalIds('thermostat', 'AA:BB:CC:01').device;
  await assert.rejects(
    SCENE_ACTIONS.set_boost(service, { fields: { device, hours: '5' } }),
    /1, 2 or 3/,
  );
  await assert.rejects(
    SCENE_ACTIONS.set_boost(service, { fields: { device: 'nope', hours: '1' } }),
    /Unknown/,
  );
});

test('cancel_boost sends zero hours', async () => {
  const { gladys, service, state } = await createService([rawZone()]);
  await service.refresh();
  const device = gladys.externalIds('thermostat', 'AA:BB:CC:01').device;
  const outputs = await SCENE_ACTIONS.cancel_boost(service, { fields: { device } });
  assert.deepEqual(state.calls, [['boost', 'AA:BB:CC:01', 0, undefined]]);
  assert.deepEqual(Object.keys(outputs), outputsOf('cancel_boost'));
  service.stop();
});

test('refresh_zones reads the zones and counts them', async () => {
  const { service } = await createService([rawZone(), rawZone({ mac: 'AA:BB:CC:02' })]);
  const outputs = await SCENE_ACTIONS.refresh_zones(service, { fields: {} });
  assert.deepEqual(outputs, { zones: 2 });
  assert.deepEqual(Object.keys(outputs), outputsOf('refresh_zones'));
});

test('test_connection counts the zones, in four languages', async () => {
  const { service } = await createService([rawZone()]);
  const message = await ACTIONS.test_connection(service);
  for (const lang of ['en', 'fr', 'de', 'es']) {
    assert.match(message[lang], /1/);
  }
});

test('test_connection asks for the account when it is missing', async () => {
  const { service } = await createService([]);
  await service.configure({ email: '', password: '', poll_frequency: 120 });
  assert.ok((await ACTIONS.test_connection(service)).en);
});
