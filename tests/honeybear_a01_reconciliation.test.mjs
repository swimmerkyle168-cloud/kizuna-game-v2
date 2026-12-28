import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';

import { createSeededRng } from '../src/game/contracts.mjs';
import {
  CALIBRATED_ATTACK_PROFILES,
  buildAuthoritativeAttackEnvelope,
  computeSpatialAlignmentMetrics,
  getHoneyBearA01LungeDisplacement,
  isPointInsideSpatialShape,
  sampleHoneyBearA01AllFrames,
} from '../src/game/attack_spatial_contract.mjs';
import {
  createCombatState,
  stepCombatFrame,
} from '../src/game/combat_engine.mjs';
import {
  createDirectorState,
  createBossEntity,
  triggerCalibrationBossAttack,
  stepBossDirector,
} from '../src/game/boss_director.mjs';
import { renderArenaFrame } from '../src/game/arena_renderer.mjs';
import {
  STAGE2_RANGE_SPECS,
  drawStage2FloorLayer,
  drawStage2ActiveEffects,
} from '../kizuna-2-handoff/scripts/lib/kizuna_stage2_combat_2d.mjs';

function createMockCanvasCtx() {
  const ops = [];
  const noop = () => {};
  return {
    ops,
    save: noop,
    restore: noop,
    beginPath: () => ops.push({ op: 'beginPath' }),
    closePath: noop,
    moveTo: (x, y) => ops.push({ op: 'moveTo', x, y }),
    lineTo: (x, y) => ops.push({ op: 'lineTo', x, y }),
    quadraticCurveTo: (cx, cy, x, y) => ops.push({ op: 'quadraticCurveTo', cx, cy, x, y }),
    arc: (x, y, r) => ops.push({ op: 'arc', x, y, r }),
    ellipse: (x, y, rx, ry) => ops.push({ op: 'ellipse', x, y, rx, ry }),
    rect: noop,
    roundRect: noop,
    fillRect: (x, y, w, h) => ops.push({ op: 'fillRect', x, y, w, h }),
    strokeRect: noop,
    clearRect: noop,
    fill: () => ops.push({ op: 'fill' }),
    stroke: () => ops.push({ op: 'stroke' }),
    translate: noop,
    rotate: noop,
    scale: noop,
    setLineDash: noop,
    fillText: (text, x, y) => ops.push({ op: 'fillText', text, x, y }),
    strokeText: noop,
    measureText: (t) => ({ width: String(t).length * 7 }),
    drawImage: (_img, x, y, w, h) => ops.push({ op: 'drawImage', x, y, w, h }),
    createRadialGradient: () => ({ addColorStop: noop }),
    createLinearGradient: () => ({ addColorStop: noop }),
    lineDashOffset: 0,
    globalAlpha: 1,
    fillStyle: '#000',
    strokeStyle: '#000',
    lineWidth: 1,
    lineCap: 'butt',
    lineJoin: 'miter',
    font: '12px sans-serif',
    textAlign: 'left',
    textBaseline: 'alphabetic',
    filter: 'none',
  };
}

