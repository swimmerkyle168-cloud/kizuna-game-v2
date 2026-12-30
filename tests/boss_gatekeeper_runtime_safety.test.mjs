import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import { convertBossKpackToSandboxBundle, resolveBossPackInfo } from '../src/forge/sandbox_kpack_adapter.mjs';
import { KpackStreamer } from '../src/game/kpack_streamer.mjs';
import { resolveBossVisualPackKey } from '../src/game/arena_renderer.mjs';

test('Wave 3: boss_gatekeeper.kpack.json & boss_storm.kpack.json stub packs pass schema, sandbox conversion, and streamer decoding', () => {
  const gatekeeper = JSON.parse(fs.readFileSync('models/pack/boss_gatekeeper.kpack.json', 'utf8'));
  const storm = JSON.parse(fs.readFileSync('models/pack/boss_storm.kpack.json', 'utf8'));
  const coreSecrets = JSON.parse(fs.readFileSync('models/pack/core_secrets.kpack.json', 'utf8'));
  const hdPack = JSON.parse(fs.readFileSync('models/pack/boss_projectiles_hd_ascii.kpack.json', 'utf8'));

  // Classification invariants (Correction 5: preserve intentional EXCEL_SLOT_TBD stub without blind rebaking)
  assert.equal(gatekeeper.schema, 'KIZUNA_KPACK_RLE_V1');
  assert.equal(gatekeeper.bossId, 'gatekeeper');
  assert.equal(gatekeeper.excelStatus, 'EXCEL_SLOT_TBD');
  assert.deepEqual(Object.keys(gatekeeper.attacks || {}), []);
  assert.equal(Object.keys(gatekeeper.projectiles || {}).length, 4);

  assert.equal(storm.schema, 'KIZUNA_KPACK_RLE_V1');
  assert.equal(storm.bossId, 'storm');
  assert.equal(storm.excelStatus, 'EXCEL_SLOT_TBD');
  assert.equal(Object.keys(storm.projectiles || {}).length, 4);

  // Sandbox adapter handles 0-attack EXCEL_SLOT_TBD packs via neutral frame synthetic cycle fallback
  const gkInfo = resolveBossPackInfo('gatekeeper');
  assert.equal(gkInfo?.packKey, 'boss_gatekeeper');
  const gkBundle = convertBossKpackToSandboxBundle('gatekeeper', gatekeeper, hdPack);
  assert.ok(gkBundle, 'gatekeeper sandbox bundle must hydrate cleanly');
  assert.ok(gkBundle.neutral.directions.S.cols >= 64, `gatekeeper must be full 38° HD ASCII (cols=${gkBundle.neutral.directions.S.cols})`);
  assert.ok(gkBundle.neutral.directions.S.rows >= 48, `gatekeeper must be full 38° HD ASCII (rows=${gkBundle.neutral.directions.S.rows})`);
  assert.ok(Array.isArray(gkBundle.calRuntime.attack_body_cycles.A01) && gkBundle.calRuntime.attack_body_cycles.A01.length >= 1);
  assert.equal(Object.keys(gkBundle.projectiles.byKey).length, 4);

  const stBundle = convertBossKpackToSandboxBundle('storm', storm, hdPack);
  assert.ok(stBundle, 'storm sandbox bundle must hydrate cleanly');
  assert.ok(stBundle.neutral.directions.S.cols >= 64, `storm must be full 38° HD ASCII (cols=${stBundle.neutral.directions.S.cols})`);
  assert.ok(stBundle.neutral.directions.S.rows >= 48, `storm must be full 38° HD ASCII (rows=${stBundle.neutral.directions.S.rows})`);
  assert.ok(Array.isArray(stBundle.calRuntime.attack_body_cycles.A01) && stBundle.calRuntime.attack_body_cycles.A01.length >= 1);
  assert.equal(Object.keys(stBundle.projectiles.byKey).length, 4);

  // Streamer + visual pack resolution never throws when boss_gatekeeper/boss_storm/core_secrets are mounted
  const streamer = new KpackStreamer();
  streamer.rawPacks.set('boss_gatekeeper', gatekeeper);
  streamer.rawPacks.set('boss_storm', storm);
  streamer.rawPacks.set('core_secrets', coreSecrets);

  const gkFrame = streamer.getFrameBitmap('boss_gatekeeper', 'gatekeeper:neutral:S', gatekeeper.neutral.S, gatekeeper.palette, 2.6, 4.05);
  assert.ok((gkFrame?.cols || 0) >= 64);
  assert.ok((gkFrame?.rows || 0) >= 48);
  assert.ok(gkFrame?.decoded?.spans?.length > 0);

  const stFrame = streamer.getFrameBitmap('boss_storm', 'storm:neutral:S', storm.neutral.S, storm.palette, 2.6, 4.05);
  assert.ok((stFrame?.cols || 0) >= 64);
  assert.ok((stFrame?.rows || 0) >= 48);
  assert.ok(stFrame?.decoded?.spans?.length > 0);

  assert.equal(resolveBossVisualPackKey(streamer, { bossId: 'gatekeeper', packKey: 'core_secrets', entityId: 'gatekeeper' }), 'core_secrets');
  streamer.rawPacks.set('boss_sora', { schema: 'KIZUNA_KPACK_RLE_V1', packId: 'boss_sora' });
  assert.equal(resolveBossVisualPackKey(streamer, { bossId: 'gatekeeper', packKey: 'core_secrets', entityId: 'gatekeeper' }), 'boss_sora');

  // core_secrets.kpack.json classification: VALID CMP-08_BAKER pack (14 entities + 4 projectiles, not truncated)
  assert.equal(coreSecrets.schema, 'KIZUNA_KPACK_RLE_V1');
  assert.equal(coreSecrets.authoredBy, 'CMP-08_BAKER');
  assert.equal(coreSecrets.fallback, false);
  assert.equal(Object.keys(coreSecrets.entities || {}).length, 14);
  assert.equal(Object.keys(coreSecrets.projectiles || {}).length, 4);
  assert.ok(coreSecrets.entities?.sister_jamina, 'core_secrets must include sister_jamina');

  const jaminaFrame = streamer.getFrameBitmap('core_secrets', 'sister_jamina', coreSecrets.entities.sister_jamina, coreSecrets.palette, 2.6, 4.05);
  assert.equal(jaminaFrame?.cols, 20);
  assert.equal(jaminaFrame?.rows, 20);
  assert.ok(jaminaFrame?.decoded?.spans?.length > 0);

  // All 34 .kpack.json files must have valid .br sidecars on disk
  const kpackFiles = fs.readdirSync('models/pack').filter((f) => f.endsWith('.kpack.json'));
  assert.equal(kpackFiles.length, 34);
  const missingBr = kpackFiles.filter((f) => !fs.existsSync(`models/pack/${f}.br`));
  assert.deepEqual(missingBr, [], 'Every .kpack.json file must have a matching .br sidecar');
});

