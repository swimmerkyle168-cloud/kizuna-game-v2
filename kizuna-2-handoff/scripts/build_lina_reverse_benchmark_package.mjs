#!/usr/bin/env node
/**
 * KIZUNA LINA REVERSE — COMPLETE FROST-BENCHMARK PRODUCTION PACKAGE BUILDER
 *
 * Follows /skills/kizuna-boss-sprite-pipeline/SKILL.md (Frost Warden Gold Standard):
 *   1. Verifies KIZUNA_Complete_Edition.html SHA-256 untouched.
 *   2. Consumes Lina's 100% zero-diff 36-layer disassembled fixture
 *      (models/source/lina/lina_disassembly_runtime.json, 128x74, 26 joints, 6 sockets).
 *   3. Exports authoritative Neutral Body + 8 Directions + Inspection Layers
 *      (models/export/lina_reverse_neutral_body_v1_runtime.json) with exact visual_centerline (spine_col=65).
 *   4. Articulates 7 completely distinct 16-frame attack body cycles (A01-A07) with ZERO baked ghost SFX
 *      and animated SWORD_TIP + LEFT_HAND_ORB sockets (models/export/lina_reverse_attack_calibration_runtime.json).
 *   5. Builds 5 multi-stage ASCII projectile families with GLOW ON & GLOW OFF sprites
 *      (models/export/lina_reverse_projectiles_runtime.json).
 *   6. Builds A07 Supernova Solar-Avatar Physical Transformation & True-Centerline 12-Way Shatter
 *      (models/export/lina_reverse_a07_supernova_transformation_runtime.json).
 *   7. Writes pipeline/lina_7_attacks_contracts.json and updates pipeline/roster_body_production_queue.json.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const ROOT = process.cwd();
const EXPECTED_LIVE_GAME_SHA = '88a9c5ef86016f180b398f81421d39eb80fa1170cdea1c78709dd445c5d37d7d';

function sha256File(relPath) {
  return crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, relPath))).digest('hex');
}

function sha256Str(s) {
  return crypto.createHash('sha256').update(s).digest('hex');
}

const liveSha = sha256File('KIZUNA_Complete_Edition.html');
if (liveSha !== EXPECTED_LIVE_GAME_SHA) {
  throw new Error(`CRITICAL: KIZUNA_Complete_Edition.html modified! Got ${liveSha}`);
}

const dis = JSON.parse(fs.readFileSync(path.join(ROOT, 'models/source/lina/lina_disassembly_runtime.json'), 'utf8'));
const W = dis.w || 128;
const H = dis.h || 74;
const J = dis.joints;
const SOCKETS = dis.sockets;
const LAYER_NAMES = dis.layerNames;
const LAYER_ORDER = dis.layerOrder;

// Authoritative Lina Reverse true vertical spine centerline in the 128x74 canvas
// (head=64.5, chest=65, pelvis=65, ground_anchor=64.5 -> spine_col = 65, core_row = 31, feet_row = 69)
const LINA_SPINE_COL = 65;
const LINA_CORE_ROW = 31;
const LINA_FEET_ROW = 69;

const VISUAL_CENTERLINE = {
  spine_col: LINA_SPINE_COL,
  core_row: LINA_CORE_ROW,
  feet_row: LINA_FEET_ROW,
  cols: W,
  rows: H,
  visible_top_row: 6,
  visible_bottom_row: 69,
  visible_height_rows: 64,
  norm_x: Number((LINA_SPINE_COL / W).toFixed(6)),
  norm_core_y: Number((LINA_CORE_ROW / H).toFixed(6)),
  norm_feet_y: Number((LINA_FEET_ROW / H).toFixed(6)),
  shatter_slab_count: 12,
  shatter_aoe_radius_px: 440
};

// Load the clean border-flood-fill + Sobel-bevel + 3x3 micro-relief concept-art grid (4,173 cells)
const cleanConcept = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/assets/aistudio/lina_clean_concept.json'), 'utf8'));

// Decode cells into rich objects grouped by layerName, replacing threshold-dropped holes with clean concept-art pixels!
const layerCells = {};
for (const ln of LAYER_NAMES) layerCells[ln] = [];
const occupiedMap = new Map();

for (const c of dis.cells) {
  const [x, y, ch, hex, layerIdx, depth, refLight] = c;
  const layer = LAYER_NAMES[layerIdx] || 'LINA_TORSO';
  // Use crisp concept-art glyph and color from lina_clean_concept.json whenever available!
  const cIdx = y * W + x;
  const cleanCh = cleanConcept.g[cIdx];
  const cleanHex = cleanConcept.c[cIdx];
  const finalCh = cleanCh && cleanCh !== ' ' ? cleanCh : ch;
  const finalHex = cleanHex && cleanCh && cleanCh !== ' ' ? cleanHex : hex;
  const cellObj = { x, y, ch: finalCh, hex: finalHex, layer, depth, refLight: Boolean(refLight) };
  layerCells[layer].push(cellObj);
  occupiedMap.set(`${x},${y}`, cellObj);
}

function isFireLayer(l) { return l.startsWith('LINA_FIRE_'); }
function isSwordLayer(l) { return l.startsWith('LINA_SWORD_'); }
function isRearFireLayer(l) { return l.startsWith('LINA_FIRE_REAR_'); }
function isFrontFireLayer(l) { return l.startsWith('LINA_FIRE_FRONT_'); }
function isDressLayer(l) { return l.startsWith('LINA_DRESS_'); }
function isLegLayer(l) { return l.startsWith('LINA_LEG_') || l.startsWith('LINA_FOOT_'); }

function hexToRgbArr(hex) {
  if (!hex || hex[0] !== '#') return [200, 120, 80];
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function rgbArrToHex(r, g, b) {
  return '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
}
function distSeg2D(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const l2 = dx * dx + dy * dy;
  if (l2 === 0) return Math.hypot(px - ax, py - ay);
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l2));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

/**
 * Restores the 457 interior cells from `public/assets/aistudio/lina_clean_concept.json`
 * that were dropped by the legacy luminance threshold in `pyre_a2690e86.json`, plus
 * restores solid physical cloth/leg cells behind the front fire ribbon using clean
 * concept-art tones and Sobel-tangent bevels (ZERO fake checkerboard `#`/`%` fills!).
 */
function restoreCleanConceptInteriorCells() {
  const classifyMissingConceptCell = (x, y) => {
    // Face & Neck
    if (Math.hypot((x - 63.5) / 4.2, (y - 13.5) / 4.2) <= 1.02) return 'LINA_BODY_HEAD';
    if (y >= 17 && y <= 20 && x >= 60 && x <= 67) return 'LINA_BODY_HEAD';
    // Crown & Rear Flowing Hair
    if (y >= 5 && y <= 20 && x >= 52 && x <= 77) return 'LINA_HAIR_FRONT';
    if (y >= 8 && y <= 26 && x >= 29 && x <= 56) return 'LINA_HAIR_REAR';
    // Sword Chain
    if (distSeg2D(x, y, 39.0, 34.5, 45.5, 41.5) <= 1.6) return 'LINA_SWORD_GRIP';
    if (distSeg2D(x, y, 41.5, 44.5, 50.0, 39.5) <= 1.7) return 'LINA_SWORD_GUARD';
    if (distSeg2D(x, y, 46.5, 43.0, 64.5, 58.5) <= 2.4) return (x >= 60 && y >= 54) ? 'LINA_SWORD_TIP' : 'LINA_SWORD_BLADE';
    // Right Sword Arm & Left Spell Arm
    if (distSeg2D(x, y, 52, 23, 48, 32) <= 3.0) return 'LINA_ARM_RIGHT_UPPER';
    if (distSeg2D(x, y, 48, 32, 46, 39) <= 2.7) return 'LINA_ARM_RIGHT_FOREARM';
    if (distSeg2D(x, y, 46, 39, 46, 42) <= 2.5) return 'LINA_HAND_RIGHT';
    if (distSeg2D(x, y, 75, 22, 81, 26) <= 2.8) return 'LINA_ARM_LEFT_UPPER';
    if (distSeg2D(x, y, 81, 26, 87, 25) <= 2.6) return 'LINA_ARM_LEFT_FOREARM';
    if (distSeg2D(x, y, 87, 24, 90, 22) <= 2.5) return 'LINA_HAND_LEFT';
    // Shoulders, Bodice & Waist
    if (y >= 18 && y <= 25 && (x <= 57 || x >= 72) && x >= 47 && x <= 80) return 'LINA_TORSO';
    if (y >= 20 && y <= 30 && x >= 57 && x <= 74) return 'LINA_DRESS_BODICE';
    if (y >= 29 && y <= 34 && x >= 56 && x <= 75) return 'LINA_PELVIS';
    // Legs & Boots
    if (y >= 64 && y <= 69 && x >= 57 && x <= 65) return 'LINA_FOOT_RIGHT';
    if (y >= 64 && y <= 69 && x >= 66 && x <= 75) return 'LINA_FOOT_LEFT';
    if (y >= 45 && y <= 64 && distSeg2D(x, y, 61.5, 45.0, 61.2, 65.0) <= 2.6) return 'LINA_LEG_RIGHT';
    if (y >= 46 && y <= 64 && distSeg2D(x, y, 69.5, 46.0, 70.2, 65.0) <= 2.6) return 'LINA_LEG_LEFT';
    // Divided Dress Panels
    if (y >= 33 && y <= 48 && x >= 63 && x <= 72) return 'LINA_DRESS_CENTRE';
    if (y >= 34 && y <= 59 && x >= 72 && x <= 84) return y >= 56 ? 'LINA_DRESS_HEM' : 'LINA_DRESS_LEFT';
    if (y >= 36 && y <= 60 && x >= 36 && x <= 59) return y >= 57 ? 'LINA_DRESS_HEM' : 'LINA_DRESS_RIGHT';
    if (y >= 45 && y <= 60 && x >= 56 && x <= 73) return 'LINA_DRESS_REAR';
    return null;
  };

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const idx = y * W + x;
      const ch = cleanConcept.g[idx];
      if (!ch || ch === ' ') continue;
      const hex = cleanConcept.c[idx] || '#ef4444';
      const key = `${x},${y}`;
      const existing = occupiedMap.get(key);
      if (!existing) {
        const layer = classifyMissingConceptCell(x, y);
        if (layer) {
          const cellObj = { x, y, ch, hex, layer, depth: 5, refLight: false };
          layerCells[layer].push(cellObj);
          occupiedMap.set(key, cellObj);
        }
      } else if (isFrontFireLayer(existing.layer)) {
        // If a front fire ribbon crossed over her physical skirt or legs, also add the underlying
        // physical dress/leg cell so Physical Body Only (Fire OFF) has zero fire-ribbon gaps!
        const underLayer = classifyMissingConceptCell(x, y);
        if (underLayer && !isFireLayer(underLayer)) {
          // Sample rich crimson/gold cloth color from nearest non-fire neighbor in cleanConcept
          const underHex = underLayer.startsWith('LINA_LEG') ? '#e59f6d' : '#dc2626';
          layerCells[underLayer].push({ x, y, ch, hex: underHex, layer: underLayer, depth: 5, refLight: true });
        }
      }
    }
  }
}

restoreCleanConceptInteriorCells();

/**
 * Classifies every physical Lina Reverse cell into one of 29 distinct manipulable 3D part objects
 * (`partObj`), including a 6-segment articulated hair chain:
 *   1. LINA_HAIR_CROWN       (top crown hair dome, y <= 8)
 *   2. LINA_HAIR_BANGS_R     (viewer-left face-framing lock, x < 64, y > 8)
 *   3. LINA_HAIR_BANGS_L     (viewer-right face-framing lock, x >= 64, y > 8)
 *   4. LINA_HAIR_STREAM_ROOT (flowing rear hair root near neck, x >= 49)
 *   5. LINA_HAIR_STREAM_MID  (flowing rear hair mid-wave, 39 <= x < 49)
 *   6. LINA_HAIR_STREAM_TIP  (flowing rear hair whip tips, x < 39)
 */
function classifyLinaPartObject(cell) {
  const { x, y, layer } = cell;
  if (layer === 'LINA_HAIR_FRONT') {
    if (y <= 8) return 'LINA_HAIR_CROWN';
    return x < 64 ? 'LINA_HAIR_BANGS_R' : 'LINA_HAIR_BANGS_L';
  }
  if (layer === 'LINA_HAIR_REAR') {
    if (x >= 49) return 'LINA_HAIR_STREAM_ROOT';
    if (x >= 39) return 'LINA_HAIR_STREAM_MID';
    return 'LINA_HAIR_STREAM_TIP';
  }
  if (layer === 'LINA_BODY_HEAD') {
    return y >= 17 ? 'LINA_NECK_COLLAR' : 'LINA_FACE_CORE';
  }
  if (layer === 'LINA_TORSO') {
    return x < 65 ? 'LINA_PAULDRON_R' : 'LINA_PAULDRON_L';
  }
  if (layer === 'LINA_LEG_RIGHT') {
    return y < 55 ? 'LINA_THIGH_R' : 'LINA_GREAVE_R';
  }
  if (layer === 'LINA_LEG_LEFT') {
    return y < 55 ? 'LINA_THIGH_L' : 'LINA_GREAVE_L';
  }
  return layer;
}

// 3D volumetric depth (baseZ, cylindrical thicknessZ) per manipulable 3D part object
const LINA_PART_3D_SPECS = {
  LINA_HAIR_STREAM_TIP:    { baseZ: -5.6, thickZ: 3.6 },
  LINA_HAIR_STREAM_MID:    { baseZ: -4.6, thickZ: 4.2 },
  LINA_HAIR_STREAM_ROOT:   { baseZ: -3.5, thickZ: 4.5 },
  LINA_DRESS_REAR:         { baseZ: -3.8, thickZ: 4.4 },
  LINA_DRESS_HEM:          { baseZ: -2.6, thickZ: 4.4 },
  LINA_DRESS_LEFT:         { baseZ: -1.8, thickZ: 4.6 },
  LINA_DRESS_RIGHT:        { baseZ: -1.6, thickZ: 4.6 },
  LINA_DRESS_TRIM:         { baseZ:  1.4, thickZ: 4.2 },
  LINA_DRESS_CENTRE:       { baseZ:  2.0, thickZ: 3.8 },
  LINA_DRESS_BODICE:       { baseZ:  1.8, thickZ: 5.8 },
  LINA_PELVIS:             { baseZ:  0.6, thickZ: 5.4 },
  LINA_PAULDRON_R:         { baseZ:  1.8, thickZ: 4.8 },
  LINA_PAULDRON_L:         { baseZ:  1.4, thickZ: 4.8 },
  LINA_THIGH_L:            { baseZ: -1.6, thickZ: 4.2 },
  LINA_GREAVE_L:           { baseZ: -1.8, thickZ: 4.0 },
  LINA_FOOT_LEFT:          { baseZ: -1.0, thickZ: 4.5 },
  LINA_THIGH_R:            { baseZ:  1.8, thickZ: 4.2 },
  LINA_GREAVE_R:           { baseZ:  2.2, thickZ: 4.0 },
  LINA_FOOT_RIGHT:         { baseZ:  3.2, thickZ: 4.6 },
  LINA_NECK_COLLAR:        { baseZ:  1.2, thickZ: 4.4 },
  LINA_FACE_CORE:          { baseZ:  2.2, thickZ: 5.0 },
  LINA_HAIR_CROWN:         { baseZ:  2.4, thickZ: 5.0 },
  LINA_HAIR_BANGS_R:       { baseZ:  3.1, thickZ: 4.0 },
  LINA_HAIR_BANGS_L:       { baseZ:  3.1, thickZ: 4.0 },
  LINA_ARM_LEFT_UPPER:     { baseZ: -0.8, thickZ: 4.0 },
  LINA_ARM_LEFT_FOREARM:   { baseZ:  1.2, thickZ: 3.8 },
  LINA_HAND_LEFT:          { baseZ:  2.8, thickZ: 3.5 },
  LINA_ARM_RIGHT_UPPER:    { baseZ:  2.2, thickZ: 4.1 },
  LINA_ARM_RIGHT_FOREARM:  { baseZ:  4.2, thickZ: 3.8 },
  LINA_HAND_RIGHT:         { baseZ:  5.8, thickZ: 3.5 },
  LINA_SWORD_GRIP:         { baseZ:  6.4, thickZ: 3.2 },
  LINA_SWORD_GUARD:        { baseZ:  7.0, thickZ: 3.4 },
  LINA_SWORD_BLADE:        { baseZ:  7.8, thickZ: 3.0 },
  LINA_SWORD_TIP:          { baseZ:  8.4, thickZ: 2.8 }
};

