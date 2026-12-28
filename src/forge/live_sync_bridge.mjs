/**
 * Reusable 2.5D ASCII Game Engine — Live Sync Bridge & Draft/Approve/Promote Revision Store
 *
 * Game-agnostic: contains ZERO game-specific boss IDs, item IDs, lore, or campaign references.
 * Connects any live runtime tab (e.g., Play) with authoring tools (Boss Sandbox, Character Forge,
 * Item Forge, Part Catalog, Inspector) via BroadcastChannel + isolated localStorage draft revisions.
 *
 * Lifecycle states: DRAFT -> VALIDATED -> APPROVED -> PROMOTED (with full rollback snapshots).
 */

export const SYNC_CHANNEL_NAME = 'ascii-engine-forge-sync';
export const DRAFT_STORAGE_KEY = 'ascii_engine_draft_revisions_v1';
export const PROMOTED_STORAGE_KEY = 'ascii_engine_promoted_overrides_v1';

export const REVISION_STATES = Object.freeze({
  DRAFT: 'DRAFT',
  VALIDATED: 'VALIDATED',
  APPROVED: 'APPROVED',
  PROMOTED: 'PROMOTED',
  ROLLED_BACK: 'ROLLED_BACK',
});

const MAX_REVISION_HISTORY = 32;

function getSafeStorage(storage) {
  if (storage) return storage;
  try {
    if (typeof window !== 'undefined' && window.localStorage) return window.localStorage;
  } catch (_err) {
    // Ignore restricted storage contexts
  }
  return null;
}

export class EngineLiveSyncBridge {
  constructor(opts = {}) {
    this.channelName = opts.channelName || SYNC_CHANNEL_NAME;
    this.sourceTool = opts.sourceTool || 'runtime';
    this.storage = getSafeStorage(opts.storage || null);
    this.listeners = new Set();
    this.channel = null;
    this._memoryDrafts = [];
    this._memoryPromoted = {};
    this._onChannelMsg = (ev) => {
      const msg = ev && ev.data ? ev.data : ev;
      if (!msg || typeof msg !== 'object') return;
      if (msg.originId && msg.originId === this.originId) return;
      for (const fn of this.listeners) {
        try { fn(msg); } catch (_err) { /* isolate listener errors */ }
      }
    };
    this.originId = `${this.sourceTool}:${Date.now().toString(36)}:${Math.random().toString(36).slice(2, 7)}`;

    if (typeof BroadcastChannel !== 'undefined' && opts.useBroadcastChannel !== false) {
      try {
        this.channel = new BroadcastChannel(this.channelName);
        this.channel.onmessage = this._onChannelMsg;
      } catch (_err) {
        this.channel = null;
      }
    }
  }

