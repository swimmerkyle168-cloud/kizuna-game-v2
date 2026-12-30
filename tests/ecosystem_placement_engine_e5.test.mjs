/**
 * KIZUNA — ECO-E5 Placement Engine, Canonical Lore Hooks & Navigation Clearance Tests
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import {
  ECOSYSTEM_RULES_VERSION,
  ECOLOGICAL_SPECIES_ASSOCIATIONS,
  BIOME_ECOLOGICAL_ZONE_TEMPLATES,
  ECO_LORE_AND_GAMEPLAY_HOOKS,
  evaluatePlantPlacement,
  generateDeterministicEcoPlacements,
} from '../src/shared/ecosystem_placement_rules.mjs';
import {
  buildArenaLayoutForWave,
  generateBiomeObstacles,
  generateBiomeEcosystemProps,
} from '../src/game/terrain_arena_system.mjs';
import { MASTER_233_ITEMS_CATALOG } from '../src/shared/kizuna_items_db_233.mjs';
import { BOSS_HISTORIES_30_PROPOSALS } from '../src/shared/kizuna_worldbuilding_proposals.mjs';
import { readFileSync } from 'node:fs';
import { LIQUID_POOL_FRAG, LIQUID_POOL_AUX_FRAG } from '../src/shared/world_scene_modular_kit.mjs';

const REQUIRED_11_FIELDS = [
  'BIOME_ID',
  'HABITAT_ID',
  'MOISTURE',
  'LIGHT',
  'TEMPERATURE',
  'SLOPE',
  'ELEVATION',
  'MATERIAL',
  'WATER_DISTANCE',
  'STRUCTURE_DISTANCE',
  'MAGICAL_INFLUENCE',
];

const BIOME_WAVES = [
  ['obsidian_courtyard', 1],
  ['amber_catacombs', 8],
  ['sunken_foundry', 14],
  ['briar_abyss', 21],
  ['astral_sanctum', 28],
];

test('1. Deterministic placement engine produces byte-identical output for same seed and varies across seeds', () => {
  assert.equal(ECOSYSTEM_RULES_VERSION, '1.1.0-eco-e5');
  const obs = generateBiomeObstacles('obsidian_courtyard', 2880, 1920, 42);
  const a = generateDeterministicEcoPlacements({ biomeId: 'obsidian_courtyard', seed: 42, arenaW: 2880, arenaH: 1920, obstacles: obs });
  const b = generateDeterministicEcoPlacements({ biomeId: 'obsidian_courtyard', seed: 42, arenaW: 2880, arenaH: 1920, obstacles: obs });
  const c = generateDeterministicEcoPlacements({ biomeId: 'obsidian_courtyard', seed: 999, arenaW: 2880, arenaH: 1920, obstacles: obs });
  assert.deepEqual(a, b, 'Same seed must produce identical deterministic placement records');
  assert.ok(a.length >= 6, 'Should populate clustered ecological props in large arena');
  assert.notDeepEqual(a, c, 'Different seeds must produce distinct cluster layouts');
});

test('2. Every emitted record carries all 11 required constraint fields, valid species associations, and passes evaluatePlantPlacement()', () => {
  for (const [biomeId, wave] of BIOME_WAVES) {
    const layout = buildArenaLayoutForWave(wave);
    const props = generateBiomeEcosystemProps(biomeId, layout.width, layout.height, 100 + wave, {
      heroSpawn: layout.heroSpawn,
      bossSpawn: layout.bossSpawn,
    });
    assert.ok(props.length >= 4, `${biomeId} must generate at least 4 grounded ecosystem props`);

    const clusters = new Set();
    const stages = new Set();
    for (const p of props) {
      for (const field of REQUIRED_11_FIELDS) {
        assert.ok(Object.prototype.hasOwnProperty.call(p, field), `${biomeId}/${p.id} missing ${field}`);
        assert.ok(p[field] !== null && p[field] !== undefined && p[field] !== '', `${biomeId}/${p.id} empty ${field}`);
      }
      assert.equal(p.BIOME_ID, biomeId);
      assert.ok(p.hsvSat <= 0.36, `${biomeId}/${p.id} exceeds combat floor HSV saturation cap`);
      assert.ok(!['flora_sakura', 'flora_ginkgo'].includes(p.speciesId), `${biomeId} must never scatter surface orchard trees underground`);
      clusters.add(p.clusterId);
      stages.add(p.successionStage);

      const check = evaluatePlantPlacement(p.speciesId, {
        biomeId: p.BIOME_ID,
        substrateBank: p.MATERIAL,
        moisture: p.MOISTURE,
        light: p.LIGHT,
        tempC: p.TEMPERATURE,
        elevationM: p.ELEVATION,
        slopeDeg: p.SLOPE,
        disturbance: p.BIOME_ID === 'astral_sanctum' ? 0.08 : 0.16,
        magicalCondition: p.MAGICAL_INFLUENCE,
        combatFloor: true,
        clearancePx: 180,
        hsvSat: p.hsvSat,
      });
      assert.equal(check.ok, true, `${biomeId}/${p.id} failed evaluatePlantPlacement: ${check.reasons.join(', ')}`);
    }
    assert.ok(clusters.size >= 2, `${biomeId} must form organic multi-cluster distributions`);
    const minStages = biomeId === 'astral_sanctum' ? 1 : 2;
    assert.ok(stages.size >= minStages, `${biomeId} must represent at least ${minStages} ecological succession stage(s)`);
  }
  assert.equal(ECOLOGICAL_SPECIES_ASSOCIATIONS.length, 5);
  assert.equal(Object.keys(BIOME_ECOLOGICAL_ZONE_TEMPLATES).length, 5);
});

test('3. Guaranteed clear navigation routes across all 5 Citadel biomes (spawns, central lane, obstacles)', () => {
  for (const [biomeId, wave] of BIOME_WAVES) {
    const layout = buildArenaLayoutForWave(wave);
    const obstacles = generateBiomeObstacles(biomeId, layout.width, layout.height, 77);
    const props = generateBiomeEcosystemProps(biomeId, layout.width, layout.height, 77, {
      obstacles,
      heroSpawn: layout.heroSpawn,
      bossSpawn: layout.bossSpawn,
    });
    const cx = layout.width * 0.5;
    for (const p of props) {
      assert.ok(Math.hypot(p.x - layout.heroSpawn.x, p.y - layout.heroSpawn.y) >= 180, `${biomeId}: prop too close to heroSpawn`);
      assert.ok(Math.hypot(p.x - layout.bossSpawn.x, p.y - layout.bossSpawn.y) >= 180, `${biomeId}: prop too close to bossSpawn`);
      if (p.y > Math.min(layout.bossSpawn.y, layout.heroSpawn.y) - 60 && p.y < Math.max(layout.bossSpawn.y, layout.heroSpawn.y) + 60) {
        assert.ok(Math.abs(p.x - cx) >= 140, `${biomeId}: prop encroaches central combat lane`);
      }
      for (const ob of obstacles) {
        assert.ok(Math.hypot(p.x - ob.x, p.y - ob.y) >= ob.radius + 16, `${biomeId}: prop overlaps obstacle ${ob.id}`);
      }
    }
  }
});

test('4. ECO_LORE_AND_GAMEPLAY_HOOKS reference ONLY verified canonical items and boss IDs', () => {
  const itemIds = new Set(
    (Array.isArray(MASTER_233_ITEMS_CATALOG) ? MASTER_233_ITEMS_CATALOG : Object.values(MASTER_233_ITEMS_CATALOG))
      .map((x) => x?.id)
      .filter(Boolean)
  );
  const bossIds = new Set(Object.keys(BOSS_HISTORIES_30_PROPOSALS));
  assert.equal(ECO_LORE_AND_GAMEPLAY_HOOKS.length, 5);
  for (const hook of ECO_LORE_AND_GAMEPLAY_HOOKS) {
    assert.ok(['CANON_ANCHORED', 'CREATOR_PROPOSAL'].includes(hook.loreStatus));
    for (const id of hook.itemIds) {
      assert.ok(itemIds.has(id), `Hook ${hook.id} references unknown itemId "${id}"`);
    }
    for (const bid of hook.bossIds) {
      assert.ok(bossIds.has(bid), `Hook ${hook.id} references unknown bossId "${bid}"`);
    }
  }
});

test('5. Liquid pool color and material-aux shaders share organic edge-fade mask (no rectangular aux seam)', () => {
  assert.match(LIQUID_POOL_FRAG, /liquidPoolRim\s*\(\s*vUv\s*\)/);
  assert.match(LIQUID_POOL_FRAG, /edgeFade/);
  assert.match(LIQUID_POOL_FRAG, /gl_FragColor\s*=\s*vec4\(\s*col\s*,\s*rim\s*\*\s*0\.82\s*\)/);
  assert.match(LIQUID_POOL_AUX_FRAG, /liquidPoolRim\s*\(\s*vAuxUv\s*\)/);
  assert.match(LIQUID_POOL_AUX_FRAG, /discard/);
  const scenesSrc = readFileSync(new URL('../src/shared/three_world_scenes.mjs', import.meta.url), 'utf8');
  assert.match(scenesSrc, /poolMat\.userData\.asciiAuxFragmentShader\s*=\s*LIQUID_POOL_AUX_FRAG/);
  const shaderSrc = readFileSync(new URL('../src/shared/webgl_ascii_shader.mjs', import.meta.url), 'utf8');
  assert.match(shaderSrc, /asciiAuxFragmentShader/);
});

