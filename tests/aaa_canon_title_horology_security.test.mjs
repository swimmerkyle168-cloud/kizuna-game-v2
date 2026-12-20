import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { fileURLToPath } from 'node:url';

process.env.KIZUNA_NO_LISTEN = '1';
const { app } = await import('../server.js');
import {
  CANONICAL_NAMES,
  getHeroDisplayName,
  migrateDefaultHeroName,
  mapDisplayNarrativeText,
} from '../src/game/canonical_names.mjs';
import { OPENING_4_BEATS } from '../src/game/cinematics_tutorial.mjs';
import { GLOBAL_CRAFT_TRADITIONS, resolveItemIdentityRecord } from '../src/shared/kizuna_craft_library.mjs';
import { buildArtifactInspectionSnapshot } from '../src/game/artifact_inspector.mjs';
import { buildCloudSaveDocument } from '../src/game/cloud_save.mjs';
import { MASTER_233_ITEMS_CATALOG } from '../src/game/loot_economy.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

test('AAA-1: Canonical character rename maps Happi & Sahra while preserving internal IDs and pending SevF status', () => {
  assert.equal(CANONICAL_NAMES.PROTAGONIST_MALE, 'Happi');
  assert.equal(CANONICAL_NAMES.COMPANION, 'Sahra');
  assert.equal(CANONICAL_NAMES.SEVF_DISPLAY, 'SevF');
  assert.equal(CANONICAL_NAMES.SEVF_NAMING_STATUS, 'PENDING_CREATOR_NAMING_DECISION');
  assert.equal(getHeroDisplayName('sev'), 'Happi');
  assert.equal(getHeroDisplayName('sevf'), 'SevF');
  assert.equal(migrateDefaultHeroName('Sev', 'sev'), 'Happi');
  assert.equal(migrateDefaultHeroName('CustomHero', 'sev'), 'CustomHero');

  const mapped = mapDisplayNarrativeText("Sev searched the vaults for Jamina while SevF held her blade.");
  assert.equal(mapped, "Happi searched the vaults for Sahra while SevF held her blade.");

  const sevfAudit = JSON.parse(fs.readFileSync(path.join(ROOT, 'pipeline', 'SEVF_NAME_AUDIT.json'), 'utf8'));
  assert.equal(sevfAudit.status, 'PENDING_CREATOR_NAMING_DECISION');

  // Verify artifact inspector applies canonical display mapping to narrative item lore without altering DB file
  const popHandItem = MASTER_233_ITEMS_CATALOG.find((it) => it && typeof it.lore === 'string' && /\bSev\b/.test(it.lore));
  assert.ok(popHandItem, 'Expected Pop item lore mentioning Sev in locked source DB');
  const snap = buildArtifactInspectionSnapshot(popHandItem);
  assert.equal(/\bSev\b/.test(snap.lore), false, 'Inspector lore should display Happi instead of Sev');
  assert.ok(snap.lore.includes('Happi'));
});

test('AAA-2: Monumental Title & 4-Beat Opening enforce 0 filter/shadowBlur and narrative beat sequence', () => {
  assert.equal(OPENING_4_BEATS.length, 4);
  assert.ok(OPENING_4_BEATS[0].line.includes('Sahra'));
  assert.equal(OPENING_4_BEATS[1].speaker, 'Happi');
  assert.ok(OPENING_4_BEATS[2].line.includes('Happi'));

  const titleSrc = fs.readFileSync(path.join(ROOT, 'src', 'game', 'title_citadel_scene.mjs'), 'utf8');
  assert.equal(/\.filter\s*=/.test(titleSrc), false, 'Title scene must not assign ctx.filter');
  assert.equal(/\.shadowBlur\s*=/.test(titleSrc), false, 'Title scene must not assign ctx.shadowBlur');

  const html = fs.readFileSync(path.join(ROOT, 'KIZUNA.html'), 'utf8');
  assert.ok(html.includes('id="title-scene-canvas"'));
  assert.ok(html.includes('id="opening-scene-canvas"'));
  assert.ok(html.includes('id="btn-title-toggle-ui"'));
});

test('AAA-3: Swiss & Saxon Haute Horlogerie tradition is wired into 29-tradition craft library and artifact provenance', () => {
  const horology = GLOBAL_CRAFT_TRADITIONS.find((t) => t.craftId === 'swiss_saxon_haute_horlogerie');
  assert.ok(horology, 'swiss_saxon_haute_horlogerie must exist in GLOBAL_CRAFT_TRADITIONS');
  assert.equal(GLOBAL_CRAFT_TRADITIONS.length, 29);

  const oraclegear = MASTER_233_ITEMS_CATALOG.find((it) => it.id === 'oraclegear');
  assert.ok(oraclegear);
  const prov = resolveItemIdentityRecord(oraclegear);
  assert.equal(prov.craftInspiration, 'swiss_saxon_haute_horlogerie');
});

test('AAA-4: 210/210 boss roster parity holds P0=0, P1=0, P2=0 with zero unwarned hazards', () => {
  const audit = JSON.parse(fs.readFileSync(path.join(ROOT, 'pipeline', 'KIZUNA_BOSS_ATTACK_PARITY_AUDIT.json'), 'utf8'));
  const sevCounts = audit.summary?.severityCounts || audit.severityCounts || {};
  assert.equal(sevCounts.P0_CRITICAL || 0, 0);
  assert.equal(sevCounts.P1_HIGH || sevCounts.P1_BENCHMARK_PARITY || 0, 0);
  assert.equal(sevCounts.P2_MEDIUM || 0, 0);
  assert.equal(audit.summary?.unwarnedHazardSlots || 0, 0);
});

test('AAA-5: Cloud save scrubs prototype keys / invalid signs / invalid keybinds, and server blocks restricted paths', async () => {
  const hostilePayload = JSON.parse('{"__proto__":{"polluted":true},"secrets":{"signsCollected":["ECHO","BAD_SIGN","GATE"]},"settings":{"keybinds":{"dash":["Space"],"__proto__":["Evil"],"hacked":["X"]}}}');
  const doc = buildCloudSaveDocument(hostilePayload, 'user_test_123', 'Valid Label');
  assert.equal(({}).polluted, undefined);
  assert.deepEqual(doc.payload.secrets.signsCollected, ['ECHO', 'GATE']);
  assert.equal(doc.payload.settings.keybinds.hacked, undefined);
  assert.equal(Object.prototype.hasOwnProperty.call(doc.payload.settings.keybinds, '__proto__'), false);
  assert.deepEqual(doc.payload.settings.keybinds.dash, ['Space']);
  assert.deepEqual(doc.payload.settings.keybinds.signature, []);

  const srv = http.createServer(app);
  await new Promise((resolve) => srv.listen(0, '127.0.0.1', resolve));
  const baseUrl = `http://127.0.0.1:${srv.address().port}`;
  try {
    const r = await fetch(`${baseUrl}/.aistudio/secret.json`);
    assert.equal(r.status, 403);
  } finally {
    await new Promise((resolve) => srv.close(resolve));
  }
});
