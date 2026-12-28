/**
 * KIZUNA Canonical Boss Attack Catalog & Sandbox Authority Mapping
 *
 * Single source of truth for:
 *  - Exact verified .kpack.json projectile family keys across ALL 25 canonical bosses
 *  - Sandbox A01–A07 range, hitbox width, AoE, timing, status, and multi-stage metadata
 *  - Rotation 2 (Levels 16–30) tier2 ability expansions for the 24-boss pool
 *  - Lossless frame resolution for all canonical projectile families
 *  - Strict MISSING_CANONICAL_ATTACK_ASSET reporting (never falls back to generic pink circles)
 */

import { angleToDir8 } from './contracts.mjs';
import { ATTACK_CLASSES } from './attack_spatial_contract.mjs';
import { resolveCanonicalProjectileCellMetrics } from './kpack_streamer.mjs';

export { resolveCanonicalProjectileCellMetrics };

export const PROJECTILE_ASSET_STATE = Object.freeze({
  CANONICAL_ASSET_READY: 'CANONICAL_ASSET_READY',
  CANONICAL_ASSET_LOADING: 'CANONICAL_ASSET_LOADING',
  CANONICAL_ASSET_MISSING: 'CANONICAL_ASSET_MISSING',
  CANONICAL_ASSET_INVALID: 'CANONICAL_ASSET_INVALID',
  CANONICAL_ATTACK_UNMAPPED: 'CANONICAL_ATTACK_UNMAPPED',
  PROCEDURAL_EFFECT_APPROVED: 'PROCEDURAL_EFFECT_APPROVED',
});

export const PROCEDURAL_ASCII_PROJECTILE_PROFILES = Object.freeze({
  forge_crimson_hornet: {
    glyph: '>>===>',
    altGlyph: '==>>*>',
    glyphRows: ['  /\\  ', '>>===>', '  \\/  '],
    primaryHex: '#ef4444',
    accentHex: '#fde047',
    shadowHex: 'rgba(127,29,29,0.45)',
    style: 'stinger',
  },
  forge_broodmother_widow: {
    glyph: '(xXXx)',
    altGlyph: '*~@@~*',
    glyphRows: [' .~~. ', '(xXXx)', ' *~~* '],
    primaryHex: '#a855f7',
    accentHex: '#84cc16',
    shadowHex: 'rgba(59,7,100,0.45)',
    style: 'venom_orb',
  },
  forge_scarab_juggernaut: {
    glyph: '[##=##]',
    altGlyph: '<#===#>',
    glyphRows: [' /###\\ ', '[##=##]', ' \\###/ '],
    primaryHex: '#f59e0b',
    accentHex: '#fef08a',
    shadowHex: 'rgba(120,53,15,0.45)',
    style: 'carapace_shard',
  },
  gatekeeper: {
    glyph: '==<+>=>>',
    altGlyph: '--(*)-->',
    glyphRows: ['   /\\   ', '==<+>=>>', '   \\/   '],
    primaryHex: '#facc15',
    accentHex: '#38bdf8',
    shadowHex: 'rgba(113,63,18,0.45)',
    style: 'key_bolt',
  },
  storm: {
    glyph: '~/\\/\\~>>',
    altGlyph: '==/\\/\\*>',
    glyphRows: ['  //\\\\  ', '~/\\/\\~>>', '  \\\\//  '],
    primaryHex: '#38bdf8',
    accentHex: '#f8fafc',
    shadowHex: 'rgba(12,74,110,0.45)',
    style: 'lightning_spear',
  },
});

export const CANONICAL_BOSS_PROJECTILE_KEYS = Object.freeze({
  frost: ['F1_BOLT', 'F2_ORB'],
  ronin: ['A02_WINDSLASH_CRESCENT', 'A03_STAGGERED_SLASH_BLADE', 'A04_STEEL_SHURIKEN', 'A06_FLOOR_CALTROP_SPIKE', 'A07_YUMI_PIERCING_ARROW'],
  isoka: ['A01_RAZOR_SUIT_CARD', 'A02_FAN_CARD', 'A03_BLESSED_HAMMER_CARD', 'A04_CRIMSON_LUNGE_CARD', 'A05_BUNGEE_TURN_CARD', 'A06_RUBBER_SNARE_CARD', 'A07_BLACKFLAME_RED_ACE'],
  moonhowl: ['A01_LUNAR_SCYTHE', 'A02_LUNAR_FANG_SPEAR', 'A03_POUNCE_CLAW_WAVE', 'A04_PINCER_FANG_CLAW', 'A05_ECLIPSE_CHAKRAM', 'A06_STARFALL_FANG'],
  lina_reverse: ['A01_SOLAR_GREATWAVE', 'A02_SUNBURST_ORB', 'A04_MAGMA_METEOR', 'A05_LIGHT_STRIKE_SEAL', 'A06_RADIANT_SUNLANCE'],
  wobble: ['A01_BARREL_MALLET_SWING', 'A03_MALLET_0', 'A03_MALLET_1', 'A04_BRINE_SPLASH', 'A05_TOMATO', 'A07_TOMATO_OHK'],
  honeybear: [
    'A01_HAMMER_STRIKE',
    'A02_ROLLING_POT_0', 'A02_ROLLING_POT_1', 'A02_ROLLING_POT_2', 'A02_ROLLING_POT_3',
    'A03_HONEY_UPPERCUT',
    'A04_APIARY_BEE', 'A04_SPLAT_POT',
    'A05_SPLASH_RING', 'A05_THROWN_POT_0', 'A05_THROWN_POT_1', 'A05_THROWN_POT_2', 'A05_THROWN_POT_3',
    'A06_DRUM_WAVE', 'A07_CHRISTOPHER_ROBIN_LETTER',
  ],
  vespa: ['A01_HORNET_DRONE', 'A03_BARBED_STINGER_BOLT', 'A05_WORKER_BEE', 'A07_CRIMSON_ROYAL_STINGER'],
  porkking: ['A01_WAR_HAUNCH', 'A02_BOAR_CHARGE', 'A03_BROTH_SPLASH', 'A03_CAULDRON', 'A04_MEAT_HOOK', 'A05_HOGLET', 'A06_BELLY_QUAKE', 'A07_CLEAVER'],
  gargantua: ['A01_BOULDER_0', 'A01_BOULDER_1', 'A02_SHARD', 'A03_BOULDER_FIST', 'A04_FALCON_KICK', 'A05_GRAB_CLAW', 'A06_TITAN_AURA', 'A07_SKIP_SLAB'],
  conductor: ['A01_FULL_NOTE', 'A01_QUARTER_NOTE', 'A02_HALF_NOTE', 'A03_TRILL_CLUSTER', 'A03_CHAINED_DOUBLE_NOTE', 'A05_GUQIN_FULL_NOTE', 'A05_GUQIN_ZITHER_NOTE', 'A05_GUQIN_BLADE_STRING', 'A07_SPINNING_BATON'],
  dreadnot: ['A01_MUZZLE_FLARE', 'A01_PLASMA', 'A02_GIANT', 'A05_ROCKET', 'A07_LANDMINE'],
  indie: ['A01_BULLWHIP_LASH', 'A02_GRAPPLE_WHIP', 'A03_PURPLE_WHIP_FLURRY', 'A04_PITFALL_TRAP', 'A05_SNAKE_JAR', 'A05_TEMPLE_VIPER', 'A06_BOULDER_0', 'A06_BOULDER_1', 'A07_SLUG'],
  librarian: ['A01_PAGE_WHITE', 'A03_PAGE_FROST', 'A04_TOME_0', 'A05_SILENCE_SEAL', 'A06_TOME_SWIPE', 'A07_OVERDUE'],
  brinebeard: ['A02_CHAINED_ANCHOR', 'A03_WHIRLPOOL_GEYSER', 'A05_PIRATE_WAR_GALLEON', 'A06_TIDAL_WAVE', 'A07_ABYSSAL_WATER_ORB'],
  leviathan: ['A01_HYDRO', 'A02_TENTACLE_WHIP', 'A03_ANCHOR', 'A04_ABYSS_CREST', 'A05_SHARK_FIN', 'A06_SHARK_JAWS', 'A07_BREACH_JAWS_OHK'],
  thorndjinn: ['A01_BRIAR_ARM', 'A02_VINE_GRAPPLE', 'A03_THORN', 'A04_BRAMBLE_WALL', 'A05_VINE_WHIP', 'A06_SEED', 'A07_LANCE'],
  bananqueen: ['A01_PEEL', 'A02_BUNCH', 'A03_BANANA_SCEPTRE', 'A07_CROWN_0', 'A07_CROWN_1'],
  sugarplum: ['A01_NUT', 'A02_CANDY', 'A03_GIANT_CANDY_CANE', 'A04_STAR_WAND', 'A05_NUTCRACKER', 'A06_SUGAR_DUST', 'A07_GOBSTOPPER'],
  hollowwarden: ['A00_SPECTRAL_ORB', 'A01_RUST_BROADSWORD', 'A02_WISP_ORB', 'A04_MOURNING_MIST', 'A05_SWARM_WISP', 'A07_HOLLOW_BELL'],
  sora: ['A01_KEYBLADE_SLASH', 'A02_KEYBLADE_0', 'A02_KEYBLADE_1', 'A03_BOLT', 'A05_METEOR', 'A06_THUNDER_BOLT', 'A07_BLACK_HEART'],
  starweaver: ['A00_ORB_STAR', 'A01_STAR', 'A02_FIREWORK', 'A06_GRAVITY_VORTEX', 'A07_SUPERNOVA'],
  timeoracle: ['A01_GEAR', 'A03_CHRONO_SUNDIAL', 'A04_SHIELD_GEAR', 'A05_GEAR_SMASH', 'A06_DRAGON_FLAME', 'A06_MINI_DRAGON', 'A07_CLOCK_HAND'],
  pip: ['A01_SOLAR_ORB', 'A02_CHAIN_LINK', 'A04_MIRROR_PIP', 'A05_POP_PARTNER', 'A07_SOLAR_NOVA'],
  pop: ['A01_ECLIPSE_ORB', 'A02_CHAIN_LINK', 'A04_MIRROR_POP', 'A05_PIP_PARTNER', 'A07_ECLIPSE_NOVA'],
  forge_crimson_hornet: ['HORNET_STINGER_BOLT', 'HORNET_VENOM_DART'],
  forge_broodmother_widow: ['WIDOW_SILK_ORB', 'WIDOW_ACID_GLOB'],
  forge_scarab_juggernaut: ['SCARAB_BOULDER_ROLL', 'SCARAB_SHOCK_RING'],
  gatekeeper: ['GATE_HALBERD_ARC', 'GATE_SEAL_ORB', 'GATE_MIRROR_SHARD', 'GATE_SANCTUM_BOLT'],
  storm: ['STORM_LIGHTNING_BOLT', 'STORM_EYE_NOVA', 'STORM_WISP_SQUALL', 'STORM_SKYFALL_BEAM'],
});

/**
 * Authoritative Sandbox Attack Choreography Specs (A01–A07) across ALL 25 canonical bosses.
 * Protected Benchmarks (Frost, Ronin, Brinebeard, Lina Reverse, Vespa, Moonhowl) retain exact artwork & timing.
 * Rotation 2 (Levels 16-30) engages optional `tier2` attack enhancements.
 */
