import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import {
  createCandidateCompareLedger,
  PREVIEW_MODES,
  COLD_TEST_VERDICTS,
  DEFAULT_EVOLUTION_CANDIDATES,
  getActiveVisualMode,
} from '../src/forge/candidate_compare_ledger.mjs';
import { buildSandboxMasterSyncBundle } from '../src/forge/excel_sync_exporter.mjs';
import { renderCandidatePreview } from '../src/forge/candidate_preview_renderer.mjs';
import { CANONICAL_BOSS_ATTACK_SPECS } from '../src/game/boss_attack_catalog.mjs';
import { MASTER_233_ITEMS_CATALOG } from '../src/shared/kizuna_items_db_233.mjs';

function makeMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => { map.set(k, String(v)); },
    removeItem: (k) => { map.delete(k); },
  };
}

function makeMockCtx() {
  const ops = [];
  return {
    ops,
    save: () => ops.push(['save']),
    restore: () => ops.push(['restore']),
    beginPath: () => ops.push(['beginPath']),
    closePath: () => {},
    moveTo: () => {},
    lineTo: () => {},
    arc: () => {},
    ellipse: () => {},
    rect: () => {},
    clip: () => {},
    fill: () => ops.push(['fill']),
    stroke: () => ops.push(['stroke']),
    fillRect: () => ops.push(['fillRect']),
    strokeRect: () => ops.push(['strokeRect']),
    fillText: (t) => ops.push(['fillText', String(t)]),
    setLineDash: () => {},
    translate: () => {},
    rotate: () => {},
    scale: () => {},
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    lineCap: 'butt',
    font: '',
    textAlign: 'left',
    textBaseline: 'alphabetic',
    globalAlpha: 1,
  };
}

test('1. Immutable pre-upgrade Sandbox archive matches SHA-256 lock and live Sandbox mounts Unified Studio', () => {
  const archivePath = 'pipeline/archive/KIZUNA_CREATOR_SANDBOX.pre_upgrade.html';
  assert.equal(fs.existsSync(archivePath), true);
  const locks = JSON.parse(fs.readFileSync('pipeline/approved_protected_locks.json', 'utf8'));
  const archiveSha = crypto.createHash('sha256').update(fs.readFileSync(archivePath)).digest('hex');
  assert.equal(archiveSha, locks.files[archivePath].sha256);

  const liveHtml = fs.readFileSync('KIZUNA_CREATOR_SANDBOX.html', 'utf8');
  assert.ok(liveHtml.includes('/src/forge/unified_studio_ui.mjs'), 'Live Sandbox must mount Unified Studio overlay');
  assert.ok(liveHtml.includes('/src/forge/sandbox_calibration_overlay.mjs'), 'Live Sandbox must preserve calibration overlay');
  assert.ok(liveHtml.includes('id="canvasStage"'), 'Live Sandbox must preserve original stage canvas');
});

test('2. CandidateCompareLedger supports BEFORE / CANDIDATE / SPLIT toggle, verdicts, notes, and prompt export', () => {
  const storage = makeMemoryStorage();
  const ledger = createCandidateCompareLedger({ storage, useBroadcastChannel: false });
  assert.equal(ledger.getGlobalMode(), PREVIEW_MODES.CANDIDATE);
  assert.equal(getActiveVisualMode(), 'CANDIDATE');

  ledger.setGlobalMode(PREVIEW_MODES.BEFORE);
  assert.equal(getActiveVisualMode(), 'BEFORE');

  ledger.setAssetMode('vfx_isoka_bungee_gum', PREVIEW_MODES.SPLIT);
  assert.equal(ledger.resolveMode('vfx_isoka_bungee_gum'), 'SPLIT');

  ledger.setVerdict('vfx_fireball', COLD_TEST_VERDICTS.KEEP_CANDIDATE, 'Crisp flame plume');
  ledger.setVerdict('vfx_ice_cage', COLD_TEST_VERDICTS.KEEP_ORIGINAL, 'Prefer flatter outline');
  assert.equal(ledger.resolveMode('vfx_fireball'), 'CANDIDATE');
  assert.equal(ledger.resolveMode('vfx_ice_cage'), 'BEFORE');

  const prompt = ledger.exportVerdictPromptMarkdown();
  assert.ok(prompt.includes('[KEEP_CANDIDATE] Fireball & Pyro Plume'));
  assert.ok(prompt.includes('Crisp flame plume'));
  assert.ok(prompt.includes('[KEEP_ORIGINAL] Frost Ice Cage Barricade'));
  ledger.dispose();
});

