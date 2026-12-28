import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

import {
  BASE_BOSS_SCALE,
  HEIGHT_SCALE,
  FROST_VISIBLE_BODY_BENCHMARK,
  BOSS_SCALE_MULTIPLIERS,
  BOSS_VISIBLE_BODY_METRICS,
  ENTITY_SCALE_MULTIPLIERS,
  resolveCanonicalBossScale,
  resolveCanonicalEntityScale,
} from '../src/shared/projection_38deg.mjs';
import {
  BOSS_ANIMATED_SOCKET_SIDECAR,
  resolveWorldWeaponSocket,
  resolveRoninAnimatedBladeWorld,
  evaluateDeterministicAttackReach,
} from '../src/game/boss_socket_sidecar.mjs';
import {
  deriveTelegraphFromHitbox,
  resolveTelegraphDangerStyle,
} from '../src/game/telegraph_truth.mjs';
import {
  createCombatState,
  spawnProjectile,
  stepCombatFrame,
} from '../src/game/combat_engine.mjs';
import {
  createDirectorState,
  createBossEntity,
  stepBossDirector,
  triggerCalibrationBossAttack,
} from '../src/game/boss_director.mjs';
import { CANONICAL_BOSS_ATTACK_SPECS } from '../src/game/boss_attack_catalog.mjs';
import {
  PLAYER_WEAPON_PROJECTILES,
  ELEMENTAL_PROJECTILE_FORMS,
  BASE_DROP_SKILLS_8,
  DROP_SKILL_COMBINATIONS_36,
  ELEMENTAL_REACTIONS_CATALOG,
} from '../src/game/player_projectiles_and_skills.mjs';
import { MASTER_233_ITEMS_CATALOG } from '../src/shared/kizuna_items_db_233.mjs';
import { WAVE2_TEN_STAGES } from '../src/forge/sandbox_calibration_overlay.mjs';
import { normalizeAccessibilitySettings } from '../src/ui/settings_accessibility_panel.mjs';
import { ENGINE_CONSTANTS } from '../src/game/contracts.mjs';

const ROOT = process.cwd();

function sha256File(relPath) {
  const buf = fs.readFileSync(path.join(ROOT, relPath));
  return crypto.createHash('sha256').update(buf).digest('hex');
}

test('Wave 2.1: Frost-anchored BASE_BOSS_SCALE = 1.0094 (2.6x4.05 cells) and 30-boss 2-decimal multipliers with zero double-scaling', () => {
  assert.equal(BASE_BOSS_SCALE, 1.0094);
  assert.equal(FROST_VISIBLE_BODY_BENCHMARK.cellW, 2.6);
  assert.equal(FROST_VISIBLE_BODY_BENCHMARK.cellH, 4.05);
  assert.equal(FROST_VISIBLE_BODY_BENCHMARK.visRows, 34);
  assert.equal(FROST_VISIBLE_BODY_BENCHMARK.renderedBodyH, 139);

  const bossIds = Object.keys(BOSS_SCALE_MULTIPLIERS);
  assert.equal(bossIds.length, 30, `Expected 30 bosses in BOSS_SCALE_MULTIPLIERS, got ${bossIds.length}`);

  for (const id of bossIds) {
    const mult = BOSS_SCALE_MULTIPLIERS[id];
    assert.equal(Number(mult.toFixed(2)), mult, `${id} multiplier ${mult} must be 2-decimal`);
    const resolved = resolveCanonicalBossScale(id, '2d');
    const expectedFinal = Number((BASE_BOSS_SCALE * mult).toFixed(4));
    assert.equal(resolved.finalScale, expectedFinal, `${id} finalScale mismatch`);
    assert.equal(resolved.bossMultiplier, mult, `${id} bossMultiplier mismatch`);

    const metrics = BOSS_VISIBLE_BODY_METRICS[id];
    assert.ok(metrics, `Missing BOSS_VISIBLE_BODY_METRICS for ${id}`);
    const ratioToFrost = metrics.renderedHeightPx / FROST_VISIBLE_BODY_BENCHMARK.renderedBodyH;
    assert.ok(
      ratioToFrost >= 0.90 && ratioToFrost <= 1.48,
      `${id} renderedHeightPx=${metrics.renderedHeightPx}px (${ratioToFrost.toFixed(2)}x Frost) outside calibrated band`
    );

    const entKey = `boss_${id}`;
    assert.ok(ENTITY_SCALE_MULTIPLIERS[entKey] !== undefined, `Missing ${entKey} in ENTITY_SCALE_MULTIPLIERS`);
    assert.equal(Number(ENTITY_SCALE_MULTIPLIERS[entKey].toFixed(2)), ENTITY_SCALE_MULTIPLIERS[entKey]);
  }

  const rendererSrc = fs.readFileSync(path.join(ROOT, 'src/game/arena_renderer.mjs'), 'utf8');
  assert.ok(!rendererSrc.includes('instanceScale: en.scale'), 'arena_renderer.mjs must not double-scale via en.scale');
  assert.equal(resolveCanonicalEntityScale('boss', 'frost', '2d').finalScale > 0, true);
});

