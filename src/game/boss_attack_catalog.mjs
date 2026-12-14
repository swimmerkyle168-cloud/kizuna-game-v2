/**
 * KIZUNA Canonical Boss Attack Catalog & Sandbox Authority Mapping
 *
 * Single source of truth for:
 *  - Exact verified .kpack.json projectile family keys across ALL 25 canonical bosses
 *  - Sandbox A01–A07 range, hitbox width, AoE, timing, status, and multi-stage metadata
 *  - Lossless frame resolution for Frost F1_BOLT & F2_ORB (formation, travel, 8-dir, contact, impact, shards, residue)
 *  - Strict MISSING_CANONICAL_ATTACK_ASSET reporting (never falls back to generic pink circles)
 */

import { angleToDir8 } from './contracts.mjs';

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
  forge_crimson_hornet: [],
  forge_broodmother_widow: [],
  forge_scarab_juggernaut: [],
});

/**
 * Authoritative Sandbox Attack Choreography Specs (A01–A07)
 * Priority full A01–A07 parity up through Queen Vespa:
 * frost, ronin, isoka, moonhowl, lina_reverse, wobble, honeybear, vespa (+ brinebeard, conductor).
 */
export const CANONICAL_BOSS_ATTACK_SPECS = Object.freeze({
  frost: {
    A01: { id: 'A01', name: 'Frost Bolt', tier: 'LONG_LANE', effectKind: 'frost_lance', spriteKey: 'F1_BOLT', rangePx: 560, halfW: 16, aoeR: 0, speed: 9.0, dur: 64, lock: 20, fire: 32, cd: 92, weight: 30, dmgMult: 1.0, status: 'CHILL', ohk: false, cellW: 0.72, cellH: 1.05 },
    A02: { id: 'A02', name: 'Frost Orb Shatter', tier: 'MID_TACTICAL', effectKind: 'frost_orb_shatter', spriteKey: 'F2_ORB', rangePx: 420, halfW: 22, aoeR: 180, speed: 5.4, dur: 74, lock: 24, fire: 38, cd: 135, weight: 26, dmgMult: 1.2, status: 'CHILL', ohk: false, cellW: 0.85, cellH: 1.25 },
    A03: { id: 'A03', name: 'Solid Frost Ring', tier: 'RADIAL_AOE', effectKind: 'frost_ring', spriteKey: null, sandboxProcedural: true, rangePx: 480, halfW: 0, aoeR: 260, dur: 66, lock: 24, fire: 40, cd: 165, weight: 20, dmgMult: 1.15, status: 'CHILL', ohk: false },
    A04: { id: 'A04', name: '3-Gap Ice Barrier', tier: 'TARGETED_ZONE', effectKind: 'frost_barrier_cage', spriteKey: null, sandboxProcedural: true, rangePx: 520, halfW: 0, aoeR: 180, dur: 68, lock: 26, fire: 42, cd: 205, weight: 18, dmgMult: 0.9, status: 'SLOW', ohk: false },
    A05: { id: 'A05', name: 'Blizzard Hail (10s)', tier: 'TARGETED_ZONE', effectKind: 'frost_blizzard', spriteKey: null, sandboxProcedural: true, rangePx: 620, halfW: 0, aoeR: 170, dur: 72, lock: 28, fire: 44, cd: 240, weight: 16, dmgMult: 1.1, status: 'CHILL', ohk: false },
    A06: { id: 'A06', name: '5-Spike Ice Line (10s)', tier: 'MID_TACTICAL', effectKind: 'frost_ice_spikes', spriteKey: null, sandboxProcedural: true, rangePx: 460, halfW: 26, aoeR: 32, dur: 70, lock: 26, fire: 42, cd: 220, weight: 16, dmgMult: 1.0, status: 'CHILL', ohk: false },
    A07: { id: 'A07', name: 'Central Crystal Iceberg OHK', tier: 'OHK_CORRIDOR', effectKind: 'frost_central_crystal', spriteKey: 'F2_ORB', rangePx: 360, halfW: 24, aoeR: 165, speed: 4.2, dur: 112, lock: 42, fire: 74, cd: 420, weight: 12, dmgMult: 2.4, status: 'CHILL', ohk: true },
  },
  ronin: {
    A01: { id: 'A01', name: 'Iaijutsu Horizon Cut', tier: 'MELEE_RUSH', effectKind: 'ronin_iaijutsu', spriteKey: 'A02_WINDSLASH_CRESCENT', rangePx: 420, halfW: 36, aoeR: 58, dur: 58, lock: 20, fire: 32, cd: 95, weight: 28, dmgMult: 1.15, status: null, ohk: false },
    A02: { id: 'A02', name: 'Windslash Crescent', tier: 'LONG_LANE', effectKind: 'ronin_windslash', spriteKey: 'A02_WINDSLASH_CRESCENT', rangePx: 620, halfW: 30, aoeR: 0, speed: 9.2, dur: 58, lock: 18, fire: 32, cd: 115, weight: 26, dmgMult: 1.05, status: null, ohk: false },
    A03: { id: 'A03', name: '3 Staggered Windslashes', tier: 'LONG_LANE', effectKind: 'ronin_triple_windslash', spriteKey: 'A03_STAGGERED_SLASH_BLADE', rangePx: 620, halfW: 30, aoeR: 0, speed: 8.6, dur: 82, lock: 18, fire: 30, cd: 155, weight: 22, dmgMult: 0.95, status: null, ohk: false },
    A04: { id: 'A04', name: '6-Chakram / Shuriken Cone', tier: 'MID_TACTICAL', effectKind: 'ronin_shuriken_cone', spriteKey: 'A04_STEEL_SHURIKEN', rangePx: 460, halfW: 22, aoeR: 0, speed: 7.4, dur: 56, lock: 18, fire: 30, cd: 135, weight: 20, dmgMult: 0.9, status: null, ohk: false },
    A05: { id: 'A05', name: 'Omnislash 3x Dash', tier: 'MELEE_RUSH', effectKind: 'ronin_omnislash', spriteKey: 'A03_STAGGERED_SLASH_BLADE', rangePx: 380, halfW: 44, aoeR: 72, dur: 88, lock: 18, fire: 28, cd: 205, weight: 16, dmgMult: 1.1, status: null, ohk: false },
    A06: { id: 'A06', name: 'Caltrop Spike Traps (10s)', tier: 'TARGETED_ZONE', effectKind: 'ronin_caltrops', spriteKey: 'A06_FLOOR_CALTROP_SPIKE', rangePx: 480, halfW: 0, aoeR: 52, speed: 7.2, dur: 66, lock: 24, fire: 38, cd: 225, weight: 16, dmgMult: 0.75, status: 'SLOW', ohk: false },
    A07: { id: 'A07', name: 'Yumi Longbow OHK', tier: 'OHK_CORRIDOR', effectKind: 'ronin_yumi_ohk', spriteKey: 'A07_YUMI_PIERCING_ARROW', rangePx: 680, halfW: 28, aoeR: 0, speed: 14.5, dur: 118, lock: 52, fire: 84, cd: 420, weight: 12, dmgMult: 2.5, status: null, ohk: true },
  },
  isoka: {
    A01: { id: 'A01', name: 'Razor Card Throw & Recall', tier: 'MID_TACTICAL', effectKind: 'isoka_razor_card', spriteKey: 'A01_RAZOR_SUIT_CARD', rangePx: 460, halfW: 16, aoeR: 24, speed: 8.6, dur: 52, lock: 16, fire: 26, cd: 85, weight: 30, dmgMult: 0.95, status: null, ohk: false },
    A02: { id: 'A02', name: '5-Card Fan Spread', tier: 'LONG_LANE', effectKind: 'isoka_fan_cards', spriteKey: 'A02_FAN_CARD', rangePx: 640, halfW: 18, aoeR: 0, speed: 7.6, dur: 58, lock: 18, fire: 30, cd: 120, weight: 25, dmgMult: 0.9, status: null, ohk: false },
    A03: { id: 'A03', name: 'Blessed Hammer 9-Card Orbit', tier: 'RADIAL_AOE', effectKind: 'isoka_blessed_hammer', spriteKey: 'A03_BLESSED_HAMMER_CARD', rangePx: 440, halfW: 0, aoeR: 320, speed: 4.8, dur: 64, lock: 20, fire: 34, cd: 175, weight: 20, dmgMult: 0.85, status: null, ohk: false },
    A04: { id: 'A04', name: 'Crimson Neck-Swipe Dash', tier: 'MELEE_RUSH', effectKind: 'isoka_crimson_lunge', spriteKey: 'A04_CRIMSON_LUNGE_CARD', rangePx: 320, halfW: 24, aoeR: 0, dur: 58, lock: 20, fire: 32, cd: 145, weight: 18, dmgMult: 1.3, status: null, ohk: false },
    A05: { id: 'A05', name: 'Bungee 4-Turn Card', tier: 'MID_TACTICAL', effectKind: 'isoka_bungee_turn', spriteKey: 'A05_BUNGEE_TURN_CARD', rangePx: 260, halfW: 18, aoeR: 0, speed: 8.4, dur: 62, lock: 20, fire: 32, cd: 170, weight: 18, dmgMult: 1.05, status: null, ohk: false },
    A06: { id: 'A06', name: 'Bungee Gum Snare Wall (15s)', tier: 'TARGETED_ZONE', effectKind: 'isoka_bungee_wall', spriteKey: 'A06_RUBBER_SNARE_CARD', rangePx: 480, halfW: 0, aoeR: 150, speed: 7.0, dur: 64, lock: 22, fire: 36, cd: 230, weight: 15, dmgMult: 0.7, status: 'ROOT', ohk: false },
    A07: { id: 'A07', name: 'Black-Flame Red Ace OHK', tier: 'OHK_CORRIDOR', effectKind: 'isoka_red_ace_ohk', spriteKey: 'A07_BLACKFLAME_RED_ACE', rangePx: 640, halfW: 28, aoeR: 0, speed: 13.0, dur: 118, lock: 52, fire: 84, cd: 420, weight: 12, dmgMult: 2.5, status: null, ohk: true },
  },
  moonhowl: {
    A01: { id: 'A01', name: 'Cyclone Wind Chakrams', tier: 'LONG_LANE', effectKind: 'moonhowl_chakram', spriteKey: 'A01_LUNAR_SCYTHE', rangePx: 560, halfW: 28, aoeR: 0, speed: 8.2, dur: 58, lock: 18, fire: 30, cd: 98, weight: 28, dmgMult: 1.0, status: null, ohk: false },
    A02: { id: 'A02', name: 'Sonic Howl Sound Beam', tier: 'LONG_LANE', effectKind: 'moonhowl_sonic_beam', spriteKey: 'A02_LUNAR_FANG_SPEAR', rangePx: 584, halfW: 34, aoeR: 0, speed: 9.6, dur: 62, lock: 22, fire: 36, cd: 130, weight: 24, dmgMult: 1.15, status: null, ohk: false },
    A03: { id: 'A03', name: 'Savage Wolf Pounce', tier: 'MELEE_RUSH', effectKind: 'moonhowl_pounce', spriteKey: 'A03_POUNCE_CLAW_WAVE', rangePx: 380, halfW: 44, aoeR: 92, dur: 64, lock: 22, fire: 34, cd: 155, weight: 20, dmgMult: 1.25, status: null, ohk: false },
    A04: { id: 'A04', name: 'Multi-Stage Double Claw', tier: 'MELEE_RUSH', effectKind: 'moonhowl_double_claw', spriteKey: 'A04_PINCER_FANG_CLAW', rangePx: 340, halfW: 48, aoeR: 0, speed: 8.4, dur: 68, lock: 20, fire: 34, cd: 165, weight: 18, dmgMult: 1.15, status: null, ohk: false },
    A05: { id: 'A05', name: 'Eclipse Haste Aura (10s)', tier: 'SELF_BUFF', effectKind: 'moonhowl_haste_aura', spriteKey: 'A05_ECLIPSE_CHAKRAM', rangePx: 140, halfW: 0, aoeR: 140, dur: 54, lock: 16, fire: 28, cd: 260, weight: 14, dmgMult: 0.75, status: null, ohk: false },
    A06: { id: 'A06', name: 'Astral Starfall', tier: 'TARGETED_ZONE', effectKind: 'moonhowl_starfall', spriteKey: 'A06_STARFALL_FANG', rangePx: 560, halfW: 0, aoeR: 96, dur: 70, lock: 26, fire: 42, cd: 215, weight: 16, dmgMult: 1.2, status: null, ohk: false },
    A07: { id: 'A07', name: 'Blood-Moon OHK Pounce', tier: 'OHK_CORRIDOR', effectKind: 'moonhowl_bloodmoon_ohk', spriteKey: 'A03_POUNCE_CLAW_WAVE', rangePx: 500, halfW: 32, aoeR: 0, speed: 14.0, dur: 112, lock: 48, fire: 76, cd: 420, weight: 12, dmgMult: 2.5, status: null, ohk: true },
  },
  lina_reverse: {
    A01: { id: 'A01', name: 'Solar Greatwave', tier: 'MID_TACTICAL', effectKind: 'lina_greatwave', spriteKey: 'A01_SOLAR_GREATWAVE', rangePx: 480, halfW: 36, aoeR: 0, speed: 7.8, dur: 58, lock: 18, fire: 30, cd: 96, weight: 28, dmgMult: 1.05, status: 'BURN', ohk: false },
    A02: { id: 'A02', name: 'Sovereign Radial Sunburst', tier: 'RADIAL_AOE', effectKind: 'lina_sunburst_ring', spriteKey: 'A02_SUNBURST_ORB', rangePx: 500, halfW: 0, aoeR: 460, speed: 5.2, dur: 64, lock: 22, fire: 36, cd: 138, weight: 24, dmgMult: 1.1, status: 'BURN', ohk: false },
    A03: { id: 'A03', name: 'Magma Geyser Touching Line', tier: 'MID_TACTICAL', effectKind: 'lina_magma_line', spriteKey: null, sandboxProcedural: true, rangePx: 520, halfW: 54, aoeR: 54, dur: 68, lock: 24, fire: 38, cd: 170, weight: 20, dmgMult: 1.15, status: 'BURN', ohk: false },
    A04: { id: 'A04', name: 'Sovereign Magma Meteor Shower', tier: 'TARGETED_ZONE', effectKind: 'lina_meteor_shower', spriteKey: 'A04_MAGMA_METEOR', rangePx: 560, halfW: 0, aoeR: 175, dur: 74, lock: 26, fire: 42, cd: 230, weight: 16, dmgMult: 1.25, status: 'BURN', ohk: false },
    A05: { id: 'A05', name: 'Light Strike Array (火 Seal)', tier: 'TARGETED_ZONE', effectKind: 'lina_light_strike', spriteKey: 'A05_LIGHT_STRIKE_SEAL', rangePx: 520, halfW: 0, aoeR: 135, dur: 74, lock: 28, fire: 46, cd: 215, weight: 16, dmgMult: 1.35, status: 'BURN', ohk: false },
    A06: { id: 'A06', name: 'Twin Dragon-Breath 5-Way Sunlance', tier: 'LONG_LANE', effectKind: 'lina_sunlance_5way', spriteKey: 'A06_RADIANT_SUNLANCE', rangePx: 880, halfW: 22, aoeR: 0, speed: 10.2, dur: 66, lock: 24, fire: 38, cd: 185, weight: 18, dmgMult: 1.15, status: 'BURN', ohk: false },
    A07: { id: 'A07', name: 'Supernova Phoenix Rebirth OHK', tier: 'RADIAL_AOE', effectKind: 'lina_phoenix_ohk', spriteKey: 'A02_SUNBURST_ORB', rangePx: 440, halfW: 0, aoeR: 320, speed: 5.5, dur: 114, lock: 46, fire: 78, cd: 420, weight: 12, dmgMult: 2.5, status: 'BURN', ohk: true },
  },
  wobble: {
    A01: { id: 'A01', name: 'Royal Mallet Swipe', tier: 'MELEE_RUSH', effectKind: 'wobble_mallet_swipe', spriteKey: 'A01_BARREL_MALLET_SWING', rangePx: 185, halfW: 56, aoeR: 0, dur: 52, lock: 18, fire: 28, cd: 88, weight: 30, dmgMult: 1.1, status: null, ohk: false },
    A02: { id: 'A02', name: 'Whirlwind Barrel Spin', tier: 'RADIAL_AOE', effectKind: 'wobble_barrel_spin', spriteKey: 'A01_BARREL_MALLET_SWING', rangePx: 160, halfW: 0, aoeR: 132, dur: 72, lock: 16, fire: 26, cd: 140, weight: 24, dmgMult: 1.0, status: null, ohk: false },
    A03: { id: 'A03', name: 'Mallet Throw & Retrieval', tier: 'LONG_LANE', effectKind: 'wobble_mallet_throw', spriteKey: 'A03_MALLET_0', rangePx: 390, halfW: 36, aoeR: 0, speed: 7.4, dur: 66, lock: 20, fire: 32, cd: 150, weight: 22, dmgMult: 1.15, status: null, ohk: false },
    A04: { id: 'A04', name: 'Seismic Floor Smack', tier: 'RADIAL_AOE', effectKind: 'wobble_seismic_slam', spriteKey: 'A04_BRINE_SPLASH', rangePx: 195, halfW: 0, aoeR: 184, dur: 64, lock: 22, fire: 36, cd: 175, weight: 18, dmgMult: 1.25, status: 'PUSH', ohk: false },
    A05: { id: 'A05', name: 'Cursed Purple Tomato Drop', tier: 'TARGETED_ZONE', effectKind: 'wobble_tomato_drop', spriteKey: 'A05_TOMATO', rangePx: 280, halfW: 0, aoeR: 94, speed: 6.2, dur: 62, lock: 20, fire: 34, cd: 180, weight: 18, dmgMult: 0.95, status: 'SLOW', ohk: false },
    A06: { id: 'A06', name: 'Triple Slam 6-Circle Slow', tier: 'TARGETED_ZONE', effectKind: 'wobble_triple_slam', spriteKey: 'A04_BRINE_SPLASH', rangePx: 295, halfW: 0, aoeR: 62, dur: 82, lock: 20, fire: 32, cd: 220, weight: 15, dmgMult: 0.85, status: 'SLOW', ohk: false },
    A07: { id: 'A07', name: 'Tomato Baseball Grand Slam OHK', tier: 'OHK_CORRIDOR', effectKind: 'wobble_tomato_ohk', spriteKey: 'A07_TOMATO_OHK', rangePx: 510, halfW: 30, aoeR: 0, speed: 12.2, dur: 110, lock: 46, fire: 74, cd: 420, weight: 12, dmgMult: 2.5, status: null, ohk: true },
  },
  honeybear: {
    A01: { id: 'A01', name: 'Ursa Fury Swipes', tier: 'MELEE_RUSH', effectKind: 'honeybear_fury_swipes', spriteKey: 'A01_HAMMER_STRIKE', rangePx: 235, halfW: 54, aoeR: 0, dur: 64, lock: 18, fire: 28, cd: 95, weight: 28, dmgMult: 1.05, status: null, ohk: false },
    A02: { id: 'A02', name: 'Rolling Honey Jar', tier: 'LONG_LANE', effectKind: 'honeybear_rolling_jar', spriteKey: 'A02_ROLLING_POT_0', rangePx: 460, halfW: 34, aoeR: 0, speed: 6.8, dur: 58, lock: 18, fire: 30, cd: 125, weight: 24, dmgMult: 1.1, status: 'HONEYED', ohk: false },
    A03: { id: 'A03', name: 'Honeypot Slowswipe', tier: 'MELEE_RUSH', effectKind: 'honeybear_honeypot_uppercut', spriteKey: 'A03_HONEY_UPPERCUT', rangePx: 220, halfW: 48, aoeR: 0, dur: 58, lock: 18, fire: 30, cd: 145, weight: 20, dmgMult: 1.2, status: 'HONEYED', ohk: false },
    A04: { id: 'A04', name: 'Honey Nova + 3-Bee Swarm', tier: 'RADIAL_AOE', effectKind: 'honeybear_nova_bees', spriteKey: 'A04_SPLAT_POT', minionSpriteKey: 'A04_APIARY_BEE', rangePx: 145, halfW: 0, aoeR: 138, dur: 64, lock: 20, fire: 34, cd: 195, weight: 18, dmgMult: 1.0, status: 'HONEYED', ohk: false },
    A05: { id: 'A05', name: 'Overhead Honey Pot Swarm', tier: 'TARGETED_ZONE', effectKind: 'honeybear_thrown_pot', spriteKey: 'A05_THROWN_POT_0', minionSpriteKey: 'A04_APIARY_BEE', rangePx: 320, halfW: 0, aoeR: 102, speed: 6.5, dur: 66, lock: 22, fire: 36, cd: 205, weight: 16, dmgMult: 1.05, status: 'HONEYED', ohk: false },
    A06: { id: 'A06', name: 'Tummy Drum Shockwave', tier: 'TARGETED_ZONE', effectKind: 'honeybear_drum_rings', spriteKey: 'A06_DRUM_WAVE', rangePx: 260, halfW: 0, aoeR: 96, dur: 70, lock: 22, fire: 36, cd: 215, weight: 16, dmgMult: 0.95, status: 'SLOW', ohk: false },
    A07: { id: 'A07', name: 'Christopher Robin Letter OHK', tier: 'OHK_CORRIDOR', effectKind: 'honeybear_letter_ohk', spriteKey: 'A07_CHRISTOPHER_ROBIN_LETTER', rangePx: 520, halfW: 26, aoeR: 0, speed: 11.4, dur: 112, lock: 46, fire: 76, cd: 420, weight: 12, dmgMult: 2.5, status: null, ohk: true },
  },
  vespa: {
    A01: { id: 'A01', name: '3-Bee Slinky Loop Formation', tier: 'MID_TACTICAL', effectKind: 'vespa_slinky_bees', spriteKey: 'A01_HORNET_DRONE', rangePx: 460, halfW: 18, aoeR: 118, speed: 5.6, dur: 58, lock: 18, fire: 30, cd: 96, weight: 28, dmgMult: 0.95, status: null, ohk: false },
    A02: { id: 'A02', name: 'Royal Stinger Straight Lunge', tier: 'MELEE_RUSH', effectKind: 'vespa_stinger_lunge', spriteKey: 'A03_BARBED_STINGER_BOLT', rangePx: 300, halfW: 24, aoeR: 0, dur: 56, lock: 18, fire: 30, cd: 125, weight: 24, dmgMult: 1.25, status: null, ohk: false },
    A03: { id: 'A03', name: 'Detached Barbed Stinger Shot', tier: 'LONG_LANE', effectKind: 'vespa_stinger_shot', spriteKey: 'A03_BARBED_STINGER_BOLT', rangePx: 640, halfW: 16, aoeR: 0, speed: 10.6, dur: 52, lock: 16, fire: 28, cd: 110, weight: 24, dmgMult: 1.15, status: null, ohk: false },
    A04: { id: 'A04', name: '3 Hovering Side-Turret Bees', tier: 'LONG_LANE', effectKind: 'vespa_turret_bees', spriteKey: 'A01_HORNET_DRONE', rangePx: 620, halfW: 24, aoeR: 0, speed: 8.8, dur: 64, lock: 22, fire: 36, cd: 165, weight: 18, dmgMult: 1.0, status: null, ohk: false },
    A05: { id: 'A05', name: '1-HP Killable Suicide Bee Swarm', tier: 'TARGETED_ZONE', effectKind: 'vespa_1hp_swarm', spriteKey: 'A05_WORKER_BEE', minionSpriteKey: 'A05_WORKER_BEE', rangePx: 460, halfW: 20, aoeR: 140, dur: 62, lock: 20, fire: 32, cd: 220, weight: 18, dmgMult: 1.1, status: null, ohk: false },
    A06: { id: 'A06', name: 'Triple Stinger Dash Lunge', tier: 'MELEE_RUSH', effectKind: 'vespa_triple_dash', spriteKey: 'A03_BARBED_STINGER_BOLT', rangePx: 270, halfW: 26, aoeR: 0, dur: 82, lock: 16, fire: 26, cd: 195, weight: 16, dmgMult: 1.0, status: null, ohk: false },
    A07: { id: 'A07', name: 'Red Royal Stinger Charge OHK', tier: 'OHK_CORRIDOR', effectKind: 'vespa_royal_stinger_ohk', spriteKey: 'A07_CRIMSON_ROYAL_STINGER', rangePx: 520, halfW: 28, aoeR: 0, speed: 13.5, dur: 116, lock: 48, fire: 78, cd: 420, weight: 12, dmgMult: 2.5, status: null, ohk: true },
  },
});

