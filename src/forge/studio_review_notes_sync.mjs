/**
 * Shared Pure Store, Markdown Digest Generator & Client Sync Helper for
 * AI-Readable Creator Cold-Test Notes (`pipeline/CREATOR_COLD_TEST_NOTES.json` & `.md`).
 *
 * Safe in both Node.js (server.js / unit tests) and Browser (unified_studio_ui.mjs / Forges).
 */

export const STUDIO_REVIEW_NOTES_SCHEMA = 'ANVIL2D_CREATOR_REVIEW_NOTES_V1';
export const STUDIO_REVIEW_NOTES_API = '/api/studio/review-notes';
export const STUDIO_REVIEW_NOTES_STORAGE_KEY = 'kizuna_studio_review_notes_v1';

export const REVIEW_VERDICTS = Object.freeze([
  'UNREVIEWED',
  'KEEP_CANDIDATE',
  'KEEP_ORIGINAL',
  'NEEDS_TWEAK',
]);

export const VERDICT_LABELS = Object.freeze({
  UNREVIEWED: 'UNREVIEWED',
  KEEP_CANDIDATE: 'KEEP CANDIDATE',
  KEEP_ORIGINAL: 'KEEP ORIGINAL',
  NEEDS_TWEAK: 'NEEDS TWEAK',
});

export function normalizeReviewVerdict(raw) {
  const v = String(raw || 'UNREVIEWED').trim().toUpperCase().replace(/\s+/g, '_');
  if (v === 'KEEP') return 'KEEP_CANDIDATE';
  if (v === 'ORIG' || v === 'ORIGINAL') return 'KEEP_ORIGINAL';
  if (v === 'TWEAK' || v === 'REVISE') return 'NEEDS_TWEAK';
  return REVIEW_VERDICTS.includes(v) ? v : 'UNREVIEWED';
}

export function normalizeReviewNoteEntry(rawKey, raw = {}) {
  const assetKey = String(rawKey || raw?.assetKey || '').trim().slice(0, 160);
  if (!assetKey) return null;
  const surface = String(raw?.surface || inferSurfaceFromAssetKey(assetKey)).trim().slice(0, 64);
  const assetId = String(raw?.assetId || assetKey).trim().slice(0, 140);
  const displayName = String(raw?.displayName || raw?.label || assetId).trim().slice(0, 200);
  const verdict = normalizeReviewVerdict(raw?.verdict);
  const note = typeof raw?.note === 'string'
    ? raw.note.slice(0, 8000)
    : (typeof raw?.notes === 'string' ? raw.notes.slice(0, 8000) : '');
  const tagsRaw = Array.isArray(raw?.tags) ? raw.tags : [];
  const tags = [];
  for (let i = 0; i < Math.min(16, tagsRaw.length); i++) {
    const t = String(tagsRaw[i] || '').trim().slice(0, 40);
    if (t && !tags.includes(t)) tags.push(t);
  }
  const updatedAt = typeof raw?.updatedAt === 'string' && raw.updatedAt && !Number.isNaN(Date.parse(raw.updatedAt))
    ? raw.updatedAt
    : new Date().toISOString();
  const revNum = Number(raw?.revision);
  const revision = Number.isFinite(revNum) && revNum >= 1 ? Math.floor(revNum) : 1;
  return {
    assetKey,
    surface,
    assetId,
    displayName,
    verdict,
    note,
    tags,
    updatedAt,
    revision,
  };
}

export function inferSurfaceFromAssetKey(assetKey) {
  const k = String(assetKey || '').toLowerCase();
  if (k.startsWith('item:')) return 'item_forge';
  if (k.startsWith('creature:') || k.startsWith('boss:') || k.startsWith('character:') || k.startsWith('rig_')) return 'creature_forge';
  if (k.startsWith('inspector:')) return 'attack_inspector';
  if (k.startsWith('scene:') || k.startsWith('terrain')) return 'scene_editor';
  if (k.startsWith('cold_review:')) return 'cold_review';
  return 'cold_test_compare';
}

export function createEmptyReviewNotesStore() {
  return {
    schemaVersion: STUDIO_REVIEW_NOTES_SCHEMA,
    updatedAt: null,
    notesByAssetKey: {},
  };
}

