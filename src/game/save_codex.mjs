/**
 * KIZUNA Local-First Save, Bestiary, 233-Item Codex, Secrets, Settings & Gamepad Adapter
 */

export const SAVE_STORAGE_KEY = 'KIZUNA_PLAYABLE_SAVE_V2';
export const MAX_EXTRACTION_PER_RUN = 3;
export const MAX_STASH_CAPACITY = 60;

export const DEFAULT_KEYBINDS = Object.freeze({
  up: ['KeyW', 'ArrowUp'],
  down: ['KeyS', 'ArrowDown'],
  left: ['KeyA', 'ArrowLeft'],
  right: ['KeyD', 'ArrowRight'],
  dash: ['ShiftLeft', 'ShiftRight'],
  signature: ['Space'],
  potion: ['KeyQ', 'KeyE'],
  interact: ['KeyF'],
  sell: ['KeyG'],
  lockSkillA: ['Digit1'],
  lockSkillB: ['Digit2'],
  inventory: ['Tab', 'KeyI'],
  pause: ['Escape', 'KeyP'],
});

export function createDefaultSaveData() {
  return {
    version: 2,
    settings: {
      masterVol: 0.75, bgmVol: 0.35, sfxVol: 0.85, colorblindMode: 'off',
      shakeScale: 0.85, autoFire: true, lootFilterMode: 'all',
      keybinds: JSON.parse(JSON.stringify(DEFAULT_KEYBINDS)),
    },
    stats: { highestWave: 1, highestNgPlus: 0, totalKills: 0, totalGrazes: 0, totalRuns: 0, victories: 0 },
    secrets: {
      signsCollected: [],
      feathers: 0,
      stones: 0,
      jaminaFound: false,
      gatekeeperCleared: false,
      stormCleared: false,
      spaceInvadersUnlocked: false,
    },
    bestiary: {},
    discoveredItems: [],
    stashUnlocked: false,
    stash: [],
    activeRun: null,
  };
}

export function migrateAndSanitizeSave(raw) {
  const base = createDefaultSaveData();
  if (!raw || typeof raw !== 'object') return base;
  if (raw.settings && typeof raw.settings === 'object') {
    base.settings = {
      ...base.settings,
      ...raw.settings,
      keybinds: { ...base.settings.keybinds, ...(raw.settings.keybinds && typeof raw.settings.keybinds === 'object' ? raw.settings.keybinds : {}) },
    };
  }
  if (raw.stats && typeof raw.stats === 'object') base.stats = { ...base.stats, ...raw.stats };
  if (raw.secrets && typeof raw.secrets === 'object') {
    base.secrets = {
      ...base.secrets,
      ...raw.secrets,
      signsCollected: Array.isArray(raw.secrets.signsCollected) ? Array.from(new Set(raw.secrets.signsCollected)) : [],
    };
  }
  if (raw.bestiary && typeof raw.bestiary === 'object') base.bestiary = { ...raw.bestiary };
  if (Array.isArray(raw.discoveredItems)) base.discoveredItems = Array.from(new Set(raw.discoveredItems.filter((x) => typeof x === 'string')));
  base.stashUnlocked = Boolean(raw.stashUnlocked || (base.stats?.victories || 0) >= 1);
  if (Array.isArray(raw.stash)) {
    base.stash = raw.stash
      .filter((it) => it && typeof it === 'object' && (it.id || it.name))
      .slice(0, MAX_STASH_CAPACITY);
  }
  if (raw.activeRun && typeof raw.activeRun === 'object' && typeof raw.activeRun.wave === 'number') base.activeRun = raw.activeRun;
  return base;
}

export function loadSaveData(storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  if (!storage) return createDefaultSaveData();
  try {
    const raw = storage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return createDefaultSaveData();
    return migrateAndSanitizeSave(JSON.parse(raw));
  } catch (_err) {
    return createDefaultSaveData();
  }
}

export function writeSaveData(data, storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  if (!storage) return false;
  try {
    storage.setItem(SAVE_STORAGE_KEY, JSON.stringify(migrateAndSanitizeSave(data)));
    return true;
  } catch (_err) {
    return false;
  }
}

export function recordBossDefeat(saveData, bossId, clearSec = 30) {
  if (!saveData || !bossId) return;
  const cur = saveData.bestiary[bossId] || { kills: 0, fastestSec: 9999 };
  cur.kills++;
  cur.fastestSec = Math.min(cur.fastestSec, Math.max(1, Math.round(clearSec)));
  saveData.bestiary[bossId] = cur;
}

export function recordDiscoveredItem(saveData, itemId) {
  if (!saveData || !itemId || String(itemId).startsWith('rand_') || String(itemId).startsWith('starter_')) return;
  if (!saveData.discoveredItems.includes(itemId)) saveData.discoveredItems.push(itemId);
}

