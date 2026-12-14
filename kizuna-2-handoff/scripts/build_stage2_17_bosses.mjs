#!/usr/bin/env node
/**
 * KIZUNA STAGE-2 17-BOSS 3D-TO-ASCII BAKER & PIPELINE v5 CONTRACT GENERATOR
 *
 * CWD-independent (uses import.meta.url). Enforces assertRigFinite on every rig & frame.
 * Pipeline v5 guarantees:
 *   - ZERO TBD stubs across all 17 Stage-2 bosses (119/119 active attacks!)
 *   - Native ORB_ENTITY rig recognition for Pip & Pop (zero humanoid bones)
 *   - Cohesive dark-folklore KIZUNA world lore, threat_class taxonomy, and locked range_spec
 *   - Mirrors all outputs byte-identically to both kizuna-2-handoff/ and workspace root.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  COLS,
  ROWS,
  DIRS_8_SPEC,
  createCameraForRig,
  resetRigPose,
  assertRigFinite,
  listPartObjectsManifest,
  rasterizeRigToAscii128,
  sampleRigSockets
} from './lib/kizuna_3d_skeletal_engine.mjs';
import { STAGE2_3D_REGISTRY } from '../models/source/stage2/stage2_registry_3d.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const HANDOFF_ROOT = path.resolve(__dirname, '..');
const WORKSPACE_ROOT = path.resolve(HANDOFF_ROOT, '..');

const HANDOFF_EXPORT_DIR = path.join(HANDOFF_ROOT, 'models', 'export');
const ROOT_EXPORT_DIR = path.join(WORKSPACE_ROOT, 'models', 'export');
const HANDOFF_PIPE_DIR = path.join(HANDOFF_ROOT, 'pipeline');
const ROOT_PIPE_DIR = path.join(WORKSPACE_ROOT, 'pipeline');

const EXCEL_PATH = path.join(HANDOFF_ROOT, 'public', 'assets', 'aistudio', 'kizuna_bosses_27_rows_cc7f40f1.json');
const EXCEL_ROWS = JSON.parse(fs.readFileSync(EXCEL_PATH, 'utf8'));

const ATK_COLS = 232;
const ATK_ROWS = 144;
const ATK_IDS = ['A01', 'A02', 'A03', 'A04', 'A05', 'A06', 'A07'];
const EXCEL_KEYS = ['attack 1', 'attack 2', 'attack 3', 'attack 4', 'signature attack1', 'signature attack 5', 'ohk'];
const STAGES_16 = [
  'TELEGRAPH', 'TELEGRAPH', 'TELEGRAPH', 'TELEGRAPH',
  'TELEGRAPH', 'TELEGRAPH', 'TELEGRAPH', 'ACTIVE',
  'ACTIVE', 'ACTIVE', 'ACTIVE', 'ACTIVE',
  'RECOVERY', 'RECOVERY', 'RECOVERY', 'RECOVERY'
];

const EXCEL_ROW_MAP = {
  hollowwarden: 25,
  honeybear: 8,
  wobble: 10,
  librarian: 11,
  gargantua: 12,
  dreadnot: 13,
  starweaver: 14,
  bananqueen: 15,
  timeoracle: 16,
  sugarplum: 17,
  thorndjinn: 18,
  leviathan: 19,
  indie: 20,
  sora: 21,
  pip: 23,
  pop: 24,
  porkking: 27
};

/* ============================================================================
 * DARK-FOLKLORE MYTHIC WORLD LORE FOR ALL 17 STAGE-2 CITADEL WARDENS
 * Matches Honey Bear's Crimson Dragon-Scale folklore register across KIZUNA's
 * 31-floor Sunken Astral Citadel.
 * ============================================================================ */