export const CANONICAL_BOSS_ATTACK_SPECS = Object.freeze({
  frost: {
    A01: { id: 'A01', name: 'Frost Bolt', tier: 'LONG_LANE', attackClass: ATTACK_CLASSES.LINEAR_PROJECTILE, effectKind: 'frost_lance', spriteKey: 'F1_BOLT', rangePx: 560, halfW: 16, aoeR: 0, speed: 9.0, dur: 64, lock: 20, fire: 32, cd: 92, weight: 30, dmgMult: 1.0, status: 'CHILL', ohk: false, cellW: 1.85, cellH: 2.85, tier2: { extraProj: 2, speedMult: 1.15 } },
    A02: { id: 'A02', name: 'Frost Orb Shatter', tier: 'MID_TACTICAL', attackClass: ATTACK_CLASSES.LINEAR_PROJECTILE, effectKind: 'frost_orb_shatter', spriteKey: 'F2_ORB', rangePx: 420, halfW: 22, aoeR: 180, speed: 5.4, dur: 74, lock: 24, fire: 38, cd: 135, weight: 26, dmgMult: 1.2, status: 'CHILL', ohk: false, cellW: 1.95, cellH: 3.0, tier2: { speedMult: 1.15 } },
    A03: { id: 'A03', name: 'Solid Frost Ring', tier: 'RADIAL_AOE', attackClass: ATTACK_CLASSES.RADIAL_AOE, effectKind: 'frost_ring', spriteKey: null, sandboxProcedural: true, rangePx: 480, halfW: 0, aoeR: 260, dur: 66, lock: 24, fire: 40, cd: 165, weight: 20, dmgMult: 1.15, status: 'CHILL', ohk: false },
    A04: { id: 'A04', name: '3-Gap Ice Barrier', tier: 'TARGETED_ZONE', attackClass: ATTACK_CLASSES.TARGETED_ZONE, effectKind: 'frost_barrier_cage', spriteKey: null, sandboxProcedural: true, rangePx: 520, halfW: 0, aoeR: 224, dur: 68, lock: 26, fire: 42, cd: 205, weight: 18, dmgMult: 0.9, status: 'SLOW', ohk: false },
    A05: { id: 'A05', name: 'Blizzard Hail (10s)', tier: 'TARGETED_ZONE', attackClass: ATTACK_CLASSES.TARGETED_ZONE, effectKind: 'frost_blizzard', spriteKey: null, sandboxProcedural: true, rangePx: 620, halfW: 0, aoeR: 186, dur: 72, lock: 28, fire: 44, cd: 240, weight: 16, dmgMult: 1.1, status: 'CHILL', ohk: false },
    A06: { id: 'A06', name: '5-Spike Ice Line (10s)', tier: 'MID_TACTICAL', attackClass: ATTACK_CLASSES.TARGETED_ZONE, effectKind: 'frost_ice_spikes', spriteKey: null, sandboxProcedural: true, rangePx: 460, halfW: 26, aoeR: 32, dur: 70, lock: 26, fire: 42, cd: 220, weight: 16, dmgMult: 1.0, status: 'CHILL', ohk: false },
    A07: { id: 'A07', name: 'Central Crystal Iceberg OHK', tier: 'OHK_CORRIDOR', attackClass: ATTACK_CLASSES.OHK_CORRIDOR, effectKind: 'frost_central_crystal', spriteKey: 'F2_ORB', rangePx: 360, halfW: 24, aoeR: 165, speed: 4.2, dur: 112, lock: 42, fire: 74, cd: 420, weight: 12, dmgMult: 2.4, status: 'CHILL', ohk: true },
  },
  ronin: {
    A01: { id: 'A01', name: 'Iaijutsu Horizon Cut', tier: 'MELEE_RUSH', attackClass: ATTACK_CLASSES.MELEE_LUNGE, effectKind: 'ronin_iaijutsu', spriteKey: 'A02_WINDSLASH_CRESCENT', rangePx: 420, halfW: 36, aoeR: 58, dur: 58, lock: 20, fire: 32, cd: 95, weight: 28, dmgMult: 1.15, status: null, ohk: false, tier2: { extraProj: 2 } },
    A02: { id: 'A02', name: 'Windslash Crescent', tier: 'LONG_LANE', attackClass: ATTACK_CLASSES.LINEAR_PROJECTILE, effectKind: 'ronin_windslash', spriteKey: 'A02_WINDSLASH_CRESCENT', rangePx: 620, halfW: 30, aoeR: 0, speed: 9.2, dur: 58, lock: 18, fire: 32, cd: 115, weight: 26, dmgMult: 1.05, status: null, ohk: false, tier2: { extraProj: 2 } },
    A03: { id: 'A03', name: '3 Staggered Windslashes', tier: 'LONG_LANE', attackClass: ATTACK_CLASSES.LINEAR_PROJECTILE, effectKind: 'ronin_triple_windslash', spriteKey: 'A03_STAGGERED_SLASH_BLADE', rangePx: 620, halfW: 30, aoeR: 0, speed: 8.6, dur: 82, lock: 18, fire: 30, cd: 155, weight: 22, dmgMult: 0.95, status: null, ohk: false },
    A04: { id: 'A04', name: '6-Chakram / Shuriken Cone', tier: 'MID_TACTICAL', attackClass: ATTACK_CLASSES.SPREAD_FAN, effectKind: 'ronin_shuriken_cone', spriteKey: 'A04_STEEL_SHURIKEN', rangePx: 460, halfW: 22, aoeR: 0, speed: 7.4, dur: 56, lock: 18, fire: 30, cd: 135, weight: 20, dmgMult: 0.9, status: null, ohk: false, tier2: { extraProj: 2 } },
    A05: { id: 'A05', name: 'Omnislash 3x Dash', tier: 'MELEE_RUSH', attackClass: ATTACK_CLASSES.MELEE_LUNGE, effectKind: 'ronin_omnislash', spriteKey: 'A03_STAGGERED_SLASH_BLADE', rangePx: 380, halfW: 44, aoeR: 72, dur: 88, lock: 18, fire: 28, cd: 205, weight: 16, dmgMult: 1.1, status: null, ohk: false },
    A06: { id: 'A06', name: 'Caltrop Spike Traps (10s)', tier: 'TARGETED_ZONE', attackClass: ATTACK_CLASSES.TARGETED_ZONE, effectKind: 'ronin_caltrops', spriteKey: 'A06_FLOOR_CALTROP_SPIKE', rangePx: 480, halfW: 0, aoeR: 52, speed: 7.2, dur: 66, lock: 24, fire: 38, cd: 225, weight: 16, dmgMult: 0.75, status: 'SLOW', ohk: false },
    A07: { id: 'A07', name: 'Yumi Longbow OHK', tier: 'OHK_CORRIDOR', attackClass: ATTACK_CLASSES.OHK_CORRIDOR, effectKind: 'ronin_yumi_ohk', spriteKey: 'A07_YUMI_PIERCING_ARROW', rangePx: 680, halfW: 28, aoeR: 0, speed: 14.5, dur: 118, lock: 52, fire: 84, cd: 420, weight: 12, dmgMult: 2.5, status: null, ohk: true },
  },
  isoka: {
    A01: { id: 'A01', name: 'Razor Card Throw & Recall', tier: 'MID_TACTICAL', attackClass: ATTACK_CLASSES.THROW_RETRIEVE, effectKind: 'isoka_razor_card', spriteKey: 'A01_RAZOR_SUIT_CARD', rangePx: 460, halfW: 13, aoeR: 18, speed: 8.6, dur: 52, lock: 16, fire: 26, cd: 85, weight: 30, dmgMult: 0.95, status: null, ohk: false, cellW: 1.10, cellH: 1.65, tier2: { speedMult: 1.18 } },
    A02: { id: 'A02', name: '5-Card Fan Spread', tier: 'LONG_LANE', attackClass: ATTACK_CLASSES.SPREAD_FAN, effectKind: 'isoka_fan_cards', spriteKey: 'A02_FAN_CARD', rangePx: 640, halfW: 13, aoeR: 0, speed: 7.6, dur: 58, lock: 18, fire: 30, cd: 120, weight: 25, dmgMult: 0.9, status: null, ohk: false, cellW: 1.10, cellH: 1.65, tier2: { extraProj: 2 } },
    A03: { id: 'A03', name: 'Blessed Hammer 9-Card Orbit', tier: 'RADIAL_AOE', attackClass: ATTACK_CLASSES.ORBIT_SWARM, effectKind: 'isoka_blessed_hammer', spriteKey: 'A03_BLESSED_HAMMER_CARD', rangePx: 440, halfW: 0, aoeR: 320, speed: 4.8, dur: 64, lock: 20, fire: 34, cd: 175, weight: 20, dmgMult: 0.85, status: null, ohk: false, cellW: 1.10, cellH: 1.65 },
    A04: { id: 'A04', name: 'Crimson Neck-Swipe Dash', tier: 'MELEE_RUSH', attackClass: ATTACK_CLASSES.MELEE_LUNGE, effectKind: 'isoka_crimson_lunge', spriteKey: 'A04_CRIMSON_LUNGE_CARD', rangePx: 320, halfW: 24, aoeR: 0, dur: 58, lock: 20, fire: 32, cd: 145, weight: 18, dmgMult: 1.3, status: null, ohk: false, cellW: 1.10, cellH: 1.65 },
    A05: { id: 'A05', name: 'Bungee 4-Turn Card', tier: 'MID_TACTICAL', attackClass: ATTACK_CLASSES.LINEAR_PROJECTILE, effectKind: 'isoka_bungee_turn', spriteKey: 'A05_BUNGEE_TURN_CARD', rangePx: 420, halfW: 13, aoeR: 0, speed: 8.4, dur: 62, lock: 20, fire: 32, cd: 170, weight: 18, dmgMult: 1.05, status: null, ohk: false, cellW: 1.10, cellH: 1.65 },
    A06: { id: 'A06', name: 'Bungee Gum Snare Wall (15s)', tier: 'TARGETED_ZONE', attackClass: ATTACK_CLASSES.TARGETED_ZONE, effectKind: 'isoka_bungee_wall', spriteKey: 'A06_RUBBER_SNARE_CARD', rangePx: 480, halfW: 0, aoeR: 150, speed: 7.0, dur: 64, lock: 22, fire: 36, cd: 230, weight: 15, dmgMult: 0.7, status: 'ROOT', ohk: false, cellW: 1.10, cellH: 1.65 },
    A07: { id: 'A07', name: 'Black-Flame Red Ace OHK', tier: 'OHK_CORRIDOR', attackClass: ATTACK_CLASSES.OHK_CORRIDOR, effectKind: 'isoka_red_ace_ohk', spriteKey: 'A07_BLACKFLAME_RED_ACE', rangePx: 640, halfW: 18, aoeR: 0, speed: 13.0, dur: 118, lock: 52, fire: 84, cd: 420, weight: 12, dmgMult: 2.5, status: null, ohk: true, cellW: 1.25, cellH: 1.85 },
  },
  moonhowl: {
    A01: { id: 'A01', name: 'Cyclone Wind Chakrams', tier: 'LONG_LANE', attackClass: ATTACK_CLASSES.SPREAD_FAN, effectKind: 'moonhowl_chakram', spriteKey: 'A01_LUNAR_SCYTHE', rangePx: 560, halfW: 28, aoeR: 0, speed: 8.2, dur: 58, lock: 18, fire: 30, cd: 98, weight: 28, dmgMult: 1.0, status: null, ohk: false, tier2: { speedMult: 1.15 } },
    A02: { id: 'A02', name: 'Sonic Howl Sound Beam', tier: 'LONG_LANE', attackClass: ATTACK_CLASSES.BEAM_CORRIDOR, effectKind: 'moonhowl_sonic_beam', spriteKey: 'A02_LUNAR_FANG_SPEAR', rangePx: 584, halfW: 34, aoeR: 0, speed: 9.6, dur: 62, lock: 22, fire: 36, cd: 130, weight: 24, dmgMult: 1.15, status: null, ohk: false },
    A03: { id: 'A03', name: 'Savage Wolf Pounce', tier: 'MELEE_RUSH', attackClass: ATTACK_CLASSES.MELEE_LUNGE, effectKind: 'moonhowl_pounce', spriteKey: 'A03_POUNCE_CLAW_WAVE', rangePx: 380, halfW: 44, aoeR: 92, dur: 64, lock: 22, fire: 34, cd: 155, weight: 20, dmgMult: 1.25, status: null, ohk: false },
    A04: { id: 'A04', name: 'Multi-Stage Double Claw', tier: 'MELEE_RUSH', attackClass: ATTACK_CLASSES.MELEE_SWEEP, effectKind: 'moonhowl_double_claw', spriteKey: 'A04_PINCER_FANG_CLAW', rangePx: 340, halfW: 48, aoeR: 0, speed: 8.4, dur: 68, lock: 20, fire: 34, cd: 165, weight: 18, dmgMult: 1.15, status: null, ohk: false },
    A05: { id: 'A05', name: 'Eclipse Haste Aura (10s)', tier: 'SELF_BUFF', attackClass: ATTACK_CLASSES.SELF_BUFF, effectKind: 'moonhowl_haste_aura', spriteKey: 'A05_ECLIPSE_CHAKRAM', rangePx: 140, halfW: 0, aoeR: 140, dur: 54, lock: 16, fire: 28, cd: 260, weight: 14, dmgMult: 0.75, status: null, ohk: false },
    A06: { id: 'A06', name: 'Astral Starfall', tier: 'TARGETED_ZONE', attackClass: ATTACK_CLASSES.TARGETED_ZONE, effectKind: 'moonhowl_starfall', spriteKey: 'A06_STARFALL_FANG', rangePx: 560, halfW: 0, aoeR: 96, dur: 70, lock: 26, fire: 42, cd: 215, weight: 16, dmgMult: 1.2, status: null, ohk: false },
    A07: { id: 'A07', name: 'Blood-Moon OHK Pounce', tier: 'OHK_CORRIDOR', attackClass: ATTACK_CLASSES.OHK_CORRIDOR, effectKind: 'moonhowl_bloodmoon_ohk', spriteKey: 'A03_POUNCE_CLAW_WAVE', rangePx: 500, halfW: 32, aoeR: 0, speed: 14.0, dur: 112, lock: 48, fire: 76, cd: 420, weight: 12, dmgMult: 2.5, status: null, ohk: true },
  },
  lina_reverse: {
    A01: { id: 'A01', name: 'Solar Greatwave', tier: 'MID_TACTICAL', attackClass: ATTACK_CLASSES.LINEAR_PROJECTILE, effectKind: 'lina_greatwave', spriteKey: 'A01_SOLAR_GREATWAVE', rangePx: 480, halfW: 36, aoeR: 0, speed: 7.8, dur: 58, lock: 18, fire: 30, cd: 96, weight: 28, dmgMult: 1.05, status: 'BURN', ohk: false, tier2: { extraProj: 2 } },
    A02: { id: 'A02', name: 'Sovereign Radial Sunburst', tier: 'RADIAL_AOE', attackClass: ATTACK_CLASSES.RADIAL_AOE, effectKind: 'lina_sunburst_ring', spriteKey: 'A02_SUNBURST_ORB', rangePx: 500, halfW: 0, aoeR: 460, speed: 5.2, dur: 64, lock: 22, fire: 36, cd: 138, weight: 24, dmgMult: 1.1, status: 'BURN', ohk: false },
    A03: { id: 'A03', name: 'Magma Geyser Touching Line', tier: 'MID_TACTICAL', attackClass: ATTACK_CLASSES.TARGETED_ZONE, effectKind: 'lina_magma_line', spriteKey: null, sandboxProcedural: true, rangePx: 520, halfW: 54, aoeR: 54, dur: 68, lock: 24, fire: 38, cd: 170, weight: 20, dmgMult: 1.15, status: 'BURN', ohk: false },
    A04: { id: 'A04', name: 'Sovereign Magma Meteor Shower', tier: 'TARGETED_ZONE', attackClass: ATTACK_CLASSES.TARGETED_ZONE, effectKind: 'lina_meteor_shower', spriteKey: 'A04_MAGMA_METEOR', rangePx: 560, halfW: 0, aoeR: 175, dur: 74, lock: 26, fire: 42, cd: 230, weight: 16, dmgMult: 1.25, status: 'BURN', ohk: false },
    A05: { id: 'A05', name: 'Light Strike Array (火 Seal)', tier: 'TARGETED_ZONE', attackClass: ATTACK_CLASSES.TARGETED_ZONE, effectKind: 'lina_light_strike', spriteKey: 'A05_LIGHT_STRIKE_SEAL', rangePx: 520, halfW: 0, aoeR: 135, dur: 74, lock: 28, fire: 46, cd: 215, weight: 16, dmgMult: 1.35, status: 'BURN', ohk: false },
    A06: { id: 'A06', name: 'Twin Dragon-Breath 5-Way Sunlance', tier: 'LONG_LANE', attackClass: ATTACK_CLASSES.SPREAD_FAN, effectKind: 'lina_sunlance_5way', spriteKey: 'A06_RADIANT_SUNLANCE', rangePx: 880, halfW: 22, aoeR: 0, speed: 10.2, dur: 66, lock: 24, fire: 38, cd: 185, weight: 18, dmgMult: 1.15, status: 'BURN', ohk: false },
    A07: { id: 'A07', name: 'Supernova Phoenix Rebirth OHK', tier: 'RADIAL_AOE', attackClass: ATTACK_CLASSES.RADIAL_AOE, effectKind: 'lina_phoenix_ohk', spriteKey: 'A02_SUNBURST_ORB', rangePx: 440, halfW: 0, aoeR: 320, speed: 5.5, dur: 114, lock: 46, fire: 78, cd: 420, weight: 12, dmgMult: 2.5, status: 'BURN', ohk: true },
  },
  wobble: {
    A01: { id: 'A01', name: 'Royal Mallet Swipe', tier: 'MELEE_RUSH', attackClass: ATTACK_CLASSES.MELEE_SWEEP, effectKind: 'wobble_mallet_swipe', spriteKey: 'A01_BARREL_MALLET_SWING', rangePx: 290, halfW: 54, aoeR: 0, dur: 64, lock: 20, fire: 24, cd: 88, weight: 30, dmgMult: 1.1, status: null, ohk: false, tier2: { speedMult: 1.18 } },
    A02: { id: 'A02', name: 'Whirlwind Barrel Spin', tier: 'RADIAL_AOE', attackClass: ATTACK_CLASSES.RADIAL_AOE, effectKind: 'wobble_barrel_spin', spriteKey: 'A01_BARREL_MALLET_SWING', rangePx: 146, halfW: 0, aoeR: 146, dur: 72, lock: 16, fire: 26, cd: 140, weight: 24, dmgMult: 1.0, status: null, ohk: false },
    A03: { id: 'A03', name: 'Mallet Throw & Retrieval', tier: 'LONG_LANE', attackClass: ATTACK_CLASSES.THROW_RETRIEVE, effectKind: 'wobble_mallet_throw', spriteKey: 'A03_MALLET_0', rangePx: 390, halfW: 36, aoeR: 0, speed: 7.4, dur: 66, lock: 20, fire: 32, cd: 150, weight: 22, dmgMult: 1.15, status: null, ohk: false },
    A04: { id: 'A04', name: 'Seismic Floor Smack', tier: 'RADIAL_AOE', attackClass: ATTACK_CLASSES.LEAP_SLAM, effectKind: 'wobble_seismic_slam', spriteKey: 'A04_BRINE_SPLASH', rangePx: 195, halfW: 0, aoeR: 184, dur: 64, lock: 20, fire: 30, cd: 175, weight: 18, dmgMult: 1.25, status: 'PUSH', ohk: false },
    A05: { id: 'A05', name: 'Cursed Purple Tomato Drop', tier: 'TARGETED_ZONE', attackClass: ATTACK_CLASSES.TARGETED_ZONE, effectKind: 'wobble_tomato_drop', spriteKey: 'A05_TOMATO', rangePx: 280, halfW: 0, aoeR: 94, speed: 6.2, dur: 62, lock: 20, fire: 34, cd: 180, weight: 18, dmgMult: 0.95, status: 'SLOW', ohk: false },
    A06: { id: 'A06', name: 'Triple Slam 6-Circle Slow', tier: 'TARGETED_ZONE', attackClass: ATTACK_CLASSES.TARGETED_ZONE, effectKind: 'wobble_triple_slam', spriteKey: 'A04_BRINE_SPLASH', rangePx: 295, halfW: 0, aoeR: 62, dur: 82, lock: 20, fire: 32, cd: 220, weight: 15, dmgMult: 0.85, status: 'SLOW', ohk: false },
    A07: { id: 'A07', name: 'Tomato Baseball Grand Slam OHK', tier: 'OHK_CORRIDOR', attackClass: ATTACK_CLASSES.OHK_CORRIDOR, effectKind: 'wobble_tomato_ohk', spriteKey: 'A07_TOMATO_OHK', rangePx: 510, halfW: 30, aoeR: 0, speed: 12.2, dur: 110, lock: 46, fire: 74, cd: 420, weight: 12, dmgMult: 2.5, status: null, ohk: true },
  },
  honeybear: {
    A01: { id: 'A01', name: 'Ursa Fury Swipes', tier: 'MELEE_RUSH', attackClass: ATTACK_CLASSES.MELEE_SWEEP, effectKind: 'honeybear_fury_swipes', spriteKey: 'A01_HAMMER_STRIKE', rangePx: 350, halfW: 46, aoeR: 0, dur: 64, lock: 12, fire: 16, cd: 95, weight: 28, dmgMult: 1.05, status: null, ohk: false, tier2: { speedMult: 1.15 } },
    A02: { id: 'A02', name: 'Rolling Honey Jar', tier: 'LONG_LANE', attackClass: ATTACK_CLASSES.LINEAR_PROJECTILE, effectKind: 'honeybear_rolling_jar', spriteKey: 'A02_ROLLING_POT_0', rangePx: 460, halfW: 34, aoeR: 0, speed: 6.8, dur: 58, lock: 18, fire: 30, cd: 125, weight: 24, dmgMult: 1.1, status: 'HONEYED', ohk: false, tier2: { extraProj: 2 } },
    A03: { id: 'A03', name: 'Honeypot Slowswipe', tier: 'MELEE_RUSH', attackClass: ATTACK_CLASSES.MELEE_LUNGE, effectKind: 'honeybear_honeypot_uppercut', spriteKey: 'A03_HONEY_UPPERCUT', rangePx: 220, halfW: 48, aoeR: 0, dur: 58, lock: 18, fire: 30, cd: 145, weight: 20, dmgMult: 1.2, status: 'HONEYED', ohk: false },
    A04: { id: 'A04', name: 'Honey Nova + 3-Bee Swarm', tier: 'RADIAL_AOE', attackClass: ATTACK_CLASSES.RADIAL_AOE, effectKind: 'honeybear_nova_bees', spriteKey: 'A04_SPLAT_POT', minionSpriteKey: 'A04_APIARY_BEE', rangePx: 145, halfW: 0, aoeR: 138, dur: 64, lock: 20, fire: 34, cd: 195, weight: 18, dmgMult: 1.0, status: 'HONEYED', ohk: false },
    A05: { id: 'A05', name: 'Overhead Honey Pot Swarm', tier: 'TARGETED_ZONE', attackClass: ATTACK_CLASSES.TARGETED_ZONE, effectKind: 'honeybear_thrown_pot', spriteKey: 'A05_THROWN_POT_0', minionSpriteKey: 'A04_APIARY_BEE', rangePx: 270, halfW: 0, aoeR: 102, speed: 6.5, dur: 66, lock: 22, fire: 36, cd: 205, weight: 16, dmgMult: 1.05, status: 'HONEYED', ohk: false },
    A06: { id: 'A06', name: 'Tummy Drum Shockwave', tier: 'TARGETED_ZONE', attackClass: ATTACK_CLASSES.TARGETED_ZONE, effectKind: 'honeybear_drum_rings', spriteKey: 'A06_DRUM_WAVE', rangePx: 260, halfW: 0, aoeR: 96, dur: 70, lock: 22, fire: 36, cd: 215, weight: 16, dmgMult: 0.95, status: 'SLOW', ohk: false },
    A07: { id: 'A07', name: 'Christopher Robin Letter OHK', tier: 'OHK_CORRIDOR', attackClass: ATTACK_CLASSES.OHK_CORRIDOR, effectKind: 'honeybear_letter_ohk', spriteKey: 'A07_CHRISTOPHER_ROBIN_LETTER', rangePx: 520, halfW: 26, aoeR: 0, speed: 11.4, dur: 112, lock: 46, fire: 76, cd: 420, weight: 12, dmgMult: 2.5, status: null, ohk: true },
  },
  vespa: {
    A01: { id: 'A01', name: '3-Bee Slinky Loop Formation', tier: 'MID_TACTICAL', attackClass: ATTACK_CLASSES.SPREAD_FAN, effectKind: 'vespa_slinky_bees', spriteKey: 'A01_HORNET_DRONE', rangePx: 460, halfW: 18, aoeR: 118, speed: 5.6, dur: 58, lock: 18, fire: 30, cd: 96, weight: 28, dmgMult: 0.95, status: null, ohk: false, tier2: { extraProj: 2 } },
    A02: { id: 'A02', name: 'Royal Stinger Straight Lunge', tier: 'MELEE_RUSH', attackClass: ATTACK_CLASSES.MELEE_LUNGE, effectKind: 'vespa_stinger_lunge', spriteKey: 'A03_BARBED_STINGER_BOLT', rangePx: 300, halfW: 24, aoeR: 0, dur: 56, lock: 18, fire: 30, cd: 125, weight: 24, dmgMult: 1.25, status: null, ohk: false },
    A03: { id: 'A03', name: 'Detached Barbed Stinger Shot', tier: 'LONG_LANE', attackClass: ATTACK_CLASSES.LINEAR_PROJECTILE, effectKind: 'vespa_stinger_shot', spriteKey: 'A03_BARBED_STINGER_BOLT', rangePx: 640, halfW: 16, aoeR: 0, speed: 10.6, dur: 52, lock: 16, fire: 28, cd: 110, weight: 24, dmgMult: 1.15, status: null, ohk: false, tier2: { extraProj: 2 } },
    A04: { id: 'A04', name: '3 Hovering Side-Turret Bees', tier: 'LONG_LANE', attackClass: ATTACK_CLASSES.SPREAD_FAN, effectKind: 'vespa_turret_bees', spriteKey: 'A01_HORNET_DRONE', rangePx: 620, halfW: 24, aoeR: 0, speed: 8.8, dur: 64, lock: 22, fire: 36, cd: 165, weight: 18, dmgMult: 1.0, status: null, ohk: false },
    A05: { id: 'A05', name: '1-HP Killable Suicide Bee Swarm', tier: 'TARGETED_ZONE', attackClass: ATTACK_CLASSES.ORBIT_SWARM, effectKind: 'vespa_1hp_swarm', spriteKey: 'A05_WORKER_BEE', minionSpriteKey: 'A05_WORKER_BEE', rangePx: 460, halfW: 20, aoeR: 140, dur: 62, lock: 20, fire: 32, cd: 220, weight: 18, dmgMult: 1.1, status: null, ohk: false },
    A06: { id: 'A06', name: 'Triple Stinger Dash Lunge', tier: 'MELEE_RUSH', attackClass: ATTACK_CLASSES.MELEE_LUNGE, effectKind: 'vespa_triple_dash', spriteKey: 'A03_BARBED_STINGER_BOLT', rangePx: 270, halfW: 26, aoeR: 0, dur: 82, lock: 16, fire: 26, cd: 195, weight: 16, dmgMult: 1.0, status: null, ohk: false },
    A07: { id: 'A07', name: 'Red Royal Stinger Charge OHK', tier: 'OHK_CORRIDOR', attackClass: ATTACK_CLASSES.OHK_CORRIDOR, effectKind: 'vespa_royal_stinger_ohk', spriteKey: 'A07_CRIMSON_ROYAL_STINGER', rangePx: 520, halfW: 28, aoeR: 0, speed: 13.5, dur: 116, lock: 48, fire: 78, cd: 420, weight: 12, dmgMult: 2.5, status: null, ohk: true },
  },
  brinebeard: {
    A01: { id: 'A01', name: '1.5x Iron-Fist Power Charge Rush', tier: 'MELEE_RUSH', attackClass: ATTACK_CLASSES.MELEE_LUNGE, effectKind: 'brine_fist_rush', spriteKey: 'A02_CHAINED_ANCHOR', rangePx: 300, halfW: 40, aoeR: 0, dur: 56, lock: 18, fire: 30, cd: 95, weight: 28, dmgMult: 1.2, status: 'PUSH', ohk: false, tier2: { speedMult: 1.18 } },
    A02: { id: 'A02', name: 'Chained Anchor Hook & Reel', tier: 'LONG_LANE', attackClass: ATTACK_CLASSES.THROW_RETRIEVE, effectKind: 'brine_anchor_hook', spriteKey: 'A02_CHAINED_ANCHOR', rangePx: 460, halfW: 26, aoeR: 0, speed: 8.6, dur: 60, lock: 18, fire: 30, cd: 125, weight: 24, dmgMult: 1.15, status: 'PULL', ohk: false },
    A03: { id: 'A03', name: '3 Arena Whirlpools', tier: 'TARGETED_ZONE', attackClass: ATTACK_CLASSES.TARGETED_ZONE, effectKind: 'brine_whirlpools', spriteKey: 'A03_WHIRLPOOL_GEYSER', rangePx: 380, halfW: 0, aoeR: 112, dur: 66, lock: 22, fire: 36, cd: 175, weight: 20, dmgMult: 1.05, status: 'SLOW', ohk: false },
    A04: { id: 'A04', name: '3-Turn Whirlwind Anchor', tier: 'RADIAL_AOE', attackClass: ATTACK_CLASSES.RADIAL_AOE, effectKind: 'brine_whirlwind_anchor', spriteKey: 'A02_CHAINED_ANCHOR', rangePx: 220, halfW: 0, aoeR: 185, speed: 5.5, dur: 72, lock: 20, fire: 34, cd: 165, weight: 18, dmgMult: 1.1, status: null, ohk: false },
    A05: { id: 'A05', name: 'Pirate Ship Crosshair Barrage', tier: 'TARGETED_ZONE', attackClass: ATTACK_CLASSES.TARGETED_ZONE, effectKind: 'brine_galleon_barrage', spriteKey: 'A05_PIRATE_WAR_GALLEON', rangePx: 460, halfW: 0, aoeR: 120, speed: 7.0, dur: 70, lock: 24, fire: 40, cd: 210, weight: 16, dmgMult: 1.2, status: null, ohk: false },
    A06: { id: 'A06', name: 'Crashing Tsunami Tidal Wave', tier: 'LONG_LANE', attackClass: ATTACK_CLASSES.SPREAD_FAN, effectKind: 'brine_tidal_wave', spriteKey: 'A06_TIDAL_WAVE', rangePx: 540, halfW: 44, aoeR: 0, speed: 7.8, dur: 68, lock: 24, fire: 38, cd: 195, weight: 18, dmgMult: 1.15, status: 'PUSH', ohk: false },
    A07: { id: 'A07', name: 'Abyssal Water Orb OHK', tier: 'OHK_CORRIDOR', attackClass: ATTACK_CLASSES.OHK_CORRIDOR, effectKind: 'brine_water_orb_ohk', spriteKey: 'A07_ABYSSAL_WATER_ORB', rangePx: 560, halfW: 32, aoeR: 0, speed: 6.4, dur: 114, lock: 48, fire: 78, cd: 420, weight: 12, dmgMult: 2.5, status: 'CHILL', ohk: true },
  },
  conductor: {
    A01: { id: 'A01', name: '4/4 Chant Sine Score', tier: 'LONG_LANE', attackClass: ATTACK_CLASSES.LINEAR_PROJECTILE, effectKind: 'cond_chant_score', spriteKey: 'A01_FULL_NOTE', rangePx: 660, halfW: 34, aoeR: 0, speed: 7.4, dur: 58, lock: 18, fire: 30, cd: 92, weight: 28, dmgMult: 1.0, status: null, ohk: false, tier2: { extraProj: 2 } },
    A02: { id: 'A02', name: 'Half-Note Sine Score', tier: 'LONG_LANE', attackClass: ATTACK_CLASSES.LINEAR_PROJECTILE, effectKind: 'cond_halfnote_score', spriteKey: 'A02_HALF_NOTE', rangePx: 840, halfW: 34, aoeR: 0, speed: 8.6, dur: 60, lock: 20, fire: 32, cd: 120, weight: 24, dmgMult: 1.1, status: null, ohk: false },
    A03: { id: 'A03', name: 'Concert Flute Echo Score', tier: 'LONG_LANE', attackClass: ATTACK_CLASSES.SPREAD_FAN, effectKind: 'cond_flute_echo', spriteKey: 'A03_CHAINED_DOUBLE_NOTE', rangePx: 660, halfW: 38, aoeR: 0, speed: 8.0, dur: 64, lock: 20, fire: 34, cd: 150, weight: 20, dmgMult: 1.05, status: null, ohk: false },
    A04: { id: 'A04', name: 'Sonic Howl Blast', tier: 'RADIAL_AOE', attackClass: ATTACK_CLASSES.RADIAL_AOE, effectKind: 'cond_sonic_howl', spriteKey: 'A03_TRILL_CLUSTER', rangePx: 345, halfW: 0, aoeR: 345, speed: 6.2, dur: 66, lock: 22, fire: 36, cd: 175, weight: 18, dmgMult: 1.15, status: 'PUSH', ohk: false },
    A05: { id: 'A05', name: 'Floating Guzheng 3-Way', tier: 'LONG_LANE', attackClass: ATTACK_CLASSES.SPREAD_FAN, effectKind: 'cond_guzheng_3way', spriteKey: 'A05_GUQIN_FULL_NOTE', rangePx: 900, halfW: 30, aoeR: 0, speed: 9.2, dur: 68, lock: 22, fire: 36, cd: 190, weight: 18, dmgMult: 1.1, status: null, ohk: false, tier2: { extraProj: 2 } },
    A06: { id: 'A06', name: 'Whole-Map Taiko Drums', tier: 'TARGETED_ZONE', attackClass: ATTACK_CLASSES.TARGETED_ZONE, effectKind: 'cond_taiko_drums', spriteKey: 'A01_QUARTER_NOTE', rangePx: 420, halfW: 0, aoeR: 135, dur: 74, lock: 24, fire: 40, cd: 220, weight: 16, dmgMult: 1.05, status: 'SLOW', ohk: false },
    A07: { id: 'A07', name: 'Spinning Baton Chuck OHK', tier: 'OHK_CORRIDOR', attackClass: ATTACK_CLASSES.OHK_CORRIDOR, effectKind: 'cond_baton_ohk', spriteKey: 'A07_SPINNING_BATON', rangePx: 720, halfW: 28, aoeR: 0, speed: 12.6, dur: 114, lock: 48, fire: 78, cd: 420, weight: 12, dmgMult: 2.5, status: null, ohk: true },
  },
  porkking: {
    A01: { id: 'A01', name: 'War-Haunch Double Cleave', tier: 'MELEE_RUSH', attackClass: ATTACK_CLASSES.MELEE_SWEEP, effectKind: 'pork_cleave', spriteKey: 'A01_WAR_HAUNCH', rangePx: 210, halfW: 58, aoeR: 0, dur: 54, lock: 18, fire: 28, cd: 90, weight: 30, dmgMult: 1.15, status: null, ohk: false },
    A02: { id: 'A02', name: 'Rolling Boar Tusk Charge', tier: 'MELEE_RUSH', attackClass: ATTACK_CLASSES.MELEE_LUNGE, effectKind: 'pork_boar_charge', spriteKey: 'A02_BOAR_CHARGE', rangePx: 360, halfW: 48, aoeR: 0, dur: 62, lock: 20, fire: 32, cd: 130, weight: 24, dmgMult: 1.25, status: 'PUSH', ohk: false },
    A03: { id: 'A03', name: 'Scalding Broth Cauldron', tier: 'TARGETED_ZONE', attackClass: ATTACK_CLASSES.TARGETED_ZONE, effectKind: 'pork_cauldron', spriteKey: 'A03_CAULDRON', zoneSpriteKey: 'A03_BROTH_SPLASH', rangePx: 280, halfW: 0, aoeR: 106, speed: 6.4, dur: 66, lock: 22, fire: 36, cd: 175, weight: 20, dmgMult: 1.1, status: 'BURN', ohk: false },
    A04: { id: 'A04', name: "Butcher's Meat-Hook Pull", tier: 'LONG_LANE', attackClass: ATTACK_CLASSES.THROW_RETRIEVE, effectKind: 'pork_meat_hook', spriteKey: 'A04_MEAT_HOOK', rangePx: 365, halfW: 28, aoeR: 0, speed: 9.4, dur: 58, lock: 18, fire: 30, cd: 160, weight: 18, dmgMult: 1.05, status: 'PULL', ohk: false },
    A05: { id: 'A05', name: 'Royal Hoglet Raiders (1-HP)', tier: 'TARGETED_ZONE', attackClass: ATTACK_CLASSES.ORBIT_SWARM, effectKind: 'pork_hoglets', spriteKey: 'A05_HOGLET', minionSpriteKey: 'A05_HOGLET', rangePx: 275, halfW: 0, aoeR: 96, dur: 64, lock: 20, fire: 34, cd: 215, weight: 16, dmgMult: 0.9, status: null, ohk: false },
    A06: { id: 'A06', name: "Glutton's Belly-Quake Rings", tier: 'RADIAL_AOE', attackClass: ATTACK_CLASSES.LEAP_SLAM, effectKind: 'pork_belly_quake', spriteKey: 'A06_BELLY_QUAKE', rangePx: 235, halfW: 0, aoeR: 196, speed: 5.5, dur: 70, lock: 22, fire: 36, cd: 195, weight: 16, dmgMult: 1.25, status: 'SLOW', ohk: false },
    A07: { id: 'A07', name: 'Crimson Guillotine Feast OHK', tier: 'OHK_CORRIDOR', attackClass: ATTACK_CLASSES.OHK_CORRIDOR, effectKind: 'pork_cleaver_ohk', spriteKey: 'A07_CLEAVER', rangePx: 490, halfW: 44, aoeR: 0, speed: 12.0, dur: 112, lock: 46, fire: 76, cd: 420, weight: 12, dmgMult: 2.5, status: null, ohk: true },
  },
  gargantua: {
    A01: { id: 'A01', name: 'Bouncing Rolling Boulder', tier: 'LONG_LANE', attackClass: ATTACK_CLASSES.LINEAR_PROJECTILE, effectKind: 'garg_boulder', spriteKey: 'A01_BOULDER_0', rangePx: 440, halfW: 36, aoeR: 0, speed: 7.4, dur: 58, lock: 18, fire: 30, cd: 96, weight: 28, dmgMult: 1.15, status: 'PUSH', ohk: false, tier2: { extraProj: 2 } },
    A02: { id: 'A02', name: 'Shatter Boulder 4-Shard AoE', tier: 'TARGETED_ZONE', attackClass: ATTACK_CLASSES.TARGETED_ZONE, effectKind: 'garg_shatter', spriteKey: 'A02_SHARD', rangePx: 320, halfW: 0, aoeR: 88, speed: 6.2, dur: 64, lock: 20, fire: 34, cd: 135, weight: 24, dmgMult: 1.1, status: null, ohk: false },
    A03: { id: 'A03', name: 'Falcon Punch Windup', tier: 'MELEE_RUSH', attackClass: ATTACK_CLASSES.MELEE_LUNGE, effectKind: 'garg_falcon_punch', spriteKey: 'A03_BOULDER_FIST', rangePx: 225, halfW: 48, aoeR: 0, dur: 62, lock: 22, fire: 34, cd: 145, weight: 20, dmgMult: 1.4, status: 'PUSH', ohk: false },
    A04: { id: 'A04', name: 'Falcon Kick Strike', tier: 'MELEE_RUSH', attackClass: ATTACK_CLASSES.MELEE_LUNGE, effectKind: 'garg_falcon_kick', spriteKey: 'A04_FALCON_KICK', rangePx: 245, halfW: 44, aoeR: 0, dur: 58, lock: 18, fire: 30, cd: 150, weight: 18, dmgMult: 1.25, status: null, ohk: false },
    A05: { id: 'A05', name: 'Diving 360 Grab & Throw', tier: 'RADIAL_AOE', attackClass: ATTACK_CLASSES.RADIAL_AOE, effectKind: 'garg_grab_throw', spriteKey: 'A05_GRAB_CLAW', rangePx: 170, halfW: 0, aoeR: 154, dur: 66, lock: 20, fire: 34, cd: 185, weight: 16, dmgMult: 1.2, status: null, ohk: false },
    A06: { id: 'A06', name: 'Colossal Titan Growth', tier: 'SELF_BUFF', attackClass: ATTACK_CLASSES.SELF_BUFF, effectKind: 'garg_titan_aura', spriteKey: 'A06_TITAN_AURA', rangePx: 160, halfW: 0, aoeR: 146, dur: 60, lock: 18, fire: 30, cd: 250, weight: 14, dmgMult: 0.9, status: null, ohk: false },
    A07: { id: 'A07', name: 'Skipping Stone Pitch OHK', tier: 'OHK_CORRIDOR', attackClass: ATTACK_CLASSES.OHK_CORRIDOR, effectKind: 'garg_skip_slab_ohk', spriteKey: 'A07_SKIP_SLAB', rangePx: 520, halfW: 32, aoeR: 0, speed: 12.8, dur: 114, lock: 46, fire: 76, cd: 420, weight: 12, dmgMult: 2.5, status: null, ohk: true },
  },
  dreadnot: {
    A01: { id: 'A01', name: 'Plasma Orb Volley', tier: 'LONG_LANE', attackClass: ATTACK_CLASSES.LINEAR_PROJECTILE, effectKind: 'dread_plasma', spriteKey: 'A01_PLASMA', rangePx: 430, halfW: 28, aoeR: 0, speed: 8.4, dur: 56, lock: 18, fire: 28, cd: 92, weight: 28, dmgMult: 1.05, status: 'BURN', ohk: false, tier2: { extraProj: 2 } },
    A02: { id: 'A02', name: '4s Charged Giant Plasma', tier: 'LONG_LANE', attackClass: ATTACK_CLASSES.LINEAR_PROJECTILE, effectKind: 'dread_giant_plasma', spriteKey: 'A02_GIANT', rangePx: 460, halfW: 46, aoeR: 0, speed: 6.4, dur: 74, lock: 28, fire: 44, cd: 145, weight: 22, dmgMult: 1.35, status: 'BURN', ohk: false },
    A03: { id: 'A03', name: 'Thin Red Laser Beam', tier: 'LONG_LANE', attackClass: ATTACK_CLASSES.BEAM_CORRIDOR, effectKind: 'dread_thin_beam', spriteKey: 'A01_MUZZLE_FLARE', rangePx: 520, halfW: 16, aoeR: 0, speed: 12.0, dur: 56, lock: 18, fire: 30, cd: 130, weight: 22, dmgMult: 1.1, status: null, ohk: false },
    A04: { id: 'A04', name: '5s Heavy Red Charge Beam', tier: 'LONG_LANE', attackClass: ATTACK_CLASSES.BEAM_CORRIDOR, effectKind: 'dread_heavy_beam', spriteKey: 'A01_MUZZLE_FLARE', rangePx: 520, halfW: 42, aoeR: 0, speed: 11.0, dur: 78, lock: 30, fire: 48, cd: 195, weight: 16, dmgMult: 1.45, status: 'BURN', ohk: false },
    A05: { id: 'A05', name: '3-Zone Rocket Barrage', tier: 'TARGETED_ZONE', attackClass: ATTACK_CLASSES.TARGETED_ZONE, effectKind: 'dread_rocket_zones', spriteKey: 'A05_ROCKET', rangePx: 320, halfW: 0, aoeR: 72, speed: 7.4, dur: 64, lock: 20, fire: 34, cd: 175, weight: 18, dmgMult: 1.1, status: 'BURN', ohk: false },
    A06: { id: 'A06', name: 'Cluster Homing 4-Missiles', tier: 'LONG_LANE', attackClass: ATTACK_CLASSES.SPREAD_FAN, effectKind: 'dread_cluster_missiles', spriteKey: 'A05_ROCKET', rangePx: 410, halfW: 36, aoeR: 0, speed: 7.2, dur: 66, lock: 22, fire: 36, cd: 185, weight: 16, dmgMult: 1.0, status: null, ohk: false },
    A07: { id: 'A07', name: 'Proximity Landmine Trap OHK', tier: 'OHK_CORRIDOR', attackClass: ATTACK_CLASSES.TARGETED_ZONE, effectKind: 'dread_landmine_ohk', spriteKey: 'A07_LANDMINE', rangePx: 240, halfW: 0, aoeR: 136, dur: 106, lock: 42, fire: 70, cd: 420, weight: 12, dmgMult: 2.5, status: 'BURN', ohk: true },
  },
  indie: {
    A01: { id: 'A01', name: 'Saturn-Ring Bullwhip Crack', tier: 'RADIAL_AOE', attackClass: ATTACK_CLASSES.RADIAL_AOE, effectKind: 'indie_whip_ring', spriteKey: 'A01_BULLWHIP_LASH', rangePx: 215, halfW: 0, aoeR: 186, dur: 54, lock: 16, fire: 28, cd: 95, weight: 28, dmgMult: 1.05, status: null, ohk: false },
    A02: { id: 'A02', name: 'Red Grapple Pull Whip', tier: 'LONG_LANE', attackClass: ATTACK_CLASSES.THROW_RETRIEVE, effectKind: 'indie_grapple_whip', spriteKey: 'A02_GRAPPLE_WHIP', rangePx: 370, halfW: 26, aoeR: 0, speed: 9.8, dur: 58, lock: 18, fire: 30, cd: 135, weight: 22, dmgMult: 1.0, status: 'PULL', ohk: false },
    A03: { id: 'A03', name: 'Purple Whip Flurry Zone', tier: 'TARGETED_ZONE', attackClass: ATTACK_CLASSES.TARGETED_ZONE, effectKind: 'indie_purple_flurry', spriteKey: 'A03_PURPLE_WHIP_FLURRY', rangePx: 240, halfW: 0, aoeR: 112, dur: 66, lock: 20, fire: 34, cd: 165, weight: 20, dmgMult: 1.05, status: 'SLOW', ohk: false },
    A04: { id: 'A04', name: 'Dug Pitfall Trap', tier: 'TARGETED_ZONE', attackClass: ATTACK_CLASSES.TARGETED_ZONE, effectKind: 'indie_pitfall', spriteKey: 'A04_PITFALL_TRAP', rangePx: 255, halfW: 0, aoeR: 76, dur: 64, lock: 20, fire: 34, cd: 205, weight: 16, dmgMult: 0.9, status: 'ROOT', ohk: false },
    A05: { id: 'A05', name: 'Shattering Snake Jar Swarm', tier: 'TARGETED_ZONE', attackClass: ATTACK_CLASSES.ORBIT_SWARM, effectKind: 'indie_snake_jar', spriteKey: 'A05_SNAKE_JAR', minionSpriteKey: 'A05_TEMPLE_VIPER', rangePx: 285, halfW: 0, aoeR: 88, speed: 6.8, dur: 66, lock: 22, fire: 36, cd: 210, weight: 16, dmgMult: 0.95, status: 'POISON', ohk: false },
    A06: { id: 'A06', name: 'Rolling Temple Boulder Trap', tier: 'LONG_LANE', attackClass: ATTACK_CLASSES.LINEAR_PROJECTILE, effectKind: 'indie_temple_boulder', spriteKey: 'A06_BOULDER_0', rangePx: 480, halfW: 50, aoeR: 0, speed: 8.2, dur: 68, lock: 22, fire: 36, cd: 195, weight: 16, dmgMult: 1.25, status: 'PUSH', ohk: false },
    A07: { id: 'A07', name: 'Frontier Revolver Snipe OHK', tier: 'OHK_CORRIDOR', attackClass: ATTACK_CLASSES.OHK_CORRIDOR, effectKind: 'indie_revolver_ohk', spriteKey: 'A07_SLUG', rangePx: 540, halfW: 18, aoeR: 0, speed: 15.0, dur: 112, lock: 46, fire: 76, cd: 420, weight: 12, dmgMult: 2.5, status: null, ohk: true },
  },
  librarian: {
    A01: { id: 'A01', name: 'Open Grimoire Page Volley', tier: 'LONG_LANE', attackClass: ATTACK_CLASSES.SPREAD_FAN, effectKind: 'lib_page_volley', spriteKey: 'A01_PAGE_WHITE', rangePx: 420, halfW: 32, aoeR: 0, speed: 8.2, dur: 56, lock: 18, fire: 30, cd: 92, weight: 28, dmgMult: 1.0, status: null, ohk: false, tier2: { extraProj: 2 } },
    A02: { id: 'A02', name: '360 White Page Burst', tier: 'RADIAL_AOE', attackClass: ATTACK_CLASSES.RADIAL_AOE, effectKind: 'lib_white_burst', spriteKey: 'A01_PAGE_WHITE', rangePx: 255, halfW: 0, aoeR: 235, speed: 5.8, dur: 64, lock: 20, fire: 34, cd: 140, weight: 22, dmgMult: 1.05, status: null, ohk: false },
    A03: { id: 'A03', name: '360 Blue Frost Spiral Pages', tier: 'RADIAL_AOE', attackClass: ATTACK_CLASSES.RADIAL_AOE, effectKind: 'lib_frost_spiral', spriteKey: 'A03_PAGE_FROST', rangePx: 265, halfW: 0, aoeR: 245, speed: 5.4, dur: 68, lock: 22, fire: 36, cd: 165, weight: 20, dmgMult: 1.1, status: 'CHILL', ohk: false },
    A04: { id: 'A04', name: '6-Book AoE Barrage', tier: 'TARGETED_ZONE', attackClass: ATTACK_CLASSES.TARGETED_ZONE, effectKind: 'lib_book_barrage', spriteKey: 'A04_TOME_0', rangePx: 300, halfW: 0, aoeR: 56, speed: 7.0, dur: 68, lock: 22, fire: 36, cd: 185, weight: 18, dmgMult: 1.1, status: null, ohk: false },
    A05: { id: 'A05', name: 'SHHH! Silence Zone', tier: 'TARGETED_ZONE', attackClass: ATTACK_CLASSES.TARGETED_ZONE, effectKind: 'lib_silence_zone', spriteKey: 'A05_SILENCE_SEAL', rangePx: 220, halfW: 0, aoeR: 158, dur: 70, lock: 24, fire: 40, cd: 225, weight: 16, dmgMult: 0.9, status: 'SLOW', ohk: false },
    A06: { id: 'A06', name: 'Giant Tome Lunge Swipe', tier: 'MELEE_RUSH', attackClass: ATTACK_CLASSES.MELEE_LUNGE, effectKind: 'lib_tome_swipe', spriteKey: 'A06_TOME_SWIPE', rangePx: 215, halfW: 52, aoeR: 0, dur: 58, lock: 18, fire: 30, cd: 145, weight: 18, dmgMult: 1.25, status: 'PUSH', ohk: false },
    A07: { id: 'A07', name: 'Overdue Library Card OHK', tier: 'OHK_CORRIDOR', attackClass: ATTACK_CLASSES.OHK_CORRIDOR, effectKind: 'lib_overdue_ohk', spriteKey: 'A07_OVERDUE', rangePx: 500, halfW: 28, aoeR: 0, speed: 12.4, dur: 112, lock: 46, fire: 76, cd: 420, weight: 12, dmgMult: 2.5, status: null, ohk: true },
  },
  leviathan: {
    A01: { id: 'A01', name: 'Hydro Orb Water Stream', tier: 'LONG_LANE', attackClass: ATTACK_CLASSES.LINEAR_PROJECTILE, effectKind: 'lev_hydro_stream', spriteKey: 'A01_HYDRO', rangePx: 450, halfW: 34, aoeR: 0, speed: 8.4, dur: 58, lock: 18, fire: 30, cd: 95, weight: 28, dmgMult: 1.05, status: 'CHILL', ohk: false, tier2: { extraProj: 2 } },
    A02: { id: 'A02', name: '3-Pool Tentacle Whip Flail', tier: 'TARGETED_ZONE', attackClass: ATTACK_CLASSES.TARGETED_ZONE, effectKind: 'lev_tentacle_pools', spriteKey: 'A02_TENTACLE_WHIP', rangePx: 295, halfW: 0, aoeR: 72, dur: 64, lock: 20, fire: 34, cd: 145, weight: 22, dmgMult: 1.15, status: null, ohk: false },
    A03: { id: 'A03', name: 'Abyssal Anchor Wave Ring', tier: 'RADIAL_AOE', attackClass: ATTACK_CLASSES.RADIAL_AOE, effectKind: 'lev_anchor_ring', spriteKey: 'A03_ANCHOR', rangePx: 225, halfW: 0, aoeR: 205, speed: 5.6, dur: 66, lock: 22, fire: 36, cd: 170, weight: 20, dmgMult: 1.15, status: 'PUSH', ohk: false },
    A04: { id: 'A04', name: 'Enraging Abyssal Growth', tier: 'SELF_BUFF', attackClass: ATTACK_CLASSES.SELF_BUFF, effectKind: 'lev_abyss_growth', spriteKey: 'A04_ABYSS_CREST', rangePx: 168, halfW: 0, aoeR: 155, dur: 60, lock: 18, fire: 30, cd: 250, weight: 14, dmgMult: 0.9, status: null, ohk: false },
    A05: { id: 'A05', name: 'Shark Fin Dive Cruises', tier: 'LONG_LANE', attackClass: ATTACK_CLASSES.LINEAR_PROJECTILE, effectKind: 'lev_shark_fins', spriteKey: 'A05_SHARK_FIN', rangePx: 410, halfW: 42, aoeR: 0, speed: 8.8, dur: 68, lock: 20, fire: 34, cd: 180, weight: 18, dmgMult: 1.15, status: null, ohk: false },
    A06: { id: 'A06', name: 'Chasing Shark Bite Pool', tier: 'TARGETED_ZONE', attackClass: ATTACK_CLASSES.TARGETED_ZONE, effectKind: 'lev_shark_jaws', spriteKey: 'A06_SHARK_JAWS', rangePx: 280, halfW: 0, aoeR: 88, dur: 70, lock: 22, fire: 36, cd: 205, weight: 16, dmgMult: 1.2, status: 'SLOW', ohk: false },
    A07: { id: 'A07', name: 'Jaws Breach Pool OHK', tier: 'OHK_CORRIDOR', attackClass: ATTACK_CLASSES.TARGETED_ZONE, effectKind: 'lev_breach_ohk', spriteKey: 'A07_BREACH_JAWS_OHK', rangePx: 260, halfW: 0, aoeR: 154, dur: 112, lock: 46, fire: 76, cd: 420, weight: 12, dmgMult: 2.5, status: null, ohk: true },
  },
  thorndjinn: {
    A01: { id: 'A01', name: 'Extending Oaken Arm Punch', tier: 'MELEE_RUSH', attackClass: ATTACK_CLASSES.MELEE_LUNGE, effectKind: 'thorn_arm_punch', spriteKey: 'A01_BRIAR_ARM', rangePx: 320, halfW: 38, aoeR: 0, speed: 9.0, dur: 56, lock: 18, fire: 30, cd: 95, weight: 28, dmgMult: 1.15, status: 'PUSH', ohk: false },
    A02: { id: 'A02', name: 'Vine Branch Grapple Pull', tier: 'LONG_LANE', attackClass: ATTACK_CLASSES.THROW_RETRIEVE, effectKind: 'thorn_vine_pull', spriteKey: 'A02_VINE_GRAPPLE', rangePx: 370, halfW: 30, aoeR: 0, speed: 9.6, dur: 58, lock: 18, fire: 30, cd: 135, weight: 22, dmgMult: 1.05, status: 'PULL', ohk: false },
    A03: { id: 'A03', name: '6-Circle Ground Root Spikes', tier: 'TARGETED_ZONE', attackClass: ATTACK_CLASSES.TARGETED_ZONE, effectKind: 'thorn_root_spikes', spriteKey: 'A03_THORN', rangePx: 300, halfW: 0, aoeR: 54, dur: 66, lock: 22, fire: 36, cd: 170, weight: 20, dmgMult: 1.1, status: 'ROOT', ohk: false },
    A04: { id: 'A04', name: 'Thorn Bramble Escape Maze', tier: 'TARGETED_ZONE', attackClass: ATTACK_CLASSES.TARGETED_ZONE, effectKind: 'thorn_bramble_maze', spriteKey: 'A04_BRAMBLE_WALL', rangePx: 245, halfW: 0, aoeR: 185, dur: 70, lock: 24, fire: 38, cd: 220, weight: 16, dmgMult: 0.95, status: 'SLOW', ohk: false },
    A05: { id: 'A05', name: '360 Weed-Wacker Vine Spin', tier: 'RADIAL_AOE', attackClass: ATTACK_CLASSES.RADIAL_AOE, effectKind: 'thorn_vine_spin', spriteKey: 'A05_VINE_WHIP', rangePx: 178, halfW: 0, aoeR: 168, speed: 5.8, dur: 64, lock: 18, fire: 30, cd: 160, weight: 18, dmgMult: 1.15, status: null, ohk: false },
    A06: { id: 'A06', name: '4s Giant Seed Slow Roots', tier: 'TARGETED_ZONE', attackClass: ATTACK_CLASSES.TARGETED_ZONE, effectKind: 'thorn_seed_slow', spriteKey: 'A06_SEED', rangePx: 285, halfW: 0, aoeR: 108, speed: 6.8, dur: 66, lock: 22, fire: 36, cd: 205, weight: 16, dmgMult: 1.0, status: 'SLOW', ohk: false },
    A07: { id: 'A07', name: 'Linear Thorn Spike OHK', tier: 'OHK_CORRIDOR', attackClass: ATTACK_CLASSES.OHK_CORRIDOR, effectKind: 'thorn_lance_ohk', spriteKey: 'A07_LANCE', rangePx: 520, halfW: 34, aoeR: 0, speed: 13.0, dur: 114, lock: 48, fire: 78, cd: 420, weight: 12, dmgMult: 2.5, status: null, ohk: true },
  },
  bananqueen: {
    A01: { id: 'A01', name: 'Slippery Banana Peel (30s)', tier: 'TARGETED_ZONE', attackClass: ATTACK_CLASSES.TARGETED_ZONE, effectKind: 'banan_peel', spriteKey: 'A01_PEEL', rangePx: 260, halfW: 0, aoeR: 62, speed: 6.8, dur: 56, lock: 18, fire: 28, cd: 95, weight: 26, dmgMult: 0.9, status: 'SLOW', ohk: false },
    A02: { id: 'A02', name: 'Banana Bunch Cluster Grenade', tier: 'TARGETED_ZONE', attackClass: ATTACK_CLASSES.TARGETED_ZONE, effectKind: 'banan_bunch_grenade', spriteKey: 'A02_BUNCH', rangePx: 330, halfW: 0, aoeR: 86, speed: 7.0, dur: 64, lock: 20, fire: 34, cd: 140, weight: 22, dmgMult: 1.15, status: null, ohk: false },
    A03: { id: 'A03', name: 'Banana Sceptre Lunge Swipe', tier: 'MELEE_RUSH', attackClass: ATTACK_CLASSES.MELEE_LUNGE, effectKind: 'banan_sceptre_swipe', spriteKey: 'A03_BANANA_SCEPTRE', rangePx: 205, halfW: 52, aoeR: 0, dur: 56, lock: 18, fire: 30, cd: 130, weight: 24, dmgMult: 1.2, status: null, ohk: false },
    A04: { id: 'A04', name: 'Banana Feast Haste & Trail', tier: 'SELF_BUFF', attackClass: ATTACK_CLASSES.SELF_BUFF, effectKind: 'banan_haste_trail', spriteKey: 'A03_BANANA_SCEPTRE', rangePx: 210, halfW: 44, aoeR: 96, dur: 58, lock: 16, fire: 28, cd: 235, weight: 14, dmgMult: 0.85, status: null, ohk: false },
    A05: { id: 'A05', name: 'Banana Meteor Shower Jump', tier: 'TARGETED_ZONE', attackClass: ATTACK_CLASSES.LEAP_SLAM, effectKind: 'banan_meteor_jump', spriteKey: 'A02_BUNCH', rangePx: 310, halfW: 0, aoeR: 68, speed: 6.4, dur: 68, lock: 22, fire: 36, cd: 185, weight: 18, dmgMult: 1.2, status: null, ohk: false },
    A06: { id: 'A06', name: '4-5 AoE Rapid Banana Toss', tier: 'TARGETED_ZONE', attackClass: ATTACK_CLASSES.SPREAD_FAN, effectKind: 'banan_rapid_toss', spriteKey: 'A01_PEEL', rangePx: 320, halfW: 0, aoeR: 62, speed: 7.6, dur: 68, lock: 20, fire: 34, cd: 195, weight: 18, dmgMult: 1.0, status: 'SLOW', ohk: false },
    A07: { id: 'A07', name: 'Spinning Royal Crown OHK', tier: 'OHK_CORRIDOR', attackClass: ATTACK_CLASSES.OHK_CORRIDOR, effectKind: 'banan_crown_ohk', spriteKey: 'A07_CROWN_0', rangePx: 480, halfW: 38, aoeR: 0, speed: 12.2, dur: 112, lock: 46, fire: 76, cd: 420, weight: 12, dmgMult: 2.5, status: null, ohk: true },
  },
  sugarplum: {
    A01: { id: 'A01', name: 'Nut Toss Projectile', tier: 'LONG_LANE', attackClass: ATTACK_CLASSES.LINEAR_PROJECTILE, effectKind: 'sugar_nut_toss', spriteKey: 'A01_NUT', rangePx: 420, halfW: 24, aoeR: 0, speed: 8.4, dur: 54, lock: 16, fire: 28, cd: 90, weight: 28, dmgMult: 1.0, status: null, ohk: false, tier2: { extraProj: 2 } },
    A02: { id: 'A02', name: 'Candy Bag 10-Sweet Spiral', tier: 'RADIAL_AOE', attackClass: ATTACK_CLASSES.RADIAL_AOE, effectKind: 'sugar_candy_spiral', spriteKey: 'A02_CANDY', rangePx: 280, halfW: 0, aoeR: 255, speed: 5.4, dur: 66, lock: 20, fire: 34, cd: 145, weight: 22, dmgMult: 1.05, status: null, ohk: false },
    A03: { id: 'A03', name: 'Growing Giant Candy Cane', tier: 'LONG_LANE', attackClass: ATTACK_CLASSES.MELEE_SWEEP, effectKind: 'sugar_candy_cane', spriteKey: 'A03_GIANT_CANDY_CANE', rangePx: 340, halfW: 44, aoeR: 0, speed: 7.4, dur: 62, lock: 20, fire: 32, cd: 150, weight: 20, dmgMult: 1.2, status: 'PUSH', ohk: false },
    A04: { id: 'A04', name: 'Magic Wand Lunge Swipe', tier: 'MELEE_RUSH', attackClass: ATTACK_CLASSES.MELEE_LUNGE, effectKind: 'sugar_wand_lunge', spriteKey: 'A04_STAR_WAND', rangePx: 195, halfW: 48, aoeR: 0, dur: 56, lock: 18, fire: 30, cd: 135, weight: 20, dmgMult: 1.15, status: null, ohk: false },
    A05: { id: 'A05', name: '3 Nutcracker Summon Volley', tier: 'TARGETED_ZONE', attackClass: ATTACK_CLASSES.ORBIT_SWARM, effectKind: 'sugar_nutcrackers', spriteKey: 'A05_NUTCRACKER', minionSpriteKey: 'A05_NUTCRACKER', rangePx: 320, halfW: 32, aoeR: 110, dur: 66, lock: 22, fire: 36, cd: 215, weight: 16, dmgMult: 1.0, status: null, ohk: false },
    A06: { id: 'A06', name: 'Sweet Sugar Dust Slow Ring', tier: 'TARGETED_ZONE', attackClass: ATTACK_CLASSES.TARGETED_ZONE, effectKind: 'sugar_dust_ring', spriteKey: 'A06_SUGAR_DUST', rangePx: 225, halfW: 0, aoeR: 162, dur: 68, lock: 22, fire: 36, cd: 200, weight: 16, dmgMult: 0.95, status: 'SLOW', ohk: false },
    A07: { id: 'A07', name: 'Growing Gobstopper OHK', tier: 'OHK_CORRIDOR', attackClass: ATTACK_CLASSES.OHK_CORRIDOR, effectKind: 'sugar_gobstopper_ohk', spriteKey: 'A07_GOBSTOPPER', rangePx: 490, halfW: 52, aoeR: 0, speed: 9.4, dur: 114, lock: 46, fire: 76, cd: 420, weight: 12, dmgMult: 2.5, status: null, ohk: true },
  },
  hollowwarden: {
    A01: { id: 'A01', name: 'Soul-Censer Cleave', tier: 'MELEE_RUSH', attackClass: ATTACK_CLASSES.MELEE_SWEEP, effectKind: 'hollow_cleave', spriteKey: 'A01_RUST_BROADSWORD', rangePx: 205, halfW: 54, aoeR: 0, dur: 56, lock: 18, fire: 30, cd: 95, weight: 28, dmgMult: 1.2, status: null, ohk: false },
    A02: { id: 'A02', name: "Will-o'-Wisp Tether Volley", tier: 'LONG_LANE', attackClass: ATTACK_CLASSES.SPREAD_FAN, effectKind: 'hollow_wisp_volley', spriteKey: 'A02_WISP_ORB', rangePx: 420, halfW: 32, aoeR: 0, speed: 7.4, dur: 60, lock: 20, fire: 32, cd: 130, weight: 24, dmgMult: 1.05, status: null, ohk: false },
    A03: { id: 'A03', name: 'Grave-Shackle Double Sweep', tier: 'MELEE_RUSH', attackClass: ATTACK_CLASSES.MELEE_SWEEP, effectKind: 'hollow_double_sweep', spriteKey: 'A01_RUST_BROADSWORD', rangePx: 195, halfW: 56, aoeR: 0, dur: 64, lock: 18, fire: 30, cd: 155, weight: 20, dmgMult: 1.2, status: 'SLOW', ohk: false },
    A04: { id: 'A04', name: 'Mourning Mist Zone', tier: 'TARGETED_ZONE', attackClass: ATTACK_CLASSES.TARGETED_ZONE, effectKind: 'hollow_mourning_mist', spriteKey: 'A04_MOURNING_MIST', rangePx: 250, halfW: 0, aoeR: 132, dur: 68, lock: 22, fire: 36, cd: 190, weight: 18, dmgMult: 1.0, status: 'SLOW', ohk: false },
    A05: { id: 'A05', name: 'Lantern Wisp Swarm (1-HP)', tier: 'TARGETED_ZONE', attackClass: ATTACK_CLASSES.ORBIT_SWARM, effectKind: 'hollow_wisp_swarm', spriteKey: 'A05_SWARM_WISP', minionSpriteKey: 'A05_SWARM_WISP', rangePx: 270, halfW: 0, aoeR: 96, dur: 64, lock: 20, fire: 34, cd: 215, weight: 16, dmgMult: 1.0, status: null, ohk: false },
    A06: { id: 'A06', name: 'Spectral Phalanx Dash', tier: 'MELEE_RUSH', attackClass: ATTACK_CLASSES.MELEE_LUNGE, effectKind: 'hollow_phalanx_dash', spriteKey: 'A00_SPECTRAL_ORB', rangePx: 340, halfW: 42, aoeR: 0, speed: 8.6, dur: 62, lock: 18, fire: 30, cd: 170, weight: 18, dmgMult: 1.25, status: null, ohk: false },
    A07: { id: 'A07', name: 'Toll of the Hollow Bell OHK', tier: 'OHK_CORRIDOR', attackClass: ATTACK_CLASSES.OHK_CORRIDOR, effectKind: 'hollow_bell_ohk', spriteKey: 'A07_HOLLOW_BELL', rangePx: 500, halfW: 36, aoeR: 0, speed: 12.2, dur: 114, lock: 48, fire: 78, cd: 420, weight: 12, dmgMult: 2.5, status: null, ohk: true },
  },
  sora: {
    A01: { id: 'A01', name: 'Keyblade Slide Dash', tier: 'MELEE_RUSH', attackClass: ATTACK_CLASSES.MELEE_LUNGE, effectKind: 'sora_slide_dash', spriteKey: 'A01_KEYBLADE_SLASH', rangePx: 280, halfW: 44, aoeR: 0, dur: 54, lock: 16, fire: 28, cd: 92, weight: 28, dmgMult: 1.15, status: null, ohk: false },
    A02: { id: 'A02', name: 'Boomerang Keysword Throw', tier: 'LONG_LANE', attackClass: ATTACK_CLASSES.THROW_RETRIEVE, effectKind: 'sora_boomerang_key', spriteKey: 'A02_KEYBLADE_0', rangePx: 410, halfW: 36, aoeR: 0, speed: 8.8, dur: 62, lock: 18, fire: 30, cd: 130, weight: 24, dmgMult: 1.15, status: null, ohk: false },
    A03: { id: 'A03', name: 'Triple Energy Particle Shot', tier: 'LONG_LANE', attackClass: ATTACK_CLASSES.SPREAD_FAN, effectKind: 'sora_triple_bolt', spriteKey: 'A03_BOLT', rangePx: 420, halfW: 34, aoeR: 0, speed: 9.0, dur: 56, lock: 18, fire: 30, cd: 125, weight: 24, dmgMult: 1.0, status: null, ohk: false },
    A04: { id: 'A04', name: '4-Chain Keyblade Flurry', tier: 'MELEE_RUSH', attackClass: ATTACK_CLASSES.MELEE_SWEEP, effectKind: 'sora_flurry', spriteKey: 'A01_KEYBLADE_SLASH', rangePx: 195, halfW: 54, aoeR: 0, dur: 68, lock: 18, fire: 30, cd: 165, weight: 18, dmgMult: 1.2, status: null, ohk: false },
    A05: { id: 'A05', name: 'Crimson Key Meteor Cast', tier: 'TARGETED_ZONE', attackClass: ATTACK_CLASSES.TARGETED_ZONE, effectKind: 'sora_meteor', spriteKey: 'A05_METEOR', rangePx: 295, halfW: 0, aoeR: 96, speed: 6.4, dur: 68, lock: 22, fire: 36, cd: 195, weight: 18, dmgMult: 1.25, status: 'BURN', ohk: false },
    A06: { id: 'A06', name: 'Lightning Spark Ground Circle', tier: 'TARGETED_ZONE', attackClass: ATTACK_CLASSES.TARGETED_ZONE, effectKind: 'sora_thunder_circle', spriteKey: 'A06_THUNDER_BOLT', rangePx: 255, halfW: 0, aoeR: 108, dur: 66, lock: 22, fire: 36, cd: 195, weight: 16, dmgMult: 1.2, status: 'SLOW', ohk: false },
    A07: { id: 'A07', name: 'Black Heart Chest Pulse OHK', tier: 'OHK_CORRIDOR', attackClass: ATTACK_CLASSES.RADIAL_AOE, effectKind: 'sora_blackheart_ohk', spriteKey: 'A07_BLACK_HEART', rangePx: 260, halfW: 0, aoeR: 198, speed: 5.8, dur: 114, lock: 46, fire: 76, cd: 420, weight: 12, dmgMult: 2.5, status: null, ohk: true },
  },
  starweaver: {
    A01: { id: 'A01', name: 'Shooting Star Trail', tier: 'LONG_LANE', attackClass: ATTACK_CLASSES.LINEAR_PROJECTILE, effectKind: 'star_shooting', spriteKey: 'A01_STAR', rangePx: 440, halfW: 28, aoeR: 0, speed: 9.2, dur: 56, lock: 18, fire: 30, cd: 92, weight: 28, dmgMult: 1.05, status: null, ohk: false, tier2: { extraProj: 2 } },
    A02: { id: 'A02', name: '5-Star Firework Split', tier: 'TARGETED_ZONE', attackClass: ATTACK_CLASSES.TARGETED_ZONE, effectKind: 'star_firework', spriteKey: 'A02_FIREWORK', rangePx: 360, halfW: 0, aoeR: 92, speed: 6.8, dur: 64, lock: 20, fire: 34, cd: 140, weight: 22, dmgMult: 1.15, status: null, ohk: false },
    A03: { id: 'A03', name: 'Tracking Telegraph Sunbeam', tier: 'LONG_LANE', attackClass: ATTACK_CLASSES.BEAM_CORRIDOR, effectKind: 'star_sunbeam', spriteKey: 'A00_ORB_STAR', rangePx: 480, halfW: 30, aoeR: 0, speed: 11.2, dur: 62, lock: 22, fire: 36, cd: 145, weight: 20, dmgMult: 1.15, status: null, ohk: false },
    A04: { id: 'A04', name: 'Constellation Laser Web', tier: 'TARGETED_ZONE', attackClass: ATTACK_CLASSES.TARGETED_ZONE, effectKind: 'star_laser_web', spriteKey: 'A01_STAR', rangePx: 340, halfW: 22, aoeR: 130, dur: 68, lock: 24, fire: 38, cd: 185, weight: 18, dmgMult: 1.1, status: null, ohk: false },
    A05: { id: 'A05', name: '3-Star Rotating Sunbeams', tier: 'RADIAL_AOE', attackClass: ATTACK_CLASSES.RADIAL_AOE, effectKind: 'star_rotating_beams', spriteKey: 'A00_ORB_STAR', rangePx: 320, halfW: 24, aoeR: 220, speed: 5.5, dur: 74, lock: 24, fire: 40, cd: 205, weight: 16, dmgMult: 1.1, status: null, ohk: false },
    A06: { id: 'A06', name: 'Gravity Pull Vortex', tier: 'TARGETED_ZONE', attackClass: ATTACK_CLASSES.TARGETED_ZONE, effectKind: 'star_gravity_vortex', spriteKey: 'A06_GRAVITY_VORTEX', rangePx: 240, halfW: 0, aoeR: 175, dur: 70, lock: 22, fire: 36, cd: 220, weight: 16, dmgMult: 1.0, status: 'PULL', ohk: false },
    A07: { id: 'A07', name: 'Supernova Star Collapse OHK', tier: 'OHK_CORRIDOR', attackClass: ATTACK_CLASSES.RADIAL_AOE, effectKind: 'star_supernova_ohk', spriteKey: 'A07_SUPERNOVA', rangePx: 265, halfW: 0, aoeR: 210, speed: 5.8, dur: 116, lock: 48, fire: 78, cd: 420, weight: 12, dmgMult: 2.5, status: null, ohk: true },
  },
  timeoracle: {
    A01: { id: 'A01', name: 'Pipe-Linked Gear Knockback', tier: 'LONG_LANE', attackClass: ATTACK_CLASSES.LINEAR_PROJECTILE, effectKind: 'time_gear_shot', spriteKey: 'A01_GEAR', rangePx: 420, halfW: 34, aoeR: 0, speed: 8.6, dur: 56, lock: 18, fire: 30, cd: 95, weight: 28, dmgMult: 1.1, status: 'PUSH', ohk: false, tier2: { extraProj: 2 } },
    A02: { id: 'A02', name: 'Giant Barrier Blocking Gears', tier: 'TARGETED_ZONE', attackClass: ATTACK_CLASSES.TARGETED_ZONE, effectKind: 'time_barrier_gears', spriteKey: 'A04_SHIELD_GEAR', rangePx: 235, halfW: 38, aoeR: 120, dur: 64, lock: 20, fire: 34, cd: 160, weight: 20, dmgMult: 1.0, status: null, ohk: false },
    A03: { id: 'A03', name: 'Chrono Slow Field AoE', tier: 'TARGETED_ZONE', attackClass: ATTACK_CLASSES.TARGETED_ZONE, effectKind: 'time_chrono_slow', spriteKey: 'A03_CHRONO_SUNDIAL', rangePx: 260, halfW: 0, aoeR: 126, dur: 68, lock: 22, fire: 36, cd: 195, weight: 18, dmgMult: 0.95, status: 'SLOW', ohk: false },
    A04: { id: 'A04', name: '15s Orbiting Gear Shield', tier: 'SELF_BUFF', attackClass: ATTACK_CLASSES.SELF_BUFF, effectKind: 'time_orbit_shield', spriteKey: 'A04_SHIELD_GEAR', rangePx: 148, halfW: 0, aoeR: 138, dur: 58, lock: 16, fire: 28, cd: 250, weight: 14, dmgMult: 0.9, status: null, ohk: false },
    A05: { id: 'A05', name: 'Gear Rush Melee Smash', tier: 'MELEE_RUSH', attackClass: ATTACK_CLASSES.MELEE_LUNGE, effectKind: 'time_gear_smash', spriteKey: 'A05_GEAR_SMASH', rangePx: 235, halfW: 50, aoeR: 0, dur: 58, lock: 18, fire: 30, cd: 145, weight: 20, dmgMult: 1.25, status: 'PUSH', ohk: false },
    A06: { id: 'A06', name: 'Fire-Breath Mini-Dragon', tier: 'LONG_LANE', attackClass: ATTACK_CLASSES.SPREAD_FAN, effectKind: 'time_mini_dragon', spriteKey: 'A06_MINI_DRAGON', flameSpriteKey: 'A06_DRAGON_FLAME', rangePx: 340, halfW: 36, aoeR: 0, speed: 7.4, dur: 70, lock: 22, fire: 36, cd: 200, weight: 18, dmgMult: 1.15, status: 'BURN', ohk: false },
    A07: { id: 'A07', name: 'Twin Clock Hands Sweep OHK', tier: 'OHK_CORRIDOR', attackClass: ATTACK_CLASSES.RADIAL_AOE, effectKind: 'time_clock_hands_ohk', spriteKey: 'A07_CLOCK_HAND', rangePx: 315, halfW: 0, aoeR: 265, speed: 6.2, dur: 116, lock: 48, fire: 78, cd: 420, weight: 12, dmgMult: 2.5, status: 'SLOW', ohk: true },
  },
  pip: {
    A01: { id: 'A01', name: 'Orbiting Solar Spheres', tier: 'RADIAL_AOE', attackClass: ATTACK_CLASSES.RADIAL_AOE, effectKind: 'pip_solar_spheres', spriteKey: 'A01_SOLAR_ORB', rangePx: 225, halfW: 0, aoeR: 150, speed: 5.8, dur: 58, lock: 18, fire: 30, cd: 95, weight: 28, dmgMult: 1.05, status: 'BURN', ohk: false },
    A02: { id: 'A02', name: 'Duo Charge / Chain Swing', tier: 'MELEE_RUSH', attackClass: ATTACK_CLASSES.MELEE_LUNGE, effectKind: 'pip_chain_swing', spriteKey: 'A02_CHAIN_LINK', rangePx: 330, halfW: 44, aoeR: 0, speed: 8.6, dur: 62, lock: 20, fire: 32, cd: 140, weight: 22, dmgMult: 1.2, status: null, ohk: false },
    A03: { id: 'A03', name: 'Outer Prism Shatter', tier: 'RADIAL_AOE', attackClass: ATTACK_CLASSES.RADIAL_AOE, effectKind: 'pip_prism_shatter', spriteKey: 'A01_SOLAR_ORB', rangePx: 225, halfW: 0, aoeR: 204, speed: 6.2, dur: 66, lock: 22, fire: 36, cd: 165, weight: 20, dmgMult: 1.15, status: null, ohk: false },
    A04: { id: 'A04', name: '2 Static Mirror Decoys (1-HP)', tier: 'TARGETED_ZONE', attackClass: ATTACK_CLASSES.ORBIT_SWARM, effectKind: 'pip_mirror_decoys', spriteKey: 'A04_MIRROR_PIP', minionSpriteKey: 'A04_MIRROR_PIP', rangePx: 250, halfW: 0, aoeR: 72, dur: 64, lock: 20, fire: 34, cd: 205, weight: 16, dmgMult: 0.9, status: null, ohk: false },
    A05: { id: 'A05', name: 'Duo Chain Link w/ Pop', tier: 'LONG_LANE', attackClass: ATTACK_CLASSES.THROW_RETRIEVE, effectKind: 'pip_duo_tether', spriteKey: 'A05_POP_PARTNER', rangePx: 340, halfW: 28, aoeR: 0, speed: 8.0, dur: 66, lock: 22, fire: 36, cd: 195, weight: 16, dmgMult: 1.15, status: null, ohk: false },
    A06: { id: 'A06', name: 'Mirrored Echo Summon', tier: 'TARGETED_ZONE', attackClass: ATTACK_CLASSES.ORBIT_SWARM, effectKind: 'pip_echo_summon', spriteKey: 'A04_MIRROR_PIP', minionSpriteKey: 'A04_MIRROR_PIP', rangePx: 280, halfW: 0, aoeR: 92, dur: 64, lock: 20, fire: 34, cd: 215, weight: 16, dmgMult: 0.95, status: null, ohk: false },
    A07: { id: 'A07', name: 'Bright Solar Pulse Nova OHK', tier: 'OHK_CORRIDOR', attackClass: ATTACK_CLASSES.RADIAL_AOE, effectKind: 'pip_solar_nova_ohk', spriteKey: 'A07_SOLAR_NOVA', rangePx: 265, halfW: 0, aoeR: 222, speed: 6.4, dur: 116, lock: 48, fire: 78, cd: 420, weight: 12, dmgMult: 2.5, status: 'BURN', ohk: true },
  },
  pop: {
    A01: { id: 'A01', name: 'Orbiting Eclipse Shards', tier: 'RADIAL_AOE', attackClass: ATTACK_CLASSES.RADIAL_AOE, effectKind: 'pop_eclipse_shards', spriteKey: 'A01_ECLIPSE_ORB', rangePx: 235, halfW: 0, aoeR: 144, speed: 5.8, dur: 58, lock: 18, fire: 30, cd: 95, weight: 28, dmgMult: 1.05, status: 'SLOW', ohk: false },
    A02: { id: 'A02', name: 'Chain-Swing Pip Flail', tier: 'RADIAL_AOE', attackClass: ATTACK_CLASSES.RADIAL_AOE, effectKind: 'pop_chain_flail', spriteKey: 'A02_CHAIN_LINK', rangePx: 285, halfW: 0, aoeR: 196, speed: 6.4, dur: 64, lock: 20, fire: 34, cd: 145, weight: 22, dmgMult: 1.2, status: null, ohk: false },
    A03: { id: 'A03', name: 'Outer Shard Orbit Burst', tier: 'RADIAL_AOE', attackClass: ATTACK_CLASSES.RADIAL_AOE, effectKind: 'pop_shard_burst', spriteKey: 'A01_ECLIPSE_ORB', rangePx: 215, halfW: 0, aoeR: 146, speed: 6.0, dur: 64, lock: 20, fire: 34, cd: 160, weight: 20, dmgMult: 1.15, status: null, ohk: false },
    A04: { id: 'A04', name: '2 Static Eclipse Decoys (1-HP)', tier: 'TARGETED_ZONE', attackClass: ATTACK_CLASSES.ORBIT_SWARM, effectKind: 'pop_eclipse_decoys', spriteKey: 'A04_MIRROR_POP', minionSpriteKey: 'A04_MIRROR_POP', rangePx: 250, halfW: 0, aoeR: 72, dur: 64, lock: 20, fire: 34, cd: 205, weight: 16, dmgMult: 0.9, status: null, ohk: false },
    A05: { id: 'A05', name: 'Duo Chain Link w/ Pip', tier: 'LONG_LANE', attackClass: ATTACK_CLASSES.THROW_RETRIEVE, effectKind: 'pop_duo_tether', spriteKey: 'A05_PIP_PARTNER', rangePx: 340, halfW: 28, aoeR: 0, speed: 8.0, dur: 66, lock: 22, fire: 36, cd: 195, weight: 16, dmgMult: 1.15, status: null, ohk: false },
    A06: { id: 'A06', name: 'Mirrored Shadow Summon', tier: 'TARGETED_ZONE', attackClass: ATTACK_CLASSES.ORBIT_SWARM, effectKind: 'pop_shadow_summon', spriteKey: 'A04_MIRROR_POP', minionSpriteKey: 'A04_MIRROR_POP', rangePx: 280, halfW: 0, aoeR: 92, dur: 64, lock: 20, fire: 34, cd: 215, weight: 16, dmgMult: 0.95, status: null, ohk: false },
    A07: { id: 'A07', name: 'Dark Eclipse Pulse Nova OHK', tier: 'OHK_CORRIDOR', attackClass: ATTACK_CLASSES.RADIAL_AOE, effectKind: 'pop_eclipse_nova_ohk', spriteKey: 'A07_ECLIPSE_NOVA', rangePx: 265, halfW: 0, aoeR: 222, speed: 6.4, dur: 116, lock: 48, fire: 78, cd: 420, weight: 12, dmgMult: 2.5, status: 'SLOW', ohk: true },
  },
  forge_crimson_hornet: {
    A01: { id: 'A01', name: 'Crimson Needle Fan', tier: 'MID_TACTICAL', attackClass: ATTACK_CLASSES.SPREAD_FAN, effectKind: 'hornet_needle_fan', spriteKey: null, sandboxProcedural: true, rangePx: 420, halfW: 20, aoeR: 0, speed: 8.2, dur: 58, lock: 18, fire: 30, cd: 95, weight: 28, dmgMult: 1.0, status: 'POISON', ohk: false, tier2: { extraProj: 2 } },
    A02: { id: 'A02', name: 'Piercing Hornet Dart', tier: 'LONG_LANE', attackClass: ATTACK_CLASSES.LINEAR_PROJECTILE, effectKind: 'hornet_dart', spriteKey: null, sandboxProcedural: true, rangePx: 480, halfW: 22, aoeR: 0, speed: 9.4, dur: 56, lock: 18, fire: 28, cd: 120, weight: 24, dmgMult: 1.15, status: 'POISON', ohk: false },
    A03: { id: 'A03', name: 'Wing-Blade Cleave', tier: 'MELEE_RUSH', attackClass: ATTACK_CLASSES.MELEE_SWEEP, effectKind: 'hornet_wing_cleave', spriteKey: null, sandboxProcedural: true, rangePx: 215, halfW: 48, aoeR: 0, dur: 56, lock: 18, fire: 28, cd: 130, weight: 22, dmgMult: 1.2, status: null, ohk: false },
    A04: { id: 'A04', name: 'Skewer Dive Lunge', tier: 'MELEE_RUSH', attackClass: ATTACK_CLASSES.MELEE_LUNGE, effectKind: 'hornet_dive_lunge', spriteKey: null, sandboxProcedural: true, rangePx: 290, halfW: 36, aoeR: 0, dur: 60, lock: 20, fire: 32, cd: 150, weight: 20, dmgMult: 1.25, status: null, ohk: false },
    A05: { id: 'A05', name: 'Venom Stinger Nova', tier: 'RADIAL_AOE', attackClass: ATTACK_CLASSES.RADIAL_AOE, effectKind: 'hornet_venom_nova', spriteKey: null, sandboxProcedural: true, rangePx: 225, halfW: 0, aoeR: 215, speed: 5.8, dur: 64, lock: 20, fire: 34, cd: 175, weight: 18, dmgMult: 1.1, status: 'POISON', ohk: false },
    A06: { id: 'A06', name: 'Drone Brood Call', tier: 'TARGETED_ZONE', attackClass: ATTACK_CLASSES.ORBIT_SWARM, effectKind: 'hornet_brood_call', spriteKey: null, sandboxProcedural: true, rangePx: 260, halfW: 0, aoeR: 92, dur: 64, lock: 20, fire: 34, cd: 210, weight: 16, dmgMult: 0.95, status: null, ohk: false },
    A07: { id: 'A07', name: 'Crimson Lance Beam OHK', tier: 'OHK_CORRIDOR', attackClass: ATTACK_CLASSES.OHK_CORRIDOR, effectKind: 'hornet_lance_ohk', spriteKey: null, sandboxProcedural: true, rangePx: 540, halfW: 28, aoeR: 0, speed: 12.6, dur: 112, lock: 46, fire: 76, cd: 420, weight: 12, dmgMult: 2.5, status: 'POISON', ohk: true },
  },
  forge_broodmother_widow: {
    A01: { id: 'A01', name: 'Venom Fang Spray', tier: 'MID_TACTICAL', attackClass: ATTACK_CLASSES.SPREAD_FAN, effectKind: 'widow_venom_spray', spriteKey: null, sandboxProcedural: true, rangePx: 410, halfW: 22, aoeR: 0, speed: 7.8, dur: 58, lock: 18, fire: 30, cd: 95, weight: 28, dmgMult: 1.0, status: 'POISON', ohk: false, tier2: { extraProj: 2 } },
    A02: { id: 'A02', name: 'Silk Snare Bolt', tier: 'LONG_LANE', attackClass: ATTACK_CLASSES.LINEAR_PROJECTILE, effectKind: 'widow_silk_bolt', spriteKey: null, sandboxProcedural: true, rangePx: 470, halfW: 24, aoeR: 0, speed: 8.8, dur: 58, lock: 18, fire: 30, cd: 125, weight: 24, dmgMult: 1.1, status: 'ROOT', ohk: false },
    A03: { id: 'A03', name: 'Fang Scythe Rend', tier: 'MELEE_RUSH', attackClass: ATTACK_CLASSES.MELEE_SWEEP, effectKind: 'widow_fang_rend', spriteKey: null, sandboxProcedural: true, rangePx: 210, halfW: 50, aoeR: 0, dur: 56, lock: 18, fire: 28, cd: 135, weight: 22, dmgMult: 1.2, status: 'POISON', ohk: false },
    A04: { id: 'A04', name: 'Arachnid Pounce Rush', tier: 'MELEE_RUSH', attackClass: ATTACK_CLASSES.MELEE_LUNGE, effectKind: 'widow_pounce', spriteKey: null, sandboxProcedural: true, rangePx: 280, halfW: 38, aoeR: 0, dur: 60, lock: 20, fire: 32, cd: 150, weight: 20, dmgMult: 1.25, status: 'SLOW', ohk: false },
    A05: { id: 'A05', name: 'Acid Silk Ring', tier: 'RADIAL_AOE', attackClass: ATTACK_CLASSES.RADIAL_AOE, effectKind: 'widow_acid_ring', spriteKey: null, sandboxProcedural: true, rangePx: 230, halfW: 0, aoeR: 220, speed: 5.6, dur: 64, lock: 20, fire: 34, cd: 175, weight: 18, dmgMult: 1.1, status: 'POISON', ohk: false },
    A06: { id: 'A06', name: 'Spiderling Hatch', tier: 'TARGETED_ZONE', attackClass: ATTACK_CLASSES.ORBIT_SWARM, effectKind: 'widow_spiderlings', spriteKey: null, sandboxProcedural: true, rangePx: 260, halfW: 0, aoeR: 92, dur: 64, lock: 20, fire: 34, cd: 215, weight: 16, dmgMult: 0.95, status: 'SLOW', ohk: false },
    A07: { id: 'A07', name: 'Widow-Bite Beam OHK', tier: 'OHK_CORRIDOR', attackClass: ATTACK_CLASSES.OHK_CORRIDOR, effectKind: 'widow_bite_ohk', spriteKey: null, sandboxProcedural: true, rangePx: 540, halfW: 30, aoeR: 0, speed: 12.2, dur: 112, lock: 46, fire: 76, cd: 420, weight: 12, dmgMult: 2.5, status: 'POISON', ohk: true },
  },
  forge_scarab_juggernaut: {
    A01: { id: 'A01', name: 'Carapace Shard Fan', tier: 'MID_TACTICAL', attackClass: ATTACK_CLASSES.SPREAD_FAN, effectKind: 'scarab_shard_fan', spriteKey: null, sandboxProcedural: true, rangePx: 400, halfW: 24, aoeR: 0, speed: 7.6, dur: 58, lock: 18, fire: 30, cd: 98, weight: 28, dmgMult: 1.05, status: null, ohk: false, tier2: { extraProj: 2 } },
    A02: { id: 'A02', name: 'Rolling Obsidian Shell', tier: 'LONG_LANE', attackClass: ATTACK_CLASSES.LINEAR_PROJECTILE, effectKind: 'scarab_shell_shot', spriteKey: null, sandboxProcedural: true, rangePx: 460, halfW: 30, aoeR: 0, speed: 8.4, dur: 58, lock: 18, fire: 30, cd: 125, weight: 24, dmgMult: 1.15, status: 'PUSH', ohk: false },
    A03: { id: 'A03', name: 'Horn Gore Cleave', tier: 'MELEE_RUSH', attackClass: ATTACK_CLASSES.MELEE_SWEEP, effectKind: 'scarab_horn_cleave', spriteKey: null, sandboxProcedural: true, rangePx: 220, halfW: 52, aoeR: 0, dur: 58, lock: 18, fire: 30, cd: 135, weight: 22, dmgMult: 1.25, status: 'PUSH', ohk: false },
    A04: { id: 'A04', name: 'Juggernaut Ram Charge', tier: 'MELEE_RUSH', attackClass: ATTACK_CLASSES.MELEE_LUNGE, effectKind: 'scarab_ram_charge', spriteKey: null, sandboxProcedural: true, rangePx: 300, halfW: 44, aoeR: 0, dur: 62, lock: 20, fire: 32, cd: 155, weight: 20, dmgMult: 1.3, status: 'PUSH', ohk: false },
    A05: { id: 'A05', name: 'Tectonic Shell Quake', tier: 'RADIAL_AOE', attackClass: ATTACK_CLASSES.RADIAL_AOE, effectKind: 'scarab_shell_quake', spriteKey: null, sandboxProcedural: true, rangePx: 230, halfW: 0, aoeR: 220, speed: 5.5, dur: 66, lock: 22, fire: 36, cd: 180, weight: 18, dmgMult: 1.15, status: 'SLOW', ohk: false },
    A06: { id: 'A06', name: 'Scarab Swarmling Summon', tier: 'TARGETED_ZONE', attackClass: ATTACK_CLASSES.ORBIT_SWARM, effectKind: 'scarab_swarmlings', spriteKey: null, sandboxProcedural: true, rangePx: 260, halfW: 0, aoeR: 92, dur: 64, lock: 20, fire: 34, cd: 215, weight: 16, dmgMult: 0.95, status: null, ohk: false },
    A07: { id: 'A07', name: 'Solar Scarab Beam OHK', tier: 'OHK_CORRIDOR', attackClass: ATTACK_CLASSES.OHK_CORRIDOR, effectKind: 'scarab_solar_ohk', spriteKey: null, sandboxProcedural: true, rangePx: 540, halfW: 32, aoeR: 0, speed: 12.0, dur: 112, lock: 46, fire: 76, cd: 420, weight: 12, dmgMult: 2.5, status: 'BURN', ohk: true },
  },
  gatekeeper: {
    A01: { id: 'A01', name: 'Astral Gate Spread', tier: 'MID_TACTICAL', attackClass: ATTACK_CLASSES.SPREAD_FAN, effectKind: 'gate_astral_spread', spriteKey: null, sandboxProcedural: true, rangePx: 440, halfW: 22, aoeR: 0, speed: 8.4, dur: 58, lock: 18, fire: 30, cd: 96, weight: 28, dmgMult: 1.05, status: null, ohk: false, tier2: { extraProj: 2 } },
    A02: { id: 'A02', name: 'Sanctum Lance Bolt', tier: 'LONG_LANE', attackClass: ATTACK_CLASSES.LINEAR_PROJECTILE, effectKind: 'gate_lance_bolt', spriteKey: null, sandboxProcedural: true, rangePx: 500, halfW: 24, aoeR: 0, speed: 9.6, dur: 58, lock: 18, fire: 30, cd: 125, weight: 24, dmgMult: 1.15, status: null, ohk: false },
    A03: { id: 'A03', name: 'Threshold Halberd Sweep', tier: 'MELEE_RUSH', attackClass: ATTACK_CLASSES.MELEE_SWEEP, effectKind: 'gate_halberd_sweep', spriteKey: null, sandboxProcedural: true, rangePx: 225, halfW: 50, aoeR: 0, dur: 58, lock: 18, fire: 30, cd: 135, weight: 22, dmgMult: 1.25, status: 'PUSH', ohk: false },
    A04: { id: 'A04', name: 'Portal Step Lunge', tier: 'MELEE_RUSH', attackClass: ATTACK_CLASSES.MELEE_LUNGE, effectKind: 'gate_portal_lunge', spriteKey: null, sandboxProcedural: true, rangePx: 300, halfW: 40, aoeR: 0, dur: 60, lock: 20, fire: 32, cd: 150, weight: 20, dmgMult: 1.25, status: null, ohk: false },
    A05: { id: 'A05', name: 'Sanctum Seal Ring', tier: 'RADIAL_AOE', attackClass: ATTACK_CLASSES.RADIAL_AOE, effectKind: 'gate_seal_ring', spriteKey: null, sandboxProcedural: true, rangePx: 235, halfW: 0, aoeR: 225, speed: 5.8, dur: 66, lock: 22, fire: 36, cd: 180, weight: 18, dmgMult: 1.15, status: 'SLOW', ohk: false },
    A06: { id: 'A06', name: 'Sentinel Rift Call', tier: 'TARGETED_ZONE', attackClass: ATTACK_CLASSES.ORBIT_SWARM, effectKind: 'gate_sentinel_call', spriteKey: null, sandboxProcedural: true, rangePx: 260, halfW: 0, aoeR: 92, dur: 64, lock: 20, fire: 34, cd: 215, weight: 16, dmgMult: 0.95, status: null, ohk: false },
    A07: { id: 'A07', name: 'Astral Judgement Beam OHK', tier: 'OHK_CORRIDOR', attackClass: ATTACK_CLASSES.OHK_CORRIDOR, effectKind: 'gate_judgement_ohk', spriteKey: null, sandboxProcedural: true, rangePx: 560, halfW: 32, aoeR: 0, speed: 12.8, dur: 114, lock: 46, fire: 76, cd: 420, weight: 12, dmgMult: 2.5, status: null, ohk: true },
  },
  storm: {
    A01: { id: 'A01', name: 'Tempest Arc Volley', tier: 'MID_TACTICAL', attackClass: ATTACK_CLASSES.SPREAD_FAN, effectKind: 'storm_arc_volley', spriteKey: null, sandboxProcedural: true, rangePx: 450, halfW: 22, aoeR: 0, speed: 8.8, dur: 58, lock: 18, fire: 30, cd: 94, weight: 28, dmgMult: 1.05, status: 'SLOW', ohk: false, tier2: { extraProj: 2 } },
    A02: { id: 'A02', name: 'Thunderbolt Spear', tier: 'LONG_LANE', attackClass: ATTACK_CLASSES.LINEAR_PROJECTILE, effectKind: 'storm_thunder_spear', spriteKey: null, sandboxProcedural: true, rangePx: 520, halfW: 24, aoeR: 0, speed: 10.2, dur: 58, lock: 18, fire: 30, cd: 120, weight: 24, dmgMult: 1.2, status: null, ohk: false },
    A03: { id: 'A03', name: 'Cyclone Blade Cleave', tier: 'MELEE_RUSH', attackClass: ATTACK_CLASSES.MELEE_SWEEP, effectKind: 'storm_cyclone_cleave', spriteKey: null, sandboxProcedural: true, rangePx: 225, halfW: 50, aoeR: 0, dur: 56, lock: 18, fire: 28, cd: 135, weight: 22, dmgMult: 1.25, status: 'PUSH', ohk: false },
    A04: { id: 'A04', name: 'Lightning Flash Dash', tier: 'MELEE_RUSH', attackClass: ATTACK_CLASSES.MELEE_LUNGE, effectKind: 'storm_flash_dash', spriteKey: null, sandboxProcedural: true, rangePx: 310, halfW: 40, aoeR: 0, dur: 60, lock: 20, fire: 32, cd: 150, weight: 20, dmgMult: 1.25, status: null, ohk: false },
    A05: { id: 'A05', name: 'Eye of the Storm Nova', tier: 'RADIAL_AOE', attackClass: ATTACK_CLASSES.RADIAL_AOE, effectKind: 'storm_eye_nova', spriteKey: null, sandboxProcedural: true, rangePx: 240, halfW: 0, aoeR: 230, speed: 6.0, dur: 66, lock: 22, fire: 36, cd: 180, weight: 18, dmgMult: 1.2, status: 'SLOW', ohk: false },
    A06: { id: 'A06', name: 'Storm Wisp Squall', tier: 'TARGETED_ZONE', attackClass: ATTACK_CLASSES.ORBIT_SWARM, effectKind: 'storm_wisp_squall', spriteKey: null, sandboxProcedural: true, rangePx: 260, halfW: 0, aoeR: 92, dur: 64, lock: 20, fire: 34, cd: 215, weight: 16, dmgMult: 1.0, status: 'SLOW', ohk: false },
    A07: { id: 'A07', name: 'Sovereign Skyfall Beam OHK', tier: 'OHK_CORRIDOR', attackClass: ATTACK_CLASSES.OHK_CORRIDOR, effectKind: 'storm_skyfall_ohk', spriteKey: null, sandboxProcedural: true, rangePx: 560, halfW: 32, aoeR: 0, speed: 13.2, dur: 114, lock: 46, fire: 76, cd: 420, weight: 12, dmgMult: 2.5, status: 'SLOW', ohk: true },
  },
});

