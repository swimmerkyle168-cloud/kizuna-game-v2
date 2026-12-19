import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import {
  MATERIAL_GRAMMAR,
  CALIBRATION_5_RECIPES,
  CALIBRATION_8_RECIPES,
  auditCatalogVisualCoverage,
  resolveItemArtRecipe,
  resolveItemCraftIdentity,
} from '../src/game/item_art_engine.mjs';
import {
  GLOBAL_CRAFT_TRADITIONS,
  GENRE_DESIGN_TRADITIONS,
  MATERIAL_SCIENCE_PROFILES,
  COMPONENT_CONSTRUCTION_GRAMMAR,
  ITEM_FAMILIES,
  buildAll233ItemIdentityRecords,
} from '../src/shared/kizuna_craft_library.mjs';
import { MASTER_233_ITEMS_CATALOG } from '../src/shared/kizuna_items_db_233.mjs';

test('1. KIZUNA_GLOBAL_CRAFT_LIBRARY.json covers world metallurgy, Wuxia/Xianxia/Xuanhuan/JLN/Anime/Donghua/Games & 22 materials with strict Historical vs Fictional separation', () => {
  const lib = JSON.parse(fs.readFileSync('pipeline/KIZUNA_GLOBAL_CRAFT_LIBRARY.json', 'utf8'));
  assert.equal(lib.direct_copy_prohibited, true);
  assert.equal(lib.historical_vs_fictional_strict_separation, true);
  assert.ok(lib.craftTraditions.length >= 25);

  const craftIds = new Set(lib.craftTraditions.map((c) => c.craftId));
  assert.equal(craftIds.size, lib.craftTraditions.length);
  for (const stableId of [
    'tiffany_architectural', 'westwood_nana_punk', 'cartier_panthere_sculptural',
    'etruscan_goldsmithing', 'mughal_kundan_meenakari', 'japanese_sword_fittings',
    'akan_senegalese_goldwork', 'gia_mechanical_settings',
  ]) {
    assert.ok(craftIds.has(stableId), `Missing Wave 1 stable craftId ${stableId}`);
  }

  for (const c of lib.craftTraditions) {
    for (const key of [
      'craftId', 'name', 'region', 'culture', 'period', 'materials', 'techniques',
      'constructionPrinciples', 'surfaceTreatment', 'visualGrammar', 'compatibleItemTypes',
      'historicalSources', 'culturalRestrictions', 'fictionalAdaptation', 'approvalStatus',
    ]) {
      assert.ok(key in c, `Craft tradition ${c.craftId} missing field ${key}`);
    }
  }

  const genres = new Set(lib.genreDesignTraditions.map((g) => g.genre));
  for (const reqGenre of ['Wuxia', 'Xianxia', 'Xuanhuan', 'Japanese Light Novel', 'Anime & Donghua Visual Development', 'Video Game Equipment Design']) {
    assert.ok(genres.has(reqGenre), `Missing genre tradition: ${reqGenre}`);
  }
  for (const g of lib.genreDesignTraditions) {
    for (const key of [
      'genre', 'medium', 'historicalOrFictional', 'workOrTradition', 'creatorOrStudio',
      'designPrinciples', 'weaponConstruction', 'materialConcepts', 'animationPrinciples',
      'visualGrammar', 'kizunaApplication', 'sourceReferences', 'copyrightConsiderations',
      'culturalConsiderations', 'approvalStatus',
    ]) {
      assert.ok(key in g, `Genre entry ${g.referenceId} missing field ${key}`);
    }
    if (g.genre === 'Xianxia' || g.genre === 'Xuanhuan') {
      assert.equal(g.historicalOrFictional, 'FICTIONAL_DESIGN');
    }
  }

  assert.equal(lib.materialScienceLibrary.length, 22);
  assert.equal(Object.keys(COMPONENT_CONSTRUCTION_GRAMMAR).length, 9);
  assert.equal(Object.keys(ITEM_FAMILIES).length, 8);
  assert.equal(GLOBAL_CRAFT_TRADITIONS.length, lib.craftTraditions.length);
  assert.equal(GENRE_DESIGN_TRADITIONS.length, lib.genreDesignTraditions.length);
  assert.equal(MATERIAL_SCIENCE_PROFILES.length, 22);
});

