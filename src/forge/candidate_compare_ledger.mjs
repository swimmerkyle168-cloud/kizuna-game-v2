/**
 * Reusable 2.5D ASCII Game Engine — Universal Before / Candidate Compare & Cold-Test Verdict Ledger
 *
 * Game-agnostic: stores preview mode ('BEFORE' | 'CANDIDATE' | 'SPLIT'), per-change Cold-Test
 * verdicts ('UNREVIEWED' | 'KEEP_CANDIDATE' | 'KEEP_ORIGINAL' | 'NEEDS_TWEAK'), creator notes,
 * and exports a clean Markdown verdict prompt the creator can send back to lock keepers in.
 *
 * Syncs live across Sandbox, Character/Item Forge, and Play tabs via EngineLiveSyncBridge.
 */

import { createEngineLiveSyncBridge } from './live_sync_bridge.mjs';

export const VISUAL_MODE_STORAGE_KEY = 'kizuna_cold_test_visual_mode_v1';
export const VERDICT_LEDGER_STORAGE_KEY = 'kizuna_cold_test_verdicts_v1';

export const PREVIEW_MODES = Object.freeze({
  BEFORE: 'BEFORE',
  CANDIDATE: 'CANDIDATE',
  SPLIT: 'SPLIT',
});

export const COLD_TEST_VERDICTS = Object.freeze({
  UNREVIEWED: 'UNREVIEWED',
  KEEP_CANDIDATE: 'KEEP_CANDIDATE',
  KEEP_ORIGINAL: 'KEEP_ORIGINAL',
  NEEDS_TWEAK: 'NEEDS_TWEAK',
});

/**
 * Default catalog of material, animation, projectile, and mechanical evolution candidates
 * registered for Creator Cold-Test review. Each item maps to a real BEFORE vs CANDIDATE
 * rendering/simulation path inside the unified engine.
 */
export const DEFAULT_EVOLUTION_CANDIDATES = Object.freeze([
  {
    id: 'vfx_fireball',
    category: 'VFX_MATERIAL',
    bossId: 'lina_reverse',
    attackId: 'A01',
    title: 'Fireball & Pyro Plume',
    beforeDesc: 'Original compact glyph circle / flat warm trail from pre-upgrade Sandbox.',
    candidateDesc: 'Incandescent 3D-lit magma core, turbulent dual flame plume, trailing embers, and floor scorch.',
    material: 'FIRE',
  },
  {
    id: 'vfx_meteor_storm',
    category: 'VFX_MATERIAL',
    bossId: 'lina_reverse',
    attackId: 'A05',
    title: 'Meteor & Meteor Storm',
    beforeDesc: 'Original flat circle ground burst with minimal descent separation.',
    candidateDesc: 'Diagonal sky-descending rocky boulders, converging ground shadow ellipses, staggered impacts, crater aftermath.',
    material: 'FIRE_STONE',
  },
  {
    id: 'vfx_blizzard',
    category: 'VFX_MATERIAL',
    bossId: 'frost',
    attackId: 'A06',
    title: 'Blizzard Storm Canopy',
    beforeDesc: 'Original sparse frost glyphs across arena floor.',
    candidateDesc: 'Overhead storm cloud canopy dropping individual crystalline shards with ground micro-impact bursts.',
    material: 'ICE',
  },
  {
    id: 'vfx_ice_cage',
    category: 'VFX_MATERIAL',
    bossId: 'frost',
    attackId: 'A03',
    title: 'Frost Ice Cage Barricade',
    beforeDesc: 'Original dotted ring boundary marker.',
    candidateDesc: 'Rising physical faceted icicle pillars forming enclosing wall segments around crisp escape gaps (Bone Prison readability).',
    material: 'ICE',
  },
  {
    id: 'vfx_isoka_bungee_gum',
    category: 'MECHANIC_AND_VFX',
    bossId: 'isoka',
    attackId: 'A01/A03/A05/A06',
    title: 'Isoka Bungee Gum & Cards',
    beforeDesc: 'Original straight line tether / non-recalling 6th card baseline.',
    candidateDesc: 'Quivering twin harmonic elastic pink strands, 5-leg/4-turn 90° Bungee card, 9-card orbit ring, 6th-card recall clears walls.',
    material: 'ELASTIC',
  },
  {
    id: 'vfx_ronin_sword',
    category: 'VFX_MATERIAL',
    bossId: 'ronin',
    attackId: 'A01-A07',
    title: 'Ronin Iaijutsu Sword Trail',
    beforeDesc: 'Original plain white crescent swing indicator.',
    candidateDesc: 'Weighted katana steel glint arc, 2.5D swept blade capsules, ink-steel afterimage wake, and impact sparks.',
    material: 'STEEL',
  },
  {
    id: 'vfx_brinebeard_hook',
    category: 'MECHANIC_AND_VFX',
    bossId: 'brinebeard',
    attackId: 'A02',
    title: 'Brinebeard Chained Anchor Hook',
    beforeDesc: 'Original boomerang head with plain dashed line.',
    candidateDesc: 'Articulated iron chain-link tether from socket to anchor head with Meat Hook pullback reel mechanic.',
    material: 'IRON_STONE',
  },
  {
    id: 'rig_happi_ascii',
    category: 'CHARACTER_RIG',
    bossId: 'hero',
    attackId: 'RIG',
    title: 'Happi 3D-to-ASCII Armor Rig',
    beforeDesc: 'Original 48x66 hero glyph density baseline.',
    candidateDesc: 'Upgraded 60x82 ASCII density (+56% glyphs) with sculpted gorget, pauldrons, gauntlets, and greaves.',
    material: 'ARMOR_METAL',
  },
  {
    id: 'forge_item_metallurgy',
    category: 'ITEM_FORGE',
    bossId: 'items',
    attackId: '233_DB',
    title: 'Item Forge Metallurgy & Gem Preview',
    beforeDesc: 'Read-only flat item list without material shader preview.',
    candidateDesc: 'Canonical 233-item kitbash preview with metallurgy ramps, gemstone refraction, and engraving glyphs (zero invented stats).',
    material: 'METALLURGY',
  },
  {
    id: 'terrain_dungeon_pillars',
    category: 'TERRAIN',
    bossId: 'arena',
    attackId: 'ENV',
    title: 'Dungeon Terrain & Cover Pillars',
    beforeDesc: 'Original static obstacle markers.',
    candidateDesc: 'Live editable 2.5D extruded stone pillars with directional depth shading and drag/place collision sync.',
    material: 'STONE',
  },
]);

