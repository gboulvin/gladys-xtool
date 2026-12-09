// -----------------------------------------------------------------------------
// Entry point of the Gladys external integration.
//
// Role of this file: wire the SDK to the device catalog (src/devices/). It holds
// NO hardware logic. This
// file only:
//   1. instantiates the SDK (connection, auth, reconnection: handled for you);
//   2. registers the event handlers BEFORE connect();
//   3. connects and publishes the discovered devices.
//
// Environment variables provided by the Gladys supervisor to the container:
//   - GLADYS_HOST_API_URL         (host API URL)
//   - GLADYS_INTEGRATION_TOKEN    (integration-scoped JWT)
//   - GLADYS_INTEGRATION_SELECTOR (integration identifier)
// The SDK reads them automatically: `new GladysIntegration()` is enough.
// -----------------------------------------------------------------------------

import { GladysIntegration, logger } from '@gladysassistant/integration-sdk';
import { normalizeConfig } from './src/config.js';
import { DEVICE_BLUEPRINTS, buildDiscoveredDevices } from './src/devices/index.js';
import { laser } from './src/devices/laser.js';
import { SCENE_ACTIONS } from './src/scenes.js';
import { WIDGETS, refreshWidgets } from './src/widgets.js';
import { fetchStatus, STATUS } from './src/xtool.js';

const gladys = new GladysIntegration();

// Current configuration (hot-reloaded via onConfigUpdated).
let config = normalizeConfig();

// Cleanup functions of the periodic reads.
let pushCleanups = [];

const t = (en, fr, de, es) => ({ en, fr, de, es });

// --- Discovery: Gladys asks for the list of devices --------------------------
gladys.onScanRequest(async () => {
  logger.info('onScanRequest -> publishing discovered devices');
  await gladys.publishDiscoveredDevices(buildDiscoveredDevices(gladys, config));
});

// --- Manifest action: "test the connection" button ---------------------------
gladys.onAction('test_connection', async () => {
  if (!config.host) {
    return t(
      'Enter the engraver address first.',
      "Renseignez d'abord l'adresse du graveur.",
      'Geben Sie zuerst die Adresse des Gravierers ein.',
      'Indica primero la dirección del grabador.',
    );
  }
  const status = await fetchStatus(config);
  if (status === STATUS.OFFLINE) {
    return t(
      `No answer from ${config.host}. Check that the engraver is on and on the same network.`,
      `Pas de réponse de ${config.host}. Vérifiez que le graveur est allumé et sur le même réseau.`,
      `Keine Antwort von ${config.host}. Prüfen Sie, ob der Gravierer eingeschaltet und im selben Netzwerk ist.`,
      `Sin respuesta de ${config.host}. Comprueba que el grabador está encendido y en la misma red.`,
    );
  }
  return t(
    `Connected to ${config.host} (status: ${status}).`,
    `Connecté à ${config.host} (état : ${status}).`,
    `Verbunden mit ${config.host} (Status: ${status}).`,
    `Conectado a ${config.host} (estado: ${status}).`,
  );
});

// --- Scene actions -----------------------------------------------------------
for (const [actionKey, handler] of Object.entries(SCENE_ACTIONS)) {
  gladys.onSceneAction(actionKey, () => handler(gladys, { config }));
}

// --- Dashboard widgets -------------------------------------------------------
for (const [widgetKey, widget] of Object.entries(WIDGETS)) {
  gladys.onWidgetGet(widgetKey, (request) => widget.get(gladys, { ...request, config }));
  if (typeof widget.action === 'function') {
    gladys.onWidgetAction(widgetKey, (actionKey, params, { settings }) =>
      widget.action(gladys, { actionKey, params, settings, config }),
    );
  }
}

// --- Periodic reads ----------------------------------------------------------
function startReads() {
  stopReads();
  pushCleanups = DEVICE_BLUEPRINTS.filter((bp) => typeof bp.startPush === 'function').map((bp) =>
    bp.startPush(gladys, config),
  );
}

function stopReads() {
  for (const cleanup of pushCleanups) {
    try {
      cleanup?.();
    } catch (err) {
      logger.error('Read cleanup failed', err);
    }
  }
  pushCleanups = [];
}

// The widget follows every status change: nudge it (the SDK rate-limits).
laser.onStatusChange = () => refreshWidgets(gladys);

// --- Configuration updated by the user ---------------------------------------
gladys.onConfigUpdated(async (newConfig) => {
  logger.info('onConfigUpdated -> new configuration received');
  config = normalizeConfig(newConfig);
  // New address or interval: restart the reads on the new values.
  startReads();
  refreshWidgets(gladys);
});

// --- Connection lifecycle ----------------------------------------------------
gladys.on('connected', async () => {
  try {
    config = normalizeConfig(await gladys.getConfig());
    await gladys.publishDiscoveredDevices(buildDiscoveredDevices(gladys, config));
    startReads();
    refreshWidgets(gladys);
    await gladys.setConnectionStatus(true);
  } catch (err) {
    logger.error('Post-connection initialization failed', err);
    await gladys
      .setConnectionStatus(
        false,
        t(
          'Initialization failed, check the integration logs.',
          "L'initialisation a échoué, consultez les logs de l'intégration.",
          'Die Initialisierung ist fehlgeschlagen, prüfen Sie die Logs der Integration.',
          'La inicialización ha fallado, consulta los registros de la integración.',
        ),
      )
      .catch(() => {});
  }
});

gladys.on('disconnected', () => {
  stopReads();
});

// --- Graceful shutdown -------------------------------------------------------
gladys.handleShutdown((signal) => {
  logger.info(`Received ${signal} -> graceful shutdown`);
  stopReads();
});

// --- Startup -----------------------------------------------------------------
logger.info('Starting the xTool integration...');
gladys.connect().catch((err) => {
  logger.error('Initial connection failed', err);
  process.exit(1);
});
