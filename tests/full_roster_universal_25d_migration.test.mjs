import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

import {
  createCombatState,
  stepCombatFrame,
  isPlayerMeleeWeapon,
} from '../src/game/combat_engine.mjs';
import {
  createDirectorState,
  createBossEntity,
  createMobEntity,
  stepBossDirector,
  triggerCalibrationBossAttack,
} from '../src/game/boss_director.mjs';
import {
  ATTACK_RESOLUTION,
  BODY_TARGET_SOCKETS,
  PROTECTED_BENCHMARK_BOSS_IDS,
  resolveEntity25DSpatialBody,
  evaluateUniversal25DContact,
} from '../src/game/attack_spatial_contract.mjs';

const ROOT = process.cwd();

function sha256File(relPath) {
  return crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, relPath))).digest('hex');
}

function runShowcaseSim({ bossId, attackId, heroBase = 'sev', targetOffsetX = 180, targetOffsetY = 0, targetBaseZ = 0, moveAfterLock = false, maxFrames = 90 }) {
  const sim = createCombatState({ arenaW: 1440, arenaH: 900, heroBase });
  const director = createDirectorState({ seed: 2026, wave: 1 });
  sim.player.x = 420 + (moveAfterLock ? 180 : targetOffsetX);
  sim.player.y = 450 + (moveAfterLock ? 0 : targetOffsetY);
  sim.player.baseZ = targetBaseZ;
  sim.player.hurtboxRadius = heroBase === 'sevf' ? 14.5 : 15;
  sim.player.hp = 5000;
  sim.player.maxHp = 5000;
  sim.player.attackCooldownFrames = 99999;
  sim.player.signatureCooldownFrames = 99999;
  if (sim.input) sim.input.autoFire = false;

  const boss = createBossEntity(sim, bossId, 420, 450, 1);
  sim.enemies.push(boss);
  const triggered = triggerCalibrationBossAttack(sim, boss, director, attackId);
  assert.ok(triggered, `${bossId}.${attackId} failed to trigger`);

  const startX = boss.x;
  const startY = boss.y;
  let maxDisp = 0;
  let hitCount = 0;
  let hitOnWindup = false;
  let hitOnRecovery = false;
  const observedResolutions = new Set();
  const observedSockets = new Set();
  const observedContactSources = new Set();
  const observedBeats = new Set();
  let sawActiveShapeKind = null;
  let sawRecoveryActiveHb = false;

  let movedAfterLock = false;
  for (let f = 0; f < maxFrames; f++) {
    const prevHp = sim.player.hp;
    sim.player.invulnFrames = 0;
    sim.player.attackCooldownFrames = 99999;
    sim.player.signatureCooldownFrames = 99999;
    if (moveAfterLock && !movedAfterLock && boss.targetLockState === 'LOCKED') {
      movedAfterLock = true;
      sim.player.x = 420 + targetOffsetX;
      sim.player.y = 450 + targetOffsetY;
    }
    stepCombatFrame(sim, (st) => stepBossDirector(st, director));

    const disp = Math.hypot(boss.x - startX, boss.y - startY);
    if (disp > maxDisp) maxDisp = disp;

    const activeEnemyHbs = sim.pools.hitboxes.filter((h) => h.active && h.owner === 'enemy');
    for (const hb of activeEnemyHbs) {
      if (hb.resolution) observedResolutions.add(hb.resolution);
      if (hb.targetSocket) observedSockets.add(hb.targetSocket);
      if (hb.contactSource) observedContactSources.add(hb.contactSource);
      if (hb.phase === 'active') sawActiveShapeKind = hb.shape.kind;
      if (hb.honeybearA01?.beatIndex > 0) observedBeats.add(`${hb.honeybearA01.beatIndex}:${hb.honeybearA01.strikerType}`);
    }
    if (boss.notifyState?.phase === 'RECOVERY' && activeEnemyHbs.length > 0) {
      sawRecoveryActiveHb = true;
    }

    if (sim.player.hp < prevHp) {
      hitCount++;
      if (boss.notifyState?.phase === 'WINDUP') hitOnWindup = true;
      // Only flag recovery melee damage when an active melee hitbox still exists during recovery
      if (boss.notifyState?.phase === 'RECOVERY' && activeEnemyHbs.length > 0) hitOnRecovery = true;
    }
    if (boss.attackState === 'idle' && f > 20) {
      boss.aiCooldown = 999;
      if (sim.pools.projectiles.every((p) => !p.active)) break;
    }
  }

  return {
    maxDisp,
    hitCount,
    hitOnWindup,
    hitOnRecovery,
    sawActiveShapeKind,
    sawRecoveryActiveHb,
    observedResolutions: [...observedResolutions],
    observedSockets: [...observedSockets],
    observedContactSources: [...observedContactSources],
    observedBeats: [...observedBeats],
  };
}

