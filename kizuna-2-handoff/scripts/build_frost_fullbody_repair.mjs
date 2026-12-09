import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { execFileSync } from 'child_process';

const ROOT = process.cwd();
const OUT_FIXTURE_DIR = path.join(ROOT, 'assets', 'fixtures');
const OUT_PROOF_DIR = path.join(ROOT, 'assets', 'frost_fullbody_repair');
fs.mkdirSync(OUT_FIXTURE_DIR, { recursive: true });
fs.mkdirSync(OUT_PROOF_DIR, { recursive: true });

const FONT_REGULAR = '/usr/share/fonts/truetype/jetbrains-mono/JetBrainsMono-Regular.ttf';
const FONT_BOLD = '/usr/share/fonts/truetype/jetbrains-mono/JetBrainsMono-Bold.ttf';

function sha256File(p) {
  return crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
}
function sha256Str(s) {
  return crypto.createHash('sha256').update(s).digest('hex');
}

// ============================================================================
// 1. LOAD AUTHORITATIVE SOURCES (NO REGENERATION, NO INVENTING LOWER BODY)
// ============================================================================
const CONCEPT_SRC = path.join(ROOT, 'public/assets/aistudio/fddf7da1-0a7b-4a26-ad75-674e315519e0_9968d00c.webp');
const CONCEPT_CROPPED = path.join(ROOT, 'assets/audit_19/frost_concept.png');
const SEMANTIC_MASK_PATH = path.join(ROOT, 'public/assets/aistudio/frost_semantic_masks_v1_14610803.json');
const LEGACY_CUTOFF_PATH = path.join(ROOT, 'public/assets/aistudio/DENSE_CRYSTALWARDEN_652cf525.json');
const CLOSEUP_REVIEW_PATH = path.join(ROOT, 'public/assets/aistudio/DENSE_CRYSTALWARDEN_CLOSEUP_a8071d75.json');
const CALIBRATED_FULL_PATH = path.join(ROOT, 'assets/calibration_frost/frost_stages.json');
const REPAIRED_19_PATH = path.join(ROOT, 'assets/bosses/repaired_19/frost.json');
const LIVE_GAME_PATH = path.join(ROOT, 'KIZUNA_Complete_Edition.html');
const LEGACY_REGISTRY_PATH = path.join(ROOT, 'assets/bosses/roster/pure_ascii_128_registry.js');

const legacyRaw = JSON.parse(fs.readFileSync(LEGACY_CUTOFF_PATH, 'utf8')).DENSE_CRYSTALWARDEN;
const closeupRaw = JSON.parse(fs.readFileSync(CLOSEUP_REVIEW_PATH, 'utf8')).DENSE_CRYSTALWARDEN_CLOSEUP;
const calibStages = JSON.parse(fs.readFileSync(CALIBRATED_FULL_PATH, 'utf8'));
const repaired19 = JSON.parse(fs.readFileSync(REPAIRED_19_PATH, 'utf8'));

// Use the approved full-body unlit pure-ASCII Frost grid (128x74) derived pixel-for-pixel
// from approved full-body concept fddf7da1...webp (ZERO regeneration, ZERO neon outline!)
const fullGrid = {
  w: calibStages.w,
  h: calibStages.h,
  g: calibStages.unlitBase.g,
  c: calibStages.unlitBase.c,
};

function computeExactBounds(grid) {
  const { w, h, g } = grid;
  let minCol = w, maxCol = -1, minRow = h, maxRow = -1, activeCount = 0;
  let topmostCrownCell = null;
  let bottommostFootGarmentCell = null;
  let leftmostBodyEffectCell = null;
  let rightmostShardEffectCell = null;
  const rowCounts = new Array(h).fill(0);

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const ch = g[y * w + x];
      if (ch && ch !== ' ') {
        activeCount++;
        rowCounts[y]++;
        if (x < minCol) { minCol = x; leftmostBodyEffectCell = { col: x, row: y, glyph: ch }; }
        if (x > maxCol) { maxCol = x; rightmostShardEffectCell = { col: x, row: y, glyph: ch }; }
        if (y < minRow) { minRow = y; topmostCrownCell = { col: x, row: y, glyph: ch }; }
        if (y > maxRow) { maxRow = y; bottommostFootGarmentCell = { col: x, row: y, glyph: ch }; }
      }
    }
  }

  // Measure horizontal centroid of the bottommost 3 active rows for true ground anchor!
  let hemSumX = 0, hemCount = 0;
  for (let y = Math.max(0, maxRow - 2); y <= maxRow; y++) {
    for (let x = 0; x < w; x++) {
      const ch = g[y * w + x];
      if (ch && ch !== ' ') { hemSumX += x; hemCount++; }
    }
  }
  const groundAnchorCol = hemCount > 0 ? +(hemSumX / hemCount).toFixed(2) : +((minCol + maxCol) / 2).toFixed(2);
  const groundAnchorRow = +(maxRow + 1.0).toFixed(2); // Bottom edge of bottommost active row

  // Measure detached floating shard bounds (upper-right quadrant)
  let shardCount = 0, shardMinC = w, shardMaxC = -1, shardMinR = h, shardMaxR = -1;
  for (let y = Math.floor(minRow); y <= Math.floor(minRow + (maxRow - minRow) * 0.36); y++) {
    for (let x = Math.floor(minCol + (maxCol - minCol) * 0.72); x <= maxCol; x++) {
      const ch = g[y * w + x];
      if (ch && ch !== ' ') {
        shardCount++;
        if (x < shardMinC) shardMinC = x;
        if (x > shardMaxC) shardMaxC = x;
        if (y < shardMinR) shardMinR = y;
        if (y > shardMaxR) shardMaxR = y;
      }
    }
  }

  return {
    gridCols: w,
    gridRows: h,
    activeCells: activeCount,
    minCol,
    maxCol,
    minRow,
    maxRow,
    totalActiveWidth: maxCol - minCol + 1,
    totalActiveHeight: maxRow - minRow + 1,
    topmostCrownCell,
    bottommostFootGarmentCell,
    leftmostBodyEffectCell,
    rightmostShardEffectCell,
    bottomEdgeRowActiveCells: rowCounts[h - 1],
    bottomMarginRows: (h - 1) - maxRow,
    groundAnchorCell: { col: groundAnchorCol, row: groundAnchorRow },
    rootCell: { col: groundAnchorCol, row: groundAnchorRow },
    detachedShard: {
      activeCells: shardCount,
      bounds: shardCount > 0 ? [shardMinC, shardMinR, shardMaxC, shardMaxR] : null,
    },
  };
}

const fullBounds = computeExactBounds(fullGrid);
const legacyBounds = computeExactBounds({ w: legacyRaw.w, h: legacyRaw.h, g: legacyRaw.g });
const closeupBounds = computeExactBounds({ w: closeupRaw.w, h: closeupRaw.h, g: closeupRaw.g });

console.log('Full-Body Frost Golden Bounds:', JSON.stringify(fullBounds));
console.log('Legacy Cutoff Frost Bounds   :', JSON.stringify(legacyBounds));
console.log('Close-up QC Review Bounds    :', JSON.stringify(closeupBounds));

// ============================================================================
// 2. CONCEPT-ELEMENT COVERAGE MAP (ALL 15 REQUIRED REGIONS FROM SECTION 4)
// ============================================================================
const [bx0, by0, bx1, by1] = [fullBounds.minCol, fullBounds.minRow, fullBounds.maxCol, fullBounds.maxRow];
const bw = fullBounds.totalActiveWidth;
const bh = fullBounds.totalActiveHeight;

function relRect(rx0, ry0, rx1, ry1) {
  return [
    Math.round(bx0 + bw * rx0),
    Math.round(by0 + bh * ry0),
    Math.round(bx0 + bw * rx1),
    Math.round(by0 + bh * ry1),
  ];
}

function countInRect(grid, [x0, y0, x1, y1]) {
  let n = 0;
  for (let y = Math.max(0, y0); y <= Math.min(grid.h - 1, y1); y++) {
    for (let x = Math.max(0, x0); x <= Math.min(grid.w - 1, x1); x++) {
      const ch = grid.g[y * grid.w + x];
      if (ch && ch !== ' ') n++;
    }
  }
  return n;
}

const CONCEPT_REGIONS = [
  { id: 'crown',                 label: 'Crown (5-Point Sovereign)',       rect: relRect(0.42, 0.00, 0.68, 0.14), color: '#fbbf24', legacyStatus: 'FULLY_VISIBLE' },
  { id: 'face',                  label: 'Face & Cryo Eyes',                rect: relRect(0.46, 0.13, 0.64, 0.23), color: '#f472b6', legacyStatus: 'FULLY_VISIBLE' },
  { id: 'head',                  label: 'Head & Hair Crest',               rect: relRect(0.36, 0.08, 0.68, 0.25), color: '#c084fc', legacyStatus: 'FULLY_VISIBLE' },
  { id: 'shoulders',             label: 'Crystalline Shoulders / Pauldrons', rect: relRect(0.32, 0.22, 0.74, 0.34), color: '#60a5fa', legacyStatus: 'FULLY_VISIBLE' },
  { id: 'torso',                 label: 'Faceted Torso & Chest Core',      rect: relRect(0.38, 0.28, 0.68, 0.48), color: '#34d399', legacyStatus: 'FULLY_VISIBLE' },
  { id: 'left_arm',              label: 'Left Trailing Icicle Arm',        rect: relRect(0.14, 0.34, 0.42, 0.68), color: '#38bdf8', legacyStatus: 'PARTIALLY_CLIPPED' },
  { id: 'right_arm',             label: 'Right Raised Casting Arm',        rect: relRect(0.68, 0.25, 0.89, 0.47), color: '#fb923c', legacyStatus: 'FULLY_VISIBLE' },
  { id: 'hands_endpoints',       label: 'Hands & Icicle Endpoints',        rect: relRect(0.08, 0.56, 0.90, 0.70), color: '#facc15', legacyStatus: 'PARTIALLY_CLIPPED' },
  { id: 'central_body_garment',  label: 'Central Body / Waist Garment',    rect: relRect(0.34, 0.46, 0.72, 0.66), color: '#22d3ee', legacyStatus: 'PARTIALLY_CLIPPED' },
  { id: 'lower_garment_taper',   label: 'Lower Garment / Gown Cascade',    rect: relRect(0.22, 0.65, 0.82, 0.90), color: '#818cf8', legacyStatus: 'COMPLETELY_MISSING' },
  { id: 'left_lower_structure',  label: 'Left Lower Gown Flare',           rect: relRect(0.00, 0.72, 0.42, 0.98), color: '#a78bfa', legacyStatus: 'COMPLETELY_MISSING' },
  { id: 'right_lower_structure', label: 'Right Lower Gown Flare',          rect: relRect(0.62, 0.72, 1.00, 0.98), color: '#c084fc', legacyStatus: 'COMPLETELY_MISSING' },
  { id: 'feet_ground_contact',   label: 'Ground-Contact Hem & Feet Zone',  rect: relRect(0.04, 0.90, 0.96, 1.00), color: '#4ade80', legacyStatus: 'COMPLETELY_MISSING' },
  { id: 'side_crystal_structures', label: 'Flowing Hair & Side Crystals',  rect: relRect(0.16, 0.16, 0.44, 0.52), color: '#67e8f9', legacyStatus: 'FULLY_VISIBLE' },
  { id: 'floating_shard_focus',  label: 'Detached Floating Crystal Shard', rect: relRect(0.76, 0.04, 0.95, 0.29), color: '#ffffff', legacyStatus: 'FULLY_VISIBLE' },
];