function getSafeStorage(explicitStorage) {
  if (explicitStorage) return explicitStorage;
  try {
    if (typeof window !== 'undefined' && window.localStorage) return window.localStorage;
  } catch (_err) {
    // ignore restricted contexts
  }
  return null;
}

export function normalizePreviewMode(mode) {
  const m = String(mode || '').toUpperCase();
  if (m === 'BEFORE' || m === 'ORIGINAL' || m === 'BEFORE_ORIGINAL') return PREVIEW_MODES.BEFORE;
  if (m === 'SPLIT' || m === 'SPLIT_VIEW') return PREVIEW_MODES.SPLIT;
  return PREVIEW_MODES.CANDIDATE;
}

export function normalizeVerdict(verdict) {
  const v = String(verdict || '').toUpperCase();
  if (Object.prototype.hasOwnProperty.call(COLD_TEST_VERDICTS, v)) return v;
  return COLD_TEST_VERDICTS.UNREVIEWED;
}

export const COLD_VERDICTS_API_URL = '/api/cold-verdicts';

function canUseHttpServerSync(explicitFlag, fetchFn) {
  if (explicitFlag === false) return false;
  if (typeof fetchFn === 'function') return true;
  if (typeof fetch !== 'function') return false;
  try {
    if (typeof window !== 'undefined' && window.location) {
      return /^https?:$/i.test(window.location.protocol || '');
    }
  } catch (_err) {
    // ignore restricted location
  }
  return false;
}

