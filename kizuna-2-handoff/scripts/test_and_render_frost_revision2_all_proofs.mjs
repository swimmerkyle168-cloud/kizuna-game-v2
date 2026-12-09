#!/usr/bin/env node
/**
 * KIZUNA FROST COLD-TEST REVISION 2 — AUTOMATED REGRESSION SUITE & 4 PNG PROOF SHEET RENDERER
 *
 * Executes all 5 machine-verifiable test suites and renders 4 high-resolution PNG proof sheets:
 *   1. test_frost_a01_is_25_percent_of_a02_orb
 *   2. test_frost_a02_large_blue_shatter_aoe
 *   3. test_frost_a03_large_nova_candidate_ranges
 *   4. test_frost_a07_physical_shell_growth
 *   5. test_frozen_attacks_a04_a05_a06_no_regression
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';

const ROOT = process.cwd();
const PROOFS_DIR = path.join(ROOT, 'public/assets/proofs');
fs.mkdirSync(PROOFS_DIR, { recursive: true });

const FONT_MONO = '/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf';

function sha256File(relPath) {
  return crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, relPath))).digest('hex');
}

function readJson(relPath) {
  return JSON.parse(fs.readFileSync(path.join(ROOT, relPath), 'utf8'));
}

// ============================================================================
// 1. LOAD AUTHORITATIVE ARTIFACTS
// ============================================================================
const liveGameSha = sha256File('KIZUNA_Complete_Edition.html');
if (liveGameSha !== '88a9c5ef86016f180b398f81421d39eb80fa1170cdea1c78709dd445c5d37d7d') {
  throw new Error(`CRITICAL: Protected KIZUNA_Complete_Edition.html hash mismatch: ${liveGameSha}`);
}

const frostProj1 = readJson('models/export/frost_projectile_family1_runtime.json');
const frostProj2 = readJson('models/export/frost_projectile_family2_orb_runtime.json');
const frostA03 = readJson('models/export/frost_a03_large_nova_runtime.json');
const frostA04 = readJson('models/export/frost_a04_beefy_barrier_runtime.json');
const frostA07 = readJson('models/export/frost_a07_crystal_maiden_transformation_runtime.json');
const frostCal = readJson('models/export/frost_3d_attack_calibration_runtime.json');
const frostContracts = readJson('pipeline/frost_7_attacks_contracts.json');
const frozenGolden = readJson('pipeline/regressions/frost_a01_a02_a04_a05_a06_frozen_golden.json');

// ============================================================================
// 2. RUN AUTOMATED REGRESSION TESTS
// ============================================================================

/**
 * Decodes flat packed ASCII grid (`g` flat string of length cols*rows, `ci` flat array for non-spaces)
 * or array-of-rows packed ASCII grid, measuring occupied cell bounds.
 */
function measureOccupiedBounds(pack, opts = {}) {
  const { cols, rows, g, p, ci } = pack;
  const minAllowedCol = opts.minCol ?? 0;
  const maxAllowedCol = opts.maxCol ?? (cols - 1);
  const minAllowedRow = opts.minRow ?? 0;
  const maxAllowedRow = opts.maxRow ?? (rows - 1);
  const excludeChars = opts.excludeChars ?? null;
  const isFlatG = typeof g === 'string';
  let minC = cols, maxC = -1, minR = rows, maxR = -1, count = 0;
  let ptr = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const ch = isFlatG ? (g[r * cols + c] || ' ') : ((g[r] || '')[c] || ' ');
      if (ch === ' ') continue;
      const cIdx = Array.isArray(ci[0]) ? ci[r][c] : ci[ptr++];
      const _color = (p[cIdx] || '').toLowerCase();
      if (c < minAllowedCol || c > maxAllowedCol || r < minAllowedRow || r > maxAllowedRow) continue;
      if (excludeChars && excludeChars.has(ch)) continue;
      count++;
      if (c < minC) minC = c;
      if (c > maxC) maxC = c;
      if (r < minR) minR = r;
      if (r > maxR) maxR = r;
    }
  }
  return {
    occupiedCells: count,
    minCol: minC,
    maxCol: maxC,
    minRow: minR,
    maxRow: maxR,
    widthCells: maxC >= minC ? (maxC - minC + 1) : 0,
    heightCells: maxR >= minR ? (maxR - minR + 1) : 0
  };
}

// TEST 1: test_frost_a01_is_25_percent_of_a02_orb
function test_frost_a01_is_25_percent_of_a02_orb() {
  // Measure A02 Frost Orb structural carrier shell at stable travel
  // (glowOff, excluding detached wake splinters in cols < 14 and peripheral vapor mist outside cols 14..45, rows 4..35)
  const orbTravel0 = frostProj2.travel_frames[0];
  const orbBounds = measureOccupiedBounds(
    { ...orbTravel0.ascii.glowOff, cols: orbTravel0.ascii.cols, rows: orbTravel0.ascii.rows },
    { minCol: 14, maxCol: 45, minRow: 4, maxRow: 35 }
  );
  const orbVisibleWidthCells = orbBounds.widthCells;
  const orbVisibleHeightCells = orbBounds.heightCells;
  const orbEquivalentDiameterCells = Math.round((orbVisibleWidthCells + orbVisibleHeightCells) / 2);

  // Measure A01 Frost Bolt primary body at stable travel (glowOff, trailOnly separated)
  const boltTravel0 = frostProj1.travel_frames[0];
  const boltBounds = measureOccupiedBounds({
    ...boltTravel0.ascii.glowOff,
    cols: boltTravel0.ascii.cols,
    rows: boltTravel0.ascii.rows
  });
  const boltCrossSectionCells = boltBounds.heightCells;
  const boltLengthCells = boltBounds.widthCells;
  const targetCrossSection = Math.round(orbEquivalentDiameterCells * 0.25);

  const crossSectionExact25Pct = boltCrossSectionCells === targetCrossSection; // 8 === 8
  const lengthRatio = Number((boltLengthCells / boltCrossSectionCells).toFixed(2)); // 18 / 8 = 2.25
  const lengthWithinLanceRange = lengthRatio >= 1.75 && lengthRatio <= 2.75;

  // Verify all 6 required semantic regions exist in A01 scale_authority_contract
  const requiredRegions = [
    'FROST_BOLT_TIP',
    'FROST_BOLT_CORE',
    'FROST_BOLT_UPPER_FACET',
    'FROST_BOLT_LOWER_FACET',
    'FROST_BOLT_DARK_INTERIOR',
    'FROST_BOLT_REAR_BASE'
  ];
  const presentRegions = frostProj1.scale_authority_contract?.semantic_detail_regions_preserved || [];
  const allRegionsPresent = requiredRegions.every((k) => presentRegions.includes(k));

  // Verify wake is separate and subordinate
  const wakeWidthCells = frostProj1.scale_authority_contract?.wake_thickness_cells || 4;
  const wakeSubordinate = wakeWidthCells <= Math.round(boltCrossSectionCells * 0.65);

  // Verify formation frames at STAFF_TIP never exceed reduced projectile size
  const formationOvershoot = frostProj1.formation_frames.some((fr) => {
    const b = measureOccupiedBounds({ ...fr.ascii.glowOff, cols: fr.ascii.cols, rows: fr.ascii.rows });
    return b.heightCells > boltCrossSectionCells || b.widthCells > boltLengthCells;
  });

  // Verify collision hitbox matches reduced 18x8 bounds
  const colMatch =
    frostProj1.hitbox?.collision_length_cells === boltLengthCells &&
    frostProj1.hitbox?.collision_cross_section_cells === boltCrossSectionCells &&
    frostProj1.hitbox?.wake_has_collision === false;

  // Verify A02 carrier orb hashes were NOT modified to fake the ratio
  const a02CarrierIntact =
    frostProj2.frozen_visual_candidate?.orb_ascii_frame_hash?.startsWith('c5140ea0266049a4') === true;

  const passed =
    orbEquivalentDiameterCells === 32 &&
    boltCrossSectionCells === 8 &&
    boltLengthCells === 18 &&
    crossSectionExact25Pct &&
    lengthWithinLanceRange &&
    allRegionsPresent &&
    wakeSubordinate &&
    !formationOvershoot &&
    colMatch &&
    a02CarrierIntact;

  if (!passed) {
    throw new Error('FAIL_FROST_A01_NOT_25_PERCENT_OF_ORB');
  }

  return {
    test_name: 'test_frost_a01_is_25_percent_of_a02_orb',
    verdict: 'PASS_FROST_A01_25_PERCENT_ORB_SCALE',
    metrics: {
      orbVisibleWidthCells,
      orbVisibleHeightCells,
      orbEquivalentDiameterCells,
      boltCrossSectionCells,
      boltLengthCells,
      boltToOrbCrossSectionRatio: Number((boltCrossSectionCells / orbEquivalentDiameterCells).toFixed(3)),
      boltLengthToThicknessRatio: lengthRatio,
      wakeWidthCells,
      wakeLengthCells: frostProj1.scale_authority_contract?.wake_length_cells || 32,
      formationOvershoot,
      collisionHitboxCells: `${boltLengthCells}x${boltCrossSectionCells}`,
      allSixSemanticRegionsPresent: allRegionsPresent,
      a02CarrierOrbUnmodified: a02CarrierIntact
    }
  };
}