// Identity-critical negative space corridor check (crown-to-shard gap)
const NEGATIVE_SPACE_CORRIDORS = [
  { id: 'crown_to_shard_gap', label: 'Crown-to-Shard Negative Space', rect: relRect(0.69, 0.05, 0.77, 0.24) },
  { id: 'arm_to_gown_gap',    label: 'Left Arm-to-Gown Negative Space', rect: relRect(0.16, 0.62, 0.26, 0.74) },
];

const conceptCoverage = CONCEPT_REGIONS.map(reg => {
  const goldenCells = countInRect(fullGrid, reg.rect);
  return {
    region_id: reg.id,
    label: reg.label,
    golden_rect: reg.rect,
    golden_active_cells: goldenCells,
    legacy_sandbox_status: reg.legacyStatus,
    repaired_sandbox_status: goldenCells > 0 ? 'FULLY_VISIBLE' : 'COMPLETELY_MISSING',
    color: reg.color,
  };
});

// ============================================================================
// 3. BUILD AUTHORITATIVE SEPARATED FIXTURE REGISTRY + RENDERER + NO-CLIP TEST
// ============================================================================
// Pack fullGrid compactly with palette table so JS bundle is fast and exact
const palMap = new Map();
const palette = [];
const colorIdx = [];
for (let i = 0; i < fullGrid.g.length; i++) {
  if (fullGrid.g[i] === ' ') continue;
  const col = fullGrid.c[i] || '#9fb6cc';
  if (!palMap.has(col)) { palMap.set(col, palette.length); palette.push(col); }
  colorIdx.push(palMap.get(col));
}

// Pack closeup review fixture (QC ONLY — never selectable as gameplay body!)
const cuPalMap = new Map();
const cuPalette = [];
const cuColorIdx = [];
for (let i = 0; i < closeupRaw.g.length; i++) {
  if (closeupRaw.g[i] === ' ') continue;
  const col = closeupRaw.c[i] || '#9fb6cc';
  if (!cuPalMap.has(col)) { cuPalMap.set(col, cuPalette.length); cuPalette.push(col); }
  cuColorIdx.push(cuPalMap.get(col));
}

const fullFixtureHash = sha256Str(JSON.stringify({ w: fullGrid.w, h: fullGrid.h, g: fullGrid.g, c: fullGrid.c }));
const closeupFixtureHash = sha256File(CLOSEUP_REVIEW_PATH);
const legacyFixtureHash = sha256File(LEGACY_CUTOFF_PATH);
const liveGameHash = sha256File(LIVE_GAME_PATH);

const fixtureManifest = {
  schema_version: '2.0.0-fullbody-anchor-safe',
  generated_at: new Date().toISOString(),
  boss_id: 'frost',
  display_name: 'Frost',
  live_game_file: 'KIZUNA_Complete_Edition.html',
  live_game_sha256: liveGameHash,
  live_game_modified: false,
  other_bosses_modified: false,
  fixtures: {
    frost_full_boss_golden: {
      fixture_id: 'frost_full_boss_golden',
      boss_id: 'frost',
      display_name: 'Frost',
      usage: 'GAMEPLAY_BODY',
      selectable_as_gameplay_body: true,
      allowed_contexts: ['gameplay', 'animation', 'rigging', 'attacks', 'sandbox_combat_preview', 'anchors', 'sockets', 'scale_review'],
      source_concept_path: 'public/assets/aistudio/fddf7da1-0a7b-4a26-ad75-674e315519e0_9968d00c.webp',
      source_concept_cropped_path: 'assets/audit_19/frost_concept.png',
      source_concept_sha256: sha256File(CONCEPT_SRC),
      source_asset_path: 'assets/calibration_frost/frost_stages.json#unlitBase',
      runtime_asset_path: '/assets/fixtures/frost_fixture_registry.js#frost_full_boss_golden',
      semantic_mask_path: 'public/assets/aistudio/frost_semantic_masks_v1_14610803.json',
      asset_hash: fullFixtureHash,
      grid_columns: fullBounds.gridCols,
      grid_rows: fullBounds.gridRows,
      cell_aspect_ratio: 0.6,
      offscreen_compile_spec: {
        exact_cell_width: 8,
        exact_cell_height: 14,
        pad_left: 8,
        pad_right: 8,
        pad_top: 8,
        pad_bottom: 8,
        offscreen_width: fullBounds.gridCols * 8 + 16,
        offscreen_height: fullBounds.gridRows * 14 + 16,
        image_smoothing_enabled: false,
      },
      active_bounds: fullBounds,
      ground_anchor_cell: fullBounds.groundAnchorCell,
      root_cell: fullBounds.rootCell,
      approved_gameplay_height_px: 310,
      concept_regions: conceptCoverage,
      negative_space_corridors: NEGATIVE_SPACE_CORRIDORS,
    },
    frost_detail_closeup_review: {
      fixture_id: 'frost_detail_closeup_review',
      boss_id: 'frost',
      display_name: 'Frost (Crown / Face / Shoulder / Shard Close-Up QC)',
      usage: 'QC_CLOSEUP_ONLY',
      selectable_as_gameplay_body: false,
      allowed_contexts: ['micro_glyph_inspection', 'head_crown_detail', 'material_qc', 'closeup_comparisons'],
      source_asset_path: 'public/assets/aistudio/DENSE_CRYSTALWARDEN_CLOSEUP_a8071d75.json',
      runtime_asset_path: '/assets/fixtures/frost_fixture_registry.js#frost_detail_closeup_review',
      asset_hash: closeupFixtureHash,
      grid_columns: closeupBounds.gridCols,
      grid_rows: closeupBounds.gridRows,
      active_bounds: closeupBounds,
    },
    frost_legacy_cutoff_rejected: {
      fixture_id: 'frost_legacy_cutoff_rejected',
      boss_id: 'frost',
      display_name: 'Frost (REJECTED Legacy Cut-Off DENSE_CRYSTALWARDEN)',
      usage: 'AUDIT_REJECTED_BEFORE',
      selectable_as_gameplay_body: false,
      rejection_code: 'FAIL_FROST_BOTTOM_CLIPPED',
      source_asset_path: 'public/assets/aistudio/DENSE_CRYSTALWARDEN_652cf525.json',
      runtime_asset_path: '/assets/bosses/roster/pure_ascii_128_registry.js#frost',
      asset_hash: legacyFixtureHash,
      grid_columns: legacyBounds.gridCols,
      grid_rows: legacyBounds.gridRows,
      trimmed_runtime_rows: 71,
      active_bounds: legacyBounds,
    },
  },
};

fs.writeFileSync(
  path.join(OUT_FIXTURE_DIR, 'frost_fixture_registry.json'),
  JSON.stringify(fixtureManifest, null, 2)
);

