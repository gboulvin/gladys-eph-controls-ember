// -----------------------------------------------------------------------------
// Zone service: owns the Ember client, reads the zones at the interval the user
// chose, publishes their states and fires the scene triggers. The device
// handlers, the scene actions and the widget all go through it.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { EmberClient, MODE } from './ember.js';
import {
  DEVICE_TYPE,
  FEATURE,
  TARGET_MAX,
  TARGET_MIN,
  buildDevice,
  zoneStates,
} from './devices/thermostat.js';

const logger = createLogger({ name: 'zones' });

export const TARGET_REACHED_TRIGGER = 'target_reached';
export const MODE_CHANGED_TRIGGER = 'mode_changed';
export const SCENE_TRIGGER_KEYS = [TARGET_REACHED_TRIGGER, MODE_CHANGED_TRIGGER];

// Name of a mode as a scene variable (language neutral).
export const MODE_NAMES = {
  [MODE.AUTO]: 'schedule',
  [MODE.ALL_DAY]: 'all_day',
  [MODE.ON]: 'on',
  [MODE.OFF]: 'off',
};

// The cloud applies a command asynchronously: read back a few seconds later.
const READ_BACK_DELAY_MS = 5000;

export class ZoneService {
  constructor(gladys, { clientFactory = (options) => new EmberClient(options) } = {}) {
    this.gladys = gladys;
    this.clientFactory = clientFactory;
    this.client = null;
    this.config = null;
    this.zones = new Map(); // mac -> last known zone
    this.lastError = null;
    this.timer = null;
    this.readBack = null;
  }

  get configured() {
    return Boolean(this.config?.email && this.config?.password);
  }

  // (Re)build the client from the configuration.
  async configure(config) {
    await this.client?.close();
    this.config = config;
    this.client = this.configured
      ? this.clientFactory({ email: config.email, password: config.password })
      : null;
    this.zones = new Map();
  }

  // Read the zones, publish their states and fire the triggers. Throws when
  // the cloud cannot be reached or refuses the account.
  async refresh() {
    if (!this.client) {
      throw new Error('Ember account not configured');
    }
    try {
      const zones = await this.client.getZones();
      this.lastError = null;
      await this.apply(zones);
      return zones;
    } catch (err) {
      this.lastError = err.message;
      throw err;
    }
  }

  async apply(zones) {
    const previous = this.zones;
    this.zones = new Map(zones.map((zone) => [zone.mac, zone]));
    if (zones.length > 0) {
      await this.gladys.publishStates(zones.flatMap((zone) => zoneStates(this.gladys, zone)));
    }
    for (const zone of zones) {
      const before = previous.get(zone.mac);
      if (!before) {
        continue; // first read: nothing to compare with
      }
      const device = this.gladys.externalIds(DEVICE_TYPE, zone.mac).device;
      // Only the keys a trigger declares (filters and variables) reach the scene.
      const base = { device, zone: zone.name };
      const reached =
        before.currentTemperature < before.targetTemperature &&
        zone.currentTemperature >= zone.targetTemperature;
      try {
        if (reached) {
          await this.gladys.publishSceneEvent(TARGET_REACHED_TRIGGER, {
            ...base,
            temperature: zone.currentTemperature,
            target: zone.targetTemperature,
          });
        }
        if (before.mode !== zone.mode) {
          await this.gladys.publishSceneEvent(MODE_CHANGED_TRIGGER, {
            ...base,
            mode: MODE_NAMES[zone.mode] ?? String(zone.mode),
          });
        }
      } catch (err) {
        logger.error('Scene event publication failed', err);
      }
    }
  }

  // The discovery payload: one device per zone.
  async discover() {
    if (!this.client) {
      return [];
    }
    const zones = await this.refresh();
    return zones.map((zone) => buildDevice(this.gladys, zone));
  }

  start() {
    this.stop();
    if (!this.client) {
      return;
    }
    this.timer = setInterval(() => {
      this.refresh().catch((err) => logger.error(`Zone refresh failed: ${err.message}`));
    }, this.config.poll_frequency * 1000);
  }

  stop() {
    clearInterval(this.timer);
    clearTimeout(this.readBack);
    this.timer = null;
    this.readBack = null;
  }

  async shutdown() {
    this.stop();
    await this.client?.close();
  }

  scheduleReadBack() {
    clearTimeout(this.readBack);
    this.readBack = setTimeout(() => {
      this.refresh().catch((err) => logger.error(`Read-back failed: ${err.message}`));
    }, READ_BACK_DELAY_MS);
  }

  // Zone of a device external_id (or of a MAC address).
  zoneOf(externalId) {
    for (const zone of this.zones.values()) {
      if (this.gladys.externalIds(DEVICE_TYPE, zone.mac).device === externalId) {
        return zone;
      }
    }
    return undefined;
  }

  // A command from Gladys on one feature of a zone.
  async setValue(device, feature, value) {
    const zone = this.zoneOf(device.external_id);
    if (!zone || !this.client) {
      throw new Error(`Unknown Ember zone ${device.external_id}`);
    }
    const ids = this.gladys.externalIds(DEVICE_TYPE, zone.mac);
    if (feature.external_id === ids.feature(FEATURE.TARGET)) {
      const target = clampTarget(value);
      await this.client.setTargetTemperature(zone.mac, target);
      zone.targetTemperature = target;
    } else if (feature.external_id === ids.feature(FEATURE.MODE)) {
      const mode = Number(value);
      if (!Object.values(MODE).includes(mode)) {
        throw new Error(`Unsupported mode ${value}`);
      }
      await this.client.setMode(zone.mac, mode);
      zone.mode = mode;
    } else {
      throw new Error(`Feature ${feature.external_id} is read-only`);
    }
    await this.gladys.publishStates(zoneStates(this.gladys, zone));
    this.scheduleReadBack();
  }

  async boost(externalId, hours, temperature) {
    const zone = this.zoneOf(externalId);
    if (!zone || !this.client) {
      throw new Error(`Unknown Ember zone ${externalId}`);
    }
    const target = temperature === undefined ? undefined : clampTarget(temperature);
    await this.client.setBoost(zone.mac, hours, target);
    this.scheduleReadBack();
    return zone;
  }
}

export function clampTarget(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) {
    throw new Error(`Invalid temperature ${value}`);
  }
  // Half-degree steps, within the range the thermostats accept.
  return Math.min(TARGET_MAX, Math.max(TARGET_MIN, Math.round(number * 2) / 2));
}
