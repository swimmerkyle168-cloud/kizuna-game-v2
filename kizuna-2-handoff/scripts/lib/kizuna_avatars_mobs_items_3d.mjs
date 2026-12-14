/**
 * KIZUNA UNIFIED 3D HERO AVATARS (14), MOBS (15), & DIABLO 2 ITEMS/SPELLS (233) MODULE
 *
 * Shared by:
 *   1. kizuna-2-handoff/scripts/bake_avatars_mobs_items_ascii.mjs (offline dense-ASCII baker)
 *   2. KIZUNA_CHARACTER_FORGE.html (live 3D viewport + 2D dense-ASCII bake + roster)
 *   3. KIZUNA_CREATOR_SANDBOX.html (runtime color remapping & item spell pattern lookup)
 *
 * Every single part ID and palette ID in HERO_AVATAR_RECIPES and MOB_ROSTER_RECIPES
 * is strictly validated against MODULAR_PART_CATALOG and PALETTE_PRESETS in
 * kizuna_modular_part_kit.mjs so zero recipes ever fall back to Lina.
 */

import * as THREE from 'three';
import {
  makePartMesh,
  createUpwardLatheGeo,
  createExtrudedGeo
} from './kizuna_3d_skeletal_engine.mjs';

// ============================================================================
// 1. 14 PLAYER HERO AVATAR 3D RECIPES (Male Sev & Female SevF x 7 Forms)
// ============================================================================

const MALE_BASE_PROPS = {
  height: 1.04, shoulders: 1.15, waist: 0.98, chestDepth: 1.08,
  armBulk: 1.12, legBulk: 1.06, headScale: 0.96, limbLen: 1.02, hunch: 0.0
};

const FEMALE_BASE_PROPS = {
  height: 0.98, shoulders: 0.88, waist: 0.80, chestDepth: 0.98,
  armBulk: 0.88, legBulk: 0.94, headScale: 0.98, limbLen: 1.00, hunch: 0.0
};

