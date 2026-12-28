/**
 * Pure 2.5D ASCII Unified Light & Shadow Solver
 *
 * Game-agnostic, zero per-frame heap allocations (flat typed arrays only).
 * Supports 60 Hz deterministic flicker/jitter, clamped bounding-box iteration,
 * dot(N, L) surface-normal illumination, integer Bresenham shadow raymarch
 * against an occluder mask, and normalized glyph density lookup.
 */

export const LIGHT_GLYPH_RAMP = ' ·:;+=#▓';

function clampInt(v, lo, hi) {
  const n = v | 0;
  return n < lo ? lo : (n > hi ? hi : n);
}

/**
 * Deterministic fast hash in [0, 1) with zero allocations.
 */
function hash01(seed) {
  let n = ((seed * 1664525) + 1013904223) | 0;
  n = (n ^ (n >>> 13)) * 1274126177;
  n = (n ^ (n >>> 16)) >>> 0;
  return (n & 0xffff) / 65536;
}

/**
 * Allocates a reusable flat-typed-array ASCII light buffer.
 * Zero allocations happen during beginFrame / stampOccluder / submitLight / sample.
 */
export function createAsciiLightSolver(cols = 128, rows = 72) {
  const c = Math.max(4, cols | 0);
  const r = Math.max(4, rows | 0);
  const size = c * r;
  return {
    cols: c,
    rows: r,
    size,
    lightR: new Float32Array(size),
    lightG: new Float32Array(size),
    lightB: new Float32Array(size),
    normalX: new Float32Array(size),
    normalY: new Float32Array(size),
    normalZ: new Float32Array(size),
    occluderMask: new Uint8Array(size),
    sampleOut: { r: 0, g: 0, b: 0, lum: 0 },
    lightCount: 0,
    ambientR: 0,
    ambientG: 0,
    ambientB: 0,
  };
}

/**
 * Clears light accumulators to ambient RGB and resets occluder mask & normals (0, 0, 1).
 * Optionally pass preserveNormals/preserveOccluders to keep static architecture masks intact.
 */
export function beginLightFrame(solver, ambientR = 0.04, ambientG = 0.06, ambientB = 0.10, opts = null) {
  if (!solver) return solver;
  const { size, lightR, lightG, lightB, normalX, normalY, normalZ, occluderMask } = solver;
  const ar = ambientR > 1 ? ambientR / 255 : ambientR;
  const ag = ambientG > 1 ? ambientG / 255 : ambientG;
  const ab = ambientB > 1 ? ambientB / 255 : ambientB;
  solver.ambientR = ar;
  solver.ambientG = ag;
  solver.ambientB = ab;
  solver.lightCount = 0;

  lightR.fill(ar);
  lightG.fill(ag);
  lightB.fill(ab);

  if (!opts?.preserveNormals) {
    normalX.fill(0);
    normalY.fill(0);
    normalZ.fill(1);
  }
  if (!opts?.preserveOccluders) {
    occluderMask.fill(0);
  }
  return solver;
}

/**
 * Sets a single cell's normalized surface normal (reused by static architecture bakes).
 */
export function setCellNormal(solver, gx, gy, nx, ny, nz) {
  if (!solver) return;
  const ix = gx | 0;
  const iy = gy | 0;
  if (ix < 0 || ix >= solver.cols || iy < 0 || iy >= solver.rows) return;
  const inv = 1 / (Math.hypot(nx, ny, nz) || 1);
  const idx = iy * solver.cols + ix;
  solver.normalX[idx] = nx * inv;
  solver.normalY[idx] = ny * inv;
  solver.normalZ[idx] = nz * inv;
}

/**
 * Stamps an axis-aligned rectangular shadow caster into occluderMask.
 * Optionally writes bevelled side normals so edges catch grazing firelight.
 */
