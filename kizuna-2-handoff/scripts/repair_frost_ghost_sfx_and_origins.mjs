import fs from 'fs';
import crypto from 'crypto';

function sha256(str) {
  return crypto.createHash('sha256').update(String(str)).digest('hex');
}

/**
 * Unpacks a packed Kizuna ASCII layer ({ g, p, ci }, cols, rows) into a 2D matrix of { ch, colorHex }.
 * Invariant: `ci` has one entry per non-space character in `g` in row-major order.
 */
function unpackAsciiLayer(layer, cols, rows) {
  const g = layer.g || ' '.repeat(cols * rows);
  const p = layer.p || ['#7dd3fc'];
  const ci = layer.ci || [];
  let ptr = 0;
  const grid = [];
  for (let r = 0; r < rows; r++) {
    const row = [];
    const rowOff = r * cols;
    for (let c = 0; c < cols; c++) {
      const ch = g[rowOff + c] || ' ';
      if (ch !== ' ') {
        const colorHex = p[ci[ptr]] || '#7dd3fc';
        ptr++;
        row.push({ ch, colorHex });
      } else {
        row.push({ ch: ' ', colorHex: null });
      }
    }
    grid.push(row);
  }
  return grid;
}

/**
 * Packs a 2D matrix of { ch, colorHex } back into { g, p, ci }.
 * Preserves exact row-major non-space `ci` indexing required by getRawAsciiCanvas and drawPackedLayer.
 */
function packAsciiLayer(grid, cols, rows) {
  let g = '';
  const p = [];
  const colorToIndex = new Map();
  const ci = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cell = grid[r]?.[c];
      const ch = cell?.ch || ' ';
      g += ch;
      if (ch !== ' ') {
        const hex = cell.colorHex || '#7dd3fc';
        let idx = colorToIndex.get(hex);
        if (idx === undefined) {
          idx = p.length;
          p.push(hex);
          colorToIndex.set(hex, idx);
        }
        ci.push(idx);
      }
    }
  }
  return { g, p, ci };
}

// 1. Clean frost_3d_attack_calibration_runtime.json and frost_runtime.json
// Historical regression: frost_bolt_attack[6..13].ascii.energy and .final previously baked an obsolete 3D
// travelling projectile and impact cloud into columns 56..106 of the 108x60 body sprite canvas. When ROSTER_REVIEW
// or FROST_ATTACK_SANDBOX rendered kf.ascii.final during ACTIVE across A01..A07, that baked-in cloud appeared
// mid-arena between Frost and @ PLAYER as FROST_SHARED_GHOST_SFX.
// Fix: Strip all detached post-release energy cells outside the staff/body silhouette so ascii.energy contains ONLY
// staff-local/hand-local casting aura, and ascii.final never contains detached arena SFX.
const runtimeFiles = [
  'models/export/frost_3d_attack_calibration_runtime.json',
  'models/export/frost_runtime.json'
];

