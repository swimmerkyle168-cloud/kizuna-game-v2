import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import {
  ASCII_LUMINANCE_RAMP,
  ASCII_EDGE_GLYPHS,
  ASCII_ATLAS_GLYPHS,
  ASCII_GLYPH_COUNT,
  DEFAULT_ASCII_ATLAS_SIZE,
  ASCII_ATLAS_PRESETS,
  ASCII_MATERIAL_BANKS,
  ASCII_ORNAMENT_BANKS,
  ASCII_POST_FRAGMENT_SHADER,
  TARGET_MICRO_ASCII_CELLS,
  resolveAsciiAtlasSpec,
  createAsciiGlyphAtlas,
  computeMicroAsciiGrid,
} from '../src/shared/webgl_ascii_shader.mjs';

import { sampleWindWaveGrassGlyph } from '../src/shared/ascii_material_shaders.mjs';

test('128-glyph GPU ASCII material-bank atlas preserves legacy exports and supports 14/32/64/128/256 presets', () => {
  assert.equal(ASCII_LUMINANCE_RAMP, '  ·:;+=#▓');
  assert.equal(ASCII_EDGE_GLYPHS, '|/\\-_');
  assert.equal(ASCII_ATLAS_GLYPHS.length, 14);
  assert.equal(ASCII_GLYPH_COUNT, 14);
  assert.equal(DEFAULT_ASCII_ATLAS_SIZE, 128);
  assert.deepEqual([...ASCII_ATLAS_PRESETS], [14, 32, 64, 128, 256]);
  assert.equal(ASCII_MATERIAL_BANKS.length, 8);
  assert.equal(ASCII_ORNAMENT_BANKS.length, 8);

  const bankIds = new Set();
  for (const bank of ASCII_MATERIAL_BANKS) {
    assert.equal(bank.glyphs.length, 16, `bank ${bank.id} must have exactly 16 glyphs`);
    bankIds.add(bank.id);
  }
  assert.equal(bankIds.size, 8);

  const s14 = resolveAsciiAtlasSpec(14);
  assert.equal(s14.count, 14);
  assert.equal(s14.rows, 1);
  assert.equal(s14.cols, 14);

  const s32 = resolveAsciiAtlasSpec(32);
  assert.equal(s32.count, 32);
  assert.equal(s32.rows, 2);
  assert.equal(s32.cols, 16);

  const s64 = resolveAsciiAtlasSpec(64);
  assert.equal(s64.count, 64);
  assert.equal(s64.rows, 4);
  assert.equal(s64.cols, 16);

  const s128 = resolveAsciiAtlasSpec(128);
  assert.equal(s128.count, 128);
  assert.equal(s128.rows, 8);
  assert.equal(s128.cols, 16);

  const s256 = resolveAsciiAtlasSpec(256);
  assert.equal(s256.count, 256);
  assert.equal(s256.rows, 16);
  assert.equal(s256.cols, 16);

  const headlessAtlas = createAsciiGlyphAtlas();
  assert.equal(headlessAtlas.count, 128);
  assert.equal(headlessAtlas.cols, 16);
  assert.equal(headlessAtlas.rows, 8);
  assert.equal(headlessAtlas.toneCount, 12);
  assert.equal(headlessAtlas.edgeStart, 12);
});

test('ASCII fragment shader uses authoritative 15-Material-ID LUT selection (zero RGB heuristics) and removes greenExcess mud desaturation', () => {
  assert.match(ASCII_POST_FRAGMENT_SHADER, /uniform float uAtlasCols;/);
  assert.match(ASCII_POST_FRAGMENT_SHADER, /uniform float uAtlasRows;/);
  assert.match(ASCII_POST_FRAGMENT_SHADER, /uniform sampler2D tMatAux;/);
  assert.match(ASCII_POST_FRAGMENT_SHADER, /uniform sampler2D tMaterialLut;/);
  assert.match(ASCII_POST_FRAGMENT_SHADER, /vec3 lookupMaterialLut\(/);
  assert.equal(ASCII_POST_FRAGMENT_SHADER.includes('bankStep'), false);
  assert.match(ASCII_POST_FRAGMENT_SHADER, /vec2 atlasUvForCell\(/);
  assert.doesNotMatch(ASCII_POST_FRAGMENT_SHADER, /greenExcess/);

  const grid = computeMicroAsciiGrid(1920, 1080);
  assert.ok(grid.totalCells >= TARGET_MICRO_ASCII_CELLS, `Expected >= ${TARGET_MICRO_ASCII_CELLS} micro-samples, got ${grid.totalCells}`);
});

test('sampleWindWaveGrassGlyph produces strictly finite swayX and valid wind-swept glyphs', () => {
  const scratch = { glyph: '', swayX: 0, alpha: 0, gust: 0 };
  let sawNonZeroSway = false;
  for (let tick = 0; tick < 60; tick += 3) {
    for (let x = 0; x <= 600; x += 75) {
      const res = sampleWindWaveGrassGlyph(x, 220 + tick * 2, tick, 0.72, scratch);
      assert.equal(res, scratch, 'must reuse caller scratch object (zero GC)');
      assert.ok(Number.isFinite(res.swayX), `swayX must be finite, got ${res.swayX}`);
      assert.ok(Number.isFinite(res.gust), `gust must be finite, got ${res.gust}`);
      assert.ok(Number.isFinite(res.alpha) && res.alpha >= 0.2 && res.alpha <= 0.72);
      assert.ok(typeof res.glyph === 'string' && res.glyph.length === 1);
      if (Math.abs(res.swayX) > 0.01) sawNonZeroSway = true;
    }
  }
  assert.ok(sawNonZeroSway, 'wind grass must produce real non-zero horizontal sway');
});

test('terrain_arena_system contains zero literal bracket map-editor stamps ([#] or [:])', () => {
  const src = fs.readFileSync(path.resolve('src/game/terrain_arena_system.mjs'), 'utf8');
  assert.doesNotMatch(src, /'\[#\]'/);
  assert.doesNotMatch(src, /'\[:\]'/);
});
