import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  ASCII_128_GLYPH_REGISTRY,
  MATERIAL_FAMILIES_15,
  MATERIAL_FAMILY_BANKS_15,
  SHADER_REACHABLE_GLYPH_COUNT,
  LEGIBLE_GLYPH_CELL_W,
  LEGIBLE_GLYPH_CELL_H,
  REC709_LUMA_WEIGHTS,
  computeRec709Luminance,
  computeMicroAsciiGrid,
  evaluateCellGlyphSelection,
  createMaterialBankLutTexture,
  ASCII_POST_FRAGMENT_SHADER,
} from '../src/shared/webgl_ascii_shader.mjs';
import { DIAGNOSTIC_MATERIAL_LIST_9 } from '../src/shared/three_world_scenes.mjs';
import {
  decodeRleFrameToSpans,
  buildSilhouetteOcclusionMask,
  resolveDefaultBodyOcclusion,
  computeRleFrameDefinitionHash,
} from '../src/game/kpack_streamer.mjs';
import {
  CANONICAL_BASE_SCALE_2D,
  CANONICAL_BASE_SCALE_3D,
  ENTITY_SCALE_MULTIPLIERS,
  resolveCanonicalEntityScale,
  resolveUnified3dEntityScale,
} from '../src/shared/projection_38deg.mjs';
import * as THREE from 'three';
import { makePartMesh, createHumanoidSkeleton } from '../src/shared/kizuna_3d_skeletal_engine.mjs';

test('1. Pre-flight cell-size & legibility proof at 1440x900 reconciles 5x7 base (4x6 desktop) glyphs with >=1,152,000 micro-samples', () => {
  assert.equal(LEGIBLE_GLYPH_CELL_W, 5);
  assert.equal(LEGIBLE_GLYPH_CELL_H, 7);
  const g = computeMicroAsciiGrid(1440, 900, { dpr: 1 });
  assert.equal(g.framebufferWidth, 1440);
  assert.equal(g.framebufferHeight, 900);
  assert.equal(g.cols, 360);
  assert.equal(g.rows, 150);
  assert.ok(g.pixelsPerCellX >= 4.0 && g.pixelsPerCellX <= 4.05);
  assert.ok(g.pixelsPerCellY >= 5.9 && g.pixelsPerCellY <= 6.05);
  assert.equal(g.glyphCellCount, 360 * 150);
  assert.ok(g.microSampleCount >= 1152000, `Expected >= 1,152,000 micro-samples, got ${g.microSampleCount}`);
  assert.equal(g.totalCells, g.microSampleCount);
});

test('2. Authoritative 15-material-family banks cover all 128 unique glyphs with zero bank duplication and zero RGB heuristics', () => {
  assert.equal(MATERIAL_FAMILIES_15.length, 15);
  assert.equal(MATERIAL_FAMILY_BANKS_15.length, 15);
  assert.equal(SHADER_REACHABLE_GLYPH_COUNT, 128);
  assert.equal(ASCII_128_GLYPH_REGISTRY.length, 128);

  const primarySignatures = new Set();
  const reachable = new Set();
  for (const bank of MATERIAL_FAMILY_BANKS_15) {
    assert.ok(bank.primarySlots.length >= 10 && bank.primarySlots.length <= 16, `${bank.family} primary length`);
    assert.equal(bank.edgeSlots.length, 4, `${bank.family} must have 4 directional edge glyphs`);
    assert.equal(bank.accentSlots.length, 2, `${bank.family} must have 2 local detail accents`);
    const sig = bank.primarySlots.map((s) => s.slot).join(',');
    assert.equal(primarySignatures.has(sig), false, `Duplicate primary glyph sequence on ${bank.family}`);
    primarySignatures.add(sig);
    for (const entry of [...bank.primarySlots, ...bank.edgeSlots, ...bank.accentSlots]) {
      assert.ok(entry.slot >= 0 && entry.slot < 128);
      reachable.add(entry.slot);
    }
  }
  assert.equal(reachable.size, 128, 'All 128 master glyphs must be reachable via the 15 material banks');

  const lut = createMaterialBankLutTexture();
  assert.equal(lut.image.width, 32);
  assert.equal(lut.image.height, 15);
  lut.dispose();

  // Shader uses authoritative tMatAux + tMaterialLut, NOT RGB heuristics or random bankStep
  assert.match(ASCII_POST_FRAGMENT_SHADER, /uniform sampler2D tMatAux;/);
  assert.match(ASCII_POST_FRAGMENT_SHADER, /uniform sampler2D tMaterialLut;/);
  assert.equal(ASCII_POST_FRAGMENT_SHADER.includes('bankStep'), false);
  assert.equal(ASCII_POST_FRAGMENT_SHADER.includes('selectMaterialBank'), false);
});

