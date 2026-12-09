// -----------------------------------------------------------------------------
// Scene actions, declared in the manifest `scene_actions` and registered by
// index.js. Fields arrive resolved; the returned object holds the declared
// outputs (scalars). Throwing fails this action only.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { laser } from './devices/laser.js';
import { STATUS } from './xtool.js';

const logger = createLogger({ name: 'scenes' });

export const SCENE_ACTIONS = {
  // Read the machine now. Silent: no scene event is fired because of an action.
  async refresh_status(gladys, { config, fetchImpl }) {
    logger.info('Scene action refresh_status');
    const { status } = await laser.refresh(gladys, config, { silent: true, fetchImpl });
    return { status, working: status === STATUS.WORKING, online: status !== STATUS.OFFLINE };
  },
};