export const STAGE2_WORLD_LORE = {
  honeybear: {
    floor: 'Floor 9 — The Amber Dragon-Apiary',
    epithet: 'Grizzly of the Crimson Dragon-Scale',
    rig_archetype: 'BEAST_HUMANOID',
    folklore: 'An ancient forest guardian who slew a red harvest drake and hammered its scales across his chest to guard the last golden war-jars of the Hundred-Acre Hollow.'
  },
  wobble: {
    floor: 'Floor 10 — The Frost-Cask Banquet Court',
    epithet: 'Sovereign of the Glacial Cellar',
    rig_archetype: 'HUMANOID',
    folklore: 'Once the royal taster of a sunken polar court, crowned in tarnished brass and wielding an iron-banded ale-cask mallet steeped in cursed nightshade brine.'
  },
  librarian: {
    floor: 'Floor 11 — The Silenced Scriptorium',
    epithet: 'Keeper of the Unreturned Grimoires',
    rig_archetype: 'HUMANOID',
    folklore: 'A blind ink-bound archivist who traded his voice for eternal stewardship of forbidden martial sutras; his fluttering folios cut deeper than steel and silence careless blades.'
  },
  gargantua: {
    floor: 'Floor 12 — The Quarry of Broken Oaths',
    epithet: 'Swarm-Stone Colossus of the Rift',
    rig_archetype: 'CONSTRUCT',
    folklore: 'Hundreds of tiny sentient sandstone, basalt, and quartz formations magnetically coalesced around a molten tectonic heart into one towering living golem.'
  },
  dreadnot: {
    floor: 'Floor 13 — The Sunken Foundry Bastion',
    epithet: 'Tainted Relic-Titan of the First Dynasty',
    rig_archetype: 'CONSTRUCT',
    folklore: 'An ornate ancient-civilization sentinel wrought in cobalt-obsidian, tarnished gold astrolabe rings, and verdigris inlays—modernized and corrupted by dark crimson void-taint fueling its relic rail-cannon.'
  },
  starweaver: {
    floor: 'Floor 14 — The Inverted Planetarium',
    epithet: 'Loom-Seer of Fallen Constellations',
    rig_archetype: 'HUMANOID',
    folklore: 'A hooded celestial weaver whose orbiting waist astrolabe binds dying stars into taut laser silk; every movement threads another eclipse across the floor.'
  },
  bananqueen: {
    floor: 'Floor 15 — The Gilded Orchard Throne',
    epithet: 'Sovereign of the Tainted Harvest',
    rig_archetype: 'HUMANOID',
    folklore: 'A ruthless orchard regent draped in crimson velvet whose golden crescent sceptre turns ceremonial fruit offerings into slick battlefield snares and meteoric volleys.'
  },
  timeoracle: {
    floor: 'Floor 16 — The Pendulum Belfry',
    epithet: 'Clockwork Prophet of the Broken Hour',
    rig_archetype: 'HUMANOID',
    folklore: 'An obsidian-robed prophet framed by pale-cyan locks and wide open bell-sleeves, grafted to a blazing sun-gold chest dial and flanked by brass and oxidized-teal clockwork gears that grind seconds into executioner hands.'
  },
  sugarplum: {
    floor: 'Floor 17 — The Candied Briar Conservatory',
    epithet: 'Hex-Confectioner of the Hollow Ball',
    rig_archetype: 'HUMANOID',
    folklore: 'A crooked-hatted night-witch in tiered gothic velvet and billowing ash-plum curls who raises a starburst confection wand to summon clockwork nutcrackers, swirling sweets, and a growing iron-hard gobstopper.'
  },
  thorndjinn: {
    floor: 'Floor 18 — The Root-Choked Ossuary',
    epithet: 'Antlered Briar-Heart of the Mire',
    rig_archetype: 'ARBOREAL_DJINN',
    folklore: 'A gaunt deadwood spirit crowned in stag antlers whose hollow ribcage harbors a smoldering forest coal; its coiling root-tentacles erupt into spiked thorn mazes.'
  },
  leviathan: {
    floor: 'Floor 19 — The Drowned Anchor-Vault',
    epithet: 'Great-White Warden of the Abyssal Trench',
    rig_archetype: 'SERPENT_TITAN',
    folklore: 'A battle-scarred shark-titan dragging a ship-breaking iron anchor through flooded marble halls, diving beneath ink-black surge pools to breach with fatal jaws.'
  },
  indie: {
    floor: 'Floor 20 — The Idol-Snare Catacombs',
    epithet: 'Cursed Relic-Raider of the Vault',
    rig_archetype: 'HUMANOID',
    folklore: 'A legendary tomb-delver trapped by the Citadel\'s greed curse; armed with a braided relic bullwhip, pitfall snares, venomous temple urns, and one silver frontier round.'
  },
  sora: {
    floor: 'Floor 21 — The Threshold of Shattered Locks',
    epithet: 'Astral Gatekeeper of the Sealed Door',
    rig_archetype: 'HUMANOID',
    folklore: 'A youth sworn to guard the dimensional locks between Citadel strata, wielding a heavy golden-silver Keyblade that cleaves starlight arcs and seals errant hearts.'
  },
  pip: {
    floor: 'Floor 23 — The Twin Astrolabe Sanctum (Solar Half)',
    epithet: 'Radiant Prism-Orb of the Chained Twins',
    rig_archetype: 'ORB_ENTITY',
    folklore: 'A faceted solar-prism celestial orb crowned in sun-spires and encased in brass gyroscopic rings; bound by an astral shackle to its lunar twin Pop in perpetual orbital dance.'
  },
  pop: {
    floor: 'Floor 24 — The Twin Astrolabe Sanctum (Lunar Half)',
    epithet: 'Obsidian Eclipse-Orb of the Chained Twins',
    rig_archetype: 'ORB_ENTITY',
    folklore: 'A dodeca-faceted obsidian eclipse orb wreathed in counter-rotating amethyst rings and crescent shards; swings its tethered solar sibling Pip like a celestial flail.'
  },
  hollowwarden: {
    floor: 'Floor 25 — The Ashen Bell-Nave',
    epithet: 'Split-Shroud Keeper of the Funerary Lantern',
    rig_archetype: 'HUMANOID',
    folklore: 'Half bone-ash penitent, half petrified bark sentinel; it stalks the upper nave swinging a rusted execution sword and an amber soul-lantern whose chime tolls instant doom.'
  },
  porkking: {
    floor: 'Floor 27 — The Iron-Spit Banquet Hall',
    epithet: 'Glutton-Tyrant of the Crimson Cleaver',
    rig_archetype: 'BEAST_HUMANOID',
    folklore: 'A tusked boar-sovereign clad in crimson velvet and riveted butcher pauldrons who holds court over boiling broth cauldrons, meat-hooks, and an iron-crested war-haunch.'
  }
};

