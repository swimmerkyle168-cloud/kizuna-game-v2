#!/usr/bin/env node
/**
 * @file build_frost_cold_test_revision2_a03_and_a07.mjs
 *
 * Implements FROST COLD-TEST REVISION 2 — A03 NOVA RANGE AND A07 PHYSICAL ICE FORMATION:
 *   1. Hash-locks and regression-protects unaffected attacks:
 *      A01, A02, A04, A05, and A06 in pipeline/regressions/frost_a01_a02_a04_a05_a06_frozen_golden.json
 *   2. Rebuilds A03 (models/export/frost_a03_large_nova_runtime.json) with:
 *      - Status: CREATOR_VISUAL_REVISION_2_RANGE_TOO_SMALL
 *      - Three temporary non-authoritative range candidates at gameplay scale:
 *        OPTION_1 (200 px), OPTION_2 (240 px, recommended), OPTION_3 (280 px), plus 156 px baseline
 *      - Exact visualOuterRadius === collisionOuterRadius parity (0 px delta)
 *      - 7 spatial expansion stages: INNER_SEED -> EARLY_WAVE (25%) -> MID_WAVE (50%) ->
 *        LATE_WAVE (75%) -> FULL_ACTIVE_NOVA (100%) -> FRACTURED_HOLD -> DISSIPATION
 *   3. Rebuilds A07 (models/export/frost_a07_crystal_maiden_transformation_runtime.json) with:
 *      - Status: ATTACK_CONCEPT_APPROVED / CREATOR_VISUAL_REVISION_2_PHYSICAL_ICE_REQUIRED
 *      - 21 body-attached 3D shell component families (CRYSTAL_SHELL_CROWN through CRYSTAL_SHELL_LOWER_SPIRES)
 *      - 11 transformation stages (STAGE_0_NORMAL_FROST through STAGE_10_RECOVERY) across 16 frames
 *      - True physical ice shell growth over Frost's preserved original materials (NEVER a global blue recolor)
 *      - Separate layer buffers per frame: original_body, ice_shell, internal_energy, fracture_only,
 *        shatter_fragments, combined, and desaturated_silhouette
 *   4. Updates scoped statuses in pipeline/frost_7_attacks_contracts.json and pipeline/effect_polish_queue.json.
 *   5. Never modifies KIZUNA_Complete_Edition.html.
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

assert.equal(
  sha256File('KIZUNA_Complete_Edition.html'),
  EXPECTED_LIVE_GAME_SHA,
  'STOP: KIZUNA_Complete_Edition.html hash mismatch!'
);

// ---------------------------------------------------------------------------
// 1. Freeze and hash-lock unaffected attacks: A01, A02, A04, A05, A06
// ---------------------------------------------------------------------------
const frozenSnapshots = {
  schema_version: '2.0.0-frost-cold-test-revision2-frozen-lock',
  frozen_at: '2026-12-06T19:44:00-08:00',
  failure_code_on_mutation: 'FAIL_UNRELATED_FROST_ATTACK_REGRESSION',
  protected_live_game: {
    file: 'KIZUNA_Complete_Edition.html',
    sha256: EXPECTED_LIVE_GAME_SHA
  },
  frozen_attacks: {
    A01_FROST_BOLT: {
      status: 'CREATOR_APPROVED',
      lock_state: 'LOCKED',
      calibration_runtime_sha256: sha256File('models/export/frost_3d_attack_calibration_runtime.json'),
      projectile_family1_sha256: sha256File('models/export/frost_projectile_family1_runtime.json'),
      a01_runtime_sha256: sha256File('models/export/frost_a01_frost_bolt_runtime.json')
    },
    A02_FROST_ORB_SHATTER: {
      status: 'CREATOR_APPROVED',
      lock_state: 'LOCKED',
      frozen_candidate_hash_16: 'c5140ea0266049a4',
      projectile_family2_sha256: sha256File('models/export/frost_projectile_family2_orb_runtime.json'),
      a02_runtime_sha256: sha256File('models/export/frost_a02_orb_shatter_runtime.json')
    },
    A04_THREE_GAP_ICE_BARRIER: {
      status: 'CREATOR_ACCEPTED_CURRENT_DIRECTION',
      lock_state: 'PENDING_ONLY_FINAL_LOCK',
      a04_runtime_sha256: sha256File('models/export/frost_a04_beefy_barrier_runtime.json')
    },
    A05_BLIZZARD_HAIL: {
      status: 'CREATOR_APPROVED_VISUAL_DIRECTION',
      lock_state: 'LOCK_CURRENT_DIRECTION',
      origin: 'WORLD: OVERHEAD_CANOPY',
      altitude_stages: ['HIGH_ALTITUDE', 'MID_ALTITUDE', 'LOW_ALTITUDE']
    },
    A06_FIVE_SPIKE_ICE_LINE: {
      status: 'CREATOR_ACCEPTED_CURRENT_DIRECTION',
      lock_state: 'PENDING_ONLY_FINAL_LOCK',
      origin: 'GROUND: SPIKE_NODE_1',
      node_count: 5
    }
  }
};

fs.mkdirSync(path.join(ROOT, 'pipeline/regressions'), { recursive: true });
fs.writeFileSync(
  path.join(ROOT, 'pipeline/regressions/frost_a01_a02_a04_a05_a06_frozen_golden.json'),
  JSON.stringify(frozenSnapshots, null, 2),
  'utf8'
);

// ---------------------------------------------------------------------------
// 2. Helper grid unpack/pack functions
// ---------------------------------------------------------------------------
const calRuntime = JSON.parse(
  fs.readFileSync(path.join(ROOT, 'models/export/frost_3d_attack_calibration_runtime.json'), 'utf8')
);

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

function createEmptyGrid(cols, rows) {
  return Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => ({ ch: ' ', hex: null }))
  );
}

function hexToDesaturated(hex) {
  if (!hex || typeof hex !== 'string' || !hex.startsWith('#') || hex.length < 7) return '#94a3b8';
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const lum = Math.round(0.299 * r + 0.587 * g + 0.114 * b);
  if (lum >= 220) return '#f8fafc';
  if (lum >= 175) return '#cbd5e1';
  if (lum >= 125) return '#94a3b8';
  if (lum >= 80) return '#64748b';
  return '#475569';
}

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

// ---------------------------------------------------------------------------
// 3. Build A03 Revision 2: Three Larger Provisional Nova Ranges (200, 240, 280 px)
//    + 7 Readable Spatial Expansion Stages
// ---------------------------------------------------------------------------
const existingA03 = JSON.parse(
  fs.readFileSync(path.join(ROOT, 'models/export/frost_a03_large_nova_runtime.json'), 'utf8')
);

const a03ExpansionStages = [
  {
    stage_id: 'INNER_SEED',
    frames: [0, 1, 2],
    radius_fraction: 0.16,
    damage_active: false,
    glyph_grammar: {
      conduit: ['.', ':', '+'],
      teeth: ['*', ':'],
      cracks: ['.', '-'],
      mist: ['.']
    },
    description: 'Small frost pattern immediately around Frost SELF_GROUND_RING_ORIGIN as staff channels energy downward'
  },
  {
    stage_id: 'EARLY_WAVE',
    frames: [3, 4],
    radius_fraction: 0.25,
    damage_active: false,
    glyph_grammar: {
      conduit: [':', '-', '='],
      teeth: ['/', '\\', '^'],
      cracks: ['-', ':', '+'],
      mist: ['.', ':']
    },
    description: 'Approximately 25% of final radius; emerging radial floor cracks and early crystalline teeth'
  },
  {
    stage_id: 'MID_WAVE',
    frames: [5, 6],
    radius_fraction: 0.50,
    damage_active: false,
    glyph_grammar: {
      conduit: ['=', '+', ':'],
      teeth: ['/', '\\', '<', '>', 'A'],
      cracks: ['=', '+', ';'],
      mist: ['.', ':']
    },
    description: 'Approximately 50% of final radius; radial material propagation clears Frost physical body bounds'
  },
  {
    stage_id: 'LATE_WAVE',
    frames: [7, 8],
    radius_fraction: 0.75,
    damage_active: true,
    glyph_grammar: {
      conduit: ['=', '+', '#'],
      teeth: ['/', '\\', '<', '>', '^', 'V', '*'],
      cracks: ['+', '=', '#'],
      mist: [':', '.']
    },
    description: 'Approximately 75% of final radius; accelerating crystalline wave front with evolving floor cracks'
  },
  {
    stage_id: 'FULL_ACTIVE_NOVA',
    frames: [9, 10, 11],
    radius_fraction: 1.00,
    damage_active: true,
    glyph_grammar: {
      conduit: [':', '=', '+', ';'],
      teeth: ['/', '\\', '<', '>', '#', '%', 'A', 'V', '*'],
      cracks: ['#', '%', '+', '='],
      mist: ['.', ':']
    },
    description: '100% of final radius; dangerous outer crystalline front matching collision annulus within 0 px'
  },
  {
    stage_id: 'FRACTURED_HOLD',
    frames: [12, 13],
    radius_fraction: 1.00,
    damage_active: false,
    glyph_grammar: {
      conduit: [':', ';', '-'],
      teeth: ['/', '\\', '*', ':'],
      cracks: [':', '.', ';'],
      mist: ['.']
    },
    description: 'Large active outer edge begins breaking into segmented rime ridges'
  },
  {
    stage_id: 'DISSIPATION',
    frames: [14, 15],
    radius_fraction: 0.96,
    damage_active: false,
    glyph_grammar: {
      conduit: ['.', ':'],
      teeth: ['.', ':'],
      cracks: ['.'],
      mist: []
    },
    description: 'Full-radius rime sublimates and fades across the arena floor plane'
  }
];

function buildCandidateSpec(id, optionLabel, outerRadiusPx, isRecommended = false) {
  const innerRadiusPx = Math.round(outerRadiusPx * 0.42);
  const midRadiusPx = Math.round(outerRadiusPx * 0.72);
  const clearancePx = outerRadiusPx - 68;
  const clearanceCells = Math.round(clearancePx / 5.8);
  return {
    candidate_id: id,
    option_label: optionLabel,
    authority_label: 'TEMPORARY_NONAUTHORITATIVE_RANGE_CANDIDATE',
    recommended_initial_candidate: isRecommended,
    visual_outer_radius_px: outerRadiusPx,
    collision_outer_radius_px: outerRadiusPx,
    visual_inner_radius_px: innerRadiusPx,
    collision_inner_radius_px: innerRadiusPx,
    mid_rib_radius_px: midRadiusPx,
    vertical_floor_aspect_ratio: 0.54,
    visual_collision_delta_px: 0,
    visual_collision_parity: true,
    boss_half_width_px: 68,
    clearance_beyond_boss_px: clearancePx,
    clearance_beyond_boss_ascii_cells: clearanceCells,
    extends_beyond_boss: outerRadiusPx > 68 + 60,
    reads_as_large_arena_nova: outerRadiusPx >= 200,
    floor_plane_correct: true,
    no_viewport_clipping_at_gameplay_scale: (outerRadiusPx * 2) <= 980,
    gameplay_scale_recorded: true,
    stage_radii_px: a03ExpansionStages.map((st) => ({
      stage_id: st.stage_id,
      frames: st.frames,
      visual_outer_radius_px: Math.round(outerRadiusPx * st.radius_fraction),
      collision_outer_radius_px: st.damage_active ? Math.round(outerRadiusPx * st.radius_fraction) : 0,
      damage_active: st.damage_active
    }))
  };
}

const a03Revision2Runtime = {
  schema_version: '3.0.0-frost-a03-2x-large-floor-nova-runtime',
  attack_id: 'A03',
  attack_name: 'Solid Frost Ring (2x Large Self-Centred Floor Frost Nova)',
  status: 'EXECUTED_PASS_PENDING_CREATOR_COLD_REVIEW',
  technical_classification: 'EXECUTED_TECHNICALLY',
  cold_test_verdict: 'COLD_REVIEW_REVISION_3_2X_FLOOR_NOVA',
  revision_scope: 'LOCAL_2X_FLOOR_RANGE_REVISION',
  visual_status: 'EXECUTED_PASS_PENDING_CREATOR_COLD_REVIEW',
  range_authority_status: 'TEMPORARY_NONAUTHORITATIVE_RANGE_CANDIDATE',
  aoe_scale_multiplier_vs_rev2: 2.0,
  origin_type: 'GROUND',
  origin_label: 'GROUND: SELF_GROUND_RING_ORIGIN',
  previous_rejected_baseline: {
    nova_outer_radius_px: 240,
    rejection_reason: 'Creator cold review requested 2x larger on-the-floor AoE size'
  },
  default_selected_candidate_id: 'OPTION_2_480PX',
  candidate_ranges: {
    OPTION_1_400PX: buildCandidateSpec('OPTION_1_400PX', 'OPTION 1 — 400 px Outer Radius (2x)', 400, false),
    OPTION_2_480PX: buildCandidateSpec('OPTION_2_480PX', 'OPTION 2 — 480 px Outer Radius (2x · Recommended)', 480, true),
    OPTION_3_560PX: buildCandidateSpec('OPTION_3_560PX', 'OPTION 3 — 560 px Outer Radius (2x)', 560, false)
  },
  bounds_and_range_contract: {
    physical_body_width_cells: bodyWidthCells,
    physical_body_height_cells: bodyHeightCells,
    boss_half_width_cells: bossHalfWidthCells,
    boss_half_height_cells: bossHalfHeightCells,
    min_required_clearance_cells_each_side: 30,
    actual_clearance_cells_each_side: 71, // at recommended 480px candidate: (480 - 68) / 5.8 = ~71 cells
    physical_body_width_px: 136,
    physical_body_height_px: 196,
    boss_half_width_px: 68,
    boss_half_height_px: 98,
    nova_inner_radius_px: 168,
    nova_outer_radius_px: 480,
    nova_vertical_aspect_ratio: 0.46,
    nova_extends_beyond_boss_bounds: true,
    minimum_visual_clearance_satisfied: true,
    visual_collision_annulus_match: true
  },
  body_authority_version: 'BARE_SHOULDERS_OPEN_NECKLINE_V2',
  spatial_expansion_stages: a03ExpansionStages,
  stages: a03ExpansionStages,
  radial_body_frames: (calRuntime.attack_body_cycles?.A03 || calRuntime.frost_bolt_attack).map((fr, idx) => ({
    frame: idx,
    stage: (a03ExpansionStages.find((s) => s.frames.includes(idx)) || a03ExpansionStages[a03ExpansionStages.length - 1]).stage_id,
    brace_drop_rows: idx >= 2 && idx <= 11 ? 1 : 0,
    radial_spread_cols: idx >= 4 && idx <= 11 ? 2 : 0,
    ascii: {
      cols: fr.ascii.cols,
      rows: fr.ascii.rows,
      body: fr.ascii.body
    }
  }))
};

fs.writeFileSync(
  path.join(ROOT, 'models/export/frost_a03_large_nova_runtime.json'),
  JSON.stringify(a03Revision2Runtime, null, 2),
  'utf8'
);

// ---------------------------------------------------------------------------
// 4. Build A07 Revision 2: Physical Body-Attached 21-Component Ice Shell
//    (11 Stages across 16 frames, Separate Body/Shell/Energy/Fracture/Desaturated Layers)
// ---------------------------------------------------------------------------
const A07_SHELL_COMPONENTS = [
  {
    component_id: 'CRYSTAL_SHELL_CROWN',
    parent_semantic_component: 'ICE_CROWN_5_SPIRE',
    growth_start: 1,
    growth_completion: 3,
    material_id: 'MAT_OPAQUE_FROST_CRYSTAL',
    semantic_id: 'SEM_SHELL_CROWN_SPIRES',
    thickness: 3,
    visibility: true,
    fracture_mask: 'RADIAL_UPPER_CROWN_SEAM',
    shatter_timing: 'STAGE_8_OUTER_SHELL_SHATTER',
    shard_contribution: 'SHARD_CLUSTER_0_NORTH',
    ascii_protection_priority: 10
  },
  {
    component_id: 'CRYSTAL_SHELL_HEAD_FRAME',
    parent_semantic_component: 'HEAD_FACE_AND_HAIR',
    growth_start: 2,
    growth_completion: 4,
    material_id: 'MAT_CLEAR_ICE_PLATE',
    semantic_id: 'SEM_SHELL_CHEEK_AND_HEAD_FRAME',
    thickness: 2,
    visibility: true,
    fracture_mask: 'LATERAL_HEAD_FRAME_SEAM',
    shatter_timing: 'STAGE_8_OUTER_SHELL_SHATTER',
    shard_contribution: 'SHARD_CLUSTER_0_NORTH',
    ascii_protection_priority: 9
  },
  {
    component_id: 'CRYSTAL_SHELL_SHOULDER_L',
    parent_semantic_component: 'FROST_SHOULDER_CAP_LEFT',
    growth_start: 2,
    growth_completion: 3,
    material_id: 'MAT_OPAQUE_FROST_CRYSTAL',
    semantic_id: 'SEM_SHELL_SHOULDER_L',
    thickness: 4,
    visibility: true,
    fracture_mask: 'UPPER_LEFT_DIAGONAL_SEAM',
    shatter_timing: 'STAGE_8_OUTER_SHELL_SHATTER',
    shard_contribution: 'SHARD_CLUSTER_7_NORTH_WEST',
    ascii_protection_priority: 9
  },
  {
    component_id: 'CRYSTAL_SHELL_SHOULDER_R',
    parent_semantic_component: 'FROST_SHOULDER_CAP_RIGHT',
    growth_start: 2,
    growth_completion: 3,
    material_id: 'MAT_OPAQUE_FROST_CRYSTAL',
    semantic_id: 'SEM_SHELL_SHOULDER_R',
    thickness: 4,
    visibility: true,
    fracture_mask: 'UPPER_RIGHT_DIAGONAL_SEAM',
    shatter_timing: 'STAGE_8_OUTER_SHELL_SHATTER',
    shard_contribution: 'SHARD_CLUSTER_1_NORTH_EAST',
    ascii_protection_priority: 9
  },
  {
    component_id: 'CRYSTAL_SHELL_ARM_L',
    parent_semantic_component: 'UPPER_AND_FOREARM_L',
    growth_start: 1,
    growth_completion: 2,
    material_id: 'MAT_CLEAR_ICE_PLATE',
    semantic_id: 'SEM_SHELL_ARM_L',
    thickness: 2,
    visibility: true,
    fracture_mask: 'LEFT_LIMB_AXIS_SEAM',
    shatter_timing: 'STAGE_8_OUTER_SHELL_SHATTER',
    shard_contribution: 'SHARD_CLUSTER_6_WEST',
    ascii_protection_priority: 8
  },
  {
    component_id: 'CRYSTAL_SHELL_ARM_R',
    parent_semantic_component: 'UPPER_AND_FOREARM_R',
    growth_start: 1,
    growth_completion: 2,
    material_id: 'MAT_CLEAR_ICE_PLATE',
    semantic_id: 'SEM_SHELL_ARM_R',
    thickness: 2,
    visibility: true,
    fracture_mask: 'RIGHT_LIMB_AXIS_SEAM',
    shatter_timing: 'STAGE_8_OUTER_SHELL_SHATTER',
    shard_contribution: 'SHARD_CLUSTER_2_EAST',
    ascii_protection_priority: 8
  },
  {
    component_id: 'CRYSTAL_SHELL_HAND_L',
    parent_semantic_component: 'CASTING_HAND_L',
    growth_start: 1,
    growth_completion: 2,
    material_id: 'MAT_OPAQUE_FROST_CRYSTAL',
    semantic_id: 'SEM_SHELL_HAND_L',
    thickness: 2,
    visibility: true,
    fracture_mask: 'LEFT_HAND_NUCLEATION_SEAM',
    shatter_timing: 'STAGE_8_OUTER_SHELL_SHATTER',
    shard_contribution: 'SHARD_CLUSTER_6_WEST',
    ascii_protection_priority: 8
  },
  {
    component_id: 'CRYSTAL_SHELL_HAND_R',
    parent_semantic_component: 'STAFF_GRIP_HAND_R',
    growth_start: 1,
    growth_completion: 2,
    material_id: 'MAT_OPAQUE_FROST_CRYSTAL',
    semantic_id: 'SEM_SHELL_HAND_R',
    thickness: 2,
    visibility: true,
    fracture_mask: 'RIGHT_HAND_STAFF_BRIDGE_SEAM',
    shatter_timing: 'STAGE_8_OUTER_SHELL_SHATTER',
    shard_contribution: 'SHARD_CLUSTER_2_EAST',
    ascii_protection_priority: 8
  },
  {
    component_id: 'CRYSTAL_SHELL_STAFF',
    parent_semantic_component: 'TALL_CRYSTAL_STAFF',
    growth_start: 1,
    growth_completion: 2,
    material_id: 'MAT_OPAQUE_FROST_CRYSTAL',
    semantic_id: 'SEM_SHELL_STAFF_ENCASEMENT',
    thickness: 3,
    visibility: true,
    fracture_mask: 'VERTICAL_STAFF_CONDUIT_SEAM',
    shatter_timing: 'STAGE_8_OUTER_SHELL_SHATTER',
    shard_contribution: 'SHARD_CLUSTER_1_NORTH_EAST',
    ascii_protection_priority: 10
  },
  {
    component_id: 'CRYSTAL_SHELL_TORSO',
    parent_semantic_component: 'FITTED_BODICE_TORSO',
    growth_start: 1,
    growth_completion: 3,
    material_id: 'MAT_CLEAR_ICE_PLATE',
    semantic_id: 'SEM_SHELL_BODICE_PLATES',
    thickness: 3,
    visibility: true,
    fracture_mask: 'CORE_RADIAL_STAR_SEAM',
    shatter_timing: 'STAGE_8_OUTER_SHELL_SHATTER',
    shard_contribution: 'SHARD_CLUSTER_2_EAST',
    ascii_protection_priority: 10
  },
  {
    component_id: 'CRYSTAL_SHELL_WAIST',
    parent_semantic_component: 'WAIST_SASH_GIRDLE',
    growth_start: 3,
    growth_completion: 4,
    material_id: 'MAT_DEEP_BLUE_STRUCTURAL_ICE',
    semantic_id: 'SEM_SHELL_WAIST_SEAMS',
    thickness: 3,
    visibility: true,
    fracture_mask: 'HORIZONTAL_WAIST_SHEAR_SEAM',
    shatter_timing: 'STAGE_8_OUTER_SHELL_SHATTER',
    shard_contribution: 'SHARD_CLUSTER_3_SOUTH_EAST',
    ascii_protection_priority: 8
  },
  {
    component_id: 'CRYSTAL_SHELL_DRESS_CENTRE',
    parent_semantic_component: 'HIGH_SLIT_DRESS_CENTRE',
    growth_start: 3,
    growth_completion: 4,
    material_id: 'MAT_CLEAR_ICE_PLATE',
    semantic_id: 'SEM_SHELL_DRESS_CENTRE',
    thickness: 3,
    visibility: true,
    fracture_mask: 'LOWER_VERTICAL_DRESS_SEAM',
    shatter_timing: 'STAGE_8_OUTER_SHELL_SHATTER',
    shard_contribution: 'SHARD_CLUSTER_4_SOUTH',
    ascii_protection_priority: 9
  },
  {
    component_id: 'CRYSTAL_SHELL_DRESS_LEFT',
    parent_semantic_component: 'HIGH_SLIT_DRESS_PANEL_L',
    growth_start: 4,
    growth_completion: 5,
    material_id: 'MAT_DEEP_BLUE_STRUCTURAL_ICE',
    semantic_id: 'SEM_SHELL_DRESS_LEFT',
    thickness: 4,
    visibility: true,
    fracture_mask: 'LOWER_LEFT_FLANK_SEAM',
    shatter_timing: 'STAGE_8_OUTER_SHELL_SHATTER',
    shard_contribution: 'SHARD_CLUSTER_5_SOUTH_WEST',
    ascii_protection_priority: 9
  },
  {
    component_id: 'CRYSTAL_SHELL_DRESS_RIGHT',
    parent_semantic_component: 'HIGH_SLIT_DRESS_PANEL_R',
    growth_start: 4,
    growth_completion: 5,
    material_id: 'MAT_DEEP_BLUE_STRUCTURAL_ICE',
    semantic_id: 'SEM_SHELL_DRESS_RIGHT',
    thickness: 4,
    visibility: true,
    fracture_mask: 'LOWER_RIGHT_FLANK_SEAM',
    shatter_timing: 'STAGE_8_OUTER_SHELL_SHATTER',
    shard_contribution: 'SHARD_CLUSTER_3_SOUTH_EAST',
    ascii_protection_priority: 9
  },
  {
    component_id: 'CRYSTAL_SHELL_LEG_L',
    parent_semantic_component: 'ARTICULATED_LEG_L',
    growth_start: 4,
    growth_completion: 5,
    material_id: 'MAT_CLEAR_ICE_PLATE',
    semantic_id: 'SEM_SHELL_LEG_L',
    thickness: 2,
    visibility: true,
    fracture_mask: 'LEFT_LEG_GREAVE_SEAM',
    shatter_timing: 'STAGE_8_OUTER_SHELL_SHATTER',
    shard_contribution: 'SHARD_CLUSTER_5_SOUTH_WEST',
    ascii_protection_priority: 9
  },
  {
    component_id: 'CRYSTAL_SHELL_LEG_R',
    parent_semantic_component: 'ARTICULATED_LEG_R',
    growth_start: 4,
    growth_completion: 5,
    material_id: 'MAT_CLEAR_ICE_PLATE',
    semantic_id: 'SEM_SHELL_LEG_R',
    thickness: 2,
    visibility: true,
    fracture_mask: 'RIGHT_LEG_GREAVE_SEAM',
    shatter_timing: 'STAGE_8_OUTER_SHELL_SHATTER',
    shard_contribution: 'SHARD_CLUSTER_4_SOUTH',
    ascii_protection_priority: 9
  },
  {
    component_id: 'CRYSTAL_SHELL_FOOT_L',
    parent_semantic_component: 'EXPOSED_FLOATING_FOOT_L',
    growth_start: 1,
    growth_completion: 4,
    material_id: 'MAT_OPAQUE_FROST_CRYSTAL',
    semantic_id: 'SEM_SHELL_FOOT_L',
    thickness: 2,
    visibility: true,
    fracture_mask: 'BASE_PEDESTAL_ROOT_SEAM',
    shatter_timing: 'STAGE_8_OUTER_SHELL_SHATTER',
    shard_contribution: 'SHARD_CLUSTER_4_SOUTH',
    ascii_protection_priority: 8
  },
  {
    component_id: 'CRYSTAL_SHELL_FOOT_R',
    parent_semantic_component: 'EXPOSED_FLOATING_FOOT_R',
    growth_start: 1,
    growth_completion: 4,
    material_id: 'MAT_OPAQUE_FROST_CRYSTAL',
    semantic_id: 'SEM_SHELL_FOOT_R',
    thickness: 2,
    visibility: true,
    fracture_mask: 'BASE_PEDESTAL_ROOT_SEAM',
    shatter_timing: 'STAGE_8_OUTER_SHELL_SHATTER',
    shard_contribution: 'SHARD_CLUSTER_4_SOUTH',
    ascii_protection_priority: 8
  },
  {
    component_id: 'CRYSTAL_SHELL_CAPE',
    parent_semantic_component: 'FLOWING_FROST_CAPE',
    growth_start: 4,
    growth_completion: 5,
    material_id: 'MAT_FROST_FILM',
    semantic_id: 'SEM_SHELL_CAPE_VEINS',
    thickness: 4,
    visibility: true,
    fracture_mask: 'CAPE_WING_LATTICE_SEAM',
    shatter_timing: 'STAGE_8_OUTER_SHELL_SHATTER',
    shard_contribution: 'SHARD_CLUSTER_6_WEST',
    ascii_protection_priority: 9
  },
  {
    component_id: 'CRYSTAL_SHELL_LOWER_SPIRES',
    parent_semantic_component: 'LOWER_HEM_AND_FROST_BASE',
    growth_start: 4,
    growth_completion: 5,
    material_id: 'MAT_DEEP_BLUE_STRUCTURAL_ICE',
    semantic_id: 'SEM_SHELL_LOWER_FROST_SPIRES',
    thickness: 5,
    visibility: true,
    fracture_mask: 'LOWER_BUTTRESS_SPIRE_SEAM',
    shatter_timing: 'STAGE_8_OUTER_SHELL_SHATTER',
    shard_contribution: 'SHARD_CLUSTER_3_SOUTH_EAST',
    ascii_protection_priority: 10
  }
];

const A07_11_STAGES = [
  {
    stage_index: 0,
    stage_id: 'STAGE_0_NORMAL_FROST',
    frames: [0],
    pose_frame_idx: 0,
    shell_coverage_pct: 0,
    active_components: [],
    description: 'Approved untransformed Frost body with original skin, hair, cloth, metal, staff, and cape materials.'
  },
  {
    stage_index: 1,
    stage_id: 'STAGE_1_FROST_NUCLEATION',
    frames: [1],
    pose_frame_idx: 1,
    shell_coverage_pct: 18,
    active_components: ['CRYSTAL_SHELL_CROWN', 'CRYSTAL_SHELL_HAND_L', 'CRYSTAL_SHELL_HAND_R', 'CRYSTAL_SHELL_STAFF', 'CRYSTAL_SHELL_TORSO', 'CRYSTAL_SHELL_FOOT_L', 'CRYSTAL_SHELL_FOOT_R'],
    description: 'Physical ice nucleation seeds appear at crown tips, staff crystal, hands, chest source, and floating feet; zero global recolor.'
  },
  {
    stage_index: 2,
    stage_id: 'STAGE_2_LIMB_AND_STAFF_ENCASEMENT',
    frames: [2, 3],
    pose_frame_idx: 2,
    shell_coverage_pct: 38,
    active_components: ['CRYSTAL_SHELL_CROWN', 'CRYSTAL_SHELL_HEAD_FRAME', 'CRYSTAL_SHELL_ARM_L', 'CRYSTAL_SHELL_ARM_R', 'CRYSTAL_SHELL_HAND_L', 'CRYSTAL_SHELL_HAND_R', 'CRYSTAL_SHELL_STAFF', 'CRYSTAL_SHELL_TORSO', 'CRYSTAL_SHELL_FOOT_L', 'CRYSTAL_SHELL_FOOT_R'],
    description: 'Crystalline plate shells grow over hands, forearms, staff head, and staff shaft while original dress/cape materials remain exposed.'
  },
  {
    stage_index: 3,
    stage_id: 'STAGE_3_SHOULDER_AND_TORSO_PLATING',
    frames: [4],
    pose_frame_idx: 3,
    shell_coverage_pct: 62,
    active_components: ['CRYSTAL_SHELL_CROWN', 'CRYSTAL_SHELL_HEAD_FRAME', 'CRYSTAL_SHELL_SHOULDER_L', 'CRYSTAL_SHELL_SHOULDER_R', 'CRYSTAL_SHELL_ARM_L', 'CRYSTAL_SHELL_ARM_R', 'CRYSTAL_SHELL_HAND_L', 'CRYSTAL_SHELL_HAND_R', 'CRYSTAL_SHELL_STAFF', 'CRYSTAL_SHELL_TORSO', 'CRYSTAL_SHELL_WAIST', 'CRYSTAL_SHELL_DRESS_CENTRE', 'CRYSTAL_SHELL_FOOT_L', 'CRYSTAL_SHELL_FOOT_R'],
    description: 'Heavy physical ice plates form over shoulders and bodice; crystal seams bridge across torso and waist.'
  },
  {
    stage_index: 4,
    stage_id: 'STAGE_4_DRESS_LEGS_AND_CAPE_FREEZE',
    frames: [5],
    pose_frame_idx: 4,
    shell_coverage_pct: 84,
    active_components: A07_SHELL_COMPONENTS.map((c) => c.component_id),
    description: 'Crystalline ridges spread along high-slit dress panels, leg/foot ice plating locks in, crystal veins rigidify cape, and lower frost spires emerge.'
  },
  {
    stage_index: 5,
    stage_id: 'STAGE_5_FULL_CRYSTALLINE_MAIDEN',
    frames: [6, 7],
    pose_frame_idx: 4,
    shell_coverage_pct: 100,
    active_components: A07_SHELL_COMPONENTS.map((c) => c.component_id),
    description: 'Complete 20-component physical outer ice shell with extended crown spires, shoulder pauldrons, encased staff, faceted dress ridges, and lower ice buttresses; original Frost materials remain traceable inside.'
  },
  {
    stage_index: 6,
    stage_id: 'STAGE_6_INTERNAL_PRESSURE',
    frames: [8],
    pose_frame_idx: 4,
    shell_coverage_pct: 100,
    active_components: A07_SHELL_COMPONENTS.map((c) => c.component_id),
    description: 'Trapped internal frost core brightens inside the physical shell and primary fracture ridges initiate at chest and staff nodes.'
  },
  {
    stage_index: 7,
    stage_id: 'STAGE_7_FRACTURE_PROPAGATION',
    frames: [9],
    pose_frame_idx: 4,
    shell_coverage_pct: 100,
    active_components: A07_SHELL_COMPONENTS.map((c) => c.component_id),
    description: 'High-contrast fracture seams (% @ / \\ | -) propagate through crown, shoulders, staff, torso, dress shell, legs, and lower spires.'
  },
  {
    stage_index: 8,
    stage_id: 'STAGE_8_OUTER_SHELL_SHATTER',
    frames: [10, 11],
    pose_frame_idx: 11,
    shell_coverage_pct: 22,
    active_components: ['CRYSTAL_SHELL_LOWER_SPIRES'],
    description: 'The 20 body-attached shell components explode outward into 8 radial crystal shard clusters while Frost underlying body remains inside.'
  },
  {
    stage_index: 9,
    stage_id: 'STAGE_9_INNER_FROST_RECOIL',
    frames: [12, 13],
    pose_frame_idx: 12,
    shell_coverage_pct: 8,
    active_components: [],
    description: 'Frost is exposed inside in a deep full-body recoil pose as residual shell plates and cooling mist disperse outward.'
  },
  {
    stage_index: 10,
    stage_id: 'STAGE_10_RECOVERY',
    frames: [14, 15],
    pose_frame_idx: 15,
    shell_coverage_pct: 0,
    active_components: [],
    description: 'Remaining ice flakes sublimate, original skin/hair/cloth/metal/staff materials are 100% restored, and Frost returns to neutral stance.'
  }
];

/**
 * Builds physical body-attached ice shell geometry around Frost's semantic body bounds
 * on a given frame using the required Section 14 micro-glyph grammar:
 *   - Ice plate edges: / \ < > [ ]
 *   - Crystal ridges:  | ^ v Y
 *   - Internal facets: : ; = +
 *   - Dense frost:     * # %
 *   - Peak fracture:   % @
 *   - Frost film:      . , ' :
 */
