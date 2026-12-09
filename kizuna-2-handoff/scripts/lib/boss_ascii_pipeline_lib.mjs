/**
 * KIZUNA — True 3D Volumetric 2.5D Motion-Capture, Multi-Segment Part Disassembly
 * & Detail-Styled Sculptural ASCII Pipeline Library
 *
 * Powers Lina Reverse and all Batch-1+ bosses (Isoka, Ronin, Captain Brinebeard,
 * The Grand Conductor, Queen Vespa) with:
 *   1. Fine-grained manipulable 3D part objects (`part_objects`, 26-35 distinct named
 *      anatomical, hair, garment, wing, abdomen, limb, and weapon sub-part objects per boss).
 *   2. Multi-segment articulated hair chains (HAIR_CROWN, HAIR_BANGS_L, HAIR_BANGS_R,
 *      HAIR_STREAM_ROOT, HAIR_STREAM_MID, HAIR_STREAM_TIP) with progressive whip-lag kinematics.
 *   3. True 3D volumetric voxel shells (front shell + back shell + 4 interior Z-slices),
 *      16° elevated 2.5D orthographic camera turnaround across all 8 compass headings,
 *      Z-buffered occlusion, and Detail-Styled 3D Sculptural 3x3 micro-relief + normal lighting.
 *
 * Strictly preserves KIZUNA_Complete_Edition.html untouched.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

export const ROOT = process.cwd();
export const EXPECTED_LIVE_GAME_SHA = '88a9c5ef86016f180b398f81421d39eb80fa1170cdea1c78709dd445c5d37d7d';

export function sha256File(relPath) {
  return crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, relPath))).digest('hex');
}

export function assertLiveGameUntouched() {
  const actual = sha256File('KIZUNA_Complete_Edition.html');
  if (actual !== EXPECTED_LIVE_GAME_SHA) {
    throw new Error(`CRITICAL: KIZUNA_Complete_Edition.html modified! Got ${actual}`);
  }
}

export function hexToRgb(hex) {
  if (!hex || typeof hex !== 'string' || hex[0] !== '#') return [180, 190, 210];
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function rgbToHex(r, g, b) {
  return (
    '#' +
    [r, g, b]
      .map((v) => Math.max(0, Math.min(255, Math.round(v / 16) * 16)).toString(16).padStart(2, '0'))
      .join('')
  );
}

export function rgbToHsv(r, g, b) {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b),
    min = Math.min(r, g, b),
    d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
    else if (max === g) h = ((b - r) / d + 2) * 60;
    else h = ((r - g) / d + 4) * 60;
  }
  return { h, s: max === 0 ? 0 : d / max, v: max };
}

export function brightenColorMinLum(hex, minLum = 78, tintHexOrRgb = null, tintMix = 0.14) {
  let [r, g, b] = hexToRgb(hex);
  if (tintHexOrRgb) {
    const tRgb = typeof tintHexOrRgb === 'string' ? hexToRgb(tintHexOrRgb) : tintHexOrRgb;
    const m = Math.max(0, Math.min(0.6, tintMix));
    r = Math.round(r * (1 - m) + (tRgb[0] || 0) * m);
    g = Math.round(g * (1 - m) + (tRgb[1] || 0) * m);
    b = Math.round(b * (1 - m) + (tRgb[2] || 0) * m);
  }
  const targetMin = minLum <= 1.0 ? minLum * 255 : minLum;
  const lum = 0.299 * r + 0.587 * g + 0.114 * b;
  if (lum < targetMin) {
    const boost = targetMin - lum;
    r = Math.min(255, Math.round(r + boost * 0.95));
    g = Math.min(255, Math.round(g + boost * 0.95));
    b = Math.min(255, Math.round(b + boost * 0.95));
  }
  return rgbToHex(r, g, b);
}

export function ptInPoly(x, y, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0],
      yi = poly[i][1];
    const xj = poly[j][0],
      yj = poly[j][1];
    const intersect =
      yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

export function distToSeg(px, py, ax, ay, bx, by) {
  const dx = bx - ax,
    dy = by - ay;
  const l2 = dx * dx + dy * dy;
  if (l2 === 0) return Math.hypot(px - ax, py - ay);
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l2));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

export function loadSourceGrid(relPath) {
  const raw = JSON.parse(fs.readFileSync(path.join(ROOT, relPath), 'utf8'));
  const w = raw.w || 128;
  const h = raw.h || 74;
  const g = raw.g;
  const c = raw.c;
  return { w, h, g, c };
}

export function packGrid(grid, cols, rows, fallbackHex = '#cbd5e1') {
  const p = [];
  const pMap = new Map();
  let g = '';
  const ci = [];
  let occupied = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cell = grid[r][c];
      if (!cell || !cell.ch || cell.ch === ' ') {
        g += ' ';
      } else {
        occupied++;
        g += cell.ch[0];
        const hex = (cell.hex || fallbackHex).toLowerCase();
        let idx = pMap.get(hex);
        if (idx === undefined) {
          idx = p.length;
          pMap.set(hex, idx);
          p.push(hex);
        }
        ci.push(idx);
      }
    }
  }
  return { cols, rows, g, p, ci, occupied };
}

export function packTextLines(lines, colorMapper, fallbackHex = '#e2e8f0') {
  const rows = lines.length;
  const cols = Math.max(...lines.map((l) => l.length));
  const padded = lines.map((l) => l.padEnd(cols, ' '));
  const p = [];
  const pMap = new Map();
  const ci = [];
  let g = '';
  let occupied = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const ch = padded[r][c];
      if (!ch || ch === ' ') {
        g += ' ';
      } else {
        occupied++;
        g += ch;
        const hex = (colorMapper(ch, r, c, cols, rows) || fallbackHex).toLowerCase();
        let idx = pMap.get(hex);
        if (idx === undefined) {
          idx = p.length;
          pMap.set(hex, idx);
          p.push(hex);
        }
        ci.push(idx);
      }
    }
  }
  return { cols, rows, g, p, ci, occupied };
}

export function mirrorGlyph(ch) {
  const map = {
    '/': '\\',
    '\\': '/',
    '<': '>',
    '>': '<',
    '(': ')',
    ')': '(',
    '[': ']',
    ']': '[',
    '{': '}',
    '}': '{'
  };
  return map[ch] || ch;
}

export function rotPt(px, py, cx, cy, rad) {
  if (!rad) return [px, py];
  const dx = px - cx,
    dy = py - cy;
  const cs = Math.cos(rad),
    sn = Math.sin(rad);
  return [cx + dx * cs - dy * sn, cy + dx * sn + dy * cs];
}

/**
 * 3D rotation around an arbitrary 3D pivot (cx, cy, cz) by Euler angles (pitchX, yawY, rollZ).
 * Screen space convention:
 *   +X = viewer right (col)
 *   +Y = viewer down (row)
 *   +Z = toward viewer (out of screen)
 */
export function rotPt3D(px, py, pz, cx, cy, cz, pitchX = 0, yawY = 0, rollZ = 0) {
  let x = px - cx;
  let y = py - cy;
  let z = pz - cz;

  if (rollZ) {
    const c = Math.cos(rollZ),
      s = Math.sin(rollZ);
    const nx = x * c - y * s;
    const ny = x * s + y * c;
    x = nx;
    y = ny;
  }
  if (pitchX) {
    const c = Math.cos(pitchX),
      s = Math.sin(pitchX);
    const ny = y * c - z * s;
    const nz = y * s + z * c;
    y = ny;
    z = nz;
  }
  if (yawY) {
    const c = Math.cos(yawY),
      s = Math.sin(yawY);
    const nx = x * c + z * s;
    const nz = -x * s + z * c;
    x = nx;
    z = nz;
  }
  return [cx + x, cy + y, cz + z];
}

