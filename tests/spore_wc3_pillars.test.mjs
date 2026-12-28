import test from 'node:test';
import assert from 'node:assert/strict';

import { BAKE_PITCH_DEG, HEIGHT_SCALE } from '../src/shared/projection_38deg.mjs';
import {
  PART_ROLES,
  DEFAULT_PROCEDURAL_GAIT_CONFIG,
  normalizeProceduralGaitConfig,
  solveTwoBoneIK,
  createProceduralRigState,
  stepProceduralCreatureGait,
} from '../src/shared/procedural_locomotion.mjs';
import {
  DEFAULT_FORGE_RECIPES,
  normalizeModularRecipe,
  buildCharacterRigFromRecipe,
  applyForgePose,
  bakeRecipeToCanvas2DPack,
  disposeRigResources,
} from '../src/shared/kizuna_modular_part_kit.mjs';
import {
  KMAP_FORMAT_VERSION,
  KMAP_TRIGGER_EVENTS,
  KMAP_TRIGGER_CONDITIONS,
  KMAP_TRIGGER_ACTIONS,
  createDefaultKmap,
  normalizeKmap,
  validateKmap,
  pointInKmapRegion,
} from '../src/shared/kmap_schema.mjs';
import {
  createTriggerRuntimeState,
  stepKmapTriggers,
} from '../src/game/trigger_engine.mjs';
import {
  createCombatState,
  applyKmapToCombatState,
  stepCombatFrame,
} from '../src/game/combat_engine.mjs';
import {
  createKwadModBundle,
  validateKwadModBundle,
} from '../src/shared/kwad_bundler.mjs';

test('Pillar 1: solveTwoBoneIK produces finite, reach-clamped solutions with 0 NaNs across edge targets', () => {
  const cases = [
    { hip: [0, 0.9, 0], target: [0, 0.1, 0.15], u: 0.45, l: 0.45, expectClamped: false },
    { hip: [0, 0.9, 0], target: [0, -4.0, 2.5], u: 0.45, l: 0.45, expectClamped: true }, // hyperextended
    { hip: [0, 0.9, 0], target: [0, 0.9, 0], u: 0.45, l: 0.45, expectClamped: true }, // zero-length collapse
    { hip: [-0.2, 0.8, 0.1], target: [-0.2, 0.79, 0.1], u: 0.5, l: 0.3, expectClamped: true }, // inside minReach
  ];

  const out = {
    knee: { x: 0, y: 0, z: 0 },
    foot: { x: 0, y: 0, z: 0 },
    upperAngle: 0,
    lowerAngle: 0,
    bendAngle: 0,
    clamped: false,
    reach: 0,
  };

  for (const c of cases) {
    const res = solveTwoBoneIK(c.hip, c.target, c.u, c.l, [0, 0.1, 1], out);
    assert.equal(res, out, 'reusable out buffer should be returned for zero-alloc loops');
    assert.equal(res.clamped, c.expectClamped);
    for (const val of [
      res.knee.x, res.knee.y, res.knee.z,
      res.foot.x, res.foot.y, res.foot.z,
      res.upperAngle, res.lowerAngle, res.bendAngle, res.reach,
    ]) {
      assert.ok(Number.isFinite(val), `Expected finite IK output, got ${val}`);
    }
    assert.ok(res.reach <= c.u + c.l, 'IK reach must not exceed upperLen + lowerLen');
    assert.ok(res.reach >= Math.abs(c.u - c.l), 'IK reach must stay >= |upperLen - lowerLen|');
  }
});