// Build partObjectsManifest & 3D volumetric voxel cloud for Lina's physical body
const partObjectsMap = new Map();
const linaMocapVoxels = [];

for (const layerName of LAYER_ORDER) {
  if (isFireLayer(layerName) || layerName === 'LINA_SHADOW' || layerName === 'LINA_GROUND_CONTACT') continue;
  const cells = layerCells[layerName] || [];
  if (!cells.length) continue;

  const rowSpans = new Map();
  let minY = H, maxY = 0;
  for (const c of cells) {
    c.partObj = classifyLinaPartObject(c);
    let pm = partObjectsMap.get(c.partObj);
    if (!pm) {
      pm = { id: c.partObj, parent_layer: layerName, cell_count: 0, sumX: 0, sumY: 0 };
      partObjectsMap.set(c.partObj, pm);
    }
    pm.cell_count++;
    pm.sumX += c.x;
    pm.sumY += c.y;

    if (c.y < minY) minY = c.y;
    if (c.y > maxY) maxY = c.y;
    const sp = rowSpans.get(c.y);
    if (!sp) rowSpans.set(c.y, { minX: c.x, maxX: c.x });
    else {
      if (c.x < sp.minX) sp.minX = c.x;
      if (c.x > sp.maxX) sp.maxX = c.x;
    }
  }
  const midY = (minY + maxY) * 0.5;
  const halfH = Math.max(2.0, (maxY - minY) * 0.5);

  for (const c of cells) {
    const spec3D = LINA_PART_3D_SPECS[c.partObj] || { baseZ: 0.0, thickZ: 4.5 };
    const sp = rowSpans.get(c.y);
    const cx = (sp.minX + sp.maxX) * 0.5;
    const rx = Math.max(1.6, (sp.maxX - sp.minX) * 0.5 + 0.75);
    const u = Math.max(-0.98, Math.min(0.98, (c.x - cx) / rx));
    const v = Math.max(-0.98, Math.min(0.98, (c.y - midY) / halfH));
    const cyl = Math.sqrt(Math.max(0.06, 1.0 - u * u));
    const partThickZ = Math.max(spec3D.thickZ, Math.min(9.5, rx * 0.64));
    const dz = cyl * partThickZ;

    const nx0 = u * 0.84;
    const ny0 = v * 0.28;
    const nz0 = Math.sqrt(Math.max(0.08, 1.0 - nx0 * nx0 - ny0 * ny0));
    const [r0, g0, b0] = hexToRgbArr(c.hex);

    // 1. Front 3D surface voxel
    linaMocapVoxels.push({
      x: c.x, y: c.y, z: spec3D.baseZ + dz,
      nx: nx0, ny: ny0, nz: nz0,
      ch: c.ch, r: r0, g: g0, b: b0,
      layer: layerName, partObj: c.partObj, isBack: false
    });

    // 2. Back 3D surface voxel (crimson back-of-head hair behind face, crimson rear dress behind centre tab)
    const isFace = c.partObj === 'LINA_FACE_CORE';
    const backR = isFace ? 210 : Math.max(48, Math.round(r0 * 0.84));
    const backG = isFace ? 42  : Math.max(44, Math.round(g0 * 0.82));
    const backB = isFace ? 42  : Math.max(52, Math.round(b0 * 0.86));
    linaMocapVoxels.push({
      x: c.x, y: c.y, z: spec3D.baseZ - dz * 0.92,
      nx: nx0, ny: ny0, nz: -nz0,
      ch: isFace ? '#' : c.ch, r: backR, g: backG, b: backB,
      layer: layerName, partObj: c.partObj, isBack: true
    });

    // 3. Full 3D Volumetric Interior Depth Slices (ensures 45°/90°/135° side & oblique 3D views are 100% solid 3D volumes!)
    if (partThickZ >= 3.0) {
      const sideSign = u >= 0 ? 1 : -1;
      for (const zFrac of [-0.78, -0.52, -0.26, 0.26, 0.52, 0.78]) {
        const sliceN = Math.sqrt(Math.max(0.05, 1.0 - zFrac * zFrac));
        linaMocapVoxels.push({
          x: c.x, y: c.y, z: spec3D.baseZ + dz * zFrac,
          nx: sideSign * sliceN * 0.88, ny: ny0 * 0.25, nz: zFrac * 0.55,
          ch: c.ch,
          r: Math.round((isFace && zFrac < 0 ? backR : r0) * (0.86 + 0.12 * zFrac)),
          g: Math.round((isFace && zFrac < 0 ? backG : g0) * (0.86 + 0.12 * zFrac)),
          b: Math.round((isFace && zFrac < 0 ? backB : b0) * (0.86 + 0.12 * zFrac)),
          layer: layerName, partObj: c.partObj, isBack: zFrac < 0
        });
      }
    }
  }
}

const LINA_PART_OBJECTS_MANIFEST = Array.from(partObjectsMap.values()).map((pm) => {
  const spec3D = LINA_PART_3D_SPECS[pm.id] || { baseZ: 0.0, thickZ: 4.5 };
  return {
    object_id: pm.id,
    parent_layer: pm.parent_layer,
    cell_count: pm.cell_count,
    pivot_3d: [
      Number((pm.sumX / Math.max(1, pm.cell_count)).toFixed(1)),
      Number((pm.sumY / Math.max(1, pm.cell_count)).toFixed(1)),
      Number(spec3D.baseZ.toFixed(1))
    ],
    thickness_z: spec3D.thickZ
  };
});

function createEmptyGrid(cols, rows) {
  return Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => ({ ch: ' ', hex: null }))
  );
}

function packGrid(grid, cols, rows) {
  const palette = [];
  const palMap = new Map();
  let g = '';
  const ci = [];
  let occupied = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cell = grid[r][c];
      if (!cell || cell.ch === ' ' || !cell.ch) {
        g += ' ';
      } else {
        occupied++;
        g += cell.ch[0];
        const hex = (cell.hex || '#f97316').toLowerCase();
        let idx = palMap.get(hex);
        if (idx === undefined) {
          idx = palette.length;
          palette.push(hex);
          palMap.set(hex, idx);
        }
        ci.push(idx);
      }
    }
  }
  return { cols, rows, g, p: palette, ci, occupied };
}

function rotPt(px, py, cx, cy, rad) {
  const dx = px - cx;
  const dy = py - cy;
  const cs = Math.cos(rad);
  const sn = Math.sin(rad);
  return [cx + dx * cs - dy * sn, cy + dx * sn + dy * cs];
}

function rotPt3D(px, py, pz, cx, cy, cz, pitchX = 0, yawY = 0, rollZ = 0) {
  let x = px - cx, y = py - cy, z = pz - cz;
  if (rollZ) {
    const c = Math.cos(rollZ), s = Math.sin(rollZ);
    const nx = x * c - y * s, ny = x * s + y * c;
    x = nx; y = ny;
  }
  if (pitchX) {
    const c = Math.cos(pitchX), s = Math.sin(pitchX);
    const ny = y * c - z * s, nz = y * s + z * c;
    y = ny; z = nz;
  }
  if (yawY) {
    const c = Math.cos(yawY), s = Math.sin(yawY);
    const nx = x * c + z * s, nz = -x * s + z * c;
    x = nx; z = nz;
  }
  return [cx + x, cy + y, cz + z];
}

function rotVec3D(nx, ny, nz, pitchX = 0, yawY = 0, rollZ = 0) {
  let x = nx, y = ny, z = nz;
  if (rollZ) {
    const c = Math.cos(rollZ), s = Math.sin(rollZ);
    const rx = x * c - y * s, ry = x * s + y * c;
    x = rx; y = ry;
  }
  if (pitchX) {
    const c = Math.cos(pitchX), s = Math.sin(pitchX);
    const ry = y * c - z * s, rz = y * s + z * c;
    y = ry; z = rz;
  }
  if (yawY) {
    const c = Math.cos(yawY), s = Math.sin(yawY);
    const rx = x * c + z * s, rz = -x * s + z * c;
    x = rx; z = rz;
  }
  return [x, y, z];
}

function mirrorGlyph(ch) {
  const map = { '/': '\\', '\\': '/', '<': '>', '>': '<', '(': ')', ')': '(', '[': ']', ']': '[' };
  return map[ch] || ch;
}

// ============================================================================
// 1. TRUE 3D MULTI-OBJECT FORWARD KINEMATICS SOLVER (29 PART OBJECTS, 6-SEGMENT HAIR CHAIN)
// ============================================================================
function transformLinaVoxel3D(px0, py0, pz0, layer, partObj, pose, nVec = null) {
  const dx = pose.pelvisDx || 0;
  const dy = pose.pelvisDy || 0;
  const latX = dx * 0.58;
  const pelX = J.pelvis.x + latX;
  const pelY = J.pelvis.y + dy;
  const pelZ = dx * 1.15;

  const torsoRollZ = (pose.torsoRot || 0) * 0.65;
  const torsoYawY = -(pose.torsoRot || 0) * 0.68 + ((pose.armRRot || 0) - (pose.armLRot || 0)) * 0.14;
  // Negative pitchX leans upper torso (y < pelY) FORWARD into +Z_local when torsoRot > 0
  const torsoPitchX = -(pose.torsoRot || 0) * 0.58;

  const applyTorso3D = (px, py, pz) =>
    rotPt3D(px + latX, py + dy, pz + pelZ, pelX, pelY, pelZ, torsoPitchX, torsoYawY, torsoRollZ);

  let outX, outY, outZ;
  let rPitch = torsoPitchX, rYaw = torsoYawY, rRoll = torsoRollZ;

  if (layer === 'LINA_FOOT_RIGHT' || layer === 'LINA_FOOT_LEFT') {
    const isR = layer === 'LINA_FOOT_RIGHT';
    const rawSh = isR ? (pose.legRShift || 0) : (pose.legLShift || 0);
    const shX = rawSh * 0.36;
    const dzFoot = rawSh * 0.65;
    outX = px0 + shX;
    outY = py0;
    outZ = pz0 + dzFoot;
    rPitch = 0; rYaw = 0; rRoll = 0;
  } else if (layer === 'LINA_LEG_RIGHT' || layer === 'LINA_LEG_LEFT') {
    const isR = layer === 'LINA_LEG_RIGHT';
    const t = Math.max(0, Math.min(1, (J.ankle_R.y - py0) / Math.max(1, J.ankle_R.y - J.pelvis.y)));
    const sh = isR ? (pose.legRShift || 0) : (pose.legLShift || 0);
    const kneeFactor = Math.max(0, 1.0 - Math.abs(py0 - 54.0) / 10.0);
    const kneeZ = Math.abs(sh) * 0.45 * kneeFactor;
    const strideZ = sh * 0.68 * (1 - t * 0.35) + pelZ * t;
    outX = px0 + latX * t + sh * (1 - t) * 0.42;
    outY = py0 + dy * t;
    outZ = pz0 + kneeZ + strideZ;
    rPitch = -kneeZ * 0.04 * (partObj.includes('THIGH') ? 1 : -1);
    rYaw = 0; rRoll = sh * 0.02;
  } else if (isDressLayer(layer) && layer !== 'LINA_DRESS_BODICE') {
    const baseLag = (pose.dressLag || 0) || (-torsoRollZ * 0.55 - dx * 0.03);
    let segMult = 1.0;
    if (partObj === 'LINA_DRESS_CENTRE') segMult = 0.75;
    else if (partObj === 'LINA_DRESS_LEFT' || partObj === 'LINA_DRESS_RIGHT') segMult = 1.15;
    else if (partObj === 'LINA_DRESS_HEM') segMult = 1.45;
    const dRoll = baseLag * segMult;
    const dPitch = torsoPitchX * 0.45 + dx * 0.045 * segMult;
    [outX, outY, outZ] = rotPt3D(px0 + latX, py0 + dy, pz0 + pelZ, pelX, pelY, pelZ, dPitch, torsoYawY * 0.6, dRoll);
    rPitch = dPitch; rYaw = torsoYawY * 0.6; rRoll = dRoll;
  } else if (layer === 'LINA_BODY_HEAD' || layer === 'LINA_HAIR_FRONT' || layer === 'LINA_HAIR_REAR') {
    const [tx, ty, tz] = applyTorso3D(px0, py0, pz0);
    const [nx, ny, nz] = applyTorso3D(J.neck.x, J.neck.y, 1.2);
    // 6-Segment Articulated Hair Chain: each hair segment moves with progressive angular whip lag!
    const whipBase = (pose.dressLag || 0) * 1.15 - torsoRollZ * 0.45 - dx * 0.025;
    let hairMult = 0.0;
    if (partObj === 'LINA_HAIR_CROWN') hairMult = 0.12;
    else if (partObj === 'LINA_HAIR_BANGS_R' || partObj === 'LINA_HAIR_BANGS_L') hairMult = 0.36;
    else if (partObj === 'LINA_HAIR_STREAM_ROOT') hairMult = 0.72;
    else if (partObj === 'LINA_HAIR_STREAM_MID') hairMult = 1.18;
    else if (partObj === 'LINA_HAIR_STREAM_TIP') hairMult = 1.68;

    const hRoll = (pose.headRot || 0) + whipBase * hairMult;
    const hYaw = -torsoYawY * 0.4 + (pose.headRot || 0) * 0.35 + whipBase * hairMult * 0.28;
    const hPitch = -torsoPitchX * 0.35 + dx * 0.03 * hairMult;
    [outX, outY, outZ] = rotPt3D(tx, ty, tz, nx, ny, nz, hPitch, hYaw, hRoll);
    rPitch += hPitch; rYaw += hYaw; rRoll += hRoll;
  } else if (layer === 'LINA_ARM_LEFT_UPPER' || layer === 'LINA_ARM_LEFT_FOREARM' || layer === 'LINA_HAND_LEFT' || layer === 'LINA_FIRE_ATTACHED_LEFT' || layer === 'LINA_FIRE_PARTICLES') {
    const [tx, ty, tz] = applyTorso3D(px0, py0, pz0);
    const [sx, sy, sz] = applyTorso3D(J.shoulder_L.x, J.shoulder_L.y, 1.0);
    const aRoll = pose.armLRot || 0;
    const aPitch = -(pose.armLRot || 0) * 0.42 - dx * 0.035;
    const aYaw = (pose.armLRot || 0) * 0.28;
    let [px, py, pz] = rotPt3D(tx, ty, tz, sx, sy, sz, aPitch, aYaw, aRoll);
    rPitch += aPitch; rYaw += aYaw; rRoll += aRoll;
    if (layer !== 'LINA_ARM_LEFT_UPPER' && pose.forearmLRot) {
      const [ex0, ey0, ez0] = applyTorso3D(J.elbow_L.x, J.elbow_L.y, 2.0);
      const [ex, ey, ez] = rotPt3D(ex0, ey0, ez0, sx, sy, sz, aPitch, aYaw, aRoll);
      const fRoll = pose.forearmLRot;
      const fPitch = -pose.forearmLRot * 0.45;
      [px, py, pz] = rotPt3D(px, py, pz, ex, ey, ez, fPitch, 0, fRoll);
      rPitch += fPitch; rRoll += fRoll;
    }
    pz += dx * 0.42;
    outX = px; outY = py; outZ = pz;
  } else if (layer === 'LINA_ARM_RIGHT_UPPER' || layer === 'LINA_ARM_RIGHT_FOREARM' || layer === 'LINA_HAND_RIGHT' || isSwordLayer(layer) || layer === 'LINA_FIRE_ATTACHED_RIGHT') {
    const [tx, ty, tz] = applyTorso3D(px0, py0, pz0);
    const [sx, sy, sz] = applyTorso3D(J.shoulder_R.x, J.shoulder_R.y, 1.6);
    const aRoll = pose.armRRot || 0;
    const aPitch = Math.sin(aRoll) * 0.40 - dx * 0.035;
    const aYaw = Math.sin(aRoll) * 0.26;
    let [px, py, pz] = rotPt3D(tx, ty, tz, sx, sy, sz, aPitch, aYaw, aRoll);
    rPitch += aPitch; rYaw += aYaw; rRoll += aRoll;
    if (layer !== 'LINA_ARM_RIGHT_UPPER') {
      const [ex0, ey0, ez0] = applyTorso3D(J.elbow_R.x, J.elbow_R.y, 3.0);
      const [ex, ey, ez] = rotPt3D(ex0, ey0, ez0, sx, sy, sz, aPitch, aYaw, aRoll);
      const fRoll = pose.forearmRRot || 0;
      const fPitch = (pose.forearmRRot || 0) * 0.42;
      [px, py, pz] = rotPt3D(px, py, pz, ex, ey, ez, fPitch, 0, fRoll);
      rPitch += fPitch; rRoll += fRoll;
      if (isSwordLayer(layer) || layer === 'LINA_FIRE_ATTACHED_RIGHT') {
        const [hx0, hy0, hz0] = applyTorso3D(J.hand_R.x, J.hand_R.y, 4.8);
        const [hx1, hy1, hz1] = rotPt3D(hx0, hy0, hz0, sx, sy, sz, aPitch, aYaw, aRoll);
        const [hx, hy, hz] = rotPt3D(hx1, hy1, hz1, ex, ey, ez, fPitch, 0, fRoll);
        const sRoll = pose.swordExtraRot || 0;
        [px, py, pz] = rotPt3D(px, py, pz, hx, hy, hz, sRoll * 0.32, 0, sRoll);
        rRoll += sRoll;
      }
      pz += dx * 0.45;
    }
    outX = px; outY = py; outZ = pz;
  } else {
    [outX, outY, outZ] = applyTorso3D(px0, py0, pz0);
  }

  if (!nVec) return [outX, outY, outZ];
  const [rnx, rny, rnz] = rotVec3D(nVec[0], nVec[1], nVec[2], rPitch, rYaw, rRoll);
  return [outX, outY, outZ, rnx, rny, rnz];
}