export const HERO_AVATAR_RECIPES = [
  // ── MALE SEV (7 FORMS) ────────────────────────────────────────────────────
  {
    id: 'hero_sev_base',
    name: 'Sev (Male · Base Adventurer)',
    heroGender: 'M',
    heroForm: 'base',
    entityClass: 'HERO',
    archetype: 'humanoid_athletic',
    stanceId: 'duelist_poise',
    paletteId: 'keyblade_hero',
    paletteOverrides: { primary: '#2563eb', secondary: '#1e293b', trim: '#fbbf24', glow: '#38bdf8' },
    scale: 1.0,
    proportions: { ...MALE_BASE_PROPS },
    parts: {
      head: 'duelist_sharp',
      hair: 'sora_spiky_brown',
      headgear: 'none',
      collar: 'sora_hood_collar',
      torso: 'sora_open_hoodie',
      shoulders: 'isoka_tailored_caps',
      waist: 'sora_pouch_belt',
      legs: 'isoka_tuxedo_trousers',
      arms: 'isoka_bicep_bracers',
      backProp: 'conductor_jojo_cape',
      weaponR: 'ronin_curved_katana',
      weaponL: 'none',
      aura: 'none',
      companions: 'none'
    },
    bodyOverlayFx: { type: 'none', energyType: 'match_glow', layerPass: 'front', intensity: 0.5 },
    energyTether: { route: 'none', energyType: 'phantom_lightning', style: 'ribbon', intensity: 0.5 }
  },
  {
    id: 'hero_sev_sunfire',
    name: 'Sev (Male · Sunfire Form)',
    heroGender: 'M',
    heroForm: 'sunfire',
    entityClass: 'HERO',
    archetype: 'humanoid_athletic',
    stanceId: 'combat_slash',
    paletteId: 'sun_celestial',
    paletteOverrides: { primary: '#ea580c', secondary: '#7c2d12', trim: '#fde047', glow: '#fb923c' },
    scale: 1.02,
    proportions: { ...MALE_BASE_PROPS, shoulders: 1.18, armBulk: 1.16 },
    parts: {
      head: 'duelist_sharp',
      hair: 'isoka_crimson_spikes',
      headgear: 'star_celestial_halo',
      collar: 'armored_gorget',
      torso: 'bear_red_chest_armor',
      shoulders: 'ronin_kataginu_plates',
      waist: 'armored_hip_faulds',
      legs: 'bear_dragon_greaves',
      arms: 'brine_iron_brawler_fist',
      backProp: 'lina_demon_flame_wings',
      weaponR: 'claymore_sunburst',
      weaponL: 'lina_solar_orb',
      aura: 'floating_embers',
      companions: 'none'
    },
    bodyOverlayFx: { type: 'flame_ribbons', energyType: 'solar_flame', layerPass: 'front', intensity: 0.85 },
    energyTether: { route: 'weapon_to_back', energyType: 'solar_flame', style: 'ribbon', intensity: 0.75 }
  },
  {
    id: 'hero_sev_ice',
    name: 'Sev (Male · Cryo Glacier Form)',
    heroGender: 'M',
    heroForm: 'ice',
    entityClass: 'HERO',
    archetype: 'humanoid_athletic',
    stanceId: 'duelist_poise',
    paletteId: 'glacial_empress',
    paletteOverrides: { primary: '#0284c7', secondary: '#0f172a', trim: '#bae6fd', glow: '#38bdf8' },
    scale: 1.01,
    proportions: { ...MALE_BASE_PROPS, shoulders: 1.14 },
    parts: {
      head: 'samurai_shadowed',
      hair: 'ronin_topknot_ponytail',
      headgear: 'frost_crystal_diadem',
      collar: 'ronin_kimono_v_lapel',
      torso: 'ronin_samurai_kimono',
      shoulders: 'frost_ice_crystal_mantle',
      waist: 'frost_cryo_sash',
      legs: 'ronin_hakama_kyahan',
      arms: 'frost_cryo_sleeves',
      backProp: 'frost_ice_angel_wings',
      weaponR: 'glacial_spire_staff',
      weaponL: 'frost_floating_diamond',
      aura: 'frost_crystals',
      companions: 'none'
    },
    bodyOverlayFx: { type: 'rime_frost', energyType: 'cryo_frost', layerPass: 'front', intensity: 0.85 },
    energyTether: { route: 'weapon_to_back', energyType: 'cryo_frost', style: 'ribbon', intensity: 0.7 }
  },
  {
    id: 'hero_sev_swarm',
    name: 'Sev (Male · Hive Swarm Form)',
    heroGender: 'M',
    heroForm: 'swarm',
    entityClass: 'HERO',
    archetype: 'humanoid_athletic',
    stanceId: 'duelist_poise',
    paletteId: 'vespa_amber',
    paletteOverrides: { primary: '#ca8a04', secondary: '#1c1917', trim: '#fef08a', glow: '#eab308' },
    scale: 1.0,
    proportions: { ...MALE_BASE_PROPS, waist: 0.92 },
    parts: {
      head: 'phantom_half_mask',
      hair: 'isoka_crimson_spikes',
      headgear: 'vespa_royal_crown',
      collar: 'armored_gorget',
      torso: 'hornet_banded_thorax',
      shoulders: 'ronin_kataginu_plates',
      waist: 'armored_hip_faulds',
      legs: 'brine_sea_boots',
      arms: 'vespa_chitin_claws',
      backProp: 'vespa_quad_wings',
      weaponR: 'vespa_stinger_lance',
      weaponL: 'parrying_main_gauche',
      aura: 'hive_sparks',
      companions: 'none'
    },
    bodyOverlayFx: { type: 'venom_haze', energyType: 'venom_amber', layerPass: 'front', intensity: 0.8 },
    energyTether: { route: 'none', energyType: 'venom_amber', style: 'ribbon', intensity: 0.6 }
  },
  {
    id: 'hero_sev_tempest',
    name: 'Sev (Male · Tempest Storm Form)',
    heroGender: 'M',
    heroForm: 'tempest',
    entityClass: 'HERO',
    archetype: 'humanoid_athletic',
    stanceId: 'combat_slash',
    paletteId: 'chrono_indigo',
    paletteOverrides: { primary: '#4338ca', secondary: '#0f172a', trim: '#93c5fd', glow: '#60a5fa' },
    scale: 1.02,
    proportions: { ...MALE_BASE_PROPS, shoulders: 1.16 },
    parts: {
      head: 'duelist_sharp',
      hair: 'conductor_blonde_mane',
      headgear: 'maestro_crest',
      collar: 'conductor_jojo_collar',
      torso: 'indie_duster_jacket',
      shoulders: 'conductor_jojo_mantle',
      waist: 'brine_corsair_sash',
      legs: 'indie_duster_legs',
      arms: 'conductor_gold_cuff_gloves',
      backProp: 'brine_admiral_cape_coat',
      weaponR: 'jade_dragon_odachi',
      weaponL: 'iron_hook_buckler',
      aura: 'harmonic_runes',
      companions: 'none'
    },
    bodyOverlayFx: { type: 'lightning_sheath', energyType: 'phantom_lightning', layerPass: 'front', intensity: 0.85 },
    energyTether: { route: 'weapon_to_back', energyType: 'phantom_lightning', style: 'lightning', intensity: 0.8 }
  },
  {
    id: 'hero_sev_void',
    name: 'Sev (Male · Void Eclipse Form)',
    heroGender: 'M',
    heroForm: 'void',
    entityClass: 'HERO',
    archetype: 'humanoid_athletic',
    stanceId: 'duelist_poise',
    paletteId: 'shadow_eclipse',
    paletteOverrides: { primary: '#581c87', secondary: '#09090b', trim: '#c084fc', glow: '#a855f7' },
    scale: 1.02,
    proportions: { ...MALE_BASE_PROPS },
    parts: {
      head: 'star_slit_cowl',
      hair: 'none',
      headgear: 'demon_twin_horns',
      collar: 'isoka_high_jester',
      torso: 'isoka_split_vest',
      shoulders: 'moon_crescent_mantle',
      waist: 'moon_obsidian_belt',
      legs: 'conductor_tailored_slacks',
      arms: 'isoka_bicep_bracers',
      backProp: 'starweaver_cosmic_cloak',
      weaponR: 'obsidian_flamberge',
      weaponL: 'arcane_grimoire',
      aura: 'orbiting_cards',
      companions: 'none'
    },
    bodyOverlayFx: { type: 'astral_starlight', energyType: 'void_violet', layerPass: 'front', intensity: 0.85 },
    energyTether: { route: 'weapon_to_back', energyType: 'void_violet', style: 'ribbon', intensity: 0.75 }
  },
  {
    id: 'hero_sev_werewolf',
    name: 'Sev (Male · Bloodmoon Werewolf)',
    heroGender: 'M',
    heroForm: 'werewolf',
    entityClass: 'HERO',
    archetype: 'humanoid_heavy',
    stanceId: 'feral_crouch',
    paletteId: 'bloodmoon_astral',
    paletteOverrides: { primary: '#475569', secondary: '#1e1b4b', trim: '#f43f5e', glow: '#fb7185' },
    scale: 1.06,
    proportions: { ...MALE_BASE_PROPS, shoulders: 1.24, chestDepth: 1.22, armBulk: 1.26, legBulk: 1.18, hunch: 0.14 },
    parts: {
      head: 'wolf_beast',
      hair: 'none',
      headgear: 'none',
      collar: 'wolf_fur_ruff',
      torso: 'moon_lupine_ribcage',
      shoulders: 'heavy_spiked_pauldrons',
      waist: 'moon_obsidian_belt',
      legs: 'moon_digitigrade_hind',
      arms: 'moon_crimson_forepaws',
      backProp: 'moon_plumed_wolf_tail',
      weaponR: 'crimson_scimitar',
      weaponL: 'twin_scimitar_offhand',
      aura: 'floating_embers',
      companions: 'none'
    },
    bodyOverlayFx: { type: 'bloodlust_aura', energyType: 'blood_crimson', layerPass: 'front', intensity: 0.85 },
    energyTether: { route: 'none', energyType: 'blood_crimson', style: 'ribbon', intensity: 0.7 }
  },

  // ── FEMALE SEVF (7 FORMS) ─────────────────────────────────────────────────
  {
    id: 'hero_sevf_base',
    name: 'SevF (Female · Base Valkyrie)',
    heroGender: 'F',
    heroForm: 'base',
    entityClass: 'HERO',
    archetype: 'humanoid_regal',
    stanceId: 'duelist_poise',
    paletteId: 'astral_weave',
    paletteOverrides: { primary: '#0ea5e9', secondary: '#1e293b', trim: '#fde68a', glow: '#38bdf8' },
    scale: 0.98,
    proportions: { ...FEMALE_BASE_PROPS },
    parts: {
      head: 'princess_radiant',
      hair: 'frost_flowing_waves',
      headgear: 'none',
      collar: 'bare_choker',
      torso: 'indie_duster_jacket',
      shoulders: 'isoka_tailored_caps',
      waist: 'sora_pouch_belt',
      legs: 'brine_sea_boots',
      arms: 'lina_bare_gold_bracers',
      backProp: 'starweaver_cosmic_cloak',
      weaponR: 'duelist_basket_rapier',
      weaponL: 'parrying_main_gauche',
      aura: 'none',
      companions: 'none'
    },
    bodyOverlayFx: { type: 'none', energyType: 'match_glow', layerPass: 'front', intensity: 0.5 },
    energyTether: { route: 'none', energyType: 'astral_lunar', style: 'ribbon', intensity: 0.5 }
  },
  {
    id: 'hero_sevf_sunfire',
    name: 'SevF (Female · Sunfire Seraph)',
    heroGender: 'F',
    heroForm: 'sunfire',
    entityClass: 'HERO',
    archetype: 'humanoid_regal',
    stanceId: 'combat_slash',
    paletteId: 'sun_celestial',
    paletteOverrides: { primary: '#f59e0b', secondary: '#7c2d12', trim: '#fef08a', glow: '#fb923c' },
    scale: 1.0,
    proportions: { ...FEMALE_BASE_PROPS },
    parts: {
      head: 'princess_radiant',
      hair: 'banan_long_blonde',
      headgear: 'star_celestial_halo',
      collar: 'bare_choker',
      torso: 'frost_empress_robe',
      shoulders: 'banan_royal_puffs',
      waist: 'star_astrolabe_rings',
      legs: 'frost_split_gown',
      arms: 'lina_bare_gold_bracers',
      backProp: 'lina_demon_flame_wings',
      weaponR: 'lina_royal_solar_blade',
      weaponL: 'lina_solar_orb',
      aura: 'floating_embers',
      companions: 'none'
    },
    bodyOverlayFx: { type: 'flame_ribbons', energyType: 'solar_flame', layerPass: 'front', intensity: 0.85 },
    energyTether: { route: 'weapon_to_back', energyType: 'solar_flame', style: 'ribbon', intensity: 0.75 }
  },
  {
    id: 'hero_sevf_ice',
    name: 'SevF (Female · Cryo Empress)',
    heroGender: 'F',
    heroForm: 'ice',
    entityClass: 'HERO',
    archetype: 'humanoid_regal',
    stanceId: 'duelist_poise',
    paletteId: 'glacial_empress',
    paletteOverrides: { primary: '#38bdf8', secondary: '#0f172a', trim: '#e0f2fe', glow: '#7dd3fc' },
    scale: 0.99,
    proportions: { ...FEMALE_BASE_PROPS },
    parts: {
      head: 'princess_radiant',
      hair: 'frost_flowing_waves',
      headgear: 'frost_crystal_diadem',
      collar: 'bare_choker',
      torso: 'frost_empress_robe',
      shoulders: 'frost_ice_crystal_mantle',
      waist: 'frost_cryo_sash',
      legs: 'frost_split_gown',
      arms: 'frost_cryo_sleeves',
      backProp: 'frost_ice_angel_wings',
      weaponR: 'glacial_spire_staff',
      weaponL: 'frost_floating_diamond',
      aura: 'frost_crystals',
      companions: 'none'
    },
    bodyOverlayFx: { type: 'rime_frost', energyType: 'cryo_frost', layerPass: 'front', intensity: 0.85 },
    energyTether: { route: 'weapon_to_back', energyType: 'cryo_frost', style: 'ribbon', intensity: 0.7 }
  },
  {
    id: 'hero_sevf_swarm',
    name: 'SevF (Female · Hive Monarch)',
    heroGender: 'F',
    heroForm: 'swarm',
    entityClass: 'HERO',
    archetype: 'humanoid_regal',
    stanceId: 'duelist_poise',
    paletteId: 'vespa_amber',
    paletteOverrides: { primary: '#eab308', secondary: '#1c1917', trim: '#fef08a', glow: '#facc15' },
    scale: 0.98,
    proportions: { ...FEMALE_BASE_PROPS, waist: 0.76 },
    parts: {
      head: 'wasp_royal',
      hair: 'vespa_golden_curls',
      headgear: 'vespa_royal_crown',
      collar: 'bare_choker',
      torso: 'vespa_banded_thorax',
      shoulders: 'banan_royal_puffs',
      waist: 'lina_filigree_belt_gem',
      legs: 'brine_sea_boots',
      arms: 'vespa_chitin_claws',
      backProp: 'sugarplum_swallowtail_wings',
      weaponR: 'vespa_stinger_lance',
      weaponL: 'parrying_main_gauche',
      aura: 'hive_sparks',
      companions: 'none'
    },
    bodyOverlayFx: { type: 'venom_haze', energyType: 'venom_amber', layerPass: 'front', intensity: 0.8 },
    energyTether: { route: 'none', energyType: 'venom_amber', style: 'ribbon', intensity: 0.6 }
  },
  {
    id: 'hero_sevf_tempest',
    name: 'SevF (Female · Tempest Valkyrie)',
    heroGender: 'F',
    heroForm: 'tempest',
    entityClass: 'HERO',
    archetype: 'humanoid_regal',
    stanceId: 'combat_slash',
    paletteId: 'chrono_indigo',
    paletteOverrides: { primary: '#6366f1', secondary: '#1e1b4b', trim: '#c7d2fe', glow: '#818cf8' },
    scale: 0.99,
    proportions: { ...FEMALE_BASE_PROPS },
    parts: {
      head: 'princess_radiant',
      hair: 'conductor_blonde_mane',
      headgear: 'maestro_crest',
      collar: 'conductor_jojo_collar',
      torso: 'ronin_samurai_kimono',
      shoulders: 'conductor_jojo_mantle',
      waist: 'conductor_gold_cummerbund',
      legs: 'ronin_hakama_kyahan',
      arms: 'conductor_gold_cuff_gloves',
      backProp: 'floating_orchestra_halo',
      weaponR: 'duelist_basket_rapier',
      weaponL: 'chrono_watch_orb',
      aura: 'harmonic_runes',
      companions: 'none'
    },
    bodyOverlayFx: { type: 'lightning_sheath', energyType: 'phantom_lightning', layerPass: 'front', intensity: 0.85 },
    energyTether: { route: 'weapon_to_back', energyType: 'phantom_lightning', style: 'lightning', intensity: 0.8 }
  },
  {
    id: 'hero_sevf_void',
    name: 'SevF (Female · Void Enchantress)',
    heroGender: 'F',
    heroForm: 'void',
    entityClass: 'HERO',
    archetype: 'humanoid_regal',
    stanceId: 'duelist_poise',
    paletteId: 'plum_gothic',
    paletteOverrides: { primary: '#9333ea', secondary: '#09090b', trim: '#e9d5ff', glow: '#c084fc' },
    scale: 0.99,
    proportions: { ...FEMALE_BASE_PROPS },
    parts: {
      head: 'princess_radiant',
      hair: 'plum_gothic_locks',
      headgear: 'witch_wide_hat',
      collar: 'bare_choker',
      torso: 'frost_empress_robe',
      shoulders: 'moon_crescent_mantle',
      waist: 'moon_obsidian_belt',
      legs: 'oracle_draped_robe',
      arms: 'lina_bare_gold_bracers',
      backProp: 'starweaver_cosmic_cloak',
      weaponR: 'sugar_star_wand',
      weaponL: 'arcane_grimoire',
      aura: 'orbiting_cards',
      companions: 'none'
    },
    bodyOverlayFx: { type: 'astral_starlight', energyType: 'void_violet', layerPass: 'front', intensity: 0.85 },
    energyTether: { route: 'weapon_to_back', energyType: 'void_violet', style: 'ribbon', intensity: 0.75 }
  },
  {
    id: 'hero_sevf_werewolf',
    name: 'SevF (Female · Lunar Huntress)',
    heroGender: 'F',
    heroForm: 'werewolf',
    entityClass: 'HERO',
    archetype: 'humanoid_athletic',
    stanceId: 'feral_crouch',
    paletteId: 'bloodmoon_astral',
    paletteOverrides: { primary: '#64748b', secondary: '#1e1b4b', trim: '#fda4af', glow: '#f43f5e' },
    scale: 1.01,
    proportions: { ...FEMALE_BASE_PROPS, shoulders: 0.98, armBulk: 1.0, legBulk: 1.04, hunch: 0.08 },
    parts: {
      head: 'wolf_beast',
      hair: 'plum_gothic_locks',
      headgear: 'none',
      collar: 'wolf_fur_ruff',
      torso: 'moon_lupine_ribcage',
      shoulders: 'moon_crescent_mantle',
      waist: 'moon_obsidian_belt',
      legs: 'moon_digitigrade_hind',
      arms: 'moon_crimson_forepaws',
      backProp: 'moon_plumed_wolf_tail',
      weaponR: 'crimson_scimitar',
      weaponL: 'twin_scimitar_offhand',
      aura: 'floating_embers',
      companions: 'none'
    },
    bodyOverlayFx: { type: 'bloodlust_aura', energyType: 'blood_crimson', layerPass: 'front', intensity: 0.85 },
    energyTether: { route: 'none', energyType: 'blood_crimson', style: 'ribbon', intensity: 0.7 }
  }
];

// ============================================================================
// 2. 15 DUNGEON MOB & BOSS MINION 3D RECIPES (Dense Micro-Glyph ASCII Baked)
// ============================================================================