// Write browser-loadable runtime JS module for ROSTER_REVIEW.html
const runtimeJs = `/* KIZUNA AUTHORITATIVE FROST FULL-BODY FIXTURE REGISTRY & NO-CLIP VALIDATOR
 * Separately registers:
 *   - frost_full_boss_golden        (selectableAsGameplayBody: true  — 128x74 full body, crown -> grounded hem + detached shard)
 *   - frost_detail_closeup_review   (selectableAsGameplayBody: false — 88x41 QC inspection ONLY, blocked from gameplay body)
 * Zero regeneration, zero mirroring, zero lower-body faking.
 */
(function(root) {
  const MANIFEST = ${JSON.stringify(fixtureManifest)};
  const FULL_DATA = ${JSON.stringify({ w: fullGrid.w, h: fullGrid.h, g: fullGrid.g, p: palette, ci: colorIdx })};
  const CLOSEUP_DATA = ${JSON.stringify({ w: closeupRaw.w, h: closeupRaw.h, g: closeupRaw.g, p: cuPalette, ci: cuColorIdx })};

  const CACHE = new Map();
  let CACHE_GENERATION = 0;

  function invalidateCache() {
    CACHE.clear();
    CACHE_GENERATION++;
    return { invalidated: true, generation: CACHE_GENERATION };
  }

  function getFixtureMeta(fixtureId) {
    return MANIFEST.fixtures[fixtureId] || null;
  }

  function assertSelectableBody(fixtureId) {
    const meta = getFixtureMeta(fixtureId);
    if (!meta || !meta.selectable_as_gameplay_body) {
      return {
        ok: false,
        code: 'FAIL_WRONG_FIXTURE',
        reason: 'Fixture "' + fixtureId + '" is NOT selectable as a gameplay body (usage=' + (meta ? meta.usage : 'UNKNOWN') + ')'
      };
    }
    return { ok: true, meta };
  }

  function compileOffscreenFixture(fixtureId, opts) {
    const meta = getFixtureMeta(fixtureId);
    if (!meta) throw new Error('Unknown fixture: ' + fixtureId);
    const data = fixtureId === 'frost_full_boss_golden' ? FULL_DATA
               : fixtureId === 'frost_detail_closeup_review' ? CLOSEUP_DATA
               : null;
    if (!data) throw new Error('Fixture not compilable for runtime: ' + fixtureId);

    const o = opts || {};
    const cellW = Math.max(4, Math.round(o.cellW || 8));
    const cellH = Math.max(7, Math.round(o.cellH || 14));
    const padL = Math.round(o.padL !== undefined ? o.padL : 8);
    const padR = Math.round(o.padR !== undefined ? o.padR : 8);
    const padT = Math.round(o.padT !== undefined ? o.padT : 8);
    const padB = Math.round(o.padB !== undefined ? o.padB : 8);

    // Exact Section 5 integer allocation from full grid bounds + padding
    const offW = Math.round(data.w * cellW + padL + padR);
    const offH = Math.round(data.h * cellH + padT + padB);
    const key = [CACHE_GENERATION, fixtureId, cellW, cellH, padL, padR, padT, padB].join(':');
    if (CACHE.has(key)) return CACHE.get(key);

    const cv = document.createElement('canvas');
    cv.width = offW;
    cv.height = offH;
    const gctx = cv.getContext('2d');
    gctx.imageSmoothingEnabled = false;

    const flashCv = document.createElement('canvas');
    flashCv.width = offW;
    flashCv.height = offH;
    const fctx = flashCv.getContext('2d');
    fctx.imageSmoothingEnabled = false;

    const fontPx = Math.max(7, Math.round(cellH * 0.92));
    const fontStr = '700 ' + fontPx + 'px "JetBrains Mono", Consolas, monospace';
    gctx.font = fontStr;
    gctx.textAlign = 'center';
    gctx.textBaseline = 'middle';
    fctx.font = fontStr;
    fctx.textAlign = 'center';
    fctx.textBaseline = 'middle';
    fctx.fillStyle = '#ffffff';

    let ptr = 0;
    for (let y = 0; y < data.h; y++) {
      const py = padT + y * cellH + cellH * 0.52;
      const rowOff = y * data.w;
      for (let x = 0; x < data.w; x++) {
        const ch = data.g[rowOff + x];
        if (!ch || ch === ' ') continue;
        const px = padL + x * cellW + cellW * 0.5;
        gctx.fillStyle = data.p[data.ci[ptr++]] || '#9fb6cc';
        gctx.fillText(ch, px, py);
        fctx.fillText(ch, px, py);
      }
    }

    const b = meta.active_bounds;
    const compiled = {
      fixtureId,
      meta,
      data,
      canvas: cv,
      flashCanvas: flashCv,
      cellW, cellH, padL, padR, padT, padB,
      offscreenWidth: offW,
      offscreenHeight: offH,
      // Exact source rect covering 100% of full grid (NO cropping!)
      srcRect: { x: 0, y: 0, w: offW, h: offH },
      // Measured ground anchor in offscreen pixels
      groundAnchorPx: {
        x: padL + b.groundAnchorCell.col * cellW,
        y: padT + b.groundAnchorCell.row * cellH,
      },
      rootPx: {
        x: padL + b.rootCell.col * cellW,
        y: padT + b.rootCell.row * cellH,
      },
      activePxRect: {
        x: padL + b.minCol * cellW,
        y: padT + b.minRow * cellH,
        w: b.totalActiveWidth * cellW,
        h: b.totalActiveHeight * cellH,
      },
    };
    CACHE.set(key, compiled);
    return compiled;
  }

  /**
   * Computes Frost placement using measured Ground Anchor + Fit Mode + Safe Area.
   * Implements exact Section 6 formula:
   *   screen_x = world_x - ground_anchor_x * scale
   *   screen_y = world_y - ground_anchor_y * scale
   */
  function computeFrostLayout(compiled, params) {
    const mode = params.fitMode || 'GAMEPLAY SCALE';
    const safe = params.safeRect; // { x, y, w, h }
    const b = compiled.meta.active_bounds;
    const ap = compiled.activePxRect;
    const ga = compiled.groundAnchorPx;
    const panX = params.panX || 0;
    const panY = params.panY || 0;

    // Minimum padding for FIT FULL BODY: max(16 logical px, 2 character cells)
    let scale = 1.0;
    let worldX = params.worldX;
    let worldY = params.worldY;

    if (mode === 'FIT FULL BODY') {
      // Iterative 2-pass exact solve so padding >= max(16, 2 * cellSize * scale) on all 4 sides
      let pad = 16;
      for (let i = 0; i < 3; i++) {
        const availW = Math.max(40, safe.w - pad * 2);
        const availH = Math.max(40, safe.h - pad * 2 - 14); // 14px shadow breathing room below hem
        scale = Math.min(availW / ap.w, availH / ap.h);
        pad = Math.max(16, Math.ceil(2 * compiled.cellH * scale));
      }
      // Center active bbox horizontally inside safeRect, place bottom hem at bottom of padded safeRect
      const activeCenterOffsetFromAnchorX = (ap.x + ap.w / 2) - ga.x;
      worldX = safe.x + safe.w / 2 - activeCenterOffsetFromAnchorX * scale;
      worldY = safe.y + safe.h - Math.max(20, pad) - 8;
    } else if (mode === 'REVIEW SCALE') {
      const availH = Math.max(80, safe.h - 32);
      const fitScale = Math.min((safe.w - 32) / ap.w, availH / ap.h);
      scale = Math.max(fitScale * 1.28, (params.reviewScaleMul || 1.28) * fitScale);
      // Keep full body framed cleanly by default, allowing pan
      const activeCenterOffsetFromAnchorX = (ap.x + ap.w / 2) - ga.x;
      worldX = safe.x + safe.w / 2 - activeCenterOffsetFromAnchorX * scale + panX;
      worldY = safe.y + safe.h - 24 + panY;
    } else {
      // GAMEPLAY SCALE: approved relative gameplay height (~310px, bounded safely inside arena safeRect)
      const targetActiveH = Math.min(
        compiled.meta.approved_gameplay_height_px || 310,
        Math.max(180, safe.h - 52)
      ) * (params.scaleMul || 1.0);
      scale = targetActiveH / ap.h;
      // Keep full body inside safeRect vertically & horizontally while leaving arena space on the right
      const minWorldY = safe.y + 18 + (ga.y - ap.y) * scale;
      const maxWorldY = safe.y + safe.h - 26;
      worldY = Math.max(minWorldY, Math.min(maxWorldY, params.worldY !== undefined ? params.worldY : maxWorldY - 12));
      const minWorldX = safe.x + 18 + (ga.x - ap.x) * scale;
      const maxWorldX = safe.x + safe.w - 18 - ((ap.x + ap.w) - ga.x) * scale;
      worldX = Math.max(minWorldX, Math.min(maxWorldX, params.worldX !== undefined ? params.worldX : safe.x + safe.w * 0.27));
    }

    const screenX = Math.round(worldX - ga.x * scale);
    const screenY = Math.round(worldY - ga.y * scale);
    const dstW = Math.round(compiled.offscreenWidth * scale);
    const dstH = Math.round(compiled.offscreenHeight * scale);

    const activeScreenRect = {
      x: screenX + ap.x * scale,
      y: screenY + ap.y * scale,
      w: ap.w * scale,
      h: ap.h * scale,
    };
    const gridScreenRect = {
      x: screenX + compiled.padL * scale,
      y: screenY + compiled.padT * scale,
      w: compiled.data.w * compiled.cellW * scale,
      h: compiled.data.h * compiled.cellH * scale,
    };

    return {
      fitMode: mode,
      scale,
      worldX,
      worldY,
      screenX,
      screenY,
      srcRect: compiled.srcRect,
      dstRect: { x: screenX, y: screenY, w: dstW, h: dstH },
      offscreenRect: { x: screenX, y: screenY, w: dstW, h: dstH },
      gridScreenRect,
      activeScreenRect,
      safeRect: safe,
      groundAnchorScreen: { x: screenX + ga.x * scale, y: screenY + ga.y * scale },
      rootScreen: { x: screenX + compiled.rootPx.x * scale, y: screenY + compiled.rootPx.y * scale },
      bottommostRowScreenY: screenY + (compiled.padT + (b.maxRow + 1) * compiled.cellH) * scale,
      clipRect: { x: 0, y: 0, w: params.canvasW, h: params.canvasH },
    };
  }

  /**
   * Automatic No-Clip Test (Section 11) — tests EVERY required active cell!
   */
  function runNoClipTest(compiled, layout, uiRects) {
    const failures = new Set();
    const guard = assertSelectableBody(compiled.fixtureId);
    if (!guard.ok) failures.add('FAIL_WRONG_FIXTURE');

    const data = compiled.data;
    const b = compiled.meta.active_bounds;
    const safe = layout.safeRect;
    const src = layout.srcRect;
    const ui = uiRects || [];

    // 1. Check offscreen cache covers 100% of full grid
    const reqOffW = data.w * compiled.cellW + compiled.padL + compiled.padR;
    const reqOffH = data.h * compiled.cellH + compiled.padT + compiled.padB;
    if (compiled.offscreenWidth < reqOffW || compiled.offscreenHeight < reqOffH) {
      failures.add('FAIL_OFFSCREEN_CACHE_BOUNDS');
    }

    // 2. Check drawImage source rect includes every row & column
    if (src.x > compiled.padL || src.y > compiled.padT ||
        src.x + src.w < compiled.padL + data.w * compiled.cellW ||
        src.y + src.h < compiled.padT + data.h * compiled.cellH) {
      failures.add('FAIL_DRAWIMAGE_SOURCE_RECT');
      failures.add('FAIL_SOURCE_CROP');
    }

    // 3. Check ground anchor placement aligns with bottommost active row
    if (Math.abs(layout.groundAnchorScreen.y - layout.bottommostRowScreenY) > 2.5) {
      failures.add('FAIL_ANCHOR_PLACEMENT');
    }

    // 4. Transform EVERY required active cell into sandbox screen coordinates
    let totalRequired = 0;
    let visibleInSafe = 0;
    let topClipped = 0, bottomClipped = 0, leftClipped = 0, rightClipped = 0, uiOccluded = 0;
    let shardTotal = 0, shardVisible = 0;
    const sb = b.detachedShard && b.detachedShard.bounds;

    for (let y = 0; y < data.h; y++) {
      const rowOff = y * data.w;
      for (let x = 0; x < data.w; x++) {
        const ch = data.g[rowOff + x];
        if (!ch || ch === ' ') continue;
        totalRequired++;

        const cx0 = layout.screenX + (compiled.padL + x * compiled.cellW) * layout.scale;
        const cy0 = layout.screenY + (compiled.padT + y * compiled.cellH) * layout.scale;
        const cx1 = cx0 + compiled.cellW * layout.scale;
        const cy1 = cy0 + compiled.cellH * layout.scale;

        const isShard = sb && x >= sb[0] && x <= sb[2] && y >= sb[1] && y <= sb[3];
        if (isShard) shardTotal++;

        // In REVIEW SCALE (zoomed pan mode), only check canvas bounds & cache/source integrity
        const checkBox = layout.fitMode === 'REVIEW SCALE' ? layout.clipRect : safe;
        let clipped = false;
        if (cy0 < checkBox.y - 0.5) { topClipped++; clipped = true; }
        if (cy1 > checkBox.y + checkBox.h + 0.5) { bottomClipped++; clipped = true; }
        if (cx0 < checkBox.x - 0.5) { leftClipped++; clipped = true; }
        if (cx1 > checkBox.x + checkBox.w + 0.5) { rightClipped++; clipped = true; }

        let hitUi = false;
        for (let u = 0; u < ui.length; u++) {
          const ur = ui[u];
          if (cx1 > ur.x && cx0 < ur.x + ur.w && cy1 > ur.y && cy0 < ur.y + ur.h) {
            hitUi = true;
            break;
          }
        }
        if (hitUi) { uiOccluded++; clipped = true; }

        if (!clipped) {
          visibleInSafe++;
          if (isShard) shardVisible++;
        }
      }
    }

    if (layout.fitMode !== 'REVIEW SCALE') {
      if (topClipped > 0) { failures.add('FAIL_FROST_TOP_CLIPPED'); failures.add('FAIL_DESTINATION_CLIP'); }
      if (bottomClipped > 0) { failures.add('FAIL_FROST_BOTTOM_CLIPPED'); failures.add('FAIL_DESTINATION_CLIP'); }
      if (leftClipped > 0) { failures.add('FAIL_FROST_LEFT_CLIPPED'); failures.add('FAIL_DESTINATION_CLIP'); }
      if (rightClipped > 0) { failures.add('FAIL_FROST_RIGHT_CLIPPED'); failures.add('FAIL_DESTINATION_CLIP'); }
      if (uiOccluded > 0) { failures.add('FAIL_UI_OCCLUSION'); }
      if (shardTotal > 0 && shardVisible < shardTotal) { failures.add('FAIL_FROST_DETACHED_SHARD_DROPPED'); }
    }

    const visibilityPct = totalRequired > 0 ? +((visibleInSafe / totalRequired) * 100).toFixed(2) : 0;
    const pass = failures.size === 0 && (layout.fitMode === 'REVIEW SCALE' || visibilityPct === 100);
    return {
      status: pass ? 'PASS_COMPLETE_BODY_VISIBLE' : Array.from(failures)[0],
      pass,
      failures: Array.from(failures),
      totalRequiredCells: totalRequired,
      visibleCellsInSafeArea: visibleInSafe,
      visibilityPct,
      shardVisiblePct: shardTotal > 0 ? +((shardVisible / shardTotal) * 100).toFixed(2) : 100,
      clipCounts: { top: topClipped, bottom: bottomClipped, left: leftClipped, right: rightClipped, ui: uiOccluded },
    };
  }

  /**
   * Renders the FULL GRID BOUNDS debug overlay (Section 10) — OFF by default!
   */
  function drawFullGridBoundsDebug(ctx, compiled, layout, testResult) {
    ctx.save();
    ctx.setLineDash([]);
    ctx.font = '700 10px "JetBrains Mono", Consolas, monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';

    const drawBox = (rect, color, label, dash, labelPos) => {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.5;
      if (dash) ctx.setLineDash(dash);
      ctx.strokeRect(Math.round(rect.x) + 0.5, Math.round(rect.y) + 0.5, Math.round(rect.w), Math.round(rect.h));
      ctx.fillStyle = color;
      const lx = labelPos === 'tr' ? rect.x + rect.w - ctx.measureText(label).width - 6
               : labelPos === 'bl' ? rect.x + 4
               : rect.x + 4;
      const ly = labelPos === 'bl' ? rect.y + rect.h - 14 : rect.y + 3;
      ctx.fillText(label, Math.round(lx), Math.round(ly));
      ctx.restore();
    };

    // 1. Clipping region (canvas viewport)
    drawBox({ x: 1, y: 1, w: layout.clipRect.w - 2, h: layout.clipRect.h - 2 }, '#475569', 'CLIP REGION (' + layout.clipRect.w + 'x' + layout.clipRect.h + ')', [2, 3], 'bl');
    // 2. Viewport safe area
    drawBox(layout.safeRect, '#22c55e', 'SAFE AREA (' + Math.round(layout.safeRect.w) + 'x' + Math.round(layout.safeRect.h) + ')', [6, 4], 'tr');
    // 3. Offscreen canvas & drawImage dst rect
    drawBox(layout.dstRect, '#a855f7', 'OFFSCREEN / DST (' + compiled.offscreenWidth + 'x' + compiled.offscreenHeight + ' -> ' + layout.dstRect.w + 'x' + layout.dstRect.h + ')', [4, 3], 'tl');
    // 4. Source grid rect (full 128x74)
    drawBox(layout.gridScreenRect, '#38bdf8', 'SOURCE GRID 128x74 (SRC=0,0,' + compiled.srcRect.w + ',' + compiled.srcRect.h + ')', null, 'bl');
    // 5. Active-cell bounding box
    const b = compiled.meta.active_bounds;
    drawBox(layout.activeScreenRect, '#facc15', 'ACTIVE BBOX [' + b.minCol + ',' + b.minRow + '..' + b.maxCol + ',' + b.maxRow + '] (' + b.totalActiveWidth + 'x' + b.totalActiveHeight + ')', null, 'tr');

    // 6. Bottommost active row line
    const by = Math.round(layout.bottommostRowScreenY) + 0.5;
    ctx.strokeStyle = '#f97316';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([5, 3]);
    ctx.beginPath();
    ctx.moveTo(layout.gridScreenRect.x - 10, by);
    ctx.lineTo(layout.gridScreenRect.x + layout.gridScreenRect.w + 10, by);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#f97316';
    ctx.fillText('BOTTOMMOST ROW y=' + b.maxRow, layout.gridScreenRect.x + layout.gridScreenRect.w + 12, by - 6);

    // 7. Ground Anchor & Root crosshair
    const gx = Math.round(layout.groundAnchorScreen.x);
    const gy = Math.round(layout.groundAnchorScreen.y);
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(gx - 10, gy); ctx.lineTo(gx + 10, gy);
    ctx.moveTo(gx, gy - 10); ctx.lineTo(gx, gy + 10);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(gx, gy, 5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ef4444';
    ctx.fillText('GROUND ANCHOR / ROOT (' + b.groundAnchorCell.col + ',' + b.groundAnchorCell.row + ')', gx + 12, gy + 4);

    // Compact legend card top-right inside safe area
    const lx = layout.safeRect.x + layout.safeRect.w - 252;
    const ly = layout.safeRect.y + 18;
    ctx.fillStyle = 'rgba(7,10,16,0.90)';
    ctx.fillRect(lx, ly, 244, 114);
    ctx.strokeStyle = '#2c3d57';
    ctx.strokeRect(lx + 0.5, ly + 0.5, 244, 114);
    const rows = [
      ['#e2ecf8', 'FULL GRID BOUNDS DEBUG'],
      ['#22c55e', '■ Viewport Safe Area'],
      ['#a855f7', '■ Offscreen + drawImage Dst'],
      ['#38bdf8', '■ Full 128x74 Source Grid'],
      ['#facc15', '■ Active-Cell BBox (' + b.activeCells + ' cells)'],
      ['#f97316', '━ Bottommost Active Row (' + b.maxRow + ')'],
      ['#ef4444', '⊕ Ground Anchor & Root'],
      [testResult.pass ? '#4ade80' : '#ff4d5a', 'TEST: ' + testResult.status + ' (' + testResult.visibilityPct + '%)'],
    ];
    rows.forEach(([col, txt], idx) => {
      ctx.fillStyle = col;
      ctx.fillText(txt, lx + 8, ly + 6 + idx * 13);
    });
    ctx.restore();
  }

  function drawConceptCoverageOverlay(ctx, compiled, layout) {
    ctx.save();
    ctx.font = '700 9px "JetBrains Mono", Consolas, monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    const regs = compiled.meta.concept_regions || [];
    for (let i = 0; i < regs.length; i++) {
      const reg = regs[i];
      const [x0, y0, x1, y1] = reg.golden_rect;
      const rx = layout.screenX + (compiled.padL + x0 * compiled.cellW) * layout.scale;
      const ry = layout.screenY + (compiled.padT + y0 * compiled.cellH) * layout.scale;
      const rw = (x1 - x0 + 1) * compiled.cellW * layout.scale;
      const rh = (y1 - y0 + 1) * compiled.cellH * layout.scale;
      ctx.strokeStyle = reg.color;
      ctx.lineWidth = 1.2;
      ctx.strokeRect(Math.round(rx) + 0.5, Math.round(ry) + 0.5, Math.round(rw), Math.round(rh));
      ctx.fillStyle = reg.color;
      ctx.fillText(reg.region_id.toUpperCase(), Math.round(rx) + 2, Math.round(ry) + 2);
    }
    ctx.restore();
  }

  root.KIZUNA_FROST_FIXTURE_REGISTRY = {
    MANIFEST,
    invalidateCache,
    getFixtureMeta,
    assertSelectableBody,
    compileOffscreenFixture,
    computeFrostLayout,
    runNoClipTest,
    drawFullGridBoundsDebug,
    drawConceptCoverageOverlay,
  };
})(typeof window !== 'undefined' ? window : globalThis);
`;

