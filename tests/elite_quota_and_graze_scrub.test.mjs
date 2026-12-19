import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  createDirectorState,
  createRunSchedule,
  spawnMainLevelEncounter,
  stepEliteQuotaProgression,
  getEliteQuotaStatus,
  getEliteQuotaForWave,
  isWaveCleared,
} from '../src/game/boss_director.mjs';
import { createCombatState, stepCombatFrame, computeSimStateHash } from '../src/game/combat_engine.mjs';
import { createSeededRng } from '../src/game/contracts.mjs';
import { createDefaultSaveData, migrateAndSanitizeSave } from '../src/game/save_codex.mjs';

test('Diablo-1 descent elite-kill quota spawns guardian boss only after quota is slain', () => {
  const combat = createCombatState({ heroBase: 'sev' });
  const schedule = createRunSchedule(42, 0);
  const director = createDirectorState({ seed: 42, ngPlusLevel: 0, schedule });
  spawnMainLevelEncounter(combat, director, 1, { useEliteQuota: true });

  const status0 = getEliteQuotaStatus(director);
  assert.equal(status0.active, true);
  assert.equal(status0.required, getEliteQuotaForWave(1, 0));
  assert.equal(status0.slain, 0);
  assert.equal(status0.bossSpawned, false);
  assert.equal(combat.enemies.some((e) => e.isBoss), false, 'Guardian must not spawn before elites fall');
  assert.equal(isWaveCleared(combat), false);

  const elites = combat.enemies.filter((e) => e.isElite);
  assert.equal(elites.length, status0.required);

  // Slay first elite -> boss still locked
  elites[0].hp = 0;
  elites[0].dead = true;
  stepEliteQuotaProgression(combat, director);
  assert.equal(getEliteQuotaStatus(director).slain, 1);
  assert.equal(getEliteQuotaStatus(director).bossSpawned, false);
  assert.equal(combat.enemies.some((e) => e.isBoss), false);

  // Slay remaining elites -> guardian boss awakens!
  for (const el of elites.slice(1)) {
    el.hp = 0;
    el.dead = true;
  }
  const res = stepEliteQuotaProgression(combat, director);
  assert.equal(res.spawnedBoss, true);
  assert.equal(getEliteQuotaStatus(director).bossSpawned, true);
  assert.equal(combat.enemies.some((e) => e.isBoss), true);
  assert.equal(isWaveCleared(combat), false, 'Wave stays open until guardian boss is defeated');

  // Defeat all remaining enemies -> wave clears
  for (const e of combat.enemies) { e.hp = 0; e.dead = true; }
  assert.equal(isWaveCleared(combat), true);
});

test('Legacy amethyst_graze & grazes saves migrate silently and KIZUNA.html has zero graze HUD', () => {
  const fuzzInputs = [
    { grazes: 99999, offer: { slot: 5, id: 'amethyst_graze_w4_s1', archetypeId: 'amethyst_graze', stat: '+10% Graze Dash CDR', priceGold: 150, purchased: false } },
    { grazes: -5, offer: { slot: 2, id: 'amethyst_graze_legacy', archetypeId: 'amethyst_graze', stat: 'Graze', priceGold: 100, purchased: true } },
    { grazes: 'corrupt', offer: null },
  ];
  for (const f of fuzzInputs) {
    const raw = createDefaultSaveData();
    raw.activeRun = {
      wave: 4,
      mainLevelIndex: 4,
      gold: 250,
      grazes: f.grazes,
      equipped: { leftArm: null, rightArm: null, neck: null },
      backpack: [],
      gemVendorOffers: f.offer ? [f.offer] : [],
    };
    const migrated = migrateAndSanitizeSave(raw);
    assert.equal('grazes' in migrated.activeRun, false, 'Legacy grazes field must be dropped cleanly on migration');
    if (f.offer) {
      assert.equal(migrated.activeRun.gemVendorOffers[0].archetypeId, 'amethyst_cdr');
      assert.equal(migrated.activeRun.gemVendorOffers[0].stat, '+10% Dash Cooldown Reduction');
    }
  }

  const html = fs.readFileSync('KIZUNA.html', 'utf8');
  assert.equal(html.includes("case 'amethyst_graze':"), false, 'KIZUNA.html shop switch must not reference amethyst_graze');
  assert.equal(html.includes('hud-graze'), false, 'KIZUNA.html HUD must not include graze readout');
  assert.equal(html.includes('grazeCount'), false, 'KIZUNA.html must not track grazeCount');
  assert.equal(html.includes('useEliteQuota:'), true, 'KIZUNA.html must wire useEliteQuota for live descent waves');
});

test('600-tick combat simulation hash parity proves determinism across identical seeds', () => {
  const runSim = (seed) => {
    const combat = createCombatState({ rng: createSeededRng(seed), heroBase: 'sev' });
    const schedule = createRunSchedule(seed, 0);
    const director = createDirectorState({ seed, ngPlusLevel: 0, schedule });
    spawnMainLevelEncounter(combat, director, 1, { useEliteQuota: true });
    for (let tick = 0; tick < 600; tick++) {
      combat.input.right = tick % 120 < 60;
      combat.input.left = !combat.input.right;
      combat.input.up = tick % 90 < 45;
      combat.input.down = !combat.input.up;
      stepCombatFrame(combat, (st) => {
        if (tick % 30 === 0) stepEliteQuotaProgression(st, director);
      });
    }
    return computeSimStateHash(combat);
  };
  assert.equal(runSim(1337), runSim(1337), 'Identical seeds must produce bit-identical 600-tick hashes');
});