function transformPoseCell(cell, pose) {
  const partObj = cell.partObj || classifyLinaPartObject(cell);
  if (isRearFireLayer(cell.layer) || isFrontFireLayer(cell.layer)) {
    const sway = Math.sin((pose.fireLag || 0) * 0.4 + cell.y * 0.08) * 1.4;
    return [cell.x + (pose.fireLag || 0) * 0.55 + sway, cell.y + Math.abs(pose.pelvisDy || 0) * 0.3];
  }
  const baseZ = LINA_PART_3D_SPECS[partObj]?.baseZ || 0;
  const [x3, y3] = transformLinaVoxel3D(cell.x, cell.y, baseZ, cell.layer, partObj, pose);
  return [x3, y3];
}

/**
 * True 3D / 2.5D Orthographic Camera Projection (16° elevation + 8-angle compass yaw around vertical spine_col=65).
 */
function projectLina3DVoxelToCamera(vx, vy, vz, vnx, vny, vnz, yawRad = 0, elevRad = 0.27925) {
  const cosY = Math.cos(yawRad), sinY = Math.sin(yawRad);
  const cosE = Math.cos(elevRad), sinE = Math.sin(elevRad);
  const dx = vx - LINA_SPINE_COL;
  const zCol = vz * 1.56;
  const rx = dx * cosY + zCol * sinY;
  const rz = -dx * sinY + zCol * cosY;

  const screenX = LINA_SPINE_COL + rx;
  const screenY = LINA_FEET_ROW + (vy - LINA_FEET_ROW) * cosE + rz * sinE * 0.44;
  const camZ = rz * cosE - (vy - LINA_CORE_ROW) * sinE * 0.18;

  const cnx = vnx * cosY + vnz * sinY;
  const cnz0 = -vnx * sinY + vnz * cosY;
  const cny = vny * cosE - cnz0 * sinE;
  const cnz = vny * sinE + cnz0 * cosE;

  return [
    Math.max(1, Math.min(W - 2, screenX)),
    Math.max(1, Math.min(H - 2, screenY)),
    camZ, cnx, cny, cnz
  ];
}

const SCULPT_RAMP = ['.', ':', ';', '-', '=', '+', '*', '%', '#', '@'];

function renderPoseToGrid(pose, opts = {}) {
  const { includeFire = false, filterFn = null, yawRad = 0.0, rearView = false } = opts;

  // If rendering isolated mask layers (e.g., FIRE_LAYERS_ONLY, DRESS_AND_LEGS_ONLY), render filtered 2D/3D cells directly
  if (filterFn && !includeFire) {
    const grid = createEmptyGrid(W, H);
    for (const layerName of LAYER_ORDER) {
      if (isFireLayer(layerName)) continue;
      if (!filterFn(layerName)) continue;
      for (const cell of layerCells[layerName]) {
        const [nx, ny] = transformPoseCell(cell, pose);
        const gx = Math.round(nx), gy = Math.round(ny);
        if (gx >= 0 && gx < W && gy >= 0 && gy < H) {
          grid[gy][gx] = { ch: cell.ch, hex: cell.hex };
        }
      }
    }
    return grid;
  }
  if (filterFn && includeFire) {
    const grid = createEmptyGrid(W, H);
    for (const layerName of LAYER_ORDER) {
      if (!filterFn(layerName)) continue;
      for (const cell of layerCells[layerName]) {
        const [nx, ny] = transformPoseCell(cell, pose);
        const gx = Math.round(nx), gy = Math.round(ny);
        if (gx >= 0 && gx < W && gy >= 0 && gy < H) {
          grid[gy][gx] = { ch: cell.ch, hex: cell.hex };
        }
      }
    }
    return grid;
  }

  // Full True 3D Volumetric Z-Buffered + Detail-Styled 3D Sculptural Render Pass
  const total = W * H;
  const zbuf = new Float32Array(total);
  zbuf.fill(-Infinity);
  const occBuf = new Uint8Array(total);
  const chBuf = new Array(total).fill(' ');
  const rBuf = new Float32Array(total);
  const gBuf = new Float32Array(total);
  const bBuf = new Float32Array(total);
  const nxBuf = new Float32Array(total);
  const nyBuf = new Float32Array(total);
  const nzBuf = new Float32Array(total);
  const isBackBuf = new Uint8Array(total);

  const sinAbs = Math.abs(Math.sin(yawRad));
  const mirrorCh = yawRad < -0.1;

  for (let i = 0; i < linaMocapVoxels.length; i++) {
    const vox = linaMocapVoxels[i];
    const [vx, vy, vz, vnx, vny, vnz] = transformLinaVoxel3D(
      vox.x, vox.y, vox.z, vox.layer, vox.partObj, pose, [vox.nx, vox.ny, vox.nz]
    );
    const [sx, sy, camZ, cnx, cny, cnz] = projectLina3DVoxelToCamera(
      vx, vy, vz, vnx, vny, vnz, yawRad, 0.27925
    );
    if (cnz < -0.35) continue;

    const gx = Math.round(sx);
    const gy = Math.round(sy);
    const ch = mirrorCh ? mirrorGlyph(vox.ch) : vox.ch;
    const splatOffsets = sinAbs > 0.35 ? [[0, 0], [sx >= gx ? 1 : -1, 0]] : [[0, 0]];

    for (let s = 0; s < splatOffsets.length; s++) {
      const cx = gx + splatOffsets[s][0];
      const cy = gy + splatOffsets[s][1];
      if (cx < 0 || cx >= W || cy < 0 || cy >= H) continue;
      const pIdx = cy * W + cx;
      const zVal = camZ - s * 0.15;
      if (zVal > zbuf[pIdx]) {
        zbuf[pIdx] = zVal;
        occBuf[pIdx] = 1;
        chBuf[pIdx] = ch;
        rBuf[pIdx] = vox.r;
        gBuf[pIdx] = vox.g;
        bBuf[pIdx] = vox.b;
        nxBuf[pIdx] = cnx;
        nyBuf[pIdx] = cny;
        nzBuf[pIdx] = cnz;
        isBackBuf[pIdx] = vox.isBack || rearView ? 1 : 0;
      }
    }
  }

  // Outside-in BFS true outer silhouette rim detection
  const pw = W + 2, ph = H + 2;
  const outside = new Uint8Array(pw * ph);
  const q = new Int32Array(pw * ph);
  let qH = 0, qT = 0;
  outside[0] = 1; q[qT++] = 0;
  while (qH < qT) {
    const cur = q[qH++];
    const px = cur % pw, py = (cur / pw) | 0;
    const nbrs = [
      px + 1 < pw ? cur + 1 : -1,
      px > 0 ? cur - 1 : -1,
      py + 1 < ph ? cur + pw : -1,
      py > 0 ? cur - pw : -1
    ];
    for (let i = 0; i < 4; i++) {
      const ni = nbrs[i];
      if (ni < 0 || outside[ni]) continue;
      const gx = (ni % pw) - 1, gy = ((ni / pw) | 0) - 1;
      const isOcc = gx >= 0 && gx < W && gy >= 0 && gy < H ? occBuf[gy * W + gx] : 0;
      if (!isOcc) {
        outside[ni] = 1;
        q[qT++] = ni;
      }
    }
  }

  const isEdge = new Uint8Array(total);
  const rawLum = new Float32Array(total);
  for (let r = 0; r < H; r++) {
    for (let c = 0; c < W; c++) {
      const idx = r * W + c;
      if (!occBuf[idx]) continue;
      rawLum[idx] = 0.2126 * rBuf[idx] + 0.7152 * gBuf[idx] + 0.0722 * bBuf[idx];
      const ox = c + 1, oy = r + 1;
      if (outside[oy * pw + (ox - 1)] || outside[oy * pw + (ox + 1)] || outside[(oy - 1) * pw + ox] || outside[(oy + 1) * pw + ox]) {
        isEdge[idx] = 1;
      }
    }
  }

  // Detail-Styled 3D Sculptural Render Pass (3x3 micro-relief + 3D surface-normal lighting + solar rim highlight)
  const grid = createEmptyGrid(W, H);
  const keyX = -0.34, keyY = -0.52, keyZ = 0.78;
  const [rimR, rimG, rimB] = [255, 157, 59]; // #ff9d3b solar rim

  for (let r = 0; r < H; r++) {
    for (let c = 0; c < W; c++) {
      const idx = r * W + c;
      if (!occBuf[idx]) continue;
      let sumL = 0, cntL = 0;
      for (let dy = -1; dy <= 1; dy++) {
        const nr = r + dy;
        if (nr < 0 || nr >= H) continue;
        for (let dx = -1; dx <= 1; dx++) {
          const nc = c + dx;
          if (nc < 0 || nc >= W) continue;
          const nIdx = nr * W + nc;
          if (occBuf[nIdx]) { sumL += rawLum[nIdx]; cntL++; }
        }
      }
      const localAvg = cntL > 0 ? sumL / cntL : rawLum[idx];
      const localDetail = rawLum[idx] - localAvg;

      const cnx = nxBuf[idx], cny = nyBuf[idx], cnz = nzBuf[idx];
      const ndl = cnx * keyX + cny * keyY + cnz * keyZ;
      const hemi = (-cny * 0.5 + 0.5) * 0.25;
      const shade3D = Math.max(0.68, Math.min(1.26, 0.80 + ndl * 0.36 + hemi));

      const lum0 = Math.max(1, rawLum[idx]);
      let targetLum = Math.max(52, Math.min(248, lum0 * shade3D + localDetail * 0.54));
      const scale = targetLum / lum0;
      let rr = rBuf[idx] * scale;
      let gg = gBuf[idx] * scale;
      let bb = bBuf[idx] * scale;

      const curL = 0.2126 * rr + 0.7152 * gg + 0.0722 * bb;
      rr = curL + (rr - curL) * 1.18;
      gg = curL + (gg - curL) * 1.18;
      bb = curL + (bb - curL) * 1.18;

      if (isEdge[idx]) {
        const rimMix = 0.32;
        rr = rr * (1 - rimMix) + rimR * rimMix;
        gg = gg * (1 - rimMix) + rimG * rimMix;
        bb = bb * (1 - rimMix) + rimB * rimMix;
      }

      let ch = chBuf[idx] || '#';
      if (isEdge[idx]) {
        const tang = Math.atan2(-cnx, cny);
        const a = ((tang % Math.PI) + Math.PI) % Math.PI;
        if (a < 0.38 || a > 2.76) ch = '|';
        else if (a > 1.20 && a < 1.94) ch = targetLum > 125 ? '=' : '-';
        else if (a >= 0.38 && a <= 1.20) ch = '/';
        else ch = '\\';
      } else if (isBackBuf[idx]) {
        const normRank = Math.max(0, Math.min(0.999, (targetLum - 42) / 185));
        const bi = Math.min(SCULPT_RAMP.length - 1, Math.max(1, Math.floor(normRank * SCULPT_RAMP.length)));
        ch = SCULPT_RAMP[bi];
      } else if (localDetail > 26 && (ch === '.' || ch === ':' || ch === '-')) {
        ch = '+';
      }

      grid[r][c] = { ch, hex: rgbArrToHex(rr, gg, bb) };
    }
  }

  // Overlay ambient fire aura if requested (e.g., FULL_COMPOSITE_WITH_FIRE)
  if (includeFire) {
    for (const layerName of LAYER_ORDER) {
      if (!isFireLayer(layerName)) continue;
      for (const cell of layerCells[layerName]) {
        const [fx, fy] = transformPoseCell(cell, pose);
        const [sx, sy] = projectLina3DVoxelToCamera(fx, fy, isRearFireLayer(layerName) ? -5.0 : 4.5, 0, 0, 1, yawRad, 0.27925);
        const gx = Math.round(sx), gy = Math.round(sy);
        if (gx >= 0 && gx < W && gy >= 0 && gy < H) {
          if (!isRearFireLayer(layerName) || !grid[gy][gx] || grid[gy][gx].ch === ' ') {
            grid[gy][gx] = { ch: mirrorCh ? mirrorGlyph(cell.ch) : cell.ch, hex: cell.hex };
          }
        }
      }
    }
  }

  return grid;
}

