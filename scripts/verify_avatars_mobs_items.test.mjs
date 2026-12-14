import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import {
  MODULAR_PART_CATALOG,
  ARCHETYPES,
  PALETTE_PRESETS,
  normalizeModularRecipe,
} from '../kizuna-2-handoff/scripts/lib/kizuna_modular_part_kit.mjs';
import {
  HERO_AVATAR_RECIPES,
  MOB_ROSTER_RECIPES,
  SPELL_SPRITE_KEYS,
  buildItem3DGroup,
  getItemColorProfile,
  getSpellSpriteKeyForItem,
  recolorAsciiPacked,
} from '../kizuna-2-handoff/scripts/lib/kizuna_avatars_mobs_items_3d.mjs';

const D2_ITEM_TYPES = ['Sword', 'Dagger', 'Wand', 'Crossbow', 'Javelin', 'Staff', 'Spear', 'Shield', 'Charm'];
import {
  MASTER_233_ITEMS_CATALOG,
  AFFIX_POOL_59,
  DIABLO2_TRAITS_METADATA,
  BASE_TYPES_TABLE,
  FRAME_BREAKPOINTS_60FPS,
  HARD_CAPS,
  SETS_DEFINITION,
  rollItemStats,
  rollRandomD2Item,
  filterLootItem,
} from '../kizuna-2-handoff/scripts/lib/kizuna_items_db_233.mjs';

const ROOT = process.cwd();
const DIRECTIONS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];

function loadJson(relPath) {
  return JSON.parse(fs.readFileSync(path.join(ROOT, relPath), 'utf8'));
}

test('All 14 Hero Avatar recipes use 100% valid modular parts, distinct Male vs Female builds, and keep entityClass=HERO', () => {
  assert.equal(HERO_AVATAR_RECIPES.length, 14);
  const males = HERO_AVATAR_RECIPES.filter((r) => r.id.startsWith('hero_sev_'));
  const females = HERO_AVATAR_RECIPES.filter((r) => r.id.startsWith('hero_sevf_'));
  assert.equal(males.length, 7);
  assert.equal(females.length, 7);

  for (const recipe of HERO_AVATAR_RECIPES) {
    assert.ok(ARCHETYPES[recipe.archetype], `Invalid archetype ${recipe.archetype} on ${recipe.id}`);
    assert.ok(PALETTE_PRESETS[recipe.paletteId], `Invalid palette ${recipe.paletteId} on ${recipe.id}`);
    for (const [slot, partId] of Object.entries(recipe.parts || {})) {
      const cat = MODULAR_PART_CATALOG[slot];
      assert.ok(cat, `Unknown part slot ${slot} on ${recipe.id}`);
      assert.ok(cat.some((p) => p.id === partId), `Invalid partId ${partId} in slot ${slot} on ${recipe.id}`);
    }
    const norm = normalizeModularRecipe(recipe);
    assert.equal(norm.entityClass, 'HERO', `Expected normalized entityClass HERO for ${recipe.id}`);
  }

  const sevBase = HERO_AVATAR_RECIPES.find((r) => r.id === 'hero_sev_base');
  const sevfBase = HERO_AVATAR_RECIPES.find((r) => r.id === 'hero_sevf_base');
  assert.notEqual(sevBase.parts.torso, sevfBase.parts.torso, 'Male and Female base torsos must differ');
  assert.notEqual(sevBase.parts.hair, sevfBase.parts.hair, 'Male and Female base hair must differ');
  assert.notEqual(sevBase.parts.legs, sevfBase.parts.legs, 'Male and Female base legs must differ');
  assert.notEqual(sevBase.parts.weaponR, sevfBase.parts.weaponR, 'Male and Female base weapons must differ');
  assert.ok(sevBase.proportions.shoulders > sevfBase.proportions.shoulders, 'Male base shoulders should be wider than Female');
});

