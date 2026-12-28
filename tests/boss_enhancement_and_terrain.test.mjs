import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  BOSS_ENHANCEMENT_SCHEMA_VERSION,
  ENHANCEMENT_CLASSIFICATIONS,
  PROTECTED_SOURCE_SHA256,
  BOSS_ENHANCEMENT_PROFILES,
  verifyEnhancementSourceHash,
  resolveBossEnhancement,
} from '../src/game/boss_enhancement_layer.mjs';
import {
  TERRAIN_SCHEMA_VERSION,
  TERRAIN_MATERIALS,
  SECRET_ARENA_LAYOUTS,
  buildArenaLayoutForWave,
  validateArenaAgainstBossEnvelope,
} from '../src/game/terrain_arena_system.mjs';
import {
  getWaveContextSummary,
  checkAllStandardWavesDodgeClearance,
} from '../src/game/boss_wave_helpers.mjs';
import { BOUNDARY_VALIDATORS } from '../src/shared/boundary_schemas.mjs';
import {
  CALIBRATION_OVERLAY_VERSION,
  buildAnimationInsightsFrameTrace,
} from '../src/forge/sandbox_calibration_overlay.mjs';

test('verifyEnhancementSourceHash passes all 6 locked benchmark SHA-256 hashes and fails closed on mismatch', () => {
  const lockedIds = Object.keys(PROTECTED_SOURCE_SHA256);
  assert.equal(lockedIds.length, 6);
  for (const bossId of lockedIds) {
    const okRes = verifyEnhancementSourceHash(bossId, PROTECTED_SOURCE_SHA256[bossId]);
    assert.equal(okRes.ok, true, `${bossId} should pass with exact SHA-256`);
    assert.equal(okRes.status, 'HASH_VERIFIED');

    const badRes = verifyEnhancementSourceHash(bossId, '0000000000000000000000000000000000000000000000000000000000000000');
    assert.equal(badRes.ok, false, `${bossId} must fail closed on wrong SHA-256`);
    assert.equal(badRes.status, 'SOURCE_HASH_MISMATCH');

    const missingRes = verifyEnhancementSourceHash(bossId, null);
    assert.equal(missingRes.ok, false, `${bossId} must fail closed on null SHA-256`);
  }

  const unlockedRes = verifyEnhancementSourceHash('wobble', null);
  assert.equal(unlockedRes.ok, true);
  assert.equal(unlockedRes.status, 'UNLOCKED_CALIBRATION_PROFILE');
});

test('BOUNDARY_VALIDATORS.bossEnhancement validates valid records and rejects invalid schema/hash/classification', () => {
  assert.equal(typeof BOUNDARY_VALIDATORS.bossEnhancement, 'function');
  const validRec = {
    schemaVersion: BOSS_ENHANCEMENT_SCHEMA_VERSION,
    bossId: 'ronin',
    attackId: 'A01',
    classification: ENHANCEMENT_CLASSIFICATIONS.ENHANCED_PASS,
    expectedSourceSha256: PROTECTED_SOURCE_SHA256.ronin,
    useExactTelegraphProjection: true,
    useSemanticBodyTargeting: true,
    hitstopVisualFrames: 3,
  };
  const validCheck = BOUNDARY_VALIDATORS.bossEnhancement(validRec);
  assert.equal(validCheck.ok, true, `expected valid record, got: ${JSON.stringify(validCheck.errors)}`);

  const badVersion = BOUNDARY_VALIDATORS.bossEnhancement({ ...validRec, schemaVersion: '0.0.1-broken' });
  assert.equal(badVersion.ok, false);

  const badSha = BOUNDARY_VALIDATORS.bossEnhancement({ ...validRec, expectedSourceSha256: 'not-a-sha' });
  assert.equal(badSha.ok, false);

  const badClass = BOUNDARY_VALIDATORS.bossEnhancement({ ...validRec, classification: 'MAGIC_UNAPPROVED' });
  assert.equal(badClass.ok, false);

  const badProfile = BOUNDARY_VALIDATORS.bossEnhancement({
    ...validRec,
    bossId: 'wobble',
    expectedSourceSha256: null,
    hitstopVisualFrames: -5,
  });
  assert.equal(badProfile.ok, false);
});

