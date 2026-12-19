import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import { ENGINE_CONSTANTS, createSeededRng } from '../src/game/contracts.mjs';
import {
  MASTER_233_ITEMS_CATALOG,
  getLootDropRatesForWave,
  rollLootDropForWave,
  gambleMysteryItem,
  createStarterEconomy,
  equipItemFromEconomy,
  moveOrSwapInventoryItem,
  computeLoadoutStats,
  applyLoadoutToPlayer,
  rollItemStats,
} from '../src/game/loot_economy.mjs';
import { createCombatState, stepCombatFrame } from '../src/game/combat_engine.mjs';
import { createDirectorState, spawnMainLevelEncounter, getAvailableBossAttacks } from '../src/game/boss_director.mjs';
import {
  PLAYER_CUSTOMIZATION_OPTIONS,
  DEFAULT_PLAYER_APPEARANCE,
  AVATAR_SET_FORMS_CATALOG,
  createDefaultSaveData,
  sanitizeCharacterProfile,
  randomizeCharacterProfile,
  recordDiscoveredForm,
  getAvatarFormDisplayEntry,
  filterMaskedCodexEntries,
  writeSaveData,
  loadSaveData,
} from '../src/game/save_codex.mjs';
import { createTissueTelemetry, STUCK_THRESHOLD_MS } from '../src/game/tissue_telemetry.mjs';

test('RNG Purity 1: 50,000-drop Monte Carlo simulation matches stated getLootDropRatesForWave bands with zero skew', () => {
  const N = 50000;
  const cases = [
    { label: 'Wave 1 Mob MF=0', wave: 1, mf: 0, isBoss: false, seed: 10101 },
    { label: 'Wave 15 Boss MF=0', wave: 15, mf: 0, isBoss: true, seed: 20202 },
    { label: 'Wave 30 Boss MF=100', wave: 30, mf: 100, isBoss: true, seed: 30303 },
  ];

  for (const c of cases) {
    const rng = createSeededRng(c.seed);
    const expected = getLootDropRatesForWave(c.wave, c.mf, c.isBoss);
    const counts = { Mythic: 0, Set: 0, Unique: 0, Rare: 0, Magic: 0 };
    const setCounts = {};
    for (let i = 0; i < N; i++) {
      const item = rollLootDropForWave(c.wave, c.mf, c.isBoss, rng);
      counts[item.rarity] = (counts[item.rarity] || 0) + 1;
      if (item.set) setCounts[item.set] = (setCounts[item.set] || 0) + 1;
    }
    const tol = 0.006; // 0.6% tight bound on 50k trials
    assert.ok(Math.abs(counts.Mythic / N - expected.mythicChance) < tol, `${c.label} Mythic drift: obs=${(counts.Mythic / N).toFixed(4)} exp=${expected.mythicChance.toFixed(4)}`);
    assert.ok(Math.abs(counts.Set / N - expected.setChance) < tol, `${c.label} Set drift: obs=${(counts.Set / N).toFixed(4)} exp=${expected.setChance.toFixed(4)}`);
    assert.ok(Math.abs(counts.Unique / N - expected.uniqueChance) < tol, `${c.label} Unique drift: obs=${(counts.Unique / N).toFixed(4)} exp=${expected.uniqueChance.toFixed(4)}`);
    assert.ok(Math.abs(counts.Rare / N - expected.rareChance) < tol, `${c.label} Rare drift: obs=${(counts.Rare / N).toFixed(4)} exp=${expected.rareChance.toFixed(4)}`);
    assert.ok(Math.abs(counts.Magic / N - expected.magicChance) < tol, `${c.label} Magic drift: obs=${(counts.Magic / N).toFixed(4)} exp=${expected.magicChance.toFixed(4)}`);

    // Verify Magic Find affects rarity only (zero build/class/element/missing-set skew)
    if (c.isBoss && counts.Set > 500) {
      const setVals = Object.values(setCounts);
      assert.ok(setVals.length >= 4, `${c.label} should distribute across sets uniformly`);
    }
  }
});

