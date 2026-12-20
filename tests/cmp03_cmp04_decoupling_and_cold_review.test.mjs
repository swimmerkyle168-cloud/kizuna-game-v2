import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

process.env.KIZUNA_NO_LISTEN = '1';
const { app } = await import('../server.js');
import { MATERIAL_BANKS } from '../src/shared/kizuna_3d_skeletal_engine.mjs';
import { CANONICAL_BOSS_META } from '../src/shared/kizuna_canonical_boss_adapter.mjs';
import { MODULAR_PART_CATALOG } from '../src/shared/kizuna_modular_part_kit.mjs';
import { MASTER_233_ITEMS_CATALOG } from '../src/shared/kizuna_items_db_233.mjs';

function walkDir(dir, acc = []) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) walkDir(full, acc);
    else if (ent.isFile()) acc.push(full);
  }
  return acc;
}

async function withServer(fn) {
  const srv = http.createServer(app);
  await new Promise((resolve) => srv.listen(0, '127.0.0.1', resolve));
  const { port } = srv.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  try {
    return await fn(baseUrl);
  } finally {
    await new Promise((resolve) => srv.close(resolve));
  }
}

test('CMP-03: src/ and Forge HTML contain zero imports/references from kizuna-2-handoff and src/shared exports load cleanly', () => {
  const srcFiles = walkDir('src').filter((p) => /\.(mjs|js|ts|css)$/.test(p));
  for (const file of srcFiles) {
    const txt = fs.readFileSync(file, 'utf8');
    assert.equal(/kizuna-2-handoff/.test(txt), false, `Found disallowed kizuna-2-handoff reference in ${file}`);
  }
  const forgeHtml = fs.readFileSync('KIZUNA_CHARACTER_FORGE.html', 'utf8');
  assert.equal(/from\s+['"][^'"]*kizuna-2-handoff/.test(forgeHtml), false, 'KIZUNA_CHARACTER_FORGE.html must import from /src/shared/');

  assert.ok(MATERIAL_BANKS && Object.keys(MATERIAL_BANKS).length >= 3);
  assert.ok(CANONICAL_BOSS_META && Object.keys(CANONICAL_BOSS_META).length >= 20);
  assert.ok(MODULAR_PART_CATALOG && Array.isArray(MODULAR_PART_CATALOG.torso));
  assert.equal(MASTER_233_ITEMS_CATALOG.length, 233);
});

test('CMP-03: Root / and /index.html serve KIZUNA.html by default while ?view=forge and ?view=sandbox route cleanly', async () => {
  const indexHtml = fs.readFileSync('index.html', 'utf8');
  assert.ok(indexHtml.includes('/KIZUNA.html'));

  await withServer(async (baseUrl) => {
    const rootRes = await fetch(`${baseUrl}/`);
    assert.equal(rootRes.status, 200);
    const rootTxt = await rootRes.text();
    assert.ok(rootTxt.includes('KIZUNA') && !rootTxt.includes('KIZUNA Character Forge'), 'GET / should serve KIZUNA.html');

    const forgeRes = await fetch(`${baseUrl}/?view=forge`);
    assert.equal(forgeRes.status, 200);
    const forgeTxt = await forgeRes.text();
    assert.ok(forgeTxt.includes('KIZUNA') && forgeTxt.includes('FORGE_ASCII_BODY_LRU'));

    const sbRes = await fetch(`${baseUrl}/?view=sandbox`);
    assert.equal(sbRes.status, 200);
    const sbTxt = await sbRes.text();
    assert.ok(sbTxt.includes('KIZUNA_CREATOR_SANDBOX') || sbTxt.includes('CREATOR SANDBOX'));
  });
});

test('CMP-04: KIZUNA_COLD_REVIEW.html exposes Creator Decisions (CG-01..CG-04) tab and ?tab= query routing without creating sign-off files', () => {
  const html = fs.readFileSync('KIZUNA_COLD_REVIEW.html', 'utf8');
  assert.ok(html.includes('data-tab="creator_decisions"'));
  assert.ok(html.includes('id="tab-creator_decisions"'));
  assert.ok(html.includes('CG-01') && html.includes('CG-02') && html.includes('CG-03') && html.includes('CG-04'));
  assert.ok(html.includes("urlParams.get('tab')"));
  assert.ok(html.includes('/pipeline/KIZUNA_BOSS_ATTACK_PARITY_AUDIT.json'));
  assert.ok(html.includes('/pipeline/KIZUNA_AVATAR_AUDIT_AND_CALIBRATION.json'));
  assert.ok(html.includes('/pipeline/KIZUNA_RELEASE_BLOCKERS.json'));
  assert.equal(fs.existsSync('pipeline/CREATOR_DECISIONS_RECORD.json'), true, 'Signed CREATOR_DECISIONS_RECORD.json must exist after CMP-05 approval');
  const decisions = JSON.parse(fs.readFileSync('pipeline/CREATOR_DECISIONS_RECORD.json', 'utf8'));
  assert.equal(decisions.creator_approved, true);
});

test('CMP-04: Cold Review deck exposes all 21 non-pass items, Wave 1 Sev/SevF matrix, Hollow Warden/Storm/Gatekeeper specs, Co-op scope toggle, and #combat-calibration routing', () => {
  const html = fs.readFileSync('KIZUNA_COLD_REVIEW.html', 'utf8');
  // #combat-calibration anchor & hash routing
  assert.ok(html.includes('id="combat-calibration"'));
  assert.ok(html.includes("'#combat-calibration': 'combat'"));
  assert.ok(html.includes("addEventListener('hashchange'"));

  // Combat Calibration Library panel
  assert.ok(html.includes('id="calLibTbody"'));
  assert.ok(html.includes('/pipeline/KIZUNA_COMBAT_CALIBRATION_LIBRARY.json'));

  // CG-04 Co-op v1.0 Scope Preview Toggle
  assert.ok(html.includes('id="btnCoopTrackA"') && html.includes('id="btnCoopTrackB"'));
  assert.ok(html.includes('id="cdCoopScopeBody"'));

  // CG-02 All non-pass benchmark & indie parity items table
  assert.ok(html.includes('id="cdNonPassTbody"'));
  assert.ok(html.includes('id="cdNonPassCount"'));

  // CG-03 Hollow Warden + Gatekeeper + Storm Sovereign + Secret specs
  assert.ok(html.includes('id="cdSecretSpecsTbody"'));
  assert.ok(html.includes('/pipeline/KIZUNA_SECRET_LEVEL_TRACE.json'));
  assert.ok(html.includes('Hollow Warden (hollowwarden)'));

  // CG-01 Wave 1 Sev/SevF & 14-form matrix
  assert.ok(html.includes('id="cdAvatarFormsTbody"'));

  assert.ok(html.includes('id="unified-review-queue"'), 'Unified Creator Review Queue card must be mounted');

  // Verify live audit JSON data integrity & post-enhancement counts (improved from 19 P1 / 2 P2 / 189 P3)
  const parity = JSON.parse(fs.readFileSync('pipeline/KIZUNA_BOSS_ATTACK_PARITY_AUDIT.json', 'utf8'));
  const nonPass = parity.bossResults.flatMap((b) =>
    b.attacks.filter((a) => a.severity !== 'P3_PASS' && a.severity !== 'P3_PROTECTED_PASS')
  );
  assert.ok(nonPass.length <= 9, `Expected <= 9 non-pass items post-enhancement (down from 21), got ${nonPass.length}`);
  assert.equal(nonPass.filter((a) => a.severity === 'P1_BENCHMARK_PARITY').length, nonPass.length);
  assert.equal(nonPass.filter((a) => a.severity === 'P2_MEDIUM').length, 0);
  assert.equal(parity.summary.counts.P0_CRITICAL, 0);
  assert.ok(parity.summary.counts.P3_PASS >= 201, `Expected >= 201 P3_PASS (up from 189), got ${parity.summary.counts.P3_PASS}`);
  assert.equal(Object.values(parity.summary.protectedBenchmarks).every((b) => b.intact), true);

  const avatars = JSON.parse(fs.readFileSync('pipeline/KIZUNA_AVATAR_AUDIT_AND_CALIBRATION.json', 'utf8'));
  assert.equal(avatars.formsAudit14.length, 14);
  assert.ok(avatars.silhouetteDivergence.hero_sev_base_vs_hero_sevf_base_S_IoU < 0.80);

  const calLib = JSON.parse(fs.readFileSync('pipeline/KIZUNA_COMBAT_CALIBRATION_LIBRARY.json', 'utf8'));
  assert.ok(calLib.attackClasses.length >= 7);

  const secretTrace = JSON.parse(fs.readFileSync('pipeline/KIZUNA_SECRET_LEVEL_TRACE.json', 'utf8'));
  assert.equal(secretTrace.secrets.length, 3);
  assert.equal(fs.existsSync('pipeline/CREATOR_DECISIONS_RECORD.json'), true, 'Signed CREATOR_DECISIONS_RECORD.json must exist after CMP-05 approval');
  const decisions = JSON.parse(fs.readFileSync('pipeline/CREATOR_DECISIONS_RECORD.json', 'utf8'));
  assert.equal(decisions.creator_approved, true);
  assert.equal(decisions.gates?.['CG-04']?.track, 'track_b');
});

