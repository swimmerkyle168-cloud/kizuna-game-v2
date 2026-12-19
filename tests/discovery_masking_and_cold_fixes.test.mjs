import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import {
  DISCOVERY_VERSION,
  createDefaultSaveData,
  migrateAndSanitizeSave,
  recordBossSeen,
  recordBossDefeat,
  recordDiscoveredItem,
  getBestiaryEntryState,
  getDefeatedBossCount,
  getSeenBossCount,
  getBestiaryDisplayEntry,
  getGrailDisplayEntry,
  filterMaskedCodexEntries,
  evaluateAchievements,
  buildSaveSlotSummary,
} from '../src/game/save_codex.mjs';

import {
  createStarterEconomy,
  applyLoadoutToPlayer,
  rollGuaranteedEarlyWeapon,
  MASTER_233_ITEMS_CATALOG,
} from '../src/game/loot_economy.mjs';

import { createCombatState, stepCombatFrame } from '../src/game/combat_engine.mjs';
import { createSeededRng } from '../src/game/contracts.mjs';
import {
  BOSS_CATALOG_28,
  createDirectorState,
  spawnWaveEncounter,
  stepBossDirector,
  triggerCalibrationBossAttack,
} from '../src/game/boss_director.mjs';
import {
  CANONICAL_BOSS_ATTACK_SPECS,
  getCanonicalBossAttackSpec,
  setCanonicalBossAttackOverride,
  clearCanonicalBossAttackOverrides,
} from '../src/game/boss_attack_catalog.mjs';
import { STAGE2_RANGE_SPECS, getStage2RangeSpec } from '../src/shared/kizuna_stage2_combat_2d.mjs';

test('Discovery Masking: Fresh profile masks 100% of bosses and 233 items with zero leakage in display or search', () => {
  const save = createDefaultSaveData();
  assert.equal(save.discoveryVersion, DISCOVERY_VERSION);
  assert.equal(getSeenBossCount(save), 0);
  assert.equal(getDefeatedBossCount(save), 0);
  assert.equal(save.discoveredItems.length, 0);

  const bossDisplays = Object.values(BOSS_CATALOG_28).map((b) => getBestiaryDisplayEntry(save, b));
  assert.ok(bossDisplays.length >= 28);
  for (let i = 0; i < bossDisplays.length; i++) {
    const entry = bossDisplays[i];
    const raw = Object.values(BOSS_CATALOG_28)[i];
    assert.equal(entry.state, 'masked');
    assert.equal(entry.name, '???');
    assert.equal(entry.subtitle, '???');
    assert.equal(entry.tooltip, '???');
    assert.equal(entry.searchable, false);
    assert.equal(entry.searchText, '');
    assert.ok(!entry.detail.includes(raw.name), `Masked boss leaked name: ${raw.name}`);
  }
  // Searching a known boss name must return 0 matches on a fresh profile
  assert.equal(filterMaskedCodexEntries(bossDisplays, 'frost').length, 0);
  assert.equal(filterMaskedCodexEntries(bossDisplays, 'gargantua').length, 0);

  const itemDisplays = MASTER_233_ITEMS_CATALOG.map((it) => getGrailDisplayEntry(save, it));
  assert.equal(itemDisplays.length, 233);
  for (let i = 0; i < itemDisplays.length; i++) {
    const entry = itemDisplays[i];
    const raw = MASTER_233_ITEMS_CATALOG[i];
    assert.equal(entry.state, 'masked');
    assert.equal(entry.name, '???');
    assert.equal(entry.rarity, 'Unknown');
    assert.equal(entry.type, '???');
    assert.equal(entry.tooltip, '???');
    assert.equal(entry.color, null);
    assert.equal(entry.searchable, false);
    assert.ok(!entry.detail.includes(raw.name));
  }
  // Searching by rarity/type/name must NOT leak undiscovered items
  assert.equal(filterMaskedCodexEntries(itemDisplays, 'mythic').length, 0);
  assert.equal(filterMaskedCodexEntries(itemDisplays, 'voidblade').length, 0);
});