export function rotVec3D(nx, ny, nz, pitchX = 0, yawY = 0, rollZ = 0) {
  let x = nx,
    y = ny,
    z = nz;
  if (rollZ) {
    const c = Math.cos(rollZ),
      s = Math.sin(rollZ);
    const rx = x * c - y * s;
    const ry = x * s + y * c;
    x = rx;
    y = ry;
  }
  if (pitchX) {
    const c = Math.cos(pitchX),
      s = Math.sin(pitchX);
    const ry = y * c - z * s;
    const rz = y * s + z * c;
    y = ry;
    z = rz;
  }
  if (yawY) {
    const c = Math.cos(yawY),
      s = Math.sin(yawY);
    const rx = x * c + z * s;
    const rz = -x * s + z * c;
    x = rx;
    z = rz;
  }
  return [x, y, z];
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function interpolateKeyframes(keyframes, fi, keys) {
  let k0 = keyframes[0],
    k1 = keyframes[keyframes.length - 1];
  for (let i = 0; i < keyframes.length - 1; i++) {
    if (fi >= keyframes[i].f && fi <= keyframes[i + 1].f) {
      k0 = keyframes[i];
      k1 = keyframes[i + 1];
      break;
    }
  }
  const t = Math.max(0, Math.min(1, (fi - k0.f) / Math.max(1, k1.f - k0.f)));
  const out = {};
  for (const k of keys) out[k] = lerp(k0[k] || 0, k1[k] || 0, t);
  for (const k of Object.keys(k0)) {
    if (!keys.includes(k) && k !== 'f') {
      out[k] = t < 0.5 ? k0[k] : k1[k] !== undefined ? k1[k] : k0[k];
    }
  }
  for (const k of Object.keys(k1)) {
    if (!keys.includes(k) && k !== 'f' && out[k] === undefined) {
      out[k] = k1[k];
    }
  }
  return out;
}

/**
 * True 3D / 2.5D 8-Direction Camera Turnaround Specs (matching Frost & Moonhowl 16° ortho camera):
 *   S  = 0° (front)
 *   SE = +45° (front-right 3/4)
 *   E  = +90° (right side profile)
 *   NE = +135° (rear-right 3/4)
 *   N  = 180° (rear)
 *   NW = -135° (rear-left 3/4)
 *   W  = -90° (left side profile)
 *   SW = -45° (front-left 3/4)
 */
export const COMPASS_DIR_SPECS = {
  S:  { dirCode: 'S',  yawRad: 0.0,              elevRad: 0.27925, flipX: false, squeezeX: 1.00, rearView: false, yawShiftX: 0.0,  yawBiasRot: 0.00 },
  SE: { dirCode: 'SE', yawRad: Math.PI * 0.24,   elevRad: 0.27925, flipX: false, squeezeX: 0.88, rearView: false, yawShiftX: 2.2,  yawBiasRot: 0.00 },
  E:  { dirCode: 'E',  yawRad: Math.PI * 0.44,   elevRad: 0.27925, flipX: false, squeezeX: 0.68, rearView: false, yawShiftX: 4.4,  yawBiasRot: 0.00 },
  NE: { dirCode: 'NE', yawRad: Math.PI * 0.76,   elevRad: 0.27925, flipX: false, squeezeX: 0.84, rearView: true,  yawShiftX: 2.6,  yawBiasRot: 0.00 },
  N:  { dirCode: 'N',  yawRad: Math.PI,          elevRad: 0.27925, flipX: false, squeezeX: 0.98, rearView: true,  yawShiftX: 0.0,  yawBiasRot: 0.00 },
  NW: { dirCode: 'NW', yawRad: -Math.PI * 0.76,  elevRad: 0.27925, flipX: true,  squeezeX: 0.84, rearView: true,  yawShiftX: -2.6, yawBiasRot: 0.00 },
  W:  { dirCode: 'W',  yawRad: -Math.PI * 0.44,  elevRad: 0.27925, flipX: true,  squeezeX: 0.68, rearView: false, yawShiftX: -4.4, yawBiasRot: 0.00 },
  SW: { dirCode: 'SW', yawRad: -Math.PI * 0.24,  elevRad: 0.27925, flipX: true,  squeezeX: 0.88, rearView: false, yawShiftX: -2.2, yawBiasRot: 0.00 }
};

export function createEmptyGrid(cols = 128, rows = 74) {
  return Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => ({ ch: ' ', hex: null }))
  );
}

export function drawOverlayStamp(grid, cx, cy, lines, colorFn, cols = 128, rows = 74, sp = null) {
  const yaw = sp ? (sp.yawRad || 0) : 0;
  const isLeft = yaw < -0.1;
  const isNorth = Math.cos(yaw) < -0.75 && Math.abs(Math.sin(yaw)) < 0.35;
  const isSouth = Math.cos(yaw) > 0.75 && Math.abs(Math.sin(yaw)) < 0.35;
  const orientedLines = lines.map((line) => {
    if (isLeft) {
      return line
        .split('')
        .reverse()
        .map((c) => mirrorGlyph(c))
        .join('');
    }
    if (isSouth || isNorth) {
      return line.replace(/>/g, isSouth ? 'v' : '^');
    }
    return line;
  });
  const oh = orientedLines.length;
  const ow = Math.max(...orientedLines.map((l) => l.length));
  const ox = Math.round(cx - ow / 2);
  const oy = Math.round(cy - oh / 2);
  for (let r = 0; r < oh; r++) {
    for (let c = 0; c < orientedLines[r].length; c++) {
      const ch = orientedLines[r][c];
      if (!ch || ch === ' ') continue;
      const gx = ox + c,
        gy = oy + r;
      if (gx >= 0 && gx < cols && gy >= 0 && gy < rows) {
        grid[gy][gx] = { ch, hex: colorFn(ch, r, c) };
      }
    }
  }
}

// Per-boss elemental rim & focal energy core themes (matching build_pure_ascii_128_registry.mjs)
export const BOSS_SCULPT_THEMES = {
  lina:         { rimHex: '#ff9d3b', coreHex: '#fff3a8', tint: [255, 130, 50] },
  lina_reverse: { rimHex: '#ff9d3b', coreHex: '#fff3a8', tint: [255, 130, 50] },
  isoka:        { rimHex: '#ff5c8a', coreHex: '#ffd1e0', tint: [255, 92, 138] },
  ronin:        { rimHex: '#5ce1ff', coreHex: '#ffe8a3', tint: [110, 210, 255] },
  brinebeard:   { rimHex: '#38d3e8', coreHex: '#c8f8ff', tint: [56, 211, 232] },
  conductor:    { rimHex: '#ffd147', coreHex: '#fff5b8', tint: [255, 210, 72] },
  vespa:        { rimHex: '#ffb72b', coreHex: '#ffefb0', tint: [255, 183, 43] }
};