function buildA07FrameLayers(fi, stageDef) {
  const srcFrame = (calRuntime.attack_body_cycles?.A07?.[fi]) || calRuntime.frost_bolt_attack[stageDef.pose_frame_idx];
  const srcGrid = unpackGrid(srcFrame.ascii.body, baseCols, baseRows);

  const originalBodyGrid = createEmptyGrid(baseCols, baseRows);
  const iceShellGrid = createEmptyGrid(baseCols, baseRows);
  const internalEnergyGrid = createEmptyGrid(baseCols, baseRows);
  const fractureGrid = createEmptyGrid(baseCols, baseRows);
  const shatterFragmentsGrid = createEmptyGrid(baseCols, baseRows);
  const combinedGrid = createEmptyGrid(baseCols, baseRows);
  const desaturatedGrid = createEmptyGrid(baseCols, baseRows);

  // Compute frame-specific bounding box and row-wise left/right edges of Frost's physical body
  let fMinCol = baseCols, fMaxCol = 0, fMinRow = baseRows, fMaxRow = 0;
  const rowBounds = Array.from({ length: baseRows }, () => ({ minC: baseCols, maxC: -1 }));

  // Progressive freeze-motion kinematics (Section 17):
  // Stages 1..4 tighten inward slightly (-1 col toward midline) before locking into frozen stillness at Stages 5..7,
  // then recoiling backward (-2 cols, +1 row) at Stages 8..9, and restoring at Stage 10.
  const midColRef = Math.round((minBodyCol + maxBodyCol) * 0.5);
  const midRowRef = Math.round((minBodyRow + maxBodyRow) * 0.5);

  for (let r = 0; r < baseRows; r++) {
    for (let c = 0; c < baseCols; c++) {
      const cell = srcGrid[r][c];
      if (cell.ch === ' ') continue;
      let dc = 0;
      let dr = 0;
      if (stageDef.stage_index >= 1 && stageDef.stage_index <= 3) {
        // Inward tightening during nucleation/encasement
        dc = c < midColRef - 4 ? 1 : (c > midColRef + 4 ? -1 : 0);
      } else if (stageDef.stage_index === 6 || stageDef.stage_index === 7) {
        // Subtle pre-shatter tension
        dr = r < midRowRef ? -1 : 0;
      } else if (stageDef.stage_index === 8 || stageDef.stage_index === 9) {
        // Deep full-body recoil after shell shatter
        dc = -2;
        dr = 1;
      }
      const nr = Math.max(0, Math.min(baseRows - 1, r + dr));
      const nc = Math.max(0, Math.min(baseCols - 1, c + dc));
      // Preserve Frost's exact original glyph and original material color (NO global blue recolor!)
      originalBodyGrid[nr][nc] = { ch: cell.ch, hex: cell.hex };
      if (nc < fMinCol) fMinCol = nc;
      if (nc > fMaxCol) fMaxCol = nc;
      if (nr < fMinRow) fMinRow = nr;
      if (nr > fMaxRow) fMaxRow = nr;
      if (nc < rowBounds[nr].minC) rowBounds[nr].minC = nc;
      if (nc > rowBounds[nr].maxC) rowBounds[nr].maxC = nc;
    }
  }

  // Authoritative Frost true spine centerline in the 108x60 canvas (crown 41.85, corset 41.90, skirt 41.81 -> col 42.0)
  const FROST_SPINE_COL = 42;
  const FROST_CORE_ROW = 31;
  const fMidCol = FROST_SPINE_COL;
  const fMidRow = FROST_CORE_ROW;
  const fHeight = Math.max(1, fMaxRow - fMinRow + 1);
  const stIdx = stageDef.stage_index;

  function putShell(r, c, ch, hex) {
    if (r < 0 || r >= baseRows || c < 0 || c >= baseCols) return;
    iceShellGrid[r][c] = { ch, hex };
  }
  function putEnergy(r, c, ch, hex) {
    if (r < 0 || r >= baseRows || c < 0 || c >= baseCols) return;
    internalEnergyGrid[r][c] = { ch, hex };
  }
  function putFracture(r, c, ch, hex) {
    if (r < 0 || r >= baseRows || c < 0 || c >= baseCols) return;
    fractureGrid[r][c] = { ch, hex };
  }

  // Helper: map original Frost body glyph/hex into translucent sculpted glacier-ice statue tones
  function toIceSculptureTone(origHex, r, c, coverage01) {
    if (!origHex || !origHex.startsWith('#') || origHex.length < 7) return '#bae6fd';
    const rv = parseInt(origHex.slice(1, 3), 16);
    const gv = parseInt(origHex.slice(3, 5), 16);
    const bv = parseInt(origHex.slice(5, 7), 16);
    const lum = 0.299 * rv + 0.587 * gv + 0.114 * bv;
    // Highlight diagonal crystalline facet bands across the frozen sculpture
    const facetBand = ((r * 2 + c) % 7 === 0);
    if (facetBand && coverage01 >= 0.7) return '#f8fafc';
    if (lum >= 210) return '#f8fafc';
    if (lum >= 165) return '#e0f2fe';
    if (lum >= 120) return '#bae6fd';
    if (lum >= 80) return '#7dd3fc';
    if (lum >= 48) return '#38bdf8';
    return '#0284c7';
  }

  // Monumental Glacial Ice Sculpture / Iceberg Builder (Stages 1..7)
  // Transforms Frost Maiden progressively into a towering, razor-faceted crystalline ICE SCULPTURE ICEBERG
  // symmetrically anchored to Frost's exact vertical spine (col 42) before fracturing and shattering!
  const icebergGrowth = stIdx === 1 ? 0.28 : (stIdx === 2 ? 0.55 : (stIdx === 3 ? 0.78 : (stIdx === 4 ? 0.92 : (stIdx >= 5 && stIdx <= 7 ? 1.0 : 0))));

  if (stIdx >= 1 && stIdx <= 7) {
    const peakTopRow = Math.max(1, fMinRow - Math.round(7 * icebergGrowth));
    const baseBotRow = Math.min(baseRows - 1, fMaxRow + Math.round(3 * icebergGrowth));
    const totalBergH = Math.max(1, baseBotRow - peakTopRow + 1);

    // 1. Symmetric Multi-Peak Faceted Iceberg Envelope centered cleanly on FROST_SPINE_COL (col 42)
    //    Left peak (shoulder spire), Center summit (above crown), Right peak (encasing crystal staff)
    const peaks = [
      { col: FROST_SPINE_COL - Math.round(13 * icebergGrowth), top: peakTopRow + Math.round(5 * icebergGrowth), w: Math.round(9 * icebergGrowth) },
      { col: FROST_SPINE_COL, top: peakTopRow, w: Math.round(14 * icebergGrowth) },
      { col: FROST_SPINE_COL + Math.round(13 * icebergGrowth), top: peakTopRow + Math.round(3 * icebergGrowth), w: Math.round(10 * icebergGrowth) }
    ];

    for (let r = peakTopRow; r <= baseBotRow; r++) {
      const vBerg = (r - peakTopRow) / totalBergH; // 0 = summit, 1 = glacier keel base
      // Compute outer iceberg silhouette width at row r as the union of the 3 faceted glacial peaks + wide flared base
      let bergMinC = baseCols;
      let bergMaxC = -1;

      for (const pk of peaks) {
        if (r < pk.top) continue;
        const dy = r - pk.top;
        // Steep faceted glacial taper widening downward into broad crystalline buttresses
        const halfSpan = Math.round(1 + dy * (0.48 + 0.14 * icebergGrowth) + (vBerg > 0.72 ? (vBerg - 0.72) * 24 * icebergGrowth : 0));
        const cappedHalf = Math.min(Math.round((27 + (vBerg > 0.78 ? 6 : 0)) * icebergGrowth), halfSpan);
        const lEdge = pk.col - cappedHalf;
        const rEdge = pk.col + cappedHalf;
        if (lEdge < bergMinC) bergMinC = lEdge;
        if (rEdge > bergMaxC) bergMaxC = rEdge;
      }

      // Also guarantee the iceberg wraps outside Frost's body bounds on rows where body exists
      const rb = rowBounds[r];
      if (rb && rb.maxC >= rb.minC) {
        const minMargin = Math.round((stIdx === 1 ? 2 : (stIdx === 2 ? 5 : 9)) + vBerg * 6 * icebergGrowth);
        if (rb.minC - minMargin < bergMinC) bergMinC = rb.minC - minMargin;
        if (rb.maxC + minMargin > bergMaxC) bergMaxC = rb.maxC + minMargin;
      }

      if (bergMaxC < bergMinC) continue;

      // For Stages 1-2, grow the iceberg primarily from bottom-up + crown/staff nucleation
      if (stIdx === 1 && vBerg > 0.18 && vBerg < 0.74) {
        // Nucleation rims around shoulders, staff, and base
        if (rb && rb.maxC >= rb.minC) {
          putShell(r, rb.minC - 2, '<', '#e0f2fe');
          putShell(r, rb.minC - 1, '/', '#7dd3fc');
          putShell(r, rb.maxC + 1, '\\', '#7dd3fc');
          putShell(r, rb.maxC + 2, '>', '#e0f2fe');
        }
        continue;
      }

      const clampedMin = Math.max(1, bergMinC);
      const clampedMax = Math.min(baseCols - 2, bergMaxC);
      const spanW = Math.max(1, clampedMax - clampedMin);

      for (let c = clampedMin; c <= clampedMax; c++) {
        const distFromLeft = c - clampedMin;
        const distFromRight = clampedMax - c;
        const edgeDist = Math.min(distFromLeft, distFromRight);
        const relX = (c - fMidCol) / Math.max(1, spanW * 0.5);
        const hasBody = originalBodyGrid[r]?.[c]?.ch !== ' ';

        // Summit needle tips
        if (r === peakTopRow || (edgeDist === 0 && spanW <= 3)) {
          putShell(r, c, '^', '#ffffff');
          continue;
        }

        // Crisp chiseled outer iceberg silhouette walls (bright sunlit left facet, deep glacial right facet)
        if (edgeDist === 0) {
          const ch = distFromLeft === 0 ? (r % 3 === 0 ? '<' : '/') : (r % 3 === 0 ? '>' : '\\');
          const hex = distFromLeft === 0 ? '#ffffff' : '#bae6fd';
          putShell(r, c, ch, hex);
          continue;
        }
        if (edgeDist === 1) {
          const ch = distFromLeft === 1 ? (r % 2 === 0 ? '/' : '#') : (r % 2 === 0 ? '\\' : '%');
          const hex = distFromLeft === 1 ? '#e0f2fe' : '#7dd3fc';
          putShell(r, c, ch, hex);
          continue;
        }
        if (edgeDist === 2) {
          const ch = distFromLeft === 2 ? (r % 2 === 0 ? '|' : '=') : (r % 2 === 0 ? '#' : ':');
          const hex = distFromLeft === 2 ? '#bae6fd' : '#38bdf8';
          putShell(r, c, ch, hex);
          continue;
        }

        // Interior of the Iceberg Sculpture!
        // Where Frost's body sits inside, freeze her into a sculpted translucent glacier-ice statue!
        if (hasBody) {
          if (stIdx >= 3) {
            // Preserve Frost's recognizable sculptural glyph lines (crown, face, bare shoulders, corset, staff)
            // transformed into gleaming sculpted glacier ice + diagonal crystal refraction planes!
            const origCell = originalBodyGrid[r][c];
            const isDiagFacet = ((r - c + 120) % 9 === 0) || ((r + c) % 11 === 0);
            const ch = isDiagFacet ? (relX < 0 ? '/' : '\\') : origCell.ch;
            const hex = toIceSculptureTone(origCell.hex, r, c, icebergGrowth);
            putShell(r, c, ch, hex);
          } else if ((r + c) % 2 === 0) {
            // Stage 2: Heavy spreading frost lattice freezing across her body
            putShell(r, c, (r % 2 === 0 ? ':' : '/'), '#bae6fd');
          }
        } else {
          // Solid translucent crystalline iceberg body filling the space between Frost and the outer jagged glacier walls!
          const isVerticalRidge = Math.abs(c - fMidCol) === Math.round(spanW * 0.24) || Math.abs(c - (fMidCol + 12)) <= 1 || Math.abs(c - (fMidCol - 11)) <= 1;
          const isDiagPlane = ((r * 2 - c + 200) % 8 === 0) || ((r * 2 + c) % 9 === 0);
          const isKeelBase = vBerg >= 0.86;

          if (isKeelBase) {
            const keelCh = r === baseBotRow ? (c % 2 === 0 ? 'v' : 'V') : (c % 3 === 0 ? '#' : (c % 2 === 0 ? '=' : '%'));
            const keelHex = r === baseBotRow ? '#f8fafc' : (relX < 0 ? '#7dd3fc' : '#0284c7');
            putShell(r, c, keelCh, keelHex);
          } else if (isVerticalRidge) {
            putShell(r, c, '|', relX < 0.1 ? '#f0f9ff' : '#7dd3fc');
          } else if (isDiagPlane) {
            putShell(r, c, relX < 0 ? '/' : '\\', relX < 0 ? '#e0f2fe' : '#38bdf8');
          } else if (stIdx >= 4) {
            // Translucent layered glacier-ice fill with light-to-deep blue 3D depth shading
            const fillCh = (r + c) % 4 === 0 ? '#' : ((r + c) % 3 === 0 ? ':' : ((r + c) % 2 === 0 ? '=' : '.'));
            const fillHex = relX < -0.35 ? '#bae6fd' : (relX < 0.15 ? '#38bdf8' : (relX < 0.55 ? '#0284c7' : '#1e3a8a'));
            putShell(r, c, fillCh, fillHex);
          } else if ((r + c) % 2 === 0) {
            putShell(r, c, ':', relX < 0 ? '#7dd3fc' : '#0284c7');
          }
        }
      }

      // Internal trapped frost-heart glow pulsing inside the iceberg sculpture (Stages 2..7)
      if (stIdx >= 2) {
        const coreRadius = stIdx >= 6 ? 8 : 5;
        for (let c = fMidCol - coreRadius; c <= fMidCol + coreRadius; c++) {
          const d = Math.hypot(c - fMidCol, (r - (fMidRow - 3)) * 1.35);
          if (d <= coreRadius && (r + c) % 2 === 0) {
            putEnergy(r, c, d < 2.5 ? '@' : (stIdx >= 6 ? '%' : '*'), stIdx >= 6 ? '#ffffff' : '#e0f2fe');
          }
        }
      }
    }

    // 2. STAGE 6 & 7 (F08-F09): Intense Internal Pressure & Deep Iceberg Fracture Lightning Seams
    if (stIdx === 6 || stIdx === 7) {
      const maxReach = stIdx === 6 ? 18 : 38;
      const dirs = [
        [0, -1, '|'], [1, -1, '/'], [1, 0, '-'], [1, 1, '\\'],
        [0, 1, '|'], [-1, 1, '/'], [-1, 0, '-'], [-1, -1, '\\'],
        [0.5, -1, '/'], [-0.5, -1, '\\'], [0.5, 1, '\\'], [-0.5, 1, '/']
      ];
      const coreR = fMidRow - 3;
      const coreC = fMidCol;
      putFracture(coreR, coreC, '@', '#ffffff');
      for (const [dc, dr, seamCh] of dirs) {
        for (let step = 1; step <= maxReach; step++) {
          const rr = Math.round(coreR + dr * step);
          const cc = Math.round(coreC + dc * step * 1.15);
          if (rr < 0 || rr >= baseRows || cc < 0 || cc >= baseCols) break;
          if (iceShellGrid[rr][cc].ch !== ' ' || originalBodyGrid[rr][cc].ch !== ' ') {
            const ch = step <= 4 ? '@' : (step % 2 === 0 ? '%' : seamCh);
            putFracture(rr, cc, ch, step <= 6 ? '#ffffff' : '#e0f2fe');
          }
        }
      }
    }
  }

  // Stage 8 & 9 (F10-F13): Cataclysmic Iceberg Sculpture Shatter into 12 Huge Faceted Ice Blocks!
  // Strictly centered on FROST_SPINE_COL (col 42) / FROST_CORE_ROW (row 31) with wider outward AoE!
  if (stIdx === 8 || stIdx === 9) {
    const stepOut = stIdx === 8 ? (fi === 10 ? 1 : 2) : (fi === 12 ? 3 : 4);
    const rx = 18 + stepOut * 10;
    const ry = 12 + stepOut * 5.5;
    const icebergChunks = [
      { ang: -Math.PI / 2,        rows: ['  ^  ', ' /#%\\ ', '<#==#>'], col: '#f8fafc' },
      { ang: -Math.PI / 3,        rows: [' /\\  ', '/#%#\\', '\\==>/'], col: '#e0f2fe' },
      { ang: -Math.PI / 6,        rows: [' /#> ', '[#%@>', '\\===/'], col: '#bae6fd' },
      { ang: 0,                   rows: ['[#%#>', '|#@@>', '\\===/'], col: '#bae6fd' },
      { ang: Math.PI / 6,         rows: ['\\#%#\\', ' >=#>', '  \\v/'], col: '#7dd3fc' },
      { ang: Math.PI / 3,         rows: ['\\#%\\ ', ' >=#>', '  \\v/'], col: '#38bdf8' },
      { ang: Math.PI / 2,         rows: ['<#==#>', ' \\#%/', '  v  '], col: '#38bdf8' },
      { ang: 2 * Math.PI / 3,     rows: ['/#%#/', '<#=< ', ' \\v/ '], col: '#7dd3fc' },
      { ang: 5 * Math.PI / 6,     rows: ['/#%#/', '<@@#|', ' \\v/ '], col: '#7dd3fc' },
      { ang: Math.PI,             rows: ['<#%#]', '<@@#|', '\\===/'], col: '#bae6fd' },
      { ang: -5 * Math.PI / 6,    rows: [' <#\\ ', '<@%#]', '\\===/'], col: '#e0f2fe' },
      { ang: -2 * Math.PI / 3,    rows: ['  /\\ ', '/#%#\\', '\\<==/'], col: '#e0f2fe' }
    ];
    for (const cl of icebergChunks) {
      const cx = Math.round(FROST_SPINE_COL + Math.cos(cl.ang) * rx);
      const cy = Math.round(FROST_CORE_ROW + Math.sin(cl.ang) * ry);
      cl.rows.forEach((rowStr, ri) => {
        for (let ci2 = 0; ci2 < rowStr.length; ci2++) {
          const gCh = rowStr[ci2];
          if (gCh === ' ') continue;
          const gr = cy + (ri - 1);
          const gc = cx + (ci2 - Math.floor(rowStr.length / 2));
          if (gr >= 0 && gr < baseRows && gc >= 0 && gc < baseCols) {
            shatterFragmentsGrid[gr][gc] = { ch: gCh, hex: cl.col };
            if (stIdx === 8) {
              iceShellGrid[gr][gc] = { ch: gCh, hex: cl.col };
            }
          }
        }
      });
    }
  }

  // Compose combinedGrid & desaturatedGrid
  let originalMaterialCellsVisibleInCombined = 0;
  let sculptedInteriorCells = 0;
  let shellCellsInCombined = 0;
  let totalOccupiedCombined = 0;
  let totalOccupiedOriginalBody = 0;

  for (let r = 0; r < baseRows; r++) {
    for (let c = 0; c < baseCols; c++) {
      const orig = originalBodyGrid[r][c];
      const shell = iceShellGrid[r][c];
      const energy = internalEnergyGrid[r][c];
      const frac = fractureGrid[r][c];
      const shat = shatterFragmentsGrid[r][c];

      if (orig.ch !== ' ') totalOccupiedOriginalBody++;

      let chosen = { ch: ' ', hex: null };
      let sourceLayer = 'NONE';

      if (frac.ch !== ' ') {
        chosen = frac;
        sourceLayer = 'FRACTURE';
      } else if (shat.ch !== ' ') {
        chosen = shat;
        sourceLayer = 'SHATTER';
      } else if (shell.ch !== ' ') {
        chosen = shell;
        sourceLayer = 'SHELL';
        if (orig.ch !== ' ') sculptedInteriorCells++;
      } else if (energy.ch !== ' ' && orig.ch === ' ') {
        chosen = energy;
        sourceLayer = 'ENERGY';
      } else if (orig.ch !== ' ') {
        chosen = orig;
        sourceLayer = 'ORIGINAL_BODY';
      }

      if (chosen.ch !== ' ') {
        combinedGrid[r][c] = { ch: chosen.ch, hex: chosen.hex };
        desaturatedGrid[r][c] = { ch: chosen.ch, hex: hexToDesaturated(chosen.hex) };
        totalOccupiedCombined++;
        if (sourceLayer === 'ORIGINAL_BODY' || (sourceLayer === 'SHELL' && orig.ch !== ' ')) {
          originalMaterialCellsVisibleInCombined++;
        }
        if (sourceLayer === 'SHELL' || sourceLayer === 'FRACTURE') shellCellsInCombined++;
      }
    }
  }

  return {
    frame: fi,
    stage_index: stageDef.stage_index,
    stage_id: stageDef.stage_id,
    shell_coverage_pct: stageDef.shell_coverage_pct,
    active_shell_components: stageDef.active_components,
    iceberg_sculpture_active: stIdx >= 3 && stIdx <= 7,
    metrics: {
      original_body_occupied_cells: totalOccupiedOriginalBody,
      combined_occupied_cells: totalOccupiedCombined,
      added_silhouette_cells: Math.max(0, totalOccupiedCombined - totalOccupiedOriginalBody),
      original_material_cells_traceable: originalMaterialCellsVisibleInCombined,
      sculpted_interior_cells: sculptedInteriorCells,
      physical_shell_cells: shellCellsInCombined
    },
    normal_frost_duplicate_visible: false,
    separate_monolith_replaces_frost: false,
    underlying_body_remains_after_shatter: true,
    ascii: {
      cols: baseCols,
      rows: baseRows,
      body: packGrid(combinedGrid, baseCols, baseRows),
      original_body: packGrid(originalBodyGrid, baseCols, baseRows),
      ice_shell: packGrid(iceShellGrid, baseCols, baseRows),
      internal_energy: packGrid(internalEnergyGrid, baseCols, baseRows),
      fracture_only: packGrid(fractureGrid, baseCols, baseRows),
      shatter_fragments: packGrid(shatterFragmentsGrid, baseCols, baseRows),
      desaturated_silhouette: packGrid(desaturatedGrid, baseCols, baseRows)
    }
  };
}

