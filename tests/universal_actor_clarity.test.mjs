import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import {
  buildSilhouetteOcclusionMask,
  computeEnclosedInteriorHoleMask,
  deriveActorOpaqueUnderlayStyle,
} from '../src/game/kpack_streamer.mjs';
import { drawActorDarkRimContour } from '../src/shared/ascii_material_shaders.mjs';
import { BOSS_ANIMATED_SOCKET_SIDECAR } from '../src/game/boss_socket_sidecar.mjs';

test('1. Flood-fill enclosed hole detector seals multi-cell hollow torsos without boxing open limb or leg gaps', () => {
  const cCols = 11;
  const cRows = 9;
  const occ = new Uint8Array(cCols * cRows);
  const set = (x, y) => { occ[y * cCols + x] = 1; };

  // Hollow rectangular torso at x=[3..7], y=[1..5] with a 3x3 hollow cavity inside (x=[4..6], y=[2..4])
  for (let x = 3; x <= 7; x++) { set(x, 1); set(x, 5); }
  for (let y = 1; y <= 5; y++) { set(3, y); set(7, y); }
  // Two separate legs opening to the bottom border with a 1-cell open gap at x=5, y=[6..8]
  for (let y = 6; y <= 8; y++) {
    set(4, y);
    set(6, y);
  }
  const { enclosed, enclosedCount } = computeEnclosedInteriorHoleMask(occ, cCols, cRows);

  // Entire 3x3 hollow cavity inside the torso MUST be sealed
  assert.equal(enclosedCount, 9);
  for (let y = 2; y <= 4; y++) {
    for (let x = 4; x <= 6; x++) {
      assert.equal(enclosed[y * cCols + x], 1, `Expected enclosed cavity cell (${x},${y}) sealed`);
    }
  }
  // Open leg gap reaching bottom border MUST stay transparent (0)
  for (let y = 6; y <= 8; y++) {
    assert.equal(enclosed[y * cCols + 5], 0, `Open leg gap (${5},${y}) must remain transparent`);
  }
  // Exterior corners MUST stay transparent (0)
  assert.equal(enclosed[0], 0);
  assert.equal(enclosed[cCols - 1], 0);
});

test('2. Hue-harmonized opaque actor underlay stays inside [0.94..0.98] obsidian-navy blend range', () => {
  const cool = deriveActorOpaqueUnderlayStyle('#7dd3fc', 0.96);
  const warm = deriveActorOpaqueUnderlayStyle('#fb923c', 0.96);
  const clampedLow = deriveActorOpaqueUnderlayStyle('#ffffff', 0.1);
  const clampedHigh = deriveActorOpaqueUnderlayStyle('#ffffff', 1.0);

  assert.match(cool, /^rgba\(\d+, \d+, \d+, 0\.96\)$/);
  assert.match(warm, /^rgba\(\d+, \d+, \d+, 0\.96\)$/);
  assert.notEqual(cool, warm, 'Underlay must subtly hue-harmonize with actor pigment');
  assert.ok(clampedLow.endsWith('0.94)'));
  assert.ok(clampedHigh.endsWith('0.98)'));
});

test('3. drawActorDarkRimContour uses WeakMap-cached silhouette canvas and blits all 8 directions with zero per-frame allocs', () => {
  const created = [];
  const prevDoc = globalThis.document;
  globalThis.document = {
    createElement(tag) {
      assert.equal(tag, 'canvas');
      const canvas = {
        width: 0,
        height: 0,
        getContext() {
          return {
            imageSmoothingEnabled: true,
            globalCompositeOperation: 'source-over',
            fillStyle: '',
            drawImage() {},
            fillRect() {},
          };
        },
      };
      created.push(canvas);
      return canvas;
    },
  };
  try {
    const src = { width: 48, height: 64 };
    const draws = [];
    const ctx = {
      globalAlpha: 1.0,
      drawImage(_img, x, y) { draws.push([Number(x.toFixed(2)), Number(y.toFixed(2))]); },
    };

    const ok1 = drawActorDarkRimContour(ctx, src, 10, 20, 48, 64, 1.5, 0.90, '#03060a');
    assert.equal(ok1, true);
    assert.equal(draws.length, 8, 'Must blit 4 orthogonal + 4 diagonal rim passes');
    assert.equal(created.length, 1, 'First call caches exactly 1 silhouette canvas');
    assert.equal(ctx.globalAlpha, 1.0, 'Must restore caller globalAlpha');

    draws.length = 0;
    const ok2 = drawActorDarkRimContour(ctx, src, 10, 20, 48, 64, 1.5, 0.90, '#03060a');
    assert.equal(ok2, true);
    assert.equal(draws.length, 8);
    assert.equal(created.length, 1, 'Subsequent frames MUST reuse cached silhouette (zero alloc)');
  } finally {
    globalThis.document = prevDoc;
  }
});

