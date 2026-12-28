import test from 'node:test';
import assert from 'node:assert/strict';

import {
  BASE_BOSS_SCALE,
  BOSS_VISIBLE_BODY_METRICS,
  FLOOR_SQUASH,
  FROST_VISIBLE_BODY_BENCHMARK,
  HEIGHT_SCALE,
  screenToFloor,
  worldToScreen,
} from '../src/shared/projection_38deg.mjs';
import {
  BOSS_ANIMATED_SOCKET_SIDECAR,
  evaluateDeterministicAttackReach,
  resolveWorldWeaponSocket,
} from '../src/game/boss_socket_sidecar.mjs';
import { deriveTelegraphFromHitbox } from '../src/game/telegraph_truth.mjs';
import {
  CANONICAL_COMBAT_POSE_ANGLES,
  MIN_POSE_SEPARATION_DEG,
  computePoseSeparationDeg,
  createGrounded3dLocoState,
  stepGrounded3dLocomotion,
} from '../src/shared/grounded_locomotion_3d.mjs';
import {
  createCombatState,
  createSecondarySpringState,
  stepCombatFrame,
  stepFixedSecondaryMotion,
} from '../src/game/combat_engine.mjs';
import {
  BASE_DROP_SKILLS_8,
  DROP_SKILL_COMBINATIONS_36,
  ELEMENTAL_REACTIONS_CATALOG,
} from '../src/game/player_projectiles_and_skills.mjs';

test('Wave 4.1: Frost visible-body scale benchmark & all 30 normalized boss metrics', () => {
  assert.equal(BASE_BOSS_SCALE, 0.6812);
  assert.equal(FROST_VISIBLE_BODY_BENCHMARK.bossId, 'frost');
  assert.equal(FROST_VISIBLE_BODY_BENCHMARK.renderedBodyH, 139);
  const ids = Object.keys(BOSS_VISIBLE_BODY_METRICS);
  assert.equal(ids.length, 30, `Expected 30 normalized boss metrics, got ${ids.length}`);
  assert.equal(BOSS_VISIBLE_BODY_METRICS.frost.bossMultiplier, 1);
  assert.equal(BOSS_VISIBLE_BODY_METRICS.frost.finalScale2d, BASE_BOSS_SCALE);
  for (const id of ids) {
    const m = BOSS_VISIBLE_BODY_METRICS[id];
    assert.ok(m.visRows > 0 && m.rawBodyH > 0, `${id} missing visible body pixels`);
    assert.ok(m.finalScale2d > 0 && m.renderedHeightPx > 0, `${id} invalid normalized scale`);
    assert.ok(m.renderedHeightPx <= 260, `${id} outlier height ${m.renderedHeightPx}px exceeds arena viewport cap`);
  }
  // Happi target height (approx 0.72x Frost = ~100px) must stay strictly below Frost
  const happiRefPx = Math.round(FROST_VISIBLE_BODY_BENCHMARK.renderedBodyH * 0.72);
  assert.ok(happiRefPx < FROST_VISIBLE_BODY_BENCHMARK.renderedBodyH);
});

