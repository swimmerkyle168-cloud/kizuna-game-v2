/**
 * src/ui/settings_accessibility_panel.mjs
 *
 * FL-11: Modular accessibility, readability, and control-rebinding persistence layer.
 * Zero backdrop-filter, zero per-frame allocations, safe in both Node and browser.
 */

export const SETTINGS_STORAGE_KEY = 'kizuna_accessibility_settings_v1';

export const COLORBLIND_MODES = Object.freeze([
  'off',
  'deuteranopia',
  'protanopia',
  'tritanopia',
]);

export const DEFAULT_KEY_BINDINGS = Object.freeze({
  moveUp: 'KeyW',
  moveDown: 'KeyS',
  moveLeft: 'KeyA',
  moveRight: 'KeyD',
  dash: 'Space',
  interact: 'KeyF',
  sellDrop: 'KeyG',
  loadout: 'Tab',
  pause: 'Escape',
});

export const DEFAULT_ACCESSIBILITY_SETTINGS = Object.freeze({
  uiScale: 1.0,
  screenShakePct: 100,
  colorblindMode: 'off',
  reducedMotion: false,
  reducedFlashing: false,
  audioCaptions: true,
  veteranSkipTutorial: false,
  keyBindings: DEFAULT_KEY_BINDINGS,
  gamepadDeadzone: 0.18,
});

function clampNum(val, min, max, fallback) {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

export function normalizeAccessibilitySettings(raw = {}) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const cbRaw = String(src.colorblindMode || 'off').toLowerCase();
  const colorblindMode = COLORBLIND_MODES.includes(cbRaw) ? cbRaw : 'off';
  const kbIn = src.keyBindings && typeof src.keyBindings === 'object' ? src.keyBindings : {};
  const keyBindings = { ...DEFAULT_KEY_BINDINGS };
  for (const k of Object.keys(DEFAULT_KEY_BINDINGS)) {
    if (typeof kbIn[k] === 'string' && kbIn[k].trim()) {
      keyBindings[k] = kbIn[k].trim().slice(0, 24);
    }
  }
  return {
    uiScale: Math.round(clampNum(src.uiScale, 0.8, 1.4, 1.0) * 100) / 100,
    screenShakePct: Math.round(clampNum(src.screenShakePct, 0, 100, 100)),
    colorblindMode,
    reducedMotion: Boolean(src.reducedMotion),
    reducedFlashing: Boolean(src.reducedFlashing),
    audioCaptions: src.audioCaptions !== false,
    veteranSkipTutorial: Boolean(src.veteranSkipTutorial),
    keyBindings,
    gamepadDeadzone: Math.round(clampNum(src.gamepadDeadzone, 0.05, 0.45, 0.18) * 100) / 100,
  };
}

export function loadAccessibilitySettings(storage = null) {
  const st = storage || (typeof localStorage !== 'undefined' ? localStorage : null);
  if (!st || typeof st.getItem !== 'function') {
    return normalizeAccessibilitySettings(DEFAULT_ACCESSIBILITY_SETTINGS);
  }
  try {
    const raw = st.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return normalizeAccessibilitySettings(DEFAULT_ACCESSIBILITY_SETTINGS);
    return normalizeAccessibilitySettings(JSON.parse(raw));
  } catch {
    return normalizeAccessibilitySettings(DEFAULT_ACCESSIBILITY_SETTINGS);
  }
}

export function saveAccessibilitySettings(settings, storage = null) {
  const normalized = normalizeAccessibilitySettings(settings);
  const st = storage || (typeof localStorage !== 'undefined' ? localStorage : null);
  if (st && typeof st.setItem === 'function') {
    try {
      st.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(normalized));
    } catch {}
  }
  return normalized;
}

export function applyAccessibilitySettingsToDocument(doc, settings) {
  if (!doc?.documentElement) return false;
  const s = normalizeAccessibilitySettings(settings);
  doc.documentElement.style?.setProperty?.('--kiz-ui-scale', String(s.uiScale));
  doc.documentElement.dataset.colorblind = s.colorblindMode;
  doc.documentElement.dataset.reducedMotion = s.reducedMotion ? '1' : '0';
  doc.documentElement.dataset.reducedFlashing = s.reducedFlashing ? '1' : '0';
  return true;
}
