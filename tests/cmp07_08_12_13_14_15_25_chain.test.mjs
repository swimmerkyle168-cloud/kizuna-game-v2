import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import { CANONICAL_BOSS_PROJECTILE_KEYS } from '../src/game/boss_attack_catalog.mjs';
import {
  DACERD_STORY,
  MILESTONE_DIALOGUE_BEATS,
  getMilestoneBossDialogue,
} from '../src/game/dacerd_story.mjs';
import {
  EXCEL_TBD_BOSS_SLOTS,
} from '../src/game/contracts.mjs';
import {
  REGULAR_24_BOSS_IDS,
  HOLLOW_WARDEN_TRIGGER_CONFIG,
  RUN_LOOP_RULES,
  createDirectorState,
  evaluatePipPopAntiOverlapCorridor,
  getEliteQuotaForWave,
  shouldTriggerWaveSpawn,
  shouldTriggerWave1Fallback,
  rollHollowWardenStoneTrigger,
  activateHollowWardenStone,
  isScheduledBossDefeated,
  generateGemVendorOffers,
  run300SeededRunProof,
} from '../src/game/boss_director.mjs';
import {
  createDefaultSaveData,
  resetRunSecretsForNewRun,
} from '../src/game/save_codex.mjs';

test('CMP-08: Missing packs baked on disk, manifest updated, and 30/30 canonical boss projectile keys non-empty', () => {
  for (const file of ['core_secrets.kpack.json', 'boss_gatekeeper.kpack.json', 'boss_storm.kpack.json', 'core_insects.kpack.json']) {
    const full = `models/pack/${file}`;
    assert.equal(fs.existsSync(full), true, `Missing ${full}`);
    const data = JSON.parse(fs.readFileSync(full, 'utf8'));
    assert.equal(data.schema, 'KIZUNA_KPACK_RLE_V1');
    assert.equal(Boolean(data.fallback), false, `${file} must not be an empty fallback`);
    assert.ok(Object.keys(data.projectiles || {}).length >= 2, `${file} must contain authored projectiles`);
  }

  const secretsPack = JSON.parse(fs.readFileSync('models/pack/core_secrets.kpack.json', 'utf8'));
  assert.ok(secretsPack.entities.hollow_summoning_stone, 'Missing hollow_summoning_stone entity in core_secrets.kpack.json');

  const manifest = JSON.parse(fs.readFileSync('models/pack/pack_manifest.json', 'utf8'));
  assert.ok(manifest.packs.core_secrets?.bytes > 500);
  assert.ok(manifest.packs.boss_gatekeeper?.bytes > 500);
  assert.ok(manifest.packs.boss_storm?.bytes > 500);
  assert.ok(manifest.packs.core_insects?.projCount >= 6);

  const ids = Object.keys(CANONICAL_BOSS_PROJECTILE_KEYS);
  assert.equal(ids.length, 30);
  for (const id of ids) {
    assert.ok(Array.isArray(CANONICAL_BOSS_PROJECTILE_KEYS[id]) && CANONICAL_BOSS_PROJECTILE_KEYS[id].length >= 2, `Empty projectile keys for ${id}`);
  }
});

test('CMP-07: Milestone boss dialogue beats cover key encounters & reflect Hollow Warden Tristram trigger', () => {
  assert.equal(DACERD_STORY.length, 31);
  const w27 = DACERD_STORY.find((d) => d.wave === 27);
  assert.ok(w27.line.toLowerCase().includes('optional hollow warden'));
  assert.ok(w27.line.toLowerCase().includes('floor boss still waits'));

  for (const id of ['frost', 'ronin', 'porkking', 'hollowwarden', 'gatekeeper', 'storm', 'pip_pop', 'ng_plus_crown']) {
    assert.ok(MILESTONE_DIALOGUE_BEATS[id], `Missing milestone beat for ${id}`);
    const ent = getMilestoneBossDialogue(id, 'entrance');
    const def = getMilestoneBossDialogue(id, 'defeat');
    assert.ok(ent.line.length > 10 && def.line.length > 10);
  }
});

test('CMP-13: Pip & Pop anti-overlap dodge corridor coordinator enforces safe lane separation', () => {
  const safe = evaluatePipPopAntiOverlapCorridor({ x: 400, y: 240, hurtboxRadius: 36 }, { x: 700, y: 240, hurtboxRadius: 36 }, 96);
  assert.equal(safe.valid, true);
  assert.equal(safe.nudgeNeeded, false);

  const tight = evaluatePipPopAntiOverlapCorridor({ x: 500, y: 240, hurtboxRadius: 36 }, { x: 560, y: 240, hurtboxRadius: 36 }, 96);
  assert.equal(tight.valid, false);
  assert.equal(tight.nudgeNeeded, true);
  assert.ok(tight.recommendedShiftX > 0);
});