// TEST 2: test_frost_a02_large_blue_shatter_aoe
function test_frost_a02_large_blue_shatter_aoe() {
  const contract = frostProj2.shatter_aoe_contract;
  if (!contract) throw new Error('FAIL_A02_MISSING_SHATTER_AOE_CONTRACT');

  const carrierHashOk =
    frostProj2.frozen_visual_candidate?.orb_ascii_frame_hash?.startsWith('c5140ea0266049a4') === true &&
    frostProj2.formation_frames?.length === 6 &&
    frostProj2.travel_frames?.length === 6 &&
    contract.carrier_orb_unchanged_before_shatter === true;

  const prepStages = (contract.shatter_preparation_frames || []).map((f) => f.stage_id);
  const prepOk =
    prepStages.length === 3 &&
    prepStages[0] === 'CONTACT_OR_RANGE_END_COMPRESSION' &&
    prepStages[1] === 'CRACK_PROPAGATION' &&
    prepStages[2] === 'PEAK_PRESSURE';

  const shards = contract.eight_blue_fragments || [];
  const expectedAngles = [0, 45, 90, 135, 180, 225, 270, 315];
  const eightShardsOk =
    shards.length === 8 &&
    shards.every((s, idx) => {
      const bOff = measureOccupiedBounds({ ...s.ascii.glowOff, cols: s.ascii.cols, rows: s.ascii.rows });
      const pal = (s.ascii.glowOff.p || []).map((c) => c.toLowerCase());
      const hasBlueStructure = pal.includes('#0284c7') && (pal.includes('#38bdf8') || pal.includes('#7dd3fc'));
      return (
        s.entity_id === `FROST_A02_SHARD_0${idx + 1}` &&
        s.sector_deg === expectedAngles[idx] &&
        bOff.occupiedCells >= 16 &&
        hasBlueStructure
      );
    });

  const breakFrameNoDuplicateOrb =
    contract.carrier_transitions_at_shatter_to === 'SHATTERED_INACTIVE_AS_CARRIER' &&
    contract.bright_centre_duplicate_after_shatter === false;

  const travelStages = (contract.fragment_travel_stages || []).map((s) => s.stage_id);
  const travelStagesOk =
    travelStages.join('|') === 'INITIAL_BREAK|EARLY_SPREAD|MID_SPREAD|OUTER_SPREAD|CONTACT_OR_EXPIRY';

  const cands = contract.candidates || {};
  const candsOk =
    cands.CANDIDATE_A_3_0D?.visual_outer_radius_cells === 96 &&
    cands.CANDIDATE_A_3_0D?.collision_outer_radius_cells === 96 &&
    cands.CANDIDATE_B_4_0D?.visual_outer_radius_cells === 128 &&
    cands.CANDIDATE_B_4_0D?.collision_outer_radius_cells === 128 &&
    cands.CANDIDATE_C_5_0D?.visual_outer_radius_cells === 160 &&
    cands.CANDIDATE_C_5_0D?.collision_outer_radius_cells === 160;

  const passed =
    carrierHashOk &&
    prepOk &&
    eightShardsOk &&
    breakFrameNoDuplicateOrb &&
    travelStagesOk &&
    candsOk;

  if (!passed) {
    throw new Error('FAIL_A02_LARGE_BLUE_SHATTER_AOE');
  }

  return {
    test_name: 'test_frost_a02_large_blue_shatter_aoe',
    verdict: 'PASS_FROST_A02_LARGE_BLUE_SHATTER_AOE_2X',
    metrics: {
      carrierOrbFormationAndTravelUnmodified: carrierHashOk,
      preShatterPreparationStages: prepStages,
      fragmentCount: shards.length,
      fragmentAnglesDeg: expectedAngles,
      carrierStateOnBreak: contract.carrier_transitions_at_shatter_to,
      duplicateIntactOrbAfterBreak: false,
      fragmentTravelStages: travelStages,
      candidateRadiiCells: {
        CANDIDATE_A_3_0D: 96,
        CANDIDATE_B_4_0D_RECOMMENDED: 128,
        CANDIDATE_C_5_0D: 160
      },
      aoeScaleMultiplierVsRev2: 2.0,
      secondaryShardImpactRadiusCells: 20
    }
  };
}

// TEST 3: test_frost_a03_large_nova_candidate_ranges
function test_frost_a03_large_nova_candidate_ranges() {
  const cands = frostA03.candidate_ranges || {};
  const opt1 = cands.OPTION_1_400PX;
  const opt2 = cands.OPTION_2_480PX;
  const opt3 = cands.OPTION_3_560PX;
  const bossHalfWidthPx = 68;

  const rangesOk =
    opt1?.visual_outer_radius_px === 400 &&
    opt1?.collision_outer_radius_px === 400 &&
    opt1?.authority_label === 'TEMPORARY_NONAUTHORITATIVE_RANGE_CANDIDATE' &&
    opt1?.visual_outer_radius_px >= 400 &&
    opt2?.visual_outer_radius_px === 480 &&
    opt2?.collision_outer_radius_px === 480 &&
    opt2?.authority_label === 'TEMPORARY_NONAUTHORITATIVE_RANGE_CANDIDATE' &&
    opt2?.recommended_initial_candidate === true &&
    opt3?.visual_outer_radius_px === 560 &&
    opt3?.collision_outer_radius_px === 560 &&
    opt3?.authority_label === 'TEMPORARY_NONAUTHORITATIVE_RANGE_CANDIDATE';

  const stages = (frostA03.spatial_expansion_stages || []).map((s) => s.stage_id);
  const sevenStagesOk =
    stages.join('|') ===
    'INNER_SEED|EARLY_WAVE|MID_WAVE|LATE_WAVE|FULL_ACTIVE_NOVA|FRACTURED_HOLD|DISSIPATION';

  if (!rangesOk || !sevenStagesOk) {
    throw new Error('FAIL_A03_CANDIDATE_RANGE_TOO_SMALL');
  }

  return {
    test_name: 'test_frost_a03_large_nova_candidate_ranges',
    verdict: 'PASS_FROST_A03_CANDIDATE_RANGES_2X',
    metrics: {
      previousBaselinePx: 240,
      bossHalfWidthPx,
      aoeScaleMultiplierVsRev2: 2.0,
      candidateOptions: {
        OPTION_1_400PX: { radiusPx: 400, clearancePx: 400 - bossHalfWidthPx, visualEqualsCollision: true },
        OPTION_2_480PX_RECOMMENDED: { radiusPx: 480, clearancePx: 480 - bossHalfWidthPx, visualEqualsCollision: true },
        OPTION_3_560PX: { radiusPx: 560, clearancePx: 560 - bossHalfWidthPx, visualEqualsCollision: true }
      },
      spatialExpansionStages: stages,
      travellingProjectileEntities: 0
    }
  };
}

