/**
 * ANVIL2D / KIZUNA — Offline-First Creator Authoring Store (IndexedDB + Non-Destructive Undo/Redo)
 *
 * Provides:
 *   1. IndexedDB persistence (`anvil2d_offline_creator_v1`) with `packages`, `snapshots`,
 *      `review_notes`, and `recovery_meta` object stores (plus safe in-memory/localStorage fallback).
 *   2. Non-destructive bounded Undo/Redo command stack (>= 60 steps) that never mutates `baseSnapshot`.
 *   3. Manual Save (`Ctrl+S`), debounced Autosave, Crash/Local Recovery detection, and Named Versioned Snapshots.
 *   4. Two-Mode Offline Connectivity probe:
 *        - ONLINE: local server.js + AI endpoints reachable
 *        - LOCAL_SERVER_AI_OFFLINE: server.js running, AI/internet unreachable
 *        - FULLY_OFFLINE: server.js stopped / network blocked (IndexedDB + local file export/import)
 */

import {
  deepClonePackageData,
  refreshCreatorAssetPackageIntegrity,
} from '../shared/creator_asset_package.mjs';

export const OFFLINE_CREATOR_DB_NAME = 'anvil2d_offline_creator_v1';
export const OFFLINE_CREATOR_DB_VERSION = 1;
export const OFFLINE_STORES = Object.freeze({
  PACKAGES: 'packages',
  SNAPSHOTS: 'snapshots',
  REVIEW_NOTES: 'review_notes',
  RECOVERY_META: 'recovery_meta',
});

export const OFFLINE_MODES = Object.freeze({
  ONLINE: 'ONLINE',
  LOCAL_SERVER_AI_OFFLINE: 'LOCAL_SERVER_AI_OFFLINE',
  FULLY_OFFLINE: 'FULLY_OFFLINE',
});

const LS_FALLBACK_PREFIX = 'anvil2d_offline_creator_fb_v1_';

/* ============================================================================
 * 1. BOUNDED NON-DESTRUCTIVE UNDO / REDO STACK (>= 60 STEPS)
 * ============================================================================ */

export class OfflineUndoRedoStack {
  constructor(initialPackage = null, maxSteps = 60) {
    this.maxSteps = Math.max(50, Number(maxSteps) || 60);
    this._undo = [];
    this._redo = [];
    this._current = initialPackage ? deepClonePackageData(initialPackage) : null;
    this._baseSnapshot = initialPackage?.baseSnapshot ? deepClonePackageData(initialPackage.baseSnapshot) : null;
    this._baseHash = initialPackage?.baseHash ?? null;
  }

  reset(pkg) {
    this._undo = [];
    this._redo = [];
    this._current = pkg ? deepClonePackageData(pkg) : null;
    this._baseSnapshot = pkg?.baseSnapshot ? deepClonePackageData(pkg.baseSnapshot) : null;
    this._baseHash = pkg?.baseHash ?? null;
    return this.getCurrent();
  }

  _preserveBase(pkg) {
    const cloned = deepClonePackageData(pkg);
    cloned.baseSnapshot = this._baseSnapshot ? deepClonePackageData(this._baseSnapshot) : null;
    cloned.baseHash = this._baseHash ?? null;
    return cloned;
  }

  getCurrent() {
    return this._current ? deepClonePackageData(this._current) : null;
  }

  canUndo() {
    return this._undo.length > 0;
  }

  canRedo() {
    return this._redo.length > 0;
  }

  getDepth() {
    return {
      undoCount: this._undo.length,
      redoCount: this._redo.length,
      maxSteps: this.maxSteps,
    };
  }

  push(nextPkg, label = 'Edit') {
    if (!nextPkg) return null;
    if (this._current) {
      this._undo.push({
        label: String(label || 'Edit'),
        at: Date.now(),
        pkg: deepClonePackageData(this._current),
      });
      if (this._undo.length > this.maxSteps) {
        this._undo.shift();
      }
    }
    this._current = this._preserveBase(nextPkg);
    this._redo.length = 0;
    return this.getCurrent();
  }

