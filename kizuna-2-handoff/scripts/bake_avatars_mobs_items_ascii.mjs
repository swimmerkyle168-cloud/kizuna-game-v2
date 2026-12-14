#!/usr/bin/env node
/**
 * KIZUNA DENSE MICRO-GLYPH ASCII BAKER:
 *   1. All 14 Player Hero Avatars (Male Sev + Female SevF x 7 Forms) -> kizuna_avatars_runtime.json
 *   2. All 15 Dungeon Mobs & Boss Adds (9 base + Scarab + 5 adds)    -> kizuna_mobs_runtime.json
 *   3. All 9 D2 Item 3D Models + 9 Weapon Projectiles + 11 Special Spells -> kizuna_items_ascii_runtime.json
 *
 * Mirrors every output byte-identically to both kizuna-2-handoff/models/export/ and models/export/.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import {
  MODULAR_PART_CATALOG,
  PALETTE_PRESETS,
  ARCHETYPES,
  bakeRecipeToCanvas2DPack
} from './lib/kizuna_modular_part_kit.mjs';
import {
  createCameraForRig,
  rasterizeRigToAscii128
} from './lib/kizuna_3d_skeletal_engine.mjs';
import {
  HERO_AVATAR_RECIPES,
  MOB_ROSTER_RECIPES,
  SPELL_SPRITE_KEYS,
  buildItem3DGroup,
  buildWeaponProjectile3DGroup,
  buildSpecialSpell3DGroup
} from './lib/kizuna_avatars_mobs_items_3d.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const HANDOFF_EXPORT_DIR = path.resolve(__dirname, '..', 'models', 'export');
const ROOT_EXPORT_DIR = path.resolve(__dirname, '..', '..', 'models', 'export');

function assertRecipeValid(rec) {
  if (!ARCHETYPES[rec.archetype]) {
    throw new Error(`[INVALID ARCHETYPE] ${rec.id}: ${rec.archetype}`);
  }
  if (!PALETTE_PRESETS[rec.paletteId]) {
    throw new Error(`[INVALID PALETTE] ${rec.id}: ${rec.paletteId}`);
  }
  for (const [slot, partId] of Object.entries(rec.parts || {})) {
    const cat = MODULAR_PART_CATALOG[slot];
    if (!cat) throw new Error(`[INVALID SLOT] ${rec.id}: ${slot}`);
    if (!cat.some((item) => item.id === partId)) {
      throw new Error(`[INVALID PART] ${rec.id}.${slot} = "${partId}" not found in MODULAR_PART_CATALOG`);
    }
  }
}

function writeMirrored(filename, obj) {
  const payload = JSON.stringify(obj);
  fs.mkdirSync(HANDOFF_EXPORT_DIR, { recursive: true });
  fs.writeFileSync(path.join(HANDOFF_EXPORT_DIR, filename), payload);
  if (fs.existsSync(ROOT_EXPORT_DIR)) {
    fs.writeFileSync(path.join(ROOT_EXPORT_DIR, filename), payload);
  }
  console.log(`[MIRROR OK] ${filename} -> ${(payload.length / 1024).toFixed(1)} KB`);
}

function bake3DGroupToAscii(groupFn, rotEuler, cols, rows, halfHeight, elevationDeg = 16) {
  const root = new THREE.Group();
  const meshGrp = groupFn();
  meshGrp.rotation.set(rotEuler[0], rotEuler[1], rotEuler[2]);
  root.add(meshGrp);

  const aspect = (cols * 2.6) / (rows * 4.05);
  const cam = createCameraForRig({
    target: [0, 0, 0],
    halfHeight,
    aspect,
    elevationDeg
  });
  const { packed } = rasterizeRigToAscii128(root, cam, { cols, rows, fireBounce: 0.25 });
  return packed;
}

function countPackedCells(packed) {
  if (!packed) return 0;
  if (Array.isArray(packed.cells)) return packed.cells.length;
  if (Array.isArray(packed.g)) {
    let n = 0;
    for (const row of packed.g) {
      for (let i = 0; i < row.length; i++) if (row[i] !== ' ') n++;
    }
    return n;
  }
  if (Array.isArray(packed.rows)) {
    let n = 0;
    for (const row of packed.rows) {
      if (typeof row === 'string') {
        for (let i = 0; i < row.length; i++) if (row[i] !== ' ') n++;
      } else if (Array.isArray(row)) {
        n += row.length;
      }
    }
    return n;
  }
  return 0;
}

// ── 1. BAKE ALL 14 HERO AVATARS ──────────────────────────────────────────────
console.log('=== BAKING 14 PLAYER HERO AVATARS ===');
const heroPacks = [];
for (const rec of HERO_AVATAR_RECIPES) {
  assertRecipeValid(rec);
  const pack = bakeRecipeToCanvas2DPack(rec, { activePoseId: 'slash' });
  pack.entity_class = 'HERO';
  pack.hero_gender = rec.heroGender;
  pack.hero_form = rec.heroForm;
  pack._builtinHeroAvatar = true;
  heroPacks.push(pack);
  console.log(
    `[HERO] ${pack.id} (${rec.heroGender}/${rec.heroForm}) -> ` +
    `${pack.part_objects_count} meshes, height=${pack.visual_centerline.visible_height_rows}r, dirs=${Object.keys(pack.directions).length}`
  );
}
writeMirrored('kizuna_avatars_runtime.json', {
  schema_version: 'kizuna_hero_avatars_v1',
  generated_at: new Date().toISOString(),
  count: heroPacks.length,
  fixtures: heroPacks
});

// ── 2. BAKE ALL 15 DUNGEON MOBS & BOSS ADDS ──────────────────────────────────
console.log('=== BAKING 15 DUNGEON MOBS & BOSS MINIONS ===');
const mobPacks = [];
for (const rec of MOB_ROSTER_RECIPES) {
  assertRecipeValid(rec);
  const pack = bakeRecipeToCanvas2DPack(rec, { activePoseId: 'slash' });
  pack.entity_class = 'MOB';
  pack.mob_key = rec.mobKey;
  pack.mob_category = rec.mobCategory;
  pack._builtinDungeonMob = true;
  mobPacks.push(pack);
  console.log(
    `[MOB]  ${pack.id} (${rec.mobCategory}) -> ` +
    `${pack.part_objects_count} meshes, height=${pack.visual_centerline.visible_height_rows}r, dirs=${Object.keys(pack.directions).length}`
  );
}
writeMirrored('kizuna_mobs_runtime.json', {
  schema_version: 'kizuna_dungeon_mobs_v1',
  generated_at: new Date().toISOString(),
  count: mobPacks.length,
  fixtures: mobPacks
});

// ── 3. BAKE ALL 9 D2 ITEM TYPES + 9 WEAPON PROJECTILES + 11 SPECIAL SPELLS ──
console.log('=== BAKING D2 ITEMS, WEAPON PROJECTILES & SPECIAL SPELLS ===');
const ITEM_TYPES = ['Sword', 'Dagger', 'Wand', 'Crossbow', 'Javelin', 'Staff', 'Spear', 'Shield', 'Charm'];
const itemSprites = {};
const weaponProjectiles = {};
const specialSpells = {};

for (const type of ITEM_TYPES) {
  const halfH = (type === 'Shield' || type === 'Charm') ? 0.88 : 1.05;
  const baseTiltZ = (type === 'Shield' || type === 'Charm') ? 0.0 : -0.32;
  const hero = bake3DGroupToAscii(() => buildItem3DGroup(type), [0.12, 0.35, baseTiltZ], 58, 36, halfH, 14);
  const spinA = bake3DGroupToAscii(() => buildItem3DGroup(type), [0.16, 0.95, baseTiltZ * 0.8], 58, 36, halfH, 14);
  const spinB = bake3DGroupToAscii(() => buildItem3DGroup(type), [0.10, -0.45, baseTiltZ * 1.1], 58, 36, halfH, 14);
  itemSprites[type] = { hero, spinA, spinB };

  const proj = bake3DGroupToAscii(() => buildWeaponProjectile3DGroup(type), [0.08, 0.14, 0], 34, 18, 0.65, 12);
  weaponProjectiles[type] = proj;
  console.log(`[ITEM] ${type.padEnd(9)} -> hero=${countPackedCells(hero)} cells, proj=${countPackedCells(proj)} cells`);
}

for (const spellKey of SPELL_SPRITE_KEYS) {
  const f0 = bake3DGroupToAscii(() => buildSpecialSpell3DGroup(spellKey), [0.10, 0.20, 0], 38, 22, 0.72, 14);
  const f1 = bake3DGroupToAscii(() => buildSpecialSpell3DGroup(spellKey), [0.12, 0.45, 0.38], 38, 22, 0.72, 14);
  specialSpells[spellKey] = { f0, f1 };
  console.log(`[SPELL] ${spellKey.padEnd(23)} -> f0=${countPackedCells(f0)} cells, f1=${countPackedCells(f1)} cells`);
}

writeMirrored('kizuna_items_ascii_runtime.json', {
  schema_version: 'kizuna_d2_items_ascii_v1',
  generated_at: new Date().toISOString(),
  item_types: ITEM_TYPES,
  spell_keys: SPELL_SPRITE_KEYS,
  items: itemSprites,
  weapon_projectiles: weaponProjectiles,
  special_spells: specialSpells
});

console.log('=== ALL DENSE-ASCII PACKS BAKED & MIRRORED SUCCESSFULLY ===');