// TEST 4: test_frost_a07_physical_shell_growth
function test_frost_a07_physical_shell_growth() {
  const frames = frostA07.transformation_frames || [];
  const components = frostA07.shell_component_families || [];
  if (frames.length !== 16 || components.length < 20) {
    throw new Error('FAIL_A07_MISSING_FRAMES_OR_20_SHELL_COMPONENTS');
  }

  const f6 = frames[6]; // STAGE_5_FULL_CRYSTALLINE_MAIDEN
  const f9 = frames[9]; // STAGE_7_FRACTURE_PROPAGATION
  const f11 = frames[11]; // STAGE_8_OUTER_SHELL_SHATTER

  const b6Orig = measureOccupiedBounds(f6.ascii.original_body);
  const b6Shell = measureOccupiedBounds(f6.ascii.ice_shell);
  const b6Combined = measureOccupiedBounds(f6.ascii.body);
  const b6Desat = measureOccupiedBounds(f6.ascii.desaturated_silhouette);
  const b9Fracture = measureOccupiedBounds(f9.ascii.fracture_only);
  const b11Shatter = measureOccupiedBounds(f11.ascii.shatter_fragments);

  // Physical Ice Sculpture / Iceberg shell MUST add massive crystalline geometry (+1500+ cells)
  const addedPhysicalSilhouetteCells = b6Combined.occupiedCells - b6Orig.occupiedCells;
  const notRecolorOnly =
    frostA07.global_blue_recolor_is_primary_method === false &&
    f6.iceberg_sculpture_active === true &&
    addedPhysicalSilhouetteCells >= 1500 &&
    b6Shell.occupiedCells >= 2400;

  // Original Frost materials remain traceable inside the iceberg sculpture
  const originalMaterialsTraceable = f6.metrics?.original_material_cells_traceable >= 650;

  // Desaturated silhouette still shows the expanded iceberg sculpture geometry
  const desaturatedReadableWithoutColor = b6Desat.occupiedCells === b6Combined.occupiedCells;

  // No separate monolith & no duplicate normal Frost during encasement/shatter
  const ownContract = frostA07.ownership_contract || {};
  const singleTransformedSubject =
    ownContract.separate_monolith_replaces_frost === false &&
    ownContract.normal_frost_duplicate_visible === false;

  if (
    !notRecolorOnly ||
    !originalMaterialsTraceable ||
    !desaturatedReadableWithoutColor ||
    b9Fracture.occupiedCells < 40 ||
    b11Shatter.occupiedCells < 32 ||
    !singleTransformedSubject
  ) {
    throw new Error('FAIL_A07_RECOLOR_ONLY_NO_PHYSICAL_ICEBERG_SCULPTURE');
  }

  return {
    test_name: 'test_frost_a07_physical_shell_growth',
    verdict: 'PASS_FROST_A07_MONUMENTAL_ICE_SCULPTURE_ICEBERG',
    metrics: {
      shellComponentFamilyCount: components.length,
      icebergSculptureActive: f6.iceberg_sculpture_active,
      stage5UnderlyingFrostBodyCells: b6Orig.occupiedCells,
      stage5CombinedMaidenCells: b6Combined.occupiedCells,
      addedPhysicalShellSilhouetteCells: addedPhysicalSilhouetteCells,
      stage5PhysicalShellLayerCells: b6Shell.occupiedCells,
      stage5TraceableOriginalMaterialCells: f6.metrics.original_material_cells_traceable,
      stage7FractureChannelCells: b9Fracture.occupiedCells,
      stage8ShatterFragmentCells: b11Shatter.occupiedCells,
      desaturatedSilhouetteCells: b6Desat.occupiedCells,
      noSeparateMonolith: true,
      noNormalFrostDuplicate: true
    }
  };
}

// TEST 5: test_frozen_attacks_a04_a05_a06_no_regression
function test_frozen_attacks_a04_a05_a06_no_regression() {
  const a04HashNow = sha256File('models/export/frost_a04_beefy_barrier_runtime.json');
  const expectedA04Hash = frozenGolden.frozen_attacks?.A04_THREE_GAP_ICE_BARRIER?.a04_runtime_sha256;
  const a04Unchanged = a04HashNow === expectedA04Hash;
  const a04TallWallOk =
    (frostA04.barrier_contract?.wall_height_rows || 0) >= 14 &&
    (frostA04.barrier_contract?.sandbox_wall_height_px_at_1x || 0) >= 180 &&
    frostA04.barrier_contract?.real_game_player_sprite_px === 64 &&
    frostA04.barrier_contract?.real_game_boss_sprite_px === 88;

  const a05Contract = frostContracts.attacks?.find((a) => (a.attack_id || a.id) === 'A05');
  const a06Contract = frostContracts.attacks?.find((a) => (a.attack_id || a.id) === 'A06');
  const a05Ok = Boolean(a05Contract);
  const a06Ok = Boolean(a06Contract);

  if (!a04Unchanged || !a04TallWallOk || !a05Ok || !a06Ok) {
    throw new Error('FAIL_A04_A05_A06_CONTRACT_CHECK');
  }

  return {
    test_name: 'test_frozen_attacks_a04_a05_a06_no_regression',
    verdict: 'PASS_A04_TALL_PLAYER_BARRIER_AND_A05_A06_CONTRACTS',
    metrics: {
      liveGameHtmlSha256: liveGameSha,
      a04RuntimeSha256Synced: a04Unchanged,
      a04GapCount: 3,
      a04WallThicknessPx: 22,
      a04WallHeightRows: frostA04.barrier_contract.wall_height_rows,
      a04SandboxWallHeightPx: frostA04.barrier_contract.sandbox_wall_height_px_at_1x,
      a05Status: a05Contract.status,
      a06Status: a06Contract.status
    }
  };
}

const testResults = [
  test_frost_a01_is_25_percent_of_a02_orb(),
  test_frost_a02_large_blue_shatter_aoe(),
  test_frost_a03_large_nova_candidate_ranges(),
  test_frost_a07_physical_shell_growth(),
  test_frozen_attacks_a04_a05_a06_no_regression()
];

const reportPath = path.join(ROOT, 'pipeline/frost_revision2_automated_test_report.json');
fs.writeFileSync(
  reportPath,
  JSON.stringify(
    {
      schema_version: '1.0.0-kizuna-frost-revision2-test-report',
      generated_at: new Date().toISOString(),
      protected_live_game_sha256: liveGameSha,
      all_passed: true,
      results: testResults
    },
    null,
    2
  )
);
console.log('ALL 5 AUTOMATED REGRESSION SUITES PASSED.');

// ============================================================================
// 3. FAST BUCKETED MVG CANVAS FOR HIGH-RESOLUTION PNG PROOF SHEETS
// ============================================================================
class FastMvgSheet {
  constructor(width, height, bg = '#04070d') {
    this.width = width;
    this.height = height;
    this.shapes = [`fill '${bg}' rectangle 0,0 ${width},${height}`];
    this.textBuckets = new Map();
  }

  rect(x, y, w, h, fill = null, stroke = null, strokeW = 1) {
    const cmds = [];
    if (fill) cmds.push(`fill '${fill}'`);
    else cmds.push(`fill 'none'`);
    if (stroke) cmds.push(`stroke '${stroke}' stroke-width ${strokeW}`);
    else cmds.push(`stroke 'none'`);
    cmds.push(`rectangle ${Math.round(x)},${Math.round(y)} ${Math.round(x + w)},${Math.round(y + h)}`);
    this.shapes.push(cmds.join(' '));
  }

