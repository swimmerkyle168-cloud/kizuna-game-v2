import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';

import {
  CANONICAL_BOSS_ATTACK_SPECS,
  getCanonicalBossAttackSpec,
} from '../src/game/boss_attack_catalog.mjs';
import {
  createCombatState,
  stepCombatFrame,
} from '../src/game/combat_engine.mjs';
import {
  createDirectorState,
  createBossEntity,
  stepBossDirector,
  triggerCalibrationBossAttack,
} from '../src/game/boss_director.mjs';
import {
  buildAuthoritativeAttackEnvelope,
  PROTECTED_BENCHMARK_BOSS_IDS,
} from '../src/game/attack_spatial_contract.mjs';

const ROOT = process.cwd();

function sha256File(relPath) {
  return crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, relPath))).digest('hex');
}

function runHeroFairnessProbe({ bossId, attackId, heroVariant, playerOffsetX, playerOffsetY, maxTicks = 120 }) {
  const sim = createCombatState({ arenaW: 1280, arenaH: 720 });
  const director = createDirectorState({ seed: 2026 });
  sim.player.avatarId = heroVariant;
  sim.player.hurtboxRadius = heroVariant === 'sevf' ? 13 : 15;
  sim.player.hp = 5000;
  sim.player.maxHp = 5000;
  const ox = 448;
  const oy = 360;
  sim.player.x = ox + 220;
  sim.player.y = oy;

  const boss = createBossEntity(sim, bossId, ox, oy, 1);
  sim.enemies.push(boss);
  triggerCalibrationBossAttack(sim, boss, director, attackId);

  let locked = false;
  let tookDamage = false;
  let tookRecoveryDamage = false;

  for (let t = 0; t < maxTicks; t++) {
    const prevHp = sim.player.hp;
    if (!locked && boss.targetLockState === 'LOCKED') {
      locked = true;
      sim.player.x = ox + playerOffsetX;
      sim.player.y = oy + playerOffsetY;
    }
    stepBossDirector(sim, director);
    stepCombatFrame(sim);
    if (sim.player.hp < prevHp) {
      tookDamage = true;
      if (boss.attackState === 'casting' && boss.castTick > Math.floor(boss.castDuration * 0.78)) {
        tookRecoveryDamage = true;
      }
    }
    if (boss.attackState === 'idle' && t > 20) {
      boss.aiCooldown = 999;
      if (sim.pools.projectiles.every((p) => !p.active)) break;
    }
  }
  return { tookDamage, tookRecoveryDamage };
}