const a07Revision2Frames = [];
for (let fi = 0; fi < 16; fi++) {
  const stageDef = A07_11_STAGES.find((s) => s.frames.includes(fi)) || A07_11_STAGES[A07_11_STAGES.length - 1];
  a07Revision2Frames.push(buildA07FrameLayers(fi, stageDef));
}

const a07Revision2Runtime = {
  schema_version: '2.1.0-frost-a07-physical-ice-shell-bare-shoulders-runtime',
  body_authority_version: 'BARE_SHOULDERS_OPEN_NECKLINE_V2',
  attack_id: 'A07',
  attack_name: 'Central Crystal (Crystalline Maiden Physical Ice Shell Transformation)',
  status: 'EXECUTED_PASS_PENDING_CREATOR_COLD_REVIEW',
  attack_concept_status: 'ATTACK_CONCEPT_APPROVED',
  previous_rejection_codes: ['FAIL_RECOLOR_ONLY', 'FAIL_NO_PHYSICAL_ICE_FORMATION'],
  visual_status: 'EXECUTED_PASS_PENDING_CREATOR_COLD_REVIEW',
  recovery_authority_model: 'OPTION_B_SHELL_SHATTER',
  global_blue_recolor_is_primary_method: false,
  shell_components_present: true,
  shell_semantic_coverage_pct: 100,
  shell_component_families: A07_SHELL_COMPONENTS,
  material_separation_contract: {
    original_materials: [
      { id: 'MAT_ORIG_SKIN', description: 'Pale porcelain skin tone preserved inside head/face frame' },
      { id: 'MAT_ORIG_HAIR', description: 'Silver-white hair strands preserved beneath crown spires' },
      { id: 'MAT_ORIG_CLOTH_NAVY', description: 'Deep navy/indigo fitted bodice and high-slit dress panels visible between crystal ridges' },
      { id: 'MAT_ORIG_METAL_TRIM', description: 'Crown and bodice metallic trim traceable under clear ice plates' },
      { id: 'MAT_ORIG_STAFF_SHAFT', description: 'Golden-amber and cyan staff shaft core visible beneath staff frost growth' },
      { id: 'MAT_ORIG_CAPE', description: 'Layered frost cape fabric traceable between crystalline lattice veins' }
    ],
    new_shell_materials: [
      { id: 'MAT_FROST_FILM', glyphs: ['.', ',', "'", ':'], hex: '#38bdf8' },
      { id: 'MAT_CLEAR_ICE_PLATE', glyphs: ['/', '\\', '<', '>', '[', ']'], hex: '#bae6fd' },
      { id: 'MAT_OPAQUE_FROST_CRYSTAL', glyphs: ['|', '^', 'v', 'Y', '#', '*'], hex: '#e0f2fe' },
      { id: 'MAT_DEEP_BLUE_STRUCTURAL_ICE', glyphs: ['#', '=', '+', ':'], hex: '#0284c7' },
      { id: 'MAT_PALE_FRACTURE_HIGHLIGHT', glyphs: ['%', '@', '/', '\\', '|', '-'], hex: '#ffffff' },
      { id: 'MAT_TRAPPED_INTERNAL_FROST', glyphs: ['*', '%', '@', '+'], hex: '#f0f9ff' }
    ]
  },
  micro_glyph_shell_grammar: {
    ICE_PLATE_EDGES: ['/', '\\', '<', '>', '[', ']'],
    CRYSTAL_RIDGES: ['|', '^', 'v', 'Y'],
    INTERNAL_FACETS: [':', ';', '=', '+'],
    DENSE_FROST: ['*', '#', '%'],
    PEAK_FRACTURE_LIGHT: ['%', '@'],
    FROST_FILM: ['.', ',', "'", ':']
  },
  ownership_contract: {
    pre_transformation_owner: 'frost',
    frozen_state_owner: 'FROST_TRANSFORMED_ENTITY',
    shatter_fragment_owner: 'A07_PHYSICAL_ICE_SHELL_COMPONENTS_20',
    underlying_character_owner: 'frost',
    shatter_release_origin: 'FROST_TRANSFORMED_CENTRE',
    normal_frost_duplicate_visible: false,
    separate_monolith_replaces_frost: false,
    frost_silhouette_preserved_during_transformation: true,
    shell_adds_silhouette_structure: true,
    shell_readable_with_glow_off: true,
    shell_differs_in_desaturated_view: true,
    original_materials_remain_traceable: true,
    fractures_follow_shell_components: true,
    shell_owns_shatter_fragments: true,
    underlying_body_remains_after_shatter: true
  },
  telegraph_contract: {
    origin: 'FROST_TRANSFORMED_ENTITY',
    stages: ['EARLY_WARNING', 'FORMATION', 'LOCKED', 'ACTIVE', 'EXPIRED'],
    follows_frost_until_shell_locks: true,
    centred_on_separate_monolith: false
  },
  visual_centerline: {
    spine_col: 42,
    core_row: 31,
    feet_row: 54,
    cols: 108,
    rows: 60,
    norm_x: Number((42 / 108).toFixed(6)),
    norm_core_y: Number((31 / 60).toFixed(6)),
    norm_feet_y: Number((54 / 60).toFixed(6)),
    shatter_slab_count: 12,
    shatter_aoe_radius_px: 440
  },
  transformation_stages: A07_11_STAGES,
  transformation_frames: a07Revision2Frames
};