test('All 15 Dungeon Mobs & Boss Adds recipes use 100% valid modular parts and keep entityClass=MOB', () => {
  assert.equal(MOB_ROSTER_RECIPES.length, 15);
  const expectedIds = [
    'mob_shambler', 'mob_sprinter', 'mob_tank', 'mob_mech', 'mob_ghost',
    'mob_pig', 'mob_pig_elite', 'mob_mr_saturn', 'mob_gold_mob', 'mob_scarab',
    'mob_bee', 'mob_wisp', 'mob_snake', 'mob_nutcracker', 'mob_mirror',
  ];
  for (const id of expectedIds) {
    const recipe = MOB_ROSTER_RECIPES.find((r) => r.id === id);
    assert.ok(recipe, `Missing mob recipe ${id}`);
    assert.ok(ARCHETYPES[recipe.archetype], `Invalid archetype ${recipe.archetype} on ${id}`);
    assert.ok(PALETTE_PRESETS[recipe.paletteId], `Invalid palette ${recipe.paletteId} on ${id}`);
    for (const [slot, partId] of Object.entries(recipe.parts || {})) {
      const cat = MODULAR_PART_CATALOG[slot];
      assert.ok(cat, `Unknown slot ${slot} on ${id}`);
      assert.ok(cat.some((p) => p.id === partId), `Invalid partId ${partId} in slot ${slot} on ${id}`);
    }
    const norm = normalizeModularRecipe(recipe);
    assert.equal(norm.entityClass, 'MOB');
  }
});

test('Pre-baked Hero and Mob dense micro-glyph ASCII runtime packs cover all 8 directions and 3 poses with high density', () => {
  const heroPack = loadJson('models/export/kizuna_avatars_runtime.json');
  const mobPack = loadJson('models/export/kizuna_mobs_runtime.json');

  assert.equal(heroPack.fixtures.length, 14);
  for (const fx of heroPack.fixtures) {
    assert.equal(fx.entity_class, 'HERO');
    for (const dir of DIRECTIONS) {
      for (const pose of ['idle', 'windup', 'active']) {
        const frame = fx.pose_directions?.[pose]?.[dir];
        assert.ok(frame && typeof frame.g === 'string' && Array.isArray(frame.p), `Missing ${fx.id} ${pose}/${dir}`);
        assert.ok(frame.occupied > 300, `Sparse hero frame ${fx.id} ${pose}/${dir}: occupied=${frame.occupied}`);
      }
    }
  }

  assert.equal(mobPack.fixtures.length, 15);
  for (const fx of mobPack.fixtures) {
    assert.equal(fx.entity_class, 'MOB');
    for (const dir of DIRECTIONS) {
      for (const pose of ['idle', 'windup', 'active']) {
        const frame = fx.pose_directions?.[pose]?.[dir];
        assert.ok(frame && typeof frame.g === 'string' && Array.isArray(frame.p), `Missing ${fx.id} ${pose}/${dir}`);
        assert.ok(frame.occupied > 250, `Sparse mob frame ${fx.id} ${pose}/${dir}: occupied=${frame.occupied}`);
      }
    }
  }
});