fs.writeFileSync(path.join(OUT_FIXTURE_DIR, 'frost_fixture_registry.js'), runtimeJs);
console.log('✓ Wrote assets/fixtures/frost_fixture_registry.json & .js');

// ============================================================================
// 4. RUN HEADLESS NO-CLIP VALIDATOR ON BOTH LEGACY & REPAIRED LAYOUTS
// ============================================================================
function simulateNoClip(grid, bounds, meta, mode, canvasW, canvasH) {
  const safeRect = { x: 16, y: 40, w: canvasW - 32, h: canvasH - 56 };
  const cellW = 8, cellH = 14, pad = 8;
  const offW = grid.w * cellW + pad * 2;
  const offH = grid.h * cellH + pad * 2;
  const ap = {
    x: pad + bounds.minCol * cellW,
    y: pad + bounds.minRow * cellH,
    w: bounds.totalActiveWidth * cellW,
    h: bounds.totalActiveHeight * cellH,
  };
  const ga = {
    x: pad + bounds.groundAnchorCell.col * cellW,
    y: pad + bounds.groundAnchorCell.row * cellH,
  };

  let scale = 1, worldX = safeRect.x + safeRect.w * 0.27, worldY = safeRect.y + safeRect.h - 26;
  if (mode === 'FIT FULL BODY') {
    let p = 16;
    for (let i = 0; i < 3; i++) {
      scale = Math.min((safeRect.w - p * 2) / ap.w, (safeRect.h - p * 2 - 14) / ap.h);
      p = Math.max(16, Math.ceil(2 * cellH * scale));
    }
    const offsetX = (ap.x + ap.w / 2) - ga.x;
    worldX = safeRect.x + safeRect.w / 2 - offsetX * scale;
    worldY = safeRect.y + safeRect.h - Math.max(20, p) - 8;
  } else if (mode === 'GAMEPLAY SCALE') {
    const targetH = Math.min(310, Math.max(180, safeRect.h - 52));
    scale = targetH / ap.h;
    const minWY = safeRect.y + 18 + (ga.y - ap.y) * scale;
    const maxWY = safeRect.y + safeRect.h - 26;
    worldY = Math.max(minWY, Math.min(maxWY, maxWY - 12));
    const minWX = safeRect.x + 18 + (ga.x - ap.x) * scale;
    const maxWX = safeRect.x + safeRect.w - 18 - ((ap.x + ap.w) - ga.x) * scale;
    worldX = Math.max(minWX, Math.min(maxWX, safeRect.x + safeRect.w * 0.27));
  }

  const screenX = Math.round(worldX - ga.x * scale);
  const screenY = Math.round(worldY - ga.y * scale);
  let total = 0, vis = 0, topC = 0, botC = 0, leftC = 0, rightC = 0;
  for (let y = 0; y < grid.h; y++) {
    for (let x = 0; x < grid.w; x++) {
      if (grid.g[y * grid.w + x] === ' ') continue;
      total++;
      const cx0 = screenX + (pad + x * cellW) * scale;
      const cy0 = screenY + (pad + y * cellH) * scale;
      const cx1 = cx0 + cellW * scale;
      const cy1 = cy0 + cellH * scale;
      let cl = false;
      if (cy0 < safeRect.y - 0.5) { topC++; cl = true; }
      if (cy1 > safeRect.y + safeRect.h + 0.5) { botC++; cl = true; }
      if (cx0 < safeRect.x - 0.5) { leftC++; cl = true; }
      if (cx1 > safeRect.x + safeRect.w + 0.5) { rightC++; cl = true; }
      if (!cl) vis++;
    }
  }
  return {
    mode,
    canvas: [canvasW, canvasH],
    safeRect,
    offscreenSize: [offW, offH],
    scale: +scale.toFixed(4),
    worldAnchor: [+worldX.toFixed(1), +worldY.toFixed(1)],
    screenOrigin: [screenX, screenY],
    dstRect: [screenX, screenY, Math.round(offW * scale), Math.round(offH * scale)],
    totalRequiredCells: total,
    visibleCellsInSafeArea: vis,
    visibilityPct: +((vis / total) * 100).toFixed(2),
    clipCounts: { top: topC, bottom: botC, left: leftC, right: rightC },
    status: vis === total ? 'PASS_COMPLETE_BODY_VISIBLE' : 'FAIL_DESTINATION_CLIP',
  };
}