// 3D volumetric depth (baseZ, cylindrical thicknessZ, and vertical flare slopeZ) per motion-capture piece & sub-object
export const MOCAP_PIECE_3D_SPECS = {
  WINGS_BACK:       { baseZ: -6.8, thickZ: 3.4, slopeZ: -0.18, isRearPiece: true },
  FOREWING_R:       { baseZ: -6.4, thickZ: 3.5, slopeZ: -0.16, isRearPiece: true },
  FOREWING_L:       { baseZ: -6.4, thickZ: 3.5, slopeZ: -0.16, isRearPiece: true },
  HINDWING_R:       { baseZ: -7.2, thickZ: 3.2, slopeZ: -0.20, isRearPiece: true },
  HINDWING_L:       { baseZ: -7.2, thickZ: 3.2, slopeZ: -0.20, isRearPiece: true },
  CAPE:             { baseZ: -5.2, thickZ: 4.4, slopeZ: -0.22, isRearPiece: true },
  CAPE_UPPER_R:     { baseZ: -4.8, thickZ: 4.2, slopeZ: -0.18, isRearPiece: true },
  CAPE_UPPER_L:     { baseZ: -4.8, thickZ: 4.2, slopeZ: -0.18, isRearPiece: true },
  CAPE_LOWER_R:     { baseZ: -5.6, thickZ: 4.5, slopeZ: -0.25, isRearPiece: true },
  CAPE_LOWER_L:     { baseZ: -5.6, thickZ: 4.5, slopeZ: -0.25, isRearPiece: true },
  TAIL:             { baseZ: -5.0, thickZ: 4.0, slopeZ: -0.20, isRearPiece: true },
  ABDOMEN:          { baseZ: -4.6, thickZ: 5.2, slopeZ: -0.22, isRearPiece: true },
  ABDOMEN_SEG_1:    { baseZ: -3.8, thickZ: 5.0, slopeZ: -0.14, isRearPiece: true },
  ABDOMEN_SEG_2:    { baseZ: -4.8, thickZ: 5.4, slopeZ: -0.22, isRearPiece: true },
  ABDOMEN_SEG_3:    { baseZ: -5.8, thickZ: 4.6, slopeZ: -0.28, isRearPiece: true },
  HAIR_REAR:        { baseZ: -4.2, thickZ: 4.4, slopeZ: -0.24, isRearPiece: true },
  HAIR_STREAM_ROOT: { baseZ: -3.4, thickZ: 4.4, slopeZ: -0.16, isRearPiece: true },
  HAIR_STREAM_MID:  { baseZ: -4.4, thickZ: 4.2, slopeZ: -0.24, isRearPiece: true },
  HAIR_STREAM_TIP:  { baseZ: -5.4, thickZ: 3.8, slopeZ: -0.32, isRearPiece: true },
  SKIRT:            { baseZ: -2.8, thickZ: 4.6, slopeZ: -0.16, isRearPiece: false },
  SKIRT_CENTER_TAB: { baseZ:  1.8, thickZ: 3.8, slopeZ:  0.08, isRearPiece: false },
  SKIRT_PANEL_R:    { baseZ: -2.4, thickZ: 4.6, slopeZ: -0.14, isRearPiece: false },
  SKIRT_PANEL_L:    { baseZ: -2.4, thickZ: 4.6, slopeZ: -0.14, isRearPiece: false },
  SKIRT_HEM_TRIM:   { baseZ: -3.2, thickZ: 4.4, slopeZ: -0.20, isRearPiece: false },
  PELVIS:           { baseZ:  0.0, thickZ: 5.4, slopeZ:  0.00, isRearPiece: false },
  BELT_SASH:        { baseZ:  1.4, thickZ: 5.6, slopeZ:  0.04, isRearPiece: false },
  TORSO:            { baseZ:  1.2, thickZ: 6.2, slopeZ: -0.06, isRearPiece: false },
  CHEST_UPPER:      { baseZ:  1.6, thickZ: 6.4, slopeZ: -0.04, isRearPiece: false },
  WAIST_CORSET:     { baseZ:  0.8, thickZ: 5.6, slopeZ:  0.00, isRearPiece: false },
  PAULDRON_R:       { baseZ:  1.8, thickZ: 4.8, slopeZ:  0.02, isRearPiece: false },
  PAULDRON_L:       { baseZ:  1.8, thickZ: 4.8, slopeZ:  0.02, isRearPiece: false },
  COLLAR_WING_R:    { baseZ:  0.8, thickZ: 4.2, slopeZ: -0.08, isRearPiece: false },
  COLLAR_WING_L:    { baseZ:  0.8, thickZ: 4.2, slopeZ: -0.08, isRearPiece: false },
  LEG_L:            { baseZ: -2.4, thickZ: 4.2, slopeZ: -0.05, isRearPiece: false },
  THIGH_L:          { baseZ: -2.0, thickZ: 4.4, slopeZ: -0.04, isRearPiece: false },
  SHIN_L:           { baseZ: -2.6, thickZ: 4.0, slopeZ: -0.06, isRearPiece: false },
  FOOT_L:           { baseZ: -1.6, thickZ: 4.6, slopeZ:  0.15, isRearPiece: false },
  LEG_R:            { baseZ:  2.4, thickZ: 4.2, slopeZ:  0.06, isRearPiece: false },
  THIGH_R:          { baseZ:  2.0, thickZ: 4.4, slopeZ:  0.04, isRearPiece: false },
  SHIN_R:           { baseZ:  2.6, thickZ: 4.0, slopeZ:  0.08, isRearPiece: false },
  FOOT_R:           { baseZ:  3.8, thickZ: 4.8, slopeZ:  0.22, isRearPiece: false },
  HEAD:             { baseZ:  2.0, thickZ: 5.2, slopeZ:  0.04, isRearPiece: false },
  FACE_CORE:        { baseZ:  2.4, thickZ: 5.2, slopeZ:  0.06, isRearPiece: false },
  NECK_COLLAR:      { baseZ:  1.2, thickZ: 4.6, slopeZ:  0.00, isRearPiece: false },
  HAIR_FRONT:       { baseZ:  2.8, thickZ: 4.6, slopeZ:  0.00, isRearPiece: false },
  HAIR_CROWN:       { baseZ:  2.4, thickZ: 5.0, slopeZ: -0.04, isRearPiece: false },
  HAIR_BANGS_R:     { baseZ:  3.2, thickZ: 4.2, slopeZ:  0.08, isRearPiece: false },
  HAIR_BANGS_L:     { baseZ:  3.2, thickZ: 4.2, slopeZ:  0.08, isRearPiece: false },
  HAT_CROWN:        { baseZ:  2.2, thickZ: 5.2, slopeZ: -0.05, isRearPiece: false },
  HAT_BRIM_R:       { baseZ:  2.6, thickZ: 4.4, slopeZ:  0.06, isRearPiece: false },
  HAT_BRIM_L:       { baseZ:  2.6, thickZ: 4.4, slopeZ:  0.06, isRearPiece: false },
  MUSTACHE_WING_R:  { baseZ:  3.4, thickZ: 4.0, slopeZ:  0.10, isRearPiece: false },
  MUSTACHE_WING_L:  { baseZ:  3.4, thickZ: 4.0, slopeZ:  0.10, isRearPiece: false },
  ARM_L:            { baseZ: -1.4, thickZ: 4.0, slopeZ:  0.06, isRearPiece: false },
  FOREARM_L:        { baseZ:  1.2, thickZ: 3.8, slopeZ:  0.12, isRearPiece: false },
  HAND_L:           { baseZ:  3.0, thickZ: 3.5, slopeZ:  0.14, isRearPiece: false },
  WEAPON_L:         { baseZ:  4.6, thickZ: 3.2, slopeZ:  0.16, isRearPiece: false },
  ARM_R:            { baseZ:  2.4, thickZ: 4.2, slopeZ:  0.08, isRearPiece: false },
  FOREARM_R:        { baseZ:  4.6, thickZ: 3.9, slopeZ:  0.14, isRearPiece: false },
  HAND_R:           { baseZ:  6.4, thickZ: 3.6, slopeZ:  0.16, isRearPiece: false },
  WEAPON_R:         { baseZ:  8.2, thickZ: 3.2, slopeZ:  0.18, isRearPiece: false }
};

const SCULPT_GLYPH_RAMP = ['.', ':', ';', '-', '=', '+', '*', '%', '#', '@'];

/**
 * Applies the Detail-Styled 3D Sculptural Render Pass to a Z-buffered 128x74 frame:
 *   1. Outside-in BFS true outer silhouette rim detection.
 *   2. 3x3 local micro-relief sharpening (carves armor seams, ribs, facial features, muscle contours).
 *   3. 3D surface-normal directional lighting (key + fill + rim from rotated 3D normals cnx, cny, cnz).
 *   4. Normal-driven directional bevel glyphs (/ \ | - =) along silhouette & high-curvature 3D seams.
 */