test('59-Affix D2 system invariants: zero Bloodbath, zero Homing, 100% affix coverage, strict 2/3/4/5/5 counts, fixed elements/Charms, Base Types, Gold & Loot Filter', () => {
  const allAffixKeys = Object.keys(AFFIX_POOL_59);
  assert.equal(allAffixKeys.length, 59, 'Affix pool must have exactly 59 affixes');
  assert.equal(AFFIX_POOL_59.bloodgain, undefined, 'Bloodbath must be completely removed');
  assert.ok(AFFIX_POOL_59.goldfind, 'Gold Find must be present');
  assert.equal(Object.keys(BASE_TYPES_TABLE).length, 9, 'Must define all 9 canonical Base Types');
  assert.equal(FRAME_BREAKPOINTS_60FPS.length, 7, 'Must compute 60 FPS breakpoints for all 7 weapon base types');
  assert.equal(HARD_CAPS.critChance.cap, '75%');
  assert.equal(HARD_CAPS.cooldownReduction.cap, '50%');

  // Verify zero homing in Sets
  for (const [setKey, sDef] of Object.entries(SETS_DEFINITION)) {
    assert.ok(!/homing/i.test(sDef.bonus2pc), `Homing remnant in ${setKey} 2pc`);
    assert.ok(!/homing/i.test(sDef.bonus3pc), `Homing remnant in ${setKey} 3pc`);
  }

  // Verify all 233 named items
  assert.equal(MASTER_233_ITEMS_CATALOG.length, 233);
  const usedAffixes = new Set();

  for (const item of MASTER_233_ITEMS_CATALOG) {
    // Charm slot fix
    if (item.type === 'Charm') assert.equal(item.slot, 'neck', `Charm ${item.name} must be slot neck`);
    // Base stat present & reflects Base Types
    assert.ok(item.baseStat && item.baseStat.includes('Implicit:'), `Legacy/blank baseStat on ${item.name}`);
    // Affix count strictly 4 Unique / 5 Mythic / 5 Set
    const expectedCount = item.rarity === 'Unique' ? 4 : 5;
    assert.equal(item.traits.length, expectedCount, `${item.name} (${item.rarity}) must have ${expectedCount} affixes`);
    // No homing on spells
    if (item.specialSpell) {
      assert.ok(!/homing/i.test(item.specialSpell.pattern || ''), `Homing pattern on ${item.name}`);
    }
    // 1-per-group + element lock validation
    const seenGroups = new Set();
    for (const k of item.traits) {
      const m = AFFIX_POOL_59[k];
      assert.ok(m, `Unknown affix ${k} on ${item.name}`);
      assert.ok(!seenGroups.has(m.group), `Duplicate group ${m.group} on ${item.name}`);
      seenGroups.add(m.group);
      if (m.lock === 'item_element') {
        assert.notEqual(item.element, 'physical', `${item.name} physical cannot have item_element affix ${k}`);
      } else if (m.lock && m.lock !== 'one_element') {
        assert.equal(item.element, m.lock, `${item.name} (${item.element}) violates element lock ${m.lock} for ${k}`);
      }
      usedAffixes.add(k);
    }

    // Roll verification: [min-max] + Gold value + Implicit
    const rolled = rollItemStats(item);
    assert.ok(rolled.goldValue > 0, `Missing goldValue on ${item.name}`);
    assert.ok(rolled.rolledImplicit, `Missing rolledImplicit on ${item.name}`);
    assert.equal(rolled.rolledAffixes.length, expectedCount);
  }

  // ALL 59 affixes must be actively used across the 233 named items!
  assert.equal(usedAffixes.size, 59, `Expected all 59 affixes used across 233 items, found ${usedAffixes.size}`);

  // Random D2 Magic (2) and Rare (3) drop generation tests (100 drops)
  for (let i = 0; i < 50; i++) {
    const mDrop = rollRandomD2Item('Magic');
    assert.equal(mDrop.rarity, 'Magic');
    assert.equal(mDrop.rolledAffixes.length, 2, `Magic drop must have 2 affixes: ${mDrop.name}`);
    assert.ok(mDrop.goldValue > 0);
    const rDrop = rollRandomD2Item('Rare');
    assert.equal(rDrop.rarity, 'Rare');
    assert.equal(rDrop.rolledAffixes.length, 3, `Rare drop must have 3 affixes: ${rDrop.name}`);
    assert.ok(rDrop.goldValue > 0);
  }

  // Loot Filter checks
  const poisonItems = MASTER_233_ITEMS_CATALOG.filter((it) => filterLootItem(it, { element: 'poison' }));
  assert.ok(poisonItems.length >= 6, `Expected >= 6 poison items, got ${poisonItems.length}`);
  const goldFindItems = MASTER_233_ITEMS_CATALOG.filter((it) => filterLootItem(it, { affix: 'goldfind' }));
  assert.ok(goldFindItems.length >= 5, `Expected >= 5 goldfind items, got ${goldFindItems.length}`);
});