test('3. SpreadsheetML Excel exporter emits 3 valid sheets covering all 210 attacks and 233 canonical items', () => {
  const bundle = buildSandboxMasterSyncBundle({
    bossAttackSpecs: CANONICAL_BOSS_ATTACK_SPECS,
    itemsCatalog: MASTER_233_ITEMS_CATALOG,
    evolutionCandidates: DEFAULT_EVOLUTION_CANDIDATES,
  });
  assert.ok(bundle.workbookXml.includes('<Worksheet ss:Name="BOSS_ATTACKS_210">'));
  assert.ok(bundle.workbookXml.includes('<Worksheet ss:Name="CANONICAL_ITEMS_233">'));
  assert.ok(bundle.workbookXml.includes('<Worksheet ss:Name="EVOLUTION_DIFF">'));
  assert.equal(bundle.diffJson.totalBossAttacks, 210);
  assert.equal(bundle.diffJson.totalCanonicalItems, 233);
  assert.equal(bundle.diffJson.totalEvolutionCandidates, DEFAULT_EVOLUTION_CANDIDATES.length);
});

test('4. Candidate preview renderer draws BEFORE, CANDIDATE, and SPLIT for every evolution candidate without errors', () => {
  for (const cand of DEFAULT_EVOLUTION_CANDIDATES) {
    for (const mode of ['BEFORE', 'CANDIDATE', 'SPLIT']) {
      const ctx = makeMockCtx();
      renderCandidatePreview(ctx, 640, 320, cand.id, mode, 0.45, 0.5);
      const labels = ctx.ops.filter((o) => o[0] === 'fillText').map((o) => o[1]);
      assert.ok(labels.length > 0, `Expected drawn output for ${cand.id} (${mode})`);
    }
  }
});

test('5. Reusable ledger & exporter run cleanly on an unrelated future-game fixture with zero KIZUNA IDs', () => {
  const storage = makeMemoryStorage();
  const futureCandidates = [
    {
      id: 'space_laser_beam',
      category: 'VFX',
      bossId: 'dreadnought',
      attackId: 'M1',
      title: 'Plasma Lance',
      beforeDesc: 'Flat cyan line',
      candidateDesc: 'Core plasma arc with ionized wake',
      material: 'LIGHTNING',
    },
  ];
  const ledger = createCandidateCompareLedger({ storage, candidates: futureCandidates, useBroadcastChannel: false });
  ledger.setVerdict('space_laser_beam', COLD_TEST_VERDICTS.KEEP_CANDIDATE, 'Reads well at 60Hz');
  const prompt = ledger.exportVerdictPromptMarkdown();
  assert.ok(prompt.includes('Plasma Lance'));
  assert.ok(!prompt.includes('frost'));
  assert.ok(!prompt.includes('isoka'));
  ledger.dispose();
});

test('6. KIZUNA.html wires visual mode toggle button and BroadcastChannel sync handler', () => {
  const html = fs.readFileSync('KIZUNA.html', 'utf8');
  assert.ok(html.includes('id="ctb-visual-mode"'), 'KIZUNA.html top bar must expose visual mode toggle');
  assert.ok(html.includes("msg?.type === 'VISUAL_MODE_CHANGED'"), 'KIZUNA.html must handle live VISUAL_MODE_CHANGED');
  assert.ok(html.includes("msg?.type === 'VERDICT_UPDATED'"), 'KIZUNA.html must handle live VERDICT_UPDATED');
});

test('7. 210-slot QC report file contains exact 30x7=210 attack rows with honest review status', () => {
  const qc = fs.readFileSync('pipeline/KIZUNA_210_ATTACK_RESTORATION_QC.md', 'utf8');
  const dataRows = qc.split('\n').filter((line) => /^\| [a-z0-9_]+ \| A0[1-7] \|/.test(line));
  assert.equal(dataRows.length, 210, `Expected exactly 210 QC rows, found ${dataRows.length}`);
  assert.ok(!qc.includes('210/210 APPROVED'), 'Must never fake 210/210 creator approval');
});
