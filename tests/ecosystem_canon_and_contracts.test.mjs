/**
 * KIZUNA — ECO-E1 Canon Reconciliation & ECO-E2 Ecosystem Species Contract Verification
 *
 * Pure deterministic checks ensuring zero drift between:
 *  - Canon biome assignments (contracts.mjs, dacerd_story.mjs, docs/KIZUNA_WORLD_ART_BIBLE.md)
 *  - universe_art_bible.mjs (BIOME_ECOLOGY_AND_SOCIETY_PROFILES, BOSS_RELIC_PROVENANCE_WEB)
 *  - kizuna_worldbuilding_proposals.mjs (BOSS_HISTORIES_30_PROPOSALS, rose window count, easter eggs)
 *  - terrain_arena_system.mjs (stormpeak_tbd held, hollow_tristram canon preserved)
 *  - docs/KIZUNA_ECOSYSTEM_BIBLE.md (all 4 kingdoms, 5 biomes + Stage 0, valid material banks)
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import {
  BIOME_ECOLOGY_AND_SOCIETY_PROFILES,
  BOSS_RELIC_PROVENANCE_WEB,
  MATERIAL_LIBRARY_23,
} from '../src/shared/universe_art_bible.mjs';
import {
  BOSS_HISTORIES_30_PROPOSALS,
  HISTORICAL_EVENTS_TIMELINE_PROPOSALS,
  WORLD_EASTER_EGGS_PROPOSALS,
} from '../src/shared/kizuna_worldbuilding_proposals.mjs';
import { SECRET_ARENA_LAYOUTS } from '../src/game/terrain_arena_system.mjs';

const CANON_BOSS_BIOMES = Object.freeze({
  frost: 'Outer Obsidian Courtyard',
  ronin: 'Outer Obsidian Courtyard',
  isoka: 'Outer Obsidian Courtyard',
  moonhowl: 'Outer Obsidian Courtyard',
  lina_reverse: 'Outer Obsidian Courtyard',
  wobble: 'Outer Obsidian Courtyard',
  hollowwarden: 'Outer Obsidian Courtyard',
  forge_crimson_hornet: 'Amber Catacombs',
  forge_broodmother_widow: 'Amber Catacombs',
  forge_scarab_juggernaut: 'Amber Catacombs',
  honeybear: 'Amber Catacombs',
  vespa: 'Amber Catacombs',
  porkking: 'Sunken Foundry',
  gargantua: 'Sunken Foundry',
  conductor: 'Sunken Foundry',
  dreadnot: 'Sunken Foundry',
  indie: 'Sunken Foundry',
  librarian: 'Sunken Foundry',
  brinebeard: 'Briar Abyss',
  leviathan: 'Briar Abyss',
  thorndjinn: 'Briar Abyss',
  bananqueen: 'Briar Abyss',
  sugarplum: 'Briar Abyss',
  sora: 'Astral Sanctum',
  starweaver: 'Astral Sanctum',
  timeoracle: 'Astral Sanctum',
  pip: 'Astral Sanctum',
  pop: 'Astral Sanctum',
  gatekeeper: 'Astral Sanctum',
  storm: 'Astral Sanctum',
});

test('1. All 30 BOSS_HISTORIES_30_PROPOSALS align with canonical KIZUNA wave-to-biome assignments', () => {
  const keys = Object.keys(BOSS_HISTORIES_30_PROPOSALS);
  assert.equal(keys.length, 30, `Expected 30 boss histories, got ${keys.length}`);
  for (const [bossId, expectedPrefix] of Object.entries(CANON_BOSS_BIOMES)) {
    const entry = BOSS_HISTORIES_30_PROPOSALS[bossId];
    assert.ok(entry, `Missing boss history for ${bossId}`);
    assert.ok(
      entry.location.startsWith(expectedPrefix),
      `${bossId}: expected location starting with "${expectedPrefix}", got "${entry.location}"`
    );
  }
  assert.match(BOSS_HISTORIES_30_PROPOSALS.storm.history, /EXCEL_SLOT_TBD/, 'Storm must remain flagged EXCEL_SLOT_TBD');
});

test('2. BOSS_RELIC_PROVENANCE_WEB biomeIds match canonical assignments (zero Brinebeard/Vespa/Moonhowl/Wobble drift)', () => {
  const expected = {
    hollowwarden: 'obsidian_courtyard',
    lina_reverse: 'obsidian_courtyard',
    wobble: 'obsidian_courtyard',
    moonhowl: 'obsidian_courtyard',
    honeybear: 'amber_catacombs',
    vespa: 'amber_catacombs',
    brinebeard: 'briar_abyss',
    storm: 'astral_sanctum',
  };
  for (const entry of BOSS_RELIC_PROVENANCE_WEB) {
    assert.equal(
      entry.biomeId,
      expected[entry.bossId],
      `Relic provenance mismatch for ${entry.bossId}: expected ${expected[entry.bossId]}, got ${entry.biomeId}`
    );
  }
});

test('3. Cathedral Rose Window is canonically 8-petal with zero 5-petal contradictions', () => {
  const firstSealing = HISTORICAL_EVENTS_TIMELINE_PROPOSALS.find((e) => e.id === 'evt_first_sealing');
  const ee02 = WORLD_EASTER_EGGS_PROPOSALS.find((e) => e.id === 'ee_02_five_signs_rose_order');
  assert.ok(firstSealing?.architecturalTrace.includes('8-petal'), 'evt_first_sealing must reference 8-petal Rose Window');
  assert.ok(ee02?.clue.includes('8-petal'), 'ee_02_five_signs_rose_order must reference 8-petal Rose Window');
  const propSrc = fs.readFileSync(path.resolve('src/shared/kizuna_worldbuilding_proposals.mjs'), 'utf8');
  assert.equal(/5-petal\s+Cathedral\s+Rose\s+Window/i.test(propSrc), false, 'No stale 5-petal Rose Window references may remain');
});

test('4. BIOME_ECOLOGY_AND_SOCIETY_PROFILES resolve Stage 0/1, Amber bee food web, Foundry thermal boundary, Briar fungi & Astral dormancy', () => {
  assert.match(BIOME_ECOLOGY_AND_SOCIETY_PROFILES.obsidian_courtyard.ecology, /Stage 0.*Stage 1.*oculus/i);
  assert.match(BIOME_ECOLOGY_AND_SOCIETY_PROFILES.amber_catacombs.ecology, /fissure sap/i);
  assert.match(BIOME_ECOLOGY_AND_SOCIETY_PROFILES.amber_catacombs.ecology, /saprophyte fungi/i);
  assert.match(BIOME_ECOLOGY_AND_SOCIETY_PROFILES.sunken_foundry.ecology, /zero forest shrubs/i);
  assert.match(BIOME_ECOLOGY_AND_SOCIETY_PROFILES.sunken_foundry.ecology, /Briar Abyss.*Sunken Quay/i);
  assert.match(BIOME_ECOLOGY_AND_SOCIETY_PROFILES.briar_abyss.ecology, /spore-lantern fungi/i);
  assert.match(BIOME_ECOLOGY_AND_SOCIETY_PROFILES.briar_abyss.ecology, /barnacles/i);
  assert.match(BIOME_ECOLOGY_AND_SOCIETY_PROFILES.astral_sanctum.ecology, /frost-rime lichens/i);
});

test('5. Held/canon secret arena boundaries preserved (stormpeak_tbd held, hollow_tristram intact)', () => {
  assert.equal(SECRET_ARENA_LAYOUTS.stormpeak_tbd.maxPerRun, 0);
  assert.equal(SECRET_ARENA_LAYOUTS.stormpeak_tbd.sealedForRelease, true);
  assert.equal(SECRET_ARENA_LAYOUTS.hollow_tristram.maxPerRun, 1);
  assert.equal(SECRET_ARENA_LAYOUTS.hollow_tristram.trigger, 'THREE_SUMMONING_STONES');
});

test('6. docs/KIZUNA_ECOSYSTEM_BIBLE.md covers all 4 kingdoms, all 5 biomes + Stage 0, and valid GPU banks', async () => {
  const bible = fs.readFileSync(path.resolve('docs/KIZUNA_ECOSYSTEM_BIBLE.md'), 'utf8');
  for (const required of [
    'stage_0_surface',
    'obsidian_courtyard',
    'amber_catacombs',
    'sunken_foundry',
    'briar_abyss',
    'astral_sanctum',
    'fungi_seep_polypore',
    'fungi_quartz_cap',
    'fungi_waxcap_saprophyte',
    'fungi_rust_puffball',
    'fungi_spore_lantern',
    'fungi_astral_mycorrhiza',
    'fauna_oculus_swift',
    'fauna_cave_moth',
    'fauna_springtail',
    'fauna_ash_beetle',
    'fauna_reed_frog',
    'fauna_cistern_shrimp',
    'fauna_prism_moth',
    'DESIGN_CONTRACT_ONLY',
    'EXISTING_PROCEDURAL',
    'EXISTING_KPACK',
    'COMBAT_FLOOR_MAX_HSV_SAT <= 0.36',
  ]) {
    assert.ok(bible.includes(required), `Ecosystem bible missing required contract token: ${required}`);
  }

  // Confirm all referenced MATERIAL_LIBRARY_23 ids or GPU bank family names (incl. bank 13 vegetation) exist
  const { MATERIAL_FAMILY_BANKS_15 } = await import('../src/shared/webgl_ascii_shader.mjs');
  const validMatIds = new Set([
    ...MATERIAL_LIBRARY_23.map((m) => m.id),
    ...MATERIAL_FAMILY_BANKS_15.map((b) => b.family.toLowerCase()),
  ]);
  const matRefs = [...bible.matchAll(/`([a-z]+)`\s*\(`(\d+)`\)/g)];
  assert.ok(matRefs.length >= 15, `Expected >=15 material bank citations, got ${matRefs.length}`);
  for (const [, matId, bankStr] of matRefs) {
    assert.ok(validMatIds.has(matId), `Unknown MATERIAL_LIBRARY_23/bank id cited: ${matId}`);
    const bank = Number(bankStr);
    assert.ok(bank >= 0 && bank <= 14, `Invalid GPU bank index ${bank} for ${matId}`);
  }
});
