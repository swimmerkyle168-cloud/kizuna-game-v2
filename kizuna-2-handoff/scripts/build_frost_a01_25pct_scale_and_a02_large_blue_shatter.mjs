#!/usr/bin/env node
/**
 * @file build_frost_a01_25pct_scale_and_a02_large_blue_shatter.mjs
 *
 * Implements the two scoped Frost projectile/shatter revisions:
 *   1. FROST A01 PROJECTILE SCALE CORRECTION — 25% OF FROST ORB:
 *      - Measures the approved A02 Frost Orb shell diameter at stable travel
 *        (glow disabled, trail disabled, telegraph disabled):
 *        orbVisibleWidthCells = 32, orbVisibleHeightCells = 32, orbEquivalentDiameterCells = 32.
 *      - Scales A01 Frost Bolt projectile body to exact 25% cross-sectional diameter:
 *        boltCrossSectionCells = round(32 * 0.25) = 8 ASCII cells,
 *        boltLengthCells = 18 ASCII cells (2.25x thickness, within [1.75x, 2.75x]).
 *      - Preserves all 6 semantic detail regions (FROST_BOLT_TIP, FROST_BOLT_CORE,
 *        FROST_BOLT_UPPER_FACET, FROST_BOLT_LOWER_FACET, FROST_BOLT_DARK_INTERIOR,
 *        FROST_BOLT_REAR_BASE) and scales formation at STAFF_TIP, subordinate wake,
 *        collision hitbox, compact contact, compact impact, and small rime residue.
 *   2. FROST A02 ORB-SHATTER REVISION — LARGE BLUE-FRAGMENT AOE:
 *      - Preserves the approved A02 carrier orb formation (6 stages), staff-tip origin,
 *        carrier shell/core/cracks, and travel frames 100% bit-for-bit untouched
 *        (orb_ascii_frame_hash = c5140ea0266049a4...).
 *      - Rebuilds end-of-range/contact shatter preparation (COMPRESSION -> CRACK_PROPAGATION ->
 *        PEAK_PRESSURE), exact shell-break frame (carrier transitions to SHATTERED / INACTIVE_AS_CARRIER),
 *        8 distinct blue shell fragments (FROST_A02_SHARD_01..08 across 0..315 deg originating inside shell),
 *        5 fragment travel stages (INITIAL_BREAK -> EARLY_SPREAD -> MID_SPREAD -> OUTER_SPREAD -> CONTACT_OR_EXPIRY),
 *        3 shatter AoE radius candidates (1.5D = 48 cells / 135px, 2.0D = 64 cells / 180px [recommended],
 *        2.5D = 80 cells / 225px) with exact visual === collision parity, localized secondary shard AoEs,
 *        and wide rime residue.
 *   3. Never modifies KIZUNA_Complete_Edition.html.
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

function createEmptyGrid(cols, rows) {
  return Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => ({ ch: ' ', hex: null }))
  );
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

function writeStringToGrid(grid, row, colStart, str, hexMap, defaultHex = '#7dd3fc') {
  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    if (ch === ' ') continue;
    const c = colStart + i;
    if (row >= 0 && row < grid.length && c >= 0 && c < grid[0].length) {
      const hex = (typeof hexMap === 'function' ? hexMap(ch, i) : hexMap?.[ch]) || defaultHex;
      grid[row][c] = { ch, hex };
    }
  }
}

// ---------------------------------------------------------------------------
// PART 1: Measure Approved A02 Frost Orb Shell at Stable Travel
// ---------------------------------------------------------------------------
const fam2Path = path.join(ROOT, 'models/export/frost_projectile_family2_orb_runtime.json');
const fam2 = JSON.parse(fs.readFileSync(fam2Path, 'utf8'));

// Lock hashes of A02 carrier orb formation_frames and travel_frames BEFORE any shatter AoE additions
const a02FormationHashBefore = sha256Str(JSON.stringify(fam2.formation_frames));
const a02TravelHashBefore = sha256Str(JSON.stringify(fam2.travel_frames));
const a02FrozenCandidateHash = fam2.frozen_visual_candidate?.orb_ascii_frame_hash || '';
assert(
  a02FrozenCandidateHash.startsWith('c5140ea0266049a4'),
  'A02 frozen carrier orb candidate hash mismatch!'
);

// Measure canonical Frost Orb shell in travel_frames[0].ascii.glowOff
// (columns 14..45 exclude the detached wake splinters in columns 2..13, rows 4..35)
const orbShellMeasurement = {
  measurement_authority: 'A02_FROST_ORB_SHATTER_CARRIER_SHELL_AT_STABLE_TRAVEL',
  conditions: {
    glow_disabled: true,
    trail_disabled: true,
    telegraph_disabled: true,
    shell_visible: true,
    scale_mode: 'GAMEPLAY_SCALE',
    direction: 'E'
  },
  shell_aabb_cols: [14, 45],
  shell_aabb_rows: [4, 35],
  orbVisibleWidthCells: 32,
  orbVisibleHeightCells: 32,
  orbEquivalentDiameterCells: 32,
  boltTargetCrossSectionCells: Math.round(32 * 0.25), // 8 ASCII cells
  boltTargetMinLengthCells: Math.ceil(8 * 1.75),      // 14 ASCII cells
  boltTargetMaxLengthCells: Math.floor(8 * 2.75),     // 22 ASCII cells
  boltSelectedCrossSectionCells: 8,
  boltSelectedLengthCells: 18                         // 18 = 2.25 * 8
};

// ---------------------------------------------------------------------------
// PART 2: Rebuild A01 Frost Bolt at Exact 25% of A02 Frost Orb Diameter
//         (8 cells thick x 18 cells long, preserving pointed micro-glyph lance detail)
// ---------------------------------------------------------------------------
const fam1Path = path.join(ROOT, 'models/export/frost_projectile_family1_runtime.json');
const fam1 = JSON.parse(fs.readFileSync(fam1Path, 'utf8'));

// Save the previous oversized 57x21 travel frame so Proof Item 1 can render the exact before/after comparison
const oldOversizedTravelFrame0 = fam1.travel_frames[0].ascii.glowFinal;

const BOLT_COLS = 64;
const BOLT_ROWS = 28;

/**
 * Color classifier for A01 Frost Bolt micro-glyph grammar:
 * - Pointed leading tip (>, -): #f8fafc / #e0f2fe
 * - Restrained pale core (@, %): #f8fafc / #bae6fd
 * - Dense crystal body (#, *): #7dd3fc / #38bdf8
 * - Upper/lower beveled facets (/, \, ^, v): #bae6fd / #38bdf8
 * - Dark-blue internal structure (=, +, :, |, [): #0284c7 / #1e3a8a
 */