test('Wave 2.2: External animated weapon socket sidecar covers 30 bosses, all 8 facings, zero Z-unprojection drift, and locked KPACK SHA-256 unchanged', () => {
  const sidecarIds = Object.keys(BOSS_ANIMATED_SOCKET_SIDECAR);
  assert.equal(sidecarIds.length, 30, `Expected 30 bosses in socket sidecar, got ${sidecarIds.length}`);

  for (let i = 0; i < 8; i++) {
    const ang = (i * Math.PI) / 4;
    const blade = resolveRoninAnimatedBladeWorld({
      bossX: 500,
      bossY: 360,
      aimAngle: ang,
      attackId: 'A01',
      frameIdx: 7,
      totalFrames: 16,
    });
    assert.ok(Number.isFinite(blade.bladeLength) && blade.bladeLength > 40, `Dir ${i} bladeLength invalid: ${blade.bladeLength}`);
    assert.ok(blade.totalReachFromOrigin > 80 && blade.totalReachFromOrigin < 260, `Dir ${i} reach=${blade.totalReachFromOrigin} out of sane bounds`);
    const expectedDy = -blade.world.wz * HEIGHT_SCALE;
    const actualDy = blade.screen.sy - blade.groundShadow.sy;
    assert.ok(Math.abs(actualDy - expectedDy) < 0.05, `Dir ${i} elevation screen delta drift: ${actualDy} vs ${expectedDy}`);
  }

  // Verify all approved benchmark .kpack.json packs match pipeline/approved_boss_baselines.json SHA-256 locks byte-for-byte
  const baselines = JSON.parse(fs.readFileSync(path.join(ROOT, 'pipeline/approved_boss_baselines.json'), 'utf8'));
  let checked = 0;
  for (const [bossId, item] of Object.entries(baselines)) {
    const rel = `models/pack/boss_${bossId}.kpack.json`;
    if (item?.fileSha256 && fs.existsSync(path.join(ROOT, rel))) {
      assert.equal(sha256File(rel), item.fileSha256, `SHA-256 lock violated on ${rel}`);
      checked++;
    }
  }
  assert.ok(checked >= 6, `Expected >= 6 locked benchmark KPACKs verified, checked ${checked}`);
});