export function stampOccluderRect(solver, x0, y0, w, h, opacity = 255, bevelNormals = true) {
  if (!solver) return;
  const { cols, rows, occluderMask, normalX, normalY, normalZ } = solver;
  const ix0 = clampInt(Math.floor(x0), 0, cols - 1);
  const iy0 = clampInt(Math.floor(y0), 0, rows - 1);
  const ix1 = clampInt(Math.ceil(x0 + w) - 1, 0, cols - 1);
  const iy1 = clampInt(Math.ceil(y0 + h) - 1, 0, rows - 1);
  if (ix1 < ix0 || iy1 < iy0) return;
  const op = opacity > 0 ? (opacity > 255 ? 255 : opacity | 0) : 255;

  for (let y = iy0; y <= iy1; y++) {
    const rowOff = y * cols;
    const edgeY = (y === iy0) ? -1 : ((y === iy1) ? 1 : 0);
    for (let x = ix0; x <= ix1; x++) {
      const idx = rowOff + x;
      if (op > occluderMask[idx]) occluderMask[idx] = op;
      if (bevelNormals) {
        const edgeX = (x === ix0) ? -1 : ((x === ix1) ? 1 : 0);
        if (edgeX !== 0 || edgeY !== 0) {
          const inv = 1 / Math.hypot(edgeX, edgeY, 0.72);
          normalX[idx] = edgeX * inv;
          normalY[idx] = edgeY * inv;
          normalZ[idx] = 0.72 * inv;
        }
      }
    }
  }
}

/**
 * Stamps an elliptical shadow caster (pillars, standing actors, heavy orbs) into occluderMask.
 */
export function stampOccluderEllipse(solver, cx, cy, rx, ry, opacity = 255) {
  if (!solver || rx <= 0 || ry <= 0) return;
  const { cols, rows, occluderMask } = solver;
  const ix0 = clampInt(Math.floor(cx - rx), 0, cols - 1);
  const ix1 = clampInt(Math.ceil(cx + rx), 0, cols - 1);
  const iy0 = clampInt(Math.floor(cy - ry), 0, rows - 1);
  const iy1 = clampInt(Math.ceil(cy + ry), 0, rows - 1);
  const invRx2 = 1 / (rx * rx);
  const invRy2 = 1 / (ry * ry);
  const op = opacity > 0 ? (opacity > 255 ? 255 : opacity | 0) : 255;

  for (let y = iy0; y <= iy1; y++) {
    const dy = y - cy;
    const dy2 = dy * dy * invRy2;
    const rowOff = y * cols;
    for (let x = ix0; x <= ix1; x++) {
      const dx = x - cx;
      if (dx * dx * invRx2 + dy2 <= 1) {
        const idx = rowOff + x;
        if (op > occluderMask[idx]) occluderMask[idx] = op;
      }
    }
  }
}

/**
 * Fast integer Bresenham shadow raymarch from light origin (lx, ly) to cell (tx, ty).
 * Skips the emitter origin cell and the target cell itself so lit surfaces illuminate their own faces.
 * Returns visibility transmission in [0, 1].
 */
export function traceShadowRay(solver, lx, ly, tx, ty) {
  const { cols, rows, occluderMask } = solver;
  let x0 = lx | 0;
  let y0 = ly | 0;
  const x1 = tx | 0;
  const y1 = ty | 0;
  const dx = Math.abs(x1 - x0);
  const dy = Math.abs(y1 - y0);
  if (dx + dy <= 1) return 1;

  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx - dy;
  let transmission = 1;
  let steps = 0;
  const maxSteps = dx + dy + 2;

  while (steps < maxSteps) {
    const e2 = err << 1;
    if (e2 > -dy) { err -= dy; x0 += sx; }
    if (e2 < dx) { err += dx; y0 += sy; }
    steps++;
    if (x0 === x1 && y0 === y1) break;
    if (x0 < 0 || x0 >= cols || y0 < 0 || y0 >= rows) return 0;
    // Allow 1-cell self-exit around light mounted on a pillar/brazier lip
    if (steps <= 1) continue;
    const occ = occluderMask[y0 * cols + x0];
    if (occ > 0) {
      if (occ >= 240) return 0;
      transmission *= (1 - occ * 0.003921568627);
      if (transmission < 0.06) return 0;
    }
  }
  return transmission;
}

/**
 * Submits a dynamic light source into the flat typed-array light field.
 * Coordinates (wx, wy) are in grid cell space; wz is elevation in cell units.
 * RGB may be normalized [0..1] or byte [0..255].
 */