test('Discovery Masking: Partial seen vs defeated states, idempotent single-fire unlocks, versioning & legacy migration', () => {
  const save = createDefaultSaveData();

  // 1. Face boss (seen only) — fires unlocked: true EXACTLY ONCE
  const seen1 = recordBossSeen(save, 'gargantua', 1000);
  assert.equal(seen1.unlocked, true);
  assert.equal(seen1.state, 'seen');
  assert.equal(getBestiaryEntryState(save, 'gargantua'), 'seen');
  assert.equal(getSeenBossCount(save), 1);
  assert.equal(getDefeatedBossCount(save), 0);

  const seen2 = recordBossSeen(save, 'gargantua', 2000);
  assert.equal(seen2.unlocked, false);
  assert.equal(seen2.alreadyUnlocked, true);
  assert.equal(save.bestiary.gargantua.seenCount, 2);

  // Seen-but-undefeated shows name, hides title/defeat stats, does NOT grant first_blood
  const seenDisp = getBestiaryDisplayEntry(save, BOSS_CATALOG_28.gargantua);
  assert.equal(seenDisp.state, 'seen');
  assert.equal(seenDisp.name, BOSS_CATALOG_28.gargantua.name);
  assert.equal(seenDisp.subtitle, 'Encountered');
  assert.ok(!seenDisp.detail.includes('Slain'));
  assert.ok(!seenDisp.tooltip.includes(BOSS_CATALOG_28.gargantua.title));
  const achAfterSeen = evaluateAchievements(save);
  assert.ok(!achAfterSeen.includes('first_blood'));
  assert.equal(buildSaveSlotSummary('slot_1', save).bestiaryCount, 0);

  // 2. Defeat boss — upgrades to full entry, firstDefeat fires EXACTLY ONCE
  const def1 = recordBossDefeat(save, 'gargantua', 42, 3000);
  assert.equal(def1.unlocked, false, 'Already seen, so initial discovery does not double-fire');
  assert.equal(def1.firstDefeat, true);
  assert.equal(def1.state, 'defeated');
  assert.equal(getDefeatedBossCount(save), 1);
  assert.equal(buildSaveSlotSummary('slot_1', save).bestiaryCount, 1);

  const def2 = recordBossDefeat(save, 'gargantua', 31, 4000);
  assert.equal(def2.firstDefeat, false);
  assert.equal(def2.alreadyDefeated, true);
  assert.equal(save.bestiary.gargantua.kills, 2);
  assert.equal(save.bestiary.gargantua.fastestSec, 31);

  const defDisp = getBestiaryDisplayEntry(save, BOSS_CATALOG_28.gargantua);
  assert.equal(defDisp.state, 'defeated');
  assert.equal(defDisp.subtitle, BOSS_CATALOG_28.gargantua.title);
  assert.ok(defDisp.detail.includes('Slain 2x (31s)'));
  assert.ok(evaluateAchievements(save).includes('first_blood'));

  // 3. Item discovery fires EXACTLY ONCE and ignores starter/random items
  assert.equal(recordDiscoveredItem(save, 'rand_sword_1').ignored, true);
  assert.equal(recordDiscoveredItem(save, 'starter_citadel_blade').ignored, true);
  const sampleItem = MASTER_233_ITEMS_CATALOG[0];
  const d1 = recordDiscoveredItem(save, sampleItem.id);
  assert.equal(d1.unlocked, true);
  const d2 = recordDiscoveredItem(save, sampleItem.id);
  assert.equal(d2.unlocked, false);
  assert.equal(d2.alreadyUnlocked, true);

  const itemDisp = getGrailDisplayEntry(save, sampleItem);
  assert.equal(itemDisp.state, 'discovered');
  assert.equal(itemDisp.name, sampleItem.name);
  assert.equal(filterMaskedCodexEntries([itemDisp], sampleItem.name).length, 1);

  // 4. Persistence & legacy save migration keep seen + defeated cleanly
  const reloaded = migrateAndSanitizeSave(JSON.parse(JSON.stringify(save)));
  assert.equal(reloaded.discoveryVersion, DISCOVERY_VERSION);
  assert.equal(reloaded.bestiary.gargantua.seen, true);
  assert.equal(reloaded.bestiary.gargantua.kills, 2);
  assert.ok(reloaded.discoveredItems.includes(sampleItem.id));

  const legacyRaw = {
    bestiary: { frost: { kills: 3, fastestSec: 18 } },
    discoveredItems: [sampleItem.id],
  };
  const migrated = migrateAndSanitizeSave(legacyRaw);
  assert.equal(migrated.discoveryVersion, DISCOVERY_VERSION);
  assert.equal(migrated.bestiary.frost.seen, true);
  assert.equal(migrated.bestiary.frost.kills, 3);
  assert.equal(getBestiaryEntryState(migrated, 'frost'), 'defeated');
  assert.equal(getBestiaryEntryState(migrated, 'ronin'), 'masked');
});

