/**
 * KIZUNA Local-First Save, Bestiary, 233-Item Codex, Secrets, Settings & Gamepad Adapter
 */

import { encodeRleString, decodeRleString } from '../engine/lean_primitives.mjs';
import {
  getHeroDisplayName,
  migrateDefaultHeroName,
  normalizeSisterName,
  DEFAULT_SISTER_NAME,
} from './canonical_names.mjs';

export const SAVE_STORAGE_KEY = 'KIZUNA_PLAYABLE_SAVE_V2';
export const SAVE_SLOTS_KEY = 'KIZUNA_SAVE_SLOTS_V3';
export const SAVE_SLOT_IDS = Object.freeze(['slot_1', 'slot_2', 'slot_3']);
export const SAVE_RECOVERY_KEY = 'KIZUNA_RECOVERY_SNAPSHOT_V2';
export const MAX_EXTRACTION_PER_RUN = 3;
export const MAX_STASH_CAPACITY = 60;
export const MAX_SAVE_REVISION = 10_000_000;

export const VALID_SIGN_IDS = Object.freeze(['ECHO', 'GATE', 'PETAL', 'QUILL', 'RIBBON']);
export const VALID_COLORBLIND_MODES = Object.freeze(['off', 'deuteranopia', 'protanopia', 'tritanopia', 'high_contrast']);
export const VALID_LOOT_FILTER_MODES = Object.freeze(['all', 'rare_plus', 'unique_plus']);
export const VALID_RARITIES = Object.freeze(['Magic', 'Rare', 'Unique', 'Set', 'Mythic']);
export const VALID_ELEMENTS = Object.freeze(['physical', 'fire', 'ice', 'lightning', 'poison', 'void']);

export const PLAYER_CUSTOMIZATION_OPTIONS = Object.freeze({
  heroBase: Object.freeze([
    { id: 'sev', label: 'Male · Happi (Citadel Vanguard)', gender: 'male' },
    { id: 'sevf', label: 'Female · SevF (Sanctum Blade)', gender: 'female' },
  ]),
  hair: Object.freeze([
    { id: 'classic_swept', label: 'Classic Swept' },
    { id: 'crest_tuft', label: 'Crest Tuft' },
    { id: 'long_mantle', label: 'Long Mantle' },
    { id: 'high_ponytail', label: 'High Ponytail' },
    { id: 'short_crop', label: 'Short Crop' },
    { id: 'wolf_mane', label: 'Ash Wolf Mane' },
    { id: 'ronin_topknot', label: 'Ronin Topknot' },
    { id: 'braided_dread', label: 'Iron Braids' },
    { id: 'noble_waves', label: 'Noble Waves' },
    { id: 'monk_shaved', label: 'Ascetic Shaved' },
    { id: 'sanctum_bob', label: 'Sanctum Bob' },
    { id: 'twin_braids', label: 'Citadel Twin Braids' },
    { id: 'hime_cut', label: 'Sovereign Hime Cut' },
    { id: 'valkyrie_plume', label: 'Valkyrie Plume' },
    { id: 'wild_curls', label: 'Wild Tempest Curls' },
  ]),
  hairColor: Object.freeze([
    { id: 'obsidian', label: 'Obsidian Black', hex: '#1f232b' },
    { id: 'ash_silver', label: 'Ash Silver', hex: '#cbd5e1' },
    { id: 'snow_ivory', label: 'Snow Ivory', hex: '#f1f5f9' },
    { id: 'amber_gold', label: 'Amber Gold', hex: '#d99b38' },
    { id: 'copper_flame', label: 'Copper Flame', hex: '#d4602a' },
    { id: 'crimson_ember', label: 'Crimson Ember', hex: '#b0262c' },
    { id: 'chestnut', label: 'Chestnut', hex: '#6c4226' },
    { id: 'emerald_moss', label: 'Emerald Moss', hex: '#2c8660' },
    { id: 'midnight_indigo', label: 'Midnight Indigo', hex: '#3a3694' },
    { id: 'amethyst_void', label: 'Amethyst Void', hex: '#8e48c6' },
  ]),
  eyeColor: Object.freeze([
    { id: 'amber', label: 'Amber Gold', hex: '#f5bc42' },
    { id: 'sapphire', label: 'Citadel Sapphire', hex: '#48b8fa' },
    { id: 'emerald', label: 'Briar Emerald', hex: '#3ad688' },
    { id: 'crimson', label: 'Blood Crimson', hex: '#ee485c' },
    { id: 'violet', label: 'Astral Violet', hex: '#c080fc' },
    { id: 'silver', label: 'Rime Silver', hex: '#dee8f6' },
  ]),
  faceShape: Object.freeze([
    { id: 'chiseled', label: 'Chiseled' },
    { id: 'oval', label: 'Oval' },
    { id: 'angular', label: 'Angular' },
    { id: 'broad', label: 'Broad' },
    { id: 'soft', label: 'Soft' },
  ]),
  eyes: Object.freeze([
    { id: 'sharp', label: 'Sharp Gaze' },
    { id: 'keen', label: 'Keen Almond' },
    { id: 'wide', label: 'Wide Bright' },
    { id: 'hooded', label: 'Hooded Stoic' },
    { id: 'scarred', label: 'Scarred Left' },
  ]),
  lips: Object.freeze([
    { id: 'stern', label: 'Stern' },
    { id: 'neutral', label: 'Balanced' },
    { id: 'full', label: 'Full' },
    { id: 'smirk', label: 'Wry Smirk' },
  ]),
  nose: Object.freeze([
    { id: 'straight', label: 'Straight' },
    { id: 'aquiline', label: 'Aquiline' },
    { id: 'refined', label: 'Refined' },
    { id: 'broad', label: 'Broad' },
  ]),
  bodyType: Object.freeze([
    { id: 'lean', label: 'Lean' },
    { id: 'athletic', label: 'Athletic' },
    { id: 'broad', label: 'Broad' },
    { id: 'lithe', label: 'Lithe' },
    { id: 'sentinel', label: 'Tall Sentinel' },
    { id: 'compact', label: 'Stout Compact' },
  ]),
  skinTone: Object.freeze([
    { id: 'porcelain', label: 'Porcelain', hex: '#f4dfd0' },
    { id: 'warm_ivory', label: 'Warm Ivory', hex: '#e8c4a6' },
    { id: 'golden_sand', label: 'Golden Sand', hex: '#d8ae80' },
    { id: 'olive_tan', label: 'Olive Tan', hex: '#c69872' },
    { id: 'sienna', label: 'Warm Sienna', hex: '#b07a54' },
    { id: 'bronze', label: 'Bronze', hex: '#9e6a46' },
    { id: 'chestnut_brown', label: 'Chestnut', hex: '#805236' },
    { id: 'deep_umber', label: 'Deep Umber', hex: '#623c28' },
    { id: 'obsidian_dusk', label: 'Obsidian Dusk', hex: '#4a3e4e' },
    { id: 'ashen_citadel', label: 'Ashen Pale', hex: '#c4cad6' },
  ]),
  headgear: Object.freeze([
    { id: 'none', label: 'Bare Brow' },
    { id: 'gold_circlet', label: 'Antique Circlet' },
    { id: 'citadel_hood', label: 'Obsidian Hood' },
    { id: 'ribbon_band', label: 'Sahra Ribbon' },
    { id: 'iron_browguard', label: 'Iron Browguard' },
    { id: 'scholar_laurel', label: 'Briar Laurel' },
  ]),
  torso: Object.freeze([
    { id: 'citadel_tunic', label: 'Vanguard Tunic' },
    { id: 'wanderer_coat', label: 'Wanderer Coat' },
    { id: 'citadel_brigandine', label: 'Citadel Brigandine' },
    { id: 'ash_monk_robes', label: 'Ash Monk Robes' },
    { id: 'runic_surcoat', label: 'Runic Surcoat' },
    { id: 'nomad_vest', label: 'Nomad Vest' },
    { id: 'sanctum_mantle', label: 'Sanctum Mantle' },
    { id: 'shadow_garb', label: 'Shadow Garb' },
    { id: 'obsidian_plate', label: 'Obsidian Cuirass' },
    { id: 'gilded_tabard', label: 'Gilded Tabard' },
    { id: 'rime_coat', label: 'Rime Coat' },
  ]),
  backProp: Object.freeze([
    { id: 'none', label: 'No Cloak' },
    { id: 'tattered_traveler_cloak', label: 'Traveler Cloak' },
    { id: 'obsidian_cloak', label: 'Obsidian Cloak' },
    { id: 'gilded_scarf', label: 'Gilded Scarf' },
    { id: 'scholar_cape', label: 'Half-Shoulder Cape' },
    { id: 'dawn_wings', label: 'Dawn Pinions' },
  ]),
  palettes: Object.freeze([
    { id: 'obsidian_gold', label: 'Obsidian & Gold', primary: '#242a3a', trim: '#d4a938', accent: '#f5d073', hex: '#d4a938' },
    { id: 'rime_silver', label: 'Rime & Silver', primary: '#1c3048', trim: '#7dd3fc', accent: '#e0f2fe', hex: '#7dd3fc' },
    { id: 'crimson_oath', label: 'Crimson Oath', primary: '#3a161e', trim: '#f43f5e', accent: '#fda4af', hex: '#f43f5e' },
    { id: 'astral_violet', label: 'Astral Violet', primary: '#2c1a48', trim: '#c084fc', accent: '#f3e8ff', hex: '#c084fc' },
    { id: 'emerald_watch', label: 'Emerald Watch', primary: '#163026', trim: '#34d399', accent: '#a7f3d0', hex: '#34d399' },
    { id: 'sandstone_iron', label: 'Sandstone & Brass', primary: '#44382a', trim: '#dab270', accent: '#f6e8ca', hex: '#dab270' },
  ]),
  bladeFinish: Object.freeze([
    { id: 'citadel_steel', label: 'Citadel Steel' },
    { id: 'antique_gold', label: 'Antique Gold' },
    { id: 'glacial_ice', label: 'Glacial Ice' },
    { id: 'ember_forged', label: 'Ember Forged' },
    { id: 'void_edged', label: 'Void Edged' },
  ]),
});

export const PLAYER_CUSTOMIZATION_BY_SEX = Object.freeze({
  sev: Object.freeze({
    hairStyle: Object.freeze([
      { id: 'classic_swept', label: 'Vanguard Swept' },
      { id: 'crest_tuft', label: 'Citadel Crest' },
      { id: 'short_crop', label: 'Soldier Crop' },
      { id: 'wolf_mane', label: 'Ash Wolf Mane' },
      { id: 'ronin_topknot', label: 'Ronin Topknot' },
      { id: 'braided_dread', label: 'Iron Braids' },
      { id: 'noble_waves', label: 'Noble Waves' },
      { id: 'monk_shaved', label: 'Ascetic Shaved' },
    ]),
    facialHairOrAccessory: Object.freeze([
      { id: 'clean_shaven', label: 'Clean Shaven' },
      { id: 'stubble_shadow', label: 'Battle Stubble' },
      { id: 'vanguard_goatee', label: 'Iron Goatee' },
      { id: 'warden_beard', label: 'Warden Beard' },
      { id: 'jaw_scar', label: 'Cheek Scar' },
    ]),
    faceShape: Object.freeze([
      { id: 'chiseled', label: 'Chiseled' },
      { id: 'angular', label: 'Angular' },
      { id: 'broad', label: 'Broad' },
      { id: 'oval', label: 'Balanced' },
    ]),
    eyes: Object.freeze([
      { id: 'sharp', label: 'Sharp Gaze' },
      { id: 'hooded', label: 'Hooded Stoic' },
      { id: 'scarred', label: 'Scarred Left' },
      { id: 'keen', label: 'Steel Focus' },
    ]),
    lips: Object.freeze([
      { id: 'stern', label: 'Stern' },
      { id: 'neutral', label: 'Balanced' },
      { id: 'smirk', label: 'Wry Smirk' },
    ]),
    nose: Object.freeze([
      { id: 'straight', label: 'Straight' },
      { id: 'aquiline', label: 'Aquiline' },
      { id: 'broad', label: 'Broad' },
    ]),
    bodyType: Object.freeze([
      { id: 'lean', label: 'Lean Striker' },
      { id: 'athletic', label: 'Athletic Vanguard' },
      { id: 'broad', label: 'Broad Bulwark' },
      { id: 'sentinel', label: 'Tall Sentinel' },
      { id: 'compact', label: 'Stout Compact' },
      { id: 'lithe', label: 'Lithe Duelist' },
    ]),
  }),
  sevf: Object.freeze({
    hairStyle: Object.freeze([
      { id: 'long_mantle', label: 'Flowing Mantle' },
      { id: 'high_ponytail', label: 'Valkyrie Ponytail' },
      { id: 'sanctum_bob', label: 'Sanctum Bob' },
      { id: 'twin_braids', label: 'Citadel Twin Braids' },
      { id: 'hime_cut', label: 'Sovereign Hime Cut' },
      { id: 'valkyrie_plume', label: 'Valkyrie Plume' },
      { id: 'wild_curls', label: 'Wild Tempest Curls' },
      { id: 'short_crop', label: 'Pixie Crop' },
    ]),
    facialHairOrAccessory: Object.freeze([
      { id: 'none', label: 'Bare Visage' },
      { id: 'gold_earcuffs', label: 'Gilded Ear Cuffs' },
      { id: 'jamina_ribbon', label: 'Sahra Crimson Ribbon' },
      { id: 'brow_bindi', label: 'Sanctum Jewel' },
      { id: 'tear_tattoo', label: 'Ashen Mark' },
    ]),
    faceShape: Object.freeze([
      { id: 'oval', label: 'Oval' },
      { id: 'soft', label: 'Soft Heart' },
      { id: 'angular', label: 'Refined Angular' },
      { id: 'chiseled', label: 'Sharp Noble' },
    ]),
    eyes: Object.freeze([
      { id: 'keen', label: 'Keen Almond' },
      { id: 'wide', label: 'Wide Luminous' },
      { id: 'sharp', label: 'Fierce Cat-Eye' },
      { id: 'scarred', label: 'Duelist Scar' },
    ]),
    lips: Object.freeze([
      { id: 'full', label: 'Full' },
      { id: 'neutral', label: 'Balanced' },
      { id: 'smirk', label: 'Confident Smirk' },
    ]),
    nose: Object.freeze([
      { id: 'refined', label: 'Refined' },
      { id: 'straight', label: 'Straight' },
      { id: 'aquiline', label: 'Noble Aquiline' },
    ]),
    bodyType: Object.freeze([
      { id: 'lithe', label: 'Lithe Acrobat' },
      { id: 'athletic', label: 'Athletic Blade' },
      { id: 'lean', label: 'Slender Mystic' },
      { id: 'sentinel', label: 'Tall Valkyrie' },
      { id: 'broad', label: 'Broad Shieldmaiden' },
      { id: 'compact', label: 'Compact Agile' },
    ]),
  }),
});

