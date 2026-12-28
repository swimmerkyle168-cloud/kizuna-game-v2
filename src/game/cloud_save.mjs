/**
 * KIZUNA Hybrid Cloud Save Backup Module (Firebase Auth + Firestore)
 *
 * Strictly manual user-triggered Cloud Backup Upload & Restore in Settings.
 * Zero network I/O during the 60 Hz gameplay simulation loop.
 */
import {
  migrateAndSanitizeSave,
  validateAndRepairRestoredSave,
  MAX_STASH_CAPACITY,
  MAX_SAVE_REVISION,
} from './save_codex.mjs';
import { MASTER_233_ITEMS_CATALOG } from './loot_economy.mjs';
import { normalizeSisterName } from './canonical_names.mjs';

const FIREBASE_CDN_VERSION = '11.4.0';
export const MAX_CLOUD_DOCUMENT_BYTES = 900_000;

export const OperationType = Object.freeze({
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete',
  LIST: 'list',
  GET: 'get',
  WRITE: 'write',
});

const ID_PATTERN = /^[a-zA-Z0-9_\-]+$/;
const LABEL_PATTERN = /^[a-zA-Z0-9_\- ]+$/;
const VALID_CATALOG_ID_SET = new Set(MASTER_233_ITEMS_CATALOG.map((it) => it.id));

const FORBIDDEN_OBJ_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const VALID_SIGN_ID_SET = new Set(['ECHO', 'GATE', 'PETAL', 'QUILL', 'RIBBON']);
const ALLOWED_KEYBIND_ACTIONS = new Set(['up', 'down', 'left', 'right', 'dash', 'signature', 'interact', 'pause', 'codex']);
const KEYCODE_PATTERN = /^[A-Za-z0-9_]{1,24}$/;