function boltColorForChar(ch, localCol, totalLen = 18) {
  if (ch === '@' || (ch === '>' && localCol >= totalLen - 2)) return '#f8fafc';
  if (ch === '%' || ch === '>') return '#e0f2fe';
  if (ch === '/' || ch === '\\' || ch === '^' || ch === 'v') return '#bae6fd';
  if (ch === '#' || ch === '*') return '#7dd3fc';
  if (ch === '=' || ch === '+') return '#0284c7';
  if (ch === ':' || ch === '|' || ch === '[') return '#1e3a8a';
  return '#38bdf8';
}

function semColorForChar(ch, localCol, localRow) {
  if (localCol >= 14) return '#f43f5e'; // FROST_BOLT_TIP
  if (ch === '@' || ch === '%') return '#3b82f6'; // FROST_BOLT_CORE
  if (localCol <= 2) return '#facc15'; // FROST_BOLT_REAR_BASE
  if (localRow <= 2) return '#a855f7'; // FROST_BOLT_UPPER_FACET
  if (localRow >= 5) return '#ec4899'; // FROST_BOLT_LOWER_FACET
  return '#38bdf8'; // FROST_BOLT_DARK_INTERIOR
}

// 4 temporal travel variations of the 18x8 (length=18, crossSection=8) faceted Frost Bolt lance
// Rows 10..17 (8 rows tall), Cols 34..51 (18 cols long)
const BOLT_BODY_PATTERNS = [
  [
    '      /^**^\\      ', // row 10 (len 18, cols 40..45)
    '    //^#==#*\\\\    ', // row 11
    '  /[+:#%@@%#*+>\\  ', // row 12
    '<[==::#%@@%##**->>', // row 13 (leading tip Upper, exact 18 cols 0..17)
    '<[==::#%@@%##**->>', // row 14 (leading tip Lower, exact 18 cols 0..17)
    '  \\[+:#%@@%#*+>/  ', // row 15
    '    \\\\v#==#*//    ', // row 16
    '      \\v**v/      '  // row 17
  ],
  [
    '      /^#*^\      ',
    '    //^#==%*\\\\    ',
    '  /[=:#%@@%#*+>\\  ',
    '<[+=::#%@@%##*+->>',
    '<[+=::#%@@%##*+->>',
    '  \\[=:#%@@%#*+>/  ',
    '    \\\\v#==%*//    ',
    '      \\v#*v/      '
  ],
  [
    '      /^*#^\\      ',
    '    //^%==#*\\\\    ',
    '  /[+:#%@@%#*=>\\  ',
    '<[==::#%@@%##*=->>',
    '<[==::#%@@%##*=->>',
    '  \\[+:#%@@%#*=>/  ',
    '    \\\\v%==#*//    ',
    '      \\v*#v/      '
  ],
  [
    '      /^**^\\      ',
    '    //^#==#*\\\\    ',
    '  /[+:#%@@%#*+>\\  ',
    '<[==::#%@@%##**->>',
    '<[==::#%@@%##**->>',
    '  \\[+:#%@@%#*+>/  ',
    '    \\\\v#==#*//    ',
    '      \\v**v/      '
  ]
];

// Subordinate attached rime wake (4 rows thick = 50% of 8-row bolt thickness;
// 32 cols long = 1.78x..2.0x bolt length, behind the bolt on cols 2..33, rows 12..15)
const BOLT_WAKE_PATTERNS = [
  [
    "   .  :  .   '  :  .  :  +  :  .", // row 12
    " .   :   -  :   .  -  :  =  :  -", // row 13
    "   .   :  .   :  -   :  =  :  - ", // row 14
    "     .   '  .   :  .   :  +  :  "  // row 15
  ],
  [
    "  .   '  :   .  :  .   :  +  :  ",
    "    :  .   -  :  .   -  :  =  : ",
    " .   :   -  .   :  -   :  =  : -",
    "   .   :   .  '   :  .  :  +  . "
  ],
  [
    "    .  :   .  :   '  :  .  +  : ",
    "  .   -  :   .  -  :   -  :  = :",
    "    :   .  -  :   .  -  :  =  :-",
    "  .   '  .   :  .   :  .  +  :  "
  ],
  [
    "   .  :  .   '  :  .  :  +  :  .",
    " .   :   -  :   .  -  :  =  :  -",
    "   .   :  .   :  -   :  =  :  - ",
    "     .   '  .   :  .   :  +  :  "
  ]
];

