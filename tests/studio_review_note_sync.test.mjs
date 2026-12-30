import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

import {
  STUDIO_REVIEW_NOTES_SCHEMA,
  createEmptyReviewNotesStore,
  normalizeReviewNoteEntry,
  reconcileReviewNoteEntry,
  mergeReviewNotesStores,
  generateReviewNotesMarkdownDigest,
  buildQueueDigestSection,
  injectQueueDigestIntoMarkdown,
  escapeHtml,
  createStudioReviewNotesClient,
} from '../src/forge/studio_review_notes_sync.mjs';

function makeMemoryStorage() {
  const map = new Map();
  return {
    getItem(k) { return map.has(k) ? map.get(k) : null; },
    setItem(k, v) { map.set(k, String(v)); },
    removeItem(k) { map.delete(k); },
    _map: map,
  };
}

test('normalizeReviewNoteEntry handles surface inference, verdict aliases, and bounds', () => {
  const item = normalizeReviewNoteEntry('item:itm_frost_blade', {
    verdict: 'tweak',
    note: 'Trim tip glow by 15%.',
    displayName: 'Frost Blade',
    tags: ['vfx', 'vfx', 'readability'],
  });
  assert.equal(item.surface, 'item_forge');
  assert.equal(item.verdict, 'NEEDS_TWEAK');
  assert.deepEqual(item.tags, ['vfx', 'readability']);

  const creature = normalizeReviewNoteEntry('creature:frost', {
    verdict: 'keep',
    note: 'Clean grounded shadow.',
  });
  assert.equal(creature.surface, 'creature_forge');
  assert.equal(creature.verdict, 'KEEP_CANDIDATE');

  assert.equal(normalizeReviewNoteEntry('', {}), null);
});

test('reconcileReviewNoteEntry and mergeReviewNotesStores resolve conflicts by updatedAt and bump revision', () => {
  const older = normalizeReviewNoteEntry('vfx_fireball', {
    displayName: 'Fireball & Pyro Plume',
    verdict: 'UNREVIEWED',
    note: 'old note',
    updatedAt: '2026-12-01T10:00:00.000Z',
    revision: 1,
  });
  const newer = normalizeReviewNoteEntry('vfx_fireball', {
    displayName: 'Fireball & Pyro Plume',
    verdict: 'NEEDS_TWEAK',
    note: 'tighter dark rim',
    updatedAt: '2026-12-01T12:00:00.000Z',
    revision: 1,
  });
  const merged = reconcileReviewNoteEntry(older, newer);
  assert.equal(merged.verdict, 'NEEDS_TWEAK');
  assert.equal(merged.note, 'tighter dark rim');
  assert.equal(merged.revision, 2);

  // Older incoming update must NOT overwrite newer local entry
  const rejected = reconcileReviewNoteEntry(newer, older);
  assert.equal(rejected.verdict, 'NEEDS_TWEAK');
  assert.equal(rejected.note, 'tighter dark rim');

  const store = mergeReviewNotesStores(
    { notesByAssetKey: { vfx_fireball: older, 'item:itm_1': { displayName: 'Ring', verdict: 'KEEP_ORIGINAL', note: 'Prefer classic' } } },
    { notesByAssetKey: { 'creature:frost': { displayName: 'Frost', verdict: 'KEEP_CANDIDATE', note: 'Solid' } } }
  );
  assert.equal(store.schemaVersion, STUDIO_REVIEW_NOTES_SCHEMA);
  assert.equal(Object.keys(store.notesByAssetKey).length, 3);
});