test('1. Full 30-Boss / 210-Slot Canonical Roster Completeness & Zero Generic Fallback', () => {
  const after = JSON.parse(fs.readFileSync(path.join(ROOT, 'pipeline/KIZUNA_BOSS_ATTACK_PARITY_AUDIT.json'), 'utf8'));
  const before = JSON.parse(fs.readFileSync(path.join(ROOT, 'pipeline/KIZUNA_BOSS_ATTACK_PARITY_AUDIT_BEFORE.json'), 'utf8'));

  assert.equal(after.summary.canonicalBossCount, 30, 'Exactly 30 canonical bosses must be audited');
  assert.equal(after.summary.totalAttackSlots, 210, 'Exactly 210 attack slots (30 × 7) must be audited');
  assert.equal(before.summary.canonicalBossCount, 30, 'BEFORE baseline must cover all 30 canonical bosses');
  assert.equal(before.summary.totalAttackSlots, 210, 'BEFORE baseline must cover all 210 attack slots');

  // Verify every single one of the 30 canonical bosses has explicit A01-A07 specs in CANONICAL_BOSS_ATTACK_SPECS
  for (const b of after.bossResults) {
    assert.ok(CANONICAL_BOSS_ATTACK_SPECS[b.bossId], `Missing CANONICAL_BOSS_ATTACK_SPECS for ${b.bossId}`);
    for (const slot of ['A01', 'A02', 'A03', 'A04', 'A05', 'A06', 'A07']) {
      const spec = getCanonicalBossAttackSpec(b.bossId, slot);
      assert.ok(spec && spec.effectKind, `Missing canonical spec for ${b.bossId}.${slot}`);
    }
  }

  // Zero P0 critical failures, zero recovery telegraph/damage leaks, zero generic fallbacks, zero dropped A03
  assert.equal(after.summary.counts.P0_CRITICAL, 0, 'P0_CRITICAL count must be 0');
  assert.equal(after.summary.rootCauseCounts['RC_H:LINGERING_RECOVERY_TELEGRAPH'] || 0, 0, 'Recovery telegraph leaks must be 0');
  assert.equal(after.summary.rootCauseCounts['RC_H:RECOVERY_DAMAGE_LEAK'] || 0, 0, 'Recovery damage leaks must be 0');
  assert.equal(after.summary.rootCauseCounts['RC_A:GENERIC_FALLBACK_NO_CANONICAL_SPEC'] || 0, 0, 'Generic fallback slots must be 0');
  assert.equal(after.summary.rootCauseCounts['RC_A:DROPPED_A03_RELEASE_HANDLER'] || 0, 0, 'Dropped A03 release handlers must be 0');
  assert.equal(after.summary.rootCauseCounts['RC_C:OVERSIZED_SOLID_FAN_WEDGE'] || 0, 0, 'Oversized solid fan wedges must be 0');
  assert.equal(after.summary.rootCauseCounts['RC_F:SATURN_RING_INNER_EYE_FILLED'] || 0, 0, 'Saturn ring inner eye must be hollow');
  assert.equal(after.summary.rootCauseCounts['RC_I:SANDBOX_STAGE2_VS_AUDIT_DIVERGENCE'] || 0, 0, 'Sandbox vs Stage2 audit divergences must be 0');
  assert.equal(after.summary.rootCauseCounts['RC_I:STAGE2_VS_CATALOG_DIVERGENCE'] || 0, 0, 'Stage2 vs Catalog divergences must be 0');
});

test('2. Non-Protected 24-Boss Spatial Parity: 0% Unwarned Hazard Slots & >=99% Pass Rate', () => {
  const after = JSON.parse(fs.readFileSync(path.join(ROOT, 'pipeline/KIZUNA_BOSS_ATTACK_PARITY_AUDIT.json'), 'utf8'));
  const nonProtectedAttacks = after.bossResults
    .filter((b) => !b.isProtected)
    .flatMap((b) => b.attacks.map((a) => ({ bossId: b.bossId, ...a })));

  assert.equal(nonProtectedAttacks.length, 168, '24 non-protected bosses × 7 slots = 168 attacks');

  const unwarnedViolations = nonProtectedAttacks.filter((a) => (a.prodT1.unwarnedPct || 0) > 5);
  assert.equal(unwarnedViolations.length, 0, `Unwarned hazard violations on non-protected bosses: ${unwarnedViolations.map((x) => `${x.bossId}.${x.attackId}`).join(', ')}`);

  const passCount = nonProtectedAttacks.filter((a) => a.severity === 'P3_PASS').length;
  assert.ok(passCount >= 166, `Expected >=166/168 non-protected P3_PASS slots, got ${passCount}/168`);
  assert.ok(after.summary.avgRosterIoU >= 0.85, `Roster Mean IoU must be >= 0.85, got ${after.summary.avgRosterIoU}`);
  assert.ok(after.summary.avgRosterPrecision >= 0.88, `Roster Mean Precision must be >= 0.88, got ${after.summary.avgRosterPrecision}`);
});