test('Naked Start: Fresh run has empty slots, bare-handed Fist stats deal real damage, and Wave 1 drops a guaranteed weapon', () => {
  const rng = createSeededRng(20261219);
  const econ = createStarterEconomy(rng);
  assert.deepEqual(econ.equipped, { neck: null, leftArm: null, rightArm: null });
  assert.equal(econ.backpack.length, 0);

  const combat = createCombatState({ rng });
  applyLoadoutToPlayer(combat.player, econ);
  assert.equal(combat.player.stats.weaponType, 'Fist');
  assert.equal(combat.player.equipment.leftHand, null);
  assert.equal(combat.player.equipment.rightHand, null);
  assert.ok(combat.player.stats.baseDmgMin >= 9);
  assert.ok(combat.player.stats.baseDmgMax >= 15);

  // Verify Wave 1 is genuinely beatable bare-handed (dealing real damage to Wave 1 mobs)
  const director = createDirectorState({ seed: 20261219 });
  spawnWaveEncounter(combat, director, 1);
  assert.ok(combat.enemies.length > 0);
  const target = combat.enemies[0];
  const hpBefore = target.hp;
  combat.player.x = target.x - 80;
  combat.player.y = target.y;
  combat.input.fire = true;
  combat.input.aimX = target.x;
  combat.input.aimY = target.y;
  combat.input.useCursorAim = true;

  for (let t = 0; t < 180; t++) {
    stepCombatFrame(combat, (st) => stepBossDirector(st, director));
  }
  assert.ok(target.dead || target.hp < hpBefore, `Bare-handed Wave 1 player must damage enemy (before=${hpBefore}, after=${target.hp})`);

  // Guaranteed early Wave 1 weapon helper produces a real Magic weapon
  const earlyWeapon = rollGuaranteedEarlyWeapon(createSeededRng(7));
  assert.equal(earlyWeapon.rarity, 'Magic');
  assert.ok(!['Charm', 'Shield'].includes(earlyWeapon.type));
  assert.ok(earlyWeapon.instanceId);
});