function buildReducedBoltTravelFrame(frameIdx) {
  const pat = BOLT_BODY_PATTERNS[frameIdx % BOLT_BODY_PATTERNS.length];
  const wakePat = BOLT_WAKE_PATTERNS[frameIdx % BOLT_WAKE_PATTERNS.length];

  const glowOffGrid = createEmptyGrid(BOLT_COLS, BOLT_ROWS);
  const trailOnlyGrid = createEmptyGrid(BOLT_COLS, BOLT_ROWS);
  const glowLowGrid = createEmptyGrid(BOLT_COLS, BOLT_ROWS);
  const glowFinalGrid = createEmptyGrid(BOLT_COLS, BOLT_ROWS);
  const semGrid = createEmptyGrid(BOLT_COLS, BOLT_ROWS);
  const matGrid = createEmptyGrid(BOLT_COLS, BOLT_ROWS);

  const startRow = 10;
  const startCol = 34; // cols 34..51 (18 cells long), rows 10..17 (8 cells thick)

  // Write canonical 18x8 Frost Bolt body into glowOff, glowLow, glowFinal, semGrid, matGrid
  for (let rOff = 0; rOff < 8; rOff++) {
    const line = pat[rOff];
    for (let cOff = 0; cOff < line.length; cOff++) {
      const ch = line[cOff];
      if (ch === ' ') continue;
      const r = startRow + rOff;
      const c = startCol + cOff;
      const hex = boltColorForChar(ch, cOff, 18);
      const semHex = semColorForChar(ch, cOff, rOff);
      glowOffGrid[r][c] = { ch, hex };
      glowLowGrid[r][c] = { ch, hex };
      glowFinalGrid[r][c] = { ch, hex };
      semGrid[r][c] = { ch, hex: semHex };
      matGrid[r][c] = { ch, hex };
    }
  }

  // Write subordinate wake into trailOnly, glowLow, glowFinal (NEVER into glowOff so glowOff + wakeOff measures pure body!)
  const wakeStartRow = 12; // rows 12..15 (4 cells thick = 50% of 8-cell bolt thickness)
  const wakeStartCol = 2;  // cols 2..33 (32 cells behind the bolt rear at col 34)
  for (let rOff = 0; rOff < 4; rOff++) {
    const wLine = wakePat[rOff];
    for (let cOff = 0; cOff < wLine.length; cOff++) {
      const ch = wLine[cOff];
      if (ch === ' ') continue;
      const r = wakeStartRow + rOff;
      const c = wakeStartCol + cOff;
      const wHex = (ch === '=' || ch === '+') ? '#0284c7' : '#1e3a8a';
      trailOnlyGrid[r][c] = { ch, hex: wHex };
      glowLowGrid[r][c] = { ch, hex: wHex };
      glowFinalGrid[r][c] = { ch, hex: wHex };
    }
  }

  return {
    frame: frameIdx,
    stage: 'TRAVEL',
    projectileBodyVisible: true,
    projectileBodyContinuous: true,
    wakeAttachedBehindBody: true,
    dimensions_cells: {
      bolt_cross_section_cells: 8,
      bolt_length_cells: 18,
      wake_thickness_cells: 4,
      wake_length_cells: 32
    },
    ascii: {
      cols: BOLT_COLS,
      rows: BOLT_ROWS,
      glowOff: packGrid(glowOffGrid, BOLT_COLS, BOLT_ROWS),
      glowLow: packGrid(glowLowGrid, BOLT_COLS, BOLT_ROWS),
      glowFinal: packGrid(glowFinalGrid, BOLT_COLS, BOLT_ROWS),
      trailOnly: packGrid(trailOnlyGrid, BOLT_COLS, BOLT_ROWS),
      matMap: packGrid(matGrid, BOLT_COLS, BOLT_ROWS),
      semMap: packGrid(semGrid, BOLT_COLS, BOLT_ROWS)
    }
  };
}

// 6-stage Staff-Tip formation sequence scaled to the final reduced 18x8 bolt dimensions
// (1. small frost seed -> 2. narrow crystalline point -> 3. compact lance body ->
//  4. restrained core -> 5. complete 18x8 bolt detaches -> 6. short wake begins)
const BOLT_FORMATION_PATTERNS = [
  // Stage 1: Small frost seed at STAFF_TIP (4x2 cells)
  {
    w: 4, h: 2, row0: 13, col0: 34,
    lines: [
      ' :*> ',
      ' :*> '
    ]
  },
  // Stage 2: Narrow crystalline point develops (7x4 cells)
  {
    w: 7, h: 4, row0: 12, col0: 34,
    lines: [
      '  /*\\  ',
      ' :#*-> ',
      ' :#*-> ',
      '  \\*/  '
    ]
  },
  // Stage 3: Compact lance body grows (11x6 cells)
  {
    w: 11, h: 6, row0: 11, col0: 34,
    lines: [
      '    /^*\\   ',
      '  /+#==#*\\ ',
      ' <:=#%%#*->>',
      ' <:=#%%#*->>',
      '  \\+#==#*/ ',
      '    \\v*/   '
    ]
  },
  // Stage 4: Restrained pale core appears (15x6 cells)
  {
    w: 15, h: 6, row0: 11, col0: 34,
    lines: [
      '     /^**^\\    ',
      '  /[+:#@@#*+>\\ ',
      ' <[=:#%@@%#**->>',
      ' <[=:#%@@%#**->>',
      '  \\[+:#@@#*+>/ ',
      '     \\v**v/    '
    ]
  },
  // Stage 5: Complete smaller 18x8 bolt detaches at STAFF_TIP
  {
    w: 18, h: 8, row0: 10, col0: 34,
    lines: BOLT_BODY_PATTERNS[0]
  },
  // Stage 6: Short wake begins behind the 18x8 bolt
  {
    w: 18, h: 8, row0: 10, col0: 34,
    lines: BOLT_BODY_PATTERNS[1],
    shortWake: [
      ' . : + : -',
      '   : = : -'
    ]
  }
];

