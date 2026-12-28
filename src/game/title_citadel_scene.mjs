/**
 * KIZUNA — True 3D Analytic Raycast / Depth-Normal ASCII Citadel Renderer
 *
 * Pre-bakes a static 3D architectural G-Buffer (worldPos, surfaceNormal, baseAlbedo, depth,
 * materialId) by raycasting true 3D gothic geometry (fluted cylindrical pillars with curved
 * normals, stepped beveled stone dais, cracked ashlar flagstones, recessed pointed vaulted
 * archways, upper crenellated citadel battlements & twin turrets, two ornate iron braziers,
 * and a recessed sleek cyan mirror portal).
 *
 * Every frame shades the crisp 1:1 micro-cell ASCII bitmap buffer directly using:
 *   - Real-time 3D dot(N, L) diffuse + inverse-square falloff + Blinn specular
 *   - Analytic 3D cylinder shadow occlusion against all 4 fluted pillars & standing hero capsule
 *   - 60 Hz deterministic flame flicker & origin jitter on left/right braziers
 *   - Uniform micro-cell shimmer (| : · ~ =) inside the mirror portal (ZERO ghost silhouette,
 *     ZERO blurry light overlays, ZERO stray black squares, ZERO per-frame heap allocations)
 *   - Real live-baked player hero sprite facing the portal with active equipped gear
 *
 * Performance Law: ZERO ctx.filter, ZERO ctx.shadowBlur, ZERO per-frame allocations.
 */

import {
  LIGHT_TYPES,
  LIGHT_MOBILITY,
  SHADOW_POLICIES,
  createLightSource,
  validateLightRegistry,
  evaluateFireFlicker,
  evaluateRunePulse,
  bakeLightProbeGrid,
  sampleLightProbe,
  computeProjectedShadow25D,
  drawEntityContactAndCastShadow,
  drawLightDiagnosticsOverlay,
} from './lighting_shadow_engine.mjs';
import { bakeLiveHeroAsciiSprite } from './live_hero_ascii_baker.mjs';
import { renderHeroAvatarRig, drawActorRimAndFillLight, HERO_DEFAULT_SCALE } from './hero_avatar_rig.mjs';
import { ENGINE_CONSTANTS } from './contracts.mjs';
import { FLOOR_SQUASH, WORLD_3D_SCALE_CONTRACT, FROST_VISIBLE_BODY_BENCHMARK } from '../shared/projection_38deg.mjs';
import {
  hashCell01,
  shadeAnsenjeoFireCell,
  shadeFoliageAsciiCell,
  BLADE_FINISH_PROFILES,
  ASCII_MAT_IDS,
  BIOME_FOG_RGB,
  applyDepthPlaneAndFog,
  sampleArchitecturalMicroDetail,
  sampleWindWaveGrassGlyph,
  sampleWeatherParticleCell,
} from '../shared/ascii_material_shaders.mjs';
import { renderTitleCathedral3D } from '../shared/three_world_scenes.mjs';

const _citadelFogScratch = { r: 0, g: 0, b: 0, fogFactor: 0 };
const _citadelMicroScratch = { heightDelta: 0, glyphOverride: '', tintR: 1, tintG: 1, tintB: 1, matId: 1 };
const _citadelGrassScratch = { glyph: ';', swayX: 0, alpha: 0.45, gust: 0 };
const _citadelWeatherScratch = { x: 0, y: 0, glyph: '|', colorHex: '#93c5fd', alpha: 0.4, isSplash: false };

const _SCENE_CACHE = new Map();
const _PLATE_CACHE = new Map();
const _PLATE_PROMISES = new Map();
const MAX_SCENE_CACHE = 4;

const PLATE_URLS = Object.freeze({
  title_citadel: '/src/assets/ascii_plates/title_citadel.plate.json',
  shot1_sahra: '/src/assets/ascii_plates/shot1_sahra.plate.json',
  shot2_search: '/src/assets/ascii_plates/shot2_search.plate.json',
  shot3_sinkhole: '/src/assets/ascii_plates/shot3_sinkhole.plate.json',
  shot4_arrival: '/src/assets/ascii_plates/shot4_arrival.plate.json',
});

// Native 1:1 pixel-exact micro-cell grid: 256×120 cells × 5×6 bitmap = 1280×720 razor-sharp pixels
const G_COLS = 256;
const G_ROWS = 120;
const GLYPH_W = 5;
const GLYPH_H = 6;
const BUF_W = G_COLS * GLYPH_W;
const BUF_H = G_ROWS * GLYPH_H;
const CELL_COUNT = G_COLS * G_ROWS;

// Material IDs
const MAT_SKY = 0;
const MAT_FLOOR = 1;
const MAT_DAIS = 2;
const MAT_ARCH = 3;
const MAT_PILLAR = 4;
const MAT_IRON = 5;
const MAT_PORTAL = 6;
const MAT_TOWER = 7;

// Glyph indices (5x6 crisp integer bitmaps — zero font anti-aliasing fuzz, zero fillText bottleneck)
const GI_SPACE = 0;
const GI_DOT = 1;
const GI_COLON = 2;
const GI_SEMI = 3;
const GI_PLUS = 4;
const GI_EQ = 5;
const GI_HASH = 6;
const GI_BLOCK = 7;
const GI_PIPE = 8;
const GI_SLASH = 9;
const GI_BSLASH = 10;
const GI_DASH = 11;
const GI_UNDER = 12;
const GI_TILDE = 13;
const GI_WAVE2 = 14;
const GI_LBR = 15;
const GI_RBR = 16;
const GI_AT = 17;
const GI_PCT = 18;
const GI_AMP = 19;
const GI_S = 20;
const GI_CARET = 21;
const GI_STAR = 22;

const GLYPH_BITMAPS = new Uint8Array([
  // 0 ' '
  0b00000, 0b00000, 0b00000, 0b00000, 0b00000, 0b00000,
  // 1 '·'
  0b00000, 0b00000, 0b00100, 0b00000, 0b00000, 0b00000,
  // 2 ':'
  0b00000, 0b00100, 0b00000, 0b00100, 0b00000, 0b00000,
  // 3 ';'
  0b00000, 0b00100, 0b00000, 0b00100, 0b01000, 0b00000,
  // 4 '+'
  0b00000, 0b00100, 0b01110, 0b00100, 0b00000, 0b00000,
  // 5 '='
  0b00000, 0b11111, 0b00000, 0b11111, 0b00000, 0b00000,
  // 6 '#'
  0b01010, 0b11111, 0b01010, 0b11111, 0b01010, 0b00000,
  // 7 '▓' (dense dithered masonry)
  0b10101, 0b01010, 0b11101, 0b01110, 0b10101, 0b01010,
  // 8 '|'
  0b00100, 0b00100, 0b00100, 0b00100, 0b00100, 0b00100,
  // 9 '/'
  0b00001, 0b00010, 0b00100, 0b01000, 0b10000, 0b00000,
  // 10 '\'
  0b10000, 0b01000, 0b00100, 0b00010, 0b00001, 0b00000,
  // 11 '-'
  0b00000, 0b00000, 0b11111, 0b00000, 0b00000, 0b00000,
  // 12 '_'
  0b00000, 0b00000, 0b00000, 0b00000, 0b11111, 0b00000,
  // 13 '~'
  0b00000, 0b01100, 0b10011, 0b00000, 0b00000, 0b00000,
  // 14 '≈'
  0b01100, 0b10011, 0b00000, 0b01100, 0b10011, 0b00000,
  // 15 '['
  0b01110, 0b01000, 0b01000, 0b01000, 0b01110, 0b00000,
  // 16 ']'
  0b01110, 0b00010, 0b00010, 0b00010, 0b01110, 0b00000,
  // 17 '@'
  0b01110, 0b10101, 0b10111, 0b10000, 0b01110, 0b00000,
  // 18 '%'
  0b11001, 0b11010, 0b00100, 0b01011, 0b10011, 0b00000,
  // 19 '&'
  0b01100, 0b10010, 0b01100, 0b10011, 0b01101, 0b00000,
  // 20 'S'
  0b01110, 0b10000, 0b01100, 0b00010, 0b11100, 0b00000,
  // 21 '^'
  0b00100, 0b01010, 0b10001, 0b00000, 0b00000, 0b00000,
  // 22 '*'
  0b00100, 0b10101, 0b01110, 0b10101, 0b00100, 0b00000,
]);

const RAMP_INDICES = new Uint8Array([
  GI_SPACE, GI_DOT, GI_COLON, GI_SEMI, GI_PLUS, GI_EQ, GI_HASH, GI_BLOCK,
]);
const FIRE_CHAR_TO_GI = Object.freeze({
  '@': GI_AT, '#': GI_HASH, '%': GI_PCT, '&': GI_AMP,
  S: GI_S, ')': GI_RBR, '(': GI_LBR, '^': GI_CARET, '~': GI_TILDE, "'": GI_DOT, '·': GI_DOT,
});
const DUST_GLYPHS = ['^', "'", '·', '*'];
const ELEMENT_GLOW_RGB = Object.freeze({
  fire: [255, 118, 36],
  lightning: [250, 214, 72],
  frost: [96, 218, 255],
  ice: [96, 218, 255],
  void: [184, 108, 255],
  poison: [110, 231, 130],
  holy: [254, 240, 168],
  physical: [228, 188, 96],
});

// Preallocated reusable 3D pixel buffer + G-Buffer scratch (ZERO hot-loop allocations)
let _rastCanvas = null;
let _rastCtx = null;
let _rastImg = null;
let _rastU32 = null;

const _brazierFireScratch = { glyph: '@', colorHex: '#fff3c4', stage: 0, alpha: 1 };
const _foliageWindScratch = { glyph: 'v', leanX: 0, shimmer: 1 };
const _heroEquipScratch = { armorId: 'none', helmId: 'none', weaponId: 'none', bladeFinish: 'citadel_steel', formId: 'base' };
const _titleHeroProxy = {
  x: 0, y: 0, heroBase: 'sev', heroForm: 'base', facingDir: 'N', aimAngle: -Math.PI * 0.5,
  lastAttackWeaponType: 'Sword', forceAnimState: null, actingProgress: 0, animTime: 0,
  appearance: null, weaponSockets: null,
  equipment: { leftHand: null, rightHand: null, neck: null, armor: null, helm: null },
  stats: { weaponType: 'Sword', element: 'physical' },
};
const _titleStateProxy = { tick: 0 };
const _titleRigHelpers = { scaleOverride: HERO_DEFAULT_SCALE, showWeaponGlint: true };

// Canonical 3D Sanctuary Architecture Constants
const ARCH_Z = 5.45;
const PORTAL_Z = 6.95;
const PORTAL_HALF_W = 1.24;
const PORTAL_BASE_Y = 0.78;
const PORTAL_SPRING_Y = 3.05;
const PORTAL_APEX_Y = 4.62;

const PILLARS_3D = Object.freeze([
  // Monumental fluted foreground columns
  { x: -3.72, z: 0.25, r: 0.56, y0: 0.0, y1: 6.8, flutes: 12, sqPlinth: 0.72, capY: 5.55 },
  { x: 3.72, z: 0.25, r: 0.56, y0: 0.0, y1: 6.8, flutes: 12, sqPlinth: 0.72, capY: 5.55 },
  // Midground fluted sanctuary piers flanking the stepped dais & portal vault
  { x: -2.28, z: 4.55, r: 0.34, y0: 0.78, y1: 5.85, flutes: 10, sqPlinth: 0.44, capY: 4.88 },
  { x: 2.28, z: 4.55, r: 0.34, y0: 0.78, y1: 5.85, flutes: 10, sqPlinth: 0.44, capY: 4.88 },
]);