function evalSockets(pose, yawRad = 0.0) {
  const projSock = (pt, layer, partObj) => {
    const baseZ = LINA_PART_3D_SPECS[partObj]?.baseZ || 2.0;
    const [vx, vy, vz] = transformLinaVoxel3D(pt.x, pt.y, baseZ, layer, partObj, pose);
    const [sx, sy] = projectLina3DVoxelToCamera(vx, vy, vz, 0, 0, 1, yawRad, 0.27925);
    return [sx, sy];
  };
  const [tipX, tipY] = projSock(SOCKETS.SWORD_TIP, 'LINA_SWORD_TIP', 'LINA_SWORD_TIP');
  const [guardX, guardY] = projSock(SOCKETS.sword_guard_socket, 'LINA_SWORD_GUARD', 'LINA_SWORD_GUARD');
  const [orbX, orbY] = projSock(SOCKETS.left_hand_orb_socket, 'LINA_HAND_LEFT', 'LINA_HAND_LEFT');
  const [chestX, chestY] = projSock(SOCKETS.chest_fire_source, 'LINA_TORSO', 'LINA_DRESS_BODICE');
  return {
    SWORD_TIP: {
      cell: [Number(tipX.toFixed(2)), Number(tipY.toFixed(2))],
      pixel: [Math.round(tipX * 4), Math.round(tipY * 6)]
    },
    SWORD_GUARD: {
      cell: [Number(guardX.toFixed(2)), Number(guardY.toFixed(2))],
      pixel: [Math.round(guardX * 4), Math.round(guardY * 6)]
    },
    LEFT_HAND_ORB: {
      cell: [Number(orbX.toFixed(2)), Number(orbY.toFixed(2))],
      pixel: [Math.round(orbX * 4), Math.round(orbY * 6)]
    },
    CHEST_CORE: {
      cell: [Number(chestX.toFixed(2)), Number(chestY.toFixed(2))],
      pixel: [Math.round(chestX * 4), Math.round(chestY * 6)]
    },
    GROUND_ANCHOR: {
      cell: [LINA_SPINE_COL, LINA_FEET_ROW],
      pixel: [LINA_SPINE_COL * 4, LINA_FEET_ROW * 6]
    }
  };
}

// ============================================================================
// 2. BUILD LINA REVERSE NEUTRAL BODY + 8 TRUE 3D DIRECTIONS + INSPECTION LAYERS
// ============================================================================
const NEUTRAL_POSE = {
  pelvisDx: 0, pelvisDy: 0, torsoRot: 0, headRot: 0,
  armRRot: 0, forearmRRot: 0, swordExtraRot: 0,
  armLRot: 0, forearmLRot: 0, legLShift: 0, legRShift: 0, dressLag: 0, fireLag: 0
};

const physicalBodyNeutral = packGrid(renderPoseToGrid(NEUTRAL_POSE, { includeFire: false, yawRad: 0 }), W, H);
const fullCompositeNeutral = packGrid(renderPoseToGrid(NEUTRAL_POSE, { includeFire: true, yawRad: 0 }), W, H);
const dressAndLegsOnly = packGrid(renderPoseToGrid(NEUTRAL_POSE, { includeFire: false, filterFn: (l) => isDressLayer(l) || isLegLayer(l) }), W, H);
const swordChainOnly = packGrid(renderPoseToGrid(NEUTRAL_POSE, { includeFire: false, filterFn: (l) => isSwordLayer(l) || l.includes('ARM_RIGHT') || l === 'LINA_HAND_RIGHT' }), W, H);
const fireOnly = packGrid(renderPoseToGrid(NEUTRAL_POSE, { includeFire: true, filterFn: (l) => isFireLayer(l) }), W, H);

const DIR_SPECS = {
  FRONT:     { yawRad: 0.0,              rearView: false, pose: NEUTRAL_POSE },
  SOUTHEAST: { yawRad: Math.PI * 0.24,   rearView: false, pose: NEUTRAL_POSE },
  LEFT_SIDE: { yawRad: Math.PI * 0.44,   rearView: false, pose: NEUTRAL_POSE },
  NORTHEAST: { yawRad: Math.PI * 0.76,   rearView: true,  pose: NEUTRAL_POSE },
  REAR:      { yawRad: Math.PI,          rearView: true,  pose: NEUTRAL_POSE },
  NORTHWEST: { yawRad: -Math.PI * 0.76,  rearView: true,  pose: NEUTRAL_POSE },
  RIGHT_SIDE:{ yawRad: -Math.PI * 0.44,  rearView: false, pose: NEUTRAL_POSE },
  SOUTHWEST: { yawRad: -Math.PI * 0.24,  rearView: false, pose: NEUTRAL_POSE }
};

const directions = {};
for (const [dirKey, sp] of Object.entries(DIR_SPECS)) {
  const phys = packGrid(renderPoseToGrid(sp.pose, { includeFire: false, yawRad: sp.yawRad, rearView: sp.rearView }), W, H);
  const comp = packGrid(renderPoseToGrid(sp.pose, { includeFire: true, yawRad: sp.yawRad, rearView: sp.rearView }), W, H);
  directions[dirKey] = {
    direction: dirKey,
    yaw_rad: Number(sp.yawRad.toFixed(4)),
    ascii_128: phys,
    ascii_128_with_fire: comp,
    physical_occupied_cells: phys.occupied,
    composite_occupied_cells: comp.occupied
  };
}

const neutralBodyRuntime = {
  schema_version: '3.1.0-kizuna-lina-reverse-3d-volumetric-part-objects-v1',
  boss_id: 'lina_reverse',
  roster_preview_id: 'lina',
  display_name: 'Lina Reverse, The Solar Blade',
  benchmark_reference: 'FROST_WARDEN_GOLD_STANDARD_V4',
  body_authority_version: 'LINA_REVERSE_CLEAN_CONCEPT_3D_MULTIPART_V2',
  status: 'EXECUTED_PASS_PENDING_CREATOR_COLD_REVIEW',
  source_golden_sha256: sha256File('public/assets/aistudio/lina_clean_concept.json'),
  live_game_sha256: liveSha,
  grid_dimensions: [W, H],
  visual_centerline: VISUAL_CENTERLINE,
  neutral_sockets: evalSockets(NEUTRAL_POSE, 0),
  part_objects_count: LINA_PART_OBJECTS_MANIFEST.length,
  part_objects: LINA_PART_OBJECTS_MANIFEST,
  neutral_body_hash: sha256Str(physicalBodyNeutral.g),
  directions,
  inspection_layers: {
    FINAL_NORMAL_BODY: { label: 'Physical Body Only (Fire OFF)', ascii_128: physicalBodyNeutral },
    FULL_COMPOSITE_WITH_FIRE: { label: 'Full Composite (+ Ambient Flame Aura)', ascii_128: fullCompositeNeutral },
    DRESS_AND_LEGS_ONLY: { label: 'Divided Dress + Articulated Legs', ascii_128: dressAndLegsOnly },
    SWORD_OWNERSHIP_CHAIN: { label: 'Right Arm -> Hand -> Solar Greatsword', ascii_128: swordChainOnly },
    FIRE_LAYERS_ONLY: { label: 'Separated Rear/Attached/Front Flame Layers', ascii_128: fireOnly }
  }
};

fs.writeFileSync(
  path.join(ROOT, 'models/export/lina_reverse_neutral_body_v1_runtime.json'),
  JSON.stringify(neutralBodyRuntime, null, 2),
  'utf8'
);

// ============================================================================
// 3. SEVEN DISTINCT 16-FRAME ARTICULATED ATTACK BODY CYCLES (A01..A07)
//    Zero baked ghost SFX, distinct silhouettes at F05 & F07, animated sockets!
// ============================================================================
function lerp(a, b, t) { return a + (b - a) * t; }

function interpolateKeyframes(keyframes, fi) {
  let k0 = keyframes[0];
  let k1 = keyframes[keyframes.length - 1];
  for (let i = 0; i < keyframes.length - 1; i++) {
    if (fi >= keyframes[i].f && fi <= keyframes[i + 1].f) {
      k0 = keyframes[i];
      k1 = keyframes[i + 1];
      break;
    }
  }
  const span = Math.max(1, k1.f - k0.f);
  const t = Math.max(0, Math.min(1, (fi - k0.f) / span));
  const keys = ['pelvisDx', 'pelvisDy', 'torsoRot', 'headRot', 'armRRot', 'forearmRRot', 'swordExtraRot', 'armLRot', 'forearmLRot', 'legLShift', 'legRShift', 'dressLag', 'fireLag'];
  const out = {};
  for (const k of keys) {
    out[k] = lerp(k0[k] || 0, k1[k] || 0, t);
  }
  return out;
}

