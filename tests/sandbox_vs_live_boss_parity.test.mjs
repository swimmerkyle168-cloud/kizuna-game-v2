import test from 'node:test';
import assert from 'node:assert/strict';

import {
  CANONICAL_BOSS_ATTACK_SPECS,
} from '../src/game/boss_attack_catalog.mjs';
import {
  createBossEntity,
  createDirectorState,
  getAvailableBossAttacks,
  isExcelSlotTbd,
  stepBossDirector,
  triggerCalibrationBossAttack,
} from '../src/game/boss_director.mjs';
import {
  createCombatState,
  stepCombatFrame,
} from '../src/game/combat_engine.mjs';
import { createSeededRng, EXCEL_TBD_BOSS_SLOTS } from '../src/game/contracts.mjs';

test('1. Pre-15 (Wave 2) and Post-15 (Wave 16) unlock A01-A06 while keeping A07 NG+ exclusive & EXCEL_SLOT_TBD deferred', () => {
  for (const level of [1, 2, 15, 16, 31]) {
    const ng0 = getAvailableBossAttacks('frost', level, 0);
    assert.deepEqual(ng0.unlockedIds, ['A01', 'A02', 'A03', 'A04', 'A05', 'A06']);
    assert.deepEqual(ng0.lockedIds, ['A07']);
    assert.equal(ng0.reasons.A07, 'LOCKED_NG_PLUS_ONLY');
  }

  const ng1 = getAvailableBossAttacks('frost', 2, 1);
  assert.deepEqual(ng1.unlockedIds, ['A01', 'A02', 'A03', 'A04', 'A05', 'A06', 'A07']);

  // EXCEL_SLOT_TBD rules remain strictly intact
  for (const bossId of Object.keys(EXCEL_TBD_BOSS_SLOTS)) {
    const avail = getAvailableBossAttacks(bossId, 20, 0);
    assert.ok(avail.unlockedIds.includes('A01'), `${bossId} A01 stays available`);
    for (const slot of ['A02', 'A03', 'A04', 'A05', 'A06', 'A07']) {
      if (isExcelSlotTbd(bossId, slot)) {
        assert.ok(!avail.unlockedIds.includes(slot), `${bossId}.${slot} stays deferred as EXCEL_SLOT_TBD`);
      }
    }
  }
  assert.ok(isExcelSlotTbd('indie', 'A06'));
  assert.ok(!getAvailableBossAttacks('indie', 16, 0).unlockedIds.includes('A06'));
});