const _canonicalAttackOverrides = new Map();

function makeOverrideKey(bossId, attackId) {
  return `${bossId}::${attackId}`;
}

export function setCanonicalBossAttackOverride(bossId, attackId, patch) {
  if (!bossId || !attackId || !patch || typeof patch !== 'object') return null;
  const base = CANONICAL_BOSS_ATTACK_SPECS[bossId]?.[attackId];
  if (!base) return null;
  const key = makeOverrideKey(bossId, attackId);
  const prev = _canonicalAttackOverrides.get(key) || {};
  const next = { ...prev, ...patch };
  _canonicalAttackOverrides.set(key, next);
  return { ...base, ...next };
}

export function clearCanonicalBossAttackOverrides(bossId = null, attackId = null) {
  if (!bossId) {
    _canonicalAttackOverrides.clear();
    return;
  }
  if (attackId) {
    _canonicalAttackOverrides.delete(makeOverrideKey(bossId, attackId));
    return;
  }
  const prefix = `${bossId}::`;
  for (const k of Array.from(_canonicalAttackOverrides.keys())) {
    if (k.startsWith(prefix)) _canonicalAttackOverrides.delete(k);
  }
}

export function getCanonicalBossAttackOverrides() {
  const out = {};
  for (const [k, v] of _canonicalAttackOverrides.entries()) {
    out[k] = { ...v };
  }
  return out;
}