function runProductionHoneyBearA01AtOffset(offsetX, offsetY) {
  const state = createCombatState({ rng: createSeededRng(2026) });
  const director = createDirectorState({ seed: 2026 });
  const originX = 420;
  const originY = 340;
  const boss = createBossEntity(state, 'honeybear', originX, originY, 1);
  // Keep boss & player strictly aligned along East (aimAngle = 0) at trigger time,
  // then reposition Sev to the exact fairness test slot after lock/start so the attack
  // fires strictly East along (originX, originY) -> +X!
  state.player.x = originX + 200;
  state.player.y = originY;
  state.player.hp = 5000;
  state.player.maxHp = 5000;
  state.player.invulnTicks = 0;
  state.enemies.push(boss);

  triggerCalibrationBossAttack(state, boss, director, 'A01');

  const hitFrames = [];
  const hitTicks = [];
  const maxDispSeen = { dx: 0, dy: 0 };
  let recoveryHadActiveHitbox = false;
  let windupHadActiveHitbox = false;
  let sawBeats = new Set();

  for (let tick = 0; tick < 70; tick++) {
    // Hold Sev directly East during early windup tracking so Honey Bear locks strictly East (0 rad),
    // then position real Sev at the exact fairness test coordinate once aim locks!
    const isTracking = boss.attackState === 'casting' && boss.castTick < boss.castLockTick;
    state.player.x = isTracking ? (originX + 200) : (originX + offsetX);
    state.player.y = isTracking ? originY : (originY + offsetY);
    state.player.vx = 0;
    state.player.vy = 0;
    state.player.invulnTicks = 0;
    const hpBefore = state.player.hp;

    stepBossDirector(state, director);
    stepCombatFrame(state);

    const dx = boss.x - originX;
    const dy = boss.y - originY;
    if (dx > maxDispSeen.dx) maxDispSeen.dx = dx;
    if (Math.abs(dy) > Math.abs(maxDispSeen.dy)) maxDispSeen.dy = dy;

    const activeHb = state.pools.hitboxes.find((h) => h.active && h.owner === 'enemy' && h.isHoneyBearA01);
    const frameIdx = boss.attackFrame ?? Math.min(15, Math.floor((boss.castTick || 0) / 4));
    if (activeHb?.honeybearA01?.beatIndex > 0) {
      sawBeats.add(activeHb.honeybearA01.beatIndex);
    }
    if (boss.attackState === 'casting' && frameIdx <= 3 && activeHb && activeHb.phase === 'active') {
      windupHadActiveHitbox = true;
    }
    if ((boss.attackState !== 'casting' || frameIdx >= 13) && activeHb && activeHb.active) {
      recoveryHadActiveHitbox = true;
    }
    if (!isTracking && state.player.hp < hpBefore) {
      hitTicks.push(tick);
      hitFrames.push(frameIdx);
    }
  }

  return {
    boss,
    state,
    hitCount: hitTicks.length,
    hitTicks,
    hitFrames,
    maxDispSeen,
    windupHadActiveHitbox,
    recoveryHadActiveHitbox,
    sawBeats: [...sawBeats].sort((a, b) => a - b),
  };
}