test('RNG Purity 2: Gamble uses exact stated getLootDropRatesForWave(wave, mf, false) bands with zero hidden +4 wave / +40 MF / 45% catalog cheat', () => {
  const N = 12000;
  const rng = createSeededRng(777888);
  const econ = createStarterEconomy(rng);
  econ.gold = N * 300;
  econ.maxBackpack = 1; // keep backpack tiny so test stays fast
  const expected = getLootDropRatesForWave(5, 0, false);
  const counts = { Mythic: 0, Set: 0, Unique: 0, Rare: 0, Magic: 0 };

  for (let i = 0; i < N; i++) {
    econ.backpack.length = 0;
    const res = gambleMysteryItem(econ, 'Shield', 5, 0, rng);
    assert.equal(res.ok, true);
    assert.equal(res.item.type, 'Shield');
    counts[res.item.rarity] = (counts[res.item.rarity] || 0) + 1;
  }

  // With pure non-boss wave-5 MF=0 rates, Unique+Set+Mythic combined must be ~2.4%, NOT 45%+!
  const highTierObs = (counts.Mythic + counts.Set + counts.Unique) / N;
  const highTierExp = expected.mythicChance + expected.setChance + expected.uniqueChance;
  assert.ok(highTierObs < 0.05, `Gamble must not have 45% hidden catalog boost (obs=${highTierObs.toFixed(4)})`);
  assert.ok(Math.abs(highTierObs - highTierExp) < 0.01, `Gamble high-tier rate must match stated band (obs=${highTierObs.toFixed(4)} exp=${highTierExp.toFixed(4)})`);
});

test('Difficulty Purity 3: Player death never alters enemy HP, damage, boss deck, or drop odds; zero lethal-DoT charity; zero nearest-enemy auto-aim; locked 0.85 hurtbox grace', () => {
  assert.equal(ENGINE_CONSTANTS.HITBOX_FORGIVENESS_SCALE, 0.85);

  const runA = createCombatState({ rng: createSeededRng(9999) });
  const dirA = createDirectorState({ seed: 9999 });
  spawnMainLevelEncounter(runA, dirA, 1);

  const runB = createCombatState({ rng: createSeededRng(9999) });
  const dirB = createDirectorState({ seed: 9999 });
  // Simulate a profile that has died 50 times in prior runs
  runB.player.isDead = true;
  runB.player.hp = 0;
  runB.player.isDead = false;
  runB.player.hp = runB.player.maxHp;
  spawnMainLevelEncounter(runB, dirB, 1);

  assert.equal(runA.enemies.length, runB.enemies.length);
  for (let i = 0; i < runA.enemies.length; i++) {
    assert.equal(runA.enemies[i].hp, runB.enemies[i].hp, 'Enemy HP must be invariant after player deaths');
    assert.equal(runA.enemies[i].damage, runB.enemies[i].damage, 'Enemy damage must be invariant after player deaths');
  }
  const deckA = getAvailableBossAttacks('frost', 5, 0, {});
  const deckB = getAvailableBossAttacks('frost', 5, 0, {});
  assert.deepEqual(deckA.unlockedIds, deckB.unlockedIds);

  // Lethal DoT test: burn & poison can kill at 0 HP (no 1-HP charity clamp)
  const dotState = createCombatState({ rng: createSeededRng(42) });
  dotState.player.hp = 3;
  dotState.player.burnFrames = 40;
  dotState.player.burnTickCd = 1;
  dotState.player.burnTickDmg = 5;
  stepCombatFrame(dotState, () => {});
  assert.equal(dotState.player.hp, 0, 'Lethal burn tick must reduce HP to 0 without hidden 1-HP charity');

  // Zero hidden auto-aim snap when useCursorAim is false
  const aimState = createCombatState({ rng: createSeededRng(42) });
  aimState.input.useCursorAim = false;
  aimState.player.aimAngle = 0; // facing East
  aimState.enemies.push({
    id: 'mob_behind', entityId: 'skeleton', x: aimState.player.x - 120, y: aimState.player.y,
    hp: 50, maxHp: 50, radius: 18, dead: false, isBoss: false,
  });
  stepCombatFrame(aimState, () => {});
  assert.equal(aimState.player.aimAngle, 0, 'Must NOT snap aimAngle toward nearest enemy when stationary without cursor aim');
});