export function exportSaveJson(saveData) {
  return JSON.stringify(migrateAndSanitizeSave(saveData), null, 2);
}

export function importSaveJson(jsonStr, storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  const clean = migrateAndSanitizeSave(JSON.parse(jsonStr));
  writeSaveData(clean, storage);
  return clean;
}

export function isStashUnlocked(saveData) {
  return Boolean(saveData && (saveData.stashUnlocked || (saveData.stats?.victories || 0) >= 1));
}

export function extractItemsToStash(saveData, selectedItems = []) {
  if (!isStashUnlocked(saveData)) {
    return { ok: false, reason: 'STASH_LOCKED_FIRST_PLAYTHROUGH', extracted: [] };
  }
  if (!Array.isArray(selectedItems) || selectedItems.length === 0) {
    return { ok: false, reason: 'NO_ITEMS_SELECTED', extracted: [] };
  }
  if (selectedItems.length > MAX_EXTRACTION_PER_RUN) {
    return { ok: false, reason: 'EXTRACTION_OVER_3_LIMIT', extracted: [] };
  }
  if (!Array.isArray(saveData.stash)) saveData.stash = [];
  if (saveData.stash.length + selectedItems.length > MAX_STASH_CAPACITY) {
    return { ok: false, reason: 'STASH_FULL', extracted: [] };
  }

  saveData.stashUnlocked = true;
  const stamp = Date.now();
  const extracted = [];
  for (let i = 0; i < selectedItems.length; i++) {
    const src = selectedItems[i];
    if (!src || typeof src !== 'object') continue;
    const cloned = JSON.parse(JSON.stringify(src));
    cloned.extractedAt = stamp;
    saveData.stash.push(cloned);
    extracted.push(cloned);
  }
  return { ok: true, extracted, stashCount: saveData.stash.length };
}

export function withdrawStashItem(saveData, stashIndex) {
  if (!isStashUnlocked(saveData)) {
    return { ok: false, reason: 'STASH_LOCKED_FIRST_PLAYTHROUGH', item: null };
  }
  if (!Array.isArray(saveData.stash) || stashIndex < 0 || stashIndex >= saveData.stash.length) {
    return { ok: false, reason: 'INVALID_STASH_INDEX', item: null };
  }
  const [removed] = saveData.stash.splice(stashIndex, 1);
  return { ok: true, item: JSON.parse(JSON.stringify(removed)) };
}

export function removeStashItem(saveData, stashIndex) {
  if (!Array.isArray(saveData?.stash) || stashIndex < 0 || stashIndex >= saveData.stash.length) return false;
  saveData.stash.splice(stashIndex, 1);
  return true;
}

export function pollGamepadInput(prevButtons = {}) {
  if (typeof navigator === 'undefined' || !navigator.getGamepads) {
    return { connected: false, mx: 0, my: 0, aimX: 0, aimY: 0, hasAimStick: false, fire: false, dashEdge: false, sigEdge: false, potionEdge: false, pauseEdge: false, nextButtons: prevButtons };
  }
  const pads = navigator.getGamepads();
  const pad = pads && Array.from(pads).find((p) => p && p.connected);
  if (!pad) {
    return { connected: false, mx: 0, my: 0, aimX: 0, aimY: 0, hasAimStick: false, fire: false, dashEdge: false, sigEdge: false, potionEdge: false, pauseEdge: false, nextButtons: prevButtons };
  }

  const dead = 0.18;
  const lx = Math.abs(pad.axes[0] || 0) > dead ? pad.axes[0] : 0;
  const ly = Math.abs(pad.axes[1] || 0) > dead ? pad.axes[1] : 0;
  const rx = Math.abs(pad.axes[2] || 0) > dead ? pad.axes[2] : 0;
  const ry = Math.abs(pad.axes[3] || 0) > dead ? pad.axes[3] : 0;

  const isDown = (idx) => Boolean(pad.buttons[idx]?.pressed);
  const dashDown = isDown(0) || isDown(4);
  const sigDown = isDown(2) || isDown(5);
  const potDown = isDown(3);
  const pauseDown = isDown(9);
  const fireDown = isDown(7) || Math.hypot(rx, ry) > 0.35;

  const nextButtons = { dashDown, sigDown, potDown, pauseDown };
  return {
    connected: true, mx: lx, my: ly, aimX: rx, aimY: ry,
    hasAimStick: Math.hypot(rx, ry) > 0.25, fire: fireDown,
    dashEdge: dashDown && !prevButtons.dashDown,
    sigEdge: sigDown && !prevButtons.sigDown,
    potionEdge: potDown && !prevButtons.potDown,
    pauseEdge: pauseDown && !prevButtons.pauseDown,
    nextButtons,
  };
}