test('1. Complete 16-frame Honey Bear A01 sampling: 3-step lunge, per-beat strikers, ground linkage & zero Recovery danger', () => {
  const originX = 500;
  const originY = 340;
  const frames = sampleHoneyBearA01AllFrames({ originX, originY, aimAngle: 0, scale: 1.0 });
  assert.equal(frames.length, 16, 'Must sample all 16 frames F00..F15');

  const profile = CALIBRATED_ATTACK_PROFILES.honeybear.A01;
  assert.equal(profile.classification, 'COMBINED_PHYSICAL_MULTI_LUNGE_MELEE');
  assert.ok(profile.halfW <= 46, `Telegraph halfW must NOT be enlarged (got ${profile.halfW}px, legacy was 54px)`);

  // Verify exact phase mapping & monotonic 3-step lunge
  let prevActiveDisp = -1;
  for (let fi = 0; fi < 16; fi++) {
    const f = frames[fi];
    const env = buildAuthoritativeAttackEnvelope({
      bossId: 'honeybear',
      attackId: 'A01',
      originX,
      originY,
      aimAngle: 0,
      frameIdx: fi,
      totalFrames: 16,
      scale: 1.0,
    });
    const dispFwd = f.bossRoot.x - originX;
    assert.equal(f.frame, fi);
    if (fi <= 3) {
      assert.equal(f.phase, 'WINDUP', `F${fi} must be WINDUP`);
      assert.equal(f.beat, 0);
      assert.equal(dispFwd, 0, `F${fi} windup must stay planted at dispFwd=0`);
      assert.equal(f.telegraphCount, 3, `F${fi} windup must show 3 distinct advancing curved beat sectors`);
      assert.equal(f.collisionCount, 0, `F${fi} windup must have ZERO active collision`);
      assert.equal(env.impactPoints.length, 0, `F${fi} windup must have ZERO impacts`);
    } else if (fi <= 12) {
      assert.equal(f.phase, 'ACTIVE', `F${fi} must be ACTIVE`);
      const expectedBeat = fi <= 6 ? 1 : (fi <= 9 ? 2 : 3);
      const expectedStriker = expectedBeat === 2 ? 'BEAR_CLAW_L' : 'BEEHIVE_MACE_R';
      assert.equal(f.beat, expectedBeat, `F${fi} must belong to Beat ${expectedBeat}`);
      assert.equal(f.striker, expectedStriker, `F${fi} must track ${expectedStriker}`);
      assert.ok(dispFwd > prevActiveDisp, `F${fi} lunge dispFwd (${dispFwd}) must monotonically advance over previous (${prevActiveDisp})`);
      prevActiveDisp = dispFwd;
      assert.equal(f.collisionCount, 1, `F${fi} must emit a single advancing per-frame swept slice`);
      assert.equal(f.activeCollision.kind, 'sector', `F${fi} active collision must be a curved swept sector slice`);
      assert.equal(env.impactPoints.length, 1, `F${fi} must emit grounded beat impact point`);
      assert.ok(f.shadowEllipse && f.shadowEllipse.rx > 0, `F${fi} must provide moving weapon/claw ground shadow`);
      assert.ok(
        isPointInsideSpatialShape(f.groundProjection.x, f.groundProjection.y, f.activeCollision),
        `F${fi} ground projection must sit inside active swept slice`
      );
    } else {
      assert.equal(f.phase, 'RECOVERY', `F${fi} must be RECOVERY`);
      assert.equal(f.beat, 0);
      assert.equal(f.telegraphCount, 0, `F${fi} Recovery must COMPLETELY CLEAR telegraphShapes (no lingering amber slab!)`);
      assert.equal(f.collisionCount, 0, `F${fi} Recovery must have ZERO active collision`);
      assert.equal(env.impactPoints.length, 0, `F${fi} Recovery must have ZERO impact points`);
    }
  }

  // Verify exact 3-step lunge milestones (+38 -> +76 -> +114)
  assert.equal(getHoneyBearA01LungeDisplacement(3, 1.0), 0);
  assert.equal(getHoneyBearA01LungeDisplacement(6, 1.0), 38);
  assert.equal(getHoneyBearA01LungeDisplacement(9, 1.0), 76);
  assert.equal(getHoneyBearA01LungeDisplacement(12, 1.0), 114);
});

