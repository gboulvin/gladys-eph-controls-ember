// -----------------------------------------------------------------------------
// Dashboard widget `zones_status` (manifest `widgets`): the temperature of every
// zone (live tiles), its mode and boiler state, and a refresh button.
// -----------------------------------------------------------------------------

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { DEVICE_TYPE, FEATURE, MODE_LABELS } from './devices/thermostat.js';

const logger = createLogger({ name: 'widgets' });

export const ZONES_STATUS_WIDGET = 'zones_status';
const ACTIONS = { REFRESH: 'refresh' };

// Keep the content within the widget budget.
const MAX_ZONES = 6;

const T = {
  noZones: {
    en: 'No zone yet: add your Ember account in the configuration.',
    fr: 'Aucune zone : renseignez votre compte Ember dans la configuration.',
    de: 'Noch keine Zone: Ember-Konto in der Konfiguration eintragen.',
    es: 'Aún no hay zonas: añade tu cuenta Ember en la configuración.',
  },
  boilerOn: { en: 'Heating', fr: 'Chauffe', de: 'Heizt', es: 'Calentando' },
  boilerOff: { en: 'Idle', fr: 'Au repos', de: 'Ruhe', es: 'En reposo' },
  refresh: { en: 'Refresh', fr: 'Rafraîchir', de: 'Aktualisieren', es: 'Actualizar' },
  refreshed: {
    en: 'Zones refreshed.',
    fr: 'Zones rafraîchies.',
    de: 'Zonen aktualisiert.',
    es: 'Zonas actualizadas.',
  },
  temperature: { en: 'Temperature', fr: 'Température', de: 'Temperatur', es: 'Temperatura' },
};

export const WIDGETS = {
  [ZONES_STATUS_WIDGET]: {
    async get(zones, { language }) {
      logger.debug(`onWidgetGet <- ${ZONES_STATUS_WIDGET}`);
      const list = [...zones.zones.values()].slice(0, MAX_ZONES);
      if (list.length === 0) {
        return { ttl_seconds: 60, components: [{ type: 'text', text: T.noZones }] };
      }
      const pick = (text) => text[language] ?? text.en;
      return {
        // States are live through the tiles; the rows below change on refresh.
        ttl_seconds: 120,
        components: [
          ...list.map((zone) => ({
            type: 'value',
            label: zone.name,
            icon: 'thermometer',
            device_feature: zones.gladys
              .externalIds(DEVICE_TYPE, zone.mac)
              .feature(FEATURE.TEMPERATURE),
          })),
          {
            type: 'status',
            items: list.map((zone) => ({
              label: zone.name,
              icon: zone.boilerOn ? 'flame' : 'power',
              value: `${pick(MODE_LABELS[zone.mode] ?? { en: String(zone.mode) })} · ${pick(
                zone.boilerOn ? T.boilerOn : T.boilerOff,
              )}`,
              color: zone.boilerOn ? WIDGET_COLORS.WARNING : WIDGET_COLORS.NEUTRAL,
            })),
          },
          {
            type: 'button',
            label: T.refresh,
            icon: 'refresh-cw',
            style: 'secondary',
            action: { key: ACTIONS.REFRESH },
          },
        ],
      };
    },

    async action(zones, { actionKey }) {
      logger.info(`onWidgetAction <- ${ZONES_STATUS_WIDGET}.${actionKey}`);
      if (actionKey === ACTIONS.REFRESH) {
        await zones.refresh();
        return T.refreshed;
      }
      throw new Error(`Unknown widget action: ${actionKey}`);
    },
  },
};

// Ask the core to re-pull every widget now instead of waiting for the TTL.
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
