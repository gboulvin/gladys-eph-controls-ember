import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEVICE_FEATURE_TYPES } from '@gladysassistant/integration-sdk';
import { buildDevice } from '../src/devices/thermostat.js';
import { clampTarget } from '../src/zones.js';
import { createService, rawZone } from './helpers.js';

test('Gladys accepts the discovery payload, one device per zone', async () => {
  const { gladys, service } = await createService([
    rawZone(),
    rawZone({ mac: 'AA:BB:CC:02', name: 'Bedroom' }),
  ]);
  await gladys.publishDiscoveredDevices(await service.discover());
  assert.equal(gladys.fake.discoveredDevices.length, 2);
});

test('every feature carries the columns Gladys needs to create it', async () => {
  const { gladys, service } = await createService([rawZone()]);
  const [zone] = [...(await service.refresh())];
  for (const feature of buildDevice(gladys, zone).features) {
    assert.ok(feature.name, 'name');
    assert.ok(Number.isFinite(feature.min) && Number.isFinite(feature.max), 'min/max');
    assert.ok(feature.min <= feature.max);
    assert.equal(typeof feature.read_only, 'boolean');
    assert.equal(typeof feature.has_feedback, 'boolean');
  }
});

test('the external id comes from the MAC address, not the zone name', async () => {
  const { gladys } = await createService([]);
  const a = buildDevice(gladys, {
    mac: 'AA:BB',
    name: 'One',
    currentTemperature: 0,
    targetTemperature: 0,
  });
  const b = buildDevice(gladys, {
    mac: 'AA:BB',
    name: 'Renamed',
    currentTemperature: 0,
    targetTemperature: 0,
  });
  assert.equal(a.external_id, b.external_id);
});

test('refresh publishes the four states of each zone', async () => {
  const { gladys, service } = await createService([rawZone()]);
  await service.refresh();
  const states = gladys.fake.states;
  assert.equal(states.length, 4);
  assert.ok(states.some((s) => s.state === 19));
  assert.ok(states.some((s) => s.state === 21));
});

test('commands go to the client and the new state is published', async () => {
  const { gladys, service, state } = await createService([rawZone()]);
  await service.refresh();
  const device = (await service.discover())[0];
  const target = device.features.find(
    (f) => f.type === DEVICE_FEATURE_TYPES.THERMOSTAT.TARGET_TEMPERATURE,
  );
  const mode = device.features.find((f) => f.type === DEVICE_FEATURE_TYPES.THERMOSTAT.MODE);
  const boiler = device.features.find(
    (f) => f.type === DEVICE_FEATURE_TYPES.THERMOSTAT.OPERATING_STATE,
  );
  await service.setValue(device, target, 22.3);
  await service.setValue(device, mode, 3);
  assert.deepEqual(state.calls, [
    ['target', 'AA:BB:CC:01', 22.5],
    ['mode', 'AA:BB:CC:01', 3],
  ]);
  assert.equal(gladys.fake.states.at(-2).state, 3);
  await assert.rejects(service.setValue(device, boiler, 1), /read-only/);
  await assert.rejects(service.setValue(device, mode, 9), /Unsupported mode/);
  service.stop();
});

test('clampTarget keeps half degrees within the accepted range', () => {
  assert.equal(clampTarget(1), 5);
  assert.equal(clampTarget(40), 32);
  assert.equal(clampTarget(20.26), 20.5);
  assert.throws(() => clampTarget('abc'), /Invalid temperature/);
});

test('target_reached fires once, on the edge, and mode_changed on a new mode', async () => {
  const { gladys, service, state } = await createService([rawZone({ current: 200, target: 210 })]);
  await service.refresh();
  assert.equal(gladys.fake.sceneEvents.length, 0, 'the first read compares with nothing');
  state.zones = [rawZone({ current: 210, target: 210 })];
  await service.refresh();
  state.zones = [rawZone({ current: 215, target: 210 })];
  await service.refresh();
  assert.deepEqual(
    gladys.fake.sceneEvents.map((e) => e.key),
    ['target_reached'],
  );
  state.zones = [rawZone({ current: 215, target: 210, mode: 3 })];
  await service.refresh();
  const last = gladys.fake.sceneEvents.at(-1);
  assert.equal(last.key, 'mode_changed');
  assert.equal(last.data.mode, 'off');
});

test('trigger data only carries keys the trigger declares', async () => {
  const { readFile } = await import('node:fs/promises');
  const manifest = JSON.parse(
    await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
  );
  const { gladys, service, state } = await createService([rawZone({ current: 200, target: 210 })]);
  await service.refresh();
  state.zones = [rawZone({ current: 212, target: 210, mode: 2 })];
  await service.refresh();
  assert.equal(gladys.fake.sceneEvents.length, 2);
  for (const { key, data } of gladys.fake.sceneEvents) {
    const trigger = manifest.scene_triggers.find((t) => t.key === key);
    const declared = [...trigger.fields, ...trigger.variables].map((f) => f.key);
    for (const [name, value] of Object.entries(data)) {
      assert.ok(declared.includes(name), `${key}: data.${name} is not declared`);
      assert.notEqual(typeof value, 'object');
    }
  }
});

test('an unconfigured service has no devices and refuses to refresh', async () => {
  const { service } = await createService([]);
  await service.configure({ email: '', password: '', poll_frequency: 120 });
  assert.deepEqual(await service.discover(), []);
  await assert.rejects(service.refresh(), /not configured/);
});