export function getCanonicalBossAttackSpec(bossId, attackId) {
  return CANONICAL_BOSS_ATTACK_SPECS[bossId]?.[attackId] || null;
}

export function getCanonicalBossProjKeys(bossId) {
  return CANONICAL_BOSS_PROJECTILE_KEYS[bossId] || [];
}

/**
 * Resolves a boss projectile or lifecycle stage frame directly from the loaded .kpack.json.
 * Never falls back to fuzzy substitutes or generic artwork.
 */
export function resolveCanonicalAttackFrame(pack, pr, stateTick = 0) {
  if (!pr || pr.kind === 'sandbox_effect') {
    return { ok: true, mode: 'sandbox_effect', rle: null, reason: null };
  }
  const spriteKey = pr.spriteKey;
  if (!pack || !spriteKey) {
    return {
      ok: false,
      mode: 'missing',
      rle: null,
      reason: 'MISSING_CANONICAL_ATTACK_ASSET',
    };
  }

  const stages = pack.projectileStages?.[spriteKey];
  if (stages) {
    if (pr.isFragment && Array.isArray(stages.eightBlueFragments) && stages.eightBlueFragments.length > 0) {
      const idx = Math.abs(Number(pr.fragmentIndex) || 0) % stages.eightBlueFragments.length;
      return {
        ok: true,
        mode: 'stage',
        rle: stages.eightBlueFragments[idx],
        cacheKey: `bproj:${spriteKey}:frag:${idx}`,
        trailRle: null,
      };
    }

    if (pr.lifeFrames < 4 && Array.isArray(stages.formation) && stages.formation.length > 0) {
      const fIdx = Math.min(stages.formation.length - 1, pr.lifeFrames);
      return {
        ok: true,
        mode: 'stage',
        rle: stages.formation[fIdx],
        cacheKey: `bproj:${spriteKey}:form:${fIdx}`,
        trailRle: null,
      };
    }

    if (stages.travel8dir) {
      const dir8 = angleToDir8(pr.vx || Math.cos(pr.angle || 0), pr.vy || Math.sin(pr.angle || 0));
      const dFrames = stages.travel8dir[dir8];
      if (Array.isArray(dFrames) && dFrames.length > 0) {
        const fIdx = Math.floor((pr.lifeFrames || stateTick) / 4) % dFrames.length;
        return {
          ok: true,
          mode: 'stage',
          rle: dFrames[fIdx],
          cacheKey: `bproj:${spriteKey}:8dir:${dir8}:${fIdx}`,
          alreadyOriented: true,
          trailRle: Array.isArray(stages.trailOnly) && stages.trailOnly.length > 0
            ? stages.trailOnly[fIdx % stages.trailOnly.length]
            : null,
          trailCacheKey: `bproj:${spriteKey}:trail:${fIdx % Math.max(1, stages.trailOnly?.length || 1)}`,
        };
      }
    }

    if (Array.isArray(stages.travel) && stages.travel.length > 0) {
      const fIdx = Math.floor((pr.lifeFrames || stateTick) / 4) % stages.travel.length;
      return {
        ok: true,
        mode: 'stage',
        rle: stages.travel[fIdx],
        cacheKey: `bproj:${spriteKey}:travel:${fIdx}`,
        trailRle: null,
      };
    }
  }

  const baseRle = pack.projectiles?.[spriteKey];
  if (baseRle) {
    return {
      ok: true,
      mode: 'sprite',
      rle: baseRle,
      cacheKey: `bproj:${spriteKey}`,
      trailRle: null,
    };
  }

  return {
    ok: false,
    mode: 'missing',
    rle: null,
    reason: 'MISSING_CANONICAL_ATTACK_ASSET',
  };
}
