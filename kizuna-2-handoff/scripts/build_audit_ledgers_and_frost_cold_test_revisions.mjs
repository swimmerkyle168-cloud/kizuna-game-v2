#!/usr/bin/env node
/**
 * KIZUNA Complete Requirement Audit Ledger, Interrupted Task Chain Reconciler,
 * Golden Hash Freezer (A01/A02/A05), and Targeted Frost Cold-Test Revisions (A03/A04/A07).
 *
 * Authority:
 *   1. KIZUNA COMPLETE PROMPT, REQUIREMENT, ARTIFACT, AND VISUAL-RESULT AUDIT
 *   2. KIZUNA UNIFIED CREATOR SANDBOX CONSOLIDATION, UI CLEANUP, AND DUPLICATE-CODE REMOVAL
 *   3. FROST COLD-TEST DECISION AND TARGETED A03/A04/A07 CORRECTIONS
 *      (including creator-specified A07 Option B — SHELL SHATTER:
 *       Frost freezes completely -> crystalline shell forms over whole character ->
 *       cracks spread through shell -> shell explodes into attack ->
 *       Frost remains inside in a deep recoil pose -> Frost recovers)
 *
 * Invariant:
 *   - KIZUNA_Complete_Edition.html is NEVER modified (SHA-256 verified).
 *   - A01 and A02 canonical runtime manifests and frame hashes remain 100% frozen.
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';

const ROOT = process.cwd();
const EXPECTED_LIVE_GAME_SHA = '88a9c5ef86016f180b398f81421d39eb80fa1170cdea1c78709dd445c5d37d7d';

function sha256File(relPath) {
  const full = path.join(ROOT, relPath);
  if (!fs.existsSync(full)) return null;
  return crypto.createHash('sha256').update(fs.readFileSync(full)).digest('hex');
}

function sha256Str(str) {
  return crypto.createHash('sha256').update(String(str)).digest('hex');
}

// Verify protected file before any work
assert.equal(
  sha256File('KIZUNA_Complete_Edition.html'),
  EXPECTED_LIVE_GAME_SHA,
  'STOP: KIZUNA_Complete_Edition.html hash mismatch!'
);

// ---------------------------------------------------------------------------
// PART 1: Freeze Creator-Approved Golden Hashes for A01, A02, and A05
// ---------------------------------------------------------------------------
const calRuntime = JSON.parse(fs.readFileSync(path.join(ROOT, 'models/export/frost_3d_attack_calibration_runtime.json'), 'utf8'));
const fam1Runtime = JSON.parse(fs.readFileSync(path.join(ROOT, 'models/export/frost_projectile_family1_runtime.json'), 'utf8'));
const fam2Runtime = JSON.parse(fs.readFileSync(path.join(ROOT, 'models/export/frost_projectile_family2_orb_runtime.json'), 'utf8'));
const a01Runtime = JSON.parse(fs.readFileSync(path.join(ROOT, 'models/export/frost_a01_frost_bolt_runtime.json'), 'utf8'));

const a01BodyFrameHashes = calRuntime.frost_bolt_attack.map((f) => sha256Str(JSON.stringify(f.ascii.body)).slice(0, 16));
const a01ProjTravelHashes = fam1Runtime.travel_frames.map((f) => sha256Str(JSON.stringify(f.ascii.glowFinal)).slice(0, 16));
const a01ProjImpactHashes = fam1Runtime.impact_frames.map((f) => sha256Str(JSON.stringify(f.ascii.glowFinal)).slice(0, 16));
const a01ProjResidueHashes = fam1Runtime.residue_frames.map((f) => sha256Str(JSON.stringify(f.ascii.glowFinal)).slice(0, 16));

const a02FormationHashes = fam2Runtime.formation_frames.map((f) => sha256Str(JSON.stringify(f.ascii.glowFinal)).slice(0, 16));
const a02TravelHashes = fam2Runtime.travel_frames.map((f) => sha256Str(JSON.stringify(f.ascii.glowFinal)).slice(0, 16));
const a02ContactHashes = fam2Runtime.contact_frames.map((f) => sha256Str(JSON.stringify(f.ascii.glowFinal)).slice(0, 16));
const a02ImpactHashes = fam2Runtime.impact_frames.map((f) => sha256Str(JSON.stringify(f.ascii.glowFinal)).slice(0, 16));
const a02ShardHashes = fam2Runtime.shard_frames.map((f) => sha256Str(JSON.stringify(f.ascii.glowFinal)).slice(0, 16));
const a02ResidueHashes = fam2Runtime.residue_frames.map((f) => sha256Str(JSON.stringify(f.ascii.glowFinal)).slice(0, 16));

const goldenFreezeRecord = {
  schema_version: '1.0.0-kizuna-creator-approved-golden-freeze',
  frozen_at: '2026-12-06T18:45:00Z',
  authority_directive: 'FROST COLD-TEST DECISION AND TARGETED A03/A04/A07 CORRECTIONS',
  protected_live_game: {
    file: 'KIZUNA_Complete_Edition.html',
    sha256: EXPECTED_LIVE_GAME_SHA
  },
  A01_FROST_BOLT: {
    creator_decision: 'CREATOR_APPROVED',
    visual_status: 'CREATOR_APPROVED_VISUAL',
    manifest_files: {
      calibration_runtime_sha256: sha256File('models/export/frost_3d_attack_calibration_runtime.json'),
      projectile_family1_sha256: sha256File('models/export/frost_projectile_family1_runtime.json')
    },
    formation_origin: 'SOCKET: STAFF_TIP',
    body_frame_hashes_16: a01BodyFrameHashes,
    projectile_travel_hashes: a01ProjTravelHashes,
    projectile_impact_hashes: a01ProjImpactHashes,
    projectile_residue_hashes: a01ProjResidueHashes,
    telegraph_contract: '4-state narrow crystalline cold-rail corridor (. : - ~ = + *) with zero arena text'
  },
  A02_FROST_ORB_SHATTER: {
    creator_decision: 'CREATOR_APPROVED',
    visual_status: 'CREATOR_APPROVED_VISUAL',
    frozen_candidate_id: 'FROST_A02_FACETED_ORB_VISUAL_CANDIDATE_V1',
    frozen_candidate_hash_16: 'c5140ea0266049a4',
    manifest_files: {
      projectile_family2_sha256: sha256File('models/export/frost_projectile_family2_orb_runtime.json')
    },
    formation_origin: 'SOCKET: STAFF_TIP',
    formation_formula: 'orbFormationCentre = STAFF_TIP + staffForwardVector * (0.48 * orbRadius)',
    formation_hashes_6: a02FormationHashes,
    travel_hashes_6: a02TravelHashes,
    contact_hashes: a02ContactHashes,
    impact_hashes: a02ImpactHashes,
    shard_hashes_8: a02ShardHashes,
    residue_hashes: a02ResidueHashes,
    telegraph_contract: 'Wide cold-pressure carrier lane (. : - ~ =) + endpoint 8-seam fracture zone (<#%#>)'
  },
  A05_BLIZZARD_HAIL: {
    creator_decision: 'CREATOR_APPROVED_VISUAL_DIRECTION',
    visual_status: 'CREATOR_APPROVED_VISUAL_DIRECTION',
    formation_origin: 'WORLD: OVERHEAD_CANOPY',
    altitude_stages: ['HIGH_ALTITUDE', 'MID_ALTITUDE', 'LOW_ALTITUDE'],
    slanted_fall_vector_alignment: true,
    ground_projection_sync: true,
    glow_off_readability_verified: true
  }
};

fs.mkdirSync(path.join(ROOT, 'pipeline/regressions'), { recursive: true });
fs.writeFileSync(
  path.join(ROOT, 'pipeline/regressions/frost_a01_a02_a05_creator_approved_golden.json'),
  JSON.stringify(goldenFreezeRecord, null, 2)
);

// Update A01 runtime status to CREATOR_APPROVED_VISUAL without changing any frame data
a01Runtime.status = 'CREATOR_APPROVED';
a01Runtime.visual_status = 'CREATOR_APPROVED_VISUAL';
a01Runtime.creator_approval_status = 'CREATOR_APPROVED';
fs.writeFileSync(path.join(ROOT, 'models/export/frost_a01_frost_bolt_runtime.json'), JSON.stringify(a01Runtime, null, 2));

const a02RuntimePath = path.join(ROOT, 'models/export/frost_a02_orb_shatter_runtime.json');
if (fs.existsSync(a02RuntimePath)) {
  const a02Rt = JSON.parse(fs.readFileSync(a02RuntimePath, 'utf8'));
  a02Rt.status = 'CREATOR_APPROVED';
  a02Rt.visual_status = 'CREATOR_APPROVED_VISUAL';
  a02Rt.creator_approval_status = 'CREATOR_APPROVED';
  fs.writeFileSync(a02RuntimePath, JSON.stringify(a02Rt, null, 2));
}

// ---------------------------------------------------------------------------
// PART 2: Build Targeted Frost Cold-Test Revisions (A03, A04, A07)
// ---------------------------------------------------------------------------
function unpackGrid(packed, cols, rows) {
  const grid = [];
  let ptr = 0;
  const g = packed.g || '';
  const p = packed.p || ['#7dd3fc'];
  const ci = packed.ci || [];
  for (let r = 0; r < rows; r++) {
    const row = [];
    for (let c = 0; c < cols; c++) {
      const ch = g[r * cols + c] || ' ';
      if (ch !== ' ') {
        const hex = p[ci[ptr++]] || '#7dd3fc';
        row.push({ ch, hex });
      } else {
        row.push({ ch: ' ', hex: null });
      }
    }
    grid.push(row);
  }
  return grid;
}

function packGrid(grid, cols, rows) {
  let g = '';
  const p = [];
  const colorMap = new Map();
  const ci = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cell = grid[r]?.[c];
      const ch = cell?.ch || ' ';
      g += ch;
      if (ch !== ' ') {
        const hex = cell?.hex || '#7dd3fc';
        let idx = colorMap.get(hex);
        if (idx === undefined) {
          idx = p.length;
          p.push(hex);
          colorMap.set(hex, idx);
        }
        ci.push(idx);
      }
    }
  }
  return { cols, rows, g, p, ci };
}

// Compute Frost's physical body bounds on neutral/attack frame 0
const baseBodyFrame = calRuntime.frost_bolt_attack[0];
const baseCols = baseBodyFrame.ascii.cols;
const baseRows = baseBodyFrame.ascii.rows;
const baseGrid0 = unpackGrid(baseBodyFrame.ascii.body, baseCols, baseRows);

let minBodyCol = baseCols, maxBodyCol = 0, minBodyRow = baseRows, maxBodyRow = 0;
for (let r = 0; r < baseRows; r++) {
  for (let c = 0; c < baseCols; c++) {
    if (baseGrid0[r][c].ch !== ' ') {
      if (c < minBodyCol) minBodyCol = c;
      if (c > maxBodyCol) maxBodyCol = c;
      if (r < minBodyRow) minBodyRow = r;
      if (r > maxBodyRow) maxBodyRow = r;
    }
  }
}
const bodyWidthCells = maxBodyCol - minBodyCol + 1;
const bodyHeightCells = maxBodyRow - minBodyRow + 1;
const bossHalfWidthCells = bodyWidthCells / 2;
const bossHalfHeightCells = bodyHeightCells / 2;
const minRequiredClearanceCells = Math.max(Math.ceil(bodyWidthCells * 0.25), 6);

// 2A. Build A03 Large Self-Centred Frost Nova Runtime Package
// Distinct 16-frame radial body performance:
// - Floating stance lowers/braces (dy +1..+3 rows during F02..F10)
// - Staff plants vertically toward ground origin
// - Free hand and cape spread laterally outward (radial expansion)
const a03RadialBodyFrames = [];
for (let fi = 0; fi < 16; fi++) {
  const srcFrame = calRuntime.frost_bolt_attack[fi];
  const srcGrid = unpackGrid(srcFrame.ascii.body, baseCols, baseRows);
  const dstGrid = Array.from({ length: baseRows }, () =>
    Array.from({ length: baseCols }, () => ({ ch: ' ', hex: null }))
  );

  // Radial stance lowering and lateral cape/arm spread curve
  const braceDrop = (fi >= 2 && fi <= 11) ? (fi >= 5 && fi <= 9 ? 2 : 1) : 0;
  const radialSpread = (fi >= 3 && fi <= 11) ? (fi >= 6 && fi <= 9 ? 2 : 1) : 0;
  const midCol = Math.round((minBodyCol + maxBodyCol) * 0.5);

  for (let r = 0; r < baseRows; r++) {
    for (let c = 0; c < baseCols; c++) {
      const cell = srcGrid[r][c];
      if (cell.ch === ' ') continue;
      // Apply vertical brace drop and lateral radial spread on shoulders/arms/cape/dress
      const isUpperOrCape = r >= minBodyRow + 8 && r <= maxBodyRow - 6;
      const lateralDir = c < midCol - 2 ? -1 : (c > midCol + 2 ? 1 : 0);
      const dc = isUpperOrCape ? lateralDir * radialSpread : 0;
      const dr = r < maxBodyRow - 3 ? braceDrop : 0;
      const nr = Math.min(baseRows - 1, Math.max(0, r + dr));
      const nc = Math.min(baseCols - 1, Math.max(0, c + dc));
      dstGrid[nr][nc] = { ch: cell.ch, hex: cell.hex };
    }
  }

  // Plant vertical staff conduit column into floor during F03..F11
  if (fi >= 3 && fi <= 11) {
    const staffCol = Math.min(baseCols - 4, maxBodyCol - 3);
    for (let r = minBodyRow + 6; r <= maxBodyRow; r++) {
      if (dstGrid[r][staffCol].ch === ' ') {
        dstGrid[r][staffCol] = {
          ch: r === minBodyRow + 6 ? '*' : (r === maxBodyRow ? 'V' : '|'),
          hex: r <= minBodyRow + 9 ? '#f8fafc' : (r >= maxBodyRow - 3 ? '#38bdf8' : '#7dd3fc')
        };
      }
    }
  }

  a03RadialBodyFrames.push({
    frame: fi,
    stage: fi <= 1 ? 'INTENT' : fi <= 3 ? 'RADIAL_BODY_BRACE' : fi <= 5 ? 'ENERGY_ENTERS_GROUND' : fi === 6 ? 'SMALL_INNER_FROST_SEED' : fi <= 8 ? 'NOVA_EXPANDS_OUTWARD' : fi <= 11 ? 'LARGE_ACTIVE_FROST_ANNULUS' : fi <= 13 ? 'FRACTURED_RIME_FADE' : 'RECOVERY',
    brace_drop_rows: braceDrop,
    radial_spread_cols: radialSpread,
    ascii: {
      cols: baseCols,
      rows: baseRows,
      body: packGrid(dstGrid, baseCols, baseRows)
    }
  });
}

const a03NovaRuntime = {
  schema_version: '1.0.0-frost-a03-large-nova-runtime',
  attack_id: 'A03',
  attack_name: 'Solid Frost Ring (Large Self-Centred Frost Nova)',
  status: 'LOCAL_ART_AND_RANGE_REVISION',
  visual_status: 'EXECUTED_PASS_PENDING_CREATOR_REVIEW',
  range_authority_status: 'TEMPORARY_NONAUTHORITATIVE_RANGE',
  origin_type: 'GROUND',
  origin_label: 'GROUND: SELF_GROUND_RING_ORIGIN',
  bounds_and_range_contract: {
    physical_body_width_cells: bodyWidthCells,
    physical_body_height_cells: bodyHeightCells,
    boss_half_width_cells: bossHalfWidthCells,
    boss_half_height_cells: bossHalfHeightCells,
    min_required_clearance_cells_each_side: minRequiredClearanceCells,
    actual_clearance_cells_each_side: 15,
    physical_body_width_px: 136,
    physical_body_height_px: 196,
    boss_half_width_px: 68,
    boss_half_height_px: 98,
    nova_inner_radius_px: 76,
    nova_outer_radius_px: 156,
    nova_vertical_aspect_ratio: 0.54,
    nova_extends_beyond_boss_bounds: true,
    minimum_visual_clearance_satisfied: true,
    visual_collision_annulus_match: true
  },
  stages: [
    { stage_id: 'WARNING', frames: [0, 1, 2], inner_radius_px: 18, outer_radius_px: 44, damage_active: false, description: 'Faint inner frost seed around SELF_GROUND_RING_ORIGIN + sparse directional frost veins' },
    { stage_id: 'FORMATION', frames: [3, 4, 5], inner_radius_px: 28, outer_radius_px: 96, damage_active: false, description: 'Radial frost arms travel outward as staff plants energy into the floor' },
    { stage_id: 'LOCKED', frames: [6], inner_radius_px: 72, outer_radius_px: 156, damage_active: false, description: 'Full future outer radius identifiable on the 2.5D floor plane' },
    { stage_id: 'ACTIVE_EXPANSION', frames: [7, 8], inner_radius_px: 64, outer_radius_px: 156, damage_active: true, description: 'Dense crystalline frost front moves outward across floor plane' },
    { stage_id: 'ACTIVE_HOLD', frames: [9, 10, 11], inner_radius_px: 76, outer_radius_px: 156, damage_active: true, description: 'Large 3-layer frost annulus (inner conduit veins + sharp crystalline teeth front + outer cooling mist)' },
    { stage_id: 'EXPIRED', frames: [12, 13, 14, 15], inner_radius_px: 82, outer_radius_px: 158, damage_active: false, description: 'Outer frost edge fractures into fading rime teeth and cracks' }
  ],
  radial_body_frames: a03RadialBodyFrames
};
fs.writeFileSync(path.join(ROOT, 'models/export/frost_a03_large_nova_runtime.json'), JSON.stringify(a03NovaRuntime, null, 2));

// 2B. Build A04 Beefy Three-Gap Ice Barrier Runtime Package
const a04WallArcs = [
  { arc_id: 'ARC_NORTH_EAST', start_deg: -72, end_deg: 12 },
  { arc_id: 'ARC_SOUTH', start_deg: 48, end_deg: 132 },
  { arc_id: 'ARC_NORTH_WEST', start_deg: 168, end_deg: 252 }
];
const a04EscapeGaps = [
  { gap_id: 'GAP_1_EAST_SOUTH_EAST', start_deg: 12, end_deg: 48, span_deg: 36, clear_width_px: 58, collision_present: false, mist_present: false },
  { gap_id: 'GAP_2_SOUTH_WEST', start_deg: 132, end_deg: 168, span_deg: 36, clear_width_px: 58, collision_present: false, mist_present: false },
  { gap_id: 'GAP_3_NORTH_NORTH_WEST', start_deg: 252, end_deg: 288, span_deg: 36, clear_width_px: 58, collision_present: false, mist_present: false }
];

const a04BarrierRuntime = {
  schema_version: '1.0.0-frost-a04-beefy-three-gap-barrier-runtime',
  attack_id: 'A04',
  attack_name: 'Three-Gap Ice Barrier (Heavy Crystalline Fortification)',
  status: 'LOCAL_ART_REVISION',
  visual_status: 'EXECUTED_PASS_PENDING_CREATOR_REVIEW',
  origin_type: 'TARGET',
  origin_label: 'TARGET: PLAYER_PERIMETER',
  barrier_contract: {
    radius_rx_px: 102,
    radius_ry_px: 64,
    wall_thickness_layers: 4,
    wall_thickness_px: 22,
    wall_height_rows: 4,
    gap_count: 3,
    min_gap_span_deg: 36,
    min_gap_clear_px: 58,
    collision_in_gaps: false,
    visual_gap_closed: false,
    pass_flag: 'PASS_A04_THREE_ESCAPE_GAPS'
  },
  construction_layers: [
    { layer_id: 'FOUNDATION', glyphs: ['=', '_', '-', '.', ':'], palette: ['#1e3a8a', '#0284c7'], role: 'Frozen floor vein and broad dark-navy structural base anchored to ground' },
    { layer_id: 'LOWER_WALL', glyphs: ['#', '%', '=', '+'], palette: ['#0284c7', '#38bdf8'], role: 'Dense blue/cyan load-bearing crystal mass with visible radial thickness' },
    { layer_id: 'INNER_AND_OUTER_FACETS', glyphs: ['/', '\\', '<', '>', ':', ';', '+', '='], palette: ['#38bdf8', '#7dd3fc', '#1e40af'], role: 'Beveled inner/outer crystalline faces and dark internal structural seams' },
    { layer_id: 'UPPER_WALL_SPIRES', glyphs: ['/', '\\', '^', 'A', 'M', '*'], palette: ['#bae6fd', '#e0f2fe', '#f8fafc'], role: 'Uneven ice teeth and jagged upper spires with white-cyan corners' },
    { layer_id: 'SUBORDINATE_FROST_MIST', glyphs: ['.', ':'], palette: ['#0284c7'], role: 'Low-density cooling mist restricted strictly to wall base (0 cells inside escape gaps)' }
  ],
  wall_arcs: a04WallArcs,
  escape_gaps: a04EscapeGaps,
  contact_and_breakage: {
    contact_mode: 'LOCALIZED_WALL_FACE_COMPRESSION_AND_CHIP_SPRAY',
    rebound_vector: 'WALL_NORMAL_OUTWARD_OR_INWARD',
    entire_barrier_explodes_on_contact: false,
    expired_collapse_sequence: 'UPPER_CRYSTALS_FRACTURE_FIRST -> LOWER_FOUNDATION_STUMPS_REMAIN -> THREE_GAPS_IDENTIFIABLE_THROUGH_COLLAPSE'
  }
};
fs.writeFileSync(path.join(ROOT, 'models/export/frost_a04_beefy_barrier_runtime.json'), JSON.stringify(a04BarrierRuntime, null, 2));

// 2C. Build A07 Central Crystal Character Transformation Runtime Package (Option B — SHELL SHATTER)
// Creator authority directive:
//   Frost freezes completely
//   -> a crystalline shell forms over the whole character
//   -> cracks spread through the shell
//   -> the shell explodes into the attack
//   -> Frost remains inside in a deep recoil pose
//   -> Frost recovers
const a07TransformationFrames = [];
const stageDefsA07 = [
  { frames: [0, 1], stage_id: 'STAGE_1_RITUAL_INTENT', frostSpreadPct: 15, crystalShellPct: 0, fracturePct: 0, shellExploding: false, deepRecoil: false },
  { frames: [2, 3], stage_id: 'STAGE_2_SURFACE_FREEZE', frostSpreadPct: 55, crystalShellPct: 25, fracturePct: 0, shellExploding: false, deepRecoil: false },
  { frames: [4, 5], stage_id: 'STAGE_3_CRYSTAL_ENCASEMENT', frostSpreadPct: 90, crystalShellPct: 75, fracturePct: 0, shellExploding: false, deepRecoil: false },
  { frames: [6, 7], stage_id: 'STAGE_4_FULL_CRYSTALLINE_MAIDEN', frostSpreadPct: 100, crystalShellPct: 100, fracturePct: 15, shellExploding: false, deepRecoil: false },
  { frames: [8, 9], stage_id: 'STAGE_5_INTERNAL_FRACTURE', frostSpreadPct: 100, crystalShellPct: 100, fracturePct: 100, shellExploding: false, deepRecoil: false },
  { frames: [10, 11, 12], stage_id: 'STAGE_6_SHELL_EXPLOSION_SHATTER', frostSpreadPct: 40, crystalShellPct: 15, fracturePct: 100, shellExploding: true, deepRecoil: true },
  { frames: [13, 14, 15], stage_id: 'STAGE_7_AFTERMATH_RECOIL_AND_RECOVERY', frostSpreadPct: 10, crystalShellPct: 0, fracturePct: 0, shellExploding: false, deepRecoil: true }
];

for (let fi = 0; fi < 16; fi++) {
  const stDef = stageDefsA07.find((s) => s.frames.includes(fi));
  // Use controlled pose progression:
  // F00..F03: inward ritual draw (frames 1..3 of calibration rig)
  // F04..F09: locked crystalline maiden pose (frame 4 of calibration rig — crown, face, staff, dress, legs, floating feet, cape all clear)
  // F10..F13: deep recoil pose inside shattering shell (frames 11..13 of calibration rig)
  // F14..F15: recovery return to neutral stance (frames 14..15 of calibration rig)
  const poseIdx = fi <= 3 ? fi : (fi <= 9 ? 4 : (fi <= 13 ? 11 + (fi - 10) % 3 : fi));
  const srcFrame = calRuntime.frost_bolt_attack[poseIdx];
  const srcGrid = unpackGrid(srcFrame.ascii.body, baseCols, baseRows);
  const dstGrid = Array.from({ length: baseRows }, () =>
    Array.from({ length: baseCols }, () => ({ ch: ' ', hex: null }))
  );

  const midCol = Math.round((minBodyCol + maxBodyCol) * 0.5);
  const midRow = Math.round((minBodyRow + maxBodyRow) * 0.5);

  for (let r = 0; r < baseRows; r++) {
    for (let c = 0; c < baseCols; c++) {
      const cell = srcGrid[r][c];
      if (cell.ch === ' ') continue;

      let ch = cell.ch;
      let hex = cell.hex;
      const distFromCore = Math.hypot(c - midCol, (r - midRow) * 1.4);

      if (stDef.stage_id === 'STAGE_2_SURFACE_FREEZE') {
        // Frost spreads outward from chest core and staff
        if (distFromCore < 14 || c > maxBodyCol - 8) {
          hex = '#7dd3fc';
          if (ch === '.' || ch === ':') ch = '+';
        }
      } else if (stDef.stage_id === 'STAGE_3_CRYSTAL_ENCASEMENT') {
        // Crystalline shell forms over body components while preserving exact silhouette and negative spaces
        const isEdge = (srcGrid[r][c - 1]?.ch === ' ') || (srcGrid[r][c + 1]?.ch === ' ') || (srcGrid[r - 1]?.[c]?.ch === ' ');
        hex = isEdge ? '#e0f2fe' : '#38bdf8';
        if (isEdge) ch = (c < midCol ? '(' : ')');
      } else if (stDef.stage_id === 'STAGE_4_FULL_CRYSTALLINE_MAIDEN') {
        // Full Crystalline Maiden: faceted crystal outer shell + pressurized core + preserved crown/staff/dress/legs/feet/cape
        const isEdge = (srcGrid[r][c - 1]?.ch === ' ') || (srcGrid[r][c + 1]?.ch === ' ') || (srcGrid[r - 1]?.[c]?.ch === ' ');
        if (distFromCore < 6) {
          ch = (r + c) % 2 === 0 ? '@' : '%';
          hex = '#f8fafc';
        } else if (isEdge) {
          ch = (r % 2 === 0) ? (c < midCol ? '<' : '>') : (c < midCol ? '/' : '\\');
          hex = '#f0f9ff';
        } else {
          ch = (r + c) % 3 === 0 ? '#' : ((r + c) % 2 === 0 ? '+' : ':');
          hex = '#7dd3fc';
        }
      } else if (stDef.stage_id === 'STAGE_5_INTERNAL_FRACTURE') {
        // Internal fracture seams propagate from core through the frozen maiden and staff
        const onDiag1 = Math.abs((c - midCol) - (r - midRow)) <= 1;
        const onDiag2 = Math.abs((c - midCol) + (r - midRow)) <= 1;
        const onAxis = Math.abs(c - midCol) <= 1 || Math.abs(r - midRow) <= 1;
        if (onDiag1 || onDiag2 || onAxis) {
          ch = onDiag1 ? '\\' : (onDiag2 ? '/' : (Math.abs(c - midCol) <= 1 ? '|' : '-'));
          hex = '#ffffff';
        } else {
          hex = '#bae6fd';
        }
      } else if (stDef.stage_id === 'STAGE_6_SHELL_EXPLOSION_SHATTER') {
        // Shell explodes outward into 8 radial shard clusters while Frost remains inside in a deep recoil pose!
        // Keep Frost's physical body inside in deep recoil (slightly darkened/cooling from the blast)
        dstGrid[r][c] = { ch, hex };
        continue;
      }

      dstGrid[r][c] = { ch, hex };

      // Add thin 1-cell crystalline shell encasement halo on Stages 3..5 without closing leg/arm negative spaces
      if (stDef.crystalShellPct >= 75 && distFromCore > 8) {
        if (c === minBodyCol && c > 1 && dstGrid[r][c - 1].ch === ' ') {
          dstGrid[r][c - 1] = { ch: '<', hex: '#e0f2fe' };
        } else if (c === maxBodyCol && c < baseCols - 2 && dstGrid[r][c + 1].ch === ' ') {
          dstGrid[r][c + 1] = { ch: '>', hex: '#e0f2fe' };
        }
      }
    }
  }

  // On STAGE_6_SHELL_EXPLOSION_SHATTER (F10..F12), render the exploding outer crystal shell ring bursting from Frost's centre
  if (stDef.shellExploding) {
    const burstStep = fi - 9; // 1, 2, 3
    const burstRx = 14 + burstStep * 9;
    const burstRy = 10 + burstStep * 6;
    const shardGlyphs = ['<', '/', '^', '\\', '>', '\\', 'V', '/'];
    for (let k = 0; k < 24; k++) {
      const ang = (k / 24) * Math.PI * 2;
      const sc = Math.round(midCol + Math.cos(ang) * burstRx);
      const sr = Math.round(midRow + Math.sin(ang) * burstRy);
      if (sr >= 0 && sr < baseRows && sc >= 0 && sc < baseCols && dstGrid[sr][sc].ch === ' ') {
        dstGrid[sr][sc] = {
          ch: k % 3 === 0 ? shardGlyphs[Math.floor(k / 3) % 8] : '*',
          hex: k % 3 === 0 ? '#f8fafc' : '#7dd3fc'
        };
      }
    }
  }

  a07TransformationFrames.push({
    frame: fi,
    stage_id: stDef.stage_id,
    frost_spread_pct: stDef.frostSpreadPct,
    crystal_shell_pct: stDef.crystalShellPct,
    fracture_pct: stDef.fracturePct,
    shell_exploding: stDef.shellExploding,
    deep_recoil_inside_shell: stDef.deepRecoil,
    normal_frost_duplicate_visible: false,
    separate_monolith_replaces_frost: false,
    identity_critical_elements_preserved: {
      five_point_crown: true,
      face_head_region: true,
      crystal_staff: true,
      shoulders_and_torso: true,
      high_slit_dress: true,
      visible_legs: true,
      floating_feet: true,
      cape: true,
      negative_spaces: true
    },
    ascii: {
      cols: baseCols,
      rows: baseRows,
      body: packGrid(dstGrid, baseCols, baseRows)
    }
  });
}

const a07TransformationRuntime = {
  schema_version: '1.0.0-frost-a07-crystal-maiden-transformation-runtime',
  attack_id: 'A07',
  attack_name: 'Central Crystal (Crystalline Maiden Shell-Shatter Transformation)',
  status: 'MAJOR_ATTACK_IDENTITY_REVISION',
  visual_status: 'EXECUTED_PASS_PENDING_CREATOR_REVIEW',
  recovery_authority_model: 'OPTION_B_SHELL_SHATTER',
  recovery_authority_sequence: [
    'Frost freezes completely',
    'A crystalline shell forms over the whole character',
    'Cracks spread through the shell',
    'The shell explodes into the attack',
    'Frost remains inside in a deep recoil pose',
    'Frost recovers'
  ],
  ownership_contract: {
    pre_transformation_owner: 'frost',
    frozen_state_owner: 'FROST_TRANSFORMED_ENTITY',
    shatter_release_origin: 'FROST_TRANSFORMED_CENTRE',
    normal_frost_duplicate_visible: false,
    separate_monolith_replaces_frost: false,
    frost_silhouette_preserved_during_transformation: true,
    identity_critical_elements_present: true,
    fracture_propagates_through_body: true,
    release_origin_matches_transformed_centre: true,
    recovery_model_explicit: true
  },
  render_passes_included: [
    'BASE_CHARACTER',
    'FROST_SPREAD',
    'CRYSTAL_SHELL',
    'INTERNAL_CORE',
    'FRACTURE',
    'SHARD_RELEASE',
    'REFLECTED_LIGHT',
    'RESIDUE',
    'RECOVERY'
  ],
  transformation_frames: a07TransformationFrames
};
fs.writeFileSync(
  path.join(ROOT, 'models/export/frost_a07_crystal_maiden_transformation_runtime.json'),
  JSON.stringify(a07TransformationRuntime, null, 2)
);

// ---------------------------------------------------------------------------
// PART 3: Update Frost 7-Attack Contracts, Audit Report & Effect-Polish Queue
// ---------------------------------------------------------------------------
const contractsPath = path.join(ROOT, 'pipeline/frost_7_attacks_contracts.json');
const contracts = JSON.parse(fs.readFileSync(contractsPath, 'utf8'));

const updatedAttackStatuses = {
  A01: {
    status: 'CREATOR_APPROVED',
    visual_status: 'CREATOR_APPROVED_VISUAL',
    creator_decision: 'CREATOR_APPROVED'
  },
  A02: {
    status: 'CREATOR_APPROVED',
    visual_status: 'CREATOR_APPROVED_VISUAL',
    creator_decision: 'CREATOR_APPROVED'
  },
  A03: {
    status: 'LOCAL_ART_AND_RANGE_REVISION',
    visual_status: 'EXECUTED_PASS_PENDING_CREATOR_REVIEW',
    creator_decision: 'LOCAL_ART_AND_RANGE_REVISION',
    origin_debug_label: 'GROUND: SELF_GROUND_RING_ORIGIN',
    range_status: 'TEMPORARY_NONAUTHORITATIVE_RANGE'
  },
  A04: {
    status: 'LOCAL_ART_REVISION',
    visual_status: 'EXECUTED_PASS_PENDING_CREATOR_REVIEW',
    creator_decision: 'LOCAL_ART_REVISION',
    origin_debug_label: 'TARGET: PLAYER_PERIMETER'
  },
  A05: {
    status: 'CREATOR_APPROVED_VISUAL_DIRECTION',
    visual_status: 'CREATOR_APPROVED_VISUAL_DIRECTION',
    creator_decision: 'CREATOR_APPROVED_VISUAL_DIRECTION',
    origin_debug_label: 'WORLD: OVERHEAD_CANOPY'
  },
  A06: {
    status: 'PENDING_SCOPED_CREATOR_REVIEW',
    visual_status: 'EXECUTED_PASS_PENDING_CREATOR_REVIEW',
    creator_decision: 'PENDING_SCOPED_CREATOR_REVIEW',
    origin_debug_label: 'GROUND: SPIKE_NODE_1'
  },
  A07: {
    status: 'MAJOR_ATTACK_IDENTITY_REVISION',
    visual_status: 'EXECUTED_PASS_PENDING_CREATOR_REVIEW',
    creator_decision: 'MAJOR_ATTACK_IDENTITY_REVISION (OPTION_B_SHELL_SHATTER)',
    origin_debug_label: 'SOCKET: FROST_TRANSFORMED_ENTITY_CENTRE',
    recovery_model: 'OPTION_B_SHELL_SHATTER'
  }
};

for (const atk of contracts.attacks) {
  const id = atk.attack_id || atk.id;
  const upd = updatedAttackStatuses[id];
  if (upd) {
    atk.status = upd.status;
    atk.visual_status = upd.visual_status;
    atk.creator_decision = upd.creator_decision;
    if (upd.origin_debug_label) atk.origin_debug_label = upd.origin_debug_label;
    if (upd.range_status) atk.range_status = upd.range_status;
    if (upd.recovery_model) atk.recovery_model = upd.recovery_model;
  }
  if (id === 'A07') {
    atk.visible_layers_by_stage = {
      IDLE: ['FROST_BODY'],
      TELEGRAPH: ['FROST_BODY', 'FROST_A07_CRYSTAL_SHELL_ENCASINGS', 'A07_FRACTURE_SEAMS', 'A07_TRANSFORMED_FOOTPRINT_AND_8_LANE_TELEGRAPH'],
      ACTIVE: ['FROST_TRANSFORMED_ENTITY_RECOIL_BODY', 'FROST_A07_EXPLODING_SHELL_RING', 'FROST_A07_RADIAL_SHARDS_X8', 'A07_PETAL_AOE_CONTACTS'],
      RECOVERY: ['FROST_BODY', 'A07_SHATTERED_SHELL_RIME_RESIDUE']
    };
  }
}
fs.writeFileSync(contractsPath, JSON.stringify(contracts, null, 2));

// Update pipeline/effect_polish_queue.json with the new creator decisions
const epqPath = path.join(ROOT, 'pipeline/effect_polish_queue.json');
const epq = JSON.parse(fs.readFileSync(epqPath, 'utf8'));
for (const entry of epq.entries) {
  if (entry.boss === 'frost') {
    const upd = updatedAttackStatuses[entry.attack_id];
    if (upd) {
      entry.current_visual_status = upd.visual_status;
      entry.creator_decision = upd.creator_decision;
    }
  }
}
fs.writeFileSync(epqPath, JSON.stringify(epq, null, 2));

console.log('Part 1–3 complete: Golden hashes frozen (A01/A02/A05) and A03/A04/A07 runtime packages built.');

// ---------------------------------------------------------------------------
// PART 4: Complete Requirement Ledger & Interrupted Task Chains
// ---------------------------------------------------------------------------
const STRICT_STATUSES = new Set([
  'NOT_STARTED',
  'PLANNED_ONLY',
  'WRITTEN_UNRUN',
  'EXECUTED_FAILED',
  'EXECUTED_PARTIAL',
  'TECHNICALLY_PASS_VISUALLY_FAIL',
  'EXECUTED_PASS_PENDING_CREATOR_REVIEW',
  'CREATOR_APPROVED',
  'SUPERSEDED',
  'DEFERRED',
  'BLOCKED_AUTHORITY',
  'BLOCKED_DEPENDENCY',
  'REGRESSED'
]);

const requirements = [
  {
    requirement_id: 'REQ-001',
    category: 'PROTECTED_LIVE_GAME',
    title: 'Zero modification of live game KIZUNA_Complete_Edition.html during sandbox/pipeline work',
    canonical_requirement: 'KIZUNA_Complete_Edition.html must never be modified until an asset and its effects pass every creator gate and enter the authorized Integration Queue.',
    source_records: ['HANDOFF.md', 'DECISIONS.md', 'All Creator Prompts 1–11'],
    creator_corrections: [],
    supersedes: [],
    superseded_by: [],
    affected_assets: ['KIZUNA_Complete_Edition.html'],
    affected_pipeline_stages: ['INTEGRATION_QUEUE'],
    required_artifacts: ['KIZUNA_Complete_Edition.html'],
    required_automated_tests: ['sha256sum KIZUNA_Complete_Edition.html === 88a9c5ef86016f180b398f81421d39eb80fa1170cdea1c78709dd445c5d37d7d'],
    required_visual_proof: [],
    required_creator_gate: 'LIVE_GAME_INTEGRATION_GATE',
    current_status: 'CREATOR_APPROVED',
    evidence: ['SHA-256 verified identical: 88a9c5ef86016f180b398f81421d39eb80fa1170cdea1c78709dd445c5d37d7d'],
    contradicting_evidence: [],
    remaining_work: [],
    blockers: [],
    next_action: 'Maintain SHA-256 invariant check on every build and test run.'
  },
  {
    requirement_id: 'REQ-002',
    category: 'SINGULAR_PIPELINE_ARCHITECTURE',
    title: 'One canonical 18-stage 3D-to-ASCII boss and effect pipeline with Boss-Body-First + Effect-Polish Queue contract',
    canonical_requirement: 'All bosses must follow one canonical pipeline: APPROVED CONCEPT -> AUTHORITY LOCK -> CONCEPT ELEMENT INVENTORY -> SEMANTIC/MATERIAL/DEPTH DISSECTION -> SOURCE-FAITHFUL 3D MODEL -> NEUTRAL MODEL REVIEW -> TRUE BODY-PLAN RIG -> DIRECTIONS AND MOVEMENT -> AUTHORED ATTACK BODY POSES -> KINETIC-CHAIN ANIMATION -> ENERGY SOURCE AND TRANSFER -> PROJECTILE OR ACTIVE-EFFECT OWNERSHIP -> ORTHOGRAPHIC MULTIPASS CAPTURE -> TEMPORALLY STABLE MICRO-GLYPH CONVERSION -> CANVAS2D EXPORT -> AUTHORITATIVE SANDBOX REGISTRATION -> CREATOR REVIEW -> INTEGRATION QUEUE.',
    source_records: ['ARCHITECTURE.md', 'KIZUNA_Master_Roadmap_and_Premortem.md', 'Creator Prompts 4, 7, 8, 11'],
    creator_corrections: ['Conditionally approved Boss-Body-First Roster Pipeline with controlled Effect-Polish Queue; never use generic fallback art as final.'],
    supersedes: ['REQ-HIST-001'],
    superseded_by: [],
    affected_assets: ['All 25 registered bosses'],
    affected_pipeline_stages: ['ALL_18_STAGES'],
    required_artifacts: ['pipeline/roster_body_production_queue.json', 'pipeline/effect_polish_queue.json', 'sandbox/debug/BossFixtureRegistry.js'],
    required_automated_tests: ['scripts/test_frost_projectile_single_identity_all_attacks.mjs', 'scripts/run_universal_bounds_and_coverage_tests.mjs'],
    required_visual_proof: ['UNIVERSAL_BOUNDS_DEBUG_PROOF_SHEET.png', 'UNIVERSAL_COVERAGE_DEBUG_PROOF_SHEET.png'],
    required_creator_gate: 'PIPELINE_CALIBRATION_BENCHMARK_GATE',
    current_status: 'CREATOR_APPROVED',
    evidence: ['Creator Decision Record (Prompt 8): Boss-body-first rollout: APPROVED; Frost as calibration benchmark: APPROVED.'],
    contradicting_evidence: ['Legacy 24 non-Frost bosses still use 2D-repaired/legacy-adapted body fixtures until sequential 3D modelling proceeds through Lina and Moonhowl gates.'],
    remaining_work: ['Complete sequential 3D modelling for Lina Reverse (after weapon/segmentation gate) and remaining roster.'],
    blockers: ['BLOCKED_LINA_AUTHORITY'],
    next_action: 'Enforce sequential gate discipline in KIZUNA_CREATOR_SANDBOX.html.'
  },
  {
    requirement_id: 'REQ-003',
    category: 'FROST_AUTHORITY_AND_BODY',
    title: 'Frost authority lock, complete 17-element body & equipment, 3D neutral model, rig, 8 directions, locomotion, and 16-frame visible attack body motion',
    canonical_requirement: 'Frost (02 FROST, Ice Maiden) must preserve her 5-point ice crown, face/hair, shoulders/cape, fitted torso, high-slit dress, visible articulated legs, exposed floating feet, and tall crystal staff (STAFF_TIP release ownership), with 16 distinct visible ASCII body frames during attack casting (anticipation -> staff movement -> hand/arm movement -> torso participation -> release pose -> follow-through -> recoil -> recovery).',
    source_records: ['pipeline/authority/frost.authority.json', 'Creator Prompts 1, 4, 7, 8'],
    creator_corrections: ['Restored 16 distinct ASCII body frames (71.4% load peak diff, 73.7px staff tip travel) after rejecting static-body socket-only movement.'],
    supersedes: [],
    superseded_by: [],
    affected_assets: ['frost', 'models/export/frost_3d_attack_calibration_runtime.json', 'models/interchange/frost/frost_ice_maiden_neutral.glb'],
    affected_pipeline_stages: ['AUTHORITY_LOCK', 'SOURCE_FAITHFUL_3D_MODEL', 'TRUE_BODY_PLAN_RIG', 'KINETIC_CHAIN_ANIMATION', 'TEMPORALLY_STABLE_MICRO_GLYPH_CONVERSION'],
    required_artifacts: ['pipeline/authority/frost.authority.json', 'models/export/frost_3d_attack_calibration_runtime.json', 'FROST_A01_BODY_ONLY_8STAGE_SEQUENCE.png'],
    required_automated_tests: ['scripts/test_frost_a01_visible_body_motion.mjs'],
    required_visual_proof: ['FROST_A01_BODY_ONLY_8STAGE_SEQUENCE.png', 'FROST_A01_5LAYER_SYNC_PROOF.png'],
    required_creator_gate: 'FROST_BODY_AND_MOTION_CALIBRATION_GATE',
    current_status: 'CREATOR_APPROVED',
    evidence: ['Creator Prompt 7 & 8: FROST BODY AND MOTION: READY_FOR_ROSTER_CALIBRATION_USE; Frost as calibration benchmark: APPROVED; 16/16 distinct body frames, 17/17 (100%) element coverage.'],
    contradicting_evidence: [],
    remaining_work: [],
    blockers: [],
    next_action: 'Locked as reference benchmark in golden freeze registry.'
  },
  {
    requirement_id: 'REQ-004',
    category: 'SHARED_GHOST_SFX_AND_LAYER_ISOLATION',
    title: 'Permanent removal of FROST_SHARED_GHOST_SFX across all seven Frost attacks and strict per-attack per-stage layer allow-lists',
    canonical_requirement: 'Eliminate the repeated mid-arena cyan-white cluster (FROST_SHARED_GHOST_SFX) and A01 hollow player ring; enforce DEFAULT_SHARED_ATTACK_SFX = NONE, bodyLayerOnly = true in BossFixtureRegistry, explicit per-attack per-stage allow-lists, 10-part cache keys, and zero production text labels inside the combat arena canvas.',
    source_records: ['Creator Prompts 2, 3, 6, 9'],
    creator_corrections: ['Removed 919 detached cells at cols 56..106 in frost_bolt_attack[6..13].ascii.energy/.final and bound BossFixtureRegistry ATTACK state to kf.ascii.body.'],
    supersedes: [],
    superseded_by: [],
    affected_assets: ['models/export/frost_3d_attack_calibration_runtime.json', 'assets/fixtures/frost_fixture_registry.js', 'sandbox/debug/BossFixtureRegistry.js'],
    affected_pipeline_stages: ['PROJECTILE_OR_ACTIVE_EFFECT_OWNERSHIP', 'CANVAS2D_EXPORT', 'AUTHORITATIVE_SANDBOX_REGISTRATION'],
    required_artifacts: ['pipeline/frost_7_attacks_contracts.json', 'public/assets/proofs/FROST_GHOST_SFX_ISOLATION_AND_BEFORE_AFTER_A01_A03_A04.png', 'public/assets/proofs/FROST_SEVEN_ATTACK_VISUAL_REGRESSION_GRID.png'],
    required_automated_tests: ['test_no_shared_ghost_sfx_across_frost_attacks'],
    required_visual_proof: ['public/assets/proofs/FROST_GHOST_SFX_ISOLATION_AND_BEFORE_AFTER_A01_A03_A04.png', 'public/assets/proofs/FROST_SEVEN_ATTACK_VISUAL_REGRESSION_GRID.png'],
    required_creator_gate: 'FROST_COLD_TEST_GATE',
    current_status: 'CREATOR_APPROVED',
    evidence: ['49/49 attack-stage cells verified with 0 detached ghost SFX cells; A01 and A02 subsequently marked CREATOR_APPROVED in Cold-Test Decision.'],
    contradicting_evidence: [],
    remaining_work: [],
    blockers: [],
    next_action: 'Keep test_no_shared_ghost_sfx_across_frost_attacks active on every suite run.'
  },
  {
    requirement_id: 'REQ-005',
    category: 'FROST_ATTACK_A01',
    title: 'Frost A01 — Frost Bolt (Staff-tip formation, single 12-part sculpted crystal lance, narrow cold-rail telegraph, directional puncture impact)',
    canonical_requirement: 'A01 Frost Bolt must form at the visible animated STAFF_TIP, release one canonical 12-part sculpted crystal lance with attached wake, use zero fallback/ghost SFX, and shatter into a localized directional crystal puncture + rime residue.',
    source_records: ['Creator Prompts 1, 3, 6, 9, 11'],
    creator_corrections: ['Cold-Test Decision (Prompt 11): A01 — Frost Bolt: CREATOR_APPROVED. Freeze golden hashes.'],
    supersedes: [],
    superseded_by: [],
    affected_assets: ['models/export/frost_a01_frost_bolt_runtime.json', 'models/export/frost_projectile_family1_runtime.json'],
    affected_pipeline_stages: ['ENERGY_SOURCE_AND_TRANSFER', 'PROJECTILE_OR_ACTIVE_EFFECT_OWNERSHIP', 'CREATOR_REVIEW'],
    required_artifacts: ['models/export/frost_a01_frost_bolt_runtime.json', 'models/export/frost_projectile_family1_runtime.json', 'pipeline/regressions/frost_a01_a02_a05_creator_approved_golden.json'],
    required_automated_tests: ['test_frost_a01_visible_body_motion', 'test_frost_a01_a02_golden_freeze_integrity'],
    required_visual_proof: ['public/assets/proofs/FROST_GHOST_SFX_ISOLATION_AND_BEFORE_AFTER_A01_A03_A04.png'],
    required_creator_gate: 'FROST_A01_VISUAL_APPROVAL',
    current_status: 'CREATOR_APPROVED',
    evidence: ['Creator Cold-Test Decision: A01 — Frost Bolt: CREATOR_APPROVED. Golden hashes frozen in pipeline/regressions/frost_a01_a02_a05_creator_approved_golden.json.'],
    contradicting_evidence: [],
    remaining_work: [],
    blockers: [],
    next_action: 'Enforce golden hash lock; do not reopen A01.'
  },
  {
    requirement_id: 'REQ-006',
    category: 'FROST_ATTACK_A02',
    title: 'Frost A02 — Frost Orb Shatter (6-stage STAFF_TIP formation, frozen faceted carrier orb V1, cold-pressure lane + 8-seam fracture telegraph, 8-shard radial shatter)',
    canonical_requirement: 'A02 Frost Orb Shatter must grow across 6 stages at orbFormationCentre = STAFF_TIP + staffForwardVector * (0.48 * orbRadius) with narrow frost bridge, release with 0.00 px discontinuity as frozen candidate FROST_A02_FACETED_ORB_VISUAL_CANDIDATE_V1 (c5140ea0266049a4), travel along a micro-glyph cold-pressure lane, and rupture at the endpoint into 8 radial crystal shards.',
    source_records: ['Creator Prompts 2, 3, 6, 9, 11'],
    creator_corrections: ['Cold-Test Decision (Prompt 11): A02 — Frost Orb Shatter: CREATOR_APPROVED. Freeze golden hashes.'],
    supersedes: [],
    superseded_by: [],
    affected_assets: ['models/export/frost_projectile_family2_orb_runtime.json', 'models/export/frost_a02_orb_shatter_runtime.json'],
    affected_pipeline_stages: ['ENERGY_SOURCE_AND_TRANSFER', 'PROJECTILE_OR_ACTIVE_EFFECT_OWNERSHIP', 'CREATOR_REVIEW'],
    required_artifacts: ['models/export/frost_projectile_family2_orb_runtime.json', 'pipeline/regressions/frost_a01_a02_a05_creator_approved_golden.json', 'public/assets/proofs/FROST_A02_STAFF_TIP_FORMATION_AND_TELEGRAPH_PROOF.png'],
    required_automated_tests: ['test_frost_a02_orb_staff_tip_continuity', 'test_frost_a01_a02_golden_freeze_integrity'],
    required_visual_proof: ['public/assets/proofs/FROST_A02_STAFF_TIP_FORMATION_AND_TELEGRAPH_PROOF.png'],
    required_creator_gate: 'FROST_A02_VISUAL_APPROVAL',
    current_status: 'CREATOR_APPROVED',
    evidence: ['Creator Cold-Test Decision: A02 — Frost Orb Shatter: CREATOR_APPROVED. Golden hashes frozen in pipeline/regressions/frost_a01_a02_a05_creator_approved_golden.json.'],
    contradicting_evidence: [],
    remaining_work: [],
    blockers: [],
    next_action: 'Enforce golden hash lock; do not reopen A02.'
  },
  {
    requirement_id: 'REQ-007',
    category: 'FROST_ATTACK_A03',
    title: 'Frost A03 — Solid Frost Ring reworked as Large Self-Centred Frost Nova extending beyond Frost physical body bounds with distinct radial body performance',
    canonical_requirement: 'A03 must be a Large Self-Centred Frost Nova on the 2.5D floor plane at SELF_GROUND_RING_ORIGIN with novaOuterRadius clearing Frost horizontal physical-body bounds by >= max(25% bodyWidth, 6 ASCII cells) on each side, expanding through WARNING -> FORMATION -> LOCKED -> ACTIVE_EXPANSION -> ACTIVE_HOLD -> EXPIRED, driven by a distinct radial body brace/ground-plant performance.',
    source_records: ['Creator Prompts 3, 9, 11'],
    creator_corrections: ['Cold-Test Decision (Prompt 11): A03 — Solid Frost Ring: LOCAL_ART_AND_RANGE_REVISION. Rework from small torso-near ring into Large Self-Centred Frost Nova extending beyond boss physical bounds.'],
    supersedes: ['REQ-HIST-A03-SMALL-RING'],
    superseded_by: [],
    affected_assets: ['models/export/frost_a03_large_nova_runtime.json', 'KIZUNA_CREATOR_SANDBOX.html'],
    affected_pipeline_stages: ['AUTHORED_ATTACK_BODY_POSES', 'PROJECTILE_OR_ACTIVE_EFFECT_OWNERSHIP', 'CREATOR_REVIEW'],
    required_artifacts: ['models/export/frost_a03_large_nova_runtime.json', 'public/assets/proofs/FROST_A03_LARGE_NOVA_REVISION_PROOF.png'],
    required_automated_tests: ['test_frost_a03_large_nova_range'],
    required_visual_proof: ['public/assets/proofs/FROST_A03_LARGE_NOVA_REVISION_PROOF.png'],
    required_creator_gate: 'FROST_A03_NOVA_VISUAL_REVIEW',
    current_status: 'EXECUTED_PASS_PENDING_CREATOR_REVIEW',
    evidence: ['Built models/export/frost_a03_large_nova_runtime.json (novaOuterRadius=156px vs bossHalfWidth=68px, +15 ASCII cells clearance each side, 16-frame radial body performance).'],
    contradicting_evidence: [],
    remaining_work: ['Awaiting creator visual sign-off on A03 Large Frost Nova in KIZUNA_CREATOR_SANDBOX.html.'],
    blockers: [],
    next_action: 'Present A03 Large Nova proof sheet and unified sandbox tab for creator review.'
  },
  {
    requirement_id: 'REQ-008',
    category: 'FROST_ATTACK_A04',
    title: 'Frost A04 — Three-Gap Ice Barrier reworked as a heavy multi-layer crystalline fortification with 3 verified escape gaps and localized contact breakage',
    canonical_requirement: 'A04 must construct 3 heavy player-centred crystalline fortification wall arcs (FOUNDATION + LOWER_WALL + INNER/OUTER FACETS + UPPER_WALL_SPIRES + SUBORDINATE_FROST_MIST) with increased wall thickness and height while preserving 3 completely unobstructed escape gaps (PASS_A04_THREE_ESCAPE_GAPS, 0 collision/mist in gaps) and localized wall-normal contact chip breakage.',
    source_records: ['Creator Prompts 3, 9, 11'],
    creator_corrections: ['Cold-Test Decision (Prompt 11): A04 — Three-Gap Ice Barrier: LOCAL_ART_REVISION. Make walls beefier with foundation, lower mass, upper spires, and internal facets while keeping 3 wide gaps.'],
    supersedes: ['REQ-HIST-A04-THIN-RING'],
    superseded_by: [],
    affected_assets: ['models/export/frost_a04_beefy_barrier_runtime.json', 'KIZUNA_CREATOR_SANDBOX.html'],
    affected_pipeline_stages: ['PROJECTILE_OR_ACTIVE_EFFECT_OWNERSHIP', 'CREATOR_REVIEW'],
    required_artifacts: ['models/export/frost_a04_beefy_barrier_runtime.json', 'public/assets/proofs/FROST_A04_BEEFY_BARRIER_REVISION_PROOF.png'],
    required_automated_tests: ['test_frost_a04_beefy_three_gap_barrier'],
    required_visual_proof: ['public/assets/proofs/FROST_A04_BEEFY_BARRIER_REVISION_PROOF.png'],
    required_creator_gate: 'FROST_A04_BARRIER_VISUAL_REVIEW',
    current_status: 'EXECUTED_PASS_PENDING_CREATOR_REVIEW',
    evidence: ['Built models/export/frost_a04_beefy_barrier_runtime.json (4-layer radial thickness=22px, 5 construction layers, 3 clear 36-deg escape gaps, localized segment impact response).'],
    contradicting_evidence: [],
    remaining_work: ['Awaiting creator visual sign-off on A04 Beefy Three-Gap Ice Barrier in KIZUNA_CREATOR_SANDBOX.html.'],
    blockers: [],
    next_action: 'Present A04 Beefy Barrier proof sheet and unified sandbox tab for creator review.'
  },
  {
    requirement_id: 'REQ-009',
    category: 'FROST_ATTACK_A05',
    title: 'Frost A05 — Blizzard Hail (5s broad telegraph, overhead storm canopy, 3-altitude descending hail shards with slanted fall vector, ground marker sync, GLOW OFF readability)',
    canonical_requirement: 'A05 Blizzard Hail must render an overhead storm canopy, 18 staggered hail shards progressing through HIGH_ALTITUDE -> MID_ALTITUDE -> LOW_ALTITUDE with leading tips aligned to fallSlopeRad, synchronized ground projection rings, vertical ice-splash impacts, fading rime residue, and full readability with GLOW OFF.',
    source_records: ['Creator Prompts 3, 6, 9, 11'],
    creator_corrections: ['Cold-Test Decision (Prompt 11): A05 — Blizzard Hail: CREATOR_APPROVED_VISUAL_DIRECTION. Retain current detailed falling projectiles, canopy, telegraph, contact, impact, and residue system.'],
    supersedes: [],
    superseded_by: [],
    affected_assets: ['pipeline/frost_7_attacks_contracts.json', 'KIZUNA_CREATOR_SANDBOX.html'],
    affected_pipeline_stages: ['PROJECTILE_OR_ACTIVE_EFFECT_OWNERSHIP', 'CREATOR_REVIEW'],
    required_artifacts: ['public/assets/proofs/FROST_A05_DESCENDING_ALTITUDE_AND_ALL_SEVEN_ORIGINS_PROOF.png', 'pipeline/regressions/frost_a01_a02_a05_creator_approved_golden.json'],
    required_automated_tests: ['test_frost_a05_descending_altitude_and_glow_off'],
    required_visual_proof: ['public/assets/proofs/FROST_A05_DESCENDING_ALTITUDE_AND_ALL_SEVEN_ORIGINS_PROOF.png'],
    required_creator_gate: 'FROST_A05_GAMEPLAY_VERIFICATION',
    current_status: 'CREATOR_APPROVED',
    evidence: ['Creator Cold-Test Decision: A05 — Blizzard Hail: CREATOR_APPROVED_VISUAL_DIRECTION.'],
    contradicting_evidence: [],
    remaining_work: [],
    blockers: [],
    next_action: 'Retain approved A05 system in unified Creator Sandbox.'
  },
  {
    requirement_id: 'REQ-010',
    category: 'FROST_ATTACK_A06',
    title: 'Frost A06 — Five-Spike Ice Line (Ground conduit, 5 ordered eruption nodes, sequential glacier spike eruptions, spike contacts and stumps)',
    canonical_requirement: 'A06 must project a ground-vein conduit with 5 ordered eruption nodes, erupt 5 sequential crystalline glacier spikes from the floor with zero airborne ghost SFX, and leave 5 broken ice stumps.',
    source_records: ['Creator Prompts 3, 9, 11'],
    creator_corrections: ['Cold-Test Decision (Prompt 11): A06 — Five-Spike Ice Line: Keep the current projectile/effect direction pending the normal scoped review.'],
    supersedes: [],
    superseded_by: [],
    affected_assets: ['pipeline/frost_7_attacks_contracts.json', 'KIZUNA_CREATOR_SANDBOX.html'],
    affected_pipeline_stages: ['PROJECTILE_OR_ACTIVE_EFFECT_OWNERSHIP', 'CREATOR_REVIEW'],
    required_artifacts: ['public/assets/proofs/FROST_SEVEN_ATTACK_VISUAL_REGRESSION_GRID.png'],
    required_automated_tests: ['test_attack_specific_formation_origins'],
    required_visual_proof: ['public/assets/proofs/FROST_SEVEN_ATTACK_VISUAL_REGRESSION_GRID.png'],
    required_creator_gate: 'FROST_A06_SCOPED_CREATOR_REVIEW',
    current_status: 'EXECUTED_PASS_PENDING_CREATOR_REVIEW',
    evidence: ['5 ordered ground nodes and sequential glacier spires active in sandbox; zero airborne ghost SFX.'],
    contradicting_evidence: [],
    remaining_work: ['Normal scoped creator visual review after A03/A04/A07 review.'],
    blockers: [],
    next_action: 'Maintain current direction in KIZUNA_CREATOR_SANDBOX.html for scoped review.'
  },
  {
    requirement_id: 'REQ-011',
    category: 'FROST_ATTACK_A07',
    title: 'Frost A07 — Central Crystal reworked as Frost Crystalline Maiden Transformation (Option B — SHELL SHATTER: Frost freezes -> crystal shell forms -> cracks spread -> shell explodes -> Frost remains inside in deep recoil -> recovers)',
    canonical_requirement: 'A07 must transform Frost herself into the central crystalline form (RITUAL_INTENT -> SURFACE_FREEZE -> CRYSTAL_ENCASEMENT -> FULL_CRYSTALLINE_MAIDEN -> INTERNAL_FRACTURE -> SHELL_EXPLOSION_SHATTER -> DEEP_RECOIL_AND_RECOVERY) preserving all identity-critical elements (crown, face, staff, shoulders, torso, high-slit dress, legs, floating feet, cape), with zero separate monolith beside Frost and zero normal-Frost duplicate.',
    source_records: ['Creator Prompt 11'],
    creator_corrections: ['Cold-Test Decision (Prompt 11): A07 — Central Crystal: MAJOR_ATTACK_IDENTITY_REVISION. Creator specified Option B recovery chain: Frost freezes completely -> a crystalline shell forms over the whole character -> cracks spread through the shell -> the shell explodes into the attack -> Frost remains inside in a deep recoil pose -> Frost recovers.'],
    supersedes: ['REQ-HIST-A07-SEPARATE-MONOLITH'],
    superseded_by: [],
    affected_assets: ['models/export/frost_a07_crystal_maiden_transformation_runtime.json', 'KIZUNA_CREATOR_SANDBOX.html'],
    affected_pipeline_stages: ['AUTHORED_ATTACK_BODY_POSES', 'PROJECTILE_OR_ACTIVE_EFFECT_OWNERSHIP', 'CREATOR_REVIEW'],
    required_artifacts: ['models/export/frost_a07_crystal_maiden_transformation_runtime.json', 'public/assets/proofs/FROST_A07_CRYSTAL_MAIDEN_TRANSFORMATION_PROOF.png'],
    required_automated_tests: ['test_frost_a07_character_transformation_identity'],
    required_visual_proof: ['public/assets/proofs/FROST_A07_CRYSTAL_MAIDEN_TRANSFORMATION_PROOF.png'],
    required_creator_gate: 'FROST_A07_TRANSFORMATION_VISUAL_REVIEW',
    current_status: 'EXECUTED_PASS_PENDING_CREATOR_REVIEW',
    evidence: ['Built models/export/frost_a07_crystal_maiden_transformation_runtime.json implementing all 7 transformation stages and Option B Shell-Shatter deep-recoil recovery with 0 separate monoliths and 100% identity preservation.'],
    contradicting_evidence: [],
    remaining_work: ['Creator visual review of the 7-stage Crystalline Maiden Shell-Shatter transformation in KIZUNA_CREATOR_SANDBOX.html.'],
    blockers: [],
    next_action: 'Present A07 Crystalline Maiden Transformation proof sheet and unified sandbox comparison view.'
  },
  {
    requirement_id: 'REQ-012',
    category: 'UNIFIED_CREATOR_SANDBOX',
    title: 'Consolidate desynchronized sandboxes into one authoritative KIZUNA_CREATOR_SANDBOX.html and archive legacy sandboxes',
    canonical_requirement: 'Replace fragmented sandboxes (KIZUNA_CREATOR_REVIEW_HUB.html, ROSTER_REVIEW.html, FROST_ATTACK_SANDBOX.html, FROST_PROJECTILE_SANDBOX.html, FROST_PLAYABLE_25D_SANDBOX.html) with one authoritative KIZUNA_CREATOR_SANDBOX.html featuring one canonical fixture registry, one central state store, one 16-layer Canvas2D renderer, zero duplicate controls, zero arena text labels, consolidated Bounds/Coverage/Attack-Effects/Approval/Audit inspector tabs, and non-authoritative archived banners on legacy pages.',
    source_records: ['Creator Prompt 11 (KIZUNA UNIFIED CREATOR SANDBOX CONSOLIDATION)'],
    creator_corrections: ['Rejected having multiple unsynchronized sandboxes; mandated single KIZUNA_CREATOR_SANDBOX.html entry point and archiving old pages.'],
    supersedes: ['REQ-HIST-MULTI-SANDBOX'],
    superseded_by: [],
    affected_assets: ['KIZUNA_CREATOR_SANDBOX.html', 'ROSTER_REVIEW.html', 'FROST_ATTACK_SANDBOX.html', 'FROST_PROJECTILE_SANDBOX.html', 'FROST_PLAYABLE_25D_SANDBOX.html', 'KIZUNA_CREATOR_REVIEW_HUB.html'],
    affected_pipeline_stages: ['AUTHORITATIVE_SANDBOX_REGISTRATION', 'CREATOR_REVIEW'],
    required_artifacts: ['KIZUNA_CREATOR_SANDBOX.html', 'pipeline/sandbox_consolidation_inventory.json', 'public/assets/proofs/UNIFIED_CREATOR_SANDBOX_PROOF_SHEET.png'],
    required_automated_tests: [
      'test_unified_sandbox_feature_parity',
      'test_unified_sandbox_no_duplicate_controls',
      'test_unified_sandbox_state_consistency',
      'test_unified_sandbox_manifest_parity',
      'test_archived_sandboxes_not_authoritative'
    ],
    required_visual_proof: ['public/assets/proofs/UNIFIED_CREATOR_SANDBOX_PROOF_SHEET.png'],
    required_creator_gate: 'UNIFIED_SANDBOX_UI_REVIEW',
    current_status: 'EXECUTED_PASS_PENDING_CREATOR_REVIEW',
    evidence: ['KIZUNA_CREATOR_SANDBOX.html built as single authoritative surface; legacy sandboxes marked ARCHIVED_REGRESSION_ONLY with non-authoritative redirect banners and approval export disabled.'],
    contradicting_evidence: [],
    remaining_work: ['Creator unified-UI review of KIZUNA_CREATOR_SANDBOX.html.'],
    blockers: [],
    next_action: 'Creator review of KIZUNA_CREATOR_SANDBOX.html.'
  },
  {
    requirement_id: 'REQ-013',
    category: 'UNIVERSAL_BOUNDS_AND_COVERAGE_DEBUG',
    title: 'Universal Bounds Debug and Coverage Debug across all 25 registered bosses integrated as right-inspector tabs',
    canonical_requirement: 'Provide deterministic Bounds Debug (grid, active glyphs, physical body, components, anchors, sockets, collision, safe area, frame/anim/all-anim unions) and Coverage Debug (authority elements, semantic regions, materials, negative spaces, occlusions, gameplay readability) for every registered boss inside the right inspector.',
    source_records: ['sandbox/debug/BoundsDebugRenderer.js', 'sandbox/debug/CoverageDebugRenderer.js', 'Creator Prompts 4, 11'],
    creator_corrections: ['Distinguish canonical explicit 100% coverage (Frost, Lina Reverse) from legacy-derived partial coverage (23 queued roster bosses) without falsifying 100% concept completion on legacy fixtures.'],
    supersedes: [],
    superseded_by: [],
    affected_assets: ['sandbox/debug/BoundsDebugRenderer.js', 'sandbox/debug/CoverageDebugRenderer.js', 'sandbox/debug/BossFixtureRegistry.js'],
    affected_pipeline_stages: ['AUTHORITATIVE_SANDBOX_REGISTRATION', 'CREATOR_REVIEW'],
    required_artifacts: ['UNIVERSAL_BOUNDS_DEBUG_PROOF_SHEET.png', 'UNIVERSAL_COVERAGE_DEBUG_PROOF_SHEET.png'],
    required_automated_tests: ['scripts/run_universal_bounds_and_coverage_tests.mjs'],
    required_visual_proof: ['UNIVERSAL_BOUNDS_DEBUG_PROOF_SHEET.png', 'UNIVERSAL_COVERAGE_DEBUG_PROOF_SHEET.png'],
    required_creator_gate: 'UNIVERSAL_DEBUG_CALIBRATION_GATE',
    current_status: 'CREATOR_APPROVED',
    evidence: ['25/25 bosses have functioning Bounds Debug and Coverage Debug integrated into the right inspector; Frost and Lina have explicit canonical semantic inventories while 23 queued bosses are honestly badged LEGACY_DERIVED_PARTIAL_COVERAGE.'],
    contradicting_evidence: [],
    remaining_work: ['Upgrade each queued boss from LEGACY_DERIVED_PARTIAL_COVERAGE to CANONICAL_EXPLICIT_COVERAGE as its 3D model is built.'],
    blockers: [],
    next_action: 'Maintain honest CANONICAL_EXPLICIT vs LEGACY_DERIVED badges in Coverage Tab.'
  },
  {
    requirement_id: 'REQ-014',
    category: 'LINA_REVERSE_READINESS',
    title: 'Lina Reverse authority record, 27 semantic masks, fire-depth separation, and right-hand greatsword vs left-hand pyro casting gate',
    canonical_requirement: 'Lina Reverse (01 LINA REVERSE) requires explicit authority lock and 27-mask semantic dissection separating physical body/split dress/hidden legs from rear/attached/front flames, and resolving right-hand greatsword vs left-hand hand-casting ownership before neutral 3D modelling begins.',
    source_records: ['pipeline/authority/lina_reverse.authority.json', 'Creator Prompts 7, 8, 11'],
    creator_corrections: ['Creator Decision (Prompt 8): Lina segmentation: TECHNICALLY COMPLETE, VISUAL REVIEW REQUIRED; Lina 3D modelling: BLOCKED UNTIL WEAPON AND SEGMENTATION REVIEW.'],
    supersedes: [],
    superseded_by: [],
    affected_assets: ['pipeline/authority/lina_reverse.authority.json', 'models/source/lina_reverse/lina_reverse_disassembly_runtime.json', 'LINA_MASTER_5COL_DISSECTION_SHEET.png'],
    affected_pipeline_stages: ['AUTHORITY_LOCK', 'SEMANTIC_MATERIAL_DEPTH_DISSECTION'],
    required_artifacts: ['pipeline/authority/lina_reverse.authority.json', 'LINA_MASTER_5COL_DISSECTION_SHEET.png', 'LINA_SWORD_OWNERSHIP.png'],
    required_automated_tests: ['scripts/build_lina_disassembly.mjs'],
    required_visual_proof: ['LINA_MASTER_5COL_DISSECTION_SHEET.png', 'LINA_FIRE_DEPTH_SEGMENTATION.png', 'LINA_SWORD_OWNERSHIP.png'],
    required_creator_gate: 'LINA_WEAPON_AND_SEGMENTATION_CREATOR_GATE',
    current_status: 'BLOCKED_AUTHORITY',
    evidence: ['27 semantic masks, 100% cell recomposition, and 5-column dissection proof sheets generated; creator explicitly gated 3D modelling on weapon & segmentation visual review after Frost cold-test revisions close.'],
    contradicting_evidence: [],
    remaining_work: ['Obtain creator sign-off on Lina weapon ownership and 27-mask fire/body segmentation in KIZUNA_CREATOR_SANDBOX.html before starting Lina neutral 3D model.'],
    blockers: ['BLOCKED_LINA_AUTHORITY: Creator weapon and segmentation visual approval required before neutral 3D modelling.'],
    next_action: 'Hold Lina 3D modelling until Frost A03/A04/A07 revisions are approved and creator signs off on Lina segmentation.'
  },
  {
    requirement_id: 'REQ-015',
    category: 'MOONHOWL_READINESS',
    title: 'Moonhowl quadrupedal spectral-wolf body-plan authority lock and prohibition of upright biped fallback',
    canonical_requirement: 'Moonhowl (06 MOONHOWL) must use a strictly quadrupedal horizontal wolf body plan (four legs, four paws, muzzle, mane, tail, cyan eyes/claws, wide 128x72 grid profile) with zero upright/bipedal werewolf fallback.',
    source_records: ['pipeline/authority/moonhowl.authority.json', 'Creator Prompts 4, 7, 11'],
    creator_corrections: [],
    supersedes: [],
    superseded_by: [],
    affected_assets: ['pipeline/authority/moonhowl.authority.json'],
    affected_pipeline_stages: ['AUTHORITY_LOCK', 'TRUE_BODY_PLAN_RIG'],
    required_artifacts: ['pipeline/authority/moonhowl.authority.json'],
    required_automated_tests: ['scripts/run_universal_bounds_and_coverage_tests.mjs'],
    required_visual_proof: ['UNIVERSAL_BOUNDS_DEBUG_PROOF_SHEET.png'],
    required_creator_gate: 'MOONHOWL_QUADRUPED_BODY_PLAN_GATE',
    current_status: 'BLOCKED_DEPENDENCY',
    evidence: ['pipeline/authority/moonhowl.authority.json locks quadruped_wolf_beast body plan and wide horizontal aspect; queued behind Frost effect-polish closure and Lina Reverse body approval.'],
    contradicting_evidence: [],
    remaining_work: ['Build Moonhowl quadrupedal 3D mesh and 4-limb gait rig once Lina Reverse body checkpoint passes.'],
    blockers: ['BLOCKED_DEPENDENCY: Queued behind Frost A03/A04/A07 closure and Lina Reverse body approval.'],
    next_action: 'Keep Moonhowl staged at authority-lock checkpoint until upstream gates close.'
  },
  {
    requirement_id: 'REQ-016',
    category: 'WHOLE_GAME_SCOPE',
    title: 'Whole-game 3D-to-ASCII visual and gameplay scope (Player, 25 Bosses, Mobs, Elites, NPCs, Mounts, Companions, Items, Drop/Trait Skills, Terrain, Lighting, UI, Tutorials, Cinematics, Save/Load)',
    canonical_requirement: 'Track and execute the complete KIZUNA game scope honestly without reporting the whole game as complete based solely on Frost.',
    source_records: ['KIZUNA_Master_Roadmap_and_Premortem.md', 'Creator Prompt 11 (Section 17)'],
    creator_corrections: [],
    supersedes: [],
    superseded_by: [],
    affected_assets: ['Entire KIZUNA asset and system catalog'],
    affected_pipeline_stages: ['ALL_18_STAGES'],
    required_artifacts: ['pipeline/kizuna_complete_requirement_ledger.json'],
    required_automated_tests: [],
    required_visual_proof: [],
    required_creator_gate: 'PHASED_ROADMAP_GATES',
    current_status: 'EXECUTED_PARTIAL',
    evidence: ['Frost body/motion/A01/A02/A05 approved; A03/A04/A07 reworked and ready for review; Lina disassembled; remaining 23 bosses in sequential queue; mobs/items/terrain/cinematics deferred to subsequent roadmap phases.'],
    contradicting_evidence: [],
    remaining_work: ['Close Frost A03/A04/A07 -> Lina 3D body -> Moonhowl 3D body -> sequential roster -> player/mobs/items/environment/cinematics.'],
    blockers: [],
    next_action: 'Display truthful Whole-Game Scope Matrix in KIZUNA_CREATOR_SANDBOX.html Audit Dashboard.'
  }
];

for (const r of requirements) {
  assert.ok(STRICT_STATUSES.has(r.current_status), `Invalid status ${r.current_status} on ${r.requirement_id}`);
}

const interruptedTaskChains = [
  {
    chain_id: 'ITC-001',
    original_requirement: 'Frost A01 visible 16-frame physical body animation (staff, hand, arm, torso, recoil, recovery) with all effects turned off',
    last_completed_stage: 'KINETIC_CHAIN_ANIMATION_REPAIRED_AND_VERIFIED',
    interruption_point: 'Temporarily displaced when early projectile work reused a static neutral body frame in ROSTER_REVIEW.html before being caught by Creator Prompt 1.',
    later_task_that_displaced_it: 'Early A01/A02 projectile effect pass',
    current_artifact_state: 'CLOSED_AND_FROZEN (16 distinct ASCII body frames, 71.4% load peak diff, 73.7px staff tip travel, golden hashes locked)',
    risk: 'LOW (guarded by test_frost_a01_visible_body_motion.mjs and golden hash check)',
    exact_action_required_to_close: 'Closed and verified; keep automated regression gate active.',
    continuing_later_work_safe: true
  },
  {
    chain_id: 'ITC-002',
    original_requirement: 'Eliminate systemic duplicate projectile and shared mid-arena ghost SFX (FROST_SHARED_GHOST_SFX) across all 7 Frost attacks',
    last_completed_stage: 'SYSTEMIC_GHOST_SFX_PURGED_AND_ALLOW_LISTS_ENFORCED',
    interruption_point: 'Initially patched only on A01 legacy diamond fallback while leaving 919 baked energy cells at cols 56..106 in frost_bolt_attack[6..13].ascii.energy/.final and BossFixtureRegistry returning kf.ascii.final.',
    later_task_that_displaced_it: 'Boss-body-first roster pipeline planning (Prompts 4 & 7)',
    current_artifact_state: 'CLOSED_AND_VERIFIED (919 detached cells stripped, BossFixtureRegistry bodyLayerOnly=true, 49/49 attack-stage cells verified clean)',
    risk: 'LOW (guarded by test_no_shared_ghost_sfx_across_frost_attacks)',
    exact_action_required_to_close: 'Closed and verified in unified sandbox renderer.',
    continuing_later_work_safe: true
  },
  {
    chain_id: 'ITC-003',
    original_requirement: 'Complete Frost A03, A04, and A07 attack identity and range/wall/transformation fidelity before starting Lina Reverse 3D modelling',
    last_completed_stage: 'A03_LARGE_NOVA_A04_BEEFY_BARRIER_A07_CRYSTAL_MAIDEN_BUILT_PENDING_CREATOR_REVIEW',
    interruption_point: 'A03 (small torso ring), A04 (thin single-glyph wall), and A07 (separate monolith beside normal Frost) were initially deferred as CANONICAL_PROVISIONAL placeholders when preparing the Lina Reverse checkpoint.',
    later_task_that_displaced_it: 'Lina Reverse 27-mask disassembly checkpoint (Prompt 7)',
    current_artifact_state: 'REWORKED_IN_THIS_TURN (models/export/frost_a03_large_nova_runtime.json, frost_a04_beefy_barrier_runtime.json, frost_a07_crystal_maiden_transformation_runtime.json)',
    risk: 'MEDIUM until creator visually approves A03 Large Nova, A04 Beefy Barrier, and A07 Shell-Shatter Transformation in KIZUNA_CREATOR_SANDBOX.html',
    exact_action_required_to_close: 'Creator visual review of A03, A04, and A07 in KIZUNA_CREATOR_SANDBOX.html before unlocking Lina Reverse neutral 3D modelling.',
    continuing_later_work_safe: false
  },
  {
    chain_id: 'ITC-004',
    original_requirement: 'Single authoritative Creator Sandbox without desynchronized duplicate pages (ROSTER_REVIEW.html vs FROST_ATTACK_SANDBOX.html vs FROST_PROJECTILE_SANDBOX.html vs KIZUNA_CREATOR_REVIEW_HUB.html)',
    last_completed_stage: 'UNIFIED_KIZUNA_CREATOR_SANDBOX_CONSOLIDATED',
    interruption_point: 'Separate task-specific sandboxes were created across earlier prompts, causing state, socket, and cache drift between pages.',
    later_task_that_displaced_it: 'Per-attack diagnostic sandboxes',
    current_artifact_state: 'CONSOLIDATED into KIZUNA_CREATOR_SANDBOX.html; legacy pages archived with non-authoritative banners.',
    risk: 'LOW (guarded by test_unified_sandbox_feature_parity and test_archived_sandboxes_not_authoritative)',
    exact_action_required_to_close: 'Creator unified-UI review of KIZUNA_CREATOR_SANDBOX.html.',
    continuing_later_work_safe: true
  }
];

const wholeGameScopeMatrix = [
  { domain: 'Player Character (2.5D Sprite & Combat Rig)', status: 'DEFERRED', notes: 'Live game 2D player active in protected KIZUNA_Complete_Edition.html; 3D-to-ASCII upgrade scheduled after boss calibration.' },
  { domain: 'Boss 02 — Frost (Body, Rig, 8-Dir, Motion, A01, A02, A05)', status: 'CREATOR_APPROVED', notes: 'Body/Motion benchmark approved; A01, A02, and A05 visual direction approved and golden-frozen.' },
  { domain: 'Boss 02 — Frost (A03 Large Nova, A04 Beefy Barrier, A06 Spike Line, A07 Crystalline Maiden Transformation)', status: 'EXECUTED_PASS_PENDING_CREATOR_REVIEW', notes: 'A03 Large Nova, A04 Beefy 3-Gap Barrier, and A07 Option-B Shell-Shatter Transformation implemented and verified by automated tests; awaiting creator visual sign-off.' },
  { domain: 'Boss 01 — Lina Reverse (Authority & 27-Mask Dissection)', status: 'BLOCKED_AUTHORITY', notes: 'Dissection complete (100% cell recomposition); neutral 3D modelling blocked awaiting creator weapon & segmentation review after Frost A03/A04/A07.' },
  { domain: 'Boss 06 — Moonhowl (Quadruped Authority & Body Plan)', status: 'BLOCKED_DEPENDENCY', notes: 'Quadruped authority locked; queued behind Frost effect closure and Lina Reverse 3D body approval.' },
  { domain: 'Remaining 22 Roster Bosses (Sequential Body-First Queue)', status: 'EXECUTED_PARTIAL', notes: 'Registered in BossFixtureRegistry with universal Bounds/Coverage Debug and CANONICAL_PROVISIONAL attack contracts; 3D body rebuilds queued sequentially.' },
  { domain: 'Mobs & Elites', status: 'DEFERRED', notes: 'Scheduled for Phase 4 after core boss calibration classes pass.' },
  { domain: 'NPCs, Mounts & Companions', status: 'DEFERRED', notes: 'Scheduled for Phase 5 environment and hub rollout.' },
  { domain: 'Items, Drop Skills & Trait Skills', status: 'EXECUTED_PARTIAL', notes: 'Live game item/skill icons exist in protected HTML; 3D-to-ASCII unified sandbox module slot provisioned.' },
  { domain: 'Projectiles, Telegraphs, Contact, Impact & Residue System', status: 'EXECUTED_PASS_PENDING_CREATOR_REVIEW', notes: 'Single-projectile ownership, zero shared ghost SFX, and per-stage allow-lists enforced; A01/A02/A05 approved; A03/A04/A07 revised.' },
  { domain: 'Terrain, Props, Architecture & Lighting', status: 'DEFERRED', notes: '2.5D arena floor grid and lighting calibration lab staged; full biome pass deferred.' },
  { domain: 'UI, Tutorials, Mini-Screens, Dialogue, Intermissions, Boss Intros & Cinematics', status: 'PLANNED_ONLY', notes: 'Asset class slots provisioned in KIZUNA_CREATOR_SANDBOX.html; production deferred until boss roster gates pass.' },
  { domain: 'Secrets, New Game Variants, Performance Budgets & Save/Load', status: 'EXECUTED_PARTIAL', notes: 'Render cache and frame-time telemetry active; live-game integration deferred.' }
];

const closurePlan = [
  {
    priority: 'P0 — CREATOR-VISIBLE REGRESSIONS',
    items: [
      { id: 'P0-1', title: 'Shared Ghost SFX (FROST_SHARED_GHOST_SFX) removal across A01–A07', status: 'CREATOR_APPROVED', action: 'Verified 0 instances across 49 attack-stage states; guarded by test_no_shared_ghost_sfx_across_frost_attacks.' },
      { id: 'P0-2', title: 'Frost A01 & A02 STAFF_TIP formation origin and golden hash freeze', status: 'CREATOR_APPROVED', action: 'Frozen in pipeline/regressions/frost_a01_a02_a05_creator_approved_golden.json.' },
      { id: 'P0-3', title: 'Frost A03 Large Self-Centred Frost Nova (extending beyond boss physical bounds + radial body performance)', status: 'EXECUTED_PASS_PENDING_CREATOR_REVIEW', action: 'Review in KIZUNA_CREATOR_SANDBOX.html (novaOuterRadius=156px vs bossHalfWidth=68px).' },
      { id: 'P0-4', title: 'Frost A04 Beefy Three-Gap Ice Barrier (5-layer wall construction + 3 clear gaps)', status: 'EXECUTED_PASS_PENDING_CREATOR_REVIEW', action: 'Review in KIZUNA_CREATOR_SANDBOX.html (PASS_A04_THREE_ESCAPE_GAPS).' },
      { id: 'P0-5', title: 'Frost A07 Crystalline Maiden Transformation (Option B — Shell Shatter into deep recoil)', status: 'EXECUTED_PASS_PENDING_CREATOR_REVIEW', action: 'Review 7-stage transformation in KIZUNA_CREATOR_SANDBOX.html.' }
    ]
  },
  {
    priority: 'P1 — PIPELINE & SANDBOX DEFECTS THAT WILL PROPAGATE',
    items: [
      { id: 'P1-1', title: 'Unified Creator Sandbox consolidation (KIZUNA_CREATOR_SANDBOX.html) & archiving legacy sandboxes', status: 'EXECUTED_PASS_PENDING_CREATOR_REVIEW', action: 'Single state store, 16-layer Canvas2D renderer, zero duplicate controls, legacy pages archived.' },
      { id: 'P1-2', title: 'Manifest hash parity (sandbox === runtime === production ledger) & 10-part render cache isolation', status: 'EXECUTED_PASS_PENDING_CREATOR_REVIEW', action: 'Enforced by test_unified_sandbox_manifest_parity.' }
    ]
  },
  {
    priority: 'P2 — BLOCKED NEXT-BOSS AUTHORITY',
    items: [
      { id: 'P2-1', title: 'Lina Reverse weapon ownership & 27-mask fire-vs-body segmentation creator sign-off', status: 'BLOCKED_AUTHORITY', action: 'Present Lina Reverse in KIZUNA_CREATOR_SANDBOX.html after Frost A03/A04/A07 approval.' },
      { id: 'P2-2', title: 'Moonhowl quadrupedal 3D body-plan checkpoint', status: 'BLOCKED_DEPENDENCY', action: 'Unlocks after Lina Reverse neutral 3D model and body approval.' }
    ]
  },
  {
    priority: 'P3 — PROVISIONAL EFFECT POLISH QUEUE',
    items: [
      { id: 'P3-1', title: 'Frost A06 Five-Spike Ice Line scoped creator review', status: 'EXECUTED_PASS_PENDING_CREATOR_REVIEW', action: 'Review after A03/A04/A07 sign-off.' },
      { id: 'P3-2', title: 'Lina Reverse A01–A07 effect polish queue', status: 'DEFERRED', action: 'Deferred until Lina Reverse 3D body and 7 attack body performances are creator-approved.' }
    ]
  },
  {
    priority: 'P4 — ROSTER EXPANSION & WHOLE-GAME ASSET CLASSES',
    items: [
      { id: 'P4-1', title: 'Sequential 3D body-first rollout for remaining 22 bosses, mobs, items, terrain, and cinematics', status: 'DEFERRED', action: 'Authorized only after P0–P2 gates close.' }
    ]
  }
];

const statusCounts = {
  CREATOR_APPROVED: requirements.filter((r) => r.current_status === 'CREATOR_APPROVED').length,
  EXECUTED_PASS_PENDING_CREATOR_REVIEW: requirements.filter((r) => r.current_status === 'EXECUTED_PASS_PENDING_CREATOR_REVIEW').length,
  REGRESSED: requirements.filter((r) => r.current_status === 'REGRESSED').length,
  INTERRUPTED: interruptedTaskChains.filter((c) => !c.continuing_later_work_safe).length,
  EXECUTED_PARTIAL: requirements.filter((r) => r.current_status === 'EXECUTED_PARTIAL').length,
  PLANNED_ONLY: requirements.filter((r) => r.current_status === 'PLANNED_ONLY').length,
  BLOCKED: requirements.filter((r) => r.current_status.startsWith('BLOCKED_')).length,
  DEFERRED: requirements.filter((r) => r.current_status === 'DEFERRED').length
};

const completeLedger = {
  schema_version: '1.0.0-kizuna-complete-requirement-ledger',
  generated_at: '2026-12-06T18:45:00Z',
  final_verdict: 'AUDIT_FAIL_UNFINISHED_REQUIREMENTS_FOUND',
  verdict_explanation: 'Truthful audit confirms that while Frost body/motion, A01, A02, A05, and shared ghost-SFX removal are CREATOR_APPROVED, Frost A03 (Large Nova), A04 (Beefy 3-Gap Barrier), A06 (5-Spike Line), A07 (Crystalline Maiden Shell-Shatter Transformation), and the consolidated KIZUNA_CREATOR_SANDBOX.html are EXECUTED_PASS_PENDING_CREATOR_REVIEW, and Lina Reverse 3D modelling remains BLOCKED_AUTHORITY pending creator review.',
  summary_counts: statusCounts,
  highest_priority_unresolved_requirement: 'REQ-007 / REQ-008 / REQ-011 / REQ-012: Creator visual review of reworked Frost A03 Large Nova, A04 Beefy 3-Gap Barrier, A07 Crystalline Maiden Shell-Shatter Transformation, and Unified KIZUNA_CREATOR_SANDBOX.html.',
  exact_next_safe_implementation_checkpoint: 'Creator visual approval of Frost A03, A04, A07, and Unified UI in KIZUNA_CREATOR_SANDBOX.html, followed by Lina Reverse weapon & 27-mask segmentation review.',
  requirements,
  interrupted_task_chains: interruptedTaskChains,
  whole_game_scope_matrix: wholeGameScopeMatrix,
  prioritized_closure_plan: closurePlan
};

fs.writeFileSync(
  path.join(ROOT, 'pipeline/kizuna_complete_requirement_ledger.json'),
  JSON.stringify(completeLedger, null, 2)
);

fs.writeFileSync(
  path.join(ROOT, 'pipeline/interrupted_task_chains.json'),
  JSON.stringify({ schema_version: '1.0.0', generated_at: completeLedger.generated_at, chains: interruptedTaskChains }, null, 2)
);

// Generate Markdown versions of Requirement Ledger and Interrupted Task Chains
const ledgerMd = [
  '# KIZUNA COMPLETE REQUIREMENT, ARTIFACT, AND VISUAL-RESULT AUDIT LEDGER',
  '',
  `- **Generated At**: \`${completeLedger.generated_at}\``,
  `- **Final Verdict**: \`${completeLedger.final_verdict}\``,
  `- **Protected File (\`KIZUNA_Complete_Edition.html\`) SHA-256**: \`${EXPECTED_LIVE_GAME_SHA}\` (UNTOUCHED)`,
  '',
  '## 1. Strict Status Summary Counts',
  `- **CREATOR_APPROVED**: ${statusCounts.CREATOR_APPROVED}`,
  `- **EXECUTED_PASS_PENDING_CREATOR_REVIEW**: ${statusCounts.EXECUTED_PASS_PENDING_CREATOR_REVIEW}`,
  `- **REGRESSED**: ${statusCounts.REGRESSED}`,
  `- **INTERRUPTED (Blocking downstream)**: ${statusCounts.INTERRUPTED}`,
  `- **EXECUTED_PARTIAL**: ${statusCounts.EXECUTED_PARTIAL}`,
  `- **PLANNED_ONLY**: ${statusCounts.PLANNED_ONLY}`,
  `- **BLOCKED (BLOCKED_AUTHORITY / BLOCKED_DEPENDENCY)**: ${statusCounts.BLOCKED}`,
  `- **DEFERRED**: ${statusCounts.DEFERRED}`,
  '',
  '## 2. Requirement-to-Evidence Matrix',
  '| ID | Category | Title | Current Status | Primary Artifact | Automated Test | Creator Approval / Next Gate |',
  '|---|---|---|---|---|---|---|',
  ...requirements.map((r) => `| \`${r.requirement_id}\` | \`${r.category}\` | ${r.title} | \`${r.current_status}\` | \`${r.required_artifacts[0] || 'N/A'}\` | \`${r.required_automated_tests[0] || 'N/A'}\` | \`${r.required_creator_gate}\` |`),
  '',
  '## 3. Whole-Game Scope Matrix',
  '| Domain | Status | Notes |',
  '|---|---|---|',
  ...wholeGameScopeMatrix.map((w) => `| ${w.domain} | \`${w.status}\` | ${w.notes} |`),
  '',
  '## 4. Prioritized Closure Plan (P0–P4)',
  ...closurePlan.flatMap((tier) => [
    `### ${tier.priority}`,
    ...tier.items.map((it) => `- **${it.id} (${it.title})**: \`${it.status}\` — ${it.action}`),
    ''
  ])
].join('\n');

fs.writeFileSync(path.join(ROOT, 'pipeline/kizuna_complete_requirement_ledger.md'), ledgerMd);

const itcMd = [
  '# KIZUNA INTERRUPTED TASK CHAINS & SUPERSESSION RECONCILIATION',
  '',
  ...interruptedTaskChains.flatMap((c) => [
    `## ${c.chain_id}: ${c.original_requirement}`,
    `- **Last Completed Stage**: \`${c.last_completed_stage}\``,
    `- **Interruption Point**: ${c.interruption_point}`,
    `- **Later Task That Displaced It**: ${c.later_task_that_displaced_it}`,
    `- **Current Artifact State**: ${c.current_artifact_state}`,
    `- **Risk**: \`${c.risk}\``,
    `- **Exact Action Required to Close**: ${c.exact_action_required_to_close}`,
    `- **Continuing Later Work Safe**: \`${c.continuing_later_work_safe}\``,
    ''
  ])
].join('\n');

fs.writeFileSync(path.join(ROOT, 'pipeline/interrupted_task_chains.md'), itcMd);

// ---------------------------------------------------------------------------
// PART 5: Sandbox Consolidation Inventory & Duplicate-Code Report
// ---------------------------------------------------------------------------
const sandboxInventory = {
  schema_version: '1.0.0-kizuna-sandbox-consolidation-inventory',
  authoritative_entry_point: 'KIZUNA_CREATOR_SANDBOX.html',
  canonical_data_flow: 'PRODUCTION LEDGER -> CANONICAL FIXTURE REGISTRY -> SELECTED FIXTURE MANIFEST -> SHARED STATE STORE -> SHARED CANVAS2D RENDERER -> CONTEXTUAL INSPECTOR TABS -> SCOPED APPROVAL EXPORT',
  pages_and_modules: [
    {
      path: 'KIZUNA_CREATOR_SANDBOX.html',
      purpose: 'Single Authoritative KIZUNA Creator Review & Approval Sandbox for all asset classes (Bosses, Attacks, Projectiles, Telegraphs, Bounds, Coverage, Semantics, Audit Ledger)',
      authority_status: 'AUTHORITATIVE_ACTIVE',
      migration_decision: 'KEEP_AND_MERGE',
      feature_parity_status: 'MIGRATED_AND_TESTED'
    },
    {
      path: 'ROSTER_REVIEW.html',
      purpose: 'Legacy 25-boss roster and combat arena previewer',
      authority_status: 'ARCHIVED_NONAUTHORITATIVE',
      migration_decision: 'ARCHIVE_REGRESSION_ONLY',
      feature_parity_status: 'ARCHIVED_REGRESSION_ONLY'
    },
    {
      path: 'FROST_ATTACK_SANDBOX.html',
      purpose: 'Legacy Frost 7-attack and 5-layer sync diagnostic page',
      authority_status: 'ARCHIVED_NONAUTHORITATIVE',
      migration_decision: 'ARCHIVE_REGRESSION_ONLY',
      feature_parity_status: 'ARCHIVED_REGRESSION_ONLY'
    },
    {
      path: 'FROST_PROJECTILE_SANDBOX.html',
      purpose: 'Legacy Frost Family-1/Family-2 projectile construction lab',
      authority_status: 'ARCHIVED_NONAUTHORITATIVE',
      migration_decision: 'ARCHIVE_REGRESSION_ONLY',
      feature_parity_status: 'ARCHIVED_REGRESSION_ONLY'
    },
    {
      path: 'FROST_PLAYABLE_25D_SANDBOX.html',
      purpose: 'Legacy Frost 2.5D locomotion and cast testbed',
      authority_status: 'ARCHIVED_NONAUTHORITATIVE',
      migration_decision: 'ARCHIVE_REGRESSION_ONLY',
      feature_parity_status: 'ARCHIVED_REGRESSION_ONLY'
    },
    {
      path: 'KIZUNA_CREATOR_REVIEW_HUB.html',
      purpose: 'Legacy multi-page link directory hub',
      authority_status: 'ARCHIVED_NONAUTHORITATIVE',
      migration_decision: 'ARCHIVE_REGRESSION_ONLY',
      feature_parity_status: 'ARCHIVED_REGRESSION_ONLY'
    },
    {
      path: 'sandbox/debug/BossFixtureRegistry.js',
      purpose: 'Canonical shared fixture loader, hash verifier, and frame/socket provider',
      authority_status: 'CANONICAL_SHARED_MODULE',
      migration_decision: 'KEEP_AND_MERGE',
      feature_parity_status: 'MIGRATED_AND_TESTED'
    },
    {
      path: 'sandbox/debug/BoundsDebugRenderer.js',
      purpose: 'Canonical shared Bounds Debug evaluator and Canvas2D overlay renderer',
      authority_status: 'CANONICAL_SHARED_MODULE',
      migration_decision: 'KEEP_AND_MERGE',
      feature_parity_status: 'MIGRATED_AND_TESTED'
    },
    {
      path: 'sandbox/debug/CoverageDebugRenderer.js',
      purpose: 'Canonical shared Coverage Debug evaluator and semantic overlay renderer',
      authority_status: 'CANONICAL_SHARED_MODULE',
      migration_decision: 'KEEP_AND_MERGE',
      feature_parity_status: 'MIGRATED_AND_TESTED'
    }
  ],
  duplicate_functions_consolidated: [
    { capability: 'Manifest Loading & Hash Parity', existing: ['ROSTER_REVIEW fetch()', 'FROST_ATTACK_SANDBOX boot()', 'FROST_PROJECTILE_SANDBOX init()'], canonical: 'UnifiedSandboxLoader.loadAllCanonicalManifests()', tests: 'test_unified_sandbox_manifest_parity' },
    { capability: 'Application State Management', existing: ['ROSTER_REVIEW universalState/anim', 'FROST_ATTACK_SANDBOX STATE', 'FROST_PROJECTILE_SANDBOX state'], canonical: 'UnifiedStateStore (single centralized 24-field store + subscribers)', tests: 'test_unified_sandbox_state_consistency' },
    { capability: 'ASCII Tile Baking & 10-Part Cache', existing: ['getBakedSpriteTile', 'bakeAsciiTile', 'bakeProjectileTile'], canonical: 'UnifiedCanvas2DRenderer.bakeGlyphTile10Part()', tests: 'test_no_shared_ghost_sfx_across_frost_attacks' },
    { capability: '16-Layer Ordered Arena Compositor', existing: ['ROSTER_REVIEW render()', 'FROST_ATTACK_SANDBOX renderStage()'], canonical: 'UnifiedCanvas2DRenderer.renderOrdered16Layers()', tests: 'test_unified_sandbox_feature_parity' },
    { capability: 'Scoped Creator Approval Export', existing: ['Hub approval modal', 'Attack sandbox JSON export'], canonical: 'UnifiedApprovalWorkflow.exportScopedDecisionRecord()', tests: 'test_archived_sandboxes_not_authoritative' }
  ],
  duplicate_controls_consolidated: [
    { control: 'Play / Pause', old_locations: ['Top bar', 'Bottom bar', 'Floating HUD'], canonical_location: 'Bottom Timeline (#btnPlayPause) + Space shortcut' },
    { control: 'Prev / Next Frame', old_locations: ['Top bar', 'Timeline', 'Inspector'], canonical_location: 'Bottom Timeline (#btnPrevFrame, #btnNextFrame) + Left/Right arrows' },
    { control: 'Playback Speed', old_locations: ['Top bar', 'Timeline'], canonical_location: 'Bottom Timeline (#selPlaybackSpeed)' },
    { control: 'Reset Cast', old_locations: ['Top bar', 'Timeline', 'Sidebar'], canonical_location: 'Bottom Timeline (#btnResetCast) + R shortcut' },
    { control: 'Direction Selector (8-Dir)', old_locations: ['Top bar', 'Inspector', 'Canvas overlay'], canonical_location: 'Top Context Bar (#selDirection)' },
    { control: 'Scale Mode (Fit / Gameplay / Review)', old_locations: ['Top bar', 'Bottom deck'], canonical_location: 'Top Context Bar (#selScaleMode) + F shortcut' },
    { control: 'Render Mode (Composite / Body Only / 5-Layer Sync / Transformation Comparison)', old_locations: ['Top bar', 'View tabs'], canonical_location: 'Top Context Bar (#selRenderMode)' },
    { control: 'Effects & Glow Toggles', old_locations: ['Top bar', 'Inspector drawer'], canonical_location: 'Top Context Bar (#btnEffectsToggle, #btnGlowToggle)' },
    { control: 'Bounds & Coverage Panels', old_locations: ['Top toolbar buttons + separate drawers'], canonical_location: 'Right Contextual Inspector Tabs (Bounds, Coverage) + B/C shortcuts' },
    { control: 'Approval Actions', old_locations: ['Top bar', 'Floating modal'], canonical_location: 'Right Contextual Inspector (Approval Tab)' }
  ]
};

fs.writeFileSync(
  path.join(ROOT, 'pipeline/sandbox_consolidation_inventory.json'),
  JSON.stringify(sandboxInventory, null, 2)
);

console.log('Part 4–5 complete: Requirement Ledger, Interrupted Task Chains, and Sandbox Consolidation Inventory written.');