test('Markdown digest groups entries in priority order and preserves Queues A/B/C during injection', () => {
  const store = mergeReviewNotesStores(createEmptyReviewNotesStore(), {
    notesByAssetKey: {
      vfx_fireball: { displayName: 'Fireball & Pyro Plume', verdict: 'NEEDS_TWEAK', note: 'Tone down bloom', updatedAt: '2026-12-26T01:00:00.000Z' },
      'item:itm_2': { displayName: 'Iron Halberd', verdict: 'KEEP_ORIGINAL', note: 'Crisper silhouette', updatedAt: '2026-12-26T01:05:00.000Z' },
      'creature:frost': { displayName: 'Frost', verdict: 'KEEP_CANDIDATE', note: 'Strong dark rim', updatedAt: '2026-12-26T01:10:00.000Z' },
      empty_open: { displayName: 'Empty', verdict: 'UNREVIEWED', note: '', updatedAt: '2026-12-26T01:00:00.000Z' },
    },
  });
  const md = generateReviewNotesMarkdownDigest(store);
  assert.match(md, /## NEEDS TWEAK \(1\)/);
  assert.match(md, /## KEEP ORIGINAL \(1\)/);
  assert.match(md, /## KEEP CANDIDATE \(1\)/);
  assert.match(md, /## UNREVIEWED \(0\)/);
  assert.ok(md.indexOf('NEEDS TWEAK (1)') < md.indexOf('KEEP ORIGINAL (1)'));
  assert.ok(md.indexOf('KEEP ORIGINAL (1)') < md.indexOf('KEEP CANDIDATE (1)'));

  const existingQueue = '# Queue\n\n## Queue A: Combat\n- Keep A\n\n## Queue B: Items\n- Keep B\n\n## Queue C: Bosses\n- Keep C\n';
  const digest = buildQueueDigestSection(store);
  const firstPass = injectQueueDigestIntoMarkdown(existingQueue, digest);
  const secondPass = injectQueueDigestIntoMarkdown(firstPass, buildQueueDigestSection(store));
  assert.ok(firstPass.includes('## Queue A: Combat'));
  assert.ok(firstPass.includes('## Queue B: Items'));
  assert.ok(firstPass.includes('## Queue C: Bosses'));
  assert.equal(secondPass.match(/STUDIO_REVIEW_NOTES_DIGEST_START/g).length, 1);
  assert.equal(escapeHtml('<script>x("1")</script>'), '&lt;script&gt;x(&quot;1&quot;)&lt;/script&gt;');
});

test('StudioReviewNotesClient enforces honest sync badges across offline, unsaved, and HTTP 200', async () => {
  const storage = makeMemoryStorage();
  let serverStore = createEmptyReviewNotesStore();
  let online = false;

  const client = createStudioReviewNotesClient({
    storage,
    fetchFn: async (_url, opts = {}) => {
      if (!online) throw new Error('ECONNREFUSED');
      if (opts.method === 'POST') {
        const body = JSON.parse(opts.body);
        serverStore = mergeReviewNotesStores(serverStore, { notesByAssetKey: { [body.entry.assetKey]: body.entry } }, body.patchAssetKey);
        return { ok: true, status: 200, json: async () => ({ ok: true, data: serverStore }) };
      }
      return { ok: true, status: 200, json: async () => ({ ok: true, data: serverStore }) };
    },
  });

  // Initial state must NEVER fake "Synced"
  assert.doesNotMatch(client.getStatusBadgeText(), /Synced to Disk/);

  // Staging marks Unsaved
  client.stageLocal({ assetKey: 'vfx_fireball', displayName: 'Fireball & Pyro Plume', verdict: 'NEEDS_TWEAK', note: 'offline draft' });
  assert.equal(client.syncState, 'UNSAVED');
  assert.equal(client.getStatusBadgeText(), 'Unsaved changes');

  // Offline save falls back honestly to local storage
  const offRes = await client.saveAndSync({ assetKey: 'vfx_fireball', displayName: 'Fireball & Pyro Plume', verdict: 'NEEDS_TWEAK', note: 'offline draft' });
  assert.equal(offRes.synced, false);
  assert.equal(client.syncState, 'OFFLINE');
  assert.equal(client.getStatusBadgeText(), 'Saved Locally (Offline — Retry Sync)');

  // Coming online + saving transitions to real Synced to Disk · HH:MM:SS
  online = true;
  const onRes = await client.saveAndSync({ assetKey: 'vfx_fireball', displayName: 'Fireball & Pyro Plume', verdict: 'KEEP_CANDIDATE', note: 'synced draft' });
  assert.equal(onRes.synced, true);
  assert.equal(client.syncState, 'SYNCED');
  assert.match(client.getStatusBadgeText(), /^Synced to Disk · \d{2}:\d{2}:\d{2}$/);

  // Export/Import round-trip preserves entries and marks Unsaved
  const exported = client.exportJson();
  const client2 = createStudioReviewNotesClient({ storage: makeMemoryStorage(), fetchFn: null });
  client2.importJson(exported);
  assert.equal(client2.getNote('vfx_fireball').note, 'synced draft');
  assert.equal(client2.syncState, 'UNSAVED');
});

test('Hydration reconciles newer local edits without clobbering them with stale server data', async () => {
  const storage = makeMemoryStorage();
  const staleServer = mergeReviewNotesStores(createEmptyReviewNotesStore(), {
    notesByAssetKey: {
      'item:itm_1': { displayName: 'Iron Sword', verdict: 'UNREVIEWED', note: 'old server note', updatedAt: '2026-12-01T00:00:00.000Z' },
    },
  });
  const localClient = createStudioReviewNotesClient({
    storage,
    fetchFn: async () => ({ ok: true, status: 200, json: async () => ({ ok: true, data: staleServer }) }),
  });
  localClient.stageLocal({ assetKey: 'item:itm_1', displayName: 'Iron Sword', verdict: 'KEEP_CANDIDATE', note: 'newer local note' });
  const hRes = await localClient.hydrateFromServer();
  assert.equal(hRes.ok, true);
  assert.equal(hRes.localNewer, true);
  assert.equal(localClient.getNote('item:itm_1').note, 'newer local note');
  assert.equal(localClient.syncState, 'UNSAVED');
});

test('Atomic write pattern persists readable JSON and Markdown in isolated temp directory', async () => {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'kizuna-notes-test-'));
  try {
    const jsonPath = path.join(tmpDir, 'CREATOR_COLD_TEST_NOTES.json');
    const mdPath = path.join(tmpDir, 'CREATOR_COLD_TEST_NOTES.md');
    const store = mergeReviewNotesStores(createEmptyReviewNotesStore(), {
      notesByAssetKey: {
        vfx_fireball: { displayName: 'Fireball & Pyro Plume', verdict: 'KEEP_CANDIDATE', note: 'Atomic smoke test ok' },
      },
    });
    const tmpJ = `${jsonPath}.tmp-${process.pid}`;
    await fs.writeFile(tmpJ, JSON.stringify(store, null, 2) + '\n', 'utf8');
    await fs.rename(tmpJ, jsonPath);
    const tmpM = `${mdPath}.tmp-${process.pid}`;
    await fs.writeFile(tmpM, generateReviewNotesMarkdownDigest(store) + '\n', 'utf8');
    await fs.rename(tmpM, mdPath);

    const parsed = JSON.parse(await fs.readFile(jsonPath, 'utf8'));
    const md = await fs.readFile(mdPath, 'utf8');
    assert.equal(parsed.notesByAssetKey.vfx_fireball.note, 'Atomic smoke test ok');
    assert.match(md, /Atomic smoke test ok/);
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
});

test('Reload survival persists and rehydrates notes across Cold-Test, Item Forge, and Creature Forge', async () => {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'kizuna-reload-test-'));
  const jsonPath = path.join(tmpDir, 'CREATOR_COLD_TEST_NOTES.json');
  const mdPath = path.join(tmpDir, 'CREATOR_COLD_TEST_NOTES.md');
  try {
    const serverFetch = async (_url, opts = {}) => {
      if (opts.method === 'POST') {
        const body = JSON.parse(opts.body);
        let cur = createEmptyReviewNotesStore();
        try { cur = JSON.parse(await fs.readFile(jsonPath, 'utf8')); } catch { /* first write */ }
        const incoming = body.entry ? { [body.entry.assetKey]: body.entry } : (body.notesByAssetKey || {});
        const next = mergeReviewNotesStores(cur, { notesByAssetKey: incoming }, body.patchAssetKey);
        const tmpJ = `${jsonPath}.tmp-${Date.now()}`;
        await fs.writeFile(tmpJ, JSON.stringify(next, null, 2) + '\n', 'utf8');
        await fs.rename(tmpJ, jsonPath);
        const tmpM = `${mdPath}.tmp-${Date.now()}`;
        await fs.writeFile(tmpM, generateReviewNotesMarkdownDigest(next) + '\n', 'utf8');
        await fs.rename(tmpM, mdPath);
        return { ok: true, status: 200, json: async () => ({ ok: true, data: next }) };
      }
      const data = JSON.parse(await fs.readFile(jsonPath, 'utf8'));
      return { ok: true, status: 200, json: async () => ({ ok: true, data }) };
    };

    const session1 = createStudioReviewNotesClient({ storage: makeMemoryStorage(), fetchFn: serverFetch });
    const r1 = await session1.saveAndSync({ assetKey: 'vfx_fireball', displayName: 'Fireball & Pyro Plume', verdict: 'NEEDS_TWEAK', note: 'Sharpen outer rim.' });
    const r2 = await session1.saveAndSync({ assetKey: 'item:itm_frost_blade', displayName: 'Frost Blade', verdict: 'KEEP_CANDIDATE', note: 'Metallic sheen reads well.' });
    const r3 = await session1.saveAndSync({ assetKey: 'creature:frost', displayName: 'Boss · frost', verdict: 'KEEP_ORIGINAL', note: 'Preserve crown silhouette.' });
    assert.equal(r1.synced && r2.synced && r3.synced, true);

    // Simulate full browser reload with fresh empty localStorage hydrating from disk
    const session2 = createStudioReviewNotesClient({ storage: makeMemoryStorage(), fetchFn: serverFetch });
    const hyd = await session2.hydrateFromServer();
    assert.equal(hyd.ok, true);
    assert.equal(session2.syncState, 'SYNCED');
    assert.equal(session2.getNote('vfx_fireball')?.note, 'Sharpen outer rim.');
    assert.equal(session2.getNote('vfx_fireball')?.surface, 'cold_test_compare');
    assert.equal(session2.getNote('item:itm_frost_blade')?.note, 'Metallic sheen reads well.');
    assert.equal(session2.getNote('item:itm_frost_blade')?.surface, 'item_forge');
    assert.equal(session2.getNote('creature:frost')?.note, 'Preserve crown silhouette.');
    assert.equal(session2.getNote('creature:frost')?.surface, 'creature_forge');

    const md = await fs.readFile(mdPath, 'utf8');
    assert.match(md, /Fireball & Pyro Plume/);
    assert.match(md, /Frost Blade/);
    assert.match(md, /Boss · frost/);
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
});

test('CandidateCompareLedger persists offline to OfflineCreatorStore, reopens cleanly, and supports export/import JSON', async () => {
  const { createCandidateCompareLedger, COLD_TEST_VERDICTS } = await import('../src/forge/candidate_compare_ledger.mjs');
  const { createOfflineCreatorStore } = await import('../src/forge/offline_creator_store.mjs');

  const sharedLs = makeMemoryStorage();
  const offlineStore1 = createOfflineCreatorStore({ indexedDB: null, localStorage: sharedLs, fetchFn: null });
  const notes1 = createStudioReviewNotesClient({ storage: sharedLs, offlineStore: offlineStore1, fetchFn: null });
  const ledger1 = createCandidateCompareLedger({
    storage: sharedLs,
    offlineStore: offlineStore1,
    reviewNotesClient: notes1,
    enableServerSync: false,
    useBroadcastChannel: false,
  });

  ledger1.setVerdict('cold_review:honeybear_a01', COLD_TEST_VERDICTS.NEEDS_TWEAK, 'Tighten trajectory arc', {
    label: 'Cold Review · honeybear_a01',
    sourceTool: 'cold_review',
  });
  const offRes = await ledger1.saveToServerNow('cold_review:honeybear_a01');
  assert.equal(offRes.synced, false);
  assert.equal(ledger1.syncState, 'OFFLINE');

  const exported = ledger1.exportJson();
  ledger1.dispose();

  // Simulate reopen after restart with cleared localStorage for verdicts but preserved OfflineCreatorStore
  const freshVerdictLs = makeMemoryStorage();
  const offlineStore2 = createOfflineCreatorStore({ indexedDB: null, localStorage: sharedLs, fetchFn: null });
  const notes2 = createStudioReviewNotesClient({ storage: freshVerdictLs, offlineStore: offlineStore2, fetchFn: null });
  const ledger2 = createCandidateCompareLedger({
    storage: freshVerdictLs,
    offlineStore: offlineStore2,
    reviewNotesClient: notes2,
    enableServerSync: false,
    useBroadcastChannel: false,
  });

  const hyd = await ledger2.hydrateOfflinePersistence();
  assert.equal(hyd.ok, true);
  assert.equal(ledger2.getEntry('cold_review:honeybear_a01').verdict, COLD_TEST_VERDICTS.NEEDS_TWEAK);
  assert.equal(ledger2.getEntry('cold_review:honeybear_a01').notes, 'Tighten trajectory arc');

  // Clear and verify JSON re-import into a completely clean instance
  const cleanLs = makeMemoryStorage();
  const cleanOffline = createOfflineCreatorStore({ indexedDB: null, localStorage: cleanLs, fetchFn: null });
  const cleanNotes = createStudioReviewNotesClient({ storage: cleanLs, offlineStore: cleanOffline, fetchFn: null });
  const ledger3 = createCandidateCompareLedger({
    storage: cleanLs,
    offlineStore: cleanOffline,
    reviewNotesClient: cleanNotes,
    enableServerSync: false,
    useBroadcastChannel: false,
  });
  const imp = ledger3.importJson(exported);
  assert.equal(imp.ok, true);
  assert.ok(imp.importedCount >= 1);
  assert.equal(ledger3.getEntry('cold_review:honeybear_a01').notes, 'Tighten trajectory arc');
  assert.equal(cleanNotes.getNote('cold_review:honeybear_a01')?.verdict, 'NEEDS_TWEAK');
  ledger2.dispose();
  ledger3.dispose();
});