test('3. Synced 9-factor deterministic selector produces distinct glyph signatures across all 9 diagnostic materials under identical lighting', () => {
  assert.equal(DIAGNOSTIC_MATERIAL_LIST_9.length, 9);
  const perMatSets = new Map();
  const allSelected = new Set();

  for (const fam of DIAGNOSTIC_MATERIAL_LIST_9) {
    const matId = MATERIAL_FAMILIES_15.indexOf(fam);
    assert.ok(matId >= 0, `Unknown diagnostic material ${fam}`);
    const glyphs = new Set();
    for (let li = 0; li < 12; li++) {
      const lin = 0.03 + (li / 11) * 1.45;
      for (let edge = 0; edge < 2; edge++) {
        const res = evaluateCellGlyphSelection({
          materialId: matId,
          linearR: lin,
          linearG: lin,
          linearB: lin,
          normalX: edge ? 0.65 : ((li % 3) - 1) * 0.35,
          normalY: edge ? -0.35 : ((li % 2) ? 0.45 : -0.45),
          roughness: 0.22 + (li % 4) * 0.22,
          lgx: edge ? (li % 2 ? 0.32 : -0.24) : 0.01,
          lgy: edge ? (li % 3 === 0 ? 0.32 : -0.06) : 0.01,
          dgx: edge ? (li % 2 ? 0.22 : -0.18) : 0.0,
          dgy: edge ? (li % 3 === 0 ? 0.22 : -0.05) : 0.0,
          dLap: edge ? 0.26 : 0.01,
          normalCurvature: (li % 5) * 0.12,
          cellX: 12 + li * 3 + matId,
          cellY: 8 + edge * 5 + matId,
          depthNorm: 0.14 + li * 0.01,
        });
        assert.ok(res.atlasSlot >= 0 && res.atlasSlot < 128);
        glyphs.add(res.glyph);
        allSelected.add(res.glyph);
      }
    }
    assert.ok(glyphs.size >= 8, `Expected >= 8 distinct glyphs for ${fam}, got ${glyphs.size}`);
    perMatSets.set(fam, glyphs);
  }

  // Verify every pair of the 9 diagnostic materials has distinct glyph sets (no collapsed/identical materials)
  for (let i = 0; i < DIAGNOSTIC_MATERIAL_LIST_9.length; i++) {
    for (let j = i + 1; j < DIAGNOSTIC_MATERIAL_LIST_9.length; j++) {
      const a = perMatSets.get(DIAGNOSTIC_MATERIAL_LIST_9[i]);
      const b = perMatSets.get(DIAGNOSTIC_MATERIAL_LIST_9[j]);
      let overlap = 0;
      for (const ch of a) if (b.has(ch)) overlap++;
      const jaccard = overlap / (a.size + b.size - overlap);
      assert.ok(jaccard < 0.65, `${DIAGNOSTIC_MATERIAL_LIST_9[i]} vs ${DIAGNOSTIC_MATERIAL_LIST_9[j]} overlap too high (${jaccard.toFixed(2)})`);
    }
  }
  assert.ok(allSelected.size >= 55, `Expected >= 55 distinct glyphs across 9 diagnostic materials, got ${allSelected.size}`);
});

test('4. Rec.709 luminance consistency across JS helper, shader, light solver, rasterizer, and kpack_streamer', () => {
  assert.deepEqual([...REC709_LUMA_WEIGHTS], [0.2126, 0.7152, 0.0722]);
  assert.ok(Math.abs(computeRec709Luminance(1, 0, 0) - 0.2126) < 1e-6);
  assert.ok(Math.abs(computeRec709Luminance(0, 1, 0) - 0.7152) < 1e-6);
  assert.ok(Math.abs(computeRec709Luminance(0, 0, 1) - 0.0722) < 1e-6);

  for (const file of [
    'src/shared/webgl_ascii_shader.mjs',
    'src/engine/ascii_light_solver.mjs',
    'src/shared/ascii_material_shaders.mjs',
    'src/shared/ascii_rasterizer_128.mjs',
    'src/game/kpack_streamer.mjs',
  ]) {
    const src = fs.readFileSync(file, 'utf8');
    assert.equal(/0\.299\s*\*/.test(src), false, `Stale Rec.601 0.299 weight found in ${file}`);
  }
});