export const MOB_ROSTER_RECIPES = [
  // ── 9 BASE DUNGEON MOBS ───────────────────────────────────────────────────
  {
    id: 'mob_shambler',
    mobKey: 'shambler',
    name: 'Shambler (Undead Husker)',
    mobCategory: 'BASE_MOB',
    entityClass: 'MOB',
    archetype: 'agile_mob',
    stanceId: 'feral_crouch',
    paletteId: 'hollow_warden',
    paletteOverrides: { primary: '#4d7c0f', secondary: '#1c1917', trim: '#a3e635', glow: '#84cc16' },
    scale: 0.92,
    proportions: { height: 0.94, shoulders: 0.96, waist: 0.88, chestDepth: 0.96, armBulk: 0.92, legBulk: 0.92, headScale: 1.06, limbLen: 1.05, hunch: 0.28 },
    parts: {
      head: 'revenant_skull',
      hair: 'none',
      headgear: 'none',
      collar: 'none',
      torso: 'thorn_wooden_ribcage',
      shoulders: 'thorn_bark_branches',
      waist: 'gargantua_loincloth',
      legs: 'gargantua_boulder_legs',
      arms: 'thorn_clawed_branches',
      backProp: 'none',
      weaponR: 'none',
      weaponL: 'none',
      aura: 'none',
      companions: 'none'
    },
    bodyOverlayFx: { type: 'venom_haze', energyType: 'venom_amber', layerPass: 'front', intensity: 0.55 }
  },
  {
    id: 'mob_sprinter',
    mobKey: 'sprinter',
    name: 'Sprinter (Crimson Raider)',
    mobCategory: 'BASE_MOB',
    entityClass: 'MOB',
    archetype: 'agile_mob',
    stanceId: 'combat_slash',
    paletteId: 'phantom_jester',
    paletteOverrides: { primary: '#e11d48', secondary: '#18181b', trim: '#fda4af', glow: '#fb7185' },
    scale: 0.88,
    proportions: { height: 0.90, shoulders: 0.92, waist: 0.80, chestDepth: 0.88, armBulk: 0.86, legBulk: 0.94, headScale: 0.98, limbLen: 1.12, hunch: 0.16 },
    parts: {
      head: 'phantom_half_mask',
      hair: 'isoka_crimson_spikes',
      headgear: 'none',
      collar: 'isoka_high_jester',
      torso: 'isoka_split_vest',
      shoulders: 'isoka_tailored_caps',
      waist: 'isoka_diamond_belt',
      legs: 'isoka_tuxedo_trousers',
      arms: 'isoka_bicep_bracers',
      backProp: 'none',
      weaponR: 'crimson_scimitar',
      weaponL: 'parrying_main_gauche',
      aura: 'none',
      companions: 'none'
    },
    bodyOverlayFx: { type: 'ember_sparks', energyType: 'blood_crimson', layerPass: 'front', intensity: 0.5 }
  },
  {
    id: 'mob_tank',
    mobKey: 'tank',
    name: 'Tank (Iron Juggernaut)',
    mobCategory: 'BASE_MOB',
    entityClass: 'MOB',
    archetype: 'humanoid_heavy',
    stanceId: 'titan_brace',
    paletteId: 'dreadnought_steel',
    paletteOverrides: { primary: '#475569', secondary: '#0f172a', trim: '#cbd5e1', glow: '#38bdf8' },
    scale: 1.08,
    proportions: { height: 1.08, shoulders: 1.30, waist: 1.20, chestDepth: 1.34, armBulk: 1.36, legBulk: 1.28, headScale: 0.92, limbLen: 0.94, hunch: 0.08 },
    parts: {
      head: 'dread_tvisor_helm',
      hair: 'none',
      headgear: 'none',
      collar: 'armored_gorget',
      torso: 'bear_red_chest_armor',
      shoulders: 'heavy_spiked_pauldrons',
      waist: 'armored_hip_faulds',
      legs: 'bear_dragon_greaves',
      arms: 'brine_iron_brawler_fist',
      backProp: 'none',
      weaponR: 'wobble_barrel_mallet',
      weaponL: 'thorned_tower_shield',
      aura: 'none',
      companions: 'none'
    },
    bodyOverlayFx: { type: 'none', energyType: 'match_glow', layerPass: 'front', intensity: 0.4 }
  },
  {
    id: 'mob_mech',
    mobKey: 'mech',
    name: 'Mech (Brass Automaton)',
    mobCategory: 'BASE_MOB',
    entityClass: 'MOB',
    archetype: 'humanoid_heavy',
    stanceId: 'titan_brace',
    paletteId: 'abyssal_brass',
    paletteOverrides: { primary: '#b45309', secondary: '#1c1917', trim: '#fcd34d', glow: '#38bdf8' },
    scale: 1.05,
    proportions: { height: 1.06, shoulders: 1.24, waist: 1.10, chestDepth: 1.26, armBulk: 1.24, legBulk: 1.18, headScale: 0.96, limbLen: 0.98, hunch: 0.02 },
    parts: {
      head: 'dread_tvisor_helm',
      hair: 'none',
      headgear: 'none',
      collar: 'armored_gorget',
      torso: 'dread_mech_hull',
      shoulders: 'dread_bolted_pauldrons',
      waist: 'armored_hip_faulds',
      legs: 'dread_hydraulic_legs',
      arms: 'dread_plasma_cannon_arm',
      backProp: 'none',
      weaponR: 'none',
      weaponL: 'iron_hook_buckler',
      aura: 'harmonic_runes',
      companions: 'none'
    },
    bodyOverlayFx: { type: 'lightning_sheath', energyType: 'phantom_lightning', layerPass: 'front', intensity: 0.65 }
  },
  {
    id: 'mob_ghost',
    mobKey: 'ghost',
    name: 'Ghost (Phantom Shade)',
    mobCategory: 'BASE_MOB',
    entityClass: 'MOB',
    archetype: 'floating_orb',
    stanceId: 'hover_levitate',
    paletteId: 'chrono_indigo',
    paletteOverrides: { primary: '#6366f1', secondary: '#1e1b4b', trim: '#c7d2fe', glow: '#a5b4fc' },
    scale: 0.94,
    proportions: { height: 0.96, shoulders: 0.90, waist: 0.78, chestDepth: 0.88, armBulk: 0.84, legBulk: 0.80, headScale: 1.05, limbLen: 1.0, hunch: 0.04 },
    parts: {
      head: 'star_slit_cowl',
      hair: 'none',
      headgear: 'sage_pointed_hood',
      collar: 'none',
      torso: 'celestial_orb_core',
      shoulders: 'pip_orb_shoulder_wisps',
      waist: 'none',
      legs: 'celestial_orb_wisp',
      arms: 'pop_bat_wing_arms',
      backProp: 'starweaver_cosmic_cloak',
      weaponR: 'none',
      weaponL: 'none',
      aura: 'frost_crystals',
      companions: 'none'
    },
    bodyOverlayFx: { type: 'astral_starlight', energyType: 'void_violet', layerPass: 'front', intensity: 0.75 }
  },
  {
    id: 'mob_pig',
    mobKey: 'pig',
    name: 'Pig (Dungeon Boar)',
    mobCategory: 'BASE_MOB',
    entityClass: 'MOB',
    archetype: 'humanoid_heavy',
    stanceId: 'feral_crouch',
    paletteId: 'pork_king',
    paletteOverrides: { primary: '#f472b6', secondary: '#78350f', trim: '#fbcfe8', glow: '#fbbf24' },
    scale: 0.94,
    proportions: { height: 0.88, shoulders: 1.14, waist: 1.26, chestDepth: 1.28, armBulk: 1.08, legBulk: 1.04, headScale: 1.16, limbLen: 0.86, hunch: 0.14 },
    parts: {
      head: 'canon_porkking_head',
      hair: 'none',
      headgear: 'none',
      collar: 'none',
      torso: 'bear_x_harness',
      shoulders: 'bear_studded_pads',
      waist: 'bear_honey_belt',
      legs: 'brine_sea_boots',
      arms: 'bear_grizzly_paws',
      backProp: 'none',
      weaponR: 'wobble_barrel_mallet',
      weaponL: 'none',
      aura: 'none',
      companions: 'none'
    },
    bodyOverlayFx: { type: 'none', energyType: 'match_glow', layerPass: 'front', intensity: 0.4 }
  },
  {
    id: 'mob_pig_elite',
    mobKey: 'pig_elite',
    name: 'Pig Elite (Gilded Boar Champion)',
    mobCategory: 'BASE_MOB',
    entityClass: 'MOB',
    archetype: 'humanoid_heavy',
    stanceId: 'titan_brace',
    paletteId: 'pork_king',
    paletteOverrides: { primary: '#e11d48', secondary: '#450a0a', trim: '#fde047', glow: '#fbbf24' },
    scale: 1.08,
    proportions: { height: 1.02, shoulders: 1.24, waist: 1.28, chestDepth: 1.32, armBulk: 1.22, legBulk: 1.16, headScale: 1.14, limbLen: 0.90, hunch: 0.08 },
    parts: {
      head: 'canon_porkking_head',
      hair: 'none',
      headgear: 'banan_5pt_crown',
      collar: 'wobble_ermine_collar',
      torso: 'bear_red_chest_armor',
      shoulders: 'heavy_spiked_pauldrons',
      waist: 'armored_hip_faulds',
      legs: 'bear_dragon_greaves',
      arms: 'bear_grizzly_paws',
      backProp: 'brine_admiral_cape_coat',
      weaponR: 'serrated_saw_cleaver',
      weaponL: 'iron_hook_buckler',
      aura: 'floating_embers',
      companions: 'none'
    },
    bodyOverlayFx: { type: 'bloodlust_aura', energyType: 'solar_flame', layerPass: 'front', intensity: 0.7 }
  },
  {
    id: 'mob_mr_saturn',
    mobKey: 'mr_saturn',
    name: 'Mr. Saturn (Bouncing Oddity)',
    mobCategory: 'BASE_MOB',
    entityClass: 'MOB',
    archetype: 'floating_orb',
    stanceId: 'hover_levitate',
    paletteId: 'banana_sovereign',
    paletteOverrides: { primary: '#fde68a', secondary: '#dc2626', trim: '#ffffff', glow: '#facc15' },
    scale: 0.86,
    proportions: { height: 0.84, shoulders: 0.96, waist: 1.18, chestDepth: 1.18, armBulk: 0.82, legBulk: 0.90, headScale: 1.22, limbLen: 0.84, hunch: 0.0 },
    parts: {
      head: 'pip_radiant_orb_face',
      hair: 'none',
      headgear: 'maestro_crest',
      collar: 'none',
      torso: 'celestial_orb_core',
      shoulders: 'none',
      waist: 'none',
      legs: 'wobble_penguin_legs',
      arms: 'pip_angel_wing_arms',
      backProp: 'honey_pot_backpack',
      weaponR: 'none',
      weaponL: 'none',
      aura: 'harmonic_runes',
      companions: 'none'
    },
    bodyOverlayFx: { type: 'golden_notes', energyType: 'harmonic_gold', layerPass: 'front', intensity: 0.65 }
  },
  {
    id: 'mob_gold_mob',
    mobKey: 'gold_mob',
    name: 'Gold Mob (Treasure Idol)',
    mobCategory: 'BASE_MOB',
    entityClass: 'MOB',
    archetype: 'agile_mob',
    stanceId: 'duelist_poise',
    paletteId: 'sun_celestial',
    paletteOverrides: { primary: '#facc15', secondary: '#854d0e', trim: '#fef9c3', glow: '#fde047' },
    scale: 0.94,
    proportions: { height: 0.92, shoulders: 0.98, waist: 1.06, chestDepth: 1.04, armBulk: 0.92, legBulk: 0.94, headScale: 1.08, limbLen: 0.92, hunch: 0.10 },
    parts: {
      head: 'pip_radiant_orb_face',
      hair: 'none',
      headgear: 'vespa_royal_crown',
      collar: 'conductor_jojo_collar',
      torso: 'conductor_tuxedo',
      shoulders: 'brine_gold_epaulettes',
      waist: 'conductor_gold_cummerbund',
      legs: 'sora_red_shorts_shoes',
      arms: 'conductor_gold_cuff_gloves',
      backProp: 'honey_pot_backpack',
      weaponR: 'banan_crescent_sceptre',
      weaponL: 'lina_solar_orb',
      aura: 'floating_embers',
      companions: 'none'
    },
    bodyOverlayFx: { type: 'golden_notes', energyType: 'harmonic_gold', layerPass: 'front', intensity: 0.9 }
  },

  // ── SPECIAL GROUND INSECT MOB ─────────────────────────────────────────────
  {
    id: 'mob_scarab',
    mobKey: 'scarab',
    name: 'Chitin Scarab (Gilded Hexapod)',
    mobCategory: 'INSECT_MOB',
    entityClass: 'MOB',
    archetype: 'ground_insect',
    stanceId: 'beetle_march',
    paletteId: 'gilded_scarab',
    paletteOverrides: { primary: '#ca8a04', secondary: '#14532d', trim: '#fef08a', glow: '#22c55e' },
    scale: 0.95,
    proportions: { height: 0.90, shoulders: 1.12, waist: 1.18, chestDepth: 1.24, armBulk: 1.08, legBulk: 1.06, headScale: 1.04, limbLen: 1.00, hunch: 0.06 },
    parts: {
      head: 'scarab_stag_head',
      hair: 'none',
      headgear: 'none',
      collar: 'none',
      torso: 'scarab_elytra_carapace',
      shoulders: 'none',
      waist: 'none',
      legs: 'beetle_six_hexapod_legs',
      arms: 'scarab_crusher_forelegs',
      backProp: 'scarab_gilded_shell_crest',
      weaponR: 'none',
      weaponL: 'none',
      aura: 'hive_sparks',
      companions: 'none'
    },
    bodyOverlayFx: { type: 'ember_sparks', energyType: 'harmonic_gold', layerPass: 'front', intensity: 0.65 }
  },

  // ── 5 BOSS MINION ADDS ────────────────────────────────────────────────────
  {
    id: 'mob_bee',
    mobKey: 'bee',
    name: 'Hive Bee (Vespa Drone Add)',
    mobCategory: 'BOSS_ADD',
    entityClass: 'MOB',
    archetype: 'flying_insect',
    stanceId: 'hover_levitate',
    paletteId: 'vespa_amber',
    paletteOverrides: { primary: '#eab308', secondary: '#1c1917', trim: '#fef08a', glow: '#facc15' },
    scale: 0.85,
    proportions: { height: 0.88, shoulders: 0.94, waist: 0.84, chestDepth: 0.96, armBulk: 0.86, legBulk: 0.86, headScale: 1.06, limbLen: 0.96, hunch: 0.08 },
    parts: {
      head: 'hornet_compound_head',
      hair: 'none',
      headgear: 'none',
      collar: 'none',
      torso: 'hornet_banded_thorax',
      shoulders: 'none',
      waist: 'none',
      legs: 'insect_six_tucked_legs',
      arms: 'insect_raptorial_claws',
      backProp: 'vespa_quad_wings',
      weaponR: 'vespa_stinger_lance',
      weaponL: 'none',
      aura: 'hive_sparks',
      companions: 'none'
    },
    bodyOverlayFx: { type: 'venom_haze', energyType: 'venom_amber', layerPass: 'front', intensity: 0.65 }
  },
  {
    id: 'mob_wisp',
    mobKey: 'wisp',
    name: 'Cryo Wisp (Elemental Add)',
    mobCategory: 'BOSS_ADD',
    entityClass: 'MOB',
    archetype: 'floating_orb',
    stanceId: 'hover_levitate',
    paletteId: 'glacial_empress',
    paletteOverrides: { primary: '#38bdf8', secondary: '#0c4a6e', trim: '#e0f2fe', glow: '#7dd3fc' },
    scale: 0.82,
    proportions: { height: 0.85, shoulders: 0.86, waist: 0.80, chestDepth: 0.88, armBulk: 0.80, legBulk: 0.80, headScale: 1.12, limbLen: 0.90, hunch: 0.0 },
    parts: {
      head: 'pip_radiant_orb_face',
      hair: 'none',
      headgear: 'pip_3pt_halo_crown',
      collar: 'none',
      torso: 'celestial_orb_core',
      shoulders: 'pip_orb_shoulder_wisps',
      waist: 'none',
      legs: 'celestial_orb_wisp',
      arms: 'pip_angel_wing_arms',
      backProp: 'none',
      weaponR: 'none',
      weaponL: 'frost_floating_diamond',
      aura: 'frost_crystals',
      companions: 'none'
    },
    bodyOverlayFx: { type: 'rime_frost', energyType: 'cryo_frost', layerPass: 'front', intensity: 0.85 }
  },
  {
    id: 'mob_snake',
    mobKey: 'snake',
    name: 'Venom Serpent (Fang Add)',
    mobCategory: 'BOSS_ADD',
    entityClass: 'MOB',
    archetype: 'agile_mob',
    stanceId: 'feral_crouch',
    paletteId: 'briar_bark',
    paletteOverrides: { primary: '#15803d', secondary: '#14532d', trim: '#86efac', glow: '#4ade80' },
    scale: 0.90,
    proportions: { height: 0.90, shoulders: 0.88, waist: 0.76, chestDepth: 0.92, armBulk: 0.82, legBulk: 0.96, headScale: 1.12, limbLen: 1.08, hunch: 0.24 },
    parts: {
      head: 'quad_drake_skull',
      hair: 'none',
      headgear: 'none',
      collar: 'none',
      torso: 'shark_scarred_torso',
      shoulders: 'none',
      waist: 'none',
      legs: 'leviathan_shark_tail',
      arms: 'thorn_clawed_branches',
      backProp: 'quad_spiked_tail',
      weaponR: 'none',
      weaponL: 'none',
      aura: 'hive_sparks',
      companions: 'none'
    },
    bodyOverlayFx: { type: 'venom_haze', energyType: 'venom_amber', layerPass: 'front', intensity: 0.8 }
  },
  {
    id: 'mob_nutcracker',
    mobKey: 'nutcracker',
    name: 'Nutcracker (Toy Guard Add)',
    mobCategory: 'BOSS_ADD',
    entityClass: 'MOB',
    archetype: 'humanoid_regal',
    stanceId: 'duelist_poise',
    paletteId: 'plum_gothic',
    paletteOverrides: { primary: '#dc2626', secondary: '#1e1b4b', trim: '#fde047', glow: '#f472b6' },
    scale: 0.94,
    proportions: { height: 0.96, shoulders: 1.04, waist: 0.90, chestDepth: 0.98, armBulk: 0.94, legBulk: 0.94, headScale: 1.04, limbLen: 0.98, hunch: 0.0 },
    parts: {
      head: 'corsair_mustache',
      hair: 'none',
      headgear: 'maestro_crest',
      collar: 'conductor_jojo_collar',
      torso: 'conductor_tuxedo',
      shoulders: 'brine_gold_epaulettes',
      waist: 'conductor_gold_cummerbund',
      legs: 'conductor_tailored_slacks',
      arms: 'conductor_gold_cuff_gloves',
      backProp: 'none',
      weaponR: 'duelist_basket_rapier',
      weaponL: 'none',
      aura: 'none',
      companions: 'none'
    },
    bodyOverlayFx: { type: 'golden_notes', energyType: 'harmonic_gold', layerPass: 'front', intensity: 0.55 }
  },
  {
    id: 'mob_mirror',
    mobKey: 'mirror',
    name: 'Mirror Shade (Prism Add)',
    mobCategory: 'BOSS_ADD',
    entityClass: 'MOB',
    archetype: 'floating_orb',
    stanceId: 'hover_levitate',
    paletteId: 'astral_weave',
    paletteOverrides: { primary: '#e0f2fe', secondary: '#1e3a8a', trim: '#ffffff', glow: '#67e8f9' },
    scale: 0.92,
    proportions: { height: 0.94, shoulders: 0.92, waist: 0.82, chestDepth: 0.88, armBulk: 0.84, legBulk: 0.84, headScale: 1.02, limbLen: 0.98, hunch: 0.0 },
    parts: {
      head: 'phantom_half_mask',
      hair: 'frost_flowing_waves',
      headgear: 'frost_crystal_diadem',
      collar: 'bare_choker',
      torso: 'frost_empress_robe',
      shoulders: 'frost_ice_crystal_mantle',
      waist: 'frost_cryo_sash',
      legs: 'frost_split_gown',
      arms: 'frost_cryo_sleeves',
      backProp: 'floating_orchestra_halo',
      weaponR: 'none',
      weaponL: 'frost_floating_diamond',
      aura: 'frost_crystals',
      companions: 'none'
    },
    bodyOverlayFx: { type: 'rime_frost', energyType: 'astral_lunar', layerPass: 'front', intensity: 0.8 }
  }
];