test('2. Frost A04 (3-Gap Ice Barrier) matches Sandbox 224px radius, 3 un-telegraphed escape gaps, and wall pushout parity', () => {
  const a04Spec = CANONICAL_BOSS_ATTACK_SPECS.frost.A04;
  assert.equal(a04Spec.aoeR, 224);

  const state = createCombatState({ arenaW: 1280, arenaH: 720, rng: createSeededRng(104) });
  const director = createDirectorState({ seed: 104, wave: 2, ngPlusLevel: 0 });
  state.player.x = 640;
  state.player.y = 380;
  state.player.hp = 9999;
  state.player.maxHp = 9999;
  state.player.attackCooldownFrames = 9999;
  const boss = createBossEntity(state, 'frost', 400, 260, 2);
  state.enemies.push(boss);

  assert.ok(triggerCalibrationBossAttack(state, boss, director, 'A04'));

  const activeTeles = state.pools.hitboxes.filter((h) => h.active && h.bossId === 'frost' && h.attackId === 'A04');
  assert.equal(activeTeles.length, 3, 'A04 must spawn 3 segmented ring_arc telegraphs leaving 3 escape gaps');
  for (const hb of activeTeles) {
    assert.equal(hb.shape.kind, 'ring_arc');
    assert.equal(hb.shape.innerRadius, 206);
    assert.equal(hb.shape.outerRadius, 242);
    assert.ok(Math.abs(hb.shape.halfAngle - (Math.PI / 3 - 0.34)) < 0.001);
  }

  for (let f = 0; f < 55; f++) {
    stepCombatFrame(state, (st) => stepBossDirector(st, director));
  }

  const cage = state.zones.find((z) => z.kind === 'frost_barrier_cage');
  assert.ok(cage, 'Frost A04 must spawn frost_barrier_cage zone');
  assert.equal(cage.radius, 224);
  assert.equal(cage.rotSpeed, 0, 'A04 walls stay locked to telegraph escape gaps during active phase');
  assert.equal(cage.rotOffset, boss.frostA04RotOffset);

  // Test walking through Gap 0: no pushout, no SLOW
  const gapAngle = cage.rotOffset;
  state.player.x = cage.x + Math.cos(gapAngle) * 224;
  state.player.y = cage.y + Math.sin(gapAngle) * 224;
  state.player.slowFrames = 0;
  for (let f = 0; f < 20; f++) {
    cage.lifeFrames = 17;
    state.player.x = cage.x + Math.cos(gapAngle) * 224;
    state.player.y = cage.y + Math.sin(gapAngle) * 224;
    stepCombatFrame(state, (st) => stepBossDirector(st, director));
    const curR = Math.hypot(state.player.x - cage.x, state.player.y - cage.y);
    assert.ok(Math.abs(curR - 224) < 12, 'Escape gap must allow passage without wall pushout');
  }
  assert.equal(state.player.slowFrames || 0, 0, 'Escape gap must apply zero SLOW');

  // Test hitting solid wall arc midpoint: enforces pushout + SLOW on % 18 === 0
  const wallAngle = cage.rotOffset + Math.PI / 3;
  state.player.x = cage.x + Math.cos(wallAngle) * 220;
  state.player.y = cage.y + Math.sin(wallAngle) * 220;
  cage.lifeFrames = 35;
  stepCombatFrame(state, (st) => stepBossDirector(st, director));
  const pushedR = Math.hypot(state.player.x - cage.x, state.player.y - cage.y);
  assert.ok(pushedR < 205, `Solid wall should push trapped player inward (${pushedR.toFixed(1)})`);
  assert.ok((state.player.slowFrames || 0) > 0, 'Solid wall hit applies SLOW');
});

test('3. Frost A05 (Blizzard) matches Sandbox 186px radius, 10s (600f) non-channeling zone, and CHILL', () => {
  const a05Spec = CANONICAL_BOSS_ATTACK_SPECS.frost.A05;
  assert.equal(a05Spec.aoeR, 186);

  const state = createCombatState({ arenaW: 1280, arenaH: 720, rng: createSeededRng(105) });
  const director = createDirectorState({ seed: 105, wave: 2, ngPlusLevel: 0 });
  state.player.x = 760;
  state.player.y = 400;
  state.player.hp = 9999;
  state.player.maxHp = 9999;
  state.player.attackCooldownFrames = 9999;
  const boss = createBossEntity(state, 'frost', 420, 260, 2);
  state.enemies.push(boss);

  assert.ok(triggerCalibrationBossAttack(state, boss, director, 'A05'));
  const tele = state.pools.hitboxes.find((h) => h.active && h.bossId === 'frost' && h.attackId === 'A05');
  assert.equal(tele.shape.kind, 'circle');
  assert.equal(tele.shape.radius, 186);

  for (let f = 0; f < 80; f++) {
    stepCombatFrame(state, (st) => stepBossDirector(st, director));
  }

  const bliz = state.zones.find((z) => z.kind === 'frost_blizzard');
  assert.ok(bliz, 'Frost A05 spawns frost_blizzard zone');
  assert.equal(bliz.radius, 186);
  assert.equal(bliz.maxLifeFrames, 600, 'Blizzard lasts 10s (600 frames)');
  assert.equal(boss.attackState, 'idle', 'Frost finishes cast and stops channeling while Blizzard persists');

  // Stand inside Blizzard to verify CHILL status
  state.player.x = bliz.x;
  state.player.y = bliz.y;
  state.player.chillFrames = 0;
  state.player.invulnFrames = 0;
  state.player.grazeInvulnFrames = 0;
  for (let f = 0; f < 32; f++) {
    stepCombatFrame(state, (st) => stepBossDirector(st, director));
  }
  assert.ok((state.player.chillFrames || 0) > 0, 'Blizzard applies CHILL to player');
});

