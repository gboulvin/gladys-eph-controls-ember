// -----------------------------------------------------------------------------
// Device type: THERMOSTAT. One Gladys device per Ember zone, identified by the
// zone MAC address (stable, given by the platform; never the zone name).
// -----------------------------------------------------------------------------

import {
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
} from '@gladysassistant/integration-sdk';
import { MODE } from '../ember.js';

export const DEVICE_TYPE = 'thermostat';

// Feature keys, kept in one place so discovery, states and commands agree.
export const FEATURE = {
  TEMPERATURE: 'temperature',
  TARGET: 'target-temperature',
  MODE: 'mode',
  BOILER: 'boiler',
};

// Setpoint range accepted by the thermostats.
export const TARGET_MIN = 5;
export const TARGET_MAX = 32;

export const MODE_LABELS = {
  [MODE.AUTO]: { en: 'Schedule', fr: 'Programme', de: 'Zeitplan', es: 'Programa' },
  [MODE.ALL_DAY]: { en: 'All day', fr: 'Journée', de: 'Ganztägig', es: 'Todo el día' },
  [MODE.ON]: { en: 'On', fr: 'Marche', de: 'Ein', es: 'Encendido' },
  [MODE.OFF]: { en: 'Off', fr: 'Arrêt', de: 'Aus', es: 'Apagado' },
};

export function buildDevice(gladys, zone) {
  const ids = gladys.externalIds(DEVICE_TYPE, zone.mac);
  return {
    name: zone.name,
    external_id: ids.device,
    // Zones are refreshed by the integration itself (see src/zones.js): no
    // Gladys polling.
    should_poll: false,
    features: [
      {
        name: 'Temperature',
        external_id: ids.feature(FEATURE.TEMPERATURE),
        category: DEVICE_FEATURE_CATEGORIES.TEMPERATURE_SENSOR,
        type: DEVICE_FEATURE_TYPES.SENSOR.DECIMAL,
        unit: DEVICE_FEATURE_UNITS.CELSIUS,
        min: -20,
        max: 60,
        read_only: true,
        has_feedback: false,
        keep_history: true,
      },
      {
        name: 'Setpoint',
        external_id: ids.feature(FEATURE.TARGET),
        category: DEVICE_FEATURE_CATEGORIES.THERMOSTAT,
        type: DEVICE_FEATURE_TYPES.THERMOSTAT.TARGET_TEMPERATURE,
        unit: DEVICE_FEATURE_UNITS.CELSIUS,
        min: TARGET_MIN,
        max: TARGET_MAX,
        read_only: false,
        has_feedback: true,
        keep_history: true,
      },
      {
        // 0 schedule, 1 all day, 2 on, 3 off (the values of the thermostat).
        name: 'Mode',
        external_id: ids.feature(FEATURE.MODE),
        category: DEVICE_FEATURE_CATEGORIES.THERMOSTAT,
        type: DEVICE_FEATURE_TYPES.THERMOSTAT.MODE,
        min: MODE.AUTO,
        max: MODE.OFF,
        read_only: false,
        has_feedback: true,
        keep_history: false,
      },
      {
        name: 'Boiler',
        external_id: ids.feature(FEATURE.BOILER),
        category: DEVICE_FEATURE_CATEGORIES.THERMOSTAT,
        type: DEVICE_FEATURE_TYPES.THERMOSTAT.OPERATING_STATE,
        min: 0,
        max: 1,
        read_only: true,
        has_feedback: false,
        keep_history: true,
      },
    ],
  };
}

// The states of a zone, ready for `publishStates`.
export function zoneStates(gladys, zone) {
  const ids = gladys.externalIds(DEVICE_TYPE, zone.mac);
  return [
    {
      device_feature_external_id: ids.feature(FEATURE.TEMPERATURE),
      state: zone.currentTemperature,
    },
    { device_feature_external_id: ids.feature(FEATURE.TARGET), state: zone.targetTemperature },
    { device_feature_external_id: ids.feature(FEATURE.MODE), state: zone.mode },
    { device_feature_external_id: ids.feature(FEATURE.BOILER), state: zone.boilerOn ? 1 : 0 },
  ];
}
