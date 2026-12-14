/**
 * KIZUNA Modular Item Art Engine, Material Grammar & Offscreen Icon Atlas
 *
 * Builds deterministic, component-level Canvas2D equipment artwork for all 9 item classes
 * and all 233 Unique, Set, and Mythic ("UP") items plus Magic/Rare drops.
 *
 * Design rules:
 *  - Component-level silhouette first (blade/head, guard/frame, handle/shaft, pommel/emblem, motif).
 *  - Distinct material surface grammar (steel, obsidian, frost_crystal, tarnished_gold, ancient_bronze,
 *    carved_bone, lacquered_wood, void_onyx, astral_brass, toxic_chitin).
 *  - Aura / Energy layer is strictly separable (auraOn = false must preserve full item recognizability).
 *  - Offscreen cached Canvas2D icon atlas for sustained 60 FPS on integrated graphics.
 */

import {
  BASE_TYPES_TABLE,
  MASTER_233_ITEMS_CATALOG,
} from '../../kizuna-2-handoff/scripts/lib/kizuna_items_db_233.mjs';
import { DROP_SKILL_RADIUS_RULES } from './contracts.mjs';

export const MATERIAL_GRAMMAR = Object.freeze({
  forged_steel: {
    id: 'forged_steel',
    label: 'Forged Steel',
    hi: '#f1f5f9',
    mid: '#94a3b8',
    shadow: '#334155',
    rim: '#e2e8f0',
    trim: '#cbd5e1',
    texture: 'grain',
  },
  obsidian_volcanic: {
    id: 'obsidian_volcanic',
    label: 'Volcanic Obsidian',
    hi: '#fb923c',
    mid: '#3b1d22',
    shadow: '#14090c',
    rim: '#f97316',
    trim: '#9a3412',
    texture: 'veins',
  },
  frost_crystal: {
    id: 'frost_crystal',
    label: 'Glacial Crystal',
    hi: '#e0f2fe',
    mid: '#38bdf8',
    shadow: '#0c4a6e',
    rim: '#bae6fd',
    trim: '#7dd3fc',
    texture: 'facets',
  },
  tarnished_gold: {
    id: 'tarnished_gold',
    label: 'Tarnished Gold',
    hi: '#fef08a',
    mid: '#c9a227',
    shadow: '#5c430d',
    rim: '#fde047',
    trim: '#eab308',
    texture: 'filigree',
  },
  ancient_bronze: {
    id: 'ancient_bronze',
    label: 'Ancient Bronze',
    hi: '#fdba74',
    mid: '#a16227',
    shadow: '#45240d',
    rim: '#f59e0b',
    trim: '#b45309',
    texture: 'rivets',
  },
  carved_bone: {
    id: 'carved_bone',
    label: 'Carved Ivory & Bone',
    hi: '#fefce8',
    mid: '#d6cbb0',
    shadow: '#575040',
    rim: '#f5f0dc',
    trim: '#a89f85',
    texture: 'ribs',
  },
  lacquered_wood: {
    id: 'lacquered_wood',
    label: 'Lacquered Hardwood',
    hi: '#b45309',
    mid: '#6b3617',
    shadow: '#2b1407',
    rim: '#d97706',
    trim: '#92400e',
    texture: 'wood',
  },
  void_onyx: {
    id: 'void_onyx',
    label: 'Void Onyx',
    hi: '#e9d5ff',
    mid: '#581c87',
    shadow: '#170726',
    rim: '#c084fc',
    trim: '#9333ea',
    texture: 'facets',
  },
  astral_brass: {
    id: 'astral_brass',
    label: 'Astral Clockwork Brass',
    hi: '#fef9c3',
    mid: '#ca8a04',
    shadow: '#422006',
    rim: '#fde047',
    trim: '#38bdf8',
    texture: 'filigree',
  },
  toxic_chitin: {
    id: 'toxic_chitin',
    label: 'Venom Chitin',
    hi: '#bbf7d0',
    mid: '#15803d',
    shadow: '#052e16',
    rim: '#4ade80',
    trim: '#22c55e',
    texture: 'ribs',
  },
});

export const COMPONENT_OPTIONS_BY_TYPE = Object.freeze({
  Sword: {
    primaryShapes: ['straight_fullered', 'curved_katana', 'flamberge_wave', 'broad_cleaver', 'crystal_spire', 'rapier_needle', 'hooked_cutlass', 'runed_greatsword'],
    guards: ['t_bar', 'winged', 'crescent', 'horned_bronze', 'basket', 'gear_collar'],
    handles: ['leather_wrap', 'cord_diamond', 'brass_coil', 'bone_ribbed'],
    pommels: ['orb', 'teardrop', 'prism', 'skull', 'gear_ring', 'fang'],
    motifs: ['none', 'fuller_rune', 'serrated_back', 'ember_vein', 'frost_edge', 'twin_barbs', 'void_eye'],
  },
  Dagger: {
    primaryShapes: ['stiletto', 'kris_wave', 'assassin_serrated', 'curved_talon', 'brass_ward', 'chain_hook'],
    guards: ['needle_bar', 'twin_fang', 'knuckle_hook', 'chain_ring', 'crescent'],
    handles: ['leather_wrap', 'cord_diamond', 'brass_coil', 'bone_ribbed'],
    pommels: ['fang', 'orb', 'ring_loop', 'prism', 'skull'],
    motifs: ['none', 'drip_groove', 'serrated_back', 'venom_vein', 'frost_edge', 'shadow_notch'],
  },
  Spear: {
    primaryShapes: ['leaf_halberd', 'crystal_lance', 'trident_fork', 'solar_pike', 'banner_glaive', 'serrated_harpoon'],
    guards: ['iron_rivet', 'snowflake_collar', 'solar_disk', 'dragon_wing', 'thorn_ring'],
    handles: ['ash_wood', 'gilded_pole', 'ebony_shaft', 'frost_core'],
    pommels: ['ferrule', 'weighted_cone', 'prism', 'twin_spike'],
    motifs: ['none', 'phoenix_barbs', 'frost_facets', 'tassel_banner', 'lightning_arc', 'venom_grooves'],
  },
  Crossbow: {
    primaryShapes: ['recurve_horn', 'mechanical_rail', 'thorn_twin', 'dragon_wing', 'heavy_steel'],
    guards: ['iron_stirrup', 'gear_crank', 'scope_sight', 'horn_crest'],
    handles: ['walnut_stock', 'obsidian_rail', 'brass_frame', 'ivory_carved'],
    pommels: ['silver_quarrel', 'incendiary_bolt', 'void_spike', 'storm_bolt'],
    motifs: ['none', 'twin_cables', 'scope_prism', 'ember_chamber', 'frost_limbs'],
  },
  Javelin: {
    primaryShapes: ['barbed_broad', 'winged_plume', 'lightning_fork', 'venom_needle', 'honey_spined', 'lunar_crescent', 'doom_harpoon'],
    guards: ['balance_wrap', 'collar_fins', 'brass_rings', 'thorn_crown', 'crescent_guard'],
    handles: ['ash_wood', 'gilded_reed', 'dark_carbon', 'ivory_shaft'],
    pommels: ['fletched_tail', 'spike_butt', 'orb_counterweight', 'prism_tail'],
    motifs: ['none', 'feathered_shaft', 'spiral_flute', 'charged_tip', 'wave_barb'],
  },
  Wand: {
    primaryShapes: ['faceted_crystal', 'void_claw_prism', 'solar_sunburst', 'chronomancer_astrolabe', 'skull_effigy', 'honey_comb_drop'],
    guards: ['twin_prongs', 'gear_halo', 'vine_thorns', 'serpent_coil', 'winged_bezel'],
    handles: ['carved_ebony', 'ivory_fluted', 'gilded_reed', 'twisted_branch'],
    pommels: ['prism', 'orb', 'ring_loop', 'crescent'],
    motifs: ['none', 'floating_ring', 'rune_spiral', 'dual_pendulum', 'core_shard'],
  },
  Staff: {
    primaryShapes: ['glacial_cathedral', 'crescent_moon', 'astral_armillary', 'phoenix_spire', 'clockwork_pendulum', 'void_monolith', 'ledger_candelabra'],
    guards: ['snowflake_collar', 'twin_wings', 'gear_cradle', 'thorn_wrap', 'scroll_brackets'],
    handles: ['gnarled_oak', 'runed_basalt', 'brass_conduit', 'crystal_stave'],
    pommels: ['ferrule', 'prism', 'weighted_orb', 'twin_prong'],
    motifs: ['none', 'suspended_gem', 'rune_ribbon', 'orbital_rings', 'chain_charm'],
  },
  Shield: {
    primaryShapes: ['heater', 'round_targe', 'pavise_tower', 'hex_carapace', 'kite', 'spiked_buckler', 'peel_oval'],
    guards: ['riveted_iron', 'gilded_scroll', 'frost_shards', 'thorns', 'gear_teeth', 'bone_rim'],
    handles: ['leather_strap', 'steel_boss', 'brass_bezel'],
    pommels: ['frost_star', 'sun_emblem', 'null_sigil', 'anchor', 'crown', 'honey_hex', 'dragon_crest', 'skull_boss'],
    motifs: ['none', 'crossed_bands', 'faceted_plate', 'rivet_arc', 'claw_marks'],
  },
  Charm: {
    primaryShapes: ['faceted_gem', 'compass_astrolabe', 'hourglass', 'chalice_goblet', 'ward_key', 'scroll_tome', 'crown_charm', 'pearl_shell', 'coin_medallion'],
    guards: ['filigree_gold', 'clockwork_ring', 'chained_iron', 'crystal_cage', 'bone_talon', 'honeycomb_bezel'],
    handles: ['chain_loop', 'silk_cord', 'ribbon_clasp'],
    pommels: ['void_eye', 'frost_prism', 'ember_core', 'sun_seal', 'twin_wings', 'poison_drop'],
    motifs: ['none', 'orbit_halo', 'pendant_tassel', 'engraved_seal', 'twin_gems'],
  },
});