  undo() {
    if (!this._undo.length) return null;
    const prev = this._undo.pop();
    if (this._current) {
      this._redo.push({
        label: prev.label,
        at: Date.now(),
        pkg: deepClonePackageData(this._current),
      });
      if (this._redo.length > this.maxSteps) {
        this._redo.shift();
      }
    }
    this._current = this._preserveBase(prev.pkg);
    return this.getCurrent();
  }

  redo() {
    if (!this._redo.length) return null;
    const next = this._redo.pop();
    if (this._current) {
      this._undo.push({
        label: next.label,
        at: Date.now(),
        pkg: deepClonePackageData(this._current),
      });
      if (this._undo.length > this.maxSteps) {
        this._undo.shift();
      }
    }
    this._current = this._preserveBase(next.pkg);
    return this.getCurrent();
  }
}

/* ============================================================================
 * 2. INDEXEDDB WRAPPER WITH SAFE FALLBACK
 * ============================================================================ */

function openCreatorIndexedDb(idbFactory, dbName = OFFLINE_CREATOR_DB_NAME) {
  if (!idbFactory || typeof idbFactory.open !== 'function') {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const req = idbFactory.open(dbName, OFFLINE_CREATOR_DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(OFFLINE_STORES.PACKAGES)) {
          db.createObjectStore(OFFLINE_STORES.PACKAGES, { keyPath: 'assetId' });
        }
        if (!db.objectStoreNames.contains(OFFLINE_STORES.SNAPSHOTS)) {
          const snapStore = db.createObjectStore(OFFLINE_STORES.SNAPSHOTS, { keyPath: 'snapshotId' });
          snapStore.createIndex('by_assetId', 'assetId', { unique: false });
        }
        if (!db.objectStoreNames.contains(OFFLINE_STORES.REVIEW_NOTES)) {
          db.createObjectStore(OFFLINE_STORES.REVIEW_NOTES, { keyPath: 'assetKey' });
        }
        if (!db.objectStoreNames.contains(OFFLINE_STORES.RECOVERY_META)) {
          db.createObjectStore(OFFLINE_STORES.RECOVERY_META, { keyPath: 'key' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

function idbPut(db, storeName, value) {
  return new Promise((resolve, reject) => {
    try {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).put(value);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error || new Error('IDB put failed'));
    } catch (err) {
      reject(err);
    }
  });
}

function idbGet(db, storeName, key) {
  return new Promise((resolve, reject) => {
    try {
      const tx = db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).get(key);
      req.onsuccess = () => resolve(req.result ?? null);
      req.onerror = () => reject(req.error || new Error('IDB get failed'));
    } catch (err) {
      reject(err);
    }
  });
}

function idbGetAll(db, storeName) {
  return new Promise((resolve, reject) => {
    try {
      const tx = db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).getAll();
      req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
      req.onerror = () => reject(req.error || new Error('IDB getAll failed'));
    } catch (err) {
      reject(err);
    }
  });
}

function idbDelete(db, storeName, key) {
  return new Promise((resolve, reject) => {
    try {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).delete(key);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error || new Error('IDB delete failed'));
    } catch (err) {
      reject(err);
    }
  });
}

/* ============================================================================
 * 3. OFFLINE CREATOR STORE CLASS
 * ============================================================================ */

export class OfflineCreatorStore {
  constructor(opts = {}) {
    this.dbName = opts.dbName || OFFLINE_CREATOR_DB_NAME;
    this.idbFactory = opts.indexedDB ?? (typeof globalThis.indexedDB !== 'undefined' ? globalThis.indexedDB : null);
    this.localStorage = opts.localStorage ?? (typeof globalThis.localStorage !== 'undefined' ? globalThis.localStorage : null);
    this.fetchFn = opts.fetchFn ?? (typeof globalThis.fetch === 'function' ? globalThis.fetch.bind(globalThis) : null);
    this._db = null;
    this._dbPromise = null;
    this._memory = {
      packages: new Map(),
      snapshots: new Map(),
      review_notes: new Map(),
      recovery_meta: new Map(),
    };
    this._autosaveTimer = null;
    this._listeners = new Set();
    this.connectivity = {
      mode: OFFLINE_MODES.FULLY_OFFLINE,
      serverReachable: false,
      aiAvailable: false,
      badgeText: 'Saved Locally (Offline)',
      checkedAt: null,
    };
  }

