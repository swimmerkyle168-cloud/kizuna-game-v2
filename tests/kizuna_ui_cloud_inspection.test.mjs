import test from 'node:test';
import assert from 'node:assert/strict';

import {
  MASTER_233_ITEMS_CATALOG,
  createStarterEconomy,
  rollLootDropForWave,
  rollBossSignatureDrop,
} from '../src/game/loot_economy.mjs';
import { createSeededRng } from '../src/game/contracts.mjs';
import {
  createDefaultSaveData,
  exportSaveJson,
  importSaveJson,
  MAX_STASH_CAPACITY,
} from '../src/game/save_codex.mjs';
import {
  buildArtifactInspectionSnapshot,
} from '../src/game/artifact_inspector.mjs';
import {
  buildCloudSaveDocument,
  OperationType,
} from '../src/game/cloud_save.mjs';
import {
  createCombatState,
  stepCombatFrame,
} from '../src/game/combat_engine.mjs';
import {
  createDirectorState,
  spawnWaveEncounter,
  stepBossDirector,
} from '../src/game/boss_director.mjs';
import {
  DIRTY_DOZEN_CASES,
  verifyRulesSourceGuards,
} from '../firestore.rules.test.ts';

test('Shared Artifact Inspector builds non-destructive snapshots across rolled & catalog items', () => {
  const rng = createSeededRng(4242);
  const economy = createStarterEconomy(rng);
  const beforeSnapshot = JSON.stringify(economy);

  const uniqueDrop = rollBossSignatureDrop('frost', 12, rng) || MASTER_233_ITEMS_CATALOG.find((i) => i.rarity === 'Unique');
  assert.ok(uniqueDrop, 'Expected a Unique boss drop or catalog artifact');

  const snapCandidate = buildArtifactInspectionSnapshot(uniqueDrop, economy);
  assert.equal(snapCandidate.id, uniqueDrop.id);
  assert.equal(snapCandidate.isEquipped, false);
  assert.ok(snapCandidate.stats.length >= 1, 'Expected formatted stat entries');
  assert.ok(snapCandidate.spell, 'Expected spell telemetry object');

  const equippedSnap = buildArtifactInspectionSnapshot(economy.equipped.weapon, economy);
  assert.equal(equippedSnap.isEquipped, true);
  assert.equal(equippedSnap.comparison.current, null);

  // Rolled Magic/Rare item formatting
  const magicItem = rollLootDropForWave(5, 25, false, rng);
  const magicSnap = buildArtifactInspectionSnapshot(magicItem, economy);
  assert.ok(magicSnap.stats.some((s) => s.label.includes('Attack Range')));

  // Verify non-destructive guarantee: economy unchanged
  assert.equal(JSON.stringify(economy), beforeSnapshot);
});

test('Portable JSON save round-trip and Cloud Backup blueprint schema guards enforce bounds & zero PII', () => {
  const save = createDefaultSaveData();
  save.stashUnlocked = true;
  save.stats.victories = 2;
  save.stats.highestWave = 31;
  save.discoveredItems = Array.from({ length: 300 }, (_, i) => `item_${i}_${'x'.repeat(100)}`);
  save.stash = Array.from({ length: 75 }, (_, i) => ({ id: `stash_${i}`, name: `Relic ${i}`, rarity: 'Unique', type: 'Sword', extraGarbage: new Array(20).fill(1) }));

  // Portable export/import round-trip
  const jsonText = exportSaveJson(save);
  const reimported = importSaveJson(jsonText, null);
  assert.equal(reimported.stash.length, MAX_STASH_CAPACITY);
  assert.equal(reimported.stashUnlocked, true);

  // Cloud save document builder synced with firebase-blueprint.json & firestore.rules
  const cloudDoc = buildCloudSaveDocument(save, 'user_abc123');
  assert.equal(cloudDoc.ownerId, 'user_abc123');
  assert.equal(cloudDoc.schemaVersion, 2);
  assert.equal(cloudDoc.stashCount, 60);
  assert.equal(cloudDoc.highestWave, 31);
  assert.equal(cloudDoc.victories, 2);
  assert.equal(cloudDoc.payload.stash.length, 60);
  assert.equal(cloudDoc.payload.discoveredItems.length, 250);
  assert.ok(cloudDoc.payload.discoveredItems.every((s) => s.length <= 80));
  assert.equal('email' in cloudDoc, false);
  assert.equal('phone' in cloudDoc, false);
  assert.equal(OperationType.UPDATE, 'update');

  // Invalid UID rejection
  assert.throws(() => buildCloudSaveDocument(save, 'bad/uid!'), /INVALID_OWNER_UID/);

  // Verify Dirty Dozen & firestore.rules structural assertions
  assert.equal(verifyRulesSourceGuards(), DIRTY_DOZEN_CASES.length);
});

test('Headless 60 Hz Dual-Boss Finale (Wave 31) simulation holds well within 16.67ms frame budget', () => {
  const rng = createSeededRng(9001);
  const combat = createCombatState({ heroBase: 'sev', rng });
  const director = createDirectorState();
  spawnWaveEncounter(combat, director, 31);
  combat.input.fire = true;
  combat.input.right = true;

  const frameTimes = [];
  for (let f = 0; f < 600; f++) {
    const t0 = performance.now();
    stepCombatFrame(combat, (st) => stepBossDirector(st, director), []);
    frameTimes.push(performance.now() - t0);
  }
  frameTimes.sort((a, b) => a - b);
  const p95 = frameTimes[Math.floor(frameTimes.length * 0.95)];
  assert.ok(p95 < 16.67, `Expected headless 60 Hz p95 < 16.67ms, got ${p95.toFixed(3)}ms`);
});