const ELEM_AURA_COLORS = Object.freeze({
  physical: { glow: '#e2e8f0', core: '#f8fafc', particle: 'slash' },
  fire:     { glow: '#fb923c', core: '#fef08a', particle: 'embers' },
  ice:      { glow: '#38bdf8', core: '#e0f2fe', particle: 'shards' },
  lightning:{ glow: '#facc15', core: '#fef9c3', particle: 'arcs' },
  poison:   { glow: '#4ade80', core: '#bbf7d0', particle: 'spores' },
  void:     { glow: '#c084fc', core: '#f3e8ff', particle: 'rings' },
});

export const BOSS_ITEM_OWNERSHIP_MAP = Object.freeze({
  glacierpendant: { bossId: 'frost', bossName: 'Frost', motifTag: 'frost_queen_crown' },
  frostlance:     { bossId: 'frost', bossName: 'Frost', motifTag: 'frost_queen_spire' },
  frostshield:    { bossId: 'frost', bossName: 'Frost', motifTag: 'frost_queen_star' },
  roninscode:     { bossId: 'ronin', bossName: 'Ronin', motifTag: 'ronin_crest' },
  seppukublade:   { bossId: 'ronin', bossName: 'Ronin', motifTag: 'ronin_katana' },
  duelistrapier:  { bossId: 'ronin', bossName: 'Ronin', motifTag: 'ronin_duel' },
  nightweave:     { bossId: 'isoka', bossName: 'Isoka', motifTag: 'isoka_gum' },
  assassinsblade: { bossId: 'isoka', bossName: 'Isoka', motifTag: 'isoka_blade' },
  twinfangdagger: { bossId: 'isoka', bossName: 'Isoka', motifTag: 'isoka_fang' },
  mooncollar:     { bossId: 'moonhowl', bossName: 'Moonhowl', motifTag: 'moonhowl_lunar' },
  moonlance:      { bossId: 'moonhowl', bossName: 'Moonhowl', motifTag: 'moonhowl_fang' },
  moonshield:     { bossId: 'moonhowl', bossName: 'Moonhowl', motifTag: 'moonhowl_crescent' },
  emberheartpendant: { bossId: 'lina_reverse', bossName: 'Lina Reverse', motifTag: 'lina_flame' },
  pyrebrand:      { bossId: 'lina_reverse', bossName: 'Lina Reverse', motifTag: 'lina_flame' },
  embershield:    { bossId: 'lina_reverse', bossName: 'Lina Reverse', motifTag: 'lina_flame' },
  wobbleflask:    { bossId: 'wobble', bossName: 'Wobble', motifTag: 'wobble_jester' },
  wobbleshield:   { bossId: 'wobble', bossName: 'Wobble', motifTag: 'wobble_jester' },
  squeakhammer:   { bossId: 'wobble', bossName: 'Wobble', motifTag: 'wobble_jester' },
  stinger:        { bossId: 'forge_crimson_hornet', bossName: 'Crimson Hornet', motifTag: 'hornet_chitin' },
  emberjavelin:   { bossId: 'forge_crimson_hornet', bossName: 'Crimson Hornet', motifTag: 'hornet_chitin' },
  emberwand:      { bossId: 'forge_crimson_hornet', bossName: 'Crimson Hornet', motifTag: 'hornet_chitin' },
  toxinpendant:   { bossId: 'forge_broodmother_widow', bossName: 'Broodmother Widow', motifTag: 'widow_fang' },
  viperfang:      { bossId: 'forge_broodmother_widow', bossName: 'Broodmother Widow', motifTag: 'widow_fang' },
  carapace:       { bossId: 'forge_broodmother_widow', bossName: 'Broodmother Widow', motifTag: 'widow_carapace' },
  colossusbelt:   { bossId: 'forge_scarab_juggernaut', bossName: 'Scarab Juggernaut', motifTag: 'scarab_plating' },
  ironplating:    { bossId: 'forge_scarab_juggernaut', bossName: 'Scarab Juggernaut', motifTag: 'scarab_plating' },
  portcullis:     { bossId: 'forge_scarab_juggernaut', bossName: 'Scarab Juggernaut', motifTag: 'scarab_gate' },
  honeycomb:      { bossId: 'honeybear', bossName: 'Honeybear', motifTag: 'honey_hex' },
  bearclaw:       { bossId: 'honeybear', bossName: 'Honeybear', motifTag: 'bear_claw' },
  honeywand:      { bossId: 'honeybear', bossName: 'Honeybear', motifTag: 'honey_hex' },
  honeydipper:    { bossId: 'vespa', bossName: 'Queen Vespa', motifTag: 'vespa_royal' },
  honeyjavelin:   { bossId: 'vespa', bossName: 'Queen Vespa', motifTag: 'vespa_royal' },
  honeystaff:     { bossId: 'vespa', bossName: 'Queen Vespa', motifTag: 'vespa_royal' },
  porkcrown:      { bossId: 'porkking', bossName: 'Pork King', motifTag: 'pork_crown' },
  mudflinger:     { bossId: 'porkking', bossName: 'Pork King', motifTag: 'pork_tusk' },
  hamhammer:      { bossId: 'porkking', bossName: 'Pork King', motifTag: 'pork_meat' },
  heartmountain:  { bossId: 'gargantua', bossName: 'Gargantua', motifTag: 'monolith_stone' },
  boulderfist:    { bossId: 'gargantua', bossName: 'Gargantua', motifTag: 'monolith_stone' },
  mountainshard:  { bossId: 'gargantua', bossName: 'Gargantua', motifTag: 'monolith_stone' },
  thunderheartpendant: { bossId: 'conductor', bossName: 'The Conductor', motifTag: 'conductor_brass' },
  baton:          { bossId: 'conductor', bossName: 'The Conductor', motifTag: 'conductor_brass' },
  galvanicshield: { bossId: 'conductor', bossName: 'The Conductor', motifTag: 'conductor_brass' },
  furnacecore:    { bossId: 'dreadnot', bossName: 'Dreadnought', motifTag: 'dreadnot_furnace' },
  siegecannon:    { bossId: 'dreadnot', bossName: 'Dreadnought', motifTag: 'dreadnot_cannon' },
  doomstaff:      { bossId: 'dreadnot', bossName: 'Dreadnought', motifTag: 'dreadnot_furnace' },
  fedora:         { bossId: 'indie', bossName: 'Indie', motifTag: 'indie_relic' },
  bullwhip:       { bossId: 'indie', bossName: 'Indie', motifTag: 'indie_whip' },
  quicksilverblade:{ bossId: 'indie', bossName: 'Indie', motifTag: 'indie_silver' },
  inkwell:        { bossId: 'librarian', bossName: 'Grand Librarian', motifTag: 'librarian_ink' },
  bookmark:       { bossId: 'librarian', bossName: 'Grand Librarian', motifTag: 'librarian_tome' },
  ledger:         { bossId: 'librarian', bossName: 'Grand Librarian', motifTag: 'librarian_tome' },
  captainscompass:{ bossId: 'brinebeard', bossName: 'Brinebeard', motifTag: 'brine_nautical' },
  brinecutlass:   { bossId: 'brinebeard', bossName: 'Brinebeard', motifTag: 'brine_cutlass' },
  tidecaller:     { bossId: 'brinebeard', bossName: 'Brinebeard', motifTag: 'brine_anchor' },
  abysspearl:     { bossId: 'leviathan', bossName: 'Leviathan', motifTag: 'abyss_deep' },
  leviathanscale: { bossId: 'leviathan', bossName: 'Leviathan', motifTag: 'abyss_scale' },
  tidelance:      { bossId: 'leviathan', bossName: 'Leviathan', motifTag: 'abyss_trident' },
  thorncrown:     { bossId: 'thorndjinn', bossName: 'Thorn Djinn', motifTag: 'thorn_briar' },
  thornlance:     { bossId: 'thorndjinn', bossName: 'Thorn Djinn', motifTag: 'thorn_briar' },
  thornshield:    { bossId: 'thorndjinn', bossName: 'Thorn Djinn', motifTag: 'thorn_briar' },
  goldenpeel:     { bossId: 'bananqueen', bossName: 'Banana Queen', motifTag: 'banana_gold' },
  royalpeelshield:{ bossId: 'bananqueen', bossName: 'Banana Queen', motifTag: 'banana_gold' },
  gildedsceptre:  { bossId: 'bananqueen', bossName: 'Banana Queen', motifTag: 'banana_gold' },
  gumball:        { bossId: 'sugarplum', bossName: 'Sugarplum Witch', motifTag: 'candy_cane' },
  candycane:      { bossId: 'sugarplum', bossName: 'Sugarplum Witch', motifTag: 'candy_cane' },
  sugarwand:      { bossId: 'sugarplum', bossName: 'Sugarplum Witch', motifTag: 'candy_cane' },
  hollowkey:      { bossId: 'hollowwarden', bossName: 'Hollow Warden', motifTag: 'hollow_key' },
  hollowblade:    { bossId: 'hollowwarden', bossName: 'Hollow Warden', motifTag: 'hollow_void' },
  nullshield:     { bossId: 'hollowwarden', bossName: 'Hollow Warden', motifTag: 'hollow_void' },
  prismcharm:     { bossId: 'sora', bossName: 'Sora', motifTag: 'sora_prism' },
  skyjavelin:     { bossId: 'sora', bossName: 'Sora', motifTag: 'sora_sky' },
  starwand:       { bossId: 'sora', bossName: 'Sora', motifTag: 'sora_prism' },
  prismcore:      { bossId: 'starweaver', bossName: 'Starweaver', motifTag: 'star_celestial' },
  starshard:      { bossId: 'starweaver', bossName: 'Starweaver', motifTag: 'star_celestial' },
  starfallwand:   { bossId: 'starweaver', bossName: 'Starweaver', motifTag: 'star_celestial' },
  hourglasspendant:{ bossId: 'timeoracle', bossName: 'Time Oracle', motifTag: 'chrono_clock' },
  chronomancerswand:{ bossId: 'timeoracle', bossName: 'Time Oracle', motifTag: 'chrono_clock' },
  oraclegear:     { bossId: 'timeoracle', bossName: 'Time Oracle', motifTag: 'chrono_gear' },
  pipsgrin:       { bossId: 'pip', bossName: 'Pip', motifTag: 'pip_solar' },
  embertreachery: { bossId: 'pip', bossName: 'Pip', motifTag: 'pip_solar' },
  sunfire_spear:  { bossId: 'pip', bossName: 'Pip', motifTag: 'pip_solar' },
  betrayerswhisper:{ bossId: 'pop', bossName: 'Pop', motifTag: 'pop_void' },
  voidgrasp:      { bossId: 'pop', bossName: 'Pop', motifTag: 'pop_void' },
  nullwand:       { bossId: 'pop', bossName: 'Pop', motifTag: 'pop_void' },
  keyward:        { bossId: 'gatekeeper', bossName: 'Sora Gateguard', motifTag: 'gate_brass' },
  brasskey:       { bossId: 'gatekeeper', bossName: 'Sora Gateguard', motifTag: 'gate_brass' },
  lockbreaker:    { bossId: 'gatekeeper', bossName: 'Sora Gateguard', motifTag: 'gate_brass' },
  stormeye:       { bossId: 'storm', bossName: 'Storm Sovereign', motifTag: 'storm_eye' },
  stormbrand:     { bossId: 'storm', bossName: 'Storm Sovereign', motifTag: 'storm_arc' },
  thunderbolt:    { bossId: 'storm', bossName: 'Storm Sovereign', motifTag: 'storm_arc' },
});

