import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import {
  AssetRegistry,
  buildDefaultAssetRegistry,
  DEFAULT_FORGE_ASSET_REGISTRY,
} from '../src/forge/asset_registry.mjs';
import { generateItemContactSheet } from '../scripts/tools/item_contact_sheet_generator.mjs';
import { validateAllPackSockets } from '../scripts/tools/validate_pack_sockets.mjs';
import { generateTelegraphEnvelopes } from '../scripts/tools/generate_telegraph_envelopes.mjs';
import { evaluateIncrementalBakePlan } from '../scripts/tools/incremental_kpack_baker.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

test('1. Part Catalog AssetRegistry enforces version, owner, dimensions, draft tracking, and zero kizuna-2-handoff paths', () => {
  const reg = buildDefaultAssetRegistry();
  const schema = reg.validateAssetCatalogSchema();
  assert.equal(schema.valid, true, `Schema issues: ${JSON.stringify(schema.issues)}`);
  assert.equal(schema.handoffPathCount, 0);
  assert.ok(schema.total >= 530);
  assert.ok(schema.draftCount >= 1);

  const summary = reg.getSummary();
  assert.ok(summary.byApprovalStatus);
  assert.equal(summary.byApprovalStatus.draft, schema.draftCount);

  const drafts = reg.getDraftAssets();
  assert.ok(drafts.length >= 1);
  assert.ok(drafts.every((d) => d.approvalStatus === 'draft'));

  const first = drafts[0];
  assert.ok(first.version);
  assert.ok(first.owner);
  assert.ok(first.author);
  assert.ok(first.dimensions && first.dimensions.widthWu > 0);
  assert.ok(Array.isArray(first.dependencies));

  const custom = new AssetRegistry();
  custom.register({ id: 'test_draft_part', approvalStatus: 'draft' });
  assert.equal(custom.getDraftAssets().length, 1);
  custom.setApprovalStatus('test_draft_part', 'approved');
  assert.equal(custom.getDraftAssets().length, 0);
  assert.equal(custom.resolveById('test_draft_part').approvalStatus, 'approved');
  assert.equal(DEFAULT_FORGE_ASSET_REGISTRY.validateAssetCatalogSchema().valid, true);
});

test('2. All 4 CLI tools in scripts/tools/ support --help and produce valid structured reports', () => {
  const tools = [
    'scripts/tools/item_contact_sheet_generator.mjs',
    'scripts/tools/validate_pack_sockets.mjs',
    'scripts/tools/generate_telegraph_envelopes.mjs',
    'scripts/tools/incremental_kpack_baker.mjs',
  ];
  for (const rel of tools) {
    const out = execFileSync(process.execPath, [rel, '--help'], { cwd: ROOT, encoding: 'utf8' });
    assert.ok(out.includes('Usage:'), `${rel} --help must print usage`);
  }

  const sheet = generateItemContactSheet({ threshold: 0.72 });
  assert.equal(sheet.totalItems, 233);
  assert.equal(sheet.classes.length, 9);

  const sockets = validateAllPackSockets();
  assert.ok(sockets.scannedPacks >= 25);
  assert.ok(sockets.completePacks >= 1);

  const envelopes = generateTelegraphEnvelopes({ bossFilter: 'wobble' });
  assert.equal(envelopes.bossCount, 1);
  assert.equal(envelopes.slotCount, 7);
  assert.ok(envelopes.entries.every((e) => e.alignmentMetrics && Array.isArray(e.telegraphShapes)));

  const bakePlan = evaluateIncrementalBakePlan();
  assert.equal(bakePlan.ok, true);
  assert.equal(bakePlan.protectedDrift.length, 0);
  assert.ok(bakePlan.skippedProtectedPacks.includes('models/pack/boss_ronin.kpack.json'));

  let blockedExit = 0;
  try {
    execFileSync(process.execPath, ['scripts/tools/incremental_kpack_baker.mjs', '--target=boss_ronin'], {
      cwd: ROOT,
      encoding: 'utf8',
      stdio: 'pipe',
    });
  } catch (err) {
    blockedExit = err.status || 1;
  }
  assert.equal(blockedExit, 2, 'Protected benchmark rebake must abort cleanly with exit code 2');
});

test('3. KIZUNA_CHARACTER_FORGE.html exposes new Forge, Catalog & Item Studio tooling without render-loop regressions', () => {
  const html = fs.readFileSync(path.join(ROOT, 'KIZUNA_CHARACTER_FORGE.html'), 'utf8');
  const requiredTokens = [
    'selCatalogStatus',
    'catalogSchemaBanner',
    'itemForgeIoUMeter',
    'btnOpenAll233ContactSheet',
    'dlg233ContactSheet',
    'SecondarySpringSolver',
    'POSE_LIBRARY',
    'JOINT_LIMITS',
    'paintVertexBoneWeights',
    'verifyVisualDiffGate',
    'verifyClipDistinctnessGate',
    'assembleModularWeapon',
  ];
  for (const tok of requiredTokens) {
    assert.ok(html.includes(tok), `KIZUNA_CHARACTER_FORGE.html missing required CMP-24 token: ${tok}`);
  }
  assert.equal((html.match(/ctx\.filter/g) || []).length, 0);
  assert.equal((html.match(/shadowBlur/g) || []).length, 0);
  assert.equal((html.match(/createRadialGradient/g) || []).length, 1);
});