test('Pillar 1: stepProceduralCreatureGait cleanly drives 2-leg, 4-leg, and 6-leg rigs + wing/tail/weapon secondary motion', () => {
  assert.ok(PART_ROLES.includes('leg') && PART_ROLES.includes('wing') && PART_ROLES.includes('tail'));

  const makeMultiLegParts = (legPairs) => {
    const parts = [];
    for (let p = 0; p < legPairs; p++) {
      const z = 0.36 - p * 0.28;
      parts.push({ id: `leg_L${p}`, role: 'leg', hipPos: [-0.28, 0.82, z], homePos: [-0.28, 0, z], upperLen: 0.44, lowerLen: 0.44 });
      parts.push({ id: `leg_R${p}`, role: 'leg', hipPos: [0.28, 0.82, z], homePos: [0.28, 0, z], upperLen: 0.44, lowerLen: 0.44 });
    }
    parts.push(
      { id: 'wing_L', role: 'wing', hipPos: [-0.24, 1.35, -0.1], chainIndex: 0 },
      { id: 'wing_R', role: 'wing', hipPos: [0.24, 1.35, -0.1], chainIndex: 0 },
      { id: 'tail_0', role: 'tail', hipPos: [0, 0.9, -0.4], chainIndex: 0 },
      { id: 'tail_1', role: 'tail', hipPos: [0, 0.85, -0.68], chainIndex: 1 },
      { id: 'crest_0', role: 'crest', hipPos: [0, 1.65, -0.1], chainIndex: 0 },
      { id: 'weapon_R', role: 'weapon', hipPos: [0.34, 1.05, 0.12], chainIndex: 0 },
      { id: 'head', role: 'head', hipPos: [0, 1.55, 0.05], chainIndex: 0 },
    );
    return parts;
  };

  for (const [pairs, expectedKind] of [[1, 'biped'], [2, 'quadruped'], [3, 'multi_legged']]) {
    const cfg = normalizeProceduralGaitConfig({ enabled: true, strideScale: 1.25, flapHz: 3.0, tailDamping: 0.65 });
    const rigState = createProceduralRigState(makeMultiLegParts(pairs), cfg);
    assert.equal(rigState.gaitKind, expectedKind);
    assert.equal(rigState.legIndices.length, pairs * 2);

    let maxLift = 0;
    let sawAlternatingPlant = false;
    let sawWingMotion = false;
    let sawTailMotion = false;

    for (let step = 0; step < 120; step++) {
      const t = step / 60;
      stepProceduralCreatureGait(rigState, 1 / 60, 1.1, t);
      assert.ok(Number.isFinite(rigState.bodyBobY) && Number.isFinite(rigState.bodyRollZ));

      let plantedCnt = 0;
      let swungCnt = 0;
      for (const part of rigState.parts) {
        assert.ok(Number.isFinite(part.rotX) && Number.isFinite(part.rotY) && Number.isFinite(part.rotZ));
        assert.ok(Math.abs(part.rotX) <= part.angleLimit + 1e-6, `rotX exceeded angleLimit for ${part.id}`);
        assert.ok(Math.abs(part.rotY) <= part.angleLimit + 1e-6, `rotY exceeded angleLimit for ${part.id}`);
        assert.ok(Math.abs(part.rotZ) <= part.angleLimit + 1e-6, `rotZ exceeded angleLimit for ${part.id}`);
        if (part.role === 'leg') {
          if (part.planted) plantedCnt++;
          else swungCnt++;
          if (part.stepLiftZ > maxLift) maxLift = part.stepLiftZ;
        } else if (part.role === 'wing' && Math.abs(part.rotZ) > 0.1) {
          sawWingMotion = true;
        } else if (part.role === 'tail' && Math.abs(part.rotY) > 0.05) {
          sawTailMotion = true;
        }
      }
      if (plantedCnt > 0 && swungCnt > 0) sawAlternatingPlant = true;
    }

    assert.ok(maxLift > 0.05 && maxLift <= cfg.stepHeight * HEIGHT_SCALE * 1.35, `Expected HEIGHT_SCALE-scaled leg lift, got ${maxLift}`);
    assert.ok(sawAlternatingPlant, `Expected alternating stance/swing gait for ${expectedKind}`);
    assert.ok(sawWingMotion, `Expected wing flap motion for ${expectedKind}`);
    assert.ok(sawTailMotion, `Expected damped-spring tail motion for ${expectedKind}`);
  }
});

test('Pillar 1: modular recipe persists partRoleTags + proceduralGaitConfig and bakes valid 38° pack', () => {
  const base = DEFAULT_FORGE_RECIPES[0];
  const recipe = normalizeModularRecipe({
    ...base,
    id: 'spore_gait_test_boss',
    partRoleTags: { cape: 'tail', wings: 'wing', weaponR: 'weapon' },
    proceduralGaitConfig: { enabled: true, strideScale: 1.35, flapHz: 3.2, tailDamping: 0.6 },
    customBgmMotif: { enabled: true, waveform: 'square', bpm: 136, steps: [220, 261.63, 329.63, 440] },
  });

  assert.equal(recipe.proceduralGaitConfig.enabled, true);
  assert.equal(recipe.proceduralGaitConfig.strideScale, 1.35);
  assert.equal(recipe.partRoleTags.cape, 'tail');
  assert.equal(recipe.customBgmMotif.enabled, true);

  const rig = buildCharacterRigFromRecipe(recipe);
  applyForgePose(rig, 'walk', 0.35);
  assert.ok(rig._proceduralGaitState, 'applyForgePose should execute Spore procedural gait when enabled');
  disposeRigResources(rig);

  const pack = bakeRecipeToCanvas2DPack(recipe);
  assert.equal(pack.bakePitchDeg, BAKE_PITCH_DEG);
  assert.ok(pack.directions && Object.keys(pack.directions).length === 8);
  assert.ok(pack.pose_directions?.idle?.S && pack.pose_directions?.active?.S);
  assert.ok(pack.direction_sockets?.S?.GROUND_ANCHOR);
  assert.ok(Array.isArray(pack.direction_sockets?.S?.WEAPON_TIP_R?.muzzleOffset));
  assert.ok(Array.isArray(pack.direction_sockets?.S?.WEAPON_TIP_R?.floorOffset));
});

