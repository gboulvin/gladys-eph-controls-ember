// -----------------------------------------------------------------------------
// Scene actions (manifest `scene_actions`), keyed by the manifest key and
// registered by index.js with `gladys.onSceneAction`. Fields arrive resolved;
// the returned object carries the declared `outputs` (scalars only). Scene
// TRIGGERS are fired by the zone service (src/zones.js).
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';

const logger = createLogger({ name: 'scenes' });

export const SCENE_ACTIONS = {
  // Heat a zone for 1 to 3 hours, optionally at a given temperature.
  async set_boost(zones, { fields }) {
    logger.info(`Scene action set_boost <- ${fields.device}`);
    const hours = Number(fields.hours);
    if (![1, 2, 3].includes(hours)) {
      throw new Error(`Boost duration must be 1, 2 or 3 hours, got ${fields.hours}`);
    }
    const temperature =
      fields.temperature === undefined || fields.temperature === ''
        ? undefined
        : fields.temperature;
    await zones.boost(fields.device, hours, temperature);
    return { boosted: true };
  },

  async cancel_boost(zones, { fields }) {
    logger.info(`Scene action cancel_boost <- ${fields.device}`);
    await zones.boost(fields.device, 0);
    return { cancelled: true };
  },

  async refresh_zones(zones) {
    logger.info('Scene action refresh_zones');
    const list = await zones.refresh();
    return { zones: list.length };
  },
};