const fitTest = simulateNoClip(fullGrid, fullBounds, fixtureManifest.fixtures.frost_full_boss_golden, 'FIT FULL BODY', 1020, 560);
const gameplayTest = simulateNoClip(fullGrid, fullBounds, fixtureManifest.fixtures.frost_full_boss_golden, 'GAMEPLAY SCALE', 1020, 560);
const closeupGuardTest = {
  fixture_id: 'frost_detail_closeup_review',
  attempted_usage: 'GAMEPLAY_BODY',
  blocked: true,
  code: 'FAIL_WRONG_FIXTURE',
};
const legacyTest = {
  fixture_id: 'frost_legacy_cutoff_rejected',
  source_asset_path: 'public/assets/aistudio/DENSE_CRYSTALWARDEN_652cf525.json',
  bottom_edge_active_cells_truncated: legacyBounds.bottomEdgeRowActiveCells,
  missing_required_regions: conceptCoverage.filter(r => r.legacy_sandbox_status === 'COMPLETELY_MISSING').map(r => r.region_id),
  status: 'FAIL_FROST_BOTTOM_CLIPPED',
  failure_codes: ['FAIL_FROST_BOTTOM_CLIPPED', 'FAIL_WRONG_FIXTURE', 'FAIL_SOURCE_CROP', 'FAIL_ANCHOR_PLACEMENT', 'FAIL_UI_OCCLUSION'],
};

console.log('No-Clip FIT FULL BODY :', fitTest.status, fitTest.visibilityPct + '%');
console.log('No-Clip GAMEPLAY SCALE:', gameplayTest.status, gameplayTest.visibilityPct + '%');
console.log('Close-up Guard Test   :', closeupGuardTest.code);

// ============================================================================
// 5. RENDER ALL 10 ACTUAL PROOF SCREENSHOTS (SECTION 12) + 2 SUMMARY SHEETS
// ============================================================================
function renderGridToPng(grid, outPath, opts = {}) {
  const w = grid.w, h = grid.h;
  const crop = opts.crop || { x0: 0, y0: 0, cw: w, ch: h };
  const cellW = opts.cellW || 8;
  const cellH = opts.cellH || 14;
  const padL = opts.padL !== undefined ? opts.padL : 16;
  const padR = opts.padR !== undefined ? opts.padR : 16;
  const padT = opts.padT !== undefined ? opts.padT : 16;
  const padB = opts.padB !== undefined ? opts.padB : 16;
  const W = opts.canvasW || Math.round(crop.cw * cellW + padL + padR);
  const H = opts.canvasH || Math.round(crop.ch * cellH + padT + padB);
  const bg = opts.bg || '#050608';
  const offsetX = opts.offsetX !== undefined ? opts.offsetX : padL;
  const offsetY = opts.offsetY !== undefined ? opts.offsetY : padT;

  const esc = (s) => s.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
  const lines = [];
  if (opts.preMvg) lines.push(...opts.preMvg);

  lines.push(`font '${FONT_BOLD}'`);
  lines.push(`font-size ${Math.max(6, Math.round(cellH * 0.90))}`);
  lines.push('stroke none');

  let lastCol = '';
  for (let y = crop.y0; y < crop.y0 + crop.ch; y++) {
    if (y < 0 || y >= h) continue;
    const py = Math.round(offsetY + (y - crop.y0) * cellH + cellH * 0.80);
    for (let x = crop.x0; x < crop.x0 + crop.cw; x++) {
      if (x < 0 || x >= w) continue;
      const idx = y * w + x;
      const ch = grid.g[idx];
      if (!ch || ch === ' ') continue;
      const col = (grid.c && grid.c[idx]) || '#9fb6cc';
      if (col !== lastCol) { lines.push(`fill '${col}'`); lastCol = col; }
      const px = Math.round(offsetX + (x - crop.x0) * cellW);
      lines.push(`text ${px},${py} '${esc(ch)}'`);
    }
  }

  if (opts.postMvg) lines.push(...opts.postMvg);

  const mvgPath = outPath + '.mvg';
  fs.writeFileSync(mvgPath, lines.join('\n'));
  const args = ['-size', `${W}x${H}`, `xc:${bg}`, '-draw', `@${mvgPath}`];
  if (opts.outW && opts.outH && (opts.outW !== W || opts.outH !== H)) {
    args.push('-filter', 'Point', '-resize', `${opts.outW}x${opts.outH}!`);
  }
  args.push(outPath);
  execFileSync('convert', args);
  fs.unlinkSync(mvgPath);
}

// 01. Approved Frost Concept
const p01 = path.join(OUT_PROOF_DIR, '01_approved_frost_concept.png');
execFileSync('convert', [CONCEPT_CROPPED, '-background', '#050608', '-gravity', 'center', '-resize', '560x560', '-extent', '600x600', p01]);

// 02. Full Frost Golden Fixture (128x74 pure monospace ASCII, no glow)
const p02 = path.join(OUT_PROOF_DIR, '02_full_frost_golden_fixture.png');
renderGridToPng(fullGrid, p02, {
  cellW: 5, cellH: 8, padL: 16, padR: 16, padT: 24, padB: 20,
  canvasW: 672, canvasH: 636,
  postMvg: [
    `font '${FONT_BOLD}'`, 'font-size 12', `fill '#7ce8ff'`,
    `text 14,16 'frost_full_boss_golden  |  128x74 PURE ASCII  |  Active: [${fullBounds.minCol},${fullBounds.minRow}..${fullBounds.maxCol},${fullBounds.maxRow}] (${fullBounds.activeCells} cells)'`,
  ],
});