test('Pillar 2: .kmap.json schema validation + WC3 ECA trigger engine (MAP_INIT, BOSS_HP_BELOW, UNIT_ENTERS_REGION, oneShot, hazards)', () => {
  assert.equal(KMAP_FORMAT_VERSION, 'KIZUNA_KMAP_V1');
  assert.ok(KMAP_TRIGGER_EVENTS.includes('BOSS_HP_BELOW'));
  assert.ok(KMAP_TRIGGER_CONDITIONS.includes('TRIGGER_RUN_COUNT_LT'));
  assert.ok(KMAP_TRIGGER_ACTIONS.includes('TOGGLE_HAZARD_REGION'));

  const def = createDefaultKmap();
  assert.equal(validateKmap(def).ok, true);
  assert.equal(validateKmap({ ...def, arenaH: 900 }).ok, false, 'arenaH < 1320 must fail validation');

  const kmap = normalizeKmap({
    id: 'eca_test_arena',
    name: 'ECA Test Sanctum',
    arenaW: 2048,
    arenaH: 1536,
    regions: [
      { id: 'reg_trap', name: 'Trap Circle', shape: 'circle', x: 900, y: 800, radius: 140, hazardActive: false, hazardDps: 24 },
      { id: 'reg_gate', name: 'North Gate', shape: 'rect', x: 1024, y: 300, halfW: 160, halfH: 70, hazardActive: false },
    ],
    spawns: [
      { id: 'sp_p', kind: 'player', entityId: 'sev', x: 500, y: 800 },
      { id: 'sp_b', kind: 'boss', entityId: 'moonhowl', x: 1024, y: 460 },
    ],
    triggers: [
      {
        id: 't_init',
        name: 'Map Init Banner',
        enabled: true,
        oneShot: true,
        event: { type: 'MAP_INIT', params: {} },
        conditions: [],
        actions: [{ type: 'SHOW_BANNER_TEXT', params: { text: 'SANCTUM INITIALIZED', durationSec: 2 } }],
      },
      {
        id: 't_hp50',
        name: 'Boss 50% Phase 2',
        enabled: true,
        oneShot: true,
        event: { type: 'BOSS_HP_BELOW', params: { percent: 50 } },
        conditions: [{ type: 'TRIGGER_RUN_COUNT_LT', params: { maxRuns: 1 } }],
        actions: [
          { type: 'SET_BOSS_PHASE', params: { phase: 2 } },
          { type: 'FORCE_BOSS_ATTACK', params: { attackSlot: 'A07' } },
          { type: 'SPAWN_UNIT_AT_REGION', params: { regionId: 'reg_gate', unitId: 'mob_acolyte', count: 2 } },
        ],
      },
      {
        id: 't_enter_trap',
        name: 'Trap Region Entry',
        enabled: true,
        oneShot: true,
        event: { type: 'UNIT_ENTERS_REGION', params: { regionId: 'reg_trap' } },
        conditions: [{ type: 'REGION_CONTAINS_PLAYER', params: { regionId: 'reg_trap' } }],
        actions: [
          { type: 'TOGGLE_HAZARD_REGION', params: { regionId: 'reg_trap', active: true, dps: 30 } },
          { type: 'SHOW_BANNER_TEXT', params: { text: 'TRAP ARMED!', durationSec: 2 } },
          { type: 'PLAY_SFX_PATCH', params: { patchId: 'sfx_impact_slam' } },
        ],
      },
    ],
  });

  assert.equal(pointInKmapRegion(900, 800, kmap.regions[0]), true);
  assert.equal(pointInKmapRegion(500, 800, kmap.regions[0]), false);

  const state = createCombatState({ arenaW: 2048, arenaH: 1536 });
  const forcedSlots = [];
  applyKmapToCombatState(state, kmap, {
    triggerHooks: {
      onForceBossAttack: (_st, _boss, slot) => forcedSlots.push(slot),
    },
  });

  // Add a mock boss at 100% HP
  const boss = { id: 99, bossId: 'test_boss', isBoss: true, x: 1024, y: 460, hp: 1000, maxHp: 1000, dead: false, phase2: false };
  state.enemies.push(boss);

  // Frame 1: MAP_INIT fires once; BOSS_HP_BELOW does NOT fire
  stepKmapTriggers(state, state.triggerRuntime, 1 / 60, state.triggerHooks);
  assert.equal(state.bannerText, 'SANCTUM INITIALIZED');
  assert.equal(state.triggerRuntime.runCounts[0], 1);
  assert.equal(state.triggerRuntime.runCounts[1], 0);
  assert.equal(boss.phase2, false);

  // Frame 2: MAP_INIT does not re-fire
  stepKmapTriggers(state, state.triggerRuntime, 1 / 60, state.triggerHooks);
  assert.equal(state.triggerRuntime.runCounts[0], 1);

  // Drop boss to 45% HP -> BOSS_HP_BELOW fires once (phase2 + A07 + 2 mobs)
  boss.hp = 450;
  stepKmapTriggers(state, state.triggerRuntime, 1 / 60, state.triggerHooks);
  assert.equal(state.triggerRuntime.runCounts[1], 1);
  assert.equal(boss.phase2, true);
  assert.deepEqual(forcedSlots, ['A07']);
  assert.equal(state.enemies.filter((e) => e.isMob).length, 2);

  // Heal boss above 50% then drop again -> oneShot prevents second firing
  boss.hp = 600;
  stepKmapTriggers(state, state.triggerRuntime, 1 / 60, state.triggerHooks);
  boss.hp = 300;
  stepKmapTriggers(state, state.triggerRuntime, 1 / 60, state.triggerHooks);
  assert.equal(state.triggerRuntime.runCounts[1], 1, 'oneShot BOSS_HP_BELOW must not fire twice');

  // Move player inside trap region -> UNIT_ENTERS_REGION arms hazard + sets banner + queues SFX
  const hpBefore = state.player.hp;
  state.player.x = 900;
  state.player.y = 800;
  state.player.invulnFrames = 0;
  stepKmapTriggers(state, state.triggerRuntime, 1 / 60, state.triggerHooks);
  assert.equal(state.triggerRuntime.runCounts[2], 1);
  assert.equal(state.bannerText, 'TRAP ARMED!');
  assert.equal(state.triggerRuntime.hazardActive[0], 1);
  assert.ok(state.events.some((e) => e.type === 'sfx_impact_slam' && e.fromTrigger));

  // Step 40 frames inside hazard region -> player takes floor hazard damage
  for (let f = 0; f < 40; f++) {
    stepCombatFrame(state, null, { skipSpawn: true });
  }
  assert.ok(state.player.hp < hpBefore, 'Active hazard region must damage player standing inside');
});

