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
  writeSaveData,
  loadSaveData,
  exportSaveJson,
  importSaveJson,
  createRecoverySnapshot,
  loadRecoverySnapshot,
  restoreFromRecoverySnapshot,
  compareSaveRevisions,
  validateAndRepairRestoredSave,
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
  ALL_16_SECURITY_CASES,
  verifyRulesSourceGuards,
} from '../firestore.rules.test.ts';

function makeMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => { map.set(k, String(v)); },
    removeItem: (k) => { map.delete(k); },
  };
}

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

  assert.equal('neck' in economy.equipped && 'leftArm' in economy.equipped && 'rightArm' in economy.equipped, true);
  assert.deepEqual(economy.equipped, { neck: null, leftArm: null, rightArm: null });
  economy.equipped.leftArm = uniqueDrop;
  const afterEquipSnapshot = JSON.stringify(economy);
  const equippedSnap = buildArtifactInspectionSnapshot(economy.equipped.leftArm, economy);
  assert.equal(equippedSnap.isEquipped, true);
  assert.equal(equippedSnap.comparison.current, null);
  assert.equal(JSON.stringify(economy), afterEquipSnapshot);
  economy.equipped.leftArm = null;

  const magicItem = rollLootDropForWave(5, 25, false, rng);
  const magicSnap = buildArtifactInspectionSnapshot(magicItem, economy);
  assert.ok(magicSnap.stats.some((s) => s.label.includes('Attack Range')));

  assert.equal(JSON.stringify(economy), beforeSnapshot);
});

test('Portable JSON save & Cloud Backup blueprint schema guards enforce monotonic revision, size limits & zero PII', () => {
  const save = createDefaultSaveData();
  save.stashUnlocked = true;
  save.stats.victories = 2;
  save.stats.highestWave = 31;
  save.discoveredItems = Array.from({ length: 300 }, (_, i) => `item_${i}_${'x'.repeat(100)}`);
  save.stash = Array.from({ length: 75 }, (_, i) => ({
    id: `rand_stash_${i}`,
    name: `Relic ${i}`,
    rarity: 'Unique',
    type: 'Sword',
    stars: 2,
    extraGarbage: new Array(20).fill(1),
  }));

  const storage = makeMemoryStorage();
  writeSaveData(save, storage);
  assert.equal(save.saveRevision, 2);

  const jsonText = exportSaveJson(save);
  const reimported = importSaveJson(jsonText, storage);
  assert.equal(reimported.stash.length, MAX_STASH_CAPACITY);
  assert.equal(reimported.stashUnlocked, true);
  assert.ok(reimported.saveRevision >= 3);

  const t0 = performance.now();
  const cloudDoc = buildCloudSaveDocument(reimported, 'user_abc123');
  const buildMs = performance.now() - t0;
  const docBytes = Buffer.byteLength(JSON.stringify(cloudDoc), 'utf8');

  assert.ok(buildMs < 20, `Cloud serialization should remain fast (<20ms), got ${buildMs.toFixed(2)}ms`);
  assert.ok(docBytes < 200_000, `Cloud doc bytes should remain compact, got ${docBytes}`);
  assert.equal(cloudDoc.ownerId, 'user_abc123');
  assert.equal(cloudDoc.schemaVersion, 3);
  assert.equal(cloudDoc.saveRevision, reimported.saveRevision);
  assert.ok(typeof cloudDoc.backupTimestampMs === 'number' && cloudDoc.backupTimestampMs > 0);
  assert.equal(cloudDoc.stashCount, 60);
  assert.equal(cloudDoc.highestWave, 31);
  assert.equal(cloudDoc.victories, 2);
  assert.equal(cloudDoc.payload.stash.length, 60);
  assert.equal(cloudDoc.payload.discoveredItems.length, 250);
  assert.ok(cloudDoc.payload.discoveredItems.every((s) => s.length <= 80));
  assert.equal('email' in cloudDoc, false);
  assert.equal('phone' in cloudDoc, false);
  assert.equal(OperationType.UPDATE, 'update');

  assert.throws(() => buildCloudSaveDocument(reimported, 'bad/uid!'), /INVALID_OWNER_UID/);
  assert.equal(verifyRulesSourceGuards(), ALL_16_SECURITY_CASES.length);
  assert.equal(ALL_16_SECURITY_CASES.length, 16);
});