  subscribe(fn) {
    if (typeof fn !== 'function') return () => {};
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  publish(type, payload = {}) {
    const packet = {
      type,
      payload,
      sourceTool: this.sourceTool,
      originId: this.originId,
      atIso: new Date().toISOString(),
    };
    if (this.channel) {
      try { this.channel.postMessage(packet); } catch (_err) { /* ignore detached channel */ }
    }
    return packet;
  }

  publishHotInjectScenario(scenario = {}) {
    return this.publish('HOT_INJECT_SCENARIO', {
      scenario,
      sentAtMs: Date.now(),
    });
  }

  _readJson(key, fallback) {
    if (!this.storage) return fallback;
    try {
      const raw = this.storage.getItem(key);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return parsed ?? fallback;
    } catch (_err) {
      return fallback;
    }
  }

  _writeJson(key, value) {
    if (!this.storage) return false;
    try {
      this.storage.setItem(key, JSON.stringify(value));
      return true;
    } catch (_err) {
      return false;
    }
  }

  listDrafts() {
    const stored = this._readJson(DRAFT_STORAGE_KEY, null);
    return Array.isArray(stored) ? stored : this._memoryDrafts.slice();
  }

  listPromoted() {
    const stored = this._readJson(PROMOTED_STORAGE_KEY, null);
    return (stored && typeof stored === 'object') ? stored : { ...this._memoryPromoted };
  }

  saveDraft(assetKey, data, meta = {}) {
    if (!assetKey || typeof assetKey !== 'string') {
      throw new Error('saveDraft requires a non-empty string assetKey');
    }
    const drafts = this.listDrafts();
    const rev = {
      revisionId: `rev_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      assetKey,
      status: REVISION_STATES.DRAFT,
      authorTool: this.sourceTool,
      summary: String(meta.summary || `Draft edit for ${assetKey}`),
      createdAt: new Date().toISOString(),
      validatedAt: null,
      approvedAt: null,
      promotedAt: null,
      previousPromotedSnapshot: null,
      data: JSON.parse(JSON.stringify(data)),
    };
    drafts.unshift(rev);
    if (drafts.length > MAX_REVISION_HISTORY) drafts.length = MAX_REVISION_HISTORY;
    this._memoryDrafts = drafts.slice();
    this._writeJson(DRAFT_STORAGE_KEY, drafts);
    this.publish('DRAFT_SAVED', { revisionId: rev.revisionId, assetKey, status: rev.status, summary: rev.summary, data: rev.data });
    return rev;
  }

  validateDraft(revisionId, validatorFn = null) {
    const drafts = this.listDrafts();
    const rev = drafts.find((r) => r.revisionId === revisionId);
    if (!rev) return { ok: false, reason: 'REVISION_NOT_FOUND' };
    if (typeof validatorFn === 'function') {
      const check = validatorFn(rev.data, rev);
      if (!check || check.ok === false) {
        return { ok: false, reason: check?.reason || 'VALIDATION_FAILED' };
      }
    }
    rev.status = REVISION_STATES.VALIDATED;
    rev.validatedAt = new Date().toISOString();
    this._memoryDrafts = drafts.slice();
    this._writeJson(DRAFT_STORAGE_KEY, drafts);
    this.publish('DRAFT_VALIDATED', { revisionId: rev.revisionId, assetKey: rev.assetKey, status: rev.status });
    return { ok: true, revision: rev };
  }

  approveDraft(revisionId) {
    const drafts = this.listDrafts();
    const rev = drafts.find((r) => r.revisionId === revisionId);
    if (!rev) return { ok: false, reason: 'REVISION_NOT_FOUND' };
    if (rev.status !== REVISION_STATES.VALIDATED && rev.status !== REVISION_STATES.APPROVED) {
      return { ok: false, reason: 'MUST_VALIDATE_BEFORE_APPROVE' };
    }
    rev.status = REVISION_STATES.APPROVED;
    rev.approvedAt = new Date().toISOString();
    this._memoryDrafts = drafts.slice();
    this._writeJson(DRAFT_STORAGE_KEY, drafts);
    this.publish('DRAFT_APPROVED', { revisionId: rev.revisionId, assetKey: rev.assetKey, status: rev.status });
    return { ok: true, revision: rev };
  }

  promoteDraft(revisionId) {
    const drafts = this.listDrafts();
    const rev = drafts.find((r) => r.revisionId === revisionId);
    if (!rev) return { ok: false, reason: 'REVISION_NOT_FOUND' };
    if (rev.status !== REVISION_STATES.APPROVED) {
      return { ok: false, reason: 'MUST_APPROVE_BEFORE_PROMOTE' };
    }
    const promoted = this.listPromoted();
    rev.previousPromotedSnapshot = promoted[rev.assetKey] ? JSON.parse(JSON.stringify(promoted[rev.assetKey])) : null;
    promoted[rev.assetKey] = {
      revisionId: rev.revisionId,
      promotedAt: new Date().toISOString(),
      data: JSON.parse(JSON.stringify(rev.data)),
    };
    rev.status = REVISION_STATES.PROMOTED;
    rev.promotedAt = promoted[rev.assetKey].promotedAt;
    this._memoryDrafts = drafts.slice();
    this._memoryPromoted = { ...promoted };
    this._writeJson(DRAFT_STORAGE_KEY, drafts);
    this._writeJson(PROMOTED_STORAGE_KEY, promoted);
    this.publish('OVERRIDE_PROMOTED', { revisionId: rev.revisionId, assetKey: rev.assetKey, data: rev.data });
    return { ok: true, revision: rev, promoted: promoted[rev.assetKey] };
  }

  rollbackPromotion(revisionId) {
    const drafts = this.listDrafts();
    const rev = drafts.find((r) => r.revisionId === revisionId);
    if (!rev || rev.status !== REVISION_STATES.PROMOTED) {
      return { ok: false, reason: 'NOT_PROMOTED' };
    }
    const promoted = this.listPromoted();
    if (rev.previousPromotedSnapshot) {
      promoted[rev.assetKey] = rev.previousPromotedSnapshot;
    } else {
      delete promoted[rev.assetKey];
    }
    rev.status = REVISION_STATES.ROLLED_BACK;
    this._memoryDrafts = drafts.slice();
    this._memoryPromoted = { ...promoted };
    this._writeJson(DRAFT_STORAGE_KEY, drafts);
    this._writeJson(PROMOTED_STORAGE_KEY, promoted);
    this.publish('OVERRIDE_ROLLED_BACK', { revisionId: rev.revisionId, assetKey: rev.assetKey, restored: promoted[rev.assetKey] || null });
    return { ok: true, revision: rev, restored: promoted[rev.assetKey] || null };
  }

  dispose() {
    this.listeners.clear();
    if (this.channel && typeof this.channel.close === 'function') {
      try { this.channel.close(); } catch (_err) { /* ignore */ }
    }
    this.channel = null;
  }
}

export function createEngineLiveSyncBridge(opts = {}) {
  return new EngineLiveSyncBridge(opts);
}