test('2. KIZUNA_233_ITEM_IDENTITY_RECORDS.json maps all 233 canonical items (171 Unique / 39 Set / 23 Mythic) and connects live to item_art_engine.mjs & Forge', () => {
  const doc = JSON.parse(fs.readFileSync('pipeline/KIZUNA_233_ITEM_IDENTITY_RECORDS.json', 'utf8'));
  assert.equal(doc.totalItems, 233);
  assert.equal(doc.records.length, 233);
  assert.equal(doc.summary.catalogByRarity.Unique, 171);
  assert.equal(doc.summary.catalogByRarity.Set, 39);
  assert.equal(doc.summary.catalogByRarity.Mythic, 23);

  assert.equal(buildAll233ItemIdentityRecords().length, 233);
  assert.ok(MATERIAL_GRAMMAR.patinated_copper);
  assert.ok(MATERIAL_GRAMMAR.celestial_jade);
  assert.ok(MATERIAL_GRAMMAR.titanium_composite);

  // Protected calibration recipes untouched
  assert.equal(CALIBRATION_5_RECIPES.pyrebrand.primaryShape, 'flamberge_wave');
  assert.equal(CALIBRATION_8_RECIPES.seppukublade.primaryShape, 'curved_katana');
  assert.equal(CALIBRATION_8_RECIPES.portcullis.primaryShape, 'portcullis_gate');

  const sample = MASTER_233_ITEMS_CATALOG[0];
  const craftInfo = resolveItemCraftIdentity(sample, resolveItemArtRecipe(sample, 0));
  assert.ok(craftInfo.craftLibraryId && craftInfo.itemFamily && Array.isArray(craftInfo.constructionComponents));

  const audit = auditCatalogVisualCoverage();
  assert.equal(audit.distinctAuraOffRenders, 233);
  assert.equal(audit.auraOffCollisionCount, 0);
  assert.ok(audit.silhouetteIoU.maxSameClassIoU < 0.80);

  const forgeHtml = fs.readFileSync('KIZUNA_CHARACTER_FORGE.html', 'utf8');
  assert.ok(forgeHtml.includes('selArtCraftLibrary'), 'Item Forge must wire #selArtCraftLibrary');
  assert.equal((forgeHtml.match(/ctx\.filter/g) || []).length, 0);
  assert.equal((forgeHtml.match(/shadowBlur/g) || []).length, 0);
  assert.equal((forgeHtml.match(/createRadialGradient/g) || []).length, 1);
});

test('3. Universal Combat Calibration Library covers all 7 vertical slices & server.js routes /sandbox, /play, /forge, /review cleanly', () => {
  const combatCal = JSON.parse(fs.readFileSync('pipeline/KIZUNA_COMBAT_CALIBRATION_LIBRARY.json', 'utf8'));
  assert.equal(combatCal.attackClasses.length, 7);
  const ids = new Set(combatCal.attackClasses.map((a) => a.calibrationId));
  for (const reqId of [
    'CAL-ATK-FROST-PROJECTILE',
    'CAL-ATK-LINA-REMOTE-AOE',
    'CAL-ATK-BRINEBEARD-PUNCH-ANCHOR',
    'CAL-ATK-RONIN-SWORD-SWEEP',
    'CAL-ATK-WOBBLE-HAMMER-SWEEP',
    'CAL-ATK-HONEYBEAR-MULTISTAGE',
    'CAL-ATK-FROST-A07-TRANSFORMATION',
  ]) {
    assert.ok(ids.has(reqId), `Missing combat calibration vertical slice ${reqId}`);
  }

  const serverSrc = fs.readFileSync('server.js', 'utf8');
  assert.ok(serverSrc.includes("'/sandbox'"), 'server.js must route /sandbox to Creator Sandbox');
  assert.ok(serverSrc.includes("'/play'"), 'server.js must route /play to playable KIZUNA');
  assert.ok(serverSrc.includes("'/forge'"), 'server.js must route /forge to Character Forge');
  assert.ok(serverSrc.includes("'/review'"), 'server.js must route /review to Cold Review');
});