export function reconcileReviewNoteEntry(existing, incoming) {
  if (!incoming) return existing || null;
  if (!existing) return { ...incoming };
  const exTs = existing.updatedAt ? Date.parse(existing.updatedAt) || 0 : 0;
  const inTs = incoming.updatedAt ? Date.parse(incoming.updatedAt) || 0 : 0;
  if (inTs >= exTs) {
    const nextRev = Math.max(Number(existing.revision) || 1, Number(incoming.revision) || 1);
    const sameContent =
      existing.verdict === incoming.verdict &&
      existing.note === incoming.note &&
      existing.displayName === incoming.displayName;
    return {
      ...existing,
      ...incoming,
      revision: sameContent ? nextRev : Math.max(nextRev, (Number(existing.revision) || 1) + 1),
    };
  }
  return { ...existing };
}

export function mergeReviewNotesStores(baseStore, incomingStore, patchAssetKey = null) {
  const out = {};
  const baseMap = baseStore?.notesByAssetKey && typeof baseStore.notesByAssetKey === 'object'
    ? baseStore.notesByAssetKey
    : {};
  const inMap = incomingStore?.notesByAssetKey && typeof incomingStore.notesByAssetKey === 'object'
    ? incomingStore.notesByAssetKey
    : {};

  for (const [k, v] of Object.entries(baseMap)) {
    const clean = normalizeReviewNoteEntry(k, v);
    if (clean) out[clean.assetKey] = clean;
  }
  for (const [k, v] of Object.entries(inMap)) {
    const clean = normalizeReviewNoteEntry(k, v);
    if (!clean) continue;
    const prev = out[clean.assetKey];
    if (patchAssetKey && clean.assetKey === patchAssetKey) {
      out[clean.assetKey] = {
        ...clean,
        revision: prev ? Math.max(Number(clean.revision) || 1, (Number(prev.revision) || 1) + 1) : (clean.revision || 1),
      };
    } else {
      out[clean.assetKey] = reconcileReviewNoteEntry(prev, clean);
    }
  }
  return {
    schemaVersion: STUDIO_REVIEW_NOTES_SCHEMA,
    updatedAt: new Date().toISOString(),
    notesByAssetKey: out,
  };
}

function escapeMdInline(text) {
  return String(text || '').replace(/[\r\n]+/g, ' ').replace(/\|/g, '\\|').trim();
}

export function generateReviewNotesMarkdownDigest(store) {
  const map = store?.notesByAssetKey && typeof store.notesByAssetKey === 'object'
    ? store.notesByAssetKey
    : {};
  const groups = {
    NEEDS_TWEAK: [],
    KEEP_ORIGINAL: [],
    KEEP_CANDIDATE: [],
    UNREVIEWED: [],
  };
  for (const entry of Object.values(map)) {
    if (!entry || !entry.assetKey) continue;
    const v = normalizeReviewVerdict(entry.verdict);
    if (v === 'UNREVIEWED' && !String(entry.note || '').trim()) continue;
    groups[v].push(entry);
  }
  for (const list of Object.values(groups)) {
    list.sort((a, b) => (Date.parse(b.updatedAt) || 0) - (Date.parse(a.updatedAt) || 0));
  }

  const lines = [
    '# KIZUNA / Anvil2D — Creator Cold-Test Notes Digest',
    '',
    `> **Schema:** \`${store?.schemaVersion || STUDIO_REVIEW_NOTES_SCHEMA}\` · **Updated:** \`${store?.updatedAt || new Date().toISOString()}\``,
    '> Auto-generated from `pipeline/CREATOR_COLD_TEST_NOTES.json`. Safe for future AI sessions to read directly.',
    '',
    `- **NEEDS TWEAK:** ${groups.NEEDS_TWEAK.length}`,
    `- **KEEP ORIGINAL:** ${groups.KEEP_ORIGINAL.length}`,
    `- **KEEP CANDIDATE:** ${groups.KEEP_CANDIDATE.length}`,
    `- **UNREVIEWED (with notes):** ${groups.UNREVIEWED.length}`,
    '',
  ];

  const order = [
    ['NEEDS_TWEAK', 'NEEDS TWEAK'],
    ['KEEP_ORIGINAL', 'KEEP ORIGINAL'],
    ['KEEP_CANDIDATE', 'KEEP CANDIDATE'],
    ['UNREVIEWED', 'UNREVIEWED'],
  ];
  for (const [key, title] of order) {
    lines.push(`## ${title} (${groups[key].length})`);
    lines.push('');
    if (groups[key].length === 0) {
      lines.push('_None recorded._');
      lines.push('');
      continue;
    }
    for (const item of groups[key]) {
      const tags = Array.isArray(item.tags) && item.tags.length > 0 ? ` · tags: \`${item.tags.join('`, `')}\`` : '';
      lines.push(`- **${escapeMdInline(item.displayName)}** (\`${escapeMdInline(item.assetKey)}\` · ${escapeMdInline(item.surface)} · rev ${item.revision || 1} · \`${item.updatedAt || ''}\`)${tags}`);
      if (String(item.note || '').trim()) {
        lines.push(`  > ${String(item.note).trim().replace(/\r?\n/g, '\n  > ')}`);
      }
    }
    lines.push('');
  }
  return lines.join('\n');
}

