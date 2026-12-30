/**
 * KIZUNA — ECO-E3 Habitat, Cavern & Ecological World History Verification Suite
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import {
  FAUNA_STATE,
  PLANT_PLACEMENT_RULES,
  AMBIENT_FAUNA_RULES,
  CITADEL_CAVERN_ZONES,
  ECOLOGICAL_WORLD_HISTORY_LAYERS,
  evaluatePlantPlacement,
  stepAmbientFaunaState,
} from '../src/shared/ecosystem_placement_rules.mjs';

test('1. All 18 flora & fungi rules include required causal fields (origin, substrate, water/energy, dispersal, whyHere)', () => {
  const entries = Object.values(PLANT_PLACEMENT_RULES);
  assert.equal(entries.length, 18, 'Expected 12 flora + 6 fungi placement rules');
  for (const r of entries) {
    assert.ok(r.origin && r.substrate && r.waterEnergySource && r.dispersal && r.whyHere, `${r.id} missing causal fields`);
    assert.ok(r.substrateBanks.every((b) => b >= 0 && b <= 14), `${r.id} invalid GPU material bank`);
    if (r.photosynthetic) {
      assert.ok(r.light[0] >= 0.08, `${r.id} is photosynthetic so min light must be >= 0.08`);
    }
  }
});

test('2. Dark caverns strictly reject ordinary photosynthetic flora and allow decomposers only where justified', () => {
  const darkSite = {
    biomeId: 'obsidian_courtyard',
    substrateBank: 0,
    moisture: 0.80,
    light: 0.02,
    tempC: 12,
    elevationM: -4,
    slopeDeg: 10,
    disturbance: 0.1,
    magicalCondition: 'none',
    combatFloor: false,
    clearancePx: 200,
    hsvSat: 0.25,
  };
  for (const id of ['flora_sakura', 'flora_oculus_ivy', 'flora_cavern_fern', 'flora_velvet_moss', 'flora_moonblossom']) {
    const res = evaluatePlantPlacement(id, darkSite);
    assert.equal(res.ok, false, `${id} must be rejected in dark cavern (light=0.02)`);
    assert.ok(res.reasons.includes('DARK_CAVERN_PHOTOSYNTHESIS_FORBIDDEN'), `${id} expected DARK_CAVERN_PHOTOSYNTHESIS_FORBIDDEN, got ${res.reasons}`);
  }
  const fungus = evaluatePlantPlacement('fungi_quartz_cap', darkSite);
  assert.equal(fungus.ok, true, `fungi_quartz_cap should survive in dark damp rubble: ${fungus.reasons}`);
});

test('3. Sunken Foundry thermal cutoff and combat floor clearance/HSV caps are strictly enforced', () => {
  const hotSlag = {
    biomeId: 'sunken_foundry', substrateBank: 1, moisture: 0.65, light: 0.25,
    tempC: 85, elevationM: -32, slopeDeg: 5, disturbance: 0.2, magicalCondition: 'none',
    combatFloor: true, clearancePx: 140, hsvSat: 0.20,
  };
  assert.equal(evaluatePlantPlacement('flora_foundry_crust_lichen', hotSlag).ok, false);
  assert.ok(evaluatePlantPlacement('flora_foundry_crust_lichen', hotSlag).reasons.includes('TEMP_OUT_OF_RANGE'));

  const coolDrainGood = { ...hotSlag, tempC: 34 };
  assert.equal(evaluatePlantPlacement('flora_foundry_crust_lichen', coolDrainGood).ok, true);

  const laneClutter = { ...coolDrainGood, clearancePx: 40, hsvSat: 0.55 };
  const bad = evaluatePlantPlacement('flora_foundry_crust_lichen', laneClutter);
  assert.equal(bad.ok, false);
  assert.ok(bad.reasons.includes('COMBAT_LANE_CLEARANCE_VIOLATION'));
  assert.ok(bad.reasons.includes('COMBAT_FLOOR_SATURATION_EXCEEDED'));
});

test('4. Ambient fauna uses lightweight numeric states (zero heap churn) across all 7 species', () => {
  const ids = Object.keys(AMBIENT_FAUNA_RULES);
  assert.equal(ids.length, 7);
  for (const id of ids) {
    const rule = AMBIENT_FAUNA_RULES[id];
    assert.ok(rule.simTier.startsWith('LIGHTWEIGHT_'), `${id} must stay lightweight`);
    assert.ok(rule.allowedStates.length >= 2);
  }
  assert.equal(stepAmbientFaunaState('fauna_cave_moth', FAUNA_STATE.FORAGING, 1.0, true, 0.2, 0.5), FAUNA_STATE.FLEEING);
  assert.equal(stepAmbientFaunaState('fauna_cave_moth', FAUNA_STATE.FLEEING, 5.0, false, 0.2, 0.5), FAUNA_STATE.RESTING);
  assert.equal(stepAmbientFaunaState('fauna_reed_frog', FAUNA_STATE.RESTING, 6.0, true, 0.2, 0.8), FAUNA_STATE.HUNTING);
  assert.equal(stepAmbientFaunaState('fauna_oculus_swift', FAUNA_STATE.RESTING, 10.0, false, 0.85, 0.1), FAUNA_STATE.NESTING);
});

test('5. Citadel cavern zone map (10 zones) & world history layers (5 layers) obey ecological constraints', () => {
  assert.equal(CITADEL_CAVERN_ZONES.length, 10);
  const darkVault = CITADEL_CAVERN_ZONES.find((z) => z.id === 'deep_dark_vault_shadows');
  assert.ok(darkVault && darkVault.light < 0.05);
  assert.equal(darkVault.allowedCategories.every((c) => c.startsWith('fungi_')), true);
  assert.ok(darkVault.forbiddenCategories.includes('flora_moonblossom'));

  const pool = CITADEL_CAVERN_ZONES.find((z) => z.id === 'mirror_pool_basin');
  assert.ok(pool.forbiddenCategories.includes('flora_reeds_and_lilies'), 'Concept-C mirror pool forbids lilypads');

  assert.equal(ECOLOGICAL_WORLD_HISTORY_LAYERS.length, 5);
  for (const layer of ECOLOGICAL_WORLD_HISTORY_LAYERS) {
    assert.ok(layer.justifyCondition && layer.visualExpression && layer.targetZones.length > 0);
  }
});