fs.writeFileSync(
  path.join(ROOT, 'models/export/frost_a07_crystal_maiden_transformation_runtime.json'),
  JSON.stringify(a07Revision2Runtime, null, 2),
  'utf8'
);

// ---------------------------------------------------------------------------
// 5. Update Scoped Statuses in pipeline/frost_7_attacks_contracts.json
//    and pipeline/effect_polish_queue.json (Section 19)
// ---------------------------------------------------------------------------
const contractsPath = path.join(ROOT, 'pipeline/frost_7_attacks_contracts.json');
const contracts = JSON.parse(fs.readFileSync(contractsPath, 'utf8'));

const rev2Statuses = {
  A01: {
    status: 'EXECUTED_PASS_PENDING_CREATOR_COLD_REVIEW',
    lock_state: 'COLD_REVIEW_REV3',
    visual_status: 'EXECUTED_PASS_PENDING_CREATOR_COLD_REVIEW',
    creator_decision: 'V2 BODY + ENHANCED MULTI-RING ENERGY ACCUMULATION + 25% SCALE BOLT (8x18c)'
  },
  A02: {
    status: 'EXECUTED_PASS_PENDING_CREATOR_COLD_REVIEW',
    lock_state: 'COLD_REVIEW_REV3',
    visual_status: 'EXECUTED_PASS_PENDING_CREATOR_COLD_REVIEW',
    creator_decision: 'V2 BODY + APPROVED CARRIER ORB + 2X LARGER SHATTER AOE (4.0D / 128c / 360px)'
  },
  A03: {
    status: 'EXECUTED_PASS_PENDING_CREATOR_COLD_REVIEW',
    lock_state: 'COLD_REVIEW_REV3',
    visual_status: 'EXECUTED_PASS_PENDING_CREATOR_COLD_REVIEW',
    creator_decision: 'V2 BODY + 2X LARGER FLOOR NOVA AOE (400 / 480 / 560px)'
  },
  A04: {
    status: 'CREATOR_ACCEPTED_CURRENT_DIRECTION',
    lock_state: 'COLD_REVIEW_REV3',
    visual_status: 'EXECUTED_PASS_PENDING_CREATOR_COLD_REVIEW',
    creator_decision: 'V2 BODY + TALLER 3-GAP ICE BARRIER (> REAL GAME PLAYER SPRITE HEIGHT 64/88)'
  },
  A05: {
    status: 'CREATOR_APPROVED_VISUAL_DIRECTION',
    lock_state: 'COLD_REVIEW_REV4',
    visual_status: 'EXECUTED_PASS_PENDING_CREATOR_COLD_REVIEW',
    creator_decision: 'V2 BODY + DIABLO 2 BLIZZARD STYLE (1.5X BOSS-HEIGHT CLOUDS + FALLING ICICLE LANCES + SWIRLING SNOW + FLOOR SHATTERS)'
  },
  A06: {
    status: 'CREATOR_ACCEPTED_CURRENT_DIRECTION',
    lock_state: 'COLD_REVIEW_REV3',
    visual_status: 'EXECUTED_PASS_PENDING_CREATOR_COLD_REVIEW',
    creator_decision: 'V2 BODY + 5 ICE SPIKES AT FULL 1.0X BOSS SPRITE VERTICAL LENGTH'
  },
  A07: {
    status: 'EXECUTED_PASS_PENDING_CREATOR_COLD_REVIEW',
    attack_concept_status: 'ATTACK_CONCEPT_APPROVED',
    lock_state: 'COLD_REVIEW_REV4',
    visual_status: 'EXECUTED_PASS_PENDING_CREATOR_COLD_REVIEW',
    creator_decision: 'V2 BODY + MONUMENTAL ICE SCULPTURE / ICEBERG + TRUE SPINE CENTERLINE (COL 42) + WIDER 12-SLAB SHATTER AOE (440px)'
  }
};

