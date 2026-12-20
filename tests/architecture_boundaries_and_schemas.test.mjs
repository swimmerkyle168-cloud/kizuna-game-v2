import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import {
  BOUNDARY_SCHEMA_VERSION,
  BOUNDARY_VALIDATORS,
  validateEntityRecord,
  validateTransformRecord,
  validateAttackDefinition,
  validateAnimationEvent,
  validateWeaponSocket,
  validateCollisionShape,
  validateProjectileRecord,
  validateKpackHeader,
  validateItemRecipe,
  validatePartCatalogEntry,
  validateSaveDataEnvelope,
  validateLanMessage,
  validateAssetManifest,
  validateApprovalRecord,
  validateBossEnhancementRecord,
} from '../src/shared/boundary_schemas.mjs';

test('Boundary schemas: all 16 contracts accept valid records and reject NaN/Infinity/missing IDs/incompatible versions', () => {
  assert.equal(BOUNDARY_SCHEMA_VERSION, '1.0.0-kizuna-boundary');
  assert.equal(Object.keys(BOUNDARY_VALIDATORS).length, 16);

  // Valid payloads
  assert.equal(validateEntityRecord({ id: 'ronin', x: 10, y: 20, hp: 500, maxHp: 500 }).ok, true);
  assert.equal(validateTransformRecord({ x: 0, y: 0, scale: 0.52, angle: 1.57 }).ok, true);
  assert.equal(validateAttackDefinition({ bossId: 'ronin', attackId: 'A01', attackClass: 'SWEPT_MELEE', rangePx: 180, dur: 16, dmgMult: 1.2 }).ok, true);
  assert.equal(validateAnimationEvent({ stage: 'POINT_RELEASE', frame: 6 }).ok, true);
  assert.equal(validateWeaponSocket({ name: 'KATANA_TIP', x: 42, y: -18, z: 32 }).ok, true);
  assert.equal(validateCollisionShape({ kind: 'capsule', x1: 0, y1: 0, x2: 80, y2: 0, radius: 14 }).ok, true);
  assert.equal(validateProjectileRecord({ x: 10, y: 20, vx: 5, vy: 0, radius: 10, damage: 15, maxLifeFrames: 120 }).ok, true);
  assert.equal(validateKpackHeader({ schema: 'KIZUNA_KPACK_RLE_V1', packId: 'boss_ronin', entities: {} }).ok, true);
  assert.equal(validateItemRecipe({ id: 'frostlance', name: 'Frostlance', type: 'Spear', rarity: 'Unique', goldValue: 250 }).ok, true);
  assert.equal(validatePartCatalogEntry({ id: 'blade_long_01', category: 'weapon', version: '1.0.0' }).ok, true);
  assert.equal(validateSaveDataEnvelope({ version: 3, settings: {}, stats: {}, secrets: {}, stash: [] }).ok, true);
  assert.equal(validateLanMessage({ type: 'delta', tick: 120, seq: 15 }).ok, true);
  assert.equal(validateAssetManifest({ version: '1.0.0', packs: {} }).ok, true);
  assert.equal(validateApprovalRecord({ record_id: 'CMP-05', creator_approved: true, approved_by: 'creator', approved_at: '2026-12-19T00:00:00Z' }).ok, true);
  assert.equal(validateBossEnhancementRecord({ schemaVersion: '1.0.0-nondestructive', bossId: 'ronin', classification: 'ENHANCED_PASS', expectedSourceSha256: null, hitstopVisualFrames: 3 }).ok, true);

  // Invalid / adversarial payloads
  assert.equal(validateEntityRecord({ id: '', x: NaN }).ok, false);
  assert.equal(validateTransformRecord({ x: Infinity, y: 0 }).ok, false);
  assert.equal(validateAttackDefinition({ bossId: 'ronin', attackId: 'A01', attackClass: 'MELEE', rangePx: -5 }).ok, false);
  assert.equal(validateAnimationEvent({ stage: 'BAD_EVENT', frame: -1 }).ok, false);
  assert.equal(validateWeaponSocket({ name: 'TIP', x: NaN, y: 0 }).ok, false);
  assert.equal(validateCollisionShape({ kind: 'tesseract', r: -2 }).ok, false);
  assert.equal(validateProjectileRecord({ x: 0, y: 0, vx: Infinity, radius: 0 }).ok, false);
  assert.equal(validateKpackHeader({ schema: 'LEGACY_V0', packId: 'x', entities: {} }).ok, false);
  assert.equal(validateItemRecipe({ id: 'x', name: 'X' }).ok, false);
  assert.equal(validatePartCatalogEntry({ id: 'x' }).ok, false);
  assert.equal(validateSaveDataEnvelope({ version: 99, settings: {}, stats: {}, secrets: {} }).ok, false);
  assert.equal(validateLanMessage({ type: 'arbitrary_exec', tick: -1 }).ok, false);
  assert.equal(validateAssetManifest({ version: '1.0.0' }).ok, false);
  assert.equal(validateApprovalRecord({ record_id: 'x', creator_approved: 'yes' }).ok, false);

  // Real repository manifests & decision record pass canonical schemas
  const packManifest = JSON.parse(fs.readFileSync('models/pack/pack_manifest.json', 'utf8'));
  assert.equal(validateAssetManifest(packManifest).ok, true);
  const decisions = JSON.parse(fs.readFileSync('pipeline/CREATOR_DECISIONS_RECORD.json', 'utf8'));
  assert.equal(validateApprovalRecord(decisions).ok, true);
});