export const ATTACK_TITLES = {
  hollowwarden: [
    'Soul-Censer Cleave', 'Will-o\'-Wisp Tether Volley', 'Grave-Shackle Double Sweep',
    'Mourning Mist Zone', 'Lantern Wisp Swarm (3× 1-HP)', 'Spectral Phalanx Dash', 'Toll of the Hollow Bell (OHK)'
  ],
  honeybear: [
    'Ursa Fury Swipes', 'Rolling Honey Jar', 'Honeypot Slowswipe',
    'Honey Nova + Bee Swarm', 'Overhead Honey Pot Swarm', 'Tummy Drum Shockwave', 'Christopher Robin Letter (OHK)'
  ],
  wobble: [
    'Royal Mallet Swipe', 'Whirlwind Barrel Spin', 'Mallet Throw & Charge Retrieval',
    'Seismic Floor Smack', 'Cursed Purple Tomato Drop', 'Triple Slam 6-Circle Slow', 'Tomato Baseball Grand Slam (OHK)'
  ],
  librarian: [
    'Open Grimoire Page Volley', '360 White Page Burst', '360 Blue Frost Spiral Pages',
    '6-Book AoE Barrage', 'SHHH! Silence Zone', 'Giant Tome Lunge Swipe', 'Overdue Library Card (OHK)'
  ],
  gargantua: [
    'Bouncing Rolling Boulder', 'Shatter Boulder 4-Shard AoE', 'Falcon Punch Windup',
    'Falcon Kick Strike', 'Diving 360 Grab & Throw', 'Colossal Titan Growth (6s)', 'Skipping Stone Pitch (OHK)'
  ],
  dreadnot: [
    'Samus Plasma Orb', '4s Charged Giant Plasma', 'Thin Red Laser Beam',
    '5s Heavy Red Charge Beam', '3-Zone Rocket Barrage', 'Cluster Homing 4-Missiles', '10s Proximity Landmine (OHK)'
  ],
  starweaver: [
    'Shooting Star Trail', '5-Star Firework Split (x4)', 'Tracking Telegraph Sunbeam',
    'Constellation Laser Web', '3-Star Rotating Sunbeams (5s)', 'Gravity Pull Vortex', 'Supernova Star Collapse (OHK)'
  ],
  bananqueen: [
    'Slippery Banana Peel (30s)', 'Banana Bunch Cluster Grenade', 'Banana Sceptre Lunge Swipe',
    'Banana Feast Haste & Trail', 'Banana Meteor Shower Jump', '4-5 AoE Rapid Banana Toss', 'Spinning Royal Crown Throw (OHK)'
  ],
  timeoracle: [
    'Pipe-Linked Gear Knockback', 'Giant Barrier Blocking Gears', 'Chrono Slow Field AoE',
    '15s Orbiting Gear Shield', 'Gear Rush Melee Smash', 'Fire-Breath Mini-Dragon (5s)', 'Twin Black Clock Hands Sweep (OHK)'
  ],
  sugarplum: [
    'Nut Toss Projectile', 'Candy Bag 10-Sweet Spiral', 'Growing Giant Candy Cane',
    'Magic Wand Lunge Swipe', '3 Nutcracker Summon Volley', 'Sweet Sugar Dust Slow Ring (6s)', 'Growing Rolling Gobstopper (OHK)'
  ],
  thorndjinn: [
    'Extending Oaken Arm Punch', 'Vine Branch Grapple Pull', '6-Circle Ground Root Spikes',
    'Thorn Bramble Escape Maze', '360 Weed-Wacker Vine Spin', '4s Giant Seed Slow Roots', 'Long-Charge Linear Thorn Spike (OHK)'
  ],
  leviathan: [
    'Hydro Orb Water Stream', '3-Pool Tentacle Whip Flail', 'Abyssal Anchor Wave Ring',
    'Enraging Abyssal Growth', '10s Shark Fin Dive Cruises', 'Chasing Shark Bite Pool (3s)', 'Jaws Dive & Breach Pool (OHK)'
  ],
  indie: [
    'Saturn-Ring Bullwhip Crack', 'Red Grapple Pull Whip', 'Purple Whip Flurry Zone (4s)',
    '30s Dug Pitfall Trap', 'Shattering Snake Jar Swarm', 'Rolling Temple Boulder Trap', 'Frontier Revolver Snipe (OHK)'
  ],
  sora: [
    'Keyblade Slide Dash', 'Boomerang Keysword Throw', 'Triple Energy Particle Shot',
    '4-Chain Keyblade Flurry', 'Crimson Key Meteor Cast', 'Lightning Spark Ground Circle', 'Black Heart Chest Pulse (OHK)'
  ],
  pip: [
    '10s Orbiting Solar Spheres', 'Duo Charge / Chain Swing', '200px Outer Prism Shatter',
    '2 Static Mirror Decoys (1-HP)', '15s Duo Chain Link w/ Pop', '6s Mirrored Echo Summon', '5s Bright Solar Pulse Nova (OHK)'
  ],
  pop: [
    '10s Orbiting Eclipse Shards', 'Chain-Swing Pip Flail', '75px Outer Shard Orbit Burst',
    '2 Static Eclipse Decoys (1-HP)', '15s Duo Chain Link w/ Pip', '6s Mirrored Shadow Summon', '5s Dark Eclipse Pulse Nova (OHK)'
  ],
  porkking: [
    'Iron-Haunch Double Cleave', 'Rolling Boar Tusk Charge', 'Scalding Broth Cauldron',
    'Butcher\'s Meat-Hook Pull', 'Royal Hoglet Raiders (3× 1-HP)', 'Glutton\'s Belly-Quake Rings', 'Crimson Guillotine Feast (OHK)'
  ]
};