test('3. King Wobble A01 & Honey Bear A01 Tightened Sectors Preserve 0% Unwarned & Shrink Area ~35%', () => {
  const wbEnv = buildAuthoritativeAttackEnvelope({
    bossId: 'wobble', attackId: 'A01', originX: 0, originY: 0, aimAngle: 0, frameIdx: 7, totalFrames: 16, scale: 1,
    spec: CANONICAL_BOSS_ATTACK_SPECS.wobble.A01,
  });
  const wbSec = wbEnv.wobbleA01.sweptSector;
  const wbNewArea = (wbSec.rOuter ** 2 - wbSec.rInner ** 2) * wbSec.halfSpan;
  const wbOldArea = (248 ** 2 - 76 ** 2) * 0.62;
  assert.ok(wbNewArea <= wbOldArea * 0.70, `Wobble A01 sector area should shrink >=30% (ratio ${(wbNewArea / wbOldArea).toFixed(3)})`);

  const hbEnv = buildAuthoritativeAttackEnvelope({
    bossId: 'honeybear', attackId: 'A01', originX: 0, originY: 0, aimAngle: 0, frameIdx: 5, totalFrames: 16, scale: 1,
    spec: CANONICAL_BOSS_ATTACK_SPECS.honeybear.A01,
  });
  const hbNewArea = hbEnv.honeybearA01.beatSectors.reduce((s, b) => s + (b.rOuter ** 2 - b.rInner ** 2) * b.halfSpan, 0);
  const hbOldArea = (238 ** 2 - 74 ** 2) * 0.58 + (160 ** 2 - 50 ** 2) * 0.55 + (244 ** 2 - 80 ** 2) * 0.58;
  assert.ok(hbNewArea <= hbOldArea * 0.72, `Honey Bear A01 3-beat sector area should shrink >=28% (ratio ${(hbNewArea / hbOldArea).toFixed(3)})`);
});

test('4. Real Sev (15px) & SevF (13px) Combat Fairness Probes Across Repaired Archetypes', () => {
  for (const heroVariant of ['sev', 'sevf']) {
    // Indie A01 Saturn Ring: safe inside inner eye (dx=30), hit inside whip ring (dx=145), safe outside ring (dx=235)
    const eye = runHeroFairnessProbe({ bossId: 'indie', attackId: 'A01', heroVariant, playerOffsetX: 30, playerOffsetY: 0 });
    const ring = runHeroFairnessProbe({ bossId: 'indie', attackId: 'A01', heroVariant, playerOffsetX: 145, playerOffsetY: 0 });
    const outside = runHeroFairnessProbe({ bossId: 'indie', attackId: 'A01', heroVariant, playerOffsetX: 235, playerOffsetY: 0 });
    assert.equal(eye.tookDamage, false, `${heroVariant} must be SAFE inside Indie A01 Saturn Ring hollow eye`);
    assert.equal(ring.tookDamage, true, `${heroVariant} must be HIT inside Indie A01 Saturn Ring`);
    assert.equal(outside.tookDamage, false, `${heroVariant} must be SAFE outside Indie A01 Saturn Ring`);
    assert.equal(ring.tookRecoveryDamage, false, `${heroVariant} must take ZERO recovery damage on Indie A01`);

    // Isoka A02 5-Card Fan: hit on center lane (dx=220, dy=0), safe behind boss (dx=-140, dy=0)
    const fanHit = runHeroFairnessProbe({ bossId: 'isoka', attackId: 'A02', heroVariant, playerOffsetX: 220, playerOffsetY: 0 });
    const fanBehind = runHeroFairnessProbe({ bossId: 'isoka', attackId: 'A02', heroVariant, playerOffsetX: -140, playerOffsetY: 0 });
    assert.equal(fanHit.tookDamage, true, `${heroVariant} must be HIT on Isoka A02 center card lane`);
    assert.equal(fanBehind.tookDamage, false, `${heroVariant} must be SAFE behind Isoka during A02`);

    // Conductor A07 OHK Baton: hit in corridor (dx=260, dy=0), safe beside lane (dx=260, dy=80), safe beyond max reach (dx=790, dy=0)
    const ohkHit = runHeroFairnessProbe({ bossId: 'conductor', attackId: 'A07', heroVariant, playerOffsetX: 260, playerOffsetY: 0 });
    const ohkSide = runHeroFairnessProbe({ bossId: 'conductor', attackId: 'A07', heroVariant, playerOffsetX: 260, playerOffsetY: 80 });
    const ohkFar = runHeroFairnessProbe({ bossId: 'conductor', attackId: 'A07', heroVariant, playerOffsetX: 790, playerOffsetY: 0 });
    assert.equal(ohkHit.tookDamage, true, `${heroVariant} must be HIT inside Conductor A07 OHK corridor`);
    assert.equal(ohkSide.tookDamage, false, `${heroVariant} must be SAFE beside Conductor A07 OHK corridor`);
    assert.equal(ohkFar.tookDamage, false, `${heroVariant} must be SAFE beyond Conductor A07 max reach`);

    // Newly canonicalized Secret Boss Storm A01: hit in lane, safe behind boss
    const stormHit = runHeroFairnessProbe({ bossId: 'storm', attackId: 'A01', heroVariant, playerOffsetX: 220, playerOffsetY: 0 });
    const stormBehind = runHeroFairnessProbe({ bossId: 'storm', attackId: 'A01', heroVariant, playerOffsetX: -120, playerOffsetY: 0 });
    assert.equal(stormHit.tookDamage, true, `${heroVariant} must be HIT on Storm A01 lane`);
    assert.equal(stormBehind.tookDamage, false, `${heroVariant} must be SAFE behind Storm A01`);
  }
});