export function applyDetailStyled3DRenderPass(bossId, W, H, occBuf, chBuf, rBuf, gBuf, bBuf, nxBuf, nyBuf, nzBuf, isBackBuf, bloodlust = false) {
  const theme = BOSS_SCULPT_THEMES[bossId] || BOSS_SCULPT_THEMES.isoka;
  const [rimR, rimG, rimB] = hexToRgb(theme.rimHex);
  const [tR, tG, tB] = theme.tint;
  const total = W * H;

  // 1. Outside-in BFS true outer silhouette edge detection
  const pw = W + 2,
    ph = H + 2;
  const outside = new Uint8Array(pw * ph);
  const q = new Int32Array(pw * ph);
  let qH = 0,
    qT = 0;
  outside[0] = 1;
  q[qT++] = 0;
  while (qH < qT) {
    const cur = q[qH++];
    const px = cur % pw;
    const py = (cur / pw) | 0;
    const nbrs = [
      px + 1 < pw ? cur + 1 : -1,
      px > 0 ? cur - 1 : -1,
      py + 1 < ph ? cur + pw : -1,
      py > 0 ? cur - pw : -1
    ];
    for (let i = 0; i < 4; i++) {
      const ni = nbrs[i];
      if (ni < 0 || outside[ni]) continue;
      const gx = (ni % pw) - 1;
      const gy = ((ni / pw) | 0) - 1;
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
      const ox = c + 1,
        oy = r + 1;
      if (
        outside[oy * pw + (ox - 1)] ||
        outside[oy * pw + (ox + 1)] ||
        outside[(oy - 1) * pw + ox] ||
        outside[(oy + 1) * pw + ox]
      ) {
        isEdge[idx] = 1;
      }
    }
  }

  // 2. 3x3 local micro-relief + 3D directional lighting
  const grid = createEmptyGrid(W, H);
  // 2.5D key light direction: top-left-front (-0.34, -0.52, +0.78)
  const keyX = -0.34,
    keyY = -0.52,
    keyZ = 0.78;

  for (let r = 0; r < H; r++) {
    for (let c = 0; c < W; c++) {
      const idx = r * W + c;
      if (!occBuf[idx]) continue;

      let sumL = 0,
        cntL = 0;
      for (let dy = -1; dy <= 1; dy++) {
        const nr = r + dy;
        if (nr < 0 || nr >= H) continue;
        for (let dx = -1; dx <= 1; dx++) {
          const nc = c + dx;
          if (nc < 0 || nc >= W) continue;
          const nIdx = nr * W + nc;
          if (occBuf[nIdx]) {
            sumL += rawLum[nIdx];
            cntL++;
          }
        }
      }
      const localAvg = cntL > 0 ? sumL / cntL : rawLum[idx];
      const localDetail = rawLum[idx] - localAvg;

      const cnx = nxBuf[idx];
      const cny = nyBuf[idx];
      const cnz = nzBuf[idx];
      const ndl = cnx * keyX + cny * keyY + cnz * keyZ;
      const hemi = (-cny * 0.5 + 0.5) * 0.25;
      // 3D normal directional shade multiplier [0.68 .. 1.24]
      const shade3D = Math.max(0.66, Math.min(1.26, 0.78 + ndl * 0.36 + hemi));

      const lum0 = Math.max(1, rawLum[idx]);
      let targetLum = lum0 * shade3D + localDetail * 0.54;
      targetLum = Math.max(46, Math.min(248, targetLum));

      const scale = targetLum / lum0;
      let rr = rBuf[idx] * scale;
      let gg = gBuf[idx] * scale;
      let bb = bBuf[idx] * scale;

      const curL = 0.2126 * rr + 0.7152 * gg + 0.0722 * bb;
      const satBoost = bossId === 'vespa' ? 1.12 : 1.18;
      rr = curL + (rr - curL) * satBoost;
      gg = curL + (gg - curL) * satBoost;
      bb = curL + (bb - curL) * satBoost;

      if (curL < 62 && !isEdge[idx] && bossId !== 'vespa') {
        rr = rr * 0.90 + tR * 0.06;
        gg = gg * 0.90 + tG * 0.06;
        bb = bb * 0.96 + tB * 0.08;
      }

      if (isEdge[idx]) {
        const rimMix = 0.34;
        rr = rr * (1 - rimMix) + rimR * rimMix;
        gg = gg * (1 - rimMix) + rimG * rimMix;
        bb = bb * (1 - rimMix) + rimB * rimMix;
      }

      if (bloodlust) {
        rr = Math.min(255, rr * 1.22 + 42);
        gg = gg * 0.54;
        bb = bb * 0.58;
      }

      if (bossId === 'vespa') {
        gg = Math.min(gg, rr + 14);
        bb = Math.min(bb, Math.max(rr * 0.55, 68));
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
        const bi = Math.min(SCULPT_GLYPH_RAMP.length - 1, Math.max(1, Math.floor(normRank * SCULPT_GLYPH_RAMP.length)));
        ch = SCULPT_GLYPH_RAMP[bi];
      } else if (localDetail > 26 && (ch === '.' || ch === ':' || ch === '-')) {
        ch = '+';
      }

      grid[r][c] = { ch, hex: rgbToHex(rr, gg, bb) };
    }
  }

  return grid;
}

/**
 * Classifies a cell within its macro layer into a fine-grained manipulable 3D part object (`partObject`)
 * so every detail of the sprite (6 hair segments, mustache wings, hat brim vs crown, epaulets,
 * upper/lower coat wings, 3 abdomen segments, fore/hind wings, thigh/shin/boot, upper/forearm/hand,
 * weapon hilt/blade/tip) is its own manipulable object with independent secondary motion.
 */
export function resolveDefaultPartObject(x, y, layerName, spineCol, joints, feetRow) {
  if (layerName === 'HAIR_FRONT') {
    if (y <= 7) return 'HAIR_CROWN';
    return x < spineCol ? 'HAIR_BANGS_R' : 'HAIR_BANGS_L';
  }
  if (layerName === 'HAIR_REAR') {
    const distFromNeck = Math.hypot(x - (joints.neck?.x || spineCol), y - (joints.neck?.y || 16));
    if (distFromNeck <= 9.5) return 'HAIR_STREAM_ROOT';
    if (distFromNeck <= 17.5) return 'HAIR_STREAM_MID';
    return 'HAIR_STREAM_TIP';
  }
  if (layerName === 'HAT_CROWN') {
    if (x < spineCol - 7) return 'MUSTACHE_OR_BRIM_R';
    if (x > spineCol + 7) return 'MUSTACHE_OR_BRIM_L';
    return 'HAT_CROWN_CORE';
  }
  if (layerName === 'HEAD') {
    const neckY = joints.neck?.y || 17;
    if (y >= neckY - 1) return 'NECK_COLLAR';
    return 'FACE_CORE';
  }
  if (layerName === 'TORSO') {
    const shY = Math.min(joints.shoulder_R?.y || 20, joints.shoulder_L?.y || 20);
    if (y <= shY + 3 && x < spineCol - 6) return 'PAULDRON_R';
    if (y <= shY + 3 && x > spineCol + 6) return 'PAULDRON_L';
    const pelY = joints.pelvis?.y || 36;
    if (y >= pelY - 5) return 'WAIST_CORSET';
    return 'CHEST_UPPER';
  }
  if (layerName === 'PELVIS') {
    return 'BELT_SASH';
  }
  if (layerName === 'SKIRT') {
    if (Math.abs(x - spineCol) <= 5) return 'SKIRT_CENTER_TAB';
    return x < spineCol ? 'SKIRT_PANEL_R' : 'SKIRT_PANEL_L';
  }
  if (layerName === 'CAPE') {
    const midCapeY = (joints.pelvis?.y || 36) + 10;
    if (y < midCapeY) return x < spineCol ? 'CAPE_UPPER_R' : 'CAPE_UPPER_L';
    return x < spineCol ? 'CAPE_LOWER_R' : 'CAPE_LOWER_L';
  }
  if (layerName === 'WINGS_BACK') {
    const midWingY = (joints.neck?.y || 18) + 2;
    if (y <= midWingY) return x < spineCol ? 'FOREWING_R' : 'FOREWING_L';
    return x < spineCol ? 'HINDWING_R' : 'HINDWING_L';
  }
  if (layerName === 'ABDOMEN') {
    if (y <= 43) return 'ABDOMEN_SEG_1';
    if (y <= 52) return 'ABDOMEN_SEG_2';
    return 'ABDOMEN_SEG_3';
  }
  if (layerName === 'LEG_R') {
    const kneeY = joints.knee_R ? joints.knee_R.y : ((joints.pelvis?.y || 36) + feetRow) * 0.52;
    return y < kneeY ? 'THIGH_R' : 'SHIN_R';
  }
  if (layerName === 'LEG_L') {
    const kneeY = joints.knee_L ? joints.knee_L.y : ((joints.pelvis?.y || 36) + feetRow) * 0.52;
    return y < kneeY ? 'THIGH_L' : 'SHIN_L';
  }
  if (layerName === 'WEAPON_R') {
    const handX = joints.hand_R?.x || spineCol - 18;
    const handY = joints.hand_R?.y || 30;
    const dHand = Math.hypot(x - handX, y - handY);
    if (dHand <= 6.5) return 'WEAPON_R_HILT';
    if (dHand <= 16.0) return 'WEAPON_R_BLADE';
    return 'WEAPON_R_TIP';
  }
  if (layerName === 'WEAPON_L') {
    const handX = joints.hand_L?.x || spineCol + 18;
    const handY = joints.hand_L?.y || 30;
    const dHand = Math.hypot(x - handX, y - handY);
    if (dHand <= 6.5) return 'WEAPON_L_HILT';
    return 'WEAPON_L_TIP';
  }
  return layerName;
}

