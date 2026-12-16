import test from 'node:test';
import assert from 'node:assert/strict';

import { createSeededRng, DROP_SKILL_RADIUS_RULES } from '../src/game/contracts.mjs';
import { KpackStreamer } from '../src/game/kpack_streamer.mjs';
import { createCombatState, stepCombatFrame } from '../src/game/combat_engine.mjs';
import {
  MASTER_233_ITEMS_CATALOG,
  BASE_TYPES_TABLE,
  rollItemStats,
  rollRandomD2Item,
  createStarterEconomy,
  applyPreRunStashLoadout,
  getCanonicalWeaponRangePx,
  getCanonicalSpellInfo,
  getBossOriginForItem,
} from '../src/game/loot_economy.mjs';
import {
  CALIBRATION_ITEM_IDS,
  CALIBRATION_5_RECIPES,
  CALIBRATION_8_ITEM_IDS,
  CALIBRATION_8_RECIPES,
  resolveItemArtRecipe,
  resolveItemCraftIdentity,
  auditCatalogVisualCoverage,
  generateDeterministicItemVariants,
} from '../src/game/item_art_engine.mjs';
import {
  MAX_EXTRACTION_PER_RUN,
  createDefaultSaveData,
  isStashUnlocked,
  extractItemsToStash,
  withdrawStashItem,
  migrateAndSanitizeSave,
} from '../src/game/save_codex.mjs';

test('1. FAIL_MISSING_TRAIT_STATS & FAIL_MISSING_FLAVOR_TEXT: All 233 UP items + Magic/Rare rolls', () => {
  const rng = createSeededRng(2026);
  for (const tpl of MASTER_233_ITEMS_CATALOG) {
    assert.ok(typeof tpl.lore === 'string' && tpl.lore.trim().length > 0, `FAIL_MISSING_FLAVOR_TEXT on ${tpl.id}`);
    const rolled = rollItemStats(tpl, rng);
    assert.ok(Array.isArray(rolled.rolledAffixes) && rolled.rolledAffixes.length >= 2, `FAIL_MISSING_TRAIT_STATS affixes on ${tpl.id}`);
    assert.ok(rolled.rolledTraits && Object.keys(rolled.rolledTraits).length >= 2, `FAIL_MISSING_TRAIT_STATS traits on ${tpl.id}`);
    for (const aff of rolled.rolledAffixes) {
      if (aff.presence || aff.fixed) {
        assert.ok(typeof aff.value === 'number' && aff.value >= 1, `Presence/fixed affix ${aff.key} on ${tpl.id} should have value`);
      } else {
        assert.ok(typeof aff.min === 'number' && typeof aff.max === 'number' && aff.min <= aff.max, `Missing min-max bounds on ${tpl.id}.${aff.key}`);
      }
    }
  }
  const magic = rollRandomD2Item('Magic', { type: 'Sword' }, rng);
  const rare = rollRandomD2Item('Rare', { type: 'Staff' }, rng);
  assert.equal(magic.rolledAffixes.length, 2);
  assert.equal(rare.rolledAffixes.length, 3);
});

test('2. FAIL_MISSING_SPECIAL_SPELL_DATA: All 233 catalog items carry complete Special Spell definitions', () => {
  let completeCount = 0;
  let flaggedIds = [];
  for (const tpl of MASTER_233_ITEMS_CATALOG) {
    const info = getCanonicalSpellInfo(tpl);
    if (tpl.specialSpell && tpl.specialSpell.name) {
      assert.equal(info.present, true);
      assert.equal(info.incompleteFlag, null);
      assert.ok(info.activation && info.activation !== 'None');
      assert.ok(info.cooldown && info.cooldown !== '—');
      assert.ok(info.rangePx > 0);
      completeCount++;
    } else {
      assert.equal(info.present, false);
      assert.equal(info.incompleteFlag, 'INCOMPLETE_UNIQUE_ITEM_DATA');
      flaggedIds.push(tpl.id);
    }
  }
  assert.equal(completeCount, 233);
  assert.equal(flaggedIds.length, 0);
});