test('2. Abandoned-position clearing across beats & quantitative spatial alignment metrics', () => {
  const originX = 500;
  const originY = 340;
  const frames = sampleHoneyBearA01AllFrames({ originX, originY, aimAngle: 0, scale: 1.0 });

  const isHitAt = (fi, fwd, lat = 0) =>
    Boolean(frames[fi].activeCollision && isPointInsideSpatialShape(originX + fwd, originY + lat, frames[fi].activeCollision));

  // Beat 1 inner-apex point (fwd=145): HIT during Beat 1 (F05), CLEARED on Beat 3 (F10..F12)
  assert.equal(isHitAt(5, 145, 0), true, 'Beat 1 apex point must be active on F05');
  assert.equal(isHitAt(10, 145, 0), false, 'Abandoned Beat 1 position must be SAFE on Beat 3 (F10)');
  assert.equal(isHitAt(11, 145, 0), false, 'Abandoned Beat 1 position must be SAFE on Beat 3 (F11)');

  // Beat 2 claw apex (fwd=188): HIT on Beat 2 (F08), CLEARED on Beat 3 (F10..F12)
  assert.equal(isHitAt(8, 188, 0), true, 'Beat 2 claw apex must be active on F08');
  assert.equal(isHitAt(10, 188, 0), false, 'Abandoned Beat 2 position must be SAFE on Beat 3 (F10)');

  // Beat 3 terminal reach (fwd=315): SAFE on Beat 1 & Beat 2, HIT on Beat 3 (F11), SAFE on Recovery (F13..F15)
  assert.equal(isHitAt(5, 315, 0), false, 'Terminal Beat 3 zone must NOT hit early on Beat 1');
  assert.equal(isHitAt(8, 315, 0), false, 'Terminal Beat 3 zone must NOT hit early on Beat 2');
  assert.equal(isHitAt(11, 315, 0), true, 'Terminal Beat 3 zone must hit on Beat 3 (F11)');
  assert.equal(isHitAt(13, 315, 0), false, 'Terminal Beat 3 zone must be SAFE immediately on Recovery F13');

  // Quantitative Alignment Telemetry
  const metrics = computeSpatialAlignmentMetrics('honeybear', 'A01');
  assert.equal(metrics.uncoveredActivePct, 0, `Active collision must be 100% covered by telegraph (got ${metrics.uncoveredActivePct}%)`);
  assert.equal(metrics.telegraphVsCollisionIoU, 1, `IoU must be 1.000 (got ${metrics.telegraphVsCollisionIoU})`);
  assert.equal(metrics.telegraphedSafePct, 0, `Telegraphed safe area must be 0% (got ${metrics.telegraphedSafePct}%)`);
  assert.equal(metrics.impactDisplacementPx, 0, `Impact displacement must be 0px (got ${metrics.impactDisplacementPx}px)`);
  assert.equal(metrics.timingOffsetFrames, 0, `Timing offset must be 0 frames (got ${metrics.timingOffsetFrames})`);
  assert.equal(metrics.reachMatchRatio, 1, `Reach match ratio must be 1.0 (got ${metrics.reachMatchRatio})`);
});

