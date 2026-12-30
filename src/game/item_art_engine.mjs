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
} from '../shared/kizuna_items_db_233.mjs';
import {
  GLOBAL_CRAFT_TRADITIONS,
  GENRE_DESIGN_TRADITIONS,
  MATERIAL_SCIENCE_PROFILES,
  COMPONENT_CONSTRUCTION_GRAMMAR,
  ITEM_FAMILIES,
  resolveItemIdentityRecord,
} from '../shared/kizuna_craft_library.mjs';
import { DROP_SKILL_RADIUS_RULES } from './contracts.mjs';

export {
  GLOBAL_CRAFT_TRADITIONS,
  GENRE_DESIGN_TRADITIONS,
  MATERIAL_SCIENCE_PROFILES,
  COMPONENT_CONSTRUCTION_GRAMMAR,
  ITEM_FAMILIES,
  resolveItemIdentityRecord,
};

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
  shakudo_patina: {
    id: 'shakudo_patina',
    label: 'Shakudō Patinated Alloy',
    hi: '#cbd5e1',
    mid: '#312e42',
    shadow: '#0f0e17',
    rim: '#e5c158',
    trim: '#d4af37',
    texture: 'hamon',
  },
  shibuichi_silver: {
    id: 'shibuichi_silver',
    label: 'Shibuichi Brushed Silver',
    hi: '#f8fafc',
    mid: '#9ca3af',
    shadow: '#374151',
    rim: '#fef3c7',
    trim: '#c9a227',
    texture: 'grain',
  },
  kundan_gold: {
    id: 'kundan_gold',
    label: 'Kundan 24k Foil Gold',
    hi: '#fef08a',
    mid: '#d99b18',
    shadow: '#6b3e06',
    rim: '#fde047',
    trim: '#dc2626',
    texture: 'enamel',
  },
  patinated_copper: {
    id: 'patinated_copper',
    label: 'Hammered Copper & Verdigris',
    hi: '#fed7aa',
    mid: '#c2410c',
    shadow: '#431407',
    rim: '#fb923c',
    trim: '#2dd4bf',
    texture: 'planished',
  },
  celestial_jade: {
    id: 'celestial_jade',
    label: 'Carved Nephrite Jade',
    hi: '#a7f3d0',
    mid: '#059669',
    shadow: '#064e3b',
    rim: '#6ee7b7',
    trim: '#eab308',
    texture: 'jade',
  },
  titanium_composite: {
    id: 'titanium_composite',
    label: 'Machined Titanium Composite',
    hi: '#e2e8f0',
    mid: '#475569',
    shadow: '#0f172a',
    rim: '#38bdf8',
    trim: '#818cf8',
    texture: 'cnc_tiles',
  },
});

export const CRAFT_TRADITIONS = Object.freeze({
  tiffany_architectural: {
    id: 'tiffany_architectural',
    label: 'Architectural High-Jewellery',
    stoneSetting: 'prong',
    surfaceTreatment: 'faceted_refraction',
    summary: 'Gemstone geometry drives the entire open-gallery structural skeleton.',
  },
  westwood_nana_punk: {
    id: 'westwood_nana_punk',
    label: 'Asymmetric Punk Hardware & Pearl',
    stoneSetting: 'bezel',
    surfaceTreatment: 'chain_drape',
    summary: 'Riveted iron frames, hanging chains, baroque pearls, and bold asymmetry.',
  },
  cartier_panthere_sculptural: {
    id: 'cartier_panthere_sculptural',
    label: 'Sculptural Zoomorphic Anatomy',
    stoneSetting: 'prong',
    surfaceTreatment: 'spotted_inlay',
    summary: 'Anatomical fangs, claws, and articulated spine curves shape the silhouette.',
  },
  etruscan_goldsmithing: {
    id: 'etruscan_goldsmithing',
    label: 'Etruscan Granulation & Filigree',
    stoneSetting: 'channel',
    surfaceTreatment: 'granulation',
    summary: 'Micro-granulation gold beads, braided wire frames, and hinged bails.',
  },
  mughal_kundan_meenakari: {
    id: 'mughal_kundan_meenakari',
    label: 'Mughal Kundan & Meenakari Enamel',
    stoneSetting: 'kundan',
    surfaceTreatment: 'meenakari_enamel',
    summary: 'Foil-backed kundan stone bezels framed by vibrant enamel petal galleries.',
  },
  japanese_sword_fittings: {
    id: 'japanese_sword_fittings',
    label: 'Japanese Shakudō & Tōsōgu Fittings',
    stoneSetting: 'flush',
    surfaceTreatment: 'hamon_wave',
    summary: 'Patinated shakudō metal, pierced tsuba, diamond tsuka-ito wrap, and hamon temper.',
  },
  akan_senegalese_goldwork: {
    id: 'akan_senegalese_goldwork',
    label: 'Akan & Senegalese Cast Goldwork',
    stoneSetting: 'bezel',
    surfaceTreatment: 'cast_relief',
    summary: 'Lost-wax cast geometric ribs, embossed sun medallions, and royal filigree.',
  },
  gia_mechanical_settings: {
    id: 'gia_mechanical_settings',
    label: 'GIA Mechanical Stone Mounting',
    stoneSetting: 'bezel',
    surfaceTreatment: 'machined_chamfer',
    summary: 'Structurally secure prong/bezel tension collars with realistic stone proportions.',
  },
  swiss_saxon_haute_horlogerie: {
    id: 'swiss_saxon_haute_horlogerie',
    label: 'Swiss & Saxon Haute Horlogerie',
    stoneSetting: 'bezel',
    surfaceTreatment: 'haute_horlogerie',
    summary: 'Openworked tourbillon cages, Côtes de Genève guilloché, flame-blued steel hands, and ruby pivot jewels.',
  },
});

export const STONE_SETTINGS = Object.freeze(['prong', 'bezel', 'kundan', 'channel', 'flush']);