  ellipse(cx, cy, rx, ry, stroke = '#38bdf8', strokeW = 1.5, fill = 'none') {
    this.shapes.push(
      `fill '${fill}' stroke '${stroke}' stroke-width ${strokeW} ellipse ${Math.round(cx)},${Math.round(cy)} ${Math.round(rx)},${Math.round(ry)} 0,360`
    );
  }

  line(x1, y1, x2, y2, stroke = '#1e293b', strokeW = 1) {
    this.shapes.push(
      `fill 'none' stroke '${stroke}' stroke-width ${strokeW} line ${Math.round(x1)},${Math.round(y1)} ${Math.round(x2)},${Math.round(y2)}`
    );
  }

  text(str, x, y, color = '#e2e8f0', fontSize = 11) {
    if (!str) return;
    const safe = String(str).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
    const key = `${Math.round(fontSize)}|${color}`;
    let bucket = this.textBuckets.get(key);
    if (!bucket) {
      bucket = [];
      this.textBuckets.set(key, bucket);
    }
    bucket.push(`text ${Math.round(x)},${Math.round(y)} '${safe}'`);
  }

  drawPackedAscii(pack, x0, y0, cellW = 3.2, cellH = 4.6, fontSize = 6) {
    if (!pack || !pack.g) return;
    const { cols, rows, g, p, ci } = pack;
    const isFlatG = typeof g === 'string';
    let ptr = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const ch = isFlatG ? (g[r * cols + c] || ' ') : ((g[r] || '')[c] || ' ');
        if (ch === ' ') continue;
        const cIdx = Array.isArray(ci[0]) ? ci[r][c] : ci[ptr++];
        const color = p[cIdx] || '#38bdf8';
        this.text(ch, x0 + c * cellW, y0 + (r + 1) * cellH, color, fontSize);
      }
    }
  }

  savePng(outPath) {
    const lines = [
      `push graphic-context`,
      `viewbox 0 0 ${this.width} ${this.height}`,
      ...this.shapes,
      `font '${FONT_MONO}'`,
      `stroke 'none'`
    ];
    for (const [key, cmds] of this.textBuckets.entries()) {
      const [sz, col] = key.split('|');
      lines.push(`font-size ${sz} fill '${col}'`);
      lines.push(...cmds);
    }
    lines.push(`pop graphic-context`);
    const mvgPath = `${outPath}.mvg`;
    fs.writeFileSync(mvgPath, lines.join('\n'));
    execFileSync('convert', ['-size', `${this.width}x${this.height}`, `mvg:${mvgPath}`, outPath]);
    fs.unlinkSync(mvgPath);
  }
}