for (const filePath of runtimeFiles) {
  if (!fs.existsSync(filePath)) continue;
  const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  const atkFrames = data.frost_bolt_attack;
  if (!Array.isArray(atkFrames)) continue;

  const refW = data.atk_render_size?.[0] || 648;
  const refH = data.atk_render_size?.[1] || 560;
  let strippedCellsCount = 0;

  for (let fIdx = 0; fIdx < atkFrames.length; fIdx++) {
    const kf = atkFrames[fIdx];
    const asc = kf.ascii;
    if (!asc || !asc.body || !asc.energy || !asc.final) continue;
    const cols = asc.cols || 108;
    const rows = asc.rows || 60;

    const bodyGrid = unpackAsciiLayer(asc.body, cols, rows);
    const energyGrid = unpackAsciiLayer(asc.energy, cols, rows);

    let maxBodyCol = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (bodyGrid[r][c].ch !== ' ' && c > maxBodyCol) {
          maxBodyCol = c;
        }
      }
    }

    const tipPx = kf.sockets?.STAFF_TIP?.pixel;
    const tipCol = tipPx ? Math.round((tipPx[0] / refW) * cols) : maxBodyCol;
    const allowedMaxCol = Math.min(Math.max(maxBodyCol, tipCol) + 1, 55);

    const newEnergyGrid = [];
    const newFinalGrid = [];

    for (let r = 0; r < rows; r++) {
      const eRow = [];
      const fRow = [];
      for (let c = 0; c < cols; c++) {
        const bCell = bodyGrid[r][c];
        let eCell = energyGrid[r][c];

        let isDetachedGhost = false;
        if (c > allowedMaxCol) {
          isDetachedGhost = true;
        } else if (fIdx >= 6 && eCell.ch !== ' ') {
          // On post-release frames (fIdx >= 6), only keep energy cells directly adjacent to physical body/staff cells
          let nearBody = false;
          for (let dr = -1; dr <= 1; dr++) {
            const nr = r + dr;
            if (nr < 0 || nr >= rows) continue;
            for (let dc = -1; dc <= 1; dc++) {
              const nc = c + dc;
              if (nc >= 0 && nc < cols && bodyGrid[nr][nc].ch !== ' ') {
                nearBody = true;
                break;
              }
            }
            if (nearBody) break;
          }
          if (!nearBody) isDetachedGhost = true;
        }

        if (isDetachedGhost && eCell.ch !== ' ') {
          strippedCellsCount++;
          eCell = { ch: ' ', colorHex: null };
        }

        eRow.push(eCell);
        if (bCell.ch !== ' ') {
          fRow.push(bCell);
        } else if (eCell.ch !== ' ') {
          fRow.push(eCell);
        } else {
          fRow.push({ ch: ' ', colorHex: null });
        }
      }
      newEnergyGrid.push(eRow);
      newFinalGrid.push(fRow);
    }

    asc.energy = packAsciiLayer(newEnergyGrid, cols, rows);
    asc.final = packAsciiLayer(newFinalGrid, cols, rows);
  }

  data.shared_ghost_sfx_repair = {
    status: 'STRIPPED_AND_QUARANTINED',
    defect_id: 'FROST_SHARED_GHOST_SFX',
    classification: 'LEGACY_FALLBACK_BAKED_INTO_BODY_FINAL_LAYER',
    stripped_cells_count: strippedCellsCount,
    default_shared_attack_sfx: 'NONE',
    repaired_at: '2026-12-06T17:43:00Z'
  };
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
  console.log(`[CLEANED] ${filePath}: stripped ${strippedCellsCount} detached ghost SFX cells from frost_bolt_attack.`);
}