  subscribe(fn) {
    if (typeof fn !== 'function') return () => {};
    this._listeners.add(fn);
    return () => this._listeners.delete(fn);
  }

  _emit(event) {
    for (const fn of this._listeners) {
      try { fn(event); } catch { /* isolate */ }
    }
  }

  async _getDb() {
    if (this._db) return this._db;
    if (!this._dbPromise) {
      this._dbPromise = openCreatorIndexedDb(this.idbFactory, this.dbName).then((db) => {
        this._db = db;
        return db;
      });
    }
    return this._dbPromise;
  }

  _lsReadMap(storeName) {
    if (!this.localStorage) return null;
    try {
      const raw = this.localStorage.getItem(`${LS_FALLBACK_PREFIX}${storeName}`);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return null;
    }
  }

  _lsWriteMap(storeName, obj) {
    if (!this.localStorage) return false;
    try {
      this.localStorage.setItem(`${LS_FALLBACK_PREFIX}${storeName}`, JSON.stringify(obj));
      return true;
    } catch {
      return false;
    }
  }

  async _putRecord(storeName, keyField, record) {
    const clean = deepClonePackageData(record);
    this._memory[storeName].set(clean[keyField], clean);
    const db = await this._getDb();
    if (db) {
      try {
        await idbPut(db, storeName, clean);
        return { storage: 'indexeddb', ok: true };
      } catch {
        // fall through to localStorage fallback
      }
    }
    const existing = this._lsReadMap(storeName) || {};
    existing[clean[keyField]] = clean;
    this._lsWriteMap(storeName, existing);
    return { storage: this.localStorage ? 'localStorage' : 'memory', ok: true };
  }

  async _getRecord(storeName, key) {
    const db = await this._getDb();
    if (db) {
      try {
        const hit = await idbGet(db, storeName, key);
        if (hit) {
          this._memory[storeName].set(key, hit);
          return deepClonePackageData(hit);
        }
      } catch { /* fallback */ }
    }
    const lsMap = this._lsReadMap(storeName);
    if (lsMap && lsMap[key]) {
      return deepClonePackageData(lsMap[key]);
    }
    const mem = this._memory[storeName].get(key);
    return mem ? deepClonePackageData(mem) : null;
  }

  async _getAllRecords(storeName, keyField) {
    const db = await this._getDb();
    if (db) {
      try {
        const list = await idbGetAll(db, storeName);
        for (const item of list) {
          if (item && item[keyField]) this._memory[storeName].set(item[keyField], item);
        }
        return list.map((item) => deepClonePackageData(item));
      } catch { /* fallback */ }
    }
    const lsMap = this._lsReadMap(storeName);
    if (lsMap && typeof lsMap === 'object') {
      const vals = Object.values(lsMap);
      for (const item of vals) {
        if (item && item[keyField]) this._memory[storeName].set(item[keyField], item);
      }
      return vals.map((item) => deepClonePackageData(item));
    }
    return Array.from(this._memory[storeName].values()).map((item) => deepClonePackageData(item));
  }

  async _deleteRecord(storeName, key) {
    this._memory[storeName].delete(key);
    const db = await this._getDb();
    if (db) {
      try { await idbDelete(db, storeName, key); } catch { /* ignore */ }
    }
    const lsMap = this._lsReadMap(storeName);
    if (lsMap && key in lsMap) {
      delete lsMap[key];
      this._lsWriteMap(storeName, lsMap);
    }
    return true;
  }

  /* ---- Packages ---- */