export class CandidateCompareLedger {
  constructor(opts = {}) {
    this.storage = getSafeStorage(opts.storage || null);
    this.sourceTool = opts.sourceTool || 'candidate_compare';
    this.fetchFn = opts.fetchFn || (typeof fetch === 'function' ? fetch.bind(globalThis) : null);
    this.enableServerSync = canUseHttpServerSync(opts.enableServerSync, opts.fetchFn);
    this.serverSyncTimer = null;
    this.lastServerSyncAt = null;
    this.candidates = Array.isArray(opts.candidates) && opts.candidates.length > 0
      ? opts.candidates.map((c) => ({ ...c }))
      : DEFAULT_EVOLUTION_CANDIDATES.map((c) => ({ ...c }));
    this.bridge = opts.bridge || createEngineLiveSyncBridge({
      sourceTool: this.sourceTool,
      storage: this.storage,
      useBroadcastChannel: opts.useBroadcastChannel,
    });
    this.ownsBridge = !opts.bridge;
    this.listeners = new Set();

    const storedMode = this._readStorageString(VISUAL_MODE_STORAGE_KEY);
    this.globalMode = normalizePreviewMode(storedMode || opts.defaultMode || PREVIEW_MODES.CANDIDATE);
    this.entries = this._loadEntries();
    this._syncGlobalFlag();

    this._unsubBridge = this.bridge.subscribe((msg) => {
      if (!msg || !msg.type) return;
      if (msg.type === 'VISUAL_MODE_CHANGED' && msg.payload) {
        const nextMode = normalizePreviewMode(msg.payload.mode);
        const assetId = msg.payload.assetId || null;
        if (assetId) {
          const entry = this._ensureEntry(assetId);
          entry.modeOverride = nextMode;
          this._saveEntries();
        } else {
          this.globalMode = nextMode;
          this._writeStorageString(VISUAL_MODE_STORAGE_KEY, this.globalMode);
          this._syncGlobalFlag();
        }
        this._emit({ type: 'MODE', mode: nextMode, assetId });
      } else if (msg.type === 'VERDICT_UPDATED' && msg.payload?.assetId) {
        const entry = this._ensureEntry(msg.payload.assetId);
        entry.verdict = normalizeVerdict(msg.payload.verdict);
        if (typeof msg.payload.notes === 'string') entry.notes = msg.payload.notes;
        if (typeof msg.payload.label === 'string' && msg.payload.label) entry.label = msg.payload.label;
        if (typeof msg.payload.sourceTool === 'string' && msg.payload.sourceTool) entry.sourceTool = msg.payload.sourceTool;
        entry.updatedAt = msg.payload.updatedAt || new Date().toISOString();
        this._saveEntries();
        this._syncGlobalFlag();
        this._emit({ type: 'VERDICT', assetId: msg.payload.assetId, entry: { ...entry } });
      }
    });
  }

  _readStorageString(key) {
    if (!this.storage) return null;
    try { return this.storage.getItem(key); } catch (_err) { return null; }
  }

  _writeStorageString(key, value) {
    if (!this.storage) return false;
    try { this.storage.setItem(key, String(value)); return true; } catch (_err) { return false; }
  }

  _loadEntries() {
    const raw = this._readStorageString(VERDICT_LEDGER_STORAGE_KEY);
    let parsed = {};
    if (raw) {
      try {
        const obj = JSON.parse(raw);
        if (obj && typeof obj === 'object') parsed = obj;
      } catch (_err) {
        parsed = {};
      }
    }
    const out = {};
    for (const c of this.candidates) {
      const prev = parsed[c.id] || {};
      out[c.id] = {
        assetId: c.id,
        verdict: normalizeVerdict(prev.verdict),
        notes: typeof prev.notes === 'string' ? prev.notes : '',
        modeOverride: prev.modeOverride ? normalizePreviewMode(prev.modeOverride) : null,
        label: typeof prev.label === 'string' && prev.label ? prev.label : c.title,
        sourceTool: typeof prev.sourceTool === 'string' ? prev.sourceTool : '',
        updatedAt: prev.updatedAt || null,
      };
    }
    for (const [k, v] of Object.entries(parsed)) {
      if (!out[k] && v && typeof v === 'object') {
        out[k] = {
          assetId: k,
          verdict: normalizeVerdict(v.verdict),
          notes: typeof v.notes === 'string' ? v.notes : '',
          modeOverride: v.modeOverride ? normalizePreviewMode(v.modeOverride) : null,
          label: typeof v.label === 'string' ? v.label : k,
          sourceTool: typeof v.sourceTool === 'string' ? v.sourceTool : '',
          updatedAt: v.updatedAt || null,
        };
      }
    }
    return out;
  }

