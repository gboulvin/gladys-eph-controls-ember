// -----------------------------------------------------------------------------
// Integration configuration, filled in by the user in Gladys from the
// `config_schema` of the manifest. Defaults MUST stay consistent with it.
// -----------------------------------------------------------------------------

export const DEFAULT_CONFIG = {
  email: '',
  password: '',
  // Seconds between two reads of the zones (one minute minimum).
  poll_frequency: 120,
};

export const MIN_POLL_FREQUENCY = 60;

export function normalizeConfig(raw = {}) {
  const frequency = Number(raw.poll_frequency ?? DEFAULT_CONFIG.poll_frequency);
  return {
    ...DEFAULT_CONFIG,
    ...raw,
    email: String(raw.email ?? '').trim(),
    password: String(raw.password ?? ''),
    poll_frequency: Number.isFinite(frequency)
      ? Math.max(frequency, MIN_POLL_FREQUENCY)
      : DEFAULT_CONFIG.poll_frequency,
  };
}