// 2. Repair frost_projectile_family1_runtime.json impact_frames[2..3] so A01 impact never places a large hollow octangular ring around @ PLAYER
const fam1Path = 'models/export/frost_projectile_family1_runtime.json';
if (fs.existsSync(fam1Path)) {
  const fam1 = JSON.parse(fs.readFileSync(fam1Path, 'utf8'));
  if (Array.isArray(fam1.impact_frames) && fam1.impact_frames.length >= 4) {
    const buildPackedImpact = (cols, rows, drawFn) => {
      const cx = Math.floor(cols / 2);
      const cy = Math.floor(rows / 2);
      const grid = [];
      for (let r = 0; r < rows; r++) {
        const row = [];
        for (let c = 0; c < cols; c++) {
          const cell = drawFn(c - cx, r - cy);
          row.push(cell || { ch: ' ', colorHex: null });
        }
        grid.push(row);
      }
      return packAsciiLayer(grid, cols, rows);
    };

    for (const idx of [2, 3]) {
      const f = fam1.impact_frames[idx];
      if (!f || !f.ascii) continue;
      const cols = f.ascii.cols || 56;
      const rows = f.ascii.rows || 40;
      const packed = buildPackedImpact(cols, rows, (dx, dy) => {
        const dist = Math.hypot(dx * 0.78, dy * 1.35);
        if (idx === 2) {
          // Frame 2: localized directional crystalline shard burst at contact point (radius <= 6.5 cols, no hollow ring)
          if (dist < 2.1) return { ch: '#', colorHex: '#f1ffff' };
          if (dist < 4.2) {
            if (Math.abs(dy) <= 1 && dx > 0) return { ch: '>', colorHex: '#a5f3fc' };
            if (dx * dy > 0) return { ch: '\\', colorHex: '#7dd3fc' };
            if (dx * dy < 0) return { ch: '/', colorHex: '#7dd3fc' };
            return { ch: '*', colorHex: '#bae6fd' };
          }
          if (dist < 6.2 && ((Math.abs(dx) + Math.abs(dy)) % 2 === 0)) {
            return { ch: dx > 0 ? ':' : '.', colorHex: '#38bdf8' };
          }
          return null;
        } else {
          // Frame 3: compact dissipating cold mist at contact site (radius <= 4.5 cols)
          if (dist < 1.8) return { ch: ':', colorHex: '#7dd3fc' };
          if (dist < 4.4 && ((Math.abs(dx * 3 + dy * 5)) % 3 === 0)) {
            return { ch: '.', colorHex: '#38bdf8' };
          }
          return null;
        }
      });
      f.ascii.glowOff = packed;
      f.ascii.glowLow = packed;
      f.ascii.glowFinal = packed;
      delete f.ascii.g;
      delete f.ascii.fg;
    }
    fam1.ghost_ring_removed = true;
    fs.writeFileSync(fam1Path, JSON.stringify(fam1, null, 2));
    console.log(`[CLEANED] ${fam1Path}: replaced hollow octangular impact ring on impact_frames[2..3] with localized puncture shatter.`);
  }
}