test('resolveBossEnhancement returns non-destructive calibrated metadata for benchmark bosses', () => {
  const cases = [
    ['ronin', 'A01', 'Sword', 'robe_hem', 'TORSO'],
    ['wobble', 'A01', 'Hammer', 'cloth_cape', 'GROUND_TO_TORSO'],
    ['honeybear', 'A01', 'Hammer', 'fur_mane', 'TORSO'],
    ['brinebeard', 'A01', 'Shield', 'chain_link', 'TORSO'],
    ['frost', 'A02', 'Staff', 'robe_hem', 'TORSO'],
    ['lina_reverse', 'A06', 'Staff', 'wing_membrane', 'GROUND_AOE'],
  ];
  for (const [bossId, attackId, expectedWeapon, expectedSpring, expectedBand] of cases) {
    const enh = resolveBossEnhancement(bossId, attackId);
    assert.equal(enh.schemaVersion, BOSS_ENHANCEMENT_SCHEMA_VERSION);
    assert.equal(enh.hasProfile, true, `${bossId} should have a profile`);
    assert.equal(enh.weaponClass, expectedWeapon, `${bossId}.${attackId} weapon mismatch`);
    assert.equal(enh.secondarySpringProfile, expectedSpring, `${bossId}.${attackId} spring mismatch`);
    assert.equal(enh.semanticTargetBand, expectedBand, `${bossId}.${attackId} target band mismatch`);
    assert.equal(enh.useExactTelegraphProjection, true);
    assert.ok(BOSS_ENHANCEMENT_PROFILES[bossId], `${bossId} profile missing`);
  }
});

test('TERRAIN_MATERIALS covers all 5 Citadel biomes and keeps Storm Sovereign arena HELD (maxPerRun === 0)', () => {
  const requiredBiomes = [
    'obsidian_courtyard',
    'amber_catacombs',
    'sunken_foundry',
    'briar_abyss',
    'astral_sanctum',
  ];
  for (const biomeId of requiredBiomes) {
    const mat = TERRAIN_MATERIALS[biomeId];
    assert.ok(mat, `missing terrain material for ${biomeId}`);
    assert.ok(mat.wallTopGlyph && mat.wallSideGlyph && mat.cornerGlyph && mat.pillarGlyph);
    assert.ok(mat.floorRuneGlyphs.length >= 4);
  }
  assert.equal(TERRAIN_SCHEMA_VERSION, '1.1.0-kizuna-painterly-terrain');
  assert.ok(SECRET_ARENA_LAYOUTS.hollow_tristram);
  assert.ok(SECRET_ARENA_LAYOUTS.pork_hearth);
  assert.equal(SECRET_ARENA_LAYOUTS.stormpeak_tbd.maxPerRun, 0, 'Storm Sovereign secret arena must remain HELD');
  assert.equal(SECRET_ARENA_LAYOUTS.stormpeak_tbd.trigger, 'CREATOR_GATE_HOLD');
});

test('All 31 standard waves pass dodge-clearance validation and wave helpers summarize cleanly', () => {
  const clearance = checkAllStandardWavesDodgeClearance(220);
  assert.equal(clearance.ok, true);
  assert.equal(clearance.checkedWaves, 31);
  assert.equal(clearance.failedWaves.length, 0);
  assert.ok(clearance.minRemainingMarginPx >= 180, `expected >=180px margin, got ${clearance.minRemainingMarginPx}`);

  const single = validateArenaAgainstBossEnvelope(1, 220);
  assert.equal(single.ok, true);
  const layout = buildArenaLayoutForWave(1);
  assert.equal(layout.pillars.length, 4);
  assert.ok(layout.pillars.every((p) => p.decorativeOnly === true));

  const summary = getWaveContextSummary(1, 'ronin', 'A01');
  assert.equal(summary.wave, 1);
  assert.equal(summary.enhancementSchemaVersion, BOSS_ENHANCEMENT_SCHEMA_VERSION);
  assert.equal(summary.enhancement.bossId, 'ronin');
  assert.equal(summary.excelTbdHeld, false);

  const stormSummary = getWaveContextSummary(30, 'storm', 'A01');
  assert.equal(stormSummary.excelTbdHeld, true);
});

test('sandbox_calibration_overlay shares boss_enhancement_layer.mjs and preserves CALIBRATION_OVERLAY_VERSION', () => {
  assert.equal(CALIBRATION_OVERLAY_VERSION, '1.0.0-cmp22');
  const overlaySrc = fs.readFileSync(path.resolve('src/forge/sandbox_calibration_overlay.mjs'), 'utf8');
  assert.ok(overlaySrc.includes("from '../game/boss_enhancement_layer.mjs'"));
  const trace = buildAnimationInsightsFrameTrace({ bossId: 'ronin', attackId: 'A01', frameIdx: 7 });
  assert.equal(trace.enhancementSchemaVersion, BOSS_ENHANCEMENT_SCHEMA_VERSION);
  assert.equal(trace.enhancement.bossId, 'ronin');
  assert.equal(trace.enhancement.attackId, 'A01');
});