  async savePackage(pkg, { reason = 'manual_save' } = {}) {
    const refreshed = refreshCreatorAssetPackageIntegrity(pkg);
    const res = await this._putRecord(OFFLINE_STORES.PACKAGES, 'assetId', refreshed);
    await this._putRecord(OFFLINE_STORES.RECOVERY_META, 'key', {
      key: 'session_state',
      lastActiveAssetId: refreshed.assetId,
      lastAssetType: refreshed.assetType,
      lastDisplayName: refreshed.displayName,
      lastSavedAt: refreshed.updatedAt,
      reason,
      storageEngine: res.storage,
    });
    this._emit({ type: 'PACKAGE_SAVED', assetId: refreshed.assetId, reason, storage: res.storage, pkg: refreshed });
    return { ok: true, storage: res.storage, pkg: refreshed };
  }

  scheduleAutosave(pkg, delayMs = 350) {
    if (this._autosaveTimer) clearTimeout(this._autosaveTimer);
    const copy = deepClonePackageData(pkg);
    return new Promise((resolve) => {
      this._autosaveTimer = setTimeout(async () => {
        this._autosaveTimer = null;
        const res = await this.savePackage(copy, { reason: 'autosave' });
        resolve(res);
      }, Math.max(50, Number(delayMs) || 350));
    });
  }

  async getPackage(assetId) {
    if (!assetId) return null;
    return await this._getRecord(OFFLINE_STORES.PACKAGES, String(assetId));
  }

  async listPackages() {
    const list = await this._getAllRecords(OFFLINE_STORES.PACKAGES, 'assetId');
    list.sort((a, b) => (Date.parse(b.updatedAt) || 0) - (Date.parse(a.updatedAt) || 0));
    return list;
  }

  async deletePackage(assetId) {
    return await this._deleteRecord(OFFLINE_STORES.PACKAGES, String(assetId));
  }

  /* ---- Named Versioned Snapshots ---- */