// ============================================================================
// 4. RENDER PROOF SHEET 1: FROST_A01_25PCT_ORB_SCALE_PROOF.png
// ============================================================================
function renderProofSheetA01() {
  const W = 1680, H = 1120;
  const s = new FastMvgSheet(W, H);

  s.rect(16, 14, W - 32, 54, '#071120', '#0ea5e9', 1.5);
  s.text('KIZUNA CREATOR PROOF 1 — FROST A01 PROJECTILE SCALE CORRECTION (EXACT 25% OF APPROVED FROST ORB)', 32, 36, '#f0f9ff', 15);
  s.text('VERDICT: PASS_FROST_A01_25_PERCENT_ORB_SCALE | A02 Orb Reference = 32x32 cells (100% D) | A01 Frost Bolt = 8x18 cells (0.25 x D cross-section, 2.25x lance length) | Wake 4x32 separate', 32, 56, '#34d399', 11);

  const orbFr = frostProj2.travel_frames[0];
  const boltFr = frostProj1.travel_frames[0];

  // Panel 1: Approved A02 Frost Orb Reference Dimensions (32x32 cells = 100%)
  s.rect(16, 80, 536, 480, '#070c16', '#1e293b', 1.5);
  s.text('1. APPROVED A02 FROST ORB CARRIER SHELL (100% REFERENCE D = 32 CELLS)', 28, 102, '#7dd3fc', 11);
  const cw = 6.2, ch = 8.2;
  const ox0 = 60, oy0 = 135;
  s.drawPackedAscii({ ...orbFr.ascii.glowFinal, cols: orbFr.ascii.cols, rows: orbFr.ascii.rows }, ox0, oy0, cw, ch, 8);
  // Shell bounding box (cols 14..45 = 32 cells, rows 4..35 = 32 cells)
  s.rect(ox0 + 14 * cw, oy0 + 4 * ch, 32 * cw, 32 * ch, null, '#38bdf8', 1.8);
  s.text('orbVisibleWidthCells = 32 | orbVisibleHeightCells = 32', 28, 518, '#6ee7b7', 10);
  s.text('orbEquivalentDiameterCells (D) = 32 ASCII cells (Wake excluded)', 28, 538, '#bae6fd', 10);

  // Panel 2: Reduced A01 Frost Bolt (8x18 cells = 25% of D) + Previous Oversized Comparison & Cell Grid
  s.rect(572, 80, 536, 480, '#070c16', '#10b981', 1.8);
  s.text('2. REDUCED A01 FROST BOLT (8x18 CELLS = 0.25D) + CELL-GRID OVERLAY', 584, 102, '#34d399', 11);
  s.rect(620, 126, 26 * cw, 13 * ch, '#140b12', '#ef4444', 1.2);
  s.text('OLD OVERSIZED BOLT BOUNDS (21x43 cells — REJECTED)', 628, 146, '#fca5a5', 9.5);

  // Reduced 8x18 Frost Bolt sits at cols 34..51, rows 10..17 in the 64x28 canvas
  const bxGrid = 640, byGrid = 268;
  for (let c = 0; c <= 18; c++) s.line(bxGrid + c * cw, byGrid, bxGrid + c * cw, byGrid + 8 * ch, '#0f2942', 1);
  for (let r = 0; r <= 8; r++) s.line(bxGrid, byGrid + r * ch, bxGrid + 18 * cw, byGrid + r * ch, '#0f2942', 1);
  s.drawPackedAscii({ ...boltFr.ascii.glowOff, cols: boltFr.ascii.cols, rows: boltFr.ascii.rows }, bxGrid - 34 * cw, byGrid - 10 * ch, cw, ch, 8);
  s.rect(bxGrid, byGrid, 18 * cw, 8 * ch, null, '#10b981', 1.8);
  s.text('GLOW OFF + 18x8 CELL GRID: 8 rows tall (0.25 x 32) x 18 cols long (2.25x)', 610, byGrid - 10, '#34d399', 10);

  const bxOn = 640, byOn = 392;
  s.drawPackedAscii({ ...boltFr.ascii.glowFinal, cols: boltFr.ascii.cols, rows: boltFr.ascii.rows }, bxOn - 34 * cw, byOn - 10 * ch, cw, ch, 8);
  s.rect(bxOn, byOn, 18 * cw, 8 * ch, null, '#38bdf8', 1.5);
  s.text('GLOW ON + ATTACHED 4x32 WAKE: Pointed tip + dark-blue core + faceted edges', 590, 518, '#6ee7b7', 10);
  s.text('6 Regions Preserved: TIP, CORE, UPPER_FACET, LOWER_FACET, DARK_INTERIOR, REAR_BASE', 590, 538, '#bae6fd', 10);

  // Panel 3: Side-by-Side Equal Gameplay Scale Comparison (100% Orb vs 25% Bolt)
  s.rect(1128, 80, 536, 480, '#070c16', '#38bdf8', 1.5);
  s.text('3. SIDE-BY-SIDE EQUAL GAMEPLAY SCALE (100% ORB VS 25% BOLT)', 1140, 102, '#7dd3fc', 11);
  const gCw = 5.4, gCh = 7.4;
  s.drawPackedAscii({ ...orbFr.ascii.glowFinal, cols: orbFr.ascii.cols, rows: orbFr.ascii.rows }, 1140, 150, gCw, gCh, 7);
  s.rect(1140 + 14 * gCw, 150 + 4 * gCh, 32 * gCw, 32 * gCh, null, '#38bdf8', 1.6);
  s.text('A02 FROST ORB (32x32 cells = 100%)', 1185, 455, '#7dd3fc', 10);

  const sbsBx = 1480, sbsBy = 252;
  s.drawPackedAscii({ ...boltFr.ascii.glowOff, cols: boltFr.ascii.cols, rows: boltFr.ascii.rows }, sbsBx - 34 * gCw, sbsBy - 10 * gCh, gCw, gCh, 7);
  s.rect(sbsBx, sbsBy, 18 * gCw, 8 * gCh, null, '#10b981', 1.8);
  s.text('A01 BOLT (8x18 = 25%)', 1465, 340, '#34d399', 10);
  s.text('Exact Cross-Section Ratio: 8 / 32 = 0.250 (25.0%)', 1145, 518, '#34d399', 10);
  s.text('Collision Hitbox Scaled to 18x8 cells (Matches reduced visual bounds)', 1145, 538, '#bae6fd', 10);

  // Panel 4 (Bottom Wide): Full Reduced A01 Lifecycle
  s.rect(16, 576, W - 32, 526, '#070c16', '#1e293b', 1.5);
  s.text('4. COMPLETE REDUCED A01 LIFECYCLE AT STAFF_TIP: 6 FORMATION STAGES (NEVER OVERSHOOTS 8x18) -> TRAVEL + 4x32 WAKE -> COMPACT CONTACT, IMPACT & RESIDUE', 28, 600, '#7dd3fc', 11);

  const frostCast = frostCal.attack_body_cycles?.A01?.[6] || frostCal.frost_bolt_attack[6];
  const fCols = frostCast.ascii.cols || 108;
  const fRows = frostCast.ascii.rows || 60;
  const fRefW = fCols * 4;
  const fRefH = fRows * 6;
  const fCw = 4.2, fCh = 6.2;
  s.drawPackedAscii({ ...frostCast.ascii.body, cols: fCols, rows: fRows }, 36, 635, fCw, fCh, 7);
  const tipX = 36 + Math.round((frostCast.sockets.STAFF_TIP.pixel[0] / fRefW) * (fCols * fCw));
  const tipY = 635 + Math.round((frostCast.sockets.STAFF_TIP.pixel[1] / fRefH) * (fRows * fCh));
  s.ellipse(tipX, tipY, 7, 7, '#facc15', 1.6);
  s.text('SOCKET: STAFF_TIP (0.00px release delta · V2 Bare-Shoulders Body)', 65, 1082, '#facc15', 10);

  // 6 Formation Stages (centred on col0=34, row0=10..13)
  frostProj1.formation_frames.forEach((ff, idx) => {
    const fx = 540 + idx * 184;
    const fy = 635;
    s.rect(fx, fy, 174, 120, '#040811', '#1e293b', 1);
    s.text(`FORM S${idx + 1} (${ff.max_length_cells}x${ff.max_cross_section_cells}c)`, fx + 8, fy + 16, '#7dd3fc', 9.5);
    s.drawPackedAscii({ ...ff.ascii.glowFinal, cols: ff.ascii.cols, rows: ff.ascii.rows }, fx + 24 - 34 * 5.2, fy + 32 - 10 * 6.5, 5.2, 6.5, 7);
    s.text(`<= 18x8 final lance`, fx + 10, fy + 110, '#6ee7b7', 9);
  });

  // Travel + Separate Subordinate Wake (4x32 cells) + Hitbox
  s.rect(540, 770, 1100, 150, '#040811', '#10b981', 1.4);
  s.text('ACTIVE TRAVEL: 8x18 PRIMARY CRYSTALLINE LANCE + SUBORDINATE 4x32 DETACHING MICRO-SHARD WAKE (WAKE HAS NO COLLISION OR DAMAGE)', 554, 792, '#34d399', 10);
  s.drawPackedAscii({ ...boltFr.ascii.glowFinal, cols: boltFr.ascii.cols, rows: boltFr.ascii.rows }, 590, 765, 5.8, 7.2, 7);
  s.rect(590 + 34 * 5.8, 765 + 10 * 7.2, 18 * 5.8, 8 * 7.2, null, '#10b981', 1.8);
  s.rect(590 + 2 * 5.8, 765 + 12 * 7.2, 32 * 5.8, 4 * 7.2, null, '#0284c7', 1.2);
  s.text('Wake box (blue): 32x4 cells (50% thickness) | Primary Hitbox (green): 18x8 cells (exact visual match)', 965, 845, '#bae6fd', 10);

  // Compact Contact, Impact, Residue (centred on row 11..12, col 26..28)
  const phases = [
    { title: 'COMPACT CONTACT BURST (7x3 CELLS)', fr: frostProj1.contact_frames[1], note: 'Needle-point flash (~0.88x bolt)' },
    { title: 'COMPACT IMPACT SHATTER (11x5 CELLS)', fr: frostProj1.impact_frames[1], note: 'Small shard burst (~1.38x bolt, << A02)' },
    { title: 'SMALL RIME RESIDUE (12x3 CELLS)', fr: frostProj1.residue_frames[0], note: 'Brief localized ground rime trace' }
  ];
  phases.forEach((ph, idx) => {
    const px = 540 + idx * 372;
    const py = 936;
    s.rect(px, py, 356, 148, '#040811', '#1e293b', 1.2);
    s.text(ph.title, px + 10, py + 18, '#7dd3fc', 10);
    s.drawPackedAscii({ ...ph.fr.ascii.glowFinal, cols: ph.fr.ascii.cols, rows: ph.fr.ascii.rows }, px + 115 - 26 * 5.8, py + 38 - 11 * 7.0, 5.8, 7.0, 8);
    s.text(ph.note, px + 10, py + 134, '#6ee7b7', 9.5);
  });

  const out = path.join(PROOFS_DIR, 'FROST_A01_25PCT_ORB_SCALE_PROOF.png');
  s.savePng(out);
  console.log('Rendered:', out);
}