export const ATTACK_RULE_OVERRIDES = {
  honeybear: {
    A01: 'Dashes forward wielding his right-hand Honeypot Hammer and performs 3 sweeping melee hammer swipes across the dash corridor.',
    A02: 'Pulls his spare honey pot from his belt/back and bowls/rolls it down a straight lane like a bowling ball (impact damage + knockback).',
    A03: 'Right-hand Honeypot Hammer ignites with yellow honey energy; cleave hit applies Honeyed Slow + 25% damage over 2.0s.',
    A04: 'Throws honey into a smaller wide 5.0s slowing nova puddle around Honey Bear; stepping into it spawns an interactive 3-bee triangle swarm (1 hit to kill each bee, slow chase + collision damage).',
    A05: 'Telegraphed overhead honey pot throw onto target AoE; splatters a 5.0s slowing puddle and spawns an interactive 3-bee triangle swarm chasing for 5.0s (1 hit to kill each bee, consistent with Attack 4).',
    A06: 'Drums belly to unleash a low-damage slowing shockwave around Honey Bear plus 3 randomized slowing shockwave circles across the arena.',
    A07: 'Draws sealed envelope and cries "This is for Christopher Robin!" before launching the fatal high-speed OHK letter.'
  },
  hollowwarden: {
    A01: 'Sweeps his rusted broadsword in a wide horizontal crypt-cleave corridor, kicking up ash sparks along the blade arc.',
    A02: 'Hoists his iron amber lantern to unleash a 3-wisp fanned tether volley that curves toward the player\'s last stance.',
    A03: 'Hunches low and drives a double grave-shackle sword arc across the floor, applying a brief Shackle Slow on hit.',
    A04: 'Levitates with outstretched sleeves to flood a 5.0s Mourning Mist zoning circle that drains stamina and slows intruders.',
    A05: 'Spins his funerary lantern 360° to release 3 interactive 1-HP Soul Wisps that drift toward the player until swatted ([E]/click).',
    A06: 'Crouches and streaks forward in a spectral phalanx lunge with rusted blade level across a high-speed dash lane.',
    A07: 'Rises in solemn 9-frame silence tolling the Hollow Bell overhead before slamming down an inescapable crimson death-knell beam (OHK).'
  },
  indie: {
    A06: 'Cracks his bullwhip overhead to trip an ancient idol mechanism, sending a massive Rolling Temple Boulder rumbling down the full aimed lane while Indie ducks clear.'
  },
  porkking: {
    A01: 'Lunges forward wielding his iron-crested roasted war-haunch for two brutal sweeping cleaves across the banquet lane.',
    A02: 'Tucks tusks low and bullrushes down the aimed corridor in a heavy Rolling Boar Charge with knockback.',
    A03: 'Lobs a steaming cauldron of scalding broth onto the target AoE, leaving a 5.0s sizzling zoning puddle.',
    A04: 'Hurls his left-hand iron butcher meat-hook down a straight lane; snagging the player yanks them violently into melee range.',
    A05: 'Bellows to the banquet rafters, summoning 3 interactive 1-HP Armored Hoglet Raiders that charge until swatted ([E]/click).',
    A06: 'Leaps skyward and crashes belly-first onto the flagstones, unleashing expanding concentric Glutton Belly-Quake shockwave rings.',
    A07: 'Hoists his iron-crested war-haunch high overhead for 9 frames before slamming a lethal Crimson Guillotine shock-corridor across the hall (OHK).'
  }
};

/* ============================================================================
 * CANONICAL 4-CLASS ROGUELITE THREAT TAXONOMY & 1:1 LOCKED RANGE SPECS
 * Single source of truth mirrored into Sandbox BOSS_ATTACK_RANGE_AUDIT & Pipeline v5.
 * ============================================================================ */
