import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { MASTER_233_ITEMS_CATALOG } from '../src/shared/kizuna_items_db_233.mjs';
import { KIZUNA_ITEM_LORE_233 } from '../src/shared/kizuna_item_lore_233.mjs';
import { MATERIAL_LIBRARY_23 } from '../src/shared/universe_art_bible.mjs';
import {
  OPENING_SHOT_LIST,
  OPENING_TOTAL_FRAMES,
  createPresentationState,
  stepOpeningBeat,
  hasTriggerPlayed,
  markTriggerPlayed,
} from '../src/game/cinematics_tutorial.mjs';

const SKILL_DIR = path.resolve('.github/skills/anvil2d-master-art-department');
const WAVE6_REFS = [
  'preferred_artists_and_ascii_grammar.md',
  'citadel_architectural_craft_and_biomes.md',
  'character_animation_and_visual_gates.md',
  'arpg_skill_visuals_d2_poe.md',
  'wow_raid_mechanics_classic_to_cata_sod.md',
  'kizuna_attack_reference_mapping.md',
];

test('Wave 6 skill authority enforces 3-authority split and 6 lean references', () => {
  const skillMd = fs.readFileSync(path.join(SKILL_DIR, 'SKILL.md'), 'utf8');
  assert.match(skillMd, /3-Authority Split/);
  assert.match(skillMd, /NOT_MOUNTED_ON_DISK/);
  assert.match(skillMd, /UNVERIFIED/);
  for (const name of WAVE6_REFS) {
    const p = path.join(SKILL_DIR, 'references', name);
    assert.equal(fs.existsSync(p), true, `Missing skill reference: ${name}`);
    const body = fs.readFileSync(p, 'utf8');
    assert.ok(body.length > 800, `Reference ${name} unexpectedly short`);
    assert.ok(body.split(/\r?\n/).length <= 160, `Reference ${name} should stay lean (<=160 lines)`);
    assert.ok(skillMd.includes(name), `SKILL.md must link ${name}`);
  }
  const artistsDoc = fs.readFileSync(path.join(SKILL_DIR, 'references/preferred_artists_and_ascii_grammar.md'), 'utf8');
  assert.match(artistsDoc, /Ansenjeo[\s\S]*NOT_MOUNTED_ON_DISK/);
  const wowDoc = fs.readFileSync(path.join(SKILL_DIR, 'references/wow_raid_mechanics_classic_to_cata_sod.md'), 'utf8');
  assert.match(wowDoc, /SoD[\s\S]*UNVERIFIED/);
  const arpgDoc = fs.readFileSync(path.join(SKILL_DIR, 'references/arpg_skill_visuals_d2_poe.md'), 'utf8');
  assert.match(arpgDoc, /VERIFIED MECHANIC/);
  assert.match(arpgDoc, /PLAYER VISUALS/);
  assert.match(arpgDoc, /ANVIL2D IMPLEMENTATION/);
});

test('Wave 6 opening cinematic preserves 4-beat arc and one-shot trigger ledger across reload', () => {
  assert.equal(OPENING_SHOT_LIST.length, 4);
  const focuses = OPENING_SHOT_LIST.map((s) => s.cameraFocus);
  assert.deepEqual(focuses, ['sahra_missing', 'happi_search', 'chasm_fall', 'citadel_gate']);

  const pres = createPresentationState({ skipOpening: false, seenTriggers: [] });
  assert.equal(hasTriggerPlayed(pres.triggerLedger, 'opening_citadel_descent'), false);

  const step = stepOpeningBeat(pres, OPENING_TOTAL_FRAMES + 10);
  assert.equal(step.justCompleted, true);
  assert.equal(hasTriggerPlayed(pres.triggerLedger, 'opening_citadel_descent'), true);

  // Simulated save -> reload round-trip
  const persisted = Array.from(pres.triggerLedger.seen || []);
  const reloaded = createPresentationState({ skipOpening: true, seenTriggers: persisted });
  markTriggerPlayed(reloaded.triggerLedger, 'opening_citadel_descent');
  assert.equal(hasTriggerPlayed(reloaded.triggerLedger, 'opening_citadel_descent'), true);
  assert.equal(reloaded.opening.active, false);

  // Verify D2R craft hooks present in source
  const cinSrc = fs.readFileSync(path.resolve('src/game/cinematics_tutorial.mjs'), 'utf8');
  assert.match(cinSrc, /#03060a/);
  assert.match(cinSrc, /overheadPoolX/);
  assert.match(cinSrc, /fallCharge/);
  assert.match(cinSrc, /brazierCharge/);
  assert.match(cinSrc, /bannerSpecs/);
});

test('Wave 6 233-item lore integrity covers all canonical IDs, 23 materials & provenance chains', () => {
  const matIds = new Set(MATERIAL_LIBRARY_23.map((m) => m.id || m.key));
  const dbIds = MASTER_233_ITEMS_CATALOG.map((it) => it.id);
  assert.equal(dbIds.length, 233);
  assert.equal(Object.keys(KIZUNA_ITEM_LORE_233).length, 233);

  let bossChains = 0;
  let nonBoss = 0;
  for (const id of dbIds) {
    const entry = KIZUNA_ITEM_LORE_233[id];
    assert.ok(entry, `Missing lore entry for ${id}`);
    assert.ok(entry.creator && entry.creator.length >= 4, `Missing creator for ${id}`);
    assert.ok(entry.historicalOwner && entry.historicalOwner.length >= 4, `Missing owner for ${id}`);
    assert.ok(entry.visualIdentity && entry.visualIdentity.length >= 8, `Missing visualIdentity for ${id}`);
    assert.ok(Array.isArray(entry.materials) && entry.materials.length > 0, `Missing materials for ${id}`);
    for (const m of entry.materials) {
      assert.ok(matIds.has(m), `Invalid material ${m} on ${id}`);
    }
    const bfc = entry.bossFactionConnection || {};
    if (entry.storyType === 'boss_signature_chain') {
      bossChains++;
      assert.ok(bfc.bossId && bfc.bossHistory && bfc.faction && bfc.location && bfc.worldEvent && bfc.itemAbilityChain);
    } else {
      nonBoss++;
      assert.ok(bfc.craftGuild && bfc.worldContext);
    }
  }
  assert.equal(bossChains, 99);
  assert.equal(nonBoss, 134);
});