  _saveEntries() {
    this._writeStorageString(VERDICT_LEDGER_STORAGE_KEY, JSON.stringify(this.entries));
  }

  _ensureEntry(assetId) {
    if (!this.entries[assetId]) {
      this.entries[assetId] = {
        assetId,
        verdict: COLD_TEST_VERDICTS.UNREVIEWED,
        notes: '',
        modeOverride: null,
        label: assetId,
        sourceTool: this.sourceTool,
        updatedAt: null,
      };
    }
    return this.entries[assetId];
  }

  _syncGlobalFlag() {
    const mode = this.globalMode;
    try {
      globalThis.__KIZUNA_VISUAL_MODE__ = mode;
      globalThis.__KIZUNA_CANDIDATE_OVERRIDES__ = this.getActiveModeMap();
    } catch (_err) {
      // ignore frozen global
    }
  }

  _emit(ev) {
    for (const fn of this.listeners) {
      try { fn(ev); } catch (_err) { /* isolate */ }
    }
  }

  _scheduleServerSync(patchAssetId = null) {
    if (!this.enableServerSync) return;
    if (this.serverSyncTimer) clearTimeout(this.serverSyncTimer);
    this.serverSyncTimer = setTimeout(() => {
      this.serverSyncTimer = null;
      void this.saveToServerNow(patchAssetId);
    }, 120);
  }

  async syncFromServer() {
    if (!this.enableServerSync || !this.fetchFn) return { ok: false, offline: true };
    try {
      const res = await this.fetchFn(COLD_VERDICTS_API_URL, { cache: 'no-store' });
      if (!res.ok) return { ok: false, status: res.status };
      const json = await res.json();
      const data = json?.data || {};
      let changed = false;
      if (data.globalMode && !this._readStorageString(VISUAL_MODE_STORAGE_KEY)) {
        const nextMode = normalizePreviewMode(data.globalMode);
        if (nextMode !== this.globalMode) {
          this.globalMode = nextMode;
          this._writeStorageString(VISUAL_MODE_STORAGE_KEY, this.globalMode);
          changed = true;
        }
      }
      if (data.entries && typeof data.entries === 'object') {
        for (const [k, raw] of Object.entries(data.entries)) {
          if (!raw || typeof raw !== 'object') continue;
          const srvVerdict = normalizeVerdict(raw.verdict);
          const srvNotes = typeof raw.notes === 'string' ? raw.notes : '';
          const srvTs = raw.updatedAt ? Date.parse(raw.updatedAt) || 0 : 0;
          const cur = this.entries[k];
          const curTs = cur?.updatedAt ? Date.parse(cur.updatedAt) || 0 : 0;
          const curIsEmpty = !cur || (cur.verdict === COLD_TEST_VERDICTS.UNREVIEWED && !String(cur.notes || '').trim());
          const srvHasContent = srvVerdict !== COLD_TEST_VERDICTS.UNREVIEWED || Boolean(srvNotes.trim()) || Boolean(raw.modeOverride);
          if (srvHasContent && (curIsEmpty || srvTs >= curTs)) {
            const target = this._ensureEntry(k);
            target.verdict = srvVerdict;
            target.notes = srvNotes;
            target.modeOverride = raw.modeOverride ? normalizePreviewMode(raw.modeOverride) : target.modeOverride;
            if (typeof raw.label === 'string' && raw.label) target.label = raw.label;
            if (typeof raw.sourceTool === 'string' && raw.sourceTool) target.sourceTool = raw.sourceTool;
            target.updatedAt = raw.updatedAt || target.updatedAt;
            changed = true;
          }
        }
      }
      if (changed) {
        this._saveEntries();
        this._syncGlobalFlag();
        this._emit({ type: 'SERVER_SYNC' });
      }
      this.lastServerSyncAt = new Date().toISOString();
      return { ok: true, changed, data };
    } catch (_err) {
      return { ok: false, offline: true };
    }
  }

