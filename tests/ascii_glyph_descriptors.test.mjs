import test from 'node:test';
import assert from 'node:assert/strict';

import {
  GLYPH_BITMAP_W,
  GLYPH_BITMAP_H,
  GLYPH_DESCRIPTOR_TEX_W,
  GLYPH_DESCRIPTOR_TEX_H,
  MAX_BANK_CANDIDATES,
  FAST_BUCKET_COUNT,
  FAST_BUCKET_CANDIDATES,
  SUBCELL_6D_ZONES,
  SHAPE_ERROR_WEIGHTS_INITIAL,
  buildOfflineGlyphDescriptorBank,
  evaluateGlyphShapeError,
  selectBestGlyphCandidate,
} from '../src/shared/ascii_glyph_descriptors.mjs';
import {
  ASCII_128_GLYPH_REGISTRY,
  MATERIAL_FAMILIES_15,
} from '../src/shared/webgl_ascii_shader.mjs';

test('Wave 1: Offline 128-glyph descriptor bank is complete, deterministic, and non-degenerate', () => {
  const bankA = buildOfflineGlyphDescriptorBank();
  const bankB = buildOfflineGlyphDescriptorBank();

  assert.equal(bankA, bankB, 'Repeated calls must return memoized offline bank (zero hot-loop rebuild)');
  assert.equal(bankA.glyphCount, 128);
  assert.equal(bankA.materialBankCount, 15);
  assert.equal(bankA.maxCandidatesPerCell, MAX_BANK_CANDIDATES);
  assert.equal(SUBCELL_6D_ZONES.length, 6);
  assert.equal(GLYPH_BITMAP_W, 12);
  assert.equal(GLYPH_BITMAP_H, 16);

  // Weights explicitly marked empirical / to calibrate in Wave 3
  assert.equal(SHAPE_ERROR_WEIGHTS_INITIAL.calibrationStatus, 'EMPIRICAL_TO_CALIBRATE_IN_WAVE_3');
  assert.equal(SHAPE_ERROR_WEIGHTS_INITIAL.isUniversalConstant, false);

  let nonEmptyCount = 0;
  for (let s = 0; s < 128; s++) {
    const d = bankA.bySlot[s];
    assert.ok(d, `Descriptor missing for slot ${s}`);
    assert.equal(d.slot, s);
    assert.equal(d.glyph, ASCII_128_GLYPH_REGISTRY[s].glyph);
    assert.ok(Number.isFinite(d.coverage) && d.coverage >= 0 && d.coverage <= 1);
    assert.ok(Number.isFinite(d.centroid.x) && d.centroid.x >= 0 && d.centroid.x <= 1);
    assert.ok(Number.isFinite(d.centroid.y) && d.centroid.y >= 0 && d.centroid.y <= 1);
    assert.equal(d.subcellRaw.length, 6);
    assert.equal(d.subcellOccupancy.length, 6);
    assert.ok(Number.isFinite(d.edgeResponse) && d.edgeResponse >= 0 && d.edgeResponse <= 1);
    assert.ok(Number.isFinite(d.symmetry.horizontal) && d.symmetry.horizontal >= 0 && d.symmetry.horizontal <= 1);
    assert.ok(Number.isFinite(d.symmetry.vertical) && d.symmetry.vertical >= 0 && d.symmetry.vertical <= 1);
    assert.ok(Number.isFinite(d.curvatureAffinity.curveScore) && d.curvatureAffinity.curveScore >= 0 && d.curvatureAffinity.curveScore <= 1);
    assert.ok(Number.isFinite(d.curvatureAffinity.cornerScore) && d.curvatureAffinity.cornerScore >= 0 && d.curvatureAffinity.cornerScore <= 1);
    if (d.glyph === ' ') {
      assert.equal(d.coverage, 0);
    } else {
      assert.ok(d.coverage > 0, `Non-space glyph "${d.glyph}" (slot ${s}) must have > 0 ink coverage`);
      nonEmptyCount++;
    }
  }
  assert.equal(nonEmptyCount, 127, 'Exactly 127 non-space glyphs + 1 space slot');
});

test('Wave 1: Directional strokes, coverage ordering, and symmetry match geometric truth', () => {
  const bank = buildOfflineGlyphDescriptorBank();
  const findByGlyph = (ch) => bank.descriptors.find((d) => d.glyph === ch);

  const vert = findByGlyph('│');
  const horiz = findByGlyph('─');
  const slash = findByGlyph('╱');
  const bslash = findByGlyph('╲');
  const dot = findByGlyph('·');
  const block = findByGlyph('█');
  const under = findByGlyph('_');
  const apostrophe = findByGlyph('\'');

  assert.equal(vert.strokeOrientation.dominantAxis, 'V');
  assert.ok(vert.directionalEnergy.v > vert.directionalEnergy.h);

  assert.equal(horiz.strokeOrientation.dominantAxis, 'H');
  assert.ok(horiz.directionalEnergy.h > horiz.directionalEnergy.v);

  assert.equal(slash.strokeOrientation.dominantAxis, 'DIAG_SLASH');
  assert.ok(slash.directionalEnergy.d1 > slash.directionalEnergy.d2);

  assert.equal(bslash.strokeOrientation.dominantAxis, 'DIAG_BACKSLASH');
  assert.ok(bslash.directionalEnergy.d2 > bslash.directionalEnergy.d1);

  assert.ok(block.coverage > dot.coverage * 4, 'Solid block must have far higher coverage than center dot');
  assert.ok(under.centroid.y > 0.75, 'Underscore centroid must sit in bottom zone');
  assert.ok(apostrophe.centroid.y < 0.35, 'Apostrophe centroid must sit in top zone');
  assert.ok(horiz.symmetry.horizontal > 0.9, 'Horizontal edge stroke must be horizontally symmetric');
  assert.ok(vert.symmetry.vertical > 0.9, 'Vertical edge stroke must be vertically symmetric');

  const circle = findByGlyph('○');
  const cornerL = findByGlyph('L');
  assert.ok(circle.curvatureAffinity.curveScore > dot.curvatureAffinity.curveScore + 0.25, 'Hollow ring must outscore tiny dot on curveScore');
  assert.ok(cornerL.curvatureAffinity.cornerScore > dot.curvatureAffinity.cornerScore + 0.15, 'L corner must outscore tiny dot on cornerScore');
});