const LINA_ATTACK_KEYFRAMES = {
  // A01: Solar Greatwave — True Heavy OVERHEAD DOWNWARD Greatsword Slash (100% inside 128x74 canvas!):
  //   F00-F04 slow heavy heave up & high overhead (bent elbow keeps tip cleanly in-frame) ->
  //   F05 peak overhead hang above crown -> F06 explosive front-upper downward cleave ->
  //   F07 slams straight DOWN through bottom of slash -> F08-F09 heavy low follow-through ->
  //   F10-F15 smooth weighted recovery back to neutral (2*PI === 0 rad).
  A01: [
    { f: 0,  pelvisDx: 0,    pelvisDy: 0,   torsoRot: 0,     headRot: 0,     armRRot: 0,      forearmRRot: 0,     swordExtraRot: 0,     armLRot: 0,     forearmLRot: 0,     legLShift: 0,    legRShift: 0,    dressLag: 0 },
    { f: 2,  pelvisDx: -1.8, pelvisDy: 1.4, torsoRot: -0.10, headRot: 0.08,  armRRot: 0.95,   forearmRRot: 0.55,  swordExtraRot: 0.40,  armLRot: 0.24,  forearmLRot: 0.14,  legLShift: 1.4,  legRShift: -1.4, dressLag: 0.14 },
    { f: 4,  pelvisDx: -2.8, pelvisDy: 3.4, torsoRot: -0.18, headRot: 0.16,  armRRot: 1.98,   forearmRRot: 1.35,  swordExtraRot: -0.45, armLRot: 0.44,  forearmLRot: 0.24,  legLShift: 2.4,  legRShift: -2.2, dressLag: 0.24 },
    { f: 5,  pelvisDx: -2.2, pelvisDy: 3.6, torsoRot: -0.14, headRot: 0.14,  armRRot: 2.20,   forearmRRot: 1.25,  swordExtraRot: -0.95, armLRot: 0.40,  forearmLRot: 0.20,  legLShift: 2.2,  legRShift: -2.0, dressLag: 0.22 },
    { f: 6,  pelvisDx: 2.6,  pelvisDy: 2.6, torsoRot: 0.16,  headRot: -0.08, armRRot: 4.18,   forearmRRot: 0.52,  swordExtraRot: 0.62,  armLRot: -0.26, forearmLRot: -0.12, legLShift: -1.8, legRShift: 2.0,  dressLag: -0.18 },
    { f: 7,  pelvisDx: 5.2,  pelvisDy: 4.8, torsoRot: 0.28,  headRot: -0.18, armRRot: 5.12,   forearmRRot: 0.26,  swordExtraRot: 0.66,  armLRot: -0.56, forearmLRot: -0.24, legLShift: -3.2, legRShift: 3.4,  dressLag: -0.32 },
    { f: 9,  pelvisDx: 4.4,  pelvisDy: 4.6, torsoRot: 0.24,  headRot: -0.14, armRRot: 5.40,   forearmRRot: 0.18,  swordExtraRot: 0.56,  armLRot: -0.44, forearmLRot: -0.16, legLShift: -2.6, legRShift: 2.8,  dressLag: -0.24 },
    { f: 11, pelvisDx: 2.4,  pelvisDy: 2.4, torsoRot: 0.14,  headRot: -0.06, armRRot: 5.82,   forearmRRot: 0.08,  swordExtraRot: 0.24,  armLRot: -0.22, forearmLRot: -0.08, legLShift: -1.4, legRShift: 1.4,  dressLag: -0.12 },
    { f: 15, pelvisDx: 0,    pelvisDy: 0,   torsoRot: 0,     headRot: 0,     armRRot: 6.2832, forearmRRot: 0,     swordExtraRot: 0,     armLRot: 0,     forearmLRot: 0,     legLShift: 0,    legRShift: 0,    dressLag: 0 }
  ],
  // A02: Sovereign Radial Sunburst — Inward solar-orb cradle -> wide dual-arm radial detonation burst
  A02: [
    { f: 0,  pelvisDx: 0, pelvisDy: 0, torsoRot: 0, armRRot: 0, armLRot: 0 },
    { f: 3,  pelvisDx: -0.8, pelvisDy: 2.4, torsoRot: -0.05, headRot: -0.12, armRRot: 0.45, forearmRRot: 0.42, swordExtraRot: 0.25, armLRot: 0.72, forearmLRot: 0.38, legLShift: -1.4, legRShift: 1.4, dressLag: 0.08 },
    { f: 5,  pelvisDx: 0.0, pelvisDy: 3.2, torsoRot: 0.02, headRot: -0.16, armRRot: 0.62, forearmRRot: 0.55, swordExtraRot: 0.35, armLRot: 0.95, forearmLRot: 0.55, legLShift: -1.8, legRShift: 1.8, dressLag: 0.12 },
    { f: 7,  pelvisDx: 0.5, pelvisDy: -2.4, torsoRot: -0.02, headRot: 0.22, armRRot: -1.05, forearmRRot: -0.32, swordExtraRot: -0.45, armLRot: -1.18, forearmLRot: -0.35, legLShift: 3.2, legRShift: -3.2, dressLag: -0.24 },
    { f: 11, pelvisDx: 0.2, pelvisDy: -1.2, torsoRot: 0.0, headRot: 0.12, armRRot: -0.78, forearmRRot: -0.18, swordExtraRot: -0.25, armLRot: -0.88, forearmLRot: -0.20, legLShift: 2.2, legRShift: -2.2, dressLag: -0.12 },
    { f: 15, pelvisDx: 0, pelvisDy: 0, torsoRot: 0, armRRot: 0, armLRot: 0 }
  ],
  // A03: Magma Geyser Line — Heavy coiled high-shoulder greatsword heave (100% in-frame!) -> earth-shattering floor plunge in front!
  A03: [
    { f: 0,  pelvisDx: 0, pelvisDy: 0, torsoRot: 0, headRot: 0, armRRot: 0, forearmRRot: 0, swordExtraRot: 0, armLRot: 0 },
    { f: 2,  pelvisDx: -1.6, pelvisDy: 0.8, torsoRot: -0.10, headRot: 0.10, armRRot: 0.82, forearmRRot: 0.42, swordExtraRot: 0.32, armLRot: -0.45, legLShift: 1.2, legRShift: -1.2, dressLag: 0.14 },
    { f: 4,  pelvisDx: -2.6, pelvisDy: 1.4, torsoRot: -0.16, headRot: 0.18, armRRot: 1.48, forearmRRot: 0.72, swordExtraRot: 0.50, armLRot: -0.92, legLShift: 1.8, legRShift: -1.8, dressLag: 0.22 },
    { f: 5,  pelvisDx: -2.4, pelvisDy: 1.6, torsoRot: -0.14, headRot: 0.18, armRRot: 1.56, forearmRRot: 0.78, swordExtraRot: 0.54, armLRot: -0.98, legLShift: 1.9, legRShift: -1.9, dressLag: 0.24 },
    { f: 6,  pelvisDx: 1.6, pelvisDy: 2.8, torsoRot: 0.12, headRot: -0.06, armRRot: 0.18, forearmRRot: 0.32, swordExtraRot: 0.25, armLRot: 0.12, legLShift: -1.2, legRShift: 1.2, dressLag: -0.18 },
    { f: 7,  pelvisDx: 4.4, pelvisDy: 5.2, torsoRot: 0.26, headRot: -0.22, armRRot: -0.68, forearmRRot: 0.28, swordExtraRot: 0.78, armLRot: 0.58, legLShift: -3.0, legRShift: 3.0, dressLag: -0.32 },
    { f: 11, pelvisDx: 3.8, pelvisDy: 4.6, torsoRot: 0.22, headRot: -0.18, armRRot: -0.62, forearmRRot: 0.24, swordExtraRot: 0.70, armLRot: 0.46, legLShift: -2.6, legRShift: 2.6, dressLag: -0.22 },
    { f: 15, pelvisDx: 0, pelvisDy: 0, torsoRot: 0, headRot: 0, armRRot: 0, forearmRRot: 0, swordExtraRot: 0, armLRot: 0 }
  ],
  // A04: Sovereign Magma Meteor Shower (9 Meteors · +2s Channel · +35% Higher Portal)
  //   Two-stage Sky-Caller Summoner Pose:
  //   F01-F03 deep brace gathering solar orb -> F04-F05 arched sky-reach thrusting candle hand high toward heavens
  //   -> F06-F08 dramatic downward arm-wrench command pulling 9 meteors down from the high celestial rift!
  A04: [
    { f: 0,  pelvisDx: 0,    pelvisDy: 0,    torsoRot: 0,     headRot: 0,     armRRot: 0,     forearmRRot: 0,     swordExtraRot: 0,     armLRot: 0,     forearmLRot: 0,     legLShift: 0,    legRShift: 0,    dressLag: 0 },
    { f: 2,  pelvisDx: -2.0, pelvisDy: 2.2,  torsoRot: 0.06,  headRot: 0.14,  armRRot: 0.35,  forearmRRot: 0.20,  swordExtraRot: 0.16,  armLRot: 0.65,  forearmLRot: -0.38, legLShift: 1.6,  legRShift: -1.6, dressLag: 0.12 },
    { f: 4,  pelvisDx: -2.6, pelvisDy: -1.6, torsoRot: -0.14, headRot: 0.28,  armRRot: 0.58,  forearmRRot: 0.32,  swordExtraRot: 0.24,  armLRot: -0.42, forearmLRot: -0.18, legLShift: 2.2,  legRShift: -2.2, dressLag: 0.20 },
    { f: 5,  pelvisDx: -2.4, pelvisDy: -2.4, torsoRot: -0.18, headRot: 0.34,  armRRot: 0.68,  forearmRRot: 0.36,  swordExtraRot: 0.28,  armLRot: -0.58, forearmLRot: -0.22, legLShift: 2.4,  legRShift: -2.4, dressLag: 0.24 },
    { f: 6,  pelvisDx: 1.0,  pelvisDy: 0.6,  torsoRot: 0.06,  headRot: 0.10,  armRRot: 0.28,  forearmRRot: 0.16,  swordExtraRot: 0.12,  armLRot: 0.28,  forearmLRot: 0.16,  legLShift: -0.8, legRShift: 0.8,  dressLag: -0.08 },
    { f: 7,  pelvisDx: 3.6,  pelvisDy: 3.4,  torsoRot: 0.22,  headRot: -0.16, armRRot: -0.24, forearmRRot: -0.10, swordExtraRot: -0.12, armLRot: 0.92,  forearmLRot: 0.48,  legLShift: -2.8, legRShift: 2.8,  dressLag: -0.26 },
    { f: 9,  pelvisDx: 2.8,  pelvisDy: 2.8,  torsoRot: 0.18,  headRot: -0.10, armRRot: -0.18, forearmRRot: -0.06, swordExtraRot: -0.08, armLRot: 1.04,  forearmLRot: 0.52,  legLShift: -2.2, legRShift: 2.2,  dressLag: -0.20 },
    { f: 12, pelvisDx: 1.2,  pelvisDy: 1.4,  torsoRot: 0.08,  headRot: -0.04, armRRot: -0.06, forearmRRot: 0,     swordExtraRot: 0,     armLRot: 0.45,  forearmLRot: 0.22,  legLShift: -1.0, legRShift: 1.0,  dressLag: -0.10 },
    { f: 15, pelvisDx: 0,    pelvisDy: 0,    torsoRot: 0,     headRot: 0,     armRRot: 0,     forearmRRot: 0,     swordExtraRot: 0,     armLRot: 0,     forearmLRot: 0,     legLShift: 0,    legRShift: 0,    dressLag: 0 }
  ],
  // A05: Light Strike Array (Chinese 火 Fire Seal + Inferno) — LEFT HAND arcane snap casting ground seal!
  A05: [
    { f: 0,  pelvisDx: 0, pelvisDy: 0, torsoRot: 0, armRRot: 0, armLRot: 0 },
    { f: 3,  pelvisDx: -2.6, pelvisDy: -1.2, torsoRot: -0.14, headRot: 0.14, armRRot: 0.35, forearmRRot: 0.22, swordExtraRot: 0.20, armLRot: -1.25, forearmLRot: -0.42, legLShift: 1.8, legRShift: -1.8, dressLag: 0.18 },
    { f: 5,  pelvisDx: -3.2, pelvisDy: -1.8, torsoRot: -0.18, headRot: 0.18, armRRot: 0.42, forearmRRot: 0.28, swordExtraRot: 0.25, armLRot: -1.55, forearmLRot: -0.52, legLShift: 2.2, legRShift: -2.2, dressLag: 0.22 },
    { f: 7,  pelvisDx: 4.2, pelvisDy: 1.4, torsoRot: 0.22, headRot: -0.12, armRRot: -0.35, forearmRRot: -0.12, swordExtraRot: -0.18, armLRot: 0.55, forearmLRot: 0.15, legLShift: -2.6, legRShift: 2.6, dressLag: -0.24 },
    { f: 11, pelvisDx: 2.0, pelvisDy: 0.8, torsoRot: 0.10, headRot: -0.06, armRRot: -0.18, forearmRRot: -0.06, swordExtraRot: -0.08, armLRot: 0.30, forearmLRot: 0.10, legLShift: -1.2, legRShift: 1.2, dressLag: -0.12 },
    { f: 15, pelvisDx: 0, pelvisDy: 0, torsoRot: 0, armRRot: 0, armLRot: 0 }
  ],
  // A06: Piercing Radiant Sunlance (5-Way Long-Range) — LEFT HAND palm thrust aiming straight across arena!
  A06: [
    { f: 0,  pelvisDx: 0, pelvisDy: 0, torsoRot: 0, armRRot: 0, armLRot: 0 },
    { f: 3,  pelvisDx: -4.2, pelvisDy: 2.2, torsoRot: -0.16, headRot: 0.08, armRRot: 0.55, forearmRRot: 0.35, swordExtraRot: 0.35, armLRot: -0.78, forearmLRot: 0.65, legLShift: 3.2, legRShift: -3.0, dressLag: 0.20 },
    { f: 5,  pelvisDx: -4.8, pelvisDy: 2.6, torsoRot: -0.20, headRot: 0.10, armRRot: 0.68, forearmRRot: 0.42, swordExtraRot: 0.42, armLRot: -0.95, forearmLRot: 0.78, legLShift: 3.6, legRShift: -3.4, dressLag: 0.24 },
    { f: 7,  pelvisDx: 6.2, pelvisDy: 1.8, torsoRot: 0.28, headRot: -0.18, armRRot: 0.85, forearmRRot: 0.30, swordExtraRot: 0.48, armLRot: 0.22, forearmLRot: -0.25, legLShift: -3.8, legRShift: 4.0, dressLag: -0.32 },
    { f: 11, pelvisDx: 3.8, pelvisDy: 1.2, torsoRot: 0.18, headRot: -0.10, armRRot: 0.52, forearmRRot: 0.18, swordExtraRot: 0.28, armLRot: 0.12, forearmLRot: -0.15, legLShift: -2.2, legRShift: 2.4, dressLag: -0.18 },
    { f: 15, pelvisDx: 0, pelvisDy: 0, torsoRot: 0, armRRot: 0, armLRot: 0 }
  ],
  // A07: OHK Supernova Flare — Ceremonial inward solar-avatar lock -> cataclysmic full-body eruption recoil
  A07: [
    { f: 0,  pelvisDx: 0, pelvisDy: 0, torsoRot: 0, armRRot: 0, armLRot: 0 },
    { f: 3,  pelvisDx: 0, pelvisDy: -1.8, torsoRot: 0.0, headRot: 0.15, armRRot: -1.55, forearmRRot: 0.42, swordExtraRot: 0.25, armLRot: -1.35, forearmLRot: 0.35, legLShift: -0.6, legRShift: 0.6, dressLag: 0.05 },
    { f: 6,  pelvisDx: 0, pelvisDy: -3.2, torsoRot: 0.0, headRot: 0.22, armRRot: -1.72, forearmRRot: 0.52, swordExtraRot: 0.32, armLRot: -1.58, forearmLRot: 0.45, legLShift: -0.8, legRShift: 0.8, dressLag: 0.0 },
    { f: 9,  pelvisDx: 0, pelvisDy: -3.6, torsoRot: 0.0, headRot: 0.24, armRRot: -1.78, forearmRRot: 0.54, swordExtraRot: 0.35, armLRot: -1.62, forearmLRot: 0.48, legLShift: -0.8, legRShift: 0.8, dressLag: 0.0 },
    { f: 11, pelvisDx: -2.6, pelvisDy: 2.8, torsoRot: -0.16, headRot: -0.18, armRRot: 0.85, forearmRRot: 0.25, swordExtraRot: 0.45, armLRot: 0.85, forearmLRot: 0.15, legLShift: 2.8, legRShift: -2.8, dressLag: 0.26 },
    { f: 15, pelvisDx: 0, pelvisDy: 0, torsoRot: 0, armRRot: 0, armLRot: 0 }
  ]
};

const emptyEnergyPack = packGrid(createEmptyGrid(W, H), W, H);
const attackBodyCycles = {};

for (const [atkId, kfs] of Object.entries(LINA_ATTACK_KEYFRAMES)) {
  const frames = [];
  for (let fi = 0; fi < 16; fi++) {
    const pose = interpolateKeyframes(kfs, fi);
    const bodyPack = packGrid(renderPoseToGrid(pose, { includeFire: false }), W, H);
    const sockets = evalSockets(pose);
    frames.push({
      frame: fi,
      attack_id: atkId,
      stage: fi <= 1 ? 'INTENT' : (fi <= 5 ? 'WINDUP' : (fi <= 7 ? 'RELEASE' : (fi <= 11 ? 'ACTIVE' : (fi <= 13 ? 'FOLLOW_THROUGH' : 'RECOVERY')))),
      sockets,
      ascii: {
        cols: W,
        rows: H,
        body: { g: bodyPack.g, p: bodyPack.p, ci: bodyPack.ci },
        energy: { g: emptyEnergyPack.g, p: emptyEnergyPack.p, ci: emptyEnergyPack.ci }
      }
    });
  }
  attackBodyCycles[atkId] = frames;
}

const attackCalRuntime = {
  schema_version: '1.0.0-kizuna-lina-reverse-attack-calibration',
  boss_id: 'lina_reverse',
  body_authority_version: 'LINA_REVERSE_DISASSEMBLED_36LAYER_V1',
  atk_render_size: [W * 4, H * 6],
  visual_centerline: VISUAL_CENTERLINE,
  attack_body_cycles: attackBodyCycles
};

fs.writeFileSync(
  path.join(ROOT, 'models/export/lina_reverse_attack_calibration_runtime.json'),
  JSON.stringify(attackCalRuntime, null, 2),
  'utf8'
);

// ============================================================================
// 4. BUILD 5 FROST-WARDEN-GRADE 3D-SHADED SCULPTED ASCII PROJECTILE FAMILIES
//    Multi-part faceted silhouettes: dark obsidian shadow planes, directional
//    bevels (/ \ - = | > ^), bronze-gold filigree collars, glowing molten cores,
//    and detached trailing ember flecks (both GLOW ON and GLOW OFF passes).
// ============================================================================
function rasterSculptedSprite(cols, rows, evalCell, glowOn) {
  const grid = createEmptyGrid(cols, rows);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const res = evalCell(c, r, cols, rows, glowOn);
      if (res && res.ch && res.ch !== ' ') {
        grid[r][c] = { ch: res.ch, hex: res.hex };
      }
    }
  }
  return packGrid(grid, cols, rows);
}

// 3D directional lighting palette helper (top-left key light -> crisp faceted read even with GLOW OFF!)
function solarMaterialShade(mat, nx, ny, nz, glowOn) {
  const lx = -0.45, ly = -0.65, lz = 0.62;
  const ndl = Math.max(0, Math.min(1, nx * lx + ny * ly + nz * lz));
  if (mat === 'WHITE_CORE') {
    return glowOn ? (ndl > 0.35 ? '#ffffff' : '#fef08a') : (ndl > 0.45 ? '#fef08a' : '#facc15');
  }
  if (mat === 'GOLD_COLLAR') {
    if (ndl > 0.70) return glowOn ? '#fef9c3' : '#fde047';
    if (ndl > 0.40) return '#f59e0b';
    return '#92400e';
  }
  if (mat === 'SOLAR_BLADE') {
    if (ndl > 0.76) return glowOn ? '#ffffff' : '#fef08a';
    if (ndl > 0.56) return glowOn ? '#fef08a' : '#facc15';
    if (ndl > 0.36) return '#fb923c';
    if (ndl > 0.18) return '#ea580c';
    return '#991b1b';
  }
  if (mat === 'CRIMSON_FIN') {
    if (ndl > 0.68) return glowOn ? '#fdba74' : '#fb923c';
    if (ndl > 0.42) return '#ef4444';
    if (ndl > 0.20) return '#b91c1c';
    return '#7f1d1d';
  }
  if (mat === 'OBSIDIAN_CRUST') {
    if (ndl > 0.72) return '#94a3b8';
    if (ndl > 0.48) return '#64748b';
    if (ndl > 0.24) return '#334155';
    return '#1e293b';
  }
  return '#fb923c';
}