export function getCanonicalBossAttackSpec(bossId, attackId) {
  const base = CANONICAL_BOSS_ATTACK_SPECS[bossId]?.[attackId] || null;
  if (!base) return null;
  if (_canonicalAttackOverrides.size === 0) return base;
  const ov = _canonicalAttackOverrides.get(makeOverrideKey(bossId, attackId));
  return ov ? { ...base, ...ov } : base;
}

export function getCanonicalBossProjKeys(bossId) {
  return CANONICAL_BOSS_PROJECTILE_KEYS[bossId] || [];
}

function isValidRleFrame(rle) {
  return Boolean(rle && Number(rle.c) > 0 && Number(rle.r) > 0 && Array.isArray(rle.rows) && rle.rows.length > 0);
}

function normalizeHdBossId(bossId) {
  if (!bossId) return null;
  if (bossId === 'lina' || bossId === 'infernal_lina') return 'lina_reverse';
  if (bossId === 'moon') return 'moonhowl';
  return String(bossId);
}

/**
 * Resolves a high-density multi-row ASCII projectile frame from the companion
 * boss_projectiles_hd_ascii.kpack.json pack (never mutating SHA-locked boss packs).
 */
export function getHdAsciiProjectileFrame(hdPack, bossId, attackId, spriteKey = null) {
  if (!hdPack || typeof hdPack !== 'object') return null;
  const canonicalBoss = normalizeHdBossId(bossId);
  if (canonicalBoss && attackId && hdPack.byBossAttack?.[canonicalBoss]?.[attackId]) {
    return hdPack.byBossAttack[canonicalBoss][attackId];
  }
  if (spriteKey && hdPack.bySpriteKey?.[spriteKey]) {
    return hdPack.bySpriteKey[spriteKey];
  }
  return null;
}

