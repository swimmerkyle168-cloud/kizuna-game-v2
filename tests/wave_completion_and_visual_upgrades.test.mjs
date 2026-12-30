import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import * as THREE from 'three';

import {
  evaluateCellGlyphSelection,
  MATERIAL_FAMILY_BANKS_15,
} from '../src/shared/webgl_ascii_shader.mjs';
import {
  shadeDepthNormalAsciiGrid,
  ASCII_MAT_IDS,
} from '../src/shared/ascii_material_shaders.mjs';
import {
  DEFAULT_FORGE_RECIPES,
  PALETTE_PRESETS,
  ARCHETYPES,
  STANCE_PRESETS,
  CANONICAL_REQUIRED_SOCKETS,
  buildCharacterRigFromRecipe,
} from '../src/shared/kizuna_modular_part_kit.mjs';
import {
  resolveBossPackInfo,
  loadBossPackForSandbox,
} from '../src/forge/sandbox_kpack_adapter.mjs';
import {
  BOSS_CATALOG_28,
  SECRET_BOSS_CATALOG,
} from '../src/game/boss_director.mjs';
import { KIZUNA_ITEM_LORE_233 } from '../src/shared/kizuna_item_lore_233.mjs';
import { MASTER_233_ITEMS_CATALOG } from '../src/shared/kizuna_items_db_233.mjs';
import {
  CITADEL_BIOMES,
  getBiomeForWave,
  SECRET_SIGNS,
} from '../src/game/contracts.mjs';
import {
  WORLD_UNIT_PX,
  ENTITY_SCALE_PROFILES,
  BOSS_SCALE_MULTIPLIERS,
} from '../src/game/scale_projection_contract.mjs';
import { buildArenaLayoutForWave } from '../src/game/terrain_arena_system.mjs';

const ROOT = process.cwd();