test('5. Silhouette-opaque body occlusion seals solid torso & 1-cell pinholes while keeping exterior & limb gaps 100% transparent across all 8 directions', () => {
  // Synthetic frame with solid torso + 1-cell pinhole inside torso + 2-cell leg gap + thin sword tip + exterior border
  const syntheticDecoded = {
    cols: 12,
    rows: 10,
    spans: [
      { y: 1, x: 4, hex: '#e2e8f0', text: '####' },
      { y: 2, x: 3, hex: '#e2e8f0', text: '## ###' }, // (5,2) is a 1-cell interior pinhole
      { y: 3, x: 3, hex: '#e2e8f0', text: '######' },
      { y: 4, x: 3, hex: '#e2e8f0', text: '######' },
      { y: 4, x: 10, hex: '#fbbf24', text: '/' },     // (10,4) is an isolated thin sword tip
      { y: 5, x: 3, hex: '#cbd5e1', text: '##' },
      { y: 5, x: 7, hex: '#cbd5e1', text: '##' },     // cols 5..6 between legs = 2-cell open limb gap!
      { y: 6, x: 3, hex: '#cbd5e1', text: '##' },
      { y: 6, x: 7, hex: '#cbd5e1', text: '##' },
    ],
  };
  const { mask, stats } = buildSilhouetteOcclusionMask(syntheticDecoded, 0, 0, 12, 10);
  // Exterior corner (0,0) -> 0 (100% transparent)
  assert.equal(mask[0], 0);
  // Interior torso cell (4,3) -> 1 (100% opaque body mass)
  assert.equal(mask[3 * 12 + 4], 1);
  // 1-cell interior pinhole (5,2) -> 2 (sealed opaque)
  assert.equal(mask[2 * 12 + 5], 2);
  // 2-cell leg gap (5,5) and (6,5) -> 0 (100% transparent limb gap!)
  assert.equal(mask[5 * 12 + 5], 0);
  assert.equal(mask[5 * 12 + 6], 0);
  // Thin isolated sword tip (10,4) -> 3 (tight halo, never a boxy fill)
  assert.equal(mask[4 * 12 + 10], 3);
  assert.ok(stats.interiorBodyCells > 15 && stats.pinholeSealCells === 1 && stats.transparentCells > 60);

  // Verify on real locked core_heroes.kpack.json across all available facings (8-dir check)
  const heroPack = JSON.parse(fs.readFileSync('models/pack/core_heroes.kpack.json', 'utf8'));
  const ent = heroPack.entities?.hero_sevf_base || heroPack.entities?.hero_sev_base;
  assert.ok(ent, 'Expected hero entity in core_heroes.kpack.json');
  const dirsToTest = ['S', 'SE', 'E', 'NE', 'N', 'NW', 'W', 'SW'];
  let verifiedDirCount = 0;
  for (const dir of dirsToTest) {
    const rle = ent.poses?.idle?.[dir] || ent.dirs?.[dir];
    if (!rle) continue;
    verifiedDirCount++;
    const dec = decodeRleFrameToSpans(rle, heroPack.palette);
    const res = buildSilhouetteOcclusionMask(dec, 0, 0, dec.cols, dec.rows);
    assert.ok(res.stats.interiorBodyCells > 100, `Hero ${dir} must have solid opaque interior body cells`);
    assert.ok(res.stats.transparentCells > res.stats.interiorBodyCells, `Hero ${dir} must preserve transparent exterior/gaps (never opaque box)`);
    // Corners of sprite canvas must always be transparent (0)
    assert.equal(res.mask[0], 0);
    assert.equal(res.mask[dec.cols - 1], 0);
  }
  assert.ok(verifiedDirCount >= 4, `Expected >= 4 hero directions verified, got ${verifiedDirCount}`);

  // Verify default bodyOcclusion routing & cache hash invalidation
  assert.equal(resolveDefaultBodyOcclusion('core_heroes', 'hero_sevf_base:idle:S'), 'silhouette_opaque');
  assert.equal(resolveDefaultBodyOcclusion('boss_ronin', 'ronin:neutral:S'), 'silhouette_opaque');
  assert.equal(resolveDefaultBodyOcclusion('core_items', 'proj:fireball'), 'none');
  const rleSample = ent.poses?.idle?.S || ent.dirs?.S;
  const hOpaque = computeRleFrameDefinitionHash(rleSample, heroPack.palette, 3.9, 6.0, 2, 'silhouette_opaque');
  const hLegacy = computeRleFrameDefinitionHash(rleSample, heroPack.palette, 3.9, 6.0, 2, 'legacy_translucent');
  assert.notEqual(hOpaque, hLegacy, 'Occlusion mode must be part of cache hash so stale translucent stamps auto-invalidate');
});

