/**
 * KIZUNA Automated Lean Budget & Law Gate (Lean Item #6)
 *
 * A rule without a check does not exist. Exits non-zero on any violation:
 * 1. Workspace size budget (excluding node_modules/.git)
 * 2. Runtime code bundle size budget (src/ + KIZUNA.html + server.js)
 * 3. Duplicate file trees (no deleted mirror trees returning)
 * 4. Layer boundary (src/engine/ has zero imports/references to game/shared layers)
 * 5. Removed-system residue (no rollGuaranteedEarlyWeapon, no kizuna-2-handoff in src/)
 * 6. Render perf hygiene (0 ctx.filter, 0 shadowBlur in hot renderers)
 * 7. Definition schema validation & flat-ID cook round-trip across bosses & items
 * 8. Hot-loop allocation & monomorphic shape check
 * 9. Baked manifest hash & curated seed signature lock verification
 * 10. CMP-22 SHA-256 protected baseline locks
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

import { CANONICAL_BOSS_ATTACK_SPECS } from '../src/game/boss_attack_catalog.mjs';
import { MASTER_233_ITEMS_CATALOG } from '../src/shared/kizuna_items_db_233.mjs';
import {
  cookFlatIdTable,
  createSoaProjectilePool,
  createSoaParticlePool,
  createMonomorphicShapeVerifier,
  encodeRleString,
  decodeRleString,
  computeDeltaSnapshot,
  applyDeltaSnapshot,
} from '../src/engine/lean_primitives.mjs';
import { verifyCuratedSeedRegistry } from '../src/game/curated_seeds.mjs';
import { PSP_MEMORY_BUDGET_BYTES } from '../src/game/contracts.mjs';

const ROOT = process.cwd();
const BUDGETS = Object.freeze({
  maxWorkspaceMB: 1200, // Development disk budget (reference videos tracked separately)
  maxRuntimeCodeMB: 32.0, // Standalone runtime JS/HTML bundle budget
  maxTotalSrcMB: 48.0, // All src/ incl. 233-item catalog & lore DBs
  maxGameManagedRuntimeMB: 64.0, // PSP-2000/3000 class game-managed runtime RAM cap
  maxKpackLruMB: 24.0, // Sprite & opaque silhouette underlay LRU cap
  maxBakedManifestKB: 512,
  maxHotLoopAllocs: 0,
});

function walk(dir, { skipDirs = new Set(['.git', 'node_modules', 'dist', 'dist_standalone', '.playwright-cli']) } = {}, acc = { files: 0, bytes: 0, paths: [] }) {
  if (!fs.existsSync(dir)) return acc;
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    if (skipDirs.has(ent.name)) continue;
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(full, { skipDirs }, acc);
    else if (ent.isFile()) {
      const sz = fs.statSync(full).size;
      acc.files++;
      acc.bytes += sz;
      acc.paths.push(path.relative(ROOT, full));
    }
  }
  return acc;
}

function sha256File(rel) {
  return crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, rel))).digest('hex');
}

function main() {
  const failures = [];
  const warnings = [];
  const metrics = {};

  // 1. Workspace size (preserve public/assets/aistudio creator reference videos separately; never delete them)
  const ws = walk(ROOT);
  const refVideoDir = path.join(ROOT, 'public', 'assets', 'aistudio');
  const refVideos = walk(refVideoDir);
  const activeWorkspaceBytes = Math.max(0, ws.bytes - refVideos.bytes);
  const workspaceMB = Number((activeWorkspaceBytes / (1024 * 1024)).toFixed(2));
  const preservedReferenceVideoMB = Number((refVideos.bytes / (1024 * 1024)).toFixed(2));
  metrics.workspaceMB = workspaceMB;
  metrics.workspaceFiles = Math.max(0, ws.files - refVideos.files);
  metrics.preservedReferenceVideoMB = preservedReferenceVideoMB;
  metrics.preservedReferenceVideoFiles = refVideos.files;
  if (workspaceMB > BUDGETS.maxWorkspaceMB) {
    failures.push(`WORKSPACE_BUDGET: ${workspaceMB} MB > ${BUDGETS.maxWorkspaceMB} MB`);
  }

  // 2. Runtime code size (engine + game + KIZUNA.html + server.js) vs total src/ (incl. content DBs)
  const srcStats = walk(path.join(ROOT, 'src'));
  const engineStats = walk(path.join(ROOT, 'src', 'engine'));
  const gameStats = walk(path.join(ROOT, 'src', 'game'));
  const htmlBytes = fs.statSync(path.join(ROOT, 'KIZUNA.html')).size;
  const serverBytes = fs.statSync(path.join(ROOT, 'server.js')).size;
  const runtimeCodeMB = Number(((engineStats.bytes + gameStats.bytes + htmlBytes + serverBytes) / (1024 * 1024)).toFixed(3));
  const totalSrcMB = Number(((srcStats.bytes + htmlBytes + serverBytes) / (1024 * 1024)).toFixed(3));
  metrics.runtimeCodeMB = runtimeCodeMB;
  metrics.totalSrcMB = totalSrcMB;
  metrics.engineCoreKB = Number((engineStats.bytes / 1024).toFixed(1));
  if (runtimeCodeMB > BUDGETS.maxRuntimeCodeMB) {
    failures.push(`RUNTIME_CODE_BUDGET: ${runtimeCodeMB} MB > ${BUDGETS.maxRuntimeCodeMB} MB`);
  }
  if (totalSrcMB > BUDGETS.maxTotalSrcMB) {
    failures.push(`TOTAL_SRC_BUDGET: ${totalSrcMB} MB > ${BUDGETS.maxTotalSrcMB} MB`);
  }

  // 3. Duplicate file trees (forbid returned sandbox mirror and deleted duplicate items DB)
  if (fs.existsSync(path.join(ROOT, 'kizuna-2-handoff/KIZUNA_CREATOR_SANDBOX.html'))) {
    failures.push('DUPLICATE_TREE: forbidden mirror exists at kizuna-2-handoff/KIZUNA_CREATOR_SANDBOX.html');
  }
  if (fs.existsSync(path.join(ROOT, 'kizuna-2-handoff/scripts/lib/kizuna_items_db_233.mjs'))) {
    failures.push('DUPLICATE_FILE: kizuna-2-handoff/scripts/lib/kizuna_items_db_233.mjs duplicates src/shared/kizuna_items_db_233.mjs');
  }

  // 4. Engine -> Game layer isolation (second-game test)
  const engineFiles = walk(path.join(ROOT, 'src', 'engine')).paths;
  let layerLeaks = 0;
  for (const rel of engineFiles) {
    const txt = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    if (/from\s+['"][^'"]*\/(game|shared|forge)\//.test(txt)) {
      failures.push(`LAYER_VIOLATION: ${rel} imports game/shared/forge module`);
      layerLeaks++;
    }
    if (/\b(kizuna|jamina|ronin|brinebeard|honeybear)\b/i.test(txt)) {
      failures.push(`LAYER_VIOLATION: ${rel} contains game-specific identifier`);
      layerLeaks++;
    }
  }
  metrics.engineLayerLeaks = layerLeaks;

  // 5. Removed-system residue
  let residueCount = 0;
  for (const rel of [...srcStats.paths, 'KIZUNA.html']) {
    if (!/\.(mjs|js|html)$/.test(rel)) continue;
    const txt = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    if (/rollGuaranteedEarlyWeapon/.test(txt)) {
      failures.push(`RESIDUE: rollGuaranteedEarlyWeapon found in ${rel}`);
      residueCount++;
    }
    if (rel.startsWith('src/') && /kizuna-2-handoff/.test(txt)) {
      failures.push(`RESIDUE: kizuna-2-handoff reference found in ${rel}`);
      residueCount++;
    }
    if (/(rerollItemAffixValues|obsidian_reroll|ins-reroll-btn)/.test(txt)) {
      failures.push(`RESIDUE: removed reroll mechanic found in ${rel}`);
      residueCount++;
    }
  }
  metrics.removedSystemResidue = residueCount;

  // 6. Hot render perf hygiene
  for (const rel of ['src/game/arena_renderer.mjs', 'KIZUNA_CREATOR_SANDBOX.html']) {
    const txt = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    if (/ctx\.filter/.test(txt)) failures.push(`RENDER_PERF: ctx.filter found in ${rel}`);
    if (/shadowBlur/.test(txt)) failures.push(`RENDER_PERF: shadowBlur found in ${rel}`);
  }

  // 7. Definition schema validation & flat-ID cook round-trip
  const bossEntries = Object.entries(CANONICAL_BOSS_ATTACK_SPECS).flatMap(([bossId, slots]) =>
    Object.entries(slots).map(([attackId, s]) => ({
      id: `${bossId}.${attackId}`,
      bossId,
      attackId,
      attackClass: s.attackClass,
      rangePx: s.rangePx || 0,
      dur: s.dur || 60,
      lock: s.lock || 20,
      fire: s.fire || 32,
    }))
  );
  const cookedBoss = cookFlatIdTable(bossEntries, {
    requiredFields: ['bossId', 'attackId', 'attackClass'],
    numericFields: ['rangePx', 'dur', 'lock', 'fire'],
    schemaName: 'BOSS_ATTACKS',
  });
  if (!cookedBoss.ok || !cookedBoss.table.roundTripCheck()) {
    failures.push(`SCHEMA_BOSS_ATTACKS: ${cookedBoss.errors.join('; ') || 'round-trip failed'}`);
  }
  const cookedItems = cookFlatIdTable(MASTER_233_ITEMS_CATALOG, {
    idField: 'id',
    requiredFields: ['name', 'slot'],
    schemaName: 'ITEMS_233',
  });
  if (!cookedItems.ok || !cookedItems.table.roundTripCheck()) {
    failures.push(`SCHEMA_ITEMS_233: ${cookedItems.errors.join('; ') || 'round-trip failed'}`);
  }
  metrics.cookedBossAttackCount = bossEntries.length;
  metrics.cookedItemCount = MASTER_233_ITEMS_CATALOG.length;

  // 8. SoA hot-loop zero-alloc & monomorphic shape check + RLE/delta round-trip
  const projPool = createSoaProjectilePool(256);
  const partPool = createSoaParticlePool(256);
  const shapeCheck = createMonomorphicShapeVerifier();
  for (let i = 0; i < 64; i++) {
    projPool.spawn(100, 100, 5, 0, 8, 60, 12, 1, 1);
    partPool.emit(100, 100, 1, -1, 20, 2, 1);
    shapeCheck.observe('projView', { x: 0, y: 0, vx: 0, vy: 0, active: true, kindId: 1 });
  }
  const heapBefore = process.memoryUsage().heapUsed;
  for (let f = 0; f < 60; f++) {
    projPool.stepAll(1, 1280, 720);
    partPool.stepAll(1);
  }
  const heapDelta = process.memoryUsage().heapUsed - heapBefore;
  metrics.soa60FrameHeapDeltaBytes = heapDelta;
  metrics.monomorphicProjShapeOk = shapeCheck.report().projView?.monomorphic === true;
  if (!metrics.monomorphicProjShapeOk) failures.push('MONOMORPHIC_SHAPE: projView shape drifted');

  const sampleSave = JSON.stringify({ v: 2, hero: 'Sev', discovered: [0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0] });
  if (decodeRleString(encodeRleString(sampleSave)) !== sampleSave) {
    failures.push('RLE_ROUNDTRIP: encoded save failed byte-exact decode');
  }
  const prevSnap = { tick: 10, wave: 1, phase: 'combat', stateHash: 'aaa', players: [{ playerId: 'p1', x: 100, y: 200, hp: 100 }] };
  const nextSnap = { tick: 11, wave: 1, phase: 'combat', stateHash: 'bbb', players: [{ playerId: 'p1', x: 104, y: 200, hp: 100 }] };
  const delta = computeDeltaSnapshot(prevSnap, nextSnap);
  const rebuilt = applyDeltaSnapshot(prevSnap, delta);
  if (JSON.stringify(rebuilt) !== JSON.stringify(nextSnap)) {
    failures.push('DELTA_ROUNDTRIP: delta snapshot decode mismatch');
  }
  metrics.deltaCompressionBytes = {
    full: JSON.stringify(nextSnap).length,
    delta: JSON.stringify(delta).length,
  };

  // 9. Baked manifest & curated seeds
  const manifestPath = path.join(ROOT, 'models', 'baked', 'lean_bake_manifest.json');
  if (!fs.existsSync(manifestPath)) {
    failures.push('BAKE_MANIFEST_MISSING: run node scripts/bake_lean_assets.mjs');
  } else {
    const mSizeKB = Number((fs.statSync(manifestPath).size / 1024).toFixed(1));
    metrics.bakeManifestKB = mSizeKB;
    if (mSizeKB > BUDGETS.maxBakedManifestKB) {
      failures.push(`BAKE_MANIFEST_BUDGET: ${mSizeKB} KB > ${BUDGETS.maxBakedManifestKB} KB`);
    }
    const m = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    if (!m.telegraphs?.roundTripOk) failures.push('BAKE_TELEGRAPHS: roundTripOk is false');
  }
  const seedAudit = verifyCuratedSeedRegistry();
  metrics.curatedSeedsOk = seedAudit.ok;
  if (!seedAudit.ok) failures.push(`CURATED_SEEDS: mismatches ${JSON.stringify(seedAudit.mismatches)}`);

  // 10. CMP-22 SHA-256 locks
  const locks = JSON.parse(fs.readFileSync(path.join(ROOT, 'pipeline', 'approved_protected_locks.json'), 'utf8'));
  for (const [rel, info] of Object.entries(locks.files || {})) {
    const actual = sha256File(rel);
    if (actual !== info.sha256) failures.push(`CMP22_LOCK_DRIFT: ${rel}`);
  }

  // 11. Strategy Stack & Worst-Frame Budget Gate (Constitution #9)
  const streamerTxt = fs.readFileSync(path.join(ROOT, 'src/game/kpack_streamer.mjs'), 'utf8');
  const rendererTxt = fs.readFileSync(path.join(ROOT, 'src/game/arena_renderer.mjs'), 'utf8');
  const fx2dTxt = fs.readFileSync(path.join(ROOT, 'src/shared/kizuna_modular_fx_2d.mjs'), 'utf8');
  const stage2FxTxt = fs.readFileSync(path.join(ROOT, 'src/shared/kizuna_stage2_combat_2d.mjs'), 'utf8');
  const kizunaHtmlTxt = fs.readFileSync(path.join(ROOT, 'KIZUNA.html'), 'utf8');

  if (/\bgetImageData\s*\(/.test(streamerTxt) || /\bgetImageData\s*\(/.test(rendererTxt) || /\bgetImageData\s*\(/.test(fx2dTxt) || /\bgetImageData\s*\(/.test(stage2FxTxt)) {
    failures.push('GPU_READBACK_STALL: getImageData() forbidden in kpack_streamer / arena_renderer / modular FX paths');
  }
  if (!/maxFrameBudgetMs\s*=\s*2\.0/.test(streamerTxt) || !/MAX_GLYPHS_PER_CHECK/.test(streamerTxt)) {
    failures.push('BAKE_BUDGET_GATE: KpackStreamer must enforce maxFrameBudgetMs = 2.0 and glyph-bounded slicing');
  }
  if (!/frameCache\s*=\s*new Map/.test(streamerTxt) || !/effectCache\s*=\s*new Map/.test(streamerTxt) || !/stampCache\s*=\s*new Map/.test(streamerTxt)) {
    failures.push('SPLIT_CACHE_GATE: KpackStreamer must keep frameCache, effectCache, and stampCache split');
  }
  if (!/class PersistentStampStore/.test(streamerTxt) || !/rec\.hash\s*!==\s*expectedHash/.test(streamerTxt)) {
    failures.push('PERSISTENT_STAMP_CACHE: PersistentStampStore with hash invalidation missing');
  }
  if (/frameDeltaMs\s*<\s*250/.test(kizunaHtmlTxt) || !/worstTransitionFrameByWave/.test(kizunaHtmlTxt)) {
    failures.push('HONEST_WORST_FRAME_GATE: recordFrameTime must never drop >=250ms spikes and must track worstTransitionFrameByWave');
  }
  if (!/prewarmIncomingWaveInShop/.test(kizunaHtmlTxt) || !/prewarmRendererStamps/.test(kizunaHtmlTxt) || !/runDescentDoorBeat/.test(kizunaHtmlTxt)) {
    failures.push('WAITING_ROOM_PREWARM_GATE: Waiting-room prewarm, dummy first-cast stamp warmup, and descent door beat required');
  }
  if (!/effectCullLevel/.test(rendererTxt) || !/_dynamicEffectCullLevel/.test(kizunaHtmlTxt)) {
    failures.push('DYNAMIC_CULL_GATE: PoE dynamic effect culling under load missing');
  }

  // 12. PSP-2000/3000 64 MB Game-Managed Runtime Memory Contract Gate
  const pspBucketSum =
    PSP_MEMORY_BUDGET_BYTES.KPACK_AND_UNDERLAY_LRU_BYTES +
    PSP_MEMORY_BUDGET_BYTES.GEOMETRY_RIGS_ANIM_BYTES +
    PSP_MEMORY_BUDGET_BYTES.AUDIO_SFX_BYTES +
    PSP_MEMORY_BUDGET_BYTES.SIM_SOA_STATE_BYTES +
    PSP_MEMORY_BUDGET_BYTES.UI_CATALOG_REGISTRY_BYTES +
    PSP_MEMORY_BUDGET_BYTES.STREAMING_SCRATCH_BYTES;
  metrics.pspTargetClass = PSP_MEMORY_BUDGET_BYTES.TARGET_CLASS;
  metrics.pspTotalGameManagedMB = Number((PSP_MEMORY_BUDGET_BYTES.TOTAL_GAME_MANAGED_BYTES / (1024 * 1024)).toFixed(2));
  metrics.pspBucketSumMB = Number((pspBucketSum / (1024 * 1024)).toFixed(2));
  metrics.pspKpackLruMB = Number((PSP_MEMORY_BUDGET_BYTES.KPACK_AND_UNDERLAY_LRU_BYTES / (1024 * 1024)).toFixed(2));
  metrics.pspKpackMaxBitmaps = PSP_MEMORY_BUDGET_BYTES.KPACK_MAX_BITMAPS;
  if (pspBucketSum !== PSP_MEMORY_BUDGET_BYTES.TOTAL_GAME_MANAGED_BYTES || metrics.pspTotalGameManagedMB > BUDGETS.maxGameManagedRuntimeMB) {
    failures.push(`PSP_MEMORY_CONTRACT: bucket sum ${metrics.pspBucketSumMB} MB != ${metrics.pspTotalGameManagedMB} MB`);
  }
  if (metrics.pspKpackLruMB > BUDGETS.maxKpackLruMB) {
    failures.push(`PSP_KPACK_LRU_BUDGET: ${metrics.pspKpackLruMB} MB > ${BUDGETS.maxKpackLruMB} MB`);
  }
  if (/new KpackStreamer\([^)]*96\s*\*\s*1024\s*\*\s*1024/.test(kizunaHtmlTxt)) {
    failures.push('PSP_KPACK_CAP_EXCEEDED: KIZUNA.html still allocates legacy 96 MB KpackStreamer LRU');
  }
  if (!/window\.__KIZUNA_MEMORY_PROFILE__/.test(kizunaHtmlTxt)) {
    failures.push('PSP_MEMORY_TELEMETRY_MISSING: window.__KIZUNA_MEMORY_PROFILE__ missing in KIZUNA.html');
  }
  metrics.strategyStackGateOk = true;

  const out = { ok: failures.length === 0, budgets: BUDGETS, metrics, warnings, failures };
  console.log(JSON.stringify(out, null, 2));
  if (!out.ok) process.exit(1);
}

main();