const BRAZIERS_3D = Object.freeze([
  { id: 'brazier_left', x: -2.35, y: 0.0, z: 1.95, bowlY: 1.56, lightY: 1.96, rPed: 0.22, rBowl: 0.39 },
  { id: 'brazier_right', x: 2.35, y: 0.0, z: 1.95, bowlY: 1.56, lightY: 1.96, rPed: 0.22, rBowl: 0.39 },
]);

const STEPS_3D = Object.freeze([
  { z0: 2.25, z1: 3.25, y: 0.26, halfW: 3.45 },
  { z0: 3.25, z1: 4.25, y: 0.52, halfW: 3.15 },
  { z0: 4.25, z1: 7.45, y: 0.78, halfW: 2.95 },
]);

function clamp01(v) {
  return v < 0 ? 0 : (v > 1 ? 1 : v);
}

function makeOffscreenCanvas(w, h) {
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h);
  if (typeof document !== 'undefined' && document.createElement) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }
  return null;
}

function ensureRasterBuffer() {
  if (_rastU32) return true;
  const c = makeOffscreenCanvas(BUF_W, BUF_H);
  if (!c) return false;
  const ctx = c.getContext('2d');
  if (!ctx || typeof ctx.createImageData !== 'function') return false;
  if ('imageSmoothingEnabled' in ctx) ctx.imageSmoothingEnabled = false;
  const img = ctx.createImageData(BUF_W, BUF_H);
  _rastCanvas = c;
  _rastCtx = ctx;
  _rastImg = img;
  _rastU32 = new Uint32Array(img.data.buffer);
  return true;
}

function parseHexRgb(hex) {
  if (!hex || hex[0] !== '#') return [92, 108, 132];
  if (hex.length === 4) {
    return [
      parseInt(hex[1] + hex[1], 16) || 0,
      parseInt(hex[2] + hex[2], 16) || 0,
      parseInt(hex[3] + hex[3], 16) || 0,
    ];
  }
  if (hex.length >= 7) {
    return [
      parseInt(hex.slice(1, 3), 16) || 0,
      parseInt(hex.slice(3, 5), 16) || 0,
      parseInt(hex.slice(5, 7), 16) || 0,
    ];
  }
  return [92, 108, 132];
}

function resolveHeroLanternRgb(heroState) {
  const el = String(heroState?.element || heroState?.equipped?.rightArm?.element || heroState?.equipped?.leftArm?.element || 'physical').toLowerCase();
  if (ELEMENT_GLOW_RGB[el]) return ELEMENT_GLOW_RGB[el];
  const bf = heroState?.bladeFinish || heroState?.appearance?.bladeFinish || 'citadel_steel';
  if (bf === 'frost_glass') return ELEMENT_GLOW_RGB.frost;
  if (bf === 'crimson_lacquer') return ELEMENT_GLOW_RGB.fire;
  if (bf === 'gilded_sun') return ELEMENT_GLOW_RGB.holy;
  if (bf === 'obsidian_ash') return ELEMENT_GLOW_RGB.void;
  return ELEMENT_GLOW_RGB.physical;
}

function packAbgr(r, g, b) {
  return (255 << 24) | ((b & 255) << 16) | ((g & 255) << 8) | (r & 255);
}

// ---------------------------------------------------------------------------
// Plate loader preserved for Cinematics & Tests (title_citadel.plate.json untouched on disk)
// ---------------------------------------------------------------------------
export function loadAsciiPlate(plateId = 'title_citadel') {
  if (_PLATE_CACHE.has(plateId)) return Promise.resolve(_PLATE_CACHE.get(plateId));
  if (_PLATE_PROMISES.has(plateId)) return _PLATE_PROMISES.get(plateId);
  const url = PLATE_URLS[plateId];
  if (!url || typeof fetch !== 'function') return Promise.resolve(null);
  const p = fetch(url)
    .then((res) => (res.ok ? res.json() : null))
    .then((data) => {
      if (data && data.cols && data.rows && Array.isArray(data.rowsStr)) {
        _PLATE_CACHE.set(plateId, data);
        return data;
      }
      return null;
    })
    .catch(() => null);
  _PLATE_PROMISES.set(plateId, p);
  return p;
}

export function getCachedAsciiPlate(plateId = 'title_citadel') {
  return _PLATE_CACHE.get(plateId) || null;
}

export function preloadCitadelScenePlates() {
  if (typeof fetch !== 'function') return true;
  loadAsciiPlate('shot1_sahra');
  loadAsciiPlate('shot2_search');
  loadAsciiPlate('shot3_sinkhole');
  loadAsciiPlate('shot4_arrival');
  return true;
}

export function evaluateCitadelWind(tick = 0, animScale = 1) {
  if (animScale <= 0) return { force: 0.25, gust: 0 };
  const base = 0.45 + Math.sin(tick * 0.028) * 0.24;
  const gust = Math.pow((Math.sin(tick * 0.071 + 1.2) + 1) * 0.5, 3) * 0.55;
  return { force: (base + gust) * clamp01(animScale), gust: gust * clamp01(animScale) };
}

/**
 * Legacy helper retained for cinematic shots 1-4 (non-title plates).
 */
