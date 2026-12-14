/**
 * KIZUNA Local-First Save, Bestiary, 233-Item Codex, Secrets, Settings & Gamepad Adapter
 */

export const SAVE_STORAGE_KEY = 'KIZUNA_PLAYABLE_SAVE_V2';
export const SAVE_RECOVERY_KEY = 'KIZUNA_RECOVERY_SNAPSHOT_V2';
export const MAX_EXTRACTION_PER_RUN = 3;
export const MAX_STASH_CAPACITY = 60;
export const MAX_SAVE_REVISION = 10_000_000;

export const VALID_SIGN_IDS = Object.freeze(['ECHO', 'GATE', 'PETAL', 'QUILL', 'RIBBON']);
export const VALID_COLORBLIND_MODES = Object.freeze(['off', 'deuteranopia', 'tritanopia', 'high_contrast']);
export const VALID_LOOT_FILTER_MODES = Object.freeze(['all', 'rare_plus', 'unique_plus']);
export const VALID_RARITIES = Object.freeze(['Magic', 'Rare', 'Unique', 'Set', 'Mythic']);
export const VALID_ELEMENTS = Object.freeze(['physical', 'fire', 'ice', 'lightning', 'poison', 'void']);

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

function clampInt(val, min, max, fallback = min) {
  const n = Math.floor(Number(val));
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function clampNum(val, min, max, fallback = min) {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

export function createDefaultSaveData() {
  return {
    version: 2,
    saveRevision: 1,
    updatedAtMs: 0,
    settings: {
      masterVol: 0.75,
      bgmVol: 0.35,
      sfxVol: 0.85,
      colorblindMode: 'off',
      shakeScale: 0.85,
      autoFire: true,
      skipTutorial: false,
      lootFilterMode: 'all',
      keybinds: JSON.parse(JSON.stringify(DEFAULT_KEYBINDS)),
    },
    stats: {
      highestWave: 1,
      highestNgPlus: 0,
      totalKills: 0,
      totalGrazes: 0,
      totalRuns: 0,
      victories: 0,
    },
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

function sanitizeSettings(rawSettings, fallbackSettings) {
  const s = rawSettings && typeof rawSettings === 'object' ? rawSettings : {};
  const kbOut = {};
  const srcKb = s.keybinds && typeof s.keybinds === 'object' ? s.keybinds : {};
  for (const action of Object.keys(DEFAULT_KEYBINDS)) {
    const rawList = srcKb[action];
    if (Array.isArray(rawList) && rawList.length > 0 && rawList.every((k) => typeof k === 'string' && k.length <= 24)) {
      kbOut[action] = rawList.slice(0, 4);
    } else {
      kbOut[action] = fallbackSettings.keybinds[action].slice();
    }
  }
  return {
    masterVol: Number(clampNum(s.masterVol, 0, 1, fallbackSettings.masterVol).toFixed(2)),
    bgmVol: Number(clampNum(s.bgmVol, 0, 1, fallbackSettings.bgmVol).toFixed(2)),
    sfxVol: Number(clampNum(s.sfxVol, 0, 1, fallbackSettings.sfxVol).toFixed(2)),
    colorblindMode: VALID_COLORBLIND_MODES.includes(s.colorblindMode) ? s.colorblindMode : 'off',
    shakeScale: Number(clampNum(s.shakeScale, 0, 1, fallbackSettings.shakeScale).toFixed(2)),
    autoFire: s.autoFire !== undefined ? Boolean(s.autoFire) : fallbackSettings.autoFire,
    skipTutorial: Boolean(s.skipTutorial),
    lootFilterMode: VALID_LOOT_FILTER_MODES.includes(s.lootFilterMode) ? s.lootFilterMode : 'all',
    keybinds: kbOut,
  };
}

function sanitizeStats(rawStats) {
  const st = rawStats && typeof rawStats === 'object' ? rawStats : {};
  return {
    highestWave: clampInt(st.highestWave, 1, 999, 1),
    highestNgPlus: clampInt(st.highestNgPlus, 0, 99, 0),
    totalKills: clampInt(st.totalKills, 0, 10_000_000, 0),
    totalGrazes: clampInt(st.totalGrazes, 0, 10_000_000, 0),
    totalRuns: clampInt(st.totalRuns, 0, 1_000_000, 0),
    victories: clampInt(st.victories, 0, 100_000, 0),
  };
}

function sanitizeSecrets(rawSecrets) {
  const sec = rawSecrets && typeof rawSecrets === 'object' ? rawSecrets : {};
  const signs = Array.isArray(sec.signsCollected)
    ? Array.from(new Set(sec.signsCollected.filter((id) => VALID_SIGN_IDS.includes(id)))).slice(0, 5)
    : [];
  return {
    signsCollected: signs,
    feathers: clampInt(sec.feathers, 0, 5, 0),
    stones: clampInt(sec.stones, 0, 3, 0),
    jaminaFound: Boolean(sec.jaminaFound),
    gatekeeperCleared: Boolean(sec.gatekeeperCleared),
    stormCleared: Boolean(sec.stormCleared),
    spaceInvadersUnlocked: Boolean(sec.spaceInvadersUnlocked),
  };
}

function sanitizeStashItem(item, validCatalogIds = null) {
  if (!item || typeof item !== 'object' || Array.isArray(item)) return null;
  const idStr = typeof item.id === 'string' ? item.id.slice(0, 80) : '';
  const nameStr = typeof item.name === 'string' ? item.name.slice(0, 96) : '';
  if (!idStr && !nameStr) return null;

  const isProcedural = idStr.startsWith('rand_') || idStr.startsWith('starter_');
  if (validCatalogIds && idStr && !isProcedural && !validCatalogIds.has(idStr)) {
    return null;
  }

  const stars = clampInt(item.stars, 0, 2, 0);
  const starMult = Number(Math.min(1.5, Math.max(1, 1 + stars * 0.25)).toFixed(2));
  const sigStarMult = Number(Math.min(0.6, Math.max(0.5, 0.5 + stars * 0.05)).toFixed(2));
  const out = {
    id: idStr || `rand_${nameStr.toLowerCase().replace(/[^a-z0-9]+/g, '_').slice(0, 32)}`,
    name: nameStr || idStr,
    rarity: VALID_RARITIES.includes(item.rarity) ? item.rarity : 'Magic',
    type: typeof item.type === 'string' ? item.type.slice(0, 32) : 'Sword',
    element: VALID_ELEMENTS.includes(item.element) ? item.element : 'physical',
    stars,
    starMult,
    sigStarMult,
    goldValue: clampInt(item.goldValue, 1, 999999, 65),
  };

  if (typeof item.set === 'string' && item.set.length > 0) out.set = item.set.slice(0, 32);
  if (typeof item.rollQualityPct === 'number') out.rollQualityPct = clampInt(item.rollQualityPct, 0, 100, 50);
  if (typeof item.rolledAt === 'number') out.rolledAt = clampInt(item.rolledAt, 0, Number.MAX_SAFE_INTEGER, 0);
  if (typeof item.extractedAt === 'number') out.extractedAt = clampInt(item.extractedAt, 0, Number.MAX_SAFE_INTEGER, 0);
  if (typeof item.lore === 'string') out.lore = item.lore.slice(0, 280);
  if (item.rolledBaseDmg && typeof item.rolledBaseDmg === 'object') out.rolledBaseDmg = item.rolledBaseDmg;
  if (item.rolledImplicit && typeof item.rolledImplicit === 'object') out.rolledImplicit = item.rolledImplicit;
  if (Array.isArray(item.rolledAffixes)) out.rolledAffixes = item.rolledAffixes.slice(0, 8);
  if (item.spell && typeof item.spell === 'object') out.spell = item.spell;
  return out;
}

export function migrateAndSanitizeSave(raw, validCatalogIds = null) {
  const base = createDefaultSaveData();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return base;

  base.saveRevision = clampInt(raw.saveRevision, 1, MAX_SAVE_REVISION, 1);
  base.updatedAtMs = clampInt(raw.updatedAtMs, 0, Number.MAX_SAFE_INTEGER, 0);
  base.settings = sanitizeSettings(raw.settings, base.settings);
  base.stats = sanitizeStats(raw.stats);
  base.secrets = sanitizeSecrets(raw.secrets);

  if (raw.bestiary && typeof raw.bestiary === 'object' && !Array.isArray(raw.bestiary)) {
    const bKeys = Object.keys(raw.bestiary).slice(0, 64);
    for (const bk of bKeys) {
      const rec = raw.bestiary[bk];
      if (rec && typeof rec === 'object') {
        base.bestiary[String(bk).slice(0, 64)] = {
          kills: clampInt(rec.kills, 0, 100_000, 0),
          fastestSec: clampInt(rec.fastestSec, 1, 999_999, 9999),
        };
      }
    }
  }

  if (Array.isArray(raw.discoveredItems)) {
    base.discoveredItems = Array.from(
      new Set(
        raw.discoveredItems
          .filter((x) => typeof x === 'string' && x.length > 0)
          .map((x) => x.slice(0, 80))
          .filter((id) => !validCatalogIds || validCatalogIds.has(id))
      )
    ).slice(0, 250);
  }

  base.stashUnlocked = Boolean(raw.stashUnlocked || base.stats.victories >= 1);
  if (Array.isArray(raw.stash)) {
    base.stash = raw.stash
      .map((it) => sanitizeStashItem(it, validCatalogIds))
      .filter(Boolean)
      .slice(0, MAX_STASH_CAPACITY);
  }

  if (raw.activeRun && typeof raw.activeRun === 'object' && typeof raw.activeRun.wave === 'number') {
    const ar = raw.activeRun;
    base.activeRun = {
      wave: clampInt(ar.wave, 1, 999, 1),
      heroBase: ar.heroBase === 'sevf' ? 'sevf' : 'sev',
      gold: clampInt(ar.gold, 0, 99_999_999, 180),
      equipped: ar.equipped && typeof ar.equipped === 'object' ? ar.equipped : null,
      backpack: Array.isArray(ar.backpack) ? ar.backpack.slice(0, 24) : [],
      kills: clampInt(ar.kills, 0, 1_000_000, 0),
      grazes: clampInt(ar.grazes, 0, 1_000_000, 0),
    };
  }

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

export function writeSaveData(
  data,
  storage = typeof localStorage !== 'undefined' ? localStorage : null,
  options = {}
) {
  const clean = migrateAndSanitizeSave(data);
  if (!options.preserveRevision) {
    clean.saveRevision = clampInt((Number(clean.saveRevision) || 1) + 1, 1, MAX_SAVE_REVISION, 1);
  }
  if (!options.preserveTimestamp) {
    clean.updatedAtMs = Date.now();
  }
  if (data && typeof data === 'object') {
    data.saveRevision = clean.saveRevision;
    data.updatedAtMs = clean.updatedAtMs;
  }
  if (!storage) return false;
  try {
    storage.setItem(SAVE_STORAGE_KEY, JSON.stringify(clean));
    return true;
  } catch (_err) {
    return false;
  }
}

export function createRecoverySnapshot(
  saveData,
  storage = typeof localStorage !== 'undefined' ? localStorage : null,
  reason = 'pre_cloud_restore'
) {
  const clean = migrateAndSanitizeSave(saveData);
  const snapshot = {
    capturedAtMs: Date.now(),
    reason: String(reason || 'pre_cloud_restore').slice(0, 48),
    saveData: clean,
  };
  if (storage) {
    try {
      storage.setItem(SAVE_RECOVERY_KEY, JSON.stringify(snapshot));
    } catch (_err) {
      return null;
    }
  }
  return snapshot;
}

export function loadRecoverySnapshot(storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  if (!storage) return null;
  try {
    const raw = storage.getItem(SAVE_RECOVERY_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || !parsed.saveData) return null;
    return {
      capturedAtMs: clampInt(parsed.capturedAtMs, 0, Number.MAX_SAFE_INTEGER, 0),
      reason: String(parsed.reason || 'recovery'),
      saveData: migrateAndSanitizeSave(parsed.saveData),
    };
  } catch (_err) {
    return null;
  }
}

export function restoreFromRecoverySnapshot(storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  const snap = loadRecoverySnapshot(storage);
  if (!snap) return { ok: false, reason: 'NO_RECOVERY_SNAPSHOT', saveData: null };
  const clean = migrateAndSanitizeSave(snap.saveData);
  clean.saveRevision = clampInt((clean.saveRevision || 1) + 1, 1, MAX_SAVE_REVISION, 1);
  clean.updatedAtMs = Date.now();
  writeSaveData(clean, storage, { preserveRevision: true, preserveTimestamp: true });
  return { ok: true, capturedAtMs: snap.capturedAtMs, saveData: clean };
}

export function compareSaveRevisions(localRaw, cloudRaw) {
  const local = migrateAndSanitizeSave(localRaw);
  const cloud = migrateAndSanitizeSave(cloudRaw);
  const localRev = local.saveRevision || 1;
  const cloudRev = cloud.saveRevision || 1;
  const localSummary = {
    saveRevision: localRev,
    highestWave: local.stats.highestWave,
    victories: local.stats.victories,
    stashCount: local.stash.length,
    discoveredCount: local.discoveredItems.length,
    updatedAtMs: local.updatedAtMs || 0,
  };
  const cloudSummary = {
    saveRevision: cloudRev,
    highestWave: cloud.stats.highestWave,
    victories: cloud.stats.victories,
    stashCount: cloud.stash.length,
    discoveredCount: cloud.discoveredItems.length,
    updatedAtMs: cloud.updatedAtMs || 0,
  };

  const isIdentical =
    localRev === cloudRev &&
    localSummary.highestWave === cloudSummary.highestWave &&
    localSummary.victories === cloudSummary.victories &&
    localSummary.stashCount === cloudSummary.stashCount &&
    localSummary.discoveredCount === cloudSummary.discoveredCount;

  let direction = 'identical';
  if (!isIdentical) {
    if (cloudRev > localRev && cloudSummary.highestWave >= localSummary.highestWave && cloudSummary.victories >= localSummary.victories) {
      direction = 'cloud_newer';
    } else if (localRev > cloudRev && localSummary.highestWave >= cloudSummary.highestWave && localSummary.victories >= cloudSummary.victories) {
      direction = 'local_newer';
    } else {
      direction = 'diverged';
    }
  }

  return {
    diffFound: !isIdentical,
    requiresConfirmation: !isIdentical,
    direction,
    localSummary,
    cloudSummary,
  };
}

/**
 * Post-restore validation & repair gate: runs before replacing local save data.
 * Rejects tampered payloads, owner mismatches, bad schema versions, and forbidden
 * privilege fields while validating stash items, stars, NG tier, and secret flags.
 */
export function validateAndRepairRestoredSave(rawCandidate, validCatalogIds = null, expectedOwnerUid = null, meta = null) {
  const errors = [];
  const warnings = [];
  let repairedCount = 0;

  if (!rawCandidate || typeof rawCandidate !== 'object' || Array.isArray(rawCandidate)) {
    return { ok: false, errors: ['INVALID_PAYLOAD_OBJECT'], warnings, repairedCount: 0, saveData: null };
  }

  if (meta && typeof meta === 'object') {
    if (expectedOwnerUid && meta.ownerId && meta.ownerId !== expectedOwnerUid) {
      errors.push('OWNER_UID_MISMATCH');
    }
    if (meta.schemaVersion !== undefined && meta.schemaVersion !== 2) {
      errors.push('UNSUPPORTED_SCHEMA_VERSION');
    }
  }

  if (rawCandidate.version !== 2) {
    errors.push('INVALID_PAYLOAD_VERSION');
  }

  const forbiddenKeys = ['isAdmin', 'admin', 'role', 'roles', 'permissions', 'privileged', 'ownerOverride'];
  for (const fk of forbiddenKeys) {
    if (fk in rawCandidate || (rawCandidate.settings && fk in rawCandidate.settings) || (rawCandidate.stats && fk in rawCandidate.stats)) {
      errors.push(`FORBIDDEN_PRIVILEGE_FIELD:${fk}`);
    }
  }

  if (errors.length > 0) {
    return { ok: false, errors, warnings, repairedCount: 0, saveData: null };
  }

  if (Array.isArray(rawCandidate.stash)) {
    for (const stItem of rawCandidate.stash) {
      if (!stItem || typeof stItem !== 'object') { repairedCount++; warnings.push('Removed malformed stash entry'); continue; }
      if (typeof stItem.stars === 'number' && (stItem.stars < 0 || stItem.stars > 2)) {
        repairedCount++; warnings.push(`Clamped out-of-range item stars on ${stItem.name || stItem.id}`);
      }
      const idStr = typeof stItem.id === 'string' ? stItem.id : '';
      const isProc = idStr.startsWith('rand_') || idStr.startsWith('starter_');
      if (validCatalogIds && idStr && !isProc && !validCatalogIds.has(idStr)) {
        repairedCount++; warnings.push(`Stripped unrecognized catalog item ${idStr}`);
      }
    }
  }

  if (rawCandidate.secrets) {
    if ((rawCandidate.secrets.feathers || 0) > 5 || (rawCandidate.secrets.stones || 0) > 3) {
      repairedCount++;
      warnings.push('Clamped out-of-bounds secret counters');
    }
  }

  const clean = migrateAndSanitizeSave(rawCandidate, validCatalogIds);
  return {
    ok: true,
    errors: [],
    warnings,
    repairedCount,
    saveData: clean,
  };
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
  writeSaveData(clean, storage, { preserveRevision: false });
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
    connected: true,
    mx: lx,
    my: ly,
    aimX: rx,
    aimY: ry,
    hasAimStick: Math.hypot(rx, ry) > 0.25,
    fire: fireDown,
    dashEdge: dashDown && !prevButtons.dashDown,
    sigEdge: sigDown && !prevButtons.sigDown,
    potionEdge: potDown && !prevButtons.potDown,
    pauseEdge: pauseDown && !prevButtons.pauseDown,
    nextButtons,
  };
}