test('All 233 Diablo 2 items map to pre-baked dense-ASCII item, projectile, and thematic spell sprites + richer 3D thematic models', () => {
  const itemPack = loadJson('models/export/kizuna_items_ascii_runtime.json');

  for (const type of D2_ITEM_TYPES) {
    assert.ok(itemPack.items[type]?.hero?.occupied >= 80, `Missing hero frame for ${type}`);
    assert.ok(itemPack.items[type]?.spinA?.occupied >= 80, `Missing spinA frame for ${type}`);
    assert.ok(itemPack.items[type]?.spinB?.occupied >= 80, `Missing spinB frame for ${type}`);
    assert.ok(itemPack.weapon_projectiles[type]?.occupied >= 50, `Missing projectile sprite for ${type}`);
  }
  assert.ok(SPELL_SPRITE_KEYS.includes('spell_venom_cloud'), 'Missing spell_venom_cloud spell family');
  for (const key of SPELL_SPRITE_KEYS) {
    assert.ok(itemPack.special_spells[key]?.f0?.occupied >= 50, `Missing spell f0 for ${key}`);
    assert.ok(itemPack.special_spells[key]?.f1?.occupied >= 50, `Missing spell f1 for ${key}`);
  }

  for (const item of MASTER_233_ITEMS_CATALOG) {
    assert.ok(itemPack.items[item.type], `Missing baked item archetype for ${item.type} (${item.id})`);
    assert.ok(itemPack.weapon_projectiles[item.type], `Missing baked weapon projectile for ${item.type}`);
    const spellKey = getSpellSpriteKeyForItem(item);
    assert.ok(itemPack.special_spells[spellKey], `Missing baked spell sprite ${spellKey} for ${item.id}`);
    if (item.element === 'poison') {
      assert.equal(spellKey, 'spell_venom_cloud', `Poison item ${item.name} must map to spell_venom_cloud`);
    }

    const profile = getItemColorProfile(item);
    const basePacked = itemPack.items[item.type].hero;
    const recolored = recolorAsciiPacked(basePacked, profile);
    assert.equal(recolored.p.length, basePacked.p.length);
    assert.equal(recolored.g, basePacked.g);
  }

  // Thematic 3D model check: named Unique/Mythic items include extra thematic geometry beyond bare base type
  const bareDagger = buildItem3DGroup('Dagger');
  const venomfang = MASTER_233_ITEMS_CATALOG.find((x) => x.name === 'Venomfang');
  const themedVenomfang = buildItem3DGroup('Dagger', getItemColorProfile(venomfang), venomfang);
  assert.ok(themedVenomfang.children.length > bareDagger.children.length, 'Thematic Venomfang 3D model must add thematic venom/fang/spell accents');
});

test('Byte parity holds for Sandbox HTML and all 3 new dense-ASCII runtime JSON packs', () => {
  const pairs = [
    ['KIZUNA_CREATOR_SANDBOX.html', 'kizuna-2-handoff/KIZUNA_CREATOR_SANDBOX.html'],
    ['models/export/kizuna_avatars_runtime.json', 'kizuna-2-handoff/models/export/kizuna_avatars_runtime.json'],
    ['models/export/kizuna_mobs_runtime.json', 'kizuna-2-handoff/models/export/kizuna_mobs_runtime.json'],
    ['models/export/kizuna_items_ascii_runtime.json', 'kizuna-2-handoff/models/export/kizuna_items_ascii_runtime.json'],
  ];
  for (const [a, b] of pairs) {
    const bufA = fs.readFileSync(path.join(ROOT, a));
    const bufB = fs.readFileSync(path.join(ROOT, b));
    assert.ok(bufA.equals(bufB), `Byte parity mismatch between ${a} and ${b}`);
  }
});