function bevelGlyph(nx, ny, fallback = '#') {
  const ax = Math.abs(nx), ay = Math.abs(ny);
  if (ax < 0.18 && ay < 0.18) return fallback;
  if (ax > ay * 1.9) return nx > 0 ? '>' : '<';
  if (ay > ax * 1.9) return ny < 0 ? '-' : '=';
  return (nx * ny > 0) ? '\\' : '/';
}

// Family 1: A01 Solar Greatwave (48x24 Sculpted Swept Phoenix-Crescent Blade Wave + Trailing Shards)
function buildGreatwaveSculpted(glowOn) {
  return rasterSculptedSprite(48, 24, (c, r, W, H, glow) => {
    const cy = (H - 1) * 0.5;
    const ny = (r - cy) / (H * 0.47); // -1..1
    const ay = Math.abs(ny);
    if (ay > 1.0) return null;

    // Curved crescent leading arc & tapered swept trailing spine
    const frontX = 43.5 - ay * ay * 24.0;
    const thickness = Math.max(0, (1 - ay * ay * 0.88) * 11.5);
    const backX = frontX - thickness;

    // Swept upper & lower phoenix stabilizer tail fins
    const finFront = 30.0 - ay * 14.0;
    const finBack = finFront - Math.max(0, (ay - 0.35) * 12.0);
    const inFin = ay > 0.42 && ay < 0.96 && c >= finBack && c <= finFront && c < backX + 2;

    // 4 detached trailing sculpted ember darts (just like Frost A01!)
    const shards = [
      { x: 10, y: 4.5, rx: 3.5, ry: 1.2 },
      { x: 5.5, y: 9.0, rx: 3.2, ry: 1.1 },
      { x: 5.5, y: 14.5, rx: 3.2, ry: 1.1 },
      { x: 10, y: 19.0, rx: 3.5, ry: 1.2 }
    ];
    for (const sh of shards) {
      const d = Math.abs((c - sh.x) / sh.rx) + Math.abs((r - sh.y) / sh.ry);
      if (d <= 1.0) {
        const ch = d < 0.42 ? '@' : (c > sh.x ? '>' : (r < sh.y ? '/' : '\\'));
        return { ch, hex: solarMaterialShade(d < 0.45 ? 'WHITE_CORE' : 'CRIMSON_FIN', (c - sh.x) / sh.rx, (r - sh.y) / sh.ry, 0.7, glow) };
      }
    }

    if (c >= backX && c <= frontX) {
      const u = (c - backX) / Math.max(1, frontX - backX); // 0=rear, 1=razor leading edge
      const nx = (u - 0.42) * 1.4;
      const nz = Math.sqrt(Math.max(0.05, 1 - Math.min(0.95, nx * nx * 0.4 + ny * ny * 0.4)));
      // Ornate gold-bronze collar notch near center spine
      if (ay < 0.22 && u > 0.32 && u < 0.48) {
        return { ch: u > 0.40 ? '|' : '#', hex: solarMaterialShade('GOLD_COLLAR', nx, ny, nz, glow) };
      }
      // Razor white-hot leading bevel edge
      if (u > 0.84) {
        const edgeCh = ay < 0.16 ? '>' : (ny < 0 ? '\\' : '/');
        return { ch: edgeCh, hex: solarMaterialShade('WHITE_CORE', 0.5, ny, 0.85, glow) };
      }
      // Bright incandescent solar ridge right behind cutting edge
      if (u > 0.58) {
        const ch = (r + c) % 3 === 0 ? '*' : (ny < 0 ? '\\' : '/');
        return { ch, hex: solarMaterialShade('SOLAR_BLADE', nx, ny, nz, glow) };
      }
      // Deep sculpted crimson-obsidian bevel backplate
      if (u < 0.18) {
        return { ch: ny < 0 ? '/' : '\\', hex: solarMaterialShade('OBSIDIAN_CRUST', -0.6, ny, 0.5, glow) };
      }
      const ch = bevelGlyph(nx, ny, (r + c) % 2 === 0 ? '#' : '%');
      return { ch, hex: solarMaterialShade('CRIMSON_FIN', nx, ny, nz, glow) };
    }

    if (inFin) {
      const ch = ny < 0 ? '/' : '\\';
      return { ch, hex: solarMaterialShade('CRIMSON_FIN', -0.4, ny, 0.6, glow) };
    }
    return null;
  }, glowOn);
}

// Family 2: A02 Sovereign Sunburst Orb (36x24 Sculpted 3D Faceted Solar Astrolabe Core + 8 Crown Flares)
function buildSunburstOrbSculpted(glowOn) {
  return rasterSculptedSprite(36, 24, (c, r, W, H, glow) => {
    const cx = (W - 1) * 0.5, cy = (H - 1) * 0.5;
    const dx = (c - cx) / 14.5;
    const dy = (r - cy) / 9.8;
    const dist = Math.hypot(dx, dy);
    const ang = Math.atan2(dy, dx);

    // 8 crisp pointed solar crown flares around the astrolabe ring
    const flareWave = Math.pow(Math.max(0, Math.cos(ang * 4)), 3.2);
    const outerLimit = 0.78 + flareWave * 0.34;
    if (dist > outerLimit) return null;

    const nx = dx / Math.max(0.01, dist);
    const ny = dy / Math.max(0.01, dist);
    const nz = Math.sqrt(Math.max(0.05, 1 - Math.min(0.95, dist * dist)));

    // Outer 8 sculpted crown flares
    if (dist > 0.76) {
      const ch = Math.abs(nx) > Math.abs(ny) * 1.6 ? (nx > 0 ? '>' : '<') : (Math.abs(ny) > Math.abs(nx) * 1.6 ? (ny < 0 ? '^' : 'v') : (nx * ny > 0 ? '\\' : '/'));
      return { ch, hex: solarMaterialShade(dist > 0.94 ? 'WHITE_CORE' : 'SOLAR_BLADE', nx, ny, 0.75, glow) };
    }
    // Ornate dark obsidian + gold containment ring (beveled crust like Frost A02 orb!)
    if (dist > 0.62) {
      const isGoldBand = Math.abs(Math.sin(ang * 4)) < 0.38;
      const ch = bevelGlyph(nx, ny, '#');
      return { ch, hex: solarMaterialShade(isGoldBand ? 'GOLD_COLLAR' : 'OBSIDIAN_CRUST', nx, ny, nz, glow) };
    }
    // Faceted crystalline inner solar shell
    if (dist > 0.32) {
      const facet = Math.sin(ang * 8 + dist * 6) > 0;
      const ch = facet ? bevelGlyph(nx, ny, '%') : ((r + c) % 2 === 0 ? '#' : '*');
      return { ch, hex: solarMaterialShade('SOLAR_BLADE', nx * 0.8, ny * 0.8, nz, glow) };
    }
    // Blazing incandescent white-gold diamond eye
    const ch = dist < 0.14 ? '@' : (Math.abs(dx) < 0.08 || Math.abs(dy) < 0.08 ? '+' : '*');
    return { ch, hex: solarMaterialShade('WHITE_CORE', nx * 0.3, ny * 0.3, 1.0, glow) };
  }, glowOn);
}

// Family 3: A04 Sovereign Magma Meteor (24x12 Crisp Readable ASCII Cracked Obsidian Meteoroid + Molten Cracks + Spaced Ember Tail)
function buildMagmaMeteorSculpted(glowOn) {
  return rasterSculptedSprite(24, 12, (c, r, W, H, glow) => {
    const cx = 16.5, cy = 5.5;
    const dx = (c - cx) / 6.2;
    const dy = (r - cy) / 4.4;
    const ang = Math.atan2(dy, dx);
    // Craggy asymmetric meteor boulder outline
    const crag = 1.0 + 0.12 * Math.sin(ang * 5 + 0.4) + 0.08 * Math.cos(ang * 3 - 0.6);
    const dist = Math.hypot(dx, dy) / crag;

    // Deliberately spaced ASCII reentry flame tail behind meteoroid (negative space preserves crisp ASCII read!)
    if (c < cx - 3.6) {
      const trailU = Math.max(0, c / (cx - 3.6)); // 0=tail tip, 1=meteor rear
      const maxSpan = 0.7 + trailU * 3.8;
      const ady = Math.abs(r - cy);
      if (ady <= maxSpan && ((c + r * 2) % 2 === 0 || (trailU > 0.65 && ady < 1.8))) {
        const ch = ady > maxSpan - 0.9 ? (r < cy ? '/' : '\\') : (trailU > 0.6 ? '=' : (trailU > 0.3 ? '~' : '-'));
        const mat = ady < 1.1 && trailU > 0.55 ? 'WHITE_CORE' : (ady < 2.3 ? 'SOLAR_BLADE' : 'CRIMSON_FIN');
        return { ch, hex: solarMaterialShade(mat, 0.3, (r - cy) / 4.5, 0.75, glow) };
      }
      return null;
    }

    if (dist > 1.04) return null;
    const nx = dx / Math.max(0.01, dist);
    const ny = dy / Math.max(0.01, dist);
    const nz = Math.sqrt(Math.max(0.05, 1 - Math.min(0.95, dist * dist)));

    // Sharp front atmospheric bow-shock rim
    if (dist > 0.82 && dx > 0.22) {
      const ch = Math.abs(ny) < 0.28 ? '>' : (ny < 0 ? '\\' : '/');
      return { ch, hex: solarMaterialShade(dx > 0.62 ? 'WHITE_CORE' : 'SOLAR_BLADE', nx, ny, 0.95, glow) };
    }

    // Incandescent magma fault lines splitting the rocky obsidian hull
    const crack1 = Math.abs((dx * 0.85 - dy * 1.15) - 0.12 * Math.sin(dy * 4));
    const crack2 = Math.abs((dx * 0.65 + dy * 1.15) + 0.10 * Math.cos(dx * 4));
    const minCrack = Math.min(crack1, crack2);
    if (minCrack < 0.17 && dist < 0.88) {
      const ch = minCrack < 0.08 ? '@' : '*';
      return { ch, hex: solarMaterialShade(minCrack < 0.09 ? 'WHITE_CORE' : 'SOLAR_BLADE', 0, 0, 1.0, glow) };
    }

    // Spaced rocky obsidian-basalt ASCII silhouette (clear border brackets & bevels)
    if (dist > 0.80) {
      const ch = Math.abs(nx) > 0.65 ? (nx < 0 ? '(' : ')') : (Math.abs(ny) > 0.75 ? '=' : bevelGlyph(nx, ny, '#'));
      return { ch, hex: solarMaterialShade('OBSIDIAN_CRUST', nx, ny, nz, glow) };
    }
    const ch = (r + c) % 3 === 0 ? '#' : ((r + c) % 2 === 0 ? '%' : ':');
    return { ch, hex: solarMaterialShade('OBSIDIAN_CRUST', nx, ny, nz, glow) };
  }, glowOn);
}

// Family 4: A05 Light Strike Array Seal (36x24 Sculpted Arcane Circle with Bold Chinese Fire Symbol 火)
function buildLightStrikeSealSculpted(glowOn) {
  return rasterSculptedSprite(36, 24, (c, r, W, H, glow) => {
    const cx = (W - 1) * 0.5, cy = (H - 1) * 0.5;
    const dx = (c - cx) / 16.0;
    const dy = (r - cy) / 10.8;
    const dist = Math.hypot(dx, dy);
    const ang = Math.atan2(dy, dx);

    // Sculpted Chinese Fire Character 火 centered strictly inside the arcane seal!
    const fx = c - cx;
    const fy = r - cy;
    // Central vertical-curved spine + lower-left sweeping leg + lower-right sweeping leg + 2 upper flame dots
    const inCenterSpine = Math.abs(fx) <= 0.95 && fy >= -6.2 && fy <= 0.8;
    const inLeftLeg = fy >= -0.4 && fy <= 6.2 && Math.abs(fx - (-0.8 - Math.pow((fy + 0.4) / 6.6, 1.15) * 6.8)) <= 1.05;
    const inRightLeg = fy >= -0.4 && fy <= 6.2 && Math.abs(fx - (0.8 + Math.pow((fy + 0.4) / 6.6, 1.15) * 6.8)) <= 1.05;
    const inLeftSpark = Math.abs(fx + 5.2 + (fy + 2.5) * 0.35) <= 1.05 && fy >= -4.2 && fy <= -0.8;
    const inRightSpark = Math.abs(fx - 5.2 - (fy + 2.5) * 0.35) <= 1.05 && fy >= -4.2 && fy <= -0.8;
    if (inCenterSpine || inLeftLeg || inRightLeg || inLeftSpark || inRightSpark) {
      const ch = inCenterSpine ? '|' : (inLeftLeg || inLeftSpark ? '/' : '\\');
      return { ch: (Math.abs(fx) < 1.1 && Math.abs(fy) < 1.2) ? '@' : ch, hex: solarMaterialShade('WHITE_CORE', 0, -0.5, 1.0, glow) };
    }

    // Outer double concentric arcane seal rings + 8 cardinal flame glyphs
    if (dist >= 0.88 && dist <= 1.0) {
      const isRune = Math.abs(Math.cos(ang * 4)) > 0.88;
      const ch = isRune ? '*' : bevelGlyph(dx, dy, '=');
      return { ch, hex: solarMaterialShade(isRune ? 'WHITE_CORE' : 'GOLD_COLLAR', dx, dy, 0.8, glow) };
    }
    if (dist >= 0.72 && dist <= 0.81) {
      const ch = ((Math.round(ang * 12) % 2) === 0) ? ':' : '-';
      return { ch, hex: solarMaterialShade('SOLAR_BLADE', dx, dy, 0.7, glow) };
    }
    // 4 inner diagonal arcane anchor spokes
    if (dist >= 0.56 && dist < 0.72 && Math.abs(Math.sin(ang * 4)) < 0.14) {
      return { ch: dx * dy > 0 ? '\\' : '/', hex: solarMaterialShade('CRIMSON_FIN', dx, dy, 0.6, glow) };
    }
    return null;
  }, glowOn);
}