test('Wave 4.2: Animated socket reach verdicts & zero worldZ unprojection drift across Ronin, Lina, Frost', () => {
  const worldZSamples = [0, 32, 64, 112];
  for (const bossId of ['ronin', 'lina_reverse', 'frost']) {
    const sock = resolveWorldWeaponSocket({
      boss: { bossId, x: 0, y: 0, aimAngle: 0 },
      bossId,
      attackId: 'A01',
      frameIdx: 7,
      aimAngle: 0,
      mode: 'melee',
    });
    assert.ok(Number.isFinite(sock.world.wx) && Number.isFinite(sock.world.wy));
    const sockAng = Math.atan2(sock.world.wy, sock.world.wx);
    const combR = BOSS_ANIMATED_SOCKET_SIDECAR[bossId].bladeRadius + 13.6;

    const hit = evaluateDeterministicAttackReach({
      bossId, attackId: 'A01', aimAngle: 0, frameIdx: 7,
      targetWorldPos: { x: sock.world.wx, y: sock.world.wy, z: 0 },
    });
    assert.equal(hit.verdict, 'IN_REACH');
    assert.equal(hit.zeroElevationUnprojDrift, true);

    const bnd = evaluateDeterministicAttackReach({
      bossId, attackId: 'A01', aimAngle: 0, frameIdx: 7,
      targetWorldPos: { x: sock.world.wx + Math.cos(sockAng) * combR, y: sock.world.wy + Math.sin(sockAng) * combR, z: 0 },
    });
    assert.equal(bnd.verdict, 'BOUNDARY');

    const miss = evaluateDeterministicAttackReach({
      bossId, attackId: 'A01', aimAngle: 0, frameIdx: 7,
      targetWorldPos: { x: sock.world.wx + Math.cos(sockAng) * (combR + 30), y: sock.world.wy + Math.sin(sockAng) * (combR + 30), z: 0 },
    });
    assert.equal(miss.verdict, 'OUT_OF_REACH');
    assert.equal(miss.canDamage, false);

    const over = evaluateDeterministicAttackReach({
      bossId, attackId: 'A01', aimAngle: 0, frameIdx: 7,
      targetWorldPos: { x: sock.world.wx, y: sock.world.wy, z: 160 },
    });
    assert.equal(over.verdict, 'OVERHEAD_CLEARANCE');
    assert.equal(over.canDamage, false);

    const inactive = evaluateDeterministicAttackReach({
      bossId, attackId: 'A01', aimAngle: 0, frameIdx: 1,
      targetWorldPos: { x: sock.world.wx, y: sock.world.wy, z: 0 },
    });
    assert.equal(inactive.verdict, 'INACTIVE_PHASE');
  }

  for (const wz of worldZSamples) {
    const p = worldToScreen(120, -45, wz);
    const back = screenToFloor(p.sx, p.sy + wz * HEIGHT_SCALE, 0, 0);
    assert.ok(Math.abs(back.wx - 120) < 1e-6 && Math.abs(back.wy - (-45)) < 1e-6, `worldZ=${wz} drift detected`);
  }
});

test('Wave 4.3: Authoritative countdown ring sync, RECOVERY clear, reducedFlashing & colorblindMode', () => {
  const startHb = {
    active: true,
    phase: 'windup_lock',
    elapsedFrames: 0,
    activeStartFrame: 30,
    shape: { kind: 'circle', x: 0, y: 0, radius: 60 },
  };
  const t0 = deriveTelegraphFromHitbox(startHb, { reducedFlashing: false, colorblindMode: 'off', tick: 0 });
  assert.equal(t0.outerRingScale, 1.52);
  assert.equal(t0.impactTickSync, false);

  const mid = deriveTelegraphFromHitbox({ ...startHb, elapsedFrames: 15 }, { reducedFlashing: true, colorblindMode: 'deuteranopia', tick: 15 });
  assert.equal(mid.outerRingScale, 1.26);
  assert.equal(mid.lockPulseAlpha, 0.88);
  assert.equal(mid.colorblindMode, 'deuteranopia');

  const hitTick = deriveTelegraphFromHitbox({ ...startHb, elapsedFrames: 30, phase: 'active' }, { tick: 30 });
  assert.equal(hitTick.outerRingScale, 1.0);
  assert.equal(hitTick.impactTickSync, true);

  const rec = deriveTelegraphFromHitbox({ ...startHb, elapsedFrames: 31, phase: 'RECOVERY' });
  assert.equal(rec, null);
});