// ============================================================================
// 3. DIABLO 2 COLOR PROFILES & DENSE-ASCII RECOLORING (ALL 233 ITEMS)
// ============================================================================

export const ELEMENT_PALETTES = {
  fire: {
    baseHex: '#f97316', shadowHex: '#7c2d12', hiHex: '#fef08a',
    glowHex: '#fb923c', trimHex: '#fde047', label: 'FIRE'
  },
  ice: {
    baseHex: '#38bdf8', shadowHex: '#0c4a6e', hiHex: '#e0f2fe',
    glowHex: '#7dd3fc', trimHex: '#bae6fd', label: 'ICE'
  },
  lightning: {
    baseHex: '#eab308', shadowHex: '#422006', hiHex: '#fef9c3',
    glowHex: '#fde047', trimHex: '#93c5fd', label: 'LIGHTNING'
  },
  void: {
    baseHex: '#a855f7', shadowHex: '#3b0764', hiHex: '#f3e8ff',
    glowHex: '#c084fc', trimHex: '#e879f9', label: 'VOID'
  },
  poison: {
    baseHex: '#22c55e', shadowHex: '#14532d', hiHex: '#dcfce7',
    glowHex: '#4ade80', trimHex: '#a3e635', label: 'POISON'
  },
  physical: {
    baseHex: '#cbd5e1', shadowHex: '#334155', hiHex: '#ffffff',
    glowHex: '#f8fafc', trimHex: '#eab308', label: 'PHYSICAL'
  }
};

export const RARITY_PALETTES = {
  Mythic: {
    accentHex: '#ff6b2b', borderHex: '#f97316', glowHex: '#fbbf24',
    titleHex: '#ff944d', badgeBg: 'rgba(249,115,22,0.22)'
  },
  Set: {
    accentHex: '#22c55e', borderHex: '#16a34a', glowHex: '#86efac',
    titleHex: '#4ade80', badgeBg: 'rgba(34,197,94,0.20)'
  },
  Unique: {
    accentHex: '#d97706', borderHex: '#b45309', glowHex: '#fcd34d',
    titleHex: '#fbbf24', badgeBg: 'rgba(217,119,6,0.22)'
  },
  Rare: {
    accentHex: '#facc15', borderHex: '#eab308', glowHex: '#fef08a',
    titleHex: '#fde047', badgeBg: 'rgba(250,204,21,0.18)'
  },
  Magic: {
    accentHex: '#3b82f6', borderHex: '#2563eb', glowHex: '#93c5fd',
    titleHex: '#60a5fa', badgeBg: 'rgba(59,130,246,0.20)'
  }
};