test('Instant start screen boot: KIZUNA.html paints citadel backdrop before non-blocking warmup & WebGL skips CPU raycast', () => {
  const html = fs.readFileSync(path.join(ROOT, 'KIZUNA.html'), 'utf8');
  const bootStart = html.indexOf('async function boot()');
  const bootEnd = html.indexOf('async function renderSisterJaminaEndingSprite()');
  assert.ok(bootStart > 0 && bootEnd > bootStart, 'Expected boot() function in KIZUNA.html');
  const bootSlice = html.slice(bootStart, bootEnd);
  const titleIdx = bootSlice.indexOf("renderScreenCitadelBackdrop('title-scene-canvas', 'title', true)");
  const rafIdx = bootSlice.indexOf('requestAnimationFrame(mainLoop)');
  const warmupCallIdx = bootSlice.indexOf('warmupCoreAndWavePacks(1).catch');
  assert.ok(titleIdx > 0 && rafIdx > titleIdx, 'Start screen backdrop must render before scheduling mainLoop');
  assert.ok(warmupCallIdx > titleIdx, 'Heavy core/wave pack warmup must run non-blocking after immediate title paint');
  assert.ok(!bootSlice.includes('await warmupCoreAndWavePacks(1);'), 'Default title boot must not await 20-30MB pack downloads');

  const citadelSrc = fs.readFileSync(path.join(ROOT, 'src/game/title_citadel_scene.mjs'), 'utf8');
  assert.ok(citadelSrc.includes('buildCitadelSceneLayout(W, H, variant)'), 'Title citadel must use lightweight layout metadata');
  assert.ok(
    /if\s*\(!usedWebgl3D\)\s*\{\s*\n\s*const\s*\{\s*gbuf\s*\}\s*=\s*getOrBakeCitadelStage\(variant,\s*W,\s*H\)/.test(citadelSrc),
    'CPU 30,720-cell raycast stage bake must run lazily only when WebGL2 fallback triggers'
  );
});

test('Floor vs vertical infrastructure ASCII grammar & same-material normal-break edge separation', () => {
  const floorChars = new Set(['·', '.', ',', ':', ';']);
  for (const lum of [0.08, 0.25, 0.48, 0.72, 0.92]) {
    const floorRes = evaluateCellGlyphSelection({
      materialId: 0,
      linearR: lum,
      linearG: lum,
      linearB: lum,
      isFlatFloor: true,
      normalY: 0.92,
      cellX: 12,
      cellY: 18,
    });
    assert.ok(floorChars.has(floorRes.glyph), `Expected calm sparse floor glyph for lum=${lum}, got ${floorRes.glyph}`);
  }

  const wallRes = evaluateCellGlyphSelection({
    materialId: 0,
    linearR: 0.72,
    linearG: 0.72,
    linearB: 0.72,
    isFlatFloor: false,
    normalY: 0.12,
    cellX: 12,
    cellY: 18,
  });
  assert.ok(wallRes.mode === 'primary' || wallRes.mode === 'edge');
  assert.ok(!['·', '.'].includes(wallRes.glyph), `Expected bold vertical stone masonry glyph, got ${wallRes.glyph}`);

  // Same-material normal discontinuity separates overlapping vertical rock planes cleanly
  const creaseRes = evaluateCellGlyphSelection({
    materialId: 0,
    linearR: 0.35,
    linearG: 0.35,
    linearB: 0.35,
    isFlatFloor: false,
    minNormDot: 0.40,
    cellX: 5,
    cellY: 7,
    depthNorm: 0.25,
  });
  assert.equal(creaseRes.mode, 'edge', 'Low minNormDot across overlapping vertical same-material stone must trigger edge stroke');

  // Verify CPU fallback parity for isFloorTile vs vertical structure
  const cols = 4, rows = 4, N = cols * rows;
  const depthBuf = new Float32Array(N).fill(0.5);
  const nx = new Float32Array(N).fill(0);
  const ny = new Float32Array(N).fill(0);
  const nz = new Float32Array(N).fill(1);
  const alb = new Float32Array(N * 3).fill(180);
  const mat = new Uint8Array(N).fill(ASCII_MAT_IDS.STONE);
  const outFloor = [];
  shadeDepthNormalAsciiGrid(depthBuf, nx, ny, nz, alb, mat, cols, rows, { isFloorTile: true, outCells: outFloor });
  for (let k = 2; k < outFloor.length; k += 6) {
    assert.ok(' ·.:'.includes(outFloor[k]), `Floor CPU fallback must emit calm sparse glyph, got ${outFloor[k]}`);
  }
});

test('All 32 DEFAULT_FORGE_RECIPES (including Storm Sovereign & Crystalwarden) assemble full multi-part 3D rigs & required sockets (#32)', () => {
  const box = new THREE.Box3();
  const size = new THREE.Vector3();
  const seenIds = new Set();
  for (const r of DEFAULT_FORGE_RECIPES) {
    assert.ok(!seenIds.has(r.id), `Duplicate recipe id: ${r.id}`);
    seenIds.add(r.id);
    assert.ok(PALETTE_PRESETS[r.paletteId], `Missing PALETTE_PRESETS[${r.paletteId}] for ${r.id}`);
    assert.ok(ARCHETYPES[r.archetype], `Missing ARCHETYPES[${r.archetype}] for ${r.id}`);
    assert.ok(STANCE_PRESETS.some((s) => s.id === r.stanceId), `Missing STANCE_PRESETS[${r.stanceId}] for ${r.id}`);

    const built = buildCharacterRigFromRecipe(r);
    let meshCount = 0;
    built.rootGroup.traverse((o) => { if (o.isMesh) meshCount++; });
    assert.ok(meshCount >= 40, `Expected >= 40 sculpted meshes for ${r.id}, got ${meshCount}`);
    for (const sock of CANONICAL_REQUIRED_SOCKETS) {
      assert.ok(built.sockets?.[sock], `Recipe ${r.id} missing required socket ${sock}`);
    }
    built.rootGroup.updateMatrixWorld(true);
    box.setFromObject(built.rootGroup);
    box.getSize(size);
    assert.ok(Number.isFinite(size.y) && size.y > 0.5 && size.y < 6.0, `Invalid rig height ${size.y} for ${r.id}`);
  }
});

test('Lightweight /api/sandbox/boss-neutral/:bossId endpoint & neutralOnly adapter recover 80A09B22 cleanly', async () => {
  process.env.KIZUNA_NO_LISTEN = '1';
  const { app } = await import('../server.js');
  const srv = http.createServer(app);
  await new Promise((resolve) => srv.listen(0, '127.0.0.1', resolve));
  const { port } = srv.address();
  const origFetch = globalThis.fetch;

  try {
    globalThis.fetch = (url, opts) => {
      const target = String(url).startsWith('/') ? `http://127.0.0.1:${port}${url}` : url;
      return origFetch(target, opts);
    };

    const stormRes = await fetch(`http://127.0.0.1:${port}/api/sandbox/boss-neutral/storm`);
    assert.equal(stormRes.status, 200);
    const stormText = await stormRes.text();
    assert.ok(stormText.length < 100_000, `Neutral slice must stay lightweight (<100KB), got ${stormText.length}B`);
    const stormJson = JSON.parse(stormText);
    assert.ok(stormJson.neutral && stormJson.neutral.S, 'Neutral slice must contain S facing frame');

    const badRes = await fetch(`http://127.0.0.1:${port}/api/sandbox/boss-neutral/nonexistent_invalid_slug`);
    assert.equal(badRes.status, 404);

    assert.equal(resolveBossPackInfo('gateguard')?.packKey, 'boss_gatekeeper');
    assert.equal(resolveBossPackInfo('storm')?.packKey, 'boss_storm');

    const bundle = await loadBossPackForSandbox('storm', { neutralOnly: true });
    assert.ok(bundle && bundle.isNeutralOnly === true, 'loadBossPackForSandbox({ neutralOnly: true }) must return neutral bundle');
    assert.ok(bundle.neutral?.directions?.S?.occupied > 0, 'Neutral bundle S direction must have occupied glyphs');
  } finally {
    globalThis.fetch = origFetch;
    await new Promise((resolve) => srv.close(resolve));
  }
});

test('Checklist #26, #27, #42, #44 invariants across boss roster, art/skill ledgers, 31-wave narrative & 5 biome scales', () => {
  // #26: 30 unique bosses covered cleanly
  const allBossIds = [...Object.keys(BOSS_CATALOG_28), ...Object.keys(SECRET_BOSS_CATALOG)];
  assert.equal(allBossIds.length, 30);
  assert.equal(new Set(allBossIds).size, 30);

  // #27: Canonical art/lore single sources & skill aliases
  assert.equal(MASTER_233_ITEMS_CATALOG.length, 233);
  for (const item of MASTER_233_ITEMS_CATALOG) {
    assert.ok(KIZUNA_ITEM_LORE_233[item.id], `Missing canonical lore entry for item ${item.id}`);
  }
  const aliases = JSON.parse(fs.readFileSync(path.join(ROOT, '.github/skills/SKILL_ALIASES.json'), 'utf8'));
  assert.ok(Object.keys(aliases.aliases || aliases.skills || aliases).length > 0);
  assert.ok(fs.existsSync(path.join(ROOT, 'pipeline/ART_LEDGER_COVERAGE_MATRIX.md')));

  // #42: Waves 1..31 biome continuity + Five Signs + narrative continuity
  const seenBiomes = new Set();
  for (let w = 1; w <= 31; w++) {
    const b = getBiomeForWave(w);
    assert.ok(b && b.id, `Missing biome for wave ${w}`);
    seenBiomes.add(b.id);
  }
  assert.equal(seenBiomes.size, CITADEL_BIOMES.length);
  assert.equal(SECRET_SIGNS.length, 5);
  const narr = JSON.parse(fs.readFileSync(path.join(ROOT, 'pipeline/KIZUNA_NARRATIVE_CONTINUITY.json'), 'utf8'));
  assert.equal(narr.invariants.sora_gatekeeper_separated, true);

  // #44: Scale contract & 5-biome obstacle/arena layout ratios vs Happi & Frost benchmarks
  assert.equal(WORLD_UNIT_PX, 64);
  assert.equal(Object.keys(BOSS_SCALE_MULTIPLIERS).length, 30);
  assert.ok(ENTITY_SCALE_PROFILES.boss_standard.visualHeightWu > ENTITY_SCALE_PROFILES.hero_humanoid.visualHeightWu);
  for (const w of [1, 8, 14, 21, 28]) {
    const layout = buildArenaLayoutForWave(w);
    assert.ok(layout.pillars.length >= 4, `Biome at wave ${w} must emit pillars`);
    assert.ok(layout.ecosystemProps.length >= 10, `Biome at wave ${w} must emit ecosystem props`);
  }
});

test('Perceptual compound-form boss upgrades, 38-degree Storm/Gatekeeper packs, native ORB_ENTITY Pip/Pop & SHA-256 locked boss baselines', async () => {
  const { createHash } = await import('node:crypto');
  const { createPip3DRig, createPop3DRig, createBananqueen3DRig } = await import('../src/shared/boss_sources/stage2/stage2_worst_drift_part1_3d.mjs');
  const { createKingWobble3DRig, createLibrarian3DRig } = await import('../src/shared/boss_sources/stage2/stage2_remaining_part1_3d.mjs');
  const { createStarweaver3DRig, createPorkKing3DRig } = await import('../src/shared/boss_sources/stage2/stage2_remaining_part2_3d.mjs');
  const { createLeviathan3DRig } = await import('../src/shared/boss_sources/stage2/stage2_worst_drift_part2_3d.mjs');
  const { rasterizeRigToAscii128 } = await import('../src/shared/kizuna_3d_skeletal_engine.mjs');

  const countMeshes = (group) => {
    let n = 0;
    group.traverse((o) => { if (o.isMesh) n++; });
    return n;
  };

  // Pip & Pop remain native ORB_ENTITY rigs (zero humanoid legs/arms) with non-emissive orb core
  const pipRig = createPip3DRig();
  const popRig = createPop3DRig();
  assert.equal(pipRig.rigArchetype, 'ORB_ENTITY');
  assert.equal(popRig.rigArchetype, 'ORB_ENTITY');
  assert.equal(pipRig.isOrbEntity, true);
  assert.equal(popRig.isOrbEntity, true);
  assert.ok(!pipRig.bones.legL && !pipRig.bones.legR && !pipRig.bones.armL && !pipRig.bones.armR, 'Pip must have zero humanoid limbs');
  assert.ok(!popRig.bones.legL && !popRig.bones.legR && !popRig.bones.armL && !popRig.bones.armR, 'Pop must have zero humanoid limbs');
  assert.ok(countMeshes(pipRig.rootGroup) >= 24, `Pip compound silhouette must have >= 24 meshes, got ${countMeshes(pipRig.rootGroup)}`);
  assert.ok(countMeshes(popRig.rootGroup) >= 24, `Pop compound silhouette must have >= 24 meshes, got ${countMeshes(popRig.rootGroup)}`);

  // Upgraded stage2 compound-form bosses carry layered silhouette meshes
  for (const [label, rig, minMeshes] of [
    ['PorkKing', createPorkKing3DRig(), 50],
    ['Starweaver', createStarweaver3DRig(), 45],
    ['Bananqueen', createBananqueen3DRig(), 45],
    ['Wobble', createKingWobble3DRig(), 40],
    ['Librarian', createLibrarian3DRig(), 40],
    ['Leviathan', createLeviathan3DRig(), 45],
  ]) {
    const cnt = countMeshes(rig.rootGroup);
    assert.ok(cnt >= minMeshes, `${label} compound silhouette expected >= ${minMeshes} meshes, got ${cnt}`);
  }

  // Perceptual Mach-band 2-pass rasterizer produces valid non-empty ASCII grid on PorkKing
  const cam = new THREE.OrthographicCamera(-2.0, 2.0, 2.0, -2.0, 0.1, 60);
  const pitchRad = (38 * Math.PI) / 180;
  cam.position.set(0, 1.1 + Math.sin(pitchRad) * 18, Math.cos(pitchRad) * 18);
  cam.lookAt(0, 1.1, 0);
  cam.updateMatrixWorld(true);
  const raster = rasterizeRigToAscii128(createPorkKing3DRig().rootGroup, cam, { cols: 64, rows: 48 });
  assert.ok(raster?.packed && raster.packed.occupied >= 200, `Expected dense PorkKing ASCII raster, got ${raster?.packed?.occupied}`);
  assert.ok(raster.bounds.maxRow > raster.bounds.minRow && raster.bounds.maxCol > raster.bounds.minCol);

  // Storm & Gatekeeper are full sculpted 38° HD packs (no longer 8x5/8x6 stubs) with .br sidecars
  for (const packName of ['boss_storm.kpack.json', 'boss_gatekeeper.kpack.json', 'boss_30_neutrals.kpack.json']) {
    const fullPath = path.join(ROOT, 'models/pack', packName);
    assert.ok(fs.existsSync(fullPath), `Missing ${packName}`);
    assert.ok(fs.existsSync(`${fullPath}.br`), `Missing Brotli sidecar ${packName}.br`);
  }
  for (const packName of ['boss_storm.kpack.json', 'boss_gatekeeper.kpack.json']) {
    const pack = JSON.parse(fs.readFileSync(path.join(ROOT, 'models/pack', packName), 'utf8'));
    assert.ok(pack.neutral?.S?.c >= 64 && pack.neutral?.S?.r >= 48, `${packName} must be full sculpted 38° HD neutral (>=64x48)`);
    assert.ok((pack.palette?.length || 0) >= 200, `${packName} must have rich perceptual shading palette`);
  }

  // All 6 SHA-256 locked benchmark bosses must remain 100% byte-identical
  const lockedBosses = JSON.parse(fs.readFileSync(path.join(ROOT, 'pipeline/approved_boss_baselines.json'), 'utf8'));
  const lockedNames = Object.keys(lockedBosses);
  assert.equal(lockedNames.length, 6, 'Expected 6 SHA-256 locked benchmark bosses');
  for (const bossId of lockedNames) {
    const relPack = `models/pack/boss_${bossId}.kpack.json`;
    const expectedSha = lockedBosses[bossId].fileSha256;
    assert.ok(expectedSha, `Missing fileSha256 for locked boss ${bossId}`);
    const actualSha = createHash('sha256').update(fs.readFileSync(path.join(ROOT, relPack))).digest('hex');
    assert.equal(actualSha, expectedSha, `SHA-256 lock violation on protected benchmark boss ${bossId}`);
  }
});