export function submitLightSource(
  solver,
  wx,
  wy,
  wz,
  r,
  g,
  b,
  intensity = 1,
  radiusCells = 24,
  flickerAmp = 0,
  flickerHz = 0,
  jitterCells = 0,
  castShadows = false,
  timeSec = 0,
  seed = 1
) {
  if (!solver || radiusCells <= 0 || intensity <= 0) return;
  const { cols, rows, lightR, lightG, lightB, normalX, normalY, normalZ } = solver;

  // Auto-normalize 0..255 RGB inputs cleanly
  const isByteRgb = r > 1 || g > 1 || b > 1;
  const lr = isByteRgb ? r / 255 : r;
  const lg = isByteRgb ? g / 255 : g;
  const lb = isByteRgb ? b / 255 : b;

  // 60 Hz deterministic multi-harmonic flicker & origin jitter
  const phase = hash01(seed) * 6.283185307;
  let flk = 1;
  let jx = 0;
  let jy = 0;
  if (flickerAmp > 0 && flickerHz > 0) {
    const w = timeSec * flickerHz * 6.283185307 + phase;
    const wave = Math.sin(w) * 0.56 + Math.sin(w * 2.13 + 1.4) * 0.28 + Math.sin(w * 3.71 + 0.7) * 0.16;
    flk = 1 + wave * flickerAmp;
    if (flk < 0.25) flk = 0.25;
  }
  if (jitterCells > 0 && flickerHz > 0) {
    const jw = timeSec * (flickerHz * 0.92) * 6.283185307 + phase * 1.7;
    jx = (Math.sin(jw) * 0.65 + Math.cos(jw * 1.87 + seed) * 0.35) * jitterCells;
    jy = (Math.cos(jw * 1.29 + 0.5) * 0.65 + Math.sin(jw * 2.17) * 0.35) * jitterCells;
  }

  const ox = wx + jx;
  const oy = wy + jy;
  const oz = wz > 0 ? wz : 2.5;
  const effRadius = radiusCells * (0.94 + flk * 0.08);
  const effIntensity = intensity * flk;
  const invR = 1 / effRadius;
  const r2 = effRadius * effRadius;

  const minX = clampInt(Math.floor(ox - effRadius), 0, cols - 1);
  const maxX = clampInt(Math.ceil(ox + effRadius), 0, cols - 1);
  const minY = clampInt(Math.floor(oy - effRadius), 0, rows - 1);
  const maxY = clampInt(Math.ceil(oy + effRadius), 0, rows - 1);

  const lxi = clampInt(Math.round(ox), 0, cols - 1);
  const lyi = clampInt(Math.round(oy), 0, rows - 1);
  solver.lightCount++;

  for (let y = minY; y <= maxY; y++) {
    const dy = oy - y;
    const dy2 = dy * dy;
    const rowOff = y * cols;
    for (let x = minX; x <= maxX; x++) {
      const dx = ox - x;
      const d2 = dx * dx + dy2;
      if (d2 >= r2) continue;
      const dist = Math.sqrt(d2);
      const t = 1 - dist * invR;
      const atten = t * t * (3 - 2 * t) * effIntensity; // smoothstep falloff
      if (atten <= 0.004) continue;

      const idx = rowOff + x;
      const invL = 1 / (Math.sqrt(d2 + oz * oz) || 1);
      const ndl = normalX[idx] * (dx * invL) + normalY[idx] * (dy * invL) + normalZ[idx] * (oz * invL);
      const diffuse = ndl > 0 ? (0.28 + ndl * 0.72) : 0.14;

      let shadow = 1;
      if (castShadows) {
        shadow = traceShadowRay(solver, lxi, lyi, x, y);
        if (shadow <= 0.02) continue;
      }

      const contrib = atten * diffuse * shadow;
      lightR[idx] += lr * contrib;
      lightG[idx] += lg * contrib;
      lightB[idx] += lb * contrib;
    }
  }
}

/**
 * Samples RGB + perceptual luminance at grid cell (gx, gy) with zero allocations.
 */
