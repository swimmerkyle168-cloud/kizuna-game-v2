/**
 * P0 Verification Suite: 1 Drop Skill + 2 Item Attacks + 3 Signature Spells
 * Covers:
 *  - Independent cooldown timers across all 6 concurrent offensive channels
 *  - Duplicate Signature Spell ID slot-isolation rule
 *  - Unequipping 1 of 3 Signature items stops ONLY that slot
 *  - Unslotted base Drop Skill + dual-slot fusions (SPLIT+RAPID, TRI+HOMING)
 *  - Per-channel element, star multiplier monotonicity (0 < 1 < 2), and NG+1..NG+5 viability
 *  - Hard 256/256 partition of POOL_PROJECTILES_MAX = 512 (both combat_engine & SoA pool)
 *  - Elemental Aura Reactions triggered under 6-channel spam
 *  - Zero NaN, zero pool corruption, deterministic 600-frame FNV-1a replay hash
 *  - Layer 10 visual hierarchy & pure-ASCII (zero ctx.arc / shadowBlur) check
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  ENGINE_CONSTANTS,
  createSeededRng,
  calcSignatureStarMultiplier,
  calcNgAutoWeaponScale,
} from '../src/game/contracts.mjs';
import {
  createCombatState,
  calcD2BreakpointPeriodFrames,
  spawnProjectile,
  executeDropSkillRelease,
  triggerSignatureSpell,
  stepCombatFrame,
} from '../src/game/combat_engine.mjs';
import {
  createDirectorState,
  spawnWaveEncounter,
  stepBossDirector,
} from '../src/game/boss_director.mjs';
import {
  createStarterEconomy,
  applyLoadoutToPlayer,
  applyStarUpgrade,
  rollItemStats,
} from '../src/game/loot_economy.mjs';
import { MASTER_233_ITEMS_CATALOG } from '../src/shared/kizuna_items_db_233.mjs';
import { createSoaProjectilePool } from '../src/engine/lean_primitives.mjs';

function findCanonicalItem(id) {
  const tpl = MASTER_233_ITEMS_CATALOG.find((it) => it.id === id);
  assert.ok(tpl, `Canonical item '${id}' must exist in 233 catalog`);
  return tpl;
}

function buildSixChannelLoadout(seed = 2026) {
  const rng = createSeededRng(seed);
  const econ = createStarterEconomy(rng);
  const neck = applyStarUpgrade(rollItemStats(findCanonicalItem('emberheartpendant'), rng), 0); // 0★ fire
  const left = applyStarUpgrade(rollItemStats(findCanonicalItem('frostbow'), rng), 1);          // 1★ ice Crossbow
  const right = applyStarUpgrade(rollItemStats(findCanonicalItem('stormjavelin'), rng), 2);     // 2★ lightning Javelin
  econ.equipped.neck = neck;
  econ.equipped.leftArm = left;
  econ.equipped.rightArm = right;
  return { econ, neck, left, right };
}

function computeRunHash(state) {
  let h = 2166136261 >>> 0;
  const mix = (n) => {
    const v = Math.round((Number(n) || 0) * 100) | 0;
    h ^= v & 0xffff;
    h = Math.imul(h, 16777619) >>> 0;
  };
  mix(state.tick);
  mix(state.player.x);
  mix(state.player.y);
  mix(state.player.autoSignaturesCast);
  mix(state.totalPlayerProjectilesSpawned);
  mix(state.totalEnemyProjectilesSpawned);
  const c = state.channelFireCounts;
  mix(c.dropSkill); mix(c.item1); mix(c.item2);
  mix(c.sig1); mix(c.sig2); mix(c.sig3);
  mix(state.enemies[0]?.hp || 0);
  return h.toString(16).padStart(8, '0');
}

function runSixChannel600Frames(seed = 4201, ngPlus = 0, slotA = 'SPLIT', slotB = 'RAPID') {
  const rng = createSeededRng(seed);
  const state = createCombatState({ rng, ngPlus, seed });
  const dir = createDirectorState();
  const { econ } = buildSixChannelLoadout(seed + 7);
  const resolved = applyLoadoutToPlayer(state.player, econ);

  spawnWaveEncounter(state, dir, 2); // Wave 2 = Frost boss encounter
  const boss = state.enemies[0];
  boss.maxHp = 250000;
  boss.hp = 250000;
  state.player.x = boss.x - 240;
  state.player.y = boss.y + 40;
  state.player.hp = 9999;
  state.player.maxHp = 9999;
  state.player.invulnFrames = 9999;

  // Equip Kirby 64 dual-slot Drop Skill fusion
  state.player.dropSkillSlotA = slotA;
  state.player.dropSkillSlotB = slotB;
  state.player.dropSlots = [slotA, slotB];
  state.input.fire = true;

  let reactionsTriggered = 0;
  let nanCount = 0;
  let partitionViolations = 0;

  for (let f = 0; f < 600; f++) {
    state.player.aimAngle = Math.atan2(boss.y - state.player.y, boss.x - state.player.x);
    state.input.aimX = boss.x;
    state.input.aimY = boss.y;
    state.player.invulnFrames = 9999;
    stepCombatFrame(state, (s) => stepBossDirector(s, dir), resolved.activeSpells);

    for (let e = 0; e < state.events.length; e++) {
      if (state.events[e].type === 'elementalReaction') reactionsTriggered++;
    }
    for (let i = 0; i < state.pools.projectiles.length; i++) {
      const pr = state.pools.projectiles[i];
      if (!pr.active) continue;
      if (!Number.isFinite(pr.x) || !Number.isFinite(pr.y) || !Number.isFinite(pr.vx) || !Number.isFinite(pr.vy)) {
        nanCount++;
      }
      if (pr.owner === 'player' && i >= ENGINE_CONSTANTS.POOL_PROJECTILES_PLAYER_MAX) partitionViolations++;
      if (pr.owner !== 'player' && i < ENGINE_CONSTANTS.POOL_PROJECTILES_PLAYER_MAX) partitionViolations++;
    }
  }

  return {
    state,
    resolved,
    reactionsTriggered,
    nanCount,
    partitionViolations,
    hash: computeRunHash(state),
  };
}

test('6-Channel 600-Frame Stress Test: SPLIT+RAPID + 2 Weapon Attacks + 3 Signature Spells + Deterministic Replay', () => {
  const runA = runSixChannel600Frames(4201, 0, 'SPLIT', 'RAPID');
  const runB = runSixChannel600Frames(4201, 0, 'SPLIT', 'RAPID');
  const c = runA.state.channelFireCounts;

  // All 6 channels MUST fire independently
  assert.ok(c.dropSkill > 0, `dropSkill must fire (got ${c.dropSkill})`);
  assert.ok(c.item1 > 0, `item1 (frostbow) must fire (got ${c.item1})`);
  assert.ok(c.item2 > 0, `item2 (stormjavelin) must fire (got ${c.item2})`);
  assert.ok(c.sig1 > 0, `sig1 (neck emberheart) must fire (got ${c.sig1})`);
  assert.ok(c.sig2 > 0, `sig2 (leftArm frostarrow) must fire (got ${c.sig2})`);
  assert.ok(c.sig3 > 0, `sig3 (rightArm stormjavelin) must fire (got ${c.sig3})`);
  assert.equal(runA.state.player.autoSignaturesCast, c.sig1 + c.sig2 + c.sig3, 'autoSignaturesCast must equal exact sum of sig1+sig2+sig3 with ZERO double-fire');

  // Verify independent weapon cadences match calcD2BreakpointPeriodFrames
  const st = runA.state.player.stats;
  assert.equal(st.armWeapons.length, 2, 'Both equipped weapons must be tracked independently');
  assert.equal(st.armWeapons[0].element, 'ice');
  assert.equal(st.armWeapons[1].element, 'lightning');
  const p1 = calcD2BreakpointPeriodFrames(st.armWeapons[0].baseFrames, st.fireRatePct || 0);
  const p2 = calcD2BreakpointPeriodFrames(st.armWeapons[1].baseFrames, st.fireRatePct || 0);
  assert.ok(Math.abs(c.item1 - Math.ceil(600 / p1)) <= 4, `item1 cadence ${c.item1} should track period ${p1}f`);
  assert.ok(Math.abs(c.item2 - Math.ceil(600 / p2)) <= 4, `item2 cadence ${c.item2} should track period ${p2}f`);

  // Verify exact 3-slot signature metadata
  assert.equal(runA.resolved.activeSpells.length, 3);
  assert.deepEqual(runA.resolved.activeSpells.map((s) => s.slotIndex), [0, 1, 2]);
  assert.deepEqual(runA.resolved.activeSpells.map((s) => s.element), ['fire', 'ice', 'lightning']);
  assert.deepEqual(runA.resolved.activeSpells.map((s) => s.sigStarMult), [0, 0.3, 0.6]);

  // Verify pool integrity, zero NaN, zero dropped boss spawns, elemental reactions, determinism
  assert.equal(runA.nanCount, 0, 'Zero NaN projectile states');
  assert.equal(runA.partitionViolations, 0, 'Zero projectile pool partition violations');
  assert.equal(runA.state.droppedEnemyProjectiles, 0, 'Boss/enemy projectile drops must be 0');
  assert.ok(runA.state.peakPlayerProjectiles <= 256, `Player peak ${runA.state.peakPlayerProjectiles} must not exceed 256`);
  assert.ok(runA.state.peakEnemyProjectiles <= 256, `Enemy peak ${runA.state.peakEnemyProjectiles} must not exceed 256`);
  assert.ok(runA.reactionsTriggered > 0, `Expected elemental reactions across mixed channels (got ${runA.reactionsTriggered})`);
  assert.equal(runA.hash, runB.hash, '600-frame 6-channel replay hash must be 100% deterministic');

  console.log('6CH_SUMMARY:', JSON.stringify({
    dropSkill: c.dropSkill,
    item1: c.item1,
    item2: c.item2,
    sig1: c.sig1,
    sig2: c.sig2,
    sig3: c.sig3,
    bossSpawned: runA.state.totalEnemyProjectilesSpawned,
    bossDropped: runA.state.droppedEnemyProjectiles,
    peakPlayer: runA.state.peakPlayerProjectiles,
    peakEnemy: runA.state.peakEnemyProjectiles,
    reactions: runA.reactionsTriggered,
    hash: runA.hash,
  }));
});

test('Unslotted base Drop Skill and TRI+HOMING fusion both execute cleanly', () => {
  const state = createCombatState({ seed: 99 });
  state.enemies.push({ id: 'b1', x: state.player.x + 220, y: state.player.y, hp: 5000, maxHp: 5000, hurtboxRadius: 30, dead: false });
  assert.equal(executeDropSkillRelease(state), true);
  assert.equal(state.channelFireCounts.dropSkill, 1);
  assert.ok(state.player.dropSkillCooldownFrames >= 75);
  const orb = state.pools.projectiles.find((p) => p.active && p.channelSlot === 'dropSkill');
  assert.ok(orb && orb.isDropSkill && orb.element === 'physical');

  const fused = runSixChannel600Frames(777, 0, 'TRI', 'HOMING');
  assert.ok(fused.state.channelFireCounts.dropSkill > 0);
  assert.equal(fused.nanCount, 0);
  assert.equal(fused.partitionViolations, 0);
});

test('Unequipping 1 of 3 Signature items stops ONLY that slot; duplicate spell IDs stay isolated per slot', () => {
  const rng = createSeededRng(505);
  const state = createCombatState({ rng, seed: 505 });
  const { econ } = buildSixChannelLoadout(505);
  econ.equipped.leftArm = null; // Remove slot 1 (frostbow)
  const resolved = applyLoadoutToPlayer(state.player, econ);

  state.enemies.push({ id: 'e1', x: state.player.x + 220, y: state.player.y, hp: 999999, maxHp: 999999, hurtboxRadius: 30, dead: false });
  state.player.hp = 9999; state.player.maxHp = 9999; state.player.invulnFrames = 9999;

  for (let f = 0; f < 600; f++) {
    stepCombatFrame(state, null, resolved.activeSpells);
  }
  assert.ok(state.channelFireCounts.sig1 > 0, 'neck (sig1) must keep firing');
  assert.equal(state.channelFireCounts.sig2, 0, 'unequipped leftArm (sig2) must NOT fire');
  assert.ok(state.channelFireCounts.sig3 > 0, 'rightArm (sig3) must keep firing');

  // Duplicate spell ID rule: 2 equipped items with same specialSpell.key run independent slot timers
  const dupState = createCombatState({ seed: 606 });
  dupState.enemies.push({ id: 'e2', x: dupState.player.x + 200, y: dupState.player.y, hp: 999999, maxHp: 999999, hurtboxRadius: 30, dead: false });
  const dupSpells = [
    { key: 'emberheart', cooldownFrames: 180, slotIndex: 0, element: 'fire', sigStarMult: 0 },
    { key: 'emberheart', cooldownFrames: 180, slotIndex: 1, element: 'fire', sigStarMult: 0.3 },
  ];
  stepCombatFrame(dupState, null, dupSpells);
  assert.equal(dupState.channelFireCounts.sig1, 1);
  assert.equal(dupState.channelFireCounts.sig2, 1, 'Duplicate spell ID in slot 1 must fire independently without colliding with slot 0');
});

test('512 Projectile Pool Partition: >300 player spam still yields 100% boss spawns (0 dropped)', () => {
  const state = createCombatState({ seed: 101 });
  let playerAccepted = 0;
  for (let i = 0; i < 340; i++) {
    const pr = spawnProjectile(state, {
      owner: 'player', x: 300, y: 300, vx: Math.cos(i * 0.09) * 5, vy: Math.sin(i * 0.09) * 5,
      radius: 8, damage: 10, maxLifeFrames: 120,
    });
    if (pr) playerAccepted++;
  }
  assert.equal(playerAccepted, 256, 'Player partition must hard-cap at 256 slots');
  assert.equal(state.droppedPlayerProjectiles, 84);

  let bossAccepted = 0;
  for (let i = 0; i < 120; i++) {
    const pr = spawnProjectile(state, {
      owner: 'enemy', x: 500, y: 300, vx: Math.cos(i * 0.08) * 4, vy: Math.sin(i * 0.08) * 4,
      radius: 10, damage: 25, maxLifeFrames: 120,
    });
    if (pr) bossAccepted++;
  }
  assert.equal(bossAccepted, 120, 'ALL 120 boss/enemy projectiles must spawn despite saturated player pool');
  assert.equal(state.droppedEnemyProjectiles, 0);

  // Verify SoA typed-array pool partition parity
  const soa = createSoaProjectilePool(512);
  let soaPlayer = 0;
  for (let i = 0; i < 320; i++) {
    if (soa.spawn(10, 10, 1, 0, 6, 120, 5, 0, 1) >= 0) soaPlayer++;
  }
  assert.equal(soaPlayer, 256);
  assert.equal(soa.droppedPlayer, 64);
  let soaEnemy = 0;
  for (let i = 0; i < 200; i++) {
    if (soa.spawn(50, 50, -1, 0, 8, 120, 20, 1, 2) >= 0) soaEnemy++;
  }
  assert.equal(soaEnemy, 200);
  assert.equal(soa.droppedEnemy, 0);
});

test('Signature star multiplier is monotonic (0.00 < 0.30 < 0.60) and NG+1..NG+5 scales Signature Spells', () => {
  assert.equal(calcSignatureStarMultiplier(0), 0);
  assert.equal(calcSignatureStarMultiplier(1), 0.3);
  assert.equal(calcSignatureStarMultiplier(2), 0.6);
  assert.ok(calcSignatureStarMultiplier(0) < calcSignatureStarMultiplier(1));
  assert.ok(calcSignatureStarMultiplier(1) < calcSignatureStarMultiplier(2));

  const sampleDmgs = [];
  for (const ng of [0, 1, 2, 3, 4, 5]) {
    const st = createCombatState({ seed: 303, ngPlus: ng });
    st.player.stats.critChancePct = 0;
    st.player.stats.deadlyChancePct = 0;
    st.player.stats.baseDmgMin = 20;
    st.player.stats.baseDmgMax = 20;
    triggerSignatureSpell(st, 'emberheart', false, { aimAngle: 0, element: 'fire', sigStarMult: 0.3 });
    const proj = st.pools.projectiles.find((p) => p.active && p.owner === 'player');
    assert.ok(proj, `NG+${ng} signature projectile must spawn`);
    sampleDmgs.push(proj.damage);
  }
  for (let i = 1; i < sampleDmgs.length; i++) {
    assert.ok(sampleDmgs[i] > sampleDmgs[i - 1], `NG+${i} sig dmg (${sampleDmgs[i]}) must exceed NG+${i - 1} (${sampleDmgs[i - 1]})`);
  }
  assert.ok(sampleDmgs[5] / sampleDmgs[0] >= calcNgAutoWeaponScale(5) * 0.95);
});

test('Layer 10 hierarchy renders boss telegraphs & boss projectiles above player spam with pure-ASCII silhouettes', () => {
  const rendererSrc = fs.readFileSync('src/game/arena_renderer.mjs', 'utf8');
  const idxP10a = rendererSrc.indexOf('Pass 10a: Player projectiles');
  const idxP10b = rendererSrc.indexOf('Pass 10b: Re-assert active boss/enemy ground telegraphs');
  const idxP10c = rendererSrc.indexOf('Pass 10c: Boss & enemy projectiles strictly ON TOP');
  assert.ok(idxP10a > 0 && idxP10b > idxP10a && idxP10c > idxP10b, 'Layer 10 must render 10a player -> 10b boss telegraphs -> 10c boss projectiles');

  for (const rel of [
    'src/game/player_projectiles_and_skills.mjs',
    'src/game/hd_ascii_vfx_engine.mjs',
    'src/shared/ascii_vfx_renderer.mjs',
  ]) {
    const raw = fs.readFileSync(rel, 'utf8');
    const codeOnly = raw
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/\/\/.*$/gm, '');
    assert.equal(/ctx\.arc\s*\(/.test(codeOnly), false, `${rel} must not use ctx.arc()`);
    assert.equal(/shadowBlur\s*=/.test(codeOnly), false, `${rel} must not use shadowBlur`);
  }
});
