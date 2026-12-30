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
  createOrbEntitySkeleton,
  captureRestPose,
  resetRigPose,
  applyAnatomicalPose,
  applyOrbPose,
  assertRigFinite,
  listPartObjectsManifest,
  rasterizeRigToAscii128,
  sampleRigSockets,
  PART_ROLES,
  DEFAULT_PROCEDURAL_GAIT_CONFIG,
  normalizeProceduralGaitConfig,
  applyProceduralGaitToThreeRig,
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
} from './kizuna_modular_fx_2d.mjs';
import {
  CANONICAL_BOSS_META,
  CANONICAL_SLOT_PARTS,
  isCanonicalPartId,
  attachCanonicalPartToRig
} from './kizuna_canonical_boss_adapter.mjs';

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
  CANONICAL_BOSS_META,
  resolveEnergyPalette,
  applyAsciiStyleToPacked,
  drawModularAmbientFloorGlow2D,
  drawModularCharacterFx2D
};

export const DEFAULT_JOINT_POSE = {
  spinePitch: 0.0,
  spineYaw: 0.0,
  chestPitch: 0.0,
  neckPitch: 0.0,
  headPitch: 0.0,
  headYaw: 0.0,
  headRoll: 0.0,
  jawOpen: 0.0,
  shoulderSpread: 0.0,
  armRFwd: 0.0,
  elbowRBend: 0.0,
  armLFwd: 0.0,
  elbowLBend: 0.0,
  hipSpread: 0.0,
  thighRFwd: 0.0,
  kneeRBend: 0.0,
  thighLFwd: 0.0,
  kneeLBend: 0.0,
  tailLift: 0.0,
  floatHeight: 0.0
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
  chestDepth: 1.0,
  armBulk: 1.0,
  legBulk: 1.0,
  headScale: 1.0,
  limbLen: 1.0,
  hunch: 0.0
};

export const BODY_TYPE_PRESETS = [
  {
    id: 'balanced_hero',
    label: 'Balanced Hero',
    tag: 'Standard heroic proportions',
    proportions: { ...DEFAULT_PROPORTIONS }
  },
  {
    id: 'agile_duelist',
    label: 'Agile Duelist',
    tag: 'Lean waist, long limbs, poised stride',
    proportions: { height: 1.04, shoulders: 0.94, waist: 0.84, chestDepth: 0.90, armBulk: 0.86, legBulk: 0.92, headScale: 0.96, limbLen: 1.08, hunch: 0.04 }
  },
  {
    id: 'hulking_brute',
    label: 'Hulking Brute',
    tag: 'Broad shoulders, heavy chest, thick limbs',
    proportions: { height: 1.08, shoulders: 1.28, waist: 1.12, chestDepth: 1.28, armBulk: 1.34, legBulk: 1.22, headScale: 0.90, limbLen: 0.98, hunch: 0.24 }
  },
  {
    id: 'regal_sovereign',
    label: 'Regal Sovereign',
    tag: 'Tall silhouette, narrow waist, arched posture',
    proportions: { height: 1.06, shoulders: 0.96, waist: 0.82, chestDepth: 0.94, armBulk: 0.90, legBulk: 0.96, headScale: 0.98, limbLen: 1.06, hunch: -0.10 }
  },
  {
    id: 'savage_beast',
    label: 'Savage Beast',
    tag: 'Predatory forward hunch & massive forelimbs',
    proportions: { height: 0.96, shoulders: 1.24, waist: 0.94, chestDepth: 1.24, armBulk: 1.30, legBulk: 1.20, headScale: 1.04, limbLen: 1.02, hunch: 0.34 }
  },
  {
    id: 'colossus_titan',
    label: 'Colossus Titan',
    tag: 'Towering scale with massive armored frame',
    proportions: { height: 1.16, shoulders: 1.30, waist: 1.22, chestDepth: 1.32, armBulk: 1.36, legBulk: 1.32, headScale: 0.84, limbLen: 1.06, hunch: 0.14 }
  }
];

export const SURFACE_DETAIL_PATTERNS = [
  { id: 'inherit',       label: 'Theme Default',      tag: 'Use the part & palette default pattern' },
  { id: 'smooth',        label: 'Clean Smooth',       tag: 'Flat beveled planes with crisp rim lighting' },
  { id: 'feathers',      label: 'Feathers / Plumes',  tag: 'Layered feathered vanes & bright quill spines' },
  { id: 'dragon_scales', label: 'Dragon Scales',      tag: 'Staggered imbricated scales with trim ridges' },
  { id: 'plate_ribs',    label: 'Armor Plate Lames',  tag: 'Chamfered plate joints, bevels & edge rivets' },
  { id: 'chitin_ribs',   label: 'Chitin Carapace',    tag: 'Segmented exoskeleton rings & dorsal crest' },
  { id: 'pleats',        label: 'Fluted Pleats',      tag: 'Vertical tailored cloth folds & trim hem' },
  { id: 'filigree',      label: 'Royal Filigree',     tag: 'Scrolled metallic ornament & trim seams' },
  { id: 'blade_runes',   label: 'Etched Runes',       tag: 'Carved geometric runes & glowing spine' },
  { id: 'hair_waves',    label: 'Flowing Strands',    tag: 'Directional layered hair & mane waves' },
  { id: 'fur_tufts',     label: 'Beast Fur Pelts',    tag: 'Shaggy directional pelt locks & frosted tips' }
];

export const DEFAULT_WEAPON_FORGE = {
  bladeShape: 'broad_greatsword',
  bladeLen: 1.0,
  bladeWidth: 1.0,
  bladeThickness: 1.0,
  edgeDetail: 'fullered',
  guardStyle: 'winged_dragon',
  guardWidth: 1.0,
  gripLen: 1.0,
  pommelStyle: 'crystal_hex',
  detailPattern: 'blade_runes',
  bladeHex: '',
  guardHex: '',
  edgeHex: ''
};

export const SWORD_SMITH_OPTIONS = {
  bladeShapes: [
    { id: 'broad_greatsword', label: 'Broad Greatsword' },
    { id: 'curved_katana',    label: 'Curved Katana' },
    { id: 'wavy_flamberge',   label: 'Flame Flamberge' },
    { id: 'twin_fang',        label: 'Twin-Fang Split' },
    { id: 'serrated_cleaver', label: 'Brutal Cleaver' },
    { id: 'needle_rapier',    label: 'Needle Rapier' },
    { id: 'crescent_scimitar',label: 'War Scimitar' },
    { id: 'runic_claymore',   label: 'Runic Claymore' }
  ],
  edgeDetails: [
    { id: 'clean',      label: 'Clean Bevel' },
    { id: 'fullered',   label: 'Deep Fuller' },
    { id: 'serrated',   label: 'Serrated Teeth' },
    { id: 'runic_core', label: 'Glowing Rune Core' }
  ],
  guardStyles: [
    { id: 'winged_dragon', label: 'Winged Dragon' },
    { id: 'cruciform',     label: 'Knightly Cross' },
    { id: 'ring_tsuba',    label: 'Samurai Tsuba' },
    { id: 'horned_barbed', label: 'Barbed Horns' },
    { id: 'basket_cage',   label: 'Basket Cage' },
    { id: 'split_fang',    label: 'Split Fang' }
  ],
  pommelStyles: [
    { id: 'crystal_hex',   label: 'Hex Crystal' },
    { id: 'weighted_disk', label: 'Weighted Disk' },
    { id: 'spiked_crown',  label: 'Spiked Crown' },
    { id: 'claw_fang',     label: 'Claw Fang' }
  ],
  detailPatterns: [
    { id: 'blade_runes',   label: 'Blade Runes' },
    { id: 'dragon_scales', label: 'Dragon Scales' },
    { id: 'filigree',      label: 'Gold Filigree' },
    { id: 'plate_ribs',    label: 'Steel Lames' },
    { id: 'feathers',      label: 'Etched Feathers' },
    { id: 'smooth',        label: 'Mirror Steel' }
  ]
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
    camSpec: { target: [0.0, 1.18, 0.0], halfHeight: 1.44, elevationDeg: 38 },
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
    camSpec: { target: [0.0, 1.20, 0.0], halfHeight: 1.44, elevationDeg: 38 },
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
    camSpec: { target: [0.0, 1.22, 0.0], halfHeight: 1.50, elevationDeg: 38 },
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
    camSpec: { target: [0.0, 1.10, 0.0], halfHeight: 1.40, elevationDeg: 38 },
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
    camSpec: { target: [0.0, 0.84, 0.08], halfHeight: 1.24, elevationDeg: 38 },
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
    camSpec: { target: [0.0, 1.02, 0.0], halfHeight: 1.36, elevationDeg: 38 },
    headScale: 0.88,
    torsoScale: [0.94, 0.92, 0.96],
    limbScale: 0.92
  },
  floating_orb: {
    id: 'floating_orb',
    label: 'Celestial Orb Entity (Pip/Pop Gyro Rig)',
    entityHint: 'CELESTIAL ORB BOSS',
    rigKind: 'orb_entity',
    isOrbEntity: true,
    defaultStance: 'celestial_float',
    orbCfg: { hoverY: 1.16, coreRadius: 0.40, innerRingR: 0.62, outerRingR: 0.78, satOrbitR: 0.94, satCount: 4 },
    rigCfg: {
      pelvisY: 1.04, spineH: 0.12, chestH: 0.14, neckY: 0.02,
      shoulderX: 0.36, shoulderY: 0.14, upperArmL: 0.28, forearmL: 0.24,
      hipX: 0.12, thighL: 0.40, calfL: 0.40
    },
    camSpec: { target: [0.0, 1.18, 0.0], halfHeight: 1.24, elevationDeg: 38 },
    headScale: 0.92,
    torsoScale: [1.0, 1.0, 1.0],
    limbScale: 0.92
  },
  flying_insect: {
    id: 'flying_insect',
    label: 'Flying Insect (4 Wings / 6 Legs)',
    entityHint: 'AERIAL INSECT BOSS',
    defaultStance: 'insect_hover',
    rigCfg: {
      pelvisY: 1.12, spineH: 0.20, chestH: 0.26, neckY: 0.20,
      shoulderX: 0.22, shoulderY: 0.14, upperArmL: 0.34, forearmL: 0.34,
      hipX: 0.16, thighL: 0.36, calfL: 0.36
    },
    camSpec: { target: [0.0, 1.08, 0.0], halfHeight: 1.50, elevationDeg: 38 },
    headScale: 0.92,
    torsoScale: [1.02, 1.0, 1.14],
    limbScale: 0.96
  },
  arachnid_spider: {
    id: 'arachnid_spider',
    label: 'Spider Arachnid (8-Leg)',
    entityHint: 'ARACHNID BOSS',
    defaultStance: 'spider_stalk',
    rigCfg: {
      pelvisY: 0.68, spineH: 0.18, chestH: 0.24, neckY: 0.14,
      shoulderX: 0.26, shoulderY: 0.08, upperArmL: 0.34, forearmL: 0.32,
      hipX: 0.24, thighL: 0.56, calfL: 0.66
    },
    camSpec: { target: [0.0, 0.72, 0.0], halfHeight: 1.44, elevationDeg: 38 },
    headScale: 0.96,
    torsoScale: [1.14, 0.94, 1.26],
    limbScale: 1.02
  },
  ground_insect: {
    id: 'ground_insect',
    label: 'Ground Insect (6-Leg Beetle)',
    entityHint: 'BEETLE TANK BOSS',
    defaultStance: 'beetle_brace',
    rigCfg: {
      pelvisY: 0.60, spineH: 0.20, chestH: 0.28, neckY: 0.16,
      shoulderX: 0.30, shoulderY: 0.10, upperArmL: 0.36, forearmL: 0.34,
      hipX: 0.24, thighL: 0.42, calfL: 0.46
    },
    camSpec: { target: [0.0, 0.70, 0.02], halfHeight: 1.38, elevationDeg: 38 },
    headScale: 1.02,
    torsoScale: [1.22, 1.0, 1.34],
    limbScale: 1.10
  }
};

export const STANCE_PRESETS = [
  { id: 'regal_sovereign',      label: 'Regal Poise',       source: 'LINA' },
  { id: 'regal_frost_floating', label: 'Floating Empress',  source: 'FROST' },
  { id: 'acrobat_duelist',      label: 'Acrobat Duelist',   source: 'ISOKA' },
  { id: 'samurai_ready',        label: 'Samurai Ready',     source: 'RONIN' },
  { id: 'adventurer_grounded',  label: 'Adventurer Ready',  source: 'HAPPI' },
  { id: 'heavy_corsair',        label: 'Heavy Emperor',     source: 'BRINE' },
  { id: 'hover_monarch',        label: 'Hover Monarch',     source: 'VESPA' },
  { id: 'quadruped_prowl',      label: 'Quadruped Prowl',   source: 'MOON' },
  { id: 'quadruped_snarl',      label: 'Quadruped Snarl',   source: 'MOON' },
  { id: 'quadruped_howl',       label: 'Quadruped Howl',    source: 'MOON' },
  { id: 'quadruped_pounce',     label: 'Quadruped Pounce',  source: 'MOON' },
  { id: 'celestial_float',      label: 'Celestial Float',   source: 'ORB' },
  { id: 'orb_gyro_surge',       label: 'Orb Gyro Surge',    source: 'ORB' },
  { id: 'orb_chain_sling',      label: 'Orb Chain Sling',   source: 'ORB' },
  { id: 'orb_nova_pulse',       label: 'Orb Nova Pulse',    source: 'ORB' },
  { id: 'insect_hover',         label: 'Insect Hover',      source: 'FLY' },
  { id: 'insect_dive',          label: 'Insect Razor Dive', source: 'FLY' },
  { id: 'insect_swarm_cast',    label: 'Insect Swarm Cast', source: 'FLY' },
  { id: 'spider_stalk',         label: 'Spider Stalk',      source: 'SPDR' },
  { id: 'spider_rear_strike',   label: 'Spider Rear Strike',source: 'SPDR' },
  { id: 'spider_web_drop',      label: 'Spider Web Drop',   source: 'SPDR' },
  { id: 'beetle_brace',         label: 'Beetle Tank Brace', source: 'BUG' },
  { id: 'beetle_charge',        label: 'Beetle Horn Charge',source: 'BUG' },
  { id: 'beetle_burrow_rise',   label: 'Beetle Elytra Rise',source: 'BUG' }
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
    primary: '#c8a484',
    secondary: '#5c4638',
    accent: '#7a5a43',
    skin: '#c8a484',
    glow: '#f97316',
    metal: '#78716c',
    hair: '#1e1612',
    detailPattern: 'plate_ribs'
  },
  dreadnought_steel: {
    id: 'dreadnought_steel',
    label: 'Tainted Relic (Dreadnought)',
    primary: '#253247',
    secondary: '#0f766e',
    accent: '#d98a1c',
    skin: '#cbd5e1',
    glow: '#e11d48',
    metal: '#38bdf8',
    hair: '#9333ea',
    detailPattern: 'filigree'
  },
  chrono_indigo: {
    id: 'chrono_indigo',
    label: 'Chrono Obsidian (Time Oracle)',
    primary: '#1f2533',
    secondary: '#07090f',
    accent: '#e2a93b',
    skin: '#05060b',
    glow: '#fde047',
    metal: '#3e8c94',
    hair: '#9fe6eb',
    detailPattern: 'pleats'
  },
  briar_bark: {
    id: 'briar_bark',
    label: 'Briar Deadwood (Thorn Djinn)',
    primary: '#20261f',
    secondary: '#334631',
    accent: '#4b5944',
    skin: '#4b5944',
    glow: '#fef08a',
    metal: '#56654e',
    hair: '#334631',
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
    label: 'Red Dragon Grizzly (Honey Bear)',
    primary: '#5c3314',
    secondary: '#3b2210',
    accent: '#eab308',
    skin: '#a87646',
    glow: '#facc15',
    metal: '#334155',
    hair: '#5c3314',
    detailPattern: 'hair_waves'
  },
  plum_gothic: {
    id: 'plum_gothic',
    label: 'Sugar Plum Witch (Gothic)',
    primary: '#331d38',
    secondary: '#7d627c',
    accent: '#f472b6',
    skin: '#e9dbe5',
    glow: '#fde0ff',
    metal: '#d8dee9',
    hair: '#65516d',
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
  },
  hollow_warden: {
    id: 'hollow_warden',
    label: 'Hollow Warden (Spectral)',
    primary: '#334155',
    secondary: '#0f172a',
    accent: '#38bdf8',
    skin: '#e2e8f0',
    glow: '#22d3ee',
    metal: '#94a3b8',
    hair: '#1e293b',
    detailPattern: 'plate_ribs'
  },
  pork_king: {
    id: 'pork_king',
    label: 'Pork King (Imperial)',
    primary: '#b91c1c',
    secondary: '#451a03',
    accent: '#facc15',
    skin: '#f3b7a0',
    glow: '#fbbf24',
    metal: '#e2e8f0',
    hair: '#78350f',
    detailPattern: 'filigree'
  },
  crimson_hornet: {
    id: 'crimson_hornet',
    label: 'Crimson Hornet (Aerial)',
    primary: '#b91c1c',
    secondary: '#181111',
    accent: '#f59e0b',
    skin: '#fbbf24',
    glow: '#fb923c',
    metal: '#fde68a',
    hair: '#f59e0b',
    detailPattern: 'chitin_ribs'
  },
  widow_obsidian: {
    id: 'widow_obsidian',
    label: 'Widow Obsidian (Spider)',
    primary: '#272038',
    secondary: '#0d0a14',
    accent: '#e11d48',
    skin: '#4c1d95',
    glow: '#fb7185',
    metal: '#c084fc',
    hair: '#9f1239',
    detailPattern: 'chitin_ribs'
  },
  gilded_scarab: {
    id: 'gilded_scarab',
    label: 'Gilded Scarab (Beetle)',
    primary: '#0f766e',
    secondary: '#1c1917',
    accent: '#eab308',
    skin: '#115e59',
    glow: '#fde047',
    metal: '#facc15',
    hair: '#ca8a04',
    detailPattern: 'chitin_ribs'
  },
  storm_sovereign: {
    id: 'storm_sovereign',
    label: 'Storm Sovereign (Tempest)',
    primary: '#1e3a8a',
    secondary: '#0f172a',
    accent: '#facc15',
    skin: '#dbeafe',
    glow: '#38bdf8',
    metal: '#e2e8f0',
    hair: '#e0f2fe',
    detailPattern: 'blade_runes'
  },
  crystal_warden: {
    id: 'crystal_warden',
    label: 'Crystalwarden (Prism Golem)',
    primary: '#1d4ed8',
    secondary: '#0f172a',
    accent: '#22d3ee',
    skin: '#94a3b8',
    glow: '#67e8f9',
    metal: '#e0f2fe',
    hair: '#bae6fd',
    detailPattern: 'plate_ribs'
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
    { id: 'gargantua_sunken_crag',label: 'Sunken Crag Visage',   source: 'GARG',   tag: 'Hunched boulder brow, sunken crevice & ember eyes' },
    { id: 'quad_drake_skull',     label: 'Drake Wyvern Skull',   source: 'QUAD',   tag: 'Quadruped horned drake skull & fangs' },
    { id: 'quad_hound_skull',     label: 'Shadow Hound Skull',   source: 'QUAD',   tag: 'Quadruped armored hound head & astral visor' },
    { id: 'hornet_compound_head', label: 'Hornet Compound Head', source: 'FLY',    tag: 'Faceted compound eyes, antennae & serrated mandibles' },
    { id: 'spider_multi_eye_head',label: '8-Eye Widow Head',     source: 'SPDR',   tag: 'Cluster of 8 glowing crimson spider eyes & venom fangs' },
    { id: 'scarab_stag_head',     label: 'Scarab Stag Horn Head',source: 'BUG',    tag: 'Armored beetle helm, forked rhino horn & crusher jaws' },
    ...CANONICAL_SLOT_PARTS.head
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
    { id: 'plum_gothic_locks',      label: 'Gothic Plum Locks',    source: 'SUGAR',  tag: 'Dark plum back hair cascade under witch hat' },
    { id: 'vespa_golden_curls',     label: 'Golden Spiral Curls',  source: 'VESPA',  tag: 'Thick cascading golden-honey spiral curls' },
    ...CANONICAL_SLOT_PARTS.hair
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
    { id: 'indie_fedora',         label: 'Expedition Fedora',    source: 'INDIE',  tag: 'Angled weathered leather adventure fedora' },
    ...CANONICAL_SLOT_PARTS.headgear
  ],
  collar: [
    { id: 'none',                 label: 'None (Bare Neck)',     source: 'CORE',   tag: 'Clean uncovered neckline & collarbones' },
    { id: 'bare_choker',          label: 'Ruby Gold Choker',     source: 'LINA',   tag: 'Slender bare neck + gold pendant' },
    { id: 'isoka_high_jester',    label: 'Upturned Jester Collar',source: 'ISOKA', tag: 'Sharp gold-rimmed high tailored collar' },
    { id: 'conductor_jojo_collar',label: 'Towering Opera Collar',source: 'COND',  tag: 'Flared JoJo high collar with gold top-rim' },
    { id: 'ronin_kimono_v_lapel', label: 'Kimono V-Lapels',      source: 'RONIN',  tag: 'Bold crossed diagonal obi lapels' },
    { id: 'wolf_fur_ruff',        label: 'Savage Fur Mane',      source: 'MOON',   tag: 'Layered predator neck ruff' },
    { id: 'armored_gorget',       label: 'Plated Steel Gorget',  source: 'CORE',   tag: 'High beveled knight neck guard' },
    { id: 'wobble_ermine_collar', label: 'Royal Ermine Collar',  source: 'WOBBLE', tag: 'Plush white ermine neck ruff & greatcoat trim' },
    { id: 'sora_hood_collar',     label: 'Upturned Hoodie Collar',source: 'SORA',  tag: 'High open zip-hoodie neck wrap' },
    ...CANONICAL_SLOT_PARTS.collar
  ],
  torso: [
    { id: 'lina_sweetheart_bodice', label: 'Sweetheart Corset',   source: 'LINA',   tag: '16-seg hourglass corset, gold stays & décolletage' },
    { id: 'isoka_split_vest',       label: 'Split Suit Vest',     source: 'ISOKA',  tag: 'V-taper dual-tone vest + heart & spade emblems' },
    { id: 'ronin_samurai_kimono',   label: 'Samurai Kimono',      source: 'RONIN',  tag: 'Broad structured martial kimono chest' },
    { id: 'brine_muscular_chest',   label: 'Emperor Bare Chest',  source: 'BRINE',  tag: 'V-taper muscular torso & sculpted pecs' },
    { id: 'conductor_tuxedo',       label: 'Grand Opera Tuxedo',  source: 'COND',   tag: 'Pleated shirtfront, cravat, brooch & gold buttons' },
    { id: 'frost_empress_robe',     label: 'Empress Gown Bodice', source: 'FROST',  tag: 'Sleek fitted royal battle tunic + cryo chest core' },
    { id: 'vespa_banded_thorax',    label: 'Queen Vespa Cuirass',  source: 'VESPA',  tag: 'Sculpted female bust cuirass, V-chevron waist & petiole' },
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
    { id: 'sora_open_hoodie',       label: 'Open Zip Hoodie',     source: 'SORA',   tag: 'Open black hoodie over crisp white inner tee' },
    { id: 'quad_armored_torso',     label: 'Armored Quad Torso',  source: 'QUAD',   tag: 'Plated quad beast thorax & dorsal spine plates' },
    { id: 'quad_muscular_torso',    label: 'Muscular Quad Torso', source: 'QUAD',   tag: 'Lean wolf/panther deep ribcage & tucked loin' },
    { id: 'hornet_banded_thorax',   label: 'Hornet Chitin Thorax',source: 'FLY',    tag: 'Segmented aerial insect thorax, dorsal hump & petiole' },
    { id: 'spider_cephalothorax_sac',label:'Spider Cephalothorax',source: 'SPDR',   tag: 'Low armored arachnid prosoma shield & dorsal spines' },
    { id: 'scarab_elytra_carapace', label: 'Scarab Armored Thorax',source: 'BUG',   tag: 'Heavy beveled beetle pronotum shield & golden ridge' },
    ...CANONICAL_SLOT_PARTS.torso
  ],
  shoulders: [
    { id: 'none',                    label: 'None (Bare Shoulders)',source: 'CORE', tag: 'Bare anatomical shoulders & collarbones' },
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
    { id: 'pip_orb_shoulder_wisps',  label: 'Orb Orbit Coverts',   source: 'PIP',    tag: 'Floating stardust nodes & orbital shoulder rings' },
    ...CANONICAL_SLOT_PARTS.shoulders
  ],
  waist: [
    { id: 'none',                      label: 'None (Clean Waist)',    source: 'CORE',   tag: 'Unobstructed natural waistline' },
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
    { id: 'bear_honey_belt',           label: 'Honey Buckle Belt',     source: 'BEAR',   tag: 'Thick studded leather belt + golden honey clasp' },
    ...CANONICAL_SLOT_PARTS.waist
  ],
  legs: [
    { id: 'none',                      label: 'None (Floating Core)',  source: 'CORE',   tag: 'Zero legs — ethereal/orb floating silhouette' },
    { id: 'lina_rippling_flame_skirt', label: 'Rippling Flame Skirt & Wheels', source: 'LINA', tag: 'Peplum, flame-embroidered skirt, bare gold-anklet feet & Nezha flame wheels' },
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
    { id: 'sora_red_shorts_shoes',     label: 'Red Shorts & Big Shoes',source: 'SORA',   tag: 'Baggy red shorts + bare shins + chunky yellow shoes' },
    { id: 'bear_dragon_greaves',       label: 'Dragon Scale Greaves',  source: 'BEAR',   tag: 'Faceted grizzly thighs, horned knee plates & armored sabatons' },
    { id: 'quad_digitigrade_legs',     label: 'Digitigrade Quad Hind', source: 'QUAD',   tag: 'Plated/muscular digitigrade beast hind legs' },
    { id: 'insect_six_tucked_legs',    label: '6 Tucked Insect Legs',  source: 'FLY',    tag: '3 pairs of articulated aerial hornet legs & spurs' },
    { id: 'spider_eight_arched_legs',  label: '8 Arched Spider Legs',  source: 'SPDR',   tag: '8 multi-jointed tall arched arachnid legs & needles' },
    { id: 'beetle_six_hexapod_legs',   label: '6 Splayed Beetle Legs', source: 'BUG',    tag: '6 heavy plated serrated hexapod ground tank legs' },
    ...CANONICAL_SLOT_PARTS.legs
  ],
  arms: [
    { id: 'none',                      label: 'None (Limbless)',       source: 'CORE',   tag: 'Zero arms for orbs/serpents' },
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
    { id: 'bear_grizzly_paws',         label: 'Grizzly Bear Forepaws', source: 'BEAR',   tag: 'Thick furred grizzly arms & leather cuff gauntlets' },
    { id: 'quad_armored_forepaws',     label: 'Armored Quad Forepaws', source: 'QUAD',   tag: 'Heavy clawed quadruped forelegs & vambraces' },
    { id: 'insect_raptorial_claws',    label: 'Raptorial Scythe Claws',source: 'FLY',    tag: 'Serrated mantis/hornet raptorial striking forelimbs' },
    { id: 'spider_venom_pedipalps',    label: 'Venom Spider Pedipalps',source: 'SPDR',   tag: 'Armored arachnid pedipalp feelers & venom pincers' },
    { id: 'scarab_crusher_forelegs',   label: 'Scarab Crusher Claws',  source: 'BUG',    tag: 'Heavy plated beetle forelegs & serrated crushers' },
    ...CANONICAL_SLOT_PARTS.arms
  ],
  backProp: [
    { id: 'none',                        label: 'None (Clean Back)',     source: 'CORE',   tag: 'Unobstructed capeless duelist profile' },
    { id: 'lina_demon_flame_wings',      label: 'Demon Flame Wings',     source: 'LINA',   tag: '18-plume/side articulated fire wings + horns' },
    { id: 'frost_ice_angel_wings',       label: 'Glacial Angel Wings',   source: 'FROST',  tag: 'Multi-pinion crystalline frost wings' },
    { id: 'conductor_jojo_cape',         label: 'Billowing Opera Cape',  source: 'COND',   tag: 'Wide lined royal cape + gold border ribbons' },
    { id: 'brine_admiral_cape_coat',     label: 'Admiral Cape-Coat',     source: 'BRINE',  tag: 'Sweeping captain greatcoat + crimson lining' },
    { id: 'vespa_quad_wings',            label: 'Predatory Hornet Wings', source: 'VESPA', tag: '4 sharp swept-back hornet blades w/ chitin veins & stigma' },
    { id: 'moon_plumed_wolf_tail',       label: 'Plumed Wolf Tail',      source: 'MOON',   tag: 'Wind-swept multi-tuft lupine tail & spine crest' },
    { id: 'floating_orchestra_halo',     label: 'Harmonic Rune Halo',    source: 'COND',   tag: 'Levitating gold ring + 4 orbital runes' },
    { id: 'twin_katana_scabbards',       label: 'Crossed Back Sheaths',  source: 'RONIN',  tag: 'Twin lacquered scabbards + gold guards' },
    { id: 'sugarplum_swallowtail_wings', label: 'Swallowtail Wings',     source: 'SUGAR',  tag: 'Large veined iridescent swallowtail fairy wings' },
    { id: 'honey_pot_backpack',          label: 'Overflowing Honey Pot', source: 'BEAR',   tag: 'Giant wooden honey jar w/ dripping honey on back' },
    { id: 'librarian_swirl_pages',       label: 'Swirling Tome Pages',   source: 'LIB',    tag: 'Halo arc of 9 floating parchment pages + cloak' },
    { id: 'starweaver_cosmic_cloak',     label: 'Cosmic Star Cloak',     source: 'STAR',   tag: 'Deep astronomical shoulder cape & trailing mantle' },
    { id: 'quad_spiked_tail',            label: 'Spiked Quad Tail',      source: 'QUAD',   tag: 'Armored segmented beast tail & blade fin' },
    { id: 'quad_feathered_tail',         label: 'Plumed Quad Tail',      source: 'QUAD',   tag: 'Sweeping feathered beast tail plume' },
    { id: 'hornet_monarch_stinger_wings',label: '4 Veined Wings & Stinger',source: 'FLY',  tag: '4 articulated veined hornet wings + banded stinger tail' },
    { id: 'spider_brood_spinneret_sac',  label: 'Widow Brood Abdomen',   source: 'SPDR',   tag: 'Bulbous hourglass spider abdomen + twin silk spinnerets' },
    { id: 'scarab_gilded_shell_crest',   label: 'Hinged Gilded Elytra',  source: 'BUG',    tag: 'Split armored scarab wing-cases + glowing underwings' },
    ...CANONICAL_SLOT_PARTS.backProp
  ],
  weaponR: [
    { id: 'none',                   label: 'Unarmed (Open Fist)',    source: 'CORE',   tag: 'Brawler / beast / spellcaster right hand' },
    { id: 'custom_forged_sword',    label: 'Custom Sword Smith',     source: 'FORGE',  tag: 'Parametric custom blade shape, length, width, hilt, pommel & runes' },
    { id: 'lina_royal_solar_blade', label: 'Royal Solar Blade',      source: 'LINA',   tag: '7-mesh notched greatsword + phoenix guard & core' },
    { id: 'ronin_curved_katana',    label: 'Curved Samurai Katana',  source: 'RONIN',  tag: 'Authentic sori curve, tsuba & glowing steel edge' },
    { id: 'claymore_sunburst',      label: 'Sunburst Claymore',      source: 'SWORD',  tag: 'Heavy fullered knightly greatsword & wide cruciform guard' },
    { id: 'obsidian_flamberge',     label: 'Flame-Waved Flamberge',  source: 'SWORD',  tag: 'Undulating flame-edge zweihander & horned crossguard' },
    { id: 'crimson_scimitar',       label: 'Swept War Scimitar',     source: 'SWORD',  tag: 'Deeply curved crescent blade with hooked clip point' },
    { id: 'twin_fang_greatsword',   label: 'Twin-Fang Split Blade',  source: 'SWORD',  tag: 'Forked dual-blade greatsword with glowing rune core' },
    { id: 'duelist_basket_rapier',  label: 'Basket-Hilt Rapier',     source: 'SWORD',  tag: 'Long pierced needle blade & swept cage knuckle guard' },
    { id: 'serrated_saw_cleaver',   label: 'Beasthunter Cleaver',    source: 'SWORD',  tag: 'Heavy notched saw-tooth war cleaver & spiked crossguard' },
    { id: 'jade_dragon_odachi',     label: 'Long Dragon Odachi',     source: 'SWORD',  tag: 'Oversized sweeping two-handed blade with dragon-scale fuller' },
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
    { id: 'bear_honeypot_hammer',   label: 'Honeypot Hammer',        source: 'BEAR',   tag: 'Iron-banded wooden honeypot great-hammer oozing golden honey' },
    ...CANONICAL_SLOT_PARTS.weaponR
  ],
  weaponL: [
    { id: 'none',                       label: 'Empty Off-Hand',       source: 'CORE',   tag: 'Free spellcasting hand socket' },
    { id: 'custom_forged_blade_L',      label: 'Custom Off-Hand Blade',source: 'FORGE',  tag: 'Parametric off-hand sword, dagger or main-gauche' },
    { id: 'parrying_main_gauche',       label: 'Main-Gauche Dagger',   source: 'SWORD',  tag: 'Swept knuckle-guard parrying sword' },
    { id: 'twin_scimitar_offhand',      label: 'Off-Hand War Scimitar',source: 'SWORD',  tag: 'Curved twin scimitar for dual-wielding' },
    { id: 'thorned_tower_shield',       label: 'Spiked Heater Shield', source: 'SWORD',  tag: 'Faceted heraldic kite shield with central spike ridge' },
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
    { id: 'chrono_watch_orb',           label: 'Chrono Focus Orb',     source: 'TIME',   tag: 'Luminous cyan-gold temporal orb focus' },
    ...CANONICAL_SLOT_PARTS.weaponL
  ],
  aura: [
    { id: 'none',            label: 'None',               source: 'CORE',  tag: 'Clean silhouette without ambient particles' },
    { id: 'floating_embers', label: 'Orbiting Embers',    source: 'LINA',  tag: 'Rising fiery sparks around shoulders & waist' },
    { id: 'orbiting_cards',  label: 'Orbiting Ace Cards', source: 'ISOKA', tag: '3 levitating beveled cards circling torso' },
    { id: 'harmonic_runes',  label: 'Harmonic Sigils',    source: 'COND',  tag: 'Floating treble octahedrons & chime shards' },
    { id: 'frost_crystals',  label: 'Glacial Shards',     source: 'FROST', tag: 'Orbiting hexagonal ice diamonds' },
    { id: 'hive_sparks',     label: 'Royal Hive Motes',   source: 'VESPA', tag: 'Gilded pollen sparks trailing wings' },
    ...CANONICAL_SLOT_PARTS.aura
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

function makeCanonicalBossRecipe({
  id, name, rosterSourceId, archetype, stanceId, paletteId,
  paletteOverrides = {}, scale = 1.0, proportions = {},
  energyTether = DEFAULT_ENERGY_TETHER, bodyOverlayFx = DEFAULT_BODY_OVERLAY,
  companions = 'none', aura = null, overrides = {}
}) {
  const hasSlot = (slot, partId) => MODULAR_PART_CATALOG[slot]?.some((x) => x.id === partId);
  const pickCanon = (slot) => {
    const cid = `canon_${rosterSourceId}_${slot}`;
    return hasSlot(slot, cid) ? cid : 'none';
  };
  return {
    id,
    name,
    entityClass: 'BOSS',
    rosterSourceId,
    archetype,
    stanceId,
    paletteId,
    paletteOverrides,
    scale,
    proportions: { ...DEFAULT_PROPORTIONS, ...proportions },
    jointPose: { ...DEFAULT_JOINT_POSE },
    partTweaks: {},
    energyTether,
    bodyOverlayFx,
    asciiStyle: { ...DEFAULT_ASCII_STYLE },
    parts: {
      head: pickCanon('head'),
      hair: pickCanon('hair'),
      headgear: pickCanon('headgear'),
      collar: pickCanon('collar'),
      torso: pickCanon('torso'),
      shoulders: pickCanon('shoulders'),
      waist: pickCanon('waist'),
      legs: pickCanon('legs'),
      arms: pickCanon('arms'),
      backProp: pickCanon('backProp'),
      weaponR: pickCanon('weaponR'),
      weaponL: pickCanon('weaponL'),
      aura: aura !== null ? aura : pickCanon('aura'),
      companions,
      ...overrides
    }
  };
}

export const DEFAULT_FORGE_RECIPES = [
  makeCanonicalBossRecipe({
    id: 'forge_lina_pyre_sovereign',
    name: 'Lina — Pyre Sovereign',
    rosterSourceId: 'lina',
    archetype: 'humanoid_regal',
    stanceId: 'regal_sovereign',
    paletteId: 'crimson_pyre',
    energyTether: { route: 'chest_to_weapon_r', energyType: 'solar_flame', style: 'arcing_stream', intensity: 0.72 },
    bodyOverlayFx: { type: 'flame_ribbons', energyType: 'solar_flame', layerPass: 'wrap', intensity: 0.62 },
    companions: 'lina_twin_dragons',
    aura: 'floating_embers'
  }),
  makeCanonicalBossRecipe({
    id: 'forge_frost_ice_sovereign',
    name: 'Frost — Ice Sovereign',
    rosterSourceId: 'frost',
    archetype: 'humanoid_regal',
    stanceId: 'regal_frost_floating',
    paletteId: 'glacial_empress',
    paletteOverrides: { hair: '#e2d7bc' },
    energyTether: { route: 'chest_to_hand_l', energyType: 'cryo_frost', style: 'spiral_conduit', intensity: 0.75 },
    bodyOverlayFx: { type: 'rime_frost', energyType: 'cryo_frost', layerPass: 'wrap', intensity: 0.65 },
    companions: 'frost_cryo_shards',
    overrides: { collar: 'none', shoulders: 'none', weaponR: 'none' }
  }),
  makeCanonicalBossRecipe({
    id: 'forge_moonhowl_astral_carver',
    name: 'Moonhowl — Astral Carver',
    rosterSourceId: 'moonhowl',
    archetype: 'quadruped_beast',
    stanceId: 'quadruped_prowl',
    paletteId: 'bloodmoon_astral',
    scale: 1.0,
    energyTether: { route: 'wings_to_weapon', energyType: 'astral_lunar', style: 'arcing_stream', intensity: 0.68 },
    bodyOverlayFx: { type: 'astral_starlight', energyType: 'astral_lunar', layerPass: 'wrap', intensity: 0.60 },
    companions: 'moonhowl_astral_wisps',
    aura: 'none'
  }),
  makeCanonicalBossRecipe({
    id: 'forge_isoka_phantom_duelist',
    name: 'Isoka — Phantom Duelist',
    rosterSourceId: 'isoka',
    archetype: 'humanoid_athletic',
    stanceId: 'acrobat_duelist',
    paletteId: 'phantom_jester',
    energyTether: { route: 'weapon_to_hand', energyType: 'phantom_lightning', style: 'crackling_bolt', intensity: 0.65 },
    bodyOverlayFx: { type: 'lightning_sheath', energyType: 'phantom_lightning', layerPass: 'front', intensity: 0.50 },
    companions: 'isoka_lightning_arcs',
    aura: 'orbiting_cards'
  }),
  makeCanonicalBossRecipe({
    id: 'forge_ronin_blade_east',
    name: 'Ronin — Blade of the East',
    rosterSourceId: 'ronin',
    archetype: 'humanoid_athletic',
    stanceId: 'samurai_ready',
    paletteId: 'ronin_steel',
    energyTether: { route: 'chest_to_weapon_r', energyType: 'abyssal_sea', style: 'taut_filament', intensity: 0.55 },
    companions: 'ronin_sakura_echoes',
    aura: 'none'
  }),
  makeCanonicalBossRecipe({
    id: 'forge_captain_brinebeard',
    name: 'Captain Brinebeard',
    rosterSourceId: 'brinebeard',
    archetype: 'humanoid_heavy',
    stanceId: 'heavy_corsair',
    paletteId: 'abyssal_brass',
    energyTether: { route: 'chest_to_hand_l', energyType: 'abyssal_sea', style: 'taut_filament', intensity: 0.62 },
    bodyOverlayFx: { type: 'abyssal_spray', energyType: 'abyssal_sea', layerPass: 'front', intensity: 0.55 },
    companions: 'brine_abyssal_spray',
    aura: 'none'
  }),
  makeCanonicalBossRecipe({
    id: 'forge_grand_conductor',
    name: 'The Grand Conductor',
    rosterSourceId: 'conductor',
    archetype: 'humanoid_regal',
    stanceId: 'regal_sovereign',
    paletteId: 'maestro_amethyst',
    scale: 1.0,
    energyTether: { route: 'chest_to_weapon_r', energyType: 'harmonic_gold', style: 'spiral_conduit', intensity: 0.70 },
    bodyOverlayFx: { type: 'golden_notes', energyType: 'harmonic_gold', layerPass: 'wrap', intensity: 0.58 },
    companions: 'conductor_musical_staff',
    aura: 'harmonic_runes'
  }),
  makeCanonicalBossRecipe({
    id: 'forge_queen_vespa',
    name: 'Queen Vespa',
    rosterSourceId: 'vespa',
    archetype: 'hovering_insectoid',
    stanceId: 'hover_monarch',
    paletteId: 'vespa_amber',
    energyTether: { route: 'wings_to_weapon', energyType: 'venom_amber', style: 'arcing_stream', intensity: 0.60 },
    bodyOverlayFx: { type: 'venom_haze', energyType: 'venom_amber', layerPass: 'wrap', intensity: 0.58 },
    companions: 'vespa_wasp_swarm',
    aura: 'hive_sparks'
  }),
  {
    id: 'forge_ash_stalker_mob',
    name: 'Ash Stalker Mob',
    entityClass: 'MOB',
    rosterSourceId: '',
    archetype: 'agile_mob',
    stanceId: 'samurai_ready',
    paletteId: 'bloodmoon_astral',
    paletteOverrides: {},
    scale: 0.88,
    proportions: { ...DEFAULT_PROPORTIONS, height: 0.94, shoulders: 0.94, waist: 0.92, headScale: 0.98, limbLen: 0.98 },
    jointPose: { ...DEFAULT_JOINT_POSE },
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
    rosterSourceId: '',
    archetype: 'agile_mob',
    stanceId: 'regal_sovereign',
    paletteId: 'glacial_empress',
    paletteOverrides: {},
    scale: 0.90,
    proportions: { ...DEFAULT_PROPORTIONS, height: 0.95, shoulders: 0.92, waist: 0.92, headScale: 0.98, limbLen: 0.98 },
    jointPose: { ...DEFAULT_JOINT_POSE },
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
  makeCanonicalBossRecipe({
    id: 'forge_pip_celestial_orb',
    name: 'Pip — Celestial Duo Orb',
    rosterSourceId: 'pip',
    archetype: 'floating_orb',
    stanceId: 'celestial_float',
    paletteId: 'sun_celestial',
    energyTether: { route: 'weapon_to_hand', energyType: 'harmonic_gold', style: 'arcing_stream', intensity: 0.62 },
    bodyOverlayFx: { type: 'golden_notes', energyType: 'harmonic_gold', layerPass: 'wrap', intensity: 0.45 },
    aura: 'harmonic_runes'
  }),
  makeCanonicalBossRecipe({
    id: 'forge_pop_shadow_orb',
    name: 'Pop — Eclipse Duo Orb',
    rosterSourceId: 'pop',
    archetype: 'floating_orb',
    stanceId: 'celestial_float',
    paletteId: 'shadow_eclipse',
    energyTether: { route: 'weapon_to_hand', energyType: 'void_violet', style: 'crackling_bolt', intensity: 0.64 },
    bodyOverlayFx: { type: 'astral_starlight', energyType: 'void_violet', layerPass: 'wrap', intensity: 0.52 },
    companions: 'moonhowl_astral_wisps',
    aura: 'harmonic_runes'
  }),
  makeCanonicalBossRecipe({
    id: 'forge_bananqueen_sovereign',
    name: 'Banana Queen — Sovereign',
    rosterSourceId: 'bananqueen',
    archetype: 'humanoid_regal',
    stanceId: 'regal_sovereign',
    paletteId: 'banana_sovereign',
    energyTether: { route: 'chest_to_weapon_r', energyType: 'harmonic_gold', style: 'arcing_stream', intensity: 0.58 },
    bodyOverlayFx: { type: 'golden_notes', energyType: 'harmonic_gold', layerPass: 'wrap', intensity: 0.45 },
    aura: 'hive_sparks'
  }),
  makeCanonicalBossRecipe({
    id: 'forge_gargantua_colossus',
    name: 'Gargantua — Sandstone Colossus',
    rosterSourceId: 'gargantua',
    archetype: 'humanoid_heavy',
    stanceId: 'heavy_corsair',
    paletteId: 'sandstone_titan',
    energyTether: { route: 'none', energyType: 'solar_flame', style: 'taut_filament', intensity: 0.42 },
    bodyOverlayFx: { type: 'ember_sparks', energyType: 'solar_flame', layerPass: 'rim', intensity: 0.34 },
    companions: 'none',
    aura: 'none'
  }),
  makeCanonicalBossRecipe({
    id: 'forge_dreadnought_mech',
    name: 'Dreadnought — Ironclad Siege-Relic',
    rosterSourceId: 'dreadnot',
    archetype: 'humanoid_heavy',
    stanceId: 'heavy_corsair',
    paletteId: 'dreadnought_steel',
    energyTether: { route: 'chest_to_hand_l', energyType: 'cryo_frost', style: 'taut_filament', intensity: 0.62 },
    bodyOverlayFx: { type: 'lightning_sheath', energyType: 'cryo_frost', layerPass: 'rim', intensity: 0.36 },
    companions: 'none',
    aura: 'none'
  }),
  makeCanonicalBossRecipe({
    id: 'forge_timeoracle_chronomancer',
    name: 'Time Oracle — Chronomancer',
    rosterSourceId: 'timeoracle',
    archetype: 'humanoid_regal',
    stanceId: 'regal_sovereign',
    paletteId: 'chrono_indigo',
    energyTether: { route: 'chest_to_hand_l', energyType: 'harmonic_gold', style: 'spiral_conduit', intensity: 0.62 },
    bodyOverlayFx: { type: 'golden_notes', energyType: 'harmonic_gold', layerPass: 'wrap', intensity: 0.48 },
    aura: 'harmonic_runes',
    overrides: {
      weaponR: 'none',
      weaponL: 'none'
    }
  }),
  makeCanonicalBossRecipe({
    id: 'forge_thorndjinn_briar',
    name: 'Thorn Elemental Djinn',
    rosterSourceId: 'thorndjinn',
    archetype: 'humanoid_heavy',
    stanceId: 'heavy_corsair',
    paletteId: 'briar_bark',
    energyTether: { route: 'none', energyType: 'venom_amber', style: 'taut_filament', intensity: 0.38 },
    bodyOverlayFx: { type: 'none', energyType: 'venom_amber', layerPass: 'rim', intensity: 0.25 },
    companions: 'none',
    aura: 'none'
  }),
  makeCanonicalBossRecipe({
    id: 'forge_leviathan_abyss',
    name: 'Leviathan — Shark Titan',
    rosterSourceId: 'leviathan',
    archetype: 'humanoid_heavy',
    stanceId: 'heavy_corsair',
    paletteId: 'abyssal_shark',
    energyTether: { route: 'chest_to_weapon_r', energyType: 'abyssal_sea', style: 'taut_filament', intensity: 0.60 },
    bodyOverlayFx: { type: 'abyssal_spray', energyType: 'abyssal_sea', layerPass: 'front', intensity: 0.55 },
    companions: 'brine_abyssal_spray',
    aura: 'frost_crystals'
  }),
  makeCanonicalBossRecipe({
    id: 'forge_wobble_emperor',
    name: 'King Wobble — Penguin Sovereign',
    rosterSourceId: 'wobble',
    archetype: 'humanoid_heavy',
    stanceId: 'heavy_corsair',
    paletteId: 'emperor_penguin',
    bodyOverlayFx: { type: 'rime_frost', energyType: 'cryo_frost', layerPass: 'rim', intensity: 0.42 },
    aura: 'frost_crystals'
  }),
  makeCanonicalBossRecipe({
    id: 'forge_honeybear_brawler',
    name: 'Honey Bear — Red Dragon Grizzly',
    rosterSourceId: 'honeybear',
    archetype: 'humanoid_heavy',
    stanceId: 'heavy_corsair',
    paletteId: 'grizzly_honey',
    energyTether: { route: 'none', energyType: 'venom_amber', style: 'arcing_stream', intensity: 0.50 },
    bodyOverlayFx: { type: 'venom_haze', energyType: 'venom_amber', layerPass: 'wrap', intensity: 0.42 },
    aura: 'hive_sparks',
    overrides: {
      torso: 'bear_red_chest_armor',
      weaponR: 'bear_honeypot_hammer',
      weaponL: 'none'
    }
  }),
  makeCanonicalBossRecipe({
    id: 'forge_sugarplum_witch',
    name: 'Sugar Plum Witch',
    rosterSourceId: 'sugarplum',
    archetype: 'humanoid_regal',
    stanceId: 'regal_sovereign',
    paletteId: 'plum_gothic',
    energyTether: { route: 'chest_to_hand_l', energyType: 'void_violet', style: 'spiral_conduit', intensity: 0.55 },
    bodyOverlayFx: { type: 'astral_starlight', energyType: 'void_violet', layerPass: 'wrap', intensity: 0.48 },
    companions: 'none',
    aura: 'harmonic_runes',
    overrides: {
      backProp: 'none',
      weaponR: 'none'
    }
  }),
  makeCanonicalBossRecipe({
    id: 'forge_librarian_sage',
    name: 'Librarian — Arch-Sage',
    rosterSourceId: 'librarian',
    archetype: 'humanoid_regal',
    stanceId: 'regal_sovereign',
    paletteId: 'sage_library',
    energyTether: { route: 'chest_to_hand_l', energyType: 'cryo_frost', style: 'arcing_stream', intensity: 0.60 },
    bodyOverlayFx: { type: 'golden_notes', energyType: 'cryo_frost', layerPass: 'wrap', intensity: 0.46 },
    aura: 'frost_crystals'
  }),
  makeCanonicalBossRecipe({
    id: 'forge_starweaver_astral',
    name: 'Starweaver — Cosmic Oracle',
    rosterSourceId: 'starweaver',
    archetype: 'humanoid_regal',
    stanceId: 'regal_sovereign',
    paletteId: 'astral_weave',
    energyTether: { route: 'chest_to_hand_l', energyType: 'harmonic_gold', style: 'spiral_conduit', intensity: 0.62 },
    bodyOverlayFx: { type: 'astral_starlight', energyType: 'harmonic_gold', layerPass: 'wrap', intensity: 0.56 },
    companions: 'moonhowl_astral_wisps'
  }),
  makeCanonicalBossRecipe({
    id: 'forge_indie_adventurer',
    name: 'Indie Jones — Relic Hunter',
    rosterSourceId: 'indie',
    archetype: 'humanoid_athletic',
    stanceId: 'acrobat_duelist',
    paletteId: 'frontier_leather',
    bodyOverlayFx: { type: 'ember_sparks', energyType: 'harmonic_gold', layerPass: 'rim', intensity: 0.36 },
    aura: 'hive_sparks'
  }),
  makeCanonicalBossRecipe({
    id: 'forge_sora_gateguard',
    name: 'Sora — Gateguard',
    rosterSourceId: 'sora',
    archetype: 'humanoid_athletic',
    stanceId: 'samurai_ready',
    paletteId: 'keyblade_hero',
    energyTether: { route: 'chest_to_weapon_r', energyType: 'cryo_frost', style: 'arcing_stream', intensity: 0.52 },
    bodyOverlayFx: { type: 'astral_starlight', energyType: 'cryo_frost', layerPass: 'wrap', intensity: 0.44 },
    aura: 'frost_crystals'
  }),
  makeCanonicalBossRecipe({
    id: 'forge_storm_sovereign',
    name: 'Storm Sovereign — Tempest Archon',
    rosterSourceId: 'storm',
    archetype: 'humanoid_regal',
    stanceId: 'regal_sovereign',
    paletteId: 'storm_sovereign',
    energyTether: { route: 'crown_conduit', energyType: 'abyssal_sea', style: 'crackling_bolt', intensity: 0.72 },
    bodyOverlayFx: { type: 'lightning_sheath', energyType: 'abyssal_sea', layerPass: 'wrap', intensity: 0.62 },
    companions: 'isoka_lightning_arcs',
    aura: 'harmonic_runes',
    overrides: {
      head: 'samurai_shadowed',
      hair: 'conductor_blonde_mane',
      headgear: 'frost_crystal_diadem',
      collar: 'conductor_jojo_collar',
      torso: 'conductor_tuxedo',
      shoulders: 'moon_crescent_mantle',
      waist: 'star_astrolabe_rings',
      legs: 'frost_split_gown',
      arms: 'conductor_gold_cuff_gloves',
      backProp: 'floating_orchestra_halo',
      weaponR: 'obsidian_flamberge',
      weaponL: 'frost_floating_diamond'
    }
  }),
  makeCanonicalBossRecipe({
    id: 'forge_crystalwarden_golem',
    name: 'Crystalwarden — Prism Golem',
    rosterSourceId: 'crystalwarden',
    archetype: 'humanoid_heavy',
    stanceId: 'heavy_corsair',
    paletteId: 'crystal_warden',
    energyTether: { route: 'chest_to_weapon_r', energyType: 'cryo_frost', style: 'arcing_stream', intensity: 0.64 },
    bodyOverlayFx: { type: 'rime_frost', energyType: 'cryo_frost', layerPass: 'wrap', intensity: 0.56 },
    companions: 'frost_cryo_shards',
    aura: 'frost_crystals',
    overrides: {
      head: 'dread_tvisor_helm',
      hair: 'none',
      headgear: 'frost_crystal_diadem',
      collar: 'armored_gorget',
      torso: 'gargantua_crag_torso',
      shoulders: 'frost_ice_crystal_mantle',
      waist: 'armored_hip_faulds',
      legs: 'gargantua_boulder_legs',
      arms: 'gargantua_boulder_arms',
      backProp: 'floating_orchestra_halo',
      weaponR: 'glacial_spire_staff',
      weaponL: 'thorned_tower_shield'
    }
  }),
  makeCanonicalBossRecipe({
    id: 'forge_hollowwarden_revenant',
    name: 'Hollow Warden — Spectral Knight',
    rosterSourceId: 'hollowwarden',
    archetype: 'humanoid_heavy',
    stanceId: 'heavy_corsair',
    paletteId: 'hollow_warden',
    energyTether: { route: 'chest_to_weapon_r', energyType: 'cryo_frost', style: 'crackling_bolt', intensity: 0.60 },
    bodyOverlayFx: { type: 'rime_frost', energyType: 'cryo_frost', layerPass: 'wrap', intensity: 0.50 },
    aura: 'frost_crystals'
  }),
  makeCanonicalBossRecipe({
    id: 'forge_porkking_emperor',
    name: 'Pork King — Imperial Boar',
    rosterSourceId: 'porkking',
    archetype: 'humanoid_heavy',
    stanceId: 'heavy_corsair',
    paletteId: 'pork_king',
    energyTether: { route: 'none', energyType: 'solar_flame', style: 'arcing_stream', intensity: 0.50 },
    bodyOverlayFx: { type: 'ember_sparks', energyType: 'solar_flame', layerPass: 'rim', intensity: 0.45 },
    aura: 'floating_embers'
  }),
  {
    id: 'forge_crimson_hornet',
    name: 'Crimson Hornet Monarch',
    entityClass: 'BOSS',
    archetype: 'flying_insect',
    stanceId: 'insect_hover',
    paletteId: 'crimson_hornet',
    scale: 1.0,
    proportions: { ...DEFAULT_PROPORTIONS, shoulders: 1.06, chestDepth: 1.10 },
    parts: {
      head: 'hornet_compound_head',
      hair: 'none',
      headgear: 'vespa_royal_crown',
      collar: 'none',
      torso: 'hornet_banded_thorax',
      shoulders: 'none',
      waist: 'none',
      legs: 'insect_six_tucked_legs',
      arms: 'insect_raptorial_claws',
      backProp: 'hornet_monarch_stinger_wings',
      weaponR: 'none',
      weaponL: 'none',
      aura: 'hive_sparks',
      companions: 'vespa_wasp_swarm'
    },
    energyTether: { route: 'none', energyType: 'venom_amber', style: 'arcing_stream', intensity: 0.45 },
    bodyOverlayFx: { type: 'venom_haze', energyType: 'venom_amber', layerPass: 'rim', intensity: 0.42 },
    asciiStyle: { ...DEFAULT_ASCII_STYLE },
    jointPose: { ...DEFAULT_JOINT_POSE }
  },
  {
    id: 'forge_broodmother_widow',
    name: 'Obsidian Broodmother',
    entityClass: 'BOSS',
    archetype: 'arachnid_spider',
    stanceId: 'spider_stalk',
    paletteId: 'widow_obsidian',
    scale: 1.0,
    proportions: { ...DEFAULT_PROPORTIONS, shoulders: 1.10, limbLen: 1.04 },
    parts: {
      head: 'spider_multi_eye_head',
      hair: 'none',
      headgear: 'none',
      collar: 'none',
      torso: 'spider_cephalothorax_sac',
      shoulders: 'none',
      waist: 'none',
      legs: 'spider_eight_arched_legs',
      arms: 'spider_venom_pedipalps',
      backProp: 'spider_brood_spinneret_sac',
      weaponR: 'none',
      weaponL: 'none',
      aura: 'canon_pop_aura',
      companions: 'shadow_wraith_orbs'
    },
    energyTether: { route: 'none', energyType: 'crimson_blood', style: 'spiral_conduit', intensity: 0.48 },
    bodyOverlayFx: { type: 'void_miasma', energyType: 'void_violet', layerPass: 'wrap', intensity: 0.45 },
    asciiStyle: { ...DEFAULT_ASCII_STYLE },
    jointPose: { ...DEFAULT_JOINT_POSE }
  },
  {
    id: 'forge_scarab_juggernaut',
    name: 'Gilded Scarab Juggernaut',
    entityClass: 'BOSS',
    archetype: 'ground_insect',
    stanceId: 'beetle_brace',
    paletteId: 'gilded_scarab',
    scale: 1.0,
    proportions: { ...DEFAULT_PROPORTIONS, shoulders: 1.14, chestDepth: 1.18 },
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
      aura: 'harmonic_runes',
      companions: 'none'
    },
    energyTether: { route: 'none', energyType: 'harmonic_gold', style: 'arcing_stream', intensity: 0.45 },
    bodyOverlayFx: { type: 'golden_notes', energyType: 'harmonic_gold', layerPass: 'rim', intensity: 0.40 },
    asciiStyle: { ...DEFAULT_ASCII_STYLE },
    jointPose: { ...DEFAULT_JOINT_POSE }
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
    redArmor:     { baseHex: '#b91c1c', shadowHex: '#450a0a', hiHex: '#f87171', accentHex: accent, bank: 'armor', detailPattern: 'dragon_scales' },
    redCloth:     { baseHex: '#881337', shadowHex: '#380614', hiHex: '#dc2626', accentHex: accent, bank: 'cloth', detailPattern: 'pleats' },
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
    height:     clampNum(rawProp.height,     0.82, 1.18, 1.0),
    shoulders:  clampNum(rawProp.shoulders,  0.78, 1.32, 1.0),
    waist:      clampNum(rawProp.waist,      0.72, 1.32, 1.0),
    chestDepth: clampNum(rawProp.chestDepth, 0.72, 1.38, 1.0),
    armBulk:    clampNum(rawProp.armBulk,    0.72, 1.42, 1.0),
    legBulk:    clampNum(rawProp.legBulk,    0.72, 1.42, 1.0),
    headScale:  clampNum(rawProp.headScale,  0.76, 1.24, 1.0),
    limbLen:    clampNum(rawProp.limbLen,    0.82, 1.22, 1.0),
    hunch:      clampNum(rawProp.hunch,     -0.28, 0.42, 0.0)
  };

  const validPatternSet = new Set(SURFACE_DETAIL_PATTERNS.map((p) => p.id));
  const partTweaks = {};
  if (r.partTweaks && typeof r.partTweaks === 'object') {
    for (const slot of MODULAR_SLOT_ORDER) {
      const tw = r.partTweaks[slot];
      if (!tw || typeof tw !== 'object') continue;
      const clean = {};
      if (tw.scale !== undefined)   clean.scale   = clampNum(tw.scale,   0.35, 2.25, 1.0);
      if (tw.scaleX !== undefined)  clean.scaleX  = clampNum(tw.scaleX,  0.35, 2.25, 1.0);
      if (tw.scaleY !== undefined)  clean.scaleY  = clampNum(tw.scaleY,  0.35, 2.25, 1.0);
      if (tw.scaleZ !== undefined)  clean.scaleZ  = clampNum(tw.scaleZ,  0.35, 2.25, 1.0);
      if (tw.offsetX !== undefined) clean.offsetX = clampNum(tw.offsetX, -0.75, 0.75, 0.0);
      if (tw.offsetY !== undefined) clean.offsetY = clampNum(tw.offsetY, -0.75, 0.75, 0.0);
      if (tw.offsetZ !== undefined) clean.offsetZ = clampNum(tw.offsetZ, -0.75, 0.75, 0.0);
      if (tw.rotX !== undefined)    clean.rotX    = clampNum(tw.rotX,   -180, 180, 0);
      if (tw.rotY !== undefined)    clean.rotY    = clampNum(tw.rotY,   -180, 180, 0);
      if (tw.rotZ !== undefined)    clean.rotZ    = clampNum(tw.rotZ,   -180, 180, 0);
      if (tw.spread !== undefined)  clean.spread  = clampNum(tw.spread,  -0.20, 0.25, 0.0);
      if (typeof tw.detailPattern === 'string' && validPatternSet.has(tw.detailPattern) && tw.detailPattern !== 'inherit') {
        clean.detailPattern = tw.detailPattern;
      }
      if (typeof tw.tintHex === 'string' && /^#[0-9a-fA-F]{6}$/.test(tw.tintHex)) clean.tintHex = tw.tintHex;
      if (typeof tw.accentHex === 'string' && /^#[0-9a-fA-F]{6}$/.test(tw.accentHex)) clean.accentHex = tw.accentHex;
      if (Object.keys(clean).length > 0) partTweaks[slot] = clean;
    }
  }

  const rawJoint = r.jointPose && typeof r.jointPose === 'object' ? r.jointPose : {};
  const jointPose = {};
  for (const [jk, defVal] of Object.entries(DEFAULT_JOINT_POSE)) {
    const isFloat = jk === 'floatHeight';
    const lo = isFloat ? -0.45 : (jk === 'jawOpen' ? 0.0 : -1.4);
    const hi = isFloat ? 0.65 : (jk === 'jawOpen' ? 1.2 : 1.4);
    jointPose[jk] = clampNum(rawJoint[jk], lo, hi, defVal);
  }

  const normalizeWeaponSpec = (rawWf, fallback) => {
    const wf = rawWf && typeof rawWf === 'object' ? rawWf : {};
    const validShapes = new Set(SWORD_SMITH_OPTIONS.bladeShapes.map((x) => x.id));
    const validEdges = new Set(SWORD_SMITH_OPTIONS.edgeDetails.map((x) => x.id));
    const validGuards = new Set(SWORD_SMITH_OPTIONS.guardStyles.map((x) => x.id));
    const validPommels = new Set(SWORD_SMITH_OPTIONS.pommelStyles.map((x) => x.id));
    const validPatterns = new Set(SWORD_SMITH_OPTIONS.detailPatterns.map((x) => x.id));
    return {
      bladeShape:     validShapes.has(wf.bladeShape)     ? wf.bladeShape     : fallback.bladeShape,
      bladeLen:       clampNum(wf.bladeLen,       0.65, 1.55, fallback.bladeLen),
      bladeWidth:     clampNum(wf.bladeWidth,     0.60, 1.65, fallback.bladeWidth),
      bladeThickness: clampNum(wf.bladeThickness, 0.65, 1.60, fallback.bladeThickness),
      edgeDetail:     validEdges.has(wf.edgeDetail)      ? wf.edgeDetail     : fallback.edgeDetail,
      guardStyle:     validGuards.has(wf.guardStyle)     ? wf.guardStyle     : fallback.guardStyle,
      guardWidth:     clampNum(wf.guardWidth,     0.60, 1.65, fallback.guardWidth),
      gripLen:        clampNum(wf.gripLen,        0.70, 1.50, fallback.gripLen),
      pommelStyle:    validPommels.has(wf.pommelStyle)   ? wf.pommelStyle    : fallback.pommelStyle,
      detailPattern:  validPatterns.has(wf.detailPattern)? wf.detailPattern  : fallback.detailPattern,
      bladeHex: typeof wf.bladeHex === 'string' && /^#[0-9a-fA-F]{6}$/.test(wf.bladeHex) ? wf.bladeHex : '',
      guardHex: typeof wf.guardHex === 'string' && /^#[0-9a-fA-F]{6}$/.test(wf.guardHex) ? wf.guardHex : '',
      edgeHex:  typeof wf.edgeHex === 'string'  && /^#[0-9a-fA-F]{6}$/.test(wf.edgeHex)  ? wf.edgeHex  : ''
    };
  };

  const weaponForge = normalizeWeaponSpec(r.weaponForge, DEFAULT_WEAPON_FORGE);
  const weaponForgeL = normalizeWeaponSpec(r.weaponForgeL, {
    ...DEFAULT_WEAPON_FORGE,
    bladeShape: 'crescent_scimitar',
    bladeLen: 0.78,
    bladeWidth: 0.90,
    guardStyle: 'horned_barbed'
  });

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

  const allowedRoles = new Set(['HERO', 'BOSS', 'MINI_BOSS', 'MOB', 'NPC']);
  const entityClass = allowedRoles.has(r.entityClass) ? r.entityClass : 'BOSS';

  const rawJointOverrides = r.jointOverrides && typeof r.jointOverrides === 'object' ? r.jointOverrides : {};
  const jointOverrides = {};
  for (const [bName, ov] of Object.entries(rawJointOverrides)) {
    if (!ov || typeof ov !== 'object') continue;
    const rx = clampNum(ov.rx, -Math.PI, Math.PI, 0);
    const ry = clampNum(ov.ry, -Math.PI, Math.PI, 0);
    const rz = clampNum(ov.rz, -Math.PI, Math.PI, 0);
    if (Math.abs(rx) > 0.001 || Math.abs(ry) > 0.001 || Math.abs(rz) > 0.001) {
      jointOverrides[bName] = { rx, ry, rz };
    }
  }

  const weaponSubOverrides = r.weaponSubOverrides && typeof r.weaponSubOverrides === 'object' && !Array.isArray(r.weaponSubOverrides)
    ? Object.fromEntries(
        Object.entries(r.weaponSubOverrides)
          .filter(([k, v]) => typeof k === 'string' && typeof v === 'string' && k.length <= 48 && v.length <= 96)
      )
    : {};

  const nineLayerMaterial = r.nineLayerMaterial && typeof r.nineLayerMaterial === 'object' && !Array.isArray(r.nineLayerMaterial)
    ? JSON.parse(JSON.stringify(r.nineLayerMaterial))
    : null;

  const crystalModifier = r.crystalModifier && typeof r.crystalModifier === 'object' && !Array.isArray(r.crystalModifier)
    ? {
        enabled: Boolean(r.crystalModifier.enabled),
        targetBones: Array.isArray(r.crystalModifier.targetBones)
          ? r.crystalModifier.targetBones.filter((b) => typeof b === 'string' && b.length <= 48).slice(0, 24)
          : ['chest', 'upper_arm_R', 'upper_arm_L'],
        shellThickness: clampNum(r.crystalModifier.shellThickness, 0.004, 0.12, 0.026),
        spireLength: clampNum(r.crystalModifier.spireLength, 0.02, 0.65, 0.19),
        density: Math.round(clampNum(r.crystalModifier.density, 1, 24, 6)),
        crystalHex: typeof r.crystalModifier.crystalHex === 'string' && /^#[0-9a-fA-F]{6}$/.test(r.crystalModifier.crystalHex)
          ? r.crystalModifier.crystalHex
          : '#7dd3fc'
      }
    : null;

  const customClips = Array.isArray(r.customClips)
    ? r.customClips.filter((c) => c && typeof c === 'object' && !Array.isArray(c)).slice(0, 24).map((c) => JSON.parse(JSON.stringify(c)))
    : [];

  const glbAttachment = r.glbAttachment && typeof r.glbAttachment === 'object' && !Array.isArray(r.glbAttachment)
    ? {
        name: typeof r.glbAttachment.name === 'string' ? r.glbAttachment.name.slice(0, 128) : '',
        ...(typeof r.glbAttachment.url === 'string' && r.glbAttachment.url ? { url: r.glbAttachment.url.slice(0, 256) } : {}),
        ...(typeof r.glbAttachment.category === 'string' && r.glbAttachment.category ? { category: r.glbAttachment.category.slice(0, 32) } : {}),
        ...(typeof r.glbAttachment.meshStyle === 'string' && r.glbAttachment.meshStyle ? { meshStyle: r.glbAttachment.meshStyle.slice(0, 32) } : {}),
        ...(typeof r.glbAttachment.socket === 'string' && r.glbAttachment.socket ? { socket: r.glbAttachment.socket.slice(0, 64) } : {}),
        boneName: typeof r.glbAttachment.boneName === 'string' ? r.glbAttachment.boneName.slice(0, 64) : 'CHEST_CORE',
        scale: clampNum(r.glbAttachment.scale, 0.05, 10, 1.0),
        offsetY: clampNum(r.glbAttachment.offsetY, -5, 5, 0.0)
      }
    : null;

  const customAttacks = r.customAttacks && typeof r.customAttacks === 'object' && !Array.isArray(r.customAttacks)
    ? JSON.parse(JSON.stringify(r.customAttacks))
    : null;

  const customParticles = r.customParticles && typeof r.customParticles === 'object' && !Array.isArray(r.customParticles)
    ? JSON.parse(JSON.stringify(r.customParticles))
    : null;

  const customSfx = r.customSfx && typeof r.customSfx === 'object' && !Array.isArray(r.customSfx)
    ? JSON.parse(JSON.stringify(r.customSfx))
    : null;

  const provenanceLog = r.provenanceLog && typeof r.provenanceLog === 'object' && !Array.isArray(r.provenanceLog)
    ? {
        schema: 'KIZUNA_PROVENANCE_V1',
        tool: typeof r.provenanceLog.tool === 'string' ? r.provenanceLog.tool.slice(0, 64) : 'KIZUNA_CHARACTER_FORGE',
        sessionStartedAt: typeof r.provenanceLog.sessionStartedAt === 'string' ? r.provenanceLog.sessionStartedAt : null,
        updatedAt: typeof r.provenanceLog.updatedAt === 'string' ? r.provenanceLog.updatedAt : null,
        editCount: Math.max(0, Math.round(Number(r.provenanceLog.editCount) || 0)),
        humanEditDurationMs: Math.max(0, Math.round(Number(r.provenanceLog.humanEditDurationMs) || 0)),
        recipeSha256: typeof r.provenanceLog.recipeSha256 === 'string' ? r.provenanceLog.recipeSha256.slice(0, 64) : '',
        events: Array.isArray(r.provenanceLog.events) ? r.provenanceLog.events.slice(-250) : []
      }
    : null;

  const rawRoleTags = r.partRoleTags && typeof r.partRoleTags === 'object' && !Array.isArray(r.partRoleTags)
    ? r.partRoleTags
    : {};
  const partRoleTags = {};
  for (const [k, v] of Object.entries(rawRoleTags)) {
    if (typeof k === 'string' && k.length <= 48 && PART_ROLES.includes(v)) {
      partRoleTags[k] = v;
    }
  }

  const proceduralGaitConfig = normalizeProceduralGaitConfig(r.proceduralGaitConfig);

  const customBgmMotif = r.customBgmMotif && typeof r.customBgmMotif === 'object' && !Array.isArray(r.customBgmMotif)
    ? {
        enabled: Boolean(r.customBgmMotif.enabled),
        bpm: clampNum(r.customBgmMotif.bpm, 70, 210, 128),
        waveform: ['square', 'triangle', 'sawtooth', 'sine'].includes(r.customBgmMotif.waveform) ? r.customBgmMotif.waveform : 'square',
        phase2PitchMult: clampNum(r.customBgmMotif.phase2PitchMult, 0.75, 1.5, 1.122),
        steps: Array.isArray(r.customBgmMotif.steps)
          ? r.customBgmMotif.steps.slice(0, 8).map((hz) => clampNum(hz, 0, 1400, 0))
          : [220, 0, 261.6, 293.7, 329.6, 0, 293.7, 246.9],
      }
    : null;

  return {
    id: r.id || base.id,
    name: r.name || base.name,
    entityClass,
    rosterSourceId: typeof r.rosterSourceId === 'string' ? r.rosterSourceId : '',
    archetype: archId,
    stanceId,
    paletteId,
    paletteOverrides: { ...(r.paletteOverrides || {}) },
    scale: clampNum(r.scale, 0.70, 1.35, 1.0),
    proportions,
    jointPose,
    jointOverrides,
    partTweaks,
    partRoleTags,
    proceduralGaitConfig,
    weaponForge,
    weaponForgeL,
    energyTether,
    bodyOverlayFx,
    asciiStyle,
    parts: outParts,
    weaponSubOverrides,
    nineLayerMaterial,
    crystalModifier,
    customClips,
    ...(customAttacks ? { customAttacks } : {}),
    ...(customParticles ? { customParticles } : {}),
    ...(customSfx ? { customSfx } : {}),
    ...(customBgmMotif ? { customBgmMotif } : {}),
    glbAttachment,
    ...(provenanceLog ? { provenanceLog } : {})
  };
}

function applySlotTintAndTweaks(slotNodes, tweak) {
  if (!tweak || !slotNodes || slotNodes.length === 0) return;
  const sc = clampNum(tweak.scale, 0.35, 2.25, 1.0);
  const scX = clampNum(tweak.scaleX, 0.35, 2.25, 1.0);
  const scY = clampNum(tweak.scaleY, 0.35, 2.25, 1.0);
  const scZ = clampNum(tweak.scaleZ, 0.35, 2.25, 1.0);
  const ox = clampNum(tweak.offsetX, -0.75, 0.75, 0.0);
  const oy = clampNum(tweak.offsetY, -0.75, 0.75, 0.0);
  const oz = clampNum(tweak.offsetZ, -0.75, 0.75, 0.0);
  const rx = clampNum(tweak.rotX, -180, 180, 0);
  const ry = clampNum(tweak.rotY, -180, 180, 0);
  const rz = clampNum(tweak.rotZ, -180, 180, 0);
  const sp = clampNum(tweak.spread, -0.20, 0.25, 0.0);
  const tintHex = typeof tweak.tintHex === 'string' && /^#[0-9a-fA-F]{6}$/.test(tweak.tintHex) ? tweak.tintHex : null;
  const accentHex = typeof tweak.accentHex === 'string' && /^#[0-9a-fA-F]{6}$/.test(tweak.accentHex) ? tweak.accentHex : null;
  const detailPattern = typeof tweak.detailPattern === 'string' && tweak.detailPattern !== 'inherit' ? tweak.detailPattern : null;
  const tintBase = tintHex ? hexToRgb(tintHex) : null;
  const tintShadow = tintHex ? hexToRgb(shadeHex(tintHex, 0.44)) : null;
  const tintHi = tintHex ? hexToRgb(shadeHex(tintHex, 1.30)) : null;
  const accentRgb = accentHex ? hexToRgb(accentHex) : null;

  for (const entry of slotNodes) {
    const obj = entry.node || entry;
    const sgn = entry.sgn || 0;
    const sym = sgn !== 0 ? sgn : 1;
    if (sc !== 1.0 || scX !== 1.0 || scY !== 1.0 || scZ !== 1.0) {
      obj.scale.set(obj.scale.x * sc * scX, obj.scale.y * sc * scY, obj.scale.z * sc * scZ);
    }
    if (ox !== 0.0) obj.position.x += ox;
    if (oy !== 0.0) obj.position.y += oy;
    if (oz !== 0.0) obj.position.z += oz;
    if (rx !== 0.0) obj.rotation.x += THREE.MathUtils.degToRad(rx);
    if (ry !== 0.0) obj.rotation.y += THREE.MathUtils.degToRad(ry * sym);
    if (rz !== 0.0) obj.rotation.z += THREE.MathUtils.degToRad(rz * sym);
    if (sp !== 0.0 && sgn !== 0) obj.position.x += sgn * sp;
    if (tintBase || accentRgb || detailPattern) {
      obj.traverse((ch) => {
        if (!ch.isMesh || !ch.userData?.baseRgb) return;
        // Preserve bright eye glints / rubies if specifically marked emissive eye
        if (ch.userData.forceGlyph === '@') return;
        if (tintBase) {
          ch.userData.baseRgb = tintBase.slice();
          ch.userData.shadowRgb = tintShadow.slice();
          ch.userData.hiRgb = tintHi.slice();
          if (ch.material?.color) ch.material.color.set(tintHex);
        }
        if (accentRgb) {
          ch.userData.accentRgb = accentRgb.slice();
        }
        if (detailPattern) {
          ch.userData.detailPattern = detailPattern === 'smooth' ? null : detailPattern;
          if (!ch.userData.accentRgb) {
            ch.userData.accentRgb = ch.userData.hiRgb ? ch.userData.hiRgb.slice() : [251, 191, 36];
          }
        }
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
  if (headId === 'none') return;
  if (isCanonicalPartId(headId)) {
    attachCanonicalPartToRig(rig, headId, mats, tracker);
    return;
  }
  const grp = makeSlotGroup(rig.bones.head, 'slot_head', 0, tracker);
  if (headId === 'hornet_compound_head' || headId === 'spider_multi_eye_head' || headId === 'scarab_stag_head') {
    const sc = headScale;
    const hRoot = new THREE.Group();
    if (rig.isQuadruped) hRoot.rotation.y = Math.PI * 0.5;
    grp.add(hRoot);
    if (headId === 'hornet_compound_head') {
      const cran = makePartMesh(new THREE.DodecahedronGeometry(0.155 * sc, 1), mats.darkArmor, 'MOD_FLY_CRANIUM');
      cran.scale.set(1.06, 1.14, 1.02);
      cran.position.set(0, 0.04 * sc, 0.02 * sc);
      hRoot.add(cran);
      const facePlate = makePartMesh(new THREE.ConeGeometry(0.105 * sc, 0.22 * sc, 6), mats.gold, 'MOD_FLY_FACE_SHIELD');
      facePlate.rotation.x = Math.PI;
      facePlate.scale.set(1.0, 1.0, 0.65);
      facePlate.position.set(0, 0.01 * sc, 0.11 * sc);
      hRoot.add(facePlate);
      const crest = makePartMesh(new THREE.BoxGeometry(0.05 * sc, 0.14 * sc, 0.16 * sc), mats.armor, 'MOD_FLY_CREST');
      crest.position.set(0, 0.18 * sc, 0.01 * sc);
      crest.rotation.x = -0.25;
      hRoot.add(crest);
      for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
        const compEye = makePartMesh(new THREE.SphereGeometry(0.072 * sc, 10, 8), mats.glow, `MOD_FLY_COMP_EYE_${side}`, { forceGlyph: '@' });
        compEye.scale.set(0.76, 1.24, 0.92);
        compEye.position.set(sgn * 0.102 * sc, 0.065 * sc, 0.088 * sc);
        hRoot.add(compEye);
        const brow = makePartMesh(new THREE.BoxGeometry(0.068 * sc, 0.026 * sc, 0.085 * sc), mats.armor, `MOD_FLY_BROW_${side}`);
        brow.position.set(sgn * 0.095 * sc, 0.135 * sc, 0.082 * sc);
        brow.rotation.z = -sgn * 0.30;
        hRoot.add(brow);
        const mand = makePartMesh(new THREE.ConeGeometry(0.024 * sc, 0.13 * sc, 5), mats.metal, `MOD_FLY_MANDIBLE_${side}`);
        mand.position.set(sgn * 0.052 * sc, -0.095 * sc, 0.115 * sc);
        mand.rotation.set(0.32, 0, sgn * 0.44);
        hRoot.add(mand);
        const antParent = rig.bones[`antenna_${side}`] || hRoot;
        const antBase = makePartMesh(new THREE.CylinderGeometry(0.012 * sc, 0.016 * sc, 0.18 * sc, 5), mats.darkArmor, `MOD_FLY_ANT1_${side}`);
        antBase.position.set(rig.bones[`antenna_${side}`] ? 0 : sgn * 0.055 * sc, rig.bones[`antenna_${side}`] ? 0.07 * sc : 0.21 * sc, rig.bones[`antenna_${side}`] ? 0.03 * sc : 0.09 * sc);
        antBase.rotation.set(0.45, 0, -sgn * 0.36);
        antParent.add(antBase);
        const antTip = makePartMesh(new THREE.CylinderGeometry(0.006 * sc, 0.012 * sc, 0.24 * sc, 5), mats.gold, `MOD_FLY_ANT2_${side}`);
        antTip.position.set(rig.bones[`antenna_${side}`] ? sgn * 0.06 * sc : sgn * 0.115 * sc, rig.bones[`antenna_${side}`] ? 0.19 * sc : 0.33 * sc, rig.bones[`antenna_${side}`] ? 0.11 * sc : 0.18 * sc);
        antTip.rotation.set(0.95, 0, -sgn * 0.42);
        antParent.add(antTip);
      }
      return;
    }
    if (headId === 'spider_multi_eye_head') {
      const cap = makePartMesh(new THREE.DodecahedronGeometry(0.165 * sc, 1), mats.darkArmor, 'MOD_SPDR_HEAD_CAP');
      cap.scale.set(1.24, 0.86, 1.08);
      cap.position.set(0, 0.02 * sc, 0.04 * sc);
      hRoot.add(cap);
      const browCrest = makePartMesh(new THREE.BoxGeometry(0.24 * sc, 0.055 * sc, 0.12 * sc), mats.armor, 'MOD_SPDR_BROW');
      browCrest.position.set(0, 0.095 * sc, 0.10 * sc);
      hRoot.add(browCrest);
      // 8 glowing crimson spider eyes (2 primary median + 2 upper secondary + 4 lateral!)
      const eyeSpecs = [
        [-0.044, 0.042, 0.176, 0.030], [0.044, 0.042, 0.176, 0.030],
        [-0.088, 0.076, 0.156, 0.022], [0.088, 0.076, 0.156, 0.022],
        [-0.126, 0.044, 0.126, 0.018], [0.126, 0.044, 0.126, 0.018],
        [-0.032, 0.092, 0.164, 0.017], [0.032, 0.092, 0.164, 0.017]
      ];
      for (let i = 0; i < eyeSpecs.length; i++) {
        const [ex, ey, ez, er] = eyeSpecs[i];
        const eye = makePartMesh(new THREE.SphereGeometry(er * sc, 8, 6), mats.ruby, `MOD_SPDR_EYE_${i}`, { forceGlyph: '@' });
        eye.position.set(ex * sc, ey * sc, ez * sc);
        hRoot.add(eye);
      }
      for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
        const fBone = rig.bones[`fang_${side}`] || hRoot;
        const offX = rig.bones[`fang_${side}`] ? 0 : sgn * 0.068 * sc;
        const offY = rig.bones[`fang_${side}`] ? -0.05 * sc : -0.06 * sc;
        const offZ = rig.bones[`fang_${side}`] ? 0.04 * sc : 0.16 * sc;
        const chelicera = makePartMesh(new THREE.CylinderGeometry(0.034 * sc, 0.024 * sc, 0.13 * sc, 6), mats.armor, `MOD_SPDR_CHEL_${side}`);
        chelicera.position.set(offX, offY, offZ);
        chelicera.rotation.set(0.28, 0, sgn * 0.12);
        fBone.add(chelicera);
        const fang = makePartMesh(new THREE.ConeGeometry(0.019 * sc, 0.13 * sc, 5), mats.ruby, `MOD_SPDR_FANG_${side}`);
        fang.rotation.set(Math.PI - 0.18, 0, -sgn * 0.24);
        fang.position.set(offX - sgn * 0.015 * sc, offY - 0.11 * sc, offZ + 0.02 * sc);
        fBone.add(fang);
      }
      return;
    }
    if (headId === 'scarab_stag_head') {
      // Real Scarabaeidae head: broad beveled clypeus shovel plate, compound eyes, lamellate fan-club antennae & forked rhino horn
      const helm = makePartMesh(new THREE.DodecahedronGeometry(0.18 * sc, 1), mats.armor, 'MOD_BUG_HELM');
      helm.scale.set(1.28, 0.80, 1.15);
      helm.position.set(0, 0.02 * sc, 0.04 * sc);
      hRoot.add(helm);
      // Serrated clypeus digging shovel plate projecting over the mouthparts
      const clypeus = makePartMesh(new THREE.CylinderGeometry(0.18 * sc, 0.21 * sc, 0.042 * sc, 6), mats.gold, 'MOD_BUG_CLYPEUS_PLATE');
      clypeus.scale.set(1.15, 1.0, 0.92);
      clypeus.position.set(0, 0.01 * sc, 0.19 * sc);
      hRoot.add(clypeus);
      // Giant central forked golden rhinoceros/scarab horn curving forward & upward
      const hornCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.05 * sc, 0.14 * sc),
        new THREE.Vector3(0, 0.12 * sc, 0.34 * sc),
        new THREE.Vector3(0, 0.29 * sc, 0.44 * sc),
        new THREE.Vector3(0, 0.44 * sc, 0.36 * sc)
      ]);
      hRoot.add(makePartMesh(new THREE.TubeGeometry(hornCurve, 12, 0.034 * sc, 7, false), mats.gold, 'MOD_BUG_RHINO_HORN'));
      for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
        const fork = makePartMesh(new THREE.ConeGeometry(0.022 * sc, 0.16 * sc, 5), mats.gold, `MOD_BUG_HORN_FORK_${side}`);
        fork.position.set(sgn * 0.060 * sc, 0.46 * sc, 0.36 * sc);
        fork.rotation.set(-0.22, 0, -sgn * 0.56);
        hRoot.add(fork);
        const eye = makePartMesh(new THREE.SphereGeometry(0.034 * sc, 8, 6), mats.glow, `MOD_BUG_EYE_${side}`, { forceGlyph: '@' });
        eye.position.set(sgn * 0.155 * sc, 0.038 * sc, 0.115 * sc);
        hRoot.add(eye);
        // Lamellate fan-club scarab antennae (iconic Scarabaeidae 3-blade fan tips!)
        const antCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(sgn * 0.12 * sc, 0.01 * sc, 0.15 * sc),
          new THREE.Vector3(sgn * 0.22 * sc, 0.02 * sc, 0.24 * sc),
          new THREE.Vector3(sgn * 0.28 * sc, 0.03 * sc, 0.22 * sc)
        ]);
        hRoot.add(makePartMesh(new THREE.TubeGeometry(antCurve, 6, 0.010 * sc, 5, false), mats.darkArmor, `MOD_BUG_ANTENNA_${side}`));
        for (let lam = 0; lam < 3; lam++) {
          const fan = makePartMesh(new THREE.BoxGeometry(0.055 * sc, 0.014 * sc, 0.020 * sc), mats.gold, `MOD_BUG_LAMELLA_${side}_${lam}`);
          fan.position.set(sgn * (0.29 + lam * 0.018) * sc, (0.032 + (lam - 1) * 0.014) * sc, (0.235 - lam * 0.016) * sc);
          fan.rotation.y = -sgn * (0.35 + lam * 0.16);
          hRoot.add(fan);
        }
        const mBone = rig.bones[`mandible_${side}`] || hRoot;
        const mOffX = rig.bones[`mandible_${side}`] ? 0 : sgn * 0.11 * sc;
        const mOffY = rig.bones[`mandible_${side}`] ? 0 : -0.04 * sc;
        const mOffZ = rig.bones[`mandible_${side}`] ? 0 : 0.16 * sc;
        const mCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(mOffX, mOffY, mOffZ),
          new THREE.Vector3(mOffX + sgn * 0.11 * sc, mOffY - 0.01 * sc, mOffZ + 0.15 * sc),
          new THREE.Vector3(mOffX + sgn * 0.03 * sc, mOffY + 0.02 * sc, mOffZ + 0.27 * sc)
        ]);
        mBone.add(makePartMesh(new THREE.TubeGeometry(mCurve, 10, 0.024 * sc, 6, false), mats.metal, `MOD_BUG_MANDIBLE_${side}`));
        const tooth = makePartMesh(new THREE.ConeGeometry(0.016 * sc, 0.068 * sc, 4), mats.gold, `MOD_BUG_MAND_TOOTH_${side}`);
        tooth.position.set(mOffX + sgn * 0.072 * sc, mOffY, mOffZ + 0.18 * sc);
        tooth.rotation.z = sgn * Math.PI * 0.5;
        mBone.add(tooth);
      }
      return;
    }
  }
  if (headId === 'quad_drake_skull' || headId === 'quad_hound_skull') {
    const isDrake = headId === 'quad_drake_skull';
    const sc = headScale;
    const headRoot = new THREE.Group();
    if (!rig.isQuadruped) headRoot.rotation.y = -Math.PI * 0.5;
    grp.add(headRoot);
    const cranium = makePartMesh(new THREE.DodecahedronGeometry(0.165 * sc, 0), isDrake ? mats.darkArmor : mats.cloth, `MOD_QUAD_SKULL_${isDrake ? 'DRAKE' : 'HOUND'}`);
    cranium.scale.set(1.32, 0.92, 0.94);
    cranium.position.set(0.08 * sc, 0.04 * sc, 0);
    headRoot.add(cranium);
    const snout = makePartMesh(new THREE.CylinderGeometry(0.056 * sc, 0.105 * sc, 0.28 * sc, 6), isDrake ? mats.armor : mats.darkCloth, 'MOD_QUAD_SNOUT');
    snout.rotation.z = -Math.PI * 0.5;
    snout.scale.set(1.0, 1.0, 0.86);
    snout.position.set(0.24 * sc, 0.01 * sc, 0);
    headRoot.add(snout);
    const jawBone = rig.bones.jawPivot || headRoot;
    const jaw = makePartMesh(new THREE.BoxGeometry(0.22 * sc, 0.056 * sc, 0.11 * sc), mats.darkArmor, 'MOD_QUAD_LOWER_JAW');
    jaw.position.set(rig.bones.jawPivot ? 0.12 * sc : 0.21 * sc, rig.bones.jawPivot ? 0 : -0.07 * sc, 0);
    jawBone.add(jaw);
    for (const sgn of [-1, 1]) {
      const fang = makePartMesh(new THREE.ConeGeometry(0.018 * sc, 0.068 * sc, 4), mats.ivory, `MOD_QUAD_FANG_${sgn < 0 ? 'R' : 'L'}`);
      fang.rotation.x = Math.PI;
      fang.position.set(0.32 * sc, -0.025 * sc, sgn * 0.042 * sc);
      headRoot.add(fang);
      const eye = makePartMesh(new THREE.OctahedronGeometry(0.028 * sc, 0), mats.glow, `MOD_QUAD_EYE_${sgn < 0 ? 'R' : 'L'}`, { forceGlyph: '@' });
      eye.scale.set(1.4, 0.72, 0.65);
      eye.position.set(0.15 * sc, 0.055 * sc, sgn * 0.088 * sc);
      headRoot.add(eye);
      const ear = makePartMesh(new THREE.ConeGeometry(isDrake ? 0.036 * sc : 0.045 * sc, isDrake ? 0.24 * sc : 0.16 * sc, 5), isDrake ? mats.gold : mats.metal, `MOD_QUAD_EAR_${sgn < 0 ? 'R' : 'L'}`);
      ear.rotation.z = isDrake ? 1.10 : 0.55;
      ear.rotation.x = -sgn * 0.28;
      ear.position.set(-0.04 * sc, 0.15 * sc, sgn * 0.085 * sc);
      headRoot.add(ear);
    }
    return;
  }
  if (rig.isQuadruped) {
    grp.rotation.y = Math.PI * 0.5;
    grp.position.set(0.14, 0.02, 0);
  }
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
    // Monolithic Fractured Stone Visage — ZERO Smiley Face, interlocking jagged rock shards & fierce slanted ember slits!
    const sc = headScale / 0.92;
    const headCrag = makePartMesh(new THREE.DodecahedronGeometry(0.155 * sc, 0), mats.darkCloth, 'MOD_GARG_SUNKEN_HEAD');
    headCrag.scale.set(1.04, 1.04, 0.96);
    headCrag.position.set(0, 0.08 * sc, 0.05 * sc);
    grp.add(headCrag);
    const browKey = makePartMesh(new THREE.OctahedronGeometry(0.095 * sc, 0), mats.armor, 'MOD_GARG_BROW_KEYSTONE');
    browKey.scale.set(1.42, 0.60, 1.02);
    browKey.position.set(0, 0.155 * sc, 0.13 * sc);
    grp.add(browKey);
    const crownSpire = makePartMesh(new THREE.OctahedronGeometry(0.085 * sc, 0), mats.darkArmor, 'MOD_GARG_CROWN_SPIRE');
    crownSpire.scale.set(0.95, 1.25, 0.85);
    crownSpire.position.set(0, 0.23 * sc, 0.04 * sc);
    grp.add(crownSpire);
    const eyeHollow = makePartMesh(new THREE.BoxGeometry(0.145 * sc, 0.028 * sc, 0.06 * sc), mats.darkCloth, 'MOD_GARG_EYE_CREVICE');
    eyeHollow.position.set(0, 0.085 * sc, 0.15 * sc);
    grp.add(eyeHollow);
    const chinCrag = makePartMesh(new THREE.OctahedronGeometry(0.088 * sc, 0), mats.armor, 'MOD_GARG_CHIN_CRAG');
    chinCrag.scale.set(0.95, 1.10, 0.88);
    chinCrag.position.set(0, -0.005 * sc, 0.12 * sc);
    grp.add(chinCrag);
    for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
      const browWing = makePartMesh(new THREE.DodecahedronGeometry(0.085 * sc, 0), mats.armor, `MOD_GARG_BROW_W_${side}`);
      browWing.scale.set(1.2, 0.56, 0.9);
      browWing.position.set(sgn * 0.095 * sc, 0.138 * sc, 0.12 * sc);
      browWing.rotation.z = sgn * 0.34;
      grp.add(browWing);
      const eyeSlit = makePartMesh(new THREE.BoxGeometry(0.056 * sc, 0.017 * sc, 0.04 * sc), mats.glow, `MOD_GARG_EYE_${side}`, { forceGlyph: '=' });
      eyeSlit.position.set(sgn * 0.052 * sc, 0.086 * sc, 0.180 * sc);
      eyeSlit.rotation.z = sgn * 0.26;
      grp.add(eyeSlit);
      const cheek = makePartMesh(new THREE.DodecahedronGeometry(0.090 * sc, 0), mats.darkArmor, `MOD_GARG_CHEEK_${side}`);
      cheek.scale.set(0.84, 1.15, 0.95);
      cheek.position.set(sgn * 0.11 * sc, 0.055 * sc, 0.095 * sc);
      grp.add(cheek);
      const peb = makePartMesh(new THREE.OctahedronGeometry(0.036 * sc, 0), mats.armor, `MOD_GARG_CROWN_PEBBLE_${side}`);
      peb.position.set(sgn * 0.19 * sc, 0.23 * sc, 0.03 * sc);
      grp.add(peb);
    }
  } else if (headId === 'dread_tvisor_helm') {
    const sc = headScale / 0.92;
    const dome = makePartMesh(new THREE.SphereGeometry(0.195 * sc, 12, 10), mats.armor, 'MOD_DREAD_DOME');
    dome.scale.set(1.04, 1.08, 1.12);
    dome.position.set(0, 0.14 * sc, 0.02 * sc);
    grp.add(dome);
    const chin = makePartMesh(new THREE.BoxGeometry(0.22 * sc, 0.11 * sc, 0.20 * sc), mats.skin, 'MOD_DREAD_CHIN');
    chin.position.set(0, 0.05 * sc, 0.08 * sc);
    grp.add(chin);
    const visorH = makePartMesh(new THREE.BoxGeometry(0.21 * sc, 0.044 * sc, 0.06 * sc), mats.metal, 'MOD_DREAD_VISOR_H', { forceGlyph: '=' });
    visorH.position.set(0, 0.165 * sc, 0.195 * sc);
    grp.add(visorH);
    const visorV = makePartMesh(new THREE.BoxGeometry(0.046 * sc, 0.12 * sc, 0.065 * sc), mats.glow, 'MOD_DREAD_VISOR_V', { forceGlyph: '|' });
    visorV.position.set(0, 0.125 * sc, 0.200 * sc);
    grp.add(visorV);
    const crest = makePartMesh(
      createExtrudedGeo([[-0.03 * sc, 0], [0.03 * sc, 0], [0.022 * sc, 0.16 * sc], [0, 0.22 * sc], [-0.022 * sc, 0.16 * sc]], 0.28 * sc, 0.005),
      mats.gold, 'MOD_DREAD_HELM_CREST'
    );
    crest.position.set(0, 0.24 * sc, -0.12 * sc);
    grp.add(crest);
    for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
      const ear = makePartMesh(new THREE.CylinderGeometry(0.062 * sc, 0.062 * sc, 0.055 * sc, 10), mats.gold, `MOD_DREAD_EAR_${side}`);
      ear.rotation.z = Math.PI * 0.5;
      ear.position.set(sgn * 0.195 * sc, 0.14 * sc, 0.01 * sc);
      grp.add(ear);
      const gem = makePartMesh(new THREE.SphereGeometry(0.028 * sc, 6, 5), mats.hair, `MOD_DREAD_EAR_GEM_${side}`, { forceGlyph: '@' });
      gem.position.set(sgn * 0.225 * sc, 0.14 * sc, 0.01 * sc);
      grp.add(gem);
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
    const skull = makePartMesh(new THREE.DodecahedronGeometry(0.165 * sc, 0), mats.armor, 'MOD_THORN_SKULL');
    skull.scale.set(0.92, 1.18, 1.02);
    skull.position.set(0, 0.14 * sc, 0.02 * sc);
    grp.add(skull);
    const jaw = makePartMesh(new THREE.BoxGeometry(0.13 * sc, 0.09 * sc, 0.15 * sc), mats.darkCloth, 'MOD_THORN_JAW');
    jaw.position.set(0, 0.03 * sc, 0.06 * sc);
    grp.add(jaw);
    for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
      const eye = makePartMesh(new THREE.SphereGeometry(0.026 * sc, 7, 5), mats.glow, `MOD_THORN_EYE_${side}`, { forceGlyph: '@' });
      eye.position.set(sgn * 0.062 * sc, 0.155 * sc, 0.168 * sc);
      grp.add(eye);
      const beam = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sgn * 0.10 * sc, 0.24 * sc, -0.02 * sc),
        new THREE.Vector3(sgn * 0.36 * sc, 0.44 * sc, -0.04 * sc),
        new THREE.Vector3(sgn * 0.54 * sc, 0.68 * sc, 0.02 * sc),
        new THREE.Vector3(sgn * 0.42 * sc, 0.88 * sc, 0.08 * sc)
      ]);
      grp.add(makePartMesh(new THREE.TubeGeometry(beam, 12, 0.030 * sc, 6, false), mats.metal, `MOD_THORN_ANTLER_${side}`));
      const tine = makePartMesh(new THREE.ConeGeometry(0.026 * sc, 0.24 * sc, 5), mats.metal, `MOD_THORN_TINE_${side}_0`);
      tine.position.set(sgn * 0.46 * sc, 0.56 * sc, 0.05 * sc);
      tine.rotation.z = -sgn * 0.62;
      tine.rotation.x = 0.24;
      grp.add(tine);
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
    const bearHead = makePartMesh(
      createExtrudedGeo([[-0.22 * sc, 0.20 * sc], [0, 0.26 * sc], [0.22 * sc, 0.20 * sc], [0.26 * sc, -0.02 * sc], [0.16 * sc, -0.16 * sc], [-0.16 * sc, -0.16 * sc], [-0.26 * sc, -0.02 * sc]], 0.34 * sc, 0.018 * sc),
      mats.cloth, 'MOD_BEAR_HEAD'
    );
    bearHead.position.set(0, 0.14 * sc, 0.05 * sc);
    grp.add(bearHead);
    const muzzle = makePartMesh(
      createExtrudedGeo([[-0.11 * sc, 0.08 * sc], [0.11 * sc, 0.08 * sc], [0.09 * sc, -0.08 * sc], [-0.09 * sc, -0.08 * sc]], 0.24 * sc, 0.012 * sc),
      mats.skin, 'MOD_BEAR_MUZZLE'
    );
    muzzle.position.set(0, 0.07 * sc, 0.22 * sc);
    grp.add(muzzle);
    const jaw = makePartMesh(new THREE.BoxGeometry(0.21 * sc, 0.085 * sc, 0.20 * sc), mats.skin, 'MOD_BEAR_JAW');
    jaw.position.set(0, -0.03 * sc, 0.21 * sc);
    grp.add(jaw);
    const nose = makePartMesh(new THREE.OctahedronGeometry(0.054 * sc, 0), mats.darkCloth, 'MOD_BEAR_NOSE');
    nose.scale.set(1.25, 0.85, 0.95);
    nose.position.set(0, 0.135 * sc, 0.35 * sc);
    grp.add(nose);
    const helmCrest = makePartMesh(
      createExtrudedGeo([[-0.24 * sc, 0.06 * sc], [0, 0.14 * sc], [0.24 * sc, 0.06 * sc], [0.22 * sc, -0.04 * sc], [0, 0.02 * sc], [-0.22 * sc, -0.04 * sc]], 0.26 * sc, 0.012 * sc),
      mats.redArmor, 'MOD_BEAR_DRAGON_BAND'
    );
    helmCrest.position.set(0, 0.28 * sc, 0.11 * sc);
    grp.add(helmCrest);
    for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
      const ear = makePartMesh(
        createExtrudedGeo([[0, 0], [sgn * 0.11 * sc, 0.14 * sc], [sgn * 0.14 * sc, -0.02 * sc]], 0.065 * sc, 0.008 * sc),
        mats.cloth, `MOD_BEAR_EAR_${side}`
      );
      ear.position.set(sgn * 0.16 * sc, 0.29 * sc, -0.02 * sc);
      grp.add(ear);
      const cheekTuft = makePartMesh(new THREE.ConeGeometry(0.062 * sc, 0.18 * sc, 4), mats.cloth, `MOD_BEAR_CHEEK_TUFT_${side}`);
      cheekTuft.position.set(sgn * 0.25 * sc, 0.03 * sc, 0.08 * sc);
      cheekTuft.rotation.z = -sgn * 1.15;
      grp.add(cheekTuft);
      const helmHorn = makePartMesh(new THREE.ConeGeometry(0.038 * sc, 0.18 * sc, 4), mats.gold, `MOD_BEAR_HELM_HORN_${side}`);
      helmHorn.position.set(sgn * 0.19 * sc, 0.32 * sc, 0.14 * sc);
      helmHorn.rotation.set(0.35, 0, -sgn * 0.55);
      grp.add(helmHorn);
      const brow = makePartMesh(new THREE.BoxGeometry(0.13 * sc, 0.044 * sc, 0.095 * sc), mats.redArmor, `MOD_BEAR_BROW_${side}`);
      brow.position.set(sgn * 0.098 * sc, 0.225 * sc, 0.245 * sc);
      brow.rotation.z = sgn * 0.32;
      grp.add(brow);
      const eye = makePartMesh(new THREE.OctahedronGeometry(0.030 * sc, 0), mats.glow, `MOD_BEAR_EYE_${side}`, { forceGlyph: '@' });
      eye.scale.set(1.3, 0.72, 0.9);
      eye.position.set(sgn * 0.096 * sc, 0.185 * sc, 0.258 * sc);
      grp.add(eye);
      const fang = makePartMesh(new THREE.ConeGeometry(0.022 * sc, 0.082 * sc, 4), mats.ivory, `MOD_BEAR_FANG_${side}`);
      fang.rotation.x = Math.PI;
      fang.position.set(sgn * 0.072 * sc, 0.030 * sc, 0.325 * sc);
      grp.add(fang);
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
  if (isCanonicalPartId(hairId)) {
    attachCanonicalPartToRig(rig, hairId, mats, tracker);
    return;
  }
  const sc = headScale / 0.80;
  const headGrp = makeSlotGroup(rig.bones.head, 'slot_hair_head', 0, tracker);
  const rootGrp = makeSlotGroup(rig.bones.hair_root, 'slot_hair_root', 0, tracker);
  if (rig.isQuadruped) {
    headGrp.rotation.y = Math.PI * 0.5;
    headGrp.position.set(0.12, 0.02, 0);
    rootGrp.rotation.y = Math.PI * 0.5;
  }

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
    const backCap = makePartMesh(new THREE.SphereGeometry(0.136 * s2, 12, 10, Math.PI * 0.86, Math.PI * 1.28, 0, Math.PI * 0.96), mats.hair, 'MOD_ISOKA_HAIR_BACK', { partLayer: 'HAIR' });
    backCap.scale.set(1.12, 1.30, 1.28);
    backCap.position.set(0, 0.145 * s2, -0.024 * s2);
    headGrp.add(backCap);

    const crownCap = makePartMesh(new THREE.SphereGeometry(0.148 * s2, 12, 9, 0, Math.PI * 2, 0, Math.PI * 0.58), mats.hair, 'MOD_ISOKA_HAIR_CROWN', { partLayer: 'HAIR' });
    crownCap.scale.set(1.06, 1.48, 1.38);
    crownCap.rotation.x = -0.26;
    crownCap.position.set(0, 0.205 * s2, -0.032 * s2);
    headGrp.add(crownCap);

    for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
      const sideGeo = new THREE.ConeGeometry(0.064 * s2, 0.30 * s2, 6);
      sideGeo.rotateX(-Math.PI * 0.24);
      const sideLock = makePartMesh(sideGeo, mats.hair, `MOD_ISOKA_TEMPLE_${side}`, { partLayer: 'HAIR' });
      sideLock.position.set(sgn * 0.108 * s2, 0.215 * s2, -0.025 * s2);
      sideLock.rotation.z = -sgn * 0.42;
      headGrp.add(sideLock);
    }

    for (let i = 0; i < 5; i++) {
      const u = (i - 2) * 0.058 * s2;
      const spikeGeo = new THREE.ConeGeometry((0.072 - Math.abs(i - 2) * 0.008) * s2, (0.40 - Math.abs(i - 2) * 0.032) * s2, 6);
      spikeGeo.rotateX(-Math.PI * 0.19);
      const sp = makePartMesh(spikeGeo, mats.hair, `MOD_ISOKA_SPIKE_${i}`, { partLayer: 'HAIR' });
      sp.position.set(u + 0.022 * s2, (0.295 + (2 - Math.abs(i - 2)) * 0.026) * s2, -0.042 * s2);
      sp.rotation.z = -u * 1.25 - 0.14;
      headGrp.add(sp);

      const midGeo = new THREE.ConeGeometry((0.070 - Math.abs(i - 2) * 0.008) * s2, (0.36 - Math.abs(i - 2) * 0.028) * s2, 6);
      midGeo.rotateX(-Math.PI * 0.28);
      const midSp = makePartMesh(midGeo, mats.hair, `MOD_ISOKA_MID_SPIKE_${i}`, { partLayer: 'HAIR' });
      midSp.position.set(u * 0.92 + 0.015 * s2, (0.258 + (2 - Math.abs(i - 2)) * 0.020) * s2, -0.105 * s2);
      midSp.rotation.z = -u * 1.05 - 0.10;
      headGrp.add(midSp);
    }
    for (let i = 0; i < 3; i++) {
      const u = (i - 1) * 0.068 * s2;
      const rearGeo = new THREE.ConeGeometry(0.074 * s2, 0.32 * s2, 6);
      rearGeo.rotateX(-Math.PI * 0.38);
      const rearSp = makePartMesh(rearGeo, mats.hair, `MOD_ISOKA_REAR_CREST_${i}`, { partLayer: 'HAIR' });
      rearSp.position.set(u, 0.205 * s2, -0.155 * s2);
      rearSp.rotation.z = -u * 0.85;
      headGrp.add(rearSp);

      const napeGeo = new THREE.ConeGeometry(0.062 * s2, 0.24 * s2, 6);
      napeGeo.rotateX(Math.PI * 0.78);
      const nape = makePartMesh(napeGeo, mats.hair, `MOD_ISOKA_NAPE_${i}`, { partLayer: 'HAIR' });
      nape.position.set(u, 0.095 * s2, -0.152 * s2);
      nape.rotation.z = u * 0.95;
      headGrp.add(nape);
    }
    const sweepBack = makePartMesh(createCurvedPanelGeo((v) => 0.28 * (1 - v * 0.56), (v) => -0.02 - v * 0.24, (v) => 0.05 + v * 0.12, 0.30, 6, 4, 0.055), mats.hair, 'MOD_ISOKA_HAIR_SWEEP', { partLayer: 'HAIR' });
    sweepBack.position.set(0, 0.09, -0.03);
    rootGrp.add(sweepBack);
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
  } else if (hairId === 'vespa_golden_curls') {
    const makeSpiralCurl = (len, tubeR, coilR, turns, ph, sgn, segs = 16) => {
      const pts = [];
      for (let i = 0; i <= segs; i++) {
        const t = i / segs;
        const a = ph + t * Math.PI * 2 * turns * sgn;
        const env = 0.46 + 0.54 * Math.sin(Math.min(1, t * 1.15) * Math.PI * 0.85);
        pts.push(new THREE.Vector3(Math.cos(a) * coilR * env * sc, -t * len * sc, Math.sin(a) * coilR * env * sc - t * 0.06 * sc));
      }
      return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), segs, tubeR * sc, 6, false);
    };
    const crownCap = makePartMesh(new THREE.SphereGeometry(0.184 * sc, 12, 10), mats.hair, 'MOD_VESPA_HAIR_CAP', { partLayer: 'HAIR' });
    crownCap.scale.set(1.22, 1.10, 1.24);
    crownCap.position.set(0, 0.16 * sc, -0.036 * sc);
    headGrp.add(crownCap);
    for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
      const puff = makePartMesh(new THREE.SphereGeometry(0.104 * sc, 8, 6), mats.hair, `MOD_VESPA_BANG_${side}`, { partLayer: 'HAIR' });
      puff.scale.set(1.12, 1.16, 0.94);
      puff.position.set(sgn * 0.132 * sc, 0.212 * sc, 0.062 * sc);
      headGrp.add(puff);
      const puff2 = makePartMesh(new THREE.SphereGeometry(0.088 * sc, 8, 6), mats.hairDeep, `MOD_VESPA_BANG2_${side}`, { partLayer: 'HAIR' });
      puff2.position.set(sgn * 0.162 * sc, 0.180 * sc, 0.014 * sc);
      headGrp.add(puff2);
      const frontCurl = makePartMesh(makeSpiralCurl(0.49, 0.045, 0.048, 3.0, sgn > 0 ? 0.3 : 1.9, sgn, 16), mats.gold, `MOD_VESPA_CURL_FRONT_${side}`, { partLayer: 'HAIR' });
      frontCurl.position.set(sgn * 0.155 * sc, 0.145 * sc, 0.056 * sc);
      frontCurl.rotation.set(-0.08, 0, sgn * 0.20);
      headGrp.add(frontCurl);
      const sideCurl = makePartMesh(makeSpiralCurl(0.58, 0.050, 0.054, 3.2, sgn > 0 ? 1.2 : 2.8, sgn, 16), mats.hairDeep, `MOD_VESPA_CURL_SIDE_${side}`, { partLayer: 'HAIR' });
      sideCurl.position.set(sgn * 0.195 * sc, 0.118 * sc, -0.02 * sc);
      sideCurl.rotation.set(0.08, 0, sgn * 0.28);
      headGrp.add(sideCurl);
      const outerCurl = makePartMesh(makeSpiralCurl(0.50, 0.044, 0.048, 2.8, sgn > 0 ? 2.4 : 0.7, sgn, 14), mats.hair, `MOD_VESPA_CURL_OUTER_${side}`, { partLayer: 'HAIR' });
      outerCurl.position.set(sgn * 0.228 * sc, 0.095 * sc, -0.07 * sc);
      outerCurl.rotation.set(0.14, 0, sgn * 0.34);
      headGrp.add(outerCurl);
    }
    const backSpecs = [
      { x:  0.00, len: 0.72, r: 0.058, ph: 0.2, sgn:  1, mat: mats.hair },
      { x:  0.09, len: 0.68, r: 0.054, ph: 1.4, sgn:  1, mat: mats.hairDeep },
      { x: -0.09, len: 0.68, r: 0.054, ph: 2.6, sgn: -1, mat: mats.hairDeep },
      { x:  0.17, len: 0.62, r: 0.050, ph: 0.9, sgn:  1, mat: mats.gold },
      { x: -0.17, len: 0.62, r: 0.050, ph: 3.1, sgn: -1, mat: mats.gold },
      { x:  0.25, len: 0.54, r: 0.046, ph: 2.0, sgn:  1, mat: mats.hair },
      { x: -0.25, len: 0.54, r: 0.046, ph: 4.1, sgn: -1, mat: mats.hair }
    ];
    for (let i = 0; i < backSpecs.length; i++) {
      const c = backSpecs[i];
      const curl = makePartMesh(makeSpiralCurl(c.len, c.r, c.r * 1.12, 3.2, c.ph, c.sgn, 16), c.mat, `MOD_VESPA_CURL_BACK_${i}`, { partLayer: 'HAIR' });
      curl.position.set(c.x * sc, 0.04 * sc, -0.04 * sc);
      curl.rotation.set(0.18, 0, c.sgn * Math.abs(c.x) * 0.72);
      rootGrp.add(curl);
    }
    const midGrp = makeSlotGroup(rig.bones.hair_mid, 'slot_hair_mid', 0, tracker);
    for (let i = -2; i <= 2; i++) {
      const mc = makePartMesh(makeSpiralCurl(0.38, 0.046, 0.050, 2.5, i * 1.1 + 0.5, i >= 0 ? 1 : -1, 12), i % 2 === 0 ? mats.hair : mats.hairDeep, `MOD_VESPA_CURL_MID_${i + 2}`, { partLayer: 'HAIR' });
      mc.position.set(i * 0.09 * sc, -0.02 * sc, -0.045 * sc);
      midGrp.add(mc);
    }
  }
}

// 3. HEADGEAR (CROWNS, HATS & HORNS)
function attachHeadgearPart(rig, gearId, mats, headScale, tracker) {
  if (gearId === 'none') return;
  if (isCanonicalPartId(gearId)) {
    attachCanonicalPartToRig(rig, gearId, mats, tracker);
    return;
  }
  const sc = headScale / 0.80;
  const grp = makeSlotGroup(rig.bones.head, 'slot_headgear', 0, tracker);
  if (rig.isQuadruped) {
    grp.rotation.y = Math.PI * 0.5;
    grp.position.set(0.14, -0.04, 0);
  }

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
  if (collarId === 'none') return;
  if (isCanonicalPartId(collarId)) {
    attachCanonicalPartToRig(rig, collarId, mats, tracker);
    return;
  }
  const neckGrp = makeSlotGroup(rig.bones.neck, 'slot_collar_neck', 0, tracker);
  const chestGrp = makeSlotGroup(rig.bones.chest, 'slot_collar_chest', 0, tracker);
  if (rig.isQuadruped) {
    neckGrp.rotation.y = Math.PI * 0.5;
    chestGrp.rotation.y = Math.PI * 0.5;
  }

  // Shared anatomical neck core (humanoid only)
  if (!rig.isQuadruped) {
    neckGrp.add(makePartMesh(createUpwardLatheGeo([[0, 0.054 * sx], [0.55, 0.044 * sx], [1, 0.048 * sx]], 0.15, 10), mats.skin, 'MOD_NECK_CORE'));
  }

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
  if (torsoId === 'none') return;
  if (isCanonicalPartId(torsoId)) {
    attachCanonicalPartToRig(rig, torsoId, mats, tracker);
    return;
  }
  const pelvGrp = makeSlotGroup(rig.bones.pelvis, 'slot_torso_pelvis', 0, tracker);
  const spineGrp = makeSlotGroup(rig.bones.spine, 'slot_torso_spine', 0, tracker);
  const chestGrp = makeSlotGroup(rig.bones.chest, 'slot_torso_chest', 0, tracker);
  const wx = sx * waistMul;

  if (torsoId === 'hornet_banded_thorax' || torsoId === 'spider_cephalothorax_sac' || torsoId === 'scarab_elytra_carapace') {
    if (rig.isQuadruped) {
      pelvGrp.rotation.y = Math.PI * 0.5;
      chestGrp.rotation.y = Math.PI * 0.5;
    }
    if (torsoId === 'hornet_banded_thorax') {
      const thorax = makePartMesh(new THREE.SphereGeometry(0.24 * sx, 12, 10), mats.armor, 'MOD_FLY_THORAX');
      thorax.scale.set(0.92, 1.06, 1.32 * sz);
      thorax.position.set(0, 0.06 * sy, 0.02 * sz);
      chestGrp.add(thorax);
      const dorsalHump = makePartMesh(new THREE.DodecahedronGeometry(0.18 * sx, 1), mats.darkArmor, 'MOD_FLY_DORSAL_HUMP');
      dorsalHump.scale.set(1.06, 0.78, 1.24 * sz);
      dorsalHump.position.set(0, 0.18 * sy, -0.02 * sz);
      chestGrp.add(dorsalHump);
      for (let r = 0; r < 3; r++) {
        const band = makePartMesh(new THREE.TorusGeometry((0.18 - r * 0.02) * sx, 0.024, 6, 12), r === 1 ? mats.gold : mats.armor, `MOD_FLY_THORAX_BAND_${r}`);
        band.rotation.x = Math.PI * 0.42;
        band.position.set(0, (0.14 - r * 0.09) * sy, (0.04 - r * 0.04) * sz);
        chestGrp.add(band);
      }
      const keel = makePartMesh(new THREE.ConeGeometry(0.11 * sx, 0.28 * sy, 6), mats.gold, 'MOD_FLY_STERNUM');
      keel.rotation.x = Math.PI * 0.85;
      keel.position.set(0, -0.06 * sy, 0.14 * sz);
      chestGrp.add(keel);
      const petiole = makePartMesh(new THREE.CylinderGeometry(0.065 * wx, 0.088 * wx, 0.22 * sy, 8), mats.darkArmor, 'MOD_FLY_PETIOLE');
      petiole.rotation.x = 0.45;
      petiole.position.set(0, -0.08 * sy, -0.10 * sz);
      pelvGrp.add(petiole);
      for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
        const wingPlate = makePartMesh(new THREE.BoxGeometry(0.10 * sx, 0.12 * sy, 0.16 * sz), mats.gold, `MOD_FLY_WING_MOUNT_${side}`);
        wingPlate.position.set(sgn * 0.16 * sx, 0.15 * sy, -0.05 * sz);
        chestGrp.add(wingPlate);
      }
      return;
    }
    if (torsoId === 'spider_cephalothorax_sac') {
      // Anatomically distinct 2-tagmata spider prosoma + narrow waist pedicel bridging to abdomen
      const prosoma = makePartMesh(new THREE.DodecahedronGeometry(0.26 * sx, 1), mats.darkArmor, 'MOD_SPDR_PROSOMA');
      prosoma.scale.set(1.12, 0.62, 1.28 * sz);
      prosoma.position.set(0, 0.04 * sy, 0.02 * sz);
      chestGrp.add(prosoma);
      const carapace = makePartMesh(new THREE.SphereGeometry(0.22 * sx, 12, 8), mats.armor, 'MOD_SPDR_CARAPACE');
      carapace.scale.set(1.08, 0.52, 1.20 * sz);
      carapace.position.set(0, 0.11 * sy, 0.02 * sz);
      chestGrp.add(carapace);
      // Narrow waist pedicel clearly separating cephalothorax from bulbous abdomen
      const pedicel = makePartMesh(new THREE.CylinderGeometry(0.075 * wx, 0.085 * wx, 0.20 * sz, 8), mats.darkCloth, 'MOD_SPDR_PEDICEL');
      pedicel.rotation.x = Math.PI * 0.5;
      pedicel.position.set(0, 0.02 * sy, -0.14 * sz);
      pelvGrp.add(pedicel);
      for (let i = 0; i < 4; i++) {
        const sp = makePartMesh(new THREE.ConeGeometry(0.028 * sx, 0.13 * sy, 5), i % 2 === 0 ? mats.ruby : mats.metal, `MOD_SPDR_SPINE_${i}`);
        sp.position.set(0, 0.20 * sy, (0.15 - i * 0.10) * sz);
        sp.rotation.x = -0.35;
        chestGrp.add(sp);
      }
      const sternum = makePartMesh(new THREE.CylinderGeometry(0.18 * wx, 0.15 * wx, 0.09 * sy, 8), mats.darkCloth, 'MOD_SPDR_STERNUM');
      sternum.position.set(0, -0.07 * sy, 0.06 * sz);
      chestGrp.add(sternum);
      for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
        const flank = makePartMesh(new THREE.BoxGeometry(0.10 * sx, 0.09 * sy, 0.34 * sz), mats.armor, `MOD_SPDR_FLANK_${side}`);
        flank.position.set(sgn * 0.22 * sx, 0.01 * sy, 0.02 * sz);
        chestGrp.add(flank);
      }
      return;
    }
    if (torsoId === 'scarab_elytra_carapace') {
      const pronotum = makePartMesh(new THREE.DodecahedronGeometry(0.32 * sx, 1), mats.armor, 'MOD_BUG_PRONOTUM');
      pronotum.scale.set(1.24, 0.80, 1.18 * sz);
      pronotum.position.set(0, 0.10 * sy, 0.04 * sz);
      chestGrp.add(pronotum);
      const collar = makePartMesh(new THREE.TorusGeometry(0.25 * sx, 0.042, 7, 14), mats.gold, 'MOD_BUG_COLLAR_RING');
      collar.rotation.x = Math.PI * 0.44;
      collar.position.set(0, 0.09 * sy, 0.20 * sz);
      chestGrp.add(collar);
      const ridge = makePartMesh(new THREE.BoxGeometry(0.08 * sx, 0.12 * sy, 0.44 * sz), mats.gold, 'MOD_BUG_DORSAL_RIDGE');
      ridge.position.set(0, 0.26 * sy, 0.02 * sz);
      chestGrp.add(ridge);
      const plastron = makePartMesh(new THREE.BoxGeometry(0.46 * wx, 0.18 * sy, 0.56 * sz), mats.darkArmor, 'MOD_BUG_PLASTRON');
      plastron.position.set(0, -0.08 * sy, -0.04 * sz);
      pelvGrp.add(plastron);
      for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
        const hornGuard = makePartMesh(new THREE.ConeGeometry(0.055 * sx, 0.22 * sy, 5), mats.gold, `MOD_BUG_PRO_SPIKE_${side}`);
        hornGuard.position.set(sgn * 0.30 * sx, 0.18 * sy, 0.14 * sz);
        hornGuard.rotation.set(0.48, 0, -sgn * 0.62);
        chestGrp.add(hornGuard);
        const plate = makePartMesh(new THREE.BoxGeometry(0.14 * sx, 0.16 * sy, 0.34 * sz), mats.darkArmor, `MOD_BUG_FLANK_PLATE_${side}`);
        plate.position.set(sgn * 0.32 * sx, 0.04 * sy, 0.0);
        chestGrp.add(plate);
      }
      return;
    }
  }

  if (torsoId === 'quad_armored_torso' || torsoId === 'quad_muscular_torso') {
    const isArmored = torsoId === 'quad_armored_torso';
    if (!rig.isQuadruped) {
      pelvGrp.rotation.y = -Math.PI * 0.5;
      chestGrp.rotation.y = -Math.PI * 0.5;
    }
    const loin = makePartMesh(new THREE.CylinderGeometry(0.19 * wx, 0.15 * wx, 0.48 * sy, 10), isArmored ? mats.darkArmor : mats.darkCloth, 'MOD_QUAD_LOIN');
    loin.rotation.z = Math.PI * 0.5;
    loin.scale.set(0.95, 1.0, 0.86 * sz);
    loin.position.set(0.18 * sy, 0.02, 0);
    pelvGrp.add(loin);
    const ribcage = makePartMesh(createUpwardLatheGeo([[0, 0.17 * sx], [0.45, 0.27 * sx], [0.85, 0.24 * sx], [1, 0.15 * sx]], 0.56 * sy, 12, 1.0, 0.82 * sz), isArmored ? mats.armor : mats.cloth, `MOD_QUAD_RIBCAGE_${isArmored ? 'ARMOR' : 'BEAST'}`);
    ribcage.rotation.z = -Math.PI * 0.5;
    ribcage.position.set(-0.22 * sy, 0.0, 0);
    chestGrp.add(ribcage);
    const ridgeCount = isArmored ? 4 : 5;
    for (let d = 0; d < ridgeCount; d++) {
      const plate = isArmored
        ? makePartMesh(new THREE.BoxGeometry(0.13 * sy, 0.09, 0.24 * sz), d % 2 === 0 ? mats.metal : mats.armor, `MOD_QUAD_DORSAL_PLATE_${d}`)
        : makePartMesh(new THREE.ConeGeometry(0.055 * sx, 0.18 * sy, 5), mats.hair, `MOD_QUAD_DORSAL_TUFT_${d}`);
      plate.position.set((0.18 - d * 0.12) * sy, 0.22 * sx, 0);
      plate.rotation.z = 0.42;
      chestGrp.add(plate);
    }
    return;
  }

  if (rig.isQuadruped) {
    pelvGrp.rotation.y = Math.PI * 0.5;
    spineGrp.rotation.y = Math.PI * 0.5;
    chestGrp.rotation.y = Math.PI * 0.5;
  }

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
    // Sculpted gold-obsidian female bust cuirass with V-chevron hourglass corset waist & pinched petiole!
    const petiole = makePartMesh(createUpwardLatheGeo([[0, 0.072 * wx], [0.42, 0.062 * wx], [0.78, 0.095 * wx], [1, 0.132 * sx]], 0.24 * sy, 14, 1.04, 0.88 * sz), mats.darkCloth, 'MOD_VESPA_PETIOLE');
    petiole.position.set(0, -0.05, 0.0);
    spineGrp.add(petiole);
    for (let i = 0; i < 3; i++) {
      const chev = makePartMesh(new THREE.TorusGeometry((0.088 + i * 0.020) * sx, 0.015, 6, 14), i % 2 === 0 ? mats.gold : mats.chitin, `MOD_VESPA_CORSET_${i}`);
      chev.rotation.x = Math.PI * 0.5 + 0.18;
      chev.scale.set(1.06, 0.88 * sz, 1.0);
      chev.position.set(0, (0.01 + i * 0.055) * sy, 0.02 * sz);
      spineGrp.add(chev);
    }
    const thorax = makePartMesh(createUpwardLatheGeo([[0, 0.125 * sx], [0.32, 0.165 * sx], [0.68, 0.198 * sx], [1, 0.126 * sx]], 0.34 * sy, 14, 1.12, 0.94 * sz), mats.darkCloth, 'MOD_VESPA_THORAX');
    thorax.position.set(0, -0.02, 0.02 * sz);
    chestGrp.add(thorax);
    for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
      const bust = makePartMesh(new THREE.SphereGeometry(0.115 * sx, 12, 10), mats.chitin, `MOD_VESPA_BUST_${side}`);
      bust.scale.set(1.06, 0.94 * sy, 1.08 * sz);
      bust.position.set(sgn * 0.094 * sx, 0.162 * sy, 0.142 * sz);
      chestGrp.add(bust);
      const filigree = makePartMesh(new THREE.TorusGeometry(0.092 * sx, 0.017, 6, 12, Math.PI * 1.15), mats.gold, `MOD_VESPA_BUST_TRIM_${side}`);
      filigree.position.set(sgn * 0.094 * sx, 0.146 * sy, 0.172 * sz);
      filigree.rotation.set(0.32, sgn * 0.25, Math.PI + sgn * 0.18);
      chestGrp.add(filigree);
    }
    const sternum = makePartMesh(new THREE.OctahedronGeometry(0.040 * sx, 0), mats.gold, 'MOD_VESPA_STERNUM');
    sternum.scale.set(0.85, 1.35, 0.65);
    sternum.position.set(0, 0.215 * sy, 0.212 * sz);
    chestGrp.add(sternum);
    const waistTrim = makePartMesh(new THREE.TorusGeometry(0.150 * sx, 0.020, 6, 14), mats.gold, 'MOD_VESPA_WAIST_TRIM');
    waistTrim.rotation.x = Math.PI * 0.5;
    waistTrim.scale.set(1.06, 0.90 * sz, 1.0);
    waistTrim.position.set(0, 0.045 * sy, 0.02 * sz);
    chestGrp.add(waistTrim);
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
    // Coalesced swarm of distinct sentient stone chunks around glowing molten tectonic heart
    const waistR = makePartMesh(new THREE.DodecahedronGeometry(0.25 * wx, 0), mats.darkCloth, 'MOD_GARG_WAIST_ROCK');
    waistR.scale.set(1.16, 0.90, 0.90 * sz);
    waistR.position.set(0, 0.06, 0);
    pelvGrp.add(waistR);
    const spineBridge = makePartMesh(new THREE.DodecahedronGeometry(0.25 * wx, 0), mats.darkArmor, 'MOD_GARG_SPINE_AB');
    spineBridge.scale.set(1.16, 1.32, 0.90 * sz);
    spineBridge.position.set(0, 0.10, 0);
    spineGrp.add(spineBridge);
    const chestCore = makePartMesh(new THREE.DodecahedronGeometry(0.34 * sx, 0), mats.darkCloth, 'MOD_GARG_CHEST_BOULDER');
    chestCore.scale.set(1.22, 0.96, 0.92 * sz);
    chestCore.position.set(0, 0.14 * sy, 0.01);
    chestGrp.add(chestCore);
    const coreHeart = makePartMesh(new THREE.OctahedronGeometry(0.16 * sx, 0), mats.glow, 'MOD_GARG_FISSURE_EMBER', { forceGlyph: '#' });
    coreHeart.scale.set(1.0, 1.25, 0.80 * sz);
    coreHeart.position.set(0, 0.14 * sy, 0.22 * sz);
    chestGrp.add(coreHeart);
    for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
      const pec = makePartMesh(new THREE.DodecahedronGeometry(0.18 * sx, 0), mats.armor, `MOD_GARG_PEC_${side}`);
      pec.scale.set(1.08, 0.86, 0.76 * sz);
      pec.position.set(sgn * 0.21 * sx, 0.19 * sy, 0.21 * sz);
      pec.rotation.set(0.15, sgn * 0.25, -sgn * 0.16);
      chestGrp.add(pec);
      const rib = makePartMesh(new THREE.OctahedronGeometry(0.13 * sx, 0), mats.darkArmor, `MOD_GARG_RIB_${side}`);
      rib.position.set(sgn * 0.15 * sx, 0.04 * sy, 0.22 * sz);
      chestGrp.add(rib);
      const trap = makePartMesh(new THREE.DodecahedronGeometry(0.165 * sx, 0), mats.armor, `MOD_GARG_TRAP_${side}`);
      trap.scale.set(1.12, 0.72, 0.94 * sz);
      trap.position.set(sgn * 0.24 * sx, 0.31 * sy, 0.04);
      chestGrp.add(trap);
      const floatPeb = makePartMesh(new THREE.OctahedronGeometry(0.056 * sx, 0), mats.armor, `MOD_GARG_ORBIT_ROCK_${side}`);
      floatPeb.position.set(sgn * 0.44 * sx, 0.38 * sy, 0.10 * sz);
      chestGrp.add(floatPeb);
    }
    const backCrag = makePartMesh(new THREE.DodecahedronGeometry(0.22 * sx, 0), mats.darkArmor, 'MOD_GARG_BACK_CRAG');
    backCrag.position.set(0, 0.18 * sy, -0.22 * sz);
    chestGrp.add(backCrag);
  } else if (torsoId === 'dread_mech_hull') {
    const pelvPlate = makePartMesh(new THREE.BoxGeometry(0.46 * wx, 0.24 * sy, 0.34 * sz), mats.darkCloth, 'MOD_DREAD_PELVIS');
    pelvPlate.position.set(0, 0.04, 0);
    pelvGrp.add(pelvPlate);
    const abCore = makePartMesh(new THREE.BoxGeometry(0.42 * wx, 0.42 * sy, 0.30 * sz), mats.darkCloth, 'MOD_DREAD_ABDOMEN_CORE');
    abCore.position.set(0, 0.12 * sy, 0.0);
    spineGrp.add(abCore);
    for (let r = 0; r < 3; r++) {
      const abPlate = makePartMesh(new THREE.BoxGeometry(0.46 * wx, 0.08 * sy, 0.33 * sz), r === 1 ? mats.cloth : mats.armor, `MOD_DREAD_AB_PLATE_${r}`);
      abPlate.position.set(0, (0.01 + r * 0.11) * sy, 0.02);
      spineGrp.add(abPlate);
    }
    const hull = makePartMesh(createUpwardLatheGeo([[0, 0.22 * sx], [0.45, 0.32 * sx], [0.85, 0.34 * sx], [1, 0.22 * sx]], 0.44 * sy, 12, 1.18, 0.88 * sz), mats.armor, 'MOD_DREAD_HULL');
    hull.position.set(0, -0.06, 0);
    chestGrp.add(hull);
    const plate = makePartMesh(new THREE.BoxGeometry(0.54 * sx, 0.30 * sy, 0.38 * sz), mats.armor, 'MOD_DREAD_BREASTPLATE');
    plate.position.set(0, 0.16 * sy, 0.04);
    chestGrp.add(plate);
    for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
      const inlay = makePartMesh(new THREE.BoxGeometry(0.18 * sx, 0.20 * sy, 0.08 * sz), mats.cloth, `MOD_DREAD_TEAL_PEC_${side}`);
      inlay.position.set(sgn * 0.18 * sx, 0.16 * sy, 0.21 * sz);
      chestGrp.add(inlay);
      const goldTrim = makePartMesh(new THREE.BoxGeometry(0.19 * sx, 0.032 * sy, 0.09 * sz), mats.gold, `MOD_DREAD_GOLD_PEC_${side}`);
      goldTrim.position.set(sgn * 0.18 * sx, 0.25 * sy, 0.22 * sz);
      chestGrp.add(goldTrim);
    }
    const astrolabe = makePartMesh(new THREE.TorusGeometry(0.105 * sx, 0.020, 7, 16), mats.gold, 'MOD_DREAD_REACTOR_RING');
    astrolabe.position.set(0, 0.16 * sy, 0.25 * sz);
    chestGrp.add(astrolabe);
    const core = makePartMesh(new THREE.OctahedronGeometry(0.068 * sx, 0), mats.glow, 'MOD_DREAD_REACTOR_CORE', { forceGlyph: '@' });
    core.position.set(0, 0.16 * sy, 0.26 * sz);
    chestGrp.add(core);
    const innerHalo = makePartMesh(new THREE.TorusGeometry(0.062 * sx, 0.011, 6, 12), mats.metal, 'MOD_DREAD_REACTOR_HALO', { forceGlyph: '=' });
    innerHalo.position.set(0, 0.16 * sy, 0.275 * sz);
    chestGrp.add(innerHalo);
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
    const abTrunk = makePartMesh(createUpwardLatheGeo([[0, 0.17 * wx], [0.5, 0.12 * wx], [1, 0.15 * sx]], 0.44 * sy, 8), mats.armor, 'MOD_THORN_SPINE_AB');
    abTrunk.position.set(0, -0.06, -0.02);
    spineGrp.add(abTrunk);
    const trunk = makePartMesh(createUpwardLatheGeo([[0, 0.15 * wx], [0.5, 0.12 * wx], [1, 0.16 * sx]], 0.46 * sy, 8), mats.armor, 'MOD_THORN_TRUNK');
    trunk.position.set(0, -0.04, -0.08);
    chestGrp.add(trunk);
    const hollowVoid = makePartMesh(new THREE.CylinderGeometry(0.11 * sx, 0.09 * sx, 0.28 * sy, 8), mats.darkCloth, 'MOD_THORN_HOLLOW');
    hollowVoid.position.set(0, 0.13 * sy, 0.02);
    chestGrp.add(hollowVoid);
    for (let r = 0; r < 5; r++) {
      const ry = (-0.02 + r * 0.082) * sy;
      const rad = (0.16 + r * 0.026) * sx;
      for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
        const ribC = new THREE.CatmullRomCurve3([
          new THREE.Vector3(sgn * 0.06 * sx, ry, -0.10 * sz),
          new THREE.Vector3(sgn * rad, ry - 0.01, 0.02 * sz),
          new THREE.Vector3(sgn * rad * 0.40, ry - 0.03, 0.16 * sz)
        ]);
        chestGrp.add(makePartMesh(new THREE.TubeGeometry(ribC, 8, 0.026, 6, false), mats.metal, `MOD_THORN_RIB_${side}_${r}`));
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
    const waistCore = makePartMesh(
      new THREE.CylinderGeometry(0.24 * wx, 0.26 * wx, 0.28 * sy, 6),
      isRedArmor ? mats.darkCloth : mats.cloth, 'MOD_BEAR_BELLY'
    );
    waistCore.scale.set(1.16, 1.0, 0.84 * sz);
    waistCore.position.set(0, 0.12 * sy, 0.02);
    pelvGrp.add(waistCore);

    for (let row = 0; row < 3; row++) {
      const w = (0.21 + row * 0.028) * sx;
      const abdLame = makePartMesh(
        createExtrudedGeo([[-w, 0.045 * sy], [w, 0.045 * sy], [w * 0.86, -0.048 * sy], [0, -0.072 * sy], [-w * 0.86, -0.048 * sy]], 0.12 * sz, 0.012),
        isRedArmor && row === 1 ? mats.metal : (isRedArmor ? mats.redArmor : mats.armor), `MOD_BEAR_FAULD_${row}`
      );
      abdLame.position.set(0, (0.04 + row * 0.075) * sy, (0.18 + row * 0.014) * sz);
      spineGrp.add(abdLame);
    }

    const chestM = makePartMesh(
      new THREE.CylinderGeometry(0.36 * sx, 0.24 * sx, 0.40 * sy, 6),
      isRedArmor ? mats.redCloth : mats.cloth,
      isRedArmor ? 'MOD_BEAR_RED_SHIRT' : 'MOD_BEAR_CHEST'
    );
    chestM.scale.set(1.20, 1.0, 0.86 * sz);
    chestM.position.set(0, 0.18 * sy, 0.01);
    chestGrp.add(chestM);

    if (isRedArmor) {
      const plate = makePartMesh(
        createExtrudedGeo([[-0.36 * sx, 0.34 * sy], [0.36 * sx, 0.34 * sy], [0.30 * sx, 0.10 * sy], [0.20 * sx, -0.03 * sy], [-0.20 * sx, -0.03 * sy], [-0.30 * sx, 0.10 * sy]], 0.25 * sz, 0.018),
        mats.redArmor, 'MOD_BEAR_RED_CHEST_ARMOR'
      );
      plate.position.set(0, 0.02 * sy, 0.08 * sz);
      plate.rotation.x = 0.08;
      chestGrp.add(plate);
      for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
        const pec = makePartMesh(
          createExtrudedGeo([[0, 0.18 * sy], [sgn * 0.26 * sx, 0.23 * sy], [sgn * 0.30 * sx, 0.06 * sy], [sgn * 0.12 * sx, 0], [0, 0.02 * sy]], 0.065 * sz, 0.010),
          mats.redArmor, `MOD_BEAR_PEC_${side}`
        );
        pec.position.set(sgn * 0.02 * sx, 0.09 * sy, 0.23 * sz);
        pec.rotation.y = -sgn * 0.24;
        chestGrp.add(pec);
      }
      for (let d = 0; d < 3; d++) {
        const dw = (0.36 - d * 0.06) * sx;
        const carapace = makePartMesh(
          createExtrudedGeo([[-dw, 0.13 * sy], [0, 0.20 * sy], [dw, 0.13 * sy], [dw * 0.85, -0.08 * sy], [-dw * 0.85, -0.08 * sy]], 0.12 * sz, 0.014),
          d === 1 ? mats.metal : mats.redArmor, `MOD_BEAR_DORSAL_${d}`
        );
        carapace.position.set(0, (0.18 + d * 0.10) * sy, (-0.18 - d * 0.025) * sz);
        carapace.rotation.x = -0.34 - d * 0.10;
        chestGrp.add(carapace);
      }
      const collarRim = makePartMesh(new THREE.CylinderGeometry(0.26 * sx, 0.21 * sx, 0.10 * sy, 6, 1, true, Math.PI * 0.22, Math.PI * 1.56), mats.redArmor, 'MOD_BEAR_RED_COLLAR');
      collarRim.position.set(0, 0.35 * sy, -0.02);
      chestGrp.add(collarRim);
      for (let i = 0; i < 4; i++) {
        const a = -0.8 + (i / 3) * 1.6;
        const spike = makePartMesh(new THREE.ConeGeometry(0.032, 0.12, 4), mats.gold, `MOD_BEAR_COLLAR_SPIKE_${i}`);
        spike.position.set(Math.sin(a) * 0.24 * sx, 0.41 * sy, -Math.cos(a) * 0.20 * sz);
        spike.rotation.x = -0.38;
        chestGrp.add(spike);
      }
      const crest = makePartMesh(new THREE.CylinderGeometry(0.092, 0.092, 0.048, 6), mats.gold, 'MOD_BEAR_HONEY_CREST');
      crest.rotation.x = Math.PI * 0.5;
      crest.position.set(0, 0.19 * sy, 0.29 * sz);
      chestGrp.add(crest);
    }
    for (const sgn of [-1, 1]) {
      const strap = makePartMesh(new THREE.BoxGeometry(0.075 * sx, 0.54 * sy, 0.40 * sz), mats.darkArmor, `MOD_BEAR_XSTRAP_${sgn > 0 ? 'L' : 'R'}`);
      strap.position.set(0, 0.16 * sy, 0.04);
      strap.rotation.z = sgn * 0.54;
      chestGrp.add(strap);
      const stud = makePartMesh(new THREE.OctahedronGeometry(0.028, 0), mats.gold, `MOD_BEAR_STUD_${sgn > 0 ? 'L' : 'R'}`);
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
  if (shId === 'none') return;
  if (isCanonicalPartId(shId)) {
    attachCanonicalPartToRig(rig, shId, mats, tracker);
    return;
  }
  const chestGrp = makeSlotGroup(rig.bones.chest, 'slot_shoulders_chest', 0, tracker);
  const clavR = makeSlotGroup(rig.bones.clavicle_R, 'slot_shoulders_R', -1, tracker);
  const clavL = makeSlotGroup(rig.bones.clavicle_L, 'slot_shoulders_L', 1, tracker);
  if (rig.isQuadruped) {
    chestGrp.rotation.y = Math.PI * 0.5;
    clavR.rotation.y = Math.PI * 0.5;
    clavL.rotation.y = Math.PI * 0.5;
  }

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
      const dome = makePartMesh(new THREE.SphereGeometry(0.21 * sx, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.65), mats.armor, `MOD_DREAD_PAULDRON_${side}`);
      dome.scale.set(1.16, 0.96, 1.08);
      dome.position.set(sgn * 0.15 * sx, 0.06, 0);
      dome.rotation.z = -sgn * 0.22;
      grp.add(dome);
      const rim = makePartMesh(new THREE.TorusGeometry(0.20 * sx, 0.024, 6, 14), mats.metal, `MOD_DREAD_RIM_${side}`);
      rim.rotation.y = Math.PI * 0.5;
      rim.position.set(sgn * 0.14 * sx, 0.03, 0);
      grp.add(rim);
      for (let b = 0; b < 3; b++) {
        const spike = makePartMesh(new THREE.ConeGeometry(0.026 * sx, 0.13 * sx, 5), mats.metal, `MOD_DREAD_SPIKE_${side}_${b}`);
        spike.position.set(sgn * (0.28 + b * 0.02) * sx, 0.12 - b * 0.04, (b - 1) * 0.08 * sz);
        spike.rotation.z = -sgn * 1.15;
        grp.add(spike);
      }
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
      const branchC = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sgn * 0.12 * sx, 0.04, 0),
        new THREE.Vector3(sgn * 0.30 * sx, 0.24 * sy, -0.02),
        new THREE.Vector3(sgn * 0.44 * sx, 0.46 * sy, 0.02)
      ]);
      grp.add(makePartMesh(new THREE.TubeGeometry(branchC, 10, 0.034 * sx, 6, false), mats.metal, `MOD_THORN_SH_FORK_${side}`));
      for (let b = 0; b < 2; b++) {
        const sp = makePartMesh(new THREE.ConeGeometry(0.026 * sx, (0.24 + b * 0.06) * sy, 5), mats.metal, `MOD_THORN_SH_BR_${side}_${b}`);
        sp.position.set(sgn * (0.28 + b * 0.12) * sx, 0.28 + b * 0.12, -0.02 + b * 0.04);
        sp.rotation.z = -sgn * (0.55 + b * 0.24);
        grp.add(sp);
      }
    }
  } else if (shId === 'bear_studded_pads') {
    for (const [sgn, side, grp] of [[-1, 'R', clavR], [1, 'L', clavL]]) {
      const padUpper = makePartMesh(
        createExtrudedGeo([[0, 0.08], [sgn * 0.30 * sx, 0.15], [sgn * 0.35 * sx, -0.03], [sgn * 0.14 * sx, -0.11], [0, -0.06]], 0.30 * sz, 0.020),
        mats.redArmor, `MOD_BEAR_PAD_${side}`
      );
      padUpper.position.set(sgn * 0.08 * sx, 0.06, 0);
      padUpper.rotation.z = sgn * 0.16;
      grp.add(padUpper);
      const padLower = makePartMesh(
        createExtrudedGeo([[0, 0.01], [sgn * 0.24 * sx, 0.04], [sgn * 0.27 * sx, -0.10], [sgn * 0.10 * sx, -0.14], [0, -0.08]], 0.26 * sz, 0.015),
        mats.metal, `MOD_BEAR_PAD_TRIM_${side}`
      );
      padLower.position.set(sgn * 0.09 * sx, -0.02, 0.02);
      grp.add(padLower);
      const horn = makePartMesh(new THREE.ConeGeometry(0.052 * sx, 0.28, 4), mats.gold, `MOD_BEAR_PAD_HORN_${side}`);
      horn.position.set(sgn * 0.32 * sx, 0.19, -0.02);
      horn.rotation.z = -sgn * 0.72;
      grp.add(horn);
      const ridge = makePartMesh(new THREE.ConeGeometry(0.040 * sx, 0.18, 4), mats.redArmor, `MOD_BEAR_PAD_RIDGE_${side}`);
      ridge.position.set(sgn * 0.20 * sx, 0.20, 0.05);
      ridge.rotation.z = -sgn * 0.34;
      grp.add(ridge);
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
  if (waistId === 'none') return;
  if (isCanonicalPartId(waistId)) {
    attachCanonicalPartToRig(rig, waistId, mats, tracker);
    return;
  }
  const grp = makeSlotGroup(rig.bones.pelvis, 'slot_waist', 0, tracker);
  if (rig.isQuadruped) grp.rotation.y = Math.PI * 0.5;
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
    const belt = makePartMesh(new THREE.TorusGeometry(0.245 * wx, 0.034, 6, 12), mats.darkCloth, 'MOD_GARG_BELT');
    belt.rotation.x = Math.PI * 0.5;
    belt.position.set(0, 0.04, 0);
    grp.add(belt);
    const buckle = makePartMesh(new THREE.BoxGeometry(0.11, 0.09, 0.05), mats.metal, 'MOD_GARG_BUCKLE');
    buckle.position.set(0, 0.04, 0.25 * sz * wx);
    grp.add(buckle);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.5;
      if (Math.abs(Math.sin(a)) < 0.25 && Math.cos(a) > 0) continue;
      const stud = makePartMesh(new THREE.BoxGeometry(0.035, 0.045, 0.035), mats.metal, `MOD_GARG_BELT_STUD_${i}`);
      stud.position.set(Math.sin(a) * 0.24 * wx, 0.04, Math.cos(a) * 0.24 * sz);
      grp.add(stud);
    }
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
    const belt = makePartMesh(new THREE.CylinderGeometry(0.28 * wx, 0.29 * wx, 0.080, 8), mats.darkArmor, 'MOD_BEAR_BELT');
    belt.scale.set(1.10, 1.0, 0.86 * sz);
    belt.position.set(0, 0.03, 0.03);
    grp.add(belt);
    const buckle = makePartMesh(
      createExtrudedGeo([[-0.08, 0.06], [0.08, 0.06], [0.10, 0], [0.06, -0.07], [-0.06, -0.07], [-0.10, 0]], 0.05, 0.010),
      mats.glow, 'MOD_BEAR_BUCKLE'
    );
    buckle.position.set(0, 0.03, 0.26 * sz * wx);
    grp.add(buckle);
    for (let t = 0; t < 5; t++) {
      const idx = t - 2;
      const tasset = makePartMesh(
        createExtrudedGeo([[-0.11, 0], [0.11, 0], [0.14, -0.17], [0, -0.24], [-0.14, -0.17]], 0.036, 0.008),
        Math.abs(idx) === 2 ? mats.metal : mats.redArmor, `MOD_BEAR_TASSET_${t}`
      );
      tasset.position.set(idx * 0.15 * wx, 0.02, (0.24 - Math.abs(idx) * 0.09) * sz);
      tasset.rotation.y = idx * 0.44;
      tasset.rotation.x = -0.14;
      grp.add(tasset);
    }
    for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
      const jar = makePartMesh(new THREE.CylinderGeometry(0.055, 0.065, 0.12, 6), mats.gold, `MOD_BEAR_HIP_JAR_${side}`);
      jar.position.set(sgn * 0.26 * wx, 0.0, 0.05);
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
  if (legsId === 'none') return;
  if (isCanonicalPartId(legsId)) {
    attachCanonicalPartToRig(rig, legsId, mats, tracker);
    return;
  }
  const thR = makeSlotGroup(rig.bones.thigh_R, 'slot_legs_thigh_R', -1, tracker);
  const caR = makeSlotGroup(rig.bones.calf_R, 'slot_legs_calf_R', -1, tracker);
  const ftR = makeSlotGroup(rig.bones.foot_R, 'slot_legs_foot_R', -1, tracker);
  const thL = makeSlotGroup(rig.bones.thigh_L, 'slot_legs_thigh_L', 1, tracker);
  const caL = makeSlotGroup(rig.bones.calf_L, 'slot_legs_calf_L', 1, tracker);
  const ftL = makeSlotGroup(rig.bones.foot_L, 'slot_legs_foot_L', 1, tracker);

  if (legsId === 'insect_six_tucked_legs') {
    const legPairs = [
      { idx: 1, yOff: 0.00,  zOff:  0.10, fLen: 0.30 * ls, tLen2: 0.34 * ls, flare: 0.42 },
      { idx: 2, yOff: -0.04, zOff: -0.02, fLen: 0.34 * ls, tLen2: 0.38 * ls, flare: 0.52 },
      { idx: 3, yOff: -0.08, zOff: -0.14, fLen: 0.42 * ls, tLen2: 0.48 * ls, flare: 0.68 }
    ];
    for (const lp of legPairs) {
      if (lp.idx === 1 && !rig.bones[`fiCoxa1_R`] && rig.bones.upper_arm_R?.children?.length > 1) continue;
      for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
        const coxaB = rig.bones[`fiCoxa${lp.idx}_${side}`] || rig.bones.thoraxPivot || rig.bones.pelvis;
        const femB = rig.bones[`fiFemur${lp.idx}_${side}`] || coxaB;
        const tibB = rig.bones[`fiTibia${lp.idx}_${side}`] || femB;
        const footB = rig.bones[`fiFoot${lp.idx}_${side}`] || tibB;
        const isNative = Boolean(rig.bones[`fiFemur${lp.idx}_${side}`]);
        const cG = makeSlotGroup(coxaB, `slot_fly_coxa_${lp.idx}_${side}`, sgn, tracker);
        const fG = makeSlotGroup(femB, `slot_fly_fem_${lp.idx}_${side}`, sgn, tracker);
        const tG = makeSlotGroup(tibB, `slot_fly_tib_${lp.idx}_${side}`, sgn, tracker);
        const ftG = makeSlotGroup(footB, `slot_fly_foot_${lp.idx}_${side}`, sgn, tracker);
        if (!isNative) {
          cG.position.set(sgn * 0.16 * ls, lp.yOff, lp.zOff);
          fG.position.set(sgn * 0.22 * ls, lp.yOff - 0.08, lp.zOff);
          tG.position.set(sgn * 0.28 * ls, lp.yOff - 0.24, lp.zOff - 0.04);
        }
        cG.add(makePartMesh(new THREE.SphereGeometry(0.044 * ls, 7, 6), mats.gold, `MOD_FLY_COXA_${lp.idx}_${side}`));
        const femMesh = makePartMesh(createTaperedLimbGeo([[0, 0.040 * ls], [0.45, 0.050 * ls], [1, 0.030 * ls]], lp.fLen, 7), mats.darkArmor, `MOD_FLY_FEMUR_${lp.idx}_${side}`);
        if (!isNative) femMesh.rotation.z = sgn * lp.flare;
        fG.add(femMesh);
        const knee = makePartMesh(new THREE.OctahedronGeometry(0.036 * ls, 0), mats.gold, `MOD_FLY_KNEE_${lp.idx}_${side}`);
        knee.position.set(0, isNative ? 0 : -lp.fLen * 0.5, 0);
        tG.add(knee);
        const tibMesh = makePartMesh(createTaperedLimbGeo([[0, 0.030 * ls], [0.55, 0.022 * ls], [1, 0.011 * ls]], lp.tLen2, 6), mats.armor, `MOD_FLY_TIBIA_${lp.idx}_${side}`);
        tG.add(tibMesh);
        const spur = makePartMesh(new THREE.ConeGeometry(0.015 * ls, 0.10 * ls, 4), mats.metal, `MOD_FLY_SPUR_${lp.idx}_${side}`);
        spur.rotation.x = Math.PI * 0.85;
        spur.position.set(0, isNative && footB !== tibB ? 0 : -lp.tLen2, 0.02 * ls);
        ftG.add(spur);
      }
    }
    return;
  }

  if (legsId === 'spider_eight_arched_legs') {
    // 8 Anatomically Grounded Arched Arachnid Legs (coxa -> high-arched femur -> patella knee -> descending tibia -> metatarsus -> tarsal claw at exact y=0!)
    const legMeta = [
      { idx: 1, fLen: 0.56 * ls, outSpan: 0.42 * ls, archH: 0.44 * ls, thick: 1.06 },
      { idx: 2, fLen: 0.52 * ls, outSpan: 0.40 * ls, archH: 0.42 * ls, thick: 1.02 },
      { idx: 3, fLen: 0.50 * ls, outSpan: 0.39 * ls, archH: 0.40 * ls, thick: 0.98 },
      { idx: 4, fLen: 0.60 * ls, outSpan: 0.46 * ls, archH: 0.48 * ls, thick: 1.10 }
    ];
    for (const lm of legMeta) {
      for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
        const coxaB = rig.bones[`spCoxa${lm.idx}_${side}`];
        const femB = rig.bones[`spFemur${lm.idx}_${side}`];
        const tibB = rig.bones[`spTibia${lm.idx}_${side}`];
        const isNative = Boolean(coxaB && femB && tibB);
        const cG = makeSlotGroup(coxaB || rig.bones.pelvis, `slot_spdr_coxa_${lm.idx}_${side}`, sgn, tracker);
        const fG = makeSlotGroup(femB || cG, `slot_spdr_fem_${lm.idx}_${side}`, sgn, tracker);
        const tG = makeSlotGroup(tibB || fG, `slot_spdr_tib_${lm.idx}_${side}`, sgn, tracker);
        const femEndX = isNative ? Math.abs(tibB.position.x) : lm.fLen * 0.74;
        const femEndY = isNative ? tibB.position.y : lm.archH;
        const kneeWorldY = 0.62 + femEndY; // matches createArachnidSpiderSkeleton bodyRoot(0.62) + cephalo(+0.02) + coxa(-0.02) + fem(+0.00) + tib.y
        if (!isNative) {
          const zFan = (2.5 - lm.idx) * 0.14;
          cG.position.set(sgn * 0.22, -0.02, zFan);
          cG.rotation.y = -sgn * (2.5 - lm.idx) * 0.42;
          fG.position.set(sgn * 0.05, 0.0, 0);
          tG.position.set(sgn * femEndX, femEndY, 0);
        }
        cG.add(makePartMesh(new THREE.SphereGeometry(0.052 * ls * lm.thick, 7, 6), mats.darkArmor, `MOD_SPDR_COXA_${lm.idx}_${side}`));
        const femCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, 0, 0),
          new THREE.Vector3(sgn * femEndX * 0.45, femEndY * 0.68, 0),
          new THREE.Vector3(sgn * femEndX, femEndY, 0)
        ]);
        fG.add(makePartMesh(new THREE.TubeGeometry(femCurve, 8, 0.040 * ls * lm.thick, 6, false), mats.armor, `MOD_SPDR_FEMUR_${lm.idx}_${side}`));
        // Patella knee joint + crimson armored spine
        const patella = makePartMesh(new THREE.OctahedronGeometry(0.050 * ls * lm.thick, 0), mats.ruby, `MOD_SPDR_KNEE_${lm.idx}_${side}`);
        tG.add(patella);
        const kneeSpike = makePartMesh(new THREE.ConeGeometry(0.018 * ls, 0.10 * ls, 4), mats.metal, `MOD_SPDR_KSPIKE_${lm.idx}_${side}`);
        kneeSpike.position.set(0, 0.072 * ls, 0);
        tG.add(kneeSpike);
        // Tibia -> Metatarsus descending cleanly to exact y=0 floor plane!
        const dropH = Math.max(0.55, kneeWorldY - 0.12 * ls);
        const tibCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, 0, 0),
          new THREE.Vector3(sgn * lm.outSpan * 0.58, -dropH * 0.44, 0),
          new THREE.Vector3(sgn * lm.outSpan * 0.92, -dropH, 0)
        ]);
        tG.add(makePartMesh(new THREE.TubeGeometry(tibCurve, 9, 0.030 * ls * lm.thick, 6, false), mats.darkArmor, `MOD_SPDR_TIBIA_${lm.idx}_${side}`));
        const tarsus = makePartMesh(new THREE.ConeGeometry(0.020 * ls, 0.16 * ls, 5), mats.ruby, `MOD_SPDR_TARSUS_${lm.idx}_${side}`);
        tarsus.rotation.x = Math.PI;
        tarsus.rotation.z = sgn * 0.12;
        tarsus.position.set(sgn * lm.outSpan * 0.96, -dropH - 0.06 * ls, 0);
        tG.add(tarsus);
      }
    }
    return;
  }

  if (legsId === 'beetle_six_hexapod_legs') {
    // 6 Anatomically Grounded Scarab Beetle Legs (Pair 1 fossorial toothed forelegs, Pair 2 midlegs, Pair 3 heavy hindlegs!)
    const legMeta = [
      { idx: 1, fLen: 0.38 * ls, tLen2: 0.50 * ls, isFore: true },
      { idx: 2, fLen: 0.40 * ls, tLen2: 0.51 * ls, isFore: false },
      { idx: 3, fLen: 0.45 * ls, tLen2: 0.54 * ls, isFore: false }
    ];
    for (const lm of legMeta) {
      for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
        const coxaB = rig.bones[`gxCoxa${lm.idx}_${side}`];
        const femB = rig.bones[`gxFemur${lm.idx}_${side}`];
        const tibB = rig.bones[`gxTibia${lm.idx}_${side}`];
        const footB = rig.bones[`gxFoot${lm.idx}_${side}`];
        const isNative = Boolean(coxaB && femB && tibB);
        const cG = makeSlotGroup(coxaB || rig.bones.pelvis, `slot_bug_coxa_${lm.idx}_${side}`, sgn, tracker);
        const fG = makeSlotGroup(femB || cG, `slot_bug_fem_${lm.idx}_${side}`, sgn, tracker);
        const tG = makeSlotGroup(tibB || fG, `slot_bug_tib_${lm.idx}_${side}`, sgn, tracker);
        const ftG = makeSlotGroup(footB || tG, `slot_bug_foot_${lm.idx}_${side}`, sgn, tracker);
        const femEndX = isNative ? Math.abs(tibB.position.x) : lm.fLen * 0.84;
        const femEndY = isNative ? tibB.position.y : 0.13 * ls;
        if (!isNative) {
          cG.position.set(sgn * 0.26, -0.04, (2 - lm.idx) * 0.22);
          cG.rotation.y = -sgn * (lm.idx === 1 ? 0.72 : (lm.idx === 2 ? -0.08 : -0.68));
          fG.position.set(sgn * 0.05, 0, 0);
          tG.position.set(sgn * femEndX, femEndY, 0);
        }
        cG.add(makePartMesh(new THREE.DodecahedronGeometry(0.068 * ls, 0), mats.darkArmor, `MOD_BUG_COXA_${lm.idx}_${side}`));
        const femCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, 0, 0),
          new THREE.Vector3(sgn * femEndX * 0.48, femEndY * 0.70, 0),
          new THREE.Vector3(sgn * femEndX, femEndY, 0)
        ]);
        fG.add(makePartMesh(new THREE.TubeGeometry(femCurve, 6, (lm.isFore ? 0.062 : 0.054) * ls, 6, false), mats.armor, `MOD_BUG_FEMUR_${lm.idx}_${side}`));
        const knee = makePartMesh(new THREE.OctahedronGeometry(0.060 * ls, 0), mats.gold, `MOD_BUG_KNEE_${lm.idx}_${side}`);
        tG.add(knee);
        // Tibia leans outward (+sgn*X) and plants cleanly onto ground plane y=0!
        const tibAngle = 0.34;
        const tibMesh = makePartMesh(createTaperedLimbGeo([[0, (lm.isFore ? 0.062 : 0.050) * ls], [0.55, (lm.isFore ? 0.056 : 0.042) * ls], [1, 0.026 * ls]], lm.tLen2, 7), mats.darkArmor, `MOD_BUG_TIBIA_${lm.idx}_${side}`);
        tibMesh.rotation.z = sgn * tibAngle;
        tG.add(tibMesh);
        // Real Scarab fossorial toothed digging spurs (3 bold outer golden teeth on forelegs, 2 on mid/hind!)
        const toothCount = lm.isFore ? 3 : 2;
        for (let sp = 0; sp < toothCount; sp++) {
          const u = 0.28 + sp * 0.25;
          const spur = makePartMesh(new THREE.ConeGeometry((lm.isFore ? 0.024 : 0.018) * ls, (lm.isFore ? 0.115 : 0.088) * ls, 4), mats.gold, `MOD_BUG_SPUR_${lm.idx}_${side}_${sp}`);
          spur.position.set(sgn * (lm.tLen2 * u * Math.sin(tibAngle) + 0.044 * ls), -lm.tLen2 * u * Math.cos(tibAngle), lm.isFore ? 0.03 * ls : 0);
          spur.rotation.z = -sgn * 1.12;
          tG.add(spur);
        }
        const footAnchorX = isNative && footB ? 0 : sgn * lm.tLen2 * Math.sin(tibAngle);
        const footAnchorY = isNative && footB ? 0 : -lm.tLen2 * Math.cos(tibAngle);
        const tarsusPad = makePartMesh(new THREE.BoxGeometry(0.076 * ls, 0.032 * ls, 0.115 * ls), mats.metal, `MOD_BUG_FOOT_${lm.idx}_${side}`);
        tarsusPad.position.set(footAnchorX, footAnchorY - 0.010 * ls, 0.02 * ls);
        ftG.add(tarsusPad);
        for (const cSgn of [-1, 1]) {
          const claw = makePartMesh(new THREE.ConeGeometry(0.015 * ls, 0.082 * ls, 4), mats.gold, `MOD_BUG_CLAW_${lm.idx}_${side}_${cSgn < 0 ? 'I' : 'O'}`);
          claw.rotation.x = Math.PI * 0.56;
          claw.position.set(footAnchorX + cSgn * 0.024 * ls, footAnchorY - 0.016 * ls, 0.078 * ls);
          ftG.add(claw);
        }
      }
    }
    return;
  }

  if (legsId === 'quad_digitigrade_legs') {
    const thP = [[0, 0.12 * ls], [0.45, 0.095 * ls], [1, 0.068 * ls]];
    const hkP = [[0, 0.068 * ls], [0.5, 0.056 * ls], [1, 0.044 * ls]];
    for (const [sgn, side, th, ca, ft] of [[-1, 'R', thR, caR, ftR], [1, 'L', thL, caL, ftL]]) {
      if (!rig.isQuadruped) {
        th.rotation.y = -Math.PI * 0.5;
        ca.rotation.y = -Math.PI * 0.5;
        ft.rotation.y = -Math.PI * 0.5;
      }
      th.add(makePartMesh(createTaperedLimbGeo(thP, tLen * 0.84, 9, 1.25, 0.92), mats.cloth, `MOD_QUAD_HIND_THIGH_${side}`));
      ca.add(makePartMesh(createTaperedLimbGeo(hkP, cLen * 0.88, 9, 1.05, 0.88), mats.darkArmor, `MOD_QUAD_HIND_HOCK_${side}`));
      const paw = makePartMesh(new THREE.DodecahedronGeometry(0.068 * ls, 0), mats.darkArmor, `MOD_QUAD_HIND_PAW_${side}`);
      paw.scale.set(1.45, 0.65, 1.05);
      paw.position.set(0.05 * ls, -0.02, 0);
      ft.add(paw);
      for (let c = -1; c <= 1; c++) {
        const claw = makePartMesh(new THREE.ConeGeometry(0.015 * ls, 0.09 * ls, 4), mats.metal, `MOD_QUAD_HIND_CLAW_${side}_${c + 1}`);
        claw.rotation.z = -Math.PI * 0.48;
        claw.position.set(0.11 * ls, -0.03, c * 0.032 * ls);
        ft.add(claw);
      }
    }
    return;
  }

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
    const calfProfile = [[0, 0.041 * ls], [0.32, 0.046 * ls], [0.76, 0.031 * ls], [1, 0.026 * ls]];
    for (const [sgn, side, th, ca, ft] of [[-1, 'R', thR, caR, ftR], [1, 'L', thL, caL, ftL]]) {
      th.add(makePartMesh(createTaperedLimbGeo(thighProfile, tLen, 12, 1.0, 1.05), mats.skin, `MOD_LINA_THIGH_${side}`, { partLayer: 'DRESS_LEGS' }));
      ca.add(makePartMesh(createTaperedLimbGeo(calfProfile, cLen, 12, 1.0, 1.04), mats.skin, `MOD_LINA_CALF_${side}`, { partLayer: 'DRESS_LEGS' }));

      const ankletGeo = new THREE.TorusGeometry(0.032 * ls, 0.008 * ls, 8, 16);
      ankletGeo.rotateX(Math.PI * 0.5);
      const anklet = makePartMesh(ankletGeo, mats.gold, `MOD_LINA_ANKLET_${side}`, { partLayer: 'DRESS_LEGS' });
      anklet.position.set(0, 0.024 * ls, 0);
      ft.add(anklet);

      const ankletGem = makePartMesh(new THREE.OctahedronGeometry(0.012 * ls, 0), mats.ruby, `MOD_LINA_ANKLET_GEM_${side}`, { partLayer: 'DRESS_LEGS' });
      ankletGem.position.set(sgn * 0.034 * ls, 0.024 * ls, 0.004);
      ft.add(ankletGem);

      const footGeo = createExtrudedGeo([
        [-0.029 * ls, -0.036 * ls], [0.029 * ls, -0.036 * ls], [0.033 * ls, 0.024 * ls], [0.036 * ls, 0.086 * ls],
        [0.022 * ls, 0.120 * ls], [-0.022 * ls, 0.120 * ls], [-0.036 * ls, 0.086 * ls], [-0.033 * ls, 0.024 * ls]
      ], 0.026 * ls, 0.007 * ls);
      footGeo.rotateX(Math.PI * 0.5);
      const bareFoot = makePartMesh(footGeo, mats.skin, `MOD_LINA_FOOT_${side}`, { partLayer: 'DRESS_LEGS' });
      bareFoot.position.set(0, -0.015 * ls, 0.012 * ls);
      ft.add(bareFoot);

      const toeGeo = new THREE.SphereGeometry(0.026 * ls, 8, 6);
      toeGeo.scale(1.18, 0.52, 0.90);
      const toes = makePartMesh(toeGeo, mats.skinBright, `MOD_LINA_TOES_${side}`, { partLayer: 'DRESS_LEGS' });
      toes.position.set(0, -0.020 * ls, 0.120 * ls);
      ft.add(toes);

      // Vertical Nezha Wind-Fire Wheel directly UNDERNEATH each bare sole/arch in a slightly toed-out V-stance!
      const wheelMount = new THREE.Group();
      wheelMount.name = `wheel_mount_${side}`;
      wheelMount.position.set(sgn * 0.008 * ls, -0.170 * ls, 0.036 * ls);
      wheelMount.rotation.y = sgn * 0.16;
      ft.add(wheelMount);
      rig.bones[`wheel_mount_${side}`] = wheelMount;

      const wheelSpin = new THREE.Group();
      wheelSpin.name = `wheel_${side}`;
      wheelMount.add(wheelSpin);
      rig.bones[`wheel_${side}`] = wheelSpin;

      const hubGeo = new THREE.CylinderGeometry(0.030 * ls, 0.030 * ls, 0.038 * ls, 8);
      hubGeo.rotateZ(Math.PI * 0.5);
      wheelSpin.add(makePartMesh(hubGeo, mats.gold, `MOD_LINA_FLAME_WHEEL_HUB_${side}`, { partLayer: 'DRESS_LEGS' }));

      const hubCoreGeo = new THREE.OctahedronGeometry(0.024 * ls, 0);
      hubCoreGeo.scale(0.76, 1.0, 1.0);
      wheelSpin.add(makePartMesh(hubCoreGeo, mats.flame, `MOD_LINA_FLAME_WHEEL_CORE_${side}`, { partLayer: 'DRESS_LEGS' }));

      const innerRingGeo = new THREE.TorusGeometry(0.112 * ls, 0.011 * ls, 6, 18);
      innerRingGeo.rotateY(Math.PI * 0.5);
      wheelSpin.add(makePartMesh(innerRingGeo, mats.gold, `MOD_LINA_FLAME_WHEEL_RING_${side}`, { partLayer: 'DRESS_LEGS' }));

      for (let si = 0; si < 6; si++) {
        const a = (si / 6) * Math.PI * 2;
        const spoke = makePartMesh(new THREE.BoxGeometry(0.010 * ls, 0.096 * ls, 0.013 * ls), mats.gold, `MOD_LINA_FLAME_WHEEL_SPOKE_${side}_${si}`, { partLayer: 'DRESS_LEGS' });
        spoke.position.set(0, Math.cos(a) * 0.068 * ls, Math.sin(a) * 0.068 * ls);
        spoke.rotation.x = a;
        wheelSpin.add(spoke);
      }

      const flameRimGeo = new THREE.TorusGeometry(0.132 * ls, 0.023 * ls, 8, 22);
      flameRimGeo.rotateY(Math.PI * 0.5);
      wheelSpin.add(makePartMesh(flameRimGeo, mats.flame, `MOD_LINA_FLAME_WHEEL_RIM_${side}`, { partLayer: 'DRESS_LEGS' }));

      for (let fi = 0; fi < 8; fi++) {
        const a = (fi / 8) * Math.PI * 2;
        const petalPivot = new THREE.Group();
        petalPivot.rotation.x = a;
        const petalMat = fi % 2 === 0 ? mats.flame : mats.flameBright;
        const petalGeo = createCurlingFlameStrandGeo(0.095 * ls, 0.022 * ls, 0.016 * ls, 0.012 * ls, 1.35, fi * 0.8 + (sgn < 0 ? 0 : 1.1), 7, 5);
        const petal = makePartMesh(petalGeo, petalMat, `MOD_LINA_FLAME_WHEEL_FLARE_${side}_${fi}`, { partLayer: 'DRESS_LEGS' });
        petal.position.set(0, 0.132 * ls, 0);
        petal.rotation.set(-1.12, 0, 0);
        petalPivot.add(petal);
        wheelSpin.add(petalPivot);
      }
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
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.35;
      const coreC = new THREE.CatmullRomCurve3([
        new THREE.Vector3(Math.cos(a) * 0.12, 0.08, Math.sin(a) * 0.10),
        new THREE.Vector3(Math.cos(a + 0.5) * 0.14, -0.45, Math.sin(a + 0.5) * 0.12),
        new THREE.Vector3(Math.cos(a + 1.0) * 0.24, -0.96, Math.sin(a + 1.0) * 0.18)
      ]);
      pelvGrp.add(makePartMesh(new THREE.TubeGeometry(coreC, 12, 0.075, 7, false), i % 2 === 0 ? mats.armor : mats.metal, `MOD_THORN_ROOT_CORE_${i}`));
    }
    for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
      const spC = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sgn * 0.12, -0.34, 0.02),
        new THREE.Vector3(sgn * 0.36, -0.78, 0.08),
        new THREE.Vector3(sgn * 0.68, -1.00, 0.14),
        new THREE.Vector3(sgn * 0.92, -0.92, -0.10),
        new THREE.Vector3(sgn * 0.80, -0.78, -0.34)
      ]);
      pelvGrp.add(makePartMesh(new THREE.TubeGeometry(spC, 16, 0.068, 7, false), mats.armor, `MOD_THORN_SPIRAL_${side}`));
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
  } else if (legsId === 'bear_dragon_greaves') {
    const thP = [[0, 0.145 * ls], [0.45, 0.132 * ls], [1, 0.105 * ls]];
    const caP = [[0, 0.118 * ls], [0.35, 0.124 * ls], [0.85, 0.098 * ls], [1, 0.092 * ls]];
    for (const [sgn, side, th, ca, ft] of [[-1, 'R', thR, caR, ftR], [1, 'L', thL, caL, ftL]]) {
      th.add(makePartMesh(createTaperedLimbGeo(thP, tLen, 6, 1.06, 1.04), mats.cloth, `MOD_BEAR_THIGH_${side}`));
      ca.add(makePartMesh(createTaperedLimbGeo(caP, cLen, 6, 1.10, 1.06), mats.redArmor, `MOD_BEAR_CALF_${side}`));
      const kneePlate = makePartMesh(
        createExtrudedGeo([[-0.08 * ls, 0.055], [0.08 * ls, 0.055], [0.095 * ls, -0.04], [0, -0.125], [-0.095 * ls, -0.04]], 0.058, 0.009),
        mats.gold, `MOD_BEAR_KNEE_${side}`
      );
      kneePlate.position.set(0, 0.01, 0.098 * ls);
      ca.add(kneePlate);
      const shinFin = makePartMesh(new THREE.ConeGeometry(0.042 * ls, 0.17, 4), mats.metal, `MOD_BEAR_SHIN_FIN_${side}`);
      shinFin.position.set(sgn * 0.10 * ls, -cLen * 0.35, 0.02);
      shinFin.rotation.z = -sgn * 1.10;
      ca.add(shinFin);
      const sabaton = makePartMesh(new THREE.BoxGeometry(0.17 * ls, 0.105, 0.30 * ls), mats.metal, `MOD_BEAR_BOOT_${side}`);
      sabaton.position.set(0, -0.02, 0.07);
      ft.add(sabaton);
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
  if (armsId === 'none') return;
  if (isCanonicalPartId(armsId)) {
    attachCanonicalPartToRig(rig, armsId, mats, tracker);
    return;
  }
  if (armsId === 'insect_raptorial_claws' || armsId === 'spider_venom_pedipalps' || armsId === 'scarab_crusher_forelegs') {
    for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
      const uGrp = makeSlotGroup(rig.bones[`upper_arm_${side}`], `slot_arm_up_${side}`, sgn, tracker);
      const fGrp = makeSlotGroup(rig.bones[`forearm_${side}`], `slot_arm_lo_${side}`, sgn, tracker);
      const hGrp = makeSlotGroup(rig.bones[`hand_${side}`], `slot_arm_hand_${side}`, sgn, tracker);
      if (armsId === 'insect_raptorial_claws') {
        uGrp.add(makePartMesh(new THREE.SphereGeometry(0.062 * ls, 8, 6), mats.gold, `MOD_FLY_SH_${side}`));
        uGrp.add(makePartMesh(createTaperedLimbGeo([[0, 0.054 * ls], [0.5, 0.062 * ls], [1, 0.040 * ls]], uLen * 0.94, 7), mats.armor, `MOD_FLY_UPARM_${side}`));
        fGrp.add(makePartMesh(createTaperedLimbGeo([[0, 0.048 * ls], [0.45, 0.056 * ls], [1, 0.028 * ls]], fLen * 0.96, 7), mats.darkArmor, `MOD_FLY_FORE_${side}`));
        for (let k = 0; k < 3; k++) {
          const barb = makePartMesh(new THREE.ConeGeometry(0.015 * ls, 0.095 * ls, 4), mats.gold, `MOD_FLY_BARB_${side}_${k}`);
          barb.position.set(0, -(0.08 + k * 0.08) * ls, 0.05 * ls);
          barb.rotation.x = Math.PI * 0.55;
          fGrp.add(barb);
        }
        const scythe = makePartMesh(createExtrudedGeo([[0, 0], [0.04 * ls, -0.14 * ls], [0.01 * ls, -0.34 * ls], [-0.045 * ls, -0.22 * ls], [-0.03 * ls, -0.04 * ls]], 0.022 * ls, 0.005), mats.glow, `MOD_FLY_SCYTHE_${side}`);
        scythe.rotation.y = Math.PI * 0.5;
        hGrp.add(scythe);
      } else if (armsId === 'spider_venom_pedipalps') {
        // Compact forward-facing sensory arachnid pedipalps flanking the venom fangs (not hanging arms!)
        uGrp.add(makePartMesh(new THREE.SphereGeometry(0.036 * ls, 7, 6), mats.darkArmor, `MOD_SPDR_PALP_BASE_${side}`));
        uGrp.add(makePartMesh(createTaperedLimbGeo([[0, 0.032 * ls], [0.6, 0.028 * ls], [1, 0.024 * ls]], uLen * 0.44, 7), mats.armor, `MOD_SPDR_PALP_UP_${side}`));
        fGrp.add(makePartMesh(createTaperedLimbGeo([[0, 0.026 * ls], [0.5, 0.030 * ls], [1, 0.020 * ls]], fLen * 0.46, 7), mats.darkArmor, `MOD_SPDR_PALP_LO_${side}`));
        const bulb = makePartMesh(new THREE.OctahedronGeometry(0.034 * ls, 0), mats.ruby, `MOD_SPDR_PALP_TIP_${side}`);
        bulb.scale.set(0.85, 1.35, 0.85);
        bulb.position.set(0, -0.02 * ls, 0.02 * ls);
        hGrp.add(bulb);
      } else {
        // scarab_crusher_forelegs: on native 6-legged ground_insect, mount armored prothoracic brow-guards & ramming cheek-plates (NO weird 7th/8th extra chest legs!)
        if (rig.rigKind === 'ground_insect') {
          const guard = makePartMesh(new THREE.DodecahedronGeometry(0.088 * ls, 0), mats.armor, `MOD_BUG_CHEEK_GUARD_${side}`);
          guard.scale.set(1.15, 0.65, 1.45);
          guard.position.set(0, 0.03 * ls, 0.04 * ls);
          uGrp.add(guard);
          const ramSpike = makePartMesh(new THREE.ConeGeometry(0.034 * ls, 0.18 * ls, 5), mats.gold, `MOD_BUG_RAM_TUSK_${side}`);
          ramSpike.rotation.x = Math.PI * 0.46;
          ramSpike.rotation.z = -sgn * 0.24;
          ramSpike.position.set(sgn * 0.04 * ls, 0.02 * ls, 0.16 * ls);
          uGrp.add(ramSpike);
        } else {
          uGrp.add(makePartMesh(new THREE.DodecahedronGeometry(0.086 * ls, 0), mats.gold, `MOD_BUG_FORE_SH_${side}`));
          uGrp.add(makePartMesh(createTaperedLimbGeo([[0, 0.078 * ls], [0.5, 0.072 * ls], [1, 0.058 * ls]], uLen * 0.88, 7), mats.armor, `MOD_BUG_FORE_UP_${side}`));
          fGrp.add(makePartMesh(createTaperedLimbGeo([[0, 0.068 * ls], [0.5, 0.074 * ls], [1, 0.048 * ls]], fLen * 0.90, 7), mats.darkArmor, `MOD_BUG_FORE_LO_${side}`));
          for (const pSgn of [-1, 1]) {
            const pincer = makePartMesh(new THREE.ConeGeometry(0.024 * ls, 0.16 * ls, 5), mats.gold, `MOD_BUG_PINCER_${side}_${pSgn < 0 ? 'I' : 'O'}`);
            pincer.rotation.x = Math.PI * 0.88;
            pincer.rotation.z = pSgn * 0.22;
            pincer.position.set(pSgn * 0.028 * ls, -0.07 * ls, 0.04 * ls);
            hGrp.add(pincer);
          }
        }
      }
    }
    return;
  }
  if (armsId === 'quad_armored_forepaws') {
    for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
      const uGrp = makeSlotGroup(rig.bones[`upper_arm_${side}`], `slot_arm_up_${side}`, sgn, tracker);
      const fGrp = makeSlotGroup(rig.bones[`forearm_${side}`], `slot_arm_lo_${side}`, sgn, tracker);
      const hGrp = makeSlotGroup(rig.bones[`hand_${side}`], `slot_arm_hand_${side}`, sgn, tracker);
      if (!rig.isQuadruped) {
        uGrp.rotation.y = -Math.PI * 0.5;
        fGrp.rotation.y = -Math.PI * 0.5;
        hGrp.rotation.y = -Math.PI * 0.5;
      }
      uGrp.add(makePartMesh(createTaperedLimbGeo([[0, 0.095 * ls], [0.5, 0.082 * ls], [1, 0.068 * ls]], uLen * 0.82, 9, 1.15, 0.94), mats.armor, `MOD_QUAD_FORE_UP_${side}`));
      fGrp.add(makePartMesh(createTaperedLimbGeo([[0, 0.072 * ls], [0.4, 0.078 * ls], [1, 0.056 * ls]], fLen * 0.85, 9, 1.12, 0.96), side === 'R' ? mats.ruby : mats.darkArmor, `MOD_QUAD_FORE_LO_${side}`));
      const paw = makePartMesh(new THREE.DodecahedronGeometry(0.078 * ls, 0), side === 'R' ? mats.ruby : mats.darkArmor, `MOD_QUAD_FORE_PAW_${side}`);
      paw.scale.set(1.50, 0.68, 1.05);
      paw.position.set(0.06 * ls, -0.02, 0);
      hGrp.add(paw);
      for (let c = -1; c <= 1; c++) {
        const talon = makePartMesh(new THREE.ConeGeometry(0.018 * ls, 0.13 * ls, 5), side === 'R' ? mats.glow : mats.metal, `MOD_QUAD_FORE_TALON_${side}_${c + 1}`);
        talon.rotation.z = -Math.PI * 0.46;
        talon.position.set(0.14 * ls, -0.035, c * 0.036 * ls);
        hGrp.add(talon);
      }
    }
    return;
  }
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
        // Intricate Ancient-Civilization Relic Beam Cannon (tapered split rails, floating tainted crystal chamber, triple astrolabe rings!)
        const breech = makePartMesh(new THREE.CylinderGeometry(0.115, 0.135, 0.22, 8), mats.armor, 'MOD_DREAD_CANNON_BREECH');
        breech.position.set(0.02, -0.08, 0.03);
        fGrp.add(breech);
        const breechGold = makePartMesh(new THREE.TorusGeometry(0.135, 0.018, 6, 12), mats.gold, 'MOD_DREAD_CANNON_COLLAR');
        breechGold.rotation.x = Math.PI * 0.5;
        breechGold.position.set(0.02, -0.18, 0.03);
        fGrp.add(breechGold);
        const crystalCore = makePartMesh(new THREE.OctahedronGeometry(0.072, 0), mats.glow, 'MOD_DREAD_CANNON_CRYSTAL', { forceGlyph: '@' });
        crystalCore.scale.set(0.85, 1.75, 0.85);
        crystalCore.position.set(0.02, -0.34, 0.03);
        fGrp.add(crystalCore);
        for (let r = 0; r < 4; r++) {
          const a = (r / 4) * Math.PI * 2 + Math.PI * 0.25;
          const ribCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(0.02 + Math.cos(a) * 0.11, -0.18, 0.03 + Math.sin(a) * 0.11),
            new THREE.Vector3(0.02 + Math.cos(a) * 0.145, -0.34, 0.03 + Math.sin(a) * 0.145),
            new THREE.Vector3(0.02 + Math.cos(a) * 0.088, -0.52, 0.03 + Math.sin(a) * 0.088)
          ]);
          fGrp.add(makePartMesh(new THREE.TubeGeometry(ribCurve, 8, 0.014, 5, false), mats.gold, `MOD_DREAD_CANNON_RIB_${r}`));
        }
        for (const [rsgn, rSide] of [[-1, 'A'], [1, 'B']]) {
          const rail = makePartMesh(new THREE.BoxGeometry(0.040, fLen * 1.35, 0.078), mats.armor, `MOD_DREAD_RAIL_${rSide}`);
          rail.position.set(0.02 + rsgn * 0.076, -fLen * 1.15, 0.03);
          rail.rotation.z = -rsgn * 0.04;
          fGrp.add(rail);
          const trim = makePartMesh(new THREE.BoxGeometry(0.016, fLen * 1.25, 0.088), mats.gold, `MOD_DREAD_RAIL_GOLD_${rSide}`);
          trim.position.set(0.02 + rsgn * 0.094, -fLen * 1.15, 0.03);
          trim.rotation.z = -rsgn * 0.04;
          fGrp.add(trim);
        }
        const conduit = makePartMesh(new THREE.CylinderGeometry(0.020, 0.030, fLen * 1.32, 8), mats.metal, 'MOD_DREAD_ENERGY_ROD', { forceGlyph: '|' });
        conduit.position.set(0.02, -fLen * 1.18, 0.03);
        fGrp.add(conduit);
        for (let i = 0; i < 3; i++) {
          const halo = makePartMesh(new THREE.TorusGeometry(0.135 - i * 0.020, 0.014, 6, 16), i === 0 ? mats.gold : (i === 1 ? mats.metal : mats.glow), `MOD_DREAD_ASTRO_RING_${i}`);
          halo.rotation.x = Math.PI * 0.5 + (i % 2 === 0 ? 0.12 : -0.12);
          halo.position.set(0.02, -fLen * (0.95 + i * 0.34), 0.03);
          fGrp.add(halo);
        }
        for (let p = 0; p < 4; p++) {
          const a = (p / 4) * Math.PI * 2;
          const petal = makePartMesh(new THREE.ConeGeometry(0.020, 0.14, 4), mats.gold, `MOD_DREAD_PETAL_${p}`);
          petal.rotation.x = Math.PI + Math.sin(a) * 0.2;
          petal.rotation.z = -Math.cos(a) * 0.2;
          petal.position.set(0.02 + Math.cos(a) * 0.062, -fLen * 1.72, 0.03 + Math.sin(a) * 0.062);
          hGrp.add(petal);
        }
        const muzzleCore = makePartMesh(new THREE.OctahedronGeometry(0.052, 0), mats.glow, 'MOD_DREAD_CANNON_MUZZLE', { forceGlyph: '@' });
        muzzleCore.position.set(0.02, -fLen * 1.76, 0.03);
        hGrp.add(muzzleCore);
      } else {
        const loP = [[0, 0.095 * ls], [0.5, 0.105 * ls], [1, 0.085 * ls]];
        fGrp.add(makePartMesh(createTaperedLimbGeo(loP, fLen, 8), mats.armor, 'MOD_DREAD_ARM_LO_R'));
        const elbow = makePartMesh(new THREE.SphereGeometry(0.095 * ls, 8, 6), mats.gold, 'MOD_DREAD_ELBOW_R');
        fGrp.add(elbow);
        const gauntlet = makePartMesh(new THREE.BoxGeometry(0.16 * ls, fLen * 0.58, 0.16 * ls), mats.cloth, 'MOD_DREAD_GAUNTLET_R');
        gauntlet.position.set(0, -fLen * 0.65, 0);
        fGrp.add(gauntlet);
        const fist = makePartMesh(new THREE.BoxGeometry(0.16 * ls, 0.15 * ls, 0.16 * ls), mats.darkCloth, 'MOD_DREAD_FIST_R');
        hGrp.add(fist);
      }
    } else if (armsId === 'gargantua_boulder_arms') {
      const bicepA = makePartMesh(new THREE.DodecahedronGeometry(0.135 * ls, 0), mats.darkArmor, `MOD_GARG_BICEP_${side}`);
      bicepA.scale.set(1.02, 1.15, 0.98);
      bicepA.position.set(0, -uLen * 0.34, 0.01);
      uGrp.add(bicepA);
      const bicepB = makePartMesh(new THREE.OctahedronGeometry(0.125 * ls, 0), mats.armor, `MOD_GARG_BICEP_B_${side}`);
      bicepB.position.set(sgn * 0.04, -uLen * 0.68, 0.02);
      uGrp.add(bicepB);
      const forearmA = makePartMesh(new THREE.DodecahedronGeometry(0.155 * ls, 0), mats.armor, `MOD_GARG_FOREARM_${side}`);
      forearmA.scale.set(1.06, 1.12, 1.04);
      forearmA.position.set(0, -fLen * 0.34, 0.02);
      fGrp.add(forearmA);
      const forearmB = makePartMesh(new THREE.OctahedronGeometry(0.145 * ls, 0), mats.darkArmor, `MOD_GARG_FOREARM_B_${side}`);
      forearmB.position.set(sgn * 0.05, -fLen * 0.68, 0.04);
      fGrp.add(forearmB);
      const floatShard = makePartMesh(new THREE.OctahedronGeometry(0.052 * ls, 0), mats.armor, `MOD_GARG_ARM_PEB_${side}`);
      floatShard.position.set(sgn * 0.21 * ls, -fLen * 0.52, 0.08);
      fGrp.add(floatShard);
      const fist = makePartMesh(new THREE.DodecahedronGeometry(0.19 * ls, 0), mats.armor, `MOD_GARG_FIST_${side}`);
      fist.scale.set(1.08, 1.05, 1.12);
      fist.position.set(0, -0.02, 0.04);
      hGrp.add(fist);
      for (let k = 0; k < 2; k++) {
        const kn = makePartMesh(new THREE.OctahedronGeometry(0.075 * ls, 0), mats.darkArmor, `MOD_GARG_KNUCKLE_${side}_${k}`);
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
      uGrp.add(makePartMesh(createTaperedLimbGeo([[0, 0.106 * ls], [0.45, 0.100 * ls], [1, 0.086 * ls]], uLen, 6, 1.06, 1.04), mats.redCloth, `MOD_BEAR_UARM_${side}`));
      fGrp.add(makePartMesh(createTaperedLimbGeo([[0, 0.098 * ls], [0.40, 0.115 * ls], [1, 0.082 * ls]], fLen, 6, 1.12, 1.08), mats.redArmor, `MOD_BEAR_FARM_${side}`));
      const shieldPlate = makePartMesh(
        createExtrudedGeo([[-0.068 * ls, 0.02], [0.068 * ls, 0.02], [0.095 * ls, -fLen * 0.44], [0, -fLen * 0.88], [-0.095 * ls, -fLen * 0.44]], 0.075 * ls, 0.010),
        mats.redArmor, `MOD_BEAR_SHIELD_${side}`
      );
      shieldPlate.position.set(sgn * 0.068 * ls, -0.02, 0.02);
      shieldPlate.rotation.y = sgn * Math.PI * 0.5;
      fGrp.add(shieldPlate);
      const cuff = makePartMesh(new THREE.CylinderGeometry(0.088 * ls, 0.088 * ls, 0.052, 6), mats.gold, `MOD_BEAR_CUFF_${side}`);
      cuff.position.set(0, -fLen + 0.03, 0);
      fGrp.add(cuff);
      const fin = makePartMesh(new THREE.ConeGeometry(0.046 * ls, 0.19 * ls, 4), mats.gold, `MOD_BEAR_VAMBRACE_FIN_${side}`);
      fin.position.set(sgn * 0.10 * ls, -fLen * 0.45, -0.02);
      fin.rotation.z = -sgn * 1.18;
      fGrp.add(fin);
      const paw = makePartMesh(new THREE.BoxGeometry(0.13 * ls, 0.11 * ls, 0.15 * ls), mats.metal, `MOD_BEAR_PAW_${side}`);
      paw.position.set(0, -0.01, 0.02);
      hGrp.add(paw);
      for (let c = 0; c < 3; c++) {
        const claw = makePartMesh(new THREE.ConeGeometry(0.018 * ls, 0.105 * ls, 4), mats.ivory, `MOD_BEAR_CLAW_${side}_${c}`);
        claw.rotation.x = Math.PI * 0.58;
        claw.position.set((c - 1) * 0.038 * ls, -0.035, 0.115 * ls);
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
  if (isCanonicalPartId(backId)) {
    attachCanonicalPartToRig(rig, backId, mats, tracker);
    return;
  }
  const chest = rig.bones.chest;
  const back = rig.bones.back_prop;
  if (backId === 'hornet_monarch_stinger_wings') {
    const abBase = rig.bones.abdomenBase || rig.bones.pelvis;
    const abMid = rig.bones.abdomenMid || abBase;
    const stgBone = rig.bones.stingerPivot || abMid;
    const abGrp = makeSlotGroup(abBase, 'slot_fly_abdomen', 0, tracker);
    const stgGrp = makeSlotGroup(stgBone, 'slot_fly_stinger', 0, tracker);
    const isNativeAb = Boolean(rig.bones.abdomenBase);
    const segs = [
      { y: -0.04, z: -0.08, r: 0.16, mat: mats.darkArmor },
      { y: -0.14, z: -0.16, r: 0.22, mat: mats.armor },
      { y: -0.25, z: -0.24, r: 0.24, mat: mats.gold },
      { y: -0.37, z: -0.30, r: 0.21, mat: mats.darkArmor },
      { y: -0.49, z: -0.33, r: 0.16, mat: mats.armor },
      { y: -0.59, z: -0.32, r: 0.10, mat: mats.gold }
    ];
    for (let i = 0; i < segs.length; i++) {
      const sg = segs[i];
      const sMesh = makePartMesh(new THREE.SphereGeometry(sg.r, 12, 8), sg.mat, `MOD_FLY_ABDOMEN_${i}`);
      sMesh.scale.set(1.06, 0.78, 1.24);
      sMesh.position.set(0, sg.y + (isNativeAb ? 0 : -0.10), sg.z + (isNativeAb ? 0 : -0.12));
      abGrp.add(sMesh);
    }
    const stinger = makePartMesh(new THREE.ConeGeometry(0.046, 0.32, 6), mats.ruby, 'MOD_FLY_STINGER_SPEAR');
    stinger.rotation.x = Math.PI * 0.78;
    stinger.position.set(0, isNativeAb ? -0.14 : -0.74, isNativeAb ? -0.04 : -0.36);
    stgGrp.add(stinger);
    // 4 Articulated Veined Hornet Wings (UL, UR, LL, LR)
    const wingSpecs = [
      { key: 'wing_UL', sgn:  1, isUp: true,  len: 1.08, w: 0.34, y: 0.16, z: -0.10 },
      { key: 'wing_UR', sgn: -1, isUp: true,  len: 1.08, w: 0.34, y: 0.16, z: -0.10 },
      { key: 'wing_LL', sgn:  1, isUp: false, len: 0.78, w: 0.25, y: 0.04, z: -0.12 },
      { key: 'wing_LR', sgn: -1, isUp: false, len: 0.78, w: 0.25, y: 0.04, z: -0.12 }
    ];
    for (const ws of wingSpecs) {
      const wBone = rig.bones[ws.key] || rig.addBone(ws.key, chest, ws.sgn * 0.12, ws.y, ws.z);
      const wg = makeSlotGroup(wBone, `slot_fly_${ws.key}`, ws.sgn, tracker);
      const shapePts = [
        [0, 0.03],
        [ws.sgn * ws.len * 0.42, ws.w * 0.56],
        [ws.sgn * ws.len * 0.92, ws.w * 0.38],
        [ws.sgn * ws.len, -ws.w * 0.08],
        [ws.sgn * ws.len * 0.58, -ws.w * 0.44],
        [ws.sgn * ws.len * 0.14, -ws.w * 0.22]
      ];
      wg.add(makePartMesh(createExtrudedGeo(shapePts, 0.012, 0.002), mats.wing, `MOD_FLY_WMEM_${ws.key}`, { partLayer: 'WINGS' }));
      const sparCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.02, 0.01),
        new THREE.Vector3(ws.sgn * ws.len * 0.46, ws.w * 0.50, 0.01),
        new THREE.Vector3(ws.sgn * ws.len * 0.96, ws.w * 0.26, 0.01)
      ]);
      wg.add(makePartMesh(new THREE.TubeGeometry(sparCurve, 8, 0.016, 5, false), mats.gold, `MOD_FLY_WSPAR_${ws.key}`, { partLayer: 'WINGS' }));
      for (let v = 1; v <= 2; v++) {
        const vx = ws.sgn * ws.len * (0.28 + v * 0.24);
        const rib = makePartMesh(new THREE.CylinderGeometry(0.007, 0.007, ws.w * 0.74, 4), mats.gold, `MOD_FLY_WRIB_${ws.key}_${v}`, { partLayer: 'WINGS' });
        rib.position.set(vx, 0.02, 0.012);
        rib.rotation.z = -ws.sgn * 0.38;
        wg.add(rib);
      }
    }
    return;
  }

  if (backId === 'spider_brood_spinneret_sac') {
    const abBase = rig.bones.abdomenBase || rig.bones.pelvis;
    const spTip = rig.bones.spinneretTip || abBase;
    const abGrp = makeSlotGroup(abBase, 'slot_spdr_abdomen', 0, tracker);
    const spGrp = makeSlotGroup(spTip, 'slot_spdr_spinnerets', 0, tracker);
    const isNative = Boolean(rig.bones.abdomenBase);
    const zOff = isNative ? -0.18 : -0.44;
    const yOff = isNative ? 0.14 : 0.18;
    const sac = makePartMesh(new THREE.SphereGeometry(0.42, 16, 12), mats.darkArmor, 'MOD_SPDR_ABDOMEN_SAC');
    sac.scale.set(1.06, 0.96, 1.34);
    sac.position.set(0, yOff, zOff);
    abGrp.add(sac);
    const armorCap = makePartMesh(new THREE.DodecahedronGeometry(0.36, 1), mats.armor, 'MOD_SPDR_ABDOMEN_CAP');
    armorCap.scale.set(1.02, 0.62, 1.24);
    armorCap.position.set(0, yOff + 0.20, zOff + 0.04);
    abGrp.add(armorCap);
    // Glowing Crimson Widow Hourglass Marking on top + rear of abdomen!
    for (const triDir of [-1, 1]) {
      const hg = makePartMesh(new THREE.ConeGeometry(0.11, 0.17, 4), mats.ruby, `MOD_SPDR_HOURGLASS_${triDir < 0 ? 'F' : 'B'}`, { forceGlyph: '@' });
      hg.rotation.x = triDir < 0 ? Math.PI * 0.52 : -Math.PI * 0.48;
      hg.scale.set(1.1, 1.0, 0.35);
      hg.position.set(0, yOff + 0.36, zOff + triDir * 0.11);
      abGrp.add(hg);
    }
    for (let r = 0; r < 3; r++) {
      const rib = makePartMesh(new THREE.TorusGeometry(0.37 - r * 0.05, 0.024, 6, 14), r === 1 ? mats.ruby : mats.metal, `MOD_SPDR_AB_RIB_${r}`);
      rib.position.set(0, yOff + 0.02, zOff + 0.14 - r * 0.18);
      abGrp.add(rib);
    }
    for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
      const barb = makePartMesh(new THREE.ConeGeometry(0.042, 0.19, 5), mats.metal, `MOD_SPDR_AB_SPIKE_${side}`);
      barb.position.set(sgn * 0.34, yOff + 0.14, zOff - 0.08);
      barb.rotation.set(-0.35, 0, -sgn * 0.72);
      abGrp.add(barb);
      const spin = makePartMesh(new THREE.ConeGeometry(0.038, 0.18, 5), mats.ruby, `MOD_SPDR_SPINNERET_${side}`);
      spin.rotation.x = -Math.PI * 0.56;
      spin.position.set(sgn * 0.085, isNative ? -0.02 : yOff - 0.08, isNative ? -0.14 : zOff - 0.52);
      spGrp.add(spin);
    }
    return;
  }

  if (backId === 'scarab_gilded_shell_crest') {
    // Anatomically accurate Scarabaeidae convex split elytra meeting at dorsal midline suture + triangular scutellum + foldable veined hindwings!
    const abBase = rig.bones.abdomenBase || rig.bones.pelvis;
    const isNative = Boolean(rig.bones.abdomenBase);
    const baseG = makeSlotGroup(abBase, 'slot_bug_elytra_base', 0, tracker);
    const coreAb = makePartMesh(new THREE.SphereGeometry(0.29, 12, 9), mats.darkArmor, 'MOD_BUG_INNER_ABDOMEN');
    coreAb.scale.set(1.16, 0.66, 1.48);
    coreAb.position.set(0, isNative ? 0.04 : 0.06, isNative ? -0.22 : -0.34);
    baseG.add(coreAb);
    // Triangular golden Scutellum hinge shield sitting cleanly between pronotum & split elytra suture
    const scutellum = makePartMesh(new THREE.ConeGeometry(0.115, 0.18, 3), mats.gold, 'MOD_BUG_SCUTELLUM');
    scutellum.rotation.x = -Math.PI * 0.5;
    scutellum.scale.set(1.1, 1.0, 0.35);
    scutellum.position.set(0, isNative ? 0.25 : 0.28, isNative ? 0.04 : -0.08);
    baseG.add(scutellum);
    const solarCrest = makePartMesh(new THREE.OctahedronGeometry(0.078, 0), mats.glow, 'MOD_BUG_SOLAR_CORE', { forceGlyph: '@' });
    solarCrest.position.set(0, isNative ? 0.26 : 0.29, isNative ? 0.05 : -0.07);
    baseG.add(solarCrest);

    for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
      const eBone = rig.bones[`elytra_${side}`] || rig.addBone(`elytra_${side}`, abBase, sgn * 0.03, 0.19, 0.05);
      const eg = makeSlotGroup(eBone, `slot_bug_elytra_${side}`, sgn, tracker);
      // True Left (phiStart = PI/2) vs Right (phiStart = -PI/2) convex half-dome meeting seamlessly along x=0 suture!
      const phiStart = sgn > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
      const shell = makePartMesh(new THREE.SphereGeometry(0.35, 14, 10, phiStart, Math.PI, 0, Math.PI * 0.58), mats.armor, `MOD_BUG_ELYTRA_SHELL_${side}`);
      shell.scale.set(1.04, 0.72, 1.54);
      shell.position.set(0, -0.02, -0.28);
      eg.add(shell);
      // Raised gilded suture trim along the central seam + 3 longitudinal scarab striae ridges!
      const sutureTrim = makePartMesh(new THREE.BoxGeometry(0.028, 0.036, 0.76), mats.gold, `MOD_BUG_ELYTRA_TRIM_${side}`);
      sutureTrim.position.set(sgn * 0.022, 0.18, -0.28);
      eg.add(sutureTrim);
      for (let st = 0; st < 3; st++) {
        const uLat = 0.28 + st * 0.26;
        const striaCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(sgn * (0.08 + st * 0.075), 0.19 - st * 0.035, 0.02),
          new THREE.Vector3(sgn * (0.11 + st * 0.085), 0.21 - st * 0.045, -0.28),
          new THREE.Vector3(sgn * (0.07 + st * 0.060), 0.10 - st * 0.030, -0.62)
        ]);
        eg.add(makePartMesh(new THREE.TubeGeometry(striaCurve, 10, 0.012, 5, false), st === 0 ? mats.gold : mats.metal, `MOD_BUG_STRIA_${side}_${st}`));
        void uLat;
      }

      // Foldable translucent golden-amber membranous hindwing hinged cleanly under the elytron!
      // Extends along -Z when tucked inside closed shell, and sweeps wide outward (+sgn*X) when unfurled!
      const hwBone = rig.bones[`hindwing_${side}`] || rig.addBone(`hindwing_${side}`, abBase, sgn * 0.06, 0.15, 0.02);
      const hwg = makeSlotGroup(hwBone, `slot_bug_hindwing_${side}`, sgn, tracker);
      const hwPts = [
        [0, 0.02],
        [sgn * 0.30, 0.14],
        [sgn * 0.74, 0.18],
        [sgn * 0.90, 0.03],
        [sgn * 0.72, -0.14],
        [sgn * 0.36, -0.17],
        [sgn * 0.10, -0.08]
      ];
      const innerWing = makePartMesh(createExtrudedGeo(hwPts, 0.009, 0.002), mats.wing, `MOD_BUG_INNER_WING_${side}`, { partLayer: 'WINGS' });
      innerWing.position.set(0, 0, -0.06);
      innerWing.rotation.x = 0.12;
      hwg.add(innerWing);
      const costalCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.02, -0.05),
        new THREE.Vector3(sgn * 0.36, 0.14, -0.05),
        new THREE.Vector3(sgn * 0.84, 0.11, -0.05)
      ]);
      hwg.add(makePartMesh(new THREE.TubeGeometry(costalCurve, 8, 0.012, 5, false), mats.gold, `MOD_BUG_HW_SPAR_${side}`, { partLayer: 'WINGS' }));
      for (let v = 0; v < 3; v++) {
        const ang = -0.16 + v * 0.20;
        const veinLen = 0.44 + (1 - v * 0.16) * 0.30;
        const vein = makePartMesh(new THREE.CylinderGeometry(0.006, 0.009, veinLen, 4), mats.darkArmor, `MOD_BUG_HW_VEIN_${side}_${v}`, { partLayer: 'WINGS' });
        vein.position.set(sgn * veinLen * 0.50, Math.sin(ang) * veinLen * 0.32, -0.07);
        vein.rotation.z = sgn * (Math.PI * 0.5 - ang);
        hwg.add(vein);
      }
    }
    return;
  }

  if (backId === 'quad_spiked_tail' || backId === 'quad_feathered_tail') {
    const isSpiked = backId === 'quad_spiked_tail';
    const baseBone = rig.bones.tailBase || rig.bones.skirt_back || rig.bones.pelvis;
    const midBone = rig.bones.tailMid || rig.addBone('tailMid', baseBone, 0, -0.10, -0.34);
    const tipBone = rig.bones.tailTip || rig.addBone('tailTip', midBone, 0, 0.02, -0.32);
    const g0 = makeSlotGroup(baseBone, 'slot_quad_tail_0', 0, tracker);
    const g1 = makeSlotGroup(midBone, 'slot_quad_tail_1', 0, tracker);
    const g2 = makeSlotGroup(tipBone, 'slot_quad_tail_2', 0, tracker);
    if (!rig.isQuadruped) g0.rotation.y = -Math.PI * 0.5;
    const s0 = makePartMesh(new THREE.CylinderGeometry(0.056, 0.072, 0.36, 8), isSpiked ? mats.darkArmor : mats.cloth, 'MOD_QUAD_TAIL_BASE');
    s0.rotation.z = Math.PI * 0.5;
    s0.position.set(-0.17, 0, 0);
    g0.add(s0);
    const s1 = makePartMesh(new THREE.CylinderGeometry(0.042, 0.056, 0.34, 8), isSpiked ? mats.armor : mats.hair, 'MOD_QUAD_TAIL_MID');
    s1.rotation.z = Math.PI * 0.5;
    s1.position.set(-0.16, 0, 0);
    g1.add(s1);
    if (isSpiked) {
      const blade = makePartMesh(createExtrudedGeo([[0, 0.04], [-0.34, 0.14], [-0.46, 0], [-0.30, -0.11]], 0.026, 0.005), mats.metal, 'MOD_QUAD_TAIL_BLADE');
      g2.add(blade);
    } else {
      for (let f = -1; f <= 1; f++) {
        const plume = makePartMesh(new THREE.ConeGeometry(0.065, 0.38, 6), f === 0 ? mats.glow : mats.hair, `MOD_QUAD_TAIL_PLUME_${f + 1}`);
        plume.rotation.z = Math.PI * 0.45 + f * 0.14;
        plume.position.set(-0.18, 0.06 + Math.abs(f) * 0.03, f * 0.06);
        g2.add(plume);
      }
    }
    return;
  }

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
    // Articulated Multi-Segment Cloth Mesh Cape (zero-GC vertex wave propagation, shoulder-pinned!)
    const capeUpper = rig.addBone('cape_upper', chest, 0, 0.21, -0.09);
    const capeMid = rig.addBone('cape_mid', capeUpper, 0, -0.40, -0.06);
    const capeTail = rig.addBone('cape_tail', capeMid, 0, -0.42, -0.06);

    const gUp = makeSlotGroup(capeUpper, 'slot_cond_cape_upper', 0, tracker);
    // Tailored gilded collar clasp & shoulder mantle yoke (anchors cloth cleanly to shoulders)
    const claspL = makePartMesh(new THREE.OctahedronGeometry(0.044, 0), mats.gold, 'MOD_COND_CAPE_CLASP_L');
    claspL.position.set(0.185, 0.01, 0.05);
    gUp.add(claspL);
    const claspR = makePartMesh(new THREE.OctahedronGeometry(0.044, 0), mats.gold, 'MOD_COND_CAPE_CLASP_R');
    claspR.position.set(-0.185, 0.01, 0.05);
    gUp.add(claspR);
    const collarMantle = makePartMesh(new THREE.TorusGeometry(0.20, 0.036, 6, 12, Math.PI * 1.15), mats.darkCloth, 'MOD_COND_CAPE_YOKE');
    collarMantle.rotation.set(Math.PI * 0.5, 0, Math.PI * 0.92);
    collarMantle.position.set(0, 0.02, 0.02);
    gUp.add(collarMantle);

    // Continuous 6x8 multi-segment woven travel cloak mesh (outer fabric + subtle inner lining)
    const clothOuter = createSegmentedClothMesh({
      name: 'MOD_COND_CAPE_CLOTH_OUTER',
      material: mats.cloth,
      preset: 'woven_cloak',
      cols: 6,
      rows: 8,
      topWidth: 0.42,
      bottomWidth: 0.72,
      length: 1.06,
      shoulderWrap: 0.065,
      pleatAmp: 0.028,
      bodyClearanceZ: -0.10,
    });
    gUp.add(clothOuter);

    const clothLining = createSegmentedClothMesh({
      name: 'MOD_COND_CAPE_CLOTH_LINING',
      material: mats.darkCloth,
      preset: 'woven_cloak',
      cols: 6,
      rows: 8,
      topWidth: 0.37,
      bottomWidth: 0.64,
      length: 1.01,
      shoulderWrap: 0.055,
      pleatAmp: 0.022,
      zOffset: 0.018,
      bodyClearanceZ: -0.082,
    });
    gUp.add(clothLining);

    // Register cloth meshes on rig for zero-GC live kinematic stepping
    if (!rig.dynamicFxRefs) rig.dynamicFxRefs = {};
    if (!Array.isArray(rig.dynamicFxRefs.clothMeshes)) rig.dynamicFxRefs.clothMeshes = [];
    rig.dynamicFxRefs.clothMeshes.push(clothOuter, clothLining);

    // Subtle rest drape (hangs naturally downward along back — never a stiff horizontal slab!)
    capeUpper.rotation.set(0.04, 0.0, 0.0);
    capeMid.rotation.set(0.03, 0.0, 0.0);
    capeTail.rotation.set(0.02, 0.0, 0.0);
  } else if (backId === 'brine_admiral_cape_coat') {
    const grp = makeSlotGroup(back, 'slot_brine_cape', 0, tracker);
    const coatOuter = createSegmentedClothMesh({
      name: 'MOD_BRINE_CAPE_COAT',
      material: mats.cloth,
      preset: 'heavy_leather',
      cols: 6,
      rows: 8,
      topWidth: 0.72,
      bottomWidth: 1.04,
      length: 1.38,
      shoulderWrap: 0.085,
      pleatAmp: 0.022,
      bodyClearanceZ: -0.12,
    });
    const coatLining = createSegmentedClothMesh({
      name: 'MOD_BRINE_CAPE_LINING',
      material: mats.ruby,
      preset: 'heavy_leather',
      cols: 6,
      rows: 8,
      topWidth: 0.62,
      bottomWidth: 0.90,
      length: 1.30,
      shoulderWrap: 0.072,
      pleatAmp: 0.018,
      zOffset: 0.016,
      bodyClearanceZ: -0.104,
    });
    grp.add(coatOuter, coatLining);
    if (!rig.dynamicFxRefs) rig.dynamicFxRefs = {};
    if (!Array.isArray(rig.dynamicFxRefs.clothMeshes)) rig.dynamicFxRefs.clothMeshes = [];
    rig.dynamicFxRefs.clothMeshes.push(coatOuter, coatLining);
  } else if (backId === 'vespa_quad_wings') {
    // Swept-back predatory hornet blade wings with straight branching chitin veins & dark wingtip pterostigma!
    const upperPts = [[0, 0.02], [0.34, 0.24], [0.84, 0.44], [1.34, 0.54], [1.14, 0.26], [0.82, 0.05], [0.46, -0.05], [0.24, 0.00], [0.10, -0.08]];
    const lowerPts = [[0, 0.0], [0.30, 0.06], [0.74, -0.02], [1.00, -0.16], [0.76, -0.30], [0.44, -0.25], [0.18, -0.12]];
    const wingParent = rig.isQuadruped ? rig.addBone('wing_quad_anchor', chest, 0, 0.16, 0) : chest;
    if (rig.isQuadruped) wingParent.rotation.y = Math.PI * 0.5;
    for (const [key, sgn, isUp, rawPts, mat, yOff, rot] of [
      ['wing_UL',  1, true,  upperPts, mats.ivory, 0.23, [0.18,  0.58,  0.28]],
      ['wing_UR', -1, true,  upperPts, mats.ivory, 0.23, [0.18, -0.58, -0.28]],
      ['wing_LL',  1, false, lowerPts, mats.gold,  0.11, [0.12,  0.50, -0.18]],
      ['wing_LR', -1, false, lowerPts, mats.gold,  0.11, [0.12, -0.50,  0.18]]
    ]) {
      const wb = rig.addBone(key, wingParent, sgn * 0.13, yOff, -0.14);
      const grp = makeSlotGroup(wb, `slot_${key}`, sgn, tracker);
      const contour = sgn < 0 ? rawPts.slice().reverse().map(([x, y]) => [-x, y]) : rawPts;
      grp.add(makePartMesh(createExtrudedGeo(contour, isUp ? 0.015 : 0.013, 0.002), mat, `MOD_VESPA_${key.toUpperCase()}`, { partLayer: 'WINGS' }));
      const addForgeVein = (x0, y0, x1, y1, rad, vMat, vName) => {
        const line = new THREE.LineCurve3(new THREE.Vector3(sgn * x0, y0, 0.012), new THREE.Vector3(sgn * x1, y1, 0.012));
        grp.add(makePartMesh(new THREE.TubeGeometry(line, 2, rad, 4, false), vMat, vName, { partLayer: 'WINGS' }));
      };
      const costaSegs = isUp
        ? [[[0.0, 0.02], [0.34, 0.24]], [[0.34, 0.24], [0.84, 0.44]], [[0.84, 0.44], [1.34, 0.54]]]
        : [[[0.0, 0.0], [0.30, 0.06]], [[0.30, 0.06], [0.74, -0.02]], [[0.74, -0.02], [1.00, -0.16]]];
      for (let ci = 0; ci < costaSegs.length; ci++) {
        const [[x0, y0], [x1, y1]] = costaSegs[ci];
        addForgeVein(x0, y0, x1, y1, isUp ? 0.020 : 0.015, mats.darkCloth, `MOD_VESPA_COSTA_${key.toUpperCase()}_${ci}`);
      }
      const stigmaRaw = isUp
        ? [[0.72, 0.39], [1.06, 0.48], [1.00, 0.39], [0.68, 0.32]]
        : [[0.54, 0.01], [0.78, -0.04], [0.72, -0.10], [0.50, -0.05]];
      const stigmaContour = sgn < 0 ? stigmaRaw.slice().reverse().map(([x, y]) => [-x, y]) : stigmaRaw;
      const stigma = makePartMesh(createExtrudedGeo(stigmaContour, 0.026, 0.002), mats.darkCloth, `MOD_VESPA_STIGMA_${key.toUpperCase()}`, { partLayer: 'WINGS' });
      stigma.position.z = -0.004;
      grp.add(stigma);
      const veinSegs = isUp
        ? [
            [[0.04, 0.02], [0.56, 0.27]], [[0.56, 0.27], [1.00, 0.40]], [[1.00, 0.40], [1.31, 0.52]],
            [[0.56, 0.27], [0.94, 0.30]], [[0.94, 0.30], [1.22, 0.38]],
            [[0.06, 0.00], [0.48, 0.14]], [[0.48, 0.14], [0.88, 0.19]], [[0.88, 0.19], [1.14, 0.25]],
            [[0.08, -0.03], [0.44, 0.03]], [[0.44, 0.03], [0.78, 0.05]],
            [[0.56, 0.27], [0.48, 0.14]], [[0.74, 0.34], [0.88, 0.19]], [[0.48, 0.14], [0.44, 0.03]]
          ]
        : [
            [[0.04, 0.00], [0.46, -0.04]], [[0.46, -0.04], [0.96, -0.16]],
            [[0.46, -0.04], [0.76, -0.16]], [[0.06, -0.04], [0.42, -0.16]], [[0.42, -0.16], [0.74, -0.28]]
          ];
      for (let vi = 0; vi < veinSegs.length; vi++) {
        const [[x0, y0], [x1, y1]] = veinSegs[vi];
        addForgeVein(x0, y0, x1, y1, 0.010, mats.darkCloth, `MOD_VESPA_VEIN_${key.toUpperCase()}_${vi}`);
      }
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
      createUpwardLatheGeo([[0, 0.16], [0.36, 0.30], [0.74, 0.24], [0.88, 0.18], [1, 0.22]], 0.52, 8),
      mats.metal, 'MOD_BEAR_BACK_POT'
    );
    pot.position.set(0.04, -0.14, -0.22);
    pot.rotation.z = -0.18;
    grp.add(pot);
    const rim = makePartMesh(new THREE.CylinderGeometry(0.22, 0.19, 0.065, 8), mats.glow, 'MOD_BEAR_BACK_HONEY_RIM');
    rim.position.set(0.11, 0.35, -0.22);
    grp.add(rim);
    const drip = makePartMesh(new THREE.ConeGeometry(0.068, 0.18, 4), mats.glow, 'MOD_BEAR_BACK_DRIP');
    drip.rotation.x = Math.PI;
    drip.position.set(0.14, 0.21, -0.04);
    grp.add(drip);
    for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
      const strap = makePartMesh(new THREE.BoxGeometry(0.055, 0.42, 0.36), mats.darkArmor, `MOD_BEAR_PACK_STRAP_${side}`);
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
    const libCloak = createSegmentedClothMesh({
      name: 'MOD_LIB_CLOAK',
      material: mats.cloth,
      preset: 'woven_cloak',
      cols: 6,
      rows: 8,
      topWidth: 0.44,
      bottomWidth: 0.88,
      length: 1.08,
      shoulderWrap: 0.068,
      pleatAmp: 0.026,
      bodyClearanceZ: -0.11,
    });
    grp.add(libCloak);
    if (!rig.dynamicFxRefs) rig.dynamicFxRefs = {};
    if (!Array.isArray(rig.dynamicFxRefs.clothMeshes)) rig.dynamicFxRefs.clothMeshes = [];
    rig.dynamicFxRefs.clothMeshes.push(libCloak);
  } else if (backId === 'starweaver_cosmic_cloak') {
    const grp = makeSlotGroup(back, 'slot_star_cloak', 0, tracker);
    const starOuter = createSegmentedClothMesh({
      name: 'MOD_STAR_CLOAK_MAIN',
      material: mats.cloth,
      preset: 'silk_sash',
      cols: 6,
      rows: 8,
      topWidth: 0.48,
      bottomWidth: 1.02,
      length: 1.24,
      shoulderWrap: 0.075,
      pleatAmp: 0.032,
      bodyClearanceZ: -0.12,
    });
    const starInner = createSegmentedClothMesh({
      name: 'MOD_STAR_CLOAK_INNER',
      material: mats.armor,
      preset: 'silk_sash',
      cols: 6,
      rows: 8,
      topWidth: 0.38,
      bottomWidth: 0.84,
      length: 1.14,
      shoulderWrap: 0.062,
      pleatAmp: 0.024,
      zOffset: 0.016,
      bodyClearanceZ: -0.104,
    });
    grp.add(starOuter, starInner);
    if (!rig.dynamicFxRefs) rig.dynamicFxRefs = {};
    if (!Array.isArray(rig.dynamicFxRefs.clothMeshes)) rig.dynamicFxRefs.clothMeshes = [];
    rig.dynamicFxRefs.clothMeshes.push(starOuter, starInner);
    for (let i = 0; i < 3; i++) {
      const star = makePartMesh(new THREE.OctahedronGeometry(0.045, 0), mats.glow, `MOD_STAR_CLOAK_PIN_${i}`, { forceGlyph: '✦' });
      star.position.set((i - 1) * 0.26, -0.15 - i * 0.18, -0.18);
      grp.add(star);
    }
  }
}

// 11. RIGHT WEAPON & PARAMETRIC SWORD SMITH (Unified +Y Weapon Axis)
function buildCustomMat(baseMat, hex, patternOverride = null, forceGlow = false) {
  if (!hex || !/^#[0-9a-fA-F]{6}$/.test(hex)) {
    if (!patternOverride) return baseMat;
    return {
      ...baseMat,
      detailPattern: patternOverride === 'smooth' ? null : patternOverride
    };
  }
  return {
    ...baseMat,
    baseHex: hex,
    shadowHex: shadeHex(hex, 0.44),
    hiHex: shadeHex(hex, 1.30),
    detailPattern: patternOverride === 'smooth' ? null : (patternOverride || baseMat.detailPattern || null),
    emissive: forceGlow || baseMat.emissive
  };
}

function buildProceduralForgedSword(grp, wf, mats, prefix = 'FORGE_SWD') {
  const bLen = clampNum(wf?.bladeLen, 0.65, 1.55, 1.0);
  const bWid = clampNum(wf?.bladeWidth, 0.60, 1.65, 1.0);
  const bThk = clampNum(wf?.bladeThickness, 0.65, 1.60, 1.0);
  const gWid = clampNum(wf?.guardWidth, 0.60, 1.65, 1.0);
  const grLen = clampNum(wf?.gripLen, 0.70, 1.50, 1.0);
  const shape = wf?.bladeShape || 'broad_greatsword';
  const edge = wf?.edgeDetail || 'fullered';
  const gStyle = wf?.guardStyle || 'winged_dragon';
  const pStyle = wf?.pommelStyle || 'crystal_hex';
  const pat = wf?.detailPattern || 'blade_runes';

  const bladeMat = buildCustomMat(mats.metal, wf?.bladeHex, pat, false);
  const guardMat = buildCustomMat(mats.gold, wf?.guardHex, pat === 'smooth' ? null : 'filigree', false);
  const edgeMat = buildCustomMat(mats.glow, wf?.edgeHex, pat, true);
  const gripMat = buildCustomMat(mats.darkCloth, wf?.guardHex ? shadeHex(wf.guardHex, 0.35) : '', null, false);

  const gripSpan = 0.28 * grLen;
  const guardY = gripSpan * 0.46;
  const bladeStartY = guardY + 0.03;
  const bladeTotalH = 1.32 * bLen;

  // 1. Grip + wrap rings
  const grip = makePartMesh(new THREE.CylinderGeometry(0.017 * Math.sqrt(bThk), 0.021 * Math.sqrt(bThk), gripSpan, 8), gripMat, `${prefix}_GRIP`, { partLayer: 'SWORD' });
  grip.position.y = guardY - gripSpan * 0.52;
  grp.add(grip);
  const wrapCount = grLen > 1.15 ? 4 : 3;
  for (let i = 0; i < wrapCount; i++) {
    const ring = makePartMesh(new THREE.TorusGeometry(0.022 * Math.sqrt(bThk), 0.0055, 5, 10), guardMat, `${prefix}_GRIP_RING_${i}`, { partLayer: 'SWORD' });
    ring.rotation.x = Math.PI * 0.5;
    ring.position.y = (guardY - gripSpan * 0.85) + (i / Math.max(1, wrapCount - 1)) * (gripSpan * 0.68);
    grp.add(ring);
  }

  // 2. Pommel
  const pommelY = guardY - gripSpan - 0.025;
  if (pStyle === 'weighted_disk') {
    const disk = makePartMesh(new THREE.CylinderGeometry(0.044, 0.036, 0.034, 10), guardMat, `${prefix}_POMMEL`, { partLayer: 'SWORD' });
    disk.rotation.x = Math.PI * 0.5;
    disk.position.y = pommelY;
    grp.add(disk);
  } else if (pStyle === 'spiked_crown') {
    for (const sgn of [-1, 0, 1]) {
      const spk = makePartMesh(new THREE.ConeGeometry(0.016, 0.075, 5), guardMat, `${prefix}_POMMEL_SPK_${sgn + 1}`, { partLayer: 'SWORD' });
      spk.rotation.x = Math.PI;
      spk.rotation.z = sgn * 0.48;
      spk.position.set(sgn * 0.026, pommelY - 0.01, 0);
      grp.add(spk);
    }
  } else if (pStyle === 'claw_fang') {
    const claw = makePartMesh(new THREE.ConeGeometry(0.028, 0.11, 5), bladeMat, `${prefix}_POMMEL`, { partLayer: 'SWORD' });
    claw.rotation.x = Math.PI;
    claw.rotation.z = 0.24;
    claw.position.set(0.01, pommelY - 0.02, 0);
    grp.add(claw);
  } else {
    const gem = makePartMesh(new THREE.OctahedronGeometry(0.036, 0), edgeMat, `${prefix}_POMMEL`, { partLayer: 'SWORD' });
    gem.scale.set(0.95, 1.25, 0.85);
    gem.position.y = pommelY;
    grp.add(gem);
  }

  // 3. Crossguard
  if (gStyle === 'cruciform') {
    const gw = 0.22 * gWid;
    const barGeo = createExtrudedGeo([
      [-gw, 0.018], [-gw * 0.72, 0.032], [0, 0.042], [gw * 0.72, 0.032], [gw, 0.018],
      [gw * 0.85, -0.024], [0, -0.030], [-gw * 0.85, -0.024]
    ], 0.028 * bThk, 0.006);
    const bar = makePartMesh(barGeo, guardMat, `${prefix}_GUARD`, { partLayer: 'SWORD' });
    bar.position.y = guardY;
    grp.add(bar);
  } else if (gStyle === 'ring_tsuba') {
    const tsuba = makePartMesh(new THREE.CylinderGeometry(0.075 * gWid, 0.075 * gWid, 0.022, 12), guardMat, `${prefix}_GUARD`, { partLayer: 'SWORD' });
    tsuba.position.y = guardY;
    grp.add(tsuba);
    const habaki = makePartMesh(new THREE.BoxGeometry(0.056 * bWid, 0.052, 0.030 * bThk), guardMat, `${prefix}_HABAKI`, { partLayer: 'SWORD' });
    habaki.position.y = guardY + 0.032;
    grp.add(habaki);
  } else if (gStyle === 'horned_barbed') {
    const gw = 0.21 * gWid;
    const gGeo = createExtrudedGeo([
      [-gw, -0.06], [-gw * 0.88, 0.09], [-gw * 0.48, 0.025], [0, 0.058],
      [gw * 0.48, 0.025], [gw * 0.88, 0.09], [gw, -0.06],
      [gw * 0.66, -0.018], [0, -0.042], [-gw * 0.66, -0.018]
    ], 0.028 * bThk, 0.006);
    const guard = makePartMesh(gGeo, guardMat, `${prefix}_GUARD`, { partLayer: 'SWORD' });
    guard.position.y = guardY;
    grp.add(guard);
  } else if (gStyle === 'basket_cage') {
    const tsuba = makePartMesh(new THREE.CylinderGeometry(0.062 * gWid, 0.056 * gWid, 0.020, 10), guardMat, `${prefix}_GUARD`, { partLayer: 'SWORD' });
    tsuba.position.y = guardY;
    grp.add(tsuba);
    const hoop = makePartMesh(new THREE.TorusGeometry(gripSpan * 0.48, 0.011, 6, 12, Math.PI), guardMat, `${prefix}_BASKET_BOW`, { partLayer: 'SWORD' });
    hoop.rotation.z = -Math.PI * 0.5;
    hoop.position.set(0.034 * gWid, guardY - gripSpan * 0.48, 0);
    grp.add(hoop);
  } else if (gStyle === 'split_fang') {
    for (const sgn of [-1, 1]) {
      const fang = makePartMesh(new THREE.ConeGeometry(0.026 * gWid, 0.16 * gWid, 5), guardMat, `${prefix}_GUARD_FANG_${sgn > 0 ? 'L' : 'R'}`, { partLayer: 'SWORD' });
      fang.rotation.z = -sgn * 1.15;
      fang.position.set(sgn * 0.095 * gWid, guardY + 0.025, 0);
      grp.add(fang);
    }
    const gGem = makePartMesh(new THREE.OctahedronGeometry(0.028, 0), edgeMat, `${prefix}_GUARD_GEM`, { partLayer: 'SWORD' });
    gGem.position.set(0, guardY + 0.018, 0.018);
    grp.add(gGem);
  } else {
    // winged_dragon
    const gw = 0.205 * gWid;
    const guardGeo = createExtrudedGeo([
      [-gw, 0.11], [-gw * 0.58, 0.038], [-0.045, 0.068], [0, 0.105],
      [0.045, 0.068], [gw * 0.58, 0.038], [gw, 0.11],
      [gw * 0.70, 0.008], [0.055, -0.024], [0, -0.032], [-0.055, -0.024], [-gw * 0.70, 0.008]
    ], 0.026 * bThk, 0.006);
    const guard = makePartMesh(guardGeo, guardMat, `${prefix}_GUARD`, { partLayer: 'SWORD' });
    guard.position.y = guardY;
    grp.add(guard);
    const gem = makePartMesh(new THREE.OctahedronGeometry(0.026, 0), edgeMat, `${prefix}_GUARD_GEM`, { partLayer: 'SWORD' });
    gem.position.set(0, guardY + 0.026, 0.018);
    grp.add(gem);
  }

  // 4. Blade Profile
  let tipX = 0;
  let tipY = bladeStartY + bladeTotalH;
  const hw = 0.048 * bWid;
  const depth = 0.020 * bThk;
  const bevel = 0.0055 * Math.sqrt(bThk);

  if (shape === 'curved_katana') {
    const curveOffset = 0.115 * bLen;
    tipX = curveOffset;
    const pts = [];
    for (let i = 0; i <= 6; i++) {
      const u = i / 6;
      const sway = Math.pow(u, 1.85) * curveOffset;
      const w = hw * 0.62 * (1 - u * 0.42);
      pts.push([sway - w, bladeStartY + u * bladeTotalH]);
    }
    pts.push([curveOffset + hw * 0.25, tipY + 0.05]);
    for (let i = 6; i >= 0; i--) {
      const u = i / 6;
      const sway = Math.pow(u, 1.85) * curveOffset;
      const w = hw * 0.68 * (1 - u * 0.36);
      pts.push([sway + w, bladeStartY + u * bladeTotalH]);
    }
    grp.add(makePartMesh(createExtrudedGeo(pts, depth * 0.85, bevel * 0.85), bladeMat, `${prefix}_BLADE`, { partLayer: 'SWORD' }));
  } else if (shape === 'wavy_flamberge') {
    const leftPts = [];
    const rightPts = [];
    const steps = 14;
    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      const y = bladeStartY + u * bladeTotalH * 0.94;
      const taper = 1 - u * 0.46;
      const wave = Math.sin(u * Math.PI * 5.0) * hw * 0.34 * taper;
      const baseW = hw * taper;
      leftPts.push([-(baseW + wave), y]);
      rightPts.push([baseW - wave, y]);
    }
    const pts = [...leftPts, [0, tipY], ...rightPts.reverse()];
    grp.add(makePartMesh(createExtrudedGeo(pts, depth, bevel), bladeMat, `${prefix}_BLADE`, { partLayer: 'SWORD' }));
  } else if (shape === 'twin_fang') {
    for (const sgn of [-1, 1]) {
      const tineGeo = createExtrudedGeo([
        [sgn * 0.012 * bWid, bladeStartY],
        [sgn * hw * 1.15, bladeStartY + bladeTotalH * 0.12],
        [sgn * hw * 1.05, bladeStartY + bladeTotalH * 0.72],
        [sgn * hw * 0.58, tipY + 0.02],
        [sgn * hw * 0.26, bladeStartY + bladeTotalH * 0.68],
        [sgn * 0.018 * bWid, bladeStartY + bladeTotalH * 0.14]
      ], depth, bevel);
      grp.add(makePartMesh(tineGeo, bladeMat, `${prefix}_FANG_${sgn > 0 ? 'L' : 'R'}`, { partLayer: 'SWORD' }));
    }
    const core = makePartMesh(
      createExtrudedGeo([[-0.014 * bWid, bladeStartY + 0.04], [0.014 * bWid, bladeStartY + 0.04], [0.008 * bWid, bladeStartY + bladeTotalH * 0.78], [-0.008 * bWid, bladeStartY + bladeTotalH * 0.78]], depth * 0.55, 0.002),
      edgeMat, `${prefix}_RUNE_CORE`, { partLayer: 'SWORD' }
    );
    grp.add(core);
  } else if (shape === 'serrated_cleaver') {
    const pts = [
      [-hw * 0.75, bladeStartY],
      [-hw * 0.85, bladeStartY + bladeTotalH * 0.62],
      [-hw * 0.45, bladeStartY + bladeTotalH * 0.88],
      [hw * 0.95, tipY],
      [hw * 1.55, bladeStartY + bladeTotalH * 0.84],
      [hw * 1.10, bladeStartY + bladeTotalH * 0.64],
      [hw * 1.38, bladeStartY + bladeTotalH * 0.52],
      [hw * 0.98, bladeStartY + bladeTotalH * 0.40],
      [hw * 1.28, bladeStartY + bladeTotalH * 0.28],
      [hw * 0.82, bladeStartY + bladeTotalH * 0.16],
      [hw * 0.95, bladeStartY]
    ];
    tipX = hw * 0.95;
    grp.add(makePartMesh(createExtrudedGeo(pts, depth * 1.25, bevel), bladeMat, `${prefix}_BLADE`, { partLayer: 'SWORD' }));
  } else if (shape === 'needle_rapier') {
    const pts = [
      [-hw * 0.55, bladeStartY], [hw * 0.55, bladeStartY],
      [hw * 0.42, bladeStartY + bladeTotalH * 0.16], [hw * 0.24, bladeStartY + bladeTotalH * 0.68],
      [0, tipY + 0.08],
      [-hw * 0.24, bladeStartY + bladeTotalH * 0.68], [-hw * 0.42, bladeStartY + bladeTotalH * 0.16]
    ];
    tipY += 0.08;
    grp.add(makePartMesh(createExtrudedGeo(pts, depth * 0.75, bevel * 0.75), bladeMat, `${prefix}_BLADE`, { partLayer: 'SWORD' }));
  } else if (shape === 'crescent_scimitar') {
    tipX = 0.22 * bLen;
    const pts = [
      [-hw * 0.55, bladeStartY],
      [0.01 * bLen, bladeStartY + bladeTotalH * 0.38],
      [0.08 * bLen, bladeStartY + bladeTotalH * 0.70],
      [tipX, tipY],
      [tipX + hw * 0.95, bladeStartY + bladeTotalH * 0.80],
      [0.18 * bLen + hw * 1.15, bladeStartY + bladeTotalH * 0.55],
      [0.07 * bLen + hw * 0.85, bladeStartY + bladeTotalH * 0.28],
      [hw * 0.72, bladeStartY]
    ];
    grp.add(makePartMesh(createExtrudedGeo(pts, depth * 0.95, bevel), bladeMat, `${prefix}_BLADE`, { partLayer: 'SWORD' }));
  } else if (shape === 'runic_claymore') {
    const pts = [
      [-hw * 0.82, bladeStartY], [hw * 0.82, bladeStartY],
      [hw * 1.05, bladeStartY + bladeTotalH * 0.15], [hw * 0.78, bladeStartY + bladeTotalH * 0.24],
      [hw * 0.94, bladeStartY + bladeTotalH * 0.78], [0, tipY],
      [-hw * 0.94, bladeStartY + bladeTotalH * 0.78], [-hw * 0.78, bladeStartY + bladeTotalH * 0.24],
      [-hw * 1.05, bladeStartY + bladeTotalH * 0.15]
    ];
    grp.add(makePartMesh(createExtrudedGeo(pts, depth * 1.1, bevel), bladeMat, `${prefix}_BLADE`, { partLayer: 'SWORD' }));
  } else {
    // broad_greatsword
    const pts = [
      [-hw * 0.92, bladeStartY], [hw * 0.92, bladeStartY],
      [hw * 1.24, bladeStartY + bladeTotalH * 0.12], [hw * 0.95, bladeStartY + bladeTotalH * 0.22],
      [hw * 1.12, bladeStartY + bladeTotalH * 0.42], [hw * 0.86, bladeStartY + bladeTotalH * 0.76],
      [0, tipY],
      [-hw * 0.86, bladeStartY + bladeTotalH * 0.76], [-hw * 1.12, bladeStartY + bladeTotalH * 0.42],
      [-hw * 0.95, bladeStartY + bladeTotalH * 0.22], [-hw * 1.24, bladeStartY + bladeTotalH * 0.12]
    ];
    grp.add(makePartMesh(createExtrudedGeo(pts, depth, bevel), bladeMat, `${prefix}_BLADE`, { partLayer: 'SWORD' }));
  }

  // 5. Edge & Fuller Detail
  if (edge === 'fullered' && shape !== 'twin_fang') {
    const fullerGeo = createExtrudedGeo([
      [-hw * 0.34, bladeStartY + 0.06], [hw * 0.34, bladeStartY + 0.06],
      [tipX * 0.72 + hw * 0.18, bladeStartY + bladeTotalH * 0.74],
      [tipX * 0.72 - hw * 0.18, bladeStartY + bladeTotalH * 0.74]
    ], depth * 1.32, 0.002);
    grp.add(makePartMesh(fullerGeo, guardMat, `${prefix}_FULLER`, { partLayer: 'SWORD' }));
  } else if (edge === 'runic_core' && shape !== 'twin_fang') {
    const coreGeo = createExtrudedGeo([
      [-hw * 0.24, bladeStartY + 0.06], [hw * 0.24, bladeStartY + 0.06],
      [tipX * 0.85, bladeStartY + bladeTotalH * 0.88]
    ], depth * 1.48, 0.002);
    grp.add(makePartMesh(coreGeo, edgeMat, `${prefix}_RUNE_CORE`, { partLayer: 'SWORD' }));
  } else if (edge === 'serrated') {
    const teethCount = 6;
    for (let t = 0; t < teethCount; t++) {
      const u = 0.16 + (t / teethCount) * 0.64;
      const tooth = makePartMesh(new THREE.ConeGeometry(0.020 * bWid, 0.048 * bWid, 4), edgeMat, `${prefix}_TOOTH_${t}`, { partLayer: 'SWORD' });
      tooth.rotation.z = -Math.PI * 0.45;
      tooth.position.set(tipX * Math.pow(u, 1.5) + hw * 0.92, bladeStartY + u * bladeTotalH, 0);
      grp.add(tooth);
    }
  }

  return [tipX, tipY, 0];
}

function attachWeaponRPart(rig, weaponId, mats, tracker, weaponForge = null) {
  const wb = rig.bones.weapon_R;
  if (weaponId === 'none') {
    const tp = rig.isQuadruped ? [0.14, -0.08, 0.02] : [0, 0.14, 0.10];
    rig.addSocket('WEAPON_TIP_R', wb, tp[0], tp[1], tp[2]);
    return;
  }
  if (isCanonicalPartId(weaponId)) {
    attachCanonicalPartToRig(rig, weaponId, mats, tracker);
    const tp = rig.isQuadruped ? [0.14, -0.08, 0.02] : [0, 1.12, 0];
    rig.addSocket('WEAPON_TIP_R', wb, tp[0], tp[1], tp[2]);
    return;
  }
  const grp = makeSlotGroup(wb, 'slot_weaponR', 0, tracker);
  if (rig.isQuadruped) grp.rotation.y = Math.PI * 0.5;
  let tipPos = [0, 0.14, 0.10];

  if (weaponId === 'custom_forged_sword') {
    tipPos = buildProceduralForgedSword(grp, weaponForge || DEFAULT_WEAPON_FORGE, mats, 'MOD_CUSTOM_SWD_R');
  } else if (weaponId === 'claymore_sunburst') {
    tipPos = buildProceduralForgedSword(grp, {
      ...DEFAULT_WEAPON_FORGE,
      bladeShape: 'runic_claymore', bladeLen: 1.15, bladeWidth: 1.15, guardStyle: 'cruciform', guardWidth: 1.25, edgeDetail: 'fullered', pommelStyle: 'weighted_disk'
    }, mats, 'MOD_CLAYMORE_R');
  } else if (weaponId === 'obsidian_flamberge') {
    tipPos = buildProceduralForgedSword(grp, {
      ...DEFAULT_WEAPON_FORGE,
      bladeShape: 'wavy_flamberge', bladeLen: 1.18, bladeWidth: 1.10, guardStyle: 'horned_barbed', guardWidth: 1.20, edgeDetail: 'runic_core', pommelStyle: 'spiked_crown', detailPattern: 'dragon_scales'
    }, mats, 'MOD_FLAMBERGE_R');
  } else if (weaponId === 'crimson_scimitar') {
    tipPos = buildProceduralForgedSword(grp, {
      ...DEFAULT_WEAPON_FORGE,
      bladeShape: 'crescent_scimitar', bladeLen: 1.02, bladeWidth: 1.18, guardStyle: 'winged_dragon', guardWidth: 0.95, edgeDetail: 'fullered', pommelStyle: 'claw_fang'
    }, mats, 'MOD_SCIMITAR_R');
  } else if (weaponId === 'twin_fang_greatsword') {
    tipPos = buildProceduralForgedSword(grp, {
      ...DEFAULT_WEAPON_FORGE,
      bladeShape: 'twin_fang', bladeLen: 1.12, bladeWidth: 1.18, guardStyle: 'split_fang', guardWidth: 1.20, edgeDetail: 'runic_core', pommelStyle: 'spiked_crown'
    }, mats, 'MOD_TWINFANG_R');
  } else if (weaponId === 'duelist_basket_rapier') {
    tipPos = buildProceduralForgedSword(grp, {
      ...DEFAULT_WEAPON_FORGE,
      bladeShape: 'needle_rapier', bladeLen: 1.10, bladeWidth: 0.80, guardStyle: 'basket_cage', guardWidth: 1.05, edgeDetail: 'clean', pommelStyle: 'weighted_disk', detailPattern: 'filigree'
    }, mats, 'MOD_RAPIER_R');
  } else if (weaponId === 'serrated_saw_cleaver') {
    tipPos = buildProceduralForgedSword(grp, {
      ...DEFAULT_WEAPON_FORGE,
      bladeShape: 'serrated_cleaver', bladeLen: 0.96, bladeWidth: 1.32, bladeThickness: 1.25, guardStyle: 'horned_barbed', guardWidth: 1.10, edgeDetail: 'serrated', pommelStyle: 'claw_fang', detailPattern: 'plate_ribs'
    }, mats, 'MOD_CLEAVER_R');
  } else if (weaponId === 'jade_dragon_odachi') {
    tipPos = buildProceduralForgedSword(grp, {
      ...DEFAULT_WEAPON_FORGE,
      bladeShape: 'curved_katana', bladeLen: 1.35, bladeWidth: 1.15, guardStyle: 'ring_tsuba', gripLen: 1.32, edgeDetail: 'runic_core', pommelStyle: 'weighted_disk', detailPattern: 'dragon_scales'
    }, mats, 'MOD_ODACHI_R');
  } else if (weaponId === 'lina_royal_solar_blade') {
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
    // Bottom-haft gripped Honeypot Great-Hammer (grip at y = 0, pommel at y = -0.22, massive head at far tip y = +1.22!)
    const shaft = makePartMesh(new THREE.CylinderGeometry(0.048, 0.056, 1.44, 8), mats.metal, 'MOD_BEAR_HAMMER_SHAFT', { partLayer: 'SWORD' });
    shaft.position.set(0, 0.52, 0);
    grp.add(shaft);
    const gripWrap = makePartMesh(new THREE.CylinderGeometry(0.062, 0.062, 0.22, 8), mats.armor, 'MOD_BEAR_HAMMER_GRIP', { partLayer: 'SWORD' });
    gripWrap.position.set(0, 0.02, 0);
    grp.add(gripWrap);
    const pommel = makePartMesh(new THREE.ConeGeometry(0.074, 0.14, 6), mats.gold, 'MOD_BEAR_HAMMER_POMMEL', { partLayer: 'SWORD' });
    pommel.rotation.x = Math.PI;
    pommel.position.set(0, -0.22, 0);
    grp.add(pommel);
    const headY = 1.22;
    const headPot = makePartMesh(
      createUpwardLatheGeo([[0, 0.20], [0.36, 0.34], [0.74, 0.29], [0.88, 0.20], [1, 0.24]], 0.70, 8),
      mats.armor, 'MOD_BEAR_HAMMER_POT_HEAD', { partLayer: 'SWORD' }
    );
    headPot.rotation.z = Math.PI * 0.5;
    headPot.position.set(0.35, headY, 0);
    grp.add(headPot);
    for (const hx of [-0.17, 0.17]) {
      const hoop = makePartMesh(new THREE.CylinderGeometry(0.30, 0.30, 0.07, 8, 1, true), mats.metal, `MOD_BEAR_HAMMER_HOOP_${hx > 0 ? 'L' : 'R'}`, { partLayer: 'SWORD' });
      hoop.rotation.z = Math.PI * 0.5;
      hoop.position.set(hx, headY, 0);
      grp.add(hoop);
    }
    const strikeCap = makePartMesh(new THREE.CylinderGeometry(0.27, 0.21, 0.10, 8), mats.redArmor, 'MOD_BEAR_HAMMER_STRIKE_CAP', { partLayer: 'SWORD' });
    strikeCap.rotation.z = Math.PI * 0.5;
    strikeCap.position.set(0.34, headY, 0);
    grp.add(strikeCap);
    for (const fSgn of [-1, 1]) {
      const flange = makePartMesh(
        createExtrudedGeo([[-0.11, 0], [0.11, 0], [0.14, 0.22], [0, 0.30], [-0.14, 0.22]], 0.050, 0.008),
        mats.gold, `MOD_BEAR_HAMMER_FLANGE_${fSgn > 0 ? 'F' : 'B'}`, { partLayer: 'SWORD' }
      );
      flange.position.set(0.02, headY + 0.14, fSgn * 0.24);
      flange.rotation.x = fSgn * 0.42;
      grp.add(flange);
    }
    const honeyRim = makePartMesh(new THREE.CylinderGeometry(0.22, 0.19, 0.11, 8), mats.glow, 'MOD_BEAR_HAMMER_HONEY_RIM', { partLayer: 'SWORD' });
    honeyRim.rotation.z = Math.PI * 0.5;
    honeyRim.position.set(-0.33, headY, 0);
    grp.add(honeyRim);
    const honeyDrip = makePartMesh(new THREE.ConeGeometry(0.075, 0.24, 4), mats.glow, 'MOD_BEAR_HAMMER_HONEY_DRIP', { partLayer: 'SWORD' });
    honeyDrip.position.set(-0.20, headY - 0.26, 0.10);
    honeyDrip.rotation.z = Math.PI;
    grp.add(honeyDrip);
    for (let b = 0; b < 3; b++) {
      const ba = (b / 3) * Math.PI * 2;
      const bee = makePartMesh(new THREE.OctahedronGeometry(0.044, 0), mats.glow, `MOD_BEAR_HAMMER_BEE_${b}`, { partLayer: 'SWORD' });
      bee.scale.set(0.85, 0.85, 1.5);
      bee.position.set(Math.cos(ba) * 0.36, headY + 0.06 + Math.sin(ba) * 0.26, Math.sin(ba * 2) * 0.22);
      grp.add(bee);
    }
    tipPos = [0, 1.48, 0];
  }

  rig.addSocket('WEAPON_TIP_R', grp, tipPos[0], tipPos[1], tipPos[2]);
}

// 12. LEFT WEAPON / OFF-HAND
function attachWeaponLPart(rig, weaponId, mats, tracker, weaponForgeL = null) {
  const wb = rig.bones.weapon_L;
  if (weaponId === 'none') {
    const cp = rig.isQuadruped ? [0.12, -0.06, 0.0] : [0, -0.04, 0.14];
    rig.addSocket('HAND_CAST_L', wb, cp[0], cp[1], cp[2]);
    return;
  }
  if (isCanonicalPartId(weaponId)) {
    attachCanonicalPartToRig(rig, weaponId, mats, tracker);
    const cp = rig.isQuadruped ? [0.12, -0.06, 0.0] : (rig.bones.staff_ctrl ? [0, 0.88, 0] : [0, 0.42, 0.16]);
    rig.addSocket('HAND_CAST_L', rig.bones.staff_ctrl || wb, cp[0], cp[1], cp[2]);
    return;
  }
  const grp = makeSlotGroup(wb, 'slot_weaponL', 0, tracker);
  if (rig.isQuadruped) grp.rotation.y = Math.PI * 0.5;
  let castPos = [0, -0.04, 0.14];

  if (weaponId === 'custom_forged_blade_L') {
    castPos = buildProceduralForgedSword(grp, weaponForgeL || { ...DEFAULT_WEAPON_FORGE, bladeLen: 0.78 }, mats, 'MOD_CUSTOM_SWD_L');
  } else if (weaponId === 'parrying_main_gauche') {
    castPos = buildProceduralForgedSword(grp, {
      ...DEFAULT_WEAPON_FORGE,
      bladeShape: 'needle_rapier', bladeLen: 0.72, bladeWidth: 0.90, guardStyle: 'basket_cage', guardWidth: 1.10, gripLen: 0.85, edgeDetail: 'fullered', pommelStyle: 'weighted_disk', detailPattern: 'filigree'
    }, mats, 'MOD_MAINGAUCHE_L');
  } else if (weaponId === 'twin_scimitar_offhand') {
    castPos = buildProceduralForgedSword(grp, {
      ...DEFAULT_WEAPON_FORGE,
      bladeShape: 'crescent_scimitar', bladeLen: 0.88, bladeWidth: 1.05, guardStyle: 'horned_barbed', guardWidth: 0.95, gripLen: 0.90, edgeDetail: 'runic_core', pommelStyle: 'claw_fang'
    }, mats, 'MOD_SCIMITAR_L');
  } else if (weaponId === 'thorned_tower_shield') {
    const shieldGeo = createExtrudedGeo([
      [-0.22, 0.24], [0.22, 0.24], [0.24, -0.02], [0.14, -0.26], [0, -0.36], [-0.14, -0.26], [-0.24, -0.02]
    ], 0.045, 0.010);
    const shield = makePartMesh(shieldGeo, mats.armor, 'MOD_HEATER_SHIELD_L');
    shield.position.set(0.06, 0.02, 0.13);
    shield.rotation.y = 0.25;
    grp.add(shield);
    const rim = makePartMesh(createExtrudedGeo([[-0.10, 0.18], [0.10, 0.18], [0.06, -0.22], [0, -0.28], [-0.06, -0.22]], 0.056, 0.005), mats.gold, 'MOD_HEATER_CREST_L');
    rim.position.set(0.06, 0.02, 0.145);
    rim.rotation.y = 0.25;
    grp.add(rim);
    const boss = makePartMesh(new THREE.ConeGeometry(0.068, 0.15, 6), mats.metal, 'MOD_HEATER_BOSS_L');
    boss.rotation.x = Math.PI * 0.5;
    boss.position.set(0.08, 0.02, 0.20);
    grp.add(boss);
    castPos = [0.08, 0.02, 0.28];
  } else if (weaponId === 'lina_solar_orb') {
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

  rig.addSocket('HAND_CAST_L', grp, castPos[0], castPos[1], castPos[2]);
}

// 13. AMBIENT FLOATING AURA ACCENTS
function attachAuraPart(rig, auraId, mats, tracker) {
  if (auraId === 'none') return;
  if (isCanonicalPartId(auraId)) {
    attachCanonicalPartToRig(rig, auraId, mats, tracker);
    return;
  }
  const auraParent = rig.bones.chest || rig.bones.core || rig.rootGroup;
  const auraBone = rig.addBone('aura_orbit', auraParent, 0, rig.isOrbEntity ? 0 : 0.12, 0);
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
  const prevClothMeshes = Array.isArray(rig.dynamicFxRefs?.clothMeshes) ? rig.dynamicFxRefs.clothMeshes : [];
  rig.dynamicFxRefs = { companionOrbit: null, tetherMeshes: [], overlayGroup: null, clothMeshes: prevClothMeshes };

  const glowHex = mats.glowHex || '#38bdf8';

  // 1. 3D ORBITING COMPANIONS (e.g. Lina's Twin Flying Flame Dragons — clickable & per-part recolorable!)
  const compId = recipe.parts?.companions || 'none';
  if (compId !== 'none') {
    const orbitGrp = new THREE.Group();
    orbitGrp.name = 'fx_companions_3d';
    orbitGrp.userData.forgeSlot = 'companions';
    orbitGrp.position.set(0, 1.15, 0);
    fxGroup.add(orbitGrp);
    rig.dynamicFxRefs.companionOrbit = orbitGrp;

    const compTweak = recipe.partTweaks?.companions || {};
    const compTintHex = (typeof compTweak.tintHex === 'string' && /^#[0-9a-fA-F]{6}$/.test(compTweak.tintHex)) ? compTweak.tintHex : null;
    const compAccentHex = (typeof compTweak.accentHex === 'string' && /^#[0-9a-fA-F]{6}$/.test(compTweak.accentHex)) ? compTweak.accentHex : null;
    const customCompPal = compTintHex ? resolveEnergyPalette('match_glow', compTintHex) : null;
    if (customCompPal && compAccentHex) customCompPal.core = compAccentHex;

    if (compId === 'lina_twin_dragons') {
      const p = customCompPal || ENERGY_TYPES.solar_flame;
      orbitGrp.userData.isFigureEight = true;
      for (let d = 0; d < 2; d++) {
        const headA = d * Math.PI + 0.72;
        const arcSpan = Math.PI * 0.96;
        const pts = [];
        for (let i = 0; i <= 22; i++) {
          const u = i / 22;
          const a = headA - (1 - u) * arcSpan;
          // True 3D Infinity Figure-8 (Lemniscate / Lissajous 1:2) sweeping cleanly around wings & waist
          const x = Math.sin(a) * 1.24;
          const y = Math.sin(a * 2.0) * 0.56;
          const z = Math.cos(a) * 0.64;
          pts.push(new THREE.Vector3(x, y, z));
        }
        const curve = new THREE.CatmullRomCurve3(pts);
        orbitGrp.add(makeFxMesh3D(new THREE.TubeGeometry(curve, 32, 0.056, 7, false), p.outer, p.mid, `FX_DRAGON_BODY_${d}`, 0.96));
        orbitGrp.add(makeFxMesh3D(new THREE.TubeGeometry(curve, 28, 0.028, 6, false), p.core, p.core, `FX_DRAGON_CORE_${d}`, 0.98));

        const headPos = pts[pts.length - 1];
        const prevPos = pts[pts.length - 2];
        const headGrp = new THREE.Group();
        headGrp.position.copy(headPos);
        headGrp.lookAt(headPos.clone().add(headPos.clone().sub(prevPos)));
        const snout = makeFxMesh3D(new THREE.ConeGeometry(0.095, 0.29, 6), p.mid, p.outer, `FX_DRAGON_HEAD_${d}`);
        snout.rotation.x = Math.PI * 0.5;
        headGrp.add(snout);
        for (const hs of [-1, 1]) {
          const horn = makeFxMesh3D(new THREE.ConeGeometry(0.018, 0.19, 5), p.core, p.mid, `FX_DRAGON_HORN_${d}_${hs}`);
          horn.position.set(hs * 0.055, 0.045, -0.07);
          horn.rotation.set(-0.75, 0, hs * 0.35);
          headGrp.add(horn);
        }
        orbitGrp.add(headGrp);
      }
    } else if (compId === 'frost_cryo_shards') {
      const p = customCompPal || ENERGY_TYPES.cryo_frost;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const m = makeFxMesh3D(new THREE.OctahedronGeometry(0.068, 0), p.mid, p.core, `FX_FROST_SHARD_${i}`, 0.9);
        m.scale.set(0.55, 1.8, 0.55);
        m.position.set(Math.cos(a) * 0.72, Math.sin(a * 2) * 0.24, Math.sin(a) * 0.72);
        orbitGrp.add(m);
      }
    } else if (compId === 'moonhowl_astral_wisps') {
      const p = customCompPal || ENERGY_TYPES.astral_lunar;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const isCrescent = i % 2 === 0;
        const geo = isCrescent ? new THREE.TorusGeometry(0.11, 0.022, 6, 12, Math.PI * 1.25) : new THREE.OctahedronGeometry(0.055, 0);
        const m = makeFxMesh3D(geo, isCrescent ? p.core : p.mid, p.outer, `FX_MOON_COMP_${i}`, 0.92);
        const rad = isCrescent ? 0.80 : 0.66;
        m.position.set(Math.cos(a) * rad, -0.10 + Math.sin(a * 2) * 0.22, Math.sin(a) * rad);
        orbitGrp.add(m);
      }
    } else if (compId === 'conductor_musical_staff') {
      const p = customCompPal || ENERGY_TYPES.harmonic_gold;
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
      const p = customCompPal || ENERGY_TYPES.venom_amber;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const drone = makeFxMesh3D(new THREE.SphereGeometry(0.052, 8, 6), p.mid, p.outer, `FX_VESPA_DRONE_${i}`, 0.94);
        drone.scale.set(0.8, 0.7, 1.5);
        drone.position.set(Math.cos(a) * 0.78, 0.14 + Math.sin(a * 3) * 0.25, Math.sin(a) * 0.78);
        orbitGrp.add(drone);
      }
    } else {
      // Generic sculpted orbital spheres / echoes (Isoka, Ronin, Brinebeard, Shadow Wraiths)
      const p = customCompPal || resolveEnergyPalette('match_glow', glowHex);
      const n = compId === 'shadow_wraith_orbs' ? 3 : 5;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        const m = makeFxMesh3D(new THREE.OctahedronGeometry(0.058, 0), p.mid, p.core, `FX_COMP_ORB_${i}`, 0.88);
        m.position.set(Math.cos(a) * 0.74, Math.sin(a * 2) * 0.22, Math.sin(a) * 0.74);
        orbitGrp.add(m);
      }
    }
    orbitGrp.traverse((ch) => { ch.userData.forgeSlot = 'companions'; });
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

// ============================================================================
// ZERO-GC MULTI-SEGMENT 3D CLOTH MESH SOLVER (Capes, Cloaks, Sashes, Mantles)
// ============================================================================
export const CLOTH_MATERIAL_PRESETS = Object.freeze({
  silk_sash: Object.freeze({ stiffness: 0.22, drag: 1.38, waveAmp: 0.088, waveFreq: 5.8, gravitySag: 0.14, damping: 0.86, lateralFollow: 1.30 }),
  woven_cloak: Object.freeze({ stiffness: 0.42, drag: 1.05, waveAmp: 0.062, waveFreq: 4.5, gravitySag: 0.24, damping: 0.82, lateralFollow: 1.00 }),
  heavy_leather: Object.freeze({ stiffness: 0.74, drag: 0.58, waveAmp: 0.024, waveFreq: 3.1, gravitySag: 0.36, damping: 0.74, lateralFollow: 0.55 }),
  feathered_mantle: Object.freeze({ stiffness: 0.50, drag: 1.16, waveAmp: 0.072, waveFreq: 5.1, gravitySag: 0.18, damping: 0.84, lateralFollow: 1.12 }),
});

export function createSegmentedClothMesh(opts = {}) {
  const cols = Math.max(3, Math.min(12, Math.round(Number(opts.cols) || 6)));
  const rows = Math.max(4, Math.min(14, Math.round(Number(opts.rows) || 8)));
  const topWidth = Number(opts.topWidth) || 0.42;
  const bottomWidth = Number(opts.bottomWidth) || 0.72;
  const length = Number(opts.length) || 1.06;
  const shoulderWrap = Number(opts.shoulderWrap) || 0.065;
  const pleatAmp = Number(opts.pleatAmp) || 0.028;
  const zOffset = Number(opts.zOffset) || 0.0;
  const bodyClearanceZ = Number.isFinite(opts.bodyClearanceZ) ? Number(opts.bodyClearanceZ) : -0.10;
  const presetKey = CLOTH_MATERIAL_PRESETS[opts.preset] ? opts.preset : 'woven_cloak';
  const preset = CLOTH_MATERIAL_PRESETS[presetKey];

  const vCols = cols + 1;
  const vRows = rows + 1;
  const vCount = vCols * vRows;
  const positions = new Float32Array(vCount * 3);
  const restX = new Float32Array(vCount);
  const restY = new Float32Array(vCount);
  const restZ = new Float32Array(vCount);
  const uvs = new Float32Array(vCount * 2);
  const indices = [];

  for (let r = 0; r <= rows; r++) {
    const v = r / rows;
    // Slight smooth S-flare from shoulders down to lower hem + organic rippled bottom edge (never a straight ruler hem!)
    const width = topWidth + (bottomWidth - topWidth) * Math.pow(v, 0.88);
    const baseY = -v * length;
    const drapeZ = -0.02 - v * 0.10 - v * v * 0.04 + zOffset;
    for (let c = 0; c <= cols; c++) {
      const u = c / cols;
      const centered = (u - 0.5) * 2.0; // -1..+1
      const hemUndulation = (Math.sin(centered * Math.PI * 2.4 + 0.45) * 0.032 + Math.cos(centered * Math.PI * 4.2) * 0.014) * Math.pow(v, 1.35);
      const y = baseY + hemUndulation;
      const x = centered * width * 0.5 + Math.sin(v * Math.PI + centered * 1.4) * 0.018 * centered;
      // Curve top edges forward slightly around shoulders; deepen asymmetric cloth pleats toward hem
      const shoulderCurve = (1.0 - v * 0.75) * (1.0 - centered * centered) * -shoulderWrap;
      const pleat = (Math.cos(centered * Math.PI * 2.0) * pleatAmp + Math.sin(centered * Math.PI * 1.5 + v * 2.2) * pleatAmp * 0.65) * Math.pow(v, 1.10);
      const z = drapeZ + shoulderCurve + pleat;
      const idx = r * vCols + c;
      restX[idx] = x;
      restY[idx] = y;
      restZ[idx] = z;
      positions[idx * 3] = x;
      positions[idx * 3 + 1] = y;
      positions[idx * 3 + 2] = z;
      uvs[idx * 2] = u;
      uvs[idx * 2 + 1] = 1.0 - v;
    }
  }
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const a = r * vCols + c;
      const b = a + 1;
      const d = (r + 1) * vCols + c;
      const e = d + 1;
      indices.push(a, d, b, b, d, e);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  let mat = opts.material || new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.82, metalness: 0.04, side: THREE.DoubleSide });
  if (mat && mat.side !== THREE.DoubleSide && typeof mat.clone === 'function') {
    mat = mat.clone();
    mat.side = THREE.DoubleSide;
  }

  const mesh = makePartMesh(geo, mat, opts.name || 'MOD_SEGMENTED_CLOTH');
  mesh.userData.clothSim = {
    cols,
    rows,
    vCols,
    vRows,
    length,
    presetKey,
    preset,
    bodyClearanceZ,
    restX,
    restY,
    restZ,
    rowDispZ: new Float32Array(vRows),
    rowDispX: new Float32Array(vRows),
    rowVelZ: new Float32Array(vRows),
    rowVelX: new Float32Array(vRows),
    lastStepTime: -1,
  };
  return mesh;
}

export function stepSegmentedClothMesh(mesh, input = {}) {
  const sim = mesh?.userData?.clothSim;
  if (!sim || !mesh.geometry?.attributes?.position) return false;
  const posAttr = mesh.geometry.attributes.position;
  const arr = posAttr.array;
  const { cols, rows, vCols, preset, restX, restY, restZ, rowDispZ, rowDispX, rowVelZ, rowVelX, length, bodyClearanceZ } = sim;

  const dt = Math.max(0.004, Math.min(0.05, Number(input.dt) || 1 / 60));
  const t = Number(input.timeSec) || 0;
  const velFwd = Math.max(-2.5, Math.min(4.0, Number(input.localVelFwd) || 0));
  const velRight = Math.max(-3.0, Math.min(3.0, Number(input.localVelRight) || 0));
  const accelFwd = Math.max(-6.0, Math.min(6.0, Number(input.localAccelFwd) || 0));
  const yawRate = Math.max(-8.0, Math.min(8.0, Number(input.yawRate) || 0));
  const poseFlow = Math.max(-0.4, Math.min(1.4, Number(input.poseFlow) || 0));
  const windX = Number(input.windX) || 0;
  const windZ = Number(input.windZ) || 0;

  // Compute physical backward billow + turn lateral sweep (stiffness & drag modulate response)
  const speedMag = Math.hypot(velFwd, velRight);
  const stiffnessFactor = 1.0 - preset.stiffness * 0.58;
  const targetTrailZ = -(
    Math.max(0, velFwd) * 0.24 * preset.drag +
    Math.max(0, accelFwd) * 0.055 * preset.drag +
    Math.max(0, poseFlow) * 0.28 * preset.drag +
    speedMag * 0.06
  ) * stiffnessFactor + Math.min(0, accelFwd) * 0.025 * stiffnessFactor + windZ * 0.08 * stiffnessFactor;

  const targetSweepX = (
    -velRight * 0.14 * preset.lateralFollow +
    yawRate * 0.075 * preset.lateralFollow +
    windX * 0.09
  ) * stiffnessFactor;

  // Row 0 is ALWAYS strictly pinned to shoulders/collar (zero drift!)
  rowDispZ[0] = 0;
  rowDispX[0] = 0;
  rowVelZ[0] = 0;
  rowVelX[0] = 0;

  // Propagate delayed travelling wave & spring-damper down rows 1..rows
  const springK = 22.0 + preset.stiffness * 26.0;
  const damp = Math.pow(preset.damping, dt * 60.0);
  const waveSpeed = preset.waveFreq + speedMag * 2.4;

  for (let r = 1; r <= rows; r++) {
    const v = r / rows;
    const v2 = v * v;
    const prevZ = rowDispZ[r - 1];
    const prevX = rowDispX[r - 1];
    // Phase delay increases strictly down each row -> true travelling wave, NEVER a rigid board!
    const rowPhase = t * waveSpeed - r * 0.62;
    const dynamicRippleZ = Math.sin(rowPhase) * preset.waveAmp * (0.45 + speedMag * 0.52 + Math.abs(poseFlow) * 0.35) * v2;
    const dynamicRippleX = Math.cos(rowPhase * 0.78 - 0.35) * preset.waveAmp * 0.55 * (0.35 + speedMag * 0.45) * v2;

    const desiredZ = prevZ * 0.62 + (targetTrailZ * v2) * 0.55 + dynamicRippleZ;
    const desiredX = prevX * 0.65 + (targetSweepX * v2) * 0.58 + dynamicRippleX;

    rowVelZ[r] = (rowVelZ[r] + (desiredZ - rowDispZ[r]) * springK * dt) * damp;
    rowVelX[r] = (rowVelX[r] + (desiredX - rowDispX[r]) * springK * dt) * damp;

    // Clamp extreme displacements so cloth length stays believable
    const maxZ = length * 0.78 * v;
    const maxX = length * 0.55 * v;
    rowDispZ[r] = Math.max(-maxZ, Math.min(maxZ * 0.25, rowDispZ[r] + rowVelZ[r] * dt));
    rowDispX[r] = Math.max(-maxX, Math.min(maxX, rowDispX[r] + rowVelX[r] * dt));
  }

  // Write vertex buffer in-place (zero allocations) with edge flutter & torso clearance
  for (let r = 0; r <= rows; r++) {
    const v = r / rows;
    const dzRow = rowDispZ[r];
    const dxRow = rowDispX[r];
    // Preserve approximate cloth arc length: when cape trails backward (-Z), hem rises slightly (+Y)
    const trailLiftY = Math.min(length * 0.42 * v, (dzRow * dzRow + dxRow * dxRow) * (0.52 / Math.max(0.25, length)));
    for (let c = 0; c <= cols; c++) {
      const idx = r * vCols + c;
      const o = idx * 3;
      if (r === 0) {
        arr[o] = restX[idx];
        arr[o + 1] = restY[idx];
        arr[o + 2] = restZ[idx];
        continue;
      }
      const uCentered = (c / cols - 0.5) * 2.0; // -1..+1
      // Outer hem corners flutter subtly with horizontal phase offset
      const edgeFlutter = Math.sin(t * waveSpeed * 1.15 - r * 0.68 + uCentered * 1.45) * preset.waveAmp * 0.48 * v * (0.35 + Math.abs(uCentered) * 0.65);
      const edgeFlareX = uCentered * Math.abs(dzRow) * 0.14;
      const vx = restX[idx] + dxRow + edgeFlareX;
      const vy = restY[idx] + trailLiftY;
      let vz = restZ[idx] + dzRow + edgeFlutter;

      // Torso body-clearance cylinder guard: cape vertices never clip forward into character back/chest!
      const torsoClear = bodyClearanceZ - (1.0 - Math.min(1.0, Math.abs(uCentered) * 1.1)) * 0.03 * (1.0 - v * 0.4);
      if (vz > torsoClear) {
        vz = torsoClear;
      }
      arr[o] = vx;
      arr[o + 1] = vy;
      arr[o + 2] = vz;
    }
  }

  sim.lastStepTime = t;
  posAttr.needsUpdate = true;
  mesh.geometry.computeVertexNormals();
  return true;
}

// ============================================================================
// ENGINE-WIDE UNIVERSAL MATERIAL BREATHING & SECONDARY MOTION PIPELINE
// Applies physically distinct breathing rules to EVERY material class across
// ALL 3D sprites (Hero, Bosses, NPCs, Forge previews) with strictly ZERO GC!
// ============================================================================
export const MATERIAL_BREATHING_PROFILES = Object.freeze({
  organic_torso: Object.freeze({ freqHz: 0.30, amp: 0.018, phaseLag: 0.0, stretchAllowed: true, mode: 'ribcage_breath' }),
  cloth_woven:   Object.freeze({ freqHz: 0.34, amp: 0.032, phaseLag: 0.22, stretchAllowed: false, mode: 'cloth_wave' }),
  cloth_silk:    Object.freeze({ freqHz: 0.48, amp: 0.044, phaseLag: 0.18, stretchAllowed: false, mode: 'cloth_wave' }),
  heavy_leather: Object.freeze({ freqHz: 0.28, amp: 0.018, phaseLag: 0.38, stretchAllowed: false, mode: 'leather_weight' }),
  armor_metal:   Object.freeze({ freqHz: 0.30, amp: 0.014, phaseLag: 0.08, stretchAllowed: false, mode: 'rigid_articulation' }),
  hair_plume:    Object.freeze({ freqHz: 0.42, amp: 0.048, phaseLag: 0.52, stretchAllowed: false, mode: 'hair_sway' }),
  feather_wing:  Object.freeze({ freqHz: 0.36, amp: 0.055, phaseLag: 0.34, stretchAllowed: false, mode: 'wing_breath' }),
  fur_tail:      Object.freeze({ freqHz: 0.32, amp: 0.045, phaseLag: 0.62, stretchAllowed: false, mode: 'tail_breath' }),
  crystal_arcane:Object.freeze({ freqHz: 0.58, amp: 0.180, phaseLag: 0.15, stretchAllowed: false, mode: 'emissive_pulse' }),
});

export function initUniversalMaterialBreathingCache(rig) {
  if (!rig?.rootGroup) return null;
  if (!rig.dynamicFxRefs) rig.dynamicFxRefs = {};
  const emissiveTargets = [];
  const hairSlots = [];
  const clothFallbackSlots = [];
  const wingBones = [];
  const tailSlots = [];

  const b = rig.bones || {};
  for (const wKey of ['wing_UL', 'wing_UR', 'wing_LL', 'wing_LR', 'sugar_wing_L', 'sugar_wing_R', 'swWingLPiv', 'swWingRPiv']) {
    if (b[wKey]) wingBones.push({ key: wKey, obj: b[wKey], sign: wKey.endsWith('R') ? -1 : 1 });
  }

  rig.rootGroup.traverse((obj) => {
    const n = String(obj.name || '');
    if (n.startsWith('slot_hair') || n.startsWith('slot_head_crest') || n.startsWith('slot_plume')) {
      hairSlots.push({ obj, restRx: obj.rotation.x, restRz: obj.rotation.z });
    } else if (n === 'slot_moon_wolf_tail' || n.includes('tail_slot')) {
      tailSlots.push({ obj, restRx: obj.rotation.x, restRy: obj.rotation.y });
    } else if (n.startsWith('slot_cape') || n.startsWith('slot_cloak') || n.startsWith('slot_scarf') || n.startsWith('slot_sash') || n.startsWith('slot_skirt')) {
      clothFallbackSlots.push({ obj, restRx: obj.rotation.x, restRz: obj.rotation.z });
    }
    if (obj.isMesh && obj.material && !Array.isArray(obj.material)) {
      const m = obj.material;
      if (m.emissive && Number(m.emissiveIntensity) > 0.05) {
        emissiveTargets.push({ mat: m, baseIntensity: Number(m.emissiveIntensity) || 0.6, phase: emissiveTargets.length * 0.73 });
      }
    }
  });

  const cache = {
    emissiveTargets,
    hairSlots,
    clothFallbackSlots,
    wingBones,
    tailSlots,
    seedPhase: ((String(rig.recipe?.id || 'rig').length * 1.37) % (Math.PI * 2)),
  };
  rig.dynamicFxRefs.breathCache = cache;
  return cache;
}

export function stepUniversalMaterialBreathing3D(rig, tSec = 0, motionInput = null) {
  if (!rig?.bones || !rig?.rest) return false;
  const cache = rig.dynamicFxRefs?.breathCache || initUniversalMaterialBreathingCache(rig);
  if (!cache) return false;

  const t = Number.isFinite(tSec) ? tSec : 0;
  const phase0 = cache.seedPhase || 0;
  const speedMag = motionInput
    ? Math.min(2.5, Math.hypot(Number(motionInput.localVelFwd) || 0, Number(motionInput.localVelRight) || 0))
    : 0;
  const yawRate = motionInput ? Math.max(-4, Math.min(4, Number(motionInput.yawRate) || 0)) : 0;
  const breathCycle = Math.sin(t * Math.PI * 2 * MATERIAL_BREATHING_PROFILES.organic_torso.freqHz + phase0);
  const b = rig.bones;
  const r = rig.rest;

  // 1. Core Ribcage Breathing + Rigid Articulated Armor Shoulder Lift (ZERO rubbery metal stretch!)
  const chestBone = b.chest || b.chestPivot;
  const chestRest = r.chest || r.chestPivot;
  if (chestBone && chestRest) {
    const breathAmp = MATERIAL_BREATHING_PROFILES.organic_torso.amp * (1.0 + speedMag * 0.25);
    chestBone.position.y = chestRest.pos.y + breathCycle * breathAmp * 0.55;
    chestBone.rotation.x += breathCycle * breathAmp * 0.45;
  }

  // Articulated rigid armor pauldrons: lift cleanly on inhale as rigid bodies (scale stays 1,1,1!)
  const armorAmp = MATERIAL_BREATHING_PROFILES.armor_metal.amp;
  const armorLift = Math.sin(t * Math.PI * 2 * MATERIAL_BREATHING_PROFILES.armor_metal.freqHz + phase0 - MATERIAL_BREATHING_PROFILES.armor_metal.phaseLag) * armorAmp;
  if (b.shoulder_L && r.shoulder_L) {
    b.shoulder_L.position.y = r.shoulder_L.pos.y + armorLift * 0.85;
    b.shoulder_L.rotation.z += armorLift * 0.65;
  }
  if (b.shoulder_R && r.shoulder_R) {
    b.shoulder_R.position.y = r.shoulder_R.pos.y + armorLift * 0.85;
    b.shoulder_R.rotation.z -= armorLift * 0.65;
  }

  // 2. Hair & Plume Root-Anchored Delayed Breathing + Turn Inertia Sway
  const hairProf = MATERIAL_BREATHING_PROFILES.hair_plume;
  const hairWave = Math.sin(t * Math.PI * 2 * hairProf.freqHz + phase0 - hairProf.phaseLag);
  for (let i = 0; i < cache.hairSlots.length; i++) {
    const hs = cache.hairSlots[i];
    hs.obj.rotation.x = hs.restRx + hairWave * hairProf.amp * (0.75 + speedMag * 0.35);
    hs.obj.rotation.z = hs.restRz + Math.cos(t * 1.9 + phase0) * hairProf.amp * 0.55 - yawRate * 0.035;
  }

  // 3. Feather / Insect / Astral Wing Rhythmic Breathing Flare
  const wingProf = MATERIAL_BREATHING_PROFILES.feather_wing;
  const wingWave = Math.sin(t * Math.PI * 2 * wingProf.freqHz + phase0 - wingProf.phaseLag);
  for (let i = 0; i < cache.wingBones.length; i++) {
    const wb = cache.wingBones[i];
    const wRest = r[wb.key];
    if (wRest) {
      wb.obj.rotation.y = wRest.rot.y + wb.sign * wingWave * wingProf.amp * (1.0 + speedMag * 0.5);
      wb.obj.rotation.z = wRest.rot.z + wb.sign * Math.cos(t * 2.6 + i) * wingProf.amp * 0.32;
    }
  }

  // 4. Fur & Tail Weighted Breathing Follow-Through (Quadrupeds & Wolf/Beast Tails)
  const tailProf = MATERIAL_BREATHING_PROFILES.fur_tail;
  const tailWave = Math.sin(t * Math.PI * 2 * tailProf.freqHz + phase0 - tailProf.phaseLag);
  for (const [tk, mul] of [['tailBase', 0.65], ['tailMid', 1.0], ['tailTip', 1.45]]) {
    if (b[tk] && r[tk]) {
      b[tk].rotation.y = r[tk].rot.y + Math.sin(t * 2.1 + phase0 - mul * 0.6) * tailProf.amp * 2.2 * mul - yawRate * 0.05 * mul;
      b[tk].rotation.x = r[tk].rot.x + tailWave * tailProf.amp * mul;
    }
  }
  for (let i = 0; i < cache.tailSlots.length; i++) {
    const ts = cache.tailSlots[i];
    ts.obj.rotation.y = ts.restRy + Math.sin(t * 2.2 + phase0) * tailProf.amp * 2.4 - yawRate * 0.06;
    ts.obj.rotation.x = ts.restRx + tailWave * tailProf.amp * 0.9;
  }

  // 5. Secondary Fabric / Sash / Skirt Fallback Breathing (for rigs without vertex cloth grids)
  if (!rig.dynamicFxRefs?.clothMeshes?.length && cache.clothFallbackSlots.length > 0) {
    const cProf = MATERIAL_BREATHING_PROFILES.cloth_woven;
    const cWave = Math.sin(t * Math.PI * 2 * cProf.freqHz + phase0 - cProf.phaseLag);
    for (let i = 0; i < cache.clothFallbackSlots.length; i++) {
      const cs = cache.clothFallbackSlots[i];
      cs.obj.rotation.x = cs.restRx + cWave * cProf.amp * (1.0 + speedMag * 0.65);
      cs.obj.rotation.z = cs.restRz - yawRate * 0.04;
    }
  }

  // 6. Crystal / Arcane / Ember Energy Breathing (rhythmic emissive luminance pulse — zero GC!)
  const cryProf = MATERIAL_BREATHING_PROFILES.crystal_arcane;
  for (let i = 0; i < cache.emissiveTargets.length; i++) {
    const et = cache.emissiveTargets[i];
    const pulse = 1.0 + Math.sin(t * Math.PI * 2 * cryProf.freqHz + et.phase + phase0) * cryProf.amp;
    et.mat.emissiveIntensity = Math.max(0.08, et.baseIntensity * pulse);
  }
  return true;
}

const _defaultClothMotionScratch = {
  dt: 1 / 60,
  timeSec: 0,
  localVelFwd: 0,
  localVelRight: 0,
  localAccelFwd: 0,
  yawRate: 0,
  poseFlow: 0.06,
  windX: 0,
  windZ: 0,
};

export function updateRigDynamicFx3D(rig, tSec = 0, motionInput = null) {
  if (rig?.dynamicFxRefs) {
    const { companionOrbit, overlayGroup, clothMeshes } = rig.dynamicFxRefs;
    if (companionOrbit) {
      if (companionOrbit.userData?.isFigureEight) {
        companionOrbit.rotation.y = Math.sin(tSec * 0.85) * 0.24;
        companionOrbit.rotation.z = Math.sin(tSec * 0.65) * 0.07;
        companionOrbit.position.y = 1.14 + Math.sin(tSec * 2.1) * 0.05;
      } else {
        companionOrbit.rotation.y = tSec * 0.95;
        companionOrbit.position.y = 1.15 + Math.sin(tSec * 2.2) * 0.05;
      }
    }
    if (overlayGroup) {
      overlayGroup.rotation.y = -tSec * 0.72;
    }
    if (Array.isArray(clothMeshes) && clothMeshes.length > 0) {
      // Zero-GC scratch fill + subtle ribcage breathing wind coupling on every cloaked sprite!
      const breathBreeze = Math.sin(tSec * Math.PI * 2 * MATERIAL_BREATHING_PROFILES.cloth_woven.freqHz) * 0.14;
      _defaultClothMotionScratch.dt = motionInput ? motionInput.dt : (1 / 60);
      _defaultClothMotionScratch.timeSec = tSec;
      _defaultClothMotionScratch.localVelFwd = motionInput ? motionInput.localVelFwd : 0;
      _defaultClothMotionScratch.localVelRight = motionInput ? motionInput.localVelRight : 0;
      _defaultClothMotionScratch.localAccelFwd = motionInput ? motionInput.localAccelFwd : 0;
      _defaultClothMotionScratch.yawRate = motionInput ? motionInput.yawRate : 0;
      _defaultClothMotionScratch.poseFlow = motionInput ? motionInput.poseFlow : (0.06 + Math.abs(breathBreeze) * 0.35);
      _defaultClothMotionScratch.windX = (motionInput?.windX ?? Math.sin(tSec * 0.9) * 0.20) + breathBreeze * 0.35;
      _defaultClothMotionScratch.windZ = (motionInput?.windZ ?? Math.cos(tSec * 0.7) * 0.14) - Math.abs(breathBreeze) * 0.45;
      for (let i = 0; i < clothMeshes.length; i++) {
        stepSegmentedClothMesh(clothMeshes[i], _defaultClothMotionScratch);
      }
    }
  }

  // Step engine-wide universal material breathing across EVERY rig (Hero, Bosses, NPCs, Forges)
  stepUniversalMaterialBreathing3D(rig, tSec, motionInput);

  const b = rig?.bones;
  const r = rig?.rest;
  // Only apply legacy bone-chain flutter if rig does NOT use the upgraded vertex cloth mesh solver
  const hasVertexCloth = Boolean(rig?.dynamicFxRefs?.clothMeshes?.length);
  if (!hasVertexCloth && b?.cape_upper && r?.cape_upper) {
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
  } else if (hasVertexCloth && b?.cape_upper && r?.cape_upper) {
    // Keep upper cape bone gently anchored to shoulder rest pose (avoid lifting cape upward into a slab!)
    b.cape_upper.rotation.x = r.cape_upper.rot.x;
    b.cape_upper.rotation.y = r.cape_upper.rot.y;
    b.cape_upper.rotation.z = r.cape_upper.rot.z;
  }
  for (const [wKey, ph] of [['wheel_R', 0.0], ['wheel_L', 1.2]]) {
    if (b?.[wKey] && r?.[wKey]) {
      b[wKey].rotation.x = r[wKey].rot.x + tSec * 3.8;
      const pulse = 1.0 + Math.sin(tSec * 6.8 + ph) * 0.045;
      b[wKey].scale.set(1.0, pulse, pulse);
    }
  }
}

/* ============================================================================
 * NATIVE QUADRUPED SKELETON BUILDER & POSE DRIVER (Spore + Moonhowl 1:1)
 * ============================================================================ */

export function createQuadrupedSkeleton(p = {}) {
  const rootGroup = new THREE.Group();
  rootGroup.name = 'root';

  const lenMul = p.limbLen ?? 1.0;
  const hMul = p.height ?? 1.0;
  const shMul = p.shoulders ?? 1.0;
  const wMul = p.waist ?? 1.0;

  const bones = {};
  const addBone = (name, parent, x = 0, y = 0, z = 0) => {
    const g = new THREE.Group();
    g.name = name;
    g.position.set(x, y, z);
    parent.add(g);
    bones[name] = g;
    return g;
  };

  // Preserve canonical Moonhowl Front-3/4 orientation while keeping rootGroup yaw free for 8-dir turns
  const quadYawRoot = addBone('quadYawRoot', rootGroup, 0, 0, 0);
  quadYawRoot.rotation.y = -0.92;

  const pelvisPivot = addBone('pelvisPivot', quadYawRoot, -0.56 * lenMul, 0.72 * hMul, 0.0);
  const chestPivot = addBone('chestPivot', pelvisPivot, 0.66 * lenMul, 0.14 * hMul, 0.0);
  const neckPivot = addBone('neckPivot', chestPivot, 0.32 * lenMul, -0.01, 0.0);
  const headPivot = addBone('headPivot', neckPivot, 0.25 * lenMul, -0.03, 0.0);
  const jawPivot = addBone('jawPivot', headPivot, 0.06, -0.10, 0.0);

  const crestPivot = addBone('crestPivot', chestPivot, 0.0, 0.17 * hMul, 0.0);
  addBone('crescentPlatePivot', crestPivot, 0.11, 0.21, 0.24);

  const tailBase = addBone('tailBase', pelvisPivot, -0.24 * lenMul, 0.06, 0.0);
  const tailMid = addBone('tailMid', tailBase, -0.34 * lenMul, -0.10, 0.0);
  addBone('tailTip', tailMid, -0.32 * lenMul, 0.02, 0.0);

  // Forelimbs (+X front / +Z right-viewer side)
  const shoulderFR = addBone('shoulderFR', chestPivot, 0.10, -0.05, 0.25 * shMul);
  const elbowFR = addBone('elbowFR', shoulderFR, -0.12, -0.30 * hMul, 0.0);
  const pawFR = addBone('pawFR', elbowFR, 0.20, -0.34 * hMul, 0.0);

  const shoulderFL = addBone('shoulderFL', chestPivot, 0.14, -0.04, -0.23 * shMul);
  const elbowFL = addBone('elbowFL', shoulderFL, -0.10, -0.30 * hMul, 0.0);
  const pawFL = addBone('pawFL', elbowFL, 0.22, -0.38 * hMul, 0.0);

  // Digitigrade Hindlimbs
  const hipHR = addBone('hipHR', pelvisPivot, -0.10, -0.04, 0.20 * wMul);
  const hockHR = addBone('hockHR', hipHR, -0.18, -0.36 * hMul, 0.0);
  const pawHR = addBone('pawHR', hockHR, 0.06, -0.38 * hMul, 0.0);

  const hipHL = addBone('hipHL', pelvisPivot, 0.02, -0.06, -0.17 * wMul);
  const hockHL = addBone('hockHL', hipHL, -0.14, -0.36 * hMul, 0.0);
  const pawHL = addBone('pawHL', hockHL, 0.06, -0.38 * hMul, 0.0);

  // Humanoid-slot compatibility aliases so ANY modular part attaches seamlessly
  bones.pelvis = pelvisPivot;
  bones.spine = pelvisPivot;
  bones.chest = chestPivot;
  bones.neck = neckPivot;
  bones.head = headPivot;
  bones.clavicle_R = crestPivot;
  bones.clavicle_L = crestPivot;
  bones.back_prop = crestPivot;
  bones.upper_arm_R = shoulderFR;
  bones.forearm_R = elbowFR;
  bones.hand_R = pawFR;
  bones.weapon_R = pawFR;
  bones.upper_arm_L = shoulderFL;
  bones.forearm_L = elbowFL;
  bones.hand_L = pawFL;
  bones.weapon_L = pawFL;
  bones.thigh_R = hipHR;
  bones.calf_R = hockHR;
  bones.foot_R = pawHR;
  bones.thigh_L = hipHL;
  bones.calf_L = hockHL;
  bones.foot_L = pawHL;
  bones.hair_root = neckPivot;
  bones.hair_mid = chestPivot;
  bones.hair_tip = tailBase;
  bones.skirt_back = tailBase;
  bones.skirt_front = pelvisPivot;
  bones.skirt_R = pelvisPivot;
  bones.skirt_L = pelvisPivot;

  const sockets = {};
  const addSocket = (name, parentBone, lx = 0, ly = 0, lz = 0) => {
    const s = new THREE.Object3D();
    s.name = `socket_${name}`;
    s.position.set(lx, ly, lz);
    parentBone.add(s);
    sockets[name] = s;
    return s;
  };
  addSocket('GROUND_ANCHOR', rootGroup, 0, 0, 0);
  addSocket('CHEST_CORE', chestPivot, -0.04, 0.02, 0);

  return { rootGroup, bones, sockets, addBone, addSocket, isQuadruped: true, rest: null };
}

function applyQuadrupedStance(rig, stanceId) {
  const b = rig.bones;
  if (stanceId === 'quadruped_snarl') {
    b.chestPivot.rotation.z = -0.14;
    b.neckPivot.rotation.z = -0.16;
    b.headPivot.rotation.z = 0.22;
    b.jawPivot.rotation.z = -0.52;
    b.shoulderFR.rotation.z = 0.14;
    b.elbowFR.rotation.z = -0.18;
    b.tailBase.rotation.z = 0.26;
  } else if (stanceId === 'quadruped_howl') {
    b.chestPivot.rotation.z = 0.16;
    b.neckPivot.rotation.z = 0.42;
    b.headPivot.rotation.z = 0.56;
    b.jawPivot.rotation.z = -0.44;
    b.tailBase.rotation.z = -0.18;
    b.tailMid.rotation.z = -0.12;
  } else if (stanceId === 'quadruped_pounce') {
    b.pelvisPivot.position.y -= 0.07;
    b.pelvisPivot.rotation.z = -0.12;
    b.chestPivot.rotation.z = -0.08;
    b.neckPivot.rotation.z = -0.12;
    b.headPivot.rotation.z = 0.18;
    b.shoulderFR.rotation.z = 0.44;
    b.elbowFR.rotation.z = -0.32;
    b.hipHR.rotation.z = 0.34;
    b.hockHR.rotation.z = -0.42;
    b.hipHL.rotation.z = 0.28;
    b.hockHL.rotation.z = -0.36;
  } else {
    // quadruped_prowl — Moonhowl canonical neutral predator poise
    b.chestPivot.rotation.z = -0.04;
    b.neckPivot.rotation.z = -0.06;
    b.headPivot.rotation.z = 0.08;
    b.jawPivot.rotation.z = -0.12;
    b.tailBase.rotation.z = 0.06;
  }
}

function applyQuadrupedPose(rig, poseId = 'idle', phase = 0) {
  resetRigPose(rig);
  const b = rig.bones;
  const r = rig.rest;
  const s = Math.sin(phase * Math.PI * 2);
  const c = Math.cos(phase * Math.PI * 2);

  const addRot = (k, dx = 0, dy = 0, dz = 0) => {
    if (!b[k] || !r[k]) return;
    b[k].rotation.x = r[k].rot.x + dx;
    b[k].rotation.y = r[k].rot.y + dy;
    b[k].rotation.z = r[k].rot.z + dz;
  };
  const addPos = (k, dx = 0, dy = 0, dz = 0) => {
    if (!b[k] || !r[k]) return;
    b[k].position.x = r[k].pos.x + dx;
    b[k].position.y = r[k].pos.y + dy;
    b[k].position.z = r[k].pos.z + dz;
  };

  if (poseId === 'windup') {
    addPos('pelvisPivot', -0.08, -0.06, 0);
    addRot('pelvisPivot', 0, -0.18, 0.14);
    addRot('chestPivot', 0, -0.22, -0.14);
    addRot('neckPivot', 0, 0.14, -0.18);
    addRot('headPivot', 0, 0.16, 0.22);
    addRot('jawPivot', 0, 0, -0.26);
    addRot('shoulderFR', 0, 0, 0.42);
    addRot('elbowFR', 0, 0, -0.46);
    addRot('tailBase', 0, 0.22, 0.28);
  } else if (poseId === 'slash') {
    addPos('pelvisPivot', 0.16, 0.03, 0);
    addRot('pelvisPivot', 0, 0.22, -0.08);
    addRot('chestPivot', 0, 0.28, -0.10);
    addRot('neckPivot', 0, -0.16, -0.10);
    addRot('headPivot', 0, -0.18, 0.16);
    addRot('jawPivot', 0, 0, -0.52);
    addRot('shoulderFR', 0.18, -0.22, 0.88);
    addRot('elbowFR', 0, 0, 0.28);
    addRot('pawFR', 0, 0, -0.22);
    addRot('shoulderFL', 0, 0, -0.26);
    addRot('tailBase', 0, -0.25, -0.22);
  } else if (poseId === 'cast') {
    addPos('pelvisPivot', 0, 0.04 + s * 0.02, 0);
    addRot('chestPivot', 0, 0, 0.22);
    addRot('neckPivot', 0, 0, 0.36);
    addRot('headPivot', 0, 0, 0.48);
    addRot('jawPivot', 0, 0, -0.44);
    addRot('tailBase', 0, 0, -0.20 + s * 0.08);
  } else if (poseId === 'lunge') {
    addPos('pelvisPivot', 0.22, -0.05, 0);
    addRot('pelvisPivot', 0, 0.06, -0.14);
    addRot('chestPivot', 0, 0.10, -0.12);
    addRot('shoulderFR', 0, 0, 0.72);
    addRot('shoulderFL', 0, 0, 0.56);
    addRot('hipHR', 0, 0, -0.52);
    addRot('hipHL', 0, 0, -0.46);
    addRot('jawPivot', 0, 0, -0.48);
    addRot('tailBase', 0, 0, 0.16);
  } else if (poseId === 'ohk') {
    addPos('pelvisPivot', 0.08, 0.16 + s * 0.03, 0);
    addRot('pelvisPivot', 0, 0.12, 0.28);
    addRot('chestPivot', 0, 0, 0.36);
    addRot('neckPivot', 0, 0, 0.28);
    addRot('headPivot', 0, 0, 0.24);
    addRot('jawPivot', 0, 0, -0.60);
    addRot('shoulderFR', 0, -0.24, 0.94);
    addRot('shoulderFL', 0, 0.24, 0.86);
    addRot('tailBase', 0, 0, -0.32);
  } else {
    // Predator idle breath + crimson paw pulse
    addPos('pelvisPivot', 0, s * 0.014, 0);
    addRot('chestPivot', 0, 0, s * 0.025);
    addRot('neckPivot', 0, 0, -s * 0.020);
    addRot('jawPivot', 0, 0, -0.04 * (0.5 + 0.5 * s));
    addRot('tailBase', 0, c * 0.08, s * 0.05);
    addRot('tailMid', 0, -s * 0.10, c * 0.06);
  }

  for (const [k, sgn] of [['wing_UL', 1], ['wing_UR', -1], ['wing_LL', 1], ['wing_LR', -1]]) {
    if (b[k] && r[k]) {
      b[k].rotation.y = r[k].rot.y - sgn * s * 0.18;
    }
  }
  if (b.aura_orbit && r.aura_orbit) {
    b.aura_orbit.rotation.y = r.aura_orbit.rot.y + phase * Math.PI * 2;
  }

  assertRigFinite(rig, `quad_pose_${poseId}`);
}

/* ============================================================================
 * 3 NEW CREATURE 3D SKELETAL RIG BODIES:
 *   1. createFlyingInsectSkeleton  (4 articulated wings, 6 tucked legs, stinger)
 *   2. createArachnidSpiderSkeleton (8 multi-jointed arched legs, fangs, sac)
 *   3. createGroundInsectSkeleton  (6 splayed hexapod beetle legs, hinged elytra)
 * All bones strictly positive scale, exposing full humanoid compatibility aliases.
 * ============================================================================ */

function initCreatureSkeletonBase() {
  const rootGroup = new THREE.Group();
  rootGroup.name = 'root';
  const bones = {};
  const addBone = (name, parent, x = 0, y = 0, z = 0) => {
    const g = new THREE.Group();
    g.name = name;
    g.position.set(x, y, z);
    parent.add(g);
    bones[name] = g;
    return g;
  };
  const sockets = {};
  const addSocket = (name, parentBone, lx = 0, ly = 0, lz = 0) => {
    const s = new THREE.Object3D();
    s.name = `socket_${name}`;
    s.position.set(lx, ly, lz);
    parentBone.add(s);
    sockets[name] = s;
    return s;
  };
  addSocket('GROUND_ANCHOR', rootGroup, 0, 0, 0);
  return { rootGroup, bones, sockets, addBone, addSocket };
}

export function createFlyingInsectSkeleton(p = {}) {
  const { rootGroup, bones, sockets, addBone, addSocket } = initCreatureSkeletonBase();
  const lenMul = p.limbLen ?? 1.0;
  const hMul = p.height ?? 1.0;
  const shMul = p.shoulders ?? 1.0;
  const wMul = p.waist ?? 1.0;

  const bodyRoot = addBone('bodyRoot', rootGroup, 0, 1.12 * hMul, 0);
  const pelvisPivot = addBone('pelvisPivot', bodyRoot, 0, -0.06 * hMul, -0.04);
  const thoraxPivot = addBone('thoraxPivot', bodyRoot, 0, 0.08 * hMul, 0.04);
  const neckPivot = addBone('neckPivot', thoraxPivot, 0, 0.16 * hMul, 0.18 * lenMul);
  const headPivot = addBone('headPivot', neckPivot, 0, 0.06 * hMul, 0.08 * lenMul);
  addBone('jawPivot', headPivot, 0, -0.08, 0.10);
  addBone('antenna_R', headPivot, -0.055, 0.14, 0.07);
  addBone('antenna_L', headPivot, 0.055, 0.14, 0.07);

  // Curved aerial stinger abdomen chain
  const abdomenBase = addBone('abdomenBase', pelvisPivot, 0, -0.06 * hMul, -0.14 * lenMul);
  const abdomenMid = addBone('abdomenMid', abdomenBase, 0, -0.26 * hMul, -0.20 * lenMul);
  addBone('stingerPivot', abdomenMid, 0, -0.28 * hMul, -0.10 * lenMul);

  // 4 Articulated Wings (Upper & Lower L/R)
  const wingUL = addBone('wing_UL', thoraxPivot, 0.14 * shMul, 0.16 * hMul, -0.08);
  const wingUR = addBone('wing_UR', thoraxPivot, -0.14 * shMul, 0.16 * hMul, -0.08);
  const wingLL = addBone('wing_LL', thoraxPivot, 0.12 * shMul, 0.04 * hMul, -0.10);
  const wingLR = addBone('wing_LR', thoraxPivot, -0.12 * shMul, 0.04 * hMul, -0.10);
  wingUL.rotation.set(0.10, -0.34, 0.24);
  wingUR.rotation.set(0.10, 0.34, -0.24);
  wingLL.rotation.set(0.06, -0.26, -0.12);
  wingLR.rotation.set(0.06, 0.26, 0.12);

  // Front Raptorial Forelegs (Pair 1 — acts as upper_arm/forearm/hand/weapon)
  const upR = addBone('upper_arm_R', thoraxPivot, -0.22 * shMul, 0.04, 0.10);
  const loR = addBone('forearm_R', upR, 0, -0.32 * lenMul, 0);
  const hdR = addBone('hand_R', loR, 0, -0.32 * lenMul, 0);
  const wpR = addBone('weapon_R', hdR, 0, -0.04, 0.04);

  const upL = addBone('upper_arm_L', thoraxPivot, 0.22 * shMul, 0.04, 0.10);
  const loL = addBone('forearm_L', upL, 0, -0.32 * lenMul, 0);
  const hdL = addBone('hand_L', loL, 0, -0.32 * lenMul, 0);
  const wpL = addBone('weapon_L', hdL, 0, -0.04, 0.04);

  // Mid & Hind Tucked Aerial Legs (Pairs 2 & 3 -> 6 legs total!)
  for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
    const c2 = addBone(`fiCoxa2_${side}`, thoraxPivot, sgn * 0.18 * wMul, -0.08, 0.0);
    const f2 = addBone(`fiFemur2_${side}`, c2, sgn * 0.06, -0.02, 0);
    f2.rotation.set(-0.25, 0, sgn * 0.56);
    const t2 = addBone(`fiTibia2_${side}`, f2, 0, -0.32 * lenMul, 0);
    t2.rotation.set(0.75, 0, -sgn * 0.38);

    const c3 = addBone(`fiCoxa3_${side}`, pelvisPivot, sgn * 0.16 * wMul, -0.06, -0.08);
    const f3 = addBone(`fiFemur3_${side}`, c3, sgn * 0.06, -0.02, -0.04);
    f3.rotation.set(0.28, 0, sgn * 0.68);
    const t3 = addBone(`fiTibia3_${side}`, f3, 0, -0.38 * lenMul, 0);
    t3.rotation.set(0.55, 0, -sgn * 0.42);
    addBone(`fiFoot3_${side}`, t3, 0, -0.42 * lenMul, 0);
  }

  // Humanoid-slot compatibility aliases
  bones.pelvis = pelvisPivot;
  bones.spine = bodyRoot;
  bones.chest = thoraxPivot;
  bones.neck = neckPivot;
  bones.head = headPivot;
  bones.clavicle_R = thoraxPivot;
  bones.clavicle_L = thoraxPivot;
  bones.back_prop = thoraxPivot;
  bones.thigh_R = bones.fiFemur3_R;
  bones.calf_R = bones.fiTibia3_R;
  bones.foot_R = bones.fiFoot3_R;
  bones.thigh_L = bones.fiFemur3_L;
  bones.calf_L = bones.fiTibia3_L;
  bones.foot_L = bones.fiFoot3_L;
  bones.hair_root = headPivot;
  bones.hair_mid = thoraxPivot;
  bones.hair_tip = abdomenBase;
  bones.skirt_back = abdomenBase;
  bones.skirt_front = pelvisPivot;
  bones.skirt_R = pelvisPivot;
  bones.skirt_L = pelvisPivot;
  bones.tailBase = abdomenBase;
  bones.tailMid = abdomenMid;

  addSocket('CHEST_CORE', thoraxPivot, 0, 0.04, 0.08);
  return {
    rootGroup, bones, sockets, addBone, addSocket,
    isQuadruped: false,
    rigKind: 'flying_insect',
    rest: null
  };
}

export function createArachnidSpiderSkeleton(p = {}) {
  const { rootGroup, bones, sockets, addBone, addSocket } = initCreatureSkeletonBase();
  const lenMul = p.limbLen ?? 1.0;
  const hMul = p.height ?? 1.0;
  const shMul = p.shoulders ?? 1.0;

  const bodyRoot = addBone('bodyRoot', rootGroup, 0, 0.62 * hMul, 0);
  const pelvisPivot = addBone('pelvisPivot', bodyRoot, 0, 0, -0.08);
  const cephaloPivot = addBone('cephaloPivot', bodyRoot, 0, 0.02, 0.14 * lenMul);
  const neckPivot = addBone('neckPivot', cephaloPivot, 0, 0.0, 0.16 * lenMul);
  const headPivot = addBone('headPivot', neckPivot, 0, 0.0, 0.10 * lenMul);

  addBone('fang_R', headPivot, -0.068, -0.05, 0.14);
  addBone('fang_L', headPivot, 0.068, -0.05, 0.14);

  // Huge rear widow abdomen + spinneret tip separated by distinct waist pedicel
  const abdomenBase = addBone('abdomenBase', pelvisPivot, 0, 0.08 * hMul, -0.24 * lenMul);
  const abdomenMid = addBone('abdomenMid', abdomenBase, 0, 0.12 * hMul, -0.26 * lenMul);
  addBone('spinneretTip', abdomenMid, 0, -0.06, -0.34 * lenMul);

  // Compact forward-pointing sensory Pedipalps flanking chelicerae
  for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
    const up = addBone(`upper_arm_${side}`, cephaloPivot, sgn * 0.14 * shMul, -0.02, 0.24);
    up.rotation.set(-1.18, -sgn * 0.20, -sgn * 0.14);
    const lo = addBone(`forearm_${side}`, up, 0, -0.14 * lenMul, 0);
    lo.rotation.set(0.68, 0, 0);
    const hd = addBone(`hand_${side}`, lo, 0, -0.14 * lenMul, 0);
    addBone(`weapon_${side}`, hd, 0, -0.02, 0.04);
  }

  // 8 Anatomically Grounded Multi-Jointed Arched Spider Legs (4 Left + 4 Right)
  // NOTE: In Three.js Y-up right-handed coords, rotating (+sgn*X) by -sgn*angle sweeps FORWARD (+Z)!
  const spiderLegSpecs = [
    { idx: 1, zOff:  0.16, fwdAngle:  0.76, fLen: 0.56 * lenMul, archH: 0.44 * hMul },
    { idx: 2, zOff:  0.06, fwdAngle:  0.26, fLen: 0.52 * lenMul, archH: 0.42 * hMul },
    { idx: 3, zOff: -0.04, fwdAngle: -0.26, fLen: 0.50 * lenMul, archH: 0.40 * hMul },
    { idx: 4, zOff: -0.14, fwdAngle: -0.78, fLen: 0.60 * lenMul, archH: 0.48 * hMul }
  ];
  for (const sp of spiderLegSpecs) {
    for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
      const coxa = addBone(`spCoxa${sp.idx}_${side}`, cephaloPivot, sgn * 0.21 * shMul, -0.02, sp.zOff);
      coxa.rotation.y = -sgn * sp.fwdAngle; // Pair 1 fans FORWARD (+Z), Pair 4 fans BACKWARD (-Z) — ZERO leg crossing!
      const femur = addBone(`spFemur${sp.idx}_${side}`, coxa, sgn * 0.04, 0.0, 0);
      const tibia = addBone(`spTibia${sp.idx}_${side}`, femur, sgn * sp.fLen * 0.74, sp.archH, 0);
      addBone(`spFoot${sp.idx}_${side}`, tibia, sgn * 0.40 * lenMul, -(0.62 * hMul + sp.archH), 0);
    }
  }

  // Humanoid-slot compatibility aliases
  bones.pelvis = pelvisPivot;
  bones.spine = bodyRoot;
  bones.chest = cephaloPivot;
  bones.neck = neckPivot;
  bones.head = headPivot;
  bones.clavicle_R = cephaloPivot;
  bones.clavicle_L = cephaloPivot;
  bones.back_prop = abdomenBase;
  bones.thigh_R = bones.spFemur3_R;
  bones.calf_R = bones.spTibia3_R;
  bones.foot_R = bones.spFoot3_R;
  bones.thigh_L = bones.spFemur3_L;
  bones.calf_L = bones.spTibia3_L;
  bones.foot_L = bones.spFoot3_L;
  bones.hair_root = headPivot;
  bones.hair_mid = cephaloPivot;
  bones.hair_tip = abdomenBase;
  bones.skirt_back = abdomenBase;
  bones.skirt_front = pelvisPivot;
  bones.skirt_R = pelvisPivot;
  bones.skirt_L = pelvisPivot;
  bones.tailBase = abdomenBase;
  bones.tailMid = abdomenMid;

  addSocket('CHEST_CORE', cephaloPivot, 0, 0.08, 0.04);
  return {
    rootGroup, bones, sockets, addBone, addSocket,
    isQuadruped: false,
    rigKind: 'arachnid_spider',
    rest: null
  };
}

export function createGroundInsectSkeleton(p = {}) {
  const { rootGroup, bones, sockets, addBone, addSocket } = initCreatureSkeletonBase();
  const lenMul = p.limbLen ?? 1.0;
  const hMul = p.height ?? 1.0;
  const shMul = p.shoulders ?? 1.0;

  // Real Scarabaeidae low armored tank silhouette — bodyRoot at 0.44m so all 6 legs plant solidly on y = 0!
  const bodyRoot = addBone('bodyRoot', rootGroup, 0, 0.44 * hMul, 0);
  const pelvisPivot = addBone('pelvisPivot', bodyRoot, 0, 0, -0.06);
  const thoraxPivot = addBone('thoraxPivot', bodyRoot, 0, 0.03 * hMul, 0.16 * lenMul);
  const neckPivot = addBone('neckPivot', thoraxPivot, 0, 0.0, 0.22 * lenMul);
  const headPivot = addBone('headPivot', neckPivot, 0, -0.02, 0.12 * lenMul);

  addBone('mandible_R', headPivot, -0.11, -0.04, 0.16);
  addBone('mandible_L', headPivot, 0.11, -0.04, 0.16);

  // Armored rear abdomen + split hinged left/right elytra dome-shells + folded membranous hindwings tucked cleanly underneath!
  const abdomenBase = addBone('abdomenBase', pelvisPivot, 0, 0.04 * hMul, -0.14 * lenMul);
  addBone('elytra_R', abdomenBase, -0.03, 0.19 * hMul, 0.05);
  addBone('elytra_L', abdomenBase, 0.03, 0.19 * hMul, 0.05);
  const hwR = addBone('hindwing_R', abdomenBase, -0.06, 0.15 * hMul, 0.02);
  const hwL = addBone('hindwing_L', abdomenBase, 0.06, 0.15 * hMul, 0.02);
  // At rest, fold hindwings cleanly backward & small inside the closed elytra shell cavity!
  hwR.rotation.set(0.06, -1.48, 0.04);
  hwL.rotation.set(0.06,  1.48, -0.04);
  hwR.scale.set(0.38, 0.45, 0.45);
  hwL.scale.set(0.38, 0.45, 0.45);
  const abdomenMid = addBone('abdomenMid', abdomenBase, 0, -0.02, -0.34 * lenMul);

  // Cheek-guard/ramming compatibility mounts (kept tight on prothorax — ZERO hanging extra arms!)
  for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
    const up = addBone(`upper_arm_${side}`, thoraxPivot, sgn * 0.24 * shMul, 0.02, 0.18);
    const lo = addBone(`forearm_${side}`, up, 0, -0.06, 0.08);
    const hd = addBone(`hand_${side}`, lo, 0, -0.04, 0.06);
    addBone(`weapon_${side}`, hd, 0, 0, 0.04);
  }

  // 6 Anatomically Grounded Splayed Scarab Beetle Legs (Forelegs forward, Midlegs braced out, Hindlegs swept back!)
  // NOTE: coxa.rotation.y = -sgn * fwdAngle sweeps Forelegs (+fwdAngle) cleanly FORWARD (+Z)!
  const hexLegSpecs = [
    { idx: 1, parent: thoraxPivot, zOff:  0.14, yOff: -0.05 * hMul, fwdAngle:  0.72, fLen: 0.38 * lenMul, tLen: 0.50 * hMul },
    { idx: 2, parent: pelvisPivot, zOff:  0.02, yOff: -0.04 * hMul, fwdAngle: -0.08, fLen: 0.40 * lenMul, tLen: 0.51 * hMul },
    { idx: 3, parent: pelvisPivot, zOff: -0.20, yOff: -0.04 * hMul, fwdAngle: -0.68, fLen: 0.45 * lenMul, tLen: 0.54 * hMul }
  ];
  for (const hx of hexLegSpecs) {
    for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
      const coxa = addBone(`gxCoxa${hx.idx}_${side}`, hx.parent, sgn * 0.26 * shMul, hx.yOff, hx.zOff);
      coxa.rotation.y = -sgn * hx.fwdAngle; // Zero leg tangling!
      const femur = addBone(`gxFemur${hx.idx}_${side}`, coxa, sgn * 0.05, 0, 0);
      const tibia = addBone(`gxTibia${hx.idx}_${side}`, femur, sgn * hx.fLen * 0.84, 0.13 * hMul, 0);
      addBone(`gxFoot${hx.idx}_${side}`, tibia, sgn * hx.tLen * Math.sin(0.34), -hx.tLen * Math.cos(0.34), 0);
    }
  }

  // Humanoid-slot compatibility aliases
  bones.pelvis = pelvisPivot;
  bones.spine = bodyRoot;
  bones.chest = thoraxPivot;
  bones.neck = neckPivot;
  bones.head = headPivot;
  bones.clavicle_R = thoraxPivot;
  bones.clavicle_L = thoraxPivot;
  bones.back_prop = abdomenBase;
  bones.thigh_R = bones.gxFemur3_R;
  bones.calf_R = bones.gxTibia3_R;
  bones.foot_R = bones.gxFoot3_R;
  bones.thigh_L = bones.gxFemur3_L;
  bones.calf_L = bones.gxTibia3_L;
  bones.foot_L = bones.gxFoot3_L;
  bones.hair_root = headPivot;
  bones.hair_mid = thoraxPivot;
  bones.hair_tip = abdomenBase;
  bones.skirt_back = abdomenBase;
  bones.skirt_front = pelvisPivot;
  bones.skirt_R = pelvisPivot;
  bones.skirt_L = pelvisPivot;
  bones.tailBase = abdomenBase;
  bones.tailMid = abdomenMid;

  addSocket('CHEST_CORE', thoraxPivot, 0, 0.10, 0.06);
  return {
    rootGroup, bones, sockets, addBone, addSocket,
    isQuadruped: false,
    rigKind: 'ground_insect',
    rest: null
  };
}

function applyCreatureStance(rig, stanceId) {
  const b = rig.bones;
  if (rig.rigKind === 'flying_insect') {
    if (stanceId === 'insect_dive') {
      b.bodyRoot.rotation.x = 0.42;
      b.abdomenBase.rotation.x = -0.32;
      b.upper_arm_R.rotation.set(-1.12, 0.16, -0.24);
      b.forearm_R.rotation.set(-0.65, 0, 0);
      b.upper_arm_L.rotation.set(-1.12, -0.16, 0.24);
      b.forearm_L.rotation.set(-0.65, 0, 0);
      b.wing_UL.rotation.set(0.18, -0.66, 0.36);
      b.wing_UR.rotation.set(0.18, 0.66, -0.36);
    } else if (stanceId === 'insect_swarm_cast') {
      b.bodyRoot.position.y += 0.10;
      b.bodyRoot.rotation.x = -0.18;
      b.abdomenBase.rotation.x = 0.24;
      b.upper_arm_R.rotation.set(-0.96, 0.28, -0.68);
      b.forearm_R.rotation.set(-0.72, 0, 0);
      b.upper_arm_L.rotation.set(-0.96, -0.28, 0.68);
      b.forearm_L.rotation.set(-0.72, 0, 0);
      b.wing_UL.rotation.set(0.06, -0.16, 0.44);
      b.wing_UR.rotation.set(0.06, 0.16, -0.44);
    } else {
      // insect_hover
      b.bodyRoot.rotation.x = 0.10;
      b.abdomenBase.rotation.x = 0.12;
      b.upper_arm_R.rotation.set(-0.74, 0.18, -0.36);
      b.forearm_R.rotation.set(-1.08, 0, 0);
      b.upper_arm_L.rotation.set(-0.74, -0.18, 0.36);
      b.forearm_L.rotation.set(-1.08, 0, 0);
    }
    return;
  }

  if (rig.rigKind === 'arachnid_spider') {
    if (stanceId === 'spider_rear_strike') {
      b.bodyRoot.position.y += 0.12;
      b.bodyRoot.rotation.x = -0.38;
      b.abdomenBase.rotation.x = 0.32;
      for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
        b[`spFemur1_${side}`].rotation.z = sgn * 0.56;
        b[`spTibia1_${side}`].rotation.z = sgn * 0.38;
        b[`spFemur2_${side}`].rotation.z = sgn * 0.34;
        b[`fang_${side}`].rotation.x = -0.44;
      }
    } else if (stanceId === 'spider_web_drop') {
      b.bodyRoot.position.y += 0.22;
      b.bodyRoot.rotation.x = 0.24;
      b.abdomenBase.rotation.x = 0.38;
      for (let i = 1; i <= 4; i++) {
        for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
          b[`spFemur${i}_${side}`].rotation.z = sgn * 0.24;
        }
      }
    } else {
      // spider_stalk
      b.bodyRoot.rotation.x = 0.04;
      b.abdomenBase.rotation.x = 0.14;
    }
    return;
  }

  if (rig.rigKind === 'ground_insect') {
    if (stanceId === 'beetle_charge') {
      b.bodyRoot.position.y -= 0.04;
      b.bodyRoot.rotation.x = 0.16;
      b.headPivot.rotation.x = 0.24;
      b.mandible_R.rotation.y = 0.28;
      b.mandible_L.rotation.y = -0.28;
      b.elytra_R.rotation.set(0.02, 0.02, -0.02);
      b.elytra_L.rotation.set(0.02, -0.02, 0.02);
      if (b.hindwing_R) { b.hindwing_R.rotation.set(0.06, -1.48, 0.04); b.hindwing_R.scale.set(0.35, 0.42, 0.42); }
      if (b.hindwing_L) { b.hindwing_L.rotation.set(0.06,  1.48, -0.04); b.hindwing_L.scale.set(0.35, 0.42, 0.42); }
    } else if (stanceId === 'beetle_burrow_rise') {
      // Elytra hinge symmetrically UP & OUT, unfurling gilded veined hindwings cleanly!
      b.bodyRoot.position.y += 0.08;
      b.bodyRoot.rotation.x = -0.24;
      b.elytra_R.rotation.set(0.55, -0.45, -0.42);
      b.elytra_L.rotation.set(0.55,  0.45,  0.42);
      if (b.hindwing_R) { b.hindwing_R.rotation.set(-0.10, 0.12, -0.18); b.hindwing_R.scale.set(1.0, 1.0, 1.0); }
      if (b.hindwing_L) { b.hindwing_L.rotation.set(-0.10, -0.12, 0.18); b.hindwing_L.scale.set(1.0, 1.0, 1.0); }
      b.mandible_R.rotation.y = 0.36;
      b.mandible_L.rotation.y = -0.36;
    } else {
      // beetle_brace — closed flush dome carapace with hindwings tucked cleanly underneath
      b.bodyRoot.rotation.x = 0.03;
      b.elytra_R.rotation.set(0.0, 0.0, 0.0);
      b.elytra_L.rotation.set(0.0, 0.0, 0.0);
      if (b.hindwing_R) { b.hindwing_R.rotation.set(0.06, -1.48, 0.04); b.hindwing_R.scale.set(0.35, 0.42, 0.42); }
      if (b.hindwing_L) { b.hindwing_L.rotation.set(0.06,  1.48, -0.04); b.hindwing_L.scale.set(0.35, 0.42, 0.42); }
    }
  }
}

function applyCreaturePose(rig, poseId = 'idle', phase = 0) {
  resetRigPose(rig);
  const b = rig.bones;
  const r = rig.rest;
  const s = Math.sin(phase * Math.PI * 2);
  const c = Math.cos(phase * Math.PI * 2);
  const fast = Math.sin(phase * Math.PI * 6);

  const addRot = (k, dx = 0, dy = 0, dz = 0) => {
    if (!b[k] || !r[k]) return;
    b[k].rotation.x = r[k].rot.x + dx;
    b[k].rotation.y = r[k].rot.y + dy;
    b[k].rotation.z = r[k].rot.z + dz;
  };
  const addPos = (k, dx = 0, dy = 0, dz = 0) => {
    if (!b[k] || !r[k]) return;
    b[k].position.x = r[k].pos.x + dx;
    b[k].position.y = r[k].pos.y + dy;
    b[k].position.z = r[k].pos.z + dz;
  };

  if (rig.rigKind === 'flying_insect') {
    const flap = fast * 0.42;
    addRot('wing_UL', 0, -flap, flap * 0.55);
    addRot('wing_UR', 0, flap, -flap * 0.55);
    addRot('wing_LL', 0, -flap * 0.82, flap * 0.40);
    addRot('wing_LR', 0, flap * 0.82, -flap * 0.40);
    addRot('antenna_R', s * 0.14, 0, c * 0.10);
    addRot('antenna_L', -s * 0.14, 0, -c * 0.10);

    if (poseId === 'windup') {
      addPos('bodyRoot', 0, 0.12, -0.14);
      addRot('bodyRoot', -0.26, -0.22, 0);
      addRot('abdomenBase', 0.45, 0, 0);
      addRot('upper_arm_R', -0.65, 0.20, -0.45);
      addRot('upper_arm_L', -0.50, -0.20, 0.45);
      addRot('fiFemur2_R', 0.24, 0, -0.18);
      addRot('fiFemur2_L', 0.24, 0, 0.18);
      addRot('fiFemur3_R', 0.34, 0, -0.20);
      addRot('fiFemur3_L', 0.34, 0, 0.20);
    } else if (poseId === 'slash') {
      addPos('bodyRoot', 0, -0.06, 0.28);
      addRot('bodyRoot', 0.36, 0.34, 0);
      addRot('abdomenBase', -0.42, 0, 0);
      addRot('upper_arm_R', -0.95, -0.35, 0.40);
      addRot('forearm_R', 0.72, 0, 0);
      addRot('upper_arm_L', -0.60, 0.25, 0.35);
      addRot('fiTibia2_R', 0.30, 0, 0);
      addRot('fiTibia2_L', 0.30, 0, 0);
    } else if (poseId === 'cast') {
      addPos('bodyRoot', 0, 0.14 + s * 0.04, 0);
      addRot('bodyRoot', -0.22, 0, 0);
      addRot('abdomenBase', 0.32 + s * 0.10, 0, 0);
      addRot('upper_arm_R', -0.70, 0.35, -0.70);
      addRot('upper_arm_L', -0.70, -0.35, 0.70);
    } else if (poseId === 'lunge') {
      addPos('bodyRoot', 0, -0.08, 0.36);
      addRot('bodyRoot', 0.52, 0, 0);
      addRot('abdomenBase', -0.58, 0, 0);
      addRot('stingerPivot', -0.35, 0, 0);
      addRot('fiFemur2_R', 0.36, 0, 0);
      addRot('fiFemur2_L', 0.36, 0, 0);
      addRot('fiFemur3_R', 0.42, 0, 0);
      addRot('fiFemur3_L', 0.42, 0, 0);
    } else if (poseId === 'ohk') {
      addPos('bodyRoot', 0, 0.22 + s * 0.04, 0.06);
      addRot('bodyRoot', -0.32, 0, 0);
      addRot('abdomenBase', 0.55, 0, 0);
      addRot('upper_arm_R', -0.95, 0.42, -0.82);
      addRot('upper_arm_L', -0.95, -0.42, 0.82);
    } else {
      addPos('bodyRoot', 0, s * 0.045, 0);
      addRot('abdomenBase', s * 0.08, 0, 0);
      addRot('fiFemur2_R', s * 0.06, 0, 0);
      addRot('fiFemur2_L', -s * 0.06, 0, 0);
      addRot('fiFemur3_R', -s * 0.06, 0, 0);
      addRot('fiFemur3_L', s * 0.06, 0, 0);
    }
  } else if (rig.rigKind === 'arachnid_spider') {
    if (poseId === 'windup') {
      addPos('bodyRoot', 0, -0.10, -0.12);
      addRot('bodyRoot', -0.24, 0, 0);
      addRot('abdomenBase', 0.28, 0, 0);
      for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
        addRot(`spFemur1_${side}`, 0, 0, sgn * 0.48);
        addRot(`spFemur2_${side}`, 0, 0, sgn * 0.28);
        addRot(`fang_${side}`, -0.36, 0, -sgn * 0.16);
      }
    } else if (poseId === 'slash') {
      addPos('bodyRoot', 0, 0.10, 0.24);
      addRot('bodyRoot', -0.32, 0.18, 0);
      for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
        addRot(`spFemur1_${side}`, -0.35, -sgn * 0.24, sgn * 0.64);
        addRot(`spTibia1_${side}`, 0, 0, -sgn * 0.35);
        addRot(`spFemur2_${side}`, -0.20, 0, sgn * 0.36);
        addRot(`fang_${side}`, -0.58, 0, -sgn * 0.24);
      }
    } else if (poseId === 'cast') {
      addPos('bodyRoot', 0, 0.08 + s * 0.03, -0.06);
      addRot('bodyRoot', 0.16, 0, 0);
      addRot('abdomenBase', 0.46 + s * 0.12, 0, 0);
      for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
        addRot(`spFemur1_${side}`, 0, 0, sgn * (0.34 + s * 0.14));
        addRot(`spFemur4_${side}`, 0, 0, sgn * (0.24 - s * 0.12));
      }
    } else if (poseId === 'lunge') {
      addPos('bodyRoot', 0, 0.08, 0.34);
      addRot('bodyRoot', 0.20, 0, 0);
      for (let i = 1; i <= 4; i++) {
        for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
          addRot(`spCoxa${i}_${side}`, 0, -sgn * 0.32, 0);
          addRot(`spFemur${i}_${side}`, 0, 0, sgn * 0.22);
        }
      }
    } else if (poseId === 'ohk') {
      addPos('bodyRoot', 0, 0.22 + s * 0.03, 0.04);
      addRot('bodyRoot', -0.52, 0, 0);
      addRot('abdomenBase', 0.44, 0, 0);
      for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
        addRot(`spFemur1_${side}`, -0.20, 0, sgn * 0.78);
        addRot(`spTibia1_${side}`, 0, 0, sgn * 0.42);
        addRot(`spFemur2_${side}`, -0.10, 0, sgn * 0.62);
        addRot(`fang_${side}`, -0.66, 0, -sgn * 0.26);
      }
    } else {
      // Alternating 8-leg spider idle breathing
      addPos('bodyRoot', 0, s * 0.025, 0);
      addRot('abdomenBase', s * 0.06, 0, 0);
      for (let i = 1; i <= 4; i++) {
        const alt = (i % 2 === 0 ? 1 : -1) * s;
        for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
          addRot(`spFemur${i}_${side}`, 0, 0, sgn * alt * 0.07);
          addRot(`spTibia${i}_${side}`, 0, 0, -sgn * alt * 0.05);
        }
      }
      addRot('fang_R', -0.08 * (0.5 + 0.5 * s), 0, 0);
      addRot('fang_L', -0.08 * (0.5 + 0.5 * c), 0, 0);
    }
  } else if (rig.rigKind === 'ground_insect') {
    const setScarabWings = (openAmt, buzz = 0) => {
      if (b.elytra_R && b.elytra_L) {
        b.elytra_R.rotation.set(openAmt * 0.58, -openAmt * 0.52, -openAmt * 0.45);
        b.elytra_L.rotation.set(openAmt * 0.58,  openAmt * 0.52,  openAmt * 0.45);
      }
      if (b.hindwing_R && b.hindwing_L) {
        const sc = 0.35 + openAmt * 0.65;
        b.hindwing_R.scale.set(sc, sc, sc);
        b.hindwing_L.scale.set(sc, sc, sc);
        b.hindwing_R.rotation.set(-0.10 * openAmt, -1.48 * (1 - openAmt) + 0.14 * openAmt, -0.18 * openAmt + buzz);
        b.hindwing_L.rotation.set(-0.10 * openAmt,  1.48 * (1 - openAmt) - 0.14 * openAmt,  0.18 * openAmt - buzz);
      }
    };
    if (poseId === 'windup') {
      addPos('bodyRoot', 0, -0.04, -0.12);
      addRot('bodyRoot', 0.14, -0.12, 0);
      addRot('headPivot', 0.22, 0, 0);
      addRot('mandible_R', 0, 0.45, 0);
      addRot('mandible_L', 0, -0.45, 0);
      setScarabWings(0.45, 0);
    } else if (poseId === 'slash') {
      addPos('bodyRoot', 0, 0.04, 0.24);
      addRot('bodyRoot', -0.22, 0.14, 0);
      addRot('headPivot', -0.38, 0, 0);
      addRot('mandible_R', 0, -0.34, 0);
      addRot('mandible_L', 0, 0.34, 0);
      setScarabWings(0.25, 0);
    } else if (poseId === 'cast') {
      addPos('bodyRoot', 0, 0.08 + s * 0.03, 0);
      addRot('bodyRoot', -0.18, 0, 0);
      setScarabWings(1.0, fast * 0.34);
      addRot('mandible_R', 0, 0.32, 0);
      addRot('mandible_L', 0, -0.32, 0);
    } else if (poseId === 'lunge') {
      addPos('bodyRoot', 0, -0.04, 0.32);
      addRot('bodyRoot', 0.22, 0, 0);
      addRot('headPivot', 0.34, 0, 0);
      addRot('mandible_R', 0, 0.22, 0);
      addRot('mandible_L', 0, -0.22, 0);
      setScarabWings(0.15, 0);
      for (let i = 1; i <= 3; i++) {
        for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
          addRot(`gxCoxa${i}_${side}`, 0, sgn * 0.22, 0);
        }
      }
    } else if (poseId === 'ohk') {
      addPos('bodyRoot', 0, 0.14 + s * 0.03, 0.04);
      addRot('bodyRoot', -0.34, 0, 0);
      addRot('headPivot', -0.24, 0, 0);
      setScarabWings(1.0, fast * 0.42);
      addRot('mandible_R', 0, 0.52, 0);
      addRot('mandible_L', 0, -0.52, 0);
    } else {
      addPos('bodyRoot', 0, s * 0.014, 0);
      addRot('mandible_R', 0, 0.08 * (0.5 + 0.5 * s), 0);
      addRot('mandible_L', 0, -0.08 * (0.5 + 0.5 * s), 0);
      setScarabWings(0.02 + Math.max(0, s) * 0.04, 0);
      for (let i = 1; i <= 3; i++) {
        const alt = (i % 2 === 0 ? 1 : -1) * s;
        for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
          addRot(`gxFemur${i}_${side}`, 0, 0, sgn * alt * 0.05);
        }
      }
    }
  }

  if (b.aura_orbit && r.aura_orbit) {
    b.aura_orbit.rotation.y = r.aura_orbit.rot.y + phase * Math.PI * 2;
  }
  assertRigFinite(rig, `${rig.rigKind}_pose_${poseId}`);
}

function applyJointPoseDeltas(rig, jp) {
  if (!jp) return;
  const b = rig.bones;
  if (rig.isOrbEntity) {
    if (b.hover_pivot) {
      b.hover_pivot.position.y += jp.floatHeight || 0;
      b.hover_pivot.rotation.x += (jp.spinePitch || 0) * 0.55;
      b.hover_pivot.rotation.y += (jp.spineYaw || 0) * 0.65;
    }
    if (b.gyro_tilt) {
      b.gyro_tilt.rotation.x += (jp.chestPitch || 0) * 0.60;
      b.gyro_tilt.rotation.z += (jp.headPitch || 0) * 0.45;
    }
    if (b.inner_ring) b.inner_ring.rotation.y += (jp.armRFwd || 0) * 0.80;
    if (b.outer_ring) b.outer_ring.rotation.y -= (jp.armLFwd || 0) * 0.80;
    return;
  }
  if (rig.isQuadruped) {
    if (b.pelvisPivot) {
      b.pelvisPivot.position.y += jp.floatHeight || 0;
      b.pelvisPivot.rotation.z -= (jp.spinePitch || 0) * 0.45;
      b.pelvisPivot.rotation.y += (jp.spineYaw || 0) * 0.35;
    }
    if (b.chestPivot) {
      b.chestPivot.rotation.z -= (jp.chestPitch || 0) * 0.55;
      b.chestPivot.rotation.y += (jp.spineYaw || 0) * 0.50;
    }
    if (b.neckPivot) b.neckPivot.rotation.z += (jp.neckPitch || 0) * 0.65;
    if (b.headPivot) {
      b.headPivot.rotation.z += (jp.headPitch || 0) * 0.65;
      b.headPivot.rotation.y += (jp.headYaw || 0) * 0.75;
      b.headPivot.rotation.x += (jp.headRoll || 0) * 0.75;
    }
    if (b.jawPivot) b.jawPivot.rotation.z -= (jp.jawOpen || 0) * 0.65;
    if (b.shoulderFR) {
      b.shoulderFR.position.z += (jp.shoulderSpread || 0) * 0.14;
      b.shoulderFR.rotation.z += (jp.armRFwd || 0) * 0.75;
    }
    if (b.elbowFR) b.elbowFR.rotation.z -= (jp.elbowRBend || 0) * 0.75;
    if (b.shoulderFL) {
      b.shoulderFL.position.z -= (jp.shoulderSpread || 0) * 0.14;
      b.shoulderFL.rotation.z += (jp.armLFwd || 0) * 0.75;
    }
    if (b.elbowFL) b.elbowFL.rotation.z -= (jp.elbowLBend || 0) * 0.75;
    if (b.hipHR) {
      b.hipHR.position.z += (jp.hipSpread || 0) * 0.12;
      b.hipHR.rotation.z += (jp.thighRFwd || 0) * 0.70;
    }
    if (b.hockHR) b.hockHR.rotation.z -= (jp.kneeRBend || 0) * 0.70;
    if (b.hipHL) {
      b.hipHL.position.z -= (jp.hipSpread || 0) * 0.12;
      b.hipHL.rotation.z += (jp.thighLFwd || 0) * 0.70;
    }
    if (b.hockHL) b.hockHL.rotation.z -= (jp.kneeLBend || 0) * 0.70;
    if (b.tailBase) b.tailBase.rotation.z -= (jp.tailLift || 0) * 0.65;
    if (b.tailMid) b.tailMid.rotation.z -= (jp.tailLift || 0) * 0.45;
    return;
  }

  // Biped joint shaping
  if (b.pelvis) b.pelvis.position.y += jp.floatHeight || 0;
  if (b.spine) {
    b.spine.rotation.x += (jp.spinePitch || 0) * 0.65;
    b.spine.rotation.y += (jp.spineYaw || 0) * 0.55;
  }
  if (b.chest) {
    b.chest.rotation.x += (jp.chestPitch || 0) * 0.65;
    b.chest.rotation.y += (jp.spineYaw || 0) * 0.45;
  }
  if (b.neck) b.neck.rotation.x += (jp.neckPitch || 0) * 0.65;
  if (b.head) {
    b.head.rotation.x += (jp.headPitch || 0) * 0.75;
    b.head.rotation.y += (jp.headYaw || 0) * 0.85;
    b.head.rotation.z += (jp.headRoll || 0) * 0.75;
  }
  if (b.upper_arm_R) {
    b.upper_arm_R.rotation.z -= (jp.shoulderSpread || 0) * 0.55;
    b.upper_arm_R.rotation.x -= (jp.armRFwd || 0) * 0.85;
  }
  if (b.forearm_R) b.forearm_R.rotation.x -= (jp.elbowRBend || 0) * 0.85;
  if (b.upper_arm_L) {
    b.upper_arm_L.rotation.z += (jp.shoulderSpread || 0) * 0.55;
    b.upper_arm_L.rotation.x -= (jp.armLFwd || 0) * 0.85;
  }
  if (b.forearm_L) b.forearm_L.rotation.x -= (jp.elbowLBend || 0) * 0.85;
  if (b.thigh_R) {
    b.thigh_R.rotation.z -= (jp.hipSpread || 0) * 0.45;
    b.thigh_R.rotation.x -= (jp.thighRFwd || 0) * 0.85;
  }
  if (b.calf_R) b.calf_R.rotation.x += (jp.kneeRBend || 0) * 0.85;
  if (b.thigh_L) {
    b.thigh_L.rotation.z += (jp.hipSpread || 0) * 0.45;
    b.thigh_L.rotation.x -= (jp.thighLFwd || 0) * 0.85;
  }
  if (b.calf_L) b.calf_L.rotation.x += (jp.kneeLBend || 0) * 0.85;
  if (b.skirt_back) b.skirt_back.rotation.x += (jp.tailLift || 0) * 0.55;
  if (b.tailBase) b.tailBase.rotation.x += (jp.tailLift || 0) * 0.55;
}

/* ============================================================================
 * HEROIC REST STANCES (Applied BEFORE captureRestPose — Zero Stiff Mannequins!)
 * ============================================================================ */

function applyOrbStance(rig, stanceId) {
  const b = rig.bones;
  if (!b) return;
  if (stanceId === 'orb_gyro_surge') {
    b.hover_pivot.position.y += 0.08;
    b.gyro_tilt.rotation.set(0.32, 0.18, -0.28);
    b.inner_ring.rotation.set(0.55, 0.40, 0.25);
    b.outer_ring.rotation.set(-0.48, -0.35, 0.62);
    b.equator_ring.rotation.set(0.18, 0.0, -0.36);
  } else if (stanceId === 'orb_chain_sling') {
    b.hover_pivot.position.z += 0.14;
    b.hover_pivot.rotation.set(0.24, 0.0, -0.22);
    b.gyro_tilt.rotation.set(-0.26, 0.44, 0.34);
    b.chain_shackle.rotation.set(-0.55, 0.0, 0.32);
  } else if (stanceId === 'orb_nova_pulse') {
    b.hover_pivot.position.y += 0.12;
    b.core.scale.set(1.12, 1.12, 1.12);
    b.inner_ring.rotation.set(0.78, 0.0, 0.42);
    b.outer_ring.rotation.set(-0.72, 0.0, -0.45);
    b.crown_apex.position.y += 0.08;
  } else {
    // celestial_float default
    b.gyro_tilt.rotation.set(0.16, 0.12, -0.14);
    b.inner_ring.rotation.set(0.42, 0.15, 0.28);
    b.outer_ring.rotation.set(-0.38, -0.20, -0.44);
    b.equator_ring.rotation.set(0.12, 0.0, 0.18);
  }
}

function buildForgeOrbMeshes(rig, mats, recipe, trackers) {
  const b = rig.bones;
  const spec = rig.orbSpec || { coreRadius: 0.40, innerRingR: 0.62, outerRingR: 0.78, satOrbitR: 0.94, satCount: 4 };
  const isEclipse = recipe.rosterSourceId === 'pop' || recipe.paletteId === 'shadow_eclipse';
  const coreMat = mats.armor || mats.cloth;
  const trimMat = mats.gold || mats.metal;
  const accentMat = mats.metal || mats.gold;
  const darkMat = mats.darkArmor || mats.darkCloth;
  const glowMat = mats.glow || mats.flameBright || trimMat;
  const addTracked = (slot, parent, geo, mat, id, opts = {}) => {
    const m = makePartMesh(geo, mat, id, opts);
    parent.add(m);
    if (trackers?.[slot]) trackers[slot].push(m);
    return m;
  };

  // 1. Faceted celestial crystal core (octa-faceted for solar / dodeca-faceted for eclipse) + inner glowing nucleus
  const coreGeo = isEclipse ? new THREE.DodecahedronGeometry(spec.coreRadius, 1) : new THREE.OctahedronGeometry(spec.coreRadius, 1);
  addTracked('torso', b.core, coreGeo, coreMat, 'ORB_FACETED_CORE');
  addTracked('torso', b.core, new THREE.OctahedronGeometry(spec.coreRadius * 0.56, 0), glowMat, 'ORB_INNER_NUCLEUS');
  // 8 equatorial & meridian beveled prism ribs framing the faceted sphere
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const rib = addTracked('torso', b.core, new THREE.BoxGeometry(0.048, spec.coreRadius * 1.42, 0.052), trimMat, `ORB_CORE_RIB_${i}`);
    rib.position.set(Math.cos(a) * spec.coreRadius * 0.86, 0, Math.sin(a) * spec.coreRadius * 0.86);
    rib.rotation.y = -a;
  }
  // 2. Expressive celestial face-sigil mask on +Z front facet
  const eyeGeo = isEclipse ? new THREE.BoxGeometry(0.13, 0.042, 0.045) : new THREE.OctahedronGeometry(0.052, 0);
  for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
    const eye = addTracked('head', b.core, eyeGeo.clone(), glowMat, `ORB_SIGIL_EYE_${side}`, { forceGlyph: isEclipse ? '>' : '*' });
    eye.position.set(sgn * 0.145, 0.08, spec.coreRadius * 0.92);
    eye.rotation.z = sgn * (isEclipse ? -0.34 : 0.22);
    const brow = addTracked('head', b.core, new THREE.BoxGeometry(0.12, 0.028, 0.04), darkMat, `ORB_SIGIL_BROW_${side}`);
    brow.position.set(sgn * 0.145, 0.145, spec.coreRadius * 0.90);
    brow.rotation.z = sgn * (isEclipse ? -0.28 : 0.16);
  }
  const mouth = addTracked('head', b.core, new THREE.TorusGeometry(0.10, 0.020, 6, 12, Math.PI), darkMat, 'ORB_SIGIL_CREST');
  mouth.position.set(0, -0.05, spec.coreRadius * 0.92);
  mouth.rotation.z = isEclipse ? 0 : Math.PI;

  // 3. Crown apex finial (floating solar spire or lunar crescent horns)
  const apexRing = addTracked('headgear', b.crown_apex, new THREE.TorusGeometry(0.16, 0.026, 6, 16), trimMat, 'ORB_CROWN_HALO');
  apexRing.rotation.x = Math.PI * 0.5;
  apexRing.position.set(0, 0.04, 0);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const h = i === 0 ? 0.24 : 0.16;
    const sp = addTracked('headgear', b.crown_apex, new THREE.ConeGeometry(0.038, h, 4), i % 2 === 0 ? trimMat : accentMat, `ORB_CROWN_SPIRE_${i}`);
    sp.position.set(Math.cos(a) * 0.14, 0.12 + (i === 0 ? 0.04 : 0), Math.sin(a) * 0.14);
    sp.rotation.z = -Math.cos(a) * 0.35;
    sp.rotation.x = Math.sin(a) * 0.35;
  }

  // 4. Counter-rotating armillary gyro rings with etched cardinal rune nodes
  addTracked('shoulders', b.inner_ring, new THREE.TorusGeometry(spec.innerRingR, 0.032, 8, 28), trimMat, 'ORB_GYRO_INNER');
  addTracked('backProp', b.outer_ring, new THREE.TorusGeometry(spec.outerRingR, 0.028, 8, 32), isEclipse ? accentMat : trimMat, 'ORB_GYRO_OUTER');
  addTracked('collar', b.equator_ring, new THREE.TorusGeometry(spec.innerRingR * 0.88, 0.020, 6, 24), darkMat, 'ORB_GYRO_EQUATOR');
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    const nodeIn = addTracked('shoulders', b.inner_ring, new THREE.OctahedronGeometry(0.056, 0), k % 2 === 0 ? glowMat : accentMat, `ORB_INNER_NODE_${k}`);
    nodeIn.position.set(Math.cos(a) * spec.innerRingR, Math.sin(a) * spec.innerRingR, 0);
    const finOut = addTracked('backProp', b.outer_ring, new THREE.ConeGeometry(0.042, 0.16, 4), k % 2 === 0 ? trimMat : darkMat, `ORB_OUTER_FIN_${k}`);
    finOut.position.set(Math.cos(a) * (spec.outerRingR + 0.07), Math.sin(a) * (spec.outerRingR + 0.07), 0);
    finOut.rotation.z = a - Math.PI * 0.5;
  }

  // 5. Orbiting satellite crystal mini-orbs (each with mini ring!)
  for (let i = 0; i < spec.satCount; i++) {
    const sb = b[`sat_${i}`];
    if (!sb) continue;
    addTracked('weaponR', sb, new THREE.OctahedronGeometry(0.11, 0), i % 2 === 0 ? glowMat : accentMat, `ORB_SAT_CORE_${i}`);
    const sRing = addTracked('weaponL', sb, new THREE.TorusGeometry(0.16, 0.018, 6, 14), trimMat, `ORB_SAT_RING_${i}`);
    sRing.rotation.set(0.5 + i * 0.4, 0.3 * i, 0.4);
  }

  // 6. Astral Duo Chain Shackle + hanging heavy forged chain links beneath the orb
  addTracked('waist', b.chain_shackle, new THREE.TorusGeometry(0.11, 0.028, 6, 14), darkMat, 'ORB_CHAIN_COLLAR');
  for (let c = 0; c < 4; c++) {
    const link = addTracked('legs', b.chain_shackle, new THREE.TorusGeometry(0.068, 0.022, 6, 12), c % 2 === 0 ? trimMat : darkMat, `ORB_CHAIN_LINK_${c}`);
    link.position.set(0, -0.09 - c * 0.088, -0.02 * c);
    link.rotation.y = (c % 2) * (Math.PI * 0.5);
  }
}

function applyHeroicStance(rig, stanceId, archId, parts) {
  if (rig.isOrbEntity) {
    applyOrbStance(rig, stanceId);
    return;
  }
  if (rig.isQuadruped) {
    applyQuadrupedStance(rig, stanceId);
    return;
  }
  if (rig.rigKind === 'flying_insect' || rig.rigKind === 'arachnid_spider' || rig.rigKind === 'ground_insect') {
    applyCreatureStance(rig, stanceId);
    return;
  }
  const b = rig.bones;
  const hasTwoHandBlade = parts.weaponR === 'lina_royal_solar_blade' || parts.weaponR === 'ronin_curved_katana' || parts.weaponR === 'glacial_spire_staff' || parts.weaponR === 'custom_forged_sword' || parts.weaponR === 'claymore_sunburst' || parts.weaponR === 'obsidian_flamberge' || parts.weaponR === 'twin_fang_greatsword' || parts.weaponR === 'jade_dragon_odachi' || parts.weaponR === 'crimson_scimitar' || parts.weaponR === 'duelist_basket_rapier' || parts.weaponR === 'serrated_saw_cleaver';

  if (stanceId === 'regal_frost_floating') {
    // Frost Authoritative Neutral Floating Ice Maiden Stance (frost_ice_maiden_neutral.mjs)
    b.pelvis.position.z += 0.04;
    b.pelvis.rotation.set(0.02, -0.05, 0.015);
    b.spine.rotation.set(-0.04, 0.04, -0.015);
    b.chest.rotation.set(0, 0.02, 0);
    b.head.rotation.set(-0.04, 0.06, 0.015);
    b.upper_arm_R.rotation.set(0.08, -0.06, -0.24);
    b.forearm_R.rotation.set(-0.24, 0.08, -0.10);
    if (b.hand_R) b.hand_R.rotation.set(0.14, 0.12, -0.08);
    b.upper_arm_L.rotation.set(-0.14, 0.10, 0.72);
    b.forearm_L.rotation.set(-0.20, -0.08, 0.54);
    if (b.hand_L) b.hand_L.rotation.set(0.06, 0.0, -0.18);
    b.thigh_R.rotation.set(-0.08, 0.05, 0.04);
    b.calf_R.rotation.set(0.16, 0, -0.02);
    if (b.foot_R) b.foot_R.rotation.set(0.56, 0.06, 0.03);
    b.thigh_L.rotation.set(-0.26, -0.06, -0.03);
    b.calf_L.rotation.set(0.36, 0, 0.03);
    if (b.foot_L) b.foot_L.rotation.set(0.44, -0.06, -0.03);
    if (b.cloak_L) b.cloak_L.rotation.set(0.06, -0.18, 0.08);
    if (b.cloak_R) b.cloak_R.rotation.set(0.06, 0.18, -0.08);
    if (b.hair_root) b.hair_root.rotation.set(0.18, 0, 0);
    if (b.hair_mid) b.hair_mid.rotation.set(0.10, 0, 0);
    return;
  }

  if (archId === 'quadruped_beast' || stanceId === 'quadruped_prowl') {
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
  } else if (stanceId === 'adventurer_grounded') {
    // Canonical capeless hero stance: grounded athletic footing, blade held low/ready at right side, balanced left arm
    b.pelvis.rotation.y = 0.14;
    b.spine.rotation.y = -0.08;
    b.head.rotation.y = -0.06;
    b.upper_arm_R.rotation.set(-0.18, 0.12, -0.22);
    b.forearm_R.rotation.set(-0.28, 0, 0);
    b.weapon_R.rotation.set(0.32, 0.10, 0.14);
    b.upper_arm_L.rotation.set(-0.12, -0.08, 0.18);
    b.forearm_L.rotation.set(-0.24, 0, 0);
    b.thigh_L.rotation.set(-0.14, 0, 0.08);
    b.calf_L.rotation.set(0.14, 0, 0);
    b.thigh_R.rotation.set(0.12, 0, -0.08);
    b.calf_R.rotation.set(0.12, 0, 0);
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
    if (parts.legs === 'lina_rippling_flame_skirt') {
      b.pelvis.position.y += 0.24;
    }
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
  const parts = recipe.parts;

  const isQuadArch = arch.id === 'quadruped_beast';
  const isOrbArch = arch.id === 'floating_orb' || Boolean(arch.isOrbEntity);
  const isCreatureArch = arch.id === 'flying_insect' || arch.id === 'arachnid_spider' || arch.id === 'ground_insect';
  const isFrostRig = !isQuadArch && !isOrbArch && !isCreatureArch && (recipe.rosterSourceId === 'frost' || parts.torso === 'canon_frost_torso');

  // Apply body proportion sliders directly into canonical skeleton bone lengths & widths
  const baseCfg = isFrostRig ? CANONICAL_BOSS_META.frost.rigCfg : arch.rigCfg;
  const legMul = p.height * p.limbLen;
  const rigCfg = {
    pelvisY:   baseCfg.pelvisY * (isFrostRig ? p.height : legMul),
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

  let rig;
  if (isOrbArch) {
    const oCfg = arch.orbCfg || {};
    rig = createOrbEntitySkeleton({
      hoverY: (oCfg.hoverY ?? 1.16) * p.height,
      coreRadius: (oCfg.coreRadius ?? 0.40) * (0.72 + 0.28 * p.shoulders),
      innerRingR: (oCfg.innerRingR ?? 0.62) * (0.76 + 0.24 * p.limbLen),
      outerRingR: (oCfg.outerRingR ?? 0.78) * (0.76 + 0.24 * p.limbLen),
      satOrbitR: (oCfg.satOrbitR ?? 0.94) * (0.76 + 0.24 * p.limbLen),
      satCount: oCfg.satCount ?? 4
    });
  } else if (isQuadArch) rig = createQuadrupedSkeleton(p);
  else if (arch.id === 'flying_insect') rig = createFlyingInsectSkeleton(p);
  else if (arch.id === 'arachnid_spider') rig = createArachnidSpiderSkeleton(p);
  else if (arch.id === 'ground_insect') rig = createGroundInsectSkeleton(p);
  else rig = createHumanoidSkeleton(rigCfg);

  if (isFrostRig) {
    rig.isFrostRig = true;
    rig.bones.neck.position.set(0, 0.09 * p.height, 0.008);
    rig.bones.head.position.set(0, 0.13 * p.height, 0.012);
  }

  const headScale = arch.headScale * p.headScale;
  const sx = arch.torsoScale[0] * p.shoulders;
  const sy = arch.torsoScale[1] * p.height;
  const sz = arch.torsoScale[2] * (0.85 + 0.15 * p.shoulders) * (p.chestDepth ?? 1.0);
  const ls = arch.limbScale;
  const legLs = ls * (p.legBulk ?? 1.0);
  const armLs = ls * (p.armBulk ?? 1.0);

  const slotTrackers = Object.fromEntries(MODULAR_SLOT_ORDER.map((s) => [s, []]));

  if (isOrbArch) {
    buildForgeOrbMeshes(rig, mats, recipe, slotTrackers);
    attachAuraPart(rig, parts.aura, mats, slotTrackers.aura);
  } else {
    attachHeadPart(rig, parts.head, mats, headScale, slotTrackers.head);
    attachHairPart(rig, parts.hair, mats, headScale, slotTrackers.hair);
    attachHeadgearPart(rig, parts.headgear, mats, headScale, slotTrackers.headgear);
    attachCollarPart(rig, parts.collar, mats, sx, sy, sz, slotTrackers.collar);
    attachTorsoPart(rig, parts.torso, mats, sx, sy, sz, p.waist, slotTrackers.torso);
    attachShouldersPart(rig, parts.shoulders, mats, sx, sy, sz, slotTrackers.shoulders);
    attachWaistPart(rig, parts.waist, mats, sx, sz, p.waist, slotTrackers.waist);
    attachLegsPart(rig, parts.legs, mats, legLs, rigCfg.thighL, rigCfg.calfL, slotTrackers.legs);
    attachArmsPart(rig, parts.arms, mats, armLs, rigCfg.upperArmL, rigCfg.forearmL, slotTrackers.arms);
    attachBackPropPart(rig, parts.backProp, mats, slotTrackers.backProp);
    attachWeaponRPart(rig, parts.weaponR, mats, slotTrackers.weaponR, recipe.weaponForge);
    attachWeaponLPart(rig, parts.weaponL, mats, slotTrackers.weaponL, recipe.weaponForgeL);
    attachAuraPart(rig, parts.aura, mats, slotTrackers.aura);
  }

  // Tag every slot group & child mesh with forgeSlot for click-drag picking in Forge, and apply partTweaks
  for (const slot of MODULAR_SLOT_ORDER) {
    for (const entry of (slotTrackers[slot] || [])) {
      const n = entry.node || entry;
      n.userData = { ...(n.userData || {}), forgeSlot: slot, forgeSgn: entry.sgn || 0 };
      n.traverse((ch) => {
        if (ch.isMesh) {
          ch.userData = { ...(ch.userData || {}), forgeSlot: slot, forgeSgn: entry.sgn || 0 };
        }
      });
    }
    if (recipe.partTweaks?.[slot]) {
      applySlotTintAndTweaks(slotTrackers[slot], recipe.partTweaks[slot]);
    }
  }

  // Canonical sockets guaranteed across EVERY modular rig
  if (isOrbArch) {
    // Already registered natively by createOrbEntitySkeleton (GROUND_ANCHOR, CORE_PULSE, CHEST_CORE, CROWN_APEX, ORBIT_RING_L/R, WEAPON_TIP_R, HAND_CAST_L, BACK_WING_L/R, CHAIN_LINK)
  } else if (rig.isQuadruped) {
    rig.addSocket('CROWN_APEX', rig.bones.headPivot, 0.10 * headScale, 0.24 * headScale, 0);
    rig.addSocket('BACK_WING_L', rig.bones.crestPivot, 0.0, 0.24, -0.44);
    rig.addSocket('BACK_WING_R', rig.bones.crestPivot, 0.0, 0.24, 0.44);
  } else if (isCreatureArch) {
    rig.addSocket('CROWN_APEX', rig.bones.headPivot, 0, 0.28 * headScale, 0.04);
    rig.addSocket('BACK_WING_L', rig.bones.chest, 0.56, 0.22, -0.14);
    rig.addSocket('BACK_WING_R', rig.bones.chest, -0.56, 0.22, -0.14);
  } else {
    rig.addSocket('CROWN_APEX', rig.bones.head, 0, 0.34 * headScale, 0);
    rig.addSocket('BACK_WING_L', rig.bones.back_prop,  0.64, 0.24, -0.10);
    rig.addSocket('BACK_WING_R', rig.bones.back_prop, -0.64, 0.24, -0.10);
  }

  if (Array.isArray(glbAttachments)) {
    for (const att of glbAttachments) {
      if (att?.scene) attachExternalGlbToSocket(rig, att.scene, att);
    }
  }

  // Apply heroic rest stance BEFORE captureRestPose so every preset looks benchmark-ready!
  applyHeroicStance(rig, recipe.stanceId, arch.id, parts);

  // Apply custom Spine Hunch / Posture Arch on top of the stance
  const hunch = p.hunch ?? 0.0;
  if (hunch !== 0.0) {
    if (isOrbArch) {
      rig.bones.hover_pivot.rotation.x += hunch * 0.45;
      rig.bones.gyro_tilt.rotation.x -= hunch * 0.30;
    } else if (rig.isQuadruped) {
      rig.bones.chestPivot.rotation.z -= hunch * 0.45;
      rig.bones.neckPivot.rotation.z -= hunch * 0.35;
      rig.bones.headPivot.rotation.z += hunch * 0.40;
    } else if (isCreatureArch) {
      rig.bones.bodyRoot.rotation.x += hunch * 0.42;
      rig.bones.headPivot.rotation.x -= hunch * 0.34;
    } else {
      rig.bones.spine.rotation.x += hunch * 0.65;
      rig.bones.chest.rotation.x += hunch * 0.52;
      rig.bones.head.rotation.x -= hunch * 0.52;
    }
  }

  // Apply Spore user-sculpted jointPose BEFORE captureRestPose so it persists across poses & bakes!
  applyJointPoseDeltas(rig, recipe.jointPose);

  // Mount live 3D Companions, Energy Tethering & Body Surface FX after stance settles sockets!
  attachDynamicFx3D(rig, recipe, mats);

  const uniformScale = clampNum(recipe.scale, 0.70, 1.35, 1.0);
  rig.rootGroup.scale.setScalar(uniformScale);
  rig.archetype = arch;
  rig.materials = mats;
  rig.recipe = recipe;

  const rosterMeta = recipe.rosterSourceId ? CANONICAL_BOSS_META[recipe.rosterSourceId] : null;
  const specCam = (rosterMeta && rosterMeta.camSpec && !isCreatureArch && (
    (rosterMeta.isQuadruped && isQuadArch) || (!rosterMeta.isQuadruped && !isQuadArch)
  )) ? {
    target: rosterMeta.camSpec.target,
    halfHeight: rosterMeta.camSpec.halfHeight ?? rosterMeta.camSpec.ortho_half_height ?? arch.camSpec.halfHeight,
    elevationDeg: rosterMeta.camSpec.elevationDeg ?? rosterMeta.camSpec.elevation_deg ?? arch.camSpec.elevationDeg
  } : arch.camSpec;

  rig.camSpec = {
    target: [specCam.target[0], specCam.target[1] * p.height * uniformScale, specCam.target[2]],
    halfHeight: specCam.halfHeight * Math.max(0.88, p.height * uniformScale),
    elevationDeg: specCam.elevationDeg
  };

  captureRestPose(rig);
  initUniversalMaterialBreathingCache(rig);
  assertRigFinite(rig, `build_${recipe.id}`);
  return rig;
}

function applyJointOverridesToRig(rig) {
  if (!rig?.recipe?.jointOverrides || !rig?.bones) return;
  for (const [bName, ov] of Object.entries(rig.recipe.jointOverrides)) {
    const bone = rig.bones[bName];
    if (!bone || !ov) continue;
    if (Number.isFinite(ov.rx)) bone.rotation.x += ov.rx;
    if (Number.isFinite(ov.ry)) bone.rotation.y += ov.ry;
    if (Number.isFinite(ov.rz)) bone.rotation.z += ov.rz;
  }
}

export function applyForgePose(rig, poseId = 'idle', phase = 0, poseOpts = null) {
  if (rig?.isOrbEntity) {
    const a = phase * Math.PI * 2;
    const s = Math.sin(a);
    const c = Math.cos(a);
    if (poseId === 'windup') {
      applyOrbPose(rig, {
        liftY: 0.08 + s * 0.04, lungeZ: -0.16, corePulse: 0.10 * Math.abs(s),
        innerSpinX: a * 1.4, innerSpinY: a * 0.9, outerSpinZ: -a * 1.2,
        satOrbitYaw: a * 1.8, satSpread: -0.18, chainPitch: 0.35
      });
    } else if (poseId === 'slash' || poseId === 'lunge') {
      applyOrbPose(rig, {
        liftY: -0.04, lungeZ: 0.34, pitch: 0.28, roll: -0.22 * s,
        innerSpinZ: a * 2.4, outerSpinX: -a * 2.0,
        satOrbitYaw: a * 2.5, satSpread: 0.26, chainPitch: -0.65
      });
    } else if (poseId === 'cast') {
      applyOrbPose(rig, {
        liftY: 0.10 + s * 0.05, coreSpinY: a * 0.7, crownLift: 0.06,
        innerSpinY: a * 1.8, outerSpinY: -a * 1.5, equatorSpinZ: a * 1.2,
        satOrbitYaw: a * 1.6, satSpread: 0.30, satBob: 0.08
      });
    } else if (poseId === 'ohk') {
      applyOrbPose(rig, {
        liftY: 0.16 + s * 0.04, corePulse: 0.22 + 0.08 * c, crownLift: 0.10,
        innerSpinX: a * 2.6, innerSpinZ: a * 1.8, outerSpinX: -a * 2.4, outerSpinY: a * 1.8,
        satOrbitYaw: a * 3.0, satSpread: 0.36, satBob: 0.10
      });
    } else {
      applyOrbPose(rig, {
        liftY: s * 0.05, coreSpinY: s * 0.22,
        innerSpinZ: a * 0.85, outerSpinY: -a * 0.65, equatorSpinZ: a * 0.45,
        satOrbitYaw: a * 0.95, satBob: 0.04, chainRoll: s * 0.14
      });
    }
    applyJointOverridesToRig(rig);
    assertRigFinite(rig, `forge_pose_orb_${poseId}`);
    return;
  }
  if (rig?.isQuadruped) {
    applyQuadrupedPose(rig, poseId, phase);
    applyJointOverridesToRig(rig);
    assertRigFinite(rig, `forge_pose_quad_${poseId}`);
    return;
  }
  if (rig?.rigKind === 'flying_insect' || rig?.rigKind === 'arachnid_spider' || rig?.rigKind === 'ground_insect') {
    applyCreaturePose(rig, poseId, phase);
    applyJointOverridesToRig(rig);
    assertRigFinite(rig, `forge_pose_creature_${poseId}`);
    return;
  }
  const s = Math.sin(phase * Math.PI * 2);
  const c = Math.cos(phase * Math.PI * 2);
  const moveBlend = poseOpts && Number.isFinite(poseOpts.moveBlend)
    ? Math.max(0, Math.min(1, Number(poseOpts.moveBlend)))
    : 1.0;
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
  } else if (poseId === 'run' || poseId === 'walk') {
    const stride = s * moveBlend;
    const bounce = Math.abs(c) * moveBlend;
    // Planted stance asymmetry: support leg stays straighter while swing leg lifts knee cleanly
    pose = {
      liftY: (0.015 + bounce * 0.042) * moveBlend,
      lungeZ: 0.055 * moveBlend,
      spinePitch: (0.14 + bounce * 0.04) * moveBlend,
      spineYaw: stride * 0.15,
      armRFwd: -stride * 0.54 + 0.14 * moveBlend,
      armROut: 0.12 + 0.05 * moveBlend,
      elbowRBend: 0.36 + (0.20 + Math.max(0, -stride) * 0.26) * moveBlend,
      armLFwd: stride * 0.54 + 0.14 * moveBlend,
      armLOut: 0.12 + 0.05 * moveBlend,
      elbowLBend: 0.36 + (0.20 + Math.max(0, stride) * 0.26) * moveBlend,
      thighRFwd: stride * 0.54,
      kneeRBend: (0.10 + Math.max(0, -stride) * 0.60) * moveBlend,
      thighLFwd: -stride * 0.54,
      kneeLBend: (0.10 + Math.max(0, stride) * 0.60) * moveBlend,
      skirtFlare: (0.16 + bounce * 0.08) * moveBlend,
      cloakFlow: (0.48 + bounce * 0.16) * moveBlend,
      hairFlow: (0.38 + bounce * 0.14) * moveBlend,
      wingFlap: stride * 0.22,
    };
  } else {
    // Organic living IDLE: ribcage breathing + subtle weight shift between hips (zero foot sliding!)
    const sway = Math.sin(phase * Math.PI);
    pose = {
      liftY: s * 0.014,
      spinePitch: s * 0.024,
      spineYaw: sway * 0.032,
      armRFwd: c * 0.028,
      armROut: 0.08 + s * 0.014,
      armLFwd: -c * 0.028,
      armLOut: 0.08 + s * 0.014,
      kneeRBend: Math.max(0, sway) * 0.04,
      kneeLBend: Math.max(0, -sway) * 0.04,
      cloakFlow: 0.04 + s * 0.03,
      wingFlap: s * 0.14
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

  const hasVertexCloth = Boolean(rig?.dynamicFxRefs?.clothMeshes?.length);
  if (!hasVertexCloth && b.cape_upper && r.cape_upper) {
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

  for (const [wKey, sgn] of [['wheel_R', -1], ['wheel_L', 1]]) {
    if (b[wKey] && r[wKey]) {
      const surge = poseId === 'ohk' ? 1.18 : (poseId === 'lunge' || poseId === 'slash' ? 1.08 : 1.0);
      const speedMul = poseId === 'lunge' || poseId === 'slash' ? 2.4 : (poseId === 'ohk' ? 2.8 : 1.2);
      b[wKey].rotation.x = r[wKey].rot.x + phase * Math.PI * 2 * speedMul;
      b[wKey].scale.set(1.0, surge + s * 0.03 * sgn, surge + s * 0.03 * sgn);
    }
  }

  applyJointOverridesToRig(rig);
  const gaitCfg = rig?.proceduralGaitConfig || rig?.recipe?.proceduralGaitConfig;
  if (gaitCfg?.enabled) {
    const moveSpd = (poseId === 'lunge' || poseId === 'slash') ? 1.35 : (poseId === 'windup' ? 0.5 : 0.85);
    applyProceduralGaitToThreeRig(rig, gaitCfg, phase * 2.0, moveSpd, rig?.partRoleTags || rig?.recipe?.partRoleTags || {});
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
  const fireBounce = (
    recipe.parts.backProp === 'lina_demon_flame_wings' ||
    recipe.parts.hair === 'lina_living_flame' ||
    recipe.parts.backProp === 'canon_lina_backProp' ||
    recipe.parts.hair === 'canon_lina_hair'
  ) ? 0.55 : 0.0;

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

  if (recipe.proceduralGaitConfig?.enabled) {
    rig.proceduralGaitConfig = recipe.proceduralGaitConfig;
    rig.partRoleTags = recipe.partRoleTags || {};
  }

  for (const [bucket, poseId] of poseMap) {
    const gaitPhase = bucket === 'idle' ? 0.15 : (bucket === 'windup' ? 0.45 : 0.78);
    for (const dirSpec of DIRS_8_SPEC) {
      applyForgePose(rig, poseId, recipe.proceduralGaitConfig?.enabled ? gaitPhase : 0);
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

  const prov = recipe.provenanceLog;
  return {
    schema_version: 'kizuna_modular_forge_pack_v4',
    bakePitchDeg: 38,
    id: safeId,
    display_name: recipe.name || safeId,
    entity_class: recipe.entityClass || 'BOSS',
    archetype: recipe.archetype || 'humanoid_regal',
    weapon_label: weaponLabel,
    accent_hex: mats.accentHex,
    glow_hex: mats.glowHex,
    baked_at: new Date().toISOString(),
    provenanceSummary: prov
      ? {
          schema: prov.schema || 'KIZUNA_PROVENANCE_V1',
          editCount: prov.editCount || 0,
          humanEditDurationMs: prov.humanEditDurationMs || 0,
          recipeSha256: prov.recipeSha256 || ''
        }
      : { schema: 'KIZUNA_PROVENANCE_V1', editCount: 0, humanEditDurationMs: 0, recipeSha256: '' },
    recipe,
    fx_profile: {
      companions: recipe.parts.companions || 'none',
      companionTintHex: recipe.partTweaks?.companions?.tintHex || null,
      companionAccentHex: recipe.partTweaks?.companions?.accentHex || null,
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