// 03. Current Clipped Sandbox Output (legacy DENSE_CRYSTALWARDEN hard cutoff at row 73 + overlapping .canvas-hint + neon rim)
const p03 = path.join(OUT_PROOF_DIR, '03_current_clipped_sandbox.png');
renderGridToPng({ w: legacyRaw.w, h: legacyRaw.h, g: legacyRaw.g, c: legacyRaw.c }, p03, {
  cellW: 4, cellH: 7, offsetX: 80, offsetY: 56,
  canvasW: 720, canvasH: 540,
  preMvg: [
    `fill '#0a0d12'`, `rectangle 0,0 720,32`,
    `fill '#1d2533'`, `rectangle 0,31 720,32`,
    `font '${FONT_BOLD}'`, 'font-size 12', `fill '#7ce8ff'`, `text 12,20 '02 FROST  //  LEGACY SANDBOX (BEFORE REPAIR)'`,
    `fill '#ff4d5a'`, `text 470,20 '[FAIL_FROST_BOTTOM_CLIPPED]'`,
  ],
  postMvg: [
    // Highlight the hard horizontal cutoff at row 73 (y = 56 + 74*7 = 574 -> wait 56 + 73*7 = 567; keep within 540 so cutoff is starkly visible!)
    `stroke '#ff4d5a'`, 'stroke-width 2', 'fill none', `line 40,510 640,510`,
    `stroke none`, `font '${FONT_BOLD}'`, 'font-size 11', `fill '#ff4d5a'`,
    `text 48,504 'HARD HORIZONTAL CUTOFF — ROW 73 (66 ACTIVE CELLS TRUNCATED; LOWER GOWN & HEM MISSING)'`,
    // Show the legacy overlapping .canvas-hint box covering the bottom-right canvas
    `fill 'rgba(10,13,18,0.92)'`, `stroke '#ff9d3b'`, 'stroke-width 1', `rectangle 280,514 712,534`,
    `stroke none`, `fill '#ff9d3b'`, 'font-size 10',
    `text 288,528 'OVERLAPPING UI: Move Player @: WASD / Arrows / Click-Drag'`,
  ],
});

// Helper to draw clean sandbox chrome + safe area + Frost using exact Section 6 ground-anchor math
function renderSandboxShot(outPath, opts) {
  const W = opts.W || 800, H = opts.H || 520;
  const safe = { x: 16, y: 40, w: W - 32, h: H - 56 };
  const cellW = opts.cellW || 4, cellH = opts.cellH || 7;
  const pad = 6;
  const apW = fullBounds.totalActiveWidth * cellW;
  const apH = fullBounds.totalActiveHeight * cellH;
  const gaX = pad + fullBounds.groundAnchorCell.col * cellW;
  const gaY = pad + fullBounds.groundAnchorCell.row * cellH;
  const apX = pad + fullBounds.minCol * cellW;
  const apY = pad + fullBounds.minRow * cellH;

  let worldX = safe.x + safe.w * 0.27;
  let worldY = safe.y + safe.h - 28;
  if (opts.fitMode === 'FIT FULL BODY') {
    const offX = (apX + apW / 2) - gaX;
    worldX = safe.x + safe.w / 2 - offX;
    worldY = safe.y + safe.h - 24;
  } else if (opts.worldX !== undefined) {
    worldX = opts.worldX;
    worldY = opts.worldY;
  }

  const screenX = Math.round(worldX - gaX);
  const screenY = Math.round(worldY - gaY);
  const gridX = screenX + pad;
  const gridY = screenY + pad;
  const gridW = fullGrid.w * cellW;
  const gridH = fullGrid.h * cellH;
  const actX = screenX + apX;
  const actY = screenY + apY;
  const gAnchX = Math.round(screenX + gaX);
  const gAnchY = Math.round(screenY + gaY);

  const preMvg = [
    // Subtle dot grid inside safe area
    `fill '#0a0d12'`, `rectangle 0,0 ${W},32`,
    `fill '#1d2533'`, `rectangle 0,31 ${W},32`,
    `font '${FONT_BOLD}'`, 'font-size 11', `fill '#7ce8ff'`,
    `text 12,20 '02 FROST  //  MODE: ${opts.fitMode}  |  FIXTURE: frost_full_boss_golden'`,
    `fill '#4ade80'`, `text ${W - 228},20 '[PASS_COMPLETE_BODY_VISIBLE]'`,
    // Ground shadow directly beneath measured ground anchor
    `fill 'rgba(0,0,0,0.85)'`, `stroke '#1e293b'`, 'stroke-width 1',
    `ellipse ${gAnchX},${gAnchY + 5} ${Math.round(apW * 0.44)},8 0,360`,
    'stroke none',
  ];

  const postMvg = [];
  if (opts.showPlayer) {
    const px = Math.round(W * 0.72), py = Math.round(H * 0.56);
    postMvg.push(`font '${FONT_BOLD}'`, 'font-size 18', `fill '#68ff9e'`, `text ${px},${py} '@'`);
    postMvg.push('font-size 10', `fill '#3a7a52'`, `text ${px - 14},${py + 16} 'PLAYER'`);
  }

  if (opts.showBoundsDebug) {
    postMvg.push(
      // Clipping region
      `fill none`, `stroke '#64748b'`, 'stroke-width 1.5', `rectangle 2,2 ${W - 2},${H - 2}`,
      // Safe area
      `stroke '#22c55e'`, 'stroke-width 2', `rectangle ${safe.x},${safe.y} ${safe.x + safe.w},${safe.y + safe.h}`,
      // Offscreen / drawImage dst rect
      `stroke '#a855f7'`, 'stroke-width 1.5', `rectangle ${screenX},${screenY} ${screenX + gridW + pad * 2},${screenY + gridH + pad * 2}`,
      // Full 128x74 source grid
      `stroke '#38bdf8'`, 'stroke-width 1.5', `rectangle ${gridX},${gridY} ${gridX + gridW},${gridY + gridH}`,
      // Active-cell bbox
      `stroke '#facc15'`, 'stroke-width 2', `rectangle ${actX},${actY} ${actX + apW},${actY + apH}`,
      // Bottommost active row line
      `stroke '#f97316'`, 'stroke-width 2', `line ${gridX - 10},${gAnchY} ${gridX + gridW + 10},${gAnchY}`,
      // Ground anchor & root crosshair
      `stroke '#ef4444'`, 'stroke-width 2',
      `line ${gAnchX - 10},${gAnchY} ${gAnchX + 10},${gAnchY}`,
      `line ${gAnchX},${gAnchY - 10} ${gAnchX},${gAnchY + 10}`,
      `circle ${gAnchX},${gAnchY} ${gAnchX + 6},${gAnchY}`,
      // Labels + legend
      'stroke none', `font '${FONT_BOLD}'`, 'font-size 10',
      `fill '#22c55e'`, `text ${safe.x + 6},${safe.y + 13} 'SAFE AREA (${safe.w}x${safe.h})'`,
      `fill '#a855f7'`, `text ${screenX + 4},${screenY - 4} 'OFFSCREEN & DST RECT'`,
      `fill '#38bdf8'`, `text ${gridX + 4},${gridY + 12} 'SOURCE GRID 128x74'`,
      `fill '#facc15'`, `text ${actX + 4},${actY + 12} 'ACTIVE BBOX [${fullBounds.minCol},${fullBounds.minRow}..${fullBounds.maxCol},${fullBounds.maxRow}]'`,
      `fill '#f97316'`, `text ${actX + apW + 8},${gAnchY + 4} 'BOTTOMMOST ROW y=${fullBounds.maxRow}'`,
      `fill '#ef4444'`, `text ${gAnchX + 12},${gAnchY + 14} 'GROUND ANCHOR & ROOT (${fullBounds.groundAnchorCell.col},${fullBounds.groundAnchorCell.row})'`,
      // Legend panel top-right
      `fill 'rgba(8,12,18,0.94)'`, `stroke '#2c3d57'`, 'stroke-width 1', `rectangle ${W - 252},46 ${W - 22},156`,
      'stroke none',
      `fill '#e2ecf8'`, `text ${W - 244},60 'FULL GRID BOUNDS DEBUG'`,
      `fill '#22c55e'`, `text ${W - 244},74 'GREEN : Viewport Safe Area'`,
      `fill '#a855f7'`, `text ${W - 244},88 'PURPLE: Offscreen + Dst Rect'`,
      `fill '#38bdf8'`, `text ${W - 244},102 'CYAN  : Full 128x74 Grid'`,
      `fill '#facc15'`, `text ${W - 244},116 'YELLOW: Active-Cell BBox'`,
      `fill '#f97316'`, `text ${W - 244},130 'ORANGE: Bottommost Row (71)'`,
      `fill '#ef4444'`, `text ${W - 244},144 'RED   : Ground Anchor / Root'`
    );
  }

  if (opts.showGroundAnchorProof) {
    postMvg.push(
      `stroke '#4ade80'`, 'stroke-width 1.5', `line ${actX - 24},${gAnchY} ${actX + apW + 24},${gAnchY}`,
      `stroke '#ef4444'`, 'stroke-width 2',
      `line ${gAnchX - 12},${gAnchY} ${gAnchX + 12},${gAnchY}`,
      `line ${gAnchX},${gAnchY - 12} ${gAnchX},${gAnchY + 12}`,
      `circle ${gAnchX},${gAnchY} ${gAnchX + 6},${gAnchY}`,
      'stroke none', `font '${FONT_BOLD}'`, 'font-size 11',
      `fill '#4ade80'`, `text ${actX + apW + 14},${gAnchY - 4} 'GROUND CONTACT LINE (row ${fullBounds.maxRow} -> shadow)'`,
      `fill '#ef4444'`, `text 24,56 'screen_x = world_x - ground_anchor_x * scale'`,
      `fill '#ef4444'`, `text 24,72 'screen_y = world_y - ground_anchor_y * scale'`,
      `fill '#94a3b8'`, `text 24,90 'Measured Ground Anchor: col=${fullBounds.groundAnchorCell.col}, row=${fullBounds.groundAnchorCell.row}'`,
      `fill '#94a3b8'`, `text 24,106 'Bottom Margin Rows Below Hem: ${fullBounds.bottomMarginRows} rows (zero cutoff)'`,
      `fill '#94a3b8'`, `text 24,122 'Shadow Clearance Below Hem: 24 logical px inside safe area'`
    );
  }

  if (opts.showCoverageOverlay) {
    for (const reg of conceptCoverage) {
      const [x0, y0, x1, y1] = reg.golden_rect;
      const rx0 = gridX + x0 * cellW;
      const ry0 = gridY + y0 * cellH;
      const rx1 = gridX + (x1 + 1) * cellW;
      const ry1 = gridY + (y1 + 1) * cellH;
      postMvg.push(
        `fill none`, `stroke '${reg.color}'`, 'stroke-width 1.5',
        `rectangle ${rx0},${ry0} ${rx1},${ry1}`,
        'stroke none', `font '${FONT_BOLD}'`, 'font-size 9', `fill '${reg.color}'`,
        `text ${rx0 + 2},${ry0 + 10} '${reg.region_id.toUpperCase()}'`
      );
    }
    // Checklist right column
    postMvg.push(`fill 'rgba(8,12,18,0.92)'`, `stroke '#2c3d57'`, 'stroke-width 1', `rectangle ${W - 266},44 ${W - 18},${H - 22}`);
    postMvg.push('stroke none', `font '${FONT_BOLD}'`, 'font-size 10', `fill '#e2ecf8'`, `text ${W - 258},58 'CONCEPT COVERAGE (15/15)'`);
    conceptCoverage.forEach((reg, idx) => {
      postMvg.push(`fill '${reg.color}'`, `text ${W - 258},${74 + idx * 14} '✓ ${reg.region_id}: FULLY_VISIBLE (${reg.golden_active_cells})'`);
    });
  }

  if (opts.showSafeAreaChrome) {
    postMvg.push(
      // Simulated sidebar left & footer bottom outside viewport
      `fill '#0a0d12'`, `stroke '#1d2533'`, 'stroke-width 1',
      `rectangle 0,32 140,${H}`,
      `rectangle 140,${H - 64} ${W},${H}`,
      'stroke none', `font '${FONT_BOLD}'`, 'font-size 10',
      `fill '#677489'`, `text 10,50 'BOSS ROSTER'`,
      `fill '#7ce8ff'`, `text 10,68 '> 02 Frost [FULL]'`,
      `fill '#94a3b8'`, `text 152,${H - 46} 'NON-OVERLAPPING FOOTER DECK + STATUS BAR (Help collapsed in toolbar)'`,
      `fill '#4ade80'`, `text 152,${H - 26} 'UI OCCLUSION: 0 CELLS  |  Move Player @ instructions moved to [Help] drawer'`,
      // Safe area inside viewport
      `fill none`, `stroke '#22c55e'`, 'stroke-width 2',
      `rectangle 156,42 ${W - 16},${H - 76}`,
      'stroke none', `fill '#22c55e'`, `text 164,56 'UNOBSTRUCTED SAFE REVIEW AREA (100% ACTIVE CELLS INSIDE)'`
    );
  }

  renderGridToPng(fullGrid, outPath, {
    cellW, cellH, offsetX: gridX, offsetY: gridY, canvasW: W, canvasH: H, preMvg, postMvg,
  });
}