test('CMP-14: Keep EXCEL_SLOT_TBD flagged, enforce Hollow Warden optional 3-Stone Tristram trigger, Run Loop rules & 300-run proof', () => {
  // 1. EXCEL_SLOT_TBD preserved per Creator ruling
  assert.ok(Object.keys(EXCEL_TBD_BOSS_SLOTS).length >= 3);
  for (const entry of Object.values(EXCEL_TBD_BOSS_SLOTS)) {
    assert.equal(entry.status, 'EXCEL_SLOT_TBD');
  }

  // 2. Hollow Warden optional Tristram 3-Stone trigger (max 1/run, never replaces scheduled boss)
  assert.equal(HOLLOW_WARDEN_TRIGGER_CONFIG.assignment, 'OPTIONAL_TRISTRAM_3_STONE_TRIGGER');
  assert.equal(HOLLOW_WARDEN_TRIGGER_CONFIG.replacesLevelBoss, false);
  assert.equal(REGULAR_24_BOSS_IDS.includes('hollowwarden'), false);

  const dir = createDirectorState({ seed: 42 });
  const roll1 = rollHollowWardenStoneTrigger(dir, () => 0.1);
  assert.equal(roll1.triggered, true);
  assert.equal(roll1.stones, 3);
  const roll2 = rollHollowWardenStoneTrigger(dir, () => 0.99);
  assert.equal(roll2.alreadyRolled, true);
  assert.equal(roll2.triggered, true);

  const simState = {
    arenaW: 1280,
    enemies: [{ id: 'sched_ronin', bossId: 'ronin', isBoss: true, isOptionalTristramBoss: false, hp: 1000, dead: false }],
  };
  assert.equal(activateHollowWardenStone(simState, dir, 0).summonedHollowWarden, false);
  assert.equal(activateHollowWardenStone(simState, dir, 1).summonedHollowWarden, false);
  assert.equal(activateHollowWardenStone(simState, dir, 1).ok, false); // duplicate rejected
  const third = activateHollowWardenStone(simState, dir, 2);
  assert.equal(third.ok, true);
  assert.equal(third.summonedHollowWarden, true);
  assert.equal(third.scheduledBossStillRequired, true);
  assert.equal(simState.enemies.length, 2);

  // Defeating optional Hollow Warden alone MUST NOT clear scheduled boss
  const opt = simState.enemies.find((e) => e.isOptionalTristramBoss);
  opt.hp = 0; opt.dead = true;
  assert.equal(isScheduledBossDefeated(simState), false);
  simState.enemies[0].hp = 0; simState.enemies[0].dead = true;
  assert.equal(isScheduledBossDefeated(simState), true);

  // 3. Full Run Loop rules
  assert.ok(getEliteQuotaForWave(1, 0) >= 2 && getEliteQuotaForWave(30, 1) <= 4);
  assert.equal(shouldTriggerWaveSpawn({ elapsedSec: 29, playerDistFromSpawnPx: 600 }), false);
  assert.equal(shouldTriggerWaveSpawn({ elapsedSec: 30, playerDistFromSpawnPx: 600 }), true);
  assert.equal(shouldTriggerWaveSpawn({ elapsedSec: 5, playerDistFromSpawnPx: 480 }), true);
  assert.equal(shouldTriggerWave1Fallback({ wave: 1, elapsedSec: 89 }), false);
  assert.equal(shouldTriggerWave1Fallback({ wave: 1, elapsedSec: 90 }), true);
  assert.equal(shouldTriggerWave1Fallback({ wave: 2, elapsedSec: 120 }), false);

  // 4. 10-Offer Gem Vendor
  const offers = generateGemVendorOffers(12, 7, 1);
  assert.equal(offers.length, RUN_LOOP_RULES.gemVendorOfferCount);
  assert.equal(offers.length, 10);
  assert.equal(new Set(offers.map((o) => o.archetypeId)).size, 10);
  assert.ok(offers.every((o) => o.priceGold > 0));

  // 5. runSecrets NG+ reset preserves account codex unlocks
  const save = createDefaultSaveData();
  save.secrets.gatekeeperCleared = true;
  save.runSecrets.hollowStonesActivated = 3;
  save.runSecrets.hollowWardenTriggered = true;
  resetRunSecretsForNewRun(save);
  assert.equal(save.runSecrets.hollowStonesActivated, 0);
  assert.equal(save.runSecrets.hollowWardenTriggered, false);
  assert.equal(save.secrets.gatekeeperCleared, true);

  // 6. 300-run deterministic proof
  const proof = run300SeededRunProof(300);
  assert.equal(proof.runsVerified, 300);
  assert.equal(proof.violations, 0);
  assert.equal(proof.passed, true);
  assert.equal(proof.hollowInRegularPool, false);
  assert.ok(proof.hollowTriggerCount > 0 && proof.hollowTriggerCount < 300);
});

test('CMP-15: KIZUNA.html wires Gem Vendor (10 offers), Keybinds, Reduced Motion, Captions, FTUE Legend & Track B SP-only', () => {
  const html = fs.readFileSync('KIZUNA.html', 'utf8');
  assert.ok(html.includes('id="shop-gem-vendor-panel"'));
  assert.ok(html.includes('id="shop-gem-vendor-list"'));
  assert.ok(html.includes('id="set-reduced-motion"'));
  assert.ok(html.includes('id="set-audio-captions"'));
  assert.ok(html.includes('id="set-keybinds-grid"'));
  assert.ok(html.includes('id="ftue-telegraph-legend"'));
  assert.ok(html.includes('generateGemVendorOffers'));
  assert.ok(html.includes('3 Summoning Stones = Optional Hollow Warden'));
  assert.equal(/28[- ]Boss/i.test(html), false);
  assert.equal(/Host Co-op Room|Join Co-op/i.test(html), false, 'Track B v1.0 must hide stub multiplayer UI');
});