test('Wave 2.3: Deterministic IN_REACH / BOUNDARY / OUT_OF_REACH / OVERHEAD_CLEARANCE / INACTIVE_PHASE for Ronin, Lina, and Frost', () => {
  for (const bossId of ['ronin', 'lina_reverse', 'frost']) {
    const sock = resolveWorldWeaponSocket({
      boss: { bossId, x: 0, y: 0, aimAngle: 0 },
      bossId,
      attackId: 'A01',
      frameIdx: 7,
      aimAngle: 0,
      mode: 'melee',
    });
    const tipDist = Math.hypot(sock.world.wx, sock.world.wy);
    const combR = BOSS_ANIMATED_SOCKET_SIDECAR[bossId].bladeRadius + 13.6;

    const inside = evaluateDeterministicAttackReach({
      bossId, attackId: 'A01', aimAngle: 0, frameIdx: 7,
      targetWorldPos: { x: Math.max(10, tipDist - 18), y: 0, z: 0 },
    });
    assert.equal(inside.verdict, 'IN_REACH', `${bossId} inside expected IN_REACH, got ${inside.verdict}`);
    assert.equal(inside.canDamage, true);
    assert.equal(inside.zeroElevationUnprojDrift, true);

    const sockAng = Math.atan2(sock.world.wy, sock.world.wx);
    const boundary = evaluateDeterministicAttackReach({
      bossId, attackId: 'A01', aimAngle: 0, frameIdx: 7,
      targetWorldPos: { x: sock.world.wx + Math.cos(sockAng) * combR, y: sock.world.wy + Math.sin(sockAng) * combR, z: 0 },
    });
    assert.equal(boundary.verdict, 'BOUNDARY', `${bossId} boundary expected BOUNDARY, got ${boundary.verdict}`);
    assert.equal(boundary.canDamage, true);

    if (bossId === 'frost' && Math.abs(sock.world.wy) > 2) {
      const lateralOutside = evaluateDeterministicAttackReach({
        bossId, attackId: 'A01', aimAngle: 0, frameIdx: 7,
        targetWorldPos: { x: tipDist + combR, y: 0, z: 0 },
      });
      assert.equal(lateralOutside.verdict, 'OUT_OF_REACH', 'Frost lateral staff offset must legitimately reject collinear (tipDist+combR, 0)');
      assert.equal(lateralOutside.canDamage, false);
    }

    const outside = evaluateDeterministicAttackReach({
      bossId, attackId: 'A01', aimAngle: 0, frameIdx: 7,
      targetWorldPos: { x: sock.world.wx + Math.cos(sockAng) * (combR + 25), y: sock.world.wy + Math.sin(sockAng) * (combR + 25), z: 0 },
    });
    assert.equal(outside.verdict, 'OUT_OF_REACH', `${bossId} outside expected OUT_OF_REACH, got ${outside.verdict}`);
    assert.equal(outside.canDamage, false);

    const overhead = evaluateDeterministicAttackReach({
      bossId, attackId: 'A01', aimAngle: 0, frameIdx: 7,
      targetWorldPos: { x: Math.max(10, tipDist - 12), y: 0, z: 160 },
    });
    assert.equal(overhead.verdict, 'OVERHEAD_CLEARANCE', `${bossId} high-Z expected OVERHEAD_CLEARANCE, got ${overhead.verdict}`);
    assert.equal(overhead.canDamage, false);

    const windup = evaluateDeterministicAttackReach({
      bossId, attackId: 'A01', aimAngle: 0, frameIdx: 1,
      targetWorldPos: { x: Math.max(10, tipDist - 12), y: 0, z: 0 },
    });
    assert.equal(windup.verdict, 'INACTIVE_PHASE', `${bossId} windup expected INACTIVE_PHASE, got ${windup.verdict}`);
    assert.equal(windup.canDamage, false);
  }
});

