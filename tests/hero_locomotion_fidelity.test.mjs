import test from 'node:test';
import assert from 'node:assert/strict';

import { HERO_ANIMATION_STATES } from '../src/game/hydrogen_contracts.mjs';
import { computeGroundedHeroKinematics } from '../src/game/hero_avatar_rig.mjs';

test('computeGroundedHeroKinematics prevents foot skating while stationary and locks stride to world speed', () => {
  const hero = { vx: 0, vy: 0 };
  const out = {};

  // Standing still: stride phase must stay settled even across 40 ticks
  const p0 = computeGroundedHeroKinematics(hero, HERO_ANIMATION_STATES.IDLE, 0, out).stridePhase;
  for (let t = 1; t <= 40; t++) {
    const res = computeGroundedHeroKinematics(hero, HERO_ANIMATION_STATES.IDLE, t, out);
    assert.equal(res, out, 'must reuse caller scratch object (zero GC)');
    assert.equal(res.footPlanted, true);
  }
  const p40 = hero._groundedStridePhase;
  assert.ok(Math.abs(p40 - p0) < 0.001, 'stationary hero must not advance stride phase');

  // Running right: stride advances monotonically with distance and alternates planted & lifted phases
  hero.vx = 4.2;
  hero.vy = 0;
  let sawPlanted = false;
  let sawLifted = false;
  let prevPhase = hero._groundedStridePhase;
  for (let t = 41; t <= 90; t++) {
    const res = computeGroundedHeroKinematics(hero, HERO_ANIMATION_STATES.WALK, t, out);
    assert.ok(res.stridePhase > prevPhase, 'walking hero stride phase must advance with world speed');
    prevPhase = res.stridePhase;
    if (res.footPlanted) sawPlanted = true;
    else sawLifted = true;
    assert.ok(Number.isFinite(res.offsetY) && Number.isFinite(res.rotation));
  }
  assert.ok(sawPlanted, 'walk cycle must include planted stance dwell frames');
  assert.ok(sawLifted, 'walk cycle must include mid-stride lift frames');
});

test('computeGroundedHeroKinematics drives organic ribcage breathing, directional lean, and damped cloak lag', () => {
  const hero = { vx: 0, vy: 0 };
  const out = {};

  // Organic IDLE breathing oscillates scaleY and offsetY smoothly
  let minScaleY = Infinity;
  let maxScaleY = -Infinity;
  for (let t = 0; t < 120; t += 2) {
    const res = computeGroundedHeroKinematics(hero, HERO_ANIMATION_STATES.IDLE, t, out);
    if (res.scaleY < minScaleY) minScaleY = res.scaleY;
    if (res.scaleY > maxScaleY) maxScaleY = res.scaleY;
  }
  assert.ok(maxScaleY - minScaleY > 0.02, 'IDLE breathing must animate ribcage vertical scale');

  // Running right: cloak trails behind (-X) and body leans right
  hero.vx = 5.0;
  hero.vy = 0;
  let avgRotRight = 0;
  for (let t = 0; t < 25; t++) {
    const res = computeGroundedHeroKinematics(hero, HERO_ANIMATION_STATES.WALK, t, out);
    avgRotRight += res.rotation;
  }
  avgRotRight /= 25;
  assert.ok(avgRotRight > 0.02, `running right should lean forward (+rotation), got ${avgRotRight}`);
  assert.ok(out.cloakLagX < -3.0, `running right should drag cloak backward (-X), got ${out.cloakLagX}`);

  // Sudden brake to stop: cloak retains momentum smoothly instead of teleporting to 0, then settles
  hero.vx = 0;
  hero.vy = 0;
  const lagAtStop1 = computeGroundedHeroKinematics(hero, HERO_ANIMATION_STATES.IDLE, 26, out).cloakLagX;
  assert.ok(lagAtStop1 < -1.5, 'cloak must carry momentum on frame 1 of braking (no instant snap)');

  for (let t = 27; t < 120; t++) {
    computeGroundedHeroKinematics(hero, HERO_ANIMATION_STATES.IDLE, t, out);
  }
  assert.ok(Math.abs(out.cloakLagX) < 2.2, `cloak must settle near rest after braking, got ${out.cloakLagX}`);
});