export function getItemColorProfile(item) {
  const elem = ELEMENT_PALETTES[item?.element] || ELEMENT_PALETTES.physical;
  const rar = RARITY_PALETTES[item?.rarity] || RARITY_PALETTES.Unique;
  const isElem = Boolean(item?.element && item.element !== 'physical');
  const primary = isElem
    ? elem.baseHex
    : (item?.rarity === 'Mythic' ? '#f97316'
      : (item?.rarity === 'Set' ? '#22c55e'
      : (item?.rarity === 'Magic' ? '#60a5fa'
      : (item?.rarity === 'Rare' ? '#facc15' : '#eab308'))));
  const shadow = isElem
    ? elem.shadowHex
    : (item?.rarity === 'Mythic' ? '#7c2d12'
      : (item?.rarity === 'Set' ? '#14532d'
      : (item?.rarity === 'Magic' ? '#1e3a8a' : '#713f12')));
  const hi = isElem ? elem.hiHex : rar.glowHex;
  return {
    primary,
    shadow,
    hi,
    glow: rar.accentHex,
    elemGlow: elem.glowHex,
    rarityAccent: rar.accentHex,
    titleHex: rar.titleHex,
    element: item?.element || 'physical',
    rarity: item?.rarity || 'Unique'
  };
}

function hexToRgb(hex) {
  const clean = String(hex || '#ffffff').replace('#', '');
  const n = parseInt(clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHex(r, g, b) {
  const toH = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
  return `#${toH(r)}${toH(g)}${toH(b)}`;
}

function lerpHex(hexA, hexB, t) {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  const k = Math.max(0, Math.min(1, t));
  return rgbToHex(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k);
}

/**
 * Remaps the luminance & saturation of a pre-baked dense-ASCII packed grid
 * (`{ cols, rows, cells: [row, col, glyph, hexColor] }` or `string[][]` rows)
 * into any item's exact rarity + elemental palette in < 0.2ms (zero GC pressure).
 */
export function recolorAsciiPacked(packed, profile) {
  if (!packed || !profile) return packed;
  const mapColor = (hex) => {
    if (!hex || typeof hex !== 'string' || hex[0] !== '#') return hex;
    const [r, g, b] = hexToRgb(hex);
    const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    const maxC = Math.max(r, g, b);
    const minC = Math.min(r, g, b);
    const sat = maxC > 0 ? (maxC - minC) / maxC : 0;
    // Preserve warm metallic/wood handles (low saturation or warm brownish-gold tint) partially,
    // while driving bright blade/gem/energy pixels into the item's signature palette
    if (sat > 0.35 && lum > 0.45) {
      return lerpHex(profile.primary, profile.hi, Math.min(1, (lum - 0.35) * 1.45));
    }
    if (lum < 0.36) {
      return lerpHex(profile.shadow, profile.primary, lum / 0.36);
    }
    if (lum < 0.72) {
      return lerpHex(profile.primary, profile.hi, (lum - 0.36) / 0.36 * 0.7);
    }
    return lerpHex(profile.hi, '#ffffff', (lum - 0.72) / 0.28 * 0.65);
  };

  // Support both compact packed format { cols, rows, cells: [[r,c,ch,hex],...] } and row-run format
  if (Array.isArray(packed.cells)) {
    return {
      ...packed,
      cells: packed.cells.map((cell) => {
        if (Array.isArray(cell)) {
          return [cell[0], cell[1], cell[2], mapColor(cell[3])];
        }
        return { ...cell, c: mapColor(cell.c || cell.color) };
      })
    };
  }
  if (Array.isArray(packed.rows) && typeof packed.rows[0] === 'string') {
    // Packed string-run format used by rasterizeRigToAscii128: { cols, rows, glyphs: string[], colors: string[][] }
    return packed;
  }
  // rasterizeRigToAscii128 canonical packed format: { cols, rows, g: string, p: string[] (palette), ci: number[], occupied }
  if (Array.isArray(packed.p)) {
    return {
      ...packed,
      p: packed.p.map((hex) => mapColor(hex))
    };
  }
  if (Array.isArray(packed.g) && Array.isArray(packed.c)) {
    return {
      ...packed,
      c: packed.c.map((hex) => mapColor(hex))
    };
  }
  if (Array.isArray(packed.palette) && Array.isArray(packed.rows)) {
    return {
      ...packed,
      palette: packed.palette.map((hex) => mapColor(hex))
    };
  }
  return packed;
}

/**
 * Maps any of the 233 Diablo 2 items to a matching Forge Hero slot override so
 * clicking "[Equip on Character]" in the Forge immediately puts the weapon/shield
 * in the Hero's hands with matching elemental tint!
 */
export function getForgeWeaponMappingForItem(item) {
  const prof = getItemColorProfile(item);
  const type = item?.type || 'Sword';
  const map = {
    Sword:    { slot: 'weaponR', partId: item?.rarity === 'Mythic' ? 'claymore_sunburst' : (item?.element === 'void' ? 'obsidian_flamberge' : 'lina_royal_solar_blade') },
    Dagger:   { slot: 'weaponR', partId: 'crimson_scimitar', offhand: { slot: 'weaponL', partId: 'parrying_main_gauche' } },
    Wand:     { slot: 'weaponR', partId: item?.element === 'void' ? 'sugar_star_wand' : 'librarian_quill_wand' },
    Crossbow: { slot: 'weaponL', partId: 'ronin_yumi_bow', mainhand: { slot: 'weaponR', partId: 'duelist_basket_rapier' } },
    Javelin:  { slot: 'weaponR', partId: 'vespa_stinger_lance' },
    Staff:    { slot: 'weaponR', partId: item?.element === 'ice' ? 'glacial_spire_staff' : 'chrono_pocket_staff' },
    Spear:    { slot: 'weaponR', partId: 'jade_dragon_odachi' },
    Shield:   { slot: 'weaponL', partId: item?.rarity === 'Mythic' ? 'thorned_tower_shield' : 'iron_hook_buckler' },
    Charm:    { slot: 'weaponL', partId: item?.element === 'ice' ? 'frost_floating_diamond' : 'lina_solar_orb' }
  };
  const chosen = map[type] || map.Sword;
  return {
    ...chosen,
    tintHex: prof.primary,
    accentHex: prof.hi,
    glowHex: prof.glow
  };
}

/**
 * Resolves the canonical special-spell dense-ASCII sprite key for any of the 233 D2 items.
 */
export function getSpellSpriteKeyForItem(item) {
  const key = String(item?.specialSpell?.key || '').toLowerCase();
  const pat = String(item?.specialSpell?.pattern || '').toLowerCase();
  const name = String(item?.name || '').toLowerCase();
  if (item?.element === 'poison' || key.includes('venom') || key.includes('viper') || key.includes('swarm') || key.includes('toxin')) return 'spell_venom_cloud';
  if (key.includes('meteor') || key.includes('cannon') || name.includes('furnace')) return 'spell_meteor';
  if (key.includes('wolf') || pat.includes('wolves') || name.includes('moonfang')) return 'spell_wolf_spirit';
  if (key.includes('shield') || key.includes('aegis') || key.includes('unstoppable') || pat.includes('prison') || pat.includes('counter')) return 'spell_aegis_nova';
  if (key.includes('holy') || pat.includes('ring') || pat.includes('aoe') || pat.includes('burst')) return 'spell_nova_ring';
  if (pat.includes('pierc')) return 'spell_piercing_lance';
  if (pat.includes('boomerang')) return 'spell_boomerang_glaive';
  if (pat.includes('spiral') || pat.includes('roamer')) return 'spell_spiral_vortex';
  if (pat.includes('rain')) return 'spell_rain_barrage';
  if (pat.includes('fan') || pat.includes('sine') || pat.includes('arc')) return 'spell_fan_volley';
  if (pat.includes('zigzag') || pat.includes('bounce') || item?.element === 'lightning') return 'spell_chain_lightning';
  if (item?.element === 'fire') return 'spell_meteor';
  if (item?.element === 'ice') return 'spell_piercing_lance';
  if (item?.element === 'void') return 'spell_spiral_vortex';
  return 'spell_homing_orb';
}

// ============================================================================
// 4. 3D SCULPTED BUILDERS FOR ALL 9 D2 ITEM TYPES + PROJECTILES + SPELLS
// ============================================================================

const ITEM_MAT = {
  blade:   { baseHex: '#38bdf8', shadowHex: '#0c4a6e', hiHex: '#e0f2fe', bank: 'metal' },
  energy:  { baseHex: '#f97316', shadowHex: '#7c2d12', hiHex: '#fef08a', bank: 'glow', emissive: true },
  gold:    { baseHex: '#eab308', shadowHex: '#713f12', hiHex: '#fef08a', bank: 'gold' },
  steel:   { baseHex: '#94a3b8', shadowHex: '#1e293b', hiHex: '#f8fafc', bank: 'metal' },
  wood:    { baseHex: '#7c4a24', shadowHex: '#3b1e0a', hiHex: '#c4864f', bank: 'armor' },
  leather: { baseHex: '#5c3a21', shadowHex: '#27150a', hiHex: '#9a6840', bank: 'cloth' },
  gem:     { baseHex: '#e879f9', shadowHex: '#581c87', hiHex: '#ffffff', bank: 'glow', emissive: true }
};

function makeMatFromProfile(profile) {
  if (!profile) return ITEM_MAT;
  return {
    ...ITEM_MAT,
    blade:  { baseHex: profile.primary, shadowHex: profile.shadow, hiHex: profile.hi, bank: 'metal' },
    energy: { baseHex: profile.primary, shadowHex: profile.shadow, hiHex: profile.hi, bank: 'glow', emissive: true },
    gem:    { baseHex: profile.glow, shadowHex: profile.shadow, hiHex: '#ffffff', bank: 'glow', emissive: true }
  };
}

/**
 * Builds a rich multi-part sculpted Three.js Group for any of the 9 D2 Item Types.
 * Used both in the Forge 3D Viewport AND in the offline rasterizeRigToAscii128 baker!
 */
export function buildItem3DGroup(itemType, profile = null, item = null) {
  const M = makeMatFromProfile(profile);
  const g = new THREE.Group();
  g.name = `D2_ITEM_${itemType}`;

  switch (itemType) {
    case 'Sword': {
      // Sculpted runed greatsword: fuller blade, beveled tip, winged crossguard, leather grip, gem pommel
      const bladePts = [[0, 0.92], [0.11, 0.68], [0.13, -0.34], [-0.13, -0.34], [-0.11, 0.68]];
      const blade = makePartMesh(createExtrudedGeo(bladePts, 0.045, 0.015), M.blade, 'SWORD_BLADE');
      g.add(blade);
      const fuller = makePartMesh(new THREE.BoxGeometry(0.04, 0.96, 0.075), M.energy, 'SWORD_FULLER');
      fuller.position.set(0, 0.22, 0);
      g.add(fuller);
      // Winged crossguard
      const guardCore = makePartMesh(new THREE.BoxGeometry(0.54, 0.09, 0.11), M.gold, 'SWORD_GUARD');
      guardCore.position.set(0, -0.36, 0);
      g.add(guardCore);
      for (const sx of [-1, 1]) {
        const wing = makePartMesh(new THREE.ConeGeometry(0.075, 0.28, 4), M.gold, `SWORD_WING_${sx}`);
        wing.position.set(sx * 0.32, -0.28, 0);
        wing.rotation.z = sx * -0.95;
        g.add(wing);
      }
      const gem = makePartMesh(new THREE.OctahedronGeometry(0.085, 0), M.gem, 'SWORD_GUARD_GEM');
      gem.position.set(0, -0.36, 0.06);
      g.add(gem);
      const grip = makePartMesh(new THREE.CylinderGeometry(0.042, 0.048, 0.34, 8), M.leather, 'SWORD_GRIP');
      grip.position.set(0, -0.58, 0);
      g.add(grip);
      const pommel = makePartMesh(new THREE.OctahedronGeometry(0.095, 1), M.gold, 'SWORD_POMMEL');
      pommel.position.set(0, -0.78, 0);
      g.add(pommel);
      break;
    }

    case 'Dagger': {
      // Wicked curved kris/assassin dirk with glowing serrated spine & knuckle-bow guard
      const daggerPts = [[0.08, 0.78], [0.16, 0.42], [0.14, 0.08], [0.10, -0.18], [-0.11, -0.18], [-0.07, 0.14], [-0.01, 0.48]];
      const blade = makePartMesh(createExtrudedGeo(daggerPts, 0.04, 0.012), M.blade, 'DAGGER_BLADE');
      g.add(blade);
      const vein = makePartMesh(new THREE.BoxGeometry(0.045, 0.70, 0.065), M.energy, 'DAGGER_VEIN');
      vein.position.set(0.04, 0.25, 0);
      vein.rotation.z = -0.1;
      g.add(vein);
      const guard = makePartMesh(new THREE.TorusGeometry(0.18, 0.036, 6, 12, Math.PI), M.gold, 'DAGGER_GUARD');
      guard.position.set(0, -0.18, 0);
      guard.rotation.z = Math.PI;
      g.add(guard);
      const grip = makePartMesh(new THREE.CylinderGeometry(0.045, 0.052, 0.36, 8), M.leather, 'DAGGER_GRIP');
      grip.position.set(0, -0.42, 0);
      g.add(grip);
      const pommel = makePartMesh(new THREE.OctahedronGeometry(0.09, 0), M.gem, 'DAGGER_POMMEL');
      pommel.position.set(0, -0.64, 0);
      g.add(pommel);
      break;
    }

    case 'Wand': {
      // Arcane runed wand with floating crystal orb caged in golden spiral prongs
      const shaft = makePartMesh(createUpwardLatheGeo([[0, 0.055], [0.4, 0.042], [1, 0.030]], 1.05, 8), M.wood, 'WAND_SHAFT');
      shaft.position.set(0, -0.68, 0);
      g.add(shaft);
      for (let i = 0; i < 3; i++) {
        const ring = makePartMesh(new THREE.TorusGeometry(0.068, 0.018, 6, 10), M.gold, `WAND_RING_${i}`);
        ring.rotation.x = Math.PI * 0.5;
        ring.position.set(0, -0.45 + i * 0.34, 0);
        g.add(ring);
      }
      const orb = makePartMesh(new THREE.OctahedronGeometry(0.18, 1), M.energy, 'WAND_ORB');
      orb.position.set(0, 0.56, 0);
      g.add(orb);
      const halo = makePartMesh(new THREE.TorusGeometry(0.27, 0.025, 6, 16), M.gold, 'WAND_HALO');
      halo.position.set(0, 0.56, 0);
      halo.rotation.x = 0.45;
      halo.rotation.y = 0.35;
      g.add(halo);
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2;
        const prong = makePartMesh(new THREE.ConeGeometry(0.032, 0.32, 4), M.gold, `WAND_PRONG_${i}`);
        prong.position.set(Math.cos(a) * 0.14, 0.44, Math.sin(a) * 0.14);
        prong.rotation.z = -Math.cos(a) * 0.45;
        prong.rotation.x = Math.sin(a) * 0.45;
        g.add(prong);
      }
      break;
    }

    case 'Crossbow': {
      // Heavy siege arbalest with recurve steel prod, stock, bowstring & loaded glowing quarrel
      const stock = makePartMesh(new THREE.BoxGeometry(0.13, 1.05, 0.14), M.wood, 'XBOW_STOCK');
      stock.position.set(0, -0.05, 0);
      g.add(stock);
      for (const sx of [-1, 1]) {
        const limb = makePartMesh(new THREE.BoxGeometry(0.56, 0.085, 0.075), M.blade, `XBOW_LIMB_${sx}`);
        limb.position.set(sx * 0.30, 0.28, 0.02);
        limb.rotation.z = sx * -0.28;
        g.add(limb);
        const cap = makePartMesh(new THREE.OctahedronGeometry(0.065, 0), M.gold, `XBOW_CAP_${sx}`);
        cap.position.set(sx * 0.56, 0.20, 0.02);
        g.add(cap);
        const str = makePartMesh(new THREE.CylinderGeometry(0.012, 0.012, 0.58, 5), M.steel, `XBOW_STRING_${sx}`);
        str.position.set(sx * 0.28, 0.06, 0.06);
        str.rotation.z = sx * 1.12;
        g.add(str);
      }
      // Loaded glowing bolt
      const boltShaft = makePartMesh(new THREE.CylinderGeometry(0.024, 0.024, 0.72, 6), M.energy, 'XBOW_BOLT');
      boltShaft.position.set(0, 0.32, 0.09);
      g.add(boltShaft);
      const boltHead = makePartMesh(new THREE.ConeGeometry(0.075, 0.22, 4), M.gem, 'XBOW_BOLT_HEAD');
      boltHead.position.set(0, 0.72, 0.09);
      g.add(boltHead);
      const stirrup = makePartMesh(new THREE.TorusGeometry(0.13, 0.022, 6, 12), M.gold, 'XBOW_STIRRUP');
      stirrup.position.set(0, 0.50, 0);
      g.add(stirrup);
      break;
    }

    case 'Javelin': {
      // Aerodynamic winged war-javelin with barbed energy head & counterweight fins
      const shaft = makePartMesh(new THREE.CylinderGeometry(0.032, 0.038, 1.32, 8), M.wood, 'JAV_SHAFT');
      shaft.position.set(0, -0.10, 0);
      g.add(shaft);
      const head = makePartMesh(new THREE.ConeGeometry(0.11, 0.48, 4), M.blade, 'JAV_HEAD');
      head.position.set(0, 0.68, 0);
      g.add(head);
      for (const sx of [-1, 1]) {
        const barb = makePartMesh(new THREE.ConeGeometry(0.055, 0.26, 4), M.energy, `JAV_BARB_${sx}`);
        barb.position.set(sx * 0.11, 0.42, 0);
        barb.rotation.z = sx * 2.55;
        g.add(barb);
        const fin = makePartMesh(new THREE.BoxGeometry(0.16, 0.24, 0.02), M.gold, `JAV_FIN_${sx}`);
        fin.position.set(sx * 0.09, -0.60, 0);
        fin.rotation.z = sx * -0.3;
        g.add(fin);
      }
      const wrap = makePartMesh(new THREE.CylinderGeometry(0.052, 0.052, 0.26, 8), M.gold, 'JAV_GRIP');
      wrap.position.set(0, -0.05, 0);
      g.add(wrap);
      break;
    }

    case 'Staff': {
      // Grand archmage battle-staff with crescent moon finial, floating crystal core & runes
      const pole = makePartMesh(new THREE.CylinderGeometry(0.040, 0.048, 1.36, 8), M.wood, 'STAFF_POLE');
      pole.position.set(0, -0.14, 0);
      g.add(pole);
      const crescent = makePartMesh(new THREE.TorusGeometry(0.26, 0.042, 6, 16, Math.PI * 1.45), M.gold, 'STAFF_CRESCENT');
      crescent.position.set(0, 0.56, 0);
      crescent.rotation.z = -0.7;
      g.add(crescent);
      const crystal = makePartMesh(new THREE.OctahedronGeometry(0.17, 0), M.energy, 'STAFF_CRYSTAL');
      crystal.scale.set(0.85, 1.35, 0.85);
      crystal.position.set(0, 0.58, 0);
      g.add(crystal);
      const collar = makePartMesh(new THREE.TorusGeometry(0.11, 0.028, 6, 12), M.gold, 'STAFF_COLLAR');
      collar.rotation.x = Math.PI * 0.5;
      collar.position.set(0, 0.28, 0);
      g.add(collar);
      const buttCap = makePartMesh(new THREE.ConeGeometry(0.065, 0.22, 6), M.gold, 'STAFF_BUTT');
      buttCap.rotation.z = Math.PI;
      buttCap.position.set(0, -0.84, 0);
      g.add(buttCap);
      break;
    }

    case 'Spear': {
      // Sovereign halberd/partisan spear with wide leaf blade, cross-lugs & armored haft
      const haft = makePartMesh(new THREE.CylinderGeometry(0.038, 0.044, 1.24, 8), M.steel, 'SPEAR_HAFT');
      haft.position.set(0, -0.22, 0);
      g.add(haft);
      const leafPts = [[0, 0.92], [0.15, 0.62], [0.17, 0.42], [0.08, 0.22], [-0.08, 0.22], [-0.17, 0.42], [-0.15, 0.62]];
      const blade = makePartMesh(createExtrudedGeo(leafPts, 0.045, 0.015), M.blade, 'SPEAR_BLADE');
      g.add(blade);
      const ridge = makePartMesh(new THREE.BoxGeometry(0.04, 0.58, 0.08), M.energy, 'SPEAR_RIDGE');
      ridge.position.set(0, 0.52, 0);
      g.add(ridge);
      for (const sx of [-1, 1]) {
        const lug = makePartMesh(new THREE.ConeGeometry(0.065, 0.28, 4), M.gold, `SPEAR_LUG_${sx}`);
        lug.position.set(sx * 0.18, 0.26, 0);
        lug.rotation.z = sx * -1.15;
        g.add(lug);
      }
      const tassel = makePartMesh(new THREE.ConeGeometry(0.11, 0.22, 8), M.gem, 'SPEAR_TASSEL');
      tassel.position.set(0, 0.12, 0);
      g.add(tassel);
      break;
    }

    case 'Shield': {
      // Heater / kite tower shield with sculpted rim, central boss gem & radiant emblem
      const shieldPts = [[0, -0.72], [0.34, -0.44], [0.50, -0.05], [0.50, 0.56], [0, 0.68], [-0.50, 0.56], [-0.50, -0.05], [-0.34, -0.44]];
      const body = makePartMesh(createExtrudedGeo(shieldPts, 0.08, 0.025), M.blade, 'SHIELD_BODY');
      body.position.set(0, 0, -0.04);
      g.add(body);
      const rim = makePartMesh(new THREE.TorusGeometry(0.46, 0.048, 6, 16), M.gold, 'SHIELD_RIM');
      rim.scale.set(1.05, 1.25, 0.6);
      rim.position.set(0, 0.02, 0.04);
      g.add(rim);
      const crossV = makePartMesh(new THREE.BoxGeometry(0.12, 1.04, 0.06), M.gold, 'SHIELD_CROSS_V');
      crossV.position.set(0, 0.02, 0.06);
      g.add(crossV);
      const crossH = makePartMesh(new THREE.BoxGeometry(0.76, 0.12, 0.06), M.gold, 'SHIELD_CROSS_H');
      crossH.position.set(0, 0.16, 0.06);
      g.add(crossH);
      const boss = makePartMesh(new THREE.OctahedronGeometry(0.19, 1), M.energy, 'SHIELD_BOSS');
      boss.position.set(0, 0.16, 0.12);
      g.add(boss);
      break;
    }

    case 'Charm':
    default: {
      // Diablo 2 Grand Relic / Amulet: ornate medallion + orbiting rune ring + levitating prism core
      const outer = makePartMesh(new THREE.TorusGeometry(0.42, 0.055, 8, 20), M.gold, 'CHARM_OUTER');
      g.add(outer);
      const inner = makePartMesh(new THREE.TorusGeometry(0.28, 0.032, 6, 16), M.blade, 'CHARM_INNER');
      inner.rotation.y = 0.4;
      g.add(inner);
      const core = makePartMesh(new THREE.OctahedronGeometry(0.24, 0), M.energy, 'CHARM_CORE');
      core.scale.set(0.95, 1.32, 0.95);
      g.add(core);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const spike = makePartMesh(new THREE.ConeGeometry(0.055, 0.22, 4), M.gold, `CHARM_SPIKE_${i}`);
        spike.position.set(Math.cos(a) * 0.50, Math.sin(a) * 0.50, 0);
        spike.rotation.z = a - Math.PI * 0.5;
        g.add(spike);
      }
      const bail = makePartMesh(new THREE.TorusGeometry(0.12, 0.028, 6, 12), M.gold, 'CHARM_BAIL');
      bail.position.set(0, 0.56, 0);
      g.add(bail);
      break;
    }
  }

  // ── THEMATIC SILHOUETTE ACCENTS BY ITEM NAME, ELEMENT, AFFIXES & SPECIAL SPELL ──
  if (item) {
    const nLow = String(item.name || '').toLowerCase();
    const elem = String(item.element || 'physical').toLowerCase();
    const traits = new Set(item.traits || []);
    const isHighTier = item.rarity === 'Unique' || item.rarity === 'Mythic' || item.rarity === 'Set';

    // 1. Name-driven signature accents (Crown / Hammer / Fang-Thorn / Moon-Sun / Timepiece-Key)
    if (nLow.includes('crown') || nLow.includes('royal') || nLow.includes('gilded') || nLow.includes('baron') || nLow.includes('golden')) {
      const crownRing = makePartMesh(new THREE.TorusGeometry(0.28, 0.032, 6, 16), M.gold, 'THEME_CROWN_RING');
      crownRing.rotation.x = Math.PI * 0.5;
      crownRing.position.set(0, 0.62, 0);
      g.add(crownRing);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const spire = makePartMesh(new THREE.ConeGeometry(0.04, 0.18, 4), M.gold, `THEME_CROWN_SP_${i}`);
        spire.position.set(Math.cos(a) * 0.28, 0.72, Math.sin(a) * 0.28);
        g.add(spire);
      }
    }
    if (nLow.includes('hammer') || nLow.includes('boulder') || nLow.includes('siege') || nLow.includes('colossus') || traits.has('crush')) {
      const headBlk = makePartMesh(new THREE.BoxGeometry(0.54, 0.26, 0.26), M.blade, 'THEME_CRUSH_HEAD');
      headBlk.position.set(0, 0.54, 0);
      g.add(headBlk);
      for (const sx of [-1, 1]) {
        const cap = makePartMesh(new THREE.OctahedronGeometry(0.14, 0), M.gold, `THEME_CRUSH_CAP_${sx}`);
        cap.position.set(sx * 0.30, 0.54, 0);
        g.add(cap);
      }
    }
    if (nLow.includes('fang') || nLow.includes('viper') || nLow.includes('hydra') || nLow.includes('thorn') || nLow.includes('stinger') || traits.has('wounds') || traits.has('thorns')) {
      for (let i = 0; i < 4; i++) {
        const side = i % 2 === 0 ? 1 : -1;
        const barb = makePartMesh(new THREE.ConeGeometry(0.055, 0.24, 4), M.energy, `THEME_BARB_${i}`);
        barb.position.set(side * 0.22, -0.15 + i * 0.26, 0.03);
        barb.rotation.z = side * -1.05;
        g.add(barb);
      }
    }
    if (nLow.includes('moon') || nLow.includes('sun') || nLow.includes('star') || nLow.includes('hourglass') || nLow.includes('timepiece') || nLow.includes('compass')) {
      const celRing = makePartMesh(new THREE.TorusGeometry(0.56, 0.028, 6, 20), M.gold, 'THEME_CELESTIAL_RING');
      celRing.rotation.x = 0.55;
      celRing.rotation.y = 0.35;
      g.add(celRing);
    }

    // 2. Elemental physical motifs
    if (elem === 'fire') {
      for (let i = 0; i < 3; i++) {
        const flame = makePartMesh(new THREE.ConeGeometry(0.075, 0.30, 5), M.energy, `THEME_FLAME_${i}`);
        flame.position.set((i - 1) * 0.20, 0.48 + (i === 1 ? 0.16 : 0), 0.05);
        flame.rotation.z = (i - 1) * -0.25;
        g.add(flame);
      }
    } else if (elem === 'ice') {
      for (const sx of [-1, 1]) {
        const shard = makePartMesh(new THREE.OctahedronGeometry(0.11, 0), M.energy, `THEME_ICE_${sx}`);
        shard.scale.set(0.6, 1.8, 0.6);
        shard.position.set(sx * 0.30, 0.34, 0.04);
        shard.rotation.z = sx * -0.45;
        g.add(shard);
      }
    } else if (elem === 'lightning') {
      for (let i = 0; i < 2; i++) {
        const coil = makePartMesh(new THREE.TorusGeometry(0.32 + i * 0.08, 0.022, 5, 14), M.energy, `THEME_VOLT_${i}`);
        coil.rotation.x = 1.1;
        coil.rotation.z = i === 0 ? 0.5 : -0.5;
        coil.position.set(0, 0.24, 0);
        g.add(coil);
      }
    } else if (elem === 'poison') {
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + 0.4;
        const drop = makePartMesh(new THREE.SphereGeometry(0.085, 7, 6), M.energy, `THEME_VENOM_${i}`);
        drop.position.set(Math.cos(a) * 0.38, Math.sin(a) * 0.34 + 0.12, 0.06);
        g.add(drop);
      }
    } else if (elem === 'void') {
      const eclipse = makePartMesh(new THREE.TorusGeometry(0.48, 0.032, 6, 18), M.gem, 'THEME_VOID_RING');
      eclipse.rotation.x = 1.15;
      eclipse.rotation.y = 0.35;
      g.add(eclipse);
    }

    // 3. Unique/Mythic/Set Signature Spell Orbiting Rune Halo
    if (isHighTier && item.specialSpell) {
      const runeCount = item.rarity === 'Mythic' ? 6 : (item.rarity === 'Set' ? 5 : 4);
      const radius = item.rarity === 'Mythic' ? 0.62 : 0.54;
      for (let i = 0; i < runeCount; i++) {
        const a = (i / runeCount) * Math.PI * 2;
        const orb = makePartMesh(new THREE.OctahedronGeometry(0.062, 0), M.gem, `THEME_SPELL_RUNE_${i}`);
        orb.position.set(Math.cos(a) * radius, Math.sin(a) * radius * 0.82, -0.06);
        g.add(orb);
      }
    }
  }

  return g;
}