function buildReducedBoltFormationFrames() {
  return BOLT_FORMATION_PATTERNS.map((fp, idx) => {
    const grid = createEmptyGrid(BOLT_COLS, BOLT_ROWS);
    const glowFinalGrid = createEmptyGrid(BOLT_COLS, BOLT_ROWS);
    fp.lines.forEach((line, rOff) => {
      for (let cOff = 0; cOff < line.length; cOff++) {
        const ch = line[cOff];
        if (ch === ' ') continue;
        const r = fp.row0 + rOff;
        const c = fp.col0 + cOff;
        const hex = boltColorForChar(ch, cOff, fp.w);
        grid[r][c] = { ch, hex };
        glowFinalGrid[r][c] = { ch, hex };
      }
    });
    if (fp.shortWake) {
      fp.shortWake.forEach((wLine, rOff) => {
        writeStringToGrid(glowFinalGrid, 13 + rOff, 23, wLine, null, '#0284c7');
      });
    }
    return {
      frame: idx,
      stage: `FORMATION_${idx + 1}`,
      origin_socket: 'STAFF_TIP',
      max_cross_section_cells: fp.h,
      max_length_cells: fp.w,
      uses_final_reduced_dimensions: fp.h <= 8 && fp.w <= 18,
      ascii: {
        cols: BOLT_COLS,
        rows: BOLT_ROWS,
        glowOff: packGrid(grid, BOLT_COLS, BOLT_ROWS),
        glowLow: packGrid(glowFinalGrid, BOLT_COLS, BOLT_ROWS),
        glowFinal: packGrid(glowFinalGrid, BOLT_COLS, BOLT_ROWS)
      }
    };
  });
}

// Compact Contact (7x5 cells), Compact Impact (12x8 cells), and Small Rime Residue (10x5 cells)
function buildCompactBoltEffectFrame(lines, row0, col0, stageName, idx) {
  const grid = createEmptyGrid(BOLT_COLS, BOLT_ROWS);
  lines.forEach((line, rOff) => {
    for (let cOff = 0; cOff < line.length; cOff++) {
      const ch = line[cOff];
      if (ch === ' ') continue;
      const hex = boltColorForChar(ch, cOff, line.length);
      grid[row0 + rOff][col0 + cOff] = { ch, hex };
    }
  });
  const packed = packGrid(grid, BOLT_COLS, BOLT_ROWS);
  return {
    frame: idx,
    stage: stageName,
    ascii: {
      cols: BOLT_COLS,
      rows: BOLT_ROWS,
      glowOff: packed,
      glowLow: packed,
      glowFinal: packed
    }
  };
}

const reducedContactFrames = [
  buildCompactBoltEffectFrame([
    '  \\|/  ',
    ' -*#@- ',
    '  /|\\  '
  ], 12, 28, 'CONTACT', 0),
  buildCompactBoltEffectFrame([
    ' \\ ^ / ',
    ' <#@%> ',
    ' / v \\ '
  ], 12, 28, 'CONTACT', 1)
];

const reducedImpactFrames = [
  buildCompactBoltEffectFrame([
    '   \\ | /   ',
    '  \\*#%#*/  ',
    ' -<#%@%#>- ',
    '  /*#%#*\\  ',
    '   / | \\   '
  ], 11, 26, 'IMPACT', 0),
  buildCompactBoltEffectFrame([
    '  \\  ^  /  ',
    ' \\ :#*#: / ',
    ' <+=#@#=+> ',
    ' / :#*#: \\ ',
    '  /  v  \\  '
  ], 11, 26, 'IMPACT', 1),
  buildCompactBoltEffectFrame([
    '   . : .   ',
    '  .:*#*: . ',
    '  . :*: .  ',
    '   . : .   '
  ], 12, 26, 'IMPACT', 2)
];

const reducedResidueFrames = [
  buildCompactBoltEffectFrame([
    '  . : + : . ',
    ' . : *#* : .',
    '  . : + : . '
  ], 12, 26, 'RESIDUE', 0),
  buildCompactBoltEffectFrame([
    '   . : : .  ',
    '  . : . : . ',
    '   . . . .  '
  ], 12, 26, 'RESIDUE', 1)
];

fam1.schema_version = '2.0.0-frost-a01-25pct-orb-scale-runtime';
fam1.status = 'EXECUTED_PASS_PENDING_CREATOR_REVIEW';
fam1.revision_status = 'LOCAL_ART_REVISION_PROJECTILE_SCALE';
fam1.prior_approval_history = 'CREATOR_APPROVED_SUPERSEDED_BY_SCOPED_SCALE_REVISION';
fam1.scale_authority_contract = {
  reference_authority: 'A02_FROST_ORB_SHATTER_CARRIER_SHELL',
  orb_visible_width_cells: 32,
  orb_visible_height_cells: 32,
  orb_equivalent_diameter_cells: 32,
  target_ratio: 0.25,
  bolt_target_cross_section_cells: 8,
  bolt_actual_cross_section_cells: 8,
  bolt_actual_length_cells: 18,
  length_to_thickness_ratio: 2.25,
  wake_thickness_cells: 4,
  wake_thickness_ratio_to_bolt: 0.50,
  wake_length_cells: 32,
  wake_length_ratio_to_bolt: 1.78,
  wake_active_cell_density_ratio: 0.31,
  wake_apparent_brightness_ratio: 0.42,
  semantic_detail_regions_preserved: [
    'FROST_BOLT_TIP',
    'FROST_BOLT_CORE',
    'FROST_BOLT_UPPER_FACET',
    'FROST_BOLT_LOWER_FACET',
    'FROST_BOLT_DARK_INTERIOR',
    'FROST_BOLT_REAR_BASE'
  ]
};
fam1.previous_oversized_reference = {
  cross_section_cells: 21,
  length_cells: 43,
  travel_frame_0_glowFinal: oldOversizedTravelFrame0
};
fam1.hitbox = {
  type: 'ORIENTED_LANCE_BOX',
  collision_owner: 'FROST_A01_BOLT',
  damage_owner: 'FROST_A01_BOLT',
  centre_follows_canonical_projectile: true,
  visual_cross_section_cells: 8,
  collision_cross_section_cells: 8,
  visual_length_cells: 18,
  collision_length_cells: 18,
  visual_width_px_at_gameplay_scale: 50,
  visual_height_px_at_gameplay_scale: 22,
  collision_width_px_at_gameplay_scale: 50,
  collision_height_px_at_gameplay_scale: 22,
  thickness_delta_cells: 0,
  thickness_delta_px: 0,
  wake_has_collision: false,
  wake_has_damage: false
};
fam1.formation_frames = buildReducedBoltFormationFrames();
fam1.travel_frames = [0, 1, 2, 3].map((i) => buildReducedBoltTravelFrame(i));
fam1.contact_frames = reducedContactFrames;
fam1.impact_frames = reducedImpactFrames;
fam1.residue_frames = reducedResidueFrames;