  async saveNamedSnapshot(pkg, snapshotName = '') {
    const refreshed = refreshCreatorAssetPackageIntegrity(pkg);
    const nowIso = new Date().toISOString();
    const cleanName = String(snapshotName || `Snapshot ${nowIso.slice(11, 19)}`).trim().slice(0, 80);
    const snapshotId = `snap_${refreshed.assetId}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
    const record = {
      snapshotId,
      assetId: refreshed.assetId,
      assetType: refreshed.assetType,
      name: cleanName,
      createdAt: nowIso,
      packageSha256: refreshed.sourceHashes.packageSha256,
      editCount: (refreshed.creatorEdits || []).length,
      packageData: refreshed,
    };
    await this._putRecord(OFFLINE_STORES.SNAPSHOTS, 'snapshotId', record);
    this._emit({ type: 'SNAPSHOT_SAVED', snapshot: record });
    return record;
  }

  async listSnapshots(assetId = null) {
    const all = await this._getAllRecords(OFFLINE_STORES.SNAPSHOTS, 'snapshotId');
    const filtered = assetId ? all.filter((s) => s.assetId === assetId) : all;
    filtered.sort((a, b) => (Date.parse(b.createdAt) || 0) - (Date.parse(a.createdAt) || 0));
    return filtered;
  }

  async restoreNamedSnapshot(snapshotId) {
    const rec = await this._getRecord(OFFLINE_STORES.SNAPSHOTS, String(snapshotId));
    if (!rec || !rec.packageData) return null;
    const restored = deepClonePackageData(rec.packageData);
    this._emit({ type: 'SNAPSHOT_RESTORED', snapshotId, assetId: restored.assetId });
    return restored;
  }

  /* ---- Crash / Local Recovery Prompt ---- */

  async getRecoveryState() {
    const meta = await this._getRecord(OFFLINE_STORES.RECOVERY_META, 'session_state');
    const packages = await this.listPackages();
    if (!meta && packages.length === 0) {
      return { hasRecoverableWork: false, lastActiveAssetId: null, packageCount: 0, meta: null };
    }
    const targetId = meta?.lastActiveAssetId || packages[0]?.assetId || null;
    const activePkg = targetId ? packages.find((p) => p.assetId === targetId) || packages[0] : null;
    return {
      hasRecoverableWork: Boolean(activePkg),
      lastActiveAssetId: activePkg?.assetId || null,
      lastDisplayName: activePkg?.displayName || meta?.lastDisplayName || '',
      lastAssetType: activePkg?.assetType || meta?.lastAssetType || '',
      lastSavedAt: activePkg?.updatedAt || meta?.lastSavedAt || null,
      packageCount: packages.length,
      storageEngine: meta?.storageEngine || (this._db ? 'indexeddb' : 'localStorage'),
      activePackage: activePkg,
    };
  }

  /* ---- Offline Cold-Test Review Notes Mirror ---- */

  async saveOfflineReviewNote(entry) {
    if (!entry || !entry.assetKey) return null;
    const rec = {
      ...deepClonePackageData(entry),
      persistedOfflineAt: new Date().toISOString(),
    };
    await this._putRecord(OFFLINE_STORES.REVIEW_NOTES, 'assetKey', rec);
    this._emit({ type: 'REVIEW_NOTE_OFFLINE_SAVED', assetKey: rec.assetKey, entry: rec });
    return rec;
  }

  async listOfflineReviewNotes() {
    return await this._getAllRecords(OFFLINE_STORES.REVIEW_NOTES, 'assetKey');
  }

  /* ---- Two-Mode Connectivity Probe (Zero Unhandled Errors) ---- */

  async probeConnectivity({ timeoutMs = 1800 } = {}) {
    const nowIso = new Date().toISOString();
    if (!this.fetchFn || (typeof navigator !== 'undefined' && navigator.onLine === false)) {
      this.connectivity = {
        mode: OFFLINE_MODES.FULLY_OFFLINE,
        serverReachable: false,
        aiAvailable: false,
        badgeText: 'Saved Locally (Offline)',
        checkedAt: nowIso,
      };
      this._emit({ type: 'CONNECTIVITY', connectivity: this.connectivity });
      return this.connectivity;
    }

    const fetchWithTimeout = async (url) => {
      const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
      try {
        const res = await this.fetchFn(url, {
          cache: 'no-store',
          signal: controller ? controller.signal : undefined,
        });
        if (!res || !res.ok) return { ok: false, data: null };
        const data = await res.json().catch(() => null);
        return { ok: true, data };
      } catch {
        return { ok: false, data: null };
      } finally {
        if (timer) clearTimeout(timer);
      }
    };

    const [authRes, nbRes] = await Promise.all([
      fetchWithTimeout('/api/studio/auth-status'),
      fetchWithTimeout('/api/nano-banana/status'),
    ]);

    const serverReachable = Boolean(authRes.ok);
    const aiAvailable = Boolean(
      serverReachable &&
      nbRes.ok &&
      nbRes.data &&
      nbRes.data.configured !== false &&
      nbRes.data.offline !== true
    );

    let mode = OFFLINE_MODES.FULLY_OFFLINE;
    let badgeText = 'Saved Locally (Offline)';
    if (serverReachable && aiAvailable) {
      mode = OFFLINE_MODES.ONLINE;
      badgeText = 'Local Studio Online';
    } else if (serverReachable && !aiAvailable) {
      mode = OFFLINE_MODES.LOCAL_SERVER_AI_OFFLINE;
      badgeText = 'Offline Mode (AI Disabled)';
    }

    this.connectivity = {
      mode,
      serverReachable,
      aiAvailable,
      badgeText,
      checkedAt: nowIso,
    };
    this._emit({ type: 'CONNECTIVITY', connectivity: this.connectivity });
    return this.connectivity;
  }

  close() {
    if (this._autosaveTimer) {
      clearTimeout(this._autosaveTimer);
      this._autosaveTimer = null;
    }
    if (this._db && typeof this._db.close === 'function') {
      try { this._db.close(); } catch { /* ignore */ }
    }
    this._db = null;
    this._dbPromise = null;
  }
}

export function createOfflineCreatorStore(opts = {}) {
  return new OfflineCreatorStore(opts);
}