export function buildQueueDigestSection(store) {
  const map = store?.notesByAssetKey && typeof store.notesByAssetKey === 'object'
    ? store.notesByAssetKey
    : {};
  const entries = Object.values(map)
    .filter((e) => e && (normalizeReviewVerdict(e.verdict) !== 'UNREVIEWED' || String(e.note || '').trim()))
    .sort((a, b) => (Date.parse(b.updatedAt) || 0) - (Date.parse(a.updatedAt) || 0));

  const lines = [
    '<!-- STUDIO_REVIEW_NOTES_DIGEST_START -->',
    '## Queue D: Live Studio Review Notes Sync (Auto-Synced)',
    '',
    `> Source: \`pipeline/CREATOR_COLD_TEST_NOTES.json\` · Updated: \`${store?.updatedAt || new Date().toISOString()}\` · Entries: **${entries.length}**`,
    '',
  ];
  if (entries.length === 0) {
    lines.push('_No live Studio review notes saved yet._');
  } else {
    lines.push('| Asset Key | Display Name | Surface | Verdict | Note | Updated |');
    lines.push('|---|---|---|---|---|---|');
    for (const e of entries.slice(0, 60)) {
      const shortNote = escapeMdInline(e.note || '—').slice(0, 120);
      lines.push(`| \`${escapeMdInline(e.assetKey)}\` | ${escapeMdInline(e.displayName)} | ${escapeMdInline(e.surface)} | \`${normalizeReviewVerdict(e.verdict)}\` | ${shortNote} | \`${escapeMdInline(e.updatedAt)}\` |`);
    }
  }
  lines.push('<!-- STUDIO_REVIEW_NOTES_DIGEST_END -->');
  return lines.join('\n');
}

export function injectQueueDigestIntoMarkdown(existingMd, digestSection) {
  const startMarker = '<!-- STUDIO_REVIEW_NOTES_DIGEST_START -->';
  const endMarker = '<!-- STUDIO_REVIEW_NOTES_DIGEST_END -->';
  const src = String(existingMd || '');
  const sIdx = src.indexOf(startMarker);
  const eIdx = src.indexOf(endMarker);
  if (sIdx >= 0 && eIdx > sIdx) {
    return `${src.slice(0, sIdx).trimEnd()}\n\n${digestSection}\n${src.slice(eIdx + endMarker.length).trimStart()}`;
  }
  return `${src.trimEnd()}\n\n---\n\n${digestSection}\n`;
}