test('1. Actual Production Runtime Call Path Verification (KIZUNA.html + KIZUNA_COLD_REVIEW.html)', () => {
  const prodHtml = fs.readFileSync(path.join(ROOT, 'KIZUNA.html'), 'utf8');
  assert.ok(/stepCombatFrame\(\s*combat\b/.test(prodHtml) && prodHtml.includes('stepBossDirector(st, director)'), 'KIZUNA.html must run stepBossDirector inside stepCombatFrame');
  assert.ok(prodHtml.includes("renderArenaFrame("), 'KIZUNA.html must render via arena_renderer.mjs');

  const reviewHtml = fs.readFileSync(path.join(ROOT, 'KIZUNA_COLD_REVIEW.html'), 'utf8');
  for (const key of ['ronin_a01', 'king_wobble', 'honeybear', 'brinebeard']) {
    assert.ok(reviewHtml.includes(key), `KIZUNA_COLD_REVIEW.html must expose ${key} in 4-benchmark playback deck`);
  }
});

test('2. Showcase Benchmark 1 — Ronin A01 (2.5D Swept Katana Blade, Torso Aim, Overhead/Lateral/Recovery Clearance)', () => {
  for (const heroBase of ['sev', 'sevf']) {
    const hitTorso = runShowcaseSim({ bossId: 'ronin', attackId: 'A01', heroBase, targetOffsetX: 195, targetOffsetY: 0, targetBaseZ: 0 });
    assert.ok(hitTorso.hitCount >= 1, `Ronin A01 must hit ${heroBase} torso in swept blade lane`);
    assert.equal(hitTorso.hitOnWindup, false, `Ronin A01 must NEVER hit ${heroBase} on windup`);
    assert.equal(hitTorso.hitOnRecovery, false, `Ronin A01 must NEVER hit ${heroBase} on recovery`);
    assert.equal(hitTorso.sawActiveShapeKind, 'swept_multi_capsule', 'Ronin A01 active hitbox must be physical swept_multi_capsule');
    assert.ok(hitTorso.observedResolutions.includes(ATTACK_RESOLUTION.SWEPT_MELEE));
    assert.ok(hitTorso.observedSockets.includes(BODY_TARGET_SOCKETS.TORSO));
    assert.ok(hitTorso.observedContactSources.includes('KATANA_BLADE'));

    const lateralSafe = runShowcaseSim({ bossId: 'ronin', attackId: 'A01', heroBase, targetOffsetX: 195, targetOffsetY: 95, targetBaseZ: 0, moveAfterLock: true });
    assert.equal(lateralSafe.hitCount, 0, `Ronin A01 must miss ${heroBase} outside lateral blade width`);

    const flyingSafe = runShowcaseSim({ bossId: 'ronin', attackId: 'A01', heroBase, targetOffsetX: 195, targetOffsetY: 0, targetBaseZ: 140 });
    assert.equal(flyingSafe.hitCount, 0, `Ronin A01 waist-level blade must pass below high-flying ${heroBase}`);
  }
});

test('3. Showcase Benchmark 2 — King Wobble A01 (Hammer-Head Swept Contact, Body Displacement, Recovery Cleared)', () => {
  for (const heroBase of ['sev', 'sevf']) {
    const hitHead = runShowcaseSim({ bossId: 'wobble', attackId: 'A01', heroBase, targetOffsetX: 210, targetOffsetY: 0 });
    assert.ok(hitHead.hitCount >= 1, `King Wobble A01 hammer head must hit ${heroBase}`);
    assert.equal(hitHead.hitOnWindup, false, `King Wobble A01 must not hit ${heroBase} on windup`);
    assert.equal(hitHead.hitOnRecovery, false, `King Wobble A01 must not hit ${heroBase} on recovery`);
    assert.ok(hitHead.maxDisp >= 45, `King Wobble A01 must execute physical forward body displacement (got ${hitHead.maxDisp.toFixed(1)}px)`);
    assert.ok(hitHead.observedResolutions.includes(ATTACK_RESOLUTION.SWEPT_MELEE));
    assert.ok(hitHead.observedSockets.includes(BODY_TARGET_SOCKETS.TORSO));
    assert.ok(hitHead.observedContactSources.includes('HAMMER_HEAD'));

    const farSafe = runShowcaseSim({ bossId: 'wobble', attackId: 'A01', heroBase, targetOffsetX: 330, targetOffsetY: 0 });
    assert.equal(farSafe.hitCount, 0, `King Wobble A01 must miss ${heroBase} beyond tightened hammer-head arc`);
  }
});

test('4. Showcase Benchmark 3 — Honey Bear A01 (All 3 Physical Beats: Mace -> Claw -> Mace, Lunge Displacement, Recovery Cleared)', () => {
  for (const heroBase of ['sev', 'sevf']) {
    const simRes = runShowcaseSim({ bossId: 'honeybear', attackId: 'A01', heroBase, targetOffsetX: 185, targetOffsetY: 0, maxFrames: 110 });
    assert.ok(simRes.hitCount >= 1, `Honey Bear A01 must hit ${heroBase} in forward lunge path`);
    assert.equal(simRes.hitOnWindup, false, `Honey Bear A01 must not hit ${heroBase} on windup`);
    assert.equal(simRes.hitOnRecovery, false, `Honey Bear A01 must not hit ${heroBase} on recovery`);
    assert.ok(simRes.maxDisp >= 95, `Honey Bear A01 must execute 3-step forward lunge displacement (got ${simRes.maxDisp.toFixed(1)}px)`);
    assert.ok(simRes.observedResolutions.includes(ATTACK_RESOLUTION.SWEPT_MELEE));
    assert.ok(simRes.observedSockets.includes(BODY_TARGET_SOCKETS.TORSO));
    assert.ok(simRes.observedBeats.includes('1:BEEHIVE_MACE_R'), 'Honey Bear A01 must execute Beat 1 Beehive Mace');
    assert.ok(simRes.observedBeats.includes('2:BEAR_CLAW_L'), 'Honey Bear A01 must execute Beat 2 Bear Claw');
    assert.ok(simRes.observedBeats.includes('3:BEEHIVE_MACE_R'), 'Honey Bear A01 must execute Beat 3 Beehive Mace');
  }
});

test('5. Showcase Benchmark 4 — Captain Brinebeard A01 Regression Check (Body Charge, Fist Reach, Protected SHA-256)', () => {
  for (const heroBase of ['sev', 'sevf']) {
    const hitRush = runShowcaseSim({ bossId: 'brinebeard', attackId: 'A01', heroBase, targetOffsetX: 175, targetOffsetY: 0 });
    assert.ok(hitRush.hitCount >= 1, `Brinebeard A01 iron-fist rush must hit ${heroBase}`);
    assert.ok(hitRush.maxDisp >= 40, `Brinebeard A01 must retain forward body rush (got ${hitRush.maxDisp.toFixed(1)}px)`);
    assert.ok(hitRush.observedResolutions.includes(ATTACK_RESOLUTION.SWEPT_MELEE));
    assert.ok(hitRush.observedSockets.includes(BODY_TARGET_SOCKETS.TORSO));
    assert.ok(hitRush.observedContactSources.includes('IRON_GAUNTLET_FIST'));

    const sideSafe = runShowcaseSim({ bossId: 'brinebeard', attackId: 'A01', heroBase, targetOffsetX: 175, targetOffsetY: 115, moveAfterLock: true });
    assert.equal(sideSafe.hitCount, 0, `Brinebeard A01 must miss ${heroBase} outside fist corridor`);
  }
});

test('6. Player Melee (SWEPT_MELEE + Zero Double-Hit Dedup) & Ranged (PROJECTILE) Across Sev, SevF, Werewolf & Flying Z-Clearance', () => {
  assert.equal(isPlayerMeleeWeapon('Sword', 'base'), true);
  assert.equal(isPlayerMeleeWeapon('Katana', 'base'), true);
  assert.equal(isPlayerMeleeWeapon('Bow', 'base'), false);
  assert.equal(isPlayerMeleeWeapon('Staff', 'base'), false);
  assert.equal(isPlayerMeleeWeapon('Bow', 'werewolf'), true, 'Werewolf transformation must use SWEPT_MELEE claws');

  for (const heroBase of ['sev', 'sevf']) {
    const sim = createCombatState({ arenaW: 1280, arenaH: 720, heroBase });
    sim.player.x = 400;
    sim.player.y = 360;
    sim.player.aimAngle = 0;
    sim.input.useCursorAim = false;
    sim.player.equipped = { ...(sim.player.equipped || {}), rightArm: { id: 'test_sword', name: 'Test Sword', slot: 'rightArm', weaponType: 'Sword', baseDmgMin: 12, baseDmgMax: 18 } };
    sim.player.stats.weaponType = 'Sword';
    sim.player.stats.critChancePct = 0;
    sim.player.stats.deadlyStrikePct = 0;
    sim.player.attackCooldownFrames = 0;
    sim.player.signatureCooldownFrames = 99999;
    sim.input.fire = true;
    sim.input.autoFire = true;

    const closeMob = createMobEntity(sim, 'mob_shambler', 470, 360, 1);
    closeMob.hp = 500;
    closeMob.maxHp = 500;
    const flyingMob = createMobEntity(sim, 'mob_wisp', 470, 360, 1);
    flyingMob.hp = 500;
    flyingMob.maxHp = 500;
    flyingMob.baseZ = 165;
    sim.enemies.push(closeMob, flyingMob);

    const initialCloseHp = closeMob.hp;
    let damageTicks = 0;
    stepCombatFrame(sim);
    if (closeMob.hp < initialCloseHp) damageTicks++;
    const playerHb = sim.pools.hitboxes.find((h) => h.active && h.owner === 'player');
    assert.ok(playerHb, `${heroBase} Sword must spawn active SWEPT_MELEE hitbox`);
    assert.equal(playerHb.resolution, ATTACK_RESOLUTION.SWEPT_MELEE);
    assert.equal(playerHb.targetSocket, BODY_TARGET_SOCKETS.TORSO);
    assert.equal(playerHb.shape.kind, 'swept_multi_capsule');
    assert.ok(typeof playerHb.shape.elevationZ === 'number', 'Player melee hitbox must carry numeric elevationZ');

    // Step 12 frames with no second swing: closeMob must be hit ONCE (zero double-hit from trailing wave!) and flyingMob must be untouched!
    sim.input.fire = false;
    sim.input.autoFire = false;
    for (let f = 0; f < 12; f++) {
      const prev = closeMob.hp;
      stepCombatFrame(sim);
      if (closeMob.hp < prev) damageTicks++;
    }
    assert.equal(damageTicks, 1, `${heroBase} melee swing + trailing wave must hit close target exactly ONCE (got ${damageTicks})`);
    assert.equal(flyingMob.hp, 500, `${heroBase} ground-level melee must pass below high-flying mob (baseZ=165)`);
  }

  // Ranged weapon (Bow) must emit ONLY PROJECTILE (no melee hitbox)
  const rSim = createCombatState({ arenaW: 1280, arenaH: 720, heroBase: 'sevf' });
  rSim.player.stats.weaponType = 'Bow';
  rSim.player.attackCooldownFrames = 0;
  rSim.player.signatureCooldownFrames = 99999;
  rSim.player.aimAngle = 0;
  rSim.input.useCursorAim = false;
  rSim.input.fire = true;
  rSim.input.autoFire = true;
  rSim.enemies.push(createMobEntity(rSim, 'mob_shambler', rSim.player.x + 120, rSim.player.y, 1));
  stepCombatFrame(rSim);
  const rangedHb = rSim.pools.hitboxes.find((h) => h.active && h.owner === 'player');
  const rangedPr = rSim.pools.projectiles.find((p) => p.active && p.owner === 'player' && p.kind === 'weapon');
  assert.equal(rangedHb, undefined, 'Bow must NOT spawn a melee hitbox');
  assert.ok(rangedPr, 'Bow must spawn a player projectile');
  assert.equal(rangedPr.resolution, ATTACK_RESOLUTION.PROJECTILE);
  assert.ok(typeof rangedPr.elevationZ === 'number');
});

test('7. Ordinary Mob, Elite & Summon Melee (TARGETED_MELEE) + Ranged Mob (PROJECTILE) Live Execution', () => {
  const sim = createCombatState({ arenaW: 1280, arenaH: 720, heroBase: 'sev' });
  const director = createDirectorState({ seed: 2026, wave: 3 });
  sim.player.x = 500;
  sim.player.y = 360;
  sim.player.hp = 1000;
  sim.player.maxHp = 1000;
  sim.input.autoFire = false;

  const mob = createMobEntity(sim, 'mob_shambler', 525, 360, 1);
  mob.aiCooldown = 0;
  const rangedMob = createMobEntity(sim, 'mob_wisp', 720, 360, 1);
  rangedMob.ranged = true;
  rangedMob.aiCooldown = 0;
  sim.enemies.push(mob, rangedMob);

  let sawTargetedMeleeHb = false;
  let sawRangedProj = false;
  let playerDamaged = false;
  for (let f = 0; f < 24; f++) {
    const prevHp = sim.player.hp;
    stepCombatFrame(sim, (st) => stepBossDirector(st, director));
    if (sim.player.hp < prevHp) playerDamaged = true;
    const mHb = sim.pools.hitboxes.find((h) => h.active && h.sourceEntityId === mob.id);
    if (mHb && mHb.resolution === ATTACK_RESOLUTION.TARGETED_MELEE && mHb.targetSocket === BODY_TARGET_SOCKETS.TORSO) {
      sawTargetedMeleeHb = true;
    }
    const rPr = sim.pools.projectiles.find((p) => p.active && p.owner === 'enemy' && p.kind === 'mob_shot');
    if (rPr && rPr.resolution === ATTACK_RESOLUTION.PROJECTILE && typeof rPr.elevationZ === 'number') {
      sawRangedProj = true;
    }
  }
  assert.equal(sawTargetedMeleeHb, true, 'Ordinary melee mob must spawn TARGETED_MELEE hitbox with TORSO socket');
  assert.equal(sawRangedProj, true, 'Ranged mob must spawn 2.5D PROJECTILE with numeric elevationZ');
  assert.equal(playerDamaged, true, 'Ordinary melee mob TARGETED_MELEE must damage player in front within combat reach');

  // Verify facing cone & Z-band clearance on TARGETED_MELEE
  const behindRes = evaluateUniversal25DContact({
    resolution: ATTACK_RESOLUTION.TARGETED_MELEE,
    activePhase: true,
    damagePointReached: true,
    attacker: { kind: 'mob', x: 500, y: 360 },
    target: { kind: 'sev', x: 470, y: 360 },
    aimAngle: 0, // facing East while target is West (behind)
    combatReachPx: 45,
    weaponElevationZ: 44,
    weaponStrikeThicknessZ: 42,
  });
  assert.equal(behindRes.hit, false);
  assert.equal(behindRes.rejectionReason, 'OUT_OF_FACING');
});

test('8. Full 210-Slot Boss Roster 2.5D Migration & Protected SHA-256 Lock Audit', () => {
  const audit = JSON.parse(fs.readFileSync(path.join(ROOT, 'pipeline/KIZUNA_BOSS_ATTACK_PARITY_AUDIT.json'), 'utf8'));
  assert.equal(audit.summary.canonicalBossCount, 30);
  assert.equal(audit.summary.totalAttackSlots, 210);
  assert.equal(audit.summary.migratedAttackCount, 210, 'All 210 canonical boss attacks must be migrated onto universal 2.5D engine');
  assert.equal(audit.summary.unmigratedAttackCount, 0, 'Unmigrated attack count must be 0');
  assert.equal(audit.summary.counts.P0_CRITICAL, 0, 'P0 critical count must be 0');
  assert.equal(audit.summary.timingErrorSlots, 0, 'Timing error slots must be 0');
  assert.equal(audit.summary.missingVisualAssetSlots, 0, 'Missing visual asset slots must be 0');

  const rb = audit.summary.resolutionBreakdown;
  assert.equal(rb.SWEPT_MELEE + rb.PROJECTILE + rb.GROUND_AOE + rb.PERSISTENT_FIELD + rb.TARGETED_MELEE, 210);

  for (const bId of PROTECTED_BENCHMARK_BOSS_IDS) {
    const info = audit.summary.protectedBenchmarks[bId];
    assert.ok(info?.intact, `Protected benchmark ${bId} must be intact`);
    assert.equal(sha256File(info.packPath), info.expectedSha256, `Protected benchmark ${bId} SHA-256 must not drift`);
  }
});

test('9. 60 Hz Performance Benchmark & Memory Budget Contract (Heavy Multi-Boss + Mobs + Player Melee)', () => {
  const sim = createCombatState({ arenaW: 1280, arenaH: 720, heroBase: 'sev' });
  const director = createDirectorState({ seed: 2026, wave: 12 });
  sim.player.hp = 999999;
  sim.player.maxHp = 999999;
  sim.input.autoFire = true;

  // Spawn 2 bosses + 12 mobs + active player melee simultaneously
  const b1 = createBossEntity(sim, 'ronin', 420, 320, 1);
  const b2 = createBossEntity(sim, 'honeybear', 820, 400, 1);
  sim.enemies.push(b1, b2);
  for (let i = 0; i < 12; i++) {
    const m = createMobEntity(sim, i % 2 === 0 ? 'mob_shambler' : 'mob_wisp', 300 + i * 55, 220 + (i % 3) * 110, 1);
    m.ranged = i % 2 === 1;
    sim.enemies.push(m);
  }
  triggerCalibrationBossAttack(sim, b1, director, 'A01');
  triggerCalibrationBossAttack(sim, b2, director, 'A01');

  const frames = 300;
  const t0 = performance.now();
  for (let f = 0; f < frames; f++) {
    stepCombatFrame(sim, (st) => stepBossDirector(st, director));
  }
  const elapsedMs = performance.now() - t0;
  const avgMs = elapsedMs / frames;
  assert.ok(avgMs < 4.0, `Expected <4.0ms/frame headless sim budget (60 Hz target 16.67ms), got ${avgMs.toFixed(3)}ms/frame`);

  // Verify PSP-2000/3000 24 MiB / 256 bitmap cache contract remains wired in kpack_streamer.mjs
  const streamerSrc = fs.readFileSync(path.join(ROOT, 'src/game/kpack_streamer.mjs'), 'utf8');
  assert.ok(streamerSrc.includes('PSP_MEMORY_BUDGET_BYTES.KPACK_AND_UNDERLAY_LRU_BYTES') && streamerSrc.includes('PSP_MEMORY_BUDGET_BYTES.KPACK_MAX_BITMAPS'), 'kpack_streamer.mjs must enforce PSP_MEMORY_BUDGET_BYTES 24 MiB / 256 bitmap cache budget');
});
