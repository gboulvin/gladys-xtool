// -----------------------------------------------------------------------------
// Dashboard widgets, declared in the manifest `widgets` and registered by
// index.js. The content is declarative: the core renders it.
// -----------------------------------------------------------------------------

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { getLastStatus, laser } from './devices/laser.js';
import { STATUS } from './xtool.js';

const logger = createLogger({ name: 'widgets' });

export const LASER_STATUS_WIDGET = 'laser_status';
const ACTIONS = { REFRESH: 'refresh' };

const LABELS = {
  [STATUS.IDLE]: { en: 'Idle', fr: 'Au repos', de: 'Bereit', es: 'En reposo' },
  [STATUS.WORKING]: { en: 'Working', fr: 'En cours', de: 'Arbeitet', es: 'Trabajando' },
  [STATUS.PAUSED]: { en: 'Paused', fr: 'En pause', de: 'Pausiert', es: 'En pausa' },
  [STATUS.ERROR]: { en: 'Error', fr: 'Erreur', de: 'Fehler', es: 'Error' },
  [STATUS.UNKNOWN]: { en: 'Unknown', fr: 'Inconnu', de: 'Unbekannt', es: 'Desconocido' },
  [STATUS.OFFLINE]: {
    en: 'Offline',
    fr: 'Hors ligne',
    de: 'Offline',
    es: 'Sin conexión',
  },
};

const COLORS = {
  [STATUS.IDLE]: WIDGET_COLORS.SUCCESS,
  [STATUS.WORKING]: WIDGET_COLORS.PRIMARY,
  [STATUS.PAUSED]: WIDGET_COLORS.WARNING,
  [STATUS.ERROR]: WIDGET_COLORS.DANGER,
  [STATUS.UNKNOWN]: WIDGET_COLORS.NEUTRAL,
  [STATUS.OFFLINE]: WIDGET_COLORS.DANGER,
};

export const WIDGETS = {
  [LASER_STATUS_WIDGET]: {
    async get(gladys, { config }) {
      logger.debug(`onWidgetGet <- ${LASER_STATUS_WIDGET}`);
      const status = getLastStatus() ?? STATUS.UNKNOWN;
      return {
        // index.js nudges the widget on every status change: the TTL is only
        // a safety net.
        ttl_seconds: 120,
        components: [
          {
            type: 'status',
            items: [
              {
                label: { en: 'Engraver', fr: 'Graveur', de: 'Gravierer', es: 'Grabador' },
                icon: 'zap',
                value: LABELS[status],
                color: COLORS[status],
              },
              {
                label: { en: 'Address', fr: 'Adresse', de: 'Adresse', es: 'Dirección' },
                icon: 'wifi',
                value: config.host || '-',
                color: WIDGET_COLORS.NEUTRAL,
              },
            ],
          },
          {
            type: 'button',
            label: { en: 'Refresh', fr: 'Actualiser', de: 'Aktualisieren', es: 'Actualizar' },
            icon: 'refresh-cw',
            style: 'secondary',
            action: { key: ACTIONS.REFRESH, params: {} },
          },
        ],
      };
    },

    async action(gladys, { actionKey, config, fetchImpl }) {
      logger.info(`onWidgetAction <- ${LASER_STATUS_WIDGET}.${actionKey}`);
      if (actionKey === ACTIONS.REFRESH) {
        const { status } = await laser.refresh(gladys, config, { silent: true, fetchImpl });
        return LABELS[status];
      }
      throw new Error(`Unknown widget action: ${actionKey}`);
    },
  },
};

/**
 * Ask the core to re-pull every widget now rather than at the content TTL
 * (fire-and-forget, rate-limited core-side).
 */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