function buildHdResolvedResult(hdEntry, hdPack, pr, spec = null) {
  const bKey = hdEntry.bossId || normalizeHdBossId(pr.bossId) || 'boss';
  const aKey = hdEntry.attackId || pr.attackId || 'A01';
  const resolvedSpec = spec || getCanonicalBossAttackSpec(bKey, aKey);
  let cellW = Number(hdEntry.cellW) || 1.55;
  let cellH = Number(hdEntry.cellH) || 2.35;
  if (Number(resolvedSpec?.cellW) > 0) cellW = Math.min(cellW, Number(resolvedSpec.cellW));
  if (Number(resolvedSpec?.cellH) > 0) cellH = Math.min(cellH, Number(resolvedSpec.cellH));
  if (bKey === 'isoka') {
    // Keep Isoka's thrown & orbiting playing cards strictly hand-sized (~17.5x24.5px; 21x28px for A07 Red Ace OHK)
    const isOhk = aKey === 'A07' || Boolean(pr?.isOhk);
    const targetW = isOhk ? 21.0 : 17.5;
    const targetH = isOhk ? 28.0 : 24.5;
    cellW = Number(Math.min(cellW, targetW / Math.max(1, Number(hdEntry.c) || 28)).toFixed(3));
    cellH = Number(Math.min(cellH, targetH / Math.max(1, Number(hdEntry.r) || 22)).toFixed(3));
  }
  return {
    ok: true,
    mode: 'hd_ascii',
    assetState: PROJECTILE_ASSET_STATE.CANONICAL_ASSET_READY,
    rle: hdEntry,
    palette: Array.isArray(hdPack?.palette) ? hdPack.palette : null,
    cacheKey: `hd:${bKey}:${aKey}`,
    trailRle: isValidRleFrame(hdEntry.trail) ? hdEntry.trail : null,
    trailCacheKey: `hdtrail:${bKey}:${aKey}`,
    alreadyOriented: false,
    cellW,
    cellH,
    displayLabel: hdEntry.displayLabel || aKey,
    archetype: hdEntry.archetype || null,
  };
}

