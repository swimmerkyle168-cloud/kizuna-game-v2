/**
 * KIZUNA IN-HOUSE MODULAR 3D-TO-ASCII CHARACTER ENGINE (PIPELINE v4.2 — BENCHMARK EDITION)
 *
 * VTuber / Blender-compatible modular character assembly system built directly
 * from KIZUNA's real benchmark 3D boss sculpts (Lina, Isoka, Ronin, Brinebeard,
 * Conductor, Queen Vespa, Frost, Moonhowl) on top of the shared Three.js skeletal
 * rig & 128x74 volumetric ASCII rasterizer.
 *
 * Pure ES module (imports only 'three' and './kizuna_3d_skeletal_engine.mjs') so
 * both the Node.js Pipeline v4 auditor/CLI and the browser KIZUNA Character Forge
 * execute the exact same geometry, sockets, lighting, and rasterization code.
 */
import * as THREE from 'three';
import {
  COLS,
  ROWS,
  DIRS_8_SPEC,
  hexToRgb,
  mixRgb,
  createCameraForRig,
  makePartMesh,
  createTaperedLimbGeo,
  createUpwardLatheGeo,
  createCurvedPanelGeo,
  createExtrudedGeo,
  buildSculptedHeadParts,
  createHumanoidSkeleton,
  captureRestPose,
  resetRigPose,
  applyAnatomicalPose,
  assertRigFinite,
  listPartObjectsManifest,
  rasterizeRigToAscii128,
  sampleRigSockets
} from './kizuna_3d_skeletal_engine.mjs';
import {
  ENERGY_TYPES,
  COMPANION_CATALOG,
  ENERGY_TETHER_ROUTES,
  ENERGY_TETHER_STYLES,
  BODY_OVERLAY_CATALOG,
  BODY_OVERLAY_PASSES,
  ASCII_RAMP_PRESETS,
  DEFAULT_ENERGY_TETHER,
  DEFAULT_BODY_OVERLAY,
  DEFAULT_ASCII_STYLE,
  resolveEnergyPalette,
  applyAsciiStyleToPacked,
  drawModularAmbientFloorGlow2D,
  drawModularCharacterFx2D
} from './kizuna_modular_fx_2d.mjs?v=FORGE_V3_6';

export {
  ENERGY_TYPES,
  COMPANION_CATALOG,
  ENERGY_TETHER_ROUTES,
  ENERGY_TETHER_STYLES,
  BODY_OVERLAY_CATALOG,
  BODY_OVERLAY_PASSES,
  ASCII_RAMP_PRESETS,
  DEFAULT_ENERGY_TETHER,
  DEFAULT_BODY_OVERLAY,
  DEFAULT_ASCII_STYLE,
  resolveEnergyPalette,
  applyAsciiStyleToPacked,
  drawModularAmbientFloorGlow2D,
  drawModularCharacterFx2D
};

export const CANONICAL_REQUIRED_SOCKETS = [
  'GROUND_ANCHOR',
  'CHEST_CORE',
  'CROWN_APEX',
  'WEAPON_TIP_R',
  'HAND_CAST_L',
  'BACK_WING_L',
  'BACK_WING_R'
];

export const DEFAULT_PROPORTIONS = {
  height: 1.0,
  shoulders: 1.0,
  waist: 1.0,
  headScale: 1.0,
  limbLen: 1.0
};

export const ARCHETYPES = {
  humanoid_regal: {
    id: 'humanoid_regal',
    label: 'Regal Sovereign (7.2h)',
    entityHint: 'BOSS',
    defaultStance: 'regal_sovereign',
    rigCfg: {
      pelvisY: 1.15, spineH: 0.20, chestH: 0.22, neckY: 0.27,
      shoulderX: 0.185, shoulderY: 0.195, upperArmL: 0.35, forearmL: 0.33,
      hipX: 0.104, thighL: 0.565, calfL: 0.555
    },
    camSpec: { target: [0.0, 1.18, 0.0], halfHeight: 1.44, elevationDeg: 13 },
    headScale: 0.80,
    torsoScale: [0.98, 1.0, 0.98],
    limbScale: 0.94
  },
  humanoid_athletic: {
    id: 'humanoid_athletic',
    label: 'Athletic Duelist (7.3h)',
    entityHint: 'BOSS / MOB',
    defaultStance: 'acrobat_duelist',
    rigCfg: {
      pelvisY: 1.18, spineH: 0.21, chestH: 0.255, neckY: 0.28,
      shoulderX: 0.252, shoulderY: 0.225, upperArmL: 0.365, forearmL: 0.34,
      hipX: 0.128, thighL: 0.57, calfL: 0.565
    },
    camSpec: { target: [0.0, 1.20, 0.0], halfHeight: 1.44, elevationDeg: 13 },
    headScale: 0.79,
    torsoScale: [1.06, 1.02, 1.02],
    limbScale: 1.02
  },
  humanoid_heavy: {
    id: 'humanoid_heavy',
    label: 'Heavy Emperor (6.2h)',
    entityHint: 'BOSS / ELITE',
    defaultStance: 'heavy_corsair',
    rigCfg: {
      pelvisY: 1.12, spineH: 0.24, chestH: 0.34, neckY: 0.32,
      shoulderX: 0.36, shoulderY: 0.27, upperArmL: 0.40, forearmL: 0.36,
      hipX: 0.155, thighL: 0.54, calfL: 0.54
    },
    camSpec: { target: [0.0, 1.22, 0.0], halfHeight: 1.50, elevationDeg: 13 },
    headScale: 0.92,
    torsoScale: [1.28, 1.08, 1.18],
    limbScale: 1.26
  },
  hovering_insectoid: {
    id: 'hovering_insectoid',
    label: 'Hovering Monarch',
    entityHint: 'AERIAL BOSS / MOB',
    defaultStance: 'hover_monarch',
    rigCfg: {
      pelvisY: 1.10, spineH: 0.18, chestH: 0.25, neckY: 0.26,
      shoulderX: 0.22, shoulderY: 0.20, upperArmL: 0.30, forearmL: 0.28,
      hipX: 0.11, thighL: 0.36, calfL: 0.34
    },
    camSpec: { target: [0.0, 1.10, 0.0], halfHeight: 1.40, elevationDeg: 13 },
    headScale: 0.86,
    torsoScale: [0.96, 0.98, 1.06],
    limbScale: 0.88
  },
  quadruped_beast: {
    id: 'quadruped_beast',
    label: 'Quadruped Wolf Beast (Moonhowl)',
    entityHint: 'BEAST BOSS / MOB',
    defaultStance: 'quadruped_prowl',
    rigCfg: {
      pelvisY: 0.86, spineH: 0.28, chestH: 0.34, neckY: 0.28,
      shoulderX: 0.24, shoulderY: 0.16, upperArmL: 0.42, forearmL: 0.40,
      hipX: 0.18, thighL: 0.45, calfL: 0.44
    },
    camSpec: { target: [0.0, 0.84, 0.08], halfHeight: 1.24, elevationDeg: 11 },
    headScale: 1.02,
    torsoScale: [1.10, 1.02, 1.38],
    limbScale: 1.12
  },
  agile_mob: {
    id: 'agile_mob',
    label: 'Compact Arena Mob (5.8h)',
    entityHint: 'MOB / MINION',
    defaultStance: 'samurai_ready',
    rigCfg: {
      pelvisY: 0.96, spineH: 0.17, chestH: 0.21, neckY: 0.23,
      shoulderX: 0.21, shoulderY: 0.18, upperArmL: 0.31, forearmL: 0.29,
      hipX: 0.11, thighL: 0.46, calfL: 0.46
    },
    camSpec: { target: [0.0, 1.02, 0.0], halfHeight: 1.36, elevationDeg: 13 },
    headScale: 0.88,
    torsoScale: [0.94, 0.92, 0.96],
    limbScale: 0.92
  },
  floating_orb: {
    id: 'floating_orb',
    label: 'Floating Celestial Orb (Pip/Pop)',
    entityHint: 'AERIAL ORB BOSS',
    defaultStance: 'celestial_float',
    rigCfg: {
      pelvisY: 1.04, spineH: 0.12, chestH: 0.14, neckY: 0.02,
      shoulderX: 0.36, shoulderY: 0.14, upperArmL: 0.28, forearmL: 0.24,
      hipX: 0.12, thighL: 0.40, calfL: 0.40
    },
    camSpec: { target: [0.0, 1.18, 0.0], halfHeight: 1.24, elevationDeg: 11 },
    headScale: 0.92,
    torsoScale: [1.0, 1.0, 1.0],
    limbScale: 0.92
  }
};

export const STANCE_PRESETS = [
  { id: 'regal_sovereign', label: 'Regal Poise',     source: 'LINA' },
  { id: 'acrobat_duelist', label: 'Acrobat Duelist', source: 'ISOKA' },
  { id: 'samurai_ready',   label: 'Samurai Ready',   source: 'RONIN' },
  { id: 'heavy_corsair',   label: 'Heavy Emperor',   source: 'BRINE' },
  { id: 'hover_monarch',   label: 'Hover Monarch',   source: 'VESPA' },
  { id: 'quadruped_prowl', label: 'Quadruped Prowl', source: 'MOON' },
  { id: 'celestial_float', label: 'Celestial Float', source: 'PIP' }
];

export const PALETTE_PRESETS = {
  crimson_pyre: {
    id: 'crimson_pyre',
    label: 'Crimson Pyre (Lina)',
    primary: '#c81e24',
    secondary: '#4f1210',
    accent: '#eab308',
    skin: '#eabfa0',
    glow: '#f97316',
    metal: '#fde68a',
    hair: '#ea4c1e',
    detailPattern: 'filigree'
  },
  phantom_jester: {
    id: 'phantom_jester',
    label: 'Phantom Jester (Isoka)',
    primary: '#26214f',
    secondary: '#121024',
    accent: '#f59e0b',
    skin: '#f0d4c2',
    glow: '#fb7185',
    metal: '#e2e8f0',
    hair: '#e11d48',
    detailPattern: 'filigree'
  },
  ronin_steel: {
    id: 'ronin_steel',
    label: 'Ronin Steel (Kaze)',
    primary: '#e2ecf8',
    secondary: '#1e3a8a',
    accent: '#d97706',
    skin: '#e8c4aa',
    glow: '#38bdf8',
    metal: '#cbd5e1',
    hair: '#1e293b',
    detailPattern: 'blade_runes'
  },
  abyssal_brass: {
    id: 'abyssal_brass',
    label: 'Emperor Brass (Brinebeard)',
    primary: '#e8eef5',
    secondary: '#1c2433',
    accent: '#f59e0b',
    skin: '#d9a482',
    glow: '#38bdf8',
    metal: '#94a3b8',
    hair: '#f8fafc',
    detailPattern: 'filigree'
  },
  maestro_amethyst: {
    id: 'maestro_amethyst',
    label: 'Grand Opera (Conductor)',
    primary: '#5b21b6',
    secondary: '#141933',
    accent: '#f59e0b',
    skin: '#f1e4da',
    glow: '#fde047',
    metal: '#facc15',
    hair: '#facc15',
    detailPattern: 'filigree'
  },
  vespa_amber: {
    id: 'vespa_amber',
    label: 'Hive Sovereign (Vespa)',
    primary: '#d97706',
    secondary: '#181410',
    accent: '#fef08a',
    skin: '#facc15',
    glow: '#f43f5e',
    metal: '#f59e0b',
    hair: '#fef08a',
    detailPattern: 'blade_runes'
  },
  glacial_empress: {
    id: 'glacial_empress',
    label: 'Glacial Empress (Frost)',
    primary: '#0284c7',
    secondary: '#0b223d',
    accent: '#bae6fd',
    skin: '#e8eff7',
    glow: '#7dd3fc',
    metal: '#e0f2fe',
    hair: '#dbeafe',
    detailPattern: 'pleats'
  },
  bloodmoon_astral: {
    id: 'bloodmoon_astral',
    label: 'Bloodmoon Astral (Moonhowl)',
    primary: '#334155',
    secondary: '#0f172a',
    accent: '#f43f5e',
    skin: '#cbd5e1',
    glow: '#fb7185',
    metal: '#94a3b8',
    hair: '#e2e8f0',
    detailPattern: 'hair_waves'
  },
  sun_celestial: {
    id: 'sun_celestial',
    label: 'Radiant Gold (Pip)',
    primary: '#fef3c7',
    secondary: '#d9a441',
    accent: '#fbbf24',
    skin: '#fffbeb',
    glow: '#fde047',
    metal: '#f5ebd6',
    hair: '#f5ebd6',
    detailPattern: 'pleats'
  },
  shadow_eclipse: {
    id: 'shadow_eclipse',
    label: 'Shadow Eclipse (Pop)',
    primary: '#3b175e',
    secondary: '#150d1e',
    accent: '#c084fc',
    skin: '#150d1e',
    glow: '#e879f9',
    metal: '#9333ea',
    hair: '#7e22ce',
    detailPattern: 'filigree'
  },
  banana_sovereign: {
    id: 'banana_sovereign',
    label: 'Crimson Gold (Banana Queen)',
    primary: '#5a1e2e',
    secondary: '#3f1523',
    accent: '#eab308',
    skin: '#ebd1be',
    glow: '#facc15',
    metal: '#fde047',
    hair: '#e6b84c',
    detailPattern: 'pleats'
  },
  sandstone_titan: {
    id: 'sandstone_titan',
    label: 'Sandstone Crag (Gargantua)',
    primary: '#b4957c',
    secondary: '#433328',
    accent: '#6c5648',
    skin: '#b4957c',
    glow: '#d6a468',
    metal: '#6c5648',
    hair: '#231b16',
    detailPattern: 'filigree'
  },
  dreadnought_steel: {
    id: 'dreadnought_steel',
    label: 'Gunmetal Mech (Dreadnought)',
    primary: '#35414f',
    secondary: '#1c232b',
    accent: '#7c8b9c',
    skin: '#7c8b9c',
    glow: '#38bdf8',
    metal: '#94a3b8',
    hair: '#1c232b',
    detailPattern: 'filigree'
  },
  chrono_indigo: {
    id: 'chrono_indigo',
    label: 'Chrono Indigo (Time Oracle)',
    primary: '#252154',
    secondary: '#141726',
    accent: '#d99a26',
    skin: '#070812',
    glow: '#67e8f9',
    metal: '#2d6870',
    hair: '#352f75',
    detailPattern: 'pleats'
  },
  briar_bark: {
    id: 'briar_bark',
    label: 'Briar Deadwood (Thorn Djinn)',
    primary: '#252d26',
    secondary: '#3f573b',
    accent: '#485647',
    skin: '#485647',
    glow: '#fef08a',
    metal: '#485647',
    hair: '#3f573b',
    detailPattern: 'hair_waves'
  },
  abyssal_shark: {
    id: 'abyssal_shark',
    label: 'Great-White Teal (Leviathan)',
    primary: '#256175',
    secondary: '#0c2834',
    accent: '#be123c',
    skin: '#d8e6eb',
    glow: '#67e8f9',
    metal: '#475569',
    hair: '#256175',
    detailPattern: 'filigree'
  },
  emperor_penguin: {
    id: 'emperor_penguin',
    label: 'Emperor Slate (King Wobble)',
    primary: '#2f3a4f',
    secondary: '#1b2838',
    accent: '#eab308',
    skin: '#f1f5f9',
    glow: '#f97316',
    metal: '#525f70',
    hair: '#ebe4d8',
    detailPattern: 'pleats'
  },
  grizzly_honey: {
    id: 'grizzly_honey',
    label: 'Grizzly Amber (Honey Bear)',
    primary: '#9e6224',
    secondary: '#4f331c',
    accent: '#facc15',
    skin: '#d9a468',
    glow: '#facc15',
    metal: '#854c22',
    hair: '#9e6224',
    detailPattern: 'hair_waves'
  },
  plum_gothic: {
    id: 'plum_gothic',
    label: 'Sugar Plum (Sugar Plum Fairy)',
    primary: '#3b244e',
    secondary: '#593373',
    accent: '#cbd5e1',
    skin: '#e6d6df',
    glow: '#f5d0fe',
    metal: '#cbd5e1',
    hair: '#866aa6',
    detailPattern: 'pleats'
  },
  sage_library: {
    id: 'sage_library',
    label: 'Scholar Navy (Librarian)',
    primary: '#2f3754',
    secondary: '#3f496e',
    accent: '#eab308',
    skin: '#dfcabd',
    glow: '#7dd3fc',
    metal: '#eab308',
    hair: '#e2e8f0',
    detailPattern: 'filigree'
  },
  astral_weave: {
    id: 'astral_weave',
    label: 'Cosmic Indigo (Starweaver)',
    primary: '#1e2145',
    secondary: '#2b2f5e',
    accent: '#eab308',
    skin: '#060712',
    glow: '#fef08a',
    metal: '#eab308',
    hair: '#2b2f5e',
    detailPattern: 'filigree'
  },
  frontier_leather: {
    id: 'frontier_leather',
    label: 'Frontier Leather (Indie Jones)',
    primary: '#5c3419',
    secondary: '#442815',
    accent: '#783f18',
    skin: '#e2bfa2',
    glow: '#fde047',
    metal: '#cbb38a',
    hair: '#442815',
    detailPattern: 'pleats'
  },
  keyblade_hero: {
    id: 'keyblade_hero',
    label: 'Keyblade Hero (Sora)',
    primary: '#232833',
    secondary: '#d63636',
    accent: '#eab308',
    skin: '#f1d5c2',
    glow: '#38bdf8',
    metal: '#cbd5e1',
    hair: '#7a4b2a',
    detailPattern: 'pleats'
  }
};

export const MODULAR_SLOT_ORDER = [
  'head',
  'hair',
  'headgear',
  'collar',
  'torso',
  'shoulders',
  'waist',
  'legs',
  'arms',
  'backProp',
  'weaponR',
  'weaponL',
  'aura',
  'companions'
];

export const MODULAR_PART_CATALOG = {
  head: [
    { id: 'princess_radiant',     label: 'Radiant Maiden Face',  source: 'LINA',   tag: 'Sculpted porcelain brow & bright eyes' },
    { id: 'duelist_sharp',        label: 'Sharp Duelist Visage', source: 'ISOKA',  tag: 'Lean cheekbones & amber razor gaze' },
    { id: 'samurai_shadowed',     label: 'Shadowed Samurai',     source: 'RONIN',  tag: 'Darkened brow ridge & cyan eye glints' },
    { id: 'phantom_half_mask',    label: 'Opera Half-Mask',      source: 'COND',   tag: 'Asymmetric ivory mask, sad brow & tear' },
    { id: 'corsair_mustache',     label: 'Crescent Mustache',    source: 'BRINE',  tag: 'Heroic jaw + sweeping curved white mustache' },
    { id: 'revenant_skull',       label: 'Spectral Skull',       source: 'CORE',   tag: 'Hollow bone cranium & glowing sockets' },
    { id: 'wolf_beast',           label: 'Lupine Beast Head',    source: 'MOON',   tag: 'Projecting wolf muzzle & pointed ears' },
    { id: 'wasp_royal',           label: 'Royal Hornet Face',    source: 'VESPA',  tag: 'Gilded chitin helm, curved antennae & eyes' },
    { id: 'pip_radiant_orb_face', label: 'Celestial Orb Smile',  source: 'PIP',    tag: 'Cheerful squint eyes, rosy cheeks & wide smile' },
    { id: 'pop_shadow_orb_face',  label: 'Shadow Orb Grimace',   source: 'POP',    tag: 'Slanted neon-violet eyes & fierce frowned smirk' },
    { id: 'dread_tvisor_helm',    label: 'Dreadnought T-Visor',  source: 'DREAD',  tag: 'Armored dome helmet & glowing cyan T-visor' },
    { id: 'oracle_hood_cowl',     label: 'Oracle Void Eyes',     source: 'TIME',   tag: 'Deep shadowed wizard cowl & twin cyan dot eyes' },
    { id: 'bark_antler_skull',    label: 'Deadwood Antler Skull',source: 'THORN',  tag: 'Craggy bark skull, ember eyes & stag antlers' },
    { id: 'shark_greatwhite',     label: 'Great-White Shark',    source: 'LEVI',   tag: 'Elongated shark snout, toothy jaws & cyan eyes' },
    { id: 'penguin_monarch',      label: 'Emperor Penguin Face', source: 'WOBBLE', tag: 'Monarch penguin brow, white cheeks & orange beak' },
    { id: 'grizzly_head',         label: 'Grizzly Bear Head',    source: 'BEAR',   tag: 'Sculpted grizzly cranium, rounded ears & snout' },
    { id: 'sage_spectacles',      label: 'Bearded Sage Visage',  source: 'LIB',    tag: 'Elder spectacles & sculpted long white beard' },
    { id: 'star_slit_cowl',       label: 'Astral Slit Cowl',     source: 'STAR',   tag: 'Shadowed cosmic cowl & glowing slit eyes' },
    { id: 'gargantua_sunken_crag',label: 'Sunken Crag Visage',   source: 'GARG',   tag: 'Hunched boulder brow, sunken crevice & ember eyes' }
  ],
  hair: [
    { id: 'none',                   label: 'None (Bare)',          source: 'CORE',   tag: 'Clean scalp for helmets & hoods' },
    { id: 'lina_living_flame',      label: 'Living Flame Mane',    source: 'LINA',   tag: 'Crown + temple bangs + 7 curling flame strands' },
    { id: 'isoka_crimson_spikes',   label: 'Swept Duelist Spikes', source: 'ISOKA',  tag: 'Full occipital cap + 5 spikes + nape locks' },
    { id: 'ronin_topknot_ponytail', label: 'Samurai Topknot',      source: 'RONIN',  tag: 'Chonmage bun, silk tie, hair-pin & ponytail' },
    { id: 'conductor_blonde_mane',  label: 'Long Opera Mane',      source: 'COND',   tag: 'Swept bangs, cascading back mane & chest lock' },
    { id: 'frost_flowing_waves',    label: 'Flowing Royal Waves',  source: 'FROST',  tag: 'Multi-tier articulated cascade' },
    { id: 'corsair_bandana',        label: 'Captain Bandana',      source: 'BRINE',  tag: 'Fitted dark maritime head-wrap' },
    { id: 'banan_long_blonde',      label: 'Royal Blonde Cascade', source: 'BANAN',  tag: 'Regal cap, framing side locks & 3-tier mane' },
    { id: 'sora_spiky_brown',       label: 'Spiky Hero Hair',      source: 'SORA',   tag: '9-spike dynamic swept chestnut crown' },
    { id: 'plum_gothic_locks',      label: 'Gothic Plum Locks',    source: 'SUGAR',  tag: 'Dark plum back hair cascade under witch hat' }
  ],
  headgear: [
    { id: 'none',                 label: 'None',                 source: 'CORE',   tag: 'Unobstructed hair silhouette' },
    { id: 'lina_gold_tiara',      label: 'Princess Gold Tiara',  source: 'LINA',   tag: 'Filigree circlet + ruby spire crest' },
    { id: 'ronin_bamboo_kasa',    label: 'Conical Bamboo Kasa',  source: 'RONIN',  tag: 'Tilted wide woven samurai predator hat' },
    { id: 'admiral_tricorn',      label: 'Admiral Tricorn Hat',  source: 'BRINE',  tag: 'Three-cornered gilded captain crest' },
    { id: 'demon_twin_horns',     label: 'Swept Twin Horns',     source: 'CORE',   tag: 'Curved royal horns + forehead gem' },
    { id: 'frost_crystal_diadem', label: 'Glacial 5-Spire Crown',source: 'FROST',  tag: 'Crystalline fan diadem' },
    { id: 'vespa_royal_crown',    label: '3-Horn Hive Crown',    source: 'VESPA',  tag: 'Tri-spired gilded insectoid crest' },
    { id: 'maestro_crest',        label: 'Maestro Plume Cap',    source: 'COND',   tag: 'Velvet conductor cap + flowing plume' },
    { id: 'banan_5pt_crown',      label: 'Sovereign 5-Pt Crown', source: 'BANAN',  tag: 'Tall 5-peak jeweled royal monarch crown' },
    { id: 'pip_3pt_halo_crown',   label: 'Celestial 3-Pt Crown', source: 'PIP',    tag: '3-spire gold orb crown & stardust jewels' },
    { id: 'pop_flame_crown',      label: 'Shadow Flame Crown',   source: 'POP',    tag: '9-spike jagged shadow-flame crown' },
    { id: 'wizard_gear_hat',      label: 'Chrono Wizard Hat',    source: 'TIME',   tag: 'Wide-brimmed bent wizard hat w/ brass gear' },
    { id: 'witch_wide_hat',       label: 'Sugar Plum Witch Hat', source: 'SUGAR',  tag: 'Wide-brimmed dark-plum pointed witch hat' },
    { id: 'sage_pointed_hood',    label: 'Scholar Pointed Hood', source: 'LIB',    tag: 'Draped arch-mage hood shell & peaked cowl' },
    { id: 'star_celestial_halo',  label: 'Astral Hood & Halo',   source: 'STAR',   tag: 'Cosmic hood + floating golden head halo ring' },
    { id: 'indie_fedora',         label: 'Expedition Fedora',    source: 'INDIE',  tag: 'Angled weathered leather adventure fedora' }
  ],
  collar: [
    { id: 'bare_choker',          label: 'Ruby Gold Choker',     source: 'LINA',   tag: 'Slender bare neck + gold pendant' },
    { id: 'isoka_high_jester',    label: 'Upturned Jester Collar',source: 'ISOKA', tag: 'Sharp gold-rimmed high tailored collar' },
    { id: 'conductor_jojo_collar',label: 'Towering Opera Collar',source: 'COND',  tag: 'Flared JoJo high collar with gold top-rim' },
    { id: 'ronin_kimono_v_lapel', label: 'Kimono V-Lapels',      source: 'RONIN',  tag: 'Bold crossed diagonal obi lapels' },
    { id: 'wolf_fur_ruff',        label: 'Savage Fur Mane',      source: 'MOON',   tag: 'Layered predator neck ruff' },
    { id: 'armored_gorget',       label: 'Plated Steel Gorget',  source: 'CORE',   tag: 'High beveled knight neck guard' },
    { id: 'wobble_ermine_collar', label: 'Royal Ermine Collar',  source: 'WOBBLE', tag: 'Plush white ermine neck ruff & greatcoat trim' },
    { id: 'sora_hood_collar',     label: 'Upturned Hoodie Collar',source: 'SORA',  tag: 'High open zip-hoodie neck wrap' }
  ],
  torso: [
    { id: 'lina_sweetheart_bodice', label: 'Sweetheart Corset',   source: 'LINA',   tag: '16-seg hourglass corset, gold stays & décolletage' },
    { id: 'isoka_split_vest',       label: 'Split Suit Vest',     source: 'ISOKA',  tag: 'V-taper dual-tone vest + heart & spade emblems' },
    { id: 'ronin_samurai_kimono',   label: 'Samurai Kimono',      source: 'RONIN',  tag: 'Broad structured martial kimono chest' },
    { id: 'brine_muscular_chest',   label: 'Emperor Bare Chest',  source: 'BRINE',  tag: 'V-taper muscular torso & sculpted pecs' },
    { id: 'conductor_tuxedo',       label: 'Grand Opera Tuxedo',  source: 'COND',   tag: 'Pleated shirtfront, cravat, brooch & gold buttons' },
    { id: 'frost_empress_robe',     label: 'Empress Gown Bodice', source: 'FROST',  tag: 'Sleek fitted royal battle tunic + cryo chest core' },
    { id: 'vespa_banded_thorax',    label: 'Banded Wasp Thorax',  source: 'VESPA',  tag: 'Pinched petiole waist + ringed chitin carapace' },
    { id: 'moon_lupine_ribcage',    label: 'Lupine Wolf Ribcage', source: 'MOON',   tag: 'Deep thoracic beast ribcage + tucked predator loin' },
    { id: 'celestial_orb_core',     label: 'Floating Orb Sphere', source: 'PIP',    tag: 'Floating elemental orb sphere + equatorial halo ring' },
    { id: 'gargantua_crag_torso',   label: 'Sandstone Crag Hull', source: 'GARG',   tag: 'Colossal sandstone boulder chest & sunken traps' },
    { id: 'dread_mech_hull',        label: 'Dreadnought Mech Hull',source: 'DREAD', tag: 'Armored torso hull, chest grille & back exhausts' },
    { id: 'oracle_chest_clock',     label: 'Chest Clockwork Dial',source: 'TIME',   tag: 'Indigo robe + enormous Roman-numeral chest clock' },
    { id: 'thorn_wooden_ribcage',   label: 'Bark Hollow Ribcage', source: 'THORN',  tag: 'Deadwood spine trunk, ribs & glowing ember heart' },
    { id: 'shark_scarred_torso',    label: 'Shark Titan Chest',   source: 'LEVI',   tag: 'Scarred teal shark torso, abs & back dorsal fin' },
    { id: 'wobble_penguin_coat',    label: 'Penguin Greatcoat',   source: 'WOBBLE', tag: 'Plump penguin chest, royal sash & fur greatcoat' },
    { id: 'bear_x_harness',         label: 'Grizzly X-Harness',   source: 'BEAR',   tag: 'Barrel bear torso + crossed studded leather straps' },
    { id: 'bear_red_chest_armor',   label: 'Crimson Bear Armor',  source: 'BEAR',   tag: 'Red chest armor breastplate + tunic, collar & honey crest' },
    { id: 'indie_duster_jacket',    label: 'Explorer Duster Vest',source: 'INDIE',  tag: 'Khaki shirt, open leather jacket & crossbody satchel' },
    { id: 'sora_open_hoodie',       label: 'Open Zip Hoodie',     source: 'SORA',   tag: 'Open black hoodie over crisp white inner tee' }
  ],
  shoulders: [
    { id: 'bare_collarbones',        label: 'Bare Collarbones',    source: 'LINA',   tag: 'Sculpted collarbones & bare shoulders' },
    { id: 'isoka_tailored_caps',     label: 'Tailored Gold Caps',  source: 'ISOKA',  tag: 'Sleek sleeveless athletic shoulder trims' },
    { id: 'ronin_kataginu_plates',   label: 'Kataginu Plates',     source: 'RONIN',  tag: 'Squared masculine samurai shoulder wings' },
    { id: 'brine_gold_epaulettes',   label: 'Admiral Epaulettes',  source: 'BRINE',  tag: 'Heavy gold captain boards + coat flanks' },
    { id: 'conductor_jojo_mantle',   label: 'Flared Opera Mantle', source: 'COND',   tag: 'Angular shoulder capes, epaulettes & chest chain' },
    { id: 'frost_ice_crystal_mantle',label: 'Ice Crystal Mantle',  source: 'FROST',  tag: 'Faceted glacial crystal pauldrons & rime collar' },
    { id: 'moon_crescent_mantle',    label: 'Moonsteel Crescents', source: 'MOON',   tag: 'Swept lupine armor mantle + twin detachable crescents' },
    { id: 'heavy_spiked_pauldrons',  label: 'Spiked Pauldrons',    source: 'CORE',   tag: 'Layered plate armor shoulders + rim spikes' },
    { id: 'dread_bolted_pauldrons',  label: 'Bolted Mech Pauldrons',source: 'DREAD', tag: 'Towering rounded gunmetal mech shoulder shells' },
    { id: 'oracle_clockwork_gears',  label: 'Towering Back Gears', source: 'TIME',   tag: '4 stacked brass & teal clockwork shoulder gears' },
    { id: 'thorn_bark_branches',     label: 'Gnarled Wood Branches',source: 'THORN', tag: 'Jagged deadwood shoulder knots & rising branches' },
    { id: 'bear_studded_pads',       label: 'Studded Bear Pads',   source: 'BEAR',   tag: 'Rounded brown leather bear shoulder armor' },
    { id: 'banan_royal_puffs',       label: 'Royal Bodice Puffs',  source: 'BANAN',  tag: 'Structured crimson sovereign shoulder caps' },
    { id: 'pip_orb_shoulder_wisps',  label: 'Orb Orbit Coverts',   source: 'PIP',    tag: 'Floating stardust nodes & orbital shoulder rings' }
  ],
  waist: [
    { id: 'lina_filigree_belt_gem',    label: 'Filigree Belt & Gem',   source: 'LINA',   tag: 'Torus gold filigree belt + ruby clasp' },
    { id: 'isoka_diamond_belt',        label: 'Diamond Clasp Belt',    source: 'ISOKA',  tag: 'Tailored gold belt + crimson diamond buckle' },
    { id: 'ronin_obi_knot_saya',       label: 'Obi Sash & Hip Saya',   source: 'RONIN',  tag: 'Broad obi wrap, front knot & curved hip scabbard' },
    { id: 'brine_corsair_sash',        label: 'Corsair Waist Sash',    source: 'BRINE',  tag: 'Thick crimson sash + oversized gold buckle' },
    { id: 'conductor_gold_cummerbund', label: 'Gold Cummerbund',       source: 'COND',   tag: 'Tailored burnished-gold opera waist trim' },
    { id: 'frost_cryo_sash',           label: 'Cryo Snowflake Sash',   source: 'FROST',  tag: 'Silver-blue frost sash + faceted ice medallion' },
    { id: 'moon_obsidian_belt',        label: 'Astral Beast Harness',  source: 'MOON',   tag: 'Obsidian predator harness & silver loin band' },
    { id: 'armored_hip_faulds',        label: 'Plated Hip Faulds',     source: 'CORE',   tag: 'Segmented combat tassets & belt' },
    { id: 'star_astrolabe_rings',      label: 'Waist Astrolabe Rings', source: 'STAR',   tag: 'Twin wide tilted golden astrolabe orbital rings' },
    { id: 'gargantua_loincloth',       label: 'Shredded Loincloth',    source: 'GARG',   tag: 'Craggy rock belt + front/back shredded leather drapes' },
    { id: 'sora_pouch_belt',           label: 'Dual Hip Pouches',      source: 'SORA',   tag: 'Dark adventurer waist belt + twin blue pouches' },
    { id: 'bear_honey_belt',           label: 'Honey Buckle Belt',     source: 'BEAR',   tag: 'Thick studded leather belt + golden honey clasp' }
  ],
  legs: [
    { id: 'lina_rippling_flame_skirt', label: 'Rippling Flame Skirt',  source: 'LINA',   tag: 'Peplum, flame-embroidered skirt, greaves & heels' },
    { id: 'isoka_tuxedo_trousers',     label: 'Tuxedo Stripe Pants',   source: 'ISOKA',  tag: 'Tapered trousers, side seams & gold-trim boots' },
    { id: 'ronin_hakama_kyahan',       label: 'Hakama & Kyahan',       source: 'RONIN',  tag: 'Wide divided hakama thighs, wrapped shins & sandals' },
    { id: 'brine_sea_boots',           label: 'Heavy Sea-Boots',       source: 'BRINE',  tag: 'Thick pirate trousers & iron-capped boots' },
    { id: 'conductor_tailored_slacks', label: 'Tailored Opera Slacks', source: 'COND',   tag: 'Long aristocratic trousers & dress boots' },
    { id: 'frost_split_gown',          label: 'Split Empress Gown',    source: 'FROST',  tag: 'Pleated long flowing front/back panels & boots' },
    { id: 'vespa_banded_abdomen',      label: '6-Seg Wasp Abdomen',    source: 'VESPA',  tag: 'Curved banded hornet abdomen + crimson stinger' },
    { id: 'moon_digitigrade_hind',     label: 'Digitigrade Wolf Hind', source: 'MOON',   tag: '3-segment canine hind legs, hocks & steel talons' },
    { id: 'celestial_orb_wisp',        label: 'Zero-Leg Orb Wisps',    source: 'PIP',    tag: 'Swirling stardust ring / shadow-smoke wisp tail (no legs)' },
    { id: 'banan_pleated_ballgown',    label: 'Pleated Royal Ballgown',source: 'BANAN',  tag: 'Floor-length flared crimson-gold gown & train' },
    { id: 'oracle_draped_robe',        label: 'Draped Arch-Mage Robe', source: 'TIME',   tag: 'Long floor-length pleated indigo wizard robe' },
    { id: 'thorn_root_tentacles',      label: '6 Briar-Root Tentacles',source: 'THORN',  tag: '6 coiling serpentine deadwood roots replacing legs' },
    { id: 'leviathan_shark_tail',      label: 'Curved Shark-Serpent Tail',source: 'LEVI',tag: 'Coiling teal-and-white shark tail & caudal fin' },
    { id: 'gargantua_boulder_legs',    label: 'Sandstone Pillar Legs', source: 'GARG',   tag: 'Faceted craggy sandstone boulder thighs & stone feet' },
    { id: 'dread_hydraulic_legs',      label: 'Hydraulic Mech Legs',   source: 'DREAD',  tag: 'Heavy armored dreadnought greaves & knee guards' },
    { id: 'wobble_penguin_legs',       label: 'Penguin Webbed Feet',   source: 'WOBBLE', tag: 'Plump penguin thighs + orange shins & webbed feet' },
    { id: 'indie_duster_legs',         label: 'Duster Coat & Trousers',source: 'INDIE',  tag: 'Open flowing duster coat tails + explorer boots' },
    { id: 'sora_red_shorts_shoes',     label: 'Red Shorts & Big Shoes',source: 'SORA',   tag: 'Baggy red shorts + bare shins + chunky yellow shoes' }
  ],
  arms: [
    { id: 'lina_bare_gold_bracers',    label: 'Bare Arms & Bracers',   source: 'LINA',   tag: 'Slender bare upper arms + sculpted gold gauntlets' },
    { id: 'isoka_bicep_bracers',       label: 'Athletic Bicep Cuffs',  source: 'ISOKA',  tag: 'Bare biceps, crimson bracers & duelist gloves' },
    { id: 'ronin_kimono_sleeves',      label: 'Kimono Sleeves',        source: 'RONIN',  tag: 'Jointed wide sleeves + wrapped warrior forearms' },
    { id: 'brine_iron_brawler_fist',   label: 'Iron Brawler Fist',     source: 'BRINE',  tag: 'Colossal muscular arms + gold-knuckle iron fist' },
    { id: 'conductor_gold_cuff_gloves',label: 'Opera Suit & Gloves',   source: 'COND',   tag: 'Tailored sleeves, gold cuffs & ivory gloves' },
    { id: 'frost_cryo_sleeves',        label: 'Cryo Lace Sleeves',     source: 'FROST',  tag: 'Glacial flared sleeves with crystal wrist cuffs' },
    { id: 'vespa_chitin_claws',        label: 'Chitin Raptorial Claws',source: 'VESPA',  tag: 'Obsidian/gold forelimbs + tapered hornet claws' },
    { id: 'moon_crimson_forepaws',     label: 'Crimson Wolf Forepaws', source: 'MOON',   tag: 'Glowing crimson slashing right paw + steel left paw' },
    { id: 'pip_angel_wing_arms',       label: '2x2 Angel Wing Arms',   source: 'PIP',    tag: 'Upper & lower feathery angel wings + stardust satellites' },
    { id: 'pop_bat_wing_arms',         label: 'Dark Bat Wing Arms',    source: 'POP',    tag: 'Spiky neon-ribbed bat wings + violet shard motes' },
    { id: 'dread_plasma_cannon_arm',   label: 'Left Plasma Cannon Arm',source: 'DREAD',  tag: 'Heavy mech right arm + giant left-arm plasma cannon' },
    { id: 'gargantua_boulder_arms',    label: 'Sandstone Boulder Fists',source: 'GARG',  tag: 'Massive multi-faceted craggy rock arms & fists' },
    { id: 'thorn_clawed_branches',     label: 'Briar Clawed Branches', source: 'THORN',  tag: 'Gaunt bark arms + thorn spines + 6 briar claws' },
    { id: 'shark_fin_arms',            label: 'Fin-Vaned Shark Arms',  source: 'LEVI',   tag: 'Muscular teal arms + swept forearm shark fins' },
    { id: 'wobble_greatcoat_flippers', label: 'Ermine Coat Flippers',  source: 'WOBBLE', tag: 'Greatcoat sleeves, ermine fur cuffs & penguin flippers' },
    { id: 'bear_grizzly_paws',         label: 'Grizzly Bear Forepaws', source: 'BEAR',   tag: 'Thick furred grizzly arms & leather cuff gauntlets' }
  ],
  backProp: [
    { id: 'none',                        label: 'None (Clean Back)',     source: 'CORE',   tag: 'Unobstructed capeless duelist profile' },
    { id: 'lina_demon_flame_wings',      label: 'Demon Flame Wings',     source: 'LINA',   tag: '18-plume/side articulated fire wings + horns' },
    { id: 'frost_ice_angel_wings',       label: 'Glacial Angel Wings',   source: 'FROST',  tag: 'Multi-pinion crystalline frost wings' },
    { id: 'conductor_jojo_cape',         label: 'Billowing Opera Cape',  source: 'COND',   tag: 'Wide lined royal cape + gold border ribbons' },
    { id: 'brine_admiral_cape_coat',     label: 'Admiral Cape-Coat',     source: 'BRINE',  tag: 'Sweeping captain greatcoat + crimson lining' },
    { id: 'vespa_quad_wings',            label: 'Quad Dihedral Wings',   source: 'VESPA',  tag: '4 animated swept translucent insectoid wings' },
    { id: 'moon_plumed_wolf_tail',       label: 'Plumed Wolf Tail',      source: 'MOON',   tag: 'Wind-swept multi-tuft lupine tail & spine crest' },
    { id: 'floating_orchestra_halo',     label: 'Harmonic Rune Halo',    source: 'COND',   tag: 'Levitating gold ring + 4 orbital runes' },
    { id: 'twin_katana_scabbards',       label: 'Crossed Back Sheaths',  source: 'RONIN',  tag: 'Twin lacquered scabbards + gold guards' },
    { id: 'sugarplum_swallowtail_wings', label: 'Swallowtail Wings',     source: 'SUGAR',  tag: 'Large veined iridescent swallowtail fairy wings' },
    { id: 'honey_pot_backpack',          label: 'Overflowing Honey Pot', source: 'BEAR',   tag: 'Giant wooden honey jar w/ dripping honey on back' },
    { id: 'librarian_swirl_pages',       label: 'Swirling Tome Pages',   source: 'LIB',    tag: 'Halo arc of 9 floating parchment pages + cloak' },
    { id: 'starweaver_cosmic_cloak',     label: 'Cosmic Star Cloak',     source: 'STAR',   tag: 'Deep astronomical shoulder cape & trailing mantle' }
  ],
  weaponR: [
    { id: 'none',                   label: 'Unarmed (Open Fist)',    source: 'CORE',   tag: 'Brawler / beast / spellcaster right hand' },
    { id: 'lina_royal_solar_blade', label: 'Royal Solar Blade',      source: 'LINA',   tag: '7-mesh notched greatsword + phoenix guard & core' },
    { id: 'ronin_curved_katana',    label: 'Curved Samurai Katana',  source: 'RONIN',  tag: 'Authentic sori curve, tsuba & glowing steel edge' },
    { id: 'isoka_razor_ace',        label: 'Razor Ace Card',         source: 'ISOKA',  tag: 'Oversized glowing beveled throwing card' },
    { id: 'conductor_maestro_baton',label: 'Maestro Conduct Baton',  source: 'COND',   tag: 'Pommel, gold ferrule, ivory shaft & star tip' },
    { id: 'glacial_spire_staff',    label: 'Glacial Spire Staff',    source: 'FROST',  tag: 'Tall crystal polearm + diamond finial' },
    { id: 'vespa_stinger_lance',    label: 'Royal Stinger Lance',    source: 'VESPA',  tag: 'Tapered gilded jousting spear + spiral guard' },
    { id: 'abyssal_sea_anchor',     label: 'Abyssal Sea-Anchor',     source: 'BRINE',  tag: 'Heavy iron shank, gold stock & beveled flukes' },
    { id: 'banan_crescent_sceptre', label: 'Crescent Banana Sceptre',source: 'BANAN',  tag: 'Royal curved golden crescent scepter-blade' },
    { id: 'wobble_barrel_mallet',   label: 'Iron Barrel Mallet',     source: 'WOBBLE', tag: 'Huge iron-banded oak barrel great-mallet' },
    { id: 'chrono_pocket_staff',    label: 'Chrono Clock Staff',     source: 'TIME',   tag: 'Brass pocket-watch wand w/ gear finial' },
    { id: 'indie_coiled_whip',      label: 'Coiled Bullwhip',        source: 'INDIE',  tag: 'Multi-loop weathered leather bullwhip & lash' },
    { id: 'sora_kingdom_keyblade',  label: 'Kingdom Keyblade',       source: 'SORA',   tag: 'Oversized silver & gold keyblade + charm' },
    { id: 'librarian_quill_wand',   label: 'Scholar Quill Wand',     source: 'LIB',    tag: 'Feathered golden-shaft scholar quill' },
    { id: 'sugar_star_wand',        label: 'Confection Star Wand',   source: 'SUGAR',  tag: 'Silver wand topped w/ glowing star & halo' },
    { id: 'bear_honeypot_hammer',   label: 'Honeypot Hammer',        source: 'BEAR',   tag: 'Iron-banded wooden honeypot great-hammer oozing golden honey' }
  ],
  weaponL: [
    { id: 'none',                       label: 'Empty Off-Hand',       source: 'CORE',   tag: 'Free spellcasting hand socket' },
    { id: 'lina_solar_orb',             label: 'Solar Focus Orb',      source: 'LINA',   tag: 'Levitating radiant sphere + orbiting gold ring' },
    { id: 'frost_floating_diamond',     label: 'Floating Cryo Shard',  source: 'FROST',  tag: 'Faceted crystal focus diamond + ice halo' },
    { id: 'isoka_five_card_fan',        label: '5-Card Razor Fan',     source: 'ISOKA',  tag: 'Alternating glowing 5-card duelist fan' },
    { id: 'brine_sea_anchor_offhand',   label: 'Off-Hand Sea-Anchor',  source: 'BRINE',  tag: 'Massive Brinebeard left-hand iron anchor' },
    { id: 'conductor_transverse_flute', label: 'Concert Flute',        source: 'COND',   tag: 'Gilded transverse harmonic flute' },
    { id: 'ronin_yumi_bow',             label: 'Asymmetric Yumi Bow',  source: 'RONIN',  tag: 'Tall lacquered samurai war-bow' },
    { id: 'arcane_grimoire',            label: 'Floating Grimoire',    source: 'CORE',   tag: 'Open spellbook + hovering sigil crystal' },
    { id: 'iron_hook_buckler',          label: 'Corsair Buckler',      source: 'BRINE',  tag: 'Spiked maritime parrying shield' },
    { id: 'starweaver_sun_staff',       label: 'Sun-Star Astrolabe Staff',source:'STAR', tag: 'Tall golden dual-ring cosmic staff & star core' },
    { id: 'honeybear_dipper_pot',       label: 'Honey Dipper Spoon',   source: 'BEAR',   tag: 'Wooden honey dipper overflowing w/ golden honey' },
    { id: 'librarian_open_book',        label: 'Glowing Open Tome',    source: 'LIB',    tag: 'Cradled open arcane spellbook & light crystal' },
    { id: 'chrono_watch_orb',           label: 'Chrono Focus Orb',     source: 'TIME',   tag: 'Luminous cyan-gold temporal orb focus' }
  ],
  aura: [
    { id: 'none',            label: 'None',               source: 'CORE',  tag: 'Clean silhouette without ambient particles' },
    { id: 'floating_embers', label: 'Orbiting Embers',    source: 'LINA',  tag: 'Rising fiery sparks around shoulders & waist' },
    { id: 'orbiting_cards',  label: 'Orbiting Ace Cards', source: 'ISOKA', tag: '3 levitating beveled cards circling torso' },
    { id: 'harmonic_runes',  label: 'Harmonic Sigils',    source: 'COND',  tag: 'Floating treble octahedrons & chime shards' },
    { id: 'frost_crystals',  label: 'Glacial Shards',     source: 'FROST', tag: 'Orbiting hexagonal ice diamonds' },
    { id: 'hive_sparks',     label: 'Royal Hive Motes',   source: 'VESPA', tag: 'Gilded pollen sparks trailing wings' }
  ],
  companions: COMPANION_CATALOG
};

export const POSE_PRESETS = [
  { id: 'idle',   label: 'Neutral Idle' },
  { id: 'windup', label: 'Telegraph Windup' },
  { id: 'slash',  label: 'Active Strike' },
  { id: 'cast',   label: 'Arcane Cast' },
  { id: 'lunge',  label: 'Forward Lunge' },
  { id: 'ohk',    label: 'Ultimate / OHK' }
];

export const DEFAULT_FORGE_RECIPES = [
  {
    id: 'forge_lina_pyre_sovereign',
    name: 'Lina — Pyre Sovereign',
    entityClass: 'BOSS',
    archetype: 'humanoid_regal',
    stanceId: 'regal_sovereign',
    paletteId: 'crimson_pyre',
    paletteOverrides: {},
    scale: 1.0,
    proportions: { ...DEFAULT_PROPORTIONS },
    partTweaks: {},
    energyTether: { route: 'chest_to_weapon_r', energyType: 'solar_flame', style: 'arcing_stream', intensity: 0.72 },
    bodyOverlayFx: { type: 'flame_ribbons', energyType: 'solar_flame', layerPass: 'wrap', intensity: 0.62 },
    asciiStyle: { ...DEFAULT_ASCII_STYLE },
    parts: {
      head: 'princess_radiant',
      hair: 'lina_living_flame',
      headgear: 'lina_gold_tiara',
      collar: 'bare_choker',
      torso: 'lina_sweetheart_bodice',
      shoulders: 'bare_collarbones',
      waist: 'lina_filigree_belt_gem',
      legs: 'lina_rippling_flame_skirt',
      arms: 'lina_bare_gold_bracers',
      backProp: 'lina_demon_flame_wings',
      weaponR: 'lina_royal_solar_blade',
      weaponL: 'lina_solar_orb',
      aura: 'floating_embers',
      companions: 'lina_twin_dragons'
    }
  },
  {
    id: 'forge_frost_ice_sovereign',
    name: 'Frost — Ice Sovereign',
    entityClass: 'BOSS',
    archetype: 'humanoid_regal',
    stanceId: 'regal_sovereign',
    paletteId: 'glacial_empress',
    paletteOverrides: { hair: '#d8b77e' },
    scale: 1.0,
    proportions: { height: 1.02, shoulders: 0.96, waist: 0.92, headScale: 0.98, limbLen: 1.02 },
    partTweaks: {},
    energyTether: { route: 'chest_to_weapon_r', energyType: 'cryo_frost', style: 'spiral_conduit', intensity: 0.75 },
    bodyOverlayFx: { type: 'rime_frost', energyType: 'cryo_frost', layerPass: 'wrap', intensity: 0.65 },
    asciiStyle: { ...DEFAULT_ASCII_STYLE },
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
      companions: 'frost_cryo_shards'
    }
  },
  {
    id: 'forge_moonhowl_astral_carver',
    name: 'Moonhowl — Astral Carver',
    entityClass: 'BOSS',
    archetype: 'quadruped_beast',
    stanceId: 'quadruped_prowl',
    paletteId: 'bloodmoon_astral',
    paletteOverrides: {},
    scale: 1.04,
    proportions: { height: 0.96, shoulders: 1.14, waist: 0.84, headScale: 1.08, limbLen: 1.02 },
    partTweaks: {},
    energyTether: { route: 'wings_to_weapon', energyType: 'astral_lunar', style: 'arcing_stream', intensity: 0.68 },
    bodyOverlayFx: { type: 'astral_starlight', energyType: 'astral_lunar', layerPass: 'wrap', intensity: 0.60 },
    asciiStyle: { ...DEFAULT_ASCII_STYLE },
    parts: {
      head: 'wolf_beast',
      hair: 'none',
      headgear: 'none',
      collar: 'wolf_fur_ruff',
      torso: 'moon_lupine_ribcage',
      shoulders: 'moon_crescent_mantle',
      waist: 'moon_obsidian_belt',
      legs: 'moon_digitigrade_hind',
      arms: 'moon_crimson_forepaws',
      backProp: 'moon_plumed_wolf_tail',
      weaponR: 'none',
      weaponL: 'none',
      aura: 'none',
      companions: 'moonhowl_astral_wisps'
    }
  },
  {
    id: 'forge_isoka_phantom_duelist',
    name: 'Isoka — Phantom Duelist',
    entityClass: 'BOSS',
    archetype: 'humanoid_athletic',
    stanceId: 'acrobat_duelist',
    paletteId: 'phantom_jester',
    paletteOverrides: {},
    scale: 1.0,
    proportions: { ...DEFAULT_PROPORTIONS },
    partTweaks: {},
    energyTether: { route: 'weapon_to_hand', energyType: 'phantom_lightning', style: 'crackling_bolt', intensity: 0.65 },
    bodyOverlayFx: { type: 'lightning_sheath', energyType: 'phantom_lightning', layerPass: 'front', intensity: 0.50 },
    asciiStyle: { ...DEFAULT_ASCII_STYLE },
    parts: {
      head: 'duelist_sharp',
      hair: 'isoka_crimson_spikes',
      headgear: 'none',
      collar: 'isoka_high_jester',
      torso: 'isoka_split_vest',
      shoulders: 'isoka_tailored_caps',
      waist: 'isoka_diamond_belt',
      legs: 'isoka_tuxedo_trousers',
      arms: 'isoka_bicep_bracers',
      backProp: 'none',
      weaponR: 'isoka_razor_ace',
      weaponL: 'isoka_five_card_fan',
      aura: 'orbiting_cards',
      companions: 'isoka_lightning_arcs'
    }
  },
  {
    id: 'forge_ronin_blade_east',
    name: 'Ronin — Blade of the East',
    entityClass: 'BOSS',
    archetype: 'humanoid_athletic',
    stanceId: 'samurai_ready',
    paletteId: 'ronin_steel',
    paletteOverrides: {},
    scale: 1.0,
    proportions: { ...DEFAULT_PROPORTIONS },
    partTweaks: {},
    energyTether: { route: 'chest_to_weapon_r', energyType: 'abyssal_sea', style: 'taut_filament', intensity: 0.55 },
    bodyOverlayFx: { type: 'none', energyType: 'match_glow', layerPass: 'wrap', intensity: 0.50 },
    asciiStyle: { ...DEFAULT_ASCII_STYLE },
    parts: {
      head: 'samurai_shadowed',
      hair: 'ronin_topknot_ponytail',
      headgear: 'ronin_bamboo_kasa',
      collar: 'ronin_kimono_v_lapel',
      torso: 'ronin_samurai_kimono',
      shoulders: 'ronin_kataginu_plates',
      waist: 'ronin_obi_knot_saya',
      legs: 'ronin_hakama_kyahan',
      arms: 'ronin_kimono_sleeves',
      backProp: 'none',
      weaponR: 'ronin_curved_katana',
      weaponL: 'none',
      aura: 'none',
      companions: 'ronin_sakura_echoes'
    }
  },
  {
    id: 'forge_captain_brinebeard',
    name: 'Captain Brinebeard',
    entityClass: 'BOSS',
    archetype: 'humanoid_heavy',
    stanceId: 'heavy_corsair',
    paletteId: 'abyssal_brass',
    paletteOverrides: {},
    scale: 1.0,
    proportions: { ...DEFAULT_PROPORTIONS },
    partTweaks: {},
    energyTether: { route: 'chest_to_hand_l', energyType: 'abyssal_sea', style: 'taut_filament', intensity: 0.62 },
    bodyOverlayFx: { type: 'abyssal_spray', energyType: 'abyssal_sea', layerPass: 'front', intensity: 0.55 },
    asciiStyle: { ...DEFAULT_ASCII_STYLE },
    parts: {
      head: 'corsair_mustache',
      hair: 'corsair_bandana',
      headgear: 'none',
      collar: 'bare_choker',
      torso: 'brine_muscular_chest',
      shoulders: 'brine_gold_epaulettes',
      waist: 'brine_corsair_sash',
      legs: 'brine_sea_boots',
      arms: 'brine_iron_brawler_fist',
      backProp: 'brine_admiral_cape_coat',
      weaponR: 'none',
      weaponL: 'brine_sea_anchor_offhand',
      aura: 'none',
      companions: 'brine_abyssal_spray'
    }
  },
  {
    id: 'forge_grand_conductor',
    name: 'The Grand Conductor',
    entityClass: 'BOSS',
    archetype: 'humanoid_regal',
    stanceId: 'regal_sovereign',
    paletteId: 'maestro_amethyst',
    paletteOverrides: {},
    scale: 1.02,
    proportions: { height: 1.04, shoulders: 1.08, waist: 0.96, headScale: 1.04, limbLen: 1.02 },
    partTweaks: {},
    energyTether: { route: 'chest_to_weapon_r', energyType: 'harmonic_gold', style: 'spiral_conduit', intensity: 0.70 },
    bodyOverlayFx: { type: 'golden_notes', energyType: 'harmonic_gold', layerPass: 'wrap', intensity: 0.58 },
    asciiStyle: { ...DEFAULT_ASCII_STYLE },
    parts: {
      head: 'phantom_half_mask',
      hair: 'conductor_blonde_mane',
      headgear: 'none',
      collar: 'conductor_jojo_collar',
      torso: 'conductor_tuxedo',
      shoulders: 'conductor_jojo_mantle',
      waist: 'conductor_gold_cummerbund',
      legs: 'conductor_tailored_slacks',
      arms: 'conductor_gold_cuff_gloves',
      backProp: 'conductor_jojo_cape',
      weaponR: 'conductor_maestro_baton',
      weaponL: 'none',
      aura: 'harmonic_runes',
      companions: 'conductor_musical_staff'
    }
  },
  {
    id: 'forge_queen_vespa',
    name: 'Queen Vespa',
    entityClass: 'BOSS',
    archetype: 'hovering_insectoid',
    stanceId: 'hover_monarch',
    paletteId: 'vespa_amber',
    paletteOverrides: {},
    scale: 1.0,
    proportions: { ...DEFAULT_PROPORTIONS },
    partTweaks: {},
    energyTether: { route: 'wings_to_weapon', energyType: 'venom_amber', style: 'arcing_stream', intensity: 0.60 },
    bodyOverlayFx: { type: 'venom_haze', energyType: 'venom_amber', layerPass: 'wrap', intensity: 0.58 },
    asciiStyle: { ...DEFAULT_ASCII_STYLE },
    parts: {
      head: 'wasp_royal',
      hair: 'none',
      headgear: 'vespa_royal_crown',
      collar: 'armored_gorget',
      torso: 'vespa_banded_thorax',
      shoulders: 'isoka_tailored_caps',
      waist: 'lina_filigree_belt_gem',
      legs: 'vespa_banded_abdomen',
      arms: 'vespa_chitin_claws',
      backProp: 'vespa_quad_wings',
      weaponR: 'none',
      weaponL: 'none',
      aura: 'hive_sparks',
      companions: 'vespa_wasp_swarm'
    }
  },
  {
    id: 'forge_ash_stalker_mob',
    name: 'Ash Stalker Mob',
    entityClass: 'MOB',
    archetype: 'agile_mob',
    stanceId: 'samurai_ready',
    paletteId: 'bloodmoon_astral',
    paletteOverrides: {},
    scale: 0.88,
    proportions: { height: 0.94, shoulders: 0.94, waist: 0.92, headScale: 0.98, limbLen: 0.98 },
    partTweaks: {},
    energyTether: { ...DEFAULT_ENERGY_TETHER },
    bodyOverlayFx: { type: 'ember_sparks', energyType: 'blood_crimson', layerPass: 'front', intensity: 0.48 },
    asciiStyle: { ...DEFAULT_ASCII_STYLE },
    parts: {
      head: 'wolf_beast',
      hair: 'isoka_crimson_spikes',
      headgear: 'demon_twin_horns',
      collar: 'wolf_fur_ruff',
      torso: 'isoka_split_vest',
      shoulders: 'heavy_spiked_pauldrons',
      waist: 'armored_hip_faulds',
      legs: 'isoka_tuxedo_trousers',
      arms: 'isoka_bicep_bracers',
      backProp: 'twin_katana_scabbards',
      weaponR: 'ronin_curved_katana',
      weaponL: 'none',
      aura: 'floating_embers',
      companions: 'none'
    }
  },
  {
    id: 'forge_void_acolyte_mob',
    name: 'Void Acolyte Mob',
    entityClass: 'MOB',
    archetype: 'agile_mob',
    stanceId: 'regal_sovereign',
    paletteId: 'glacial_empress',
    paletteOverrides: {},
    scale: 0.90,
    proportions: { height: 0.95, shoulders: 0.92, waist: 0.92, headScale: 0.98, limbLen: 0.98 },
    partTweaks: {},
    energyTether: { route: 'chest_to_hand_l', energyType: 'void_violet', style: 'arcing_stream', intensity: 0.55 },
    bodyOverlayFx: { ...DEFAULT_BODY_OVERLAY },
    asciiStyle: { ...DEFAULT_ASCII_STYLE },
    parts: {
      head: 'revenant_skull',
      hair: 'frost_flowing_waves',
      headgear: 'frost_crystal_diadem',
      collar: 'conductor_jojo_collar',
      torso: 'frost_empress_robe',
      shoulders: 'bare_collarbones',
      waist: 'conductor_gold_cummerbund',
      legs: 'frost_split_gown',
      arms: 'conductor_gold_cuff_gloves',
      backProp: 'floating_orchestra_halo',
      weaponR: 'glacial_spire_staff',
      weaponL: 'arcane_grimoire',
      aura: 'frost_crystals',
      companions: 'shadow_wraith_orbs'
    }
  },
  {
    id: 'forge_pip_celestial_orb',
    name: 'Pip — Celestial Duo Orb',
    entityClass: 'BOSS',
    archetype: 'floating_orb',
    stanceId: 'celestial_float',
    paletteId: 'sun_celestial',
    paletteOverrides: {},
    scale: 1.0,
    proportions: { ...DEFAULT_PROPORTIONS },
    partTweaks: {},
    energyTether: { route: 'weapon_to_hand', energyType: 'harmonic_gold', style: 'arcing_stream', intensity: 0.62 },
    bodyOverlayFx: { type: 'golden_notes', energyType: 'harmonic_gold', layerPass: 'wrap', intensity: 0.45 },
    asciiStyle: { ...DEFAULT_ASCII_STYLE },
    parts: {
      head: 'pip_radiant_orb_face',
      hair: 'none',
      headgear: 'pip_3pt_halo_crown',
      collar: 'bare_choker',
      torso: 'celestial_orb_core',
      shoulders: 'pip_orb_shoulder_wisps',
      waist: 'lina_filigree_belt_gem',
      legs: 'celestial_orb_wisp',
      arms: 'pip_angel_wing_arms',
      backProp: 'floating_orchestra_halo',
      weaponR: 'none',
      weaponL: 'none',
      aura: 'harmonic_runes',
      companions: 'none'
    }
  },
  {
    id: 'forge_pop_shadow_orb',
    name: 'Pop — Eclipse Duo Orb',
    entityClass: 'BOSS',
    archetype: 'floating_orb',
    stanceId: 'celestial_float',
    paletteId: 'shadow_eclipse',
    paletteOverrides: {},
    scale: 1.0,
    proportions: { ...DEFAULT_PROPORTIONS },
    partTweaks: {},
    energyTether: { route: 'weapon_to_hand', energyType: 'void_violet', style: 'crackling_bolt', intensity: 0.64 },
    bodyOverlayFx: { type: 'astral_starlight', energyType: 'void_violet', layerPass: 'wrap', intensity: 0.52 },
    asciiStyle: { ...DEFAULT_ASCII_STYLE },
    parts: {
      head: 'pop_shadow_orb_face',
      hair: 'none',
      headgear: 'pop_flame_crown',
      collar: 'bare_choker',
      torso: 'celestial_orb_core',
      shoulders: 'pip_orb_shoulder_wisps',
      waist: 'moon_obsidian_belt',
      legs: 'celestial_orb_wisp',
      arms: 'pop_bat_wing_arms',
      backProp: 'none',
      weaponR: 'none',
      weaponL: 'none',
      aura: 'harmonic_runes',
      companions: 'shadow_wraith_orbs'
    }
  },
  {
    id: 'forge_bananqueen_sovereign',
    name: 'Banana Queen — Sovereign',
    entityClass: 'BOSS',
    archetype: 'humanoid_regal',
    stanceId: 'regal_sovereign',
    paletteId: 'banana_sovereign',
    paletteOverrides: {},
    scale: 1.0,
    proportions: { ...DEFAULT_PROPORTIONS },
    partTweaks: {},
    energyTether: { route: 'chest_to_weapon_r', energyType: 'harmonic_gold', style: 'arcing_stream', intensity: 0.58 },
    bodyOverlayFx: { type: 'golden_notes', energyType: 'harmonic_gold', layerPass: 'wrap', intensity: 0.45 },
    asciiStyle: { ...DEFAULT_ASCII_STYLE },
    parts: {
      head: 'princess_radiant',
      hair: 'banan_long_blonde',
      headgear: 'banan_5pt_crown',
      collar: 'bare_choker',
      torso: 'lina_sweetheart_bodice',
      shoulders: 'banan_royal_puffs',
      waist: 'lina_filigree_belt_gem',
      legs: 'banan_pleated_ballgown',
      arms: 'lina_bare_gold_bracers',
      backProp: 'none',
      weaponR: 'banan_crescent_sceptre',
      weaponL: 'none',
      aura: 'hive_sparks',
      companions: 'none'
    }
  },
  {
    id: 'forge_gargantua_colossus',
    name: 'Gargantua — Sandstone Colossus',
    entityClass: 'BOSS',
    archetype: 'humanoid_heavy',
    stanceId: 'heavy_corsair',
    paletteId: 'sandstone_titan',
    paletteOverrides: {},
    scale: 1.04,
    proportions: { height: 1.0, shoulders: 1.24, waist: 1.12, headScale: 0.90, limbLen: 1.04 },
    partTweaks: {},
    energyTether: { route: 'none', energyType: 'solar_flame', style: 'taut_filament', intensity: 0.50 },
    bodyOverlayFx: { type: 'ember_sparks', energyType: 'match_glow', layerPass: 'rim', intensity: 0.40 },
    asciiStyle: { ...DEFAULT_ASCII_STYLE },
    parts: {
      head: 'gargantua_sunken_crag',
      hair: 'none',
      headgear: 'none',
      collar: 'armored_gorget',
      torso: 'gargantua_crag_torso',
      shoulders: 'heavy_spiked_pauldrons',
      waist: 'gargantua_loincloth',
      legs: 'gargantua_boulder_legs',
      arms: 'gargantua_boulder_arms',
      backProp: 'none',
      weaponR: 'none',
      weaponL: 'none',
      aura: 'floating_embers',
      companions: 'none'
    }
  },
  {
    id: 'forge_dreadnought_mech',
    name: 'Dreadnought — Plasma Titan',
    entityClass: 'BOSS',
    archetype: 'humanoid_heavy',
    stanceId: 'heavy_corsair',
    paletteId: 'dreadnought_steel',
    paletteOverrides: {},
    scale: 1.04,
    proportions: { height: 1.02, shoulders: 1.22, waist: 1.08, headScale: 0.96, limbLen: 1.02 },
    partTweaks: {},
    energyTether: { route: 'chest_to_hand_l', energyType: 'cryo_frost', style: 'taut_filament', intensity: 0.65 },
    bodyOverlayFx: { type: 'lightning_sheath', energyType: 'cryo_frost', layerPass: 'front', intensity: 0.45 },
    asciiStyle: { ...DEFAULT_ASCII_STYLE },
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
      weaponL: 'none',
      aura: 'frost_crystals',
      companions: 'none'
    }
  },
  {
    id: 'forge_timeoracle_chronomancer',
    name: 'Time Oracle — Chronomancer',
    entityClass: 'BOSS',
    archetype: 'humanoid_regal',
    stanceId: 'regal_sovereign',
    paletteId: 'chrono_indigo',
    paletteOverrides: {},
    scale: 1.02,
    proportions: { height: 1.04, shoulders: 1.12, waist: 0.98, headScale: 1.0, limbLen: 1.0 },
    partTweaks: {},
    energyTether: { route: 'chest_to_weapon_r', energyType: 'abyssal_sea', style: 'spiral_conduit', intensity: 0.62 },
    bodyOverlayFx: { type: 'golden_notes', energyType: 'harmonic_gold', layerPass: 'wrap', intensity: 0.48 },
    asciiStyle: { ...DEFAULT_ASCII_STYLE },
    parts: {
      head: 'oracle_hood_cowl',
      hair: 'none',
      headgear: 'wizard_gear_hat',
      collar: 'armored_gorget',
      torso: 'oracle_chest_clock',
      shoulders: 'oracle_clockwork_gears',
      waist: 'conductor_gold_cummerbund',
      legs: 'oracle_draped_robe',
      arms: 'conductor_gold_cuff_gloves',
      backProp: 'floating_orchestra_halo',
      weaponR: 'chrono_pocket_staff',
      weaponL: 'chrono_watch_orb',
      aura: 'harmonic_runes',
      companions: 'none'
    }
  },
  {
    id: 'forge_thorndjinn_briar',
    name: 'Thorn Elemental Djinn',
    entityClass: 'BOSS',
    archetype: 'humanoid_heavy',
    stanceId: 'heavy_corsair',
    paletteId: 'briar_bark',
    paletteOverrides: {},
    scale: 1.02,
    proportions: { height: 1.04, shoulders: 1.16, waist: 0.90, headScale: 1.0, limbLen: 1.12 },
    partTweaks: {},
    energyTether: { route: 'none', energyType: 'venom_amber', style: 'arcing_stream', intensity: 0.50 },
    bodyOverlayFx: { type: 'venom_haze', energyType: 'venom_amber', layerPass: 'wrap', intensity: 0.48 },
    asciiStyle: { ...DEFAULT_ASCII_STYLE },
    parts: {
      head: 'bark_antler_skull',
      hair: 'none',
      headgear: 'none',
      collar: 'wolf_fur_ruff',
      torso: 'thorn_wooden_ribcage',
      shoulders: 'thorn_bark_branches',
      waist: 'moon_obsidian_belt',
      legs: 'thorn_root_tentacles',
      arms: 'thorn_clawed_branches',
      backProp: 'none',
      weaponR: 'none',
      weaponL: 'none',
      aura: 'hive_sparks',
      companions: 'none'
    }
  },
  {
    id: 'forge_leviathan_abyss',
    name: 'Leviathan — Shark Titan',
    entityClass: 'BOSS',
    archetype: 'humanoid_heavy',
    stanceId: 'heavy_corsair',
    paletteId: 'abyssal_shark',
    paletteOverrides: {},
    scale: 1.04,
    proportions: { height: 1.02, shoulders: 1.16, waist: 0.96, headScale: 1.04, limbLen: 1.0 },
    partTweaks: {},
    energyTether: { route: 'chest_to_weapon_r', energyType: 'abyssal_sea', style: 'taut_filament', intensity: 0.60 },
    bodyOverlayFx: { type: 'abyssal_spray', energyType: 'abyssal_sea', layerPass: 'front', intensity: 0.55 },
    asciiStyle: { ...DEFAULT_ASCII_STYLE },
    parts: {
      head: 'shark_greatwhite',
      hair: 'none',
      headgear: 'none',
      collar: 'armored_gorget',
      torso: 'shark_scarred_torso',
      shoulders: 'heavy_spiked_pauldrons',
      waist: 'brine_corsair_sash',
      legs: 'leviathan_shark_tail',
      arms: 'shark_fin_arms',
      backProp: 'none',
      weaponR: 'abyssal_sea_anchor',
      weaponL: 'none',
      aura: 'frost_crystals',
      companions: 'brine_abyssal_spray'
    }
  },
  {
    id: 'forge_wobble_emperor',
    name: 'King Wobble — Penguin Sovereign',
    entityClass: 'BOSS',
    archetype: 'humanoid_heavy',
    stanceId: 'heavy_corsair',
    paletteId: 'emperor_penguin',
    paletteOverrides: {},
    scale: 0.96,
    proportions: { height: 0.90, shoulders: 1.14, waist: 1.20, headScale: 1.08, limbLen: 0.92 },
    partTweaks: {},
    energyTether: { route: 'none', energyType: 'harmonic_gold', style: 'taut_filament', intensity: 0.45 },
    bodyOverlayFx: { type: 'none', energyType: 'match_glow', layerPass: 'wrap', intensity: 0.45 },
    asciiStyle: { ...DEFAULT_ASCII_STYLE },
    parts: {
      head: 'penguin_monarch',
      hair: 'none',
      headgear: 'banan_5pt_crown',
      collar: 'wobble_ermine_collar',
      torso: 'wobble_penguin_coat',
      shoulders: 'brine_gold_epaulettes',
      waist: 'conductor_gold_cummerbund',
      legs: 'wobble_penguin_legs',
      arms: 'wobble_greatcoat_flippers',
      backProp: 'brine_admiral_cape_coat',
      weaponR: 'wobble_barrel_mallet',
      weaponL: 'none',
      aura: 'none',
      companions: 'none'
    }
  },
  {
    id: 'forge_honeybear_brawler',
    name: 'Honey Bear — Ursine Brawler',
    entityClass: 'BOSS',
    archetype: 'humanoid_heavy',
    stanceId: 'heavy_corsair',
    paletteId: 'grizzly_honey',
    paletteOverrides: {},
    scale: 0.98,
    proportions: { height: 0.94, shoulders: 1.18, waist: 1.24, headScale: 1.06, limbLen: 0.94 },
    partTweaks: {},
    energyTether: { route: 'none', energyType: 'venom_amber', style: 'arcing_stream', intensity: 0.50 },
    bodyOverlayFx: { type: 'venom_haze', energyType: 'venom_amber', layerPass: 'wrap', intensity: 0.42 },
    asciiStyle: { ...DEFAULT_ASCII_STYLE },
    parts: {
      head: 'grizzly_head',
      hair: 'none',
      headgear: 'none',
      collar: 'wolf_fur_ruff',
      torso: 'bear_red_chest_armor',
      shoulders: 'bear_studded_pads',
      waist: 'bear_honey_belt',
      legs: 'brine_sea_boots',
      arms: 'bear_grizzly_paws',
      backProp: 'honey_pot_backpack',
      weaponR: 'bear_honeypot_hammer',
      weaponL: 'none',
      aura: 'hive_sparks',
      companions: 'none'
    }
  },
  {
    id: 'forge_sugarplum_witch',
    name: 'Sugar Plum Fairy',
    entityClass: 'BOSS',
    archetype: 'humanoid_regal',
    stanceId: 'regal_sovereign',
    paletteId: 'plum_gothic',
    paletteOverrides: {},
    scale: 1.0,
    proportions: { ...DEFAULT_PROPORTIONS },
    partTweaks: {},
    energyTether: { route: 'chest_to_weapon_r', energyType: 'void_violet', style: 'spiral_conduit', intensity: 0.55 },
    bodyOverlayFx: { type: 'astral_starlight', energyType: 'void_violet', layerPass: 'wrap', intensity: 0.48 },
    asciiStyle: { ...DEFAULT_ASCII_STYLE },
    parts: {
      head: 'princess_radiant',
      hair: 'plum_gothic_locks',
      headgear: 'witch_wide_hat',
      collar: 'bare_choker',
      torso: 'frost_empress_robe',
      shoulders: 'banan_royal_puffs',
      waist: 'frost_cryo_sash',
      legs: 'banan_pleated_ballgown',
      arms: 'frost_cryo_sleeves',
      backProp: 'sugarplum_swallowtail_wings',
      weaponR: 'sugar_star_wand',
      weaponL: 'none',
      aura: 'harmonic_runes',
      companions: 'none'
    }
  },
  {
    id: 'forge_librarian_sage',
    name: 'Librarian — Arch-Sage',
    entityClass: 'BOSS',
    archetype: 'humanoid_regal',
    stanceId: 'regal_sovereign',
    paletteId: 'sage_library',
    paletteOverrides: {},
    scale: 1.0,
    proportions: { ...DEFAULT_PROPORTIONS },
    partTweaks: {},
    energyTether: { route: 'chest_to_hand_l', energyType: 'cryo_frost', style: 'arcing_stream', intensity: 0.60 },
    bodyOverlayFx: { type: 'golden_notes', energyType: 'cryo_frost', layerPass: 'wrap', intensity: 0.46 },
    asciiStyle: { ...DEFAULT_ASCII_STYLE },
    parts: {
      head: 'sage_spectacles',
      hair: 'none',
      headgear: 'sage_pointed_hood',
      collar: 'armored_gorget',
      torso: 'frost_empress_robe',
      shoulders: 'isoka_tailored_caps',
      waist: 'conductor_gold_cummerbund',
      legs: 'oracle_draped_robe',
      arms: 'conductor_gold_cuff_gloves',
      backProp: 'librarian_swirl_pages',
      weaponR: 'librarian_quill_wand',
      weaponL: 'librarian_open_book',
      aura: 'frost_crystals',
      companions: 'none'
    }
  },
  {
    id: 'forge_starweaver_astral',
    name: 'Starweaver — Cosmic Oracle',
    entityClass: 'BOSS',
    archetype: 'humanoid_regal',
    stanceId: 'regal_sovereign',
    paletteId: 'astral_weave',
    paletteOverrides: {},
    scale: 1.0,
    proportions: { ...DEFAULT_PROPORTIONS },
    partTweaks: {},
    energyTether: { route: 'chest_to_hand_l', energyType: 'harmonic_gold', style: 'spiral_conduit', intensity: 0.62 },
    bodyOverlayFx: { type: 'astral_starlight', energyType: 'harmonic_gold', layerPass: 'wrap', intensity: 0.56 },
    asciiStyle: { ...DEFAULT_ASCII_STYLE },
    parts: {
      head: 'star_slit_cowl',
      hair: 'none',
      headgear: 'star_celestial_halo',
      collar: 'armored_gorget',
      torso: 'frost_empress_robe',
      shoulders: 'banan_royal_puffs',
      waist: 'star_astrolabe_rings',
      legs: 'oracle_draped_robe',
      arms: 'conductor_gold_cuff_gloves',
      backProp: 'starweaver_cosmic_cloak',
      weaponR: 'none',
      weaponL: 'starweaver_sun_staff',
      aura: 'harmonic_runes',
      companions: 'none'
    }
  },
  {
    id: 'forge_indie_adventurer',
    name: 'Indie Jones — Relic Hunter',
    entityClass: 'BOSS',
    archetype: 'humanoid_athletic',
    stanceId: 'acrobat_duelist',
    paletteId: 'frontier_leather',
    paletteOverrides: {},
    scale: 1.0,
    proportions: { ...DEFAULT_PROPORTIONS },
    partTweaks: {},
    energyTether: { route: 'none', energyType: 'solar_flame', style: 'taut_filament', intensity: 0.45 },
    bodyOverlayFx: { type: 'none', energyType: 'match_glow', layerPass: 'wrap', intensity: 0.45 },
    asciiStyle: { ...DEFAULT_ASCII_STYLE },
    parts: {
      head: 'duelist_sharp',
      hair: 'none',
      headgear: 'indie_fedora',
      collar: 'ronin_kimono_v_lapel',
      torso: 'indie_duster_jacket',
      shoulders: 'isoka_tailored_caps',
      waist: 'isoka_diamond_belt',
      legs: 'indie_duster_legs',
      arms: 'isoka_bicep_bracers',
      backProp: 'none',
      weaponR: 'indie_coiled_whip',
      weaponL: 'none',
      aura: 'none',
      companions: 'none'
    }
  },
  {
    id: 'forge_sora_gateguard',
    name: 'Sora — Gateguard',
    entityClass: 'BOSS',
    archetype: 'humanoid_athletic',
    stanceId: 'samurai_ready',
    paletteId: 'keyblade_hero',
    paletteOverrides: {},
    scale: 0.96,
    proportions: { height: 0.94, shoulders: 0.98, waist: 0.96, headScale: 1.08, limbLen: 0.96 },
    partTweaks: {},
    energyTether: { route: 'chest_to_weapon_r', energyType: 'cryo_frost', style: 'arcing_stream', intensity: 0.52 },
    bodyOverlayFx: { type: 'astral_starlight', energyType: 'cryo_frost', layerPass: 'wrap', intensity: 0.44 },
    asciiStyle: { ...DEFAULT_ASCII_STYLE },
    parts: {
      head: 'duelist_sharp',
      hair: 'sora_spiky_brown',
      headgear: 'none',
      collar: 'sora_hood_collar',
      torso: 'sora_open_hoodie',
      shoulders: 'isoka_tailored_caps',
      waist: 'sora_pouch_belt',
      legs: 'sora_red_shorts_shoes',
      arms: 'isoka_bicep_bracers',
      backProp: 'none',
      weaponR: 'sora_kingdom_keyblade',
      weaponL: 'none',
      aura: 'frost_crystals',
      companions: 'none'
    }
  }
];

/* ============================================================================
 * BENCHMARK ORGANIC GEOMETRY HELPERS (Ported from lina_solar_blade_3d.mjs)
 * ============================================================================ */

export function createCurlingFlameStrandGeo(length, baseRadius, ampX = 0.08, ampZ = 0.06, curls = 1.6, phase = 0.0, segsY = 12, segsR = 6) {
  const geo = new THREE.BufferGeometry();
  const pos = [];
  const idx = [];
  for (let iy = 0; iy <= segsY; iy++) {
    const t = iy / segsY;
    const y = t * length;
    const cx = Math.sin(t * Math.PI * curls + phase) * ampX * Math.pow(t, 0.80);
    const cz = Math.cos(t * Math.PI * curls * 0.82 + phase * 0.7) * ampZ * Math.pow(t, 0.85) - ampZ * 0.35 * t;
    const bulb = Math.sin(Math.min(1, t * 2.4) * Math.PI * 0.5);
    const taper = Math.pow(1 - t, 1.28);
    const r = Math.max(0.005, baseRadius * (0.35 + 0.72 * bulb) * taper);
    for (let ir = 0; ir <= segsR; ir++) {
      const a = (ir / segsR) * Math.PI * 2;
      pos.push(cx + Math.cos(a) * r, y, cz + Math.sin(a) * r * 0.85);
    }
  }
  for (let iy = 0; iy < segsY; iy++) {
    for (let ir = 0; ir < segsR; ir++) {
      const a = iy * (segsR + 1) + ir;
      const b = a + 1;
      const c = a + (segsR + 1);
      const d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  }
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

export function createRipplingFlameCurtainGeo(widthFn, curveZFn, curveXFn, height, waveCount = 3.0, waveAmp = 0.14, segsY = 10, segsX = 8, archDepth = -0.075) {
  const geo = new THREE.BufferGeometry();
  const pos = [];
  const idx = [];
  for (let iy = 0; iy <= segsY; iy++) {
    const v = iy / segsY;
    const w = widthFn(v);
    const cz = curveZFn(v);
    const cx = curveXFn(v);
    for (let ix = 0; ix <= segsX; ix++) {
      const u = ix / segsX;
      const hemScallop = Math.pow(v, 1.8) * Math.sin(u * Math.PI * waveCount) * waveAmp;
      const sideFlutter = Math.sin(v * Math.PI * 2.5 + u * Math.PI) * 0.035 * v;
      const y = -v * height + hemScallop;
      const lx = (u - 0.5) * w + sideFlutter;
      const arch = Math.cos((u - 0.5) * Math.PI) * archDepth + Math.sin(u * Math.PI * waveCount + v * 3.2) * 0.028 * v;
      pos.push(cx + lx, y, cz + arch);
    }
  }
  for (let iy = 0; iy < segsY; iy++) {
    for (let ix = 0; ix < segsX; ix++) {
      const a = iy * (segsX + 1) + ix;
      const b = a + 1;
      const c = a + (segsX + 1);
      const d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  }
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

export function createFlameWingPlumeGeo(len, width, sgn, curl = 0.08, thick = 0.022) {
  const pts = [
    [0, 0],
    [sgn * width * 0.48, -len * 0.16],
    [sgn * width * 0.58, -len * 0.44],
    [sgn * (width * 0.36 + curl * 0.45), -len * 0.76],
    [sgn * curl, -len],
    [sgn * (-width * 0.26 + curl * 0.25), -len * 0.78],
    [sgn * -width * 0.46, -len * 0.46],
    [sgn * -width * 0.38, -len * 0.16]
  ];
  return createExtrudedGeo(pts, thick, 0.005);
}

/* ============================================================================
 * COLOR, MATERIAL & RECIPE NORMALIZATION (FULL v4.0 BACKWARD COMPATIBILITY)
 * ============================================================================ */

function clampNum(v, lo, hi, fallback) {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(lo, Math.min(hi, n));
}

function shadeHex(hex, factor) {
  const [r, g, b] = hexToRgb(hex);
  const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));
  const nr = factor >= 1 ? clamp(r + (255 - r) * (factor - 1)) : clamp(r * factor);
  const ng = factor >= 1 ? clamp(g + (255 - g) * (factor - 1)) : clamp(g * factor);
  const nb = factor >= 1 ? clamp(b + (255 - b) * (factor - 1)) : clamp(b * factor);
  return `#${nr.toString(16).padStart(2, '0')}${ng.toString(16).padStart(2, '0')}${nb.toString(16).padStart(2, '0')}`;
}

export function resolveRecipeMaterials(recipe) {
  const base = PALETTE_PRESETS[recipe?.paletteId] || PALETTE_PRESETS.crimson_pyre;
  const ov = recipe?.paletteOverrides || {};
  const primary = ov.primary || base.primary;
  const secondary = ov.secondary || base.secondary;
  const accent = ov.accent || base.accent;
  const skin = ov.skin || base.skin;
  const glow = ov.glow || base.glow;
  const metal = ov.metal || base.metal || accent;
  const hair = ov.hair || base.hair || '#f8fafc';

  return {
    accentHex: accent,
    glowHex: glow,
    primaryHex: primary,
    skin:         { baseHex: skin, shadowHex: shadeHex(skin, 0.68), hiHex: shadeHex(skin, 1.20), bank: 'skin' },
    skinBright:   { baseHex: shadeHex(skin, 1.08), shadowHex: shadeHex(skin, 0.72), hiHex: '#fff3e8', bank: 'skin' },
    cloth:        { baseHex: primary, shadowHex: shadeHex(primary, 0.44), hiHex: shadeHex(primary, 1.28), accentHex: accent, bank: 'cloth', detailPattern: base.detailPattern },
    clothCrimson: { baseHex: primary, shadowHex: shadeHex(primary, 0.42), hiHex: shadeHex(primary, 1.24), accentHex: accent, bank: 'cloth', detailPattern: 'skirt_flames' },
    darkCloth:    { baseHex: secondary, shadowHex: shadeHex(secondary, 0.45), hiHex: shadeHex(secondary, 1.38), accentHex: accent, bank: 'dark' },
    ivory:        { baseHex: '#f4f0e8', shadowHex: '#9aa4b8', hiHex: '#ffffff', bank: 'cloth' },
    armor:        { baseHex: primary, shadowHex: shadeHex(primary, 0.42), hiHex: shadeHex(primary, 1.30), accentHex: accent, bank: 'armor', detailPattern: 'filigree' },
    darkArmor:    { baseHex: secondary, shadowHex: shadeHex(secondary, 0.40), hiHex: shadeHex(metal, 1.05), accentHex: accent, bank: 'armor', detailPattern: 'filigree' },
    metal:        { baseHex: metal, shadowHex: shadeHex(metal, 0.46), hiHex: '#ffffff', accentHex: accent, bank: 'metal', detailPattern: 'blade_runes' },
    gold:         { baseHex: accent, shadowHex: shadeHex(accent, 0.50), hiHex: '#fef9c3', bank: 'gold' },
    redArmor:     { baseHex: '#dc2626', shadowHex: '#7f1d1d', hiHex: '#f87171', accentHex: accent, bank: 'armor', detailPattern: 'filigree' },
    redCloth:     { baseHex: '#b91c1c', shadowHex: '#5c0f0f', hiHex: '#ef4444', accentHex: accent, bank: 'cloth', detailPattern: 'pleats' },
    hair:         { baseHex: hair, shadowHex: shadeHex(hair, 0.48), hiHex: shadeHex(hair, 1.35), accentHex: accent, bank: 'hair', detailPattern: 'hair_waves' },
    hairDeep:     { baseHex: shadeHex(hair, 0.78), shadowHex: shadeHex(hair, 0.38), hiHex: hair, accentHex: accent, bank: 'hair', detailPattern: 'hair_waves' },
    glow:         { baseHex: glow, shadowHex: primary, hiHex: '#ffffff', bank: 'glow', emissive: true },
    ruby:         { baseHex: '#f43f5e', shadowHex: '#9f1239', hiHex: '#ffe4e6', bank: 'glow', emissive: true },
    flame:        { baseHex: recipe?.paletteId === 'crimson_pyre' ? '#fb923c' : shadeHex(glow, 1.12), shadowHex: recipe?.paletteId === 'crimson_pyre' ? '#ea580c' : shadeHex(glow, 0.78), hiHex: '#fef9c3', accentHex: '#ffffff', bank: 'flame', detailPattern: 'wing_flame', emissive: true },
    flameBright:  { baseHex: glow, shadowHex: recipe?.paletteId === 'crimson_pyre' ? '#dc2626' : primary, hiHex: '#fde047', accentHex: '#fef9c3', bank: 'flame', detailPattern: 'wing_flame', emissive: true },
    livingFlame:  { baseHex: glow, shadowHex: recipe?.paletteId === 'crimson_pyre' ? '#b91c1c' : shadeHex(primary, 0.78), hiHex: '#fef08a', accentHex: '#ffffff', bank: 'flame', detailPattern: 'living_flame', emissive: true },
    flameDeep:    { baseHex: primary, shadowHex: shadeHex(primary, 0.56), hiHex: glow, accentHex: '#fde047', bank: 'flame', detailPattern: 'living_flame', emissive: true },
    chitin:       { baseHex: primary, shadowHex: shadeHex(secondary, 0.50), hiHex: accent, bank: 'chitin' },
    wing:         { baseHex: glow, shadowHex: primary, hiHex: '#ffffff', bank: 'wing', emissive: true }
  };
}

const LEGACY_PART_MAP = {
  head: {
    sculpted_human: 'princess_radiant',
    phantom_mask: 'phantom_half_mask',
    crowned_skull: 'revenant_skull',
    wolf_snout: 'wolf_beast',
    wasp_mandible: 'wasp_royal'
  },
  torso: {
    tailored_vest: 'isoka_split_vest',
    royal_flame_gown: 'lina_sweetheart_bodice',
    ice_empress_robe: 'frost_empress_robe',
    samurai_haori: 'ronin_samurai_kimono',
    admiral_greatcoat: 'brine_muscular_chest',
    maestro_tailcoat: 'conductor_tuxedo',
    chitin_thorax: 'vespa_banded_thorax',
    wolf_pelt_chest: 'brine_muscular_chest'
  },
  arms: {
    athletic_bracers: 'isoka_bicep_bracers',
    regal_sleeves: 'lina_bare_gold_bracers',
    armored_kote: 'ronin_kimono_sleeves',
    iron_brawler_gauntlet: 'brine_iron_brawler_fist',
    chitin_claws: 'vespa_chitin_claws'
  },
  legs: {
    fitted_trousers: 'isoka_tuxedo_trousers',
    flared_flame_skirt: 'lina_rippling_flame_skirt',
    glacial_robe_hem: 'frost_split_gown',
    hakama_greaves: 'ronin_hakama_kyahan',
    admiral_boots: 'brine_sea_boots',
    wasp_abdomen_stinger: 'vespa_banded_abdomen',
    quadruped_legs: 'brine_sea_boots'
  },
  backProp: {
    flame_demon_wings: 'lina_demon_flame_wings',
    ice_angel_wings: 'frost_ice_angel_wings',
    royal_cape: 'conductor_jojo_cape',
    insect_quad_wings: 'vespa_quad_wings',
    twin_katana_scabbard: 'twin_katana_scabbards'
  },
  weaponR: {
    solar_greatsword: 'lina_royal_solar_blade',
    glacial_staff: 'glacial_spire_staff',
    katana_blade: 'ronin_curved_katana',
    sea_anchor: 'abyssal_sea_anchor',
    maestro_baton: 'conductor_maestro_baton',
    razor_ace_card: 'isoka_razor_ace',
    royal_stinger_lance: 'vespa_stinger_lance'
  },
  weaponL: {
    fanned_card_deck: 'isoka_five_card_fan',
    solar_cast_orb: 'lina_solar_orb',
    transverse_flute: 'conductor_transverse_flute',
    yumi_longbow: 'ronin_yumi_bow',
    arcane_tome: 'arcane_grimoire'
  }
};

export function normalizeModularRecipe(raw) {
  const base = DEFAULT_FORGE_RECIPES[0];
  const r = raw && typeof raw === 'object' ? raw : {};
  const archId = ARCHETYPES[r.archetype] ? r.archetype : base.archetype;
  const arch = ARCHETYPES[archId];
  const paletteId = PALETTE_PRESETS[r.paletteId] ? r.paletteId : base.paletteId;
  const stanceId = STANCE_PRESETS.some((s) => s.id === r.stanceId) ? r.stanceId : arch.defaultStance;

  const rawParts = r.parts || {};
  const outParts = {};

  // Handle legacy v4.0 hairOrHelm migration
  let migratedHair = rawParts.hair;
  let migratedHeadgear = rawParts.headgear;
  if (rawParts.hairOrHelm && !migratedHair && !migratedHeadgear) {
    const h = rawParts.hairOrHelm;
    if (h === 'crimson_spikes') { migratedHair = 'isoka_crimson_spikes'; migratedHeadgear = 'none'; }
    else if (h === 'flowing_royal_waves') { migratedHair = 'frost_flowing_waves'; migratedHeadgear = 'none'; }
    else if (h === 'ronin_straw_kasa') { migratedHair = 'ronin_topknot_ponytail'; migratedHeadgear = 'ronin_bamboo_kasa'; }
    else if (h === 'pirate_tricorn') { migratedHair = 'corsair_bandana'; migratedHeadgear = 'admiral_tricorn'; }
    else if (h === 'frost_tiara') { migratedHair = 'frost_flowing_waves'; migratedHeadgear = 'frost_crystal_diadem'; }
    else if (h === 'flame_diadem') { migratedHair = 'lina_living_flame'; migratedHeadgear = 'lina_gold_tiara'; }
    else if (h === 'conductor_plume') { migratedHair = 'conductor_blonde_mane'; migratedHeadgear = 'maestro_crest'; }
    else { migratedHair = 'none'; migratedHeadgear = 'none'; }
  }

  for (const slot of MODULAR_SLOT_ORDER) {
    const catalog = MODULAR_PART_CATALOG[slot];
    let val = slot === 'hair' ? migratedHair : (slot === 'headgear' ? migratedHeadgear : rawParts[slot]);
    if (val && LEGACY_PART_MAP[slot]?.[val]) val = LEGACY_PART_MAP[slot][val];
    if (!val || !catalog.some((i) => i.id === val)) {
      val = slot === 'companions' ? 'none' : (base.parts[slot] || catalog[0].id);
    }
    outParts[slot] = val;
  }

  const rawProp = r.proportions || {};
  const proportions = {
    height:    clampNum(rawProp.height,    0.82, 1.18, 1.0),
    shoulders: clampNum(rawProp.shoulders, 0.78, 1.30, 1.0),
    waist:     clampNum(rawProp.waist,     0.75, 1.30, 1.0),
    headScale: clampNum(rawProp.headScale, 0.78, 1.20, 1.0),
    limbLen:   clampNum(rawProp.limbLen,   0.84, 1.20, 1.0)
  };

  const partTweaks = {};
  if (r.partTweaks && typeof r.partTweaks === 'object') {
    for (const slot of MODULAR_SLOT_ORDER) {
      const tw = r.partTweaks[slot];
      if (!tw || typeof tw !== 'object') continue;
      const clean = {};
      if (tw.scale !== undefined)   clean.scale   = clampNum(tw.scale,   0.65, 1.45, 1.0);
      if (tw.offsetY !== undefined) clean.offsetY = clampNum(tw.offsetY, -0.25, 0.25, 0.0);
      if (tw.offsetZ !== undefined) clean.offsetZ = clampNum(tw.offsetZ, -0.25, 0.25, 0.0);
      if (tw.spread !== undefined)  clean.spread  = clampNum(tw.spread,  -0.20, 0.25, 0.0);
      if (typeof tw.tintHex === 'string' && /^#[0-9a-fA-F]{6}$/.test(tw.tintHex)) clean.tintHex = tw.tintHex;
      if (Object.keys(clean).length > 0) partTweaks[slot] = clean;
    }
  }

  const rawTether = r.energyTether || {};
  const energyTether = {
    route: ENERGY_TETHER_ROUTES.some((x) => x.id === rawTether.route) ? rawTether.route : DEFAULT_ENERGY_TETHER.route,
    energyType: ENERGY_TYPES[rawTether.energyType] ? rawTether.energyType : DEFAULT_ENERGY_TETHER.energyType,
    style: ENERGY_TETHER_STYLES.some((x) => x.id === rawTether.style) ? rawTether.style : DEFAULT_ENERGY_TETHER.style,
    intensity: clampNum(rawTether.intensity, 0.20, 1.0, DEFAULT_ENERGY_TETHER.intensity)
  };

  const rawOverlay = r.bodyOverlayFx || {};
  const bodyOverlayFx = {
    type: BODY_OVERLAY_CATALOG.some((x) => x.id === rawOverlay.type) ? rawOverlay.type : DEFAULT_BODY_OVERLAY.type,
    energyType: (rawOverlay.energyType === 'match_glow' || ENERGY_TYPES[rawOverlay.energyType]) ? rawOverlay.energyType : DEFAULT_BODY_OVERLAY.energyType,
    layerPass: BODY_OVERLAY_PASSES.some((x) => x.id === rawOverlay.layerPass) ? rawOverlay.layerPass : DEFAULT_BODY_OVERLAY.layerPass,
    intensity: clampNum(rawOverlay.intensity, 0.20, 1.0, DEFAULT_BODY_OVERLAY.intensity)
  };

  const rawAscii = r.asciiStyle || {};
  const asciiStyle = {
    ramp: ASCII_RAMP_PRESETS[rawAscii.ramp] ? rawAscii.ramp : DEFAULT_ASCII_STYLE.ramp,
    contrast: clampNum(rawAscii.contrast, 0.65, 1.55, DEFAULT_ASCII_STYLE.contrast),
    brightness: clampNum(rawAscii.brightness, 0.70, 1.40, DEFAULT_ASCII_STYLE.brightness),
    saturation: clampNum(rawAscii.saturation, 0.40, 1.60, DEFAULT_ASCII_STYLE.saturation),
    outlineInk: clampNum(rawAscii.outlineInk, 0.0, 1.0, DEFAULT_ASCII_STYLE.outlineInk)
  };

  const allowedRoles = new Set(['BOSS', 'MINI_BOSS', 'MOB', 'NPC']);
  const entityClass = allowedRoles.has(r.entityClass) ? r.entityClass : 'BOSS';

  return {
    id: r.id || base.id,
    name: r.name || base.name,
    entityClass,
    archetype: archId,
    stanceId,
    paletteId,
    paletteOverrides: { ...(r.paletteOverrides || {}) },
    scale: clampNum(r.scale, 0.70, 1.35, 1.0),
    proportions,
    partTweaks,
    energyTether,
    bodyOverlayFx,
    asciiStyle,
    parts: outParts
  };
}

function applySlotTintAndTweaks(slotNodes, tweak) {
  if (!tweak || !slotNodes || slotNodes.length === 0) return;
  const sc = clampNum(tweak.scale, 0.65, 1.45, 1.0);
  const oy = clampNum(tweak.offsetY, -0.25, 0.25, 0.0);
  const oz = clampNum(tweak.offsetZ, -0.25, 0.25, 0.0);
  const sp = clampNum(tweak.spread, -0.20, 0.25, 0.0);
  const tintHex = typeof tweak.tintHex === 'string' && /^#[0-9a-fA-F]{6}$/.test(tweak.tintHex) ? tweak.tintHex : null;
  const tintBase = tintHex ? hexToRgb(tintHex) : null;
  const tintShadow = tintHex ? hexToRgb(shadeHex(tintHex, 0.44)) : null;
  const tintHi = tintHex ? hexToRgb(shadeHex(tintHex, 1.30)) : null;

  for (const entry of slotNodes) {
    const obj = entry.node || entry;
    const sgn = entry.sgn || 0;
    if (sc !== 1.0) obj.scale.multiplyScalar(sc);
    if (oy !== 0.0) obj.position.y += oy;
    if (oz !== 0.0) obj.position.z += oz;
    if (sp !== 0.0 && sgn !== 0) obj.position.x += sgn * sp;
    if (tintBase) {
      obj.traverse((ch) => {
        if (!ch.isMesh || !ch.userData?.baseRgb) return;
        // Preserve bright eye glints / rubies if specifically marked emissive eye
        if (ch.userData.forceGlyph === '@') return;
        ch.userData.baseRgb = tintBase.slice();
        ch.userData.shadowRgb = tintShadow.slice();
        ch.userData.hiRgb = tintHi.slice();
        if (ch.material?.color) ch.material.color.set(tintHex);
      });
    }
  }
}

/* ============================================================================
 * 13 BENCHMARK-GRADE MODULAR PART BUILDERS
 * ============================================================================ */

function makeSlotGroup(parent, name, sgn = 0, tracker = null) {
  const g = new THREE.Group();
  g.name = name;
  parent.add(g);
  if (tracker) tracker.push({ node: g, sgn });
  return g;
}

// 1. HEAD (FACE & MASK)
function attachHeadPart(rig, headId, mats, headScale, tracker) {
  const grp = makeSlotGroup(rig.bones.head, 'slot_head', 0, tracker);
  if (headId === 'samurai_shadowed') {
    buildSculptedHeadParts(grp, mats.skin, mats.glow, 'FORGE_RONIN', headScale);
    const browShadow = makePartMesh(new THREE.BoxGeometry(0.175 * headScale / 0.8, 0.030 * headScale / 0.8, 0.060 * headScale / 0.8), mats.darkCloth, 'MOD_RONIN_BROW');
    browShadow.position.set(0, 0.158 * headScale / 0.8, 0.118 * headScale / 0.8);
    grp.add(browShadow);
    for (const sgn of [-1, 1]) {
      const glint = makePartMesh(new THREE.BoxGeometry(0.044 * headScale / 0.8, 0.016 * headScale / 0.8, 0.022 * headScale / 0.8), mats.glow, `MOD_RONIN_GLINT_${sgn < 0 ? 'R' : 'L'}`, { forceGlyph: '@' });
      glint.position.set(sgn * 0.046 * headScale / 0.8, 0.136 * headScale / 0.8, 0.138 * headScale / 0.8);
      glint.rotation.z = -sgn * 0.14;
      grp.add(glint);
    }
  } else if (headId === 'phantom_half_mask') {
    const sc = headScale / 0.85;
    buildSculptedHeadParts(grp, mats.skinBright, mats.glow, 'FORGE_COND', headScale);
    const halfMask = makePartMesh(
      new THREE.SphereGeometry(0.124 * sc, 14, 10, -Math.PI * 0.56, Math.PI * 0.62, Math.PI * 0.16, Math.PI * 0.48),
      mats.ivory, 'MOD_COND_HALF_MASK'
    );
    halfMask.position.set(-0.012 * sc, 0.122 * sc, 0.026 * sc);
    halfMask.rotation.y = Math.PI * 0.5;
    grp.add(halfMask);
    const maskSweep = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.102 * sc, 0.165 * sc, 0.072 * sc),
      new THREE.Vector3(-0.088 * sc, 0.095 * sc, 0.114 * sc),
      new THREE.Vector3(-0.034 * sc, 0.066 * sc, 0.128 * sc),
      new THREE.Vector3( 0.018 * sc, 0.098 * sc, 0.124 * sc)
    ]);
    grp.add(makePartMesh(new THREE.TubeGeometry(maskSweep, 12, 0.024 * sc, 7, false), mats.ivory, 'MOD_COND_MASK_CHEEK'));
    const sadBrow = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.012 * sc, 0.168 * sc, 0.126 * sc),
      new THREE.Vector3(-0.052 * sc, 0.156 * sc, 0.124 * sc),
      new THREE.Vector3(-0.092 * sc, 0.136 * sc, 0.104 * sc)
    ]);
    grp.add(makePartMesh(new THREE.TubeGeometry(sadBrow, 8, 0.010 * sc, 5, false), mats.darkCloth, 'MOD_COND_SAD_BROW'));
    const tear = makePartMesh(new THREE.ConeGeometry(0.012 * sc, 0.044 * sc, 5), mats.glow, 'MOD_COND_SAD_TEAR');
    tear.position.set(-0.056 * sc, 0.104 * sc, 0.126 * sc);
    tear.rotation.z = 0.14;
    grp.add(tear);
  } else if (headId === 'corsair_mustache') {
    const sc = headScale / 0.92;
    buildSculptedHeadParts(grp, mats.skin, mats.glow, 'FORGE_BRINE', headScale);
    for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
      const mCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.075 * sc, 0.155 * sc),
        new THREE.Vector3(sgn * 0.13 * sc, 0.075 * sc, 0.165 * sc),
        new THREE.Vector3(sgn * 0.25 * sc, 0.13 * sc, 0.14 * sc),
        new THREE.Vector3(sgn * 0.32 * sc, 0.23 * sc, 0.09 * sc)
      ]);
      grp.add(makePartMesh(new THREE.TubeGeometry(mCurve, 10, 0.042 * sc, 6, false), mats.ivory, `MOD_BRINE_MUSTACHE_${side}`));
    }
  } else if (headId === 'revenant_skull') {
    const craniumGeo = new THREE.SphereGeometry(0.14 * headScale, 12, 9);
    craniumGeo.scale(0.92, 1.08, 1.06);
    const cranium = makePartMesh(craniumGeo, mats.ivory, 'MOD_HEAD_SKULL');
    cranium.position.set(0, 0.15 * headScale, 0.01 * headScale);
    grp.add(cranium);
    const cheek = makePartMesh(new THREE.BoxGeometry(0.16 * headScale, 0.055 * headScale, 0.12 * headScale), mats.ivory, 'MOD_HEAD_SKULL_CHEEK');
    cheek.position.set(0, 0.095 * headScale, 0.06 * headScale);
    grp.add(cheek);
    const jaw = makePartMesh(new THREE.BoxGeometry(0.105 * headScale, 0.08 * headScale, 0.11 * headScale), mats.ivory, 'MOD_HEAD_SKULL_JAW');
    jaw.position.set(0, 0.038 * headScale, 0.052 * headScale);
    grp.add(jaw);
    for (const sgn of [-1, 1]) {
      const eye = makePartMesh(new THREE.SphereGeometry(0.032 * headScale, 6, 5), mats.glow, 'MOD_HEAD_EYE', { forceGlyph: '@' });
      eye.position.set(sgn * 0.052 * headScale, 0.15 * headScale, 0.132 * headScale);
      grp.add(eye);
    }
  } else if (headId === 'wolf_beast') {
    const cranium = makePartMesh(new THREE.SphereGeometry(0.15 * headScale, 10, 8), mats.hair, 'MOD_HEAD_WOLF');
    cranium.scale.set(0.95, 0.92, 1.15);
    cranium.position.set(0, 0.14 * headScale, 0.02 * headScale);
    grp.add(cranium);
    const snoutGeo = new THREE.ConeGeometry(0.085 * headScale, 0.24 * headScale, 7);
    snoutGeo.rotateX(Math.PI * 0.5);
    const snout = makePartMesh(snoutGeo, mats.hair, 'MOD_HEAD_WOLF_SNOUT');
    snout.position.set(0, 0.10 * headScale, 0.21 * headScale);
    grp.add(snout);
    for (const sgn of [-1, 1]) {
      const ear = makePartMesh(new THREE.ConeGeometry(0.05 * headScale, 0.19 * headScale, 5), mats.darkCloth, 'MOD_HEAD_WOLF_EAR');
      ear.position.set(sgn * 0.095 * headScale, 0.29 * headScale, -0.02 * headScale);
      ear.rotation.z = -sgn * 0.24;
      grp.add(ear);
      const eye = makePartMesh(new THREE.SphereGeometry(0.028 * headScale, 6, 5), mats.glow, 'MOD_HEAD_EYE', { forceGlyph: '@' });
      eye.position.set(sgn * 0.068 * headScale, 0.165 * headScale, 0.125 * headScale);
      grp.add(eye);
    }
  } else if (headId === 'wasp_royal') {
    const sc = headScale / 0.86;
    buildSculptedHeadParts(grp, mats.gold, mats.glow, 'FORGE_VESPA', headScale);
    for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
      const antCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sgn * 0.05 * sc, 0.22 * sc, 0.06 * sc),
        new THREE.Vector3(sgn * 0.14 * sc, 0.38 * sc, 0.14 * sc),
        new THREE.Vector3(sgn * 0.26 * sc, 0.42 * sc, 0.06 * sc)
      ]);
      grp.add(makePartMesh(new THREE.TubeGeometry(antCurve, 8, 0.018 * sc, 5, false), mats.darkCloth, `MOD_VESPA_ANT_${side}`));
    }
  } else if (headId === 'duelist_sharp') {
    buildSculptedHeadParts(grp, mats.skin, mats.gold, 'FORGE_ISOKA', headScale);
  } else if (headId === 'pip_radiant_orb_face') {
    const sc = headScale / 0.92;
    for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
      const sq = makePartMesh(new THREE.BoxGeometry(0.115 * sc, 0.036 * sc, 0.045 * sc), mats.darkCloth, `MOD_PIP_SQUINT_${side}`, { forceGlyph: '^' });
      sq.position.set(sgn * 0.135 * sc, 0.05 * sc, 0.39 * sc);
      sq.rotation.z = sgn * 0.28;
      grp.add(sq);
      const dot = makePartMesh(new THREE.SphereGeometry(0.030 * sc, 6, 5), mats.darkCloth, `MOD_PIP_DOT_${side}`);
      dot.position.set(sgn * 0.125 * sc, 0.025 * sc, 0.40 * sc);
      grp.add(dot);
      const cheek = makePartMesh(new THREE.SphereGeometry(0.048 * sc, 7, 5), mats.gold, `MOD_PIP_CHEEK_${side}`);
      cheek.scale.set(1.2, 0.7, 0.4);
      cheek.position.set(sgn * 0.21 * sc, -0.03 * sc, 0.36 * sc);
      grp.add(cheek);
      const glint = makePartMesh(new THREE.OctahedronGeometry(0.022 * sc, 0), mats.glow, `MOD_PIP_GLINT_${side}`, { forceGlyph: '@' });
      glint.position.set(sgn * 0.145 * sc, 0.065 * sc, 0.405 * sc);
      grp.add(glint);
    }
    const smile = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.14 * sc, -0.06 * sc, 0.39 * sc),
      new THREE.Vector3(-0.06 * sc, -0.105 * sc, 0.415 * sc),
      new THREE.Vector3(0.06 * sc, -0.105 * sc, 0.415 * sc),
      new THREE.Vector3(0.14 * sc, -0.06 * sc, 0.39 * sc)
    ]);
    grp.add(makePartMesh(new THREE.TubeGeometry(smile, 10, 0.018 * sc, 6, false), mats.darkCloth, 'MOD_PIP_SMILE'));
  } else if (headId === 'pop_shadow_orb_face') {
    const sc = headScale / 0.92;
    for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
      const eye = makePartMesh(
        createExtrudedGeo([[0, -0.03 * sc], [sgn * 0.14 * sc, 0.055 * sc], [sgn * 0.11 * sc, -0.045 * sc]], 0.035 * sc, 0.005),
        mats.glow, `MOD_POP_EYE_${side}`, { forceGlyph: '@' }
      );
      eye.position.set(sgn * 0.055 * sc, 0.03 * sc, 0.38 * sc);
      grp.add(eye);
      const brow = makePartMesh(new THREE.BoxGeometry(0.15 * sc, 0.024 * sc, 0.04 * sc), mats.darkCloth, `MOD_POP_BROW_${side}`);
      brow.position.set(sgn * 0.11 * sc, 0.095 * sc, 0.395 * sc);
      brow.rotation.z = sgn * 0.34;
      grp.add(brow);
      const scar = makePartMesh(new THREE.BoxGeometry(0.022 * sc, 0.09 * sc, 0.03 * sc), mats.ruby, `MOD_POP_SCAR_${side}`);
      scar.position.set(sgn * 0.22 * sc, -0.02 * sc, 0.355 * sc);
      scar.rotation.z = -sgn * 0.26;
      grp.add(scar);
    }
    const frown = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.15 * sc, -0.125 * sc, 0.385 * sc),
      new THREE.Vector3(-0.06 * sc, -0.082 * sc, 0.405 * sc),
      new THREE.Vector3(0.06 * sc, -0.082 * sc, 0.405 * sc),
      new THREE.Vector3(0.15 * sc, -0.125 * sc, 0.385 * sc)
    ]);
    grp.add(makePartMesh(new THREE.TubeGeometry(frown, 10, 0.020 * sc, 6, false), mats.glow, 'MOD_POP_FROWN'));
  } else if (headId === 'gargantua_sunken_crag') {
    const sc = headScale / 0.92;
    const headCrag = makePartMesh(new THREE.DodecahedronGeometry(0.18 * sc, 0), mats.darkArmor, 'MOD_GARG_SUNKEN_HEAD');
    headCrag.scale.set(1.08, 0.86, 0.98);
    headCrag.position.set(0, 0.08 * sc, 0.06 * sc);
    grp.add(headCrag);
    const brow = makePartMesh(new THREE.BoxGeometry(0.22 * sc, 0.065 * sc, 0.14 * sc), mats.armor, 'MOD_GARG_BROW_RIDGE');
    brow.position.set(0, 0.14 * sc, 0.13 * sc);
    grp.add(brow);
    const eyeHollow = makePartMesh(new THREE.BoxGeometry(0.16 * sc, 0.055 * sc, 0.08 * sc), mats.darkCloth, 'MOD_GARG_EYE_CREVICE');
    eyeHollow.position.set(0, 0.09 * sc, 0.14 * sc);
    grp.add(eyeHollow);
    const jaw = makePartMesh(new THREE.DodecahedronGeometry(0.12 * sc, 0), mats.armor, 'MOD_GARG_JAW');
    jaw.scale.set(1.2, 0.6, 0.9);
    jaw.position.set(0, 0.02 * sc, 0.11 * sc);
    grp.add(jaw);
    for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
      const eye = makePartMesh(new THREE.SphereGeometry(0.024 * sc, 6, 5), mats.glow, `MOD_GARG_EYE_${side}`, { forceGlyph: '@' });
      eye.position.set(sgn * 0.052 * sc, 0.09 * sc, 0.178 * sc);
      grp.add(eye);
      const cheek = makePartMesh(new THREE.DodecahedronGeometry(0.085 * sc, 0), mats.armor, `MOD_GARG_CHEEK_${side}`);
      cheek.position.set(sgn * 0.11 * sc, 0.07 * sc, 0.08 * sc);
      grp.add(cheek);
    }
  } else if (headId === 'dread_tvisor_helm') {
    const sc = headScale / 0.92;
    const dome = makePartMesh(new THREE.SphereGeometry(0.195 * sc, 12, 10), mats.armor, 'MOD_DREAD_DOME');
    dome.scale.set(1.04, 1.06, 1.10);
    dome.position.set(0, 0.14 * sc, 0.02 * sc);
    grp.add(dome);
    const chin = makePartMesh(new THREE.BoxGeometry(0.24 * sc, 0.12 * sc, 0.22 * sc), mats.darkCloth, 'MOD_DREAD_CHIN');
    chin.position.set(0, 0.05 * sc, 0.08 * sc);
    grp.add(chin);
    const visorH = makePartMesh(new THREE.BoxGeometry(0.21 * sc, 0.044 * sc, 0.06 * sc), mats.glow, 'MOD_DREAD_VISOR_H', { forceGlyph: '=' });
    visorH.position.set(0, 0.165 * sc, 0.195 * sc);
    grp.add(visorH);
    const visorV = makePartMesh(new THREE.BoxGeometry(0.048 * sc, 0.12 * sc, 0.06 * sc), mats.glow, 'MOD_DREAD_VISOR_V', { forceGlyph: '|' });
    visorV.position.set(0, 0.125 * sc, 0.198 * sc);
    grp.add(visorV);
    const crest = makePartMesh(new THREE.BoxGeometry(0.052 * sc, 0.10 * sc, 0.26 * sc), mats.metal, 'MOD_DREAD_HELM_CREST');
    crest.position.set(0, 0.30 * sc, 0.0);
    grp.add(crest);
    for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
      const ear = makePartMesh(new THREE.CylinderGeometry(0.055 * sc, 0.055 * sc, 0.06 * sc, 8), mats.metal, `MOD_DREAD_EAR_${side}`);
      ear.rotation.z = Math.PI * 0.5;
      ear.position.set(sgn * 0.195 * sc, 0.14 * sc, 0.01 * sc);
      grp.add(ear);
    }
  } else if (headId === 'oracle_hood_cowl') {
    const sc = headScale / 0.80;
    const cowl = makePartMesh(new THREE.SphereGeometry(0.145 * sc, 10, 8), mats.darkCloth, 'MOD_ORACLE_SHADOW');
    cowl.position.set(0, 0.12 * sc, 0.02 * sc);
    grp.add(cowl);
    const outerHood = makePartMesh(new THREE.SphereGeometry(0.165 * sc, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.72), mats.cloth, 'MOD_ORACLE_COWL_SHELL');
    outerHood.position.set(0, 0.14 * sc, -0.02 * sc);
    outerHood.rotation.x = -0.25;
    grp.add(outerHood);
    for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
      const eye = makePartMesh(new THREE.SphereGeometry(0.025 * sc, 7, 5), mats.glow, `MOD_ORACLE_EYE_${side}`, { forceGlyph: '@' });
      eye.position.set(sgn * 0.050 * sc, 0.13 * sc, 0.152 * sc);
      grp.add(eye);
    }
  } else if (headId === 'bark_antler_skull') {
    const sc = headScale / 0.92;
    const skull = makePartMesh(new THREE.DodecahedronGeometry(0.185 * sc, 0), mats.armor, 'MOD_THORN_SKULL');
    skull.scale.set(0.94, 1.18, 1.04);
    skull.position.set(0, 0.14 * sc, 0.02 * sc);
    grp.add(skull);
    const jaw = makePartMesh(new THREE.BoxGeometry(0.14 * sc, 0.09 * sc, 0.16 * sc), mats.darkCloth, 'MOD_THORN_JAW');
    jaw.position.set(0, 0.03 * sc, 0.06 * sc);
    grp.add(jaw);
    for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
      const eye = makePartMesh(new THREE.SphereGeometry(0.028 * sc, 7, 5), mats.glow, `MOD_THORN_EYE_${side}`, { forceGlyph: '@' });
      eye.position.set(sgn * 0.065 * sc, 0.155 * sc, 0.178 * sc);
      grp.add(eye);
      const beam = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sgn * 0.08 * sc, 0.26 * sc, 0),
        new THREE.Vector3(sgn * 0.26 * sc, 0.48 * sc, -0.04 * sc),
        new THREE.Vector3(sgn * 0.38 * sc, 0.72 * sc, 0.02 * sc),
        new THREE.Vector3(sgn * 0.32 * sc, 0.90 * sc, 0.06 * sc)
      ]);
      grp.add(makePartMesh(new THREE.TubeGeometry(beam, 12, 0.032 * sc, 6, false), mats.metal, `MOD_THORN_ANTLER_${side}`));
      for (let t = 0; t < 2; t++) {
        const tine = makePartMesh(new THREE.ConeGeometry(0.026 * sc, 0.24 * sc, 5), mats.metal, `MOD_THORN_TINE_${side}_${t}`);
        tine.position.set(sgn * (0.28 + t * 0.08) * sc, (0.56 + t * 0.18) * sc, 0.06 * sc);
        tine.rotation.z = -sgn * (0.45 - t * 0.25);
        tine.rotation.x = 0.28;
        grp.add(tine);
      }
    }
  } else if (headId === 'shark_greatwhite') {
    const sc = headScale / 0.92;
    const cranium = makePartMesh(new THREE.SphereGeometry(0.21 * sc, 12, 10), mats.chitin, 'MOD_LEV_HEAD');
    cranium.scale.set(1.06, 0.92, 1.25);
    cranium.position.set(0, 0.14 * sc, 0.06 * sc);
    grp.add(cranium);
    const snout = makePartMesh(new THREE.ConeGeometry(0.165 * sc, 0.36 * sc, 10), mats.chitin, 'MOD_LEV_SNOUT');
    snout.rotation.x = Math.PI * 0.46;
    snout.scale.set(1.08, 1.0, 0.68);
    snout.position.set(0, 0.19 * sc, 0.28 * sc);
    grp.add(snout);
    const lowerJaw = makePartMesh(new THREE.BoxGeometry(0.22 * sc, 0.075 * sc, 0.28 * sc), mats.skin, 'MOD_LEV_JAW');
    lowerJaw.position.set(0, 0.04 * sc, 0.20 * sc);
    lowerJaw.rotation.x = 0.18;
    grp.add(lowerJaw);
    for (let t = -2; t <= 2; t++) {
      const fang = makePartMesh(new THREE.ConeGeometry(0.020 * sc, 0.065 * sc, 4), mats.ivory, `MOD_LEV_FANG_${t + 2}`);
      fang.position.set(t * 0.042 * sc, 0.125 * sc, (0.32 - Math.abs(t) * 0.032) * sc);
      fang.rotation.x = Math.PI;
      grp.add(fang);
    }
    for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
      const eye = makePartMesh(new THREE.SphereGeometry(0.034 * sc, 7, 5), mats.glow, `MOD_LEV_EYE_${side}`, { forceGlyph: '@' });
      eye.position.set(sgn * 0.135 * sc, 0.19 * sc, 0.20 * sc);
      grp.add(eye);
    }
  } else if (headId === 'penguin_monarch') {
    const sc = headScale / 0.92;
    const head = makePartMesh(new THREE.SphereGeometry(0.22 * sc, 12, 10), mats.darkCloth, 'MOD_WOBBLE_HEAD');
    head.position.set(0, 0.16 * sc, 0.01 * sc);
    grp.add(head);
    for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
      const cheek = makePartMesh(new THREE.SphereGeometry(0.11 * sc, 8, 7), mats.ivory, `MOD_WOBBLE_CHEEK_${side}`);
      cheek.scale.set(0.85, 0.95, 0.65);
      cheek.position.set(sgn * 0.095 * sc, 0.14 * sc, 0.145 * sc);
      grp.add(cheek);
      const eye = makePartMesh(new THREE.SphereGeometry(0.024 * sc, 6, 5), mats.darkCloth, `MOD_WOBBLE_EYE_${side}`, { forceGlyph: '@' });
      eye.position.set(sgn * 0.09 * sc, 0.19 * sc, 0.205 * sc);
      grp.add(eye);
    }
    const beak = makePartMesh(new THREE.ConeGeometry(0.072 * sc, 0.22 * sc, 8), mats.glow, 'MOD_WOBBLE_BEAK');
    beak.rotation.x = Math.PI * 0.52;
    beak.position.set(0, 0.125 * sc, 0.26 * sc);
    grp.add(beak);
  } else if (headId === 'grizzly_head') {
    const sc = headScale / 0.92;
    const bearHead = makePartMesh(new THREE.SphereGeometry(0.24 * sc, 12, 10), mats.cloth, 'MOD_BEAR_HEAD');
    bearHead.scale.set(1.08, 0.96, 1.02);
    bearHead.position.set(0, 0.15 * sc, 0.02 * sc);
    grp.add(bearHead);
    const muzzle = makePartMesh(new THREE.SphereGeometry(0.125 * sc, 10, 8), mats.skin, 'MOD_BEAR_MUZZLE');
    muzzle.scale.set(1.0, 0.82, 1.16);
    muzzle.position.set(0, 0.10 * sc, 0.21 * sc);
    grp.add(muzzle);
    const nose = makePartMesh(new THREE.SphereGeometry(0.048 * sc, 8, 6), mats.darkCloth, 'MOD_BEAR_NOSE');
    nose.position.set(0, 0.14 * sc, 0.32 * sc);
    grp.add(nose);
    for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
      const ear = makePartMesh(new THREE.SphereGeometry(0.082 * sc, 8, 8), mats.cloth, `MOD_BEAR_EAR_${side}`);
      ear.scale.set(1.0, 1.0, 0.55);
      ear.position.set(sgn * 0.19 * sc, 0.34 * sc, -0.01 * sc);
      grp.add(ear);
      const eye = makePartMesh(new THREE.SphereGeometry(0.026 * sc, 7, 6), mats.darkCloth, `MOD_BEAR_EYE_${side}`, { forceGlyph: '@' });
      eye.position.set(sgn * 0.09 * sc, 0.21 * sc, 0.22 * sc);
      grp.add(eye);
    }
  } else if (headId === 'sage_spectacles') {
    const sc = headScale / 0.80;
    buildSculptedHeadParts(grp, mats.skin, mats.glow, 'FORGE_LIB', headScale);
    for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
      const lens = makePartMesh(new THREE.TorusGeometry(0.032 * sc, 0.008 * sc, 5, 12), mats.gold, `MOD_LIB_SPECTACLE_${side}`);
      lens.position.set(sgn * 0.048 * sc, 0.14 * sc, 0.148 * sc);
      grp.add(lens);
    }
    const bridge = makePartMesh(new THREE.BoxGeometry(0.04 * sc, 0.010 * sc, 0.012 * sc), mats.gold, 'MOD_LIB_GLASSES_BRIDGE');
    bridge.position.set(0, 0.145 * sc, 0.15 * sc);
    grp.add(bridge);
    const beard = makePartMesh(
      createCurvedPanelGeo((v) => 0.20 * (1 - v * 0.65) * sc, (v) => (0.12 - v * 0.02) * sc, () => 0, 0.44 * sc, 5, 3, 0.04 * sc),
      mats.hair, 'MOD_LIB_BEARD', { partLayer: 'HAIR' }
    );
    beard.position.set(0, 0.06 * sc, 0.04 * sc);
    grp.add(beard);
  } else if (headId === 'star_slit_cowl') {
    const sc = headScale / 0.80;
    const cowl = makePartMesh(new THREE.SphereGeometry(0.145 * sc, 10, 8), mats.darkCloth, 'MOD_STAR_VOID_COWL');
    cowl.position.set(0, 0.12 * sc, 0.02 * sc);
    grp.add(cowl);
    for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
      const eye = makePartMesh(new THREE.BoxGeometry(0.052 * sc, 0.018 * sc, 0.03 * sc), mats.glow, `MOD_STAR_SLIT_${side}`, { forceGlyph: '-' });
      eye.position.set(sgn * 0.048 * sc, 0.135 * sc, 0.155 * sc);
      eye.rotation.z = sgn * 0.16;
      grp.add(eye);
    }
  } else {
    // princess_radiant
    buildSculptedHeadParts(grp, mats.skinBright, mats.glow, 'FORGE_LINA', headScale);
  }
}

// 2. HAIR & BANGS
function attachHairPart(rig, hairId, mats, headScale, tracker) {
  if (hairId === 'none') return;
  const sc = headScale / 0.80;
  const headGrp = makeSlotGroup(rig.bones.head, 'slot_hair_head', 0, tracker);
  const rootGrp = makeSlotGroup(rig.bones.hair_root, 'slot_hair_root', 0, tracker);

  if (hairId === 'lina_living_flame') {
    const crownGeo = new THREE.SphereGeometry(0.144 * sc, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.58);
    crownGeo.scale(1.06, 0.98, 1.16);
    const crown = makePartMesh(crownGeo, mats.hair, 'MOD_LINA_HAIR_CROWN', { partLayer: 'HAIR' });
    crown.position.set(0, 0.148 * sc, -0.028 * sc);
    headGrp.add(crown);

    for (const sgn of [-1, 1]) {
      const bangsGeo = createCurvedPanelGeo(
        (v) => (0.072 + Math.sin(v * Math.PI) * 0.026 - v * 0.036) * sc,
        (v) => (-0.018 - v * 0.115) * sc,
        (v) => sgn * (0.118 + v * 0.105) * sc,
        0.34 * sc, 6, 4, 0.028 * sc
      );
      const bangs = makePartMesh(bangsGeo, mats.hair, `MOD_LINA_BANGS_${sgn < 0 ? 'R' : 'L'}`, { partLayer: 'HAIR' });
      bangs.position.set(sgn * 0.012 * sc, 0.210 * sc, -0.008 * sc);
      headGrp.add(bangs);
    }

    const flameSpecs = [
      { name: 'hair_ssj_center', x:  0.00, y: 0.20, z: -0.07, len: 0.54, r: 0.056, ax:  0.08, az: 0.06, curls: 1.85, ph: 0.2, rx: -1.55, ry:  0.00, rz:  0.00, sy: 0.42 },
      { name: 'hair_ssj_L',      x:  0.08, y: 0.18, z: -0.06, len: 0.50, r: 0.048, ax:  0.11, az: 0.06, curls: 1.65, ph: 1.1, rx: -1.48, ry: -0.22, rz: -0.42, sy: 0.44 },
      { name: 'hair_ssj_R',      x: -0.08, y: 0.18, z: -0.06, len: 0.50, r: 0.048, ax: -0.11, az: 0.06, curls: 1.65, ph: 2.3, rx: -1.48, ry:  0.22, rz:  0.42, sy: 0.44 },
      { name: 'hair_ssj_backL',  x:  0.11, y: 0.14, z: -0.10, len: 0.46, r: 0.044, ax:  0.13, az: 0.07, curls: 1.90, ph: 0.8, rx: -1.72, ry: -0.26, rz: -0.58, sy: 0.44 },
      { name: 'hair_ssj_backR',  x: -0.11, y: 0.14, z: -0.10, len: 0.46, r: 0.044, ax: -0.13, az: 0.07, curls: 1.90, ph: 3.1, rx: -1.72, ry:  0.26, rz:  0.58, sy: 0.44 },
      { name: 'hair_ssj_outerL', x:  0.13, y: 0.11, z: -0.08, len: 0.40, r: 0.036, ax:  0.14, az: 0.05, curls: 2.10, ph: 1.9, rx: -1.62, ry: -0.30, rz: -0.72, sy: 0.42 },
      { name: 'hair_ssj_outerR', x: -0.13, y: 0.11, z: -0.08, len: 0.40, r: 0.036, ax: -0.14, az: 0.05, curls: 2.10, ph: 4.2, rx: -1.62, ry:  0.30, rz:  0.72, sy: 0.42 }
    ];
    for (const s of flameSpecs) {
      const hb = rig.addBone(s.name, headGrp, s.x * sc, s.y * sc, s.z * sc);
      hb.add(makePartMesh(createCurlingFlameStrandGeo(s.len * sc, s.r * sc, s.ax * sc, s.az * sc, s.curls, s.ph), mats.livingFlame, `MOD_${s.name.toUpperCase()}`, { partLayer: 'HAIR' }));
      hb.rotation.set(s.rx, s.ry, s.rz);
      hb.scale.set(0.70, s.sy, 0.70);
    }

    rootGrp.add(makePartMesh(createCurvedPanelGeo((v) => 0.24 + v * 0.18, (v) => -0.04 - v * 0.18, (v) => -0.04 - v * 0.14, 0.40, 6, 5, 0.068), mats.hair, 'MOD_LINA_HAIR_ROOT', { partLayer: 'HAIR' }));
    rootGrp.add(makePartMesh(createCurvedPanelGeo((v) => 0.15 + Math.sin(v * Math.PI) * 0.08 - v * 0.06, (v) => -0.03 - v * 0.14, (v) => -0.14 - v * 0.22, 0.46, 6, 4, 0.050), mats.livingFlame, 'MOD_LINA_HAIR_SIDE', { partLayer: 'HAIR' }));
    const midGrp = makeSlotGroup(rig.bones.hair_mid, 'slot_hair_mid', 0, tracker);
    midGrp.add(makePartMesh(createCurvedPanelGeo((v) => 0.34 - v * 0.06, (v) => -0.05 - v * 0.22, (v) => -0.10 - v * 0.12, 0.44, 6, 5, 0.062), mats.hairDeep, 'MOD_LINA_HAIR_MID', { partLayer: 'HAIR' }));
    const tipGrp = makeSlotGroup(rig.bones.hair_tip, 'slot_hair_tip', 0, tracker);
    tipGrp.add(makePartMesh(createRipplingFlameCurtainGeo((v) => 0.30 * (1 - v * 0.72), (v) => -0.03 - v * 0.22, (v) => -0.12 - v * 0.10, 0.44, 4.0, 0.10, 8, 6, 0.042), mats.livingFlame, 'MOD_LINA_HAIR_TIP', { partLayer: 'HAIR' }));
  } else if (hairId === 'isoka_crimson_spikes') {
    const s2 = headScale / 0.78;
    const backCap = makePartMesh(new THREE.SphereGeometry(0.126 * s2, 12, 10, Math.PI * 0.90, Math.PI * 1.20, 0, Math.PI * 0.96), mats.hair, 'MOD_ISOKA_HAIR_BACK', { partLayer: 'HAIR' });
    backCap.scale.set(1.03, 1.16, 1.18);
    backCap.position.set(0, 0.115 * s2, -0.018 * s2);
    headGrp.add(backCap);

    const crownCap = makePartMesh(new THREE.SphereGeometry(0.122 * s2, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.36), mats.hair, 'MOD_ISOKA_HAIR_CROWN', { partLayer: 'HAIR' });
    crownCap.scale.set(1.00, 1.12, 1.12);
    crownCap.rotation.x = -0.34;
    crownCap.position.set(0, 0.126 * s2, -0.032 * s2);
    headGrp.add(crownCap);

    for (let i = 0; i < 5; i++) {
      const u = (i - 2) * 0.060 * s2;
      const spikeGeo = new THREE.ConeGeometry((0.068 - Math.abs(i - 2) * 0.009) * s2, (0.39 - Math.abs(i - 2) * 0.035) * s2, 6);
      spikeGeo.rotateX(-Math.PI * 0.40);
      const sp = makePartMesh(spikeGeo, mats.hair, `MOD_ISOKA_SPIKE_${i}`, { partLayer: 'HAIR' });
      sp.position.set(u + 0.036 * s2, (0.225 + (2 - Math.abs(i - 2)) * 0.022) * s2, -0.12 * s2);
      sp.rotation.z = -u * 1.35 - 0.22;
      headGrp.add(sp);
    }
    for (let i = 0; i < 3; i++) {
      const u = (i - 1) * 0.064 * s2;
      const napeGeo = new THREE.ConeGeometry(0.056 * s2, 0.22 * s2, 6);
      napeGeo.rotateX(Math.PI * 0.82);
      const nape = makePartMesh(napeGeo, mats.hair, `MOD_ISOKA_NAPE_${i}`, { partLayer: 'HAIR' });
      nape.position.set(u, 0.068 * s2, -0.145 * s2);
      nape.rotation.z = u * 1.1;
      headGrp.add(nape);
    }
    rootGrp.add(makePartMesh(createCurvedPanelGeo((v) => 0.25 * (1 - v * 0.58), (v) => -0.04 - v * 0.22, (v) => 0.04 + v * 0.14, 0.27, 5, 4, 0.045), mats.hair, 'MOD_ISOKA_HAIR_SWEEP', { partLayer: 'HAIR' }));
  } else if (hairId === 'ronin_topknot_ponytail') {
    const hairCap = makePartMesh(new THREE.SphereGeometry(0.144 * sc, 10, 8), mats.hair, 'MOD_RONIN_HAIR_CAP', { partLayer: 'HAIR' });
    hairCap.scale.set(1.02, 0.94, 1.12);
    hairCap.position.set(0, 0.145 * sc, -0.025 * sc);
    headGrp.add(hairCap);
    const hairTie = makePartMesh(new THREE.TorusGeometry(0.058 * sc, 0.020 * sc, 6, 12), mats.ivory, 'MOD_RONIN_HAIR_TIE', { partLayer: 'HAIR' });
    hairTie.rotation.x = Math.PI * 0.34;
    hairTie.position.set(0, 0.215 * sc, -0.175 * sc);
    headGrp.add(hairTie);
    const bun = makePartMesh(new THREE.SphereGeometry(0.082 * sc, 10, 8), mats.hair, 'MOD_RONIN_HAIR_BUN', { partLayer: 'HAIR' });
    bun.scale.set(0.95, 1.15, 1.25);
    bun.position.set(0, 0.250 * sc, -0.235 * sc);
    headGrp.add(bun);
    const pin = makePartMesh(new THREE.CylinderGeometry(0.012 * sc, 0.012 * sc, 0.28 * sc, 6), mats.metal, 'MOD_RONIN_HAIR_PIN', { partLayer: 'HAIR' });
    pin.rotation.z = Math.PI * 0.5;
    pin.position.set(0, 0.245 * sc, -0.220 * sc);
    headGrp.add(pin);
    const pony = makePartMesh(createCurvedPanelGeo((v) => 0.14 * (1 - v * 0.55), (v) => -0.08 - v * 0.36, (v) => 0.05 * Math.sin(v * 3.0), 0.62, 6, 4, 0.044), mats.hair, 'MOD_RONIN_PONYTAIL', { partLayer: 'HAIR' });
    pony.position.set(0, 0.08, -0.16);
    rootGrp.add(pony);
  } else if (hairId === 'conductor_blonde_mane') {
    const s3 = headScale / 0.85;
    const crown = makePartMesh(new THREE.SphereGeometry(0.150 * s3, 12, 9), mats.hair, 'MOD_COND_HAIR_CROWN', { partLayer: 'HAIR' });
    crown.scale.set(1.06, 1.08, 1.18);
    crown.position.set(0, 0.168 * s3, -0.028 * s3);
    headGrp.add(crown);
    const bangL = new THREE.CatmullRomCurve3([
      new THREE.Vector3( 0.02 * s3, 0.255 * s3, 0.075 * s3),
      new THREE.Vector3( 0.098 * s3, 0.195 * s3, 0.105 * s3),
      new THREE.Vector3( 0.132 * s3, 0.085 * s3, 0.085 * s3),
      new THREE.Vector3( 0.148 * s3, -0.04 * s3, 0.062 * s3)
    ]);
    headGrp.add(makePartMesh(new THREE.TubeGeometry(bangL, 10, 0.036 * s3, 7, false), mats.hair, 'MOD_COND_BANG_L', { partLayer: 'HAIR' }));
    const bangR = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.01 * s3, 0.260 * s3, 0.072 * s3),
      new THREE.Vector3(-0.095 * s3, 0.215 * s3, 0.088 * s3),
      new THREE.Vector3(-0.135 * s3, 0.115 * s3, 0.055 * s3),
      new THREE.Vector3(-0.145 * s3, -0.02 * s3, 0.015 * s3)
    ]);
    headGrp.add(makePartMesh(new THREE.TubeGeometry(bangR, 10, 0.034 * s3, 7, false), mats.hair, 'MOD_COND_BANG_R', { partLayer: 'HAIR' }));
    rootGrp.add(makePartMesh(createCurvedPanelGeo((v) => 0.30 + v * 0.16 * Math.sin(v * Math.PI), (v) => -0.04 - v * 0.26, () => 0, 0.84, 8, 6, 0.058), mats.hair, 'MOD_COND_LONG_MANE', { partLayer: 'HAIR' }));
    const chestGrp = makeSlotGroup(rig.bones.chest, 'slot_hair_chest', 0, tracker);
    const frontLock = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.11, 0.26, 0.04),
      new THREE.Vector3(0.16, 0.14, 0.11),
      new THREE.Vector3(0.14, -0.02, 0.14),
      new THREE.Vector3(0.11, -0.18, 0.12)
    ]);
    chestGrp.add(makePartMesh(new THREE.TubeGeometry(frontLock, 12, 0.042, 7, false), mats.hair, 'MOD_COND_CHEST_LOCK', { partLayer: 'HAIR' }));
  } else if (hairId === 'frost_flowing_waves') {
    const cap = makePartMesh(new THREE.SphereGeometry(0.150 * sc, 12, 9), mats.hair, 'MOD_FROST_HAIR_CAP', { partLayer: 'HAIR' });
    cap.scale.set(1.06, 0.98, 1.14);
    cap.position.set(0, 0.158 * sc, -0.02 * sc);
    headGrp.add(cap);
    rootGrp.add(makePartMesh(createCurvedPanelGeo((v) => 0.28 + v * 0.20, (v) => -0.06 - v * 0.22, () => 0, 0.52, 7, 5, 0.068), mats.hair, 'MOD_FROST_WAVE_TOP', { partLayer: 'HAIR' }));
    const midGrp = makeSlotGroup(rig.bones.hair_mid, 'slot_hair_mid', 0, tracker);
    midGrp.add(makePartMesh(createCurvedPanelGeo((v) => 0.38 - v * 0.14, (v) => -0.04 - v * 0.16, () => 0, 0.44, 6, 5, 0.055), mats.hairDeep, 'MOD_FROST_WAVE_MID', { partLayer: 'HAIR' }));
  } else if (hairId === 'corsair_bandana') {
    const s4 = headScale / 0.92;
    const bandana = makePartMesh(new THREE.SphereGeometry(0.154 * s4, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.56), mats.darkCloth, 'MOD_BRINE_BANDANA', { partLayer: 'HAIR' });
    bandana.scale.set(1.04, 1.02, 1.14);
    bandana.position.set(0, 0.175 * s4, -0.016 * s4);
    headGrp.add(bandana);
    const knot = makePartMesh(new THREE.ConeGeometry(0.038 * s4, 0.16 * s4, 5), mats.darkCloth, 'MOD_BRINE_BANDANA_TAIL', { partLayer: 'HAIR' });
    knot.position.set(0.04 * s4, 0.16 * s4, -0.18 * s4);
    knot.rotation.set(-0.9, 0, -0.3);
    headGrp.add(knot);
  } else if (hairId === 'banan_long_blonde') {
    const cap = makePartMesh(new THREE.SphereGeometry(0.145 * sc, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.65), mats.hair, 'MOD_BQ_HAIR_CAP', { partLayer: 'HAIR' });
    cap.scale.set(1.06, 1.08, 1.08);
    cap.position.set(0, 0.15 * sc, -0.018 * sc);
    cap.rotation.x = -0.25;
    headGrp.add(cap);
    for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
      const sideLock = makePartMesh(
        createCurvedPanelGeo((v) => (0.12 - v * 0.03) * sc, (v) => (0.03 - v * 0.08) * sc, (v) => sgn * (0.14 + Math.sin(v * 3.1) * 0.04) * sc, 0.58 * sc, 6, 3, 0.03 * sc),
        mats.hair, `MOD_BQ_HAIR_SIDE_${side}`, { partLayer: 'HAIR' }
      );
      sideLock.position.set(0, 0.16 * sc, 0.02 * sc);
      headGrp.add(sideLock);
    }
    rootGrp.add(makePartMesh(createCurvedPanelGeo((v) => 0.30 + v * 0.26, (v) => -0.02 - v * 0.18, () => 0, 0.42, 6, 4, 0.06), mats.hair, 'MOD_BQ_HAIR_TOP', { partLayer: 'HAIR' }));
    const midGrp = makeSlotGroup(rig.bones.hair_mid, 'slot_hair_mid', 0, tracker);
    midGrp.add(makePartMesh(createCurvedPanelGeo((v) => 0.48 + v * 0.12, (v) => -0.02 - v * 0.14, () => 0, 0.46, 6, 4, 0.06), mats.hair, 'MOD_BQ_HAIR_MID', { partLayer: 'HAIR' }));
    const tipGrp = makeSlotGroup(rig.bones.hair_tip, 'slot_hair_tip', 0, tracker);
    tipGrp.add(makePartMesh(createCurvedPanelGeo((v) => 0.54 * (1 - v * 0.48), (v) => -0.02 - v * 0.12, () => 0, 0.40, 5, 4, 0.04), mats.hairDeep, 'MOD_BQ_HAIR_TIP', { partLayer: 'HAIR' }));
  } else if (hairId === 'sora_spiky_brown') {
    const cap = makePartMesh(new THREE.SphereGeometry(0.155 * sc, 10, 8), mats.hair, 'MOD_SORA_HAIR_CAP', { partLayer: 'HAIR' });
    cap.position.set(0, 0.17 * sc, -0.02 * sc);
    headGrp.add(cap);
    for (let i = 0; i < 9; i++) {
      const a = ((i - 4) / 4) * 1.35;
      const h = (0.26 + (i % 2 === 0 ? 0.10 : 0.0)) * sc;
      const sp = makePartMesh(new THREE.ConeGeometry(0.068 * sc, h, 5), mats.hair, `MOD_SORA_SPIKE_${i}`, { partLayer: 'HAIR' });
      sp.position.set(Math.sin(a) * 0.18 * sc, (0.24 + Math.cos(a) * 0.09) * sc, (-0.04 + (i % 3 - 1) * 0.04) * sc);
      sp.rotation.z = -a * 0.92;
      sp.rotation.x = -0.20;
      headGrp.add(sp);
    }
  } else if (hairId === 'plum_gothic_locks') {
    const cap = makePartMesh(new THREE.SphereGeometry(0.146 * sc, 10, 8), mats.hair, 'MOD_SUGAR_HAIR_CAP', { partLayer: 'HAIR' });
    cap.position.set(0, 0.155 * sc, -0.02 * sc);
    headGrp.add(cap);
    for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
      const curl = makePartMesh(new THREE.CylinderGeometry(0.026 * sc, 0.040 * sc, 0.34 * sc, 6), mats.hairDeep, `MOD_SUGAR_CURL_${side}`, { partLayer: 'HAIR' });
      curl.position.set(sgn * 0.14 * sc, 0.02 * sc, 0.04 * sc);
      curl.rotation.z = -sgn * 0.16;
      headGrp.add(curl);
    }
    rootGrp.add(makePartMesh(createCurvedPanelGeo((v) => 0.28 + v * 0.14, (v) => -0.02 - v * 0.14, () => 0, 0.52, 5, 4, 0.05), mats.hair, 'MOD_SUGAR_HAIR_BACK', { partLayer: 'HAIR' }));
  }
}

// 3. HEADGEAR (CROWNS, HATS & HORNS)
function attachHeadgearPart(rig, gearId, mats, headScale, tracker) {
  if (gearId === 'none') return;
  const sc = headScale / 0.80;
  const grp = makeSlotGroup(rig.bones.head, 'slot_headgear', 0, tracker);

  if (gearId === 'lina_gold_tiara') {
    const band = makePartMesh(new THREE.TorusGeometry(0.118 * sc, 0.012 * sc, 6, 14), mats.gold, 'MOD_LINA_TIARA_BAND', { partLayer: 'HAIR' });
    band.rotation.x = Math.PI * 0.54;
    band.position.set(0, 0.184 * sc, 0.024 * sc);
    grp.add(band);
    const spire = makePartMesh(createExtrudedGeo([
      [-0.052 * sc, 0], [-0.024 * sc, 0.046 * sc], [0, 0.088 * sc], [0.024 * sc, 0.046 * sc], [0.052 * sc, 0], [0, -0.010 * sc]
    ], 0.014 * sc, 0.003 * sc), mats.gold, 'MOD_LINA_TIARA_CREST', { partLayer: 'HAIR' });
    spire.position.set(0, 0.194 * sc, 0.118 * sc);
    spire.rotation.x = -0.18;
    grp.add(spire);
    const ruby = makePartMesh(new THREE.OctahedronGeometry(0.020 * sc, 0), mats.ruby, 'MOD_LINA_TIARA_GEM', { partLayer: 'HAIR' });
    ruby.position.set(0, 0.212 * sc, 0.130 * sc);
    grp.add(ruby);
  } else if (gearId === 'ronin_bamboo_kasa') {
    const kasa = new THREE.Group();
    kasa.position.set(0, 0.275 * sc, 0.035 * sc);
    kasa.rotation.x = 0.22;
    grp.add(kasa);
    const cone = makePartMesh(new THREE.ConeGeometry(0.42 * sc, 0.21 * sc, 18, 1, false), mats.gold, 'MOD_RONIN_KASA_CONE', { partLayer: 'HAIR' });
    cone.position.set(0, 0.085 * sc, 0);
    kasa.add(cone);
    const rim = makePartMesh(new THREE.TorusGeometry(0.42 * sc, 0.022 * sc, 6, 20), mats.darkArmor, 'MOD_RONIN_KASA_RIM', { partLayer: 'HAIR' });
    rim.rotation.x = Math.PI * 0.5;
    rim.position.set(0, -0.018 * sc, 0);
    kasa.add(rim);
    const apex = makePartMesh(new THREE.CylinderGeometry(0.052 * sc, 0.084 * sc, 0.052 * sc, 10), mats.darkCloth, 'MOD_RONIN_KASA_APEX', { partLayer: 'HAIR' });
    apex.position.set(0, 0.188 * sc, 0);
    kasa.add(apex);
  } else if (gearId === 'admiral_tricorn') {
    const brim = makePartMesh(new THREE.CylinderGeometry(0.32 * sc, 0.28 * sc, 0.06 * sc, 3), mats.darkCloth, 'MOD_HELM_TRICORN_BRIM', { partLayer: 'HAIR' });
    brim.position.set(0, 0.25 * sc, 0.02 * sc);
    brim.rotation.y = Math.PI;
    grp.add(brim);
    const crown = makePartMesh(new THREE.CylinderGeometry(0.145 * sc, 0.165 * sc, 0.15 * sc, 8), mats.darkArmor, 'MOD_HELM_TRICORN_CROWN', { partLayer: 'HAIR' });
    crown.position.set(0, 0.30 * sc, 0);
    grp.add(crown);
    const trim = makePartMesh(new THREE.TorusGeometry(0.16 * sc, 0.018 * sc, 5, 10), mats.gold, 'MOD_HELM_TRICORN_TRIM', { partLayer: 'HAIR' });
    trim.rotation.x = Math.PI * 0.5;
    trim.position.set(0, 0.26 * sc, 0);
    grp.add(trim);
  } else if (gearId === 'demon_twin_horns') {
    const band = makePartMesh(new THREE.TorusGeometry(0.125 * sc, 0.016 * sc, 5, 12), mats.gold, 'MOD_HORN_BAND', { partLayer: 'HAIR' });
    band.rotation.x = Math.PI * 0.5;
    band.position.set(0, 0.20 * sc, 0.01 * sc);
    grp.add(band);
    for (const sgn of [-1, 1]) {
      const hCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sgn * 0.095 * sc, 0.20 * sc, 0.04 * sc),
        new THREE.Vector3(sgn * 0.19 * sc, 0.28 * sc, 0.02 * sc),
        new THREE.Vector3(sgn * 0.23 * sc, 0.40 * sc, -0.05 * sc)
      ]);
      grp.add(makePartMesh(new THREE.TubeGeometry(hCurve, 10, 0.024 * sc, 6, false), mats.gold, `MOD_DEMON_HORN_${sgn < 0 ? 'R' : 'L'}`, { partLayer: 'HAIR' }));
    }
    const gem = makePartMesh(new THREE.OctahedronGeometry(0.030 * sc, 0), mats.glow, 'MOD_HORN_GEM', { forceGlyph: '*' });
    gem.position.set(0, 0.22 * sc, 0.13 * sc);
    grp.add(gem);
  } else if (gearId === 'frost_crystal_diadem') {
    for (let i = -2; i <= 2; i++) {
      const h = (0.21 - Math.abs(i) * 0.038) * sc;
      const spire = makePartMesh(new THREE.ConeGeometry(0.024 * sc, h, 5), mats.glow, `MOD_FROST_SPIRE_${i + 2}`, { partLayer: 'HAIR' });
      spire.position.set(i * 0.048 * sc, 0.21 * sc + h * 0.4, 0.06 * sc - Math.abs(i) * 0.022 * sc);
      spire.rotation.z = -i * 0.14;
      grp.add(spire);
    }
  } else if (gearId === 'vespa_royal_crown') {
    for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
      const horn = makePartMesh(new THREE.ConeGeometry(0.038 * sc, 0.21 * sc, 6), mats.gold, `MOD_VESPA_CROWN_${side}`, { partLayer: 'HAIR' });
      horn.position.set(sgn * 0.084 * sc, 0.27 * sc, -0.01 * sc);
      horn.rotation.z = -sgn * 0.30;
      grp.add(horn);
    }
    const apex = makePartMesh(new THREE.ConeGeometry(0.048 * sc, 0.25 * sc, 6), mats.glow, 'MOD_VESPA_CROWN_APEX', { partLayer: 'HAIR' });
    apex.position.set(0, 0.31 * sc, 0.02 * sc);
    grp.add(apex);
  } else if (gearId === 'maestro_crest') {
    const cap = makePartMesh(new THREE.CylinderGeometry(0.138 * sc, 0.148 * sc, 0.12 * sc, 10), mats.cloth, 'MOD_MAESTRO_CAP', { partLayer: 'HAIR' });
    cap.position.set(0, 0.23 * sc, 0);
    grp.add(cap);
    const plume = makePartMesh(createCurvedPanelGeo((v) => 0.075 * (1 - v * 0.5) * sc, (v) => -v * 0.24 * sc, () => 0, 0.26 * sc, 5, 3, 0.03), mats.glow, 'MOD_MAESTRO_PLUME', { partLayer: 'HAIR' });
    plume.position.set(0, 0.33 * sc, 0.02 * sc);
    plume.rotation.x = -0.65;
    grp.add(plume);
  } else if (gearId === 'banan_5pt_crown') {
    const base = makePartMesh(new THREE.CylinderGeometry(0.145 * sc, 0.132 * sc, 0.095 * sc, 12), mats.gold, 'MOD_BANAN_CROWN_RING', { partLayer: 'HAIR' });
    base.position.set(0, 0.30 * sc, 0);
    grp.add(base);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const h = (i === 0 ? 0.22 : 0.16) * sc;
      const peak = makePartMesh(new THREE.ConeGeometry(0.034 * sc, h, 5), mats.gold, `MOD_BANAN_CROWN_PT_${i}`, { partLayer: 'HAIR' });
      peak.position.set(Math.sin(a) * 0.125 * sc, (0.37 + (i === 0 ? 0.025 : 0)) * sc, Math.cos(a) * 0.125 * sc);
      grp.add(peak);
      const gem = makePartMesh(new THREE.SphereGeometry(0.018 * sc, 6, 5), mats.glow, `MOD_BANAN_CROWN_GEM_${i}`, { partLayer: 'HAIR' });
      gem.position.set(Math.sin(a) * 0.128 * sc, (0.45 + (i === 0 ? 0.035 : 0)) * sc, Math.cos(a) * 0.128 * sc);
      grp.add(gem);
    }
  } else if (gearId === 'pip_3pt_halo_crown') {
    const band = makePartMesh(new THREE.CylinderGeometry(0.16 * sc, 0.14 * sc, 0.08 * sc, 12), mats.gold, 'MOD_PIP_CROWN_BAND', { partLayer: 'HAIR' });
    band.position.set(0, 0.44 * sc, 0.01 * sc);
    grp.add(band);
    const haloRing = makePartMesh(new THREE.TorusGeometry(0.24 * sc, 0.016 * sc, 6, 18), mats.glow, 'MOD_PIP_HEAD_HALO', { partLayer: 'HAIR' });
    haloRing.rotation.x = Math.PI * 0.5;
    haloRing.position.set(0, 0.62 * sc, -0.02 * sc);
    grp.add(haloRing);
    for (let i = 0; i < 3; i++) {
      const ox = (i - 1) * 0.115 * sc;
      const h = (i === 1 ? 0.19 : 0.145) * sc;
      const pt = makePartMesh(new THREE.ConeGeometry(0.044 * sc, h, 5), mats.gold, `MOD_PIP_CROWN_PT_${i}`, { partLayer: 'HAIR' });
      pt.position.set(ox, (0.52 + (i === 1 ? 0.025 : 0)) * sc, 0.03 * sc);
      pt.rotation.z = -ox * 1.4;
      grp.add(pt);
      const jewel = makePartMesh(new THREE.SphereGeometry(0.024 * sc, 6, 5), mats.glow, `MOD_PIP_CROWN_ORB_${i}`, { partLayer: 'HAIR' });
      jewel.position.set(ox * 1.15, (0.61 + (i === 1 ? 0.04 : 0)) * sc, 0.03 * sc);
      grp.add(jewel);
    }
  } else if (gearId === 'pop_flame_crown') {
    const ring = makePartMesh(new THREE.TorusGeometry(0.18 * sc, 0.022 * sc, 6, 14), mats.darkArmor, 'MOD_POP_CROWN_RING', { partLayer: 'HAIR' });
    ring.rotation.x = Math.PI * 0.5;
    ring.position.set(0, 0.39 * sc, 0);
    grp.add(ring);
    for (let i = 0; i < 9; i++) {
      const a = ((i - 4) / 4) * 1.15;
      const h = (0.22 + (i % 2 === 0 ? 0.12 : 0.02)) * sc;
      const spike = makePartMesh(new THREE.ConeGeometry(0.062 * sc, h, 5), i % 2 === 0 ? mats.glow : mats.cloth, `MOD_POP_FLAME_SPIKE_${i}`, { partLayer: 'HAIR' });
      spike.position.set(Math.sin(a) * 0.30 * sc, (0.37 + Math.cos(a) * 0.08) * sc, (-0.02 + (i % 3 - 1) * 0.04) * sc);
      spike.rotation.z = -a * 0.92;
      grp.add(spike);
    }
  } else if (gearId === 'wizard_gear_hat') {
    const brim = makePartMesh(new THREE.CylinderGeometry(0.38 * sc, 0.40 * sc, 0.030 * sc, 16), mats.armor, 'MOD_TIME_WIZ_BRIM', { partLayer: 'HAIR' });
    brim.position.set(0, 0.23 * sc, 0);
    brim.rotation.x = 0.08;
    grp.add(brim);
    const cone = makePartMesh(new THREE.ConeGeometry(0.18 * sc, 0.44 * sc, 12), mats.armor, 'MOD_TIME_WIZ_CONE', { partLayer: 'HAIR' });
    cone.position.set(0, 0.43 * sc, -0.02 * sc);
    cone.rotation.set(-0.22, 0, -0.14);
    grp.add(cone);
    const tip = makePartMesh(new THREE.ConeGeometry(0.08 * sc, 0.22 * sc, 8), mats.armor, 'MOD_TIME_WIZ_TIP', { partLayer: 'HAIR' });
    tip.position.set(0.12 * sc, 0.60 * sc, -0.10 * sc);
    tip.rotation.z = -0.95;
    grp.add(tip);
    const hatGear = buildForgeGear(0.095 * sc, 0.018 * sc, 8, mats.gold, 'MOD_TIME_HAT_GEAR');
    hatGear.position.set(0.02 * sc, 0.35 * sc, 0.16 * sc);
    grp.add(hatGear);
  } else if (gearId === 'witch_wide_hat') {
    const brim = makePartMesh(new THREE.CylinderGeometry(0.38 * sc, 0.42 * sc, 0.026 * sc, 16), mats.cloth, 'MOD_SUGAR_WITCH_BRIM', { partLayer: 'HAIR' });
    brim.position.set(0, 0.23 * sc, 0);
    brim.rotation.x = 0.06;
    grp.add(brim);
    const band = makePartMesh(new THREE.TorusGeometry(0.18 * sc, 0.020 * sc, 6, 16), mats.metal, 'MOD_SUGAR_HAT_BAND', { partLayer: 'HAIR' });
    band.rotation.x = Math.PI * 0.5;
    band.position.set(0, 0.26 * sc, 0);
    grp.add(band);
    const cone = makePartMesh(new THREE.ConeGeometry(0.18 * sc, 0.48 * sc, 12), mats.cloth, 'MOD_SUGAR_HAT_CONE', { partLayer: 'HAIR' });
    cone.position.set(0, 0.46 * sc, -0.04 * sc);
    cone.rotation.x = -0.24;
    grp.add(cone);
    const buckle = makePartMesh(new THREE.BoxGeometry(0.075 * sc, 0.065 * sc, 0.03 * sc), mats.gold, 'MOD_SUGAR_HAT_BUCKLE', { partLayer: 'HAIR' });
    buckle.position.set(0, 0.27 * sc, 0.18 * sc);
    grp.add(buckle);
    const tipStar = makePartMesh(new THREE.OctahedronGeometry(0.045 * sc, 0), mats.glow, 'MOD_SUGAR_HAT_STAR', { partLayer: 'HAIR' });
    tipStar.position.set(0, 0.69 * sc, -0.10 * sc);
    grp.add(tipStar);
  } else if (gearId === 'sage_pointed_hood') {
    const hood = makePartMesh(new THREE.SphereGeometry(0.175 * sc, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.72), mats.cloth, 'MOD_LIB_HOOD_SHELL', { partLayer: 'HAIR' });
    hood.scale.set(1.06, 1.14, 1.18);
    hood.position.set(0, 0.16 * sc, -0.02 * sc);
    hood.rotation.x = -0.32;
    grp.add(hood);
    const peak = makePartMesh(new THREE.ConeGeometry(0.14 * sc, 0.24 * sc, 8), mats.cloth, 'MOD_LIB_HOOD_PEAK', { partLayer: 'HAIR' });
    peak.position.set(0, 0.32 * sc, -0.06 * sc);
    peak.rotation.x = -0.52;
    grp.add(peak);
    const trim = makePartMesh(new THREE.TorusGeometry(0.165 * sc, 0.016 * sc, 5, 14), mats.gold, 'MOD_LIB_HOOD_TRIM', { partLayer: 'HAIR' });
    trim.position.set(0, 0.15 * sc, 0.09 * sc);
    grp.add(trim);
  } else if (gearId === 'star_celestial_halo') {
    const hood = makePartMesh(new THREE.SphereGeometry(0.18 * sc, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.72), mats.armor, 'MOD_STAR_HOOD', { partLayer: 'HAIR' });
    hood.scale.set(1.06, 1.15, 1.18);
    hood.position.set(0, 0.16 * sc, -0.02 * sc);
    hood.rotation.x = -0.28;
    grp.add(hood);
    const halo = makePartMesh(new THREE.TorusGeometry(0.30 * sc, 0.018 * sc, 6, 24), mats.gold, 'MOD_STAR_HEAD_HALO', { partLayer: 'HAIR' });
    halo.position.set(0, 0.22 * sc, -0.14 * sc);
    grp.add(halo);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
      const st = makePartMesh(new THREE.OctahedronGeometry(0.030 * sc, 0), mats.glow, `MOD_STAR_HALO_NODE_${i}`, { partLayer: 'HAIR' });
      st.position.set(Math.cos(a) * 0.30 * sc, 0.22 * sc + Math.sin(a) * 0.30 * sc, -0.14 * sc);
      grp.add(st);
    }
  } else if (gearId === 'indie_fedora') {
    const brim = makePartMesh(new THREE.CylinderGeometry(0.32 * sc, 0.34 * sc, 0.026 * sc, 14), mats.armor, 'MOD_INDIE_FEDORA_BRIM', { partLayer: 'HAIR' });
    brim.position.set(0, 0.23 * sc, 0.02 * sc);
    brim.rotation.set(0.14, 0, -0.08);
    grp.add(brim);
    const band = makePartMesh(new THREE.TorusGeometry(0.155 * sc, 0.018 * sc, 5, 14), mats.darkCloth, 'MOD_INDIE_FEDORA_BAND', { partLayer: 'HAIR' });
    band.rotation.x = Math.PI * 0.5;
    band.position.set(0, 0.26 * sc, 0.01 * sc);
    grp.add(band);
    const crown = makePartMesh(new THREE.CylinderGeometry(0.125 * sc, 0.155 * sc, 0.16 * sc, 12), mats.armor, 'MOD_INDIE_FEDORA_CROWN', { partLayer: 'HAIR' });
    crown.position.set(0, 0.33 * sc, 0);
    crown.rotation.z = -0.08;
    grp.add(crown);
    const pinch = makePartMesh(new THREE.BoxGeometry(0.10 * sc, 0.04 * sc, 0.18 * sc), mats.darkCloth, 'MOD_INDIE_FEDORA_CREASE', { partLayer: 'HAIR' });
    pinch.position.set(0, 0.40 * sc, 0);
    pinch.rotation.z = -0.08;
    grp.add(pinch);
  }
}

// 4. COLLAR & NECK
function attachCollarPart(rig, collarId, mats, sx, sy, sz, tracker) {
  const neckGrp = makeSlotGroup(rig.bones.neck, 'slot_collar_neck', 0, tracker);
  const chestGrp = makeSlotGroup(rig.bones.chest, 'slot_collar_chest', 0, tracker);

  // Shared anatomical neck core
  neckGrp.add(makePartMesh(createUpwardLatheGeo([[0, 0.054 * sx], [0.55, 0.044 * sx], [1, 0.048 * sx]], 0.15, 10), mats.skin, 'MOD_NECK_CORE'));

  if (collarId === 'bare_choker') {
    const chokerGeo = new THREE.TorusGeometry(0.056 * sx, 0.010, 5, 12);
    chokerGeo.rotateX(Math.PI * 0.5);
    const choker = makePartMesh(chokerGeo, mats.gold, 'MOD_LINA_CHOKER');
    choker.position.set(0, 0.026, 0.008);
    neckGrp.add(choker);
    const pendant = makePartMesh(new THREE.OctahedronGeometry(0.022, 0), mats.ruby, 'MOD_LINA_CHOKER_GEM');
    pendant.position.set(0, 0.012, 0.066 * sx);
    neckGrp.add(pendant);
  } else if (collarId === 'isoka_high_jester') {
    const collarGeo = new THREE.CylinderGeometry(0.195 * sx, 0.122 * sx, 0.21 * sy, 12, 1, true, Math.PI * 0.22, Math.PI * 1.56);
    const collar = makePartMesh(collarGeo, mats.cloth, 'MOD_ISOKA_HIGH_COLLAR');
    collar.position.set(0, 0.31 * sy, -0.012);
    chestGrp.add(collar);
    const rim = makePartMesh(new THREE.TorusGeometry(0.192 * sx, 0.016, 5, 14, Math.PI * 1.54), mats.gold, 'MOD_ISOKA_COLLAR_RIM');
    rim.rotation.x = Math.PI * 0.5;
    rim.rotation.z = Math.PI * 0.73;
    rim.position.set(0, 0.415 * sy, -0.012);
    chestGrp.add(rim);
  } else if (collarId === 'conductor_jojo_collar') {
    const outer = makePartMesh(createCurvedPanelGeo((v) => (0.32 + v * 0.28) * sx, (v) => -0.04 - v * 0.14, () => 0, 0.42 * sy, 9, 5, 0.046), mats.cloth, 'MOD_COND_JOJO_COLLAR');
    outer.position.set(0, 0.54 * sy, -0.072);
    chestGrp.add(outer);
    const goldRim = makePartMesh(createCurvedPanelGeo((v) => (0.56 + v * 0.05) * sx, (v) => -0.15 - v * 0.03, () => 0, 0.058 * sy, 9, 2, 0.054), mats.gold, 'MOD_COND_COLLAR_GOLD');
    goldRim.position.set(0, 0.555 * sy, -0.072);
    chestGrp.add(goldRim);
  } else if (collarId === 'ronin_kimono_v_lapel') {
    for (const [sgn, rz] of [[1, 0.42], [-1, -0.42]]) {
      const lapel = makePartMesh(new THREE.BoxGeometry(0.056 * sx, 0.30 * sy, 0.050 * sz), mats.darkCloth, `MOD_RONIN_LAPEL_${sgn > 0 ? 'L' : 'R'}`);
      lapel.position.set(sgn * 0.042 * sx, 0.16 * sy, 0.175 * sz);
      lapel.rotation.z = rz;
      chestGrp.add(lapel);
    }
  } else if (collarId === 'wolf_fur_ruff') {
    const ruff = makePartMesh(new THREE.TorusGeometry(0.18 * sx, 0.068, 7, 12), mats.hair, 'MOD_WOLF_FUR_RUFF');
    ruff.rotation.x = Math.PI * 0.46;
    ruff.position.set(0, 0.26 * sy, 0.02);
    chestGrp.add(ruff);
  } else if (collarId === 'armored_gorget') {
    const gorget = makePartMesh(createUpwardLatheGeo([[0, 0.14 * sx], [0.5, 0.125 * sx], [1, 0.092 * sx]], 0.13 * sy, 12, 1.1, 0.92 * sz), mats.darkArmor, 'MOD_ARMOR_GORGET');
    gorget.position.set(0, 0.21 * sy, 0.01);
    chestGrp.add(gorget);
    const rim = makePartMesh(new THREE.TorusGeometry(0.102 * sx, 0.014, 5, 12), mats.gold, 'MOD_GORGET_RIM');
    rim.rotation.x = Math.PI * 0.5;
    rim.position.set(0, 0.33 * sy, 0.01);
    chestGrp.add(rim);
  } else if (collarId === 'wobble_ermine_collar') {
    const ruff = makePartMesh(new THREE.TorusGeometry(0.24 * sx, 0.068, 8, 16), mats.ivory, 'MOD_WOBBLE_ERMINE');
    ruff.rotation.x = Math.PI * 0.5;
    ruff.position.set(0, 0.26 * sy, 0.0);
    chestGrp.add(ruff);
    const clasp = makePartMesh(new THREE.OctahedronGeometry(0.042, 0), mats.gold, 'MOD_WOBBLE_CLASP');
    clasp.position.set(0, 0.23 * sy, 0.22 * sz);
    chestGrp.add(clasp);
  } else if (collarId === 'sora_hood_collar') {
    const collar = makePartMesh(new THREE.CylinderGeometry(0.16 * sx, 0.13 * sx, 0.13 * sy, 10, 1, true, Math.PI * 0.25, Math.PI * 1.5), mats.darkCloth, 'MOD_SORA_HOOD_COLLAR');
    collar.position.set(0, 0.28 * sy, -0.02);
    chestGrp.add(collar);
    for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
      const cord = makePartMesh(new THREE.CylinderGeometry(0.010, 0.010, 0.16 * sy, 5), mats.ivory, `MOD_SORA_CORD_${side}`);
      cord.position.set(sgn * 0.055 * sx, 0.20 * sy, 0.14 * sz);
      chestGrp.add(cord);
    }
  }
}

// 5. TORSO & BODICE
function attachTorsoPart(rig, torsoId, mats, sx, sy, sz, waistMul, tracker) {
  const pelvGrp = makeSlotGroup(rig.bones.pelvis, 'slot_torso_pelvis', 0, tracker);
  const spineGrp = makeSlotGroup(rig.bones.spine, 'slot_torso_spine', 0, tracker);
  const chestGrp = makeSlotGroup(rig.bones.chest, 'slot_torso_chest', 0, tracker);
  const wx = sx * waistMul;

  if (torsoId === 'lina_sweetheart_bodice') {
    const hipCorset = makePartMesh(createUpwardLatheGeo([[0, 0.146 * wx], [0.35, 0.130 * wx], [0.75, 0.104 * wx], [1, 0.088 * wx]], 0.27 * sy, 16, 1.06, 0.78 * sz), mats.armor, 'MOD_LINA_HIP_CORSET');
    hipCorset.position.set(0, -0.06, 0);
    pelvGrp.add(hipCorset);
    const spineCorset = makePartMesh(createUpwardLatheGeo([[0, 0.102 * wx], [0.34, 0.084 * wx], [0.70, 0.114 * sx], [1, 0.146 * sx]], 0.36 * sy, 16, 1.06, 0.80 * sz), mats.armor, 'MOD_LINA_SPINE_CORSET');
    spineCorset.position.set(0, -0.09, 0.005);
    spineGrp.add(spineCorset);
    for (const sgn of [-1, 1]) {
      const stayCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sgn * 0.042 * wx, -0.05, 0.082 * sz),
        new THREE.Vector3(sgn * 0.036 * wx, 0.06, 0.084 * sz),
        new THREE.Vector3(sgn * 0.064 * sx, 0.21 * sy, 0.106 * sz)
      ]);
      spineGrp.add(makePartMesh(new THREE.TubeGeometry(stayCurve, 8, 0.011, 6, false), mats.gold, `MOD_LINA_CORSET_STAY_${sgn < 0 ? 'R' : 'L'}`));
    }
    const bodice = makePartMesh(createUpwardLatheGeo([[0, 0.108 * sx], [0.42, 0.158 * sx], [0.82, 0.166 * sx], [1, 0.142 * sx]], 0.20 * sy, 16, 1.06, 0.86 * sz), mats.armor, 'MOD_LINA_BODICE');
    bodice.position.set(0, -0.04, 0.012);
    chestGrp.add(bodice);
    for (const sgn of [-1, 1]) {
      const sweetCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.122 * sy, 0.146 * sz),
        new THREE.Vector3(sgn * 0.068 * sx, 0.162 * sy, 0.136 * sz),
        new THREE.Vector3(sgn * 0.132 * sx, 0.142 * sy, 0.074 * sz),
        new THREE.Vector3(sgn * 0.134 * sx, 0.132 * sy, -0.056 * sz)
      ]);
      chestGrp.add(makePartMesh(new THREE.TubeGeometry(sweetCurve, 10, 0.013, 6, false), mats.gold, `MOD_LINA_SWEETHEART_${sgn < 0 ? 'R' : 'L'}`));
    }
    const ruby = makePartMesh(new THREE.OctahedronGeometry(0.034, 0), mats.ruby, 'MOD_LINA_BODICE_RUBY');
    ruby.position.set(0, 0.112 * sy, 0.150 * sz);
    chestGrp.add(ruby);
    const decol = makePartMesh(createUpwardLatheGeo([[0, 0.140 * sx], [0.55, 0.122 * sx], [1, 0.068 * sx]], 0.15 * sy, 14, 1.10, 0.78 * sz), mats.skin, 'MOD_LINA_DECOLLETAGE');
    decol.position.set(0, 0.135 * sy, 0.008);
    chestGrp.add(decol);
  } else if (torsoId === 'isoka_split_vest') {
    const hipBrief = makePartMesh(createUpwardLatheGeo([[0, 0.138 * wx], [0.45, 0.134 * wx], [0.85, 0.124 * wx], [1, 0.130 * wx]], 0.25 * sy, 14, 1.06, 0.80 * sz), mats.darkCloth, 'MOD_ISOKA_HIP');
    hipBrief.position.set(0, -0.05, 0);
    pelvGrp.add(hipBrief);
    const spineVest = makePartMesh(createUpwardLatheGeo([[0, 0.128 * wx], [0.38, 0.124 * wx], [0.74, 0.158 * sx], [1, 0.192 * sx]], 0.34 * sy, 14, 1.12, 0.82 * sz), mats.cloth, 'MOD_ISOKA_SPINE');
    spineVest.position.set(0, -0.07, 0.005);
    spineGrp.add(spineVest);
    const chestM = makePartMesh(createUpwardLatheGeo([[0, 0.144 * sx], [0.34, 0.192 * sx], [0.76, 0.228 * sx], [1, 0.146 * sx]], 0.35 * sy, 14, 1.16, 0.84 * sz), mats.cloth, 'MOD_ISOKA_CHEST');
    chestM.position.set(0, -0.03, 0.01);
    chestGrp.add(chestM);
    const halfVest = makePartMesh(new THREE.BoxGeometry(0.165 * sx, 0.25 * sy, 0.175 * sz), mats.ruby, 'MOD_ISOKA_SPLIT_SIDE');
    halfVest.position.set(0.088 * sx, 0.155 * sy, 0.032 * sz);
    chestGrp.add(halfVest);
    const heart = makePartMesh(new THREE.OctahedronGeometry(0.044, 0), mats.ruby, 'MOD_ISOKA_HEART');
    heart.position.set(-0.080 * sx, 0.185 * sy, 0.180 * sz);
    chestGrp.add(heart);
    const spade = makePartMesh(new THREE.OctahedronGeometry(0.044, 0), mats.gold, 'MOD_ISOKA_SPADE');
    spade.position.set(0.080 * sx, 0.185 * sy, 0.180 * sz);
    chestGrp.add(spade);
  } else if (torsoId === 'ronin_samurai_kimono') {
    const hipObi = makePartMesh(createUpwardLatheGeo([[0, 0.162 * wx], [0.5, 0.158 * wx], [1, 0.162 * wx]], 0.25 * sy, 14, 1.10, 0.86 * sz), mats.darkCloth, 'MOD_RONIN_HIP');
    hipObi.position.set(0, -0.04, 0);
    pelvGrp.add(hipObi);
    const spineK = makePartMesh(createUpwardLatheGeo([[0, 0.158 * wx], [0.45, 0.165 * wx], [1, 0.190 * sx]], 0.34 * sy, 14, 1.10, 0.86 * sz), mats.cloth, 'MOD_RONIN_SPINE');
    spineK.position.set(0, -0.07, 0.005);
    spineGrp.add(spineK);
    const chestK = makePartMesh(createUpwardLatheGeo([[0, 0.165 * sx], [0.4, 0.205 * sx], [0.82, 0.228 * sx], [1, 0.155 * sx]], 0.35 * sy, 14, 1.15, 0.86 * sz), mats.cloth, 'MOD_RONIN_CHEST');
    chestK.position.set(0, -0.03, 0.01);
    chestGrp.add(chestK);
  } else if (torsoId === 'brine_muscular_chest') {
    const hipS = makePartMesh(createUpwardLatheGeo([[0, 0.185 * wx], [0.5, 0.175 * wx], [1, 0.188 * wx]], 0.26 * sy, 14, 1.14, 0.90 * sz), mats.darkCloth, 'MOD_BRINE_HIP');
    hipS.position.set(0, -0.04, 0);
    pelvGrp.add(hipS);
    const abs = makePartMesh(createUpwardLatheGeo([[0, 0.172 * wx], [0.45, 0.184 * wx], [1, 0.218 * sx]], 0.34 * sy, 14, 1.15, 0.90 * sz), mats.skin, 'MOD_BRINE_ABS');
    abs.position.set(0, -0.07, 0.01);
    spineGrp.add(abs);
    const torso = makePartMesh(createUpwardLatheGeo([[0, 0.176 * sx], [0.30, 0.225 * sx], [0.68, 0.275 * sx], [0.92, 0.248 * sx], [1, 0.162 * sx]], 0.40 * sy, 14, 1.16, 0.92 * sz), mats.skin, 'MOD_BRINE_CHEST');
    torso.position.set(0, -0.03, 0.02);
    chestGrp.add(torso);
    for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
      const pec = makePartMesh(new THREE.SphereGeometry(0.11 * sx, 8, 7), mats.skin, `MOD_BRINE_PEC_${side}`);
      pec.scale.set(1.15, 0.80, 0.84);
      pec.position.set(sgn * 0.106 * sx, 0.20 * sy, 0.185 * sz);
      chestGrp.add(pec);
    }
  } else if (torsoId === 'conductor_tuxedo') {
    const hipSuit = makePartMesh(createUpwardLatheGeo([[0, 0.132 * wx], [0.5, 0.116 * wx], [1, 0.128 * wx]], 0.28 * sy, 14, 1.04, 0.82 * sz), mats.darkCloth, 'MOD_COND_HIP');
    hipSuit.position.set(0, -0.05, 0);
    pelvGrp.add(hipSuit);
    const spineSuit = makePartMesh(createUpwardLatheGeo([[0, 0.120 * wx], [0.45, 0.116 * wx], [1, 0.158 * sx]], 0.35 * sy, 14, 1.06, 0.84 * sz), mats.darkCloth, 'MOD_COND_SPINE');
    spineSuit.position.set(0, -0.08, 0.008);
    spineGrp.add(spineSuit);
    const suitChest = makePartMesh(createUpwardLatheGeo([[0, 0.138 * sx], [0.44, 0.184 * sx], [0.86, 0.212 * sx], [1, 0.132 * sx]], 0.36 * sy, 14, 1.14, 0.88 * sz), mats.darkCloth, 'MOD_COND_CHEST');
    suitChest.position.set(0, -0.03, -0.006);
    chestGrp.add(suitChest);
    const shirt = makePartMesh(new THREE.BoxGeometry(0.110 * sx, 0.29 * sy, 0.068 * sz), mats.ivory, 'MOD_COND_SHIRT');
    shirt.position.set(0, 0.13 * sy, 0.146 * sz);
    chestGrp.add(shirt);
    const cravat = makePartMesh(new THREE.BoxGeometry(0.072 * sx, 0.14 * sy, 0.045 * sz), mats.cloth, 'MOD_COND_CRAVAT');
    cravat.position.set(0, 0.185 * sy, 0.168 * sz);
    chestGrp.add(cravat);
    const brooch = makePartMesh(new THREE.OctahedronGeometry(0.034, 0), mats.gold, 'MOD_COND_BROOCH');
    brooch.position.set(0, 0.236 * sy, 0.188 * sz);
    chestGrp.add(brooch);
    for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
      const lapel = makePartMesh(new THREE.BoxGeometry(0.068 * sx, 0.30 * sy, 0.052 * sz), mats.darkCloth, `MOD_COND_LAPEL_${side}`);
      lapel.position.set(sgn * 0.086 * sx, 0.156 * sy, 0.156 * sz);
      lapel.rotation.z = -sgn * 0.17;
      chestGrp.add(lapel);
      const lGold = makePartMesh(new THREE.BoxGeometry(0.018 * sx, 0.30 * sy, 0.056 * sz), mats.gold, `MOD_COND_LAPEL_G_${side}`);
      lGold.position.set(sgn * 0.054 * sx, 0.156 * sy, 0.162 * sz);
      lGold.rotation.z = -sgn * 0.17;
      chestGrp.add(lGold);
      for (let bi = 0; bi < 3; bi++) {
        const btn = makePartMesh(new THREE.SphereGeometry(0.016, 6, 5), mats.gold, `MOD_COND_BTN_${side}_${bi}`);
        btn.position.set(sgn * 0.078 * sx, (0.03 + bi * 0.068) * sy, 0.172 * sz);
        chestGrp.add(btn);
      }
    }
  } else if (torsoId === 'vespa_banded_thorax') {
    const petiole = makePartMesh(createUpwardLatheGeo([[0, 0.088 * wx], [0.45, 0.068 * wx], [1, 0.128 * sx]], 0.24 * sy, 12, 1.0, 0.96 * sz), mats.darkCloth, 'MOD_VESPA_PETIOLE');
    petiole.position.set(0, -0.05, -0.02);
    spineGrp.add(petiole);
    const thorax = makePartMesh(createUpwardLatheGeo([[0, 0.14 * sx], [0.35, 0.21 * sx], [0.74, 0.23 * sx], [1, 0.13 * sx]], 0.35 * sy, 14, 1.10, 1.12 * sz), mats.chitin, 'MOD_VESPA_THORAX');
    thorax.position.set(0, -0.02, 0.03);
    chestGrp.add(thorax);
    for (let i = 0; i < 2; i++) {
      const band = makePartMesh(new THREE.TorusGeometry(0.205 * sx, 0.026, 6, 14), mats.darkCloth, `MOD_VESPA_BAND_${i}`);
      band.rotation.x = Math.PI * 0.5;
      band.position.set(0, (0.09 + i * 0.12) * sy, 0.03);
      chestGrp.add(band);
    }
  } else if (torsoId === 'moon_lupine_ribcage') {
    // Deep laterally-compressed canine thoracic ribcage + tucked predator loin (Moonhowl!)
    const loin = makePartMesh(createUpwardLatheGeo([[0, 0.135 * wx], [0.45, 0.102 * wx], [1, 0.118 * wx]], 0.30 * sy, 14, 0.90, 1.38 * sz), mats.darkCloth, 'MOD_MOON_LOIN');
    loin.position.set(0, -0.05, -0.02);
    pelvGrp.add(loin);
    const spineW = makePartMesh(createUpwardLatheGeo([[0, 0.115 * wx], [0.48, 0.145 * sx], [1, 0.192 * sx]], 0.36 * sy, 14, 0.88, 1.48 * sz), mats.cloth, 'MOD_MOON_RIBCAGE');
    spineW.position.set(0, -0.06, 0.02);
    spineGrp.add(spineW);
    const chestW = makePartMesh(createUpwardLatheGeo([[0, 0.175 * sx], [0.45, 0.215 * sx], [0.85, 0.185 * sx], [1, 0.125 * sx]], 0.34 * sy, 14, 0.92, 1.52 * sz), mats.cloth, 'MOD_MOON_THORAX');
    chestW.position.set(0, -0.03, 0.04);
    chestGrp.add(chestW);
    // Silver sternal fur ridge + obsidian spine armor plates
    for (let i = 0; i < 4; i++) {
      const scute = makePartMesh(new THREE.ConeGeometry(0.046 * sx, 0.14, 5), i % 2 === 0 ? mats.metal : mats.darkArmor, `MOD_MOON_SPINE_PLATE_${i}`);
      scute.position.set(0, (0.04 + i * 0.08) * sy, -0.18 * sz);
      scute.rotation.x = -0.78;
      chestGrp.add(scute);
    }
    const coreGem = makePartMesh(new THREE.OctahedronGeometry(0.045, 0), mats.glow, 'MOD_MOON_CHEST_MARK', { forceGlyph: '@' });
    coreGem.position.set(0, 0.15 * sy, 0.22 * sz);
    chestGrp.add(coreGem);
  } else if (torsoId === 'celestial_orb_core') {
    const orb = makePartMesh(new THREE.SphereGeometry(0.42, 18, 14), mats.cloth, 'MOD_ORB_CORE');
    orb.position.set(0, 0.16, 0);
    chestGrp.add(orb);
    const inner = makePartMesh(new THREE.OctahedronGeometry(0.26, 1), mats.glow, 'MOD_ORB_INNER_CORE');
    inner.position.set(0, 0.16, 0);
    chestGrp.add(inner);
    const haloRim = makePartMesh(new THREE.TorusGeometry(0.45, 0.024, 8, 28), mats.glow, 'MOD_ORB_AURA_HALO');
    haloRim.position.set(0, 0.16, -0.02);
    chestGrp.add(haloRim);
    const eqRing = makePartMesh(new THREE.TorusGeometry(0.435, 0.016, 6, 24), mats.gold, 'MOD_ORB_EQUATOR_BAND');
    eqRing.rotation.x = Math.PI * 0.5;
    eqRing.position.set(0, 0.14, 0);
    chestGrp.add(eqRing);
    const lowerCrest = makePartMesh(new THREE.ConeGeometry(0.16, 0.24, 8), mats.darkArmor, 'MOD_ORB_LOWER_CREST');
    lowerCrest.rotation.x = Math.PI;
    lowerCrest.position.set(0, -0.24, 0);
    chestGrp.add(lowerCrest);
  } else if (torsoId === 'gargantua_crag_torso') {
    const waistR = makePartMesh(new THREE.DodecahedronGeometry(0.28 * wx, 0), mats.darkArmor, 'MOD_GARG_WAIST_ROCK');
    waistR.scale.set(1.18, 0.92, 0.92 * sz);
    waistR.position.set(0, 0.06, 0);
    pelvGrp.add(waistR);
    const chestMain = makePartMesh(new THREE.DodecahedronGeometry(0.38 * sx, 0), mats.armor, 'MOD_GARG_CHEST_BOULDER');
    chestMain.scale.set(1.22, 0.96, 0.94 * sz);
    chestMain.position.set(0, 0.14 * sy, 0.02);
    chestGrp.add(chestMain);
    for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
      const pec = makePartMesh(new THREE.DodecahedronGeometry(0.21 * sx, 0), mats.armor, `MOD_GARG_PEC_${side}`);
      pec.scale.set(1.06, 0.88, 0.72 * sz);
      pec.position.set(sgn * 0.19 * sx, 0.18 * sy, 0.20 * sz);
      chestGrp.add(pec);
      const trap = makePartMesh(new THREE.DodecahedronGeometry(0.19 * sx, 0), mats.darkArmor, `MOD_GARG_TRAP_${side}`);
      trap.scale.set(1.15, 0.72, 0.95 * sz);
      trap.position.set(sgn * 0.24 * sx, 0.30 * sy, -0.02);
      chestGrp.add(trap);
    }
    const backCrag = makePartMesh(new THREE.DodecahedronGeometry(0.24 * sx, 0), mats.darkArmor, 'MOD_GARG_BACK_CRAG');
    backCrag.position.set(0, 0.18 * sy, -0.22 * sz);
    chestGrp.add(backCrag);
  } else if (torsoId === 'dread_mech_hull') {
    const pelvPlate = makePartMesh(new THREE.BoxGeometry(0.46 * wx, 0.24 * sy, 0.34 * sz), mats.darkCloth, 'MOD_DREAD_PELVIS');
    pelvPlate.position.set(0, 0.04, 0);
    pelvGrp.add(pelvPlate);
    const hull = makePartMesh(createUpwardLatheGeo([[0, 0.22 * sx], [0.45, 0.32 * sx], [0.85, 0.34 * sx], [1, 0.22 * sx]], 0.44 * sy, 12, 1.18, 0.88 * sz), mats.armor, 'MOD_DREAD_HULL');
    hull.position.set(0, -0.06, 0);
    chestGrp.add(hull);
    const plate = makePartMesh(new THREE.BoxGeometry(0.52 * sx, 0.30 * sy, 0.38 * sz), mats.armor, 'MOD_DREAD_BREASTPLATE');
    plate.position.set(0, 0.16 * sy, 0.04);
    chestGrp.add(plate);
    const grille = makePartMesh(new THREE.BoxGeometry(0.28 * sx, 0.18 * sy, 0.10 * sz), mats.darkCloth, 'MOD_DREAD_GRILLE');
    grille.position.set(0, 0.14 * sy, 0.22 * sz);
    chestGrp.add(grille);
    const core = makePartMesh(new THREE.CylinderGeometry(0.062 * sx, 0.062 * sx, 0.08, 10), mats.glow, 'MOD_DREAD_CORE', { forceGlyph: '@' });
    core.rotation.x = Math.PI * 0.5;
    core.position.set(0, 0.16 * sy, 0.25 * sz);
    chestGrp.add(core);
  } else if (torsoId === 'oracle_chest_clock') {
    const chestB = makePartMesh(createUpwardLatheGeo([[0, 0.16 * sx], [0.55, 0.24 * sx], [1, 0.17 * sx]], 0.40 * sy, 14, 1.0, sz), mats.cloth, 'MOD_ORACLE_TORSO');
    chestB.position.set(0, -0.04, 0);
    chestGrp.add(chestB);
    const dial = makePartMesh(new THREE.CylinderGeometry(0.28 * sx, 0.28 * sx, 0.06, 20), mats.darkCloth, 'MOD_ORACLE_DIAL');
    dial.rotation.x = Math.PI * 0.5;
    dial.position.set(0, 0.14 * sy, 0.21 * sz);
    chestGrp.add(dial);
    const bezel = makePartMesh(new THREE.TorusGeometry(0.285 * sx, 0.032, 7, 24), mats.gold, 'MOD_ORACLE_BEZEL');
    bezel.position.set(0, 0.14 * sy, 0.24 * sz);
    chestGrp.add(bezel);
    for (let h = 0; h < 12; h++) {
      const a = (h / 12) * Math.PI * 2;
      const tick = makePartMesh(new THREE.BoxGeometry(0.018 * sx, 0.046 * sy, 0.024), mats.gold, `MOD_ORACLE_NUM_${h}`);
      tick.position.set(Math.sin(a) * 0.225 * sx, 0.14 * sy + Math.cos(a) * 0.225 * sx, 0.245 * sz);
      tick.rotation.z = -a;
      chestGrp.add(tick);
    }
    const hHand = makePartMesh(new THREE.BoxGeometry(0.026, 0.14, 0.022), mats.gold, 'MOD_ORACLE_HOUR_HAND');
    hHand.position.set(-0.045, 0.19 * sy, 0.258 * sz);
    hHand.rotation.z = 0.72;
    chestGrp.add(hHand);
    const mHand = makePartMesh(new THREE.BoxGeometry(0.020, 0.20, 0.022), mats.gold, 'MOD_ORACLE_MIN_HAND');
    mHand.position.set(0.055, 0.21 * sy, 0.262 * sz);
    mHand.rotation.z = -0.58;
    chestGrp.add(mHand);
  } else if (torsoId === 'thorn_wooden_ribcage') {
    const trunk = makePartMesh(createUpwardLatheGeo([[0, 0.16 * wx], [0.5, 0.12 * wx], [1, 0.15 * sx]], 0.48 * sy, 8), mats.armor, 'MOD_THORN_TRUNK');
    trunk.position.set(0, -0.04, -0.06);
    chestGrp.add(trunk);
    const ember = makePartMesh(new THREE.OctahedronGeometry(0.085, 0), mats.glow, 'MOD_THORN_EMBER', { forceGlyph: '@' });
    ember.position.set(0, 0.16 * sy, 0.06);
    chestGrp.add(ember);
    for (let r = 0; r < 3; r++) {
      const ry = (0.04 + r * 0.105) * sy;
      const rad = (0.18 + r * 0.032) * sx;
      for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
        const ribC = new THREE.CatmullRomCurve3([
          new THREE.Vector3(sgn * 0.06 * sx, ry, -0.10 * sz),
          new THREE.Vector3(sgn * rad, ry - 0.01, 0.02 * sz),
          new THREE.Vector3(sgn * rad * 0.42, ry - 0.04, 0.17 * sz)
        ]);
        chestGrp.add(makePartMesh(new THREE.TubeGeometry(ribC, 8, 0.030, 6, false), mats.metal, `MOD_THORN_RIB_${side}_${r}`));
      }
    }
  } else if (torsoId === 'shark_scarred_torso') {
    const waist = makePartMesh(createUpwardLatheGeo([[0, 0.22 * wx], [0.5, 0.19 * wx], [1, 0.20 * wx]], 0.26 * sy, 12, 1.12, 0.90 * sz), mats.chitin, 'MOD_LEV_WAIST');
    waist.position.set(0, -0.02, 0);
    pelvGrp.add(waist);
    const chestM = makePartMesh(createUpwardLatheGeo([[0, 0.20 * sx], [0.55, 0.29 * sx], [1, 0.19 * sx]], 0.42 * sy, 14, 1.16, 0.92 * sz), mats.chitin, 'MOD_LEV_CHEST');
    chestM.position.set(0, -0.04, 0);
    chestGrp.add(chestM);
    const belly = makePartMesh(new THREE.SphereGeometry(0.21 * sx, 12, 10), mats.skin, 'MOD_LEV_BELLY');
    belly.scale.set(0.96, 1.28, 0.56);
    belly.position.set(0, 0.14 * sy, 0.16 * sz);
    chestGrp.add(belly);
    const scar = makePartMesh(new THREE.BoxGeometry(0.24 * sx, 0.034, 0.05), mats.ruby, 'MOD_LEV_SCAR');
    scar.position.set(-0.04 * sx, 0.21 * sy, 0.27 * sz);
    scar.rotation.z = 0.45;
    chestGrp.add(scar);
    const dorsal = makePartMesh(createExtrudedGeo([[0, 0], [0, 0.62], [-0.42, 0.38], [-0.24, 0.04]], 0.052, 0.008), mats.chitin, 'MOD_LEV_DORSAL_FIN');
    dorsal.rotation.y = Math.PI * 0.5;
    dorsal.position.set(0, 0.04 * sy, -0.20 * sz);
    chestGrp.add(dorsal);
  } else if (torsoId === 'wobble_penguin_coat') {
    const body = makePartMesh(createUpwardLatheGeo([[0, 0.24 * wx], [0.35, 0.30 * wx], [0.75, 0.28 * sx], [1, 0.20 * sx]], 0.64 * sy, 14, 1.06, 0.96 * sz), mats.darkCloth, 'MOD_WOBBLE_BODY');
    body.position.set(0, -0.10, 0);
    pelvGrp.add(body);
    const belly = makePartMesh(new THREE.SphereGeometry(0.24 * sx, 12, 10), mats.ivory, 'MOD_WOBBLE_BELLY');
    belly.scale.set(0.92, 1.24, 0.62);
    belly.position.set(0, 0.14 * sy, 0.18 * sz);
    pelvGrp.add(belly);
    const sash = makePartMesh(new THREE.BoxGeometry(0.10 * sx, 0.48 * sy, 0.08), mats.gold, 'MOD_WOBBLE_SASH');
    sash.position.set(0, 0.14 * sy, 0.28 * sz);
    sash.rotation.z = -0.34;
    chestGrp.add(sash);
    for (let b = 0; b < 3; b++) {
      const btn = makePartMesh(new THREE.SphereGeometry(0.022, 6, 5), mats.gold, `MOD_WOBBLE_BTN_${b}`);
      btn.position.set(0, (-0.02 + b * 0.11) * sy, 0.31 * sz);
      chestGrp.add(btn);
    }
  } else if (torsoId === 'bear_x_harness' || torsoId === 'bear_red_chest_armor') {
    const isRedArmor = torsoId === 'bear_red_chest_armor';
    const belly = makePartMesh(new THREE.SphereGeometry(0.28 * wx, 14, 12), mats.cloth, 'MOD_BEAR_BELLY');
    belly.scale.set(1.10, 1.04, 1.02 * sz);
    belly.position.set(0, 0.08, 0.04);
    pelvGrp.add(belly);
    const chestM = makePartMesh(
      createUpwardLatheGeo([[0, 0.27 * sx], [0.5, 0.32 * sx], [0.85, 0.28 * sx], [1, 0.18 * sx]], 0.38 * sy, 14, 1.12, 0.96 * sz),
      isRedArmor ? mats.redCloth : mats.cloth,
      isRedArmor ? 'MOD_BEAR_RED_SHIRT' : 'MOD_BEAR_CHEST'
    );
    chestM.position.set(0, -0.02, 0.02);
    chestGrp.add(chestM);
    if (isRedArmor) {
      const plate = makePartMesh(
        createUpwardLatheGeo([[0, 0.25 * sx], [0.48, 0.34 * sx], [0.85, 0.30 * sx], [1, 0.20 * sx]], 0.32 * sy, 14, 1.16, 1.02 * sz),
        mats.redArmor, 'MOD_BEAR_RED_CHEST_ARMOR'
      );
      plate.position.set(0, 0.04, 0.03);
      chestGrp.add(plate);
      const collarRim = makePartMesh(new THREE.TorusGeometry(0.20 * sx, 0.038, 7, 14), mats.redArmor, 'MOD_BEAR_RED_COLLAR');
      collarRim.rotation.x = Math.PI * 0.5;
      collarRim.position.set(0, 0.35 * sy, 0.03);
      chestGrp.add(collarRim);
      const crest = makePartMesh(new THREE.CylinderGeometry(0.072, 0.072, 0.04, 6), mats.gold, 'MOD_BEAR_HONEY_CREST');
      crest.rotation.x = Math.PI * 0.5;
      crest.position.set(0, 0.19 * sy, 0.31 * sz);
      chestGrp.add(crest);
    }
    for (const sgn of [-1, 1]) {
      const strap = makePartMesh(new THREE.BoxGeometry(0.075 * sx, 0.54 * sy, 0.40 * sz), mats.darkArmor, `MOD_BEAR_XSTRAP_${sgn > 0 ? 'L' : 'R'}`);
      strap.position.set(0, 0.16 * sy, 0.04);
      strap.rotation.z = sgn * 0.54;
      chestGrp.add(strap);
      const stud = makePartMesh(new THREE.SphereGeometry(0.026, 6, 5), mats.gold, `MOD_BEAR_STUD_${sgn > 0 ? 'L' : 'R'}`);
      stud.position.set(sgn * 0.11 * sx, 0.22 * sy, 0.26 * sz);
      chestGrp.add(stud);
    }
  } else if (torsoId === 'indie_duster_jacket') {
    const hip = makePartMesh(createUpwardLatheGeo([[0, 0.145 * wx], [1, 0.138 * wx]], 0.24 * sy, 12, 1.04, 0.84 * sz), mats.darkCloth, 'MOD_INDIE_HIP');
    pelvGrp.add(hip);
    const shirt = makePartMesh(createUpwardLatheGeo([[0, 0.14 * sx], [0.55, 0.19 * sx], [1, 0.14 * sx]], 0.36 * sy, 12, 1.06, 0.86 * sz), mats.metal, 'MOD_INDIE_SHIRT');
    chestGrp.add(shirt);
    for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
      const lapel = makePartMesh(new THREE.BoxGeometry(0.11 * sx, 0.38 * sy, 0.25 * sz), mats.armor, `MOD_INDIE_JACKET_${side}`);
      lapel.position.set(sgn * 0.135 * sx, 0.16 * sy, 0.01);
      chestGrp.add(lapel);
    }
    const strap = makePartMesh(new THREE.BoxGeometry(0.055 * sx, 0.52 * sy, 0.28 * sz), mats.armor, 'MOD_INDIE_SATCHEL_STRAP');
    strap.position.set(0, 0.14 * sy, 0.02);
    strap.rotation.z = -0.62;
    chestGrp.add(strap);
    const buckle = makePartMesh(new THREE.BoxGeometry(0.065, 0.055, 0.04), mats.gold, 'MOD_INDIE_STRAP_BUCKLE');
    buckle.position.set(0.05 * sx, 0.16 * sy, 0.17 * sz);
    chestGrp.add(buckle);
  } else if (torsoId === 'sora_open_hoodie') {
    const hip = makePartMesh(createUpwardLatheGeo([[0, 0.16 * wx], [1, 0.15 * wx]], 0.24 * sy, 12, 1.06, 0.88 * sz), mats.darkCloth, 'MOD_SORA_HIP');
    pelvGrp.add(hip);
    const tee = makePartMesh(createUpwardLatheGeo([[0, 0.145 * sx], [0.55, 0.18 * sx], [1, 0.14 * sx]], 0.34 * sy, 12, 1.05, 0.86 * sz), mats.ivory, 'MOD_SORA_WHITE_TEE');
    chestGrp.add(tee);
    for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
      const sideJ = makePartMesh(new THREE.BoxGeometry(0.125 * sx, 0.36 * sy, 0.24 * sz), mats.cloth, `MOD_SORA_HOODIE_${side}`);
      sideJ.position.set(sgn * 0.115 * sx, 0.14 * sy, 0.0);
      chestGrp.add(sideJ);
    }
    const jBack = makePartMesh(new THREE.BoxGeometry(0.32 * sx, 0.36 * sy, 0.12 * sz), mats.cloth, 'MOD_SORA_HOODIE_BACK');
    jBack.position.set(0, 0.14 * sy, -0.09 * sz);
    chestGrp.add(jBack);
    const pendant = makePartMesh(new THREE.OctahedronGeometry(0.036, 0), mats.gold, 'MOD_SORA_CROWN_PENDANT');
    pendant.position.set(0, 0.22 * sy, 0.16 * sz);
    chestGrp.add(pendant);
  } else {
    // frost_empress_robe
    const hipF = makePartMesh(createUpwardLatheGeo([[0, 0.142 * wx], [0.5, 0.120 * wx], [1, 0.104 * wx]], 0.26 * sy, 14, 1.05, 0.80 * sz), mats.darkCloth, 'MOD_FROST_HIP');
    hipF.position.set(0, -0.05, 0);
    pelvGrp.add(hipF);
    const spineF = makePartMesh(createUpwardLatheGeo([[0, 0.106 * wx], [0.45, 0.096 * wx], [1, 0.150 * sx]], 0.34 * sy, 14, 1.05, 0.80 * sz), mats.cloth, 'MOD_FROST_SPINE');
    spineF.position.set(0, -0.07, 0.005);
    spineGrp.add(spineF);
    const chestF = makePartMesh(createUpwardLatheGeo([[0, 0.126 * sx], [0.46, 0.172 * sx], [0.85, 0.178 * sx], [1, 0.126 * sx]], 0.30 * sy, 14, 1.08, 0.84 * sz), mats.cloth, 'MOD_FROST_BODICE');
    chestF.position.set(0, -0.03, 0.01);
    chestGrp.add(chestF);
    const gem = makePartMesh(new THREE.OctahedronGeometry(0.046, 0), mats.glow, 'MOD_FROST_GEM', { forceGlyph: '@' });
    gem.position.set(0, 0.16 * sy, 0.158 * sz);
    chestGrp.add(gem);
    for (const sgn of [-1, 1]) {
      const stay = makePartMesh(new THREE.CylinderGeometry(0.010, 0.008, 0.26 * sy, 6), mats.gold, `MOD_FROST_STAY_${sgn < 0 ? 'R' : 'L'}`);
      stay.position.set(sgn * 0.075 * sx, 0.10 * sy, 0.142 * sz);
      stay.rotation.z = -sgn * 0.12;
      chestGrp.add(stay);
    }
  }
}

function buildForgeGear(radius, thickness, teethCount, mat, prefix) {
  const g = new THREE.Group();
  g.add(makePartMesh(new THREE.TorusGeometry(radius, thickness, 6, 20), mat, `${prefix}_RIM`));
  const hub = makePartMesh(new THREE.CylinderGeometry(radius * 0.28, radius * 0.28, thickness * 1.4, 8), mat, `${prefix}_HUB`);
  hub.rotation.x = Math.PI * 0.5;
  g.add(hub);
  for (let s = 0; s < 4; s++) {
    const spoke = makePartMesh(new THREE.BoxGeometry(radius * 1.85, thickness * 0.7, thickness * 0.8), mat, `${prefix}_SPOKE_${s}`);
    spoke.rotation.z = (s / 4) * Math.PI;
    g.add(spoke);
  }
  for (let i = 0; i < teethCount; i++) {
    const a = (i / teethCount) * Math.PI * 2;
    const tooth = makePartMesh(new THREE.BoxGeometry(thickness * 1.35, radius * 0.24, thickness * 1.2), mat, `${prefix}_TOOTH_${i}`);
    tooth.position.set(Math.cos(a) * (radius + radius * 0.11), Math.sin(a) * (radius + radius * 0.11), 0);
    tooth.rotation.z = a - Math.PI * 0.5;
    g.add(tooth);
  }
  return g;
}

// 6. SHOULDERS & PAULDRONS
function attachShouldersPart(rig, shId, mats, sx, sy, sz, tracker) {
  const chestGrp = makeSlotGroup(rig.bones.chest, 'slot_shoulders_chest', 0, tracker);
  const clavR = makeSlotGroup(rig.bones.clavicle_R, 'slot_shoulders_R', -1, tracker);
  const clavL = makeSlotGroup(rig.bones.clavicle_L, 'slot_shoulders_L', 1, tracker);

  if (shId === 'bare_collarbones') {
    for (const [sgn, side, grp] of [[-1, 'R', clavR], [1, 'L', clavL]]) {
      const clavCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sgn * 0.022 * sx, 0.228 * sy, 0.088 * sz),
        new THREE.Vector3(sgn * 0.095 * sx, 0.236 * sy, 0.076 * sz),
        new THREE.Vector3(sgn * 0.168 * sx, 0.224 * sy, 0.028 * sz)
      ]);
      chestGrp.add(makePartMesh(new THREE.TubeGeometry(clavCurve, 8, 0.020, 6, false), mats.skinBright, `MOD_LINA_COLLARBONE_${side}`));
      const sGeo = new THREE.SphereGeometry(0.064 * sx, 10, 8);
      sGeo.scale(1.14, 0.92, 0.96);
      const bare = makePartMesh(sGeo, mats.skin, `MOD_LINA_BARE_SHOULDER_${side}`);
      bare.position.set(sgn * 0.115 * sx, 0.010, 0.004);
      grp.add(bare);
    }
  } else if (shId === 'isoka_tailored_caps') {
    for (const [sgn, side, grp] of [[-1, 'R', clavR], [1, 'L', clavL]]) {
      const cap = makePartMesh(new THREE.SphereGeometry(0.090 * sx, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.50), mats.cloth, `MOD_ISOKA_SH_CAP_${side}`);
      cap.scale.set(1.22, 0.62, 0.94);
      cap.position.set(sgn * 0.124 * sx, 0.028, 0);
      grp.add(cap);
      const rim = makePartMesh(new THREE.BoxGeometry(0.115 * sx, 0.020, 0.125 * sz), mats.gold, `MOD_ISOKA_SH_TRIM_${side}`);
      rim.position.set(sgn * 0.132 * sx, 0.056, 0);
      rim.rotation.z = -sgn * 0.20;
      grp.add(rim);
    }
  } else if (shId === 'ronin_kataginu_plates') {
    for (const [sgn, side, grp] of [[-1, 'R', clavR], [1, 'L', clavL]]) {
      const sh = makePartMesh(new THREE.BoxGeometry(0.175 * sx, 0.105, 0.205 * sz), mats.cloth, `MOD_RONIN_KATAGINU_${side}`);
      sh.position.set(sgn * 0.122 * sx, 0.045, 0);
      sh.rotation.z = -sgn * 0.12;
      grp.add(sh);
      const trim = makePartMesh(new THREE.BoxGeometry(0.185 * sx, 0.026, 0.215 * sz), mats.darkCloth, `MOD_RONIN_SH_TRIM_${side}`);
      trim.position.set(sgn * 0.125 * sx, 0.094, 0);
      trim.rotation.z = -sgn * 0.12;
      grp.add(trim);
    }
  } else if (shId === 'brine_gold_epaulettes') {
    for (const [sgn, side, grp] of [[-1, 'R', clavR], [1, 'L', clavL]]) {
      const ep = makePartMesh(new THREE.BoxGeometry(0.19 * sx, 0.068, 0.185 * sz), mats.gold, `MOD_BRINE_EPAULET_${side}`);
      ep.position.set(sgn * 0.135 * sx, 0.068, -0.02);
      ep.rotation.z = -sgn * 0.20;
      grp.add(ep);
      const lapel = makePartMesh(createCurvedPanelGeo((v) => 0.16 + v * 0.12, (v) => -0.05 - v * 0.16, (v) => sgn * (0.19 * sx + v * 0.08), 1.12, 7, 4, 0.05), mats.cloth, `MOD_BRINE_COAT_FLANK_${side}`);
      lapel.position.set(0, 0.26 * sy, -0.04);
      chestGrp.add(lapel);
    }
  } else if (shId === 'conductor_jojo_mantle') {
    for (const [sgn, side, grp] of [[-1, 'R', clavR], [1, 'L', clavL]]) {
      const wing = makePartMesh(createUpwardLatheGeo([[0, 0.122 * sx], [0.45, 0.182 * sx], [0.85, 0.162 * sx], [1, 0.062 * sx]], 0.15, 10, 1.45, 1.06), mats.cloth, `MOD_COND_MANTLE_${side}`);
      wing.position.set(sgn * 0.14 * sx, 0.035, -0.01);
      wing.rotation.z = -sgn * 0.18;
      grp.add(wing);
      const ep = makePartMesh(new THREE.TorusGeometry(0.11 * sx, 0.020, 6, 12, Math.PI * 1.15), mats.gold, `MOD_COND_EPAUL_${side}`);
      ep.position.set(sgn * 0.16 * sx, 0.086, 0.025);
      ep.rotation.set(0.32, sgn * 0.25, -sgn * 0.22);
      grp.add(ep);
      const clasp = makePartMesh(new THREE.OctahedronGeometry(0.036, 0), mats.gold, `MOD_COND_CLASP_${side}`);
      clasp.position.set(sgn * 0.148 * sx, 0.24 * sy, 0.145 * sz);
      chestGrp.add(clasp);
    }
    const chainCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.148 * sx, 0.24 * sy, 0.155 * sz),
      new THREE.Vector3(0.0, 0.178 * sy, 0.186 * sz),
      new THREE.Vector3(0.148 * sx, 0.24 * sy, 0.155 * sz)
    ]);
    chestGrp.add(makePartMesh(new THREE.TubeGeometry(chainCurve, 10, 0.012, 6, false), mats.gold, 'MOD_COND_CHAIN'));
  } else if (shId === 'frost_ice_crystal_mantle') {
    for (const [sgn, side, grp] of [[-1, 'R', clavR], [1, 'L', clavL]]) {
      const cap = makePartMesh(new THREE.SphereGeometry(0.102 * sx, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.56), mats.armor, `MOD_FROST_SH_CAP_${side}`);
      cap.scale.set(1.24, 0.72, 1.02);
      cap.position.set(sgn * 0.128 * sx, 0.025, 0);
      grp.add(cap);
      for (let k = 0; k < 3; k++) {
        const spire = makePartMesh(new THREE.ConeGeometry(0.028 * sx, 0.18 + k * 0.045, 5), k === 1 ? mats.glow : mats.wing, `MOD_FROST_SH_SPIRE_${side}_${k}`);
        spire.position.set(sgn * (0.14 + k * 0.045) * sx, 0.08 + k * 0.02, -0.04 + k * 0.035);
        spire.rotation.z = -sgn * (0.35 + k * 0.22);
        grp.add(spire);
      }
    }
  } else if (shId === 'moon_crescent_mantle') {
    // Moonhowl's signature swept moonsteel shoulder armor + twin detachable upper crescents!
    for (const [sgn, side, grp] of [[-1, 'R', clavR], [1, 'L', clavL]]) {
      const plate = makePartMesh(new THREE.SphereGeometry(0.138 * sx, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.58), mats.darkArmor, `MOD_MOON_PAULDRON_${side}`);
      plate.scale.set(1.25, 0.80, 1.32);
      plate.position.set(sgn * 0.13 * sx, 0.045, 0.02);
      plate.rotation.z = -sgn * 0.18;
      grp.add(plate);
      const crescent = makePartMesh(new THREE.TorusGeometry(0.145 * sx, 0.024, 6, 14, Math.PI * 1.25), mats.glow, `MOD_MOON_CRESCENT_${side}`, { forceGlyph: '✦' });
      crescent.position.set(sgn * 0.18 * sx, 0.185, -0.02);
      crescent.rotation.set(0.28, sgn * 0.32, -sgn * 0.45);
      grp.add(crescent);
    }
    const ruff = makePartMesh(new THREE.TorusGeometry(0.185 * sx, 0.048, 7, 14), mats.metal, 'MOD_MOON_SHOULDER_MANE');
    ruff.rotation.x = Math.PI * 0.48;
    ruff.position.set(0, 0.24 * sy, 0.02);
    chestGrp.add(ruff);
  } else if (shId === 'dread_bolted_pauldrons') {
    for (const [sgn, side, grp] of [[-1, 'R', clavR], [1, 'L', clavL]]) {
      const dome = makePartMesh(new THREE.SphereGeometry(0.20 * sx, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.65), mats.armor, `MOD_DREAD_PAULDRON_${side}`);
      dome.scale.set(1.12, 0.94, 1.05);
      dome.position.set(sgn * 0.14 * sx, 0.06, 0);
      dome.rotation.z = -sgn * 0.22;
      grp.add(dome);
      const rim = makePartMesh(new THREE.TorusGeometry(0.195 * sx, 0.022, 6, 14), mats.metal, `MOD_DREAD_RIM_${side}`);
      rim.rotation.y = Math.PI * 0.5;
      rim.position.set(sgn * 0.13 * sx, 0.03, 0);
      grp.add(rim);
      const stack = makePartMesh(new THREE.CylinderGeometry(0.056 * sx, 0.070 * sx, 0.44 * sy, 8), mats.darkCloth, `MOD_DREAD_EXHAUST_${side}`);
      stack.position.set(sgn * 0.20 * sx, 0.36 * sy, -0.20 * sz);
      stack.rotation.set(-0.26, 0, -sgn * 0.28);
      chestGrp.add(stack);
      const tip = makePartMesh(new THREE.CylinderGeometry(0.065 * sx, 0.056 * sx, 0.07, 8), mats.metal, `MOD_DREAD_EXHAUST_TIP_${side}`);
      tip.position.set(sgn * 0.26 * sx, 0.56 * sy, -0.25 * sz);
      tip.rotation.set(-0.26, 0, -sgn * 0.28);
      chestGrp.add(tip);
    }
  } else if (shId === 'oracle_clockwork_gears') {
    const gCfgs = [
      [-0.44 * sx, 0.42 * sy, -0.22 * sz, 0.32 * sx, 0.032, 10, mats.gold, 'MOD_ORACLE_GEAR_BR'],
      [-0.34 * sx, 0.14 * sy, -0.25 * sz, 0.21 * sx, 0.024, 8, mats.metal, 'MOD_ORACLE_GEAR_SR'],
      [ 0.46 * sx, 0.38 * sy, -0.22 * sz, 0.30 * sx, 0.032, 10, mats.metal, 'MOD_ORACLE_GEAR_BL'],
      [ 0.32 * sx, 0.64 * sy, -0.24 * sz, 0.19 * sx, 0.022, 8, mats.gold, 'MOD_ORACLE_GEAR_SL']
    ];
    for (const [gx, gy, gz, r, th, teeth, mat, gid] of gCfgs) {
      const gr = buildForgeGear(r, th, teeth, mat, gid);
      gr.position.set(gx, gy, gz);
      chestGrp.add(gr);
    }
  } else if (shId === 'thorn_bark_branches') {
    for (const [sgn, side, grp] of [[-1, 'R', clavR], [1, 'L', clavL]]) {
      const knot = makePartMesh(new THREE.DodecahedronGeometry(0.14 * sx, 0), mats.armor, `MOD_THORN_SH_KNOT_${side}`);
      knot.position.set(sgn * 0.12 * sx, 0.04, 0);
      grp.add(knot);
      for (let b = 0; b < 3; b++) {
        const sp = makePartMesh(new THREE.ConeGeometry(0.038 * sx, (0.28 + b * 0.08) * sy, 5), mats.metal, `MOD_THORN_SH_BR_${side}_${b}`);
        sp.position.set(sgn * (0.14 + b * 0.04) * sx, 0.14 + b * 0.05, -0.02 + b * 0.03);
        sp.rotation.z = -sgn * (0.35 + b * 0.22);
        grp.add(sp);
      }
    }
  } else if (shId === 'bear_studded_pads') {
    for (const [sgn, side, grp] of [[-1, 'R', clavR], [1, 'L', clavL]]) {
      const pad = makePartMesh(new THREE.SphereGeometry(0.13 * sx, 9, 7, 0, Math.PI * 2, 0, Math.PI * 0.58), mats.darkArmor, `MOD_BEAR_PAD_${side}`);
      pad.position.set(sgn * 0.11 * sx, 0.04, 0);
      grp.add(pad);
      for (let k = 0; k < 2; k++) {
        const st = makePartMesh(new THREE.SphereGeometry(0.024, 6, 5), mats.gold, `MOD_BEAR_PAD_STUD_${side}_${k}`);
        st.position.set(sgn * (0.12 + k * 0.05) * sx, 0.13 - k * 0.02, 0.05 * sz);
        grp.add(st);
      }
    }
  } else if (shId === 'banan_royal_puffs') {
    for (const [sgn, side, grp] of [[-1, 'R', clavR], [1, 'L', clavL]]) {
      const puff = makePartMesh(new THREE.SphereGeometry(0.105 * sx, 9, 7, 0, Math.PI * 2, 0, Math.PI * 0.55), mats.armor, `MOD_BANAN_PUFF_${side}`);
      puff.scale.set(1.22, 0.68, 0.94);
      puff.position.set(sgn * 0.11 * sx, 0.03, 0);
      grp.add(puff);
      const trim = makePartMesh(new THREE.TorusGeometry(0.095 * sx, 0.015, 5, 12), mats.gold, `MOD_BANAN_PUFF_RIM_${side}`);
      trim.rotation.x = Math.PI * 0.5;
      trim.position.set(sgn * 0.11 * sx, 0.01, 0);
      grp.add(trim);
    }
  } else if (shId === 'pip_orb_shoulder_wisps') {
    for (const [sgn, side, grp] of [[-1, 'R', clavR], [1, 'L', clavL]]) {
      const ring = makePartMesh(new THREE.TorusGeometry(0.12, 0.016, 6, 14), mats.gold, `MOD_ORB_SH_RING_${side}`);
      ring.rotation.y = Math.PI * 0.35 * sgn;
      ring.position.set(sgn * 0.12, 0.04, 0);
      grp.add(ring);
      for (let m = 0; m < 2; m++) {
        const mote = makePartMesh(new THREE.OctahedronGeometry(0.042, 0), mats.glow, `MOD_ORB_SH_MOTE_${side}_${m}`, { forceGlyph: '✦' });
        mote.position.set(sgn * (0.16 + m * 0.08), 0.10 - m * 0.12, 0.08);
        grp.add(mote);
      }
    }
  } else {
    // heavy_spiked_pauldrons
    for (const [sgn, side, grp] of [[-1, 'R', clavR], [1, 'L', clavL]]) {
      const dome = makePartMesh(new THREE.SphereGeometry(0.125 * sx, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.58), mats.darkArmor, `MOD_HEAVY_PAULDRON_${side}`);
      dome.scale.set(1.22, 0.82, 1.08);
      dome.position.set(sgn * 0.14 * sx, 0.032, 0);
      dome.rotation.z = -sgn * 0.22;
      grp.add(dome);
      const spike = makePartMesh(new THREE.ConeGeometry(0.028 * sx, 0.14, 5), mats.gold, `MOD_PAULDRON_SPIKE_${side}`);
      spike.position.set(sgn * 0.22 * sx, 0.11, 0);
      spike.rotation.z = -sgn * 0.65;
      grp.add(spike);
    }
  }
}

// 7. WAIST, BELT & SASH
function attachWaistPart(rig, waistId, mats, sx, sz, waistMul, tracker) {
  const grp = makeSlotGroup(rig.bones.pelvis, 'slot_waist', 0, tracker);
  const wx = sx * waistMul;

  if (waistId === 'lina_filigree_belt_gem') {
    const beltGeo = new THREE.TorusGeometry(0.132 * wx, 0.020, 8, 18);
    beltGeo.rotateX(Math.PI * 0.5);
    beltGeo.scale(1.06, 1.0, 0.80 * sz);
    const belt = makePartMesh(beltGeo, mats.gold, 'MOD_LINA_BELT');
    belt.position.set(0, 0.06, 0.008);
    grp.add(belt);
    const gem = makePartMesh(new THREE.OctahedronGeometry(0.038, 0), mats.ruby, 'MOD_LINA_BELT_GEM');
    gem.position.set(0, 0.05, 0.118 * sz * wx);
    grp.add(gem);
  } else if (waistId === 'isoka_diamond_belt') {
    const belt = makePartMesh(new THREE.TorusGeometry(0.148 * wx, 0.022, 6, 14), mats.gold, 'MOD_ISOKA_BELT');
    belt.rotation.x = Math.PI * 0.5;
    belt.scale.set(1.06, 0.80 * sz, 1.0);
    belt.position.set(0, 0.065, 0.006);
    grp.add(belt);
    const buckle = makePartMesh(new THREE.OctahedronGeometry(0.048, 0), mats.ruby, 'MOD_ISOKA_BUCKLE');
    buckle.scale.set(0.95, 1.25, 0.42);
    buckle.position.set(0, 0.065, 0.138 * sz * wx);
    grp.add(buckle);
  } else if (waistId === 'ronin_obi_knot_saya') {
    const knot = makePartMesh(new THREE.BoxGeometry(0.11 * wx, 0.085, 0.075), mats.cloth, 'MOD_RONIN_OBI_KNOT');
    knot.position.set(0.05 * wx, 0.08, 0.158 * sz * wx);
    grp.add(knot);
    const scabbard = makePartMesh(createExtrudedGeo([
      [-0.018, -0.58], [-0.012, -0.10], [0.008, 0.34], [0.044, 0.62],
      [0.072, 0.60], [0.036, 0.32], [0.016, -0.10], [0.012, -0.58]
    ], 0.032, 0.006), mats.darkCloth, 'MOD_RONIN_HIP_SAYA');
    scabbard.position.set(0.21 * wx, 0.04, -0.16);
    scabbard.rotation.x = Math.PI * 0.44;
    scabbard.rotation.z = 0.16;
    grp.add(scabbard);
  } else if (waistId === 'brine_corsair_sash') {
    const sash = makePartMesh(createUpwardLatheGeo([[0, 0.195 * wx], [0.5, 0.185 * wx], [1, 0.198 * wx]], 0.18, 14, 1.12, 0.90 * sz), mats.ruby, 'MOD_BRINE_SASH');
    sash.position.set(0, 0.02, 0);
    grp.add(sash);
    const buckle = makePartMesh(new THREE.BoxGeometry(0.14 * wx, 0.11, 0.075), mats.gold, 'MOD_BRINE_BUCKLE');
    buckle.position.set(0, 0.10, 0.19 * sz * wx);
    grp.add(buckle);
  } else if (waistId === 'conductor_gold_cummerbund') {
    const band = makePartMesh(createUpwardLatheGeo([[0, 0.132 * wx], [0.5, 0.126 * wx], [1, 0.132 * wx]], 0.068, 14, 1.08, 0.86 * sz), mats.gold, 'MOD_COND_CUMMERBUND');
    band.position.set(0, 0.03, 0.006);
    grp.add(band);
  } else if (waistId === 'frost_cryo_sash') {
    const sash = makePartMesh(new THREE.TorusGeometry(0.136 * wx, 0.022, 8, 16), mats.ivory, 'MOD_FROST_WAIST_SASH');
    sash.rotation.x = Math.PI * 0.5;
    sash.scale.set(1.06, 0.82 * sz, 1.0);
    sash.position.set(0, 0.055, 0.008);
    grp.add(sash);
    const flake = makePartMesh(new THREE.OctahedronGeometry(0.046, 0), mats.glow, 'MOD_FROST_WAIST_CRYSTAL', { forceGlyph: '♦' });
    flake.position.set(0, 0.052, 0.128 * sz * wx);
    grp.add(flake);
  } else if (waistId === 'moon_obsidian_belt') {
    const band = makePartMesh(new THREE.TorusGeometry(0.142 * wx, 0.026, 6, 14), mats.darkArmor, 'MOD_MOON_LOIN_BAND');
    band.rotation.x = Math.PI * 0.5;
    band.scale.set(0.95, 1.24 * sz, 1.0);
    band.position.set(0, 0.04, -0.02);
    grp.add(band);
    const cl = makePartMesh(new THREE.OctahedronGeometry(0.040, 0), mats.metal, 'MOD_MOON_LOIN_CLASP');
    cl.position.set(0, 0.04, 0.14 * sz * wx);
    grp.add(cl);
  } else if (waistId === 'star_astrolabe_rings') {
    const r1 = makePartMesh(new THREE.TorusGeometry(0.68, 0.016, 6, 32), mats.gold, 'MOD_STAR_ASTRO_1');
    r1.position.set(0, 0.08, 0.02);
    r1.rotation.set(1.22, 0.36, 0.18);
    grp.add(r1);
    const r2 = makePartMesh(new THREE.TorusGeometry(0.54, 0.014, 6, 28), mats.glow, 'MOD_STAR_ASTRO_2');
    r2.position.set(0, 0.10, 0.02);
    r2.rotation.set(1.36, -0.44, -0.14);
    grp.add(r2);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.5;
      const node = makePartMesh(new THREE.OctahedronGeometry(0.052, 0), mats.glow, `MOD_STAR_NODE_${i}`, { forceGlyph: '✦' });
      node.position.set(Math.cos(a) * 0.68, 0.08 + Math.sin(a) * 0.22, Math.sin(a) * 0.38);
      grp.add(node);
    }
    const belt = makePartMesh(new THREE.TorusGeometry(0.148 * wx, 0.020, 6, 14), mats.gold, 'MOD_STAR_BELT');
    belt.rotation.x = Math.PI * 0.5;
    belt.position.set(0, 0.05, 0);
    grp.add(belt);
  } else if (waistId === 'gargantua_loincloth') {
    const belt = makePartMesh(new THREE.TorusGeometry(0.24 * wx, 0.032, 6, 12), mats.darkArmor, 'MOD_GARG_BELT');
    belt.rotation.x = Math.PI * 0.5;
    belt.position.set(0, 0.04, 0);
    grp.add(belt);
    grp.add(makePartMesh(createCurvedPanelGeo((v) => 0.32 * (1 - v * 0.42), (v) => 0.22 * sz - v * 0.02, () => 0, 0.44, 5, 3, 0.04), mats.darkCloth, 'MOD_GARG_LOIN_F'));
    grp.add(makePartMesh(createCurvedPanelGeo((v) => 0.34 * (1 - v * 0.36), (v) => -0.22 * sz - v * 0.02, () => 0, 0.42, 5, 3, 0.04), mats.darkCloth, 'MOD_GARG_LOIN_B'));
    for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
      const flap = makePartMesh(new THREE.BoxGeometry(0.10, 0.34, 0.22 * sz), mats.darkCloth, `MOD_GARG_LOIN_${side}`);
      flap.position.set(sgn * 0.24 * wx, -0.10, 0);
      flap.rotation.z = sgn * 0.14;
      grp.add(flap);
    }
  } else if (waistId === 'sora_pouch_belt') {
    const belt = makePartMesh(new THREE.TorusGeometry(0.172 * wx, 0.020, 6, 14), mats.darkCloth, 'MOD_SORA_BELT');
    belt.rotation.x = Math.PI * 0.5;
    belt.position.set(0, 0.08, 0);
    grp.add(belt);
    const buckle = makePartMesh(new THREE.BoxGeometry(0.08, 0.06, 0.04), mats.metal, 'MOD_SORA_BUCKLE');
    buckle.position.set(0, 0.08, 0.17 * sz * wx);
    grp.add(buckle);
    for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
      const pouch = makePartMesh(new THREE.BoxGeometry(0.11, 0.15, 0.11), mats.armor, `MOD_SORA_POUCH_${side}`);
      pouch.position.set(sgn * 0.19 * wx, 0.03, 0.02);
      grp.add(pouch);
    }
  } else if (waistId === 'bear_honey_belt') {
    const belt = makePartMesh(new THREE.TorusGeometry(0.28 * wx, 0.034, 7, 16), mats.darkArmor, 'MOD_BEAR_BELT');
    belt.rotation.x = Math.PI * 0.5;
    belt.position.set(0, 0.02, 0.04);
    grp.add(belt);
    const buckle = makePartMesh(new THREE.BoxGeometry(0.11, 0.09, 0.06), mats.glow, 'MOD_BEAR_BUCKLE');
    buckle.position.set(0, 0.02, 0.30 * sz * wx);
    grp.add(buckle);
    for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
      const jar = makePartMesh(new THREE.CylinderGeometry(0.055, 0.065, 0.11, 8), mats.gold, `MOD_BEAR_HIP_JAR_${side}`);
      jar.position.set(sgn * 0.27 * wx, 0.0, 0.08);
      grp.add(jar);
    }
  } else {
    // armored_hip_faulds
    const belt = makePartMesh(new THREE.TorusGeometry(0.152 * wx, 0.024, 6, 14), mats.gold, 'MOD_FAULD_BELT');
    belt.rotation.x = Math.PI * 0.5;
    belt.scale.set(1.06, 0.86 * sz, 1.0);
    belt.position.set(0, 0.05, 0);
    grp.add(belt);
    for (const sgn of [-1, 1]) {
      const tasset = makePartMesh(createExtrudedGeo([[-0.07, 0], [0.07, 0], [0.09, -0.26], [0, -0.32], [-0.09, -0.26]], 0.024, 0.005), mats.darkArmor, `MOD_TASSET_${sgn < 0 ? 'R' : 'L'}`);
      tasset.position.set(sgn * 0.155 * wx, 0.04, 0.02);
      tasset.rotation.y = sgn * Math.PI * 0.42;
      tasset.rotation.z = sgn * 0.14;
      grp.add(tasset);
    }
  }
}

// 8. LEGS & SKIRTS
function attachLegsPart(rig, legsId, mats, ls, tLen, cLen, tracker) {
  const thR = makeSlotGroup(rig.bones.thigh_R, 'slot_legs_thigh_R', -1, tracker);
  const caR = makeSlotGroup(rig.bones.calf_R, 'slot_legs_calf_R', -1, tracker);
  const ftR = makeSlotGroup(rig.bones.foot_R, 'slot_legs_foot_R', -1, tracker);
  const thL = makeSlotGroup(rig.bones.thigh_L, 'slot_legs_thigh_L', 1, tracker);
  const caL = makeSlotGroup(rig.bones.calf_L, 'slot_legs_calf_L', 1, tracker);
  const ftL = makeSlotGroup(rig.bones.foot_L, 'slot_legs_foot_L', 1, tracker);

  if (legsId === 'lina_rippling_flame_skirt') {
    const skF = makeSlotGroup(rig.bones.skirt_front, 'slot_skirt_F', 0, tracker);
    const skB = makeSlotGroup(rig.bones.skirt_back, 'slot_skirt_B', 0, tracker);
    const skR = makeSlotGroup(rig.bones.skirt_R, 'slot_skirt_R', -1, tracker);
    const skL = makeSlotGroup(rig.bones.skirt_L, 'slot_skirt_L', 1, tracker);

    skF.add(makePartMesh(createCurvedPanelGeo((v) => 0.145 * (1 - v * 0.65), (v) => 0.042 + v * 0.072, () => 0, 0.56, 8, 5, 0.032), mats.armor, 'MOD_LINA_DRESS_FRONT', { partLayer: 'DRESS_LEGS' }));
    skR.add(makePartMesh(createCurvedPanelGeo((v) => 0.14 + v * 0.14, (v) => 0.02 - v * 0.06, (v) => -0.05 - v * 0.12, 0.34, 7, 5, 0.048), mats.gold, 'MOD_LINA_PEPLUM_R', { partLayer: 'DRESS_LEGS' }));
    skL.add(makePartMesh(createCurvedPanelGeo((v) => 0.14 + v * 0.14, (v) => 0.02 - v * 0.06, (v) => 0.05 + v * 0.12, 0.34, 7, 5, 0.048), mats.gold, 'MOD_LINA_PEPLUM_L', { partLayer: 'DRESS_LEGS' }));
    skB.add(makePartMesh(createRipplingFlameCurtainGeo((v) => 0.28 + v * 0.42, (v) => -0.02 - v * 0.34, () => 0, 1.02, 4.0, 0.055, 10, 8, -0.088), mats.clothCrimson, 'MOD_LINA_DRESS_REAR', { partLayer: 'DRESS_LEGS' }));
    skB.add(makePartMesh(createCurvedPanelGeo((v) => 0.24 + v * 0.36, (v) => 0.008 - v * 0.29, () => 0, 0.96, 8, 6, -0.068), mats.gold, 'MOD_LINA_DRESS_LINING', { partLayer: 'DRESS_LEGS' }));
    skR.add(makePartMesh(createRipplingFlameCurtainGeo((v) => 0.20 + v * 0.24, (v) => -0.02 - v * 0.18, (v) => -0.05 - v * 0.21, 0.94, 3.0, 0.048, 9, 6, 0.058), mats.clothCrimson, 'MOD_LINA_DRESS_RIGHT', { partLayer: 'DRESS_LEGS' }));
    skL.add(makePartMesh(createRipplingFlameCurtainGeo((v) => 0.20 + v * 0.24, (v) => -0.02 - v * 0.18, (v) => 0.05 + v * 0.21, 0.94, 3.0, 0.048, 9, 6, 0.058), mats.clothCrimson, 'MOD_LINA_DRESS_LEFT', { partLayer: 'DRESS_LEGS' }));

    const thighProfile = [[0, 0.066 * ls], [0.46, 0.053 * ls], [1, 0.040 * ls]];
    const calfProfile = [[0, 0.044 * ls], [0.36, 0.049 * ls], [0.76, 0.034 * ls], [1, 0.030 * ls]];
    for (const [side, th, ca, ft] of [['R', thR, caR, ftR], ['L', thL, caL, ftL]]) {
      th.add(makePartMesh(createTaperedLimbGeo(thighProfile, tLen, 12, 1.0, 1.05), mats.skin, `MOD_LINA_THIGH_${side}`, { partLayer: 'DRESS_LEGS' }));
      ca.add(makePartMesh(createTaperedLimbGeo(calfProfile, cLen, 12, 1.02, 1.08), mats.darkArmor, `MOD_LINA_GREAVE_${side}`, { partLayer: 'DRESS_LEGS' }));
      const knee = makePartMesh(new THREE.OctahedronGeometry(0.034 * ls, 0), mats.gold, `MOD_LINA_KNEE_${side}`, { partLayer: 'DRESS_LEGS' });
      knee.scale.set(0.9, 1.2, 0.7);
      knee.position.set(0, -0.02, 0.038 * ls);
      ca.add(knee);
      const shoe = createExtrudedGeo([[-0.036, -0.045], [0.036, -0.045], [0.040, 0.045], [0.028, 0.115], [0, 0.155], [-0.028, 0.115], [-0.040, 0.045]], 0.044, 0.008);
      shoe.rotateX(Math.PI * 0.5);
      const vamp = makePartMesh(shoe, mats.darkArmor, `MOD_LINA_BOOT_${side}`, { partLayer: 'DRESS_LEGS' });
      vamp.position.set(0, -0.022, 0.024);
      ft.add(vamp);
      const toe = makePartMesh(new THREE.ConeGeometry(0.028, 0.068, 8), mats.gold, `MOD_LINA_TOE_${side}`, { partLayer: 'DRESS_LEGS' });
      toe.rotation.x = Math.PI * 0.5;
      toe.position.set(0, -0.036, 0.155);
      ft.add(toe);
      const heel = makePartMesh(new THREE.CylinderGeometry(0.015, 0.010, 0.056, 8), mats.gold, `MOD_LINA_HEEL_${side}`, { partLayer: 'DRESS_LEGS' });
      heel.position.set(0, -0.046, -0.032);
      ft.add(heel);
    }
  } else if (legsId === 'isoka_tuxedo_trousers') {
    const thighP = [[0, 0.094 * ls], [0.42, 0.086 * ls], [0.88, 0.066 * ls], [1, 0.062 * ls]];
    const calfP = [[0, 0.064 * ls], [0.28, 0.068 * ls], [0.76, 0.048 * ls], [1, 0.046 * ls]];
    for (const [sgn, side, th, ca, ft] of [[-1, 'R', thR, caR, ftR], [1, 'L', thL, caL, ftL]]) {
      th.add(makePartMesh(createTaperedLimbGeo(thighP, tLen, 10, 1.02, 1.06), mats.darkCloth, `MOD_ISOKA_THIGH_${side}`));
      const seamU = makePartMesh(new THREE.BoxGeometry(0.020 * ls, tLen * 0.90, 0.026 * ls), mats.ruby, `MOD_ISOKA_SEAM_U_${side}`);
      seamU.position.set(sgn * 0.080 * ls, -tLen * 0.48, 0.01);
      th.add(seamU);
      ca.add(makePartMesh(createTaperedLimbGeo(calfP, cLen, 10, 1.02, 1.06), mats.darkCloth, `MOD_ISOKA_CALF_${side}`));
      const seamL = makePartMesh(new THREE.BoxGeometry(0.018 * ls, cLen * 0.84, 0.024 * ls), mats.ruby, `MOD_ISOKA_SEAM_L_${side}`);
      seamL.position.set(sgn * 0.058 * ls, -cLen * 0.45, 0.01);
      ca.add(seamL);
      const bootGeo = createExtrudedGeo([[-0.046 * ls, -0.06], [0.046 * ls, -0.06], [0.044 * ls, 0.14], [0, 0.21], [-0.044 * ls, 0.14]], 0.064, 0.008);
      bootGeo.rotateX(Math.PI * 0.5);
      const boot = makePartMesh(bootGeo, mats.ruby, `MOD_ISOKA_BOOT_${side}`);
      boot.position.set(0, -0.02, 0.02);
      ft.add(boot);
      const trim = makePartMesh(new THREE.BoxGeometry(0.096 * ls, 0.024, 0.12), mats.gold, `MOD_ISOKA_BOOT_TRIM_${side}`);
      trim.position.set(0, 0.028, 0.045);
      ft.add(trim);
    }
  } else if (legsId === 'ronin_hakama_kyahan') {
    const hakamaThigh = [[0, 0.126 * ls], [0.35, 0.136 * ls], [0.82, 0.122 * ls], [1, 0.095 * ls]];
    const kyahanCalf = [[0, 0.088 * ls], [0.22, 0.078 * ls], [0.68, 0.064 * ls], [1, 0.054 * ls]];
    for (const [side, th, ca, ft] of [['R', thR, caR, ftR], ['L', thL, caL, ftL]]) {
      th.add(makePartMesh(createTaperedLimbGeo(hakamaThigh, tLen, 10, 1.08, 1.14), mats.cloth, `MOD_RONIN_HAKAMA_${side}`));
      ca.add(makePartMesh(createTaperedLimbGeo(kyahanCalf, cLen, 10, 1.04, 1.08), mats.darkCloth, `MOD_RONIN_KYAHAN_${side}`));
      const tie = makePartMesh(new THREE.TorusGeometry(0.084 * ls, 0.015, 5, 10), mats.ivory, `MOD_RONIN_TIE_${side}`);
      tie.rotation.x = Math.PI * 0.5;
      tie.position.set(0, -0.10, 0);
      ca.add(tie);
      const sandal = makePartMesh(new THREE.BoxGeometry(0.105 * ls, 0.064, 0.24 * ls), mats.gold, `MOD_RONIN_SANDAL_${side}`);
      sandal.position.set(0, -0.02, 0.06);
      ft.add(sandal);
    }
  } else if (legsId === 'brine_sea_boots') {
    const thickThigh = [[0, 0.115 * ls], [0.45, 0.108 * ls], [0.88, 0.088 * ls], [1, 0.082 * ls]];
    const thickCalf = [[0, 0.088 * ls], [0.35, 0.094 * ls], [0.82, 0.076 * ls], [1, 0.080 * ls]];
    for (const [side, th, ca, ft] of [['R', thR, caR, ftR], ['L', thL, caL, ftL]]) {
      th.add(makePartMesh(createTaperedLimbGeo(thickThigh, tLen, 10, 1.06, 1.10), mats.darkCloth, `MOD_BRINE_THIGH_${side}`));
      ca.add(makePartMesh(createTaperedLimbGeo(thickCalf, cLen, 10, 1.06, 1.12), mats.darkCloth, `MOD_BRINE_CALF_${side}`));
      const cuff = makePartMesh(new THREE.TorusGeometry(0.092 * ls, 0.020, 6, 12), mats.gold, `MOD_BRINE_BOOT_CUFF_${side}`);
      cuff.rotation.x = Math.PI * 0.5;
      cuff.position.set(0, -cLen * 0.25, 0);
      ca.add(cuff);
      const boot = makePartMesh(new THREE.BoxGeometry(0.125 * ls, 0.088, 0.26 * ls), mats.metal, `MOD_BRINE_BOOT_${side}`);
      boot.position.set(0, -0.02, 0.065);
      ft.add(boot);
    }
  } else if (legsId === 'vespa_banded_abdomen') {
    const abdomen = rig.addBone('abdomen', rig.bones.pelvis, 0, 0.04, -0.10);
    const abdGrp = makeSlotGroup(abdomen, 'slot_vespa_abdomen', 0, tracker);
    const segSpecs = [
      { y: -0.06, z: -0.10, r: 0.19, mat: mats.gold },
      { y: -0.20, z: -0.24, r: 0.25, mat: mats.darkCloth },
      { y: -0.36, z: -0.32, r: 0.24, mat: mats.chitin },
      { y: -0.52, z: -0.32, r: 0.20, mat: mats.darkCloth },
      { y: -0.66, z: -0.24, r: 0.15, mat: mats.gold },
      { y: -0.77, z: -0.14, r: 0.10, mat: mats.darkCloth }
    ];
    segSpecs.forEach((s, i) => {
      const seg = makePartMesh(new THREE.SphereGeometry(s.r, 12, 8), s.mat, `MOD_VESPA_ABD_${i + 1}`);
      seg.scale.set(1.04, 0.72, 1.24);
      seg.position.set(0, s.y, s.z);
      abdGrp.add(seg);
    });
    const stinger = rig.addBone('stinger', abdomen, 0, -0.84, -0.08);
    const sGeo = new THREE.ConeGeometry(0.050, 0.46, 6);
    sGeo.rotateX(Math.PI * 0.74);
    const sMesh = makePartMesh(sGeo, mats.ruby, 'MOD_VESPA_STINGER');
    sMesh.position.set(0, -0.08, 0.14);
    stinger.add(sMesh);

    const legUp = [[0, 0.062 * ls], [0.5, 0.054 * ls], [1, 0.042 * ls]];
    const legLo = [[0, 0.046 * ls], [0.5, 0.038 * ls], [1, 0.026 * ls]];
    for (const [side, th, ca] of [['R', thR, caR], ['L', thL, caL]]) {
      th.add(makePartMesh(createTaperedLimbGeo(legUp, tLen, 8), mats.darkCloth, `MOD_VESPA_THIGH_${side}`));
      ca.add(makePartMesh(createTaperedLimbGeo(legLo, cLen, 8), mats.chitin, `MOD_VESPA_CALF_${side}`));
    }
  } else if (legsId === 'frost_split_gown') {
    const skF = makeSlotGroup(rig.bones.skirt_front, 'slot_frost_skirt_F', 0, tracker);
    const skB = makeSlotGroup(rig.bones.skirt_back, 'slot_frost_skirt_B', 0, tracker);
    const skR = makeSlotGroup(rig.bones.skirt_R, 'slot_frost_skirt_R', -1, tracker);
    const skL = makeSlotGroup(rig.bones.skirt_L, 'slot_frost_skirt_L', 1, tracker);
    const gownMat = { ...mats.cloth, detailPattern: 'pleats' };
    skB.add(makePartMesh(createCurvedPanelGeo((v) => 0.30 + v * 0.44, (v) => -0.04 - v * 0.32, () => 0, 1.04, 8, 6, -0.09), gownMat, 'MOD_FROST_GOWN_BACK', { partLayer: 'DRESS_LEGS' }));
    skF.add(makePartMesh(createCurvedPanelGeo((v) => 0.18 + v * 0.10, (v) => 0.04 + v * 0.08, () => 0, 0.82, 7, 5, 0.04), gownMat, 'MOD_FROST_GOWN_FRONT', { partLayer: 'DRESS_LEGS' }));
    skR.add(makePartMesh(createCurvedPanelGeo((v) => 0.22 + v * 0.22, (v) => -0.02 - v * 0.14, (v) => -0.04 - v * 0.18, 0.94, 7, 5, 0.05), gownMat, 'MOD_FROST_GOWN_R', { partLayer: 'DRESS_LEGS' }));
    skL.add(makePartMesh(createCurvedPanelGeo((v) => 0.22 + v * 0.22, (v) => -0.02 - v * 0.14, (v) => 0.04 + v * 0.18, 0.94, 7, 5, 0.05), gownMat, 'MOD_FROST_GOWN_L', { partLayer: 'DRESS_LEGS' }));
    const thP = [[0, 0.072 * ls], [0.5, 0.058 * ls], [1, 0.046 * ls]];
    const caP = [[0, 0.050 * ls], [0.5, 0.048 * ls], [1, 0.038 * ls]];
    for (const [side, th, ca, ft] of [['R', thR, caR, ftR], ['L', thL, caL, ftL]]) {
      th.add(makePartMesh(createTaperedLimbGeo(thP, tLen, 10), mats.darkCloth, `MOD_FROST_THIGH_${side}`));
      ca.add(makePartMesh(createTaperedLimbGeo(caP, cLen, 10), mats.darkArmor, `MOD_FROST_CALF_${side}`));
      const boot = makePartMesh(new THREE.BoxGeometry(0.088 * ls, 0.066, 0.22 * ls), mats.darkArmor, `MOD_FROST_BOOT_${side}`);
      boot.position.set(0, -0.02, 0.05);
      ft.add(boot);
    }
  } else if (legsId === 'moon_digitigrade_hind') {
    // Moonhowl 3-segment digitigrade canine hind legs + hock spur + steel wolf claws!
    const haunchP = [[0, 0.118 * ls], [0.35, 0.105 * ls], [0.78, 0.072 * ls], [1, 0.062 * ls]];
    const hockP = [[0, 0.064 * ls], [0.42, 0.054 * ls], [0.85, 0.044 * ls], [1, 0.046 * ls]];
    for (const [side, th, ca, ft] of [['R', thR, caR, ftR], ['L', thL, caL, ftL]]) {
      th.add(makePartMesh(createTaperedLimbGeo(haunchP, tLen, 10, 0.94, 1.24), mats.cloth, `MOD_MOON_HAUNCH_${side}`));
      const furTuft = makePartMesh(new THREE.ConeGeometry(0.054 * ls, 0.16, 6), mats.metal, `MOD_MOON_HOCK_TUFT_${side}`);
      furTuft.position.set(0, -tLen * 0.88, -0.06 * ls);
      furTuft.rotation.x = -0.82;
      th.add(furTuft);
      ca.add(makePartMesh(createTaperedLimbGeo(hockP, cLen, 10, 0.92, 1.12), mats.darkCloth, `MOD_MOON_METATARSAL_${side}`));
      const paw = makePartMesh(new THREE.SphereGeometry(0.068 * ls, 8, 6), mats.darkArmor, `MOD_MOON_HIND_PAW_${side}`);
      paw.scale.set(1.05, 0.62, 1.48);
      paw.position.set(0, -0.02, 0.045);
      ft.add(paw);
      for (let c = -1; c <= 1; c++) {
        const claw = makePartMesh(new THREE.ConeGeometry(0.016 * ls, 0.088 * ls, 5), mats.metal, `MOD_MOON_HIND_CLAW_${side}_${c + 1}`);
        claw.rotation.x = Math.PI * 0.56;
        claw.position.set(c * 0.032 * ls, -0.035, 0.125 * ls);
        ft.add(claw);
      }
    }
  } else if (legsId === 'celestial_orb_wisp') {
    const pelvGrp = makeSlotGroup(rig.bones.pelvis, 'slot_orb_wisp', 0, tracker);
    const dustRing = makePartMesh(new THREE.TorusGeometry(0.54, 0.020, 6, 26, Math.PI * 1.65), mats.glow, 'MOD_ORB_WISP_ARC');
    dustRing.position.set(0, -0.02, 0.06);
    dustRing.rotation.set(1.12, 0.35, -0.25);
    pelvGrp.add(dustRing);
    const tailCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.10, -0.02),
      new THREE.Vector3(-0.14, -0.34, 0.04),
      new THREE.Vector3(0.12, -0.56, -0.04),
      new THREE.Vector3(-0.08, -0.78, 0.02),
      new THREE.Vector3(0.04, -0.92, 0)
    ]);
    pelvGrp.add(makePartMesh(new THREE.TubeGeometry(tailCurve, 14, 0.078, 7, false), mats.cloth, 'MOD_ORB_WISP_TAIL'));
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.35;
      const mote = makePartMesh(new THREE.OctahedronGeometry(0.044, 0), i % 2 === 0 ? mats.glow : mats.gold, `MOD_ORB_WISP_MOTE_${i}`);
      mote.position.set(Math.cos(a) * 0.54, -0.04 + Math.sin(a * 2) * 0.22, Math.sin(a) * 0.40);
      pelvGrp.add(mote);
    }
    for (let j = 0; j < 2; j++) {
      const sgn = j === 0 ? -1 : 1;
      const curl = makePartMesh(new THREE.ConeGeometry(0.062, 0.24, 6), mats.glow, `MOD_ORB_WISP_CURL_${j}`);
      curl.position.set(sgn * 0.26, -0.22 - j * 0.14, 0.04);
      curl.rotation.z = sgn * 0.65;
      pelvGrp.add(curl);
    }
  } else if (legsId === 'banan_pleated_ballgown') {
    const pelvGrp = makeSlotGroup(rig.bones.pelvis, 'slot_banan_gown', 0, tracker);
    const skF = makeSlotGroup(rig.bones.skirt_front, 'slot_banan_skF', 0, tracker);
    const skB = makeSlotGroup(rig.bones.skirt_back, 'slot_banan_skB', 0, tracker);
    const skR = makeSlotGroup(rig.bones.skirt_R, 'slot_banan_skR', -1, tracker);
    const skL = makeSlotGroup(rig.bones.skirt_L, 'slot_banan_skL', 1, tracker);
    const bell = makePartMesh(createUpwardLatheGeo([[0, 0.54], [0.22, 0.42], [0.55, 0.28], [0.85, 0.16], [1, 0.13]], 1.12, 16, 1.06, 0.92), mats.cloth, 'MOD_BANAN_GOWN_CORE', { partLayer: 'DRESS_LEGS' });
    bell.position.set(0, -1.12, 0);
    pelvGrp.add(bell);
    const hemRing = makePartMesh(new THREE.TorusGeometry(0.54, 0.024, 6, 20), mats.gold, 'MOD_BANAN_GOWN_HEM', { partLayer: 'DRESS_LEGS' });
    hemRing.rotation.x = Math.PI * 0.5;
    hemRing.position.set(0, -1.10, 0);
    pelvGrp.add(hemRing);
    skF.add(makePartMesh(createCurvedPanelGeo((v) => 0.22 + v * 0.24, (v) => 0.04 + v * 0.18, () => 0, 1.04, 6, 4, 0.04), mats.armor, 'MOD_BANAN_GOWN_F', { partLayer: 'DRESS_LEGS' }));
    skB.add(makePartMesh(createCurvedPanelGeo((v) => 0.36 + v * 0.70, (v) => -0.02 - v * 0.24, () => 0, 1.12, 8, 5, 0.08), mats.cloth, 'MOD_BANAN_GOWN_B', { partLayer: 'DRESS_LEGS' }));
    skR.add(makePartMesh(createCurvedPanelGeo((v) => 0.26 + v * 0.42, (v) => -0.01 - v * 0.08, (v) => -0.04 - v * 0.22, 1.08, 7, 4, 0.05), mats.cloth, 'MOD_BANAN_GOWN_R', { partLayer: 'DRESS_LEGS' }));
    skL.add(makePartMesh(createCurvedPanelGeo((v) => 0.26 + v * 0.42, (v) => -0.01 - v * 0.08, (v) => 0.04 + v * 0.22, 1.08, 7, 4, 0.05), mats.cloth, 'MOD_BANAN_GOWN_L', { partLayer: 'DRESS_LEGS' }));
  } else if (legsId === 'oracle_draped_robe') {
    const pelvGrp = makeSlotGroup(rig.bones.pelvis, 'slot_oracle_robe', 0, tracker);
    const skB = makeSlotGroup(rig.bones.skirt_back, 'slot_oracle_skB', 0, tracker);
    const robe = makePartMesh(createUpwardLatheGeo([[0, 0.50], [0.25, 0.40], [0.60, 0.26], [0.90, 0.16], [1, 0.145]], 1.14, 16, 1.06, 0.90), mats.cloth, 'MOD_ORACLE_ROBE', { partLayer: 'DRESS_LEGS' });
    robe.position.set(0, -1.14, 0);
    pelvGrp.add(robe);
    const hem = makePartMesh(new THREE.TorusGeometry(0.49, 0.022, 6, 18), mats.gold, 'MOD_ORACLE_ROBE_HEM', { partLayer: 'DRESS_LEGS' });
    hem.rotation.x = Math.PI * 0.5;
    hem.position.set(0, -1.12, 0);
    pelvGrp.add(hem);
    skB.add(makePartMesh(createCurvedPanelGeo((v) => 0.42 + v * 0.50, (v) => -0.02 - v * 0.20, () => 0, 1.10, 7, 5, 0.08), mats.cloth, 'MOD_ORACLE_CLOAK_B', { partLayer: 'DRESS_LEGS' }));
    const thP = [[0, 0.072 * ls], [1, 0.050 * ls]];
    for (const [side, th, ft] of [['R', thR, ftR], ['L', thL, ftL]]) {
      th.add(makePartMesh(createTaperedLimbGeo(thP, tLen, 8), mats.darkCloth, `MOD_ORACLE_THIGH_${side}`));
      const shoe = makePartMesh(new THREE.BoxGeometry(0.085 * ls, 0.058, 0.20 * ls), mats.darkArmor, `MOD_ORACLE_SHOE_${side}`);
      shoe.position.set(0, -0.02, 0.04);
      ft.add(shoe);
    }
  } else if (legsId === 'thorn_root_tentacles') {
    const pelvGrp = makeSlotGroup(rig.bones.pelvis, 'slot_thorn_roots', 0, tracker);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.28;
      const rOut = 0.46 + (i % 2) * 0.18;
      const tCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(Math.cos(a) * 0.14, 0.04, Math.sin(a) * 0.12),
        new THREE.Vector3(Math.cos(a + 0.45) * (rOut * 0.58), -0.44, Math.sin(a + 0.45) * (rOut * 0.54)),
        new THREE.Vector3(Math.cos(a - 0.35) * rOut, -0.88, Math.sin(a - 0.35) * (rOut * 0.86)),
        new THREE.Vector3(Math.cos(a + 0.25) * (rOut * 1.16), -1.00, Math.sin(a + 0.25) * (rOut * 0.92))
      ]);
      pelvGrp.add(makePartMesh(new THREE.TubeGeometry(tCurve, 14, 0.072 - (i % 2) * 0.012, 7, false), i % 2 === 0 ? mats.armor : mats.darkCloth, `MOD_THORN_ROOT_${i}`));
    }
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + 0.7;
      const spur = makePartMesh(new THREE.ConeGeometry(0.042, 0.26, 5), mats.metal, `MOD_THORN_ROOT_SPUR_${k}`);
      spur.position.set(Math.cos(a) * 0.32, -0.58, Math.sin(a) * 0.28);
      spur.rotation.z = -Math.cos(a) * 0.6;
      pelvGrp.add(spur);
    }
  } else if (legsId === 'leviathan_shark_tail') {
    const pelvGrp = makeSlotGroup(rig.bones.pelvis, 'slot_lev_tail', 0, tracker);
    const tailC = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.02, 0),
      new THREE.Vector3(-0.18, -0.34, 0.02),
      new THREE.Vector3(-0.34, -0.74, 0.14),
      new THREE.Vector3(-0.04, -0.96, 0.34),
      new THREE.Vector3(0.42, -0.90, 0.24),
      new THREE.Vector3(0.70, -0.68, 0.06)
    ]);
    pelvGrp.add(makePartMesh(new THREE.TubeGeometry(tailC, 18, 0.175, 10, false), mats.chitin, 'MOD_LEV_TAIL'));
    const bellyC = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.02, 0.12),
      new THREE.Vector3(-0.16, -0.36, 0.14),
      new THREE.Vector3(-0.30, -0.74, 0.24),
      new THREE.Vector3(0.0, -0.94, 0.42),
      new THREE.Vector3(0.40, -0.88, 0.30)
    ]);
    pelvGrp.add(makePartMesh(new THREE.TubeGeometry(bellyC, 14, 0.105, 8, false), mats.skin, 'MOD_LEV_TAIL_BELLY'));
    const caudal = makePartMesh(createExtrudedGeo([[0, 0], [0.24, 0.34], [0.06, 0.04], [0.28, -0.22]], 0.036, 0.008), mats.chitin, 'MOD_LEV_CAUDAL_FIN');
    caudal.position.set(0.68, -0.66, 0.06);
    caudal.rotation.z = 0.28;
    pelvGrp.add(caudal);
    for (let f = 0; f < 4; f++) {
      const finlet = makePartMesh(new THREE.ConeGeometry(0.036, 0.14, 4), mats.chitin, `MOD_LEV_FINLET_${f}`);
      finlet.position.set(-0.12 - f * 0.04, -0.22 - f * 0.16, -0.10 + f * 0.06);
      finlet.rotation.x = -0.7;
      pelvGrp.add(finlet);
    }
  } else if (legsId === 'gargantua_boulder_legs') {
    for (const [side, th, ca, ft] of [['R', thR, caR, ftR], ['L', thL, caL, ftL]]) {
      const thCrag = makePartMesh(new THREE.DodecahedronGeometry(0.18 * ls, 0), mats.armor, `MOD_GARG_THIGH_${side}`);
      thCrag.scale.set(0.96, 1.42, 0.98);
      thCrag.position.set(0, -tLen * 0.48, 0.02);
      th.add(thCrag);
      const knee = makePartMesh(new THREE.DodecahedronGeometry(0.13 * ls, 0), mats.darkArmor, `MOD_GARG_KNEE_${side}`);
      knee.position.set(0, -tLen * 0.92, 0.06);
      th.add(knee);
      const caCrag = makePartMesh(new THREE.DodecahedronGeometry(0.16 * ls, 0), mats.darkArmor, `MOD_GARG_CALF_${side}`);
      caCrag.scale.set(0.94, 1.44, 0.96);
      caCrag.position.set(0, -cLen * 0.48, 0);
      ca.add(caCrag);
      const stFoot = makePartMesh(new THREE.DodecahedronGeometry(0.15 * ls, 0), mats.armor, `MOD_GARG_FOOT_${side}`);
      stFoot.scale.set(1.05, 0.58, 1.42);
      stFoot.position.set(0, -0.02, 0.08);
      ft.add(stFoot);
      const toeRock = makePartMesh(new THREE.DodecahedronGeometry(0.09 * ls, 0), mats.darkArmor, `MOD_GARG_TOE_${side}`);
      toeRock.position.set(0, -0.02, 0.18);
      ft.add(toeRock);
    }
  } else if (legsId === 'dread_hydraulic_legs') {
    const thP = [[0, 0.14 * ls], [0.5, 0.13 * ls], [1, 0.105 * ls]];
    const caP = [[0, 0.115 * ls], [0.4, 0.13 * ls], [1, 0.105 * ls]];
    for (const [side, th, ca, ft] of [['R', thR, caR, ftR], ['L', thL, caL, ftL]]) {
      th.add(makePartMesh(createTaperedLimbGeo(thP, tLen, 8), mats.darkCloth, `MOD_DREAD_THIGH_${side}`));
      const knee = makePartMesh(new THREE.BoxGeometry(0.14 * ls, 0.14, 0.12), mats.metal, `MOD_DREAD_KNEE_${side}`);
      knee.position.set(0, -0.02, 0.10 * ls);
      ca.add(knee);
      ca.add(makePartMesh(createTaperedLimbGeo(caP, cLen, 8), mats.armor, `MOD_DREAD_GREAVE_${side}`));
      const piston = makePartMesh(new THREE.CylinderGeometry(0.030 * ls, 0.030 * ls, cLen * 0.72, 6), mats.metal, `MOD_DREAD_PISTON_${side}`);
      piston.position.set(0, -cLen * 0.45, -0.09 * ls);
      ca.add(piston);
      const boot = makePartMesh(new THREE.BoxGeometry(0.16 * ls, 0.095, 0.28 * ls), mats.darkCloth, `MOD_DREAD_BOOT_${side}`);
      boot.position.set(0, -0.02, 0.07);
      ft.add(boot);
    }
  } else if (legsId === 'wobble_penguin_legs') {
    const thP = [[0, 0.10 * ls], [1, 0.08 * ls]];
    const caP = [[0, 0.075 * ls], [1, 0.06 * ls]];
    for (const [side, th, ca, ft] of [['R', thR, caR, ftR], ['L', thL, caL, ftL]]) {
      th.add(makePartMesh(createTaperedLimbGeo(thP, tLen, 8), mats.darkCloth, `MOD_WOBBLE_THIGH_${side}`));
      ca.add(makePartMesh(createTaperedLimbGeo(caP, cLen, 8), mats.glow, `MOD_WOBBLE_SHIN_${side}`));
      const webFoot = makePartMesh(new THREE.BoxGeometry(0.16 * ls, 0.058, 0.25 * ls), mats.glow, `MOD_WOBBLE_FOOT_${side}`);
      webFoot.position.set(0, -0.02, 0.08);
      ft.add(webFoot);
    }
  } else if (legsId === 'indie_duster_legs') {
    const pelvGrp = makeSlotGroup(rig.bones.pelvis, 'slot_indie_coat', 0, tracker);
    const skB = makeSlotGroup(rig.bones.skirt_back, 'slot_indie_skB', 0, tracker);
    const skR = makeSlotGroup(rig.bones.skirt_R, 'slot_indie_skR', -1, tracker);
    const skL = makeSlotGroup(rig.bones.skirt_L, 'slot_indie_skL', 1, tracker);
    const satchel = makePartMesh(new THREE.BoxGeometry(0.15, 0.20, 0.12), mats.armor, 'MOD_INDIE_SATCHEL_BAG');
    satchel.position.set(0.20, -0.02, 0.04);
    pelvGrp.add(satchel);
    skB.add(makePartMesh(createCurvedPanelGeo((v) => 0.34 + v * 0.28, (v) => -0.04 - v * 0.20, () => 0, 0.78, 6, 4, 0.06), mats.darkCloth, 'MOD_INDIE_TAIL_B'));
    skR.add(makePartMesh(createCurvedPanelGeo((v) => 0.16 + v * 0.14, (v) => -0.04 - v * 0.08, (v) => -0.04 - v * 0.14, 0.72, 6, 3, 0.04), mats.darkCloth, 'MOD_INDIE_TAIL_R'));
    skL.add(makePartMesh(createCurvedPanelGeo((v) => 0.16 + v * 0.14, (v) => -0.04 - v * 0.08, (v) => 0.04 + v * 0.14, 0.72, 6, 3, 0.04), mats.darkCloth, 'MOD_INDIE_TAIL_L'));
    const thP = [[0, 0.086 * ls], [1, 0.064 * ls]];
    const caP = [[0, 0.066 * ls], [1, 0.052 * ls]];
    for (const [side, th, ca, ft] of [['R', thR, caR, ftR], ['L', thL, caL, ftL]]) {
      th.add(makePartMesh(createTaperedLimbGeo(thP, tLen, 8), mats.darkCloth, `MOD_INDIE_THIGH_${side}`));
      ca.add(makePartMesh(createTaperedLimbGeo(caP, cLen, 8), mats.darkCloth, `MOD_INDIE_CALF_${side}`));
      const boot = makePartMesh(new THREE.BoxGeometry(0.105 * ls, 0.072, 0.24 * ls), mats.armor, `MOD_INDIE_BOOT_${side}`);
      boot.position.set(0, -0.02, 0.05);
      ft.add(boot);
    }
  } else if (legsId === 'sora_red_shorts_shoes') {
    const shP = [[0, 0.115 * ls], [0.6, 0.122 * ls], [1, 0.102 * ls]];
    const caP = [[0, 0.058 * ls], [1, 0.046 * ls]];
    for (const [side, th, ca, ft] of [['R', thR, caR, ftR], ['L', thL, caL, ftL]]) {
      th.add(makePartMesh(createTaperedLimbGeo(shP, tLen, 9), mats.darkArmor, `MOD_SORA_SHORTS_${side}`));
      ca.add(makePartMesh(createTaperedLimbGeo(caP, cLen, 9), mats.skin, `MOD_SORA_SHIN_${side}`));
      const shoe = makePartMesh(new THREE.BoxGeometry(0.155 * ls, 0.10, 0.34 * ls), mats.gold, `MOD_SORA_SHOE_${side}`);
      shoe.position.set(0, -0.02, 0.09);
      ft.add(shoe);
      const strap = makePartMesh(new THREE.BoxGeometry(0.16 * ls, 0.036, 0.10), mats.darkCloth, `MOD_SORA_SHOE_STRAP_${side}`);
      strap.position.set(0, 0.032, 0.04);
      ft.add(strap);
    }
  } else {
    // conductor_tailored_slacks
    const thP = [[0, 0.082 * ls], [0.5, 0.072 * ls], [1, 0.058 * ls]];
    const caP = [[0, 0.058 * ls], [0.4, 0.056 * ls], [1, 0.044 * ls]];
    for (const [side, th, ca, ft] of [['R', thR, caR, ftR], ['L', thL, caL, ftL]]) {
      th.add(makePartMesh(createTaperedLimbGeo(thP, tLen, 10), mats.darkCloth, `MOD_COND_THIGH_${side}`));
      ca.add(makePartMesh(createTaperedLimbGeo(caP, cLen, 10), mats.darkCloth, `MOD_COND_CALF_${side}`));
      const bootGeo = createExtrudedGeo([[-0.042 * ls, -0.05], [0.042 * ls, -0.05], [0.040 * ls, 0.14], [0, 0.20], [-0.040 * ls, 0.14]], 0.060, 0.008);
      bootGeo.rotateX(Math.PI * 0.5);
      const boot = makePartMesh(bootGeo, mats.darkArmor, `MOD_COND_BOOT_${side}`);
      boot.position.set(0, -0.02, 0.02);
      ft.add(boot);
    }
  }
}

// 9. ARMS & GAUNTLETS
function attachArmsPart(rig, armsId, mats, ls, uLen, fLen, tracker) {
  for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
    const uGrp = makeSlotGroup(rig.bones[`upper_arm_${side}`], `slot_arm_up_${side}`, sgn, tracker);
    const fGrp = makeSlotGroup(rig.bones[`forearm_${side}`], `slot_arm_lo_${side}`, sgn, tracker);
    const hGrp = makeSlotGroup(rig.bones[`hand_${side}`], `slot_arm_hand_${side}`, sgn, tracker);

    if (armsId === 'lina_bare_gold_bracers') {
      const upP = [[0, 0.045 * ls], [0.45, 0.038 * ls], [1, 0.032 * ls]];
      const loP = [[0, 0.035 * ls], [0.50, 0.038 * ls], [1, 0.028 * ls]];
      uGrp.add(makePartMesh(createTaperedLimbGeo(upP, uLen, 10, 1.0, 1.04), mats.skin, `MOD_LINA_ARM_UP_${side}`));
      fGrp.add(makePartMesh(createTaperedLimbGeo(loP, fLen, 10, 1.04, 1.04), mats.gold, `MOD_LINA_BRACER_${side}`));
      const hGeo = new THREE.SphereGeometry(0.038 * ls, 10, 8);
      hGeo.scale(0.84, 1.16, 0.72);
      hGrp.add(makePartMesh(hGeo, mats.skinBright, `MOD_LINA_HAND_${side}`));
    } else if (armsId === 'isoka_bicep_bracers') {
      const upP = [[0, 0.068 * ls], [0.35, 0.072 * ls], [0.85, 0.054 * ls], [1, 0.046 * ls]];
      const loP = [[0, 0.056 * ls], [0.35, 0.060 * ls], [0.85, 0.044 * ls], [1, 0.038 * ls]];
      uGrp.add(makePartMesh(createTaperedLimbGeo(upP, uLen, 9, 1.05, 1.08), mats.skin, `MOD_ISOKA_BICEP_${side}`));
      fGrp.add(makePartMesh(createTaperedLimbGeo(loP, fLen, 9, 1.05, 1.08), mats.ruby, `MOD_ISOKA_BRACER_${side}`));
      hGrp.add(makePartMesh(new THREE.SphereGeometry(0.044 * ls, 7, 6), mats.ruby, `MOD_ISOKA_GLOVE_${side}`));
    } else if (armsId === 'ronin_kimono_sleeves') {
      const slvUp = [[0, 0.098 * ls], [0.48, 0.110 * ls], [1, 0.092 * ls]];
      const fWrap = [[0, 0.074 * ls], [0.45, 0.066 * ls], [0.85, 0.050 * ls], [1, 0.042 * ls]];
      const shSph = makePartMesh(new THREE.SphereGeometry(0.092 * ls, 8, 6), mats.cloth, `MOD_RONIN_SH_SPH_${side}`);
      shSph.position.y = 0.01;
      uGrp.add(shSph);
      uGrp.add(makePartMesh(createTaperedLimbGeo(slvUp, uLen, 9, 1.06, 1.12), mats.cloth, `MOD_RONIN_SLEEVE_${side}`));
      fGrp.add(makePartMesh(new THREE.SphereGeometry(0.074 * ls, 8, 6), mats.cloth, `MOD_RONIN_ELBOW_${side}`));
      fGrp.add(makePartMesh(createTaperedLimbGeo(fWrap, fLen, 9, 1.04, 1.08), mats.darkCloth, `MOD_RONIN_WRAP_${side}`));
      hGrp.add(makePartMesh(new THREE.SphereGeometry(0.050 * ls, 7, 6), mats.skin, `MOD_RONIN_HAND_${side}`));
    } else if (armsId === 'brine_iron_brawler_fist') {
      const hugeUp = [[0, 0.092 * ls], [0.40, 0.102 * ls], [0.85, 0.078 * ls], [1, 0.072 * ls]];
      const hugeLo = [[0, 0.082 * ls], [0.35, 0.092 * ls], [0.80, 0.072 * ls], [1, 0.068 * ls]];
      uGrp.add(makePartMesh(new THREE.SphereGeometry(0.096 * ls, 9, 7), mats.skin, `MOD_BRINE_DELT_${side}`));
      uGrp.add(makePartMesh(createTaperedLimbGeo(hugeUp, uLen, 9, 1.05, 1.10), mats.skin, `MOD_BRINE_BICEP_${side}`));
      fGrp.add(makePartMesh(new THREE.SphereGeometry(0.084 * ls, 9, 7), mats.skin, `MOD_BRINE_ELBOW_${side}`));
      fGrp.add(makePartMesh(createTaperedLimbGeo(hugeLo, fLen, 9, 1.08, 1.10), mats.skin, `MOD_BRINE_FOREARM_${side}`));
      if (side === 'R') {
        const fist = makePartMesh(new THREE.DodecahedronGeometry(0.105 * ls, 0), mats.metal, 'MOD_BRINE_IRON_FIST_R');
        fist.scale.set(1.06, 1.0, 1.16);
        fist.position.set(0, -0.048, 0.03);
        hGrp.add(fist);
        const cuff = makePartMesh(new THREE.CylinderGeometry(0.078 * ls, 0.086 * ls, 0.06, 8), mats.gold, 'MOD_BRINE_FIST_CUFF_R');
        cuff.position.set(0, 0.015, 0.01);
        hGrp.add(cuff);
        const knuck = makePartMesh(new THREE.BoxGeometry(0.135 * ls, 0.056, 0.062), mats.gold, 'MOD_BRINE_KNUCKLES_R');
        knuck.position.set(0, -0.062, 0.102 * ls);
        hGrp.add(knuck);
      } else {
        hGrp.add(makePartMesh(new THREE.DodecahedronGeometry(0.078 * ls, 0), mats.skin, 'MOD_BRINE_HAND_L'));
      }
    } else if (armsId === 'vespa_chitin_claws') {
      const cUp = [[0, 0.056 * ls], [0.5, 0.052 * ls], [1, 0.042 * ls]];
      const cLo = [[0, 0.048 * ls], [0.45, 0.058 * ls], [1, 0.036 * ls]];
      uGrp.add(makePartMesh(createTaperedLimbGeo(cUp, uLen, 8), mats.darkCloth, `MOD_VESPA_ARM_UP_${side}`));
      fGrp.add(makePartMesh(createTaperedLimbGeo(cLo, fLen, 8), mats.chitin, `MOD_VESPA_ARM_LO_${side}`));
      const claw = makePartMesh(new THREE.ConeGeometry(0.044 * ls, 0.17 * ls, 5), mats.gold, `MOD_VESPA_CLAW_${side}`);
      claw.rotation.x = Math.PI;
      claw.position.set(0, -0.055, 0.04);
      hGrp.add(claw);
    } else if (armsId === 'frost_cryo_sleeves') {
      const upP = [[0, 0.056 * ls], [0.48, 0.048 * ls], [1, 0.044 * ls]];
      const loP = [[0, 0.044 * ls], [0.55, 0.068 * ls], [1, 0.082 * ls]];
      uGrp.add(makePartMesh(createTaperedLimbGeo(upP, uLen, 9, 1.0, 1.04), mats.cloth, `MOD_FROST_SLEEVE_UP_${side}`));
      fGrp.add(makePartMesh(createTaperedLimbGeo(loP, fLen, 10, 1.04, 1.06), mats.cloth, `MOD_FROST_SLEEVE_FLARE_${side}`));
      const cuff = makePartMesh(new THREE.TorusGeometry(0.072 * ls, 0.014, 6, 12), mats.ivory, `MOD_FROST_CUFF_${side}`);
      cuff.rotation.x = Math.PI * 0.5;
      cuff.position.set(0, -fLen + 0.02, 0);
      fGrp.add(cuff);
      hGrp.add(makePartMesh(new THREE.SphereGeometry(0.040 * ls, 8, 6), mats.skinBright, `MOD_FROST_HAND_${side}`));
    } else if (armsId === 'moon_crimson_forepaws') {
      // Moonhowl's signature crimson-glow slashing right forepaw + steel-clawed left forelimb!
      const isCrimson = side === 'R';
      const upP = [[0, 0.088 * ls], [0.45, 0.076 * ls], [1, 0.062 * ls]];
      const loP = [[0, 0.064 * ls], [0.45, 0.058 * ls], [1, 0.052 * ls]];
      uGrp.add(makePartMesh(createTaperedLimbGeo(upP, uLen, 10, 0.96, 1.14), mats.cloth, `MOD_MOON_FORE_UP_${side}`));
      fGrp.add(makePartMesh(createTaperedLimbGeo(loP, fLen, 10, 0.96, 1.10), isCrimson ? mats.ruby : mats.darkCloth, `MOD_MOON_FORE_LO_${side}`));
      const paw = makePartMesh(new THREE.DodecahedronGeometry(0.076 * ls, 0), isCrimson ? mats.ruby : mats.darkArmor, `MOD_MOON_FORE_PAW_${side}`);
      paw.scale.set(1.06, 0.72, 1.42);
      paw.position.set(0, -0.03, 0.04);
      hGrp.add(paw);
      for (let c = -1; c <= 1; c++) {
        const talon = makePartMesh(new THREE.ConeGeometry(0.018 * ls, 0.135 * ls, 5), isCrimson ? mats.glow : mats.metal, `MOD_MOON_TALON_${side}_${c + 1}`);
        talon.rotation.x = Math.PI * 0.54;
        talon.position.set(c * 0.036 * ls, -0.04, 0.14 * ls);
        hGrp.add(talon);
      }
    } else if (armsId === 'pip_angel_wing_arms') {
      for (let f = 0; f < 5; f++) {
        const len = 0.58 - f * 0.068;
        const wid = 0.115 - f * 0.008;
        const feather = makePartMesh(
          createExtrudedGeo([[0, 0], [sgn * len * 0.45, wid * 0.6], [sgn * len, wid * 0.15], [sgn * len * 0.78, -wid * 0.55]], 0.024, 0.006),
          f < 2 ? mats.cloth : mats.metal, `MOD_PIP_UP_WING_${side}_F${f}`, { partLayer: 'WINGS' }
        );
        feather.position.set(sgn * 0.04, 0.12 - f * 0.055, -0.06 - f * 0.01);
        feather.rotation.set(0, -sgn * 0.24, sgn * (0.48 - f * 0.14));
        uGrp.add(feather);
      }
      for (let f = 0; f < 3; f++) {
        const len = 0.36 - f * 0.05;
        const lFeather = makePartMesh(
          createExtrudedGeo([[0, 0], [sgn * len * 0.55, 0.06], [sgn * len, -0.02], [sgn * len * 0.60, -0.075]], 0.020, 0.005),
          mats.metal, `MOD_PIP_LO_WING_${side}_F${f}`, { partLayer: 'WINGS' }
        );
        lFeather.position.set(sgn * 0.06, -0.14 - f * 0.04, -0.04);
        lFeather.rotation.set(0, -sgn * 0.22, sgn * (-0.34 - f * 0.15));
        uGrp.add(lFeather);
      }
      const sat = makePartMesh(new THREE.OctahedronGeometry(0.065, 0), mats.glow, `MOD_PIP_STAR_SAT_${side}`, { forceGlyph: '✦' });
      sat.position.set(sgn * 0.18, 0.14, 0.12);
      hGrp.add(sat);
    } else if (armsId === 'pop_bat_wing_arms') {
      const membrane = makePartMesh(
        createExtrudedGeo([
          [0, 0.12], [sgn * 0.52, 0.44], [sgn * 0.46, 0.18],
          [sgn * 0.62, 0.04], [sgn * 0.42, -0.12], [sgn * 0.50, -0.30], [sgn * 0.14, -0.18]
        ], 0.024, 0.006),
        mats.cloth, `MOD_POP_BAT_WING_${side}`, { partLayer: 'WINGS' }
      );
      membrane.position.set(sgn * 0.06, 0.14, -0.08);
      membrane.rotation.y = -sgn * 0.24;
      uGrp.add(membrane);
      for (let s = 0; s < 3; s++) {
        const rib = makePartMesh(new THREE.CylinderGeometry(0.014, 0.022, 0.46 - s * 0.06, 6), mats.glow, `MOD_POP_RIB_${side}_${s}`, { partLayer: 'WINGS' });
        rib.position.set(sgn * 0.26, 0.22 - s * 0.15, -0.07);
        rib.rotation.z = sgn * (-1.15 - s * 0.34);
        uGrp.add(rib);
      }
      for (let k = 0; k < 2; k++) {
        const claw = makePartMesh(new THREE.ConeGeometry(0.022, 0.12, 4), mats.metal, `MOD_POP_WCLAW_${side}_${k}`);
        claw.position.set(sgn * (0.48 + k * 0.10), 0.36 - k * 0.26, -0.06);
        claw.rotation.z = -sgn * 0.8;
        uGrp.add(claw);
      }
      const shard = makePartMesh(new THREE.OctahedronGeometry(0.075, 0), mats.glow, `MOD_POP_SHARD_${side}`);
      shard.scale.set(0.75, 1.35, 0.75);
      shard.position.set(sgn * 0.18, 0.12, 0.12);
      hGrp.add(shard);
    } else if (armsId === 'dread_plasma_cannon_arm') {
      const upP = [[0, 0.11 * ls], [0.5, 0.10 * ls], [1, 0.09 * ls]];
      uGrp.add(makePartMesh(createTaperedLimbGeo(upP, uLen, 8), mats.darkCloth, `MOD_DREAD_ARM_UP_${side}`));
      if (side === 'L') {
        const shroud = makePartMesh(new THREE.CylinderGeometry(0.155, 0.175, fLen * 1.48, 12), mats.armor, 'MOD_DREAD_CANNON_SHROUD');
        shroud.position.set(0.02, -fLen * 0.78, 0.04);
        fGrp.add(shroud);
        for (let i = 0; i < 3; i++) {
          const ring = makePartMesh(new THREE.TorusGeometry(0.175, 0.022, 7, 14), mats.metal, `MOD_DREAD_CANNON_RING_${i}`);
          ring.rotation.x = Math.PI * 0.5;
          ring.position.set(0.02, -0.08 - i * 0.15, 0.04);
          fGrp.add(ring);
        }
        const vents = makePartMesh(new THREE.BoxGeometry(0.32, 0.28, 0.06), mats.glow, 'MOD_DREAD_CANNON_VENTS', { forceGlyph: '=' });
        vents.position.set(0.02, -fLen * 0.72, 0.16);
        fGrp.add(vents);
        const muzzle = makePartMesh(new THREE.CylinderGeometry(0.11, 0.11, 0.10, 10), mats.glow, 'MOD_DREAD_CANNON_MUZZLE', { forceGlyph: '@' });
        muzzle.position.set(0.02, -fLen * 1.56, 0.04);
        hGrp.add(muzzle);
      } else {
        const loP = [[0, 0.095 * ls], [0.5, 0.105 * ls], [1, 0.085 * ls]];
        fGrp.add(makePartMesh(createTaperedLimbGeo(loP, fLen, 8), mats.armor, 'MOD_DREAD_ARM_LO_R'));
        const elbow = makePartMesh(new THREE.SphereGeometry(0.095 * ls, 8, 6), mats.metal, 'MOD_DREAD_ELBOW_R');
        fGrp.add(elbow);
        const fist = makePartMesh(new THREE.BoxGeometry(0.14 * ls, 0.14 * ls, 0.14 * ls), mats.darkCloth, 'MOD_DREAD_FIST_R');
        hGrp.add(fist);
      }
    } else if (armsId === 'gargantua_boulder_arms') {
      const bicep = makePartMesh(new THREE.DodecahedronGeometry(0.165 * ls, 0), mats.darkArmor, `MOD_GARG_BICEP_${side}`);
      bicep.scale.set(0.95, 1.38, 0.95);
      bicep.position.set(0, -uLen * 0.48, 0);
      uGrp.add(bicep);
      const forearm = makePartMesh(new THREE.DodecahedronGeometry(0.18 * ls, 0), mats.armor, `MOD_GARG_FOREARM_${side}`);
      forearm.scale.set(1.02, 1.42, 1.02);
      forearm.position.set(0, -fLen * 0.48, 0.02);
      fGrp.add(forearm);
      const fist = makePartMesh(new THREE.DodecahedronGeometry(0.20 * ls, 0), mats.armor, `MOD_GARG_FIST_${side}`);
      fist.scale.set(1.08, 1.05, 1.12);
      fist.position.set(0, -0.02, 0.04);
      hGrp.add(fist);
      for (let k = 0; k < 2; k++) {
        const kn = makePartMesh(new THREE.DodecahedronGeometry(0.08 * ls, 0), mats.darkArmor, `MOD_GARG_KNUCKLE_${side}_${k}`);
        kn.position.set((k - 0.5) * 0.10 * ls, -0.04, 0.16 * ls);
        hGrp.add(kn);
      }
    } else if (armsId === 'thorn_clawed_branches') {
      uGrp.add(makePartMesh(createTaperedLimbGeo([[0, 0.085 * ls], [0.5, 0.068 * ls], [1, 0.064 * ls]], uLen, 7), mats.armor, `MOD_THORN_UARM_${side}`));
      fGrp.add(makePartMesh(createTaperedLimbGeo([[0, 0.068 * ls], [0.45, 0.082 * ls], [1, 0.056 * ls]], fLen, 7), mats.metal, `MOD_THORN_FARM_${side}`));
      for (let s = 0; s < 3; s++) {
        const thorn = makePartMesh(new THREE.ConeGeometry(0.026 * ls, 0.14, 5), mats.darkCloth, `MOD_THORN_BRIAR_${side}_${s}`);
        thorn.position.set(sgn * 0.07 * ls, -0.08 - s * 0.10, 0.02);
        thorn.rotation.z = -sgn * 1.15;
        fGrp.add(thorn);
      }
      for (let c = -1; c <= 1; c++) {
        const claw = makePartMesh(new THREE.ConeGeometry(0.020 * ls, 0.21, 5), mats.metal, `MOD_THORN_CLAW_${side}_${c + 1}`);
        claw.position.set(c * 0.040 * ls, -0.08, 0.05);
        claw.rotation.x = Math.PI + 0.28;
        hGrp.add(claw);
      }
    } else if (armsId === 'shark_fin_arms') {
      uGrp.add(makePartMesh(createTaperedLimbGeo([[0, 0.09 * ls], [1, 0.075 * ls]], uLen, 9), mats.chitin, `MOD_LEV_UARM_${side}`));
      fGrp.add(makePartMesh(createTaperedLimbGeo([[0, 0.08 * ls], [1, 0.065 * ls]], fLen, 9), mats.chitin, `MOD_LEV_FARM_${side}`));
      const armFin = makePartMesh(createExtrudedGeo([[0, 0], [sgn * 0.18, -0.10], [sgn * 0.04, -0.28]], 0.024, 0.005), mats.chitin, `MOD_LEV_ARMFIN_${side}`);
      armFin.position.set(sgn * 0.06 * ls, -0.06, -0.02);
      fGrp.add(armFin);
      const cuff = makePartMesh(new THREE.TorusGeometry(0.068 * ls, 0.015, 5, 10), mats.skin, `MOD_LEV_CUFF_${side}`);
      cuff.rotation.x = Math.PI * 0.5;
      cuff.position.set(0, -fLen + 0.03, 0);
      fGrp.add(cuff);
      hGrp.add(makePartMesh(new THREE.DodecahedronGeometry(0.072 * ls, 0), mats.chitin, `MOD_LEV_HAND_${side}`));
    } else if (armsId === 'wobble_greatcoat_flippers') {
      uGrp.add(makePartMesh(createTaperedLimbGeo([[0, 0.082 * ls], [0.5, 0.095 * ls], [1, 0.078 * ls]], uLen, 8, 0.85, 1.05), mats.cloth, `MOD_WOBBLE_SLV_U_${side}`));
      fGrp.add(makePartMesh(createTaperedLimbGeo([[0, 0.078 * ls], [0.7, 0.072 * ls], [1, 0.050 * ls]], fLen, 8, 0.72, 1.05), mats.cloth, `MOD_WOBBLE_SLV_F_${side}`));
      const furCuff = makePartMesh(new THREE.TorusGeometry(0.066 * ls, 0.022, 6, 12), mats.ivory, `MOD_WOBBLE_CUFF_${side}`);
      furCuff.rotation.x = Math.PI * 0.5;
      furCuff.position.set(0, -fLen + 0.03, 0);
      fGrp.add(furCuff);
      const flip = makePartMesh(new THREE.SphereGeometry(0.055 * ls, 7, 6), mats.darkCloth, `MOD_WOBBLE_FLIP_${side}`);
      flip.scale.set(0.85, 1.3, 0.7);
      hGrp.add(flip);
    } else if (armsId === 'bear_grizzly_paws') {
      uGrp.add(makePartMesh(createTaperedLimbGeo([[0, 0.096 * ls], [1, 0.084 * ls]], uLen, 9), mats.cloth, `MOD_BEAR_UARM_${side}`));
      fGrp.add(makePartMesh(createTaperedLimbGeo([[0, 0.088 * ls], [1, 0.076 * ls]], fLen, 9), mats.cloth, `MOD_BEAR_FARM_${side}`));
      const cuff = makePartMesh(new THREE.TorusGeometry(0.080 * ls, 0.022, 6, 12), mats.darkArmor, `MOD_BEAR_CUFF_${side}`);
      cuff.rotation.x = Math.PI * 0.5;
      cuff.position.set(0, -fLen + 0.03, 0);
      fGrp.add(cuff);
      const paw = makePartMesh(new THREE.DodecahedronGeometry(0.086 * ls, 0), mats.darkCloth, `MOD_BEAR_PAW_${side}`);
      paw.scale.set(1.06, 0.9, 1.2);
      hGrp.add(paw);
      for (let c = 0; c < 2; c++) {
        const claw = makePartMesh(new THREE.ConeGeometry(0.018 * ls, 0.095 * ls, 4), mats.ivory, `MOD_BEAR_CLAW_${side}_${c}`);
        claw.rotation.x = Math.PI * 0.6;
        claw.position.set((c - 0.5) * 0.045 * ls, -0.04, 0.11 * ls);
        hGrp.add(claw);
      }
    } else {
      // conductor_gold_cuff_gloves
      const upP = [[0, 0.062 * ls], [0.5, 0.054 * ls], [1, 0.048 * ls]];
      const loP = [[0, 0.052 * ls], [0.5, 0.054 * ls], [0.85, 0.048 * ls], [1, 0.042 * ls]];
      uGrp.add(makePartMesh(createTaperedLimbGeo(upP, uLen, 9, 1.02, 1.05), mats.darkCloth, `MOD_COND_SLEEVE_UP_${side}`));
      fGrp.add(makePartMesh(createTaperedLimbGeo(loP, fLen, 9, 1.02, 1.05), mats.darkCloth, `MOD_COND_SLEEVE_LO_${side}`));
      const cuff = makePartMesh(new THREE.CylinderGeometry(0.052 * ls, 0.056 * ls, 0.060, 8), mats.gold, `MOD_COND_CUFF_${side}`);
      cuff.position.set(0, -fLen + 0.03, 0);
      fGrp.add(cuff);
      hGrp.add(makePartMesh(new THREE.SphereGeometry(0.046 * ls, 7, 6), mats.ivory, `MOD_COND_GLOVE_${side}`));
    }
  }
}

// 10. BACK PROPS, WINGS & CAPES
function attachBackPropPart(rig, backId, mats, tracker) {
  if (backId === 'none') return;
  const chest = rig.bones.chest;
  const back = rig.bones.back_prop;

  if (backId === 'lina_demon_flame_wings' || backId === 'frost_ice_angel_wings') {
    const isFlame = backId === 'lina_demon_flame_wings';
    const coreMat = isFlame ? mats.flame : mats.wing;
    const altMat = isFlame ? (mats.flameBright || mats.livingFlame) : mats.metal;

    const cloakL = rig.addBone('cloak_L', chest, 0.095, 0.06, -0.11);
    const cloakR = rig.addBone('cloak_R', chest, -0.095, 0.06, -0.11);
    const outerL = rig.addBone('wing_outer_L', cloakL, 0.42, 0.24, -0.08);
    const outerR = rig.addBone('wing_outer_R', cloakR, -0.42, 0.24, -0.08);

    const gL = makeSlotGroup(cloakL, 'slot_wing_L', 1, tracker);
    const gR = makeSlotGroup(cloakR, 'slot_wing_R', -1, tracker);

    for (const [rootGrp, outerBone, sgn, side] of [
      [gL, outerL, 1, 'L'],
      [gR, outerR, -1, 'R']
    ]) {
      const innerArch = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(sgn * 0.16, 0.14, -0.04),
        new THREE.Vector3(sgn * 0.31, 0.24, -0.06),
        new THREE.Vector3(sgn * 0.42, 0.24, -0.08)
      ]);
      rootGrp.add(makePartMesh(new THREE.TubeGeometry(innerArch, 12, 0.030, 6, false), coreMat, `MOD_WING_ARCH_${side}`, { partLayer: 'WINGS' }));

      if (isFlame) {
        const hornMesh = makePartMesh(createCurlingFlameStrandGeo(0.32, 0.052, sgn * 0.05, -0.04, 1.3, sgn > 0 ? 0.5 : 2.1, 10, 6), coreMat, `MOD_WING_HORN_${side}`, { partLayer: 'WINGS' });
        hornMesh.position.set(sgn * 0.40, 0.24, -0.07);
        hornMesh.rotation.z = -sgn * 0.26;
        rootGrp.add(hornMesh);
      }

      const outerArch = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(sgn * 0.18, 0.13, -0.04),
        new THREE.Vector3(sgn * 0.36, 0.15, -0.07),
        new THREE.Vector3(sgn * 0.52, 0.02, -0.10)
      ]);
      outerBone.add(makePartMesh(new THREE.TubeGeometry(outerArch, 10, 0.026, 6, false), coreMat, `MOD_WING_TIPARCH_${side}`, { partLayer: 'WINGS' }));

      const innerWeb = makePartMesh(
        createRipplingFlameCurtainGeo((v) => 0.36 + v * 0.15, (v) => -0.02 - v * 0.06, (v) => sgn * (0.20 + v * 0.05), 0.58, 3.5, isFlame ? 0.12 : 0.05, 9, 7, -0.045),
        altMat, `MOD_WING_WEB_${side}`, { partLayer: 'WINGS' }
      );
      innerWeb.position.set(0, 0.14, -0.04);
      innerWeb.rotation.z = sgn * 0.14;
      rootGrp.add(innerWeb);

      const secSpecs = [
        { x: 0.09, y: 0.06, z: -0.03, len: 0.50, w: 0.132, rz: 0.18, m: coreMat },
        { x: 0.17, y: 0.13, z: -0.04, len: 0.60, w: 0.142, rz: 0.28, m: altMat },
        { x: 0.25, y: 0.19, z: -0.05, len: 0.68, w: 0.146, rz: 0.38, m: coreMat },
        { x: 0.33, y: 0.23, z: -0.06, len: 0.74, w: 0.142, rz: 0.48, m: altMat },
        { x: 0.41, y: 0.24, z: -0.07, len: 0.78, w: 0.136, rz: 0.58, m: coreMat }
      ];
      secSpecs.forEach((f, idx) => {
        const fm = makePartMesh(createFlameWingPlumeGeo(f.len, f.w, sgn, isFlame ? 0.07 : 0.03, 0.022), f.m, `MOD_WING_SEC_${side}_${idx}`, { partLayer: 'WINGS' });
        fm.position.set(sgn * f.x, f.y, f.z);
        fm.rotation.set(0.06, -sgn * 0.08, sgn * f.rz);
        rootGrp.add(fm);
      });

      for (let c = 0; c < 4; c++) {
        const u = (c + 0.35) / 4;
        const cm = makePartMesh(createFlameWingPlumeGeo(0.30 + u * 0.16, 0.112, sgn, 0.05, 0.020), c % 2 === 0 ? coreMat : altMat, `MOD_WING_COVERT_${side}_${c}`, { partLayer: 'WINGS' });
        cm.position.set(sgn * (0.10 + u * 0.31), 0.10 + u * 0.15, -0.02 - u * 0.04);
        cm.rotation.set(0.05, -sgn * 0.06, sgn * (0.44 + u * 0.34));
        rootGrp.add(cm);
      }

      const primSpecs = [
        { x: 0.06, y: 0.05, z: -0.02, len: 0.80, w: 0.140, rz: 0.68, m: coreMat },
        { x: 0.15, y: 0.10, z: -0.04, len: 0.86, w: 0.144, rz: 0.82, m: altMat },
        { x: 0.25, y: 0.13, z: -0.06, len: 0.88, w: 0.140, rz: 0.98, m: coreMat },
        { x: 0.34, y: 0.13, z: -0.08, len: 0.80, w: 0.130, rz: 1.15, m: altMat },
        { x: 0.43, y: 0.09, z: -0.09, len: 0.66, w: 0.116, rz: 1.34, m: coreMat },
        { x: 0.48, y: 0.03, z: -0.10, len: 0.50, w: 0.102, rz: 1.50, m: altMat }
      ];
      primSpecs.forEach((p, idx) => {
        const pm = makePartMesh(createFlameWingPlumeGeo(p.len, p.w, sgn, isFlame ? 0.09 : 0.03, 0.022), p.m, `MOD_WING_PRIM_${side}_${idx}`, { partLayer: 'WINGS' });
        pm.position.set(sgn * p.x, p.y, p.z);
        pm.rotation.set(0.08, -sgn * 0.10, sgn * p.rz);
        outerBone.add(pm);
      });
    }
    cloakL.rotation.set(0.05, -0.20, 0.08);
    cloakR.rotation.set(0.05,  0.20, -0.08);
    outerL.rotation.set(0.04, -0.14, 0.06);
    outerR.rotation.set(0.04,  0.14, -0.06);
  } else if (backId === 'conductor_jojo_cape') {
    // Articulated 3-segment billowing Opera Wind Cape (cape_upper -> cape_mid -> cape_tail)
    const capeUpper = rig.addBone('cape_upper', chest, 0, 0.22, -0.10);
    const capeMid = rig.addBone('cape_mid', capeUpper, 0, -0.44, -0.14);
    const capeTail = rig.addBone('cape_tail', capeMid, 0, -0.46, -0.15);

    const gUp = makeSlotGroup(capeUpper, 'slot_cond_cape_upper', 0, tracker);
    gUp.add(makePartMesh(createCurvedPanelGeo((v) => 0.50 + v * 0.20, (v) => -0.02 - v * 0.14, () => 0, 0.48, 8, 5, 0.056), mats.cloth, 'MOD_COND_CAPE_UPPER'));
    gUp.add(makePartMesh(createCurvedPanelGeo((v) => 0.44 + v * 0.17, (v) => 0.00 - v * 0.12, () => 0, 0.45, 7, 4, 0.040), mats.darkCloth, 'MOD_COND_CAPE_LINING_U'));

    const gMid = makeSlotGroup(capeMid, 'slot_cond_cape_mid', 0, tracker);
    gMid.add(makePartMesh(createCurvedPanelGeo((v) => 0.68 + v * 0.24, (v) => -v * 0.16, () => 0, 0.50, 9, 5, 0.056), mats.cloth, 'MOD_COND_CAPE_MID'));
    gMid.add(makePartMesh(createCurvedPanelGeo((v) => 0.60 + v * 0.21, (v) => 0.02 - v * 0.14, () => 0, 0.47, 7, 4, 0.040), mats.darkCloth, 'MOD_COND_CAPE_LINING_M'));

    const gTail = makeSlotGroup(capeTail, 'slot_cond_cape_tail', 0, tracker);
    gTail.add(makePartMesh(createCurvedPanelGeo((v) => 0.90 + v * 0.28, (v) => -v * 0.22, () => 0, 0.52, 10, 6, 0.056), mats.cloth, 'MOD_COND_CAPE_MAIN'));
    gTail.add(makePartMesh(createCurvedPanelGeo((v) => 0.80 + v * 0.24, (v) => 0.02 - v * 0.19, () => 0, 0.48, 8, 5, 0.040), mats.darkCloth, 'MOD_COND_CAPE_LINING'));

    for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
      gUp.add(makePartMesh(createCurvedPanelGeo(() => 0.065, (v) => -0.02 - v * 0.14, (v) => sgn * (0.24 + v * 0.10), 0.48, 3, 4, 0.036), mats.gold, `MOD_COND_CAPE_TRIM_U_${side}`));
      gMid.add(makePartMesh(createCurvedPanelGeo(() => 0.072, (v) => -v * 0.16, (v) => sgn * (0.33 + v * 0.12), 0.50, 3, 4, 0.036), mats.gold, `MOD_COND_CAPE_TRIM_M_${side}`));
      gTail.add(makePartMesh(createCurvedPanelGeo(() => 0.078, (v) => -v * 0.21, (v) => sgn * (0.44 + v * 0.13), 0.52, 4, 5, 0.036), mats.gold, `MOD_COND_CAPE_TRIM_${side}`));
    }
    capeUpper.rotation.set(0.10, 0.0, 0.04);
    capeMid.rotation.set(0.14, 0.04, 0.05);
    capeTail.rotation.set(0.18, 0.07, 0.06);
  } else if (backId === 'brine_admiral_cape_coat') {
    const grp = makeSlotGroup(back, 'slot_brine_cape', 0, tracker);
    grp.add(makePartMesh(createCurvedPanelGeo((v) => 0.68 + v * 0.28, (v) => -0.04 - v * 0.40, () => 0, 1.42, 7, 5, 0.11), mats.cloth, 'MOD_BRINE_CAPE_COAT'));
    grp.add(makePartMesh(createCurvedPanelGeo((v) => 0.58 + v * 0.22, (v) => 0.0 - v * 0.34, () => 0, 1.34, 6, 4, 0.08), mats.ruby, 'MOD_BRINE_CAPE_LINING'));
  } else if (backId === 'vespa_quad_wings') {
    const upperGeo = createExtrudedGeo([[0, 0], [0.36, 0.30], [0.88, 0.40], [1.04, 0.22], [0.82, -0.06], [0.28, -0.10]], 0.024, 0.005);
    const lowerGeo = createExtrudedGeo([[0, 0], [0.28, 0.04], [0.74, -0.10], [0.80, -0.28], [0.48, -0.36], [0.16, -0.18]], 0.022, 0.004);
    for (const [key, sgn, geo, mat, yOff, rot] of [
      ['wing_UL',  1, upperGeo, mats.ivory, 0.23, [0.20, -0.58,  0.12]],
      ['wing_UR', -1, upperGeo, mats.ivory, 0.23, [0.20,  0.58, -0.12]],
      ['wing_LL',  1, lowerGeo, mats.gold,  0.11, [0.12, -0.50, -0.10]],
      ['wing_LR', -1, lowerGeo, mats.gold,  0.11, [0.12,  0.50,  0.10]]
    ]) {
      const wb = rig.addBone(key, chest, sgn * 0.125, yOff, -0.13);
      const grp = makeSlotGroup(wb, `slot_${key}`, sgn, tracker);
      const m = makePartMesh(geo.clone(), mat, `MOD_VESPA_${key.toUpperCase()}`, { partLayer: 'WINGS' });
      if (sgn < 0) m.scale.x = -1;
      grp.add(m);
      wb.rotation.set(rot[0], rot[1], rot[2]);
    }
  } else if (backId === 'floating_orchestra_halo') {
    const grp = makeSlotGroup(back, 'slot_halo', 0, tracker);
    const ring = makePartMesh(new THREE.TorusGeometry(0.46, 0.024, 6, 20), mats.gold, 'MOD_HALO_RING');
    ring.position.set(0, 0.26, -0.12);
    grp.add(ring);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const orb = makePartMesh(new THREE.OctahedronGeometry(0.052, 0), mats.glow, `MOD_HALO_NODE_${i}`, { forceGlyph: '✦' });
      orb.position.set(Math.cos(a) * 0.46, 0.26 + Math.sin(a) * 0.46, -0.12);
      grp.add(orb);
    }
  } else if (backId === 'twin_katana_scabbards') {
    const grp = makeSlotGroup(back, 'slot_scabbards', 0, tracker);
    for (const sgn of [-1, 1]) {
      const sheath = makePartMesh(new THREE.CylinderGeometry(0.022, 0.018, 1.04, 6), mats.darkCloth, `MOD_BACK_SHEATH_${sgn < 0 ? 'R' : 'L'}`);
      sheath.position.set(sgn * 0.06, 0.04, -0.06);
      sheath.rotation.z = sgn * 0.56;
      grp.add(sheath);
      const guard = makePartMesh(new THREE.CylinderGeometry(0.054, 0.054, 0.02, 8), mats.gold, `MOD_BACK_SHEATH_G_${sgn < 0 ? 'R' : 'L'}`);
      guard.position.set(sgn * -0.22, 0.44, -0.06);
      guard.rotation.z = sgn * 0.56;
      grp.add(guard);
    }
  } else if (backId === 'moon_plumed_wolf_tail') {
    const tailAnchor = rig.bones.pelvis || back;
    const grp = makeSlotGroup(tailAnchor, 'slot_moon_wolf_tail', 0, tracker);
    const isQuad = Boolean(rig.isQuadruped);
    const baseY = isQuad ? 0.04 : -0.02;
    const baseZ = isQuad ? -0.34 : -0.14;
    const segSpecs = [
      { y: 0.02, z: -0.12, rTop: 0.072, rBot: 0.088, len: 0.24, rx: -0.95, m: mats.cloth },
      { y: 0.14, z: -0.32, rTop: 0.095, rBot: 0.076, len: 0.28, rx: -0.78, m: mats.darkCloth },
      { y: 0.30, z: -0.50, rTop: 0.105, rBot: 0.082, len: 0.30, rx: -0.55, m: mats.cloth },
      { y: 0.48, z: -0.62, rTop: 0.076, rBot: 0.092, len: 0.28, rx: -0.32, m: mats.glow },
      { y: 0.64, z: -0.68, rTop: 0.016, rBot: 0.068, len: 0.24, rx: -0.18, m: mats.glow }
    ];
    segSpecs.forEach((s, idx) => {
      const seg = makePartMesh(new THREE.CylinderGeometry(s.rTop, s.rBot, s.len, 8), s.m, `MOD_MOON_TAIL_SEG_${idx}`);
      seg.position.set(0, baseY + s.y, baseZ + s.z);
      seg.rotation.x = s.rx;
      grp.add(seg);
    });
    for (let f = 0; f < 4; f++) {
      const tuft = makePartMesh(new THREE.ConeGeometry(0.044, 0.16, 5), f >= 2 ? mats.glow : mats.gold, `MOD_MOON_TAIL_TUFT_${f}`);
      tuft.position.set((f % 2 === 0 ? -1 : 1) * 0.06, baseY + 0.24 + f * 0.11, baseZ - 0.34 - f * 0.08);
      tuft.rotation.set(-0.52, 0, (f % 2 === 0 ? 1 : -1) * 0.38);
      grp.add(tuft);
    }
  } else if (backId === 'sugarplum_swallowtail_wings') {
    for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
      const wb = rig.addBone(`sugar_wing_${side}`, chest, sgn * 0.08, 0.18, -0.14);
      const wGrp = makeSlotGroup(wb, `slot_sugar_wing_${side}`, sgn, tracker);
      const upWing = makePartMesh(
        createExtrudedGeo([[0, 0], [sgn * 0.38, 0.52], [sgn * 0.78, 0.44], [sgn * 0.64, 0.04], [sgn * 0.28, -0.08]], 0.022, 0.005),
        mats.wing, `MOD_SUGAR_UP_WING_${side}`, { partLayer: 'WINGS' }
      );
      upWing.rotation.y = -sgn * 0.24;
      wGrp.add(upWing);
      const loWing = makePartMesh(
        createExtrudedGeo([[0, 0], [sgn * 0.48, -0.06], [sgn * 0.54, -0.44], [sgn * 0.34, -0.62], [sgn * 0.12, -0.26]], 0.020, 0.005),
        mats.wing, `MOD_SUGAR_LO_WING_${side}`, { partLayer: 'WINGS' }
      );
      loWing.position.set(0, -0.08, 0);
      loWing.rotation.y = -sgn * 0.22;
      wGrp.add(loWing);
      const vein = makePartMesh(new THREE.CylinderGeometry(0.012, 0.016, 0.64, 5), mats.metal, `MOD_SUGAR_VEIN_${side}`, { partLayer: 'WINGS' });
      vein.position.set(sgn * 0.34, 0.22, 0);
      vein.rotation.z = -sgn * 1.05;
      wGrp.add(vein);
    }
  } else if (backId === 'honey_pot_backpack') {
    const grp = makeSlotGroup(back, 'slot_honey_backpack', 0, tracker);
    const pot = makePartMesh(
      createUpwardLatheGeo([[0, 0.16], [0.42, 0.30], [0.82, 0.22], [0.92, 0.18], [1, 0.20]], 0.52, 14),
      mats.metal, 'MOD_BEAR_BACK_POT'
    );
    pot.position.set(0.04, -0.14, -0.22);
    pot.rotation.z = -0.18;
    grp.add(pot);
    const rim = makePartMesh(new THREE.TorusGeometry(0.19, 0.046, 7, 14), mats.glow, 'MOD_BEAR_BACK_HONEY_RIM');
    rim.rotation.x = Math.PI * 0.5;
    rim.position.set(0.11, 0.35, -0.22);
    grp.add(rim);
    const drip = makePartMesh(new THREE.SphereGeometry(0.082, 7, 6), mats.glow, 'MOD_BEAR_BACK_DRIP');
    drip.scale.set(0.75, 1.55, 0.65);
    drip.position.set(0.14, 0.21, -0.04);
    grp.add(drip);
    for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
      const strap = makePartMesh(new THREE.TorusGeometry(0.20, 0.020, 5, 12), mats.darkArmor, `MOD_BEAR_PACK_STRAP_${side}`);
      strap.rotation.y = Math.PI * 0.5;
      strap.position.set(sgn * 0.16, 0.10, -0.08);
      grp.add(strap);
    }
  } else if (backId === 'librarian_swirl_pages') {
    const grp = makeSlotGroup(back, 'slot_lib_pages', 0, tracker);
    for (let i = 0; i < 9; i++) {
      const t = i / 8;
      const a = -1.9 + t * 3.8;
      const page = makePartMesh(new THREE.BoxGeometry(0.14, 0.18, 0.015), mats.ivory, `MOD_LIB_PAGE_${i}`);
      page.position.set(Math.sin(a) * 0.62, 0.20 + Math.cos(a) * 0.46, -0.10 + Math.sin(a * 2) * 0.08);
      page.rotation.set(0.35 * Math.cos(a), 0.45 * Math.sin(a), -a * 0.65);
      grp.add(page);
    }
    grp.add(makePartMesh(createCurvedPanelGeo((v) => 0.40 + v * 0.46, (v) => -0.04 - v * 0.20, () => 0, 1.08, 7, 5, 0.08), mats.cloth, 'MOD_LIB_CLOAK'));
  } else if (backId === 'starweaver_cosmic_cloak') {
    const grp = makeSlotGroup(back, 'slot_star_cloak', 0, tracker);
    grp.add(makePartMesh(createCurvedPanelGeo((v) => 0.44 + v * 0.56, (v) => -0.04 - v * 0.24, () => 0, 1.24, 9, 6, 0.09), mats.cloth, 'MOD_STAR_CLOAK_MAIN'));
    grp.add(makePartMesh(createCurvedPanelGeo((v) => 0.36 + v * 0.42, (v) => 0.0 - v * 0.18, () => 0, 1.14, 7, 5, 0.06), mats.armor, 'MOD_STAR_CLOAK_INNER'));
    for (let i = 0; i < 3; i++) {
      const star = makePartMesh(new THREE.OctahedronGeometry(0.045, 0), mats.glow, `MOD_STAR_CLOAK_PIN_${i}`, { forceGlyph: '✦' });
      star.position.set((i - 1) * 0.26, -0.15 - i * 0.18, -0.18);
      grp.add(star);
    }
  }
}

// 11. RIGHT WEAPON (Unified +Y Weapon Axis matching real Lina/Ronin/Conductor benchmarks!)
function attachWeaponRPart(rig, weaponId, mats, tracker) {
  const wb = rig.bones.weapon_R;
  const grp = makeSlotGroup(wb, 'slot_weaponR', 0, tracker);
  let tipPos = [0, 0.14, 0.10];

  if (weaponId === 'lina_royal_solar_blade') {
    const hilt = makePartMesh(new THREE.CylinderGeometry(0.015, 0.018, 0.28, 8), mats.darkArmor, 'MOD_LINA_SWORD_HILT', { partLayer: 'SWORD' });
    hilt.position.y = -0.02;
    grp.add(hilt);
    const pommel = makePartMesh(new THREE.OctahedronGeometry(0.032, 0), mats.ruby, 'MOD_LINA_SWORD_POMMEL', { partLayer: 'SWORD' });
    pommel.position.y = -0.17;
    grp.add(pommel);
    const guardGeo = createExtrudedGeo([
      [-0.195, 0.115], [-0.115, 0.042], [-0.045, 0.072], [0, 0.108],
      [0.045, 0.072], [0.115, 0.042], [0.195, 0.115],
      [0.135, 0.008], [0.055, -0.024], [0, -0.032], [-0.055, -0.024], [-0.135, 0.008]
    ], 0.026, 0.006);
    const guard = makePartMesh(guardGeo, mats.gold, 'MOD_LINA_SWORD_GUARD', { partLayer: 'SWORD' });
    guard.position.y = 0.125;
    grp.add(guard);
    const gRuby = makePartMesh(new THREE.OctahedronGeometry(0.028, 0), mats.ruby, 'MOD_LINA_SWORD_GEM', { partLayer: 'SWORD' });
    gRuby.position.set(0, 0.152, 0.016);
    grp.add(gRuby);
    const bladeGeo = createExtrudedGeo([
      [-0.038, 0.15], [0.038, 0.15], [0.056, 0.28], [0.040, 0.36],
      [0.052, 0.50], [0.042, 0.88], [0.026, 1.24], [0.0, 1.48],
      [-0.026, 1.24], [-0.042, 0.88], [-0.052, 0.50], [-0.040, 0.36], [-0.056, 0.28]
    ], 0.020, 0.005);
    grp.add(makePartMesh(bladeGeo, mats.metal, 'MOD_LINA_SWORD_BLADE', { partLayer: 'SWORD' }));
    const edgeGeo = createExtrudedGeo([[-0.022, 0.20], [0.022, 0.20], [0.026, 0.92], [0, 1.38], [-0.026, 0.92]], 0.028, 0.003);
    grp.add(makePartMesh(edgeGeo, mats.ruby, 'MOD_LINA_SWORD_FULLER', { partLayer: 'SWORD' }));
    const coreGeo = createExtrudedGeo([[-0.011, 0.22], [0.011, 0.22], [0.013, 1.02], [0, 1.40], [-0.013, 1.02]], 0.034, 0.002);
    grp.add(makePartMesh(coreGeo, mats.glow, 'MOD_LINA_SWORD_CORE', { partLayer: 'SWORD' }));
    tipPos = [0, 1.46, 0];
  } else if (weaponId === 'ronin_curved_katana') {
    const tsuka = makePartMesh(new THREE.CylinderGeometry(0.019, 0.022, 0.38, 8), mats.darkCloth, 'MOD_RONIN_TSUKA', { partLayer: 'SWORD' });
    tsuka.position.y = -0.07;
    grp.add(tsuka);
    const kashira = makePartMesh(new THREE.CylinderGeometry(0.024, 0.022, 0.036, 8), mats.metal, 'MOD_RONIN_POMMEL', { partLayer: 'SWORD' });
    kashira.position.y = -0.26;
    grp.add(kashira);
    const tsuba = makePartMesh(new THREE.CylinderGeometry(0.068, 0.068, 0.020, 12), mats.gold, 'MOD_RONIN_TSUBA', { partLayer: 'SWORD' });
    tsuba.position.y = 0.12;
    grp.add(tsuba);
    const spine = makePartMesh(createExtrudedGeo([
      [-0.014, 0.13], [-0.012, 0.56], [0.004, 1.02], [0.044, 1.44], [0.102, 1.66],
      [0.068, 1.44], [0.024, 1.02], [0.008, 0.56], [0.006, 0.13]
    ], 0.016, 0.004), mats.metal, 'MOD_RONIN_SPINE', { partLayer: 'SWORD' });
    grp.add(spine);
    const edge = makePartMesh(createExtrudedGeo([
      [0.006, 0.13], [0.008, 0.56], [0.024, 1.02], [0.068, 1.44], [0.118, 1.68],
      [0.094, 1.42], [0.044, 1.01], [0.026, 0.55], [0.022, 0.13]
    ], 0.012, 0.003), mats.glow, 'MOD_RONIN_BLADE', { partLayer: 'SWORD' });
    grp.add(edge);
    tipPos = [0.11, 1.66, 0];
  } else if (weaponId === 'isoka_razor_ace') {
    const cardGeo = createExtrudedGeo([[-0.072, 0], [0.072, 0], [0.072, 0.22], [-0.072, 0.22]], 0.015, 0.004);
    const ace = makePartMesh(cardGeo, mats.ivory, 'MOD_ISOKA_ACE', { forceGlyph: '#' });
    ace.position.set(0, 0.04, 0.055);
    grp.add(ace);
    const pip = makePartMesh(new THREE.OctahedronGeometry(0.032, 0), mats.glow, 'MOD_ISOKA_ACE_PIP');
    pip.scale.set(0.8, 1.1, 0.35);
    pip.position.set(0, 0.15, 0.068);
    grp.add(pip);
    tipPos = [0, 0.26, 0.06];
  } else if (weaponId === 'conductor_maestro_baton') {
    grp.add(makePartMesh(new THREE.SphereGeometry(0.036, 8, 6), mats.cloth, 'MOD_COND_BATON_POMMEL'));
    const ferrule = makePartMesh(new THREE.CylinderGeometry(0.025, 0.030, 0.070, 8), mats.gold, 'MOD_COND_BATON_FERRULE');
    ferrule.position.y = 0.054;
    grp.add(ferrule);
    const shaft = makePartMesh(new THREE.CylinderGeometry(0.012, 0.020, 0.72, 8), mats.ivory, 'MOD_COND_BATON_SHAFT');
    shaft.position.y = 0.42;
    grp.add(shaft);
    const tipStar = makePartMesh(new THREE.OctahedronGeometry(0.038, 0), mats.glow, 'MOD_COND_BATON_TIP', { forceGlyph: '✦' });
    tipStar.position.y = 0.78;
    grp.add(tipStar);
    tipPos = [0, 0.80, 0];
  } else if (weaponId === 'glacial_spire_staff') {
    const shaft = makePartMesh(new THREE.CylinderGeometry(0.022, 0.018, 1.62, 8), mats.metal, 'MOD_FROST_STAFF');
    shaft.position.y = 0.56;
    grp.add(shaft);
    const ring = makePartMesh(new THREE.TorusGeometry(0.09, 0.016, 6, 12), mats.gold, 'MOD_FROST_STAFF_RING');
    ring.position.y = 1.38;
    grp.add(ring);
    const crystal = makePartMesh(new THREE.OctahedronGeometry(0.11, 0), mats.glow, 'MOD_FROST_STAFF_GEM', { forceGlyph: '@' });
    crystal.scale.set(0.82, 1.48, 0.82);
    crystal.position.y = 1.42;
    grp.add(crystal);
    tipPos = [0, 1.56, 0];
  } else if (weaponId === 'vespa_stinger_lance') {
    const grip = makePartMesh(new THREE.CylinderGeometry(0.022, 0.022, 0.34, 7), mats.darkCloth, 'MOD_VESPA_LANCE_GRIP');
    grp.add(grip);
    const guard = makePartMesh(new THREE.ConeGeometry(0.11, 0.22, 8), mats.gold, 'MOD_VESPA_LANCE_GUARD');
    guard.position.y = 0.24;
    grp.add(guard);
    const spear = makePartMesh(new THREE.ConeGeometry(0.072, 1.24, 8), mats.gold, 'MOD_VESPA_LANCE_SHAFT');
    spear.position.y = 0.86;
    grp.add(spear);
    tipPos = [0, 1.48, 0];
  } else if (weaponId === 'abyssal_sea_anchor') {
    const shank = makePartMesh(new THREE.CylinderGeometry(0.034, 0.042, 0.98, 8), mats.metal, 'MOD_BRINE_ANCHOR_R_SHANK');
    shank.position.y = 0.42;
    grp.add(shank);
    const stock = makePartMesh(new THREE.BoxGeometry(0.42, 0.06, 0.06), mats.gold, 'MOD_BRINE_ANCHOR_R_STOCK');
    stock.position.y = 0.16;
    grp.add(stock);
    const flukes = makePartMesh(createExtrudedGeo([
      [-0.36, -0.14], [-0.26, 0.06], [0, 0.18], [0.26, 0.06], [0.36, -0.14],
      [0.24, -0.16], [0.16, -0.02], [0, 0.06], [-0.16, -0.02], [-0.24, -0.16]
    ], 0.050, 0.012), mats.metal, 'MOD_BRINE_ANCHOR_R_FLUKES');
    flukes.position.y = 0.88;
    grp.add(flukes);
    tipPos = [0, 1.06, 0];
  } else if (weaponId === 'banan_crescent_sceptre') {
    grp.add(makePartMesh(new THREE.CylinderGeometry(0.020, 0.024, 0.56, 8), mats.armor, 'MOD_BANAN_HILT', { partLayer: 'SWORD' }));
    const pommel = makePartMesh(new THREE.OctahedronGeometry(0.036, 0), mats.gold, 'MOD_BANAN_POMMEL', { partLayer: 'SWORD' });
    pommel.position.y = -0.28;
    grp.add(pommel);
    const guard = makePartMesh(new THREE.TorusGeometry(0.085, 0.020, 6, 12), mats.gold, 'MOD_BANAN_GUARD', { partLayer: 'SWORD' });
    guard.position.set(0, 0.18, 0);
    grp.add(guard);
    const crescent = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.22, 0),
      new THREE.Vector3(-0.16, 0.48, 0.04),
      new THREE.Vector3(-0.22, 0.84, 0.02),
      new THREE.Vector3(-0.04, 1.14, 0)
    ]);
    grp.add(makePartMesh(new THREE.TubeGeometry(crescent, 14, 0.048, 8, false), mats.glow, 'MOD_BANAN_CRESCENT', { partLayer: 'SWORD' }));
    const tip = makePartMesh(new THREE.ConeGeometry(0.042, 0.16, 6), mats.glow, 'MOD_BANAN_TIP', { partLayer: 'SWORD' });
    tip.position.set(-0.01, 1.19, 0);
    tip.rotation.z = -0.58;
    grp.add(tip);
    const gem = makePartMesh(new THREE.OctahedronGeometry(0.038, 0), mats.ruby, 'MOD_BANAN_SCEPTRE_GEM', { partLayer: 'SWORD' });
    gem.position.set(0, 0.18, 0.025);
    grp.add(gem);
    tipPos = [-0.02, 1.24, 0];
  } else if (weaponId === 'wobble_barrel_mallet') {
    const haft = makePartMesh(new THREE.CylinderGeometry(0.036, 0.042, 1.18, 8), mats.darkArmor, 'MOD_WOBBLE_HAFT', { partLayer: 'SWORD' });
    haft.position.y = 0.22;
    grp.add(haft);
    const barrel = makePartMesh(createUpwardLatheGeo([[0, 0.18], [0.5, 0.25], [1, 0.18]], 0.56, 14), mats.darkArmor, 'MOD_WOBBLE_BARREL', { partLayer: 'SWORD' });
    barrel.rotation.z = Math.PI * 0.5;
    barrel.position.set(0.28, 0.78, 0);
    grp.add(barrel);
    for (const ox of [-0.18, 0.18]) {
      const band = makePartMesh(new THREE.TorusGeometry(0.225, 0.026, 6, 14), mats.metal, `MOD_WOBBLE_BAND_${ox > 0 ? 'L' : 'R'}`, { partLayer: 'SWORD' });
      band.rotation.y = Math.PI * 0.5;
      band.position.set(ox, 0.78, 0);
      grp.add(band);
      const cap = makePartMesh(new THREE.CylinderGeometry(0.175, 0.175, 0.04, 12), mats.gold, `MOD_WOBBLE_CAP_${ox > 0 ? 'L' : 'R'}`, { partLayer: 'SWORD' });
      cap.rotation.z = Math.PI * 0.5;
      cap.position.set(ox * 1.55, 0.78, 0);
      grp.add(cap);
    }
    tipPos = [0, 0.96, 0];
  } else if (weaponId === 'chrono_pocket_staff') {
    const shaft = makePartMesh(new THREE.CylinderGeometry(0.020, 0.024, 1.18, 8), mats.gold, 'MOD_CHRONO_SHAFT', { partLayer: 'SWORD' });
    shaft.position.y = 0.36;
    grp.add(shaft);
    const clockGear = buildForgeGear(0.13, 0.022, 8, mats.gold, 'MOD_CHRONO_STAFF_GEAR');
    clockGear.position.set(0, 0.96, 0);
    grp.add(clockGear);
    const core = makePartMesh(new THREE.SphereGeometry(0.048, 8, 6), mats.glow, 'MOD_CHRONO_STAFF_CORE', { partLayer: 'SWORD' });
    core.position.set(0, 0.96, 0);
    grp.add(core);
    tipPos = [0, 1.08, 0];
  } else if (weaponId === 'indie_coiled_whip') {
    grp.add(makePartMesh(new THREE.CylinderGeometry(0.022, 0.026, 0.26, 7), mats.armor, 'MOD_INDIE_WHIP_HANDLE', { partLayer: 'SWORD' }));
    for (let i = 0; i < 3; i++) {
      const coil = makePartMesh(new THREE.TorusGeometry(0.145 - i * 0.018, 0.018, 6, 14), mats.gold, `MOD_INDIE_COIL_${i}`, { partLayer: 'SWORD' });
      coil.position.set(0, -0.14, 0.02 + i * 0.014);
      coil.rotation.y = 0.38;
      grp.add(coil);
    }
    const lash = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.26, 0.04),
      new THREE.Vector3(-0.18, -0.44, 0.18),
      new THREE.Vector3(0.06, -0.58, 0.38)
    ]);
    grp.add(makePartMesh(new THREE.TubeGeometry(lash, 10, 0.016, 6, false), mats.gold, 'MOD_INDIE_WHIP_LASH', { partLayer: 'SWORD' }));
    tipPos = [0.06, -0.56, 0.38];
  } else if (weaponId === 'sora_kingdom_keyblade') {
    const shaft = makePartMesh(new THREE.CylinderGeometry(0.034, 0.038, 1.30, 8), mats.metal, 'MOD_SORA_KEY_SHAFT', { partLayer: 'SWORD' });
    shaft.position.set(0, 0.62, 0);
    grp.add(shaft);
    const dGuard = makePartMesh(new THREE.BoxGeometry(0.26, 0.30, 0.052), mats.gold, 'MOD_SORA_KEY_GUARD', { partLayer: 'SWORD' });
    dGuard.position.set(0, 0.04, 0);
    grp.add(dGuard);
    const teeth = makePartMesh(new THREE.BoxGeometry(0.22, 0.24, 0.048), mats.gold, 'MOD_SORA_KEY_TEETH', { partLayer: 'SWORD' });
    teeth.position.set(0.13, 1.12, 0);
    grp.add(teeth);
    const charm = makePartMesh(new THREE.SphereGeometry(0.052, 7, 6), mats.metal, 'MOD_SORA_KEY_CHARM', { partLayer: 'SWORD' });
    charm.position.set(0, -0.20, 0);
    grp.add(charm);
    tipPos = [0, 1.28, 0];
  } else if (weaponId === 'librarian_quill_wand') {
    const rod = makePartMesh(new THREE.CylinderGeometry(0.016, 0.020, 0.88, 7), mats.gold, 'MOD_LIB_QUILL_ROD', { partLayer: 'SWORD' });
    rod.position.y = 0.24;
    grp.add(rod);
    const plume = makePartMesh(new THREE.ConeGeometry(0.075, 0.34, 6), mats.ivory, 'MOD_LIB_QUILL_PLUME', { partLayer: 'SWORD' });
    plume.position.set(0, 0.72, 0);
    grp.add(plume);
    const nib = makePartMesh(new THREE.ConeGeometry(0.024, 0.10, 5), mats.glow, 'MOD_LIB_QUILL_NIB', { partLayer: 'SWORD' });
    nib.rotation.x = Math.PI;
    nib.position.set(0, -0.22, 0);
    grp.add(nib);
    tipPos = [0, 0.88, 0];
  } else if (weaponId === 'sugar_star_wand') {
    const shaft = makePartMesh(new THREE.CylinderGeometry(0.018, 0.022, 1.12, 8), mats.metal, 'MOD_SUGAR_WAND_SHAFT', { partLayer: 'SWORD' });
    shaft.position.y = 0.32;
    grp.add(shaft);
    const star = makePartMesh(new THREE.OctahedronGeometry(0.11, 0), mats.glow, 'MOD_SUGAR_WAND_STAR', { partLayer: 'SWORD', forceGlyph: '✦' });
    star.position.set(0, 0.90, 0);
    grp.add(star);
    const halo = makePartMesh(new THREE.TorusGeometry(0.135, 0.016, 6, 14), mats.metal, 'MOD_SUGAR_WAND_HALO', { partLayer: 'SWORD' });
    halo.position.set(0, 0.90, 0);
    grp.add(halo);
    const ribbon = makePartMesh(new THREE.ConeGeometry(0.042, 0.18, 5), mats.cloth, 'MOD_SUGAR_WAND_BOW', { partLayer: 'SWORD' });
    ribbon.position.set(0, 0.74, 0);
    grp.add(ribbon);
    tipPos = [0, 1.02, 0];
  } else if (weaponId === 'bear_honeypot_hammer') {
    const shaft = makePartMesh(new THREE.CylinderGeometry(0.036, 0.042, 1.08, 8), mats.armor, 'MOD_BEAR_HAMMER_SHAFT', { partLayer: 'SWORD' });
    shaft.position.set(0, 0.28, 0);
    grp.add(shaft);
    const pommel = makePartMesh(new THREE.SphereGeometry(0.056, 8, 6), mats.gold, 'MOD_BEAR_HAMMER_POMMEL', { partLayer: 'SWORD' });
    pommel.position.set(0, -0.26, 0);
    grp.add(pommel);
    const headPot = makePartMesh(
      createUpwardLatheGeo([[0, 0.15], [0.38, 0.26], [0.76, 0.20], [0.88, 0.16], [1, 0.19]], 0.52, 14),
      mats.armor, 'MOD_BEAR_HAMMER_POT_HEAD', { partLayer: 'SWORD' }
    );
    headPot.rotation.z = Math.PI * 0.5;
    headPot.position.set(0.26, 0.80, 0);
    grp.add(headPot);
    for (const hx of [-0.14, 0.14]) {
      const hoop = makePartMesh(new THREE.TorusGeometry(0.22, 0.024, 6, 12), mats.metal, `MOD_BEAR_HAMMER_HOOP_${hx > 0 ? 'L' : 'R'}`, { partLayer: 'SWORD' });
      hoop.rotation.y = Math.PI * 0.5;
      hoop.position.set(hx, 0.80, 0);
      grp.add(hoop);
    }
    const honeyRim = makePartMesh(new THREE.TorusGeometry(0.18, 0.042, 7, 14), mats.glow, 'MOD_BEAR_HAMMER_HONEY_RIM', { partLayer: 'SWORD' });
    honeyRim.rotation.y = Math.PI * 0.5;
    honeyRim.position.set(-0.22, 0.80, 0);
    grp.add(honeyRim);
    const honeyDrip = makePartMesh(new THREE.SphereGeometry(0.075, 7, 6), mats.glow, 'MOD_BEAR_HAMMER_HONEY_DRIP', { partLayer: 'SWORD' });
    honeyDrip.scale.set(0.7, 1.5, 0.65);
    honeyDrip.position.set(-0.24, 0.64, 0.06);
    grp.add(honeyDrip);
    tipPos = [0, 1.04, 0];
  }

  rig.addSocket('WEAPON_TIP_R', wb, tipPos[0], tipPos[1], tipPos[2]);
}

// 12. LEFT WEAPON / OFF-HAND
function attachWeaponLPart(rig, weaponId, mats, tracker) {
  const wb = rig.bones.weapon_L;
  const grp = makeSlotGroup(wb, 'slot_weaponL', 0, tracker);
  let castPos = [0, -0.04, 0.14];

  if (weaponId === 'lina_solar_orb') {
    const orb = makePartMesh(new THREE.SphereGeometry(0.10, 10, 8), mats.glow, 'MOD_LINA_ORB', { forceGlyph: '@' });
    orb.position.set(0, 0.02, 0.14);
    grp.add(orb);
    const ring = makePartMesh(new THREE.TorusGeometry(0.145, 0.014, 5, 14), mats.gold, 'MOD_LINA_ORB_RING');
    ring.position.set(0, 0.02, 0.14);
    ring.rotation.set(0.75, 0.35, 0);
    grp.add(ring);
    castPos = [0, 0.02, 0.22];
  } else if (weaponId === 'frost_floating_diamond') {
    const shard = makePartMesh(new THREE.OctahedronGeometry(0.115, 0), mats.glow, 'MOD_FROST_DIAMOND', { forceGlyph: '♦' });
    shard.scale.set(0.66, 1.55, 0.66);
    shard.position.set(0, 0.08, 0.16);
    grp.add(shard);
    const ring = makePartMesh(new THREE.TorusGeometry(0.155, 0.012, 5, 14), mats.ivory, 'MOD_FROST_DIAMOND_RING');
    ring.position.set(0, 0.08, 0.16);
    ring.rotation.set(1.15, 0.4, 0.2);
    grp.add(ring);
    castPos = [0, 0.12, 0.24];
  } else if (weaponId === 'isoka_five_card_fan') {
    const cardGeo = createExtrudedGeo([[-0.072, 0], [0.072, 0], [0.072, 0.20], [-0.072, 0.20]], 0.015, 0.004);
    for (let c = -2; c <= 2; c++) {
      const fanCard = makePartMesh(cardGeo.clone(), c % 2 === 0 ? mats.ivory : mats.ruby, `MOD_ISOKA_FAN_${c + 2}`);
      fanCard.position.set(c * 0.044, 0.03, 0.050 + Math.abs(c) * 0.007);
      fanCard.rotation.z = -c * 0.24;
      grp.add(fanCard);
    }
    castPos = [0, 0.14, 0.08];
  } else if (weaponId === 'brine_sea_anchor_offhand') {
    const shank = makePartMesh(new THREE.CylinderGeometry(0.034, 0.042, 0.98, 8), mats.metal, 'MOD_BRINE_ANCHOR_SHANK');
    shank.position.set(0, 0.25, 0);
    grp.add(shank);
    const stock = makePartMesh(new THREE.BoxGeometry(0.42, 0.06, 0.06), mats.gold, 'MOD_BRINE_ANCHOR_STOCK');
    stock.position.set(0, 0.62, 0);
    grp.add(stock);
    const flukes = makePartMesh(createExtrudedGeo([
      [-0.36, 0.14], [-0.26, -0.06], [0, -0.18], [0.26, -0.06], [0.36, 0.14],
      [0.24, 0.16], [0.16, 0.02], [0, -0.06], [-0.16, 0.02], [-0.24, 0.16]
    ], 0.050, 0.012), mats.metal, 'MOD_BRINE_ANCHOR_FLUKES');
    flukes.position.set(0, -0.15, 0);
    grp.add(flukes);
    castPos = [0, -0.17, 0.04];
  } else if (weaponId === 'conductor_transverse_flute') {
    const flute = makePartMesh(new THREE.CylinderGeometry(0.015, 0.015, 0.66, 8), mats.gold, 'MOD_COND_FLUTE');
    flute.rotation.z = Math.PI * 0.5;
    flute.position.set(0.16, 0, 0.12);
    grp.add(flute);
    castPos = [0.46, 0, 0.12];
  } else if (weaponId === 'ronin_yumi_bow') {
    const bowGeo = createExtrudedGeo([
      [-0.04, -0.78], [0.14, -0.42], [0.18, -0.08], [0.16, 0.28], [0.24, 0.78], [0.12, 1.18], [-0.06, 1.38],
      [-0.12, 1.34], [0.05, 1.14], [0.17, 0.76], [0.09, 0.28], [0.11, -0.08], [0.07, -0.40], [-0.10, -0.74]
    ], 0.030, 0.007);
    const bow = makePartMesh(bowGeo, mats.gold, 'MOD_RONIN_YUMI');
    bow.position.set(0.06, -0.04, 0.12);
    grp.add(bow);
    castPos = [0.18, 0.20, 0.16];
  } else if (weaponId === 'arcane_grimoire') {
    const lPg = makePartMesh(new THREE.BoxGeometry(0.16, 0.022, 0.22), mats.ivory, 'MOD_TOME_L');
    lPg.position.set(-0.075, 0.02, 0.16);
    lPg.rotation.z = 0.28;
    grp.add(lPg);
    const rPg = makePartMesh(new THREE.BoxGeometry(0.16, 0.022, 0.22), mats.ivory, 'MOD_TOME_R');
    rPg.position.set(0.075, 0.02, 0.16);
    rPg.rotation.z = -0.28;
    grp.add(rPg);
    const sigil = makePartMesh(new THREE.OctahedronGeometry(0.052, 0), mats.glow, 'MOD_TOME_SIGIL', { forceGlyph: '✦' });
    sigil.position.set(0, 0.14, 0.16);
    grp.add(sigil);
    castPos = [0, 0.16, 0.20];
  } else if (weaponId === 'iron_hook_buckler') {
    const shield = makePartMesh(new THREE.CylinderGeometry(0.24, 0.22, 0.045, 10), mats.darkArmor, 'MOD_BUCKLER');
    shield.rotation.x = Math.PI * 0.5;
    shield.position.set(0.04, 0, 0.12);
    grp.add(shield);
    const boss = makePartMesh(new THREE.ConeGeometry(0.07, 0.12, 6), mats.gold, 'MOD_BUCKLER_SPIKE');
    boss.rotation.x = Math.PI * 0.5;
    boss.position.set(0.04, 0, 0.18);
    grp.add(boss);
    castPos = [0.04, 0, 0.26];
  } else if (weaponId === 'starweaver_sun_staff') {
    const shaft = makePartMesh(new THREE.CylinderGeometry(0.020, 0.024, 1.48, 8), mats.gold, 'MOD_STAR_STAFF_SHAFT');
    shaft.position.y = 0.42;
    grp.add(shaft);
    const ringOut = makePartMesh(new THREE.TorusGeometry(0.16, 0.020, 6, 18), mats.gold, 'MOD_STAR_STAFF_RING_OUT');
    ringOut.position.set(0, 1.18, 0);
    grp.add(ringOut);
    const ringIn = makePartMesh(new THREE.TorusGeometry(0.10, 0.016, 6, 14), mats.glow, 'MOD_STAR_STAFF_RING_IN');
    ringIn.position.set(0, 1.18, 0);
    ringIn.rotation.y = 0.65;
    grp.add(ringIn);
    const apex = makePartMesh(new THREE.OctahedronGeometry(0.088, 0), mats.glow, 'MOD_STAR_STAFF_CORE', { forceGlyph: '✦' });
    apex.position.set(0, 1.18, 0);
    grp.add(apex);
    const ferrule = makePartMesh(new THREE.ConeGeometry(0.036, 0.12, 6), mats.gold, 'MOD_STAR_STAFF_FERRULE');
    ferrule.rotation.x = Math.PI;
    ferrule.position.set(0, -0.34, 0);
    grp.add(ferrule);
    castPos = [0, 1.34, 0];
  } else if (weaponId === 'honeybear_dipper_pot') {
    const shaft = makePartMesh(new THREE.CylinderGeometry(0.030, 0.036, 0.88, 8), mats.metal, 'MOD_BEAR_SPOON_SHAFT');
    shaft.position.y = 0.22;
    grp.add(shaft);
    const bowl = makePartMesh(new THREE.SphereGeometry(0.145, 10, 8), mats.metal, 'MOD_BEAR_SPOON_BOWL');
    bowl.scale.set(1.0, 1.28, 0.58);
    bowl.position.set(0, 0.68, 0);
    grp.add(bowl);
    const honey = makePartMesh(new THREE.SphereGeometry(0.115, 9, 8), mats.glow, 'MOD_BEAR_SPOON_HONEY');
    honey.scale.set(0.95, 1.25, 0.72);
    honey.position.set(0, 0.70, 0.05);
    grp.add(honey);
    const drip1 = makePartMesh(new THREE.ConeGeometry(0.035, 0.14, 5), mats.glow, 'MOD_BEAR_SPOON_DRIP1');
    drip1.rotation.x = Math.PI;
    drip1.position.set(0.06, 0.56, 0.08);
    grp.add(drip1);
    const drip2 = makePartMesh(new THREE.SphereGeometry(0.042, 6, 5), mats.glow, 'MOD_BEAR_SPOON_DRIP2');
    drip2.position.set(-0.05, 0.60, 0.07);
    grp.add(drip2);
    castPos = [0, 0.78, 0.05];
  } else if (weaponId === 'librarian_open_book') {
    const pL = makePartMesh(new THREE.BoxGeometry(0.20, 0.26, 0.025), mats.ivory, 'MOD_LIB_BOOK_L');
    pL.position.set(-0.09, 0.02, 0.12);
    pL.rotation.y = 0.42;
    const pR = makePartMesh(new THREE.BoxGeometry(0.20, 0.26, 0.025), mats.ivory, 'MOD_LIB_BOOK_R');
    pR.position.set(0.09, 0.02, 0.12);
    pR.rotation.y = -0.42;
    const spine = makePartMesh(new THREE.BoxGeometry(0.05, 0.27, 0.04), mats.gold, 'MOD_LIB_BOOK_SPINE');
    spine.position.set(0, 0.02, 0.10);
    const orb = makePartMesh(new THREE.OctahedronGeometry(0.09, 0), mats.glow, 'MOD_LIB_BOOK_GLOW', { forceGlyph: '✦' });
    orb.position.set(0, 0.10, 0.20);
    grp.add(pL, pR, spine, orb);
    castPos = [0, 0.12, 0.22];
  } else if (weaponId === 'chrono_watch_orb') {
    const orb = makePartMesh(new THREE.SphereGeometry(0.095, 10, 8), mats.glow, 'MOD_CHRONO_ORB', { forceGlyph: '@' });
    orb.position.set(0, 0.02, 0.12);
    grp.add(orb);
    const ring = makePartMesh(new THREE.TorusGeometry(0.135, 0.015, 6, 16), mats.gold, 'MOD_CHRONO_ORB_RING');
    ring.position.set(0, 0.02, 0.12);
    ring.rotation.set(0.85, 0.4, 0);
    grp.add(ring);
    const hand = makePartMesh(new THREE.BoxGeometry(0.016, 0.09, 0.016), mats.gold, 'MOD_CHRONO_ORB_NEEDLE');
    hand.position.set(0, 0.05, 0.19);
    grp.add(hand);
    castPos = [0, 0.04, 0.22];
  }

  rig.addSocket('HAND_CAST_L', wb, castPos[0], castPos[1], castPos[2]);
}

// 13. AMBIENT FLOATING AURA ACCENTS
function attachAuraPart(rig, auraId, mats, tracker) {
  if (auraId === 'none') return;
  const auraBone = rig.addBone('aura_orbit', rig.bones.chest, 0, 0.12, 0);
  const grp = makeSlotGroup(auraBone, 'slot_aura', 0, tracker);

  if (auraId === 'floating_embers') {
    const pts = [[-0.44, 0.34, 0.12], [0.46, 0.26, 0.10], [-0.36, -0.24, 0.18], [0.40, -0.18, -0.14], [0.08, 0.52, -0.18]];
    pts.forEach(([x, y, z], i) => {
      const m = makePartMesh(new THREE.OctahedronGeometry(0.032 + (i % 2) * 0.010, 0), mats.flame, `MOD_AURA_EMBER_${i}`, { forceGlyph: '*' });
      m.position.set(x, y, z);
      grp.add(m);
    });
  } else if (auraId === 'orbiting_cards') {
    const cardGeo = createExtrudedGeo([[-0.055, 0], [0.055, 0], [0.055, 0.15], [-0.055, 0.15]], 0.010, 0.003);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.5;
      const m = makePartMesh(cardGeo.clone(), i === 0 ? mats.ruby : mats.ivory, `MOD_AURA_CARD_${i}`);
      m.position.set(Math.cos(a) * 0.54, -0.05 + i * 0.14, Math.sin(a) * 0.32);
      m.rotation.set(0.25, -a, 0.28);
      grp.add(m);
    }
  } else if (auraId === 'harmonic_runes') {
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
      const m = makePartMesh(new THREE.OctahedronGeometry(0.045, 0), mats.glow, `MOD_AURA_RUNE_${i}`, { forceGlyph: '✦' });
      m.position.set(Math.cos(a) * 0.52, 0.08 + Math.sin(a * 2) * 0.18, Math.sin(a) * 0.26);
      grp.add(m);
    }
  } else if (auraId === 'frost_crystals') {
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const m = makePartMesh(new THREE.OctahedronGeometry(0.048, 0), mats.glow, `MOD_AURA_FROST_${i}`, { forceGlyph: '♦' });
      m.scale.set(0.7, 1.5, 0.7);
      m.position.set(Math.cos(a) * 0.54, 0.06 + (i % 2) * 0.22, Math.sin(a) * 0.28);
      grp.add(m);
    }
  } else if (auraId === 'hive_sparks') {
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const m = makePartMesh(new THREE.OctahedronGeometry(0.036, 0), mats.gold, `MOD_AURA_HIVE_${i}`, { forceGlyph: '✦' });
      m.position.set(Math.cos(a) * 0.58, -0.08 + (i % 3) * 0.18, Math.sin(a) * 0.30 - 0.08);
      grp.add(m);
    }
  }
}

/* ============================================================================
 * LIVE 3D DYNAMIC FX BUILDER (COMPANIONS + SOCKET ENERGY TETHERS + BODY OVERLAY)
 * Tagged userData.isDynamicFx = true and mounted inside rig.dynamicFxGroup so
 * 3D shows the full living boss while static 128x74 body bakes stay razor-clean!
 * ============================================================================ */

function makeFxMesh3D(geo, colorHex, emissiveHex, name, opacity = 0.92) {
  const rgb = hexToRgb(colorHex);
  const mat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(colorHex),
    emissive: new THREE.Color(emissiveHex || colorHex),
    emissiveIntensity: 0.72,
    roughness: 0.25,
    metalness: 0.18,
    transparent: opacity < 0.99,
    opacity,
    side: THREE.DoubleSide
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = name;
  mesh.userData = {
    isDynamicFx: true,
    partObjId: name,
    partLayer: 'DYNAMIC_FX',
    bank: 'glow',
    baseRgb: rgb,
    shadowRgb: mixRgb([12, 16, 28], rgb, 0.5),
    hiRgb: mixRgb(rgb, [255, 255, 255], 0.55),
    accentRgb: rgb,
    emissive: true
  };
  return mesh;
}

function attachDynamicFx3D(rig, recipe, mats) {
  const fxGroup = new THREE.Group();
  fxGroup.name = 'dynamic_fx_group';
  rig.rootGroup.add(fxGroup);
  rig.dynamicFxGroup = fxGroup;
  rig.dynamicFxRefs = { companionOrbit: null, tetherMeshes: [], overlayGroup: null };

  const glowHex = mats.glowHex || '#38bdf8';

  // 1. 3D ORBITING COMPANIONS (e.g. Lina's Twin Flying Flame Dragons!)
  const compId = recipe.parts?.companions || 'none';
  if (compId !== 'none') {
    const orbitGrp = new THREE.Group();
    orbitGrp.name = 'fx_companions_3d';
    orbitGrp.position.set(0, 1.15, 0);
    fxGroup.add(orbitGrp);
    rig.dynamicFxRefs.companionOrbit = orbitGrp;

    if (compId === 'lina_twin_dragons') {
      const p = ENERGY_TYPES.solar_flame;
      for (let d = 0; d < 2; d++) {
        const sgn = d === 0 ? 1 : -1;
        const pts = [];
        for (let i = 0; i <= 18; i++) {
          const u = i / 18;
          const a = d * Math.PI + sgn * (u * Math.PI * 1.45);
          const r = 0.78 + Math.sin(u * Math.PI * 2) * 0.10;
          const y = (u - 0.5) * 0.85 * sgn + Math.sin(a * 1.2) * 0.24;
          pts.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r));
        }
        const curve = new THREE.CatmullRomCurve3(pts);
        orbitGrp.add(makeFxMesh3D(new THREE.TubeGeometry(curve, 28, 0.044, 7, false), p.outer, p.mid, `FX_DRAGON_BODY_${d}`, 0.94));
        orbitGrp.add(makeFxMesh3D(new THREE.TubeGeometry(curve, 24, 0.022, 6, false), p.core, p.core, `FX_DRAGON_CORE_${d}`, 0.96));

        const headPos = pts[pts.length - 1];
        const prevPos = pts[pts.length - 2];
        const headGrp = new THREE.Group();
        headGrp.position.copy(headPos);
        headGrp.lookAt(headPos.clone().add(headPos.clone().sub(prevPos)));
        const snout = makeFxMesh3D(new THREE.ConeGeometry(0.075, 0.24, 6), p.mid, p.outer, `FX_DRAGON_HEAD_${d}`);
        snout.rotation.x = Math.PI * 0.5;
        headGrp.add(snout);
        for (const hs of [-1, 1]) {
          const horn = makeFxMesh3D(new THREE.ConeGeometry(0.018, 0.18, 5), p.core, p.mid, `FX_DRAGON_HORN_${d}_${hs}`);
          horn.position.set(hs * 0.055, 0.045, -0.07);
          horn.rotation.set(-0.75, 0, hs * 0.35);
          headGrp.add(horn);
        }
        orbitGrp.add(headGrp);
      }
    } else if (compId === 'frost_cryo_shards') {
      const p = ENERGY_TYPES.cryo_frost;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const m = makeFxMesh3D(new THREE.OctahedronGeometry(0.068, 0), p.mid, p.core, `FX_FROST_SHARD_${i}`, 0.9);
        m.scale.set(0.55, 1.8, 0.55);
        m.position.set(Math.cos(a) * 0.72, Math.sin(a * 2) * 0.24, Math.sin(a) * 0.72);
        orbitGrp.add(m);
      }
    } else if (compId === 'moonhowl_astral_wisps') {
      const p = ENERGY_TYPES.astral_lunar;
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        const geo = i % 2 === 0 ? new THREE.TorusGeometry(0.11, 0.022, 6, 12, Math.PI * 1.25) : new THREE.OctahedronGeometry(0.065, 0);
        const m = makeFxMesh3D(geo, i % 2 === 0 ? p.core : p.mid, p.outer, `FX_MOON_COMP_${i}`, 0.92);
        m.position.set(Math.cos(a) * 0.80, -0.15 + Math.sin(a * 2) * 0.20, Math.sin(a) * 0.80);
        orbitGrp.add(m);
      }
    } else if (compId === 'conductor_musical_staff') {
      const p = ENERGY_TYPES.harmonic_gold;
      const ring = makeFxMesh3D(new THREE.TorusGeometry(0.82, 0.016, 6, 36), p.mid, p.core, 'FX_COND_STAFF_RING', 0.88);
      ring.rotation.x = Math.PI * 0.44;
      ring.rotation.y = 0.24;
      orbitGrp.add(ring);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        const note = makeFxMesh3D(new THREE.OctahedronGeometry(0.055, 0), p.core, p.mid, `FX_COND_NOTE_${i}`, 0.94);
        note.position.set(Math.cos(a) * 0.82, Math.sin(a) * 0.22, Math.sin(a) * 0.82);
        orbitGrp.add(note);
      }
    } else if (compId === 'vespa_wasp_swarm') {
      const p = ENERGY_TYPES.venom_amber;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const drone = makeFxMesh3D(new THREE.SphereGeometry(0.052, 8, 6), p.mid, p.outer, `FX_VESPA_DRONE_${i}`, 0.94);
        drone.scale.set(0.8, 0.7, 1.5);
        drone.position.set(Math.cos(a) * 0.78, 0.14 + Math.sin(a * 3) * 0.25, Math.sin(a) * 0.78);
        orbitGrp.add(drone);
      }
    } else {
      // Generic sculpted orbital spheres / echoes (Isoka, Ronin, Brinebeard, Shadow Wraiths)
      const p = resolveEnergyPalette('match_glow', glowHex);
      const n = compId === 'shadow_wraith_orbs' ? 3 : 5;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        const m = makeFxMesh3D(new THREE.OctahedronGeometry(0.058, 0), p.mid, p.core, `FX_COMP_ORB_${i}`, 0.88);
        m.position.set(Math.cos(a) * 0.74, Math.sin(a * 2) * 0.22, Math.sin(a) * 0.74);
        orbitGrp.add(m);
      }
    }
  }

  // 2. 3D SOCKET-TO-SOCKET ENERGY TETHERING
  const tether = recipe.energyTether;
  if (tether && tether.route !== 'none') {
    const routeDef = ENERGY_TETHER_ROUTES.find((r) => r.id === tether.route);
    const pal = resolveEnergyPalette(tether.energyType, glowHex);
    rig.rootGroup.updateMatrixWorld(true);
    const invRoot = new THREE.Matrix4().copy(rig.rootGroup.matrixWorld).invert();
    const radius = 0.012 + (tether.intensity || 0.7) * 0.014;

    if (routeDef) {
      routeDef.sockets.forEach(([kA, kB], idx) => {
        const sA = rig.sockets[kA];
        const sB = rig.sockets[kB];
        if (!sA || !sB) return;
        const vA = new THREE.Vector3().setFromMatrixPosition(sA.matrixWorld).applyMatrix4(invRoot);
        const vB = new THREE.Vector3().setFromMatrixPosition(sB.matrixWorld).applyMatrix4(invRoot);
        if (vA.distanceTo(vB) < 0.04) return;
        const mid = vA.clone().lerp(vB, 0.5);
        const pts = [vA];
        if (tether.style === 'crackling_bolt') {
          for (let k = 1; k <= 4; k++) {
            const u = k / 5;
            const pt = vA.clone().lerp(vB, u);
            pt.x += Math.sin(k * 4.2 + idx) * 0.07;
            pt.y += Math.cos(k * 3.1 + idx) * 0.06;
            pt.z += 0.04;
            pts.push(pt);
          }
        } else if (tether.style === 'spiral_conduit') {
          for (let k = 1; k <= 8; k++) {
            const u = k / 9;
            const pt = vA.clone().lerp(vB, u);
            const ang = u * Math.PI * 4 + idx;
            const amp = Math.sin(u * Math.PI) * 0.065;
            pt.x += Math.cos(ang) * amp;
            pt.z += Math.sin(ang) * amp;
            pts.push(pt);
          }
        } else if (tether.style === 'arcing_stream') {
          mid.y += 0.14;
          mid.z += 0.12;
          pts.push(mid);
        }
        pts.push(vB);
        const curve = new THREE.CatmullRomCurve3(pts);
        const tube = makeFxMesh3D(new THREE.TubeGeometry(curve, 18, radius, 6, false), pal.outer, pal.core, `FX_TETHER_${idx}`, 0.90);
        fxGroup.add(tube);
        rig.dynamicFxRefs.tetherMeshes.push(tube);
      });
    }
  }

  // 3. 3D BODY SURFACE OVERLAY SHELLS
  const overlay = recipe.bodyOverlayFx;
  if (overlay && overlay.type !== 'none') {
    const pal = resolveEnergyPalette(overlay.energyType, glowHex);
    const ovGrp = new THREE.Group();
    ovGrp.name = 'fx_body_overlay_3d';
    ovGrp.position.set(0, 1.12, 0);
    fxGroup.add(ovGrp);
    rig.dynamicFxRefs.overlayGroup = ovGrp;

    const ribbons = 2;
    for (let r = 0; r < ribbons; r++) {
      const pts = [];
      for (let i = 0; i <= 16; i++) {
        const u = i / 16;
        const a = u * Math.PI * 2.5 + r * Math.PI;
        const rad = 0.34 + (1 - u) * 0.14;
        pts.push(new THREE.Vector3(Math.cos(a) * rad, -0.42 + u * 0.92, Math.sin(a) * rad));
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      const ribbon = makeFxMesh3D(
        new THREE.TubeGeometry(curve, 22, 0.012 + (overlay.intensity || 0.6) * 0.010, 5, false),
        r === 0 ? pal.mid : pal.outer,
        pal.core,
        `FX_BODY_RIBBON_${r}`,
        0.58 + (overlay.intensity || 0.6) * 0.25
      );
      ovGrp.add(ribbon);
    }
  }
}

export function updateRigDynamicFx3D(rig, tSec = 0) {
  if (rig?.dynamicFxRefs) {
    const { companionOrbit, overlayGroup } = rig.dynamicFxRefs;
    if (companionOrbit) {
      companionOrbit.rotation.y = tSec * 0.95;
      companionOrbit.position.y = 1.15 + Math.sin(tSec * 2.2) * 0.05;
    }
    if (overlayGroup) {
      overlayGroup.rotation.y = -tSec * 0.72;
    }
  }
  const b = rig?.bones;
  const r = rig?.rest;
  if (b?.cape_upper && r?.cape_upper) {
    const gust = 0.08 + Math.sin(tSec * 2.1) * 0.07;
    b.cape_upper.rotation.x = r.cape_upper.rot.x + Math.sin(tSec * 2.6) * 0.11 + gust * 0.6;
    b.cape_upper.rotation.z = r.cape_upper.rot.z + Math.cos(tSec * 1.9) * 0.09;
    if (b.cape_mid && r.cape_mid) {
      b.cape_mid.rotation.x = r.cape_mid.rot.x + Math.sin(tSec * 2.6 - 0.85) * 0.17 + gust;
      b.cape_mid.rotation.y = r.cape_mid.rot.y + Math.sin(tSec * 2.0 - 0.6) * 0.10;
      b.cape_mid.rotation.z = r.cape_mid.rot.z + Math.cos(tSec * 1.9 - 0.7) * 0.13;
    }
    if (b.cape_tail && r.cape_tail) {
      b.cape_tail.rotation.x = r.cape_tail.rot.x + Math.sin(tSec * 2.6 - 1.70) * 0.24 + gust * 1.3;
      b.cape_tail.rotation.y = r.cape_tail.rot.y + Math.sin(tSec * 2.0 - 1.2) * 0.14;
      b.cape_tail.rotation.z = r.cape_tail.rot.z + Math.cos(tSec * 1.9 - 1.4) * 0.18;
    }
  }
}

/* ============================================================================
 * HEROIC REST STANCES (Applied BEFORE captureRestPose — Zero Stiff Mannequins!)
 * ============================================================================ */

function applyHeroicStance(rig, stanceId, archId, parts) {
  const b = rig.bones;
  const hasTwoHandBlade = parts.weaponR === 'lina_royal_solar_blade' || parts.weaponR === 'ronin_curved_katana' || parts.weaponR === 'glacial_spire_staff';

  if (archId === 'quadruped_beast' || stanceId === 'quadruped_prowl') {
    // True Moonhowl Quadruped Predator Wolf Stance (horizontal lupine spine, head low & snarling, digitigrade haunches!)
    b.pelvis.position.y -= 0.16;
    b.pelvis.rotation.set(0.32, 0.22, 0);
    b.spine.rotation.set(0.56, -0.06, 0);
    b.chest.rotation.set(0.42, -0.08, 0);
    b.head.rotation.set(-1.05, -0.10, 0);
    b.upper_arm_R.rotation.set(-1.02, 0.12, -0.18);
    b.forearm_R.rotation.set(-0.22, 0, 0);
    b.upper_arm_L.rotation.set(-0.88, -0.12, 0.16);
    b.forearm_L.rotation.set(-0.34, 0, 0);
    b.thigh_R.rotation.set(-0.68, 0, -0.10);
    b.calf_R.rotation.set(0.86, 0, 0);
    b.thigh_L.rotation.set(-0.42, 0, 0.10);
    b.calf_L.rotation.set(0.76, 0, 0);
    return;
  }

  if (stanceId === 'acrobat_duelist') {
    // Isoka's mature athletic fencing stance
    b.pelvis.rotation.y = 0.24;
    b.spine.rotation.y = -0.15;
    b.head.rotation.y = -0.09;
    b.upper_arm_R.rotation.set(-0.88, 0.14, -0.46);
    b.forearm_R.rotation.set(-1.02, 0, 0);
    b.weapon_R.rotation.set(hasTwoHandBlade ? 0.56 : 0.10, 0.12, hasTwoHandBlade ? 0.28 : 0);
    b.upper_arm_L.rotation.set(-0.52, -0.18, 0.58);
    b.forearm_L.rotation.set(-0.78, 0, 0);
    b.thigh_R.rotation.set(-0.20, 0, -0.11);
    b.calf_R.rotation.set(0.16, 0, 0);
    b.thigh_L.rotation.set(0.20, 0, 0.12);
    b.calf_L.rotation.set(0.14, 0, 0);
  } else if (stanceId === 'samurai_ready') {
    // Ronin's grounded wide kendo / iaijutsu ready stance
    b.pelvis.rotation.y = 0.24;
    b.spine.rotation.y = -0.14;
    b.head.rotation.y = -0.10;
    b.upper_arm_R.rotation.set(-0.76, 0.22, -0.26);
    b.forearm_R.rotation.set(-0.80, 0, 0);
    b.weapon_R.rotation.set(0.66, 0.18, 0.44);
    b.upper_arm_L.rotation.set(-0.66, -0.32, 0.22);
    b.forearm_L.rotation.set(-0.88, 0, 0);
    b.thigh_L.rotation.set(-0.26, 0, 0.15);
    b.calf_L.rotation.set(0.28, 0, 0);
    b.thigh_R.rotation.set(0.24, 0, -0.16);
    b.calf_R.rotation.set(0.20, 0, 0);
  } else if (stanceId === 'heavy_corsair') {
    // Brinebeard's towering emperor corsair stance
    b.pelvis.rotation.y = -0.14;
    b.spine.rotation.y = 0.08;
    b.upper_arm_R.rotation.set(-0.44, 0.12, -0.30);
    b.forearm_R.rotation.set(-0.74, 0, 0);
    b.weapon_R.rotation.set(0.45, 0, 0.22);
    b.upper_arm_L.rotation.set(-0.26, -0.14, 0.34);
    b.forearm_L.rotation.set(-0.58, 0, 0);
    b.weapon_L.rotation.set(0.50, 0, 0.22);
    b.thigh_L.rotation.set(-0.18, 0, 0.11);
    b.calf_L.rotation.set(0.18, 0, 0);
    b.thigh_R.rotation.set(0.18, 0, -0.11);
    b.calf_R.rotation.set(0.16, 0, 0);
  } else if (stanceId === 'hover_monarch') {
    // Queen Vespa's hovering monarch stance
    b.pelvis.position.y += 0.06;
    b.upper_arm_R.rotation.set(-0.62, 0.14, -0.38);
    b.forearm_R.rotation.set(-0.78, 0, 0);
    b.weapon_R.rotation.set(0.58, 0, 0.22);
    b.upper_arm_L.rotation.set(-0.52, -0.14, 0.38);
    b.forearm_L.rotation.set(-0.72, 0, 0);
    b.thigh_R.rotation.set(-0.30, 0, -0.16);
    b.calf_R.rotation.set(0.64, 0, 0);
    b.thigh_L.rotation.set(-0.22, 0, 0.16);
    b.calf_L.rotation.set(0.58, 0, 0);
  } else if (stanceId === 'celestial_float') {
    // Pip / Pop floating winged orb stance
    b.pelvis.position.y += 0.08;
    b.chest.rotation.x = 0.04;
    b.upper_arm_R.rotation.set(-0.08, 0.08, -0.10);
    b.forearm_R.rotation.set(-0.12, 0, 0);
    b.upper_arm_L.rotation.set(-0.08, -0.08, 0.10);
    b.forearm_L.rotation.set(-0.12, 0, 0);
  } else {
    // regal_sovereign (Lina / Conductor graceful heroic poise!)
    b.pelvis.rotation.y = 0.16;
    b.chest.rotation.y = -0.08;
    b.head.rotation.y = -0.08;
    if (parts.weaponR === 'conductor_maestro_baton') {
      b.upper_arm_R.rotation.set(-0.82, 0.12, -0.44);
      b.forearm_R.rotation.set(-0.72, 0, 0.06);
      b.weapon_R.rotation.set(0.55, 0.08, -0.26);
    } else {
      b.upper_arm_R.rotation.set(-0.14, 0.12, -0.34);
      b.forearm_R.rotation.set(-0.22, 0.0, 0.06);
      b.weapon_R.rotation.set(2.48, 0.10, 0.38);
    }
    b.upper_arm_L.rotation.set(-0.64, -0.16, 0.96);
    b.forearm_L.rotation.set(-0.82, 0.0, 0.10);
    b.thigh_R.rotation.set(-0.16, 0, -0.07);
    b.calf_R.rotation.set(0.14, 0, 0);
    b.thigh_L.rotation.set(0.16, 0, 0.09);
    b.calf_L.rotation.set(0.18, 0, 0);
  }

  // Secondary cloth/hair flow rest offsets
  if (b.hair_root) b.hair_root.rotation.set(0.14, -0.08, -0.08);
  if (b.hair_mid)  b.hair_mid.rotation.set(0.10, -0.06, -0.05);
  if (b.hair_tip)  b.hair_tip.rotation.set(0.12, 0, -0.04);
  if (b.skirt_back) b.skirt_back.rotation.set(0.12, 0, 0);
  if (b.skirt_R) b.skirt_R.rotation.set(0.06, 0, -0.08);
  if (b.skirt_L) b.skirt_L.rotation.set(0.06, 0, 0.08);
}

/* ============================================================================
 * EXTERNAL BLENDER .GLB SOCKET DROP-IN
 * ============================================================================ */

export function attachExternalGlbToSocket(rig, glbScene, opts = {}) {
  const boneName = opts.boneName || 'head';
  const targetBone = rig.bones[boneName] || rig.bones.chest || rig.rootGroup;
  const wrapper = new THREE.Group();
  wrapper.name = opts.name || `glb_${boneName}`;

  const clone = glbScene.clone(true);
  const box = new THREE.Box3().setFromObject(clone);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);
  const maxDim = Math.max(0.001, size.x, size.y, size.z);
  const baseNorm = (opts.targetMeters ?? 0.42) / maxDim;
  clone.position.sub(center);
  clone.scale.multiplyScalar(baseNorm * (opts.scale ?? 1.0));

  const fallbackHex = opts.fallbackHex || '#38bdf8';
  const bank = opts.bank || 'armor';
  let meshIdx = 0;

  clone.traverse((child) => {
    if (!child.isMesh) return;
    meshIdx++;
    const matColorHex = child.material?.color ? `#${child.material.color.getHexString()}` : fallbackHex;
    const baseRgb = hexToRgb(matColorHex);
    child.userData = {
      ...child.userData,
      partObjId: `GLB_${boneName.toUpperCase()}_${meshIdx}`,
      partLayer: opts.partLayer || 'BODY',
      bank,
      baseRgb,
      shadowRgb: mixRgb([12, 16, 28], baseRgb, 0.45),
      hiRgb: mixRgb(baseRgb, [255, 255, 255], 0.42),
      accentRgb: hexToRgb(fallbackHex),
      emissive: Boolean(opts.emissive)
    };
  });

  wrapper.add(clone);
  wrapper.position.set(opts.offsetX || 0, opts.offsetY || 0, opts.offsetZ || 0);
  wrapper.rotation.set(opts.rotX || 0, opts.rotY || 0, opts.rotZ || 0);
  targetBone.add(wrapper);
  return wrapper;
}

export function validateModularRecipe(recipe) {
  const errors = [];
  if (!recipe || typeof recipe !== 'object') {
    return { valid: false, errors: ['Recipe must be a JSON object.'] };
  }
  if (!ARCHETYPES[recipe.archetype]) {
    errors.push(`Unknown archetype "${recipe.archetype}".`);
  }
  const parts = recipe.parts || {};
  for (const slot of MODULAR_SLOT_ORDER) {
    const items = MODULAR_PART_CATALOG[slot];
    const val = parts[slot];
    if (!val || !items.some((i) => i.id === val)) {
      errors.push(`Invalid part "${val}" for slot "${slot}".`);
    }
  }
  return { valid: errors.length === 0, errors };
}

/* ============================================================================
 * MASTER RIG BUILDER, POSE DRIVER & CANVAS2D SPRITE PACK BAKER
 * ============================================================================ */

export function buildCharacterRigFromRecipe(rawRecipe, glbAttachments = []) {
  const recipe = normalizeModularRecipe(rawRecipe);
  const arch = ARCHETYPES[recipe.archetype] || ARCHETYPES.humanoid_regal;
  const mats = resolveRecipeMaterials(recipe);
  const p = recipe.proportions;

  // Apply body proportion sliders directly into canonical skeleton bone lengths & widths
  const baseCfg = arch.rigCfg;
  const legMul = p.height * p.limbLen;
  const rigCfg = {
    pelvisY:   baseCfg.pelvisY * legMul,
    spineH:    baseCfg.spineH * p.height,
    chestH:    baseCfg.chestH * p.height,
    neckY:     baseCfg.neckY * p.height,
    shoulderX: baseCfg.shoulderX * p.shoulders,
    shoulderY: baseCfg.shoulderY * p.height,
    upperArmL: baseCfg.upperArmL * p.limbLen,
    forearmL:  baseCfg.forearmL * p.limbLen,
    hipX:      baseCfg.hipX * (0.72 + 0.28 * p.waist),
    thighL:    baseCfg.thighL * legMul,
    calfL:     baseCfg.calfL * legMul
  };

  const rig = createHumanoidSkeleton(rigCfg);
  const headScale = arch.headScale * p.headScale;
  const sx = arch.torsoScale[0] * p.shoulders;
  const sy = arch.torsoScale[1] * p.height;
  const sz = arch.torsoScale[2] * (0.85 + 0.15 * p.shoulders);
  const ls = arch.limbScale;

  const slotTrackers = Object.fromEntries(MODULAR_SLOT_ORDER.map((s) => [s, []]));
  const parts = recipe.parts;

  attachHeadPart(rig, parts.head, mats, headScale, slotTrackers.head);
  attachHairPart(rig, parts.hair, mats, headScale, slotTrackers.hair);
  attachHeadgearPart(rig, parts.headgear, mats, headScale, slotTrackers.headgear);
  attachCollarPart(rig, parts.collar, mats, sx, sy, sz, slotTrackers.collar);
  attachTorsoPart(rig, parts.torso, mats, sx, sy, sz, p.waist, slotTrackers.torso);
  attachShouldersPart(rig, parts.shoulders, mats, sx, sy, sz, slotTrackers.shoulders);
  attachWaistPart(rig, parts.waist, mats, sx, sz, p.waist, slotTrackers.waist);
  attachLegsPart(rig, parts.legs, mats, ls, rigCfg.thighL, rigCfg.calfL, slotTrackers.legs);
  attachArmsPart(rig, parts.arms, mats, ls, rigCfg.upperArmL, rigCfg.forearmL, slotTrackers.arms);
  attachBackPropPart(rig, parts.backProp, mats, slotTrackers.backProp);
  attachWeaponRPart(rig, parts.weaponR, mats, slotTrackers.weaponR);
  attachWeaponLPart(rig, parts.weaponL, mats, slotTrackers.weaponL);
  attachAuraPart(rig, parts.aura, mats, slotTrackers.aura);

  // Apply per-slot fine-tuning overrides (scale, offsetY, offsetZ, spread, tintHex)
  for (const slot of MODULAR_SLOT_ORDER) {
    if (recipe.partTweaks?.[slot]) {
      applySlotTintAndTweaks(slotTrackers[slot], recipe.partTweaks[slot]);
    }
  }

  // Canonical sockets guaranteed across EVERY modular rig
  rig.addSocket('CROWN_APEX', rig.bones.head, 0, 0.34 * headScale, 0);
  rig.addSocket('BACK_WING_L', rig.bones.back_prop,  0.64, 0.24, -0.10);
  rig.addSocket('BACK_WING_R', rig.bones.back_prop, -0.64, 0.24, -0.10);

  if (Array.isArray(glbAttachments)) {
    for (const att of glbAttachments) {
      if (att?.scene) attachExternalGlbToSocket(rig, att.scene, att);
    }
  }

  // Apply heroic rest stance BEFORE captureRestPose so every preset looks benchmark-ready!
  applyHeroicStance(rig, recipe.stanceId, arch.id, parts);

  // Mount live 3D Companions, Energy Tethering & Body Surface FX after stance settles sockets!
  attachDynamicFx3D(rig, recipe, mats);

  const uniformScale = clampNum(recipe.scale, 0.70, 1.35, 1.0);
  rig.rootGroup.scale.setScalar(uniformScale);
  rig.archetype = arch;
  rig.materials = mats;
  rig.recipe = recipe;
  rig.camSpec = {
    target: [arch.camSpec.target[0], arch.camSpec.target[1] * p.height * uniformScale, arch.camSpec.target[2]],
    halfHeight: arch.camSpec.halfHeight * Math.max(0.88, p.height * uniformScale),
    elevationDeg: arch.camSpec.elevationDeg
  };

  captureRestPose(rig);
  assertRigFinite(rig, `build_${recipe.id}`);
  return rig;
}

export function applyForgePose(rig, poseId = 'idle', phase = 0) {
  const s = Math.sin(phase * Math.PI * 2);
  const c = Math.cos(phase * Math.PI * 2);
  let pose = {};

  if (poseId === 'windup') {
    pose = {
      lungeZ: -0.10, spinePitch: -0.14, spineYaw: -0.42 - s * 0.06,
      armRFwd: 0.95, armROut: 0.38, elbowRBend: 0.65,
      armLFwd: 0.42, armLOut: 0.22, elbowLBend: 0.52,
      thighRFwd: -0.18, kneeRBend: 0.26, thighLFwd: 0.22, kneeLBend: 0.20,
      cloakFlow: -0.22, wingFlap: 0.22 + s * 0.08
    };
  } else if (poseId === 'slash') {
    pose = {
      lungeZ: 0.26, liftY: -0.06, spinePitch: 0.26, spineYaw: 0.64,
      armRFwd: 1.18, armROut: 0.14, elbowRBend: 0.18, weaponRPitch: 0.42,
      armLFwd: -0.24, armLOut: 0.32, elbowLBend: 0.45,
      thighRFwd: 0.38, kneeRBend: 0.34, thighLFwd: -0.30, kneeLBend: 0.16,
      cloakFlow: 0.65, hairFlow: 0.55, wingFlap: -0.28
    };
  } else if (poseId === 'cast') {
    pose = {
      liftY: 0.06 + s * 0.03, spinePitch: -0.08, spineYaw: -0.18,
      armRFwd: 0.62, armROut: 0.42, elbowRBend: 0.34,
      armLFwd: 1.05, armLOut: 0.20, elbowLBend: 0.24,
      cloakFlow: 0.34, hairFlow: 0.28, wingFlap: 0.32 * s
    };
  } else if (poseId === 'lunge') {
    pose = {
      lungeZ: 0.34, liftY: -0.09, spinePitch: 0.36, spineYaw: 0.24,
      armRFwd: 1.32, armROut: 0.08, elbowRBend: 0.10,
      armLFwd: -0.40, armLOut: 0.28, elbowLBend: 0.38,
      thighRFwd: 0.48, kneeRBend: 0.50, thighLFwd: -0.42, kneeLBend: 0.20,
      cloakFlow: 0.85, hairFlow: 0.72, wingFlap: -0.40
    };
  } else if (poseId === 'ohk') {
    pose = {
      liftY: 0.18 + s * 0.04, spinePitch: -0.20,
      armRFwd: 1.45, armROut: 0.58, elbowRBend: 0.18,
      armLFwd: 1.45, armLOut: 0.58, elbowLBend: 0.18,
      thighRFwd: 0.10, kneeRBend: 0.32, thighLFwd: -0.12, kneeLBend: 0.28,
      skirtFlare: 0.28, cloakFlow: 0.70, hairFlow: 0.60, wingFlap: 0.45 * c
    };
  } else {
    // Subtle heroic breathing cycle preserving the benchmark rest stance!
    pose = {
      liftY: s * 0.016,
      spinePitch: s * 0.022,
      armRFwd: c * 0.03,
      armLFwd: -c * 0.03,
      cloakFlow: 0.06 + s * 0.05,
      wingFlap: s * 0.16
    };
  }

  applyAnatomicalPose(rig, pose);

  // Secondary animation for Lina/Frost articulated demon/angel wings, flame hair tendrils & floating aura!
  const b = rig.bones;
  const r = rig.rest;
  const wFlare = (pose.wingFlap || 0) * 0.55;
  if (b.cloak_L && r.cloak_L) b.cloak_L.rotation.y = r.cloak_L.rot.y - wFlare;
  if (b.cloak_R && r.cloak_R) b.cloak_R.rotation.y = r.cloak_R.rot.y + wFlare;
  if (b.wing_outer_L && r.wing_outer_L) b.wing_outer_L.rotation.y = r.wing_outer_L.rot.y - wFlare * 0.8;
  if (b.wing_outer_R && r.wing_outer_R) b.wing_outer_R.rotation.y = r.wing_outer_R.rot.y + wFlare * 0.8;

  if (b.cape_upper && r.cape_upper) {
    const flow = pose.cloakFlow || 0;
    const pWave = phase * Math.PI * 2;
    b.cape_upper.rotation.x = r.cape_upper.rot.x + flow * 0.35 + Math.sin(pWave) * 0.09;
    b.cape_upper.rotation.z = r.cape_upper.rot.z + Math.cos(pWave) * 0.07;
    if (b.cape_mid && r.cape_mid) {
      b.cape_mid.rotation.x = r.cape_mid.rot.x + flow * 0.48 + Math.sin(pWave - 0.85) * 0.14;
      b.cape_mid.rotation.z = r.cape_mid.rot.z + Math.cos(pWave - 0.7) * 0.11;
    }
    if (b.cape_tail && r.cape_tail) {
      b.cape_tail.rotation.x = r.cape_tail.rot.x + flow * 0.62 + Math.sin(pWave - 1.7) * 0.20;
      b.cape_tail.rotation.z = r.cape_tail.rot.z + Math.cos(pWave - 1.4) * 0.15;
    }
  }

  if (b.aura_orbit && r.aura_orbit) {
    b.aura_orbit.rotation.y = r.aura_orbit.rot.y + phase * Math.PI * 2;
    b.aura_orbit.position.y = r.aura_orbit.pos.y + Math.sin(phase * Math.PI * 4) * 0.03;
  }

  if (poseId === 'ohk') {
    for (const k of ['hair_ssj_center', 'hair_ssj_L', 'hair_ssj_R', 'hair_ssj_backL', 'hair_ssj_backR', 'hair_ssj_outerL', 'hair_ssj_outerR']) {
      if (b[k] && r[k]) {
        b[k].rotation.x = r[k].rot.x * 0.15;
        b[k].scale.set(1.0, 1.05 + s * 0.08, 1.0);
      }
    }
  }

  assertRigFinite(rig, `forge_pose_${poseId}`);
}

export function disposeRigResources(rig) {
  if (!rig?.rootGroup) return;
  rig.rootGroup.traverse((obj) => {
    if (!obj.isMesh) return;
    if (obj.geometry) obj.geometry.dispose();
    if (Array.isArray(obj.material)) obj.material.forEach((m) => m?.dispose?.());
    else if (obj.material) obj.material.dispose();
  });
}

export function bakeRecipeToCanvas2DPack(rawRecipe, opts = {}) {
  const recipe = normalizeModularRecipe(rawRecipe);
  const rig = buildCharacterRigFromRecipe(recipe, opts.glbAttachments || []);
  const cam = createCameraForRig(rig.camSpec || rig.archetype.camSpec);
  const flamePhase = opts.flamePhase ?? 0.4;
  const fireBounce = (recipe.parts.backProp === 'lina_demon_flame_wings' || recipe.parts.hair === 'lina_living_flame') ? 0.55 : 0.0;

  const directions = {};
  const directionSockets = {};
  const poseDirections = { idle: {}, windup: {}, active: {} };
  let neutralSocketsS = null;
  let sBounds = null;

  const poseMap = [
    ['idle', 'idle'],
    ['windup', 'windup'],
    ['active', opts.activePoseId || 'slash']
  ];

  // Keep dynamic 3D FX (orbiting dragons/tethers/body FX) out of static body rasterization so
  // live 2-pass Canvas2D FX renders crisply around & over the sprite without frozen duplicates!
  if (rig.dynamicFxGroup) rig.dynamicFxGroup.visible = false;

  for (const [bucket, poseId] of poseMap) {
    for (const dirSpec of DIRS_8_SPEC) {
      applyForgePose(rig, poseId, 0);
      rig.rootGroup.rotation.y = dirSpec.yaw;
      const { packed: rawPacked, bounds } = rasterizeRigToAscii128(rig.rootGroup, cam, {
        cols: COLS,
        rows: ROWS,
        flamePhase,
        fireBounce
      });
      const packed = applyAsciiStyleToPacked(rawPacked, recipe.asciiStyle);
      poseDirections[bucket][dirSpec.code] = packed;
      if (bucket === 'idle') {
        directions[dirSpec.code] = packed;
        directionSockets[dirSpec.code] = sampleRigSockets(rig, cam, { cols: COLS, rows: ROWS });
        if (dirSpec.code === 'S') {
          neutralSocketsS = directionSockets.S;
          sBounds = bounds;
        }
      }
    }
  }

  if (rig.dynamicFxGroup) rig.dynamicFxGroup.visible = true;

  const gAnchorCell = neutralSocketsS?.GROUND_ANCHOR?.cell || [64, 68];
  const chestCell = neutralSocketsS?.CHEST_CORE?.cell || [64, 30];
  const topRow = sBounds ? sBounds.minRow : 4;
  const botRow = Math.max(sBounds ? sBounds.maxRow : 68, gAnchorCell[1]);
  const visHeightRows = Math.max(38, botRow - topRow + 1);
  const partManifest = listPartObjectsManifest(rig.rootGroup);
  const mats = rig.materials;

  disposeRigResources(rig);

  const safeId = String(recipe.id || `forge_${Date.now()}`).replace(/[^a-zA-Z0-9_-]/g, '_');
  const weaponLabel = MODULAR_PART_CATALOG.weaponR.find((w) => w.id === recipe.parts.weaponR)?.label || 'Custom';

  return {
    schema_version: 'kizuna_modular_forge_pack_v4',
    id: safeId,
    display_name: recipe.name || safeId,
    entity_class: recipe.entityClass || 'BOSS',
    archetype: recipe.archetype || 'humanoid_regal',
    weapon_label: weaponLabel,
    accent_hex: mats.accentHex,
    glow_hex: mats.glowHex,
    baked_at: new Date().toISOString(),
    recipe,
    fx_profile: {
      companions: recipe.parts.companions || 'none',
      energyTether: recipe.energyTether,
      bodyOverlayFx: recipe.bodyOverlayFx,
      asciiStyle: recipe.asciiStyle,
      glowHex: mats.glowHex
    },
    grid_dimensions: [COLS, ROWS],
    visual_centerline: {
      spine_col: gAnchorCell[0],
      core_row: chestCell[1],
      feet_row: gAnchorCell[1],
      cols: COLS,
      rows: ROWS,
      visible_top_row: topRow,
      visible_bottom_row: botRow,
      visible_height_rows: visHeightRows,
      norm_x: Number((gAnchorCell[0] / COLS).toFixed(6)),
      norm_core_y: Number((chestCell[1] / ROWS).toFixed(6)),
      norm_feet_y: Number((gAnchorCell[1] / ROWS).toFixed(6))
    },
    neutral_sockets: neutralSocketsS,
    direction_sockets: directionSockets,
    part_objects_count: partManifest.length,
    part_objects: partManifest,
    directions,
    pose_directions: poseDirections
  };
}

export { createCameraForRig, rasterizeRigToAscii128, sampleRigSockets, assertRigFinite, resetRigPose, COLS, ROWS, DIRS_8_SPEC };