test('3. All 6 Real Sev Fairness Positions in Sandbox Spatial Contract AND Production Simulation', () => {
  const originX = 500;
  const originY = 340;
  const sProd = 1.05;
  const framesSandbox = sampleHoneyBearA01AllFrames({ originX, originY, aimAngle: 0, scale: 1.0 });

  const sandboxHitFrames = (fwd, lat) => {
    const out = [];
    for (let fi = 0; fi < 16; fi++) {
      if (framesSandbox[fi].activeCollision && isPointInsideSpatialShape(originX + fwd, originY + lat, framesSandbox[fi].activeCollision)) {
        out.push(fi);
      }
    }
    return out;
  };

  // 1) Directly in Beat 1 swipe path (fwd=158, lat=0)
  const sbInPath = sandboxHitFrames(158, 0);
  assert.ok(sbInPath.length > 0 && sbInPath.every((fi) => fi >= 4 && fi <= 12), 'Sandbox [1: In Path] must hit during active frames only');
  const prodInPath = runProductionHoneyBearA01AtOffset(158 * sProd, 0);
  assert.ok(prodInPath.hitCount >= 1, 'Production [1: In Path] must hit Sev');
  assert.equal(prodInPath.windupHadActiveHitbox, false, 'Production must NEVER have active hitbox on Windup');
  assert.equal(prodInPath.recoveryHadActiveHitbox, false, 'Production must clear hitbox immediately on Recovery');
  assert.deepEqual(prodInPath.sawBeats, [1, 2, 3], 'Production Honey Bear A01 must step through Beats 1 -> 2 -> 3');
  assert.ok(prodInPath.maxDispSeen.dx >= 100 * sProd, `Production Honey Bear must physically lunge forward in 3 steps (dx=${prodInPath.maxDispSeen.dx.toFixed(1)})`);

  // 2) Immediately outside curved crescent flank (fwd=180, lat=+175)
  assert.deepEqual(sandboxHitFrames(180, 175), [], 'Sandbox [2: Outside Flank] must be SAFE on all 16 frames');
  const prodOutside = runProductionHoneyBearA01AtOffset(180 * sProd, 175 * sProd);
  assert.equal(prodOutside.hitCount, 0, 'Production [2: Outside Flank] must be SAFE');

  // 3) Behind Honey Bear (fwd=-90, lat=0)
  assert.deepEqual(sandboxHitFrames(-90, 0), [], 'Sandbox [3: Behind Boss] must be SAFE on all 16 frames');
  const prodBehind = runProductionHoneyBearA01AtOffset(-90 * sProd, 0);
  assert.equal(prodBehind.hitCount, 0, 'Production [3: Behind Boss] must be SAFE');

  // 4) Beside Honey Bear (fwd=10, lat=-140)
  assert.deepEqual(sandboxHitFrames(10, -140), [], 'Sandbox [4: Beside Boss] must be SAFE on all 16 frames');
  const prodBeside = runProductionHoneyBearA01AtOffset(10 * sProd, -140 * sProd);
  assert.equal(prodBeside.hitCount, 0, 'Production [4: Beside Boss] must be SAFE');

  // 5) Near curved crescent boundary: just inside Beat 2 (fwd=188, lat=+26) vs outside flank (fwd=245, lat=+160)
  const sbBoundIn = sandboxHitFrames(188, 26);
  const sbBoundOut = sandboxHitFrames(245, 160);
  assert.ok(sbBoundIn.length > 0, 'Sandbox [5a: Just Inside Crescent] must hit on matching beat');
  assert.deepEqual(sbBoundOut, [], 'Sandbox [5b: Outside Crescent] must be SAFE');
  const prodBoundIn = runProductionHoneyBearA01AtOffset(188 * sProd, 24 * sProd);
  const prodBoundOut = runProductionHoneyBearA01AtOffset(245 * sProd, 160 * sProd);
  assert.ok(prodBoundIn.hitCount >= 1, 'Production [5a: Just Inside Crescent] must hit Sev');
  assert.equal(prodBoundOut.hitCount, 0, 'Production [5b: Outside Crescent] must be SAFE');

  // 6) At end of lunge: terminal Beat 3 reach (fwd=315) vs past terminal reach (fwd=390)
  const sbEndHit = sandboxHitFrames(315, 0);
  assert.ok(sbEndHit.length > 0 && sbEndHit.every((fi) => fi >= 10 && fi <= 12), 'Sandbox [6a: End of Lunge] must hit ONLY on Beat 3 (F10..F12)');
  assert.deepEqual(sandboxHitFrames(390, 0), [], 'Sandbox [6b: Past End of Lunge] must be SAFE');
  const prodEndHit = runProductionHoneyBearA01AtOffset(315 * sProd, 0);
  const prodPastEnd = runProductionHoneyBearA01AtOffset(390 * sProd, 0);
  assert.ok(prodEndHit.hitCount >= 1, 'Production [6a: End of Lunge] must hit Sev on Beat 3');
  assert.equal(prodPastEnd.hitCount, 0, 'Production [6b: Past End of Lunge] must be SAFE');
});