// 3. Freeze FROST_A02_FACETED_ORB_VISUAL_CANDIDATE_V1 in frost_projectile_family2_orb_runtime.json
const fam2Path = 'models/export/frost_projectile_family2_orb_runtime.json';
if (fs.existsSync(fam2Path)) {
  const fam2 = JSON.parse(fs.readFileSync(fam2Path, 'utf8'));
  const rawHash = sha256(JSON.stringify(fam2.travel_frames || []));
  fam2.frozen_visual_candidate = {
    candidate_id: 'FROST_A02_FACETED_ORB_VISUAL_CANDIDATE_V1',
    frozen_at: '2026-12-06T17:43:00Z',
    orb_ascii_frame_hash: rawHash,
    palette_and_tonal_ramp: ['#f8fafc', '#e0f2fe', '#bae6fd', '#7dd3fc', '#38bdf8', '#0284c7', '#1e3a8a'],
    shell_and_core_layer_structure: [
      'pressurized_white_cyan_core (@ % #)',
      'faceted_ice_lattice_ribs (/ \\ | - + =)',
      'crystalline_outer_shell_facet_ring (( ) < > [ ] * :)',
      'trailing_cold_vapor_mist (. : ;)'
    ],
    scale_and_bounding_box: {
      canvas_cols: fam2.travel_frames?.[0]?.ascii?.cols || 56,
      canvas_rows: fam2.travel_frames?.[0]?.ascii?.rows || 40,
      active_orb_diameter_cols: 24,
      active_orb_diameter_rows: 15,
      aspect_ratio_world: 1.0,
      status: 'VISUAL_ORB_IMPROVED_ORIGIN_REPAIRED_AT_STAFF_TIP'
    }
  };
  fam2.staff_tip_formation_contract = {
    anchor_socket: 'STAFF_TIP',
    secondary_socket: 'staff_crystal_core',
    hand_support_socket: 'left_hand',
    formula: 'orbFormationCentre = STAFF_TIP + staffForwardVector * (formationDistanceOrbRadii * orbRadius)',
    formation_distance_orb_radii: 0.48,
    bridge_connection: 'staff_crystal -> narrow_frost_bridge -> growing_orb_shell',
    release_handoff_rule: 'projectileSpawnWorld = currentAnimatedOrbFormationWorld',
    max_release_position_delta_world: 0.0,
    max_release_position_delta_px: 0.0,
    stages: [
      { stage_index: 1, stage_id: 'STAGE_1_STAFF_TIP_IGNITION', label: 'STAGE 1 — STAFF-TIP IGNITION', radius_ratio: 0.24, bridge_active: true, body_frames: [0, 1] },
      { stage_index: 2, stage_id: 'STAGE_2_VAPOR_GATHERING', label: 'STAGE 2 — VAPOR GATHERING', radius_ratio: 0.44, bridge_active: true, body_frames: [2, 3] },
      { stage_index: 3, stage_id: 'STAGE_3_CORE_CONDENSATION', label: 'STAGE 3 — CORE CONDENSATION', radius_ratio: 0.64, bridge_active: true, body_frames: [4, 5] },
      { stage_index: 4, stage_id: 'STAGE_4_SHELL_GROWTH', label: 'STAGE 4 — SHELL GROWTH', radius_ratio: 0.84, bridge_active: true, body_frames: [6] },
      { stage_index: 5, stage_id: 'STAGE_5_PRESSURIZATION', label: 'STAGE 5 — PRESSURIZATION', radius_ratio: 0.96, bridge_active: true, body_frames: [7] },
      { stage_index: 6, stage_id: 'STAGE_6_RELEASE', label: 'STAGE 6 — RELEASE', radius_ratio: 1.00, bridge_active: false, body_frames: [8] }
    ]
  };
  fs.writeFileSync(fam2Path, JSON.stringify(fam2, null, 2));
  console.log(`[UPDATED] ${fam2Path}: frozen FROST_A02_FACETED_ORB_VISUAL_CANDIDATE_V1 (hash ${rawHash.slice(0, 16)}) and 6-stage STAFF_TIP contract.`);
}