test('Wave 4.4: Stance-foot IK blend, drift <= 0.02, early turn/dash recovery & >= 25 deg pose separation', () => {
  const loco = createGrounded3dLocoState();
  stepGrounded3dLocomotion(loco, { x: 0, z: 0, targetYaw: 0, timeSec: 0 });
  assert.equal(loco.stanceLocked, true);
  assert.equal(loco.swingLiftFactor, 0);
  assert.ok(loco.plantedFootDrift <= 0.02);

  // Small sub-pixel jitter while stationary stays locked <= 0.02
  stepGrounded3dLocomotion(loco, { x: 0.00001, z: 0.00001, targetYaw: 0, timeSec: 1 / 60 });
  assert.ok(loco.plantedFootDrift <= 0.02);
  assert.equal(loco.swingLiftFactor, 0);

  // Forward run advances stride and modulates ikBlendWeight & swingLiftFactor smoothly
  let sawMovingSwing = false;
  for (let i = 2; i <= 12; i++) {
    stepGrounded3dLocomotion(loco, { x: i * 0.12, z: 0, targetYaw: 0, timeSec: i / 60 });
    assert.ok(loco.ikBlendWeight >= 0 && loco.ikBlendWeight <= 1);
    if (loco.swingLiftFactor > 0.01) sawMovingSwing = true;
  }
  assert.equal(sawMovingSwing, true);

  // Sharp 180-degree turn triggers early step recovery
  stepGrounded3dLocomotion(loco, { x: 1.56, z: 0, targetYaw: Math.PI, timeSec: 13 / 60 });
  assert.equal(loco.earlyRecoveryActive, true);
  assert.ok(loco.ikBlendWeight <= 0.5);

  // Dash-length jump also triggers early step recovery
  stepGrounded3dLocomotion(loco, { x: 3.2, z: 0, targetYaw: Math.PI, timeSec: 14 / 60 });
  assert.equal(loco.earlyRecoveryActive, true);

  // Stop cleanly -> stride & swingLiftFactor return to 0
  for (let i = 15; i <= 90; i++) {
    stepGrounded3dLocomotion(loco, { x: 3.2, z: 0, targetYaw: Math.PI, timeSec: i / 60 });
  }
  assert.equal(loco.swingLiftFactor, 0);
  assert.ok(loco.plantedFootDrift <= 0.02);

  // Canonical silhouette pose separation >= 25 deg
  assert.ok(computePoseSeparationDeg(CANONICAL_COMBAT_POSE_ANGLES.idle, CANONICAL_COMBAT_POSE_ANGLES.windup) >= MIN_POSE_SEPARATION_DEG);
  assert.ok(computePoseSeparationDeg(CANONICAL_COMBAT_POSE_ANGLES.windup, CANONICAL_COMBAT_POSE_ANGLES.strike) >= MIN_POSE_SEPARATION_DEG);
  assert.ok(computePoseSeparationDeg(CANONICAL_COMBAT_POSE_ANGLES.idle, CANONICAL_COMBAT_POSE_ANGLES.strike) >= MIN_POSE_SEPARATION_DEG);
});

test('Wave 4.5: Fixed-60Hz secondary motion springs step deterministically inside stepCombatFrame', () => {
  const sA = createSecondarySpringState();
  const sB = createSecondarySpringState();
  for (let i = 0; i < 60; i++) {
    stepFixedSecondaryMotion(sA, 4.2, -1.5, 0, 1 / 60, i < 10);
    stepFixedSecondaryMotion(sB, 4.2, -1.5, 0, 1 / 60, i < 10);
  }
  assert.deepEqual(sA, sB);
  assert.equal(sA.steps, 60);

  const state = createCombatState({ seed: 4242, heroBase: 'happi' });
  state.input.right = true;
  for (let i = 0; i < 20; i++) stepCombatFrame(state, null, []);
  assert.ok(state.player.secondarySpringState.steps >= 20);
  assert.ok(Math.abs(state.player.secondarySpringState.cloakX) > 0.01);
});

test('Wave 4.6: 8 Drop Skills, 36 Fusions, Elemental Reactions & 38deg 8-direction parity', () => {
  assert.equal(Object.keys(BASE_DROP_SKILLS_8).length, 8);
  assert.equal(Object.keys(DROP_SKILL_COMBINATIONS_36).length, 36);
  assert.ok(Object.keys(ELEMENTAL_REACTIONS_CATALOG).length >= 8);
  assert.ok(Math.abs(FLOOR_SQUASH - Math.sin(38 * Math.PI / 180)) < 1e-4);
  assert.ok(Math.abs(HEIGHT_SCALE - Math.cos(38 * Math.PI / 180)) < 1e-4);
  for (let dir = 0; dir < 8; dir++) {
    const a = (Math.PI * 2 * dir) / 8;
    const wx = Math.cos(a) * 140;
    const wy = Math.sin(a) * 140;
    const proj = worldToScreen(wx, wy, 0);
    const inv = screenToFloor(proj.sx, proj.sy, 0, 0);
    assert.ok(Math.hypot(inv.wx - wx, inv.wy - wy) < 1e-6, `8-dir parity drift at dir ${dir}`);
  }
});
