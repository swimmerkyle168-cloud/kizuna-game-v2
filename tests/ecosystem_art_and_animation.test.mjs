/**
 * KIZUNA — ECO-E4 Pre-Mortem Upgraded Art, Material-Aware ASCII Mark-Making & Cause-Driven Animation Tests
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import {
  MATERIAL_FAMILY_BANKS_15,
  MATERIAL_FAMILY_ID_MAP,
} from '../src/shared/webgl_ascii_shader.mjs';
import {
  ECO_ART_VERSION,
  BIO_ASCII_MARK_MAKING_11,
  ECO_CAUSE_ANIMATION_PROFILES,
  ECO_E4_CANDIDATE_SITES,
  ECO_PRIORITY_ASSET_SPECS,
  selectEcoAsciiGlyph,
  sampleEcoAnimation,
} from '../src/shared/ecosystem_art_and_animation.mjs';
import { evaluatePlantPlacement } from '../src/shared/ecosystem_placement_rules.mjs';
import {
  buildSeepShelfPolypore3D,
  buildQuartzCapMushroomCluster3D,
  buildSporeLanternFungusCluster3D,
  buildMoonblossomTuft3D,
  buildAmbientMothCluster3D,
  buildSporeDriftCluster3D,
  disposeEcoMatCache,
} from '../src/shared/sanctuary_flora_and_terrain.mjs';
import { buildDefaultAssetRegistry } from '../src/forge/asset_registry.mjs';

test('1. All 11 biological ASCII mark-making classes strictly match their exact MATERIAL_FAMILY_BANKS_15 bank', () => {
  assert.equal(ECO_ART_VERSION, '1.1.0-eco-e4-premortem');
  const required = ['LEAVES', 'BARK', 'ROOTS', 'MOSS', 'LICHENS', 'FUNGI', 'PETALS', 'FEATHERS', 'FUR', 'SCALES', 'INSECT_SHELLS'];
  assert.deepEqual(Object.keys(BIO_ASCII_MARK_MAKING_11).sort(), required.sort());

  for (const spec of Object.values(BIO_ASCII_MARK_MAKING_11)) {
    assert.equal(MATERIAL_FAMILY_ID_MAP[spec.gpuBank], spec.gpuBankId, `${spec.id} bank ID mismatch`);
    assert.ok(spec.gpuBankId >= 0 && spec.gpuBankId <= 14);
    assert.ok(spec.maxHsvSat <= 0.36, `${spec.id} exceeds combat readability saturation cap`);
    assert.ok(spec.orientationRule && spec.formRule && spec.lightingRule && spec.depthFalloffRule);

    const bank = MATERIAL_FAMILY_BANKS_15[spec.gpuBankId];
    assert.ok(bank, `Missing GPU material bank ${spec.gpuBankId}`);
    assert.equal(bank.family, spec.gpuBank, `${spec.id} bank family mismatch`);
    const bankGlyphs = new Set([...bank.primary, ...bank.edges, ...bank.accents]);

    for (const ch of [...spec.primaryTones, ...Object.values(spec.edgeGlyphs), ...spec.accentGlyphs]) {
      assert.ok(bankGlyphs.has(ch), `${spec.id} leaks glyph "${ch}" outside its declared bank ${spec.gpuBank}(${spec.gpuBankId})`);
    }
  }
});

test('2. selectEcoAsciiGlyph is deterministic, directional, respects luma ramp & depth falloff', () => {
  for (const spec of Object.values(BIO_ASCII_MARK_MAKING_11)) {
    assert.equal(selectEcoAsciiGlyph(spec.id, 0.5, 1, 0), spec.edgeGlyphs.horizontal);
    assert.equal(selectEcoAsciiGlyph(spec.id, 0.5, 2, 0), spec.edgeGlyphs.vertical);
    assert.equal(selectEcoAsciiGlyph(spec.id, 0.5, 3, 0), spec.edgeGlyphs.diagUp);
    assert.equal(selectEcoAsciiGlyph(spec.id, 0.5, 4, 0), spec.edgeGlyphs.diagDown);

    const dark = selectEcoAsciiGlyph(spec.id, 0.0, 0, 0.0);
    const bright = selectEcoAsciiGlyph(spec.id, 1.0, 0, 0.0);
    assert.equal(dark, spec.primaryTones[0], `${spec.id} low luma should map to first tone`);
    assert.equal(bright, spec.primaryTones[spec.primaryTones.length - 1], `${spec.id} high luma should map to brightest tone`);

    const repeat = selectEcoAsciiGlyph(spec.id, 0.62, 0, 0.3);
    assert.equal(repeat, selectEcoAsciiGlyph(spec.id, 0.62, 0, 0.3), `${spec.id} selector must be deterministic`);

    const nearIdx = spec.primaryTones.indexOf(selectEcoAsciiGlyph(spec.id, 1.0, 0, 0.0));
    const farIdx = spec.primaryTones.indexOf(selectEcoAsciiGlyph(spec.id, 1.0, 0, 1.0));
    assert.ok(farIdx <= nearIdx, `${spec.id} depth falloff must dampen highlight intensity`);
  }
  assert.equal(selectEcoAsciiGlyph('UNKNOWN_CLASS', 0.5, 0, 0), '·');
});

test('3. Cause-driven environmental animation produces distinct zero-GC motion including flutter & lateral spore drift', () => {
  const a = { dx: 0, dy: 0, dz: 0, rotX: 0, rotZ: 0, glow: 1, alpha: 1 };
  const b = { dx: 0, dy: 0, dz: 0, rotX: 0, rotZ: 0, glow: 1, alpha: 1 };
  const c = { dx: 0, dy: 0, dz: 0, rotX: 0, rotZ: 0, glow: 1, alpha: 1 };

  sampleEcoAnimation('wind_canopy_gust', 1.25, 0, 0, 0, 0.1, a);
  sampleEcoAnimation('wind_canopy_gust', 1.25, 4.5, 0, -2.0, 0.6, b);
  assert.notEqual(a.rotZ, b.rotZ, 'Same profile at different coordinates/seeds must not move identically');

  sampleEcoAnimation('bioluminescence_breath', 1.25, 0, 0, 0, 0.1, c);
  assert.equal(c.rotZ, 0, 'Bioluminescence must not copy-paste sway rotation');
  assert.ok(c.glow >= 0.63 && c.glow <= 1.01, 'Calm organic glow bounds');
  assert.ok(ECO_CAUSE_ANIMATION_PROFILES.bioluminescence_breath.freqHz <= 0.35, 'Bioluminescence must stay <= 0.35 Hz');

  sampleEcoAnimation('insect_flight_orbit', 0.4, 2, 1, 0, 0.25, a);
  assert.ok(a.alpha <= 0.56, 'Ambient cave moths must stay low-alpha so they never mimic projectiles');
  assert.notEqual(a.rotZ, 0, 'Moth orbit must supply wing-flutter roll/beat angle');

  sampleEcoAnimation('spore_release_drift', 1.1, -5, 0.3, 4.2, 0.2, b);
  assert.ok(b.dy > 0, 'Spores must ascend');
  assert.ok(Math.abs(b.dz) > 0, 'Spores must include lateral z-drift');
  assert.equal(Object.keys(ECO_CAUSE_ANIMATION_PROFILES).length, 8);
});

test('4. Every Concept-C ECO_E4_CANDIDATE_SITES entry passes deterministic habitat placement rules', () => {
  assert.ok(ECO_E4_CANDIDATE_SITES.length >= 6);
  const seenIds = new Set();
  for (const site of ECO_E4_CANDIDATE_SITES) {
    assert.ok(!seenIds.has(site.id), `Duplicate candidate site id: ${site.id}`);
    seenIds.add(site.id);
    const res = evaluatePlantPlacement(site.speciesId, site.env);
    assert.equal(res.ok, true, `Site ${site.id} (${site.speciesId}) failed habitat validator: ${res.reasons.join(', ')}`);
    assert.ok(Math.abs(site.x) >= 2.0, `Site ${site.id} must stay clear of central Diamond Portal doorway`);
  }
});

test('5. All 5 priority builders + spore drift expose animation handles, reuse cached materials, and dispose cleanly', () => {
  disposeEcoMatCache();
  const polyporeA = buildSeepShelfPolypore3D(1, 1);
  const polyporeB = buildSeepShelfPolypore3D(9, 1.1);
  assert.equal(polyporeA.children[0].material, polyporeB.children[0].material, 'Repeated static builders must reuse cached materials');

  const quartz = buildQuartzCapMushroomCluster3D(2, 1);
  const lantern = buildSporeLanternFungusCluster3D(3, 1);
  const blossom = buildMoonblossomTuft3D(4, 1);
  const moths = buildAmbientMothCluster3D(3, 5);
  const spores = buildSporeDriftCluster3D(4, 7);

  assert.ok(lantern.userData.ecoPulseMats.length >= 1);
  assert.ok(blossom.userData.ecoPulseMats.length >= 2);
  assert.equal(blossom.userData.ecoBaseEmissive.length, blossom.userData.ecoPulseMats.length);
  assert.equal(moths.userData.moths.length, 3);
  assert.ok(moths.userData.moths[0].userData.lWing && moths.userData.moths[0].userData.rWing);
  assert.ok(moths.userData.wingMat);
  assert.equal(spores.userData.spores.length, 4);
  assert.ok(spores.userData.sporeMat);

  const expected = [
    [polyporeA, 'fungi_seep_polypore', 'BONE', 8],
    [quartz, 'fungi_quartz_cap', 'BONE', 8],
    [lantern, 'fungi_spore_lantern', 'CRYSTAL', 12],
    [blossom, 'flora_moonblossom', 'CRYSTAL', 12],
    [moths, 'fauna_cave_moth', 'FEATHERS', 7],
  ];
  for (const [grp, speciesId, matFam, matId] of expected) {
    assert.equal(grp.userData.ecoSpeciesId, speciesId);
    assert.ok(grp.children.length >= 3, `${speciesId} must have multi-part silhouette`);
    let foundTag = false;
    grp.traverse((node) => {
      if (node.isMesh && node.material?.userData?.asciiMaterialFamily === matFam && node.material?.userData?.asciiMaterialId === matId) {
        foundTag = true;
      }
    });
    assert.equal(foundTag, true, `${speciesId} missing authoritative ${matFam}(${matId}) tag`);
  }

  disposeEcoMatCache();
  const polyporeC = buildSeepShelfPolypore3D(1, 1);
  assert.notEqual(polyporeA.children[0].material, polyporeC.children[0].material, 'disposeEcoMatCache must release cached materials');
});

test('6. Creator Forge AssetRegistry registers all 5 ECO-E4 candidate assets as draft with bakePitchDeg=38', () => {
  const reg = buildDefaultAssetRegistry();
  for (const spec of ECO_PRIORITY_ASSET_SPECS) {
    const entry = reg.resolveById(spec.id);
    assert.ok(entry, `Missing Forge AssetRegistry entry: ${spec.id}`);
    assert.equal(entry.approvalStatus, 'draft', 'ECO-E4 candidates must stay draft pending Creator sign-off');
    assert.equal(entry.metadata.bakePitchDeg, 38);
    assert.equal(entry.metadata.materialBankId, spec.materialBankId);
  }
});