test('Single Canonical Boss Attack Source: Zero Stage-2 divergence & changing gargantua A01 propagates directly to live combat', () => {
  // 1. All 17 Stage-2 bosses x 7 attacks match CANONICAL_BOSS_ATTACK_SPECS with ZERO drift
  let checked = 0;
  for (const [bossId, atks] of Object.entries(STAGE2_RANGE_SPECS)) {
    for (const atkId of Object.keys(atks)) {
      const s2 = getStage2RangeSpec(bossId, atkId);
      const canon = getCanonicalBossAttackSpec(bossId, atkId);
      assert.ok(canon, `Missing canonical spec for ${bossId}.${atkId}`);
      assert.equal(s2.rangePx, canon.rangePx, `rangePx drift on ${bossId}.${atkId}`);
      if (canon.halfW != null) assert.equal(s2.halfW, canon.halfW, `halfW drift on ${bossId}.${atkId}`);
      if (canon.aoeR != null) assert.equal(s2.aoeR, canon.aoeR, `aoeR drift on ${bossId}.${atkId}`);
      checked++;
    }
  }
  assert.equal(checked, 119, 'All 17 Stage-2 bosses (119 attacks) verified against canonical source');

  // 2. Verify Sandbox HTML mirror byte-identity AND canonical lookup priority
  const sandbox = fs.readFileSync('KIZUNA_CREATOR_SANDBOX.html', 'utf8');
  const handoff = fs.readFileSync('kizuna-2-handoff/KIZUNA_CREATOR_SANDBOX.html', 'utf8');
  assert.equal(sandbox, handoff, 'Sandbox mirror must stay byte-identical');
  assert.ok(sandbox.includes('canonMod?.getCanonicalBossAttackSpec?.(key, atkId)'), 'Sandbox getBossAttackRangeSpec must read canonical catalog first');

  // 3. Proof: mutate non-locked gargantua A01 via canonical override API & observe live boss_director projectile output
  const runGargantuaA01 = () => {
    const rng = createSeededRng(4242);
    const state = createCombatState({ rng });
    const director = createDirectorState({ seed: 4242, wave: 16 });
    director.mainLevelIndex = 16;
    director.wave = 16;
    const boss = {
      uid: 9001, id: 'gargantua', bossId: 'gargantua', isBoss: true, name: 'Gargantua',
      x: 420, y: 360, vx: 0, vy: 0, radius: 36, hp: 5000, maxHp: 5000, dead: false,
      accentHex: '#78716c', packKey: 'boss_gargantua', projKeys: ['A01_BOULDER_0'],
      deckCooldowns: {}, attackState: 'idle', facingDir: 'E', scale: 1.1,
    };
    state.enemies.push(boss);
    state.player.x = 760;
    state.player.y = 360;
    const usedSpec = triggerCalibrationBossAttack(state, boss, director, 'A01');
    for (let i = 0; i < 60; i++) {
      stepBossDirector(state, director);
      const pr = state.pools.projectiles.find((p) => p.active && p.owner === 'enemy' && p.attackId === 'A01');
      if (pr) {
        return { usedSpec, projSpeed: Math.hypot(pr.vx, pr.vy), projMaxRangePx: pr.maxRangePx };
      }
    }
    return { usedSpec, projSpeed: 0, projMaxRangePx: 0 };
  };

  try {
    const baseSpec = CANONICAL_BOSS_ATTACK_SPECS.gargantua.A01;
    const before = runGargantuaA01();
    assert.ok(before.projSpeed > 0, 'Expected live gargantua A01 projectile');

    const newRange = 615;
    const newSpeed = 10.5;
    const updated = setCanonicalBossAttackOverride('gargantua', 'A01', { rangePx: newRange, speed: newSpeed });
    assert.equal(updated.rangePx, newRange);
    assert.equal(updated.speed, newSpeed);

    // Stage-2 choreographer reflects the exact changed value immediately
    const s2After = getStage2RangeSpec('gargantua', 'A01');
    assert.equal(s2After.rangePx, newRange);
    assert.equal(s2After.speed, newSpeed);

    // Live game boss_director reflects the exact changed value immediately
    const after = runGargantuaA01();
    assert.equal(after.usedSpec.rangePx, newRange);
    assert.equal(after.usedSpec.speed, newSpeed);
    assert.ok(
      Math.abs(after.projSpeed - newSpeed) < 0.05,
      `Expected live projectile speed ${newSpeed}, got ${after.projSpeed} (baseline was ${before.projSpeed})`
    );
    assert.notEqual(Math.round(after.projSpeed * 10), Math.round(before.projSpeed * 10));
    assert.equal(
      after.projMaxRangePx - before.projMaxRangePx,
      newRange - baseSpec.rangePx,
      `Expected live flight range to shift by exactly ${newRange - baseSpec.rangePx}px (before=${before.projMaxRangePx}, after=${after.projMaxRangePx})`
    );
    assert.ok(after.projMaxRangePx > before.projMaxRangePx);
    assert.equal(baseSpec.rangePx, 440, 'Base frozen catalog remains clean when override cleared');
  } finally {
    clearCanonicalBossAttackOverrides('gargantua', 'A01');
  }

  assert.equal(getCanonicalBossAttackSpec('gargantua', 'A01').rangePx, 440);
  assert.equal(getStage2RangeSpec('gargantua', 'A01').rangePx, 440);
});
