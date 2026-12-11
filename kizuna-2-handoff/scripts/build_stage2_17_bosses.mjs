#!/usr/bin/env node
/**
 * KIZUNA STAGE-2 17-BOSS 3D-TO-ASCII BAKER & EXCEL CONTRACT GENERATOR
 *
 * CWD-independent (uses import.meta.url). Enforces assertRigFinite on every rig & frame.
 * Generates:
 *   - models/export/<bossId>_neutral_body_v1_runtime.json (128x74, 8 directions)
 *   - models/export/<bossId>_attack_calibration_runtime.json
 *   - models/export/<bossId>_attack_dir_<DIR>.json (232x144 unclipped, 7 attacks x 16 unique frames)
 *   - pipeline/<bossId>_7_attacks_contracts.json (strictly synced to kizuna_bosses_27_rows Excel authority,
 *     explicitly marking blank spreadsheet slots as EXCEL_SLOT_TBD placeholder stubs)
 * Mirrors all outputs to both kizuna-2-handoff/ and workspace root.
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

const ATTACK_TITLES = {
  hollowwarden: [
    'EXCEL_SLOT_TBD (Attack 1)', 'EXCEL_SLOT_TBD (Attack 2)', 'EXCEL_SLOT_TBD (Attack 3)',
    'EXCEL_SLOT_TBD (Attack 4)', 'EXCEL_SLOT_TBD (Signature 1)', 'EXCEL_SLOT_TBD (Signature 5)', 'EXCEL_SLOT_TBD (OHK)'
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
    '30s Dug Pitfall Trap', 'Shattering Snake Jar Swarm', 'EXCEL_SLOT_TBD (Signature 5)', 'Frontier Revolver Snipe (OHK)'
  ],
  sora: [
    'Keyblade Slide Dash', 'Boomerang Keysword Throw', 'Triple Energy Particle Shot',
    '4-Chain Keyblade Flurry', 'Crimson Key Meteor Cast', 'Lightning Spark Ground Circle', 'Black Heart Chest Pulse (OHK)'
  ],
  pip: [
    '10s Orbiting Spheres (Chained: Fire)', 'Duo Charge / Chain Swing', '200px Outer Orbit Shatter',
    '2 Static Mirror Images (10s)', '15s Duo Chain Link w/ Pop', '6s Mirrored Boss Summon', '5s Bright Pulse Nova (OHK)'
  ],
  pop: [
    '10s Orbiting Shards (Chained: Burst)', 'Chain-Swing Pip Ball Attack', '75px Outer Shard Orbit Burst',
    '2 Static Mirror Images (10s)', '15s Duo Chain Link w/ Pip', '6s Mirrored Boss Summon', '5s Bright Pulse Nova (OHK)'
  ],
  porkking: [
    'EXCEL_SLOT_TBD (Attack 1)', 'EXCEL_SLOT_TBD (Attack 2)', 'EXCEL_SLOT_TBD (Attack 3)',
    'EXCEL_SLOT_TBD (Attack 4)', 'EXCEL_SLOT_TBD (Signature 1)', 'EXCEL_SLOT_TBD (Signature 5)', 'EXCEL_SLOT_TBD (OHK)'
  ]
};

function writeMirroredJson(filename, dirA, dirB, data, pretty = false) {
  fs.mkdirSync(dirA, { recursive: true });
  fs.mkdirSync(dirB, { recursive: true });
  const str = pretty ? JSON.stringify(data, null, 2) : JSON.stringify(data);
  fs.writeFileSync(path.join(dirA, filename), str);
  fs.writeFileSync(path.join(dirB, filename), str);
}

const ATTACK_RULE_OVERRIDES = {
  honeybear: {
    A01: 'Dashes forward wielding his right-hand Honeypot Hammer and performs 3 sweeping melee hammer swipes across the dash corridor.',
    A02: 'Pulls his spare honey pot from his belt/back and bowls/rolls it down a straight lane like a bowling ball (impact damage + knockback).',
    A03: 'Right-hand Honeypot Hammer ignites with yellow honey energy; cleave hit applies Honeyed Slow + 25% damage over 2.0s.',
    A04: 'Throws honey into a smaller wide 5.0s slowing nova puddle around Honey Bear; stepping into it spawns an interactive 3-bee triangle swarm (1 hit to kill each bee, slow chase + collision damage).',
    A05: 'Telegraphed overhead honey pot throw onto target AoE; splatters a 5.0s slowing puddle and spawns an interactive 3-bee triangle swarm chasing for 5.0s (1 hit to kill each bee, consistent with Attack 4).',
    A06: 'Drums belly to unleash a low-damage slowing shockwave around Honey Bear plus 3 randomized slowing shockwave circles across the arena.',
    A07: 'Draws sealed envelope and cries "This is for Christopher Robin!" before launching the fatal high-speed OHK letter.'
  }
};

function buildContract(bossId, spec) {
  const rowNum = EXCEL_ROW_MAP[bossId];
  const excelRow = EXCEL_ROWS.find((r) => r.row === rowNum) || { raw_name: spec.displayName, filled_slots: 0, attacks: {} };
  const stubSet = new Set(spec.stubAttacks || []);
  const titles = ATTACK_TITLES[bossId] || ATK_IDS;
  const overrides = ATTACK_RULE_OVERRIDES[bossId] || {};

  const attacks = ATK_IDS.map((atkId, idx) => {
    const excelKey = EXCEL_KEYS[idx];
    const rawRule = overrides[atkId] || excelRow.attacks?.[excelKey] || null;
    const isStub = stubSet.has(atkId) || !rawRule;
    return {
      attack_id: atkId,
      slot: String(idx + 1),
      name: titles[idx] || `${atkId}`,
      category: idx === 6 ? 'OHK' : (idx >= 4 ? 'SIGNATURE' : 'PRIMARY'),
      status: isStub ? 'EXCEL_SLOT_TBD' : 'COLD_REVIEW_READY',
      is_placeholder_stub: isStub,
      spreadsheet_column: excelKey,
      spreadsheet_rule: rawRule || 'Blank in Excel spreadsheet — placeholder stub awaiting creator move design.'
    };
  });

  const contract = {
    schema_version: '4.0.0-kizuna-stage2-7-attack-contracts',
    boss_id: bossId,
    display_name: spec.displayName,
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
    body_authority_version: 'STAGE2_17BOSS_3D_V2_BESPOKE',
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

  const stubSet = new Set(spec.stubAttacks || []);
  let minOcc = Infinity;
  let maxOcc = 0;

  for (const dirSpec of DIRS_8_SPEC) {
    const attackBodyCycles = {};
    // Pre-bake one 4-frame idle breathing stub cycle per direction if needed
    let stubFramesCache = null;

    for (const atkId of ATK_IDS) {
      const isStub = stubSet.has(atkId);
      if (isStub) {
        if (!stubFramesCache) {
          const base4 = [];
          for (let k = 0; k < 4; k++) {
            const fSample = k * 4;
            spec.applyPose(rig, atkId, fSample);
            assertRigFinite(rig, `${bossId}_${dirSpec.code}_STUB_F${fSample}`);
            rig.rootGroup.rotation.y = dirSpec.yaw;
            const { packed } = rasterizeRigToAscii128(rig.rootGroup, atkCam, { cols: ATK_COLS, rows: ATK_ROWS });
            const sockets = sampleRigSockets(rig, atkCam, { cols: ATK_COLS, rows: ATK_ROWS });
            if (packed.occupied < minOcc) minOcc = packed.occupied;
            if (packed.occupied > maxOcc) maxOcc = packed.occupied;
            base4.push({ packed, sockets });
          }
          stubFramesCache = Array.from({ length: 16 }, (_, f) => {
            const pick = base4[Math.floor(f / 4) % 4];
            return {
              frame_idx: f,
              stage: STAGES_16[f],
              is_placeholder_stub: true,
              ascii: {
                cols: pick.packed.cols,
                rows: pick.packed.rows,
                body: { g: pick.packed.g, p: pick.packed.p, ci: pick.packed.ci, occupied: pick.packed.occupied }
              },
              sockets: pick.sockets
            };
          });
        }
        attackBodyCycles[atkId] = { attack_id: atkId, is_placeholder_stub: true, frames: stubFramesCache };
        continue;
      }

      // Active Excel attack: bake all 16 unique frames for full fluid 16-frame 232x144 silhouette motion!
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
      body_authority_version: 'STAGE2_17BOSS_3D_V2_BESPOKE',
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
    body_authority_version: 'STAGE2_17BOSS_3D_V2_BESPOKE',
    grid_dimensions: [ATK_COLS, ATK_ROWS],
    visual_centerline: atkCenterline,
    excel_filled_slots: spec.excelFilled,
    stub_attacks: spec.stubAttacks || [],
    occupied_range: [minOcc, maxOcc],
    part_objects_count: partManifest.length
  };
  writeMirroredJson(`${bossId}_attack_calibration_runtime.json`, HANDOFF_EXPORT_DIR, ROOT_EXPORT_DIR, calibDoc);

  console.log(`[STAGE2] Built ${bossId.padEnd(13)} | parts=${String(partManifest.length).padStart(2)} | excel=${spec.excelFilled}/7 | occ=${minOcc}..${maxOcc} | ${Date.now() - t0}ms`);
}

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
console.log(`[STAGE2] Completed ${targets.length} bosses in ${((Date.now() - tAll) / 1000).toFixed(2)}s`);