test('3. FAIL_MISSING_RANGE_VALUE: Canonical weapon ranges (250-450px) & 1:1 combat_engine projectile maxRangePx sync', () => {
  const weaponTypes = Object.keys(BASE_TYPES_TABLE).filter((t) => t !== 'Shield' && t !== 'Charm');
  for (const wType of weaponTypes) {
    const r = getCanonicalWeaponRangePx(wType, { fireRatePct: 0, projSpeedPct: 0 });
    assert.ok(
      r >= DROP_SKILL_RADIUS_RULES.AUTO_WEAPON_MIN_RADIUS && r <= DROP_SKILL_RADIUS_RULES.AUTO_WEAPON_MAX_RADIUS,
      `${wType} range ${r}px outside canonical 250-450px band`
    );

    const st = createCombatState({ rng: createSeededRng(77) });
    st.input.fire = true;
    st.player.stats.weaponType = wType;
    st.player.stats.fireRatePct = 15;
    st.player.stats.projSpeedPct = 10;
    st.player.attackCooldownFrames = 0;
    const expectedPx = getCanonicalWeaponRangePx(wType, st.player.stats);
    stepCombatFrame(st);
    const proj = st.pools.projectiles.find((p) => p.active && p.owner === 'player' && p.kind === 'weapon');
    assert.ok(proj, `Weapon projectile should spawn for ${wType}`);
    assert.equal(proj.maxRangePx, expectedPx, `Tooltip vs physics range mismatch for ${wType}`);
  }

  assert.equal(getCanonicalWeaponRangePx('Shield'), 0);
  assert.equal(getCanonicalWeaponRangePx('Charm'), 0);
});

test('4. FAIL_ICON_MISMATCH_WITH_ITEM_ART: 233/233 unique visual signatures, 0 Aura-OFF collisions, IoU < 0.80 & 8 Blind Calibration items', () => {
  const audit = auditCatalogVisualCoverage();
  assert.equal(audit.totalCatalogItems, 233);
  assert.equal(audit.distinctVisualSignatures, 233);
  assert.equal(audit.collisionCount, 0);
  assert.equal(audit.distinctAuraOffRenders, 233);
  assert.equal(audit.auraOffCollisionCount, 0);
  assert.equal(audit.incompleteSpellCount, 0);
  assert.ok(audit.silhouetteIoU.maxSameClassIoU < 0.80, `Max same-class IoU ${audit.silhouetteIoU.maxSameClassIoU} must be < 0.80`);
  assert.equal(audit.silhouetteIoU.iouPairsOverThresholdCount, 0);

  assert.equal(CALIBRATION_ITEM_IDS.length, 5);
  assert.equal(CALIBRATION_8_ITEM_IDS.length, 8);
  const calSigs = new Set();
  const calTraditions = new Set();
  for (const id of CALIBRATION_8_ITEM_IDS) {
    assert.ok(CALIBRATION_8_RECIPES[id], `Missing calibration-8 recipe for ${id}`);
    const tpl = MASTER_233_ITEMS_CATALOG.find((x) => x.id === id);
    assert.ok(tpl, `Calibration-8 item ${id} must exist in MASTER_233_ITEMS_CATALOG`);
    const r0 = resolveItemArtRecipe(tpl, 0);
    const craft = resolveItemCraftIdentity(tpl, r0);
    assert.ok(r0.primaryShape && r0.material);
    assert.ok(craft.craftTradition && craft.stoneSetting);
    calSigs.add(`${r0.type}|${r0.primaryShape}|${r0.guard}|${r0.material}`);
    calTraditions.add(craft.craftTradition);
    const variants = generateDeterministicItemVariants(tpl);
    assert.equal(variants.length, 3);
  }
  assert.equal(calSigs.size, 8, 'All 8 blind calibration items must have distinct silhouettes/materials');
  assert.equal(calTraditions.size, 8, 'All 8 blind calibration items must cover all 8 craft traditions');

  // Verify boss relic ownership mapping for UP relics
  assert.equal(getBossOriginForItem('frostlance')?.bossId, 'frost');
  assert.equal(getBossOriginForItem('pyrebrand')?.bossId, 'lina_reverse');
  assert.equal(getBossOriginForItem('voidgrasp')?.bossId, 'pop');
});