function clampInt(val, min, max, fallback = min) {
  const n = Math.floor(Number(val));
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function compactObjectKeys(obj, maxKeys, allowedKeys = null) {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return {};
  const out = {};
  const ownKeys = Object.keys(obj).filter((k) => !FORBIDDEN_OBJ_KEYS.has(k));
  const keys = (allowedKeys ? ownKeys.filter((k) => allowedKeys.includes(k)) : ownKeys).slice(0, maxKeys);
  for (const k of keys) {
    if (obj[k] !== undefined) out[k] = obj[k];
  }
  return out;
}

function sanitizeCloudKeybinds(rawKeybinds) {
  if (!rawKeybinds || typeof rawKeybinds !== 'object' || Array.isArray(rawKeybinds)) return undefined;
  const out = {};
  for (const action of ALLOWED_KEYBIND_ACTIONS) {
    if (!Object.prototype.hasOwnProperty.call(rawKeybinds, action)) continue;
    const arr = Array.isArray(rawKeybinds[action]) ? rawKeybinds[action] : [];
    out[action] = arr
      .filter((code) => typeof code === 'string' && KEYCODE_PATTERN.test(code))
      .slice(0, 4);
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

function compactStashItem(item) {
  if (!item || typeof item !== 'object') return null;
  const out = {};
  const allowed = [
    'id', 'instanceId', 'name', 'rarity', 'type', 'slot', 'element', 'set', 'stars', 'starMult', 'sigStarMult',
    'goldValue', 'rollQualityPct', 'isPerfect', 'isRandomDrop', 'rolledAt', 'extractedAt', 'lore',
    'rolledBaseDmg', 'rolledImplicit', 'rolledAffixes', 'rolledTraits', 'specialSpell',
    'traits', 'prefixes', 'suffixes', 'artRecipe', 'customPrimaryHex', 'customHiHex', 'damagedLegacyStats',
  ];
  for (const k of allowed) {
    if (Object.prototype.hasOwnProperty.call(item, k) && item[k] !== undefined) out[k] = item[k];
  }
  if (!out.id && !out.name) return null;
  return out;
}

function measureUtf8Bytes(obj) {
  const json = JSON.stringify(obj);
  if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(json).length;
  return json.length;
}

export function migrateCloudPayloadToV3(rawSaveData, validCatalogIds = VALID_CATALOG_ID_SET) {
  if (!rawSaveData || typeof rawSaveData !== 'object' || Array.isArray(rawSaveData)) {
    return migrateAndSanitizeSave(null, validCatalogIds);
  }
  const cloned = compactObjectKeys(rawSaveData, 64);
  // Upgrade legacy v1 shapes cleanly before v3 sanitization
  if ((cloned.version === 1 || !cloned.version) && cloned.saveData && typeof cloned.saveData === 'object' && !Array.isArray(cloned.saveData)) {
    Object.assign(cloned, compactObjectKeys(cloned.saveData, 64));
  }
  if (cloned.equipped && !cloned.activeRun) {
    cloned.activeRun = {
      wave: cloned.highestWave || cloned.stats?.highestWave || 1,
      heroBase: cloned.heroBase || 'sev',
      gold: cloned.gold || 0,
      equipped: cloned.equipped,
      backpack: Array.isArray(cloned.backpack) ? cloned.backpack : [],
    };
  }
  return migrateAndSanitizeSave(cloned, validCatalogIds);
}

/**
 * Pure blueprint-synchronized payload builder (safe for Node unit testing).
 * Enforces exact keys, types, regex patterns, monotonic saveRevision, and volumetric bounds
 * matching firebase-blueprint.json and firestore.rules.
 */
export function buildCloudSaveDocument(rawSaveData, ownerUid, label = 'Citadel Primary Backup') {
  const uid = String(ownerUid || '').trim();
  if (!uid || uid.length > 128 || !ID_PATTERN.test(uid)) {
    throw new Error('INVALID_OWNER_UID');
  }

  const sanitized = migrateCloudPayloadToV3(rawSaveData, null);
  const discoveredItems = (sanitized.discoveredItems || [])
    .filter((x) => typeof x === 'string' && x.length > 0)
    .map((x) => x.slice(0, 80))
    .slice(0, 250);

  const stash = (sanitized.stash || [])
    .map(compactStashItem)
    .filter(Boolean)
    .slice(0, MAX_STASH_CAPACITY);

  const bestiary = {};
  const bKeys = Object.keys(sanitized.bestiary || {}).filter((bk) => !FORBIDDEN_OBJ_KEYS.has(bk)).slice(0, 64);
  for (const bk of bKeys) {
    const rec = sanitized.bestiary[bk];
    if (rec && typeof rec === 'object') {
      bestiary[String(bk).slice(0, 64)] = {
        kills: clampInt(rec.kills, 0, 100000, 0),
        fastestSec: clampInt(rec.fastestSec, 1, 999999, 9999),
      };
    }
  }

  const safeLabelRaw = String(label || 'Citadel Primary Backup').replace(/[^a-zA-Z0-9_\- ]/g, '').trim();
  const saveLabel = (safeLabelRaw || 'Citadel Primary Backup').slice(0, 64);
  if (!LABEL_PATTERN.test(saveLabel)) {
    throw new Error('INVALID_SAVE_LABEL');
  }

  const rawSettings = compactObjectKeys(sanitized.settings, 12, [
    'masterVol', 'bgmVol', 'sfxVol', 'colorblindMode', 'shakeScale',
    'autoFire', 'skipTutorial', 'lootFilterMode', 'keybinds',
  ]);
  const cleanKeybinds = sanitizeCloudKeybinds(rawSettings.keybinds);
  const settings = {
    masterVol: Math.max(0, Math.min(1, Number(rawSettings.masterVol) || 0.7)),
    bgmVol: Math.max(0, Math.min(1, Number(rawSettings.bgmVol) || 0.55)),
    sfxVol: Math.max(0, Math.min(1, Number(rawSettings.sfxVol) || 0.75)),
    colorblindMode: ['off', 'deuteranopia', 'tritanopia', 'high_contrast'].includes(rawSettings.colorblindMode)
      ? rawSettings.colorblindMode
      : 'off',
    shakeScale: Math.max(0, Math.min(1, Number(rawSettings.shakeScale ?? 0.85))),
    autoFire: Boolean(rawSettings.autoFire),
    skipTutorial: Boolean(rawSettings.skipTutorial),
    lootFilterMode: ['all', 'rare_plus', 'unique_plus'].includes(rawSettings.lootFilterMode)
      ? rawSettings.lootFilterMode
      : 'all',
    ...(cleanKeybinds ? { keybinds: cleanKeybinds } : {}),
  };

  const rawStats = sanitized.stats || {};
  const stats = {
    highestWave: clampInt(rawStats.highestWave, 1, 999, 1),
    highestNgPlus: clampInt(rawStats.highestNgPlus, 0, 99, 0),
    highestClearedNgPlus: clampInt(rawStats.highestClearedNgPlus, 0, 99, 0),
    ngPlusClears: clampInt(rawStats.ngPlusClears, 0, 100000, 0),
    totalKills: clampInt(rawStats.totalKills, 0, 10000000, 0),
    totalGrazes: clampInt(rawStats.totalGrazes, 0, 10000000, 0),
    totalRuns: clampInt(rawStats.totalRuns, 0, 1000000, 0),
    victories: clampInt(rawStats.victories, 0, 100000, 0),
  };

  const rawSecrets = sanitized.secrets || {};
  const secrets = {
    signsCollected: Array.isArray(rawSecrets.signsCollected)
      ? rawSecrets.signsCollected.filter((s) => typeof s === 'string' && VALID_SIGN_ID_SET.has(s)).slice(0, 5)
      : [],
    feathers: clampInt(rawSecrets.feathers, 0, 5, 0),
    stones: clampInt(rawSecrets.stones, 0, 3, 0),
    jaminaFound: Boolean(rawSecrets.jaminaFound),
    gatekeeperCleared: Boolean(rawSecrets.gatekeeperCleared),
    stormCleared: Boolean(rawSecrets.stormCleared),
    porkKingCleared: Boolean(rawSecrets.porkKingCleared),
    spaceInvadersUnlocked: Boolean(rawSecrets.spaceInvadersUnlocked),
  };

  const safeSisterName = normalizeSisterName(sanitized.sisterName || sanitized.character?.sisterName);
  const payload = {
    version: 3,
    saveRevision: clampInt(sanitized.saveRevision, 1, MAX_SAVE_REVISION, 1),
    updatedAtMs: clampInt(sanitized.updatedAtMs, 0, Number.MAX_SAFE_INTEGER, 0),
    sisterName: safeSisterName,
    settings,
    stats,
    secrets,
    bestiary,
    discoveredItems,
    stashUnlocked: Boolean(sanitized.stashUnlocked),
    stash,
    activeRun: sanitized.activeRun && typeof sanitized.activeRun === 'object'
      ? compactObjectKeys({ ...sanitized.activeRun, sisterName: normalizeSisterName(sanitized.activeRun.sisterName || safeSisterName) }, 24, [
          'wave', 'mainLevelIndex', 'mainLevelsCompleted', 'secretLevelsCompleted',
          'totalLevelsCompleted', 'ngPlus', 'runSeed', 'heroBase', 'sisterName', 'gold',
          'equipped', 'backpack', 'schedule', 'bossAppearanceCount',
          'recoveryInventory', 'kills', 'grazes', 'defeatedHistory', 'seenTriggers',
          'storyBeatsSeen', 'bossLoreSeen', 'storyFlags', 'hubVisited',
        ])
      : null,
  };

  const docObj = {
    ownerId: uid,
    schemaVersion: 3,
    saveRevision: payload.saveRevision,
    backupTimestampMs: Date.now(),
    saveLabel,
    stashCount: stash.length,
    highestWave: clampInt(sanitized.stats?.highestWave, 1, 999, 1),
    victories: clampInt(sanitized.stats?.victories, 0, 100000, 0),
    payload,
  };

  const byteSize = measureUtf8Bytes(docObj);
  if (byteSize > MAX_CLOUD_DOCUMENT_BYTES) {
    throw new Error('CLOUD_SAVE_PAYLOAD_TOO_LARGE');
  }

  return docObj;
}

let cachedContextPromise = null;

/**
 * Redacts PII (email, displayName, tokens, providerData) and save contents from error telemetry.
 */
function createStructuredFirestoreError(error, operationType, path, authInstance = null) {
  const user = authInstance?.currentUser || null;
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path,
    authState: {
      signedIn: Boolean(user?.uid),
      emailVerified: Boolean(user?.emailVerified),
      isAnonymous: Boolean(user?.isAnonymous),
    },
  };
  const serialized = JSON.stringify(errInfo);
  console.error('Firestore Operation Rejected:', serialized);
  return new Error(errInfo.error || serialized);
}

export function handleFirestoreError(error, operationType, path, authInstance = null) {
  throw createStructuredFirestoreError(error, operationType, path, authInstance);
}

async function fetchFirebaseConfig() {
  const res = await fetch('/api/firebase-config');
  if (res.ok) return res.json();
  const fallback = await fetch('/firebase-applet-config.json');
  if (!fallback.ok) throw new Error('FIREBASE_CONFIG_UNAVAILABLE');
  return fallback.json();
}

export async function initCloudSaveContext() {
  if (cachedContextPromise) return cachedContextPromise;
  cachedContextPromise = (async () => {
    const cfg = await fetchFirebaseConfig();
    if (!cfg?.apiKey || !cfg?.projectId || cfg.projectId === 'remixed-project-id') {
      throw new Error('FIREBASE_NOT_CONFIGURED');
    }
    const base = `https://www.gstatic.com/firebasejs/${FIREBASE_CDN_VERSION}`;
    const [appMod, authMod, fsMod] = await Promise.all([
      import(`${base}/firebase-app.js`),
      import(`${base}/firebase-auth.js`),
      import(`${base}/firebase-firestore.js`),
    ]);

    const app = appMod.getApps().length ? appMod.getApp() : appMod.initializeApp(cfg);
    const db = cfg.firestoreDatabaseId
      ? fsMod.getFirestore(app, cfg.firestoreDatabaseId)
      : fsMod.getFirestore(app);
    const auth = authMod.getAuth(app);
    const googleProvider = new authMod.GoogleAuthProvider();

    try {
      await fsMod.getDocFromServer(fsMod.doc(db, 'test', 'connection'));
    } catch (error) {
      if (error instanceof Error && error.message.includes('the client is offline')) {
        console.error('Firebase client offline check failed.');
      }
    }

    return { app, auth, db, googleProvider, authMod, fsMod, cfg };
  })().catch((err) => {
    cachedContextPromise = null;
    throw err;
  });
  return cachedContextPromise;
}

export async function subscribeCloudAuth(callback) {
  const ctx = await initCloudSaveContext();
  return ctx.authMod.onAuthStateChanged(ctx.auth, (user) => callback(user, ctx));
}

export async function signInCloudWithGoogle() {
  const ctx = await initCloudSaveContext();
  const cred = await ctx.authMod.signInWithPopup(ctx.auth, ctx.googleProvider);
  return cred.user;
}

export async function signOutCloud() {
  const ctx = await initCloudSaveContext();
  await ctx.authMod.signOut(ctx.auth);
}

export async function uploadCloudBackup(saveData, saveLabel = 'Citadel Primary Backup') {
  const t0 = performance.now();
  const ctx = await initCloudSaveContext();
  const user = ctx.auth.currentUser;
  if (!user || !user.uid) throw new Error('AUTH_REQUIRED');
  if (!user.emailVerified) throw new Error('EMAIL_VERIFICATION_REQUIRED');

  const docPath = `users/${user.uid}/saves/primary`;
  const ref = ctx.fsMod.doc(ctx.db, 'users', user.uid, 'saves', 'primary');
  const docBody = buildCloudSaveDocument(saveData, user.uid, saveLabel);

  let existingSnap;
  try {
    existingSnap = await ctx.fsMod.getDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, docPath, ctx.auth);
  }

  if (!existingSnap.exists()) {
    try {
      await ctx.fsMod.setDoc(ref, {
        ...docBody,
        createdAt: ctx.fsMod.serverTimestamp(),
        updatedAt: ctx.fsMod.serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, docPath, ctx.auth);
    }
  } else {
    const existingRev = clampInt(existingSnap.data()?.saveRevision, 1, MAX_SAVE_REVISION, 1);
    const nextRev = Math.max(existingRev, docBody.saveRevision);
    docBody.saveRevision = nextRev;
    docBody.payload.saveRevision = nextRev;

    try {
      await ctx.fsMod.updateDoc(ref, {
        schemaVersion: docBody.schemaVersion,
        saveRevision: docBody.saveRevision,
        backupTimestampMs: docBody.backupTimestampMs,
        saveLabel: docBody.saveLabel,
        stashCount: docBody.stashCount,
        highestWave: docBody.highestWave,
        victories: docBody.victories,
        payload: docBody.payload,
        updatedAt: ctx.fsMod.serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, docPath, ctx.auth);
    }
  }

  return {
    ok: true,
    saveRevision: docBody.saveRevision,
    backupTimestampMs: docBody.backupTimestampMs,
    stashCount: docBody.stashCount,
    highestWave: docBody.highestWave,
    victories: docBody.victories,
    payloadBytes: measureUtf8Bytes(docBody),
    perfMs: Number((performance.now() - t0).toFixed(2)),
  };
}

/**
 * Downloads and validates the cloud candidate WITHOUT overwriting local storage.
 * The caller runs revision diffing + recovery snapshot + confirmation modal before committing.
 */
export async function downloadCloudBackup() {
  const t0 = performance.now();
  const ctx = await initCloudSaveContext();
  const user = ctx.auth.currentUser;
  if (!user || !user.uid) throw new Error('AUTH_REQUIRED');
  if (!user.emailVerified) throw new Error('EMAIL_VERIFICATION_REQUIRED');

  const docPath = `users/${user.uid}/saves/primary`;
  const ref = ctx.fsMod.doc(ctx.db, 'users', user.uid, 'saves', 'primary');

  let snap;
  try {
    snap = await ctx.fsMod.getDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, docPath, ctx.auth);
  }

  if (!snap.exists()) {
    return { found: false, corrupted: false, saveData: null, meta: null, perfMs: Number((performance.now() - t0).toFixed(2)) };
  }

  const raw = snap.data();
  const validation = validateAndRepairRestoredSave(raw?.payload, VALID_CATALOG_ID_SET, user.uid, raw);
  if (!validation.ok || !validation.saveData) {
    return {
      found: true,
      corrupted: true,
      errors: validation.errors,
      warnings: validation.warnings,
      saveData: null,
      meta: null,
      perfMs: Number((performance.now() - t0).toFixed(2)),
    };
  }

  const cleanSave = validation.saveData;
  cleanSave.saveRevision = clampInt(raw?.saveRevision ?? cleanSave.saveRevision, 1, MAX_SAVE_REVISION, 1);

  return {
    found: true,
    corrupted: false,
    errors: [],
    warnings: validation.warnings,
    repairedCount: validation.repairedCount,
    saveData: cleanSave,
    meta: {
      saveLabel: raw?.saveLabel || 'Citadel Primary Backup',
      saveRevision: cleanSave.saveRevision,
      backupTimestampMs: clampInt(raw?.backupTimestampMs ?? cleanSave.updatedAtMs, 0, Number.MAX_SAFE_INTEGER, 0),
      stashCount: raw?.stashCount ?? cleanSave.stash.length,
      highestWave: raw?.highestWave ?? cleanSave.stats.highestWave,
      victories: raw?.victories ?? cleanSave.stats.victories,
    },
    perfMs: Number((performance.now() - t0).toFixed(2)),
  };
}