/**
 * Builds 3D sculpted weapon projectiles for all 9 D2 item classes.
 * Pointed horizontally along +X for clean side-firing dense-ASCII baking.
 */
export function buildWeaponProjectile3DGroup(itemType, profile = null) {
  const M = makeMatFromProfile(profile);
  const g = new THREE.Group();
  g.name = `D2_PROJ_${itemType}`;

  switch (itemType) {
    case 'Sword': {
      // Crescent energy slash wave
      const arc = makePartMesh(new THREE.TorusGeometry(0.46, 0.085, 6, 16, Math.PI * 0.92), M.energy, 'SLASH_ARC');
      arc.rotation.z = -Math.PI * 0.46;
      g.add(arc);
      const inner = makePartMesh(new THREE.TorusGeometry(0.36, 0.045, 6, 14, Math.PI * 0.8), M.gem, 'SLASH_INNER');
      inner.rotation.z = -Math.PI * 0.4;
      g.add(inner);
      break;
    }
    case 'Dagger': {
      // Twin spinning throwing daggers
      for (const dy of [-0.14, 0.14]) {
        const blade = makePartMesh(new THREE.ConeGeometry(0.09, 0.56, 4), M.blade, `DAG_PROJ_${dy}`);
        blade.rotation.z = -Math.PI * 0.5;
        blade.position.set(0.08, dy, 0);
        g.add(blade);
        const trail = makePartMesh(new THREE.BoxGeometry(0.34, 0.04, 0.04), M.energy, `DAG_TRAIL_${dy}`);
        trail.position.set(-0.28, dy, 0);
        g.add(trail);
      }
      break;
    }
    case 'Wand': {
      // Arcane starbolt with tail comet
      const star = makePartMesh(new THREE.OctahedronGeometry(0.24, 0), M.energy, 'WAND_STAR');
      star.position.set(0.18, 0, 0);
      g.add(star);
      const ring = makePartMesh(new THREE.TorusGeometry(0.30, 0.032, 6, 12), M.gem, 'WAND_RING');
      ring.position.set(0.18, 0, 0);
      ring.rotation.y = 0.7;
      g.add(ring);
      const tail = makePartMesh(new THREE.ConeGeometry(0.14, 0.62, 6), M.blade, 'WAND_TAIL');
      tail.rotation.z = Math.PI * 0.5;
      tail.position.set(-0.24, 0, 0);
      g.add(tail);
      break;
    }
    case 'Crossbow': {
      // Heavy iron-tipped glowing bolt with fletching
      const shaft = makePartMesh(new THREE.CylinderGeometry(0.038, 0.038, 0.84, 6), M.gold, 'BOLT_SHAFT');
      shaft.rotation.z = Math.PI * 0.5;
      g.add(shaft);
      const tip = makePartMesh(new THREE.ConeGeometry(0.12, 0.30, 4), M.energy, 'BOLT_TIP');
      tip.rotation.z = -Math.PI * 0.5;
      tip.position.set(0.46, 0, 0);
      g.add(tip);
      for (const dy of [-0.11, 0.11]) {
        const fletch = makePartMesh(new THREE.BoxGeometry(0.24, 0.09, 0.025), M.gem, `BOLT_FLETCH_${dy}`);
        fletch.position.set(-0.34, dy, 0);
        fletch.rotation.z = dy > 0 ? 0.35 : -0.35;
        g.add(fletch);
      }
      break;
    }
    case 'Javelin': {
      // High-velocity winged energy javelin
      const lance = makePartMesh(new THREE.CylinderGeometry(0.036, 0.042, 0.96, 6), M.blade, 'JAV_PROJ_SHAFT');
      lance.rotation.z = Math.PI * 0.5;
      g.add(lance);
      const head = makePartMesh(new THREE.ConeGeometry(0.14, 0.42, 4), M.energy, 'JAV_PROJ_HEAD');
      head.rotation.z = -Math.PI * 0.5;
      head.position.set(0.50, 0, 0);
      g.add(head);
      const wake = makePartMesh(new THREE.TorusGeometry(0.22, 0.032, 6, 12), M.gem, 'JAV_WAKE');
      wake.rotation.y = Math.PI * 0.5;
      wake.position.set(0.18, 0, 0);
      g.add(wake);
      break;
    }
    case 'Staff': {
      // Orbiting arcane sphere with double rune rings
      const orb = makePartMesh(new THREE.SphereGeometry(0.28, 10, 8), M.energy, 'STAFF_PROJ_ORB');
      g.add(orb);
      const r1 = makePartMesh(new THREE.TorusGeometry(0.42, 0.035, 6, 16), M.gold, 'STAFF_PROJ_R1');
      r1.rotation.x = 0.8;
      g.add(r1);
      const r2 = makePartMesh(new THREE.TorusGeometry(0.38, 0.032, 6, 16), M.gem, 'STAFF_PROJ_R2');
      r2.rotation.y = 0.9;
      g.add(r2);
      break;
    }
    case 'Spear': {
      // Spiraling lance thrust wave
      const cone = makePartMesh(new THREE.ConeGeometry(0.22, 0.88, 6), M.energy, 'SPEAR_THRUST');
      cone.rotation.z = -Math.PI * 0.5;
      cone.position.set(0.12, 0, 0);
      g.add(cone);
      for (const ox of [-0.20, 0.08]) {
        const ring = makePartMesh(new THREE.TorusGeometry(0.24 - ox * 0.2, 0.034, 6, 12), M.gold, `SPEAR_RING_${ox}`);
        ring.rotation.y = Math.PI * 0.5;
        ring.position.set(ox, 0, 0);
        g.add(ring);
      }
      break;
    }
    case 'Shield': {
      // Radiant flying buckler disc with energy shock rim
      const disc = makePartMesh(new THREE.CylinderGeometry(0.36, 0.36, 0.09, 12), M.blade, 'SHIELD_DISC');
      disc.rotation.x = Math.PI * 0.5;
      g.add(disc);
      const rim = makePartMesh(new THREE.TorusGeometry(0.42, 0.055, 6, 16), M.energy, 'SHIELD_SHOCK');
      g.add(rim);
      const boss = makePartMesh(new THREE.OctahedronGeometry(0.16, 0), M.gold, 'SHIELD_PROJ_BOSS');
      boss.position.set(0, 0, 0.07);
      g.add(boss);
      break;
    }
    case 'Charm':
    default: {
      // Mystic rune sigil star projectile
      const core = makePartMesh(new THREE.OctahedronGeometry(0.24, 0), M.gem, 'CHARM_SIGIL_CORE');
      g.add(core);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        const ray = makePartMesh(new THREE.ConeGeometry(0.08, 0.34, 4), M.energy, `CHARM_RAY_${i}`);
        ray.position.set(Math.cos(a) * 0.32, Math.sin(a) * 0.32, 0);
        ray.rotation.z = a - Math.PI * 0.5;
        g.add(ray);
      }
      break;
    }
  }
  return g;
}