test('Wave 2.4: Live boss_director + combat_engine simulation across 30 bosses x A01-A07 restores visible melee VFX, enforces zero NaN projectiles, and survives 512 pool stress', () => {
  const bossIds = Object.keys(CANONICAL_BOSS_ATTACK_SPECS);
  assert.ok(bossIds.length >= 30, `Expected >= 30 bosses in CANONICAL_BOSS_ATTACK_SPECS, got ${bossIds.length}`);

  let totalSimulated = 0;
  let zeroVisualAttacks = [];
  let nanProjectiles = 0;

  for (const bossId of bossIds) {
    const slots = Object.keys(CANONICAL_BOSS_ATTACK_SPECS[bossId] || {}).filter((k) => /^A0[1-7]$/.test(k));
    for (const atkId of slots) {
      totalSimulated++;
      const state = createCombatState({ arenaW: 1200, arenaH: 760 });
      state.player.x = 760;
      state.player.y = 380;
      state.player.hp = 99999;
      state.player.maxHp = 99999;
      const director = createDirectorState({ wave: 12, ngPlus: 1 });
      const boss = createBossEntity(state, bossId, 460, 380, 1, { wave: 12, ngPlus: 1 });
      if (!boss) continue;

      triggerCalibrationBossAttack(state, boss, director, atkId);
      let sawVisualOrZone = false;
      for (let t = 0; t < 130; t++) {
        stepCombatFrame(state, (s) => stepBossDirector(s, director));
        const activeProjs = state.pools.projectiles.filter((p) => p.active);
        const activeHbs = state.pools.hitboxes.filter((h) => h.active);
        if (activeProjs.length > 0 || activeHbs.length > 0 || (state.pools.hazards && state.pools.hazards.some((z) => z.active))) {
          sawVisualOrZone = true;
        }
        for (const p of activeProjs) {
          if (!Number.isFinite(p.x) || !Number.isFinite(p.y) || !Number.isFinite(p.vx) || !Number.isFinite(p.vy)) {
            nanProjectiles++;
          }
        }
      }
      if (!sawVisualOrZone) {
        zeroVisualAttacks.push(`${bossId}.${atkId}`);
      }
    }
  }

  assert.equal(nanProjectiles, 0, `Found ${nanProjectiles} NaN projectile states`);
  assert.equal(zeroVisualAttacks.length, 0, `Attacks with zero visible projectiles/hitboxes/zones: ${zeroVisualAttacks.join(', ')}`);
  assert.ok(totalSimulated >= 200, `Simulated ${totalSimulated} boss attack slots`);

  // Pool cap stress test (POOL_PROJECTILES_MAX = 512)
  const stressState = createCombatState({ arenaW: 1200, arenaH: 760 });
  const maxPool = ENGINE_CONSTANTS.POOL_PROJECTILES_MAX || 512;
  for (let i = 0; i < maxPool + 120; i++) {
    spawnProjectile(stressState, {
      x: 400,
      y: 300,
      vx: Math.cos(i * 0.1) * 7,
      vy: Math.sin(i * 0.1) * 7,
      r: 8,
      damage: 10,
      owner: 'enemy',
      visualOnly: i % 5 === 0,
      maxLife: 40,
    });
  }
  const activeCount = stressState.pools.projectiles.filter((p) => p.active).length;
  assert.ok(activeCount <= maxPool, `Active projectile pool exceeded cap ${maxPool}: ${activeCount}`);
  for (let t = 0; t < 10; t++) {
    stepCombatFrame(stressState);
  }
  assert.ok(stressState.pools.projectiles.filter((p) => p.active).every((p) => Number.isFinite(p.x) && Number.isFinite(p.y)));
});