test('4. Stage 2 Sandbox + Production Renderer + Cold Review Sheet + Byte-Identical Sandbox Mirror', () => {
  assert.equal(STAGE2_RANGE_SPECS.honeybear.A01.rangePx, 350);
  assert.equal(STAGE2_RANGE_SPECS.honeybear.A01.halfW, 46);

  for (const fi of [1, 5, 8, 11, 14]) {
    const ctx = createMockCanvasCtx();
    const regShapes = [];
    const env = buildAuthoritativeAttackEnvelope({
      bossId: 'honeybear',
      attackId: 'A01',
      originX: 500,
      originY: 340,
      aimAngle: 0,
      frameIdx: fi,
      totalFrames: 16,
      scale: 1.0,
    });
    const geom = {
      bossId: 'honeybear',
      attackId: 'A01',
      fi,
      totalFrames: 16,
      baseGroundOriginX: 500,
      baseGroundOriginY: 340,
      groundOriginX: 500 + env.displacement.dx,
      groundOriginY: 340 + env.displacement.dy,
      playerGroundX: 720,
      playerGroundY: 340,
      playerX: 720,
      playerY: 340,
      scaleMul: 1.0,
      registerHitbox: (sh) => regShapes.push(sh),
    };
    drawStage2FloorLayer(ctx, 'honeybear', 'A01', fi, geom);
    drawStage2ActiveEffects(ctx, 'honeybear', 'A01', fi, geom);
    if (fi >= 4 && fi <= 12) {
      assert.ok(
        ctx.ops.some((o) => o.op === 'arc') && ctx.ops.some((o) => o.op === 'ellipse'),
        `Stage 2 Active frame F${fi} must draw curved swept sector arcs and grounded shadow`
      );
      assert.ok(regShapes.some((sh) => sh.type === 'sector' && sh.active === true), `Stage 2 F${fi} must register active swept sector slice`);
    } else if (fi >= 13) {
      assert.equal(regShapes.length, 0, `Stage 2 Recovery F${fi} must register ZERO danger hitboxes`);
    }
  }

  // Production arena_renderer draws Honey Bear A01 curved swept sectors & shadow cleanly
  const state = createCombatState({ rng: createSeededRng(77) });
  const director = createDirectorState({ seed: 77 });
  const boss = createBossEntity(state, 'honeybear', 420, 340, 1);
  state.player.x = 620;
  state.player.y = 340;
  state.enemies.push(boss);
  triggerCalibrationBossAttack(state, boss, director, 'A01');

  let renderedActiveSector = false;
  for (let tick = 0; tick < 60; tick++) {
    stepBossDirector(state, director);
    stepCombatFrame(state);
    if (tick === 24) {
      const rCtx = createMockCanvasCtx();
      renderArenaFrame(rCtx, state, { width: 1280, height: 720, getPack: () => null });
      renderedActiveSector = rCtx.ops.some((o) => o.op === 'arc') && rCtx.ops.some((o) => o.op === 'ellipse');
    }
  }
  assert.equal(renderedActiveSector, true, 'Production arena_renderer must draw Honey Bear A01 curved swept sector & moving shadow');

  // Canonical Creator Sandbox CMP-22 SHA-256 lock + required comparison surfaces
  const locks = JSON.parse(fs.readFileSync('pipeline/approved_protected_locks.json', 'utf8'));
  const archiveRel = 'pipeline/archive/KIZUNA_CREATOR_SANDBOX.pre_upgrade.html';
  const archiveHash = crypto.createHash('sha256').update(fs.readFileSync(archiveRel)).digest('hex');
  assert.equal(archiveHash, locks.files[archiveRel].sha256, 'Immutable pre-upgrade Sandbox archive must match CMP-22 SHA-256 lock');
  const rootSandbox = fs.readFileSync('KIZUNA_CREATOR_SANDBOX.html');

  const sandboxText = rootSandbox.toString('utf8');
  assert.ok(sandboxText.includes('HONEYBEAR_A01_BEFORE_AFTER'), 'Creator Sandbox must include HONEYBEAR_A01_BEFORE_AFTER render mode');
  assert.ok(sandboxText.includes('WOBBLE_A01_COMPARE'), 'Creator Sandbox must include WOBBLE_A01_COMPARE preset');

  const coldReviewText = fs.readFileSync('KIZUNA_COLD_REVIEW.html', 'utf8');
  assert.ok(coldReviewText.includes('A01 Trajectory Fix'), 'Cold Review Sheet must include A01 Trajectory Fix tab');
  for (const preset of ['in_path', 'outside', 'behind', 'beside', 'boundary', 'end_lunge']) {
    assert.ok(coldReviewText.includes(preset), `Cold Review Sheet must include fairness preset "${preset}"`);
  }
});