test('5. FAIL_STASH_LOCKED_RULE_VIOLATION & FAIL_EXTRACTION_OVER_3_LIMIT: First playthrough lock & max 3 extraction', () => {
  assert.equal(MAX_EXTRACTION_PER_RUN, 3);
  const save = createDefaultSaveData();
  assert.equal(isStashUnlocked(save), false);

  const items = MASTER_233_ITEMS_CATALOG.slice(0, 4).map((tpl) => rollItemStats(tpl, createSeededRng(1)));

  // Locked before first victory
  const lockedTry = extractItemsToStash(save, items.slice(0, 2));
  assert.equal(lockedTry.ok, false);
  assert.equal(lockedTry.reason, 'STASH_LOCKED_FIRST_PLAYTHROUGH');
  assert.equal(save.stash.length, 0);

  // Unlock after Victory #1
  save.stats.victories = 1;
  const migrated = migrateAndSanitizeSave(save);
  assert.equal(isStashUnlocked(migrated), true);

  // Enforce strict 3-item cap per run
  const overTry = extractItemsToStash(migrated, items);
  assert.equal(overTry.ok, false);
  assert.equal(overTry.reason, 'EXTRACTION_OVER_3_LIMIT');
  assert.equal(migrated.stash.length, 0);

  // Valid 3-item extraction
  const okTry = extractItemsToStash(migrated, items.slice(0, 3));
  assert.equal(okTry.ok, true);
  assert.equal(okTry.extracted.length, 3);
  assert.equal(migrated.stash.length, 3);

  // Withdraw 1 item into pre-run loadout
  const wRes = withdrawStashItem(migrated, 0);
  assert.equal(wRes.ok, true);
  assert.equal(migrated.stash.length, 2);

  const econ = createStarterEconomy(createSeededRng(9));
  applyPreRunStashLoadout(econ, [wRes.item]);
  const equippedIds = [econ.equipped.neck?.id, econ.equipped.leftArm?.id, econ.equipped.rightArm?.id];
  assert.ok(equippedIds.includes(wRes.item.id), 'Withdrawn stash item must equip cleanly into starting run loadout');
});

test('6. KpackStreamer bounded LRU eviction caps non-pinned boss packs at maxBossPacks (<= 3)', async () => {
  const streamer = new KpackStreamer('/models/pack', 64, 3);
  const origFetch = globalThis.fetch;
  globalThis.fetch = async (url) => ({
    ok: true,
    status: 200,
    json: async () => ({ palette: ['#ffffff'], url }),
  });

  try {
    await streamer.loadPack('core_heroes'); // pinned
    await streamer.loadPack('core_items');  // pinned
    for (const b of ['boss_frost', 'boss_ronin', 'boss_isoka', 'boss_gargantua', 'boss_dreadnot']) {
      await streamer.loadPack(b);
      assert.ok(streamer.getCacheStats().bossPacksLoaded <= 3, `Boss packs loaded exceeded cap after ${b}`);
    }
    const stats = streamer.getCacheStats();
    assert.equal(stats.bossPacksLoaded, 3);
    assert.ok(stats.loadedPacks.includes('core_heroes'));
    assert.ok(stats.loadedPacks.includes('core_items'));
    assert.ok(stats.loadedPacks.includes('boss_dreadnot'));
    assert.ok(!stats.loadedPacks.includes('boss_frost'), 'Oldest non-pinned boss pack should be LRU-evicted');
  } finally {
    globalThis.fetch = origFetch;
  }
});