test('Wave 2.5: Outer contracting countdown ring tick sync, immediate RECOVERY clear, reducedFlashing, and colorblind palettes', () => {
  const windupEarly = deriveTelegraphFromHitbox({
    id: 't1', active: true, shape: { kind: 'circle', x: 100, y: 100, r: 40 },
    elapsedFrames: 0, activeStartFrame: 20, activeEndFrame: 32, phase: 'WINDUP',
  });
  assert.ok(windupEarly, 'Windup telegraph must be non-null');
  assert.equal(windupEarly.countdownRatio, 1);
  assert.ok(Math.abs(windupEarly.outerRingScale - 1.52) < 0.001);
  assert.equal(windupEarly.impactTickSync, false);

  const impactTick = deriveTelegraphFromHitbox({
    id: 't1', active: true, shape: { kind: 'circle', x: 100, y: 100, r: 40 },
    elapsedFrames: 20, activeStartFrame: 20, activeEndFrame: 32, phase: 'ACTIVE',
  });
  assert.ok(impactTick, 'Impact tick telegraph must be non-null');
  assert.equal(impactTick.countdownRatio, 0);
  assert.equal(impactTick.outerRingScale, 1);
  assert.equal(impactTick.impactTickSync, true);

  const recovery = deriveTelegraphFromHitbox({
    id: 't1', active: true, shape: { kind: 'circle', x: 100, y: 100, r: 40 },
    elapsedFrames: 33, activeStartFrame: 20, activeEndFrame: 32, phase: 'RECOVERY',
  });
  assert.equal(recovery, null, 'Telegraph MUST clear immediately upon RECOVERY');

  const rfTele = deriveTelegraphFromHitbox(
    { id: 't2', active: true, shape: { kind: 'circle', x: 100, y: 100, r: 40 }, elapsedFrames: 18, activeStartFrame: 20, activeEndFrame: 32, phase: 'WINDUP' },
    { reducedFlashing: true, colorblindMode: 'protanopia' }
  );
  assert.equal(rfTele.reducedFlashing, true);
  assert.equal(rfTele.lockPulseAlpha, 0.88);
  assert.equal(rfTele.colorblindMode, 'protanopia');

  for (const mode of ['off', 'deuteranopia', 'protanopia', 'tritanopia', 'high_contrast']) {
    const pal = resolveTelegraphDangerStyle({ damage: 30, isOhk: false }, mode);
    assert.ok(pal && (pal.stroke || pal.border) && pal.fill, `Invalid palette for ${mode}`);
  }

  const sanitized = normalizeAccessibilitySettings({ colorblindMode: 'protanopia', reducedFlashing: true });
  assert.equal(sanitized.colorblindMode, 'protanopia');
  assert.equal(sanitized.reducedFlashing, true);
});

test('Wave 2.6: Sandbox 100% production coverage (weapons, 233 items, 8 drop skills, 36 fusions, reactions, 10 stages) & Cold Review wave2_combat tab', () => {
  assert.ok(Object.keys(PLAYER_WEAPON_PROJECTILES).length >= 7);
  assert.ok(Object.keys(ELEMENTAL_PROJECTILE_FORMS).length >= 5);
  assert.equal(Object.keys(BASE_DROP_SKILLS_8).length, 8);
  assert.equal(Object.keys(DROP_SKILL_COMBINATIONS_36).length, 36);
  assert.ok(Object.keys(ELEMENTAL_REACTIONS_CATALOG).length >= 6);
  assert.equal(MASTER_233_ITEMS_CATALOG.length, 233);
  assert.equal(WAVE2_TEN_STAGES.length, 10);

  const coldHtml = fs.readFileSync(path.join(ROOT, 'KIZUNA_COLD_REVIEW.html'), 'utf8');
  assert.ok(coldHtml.includes('id="tab-wave2_combat"'), 'KIZUNA_COLD_REVIEW.html missing tab-wave2_combat');
  assert.ok(coldHtml.includes('renderWave2ComparisonStrips'), 'KIZUNA_COLD_REVIEW.html missing renderWave2ComparisonStrips');

  const sandboxHtml = fs.readFileSync(path.join(ROOT, 'KIZUNA_CREATOR_SANDBOX.html'), 'utf8');
  assert.ok(sandboxHtml.includes('__KIZUNA_WAVE2_BRIDGE__'), 'KIZUNA_CREATOR_SANDBOX.html missing __KIZUNA_WAVE2_BRIDGE__');
  assert.ok(!sandboxHtml.includes('isLoweredIaijutsu ? (tipY - hiltY) * 0.10'), 'Legacy Ronin 0.10 Y-collapse must be removed');
});