test('Wave 1: GPU-packed descriptor & candidate LUT buffers fit compact L1-friendly budgets', () => {
  const bank = buildOfflineGlyphDescriptorBank();

  assert.equal(bank.descriptorTexture.width, GLYPH_DESCRIPTOR_TEX_W);
  assert.equal(bank.descriptorTexture.height, GLYPH_DESCRIPTOR_TEX_H);
  assert.equal(bank.descriptorTexture.byteLength, 128 * 4 * 4);

  assert.equal(bank.luts.fullLut.width, MAX_BANK_CANDIDATES);
  assert.equal(bank.luts.fullLut.height, MATERIAL_FAMILIES_15.length);
  assert.equal(bank.luts.fullLut.byteLength, 16 * 15 * 4);

  assert.equal(bank.luts.fastBucketLut.width, FAST_BUCKET_COUNT * FAST_BUCKET_CANDIDATES);
  assert.equal(bank.luts.fastBucketLut.height, MATERIAL_FAMILIES_15.length);
  assert.equal(bank.luts.fastBucketLut.byteLength, 32 * 15 * 4);

  const totalGpuBytes = bank.descriptorTexture.byteLength + bank.luts.fullLut.byteLength + bank.luts.fastBucketLut.byteLength;
  assert.ok(totalGpuBytes < 6144, `Total GPU descriptor/LUT memory (${totalGpuBytes} B) should stay < 6 KB`);
});

test('Wave 1: Bounded candidate selector recovers directional edges, material banks, and temporal hysteresis', () => {
  const bank = buildOfflineGlyphDescriptorBank();

  // Strong vertical silhouette on STONE (family 0) -> must pick '│'
  const vertChoice = selectBestGlyphCandidate({
    subcell: [0.20, 0.20, 0.20, 0.20, 0.20, 0.20],
    coverage: 0.18,
    edgeStrength: 0.95,
    dirEnergy: { h: 0.0, v: 1.0, d1: 0.0, d2: 0.0 },
    curvature: 0.0,
    corner: 0.0,
  }, 0, bank);
  assert.equal(vertChoice.candidatesEvaluated, MAX_BANK_CANDIDATES);
  assert.equal(vertChoice.glyph, '│');

  // Strong '/' silhouette on METAL (family 1) -> must pick '⟋'
  const slashMetal = selectBestGlyphCandidate({
    subcell: [0.05, 0.35, 0.20, 0.20, 0.35, 0.05],
    coverage: 0.22,
    edgeStrength: 0.95,
    dirEnergy: { h: 0.0, v: 0.0, d1: 1.0, d2: 0.0 },
    curvature: 0.0,
    corner: 0.0,
  }, 1, bank);
  assert.equal(slashMetal.glyph, '⟋');
  assert.equal(slashMetal.materialFamily, 'METAL');

  // Single center horizontal bar on WOOD (family 3) -> shape-matches '-'
  const singleHorizWood = selectBestGlyphCandidate({
    subcell: [0.02, 0.02, 0.45, 0.45, 0.02, 0.02],
    coverage: 0.20,
    edgeStrength: 0.95,
    dirEnergy: { h: 1.0, v: 0.0, d1: 0.0, d2: 0.0 },
    curvature: 0.0,
    corner: 0.0,
  }, 3, bank);
  assert.equal(singleHorizWood.glyph, '-');

  // Double horizontal plank seam on WOOD (family 3) -> shape-matches '═'
  const doubleHorizWood = selectBestGlyphCandidate({
    subcell: [0.42, 0.42, 0.05, 0.05, 0.42, 0.42],
    coverage: 0.36,
    edgeStrength: 0.95,
    dirEnergy: { h: 1.0, v: 0.0, d1: 0.0, d2: 0.0 },
    curvature: 0.0,
    corner: 0.0,
  }, 3, bank);
  assert.equal(doubleHorizWood.glyph, '═');

  // Temporal hysteresis: keeping prevSlot yields strictly lower error than without hysteresis
  const flatCell = {
    subcell: [0.35, 0.35, 0.35, 0.35, 0.35, 0.35],
    coverage: 0.35,
    edgeStrength: 0.0,
    dirEnergy: { h: 0, v: 0, d1: 0, d2: 0 },
    curvature: 0.0,
    corner: 0.0,
  };
  const basePick = selectBestGlyphCandidate(flatCell, 0, bank);
  const errWithoutHyst = evaluateGlyphShapeError(flatCell, basePick.descriptor, { materialPenalty: 0 });
  const errWithHyst = evaluateGlyphShapeError(flatCell, basePick.descriptor, { materialPenalty: 0, prevSlot: basePick.slot });
  assert.ok(errWithHyst < errWithoutHyst, 'Temporal hysteresis must reduce error for previous-frame glyph slot');
});
