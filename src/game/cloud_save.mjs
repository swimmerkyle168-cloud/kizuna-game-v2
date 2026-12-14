/**
 * KIZUNA Hybrid Cloud Save Backup Module (Firebase Auth + Firestore)
 *
 * Strictly manual user-triggered Cloud Backup & Restore in Settings.
 * Zero network I/O during the 60 Hz gameplay simulation loop.
 */
import { migrateAndSanitizeSave, MAX_STASH_CAPACITY } from './save_codex.mjs';

const FIREBASE_CDN_VERSION = '11.4.0';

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

function clampInt(val, min, max, fallback = min) {
  const n = Math.floor(Number(val));
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function compactObjectKeys(obj, maxKeys) {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return {};
  const out = {};
  const keys = Object.keys(obj).slice(0, maxKeys);
  for (const k of keys) {
    if (obj[k] !== undefined) out[k] = obj[k];
  }
  return out;
}

function compactStashItem(item) {
  if (!item || typeof item !== 'object') return null;
  const out = {};
  const allowed = [
    'id', 'name', 'rarity', 'type', 'element', 'set', 'stars', 'starMult', 'sigStarMult',
    'goldValue', 'rollQualityPct', 'rolledAt', 'extractedAt', 'lore',
    'rolledBaseDmg', 'rolledImplicit', 'rolledAffixes', 'spell',
  ];
  for (const k of allowed) {
    if (item[k] !== undefined) out[k] = item[k];
  }
  if (!out.id && !out.name) return null;
  return out;
}

/**
 * Pure blueprint-synchronized payload builder (safe for Node unit testing).
 * Enforces exact keys, types, regex patterns, and volumetric limits matching
 * firebase-blueprint.json and firestore.rules.
 */
export function buildCloudSaveDocument(rawSaveData, ownerUid, label = 'Citadel Primary Backup') {
  const uid = String(ownerUid || '').trim();
  if (!uid || uid.length > 128 || !ID_PATTERN.test(uid)) {
    throw new Error('INVALID_OWNER_UID');
  }

  const sanitized = migrateAndSanitizeSave(rawSaveData);
  const discoveredItems = (sanitized.discoveredItems || [])
    .filter((x) => typeof x === 'string' && x.length > 0)
    .map((x) => x.slice(0, 80))
    .slice(0, 250);

  const stash = (sanitized.stash || [])
    .map(compactStashItem)
    .filter(Boolean)
    .slice(0, MAX_STASH_CAPACITY);

  const bestiary = {};
  const bKeys = Object.keys(sanitized.bestiary || {}).slice(0, 64);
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

  const payload = {
    version: 2,
    settings: compactObjectKeys(sanitized.settings, 24),
    stats: compactObjectKeys(sanitized.stats, 24),
    secrets: compactObjectKeys(sanitized.secrets, 24),
    bestiary,
    discoveredItems,
    stashUnlocked: Boolean(sanitized.stashUnlocked),
    stash,
    activeRun: sanitized.activeRun && typeof sanitized.activeRun === 'object'
      ? compactObjectKeys(sanitized.activeRun, 16)
      : null,
  };

  return {
    ownerId: uid,
    schemaVersion: 2,
    saveLabel,
    stashCount: stash.length,
    highestWave: clampInt(sanitized.stats?.highestWave, 1, 999, 1),
    victories: clampInt(sanitized.stats?.victories, 0, 100000, 0),
    payload,
  };
}

let cachedContextPromise = null;

function createStructuredFirestoreError(error, operationType, path, authInstance = null) {
  const user = authInstance?.currentUser || null;
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: user?.uid ?? null,
      email: user?.email ?? null,
      emailVerified: user?.emailVerified ?? null,
      isAnonymous: user?.isAnonymous ?? null,
      tenantId: user?.tenantId ?? null,
      providerInfo: Array.isArray(user?.providerData)
        ? user.providerData.map((p) => ({ providerId: p.providerId ?? null, email: p.email ?? null }))
        : [],
    },
    operationType,
    path,
  };
  const serialized = JSON.stringify(errInfo);
  console.error('Firestore Error: ', serialized);
  return new Error(serialized);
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

    // Required startup connectivity check per Firebase integration specification
    try {
      await fsMod.getDocFromServer(fsMod.doc(db, 'test', 'connection'));
    } catch (error) {
      if (error instanceof Error && error.message.includes('the client is offline')) {
        console.error('Please check your Firebase configuration.');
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
    try {
      await ctx.fsMod.updateDoc(ref, {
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
    stashCount: docBody.stashCount,
    highestWave: docBody.highestWave,
    victories: docBody.victories,
  };
}

export async function downloadCloudBackup() {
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
    return { found: false, saveData: null, meta: null };
  }
  const raw = snap.data();
  const cleanSave = migrateAndSanitizeSave(raw?.payload);
  return {
    found: true,
    saveData: cleanSave,
    meta: {
      saveLabel: raw?.saveLabel || 'Citadel Primary Backup',
      stashCount: raw?.stashCount ?? cleanSave.stash.length,
      highestWave: raw?.highestWave ?? cleanSave.stats.highestWave,
      victories: raw?.victories ?? cleanSave.stats.victories,
    },
  };
}