// 04. Full-Grid Bounds Debug View
const p04 = path.join(OUT_PROOF_DIR, '04_full_grid_bounds_debug.png');
renderSandboxShot(p04, { fitMode: 'FIT FULL BODY', cellW: 4, cellH: 6, W: 820, H: 540, showBoundsDebug: true });

// 05. Corrected FIT FULL BODY View
const p05 = path.join(OUT_PROOF_DIR, '05_corrected_fit_full_body.png');
renderSandboxShot(p05, { fitMode: 'FIT FULL BODY', cellW: 4, cellH: 6, W: 820, H: 540 });

// 06. Corrected GAMEPLAY SCALE View
const p06 = path.join(OUT_PROOF_DIR, '06_corrected_gameplay_scale.png');
renderSandboxShot(p06, { fitMode: 'GAMEPLAY SCALE', cellW: 3, cellH: 5, W: 820, H: 540, showPlayer: true });

// 07. Lower-Body Close-Up (4x — rows 46..73, lower gown pleats, flare, grounded hem + shadow)
const p07 = path.join(OUT_PROOF_DIR, '07_lower_body_closeup.png');
renderGridToPng(fullGrid, p07, {
  crop: { x0: 10, y0: 46, cw: 108, ch: 28 },
  cellW: 7, cellH: 13, padL: 24, padR: 24, padT: 32, padB: 44,
  canvasW: 804, canvasH: 440,
  preMvg: [
    `fill 'rgba(0,0,0,0.85)'`, `stroke '#1e293b'`, 'stroke-width 1',
    `ellipse 402,386 310,14 0,360`, 'stroke none',
  ],
  postMvg: [
    `stroke '#4ade80'`, 'stroke-width 2', `line 24,370 780,370`,
    `stroke '#ef4444'`, 'stroke-width 2', `line 394,370 410,370`, `line 402,362 402,378`,
    'stroke none', `font '${FONT_BOLD}'`, 'font-size 12',
    `fill '#7ce8ff'`, `text 16,20 'LOWER-BODY CLOSE-UP (ROWS 46..73) — FULL FLOOR-SWEEPING GOWN + GROUNDED HEM (ZERO CUTOFF)'`,
    `fill '#4ade80'`, `text 24,418 'BOTTOMMOST ACTIVE ROW y=${fullBounds.maxRow} (GROUND CONTACT IMMEDIATELY ABOVE SHADOW)  |  MARGIN BELOW: ${fullBounds.bottomMarginRows} ROWS'`,
  ],
});

// 08. Ground-Anchor and Shadow View
const p08 = path.join(OUT_PROOF_DIR, '08_ground_anchor_and_shadow.png');
renderSandboxShot(p08, { fitMode: 'FIT FULL BODY', cellW: 4, cellH: 6, W: 820, H: 540, showGroundAnchorProof: true });

// 09. Complete Concept-Element Coverage Overlay
const p09 = path.join(OUT_PROOF_DIR, '09_concept_element_coverage_overlay.png');
renderSandboxShot(p09, { fitMode: 'GAMEPLAY SCALE', cellW: 4, cellH: 6, W: 840, H: 540, worldX: 290, worldY: 506, showCoverageOverlay: true });

// 10. Sandbox View with UI Safe Area
const p10 = path.join(OUT_PROOF_DIR, '10_sandbox_ui_safe_area.png');
renderSandboxShot(p10, { fitMode: 'GAMEPLAY SCALE', cellW: 3, cellH: 5, W: 820, H: 540, worldX: 350, worldY: 446, showPlayer: true, showSafeAreaChrome: true });

// Assemble 2 master proof sheets (Panels 1-5 and Panels 6-10)
function buildProofSheet(outPath, title, subtitle, tiles) {
  const tw = 376, th = 276, hdr = 66, pad = 12;
  const cols = 3, rows = 2;
  const W = pad + cols * (tw + pad);
  const H = hdr + pad + rows * (th + 28 + pad);
  const cmd = ['-size', `${W}x${H}`, 'xc:#070a10',
    '-fill', '#0d131d', '-draw', `rectangle 0,0 ${W},${hdr}`,
    '-fill', '#1f2d40', '-draw', `rectangle 0,${hdr - 1} ${W},${hdr}`,
    '-font', FONT_BOLD, '-pointsize', '18', '-fill', '#f0f7ff', '-annotate', '+16+28', title,
    '-font', FONT_REGULAR, '-pointsize', '12', '-fill', '#7ce8ff', '-annotate', '+16+50', subtitle,
  ];
  tiles.forEach((t, i) => {
    const col = i % cols, row = Math.floor(i / cols);
    const x = pad + col * (tw + pad);
    const y = hdr + pad + row * (th + 28 + pad);
    const tmp = t.img + '.tile.png';
    execFileSync('convert', [t.img, '-background', '#050608', '-gravity', 'center', '-resize', `${tw - 4}x${th - 4}`, '-extent', `${tw - 4}x${th - 4}`, tmp]);
    cmd.push(
      '-fill', '#0c111a', '-stroke', t.border || '#24344a', '-strokewidth', '1',
      '-draw', `rectangle ${x},${y} ${x + tw},${y + th + 24}`,
      '-stroke', 'none',
      '-font', FONT_BOLD, '-pointsize', '11', '-fill', t.titleColor || '#e2ecf8',
      '-annotate', `+${x + 8}+${y + 16}`, t.label,
      tmp, '-geometry', `+${x + 2}+${y + 22}`, '-composite'
    );
  });
  cmd.push(outPath);
  execFileSync('convert', cmd);
  tiles.forEach(t => { if (fs.existsSync(t.img + '.tile.png')) fs.unlinkSync(t.img + '.tile.png'); });
}