  async saveToServerNow(patchAssetId = null) {
    if (!this.enableServerSync || !this.fetchFn) return { ok: false, synced: false, offline: true };
    try {
      const payload = {
        globalMode: this.globalMode,
        patchAssetId,
        entries: patchAssetId && this.entries[patchAssetId]
          ? { [patchAssetId]: this.entries[patchAssetId] }
          : this.entries,
      };
      const res = await this.fetchFn(COLD_VERDICTS_API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) return { ok: false, synced: false, status: res.status };
      const json = await res.json();
      this.lastServerSyncAt = new Date().toISOString();
      return { ok: true, synced: true, data: json?.data || null, savedAt: this.lastServerSyncAt };
    } catch (_err) {
      return { ok: false, synced: false, offline: true };
    }
  }

  subscribe(fn) {
    if (typeof fn !== 'function') return () => {};
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  getGlobalMode() {
    return this.globalMode;
  }

  setGlobalMode(mode) {
    this.globalMode = normalizePreviewMode(mode);
    this._writeStorageString(VISUAL_MODE_STORAGE_KEY, this.globalMode);
    this._syncGlobalFlag();
    this.bridge.publish('VISUAL_MODE_CHANGED', { mode: this.globalMode, assetId: null });
    this._emit({ type: 'MODE', mode: this.globalMode, assetId: null });
    this._scheduleServerSync(null);
    return this.globalMode;
  }

  setAssetMode(assetId, mode) {
    const entry = this._ensureEntry(assetId);
    entry.modeOverride = mode ? normalizePreviewMode(mode) : null;
    entry.updatedAt = new Date().toISOString();
    this._saveEntries();
    this._syncGlobalFlag();
    this.bridge.publish('VISUAL_MODE_CHANGED', { mode: entry.modeOverride || this.globalMode, assetId });
    this._emit({ type: 'MODE', mode: entry.modeOverride || this.globalMode, assetId });
    this._scheduleServerSync(assetId);
    return entry.modeOverride || this.globalMode;
  }

  resolveMode(assetId = null) {
    if (assetId && this.entries[assetId]) {
      const e = this.entries[assetId];
      if (e.verdict === COLD_TEST_VERDICTS.KEEP_ORIGINAL) return PREVIEW_MODES.BEFORE;
      if (e.verdict === COLD_TEST_VERDICTS.KEEP_CANDIDATE) return PREVIEW_MODES.CANDIDATE;
      if (e.modeOverride) return e.modeOverride;
    }
    return this.globalMode;
  }

  getActiveModeMap() {
    const map = {};
    for (const [id, entry] of Object.entries(this.entries)) {
      map[id] = this.resolveMode(id);
      if (entry.verdict === COLD_TEST_VERDICTS.KEEP_ORIGINAL) map[id] = PREVIEW_MODES.BEFORE;
    }
    return map;
  }

  setVerdict(assetId, verdict, notes, meta = null) {
    const entry = this._ensureEntry(assetId);
    entry.verdict = normalizeVerdict(verdict);
    if (typeof notes === 'string') entry.notes = notes;
    if (meta && typeof meta.label === 'string' && meta.label.trim()) entry.label = meta.label.trim();
    if (meta && typeof meta.sourceTool === 'string' && meta.sourceTool.trim()) entry.sourceTool = meta.sourceTool.trim();
    entry.updatedAt = new Date().toISOString();
    this._saveEntries();
    this._syncGlobalFlag();
    this.bridge.publish('VERDICT_UPDATED', {
      assetId,
      verdict: entry.verdict,
      notes: entry.notes,
      label: entry.label,
      sourceTool: entry.sourceTool,
      updatedAt: entry.updatedAt,
    });
    this._emit({ type: 'VERDICT', assetId, entry: { ...entry } });
    this._scheduleServerSync(assetId);
    return { ...entry };
  }

  getEntry(assetId) {
    return { ...this._ensureEntry(assetId) };
  }

  listCandidates() {
    return this.candidates.map((c) => ({
      ...c,
      ...this._ensureEntry(c.id),
      resolvedMode: this.resolveMode(c.id),
    }));
  }

  listCustomReviewedEntries() {
    const candidateIds = new Set(this.candidates.map((c) => c.id));
    const list = [];
    for (const [id, entry] of Object.entries(this.entries)) {
      if (candidateIds.has(id)) continue;
      if (
        entry.verdict !== COLD_TEST_VERDICTS.UNREVIEWED ||
        (entry.notes && entry.notes.trim()) ||
        entry.modeOverride
      ) {
        list.push({ ...entry });
      }
    }
    return list.sort((a, b) => String(a.assetId).localeCompare(String(b.assetId)));
  }

  getSummaryCounts() {
    const counts = {
      total: this.candidates.length,
      UNREVIEWED: 0,
      KEEP_CANDIDATE: 0,
      KEEP_ORIGINAL: 0,
      NEEDS_TWEAK: 0,
      customReviewed: 0,
    };
    const candidateIds = new Set(this.candidates.map((c) => c.id));
    for (const c of this.candidates) {
      const v = this._ensureEntry(c.id).verdict;
      counts[v] = (counts[v] || 0) + 1;
    }
    for (const [id, entry] of Object.entries(this.entries)) {
      if (candidateIds.has(id)) continue;
      if (entry.verdict !== COLD_TEST_VERDICTS.UNREVIEWED || (entry.notes && entry.notes.trim())) {
        counts.customReviewed += 1;
      }
    }
    return counts;
  }

  /**
   * Generates a clean, structured Markdown prompt the creator can paste directly
   * back into chat to permanently lock in KEEP_CANDIDATE or KEEP_ORIGINAL choices.
   */
  exportVerdictPromptMarkdown() {
    const counts = this.getSummaryCounts();
    const customReviewed = this.listCustomReviewedEntries();
    const lines = [
      'KIZUNA COLD-TEST VERDICT LOCK-IN',
      `Preview Mode: ${this.globalMode} | Summary: ${counts.KEEP_CANDIDATE} keep candidate, ${counts.KEEP_ORIGINAL} keep original, ${counts.NEEDS_TWEAK} needs tweak, ${counts.UNREVIEWED} unreviewed` +
        (customReviewed.length ? ` | +${customReviewed.length} studio notes` : ''),
      '',
      'Please apply the following Creator Cold-Test verdicts permanently:',
    ];
    for (const c of this.candidates) {
      const e = this._ensureEntry(c.id);
      const notePart = e.notes && e.notes.trim() ? ` — Note: ${e.notes.trim()}` : '';
      lines.push(`- [${e.verdict}] ${c.title} (${c.bossId} ${c.attackId})${notePart}`);
    }
    if (customReviewed.length > 0) {
      lines.push('');
      lines.push('Additional Studio Tool Cold-Test Verdicts & Notes:');
      for (const e of customReviewed) {
        const label = e.label && e.label !== e.assetId ? `${e.label} (${e.assetId})` : e.assetId;
        const notePart = e.notes && e.notes.trim() ? ` — Note: ${e.notes.trim()}` : '';
        lines.push(`- [${e.verdict}] ${label}${notePart}`);
      }
    }
    lines.push('');
    lines.push('For KEEP_CANDIDATE items, promote the upgraded implementation as the new baseline. For KEEP_ORIGINAL items, restore the pre-upgrade implementation. For NEEDS_TWEAK items, revise behind the BEFORE/CANDIDATE toggle.');
    return lines.join('\n');
  }

  dispose() {
    if (this.serverSyncTimer) {
      clearTimeout(this.serverSyncTimer);
      this.serverSyncTimer = null;
    }
    if (this._unsubBridge) this._unsubBridge();
    this.listeners.clear();
    if (this.ownsBridge && this.bridge) this.bridge.dispose();
  }
}

export function createCandidateCompareLedger(opts = {}) {
  return new CandidateCompareLedger(opts);
}

/**
 * Reusable docked Cold-Test Verdict + Creator Note + "Save Note & Sync" bar
 * for KIZUNA_CREATOR_SANDBOX (all 17 Studio tabs), KIZUNA_CHARACTER_FORGE,
 * and KIZUNA_COLD_REVIEW. Zero duplication across tools.
 */
export function mountGlobalColdVerdictBar(parentEl, ledger, resolveContextFn, opts = {}) {
  if (!parentEl || !ledger || typeof document === 'undefined') return null;

  if (!document.getElementById('kiz-global-verdict-bar-css')) {
    const style = document.createElement('style');
    style.id = 'kiz-global-verdict-bar-css';
    style.textContent = `
      .kiz-cv-dock {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 8px;
        padding: 6px 12px;
        background: #0c111b;
        border-bottom: 1px solid rgba(212, 169, 56, 0.34);
        color: #e5e7eb;
        font-family: ui-sans-serif, system-ui, -apple-system, sans-serif;
        font-size: 11px;
        box-sizing: border-box;
      }
      .kiz-cv-tag {
        font-family: "JetBrains Mono", ui-monospace, monospace;
        font-size: 10px;
        color: #f3e5b5;
        background: #1a1710;
        border: 1px solid rgba(212, 169, 56, 0.45);
        border-radius: 3px;
        padding: 3px 7px;
        max-width: 260px;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .kiz-cv-btns { display: flex; align-items: center; gap: 4px; flex-wrap: wrap; }
      .kiz-cv-btn {
        background: #151b26;
        color: #cbd5e1;
        border: 1px solid rgba(148, 163, 184, 0.28);
        border-radius: 3px;
        padding: 4px 8px;
        font-size: 10.5px;
        font-weight: 600;
        cursor: pointer;
        white-space: nowrap;
      }
      .kiz-cv-btn:hover { border-color: rgba(212, 169, 56, 0.6); color: #fff; }
      .kiz-cv-btn.is-active { background: #2d2515; border-color: #d4a938; color: #f3e5b5; }
      .kiz-cv-btn-save {
        background: #d4a938;
        color: #0c0f16;
        border-color: #d4a938;
        font-weight: 700;
      }
      .kiz-cv-btn-save:hover { background: #e6bf52; color: #0c0f16; }
      .kiz-cv-note {
        flex: 1 1 240px;
        min-width: 180px;
        height: 28px;
        min-height: 28px;
        background: #141a24;
        color: #f1f5f9;
        border: 1px solid rgba(148, 163, 184, 0.3);
        border-radius: 3px;
        padding: 4px 8px;
        font-size: 11px;
        font-family: "JetBrains Mono", ui-monospace, monospace;
        resize: vertical;
        box-sizing: border-box;
      }
      .kiz-cv-status {
        font-family: "JetBrains Mono", ui-monospace, monospace;
        font-size: 10px;
        color: #94a3b8;
        white-space: nowrap;
      }
    `;
    document.head.appendChild(style);
  }

  const dock = document.createElement('div');
  dock.className = 'kiz-cv-dock';
  dock.setAttribute('data-kiz-verdict-dock', '1');
  dock.innerHTML = `
    <span class="kiz-cv-tag" data-cv-target title="Active Asset Target">COLD VERDICT</span>
    <div class="kiz-cv-btns" role="group" aria-label="Creator Cold-Test Verdict">
      <button type="button" class="kiz-cv-btn" data-cv-verdict="KEEP_CANDIDATE">KEEP CANDIDATE</button>
      <button type="button" class="kiz-cv-btn" data-cv-verdict="KEEP_ORIGINAL">KEEP ORIGINAL</button>
      <button type="button" class="kiz-cv-btn" data-cv-verdict="NEEDS_TWEAK">NEEDS TWEAK</button>
      <button type="button" class="kiz-cv-btn" data-cv-verdict="UNREVIEWED">UNREVIEWED</button>
    </div>
    <input type="text" class="kiz-cv-note" data-cv-note placeholder="Creator cold-test note for this tab / asset..." aria-label="Creator cold-test note" />
    <button type="button" class="kiz-cv-btn kiz-cv-btn-save" data-cv-save>Save Note &amp; Sync</button>
    <button type="button" class="kiz-cv-btn" data-cv-copy>Copy Prompt</button>
    <span class="kiz-cv-status" data-cv-status>Local (Not Synced)</span>
  `;

  if (opts.insertBeforeEl && opts.insertBeforeEl.parentNode === parentEl) {
    parentEl.insertBefore(dock, opts.insertBeforeEl);
  } else {
    parentEl.appendChild(dock);
  }

  const targetEl = dock.querySelector('[data-cv-target]');
  const noteEl = dock.querySelector('[data-cv-note]');
  const statusEl = dock.querySelector('[data-cv-status]');
  const saveBtn = dock.querySelector('[data-cv-save]');
  const copyBtn = dock.querySelector('[data-cv-copy]');
  const verdictBtns = Array.from(dock.querySelectorAll('[data-cv-verdict]'));

  let activeAssetId = '';
  let activeVerdict = COLD_TEST_VERDICTS.UNREVIEWED;
  let dirtyAssetId = null;

  function resolveCtx() {
    try {
      const c = typeof resolveContextFn === 'function' ? resolveContextFn() : null;
      if (c && c.assetId) {
        return {
          assetId: String(c.assetId),
          label: String(c.label || c.assetId),
        };
      }
    } catch (_err) {
      // ignore resolver error
    }
    return { assetId: 'studio:general', label: 'Studio Active View' };
  }

  function refresh() {
    const ctx = resolveCtx();
    const switched = ctx.assetId !== activeAssetId;
    activeAssetId = ctx.assetId;
    const entry = ledger.getEntry(ctx.assetId);
    activeVerdict = entry.verdict;
    targetEl.textContent = ctx.label;
    targetEl.title = `${ctx.label} [${ctx.assetId}]`;
    verdictBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.cvVerdict === entry.verdict));
    if (switched || (document.activeElement !== noteEl && dirtyAssetId !== ctx.assetId)) {
      noteEl.value = entry.notes || '';
      dirtyAssetId = null;
    }
  }

  async function commitSave(nextVerdict = activeVerdict, triggerSource = 'button') {
    const ctx = resolveCtx();
    const notesVal = noteEl.value || '';
    const v = normalizeVerdict(nextVerdict);
    ledger.setVerdict(ctx.assetId, v, notesVal, {
      label: ctx.label,
      sourceTool: opts.sourceTool || ledger.sourceTool,
    });
    dirtyAssetId = null;
    statusEl.textContent = 'Syncing...';
    const srv = await ledger.saveToServerNow(ctx.assetId);
    const stamp = new Date().toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
    statusEl.textContent = srv?.synced ? `Saved & Synced ${stamp}` : `Saved Local ${stamp}`;
    if (typeof opts.onSaved === 'function') {
      opts.onSaved({ assetId: ctx.assetId, label: ctx.label, verdict: v, notes: notesVal, triggerSource, server: srv });
    }
    refresh();
  }

  verdictBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      activeVerdict = btn.dataset.cvVerdict;
      void commitSave(activeVerdict, 'verdict_button');
    });
  });

  noteEl.addEventListener('input', () => {
    dirtyAssetId = activeAssetId;
    statusEl.textContent = 'Unsaved note...';
  });

  noteEl.addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter' && (ev.ctrlKey || ev.metaKey || !ev.shiftKey)) {
      ev.preventDefault();
      void commitSave(activeVerdict, 'enter');
    }
  });

  saveBtn.addEventListener('click', () => {
    void commitSave(activeVerdict, 'save_button');
  });

  copyBtn.addEventListener('click', () => {
    const md = ledger.exportVerdictPromptMarkdown();
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(md).then(() => {
        statusEl.textContent = 'Prompt Copied';
      }).catch(() => {
        statusEl.textContent = 'Prompt Ready';
      });
    } else {
      statusEl.textContent = 'Prompt Ready';
    }
  });

  const unsub = ledger.subscribe((ev) => {
    if (ev?.type === 'VERDICT' || ev?.type === 'SERVER_SYNC' || ev?.type === 'MODE') {
      refresh();
    }
  });

  void ledger.syncFromServer().then(() => refresh());
  refresh();

  return {
    el: dock,
    refresh,
    commitSave,
    dispose: () => {
      unsub();
      dock.remove();
    },
  };
}

/**
 * Fast zero-allocation runtime check used by canvas renderers on every frame.
 * Defaults to 'CANDIDATE' unless overridden to 'BEFORE' or 'SPLIT'.
 */
export function getActiveVisualMode(assetId = null) {
  if (assetId && globalThis.__KIZUNA_CANDIDATE_OVERRIDES__) {
    const specific = globalThis.__KIZUNA_CANDIDATE_OVERRIDES__[assetId];
    if (specific === 'BEFORE' || specific === 'CANDIDATE' || specific === 'SPLIT') return specific;
  }
  const g = globalThis.__KIZUNA_VISUAL_MODE__;
  if (g === 'BEFORE' || g === 'CANDIDATE' || g === 'SPLIT') return g;
  return 'CANDIDATE';
}