export const COMPONENT_OPTIONS_BY_TYPE = Object.freeze({
  Sword: {
    primaryShapes: [
      'straight_fullered', 'curved_katana', 'flamberge_wave', 'broad_cleaver',
      'crystal_spire', 'rapier_needle', 'hooked_cutlass', 'runed_greatsword',
      'khopesh_sickle', 'executioner_notched', 'sawtooth_ripper', 'forked_twinblade', 'war_mallet',
    ],
    guards: ['t_bar', 'winged', 'crescent', 'horned_bronze', 'basket', 'gear_collar', 'spiked_cross'],
    handles: ['leather_wrap', 'cord_diamond', 'brass_coil', 'bone_ribbed'],
    pommels: ['orb', 'teardrop', 'prism', 'skull', 'gear_ring', 'fang', 'crescent_tail'],
    motifs: ['none', 'fuller_rune', 'serrated_back', 'ember_vein', 'frost_edge', 'twin_barbs', 'void_eye', 'chain_tassel'],
  },
  Dagger: {
    primaryShapes: [
      'stiletto', 'kris_wave', 'assassin_serrated', 'curved_talon',
      'brass_ward', 'chain_hook', 'sai_trident', 'punch_katar', 'anchor_fluke', 'key_bit_dirk',
    ],
    guards: ['needle_bar', 'twin_fang', 'knuckle_hook', 'chain_ring', 'crescent', 'horned_bronze'],
    handles: ['leather_wrap', 'cord_diamond', 'brass_coil', 'bone_ribbed'],
    pommels: ['fang', 'orb', 'ring_loop', 'prism', 'skull', 'crescent_tail'],
    motifs: ['none', 'drip_groove', 'serrated_back', 'venom_vein', 'frost_edge', 'shadow_notch', 'twin_barbs'],
  },
  Spear: {
    primaryShapes: [
      'leaf_halberd', 'crystal_lance', 'trident_fork', 'solar_pike',
      'banner_glaive', 'serrated_harpoon', 'axe_halberd', 'crescent_moon_glaive',
      'winged_partisan', 'monolith_slab', 'spiral_horn_lance',
    ],
    guards: ['iron_rivet', 'snowflake_collar', 'solar_disk', 'dragon_wing', 'thorn_ring', 'crescent_guard'],
    handles: ['ash_wood', 'gilded_pole', 'ebony_shaft', 'frost_core'],
    pommels: ['ferrule', 'weighted_cone', 'prism', 'twin_spike', 'ring_loop'],
    motifs: ['none', 'phoenix_barbs', 'frost_facets', 'tassel_banner', 'lightning_arc', 'venom_grooves', 'chain_tassel'],
  },
  Crossbow: {
    primaryShapes: [
      'recurve_horn', 'mechanical_rail', 'thorn_twin', 'dragon_wing',
      'heavy_steel', 'crescent_batwing', 'double_prod_arbalest', 'hand_pistol_bow', 'ring_stirrup_siege',
    ],
    guards: ['iron_stirrup', 'gear_crank', 'scope_sight', 'horn_crest', 'bayonet_lug'],
    handles: ['walnut_stock', 'obsidian_rail', 'brass_frame', 'ivory_carved'],
    pommels: ['silver_quarrel', 'incendiary_bolt', 'void_spike', 'storm_bolt', 'anchor_stock'],
    motifs: ['none', 'twin_cables', 'scope_prism', 'ember_chamber', 'frost_limbs', 'drum_mag'],
  },
  Javelin: {
    primaryShapes: [
      'barbed_broad', 'winged_plume', 'lightning_fork', 'venom_needle',
      'honey_spined', 'lunar_crescent', 'doom_harpoon', 'double_prong', 'spiral_corkscrew', 'anchor_dart',
    ],
    guards: ['balance_wrap', 'collar_fins', 'brass_rings', 'thorn_crown', 'crescent_guard'],
    handles: ['ash_wood', 'gilded_reed', 'dark_carbon', 'ivory_shaft'],
    pommels: ['fletched_tail', 'spike_butt', 'orb_counterweight', 'prism_tail', 'ring_loop'],
    motifs: ['none', 'feathered_shaft', 'spiral_flute', 'charged_tip', 'wave_barb', 'tassel_banner'],
  },
  Wand: {
    primaryShapes: [
      'faceted_crystal', 'void_claw_prism', 'solar_sunburst', 'chronomancer_astrolabe',
      'skull_effigy', 'honey_comb_drop', 'serpent_caduceus', 'crescent_lantern', 'horned_totem', 'winged_scepter', 'sugar_swirl_cane',
    ],
    guards: ['twin_prongs', 'gear_halo', 'vine_thorns', 'serpent_coil', 'winged_bezel'],
    handles: ['carved_ebony', 'ivory_fluted', 'gilded_reed', 'twisted_branch'],
    pommels: ['prism', 'orb', 'ring_loop', 'crescent', 'fang'],
    motifs: ['none', 'floating_ring', 'rune_spiral', 'dual_pendulum', 'core_shard', 'twin_wings'],
  },
  Staff: {
    primaryShapes: [
      'glacial_cathedral', 'crescent_moon', 'astral_armillary', 'phoenix_spire',
      'clockwork_pendulum', 'void_monolith', 'ledger_candelabra', 'druid_crook',
      'scythe_halberd_staff', 'stag_antler_staff', 'winged_seraph_staff',
    ],
    guards: ['snowflake_collar', 'twin_wings', 'gear_cradle', 'thorn_wrap', 'scroll_brackets'],
    handles: ['gnarled_oak', 'runed_basalt', 'brass_conduit', 'crystal_stave'],
    pommels: ['ferrule', 'prism', 'weighted_orb', 'twin_prong', 'crescent'],
    motifs: ['none', 'suspended_gem', 'rune_ribbon', 'orbital_rings', 'chain_charm', 'tassel_banner'],
  },
  Shield: {
    primaryShapes: [
      'heater', 'round_targe', 'pavise_tower', 'hex_carapace', 'kite',
      'spiked_buckler', 'peel_oval', 'portcullis_gate', 'crescent_moon_shield',
      'coffin_bastion', 'butterfly_aegis', 'notched_jousting_targe', 'horned_bulwark',
    ],
    guards: ['riveted_iron', 'gilded_scroll', 'frost_shards', 'thorns', 'gear_teeth', 'bone_rim', 'dragon_wings'],
    handles: ['leather_strap', 'steel_boss', 'brass_bezel'],
    pommels: ['frost_star', 'sun_emblem', 'null_sigil', 'anchor', 'crown', 'honey_hex', 'dragon_crest', 'skull_boss'],
    motifs: ['none', 'crossed_bands', 'faceted_plate', 'rivet_arc', 'claw_marks', 'slotted_window'],
  },
  Charm: {
    primaryShapes: [
      'faceted_gem', 'compass_astrolabe', 'hourglass', 'chalice_goblet', 'ward_key',
      'scroll_tome', 'crown_charm', 'pearl_shell', 'coin_medallion', 'crescent_pendant',
      'skull_totem', 'winged_scarab', 'lantern_cage', 'bell_chime', 'dual_scales',
      'eye_oculus', 'claw_talisman', 'flask_alembic', 'anchor_charm', 'butterfly_brooch',
    ],
    guards: ['filigree_gold', 'clockwork_ring', 'chained_iron', 'crystal_cage', 'bone_talon', 'honeycomb_bezel'],
    handles: ['chain_loop', 'silk_cord', 'ribbon_clasp'],
    pommels: ['void_eye', 'frost_prism', 'ember_core', 'sun_seal', 'twin_wings', 'poison_drop'],
    motifs: ['none', 'orbit_halo', 'pendant_tassel', 'engraved_seal', 'twin_gems', 'hanging_chain'],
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
  keyward:        { bossId: 'gatekeeper', bossName: 'Sanctum Gatekeeper', motifTag: 'gate_brass' },
  brasskey:       { bossId: 'gatekeeper', bossName: 'Sanctum Gatekeeper', motifTag: 'gate_brass' },
  lockbreaker:    { bossId: 'gatekeeper', bossName: 'Sanctum Gatekeeper', motifTag: 'gate_brass' },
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

/**
 * 8 Blind Calibration Showcase Items (Wave 1 Craftsmanship Gate):
 * Covers Sword, Dagger, Staff, Shield, Crossbow, Charm, Boss Relic, and Mythic across all 8
 * Global Craft Traditions. Each item must be immediately recognizable with Aura OFF & Labels OFF.
 */
export const CALIBRATION_8_RECIPES = Object.freeze({
  seppukublade: {
    calibrationRole: 'Sword · Japanese Tōsōgu & Shakudō',
    type: 'Sword',
    primaryShape: 'curved_katana',
    guard: 'gear_collar',
    handle: 'cord_diamond',
    pommel: 'crescent_tail',
    motif: 'fuller_rune',
    material: 'shakudo_patina',
    accentMaterial: 'tarnished_gold',
    craftTradition: 'japanese_sword_fittings',
    stoneSetting: 'flush',
    surfaceTreatment: 'hamon_wave',
    gemColor: '#f59e0b',
    auraStyle: 'none',
    auraIntensity: 0.25,
    customPrimary: '#36324a',
    customAccent: '#d4af37',
    notes: 'Curved single-edge blade with visible hamon temper wave, pierced shakudō tsuba, diamond tsuka-ito grip, and flush gold menuki.',
  },
  twinfangdagger: {
    calibrationRole: 'Dagger · Sculptural Zoomorphic (Panthère)',
    type: 'Dagger',
    primaryShape: 'curved_talon',
    guard: 'twin_fang',
    handle: 'bone_ribbed',
    pommel: 'fang',
    motif: 'twin_barbs',
    material: 'shibuichi_silver',
    accentMaterial: 'void_onyx',
    craftTradition: 'cartier_panthere_sculptural',
    stoneSetting: 'prong',
    surfaceTreatment: 'spotted_inlay',
    gemColor: '#10b981',
    auraStyle: 'none',
    auraIntensity: 0.3,
    customPrimary: '#cbd5e1',
    customAccent: '#10b981',
    notes: 'Predatory curved talon blade with sculpted twin-fang guard, articulated spine grip, onyx spot inlay, and prong-set emerald eyes.',
  },
  glacierstaff: {
    calibrationRole: 'Staff · Architectural High-Jewellery (Tiffany)',
    type: 'Staff',
    primaryShape: 'glacial_cathedral',
    guard: 'snowflake_collar',
    handle: 'crystal_stave',
    pommel: 'prism',
    motif: 'suspended_gem',
    material: 'frost_crystal',
    accentMaterial: 'shibuichi_silver',
    craftTradition: 'tiffany_architectural',
    stoneSetting: 'prong',
    surfaceTreatment: 'faceted_refraction',
    gemColor: '#38bdf8',
    auraStyle: 'shards',
    auraIntensity: 0.6,
    customPrimary: '#38bdf8',
    customAccent: '#f1f5f9',
    notes: 'Cathedral six-prong silver gallery sculpted around a faceted glacial sapphire core; unmistakable silhouette with Aura OFF.',
  },
  portcullis: {
    calibrationRole: 'Shield · Punk Hardware & Pearl (Westwood × NANA)',
    type: 'Shield',
    primaryShape: 'portcullis_gate',
    guard: 'riveted_iron',
    handle: 'steel_boss',
    pommel: 'crown',
    motif: 'slotted_window',
    material: 'forged_steel',
    accentMaterial: 'tarnished_gold',
    craftTradition: 'westwood_nana_punk',
    stoneSetting: 'bezel',
    surfaceTreatment: 'chain_drape',
    gemColor: '#f8fafc',
    auraStyle: 'none',
    auraIntensity: 0.4,
    customPrimary: '#64748b',
    customAccent: '#f8fafc',
    notes: 'Pierced portcullis iron tower shield with asymmetric draped safety chains, riveted bezel trim, and baroque pearl boss.',
  },
  gildedbow: {
    calibrationRole: 'Crossbow · Cast Royal Goldwork (Akan / Senegalese)',
    type: 'Crossbow',
    primaryShape: 'double_prod_arbalest',
    guard: 'horn_crest',
    handle: 'walnut_stock',
    pommel: 'anchor_stock',
    motif: 'twin_cables',
    material: 'tarnished_gold',
    accentMaterial: 'ancient_bronze',
    craftTradition: 'akan_senegalese_goldwork',
    stoneSetting: 'bezel',
    surfaceTreatment: 'cast_relief',
    gemColor: '#f59e0b',
    auraStyle: 'none',
    auraIntensity: 0.35,
    customPrimary: '#d4af37',
    customAccent: '#92400e',
    notes: 'Double-prod ceremonial cast-gold arbalest featuring stepped Akan geometric relief ribs, embossed sun boss, and lacquered walnut stock.',
  },
  hourglasspendant: {
    calibrationRole: 'Charm · Etruscan Granulation & Filigree',
    type: 'Charm',
    primaryShape: 'hourglass',
    guard: 'filigree_gold',
    handle: 'chain_loop',
    pommel: 'sun_seal',
    motif: 'pendant_tassel',
    material: 'tarnished_gold',
    accentMaterial: 'astral_brass',
    craftTradition: 'etruscan_goldsmithing',
    stoneSetting: 'channel',
    surfaceTreatment: 'granulation',
    gemColor: '#fbbf24',
    auraStyle: 'runes',
    auraIntensity: 0.45,
    customPrimary: '#eab308',
    customAccent: '#fef08a',
    notes: 'Heirloom hourglass amulet rimmed with Etruscan gold micro-granulation beads, braided wire frame, and channel-set citrine sand.',
  },
  frostlance: {
    calibrationRole: 'Boss Relic · GIA Mechanical Stone-Setting (Frost)',
    type: 'Spear',
    primaryShape: 'crystal_lance',
    guard: 'snowflake_collar',
    handle: 'frost_core',
    pommel: 'prism',
    motif: 'frost_facets',
    material: 'frost_crystal',
    accentMaterial: 'forged_steel',
    craftTradition: 'gia_mechanical_settings',
    stoneSetting: 'bezel',
    surfaceTreatment: 'machined_chamfer',
    gemColor: '#bae6fd',
    auraStyle: 'shards',
    auraIntensity: 0.72,
    customPrimary: '#38bdf8',
    customAccent: '#e0f2fe',
    notes: 'Frost boss relic with machined silver tension collar mechanically seating a cleaved glacial spire spearhead.',
  },
  voidgrasp: {
    calibrationRole: 'Mythic · Mughal Kundan & Meenakari Enamel (Pop)',
    type: 'Dagger',
    primaryShape: 'kris_wave',
    guard: 'knuckle_hook',
    handle: 'brass_coil',
    pommel: 'crescent_tail',
    motif: 'void_eye',
    material: 'kundan_gold',
    accentMaterial: 'void_onyx',
    craftTradition: 'mughal_kundan_meenakari',
    stoneSetting: 'kundan',
    surfaceTreatment: 'meenakari_enamel',
    gemColor: '#c084fc',
    auraStyle: 'rings',
    auraIntensity: 0.95,
    customPrimary: '#d99b18',
    customAccent: '#c084fc',
    notes: 'Wavy ceremonial void-kris with kundan gold-foil bezel cradling a dark amethyst eye, framed by crimson-violet meenakari enamel petals.',
  },
});

export const CALIBRATION_8_ITEM_IDS = Object.freeze(Object.keys(CALIBRATION_8_RECIPES));

export function resolveItemCraftIdentity(item, recipe = null) {
  const it = item || {};
  const rec = recipe || {};
  const cal8 = CALIBRATION_8_RECIPES[it.id];
  const fallbackTraditionKeys = Object.keys(CRAFT_TRADITIONS).filter((k) => k !== 'swiss_saxon_haute_horlogerie');
  const h = hashString(`${it.id || it.name}:${it.type || 'Sword'}:${it.element || 'physical'}`);
  let traditionId = rec.craftTradition || cal8?.craftTradition;
  if (!traditionId) {
    const n = String(it.name || '').toLowerCase();
    const bossId = getBossOriginForItem(it.id)?.bossId;
    if (n.includes('katana') || n.includes('ronin') || n.includes('seppuku') || bossId === 'ronin') traditionId = 'japanese_sword_fittings';
    else if (n.includes('chrono') || n.includes('clock') || n.includes('watch') || n.includes('astrolabe') || n.includes('gear') || n.includes('pendulum') || bossId === 'timeoracle' || bossId === 'conductor') traditionId = 'swiss_saxon_haute_horlogerie';
    else if (n.includes('claw') || n.includes('fang') || n.includes('viper') || n.includes('bear') || n.includes('wolf')) traditionId = 'cartier_panthere_sculptural';
    else if (n.includes('chain') || n.includes('portcullis') || n.includes('iron') || n.includes('skull') || n.includes('thorn')) traditionId = 'westwood_nana_punk';
    else if (n.includes('crown') || n.includes('royal') || n.includes('gilded') || n.includes('sun') || n.includes('gold')) traditionId = 'akan_senegalese_goldwork';
    else if (n.includes('hourglass') || n.includes('compass') || n.includes('pendant') || n.includes('coin') || n.includes('bell')) traditionId = 'etruscan_goldsmithing';
    else if (n.includes('void') || n.includes('ember') || n.includes('phoenix') || n.includes('lotus') || n.includes('crimson')) traditionId = 'mughal_kundan_meenakari';
    else if (n.includes('crystal') || n.includes('prism') || n.includes('star') || n.includes('glacier') || n.includes('frost')) traditionId = 'tiffany_architectural';
    else traditionId = fallbackTraditionKeys[h % fallbackTraditionKeys.length];
  }
  const trad = CRAFT_TRADITIONS[traditionId] || CRAFT_TRADITIONS.gia_mechanical_settings;
  const idRec = resolveItemIdentityRecord(it);
  return {
    craftTradition: trad.id,
    craftLabel: trad.label,
    stoneSetting: rec.stoneSetting || cal8?.stoneSetting || trad.stoneSetting,
    surfaceTreatment: rec.surfaceTreatment || cal8?.surfaceTreatment || trad.surfaceTreatment,
    gemColor: rec.gemColor || cal8?.gemColor || ELEM_AURA_COLORS[String(it.element || 'physical').toLowerCase()]?.glow || '#e2e8f0',
    makerSummary: trad.summary,
    craftLibraryId: rec.craftLibraryId || idRec.craftInspiration,
    craftLibraryName: idRec.craftName,
    historicalOrFictional: idRec.historicalOrFictional,
    itemFamily: idRec.itemFamily,
    primaryMaterialProfile: idRec.primaryMaterial,
    secondaryMaterialProfile: idRec.secondaryMaterial,
    constructionComponents: idRec.distinctiveComponents,
    magicalOrSciFiMechanism: idRec.magicalOrSciFiMechanism,
  };
}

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

const CATALOG_CLASS_SLOT_MAP = new Map();
{
  const counters = new Map();
  for (const it of MASTER_233_ITEMS_CATALOG) {
    const t = it.type || 'Sword';
    const idx = counters.get(t) || 0;
    counters.set(t, idx + 1);
    CATALOG_CLASS_SLOT_MAP.set(it.id, idx);
  }
}

function choosePrimaryShape(item, opts, h) {
  const n = String(item?.name || '').toLowerCase();
  const t = item?.type || 'Sword';
  const shapes = opts.primaryShapes;

  if (t === 'Sword') {
    if (n.includes('hammer') || n.includes('mallet')) return 'war_mallet';
    if (n.includes('grin') || n.includes('saw') || n.includes('fang')) return 'sawtooth_ripper';
    if (n.includes('katana') || n.includes('seppuku') || n.includes('ronin') || n.includes('moonblade')) return 'curved_katana';
    if (n.includes('cutlass') || n.includes('brine') || n.includes('pirate') || n.includes('tide')) return 'hooked_cutlass';
    if (n.includes('rapier') || n.includes('duelist') || n.includes('needle') || n.includes('quicksilver')) return 'rapier_needle';
    if (n.includes('pyre') || n.includes('flame') || n.includes('ember') || n.includes('inferno') || n.includes('sun')) return 'flamberge_wave';
    if (n.includes('crystal') || n.includes('frost') || n.includes('glacier') || n.includes('prism')) return 'crystal_spire';
    if (n.includes('splitter') || n.includes('fork') || n.includes('twin')) return 'forked_twinblade';
    if (n.includes('world') || n.includes('doom') || n.includes('colossus') || n.includes('reaper')) return 'executioner_notched';
    if (n.includes('cleaver') || n.includes('greatsword') || n.includes('boulder')) return 'runed_greatsword';
    if (n.includes('sickle') || n.includes('crescent') || n.includes('sand')) return 'khopesh_sickle';
  }
  if (t === 'Dagger') {
    if (n.includes('anchor')) return 'anchor_fluke';
    if (n.includes('key') || n.includes('lock')) return 'key_bit_dirk';
    if (n.includes('twin') || n.includes('sai') || n.includes('fork')) return 'sai_trident';
    if (n.includes('katar') || n.includes('claw') || n.includes('fist')) return 'punch_katar';
    if (n.includes('kris') || n.includes('serpent') || n.includes('flame')) return 'kris_wave';
    if (n.includes('fang') || n.includes('talon') || n.includes('stinger')) return 'curved_talon';
    if (n.includes('assassin') || n.includes('viper') || n.includes('bleed') || n.includes('ripper')) return 'assassin_serrated';
    if (n.includes('chain') || n.includes('brass')) return 'brass_ward';
  }
  if (t === 'Spear') {
    if (n.includes('mountain') || n.includes('shard') || n.includes('boulder')) return 'monolith_slab';
    if (n.includes('moon') || n.includes('lunar')) return 'crescent_moon_glaive';
    if (n.includes('wing') || n.includes('dragon') || n.includes('sky')) return 'winged_partisan';
    if (n.includes('halberd') || n.includes('axe')) return 'axe_halberd';
    if (n.includes('frost') || n.includes('glacier') || n.includes('crystal')) return 'crystal_lance';
    if (n.includes('trident') || n.includes('tide') || n.includes('abyss') || n.includes('harpoon')) return 'trident_fork';
    if (n.includes('sun') || n.includes('solar') || n.includes('thunder')) return 'solar_pike';
    if (n.includes('glaive') || n.includes('banner') || n.includes('thorn')) return 'banner_glaive';
  }
  if (t === 'Crossbow') {
    if (n.includes('double') || n.includes('twin') || n.includes('repeat')) return 'double_prod_arbalest';
    if (n.includes('bat') || n.includes('night') || n.includes('shadow') || n.includes('moon')) return 'crescent_batwing';
    if (n.includes('hand') || n.includes('quick') || n.includes('swift')) return 'hand_pistol_bow';
    if (n.includes('siege') || n.includes('cannon') || n.includes('doom') || n.includes('god')) return 'ring_stirrup_siege';
    if (n.includes('dragon') || n.includes('wing')) return 'dragon_wing';
    if (n.includes('thorn') || n.includes('barb')) return 'thorn_twin';
    if (n.includes('rail') || n.includes('clock') || n.includes('gear')) return 'mechanical_rail';
  }
  if (t === 'Javelin') {
    if (n.includes('anchor') || n.includes('brine')) return 'anchor_dart';
    if (n.includes('twin') || n.includes('double')) return 'double_prong';
    if (n.includes('spiral') || n.includes('wind')) return 'spiral_corkscrew';
    if (n.includes('moon') || n.includes('lunar')) return 'lunar_crescent';
    if (n.includes('doom') || n.includes('world') || n.includes('harpoon')) return 'doom_harpoon';
    if (n.includes('tide') || n.includes('wing') || n.includes('sky')) return 'winged_plume';
    if (n.includes('honey')) return 'honey_spined';
    if (n.includes('venom') || n.includes('poison')) return 'venom_needle';
    if (n.includes('thunder') || n.includes('storm') || n.includes('spark')) return 'lightning_fork';
  }
  if (t === 'Wand') {
    if (n.includes('sugar') || n.includes('candy')) return 'sugar_swirl_cane';
    if (n.includes('wing') || n.includes('royal') || n.includes('scepter')) return 'winged_scepter';
    if (n.includes('lantern') || n.includes('moon') || n.includes('tide')) return 'crescent_lantern';
    if (n.includes('serpent') || n.includes('viper') || n.includes('baton')) return 'serpent_caduceus';
    if (n.includes('horn') || n.includes('thorn')) return 'horned_totem';
    if (n.includes('void') || n.includes('null') || n.includes('grasp') || n.includes('shadow')) return 'void_claw_prism';
    if (n.includes('chrono') || n.includes('time') || n.includes('oracle') || n.includes('star')) return 'chronomancer_astrolabe';
    if (n.includes('sun') || n.includes('fire') || n.includes('ember') || n.includes('cinder')) return 'solar_sunburst';
    if (n.includes('honey')) return 'honey_comb_drop';
    if (n.includes('doom') || n.includes('skull') || n.includes('bone') || n.includes('venom')) return 'skull_effigy';
  }
  if (t === 'Staff') {
    if (n.includes('scythe') || n.includes('reap') || n.includes('doom')) return 'scythe_halberd_staff';
    if (n.includes('thorn') || n.includes('oak') || n.includes('crook')) return 'druid_crook';
    if (n.includes('stag') || n.includes('horn') || n.includes('antler')) return 'stag_antler_staff';
    if (n.includes('wing') || n.includes('angel') || n.includes('dawn')) return 'winged_seraph_staff';
    if (n.includes('frost') || n.includes('glacier') || n.includes('ice')) return 'glacial_cathedral';
    if (n.includes('moon') || n.includes('lunar') || n.includes('night')) return 'crescent_moon';
    if (n.includes('star') || n.includes('astral') || n.includes('comet') || n.includes('sky')) return 'astral_armillary';
    if (n.includes('chrono') || n.includes('clock') || n.includes('gear')) return 'clockwork_pendulum';
    if (n.includes('ledger') || n.includes('tome') || n.includes('ink') || n.includes('honey')) return 'ledger_candelabra';
    if (n.includes('void') || n.includes('null')) return 'void_monolith';
    if (n.includes('fire') || n.includes('sun') || n.includes('phoenix')) return 'phoenix_spire';
  }
  if (t === 'Shield') {
    if (n.includes('thorn') || n.includes('spike')) return 'spiked_buckler';
    if (n.includes('portcullis') || n.includes('gate') || n.includes('ledger')) return 'portcullis_gate';
    if (n.includes('frost') || n.includes('glacial') || n.includes('ice')) return 'hex_carapace';
    if (n.includes('moon') || n.includes('crescent') || n.includes('thunder')) return 'crescent_moon_shield';
    if (n.includes('void') || n.includes('null') || n.includes('coffin') || n.includes('anti')) return 'coffin_bastion';
    if (n.includes('dawn') || n.includes('wing') || n.includes('butterfly')) return 'butterfly_aegis';
    if (n.includes('horn') || n.includes('bull') || n.includes('iron') || n.includes('dragon')) return 'horned_bulwark';
    if (n.includes('notch') || n.includes('duel') || n.includes('buckler') || n.includes('dead')) return 'notched_jousting_targe';
    if (n.includes('carapace') || n.includes('scarab') || n.includes('honey')) return 'hex_carapace';
    if (n.includes('tower') || n.includes('aegis') || n.includes('wall')) return 'pavise_tower';
    if (n.includes('targe') || n.includes('orb') || n.includes('galvanic')) return 'round_targe';
    if (n.includes('peel') || n.includes('royal')) return 'peel_oval';
    if (n.includes('crown') || n.includes('kite')) return 'kite';
  }
  if (t === 'Charm') {
    if (n.includes('skull') || n.includes('death') || n.includes('grin')) return 'skull_totem';
    if (n.includes('wing') || n.includes('scarab') || n.includes('bee')) return 'winged_scarab';
    if (n.includes('lantern') || n.includes('ember') || n.includes('furnace')) return 'lantern_cage';
    if (n.includes('bell') || n.includes('chime') || n.includes('doom')) return 'bell_chime';
    if (n.includes('scale') || n.includes('balance') || n.includes('ledger') || n.includes('double')) return 'dual_scales';
    if (n.includes('eye') || n.includes('lens') || n.includes('storm') || n.includes('oculus')) return 'eye_oculus';
    if (n.includes('claw') || n.includes('fang') || n.includes('tooth') || n.includes('tusk')) return 'claw_talisman';
    if (n.includes('flask') || n.includes('vial') || n.includes('inkwell') || n.includes('toxin')) return 'flask_alembic';
    if (n.includes('anchor') || n.includes('brine')) return 'anchor_charm';
    if (n.includes('moon') || n.includes('crescent') || n.includes('veil')) return 'crescent_pendant';
    if (n.includes('butterfly') || n.includes('moth') || n.includes('peel')) return 'butterfly_brooch';
    if (n.includes('hourglass') || n.includes('time') || n.includes('sand')) return 'hourglass';
    if (n.includes('compass') || n.includes('astrolabe') || n.includes('gear')) return 'compass_astrolabe';
    if (n.includes('goblet') || n.includes('cup')) return 'chalice_goblet';
    if (n.includes('key') || n.includes('lock')) return 'ward_key';
    if (n.includes('book') || n.includes('code') || n.includes('bookmark') || n.includes('pouch')) return 'scroll_tome';
    if (n.includes('crown') || n.includes('crest') || n.includes('thorn')) return 'crown_charm';
    if (n.includes('pearl') || n.includes('shell') || n.includes('gum')) return 'pearl_shell';
    if (n.includes('coin') || n.includes('medallion') || n.includes('honeycomb')) return 'coin_medallion';
  }

  return shapes[h % shapes.length];
}

function buildSilhouetteSpec(it, type, primaryShape, guard, handle, pommel, motif, variantIndex, h) {
  const slotIdx = CATALOG_CLASS_SLOT_MAP.has(it?.id)
    ? CATALOG_CLASS_SLOT_MAP.get(it.id) + variantIndex * 7
    : (h % 53) + variantIndex * 7;

  const weaponTilts = [-0.42 * Math.PI, -0.31 * Math.PI, -0.22 * Math.PI, -0.13 * Math.PI, -0.04 * Math.PI, 0.07 * Math.PI, 0.19 * Math.PI, 0.31 * Math.PI];
  const shieldTilts = [-0.56, -0.36, -0.18, 0.0, 0.18, 0.36, 0.56];
  const charmTilts  = [-0.50, -0.32, -0.15, 0.0, 0.15, 0.32, 0.50];

  const compHash = hashString(`${type}|${primaryShape}|${guard}|${handle}|${pommel}|${motif}|${slotIdx}`);
  const isCalib = Boolean(CALIBRATION_5_RECIPES[it?.id] || CALIBRATION_8_RECIPES[it?.id]) && variantIndex === 0 && !it?.artRecipe?.overrideCalibration;

  const tiltPool = type === 'Shield' ? shieldTilts : type === 'Charm' ? charmTilts : weaponTilts;
  const tiltRad = isCalib
    ? (it?.id === 'sunfire_spear' ? Math.PI * 0.22 : type === 'Sword' ? -Math.PI * 0.24 : type === 'Dagger' ? -Math.PI * 0.17 : type === 'Spear' ? -Math.PI * 0.25 : type === 'Staff' ? -Math.PI * 0.19 : type === 'Crossbow' ? -Math.PI * 0.14 : type === 'Shield' ? 0 : 0.04)
    : tiltPool[(slotIdx + (compHash % 3)) % tiltPool.length];

  const mirrorX = isCalib ? (it?.id === 'twinfangdagger' ? -1 : 1) : (slotIdx % 2 === 0 ? 1 : -1);
  const lengthScales = [0.74, 0.86, 0.96, 1.08, 0.80, 0.92, 1.04];
  const widthScales  = [0.64, 0.82, 1.02, 1.24, 0.72, 1.14, 1.34];
  const headScales   = [0.72, 0.92, 1.12, 1.30, 0.82, 1.02, 1.22];

  const offPatternX = [0, -0.095, 0.095, -0.065, 0.065, -0.11, 0.11, 0.035, -0.035];
  const offPatternY = [0, -0.085, 0.085, 0.060, -0.060, 0.10, -0.10, -0.04, 0.04];

  const cutouts = ['none', 'center_slot', 'twin_holes', 'crescent_void', 'notched_rim'];
  const appendages = ['none', 'side_wings', 'dangling_chain', 'horned_flare', 'banner_pennant', 'spur_hooks'];

  return {
    slotIdx,
    tiltRad,
    mirrorX,
    lengthScale: isCalib ? 1.0 : lengthScales[(slotIdx * 3 + (compHash >>> 2)) % lengthScales.length],
    widthScale: isCalib ? 1.0 : widthScales[(slotIdx * 5 + (compHash >>> 5)) % widthScales.length],
    headScale: isCalib ? 1.0 : headScales[(slotIdx * 7 + (compHash >>> 8)) % headScales.length],
    offsetX: isCalib ? 0 : offPatternX[slotIdx % offPatternX.length],
    offsetY: isCalib ? 0 : offPatternY[(slotIdx * 2 + 1) % offPatternY.length],
    cutoutStyle: isCalib ? 'none' : cutouts[(slotIdx + (compHash >>> 11)) % cutouts.length],
    appendageStyle: isCalib ? 'none' : appendages[(slotIdx * 2 + (compHash >>> 14)) % appendages.length],
  };
}

/**
 * Resolve modular visual recipe for ANY KIZUNA item (Catalog 233, Magic, Rare, Starter, or Forge override).
 */
export function resolveItemArtRecipe(item, variantIndex = 0) {
  const it = item || { id: 'default_sword', name: 'Iron Sword', type: 'Sword', rarity: 'Magic', element: 'physical' };
  const type = BASE_TYPES_TABLE[it.type] ? it.type : 'Sword';
  const opts = COMPONENT_OPTIONS_BY_TYPE[type] || COMPONENT_OPTIONS_BY_TYPE.Sword;
  const cal8 = CALIBRATION_8_RECIPES[it.id];
  const cal5 = CALIBRATION_5_RECIPES[it.id];
  const cal = cal8 || cal5;

  const ov = it.artRecipe || {};
  const seedStr = `${it.id || it.name}:${type}:${it.element || 'physical'}:v${variantIndex}`;
  const h = hashString(seedStr);

  if (cal && variantIndex === 0 && !ov.overrideCalibration) {
    const craft = resolveItemCraftIdentity(it, { ...cal, ...ov });
    const merged = {
      itemId: it.id,
      name: it.name,
      rarity: it.rarity || 'Unique',
      element: it.element || 'physical',
      type: cal.type || type,
      bossOwner: getBossOriginForItem(it.id),
      isCalibrated: true,
      isCalibration8: Boolean(cal8),
      calibrationRole: cal.calibrationRole,
      variantIndex,
      ...cal,
      ...craft,
      ...ov,
      customPrimary: it.customPrimaryHex || ov.customPrimary || cal.customPrimary,
      customAccent: it.customHiHex || ov.customAccent || cal.customAccent,
    };
    merged.silhouetteSpec = ov.silhouetteSpec || buildSilhouetteSpec(it, merged.type, merged.primaryShape, merged.guard, merged.handle, merged.pommel, merged.motif, variantIndex, h);
    return merged;
  }

  const slotIdx = CATALOG_CLASS_SLOT_MAP.has(it.id) ? CATALOG_CLASS_SLOT_MAP.get(it.id) : (h % 53);
  const material = ov.material || chooseMaterialForItem(it, h + variantIndex * 7);
  const matKeys = Object.keys(MATERIAL_GRAMMAR);
  const accentMaterial = ov.accentMaterial || matKeys[(h + 3 + variantIndex) % matKeys.length];

  const primaryShape = ov.primaryShape || choosePrimaryShape(it, opts, h + slotIdx + variantIndex * 11);
  const guard = ov.guard || opts.guards[((h >>> 3) + slotIdx + variantIndex * 5) % opts.guards.length];
  const handle = ov.handle || opts.handles[((h >>> 7) + slotIdx + variantIndex * 3) % opts.handles.length];
  const pommel = ov.pommel || opts.pommels[((h >>> 11) + slotIdx + variantIndex * 7) % opts.pommels.length];
  const motif = ov.motif || opts.motifs[((h >>> 15) + slotIdx + variantIndex * 3) % opts.motifs.length];

  const isUp = it.rarity === 'Unique' || it.rarity === 'Set' || it.rarity === 'Mythic';
  const elem = String(it.element || 'physical').toLowerCase();
  const auraStyle = ov.auraStyle || (
    !isUp ? 'none' :
    it.rarity === 'Mythic' ? (elem === 'fire' ? 'corona' : elem === 'void' ? 'rings' : 'shards') :
    it.rarity === 'Set' ? 'runes' :
    ELEM_AURA_COLORS[elem]?.particle || 'embers'
  );
  const auraIntensity = ov.auraIntensity ?? (it.rarity === 'Mythic' ? 0.85 : it.rarity === 'Set' ? 0.65 : it.rarity === 'Unique' ? 0.45 : 0);
  const craft = resolveItemCraftIdentity(it, ov);

  return {
    itemId: it.id || 'item',
    name: it.name || 'Equipment',
    rarity: it.rarity || 'Magic',
    element: elem,
    type,
    bossOwner: getBossOriginForItem(it.id),
    isCalibrated: Boolean(cal),
    isCalibration8: Boolean(cal8),
    calibrationRole: cal?.calibrationRole || null,
    variantIndex,
    primaryShape,
    guard,
    handle,
    pommel,
    motif,
    material,
    accentMaterial,
    ...craft,
    auraStyle,
    auraIntensity,
    customPrimary: it.customPrimaryHex || ov.customPrimary || null,
    customAccent: it.customHiHex || ov.customAccent || null,
    silhouetteSpec: ov.silhouetteSpec || buildSilhouetteSpec(it, type, primaryShape, guard, handle, pommel, motif, variantIndex, h),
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

function applyCutout(ctx, drawCutFn) {
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  ctx.fillStyle = '#000000';
  ctx.strokeStyle = '#000000';
  drawCutFn();
  ctx.restore();
}

function drawSwordOrDagger(ctx, S, recipe, pal, isDagger) {
  const sp = recipe.silhouetteSpec || {};
  ctx.save();
  ctx.translate(S * (0.5 + (sp.offsetX || 0) * 0.5), S * (0.52 + (sp.offsetY || 0) * 0.5));
  ctx.rotate(sp.tiltRad ?? -Math.PI * 0.24);
  if (sp.mirrorX === -1) ctx.scale(-1, 1);

  const lenScale = (isDagger ? 0.74 : 1.0) * (sp.lengthScale || 1.0);
  const wMul = sp.widthScale || 1.0;
  const bladeTop = -S * 0.43 * lenScale;
  const guardY = S * 0.16 * lenScale;
  const pommelY = S * 0.36 * lenScale;
  const shape = recipe.primaryShape || 'straight_fullered';
  const bw = S * (
    shape === 'rapier_needle' || shape === 'stiletto' ? 0.034 :
    shape === 'runed_greatsword' || shape === 'broad_cleaver' || shape === 'executioner_notched' ? 0.105 :
    shape === 'war_mallet' ? 0.14 :
    shape === 'crystal_spire' || shape === 'brass_ward' ? 0.08 :
    0.068
  ) * wMul;

  const bg = ctx.createLinearGradient(-bw, 0, bw, 0);
  bg.addColorStop(0, pal.hi);
  bg.addColorStop(0.5, pal.mid);
  bg.addColorStop(1, pal.shadow);
  ctx.fillStyle = bg;
  ctx.strokeStyle = pal.rim;
  ctx.lineWidth = Math.max(1.1, S * 0.02);

  // 1. Primary Blade Silhouette
  ctx.beginPath();
  if (shape === 'war_mallet') {
    ctx.roundRect(-bw * 1.45, bladeTop, bw * 2.9, (guardY - bladeTop) * 0.46, S * 0.04);
    ctx.rect(-S * 0.042, bladeTop + (guardY - bladeTop) * 0.42, S * 0.084, guardY - bladeTop - (guardY - bladeTop) * 0.42);
  } else if (shape === 'khopesh_sickle') {
    ctx.moveTo(0, guardY);
    ctx.lineTo(bw * 0.85, guardY);
    ctx.lineTo(bw * 0.9, (bladeTop + guardY) * 0.48);
    ctx.quadraticCurveTo(bw * 2.55, bladeTop + S * 0.04, -bw * 0.4, bladeTop);
    ctx.quadraticCurveTo(bw * 1.0, bladeTop + S * 0.14, -bw * 0.45, (bladeTop + guardY) * 0.48);
    ctx.lineTo(-bw * 0.72, guardY);
    ctx.closePath();
  } else if (shape === 'forked_twinblade' || shape === 'sai_trident') {
    ctx.moveTo(-bw * 1.15, bladeTop);
    ctx.lineTo(-bw * 0.35, bladeTop + S * 0.15 * lenScale);
    ctx.lineTo(0, bladeTop + S * 0.04 * lenScale);
    ctx.lineTo(bw * 0.35, bladeTop + S * 0.15 * lenScale);
    ctx.lineTo(bw * 1.15, bladeTop);
    ctx.lineTo(bw * 1.25, guardY - S * 0.04);
    ctx.lineTo(bw * 0.65, guardY);
    ctx.lineTo(-bw * 0.65, guardY);
    ctx.lineTo(-bw * 1.25, guardY - S * 0.04);
    ctx.closePath();
  } else if (shape === 'executioner_notched') {
    ctx.moveTo(-bw * 1.1, bladeTop + S * 0.02);
    ctx.lineTo(bw * 1.25, bladeTop + S * 0.02);
    ctx.lineTo(bw * 0.72, (bladeTop + guardY) * 0.45);
    ctx.lineTo(bw * 1.35, (bladeTop + guardY) * 0.55);
    ctx.lineTo(bw * 0.9, guardY);
    ctx.lineTo(-bw * 0.9, guardY);
    ctx.lineTo(-bw * 1.25, (bladeTop + guardY) * 0.52);
    ctx.closePath();
  } else if (shape === 'sawtooth_ripper') {
    ctx.moveTo(0, bladeTop);
    for (let s = 1; s <= 5; s++) {
      const yy = bladeTop + ((guardY - bladeTop) * s) / 5.2;
      ctx.lineTo(bw * 1.65, yy - S * 0.02);
      ctx.lineTo(bw * 0.68, yy);
    }
    ctx.lineTo(bw * 0.82, guardY);
    ctx.lineTo(-bw * 0.8, guardY);
    ctx.lineTo(-bw * 0.72, bladeTop + S * 0.1);
    ctx.closePath();
  } else if (shape === 'punch_katar') {
    ctx.moveTo(0, bladeTop);
    ctx.lineTo(bw * 1.45, guardY - S * 0.05);
    ctx.lineTo(-bw * 1.45, guardY - S * 0.05);
    ctx.closePath();
  } else if (shape === 'anchor_fluke') {
    ctx.moveTo(0, bladeTop);
    ctx.lineTo(bw * 0.55, (bladeTop + guardY) * 0.45);
    ctx.lineTo(bw * 2.1, bladeTop + S * 0.14 * lenScale);
    ctx.lineTo(bw * 1.3, guardY - S * 0.03);
    ctx.lineTo(0, guardY);
    ctx.lineTo(-bw * 1.3, guardY - S * 0.03);
    ctx.lineTo(-bw * 2.1, bladeTop + S * 0.14 * lenScale);
    ctx.lineTo(-bw * 0.55, (bladeTop + guardY) * 0.45);
    ctx.closePath();
  } else if (shape === 'key_bit_dirk') {
    ctx.rect(-bw * 0.45, bladeTop, bw * 0.9, guardY - bladeTop);
    ctx.rect(bw * 0.35, bladeTop + S * 0.02, bw * 1.35, S * 0.055);
    ctx.rect(bw * 0.35, bladeTop + S * 0.11, bw * 1.0, S * 0.05);
  } else if (shape === 'flamberge_wave' || shape === 'kris_wave') {
    ctx.moveTo(0, bladeTop);
    const steps = 6;
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const y = bladeTop + (guardY - bladeTop) * t;
      ctx.lineTo(bw + Math.sin(t * Math.PI * 4) * bw * 0.54, y);
    }
    for (let i = steps; i >= 0; i--) {
      const t = i / steps;
      const y = bladeTop + (guardY - bladeTop) * t;
      ctx.lineTo(-bw + Math.sin(t * Math.PI * 4 + 0.7) * bw * 0.54, y);
    }
    ctx.closePath();
  } else if (shape === 'curved_katana' || shape === 'curved_talon') {
    ctx.moveTo(bw * 0.65, bladeTop);
    ctx.quadraticCurveTo(bw * 2.25, (bladeTop + guardY) * 0.38, bw * 0.72, guardY);
    ctx.lineTo(-bw * 0.62, guardY);
    ctx.quadraticCurveTo(bw * 0.35, (bladeTop + guardY) * 0.45, bw * 0.22, bladeTop + S * 0.04);
    ctx.closePath();
  } else if (shape === 'hooked_cutlass' || shape === 'chain_hook') {
    ctx.moveTo(-bw * 0.2, bladeTop + S * 0.02);
    ctx.quadraticCurveTo(bw * 2.35, bladeTop + S * 0.08, bw * 1.45, bladeTop + S * 0.22);
    ctx.lineTo(bw * 0.85, guardY);
    ctx.lineTo(-bw * 0.7, guardY);
    ctx.quadraticCurveTo(bw * 0.15, (bladeTop + guardY) * 0.5, -bw * 0.2, bladeTop + S * 0.02);
    ctx.closePath();
  } else if (shape === 'broad_cleaver') {
    ctx.moveTo(-bw * 0.85, bladeTop + S * 0.05);
    ctx.lineTo(bw * 1.4, bladeTop);
    ctx.lineTo(bw * 1.2, guardY - S * 0.04);
    ctx.lineTo(bw * 0.6, guardY);
    ctx.lineTo(-bw * 0.85, guardY);
    ctx.closePath();
  } else if (shape === 'crystal_spire') {
    ctx.moveTo(0, bladeTop - S * 0.02);
    ctx.lineTo(bw * 1.22, bladeTop + S * 0.14);
    ctx.lineTo(bw * 0.72, (bladeTop + guardY) * 0.5);
    ctx.lineTo(bw * 1.12, guardY - S * 0.06);
    ctx.lineTo(bw * 0.55, guardY);
    ctx.lineTo(-bw * 0.55, guardY);
    ctx.lineTo(-bw * 1.12, guardY - S * 0.06);
    ctx.lineTo(-bw * 0.72, (bladeTop + guardY) * 0.5);
    ctx.lineTo(-bw * 1.22, bladeTop + S * 0.14);
    ctx.closePath();
  } else if (shape === 'runed_greatsword') {
    ctx.moveTo(0, bladeTop - S * 0.02);
    ctx.lineTo(bw * 1.12, bladeTop + S * 0.10);
    ctx.lineTo(bw * 0.96, guardY - S * 0.10);
    ctx.lineTo(bw * 1.35, guardY - S * 0.05);
    ctx.lineTo(bw * 0.90, guardY);
    ctx.lineTo(-bw * 0.90, guardY);
    ctx.lineTo(-bw * 1.35, guardY - S * 0.05);
    ctx.lineTo(-bw * 0.96, guardY - S * 0.10);
    ctx.lineTo(-bw * 1.12, bladeTop + S * 0.10);
    ctx.closePath();
  } else if (shape === 'brass_ward') {
    ctx.moveTo(0, bladeTop);
    ctx.lineTo(bw * 1.0, bladeTop + S * 0.08);
    ctx.lineTo(bw * 0.75, guardY);
    ctx.lineTo(-bw * 0.75, guardY);
    ctx.lineTo(-bw * 1.0, bladeTop + S * 0.08);
    ctx.closePath();
  } else if (shape === 'assassin_serrated') {
    ctx.moveTo(0, bladeTop);
    ctx.lineTo(bw * 0.92, guardY);
    ctx.lineTo(-bw * 0.7, guardY);
    for (let k = 4; k >= 1; k--) {
      const sy = bladeTop + ((guardY - bladeTop) * k) / 5;
      ctx.lineTo(-bw * 1.35, sy + S * 0.025);
      ctx.lineTo(-bw * 0.45, sy);
    }
    ctx.closePath();
  } else if (shape === 'stiletto' || shape === 'rapier_needle') {
    ctx.moveTo(0, bladeTop - S * 0.03);
    ctx.lineTo(bw * 1.15, bladeTop + S * 0.11);
    ctx.lineTo(bw * 0.65, guardY);
    ctx.lineTo(-bw * 0.65, guardY);
    ctx.lineTo(-bw * 1.15, bladeTop + S * 0.11);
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

  // 2. Center Fuller & Motif Detail (Silhouette-impacting hooks/barbs/chains)
  const motif = recipe.motif || 'none';
  ctx.strokeStyle = motif === 'ember_vein' ? '#fb923c' : motif === 'frost_edge' ? '#e0f2fe' : motif === 'venom_vein' ? '#4ade80' : motif === 'void_eye' ? '#c084fc' : pal.hi;
  ctx.lineWidth = Math.max(1.2, S * 0.018);
  if (motif === 'twin_barbs') {
    ctx.beginPath();
    ctx.moveTo(-bw * 0.7, bladeTop + S * 0.16 * lenScale);
    ctx.lineTo(-bw * 2.1, bladeTop + S * 0.25 * lenScale);
    ctx.moveTo(bw * 0.7, bladeTop + S * 0.16 * lenScale);
    ctx.lineTo(bw * 2.1, bladeTop + S * 0.25 * lenScale);
    ctx.stroke();
  } else if (motif === 'serrated_back' || motif === 'shadow_notch') {
    for (let k = 0; k < 4; k++) {
      const sy = bladeTop + S * (0.11 + k * 0.09) * lenScale;
      ctx.beginPath();
      ctx.moveTo(bw * 0.6, sy);
      ctx.lineTo(bw * 1.65, sy + S * 0.03);
      ctx.stroke();
    }
  } else if (motif === 'chain_tassel') {
    ctx.beginPath();
    ctx.arc(-S * 0.11, pommelY + S * 0.07, S * 0.048, 0, Math.PI * 2);
    ctx.stroke();
  } else if (motif !== 'none') {
    ctx.beginPath();
    ctx.moveTo(0, bladeTop + S * 0.08);
    ctx.lineTo(0, guardY - S * 0.03);
    ctx.stroke();
  }

  // 3. Guard / Crossguard
  ctx.fillStyle = pal.accMid;
  ctx.strokeStyle = pal.accHi;
  ctx.lineWidth = Math.max(1.1, S * 0.02);
  const gw = S * (isDagger ? 0.16 : 0.22) * (0.85 + 0.3 * (wMul - 0.7));
  ctx.beginPath();
  if (recipe.guard === 'horned_bronze' || recipe.guard === 'winged' || recipe.guard === 'twin_fang') {
    ctx.moveTo(-gw * 1.15, guardY - S * 0.085);
    ctx.quadraticCurveTo(0, guardY + S * 0.04, gw * 1.15, guardY - S * 0.085);
    ctx.lineTo(gw * 0.72, guardY + S * 0.055);
    ctx.quadraticCurveTo(0, guardY + S * 0.09, -gw * 0.72, guardY + S * 0.055);
    ctx.closePath();
  } else if (recipe.guard === 'spiked_cross') {
    ctx.moveTo(-gw * 1.2, guardY);
    ctx.lineTo(-gw * 0.3, guardY - S * 0.055);
    ctx.lineTo(gw * 0.3, guardY - S * 0.055);
    ctx.lineTo(gw * 1.2, guardY);
    ctx.lineTo(gw * 0.3, guardY + S * 0.055);
    ctx.lineTo(-gw * 0.3, guardY + S * 0.055);
    ctx.closePath();
  } else if (recipe.guard === 'crescent' || recipe.guard === 'knuckle_hook') {
    ctx.arc(0, guardY, gw * 0.74, Math.PI, 0, false);
    ctx.lineTo(gw * 0.44, guardY + S * 0.05);
    ctx.lineTo(-gw * 0.44, guardY + S * 0.05);
    ctx.closePath();
  } else if (recipe.guard === 'basket') {
    ctx.roundRect(-gw * 0.78, guardY - S * 0.03, gw * 1.56, S * 0.05, S * 0.015);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(gw * 0.38, (guardY + pommelY) * 0.5, S * 0.125, -Math.PI * 0.5, Math.PI * 0.5);
  } else if (recipe.guard === 'gear_collar') {
    ctx.arc(0, guardY + S * 0.01, gw * 0.58, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    for (let t = 0; t < 6; t++) {
      const a = (t * Math.PI) / 3;
      ctx.fillRect(Math.cos(a) * gw * 0.56 - S * 0.02, guardY + S * 0.01 + Math.sin(a) * gw * 0.56 - S * 0.02, S * 0.04, S * 0.04);
    }
    ctx.beginPath();
  } else if (recipe.guard === 'chain_ring') {
    ctx.arc(-gw * 0.5, guardY + S * 0.01, S * 0.05, 0, Math.PI * 2);
    ctx.arc(gw * 0.5, guardY + S * 0.01, S * 0.05, 0, Math.PI * 2);
  } else if (recipe.guard === 'needle_bar') {
    ctx.moveTo(-gw * 1.05, guardY);
    ctx.lineTo(0, guardY - S * 0.024);
    ctx.lineTo(gw * 1.05, guardY);
    ctx.lineTo(0, guardY + S * 0.026);
    ctx.closePath();
  } else {
    ctx.roundRect(-gw, guardY - S * 0.026, gw * 2, S * 0.058, S * 0.015);
  }
  ctx.fill();
  ctx.stroke();

  // 4. Handle / Grip
  const gripTop = guardY + S * 0.03;
  const gripH = Math.max(S * 0.08, pommelY - gripTop);
  ctx.fillStyle = recipe.handle === 'leather_wrap' ? '#451a03' : recipe.handle === 'bone_ribbed' ? '#d6cbb0' : recipe.handle === 'brass_coil' ? '#b45309' : pal.accShadow;
  ctx.fillRect(-S * 0.036, gripTop, S * 0.072, gripH);

  // 5. Pommel
  ctx.fillStyle = pal.accHi;
  ctx.strokeStyle = pal.rim;
  ctx.beginPath();
  if (recipe.pommel === 'prism' || recipe.pommel === 'fang') {
    ctx.moveTo(0, pommelY - S * 0.03);
    ctx.lineTo(S * 0.068, pommelY + S * 0.02);
    ctx.lineTo(0, pommelY + S * 0.095);
    ctx.lineTo(-S * 0.068, pommelY + S * 0.02);
    ctx.closePath();
  } else if (recipe.pommel === 'crescent_tail') {
    ctx.arc(0, pommelY + S * 0.03, S * 0.078, Math.PI * 0.15, Math.PI * 0.85);
    ctx.closePath();
  } else if (recipe.pommel === 'teardrop') {
    ctx.moveTo(0, pommelY - S * 0.01);
    ctx.quadraticCurveTo(S * 0.065, pommelY + S * 0.04, 0, pommelY + S * 0.092);
    ctx.quadraticCurveTo(-S * 0.065, pommelY + S * 0.04, 0, pommelY - S * 0.01);
  } else if (recipe.pommel === 'skull') {
    ctx.arc(0, pommelY + S * 0.022, S * 0.054, 0, Math.PI * 2);
  } else if (recipe.pommel === 'gear_ring' || recipe.pommel === 'ring_loop') {
    ctx.arc(0, pommelY + S * 0.032, S * 0.062, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
  } else {
    ctx.arc(0, pommelY + S * 0.022, S * 0.052, 0, Math.PI * 2);
  }
  ctx.fill();
  ctx.stroke();

  // 6. Negative-space piercing (authentic fuller slots / forked splits)
  if (sp.cutoutStyle === 'center_slot' && shape !== 'rapier_needle' && shape !== 'stiletto') {
    applyCutout(ctx, () => {
      ctx.beginPath();
      ctx.roundRect(-bw * 0.24, bladeTop + S * 0.13 * lenScale, bw * 0.48, (guardY - bladeTop) * 0.45, 1.5);
      ctx.fill();
    });
  } else if (sp.cutoutStyle === 'twin_holes') {
    applyCutout(ctx, () => {
      ctx.beginPath();
      ctx.arc(0, pommelY + S * 0.03, S * 0.025, 0, Math.PI * 2);
      ctx.fill();
    });
  }
  ctx.restore();
}

function drawSpearOrJavelin(ctx, S, recipe, pal, isJavelin) {
  const sp = recipe.silhouetteSpec || {};
  ctx.save();
  ctx.translate(S * (0.5 + (sp.offsetX || 0) * 0.5), S * (0.5 + (sp.offsetY || 0) * 0.5));
  ctx.rotate(sp.tiltRad ?? -Math.PI * 0.25);
  if (sp.mirrorX === -1) ctx.scale(-1, 1);

  const lenMul = sp.lengthScale || 1.0;
  const topY = -S * 0.43 * lenMul;
  const collarY = -S * 0.12 * lenMul;
  const buttY = S * 0.42 * lenMul;
  const shape = recipe.primaryShape || 'crystal_lance';

  // 1. Shaft
  ctx.strokeStyle =
    recipe.handle === 'gilded_pole' || recipe.handle === 'gilded_reed' ? '#eab308' :
    recipe.handle === 'frost_core' || recipe.handle === 'ivory_shaft' ? '#bae6fd' :
    recipe.handle === 'ebony_shaft' || recipe.handle === 'dark_carbon' ? '#334155' :
    '#78350f';
  ctx.lineWidth = Math.max(2, S * (isJavelin ? 0.038 : 0.054));
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, collarY);
  ctx.lineTo(0, buttY);
  ctx.stroke();

  // 2. Head Silhouette
  const hw = S * (isJavelin ? 0.095 : 0.135) * (sp.headScale || 1.0);
  const hg = ctx.createLinearGradient(-hw, topY, hw, collarY);
  hg.addColorStop(0, pal.hi);
  hg.addColorStop(0.55, pal.mid);
  hg.addColorStop(1, pal.shadow);
  ctx.fillStyle = hg;
  ctx.strokeStyle = pal.rim;
  ctx.lineWidth = Math.max(1.1, S * 0.018);

  ctx.beginPath();
  if (shape === 'trident_fork' || shape === 'lightning_fork' || shape === 'double_prong') {
    ctx.moveTo(0, topY);
    ctx.lineTo(hw * 0.3, collarY - S * 0.02);
    ctx.lineTo(hw * 1.1, topY + S * 0.06);
    ctx.lineTo(hw * 0.78, collarY + S * 0.02);
    ctx.lineTo(-hw * 0.78, collarY + S * 0.02);
    ctx.lineTo(-hw * 1.1, topY + S * 0.06);
    ctx.lineTo(-hw * 0.3, collarY - S * 0.02);
    ctx.closePath();
  } else if (shape === 'axe_halberd') {
    ctx.moveTo(0, topY);
    ctx.lineTo(hw * 0.45, topY + S * 0.12);
    ctx.quadraticCurveTo(hw * 1.85, (topY + collarY) * 0.45, hw * 0.45, collarY + S * 0.03);
    ctx.lineTo(-hw * 0.45, collarY + S * 0.03);
    ctx.lineTo(-hw * 1.15, (topY + collarY) * 0.5);
    ctx.lineTo(-hw * 0.38, topY + S * 0.13);
    ctx.closePath();
  } else if (shape === 'crescent_moon_glaive' || shape === 'lunar_crescent') {
    ctx.arc(0, topY + S * 0.14, hw * 1.18, Math.PI * 0.12, Math.PI * 1.88);
    ctx.arc(0, topY + S * 0.18, hw * 0.65, Math.PI * 1.82, Math.PI * 0.18, true);
    ctx.closePath();
  } else if (shape === 'monolith_slab') {
    ctx.moveTo(-hw * 0.7, topY);
    ctx.lineTo(hw * 0.9, topY + S * 0.05);
    ctx.lineTo(hw * 1.1, collarY);
    ctx.lineTo(-hw * 0.9, collarY);
    ctx.closePath();
  } else if (shape === 'solar_pike' || shape === 'leaf_halberd' || shape === 'banner_glaive' || shape === 'winged_partisan') {
    ctx.moveTo(0, topY);
    ctx.lineTo(hw * (shape === 'banner_glaive' ? 1.02 : 0.6), topY + S * 0.14);
    ctx.lineTo(hw * 1.25, collarY - S * 0.05);
    ctx.lineTo(hw * 0.45, collarY + S * 0.02);
    ctx.lineTo(-hw * 0.45, collarY + S * 0.02);
    ctx.lineTo(-hw * (shape === 'leaf_halberd' || shape === 'winged_partisan' ? 1.18 : 0.7), collarY - S * 0.05);
    ctx.lineTo(-hw * 0.5, topY + S * 0.16);
    ctx.closePath();
  } else if (shape === 'serrated_harpoon' || shape === 'doom_harpoon' || shape === 'barbed_broad' || shape === 'anchor_dart') {
    ctx.moveTo(0, topY);
    ctx.lineTo(hw * 1.12, topY + S * 0.13);
    ctx.lineTo(hw * 0.52, topY + S * 0.14);
    ctx.lineTo(hw * 1.05, topY + S * 0.24);
    ctx.lineTo(hw * 0.36, collarY);
    ctx.lineTo(-hw * 0.36, collarY);
    ctx.lineTo(-hw * 1.05, topY + S * 0.24);
    ctx.lineTo(-hw * 0.52, topY + S * 0.14);
    ctx.lineTo(-hw * 1.12, topY + S * 0.13);
    ctx.closePath();
  } else if (shape === 'winged_plume') {
    ctx.moveTo(0, topY);
    ctx.quadraticCurveTo(hw * 1.5, topY + S * 0.1, hw * 1.05, collarY - S * 0.03);
    ctx.lineTo(0, collarY);
    ctx.lineTo(-hw * 1.05, collarY - S * 0.03);
    ctx.quadraticCurveTo(-hw * 1.5, topY + S * 0.1, 0, topY);
    ctx.closePath();
  } else if (shape === 'honey_spined' || shape === 'spiral_corkscrew') {
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI * 2 * i) / 6 - Math.PI * 0.5;
      const rx = Math.cos(a) * hw * 1.05;
      const ry = (topY + collarY) * 0.5 + Math.sin(a) * S * 0.14;
      if (i === 0) ctx.moveTo(rx, ry);
      else ctx.lineTo(rx, ry);
    }
    ctx.closePath();
  } else {
    const narrow = shape === 'venom_needle' ? 0.55 : 1.05;
    ctx.moveTo(0, topY);
    ctx.lineTo(hw * narrow, topY + S * 0.17);
    ctx.lineTo(hw * 0.42 * narrow, collarY);
    ctx.lineTo(-hw * 0.42 * narrow, collarY);
    ctx.lineTo(-hw * narrow, topY + S * 0.17);
    ctx.closePath();
  }
  ctx.fill();
  ctx.stroke();

  // 3. Motif Accents
  const motif = recipe.motif || 'none';
  if (motif === 'tassel_banner' || motif === 'feathered_shaft' || motif === 'chain_tassel') {
    ctx.fillStyle = pal.accHi;
    ctx.beginPath();
    ctx.moveTo(-S * 0.03, collarY + S * 0.04);
    ctx.lineTo(-S * 0.20, collarY + S * 0.18);
    ctx.lineTo(-S * 0.05, collarY + S * 0.26);
    ctx.closePath();
    ctx.fill();
  } else if (motif === 'lightning_arc' || motif === 'charged_tip') {
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = Math.max(1.2, S * 0.018);
    ctx.beginPath();
    ctx.moveTo(-hw * 0.7, topY + S * 0.1);
    ctx.lineTo(hw * 0.6, topY + S * 0.16);
    ctx.lineTo(-hw * 0.5, topY + S * 0.22);
    ctx.stroke();
  }

  // 4. Collar Guard
  ctx.fillStyle = pal.accMid;
  ctx.strokeStyle = pal.accHi;
  if (recipe.guard === 'solar_disk' || recipe.guard === 'brass_rings' || recipe.guard === 'crescent_guard') {
    ctx.beginPath();
    ctx.arc(0, collarY + S * 0.01, S * (recipe.guard === 'solar_disk' ? 0.10 : 0.078), 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (recipe.guard === 'snowflake_collar' || recipe.guard === 'thorn_crown' || recipe.guard === 'thorn_ring') {
    const spikes = recipe.guard === 'snowflake_collar' ? 6 : 8;
    for (let k = 0; k < spikes; k++) {
      const a = (Math.PI * 2 * k) / spikes;
      ctx.beginPath();
      ctx.moveTo(0, collarY);
      ctx.lineTo(Math.cos(a) * S * 0.125, collarY + Math.sin(a) * S * 0.125);
      ctx.stroke();
    }
  } else if (recipe.guard === 'dragon_wing' || recipe.guard === 'collar_fins') {
    ctx.beginPath();
    ctx.moveTo(-S * 0.17, collarY - S * 0.045);
    ctx.lineTo(0, collarY + S * 0.03);
    ctx.lineTo(S * 0.17, collarY - S * 0.045);
    ctx.lineTo(S * 0.08, collarY + S * 0.055);
    ctx.lineTo(-S * 0.08, collarY + S * 0.055);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.fillRect(-S * 0.10, collarY - S * 0.024, S * 0.20, S * 0.05);
  }

  // 5. Tail / Buttcap
  ctx.fillStyle = pal.accHi;
  ctx.beginPath();
  if (recipe.pommel === 'orb_counterweight' || recipe.pommel === 'fletched_tail' || recipe.pommel === 'ring_loop') {
    ctx.arc(0, buttY + S * 0.02, S * 0.054, 0, Math.PI * 2);
  } else {
    ctx.moveTo(0, buttY + S * 0.07);
    ctx.lineTo(S * 0.055, buttY - S * 0.02);
    ctx.lineTo(-S * 0.055, buttY - S * 0.02);
    ctx.closePath();
  }
  ctx.fill();

  if (sp.cutoutStyle === 'center_slot' || sp.cutoutStyle === 'crescent_void') {
    applyCutout(ctx, () => {
      ctx.beginPath();
      ctx.arc(0, (topY + collarY) * 0.52, hw * 0.28, 0, Math.PI * 2);
      ctx.fill();
    });
  }
  ctx.restore();
}

function drawCrossbow(ctx, S, recipe, pal) {
  const sp = recipe.silhouetteSpec || {};
  ctx.save();
  ctx.translate(S * (0.5 + (sp.offsetX || 0) * 0.5), S * (0.52 + (sp.offsetY || 0) * 0.5));
  ctx.rotate((sp.tiltRad ?? -Math.PI * 0.18) * 0.85);
  if (sp.mirrorX === -1) ctx.scale(-1, 1);
  const shape = recipe.primaryShape || 'recurve_horn';
  const span = S * (shape === 'hand_pistol_bow' ? 0.27 : 0.37) * (sp.headScale || 1.0);
  const stockLen = S * (shape === 'hand_pistol_bow' ? 0.44 : 0.66) * (sp.lengthScale || 1.0);

  // Bow Limbs
  ctx.strokeStyle = pal.mid;
  ctx.lineWidth = Math.max(2.5, S * (shape === 'heavy_steel' || shape === 'ring_stirrup_siege' ? 0.088 : 0.068));
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (shape === 'mechanical_rail') {
    ctx.moveTo(-span, -S * 0.02);
    ctx.lineTo(-span * 0.52, -S * 0.25);
    ctx.lineTo(span * 0.52, -S * 0.25);
    ctx.lineTo(span, -S * 0.02);
  } else if (shape === 'thorn_twin' || shape === 'dragon_wing' || shape === 'double_prod_arbalest') {
    ctx.moveTo(-span * 1.05, -S * 0.06);
    ctx.quadraticCurveTo(-span * 0.6, -S * 0.36, 0, -S * 0.22);
    ctx.quadraticCurveTo(span * 0.6, -S * 0.36, span * 1.05, -S * 0.06);
  } else if (shape === 'crescent_batwing') {
    ctx.moveTo(-span * 1.05, S * 0.05);
    ctx.quadraticCurveTo(0, -S * 0.42, span * 1.05, S * 0.05);
  } else {
    ctx.moveTo(-span, -S * 0.01);
    ctx.quadraticCurveTo(0, -S * 0.35, span, -S * 0.01);
  }
  ctx.stroke();
  ctx.strokeStyle = pal.rim;
  ctx.lineWidth = Math.max(1, S * 0.018);
  ctx.stroke();

  if (shape === 'double_prod_arbalest') {
    ctx.beginPath();
    ctx.moveTo(-span * 0.78, -S * 0.14);
    ctx.quadraticCurveTo(0, -S * 0.40, span * 0.78, -S * 0.14);
    ctx.stroke();
  }

  // Bowstring(s)
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = Math.max(1.1, S * 0.016);
  ctx.beginPath();
  ctx.moveTo(-span * 0.96, -S * 0.01);
  ctx.lineTo(0, S * 0.15);
  ctx.lineTo(span * 0.96, -S * 0.01);
  ctx.stroke();

  // Stock & Rail
  ctx.fillStyle = recipe.handle === 'walnut_stock' ? '#78350f' : recipe.handle === 'ivory_carved' ? '#e2e8f0' : pal.accMid;
  ctx.strokeStyle = pal.accHi;
  ctx.lineWidth = Math.max(1.2, S * 0.02);
  ctx.beginPath();
  ctx.roundRect(-S * 0.062, -S * 0.28, S * 0.124, stockLen, S * 0.03);
  ctx.fill();
  ctx.stroke();

  // Guard / Stirrup / Crank / Sight / Drum
  if (recipe.guard === 'gear_crank' || recipe.motif === 'drum_mag') {
    ctx.beginPath();
    ctx.arc(S * 0.10, S * 0.08, S * 0.072, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (recipe.guard === 'scope_sight' || recipe.motif === 'scope_prism') {
    ctx.fillStyle = pal.hi;
    ctx.fillRect(-S * 0.09, -S * 0.16, S * 0.18, S * 0.12);
  } else if (recipe.guard === 'horn_crest' || shape === 'ring_stirrup_siege') {
    ctx.beginPath();
    ctx.arc(0, -S * 0.34, S * 0.085, 0, Math.PI * 2);
    ctx.stroke();
  } else if (recipe.guard === 'bayonet_lug') {
    ctx.beginPath();
    ctx.moveTo(0, -S * 0.44);
    ctx.lineTo(S * 0.09, -S * 0.25);
    ctx.lineTo(-S * 0.09, -S * 0.25);
    ctx.closePath();
    ctx.fill();
  }

  // Loaded Bolt Head
  ctx.fillStyle = recipe.pommel === 'incendiary_bolt' ? '#fb923c' : recipe.pommel === 'void_spike' ? '#c084fc' : recipe.pommel === 'storm_bolt' ? '#facc15' : pal.hi;
  ctx.beginPath();
  ctx.moveTo(0, -S * 0.45);
  ctx.lineTo(S * 0.065, -S * 0.30);
  ctx.lineTo(-S * 0.065, -S * 0.30);
  ctx.closePath();
  ctx.fill();

  if (recipe.pommel === 'anchor_stock') {
    ctx.beginPath();
    ctx.moveTo(-S * 0.14, -S * 0.28 + stockLen + S * 0.05);
    ctx.lineTo(S * 0.14, -S * 0.28 + stockLen + S * 0.05);
    ctx.lineTo(0, -S * 0.28 + stockLen - S * 0.04);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawWandOrStaff(ctx, S, recipe, pal, isStaff) {
  const sp = recipe.silhouetteSpec || {};
  ctx.save();
  ctx.translate(S * (0.5 + (sp.offsetX || 0) * 0.5), S * (0.52 + (sp.offsetY || 0) * 0.5));
  ctx.rotate(sp.tiltRad ?? -Math.PI * 0.22);
  if (sp.mirrorX === -1) ctx.scale(-1, 1);

  const lenMul = sp.lengthScale || 1.0;
  const headY = -S * (isStaff ? 0.25 : 0.18) * lenMul;
  const footY = S * (isStaff ? 0.42 : 0.35) * lenMul;
  const shape = recipe.primaryShape || 'faceted_crystal';

  // Stave / Handle
  ctx.strokeStyle =
    recipe.handle === 'ivory_fluted' || recipe.handle === 'crystal_stave' ? '#cbd5e1' :
    recipe.handle === 'gilded_reed' || recipe.handle === 'brass_conduit' ? '#d97706' :
    pal.accShadow;
  ctx.lineWidth = Math.max(2, S * (isStaff ? 0.064 : 0.052));
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (recipe.handle === 'twisted_branch' || recipe.handle === 'gnarled_oak') {
    ctx.moveTo(0, headY + S * 0.05);
    ctx.bezierCurveTo(-S * 0.09, 0, S * 0.09, S * 0.18, 0, footY);
  } else {
    ctx.moveTo(0, headY + S * 0.05);
    ctx.lineTo(0, footY);
  }
  ctx.stroke();

  // Crown / Focus Head
  ctx.fillStyle = pal.mid;
  ctx.strokeStyle = pal.rim;
  ctx.lineWidth = Math.max(1.2, S * 0.02);
  const hr = S * (isStaff ? 0.18 : 0.15) * (sp.headScale || 1.0);

  if (shape === 'void_claw_prism' || recipe.guard === 'twin_prongs') {
    ctx.beginPath();
    ctx.moveTo(-S * 0.03, headY + S * 0.07);
    ctx.quadraticCurveTo(-hr * 1.25, headY - hr * 0.2, -hr * 0.5, headY - hr * 1.15);
    ctx.lineTo(-hr * 0.2, headY - hr * 0.3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(S * 0.03, headY + S * 0.07);
    ctx.quadraticCurveTo(hr * 1.25, headY - hr * 0.2, hr * 0.5, headY - hr * 1.15);
    ctx.lineTo(hr * 0.2, headY - hr * 0.3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = pal.hi;
    ctx.beginPath();
    ctx.moveTo(0, headY - hr * 0.85);
    ctx.lineTo(hr * 0.42, headY - hr * 0.15);
    ctx.lineTo(0, headY + hr * 0.35);
    ctx.lineTo(-hr * 0.42, headY - hr * 0.15);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (shape === 'scythe_halberd_staff') {
    ctx.beginPath();
    ctx.moveTo(0, headY - hr * 0.6);
    ctx.quadraticCurveTo(hr * 1.8, headY - hr * 0.9, hr * 1.6, headY + hr * 0.5);
    ctx.quadraticCurveTo(hr * 0.9, headY - hr * 0.1, 0, headY + hr * 0.15);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (shape === 'druid_crook' || shape === 'sugar_swirl_cane') {
    ctx.lineWidth = Math.max(2.5, S * 0.06);
    ctx.beginPath();
    ctx.arc(hr * 0.35, headY - hr * 0.2, hr * 0.72, Math.PI, Math.PI * 0.15, false);
    ctx.stroke();
  } else if (shape === 'stag_antler_staff' || shape === 'horned_totem') {
    ctx.lineWidth = Math.max(2, S * 0.032);
    for (const sx of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(0, headY + hr * 0.2);
      ctx.quadraticCurveTo(sx * hr * 1.15, headY - hr * 0.2, sx * hr * 0.85, headY - hr * 1.1);
      ctx.moveTo(sx * hr * 0.68, headY - hr * 0.35);
      ctx.lineTo(sx * hr * 1.35, headY - hr * 0.55);
      ctx.stroke();
    }
  } else if (shape === 'winged_seraph_staff' || shape === 'winged_scepter') {
    for (const sx of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(0, headY);
      ctx.lineTo(sx * hr * 1.5, headY - hr * 0.85);
      ctx.lineTo(sx * hr * 1.1, headY + hr * 0.25);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  } else if (shape === 'crescent_moon' || shape === 'crescent_lantern') {
    ctx.beginPath();
    ctx.arc(0, headY - hr * 0.25, hr, Math.PI * 0.2, Math.PI * 1.8);
    ctx.arc(hr * 0.35, headY - hr * 0.25, hr * 0.72, Math.PI * 1.75, Math.PI * 0.25, true);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (shape === 'chronomancer_astrolabe' || shape === 'astral_armillary' || shape === 'clockwork_pendulum' || shape === 'serpent_caduceus') {
    ctx.beginPath();
    ctx.arc(0, headY - hr * 0.2, hr * 0.95, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, headY - hr * 0.2, hr * 1.2, hr * 0.38, 0.45, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = pal.hi;
    ctx.beginPath();
    ctx.arc(0, headY - hr * 0.2, hr * 0.36, 0, Math.PI * 2);
    ctx.fill();
  } else if (shape === 'solar_sunburst' || shape === 'phoenix_spire') {
    for (let r = 0; r < 8; r++) {
      const a = (Math.PI * 2 * r) / 8;
      ctx.beginPath();
      ctx.moveTo(0, headY - hr * 0.15);
      ctx.lineTo(Math.cos(a) * hr * 1.25, headY - hr * 0.15 + Math.sin(a) * hr * 1.25);
      ctx.stroke();
    }
    ctx.fillStyle = pal.hi;
    ctx.beginPath();
    ctx.arc(0, headY - hr * 0.15, hr * 0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (shape === 'skull_effigy') {
    ctx.beginPath();
    ctx.arc(0, headY - hr * 0.25, hr * 0.78, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    applyCutout(ctx, () => {
      ctx.fillRect(-hr * 0.38, headY - hr * 0.36, hr * 0.25, hr * 0.24);
      ctx.fillRect(hr * 0.13, headY - hr * 0.36, hr * 0.25, hr * 0.24);
    });
  } else if (shape === 'honey_comb_drop') {
    ctx.beginPath();
    for (let k = 0; k < 6; k++) {
      const a = (Math.PI * 2 * k) / 6;
      const hx = Math.cos(a) * hr * 0.88;
      const hy = headY - hr * 0.18 + Math.sin(a) * hr * 0.88;
      if (k === 0) ctx.moveTo(hx, hy);
      else ctx.lineTo(hx, hy);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (shape === 'void_monolith') {
    ctx.beginPath();
    ctx.moveTo(0, headY - hr * 1.35);
    ctx.lineTo(hr * 0.5, headY - hr * 0.6);
    ctx.lineTo(hr * 0.5, headY + hr * 0.45);
    ctx.lineTo(-hr * 0.5, headY + hr * 0.45);
    ctx.lineTo(-hr * 0.5, headY - hr * 0.6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (shape === 'ledger_candelabra') {
    ctx.beginPath();
    ctx.roundRect(-hr * 0.95, headY - hr * 0.1, hr * 1.9, hr * 0.28, 2);
    ctx.fill();
    ctx.stroke();
    for (const cxOff of [-hr * 0.72, 0, hr * 0.72]) {
      ctx.fillStyle = pal.hi;
      ctx.fillRect(cxOff - hr * 0.13, headY - hr * 0.92, hr * 0.26, hr * 0.82);
    }
  } else {
    ctx.beginPath();
    ctx.moveTo(0, headY - hr * 1.3);
    ctx.lineTo(hr * 0.78, headY - hr * 0.2);
    ctx.lineTo(hr * 0.48, headY + hr * 0.45);
    ctx.lineTo(-hr * 0.48, headY + hr * 0.45);
    ctx.lineTo(-hr * 0.78, headY - hr * 0.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Motif Detail
  if (recipe.motif === 'floating_ring' || recipe.motif === 'orbital_rings') {
    ctx.strokeStyle = pal.accHi;
    ctx.lineWidth = Math.max(1.1, S * 0.016);
    ctx.beginPath();
    ctx.ellipse(0, headY - hr * 0.15, hr * 1.28, hr * 0.36, -0.35, 0, Math.PI * 2);
    ctx.stroke();
  } else if (recipe.motif === 'dual_pendulum' || recipe.motif === 'chain_charm') {
    ctx.strokeStyle = pal.accHi;
    ctx.beginPath();
    ctx.moveTo(-hr * 0.65, headY + hr * 0.4);
    ctx.lineTo(-hr * 0.65, headY + hr * 1.25);
    ctx.moveTo(hr * 0.65, headY + hr * 0.4);
    ctx.lineTo(hr * 0.65, headY + hr * 1.25);
    ctx.stroke();
  } else if (recipe.motif === 'tassel_banner') {
    ctx.fillStyle = pal.accHi;
    ctx.beginPath();
    ctx.moveTo(0, headY + hr * 0.4);
    ctx.lineTo(-S * 0.18, headY + hr * 1.35);
    ctx.lineTo(-S * 0.03, headY + hr * 1.45);
    ctx.closePath();
    ctx.fill();
  }

  // Foot Pommel
  ctx.fillStyle = pal.accHi;
  ctx.beginPath();
  if (recipe.pommel === 'crescent') {
    ctx.arc(0, footY + S * 0.02, S * 0.06, 0, Math.PI);
  } else if (recipe.pommel === 'twin_prong') {
    ctx.moveTo(-S * 0.06, footY + S * 0.07);
    ctx.lineTo(0, footY);
    ctx.lineTo(S * 0.06, footY + S * 0.07);
  } else {
    ctx.arc(0, footY + S * 0.02, S * 0.05, 0, Math.PI * 2);
  }
  ctx.fill();
  ctx.restore();
}

function drawShield(ctx, S, recipe, pal) {
  const sp = recipe.silhouetteSpec || {};
  ctx.save();
  ctx.translate(S * (0.5 + (sp.offsetX || 0)), S * (0.5 + (sp.offsetY || 0)));
  ctx.rotate(sp.tiltRad || 0);
  if (sp.mirrorX === -1) ctx.scale(-1, 1);

  const w = S * 0.30 * (sp.widthScale ? (0.68 + sp.widthScale * 0.34) : 1.0);
  const h = S * 0.35 * (sp.lengthScale ? (0.72 + sp.lengthScale * 0.32) : 1.0);
  const shape = recipe.primaryShape || 'heater';

  const sg = ctx.createLinearGradient(-w, -h, w, h);
  sg.addColorStop(0, pal.hi);
  sg.addColorStop(0.5, pal.mid);
  sg.addColorStop(1, pal.shadow);
  ctx.fillStyle = sg;
  ctx.strokeStyle = pal.accHi;
  ctx.lineWidth = Math.max(1.6, S * 0.032);

  ctx.beginPath();
  if (shape === 'round_targe' || shape === 'spiked_buckler') {
    ctx.arc(0, 0, w, 0, Math.PI * 2);
  } else if (shape === 'notched_jousting_targe') {
    ctx.moveTo(-w * 0.9, -h * 0.9);
    ctx.lineTo(w * 0.9, -h * 0.9);
    ctx.lineTo(w * 0.9, -h * 0.35);
    ctx.lineTo(w * 0.42, -h * 0.15);
    ctx.lineTo(w * 0.9, h * 0.12);
    ctx.lineTo(w * 0.65, h * 0.95);
    ctx.lineTo(-w * 0.85, h * 0.95);
    ctx.closePath();
  } else if (shape === 'crescent_moon_shield') {
    ctx.arc(0, 0, Math.max(w, h) * 0.95, Math.PI * 0.25, Math.PI * 1.75);
    ctx.arc(w * 0.45, 0, Math.max(w, h) * 0.72, Math.PI * 1.7, Math.PI * 0.3, true);
    ctx.closePath();
  } else if (shape === 'coffin_bastion') {
    ctx.moveTo(-w * 0.55, -h);
    ctx.lineTo(w * 0.55, -h);
    ctx.lineTo(w, -h * 0.28);
    ctx.lineTo(w * 0.58, h);
    ctx.lineTo(-w * 0.58, h);
    ctx.lineTo(-w, -h * 0.28);
    ctx.closePath();
  } else if (shape === 'butterfly_aegis') {
    ctx.moveTo(0, -h * 0.45);
    ctx.bezierCurveTo(w * 1.25, -h * 1.15, w * 1.35, -h * 0.05, w * 0.45, h * 0.15);
    ctx.bezierCurveTo(w * 1.05, h * 0.65, w * 0.45, h * 1.1, 0, h * 0.62);
    ctx.bezierCurveTo(-w * 0.45, h * 1.1, -w * 1.05, h * 0.65, -w * 0.45, h * 0.15);
    ctx.bezierCurveTo(-w * 1.35, -h * 0.05, -w * 1.25, -h * 1.15, 0, -h * 0.45);
    ctx.closePath();
  } else if (shape === 'horned_bulwark') {
    ctx.moveTo(-w * 1.22, -h * 1.08);
    ctx.quadraticCurveTo(-w * 0.4, -h * 0.65, 0, -h * 0.75);
    ctx.quadraticCurveTo(w * 0.4, -h * 0.65, w * 1.22, -h * 1.08);
    ctx.lineTo(w * 0.88, h * 0.32);
    ctx.lineTo(0, h);
    ctx.lineTo(-w * 0.88, h * 0.32);
    ctx.closePath();
  } else if (shape === 'hex_carapace') {
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI * 2 * i) / 6 - Math.PI * 0.5;
      const px = Math.cos(a) * w;
      const py = Math.sin(a) * h;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  } else if (shape === 'pavise_tower' || shape === 'portcullis_gate') {
    ctx.roundRect(-w * 0.86, -h, w * 1.72, h * 1.98, S * 0.05);
  } else if (shape === 'kite') {
    ctx.moveTo(-w * 0.96, -h * 0.72);
    ctx.quadraticCurveTo(0, -h * 1.14, w * 0.96, -h * 0.72);
    ctx.lineTo(0, h * 1.08);
    ctx.closePath();
  } else if (shape === 'peel_oval') {
    ctx.ellipse(0, 0, w * 0.78, h * 1.02, 0.18, 0, Math.PI * 2);
  } else {
    ctx.moveTo(-w, -h * 0.85);
    ctx.quadraticCurveTo(0, -h * 1.05, w, -h * 0.85);
    ctx.quadraticCurveTo(w * 0.95, h * 0.4, 0, h);
    ctx.quadraticCurveTo(-w * 0.95, h * 0.4, -w, -h * 0.85);
    ctx.closePath();
  }
  ctx.fill();
  ctx.stroke();

  // Rim / Guard Trim Projections (altering outer contour!)
  if (shape === 'spiked_buckler' || recipe.guard === 'thorns' || recipe.guard === 'gear_teeth' || recipe.guard === 'frost_shards') {
    ctx.strokeStyle = pal.rim;
    ctx.lineWidth = Math.max(1.8, S * 0.028);
    const pts = recipe.guard === 'frost_shards' ? 6 : 8;
    for (let i = 0; i < pts; i++) {
      const a = (Math.PI * 2 * i) / pts;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * w * 0.85, Math.sin(a) * h * 0.82);
      ctx.lineTo(Math.cos(a) * w * 1.32, Math.sin(a) * h * 1.24);
      ctx.stroke();
    }
  } else if (recipe.guard === 'dragon_wings' || recipe.guard === 'bone_rim') {
    ctx.fillStyle = pal.accMid;
    for (const sx of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(sx * w * 0.75, -h * 0.25);
      ctx.lineTo(sx * w * 1.38, -h * 0.65);
      ctx.lineTo(sx * w * 0.82, h * 0.25);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Portcullis / Slotted / Cutout windows (creates dramatic silhouette negative space!)
  if (shape === 'portcullis_gate' || sp.cutoutStyle === 'twin_holes') {
    applyCutout(ctx, () => {
      for (const gx of [-w * 0.42, 0, w * 0.42]) {
        ctx.fillRect(gx - S * 0.032, -h * 0.55, S * 0.064, h * 1.1);
      }
    });
  } else if (sp.cutoutStyle === 'center_slot' || recipe.motif === 'slotted_window') {
    applyCutout(ctx, () => {
      ctx.beginPath();
      ctx.arc(0, 0, Math.min(w, h) * 0.34, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (sp.cutoutStyle === 'crescent_void') {
    applyCutout(ctx, () => {
      ctx.beginPath();
      ctx.moveTo(-w * 0.4, -h * 0.2);
      ctx.lineTo(w * 0.4, -h * 0.2);
      ctx.lineTo(0, h * 0.45);
      ctx.closePath();
      ctx.fill();
    });
  } else if (sp.cutoutStyle === 'notched_rim') {
    applyCutout(ctx, () => {
      ctx.beginPath();
      ctx.arc(-w * 0.92, 0, S * 0.09, 0, Math.PI * 2);
      ctx.arc(w * 0.92, 0, S * 0.09, 0, Math.PI * 2);
      ctx.fill();
    });
  }
  ctx.restore();
}

function drawCharm(ctx, S, recipe, pal) {
  const sp = recipe.silhouetteSpec || {};
  ctx.save();
  ctx.translate(S * (0.5 + (sp.offsetX || 0)), S * (0.52 + (sp.offsetY || 0)));
  ctx.rotate(sp.tiltRad || 0);
  if (sp.mirrorX === -1) ctx.scale(-1, 1);

  const r = S * 0.27 * (sp.headScale ? (0.82 + sp.headScale * 0.22) : 1.0);
  const shape = recipe.primaryShape || 'faceted_gem';

  // Handle / Chain bail
  ctx.strokeStyle = recipe.handle === 'silk_cord' ? '#f43f5e' : pal.accHi;
  ctx.lineWidth = Math.max(1.6, S * 0.026);
  ctx.beginPath();
  if (recipe.handle === 'silk_cord') {
    ctx.moveTo(-r * 0.55, -r * 0.85);
    ctx.quadraticCurveTo(0, -r * 1.48, r * 0.55, -r * 0.85);
  } else if (recipe.handle === 'ribbon_clasp') {
    ctx.arc(-r * 0.35, -r * 1.05, S * 0.06, 0, Math.PI * 2);
    ctx.moveTo(r * 0.35 + S * 0.06, -r * 1.05);
    ctx.arc(r * 0.35, -r * 1.05, S * 0.06, 0, Math.PI * 2);
  } else {
    ctx.arc(0, -r * 1.12, S * 0.072, 0, Math.PI * 2);
  }
  ctx.stroke();

  const cg = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r * 1.15);
  cg.addColorStop(0, pal.hi);
  cg.addColorStop(0.55, pal.mid);
  cg.addColorStop(1, pal.shadow);
  ctx.fillStyle = cg;
  ctx.strokeStyle = pal.rim;
  ctx.lineWidth = Math.max(1.5, S * 0.025);

  if (shape === 'hourglass') {
    ctx.beginPath();
    ctx.moveTo(-r * 0.82, -r * 0.94);
    ctx.lineTo(r * 0.82, -r * 0.94);
    ctx.lineTo(r * 0.16, 0);
    ctx.lineTo(r * 0.82, r * 0.94);
    ctx.lineTo(-r * 0.82, r * 0.94);
    ctx.lineTo(-r * 0.16, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (shape === 'ward_key') {
    ctx.beginPath();
    ctx.arc(0, -r * 0.45, r * 0.48, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillRect(-S * 0.04, -r * 0.05, S * 0.08, r * 1.1);
    ctx.fillRect(0, r * 0.52, r * 0.42, S * 0.07);
    ctx.fillRect(0, r * 0.80, r * 0.32, S * 0.07);
  } else if (shape === 'chalice_goblet' || shape === 'flask_alembic') {
    ctx.beginPath();
    if (shape === 'flask_alembic') {
      ctx.rect(-r * 0.24, -r * 0.95, r * 0.48, r * 0.52);
      ctx.arc(0, r * 0.25, r * 0.74, 0, Math.PI * 2);
    } else {
      ctx.moveTo(-r * 0.78, -r * 0.82);
      ctx.lineTo(r * 0.78, -r * 0.82);
      ctx.quadraticCurveTo(r * 0.65, r * 0.15, 0, r * 0.25);
      ctx.quadraticCurveTo(-r * 0.65, r * 0.15, -r * 0.78, -r * 0.82);
      ctx.closePath();
    }
    ctx.fill();
    ctx.stroke();
    if (shape === 'chalice_goblet') {
      ctx.fillRect(-S * 0.04, r * 0.22, S * 0.08, r * 0.56);
      ctx.fillRect(-r * 0.52, r * 0.76, r * 1.04, S * 0.075);
    }
  } else if (shape === 'crescent_pendant') {
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.02, Math.PI * 0.22, Math.PI * 1.78);
    ctx.arc(r * 0.38, 0, r * 0.74, Math.PI * 1.72, Math.PI * 0.28, true);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (shape === 'skull_totem') {
    ctx.beginPath();
    ctx.arc(0, -r * 0.15, r * 0.78, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-r * 0.42, r * 0.35, r * 0.84, r * 0.45);
    applyCutout(ctx, () => {
      ctx.beginPath();
      ctx.arc(-r * 0.28, -r * 0.12, r * 0.18, 0, Math.PI * 2);
      ctx.arc(r * 0.28, -r * 0.12, r * 0.18, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (shape === 'winged_scarab' || shape === 'butterfly_brooch') {
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.4, r * 0.85, 0, 0, Math.PI * 2);
    ctx.fill();
    for (const sx of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(sx * r * 0.25, -r * 0.3);
      ctx.lineTo(sx * r * 1.32, -r * 0.75);
      ctx.lineTo(sx * r * 1.12, r * 0.42);
      ctx.lineTo(sx * r * 0.25, r * 0.35);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  } else if (shape === 'lantern_cage' || shape === 'bell_chime') {
    ctx.beginPath();
    ctx.moveTo(-r * 0.42, -r * 0.85);
    ctx.lineTo(r * 0.42, -r * 0.85);
    ctx.lineTo(r * 0.85, r * 0.65);
    ctx.lineTo(-r * 0.85, r * 0.65);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, r * 0.76, r * 0.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (shape === 'dual_scales') {
    ctx.fillRect(-r * 0.06, -r * 0.85, r * 0.12, r * 1.7);
    ctx.fillRect(-r * 0.95, -r * 0.75, r * 1.9, r * 0.14);
    for (const sx of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(sx * r * 0.85, r * 0.25, r * 0.36, 0, Math.PI);
      ctx.closePath();
      ctx.fill();
    }
  } else if (shape === 'eye_oculus') {
    ctx.beginPath();
    ctx.moveTo(-r * 1.18, 0);
    ctx.quadraticCurveTo(0, -r * 1.02, r * 1.18, 0);
    ctx.quadraticCurveTo(0, r * 1.02, -r * 1.18, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (shape === 'claw_talisman') {
    for (let k = -1; k <= 1; k++) {
      ctx.beginPath();
      ctx.moveTo(k * r * 0.42 - r * 0.16, -r * 0.75);
      ctx.quadraticCurveTo(k * r * 0.58 + r * 0.2, 0, k * r * 0.32, r * 0.95);
      ctx.lineTo(k * r * 0.42 + r * 0.18, -r * 0.75);
      ctx.closePath();
      ctx.fill();
    }
  } else if (shape === 'anchor_charm') {
    ctx.fillRect(-r * 0.1, -r * 0.85, r * 0.2, r * 1.6);
    ctx.fillRect(-r * 0.55, -r * 0.58, r * 1.1, r * 0.16);
    ctx.lineWidth = Math.max(2.2, S * 0.045);
    ctx.beginPath();
    ctx.arc(0, r * 0.18, r * 0.78, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  } else if (shape === 'compass_astrolabe' || shape === 'coin_medallion') {
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.96, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (shape === 'crown_charm') {
    ctx.beginPath();
    ctx.moveTo(-r * 0.95, r * 0.6);
    ctx.lineTo(-r * 1.02, -r * 0.6);
    ctx.lineTo(-r * 0.38, -r * 0.05);
    ctx.lineTo(0, -r * 0.92);
    ctx.lineTo(r * 0.38, -r * 0.05);
    ctx.lineTo(r * 1.02, -r * 0.6);
    ctx.lineTo(r * 0.95, r * 0.6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (shape === 'scroll_tome') {
    ctx.beginPath();
    ctx.roundRect(-r * 0.85, -r * 0.75, r * 1.7, r * 1.5, 3);
    ctx.fill();
    ctx.stroke();
  } else if (shape === 'pearl_shell') {
    ctx.beginPath();
    ctx.arc(0, r * 0.15, r * 0.92, Math.PI, 0);
    ctx.quadraticCurveTo(0, r * 0.88, -r * 0.92, r * 0.15);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.lineTo(r * 0.82, -r * 0.25);
    ctx.lineTo(r * 0.56, r * 0.82);
    ctx.lineTo(-r * 0.56, r * 0.82);
    ctx.lineTo(-r * 0.82, -r * 0.25);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // External silhouette-extending motifs & guards
  if (recipe.guard === 'clockwork_ring' || recipe.guard === 'crystal_cage' || recipe.guard === 'honeycomb_bezel') {
    ctx.strokeStyle = pal.accHi;
    ctx.lineWidth = Math.max(1.2, S * 0.02);
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.15, 0, Math.PI * 2);
    ctx.stroke();
  } else if (recipe.guard === 'bone_talon') {
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = Math.max(1.5, S * 0.024);
    ctx.beginPath();
    ctx.moveTo(-r * 1.25, -r * 0.25); ctx.lineTo(-r * 0.75, r * 0.85);
    ctx.moveTo(r * 1.25, -r * 0.25); ctx.lineTo(r * 0.75, r * 0.85);
    ctx.stroke();
  }

  if (recipe.pommel === 'twin_wings' || recipe.motif === 'pendant_tassel' || recipe.motif === 'hanging_chain') {
    ctx.strokeStyle = pal.hi;
    ctx.lineWidth = Math.max(1.4, S * 0.022);
    ctx.beginPath();
    if (recipe.motif === 'pendant_tassel' || recipe.motif === 'hanging_chain') {
      ctx.moveTo(-r * 0.3, r * 0.75); ctx.lineTo(-r * 0.45, r * 1.28);
      ctx.moveTo(0, r * 0.75); ctx.lineTo(0, r * 1.35);
      ctx.moveTo(r * 0.3, r * 0.75); ctx.lineTo(r * 0.45, r * 1.28);
    } else {
      ctx.moveTo(-r * 0.8, -r * 0.15); ctx.lineTo(-r * 1.38, -r * 0.65);
      ctx.moveTo(r * 0.8, -r * 0.15); ctx.lineTo(r * 1.38, -r * 0.65);
    }
    ctx.stroke();
  }

  // Negative-space charm cutouts so medallions/astrolabes/shells have distinct open geometry
  if (sp.cutoutStyle === 'center_slot') {
    applyCutout(ctx, () => {
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.38, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (sp.cutoutStyle === 'twin_holes') {
    applyCutout(ctx, () => {
      ctx.beginPath();
      ctx.arc(-r * 0.32, 0, r * 0.20, 0, Math.PI * 2);
      ctx.arc(r * 0.32, 0, r * 0.20, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (sp.cutoutStyle === 'crescent_void') {
    applyCutout(ctx, () => {
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.48);
      ctx.lineTo(r * 0.38, 0);
      ctx.lineTo(0, r * 0.48);
      ctx.lineTo(-r * 0.38, 0);
      ctx.closePath();
      ctx.fill();
    });
  }
  ctx.restore();
}

function drawMechanicalStoneSetting(ctx, cx, cy, r, setting, gemHex, metalHex, hiHex) {
  ctx.save();
  // Gem body with table facet highlight
  ctx.fillStyle = gemHex || '#38bdf8';
  ctx.beginPath();
  if (setting === 'kundan') {
    // Scalloped gold-foil kundan collar + meenakari enamel petals
    ctx.fillStyle = '#b91c1c';
    for (let p = 0; p < 6; p++) {
      const a = (Math.PI * 2 * p) / 6;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * r * 1.18, cy + Math.sin(a) * r * 1.18, r * 0.42, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = metalHex || '#eab308';
    ctx.beginPath();
    ctx.arc(cx, cy, r * 1.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = gemHex || '#c084fc';
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.78, 0, Math.PI * 2);
    ctx.fill();
  } else if (setting === 'channel') {
    ctx.fillStyle = metalHex || '#eab308';
    ctx.fillRect(cx - r * 1.25, cy - r * 0.72, r * 2.5, r * 1.44);
    ctx.fillStyle = gemHex || '#fbbf24';
    for (let k = -1; k <= 1; k++) {
      ctx.fillRect(cx + k * r * 0.72 - r * 0.28, cy - r * 0.44, r * 0.56, r * 0.88);
    }
  } else if (setting === 'bezel') {
    ctx.fillStyle = metalHex || '#cbd5e1';
    ctx.beginPath();
    ctx.arc(cx, cy, r * 1.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = gemHex || '#bae6fd';
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.82, 0, Math.PI * 2);
    ctx.fill();
  } else if (setting === 'flush') {
    ctx.strokeStyle = metalHex || '#d4af37';
    ctx.lineWidth = Math.max(1, r * 0.28);
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.92, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    // 4-prong architectural basket setting
    ctx.beginPath();
    ctx.moveTo(cx, cy - r);
    ctx.lineTo(cx + r * 0.86, cy);
    ctx.lineTo(cx, cy + r);
    ctx.lineTo(cx - r * 0.86, cy);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = metalHex || '#e2e8f0';
    for (const [px, py] of [[-0.78, -0.78], [0.78, -0.78], [0.78, 0.78], [-0.78, 0.78]]) {
      ctx.beginPath();
      ctx.arc(cx + px * r, cy + py * r, Math.max(1.2, r * 0.26), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Faceted table reflection
  ctx.fillStyle = hiHex || '#ffffff';
  ctx.beginPath();
  ctx.arc(cx - r * 0.26, cy - r * 0.26, Math.max(0.9, r * 0.24), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCraftsmanshipOverlay(ctx, S, recipe, pal) {
  if (!recipe.craftTradition && !recipe.stoneSetting) return;
  const sp = recipe.silhouetteSpec || {};
  const setting = recipe.stoneSetting || 'bezel';
  const surf = recipe.surfaceTreatment || '';
  const gemHex = recipe.gemColor || pal.auraGlow || '#38bdf8';

  ctx.save();
  ctx.translate(S * (0.5 + (sp.offsetX || 0) * 0.5), S * (0.5 + (sp.offsetY || 0) * 0.5));
  ctx.rotate(sp.tiltRad || 0);
  if (sp.mirrorX === -1) ctx.scale(-1, 1);

  // 1. Cultural surface & structural craft pass
  if (surf === 'granulation') {
    // Etruscan micro-granulation gold bead rim
    ctx.fillStyle = pal.hi;
    const rad = S * 0.25;
    for (let i = 0; i < 12; i++) {
      const a = (Math.PI * 2 * i) / 12;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * rad, Math.sin(a) * rad, Math.max(1.1, S * 0.017), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (surf === 'chain_drape') {
    // Punk hardware hanging chain loop + baroque pearl rivets
    ctx.strokeStyle = pal.hi;
    ctx.lineWidth = Math.max(1.3, S * 0.022);
    ctx.beginPath();
    ctx.moveTo(-S * 0.26, S * 0.14);
    ctx.quadraticCurveTo(0, S * 0.42, S * 0.26, S * 0.14);
    ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    for (const [rx, ry] of [[-0.22, -0.26], [0.22, -0.26], [0, 0.28]]) {
      ctx.beginPath();
      ctx.arc(S * rx, S * ry, Math.max(1.4, S * 0.026), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (surf === 'hamon_wave') {
    // Japanese blade hamon temper wave, habaki gold collar & Gotō nanako stippling
    ctx.fillStyle = pal.accHi;
    ctx.fillRect(-S * 0.055, S * 0.11, S * 0.11, S * 0.042);
    for (let dx = -2; dx <= 2; dx++) {
      ctx.beginPath();
      ctx.arc(dx * S * 0.019, S * 0.131, Math.max(0.7, S * 0.009), 0, Math.PI * 2);
      ctx.fillStyle = '#0f0e17';
      ctx.fill();
    }
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = Math.max(1, S * 0.014);
    ctx.beginPath();
    ctx.moveTo(S * 0.015, -S * 0.34);
    for (let y = -S * 0.30; y <= S * 0.09; y += S * 0.065) {
      ctx.quadraticCurveTo(S * 0.045, y - S * 0.03, S * 0.01, y);
    }
    ctx.stroke();
  } else if (surf === 'haute_horlogerie') {
    // Swiss/Saxon Haute Horlogerie: guilloché chapter ring, balance cock bridge, blued steel hands & ruby pivot
    const cyDial = recipe.type === 'Charm' || recipe.type === 'Shield' ? 0 : -S * 0.12;
    const dr = S * 0.125;
    ctx.strokeStyle = pal.accHi;
    ctx.lineWidth = Math.max(1, S * 0.014);
    ctx.beginPath();
    ctx.arc(0, cyDial, dr, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 12; i++) {
      const a = (Math.PI * 2 * i) / 12;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * dr * 0.78, cyDial + Math.sin(a) * dr * 0.78);
      ctx.lineTo(Math.cos(a) * dr * 0.98, cyDial + Math.sin(a) * dr * 0.98);
      ctx.stroke();
    }
    // Exposed tourbillon bridge & flame-blued Breguet hands
    ctx.strokeStyle = '#1d4ed8';
    ctx.lineWidth = Math.max(1.1, S * 0.016);
    ctx.beginPath();
    ctx.moveTo(0, cyDial);
    ctx.lineTo(dr * 0.62, cyDial - dr * 0.42);
    ctx.moveTo(0, cyDial);
    ctx.lineTo(-dr * 0.36, cyDial - dr * 0.56);
    ctx.stroke();
    // Synthetic ruby jewel bearing
    ctx.fillStyle = '#e11d48';
    ctx.beginPath();
    ctx.arc(0, cyDial, Math.max(1.3, S * 0.02), 0, Math.PI * 2);
    ctx.fill();
  } else if (surf === 'cast_relief') {
    // Akan stepped cast-gold ribs & embossed medallion
    ctx.strokeStyle = pal.hi;
    ctx.lineWidth = Math.max(1.2, S * 0.02);
    for (let k = -1; k <= 1; k++) {
      ctx.beginPath();
      ctx.moveTo(-S * 0.09, k * S * 0.075);
      ctx.lineTo(S * 0.09, k * S * 0.075);
      ctx.stroke();
    }
  } else if (surf === 'spotted_inlay') {
    // Sculptural zoomorphic pavé spots
    ctx.fillStyle = '#0f172a';
    for (const [sx, sy] of [[-0.02, -0.18], [0.025, -0.08], [-0.015, 0.01]]) {
      ctx.beginPath();
      ctx.arc(S * sx, S * sy, Math.max(1.2, S * 0.02), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (surf === 'meenakari_enamel') {
    ctx.fillStyle = '#dc2626';
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI * 2 * i) / 6;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * S * 0.11, Math.sin(a) * S * 0.11, Math.max(1.1, S * 0.018), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (surf === 'faceted_refraction') {
    ctx.strokeStyle = 'rgba(224,242,254,0.8)';
    ctx.lineWidth = Math.max(1, S * 0.014);
    ctx.beginPath();
    ctx.moveTo(-S * 0.06, -S * 0.22);
    ctx.lineTo(S * 0.06, -S * 0.10);
    ctx.lineTo(-S * 0.04, S * 0.04);
    ctx.stroke();
  } else if (surf === 'machined_chamfer') {
    ctx.strokeStyle = pal.hi;
    ctx.lineWidth = Math.max(1.1, S * 0.018);
    ctx.beginPath();
    ctx.moveTo(-S * 0.10, -S * 0.08);
    ctx.lineTo(S * 0.10, -S * 0.08);
    ctx.moveTo(-S * 0.08, S * 0.08);
    ctx.lineTo(S * 0.08, S * 0.08);
    ctx.stroke();
  }

  // 1b. Material-driven physical construction details
  if (pal.texture === 'cnc_tiles') {
    ctx.strokeStyle = pal.rim;
    ctx.lineWidth = Math.max(1, S * 0.015);
    ctx.strokeRect(-S * 0.09, -S * 0.14, S * 0.18, S * 0.11);
    ctx.fillStyle = pal.hi;
    for (const [hx, hy] of [[-0.07, -0.12], [0.07, -0.12], [-0.07, -0.05], [0.07, -0.05]]) {
      ctx.fillRect(S * hx - 0.8, S * hy - 0.8, 1.6, 1.6);
    }
  } else if (pal.texture === 'planished') {
    ctx.strokeStyle = pal.trim;
    ctx.lineWidth = Math.max(1, S * 0.015);
    ctx.beginPath();
    ctx.moveTo(-S * 0.07, -S * 0.10);
    ctx.lineTo(S * 0.07, -S * 0.10);
    ctx.moveTo(-S * 0.05, S * 0.05);
    ctx.lineTo(S * 0.05, S * 0.05);
    ctx.stroke();
  } else if (pal.texture === 'jade') {
    ctx.strokeStyle = pal.trim;
    ctx.lineWidth = Math.max(1, S * 0.016);
    ctx.beginPath();
    ctx.arc(0, 0, S * 0.095, 0, Math.PI * 2);
    ctx.stroke();
  }

  // 1c. Wuxia / Xianxia / Xuanhuan / Light-Novel structural grammar cues (Aura-OFF readable)
  const libId = String(recipe.craftLibraryId || '');
  if (libId.startsWith('xianxia_')) {
    ctx.strokeStyle = pal.hi;
    ctx.lineWidth = Math.max(1, S * 0.014);
    ctx.beginPath();
    ctx.moveTo(0, -S * 0.28);
    ctx.lineTo(0, S * 0.08);
    ctx.stroke();
  } else if (libId.startsWith('xuanhuan_')) {
    ctx.strokeStyle = pal.accHi;
    ctx.lineWidth = Math.max(1.1, S * 0.018);
    ctx.beginPath();
    ctx.moveTo(-S * 0.12, -S * 0.06);
    ctx.lineTo(-S * 0.07, -S * 0.06);
    ctx.moveTo(S * 0.07, -S * 0.06);
    ctx.lineTo(S * 0.12, -S * 0.06);
    ctx.stroke();
  }

  // 2. Mechanical stone mounting focal point (anchored to weapon guard/collar/boss)
  const type = recipe.type || 'Sword';
  const mountY = type === 'Sword' || type === 'Dagger'
    ? S * 0.16 * (type === 'Dagger' ? 0.74 : 1.0)
    : type === 'Spear' || type === 'Javelin'
      ? -S * 0.12
      : type === 'Staff' || type === 'Wand'
        ? -S * (type === 'Staff' ? 0.25 : 0.18)
        : type === 'Crossbow'
          ? -S * 0.14
          : 0;
  const gemR = S * (type === 'Charm' || type === 'Shield' ? 0.078 : 0.056);
  drawMechanicalStoneSetting(ctx, 0, mountY, gemR, setting, gemHex, pal.accHi, pal.hi);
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

  // Layer 3: Mechanical stone settings, metallurgy patina, granulation & cultural fittings
  if (options.craftDetails !== false && (recipe.isCalibration8 || recipe.isCalibrated || item?.rarity === 'Mythic' || item?.rarity === 'Set' || item?.rarity === 'Unique')) {
    drawCraftsmanshipOverlay(ctx, S, recipe, pal);
  }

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

  invalidate(itemId = null) {
    if (!itemId) {
      this.clear();
      return;
    }
    const prefix = `${itemId}:`;
    for (const key of this.cache.keys()) {
      if (key.startsWith(prefix)) {
        const oldC = this.cache.get(key);
        if (oldC) { oldC.width = 0; oldC.height = 0; }
        this.cache.delete(key);
      }
    }
    for (const key of this.dataUrlCache.keys()) {
      if (key.startsWith(prefix)) {
        this.dataUrlCache.delete(key);
      }
    }
  }
}

export const sharedItemIconAtlas = new ItemIconAtlas(360);

/**
 * Pure-JS 64x64 Software Binary Silhouette Rasterizer (Aura OFF, Color OFF, Border OFF, Name OFF).
 * Executes the actual Canvas2D calls from drawItemArtworkToCanvas onto a binary pixel buffer
 * so pairwise same-class IoU can be measured deterministically in both Node and Browser.
 */
export function createBinarySilhouetteRasterContext(size = 64) {
  const S = Number(size) || 64;
  const mask = new Uint8Array(S * S);
  const stack = [];
  let mat = [1, 0, 0, 1, 0, 0];
  let globalCompositeOperation = 'source-over';
  let lineWidth = 1;
  let subpaths = [];
  let cur = [];

  const xform = (x, y) => [mat[0] * x + mat[2] * y + mat[4], mat[1] * x + mat[3] * y + mat[5]];
  const mulMat = (m2) => {
    const [a, b, c, d, e, f] = mat;
    const [a2, b2, c2, d2, e2, f2] = m2;
    mat = [
      a * a2 + c * b2,
      b * a2 + d * b2,
      a * c2 + c * d2,
      b * c2 + d * d2,
      a * e2 + c * f2 + e,
      b * e2 + d * f2 + f,
    ];
  };

  const plotVal = (px, py, val) => {
    if (px >= 0 && px < S && py >= 0 && py < S) mask[py * S + px] = val;
  };

  const rasterPolygon = (polyList, val) => {
    if (!polyList.length) return;
    let minY = S, maxY = -1;
    for (const poly of polyList) {
      for (const [, y] of poly) {
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
    const y0 = Math.max(0, Math.floor(minY));
    const y1 = Math.min(S - 1, Math.ceil(maxY));
    for (let y = y0; y <= y1; y++) {
      const sy = y + 0.5;
      const xs = [];
      for (const poly of polyList) {
        for (let i = 0; i < poly.length; i++) {
          const p1 = poly[i];
          const p2 = poly[(i + 1) % poly.length];
          if ((p1[1] <= sy && p2[1] > sy) || (p2[1] <= sy && p1[1] > sy)) {
            const t = (sy - p1[1]) / (p2[1] - p1[1]);
            xs.push(p1[0] + t * (p2[0] - p1[0]));
          }
        }
      }
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2) {
        const xStart = Math.max(0, Math.ceil(xs[k] - 0.5));
        const xEnd = Math.min(S - 1, Math.floor(xs[k + 1] - 0.5));
        for (let x = xStart; x <= xEnd; x++) mask[y * S + x] = val;
      }
    }
  };

  const rasterCapsule = (x1, y1, x2, y2, r, val) => {
    const r2 = r * r;
    const minX = Math.max(0, Math.floor(Math.min(x1, x2) - r));
    const maxX = Math.min(S - 1, Math.ceil(Math.max(x1, x2) + r));
    const minY = Math.max(0, Math.floor(Math.min(y1, y2) - r));
    const maxY = Math.min(S - 1, Math.ceil(Math.max(y1, y2) + r));
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len2 = dx * dx + dy * dy;
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const px = x + 0.5;
        const py = y + 0.5;
        let t = len2 > 1e-6 ? ((px - x1) * dx + (py - y1) * dy) / len2 : 0;
        t = Math.max(0, Math.min(1, t));
        const cx = x1 + t * dx;
        const cy = y1 + t * dy;
        const ddx = px - cx;
        const ddy = py - cy;
        if (ddx * ddx + ddy * ddy <= r2) plotVal(x, y, val);
      }
    }
  };

  const gradStub = () => ({ addColorStop() {} });
  const pushPt = (x, y) => cur.push(xform(x, y));

  return {
    get mask() { return mask; },
    fillStyle: '#fff',
    strokeStyle: '#fff',
    lineCap: 'round',
    font: '',
    textAlign: 'left',
    textBaseline: 'alphabetic',
    set lineWidth(v) { lineWidth = Math.max(0.75, Number(v) || 1); },
    get lineWidth() { return lineWidth; },
    set globalCompositeOperation(v) { globalCompositeOperation = v || 'source-over'; },
    get globalCompositeOperation() { return globalCompositeOperation; },
    save() { stack.push({ mat: [...mat], lineWidth, gco: globalCompositeOperation }); },
    restore() {
      const s = stack.pop();
      if (s) { mat = s.mat; lineWidth = s.lineWidth; globalCompositeOperation = s.gco; }
    },
    clearRect(x, y, w, h) {
      if (x <= 0 && y <= 0 && w >= S && h >= S) mask.fill(0);
    },
    translate(x, y) { mulMat([1, 0, 0, 1, x, y]); },
    rotate(a) { const c = Math.cos(a), s = Math.sin(a); mulMat([c, s, -s, c, 0, 0]); },
    scale(sx, sy) { mulMat([sx, 0, 0, sy, 0, 0]); },
    beginPath() { subpaths = []; cur = []; },
    closePath() {
      if (cur.length) {
        cur.push([cur[0][0], cur[0][1]]);
        subpaths.push(cur);
        cur = [];
      }
    },
    moveTo(x, y) {
      if (cur.length) subpaths.push(cur);
      cur = [xform(x, y)];
    },
    lineTo(x, y) { pushPt(x, y); },
    quadraticCurveTo(cpx, cpy, x, y) {
      if (!cur.length) cur.push(xform(cpx, cpy));
      const p0 = cur[cur.length - 1];
      const p1 = xform(cpx, cpy);
      const p2 = xform(x, y);
      for (let i = 1; i <= 8; i++) {
        const t = i / 8, it = 1 - t;
        cur.push([it * it * p0[0] + 2 * it * t * p1[0] + t * t * p2[0], it * it * p0[1] + 2 * it * t * p1[1] + t * t * p2[1]]);
      }
    },
    bezierCurveTo(cp1x, cp1y, cp2x, cp2y, x, y) {
      if (!cur.length) cur.push(xform(cp1x, cp1y));
      const p0 = cur[cur.length - 1];
      const p1 = xform(cp1x, cp1y);
      const p2 = xform(cp2x, cp2y);
      const p3 = xform(x, y);
      for (let i = 1; i <= 10; i++) {
        const t = i / 10, it = 1 - t;
        const a = it * it * it, b = 3 * it * it * t, c = 3 * it * t * t, d = t * t * t;
        cur.push([a * p0[0] + b * p1[0] + c * p2[0] + d * p3[0], a * p0[1] + b * p1[1] + c * p2[1] + d * p3[1]]);
      }
    },
    arc(x, y, r, s, e, ccw = false) {
      let span = e - s;
      if (!ccw && span < 0) span += Math.PI * 2;
      if (ccw && span > 0) span -= Math.PI * 2;
      if (Math.abs(span) < 1e-6) span = ccw ? -Math.PI * 2 : Math.PI * 2;
      const steps = 16;
      for (let i = 0; i <= steps; i++) {
        const a = s + (span * i) / steps;
        pushPt(x + Math.cos(a) * r, y + Math.sin(a) * r);
      }
    },
    ellipse(x, y, rx, ry, rot = 0, s = 0, e = Math.PI * 2, ccw = false) {
      let span = e - s;
      if (!ccw && span < 0) span += Math.PI * 2;
      if (ccw && span > 0) span -= Math.PI * 2;
      const cr = Math.cos(rot), sr = Math.sin(rot);
      const steps = 16;
      for (let i = 0; i <= steps; i++) {
        const a = s + (span * i) / steps;
        const lx = Math.cos(a) * rx, ly = Math.sin(a) * ry;
        pushPt(x + lx * cr - ly * sr, y + lx * sr + ly * cr);
      }
    },
    rect(x, y, w, h) {
      if (cur.length) subpaths.push(cur);
      cur = [xform(x, y), xform(x + w, y), xform(x + w, y + h), xform(x, y + h), xform(x, y)];
      subpaths.push(cur);
      cur = [];
    },
    roundRect(x, y, w, h) { this.rect(x, y, w, h); },
    fillRect(x, y, w, h) {
      const val = globalCompositeOperation === 'destination-out' ? 0 : 1;
      rasterPolygon([[xform(x, y), xform(x + w, y), xform(x + w, y + h), xform(x, y + h)]], val);
    },
    strokeRect(x, y, w, h) {
      const val = globalCompositeOperation === 'destination-out' ? 0 : 1;
      const pts = [xform(x, y), xform(x + w, y), xform(x + w, y + h), xform(x, y + h)];
      const r = lineWidth * 0.55;
      for (let i = 0; i < 4; i++) rasterCapsule(pts[i][0], pts[i][1], pts[(i + 1) % 4][0], pts[(i + 1) % 4][1], r, val);
    },
    fill() {
      const polys = cur.length ? [...subpaths, cur] : subpaths;
      const val = globalCompositeOperation === 'destination-out' ? 0 : 1;
      rasterPolygon(polys, val);
    },
    stroke() {
      const polys = cur.length ? [...subpaths, cur] : subpaths;
      const val = globalCompositeOperation === 'destination-out' ? 0 : 1;
      const r = lineWidth * 0.55;
      for (const poly of polys) {
        for (let i = 0; i + 1 < poly.length; i++) rasterCapsule(poly[i][0], poly[i][1], poly[i + 1][0], poly[i + 1][1], r, val);
      }
    },
    setLineDash() {},
    fillText() {},
    createLinearGradient() { return gradStub(); },
    createRadialGradient() { return gradStub(); },
  };
}

export function renderItemBinarySilhouetteMask(item, size = 64) {
  const ctx = createBinarySilhouetteRasterContext(size);
  drawItemArtworkToCanvas(ctx, item, size, { auraOn: false, showStars: false });
  return ctx.mask;
}

function computeMaskIoU(a, b) {
  let inter = 0;
  let uni = 0;
  for (let i = 0; i < a.length; i++) {
    const ba = a[i] > 0;
    const bb = b[i] > 0;
    if (ba && bb) inter++;
    if (ba || bb) uni++;
  }
  return uni > 0 ? inter / uni : 0;
}

/**
 * Audit 64x64 binary silhouette mask uniqueness (Aura OFF, Color OFF, Border OFF, Name OFF)
 * across all 233 canonical items within each of the 9 item classes.
 */
export function auditItemSilhouetteIoU(threshold = 0.72) {
  const byType = new Map();
  for (const it of MASTER_233_ITEMS_CATALOG) {
    const t = it.type || 'Sword';
    if (!byType.has(t)) byType.set(t, []);
    byType.get(t).push({
      id: it.id,
      name: it.name,
      type: t,
      mask: renderItemBinarySilhouetteMask(it, 64),
    });
  }

  let maxSameClassIoU = 0;
  let maxPair = null;
  let totalPairsChecked = 0;
  const perClassMaxIoU = {};
  const iouPairsOverThreshold = [];

  for (const [t, list] of byType.entries()) {
    let classMax = 0;
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        totalPairsChecked++;
        const iou = computeMaskIoU(list[i].mask, list[j].mask);
        if (iou > classMax) classMax = iou;
        if (iou > maxSameClassIoU) {
          maxSameClassIoU = iou;
          maxPair = { type: t, a: list[i].id, b: list[j].id, iou: Number(iou.toFixed(4)) };
        }
        if (iou >= threshold) {
          iouPairsOverThreshold.push({ type: t, a: list[i].id, b: list[j].id, iou: Number(iou.toFixed(4)) });
        }
      }
    }
    perClassMaxIoU[t] = Number(classMax.toFixed(4));
  }

  return {
    threshold,
    totalPairsChecked,
    maxSameClassIoU: Number(maxSameClassIoU.toFixed(4)),
    maxPair,
    perClassMaxIoU,
    iouPairsOverThresholdCount: iouPairsOverThreshold.length,
    iouPairsOverThreshold: iouPairsOverThreshold.slice(0, 30),
  };
}

function hashBinaryMask(mask) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < mask.length; i++) {
    h ^= mask[i];
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}

/**
 * Audit uniqueness across all 233 canonical Unique/Set/Mythic ("UP") items (recipe + 64x64 Aura-OFF silhouette IoU).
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
  const auraOffRenderSet = new Set();
  const auraOffDupes = new Map();

  for (const row of recipes) {
    const r = row.recipe;
    const sp = r.silhouetteSpec || {};
    const sig = `${r.type}|${r.primaryShape}|${r.guard}|${r.handle}|${r.pommel}|${r.motif}|${sp.tiltRad?.toFixed(2)}|${sp.mirrorX}|${sp.cutoutStyle}`;
    signatureSet.add(sig);
    if (!duplicateGroups.has(sig)) duplicateGroups.set(sig, []);
    duplicateGroups.get(sig).push(row.item.id);

    const mask = renderItemBinarySilhouetteMask(row.item, 64);
    const renderKey = `${hashBinaryMask(mask)}|${r.material}|${r.accentMaterial}|${r.craftTradition}|${r.stoneSetting}|${sig}`;
    auraOffRenderSet.add(renderKey);
    if (!auraOffDupes.has(renderKey)) auraOffDupes.set(renderKey, []);
    auraOffDupes.get(renderKey).push(row.item.id);
  }
  const collisions = Array.from(duplicateGroups.entries()).filter(([, ids]) => ids.length > 1);
  const auraOffCollisions = Array.from(auraOffDupes.entries()).filter(([, ids]) => ids.length > 1);
  const incompleteSpells = recipes.filter((r) => r.spellInfo.incompleteFlag).map((r) => r.item.id);
  const iouAudit = auditItemSilhouetteIoU(0.72);

  return {
    totalCatalogItems: MASTER_233_ITEMS_CATALOG.length,
    distinctVisualSignatures: signatureSet.size,
    collisionCount: collisions.length,
    collisions,
    distinctAuraOffRenders: auraOffRenderSet.size,
    auraOffCollisionCount: auraOffCollisions.length,
    incompleteSpellCount: incompleteSpells.length,
    incompleteSpellIds: incompleteSpells,
    silhouetteIoU: iouAudit,
    calibrationItems: CALIBRATION_ITEM_IDS.map((id) => ({
      id,
      recipe: CALIBRATION_5_RECIPES[id],
    })),
    calibration8Items: CALIBRATION_8_ITEM_IDS.map((id) => ({
      id,
      recipe: CALIBRATION_8_RECIPES[id],
    })),
  };
}