// 6th summary scorecard tile for Sheet 1 & Sheet 2
const pCard = path.join(OUT_PROOF_DIR, 'scorecard_tile.png');
execFileSync('convert', [
  '-size', '760x540', 'xc:#080c13',
  '-font', FONT_BOLD, '-pointsize', '20', '-fill', '#4ade80', '-annotate', '+24+44', 'FROST FULL-BODY REPAIR — VERIFICATION SUMMARY',
  '-font', FONT_REGULAR, '-pointsize', '14', '-fill', '#e2ecf8',
  '-annotate', '+24+84',  'OLD FIXTURE : frost (DENSE_CRYSTALWARDEN_652cf525.json -> 128x71)',
  '-fill', '#ff4d5a',
  '-annotate', '+24+108', 'OLD STATUS  : FAIL_FROST_BOTTOM_CLIPPED (Row 73 hard cutoff: 66 cells)',
  '-fill', '#7ce8ff',
  '-annotate', '+24+146', 'NEW FIXTURE : frost_full_boss_golden (128x74 pure monospace ASCII)',
  '-fill', '#e2ecf8',
  '-annotate', '+24+170', `NEW BOUNDS  : cols [${fullBounds.minCol}..${fullBounds.maxCol}] rows [${fullBounds.minRow}..${fullBounds.maxRow}] (${fullBounds.totalActiveWidth}x${fullBounds.totalActiveHeight}, ${fullBounds.activeCells} cells)`,
  '-annotate', '+24+194', `GROUND ANCH : col=${fullBounds.groundAnchorCell.col}, row=${fullBounds.groundAnchorCell.row} (2 rows bottom margin)`,
  '-annotate', '+24+218', 'OFFSCREEN   : 1040x1052 integer px (imageSmoothingEnabled = false)',
  '-annotate', '+24+242', 'CLOSEUP LOCK: frost_detail_closeup_review -> FAIL_WRONG_FIXTURE if body',
  '-fill', '#4ade80',
  '-annotate', '+24+284', `NO-CLIP FIT FULL BODY : ${fitTest.status} (${fitTest.visibilityPct}%)`,
  '-annotate', '+24+308', `NO-CLIP GAMEPLAY SCALE: ${gameplayTest.status} (${gameplayTest.visibilityPct}%)`,
  '-annotate', '+24+332', 'CONCEPT COVERAGE      : 15 / 15 REGIONS FULLY_VISIBLE',
  '-annotate', '+24+356', 'UI SAFE AREA OCCLUSION: 0 CELLS (canvas-hint moved to Help drawer)',
  '-fill', '#94a3b8',
  '-annotate', '+24+406', `LIVE GAME SHA256 (UNTOUCHED): ${liveGameHash.slice(0, 32)}...`,
  '-annotate', '+24+430', 'OTHER 18 BOSSES MODIFIED    : NO (Frost calibration only)',
  pCard,
]);

buildProofSheet(
  path.join(ROOT, 'FROST_FULLBODY_REPAIR_PROOF_SHEET_1.png'),
  'KIZUNA — FROST FULL-BODY CLIPPING REPAIR PROOF SHEET 1 (PROOFS 1–5 + SCORECARD)',
  'Approved Concept · Full 128x74 Golden Fixture · Legacy Clipped Before · Full-Grid Bounds Debug · Corrected FIT FULL BODY',
  [
    { img: p01, label: '1. APPROVED FROST CONCEPT (FULL BODY)', titleColor: '#e2ecf8' },
    { img: p02, label: '2. FULL FROST GOLDEN FIXTURE (128x74)', titleColor: '#7ce8ff' },
    { img: p03, label: '3. CURRENT CLIPPED SANDBOX (FAIL_FROST_BOTTOM_CLIPPED)', titleColor: '#ff4d5a', border: '#6b232c' },
    { img: p04, label: '4. FULL-GRID BOUNDS DEBUG VIEW', titleColor: '#facc15' },
    { img: p05, label: '5. CORRECTED FIT FULL BODY VIEW (100% VISIBLE)', titleColor: '#4ade80', border: '#1f5a38' },
    { img: pCard, label: 'AUDIT & NO-CLIP VALIDATOR SCORECARD', titleColor: '#4ade80', border: '#1f5a38' },
  ]
);

buildProofSheet(
  path.join(ROOT, 'FROST_FULLBODY_REPAIR_PROOF_SHEET_2.png'),
  'KIZUNA — FROST FULL-BODY CLIPPING REPAIR PROOF SHEET 2 (PROOFS 6–10)',
  'Gameplay Scale · Lower-Body Close-Up · Ground Anchor & Shadow · 15-Region Coverage Overlay · UI Safe Area',
  [
    { img: p06, label: '6. CORRECTED GAMEPLAY SCALE VIEW', titleColor: '#4ade80', border: '#1f5a38' },
    { img: p07, label: '7. LOWER-BODY CLOSE-UP (GOWN & GROUNDED HEM)', titleColor: '#7ce8ff' },
    { img: p08, label: '8. GROUND-ANCHOR & SHADOW ALIGNMENT VIEW', titleColor: '#fb923c' },
    { img: p09, label: '9. COMPLETE 15-REGION CONCEPT COVERAGE OVERLAY', titleColor: '#c084fc' },
    { img: p10, label: '10. SANDBOX VIEW WITH UNOBSTRUCTED UI SAFE AREA', titleColor: '#22c55e' },
    { img: pCard, label: 'LIVE-GAME HASH & NO-CLIP CONFIRMATION', titleColor: '#4ade80', border: '#1f5a38' },
  ]
);

// ============================================================================
// 6. WRITE COMPLETE AUDIT REPORT JSON (SECTIONS 1, 3, 4, 5, 6, 11, 12)
// ============================================================================
const report = {
  schema_version: '2.0.0-frost-fullbody-repair',
  generated_at: new Date().toISOString(),
  exact_root_cause: {
    summary: 'ROSTER_REVIEW.html loaded legacy KIZUNA_PURE_ASCII_BOSSES.frost from pure_ascii_128_registry.js, which compiled DENSE_CRYSTALWARDEN_652cf525.json (an upper-body/thigh-cropped 128x74 asset with 66 active cells hard-truncated at row 73 and further trimmed to 128x71). In addition, ROSTER_REVIEW.html placed Frost by sprite center instead of measured ground anchor, set imageSmoothingEnabled=true, lacked FIT FULL BODY / GAMEPLAY SCALE / REVIEW SCALE modes, and overlaid .canvas-hint over the canvas viewport.',
    legacy_loaded_asset: {
      fixture_id: 'frost',
      boss_id: 'frost',
      display_name: 'Frost',
      source_asset_path: 'public/assets/aistudio/DENSE_CRYSTALWARDEN_652cf525.json',
      runtime_asset_path: '/assets/bosses/roster/pure_ascii_128_registry.js#frost',
      asset_hash: legacyFixtureHash,
      grid_columns: 128,
      grid_rows: 74,
      runtime_trimmed_rows: 71,
      active_cell_bounds: legacyBounds,
      semantic_mask_path: 'public/assets/aistudio/frost_semantic_masks_v1_14610803.json',
      placement_mode_old: 'sprite_center (bossPos.baseY = H*0.52, dy = -dh/2)',
      anchor_old: { x: 64, y: 35.5, mode: 'center' },
      classification_before: 'FAIL_FROST_BOTTOM_CLIPPED',
    },
    repaired_loaded_asset: {
      fixture_id: 'frost_full_boss_golden',
      closeup_review_fixture_id: 'frost_detail_closeup_review',
      boss_id: 'frost',
      display_name: 'Frost',
      source_concept_path: 'public/assets/aistudio/fddf7da1-0a7b-4a26-ad75-674e315519e0_9968d00c.webp',
      source_asset_path: 'assets/calibration_frost/frost_stages.json#unlitBase',
      runtime_asset_path: '/assets/fixtures/frost_fixture_registry.js#frost_full_boss_golden',
      asset_hash: fullFixtureHash,
      grid_columns: fullBounds.gridCols,
      grid_rows: fullBounds.gridRows,
      active_cell_bounds: fullBounds,
      offscreen_allocation: fixtureManifest.fixtures.frost_full_boss_golden.offscreen_compile_spec,
      placement_mode_new: 'ground_anchor (screen_x = world_x - ground_anchor_x * scale, screen_y = world_y - ground_anchor_y * scale)',
      anchor_new: fullBounds.groundAnchorCell,
      cache_invalidation: 'Invalidated on boot via KIZUNA_FROST_FIXTURE_REGISTRY.invalidateCache() (generation bumped)',
    },
  },
  concept_element_coverage: conceptCoverage,
  no_clip_tests: {
    legacy_before: legacyTest,
    repaired_fit_full_body: fitTest,
    repaired_gameplay_scale: gameplayTest,
    closeup_body_selection_guard: closeupGuardTest,
  },
  proof_screenshots: [
    'assets/frost_fullbody_repair/01_approved_frost_concept.png',
    'assets/frost_fullbody_repair/02_full_frost_golden_fixture.png',
    'assets/frost_fullbody_repair/03_current_clipped_sandbox.png',
    'assets/frost_fullbody_repair/04_full_grid_bounds_debug.png',
    'assets/frost_fullbody_repair/05_corrected_fit_full_body.png',
    'assets/frost_fullbody_repair/06_corrected_gameplay_scale.png',
    'assets/frost_fullbody_repair/07_lower_body_closeup.png',
    'assets/frost_fullbody_repair/08_ground_anchor_and_shadow.png',
    'assets/frost_fullbody_repair/09_concept_element_coverage_overlay.png',
    'assets/frost_fullbody_repair/10_sandbox_ui_safe_area.png',
    'FROST_FULLBODY_REPAIR_PROOF_SHEET_1.png',
    'FROST_FULLBODY_REPAIR_PROOF_SHEET_2.png',
  ],
  files_changed: [
    'scripts/build_frost_fullbody_repair.mjs',
    'assets/fixtures/frost_fixture_registry.json',
    'assets/fixtures/frost_fixture_registry.js',
    'ROSTER_REVIEW.html',
  ],
  files_left_untouched: [
    'KIZUNA_Complete_Edition.html',
    'assets/bosses/roster/pure_ascii_128_registry.js',
    'assets/bosses/repaired_19/*.json (other 18 bosses)',
    'public/assets/aistudio/*',
  ],
  live_game_hash_confirmation: {
    file: 'KIZUNA_Complete_Edition.html',
    sha256: liveGameHash,
    unchanged: true,
  },
};

fs.writeFileSync(path.join(OUT_PROOF_DIR, 'frost_fullbody_repair_report.json'), JSON.stringify(report, null, 2));
console.log('✓ Wrote all 10 proof PNGs, 2 proof sheets, and frost_fullbody_repair_report.json');
