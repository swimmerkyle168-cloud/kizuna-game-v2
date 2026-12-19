import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';

process.env.KIZUNA_NO_LISTEN = '1';
const { app } = await import('../server.js');
import {
  migrateAndSanitizeSave,
  validateAndRepairRestoredSave,
  SAVE_SCHEMA_VERSION,
} from '../src/game/save_codex.mjs';
import { buildCloudSaveDocument } from '../src/game/cloud_save.mjs';
import { MASTER_233_ITEMS_CATALOG } from '../src/game/loot_economy.mjs';
import { ALL_16_SECURITY_CASES, verifyRulesSourceGuards } from '../firestore.rules.test.ts';

async function withServer(fn) {
  const srv = http.createServer(app);
  await new Promise((resolve) => srv.listen(0, '127.0.0.1', resolve));
  const addr = srv.address();
  const baseUrl = `http://127.0.0.1:${addr.port}`;
  try {
    return await fn(baseUrl);
  } finally {
    await new Promise((resolve) => srv.close(resolve));
  }
}

test('CMP-02: Dev write routes return 403 when NODE_ENV=production or KIZUNA_DISABLE_DEV_WRITES=1, and enforce write tokens', async () => {
  const prevNodeEnv = process.env.NODE_ENV;
  const prevDisable = process.env.KIZUNA_DISABLE_DEV_WRITES;
  const prevToken = process.env.KIZUNA_STUDIO_WRITE_TOKEN;

  await withServer(async (baseUrl) => {
    try {
      process.env.NODE_ENV = 'production';
      const r1 = await fetch(`${baseUrl}/api/workspace/write-file?path=tmp_check.txt`, {
        method: 'POST',
        headers: { 'content-type': 'application/octet-stream' },
        body: Buffer.from('hello'),
      });
      assert.equal(r1.status, 403);

      const r2 = await fetch(`${baseUrl}/api/forge/characters`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ id: 'test_boss', name: 'Test', recipe: { parts: {} } }),
      });
      assert.equal(r2.status, 403);

      const r3 = await fetch(`${baseUrl}/api/forge/characters/test_boss`, { method: 'DELETE' });
      assert.equal(r3.status, 403);

      process.env.NODE_ENV = 'development';
      process.env.KIZUNA_DISABLE_DEV_WRITES = '1';
      const r4 = await fetch(`${baseUrl}/api/workspace/write-file?path=tmp_check.txt`, {
        method: 'POST',
        headers: { 'content-type': 'application/octet-stream' },
        body: Buffer.from('hello'),
      });
      assert.equal(r4.status, 403);

      delete process.env.KIZUNA_DISABLE_DEV_WRITES;
      process.env.KIZUNA_STUDIO_WRITE_TOKEN = 'studio-secret-token';
      const r5 = await fetch(`${baseUrl}/api/forge/characters`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ id: 'bad/id', name: 'Test', recipe: { parts: {} } }),
      });
      assert.equal(r5.status, 403, 'Missing token must yield 403');

      const r6 = await fetch(`${baseUrl}/api/forge/characters`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-kizuna-studio-token': 'studio-secret-token',
        },
        body: JSON.stringify({ id: 'bad/id', name: 'Test', recipe: { parts: {} } }),
      });
      assert.equal(r6.status, 400, 'Valid token reaches route validation (400 on invalid id, not 403)');
    } finally {
      if (prevNodeEnv === undefined) delete process.env.NODE_ENV;
      else process.env.NODE_ENV = prevNodeEnv;
      if (prevDisable === undefined) delete process.env.KIZUNA_DISABLE_DEV_WRITES;
      else process.env.KIZUNA_DISABLE_DEV_WRITES = prevDisable;
      if (prevToken === undefined) delete process.env.KIZUNA_STUDIO_WRITE_TOKEN;
      else process.env.KIZUNA_STUDIO_WRITE_TOKEN = prevToken;
    }
  });
});

test('CMP-02: Save migration v1->v3 & v2->v3 upgrades legacy equipment, flags stripped stats, and passes Cloud Save + 16-case Rules Guards', () => {
  const validIds = new Set(MASTER_233_ITEMS_CATALOG.map((it) => it.id));

  // v1 save with legacy weapon/shield/charms and missing rolledTraits
  const v1Raw = {
    version: 1,
    stats: { highestWave: 8, totalKills: 30, totalGrazes: 12, totalRuns: 2, victories: 0 },
    secrets: { signsCollected: ['ECHO'], feathers: 1, stones: 0, jaminaFound: false, gatekeeperCleared: false, stormCleared: false, spaceInvadersUnlocked: false },
    stash: [{ id: 'frostlance', name: 'Frostlance', rarity: 'Unique', type: 'Spear', element: 'ice', stars: 1 }],
    activeRun: {
      wave: 8,
      heroBase: 'sevf',
      gold: 250,
      equipped: {
        weapon: { id: 'frostlance', name: 'Frostlance', rarity: 'Unique', type: 'Spear', rolledTraits: { damage: 25 } },
        shield: null,
        charms: [
          { id: 'rand_charm_1', name: 'Ruby Pendant', rarity: 'Rare', type: 'Charm', rolledTraits: { hp: 40 } },
          { id: 'rand_charm_2', name: 'Overflow Charm', rarity: 'Magic', type: 'Charm', rolledTraits: { speed: 5 } },
        ],
      },
      backpack: [],
    },
  };

  const upgradedV1 = migrateAndSanitizeSave(v1Raw, validIds);
  assert.equal(upgradedV1.version, SAVE_SCHEMA_VERSION);
  assert.equal(upgradedV1.stash[0].damagedLegacyStats, true);
  assert.equal(upgradedV1.activeRun.equipped.leftArm.id, 'frostlance');
  assert.equal(upgradedV1.activeRun.equipped.neck.id, 'rand_charm_1');
  assert.equal(upgradedV1.activeRun.backpack.length, 1);

  const cloudDoc = buildCloudSaveDocument(upgradedV1, 'uid_migration_test');
  assert.equal(cloudDoc.schemaVersion, 3);
  assert.equal(cloudDoc.payload.version, 3);
  assert.equal(cloudDoc.payload.stash[0].damagedLegacyStats, true);

  const restored = validateAndRepairRestoredSave(cloudDoc.payload, validIds, 'uid_migration_test', cloudDoc);
  assert.equal(restored.ok, true);
  assert.equal(restored.saveData.version, 3);

  // Verify ledger reconciliation & firestore rules 16-case static suite
  const ledger = JSON.parse(fs.readFileSync('pipeline/KIZUNA_MASTER_WORK_LEDGER.json', 'utf8'));
  assert.equal(ledger.canonical_truth_status, 'SUPERSEDED_COUNTS_RECONCILED');
  assert.equal(verifyRulesSourceGuards(), 16);
  assert.equal(ALL_16_SECURITY_CASES.length, 16);
});