/**
 * Resolves a boss projectile or lifecycle stage frame directly from the loaded .kpack.json,
 * returning one of the 6 explicit PROJECTILE_ASSET_STATE classifications and Sandbox-parity cell metrics.
 * When opts.hdAsciiPack is provided and opts.visualMode !== 'BEFORE', prefers the high-density
 * multi-row ASCII companion projectile frame while keeping exact BEFORE rollback.
 */
export function resolveCanonicalAttackFrame(pack, pr, stateTick = 0, opts = {}) {
  if (!pr || typeof pr !== 'object') {
    return {
      ok: false,
      mode: 'invalid',
      assetState: PROJECTILE_ASSET_STATE.CANONICAL_ASSET_INVALID,
      rle: null,
      reason: PROJECTILE_ASSET_STATE.CANONICAL_ASSET_INVALID,
    };
  }

  const spec = (pr.bossId && pr.attackId) ? getCanonicalBossAttackSpec(pr.bossId, pr.attackId) : null;
  const spriteKey = pr.spriteKey || spec?.spriteKey || null;

  // Dual-pack CANDIDATE / BEFORE switch: serve HD-ASCII companion art unless creator explicitly selected BEFORE
  if (opts?.hdAsciiPack && opts?.visualMode !== 'BEFORE' && !pr.isFragment) {
    const hdEntry = getHdAsciiProjectileFrame(opts.hdAsciiPack, pr.bossId, pr.attackId, spriteKey);
    if (hdEntry && isValidRleFrame(hdEntry)) {
      return buildHdResolvedResult(hdEntry, opts.hdAsciiPack, pr, spec);
    }
  }

  const isApprovedProcedural = Boolean(
    pr.kind === 'sandbox_effect' ||
    pr.sandboxProcedural ||
    spec?.sandboxProcedural ||
    (pr.bossId && PROCEDURAL_ASCII_PROJECTILE_PROFILES[pr.bossId] && !pr.spriteKey)
  );
  if (isApprovedProcedural && !pr.spriteKey) {
    const proceduralProfile = (pr.bossId && PROCEDURAL_ASCII_PROJECTILE_PROFILES[pr.bossId]) || {
      glyph: '=<*>=',
      altGlyph: '~<+>~',
      glyphRows: [' .*. ', '=<*>=', ' \'.\' '],
      primaryHex: pr.colorHex || '#7dd3fc',
      accentHex: '#f8fafc',
      shadowHex: 'rgba(15,23,42,0.45)',
      style: 'arcane_bolt',
    };
    return {
      ok: true,
      mode: 'procedural_ascii',
      assetState: PROJECTILE_ASSET_STATE.PROCEDURAL_EFFECT_APPROVED,
      rle: null,
      proceduralProfile,
      reason: null,
    };
  }

  if (!spriteKey) {
    return {
      ok: false,
      mode: 'unmapped',
      assetState: PROJECTILE_ASSET_STATE.CANONICAL_ATTACK_UNMAPPED,
      rle: null,
      reason: PROJECTILE_ASSET_STATE.CANONICAL_ATTACK_UNMAPPED,
    };
  }

  if (!pack) {
    if (opts?.packLoading) {
      return {
        ok: false,
        mode: 'loading',
        assetState: PROJECTILE_ASSET_STATE.CANONICAL_ASSET_LOADING,
        rle: null,
        reason: PROJECTILE_ASSET_STATE.CANONICAL_ASSET_LOADING,
      };
    }
    return {
      ok: false,
      mode: 'missing',
      assetState: PROJECTILE_ASSET_STATE.CANONICAL_ASSET_MISSING,
      rle: null,
      reason: 'MISSING_CANONICAL_ATTACK_ASSET',
    };
  }

  const stages = pack.projectileStages?.[spriteKey];
  if (stages) {
    if (pr.isFragment && Array.isArray(stages.eightBlueFragments) && stages.eightBlueFragments.length > 0) {
      const idx = Math.abs(Number(pr.fragmentIndex) || 0) % stages.eightBlueFragments.length;
      const rle = stages.eightBlueFragments[idx];
      if (!isValidRleFrame(rle)) {
        return { ok: false, mode: 'invalid', assetState: PROJECTILE_ASSET_STATE.CANONICAL_ASSET_INVALID, rle: null, reason: PROJECTILE_ASSET_STATE.CANONICAL_ASSET_INVALID };
      }
      return {
        ok: true,
        mode: 'stage',
        assetState: PROJECTILE_ASSET_STATE.CANONICAL_ASSET_READY,
        rle,
        cacheKey: `bproj:${spriteKey}:frag:${idx}`,
        trailRle: null,
        ...resolveCanonicalProjectileCellMetrics(rle, pr),
      };
    }

    if (pr.lifeFrames < 4 && Array.isArray(stages.formation) && stages.formation.length > 0) {
      const fIdx = Math.min(stages.formation.length - 1, Math.max(0, pr.lifeFrames || 0));
      const rle = stages.formation[fIdx];
      if (isValidRleFrame(rle)) {
        return {
          ok: true,
          mode: 'stage',
          assetState: PROJECTILE_ASSET_STATE.CANONICAL_ASSET_READY,
          rle,
          cacheKey: `bproj:${spriteKey}:form:${fIdx}`,
          trailRle: null,
          ...resolveCanonicalProjectileCellMetrics(rle, pr),
        };
      }
    }

    if (stages.travel8dir) {
      const dir8 = angleToDir8(pr.vx || Math.cos(pr.angle || 0), pr.vy || Math.sin(pr.angle || 0));
      const dFrames = stages.travel8dir[dir8];
      if (Array.isArray(dFrames) && dFrames.length > 0) {
        const fIdx = Math.floor((pr.lifeFrames || stateTick) / 4) % dFrames.length;
        const rle = dFrames[fIdx];
        if (!isValidRleFrame(rle)) {
          return { ok: false, mode: 'invalid', assetState: PROJECTILE_ASSET_STATE.CANONICAL_ASSET_INVALID, rle: null, reason: PROJECTILE_ASSET_STATE.CANONICAL_ASSET_INVALID };
        }
        return {
          ok: true,
          mode: 'stage',
          assetState: PROJECTILE_ASSET_STATE.CANONICAL_ASSET_READY,
          rle,
          cacheKey: `bproj:${spriteKey}:8dir:${dir8}:${fIdx}`,
          alreadyOriented: true,
          trailRle: Array.isArray(stages.trailOnly) && stages.trailOnly.length > 0
            ? stages.trailOnly[fIdx % stages.trailOnly.length]
            : null,
          trailCacheKey: `bproj:${spriteKey}:trail:${fIdx % Math.max(1, stages.trailOnly?.length || 1)}`,
          ...resolveCanonicalProjectileCellMetrics(rle, pr),
        };
      }
    }

    if (Array.isArray(stages.travel) && stages.travel.length > 0) {
      const fIdx = Math.floor((pr.lifeFrames || stateTick) / 4) % stages.travel.length;
      const rle = stages.travel[fIdx];
      if (isValidRleFrame(rle)) {
        return {
          ok: true,
          mode: 'stage',
          assetState: PROJECTILE_ASSET_STATE.CANONICAL_ASSET_READY,
          rle,
          cacheKey: `bproj:${spriteKey}:travel:${fIdx}`,
          trailRle: null,
          ...resolveCanonicalProjectileCellMetrics(rle, pr),
        };
      }
    }
  }

  if (pack.projectiles && Object.prototype.hasOwnProperty.call(pack.projectiles, spriteKey)) {
    const baseRle = pack.projectiles[spriteKey];
    if (!isValidRleFrame(baseRle)) {
      return {
        ok: false,
        mode: 'invalid',
        assetState: PROJECTILE_ASSET_STATE.CANONICAL_ASSET_INVALID,
        rle: null,
        reason: PROJECTILE_ASSET_STATE.CANONICAL_ASSET_INVALID,
      };
    }
    return {
      ok: true,
      mode: 'sprite',
      assetState: PROJECTILE_ASSET_STATE.CANONICAL_ASSET_READY,
      rle: baseRle,
      cacheKey: `bproj:${spriteKey}`,
      trailRle: null,
      ...resolveCanonicalProjectileCellMetrics(baseRle, pr),
    };
  }

  return {
    ok: false,
    mode: 'missing',
    assetState: PROJECTILE_ASSET_STATE.CANONICAL_ASSET_MISSING,
    rle: null,
    reason: 'MISSING_CANONICAL_ATTACK_ASSET',
  };
}