/**
 * 5 Hand-Tuned Calibration Showcase Items covering:
 * 1. Ordinary weapon (Initiate Citadel Blade)
 * 2. Unique weapon (Pyrebrand)
 * 3. UP item (Sunfire Spear - Mythic)
 * 4. Boss-owned relic (Frost Lance - owned by Frost)
 * 5. Aura-heavy magical item (Void Grasp - owned by Pop)
 */
export const CALIBRATION_5_RECIPES = Object.freeze({
  starter_citadel_blade: {
    calibrationRole: 'Ordinary Weapon',
    type: 'Sword',
    primaryShape: 'straight_fullered',
    guard: 't_bar',
    handle: 'leather_wrap',
    pommel: 'orb',
    motif: 'none',
    material: 'forged_steel',
    accentMaterial: 'forged_steel',
    auraStyle: 'none',
    auraIntensity: 0,
    customPrimary: '#94a3b8',
    customAccent: '#64748b',
    notes: 'Clean Citadel steel arming sword with wrapped leather grip and zero aura.',
  },
  pyrebrand: {
    calibrationRole: 'Unique Weapon',
    type: 'Sword',
    primaryShape: 'flamberge_wave',
    guard: 'horned_bronze',
    handle: 'cord_diamond',
    pommel: 'fang',
    motif: 'ember_vein',
    material: 'obsidian_volcanic',
    accentMaterial: 'ancient_bronze',
    auraStyle: 'embers',
    auraIntensity: 0.55,
    customPrimary: '#451a1b',
    customAccent: '#f97316',
    notes: 'Flamberge volcanic-obsidian sword with horned bronze guard; unmistakable wavy silhouette even with Aura OFF.',
  },
  sunfire_spear: {
    calibrationRole: 'UP Item (Mythic)',
    type: 'Spear',
    primaryShape: 'solar_pike',
    guard: 'solar_disk',
    handle: 'gilded_pole',
    pommel: 'prism',
    motif: 'phoenix_barbs',
    material: 'tarnished_gold',
    accentMaterial: 'obsidian_volcanic',
    auraStyle: 'corona',
    auraIntensity: 0.85,
    customPrimary: '#eab308',
    customAccent: '#ea580c',
    notes: 'Asymmetric phoenix-barbed solar halberd-spear with engraved sun-disk collar.',
  },
  frostlance: {
    calibrationRole: 'Boss-Owned Relic (Frost)',
    type: 'Spear',
    primaryShape: 'crystal_lance',
    guard: 'snowflake_collar',
    handle: 'frost_core',
    pommel: 'prism',
    motif: 'frost_facets',
    material: 'frost_crystal',
    accentMaterial: 'forged_steel',
    auraStyle: 'shards',
    auraIntensity: 0.72,
    customPrimary: '#38bdf8',
    customAccent: '#e0f2fe',
    notes: 'Glacial Maiden boss relic featuring cleaved ice spire geometry and snowflake silver collar.',
  },
  voidgrasp: {
    calibrationRole: 'Aura-Heavy Magical Item (Pop)',
    type: 'Wand',
    primaryShape: 'void_claw_prism',
    guard: 'twin_prongs',
    handle: 'carved_ebony',
    pommel: 'crescent',
    motif: 'floating_ring',
    material: 'void_onyx',
    accentMaterial: 'astral_brass',
    auraStyle: 'rings',
    auraIntensity: 0.95,
    customPrimary: '#6b21a8',
    customAccent: '#c084fc',
    notes: 'Twin clawed brass/onyx wand cradling a suspended void prism and floating ring — readable with Aura OFF.',
  },
});

export const CALIBRATION_ITEM_IDS = Object.freeze([
  'starter_citadel_blade',
  'pyrebrand',
  'sunfire_spear',
  'frostlance',
  'voidgrasp',
]);