export function getCustomizationOptionsForSex(heroBase = 'sev') {
  const sex = heroBase === 'sevf' ? 'sevf' : 'sev';
  const sexSpec = PLAYER_CUSTOMIZATION_BY_SEX[sex];
  return {
    heroBase: PLAYER_CUSTOMIZATION_OPTIONS.heroBase,
    hairStyle: sexSpec.hairStyle,
    hair: sexSpec.hairStyle,
    facialHairOrAccessory: sexSpec.facialHairOrAccessory,
    hairColor: PLAYER_CUSTOMIZATION_OPTIONS.hairColor,
    eyeColor: PLAYER_CUSTOMIZATION_OPTIONS.eyeColor,
    faceShape: sexSpec.faceShape,
    eyes: sexSpec.eyes,
    lips: sexSpec.lips,
    nose: sexSpec.nose,
    bodyType: sexSpec.bodyType,
    skinTone: PLAYER_CUSTOMIZATION_OPTIONS.skinTone,
    torso: PLAYER_CUSTOMIZATION_OPTIONS.torso.slice(0, 8),
    backProp: PLAYER_CUSTOMIZATION_OPTIONS.backProp,
    headgear: PLAYER_CUSTOMIZATION_OPTIONS.headgear,
    palettes: PLAYER_CUSTOMIZATION_OPTIONS.palettes,
    bladeFinish: PLAYER_CUSTOMIZATION_OPTIONS.bladeFinish,
  };
}

export const DEFAULT_PLAYER_APPEARANCE = Object.freeze({
  hair: 'classic_swept',
  hairStyle: 'classic_swept',
  hairColor: 'obsidian',
  eyeColor: 'amber',
  facialHairOrAccessory: 'clean_shaven',
  faceShape: 'chiseled',
  eyes: 'sharp',
  lips: 'stern',
  nose: 'straight',
  bodyType: 'athletic',
  skinTone: 'warm_ivory',
  headgear: 'none',
  torso: 'citadel_tunic',
  backProp: 'tattered_traveler_cloak',
  paletteId: 'obsidian_gold',
  bladeFinish: 'citadel_steel',
});

export const DEFAULT_FEMALE_APPEARANCE = Object.freeze({
  hair: 'high_ponytail',
  hairStyle: 'high_ponytail',
  hairColor: 'ash_silver',
  eyeColor: 'sapphire',
  facialHairOrAccessory: 'gold_earcuffs',
  faceShape: 'oval',
  eyes: 'keen',
  lips: 'full',
  nose: 'refined',
  bodyType: 'lithe',
  skinTone: 'porcelain',
  headgear: 'none',
  torso: 'sanctum_mantle',
  backProp: 'scholar_cape',
  paletteId: 'rime_silver',
  bladeFinish: 'antique_gold',
});

export const CHARACTER_PRESETS_BY_SEX = Object.freeze({
  sev: Object.freeze([
    { id: 'sev_vanguard', name: 'Citadel Vanguard', desc: 'Obsidian & gold plated frontliner.', appearance: { ...DEFAULT_PLAYER_APPEARANCE, hairStyle: 'classic_swept', hair: 'classic_swept', facialHairOrAccessory: 'stubble_shadow', paletteId: 'obsidian_gold', skinTone: 'warm_ivory' } },
    { id: 'sev_ronin', name: 'Crimson Ronin', desc: 'Battle-hardened topknot & jaw scar.', appearance: { ...DEFAULT_PLAYER_APPEARANCE, hairStyle: 'ronin_topknot', hair: 'ronin_topknot', hairColor: 'obsidian', facialHairOrAccessory: 'jaw_scar', eyes: 'scarred', faceShape: 'angular', paletteId: 'crimson_oath', skinTone: 'olive_tan' } },
    { id: 'sev_frost_warden', name: 'Rime Bastion', desc: 'Silver-haired sentinel of the northern keep.', appearance: { ...DEFAULT_PLAYER_APPEARANCE, hairStyle: 'crest_tuft', hair: 'crest_tuft', hairColor: 'ash_silver', facialHairOrAccessory: 'warden_beard', bodyType: 'broad', paletteId: 'rime_silver', skinTone: 'ashen_citadel' } },
    { id: 'sev_ash_hunter', name: 'Ash Stalker', desc: 'Lean wolf-maned hunter of twilight trails.', appearance: { ...DEFAULT_PLAYER_APPEARANCE, hairStyle: 'wolf_mane', hair: 'wolf_mane', hairColor: 'chestnut', facialHairOrAccessory: 'vanguard_goatee', bodyType: 'lean', lips: 'smirk', paletteId: 'emerald_watch', skinTone: 'bronze' } },
    { id: 'sev_astral_knight', name: 'Voidwatch Squire', desc: 'Indigo-tressed duelists of the Astral spire.', appearance: { ...DEFAULT_PLAYER_APPEARANCE, hairStyle: 'short_crop', hair: 'short_crop', hairColor: 'midnight_indigo', facialHairOrAccessory: 'clean_shaven', eyes: 'hooded', paletteId: 'astral_violet', skinTone: 'porcelain' } },
    { id: 'sev_gilded_paladin', name: 'Sunfire Marshal', desc: 'Amber-crowned champion of brass armor.', appearance: { ...DEFAULT_PLAYER_APPEARANCE, hairStyle: 'crest_tuft', hair: 'crest_tuft', hairColor: 'amber_gold', facialHairOrAccessory: 'warden_beard', bodyType: 'broad', faceShape: 'broad', paletteId: 'obsidian_gold', skinTone: 'deep_umber' } },
  ]),
  sevf: Object.freeze([
    { id: 'sevf_sanctum', name: 'Sanctum Valkyrie', desc: 'Silver high ponytail & gilded ear cuffs.', appearance: { ...DEFAULT_FEMALE_APPEARANCE } },
    { id: 'sevf_jamina', name: 'Crimson Ribboner', desc: 'Flowing mantle bound with the Sahra ribbon.', appearance: { ...DEFAULT_FEMALE_APPEARANCE, hairStyle: 'long_mantle', hair: 'long_mantle', hairColor: 'crimson_ember', facialHairOrAccessory: 'jamina_ribbon', eyes: 'wide', lips: 'full', paletteId: 'crimson_oath', skinTone: 'warm_ivory' } },
    { id: 'sevf_lunar_duelist', name: 'Eclipse Hime', desc: 'Sovereign hime cut with astral violet trim.', appearance: { ...DEFAULT_FEMALE_APPEARANCE, hairStyle: 'hime_cut', hair: 'hime_cut', hairColor: 'midnight_indigo', facialHairOrAccessory: 'brow_bindi', eyes: 'sharp', faceShape: 'angular', paletteId: 'astral_violet', skinTone: 'ashen_citadel' } },
    { id: 'sevf_twin_blade', name: 'Briar Dancer', desc: 'Twin braids & nimble emerald watch garb.', appearance: { ...DEFAULT_FEMALE_APPEARANCE, hairStyle: 'twin_braids', hair: 'twin_braids', hairColor: 'amber_gold', facialHairOrAccessory: 'gold_earcuffs', bodyType: 'athletic', lips: 'smirk', paletteId: 'emerald_watch', skinTone: 'olive_tan' } },
    { id: 'sevf_iron_bob', name: 'Steel Bob Sentinel', desc: 'Sharp Sanctum bob with duelist eye scar.', appearance: { ...DEFAULT_FEMALE_APPEARANCE, hairStyle: 'sanctum_bob', hair: 'sanctum_bob', hairColor: 'obsidian', facialHairOrAccessory: 'tear_tattoo', eyes: 'scarred', faceShape: 'chiseled', paletteId: 'obsidian_gold', skinTone: 'bronze' } },
    { id: 'sevf_ember_mystic', name: 'Pyre Enchantress', desc: 'Chestnut mantle & warm obsidian brass hues.', appearance: { ...DEFAULT_FEMALE_APPEARANCE, hairStyle: 'long_mantle', hair: 'long_mantle', hairColor: 'chestnut', facialHairOrAccessory: 'brow_bindi', bodyType: 'lean', skinTone: 'deep_umber', paletteId: 'obsidian_gold' } },
  ]),
});

export function getCharacterPresetsForSex(heroBase = 'sev') {
  return heroBase === 'sevf' ? CHARACTER_PRESETS_BY_SEX.sevf : CHARACTER_PRESETS_BY_SEX.sev;
}

export function applyCharacterPreset(profile, presetId, heroBase = null) {
  const targetSex = heroBase === 'sevf' || profile?.heroBase === 'sevf' ? 'sevf' : 'sev';
  const presets = getCharacterPresetsForSex(targetSex);
  const found = presets.find((p) => p.id === presetId) || presets[0];
  return sanitizeCharacterProfile({
    ...(profile || {}),
    heroBase: targetSex,
    appearance: { ...found.appearance },
  }, targetSex);
}

export const DEFAULT_KEYBINDS = Object.freeze({
  up: ['KeyW', 'ArrowUp'],
  down: ['KeyS', 'ArrowDown'],
  left: ['KeyA', 'ArrowLeft'],
  right: ['KeyD', 'ArrowRight'],
  dash: ['Space'],
  signature: [],
  potion: ['KeyQ', 'KeyE'],
  interact: ['KeyF'],
  sell: ['KeyG'],
  lockSkillA: ['Digit1'],
  lockSkillB: ['Digit2'],
  inventory: ['Tab', 'KeyI'],
  pause: ['Escape', 'KeyP'],
});

export function sanitizeCharacterProfile(rawProfile, fallbackHeroBase = 'sev') {
  const src = rawProfile && typeof rawProfile === 'object' ? rawProfile : {};
  const heroBase = src.heroBase === 'sevf' ? 'sevf' : (fallbackHeroBase === 'sevf' ? 'sevf' : 'sev');
  const defaultName = getHeroDisplayName(heroBase);
  const rawName = typeof src.name === 'string' ? src.name.trim().replace(/\s+/g, ' ').slice(0, 20) : '';
  const resolvedName = migrateDefaultHeroName(rawName, heroBase);
  const appIn = src.appearance && typeof src.appearance === 'object' ? src.appearance : {};
  const sexOpts = getCustomizationOptionsForSex(heroBase);
  const defApp = heroBase === 'sevf' ? DEFAULT_FEMALE_APPEARANCE : DEFAULT_PLAYER_APPEARANCE;

  const pickSex = (optKey, appVal, fb) => {
    const valid = sexOpts[optKey]?.map((o) => o.id) || [];
    return valid.includes(appVal) ? appVal : fb;
  };
  const pickShared = (optKey, appKey, fb) => {
    const valid = PLAYER_CUSTOMIZATION_OPTIONS[optKey]?.map((o) => o.id) || [];
    return valid.includes(appIn[appKey]) ? appIn[appKey] : fb;
  };

  const resolvedHair = pickSex('hairStyle', appIn.hairStyle || appIn.hair, defApp.hairStyle);
  const sisterName = normalizeSisterName(src.sisterName);
  return {
    heroBase,
    name: resolvedName || defaultName,
    sisterName,
    created: Boolean(src.created),
    appearance: {
      hair: resolvedHair,
      hairStyle: resolvedHair,
      hairColor: pickShared('hairColor', 'hairColor', defApp.hairColor),
      eyeColor: pickShared('eyeColor', 'eyeColor', defApp.eyeColor || 'amber'),
      facialHairOrAccessory: pickSex('facialHairOrAccessory', appIn.facialHairOrAccessory, defApp.facialHairOrAccessory),
      faceShape: pickSex('faceShape', appIn.faceShape, defApp.faceShape),
      eyes: pickSex('eyes', appIn.eyes, defApp.eyes),
      lips: pickSex('lips', appIn.lips, defApp.lips),
      nose: pickSex('nose', appIn.nose, defApp.nose),
      bodyType: pickSex('bodyType', appIn.bodyType, defApp.bodyType),
      skinTone: pickShared('skinTone', 'skinTone', defApp.skinTone),
      headgear: pickShared('headgear', 'headgear', defApp.headgear),
      torso: pickShared('torso', 'torso', defApp.torso),
      backProp: pickShared('backProp', 'backProp', defApp.backProp),
      paletteId: pickShared('palettes', 'paletteId', defApp.paletteId),
      bladeFinish: pickShared('bladeFinish', 'bladeFinish', defApp.bladeFinish),
    },
  };
}