/**
 * Standard 3D Volumetric Motion-Capture, Multi-Part Object & 2.5D 8-Angle Boss Package Builder.
 */
export function buildArticulatedBossPackage(cfg) {
  const {
    bossId,
    displayName,
    bodyPlan,
    primaryInstrument,
    themeSummary,
    energyAccumulationMatrix = null,
    sourceRelPath,
    customSourceGrid = null,
    preprocessSourceFn = null,
    paletteRefineFn,
    classifyCellFn,
    classifyPartObjectFn = null,
    layerOrder,
    rearExcludeLayers = [],
    joints,
    neutralSockets,
    attackKeyframes,
    transformExtraFn = null,
    overlayFrameFn = null,
    projectiles,
    attackContracts,
    fallbackHex = '#e2e8f0'
  } = cfg;

  const rawSrc = customSourceGrid || loadSourceGrid(sourceRelPath);
  const src = preprocessSourceFn ? preprocessSourceFn(rawSrc) : rawSrc;
  const W = src.w; // 128
  const H = src.h; // 74
  const spineCol = cfg.visualCenterline.spine_col;
  const coreRow = cfg.visualCenterline.core_row;
  const feetRow = cfg.visualCenterline.feet_row;

  const layerCells = {};
  for (const l of layerOrder) layerCells[l] = [];
  layerCells.AMBIENT_STRIPPED = [];

  const partObjectMap = new Map();

  let minR = H - 1,
    maxR = 0;
  for (let r = 0; r < H; r++) {
    for (let x = 0; x < W; x++) {
      const ch = src.g[r * W + x];
      if (!ch || ch === ' ') continue;
      const rawHex = src.c[r * W + x] || fallbackHex;
      const hex = paletteRefineFn ? paletteRefineFn(x, r, ch, rawHex) : rawHex;
      const layer = classifyCellFn(x, r, ch, hex);
      if (layer === 'AMBIENT_STRIPPED') {
        layerCells.AMBIENT_STRIPPED.push({ x, y: r, ch, hex, layer });
        continue;
      }
      const partObj = classifyPartObjectFn
        ? classifyPartObjectFn(x, r, layer, ch, hex)
        : resolveDefaultPartObject(x, r, layer, spineCol, joints, feetRow);

      if (!layerCells[layer]) layerCells[layer] = [];
      layerCells[layer].push({ x, y: r, ch, hex, layer, partObj });

      let pMeta = partObjectMap.get(partObj);
      if (!pMeta) {
        pMeta = { id: partObj, parent_layer: layer, cell_count: 0, sumX: 0, sumY: 0 };
        partObjectMap.set(partObj, pMeta);
      }
      pMeta.cell_count++;
      pMeta.sumX += x;
      pMeta.sumY += r;

      if (r < minR) minR = r;
      if (r > maxR) maxR = r;
    }
  }

  // Build authoritative manipulable 3D part_objects manifest
  const partObjectsManifest = Array.from(partObjectMap.values()).map((pm) => {
    const spec3D = MOCAP_PIECE_3D_SPECS[pm.id] || MOCAP_PIECE_3D_SPECS[pm.parent_layer] || { baseZ: 0.0, thickZ: 4.5 };
    return {
      object_id: pm.id,
      parent_layer: pm.parent_layer,
      cell_count: pm.cell_count,
      pivot_3d: [
        Number((pm.sumX / Math.max(1, pm.cell_count)).toFixed(1)),
        Number((pm.sumY / Math.max(1, pm.cell_count)).toFixed(1)),
        Number((spec3D.baseZ || 0).toFixed(1))
      ],
      thickness_z: spec3D.thickZ
    };
  });

  // ============================================================================
  // DISASSEMBLE INTO 3D VOLUMETRIC MOTION-CAPTURE PIECE VOXELS (FRONT + BACK + LATERAL 3D SHELLS)
  // ============================================================================
  const mocapVoxels = [];
  for (const layerName of layerOrder) {
    if (layerName === 'AMBIENT_STRIPPED') continue;
    const cells = layerCells[layerName] || [];
    if (!cells.length) continue;

    const rowSpans = new Map();
    let minY = H,
      maxY = 0;
    for (const c of cells) {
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
      const subPiece = c.partObj || layerName;
      const spec3D = MOCAP_PIECE_3D_SPECS[subPiece] || MOCAP_PIECE_3D_SPECS[layerName] || { baseZ: 0.0, thickZ: 4.5, isRearPiece: false };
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
      const [r0, g0, b0] = hexToRgb(c.hex);

      // 1. Front 3D surface voxel
      mocapVoxels.push({
        x: c.x,
        y: c.y,
        z: spec3D.baseZ + dz,
        nx: nx0,
        ny: ny0,
        nz: nz0,
        ch: c.ch,
        r: r0,
        g: g0,
        b: b0,
        layer: layerName,
        subPiece,
        isBack: false
      });

      // 2. Back 3D surface voxel (closes the 3D volume for 135°/180° rear & 90° profile views)
      const isFaceLayer = rearExcludeLayers.includes(layerName);
      const backR = Math.max(48, Math.round(r0 * (isFaceLayer ? 0.72 : 0.84)));
      const backG = Math.max(44, Math.round(g0 * (isFaceLayer ? 0.68 : 0.82)));
      const backB = Math.max(52, Math.round(b0 * (isFaceLayer ? 0.74 : 0.86)));
      mocapVoxels.push({
        x: c.x,
        y: c.y,
        z: spec3D.baseZ - dz * 0.92,
        nx: nx0,
        ny: ny0,
        nz: -nz0,
        ch: isFaceLayer ? '#' : c.ch,
        r: backR,
        g: backG,
        b: backB,
        layer: layerName,
        subPiece,
        isBack: true
      });

      // 3. Full 3D Volumetric Interior Depth Slices (6 dense slices for gap-free 45°/90°/135° 3D turnarounds)
      if (partThickZ >= 3.0) {
        const sideSign = u >= 0 ? 1 : -1;
        for (const zFrac of [-0.78, -0.52, -0.26, 0.26, 0.52, 0.78]) {
          const sliceN = Math.sqrt(Math.max(0.05, 1.0 - zFrac * zFrac));
          mocapVoxels.push({
            x: c.x,
            y: c.y,
            z: spec3D.baseZ + dz * zFrac,
            nx: sideSign * sliceN * 0.88,
            ny: ny0 * 0.25,
            nz: zFrac * 0.55,
            ch: c.ch,
            r: Math.round(r0 * (0.86 + 0.12 * zFrac)),
            g: Math.round(g0 * (0.86 + 0.12 * zFrac)),
            b: Math.round(b0 * (0.86 + 0.12 * zFrac)),
            layer: layerName,
            subPiece,
            isBack: zFrac < 0
          });
        }
      }
    }
  }

  const poseKeys = [
    'pelvisDx',
    'pelvisDy',
    'torsoRot',
    'headRot',
    'armRRot',
    'forearmRRot',
    'weaponRRot',
    'armLRot',
    'forearmLRot',
    'weaponLRot',
    'legLShift',
    'legRShift',
    'skirtLag',
    'wingFlap',
    'crouchSq'
  ];

  function transformPoint2D(px0, py0, layer, pose) {
    const [x3, y3] = transformVoxel3D(px0, py0, MOCAP_PIECE_3D_SPECS[layer]?.baseZ || 0, layer, layer, pose);
    return [x3, y3];
  }

  /**
   * True 3D Hierarchical Forward Kinematics across all 23-33 manipulable 3D part objects.
   * Maps forward/back lunge (pelvisDx), torso pitch, leg stride, and strike reach onto the boss's
   * true 3D forward axis (+Z_local), which then rotates by yawRad into all 8 compass directions
   * (S, SE, E, NE, N, NW, W, SW).
   */
  function transformVoxel3D(px0, py0, pz0, layer, subPiece, pose, nVec = null) {
    const dx = pose.pelvisDx || 0;
    const dy = pose.pelvisDy || 0;
    const sq = pose.crouchSq || 1.0;
    // Split authored lunge into natural contrapposto lateral shift (latX) + true 3D forward lunge (+Z_local)
    const latX = dx * 0.42;
    const pelX = joints.pelvis.x + latX;
    const pelY = joints.pelvis.y + dy;
    const pelZ = dx * 1.18 + (1.0 - sq) * 4.5;

    let x = px0;
    let y = sq !== 1.0 ? pelY + (py0 - pelY) * sq - dy : py0;
    let z = pz0;

    const torsoRollZ = (pose.torsoRot || 0) * 0.55;
    const torsoYawY = -(pose.torsoRot || 0) * 0.68 + ((pose.armRRot || 0) - (pose.armLRot || 0)) * 0.16;
    // Negative pitchX leans upper torso (y < pelY) FORWARD into +Z_local when torsoRot > 0 or crouching (sq < 1)
    const torsoPitchX = -(pose.torsoRot || 0) * 0.64 - (1.0 - sq) * 0.42;

    const applyTorso3D = (px, py, pz) =>
      rotPt3D(px + latX, py + dy, pz + pelZ, pelX, pelY, pelZ, torsoPitchX, torsoYawY, torsoRollZ);

    if (transformExtraFn) {
      const applyTorso2D = (px, py) => rotPt(px + latX, py + dy, pelX, pelY, torsoRollZ);
      const custom = transformExtraFn(x, y, layer, pose, { pelX, pelY, dx: latX, dy, applyTorso: applyTorso2D, joints });
      if (custom) {
        return [custom[0], custom[1], z + pelZ, nVec ? nVec[0] : 0, nVec ? nVec[1] : 0, nVec ? nVec[2] : 1];
      }
    }

    let outX, outY, outZ;
    let rPitch = torsoPitchX,
      rYaw = torsoYawY,
      rRoll = torsoRollZ;

    if (layer === 'FOOT_R' || layer === 'FOOT_L') {
      const isR = layer === 'FOOT_R';
      const rawSh = isR ? pose.legRShift || 0 : pose.legLShift || 0;
      const shX = rawSh * 0.34;
      const dzFoot = rawSh * 0.68;
      outX = px0 + shX;
      outY = py0;
      outZ = pz0 + dzFoot;
      rPitch = 0;
      rYaw = 0;
      rRoll = 0;
    } else if (layer === 'LEG_R' || layer === 'LEG_L') {
      const isR = layer === 'LEG_R';
      const ankleY = (isR ? joints.ankle_R?.y : joints.ankle_L?.y) || feetRow - 2;
      const hipY = joints.pelvis.y;
      const kneeY = (hipY + ankleY) * 0.52;
      const sh = isR ? pose.legRShift || 0 : pose.legLShift || 0;
      const t = Math.max(0, Math.min(1, (ankleY - py0) / Math.max(1, ankleY - hipY)));
      const kneeFactor = Math.max(0, 1.0 - Math.abs(py0 - kneeY) / Math.max(1, (ankleY - hipY) * 0.5));
      const kneeForwardZ = ((1.0 - sq) * 11.0 + Math.abs(sh) * 0.45) * kneeFactor;
      const strideZ = sh * 0.72 * (1 - t * 0.35) + pelZ * t;
      outX = px0 + latX * t + sh * (1 - t * 0.45) * 0.36;
      outY = py0 + dy * t;
      outZ = pz0 + kneeForwardZ + strideZ;
      rPitch = -kneeForwardZ * 0.04 * (subPiece.startsWith('THIGH') ? 1 : -1);
      rYaw = 0;
      rRoll = sh * 0.02;
    } else if (layer === 'SKIRT' || layer === 'CAPE' || layer === 'TAIL' || layer === 'ABDOMEN') {
      const baseLag = (pose.skirtLag || 0) || (-torsoRollZ * 0.55 - dx * 0.03);
      let segMult = 1.0;
      if (subPiece === 'CAPE_LOWER_R' || subPiece === 'CAPE_LOWER_L' || subPiece === 'ABDOMEN_SEG_2') segMult = 1.32;
      else if (subPiece === 'ABDOMEN_SEG_3') segMult = 1.65;
      else if (subPiece === 'SKIRT_CENTER_TAB') segMult = 0.72;
      const cRoll = torsoRollZ * 0.48 + baseLag * segMult;
      // Trail behind in -Z_local when lunging forward (dx > 0), flare forward when recoiling
      const cPitch = torsoPitchX * 0.5 + dx * 0.045 * segMult;
      [outX, outY, outZ] = rotPt3D(x + latX, y + dy, z + pelZ, pelX, pelY, pelZ, cPitch, torsoYawY * 0.65, cRoll);
      rPitch = cPitch;
      rYaw = torsoYawY * 0.65;
      rRoll = cRoll;
    } else if (layer === 'WINGS_BACK') {
      const side = px0 < spineCol ? -1 : 1;
      const isHind = subPiece.startsWith('HINDWING');
      const flap = (pose.wingFlap || (Math.abs(torsoRollZ) * 4.5 + Math.abs(dx) * 0.4)) * (isHind ? 1.25 : 1.0);
      const wingPull = side * flap;
      const wingLift = -Math.abs(flap) * (isHind ? 0.28 : 0.48);
      const wingYaw = side * flap * 0.048;
      [outX, outY, outZ] = rotPt3D(
        x + latX + wingPull,
        y + dy + wingLift,
        z + pelZ,
        pelX,
        pelY,
        pelZ,
        torsoPitchX * 0.5,
        torsoYawY * 0.7 + wingYaw,
        torsoRollZ * 0.65
      );
      rPitch = torsoPitchX * 0.5;
      rYaw = torsoYawY * 0.7 + wingYaw;
      rRoll = torsoRollZ * 0.65;
    } else if (layer === 'HEAD' || layer === 'HAIR_FRONT' || layer === 'HAIR_REAR' || layer === 'HAT_CROWN') {
      const [tx, ty, tz] = applyTorso3D(x, y, z);
      const [nx, ny, nz] = applyTorso3D(joints.neck.x, joints.neck.y, 1.0);
      const whipBase = (pose.skirtLag || 0) - torsoRollZ * 0.45 - dx * 0.025;
      let hairMult = 0;
      if (subPiece === 'HAIR_BANGS_R' || subPiece === 'HAIR_BANGS_L' || subPiece.startsWith('MUSTACHE')) hairMult = 0.28;
      else if (subPiece === 'HAIR_STREAM_ROOT') hairMult = 0.55;
      else if (subPiece === 'HAIR_STREAM_MID') hairMult = 0.92;
      else if (subPiece === 'HAIR_STREAM_TIP') hairMult = 1.35;
      else if (layer === 'HAIR_REAR' || layer === 'HAT_CROWN') hairMult = 0.42;

      const hRoll = (pose.headRot || 0) + whipBase * hairMult;
      const hYaw = -torsoYawY * 0.45 + (pose.headRot || 0) * 0.35 + whipBase * hairMult * 0.25;
      const hPitch = -torsoPitchX * 0.35 + dx * 0.03 * hairMult;
      [outX, outY, outZ] = rotPt3D(tx, ty, tz, nx, ny, nz, hPitch, hYaw, hRoll);
      rPitch += hPitch;
      rYaw += hYaw;
      rRoll += hRoll;
    } else if (layer === 'ARM_L' || layer === 'FOREARM_L' || layer === 'HAND_L' || layer === 'WEAPON_L') {
      const [tx, ty, tz] = applyTorso3D(x, y, z);
      const [sx, sy, sz] = applyTorso3D(joints.shoulder_L.x, joints.shoulder_L.y, 1.0);
      const aRoll = pose.armLRot || 0;
      const aPitch = -(pose.armLRot || 0) * 0.48 - dx * 0.035;
      const aYaw = (pose.armLRot || 0) * 0.32;
      let [px, py, pz] = rotPt3D(tx, ty, tz, sx, sy, sz, aPitch, aYaw, aRoll);
      rPitch += aPitch;
      rYaw += aYaw;
      rRoll += aRoll;

      if (layer !== 'ARM_L') {
        const [ex0, ey0, ez0] = applyTorso3D(joints.elbow_L.x, joints.elbow_L.y, 2.2);
        const [ex, ey, ez] = rotPt3D(ex0, ey0, ez0, sx, sy, sz, aPitch, aYaw, aRoll);
        const fRoll = pose.forearmLRot || 0;
        const fPitch = -(pose.forearmLRot || 0) * 0.52;
        [px, py, pz] = rotPt3D(px, py, pz, ex, ey, ez, fPitch, 0, fRoll);
        rPitch += fPitch;
        rRoll += fRoll;

        if (layer === 'WEAPON_L' && pose.weaponLRot) {
          const [hx0, hy0, hz0] = applyTorso3D(joints.hand_L.x, joints.hand_L.y, 3.5);
          const [hx1, hy1, hz1] = rotPt3D(hx0, hy0, hz0, sx, sy, sz, aPitch, aYaw, aRoll);
          const [hx, hy, hz] = rotPt3D(hx1, hy1, hz1, ex, ey, ez, fPitch, 0, fRoll);
          [px, py, pz] = rotPt3D(px, py, pz, hx, hy, hz, -pose.weaponLRot * 0.38, 0, pose.weaponLRot);
          rRoll += pose.weaponLRot;
        }
        pz += dx * 0.45;
      }
      outX = px;
      outY = py;
      outZ = pz;
    } else if (layer === 'ARM_R' || layer === 'FOREARM_R' || layer === 'HAND_R' || layer === 'WEAPON_R') {
      const [tx, ty, tz] = applyTorso3D(x, y, z);
      const [sx, sy, sz] = applyTorso3D(joints.shoulder_R.x, joints.shoulder_R.y, 1.4);
      const aRoll = pose.armRRot || 0;
      const aPitch = (pose.armRRot || 0) * 0.48 - dx * 0.035;
      const aYaw = (pose.armRRot || 0) * 0.32;
      let [px, py, pz] = rotPt3D(tx, ty, tz, sx, sy, sz, aPitch, aYaw, aRoll);
      rPitch += aPitch;
      rYaw += aYaw;
      rRoll += aRoll;

      if (layer !== 'ARM_R') {
        const [ex0, ey0, ez0] = applyTorso3D(joints.elbow_R.x, joints.elbow_R.y, 2.8);
        const [ex, ey, ez] = rotPt3D(ex0, ey0, ez0, sx, sy, sz, aPitch, aYaw, aRoll);
        const fRoll = pose.forearmRRot || 0;
        const fPitch = (pose.forearmRRot || 0) * 0.52;
        [px, py, pz] = rotPt3D(px, py, pz, ex, ey, ez, fPitch, 0, fRoll);
        rPitch += fPitch;
        rRoll += fRoll;

        if (layer === 'WEAPON_R' && pose.weaponRRot) {
          const [hx0, hy0, hz0] = applyTorso3D(joints.hand_R.x, joints.hand_R.y, 4.2);
          const [hx1, hy1, hz1] = rotPt3D(hx0, hy0, hz0, sx, sy, sz, aPitch, aYaw, aRoll);
          const [hx, hy, hz] = rotPt3D(hx1, hy1, hz1, ex, ey, ez, fPitch, 0, fRoll);
          [px, py, pz] = rotPt3D(px, py, pz, hx, hy, hz, pose.weaponRRot * 0.38, 0, pose.weaponRRot);
          rRoll += pose.weaponRRot;
        }
        pz += dx * 0.45;
      }
      outX = px;
      outY = py;
      outZ = pz;
    } else {
      [outX, outY, outZ] = applyTorso3D(x, y, z);
    }

    if (!nVec) return [outX, outY, outZ];
    const [rnx, rny, rnz] = rotVec3D(nVec[0], nVec[1], nVec[2], rPitch, rYaw, rRoll);
    return [outX, outY, outZ, rnx, rny, rnz];
  }

  function project3DVoxelToCamera(vx, vy, vz, vnx, vny, vnz, sp) {
    const yaw = sp.yawRad || 0;
    const elev = sp.elevRad || 0.27925;
    const cosY = Math.cos(yaw),
      sinY = Math.sin(yaw);
    const cosE = Math.cos(elev),
      sinE = Math.sin(elev);

    const dx = vx - spineCol;
    const zCol = vz * 1.56;
    const rx = dx * cosY + zCol * sinY;
    const rz = -dx * sinY + zCol * cosY;

    const screenX = spineCol + rx;
    // +rz (toward South camera) increases screenY (moves down-screen toward South); -rz (toward North) moves up-screen
    const screenY = feetRow + (vy - feetRow) * cosE + rz * sinE * 0.44;
    const camZ = rz * cosE - (vy - coreRow) * sinE * 0.18;

    const cnx = vnx * cosY + vnz * sinY;
    const cnz0 = -vnx * sinY + vnz * cosY;
    const cny = vny * cosE - cnz0 * sinE;
    const cnz = vny * sinE + cnz0 * cosE;

    return [
      Math.max(1, Math.min(W - 2, screenX)),
      Math.max(1, Math.min(H - 2, screenY)),
      camZ,
      cnx,
      cny,
      cnz
    ];
  }

  function projectSocketPoint(px, py, sp, layerName, poseForZ = null) {
    const baseZ = MOCAP_PIECE_3D_SPECS[layerName]?.baseZ || 2.0;
    const lungeZ = poseForZ ? (poseForZ.pelvisDx || 0) * 1.18 + (1.0 - (poseForZ.crouchSq || 1.0)) * 4.5 : 0;
    const [sx, sy] = project3DVoxelToCamera(px, py, baseZ + lungeZ, 0, 0, 1, sp);
    return [sx, sy];
  }

  function renderPoseGrid(atkId, fi, pose, sp) {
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

    const sinAbs = Math.abs(Math.sin(sp.yawRad || 0));
    const mirrorCh = (sp.yawRad || 0) < -0.1;

    for (let i = 0; i < mocapVoxels.length; i++) {
      const vox = mocapVoxels[i];
      if (pose.hideWeaponR && vox.layer === 'WEAPON_R') continue;
      if (pose.hideWeaponL && vox.layer === 'WEAPON_L') continue;

      const [vx, vy, vz, vnx, vny, vnz] = transformVoxel3D(
        vox.x,
        vox.y,
        vox.z,
        vox.layer,
        vox.subPiece,
        pose,
        [vox.nx, vox.ny, vox.nz]
      );

      const [sx, sy, camZ, cnx, cny, cnz] = project3DVoxelToCamera(
        vx,
        vy,
        vz,
        vnx,
        vny,
        vnz,
        sp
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
          isBackBuf[pIdx] = vox.isBack || sp.rearView ? 1 : 0;
        }
      }
    }

    const grid = applyDetailStyled3DRenderPass(
      bossId,
      W,
      H,
      occBuf,
      chBuf,
      rBuf,
      gBuf,
      bBuf,
      nxBuf,
      nyBuf,
      nzBuf,
      isBackBuf,
      Boolean(pose.bloodlust)
    );

    if (overlayFrameFn) {
      const yaw = sp.yawRad || 0;
      overlayFrameFn({
        grid,
        atkId,
        fi,
        pose,
        sp,
        W,
        H,
        spineCol,
        joints,
        transformPoint: (x, y, l) => transformPoint2D(x, y, l, pose),
        projectPoint: (x, y, l) => projectSocketPoint(x, y, sp, l, pose),
        offsetFwd: (x, y, dist) => [
          Math.round(x + Math.sin(yaw) * dist),
          Math.round(y + Math.cos(yaw) * dist * 0.52)
        ],
        drawStamp: (cx, cy, lines, colorFn) => drawOverlayStamp(grid, cx, cy, lines, colorFn, W, H, sp)
      });
    }

    return packGrid(grid, W, H, fallbackHex);
  }

  const visualCenterline = {
    spine_col: spineCol,
    core_row: coreRow,
    feet_row: feetRow,
    cols: W,
    rows: H,
    visible_top_row: minR,
    visible_bottom_row: maxR,
    visible_height_rows: maxR - minR + 1,
    norm_x: Number((spineCol / W).toFixed(6)),
    norm_core_y: Number((coreRow / H).toFixed(6)),
    norm_feet_y: Number((feetRow / H).toFixed(6))
  };

  const neutralPose = {};
  for (const k of poseKeys) neutralPose[k] = k === 'crouchSq' ? 1.0 : 0;

  const neutralDirections = {};
  for (const [dirCode, sp] of Object.entries(COMPASS_DIR_SPECS)) {
    neutralDirections[dirCode] = renderPoseGrid('NEUTRAL', 0, neutralPose, sp);
  }

  const renderMaskLayer = (pred) => {
    const grid = createEmptyGrid(W, H);
    for (const l of layerOrder) {
      if (!pred(l)) continue;
      for (const cell of layerCells[l] || []) {
        grid[cell.y][cell.x] = { ch: cell.ch, hex: cell.hex };
      }
    }
    return packGrid(grid, W, H, fallbackHex);
  };

  const neutralRuntime = {
    schema_version: '3.1.0-kizuna-3d-volumetric-mocap-part-objects-neutral-body',
    boss_id: bossId,
    display_name: displayName,
    body_plan: bodyPlan,
    primary_instrument: primaryInstrument,
    theme_summary: themeSummary,
    energy_accumulation_matrix: energyAccumulationMatrix,
    body_authority_version: 'V3_1_3D_VOLUMETRIC_MULTIPART_SCULPTED',
    status: 'READY_FOR_CREATOR_COLD_REVIEW',
    grid_dimensions: { cols: W, rows: H },
    visual_centerline: visualCenterline,
    neutral_sockets: neutralSockets,
    part_objects_count: partObjectsManifest.length,
    part_objects: partObjectsManifest,
    ghost_sfx_count: 0,
    ambient_stripped_cells: layerCells.AMBIENT_STRIPPED.map((c) => [c.y, c.x, c.ch, c.hex]),
    directions: neutralDirections,
    inspection_layers: {
      PHYSICAL_BODY_ONLY: renderMaskLayer((l) => l !== 'AMBIENT_STRIPPED' && !l.startsWith('WEAPON_')),
      WEAPONS_ONLY: renderMaskLayer((l) => l.startsWith('WEAPON_')),
      FULL_COMPOSITE: neutralDirections.S
    }
  };

  const directionsCycles = {};
  for (const [dirCode, sp] of Object.entries(COMPASS_DIR_SPECS)) {
    const cycles = {};
    for (const [atkId, kfs] of Object.entries(attackKeyframes)) {
      const frames = [];
      for (let fi = 0; fi < 16; fi++) {
        const basePose = interpolateKeyframes(kfs, fi, poseKeys);
        if (!basePose.crouchSq) basePose.crouchSq = 1.0;
        const pose = {
          ...basePose,
          torsoRot: (basePose.torsoRot || 0) + sp.yawBiasRot,
          headRot: (basePose.headRot || 0) - sp.yawBiasRot * 0.4
        };
        const bodyPack = renderPoseGrid(atkId, fi, pose, sp);
        const socketsOut = {};
        for (const [sName, sSpec] of Object.entries(neutralSockets)) {
          const sLayer = sSpec.layer || 'TORSO';
          const baseZ = MOCAP_PIECE_3D_SPECS[sLayer]?.baseZ || 2.0;
          const [tx, ty, tz] = transformVoxel3D(sSpec.x, sSpec.y, baseZ, sLayer, sLayer, pose);
          const [px, py] = project3DVoxelToCamera(tx, ty, tz, 0, 0, 1, sp);
          const cx = Math.max(0, Math.min(W - 1, Math.round(px)));
          const cy = Math.max(0, Math.min(H - 1, Math.round(py)));
          socketsOut[sName] = {
            cell: [cx, cy],
            pixel: [Math.round((cx / W) * 512), Math.round((cy / H) * 444)]
          };
        }
        const stage =
          fi <= 1
            ? 'INTENT'
            : fi <= 5
            ? 'ANTICIPATION'
            : fi <= 7
            ? 'RELEASE'
            : fi <= 11
            ? 'ACTIVE'
            : fi <= 13
            ? 'FOLLOW_THROUGH'
            : 'RECOVERY';
        frames.push({
          frame_idx: fi,
          stage,
          ascii: {
            cols: W,
            rows: H,
            body: { g: bodyPack.g, p: bodyPack.p, ci: bodyPack.ci }
          },
          sockets: socketsOut,
          bounds: { minRow: minR, maxRow: maxR }
        });
      }
      cycles[atkId] = frames;
    }

    const dirPayload = {
      schema_version: '3.1.0-kizuna-3d-volumetric-mocap-attack-dir',
      boss_id: bossId,
      direction: dirCode,
      yaw_rad: Number((sp.yawRad || 0).toFixed(4)),
      atk_render_size: [512, 444],
      visual_centerline: visualCenterline,
      attack_body_cycles: cycles
    };
    directionsCycles[dirCode] = dirPayload;
  }

  fs.writeFileSync(
    path.join(ROOT, `models/export/${bossId}_neutral_body_v1_runtime.json`),
    JSON.stringify(neutralRuntime)
  );

  const calibrationRuntime = {
    schema_version: '3.1.0-kizuna-3d-volumetric-mocap-attack-calibration',
    boss_id: bossId,
    display_name: displayName,
    atk_render_size: [512, 444],
    visual_centerline: visualCenterline,
    part_objects_count: partObjectsManifest.length,
    part_objects: partObjectsManifest,
    attack_body_cycles: directionsCycles.S.attack_body_cycles
  };
  fs.writeFileSync(
    path.join(ROOT, `models/export/${bossId}_attack_calibration_runtime.json`),
    JSON.stringify(calibrationRuntime)
  );

  fs.writeFileSync(
    path.join(ROOT, `models/export/${bossId}_dirs_runtime.json`),
    JSON.stringify({
      schema_version: '3.1.0-kizuna-3d-volumetric-mocap-dirs-bundle',
      boss_id: bossId,
      visual_centerline: visualCenterline,
      directions: directionsCycles
    })
  );

  const projectilesRuntime = {
    schema_version: '3.0.0-kizuna-projectiles',
    boss_id: bossId,
    families: projectiles
  };
  fs.writeFileSync(
    path.join(ROOT, `models/export/${bossId}_projectiles_runtime.json`),
    JSON.stringify(projectilesRuntime)
  );

  const contractsPayload = {
    schema_version: '3.0.0-kizuna-7-attack-contracts',
    boss_id: bossId,
    display_name: displayName,
    theme_summary: themeSummary,
    energy_accumulation_matrix: energyAccumulationMatrix,
    attacks: attackContracts
  };
  fs.writeFileSync(
    path.join(ROOT, `pipeline/${bossId}_7_attacks_contracts.json`),
    JSON.stringify(contractsPayload, null, 2)
  );

  const f5Set = new Set();
  const f7Set = new Set();
  const socketTravels = {};
  for (const [atkId, frames] of Object.entries(directionsCycles.S.attack_body_cycles)) {
    f5Set.add(crypto.createHash('sha256').update(frames[5].ascii.body.g).digest('hex'));
    f7Set.add(crypto.createHash('sha256').update(frames[7].ascii.body.g).digest('hex'));
    let maxTravel = 0;
    for (const sName of Object.keys(neutralSockets)) {
      if (sName === 'GROUND_ANCHOR') continue;
      let minX = Infinity,
        maxX = -Infinity,
        minY = Infinity,
        maxY = -Infinity;
      for (const f of frames) {
        const [px, py] = f.sockets[sName].pixel;
        minX = Math.min(minX, px);
        maxX = Math.max(maxX, px);
        minY = Math.min(minY, py);
        maxY = Math.max(maxY, py);
      }
      maxTravel = Math.max(maxTravel, Math.hypot(maxX - minX, maxY - minY));
    }
    socketTravels[atkId] = Number(maxTravel.toFixed(1));
  }

  return {
    bossId,
    neutralOcc: neutralDirections.S.occupied,
    partObjectsCount: partObjectsManifest.length,
    ambientStripped: layerCells.AMBIENT_STRIPPED.length,
    uniqueF5: f5Set.size,
    uniqueF7: f7Set.size,
    socketTravels,
    projFamilies: Object.keys(projectiles).length
  };
}