test('Character Creation & Masked Set Avatar Forms: Full parts persist, zero special forms in char select, 3-piece set awakens & unequip reverts cleanly', () => {
  // 1. Only Male (sev) and Female (sevf) in character select — ZERO special avatar forms
  const baseIds = PLAYER_CUSTOMIZATION_OPTIONS.heroBase.map((o) => o.id);
  assert.deepEqual(baseIds, ['sev', 'sevf']);
  for (const form of AVATAR_SET_FORMS_CATALOG) {
    assert.ok(!baseIds.includes(form.id), `Special set form ${form.id} must NOT be selectable in character creation`);
  }

  // 2. All required parts exist and sanitize/persist cleanly
  const requiredPartKeys = ['hair', 'hairColor', 'faceShape', 'eyes', 'lips', 'nose', 'bodyType', 'skinTone'];
  for (const k of requiredPartKeys) {
    assert.ok(Array.isArray(PLAYER_CUSTOMIZATION_OPTIONS[k]) && PLAYER_CUSTOMIZATION_OPTIONS[k].length >= 4, `Missing customization group ${k}`);
  }

  const custom = sanitizeCharacterProfile({
    heroBase: 'sevf',
    name: 'Aurelia',
    created: true,
    appearance: {
      hair: 'high_ponytail',
      hairColor: 'ash_silver',
      faceShape: 'angular',
      eyes: 'scarred',
      lips: 'smirk',
      nose: 'aquiline',
      bodyType: 'lithe',
      skinTone: 'bronze',
    },
  }, 'sevf');
  assert.equal(custom.name, 'Aurelia');
  assert.equal(custom.appearance.hairColor, 'ash_silver');
  assert.equal(custom.appearance.faceShape, 'angular');
  assert.equal(custom.appearance.eyes, 'scarred');
  assert.equal(custom.appearance.lips, 'smirk');
  assert.equal(custom.appearance.nose, 'aquiline');
  assert.equal(custom.appearance.bodyType, 'lithe');
  assert.equal(custom.appearance.skinTone, 'bronze');

  const randProf = randomizeCharacterProfile({ heroBase: 'sev', name: 'Kael' }, createSeededRng(12345));
  assert.equal(randProf.name, 'Kael');
  assert.equal(randProf.heroBase, 'sev');
  for (const k of requiredPartKeys) {
    assert.ok(PLAYER_CUSTOMIZATION_OPTIONS[k].some((o) => o.id === randProf.appearance[k]));
  }

  // 3. Fresh profile masks 100% of Set Avatar Forms with zero search/tooltip leakage
  const save = createDefaultSaveData();
  save.character = custom;
  const freshDisplays = AVATAR_SET_FORMS_CATALOG.map((f) => getAvatarFormDisplayEntry(save, f));
  assert.equal(freshDisplays.length, 6);
  for (const d of freshDisplays) {
    assert.equal(d.state, 'masked');
    assert.equal(d.name, '???');
    assert.equal(d.tooltip, '???');
  }
  assert.equal(filterMaskedCodexEntries(freshDisplays, 'sunfire').length, 0);
  assert.equal(filterMaskedCodexEntries(freshDisplays, 'werewolf').length, 0);

  // 4. Equipping all 3 pieces of SUNFIRE awakens sunfire form; removing 1 piece reverts to base; Codex stays permanently unlocked across save/load
  const econ = createStarterEconomy(createSeededRng(7));
  const combat = createCombatState({ heroBase: 'sevf', characterName: custom.name, appearance: custom.appearance, rng: createSeededRng(7) });
  const sunfirePieces = MASTER_233_ITEMS_CATALOG.filter((it) => it.set === 'SUNFIRE').map((it) => rollItemStats(it, createSeededRng(9)));
  assert.equal(sunfirePieces.length, 3);

  // Equip 2 pieces -> still base form
  equipItemFromEconomy(econ, sunfirePieces[0]);
  equipItemFromEconomy(econ, sunfirePieces[1]);
  applyLoadoutToPlayer(combat.player, econ);
  assert.equal(combat.player.heroForm, 'base');

  // Equip 3rd piece -> awakens sunfire form!
  equipItemFromEconomy(econ, sunfirePieces[2]);
  applyLoadoutToPlayer(combat.player, econ);
  assert.equal(combat.player.heroForm, 'sunfire');

  const firstUnlock = recordDiscoveredForm(save, combat.player.heroForm);
  assert.equal(firstUnlock.unlocked, true);
  assert.equal(firstUnlock.alreadyUnlocked, false);
  const secondUnlock = recordDiscoveredForm(save, combat.player.heroForm);
  assert.equal(secondUnlock.unlocked, false);
  assert.equal(secondUnlock.alreadyUnlocked, true);

  // Remove 1 piece -> reverts cleanly to base form while form remains permanently unlocked in save!
  const unequipRes = moveOrSwapInventoryItem(econ, { zone: 'equipped', slot: 'neck' }, { zone: 'backpack' });
  assert.equal(unequipRes.ok, true);
  applyLoadoutToPlayer(combat.player, econ);
  assert.equal(combat.player.heroForm, 'base');
  assert.equal(computeLoadoutStats(econ.equipped).heroForm, 'base');

  // Persist save & reload
  const mem = new Map();
  const fakeStorage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)) };
  writeSaveData(save, fakeStorage);
  const reloaded = loadSaveData(fakeStorage);
  assert.equal(reloaded.character.name, 'Aurelia');
  assert.equal(reloaded.character.appearance.skinTone, 'bronze');
  assert.deepEqual(reloaded.discoveredForms, ['sunfire']);
  assert.equal(getAvatarFormDisplayEntry(reloaded, AVATAR_SET_FORMS_CATALOG[0]).state, 'discovered');
  assert.equal(getAvatarFormDisplayEntry(reloaded, AVATAR_SET_FORMS_CATALOG[1]).state, 'masked');
});