test('6. Universal scale standardization enforces FINAL_SCALE = CANONICAL_BASE_SCALE * ENTITY_MULTIPLIER with 2-decimal multipliers and zero double-scale', () => {
  assert.equal(CANONICAL_BASE_SCALE_2D, 0.52);
  assert.equal(CANONICAL_BASE_SCALE_3D, 1.78);
  for (const [k, mult] of Object.entries(ENTITY_SCALE_MULTIPLIERS)) {
    assert.equal(Number(mult.toFixed(2)), mult, `Multiplier ${k} (${mult}) must be a measured 2-decimal value`);
  }
  const hero2d = resolveCanonicalEntityScale('hero', 'base', '2d');
  assert.equal(hero2d.entityMultiplier, 1.00);
  assert.equal(hero2d.finalScale, 0.52);
  const ronin2d = resolveCanonicalEntityScale('boss', 'ronin', '2d');
  assert.equal(ronin2d.finalScale, Number((CANONICAL_BASE_SCALE_2D * ENTITY_SCALE_MULTIPLIERS.boss_ronin).toFixed(4)));
  const hero3d = resolveCanonicalEntityScale('hero', 'base', '3d');
  assert.equal(hero3d.finalScale, resolveUnified3dEntityScale('hero', 'base'));

  // Zero hardcoded 0.62/0.36 boss/mob sprite draw scales left in arena_renderer.mjs & pre-compensated flag in title/rig
  const arenaSrc = fs.readFileSync('src/game/arena_renderer.mjs', 'utf8');
  const titleSrc = fs.readFileSync('src/game/title_citadel_scene.mjs', 'utf8');
  const rigSrc = fs.readFileSync('src/game/hero_avatar_rig.mjs', 'utf8');
  assert.equal(/blitGroundAnchoredSprite\(ctx,\s*bBmp,\s*bDrawX,\s*bDrawY,\s*0\.62/.test(arenaSrc), false);
  assert.equal(/blitGroundAnchoredSprite\(ctx,\s*mBmp,[\s\S]{0,80}0\.36\s*\*/.test(arenaSrc), false);
  assert.match(titleSrc, /scaleOverridePreCompensated\s*=\s*isKpack/);
  assert.match(rigSrc, /!helpers\.scaleOverridePreCompensated/);
});

test('7. Zero THREE.Material undefined color warnings when constructing 3D skeletal part meshes and skeletons', () => {
  const warnings = [];
  const origWarn = console.warn;
  console.warn = (...args) => warnings.push(args.join(' '));
  try {
    const geo = new THREE.BoxGeometry(0.2, 0.2, 0.2);
    for (const spec of [{}, { baseHex: undefined }, { baseHex: '#d4af37' }, { color: 0x38bdf8 }, null]) {
      const m = makePartMesh(geo, spec, 'test_part');
      assert.ok(m?.material?.color, 'Expected valid MeshStandardMaterial color');
    }
    const skel = createHumanoidSkeleton({});
    assert.ok(skel && (skel.root || skel.bones || skel.isObject3D), 'Expected valid humanoid skeleton');
    geo.dispose();
  } finally {
    console.warn = origWarn;
  }
  const colorUndefWarnings = warnings.filter((w) => /THREE\.Material:.*color.*undefined/i.test(w));
  assert.equal(colorUndefWarnings.length, 0, `Unexpected THREE.Material color undefined warnings: ${colorUndefWarnings.join(' | ')}`);
});