test('4. Hero rim never suppressed for .kpack sprites, Layer A hurtbox precedes Layer C actors, and Frost STAFF_TIP is elevated', () => {
  const rigSrc = fs.readFileSync('src/game/hero_avatar_rig.mjs', 'utf8');
  assert.ok(!rigSrc.includes('noRim: helpers.noRim ?? !usingLiveBaked'), 'Hero .kpack sprites must NEVER disable dark rim');
  assert.ok(rigSrc.includes('noRim: helpers.noRim ?? false'));

  const arenaSrc = fs.readFileSync('src/game/arena_renderer.mjs', 'utf8');
  const layerAIdx = arenaSrc.indexOf('Layer A (Actor-Safe Ground Plane)');
  const layerCIdx = arenaSrc.indexOf('Layer C (Actor Body Pass');
  assert.ok(layerAIdx > 0 && layerCIdx > layerAIdx, 'Layer A contact shadows + 0.85x hurtbox must draw strictly before Layer C actors');

  const frost = BOSS_ANIMATED_SOCKET_SIDECAR.frost;
  assert.ok(frost.tip.z >= 96, `Frost STAFF_TIP z (${frost.tip.z}) must sit at raised crystal staff apex`);
  assert.ok(frost.tip.fwd <= 64, `Frost STAFF_TIP fwd (${frost.tip.fwd}) must not project detached far ahead of torso`);

  const sandboxSrc = fs.readFileSync('KIZUNA_CREATOR_SANDBOX.html', 'utf8');
  assert.ok(sandboxSrc.includes('drawSandboxActorWithRim('), 'Sandbox must composite actor sprites with cached 8-dir dark rim');
  assert.ok(sandboxSrc.includes('groundPreDrawn: true'), 'Sandbox must split forensic overlay into Layer A ground and Layer D HUD');
  assert.ok(sandboxSrc.includes('drawGroundOnCanvas('), 'Sandbox must render forensic ground rings underneath Frost & Sev');

  // Verify all 30+ locked .kpack.json packs remain present and readable with unchanged KPACK schema
  const packFiles = fs.readdirSync('models/pack').filter((f) => f.endsWith('.kpack.json'));
  assert.ok(packFiles.length >= 30, `Expected >= 30 locked .kpack.json packs, found ${packFiles.length}`);
  const frostPack = JSON.parse(fs.readFileSync('models/pack/boss_frost.kpack.json', 'utf8'));
  assert.equal(frostPack.bakePitchDeg, 38);
  assert.equal(frostPack.bossId, 'frost');
});

test('5. buildSilhouetteOcclusionMask contract remains intact for Wave 1 callers', () => {
  const decoded = {
    cols: 8,
    rows: 6,
    spans: [
      { y: 1, x: 2, hex: '#e2e8f0', text: '####' },
      { y: 2, x: 2, hex: '#e2e8f0', text: '# ##' },
      { y: 3, x: 2, hex: '#e2e8f0', text: '####' },
    ],
  };
  const res = buildSilhouetteOcclusionMask(decoded, 0, 0, 8, 6);
  assert.equal(res.mask[2 * 8 + 3], 2);
  assert.equal(res.stats.pinholeSealCells, 1);
  assert.equal(res.mask[0], 0);
});
