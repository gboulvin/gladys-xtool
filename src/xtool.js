// -----------------------------------------------------------------------------
// Local client of the xTool engravers: one HTTP GET on the machine, no cloud.
//
// The two model families expose their status on a different local port. The
// answer format is not documented by xTool, so the parser is deliberately
// tolerant (JSON object or bare text, numeric or word status).
// -----------------------------------------------------------------------------

export const STATUS = {
  IDLE: 'idle',
  WORKING: 'working',
  PAUSED: 'paused',
  ERROR: 'error',
  UNKNOWN: 'unknown',
  OFFLINE: 'offline',
};

const ENDPOINTS = {
  d_series: { port: 8080, path: '/system?action=get_working_sta' },
  m_series: { port: 8087, path: '/peripherystatus' },
};

const REQUEST_TIMEOUT_MS = 5000;
const STATUS_KEYS = ['working', 'status', 'mode', 'state'];

const WORDS = {
  [STATUS.IDLE]: ['0', 'idle', 'standby', 'ready', 'free', 'sleep'],
  [STATUS.WORKING]: ['1', 'working', 'running', 'processing', 'busy', 'engraving'],
  [STATUS.PAUSED]: ['2', 'paused', 'pause'],
  [STATUS.ERROR]: ['error', 'alarm', 'fault', 'failed'],
};

/** Map the raw answer of the machine to one of the STATUS values. */
export function parseStatus(body) {
  let raw = body;
  try {
    const json = JSON.parse(body);
    if (json !== null && typeof json === 'object') {
      const key = STATUS_KEYS.find((candidate) => json[candidate] !== undefined);
      raw = key === undefined ? '' : json[key];
    } else {
      raw = json;
    }
  } catch {
    // Not JSON: the text itself is the status.
  }
  const word = String(raw).trim().toLowerCase();
  const match = Object.entries(WORDS).find(([, words]) => words.includes(word));
  return match ? match[0] : STATUS.UNKNOWN;
}

/**
 * Read the status of the machine. Resolves STATUS.OFFLINE when it does not
 * answer (powered off, wrong address): that is a state, not an error.
 * `fetchImpl` is injectable so the tests never touch the network.
 */
export async function fetchStatus(config, fetchImpl = fetch) {
  const endpoint = ENDPOINTS[config.model_family];
  if (!config.host || !endpoint) {
    return STATUS.OFFLINE;
  }
  try {
    const response = await fetchImpl(`http://${config.host}:${endpoint.port}${endpoint.path}`, {
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    if (!response.ok) {
      return STATUS.OFFLINE;
    }
    return parseStatus(await response.text());
  } catch {
    return STATUS.OFFLINE;
  }
}