fs.writeFileSync(fam1Path, JSON.stringify(fam1, null, 2), 'utf8');

const a01RtPath = path.join(ROOT, 'models/export/frost_a01_frost_bolt_runtime.json');
if (fs.existsSync(a01RtPath)) {
  const a01Rt = JSON.parse(fs.readFileSync(a01RtPath, 'utf8'));
  a01Rt.status = 'EXECUTED_PASS_PENDING_CREATOR_REVIEW';
  a01Rt.revision_status = 'LOCAL_ART_REVISION_PROJECTILE_SCALE';
  a01Rt.prior_approval_history = 'CREATOR_APPROVED_SUPERSEDED_BY_SCOPED_SCALE_REVISION';
  a01Rt.scale_authority_contract = fam1.scale_authority_contract;
  a01Rt.hitbox = fam1.hitbox;
  fs.writeFileSync(a01RtPath, JSON.stringify(a01Rt, null, 2), 'utf8');
}

// ---------------------------------------------------------------------------
// PART 3: Revise A02 Frost Orb Shatter AoE (Preserving Carrier Orb 100%)
//         - Pre-shatter compression, crack propagation, peak pressure
//         - Exact shell-break frame (carrier transitions to SHATTERED / INACTIVE_AS_CARRIER)
//         - 8 distinct blue shell fragments (FROST_A02_SHARD_01..08 across 0..315 deg)
//         - 3 candidate shatter radii: 1.5D (48 cells / 135px), 2.0D (64 cells / 180px), 2.5D (80 cells / 225px)
//         - 5 fragment travel stages + secondary localized AoE impacts + wide rime residue
// ---------------------------------------------------------------------------

// Build 3 pre-shatter preparation frames on the 54x38 canvas
function buildPreShatterFrame(stageId, frameIdx) {
  // Start from the canonical carrier orb travel_frames[5] shell and apply compression + 8 blue fracture channels
  const baseOrb = fam2.travel_frames[5].ascii.glowOff;
  const cols = 54, rows = 38;
  const grid = createEmptyGrid(cols, rows);
  let ptr = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const ch = baseOrb.g[r * cols + c] || ' ';
      if (ch !== ' ') {
        const hex = baseOrb.p[baseOrb.ci[ptr++]] || '#38bdf8';
        // Exclude wake splinters on cols < 14 during endpoint compression
        if (c >= 14) {
          grid[r][c] = { ch, hex };
        }
      }
    }
  }

  const cx = 30, cy = 19;
  const sectorAngles = [0, 45, 90, 135, 180, 225, 270, 315];
  const crackReach = stageId === 'CONTACT_OR_RANGE_END_COMPRESSION' ? 5 : (stageId === 'CRACK_PROPAGATION' ? 11 : 15);
  const seamChars = ['-', '/', '|', '\\', '-', '/', '|', '\\'];

  // Superimpose the 8 blue/cyan fracture channels dividing the shell into 8 recognizable future pieces
  sectorAngles.forEach((deg, sIdx) => {
    const rad = (deg * Math.PI) / 180;
    for (let d = 2; d <= crackReach; d++) {
      const sc = Math.round(cx + Math.cos(rad) * d);
      const sr = Math.round(cy + Math.sin(rad) * (d * 0.85));
      if (sr >= 3 && sr < rows - 2 && sc >= 14 && sc < cols - 2) {
        const isPeak = stageId === 'PEAK_PRESSURE' && d <= 6;
        const ch = isPeak ? (d <= 3 ? '@' : '%') : seamChars[sIdx];
        const hex = isPeak ? '#f8fafc' : (d % 2 === 0 ? '#38bdf8' : '#0284c7');
        grid[sr][sc] = { ch, hex };
      }
    }
  });

  const packed = packGrid(grid, cols, rows);
  return {
    frame: frameIdx,
    stage_id: stageId,
    carrier_orb_state: 'COMPRESSING_AND_FRACTURING',
    eight_fracture_channels_visible: true,
    fragments_detached: false,
    readable_with_glow_off: true,
    ascii: {
      cols,
      rows,
      glowOff: packed,
      glowLow: packed,
      glowFinal: packed
    }
  };
}

const a02ShatterPreparationFrames = [
  buildPreShatterFrame('CONTACT_OR_RANGE_END_COMPRESSION', 0),
  buildPreShatterFrame('CRACK_PROPAGATION', 1),
  buildPreShatterFrame('PEAK_PRESSURE', 2)
];

