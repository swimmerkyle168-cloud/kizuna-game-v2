import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  ASCII_MATERIAL_BANKS,
  ASCII_128_GLYPH_REGISTRY,
  ASCII_128_UNIQUE_GLYPH_COUNT,
  SHADER_PASS_MODES,
  PBR_MAP_KINDS,
  createProceduralPbrMaps,
  resolveAsciiAtlasSpec,
  ASCII_POST_FRAGMENT_SHADER,
} from '../src/shared/webgl_ascii_shader.mjs';
import {
  WORLD_3D_SCALE_CONTRACT,
  resolveUnified3dEntityScale,
} from '../src/shared/projection_38deg.mjs';
import {
  WORLD_3D_SCALE_CONTRACT as REEXPORTED_SCALE_CONTRACT,
  resolveUnified3dEntityScale as REEXPORTED_RESOLVE_SCALE,
} from '../src/game/scale_projection_contract.mjs';
import {
  UNIVERSE_MATERIAL_CATALOG,
  BOSS_RELIC_PROVENANCE_WEB,
  WORLD_EASTER_EGGS,
  getBossRelicProvenance,
} from '../src/shared/universe_art_bible.mjs';

test('1. True 128-glyph atlas has 8 material banks x 16 cols with 128 strictly unique BMP glyphs', () => {
  assert.equal(ASCII_MATERIAL_BANKS.length, 8);
  assert.equal(ASCII_128_GLYPH_REGISTRY.length, 128);
  assert.equal(ASCII_128_UNIQUE_GLYPH_COUNT, 128);
  const spec = resolveAsciiAtlasSpec(128);
  assert.equal(spec.cols, 16);
  assert.equal(spec.rows, 8);
  assert.equal(spec.count, 128);
  assert.equal(spec.toneCount, 12);
  assert.equal(spec.edgeStart, 12);
  const seen = new Set();
  for (const bank of ASCII_MATERIAL_BANKS) {
    const chars = Array.from(bank.glyphs);
    assert.equal(chars.length, 16, `Bank ${bank.id} must have exactly 16 glyphs`);
    for (const ch of chars) {
      assert.equal(seen.has(ch), false, `Duplicate glyph "${ch}" found in bank ${bank.id}`);
      seen.add(ch);
    }
  }
  assert.equal(seen.size, 128);
  assert.ok(SHADER_PASS_MODES.includes('GLYPH_ATLAS_DIAGNOSTIC'));
  assert.match(ASCII_POST_FRAGMENT_SHADER, /lookupMaterialLut/);
  assert.match(ASCII_POST_FRAGMENT_SHADER, /tMatAux/);
  assert.match(ASCII_POST_FRAGMENT_SHADER, /tMaterialLut/);
});

test('2. 10 seamless procedural PBR material kinds generate valid tangent-space normal/roughness/AO maps', () => {
  assert.equal(PBR_MAP_KINDS.length, 10);
  for (const kind of ['verdigris_copper', 'glazed_ceramic', 'woven_tapestry', 'stained_crystal']) {
    assert.ok(PBR_MAP_KINDS.includes(kind), `Missing new PBR map kind ${kind}`);
    const maps = createProceduralPbrMaps(kind, { size: 32, noCache: true });
    assert.equal(maps.kind, kind);
    assert.equal(maps.size, 32);
    assert.ok(maps.normalMap && maps.roughnessMap && maps.aoMap);
    maps.dispose();
  }
});

test('3. Unified Global 3D Scale Contract enforces monotonic silhouette hierarchy anchored to Happi', () => {
  assert.equal(WORLD_3D_SCALE_CONTRACT, REEXPORTED_SCALE_CONTRACT);
  assert.equal(resolveUnified3dEntityScale, REEXPORTED_RESOLVE_SCALE);
  const swarmer = resolveUnified3dEntityScale('mob', 'swarmer');
  const mobStd = resolveUnified3dEntityScale('mob', 'stalker');
  const brute = resolveUnified3dEntityScale('mob', 'brute');
  const npc = resolveUnified3dEntityScale('npc', 'dacer');
  const hero = resolveUnified3dEntityScale('hero', 'physical');
  const bossStd = resolveUnified3dEntityScale('boss', 'lina_reverse');
  const bossHeavy = resolveUnified3dEntityScale('boss', 'honeybear');
  const bossGuard = resolveUnified3dEntityScale('boss', 'hollowwarden');
  assert.ok(swarmer < mobStd && mobStd < brute && brute < npc && npc < hero);
  assert.ok(hero < bossStd && bossStd < bossHeavy && bossHeavy < bossGuard);
  assert.ok(WORLD_3D_SCALE_CONTRACT.startScreenHeroHeightRatio >= 100);
});

test('4. Expanded Universe Art Bible exposes 12 materials, 8 boss relic provenances, 4 easter eggs, and upgraded UI theme', () => {
  assert.equal(UNIVERSE_MATERIAL_CATALOG.length, 12);
  assert.equal(BOSS_RELIC_PROVENANCE_WEB.length, 8);
  assert.equal(WORLD_EASTER_EGGS.length, 4);
  const prov = getBossRelicProvenance('hollowwarden');
  assert.match(prov.relicName, /Warden/i);
  assert.ok(prov.easterEggHint.length > 10);

  const css = fs.readFileSync('src/game/ui_theme.css', 'utf8');
  assert.match(css, /--kz-five-signs-bar/);
  assert.match(css, /--kz-verdigris/);
  assert.equal(/backdrop-filter\s*:/i.test(css), false, 'backdrop-filter property forbidden for weak iGPU performance');
});