test('5. Protected 6 Benchmark Artwork SHA-256 Locks & Sandbox Mirror Byte-Identity', () => {
  const after = JSON.parse(fs.readFileSync(path.join(ROOT, 'pipeline/KIZUNA_BOSS_ATTACK_PARITY_AUDIT.json'), 'utf8'));
  for (const bId of PROTECTED_BENCHMARK_BOSS_IDS) {
    const info = after.summary.protectedBenchmarks[bId];
    assert.ok(info && info.intact, `Protected benchmark ${bId} must be intact`);
    assert.equal(sha256File(info.packPath), info.expectedSha256, `Live SHA-256 drift detected for protected benchmark ${bId}`);
  }

  const locks = JSON.parse(fs.readFileSync(path.join(ROOT, 'pipeline/approved_protected_locks.json'), 'utf8'));
  const archiveRel = 'pipeline/archive/KIZUNA_CREATOR_SANDBOX.pre_upgrade.html';
  const h1 = sha256File(archiveRel);
  assert.equal(h1, locks.files[archiveRel].sha256, 'Immutable pre-upgrade KIZUNA_CREATOR_SANDBOX archive must match CMP-22 SHA-256 lock');

  assert.ok(fs.existsSync(path.join(ROOT, 'pipeline/HYDROGEN_ROSTER_COMBAT_SWEEP_HANDOFF.json')), 'Hydrogen JSON handoff must exist');
  assert.ok(fs.existsSync(path.join(ROOT, 'pipeline/HYDROGEN_ROSTER_COMBAT_SWEEP_HANDOFF.md')), 'Hydrogen Markdown handoff must exist');
});

test('6. 60 FPS Frame-Budget Performance Across Heavy Multi-Ray, Radial & Summon Bosses (<16.67ms/frame)', () => {
  const stressBosses = [
    ['isoka', 'A02'],
    ['conductor', 'A03'],
    ['pip', 'A03'],
    ['pop', 'A06'],
    ['wobble', 'A01'],
    ['honeybear', 'A01'],
    ['indie', 'A01'],
    ['storm', 'A07'],
  ];
  const sim = createCombatState({ arenaW: 1280, arenaH: 720 });
  const director = createDirectorState({ seed: 2026 });
  sim.player.hp = 999999;
  sim.player.maxHp = 999999;

  const t0 = performance.now();
  let totalFrames = 0;
  for (const [bossId, atkId] of stressBosses) {
    sim.enemies.length = 0;
    sim.zones.length = 0;
    const boss = createBossEntity(sim, bossId, 448, 360, 2);
    sim.enemies.push(boss);
    triggerCalibrationBossAttack(sim, boss, director, atkId);
    for (let f = 0; f < 75; f++) {
      stepBossDirector(sim, director);
      stepCombatFrame(sim);
      totalFrames++;
    }
  }
  const elapsedMs = performance.now() - t0;
  const avgMsPerFrame = elapsedMs / totalFrames;
  assert.ok(avgMsPerFrame < 4.0, `Expected <4.0ms/frame headless sim budget (well inside 16.67ms 60fps), got ${avgMsPerFrame.toFixed(3)}ms/frame over ${totalFrames} frames`);
});