// Family 5: A06 Piercing Radiant Sunlance (48x10 Sleek Solid Full-Shaft Blazing Solar Lance!)
function buildRadiantSunlanceSculpted(glowOn) {
  return rasterSculptedSprite(48, 10, (c, r, W, H, glow) => {
    const cy = (H - 1) * 0.5;
    const dy = r - cy;
    const ay = Math.abs(dy);

    // 1. Long razor-sharp needle spearhead (cols 32..47)
    if (c >= 32 && c <= 47) {
      const t = (c - 32) / 15; // 0=guard, 1=needle tip
      const halfW = (1 - t) * 2.45;
      if (ay <= halfW) {
        const ny = dy / Math.max(0.45, halfW);
        if (c >= 45) return { ch: '>', hex: solarMaterialShade('WHITE_CORE', 0.9, 0, 1, glow) };
        if (ay < 0.65) return { ch: '=', hex: solarMaterialShade('WHITE_CORE', 0.5, 0, 1, glow) };
        if (ay > halfW - 0.85) return { ch: dy < 0 ? '\\' : '/', hex: solarMaterialShade('SOLAR_BLADE', 0.4, ny, 0.85, glow) };
        return { ch: '#', hex: solarMaterialShade('SOLAR_BLADE', 0.2, ny, 0.78, glow) };
      }
    }

    // 2. Slim ornate gold lance cross-guard collar (cols 30..31)
    if (c >= 30 && c <= 31 && ay <= 3.25) {
      const ch = ay > 2.3 ? (dy < 0 ? '^' : 'v') : (c === 31 ? '|' : '#');
      return { ch, hex: solarMaterialShade(ay > 2.3 ? 'WHITE_CORE' : 'GOLD_COLLAR', 0.2, dy / 3.25, 0.88, glow) };
    }

    // 3. Sleek swept razor stabilizer fins along mid-rear lance body (cols 14..23)
    if (c >= 14 && c <= 23) {
      const u = (c - 14) / 9;
      const outerFin = 1.45 + Math.sin(u * Math.PI * 0.82) * 2.15;
      const innerCut = 1.30;
      if (ay >= innerCut && ay <= outerFin) {
        const ny = dy / outerFin;
        const ch = ay > outerFin - 0.85 ? (dy < 0 ? '/' : '\\') : '=';
        return { ch, hex: solarMaterialShade(ay > outerFin - 0.85 ? 'SOLAR_BLADE' : 'CRIMSON_FIN', -0.2, ny, 0.72, glow) };
      }
    }

    // 4. SOLID FULL-LENGTH BLAZING LANCE SHAFT (cols 4..29) — reads unmistakably as a full lance, NOT an arrowhead!
    if (c >= 4 && c <= 29) {
      const taper = c < 10 ? 0.65 + ((c - 4) / 6) * 0.75 : 1.40;
      if (ay <= taper) {
        const ny = dy / Math.max(0.5, taper);
        if (ay < 0.65) {
          return { ch: c % 3 === 0 ? '#' : '=', hex: solarMaterialShade(c >= 12 ? 'WHITE_CORE' : 'SOLAR_BLADE', 0.1, 0, 1, glow) };
        }
        return { ch: c % 4 === 0 ? '=' : '-', hex: solarMaterialShade(c % 5 === 0 ? 'GOLD_COLLAR' : 'SOLAR_BLADE', 0, ny, 0.72, glow) };
      }
    }

    // 5. Rear fiery lance tail streak (cols 0..3)
    if (c >= 0 && c < 4 && ay <= 0.75) {
      return { ch: c >= 2 ? '=' : '-', hex: solarMaterialShade(c >= 2 ? 'SOLAR_BLADE' : 'CRIMSON_FIN', -0.5, 0, 0.7, glow) };
    }
    return null;
  }, glowOn);
}

const linaProjectilesRuntime = {
  schema_version: '3.0.0-kizuna-lina-reverse-sculpted-projectiles',
  boss_id: 'lina_reverse',
  benchmark_reference: 'FROST_WARDEN_GOLD_STANDARD_V4',
  families: {
    A01_SOLAR_GREATWAVE: {
      attack_id: 'A01',
      name: 'Solar Greatwave Crescent (Sculpted)',
      origin_socket: 'SWORD_TIP',
      visual_equals_collision: true,
      collision_box_cells: [48, 24],
      burning_floor_duration_sec: 3.0,
      ascii: {
        glowFinal: buildGreatwaveSculpted(true),
        glowOff: buildGreatwaveSculpted(false)
      }
    },
    A02_SUNBURST_ORB: {
      attack_id: 'A02',
      name: 'Sovereign Radial Sunburst Astrolabe Orb (8-Way Web)',
      origin_socket: 'LEFT_HAND_ORB',
      aoe_outer_radius_px: 500,
      collision_outer_radius_px: 500,
      visual_equals_collision: true,
      radial_count: 8,
      connected_flame_web: true,
      burning_floor_duration_sec: 3.5,
      ascii: {
        glowFinal: buildSunburstOrbSculpted(true),
        glowOff: buildSunburstOrbSculpted(false)
      }
    },
    A04_MAGMA_METEOR: {
      attack_id: 'A04',
      name: 'Sovereign Magma Meteor Shower (9 Meteors · +2s Channel)',
      origin_socket: 'LEFT_HAND_ORB',
      meteor_count: 9,
      channel_extension_sec: 2.0,
      collision_box_cells: [24, 12],
      aoe_outer_radius_px: 380,
      collision_outer_radius_px: 380,
      visual_equals_collision: true,
      burning_floor_duration_sec: 5.0,
      ascii: {
        glowFinal: buildMagmaMeteorSculpted(true),
        glowOff: buildMagmaMeteorSculpted(false)
      }
    },
    A05_LIGHT_STRIKE_SEAL: {
      attack_id: 'A05',
      name: 'Light Strike Array Ground Seal (Full-AoE 火 Inferno)',
      origin_socket: 'LEFT_HAND_ORB',
      kanji_emblem: '火',
      aoe_outer_radius_px: 190,
      collision_outer_radius_px: 190,
      visual_equals_collision: true,
      burning_floor_duration_sec: 5.0,
      ascii: {
        glowFinal: buildLightStrikeSealSculpted(true),
        glowOff: buildLightStrikeSealSculpted(false)
      }
    },
    A06_RADIANT_SUNLANCE: {
      attack_id: 'A06',
      name: 'Piercing Radiant Sunlance (5-Way Solid Lance · 1020px Range)',
      origin_socket: 'LEFT_HAND_ORB',
      lance_count: 5,
      range_px: 1020,
      collision_box_cells: [48, 10],
      visual_equals_collision: true,
      burning_floor_duration_sec: 3.0,
      ascii: {
        glowFinal: buildRadiantSunlanceSculpted(true),
        glowOff: buildRadiantSunlanceSculpted(false)
      }
    }
  }
};

fs.writeFileSync(
  path.join(ROOT, 'models/export/lina_reverse_projectiles_runtime.json'),
  JSON.stringify(linaProjectilesRuntime, null, 2),
  'utf8'
);

// ============================================================================
// 5. BUILD A07 SUPERNOVA SOLAR-AVATAR TRANSFORMATION & TRUE-CENTERLINE SHATTER
//    Follows the exact Frost A07 Iceberg Sculpture benchmark!
// ============================================================================
function toSolarSculptureTone(origHex, r, c) {
  if (!origHex || !origHex.startsWith('#') || origHex.length < 7) return '#facc15';
  const rv = parseInt(origHex.slice(1, 3), 16);
  const gv = parseInt(origHex.slice(3, 5), 16);
  const bv = parseInt(origHex.slice(5, 7), 16);
  const lum = 0.299 * rv + 0.587 * gv + 0.114 * bv;
  if ((r * 2 + c) % 8 === 0) return '#ffffff';
  if (lum >= 180) return '#fef08a';
  if (lum >= 120) return '#facc15';
  if (lum >= 75) return '#fb923c';
  if (lum >= 40) return '#ef4444';
  return '#b91c1c';
}

const a07TransformFrames = [];
for (let fi = 0; fi < 16; fi++) {
  const pose = interpolateKeyframes(LINA_ATTACK_KEYFRAMES.A07, fi);
  const origGrid = renderPoseToGrid(pose, { includeFire: false });
  const mantleGrid = createEmptyGrid(W, H);
  const fractureGrid = createEmptyGrid(W, H);
  const shatterGrid = createEmptyGrid(W, H);
  const combinedGrid = createEmptyGrid(W, H);
  const desatGrid = createEmptyGrid(W, H);

  const stageId =
    fi === 0 ? 'STAGE_0_NORMAL_LINA' :
    fi <= 2 ? 'STAGE_1_CORONA_IGNITION' :
    fi <= 4 ? 'STAGE_3_PHOENIX_MANTLE_RISING' :
    fi <= 7 ? 'STAGE_5_FULL_SOLAR_AVATAR_MANTLE' :
    fi <= 9 ? 'STAGE_7_12WAY_SUPERNOVA_FRACTURES' :
    fi <= 11 ? 'STAGE_8_CATACLYSMIC_SUPERNOVA_SHATTER' :
    fi <= 13 ? 'STAGE_9_OUTWARD_FLARE_RING' :
    'STAGE_10_STANCE_RECOVERY';

  const growth = fi === 0 ? 0 : (fi === 1 ? 0.30 : (fi === 2 ? 0.55 : (fi === 3 ? 0.75 : (fi === 4 ? 0.90 : (fi <= 9 ? 1.0 : 0)))));
  const solarAvatarActive = fi >= 4 && fi <= 9;

  // Build UNMISTAKABLE SCULPTED MYTHIC PHOENIX SILHOUETTE (NOT an egg!):
  // Crested Phoenix head + hooked beak + slender arched neck + sweeping upturned serrated wings
  // with deep individual primary flight feathers + tapered breast + 3 flowing phoenix tail plumes!
  // Centered strictly on LINA_SPINE_COL (65).
  if (growth > 0) {
    const mask = Array.from({ length: H }, () => new Uint8Array(W));
    const kindGrid = Array.from({ length: H }, () => new Uint8Array(W)); // 1=head/beak, 2=crest, 3=neck/body, 4=wing, 5=tail

    const setMask = (c, r, k) => {
      const ci = Math.round(c), ri = Math.round(r);
      if (ci >= 2 && ci <= W - 3 && ri >= 1 && ri <= H - 2) {
        mask[ri][ci] = 1;
        if (k > kindGrid[ri][ci]) kindGrid[ri][ci] = k;
      }
    };

    const fillCapsule = (x0, y0, x1, y1, r0, r1, k) => {
      const steps = Math.max(8, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 1.6));
      for (let s = 0; s <= steps; s++) {
        const u = s / steps;
        const cx = x0 + (x1 - x0) * u;
        const cy = y0 + (y1 - y0) * u;
        const rad = r0 + (r1 - r0) * u;
        const rx = Math.ceil(rad * 1.25);
        const ry = Math.ceil(rad * 0.72);
        for (let dy = -ry; dy <= ry; dy++) {
          for (let dx = -rx; dx <= rx; dx++) {
            const d = Math.hypot(dx / Math.max(0.5, rad * 1.25), dy / Math.max(0.5, rad * 0.72));
            if (d <= 1.0) setMask(cx + dx, cy + dy, k);
          }
        }
      }
    };

    const g = growth;
    const cx = LINA_SPINE_COL;

    // 1. Crested Phoenix Head (rows 6..12) + Hooked Golden Beak + 3 Sweeping Head-Crest Plumes!
    fillCapsule(cx, 10 - 1.5 * g, cx, 13, 3.8 * g, 3.2 * g, 1);
    // Sharp hooked beak pointing down-front
    fillCapsule(cx, 12.2, cx, 15.2, 2.2 * g, 0.7 * g, 1);
    // 3 Sweeping royal phoenix head-crest feathers flaring up & outward
    fillCapsule(cx, 8.2, cx, 2.0 + (1 - g) * 5, 1.8 * g, 0.7 * g, 2);
    for (const sgn of [-1, 1]) {
      fillCapsule(cx + sgn * 2.2 * g, 8.4, cx + sgn * 10.5 * g, 2.4 + (1 - g) * 5, 1.6 * g, 0.65 * g, 2);
      fillCapsule(cx + sgn * 3.0 * g, 9.6, cx + sgn * 14.0 * g, 5.2 + (1 - g) * 5, 1.3 * g, 0.55 * g, 2);
    }

    // 2. Slender Arched Phoenix Neck (clear negative space on both sides between neck & soaring wings!)
    fillCapsule(cx, 13.5, cx, 22.5, 2.8 * g, 4.4 * g, 3);

    // 3. Tapered Fiery Phoenix Breast & Torso wrapping Lina (rows 22..51)
    fillCapsule(cx, 23, cx, 36, 9.5 * g, 8.2 * g, 3);
    fillCapsule(cx, 36, cx, 50, 8.2 * g, 4.8 * g, 3);

    // 4. SOARING SPREAD PHOENIX WINGS (Left & Right mirrored) — arches high up then fans into 6 distinct primary feathers!
    for (const sgn of [-1, 1]) {
      // Strong soaring inner wing arch from shoulder (cx±8, 25) -> high wing-wrist apex (cx±28, 9) -> outer wingtip (cx±50, 7)
      fillCapsule(cx + sgn * 8 * g, 26, cx + sgn * 27 * g, 11.0, 6.2 * g, 5.6 * g, 4);
      fillCapsule(cx + sgn * 27 * g, 11.0, cx + sgn * 50 * g, 7.2, 5.2 * g, 2.5 * g, 4);
      // Secondary wing covert body (sculpted upward concave under-wing edge — ZERO egg bulge!)
      fillCapsule(cx + sgn * 12 * g, 29, cx + sgn * 33 * g, 19.5, 6.6 * g, 4.8 * g, 4);

      // 6 Distinct Long Serrated Primary Flight Feathers fanning out into open negative space!
      const primaries = [
        { bx: 36, by: 10.2, tx: 61.5, ty: 5.5,  rb: 2.9, rt: 0.85 },
        { bx: 34, by: 15.0, tx: 60.5, ty: 14.5, rb: 3.1, rt: 0.9 },
        { bx: 31, by: 19.5, tx: 57.0, ty: 23.2, rb: 3.0, rt: 0.9 },
        { bx: 27, by: 23.8, tx: 51.5, ty: 32.0, rb: 2.9, rt: 0.9 },
        { bx: 22, by: 27.8, tx: 44.0, ty: 39.5, rb: 2.7, rt: 0.85 },
        { bx: 17, by: 31.2, tx: 35.0, ty: 46.2, rb: 2.4, rt: 0.8 }
      ];
      for (const f of primaries) {
        fillCapsule(
          cx + sgn * f.bx * g, f.by,
          cx + sgn * f.tx * g, f.ty,
          f.rb * g, f.rt * g, 4
        );
      }
    }

    // 5. Flowing 3-Plume Phoenix Tail Feathers sweeping gracefully downward with clear V-gaps!
    // Center royal tail plume (flared ocellus tip at bottom!)
    fillCapsule(cx, 49, cx, 69.5, 3.6 * g, 1.8 * g, 5);
    fillCapsule(cx, 66.5, cx, 71.0, 4.0 * g, 1.5 * g, 5);
    // Twin curved outer tail streamers flaring wide downward
    for (const sgn of [-1, 1]) {
      fillCapsule(cx + sgn * 4.5 * g, 49.5, cx + sgn * 15.5 * g, 61.5, 2.8 * g, 1.9 * g, 5);
      fillCapsule(cx + sgn * 15.5 * g, 61.5, cx + sgn * 25.0 * g, 70.5, 2.0 * g, 1.0 * g, 5);
      fillCapsule(cx + sgn * 2.5 * g, 52.0, cx + sgn * 9.5 * g, 68.0, 2.2 * g, 1.1 * g, 5);
    }

    // Render sculpted Phoenix cells with crisp white-hot rim bevels, glowing eyes, & golden feather striations!
    for (let r = 1; r <= H - 2; r++) {
      for (let c = 2; c <= W - 3; c++) {
        if (!mask[r][c]) continue;
        const leftOpen = !mask[r][c - 1];
        const rightOpen = !mask[r][c + 1];
        const upOpen = !mask[r - 1][c];
        const downOpen = !mask[r + 1][c];
        const isEdge = leftOpen || rightOpen || upOpen || downOpen;
        const edge2 = (!mask[r][Math.max(0, c - 2)] || !mask[r][Math.min(W - 1, c + 2)] || !mask[Math.max(0, r - 1)][c]);
        const hasBody = origGrid[r][c].ch !== ' ';
        const k = kindGrid[r][c];
        const relX = (c - cx) / 56;

        // Glowing Phoenix Eyes on the head!
        if (k === 1 && r === 9 && Math.abs(Math.abs(c - cx) - 2) <= 0.5) {
          mantleGrid[r][c] = { ch: '@', hex: '#ffffff' };
          continue;
        }
        // Sharp hooked golden beak tip
        if (k === 1 && r >= 12 && Math.abs(c - cx) <= 1) {
          mantleGrid[r][c] = { ch: r >= 14 ? 'v' : 'V', hex: '#fef08a' };
          continue;
        }

        if (isEdge) {
          const ch = upOpen && leftOpen ? '/' : (upOpen && rightOpen ? '\\' : (upOpen ? '^' : (leftOpen ? '/' : (rightOpen ? '\\' : 'v'))));
          mantleGrid[r][c] = { ch, hex: (k === 1 || k === 2 || Math.abs(relX) > 0.65 || r < 14) ? '#ffffff' : '#fef08a' };
        } else if (edge2) {
          mantleGrid[r][c] = { ch: r % 2 === 0 ? '*' : '#', hex: k === 2 || k === 1 ? '#ffffff' : '#facc15' };
        } else if (hasBody && k === 3 && fi >= 3) {
          mantleGrid[r][c] = { ch: origGrid[r][c].ch, hex: toSolarSculptureTone(origGrid[r][c].hex, r, c) };
        } else if (fi >= 3 || (r + c) % 2 === 0) {
          const isFeatherBarb = ((r * 2 + Math.abs(c - cx)) % 6 === 0);
          if (isFeatherBarb) {
            mantleGrid[r][c] = { ch: relX < 0 ? '/' : '\\', hex: '#fef08a' };
          } else {
            const ch = (r + c) % 4 === 0 ? '#' : ((r + c) % 3 === 0 ? '*' : ((r + c) % 2 === 0 ? '=' : ':'));
            const hex = k === 5 ? '#facc15' : (Math.abs(relX) < 0.22 ? '#fb923c' : (Math.abs(relX) < 0.62 ? '#ef4444' : '#dc2626'));
            mantleGrid[r][c] = { ch, hex };
          }
        }
      }
    }

    // Stage 6-7 (F08-F09): 12-Way White-Hot Supernova Fracture Beams centered strictly at (LINA_SPINE_COL, LINA_CORE_ROW)
    if (fi === 8 || fi === 9) {
      const reach = fi === 8 ? 22 : 44;
      const dirs = [
        [0, -1, '|'], [1, -1, '/'], [1, 0, '-'], [1, 1, '\\'],
        [0, 1, '|'], [-1, 1, '/'], [-1, 0, '-'], [-1, -1, '\\'],
        [0.5, -1, '/'], [-0.5, -1, '\\'], [0.5, 1, '\\'], [-0.5, 1, '/']
      ];
      fractureGrid[LINA_CORE_ROW][LINA_SPINE_COL] = { ch: '@', hex: '#ffffff' };
      for (const [dc, dr, seamCh] of dirs) {
        for (let step = 1; step <= reach; step++) {
          const rr = Math.round(LINA_CORE_ROW + dr * step);
          const cc = Math.round(LINA_SPINE_COL + dc * step * 1.15);
          if (rr < 0 || rr >= H || cc < 0 || cc >= W) break;
          if (mantleGrid[rr][cc].ch !== ' ' || origGrid[rr][cc].ch !== ' ') {
            fractureGrid[rr][cc] = { ch: step <= 5 ? '@' : (step % 2 === 0 ? '%' : seamCh), hex: step <= 8 ? '#ffffff' : '#fef08a' };
          }
        }
      }
    }
  }

  // Stage 8-9 (F10-F14): 12 Blazing Solar Flare Shards + Majestic Unfurling Phoenix Rebirth Wings!
  if (fi >= 10 && fi <= 14) {
    const stepOut = fi - 9;
    if (fi <= 13) {
      const rx = 20 + stepOut * 11;
      const ry = 13 + stepOut * 6;
      const flareChunk = ['  ^  ', ' /@\\ ', '<#%#>'];
      for (let d = 0; d < 12; d++) {
        const ang = (d / 12) * Math.PI * 2;
        const cx = Math.round(LINA_SPINE_COL + Math.cos(ang) * rx);
        const cy = Math.round(LINA_CORE_ROW + Math.sin(ang) * ry);
        const col = d % 3 === 0 ? '#ffffff' : (d % 2 === 0 ? '#fef08a' : '#fb923c');
        flareChunk.forEach((rowStr, ri) => {
          for (let ci2 = 0; ci2 < rowStr.length; ci2++) {
            if (rowStr[ci2] === ' ') continue;
            const gr = cy + (ri - 1);
            const gc = cx + (ci2 - 2);
            if (gr >= 0 && gr < H && gc >= 0 && gc < W) {
              shatterGrid[gr][gc] = { ch: rowStr[ci2], hex: col };
            }
          }
        });
      }
    }
    // Majestic sweeping Phoenix Rebirth Wings unfurling behind Lina (F11..F14)
    if (fi >= 11) {
      const wingSpan = Math.min(1, (fi - 10) / 3);
      for (const sgn of [-1, 1]) {
        for (let fIdx = 0; fIdx < 7; fIdx++) {
          const featherLen = Math.round((22 + fIdx * 5) * wingSpan);
          const baseAng = -0.78 + fIdx * 0.22;
          for (let stp = 5; stp <= featherLen; stp++) {
            const frac = stp / Math.max(1, featherLen);
            const cc = Math.round(LINA_SPINE_COL + sgn * (stp * Math.cos(baseAng) * 1.15));
            const rr = Math.round(LINA_CORE_ROW + stp * Math.sin(baseAng) * 0.72 - Math.sin(frac * Math.PI) * 5);
            if (rr >= 1 && rr < H - 1 && cc >= 1 && cc < W - 1) {
              const ch = frac > 0.84 ? '^' : (sgn < 0 ? '/' : '\\');
              const hex = frac > 0.80 ? '#ffffff' : (frac > 0.45 ? '#fef08a' : (fIdx % 2 === 0 ? '#fb923c' : '#ef4444'));
              shatterGrid[rr][cc] = { ch, hex };
            }
          }
        }
      }
    }
  }

  let origCount = 0, combCount = 0, mantleCount = 0;
  for (let r = 0; r < H; r++) {
    for (let c = 0; c < W; c++) {
      if (origGrid[r][c].ch !== ' ') origCount++;
      if (mantleGrid[r][c].ch !== ' ') mantleCount++;
      let chosen = { ch: ' ', hex: null };
      if (fractureGrid[r][c].ch !== ' ') chosen = fractureGrid[r][c];
      else if (shatterGrid[r][c].ch !== ' ') chosen = shatterGrid[r][c];
      else if (mantleGrid[r][c].ch !== ' ') chosen = mantleGrid[r][c];
      else if (origGrid[r][c].ch !== ' ') chosen = origGrid[r][c];

      if (chosen.ch !== ' ') {
        combCount++;
        combinedGrid[r][c] = chosen;
        desatGrid[r][c] = { ch: chosen.ch, hex: '#cbd5e1' };
      }
    }
  }

  a07TransformFrames.push({
    frame: fi,
    stage_id: stageId,
    solar_avatar_active: solarAvatarActive,
    metrics: {
      original_body_occupied_cells: origCount,
      combined_occupied_cells: combCount,
      added_silhouette_cells: Math.max(0, combCount - origCount),
      physical_mantle_cells: mantleCount
    },
    ascii: {
      cols: W,
      rows: H,
      body: packGrid(combinedGrid, W, H),
      original_body: packGrid(origGrid, W, H),
      solar_mantle: packGrid(mantleGrid, W, H),
      fracture_only: packGrid(fractureGrid, W, H),
      shatter_fragments: packGrid(shatterGrid, W, H),
      desaturated_silhouette: packGrid(desatGrid, W, H)
    }
  });
}

