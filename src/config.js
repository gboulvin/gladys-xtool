// -----------------------------------------------------------------------------
// Integration configuration, filled in by the user from the manifest
// `config_schema`. This module provides the defaults and normalizes the object
// received from the SDK, so the rest of the code never deals with `undefined`.
// -----------------------------------------------------------------------------

export const MODEL_FAMILIES = ['d_series', 'm_series'];

// Defaults: they MUST stay consistent with the `default` values declared in the
// `config_schema` of the manifest.
export const DEFAULT_CONFIG = {
  // Address of the engraver on the home network; empty until the user sets it.
  host: '',
  model_family: 'd_series',
  // Seconds between two status reads.
  poll_frequency: 30,
};

const MIN_POLL_SECONDS = 10;
const MAX_POLL_SECONDS = 3600;

/**
 * Reduce what the user typed to a bare host name or IP: "http://10.0.0.5:8080/"
 * becomes "10.0.0.5". Anything that is not a plausible host yields '' (the
 * code then reports a configuration problem instead of calling a random URL).
 */
export function cleanHost(value) {
  const bare = String(value ?? '')
    .trim()
    .replace(/^[a-z]+:\/\//i, '')
    .replace(/[/?#].*$/, '')
    .replace(/:\d+$/, '');
  return /^[A-Za-z0-9]([A-Za-z0-9.-]*[A-Za-z0-9])?$/.test(bare) ? bare : '';
}

/**
 * Merge the user config with the defaults.
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  const frequency = Number(raw.poll_frequency ?? DEFAULT_CONFIG.poll_frequency);
  return {
    host: cleanHost(raw.host),
    model_family: MODEL_FAMILIES.includes(raw.model_family)
      ? raw.model_family
      : DEFAULT_CONFIG.model_family,
    // Clamped: a form can send a string, zero or nonsense.
    poll_frequency: Number.isFinite(frequency)
      ? Math.min(MAX_POLL_SECONDS, Math.max(MIN_POLL_SECONDS, Math.round(frequency)))
      : DEFAULT_CONFIG.poll_frequency,
  };
}