test('Pillar 2: .kwad.json cleanly bundles and SHA-256 validates .kmap.json alongside characters', async () => {
  const kmap = createDefaultKmap({ id: 'kwad_embedded_arena', name: 'KWAD Arena' });
  const recipe = normalizeModularRecipe({ ...DEFAULT_FORGE_RECIPES[0], id: 'kwad_boss' });
  const kwad = await createKwadModBundle({
    id: 'spore_wc3_test_mod',
    name: 'Spore + WC3 Test Mod',
    author: 'Tester',
    characters: [{ id: 'kwad_boss', entityClass: 'BOSS', recipe, kpack: { bakePitchDeg: 38, frames: {} } }],
    maps: [kmap],
  });

  assert.ok(kwad.integrity.assetHashes['map:kwad_embedded_arena'], 'KWAD must hash bundled .kmap.json');
  const okCheck = await validateKwadModBundle(kwad);
  assert.equal(okCheck.ok, true, `Expected valid KWAD, got errors: ${okCheck.errors.join(', ')}`);

  // Tamper with map trigger text -> SHA-256 integrity must reject
  const tampered = structuredClone(kwad);
  tampered.assets.maps[0].name = 'Tampered Map';
  const badCheck = await validateKwadModBundle(tampered);
  assert.equal(badCheck.ok, false, 'Tampered .kmap.json inside .kwad.json must fail SHA-256 validation');
});