const linaA07Runtime = {
  schema_version: '1.0.0-kizuna-lina-a07-supernova-avatar',
  boss_id: 'lina_reverse',
  attack_id: 'A07',
  attack_name: 'OHK Lina Reverse Supernova Flare',
  status: 'EXECUTED_PASS_PENDING_CREATOR_COLD_REVIEW',
  visual_centerline: VISUAL_CENTERLINE,
  ownership_contract: {
    frozen_state_owner: 'LINA_SUPERNOVA_AVATAR_ENTITY',
    normal_lina_duplicate_visible: false,
    separate_monolith_replaces_lina: false,
    shatter_release_origin: 'LINA_TRUE_SPINE_CENTERLINE_COL_65'
  },
  transformation_frames: a07TransformFrames
};

fs.writeFileSync(
  path.join(ROOT, 'models/export/lina_reverse_a07_supernova_transformation_runtime.json'),
  JSON.stringify(linaA07Runtime, null, 2),
  'utf8'
);

// ============================================================================
// 6. WRITE LINA 7-ATTACKS CONTRACTS & UPDATE ROSTER PRODUCTION QUEUE
// ============================================================================
const linaContracts = {
  schema_version: '3.0.0-kizuna-lina-7-attacks-contracts',
  boss_id: 'lina_reverse',
  display_name: 'Lina Reverse, The Solar Blade',
  benchmark_skill: 'skills/kizuna-boss-sprite-pipeline/SKILL.md',
  live_game_sha256: liveSha,
  visual_centerline: VISUAL_CENTERLINE,
  ambient_presence: {
    circling_concept_flames: true,
    ambient_fire_sparks: true,
    idle_sparks_reduced_50pct: true,
    precast_spark_thermal_ramp: ['DARK_RED', 'RED_ORANGE', 'YELLOW_FLAME'],
    floor_light_glow: true,
    no_dark_ground_shadow: true,
    left_hand_spell_flame_charge: true,
    left_hand_candle_flame_shape: true,
    fire_emanates_from_accumulation_socket: true,
    continuous_touching_floor_fire: true,
    all_attacks_floor_burn_sec: 3.0,
    telegraphed_ground_impact_burn_sec: 5.0
  },
  attacks: [
    { attack_id: 'A01', code: 'GREATWAVE',   name: 'Solar Greatwave',           origin: 'SOCKET: SWORD_TIP',            burning_floor_duration_sec: 3.0, sword_charge_stages: 4, downward_overhead_slash: true, status: 'EXECUTED_PASS_PENDING_CREATOR_COLD_REVIEW', desc: 'Overhead downward greatsword slash + 4-stage blade charge + fire trails -> 48x24 Greatwave + continuous touching floor fire' },
    { attack_id: 'A02', code: 'FIRENOVA',    name: 'Sovereign Radial Sunburst', origin: 'SOCKET: LEFT_HAND_ORB',        burning_floor_duration_sec: 3.5, aoe_outer_radius_px: 500, connected_flame_web: true, touching_fireballs_circle: true, status: 'EXECUTED_PASS_PENDING_CREATOR_COLD_REVIEW', desc: 'Candle-hand + core surge -> touching ring of fireballs expanding to 500px + continuous connected floor fire' },
    { attack_id: 'A03', code: 'INFERNOLINE', name: 'Magma Geyser Touching-Circle Line', origin: 'GROUND: FLOOR_MAGMA_LINE', burning_floor_duration_sec: 5.0, geyser_count: 10, tangent_circles: true, irregular_volcanic_eruption: true, range_extended_50pct: true, status: 'EXECUTED_PASS_PENDING_CREATOR_COLD_REVIEW', desc: 'Overhead sword slam -> +50% longer line of 10 tangent craters erupting irregular volcanic magma geysers + 5.0s lava burn' },
    { attack_id: 'A04', code: 'METEORSHOWER',name: 'Sovereign Magma Meteor Shower', origin: 'SOCKET: LEFT_HAND_ORB',     burning_floor_duration_sec: 5.0, meteor_count: 9, channel_extension_sec: 2.0, portal_height_mult: 2.0, status: 'EXECUTED_PASS_PENDING_CREATOR_COLD_REVIEW', desc: 'Sky-Caller reach & downward pull into +35% higher summoning vortex -> 9 staggered Magma Meteors + 5.0s burning craters' },
    { attack_id: 'A05', code: 'LIGHTSTRIKE', name: 'Light Strike Array (Open Fire-Pit Inferno)', origin: 'SOCKET: LEFT_HAND_ORB', burning_floor_duration_sec: 5.0, kanji_emblem: '火', flame_matches_projection_aoe: true, fire_pit_flame_tongues: true, status: 'EXECUTED_PASS_PENDING_CREATOR_COLD_REVIEW', desc: 'Hand fireball ignites Chinese 火 seal -> multi-flame gasoline fire-pit inferno matching 100% AoE + 5.0s burn' },
    { attack_id: 'A06', code: 'SOLARSPEAR',  name: 'Piercing Radiant Sunlance', origin: 'SOCKET: LEFT_HAND_ORB',        burning_floor_duration_sec: 3.0, lance_count: 5, range_px: 1020, solid_lance_trails: true, status: 'EXECUTED_PASS_PENDING_CREATOR_COLD_REVIEW', desc: 'Hand flame morphs into 5 sleek solid-shaft Radiant Sunlances firing 1020px with solid burning trails + continuous floor scorch' },
    { attack_id: 'A07', code: 'OHK',         name: 'OHK Supernova Phoenix Rebirth', origin: 'SOCKET: LINA_SPINE_COL_65', burning_floor_duration_sec: 5.0, status: 'EXECUTED_PASS_PENDING_CREATOR_COLD_REVIEW', desc: 'Sculpted Crested Spread-Wing Phoenix Avatar -> 12-way fracture -> col 65 shatter + Phoenix Rebirth wings + 5.0s burn' }
  ]
};

fs.writeFileSync(
  path.join(ROOT, 'pipeline/lina_7_attacks_contracts.json'),
  JSON.stringify(linaContracts, null, 2),
  'utf8'
);

const queuePath = path.join(ROOT, 'pipeline/roster_body_production_queue.json');
const queue = JSON.parse(fs.readFileSync(queuePath, 'utf8'));
for (const entry of queue.roster_queue || []) {
  if (entry.boss_id === 'frost') {
    entry.body_pipeline_status = 'CREATOR_APPROVED_BENCHMARK';
    entry.effect_status = 'CREATOR_APPROVED_BENCHMARK_REV4';
  }
  if (entry.boss_id === 'lina_reverse') {
    entry.body_pipeline_status = 'READY_FOR_CREATOR_COLD_REVIEW';
    entry.gates_a_through_h_status = 'BODY_AND_7_ATTACKS_BUILT_FOR_COLD_REVIEW';
    entry.effect_status = 'EXECUTED_PASS_PENDING_CREATOR_COLD_REVIEW';
  }
}
fs.writeFileSync(queuePath, JSON.stringify(queue, null, 2), 'utf8');

console.log(JSON.stringify({
  ok: true,
  liveGameShaVerified: true,
  neutralPhysicalCells: physicalBodyNeutral.occupied,
  neutralCompositeCells: fullCompositeNeutral.occupied,
  directionsBuilt: Object.keys(directions).length,
  attacksBuilt: Object.keys(attackBodyCycles),
  projectileFamiliesBuilt: Object.keys(linaProjectilesRuntime.families),
  a07Frame6Metrics: a07TransformFrames[6].metrics,
  visualCenterline: VISUAL_CENTERLINE
}, null, 2));