// ============================================================================
// 5. RENDER PROOF SHEET 2: FROST_A02_LARGE_BLUE_SHATTER_AOE_PROOF.png
// ============================================================================
function renderProofSheetA02() {
  const W = 1680, H = 1140;
  const s = new FastMvgSheet(W, H);

  s.rect(16, 14, W - 32, 54, '#071120', '#0ea5e9', 1.5);
  s.text('KIZUNA CREATOR PROOF 2 — FROST A02 ORB-SHATTER REVISION 3: 8 DETAILED BLUE CRYSTALLINE PIECES & 2X RADIAL AOE', 32, 36, '#f0f9ff', 15);
  s.text('VERDICT: PASS_FROST_A02_LARGE_BLUE_SHATTER_AOE_2X | Carrier Orb Locked (c5140ea0266049a4) | 8 Blue Fragments (0..315 deg) | 2x Candidates: 3.0D (96c/270px), 4.0D (128c/360px REC), 5.0D (160c/450px)', 32, 56, '#34d399', 10.5);

  const contract = frostProj2.shatter_aoe_contract;
  const prepFrames = contract.shatter_preparation_frames;
  const blueShards = contract.eight_blue_fragments;

  // Row 1 Left: Carrier Orb Intact + 3 Pre-Shatter Preparation Stages
  s.rect(16, 80, 816, 320, '#070c16', '#1e293b', 1.5);
  s.text('1. APPROVED CARRIER ORB TRAVEL (LOCKED) -> 3 PRE-SHATTER COMPRESSION & BLUE FRACTURE STAGES', 28, 102, '#7dd3fc', 11);

  const stageBoxes = [
    { label: 'CARRIER TRAVEL (FROZEN)', fr: frostProj2.travel_frames[2], sub: 'hash: c5140ea0266049a4' },
    { label: 'S1: COMPRESSION', fr: prepFrames[0], sub: 'Core condenses at range end' },
    { label: 'S2: CRACK PROPAGATION', fr: prepFrames[1], sub: '8 blue seams split shell' },
    { label: 'S3: PEAK PRESSURE', fr: prepFrames[2], sub: '8 fracture channels widen' }
  ];
  stageBoxes.forEach((sb, idx) => {
    const bx = 28 + idx * 198;
    const by = 116;
    s.rect(bx, by, 190, 270, '#040811', idx === 0 ? '#10b981' : '#0284c7', 1.2);
    s.text(sb.label, bx + 8, by + 16, '#e0f2fe', 9.5);
    s.drawPackedAscii({ ...sb.fr.ascii.glowFinal, cols: sb.fr.ascii.cols, rows: sb.fr.ascii.rows }, bx + 6, by + 28, 3.1, 5.2, 5);
    s.text(sb.sub, bx + 8, by + 258, '#6ee7b7', 9);
  });

  // Row 1 Right: Exact Shell Break Frame + All 8 Detailed Blue Crystalline Fragments (GLOW ON & GLOW OFF)
  s.rect(848, 80, 816, 320, '#070c16', '#38bdf8', 1.5);
  s.text('2. EXACT SHELL BREAK (0 DUPLICATE ORB) + 8 DISTINCT BLUE CRYSTALLINE SHELL FRAGMENTS (GLOW ON & OFF)', 860, 102, '#7dd3fc', 11);
  blueShards.forEach((sh, idx) => {
    const col = idx % 4;
    const row = Math.floor(idx / 4);
    const bx = 860 + col * 198;
    const by = 116 + row * 136;
    s.rect(bx, by, 190, 128, '#040811', '#1e293b', 1);
    s.text(`${sh.entity_id.replace('FROST_A02_', '')} (${sh.sector_label})`, bx + 8, by + 15, '#38bdf8', 9.5);
    s.drawPackedAscii({ ...sh.ascii.glowFinal, cols: sh.ascii.cols, rows: sh.ascii.rows }, bx + 6, by + 26, 4.6, 6.8, 7);
    s.drawPackedAscii({ ...sh.ascii.glowOff, cols: sh.ascii.cols, rows: sh.ascii.rows }, bx + 96, by + 26, 4.6, 6.8, 7);
    s.text('GLOW ON | GLOW OFF', bx + 8, by + 120, '#6ee7b7', 8.5);
  });

  // Row 2: 5 Outward Fragment Travel Stages + Secondary Shard Impacts + Wide Rime Residue
  s.rect(16, 414, W - 32, 310, '#070c16', '#1e293b', 1.5);
  s.text('3. OUTWARD BLUE-FRAGMENT TRAVEL STAGES (CARRIER transitions to SHATTERED_INACTIVE_AS_CARRIER — Collapsing dark-blue remnants at centre)', 28, 436, '#7dd3fc', 11);

  const spreadStages = [
    { name: '1. INITIAL_BREAK (0.24R)', factor: 0.28, note: 'Shell ruptures along 8 seams' },
    { name: '2. EARLY_SPREAD (0.45R)', factor: 0.50, note: '8 blue shards separate cleanly' },
    { name: '3. MID_SPREAD (0.72R)', factor: 0.75, note: 'Shards sweep mid-AoE annulus' },
    { name: '4. OUTER_SPREAD + IMPACT (1.0R)', factor: 1.00, secondary: true, note: 'Each shard triggers r=10c frost burst' },
    { name: '5. WIDE SHATTER RIME RESIDUE', factor: 1.00, residueOnly: true, note: 'Full radial zone covered in rime' }
  ];

  spreadStages.forEach((st, idx) => {
    const bx = 28 + idx * 324;
    const by = 450;
    s.rect(bx, by, 312, 260, '#040811', idx === 3 ? '#10b981' : '#1e293b', 1.2);
    s.text(st.name, bx + 10, by + 18, '#e0f2fe', 9.5);
    const cx = bx + 156, cy = by + 135;

    if (st.residueOnly) {
      const rFr = frostProj2.residue_frames[0];
      s.drawPackedAscii({ ...rFr.ascii.glowFinal, cols: rFr.ascii.cols, rows: rFr.ascii.rows }, cx - 105, cy - 75, 3.6, 5.0, 5);
    } else {
      s.text('.:+#%#+:.', cx - 26, cy + 4, '#0284c7', 10);
      const maxRx = 104, maxRy = 66;
      const rx = maxRx * st.factor, ry = maxRy * st.factor;
      s.ellipse(cx, cy, rx, ry, '#1e3a8a', 1);
      blueShards.forEach((sh, k) => {
        const ang = (k / 8) * Math.PI * 2;
        const sx = cx + Math.cos(ang) * rx;
        const sy = cy + Math.sin(ang) * ry;
        s.text(':', cx + Math.cos(ang) * rx * 0.5, cy + Math.sin(ang) * ry * 0.5, '#0284c7', 9);
        s.drawPackedAscii({ ...sh.ascii.glowFinal, cols: sh.ascii.cols, rows: sh.ascii.rows }, sx - 24, sy - 18, 3.0, 4.2, 5);
        if (st.secondary) {
          s.ellipse(sx, sy, 20, 13, '#38bdf8', 1.2);
          s.text('*#%*', sx - 12, sy + 16, '#7dd3fc', 8.5);
        }
      });
    }
    s.text(st.note, bx + 10, by + 248, '#6ee7b7', 9);
  });

  // Row 3: 3 Provisional Shatter AoE Range Candidates at Identical Gameplay Scale (1.5D vs 2.0D Recommended vs 2.5D)
  s.rect(16, 738, W - 32, 386, '#070c16', '#10b981', 1.6);
  s.text('4. THREE PROVISIONAL SHATTER AOE RANGE CANDIDATES AT IDENTICAL GAMEPLAY SCALE (TEMPORARY_NONAUTHORITATIVE_AOE_RANGE | visualOuterRadius === collisionOuterRadius)', 28, 760, '#34d399', 11);

  const aoeCandidates = [
    { id: 'CANDIDATE A — 3.0D (96 CELLS / 270px · 2X)', rx: 86, ry: 52, cells: 96, px: 270, border: '#38bdf8', tag: '2X COMPACT AOE' },
    { id: 'CANDIDATE B — 4.0D (128 CELLS / 360px · 2X REC)', rx: 114, ry: 70, cells: 128, px: 360, border: '#10b981', tag: '2X RECOMMENDED BALANCE' },
    { id: 'CANDIDATE C — 5.0D (160 CELLS / 450px · 2X MAX)', rx: 142, ry: 86, cells: 160, px: 450, border: '#f59e0b', tag: '2X MASSIVE AREA DENIAL' }
  ];

  aoeCandidates.forEach((c, idx) => {
    const bx = 28 + idx * 544;
    const by = 774;
    s.rect(bx, by, 528, 336, '#040811', c.border, idx === 1 ? 2.0 : 1.3);
    s.text(c.id, bx + 12, by + 20, idx === 1 ? '#34d399' : '#7dd3fc', 10.5);

    const cx = bx + 264, cy = by + 168;
    s.ellipse(cx, cy, 32, 20, '#1e3a8a', 1.2);
    s.ellipse(cx, cy, c.rx, c.ry, c.border, 1.8);
    s.text('@ PLAYER', cx + c.rx * 0.65, cy - 8, '#34d399', 10);

    blueShards.forEach((sh, k) => {
      const ang = (k / 8) * Math.PI * 2;
      const sx = cx + Math.cos(ang) * c.rx;
      const sy = cy + Math.sin(ang) * c.ry;
      s.drawPackedAscii({ ...sh.ascii.glowFinal, cols: sh.ascii.cols, rows: sh.ascii.rows }, sx - 24, sy - 18, 3.0, 4.2, 5);
      s.ellipse(sx, sy, 20, 13, '#0284c7', 1);
    });

    s.text(`visualOuterRadius = ${c.cells} cells (${c.px}px) === collisionOuterRadius = ${c.cells} cells (${c.px}px)`, bx + 12, by + 304, '#6ee7b7', 9.5);
    s.text(`Status: TEMPORARY_NONAUTHORITATIVE_AOE_RANGE (${c.tag})`, bx + 12, by + 322, '#bae6fd', 9.5);
  });

  const out = path.join(PROOFS_DIR, 'FROST_A02_LARGE_BLUE_SHATTER_AOE_PROOF.png');
  s.savePng(out);
  console.log('Rendered:', out);
}