export function sampleCellLight(solver, gx, gy, out = null) {
  const dst = out || solver.sampleOut;
  if (!solver) {
    dst.r = 0; dst.g = 0; dst.b = 0; dst.lum = 0;
    return dst;
  }
  const ix = clampInt(gx, 0, solver.cols - 1);
  const iy = clampInt(gy, 0, solver.rows - 1);
  const idx = iy * solver.cols + ix;
  const r = solver.lightR[idx];
  const g = solver.lightG[idx];
  const b = solver.lightB[idx];
  dst.r = r;
  dst.g = g;
  dst.b = b;
  dst.lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return dst;
}

/**
 * Maps cell luminance [0..1+] to the clean structural ASCII density ramp (' ·:;+=#▓').
 */
export function sampleLightGlyphDensity(lum, baseBias = 0) {
  const v = lum + baseBias;
  const c = v <= 0 ? 0 : (v >= 1 ? 0.9999 : v);
  return LIGHT_GLYPH_RAMP[Math.floor(c * LIGHT_GLYPH_RAMP.length)];
}

/**
 * Universal physically grounded Light Archetypes registry.
 * Separates `corePalette` (visual flame/orb color) from desaturated broad-spectrum
 * `bounceLight` (light cast onto cool slate stone/surfaces) to prevent pure single-channel
 * RGB neon banding and rainbow additive mixing.
 *
 * Pure and game-agnostic: zero domain-specific identifiers.
 */
export const LIGHT_ARCHETYPES = Object.freeze({
  fire_brazier: Object.freeze({
    id: 'fire_brazier',
    corePalette: Object.freeze({ core: 0xfff0c8, mid: 0xff9438, outer: 0xa83214 }),
    bounceLight: Object.freeze({ hex: 0xffe4b5, r: 1.0, g: 0.894, b: 0.710 }),
    intensity: 28.0,
    radius: 24.0,
    decay: 1.45,
    flickerAmp: 0.18,
    flickerHz: 9.5,
    jitter: 0.10,
    castShadows: true,
    breathe: false,
  }),
  torch: Object.freeze({
    id: 'torch',
    corePalette: Object.freeze({ core: 0xffebb8, mid: 0xff8a2c, outer: 0x992b10 }),
    bounceLight: Object.freeze({ hex: 0xffd280, r: 1.0, g: 0.824, b: 0.502 }),
    intensity: 18.0,
    radius: 18.0,
    decay: 1.5,
    flickerAmp: 0.22,
    flickerHz: 9.5,
    jitter: 0.12,
    castShadows: true,
    breathe: false,
  }),
  portal_cyan: Object.freeze({
    id: 'portal_cyan',
    corePalette: Object.freeze({ core: 0xdff8ff, mid: 0x5abbe8, outer: 0x1d4d80 }),
    bounceLight: Object.freeze({ hex: 0xbfefff, r: 0.749, g: 0.937, b: 1.0 }),
    intensity: 24.0,
    radius: 22.0,
    decay: 1.5,
    flickerAmp: 0.10,
    flickerHz: 0.85,
    jitter: 0.0,
    castShadows: false,
    breathe: true,
  }),
  lantern_warm: Object.freeze({
    id: 'lantern_warm',
    corePalette: Object.freeze({ core: 0xfff5d6, mid: 0xf2c97d, outer: 0x9c6e30 }),
    bounceLight: Object.freeze({ hex: 0xffdfad, r: 1.0, g: 0.875, b: 0.678 }),
    intensity: 15.0,
    radius: 16.0,
    decay: 1.45,
    flickerAmp: 0.08,
    flickerHz: 3.2,
    jitter: 0.04,
    castShadows: true,
    breathe: false,
  }),
  magic_fire: Object.freeze({
    id: 'magic_fire',
    corePalette: Object.freeze({ core: 0xfff0c0, mid: 0xff8232, outer: 0xa62c12 }),
    bounceLight: Object.freeze({ hex: 0xffd6a0, r: 1.0, g: 0.839, b: 0.627 }),
    intensity: 14.0,
    radius: 14.0,
    decay: 1.55,
    flickerAmp: 0.20,
    flickerHz: 11.0,
    jitter: 0.08,
    castShadows: false,
    breathe: false,
  }),
  magic_cryo: Object.freeze({
    id: 'magic_cryo',
    corePalette: Object.freeze({ core: 0xecfaff, mid: 0x7fd4f5, outer: 0x2c6e9e }),
    bounceLight: Object.freeze({ hex: 0x8fd8f5, r: 0.561, g: 0.847, b: 0.961 }),
    intensity: 13.0,
    radius: 14.0,
    decay: 1.55,
    flickerAmp: 0.07,
    flickerHz: 1.8,
    jitter: 0.02,
    castShadows: false,
    breathe: true,
  }),
  magic_lightning: Object.freeze({
    id: 'magic_lightning',
    corePalette: Object.freeze({ core: 0xfffbe6, mid: 0xe8d984, outer: 0x6b84b8 }),
    bounceLight: Object.freeze({ hex: 0xf5efc8, r: 0.961, g: 0.937, b: 0.784 }),
    intensity: 19.0,
    radius: 16.0,
    decay: 1.5,
    flickerAmp: 0.34,
    flickerHz: 18.0,
    jitter: 0.08,
    castShadows: false,
    breathe: false,
  }),
  magic_poison: Object.freeze({
    id: 'magic_poison',
    corePalette: Object.freeze({ core: 0xe6f2cc, mid: 0x9ab878, outer: 0x425c3c }),
    bounceLight: Object.freeze({ hex: 0xc8d9b4, r: 0.784, g: 0.851, b: 0.706 }),
    intensity: 11.0,
    radius: 13.0,
    decay: 1.55,
    flickerAmp: 0.11,
    flickerHz: 2.2,
    jitter: 0.03,
    castShadows: false,
    breathe: true,
  }),
  magic_void: Object.freeze({
    id: 'magic_void',
    corePalette: Object.freeze({ core: 0xebe0fa, mid: 0x9e82cc, outer: 0x3b2c5c }),
    bounceLight: Object.freeze({ hex: 0xcbbbe0, r: 0.796, g: 0.733, b: 0.878 }),
    intensity: 13.0,
    radius: 14.0,
    decay: 1.55,
    flickerAmp: 0.10,
    flickerHz: 1.4,
    jitter: 0.02,
    castShadows: false,
    breathe: true,
  }),
});