export function randomizeCharacterProfile(currentProfile = null, rng = Math.random) {
  const pickRand = (list) => list[Math.floor(rng() * list.length) % list.length].id;
  const heroBase = currentProfile?.heroBase === 'sevf' ? 'sevf' : (currentProfile?.heroBase === 'sev' ? 'sev' : pickRand(PLAYER_CUSTOMIZATION_OPTIONS.heroBase));
  const opts = getCustomizationOptionsForSex(heroBase);
  const keepName = typeof currentProfile?.name === 'string' && currentProfile.name.trim().length > 0
    ? migrateDefaultHeroName(currentProfile.name, heroBase)
    : getHeroDisplayName(heroBase);
  const chosenHair = pickRand(opts.hairStyle);
  return sanitizeCharacterProfile({
    heroBase,
    name: keepName,
    sisterName: normalizeSisterName(currentProfile?.sisterName),
    created: Boolean(currentProfile?.created),
    appearance: {
      hair: chosenHair,
      hairStyle: chosenHair,
      hairColor: pickRand(opts.hairColor),
      eyeColor: pickRand(opts.eyeColor),
      facialHairOrAccessory: pickRand(opts.facialHairOrAccessory),
      faceShape: pickRand(opts.faceShape),
      eyes: pickRand(opts.eyes),
      lips: pickRand(opts.lips),
      nose: pickRand(opts.nose),
      bodyType: pickRand(opts.bodyType),
      skinTone: pickRand(opts.skinTone),
      headgear: pickRand(opts.headgear),
      torso: pickRand(opts.torso),
      backProp: pickRand(opts.backProp),
      paletteId: pickRand(opts.palettes),
      bladeFinish: pickRand(opts.bladeFinish),
    },
  }, heroBase);
}