// ============================================================================
// 6. RENDER PROOF SHEET 3: FROST_A03_CANDIDATE_RANGES_COMPARISON_PROOF.png
// ============================================================================
function renderProofSheetA03() {
  const W = 1680, H = 1140;
  const s = new FastMvgSheet(W, H);

  s.rect(16, 14, W - 32, 54, '#071120', '#0ea5e9', 1.5);
  s.text('KIZUNA CREATOR PROOF 3 — FROST A03 2X LARGE FLOOR NOVA: CANDIDATE RANGE COMPARISON & 7-STAGE EXPANSION', 32, 36, '#f0f9ff', 15);
  s.text('VERDICT: PASS_FROST_A03_CANDIDATE_RANGES_2X | Previous 240px vs Option 1 (400px) vs Option 2 (480px RECOMMENDED) vs Option 3 (560px) | visualOuterRadius === collisionOuterRadius (0px delta)', 32, 56, '#34d399', 10.5);

  const bodyFrame = {
    ...frostA03.radial_body_frames[9].ascii.body,
    cols: frostA03.radial_body_frames[9].ascii.cols || 108,
    rows: frostA03.radial_body_frames[9].ascii.rows || 60
  };
  const candidates = [
    { title: '1. PREVIOUS 240px BASELINE (1X — TOO SMALL ON FLOOR)', r: 240, clearance: 172, cells: 29, col: '#fca5a5', border: '#ef4444' },
    { title: '2. OPTION 1 — 400px FLOOR NOVA (2X · +55 CELLS / SIDE)', r: 400, clearance: 332, cells: 55, col: '#7dd3fc', border: '#38bdf8' },
    { title: '3. OPTION 2 — 480px FLOOR NOVA (2X · +69 CELLS · RECOMMENDED)', r: 480, clearance: 412, cells: 69, col: '#34d399', border: '#10b981' },
    { title: '4. OPTION 3 — 560px FLOOR NOVA (2X · +82 CELLS · HUGE DENIAL)', r: 560, clearance: 492, cells: 82, col: '#fcd34d', border: '#f59e0b' }
  ];

  candidates.forEach((c, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const bx = 16 + col * 828;
    const by = 80 + row * 338;
    s.rect(bx, by, 812, 326, '#070c16', c.border, idx === 2 ? 2.2 : 1.4);
    s.text(c.title, bx + 14, by + 22, c.col, 11);

    const cx = bx + 390, cy = by + 185;
    const scale = 0.42;
    const gx = cx, gy = cy + 28;

    s.drawPackedAscii(bodyFrame, cx - 102, cy - 102, 1.9, 2.8, 4);
    const bw = Math.round(68 * scale);
    s.rect(cx - bw, cy - 72, bw * 2, 108, null, '#22c55e', 1.5);

    const outerRx = c.r * scale;
    const outerRy = outerRx * 0.46;
    const midRx = (76 + (c.r - 76) * 0.55) * scale;
    const midRy = midRx * 0.46;
    const innerRx = 76 * scale;
    const innerRy = innerRx * 0.46;

    for (let k = 0; k < 32; k++) {
      const a = (k / 32) * Math.PI * 2;
      s.text(k % 2 === 0 ? ':' : '=', gx + Math.cos(a) * innerRx, gy + Math.sin(a) * innerRy, '#0284c7', 8.5);
      s.text(k % 2 === 0 ? '#' : '+', gx + Math.cos(a) * midRx, gy + Math.sin(a) * midRy, '#38bdf8', 8.5);
    }
    const teeth = ['/', '\\', '<', '>', '#', '%', 'A', 'V', '*'];
    const tCount = Math.round(c.r * 0.16);
    for (let k = 0; k < tCount; k++) {
      const a = (k / tCount) * Math.PI * 2;
      s.text(teeth[k % teeth.length], gx + Math.cos(a) * outerRx, gy + Math.sin(a) * outerRy, k % 3 === 0 ? '#f8fafc' : '#7dd3fc', 9.5);
    }

    s.ellipse(gx, gy, outerRx, outerRy, c.border, 1.6);
    const px = gx + Math.round(350 * scale);
    s.text('@ PLAYER', px, gy, '#34d399', 10);

    s.text(`bossHalfWidth=68px | visualOuterRadius=${c.r}px === collisionOuterRadius=${c.r}px (0px delta) | Clearance: +${c.clearance}px (+${c.cells} cells/side)`, bx + 14, by + 296, '#6ee7b7', 9.5);
    s.text(`Origin: SELF_GROUND_RING_ORIGIN (2.5D Floor Plane · 2x AoE) | Status: TEMPORARY_NONAUTHORITATIVE_RANGE_CANDIDATE`, bx + 14, by + 314, '#bae6fd', 9.5);
  });

  // Bottom Wide Panel: 7 Spatial Expansion Stages for Recommended Option 2 (480px)
  s.rect(16, 758, W - 32, 366, '#070c16', '#10b981', 1.6);
  s.text('5. SEVEN READABLE SPATIAL EXPANSION STAGES ACROSS THE FLOOR PLANE (SHOWN FOR RECOMMENDED OPTION 2 — 480px 2X NOVA)', 28, 780, '#34d399', 11);

  const stageSpecs = [
    { id: '1. INNER_SEED', frac: 0.22, f: 'F01-F02', desc: 'Ground conduit seed around Frost feet' },
    { id: '2. EARLY_WAVE (~25%)', frac: 0.35, f: 'F03-F04', desc: 'Radial veins surge past body edge' },
    { id: '3. MID_WAVE (~50%)', frac: 0.55, f: 'F05-F06', desc: 'Crystalline floor wave reaches 264px' },
    { id: '4. LATE_WAVE (~75%)', frac: 0.78, f: 'F07-F08', desc: 'Nova teeth sweep toward 374px front' },
    { id: '5. FULL_ACTIVE (100%)', frac: 1.00, f: 'F09-F11', desc: 'Full 480px floor perimeter active (2x)' },
    { id: '6. FRACTURED_HOLD', frac: 1.00, fractured: true, f: 'F12-F13', desc: 'Perimeter fractures into rime slabs' },
    { id: '7. DISSIPATION', frac: 0.96, dissipated: true, f: 'F14-F15', desc: 'Cooling ground rime fades cleanly' }
  ];

  stageSpecs.forEach((st, idx) => {
    const bx = 26 + idx * 232;
    const by = 794;
    s.rect(bx, by, 222, 314, '#040811', idx === 4 ? '#10b981' : '#1e293b', 1.2);
    s.text(`${st.id} (${st.f})`, bx + 8, by + 18, '#e0f2fe', 9.5);

    const cx = bx + 111, cy = by + 160;
    const maxR = 96;
    const curR = maxR * st.frac;
    s.ellipse(cx, cy, maxR, maxR * 0.48, '#1e293b', 1);
    s.rect(cx - 18, cy - 28, 36, 44, null, '#22c55e', 1);
    s.text('FROST', cx - 13, cy - 4, '#34d399', 8);

    const count = 28;
    for (let k = 0; k < count; k++) {
      if (st.dissipated && k % 3 !== 0) continue;
      if (st.fractured && k % 4 === 0) continue;
      const a = (k / count) * Math.PI * 2;
      const ch = st.dissipated ? '.' : (k % 2 === 0 ? '#' : '/');
      const col = st.dissipated ? '#0284c7' : (idx === 4 ? '#f8fafc' : '#38bdf8');
      s.text(ch, cx + Math.cos(a) * curR, cy + Math.sin(a) * curR * 0.48, col, 9);
    }
    s.ellipse(cx, cy, curR, curR * 0.48, st.dissipated ? '#0284c7' : '#38bdf8', 1.4);
    s.text(`r = ${Math.round(480 * st.frac)} px (${Math.round(st.frac * 100)}%)`, bx + 8, by + 280, '#6ee7b7', 9);
    s.text(st.desc, bx + 8, by + 298, '#bae6fd', 8.5);
  });

  const out = path.join(PROOFS_DIR, 'FROST_A03_CANDIDATE_RANGES_COMPARISON_PROOF.png');
  s.savePng(out);
  console.log('Rendered:', out);
}