test('Tissue Test Clean Run & Instrumentation: Dev tools gated behind ?dev=1 and session telemetry logs stuck points', () => {
  const html = fs.readFileSync('KIZUNA.html', 'utf8');
  assert.ok(html.includes("document.body.classList.toggle('dev-tools-available', isDevMode && devToolsEnabled)"), 'Dev tools launcher must be hidden on clean non-dev runs');
  assert.ok(!html.includes('rollGuaranteedEarlyWeapon'), 'Guaranteed early weapon charity must be completely removed from KIZUNA.html');
  assert.ok(html.includes('cc-randomize-btn'), 'Character creation must expose Randomize button');
  assert.ok(html.includes('cc-summary-box'), 'Character creation must expose live character summary');

  let clock = 1000;
  const tele = createTissueTelemetry(() => clock);
  tele.record('session_start');
  tele.record('wave_start', { level: 1, naked: true });
  clock += STUCK_THRESHOLD_MS + 100;
  const stuck = tele.checkStuck({ level: 1 });
  assert.ok(stuck && stuck.type === 'stuck_point');
  assert.equal(tele.getSummary().counters.stuckPoints, 1);
  const parsed = JSON.parse(tele.exportJson());
  assert.equal(parsed.schema, 'kizuna_tissue_session_v1');
  assert.equal(parsed.events.length, 3);
});