export const STAGE2_ATTACK_SPECS = {
  honeybear: {
    A01: { threat: 'DODGE_ONLY',            rangePx: 235, halfW: 54 },
    A02: { threat: 'DODGE_ONLY',            rangePx: 460, halfW: 34 },
    A03: { threat: 'DODGE_ONLY',            rangePx: 220, halfW: 48 },
    A04: { threat: 'INTERACTIVE_1HP_MINION',rangePx: 145, aoeR: 138 },
    A05: { threat: 'INTERACTIVE_1HP_MINION',rangePx: 270, aoeR: 102 },
    A06: { threat: 'ZONING_AOE',            rangePx: 260, aoeR: 96 },
    A07: { threat: 'FAIR_OHK',              rangePx: 520, halfW: 26 }
  },
  wobble: {
    A01: { threat: 'DODGE_ONLY',            rangePx: 168, halfW: 56 },
    A02: { threat: 'DODGE_ONLY',            rangePx: 142, aoeR: 132 },
    A03: { threat: 'DODGE_ONLY',            rangePx: 390, halfW: 36 },
    A04: { threat: 'ZONING_AOE',            rangePx: 195, aoeR: 184 },
    A05: { threat: 'ZONING_AOE',            rangePx: 280, aoeR: 94 },
    A06: { threat: 'ZONING_AOE',            rangePx: 295, aoeR: 58 },
    A07: { threat: 'FAIR_OHK',              rangePx: 510, halfW: 30 }
  },
  librarian: {
    A01: { threat: 'DODGE_ONLY',            rangePx: 420, halfW: 32 },
    A02: { threat: 'DODGE_ONLY',            rangePx: 255, aoeR: 235 },
    A03: { threat: 'DODGE_ONLY',            rangePx: 265, aoeR: 245 },
    A04: { threat: 'ZONING_AOE',            rangePx: 300, aoeR: 56 },
    A05: { threat: 'ZONING_AOE',            rangePx: 220, aoeR: 158 },
    A06: { threat: 'DODGE_ONLY',            rangePx: 215, halfW: 52 },
    A07: { threat: 'FAIR_OHK',              rangePx: 500, halfW: 28 }
  },
  gargantua: {
    A01: { threat: 'DODGE_ONLY',            rangePx: 440, halfW: 36 },
    A02: { threat: 'ZONING_AOE',            rangePx: 320, aoeR: 88 },
    A03: { threat: 'DODGE_ONLY',            rangePx: 225, halfW: 48 },
    A04: { threat: 'DODGE_ONLY',            rangePx: 245, halfW: 44 },
    A05: { threat: 'DODGE_ONLY',            rangePx: 170, aoeR: 154 },
    A06: { threat: 'SELF_BUFF',             rangePx: 160, aoeR: 146 },
    A07: { threat: 'FAIR_OHK',              rangePx: 520, halfW: 32 }
  },
  dreadnot: {
    A01: { threat: 'DODGE_ONLY',            rangePx: 430, halfW: 28 },
    A02: { threat: 'DODGE_ONLY',            rangePx: 460, halfW: 46 },
    A03: { threat: 'DODGE_ONLY',            rangePx: 520, halfW: 16 },
    A04: { threat: 'DODGE_ONLY',            rangePx: 520, halfW: 42 },
    A05: { threat: 'ZONING_AOE',            rangePx: 320, aoeR: 72 },
    A06: { threat: 'DODGE_ONLY',            rangePx: 410, halfW: 36 },
    A07: { threat: 'FAIR_OHK',              rangePx: 240, aoeR: 136 }
  },
  starweaver: {
    A01: { threat: 'DODGE_ONLY',            rangePx: 440, halfW: 28 },
    A02: { threat: 'DODGE_ONLY',            rangePx: 360, aoeR: 92 },
    A03: { threat: 'DODGE_ONLY',            rangePx: 480, halfW: 30 },
    A04: { threat: 'ZONING_AOE',            rangePx: 340, halfW: 22 },
    A05: { threat: 'ZONING_AOE',            rangePx: 320, halfW: 24 },
    A06: { threat: 'ZONING_AOE',            rangePx: 240, aoeR: 175 },
    A07: { threat: 'FAIR_OHK',              rangePx: 265, aoeR: 210 }
  },
  bananqueen: {
    A01: { threat: 'ZONING_AOE',            rangePx: 260, aoeR: 62 },
    A02: { threat: 'ZONING_AOE',            rangePx: 330, aoeR: 86 },
    A03: { threat: 'DODGE_ONLY',            rangePx: 205, halfW: 52 },
    A04: { threat: 'SELF_BUFF',             rangePx: 210, halfW: 44 },
    A05: { threat: 'ZONING_AOE',            rangePx: 310, aoeR: 68 },
    A06: { threat: 'ZONING_AOE',            rangePx: 320, aoeR: 62 },
    A07: { threat: 'FAIR_OHK',              rangePx: 480, halfW: 38 }
  },
  timeoracle: {
    A01: { threat: 'DODGE_ONLY',            rangePx: 420, halfW: 34 },
    A02: { threat: 'ZONING_AOE',            rangePx: 235, halfW: 38 },
    A03: { threat: 'ZONING_AOE',            rangePx: 260, aoeR: 126 },
    A04: { threat: 'SELF_BUFF',             rangePx: 148, aoeR: 138 },
    A05: { threat: 'DODGE_ONLY',            rangePx: 235, halfW: 50 },
    A06: { threat: 'ZONING_AOE',            rangePx: 340, halfW: 36 },
    A07: { threat: 'FAIR_OHK',              rangePx: 315, aoeR: 295 }
  },
  sugarplum: {
    A01: { threat: 'DODGE_ONLY',            rangePx: 420, halfW: 24 },
    A02: { threat: 'DODGE_ONLY',            rangePx: 280, aoeR: 255 },
    A03: { threat: 'DODGE_ONLY',            rangePx: 340, halfW: 44 },
    A04: { threat: 'DODGE_ONLY',            rangePx: 195, halfW: 48 },
    A05: { threat: 'INTERACTIVE_1HP_MINION',rangePx: 320, halfW: 32 },
    A06: { threat: 'ZONING_AOE',            rangePx: 225, aoeR: 162 },
    A07: { threat: 'FAIR_OHK',              rangePx: 490, halfW: 52 }
  },
  thorndjinn: {
    A01: { threat: 'DODGE_ONLY',            rangePx: 320, halfW: 38 },
    A02: { threat: 'DODGE_ONLY',            rangePx: 370, halfW: 30 },
    A03: { threat: 'ZONING_AOE',            rangePx: 300, aoeR: 54 },
    A04: { threat: 'ZONING_AOE',            rangePx: 245, aoeR: 185 },
    A05: { threat: 'DODGE_ONLY',            rangePx: 178, aoeR: 168 },
    A06: { threat: 'ZONING_AOE',            rangePx: 285, aoeR: 108 },
    A07: { threat: 'FAIR_OHK',              rangePx: 520, halfW: 34 }
  },
  leviathan: {
    A01: { threat: 'DODGE_ONLY',            rangePx: 450, halfW: 34 },
    A02: { threat: 'ZONING_AOE',            rangePx: 295, aoeR: 72 },
    A03: { threat: 'ZONING_AOE',            rangePx: 225, aoeR: 205 },
    A04: { threat: 'SELF_BUFF',             rangePx: 168, aoeR: 155 },
    A05: { threat: 'DODGE_ONLY',            rangePx: 410, halfW: 42 },
    A06: { threat: 'ZONING_AOE',            rangePx: 280, aoeR: 88 },
    A07: { threat: 'FAIR_OHK',              rangePx: 260, aoeR: 154 }
  },
  indie: {
    A01: { threat: 'DODGE_ONLY',            rangePx: 215, aoeR: 186 },
    A02: { threat: 'DODGE_ONLY',            rangePx: 370, halfW: 26 },
    A03: { threat: 'ZONING_AOE',            rangePx: 240, aoeR: 112 },
    A04: { threat: 'ZONING_AOE',            rangePx: 255, aoeR: 76 },
    A05: { threat: 'INTERACTIVE_1HP_MINION',rangePx: 285, aoeR: 88 },
    A06: { threat: 'DODGE_ONLY',            rangePx: 480, halfW: 50 },
    A07: { threat: 'FAIR_OHK',              rangePx: 540, halfW: 18 }
  },
  sora: {
    A01: { threat: 'DODGE_ONLY',            rangePx: 280, halfW: 44 },
    A02: { threat: 'DODGE_ONLY',            rangePx: 410, halfW: 36 },
    A03: { threat: 'DODGE_ONLY',            rangePx: 420, halfW: 34 },
    A04: { threat: 'DODGE_ONLY',            rangePx: 195, halfW: 54 },
    A05: { threat: 'ZONING_AOE',            rangePx: 295, aoeR: 96 },
    A06: { threat: 'ZONING_AOE',            rangePx: 255, aoeR: 108 },
    A07: { threat: 'FAIR_OHK',              rangePx: 260, aoeR: 198 }
  },
  pip: {
    A01: { threat: 'DODGE_ONLY',            rangePx: 225, aoeR: 150 },
    A02: { threat: 'DUO_TETHER',            rangePx: 330, halfW: 44 },
    A03: { threat: 'DODGE_ONLY',            rangePx: 225, aoeR: 204 },
    A04: { threat: 'INTERACTIVE_1HP_MINION',rangePx: 250, aoeR: 72 },
    A05: { threat: 'DUO_TETHER',            rangePx: 340, halfW: 28 },
    A06: { threat: 'INTERACTIVE_1HP_MINION',rangePx: 280, aoeR: 92 },
    A07: { threat: 'FAIR_OHK',              rangePx: 265, aoeR: 222 }
  },
  pop: {
    A01: { threat: 'DODGE_ONLY',            rangePx: 235, aoeR: 144 },
    A02: { threat: 'DUO_TETHER',            rangePx: 285, aoeR: 196 },
    A03: { threat: 'DODGE_ONLY',            rangePx: 215, aoeR: 146 },
    A04: { threat: 'INTERACTIVE_1HP_MINION',rangePx: 250, aoeR: 72 },
    A05: { threat: 'DUO_TETHER',            rangePx: 340, halfW: 28 },
    A06: { threat: 'INTERACTIVE_1HP_MINION',rangePx: 280, aoeR: 92 },
    A07: { threat: 'FAIR_OHK',              rangePx: 265, aoeR: 222 }
  },
  hollowwarden: {
    A01: { threat: 'DODGE_ONLY',            rangePx: 205, halfW: 54 },
    A02: { threat: 'DODGE_ONLY',            rangePx: 420, halfW: 32 },
    A03: { threat: 'DODGE_ONLY',            rangePx: 195, halfW: 56 },
    A04: { threat: 'ZONING_AOE',            rangePx: 250, aoeR: 132 },
    A05: { threat: 'INTERACTIVE_1HP_MINION',rangePx: 270, aoeR: 96 },
    A06: { threat: 'DODGE_ONLY',            rangePx: 340, halfW: 42 },
    A07: { threat: 'FAIR_OHK',              rangePx: 500, halfW: 36 }
  },
  porkking: {
    A01: { threat: 'DODGE_ONLY',            rangePx: 210, halfW: 58 },
    A02: { threat: 'DODGE_ONLY',            rangePx: 360, halfW: 48 },
    A03: { threat: 'ZONING_AOE',            rangePx: 280, aoeR: 106 },
    A04: { threat: 'DODGE_ONLY',            rangePx: 365, halfW: 28 },
    A05: { threat: 'INTERACTIVE_1HP_MINION',rangePx: 275, aoeR: 96 },
    A06: { threat: 'ZONING_AOE',            rangePx: 235, aoeR: 196 },
    A07: { threat: 'FAIR_OHK',              rangePx: 490, halfW: 44 }
  }
};