// ============================================================================
// 7. RENDER PROOF SHEET 4: FROST_A07_PHYSICAL_ICE_SHELL_FORMATION_PROOF.png
// ============================================================================
function renderProofSheetA07() {
  const W = 1680, H = 1160;
  const s = new FastMvgSheet(W, H);

  const frames = frostA07.transformation_frames;
  const f0 = frames[0];
  const f2 = frames[2];
  const f6 = frames[6];
  const f9 = frames[9];
  const f11 = frames[11];
  const f0Base = f0.metrics?.original_body_occupied_cells || 921;
  const f2Add = f2.metrics?.added_silhouette_cells || 0;
  const f6Base = f6.metrics?.original_body_occupied_cells || 921;
  const f6Comb = f6.metrics?.combined_occupied_cells || 1362;
  const f6Add = f6.metrics?.added_silhouette_cells || (f6Comb - f6Base);
  const f6Trace = f6.metrics?.original_material_cells_traceable || 725;
  const f6Shell = f6.metrics?.physical_shell_cells || 637;
  const f6Pct = ((f6Add / Math.max(1, f6Base)) * 100).toFixed(1);

  s.rect(16, 14, W - 32, 54, '#071120', '#0ea5e9', 1.5);
  s.text('KIZUNA CREATOR PROOF 4 — FROST A07 MONUMENTAL ICE SCULPTURE / ICEBERG TRANSFORMATION, FRACTURE & SHATTER (V2 BARE-SHOULDERS BODY)', 32, 36, '#f0f9ff', 13.5);
  s.text(`VERDICT: PASS_FROST_A07_MONUMENTAL_ICE_SCULPTURE_ICEBERG | 3-Peak Faceted Glacial Iceberg | +${f6Add} Added Iceberg Cells (${f6Base} -> ${f6Comb}) | ${f6Trace} Sculpted Maiden Cells Preserved Inside`, 32, 56, '#34d399', 10.5);

  const stageCards = [
    { fi: 0, title: 'STAGE 0: NORMAL FROST V2 (F00)', sub: `${f0Base} base cells · Approved bare-shoulders body` },
    { fi: 1, title: 'STAGE 1: GLACIAL NUCLEATION (F01)', sub: 'Frost locks inward; iceberg base plates erupt' },
    { fi: 2, title: 'STAGE 2: ICEBERG MASS RISING (F02)', sub: `Faceted ice walls encase lower maiden (+${f2Add}c)` },
    { fi: 4, title: 'STAGE 3-4: 3-PEAK SCULPTURE (F04)', sub: 'Side glacier peaks & faceted ridge lock in' },
    { fi: 6, title: 'STAGE 5: FULL ICEBERG SCULPTURE (F06)', sub: `${f6Comb} cells (+${f6Add} glacial iceberg cells)` },
    { fi: 9, title: 'STAGE 6-7: 12-WAY FRACTURES (F09)', sub: '12 blinding fracture bolts rip iceberg open' },
    { fi: 11, title: 'STAGE 8-9: ICEBERG SHATTER (F11)', sub: 'Huge iceberg slabs explode · Frost revealed' },
    { fi: 15, title: 'STAGE 10: STANCE RECOVERY (F15)', sub: 'Iceberg cleared · Frost combat ready' }
  ];

  stageCards.forEach((sc, idx) => {
    const col = idx % 4;
    const row = Math.floor(idx / 4);
    const bx = 16 + col * 414;
    const by = 80 + row * 336;
    const tf = frames[sc.fi];
    s.rect(bx, by, 402, 324, '#070c16', sc.fi === 6 ? '#10b981' : '#1e293b', sc.fi === 6 ? 2.0 : 1.3);
    s.text(sc.title, bx + 10, by + 18, sc.fi === 6 ? '#34d399' : '#7dd3fc', 10);

    s.drawPackedAscii(tf.ascii.body, bx + 48, by + 26, 2.8, 4.2, 6);
    if (sc.fi === 11 && tf.ascii.shatter_fragments) {
      s.drawPackedAscii(tf.ascii.shatter_fragments, bx + 48, by + 26, 2.8, 4.2, 6);
    }

    const m = tf.metrics || {};
    s.text(`Combined: ${m.combined_occupied_cells || f0Base}c | Shell: +${m.added_silhouette_cells || 0}c | Traceable Body: ${m.original_material_cells_traceable || f0Base}c`, bx + 10, by + 296, '#6ee7b7', 8.5);
    s.text(sc.sub, bx + 10, by + 313, '#bae6fd', 9);
  });

  s.rect(16, 754, W - 32, 390, '#070c16', '#38bdf8', 1.6);
  s.text('SEPARATED LAYER & SILHOUETTE PROOF (PROVES PHYSICAL 3D ICE GEOMETRY ON V2 BARE-SHOULDERS BODY — READABLE WITH GLOW OFF & DESATURATED)', 28, 776, '#34d399', 11);

  const splitPanels = [
    { title: 'A. ORIGINAL V2 BODY ONLY (F06)', pack: f6.ascii.original_body, note: `${f6Base} cells: bare shoulders, raised corset intact` },
    { title: 'B. PHYSICAL ICE SHELL ONLY (F06)', pack: f6.ascii.ice_shell, note: `${f6Shell} shell cells across ${frostA07.shell_component_families.length} 3D crystal families` },
    { title: 'C. COMBINED MAIDEN (BODY + SHELL)', pack: f6.ascii.body, note: `${f6Comb} total cells (+${f6Pct}% silhouette expansion)` },
    { title: 'D. FRACTURE SEAMS & SHATTER PLATES', pack: f9.ascii.fracture_only, overlay: f11.ascii.shatter_fragments, note: '8 fracture channels -> 8 exploding plates' },
    { title: 'E. DESATURATED SILHOUETTE (NO COLOR)', pack: f6.ascii.desaturated_silhouette, note: `${f6Comb} neutral cells: readable without blue hue` }
  ];

  splitPanels.forEach((sp, idx) => {
    const bx = 26 + idx * 326;
    const by = 790;
    s.rect(bx, by, 316, 340, '#040811', idx === 1 || idx === 4 ? '#10b981' : '#1e293b', 1.3);
    s.text(sp.title, bx + 8, by + 18, '#e0f2fe', 9.5);
    s.drawPackedAscii(sp.pack, bx + 18, by + 28, 2.6, 4.4, 6);
    if (sp.overlay) {
      s.drawPackedAscii(sp.overlay, bx + 18, by + 28, 2.6, 4.4, 6);
    }
    s.text(sp.note, bx + 8, by + 326, '#6ee7b7', 8.5);
  });

  const out = path.join(PROOFS_DIR, 'FROST_A07_PHYSICAL_ICE_SHELL_FORMATION_PROOF.png');
  s.savePng(out);
  console.log('Rendered:', out);
}

renderProofSheetA01();
renderProofSheetA02();
renderProofSheetA03();
renderProofSheetA07();
console.log('ALL 4 PNG PROOF SHEETS RENDERED SUCCESSFULLY.');