function hashString(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

const WEAPON_BASE_RANGE_PX = Object.freeze({
  Dagger: 255,
  Sword: 295,
  Javelin: 335,
  Wand: 350,
  Spear: 370,
  Staff: 405,
  Crossbow: 435,
  Shield: 0,
  Charm: 0,
});

/**
 * Canonical weapon range derivation shared directly between combat simulation & UI tooltips.
 * Always returns pixels in the 250–450px band for weapons (0 for Shield/Charm).
 */
export function getCanonicalWeaponRangePx(itemOrType, stats = null) {
  const type = typeof itemOrType === 'string' ? itemOrType : (itemOrType?.type || 'Sword');
  if (type === 'Shield' || type === 'Charm') return 0;
  const base = WEAPON_BASE_RANGE_PX[type] || 295;
  const fireRatePct = stats?.fireRatePct || 0;
  const projSpeedPct = stats?.projSpeedPct || 0;
  const bonus = Math.min(45, Math.max(0, fireRatePct * 0.45 + projSpeedPct * 0.35));
  return Math.max(
    DROP_SKILL_RADIUS_RULES.AUTO_WEAPON_MIN_RADIUS,
    Math.min(DROP_SKILL_RADIUS_RULES.AUTO_WEAPON_MAX_RADIUS, Math.round(base + bonus))
  );
}

/**
 * Canonical spell range & activation parser from catalog specialSpell definitions.
 */
export function getCanonicalSpellInfo(item) {
  const sp = item?.specialSpell;
  if (!sp || !sp.name) {
    const isUp = item && (item.rarity === 'Unique' || item.rarity === 'Set' || item.rarity === 'Mythic');
    return {
      present: false,
      incompleteFlag: isUp ? 'INCOMPLETE_UNIQUE_ITEM_DATA' : null,
      name: null,
      activation: 'None',
      pattern: 'none',
      cooldown: '—',
      rangePx: 0,
      rangeLabel: '—',
      desc: isUp ? 'No special spell assigned in canonical 233-item DB (flagged INCOMPLETE_UNIQUE_ITEM_DATA).' : 'Standard base equipment.',
    };
  }
  const desc = String(sp.desc || '');
  const cd = String(sp.cooldown || '600f / 10s');
  const lowerDesc = desc.toLowerCase();
  const isAura = sp.key === 'holyfire' || lowerDesc.includes('always-on aura') || sp.cooldown === 'passive';
  const activation = isAura ? 'Always-On Passive Aura' : 'Periodic Auto-Cast';

  let rangePx = 340;
  const explicitPx = desc.match(/(\d{2,4})\s*px/i);
  if (explicitPx) {
    rangePx = Number(explicitPx[1]);
  } else if (sp.key === 'cannonbarrage') {
    rangePx = 380;
  } else if (sp.pattern === 'ring' || sp.pattern === 'nova') {
    rangePx = 220;
  } else if (sp.pattern === 'spiral') {
    rangePx = 360;
  } else if (sp.pattern === 'arc') {
    rangePx = 350;
  } else if (sp.pattern === 'fan') {
    rangePx = 340;
  } else if (sp.pattern === 'burst') {
    rangePx = 320;
  } else if (sp.pattern === 'single') {
    rangePx = 410;
  }

  return {
    present: true,
    incompleteFlag: null,
    name: sp.name,
    key: sp.key || sp.name.toLowerCase().replace(/[^a-z0-9]/g, ''),
    activation,
    pattern: sp.pattern || (isAura ? 'aura' : 'single'),
    cooldown: cd,
    rangePx,
    rangeLabel: `${rangePx}px`,
    desc,
  };
}

export function getBossOriginForItem(itemId) {
  return BOSS_ITEM_OWNERSHIP_MAP[itemId] || null;
}

function chooseMaterialForItem(item, h) {
  const name = String(item?.name || '').toLowerCase();
  const el = String(item?.element || 'physical').toLowerCase();
  const owner = getBossOriginForItem(item?.id);

  if (name.includes('bone') || name.includes('skull') || name.includes('fang') || name.includes('ivory')) return 'carved_bone';
  if (name.includes('wood') || name.includes('oak') || name.includes('pine') || name.includes('cane') || name.includes('whip') || name.includes('ledger')) return 'lacquered_wood';
  if (name.includes('clock') || name.includes('chrono') || name.includes('gear') || name.includes('compass') || name.includes('baton') || owner?.bossId === 'conductor' || owner?.bossId === 'timeoracle') return 'astral_brass';
  if (name.includes('gold') || name.includes('crown') || name.includes('royal') || name.includes('sun') || name.includes('gilded') || name.includes('peel')) return 'tarnished_gold';
  if (name.includes('bronze') || name.includes('brass') || name.includes('furnace') || name.includes('cannon') || name.includes('key') || owner?.bossId === 'dreadnot' || owner?.bossId === 'gatekeeper') return 'ancient_bronze';

  if (el === 'ice') return 'frost_crystal';
  if (el === 'fire') return h % 2 === 0 ? 'obsidian_volcanic' : 'ancient_bronze';
  if (el === 'void') return 'void_onyx';
  if (el === 'poison') return 'toxic_chitin';
  if (el === 'lightning') return h % 2 === 0 ? 'astral_brass' : 'forged_steel';

  const pool = ['forged_steel', 'ancient_bronze', 'carved_bone', 'tarnished_gold', 'lacquered_wood'];
  return pool[h % pool.length];
}

function choosePrimaryShape(item, opts, h) {
  const n = String(item?.name || '').toLowerCase();
  const t = item?.type || 'Sword';
  const shapes = opts.primaryShapes;

  if (t === 'Sword') {
    if (n.includes('katana') || n.includes('seppuku') || n.includes('ronin') || n.includes('moonblade')) return 'curved_katana';
    if (n.includes('cutlass') || n.includes('brine') || n.includes('pirate') || n.includes('tide')) return 'hooked_cutlass';
    if (n.includes('rapier') || n.includes('duelist') || n.includes('needle') || n.includes('quicksilver')) return 'rapier_needle';
    if (n.includes('pyre') || n.includes('flame') || n.includes('ember') || n.includes('inferno') || n.includes('sun')) return 'flamberge_wave';
    if (n.includes('crystal') || n.includes('frost') || n.includes('glacier') || n.includes('prism')) return 'crystal_spire';
    if (n.includes('cleaver') || n.includes('greatsword') || n.includes('doom') || n.includes('colossus')) return 'runed_greatsword';
  }
  if (t === 'Dagger') {
    if (n.includes('kris') || n.includes('serpent') || n.includes('flame')) return 'kris_wave';
    if (n.includes('fang') || n.includes('claw') || n.includes('talon') || n.includes('stinger')) return 'curved_talon';
    if (n.includes('assassin') || n.includes('viper') || n.includes('bleed') || n.includes('ripper')) return 'assassin_serrated';
    if (n.includes('chain') || n.includes('anchor') || n.includes('key') || n.includes('brass')) return 'brass_ward';
  }
  if (t === 'Spear') {
    if (n.includes('frost') || n.includes('glacier') || n.includes('crystal') || n.includes('mountain') || n.includes('shard')) return 'crystal_lance';
    if (n.includes('trident') || n.includes('tide') || n.includes('abyss') || n.includes('harpoon')) return 'trident_fork';
    if (n.includes('sun') || n.includes('dragon') || n.includes('solar') || n.includes('thunder')) return 'solar_pike';
    if (n.includes('glaive') || n.includes('banner') || n.includes('thorn')) return 'banner_glaive';
  }
  if (t === 'Javelin') {
    if (n.includes('moon') || n.includes('lunar')) return 'lunar_crescent';
    if (n.includes('doom') || n.includes('world') || n.includes('harpoon')) return 'doom_harpoon';
    if (n.includes('tide') || n.includes('wing') || n.includes('sky')) return 'winged_plume';
    if (n.includes('honey')) return 'honey_spined';
    if (n.includes('venom') || n.includes('poison')) return 'venom_needle';
    if (n.includes('thunder') || n.includes('storm') || n.includes('spark')) return 'lightning_fork';
  }
  if (t === 'Wand') {
    if (n.includes('void') || n.includes('null') || n.includes('grasp') || n.includes('shadow')) return 'void_claw_prism';
    if (n.includes('chrono') || n.includes('time') || n.includes('oracle') || n.includes('star')) return 'chronomancer_astrolabe';
    if (n.includes('sun') || n.includes('fire') || n.includes('ember') || n.includes('cinder')) return 'solar_sunburst';
    if (n.includes('honey') || n.includes('sugar') || n.includes('candy')) return 'honey_comb_drop';
    if (n.includes('doom') || n.includes('skull') || n.includes('bone') || n.includes('venom')) return 'skull_effigy';
  }
  if (t === 'Staff') {
    if (n.includes('frost') || n.includes('glacier') || n.includes('ice')) return 'glacial_cathedral';
    if (n.includes('moon') || n.includes('lunar') || n.includes('night')) return 'crescent_moon';
    if (n.includes('star') || n.includes('astral') || n.includes('comet') || n.includes('sky')) return 'astral_armillary';
    if (n.includes('chrono') || n.includes('clock') || n.includes('gear') || n.includes('doom')) return 'clockwork_pendulum';
    if (n.includes('ledger') || n.includes('tome') || n.includes('ink') || n.includes('honey')) return 'ledger_candelabra';
    if (n.includes('void') || n.includes('null')) return 'void_monolith';
    if (n.includes('fire') || n.includes('sun') || n.includes('phoenix')) return 'phoenix_spire';
  }
  if (t === 'Shield') {
    if (n.includes('carapace') || n.includes('scarab') || n.includes('plating') || n.includes('honey')) return 'hex_carapace';
    if (n.includes('tower') || n.includes('portcullis') || n.includes('aegis') || n.includes('wall')) return 'pavise_tower';
    if (n.includes('targe') || n.includes('orb') || n.includes('moon') || n.includes('galvanic')) return 'round_targe';
    if (n.includes('peel') || n.includes('royal')) return 'peel_oval';
    if (n.includes('thorn') || n.includes('spike') || n.includes('buckler')) return 'spiked_buckler';
  }
  if (t === 'Charm') {
    if (n.includes('hourglass') || n.includes('time') || n.includes('sand')) return 'hourglass';
    if (n.includes('compass') || n.includes('astrolabe') || n.includes('gear') || n.includes('eye')) return 'compass_astrolabe';
    if (n.includes('goblet') || n.includes('flask') || n.includes('cup') || n.includes('inkwell')) return 'chalice_goblet';
    if (n.includes('key') || n.includes('lock')) return 'ward_key';
    if (n.includes('book') || n.includes('ledger') || n.includes('code') || n.includes('bookmark')) return 'scroll_tome';
    if (n.includes('crown') || n.includes('crest') || n.includes('thorn')) return 'crown_charm';
    if (n.includes('pearl') || n.includes('shell') || n.includes('gum')) return 'pearl_shell';
    if (n.includes('coin') || n.includes('medallion') || n.includes('honeycomb')) return 'coin_medallion';
  }

  return shapes[h % shapes.length];
}

/**
 * Resolve modular visual recipe for ANY KIZUNA item (Catalog 233, Magic, Rare, Starter, or Forge override).
 */
export function resolveItemArtRecipe(item, variantIndex = 0) {
  const it = item || { id: 'default_sword', name: 'Iron Sword', type: 'Sword', rarity: 'Magic', element: 'physical' };
  const type = BASE_TYPES_TABLE[it.type] ? it.type : 'Sword';
  const opts = COMPONENT_OPTIONS_BY_TYPE[type] || COMPONENT_OPTIONS_BY_TYPE.Sword;
  const cal = CALIBRATION_5_RECIPES[it.id];

  // Allow explicit Forge component overrides if present on item.artRecipe
  const ov = it.artRecipe || {};
  const seedStr = `${it.id || it.name}:${type}:${it.element || 'physical'}:v${variantIndex}`;
  const h = hashString(seedStr);

  if (cal && variantIndex === 0 && !ov.overrideCalibration) {
    return {
      itemId: it.id,
      name: it.name,
      rarity: it.rarity || 'Unique',
      element: it.element || 'physical',
      bossOwner: getBossOriginForItem(it.id),
      isCalibrated: true,
      calibrationRole: cal.calibrationRole,
      ...cal,
      ...ov,
      customPrimary: it.customPrimaryHex || ov.customPrimary || cal.customPrimary,
      customAccent: it.customHiHex || ov.customAccent || cal.customAccent,
    };
  }

  const material = ov.material || chooseMaterialForItem(it, h + variantIndex * 7);
  const matKeys = Object.keys(MATERIAL_GRAMMAR);
  const accentMaterial = ov.accentMaterial || matKeys[(h + 3 + variantIndex) % matKeys.length];

  const primaryShape = ov.primaryShape || choosePrimaryShape(it, opts, h + variantIndex * 11);
  const guard = ov.guard || opts.guards[((h >>> 3) + variantIndex * 5) % opts.guards.length];
  const handle = ov.handle || opts.handles[((h >>> 7) + variantIndex * 3) % opts.handles.length];
  const pommel = ov.pommel || opts.pommels[((h >>> 11) + variantIndex * 7) % opts.pommels.length];
  const motif = ov.motif || opts.motifs[((h >>> 15) + variantIndex * 3) % opts.motifs.length];

  const isUp = it.rarity === 'Unique' || it.rarity === 'Set' || it.rarity === 'Mythic';
  const elem = String(it.element || 'physical').toLowerCase();
  const auraStyle = ov.auraStyle || (
    !isUp ? 'none' :
    it.rarity === 'Mythic' ? (elem === 'fire' ? 'corona' : elem === 'void' ? 'rings' : 'shards') :
    it.rarity === 'Set' ? 'runes' :
    ELEM_AURA_COLORS[elem]?.particle || 'embers'
  );
  const auraIntensity = ov.auraIntensity ?? (it.rarity === 'Mythic' ? 0.85 : it.rarity === 'Set' ? 0.65 : it.rarity === 'Unique' ? 0.45 : 0);

  return {
    itemId: it.id || 'item',
    name: it.name || 'Equipment',
    rarity: it.rarity || 'Magic',
    element: elem,
    type,
    bossOwner: getBossOriginForItem(it.id),
    isCalibrated: Boolean(cal),
    calibrationRole: cal?.calibrationRole || null,
    variantIndex,
    primaryShape,
    guard,
    handle,
    pommel,
    motif,
    material,
    accentMaterial,
    auraStyle,
    auraIntensity,
    customPrimary: it.customPrimaryHex || ov.customPrimary || null,
    customAccent: it.customHiHex || ov.customAccent || null,
  };
}

/**
 * Deterministic 3-variant comparison generator for the Item Forge.
 */
export function generateDeterministicItemVariants(item) {
  return [0, 1, 2].map((vIdx) => ({
    variantIndex: vIdx,
    label: vIdx === 0 ? 'Variant A (Canonical)' : vIdx === 1 ? 'Variant B (Alt Guard/Material)' : 'Variant C (Bold Silhouette)',
    recipe: resolveItemArtRecipe(item, vIdx),
  }));
}

function getPalette(recipe) {
  const mat = MATERIAL_GRAMMAR[recipe.material] || MATERIAL_GRAMMAR.forged_steel;
  const acc = MATERIAL_GRAMMAR[recipe.accentMaterial] || MATERIAL_GRAMMAR.ancient_bronze;
  const elem = ELEM_AURA_COLORS[recipe.element] || ELEM_AURA_COLORS.physical;
  return {
    hi: recipe.customPrimary ? shadeHex(recipe.customPrimary, 0.35) : mat.hi,
    mid: recipe.customPrimary || mat.mid,
    shadow: recipe.customPrimary ? shadeHex(recipe.customPrimary, -0.48) : mat.shadow,
    rim: recipe.customAccent || mat.rim,
    accHi: recipe.customAccent || acc.hi,
    accMid: acc.mid,
    accShadow: acc.shadow,
    auraGlow: recipe.customAccent || elem.glow,
    auraCore: elem.core,
    texture: mat.texture,
  };
}

function shadeHex(hex, amt) {
  const clean = String(hex || '#94a3b8').replace('#', '');
  if (clean.length !== 6) return hex;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const adj = (v) => Math.max(0, Math.min(255, Math.round(amt >= 0 ? v + (255 - v) * amt : v * (1 + amt))));
  return `#${[adj(r), adj(g), adj(b)].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

function drawAuraLayer(ctx, S, recipe, pal, stars = 0) {
  if (!recipe.auraStyle || recipe.auraStyle === 'none' || recipe.auraIntensity <= 0) return;
  const cx = S * 0.5;
  const cy = S * 0.5;
  const rad = S * (0.42 + stars * 0.03);
  ctx.save();
  const g = ctx.createRadialGradient(cx, cy, S * 0.08, cx, cy, rad);
  g.addColorStop(0, `${pal.auraGlow}55`);
  g.addColorStop(0.55, `${pal.auraGlow}22`);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, rad, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = `${pal.auraGlow}aa`;
  ctx.fillStyle = pal.auraCore;
  if (recipe.auraStyle === 'rings' || recipe.auraStyle === 'corona') {
    ctx.lineWidth = Math.max(1, S * 0.018);
    ctx.setLineDash([S * 0.08, S * 0.05]);
    ctx.beginPath();
    ctx.ellipse(cx, cy, S * 0.34, S * 0.19, -Math.PI * 0.22, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (recipe.auraStyle === 'shards' || recipe.auraStyle === 'arcs') {
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI * 2 * i) / 6 + 0.35;
      const sx = cx + Math.cos(a) * S * 0.34;
      const sy = cy + Math.sin(a) * S * 0.34;
      ctx.beginPath();
      ctx.moveTo(sx, sy - S * 0.045);
      ctx.lineTo(sx + S * 0.025, sy);
      ctx.lineTo(sx, sy + S * 0.045);
      ctx.lineTo(sx - S * 0.025, sy);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    for (let i = 0; i < 5; i++) {
      const a = (Math.PI * 2 * i) / 5 - 0.5;
      const px = cx + Math.cos(a) * S * 0.33;
      const py = cy + Math.sin(a) * S * 0.33;
      ctx.beginPath();
      ctx.arc(px, py, Math.max(1.2, S * 0.024), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawSwordOrDagger(ctx, S, recipe, pal, isDagger) {
  ctx.save();
  ctx.translate(S * 0.5, S * 0.52);
  ctx.rotate(-Math.PI * 0.24);
  const lenScale = isDagger ? 0.72 : 1.0;
  const bladeTop = -S * 0.42 * lenScale;
  const guardY = S * 0.16 * lenScale;
  const pommelY = S * 0.36 * lenScale;
  const bw = S * (recipe.primaryShape === 'rapier_needle' ? 0.038 : recipe.primaryShape === 'runed_greatsword' || recipe.primaryShape === 'broad_cleaver' ? 0.095 : 0.068);

  // Blade Gradient
  const bg = ctx.createLinearGradient(-bw, 0, bw, 0);
  bg.addColorStop(0, pal.hi);
  bg.addColorStop(0.5, pal.mid);
  bg.addColorStop(1, pal.shadow);
  ctx.fillStyle = bg;
  ctx.strokeStyle = pal.rim;
  ctx.lineWidth = Math.max(1.1, S * 0.02);

  ctx.beginPath();
  if (recipe.primaryShape === 'flamberge_wave' || recipe.primaryShape === 'kris_wave') {
    ctx.moveTo(0, bladeTop);
    const steps = 6;
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const y = bladeTop + (guardY - bladeTop) * t;
      const wave = Math.sin(t * Math.PI * 4) * bw * 0.45;
      ctx.lineTo(bw + wave, y);
    }
    for (let i = steps; i >= 0; i--) {
      const t = i / steps;
      const y = bladeTop + (guardY - bladeTop) * t;
      const wave = Math.sin(t * Math.PI * 4 + 0.6) * bw * 0.45;
      ctx.lineTo(-bw + wave, y);
    }
    ctx.closePath();
  } else if (recipe.primaryShape === 'curved_katana' || recipe.primaryShape === 'hooked_cutlass' || recipe.primaryShape === 'curved_talon') {
    ctx.moveTo(bw * 0.6, bladeTop);
    ctx.quadraticCurveTo(bw * 1.9, (bladeTop + guardY) * 0.4, bw * 0.7, guardY);
    ctx.lineTo(-bw * 0.65, guardY);
    ctx.quadraticCurveTo(bw * 0.3, (bladeTop + guardY) * 0.45, bw * 0.25, bladeTop + S * 0.04);
    ctx.closePath();
  } else if (recipe.primaryShape === 'assassin_serrated') {
    ctx.moveTo(0, bladeTop);
    ctx.lineTo(bw * 0.9, guardY);
    ctx.lineTo(-bw * 0.7, guardY);
    for (let k = 4; k >= 1; k--) {
      const sy = bladeTop + ((guardY - bladeTop) * k) / 5;
      ctx.lineTo(-bw * 1.15, sy + S * 0.02);
      ctx.lineTo(-bw * 0.45, sy);
    }
    ctx.closePath();
  } else {
    ctx.moveTo(0, bladeTop);
    ctx.lineTo(bw, bladeTop + S * 0.09);
    ctx.lineTo(bw * 0.85, guardY);
    ctx.lineTo(-bw * 0.85, guardY);
    ctx.lineTo(-bw, bladeTop + S * 0.09);
    ctx.closePath();
  }
  ctx.fill();
  ctx.stroke();

  // Center fuller / motif seam
  ctx.strokeStyle = recipe.motif === 'ember_vein' ? '#fb923c' : recipe.motif === 'frost_edge' ? '#e0f2fe' : pal.hi;
  ctx.lineWidth = Math.max(1, S * 0.015);
  ctx.beginPath();
  ctx.moveTo(0, bladeTop + S * 0.08);
  ctx.lineTo(0, guardY - S * 0.03);
  ctx.stroke();

  // Guard / Crossguard
  ctx.fillStyle = pal.accMid;
  ctx.strokeStyle = pal.accHi;
  ctx.lineWidth = Math.max(1, S * 0.018);
  ctx.beginPath();
  const gw = S * (isDagger ? 0.14 : 0.19);
  if (recipe.guard === 'horned_bronze' || recipe.guard === 'winged' || recipe.guard === 'twin_fang') {
    ctx.moveTo(-gw, guardY - S * 0.06);
    ctx.quadraticCurveTo(0, guardY + S * 0.04, gw, guardY - S * 0.06);
    ctx.lineTo(gw * 0.72, guardY + S * 0.05);
    ctx.quadraticCurveTo(0, guardY + S * 0.09, -gw * 0.72, guardY + S * 0.05);
    ctx.closePath();
  } else if (recipe.guard === 'crescent' || recipe.guard === 'knuckle_hook') {
    ctx.arc(0, guardY, gw * 0.65, Math.PI, 0, false);
    ctx.lineTo(gw * 0.4, guardY + S * 0.04);
    ctx.lineTo(-gw * 0.4, guardY + S * 0.04);
    ctx.closePath();
  } else {
    ctx.roundRect(-gw, guardY - S * 0.025, gw * 2, S * 0.055, S * 0.015);
  }
  ctx.fill();
  ctx.stroke();

  // Grip
  ctx.fillStyle = recipe.handle === 'leather_wrap' ? '#451a03' : recipe.handle === 'bone_ribbed' ? '#d6cbb0' : pal.accShadow;
  ctx.fillRect(-S * 0.034, guardY + S * 0.03, S * 0.068, pommelY - guardY - S * 0.03);

  // Pommel
  ctx.fillStyle = pal.accHi;
  ctx.beginPath();
  if (recipe.pommel === 'prism' || recipe.pommel === 'fang') {
    ctx.moveTo(0, pommelY - S * 0.03);
    ctx.lineTo(S * 0.055, pommelY + S * 0.02);
    ctx.lineTo(0, pommelY + S * 0.08);
    ctx.lineTo(-S * 0.055, pommelY + S * 0.02);
    ctx.closePath();
  } else {
    ctx.arc(0, pommelY + S * 0.02, S * 0.05, 0, Math.PI * 2);
  }
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawSpearOrJavelin(ctx, S, recipe, pal, isJavelin) {
  ctx.save();
  ctx.translate(S * 0.5, S * 0.5);
  ctx.rotate(-Math.PI * 0.25);
  const topY = -S * 0.43;
  const collarY = -S * 0.14;
  const buttY = S * 0.42;

  // Shaft
  ctx.strokeStyle = recipe.handle === 'gilded_pole' ? '#eab308' : recipe.handle === 'frost_core' ? '#7dd3fc' : '#78350f';
  ctx.lineWidth = Math.max(2, S * (isJavelin ? 0.038 : 0.052));
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, collarY);
  ctx.lineTo(0, buttY);
  ctx.stroke();

  // Head Silhouette
  const hw = S * (isJavelin ? 0.085 : 0.125);
  const hg = ctx.createLinearGradient(-hw, topY, hw, collarY);
  hg.addColorStop(0, pal.hi);
  hg.addColorStop(0.55, pal.mid);
  hg.addColorStop(1, pal.shadow);
  ctx.fillStyle = hg;
  ctx.strokeStyle = pal.rim;
  ctx.lineWidth = Math.max(1.1, S * 0.018);

  ctx.beginPath();
  if (recipe.primaryShape === 'trident_fork' || recipe.primaryShape === 'lightning_fork') {
    ctx.moveTo(0, topY);
    ctx.lineTo(hw * 0.3, collarY - S * 0.02);
    ctx.lineTo(hw * 0.95, topY + S * 0.08);
    ctx.lineTo(hw * 0.72, collarY + S * 0.02);
    ctx.lineTo(-hw * 0.72, collarY + S * 0.02);
    ctx.lineTo(-hw * 0.95, topY + S * 0.08);
    ctx.lineTo(-hw * 0.3, collarY - S * 0.02);
    ctx.closePath();
  } else if (recipe.primaryShape === 'solar_pike' || recipe.primaryShape === 'leaf_halberd') {
    ctx.moveTo(0, topY);
    ctx.lineTo(hw * 0.55, topY + S * 0.15);
    ctx.lineTo(hw * 1.15, collarY - S * 0.06);
    ctx.lineTo(hw * 0.45, collarY + S * 0.02);
    ctx.lineTo(-hw * 0.45, collarY + S * 0.02);
    ctx.lineTo(-hw * 0.9, collarY - S * 0.05);
    ctx.lineTo(-hw * 0.48, topY + S * 0.16);
    ctx.closePath();
  } else {
    // Crystal lance / barbed spear
    ctx.moveTo(0, topY);
    ctx.lineTo(hw, topY + S * 0.17);
    ctx.lineTo(hw * 0.42, collarY);
    ctx.lineTo(-hw * 0.42, collarY);
    ctx.lineTo(-hw, topY + S * 0.17);
    ctx.closePath();
  }
  ctx.fill();
  ctx.stroke();

  // Collar Guard (Snowflake collar, solar disk, or rivets)
  ctx.fillStyle = pal.accMid;
  ctx.strokeStyle = pal.accHi;
  if (recipe.guard === 'solar_disk') {
    ctx.beginPath();
    ctx.arc(0, collarY + S * 0.01, S * 0.095, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (recipe.guard === 'snowflake_collar') {
    for (let k = 0; k < 6; k++) {
      const a = (Math.PI * 2 * k) / 6;
      ctx.beginPath();
      ctx.moveTo(0, collarY);
      ctx.lineTo(Math.cos(a) * S * 0.11, collarY + Math.sin(a) * S * 0.11);
      ctx.stroke();
    }
  } else {
    ctx.fillRect(-S * 0.09, collarY - S * 0.02, S * 0.18, S * 0.045);
  }

  // Tail / Buttcap
  ctx.fillStyle = pal.accHi;
  ctx.beginPath();
  ctx.moveTo(0, buttY + S * 0.05);
  ctx.lineTo(S * 0.04, buttY - S * 0.02);
  ctx.lineTo(-S * 0.04, buttY - S * 0.02);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawCrossbow(ctx, S, recipe, pal) {
  ctx.save();
  ctx.translate(S * 0.5, S * 0.52);
  ctx.rotate(-Math.PI * 0.18);

  // Bow Limbs
  ctx.strokeStyle = pal.mid;
  ctx.lineWidth = Math.max(2.5, S * 0.065);
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (recipe.primaryShape === 'mechanical_rail') {
    ctx.moveTo(-S * 0.34, -S * 0.02);
    ctx.lineTo(-S * 0.18, -S * 0.24);
    ctx.lineTo(S * 0.18, -S * 0.24);
    ctx.lineTo(S * 0.34, -S * 0.02);
  } else {
    ctx.moveTo(-S * 0.36, -S * 0.01);
    ctx.quadraticCurveTo(0, -S * 0.35, S * 0.36, -S * 0.01);
  }
  ctx.stroke();
  ctx.strokeStyle = pal.rim;
  ctx.lineWidth = Math.max(1, S * 0.018);
  ctx.stroke();

  // Bowstring
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = Math.max(1, S * 0.014);
  ctx.beginPath();
  ctx.moveTo(-S * 0.35, -S * 0.01);
  ctx.lineTo(0, S * 0.15);
  ctx.lineTo(S * 0.35, -S * 0.01);
  ctx.stroke();

  // Stock & Rail
  ctx.fillStyle = pal.accMid;
  ctx.strokeStyle = pal.accHi;
  ctx.lineWidth = Math.max(1.1, S * 0.018);
  ctx.beginPath();
  ctx.roundRect(-S * 0.055, -S * 0.28, S * 0.11, S * 0.64, S * 0.03);
  ctx.fill();
  ctx.stroke();

  // Loaded Bolt
  ctx.fillStyle = pal.hi;
  ctx.beginPath();
  ctx.moveTo(0, -S * 0.42);
  ctx.lineTo(S * 0.05, -S * 0.31);
  ctx.lineTo(-S * 0.05, -S * 0.31);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawWandOrStaff(ctx, S, recipe, pal, isStaff) {
  ctx.save();
  ctx.translate(S * 0.5, S * 0.52);
  ctx.rotate(-Math.PI * 0.22);

  const headY = -S * (isStaff ? 0.25 : 0.18);
  const footY = S * (isStaff ? 0.42 : 0.35);

  // Stave / Handle
  ctx.strokeStyle = pal.accShadow;
  ctx.lineWidth = Math.max(2, S * (isStaff ? 0.062 : 0.048));
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (recipe.handle === 'twisted_branch' || recipe.handle === 'gnarled_oak') {
    ctx.moveTo(0, headY + S * 0.05);
    ctx.bezierCurveTo(-S * 0.06, 0, S * 0.06, S * 0.18, 0, footY);
  } else {
    ctx.moveTo(0, headY + S * 0.05);
    ctx.lineTo(0, footY);
  }
  ctx.stroke();
  ctx.strokeStyle = pal.accHi;
  ctx.lineWidth = Math.max(1, S * 0.015);
  ctx.stroke();

  // Crown / Focus Head
  ctx.fillStyle = pal.mid;
  ctx.strokeStyle = pal.rim;
  ctx.lineWidth = Math.max(1.2, S * 0.02);
  const hr = S * (isStaff ? 0.17 : 0.14);

  if (recipe.primaryShape === 'void_claw_prism' || recipe.guard === 'twin_prongs') {
    // Twin curved claw prongs + suspended central crystal
    ctx.beginPath();
    ctx.moveTo(-S * 0.03, headY + S * 0.07);
    ctx.quadraticCurveTo(-hr * 1.15, headY - hr * 0.2, -hr * 0.45, headY - hr * 1.1);
    ctx.lineTo(-hr * 0.2, headY - hr * 0.3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(S * 0.03, headY + S * 0.07);
    ctx.quadraticCurveTo(hr * 1.15, headY - hr * 0.2, hr * 0.45, headY - hr * 1.1);
    ctx.lineTo(hr * 0.2, headY - hr * 0.3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner prism
    ctx.fillStyle = pal.hi;
    ctx.beginPath();
    ctx.moveTo(0, headY - hr * 0.85);
    ctx.lineTo(hr * 0.42, headY - hr * 0.15);
    ctx.lineTo(0, headY + hr * 0.35);
    ctx.lineTo(-hr * 0.42, headY - hr * 0.15);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (recipe.primaryShape === 'crescent_moon') {
    ctx.beginPath();
    ctx.arc(0, headY - hr * 0.25, hr, Math.PI * 0.2, Math.PI * 1.8);
    ctx.arc(hr * 0.35, headY - hr * 0.25, hr * 0.72, Math.PI * 1.75, Math.PI * 0.25, true);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (recipe.primaryShape === 'chronomancer_astrolabe' || recipe.primaryShape === 'astral_armillary' || recipe.primaryShape === 'clockwork_pendulum') {
    ctx.beginPath();
    ctx.arc(0, headY - hr * 0.2, hr * 0.92, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, headY - hr * 0.2, hr * 1.1, hr * 0.36, 0.45, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = pal.hi;
    ctx.beginPath();
    ctx.arc(0, headY - hr * 0.2, hr * 0.36, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Cathedral / sunburst / faceted crystal head
    ctx.beginPath();
    ctx.moveTo(0, headY - hr * 1.25);
    ctx.lineTo(hr * 0.75, headY - hr * 0.2);
    ctx.lineTo(hr * 0.45, headY + hr * 0.45);
    ctx.lineTo(-hr * 0.45, headY + hr * 0.45);
    ctx.lineTo(-hr * 0.75, headY - hr * 0.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawShield(ctx, S, recipe, pal) {
  ctx.save();
  ctx.translate(S * 0.5, S * 0.5);
  const w = S * 0.33;
  const h = S * 0.38;

  const sg = ctx.createLinearGradient(-w, -h, w, h);
  sg.addColorStop(0, pal.hi);
  sg.addColorStop(0.5, pal.mid);
  sg.addColorStop(1, pal.shadow);
  ctx.fillStyle = sg;
  ctx.strokeStyle = pal.accHi;
  ctx.lineWidth = Math.max(1.6, S * 0.032);

  ctx.beginPath();
  if (recipe.primaryShape === 'round_targe') {
    ctx.arc(0, 0, w, 0, Math.PI * 2);
  } else if (recipe.primaryShape === 'hex_carapace') {
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI * 2 * i) / 6 - Math.PI * 0.5;
      const px = Math.cos(a) * w;
      const py = Math.sin(a) * h;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  } else if (recipe.primaryShape === 'pavise_tower') {
    ctx.roundRect(-w * 0.85, -h, w * 1.7, h * 1.95, S * 0.05);
  } else {
    // Classic Heater / Kite silhouette
    ctx.moveTo(-w, -h * 0.85);
    ctx.quadraticCurveTo(0, -h * 1.05, w, -h * 0.85);
    ctx.quadraticCurveTo(w * 0.95, h * 0.4, 0, h);
    ctx.quadraticCurveTo(-w * 0.95, h * 0.4, -w, -h * 0.85);
    ctx.closePath();
  }
  ctx.fill();
  ctx.stroke();

  // Central Emblem / Boss
  ctx.fillStyle = pal.accMid;
  ctx.strokeStyle = pal.rim;
  ctx.lineWidth = Math.max(1, S * 0.018);
  if (recipe.pommel === 'frost_star') {
    for (let k = 0; k < 6; k++) {
      const a = (Math.PI * k) / 3;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * w * 0.55, Math.sin(a) * w * 0.55);
      ctx.stroke();
    }
  } else if (recipe.pommel === 'honey_hex') {
    ctx.beginPath();
    for (let k = 0; k < 6; k++) {
      const a = (Math.PI * k) / 3;
      const px = Math.cos(a) * w * 0.42;
      const py = Math.sin(a) * w * 0.42;
      if (k === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(0, -h * 0.06, w * 0.32, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawCharm(ctx, S, recipe, pal) {
  ctx.save();
  ctx.translate(S * 0.5, S * 0.52);
  const r = S * 0.28;

  // Suspension bail / chain loop
  ctx.strokeStyle = pal.accHi;
  ctx.lineWidth = Math.max(1.4, S * 0.024);
  ctx.beginPath();
  ctx.arc(0, -r * 1.12, S * 0.065, 0, Math.PI * 2);
  ctx.stroke();

  const cg = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r * 1.15);
  cg.addColorStop(0, pal.hi);
  cg.addColorStop(0.55, pal.mid);
  cg.addColorStop(1, pal.shadow);
  ctx.fillStyle = cg;
  ctx.strokeStyle = pal.rim;
  ctx.lineWidth = Math.max(1.5, S * 0.025);

  if (recipe.primaryShape === 'hourglass') {
    ctx.beginPath();
    ctx.moveTo(-r * 0.78, -r * 0.92);
    ctx.lineTo(r * 0.78, -r * 0.92);
    ctx.lineTo(r * 0.16, 0);
    ctx.lineTo(r * 0.78, r * 0.92);
    ctx.lineTo(-r * 0.78, r * 0.92);
    ctx.lineTo(-r * 0.16, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (recipe.primaryShape === 'ward_key') {
    ctx.beginPath();
    ctx.arc(0, -r * 0.45, r * 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillRect(-S * 0.035, -r * 0.05, S * 0.07, r * 1.05);
    ctx.fillRect(0, r * 0.52, r * 0.36, S * 0.065);
    ctx.fillRect(0, r * 0.78, r * 0.28, S * 0.065);
  } else if (recipe.primaryShape === 'chalice_goblet') {
    ctx.beginPath();
    ctx.moveTo(-r * 0.75, -r * 0.8);
    ctx.lineTo(r * 0.75, -r * 0.8);
    ctx.quadraticCurveTo(r * 0.65, r * 0.15, 0, r * 0.25);
    ctx.quadraticCurveTo(-r * 0.65, r * 0.15, -r * 0.75, -r * 0.8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillRect(-S * 0.035, r * 0.22, S * 0.07, r * 0.55);
    ctx.fillRect(-r * 0.48, r * 0.75, r * 0.96, S * 0.065);
  } else if (recipe.primaryShape === 'compass_astrolabe' || recipe.primaryShape === 'coin_medallion') {
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.95, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = pal.accHi;
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.7);
    ctx.lineTo(r * 0.2, 0);
    ctx.lineTo(0, r * 0.7);
    ctx.lineTo(-r * 0.2, 0);
    ctx.closePath();
    ctx.stroke();
  } else if (recipe.primaryShape === 'crown_charm') {
    ctx.beginPath();
    ctx.moveTo(-r * 0.9, r * 0.6);
    ctx.lineTo(-r * 0.95, -r * 0.55);
    ctx.lineTo(-r * 0.38, -r * 0.05);
    ctx.lineTo(0, -r * 0.85);
    ctx.lineTo(r * 0.38, -r * 0.05);
    ctx.lineTo(r * 0.95, -r * 0.55);
    ctx.lineTo(r * 0.9, r * 0.6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    // Faceted gem / pearl / scroll emblem
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.lineTo(r * 0.78, -r * 0.25);
    ctx.lineTo(r * 0.55, r * 0.78);
    ctx.lineTo(-r * 0.55, r * 0.78);
    ctx.lineTo(-r * 0.78, -r * 0.25);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = pal.hi;
    ctx.lineWidth = Math.max(1, S * 0.015);
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.55);
    ctx.lineTo(r * 0.38, 0);
    ctx.lineTo(0, r * 0.45);
    ctx.lineTo(-r * 0.38, 0);
    ctx.closePath();
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Draw complete item artwork onto any Canvas2D context at (0, 0, size, size).
 */
export function drawItemArtworkToCanvas(ctx, item, size = 64, options = {}) {
  const S = Number(size) || 64;
  const auraOn = options.auraOn !== false;
  const variantIndex = Number(options.variantIndex) || 0;
  const recipe = options.recipeOverride || resolveItemArtRecipe(item, variantIndex);
  const pal = getPalette(recipe);

  ctx.save();
  if (options.clear !== false) ctx.clearRect(0, 0, S, S);
  if (options.backgroundHex) {
    ctx.fillStyle = options.backgroundHex;
    ctx.fillRect(0, 0, S, S);
  }

  // Layer 1: Optional separable Aura / Energy pass behind item
  if (auraOn) {
    drawAuraLayer(ctx, S, recipe, pal, item?.stars || 0);
  }

  // Layer 2: Physical craftsmanship body (100% readable with Aura OFF)
  const type = recipe.type || item?.type || 'Sword';
  if (type === 'Sword') drawSwordOrDagger(ctx, S, recipe, pal, false);
  else if (type === 'Dagger') drawSwordOrDagger(ctx, S, recipe, pal, true);
  else if (type === 'Spear') drawSpearOrJavelin(ctx, S, recipe, pal, false);
  else if (type === 'Javelin') drawSpearOrJavelin(ctx, S, recipe, pal, true);
  else if (type === 'Crossbow') drawCrossbow(ctx, S, recipe, pal);
  else if (type === 'Wand') drawWandOrStaff(ctx, S, recipe, pal, false);
  else if (type === 'Staff') drawWandOrStaff(ctx, S, recipe, pal, true);
  else if (type === 'Shield') drawShield(ctx, S, recipe, pal);
  else drawCharm(ctx, S, recipe, pal);

  // Subtle star pip overlay in upper corner only when requested (disabled in Blind Test)
  if (options.showStars && item?.stars > 0) {
    ctx.fillStyle = '#fde047';
    ctx.font = `800 ${Math.max(9, Math.round(S * 0.16))}px system-ui, sans-serif`;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';
    ctx.fillText('★'.repeat(item.stars), S - 3, 2);
  }
  ctx.restore();
  return recipe;
}

/**
 * Offscreen LRU Cached Item Icon Atlas for sustained 60 FPS across Backpack, Stash, World Drops & Tooltips.
 */
export class ItemIconAtlas {
  constructor(maxEntries = 320) {
    this.maxEntries = Math.max(64, maxEntries);
    this.cache = new Map();
    this.dataUrlCache = new Map();
  }

  _key(item, size, auraOn, variantIndex) {
    const recKey = item?.artRecipe ? JSON.stringify(item.artRecipe) : '';
    const colKey = `${item?.customPrimaryHex || ''}:${item?.customHiHex || ''}`;
    return `${item?.id || item?.name}:${item?.type}:${item?.element}:${item?.rarity}:${size}:${auraOn ? 1 : 0}:${variantIndex}:${colKey}:${recKey}`;
  }

  getIconCanvas(item, size = 56, options = {}) {
    if (typeof document === 'undefined' || !item) return null;
    const auraOn = options.auraOn !== false;
    const variantIndex = Number(options.variantIndex) || 0;
    const key = this._key(item, size, auraOn, variantIndex);

    if (this.cache.has(key)) {
      const c = this.cache.get(key);
      this.cache.delete(key);
      this.cache.set(key, c);
      return c;
    }

    if (this.cache.size >= this.maxEntries) {
      const oldest = this.cache.keys().next().value;
      const oldC = this.cache.get(oldest);
      if (oldC) { oldC.width = 0; oldC.height = 0; }
      this.cache.delete(oldest);
      this.dataUrlCache.delete(oldest);
    }

    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      drawItemArtworkToCanvas(ctx, item, size, { auraOn, variantIndex, showStars: false });
    }
    this.cache.set(key, canvas);
    return canvas;
  }

  getIconDataUrl(item, size = 56, options = {}) {
    if (typeof document === 'undefined' || !item) return '';
    const auraOn = options.auraOn !== false;
    const variantIndex = Number(options.variantIndex) || 0;
    const key = this._key(item, size, auraOn, variantIndex);
    if (this.dataUrlCache.has(key)) return this.dataUrlCache.get(key);
    const canvas = this.getIconCanvas(item, size, options);
    if (!canvas) return '';
    const url = canvas.toDataURL('image/png');
    this.dataUrlCache.set(key, url);
    return url;
  }

  clear() {
    for (const c of this.cache.values()) { c.width = 0; c.height = 0; }
    this.cache.clear();
    this.dataUrlCache.clear();
  }
}

export const sharedItemIconAtlas = new ItemIconAtlas(360);

/**
 * Audit uniqueness across all 233 canonical Unique/Set/Mythic ("UP") items.
 */
export function auditCatalogVisualCoverage() {
  const recipes = MASTER_233_ITEMS_CATALOG.map((it) => ({
    item: it,
    recipe: resolveItemArtRecipe(it, 0),
    spellInfo: getCanonicalSpellInfo(it),
    weaponRangePx: getCanonicalWeaponRangePx(it),
    bossOwner: getBossOriginForItem(it.id),
  }));

  const signatureSet = new Set();
  const duplicateGroups = new Map();
  for (const row of recipes) {
    const r = row.recipe;
    const sig = `${r.type}|${r.primaryShape}|${r.guard}|${r.material}|${r.pommel}|${r.motif}|${r.element}`;
    signatureSet.add(sig);
    if (!duplicateGroups.has(sig)) duplicateGroups.set(sig, []);
    duplicateGroups.get(sig).push(row.item.id);
  }
  const collisions = Array.from(duplicateGroups.entries()).filter(([, ids]) => ids.length > 1);
  const incompleteSpells = recipes.filter((r) => r.spellInfo.incompleteFlag).map((r) => r.item.id);

  return {
    totalCatalogItems: MASTER_233_ITEMS_CATALOG.length,
    distinctVisualSignatures: signatureSet.size,
    collisionCount: collisions.length,
    collisions,
    incompleteSpellCount: incompleteSpells.length,
    incompleteSpellIds: incompleteSpells,
    calibrationItems: CALIBRATION_ITEM_IDS.map((id) => ({
      id,
      recipe: CALIBRATION_5_RECIPES[id],
    })),
  };
}