/**
 * Looks up a canonical Light Archetype by name, defaulting safely to `lantern_warm`.
 */
export function getLightArchetype(type) {
  if (!type) return LIGHT_ARCHETYPES.lantern_warm;
  const key = String(type).toLowerCase();
  if (key in LIGHT_ARCHETYPES) return LIGHT_ARCHETYPES[key];
  if (key === 'fire') return LIGHT_ARCHETYPES.magic_fire;
  if (key === 'cryo' || key === 'ice' || key === 'cold') return LIGHT_ARCHETYPES.magic_cryo;
  if (key === 'lightning' || key === 'shock') return LIGHT_ARCHETYPES.magic_lightning;
  if (key === 'poison' || key === 'acid') return LIGHT_ARCHETYPES.magic_poison;
  if (key === 'void' || key === 'shadow' || key === 'arcane') return LIGHT_ARCHETYPES.magic_void;
  if (key === 'portal') return LIGHT_ARCHETYPES.portal_cyan;
  if (key === 'brazier') return LIGHT_ARCHETYPES.fire_brazier;
  return LIGHT_ARCHETYPES.lantern_warm;
}

/**
 * Submits a light using a canonical archetype's desaturated physical bounceLight.
 * Zero per-call allocations.
 */
export function submitArchetypeLight(
  solver,
  type,
  wx,
  wy,
  wz,
  intensityScale = 1.0,
  radiusScale = 1.0,
  timeSec = 0,
  seed = 1
) {
  const arch = getLightArchetype(type);
  const bl = arch.bounceLight;
  return submitLightSource(
    solver,
    wx,
    wy,
    wz,
    bl.r,
    bl.g,
    bl.b,
    (arch.intensity / 20.0) * intensityScale,
    arch.radius * radiusScale,
    arch.flickerAmp,
    arch.flickerHz,
    arch.jitter * 6.0,
    arch.castShadows,
    timeSec,
    seed
  );
}