test('Restore Gate enforces automatic local recovery snapshot, revision conflict diffing & tampered payload rejection', () => {
  const storage = makeMemoryStorage();
  const validCatalogIds = new Set(MASTER_233_ITEMS_CATALOG.map((it) => it.id));

  const localSave = createDefaultSaveData();
  localSave.stats.highestWave = 14;
  localSave.stats.victories = 1;
  localSave.stashUnlocked = true;
  localSave.stash = [{ id: 'frostlance', name: 'Frostlance', rarity: 'Unique', type: 'Spear', element: 'ice', stars: 1 }];
  writeSaveData(localSave, storage);

  const cloudCandidate = createDefaultSaveData();
  cloudCandidate.saveRevision = 9;
  cloudCandidate.stats.highestWave = 31;
  cloudCandidate.stats.victories = 2;
  cloudCandidate.stashUnlocked = true;
  cloudCandidate.stash = [
    { id: 'frostlance', name: 'Frostlance', rarity: 'Unique', type: 'Spear', element: 'ice', stars: 9 },
    { id: 'forged_fake_id', name: 'Hack Blade', rarity: 'Mythic', type: 'Sword' },
  ];
  cloudCandidate.secrets.feathers = 99;

  // Conflict diff check
  const diff = compareSaveRevisions(localSave, cloudCandidate);
  assert.equal(diff.diffFound, true);
  assert.equal(diff.requiresConfirmation, true);
  assert.equal(diff.direction, 'cloud_newer');

  // Post-restore validation & repair (valid owner, supports both v2 and v3 schemas, clamps out-of-range stars/feathers, drops fake item ID)
  const validResV2 = validateAndRepairRestoredSave(cloudCandidate, validCatalogIds, 'user_1', { ownerId: 'user_1', schemaVersion: 2 });
  assert.equal(validResV2.ok, true);
  const validRes = validateAndRepairRestoredSave(cloudCandidate, validCatalogIds, 'user_1', { ownerId: 'user_1', schemaVersion: 3 });
  assert.equal(validRes.ok, true);
  assert.equal(validRes.saveData.stash.length, 1);
  assert.equal(validRes.saveData.stash[0].stars, 2);
  assert.equal(validRes.saveData.secrets.feathers, 5);
  assert.ok(validRes.repairedCount >= 2);

  // Automatic local recovery snapshot before restore, plus one-click rollback
  const snap = createRecoverySnapshot(localSave, storage, 'pre_cloud_restore');
  assert.ok(snap && loadRecoverySnapshot(storage));
  writeSaveData(validRes.saveData, storage);
  assert.equal(loadSaveData(storage).stats.highestWave, 31);

  const rolledBack = restoreFromRecoverySnapshot(storage);
  assert.equal(rolledBack.ok, true);
  assert.equal(loadSaveData(storage).stats.highestWave, 14);

  // Corrupted / privilege-escalated / wrong-owner payloads must be rejected cleanly without mutating localSave
  const beforeRaw = storage.getItem('KIZUNA_PLAYABLE_SAVE_V2');
  const adminTamper = { ...createDefaultSaveData(), isAdmin: true };
  assert.equal(validateAndRepairRestoredSave(adminTamper, validCatalogIds, 'user_1').ok, false);
  assert.equal(validateAndRepairRestoredSave(cloudCandidate, validCatalogIds, 'user_1', { ownerId: 'user_2', schemaVersion: 3 }).ok, false);
  assert.equal(validateAndRepairRestoredSave({ version: 99 }, validCatalogIds, 'user_1').ok, false);
  assert.equal(storage.getItem('KIZUNA_PLAYABLE_SAVE_V2'), beforeRaw);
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
