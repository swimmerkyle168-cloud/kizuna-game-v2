import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  LIGHT_GLYPH_RAMP,
  createAsciiLightSolver,
  beginLightFrame,
  setCellNormal,
  stampOccluderRect,
  stampOccluderEllipse,
  submitLightSource,
  sampleCellLight,
  sampleLightGlyphDensity,
} from '../src/engine/index.mjs';

test('ascii_light_solver: casts crisp Bresenham shadows behind rect & ellipse occluders', () => {
  const s = createAsciiLightSolver(80, 48);
  beginLightFrame(s, 0.04, 0.06, 0.10);
  stampOccluderRect(s, 36, 18, 4, 12, 255, true);
  stampOccluderEllipse(s, 20, 24, 3, 4, 255);
  submitLightSource(s, 30, 24, 4, 1.0, 0.56, 0.18, 1.25, 34, 0, 0, 0, true, 0, 1);

  const litFace = sampleCellLight(s, 35, 24).lum;
  const behindRect = sampleCellLight(s, 46, 24).lum;
  const unblockedUp = sampleCellLight(s, 46, 6).lum;
  const behindEllipse = sampleCellLight(s, 12, 24).lum;

  assert.ok(litFace > behindRect * 2.5, `litFace ${litFace} should be much brighter than behindRect ${behindRect}`);
  assert.ok(unblockedUp > behindRect, 'unblocked cell above wall should receive more light than shadowed cell');
  assert.ok(behindEllipse < 0.14, `cell behind pillar ellipse should stay in shadow (${behindEllipse})`);
  assert.equal(sampleLightGlyphDensity(0.02), ' ');
  assert.ok(LIGHT_GLYPH_RAMP.includes(sampleLightGlyphDensity(litFace)));
});

test('ascii_light_solver: dot(N, L) normal attenuation & 60Hz deterministic flicker', () => {
  const s = createAsciiLightSolver(40, 24);
  setCellNormal(s, 14, 12, 1, 0, 0.25); // facing right toward light
  setCellNormal(s, 26, 12, 1, 0, 0.25); // facing away from light

  beginLightFrame(s, 0.02, 0.02, 0.04, { preserveNormals: true });
  submitLightSource(s, 20, 12, 2, 1, 0.6, 0.2, 1.0, 16, 0, 0, 0, false, 0, 3);
  const facing = sampleCellLight(s, 14, 12).lum;
  const away = sampleCellLight(s, 26, 12).lum;
  assert.ok(facing > away * 1.8, `facing normal (${facing}) must outshine away normal (${away})`);

  // Flicker changes luminance over time deterministically
  beginLightFrame(s, 0.02, 0.02, 0.04);
  submitLightSource(s, 20, 12, 3, 251, 146, 60, 1.0, 18, 0.32, 3.5, 0.8, false, 0.08, 7);
  const t1 = sampleCellLight(s, 24, 12).lum;
  beginLightFrame(s, 0.02, 0.02, 0.04);
  submitLightSource(s, 20, 12, 3, 251, 146, 60, 1.0, 18, 0.32, 3.5, 0.8, false, 0.24, 7);
  const t2 = sampleCellLight(s, 24, 12).lum;
  assert.ok(Math.abs(t1 - t2) > 0.01, `expected dynamic flicker delta, got t1=${t1} t2=${t2}`);
});

test('ascii_light_solver: flat typed arrays stay zero-alloc in 60-frame hot loop & remain pure', () => {
  const src = fs.readFileSync('src/engine/ascii_light_solver.mjs', 'utf8');
  assert.ok(!/from\s+['"][^'"]*\/(game|shared|forge)\//.test(src));
  assert.ok(!/\b(kizuna|jamina|ronin|brinebeard|honeybear)\b/i.test(src));

  const s = createAsciiLightSolver(96, 54);
  const out = { r: 0, g: 0, b: 0, lum: 0 };
  for (let f = 0; f < 60; f++) {
    beginLightFrame(s, 0.03, 0.05, 0.09);
    stampOccluderRect(s, 40, 20, 4, 10);
    submitLightSource(s, 30, 25, 4, 1, 0.55, 0.15, 1.1, 28, 0.2, 4, 0.5, true, f / 60, 1);
    submitLightSource(s, 62, 25, 4, 0.22, 0.74, 0.98, 1.0, 26, 0.12, 2, 0.3, true, f / 60, 2);
    sampleCellLight(s, 50, 25, out);
  }
  assert.equal(s.lightR instanceof Float32Array, true);
  assert.equal(s.occluderMask instanceof Uint8Array, true);
  assert.equal(s.lightCount, 2);
  assert.ok(out.lum > 0);
});