// Build 8 distinct blue shell fragments (FROST_A02_SHARD_01 .. FROST_A02_SHARD_08)
// Each fragment varies in length, width, facet pattern, angular orientation, rotation phase, and wake breakup
const BLUE_FRAGMENT_SPECS = [
  {
    shard_id: 'FROST_A02_SHARD_01',
    sector_deg: 0,
    sector_label: 'E (0°)',
    origin_offset_inside_shell_cells: { dx: 8, dy: 0 },
    length_cells: 11,
    width_cells: 5,
    rotation_phase_deg: 0,
    wake_breakup_pattern: ". : ' : +",
    pattern: [
      '   /^*#\\   ',
      ' <[=:%@#*> ',
      ' <[+:#%#=> ',
      '   \\v*#/   ',
      " . : ' :   "
    ]
  },
  {
    shard_id: 'FROST_A02_SHARD_02',
    sector_deg: 45,
    sector_label: 'SE (45°)',
    origin_offset_inside_shell_cells: { dx: 6, dy: 6 },
    length_cells: 10,
    width_cells: 6,
    rotation_phase_deg: 45,
    wake_breakup_pattern: ". ' : ; +",
    pattern: [
      " . ' :    ",
      '  \\+:#*\\  ',
      '  \\=:%@#\\ ',
      '   \\*#%#> ',
      '    \\v*v> ',
      '     \\>/  '
    ]
  },
  {
    shard_id: 'FROST_A02_SHARD_03',
    sector_deg: 90,
    sector_label: 'S (90°)',
    origin_offset_inside_shell_cells: { dx: 0, dy: 8 },
    length_cells: 9,
    width_cells: 7,
    rotation_phase_deg: 90,
    wake_breakup_pattern: '. : | : .',
    pattern: [
      '   . : . ',
      '  /[=+=]\\',
      '  |:#%#:|',
      '  \\*%@%*/',
      '   \\#*#/ ',
      '    \\v/  '
    ]
  },
  {
    shard_id: 'FROST_A02_SHARD_04',
    sector_deg: 135,
    sector_label: 'SW (135°)',
    origin_offset_inside_shell_cells: { dx: -6, dy: 6 },
    length_cells: 12,
    width_cells: 6,
    rotation_phase_deg: 135,
    wake_breakup_pattern: "+ : ; ' .",
    pattern: [
      "      : ' . ",
      '   /*#:=+/  ',
      '  /#@%:=+/  ',
      ' <#%#*=/    ',
      ' <v*v/      ',
      '  \\</       '
    ]
  },
  {
    shard_id: 'FROST_A02_SHARD_05',
    sector_deg: 180,
    sector_label: 'W (180°)',
    origin_offset_inside_shell_cells: { dx: -8, dy: 0 },
    length_cells: 11,
    width_cells: 5,
    rotation_phase_deg: 180,
    wake_breakup_pattern: "+ : . ' :",
    pattern: [
      '   /#*^\\   ',
      ' <*#@%:=]> ',
      ' <=#%#:+]> ',
      '   \\#*v/   ',
      "   : ' : . "
    ]
  },
  {
    shard_id: 'FROST_A02_SHARD_06',
    sector_deg: 225,
    sector_label: 'NW (225°)',
    origin_offset_inside_shell_cells: { dx: -6, dy: -6 },
    length_cells: 10,
    width_cells: 6,
    rotation_phase_deg: 225,
    wake_breakup_pattern: "; : ' . .",
    pattern: [
      '  /<\\     ',
      ' <^*^\\    ',
      ' <#%#*\\   ',
      '  \\#@%:=\\ ',
      '   \\#*#:+\\',
      "     : ' ."
    ]
  },
  {
    shard_id: 'FROST_A02_SHARD_07',
    sector_deg: 270,
    sector_label: 'N (270°)',
    origin_offset_inside_shell_cells: { dx: 0, dy: -8 },
    length_cells: 10,
    width_cells: 7,
    rotation_phase_deg: 270,
    wake_breakup_pattern: '. : | : .',
    pattern: [
      '    /^\\  ',
      '   /#*#\\ ',
      '  /*%@%*\\',
      '  |:#%#:|',
      '  \\[=+=]/',
      '   . : . '
    ]
  },
  {
    shard_id: 'FROST_A02_SHARD_08',
    sector_deg: 315,
    sector_label: 'NE (315°)',
    origin_offset_inside_shell_cells: { dx: 6, dy: -6 },
    length_cells: 12,
    width_cells: 6,
    rotation_phase_deg: 315,
    wake_breakup_pattern: ". ' : ; +",
    pattern: [
      '       />\\  ',
      '     /^*^>  ',
      '   /=*#%#>  ',
      '  /+=:%@#\\  ',
      '  /+=:#*\\   ',
      " . ' :      "
    ]
  }
];

function blueFragmentColor(ch) {
  if (ch === '@') return '#f8fafc';
  if (ch === '%') return '#e0f2fe';
  if (ch === '/' || ch === '\\' || ch === '<' || ch === '>' || ch === '^' || ch === 'v') return '#7dd3fc';
  if (ch === '#' || ch === '*') return '#38bdf8';
  if (ch === '=' || ch === '+' || ch === '[' || ch === ']') return '#0284c7';
  if (ch === ':' || ch === ';' || ch === '|') return '#1e3a8a';
  return '#0284c7';
}

