// -----------------------------------------------------------------------------
// Entry point of the Gladys external integration: SDK wiring only. The work
// lives in src/zones.js (cloud reads, states, triggers), src/scenes.js and
// src/widgets.js. Handlers are registered BEFORE connect().
// -----------------------------------------------------------------------------

import { GladysIntegration, logger } from '@gladysassistant/integration-sdk';
import { normalizeConfig } from './src/config.js';
import { ZoneService } from './src/zones.js';
import { ACTIONS } from './src/actions.js';
import { SCENE_ACTIONS } from './src/scenes.js';
import { WIDGETS, refreshWidgets } from './src/widgets.js';

const gladys = new GladysIntegration();
const zones = new ZoneService(gladys);

const STATUS_ERROR = {
  en: 'Cannot read the Ember cloud: check the account and the logs.',
  fr: 'Lecture du cloud Ember impossible : vérifiez le compte et les logs.',
  de: 'Ember-Cloud nicht lesbar: Konto und Logs prüfen.',
  es: 'No se puede leer la nube Ember: revisa la cuenta y los registros.',
};
const STATUS_MISSING = {
  en: 'Enter your Ember e-mail and password in the configuration.',
  fr: "Renseignez l'e-mail et le mot de passe Ember dans la configuration.",
  de: 'E-Mail und Passwort von Ember in der Konfiguration eintragen.',
  es: 'Introduce el correo y la contraseña de Ember en la configuración.',
};

gladys.onScanRequest(async () => {
  logger.info('onScanRequest -> publishing the Ember zones');
  await gladys.publishDiscoveredDevices(await zones.discover());
});

gladys.onSetValue(async (device, feature, value) => {
  logger.info(`onSetValue <- ${feature.external_id} = ${value}`);
  await zones.setValue(device, feature, value);
});

for (const [key, handler] of Object.entries(ACTIONS)) {
  gladys.onAction(key, () => handler(zones));
}

for (const [key, handler] of Object.entries(SCENE_ACTIONS)) {
  gladys.onSceneAction(key, (fields) => handler(zones, { fields }));
}

for (const [key, widget] of Object.entries(WIDGETS)) {
  gladys.onWidgetGet(key, (request) => widget.get(zones, request));
  gladys.onWidgetAction(key, (actionKey, params, { settings }) =>
    widget.action(zones, { actionKey, params, settings }),
  );
}

async function start(rawConfig) {
  await zones.configure(normalizeConfig(rawConfig));
  if (!zones.configured) {
    await gladys.setConnectionStatus(false, STATUS_MISSING);
    return;
  }
  try {
    await gladys.publishDiscoveredDevices(await zones.discover());
    zones.start();
    await gladys.setConnectionStatus(true);
  } catch (err) {
    logger.error(`Initialization failed: ${err.message}`);
    await gladys.setConnectionStatus(false, STATUS_ERROR).catch(() => {});
  }
  refreshWidgets(gladys);
}

gladys.onConfigUpdated((config) => start(config));

gladys.on('connected', async () => {
  try {
    await start(await gladys.getConfig());
  } catch (err) {
    logger.error('Post-connection initialization failed', err);
  }
});

gladys.on('disconnected', () => zones.stop());

gladys.handleShutdown(async (signal) => {
  logger.info(`Received ${signal} -> graceful shutdown`);
  await zones.shutdown();
});

logger.info('Starting the EPH Controls Ember integration...');
gladys.connect().catch((err) => {
  logger.error('Initial connection failed', err);
  process.exit(1);
});