export function bakePlateToOffscreenCanvas(plate, W, H, opts = {}) {
  if (!plate || !plate.cols || !plate.rows) return null;
  const off = makeOffscreenCanvas(Math.round(W), Math.round(H));
  if (!off) return null;
  const ctx = off.getContext('2d');
  if (!ctx) return null;
  if ('imageSmoothingEnabled' in ctx) ctx.imageSmoothingEnabled = false;
  const { cols, rows, palette, rowsStr, ciRows } = plate;
  const cellW = W / cols;
  const cellH = H / rows;
  ctx.fillStyle = '#05080f';
  ctx.fillRect(0, 0, W, H);
  ctx.font = `700 ${Math.max(5.8, cellH * 1.16).toFixed(1)}px "JetBrains Mono", Consolas, monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let y = 0; y < rows; y++) {
    const rStr = rowsStr[y];
    const rCi = ciRows[y];
    for (let x = 0; x < cols; x++) {
      const ch = rStr[x];
      if (!ch || ch === ' ') continue;
      const ci = parseInt(rCi.slice(x * 2, x * 2 + 2), 36);
      ctx.fillStyle = palette[ci] || '#64748b';
      ctx.fillText(ch, (x + 0.5) * cellW, (y + 0.5) * cellH);
    }
  }
  return off;
}

// ---------------------------------------------------------------------------
// 3D Projection Camera (vertical lines remain straight monumental gothic piers!)
// ---------------------------------------------------------------------------
function makeCamera(variant) {
  const cx = 0.0;
  const cy = 2.68;
  const cz = -7.05;
  const focal = 1.62 * (G_ROWS * 0.5);
  const shiftX = variant === 'title' ? G_COLS * 0.655 : G_COLS * 0.50;
  const shiftY = G_ROWS * 0.535;
  const pitch = -0.055; // Gentle heroic 3D downward view revealing stepped dais & flagstone floor
  const cosP = Math.cos(pitch);
  const sinP = Math.sin(pitch);
  return { cx, cy, cz, focal, shiftX, shiftY, cosP, sinP };
}

function project3DToScreen(wx, wy, wz, cam, W, H) {
  const dx = wx - cam.cx;
  const dy = wy - cam.cy;
  const dz = wz - cam.cz;
  const ry = dy * cam.cosP - dz * cam.sinP;
  const rz = dy * cam.sinP + dz * cam.cosP;
  if (rz <= 0.1) return { x: -999, y: -999, z: rz };
  const gx = cam.shiftX + (dx / rz) * cam.focal;
  const gy = cam.shiftY - (ry / rz) * cam.focal * (G_ROWS / G_COLS) * (BUF_W / BUF_H) * 1.0;
  return { x: (gx / G_COLS) * W, y: (gy / G_ROWS) * H, z: rz };
}

// ---------------------------------------------------------------------------
// Pointed Gothic Arch Signed Distance (inside portal opening < 0)
// ---------------------------------------------------------------------------
function isInsideGothicArch(x, y, baseY, halfW, springY, apexY) {
  if (y < baseY || Math.abs(x) > halfW) return false;
  if (y <= springY) return true;
  const t = (y - springY) / (apexY - springY);
  if (t >= 1) return false;
  // Classic pointed lancet arch curve
  const span = halfW * Math.sqrt(Math.max(0, 1 - t * t)) * (1 - 0.16 * t);
  return Math.abs(x) <= span;
}

function archSpanAtY(y, halfW, springY, apexY) {
  if (y <= springY) return halfW;
  const t = clamp01((y - springY) / (apexY - springY));
  return halfW * Math.sqrt(Math.max(0, 1 - t * t)) * (1 - 0.16 * t);
}

// ---------------------------------------------------------------------------
// Analytic Ray-Cylinder Test for Shadow Occlusion (ZERO allocations)
// Returns true if segment from P to L hits vertical pillar cylinder (cx, cz, r, y0..y1)
// ---------------------------------------------------------------------------
function segmentHitsCylinder(px, py, pz, lx, ly, lz, cx, cz, r, y0, y1) {
  const dx = lx - px;
  const dz = lz - pz;
  const ox = px - cx;
  const oz = pz - cz;
  const a = dx * dx + dz * dz;
  if (a < 1e-6) return false;
  const b = 2 * (ox * dx + oz * dz);
  const c = ox * ox + oz * oz - r * r;
  const disc = b * b - 4 * a * c;
  if (disc <= 0) return false;
  const sq = Math.sqrt(disc);
  const t1 = (-b - sq) / (2 * a);
  const t2 = (-b + sq) / (2 * a);
  let t = -1;
  if (t1 > 0.03 && t1 < 0.96) t = t1;
  else if (t2 > 0.03 && t2 < 0.96) t = t2;
  if (t < 0) return false;
  const hy = py + (ly - py) * t;
  return hy >= y0 && hy <= y1;
}

// Fast analytic shadow test against the 4 fluted gothic pillars + standing hero capsule
function computeLightVisibility(px, py, pz, lx, ly, lz, heroX, heroZ, heroActive) {
  let vis = 1.0;
  for (let i = 0; i < PILLARS_3D.length; i++) {
    const p = PILLARS_3D[i];
    if (segmentHitsCylinder(px, py, pz, lx, ly, lz, p.x, p.z, p.r * 0.94, p.y0, p.y1)) {
      vis *= 0.14;
      if (vis < 0.16) return 0.12;
    }
  }
  if (heroActive) {
    // Standing player capsule casts crisp 38° shadow across dais stones
    if (segmentHitsCylinder(px, py, pz, lx, ly, lz, heroX, heroZ, 0.30, 0.24, 1.95)) {
      vis *= 0.22;
    }
  }
  return vis;
}

// ---------------------------------------------------------------------------
// Bake Static 3D Architectural G-Buffer (run ONCE per variant!)
// ---------------------------------------------------------------------------
function bakeCitadelGBuffer3D(variant) {
  const cam = makeCamera(variant);
  const gPosX = new Float32Array(CELL_COUNT);
  const gPosY = new Float32Array(CELL_COUNT);
  const gPosZ = new Float32Array(CELL_COUNT);
  const gNormX = new Float32Array(CELL_COUNT);
  const gNormY = new Float32Array(CELL_COUNT);
  const gNormZ = new Float32Array(CELL_COUNT);
  const gAlbR = new Float32Array(CELL_COUNT);
  const gAlbG = new Float32Array(CELL_COUNT);
  const gAlbB = new Float32Array(CELL_COUNT);
  const gMat = new Uint8Array(CELL_COUNT);
  const gEdge = new Uint8Array(CELL_COUNT); // Suggested structural glyph index override (0 = auto)

  const pyScale = (G_ROWS / G_COLS) * (BUF_W / BUF_H);
  const ox = cam.cx;
  const oy = cam.cy;
  const oz = cam.cz;

  for (let row = 0; row < G_ROWS; row++) {
    const sy = (cam.shiftY - (row + 0.5)) / (cam.focal * pyScale);
    for (let col = 0; col < G_COLS; col++) {
      const idx = row * G_COLS + col;
      const sx = ((col + 0.5) - cam.shiftX) / cam.focal;

      // Apply camera pitch rotation to ray dir
      let dx = sx;
      let dy = sy * cam.cosP + 1.0 * cam.sinP;
      let dz = -sy * cam.sinP + 1.0 * cam.cosP;
      const invLen = 1 / (Math.hypot(dx, dy, dz) || 1);
      dx *= invLen; dy *= invLen; dz *= invLen;

      let bestT = 1e9;
      let mat = MAT_SKY;
      let nx = 0, ny = 0, nz = -1;
      let ar = 0.04, ag = 0.06, ab = 0.11;
      let edgeGi = 0;

      // 1. Forecourt Cracked Flagstone Floor (y = 0)
      if (dy < -1e-4) {
        const t = (0 - oy) / dy;
        if (t > 0.2 && t < bestT) {
          const hx = ox + dx * t;
          const hz = oz + dz * t;
          if (hz > -4.6 && hz < 5.6 && Math.abs(hx) < 11.5) {
            bestT = t; mat = MAT_FLOOR;
            const course = Math.floor(hz * 1.15);
            const fx = ((hx * 0.85 + (course & 1) * 0.5) % 1 + 1) % 1;
            const fz = ((hz * 1.15) % 1 + 1) % 1;
            const seamX = fx < 0.055 || fx > 0.945;
            const seamZ = fz < 0.065 || fz > 0.935;
            const nHash = hashCell01(Math.floor(hx * 0.85), course, 7);
            const shade = 0.42 + nHash * 0.22;
            ar = shade * 0.86; ag = shade * 0.90; ab = shade * 1.02;
            nx = 0; ny = 1; nz = 0;
            if (seamX) { nx = fx < 0.5 ? 0.55 : -0.55; ny = 0.83; ar *= 0.42; ag *= 0.42; ab *= 0.48; edgeGi = GI_PIPE; }
            else if (seamZ) { nz = fz < 0.5 ? 0.58 : -0.58; ny = 0.81; ar *= 0.38; ag *= 0.38; ab *= 0.45; edgeGi = GI_UNDER; }
          }
        }
      }

      // 2. 3-Tier Stepped Stone Dais (treads + beveled vertical risers + side curbs)
      for (let si = 0; si < STEPS_3D.length; si++) {
        const st = STEPS_3D[si];
        // Front vertical riser at z = st.z0
        if (dz > 1e-4) {
          const t = (st.z0 - oz) / dz;
          if (t > 0.2 && t < bestT) {
            const hx = ox + dx * t;
            const hy = oy + dy * t;
            const yBot = si === 0 ? 0 : STEPS_3D[si - 1].y;
            if (Math.abs(hx) <= st.halfW && hy >= yBot && hy <= st.y) {
              bestT = t; mat = MAT_DAIS;
              const isLip = hy > st.y - 0.05;
              nx = 0; ny = isLip ? 0.52 : 0.08; nz = isLip ? -0.85 : -0.99;
              const block = hashCell01(Math.floor(hx * 1.6), si, 31);
              const sVal = (isLip ? 0.84 : 0.52) + block * 0.14;
              ar = sVal * 0.90; ag = sVal * 0.93; ab = sVal * 1.04;
              edgeGi = isLip ? GI_DASH : (((Math.floor(hx * 2.2) % 3) === 0 && hy < st.y - 0.08) ? GI_PIPE : GI_EQ);
            }
          }
        }
        // Horizontal tread at y = st.y
        if (dy < -1e-4) {
          const t = (st.y - oy) / dy;
          if (t > 0.2 && t < bestT) {
            const hx = ox + dx * t;
            const hz = oz + dz * t;
            if (Math.abs(hx) <= st.halfW && hz >= st.z0 && hz <= st.z1) {
              bestT = t; mat = MAT_DAIS;
              nx = 0; ny = 1; nz = 0;
              const joint = Math.abs((((hx * 1.2) % 1) + 1) % 1 - 0.5) > 0.45;
              const frontLip = hz - st.z0 < 0.12;
              const sVal = (frontLip ? 0.78 : 0.50) + hashCell01(Math.floor(hx * 1.2), Math.floor(hz * 1.2), 19) * 0.18;
              ar = sVal * 0.88; ag = sVal * 0.92; ab = sVal * 1.04;
              edgeGi = frontLip ? GI_UNDER : (joint ? GI_PIPE : 0);
            }
          }
        }
        // Side cheek face
        if (Math.abs(dx) > 1e-4) {
          const sign = ox < 0 ? -1 : 1;
          const xFace = sign * st.halfW;
          const t = (xFace - ox) / dx;
          if (t > 0.2 && t < bestT) {
            const hz = oz + dz * t;
            const hy = oy + dy * t;
            const yBot = si === 0 ? 0 : STEPS_3D[si - 1].y;
            if (hz >= st.z0 && hz <= st.z1 && hy >= yBot && hy <= st.y) {
              bestT = t; mat = MAT_DAIS;
              nx = sign; ny = 0.1; nz = 0;
              ar = 0.44; ag = 0.46; ab = 0.54; edgeGi = GI_PIPE;
            }
          }
        }
      }

      // 3. Recessed Pointed Vaulted Gothic Archway (3 stepped archivolts + ashlar curtain walls + upper battlements)
      if (dz > 1e-4) {
        const ringDepths = [ARCH_Z, ARCH_Z + 0.46, ARCH_Z + 0.94];
        const ringWidths = [1.96, 1.62, 1.32];
        const ringApex = [5.38, 5.04, 4.70];
        for (let ri = 0; ri < 3; ri++) {
          const rz = ringDepths[ri];
          const t = (rz - oz) / dz;
          if (t > 0.2 && t < bestT) {
            const hx = ox + dx * t;
            const hy = oy + dy * t;
            if (Math.abs(hx) <= 12.2 && hy >= 0 && hy <= 6.75) {
              // Upper crenellated parapet merlons (y > 5.75 on front curtain wall)
              if (ri === 0 && hy > 5.75) {
                const isTowerL = hx < -3.85 && hx > -5.75;
                const isTowerR = hx > 3.85 && hx < 5.75;
                const merlon = ((Math.floor((hx + 20) * 1.15) & 1) === 0);
                if (isTowerL || isTowerR) {
                  // Twin tall gothic turrets rising up above the sanctuary wall
                  if (hy > 6.75) continue;
                } else if (!merlon || hy > 6.28) {
                  continue;
                }
              }
              const inside = isInsideGothicArch(hx, hy, PORTAL_BASE_Y, ringWidths[ri], 2.98, ringApex[ri]);
              if (inside) continue;

              // Outer front ashlar masonry wall & carved lancet ribs
              bestT = t;
              mat = (ri === 0 && hy > 5.45) ? MAT_TOWER : MAT_ARCH;
              const courseY = Math.floor(hy * 2.1);
              const ashX = ((hx * 1.05 + (courseY & 1) * 0.5) % 1 + 1) % 1;
              const ashY = ((hy * 2.1) % 1 + 1) % 1;
              const mort = ashX < 0.05 || ashX > 0.95 || ashY < 0.08 || ashY > 0.92;

              // Check distance to pointed arch edge for sculpted radial archivolt normal
              const sp = archSpanAtY(hy, ringWidths[ri], 2.98, ringApex[ri]);
              const distEdge = Math.abs(Math.abs(hx) - sp);
              const nearArchRim = hy >= PORTAL_BASE_Y && hy <= ringApex[ri] + 0.15 && distEdge < 0.28;
              const bShade = (0.48 - ri * 0.06) + hashCell01(Math.floor(hx * 1.05), courseY, 11 + ri) * 0.18;
              ar = bShade * 0.88; ag = bShade * 0.92; ab = bShade * 1.06;

              if (nearArchRim) {
                const side = hx < 0 ? 1 : -1;
                if (hy > 2.98) {
                  nx = side * 0.62; ny = -0.35; nz = -0.70;
                  edgeGi = side > 0 ? GI_SLASH : GI_BSLASH;
                } else {
                  nx = side * 0.68; ny = 0; nz = -0.73;
                  edgeGi = distEdge < 0.11 ? GI_PIPE : (side > 0 && ri === 0 ? GI_LBR : (side < 0 && ri === 0 ? GI_RBR : GI_COLON));
                }
                ar = Math.min(0.95, ar * 1.42); ag = Math.min(0.98, ag * 1.42); ab = Math.min(1.0, ab * 1.46);
              } else if (mort) {
                nx = ashX < 0.05 ? 0.35 : (ashX > 0.95 ? -0.35 : 0);
                ny = ashY < 0.08 ? 0.45 : (ashY > 0.92 ? -0.45 : 0);
                nz = -0.84;
                ar *= 0.44; ag *= 0.44; ab *= 0.50;
                edgeGi = (ashY < 0.08 || ashY > 0.92) ? GI_DASH : GI_PIPE;
              } else {
                nx = 0; ny = 0; nz = -1;
                // Blind gothic lancet recess texture on outer curtain wall flanking the arch
                if (ri === 0 && (Math.abs(hx) > 3.1 && Math.abs(hx) < 4.5 && hy > 1.2 && hy < 4.8)) {
                  const nicheRec = isInsideGothicArch(Math.abs(hx) - 3.8, hy, 1.35, 0.48, 3.35, 4.45);
                  if (nicheRec) {
                    ar *= 0.56; ag *= 0.58; ab *= 0.66; edgeGi = GI_COLON;
                  }
                }
              }
              break;
            }
          }
        }

        // Twin Upper Gothic Towers / Turrets seated solidly into the curtain wall
        for (let ti = 0; ti < 2; ti++) {
          const tx = ti === 0 ? -4.85 : 4.85;
          const tz = ARCH_Z + 0.15;
          const t = (tz - oz) / dz;
          if (t > 0.2 && t < bestT) {
            const hx = ox + dx * t;
            const hy = oy + dy * t;
            if (Math.abs(hx - tx) <= 1.25 && hy >= 4.5 && hy <= 8.55) {
              const isCren = hy > 7.75 ? (((Math.floor((hx + 10) * 1.9) & 1) === 0)) : true;
              if (isCren) {
                bestT = t; mat = MAT_TOWER;
                const distSide = (hx - tx) / 1.25;
                nx = distSide * 0.45; ny = 0.14; nz = -0.88;
                const band = Math.abs(hy - 7.55) < 0.14 || Math.abs(hy - 6.35) < 0.12 || Math.abs(hy - 5.25) < 0.12;
                const slit = Math.abs(hx - tx) < 0.12 && hy > 6.45 && hy < 7.25;
                const edgeRim = Math.abs(distSide) > 0.88;
                ar = slit ? 0.08 : (band ? 0.72 : (edgeRim ? 0.62 : 0.40));
                ag = slit ? 0.10 : (band ? 0.78 : (edgeRim ? 0.68 : 0.45));
                ab = slit ? 0.16 : (band ? 0.94 : (edgeRim ? 0.84 : 0.58));
                edgeGi = slit ? GI_PIPE : (edgeRim ? GI_PIPE : (band ? GI_EQ : GI_HASH));
              }
            }
          }
        }

        // Recessed Sleek Cyan Mirror Portal (z = PORTAL_Z, zero ghost silhouette!)
        const tp = (PORTAL_Z - oz) / dz;
        if (tp > 0.2 && tp < bestT) {
          const hx = ox + dx * tp;
          const hy = oy + dy * tp;
          if (isInsideGothicArch(hx, hy, PORTAL_BASE_Y, PORTAL_HALF_W, PORTAL_SPRING_Y, PORTAL_APEX_Y)) {
            bestT = tp; mat = MAT_PORTAL;
            nx = 0; ny = 0; nz = -1;
            const sp = archSpanAtY(hy, PORTAL_HALF_W, PORTAL_SPRING_Y, PORTAL_APEX_Y);
            const isFrame = (sp - Math.abs(hx)) < 0.11;
            if (isFrame) {
              mat = MAT_IRON;
              ar = 0.55; ag = 0.72; ab = 0.92;
              edgeGi = hx < 0 ? GI_LBR : GI_RBR;
            } else {
              ar = 0.14; ag = 0.78; ab = 1.00;
              edgeGi = GI_PIPE;
            }
          }
        }
      }

      // 4. Foreground & Midground Fluted Cylindrical Gothic Pillars (exact curved cylinder normals!)
      for (let pi = 0; pi < PILLARS_3D.length; pi++) {
        const p = PILLARS_3D[pi];
        const rx0 = ox - p.x;
        const rz0 = oz - p.z;
        const a = dx * dx + dz * dz;
        const b = 2 * (rx0 * dx + rz0 * dz);
        const c = rx0 * rx0 + rz0 * rz0 - p.r * p.r;
        const disc = b * b - 4 * a * c;
        if (disc > 0) {
          const t = (-b - Math.sqrt(disc)) / (2 * a);
          if (t > 0.2 && t < bestT) {
            const hy = oy + dy * t;
            if (hy >= p.y0 && hy <= p.y1) {
              const hx = ox + dx * t;
              const hz = oz + dz * t;
              const ang = Math.atan2(hz - p.z, hx - p.x);
              const flute = Math.sin(ang * p.flutes);
              const fluteCos = Math.cos(ang * p.flutes);
              const isBase = hy < p.y0 + 0.58;
              const isCap = hy > p.capY;
              const isRing = Math.abs(hy - (p.y0 + 0.58)) < 0.09 || Math.abs(hy - p.capY) < 0.10;
              bestT = t; mat = MAT_PILLAR;
              const baseNx = (hx - p.x) / p.r;
              const baseNz = (hz - p.z) / p.r;
              // Tangent flute normal perturbation -> razor-sharp vertical chiaroscuro ribs!
              const tx = -baseNz;
              const tz = baseNx;
              const pert = (isBase || isCap || isRing) ? 0 : fluteCos * 0.42;
              nx = baseNx + tx * pert;
              ny = isCap ? -0.25 : (isRing ? 0.35 : 0);
              nz = baseNz + tz * pert;
              const nl = 1 / (Math.hypot(nx, ny, nz) || 1);
              nx *= nl; ny *= nl; nz *= nl;
              const grooveTone = (isBase || isCap || isRing) ? 0.72 : (0.48 + (flute * 0.5 + 0.5) * 0.36);
              const course = hashCell01(pi, Math.floor(hy * 2.2), 53);
              const sVal = grooveTone * (0.86 + course * 0.22);
              ar = sVal * 0.90; ag = sVal * 0.93; ab = sVal * 1.05;
              edgeGi = isRing ? GI_EQ : (isCap ? GI_HASH : (flute > 0.25 ? GI_PIPE : (flute < -0.45 ? GI_COLON : 0)));
            }
          }
        }
      }

      // 5. Two Ornate Iron Braziers (sculpted pedestal + flared iron bowl)
      for (let bi = 0; bi < BRAZIERS_3D.length; bi++) {
        const br = BRAZIERS_3D[bi];
        const rx0 = ox - br.x;
        const rz0 = oz - br.z;
        const a = dx * dx + dz * dz;
        const b = 2 * (rx0 * dx + rz0 * dz);
        const rMax = br.rBowl;
        const c = rx0 * rx0 + rz0 * rz0 - rMax * rMax;
        const disc = b * b - 4 * a * c;
        if (disc > 0) {
          const t = (-b - Math.sqrt(disc)) / (2 * a);
          if (t > 0.2 && t < bestT) {
            const hy = oy + dy * t;
            const hx = ox + dx * t;
            const hz = oz + dz * t;
            if (hy >= 0 && hy <= br.bowlY + 0.08) {
              const distAxis = Math.hypot(hx - br.x, hz - br.z);
              const targetR = hy > br.bowlY - 0.34
                ? br.rPed + ((hy - (br.bowlY - 0.34)) / 0.34) * (br.rBowl - br.rPed)
                : (hy < 0.24 ? br.rPed * 1.42 : br.rPed);
              if (distAxis <= targetR + 0.08) {
                bestT = t; mat = MAT_IRON;
                const invR = 1 / (Math.hypot(hx - br.x, hz - br.z) || 1);
                nx = (hx - br.x) * invR;
                ny = hy > br.bowlY - 0.16 ? 0.55 : 0.08;
                nz = (hz - br.z) * invR;
                const nl = 1 / (Math.hypot(nx, ny, nz) || 1);
                nx *= nl; ny *= nl; nz *= nl;
                const rim = hy > br.bowlY - 0.12;
                const ring = Math.abs(hy - 0.85) < 0.08 || Math.abs(hy - 0.26) < 0.08;
                ar = rim ? 0.96 : (ring ? 0.68 : 0.44);
                ag = rim ? 0.68 : (ring ? 0.54 : 0.40);
                ab = rim ? 0.42 : (ring ? 0.52 : 0.46);
                edgeGi = rim ? GI_EQ : (ring ? GI_DASH : GI_PIPE);
              }
            }
          }
        }
      }

      // 6. Night Sky Backdrop + Smooth Cratered Crescent Moon with Cold Volumetric Halo (ZERO GI_BLOCK!)
      if (mat === MAT_SKY) {
        const mCx = variant === 'title' ? G_COLS * 0.62 : G_COLS * 0.48;
        const mCy = G_ROWS * 0.14;
        const mDx = (col - mCx) * 0.80;
        const mDy = row - mCy;
        const mDist = Math.hypot(mDx, mDy);
        const mCut = Math.hypot(mDx - 3.9, mDy + 1.15);
        const rimAlpha = Math.max(0, Math.min(1, (9.4 - mDist) * 0.55));
        const cutAlpha = Math.max(0, Math.min(1, (mCut - 6.8) * 0.65));
        const moonBody = rimAlpha * cutAlpha;
        if (moonBody > 0.10) {
          // Subtle lunar mare / crater normal relief so the crescent reads volumetric & hand-crafted
          const crater = 0.78 + 0.22 * Math.sin(mDx * 1.45 + 0.8) * Math.cos(mDy * 1.65 - 0.4);
          const lum = moonBody * crater;
          ar = 0.56 + lum * 0.36;
          ag = 0.68 + lum * 0.28;
          ab = 0.88 + lum * 0.12;
          edgeGi = lum > 0.78 ? GI_HASH : (lum > 0.54 ? GI_EQ : (lum > 0.34 ? GI_PLUS : GI_COLON));
        } else if (mDist < 19.5) {
          // Cold moonlight scattering halo (soft dot/colon falloff, zero square banding)
          const halo = Math.max(0, 1 - mDist / 19.5);
          const h2 = halo * halo;
          ar = 0.03 + h2 * 0.16;
          ag = 0.05 + h2 * 0.22;
          ab = 0.10 + h2 * 0.34;
          edgeGi = h2 > 0.46 ? GI_COLON : (h2 > 0.18 ? GI_DOT : GI_SPACE);
        } else {
          // Deep midnight sky gradient + sparse pin-sharp stars
          const star = hashCell01(col, row, 97);
          const v = 1 - clamp01(row / (G_ROWS * 0.56));
          if (star > 0.993 && row < G_ROWS * 0.36) {
            ar = 0.62; ag = 0.76; ab = 1.0; edgeGi = star > 0.998 ? GI_PLUS : GI_DOT;
          } else {
            ar = 0.015 + v * 0.030; ag = 0.028 + v * 0.048; ab = 0.062 + v * 0.095;
            edgeGi = (v > 0.52 && star > 0.90) ? GI_DOT : GI_SPACE;
          }
        }
      }

      gPosX[idx] = ox + dx * (bestT < 1e8 ? bestT : 24);
      gPosY[idx] = oy + dy * (bestT < 1e8 ? bestT : 24);
      gPosZ[idx] = oz + dz * (bestT < 1e8 ? bestT : 24);
      gNormX[idx] = nx; gNormY[idx] = ny; gNormZ[idx] = nz;
      gAlbR[idx] = ar; gAlbG[idx] = ag; gAlbB[idx] = ab;
      gMat[idx] = mat;
      gEdge[idx] = edgeGi;
    }
  }

  return { cam, gPosX, gPosY, gPosZ, gNormX, gNormY, gNormZ, gAlbR, gAlbG, gAlbB, gMat, gEdge };
}

// ---------------------------------------------------------------------------
// Authoritative LightSource Registry & Diagnostics (Preserves Test Contracts)
// ---------------------------------------------------------------------------
export function buildCitadelSceneLayout(W, H, variant = 'title') {
  const cam = makeCamera(variant);
  const s = Math.min(W / 1280, H / 720);

  const bL3 = BRAZIERS_3D[0];
  const bR3 = BRAZIERS_3D[1];
  const brazierL = project3DToScreen(bL3.x, bL3.lightY, bL3.z, cam, W, H);
  const brazierR = project3DToScreen(bR3.x, bR3.lightY, bR3.z, cam, W, H);
  const portalCenter = project3DToScreen(0, 2.55, PORTAL_Z, cam, W, H);
  const crystalL = project3DToScreen(-1.55, 3.65, ARCH_Z, cam, W, H);
  const crystalR = project3DToScreen(1.55, 3.65, ARCH_Z, cam, W, H);
  const heroWorld = { x: -0.32, y: 0.52, z: 3.65 };
  const heroAnchor = project3DToScreen(heroWorld.x, heroWorld.y, heroWorld.z, cam, W, H);
  const moonPos = { x: W * (variant === 'title' ? 0.59 : 0.46), y: H * 0.13 };

  const occluders = PILLARS_3D.map((p, i) => {
    const sc = project3DToScreen(p.x, (p.y0 + p.y1) * 0.5, p.z, cam, W, H);
    return { id: `pillar_${i}`, x: sc.x - 18 * s, y: sc.y - 120 * s, w: 36 * s, h: 240 * s };
  });

  const lights = [
    createLightSource({
      lightId: 'citadel_moon',
      sourceEntity: 'sky_crescent_moon',
      sourcePosition: moonPos,
      heightZ: 480,
      lightType: LIGHT_TYPES.MOON,
      mobility: LIGHT_MOBILITY.STATIC,
      color: '#9cc2ff',
      intensity: 0.52,
      direction: { x: 0.30, y: 0.72, z: 0.62 },
      falloff: 'parallel',
      shadowPolicy: SHADOW_POLICIES.PROJECTED_25D,
      materialResponse: 'STONE',
      phaseSeed: 0.3,
    }),
    createLightSource({
      lightId: 'brazier_left',
      sourceEntity: 'prop_brazier_west',
      sourcePosition: { x: brazierL.x, y: brazierL.y },
      heightZ: 78,
      lightType: LIGHT_TYPES.FIRE,
      mobility: LIGHT_MOBILITY.STATIONARY,
      color: '#ff9b3d',
      intensity: 1.25,
      radius: 215 * s,
      aspectY: 0.94,
      sourceRadius: 20 * s,
      falloff: 'smoothstep',
      flickerProfile: 'irregular_ember',
      shadowPolicy: SHADOW_POLICIES.RADIAL_1D,
      occluders,
      materialResponse: 'STONE',
      phaseSeed: 1.7,
      floorSpill: { x: brazierL.x + 28 * s, y: H * 0.84, rx: 148 * s, ry: 36 * s, alphaMult: 0.72 },
    }),
    createLightSource({
      lightId: 'brazier_right',
      sourceEntity: 'prop_brazier_east',
      sourcePosition: { x: brazierR.x, y: brazierR.y },
      heightZ: 78,
      lightType: LIGHT_TYPES.FIRE,
      mobility: LIGHT_MOBILITY.STATIONARY,
      color: '#ff8528',
      intensity: 1.20,
      radius: 210 * s,
      aspectY: 0.94,
      sourceRadius: 20 * s,
      falloff: 'smoothstep',
      flickerProfile: 'irregular_ember',
      shadowPolicy: SHADOW_POLICIES.RADIAL_1D,
      occluders,
      materialResponse: 'STONE',
      phaseSeed: 4.3,
      floorSpill: { x: brazierR.x - 28 * s, y: H * 0.84, rx: 145 * s, ry: 36 * s, alphaMult: 0.70 },
    }),
    createLightSource({
      lightId: 'rune_seal_dais',
      sourceEntity: 'citadel_mirror_portal',
      sourcePosition: { x: portalCenter.x, y: portalCenter.y },
      heightZ: 46,
      lightType: LIGHT_TYPES.RUNE,
      mobility: LIGHT_MOBILITY.STATIONARY,
      color: '#38e8ff',
      intensity: 1.18,
      radius: 220 * s,
      aspectY: 1.32,
      sourceRadius: 34 * s,
      falloff: 'smoothstep',
      flickerProfile: 'harmonic_rune',
      shadowPolicy: SHADOW_POLICIES.CONTACT_ONLY,
      materialResponse: 'EMISSIVE_RUNE',
      phaseSeed: 2.2,
      floorSpill: { x: portalCenter.x, y: H * 0.86, rx: 170 * s, ry: 38 * s, alphaMult: 0.82 },
    }),
    createLightSource({
      lightId: 'courtyard_crystal_l',
      sourceEntity: 'arch_rune_west',
      sourcePosition: crystalL,
      heightZ: 92,
      lightType: LIGHT_TYPES.CRYSTAL,
      mobility: LIGHT_MOBILITY.STATIONARY,
      color: '#67e8f9',
      intensity: 0.36,
      radius: 64 * s,
      aspectY: 1.12,
      sourceRadius: 8 * s,
      falloff: 'smoothstep',
      flickerProfile: 'pulse_crystal',
      shadowPolicy: SHADOW_POLICIES.NONE,
      materialResponse: 'EMISSIVE_RUNE',
      phaseSeed: 0.9,
    }),
    createLightSource({
      lightId: 'courtyard_crystal_r',
      sourceEntity: 'arch_rune_east',
      sourcePosition: crystalR,
      heightZ: 92,
      lightType: LIGHT_TYPES.CRYSTAL,
      mobility: LIGHT_MOBILITY.STATIONARY,
      color: '#7dd3fc',
      intensity: 0.36,
      radius: 64 * s,
      aspectY: 1.12,
      sourceRadius: 8 * s,
      falloff: 'smoothstep',
      flickerProfile: 'pulse_crystal',
      shadowPolicy: SHADOW_POLICIES.NONE,
      materialResponse: 'EMISSIVE_RUNE',
      phaseSeed: 3.1,
    }),
  ];

  const probeGrid = bakeLightProbeGrid(W, H, lights, 18, 12, [8, 12, 22]);
  return {
    W, H, s, cam, cx: portalCenter.x, gateY: portalCenter.y, daisY: heroAnchor.y, variant,
    brazierL, brazierR, portalCenter, crystalL, crystalR, heroWorld, heroAnchor, moonPos,
    occluders, lights, probeGrid,
    plateId: 'citadel_3d_raycast',
    validation: validateLightRegistry(lights),
  };
}

function getOrBakeCitadelStage(variant, W, H) {
  const key = `3D:${variant}:${W}:${H}`;
  if (_SCENE_CACHE.has(key)) {
    const v = _SCENE_CACHE.get(key);
    _SCENE_CACHE.delete(key);
    _SCENE_CACHE.set(key, v);
    return v;
  }
  const gbuf = bakeCitadelGBuffer3D(variant);
  const layout = buildCitadelSceneLayout(W, H, variant);
  const entry = { gbuf, layout };
  while (_SCENE_CACHE.size >= MAX_SCENE_CACHE) {
    _SCENE_CACHE.delete(_SCENE_CACHE.keys().next().value);
  }
  _SCENE_CACHE.set(key, entry);
  return entry;
}

// ---------------------------------------------------------------------------
// Rasterize Crisp 5x6 ASCII Cell directly into Uint32Array pixel buffer (ZERO allocations)
// ---------------------------------------------------------------------------
function stampGlyphCell(col, row, glyphIdx, fgAbgr, bgAbgr) {
  const bmOff = glyphIdx * GLYPH_H;
  const x0 = col * GLYPH_W;
  const y0 = row * GLYPH_H;
  const u32 = _rastU32;
  for (let py = 0; py < GLYPH_H; py++) {
    const bits = GLYPH_BITMAPS[bmOff + py];
    const rowOff = (y0 + py) * BUF_W + x0;
    u32[rowOff]     = (bits & 16) ? fgAbgr : bgAbgr;
    u32[rowOff + 1] = (bits & 8)  ? fgAbgr : bgAbgr;
    u32[rowOff + 2] = (bits & 4)  ? fgAbgr : bgAbgr;
    u32[rowOff + 3] = (bits & 2)  ? fgAbgr : bgAbgr;
    u32[rowOff + 4] = (bits & 1)  ? fgAbgr : bgAbgr;
  }
}

// ---------------------------------------------------------------------------
// Real-Time 3D dot(N, L) + Analytic Shadow Occlusion Shading Pass
// ---------------------------------------------------------------------------
function render3DCitadelToBuffer(gbuf, layout, heroState, tick, animScale) {
  const t = (tick * animScale) / 60;
  const flkL = evaluateFireFlicker(tick * animScale, 1.7);
  const flkR = evaluateFireFlicker(tick * animScale, 4.3);
  const pPulse = evaluateRunePulse(tick * animScale, 2.2);

  // Jittering flickering brazier point-light origins (60 Hz deterministic)
  const bL = BRAZIERS_3D[0];
  const bR = BRAZIERS_3D[1];
  const lLx = bL.x + Math.sin(t * 7.3 + 1.1) * 0.09 * animScale;
  const lLy = bL.lightY + Math.sin(t * 11.2) * 0.10 * animScale;
  const lLz = bL.z + Math.cos(t * 6.4) * 0.08 * animScale;
  const lLint = 11.8 * (0.80 + flkL * 0.38);

  const lRx = bR.x + Math.sin(t * 6.9 + 3.4) * 0.09 * animScale;
  const lRy = bR.lightY + Math.cos(t * 10.7 + 1.8) * 0.10 * animScale;
  const lRz = bR.z + Math.sin(t * 5.8 + 0.5) * 0.08 * animScale;
  const lRint = 11.2 * (0.80 + flkR * 0.38);

  // Cool cyan mirror portal origin
  const lPx = 0;
  const lPy = 2.48;
  const lPz = PORTAL_Z - 0.65;
  const lPint = 9.4 * (0.86 + pPulse * 0.24);

  // Live hero elemental lantern / weapon spill on stepped stone dais
  const hWorld = layout.heroWorld;
  const [hr, hg, hb] = resolveHeroLanternRgb(heroState);
  const hOn = heroState !== null;

  // Cold moon directional vector (grazes battlements, fluted pillar crests & arch ribs)
  const mLx = 0.28, mLy = 0.72, mLz = -0.63;

  const { gPosX, gPosY, gPosZ, gNormX, gNormY, gNormZ, gAlbR, gAlbG, gAlbB, gMat, gEdge } = gbuf;
  const isTitle = layout.variant === 'title';

  for (let row = 0; row < G_ROWS; row++) {
    for (let col = 0; col < G_COLS; col++) {
      const idx = row * G_COLS + col;
      const mat = gMat[idx];

      // 1. Sky / Night Void Backdrop + 4-Plane Distant Warlock Citadel Spires, Flying Buttresses, Ember Beacons & Chasm Mist
      if (mat === MAT_SKY) {
        const ar = gAlbR[idx], ag = gAlbG[idx], ab = gAlbB[idx];
        let gi = gEdge[idx];
        const mist = row > 12 && row < 58 ? Math.sin(col * 0.065 + t * 0.24 + row * 0.29) * Math.cos(col * 0.038 - row * 0.18) : 0;
        const dim = (isTitle && col < G_COLS * 0.26) ? 0.32 : 1.0;

        // Plane 3: 3 distant colossal gothic Warlock spires + flying buttresses + warm ember beacons
        const spireH0 = 44 - Math.abs(col - 190) * 1.60 - (Math.abs(col - 190) < 2 ? 0 : (Math.abs(col - 190) & 1) * 1.4);
        const spireH1 = 38 - Math.abs(col - 92) * 1.42 - (Math.abs(col - 92) < 2 ? 0 : (Math.abs(col - 92) & 1) * 1.2);
        const spireH2 = 34 - Math.abs(col - 226) * 1.22 - (Math.abs(col - 226) < 2 ? 0 : (Math.abs(col - 226) & 1) * 1.0);
        const spireFloor = 58;
        const inSpire0 = row <= spireFloor && row >= spireFloor - spireH0 && Math.abs(col - 190) < 13;
        const inSpire1 = row <= spireFloor && row >= spireFloor - spireH1 && Math.abs(col - 92) < 12;
        const inSpire2 = row <= spireFloor && row >= spireFloor - spireH2 && Math.abs(col - 226) < 11;
        // Flying buttress ribs arching outward from the tall central Warlock spire
        const inButtress = (row >= 34 && row <= 54) && (
          (col >= 171 && col <= 180 && Math.abs(row - (36 + (180 - col) * 1.4)) < 1.2) ||
          (col >= 200 && col <= 209 && Math.abs(row - (36 + (col - 200) * 1.4)) < 1.2)
        );
        // Distant broken jagged cliff/chasm ridge along the horizon (Plane 2)
        const cliffTop = 50 + Math.round(Math.sin(col * 0.11) * 3.5 + Math.cos(col * 0.27) * 1.8);
        const inCliff = row >= cliffTop && row <= 62;

        if (inSpire0 || inSpire1 || inSpire2 || inButtress) {
          const distZ = inButtress ? 13.0 : (inSpire0 ? 13.5 : (inSpire1 ? 16.0 : 18.5));
          const center = inSpire0 || inButtress ? 190 : (inSpire1 ? 92 : 226);
          const isEdge = inButtress || Math.abs(col - center) > (inSpire0 ? (spireFloor - row < 16 ? 7 : 2) : (spireFloor - row < 14 ? 6 : 2));
          const isLancet = !inButtress && !isEdge && Math.abs(col - center) === 0 && (row % 5 === 0 || row % 5 === 1);
          const isBeacon = !inButtress && (
            (inSpire0 && col === 190 && row === spireFloor - 41) ||
            (inSpire1 && col === 92 && row === spireFloor - 35) ||
            (inSpire2 && col === 226 && row === spireFloor - 31)
          );
          if (isBeacon) {
            const flicker = 0.65 + 0.35 * Math.sin(t * 5.2 + col);
            stampGlyphCell(col, row, GI_PLUS, packAbgr(Math.round(255 * flicker), Math.round(145 * flicker), Math.round(52 * flicker)), packAbgr(18, 10, 12));
            continue;
          }
          const baseR = (isLancet ? 38 : 22) * dim;
          const baseG = (isLancet ? 48 : 30) * dim;
          const baseB = (isLancet ? 84 : 58) * dim;
          const sf = applyDepthPlaneAndFog(baseR, baseG, baseB, 2, distZ, BIOME_FOG_RGB.obsidian_courtyard, 0.095, _citadelFogScratch);
          gi = isLancet ? GI_PIPE : (isEdge ? (col < center ? GI_SLASH : GI_BSLASH) : ((row & 1) === 0 ? GI_COLON : GI_DOT));
          stampGlyphCell(col, row, gi, packAbgr(sf.r + 10, sf.g + 14, sf.b + 24), packAbgr(sf.r >> 1, sf.g >> 1, Math.min(255, (sf.b >> 1) + 6)));
          continue;
        }
        if (inCliff) {
          const sf = applyDepthPlaneAndFog(16 * dim, 22 * dim, 38 * dim, 2, 11.0, BIOME_FOG_RGB.obsidian_courtyard, 0.09, _citadelFogScratch);
          const cGi = row === cliffTop ? GI_CARET : ((col + row) % 3 === 0 ? GI_COLON : GI_DOT);
          stampGlyphCell(col, row, cGi, packAbgr(sf.r + 6, sf.g + 9, sf.b + 16), packAbgr(4, 7, 14));
          continue;
        }

        if (gi === GI_SPACE && mist > 0.70) gi = GI_TILDE;
        const baseRr = Math.min(255, Math.round(ar * 255 * dim));
        const baseGg = Math.min(255, Math.round(ag * 255 * dim));
        const baseBb = Math.min(255, Math.round(ab * 255 * dim));
        const skyDist = row > 26 ? (row - 26) * 0.45 : 0;
        const sf = applyDepthPlaneAndFog(baseRr, baseGg, baseBb, 2, 4.0 + skyDist, BIOME_FOG_RGB.obsidian_courtyard, 0.06, _citadelFogScratch);
        const fg = gi === GI_TILDE ? packAbgr(sf.r + 20, sf.g + 30, sf.b + 46) : packAbgr(sf.r, sf.g, sf.b);
        stampGlyphCell(col, row, gi, fg, packAbgr(3, 4, 8));
        continue;
      }

      // 2. Sleek Vertical Cyan Mirror Portal (uniform micro-cell | : · ~ shimmer — ZERO ghost cutout!)
      if (mat === MAT_PORTAL) {
        const px = gPosX[idx];
        const py = gPosY[idx];
        const edgeN = clamp01(Math.abs(px) / PORTAL_HALF_W);
        const core = 1 - edgeN * edgeN;
        const vertFlow = 0.5 + 0.5 * Math.sin(py * 11.5 - t * 2.8 + Math.abs(px) * 6.5);
        const band = 0.5 + 0.5 * Math.sin(px * 14.0 + Math.sin(py * 3.5 + t * 1.4) * 1.8);
        const energy = clamp01(0.24 + core * 0.56 + vertFlow * 0.16 + band * 0.08 + (pPulse - 0.65) * 0.18);
        const r = Math.min(255, Math.round(12 + Math.pow(energy, 2.3) * 195));
        const g = Math.min(255, Math.round(92 + energy * 160));
        const b = Math.min(255, Math.round(166 + energy * 89));
        let gi = GI_COLON;
        if (edgeN > 0.82) gi = GI_PIPE;
        else if (band > 0.72 && core > 0.32) gi = GI_PIPE;
        else if (vertFlow > 0.84 && (row & 1) === 0) gi = GI_TILDE;
        else if (energy > 0.72) gi = GI_COLON;
        else if (energy > 0.44) gi = GI_DOT;
        else gi = GI_SPACE;
        stampGlyphCell(col, row, gi, packAbgr(r, g, b), packAbgr(r >> 2, g >> 2, Math.min(255, (b >> 1) + 18)));
        continue;
      }

      // 3. Solid 3D Stone / Fluted Pillar / Stepped Dais / Iron Shading (Diablo II chiaroscuro)
      const px = gPosX[idx], py = gPosY[idx], pz = gPosZ[idx];
      const nx = gNormX[idx], ny = gNormY[idx], nz = gNormZ[idx];

      // Deep Diablo II cold ambient + directional moon grazing light
      const moonNdl = Math.max(0, nx * mLx + ny * mLy + nz * mLz);
      const moonBoost = mat === MAT_TOWER ? 0.56 : (mat === MAT_IRON ? 0.42 : (mat === MAT_ARCH ? 0.28 : 0.18));
      let lr = 0.036 + moonNdl * moonBoost * 0.64;
      let lg = 0.052 + moonNdl * moonBoost * 0.78;
      let lb = 0.098 + moonNdl * moonBoost * 1.15;

      // Left Brazier (warm amber #ff9b3d) with real-time 3D dot(N, L) + cylinder shadows
      {
        const dx = lLx - px, dy = lLy - py, dz = lLz - pz;
        const d2 = dx * dx + dy * dy + dz * dz + 0.42;
        if (d2 < 64) {
          const invD = 1 / Math.sqrt(d2);
          const ndl = Math.max(0, nx * dx * invD + ny * dy * invD + nz * dz * invD);
          if (ndl > 0.01) {
            const vis = computeLightVisibility(px, py, pz, lLx, lLy, lLz, hWorld.x, hWorld.z, hOn);
            const att = (lLint / d2) * ndl * vis;
            lr += att * 1.00;
            lg += att * 0.52;
            lb += att * 0.16;
          }
        }
      }

      // Right Brazier (warm amber-orange #ff8528) with real-time 3D dot(N, L) + cylinder shadows
      {
        const dx = lRx - px, dy = lRy - py, dz = lRz - pz;
        const d2 = dx * dx + dy * dy + dz * dz + 0.42;
        if (d2 < 64) {
          const invD = 1 / Math.sqrt(d2);
          const ndl = Math.max(0, nx * dx * invD + ny * dy * invD + nz * dz * invD);
          if (ndl > 0.01) {
            const vis = computeLightVisibility(px, py, pz, lRx, lRy, lRz, hWorld.x, hWorld.z, hOn);
            const att = (lRint / d2) * ndl * vis;
            lr += att * 1.00;
            lg += att * 0.46;
            lb += att * 0.12;
          }
        }
      }

      // Recessed Cyan Mirror Portal area/point rim-light
      {
        const dx = lPx - px, dy = lPy - py, dz = lPz - pz;
        const d2 = dx * dx + dy * dy + dz * dz + 0.72;
        if (d2 < 72) {
          const invD = 1 / Math.sqrt(d2);
          const ndl = Math.max(0, nx * dx * invD + ny * dy * invD + nz * dz * invD);
          if (ndl > 0.01) {
            const vis = computeLightVisibility(px, py, pz, lPx, lPy, lPz, hWorld.x, hWorld.z, hOn);
            const att = (lPint / d2) * ndl * vis;
            lr += att * 0.22;
            lg += att * 0.84;
            lb += att * 1.00;
          }
        }
      }

      // Subtle live hero weapon/lantern spill on the dais steps beneath the hero
      if (hOn) {
        const dx = hWorld.x - px, dy = (hWorld.y + 0.8) - py, dz = hWorld.z - pz;
        const d2 = dx * dx + dy * dy + dz * dz + 0.4;
        if (d2 < 6.5) {
          const invD = 1 / Math.sqrt(d2);
          const ndl = Math.max(0, nx * dx * invD + ny * dy * invD + nz * dz * invD);
          const att = (1.15 / d2) * ndl;
          lr += att * (hr / 255);
          lg += att * (hg / 255);
          lb += att * (hb / 255);
        }
      }

      // Wet-flagstone & dais reflection ripples mirroring portal cyan + brazier amber
      let isRipple = false;
      if ((mat === MAT_FLOOR || mat === MAT_DAIS) && pz < 5.6 && pz > -1.0) {
        const wv = Math.sin(pz * 14.0 - t * 2.1 + px * 3.5);
        if (Math.abs(px) < 1.35 && wv > 0.55) {
          const rf = (1 - Math.abs(px) / 1.35) * 0.34;
          lr += rf * 0.14; lg += rf * 0.72; lb += rf * 1.0;
          isRipple = true;
        } else if (Math.abs(Math.abs(px) - 2.30) < 0.75 && pz < 2.8 && wv > 0.62) {
          lr += 0.28; lg += 0.14; lb += 0.04;
          isRipple = true;
        }
      }

      // Left-edge atmospheric vignette so Title Menu reads crisply with zero harsh box edge
      const menuDim = isTitle
        ? (col < G_COLS * 0.265 ? 0.28 : (col < G_COLS * 0.33 ? 0.28 + ((col - G_COLS * 0.265) / (G_COLS * 0.065)) * 0.72 : 1.0))
        : 1.0;

      // Multi-scale architectural micro-detail breakup (moss/lichen, chipped fissures, carved relief)
      let microGlyph = 0;
      let mr = 1.0, mg = 1.0, mb = 1.0;
      if (mat !== MAT_IRON) {
        const md = sampleArchitecturalMicroDetail(px, py, pz, ASCII_MAT_IDS.STONE, 'obsidian_courtyard', t, _citadelMicroScratch);
        mr = md.tintR;
        mg = md.tintG;
        mb = md.tintB;
        if (md.glyphOverride === 'w' || md.glyphOverride === ';') microGlyph = GI_SEMI;
        else if (md.glyphOverride === ':') microGlyph = GI_COLON;
        else if (md.glyphOverride === '+') microGlyph = GI_PLUS;
      }

      // Multiply by material albedo + micro-detail tint + slight filmic shoulder tone-map
      const albR = gAlbR[idx] * mr;
      const albG = gAlbG[idx] * mg;
      const albB = gAlbB[idx] * mb;
      const cr = Math.min(1, (albR * lr) / (1 + albR * lr * 0.35)) * menuDim;
      const cg = Math.min(1, (albG * lg) / (1 + albG * lg * 0.35)) * menuDim;
      const cb = Math.min(1, (albB * lb) / (1 + albB * lb * 0.35)) * menuDim;

      const lum = cr * 0.299 + cg * 0.587 + cb * 0.114;
      const giOverride = gEdge[idx];
      let gi;
      if (isRipple) gi = lum > 0.38 ? GI_WAVE2 : GI_TILDE;
      else if (giOverride !== 0 && lum > 0.04) gi = giOverride;
      else if (microGlyph !== 0 && lum > 0.09 && lum < 0.72) gi = microGlyph;
      else gi = RAMP_INDICES[Math.min(7, Math.floor(Math.pow(clamp01(lum * 1.25), 0.78) * 7.99))];

      const rawFgR = Math.min(255, Math.round(Math.pow(cr, 0.85) * 255));
      const rawFgG = Math.min(255, Math.round(Math.pow(cg, 0.85) * 255));
      const rawFgB = Math.min(255, Math.round(Math.pow(cb, 0.85) * 255));

      // 3-Plane Z-Depth & Exponential Atmospheric Fog
      const depthPlane = (mat === MAT_PILLAR || pz < 1.5) ? 0 : ((mat === MAT_TOWER || pz > 5.8) ? 2 : 1);
      const distZ = depthPlane === 2 ? Math.max(0, pz - 3.6) : Math.max(0, pz);
      const df = applyDepthPlaneAndFog(rawFgR, rawFgG, rawFgB, depthPlane, distZ, BIOME_FOG_RGB.obsidian_courtyard, 0.095, _citadelFogScratch);
      const fgR = df.r;
      const fgG = df.g;
      const fgB = df.b;

      // Deep solid stone under-tone gives razor-sharp Diablo II mass without muddiness
      const bgScale = mat === MAT_PILLAR ? 0.24 : (mat === MAT_IRON ? 0.18 : 0.22);
      const bgR = Math.min(255, Math.round(fgR * bgScale) + 3);
      const bgG = Math.min(255, Math.round(fgG * bgScale) + 5);
      const bgB = Math.min(255, Math.round(fgB * bgScale) + 10);
      stampGlyphCell(col, row, gi, packAbgr(fgR, fgG, fgB), packAbgr(bgR, bgG, bgB));
    }
  }

  // 4. Stamp Organic Billowing Multi-Stage ASCII Brazier Flames (teardrop tongues, zero triangles!)
  for (let bi = 0; bi < BRAZIERS_3D.length; bi++) {
    const br = BRAZIERS_3D[bi];
    const phase = bi === 0 ? 1.7 : 4.3;
    const baseSc = project3DToScreen(br.x, br.bowlY + 0.04, br.z, layout.cam, G_COLS, G_ROWS);
    const bc = Math.round(baseSc.x);
    const brw = Math.round(baseSc.y);
    const flameH = 16;
    const ft = tick * animScale;
    for (let dy = 0; dy < flameH; dy++) {
      const normH = dy / (flameH - 1);
      // Organic wide teardrop bowl base tapering into swaying licking flame wisps
      const env = Math.sin(Math.pow(normH, 0.55) * Math.PI * 0.92 + 0.25) * (1 - normH * 0.42);
      const halfSpan = Math.max(0, Math.round(5.6 * env));
      const sway = animScale > 0
        ? Math.round((Math.sin(ft * 0.085 + dy * 0.42 + phase) * 1.45 + Math.cos(ft * 0.042 + phase) * 0.55) * Math.pow(normH, 0.85))
        : 0;
      for (let dx = -halfSpan - 1; dx <= halfSpan + 1; dx++) {
        const fc = bc + dx + sway;
        const fr = brw - dy;
        if (fc < 0 || fc >= G_COLS || fr < 0 || fr >= G_ROWS) continue;
        // Organic ragged tongue edge carving (removes crisp geometric triangle edge!)
        const tongueNoise = Math.sin(dy * 0.95 + dx * 1.35 - ft * 0.14 + phase) * 0.5 + 0.5;
        const distN = halfSpan > 0 ? Math.abs(dx) / (halfSpan + 0.6) : 0;
        if (distN > 0.72 + tongueNoise * 0.34) continue;
        if (normH > 0.68 && tongueNoise < (normH - 0.58) * 1.65) continue;
        const normX = halfSpan > 0 ? dx / halfSpan : 0;
        shadeAnsenjeoFireCell(normH, normX, ft * 0.65, phase + dy * 0.4 + dx * 0.7, _brazierFireScratch);
        const gi = FIRE_CHAR_TO_GI[_brazierFireScratch.glyph] ?? GI_HASH;
        const [frg, fgg, fbg] = parseHexRgb(_brazierFireScratch.colorHex);
        // Subtle dark ember bg only at dense hot base so wisps breathe naturally over stone
        const bgKeep = normH < 0.35 ? packAbgr(frg >> 3, fgg >> 3, 2) : packAbgr(18, 8, 6);
        stampGlyphCell(fc, fr, gi, packAbgr(frg, fgg, fbg), bgKeep);
      }
    }
  }

  // 5. Crisp 5x6 Wind-Swept Moss/Grass Tufts along Courtyard Dais & Pillar Crevices (zero blur!)
  const mossAnchors = [
    [96, 98], [104, 100], [118, 95], [134, 96], [150, 99], [166, 96], [182, 99], [198, 97], [212, 100],
    [110, 108], [142, 111], [174, 109], [206, 112],
  ];
  const gt = tick * animScale;
  for (let mi = 0; mi < mossAnchors.length; mi++) {
    const mc = mossAnchors[mi][0];
    const mr = mossAnchors[mi][1];
    const gOut = sampleWindWaveGrassGlyph(mc * 6, mr * 6, gt, 0.72, _citadelGrassScratch);
    const giG = gOut.glyph === '/' ? GI_SLASH : (gOut.glyph === '\\' ? GI_BSLASH : (gOut.glyph === '|' ? GI_PIPE : GI_SEMI));
    const fgG = packAbgr(58, 128 + (gOut.gust > 0.2 ? 32 : 0), 82);
    stampGlyphCell(mc + (gOut.swayX > 1.2 ? 1 : (gOut.swayX < -1.2 ? -1 : 0)), mr, giG, fgG, packAbgr(8, 16, 14));
  }

  // 6. Plane 0: Hanging Fore-Edge Iron Chains & Foreground Warlock Arch Framing (zero UI obstruction!)
  const chainCols = isTitle ? [78, 240, 247] : [18, 24, 232, 238];
  for (let ci = 0; ci < chainCols.length; ci++) {
    const baseC = chainCols[ci];
    const len = 18 + (ci % 3) * 9;
    const sway = animScale > 0 ? Math.round(Math.sin(gt * 0.02 + ci * 1.7) * 0.8) : 0;
    for (let r = 0; r < len; r++) {
      const cc = baseC + (r > 6 ? sway : 0);
      if (cc < 0 || cc >= G_COLS) continue;
      const gCh = (r === len - 1) ? GI_HASH : ((r & 1) === 0 ? GI_PIPE : GI_COLON);
      stampGlyphCell(cc, r, gCh, packAbgr(62, 74, 96), packAbgr(6, 9, 16));
    }
  }

  // 7. Subtle Falling Night Rain / Ash Streaks & Flagstone Splash Glints inside the 256x120 Bitmap Grid
  if (animScale > 0) {
    const rainCount = 22;
    for (let ri = 0; ri < rainCount; ri++) {
      const wp = sampleWeatherParticleCell(ri, gt, G_COLS, G_ROWS, 'obsidian_courtyard', _citadelWeatherScratch);
      const wc = Math.round(wp.x);
      const wr = Math.round(wp.y);
      if (wc < 0 || wc >= G_COLS || wr < 0 || wr >= G_ROWS) continue;
      if (isTitle && wc < G_COLS * 0.26) continue;
      const gW = wp.isSplash
        ? (wp.glyph === '*' ? GI_STAR : GI_DOT)
        : (wp.glyph === "'" ? GI_DOT : (wp.glyph === '|' ? GI_PIPE : GI_SLASH));
      const [wrR, wrG, wrB] = parseHexRgb(wp.colorHex);
      const fgW = packAbgr(wrR, wrG, wrB);
      const bgW = packAbgr(6, 9, 16);
      stampGlyphCell(wc, wr, gW, fgW, bgW);
    }
  }
}

// ---------------------------------------------------------------------------
// Live-Baked Player Hero Sprite Standing Cleanly Before the Portal
// ---------------------------------------------------------------------------
const _DEFAULT_TITLE_APPEARANCE = Object.freeze({
  paletteId: 'obsidian_gold',
  hairColor: 'chestnut',
  hairStyle: 'classic_swept',
  torso: 'runic_surcoat',
  backProp: 'scholar_cape',
  bladeFinish: 'gilded_sun',
});

function drawCanonicalHappiOnStage(ctx, layout, heroState, tick, animScale) {
  const heroBase = heroState?.heroBase === 'sevf' ? 'sevf' : 'sev';
  const rawApp = heroState?.appearance || null;
  const appearance = rawApp
    ? {
        ..._DEFAULT_TITLE_APPEARANCE,
        ...rawApp,
        backProp: rawApp.backProp && rawApp.backProp !== 'none' ? rawApp.backProp : _DEFAULT_TITLE_APPEARANCE.backProp,
        hairColor: rawApp.hairColor || _DEFAULT_TITLE_APPEARANCE.hairColor,
        paletteId: rawApp.paletteId || _DEFAULT_TITLE_APPEARANCE.paletteId,
      }
    : _DEFAULT_TITLE_APPEARANCE;
  const dir = heroState?.dir || 'NE';
  let x = heroState?.x ?? layout.heroAnchor.x;
  let y = heroState?.y ?? layout.heroAnchor.y;
  if (heroState?.x == null && heroState?.y == null && layout.variant === 'title') {
    // Ground Happi dead-center on the live projected 3D sanctuary threshold inside the dark shadowed archway
    const anchor = globalThis.__KIZUNA_TITLE_ANCHORS__?.hero;
    if (anchor && Number.isFinite(anchor.u) && Number.isFinite(anchor.v)) {
      x = layout.W * anchor.u;
      y = layout.H * anchor.v;
    } else {
      x = layout.W * 0.500;
      y = layout.H * 0.648;
    }
  }
  // Unified Global Scale Contract: heroic presence before the grounded sanctuary doorway
  const heightPx = Math.max(108, WORLD_3D_SCALE_CONTRACT.startScreenHeroHeightRatio * layout.s * 1.05);

  const shadow = computeProjectedShadow25D(
    { x, y, heightZ: heroState?.heightZ || 0, radius: 17 * layout.s, heightPx: 62 * layout.s },
    layout.lights,
    tick,
    animScale
  );
  drawEntityContactAndCastShadow(ctx, shadow);

  const probe = sampleLightProbe(layout.probeGrid, x, y);
  const breatheY = animScale > 0 ? Math.sin(tick * 0.052 * animScale) * 1.4 * layout.s : 0;

  const eq = heroState?.equipped || heroState?.equipment || null;
  const rHand = eq?.rightHand || eq?.rightArm || null;
  const lHand = eq?.leftHand || eq?.leftArm || null;
  const bladeFinish = heroState?.bladeFinish || appearance?.bladeFinish || 'citadel_steel';
  const weaponType = heroState?.weaponType || rHand?.type || lHand?.type || 'Sword';
  const element = heroState?.element || rHand?.element || lHand?.element || 'physical';
  const formId = heroState?.formId || heroState?.heroForm || 'base';

  _heroEquipScratch.armorId = eq?.armor?.id || eq?.body?.id || appearance?.equippedArmor || 'none';
  _heroEquipScratch.helmId = eq?.helm?.id || eq?.head?.id || appearance?.equippedHelm || 'none';
  _heroEquipScratch.weaponId = rHand?.id || lHand?.id || weaponType || 'none';
  _heroEquipScratch.bladeFinish = bladeFinish;
  _heroEquipScratch.formId = formId;

  // Prefer authentic painterly ASCII sprite from core_heroes.kpack.json (1,200+ luminous glyphs matching Lina/Frost!)
  let kpackHeroBmp = heroState?.heroBmp || null;
  if (!kpackHeroBmp && heroState?.streamer?.rawPacks?.get) {
    const cPack = heroState.streamer.rawPacks.get('core_heroes');
    const baseKey = heroBase === 'sevf' ? 'hero_sevf' : 'hero_sev';
    const ent = cPack?.entities?.[`${baseKey}_${formId}`] || cPack?.entities?.[`${baseKey}_base`];
    if (ent && cPack?.palette) {
      const safeDir = (ent.poses?.idle?.[dir] || ent.dirs?.[dir]) ? dir : 'N';
      const rle = ent.poses?.idle?.[safeDir] || ent.dirs?.[safeDir] || ent.dirs?.S;
      if (rle && typeof heroState.streamer.getFrameBitmap === 'function') {
        kpackHeroBmp = heroState.streamer.getFrameBitmap('core_heroes', `${ent.id}:idle:${safeDir}:title`, rle, cPack.palette, ENGINE_CONSTANTS.CELL_W, ENGINE_CONSTANTS.CELL_H, {
          bodyOcclusion: 'silhouette_opaque',
          foregroundMinLuma: 72,
          dpr: 2,
        });
      }
    }
  }

  const liveSprite = heroState?.customCanvas
    ? { canvas: heroState.customCanvas, width: heroState.customW || 139, height: heroState.customH || 250, weaponSockets: heroState.weaponSockets || null }
    : (kpackHeroBmp || bakeLiveHeroAsciiSprite(heroBase, appearance, dir, _heroEquipScratch));

  if (liveSprite?.canvas) {
    _titleHeroProxy.x = x;
    _titleHeroProxy.y = (y + breatheY) / FLOOR_SQUASH;
    _titleHeroProxy.heroBase = heroBase;
    _titleHeroProxy.heroForm = formId;
    _titleHeroProxy.facingDir = dir;
    _titleHeroProxy.aimAngle = -Math.PI * 0.5;
    _titleHeroProxy.lastAttackWeaponType = weaponType;
    _titleHeroProxy.animTime = tick * animScale;
    _titleHeroProxy.appearance = appearance;
    _titleHeroProxy.equipment.leftHand = lHand;
    _titleHeroProxy.equipment.rightHand = rHand;
    _titleHeroProxy.equipment.neck = eq?.neck || null;
    _titleHeroProxy.equipment.armor = eq?.armor || eq?.body || null;
    _titleHeroProxy.equipment.helm = eq?.helm || eq?.head || null;
    _titleHeroProxy.stats.weaponType = weaponType;
    _titleHeroProxy.stats.element = element;
    _titleHeroProxy.weaponSockets = heroState?.weaponSockets || liveSprite.weaponSockets || null;
    _titleStateProxy.tick = tick * animScale;

    const isKpack = Boolean(kpackHeroBmp && liveSprite === kpackHeroBmp && !liveSprite.isLiveBakedHero);
    globalThis.__KIZUNA_HERO_DEBUG__ = {
      source: isKpack ? 'kpack' : 'live_baked_ellipsoid',
      surface: 'title',
      packKey: 'core_heroes',
      pose: 'idle',
      dir,
      cellW: ENGINE_CONSTANTS.CELL_W,
      cellH: ENGINE_CONSTANTS.CELL_H,
      foregroundMinLuma: 72,
      visibleBodyPx: Math.round(heightPx),
      frostBenchmarkPx: FROST_VISIBLE_BODY_BENCHMARK.renderedBodyH,
    };
    const refH = isKpack
      ? Math.max(96, Number(liveSprite.height) * 1.02 || 256)
      : (liveSprite.isLiveBakedHero ? 98 : Math.max(48, Number(liveSprite.height) || 98));
    _titleRigHelpers.scaleOverride = Math.max(0.24, (heightPx / refH) * (isKpack ? 0.90 : HERO_DEFAULT_SCALE));
    _titleRigHelpers.scaleOverridePreCompensated = isKpack;
    _titleRigHelpers.showWeaponGlint = Boolean(!isKpack && (lHand || rHand || heroState?.weaponName || weaponType));
    _titleRigHelpers.noRim = false;
    _titleRigHelpers.rimColor = '#03060a';
    _titleRigHelpers.rimWidth = 1.25;
    _titleRigHelpers.rimAlpha = 0.88;

    ctx.save();
    if ('imageSmoothingEnabled' in ctx) ctx.imageSmoothingEnabled = false;
    // Ground-anchored contact occlusion shadow right beneath Happi's boots (keeps archway behind head 100% calm)
    ctx.fillStyle = 'rgba(2, 4, 10, 0.62)';
    ctx.beginPath();
    ctx.ellipse(x, y + 2 * layout.s + breatheY, 26 * layout.s, 8 * layout.s, 0, 0, Math.PI * 2);
    ctx.fill();
    renderHeroAvatarRig(ctx, _titleStateProxy, _titleHeroProxy, heroState?.streamer || null, liveSprite, _titleRigHelpers);

    // Crisp ASCII ground bounce marks flanking Happi's grounded shadow (zero smooth radial gradients!)
    ctx.font = `700 ${Math.max(8, Math.round(9 * layout.s))}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.globalAlpha = 0.34;
    ctx.fillStyle = '#93c5fd';
    ctx.fillText('· : ·', x - 14 * layout.s, y + 4 * layout.s + breatheY);
    ctx.fillStyle = '#fbbf24';
    ctx.fillText('· : ·', x + 14 * layout.s, y + 4 * layout.s + breatheY);
    ctx.globalAlpha = 1;

    const [gr, gg, gb] = resolveHeroLanternRgb(heroState);
    const bfProf = BLADE_FINISH_PROFILES[bladeFinish] || BLADE_FINISH_PROFILES.citadel_steel;
    if (animScale > 0) {
      const glintPhase = 0.5 + 0.5 * Math.sin(tick * 0.09 * animScale);
      ctx.font = `700 ${Math.max(8, Math.round(11 * layout.s))}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.globalAlpha = 0.44 + glintPhase * 0.44;
      ctx.fillStyle = glintPhase > 0.72 ? bfProf.specHex : `rgb(${gr},${gg},${gb})`;
      ctx.fillText(glintPhase > 0.62 ? '*' : '+', x + 22 * layout.s, y - heightPx * 0.52 + breatheY);

      shadeFoliageAsciiCell(x, y, tick * animScale, 0.55, _foliageWindScratch);
      ctx.globalAlpha = 0.44;
      ctx.fillStyle = `rgb(${Math.min(255, probe.r * 1.8 + 44) | 0},${Math.min(255, probe.g * 1.7 + 44) | 0},${Math.min(255, probe.b * 1.7 + 52) | 0})`;
      ctx.fillText(_foliageWindScratch.glyph, x - 20 * layout.s + _foliageWindScratch.leanX * 3, y - heightPx * 0.30 + breatheY);
    }
    ctx.restore();
  }
  return shadow;
}

export function getTitleSceneDiagnostics(width = 1280, height = 720, variant = 'title') {
  const layout = buildCitadelSceneLayout(width, height, variant);
  return {
    variant,
    plateLoaded: true,
    renderer: '3d_analytic_raycast_ascii',
    plateDims: `${G_COLS}×${G_ROWS}`,
    lightGridDims: `${G_COLS}×${G_ROWS}`,
    lightCount: layout.lights.length,
    validation: layout.validation,
    orphanErrorCount: layout.validation.errors.length,
    occluderCount: layout.occluders.length,
    probeCols: layout.probeGrid.cols,
    probeRows: layout.probeGrid.rows,
    probeGridDims: `${layout.probeGrid.cols}×${layout.probeGrid.rows}`,
    lights: layout.lights.map((l) => ({
      lightId: l.lightId,
      lightType: l.lightType,
      mobility: l.mobility,
      heightZ: l.heightZ,
      sourceEntity: l.sourceEntity,
      shadowPolicy: l.shadowPolicy,
      flickerProfile: l.flickerProfile,
    })),
  };
}

/**
 * Renders the true 3D Analytic Raycast / Depth-Normal ASCII Citadel stage.
 */
export function renderCitadelSceneCanvas(ctx, width, height, opts = {}) {
  if (!ctx || !width || !height) return false;
  const W = Math.max(320, Math.round(width));
  const H = Math.max(240, Math.round(height));
  const variant = opts.variant || 'title';
  const tick = Number(opts.tick) || 0;
  const reducedMotion = Boolean(opts.reducedMotion);
  const envAnim = Number.isFinite(opts.envAnimIntensity) ? clamp01(opts.envAnimIntensity) : 1;
  const decorativeVfx = opts.decorativeVfx !== false;
  const animScale = reducedMotion ? 0 : envAnim;

  if ('imageSmoothingEnabled' in ctx) ctx.imageSmoothingEnabled = false;
  const { gbuf, layout } = getOrBakeCitadelStage(variant, W, H);

  // Prefer Real 3D Three.js Cathedral + GPU GLSL Post-Process ASCII Shader (PCFSoftShadowMap + FogExp2);
  // gracefully fall back to the CPU analytic raycast G-buffer in Node / non-WebGL environments.
  const usedWebgl3D = !opts.forceCpuFallback && renderTitleCathedral3D(ctx, W, H, {
    variant,
    tick,
    reducedMotion,
    envAnimIntensity: envAnim,
    hideUi: Boolean(opts.hideUi),
    forceRender: Boolean(opts.forceRender),
    heroState: opts.heroState ?? null,
  });
  if (!usedWebgl3D) {
    if (ensureRasterBuffer()) {
      render3DCitadelToBuffer(gbuf, layout, opts.heroState ?? null, tick, animScale);
      _rastCtx.putImageData(_rastImg, 0, 0);
      ctx.drawImage(_rastCanvas, 0, 0, W, H);
    } else {
      ctx.fillStyle = '#060911';
      ctx.fillRect(0, 0, W, H);
    }
  }

  // Subtle decorative rising embers & dust motes (preserves accessibility toggle & test contract)
  if (decorativeVfx && animScale > 0) {
    ctx.save();
    const t = tick * animScale;
    ctx.font = `700 ${Math.max(8, Math.round(10 * layout.s))}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let bi = 0; bi < 2; bi++) {
      const anch = bi === 0 ? layout.brazierL : layout.brazierR;
      const seed = bi === 0 ? 1.7 : 4.3;
      for (let ei = 0; ei < 8; ei++) {
        const life = ((t * (0.0036 + (ei % 3) * 0.0010) + ei * 0.125 + seed) % 1);
        const ex = anch.x + Math.sin(life * 5.2 + ei * 1.9 + seed) * (10 + life * 26) * layout.s;
        const ey = anch.y - 18 * layout.s - life * H * 0.19;
        const a = Math.sin(life * Math.PI) * 0.85;
        if (a < 0.12) continue;
        ctx.fillStyle = life < 0.42 ? `rgba(254, 240, 138, ${a.toFixed(2)})` : `rgba(249, 115, 22, ${a.toFixed(2)})`;
        ctx.fillText(DUST_GLYPHS[ei & 3], ex, ey);
      }
    }
    for (let di = 0; di < 12; di++) {
      const life = ((t * 0.0014 + di * 0.083) % 1);
      const dx = W * (0.28 + ((di * 0.137 + Math.sin(t * 0.008 + di) * 0.022) % 0.68));
      const dy = H * (0.94 - life * 0.86);
      // Keep the dark sanctuary doorway silhouette behind Happi calm and readable
      if (dx >= W * 0.42 && dx <= W * 0.58 && dy >= H * 0.41 && dy <= H * 0.66) continue;
      const a = Math.sin(life * Math.PI) * 0.42;
      if (a < 0.08) continue;
      ctx.globalAlpha = a;
      ctx.fillStyle = (di % 3 === 0) ? '#7dd3fc' : '#fed7aa';
      ctx.fillText(DUST_GLYPHS[di & 3], dx, dy);
    }
    ctx.globalAlpha = 1;

    // Grounded floorSpill light reflection bands below braziers & mirror portal
    for (const l of layout.lights) {
      if (!l.floorSpill) continue;
      const sp = l.floorSpill;
      const [cr, cg, cb] = l.rgb;
      const breath = 0.5 + 0.5 * Math.sin(t * 0.022 + l.phaseSeed);
      for (let ri = 0; ri < 3; ri++) {
        const wy = sp.y - sp.ry * 0.35 + ri * (sp.ry * 0.38);
        const wx = sp.x + Math.sin(t * 0.018 + ri * 1.9 + l.phaseSeed) * (6 * layout.s);
        const rw = sp.rx * (0.42 - ri * 0.08) * (0.9 + breath * 0.18);
        ctx.fillStyle = `rgba(${cr},${cg},${cb},${(0.08 + breath * 0.07).toFixed(3)})`;
        ctx.fillRect(wx - rw * 0.5, wy, rw, Math.max(1.5, 2.0 * layout.s));
      }
    }
    ctx.restore();
  }

  // Real live-baked player hero sprite facing the portal with rim contour + 38° shadow
  const heroShadow = opts.hideHero ? null : drawCanonicalHappiOnStage(ctx, layout, opts.heroState, tick, animScale);

  if (opts.showLightDiagnostics) {
    drawLightDiagnosticsOverlay(ctx, layout.lights, layout.occluders, layout.probeGrid, heroShadow ? [heroShadow] : []);
  }
  return true;
}

export function clearCitadelSceneCache() {
  _SCENE_CACHE.clear();
}