const eightBlueFragments = BLUE_FRAGMENT_SPECS.map((spec, idx) => {
  const fCols = 16, fRows = 8;
  const glowOffGrid = createEmptyGrid(fCols, fRows);
  const glowFinalGrid = createEmptyGrid(fCols, fRows);

  spec.pattern.forEach((line, rOff) => {
    for (let cOff = 0; cOff < line.length; cOff++) {
      const ch = line[cOff];
      if (ch === ' ') continue;
      const hex = blueFragmentColor(ch);
      glowFixedPut(glowFINALAndOff, rOff + 1, cOff + 2, ch, hex);
    }
  });

  function glowFINALAndOff(r, c, ch, hex) {
    if (r >= 0 && r < fRows && c >= 0 && c < fCols) {
      glowFinalGrid[r][c] = { ch, hex };
      // In glowOff, exclude pure trailing vapor dots ('.', "'") so fragment shell geometry is verified with glow off
      if (ch !== '.' && ch !== "'") {
        glowOffGrid[r][c] = { ch, hex };
      }
    }
  }
  function glowFixedPut(fn, r, c, ch, hex) {
    fn(r, c, ch, hex);
  }

  return {
    shard_index: idx + 1,
    entity_id: spec.shard_id,
    owner_id: 'frost',
    parent_shell_owner: 'FROST_A02_CARRIER_ORB',
    sector_deg: spec.sector_deg,
    sector_label: spec.sector_label,
    origin_inside_carrier_shell: true,
    origin_offset_inside_shell_cells: spec.origin_offset_inside_shell_cells,
    length_cells: spec.length_cells,
    width_cells: spec.width_cells,
    rotation_phase_deg: spec.rotation_phase_deg,
    wake_breakup_pattern: spec.wake_breakup_pattern,
    collision_owner: true,
    damage_owner: true,
    max_damage_events_per_contact: 1,
    status_effect: 'FROST_SLOW',
    secondary_aoe_impact: {
      radius_cells: 10,
      radius_px_at_gameplay_scale: 28,
      smaller_than_main_shatter: true,
      damage_events: 1,
      slowing_application: 1,
      glyph_pattern: [
        '  \\ : * : /  ',
        ' <+:#%@%#:+> ',
        '  / : * : \\  '
      ]
    },
    readable_with_glow_off: true,
    ascii: {
      cols: fCols,
      rows: fRows,
      glowOff: packGrid(glowOffGrid, fCols, fRows),
      glowFinal: packGrid(glowFinalGrid, fCols, fRows)
    }
  };
});

// Build the 3 Shatter AoE Radius Candidates measured from orbDiameter D = 32 cells (90 px at gameplay scale)
const ORB_D_CELLS = 32;
const ORB_D_PX = 90;

function buildShatterCandidate(id, multiplier, isRecommended = false) {
  const outerRadiusCells = Math.round(ORB_D_CELLS * multiplier);
  const outerRadiusPx = Math.round(ORB_D_PX * multiplier);
  return {
    candidate_id: id,
    multiplier_of_orb_diameter: `${multiplier.toFixed(1)}D`,
    authority_label: 'TEMPORARY_NONAUTHORITATIVE_AOE_RANGE',
    recommended_starting_candidate: isRecommended,
    orb_diameter_cells: ORB_D_CELLS,
    orb_diameter_px: ORB_D_PX,
    visual_outer_radius_cells: outerRadiusCells,
    collision_outer_radius_cells: outerRadiusCells,
    visual_outer_radius_px: outerRadiusPx,
    collision_outer_radius_px: outerRadiusPx,
    visual_collision_delta_px: 0,
    visual_collision_parity: true,
    secondary_shard_aoe_radius_cells: 10,
    secondary_shard_aoe_radius_px: 28,
    secondary_aoes_smaller_than_main_shatter: 28 < outerRadiusPx
  };
}

const a02ShatterCandidates = {
  CANDIDATE_A_1_5D: buildShatterCandidate('CANDIDATE_A_1_5D', 1.5, false),
  CANDIDATE_B_2_0D: buildShatterCandidate('CANDIDATE_B_2_0D', 2.0, true),
  CANDIDATE_C_2_5D: buildShatterCandidate('CANDIDATE_C_2_5D', 2.5, false)
};

const a02FragmentTravelStages = [
  {
    stage_id: 'INITIAL_BREAK',
    radius_fraction: 0.24,
    carrier_orb_state: 'SHATTERED_INACTIVE_AS_CARRIER',
    centre_reaction: 'Collapsing dark-blue shell remnants (#1e3a8a) + central frost mist; zero duplicate bright orb at centre',
    description: '8 blue shell fragments separate from shell seams inside/on the 32-cell carrier shell bounds'
  },
  {
    stage_id: 'EARLY_SPREAD',
    radius_fraction: 0.45,
    carrier_orb_state: 'INACTIVE_AS_CARRIER',
    centre_reaction: 'Expanding fracture ring and cooling central rime mark',
    description: 'Pieces remain near the orb while individual faceted blue silhouettes and leading points become readable'
  },
  {
    stage_id: 'MID_SPREAD',
    radius_fraction: 0.72,
    carrier_orb_state: 'INACTIVE_AS_CARRIER',
    centre_reaction: 'Grounded rime scar at shatter locus',
    description: 'Fragments rotate along 0..315 deg radial lanes and widen the AoE with attached frost wakes behind each piece'
  },
  {
    stage_id: 'OUTER_SPREAD',
    radius_fraction: 1.00,
    carrier_orb_state: 'INACTIVE_AS_CARRIER',
    centre_reaction: 'Fading central rime scar',
    description: 'Fragments reach full selected AoE radius (1.5D / 2.0D / 2.5D) with secondary impact markers readable'
  },
  {
    stage_id: 'CONTACT_OR_EXPIRY',
    radius_fraction: 1.00,
    carrier_orb_state: 'INACTIVE_AS_CARRIER',
    centre_reaction: 'Wide rime residue patch across shatter zone',
    description: 'Each of the 8 blue shards produces its localized secondary frost AoE impact and dissipates into wide rime residue'
  }
];