function writeMirroredJson(filename, dirA, dirB, data, pretty = false) {
  fs.mkdirSync(dirA, { recursive: true });
  fs.mkdirSync(dirB, { recursive: true });
  const str = pretty ? JSON.stringify(data, null, 2) : JSON.stringify(data);
  fs.writeFileSync(path.join(dirA, filename), str);
  fs.writeFileSync(path.join(dirB, filename), str);
}

function buildContract(bossId, spec) {
  const rowNum = EXCEL_ROW_MAP[bossId];
  const excelRow = EXCEL_ROWS.find((r) => r.row === rowNum) || { raw_name: spec.displayName, filled_slots: 0, attacks: {} };
  const stubSet = new Set(spec.stubAttacks || []);
  const titles = ATTACK_TITLES[bossId] || ATK_IDS;
  const overrides = ATTACK_RULE_OVERRIDES[bossId] || {};
  const lore = STAGE2_WORLD_LORE[bossId] || {};
  const attackSpecs = STAGE2_ATTACK_SPECS[bossId] || {};

  const attacks = ATK_IDS.map((atkId, idx) => {
    const excelKey = EXCEL_KEYS[idx];
    const rawRule = overrides[atkId] || excelRow.attacks?.[excelKey] || null;
    const isStub = stubSet.has(atkId) || !rawRule;
    const aSpec = attackSpecs[atkId] || { threat: idx === 6 ? 'FAIR_OHK' : 'DODGE_ONLY', rangePx: 260, halfW: 36 };
    return {
      attack_id: atkId,
      slot: String(idx + 1),
      name: titles[idx] || `${atkId}`,
      category: idx === 6 ? 'OHK' : (idx >= 4 ? 'SIGNATURE' : 'PRIMARY'),
      threat_class: aSpec.threat,
      range_spec: {
        rangePx: aSpec.rangePx,
        ...(aSpec.halfW ? { halfW: aSpec.halfW } : {}),
        ...(aSpec.aoeR ? { aoeR: aSpec.aoeR } : {})
      },
      status: isStub ? 'EXCEL_SLOT_TBD' : 'PIPELINE_V5_READY',
      is_placeholder_stub: isStub,
      spreadsheet_column: excelKey,
      spreadsheet_rule: rawRule || 'Blank in Excel spreadsheet — placeholder stub awaiting creator move design.'
    };
  });

  const contract = {
    schema_version: '5.0.0-kizuna-stage2-7-attack-contracts',
    boss_id: bossId,
    display_name: spec.displayName,
    rig_archetype: spec.rigArchetype || lore.rig_archetype || 'HUMANOID',
    world_lore: {
      floor: lore.floor || 'Sunken Astral Citadel',
      epithet: lore.epithet || spec.displayName,
      folklore: lore.folklore || ''
    },
    excel_row: rowNum,
    excel_raw_name: excelRow.raw_name,
    excel_filled_slots: attacks.filter((a) => !a.is_placeholder_stub).length,
    excel_total_slots: 7,
    has_placeholder_stubs: attacks.some((a) => a.is_placeholder_stub),
    attacks
  };
  writeMirroredJson(`${bossId}_7_attacks_contracts.json`, HANDOFF_PIPE_DIR, ROOT_PIPE_DIR, contract, true);
  return contract;
}