function parseRelativeImports(filePath) {
  const src = fs.readFileSync(filePath, 'utf8');
  const dir = path.dirname(filePath);
  const imports = [];
  const re = /(?:import|export)\s+[^'"]*?from\s+['"]([^'"]+)['"]/g;
  let m;
  while ((m = re.exec(src))) {
    const spec = m[1];
    if (spec.startsWith('.')) {
      const resolved = path.resolve(dir, spec);
      imports.push({ spec, resolved: path.relative(process.cwd(), resolved).replace(/\\/g, '/') });
    }
  }
  return imports;
}

test('Architecture boundaries: enforce dependency direction, zero legacy handoff imports, and canonical LAN reuse', () => {
  const gameDir = path.resolve('src/game');
  const forgeDir = path.resolve('src/forge');
  const gameFiles = fs.readdirSync(gameDir).filter((f) => f.endsWith('.mjs'));
  const forgeFiles = fs.readdirSync(forgeDir).filter((f) => f.endsWith('.mjs'));

  // 1. Core simulation must never depend on renderer or forge developer UI
  const coreFiles = [
    'src/game/combat_core.mjs',
    'src/game/scale_projection_contract.mjs',
    'src/game/universal_animation_controller.mjs',
    'src/game/contracts.mjs',
  ];
  for (const cf of coreFiles) {
    const imps = parseRelativeImports(cf);
    for (const imp of imps) {
      assert.equal(imp.resolved.includes('arena_renderer.mjs'), false, `${cf} must not depend on arena_renderer.mjs`);
      assert.equal(imp.resolved.startsWith('src/forge/'), false, `${cf} must not depend on src/forge/`);
    }
  }

  // 2. Gameplay modules must never depend on developer UI (src/forge/)
  const gameplayFiles = ['src/game/boss_director.mjs', 'src/game/loot_economy.mjs', 'src/game/dacerd_story.mjs', 'src/game/combat_engine.mjs'];
  for (const gf of gameplayFiles) {
    const imps = parseRelativeImports(gf);
    for (const imp of imps) {
      assert.equal(imp.resolved.startsWith('src/forge/'), false, `${gf} must not depend on src/forge/`);
    }
  }

  // 3. Zero runtime imports of kizuna-2-handoff inside src/game/ or src/forge/
  for (const [dir, files] of [[gameDir, gameFiles], [forgeDir, forgeFiles]]) {
    for (const f of files) {
      const full = path.join(dir, f);
      const src = fs.readFileSync(full, 'utf8');
      assert.equal(/from\s+['"][^'"]*kizuna-2-handoff/.test(src), false, `${full} must not import from kizuna-2-handoff`);
    }
  }

  // 4. Network authority must reuse canonical combat/spatial/animation contracts
  const lanImps = parseRelativeImports('src/game/lan_multiplayer_server.mjs').map((i) => i.resolved);
  assert.ok(lanImps.includes('src/game/attack_spatial_contract.mjs'), 'LAN server must reuse attack_spatial_contract.mjs');
  assert.ok(lanImps.includes('src/game/boss_attack_catalog.mjs'), 'LAN server must reuse boss_attack_catalog.mjs');
  assert.ok(lanImps.includes('src/game/universal_animation_controller.mjs'), 'LAN server must reuse universal_animation_controller.mjs');

  // 5. Creator Sandbox calibration overlay must reuse canonical production contracts
  const sbxImps = parseRelativeImports('src/forge/sandbox_calibration_overlay.mjs').map((i) => i.resolved);
  assert.ok(sbxImps.includes('src/game/attack_spatial_contract.mjs'));
  assert.ok(sbxImps.includes('src/game/scale_projection_contract.mjs'));
  assert.ok(sbxImps.includes('src/game/universal_animation_controller.mjs'));
});
