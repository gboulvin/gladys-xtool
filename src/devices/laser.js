// -----------------------------------------------------------------------------
// Device type: LASER ENGRAVER.
//
// One integration instance talks to one machine (the host of the config), so
// the device has a fixed platform id: changing the address in the config keeps
// the same Gladys device and its history.
//
// The machine is read at the interval of the config and the transitions fire
// the scene triggers declared in the manifest.
// -----------------------------------------------------------------------------

import {
  createLogger,
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
} from '@gladysassistant/integration-sdk';
import { STATUS, fetchStatus } from '../xtool.js';

const DEVICE_TYPE = 'laser';
const PLATFORM_DEVICE_ID = 'engraver';

const logger = createLogger({ name: DEVICE_TYPE });

const FEATURE = { ONLINE: 'online', WORKING: 'working', STATUS: 'status' };

// Scene trigger keys, as declared in the manifest. Keys are forever.
export const TRIGGERS = {
  JOB_STARTED: 'job_started',
  JOB_FINISHED: 'job_finished',
  MACHINE_ERROR: 'machine_error',
  MACHINE_OFFLINE: 'machine_offline',
};

// Last status seen by the periodic read: the reference for the transitions.
let lastStatus = null;
// Last status read by anything, silent reads included: what the widget shows.
let lastSeen = null;

export function getLastStatus() {
  return lastSeen;
}

export function resetLaserState() {
  lastStatus = null;
  lastSeen = null;
}

/** Scene events a change from `previous` to `current` stands for. */
export function triggersFor(previous, current) {
  if (previous === null || previous === current) {
    return [];
  }
  const triggers = [];
  if (current === STATUS.WORKING) {
    triggers.push(TRIGGERS.JOB_STARTED);
  }
  // A pause is not an end, only an idle machine is.
  if (previous === STATUS.WORKING && current === STATUS.IDLE) {
    triggers.push(TRIGGERS.JOB_FINISHED);
  }
  if (current === STATUS.ERROR) {
    triggers.push(TRIGGERS.MACHINE_ERROR);
  }
  if (current === STATUS.OFFLINE) {
    triggers.push(TRIGGERS.MACHINE_OFFLINE);
  }
  return triggers;
}

export const laser = {
  key: DEVICE_TYPE,

  sceneTriggers: Object.values(TRIGGERS),

  // Optional hook set by index.js: called when the status read changes.
  onStatusChange: undefined,

  deviceExternalId(gladys) {
    return gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID).device;
  },

  buildDevice(gladys) {
    const ids = gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID);
    return {
      name: 'xTool laser engraver',
      external_id: ids.device,
      features: [
        {
          name: 'Connected',
          external_id: ids.feature(FEATURE.ONLINE),
          category: DEVICE_FEATURE_CATEGORIES.SIGNAL,
          type: DEVICE_FEATURE_TYPES.SENSOR.BINARY,
          min: 0,
          max: 1,
          read_only: true,
          has_feedback: false,
          keep_history: true,
        },
        {
          name: 'Job in progress',
          external_id: ids.feature(FEATURE.WORKING),
          category: DEVICE_FEATURE_CATEGORIES.SWITCH,
          type: DEVICE_FEATURE_TYPES.SWITCH.BINARY,
          min: 0,
          max: 1,
          read_only: true,
          has_feedback: false,
          keep_history: true,
        },
        {
          name: 'Status',
          external_id: ids.feature(FEATURE.STATUS),
          category: DEVICE_FEATURE_CATEGORIES.TEXT,
          type: DEVICE_FEATURE_TYPES.TEXT.TEXT,
          min: 0,
          max: 0,
          read_only: true,
          has_feedback: false,
          keep_history: false,
        },
      ],
    };
  },

  /**
   * Read the machine and publish its states.
   *
   * `silent` is for reads a scene action asked for: the states are published
   * but the transition memory is left alone and no event fires (an event
   * fired because of an action could loop through a scene bound to it); the
   * next periodic read then reports the transition.
   * Resolves { status, changed }.
   */
  async refresh(gladys, config, { silent = false, fetchImpl } = {}) {
    const ids = gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID);
    const status = await fetchStatus(config, fetchImpl);
    const previous = lastStatus;
    const changed = status !== previous;
    const seenChanged = status !== lastSeen;
    lastSeen = status;
    if (seenChanged) {
      laser.onStatusChange?.(status);
    }

    if (changed || silent) {
      await gladys.publishState(ids.feature(FEATURE.ONLINE), status === STATUS.OFFLINE ? 0 : 1);
      await gladys.publishState(ids.feature(FEATURE.WORKING), status === STATUS.WORKING ? 1 : 0);
      await gladys.publishState(ids.feature(FEATURE.STATUS), { text: status });
    }
    if (silent) {
      return { status, changed: false };
    }
    lastStatus = status;
    if (changed) {
      logger.info(`Status: ${previous ?? 'none'} -> ${status}`);
    }
    for (const trigger of triggersFor(previous, status)) {
      // `data` keys must be declared in the trigger `fields`/`variables`.
      await gladys.publishSceneEvent(trigger, { device: ids.device, status });
    }
    return { status, changed };
  },

  // Periodic read, started on connection; returns the cleanup function.
  startPush(gladys, config) {
    const tick = () =>
      laser.refresh(gladys, config).catch((err) => logger.error('Status read failed', err));
    tick();
    const interval = setInterval(tick, config.poll_frequency * 1000);
    return () => clearInterval(interval);
  },
};