export function formatTimeStampHHMMSS(dateOrIso = null) {
  const d = dateOrIso ? new Date(dateOrIso) : new Date();
  if (Number.isNaN(d.getTime())) return '00:00:00';
  const p = (n) => String(n).padStart(2, '0');
  return `${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Browser/Node reusable client controller for AI-readable review notes.
 * Always writes to localStorage immediately first, never fakes a "Synced" badge,
 * and reconciles offline edits by updatedAt on server hydration.
 */
export class StudioReviewNotesClient {
  constructor(opts = {}) {
    this.storage = opts.storage || (typeof localStorage !== 'undefined' ? localStorage : null);
    this.offlineStore = opts.offlineStore || null;
    this.fetchFn = opts.fetchFn || (typeof fetch === 'function' ? fetch.bind(globalThis) : null);
    this.apiUrl = opts.apiUrl || STUDIO_REVIEW_NOTES_API;
    this.storageKey = opts.storageKey || STUDIO_REVIEW_NOTES_STORAGE_KEY;
    this.store = this._loadLocal();
    this.syncState = 'LOCAL_ONLY'; // 'UNSAVED' | 'SAVING' | 'SYNCED' | 'OFFLINE' | 'LOCAL_ONLY'
    this.lastSyncedAt = null;
    this.lastError = null;
    this.listeners = new Set();
  }

  attachOfflineStore(offlineStore) {
    this.offlineStore = offlineStore || null;
    return this;
  }

  async hydrateFromOfflineStore() {
    if (!this.offlineStore || typeof this.offlineStore.listOfflineReviewNotes !== 'function') {
      return { ok: false, count: 0 };
    }
    try {
      const list = await this.offlineStore.listOfflineReviewNotes();
      if (!Array.isArray(list) || list.length === 0) return { ok: true, count: 0 };
      const incoming = { notesByAssetKey: {} };
      for (const item of list) {
        if (item?.assetKey) incoming.notesByAssetKey[item.assetKey] = item;
      }
      this.store = mergeReviewNotesStores(this.store, incoming);
      this._saveLocal();
      this._emit({ type: 'OFFLINE_HYDRATED', count: list.length, store: this.store });
      return { ok: true, count: list.length };
    } catch {
      return { ok: false, count: 0 };
    }
  }

  _loadLocal() {
    if (!this.storage) return createEmptyReviewNotesStore();
    try {
      const raw = this.storage.getItem(this.storageKey);
      if (!raw) return createEmptyReviewNotesStore();
      const parsed = JSON.parse(raw);
      return mergeReviewNotesStores(createEmptyReviewNotesStore(), parsed);
    } catch {
      return createEmptyReviewNotesStore();
    }
  }

  _saveLocal() {
    if (!this.storage) return false;
    try {
      this.storage.setItem(this.storageKey, JSON.stringify(this.store));
      return true;
    } catch {
      return false;
    }
  }

  _emit(ev) {
    for (const fn of this.listeners) {
      try { fn(ev); } catch { /* isolate */ }
    }
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  getNote(assetKey) {
    return this.store.notesByAssetKey[String(assetKey || '')] || null;
  }

  getAllNotes() {
    return { ...this.store.notesByAssetKey };
  }

  getStatusBadgeText() {
    if (this.syncState === 'SAVING') return 'Saving...';
    if (this.syncState === 'UNSAVED') return 'Unsaved changes';
    if (this.syncState === 'SYNCED' && this.lastSyncedAt) {
      return `Synced to Disk · ${formatTimeStampHHMMSS(this.lastSyncedAt)}`;
    }
    if (this.syncState === 'OFFLINE') {
      return 'Saved Locally (Offline — Retry Sync)';
    }
    return 'Saved Locally (Not Synced Yet)';
  }

  stageLocal(entryInput) {
    const clean = normalizeReviewNoteEntry(entryInput?.assetKey, {
      ...entryInput,
      updatedAt: new Date().toISOString(),
    });
    if (!clean) return null;
    const prev = this.store.notesByAssetKey[clean.assetKey];
    clean.revision = prev ? (Number(prev.revision) || 1) + 1 : 1;
    this.store.notesByAssetKey[clean.assetKey] = clean;
    this.store.updatedAt = clean.updatedAt;
    this._saveLocal();
    if (this.offlineStore && typeof this.offlineStore.saveOfflineReviewNote === 'function') {
      void this.offlineStore.saveOfflineReviewNote(clean).catch(() => {});
    }
    this.syncState = 'UNSAVED';
    this._emit({ type: 'STAGED', assetKey: clean.assetKey, entry: clean });
    return clean;
  }

  async saveAndSync(entryInput) {
    const clean = entryInput ? this.stageLocal(entryInput) : null;
    this.syncState = 'SAVING';
    this.lastError = null;
    this._emit({ type: 'STATUS', syncState: this.syncState });

    if (!this.fetchFn) {
      this.syncState = 'OFFLINE';
      this._emit({ type: 'STATUS', syncState: this.syncState });
      return { ok: false, synced: false, offline: true, entry: clean };
    }

    try {
      const payload = clean
        ? { entry: clean, patchAssetKey: clean.assetKey }
        : { notesByAssetKey: this.store.notesByAssetKey };
      const res = await this.fetchFn(this.apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res || !res.ok) {
        this.syncState = 'OFFLINE';
        this.lastError = res ? `HTTP ${res.status}` : 'Network error';
        this._emit({ type: 'STATUS', syncState: this.syncState, error: this.lastError });
        return { ok: false, synced: false, status: res?.status || 0, error: this.lastError, entry: clean };
      }
      const json = await res.json();
      if (json?.ok && json?.data) {
        this.store = mergeReviewNotesStores(this.store, json.data);
        this._saveLocal();
        this.syncState = 'SYNCED';
        this.lastSyncedAt = json.data.updatedAt || new Date().toISOString();
        this._emit({ type: 'SYNCED', store: this.store, entry: clean });
        return { ok: true, synced: true, data: json.data, entry: clean };
      }
      this.syncState = 'OFFLINE';
      this.lastError = 'Invalid server response';
      this._emit({ type: 'STATUS', syncState: this.syncState, error: this.lastError });
      return { ok: false, synced: false, error: this.lastError, entry: clean };
    } catch (err) {
      this.syncState = 'OFFLINE';
      this.lastError = err?.message || 'Offline';
      this._emit({ type: 'STATUS', syncState: this.syncState, error: this.lastError });
      return { ok: false, synced: false, offline: true, error: this.lastError, entry: clean };
    }
  }

  async hydrateFromServer() {
    if (!this.fetchFn) {
      this.syncState = 'OFFLINE';
      this._emit({ type: 'STATUS', syncState: this.syncState });
      return { ok: false, offline: true };
    }
    try {
      const res = await this.fetchFn(this.apiUrl, { cache: 'no-store' });
      if (!res || !res.ok) {
        this.syncState = 'OFFLINE';
        this.lastError = res ? `HTTP ${res.status}` : 'Network error';
        this._emit({ type: 'STATUS', syncState: this.syncState, error: this.lastError });
        return { ok: false, status: res?.status || 0 };
      }
      const json = await res.json();
      if (!json?.ok || !json?.data) {
        this.syncState = 'OFFLINE';
        this._emit({ type: 'STATUS', syncState: this.syncState });
        return { ok: false };
      }
      // Track if local has newer unsynced edits than server
      const localBefore = this.store.notesByAssetKey;
      const srvMap = json.data.notesByAssetKey || {};
      let localNewer = false;
      for (const [k, loc] of Object.entries(localBefore)) {
        const srv = srvMap[k];
        const lTs = loc?.updatedAt ? Date.parse(loc.updatedAt) || 0 : 0;
        const sTs = srv?.updatedAt ? Date.parse(srv.updatedAt) || 0 : 0;
        if (!srv || lTs > sTs) {
          localNewer = true;
          break;
        }
      }
      this.store = mergeReviewNotesStores(json.data, this.store);
      this._saveLocal();
      if (localNewer) {
        this.syncState = 'UNSAVED';
      } else {
        this.syncState = 'SYNCED';
        this.lastSyncedAt = json.data.updatedAt || new Date().toISOString();
      }
      this._emit({ type: 'HYDRATED', store: this.store, localNewer });
      return { ok: true, localNewer, data: this.store };
    } catch {
      this.syncState = 'OFFLINE';
      this._emit({ type: 'STATUS', syncState: this.syncState });
      return { ok: false, offline: true };
    }
  }

  async syncPending() {
    return this.saveAndSync(null);
  }

  exportJson() {
    return JSON.stringify(this.store, null, 2);
  }

  importJson(rawJson) {
    const parsed = typeof rawJson === 'string' ? JSON.parse(rawJson) : rawJson;
    if (!parsed || typeof parsed !== 'object') throw new Error('Invalid review notes JSON');
    this.store = mergeReviewNotesStores(this.store, parsed);
    this._saveLocal();
    if (this.offlineStore && typeof this.offlineStore.saveOfflineReviewNote === 'function') {
      for (const entry of Object.values(this.store.notesByAssetKey || {})) {
        if (entry?.assetKey) {
          void this.offlineStore.saveOfflineReviewNote(entry).catch(() => {});
        }
      }
    }
    this.syncState = 'UNSAVED';
    this._emit({ type: 'IMPORTED', store: this.store });
    return this.store;
  }

  exportMarkdownDigest() {
    return generateReviewNotesMarkdownDigest(this.store);
  }
}

export function createStudioReviewNotesClient(opts = {}) {
  return new StudioReviewNotesClient(opts);
}