test('4. Frost A06 (5-Spike Ice Line) matches Sandbox 460px line, exact 5 telegraph->zone coordinates, blocking & CHILL', () => {
  const a06Spec = CANONICAL_BOSS_ATTACK_SPECS.frost.A06;
  assert.equal(a06Spec.rangePx, 460);
  assert.equal(a06Spec.aoeR, 32);

  const state = createCombatState({ arenaW: 1280, arenaH: 720, rng: createSeededRng(106) });
  const director = createDirectorState({ seed: 106, wave: 2, ngPlusLevel: 0 });
  state.player.x = 760;
  state.player.y = 320;
  state.player.hp = 9999;
  state.player.maxHp = 9999;
  state.player.attackCooldownFrames = 9999;
  const boss = createBossEntity(state, 'frost', 360, 320, 2);
  state.enemies.push(boss);

  assert.ok(triggerCalibrationBossAttack(state, boss, director, 'A06'));
  const teles = state.pools.hitboxes
    .filter((h) => h.active && h.bossId === 'frost' && h.attackId === 'A06')
    .sort((a, b) => (a.spireStep || 0) - (b.spireStep || 0));
  assert.equal(teles.length, 5, 'A06 must spawn 5 individual spire circle telegraphs');

  // Step until lock completes and capture locked telegraph coordinates
  for (let f = 0; f < 30; f++) {
    stepCombatFrame(state, (st) => stepBossDirector(st, director));
  }
  const lockedCoords = teles.map((h) => ({ x: h.shape.x, y: h.shape.y }));
  for (let n = 1; n <= 5; n++) {
    const expectedD = 52 + (460 - 52) * (n / 5);
    const actualD = Math.hypot(lockedCoords[n - 1].x - boss.x, lockedCoords[n - 1].y - boss.y);
    assert.ok(Math.abs(actualD - expectedD) < 3, `Spire ${n} telegraph distance ${actualD.toFixed(1)} vs ${expectedD.toFixed(1)}`);
  }

  // Step past castFireTick so all 5 spire zones spawn
  for (let f = 0; f < 25; f++) {
    stepCombatFrame(state, (st) => stepBossDirector(st, director));
  }
  const spires = state.zones
    .filter((z) => z.kind === 'frost_ice_spire')
    .sort((a, b) => (a.spireIndex || 0) - (b.spireIndex || 0));
  assert.equal(spires.length, 5, 'A06 spawns 5 frost_ice_spire zones');

  for (let i = 0; i < 5; i++) {
    assert.equal(spires[i].maxLifeFrames, 600);
    assert.equal(spires[i].blocksMovement, true);
    assert.ok(Math.hypot(spires[i].x - lockedCoords[i].x, spires[i].y - lockedCoords[i].y) < 1,
      `Spire ${i + 1} zone must spawn at exact locked telegraph center`);
  }

  // Move player onto spire 1 after warmup and verify movement pushout + CHILL
  for (let f = 0; f < 36; f++) {
    stepCombatFrame(state, (st) => stepBossDirector(st, director));
  }
  state.player.x = spires[0].x + 5;
  state.player.y = spires[0].y;
  state.player.chillFrames = 0;
  state.player.invulnFrames = 0;
  state.player.grazeInvulnFrames = 0;
  spires[0].lifeFrames = 33;
  stepCombatFrame(state, (st) => stepBossDirector(st, director));
  const sep = Math.hypot(state.player.x - spires[0].x, state.player.y - spires[0].y);
  assert.ok(sep >= spires[0].radius, `Spire must physically push out player (sep=${sep.toFixed(1)}, r=${spires[0].radius})`);
  assert.ok((state.player.chillFrames || 0) > 0, 'Spire collision applies CHILL');
});

test('5. Dreadnot A03 thin beam halfW matches Sandbox 16px', () => {
  assert.equal(CANONICAL_BOSS_ATTACK_SPECS.dreadnot.A03.halfW, 16);
});