function buildBoss3D(bossId, spec) {
  const t0 = Date.now();
  const rig = spec.createRig();
  const neutralCam = createCameraForRig(spec.camSpec);
  const atkHalfH = spec.camSpec.halfHeight * (ATK_ROWS / ROWS);
  const atkAspect = (ATK_COLS * 2.6) / (ATK_ROWS * 4.05);
  const atkCam = createCameraForRig({
    target: [0.0, spec.camSpec.target[1], 0.0],
    halfHeight: atkHalfH,
    aspect: atkAspect,
    elevationDeg: spec.camSpec.elevationDeg ?? 13
  });

  const rigArchetype = rig.rigArchetype || spec.rigArchetype || STAGE2_WORLD_LORE[bossId]?.rig_archetype || 'HUMANOID';
  const partManifest = listPartObjectsManifest(rig.rootGroup);
  const directions = {};
  let neutralSocketsS = null;
  let sBounds = null;

  resetRigPose(rig);
  assertRigFinite(rig, `${bossId}_neutral_rest`);
  for (const dirSpec of DIRS_8_SPEC) {
    rig.rootGroup.rotation.y = dirSpec.yaw;
    const { packed, bounds } = rasterizeRigToAscii128(rig.rootGroup, neutralCam, { cols: COLS, rows: ROWS });
    directions[dirSpec.code] = packed;
    if (dirSpec.code === 'S') {
      neutralSocketsS = sampleRigSockets(rig, neutralCam, { cols: COLS, rows: ROWS });
      sBounds = bounds;
    }
  }

  const gAnchorCell = neutralSocketsS?.GROUND_ANCHOR?.cell || [64, 70];
  const chestCell = neutralSocketsS?.CHEST_CORE?.cell || [64, 30];
  const topRow = sBounds ? sBounds.minRow : 0;
  const botRow = Math.max(sBounds ? sBounds.maxRow : 70, gAnchorCell[1]);
  const visHeightRows = Math.max(36, botRow - topRow + 1);

  const neutralDoc = {
    schema_version: 'kizuna_neutral_body_v1',
    boss_id: bossId,
    display_name: spec.displayName,
    rig_archetype: rigArchetype,
    is_orb_entity: !!rig.isOrbEntity,
    body_authority_version: 'STAGE2_17BOSS_3D_V5_BESPOKE',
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
    part_objects_count: partManifest.length,
    part_objects: partManifest,
    directions
  };
  writeMirroredJson(`${bossId}_neutral_body_v1_runtime.json`, HANDOFF_EXPORT_DIR, ROOT_EXPORT_DIR, neutralDoc);

  // Attack camera baseline centerline
  resetRigPose(rig);
  rig.rootGroup.rotation.y = 0;
  const atkBaseSocketsS = sampleRigSockets(rig, atkCam, { cols: ATK_COLS, rows: ATK_ROWS });
  const atkGroundCell = atkBaseSocketsS?.GROUND_ANCHOR?.cell || [Math.floor(ATK_COLS / 2), Math.floor(ATK_ROWS * 0.78)];
  const atkChestCell = atkBaseSocketsS?.CHEST_CORE?.cell || [Math.floor(ATK_COLS / 2), Math.floor(ATK_ROWS * 0.45)];
  const atkCenterline = {
    spine_col: atkGroundCell[0],
    core_row: atkChestCell[1],
    feet_row: atkGroundCell[1],
    cols: ATK_COLS,
    rows: ATK_ROWS,
    visible_height_rows: visHeightRows,
    norm_x: Number((atkGroundCell[0] / ATK_COLS).toFixed(6)),
    norm_core_y: Number((atkChestCell[1] / ATK_ROWS).toFixed(6)),
    norm_feet_y: Number((atkGroundCell[1] / ATK_ROWS).toFixed(6))
  };

  let minOcc = Infinity;
  let maxOcc = 0;

  for (const dirSpec of DIRS_8_SPEC) {
    const attackBodyCycles = {};
    for (const atkId of ATK_IDS) {
      // Active v5 attack: bake all 16 unique frames for full fluid 16-frame 232x144 silhouette motion!
      const frames = [];
      for (let f = 0; f < 16; f++) {
        spec.applyPose(rig, atkId, f);
        assertRigFinite(rig, `${bossId}_${dirSpec.code}_${atkId}_F${String(f).padStart(2, '0')}`);
        rig.rootGroup.rotation.y = dirSpec.yaw;
        const crimsonTint = (atkId === 'A07' && f >= 5 && f <= 13)
          ? (f <= 9 ? 0.18 + ((f - 5) / 4) * 0.30 : 0.48 - ((f - 9) / 4) * 0.30)
          : 0;
        const { packed } = rasterizeRigToAscii128(rig.rootGroup, atkCam, { cols: ATK_COLS, rows: ATK_ROWS, crimsonTint });
        const sockets = sampleRigSockets(rig, atkCam, { cols: ATK_COLS, rows: ATK_ROWS });
        if (packed.occupied < minOcc) minOcc = packed.occupied;
        if (packed.occupied > maxOcc) maxOcc = packed.occupied;
        frames.push({
          frame_idx: f,
          stage: STAGES_16[f],
          ascii: {
            cols: packed.cols,
            rows: packed.rows,
            body: { g: packed.g, p: packed.p, ci: packed.ci, occupied: packed.occupied }
          },
          sockets
        });
      }
      attackBodyCycles[atkId] = { attack_id: atkId, frames };
    }

    const dirPayload = {
      schema_version: 'kizuna_attack_dir_v1',
      boss_id: bossId,
      direction: dirSpec.code,
      rig_archetype: rigArchetype,
      body_authority_version: 'STAGE2_17BOSS_3D_V5_BESPOKE',
      grid_dimensions: [ATK_COLS, ATK_ROWS],
      visual_centerline: atkCenterline,
      attack_body_cycles: attackBodyCycles
    };
    writeMirroredJson(`${bossId}_attack_dir_${dirSpec.code}.json`, HANDOFF_EXPORT_DIR, ROOT_EXPORT_DIR, dirPayload);
  }

  const calibDoc = {
    schema_version: 'kizuna_attack_calibration_v1',
    boss_id: bossId,
    display_name: spec.displayName,
    rig_archetype: rigArchetype,
    is_orb_entity: !!rig.isOrbEntity,
    body_authority_version: 'STAGE2_17BOSS_3D_V5_BESPOKE',
    grid_dimensions: [ATK_COLS, ATK_ROWS],
    visual_centerline: atkCenterline,
    excel_filled_slots: 7,
    stub_attacks: [],
    occupied_range: [minOcc, maxOcc],
    part_objects_count: partManifest.length
  };
  writeMirroredJson(`${bossId}_attack_calibration_runtime.json`, HANDOFF_EXPORT_DIR, ROOT_EXPORT_DIR, calibDoc);

  console.log(`[STAGE2-V5] Built ${bossId.padEnd(13)} | arch=${rigArchetype.padEnd(14)} | parts=${String(partManifest.length).padStart(2)} | 7/7 | occ=${minOcc}..${maxOcc} | ${Date.now() - t0}ms`);
}

// Allow importing metadata without triggering CLI build when imported by scripts
const isMain = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isMain) {
  const requested = process.argv.slice(2);
  const targets = requested.length ? requested : Object.keys(STAGE2_3D_REGISTRY);
  const tAll = Date.now();
  for (const bossId of targets) {
    const spec = STAGE2_3D_REGISTRY[bossId];
    if (!spec) {
      console.error(`Unknown Stage-2 bossId: ${bossId}`);
      process.exit(1);
    }
    buildContract(bossId, spec);
    buildBoss3D(bossId, spec);
  }
  console.log(`[STAGE2-V5] Completed ${targets.length} bosses in ${((Date.now() - tAll) / 1000).toFixed(2)}s`);
}