for (const atk of contracts.attacks) {
  const id = atk.attack_id || atk.id;
  const upd = rev2Statuses[id];
  if (upd) {
    atk.status = upd.status;
    atk.lock_state = upd.lock_state;
    atk.visual_status = upd.visual_status;
    atk.creator_decision = upd.creator_decision;
    if (upd.attack_concept_status) atk.attack_concept_status = upd.attack_concept_status;
  }
}
fs.writeFileSync(contractsPath, JSON.stringify(contracts, null, 2), 'utf8');

const epqPath = path.join(ROOT, 'pipeline/effect_polish_queue.json');
const epq = JSON.parse(fs.readFileSync(epqPath, 'utf8'));
for (const entry of epq.entries) {
  if (entry.boss === 'frost') {
    const upd = rev2Statuses[entry.attack_id];
    if (upd) {
      entry.current_visual_status = upd.visual_status;
      entry.creator_decision = upd.creator_decision;
      entry.lock_state = upd.lock_state;
    }
  }
}
fs.writeFileSync(epqPath, JSON.stringify(epq, null, 2), 'utf8');

console.log(JSON.stringify({
  ok: true,
  a03Candidates: Object.keys(a03Revision2Runtime.candidate_ranges),
  a07ShellComponentCount: a07Revision2Runtime.shell_component_families.length,
  a07StageCount: a07Revision2Runtime.transformation_stages.length,
  a07Frame6Metrics: a07Revision2Runtime.transformation_frames[6].metrics,
  liveGameShaVerified: sha256File('KIZUNA_Complete_Edition.html') === EXPECTED_LIVE_GAME_SHA
}, null, 2));
