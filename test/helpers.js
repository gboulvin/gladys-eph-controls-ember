import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { ZoneService } from '../src/zones.js';
import { normalizeConfig } from '../src/config.js';

// An Ember point list, temperatures in tenths of a degree.
export function rawZone({
  mac = 'AA:BB:CC:01',
  name = 'Living room',
  current = 190,
  target = 210,
  mode = 0,
  boiler = 1,
  boost = 0,
} = {}) {
  return {
    mac,
    name,
    pointDataList: [
      { pointIndex: 5, value: current },
      { pointIndex: 6, value: target },
      { pointIndex: 7, value: mode },
      { pointIndex: 8, value: boost },
      { pointIndex: 10, value: boiler },
    ],
  };
}

// A fake Ember client: answers with `state.zones`, records the commands.
export function fakeClientFactory(state) {
  return () => ({
    calls: state.calls,
    async getZones() {
      return state.zones.map((raw) => state.parse(raw));
    },
    setTargetTemperature: async (mac, value) => state.calls.push(['target', mac, value]),
    setMode: async (mac, mode) => state.calls.push(['mode', mac, mode]),
    setBoost: async (mac, hours, value) => state.calls.push(['boost', mac, hours, value]),
    close: async () => {},
  });
}

export async function createService(zones) {
  const { parseZone } = await import('../src/ember.js');
  const gladys = createFakeGladys();
  const state = { zones, calls: [], parse: parseZone };
  const service = new ZoneService(gladys, { clientFactory: fakeClientFactory(state) });
  await service.configure(normalizeConfig({ email: 'a@b.c', password: 'secret' }));
  return { gladys, service, state };
}