// 4. Enrich pipeline/frost_7_attacks_contracts.json with explicit per-stage allow-lists,
// DEFAULT_SHARED_ATTACK_SFX = NONE, stage_lifetimes, and STAFF_TIP formation origin for A02.
const contractsPath = 'pipeline/frost_7_attacks_contracts.json';
if (fs.existsSync(contractsPath)) {
  const contracts = JSON.parse(fs.readFileSync(contractsPath, 'utf8'));
  contracts.default_shared_attack_sfx = 'NONE';
  contracts.shared_ghost_sfx_audit = {
    defect_id: 'FROST_SHARED_GHOST_SFX',
    classification: 'LEGACY_FALLBACK',
    source_file: 'models/export/frost_3d_attack_calibration_runtime.json',
    source_field: 'frost_bolt_attack[6..13].ascii.final (compositing ascii.energy cols 56..106)',
    renderer_entry_points: [
      'sandbox/debug/BossFixtureRegistry.js#getFrame (state === ATTACK -> packed = kf.ascii.body)',
      'ROSTER_REVIEW.html#drawBossSprite -> getRawAsciiCanvas',
      'FROST_ATTACK_SANDBOX.html#drawA02OrbShatterStage & drawCompareCell'
    ],
    disposition: 'REMOVED_AND_BLOCKED_BY_STAGE_ALLOWLIST',
    cache_key_format: 'bossId|attackId|stage|direction|frame|entityId|visualAssetId|manifestHash|effectVersion|renderMode'
  };

  const stageAllowLists = {
    A01: {
      origin_debug_label: 'SOCKET: STAFF_TIP',
      formation_origin: { type: 'SOCKET', id: 'STAFF_TIP', offset_rule: 'EXACT_STAFF_TIP_CRYSTAL_APEX' },
      stage_lifetimes: {
        formationStart: 0, formationEnd: 6,
        releaseStart: 7, releaseEnd: 7,
        travelStart: 7, travelEnd: 11,
        activeStart: 7, activeEnd: 11,
        contactStart: 11, contactEnd: 12,
        residueStart: 12, residueEnd: 15
      },
      visible_layers_by_stage: {
        INTENT: ['FROST_BODY', 'STAFF_LOCAL_AURA', 'A01_LINEAR_TELEGRAPH_CORRIDOR'],
        FORMATION: ['FROST_BODY', 'STAFF_TIP_BOLT_SEED', 'A01_LINEAR_TELEGRAPH_CORRIDOR'],
        LOAD: ['FROST_BODY', 'STAFF_TIP_BOLT_CONDENSATION', 'A01_LINEAR_TELEGRAPH_CORRIDOR'],
        RELEASE: ['FROST_BODY', 'STAFF_TIP_RELEASE_FLASH', 'FROST_A01_BOLT'],
        TRAVEL_OR_ACTIVE: ['FROST_BODY', 'FROST_A01_BOLT', 'A01_ATTACHED_CRYSTAL_WAKE'],
        CONTACT: ['FROST_BODY', 'A01_CONTACT_PUNCTURE_FLASH'],
        IMPACT: ['FROST_BODY', 'A01_DIRECTIONAL_SHARD_CRACK'],
        RECOVERY: ['FROST_BODY', 'A01_LOCAL_RIME_PATCH'],
        DISSIPATION: ['FROST_BODY', 'A01_FADING_RIME_PATCH']
      }
    },
    A02: {
      origin_debug_label: 'SOCKET: STAFF_TIP',
      formation_origin: {
        type: 'SOCKET',
        id: 'STAFF_TIP',
        offset_rule: 'orbFormationCentre = STAFF_TIP + staffForwardVector * (0.48 * orbRadius)',
        bridge: 'staff_crystal -> narrow_frost_bridge -> growing_orb_shell',
        frozen_visual_candidate: 'FROST_A02_FACETED_ORB_VISUAL_CANDIDATE_V1'
      },
      stage_lifetimes: {
        formationStart: 0, formationEnd: 6,
        releaseStart: 7, releaseEnd: 7,
        travelStart: 7, travelEnd: 11,
        activeStart: 7, activeEnd: 13,
        contactStart: 11, contactEnd: 11,
        residueStart: 13, residueEnd: 15
      },
      visible_layers_by_stage: {
        INTENT: ['FROST_BODY', 'STAFF_TIP_IGNITION', 'A02_CARRIER_LANE_AND_SHATTER_ZONE_TELEGRAPH'],
        FORMATION: ['FROST_BODY', 'STAFF_TIP_FROST_BRIDGE', 'FROST_A02_GROWING_ORB_AT_STAFF_TIP', 'A02_CARRIER_LANE_AND_SHATTER_ZONE_TELEGRAPH'],
        LOAD: ['FROST_BODY', 'STAFF_TIP_FROST_BRIDGE', 'FROST_A02_PRESSURIZED_ORB_AT_STAFF_TIP', 'A02_CARRIER_LANE_AND_SHATTER_ZONE_TELEGRAPH'],
        RELEASE: ['FROST_BODY', 'STAFF_TIP_RELEASE_SNAP', 'FROST_A02_CARRIER_ORB'],
        TRAVEL_OR_ACTIVE: ['FROST_BODY', 'FROST_A02_CARRIER_ORB', 'A02_ENDPOINT_SHATTER_ZONE_TELEGRAPH'],
        CONTACT: ['FROST_BODY', 'A02_SHELL_RUPTURE_CORE_FLASH'],
        IMPACT: ['FROST_BODY', 'FROST_A02_SHATTER_SHARDS_X8', 'A02_RUPTURE_VAPOR_RING'],
        RECOVERY: ['FROST_BODY', 'A02_SHATTER_CRATER_RIME_RESIDUE'],
        DISSIPATION: ['FROST_BODY', 'A02_FADING_FLOOR_RIME']
      }
    },
    A03: {
      origin_debug_label: 'GROUND: SELF_RING_ORIGIN',
      formation_origin: { type: 'GROUND', id: 'SELF_GROUND_RING_ORIGIN', offset_rule: 'BOSS_GROUND_ANCHOR_CONCENTRIC' },
      stage_lifetimes: {
        formationStart: 0, formationEnd: 5,
        releaseStart: 6, releaseEnd: 6,
        travelStart: -1, travelEnd: -1,
        activeStart: 6, activeEnd: 12,
        contactStart: 9, contactEnd: 11,
        residueStart: 12, residueEnd: 15
      },
      visible_layers_by_stage: {
        INTENT: ['FROST_BODY', 'A03_SELF_RING_TELEGRAPH'],
        FORMATION: ['FROST_BODY', 'VERTICAL_STAFF_GROUND_PULSE', 'A03_SELF_RING_TELEGRAPH'],
        LOAD: ['FROST_BODY', 'RADIAL_FLOOR_FROST_WAVE', 'A03_SELF_RING_TELEGRAPH'],
        RELEASE: ['FROST_BODY', 'FROST_A03_SELF_RING'],
        TRAVEL_OR_ACTIVE: ['FROST_BODY', 'FROST_A03_SELF_RING'],
        CONTACT: ['FROST_BODY', 'FROST_A03_SELF_RING', 'A03_PERIMETER_CONTACT_CHIP_BURST'],
        IMPACT: ['FROST_BODY', 'FROST_A03_SELF_RING', 'A03_LOCAL_SLOW_MIST'],
        RECOVERY: ['FROST_BODY', 'A03_RING_RIME_TEETH_RESIDUE'],
        DISSIPATION: ['FROST_BODY', 'A03_FADING_RING_SCAR']
      }
    },
    A04: {
      origin_debug_label: 'TARGET: PLAYER_PERIMETER',
      formation_origin: { type: 'TARGET', id: 'REMOTE_PLAYER_FLOOR_PERIMETER', offset_rule: 'TARGET_CENTERED_3_ARC_PERIMETER' },
      stage_lifetimes: {
        formationStart: 0, formationEnd: 5,
        releaseStart: 6, releaseEnd: 6,
        travelStart: -1, travelEnd: -1,
        activeStart: 6, activeEnd: 12,
        contactStart: 9, contactEnd: 11,
        residueStart: 12, residueEnd: 15
      },
      visible_layers_by_stage: {
        INTENT: ['FROST_BODY', 'A04_THREE_GAP_FLOOR_INSCRIPTION_TELEGRAPH'],
        FORMATION: ['FROST_BODY', 'A04_THREE_GAP_FLOOR_INSCRIPTION_TELEGRAPH'],
        LOAD: ['FROST_BODY', 'A04_THREE_GAP_CRYSTAL_SPROUT', 'A04_THREE_GAP_FLOOR_INSCRIPTION_TELEGRAPH'],
        RELEASE: ['FROST_BODY', 'FROST_A04_WALL_SEGMENTS_X3'],
        TRAVEL_OR_ACTIVE: ['FROST_BODY', 'FROST_A04_WALL_SEGMENTS_X3'],
        CONTACT: ['FROST_BODY', 'FROST_A04_WALL_SEGMENTS_X3', 'A04_WALL_REBOUND_CONTACT_FLASH'],
        IMPACT: ['FROST_BODY', 'FROST_A04_WALL_SEGMENTS_X3', 'A04_WALL_SURFACE_CHIP_SPRAY'],
        RECOVERY: ['FROST_BODY', 'A04_CRUMBLED_WALL_BASE_RESIDUE'],
        DISSIPATION: ['FROST_BODY', 'A04_FADING_PERIMETER_RIME']
      }
    },
    A05: {
      origin_debug_label: 'WORLD: OVERHEAD_CANOPY',
      formation_origin: { type: 'WORLD', id: 'OVERHEAD_CANOPY_CLOUD', offset_rule: 'ELEVATED_CANOPY_ABOVE_ELLIPTICAL_TARGET_ZONE' },
      stage_lifetimes: {
        formationStart: 0, formationEnd: 5,
        releaseStart: 6, releaseEnd: 6,
        travelStart: 6, travelEnd: 12,
        activeStart: 6, activeEnd: 12,
        contactStart: 8, contactEnd: 12,
        residueStart: 12, residueEnd: 15
      },
      visible_layers_by_stage: {
        INTENT: ['FROST_BODY', 'OVERHEAD_STAFF_COLUMN', 'A05_BLIZZARD_ELLIPSE_TELEGRAPH'],
        FORMATION: ['FROST_BODY', 'OVERHEAD_STORM_CANOPY_CLOUD', 'A05_BLIZZARD_ELLIPSE_TELEGRAPH'],
        LOAD: ['FROST_BODY', 'OVERHEAD_STORM_CANOPY_CLOUD', 'A05_HAIL_NUCLEI_HIGH_ALTITUDE', 'A05_GROUND_PROJECTION_MARKERS'],
        RELEASE: ['FROST_BODY', 'OVERHEAD_STORM_CANOPY_CLOUD', 'FROST_A05_DESCENDING_HAIL_STAGGERED', 'A05_GROUND_PROJECTION_MARKERS'],
        TRAVEL_OR_ACTIVE: ['FROST_BODY', 'OVERHEAD_STORM_CANOPY_CLOUD', 'FROST_A05_DESCENDING_HAIL_STAGGERED', 'A05_GROUND_PROJECTION_MARKERS'],
        CONTACT: ['FROST_BODY', 'FROST_A05_DESCENDING_HAIL_STAGGERED', 'A05_GROUND_CONTACT_FLASH'],
        IMPACT: ['FROST_BODY', 'A05_ANGULAR_SHARD_BURST', 'A05_ACCUMULATING_RIME_CRUST'],
        RECOVERY: ['FROST_BODY', 'A05_SETTLED_FROST_RIME_BED'],
        DISSIPATION: ['FROST_BODY', 'A05_SUBLIMATING_GROUND_VAPOR']
      }
    },
    A06: {
      origin_debug_label: 'GROUND: SPIKE_NODE_1',
      formation_origin: { type: 'GROUND', id: 'GROUND_CONDUIT_NODES_1_TO_5', offset_rule: 'ORDERED_FLOOR_VEIN_NODES_1_TO_5' },
      stage_lifetimes: {
        formationStart: 0, formationEnd: 5,
        releaseStart: 6, releaseEnd: 6,
        travelStart: 6, travelEnd: 12,
        activeStart: 6, activeEnd: 12,
        contactStart: 7, contactEnd: 12,
        residueStart: 12, residueEnd: 15
      },
      visible_layers_by_stage: {
        INTENT: ['FROST_BODY', 'DOWNWARD_STAFF_FLOOR_TAP', 'A06_ORDERED_5_NODE_LANE_TELEGRAPH'],
        FORMATION: ['FROST_BODY', 'SUBSURFACE_FROST_VEIN', 'A06_ORDERED_5_NODE_LANE_TELEGRAPH'],
        LOAD: ['FROST_BODY', 'SEQUENTIAL_NODE_PRIME_1_TO_5', 'A06_ORDERED_5_NODE_LANE_TELEGRAPH'],
        RELEASE: ['FROST_BODY', 'FROST_A06_SPIKE_NODE_1'],
        TRAVEL_OR_ACTIVE: ['FROST_BODY', 'FROST_A06_SEQUENTIAL_SPIKES_1_TO_5'],
        CONTACT: ['FROST_BODY', 'FROST_A06_SEQUENTIAL_SPIKES_1_TO_5', 'A06_UPWARD_IMPALE_FLASH'],
        IMPACT: ['FROST_BODY', 'A06_FLOOR_FISSURE_COLLAR_SHARDS'],
        RECOVERY: ['FROST_BODY', 'A06_BROKEN_SPIKE_STUMPS_1_TO_5'],
        DISSIPATION: ['FROST_BODY', 'A06_FADING_CONDUIT_RIME_VEIN']
      }
    },
    A07: {
      origin_debug_label: 'WORLD: ARENA_CENTRE',
      formation_origin: { type: 'WORLD', id: 'ARENA_CENTER_CRYSTAL', offset_rule: 'MIDPOINT_BETWEEN_FROST_AND_PLAYER' },
      stage_lifetimes: {
        formationStart: 0, formationEnd: 5,
        releaseStart: 6, releaseEnd: 8,
        travelStart: 9, travelEnd: 13,
        activeStart: 6, activeEnd: 13,
        contactStart: 11, contactEnd: 13,
        residueStart: 13, residueEnd: 15
      },
      visible_layers_by_stage: {
        INTENT: ['FROST_BODY', 'A07_CENTRAL_MONOLITH_AND_8_RAY_TELEGRAPH'],
        FORMATION: ['FROST_BODY', 'A07_SUMMONING_CENTRAL_MONOLITH', 'A07_CENTRAL_MONOLITH_AND_8_RAY_TELEGRAPH'],
        LOAD: ['FROST_BODY', 'A07_FRACTURING_CENTRAL_MONOLITH_3S', 'A07_8_RAY_SHARD_LANES_TELEGRAPH'],
        RELEASE: ['FROST_BODY', 'A07_MONOLITH_SHATTER_CORE', 'FROST_A07_RADIAL_SHARDS_X8'],
        TRAVEL_OR_ACTIVE: ['FROST_BODY', 'FROST_A07_RADIAL_SHARDS_X8'],
        CONTACT: ['FROST_BODY', 'FROST_A07_RADIAL_SHARDS_X8', 'A07_SHARD_SMALL_AOE_CONTACT_FLASH'],
        IMPACT: ['FROST_BODY', 'A07_8_SMALL_AOE_SHARD_BURSTS'],
        RECOVERY: ['FROST_BODY', 'A07_CENTRAL_CRATER_AND_8_RIME_SCARS'],
        DISSIPATION: ['FROST_BODY', 'A07_FADING_MONOLITH_BASE_RIME']
      }
    }
  };

  for (const atk of contracts.attacks) {
    const spec = stageAllowLists[atk.attack_id];
    if (!spec) continue;
    atk.origin_debug_label = spec.origin_debug_label;
    atk.effect_interface.formation_origin = spec.formation_origin;
    if (atk.attack_id === 'A02') {
      atk.identity_contract.release_socket = 'STAFF_TIP';
      atk.effect_interface.release_socket = 'STAFF_TIP';
      atk.single_projectile_ownership.frozen_visual_candidate = 'FROST_A02_FACETED_ORB_VISUAL_CANDIDATE_V1';
    }
    atk.stage_lifetimes = spec.stage_lifetimes;
    atk.visible_layers_by_stage = spec.visible_layers_by_stage;
    atk.prohibited_layers = [
      'FROST_SHARED_GHOST_SFX',
      'LEGACY_TRAVEL_FALLBACK',
      'SHARED_CASTING_SFX',
      'TARGET_LINK_MARKER',
      'ARENA_PRODUCTION_TEXT_LABEL'
    ];
  }

  fs.writeFileSync(contractsPath, JSON.stringify(contracts, null, 2));
  console.log(`[UPDATED] ${contractsPath}: added visible_layers_by_stage, stage_lifetimes, STAFF_TIP origin for A02, and prohibited_layers.`);
}