/**
 * Builds 3D sculpted models for all 11 canonical Special Spell / Elemental Trait families.
 */
export const SPELL_SPRITE_KEYS = [
  'spell_meteor',
  'spell_nova_ring',
  'spell_piercing_lance',
  'spell_homing_orb',
  'spell_fan_volley',
  'spell_boomerang_glaive',
  'spell_spiral_vortex',
  'spell_chain_lightning',
  'spell_rain_barrage',
  'spell_wolf_spirit',
  'spell_aegis_nova',
  'spell_venom_cloud'
];

export function buildSpecialSpell3DGroup(spellKey, profile = null) {
  const M = makeMatFromProfile(profile);
  const g = new THREE.Group();
  g.name = `D2_${spellKey}`;

  switch (spellKey) {
    case 'spell_meteor': {
      // Blazing comet / cannonball meteor with jagged magma crust & flame tail
      const core = makePartMesh(new THREE.DodecahedronGeometry(0.32, 0), M.energy, 'METEOR_CORE');
      core.position.set(0.14, -0.10, 0);
      g.add(core);
      const tail = makePartMesh(new THREE.ConeGeometry(0.28, 0.78, 7), M.gem, 'METEOR_TAIL');
      tail.position.set(-0.22, 0.22, 0);
      tail.rotation.z = 0.78;
      g.add(tail);
      const ring = makePartMesh(new THREE.TorusGeometry(0.38, 0.042, 6, 14), M.gold, 'METEOR_RING');
      ring.position.set(0.14, -0.10, 0);
      ring.rotation.x = 0.9;
      g.add(ring);
      break;
    }
    case 'spell_nova_ring': {
      // Expanding radial shockwave ring with 8 radiant spikes
      const outer = makePartMesh(new THREE.TorusGeometry(0.48, 0.065, 6, 20), M.energy, 'NOVA_OUTER');
      g.add(outer);
      const inner = makePartMesh(new THREE.TorusGeometry(0.28, 0.040, 6, 16), M.gem, 'NOVA_INNER');
      g.add(inner);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const sp = makePartMesh(new THREE.ConeGeometry(0.065, 0.26, 4), M.gold, `NOVA_SP_${i}`);
        sp.position.set(Math.cos(a) * 0.56, Math.sin(a) * 0.56, 0);
        sp.rotation.z = a - Math.PI * 0.5;
        g.add(sp);
      }
      break;
    }
    case 'spell_piercing_lance': {
      // Piercing rail-beam spearhead with twin shock rings
      const beam = makePartMesh(new THREE.ConeGeometry(0.18, 1.05, 6), M.energy, 'PIERCE_BEAM');
      beam.rotation.z = -Math.PI * 0.5;
      beam.position.set(0.10, 0, 0);
      g.add(beam);
      for (const ox of [-0.30, -0.02, 0.24]) {
        const r = makePartMesh(new THREE.TorusGeometry(0.26 - ox * 0.22, 0.036, 6, 12), M.gem, `PIERCE_R_${ox}`);
        r.rotation.y = Math.PI * 0.5;
        r.position.set(ox, 0, 0);
        g.add(r);
      }
      break;
    }
    case 'spell_homing_orb': {
      // Seeking spirit orb with 3 orbiting sigil shards
      const orb = makePartMesh(new THREE.SphereGeometry(0.26, 10, 8), M.energy, 'HOMING_CORE');
      g.add(orb);
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2;
        const sh = makePartMesh(new THREE.OctahedronGeometry(0.12, 0), M.gem, `HOMING_SH_${i}`);
        sh.position.set(Math.cos(a) * 0.44, Math.sin(a) * 0.44, 0);
        g.add(sh);
      }
      const halo = makePartMesh(new THREE.TorusGeometry(0.42, 0.028, 6, 16), M.gold, 'HOMING_HALO');
      g.add(halo);
      break;
    }
    case 'spell_fan_volley': {
      // Triple fanning energy blades
      for (const ang of [-0.36, 0, 0.36]) {
        const b = makePartMesh(new THREE.ConeGeometry(0.11, 0.64, 4), M.energy, `FAN_BLADE_${ang}`);
        b.rotation.z = -Math.PI * 0.5 + ang;
        b.position.set(0.08, Math.sin(ang) * 0.34, 0);
        g.add(b);
      }
      const hub = makePartMesh(new THREE.OctahedronGeometry(0.16, 0), M.gold, 'FAN_HUB');
      hub.position.set(-0.24, 0, 0);
      g.add(hub);
      break;
    }
    case 'spell_boomerang_glaive': {
      // 3-blade spinning chakram / boomerang glaive
      const hub = makePartMesh(new THREE.TorusGeometry(0.24, 0.055, 6, 16), M.gold, 'GLAIVE_HUB');
      g.add(hub);
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2;
        const blade = makePartMesh(new THREE.ConeGeometry(0.12, 0.44, 4), M.energy, `GLAIVE_B_${i}`);
        blade.position.set(Math.cos(a) * 0.38, Math.sin(a) * 0.38, 0);
        blade.rotation.z = a - Math.PI * 0.32;
        g.add(blade);
      }
      break;
    }
    case 'spell_spiral_vortex': {
      // Void/astral spiral maelstrom
      const core = makePartMesh(new THREE.OctahedronGeometry(0.24, 1), M.gem, 'VORTEX_CORE');
      g.add(core);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        const arm = makePartMesh(new THREE.TorusGeometry(0.36, 0.052, 6, 12, Math.PI * 0.65), M.energy, `VORTEX_ARM_${i}`);
        arm.rotation.z = a;
        g.add(arm);
      }
      break;
    }
    case 'spell_chain_lightning': {
      // Jagged thunderbolt zig-zag arc
      const pts = [[-0.50, -0.06], [-0.20, 0.24], [0.02, -0.18], [0.28, 0.22], [0.54, -0.04]];
      for (let i = 0; i < pts.length - 1; i++) {
        const [x1, y1] = pts[i], [x2, y2] = pts[i + 1];
        const dx = x2 - x1, dy = y2 - y1;
        const len = Math.hypot(dx, dy);
        const seg = makePartMesh(new THREE.BoxGeometry(len + 0.04, 0.11, 0.08), M.energy, `BOLT_SEG_${i}`);
        seg.position.set((x1 + x2) * 0.5, (y1 + y2) * 0.5, 0);
        seg.rotation.z = Math.atan2(dy, dx);
        g.add(seg);
      }
      const spark = makePartMesh(new THREE.OctahedronGeometry(0.17, 0), M.gem, 'BOLT_SPARK');
      spark.position.set(0.54, -0.04, 0);
      g.add(spark);
      break;
    }
    case 'spell_rain_barrage': {
      // Falling cluster of 3 crystalline/fiery rain spears
      for (const [ox, oy] of [[-0.24, 0.16], [0.02, -0.06], [0.26, 0.12]]) {
        const drop = makePartMesh(new THREE.ConeGeometry(0.10, 0.52, 5), M.energy, `RAIN_${ox}`);
        drop.rotation.z = Math.PI + 0.25;
        drop.position.set(ox, oy, 0);
        g.add(drop);
      }
      break;
    }
    case 'spell_wolf_spirit': {
      // Spectral rushing wolf head & mane aura
      const snout = makePartMesh(new THREE.ConeGeometry(0.24, 0.56, 5), M.energy, 'WOLF_SNOUT');
      snout.rotation.z = -Math.PI * 0.5;
      snout.position.set(0.22, 0, 0);
      g.add(snout);
      const skull = makePartMesh(new THREE.DodecahedronGeometry(0.28, 0), M.blade, 'WOLF_SKULL');
      skull.position.set(-0.08, 0.02, 0);
      g.add(skull);
      for (const dy of [-0.14, 0.14]) {
        const ear = makePartMesh(new THREE.ConeGeometry(0.08, 0.28, 4), M.gem, `WOLF_EAR_${dy}`);
        ear.position.set(-0.14, 0.24, dy * 0.4);
        ear.rotation.z = 0.45;
        g.add(ear);
      }
      break;
    }
    case 'spell_venom_cloud': {
      // Bubbling toxic venom miasma cloud with acid fang needles & spore core
      const core = makePartMesh(new THREE.DodecahedronGeometry(0.30, 0), M.energy, 'VENOM_CORE');
      g.add(core);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const bubble = makePartMesh(new THREE.SphereGeometry(0.14, 7, 6), M.gem, `VENOM_BUB_${i}`);
        bubble.position.set(Math.cos(a) * 0.36, Math.sin(a) * 0.30, (i % 2) * 0.08 - 0.04);
        g.add(bubble);
      }
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + 0.4;
        const fang = makePartMesh(new THREE.ConeGeometry(0.06, 0.28, 4), M.gold, `VENOM_FANG_${i}`);
        fang.position.set(Math.cos(a) * 0.50, Math.sin(a) * 0.46, 0);
        fang.rotation.z = a - Math.PI * 0.5;
        g.add(fang);
      }
      break;
    }
    case 'spell_aegis_nova':
    default: {
      // Protective When-Struck 25% Aegis Barrier Dome & Runic Shield
      const hex = makePartMesh(new THREE.TorusGeometry(0.46, 0.072, 6, 6), M.gold, 'AEGIS_HEX');
      g.add(hex);
      const dome = makePartMesh(new THREE.OctahedronGeometry(0.32, 1), M.energy, 'AEGIS_DOME');
      g.add(dome);
      const core = makePartMesh(new THREE.OctahedronGeometry(0.16, 0), M.gem, 'AEGIS_CORE');
      core.position.set(0, 0, 0.26);
      g.add(core);
      break;
    }
  }
  return g;
}