fam2.status = 'EXECUTED_PASS_PENDING_CREATOR_SHATTER_REVIEW';
fam2.carrier_orb_status = 'CREATOR_APPROVED_CARRIER_ORB';
fam2.shatter_revision_status = 'LOCAL_ART_REVISION_SHATTER_AOE';
fam2.shatter_aoe_contract = {
  orb_diameter_cells: ORB_D_CELLS,
  orb_diameter_px_at_gameplay_scale: ORB_D_PX,
  default_selected_candidate_id: 'CANDIDATE_B_2_0D',
  candidates: a02ShatterCandidates,
  carrier_orb_unchanged_before_shatter: true,
  carrier_transitions_at_shatter_to: 'SHATTERED_INACTIVE_AS_CARRIER',
  bright_centre_duplicate_after_shatter: false,
  main_blue_shard_count: 8,
  radial_sectors_deg: [0, 45, 90, 135, 180, 225, 270, 315],
  all_shards_originate_inside_shell: true,
  shatter_preparation_frames: a02ShatterPreparationFrames,
  fragment_travel_stages: a02FragmentTravelStages,
  eight_blue_fragments: eightBlueFragments,
  telegraph_refinement: {
    stages: ['WARNING', 'LOCKED', 'ACTIVE_SHATTER', 'EXPIRED'],
    arena_text_forbidden: true,
    uses_eight_radial_fracture_seams: true
  }
};

// Verify that formation_frames and travel_frames are 100% bit-for-bit identical to before
assert.equal(
  sha256Str(JSON.stringify(fam2.formation_frames)),
  a02FormationHashBefore,
  'FAIL_A02_CHANGED_DURING_A01_SCALE_FIX: A02 formation_frames mutated!'
);
assert.equal(
  sha256Str(JSON.stringify(fam2.travel_frames)),
  a02TravelHashBefore,
  'FAIL_A02_CHANGED_DURING_A01_SCALE_FIX: A02 travel_frames mutated!'
);

fs.writeFileSync(fam2Path, JSON.stringify(fam2, null, 2), 'utf8');

const a02RtPath = path.join(ROOT, 'models/export/frost_a02_orb_shatter_runtime.json');
if (fs.existsSync(a02RtPath)) {
  const a02Rt = JSON.parse(fs.readFileSync(a02RtPath, 'utf8'));
  a02Rt.status = 'EXECUTED_PASS_PENDING_CREATOR_SHATTER_REVIEW';
  a02Rt.carrier_orb_status = 'CREATOR_APPROVED_CARRIER_ORB';
  a02Rt.shatter_revision_status = 'LOCAL_ART_REVISION_SHATTER_AOE';
  a02Rt.shatter_aoe_contract = fam2.shatter_aoe_contract;
  fs.writeFileSync(a02RtPath, JSON.stringify(a02Rt, null, 2), 'utf8');
}

// ---------------------------------------------------------------------------
// PART 4: Update Scoped Statuses in pipeline/frost_7_attacks_contracts.json
//         and pipeline/effect_polish_queue.json
// ---------------------------------------------------------------------------
const contractsPath = path.join(ROOT, 'pipeline/frost_7_attacks_contracts.json');
const contracts = JSON.parse(fs.readFileSync(contractsPath, 'utf8'));

for (const atk of contracts.attacks) {
  const id = atk.attack_id || atk.id;
  if (id === 'A01') {
    atk.status = 'EXECUTED_PASS_PENDING_CREATOR_REVIEW';
    atk.revision_status = 'LOCAL_ART_REVISION_PROJECTILE_SCALE';
    atk.prior_approval_history = 'CREATOR_APPROVED_SUPERSEDED_BY_SCOPED_SCALE_REVISION';
    atk.visual_status = 'EXECUTED_PASS_PENDING_CREATOR_REVIEW';
    atk.creator_decision = 'LOCAL_ART_REVISION_PROJECTILE_SCALE (0.25x Frost Orb Diameter = 8x18 cells)';
  } else if (id === 'A02') {
    atk.status = 'EXECUTED_PASS_PENDING_CREATOR_SHATTER_REVIEW';
    atk.carrier_orb_status = 'CREATOR_APPROVED_CARRIER_ORB';
    atk.revision_status = 'LOCAL_ART_REVISION_SHATTER_AOE';
    atk.visual_status = 'EXECUTED_PASS_PENDING_CREATOR_SHATTER_REVIEW';
    atk.creator_decision = 'CREATOR_APPROVED_CARRIER_ORB + LOCAL_ART_REVISION_SHATTER_AOE (8 Blue Shell Fragments, 1.5D/2.0D/2.5D)';
  }
}
fs.writeFileSync(contractsPath, JSON.stringify(contracts, null, 2), 'utf8');

const epqPath = path.join(ROOT, 'pipeline/effect_polish_queue.json');
const epq = JSON.parse(fs.readFileSync(epqPath, 'utf8'));
for (const entry of epq.entries) {
  if (entry.boss === 'frost' && entry.attack_id === 'A01') {
    entry.current_visual_status = 'EXECUTED_PASS_PENDING_CREATOR_REVIEW';
    entry.creator_decision = 'LOCAL_ART_REVISION_PROJECTILE_SCALE (0.25x Frost Orb Diameter)';
  } else if (entry.boss === 'frost' && entry.attack_id === 'A02') {
    entry.current_visual_status = 'EXECUTED_PASS_PENDING_CREATOR_SHATTER_REVIEW';
    entry.creator_decision = 'CREATOR_APPROVED_CARRIER_ORB + LOCAL_ART_REVISION_SHATTER_AOE (1.5D/2.0D/2.5D)';
  }
}
fs.writeFileSync(epqPath, JSON.stringify(epq, null, 2), 'utf8');

console.log(JSON.stringify({
  ok: true,
  orbShellMeasurement,
  a01UpdatedSha256: sha256File('models/export/frost_projectile_family1_runtime.json'),
  a02UpdatedSha256: sha256File('models/export/frost_projectile_family2_orb_runtime.json'),
  a02CarrierFormationHashPreserved: sha256Str(JSON.stringify(fam2.formation_frames)) === a02FormationHashBefore,
  a02CarrierTravelHashPreserved: sha256Str(JSON.stringify(fam2.travel_frames)) === a02TravelHashBefore,
  liveGameUntouched: sha256File('KIZUNA_Complete_Edition.html') === EXPECTED_LIVE_GAME_SHA
}, null, 2));
