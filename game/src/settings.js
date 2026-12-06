// Expedition settings: small player preferences that persist between
// visits — sound, site labels, and hint banners. One key in localStorage,
// so a fresh browser starts from the defaults again.
const SETTINGS_KEY = 'emberfall-settings-v1';

export const DEFAULT_SETTINGS = {
  sound: true, // synthesised beeps on clicks, drills and discoveries
  siteLabels: true, // names and science values drawn beside each site
  bannerHints: true, // short hint banners for banked science and finds
};

const KNOWN_KEYS = Object.keys(DEFAULT_SETTINGS);

export function makeSettings() {
  return { ...DEFAULT_SETTINGS };
}

// Read stored settings, if any. Anything malformed, missing, or not a
// boolean falls back to the default, so a bad stored value can never
// break the game or hide a label the player needs.
export function loadSettings(storage) {
  const settings = makeSettings();
  if (!storage) return settings;
  let raw = null;
  try {
    raw = storage.getItem(SETTINGS_KEY);
  } catch (_) {
    return settings;
  }
  if (!raw) return settings;
  let parsed = null;
  try {
    parsed = JSON.parse(raw);
  } catch (_) {
    return settings;
  }
  if (!parsed || typeof parsed !== 'object') return settings;
  for (const key of KNOWN_KEYS) {
    if (typeof parsed[key] === 'boolean') settings[key] = parsed[key];
  }
  return settings;
}

// Persist the current settings. Storage failures (private mode, quota)
// are swallowed: preferences are a nicety, never a crash.
export function saveSettings(settings, storage) {
  if (!storage || !settings) return false;
  try {
    storage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    return true;
  } catch (_) {
    return false;
  }
}

// Flip one known preference and persist the change. Unknown keys are
// ignored and reported as a miss.
export function toggleSetting(settings, key, storage) {
  if (!settings || !KNOWN_KEYS.includes(key)) return null;
  settings[key] = !settings[key];
  saveSettings(settings, storage);
  return settings[key];
}

export function settingIsOn(settings, key) {
  if (!settings || !KNOWN_KEYS.includes(key)) return false;
  return settings[key] === true;
}

// One line for diagnostics and the title screen.
export function settingsSummary(settings) {
  if (!settings) return 'settings: defaults';
  const parts = KNOWN_KEYS.map((key) => `${key} ${settings[key] ? 'on' : 'off'}`);
  return `settings: ${parts.join(' · ')}`;
}

// Preference repair kit, added in round three.
// A stored bundle is sound only when each known switch holds a real
// boolean. Anything else is mended back to its default in place, and
// the caller learns which switches were mended, if any.
export function repairPreferences(candidate) {
  const mended = [];
  if (!candidate || typeof candidate !== 'object') return { repaired: null, mended };
  for (const switchName of KNOWN_KEYS) {
    if (typeof candidate[switchName] !== 'boolean') {
      candidate[switchName] = DEFAULT_SETTINGS[switchName];
      mended.push(switchName);
    }
  }
  return { repaired: candidate, mended };
}

// Count how many switches currently sit away from their defaults,
// so the title screen can hint that the player tweaked something.
export function countCustomPreferences(settings) {
  if (!settings) return 0;
  let tweaked = 0;
  for (const switchName of KNOWN_KEYS) {
    if (settings[switchName] !== DEFAULT_SETTINGS[switchName]) tweaked += 1;
  }
  return tweaked;
}