function clampInt(val, min, max, fallback = min) {
  const n = Math.floor(Number(val));
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function clampNum(val, min, max, fallback = min) {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

export const SAVE_SCHEMA_VERSION = 3;

export function createDefaultSaveData() {
  return {
    version: SAVE_SCHEMA_VERSION,
    saveRevision: 1,
    updatedAtMs: 0,
    sisterName: DEFAULT_SISTER_NAME,
    character: sanitizeCharacterProfile({ heroBase: 'sev', name: 'Happi', sisterName: DEFAULT_SISTER_NAME, created: false }, 'sev'),
    settings: {
      masterVol: 0.75,
      bgmVol: 0.35,
      sfxVol: 0.85,
      colorblindMode: 'off',
      shakeScale: 0.85,
      autoFire: true,
      skipTutorial: false,
      reducedMotion: false,
      reducedFlashing: false,
      audioCaptions: false,
      lootFilterMode: 'all',
      keybinds: JSON.parse(JSON.stringify(DEFAULT_KEYBINDS)),
    },
    stats: {
      highestWave: 1,
      highestNgPlus: 0,
      highestClearedNgPlus: 0,
      ngPlusClears: 0,
      totalKills: 0,
      totalGrazes: 0,
      totalRuns: 0,
      victories: 0,
    },
    secrets: {
      signsCollected: [],
      feathers: 0,
      stones: 0,
      jaminaFound: false,
      gatekeeperCleared: false,
      stormCleared: false,
      porkKingCleared: false,
      hollowWardenCleared: false,
      spaceInvadersUnlocked: false,
    },
    runSecrets: {
      signsCollected: [],
      stones: 0,
      hollowStonesSpawned: false,
      hollowStonesActivated: 0,
      hollowWardenTriggered: false,
      hollowWardenDefeated: false,
      porkKingEntered: false,
      gatekeeperEntered: false,
      stormEntered: false,
    },
    bestiary: {},
    discoveredMobs: [],
    discoveredItems: [],
    discoveredForms: [],
    discoveredDropCombos: [],
    discoveredReactions: [],
    discoveryVersion: 2,
    achievements: [],
    cinematicsSeen: [],
    stashUnlocked: false,
    stash: [],
    activeRun: null,
  };
}

export const DISCOVERY_VERSION = 2;

export function createDefaultRunSecrets() {
  return {
    signsCollected: [],
    stones: 0,
    hollowStonesSpawned: false,
    hollowStonesActivated: 0,
    hollowWardenTriggered: false,
    hollowWardenDefeated: false,
    porkKingEntered: false,
    gatekeeperEntered: false,
    stormEntered: false,
  };
}

export function resetRunSecretsForNewRun(saveData) {
  if (!saveData || typeof saveData !== 'object') return createDefaultRunSecrets();
  saveData.runSecrets = createDefaultRunSecrets();
  return saveData.runSecrets;
}

function sanitizeSettings(rawSettings, fallbackSettings) {
  const s = rawSettings && typeof rawSettings === 'object' ? rawSettings : {};
  const kbOut = {};
  const srcKb = s.keybinds && typeof s.keybinds === 'object' ? s.keybinds : {};
  for (const action of Object.keys(DEFAULT_KEYBINDS)) {
    if (action === 'signature') {
      // Creator gameplay requirement: Signature spells cast automatically; manual bind is retired.
      kbOut.signature = [];
      continue;
    }
    const rawList = srcKb[action];
    if (Array.isArray(rawList) && rawList.length > 0 && rawList.every((k) => typeof k === 'string' && k.length <= 24)) {
      if (action === 'dash') {
        const isLegacyShiftOnly = rawList.every((k) => k === 'ShiftLeft' || k === 'ShiftRight');
        kbOut.dash = isLegacyShiftOnly ? ['Space'] : rawList.slice(0, 4);
      } else {
        kbOut[action] = rawList.slice(0, 4);
      }
    } else {
      kbOut[action] = fallbackSettings.keybinds[action].slice();
    }
  }
  return {
    masterVol: Number(clampNum(s.masterVol, 0, 1, fallbackSettings.masterVol).toFixed(2)),
    bgmVol: Number(clampNum(s.bgmVol, 0, 1, fallbackSettings.bgmVol).toFixed(2)),
    sfxVol: Number(clampNum(s.sfxVol, 0, 1, fallbackSettings.sfxVol).toFixed(2)),
    colorblindMode: VALID_COLORBLIND_MODES.includes(s.colorblindMode) ? s.colorblindMode : 'off',
    shakeScale: Number(clampNum(s.shakeScale, 0, 1, fallbackSettings.shakeScale).toFixed(2)),
    autoFire: s.autoFire !== undefined ? Boolean(s.autoFire) : fallbackSettings.autoFire,
    skipTutorial: Boolean(s.skipTutorial),
    reducedMotion: s.reducedMotion !== undefined ? Boolean(s.reducedMotion) : Boolean(fallbackSettings.reducedMotion),
    reducedFlashing: s.reducedFlashing !== undefined ? Boolean(s.reducedFlashing) : Boolean(fallbackSettings.reducedFlashing),
    audioCaptions: s.audioCaptions !== undefined ? Boolean(s.audioCaptions) : Boolean(fallbackSettings.audioCaptions),
    lootFilterMode: VALID_LOOT_FILTER_MODES.includes(s.lootFilterMode) ? s.lootFilterMode : 'all',
    keybinds: kbOut,
  };
}

function sanitizeStats(rawStats) {
  const st = rawStats && typeof rawStats === 'object' ? rawStats : {};
  return {
    highestWave: clampInt(st.highestWave, 1, 999, 1),
    highestNgPlus: clampInt(st.highestNgPlus, 0, 99, 0),
    highestClearedNgPlus: clampInt(st.highestClearedNgPlus, 0, 99, 0),
    ngPlusClears: clampInt(st.ngPlusClears, 0, 100_000, 0),
    totalKills: clampInt(st.totalKills, 0, 10_000_000, 0),
    totalGrazes: clampInt(st.totalGrazes, 0, 10_000_000, 0),
    totalRuns: clampInt(st.totalRuns, 0, 1_000_000, 0),
    victories: clampInt(st.victories, 0, 100_000, 0),
  };
}

function sanitizeSecrets(rawSecrets) {
  const sec = rawSecrets && typeof rawSecrets === 'object' ? rawSecrets : {};
  const signs = Array.isArray(sec.signsCollected)
    ? Array.from(new Set(sec.signsCollected.filter((id) => VALID_SIGN_IDS.includes(id)))).slice(0, 5)
    : [];
  return {
    signsCollected: signs,
    feathers: clampInt(sec.feathers, 0, 5, 0),
    stones: clampInt(sec.stones, 0, 3, 0),
    jaminaFound: Boolean(sec.jaminaFound),
    gatekeeperCleared: Boolean(sec.gatekeeperCleared),
    stormCleared: Boolean(sec.stormCleared),
    porkKingCleared: Boolean(sec.porkKingCleared),
    hollowWardenCleared: Boolean(sec.hollowWardenCleared),
    spaceInvadersUnlocked: Boolean(sec.spaceInvadersUnlocked),
  };
}

function clonePlainJson(val) {
  if (val === null || val === undefined) return val;
  if (typeof val !== 'object') return val;
  try {
    return JSON.parse(JSON.stringify(val));
  } catch (_err) {
    return null;
  }
}

function sanitizeRolledTraitsMap(rawTraits) {
  if (!rawTraits || typeof rawTraits !== 'object' || Array.isArray(rawTraits)) return null;
  const out = {};
  const keys = Object.keys(rawTraits).slice(0, 24);
  for (const k of keys) {
    const val = Number(rawTraits[k]);
    if (Number.isFinite(val)) out[String(k).slice(0, 32)] = val;
  }
  return Object.keys(out).length > 0 ? out : null;
}

function sanitizeSpecialSpell(rawSpell) {
  if (!rawSpell || typeof rawSpell !== 'object' || Array.isArray(rawSpell)) return null;
  const out = {};
  if (typeof rawSpell.key === 'string') out.key = rawSpell.key.slice(0, 64);
  if (typeof rawSpell.name === 'string') out.name = rawSpell.name.slice(0, 80);
  if (typeof rawSpell.desc === 'string') out.desc = rawSpell.desc.slice(0, 280);
  if (typeof rawSpell.activation === 'string') out.activation = rawSpell.activation.slice(0, 48);
  if (typeof rawSpell.pattern === 'string') out.pattern = rawSpell.pattern.slice(0, 48);
  if (rawSpell.cooldown !== undefined) out.cooldown = String(rawSpell.cooldown).slice(0, 24);
  if (typeof rawSpell.rangePx === 'number') out.rangePx = clampInt(rawSpell.rangePx, 0, 2000, 0);
  if (typeof rawSpell.rangeLabel === 'string') out.rangeLabel = rawSpell.rangeLabel.slice(0, 48);
  return Object.keys(out).length > 0 ? out : null;
}

function buildRecoveryStashLookup(storage = null) {
  if (!storage) return null;
  try {
    const raw = storage.getItem(SAVE_RECOVERY_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    const list = parsed?.saveData?.stash;
    if (!Array.isArray(list) || list.length === 0) return null;
    return list;
  } catch (_err) {
    return null;
  }
}

function findRecoveryMatch(item, recoveryStashList) {
  if (!Array.isArray(recoveryStashList) || !item) return null;
  if (typeof item.instanceId === 'string' && item.instanceId) {
    const byInst = recoveryStashList.find((r) => r && r.instanceId === item.instanceId && (r.rolledTraits || r.rolledAffixes));
    if (byInst) return byInst;
  }
  if (item.id && typeof item.rolledAt === 'number' && item.rolledAt > 0) {
    const byRoll = recoveryStashList.find((r) => r && r.id === item.id && r.rolledAt === item.rolledAt && (r.rolledTraits || r.rolledAffixes));
    if (byRoll) return byRoll;
  }
  return recoveryStashList.find(
    (r) => r && r.id === item.id && r.name === item.name && (r.rolledTraits || r.rolledAffixes)
  ) || null;
}

export function sanitizeStashItem(item, validCatalogIds = null, recoveryStashList = null) {
  if (!item || typeof item !== 'object' || Array.isArray(item)) return null;
  const idStr = typeof item.id === 'string' ? item.id.slice(0, 80) : '';
  const nameStr = typeof item.name === 'string' ? item.name.slice(0, 96) : '';
  if (!idStr && !nameStr) return null;

  const isProcedural = idStr.startsWith('rand_') || idStr.startsWith('starter_');
  if (validCatalogIds && idStr && !isProcedural && !validCatalogIds.has(idStr)) {
    return null;
  }

  let src = item;
  const hasStats = Boolean(
    (item.rolledTraits && typeof item.rolledTraits === 'object' && Object.keys(item.rolledTraits).length > 0) ||
    (Array.isArray(item.rolledAffixes) && item.rolledAffixes.length > 0)
  );
  if (!hasStats && recoveryStashList) {
    const rec = findRecoveryMatch(item, recoveryStashList);
    if (rec) src = { ...rec, ...item, rolledTraits: rec.rolledTraits, rolledAffixes: rec.rolledAffixes, rolledBaseDmg: rec.rolledBaseDmg || item.rolledBaseDmg, rolledImplicit: rec.rolledImplicit || item.rolledImplicit, specialSpell: rec.specialSpell || item.specialSpell || item.spell };
  }

  const typeStr = typeof src.type === 'string' ? src.type.slice(0, 32) : 'Sword';
  const inferredSlot = typeStr === 'Charm' ? 'neck' : 'hand';
  const slotStr = (src.slot === 'neck' || src.slot === 'hand') ? src.slot : inferredSlot;

  const stars = clampInt(src.stars, 0, 2, 0);
  const starMult = Number(Math.min(1.5, Math.max(1, 1 + stars * 0.25)).toFixed(2));
  const sigStarMult = Number(Math.min(0.6, Math.max(0, 0.3 * stars)).toFixed(2));
  const out = {
    id: idStr || `rand_${nameStr.toLowerCase().replace(/[^a-z0-9]+/g, '_').slice(0, 32)}`,
    instanceId: typeof src.instanceId === 'string' && src.instanceId ? src.instanceId.slice(0, 64) : `${idStr || 'item'}_${clampInt(src.rolledAt, 0, Number.MAX_SAFE_INTEGER, 0)}`,
    name: nameStr || idStr,
    rarity: VALID_RARITIES.includes(src.rarity) ? src.rarity : 'Magic',
    type: typeStr,
    slot: slotStr,
    element: VALID_ELEMENTS.includes(src.element) ? src.element : 'physical',
    stars,
    starMult,
    sigStarMult,
    goldValue: clampInt(src.goldValue, 1, 999999, 65),
  };

  if (typeof src.set === 'string' && src.set.length > 0) out.set = src.set.slice(0, 32);
  if (typeof src.rollQualityPct === 'number') out.rollQualityPct = clampInt(src.rollQualityPct, 0, 100, 50);
  if (typeof src.isPerfect === 'boolean') out.isPerfect = src.isPerfect;
  if (typeof src.isRandomDrop === 'boolean') out.isRandomDrop = src.isRandomDrop;
  if (typeof src.rolledAt === 'number') out.rolledAt = clampInt(src.rolledAt, 0, Number.MAX_SAFE_INTEGER, 0);
  if (typeof src.extractedAt === 'number') out.extractedAt = clampInt(src.extractedAt, 0, Number.MAX_SAFE_INTEGER, 0);
  if (typeof src.lore === 'string') out.lore = src.lore.slice(0, 280);
  if (src.rolledBaseDmg && typeof src.rolledBaseDmg === 'object') out.rolledBaseDmg = clonePlainJson(src.rolledBaseDmg);
  if (src.rolledImplicit && typeof src.rolledImplicit === 'object') out.rolledImplicit = clonePlainJson(src.rolledImplicit);
  if (Array.isArray(src.rolledAffixes)) out.rolledAffixes = clonePlainJson(src.rolledAffixes.slice(0, 8));

  const cleanTraits = sanitizeRolledTraitsMap(src.rolledTraits);
  if (cleanTraits) out.rolledTraits = cleanTraits;

  const cleanSpell = sanitizeSpecialSpell(src.specialSpell || src.spell);
  if (cleanSpell) out.specialSpell = cleanSpell;

  if (Array.isArray(src.traits)) out.traits = clonePlainJson(src.traits.slice(0, 10));
  if (Array.isArray(src.prefixes)) out.prefixes = clonePlainJson(src.prefixes.slice(0, 6));
  if (Array.isArray(src.suffixes)) out.suffixes = clonePlainJson(src.suffixes.slice(0, 6));
  if (src.artRecipe && typeof src.artRecipe === 'object') out.artRecipe = clonePlainJson(src.artRecipe);
  if (typeof src.customPrimaryHex === 'string') out.customPrimaryHex = src.customPrimaryHex.slice(0, 24);
  if (typeof src.customHiHex === 'string') out.customHiHex = src.customHiHex.slice(0, 24);

  const hasValidStats = Boolean(out.rolledTraits || (Array.isArray(out.rolledAffixes) && out.rolledAffixes.length > 0));
  if (!hasValidStats || src.damagedLegacyStats) {
    out.damagedLegacyStats = true;
  }
  return out;
}

export function migrateEquippedSchema(rawEquipped, rawBackpack = [], maxBackpack = 24, validCatalogIds = null) {
  const nextBackpack = Array.isArray(rawBackpack)
    ? rawBackpack.map((it) => sanitizeStashItem(it, validCatalogIds)).filter(Boolean).slice(0, maxBackpack)
    : [];
  const recoveryInventory = [];

  if (!rawEquipped || typeof rawEquipped !== 'object' || Array.isArray(rawEquipped)) {
    return {
      equipped: { neck: null, leftArm: null, rightArm: null },
      backpack: nextBackpack,
      recoveryInventory,
      migratedFromV2: false,
    };
  }

  const isV3 = 'neck' in rawEquipped || 'leftArm' in rawEquipped || 'rightArm' in rawEquipped;
  if (isV3) {
    const neck = rawEquipped.neck ? sanitizeStashItem(rawEquipped.neck, validCatalogIds) : null;
    const leftArm = rawEquipped.leftArm ? sanitizeStashItem(rawEquipped.leftArm, validCatalogIds) : null;
    const rightArm = rawEquipped.rightArm ? sanitizeStashItem(rawEquipped.rightArm, validCatalogIds) : null;
    return {
      equipped: { neck, leftArm, rightArm },
      backpack: nextBackpack,
      recoveryInventory,
      migratedFromV2: false,
    };
  }

  const leftArm = rawEquipped.weapon ? sanitizeStashItem(rawEquipped.weapon, validCatalogIds) : null;
  const rightArm = rawEquipped.shield ? sanitizeStashItem(rawEquipped.shield, validCatalogIds) : null;
  const oldCharms = Array.isArray(rawEquipped.charms)
    ? rawEquipped.charms.map((c) => (c ? sanitizeStashItem(c, validCatalogIds) : null)).filter(Boolean)
    : [];
  const neck = oldCharms[0] || null;
  for (let i = 1; i < oldCharms.length; i++) {
    if (nextBackpack.length < maxBackpack) nextBackpack.push(oldCharms[i]);
    else recoveryInventory.push(oldCharms[i]);
  }

  return {
    equipped: { neck, leftArm, rightArm },
    backpack: nextBackpack,
    recoveryInventory,
    migratedFromV2: true,
  };
}

export function migrateAndSanitizeSave(raw, validCatalogIds = null, recoveryStashList = null) {
  const base = createDefaultSaveData();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return base;

  base.saveRevision = clampInt(raw.saveRevision, 1, MAX_SAVE_REVISION, 1);
  base.updatedAtMs = clampInt(raw.updatedAtMs, 0, Number.MAX_SAFE_INTEGER, 0);
  const inferredHero = raw.character?.heroBase || raw.activeRun?.heroBase || 'sev';
  const resolvedSister = normalizeSisterName(raw.sisterName ?? raw.character?.sisterName ?? raw.activeRun?.sisterName);
  base.sisterName = resolvedSister;
  base.character = sanitizeCharacterProfile({ ...(raw.character || {}), sisterName: resolvedSister }, inferredHero);
  base.settings = sanitizeSettings(raw.settings, base.settings);
  base.stats = sanitizeStats(raw.stats);
  base.secrets = sanitizeSecrets(raw.secrets);
  base.cinematicsSeen = Array.isArray(raw.cinematicsSeen)
    ? Array.from(new Set(raw.cinematicsSeen.filter((x) => typeof x === 'string' && x.trim().length > 0).map((x) => x.trim().slice(0, 64)))).slice(0, 128)
    : [];

  base.discoveryVersion = DISCOVERY_VERSION;
  const legacyDiscovery = (Number(raw.discoveryVersion) || 0) < DISCOVERY_VERSION;
  if (raw.bestiary && typeof raw.bestiary === 'object' && !Array.isArray(raw.bestiary)) {
    const bKeys = Object.keys(raw.bestiary).slice(0, 64);
    for (const bk of bKeys) {
      const rec = raw.bestiary[bk];
      if (rec && typeof rec === 'object') {
        const kills = clampInt(rec.kills, 0, 100_000, 0);
        const seenFlag = Boolean(rec.seen || kills > 0 || (legacyDiscovery && kills > 0));
        if (!seenFlag && kills <= 0) continue;
        const seenCount = Math.max(kills, clampInt(rec.seenCount, 0, 100_000, seenFlag ? 1 : 0));
        base.bestiary[String(bk).slice(0, 64)] = {
          seen: true,
          seenCount: Math.max(1, seenCount),
          kills,
          fastestSec: clampInt(rec.fastestSec, 1, 999_999, 9999),
          firstSeenAtMs: clampInt(rec.firstSeenAtMs, 0, Number.MAX_SAFE_INTEGER, 0),
        };
      }
    }
  }

  if (Array.isArray(raw.discoveredItems)) {
    base.discoveredItems = Array.from(
      new Set(
        raw.discoveredItems
          .filter((x) => typeof x === 'string' && x.length > 0)
          .map((x) => x.slice(0, 80))
          .filter((id) => !validCatalogIds || validCatalogIds.has(id))
      )
    ).slice(0, 250);
  }

  const validFormIds = new Set(AVATAR_SET_FORMS_CATALOG.map((f) => f.id));
  if (Array.isArray(raw.discoveredForms)) {
    base.discoveredForms = Array.from(
      new Set(raw.discoveredForms.filter((x) => typeof x === 'string' && validFormIds.has(x)))
    ).slice(0, 16);
  }
  if (Array.isArray(raw.discoveredMobs)) {
    base.discoveredMobs = Array.from(
      new Set(raw.discoveredMobs.filter((x) => typeof x === 'string' && x.length > 0).map((x) => x.slice(0, 48)))
    ).slice(0, 64);
  }
  if (Array.isArray(raw.discoveredDropCombos)) {
    base.discoveredDropCombos = Array.from(
      new Set(raw.discoveredDropCombos.filter((x) => typeof x === 'string' && x.length > 0).map((x) => x.slice(0, 32)))
    ).slice(0, 48);
  }
  if (Array.isArray(raw.discoveredReactions)) {
    base.discoveredReactions = Array.from(
      new Set(raw.discoveredReactions.filter((x) => typeof x === 'string' && x.length > 0).map((x) => x.slice(0, 48)))
    ).slice(0, 24);
  }

  if (Array.isArray(raw.achievements)) {
    base.achievements = Array.from(
      new Set(raw.achievements.filter((x) => typeof x === 'string' && x.length > 0 && x.length <= 48))
    ).slice(0, 64);
  }

  base.stashUnlocked = Boolean(raw.stashUnlocked || base.stats.victories >= 1);
  if (Array.isArray(raw.stash)) {
    base.stash = raw.stash
      .map((it) => sanitizeStashItem(it, validCatalogIds, recoveryStashList))
      .filter(Boolean)
      .slice(0, MAX_STASH_CAPACITY);
  }

  if (raw.activeRun && typeof raw.activeRun === 'object' && typeof raw.activeRun.wave === 'number') {
    const ar = raw.activeRun;
    const eqMig = migrateEquippedSchema(ar.equipped, ar.backpack, 24, validCatalogIds);
    const prevRec = Array.isArray(ar.recoveryInventory)
      ? ar.recoveryInventory.map((it) => sanitizeStashItem(it, validCatalogIds)).filter(Boolean)
      : [];
    const mergedRecovery = [...prevRec, ...eqMig.recoveryInventory].slice(0, 24);
    let cleanCounts = null;
    if (ar.bossAppearanceCount && typeof ar.bossAppearanceCount === 'object' && !Array.isArray(ar.bossAppearanceCount)) {
      cleanCounts = {};
      for (const [k, v] of Object.entries(ar.bossAppearanceCount)) {
        const key = String(k).slice(0, 48);
        if (['porkking', 'gatekeeper', 'storm', 'pip', 'pop', 'hollowwarden'].includes(key)) continue;
        cleanCounts[key] = clampInt(v, 0, 2, 0);
      }
    }
    const runHeroBase = ar.heroBase === 'sevf' ? 'sevf' : 'sev';
    const runChar = sanitizeCharacterProfile(
      { heroBase: runHeroBase, name: ar.characterName || base.character.name, sisterName: ar.sisterName || base.sisterName, appearance: ar.appearance || base.character.appearance, created: true },
      runHeroBase
    );
    const cleanDefeatedHistory = Array.isArray(ar.defeatedHistory)
      ? ar.defeatedHistory
          .filter((entry) => entry && typeof entry === 'object' && typeof entry.bossId === 'string' && entry.bossId.length > 0)
          .slice(0, 34)
          .map((entry) => ({
            floor: clampInt(entry.floor, 1, 999, 1),
            rotationTier: clampInt(entry.rotationTier, 1, 2, Number(entry.floor) >= 16 ? 2 : 1),
            bossId: String(entry.bossId).slice(0, 48),
            weaponType: typeof entry.weaponType === 'string' && entry.weaponType ? entry.weaponType.slice(0, 32) : 'Sword',
            element: VALID_ELEMENTS.includes(entry.element) ? entry.element : 'physical',
          }))
      : [];
    const cleanSeenTriggers = Array.isArray(ar.seenTriggers)
      ? Array.from(
          new Set(
            ar.seenTriggers
              .filter((t) => typeof t === 'string' && t.trim().length > 0)
              .map((t) => t.trim().slice(0, 64))
          )
        ).slice(0, 64)
      : [];
    const cleanStoryBeatsSeen = Array.isArray(ar.storyBeatsSeen)
      ? Array.from(new Set(ar.storyBeatsSeen.filter((s) => typeof s === 'string' && s.trim()).map((s) => s.trim().slice(0, 64)))).slice(0, 64)
      : [];
    const cleanBossLoreSeen = Array.isArray(ar.bossLoreSeen)
      ? Array.from(new Set(ar.bossLoreSeen.filter((s) => typeof s === 'string' && s.trim()).map((s) => s.trim().slice(0, 64)))).slice(0, 64)
      : [];
    const cleanStoryFlags = {};
    if (ar.storyFlags && typeof ar.storyFlags === 'object' && !Array.isArray(ar.storyFlags)) {
      const flagKeys = Object.keys(ar.storyFlags).slice(0, 64);
      for (let i = 0; i < flagKeys.length; i++) {
        const k = String(flagKeys[i]).slice(0, 48);
        const v = ar.storyFlags[flagKeys[i]];
        if (typeof v === 'boolean' || (typeof v === 'number' && Number.isFinite(v))) {
          cleanStoryFlags[k] = v;
        } else if (typeof v === 'string') {
          cleanStoryFlags[k] = v.slice(0, 64);
        }
      }
    }
    base.activeRun = {
      wave: clampInt(ar.wave, 1, 999, 1),
      mainLevelIndex: clampInt(ar.mainLevelIndex ?? ar.wave, 1, 31, clampInt(ar.wave, 1, 31, 1)),
      mainLevelsCompleted: clampInt(ar.mainLevelsCompleted, 0, 31, 0),
      secretLevelsCompleted: clampInt(ar.secretLevelsCompleted, 0, 3, 0),
      totalLevelsCompleted: clampInt(ar.totalLevelsCompleted, 0, 34, 0),
      ngPlus: clampInt(ar.ngPlus, 0, 99, 0),
      runSeed: clampInt(ar.runSeed ?? ar.schedule?.seed, 1, 4_294_967_295, 20260401),
      ...(typeof ar.generatorVersion === 'string' && ar.generatorVersion ? { generatorVersion: ar.generatorVersion.slice(0, 32) } : {}),
      heroBase: runHeroBase,
      characterName: runChar.name,
      sisterName: runChar.sisterName,
      appearance: runChar.appearance,
      gold: clampInt(ar.gold, 0, 99_999_999, 180),
      equipped: eqMig.equipped,
      backpack: eqMig.backpack,
      ...(ar.schedule && Array.isArray(ar.schedule.levels) ? { schedule: clonePlainJson(ar.schedule) } : {}),
      ...(cleanCounts ? { bossAppearanceCount: cleanCounts } : {}),
      ...(mergedRecovery.length > 0 ? { recoveryInventory: mergedRecovery } : {}),
      kills: clampInt(ar.kills, 0, 1_000_000, 0),
      defeatedHistory: cleanDefeatedHistory,
      seenTriggers: cleanSeenTriggers,
      storyBeatsSeen: cleanStoryBeatsSeen,
      bossLoreSeen: cleanBossLoreSeen,
      storyFlags: cleanStoryFlags,
      hubVisited: Boolean(ar.hubVisited),
      ...(Array.isArray(ar.gemVendorOffers)
        ? {
            gemVendorOffers: ar.gemVendorOffers.slice(0, 10).map((offer) => {
              if (!offer || typeof offer !== 'object') return offer;
              if (offer.archetypeId === 'amethyst_graze') {
                return {
                  ...offer,
                  archetypeId: 'amethyst_cdr',
                  id: String(offer.id || '').replace(/^amethyst_graze/, 'amethyst_cdr') || 'amethyst_cdr',
                  stat: '+10% Dash Cooldown Reduction',
                };
              }
              return clonePlainJson(offer);
            }),
          }
        : {}),
      ...(ar.vendorBuffs && typeof ar.vendorBuffs === 'object' ? { vendorBuffs: clonePlainJson(ar.vendorBuffs) } : {}),
    };
  }

  return base;
}

function fnv1aHash(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}

function createEmptySlotsStore() {
  return {
    schemaVersion: 3,
    activeSlotId: 'slot_1',
    lastMirrorHash: '',
    slots: { slot_1: null, slot_2: null, slot_3: null },
  };
}

function ensureSlotsStore(storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  const empty = createEmptySlotsStore();
  if (!storage) return empty;
  let store = null;
  try {
    const rawStore = storage.getItem(SAVE_SLOTS_KEY);
    if (rawStore) {
      const parsed = JSON.parse(rawStore);
      if (parsed && typeof parsed === 'object' && parsed.slots && typeof parsed.slots === 'object') {
        store = {
          schemaVersion: 3,
          activeSlotId: SAVE_SLOT_IDS.includes(parsed.activeSlotId) ? parsed.activeSlotId : 'slot_1',
          lastMirrorHash: typeof parsed.lastMirrorHash === 'string' ? parsed.lastMirrorHash : '',
          slots: {
            slot_1: parsed.slots.slot_1 || null,
            slot_2: parsed.slots.slot_2 || null,
            slot_3: parsed.slots.slot_3 || null,
          },
        };
      }
    }
  } catch (_err) {
    store = null;
  }

  const rawLegacy = (() => {
    try { return storage.getItem(SAVE_STORAGE_KEY); } catch (_e) { return null; }
  })();

  if (!store) {
    store = createEmptySlotsStore();
    if (rawLegacy) {
      try {
        const recoveryList = buildRecoveryStashLookup(storage);
        const migrated = migrateAndSanitizeSave(JSON.parse(rawLegacy), null, recoveryList);
        const hasProgress = Boolean(
          migrated.activeRun ||
          migrated.character?.created ||
          (migrated.stats?.totalRuns || 0) > 0 ||
          (migrated.stats?.victories || 0) > 0 ||
          (migrated.stats?.highestWave || 1) > 1 ||
          (migrated.stash?.length || 0) > 0 ||
          (migrated.discoveredItems?.length || 0) > 0 ||
          Object.keys(migrated.bestiary || {}).length > 0
        );
        if (hasProgress) {
          migrated.character = sanitizeCharacterProfile({ ...migrated.character, created: true }, migrated.character?.heroBase || 'sev');
        }
        store.slots.slot_1 = migrated;
        store.activeSlotId = 'slot_1';
        const migratedJson = JSON.stringify(migrated);
        store.lastMirrorHash = fnv1aHash(migratedJson);
        try {
          storage.setItem(SAVE_STORAGE_KEY, migratedJson);
          storage.setItem(SAVE_SLOTS_KEY, JSON.stringify(store));
        } catch (_e) {}
      } catch (_err) {
        // Ignore corrupted legacy blob
      }
    }
    return store;
  }

  // Re-sync if an external caller directly mutated legacy SAVE_STORAGE_KEY
  if (rawLegacy) {
    const legacyHash = fnv1aHash(rawLegacy);
    if (legacyHash !== store.lastMirrorHash) {
      try {
        const recoveryList = buildRecoveryStashLookup(storage);
        const synced = migrateAndSanitizeSave(JSON.parse(rawLegacy), null, recoveryList);
        store.slots[store.activeSlotId] = synced;
        const syncedJson = JSON.stringify(synced);
        store.lastMirrorHash = fnv1aHash(syncedJson);
        try {
          storage.setItem(SAVE_STORAGE_KEY, syncedJson);
          storage.setItem(SAVE_SLOTS_KEY, JSON.stringify(store));
        } catch (_e) {}
      } catch (_err) {
        // Ignore malformed legacy override
      }
    }
  }
  return store;
}

function persistSlotsStore(store, storage) {
  if (!storage || !store) return false;
  try {
    const activeData = store.slots[store.activeSlotId];
    if (activeData) {
      const mirrorJson = JSON.stringify(activeData);
      store.lastMirrorHash = fnv1aHash(mirrorJson);
      storage.setItem(SAVE_STORAGE_KEY, mirrorJson);
    } else {
      store.lastMirrorHash = '';
      try { storage.removeItem?.(SAVE_STORAGE_KEY); } catch (_e) {}
    }
    storage.setItem(SAVE_SLOTS_KEY, JSON.stringify(store));
    return true;
  } catch (_err) {
    return false;
  }
}

export function getActiveSaveSlotId(storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  const store = ensureSlotsStore(storage);
  return store.activeSlotId;
}

export function buildSaveSlotSummary(slotId, rawData) {
  const occupied = Boolean(rawData && typeof rawData === 'object');
  if (!occupied) {
    return {
      slotId,
      occupied: false,
      characterName: 'Empty Slot',
      sisterName: DEFAULT_SISTER_NAME,
      heroBase: 'sev',
      appearance: { ...DEFAULT_PLAYER_APPEARANCE },
      highestWave: 1,
      highestNgPlus: 0,
      victories: 0,
      totalRuns: 0,
      discoveredCount: 0,
      bestiaryCount: 0,
      hasActiveRun: false,
      activeWave: 0,
      updatedAtMs: 0,
    };
  }
  const clean = migrateAndSanitizeSave(rawData);
  return {
    slotId,
    occupied: true,
    characterName: clean.character?.name || getHeroDisplayName(clean.character?.heroBase),
    sisterName: normalizeSisterName(clean.sisterName || clean.character?.sisterName),
    heroBase: clean.character?.heroBase || 'sev',
    appearance: { ...(clean.character?.appearance || DEFAULT_PLAYER_APPEARANCE) },
    highestWave: clean.stats.highestWave,
    highestNgPlus: clean.stats.highestNgPlus,
    victories: clean.stats.victories,
    totalRuns: clean.stats.totalRuns,
    discoveredCount: clean.discoveredItems.length,
    bestiaryCount: getDefeatedBossCount(clean),
    hasActiveRun: Boolean(clean.activeRun),
    activeWave: clean.activeRun?.mainLevelIndex || clean.activeRun?.wave || 0,
    updatedAtMs: clean.updatedAtMs || 0,
  };
}

export function listSaveSlots(storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  const store = ensureSlotsStore(storage);
  return SAVE_SLOT_IDS.map((slotId) => ({
    ...buildSaveSlotSummary(slotId, store.slots[slotId]),
    isActive: store.activeSlotId === slotId,
  }));
}

export function loadSaveSlot(slotId, storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  if (!SAVE_SLOT_IDS.includes(slotId)) return null;
  const store = ensureSlotsStore(storage);
  const raw = store.slots[slotId];
  if (!raw) return null;
  const recoveryList = buildRecoveryStashLookup(storage);
  return migrateAndSanitizeSave(raw, null, recoveryList);
}

export function saveSlotData(
  slotId,
  data,
  storage = typeof localStorage !== 'undefined' ? localStorage : null,
  options = {}
) {
  if (!SAVE_SLOT_IDS.includes(slotId)) return false;
  const store = ensureSlotsStore(storage);
  const existing = store.slots[slotId];
  const existingRev = existing ? clampInt(existing.saveRevision, 1, MAX_SAVE_REVISION, 1) : 0;
  const incomingRev = clampInt(data?.saveRevision, 1, MAX_SAVE_REVISION, 1);
  if (options.rejectStaleRevision && existingRev > 0 && incomingRev < existingRev) {
    return false;
  }
  const recoveryList = buildRecoveryStashLookup(storage);
  const clean = migrateAndSanitizeSave(data, null, recoveryList);
  if (!options.preserveRevision) {
    const baseRev = Math.max(existingRev, incomingRev);
    clean.saveRevision = clampInt(baseRev + 1, 1, MAX_SAVE_REVISION, 1);
  }
  if (!options.preserveTimestamp) {
    clean.updatedAtMs = Date.now();
  }
  if (data && typeof data === 'object') {
    data.saveRevision = clean.saveRevision;
    data.updatedAtMs = clean.updatedAtMs;
  }
  store.slots[slotId] = clean;
  if (options.activate !== false) {
    store.activeSlotId = slotId;
  }
  return persistSlotsStore(store, storage);
}

/**
 * Node-only atomic disk writer for KIZUNA save snapshots.
 * Uses dynamic imports so save_codex.mjs stays 100% browser-compatible.
 */
export async function writeSaveFileAtomicNode(filePath, saveData, opts = {}) {
  const fs = await import('node:fs/promises');
  const path = await import('node:path');
  const crypto = await import('node:crypto');
  const resolved = path.resolve(String(filePath));
  const clean = migrateAndSanitizeSave(saveData);
  const incomingRev = clampInt(clean.saveRevision, 1, MAX_SAVE_REVISION, 1);
  let existingRev = 0;
  try {
    const rawPrev = await fs.readFile(resolved, 'utf8');
    const prevParsed = JSON.parse(rawPrev);
    existingRev = clampInt(prevParsed?.saveRevision, 1, MAX_SAVE_REVISION, 1);
  } catch {
    existingRev = 0;
  }
  if (opts.rejectStaleRevision !== false && existingRev > 0 && incomingRev < existingRev) {
    return { ok: false, reason: 'STALE_SAVE_REVISION', existingRev, incomingRev };
  }
  if (!opts.preserveRevision) {
    clean.saveRevision = clampInt(Math.max(existingRev, incomingRev) + 1, 1, MAX_SAVE_REVISION, 1);
  }
  if (!opts.preserveTimestamp) {
    clean.updatedAtMs = Date.now();
  }
  const payload = JSON.stringify(clean, null, 2);
  const buf = Buffer.from(payload, 'utf8');
  await fs.mkdir(path.dirname(resolved), { recursive: true });
  const tmpPath = `${resolved}.tmp-${process.pid}-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
  try {
    await fs.writeFile(tmpPath, buf);
    const stat = await fs.stat(tmpPath);
    if (stat.size !== buf.length) {
      throw new Error(`Save temp byte-count mismatch: ${stat.size} != ${buf.length}`);
    }
    const roundTrip = JSON.parse(await fs.readFile(tmpPath, 'utf8'));
    if (roundTrip.saveRevision !== clean.saveRevision) {
      throw new Error('Save temp verification failed: saveRevision mismatch.');
    }
    await fs.rename(tmpPath, resolved);
    if (saveData && typeof saveData === 'object') {
      saveData.saveRevision = clean.saveRevision;
      saveData.updatedAtMs = clean.updatedAtMs;
    }
    return { ok: true, path: resolved, bytes: buf.length, saveRevision: clean.saveRevision };
  } catch (err) {
    try {
      await fs.unlink(tmpPath);
    } catch {
      // Ignore cleanup error
    }
    throw err;
  }
}

export function selectActiveSaveSlot(slotId, storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  if (!SAVE_SLOT_IDS.includes(slotId)) return { ok: false, reason: 'INVALID_SLOT_ID', saveData: null };
  const store = ensureSlotsStore(storage);
  store.activeSlotId = slotId;
  const slotData = store.slots[slotId] ? migrateAndSanitizeSave(store.slots[slotId]) : null;
  if (slotData) store.slots[slotId] = slotData;
  persistSlotsStore(store, storage);
  return { ok: true, slotId, occupied: Boolean(slotData), saveData: slotData || createDefaultSaveData() };
}

export function createNewSaveSlot(
  slotId,
  characterProfile = {},
  storage = typeof localStorage !== 'undefined' ? localStorage : null,
  options = {}
) {
  if (!SAVE_SLOT_IDS.includes(slotId)) return { ok: false, reason: 'INVALID_SLOT_ID', saveData: null };
  const store = ensureSlotsStore(storage);
  if (store.slots[slotId] && !options.allowOverwrite) {
    return { ok: false, reason: 'SLOT_OCCUPIED', saveData: null };
  }
  const fresh = createDefaultSaveData();
  fresh.character = sanitizeCharacterProfile({ ...characterProfile, created: true }, characterProfile?.heroBase || 'sev');
  fresh.sisterName = fresh.character.sisterName;
  fresh.updatedAtMs = Date.now();
  store.slots[slotId] = fresh;
  store.activeSlotId = slotId;
  persistSlotsStore(store, storage);
  return { ok: true, slotId, saveData: fresh };
}

export function deleteSaveSlot(slotId, storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  if (!SAVE_SLOT_IDS.includes(slotId)) return { ok: false, reason: 'INVALID_SLOT_ID' };
  const store = ensureSlotsStore(storage);
  store.slots[slotId] = null;
  if (store.activeSlotId === slotId) {
    const nextOccupied = SAVE_SLOT_IDS.find((id) => Boolean(store.slots[id]));
    store.activeSlotId = nextOccupied || 'slot_1';
  }
  persistSlotsStore(store, storage);
  return { ok: true, slotId, activeSlotId: store.activeSlotId };
}

export function loadSaveData(storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  if (!storage) return createDefaultSaveData();
  try {
    const store = ensureSlotsStore(storage);
    const active = store.slots[store.activeSlotId];
    if (active) {
      const recoveryList = buildRecoveryStashLookup(storage);
      return migrateAndSanitizeSave(active, null, recoveryList);
    }
    const raw = storage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return createDefaultSaveData();
    const recoveryList = buildRecoveryStashLookup(storage);
    return migrateAndSanitizeSave(JSON.parse(raw), null, recoveryList);
  } catch (_err) {
    return createDefaultSaveData();
  }
}

export function writeSaveData(
  data,
  storage = typeof localStorage !== 'undefined' ? localStorage : null,
  options = {}
) {
  if (!storage) {
    const clean = migrateAndSanitizeSave(data);
    if (!options.preserveRevision) clean.saveRevision = clampInt((Number(clean.saveRevision) || 1) + 1, 1, MAX_SAVE_REVISION, 1);
    if (!options.preserveTimestamp) clean.updatedAtMs = Date.now();
    if (data && typeof data === 'object') {
      data.saveRevision = clean.saveRevision;
      data.updatedAtMs = clean.updatedAtMs;
    }
    return false;
  }
  const slotId = SAVE_SLOT_IDS.includes(options.slotId) ? options.slotId : getActiveSaveSlotId(storage);
  return saveSlotData(slotId, data, storage, options);
}

export function createRecoverySnapshot(
  saveData,
  storage = typeof localStorage !== 'undefined' ? localStorage : null,
  reason = 'pre_cloud_restore'
) {
  const clean = migrateAndSanitizeSave(saveData);
  const snapshot = {
    capturedAtMs: Date.now(),
    reason: String(reason || 'pre_cloud_restore').slice(0, 48),
    saveData: clean,
  };
  if (storage) {
    try {
      storage.setItem(SAVE_RECOVERY_KEY, JSON.stringify(snapshot));
    } catch (_err) {
      return null;
    }
  }
  return snapshot;
}

export function loadRecoverySnapshot(storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  if (!storage) return null;
  try {
    const raw = storage.getItem(SAVE_RECOVERY_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || !parsed.saveData) return null;
    return {
      capturedAtMs: clampInt(parsed.capturedAtMs, 0, Number.MAX_SAFE_INTEGER, 0),
      reason: String(parsed.reason || 'recovery'),
      saveData: migrateAndSanitizeSave(parsed.saveData),
    };
  } catch (_err) {
    return null;
  }
}

export function restoreFromRecoverySnapshot(storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  const snap = loadRecoverySnapshot(storage);
  if (!snap) return { ok: false, reason: 'NO_RECOVERY_SNAPSHOT', saveData: null };
  const clean = migrateAndSanitizeSave(snap.saveData);
  clean.saveRevision = clampInt((clean.saveRevision || 1) + 1, 1, MAX_SAVE_REVISION, 1);
  clean.updatedAtMs = Date.now();
  writeSaveData(clean, storage, { preserveRevision: true, preserveTimestamp: true });
  return { ok: true, capturedAtMs: snap.capturedAtMs, saveData: clean };
}

export function compareSaveRevisions(localRaw, cloudRaw) {
  const local = migrateAndSanitizeSave(localRaw);
  const cloud = migrateAndSanitizeSave(cloudRaw);
  const localRev = local.saveRevision || 1;
  const cloudRev = cloud.saveRevision || 1;
  const localSummary = {
    saveRevision: localRev,
    highestWave: local.stats.highestWave,
    victories: local.stats.victories,
    stashCount: local.stash.length,
    discoveredCount: local.discoveredItems.length,
    updatedAtMs: local.updatedAtMs || 0,
  };
  const cloudSummary = {
    saveRevision: cloudRev,
    highestWave: cloud.stats.highestWave,
    victories: cloud.stats.victories,
    stashCount: cloud.stash.length,
    discoveredCount: cloud.discoveredItems.length,
    updatedAtMs: cloud.updatedAtMs || 0,
  };

  const isIdentical =
    localRev === cloudRev &&
    localSummary.highestWave === cloudSummary.highestWave &&
    localSummary.victories === cloudSummary.victories &&
    localSummary.stashCount === cloudSummary.stashCount &&
    localSummary.discoveredCount === cloudSummary.discoveredCount;

  let direction = 'identical';
  if (!isIdentical) {
    if (cloudRev > localRev && cloudSummary.highestWave >= localSummary.highestWave && cloudSummary.victories >= localSummary.victories) {
      direction = 'cloud_newer';
    } else if (localRev > cloudRev && localSummary.highestWave >= cloudSummary.highestWave && localSummary.victories >= cloudSummary.victories) {
      direction = 'local_newer';
    } else {
      direction = 'diverged';
    }
  }

  return {
    diffFound: !isIdentical,
    requiresConfirmation: !isIdentical,
    direction,
    localSummary,
    cloudSummary,
  };
}

/**
 * Post-restore validation & repair gate: runs before replacing local save data.
 * Rejects tampered payloads, owner mismatches, bad schema versions, and forbidden
 * privilege fields while validating stash items, stars, NG tier, and secret flags.
 */
export function validateAndRepairRestoredSave(rawCandidate, validCatalogIds = null, expectedOwnerUid = null, meta = null) {
  const errors = [];
  const warnings = [];
  let repairedCount = 0;

  if (!rawCandidate || typeof rawCandidate !== 'object' || Array.isArray(rawCandidate)) {
    return { ok: false, errors: ['INVALID_PAYLOAD_OBJECT'], warnings, repairedCount: 0, saveData: null };
  }

  if (meta && typeof meta === 'object') {
    if (expectedOwnerUid && meta.ownerId && meta.ownerId !== expectedOwnerUid) {
      errors.push('OWNER_UID_MISMATCH');
    }
    if (meta.schemaVersion !== undefined && meta.schemaVersion !== 2 && meta.schemaVersion !== SAVE_SCHEMA_VERSION) {
      errors.push('UNSUPPORTED_SCHEMA_VERSION');
    }
  }

  if (rawCandidate.version !== 2 && rawCandidate.version !== SAVE_SCHEMA_VERSION) {
    errors.push('INVALID_PAYLOAD_VERSION');
  }

  const forbiddenKeys = ['isAdmin', 'admin', 'role', 'roles', 'permissions', 'privileged', 'ownerOverride'];
  for (const fk of forbiddenKeys) {
    if (fk in rawCandidate || (rawCandidate.settings && fk in rawCandidate.settings) || (rawCandidate.stats && fk in rawCandidate.stats)) {
      errors.push(`FORBIDDEN_PRIVILEGE_FIELD:${fk}`);
    }
  }

  if (errors.length > 0) {
    return { ok: false, errors, warnings, repairedCount: 0, saveData: null };
  }

  if (Array.isArray(rawCandidate.stash)) {
    for (const stItem of rawCandidate.stash) {
      if (!stItem || typeof stItem !== 'object') { repairedCount++; warnings.push('Removed malformed stash entry'); continue; }
      if (typeof stItem.stars === 'number' && (stItem.stars < 0 || stItem.stars > 2)) {
        repairedCount++; warnings.push(`Clamped out-of-range item stars on ${stItem.name || stItem.id}`);
      }
      const idStr = typeof stItem.id === 'string' ? stItem.id : '';
      const isProc = idStr.startsWith('rand_') || idStr.startsWith('starter_');
      if (validCatalogIds && idStr && !isProc && !validCatalogIds.has(idStr)) {
        repairedCount++; warnings.push(`Stripped unrecognized catalog item ${idStr}`);
      }
    }
  }

  if (rawCandidate.secrets) {
    if ((rawCandidate.secrets.feathers || 0) > 5 || (rawCandidate.secrets.stones || 0) > 3) {
      repairedCount++;
      warnings.push('Clamped out-of-bounds secret counters');
    }
  }

  const clean = migrateAndSanitizeSave(rawCandidate, validCatalogIds);
  return {
    ok: true,
    errors: [],
    warnings,
    repairedCount,
    saveData: clean,
  };
}

export function getBestiaryEntryState(saveData, bossId) {
  const rec = saveData?.bestiary?.[bossId];
  if (!rec) return 'masked';
  if ((rec.kills || 0) > 0) return 'defeated';
  if (rec.seen) return 'seen';
  return 'masked';
}

export function getDefeatedBossCount(saveData) {
  const best = saveData?.bestiary;
  if (!best || typeof best !== 'object') return 0;
  let count = 0;
  for (const rec of Object.values(best)) {
    if (rec && (rec.kills || 0) > 0) count++;
  }
  return count;
}

export function getSeenBossCount(saveData) {
  const best = saveData?.bestiary;
  if (!best || typeof best !== 'object') return 0;
  let count = 0;
  for (const rec of Object.values(best)) {
    if (rec && (rec.seen || (rec.kills || 0) > 0)) count++;
  }
  return count;
}

export function recordBossSeen(saveData, bossId, nowMs = Date.now()) {
  if (!saveData || !bossId) return { unlocked: false, alreadyUnlocked: false, state: 'masked', entry: null };
  if (!saveData.bestiary || typeof saveData.bestiary !== 'object') saveData.bestiary = {};
  const existing = saveData.bestiary[bossId];
  if (existing && (existing.seen || (existing.kills || 0) > 0)) {
    existing.seen = true;
    existing.seenCount = Math.max(1, (existing.seenCount || 1) + 1);
    return {
      unlocked: false,
      alreadyUnlocked: true,
      state: (existing.kills || 0) > 0 ? 'defeated' : 'seen',
      entry: existing,
    };
  }
  const entry = {
    seen: true,
    seenCount: 1,
    kills: 0,
    fastestSec: 9999,
    firstSeenAtMs: Math.max(0, Math.floor(Number(nowMs) || 0)),
  };
  saveData.bestiary[bossId] = entry;
  return { unlocked: true, alreadyUnlocked: false, state: 'seen', entry };
}

export function recordBossDefeat(saveData, bossId, clearSec = 30, nowMs = Date.now()) {
  if (!saveData || !bossId) return { unlocked: false, firstDefeat: false, alreadyDefeated: false, state: 'masked', entry: null };
  if (!saveData.bestiary || typeof saveData.bestiary !== 'object') saveData.bestiary = {};
  const prev = saveData.bestiary[bossId];
  const wasSeen = Boolean(prev && (prev.seen || (prev.kills || 0) > 0));
  const wasDefeated = Boolean(prev && (prev.kills || 0) > 0);
  const cur = prev || {
    seen: true,
    seenCount: 0,
    kills: 0,
    fastestSec: 9999,
    firstSeenAtMs: Math.max(0, Math.floor(Number(nowMs) || 0)),
  };
  cur.seen = true;
  cur.kills = (cur.kills || 0) + 1;
  cur.seenCount = Math.max(cur.kills, cur.seenCount || 0);
  cur.fastestSec = Math.min(cur.fastestSec || 9999, Math.max(1, Math.round(clearSec)));
  if (!cur.firstSeenAtMs) cur.firstSeenAtMs = Math.max(0, Math.floor(Number(nowMs) || 0));
  saveData.bestiary[bossId] = cur;
  return {
    unlocked: !wasSeen,
    firstDefeat: !wasDefeated,
    alreadyDefeated: wasDefeated,
    state: 'defeated',
    entry: cur,
  };
}

export function recordDiscoveredItem(saveData, itemId) {
  if (!saveData || !itemId || String(itemId).startsWith('rand_') || String(itemId).startsWith('starter_')) {
    return { unlocked: false, alreadyUnlocked: false, ignored: true, itemId: itemId || null };
  }
  if (!Array.isArray(saveData.discoveredItems)) saveData.discoveredItems = [];
  if (!saveData.discoveredItems.includes(itemId)) {
    saveData.discoveredItems.push(itemId);
    return { unlocked: true, alreadyUnlocked: false, ignored: false, itemId };
  }
  return { unlocked: false, alreadyUnlocked: true, ignored: false, itemId };
}

export function getBestiaryDisplayEntry(saveData, bossMeta) {
  if (!bossMeta || !bossMeta.id) {
    return { id: '', state: 'masked', icon: '?', name: '???', subtitle: '???', detail: '???', tooltip: '???', searchable: false, searchText: '' };
  }
  const state = getBestiaryEntryState(saveData, bossMeta.id);
  if (state === 'masked') {
    return {
      id: bossMeta.id,
      state: 'masked',
      icon: '?',
      name: '???',
      subtitle: '???',
      detail: 'Not yet encountered',
      tooltip: '???',
      searchable: false,
      searchText: '',
    };
  }
  const rec = saveData.bestiary[bossMeta.id];
  if (state === 'seen') {
    const seenLabel = `Faced ${rec.seenCount || 1}x · Undefeated`;
    return {
      id: bossMeta.id,
      state: 'seen',
      icon: '?',
      name: bossMeta.name,
      subtitle: 'Encountered',
      detail: seenLabel,
      tooltip: `${bossMeta.name} — Encountered`,
      searchable: true,
      searchText: String(bossMeta.name || '').toLowerCase(),
    };
  }
  const defeatedDetail = `Slain ${rec.kills}x (${rec.fastestSec}s)`;
  return {
    id: bossMeta.id,
    state: 'defeated',
    icon: '✦',
    name: bossMeta.name,
    subtitle: bossMeta.title || 'Defeated',
    detail: defeatedDetail,
    tooltip: `${bossMeta.name}${bossMeta.title ? ` (${bossMeta.title})` : ''} — ${defeatedDetail}`,
    searchable: true,
    searchText: `${bossMeta.name || ''} ${bossMeta.title || ''} ${bossMeta.element || ''}`.toLowerCase(),
  };
}

export function getGrailDisplayEntry(saveData, itemMeta) {
  if (!itemMeta || !itemMeta.id) {
    return { id: '', state: 'masked', icon: '?', name: '???', rarity: 'Unknown', type: '???', detail: '???', tooltip: '???', color: null, searchable: false, searchText: '' };
  }
  const found = Boolean(Array.isArray(saveData?.discoveredItems) && saveData.discoveredItems.includes(itemMeta.id));
  if (!found) {
    return {
      id: itemMeta.id,
      state: 'masked',
      icon: '?',
      name: '???',
      rarity: 'Unknown',
      type: '???',
      detail: '???',
      tooltip: '???',
      color: null,
      searchable: false,
      searchText: '',
    };
  }
  return {
    id: itemMeta.id,
    state: 'discovered',
    icon: '◆',
    name: itemMeta.name,
    rarity: itemMeta.rarity,
    type: itemMeta.type,
    detail: `${itemMeta.rarity} ${itemMeta.type}`,
    tooltip: `${itemMeta.name} — ${itemMeta.rarity} ${itemMeta.type}`,
    color: itemMeta.rarity,
    searchable: true,
    searchText: `${itemMeta.name || ''} ${itemMeta.rarity || ''} ${itemMeta.type || ''}`.toLowerCase(),
  };
}

export const AVATAR_SET_FORMS_CATALOG = Object.freeze([
  { id: 'sunfire', setKey: 'SUNFIRE', name: 'Sunfire Seraph', detail: '3-Piece Sunfire Dominion Set Form · Solar Wings & Burn Aura' },
  { id: 'ice', setKey: 'FROSTBOUND', name: 'Glacial Sovereign', detail: '3-Piece Frostbound Sovereign Set Form · Rime Aegis & Frost Novas' },
  { id: 'swarm', setKey: 'VENOM', name: 'Venom Swarm Host', detail: '3-Piece Venom Hive Set Form · Plagued Carapace & Toxic Orbitals' },
  { id: 'tempest', setKey: 'TEMPEST', name: 'Tempest Conduit', detail: '3-Piece Tempest Arc Set Form · Chain Storm & Lightning Dash' },
  { id: 'void', setKey: 'VOID', name: 'Void Reaver', detail: '3-Piece Void Eclipse Set Form · Singularity Shroud & Rift Blades' },
  { id: 'werewolf', setKey: 'MOONFANG', name: 'Moonfang Lycan', detail: '3-Piece Moonfang Alpha Set Form · Apex Werewolf Beast Rig' },
]);

export function recordDiscoveredForm(saveData, formId) {
  const valid = AVATAR_SET_FORMS_CATALOG.some((f) => f.id === formId);
  if (!saveData || !valid) {
    return { unlocked: false, alreadyUnlocked: false, ignored: true, formId: formId || null };
  }
  if (!Array.isArray(saveData.discoveredForms)) saveData.discoveredForms = [];
  if (!saveData.discoveredForms.includes(formId)) {
    saveData.discoveredForms.push(formId);
    return { unlocked: true, alreadyUnlocked: false, ignored: false, formId };
  }
  return { unlocked: false, alreadyUnlocked: true, ignored: false, formId };
}

export function getAvatarFormDisplayEntry(saveData, formMeta) {
  if (!formMeta || !formMeta.id) {
    return { id: '', state: 'masked', icon: '?', name: '???', detail: '???', tooltip: '???', searchable: false, searchText: '' };
  }
  const unlocked = Boolean(Array.isArray(saveData?.discoveredForms) && saveData.discoveredForms.includes(formMeta.id));
  if (!unlocked) {
    return {
      id: formMeta.id,
      state: 'masked',
      icon: '?',
      name: '???',
      detail: '???',
      tooltip: '???',
      searchable: false,
      searchText: '',
    };
  }
  return {
    id: formMeta.id,
    state: 'discovered',
    icon: '✦',
    name: formMeta.name,
    detail: formMeta.detail,
    tooltip: `${formMeta.name} — ${formMeta.detail}`,
    searchable: true,
    searchText: `${formMeta.name} ${formMeta.setKey} ${formMeta.detail}`.toLowerCase(),
  };
}

export function filterMaskedCodexEntries(displayEntries, query = '') {
  if (!Array.isArray(displayEntries)) return [];
  const q = String(query || '').trim().toLowerCase();
  if (!q) return displayEntries;
  return displayEntries.filter((entry) => entry && entry.searchable && entry.searchText.includes(q));
}

export function recordMobEncountered(saveData, mobId) {
  if (!saveData || typeof mobId !== 'string' || !mobId) {
    return { unlocked: false, alreadyUnlocked: false, mobId: mobId || null };
  }
  if (!Array.isArray(saveData.discoveredMobs)) saveData.discoveredMobs = [];
  if (!saveData.discoveredMobs.includes(mobId)) {
    saveData.discoveredMobs.push(mobId);
    return { unlocked: true, alreadyUnlocked: false, mobId };
  }
  return { unlocked: false, alreadyUnlocked: true, mobId };
}

export function getMobBestiaryDisplayEntry(saveData, mobId, mobName, baseSkillSpec = null) {
  const seen = Boolean(Array.isArray(saveData?.discoveredMobs) && saveData.discoveredMobs.includes(mobId));
  if (!seen) {
    return {
      id: mobId,
      masked: true,
      state: 'masked',
      icon: '?',
      name: '???',
      subtitle: '???',
      dropSkillName: '???',
      detail: 'Encounter mob in Citadel to unmask its Drop Skill',
      tooltip: '???',
      searchable: false,
      searchText: '',
    };
  }
  const dropSkillName = baseSkillSpec ? baseSkillSpec.name : 'No Drop Skill';
  const detail = baseSkillSpec
    ? `Drop Skill: ${baseSkillSpec.name} (${baseSkillSpec.id})`
    : 'Standard Citadel Foe';
  return {
    id: mobId,
    masked: false,
    state: 'discovered',
    icon: '◆',
    name: mobName || mobId,
    subtitle: baseSkillSpec ? `${baseSkillSpec.id} Carrier` : 'Citadel Mob',
    dropSkillName,
    detail,
    tooltip: `${mobName || mobId} — ${detail}`,
    searchable: true,
    searchText: `${mobName || mobId} ${dropSkillName} ${baseSkillSpec?.id || ''}`.toLowerCase(),
  };
}

export function recordDiscoveredDropCombo(saveData, comboKey) {
  if (!saveData || typeof comboKey !== 'string' || !comboKey) {
    return { unlocked: false, alreadyUnlocked: false, comboKey: comboKey || null };
  }
  if (!Array.isArray(saveData.discoveredDropCombos)) saveData.discoveredDropCombos = [];
  if (!saveData.discoveredDropCombos.includes(comboKey)) {
    saveData.discoveredDropCombos.push(comboKey);
    return { unlocked: true, alreadyUnlocked: false, comboKey };
  }
  return { unlocked: false, alreadyUnlocked: true, comboKey };
}

export function getDropComboGrailEntry(saveData, comboSpec) {
  const key = comboSpec?.key || '';
  const found = Boolean(key && Array.isArray(saveData?.discoveredDropCombos) && saveData.discoveredDropCombos.includes(key));
  if (!found || !comboSpec) {
    return {
      id: key,
      masked: true,
      state: 'masked',
      icon: '?',
      name: '???',
      detail: 'Fuse skills from slain carriers to discover',
      tooltip: '???',
      searchable: false,
      searchText: '',
    };
  }
  const detail = `${comboSpec.idA}+${comboSpec.idB} · ${comboSpec.concept}`;
  return {
    id: key,
    masked: false,
    state: 'discovered',
    icon: '✦',
    name: comboSpec.name,
    color: comboSpec.color,
    detail,
    tooltip: `${comboSpec.name} — ${detail}`,
    searchable: true,
    searchText: `${comboSpec.name} ${comboSpec.idA} ${comboSpec.idB} ${comboSpec.concept}`.toLowerCase(),
  };
}

export function recordDiscoveredReaction(saveData, reactionId) {
  if (!saveData || typeof reactionId !== 'string' || !reactionId) {
    return { unlocked: false, alreadyUnlocked: false, reactionId: reactionId || null };
  }
  if (!Array.isArray(saveData.discoveredReactions)) saveData.discoveredReactions = [];
  if (!saveData.discoveredReactions.includes(reactionId)) {
    saveData.discoveredReactions.push(reactionId);
    return { unlocked: true, alreadyUnlocked: false, reactionId };
  }
  return { unlocked: false, alreadyUnlocked: true, reactionId };
}

export function getReactionGrailEntry(saveData, reactionSpec) {
  const id = reactionSpec?.id || '';
  const found = Boolean(id && Array.isArray(saveData?.discoveredReactions) && saveData.discoveredReactions.includes(id));
  if (!found || !reactionSpec) {
    return {
      id,
      masked: true,
      state: 'masked',
      icon: '?',
      name: '???',
      detail: 'Trigger elemental interaction in combat to record',
      tooltip: '???',
      searchable: false,
      searchText: '',
    };
  }
  return {
    id,
    masked: false,
    state: 'discovered',
    icon: '⚡',
    name: reactionSpec.name,
    color: reactionSpec.colorHex,
    detail: reactionSpec.desc,
    tooltip: `${reactionSpec.name} — ${reactionSpec.desc}`,
    searchable: true,
    searchText: `${reactionSpec.name} ${reactionSpec.desc}`.toLowerCase(),
  };
}

export const ACHIEVEMENTS_CATALOG = Object.freeze([
  { id: 'first_blood', title: 'First Warden Down', desc: 'Defeat your first Citadel boss.' },
  { id: 'depth_15', title: 'Past the Threshold', desc: 'Reach Main Level 16 (Rotation II).' },
  { id: 'citadel_cleared', title: 'Twin Eclipse Broken', desc: 'Clear Level 31 (Pip & Pop).' },
  { id: 'ng_plus_1', title: 'Second Descent', desc: 'Clear New Game Plus 1.' },
  { id: 'five_signs', title: 'Keeper of Five Signs', desc: 'Collect all 5 hidden Signs.' },
  { id: 'jamina_found', title: 'At Least You Found Her', desc: 'Gather all 5 Feathers and unlock Sister Sahra.' },
  { id: 'hollow_oath', title: 'Bell of Ash', desc: 'Defeat the optional Hollow Warden via 3 Summoning Stones.' },
  { id: 'pork_vault', title: 'Gilded Pantry', desc: 'Clear the secret Pork King encounter.' },
  { id: 'codex_50', title: 'Relic Archivist', desc: 'Discover 50 named items in the Codex.' },
  { id: 'codex_all', title: 'Grand Metallurgist', desc: 'Discover all 233 named items.' },
]);

export function evaluateAchievements(saveData) {
  if (!saveData || typeof saveData !== 'object') return [];
  if (!Array.isArray(saveData.achievements)) saveData.achievements = [];
  const unlocked = new Set(saveData.achievements);
  const newlyUnlocked = [];
  const award = (id, cond) => {
    if (cond && !unlocked.has(id)) {
      unlocked.add(id);
      saveData.achievements.push(id);
      newlyUnlocked.push(id);
    }
  };
  const bossKills = getDefeatedBossCount(saveData);
  award('first_blood', bossKills >= 1);
  award('depth_15', (saveData.stats?.highestWave || 1) >= 16);
  award('citadel_cleared', (saveData.stats?.victories || 0) >= 1);
  award('ng_plus_1', (saveData.stats?.highestClearedNgPlus || 0) >= 1);
  award('five_signs', (saveData.secrets?.signsCollected?.length || 0) >= 5);
  award('jamina_found', Boolean(saveData.secrets?.jaminaFound));
  award('hollow_oath', Boolean(saveData.secrets?.hollowWardenCleared));
  award('pork_vault', Boolean(saveData.secrets?.porkKingCleared));
  award('codex_50', (saveData.discoveredItems?.length || 0) >= 50);
  award('codex_all', (saveData.discoveredItems?.length || 0) >= 233);
  return newlyUnlocked;
}

export function exportSaveJson(saveData) {
  return JSON.stringify(migrateAndSanitizeSave(saveData), null, 2);
}

export function importSaveJson(jsonStr, storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  const raw = typeof jsonStr === 'string' && jsonStr.startsWith('RLE1:')
    ? decodeRleString(jsonStr)
    : jsonStr;
  const clean = migrateAndSanitizeSave(JSON.parse(raw));
  writeSaveData(clean, storage, { preserveRevision: false });
  return clean;
}

export function exportSaveRle(saveData) {
  const compactJson = JSON.stringify(migrateAndSanitizeSave(saveData));
  return encodeRleString(compactJson);
}

export function importSaveRle(encodedStr, storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  return importSaveJson(encodedStr, storage);
}

export function isStashUnlocked(saveData) {
  return Boolean(saveData && (saveData.stashUnlocked || (saveData.stats?.victories || 0) >= 1));
}

export function extractItemsToStash(saveData, selectedItems = []) {
  if (!isStashUnlocked(saveData)) {
    return { ok: false, reason: 'STASH_LOCKED_FIRST_PLAYTHROUGH', extracted: [] };
  }
  if (!Array.isArray(selectedItems) || selectedItems.length === 0) {
    return { ok: false, reason: 'NO_ITEMS_SELECTED', extracted: [] };
  }
  if (selectedItems.length > MAX_EXTRACTION_PER_RUN) {
    return { ok: false, reason: 'EXTRACTION_OVER_3_LIMIT', extracted: [] };
  }
  if (!Array.isArray(saveData.stash)) saveData.stash = [];
  if (saveData.stash.length + selectedItems.length > MAX_STASH_CAPACITY) {
    return { ok: false, reason: 'STASH_FULL', extracted: [] };
  }

  saveData.stashUnlocked = true;
  const stamp = Date.now();
  const extracted = [];
  for (let i = 0; i < selectedItems.length; i++) {
    const src = selectedItems[i];
    if (!src || typeof src !== 'object') continue;
    const cloned = JSON.parse(JSON.stringify(src));
    cloned.extractedAt = stamp;
    saveData.stash.push(cloned);
    extracted.push(cloned);
  }
  return { ok: true, extracted, stashCount: saveData.stash.length };
}

export function withdrawStashItem(saveData, stashIndex) {
  if (!isStashUnlocked(saveData)) {
    return { ok: false, reason: 'STASH_LOCKED_FIRST_PLAYTHROUGH', item: null };
  }
  if (!Array.isArray(saveData.stash) || stashIndex < 0 || stashIndex >= saveData.stash.length) {
    return { ok: false, reason: 'INVALID_STASH_INDEX', item: null };
  }
  const [removed] = saveData.stash.splice(stashIndex, 1);
  return { ok: true, item: JSON.parse(JSON.stringify(removed)) };
}

export function removeStashItem(saveData, stashIndex) {
  if (!Array.isArray(saveData?.stash) || stashIndex < 0 || stashIndex >= saveData.stash.length) return false;
  saveData.stash.splice(stashIndex, 1);
  return true;
}

export function pollGamepadInput(prevButtons = {}) {
  if (typeof navigator === 'undefined' || !navigator.getGamepads) {
    return { connected: false, mx: 0, my: 0, aimX: 0, aimY: 0, hasAimStick: false, fire: false, dashEdge: false, sigEdge: false, potionEdge: false, pauseEdge: false, nextButtons: prevButtons };
  }
  const pads = navigator.getGamepads();
  const pad = pads && Array.from(pads).find((p) => p && p.connected);
  if (!pad) {
    return { connected: false, mx: 0, my: 0, aimX: 0, aimY: 0, hasAimStick: false, fire: false, dashEdge: false, sigEdge: false, potionEdge: false, pauseEdge: false, nextButtons: prevButtons };
  }

  const dead = 0.18;
  const lx = Math.abs(pad.axes[0] || 0) > dead ? pad.axes[0] : 0;
  const ly = Math.abs(pad.axes[1] || 0) > dead ? pad.axes[1] : 0;
  const rx = Math.abs(pad.axes[2] || 0) > dead ? pad.axes[2] : 0;
  const ry = Math.abs(pad.axes[3] || 0) > dead ? pad.axes[3] : 0;

  const isDown = (idx) => Boolean(pad.buttons[idx]?.pressed);
  const dashDown = isDown(0) || isDown(4);
  const potDown = isDown(3);
  const pauseDown = isDown(9);
  const fireDown = isDown(7) || Math.hypot(rx, ry) > 0.35;

  const nextButtons = { dashDown, sigDown: false, potDown, pauseDown };
  return {
    connected: true,
    mx: lx,
    my: ly,
    aimX: rx,
    aimY: ry,
    hasAimStick: Math.hypot(rx, ry) > 0.25,
    fire: fireDown,
    dashEdge: dashDown && !prevButtons.dashDown,
    sigEdge: false,
    potionEdge: potDown && !prevButtons.potDown,
    pauseEdge: pauseDown && !prevButtons.pauseDown,
    nextButtons,
  };
}

/**
 * Records a completed or skipped Tier 1 / Tier 2 cinematicId in saveData.cinematicsSeen
 * (and activeRun.seenTriggers when a run is active) so story cutscenes fire once per
 * campaign progression and never re-trigger on reload.
 */
export function recordCinematicSeen(saveData, cinematicId) {
  if (!saveData || typeof saveData !== 'object') return false;
  const cleanId = typeof cinematicId === 'string' ? cinematicId.trim().slice(0, 64) : '';
  if (!cleanId) return false;
  if (!Array.isArray(saveData.cinematicsSeen)) saveData.cinematicsSeen = [];
  let added = false;
  if (!saveData.cinematicsSeen.includes(cleanId)) {
    saveData.cinematicsSeen.push(cleanId);
    if (saveData.cinematicsSeen.length > 128) {
      saveData.cinematicsSeen = saveData.cinematicsSeen.slice(-128);
    }
    added = true;
  }
  if (saveData.activeRun && typeof saveData.activeRun === 'object') {
    if (!Array.isArray(saveData.activeRun.seenTriggers)) saveData.activeRun.seenTriggers = [];
    if (!saveData.activeRun.seenTriggers.includes(cleanId)) {
      saveData.activeRun.seenTriggers.push(cleanId);
      if (saveData.activeRun.seenTriggers.length > 128) {
        saveData.activeRun.seenTriggers = saveData.activeRun.seenTriggers.slice(-128);
      }
    }
  }
  return added;
}

export function hasCinematicBeenSeen(saveData, cinematicId) {
  if (!saveData || typeof saveData !== 'object' || !cinematicId) return false;
  const cleanId = String(cinematicId).trim();
  if (!cleanId) return false;
  if (Array.isArray(saveData.cinematicsSeen) && saveData.cinematicsSeen.includes(cleanId)) {
    return true;
  }
  if (Array.isArray(saveData.activeRun?.seenTriggers) && saveData.activeRun.seenTriggers.includes(cleanId)) {
    return true;
  }
  return false;
}

export function getSeenCinematicIds(saveData) {
  if (!saveData || typeof saveData !== 'object') return [];
  const a = Array.isArray(saveData.cinematicsSeen) ? saveData.cinematicsSeen : [];
  const b = Array.isArray(saveData.activeRun?.seenTriggers) ? saveData.activeRun.seenTriggers : [];
  return Array.from(new Set([...a, ...b]));
}

