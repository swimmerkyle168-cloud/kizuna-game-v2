/**
 * KIZUNA — Real-Time WebGL2 / Three.js GPU GLSL Post-Process ASCII Renderer
 *
 * Converts any rendered 3D Three.js scene (color + depth buffer) into crisp
 * monospace ASCII typography at 60 FPS using:
 *   - HiDPI monospace glyph texture atlas (THREE.NearestFilter — zero blur)
 *   - Luminance density ramp ('  ·:;+=#▓')
 *   - Directional Sobel depth + luminance edge detection ('|', '/', '\', '-', '_')
 *   - Obsidian shadow floor (#030408) with rich per-glyph color preservation
 *   - PCFSoftShadowMap + ACESFilmicToneMapping support
 *   - Graceful no-op fallback in Node.js / headless environments without WebGL2
 *
 * Zero hot-loop heap allocations. Zero imports from /game, /forge, or /engine.
 */

import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  nextShaderRendererId,
  getGlobalShaderDiagnostics,
  subscribeShaderDiagnostics,
  formatShaderErrorReport,
  reportShaderFailure,
  clearShaderFailure,
  validateGlslProgram,
  syncShaderDiagnosticBanner,
} from './shader_diagnostics.mjs';

export {
  getGlobalShaderDiagnostics,
  subscribeShaderDiagnostics,
  formatShaderErrorReport,
  reportShaderFailure,
  clearShaderFailure,
  validateGlslProgram,
  syncShaderDiagnosticBanner,
};

export const ASCII_LUMINANCE_RAMP = '  ·:;+=#▓';
export const ASCII_EDGE_GLYPHS = '|/\\-_';
export const ASCII_ATLAS_GLYPHS = ASCII_LUMINANCE_RAMP + ASCII_EDGE_GLYPHS;
export const ASCII_GLYPH_COUNT = ASCII_ATLAS_GLYPHS.length; // 14 (legacy single-row compatibility)
export const TARGET_MICRO_ASCII_CELLS = 1152000; // Sub-cell micro-sample framebuffer budget (>= 1.152M samples/frame)
export const LEGIBLE_GLYPH_CELL_W = 5; // Fine architectural glyph cell width at 1x DPR (auto 4x6 at >= 1280px)
export const LEGIBLE_GLYPH_CELL_H = 7; // Fine architectural glyph cell height at 1x DPR (auto 4x6 at >= 1280px)

// Canonical Rec.709 luminance weights (standardized across GLSL, JS telemetry, light solver, rasterizer, and KPACK)
export const REC709_LUMA_WEIGHTS = Object.freeze([0.2126, 0.7152, 0.0722]);

export function computeRec709Luminance(r, g, b) {
  return r * 0.2126 + g * 0.7152 + b * 0.0722;
}

export function acesFilmicChannel(x) {
  const v = Math.max(0, x);
  const a = 2.51;
  const b = 0.03;
  const c = 2.43;
  const d = 0.59;
  const e = 0.14;
  return Math.max(0, Math.min(1, (v * (a * v + b)) / (v * (c * v + d) + e)));
}

export function linearToSrgbChannel(c) {
  const v = Math.max(0, Math.min(1, c));
  return v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1.0 / 2.4) - 0.055;
}

export const DEFAULT_ASCII_ATLAS_SIZE = 128;
export const ASCII_ATLAS_PRESETS = Object.freeze([14, 32, 64, 128, 256]);

/**
 * 8 master atlas rows x 16 cols = 128 strictly unique BMP glyphs (zero cross-slot duplicates).
 * Serves as the canonical 128-glyph GPU texture atlas (tAtlas) referenced by all 15 material families.
 */
export const ASCII_MATERIAL_BANKS = Object.freeze([
  Object.freeze({ id: 'stone_masonry',   glyphs: ' ·.,:;+=#%▓░│╱╲─' }),
  Object.freeze({ id: 'wood_timber',     glyphs: '_-~^`\'iI!lH▒║┌┐═' }),
  Object.freeze({ id: 'forged_metal',    glyphs: '017xXTLFEM█▪┃⟋⟍━' }),
  Object.freeze({ id: 'fabric_cloth',    glyphs: '(){}[]cCsSmW┆⧸⧹┄' }),
  Object.freeze({ id: 'foliage_organic', glyphs: '"vVyYwuUnr♣♠┊╰╯┈' }),
  Object.freeze({ id: 'crystal_glass',   glyphs: '<>aAdDkK◇◈◊♦╽◿◺╾' }),
  Object.freeze({ id: 'fire_arcane',     glyphs: '*@$&?zZfjJ✦✹╿◸◹╼' }),
  Object.freeze({ id: 'water_ice',       glyphs: 'oO°≈∼∿◌○◎●◉◐╎╭╮╌' }),
]);

export const ASCII_128_GLYPH_REGISTRY = Object.freeze(
  ASCII_MATERIAL_BANKS.flatMap((bank, bankIndex) =>
    Array.from(bank.glyphs).map((glyph, col) => Object.freeze({
      slot: bankIndex * 16 + col,
      bankIndex,
      bankId: bank.id,
      col,
      role: col >= 12 ? 'directional_edge' : 'tonal_texture',
      glyph,
    }))
  )
);

export const ASCII_128_UNIQUE_GLYPH_COUNT = new Set(ASCII_128_GLYPH_REGISTRY.map((g) => g.glyph)).size;

const _GLYPH_TO_ATLAS_SLOT = new Map(
  ASCII_128_GLYPH_REGISTRY.map((entry) => [entry.glyph, entry])
);

/**
 * 15 Authoritative Material Families (IDs 0..14) passed via the WebGL2 Auxiliary Material-ID G-Buffer (tMatAux).
 * Eliminates fragile post-lit RGB color guessing so shadowed metal stays METAL and lit stone stays STONE.
 */
export const MATERIAL_FAMILIES_15 = Object.freeze([
  'STONE',      // 0
  'METAL',      // 1
  'GOLD',       // 2
  'WOOD',       // 3
  'FABRIC',     // 4
  'LEATHER',    // 5
  'FUR',        // 6
  'FEATHERS',   // 7
  'BONE',       // 8
  'FIRE',       // 9
  'ICE',        // 10
  'WATER',      // 11
  'CRYSTAL',    // 12
  'VEGETATION', // 13
  'ARCANE',     // 14
]);

export const MATERIAL_FAMILY_ID_MAP = Object.freeze(
  Object.fromEntries(MATERIAL_FAMILIES_15.map((name, id) => [name, id]))
);

const _RAW_MATERIAL_FAMILY_BANKS_15 = [
  { id: 0,  family: 'STONE',      primary: ['·', '.', ',', ':', ';', '+', '=', '░', '▒', '#', '%', '▓'],          edges: ['│', '╱', '╲', '─'], accents: ['▪', ' '] },
  { id: 1,  family: 'METAL',      primary: ['·', '-', '=', '1', '7', 'L', 'T', 'x', 'X', 'F', 'E', 'M', '█'],     edges: ['┃', '⟋', '⟍', '━'], accents: ['▪', '0'] },
  { id: 2,  family: 'GOLD',       primary: ['·', ':', '+', '▪', '0', 'T', 'X', '◈', 'M', '$', '✦', '█'],          edges: ['┃', '⟋', '⟍', '━'], accents: ['✹', '♦'] },
  { id: 3,  family: 'WOOD',       primary: ['_', '-', '~', '`', '\'', '^', 'i', 'l', '!', 'I', 'H', '▒'],         edges: ['║', '┌', '┐', '═'], accents: ['=', '░'] },
  { id: 4,  family: 'FABRIC',     primary: ['.', ',', '(', ')', '{', '}', 'c', 's', 'C', 'S', 'm', 'W'],          edges: ['┆', '⧸', '⧹', '┄'], accents: ['[', ']'] },
  { id: 5,  family: 'LEATHER',    primary: ['.', ':', '_', '~', '(', ')', '[', ']', 'n', 'm', '▒'],               edges: ['┆', '⧸', '⧹', '┄'], accents: ['#', '='] },
  { id: 6,  family: 'FUR',        primary: ['`', '\'', '"', '^', 'v', 'r', 'n', 'u', 'w', 'V', 'm', 'W'],         edges: ['┊', '╰', '╯', '┈'], accents: ['y', 'Y'] },
  { id: 7,  family: 'FEATHERS',   primary: ['`', '\'', '~', '^', 'v', 'y', 'f', 'Y', 'V', 'w', '✦'],              edges: ['┊', '╰', '╯', '┈'], accents: ['~', '`'] },
  { id: 8,  family: 'BONE',       primary: ['.', ':', 'i', 'I', 'l', 'c', 'C', 'L', '0', 'O', '█'],               edges: ['│', '╱', '╲', '─'], accents: ['H', '▪'] },
  { id: 9,  family: 'FIRE',       primary: ['`', '^', '~', 'j', 'f', 'z', 'J', 'Z', '*', '&', '✦', '✹'],          edges: ['╿', '◸', '◹', '╼'], accents: ['@', '$'] },
  { id: 10, family: 'ICE',        primary: ['·', '`', '<', '>', '°', 'k', 'K', '◇', '◈', '◊', '♦', '✦'],          edges: ['╽', '◿', '◺', '╾'], accents: ['○', '◌'] },
  { id: 11, family: 'WATER',      primary: ['_', '~', '∼', '∿', '≈', '°', '◌', 'o', '○', 'O', '◎', '◐'],          edges: ['╎', '╭', '╮', '╌'], accents: ['●', '◉'] },
  { id: 12, family: 'CRYSTAL',    primary: ['·', '<', '>', 'a', 'd', 'k', 'A', 'D', 'K', '◇', '◈', '◊', '♦'],     edges: ['╽', '◿', '◺', '╾'], accents: ['✦', '✹'] },
  { id: 13, family: 'VEGETATION', primary: ['"', ',', 'v', 'r', 'u', 'n', 'y', 'w', 'V', 'Y', 'U', '♣'],          edges: ['┊', '╰', '╯', '┈'], accents: ['♠', '▓'] },
  { id: 14, family: 'ARCANE',     primary: ['·', '?', '°', '◌', 'j', 'z', 'Z', '&', '@', '◉', '●', '✦', '✹'],     edges: ['╿', '◸', '◹', '╼'], accents: ['◈', '$'] },
];

function _resolveSlot(ch) {
  const entry = _GLYPH_TO_ATLAS_SLOT.get(ch);
  if (!entry) {
    throw new Error(`Material family glyph "${ch}" is missing from ASCII_128_GLYPH_REGISTRY`);
  }
  return Object.freeze({ glyph: entry.glyph, col: entry.col, row: entry.bankIndex, slot: entry.slot });
}

export const MATERIAL_FAMILY_BANKS_15 = Object.freeze(
  _RAW_MATERIAL_FAMILY_BANKS_15.map((spec) => Object.freeze({
    id: spec.id,
    family: spec.family,
    primary: Object.freeze(spec.primary.slice()),
    edges: Object.freeze(spec.edges.slice()),
    accents: Object.freeze(spec.accents.slice()),
    primarySlots: Object.freeze(spec.primary.map(_resolveSlot)),
    edgeSlots: Object.freeze(spec.edges.map(_resolveSlot)),
    accentSlots: Object.freeze(spec.accents.map(_resolveSlot)),
    primaryCount: spec.primary.length,
  }))
);

export const SHADER_REACHABLE_GLYPH_SLOTS = Object.freeze(
  Array.from(new Set(
    MATERIAL_FAMILY_BANKS_15.flatMap((b) => [
      ...b.primarySlots.map((s) => s.slot),
      ...b.edgeSlots.map((s) => s.slot),
      ...b.accentSlots.map((s) => s.slot),
    ])
  )).sort((a, b) => a - b)
);

export const SHADER_REACHABLE_GLYPH_COUNT = SHADER_REACHABLE_GLYPH_SLOTS.length;

const _MATERIAL_ALIAS_MAP = Object.freeze({
  STONE: 'STONE', STONE_MASONRY: 'STONE', MARBLE: 'STONE', BASALT: 'STONE', BRICK: 'STONE', ROCK: 'STONE', GRANITE: 'STONE', OBSIDIAN: 'STONE', CERAMIC: 'STONE', GLAZED_CERAMIC: 'STONE',
  METAL: 'METAL', IRON: 'METAL', STEEL: 'METAL', BRONZE: 'METAL', COPPER: 'METAL', ARMOR: 'METAL', FORGED_METAL: 'METAL', WEATHERED_IRON: 'METAL', VERDIGRIS_COPPER: 'METAL',
  GOLD: 'GOLD', GILDED: 'GOLD', BRASS: 'GOLD', CROWN: 'GOLD',
  WOOD: 'WOOD', TIMBER: 'WOOD', WOOD_TIMBER: 'WOOD', BARK: 'WOOD', CEDAR: 'WOOD', WALNUT: 'WOOD', DRIFTWOOD: 'WOOD', PLANK: 'WOOD',
  FABRIC: 'FABRIC', CLOTH: 'FABRIC', FABRIC_CLOTH: 'FABRIC', SILK: 'FABRIC', CARPET: 'FABRIC', BANNER: 'FABRIC', TAPESTRY: 'FABRIC', WOVEN_TAPESTRY: 'FABRIC', ROBE: 'FABRIC',
  LEATHER: 'LEATHER', HIDE: 'LEATHER', STRAP: 'LEATHER', BOOT: 'LEATHER', BELT: 'LEATHER',
  FUR: 'FUR', PELT: 'FUR', WOOL: 'FUR', MANE: 'FUR', BEAST: 'FUR',
  FEATHERS: 'FEATHERS', FEATHER: 'FEATHERS', PLUME: 'FEATHERS', WING: 'FEATHERS',
  BONE: 'BONE', IVORY: 'BONE', SKULL: 'BONE', HORN: 'BONE', CHITIN: 'BONE', SKIN: 'BONE',
  FIRE: 'FIRE', FLAME: 'FIRE', EMBER: 'FIRE', MAGMA: 'FIRE', LAVA: 'FIRE', TORCH: 'FIRE',
  ICE: 'ICE', FROST: 'ICE', SNOW: 'ICE', GLACIER: 'ICE',
  WATER: 'WATER', LIQUID: 'WATER', RIVER: 'WATER', POND: 'WATER', PORTAL_WATER: 'WATER', MIST: 'WATER',
  CRYSTAL: 'CRYSTAL', GLASS: 'CRYSTAL', GEM: 'CRYSTAL', JADE: 'CRYSTAL', STAINED_CRYSTAL: 'CRYSTAL', CRYSTAL_GLASS: 'CRYSTAL',
  VEGETATION: 'VEGETATION', FOLIAGE: 'VEGETATION', FOLIAGE_ORGANIC: 'VEGETATION', MOSS: 'VEGETATION', LEAF: 'VEGETATION', LEAVES: 'VEGETATION', GRASS: 'VEGETATION', TREE: 'VEGETATION', BLOSSOM: 'VEGETATION', VINE: 'VEGETATION',
  ARCANE: 'ARCANE', MAGIC: 'ARCANE', PORTAL: 'ARCANE', RUNE: 'ARCANE', VOID: 'ARCANE', AETHER: 'ARCANE', FIRE_ARCANE: 'ARCANE',
});

export function normalizeAsciiMaterialFamily(familyName = 'STONE') {
  const key = String(familyName || 'STONE').trim().toUpperCase().replace(/[^A-Z0-9]+/g, '_');
  const mapped = _MATERIAL_ALIAS_MAP[key] || (MATERIAL_FAMILY_ID_MAP[key] !== undefined ? key : 'STONE');
  return mapped;
}

/**
 * Authoritatively tags a Three.js Material (or material array) with a canonical Wave-1 Material Family ID (0..14).
 */
export function tagAsciiMaterialFamily(material, familyName = 'STONE', opts = {}) {
  if (!material) return material;
  const family = normalizeAsciiMaterialFamily(familyName);
  const id = MATERIAL_FAMILY_ID_MAP[family] ?? 0;
  const list = Array.isArray(material) ? material : [material];
  for (let i = 0; i < list.length; i++) {
    const m = list[i];
    if (!m) continue;
    if (!m.userData) m.userData = {};
    m.userData.asciiMaterialFamily = family;
    m.userData.asciiMaterialId = id;
    if (opts.roughnessOverride !== undefined) {
      m.userData.asciiRoughnessOverride = Math.max(0.04, Math.min(1.0, Number(opts.roughnessOverride)));
    }
  }
  return material;
}

/**
 * One-time load-time Material-ID inference for untagged third-party GLB/Three.js materials,
 * based strictly on authored PBR metadata (name, userData, metalness, roughness, transmission, emissive).
 * NEVER runs per-pixel RGB guessing in the post-process shader.
 */
export function inferAsciiMaterialFamily(material) {
  if (!material) return 'STONE';
  const ud = material.userData || {};
  if (typeof ud.asciiMaterialFamily === 'string' && MATERIAL_FAMILY_ID_MAP[ud.asciiMaterialFamily] !== undefined) {
    return ud.asciiMaterialFamily;
  }
  if (Number.isInteger(ud.asciiMaterialId) && ud.asciiMaterialId >= 0 && ud.asciiMaterialId < MATERIAL_FAMILIES_15.length) {
    return MATERIAL_FAMILIES_15[ud.asciiMaterialId];
  }
  const tagHint = `${material.name || ''} ${ud.pbrKind || ''} ${ud.bank || ''} ${ud.materialKind || ''}`.toLowerCase();
  if (/fire|flame|ember|lava|magma|torch|brazier_glow/.test(tagHint)) return 'FIRE';
  if (/arcane|portal|rune|aether|void|magic|sigil|spirit|soul/.test(tagHint)) return 'ARCANE';
  if (/ice|frost|snow|glacier|icicle/.test(tagHint)) return 'ICE';
  if (/water|pond|stream|pool|ripple|liquid|mirror/.test(tagHint)) return 'WATER';
  if (/crystal|glass|gem|jewel|prism|stained|diamond|jade|lantern_glass/.test(tagHint)) return 'CRYSTAL';
  if (/gold|gilded|brass|crown|trim_gold|halo/.test(tagHint)) return 'GOLD';
  if (/metal|iron|steel|blade|bronze|copper|chain|armor|anvil|verdigris/.test(tagHint)) return 'METAL';
  if (/feather|plume|wing/.test(tagHint)) return 'FEATHERS';
  if (/fur|pelt|wolf|mane|wool|bear/.test(tagHint)) return 'FUR';
  if (/leather|belt|strap|boot|glove|hide|saddle/.test(tagHint)) return 'LEATHER';
  if (/bone|skull|ivory|horn|fang|chitin/.test(tagHint)) return 'BONE';
  if (/fabric|cloth|carpet|runner|banner|tapestry|silk|cloak|robe|cape|scarf|happi/.test(tagHint)) return 'FABRIC';
  if (/wood|timber|bark|trunk|branch|plank|beam|cedar|walnut|oak|crate|sign|bench/.test(tagHint)) return 'WOOD';
  if (/moss|leaf|leaves|foliage|grass|vine|fern|shrub|canopy|tree|blossom|flower|cypress|pine|hedge|bush|flora/.test(tagHint)) return 'VEGETATION';
  if (/stone|marble|basalt|brick|rock|boulder|cobble|slab|pillar|wall|roof|tile|slate|flagstone|masonry/.test(tagHint)) return 'STONE';

  // PBR physical parameter fallback (strictly material parameters, never post-lit pixels)
  const metalness = Number(material.metalness) || 0;
  const roughness = material.roughness !== undefined ? Number(material.roughness) : 0.78;
  const transmission = Number(material.transmission) || 0;
  const emInt = Number(material.emissiveIntensity) || 0;
  const em = material.emissive;
  const col = material.color;

  if (ud.isProceduralFire || (em && emInt >= 0.9 && em.r > 0.55 && em.g > 0.16 && em.b < em.r * 0.65)) return 'FIRE';
  if (em && emInt >= 0.7 && (em.b > 0.40 || (em.r > 0.35 && em.b > 0.35))) return 'ARCANE';
  if (transmission > 0.25 || (material.transparent && roughness < 0.28 && col && col.b > col.r * 1.15)) {
    return (col && col.g > 0.55 && col.b > 0.68 && roughness < 0.22) ? 'ICE' : 'CRYSTAL';
  }
  if (metalness >= 0.55) {
    if (col && col.r > 0.58 && col.g > 0.42 && col.b < 0.30) return 'GOLD';
    return 'METAL';
  }
  if (col) {
    const cMax = Math.max(col.r, col.g, col.b);
    const cMin = Math.min(col.r, col.g, col.b);
    const chroma = cMax - cMin;
    if (col.g > col.r * 1.08 && col.g > col.b * 1.06 && chroma > 0.06 && roughness >= 0.65) return 'VEGETATION';
    if (col.b > col.r * 1.25 && col.g > col.r * 1.12 && roughness < 0.36) return 'WATER';
    if (col.r > col.g * 1.35 && col.r > col.b * 1.20 && roughness >= 0.72) return 'FABRIC';
    if (col.r > col.b * 1.30 && col.g > col.b * 1.08 && roughness >= 0.72 && col.r < 0.65) return 'WOOD';
  }
  return 'STONE';
}

/**
 * Packs all 15 curated Material-Family Glyph Banks into a 32x15 RGBA NearestFilter GPU DataTexture (1,920 bytes).
 *   cols 0..15  -> primary ramp slots (R=atlasCol, G=atlasRow, B=primaryCount, A=255)
 *   cols 16..19 -> directional edge glyphs [V, /, \, H]
 *   cols 20..21 -> local detail / specular accent glyphs [accent0, accent1]
 */
export function createMaterialBankLutTexture() {
  const width = 32;
  const height = MATERIAL_FAMILY_BANKS_15.length; // 15
  const bytes = new Uint8Array(width * height * 4);
  for (let m = 0; m < height; m++) {
    const bank = MATERIAL_FAMILY_BANKS_15[m];
    const pCount = bank.primarySlots.length;
    for (let c = 0; c < 16; c++) {
      const slot = bank.primarySlots[Math.min(pCount - 1, c)];
      const off = (m * width + c) * 4;
      bytes[off] = slot.col;
      bytes[off + 1] = slot.row;
      bytes[off + 2] = pCount;
      bytes[off + 3] = 255;
    }
    for (let e = 0; e < 4; e++) {
      const slot = bank.edgeSlots[e % bank.edgeSlots.length];
      const off = (m * width + 16 + e) * 4;
      bytes[off] = slot.col;
      bytes[off + 1] = slot.row;
      bytes[off + 2] = pCount;
      bytes[off + 3] = 255;
    }
    for (let a = 0; a < 2; a++) {
      const slot = bank.accentSlots[a % bank.accentSlots.length];
      const off = (m * width + 20 + a) * 4;
      bytes[off] = slot.col;
      bytes[off + 1] = slot.row;
      bytes[off + 2] = pCount;
      bytes[off + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(bytes, width, height, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.NoColorSpace;
  tex.flipY = false;
  tex.needsUpdate = true;
  return tex;
}

function _fract(x) {
  return x - Math.floor(x);
}

function _glslHash(x, y) {
  return _fract(Math.sin(x * 127.1 + y * 311.7) * 43758.5453);
}

/**
 * Pure deterministic JS mirror of the GPU multi-factor glyph selection math in ASCII_POST_FRAGMENT_SHADER.
 * Used by BOTH zero-drift runtime telemetry AND automated unit tests so JS telemetry can NEVER diverge from GLSL.
 */
export function evaluateCellGlyphSelection({
  materialId = 0,
  isSky = false,
  isDeepVoid = false,
  linearR = 0,
  linearG = 0,
  linearB = 0,
  exposure = 1.15,
  contrast = 0.88,
  ambientFloor = 0.02,
  edgeThreshold = 0.11,
  normalX = 0,
  normalY = 0,
  roughness = 0.72,
  lgx = 0,
  lgy = 0,
  dgx = 0,
  dgy = 0,
  dLap = 0,
  normalCurvature = 0,
  minNormDot = 1.0,
  isFlatFloor = false,
  cellX = 0,
  cellY = 0,
  depthNorm = 0.1,
} = {}) {
  const matId = Math.max(0, Math.min(MATERIAL_FAMILY_BANKS_15.length - 1, Math.round(materialId)));
  const bank = MATERIAL_FAMILY_BANKS_15[matId];
  const tmR = acesFilmicChannel(linearR * exposure);
  const tmG = acesFilmicChannel(linearG * exposure);
  const tmB = acesFilmicChannel(linearB * exposure);
  const srgbR = linearToSrgbChannel(tmR);
  const srgbG = linearToSrgbChannel(tmG);
  const srgbB = linearToSrgbChannel(tmB);
  const lum = computeRec709Luminance(srgbR, srgbG, srgbB);

  const cellStipple = _fract(Math.sin(cellX * 12.9898 + cellY * 78.233) * 43758.5453);
  if (isSky || isDeepVoid) {
    const slot = (isDeepVoid && cellStipple > 0.94)
      ? MATERIAL_FAMILY_BANKS_15[0].primarySlots[0]
      : MATERIAL_FAMILY_BANKS_15[0].accentSlots[1];
    return {
      materialId: matId,
      family: bank.family,
      glyphCol: slot.col,
      bankRow: slot.row,
      atlasSlot: slot.slot,
      glyph: slot.glyph,
      mode: isDeepVoid ? 'void' : 'sky',
      lum,
    };
  }

  const lEdge = Math.hypot(lgx, lgy);
  const dEdge = dLap;
  const gx = dEdge > lEdge ? dgx : lgx;
  const gy = dEdge > lEdge ? dgy : lgy;
  const absX = Math.abs(gx);
  const absY = Math.abs(gy);

  const nLenSq = normalX * normalX + normalY * normalY;
  const nz = Math.sqrt(Math.max(0, 1.0 - Math.min(1.0, nLenSq)));
  const fresnelRim = Math.pow(1.0 - nz, 2.0);
  const normalSlope = normalX * 0.14 - normalY * 0.10;

  // WORLD_POSITION & cell-stable non-periodic spatial variation
  const posX = cellX * 0.19 + depthNorm * 3.7;
  const posY = cellY * 0.19 - depthNorm * 2.3;
  const nix = Math.floor(posX);
  const niy = Math.floor(posY);
  const fx = posX - nix;
  const fy = posY - niy;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const ha = _glslHash(nix, niy);
  const hb = _glslHash(nix + 1, niy);
  const hc = _glslHash(nix, niy + 1);
  const hd = _glslHash(nix + 1, niy + 1);
  const smoothWave = (ha * (1 - sx) + hb * sx) * (1 - sy) + (hc * (1 - sx) + hd * sx) * sy;
  const patchHash = smoothWave * 0.58 + cellStipple * 0.42;

  const rClamped = Math.max(0.04, Math.min(1.0, roughness));
  const baseSurfaceLift = Math.max(ambientFloor, 0.06);
  const boostedLum = Math.max(
    0.04,
    Math.min(0.999, Math.pow(Math.max(0, lum), Math.max(0.58, contrast * 0.96)) * 1.06 + baseSurfaceLift * 0.45)
  );
  const curvatureCue = Math.min(0.14, dLap * 0.14 + normalCurvature * 0.18);
  const anisoCue = absX > absY * 1.45 ? 0.03 : (absY > absX * 1.45 ? -0.03 : 0.0);
  const roughGrain = (smoothWave - 0.5) * (0.03 + 0.09 * rClamped);
  const multiCueIndex = Math.max(
    0.0,
    Math.min(0.999, boostedLum * 0.88 + curvatureCue * 0.22 + normalSlope * 0.65 + anisoCue + roughGrain)
  );

  // Tier 1 (coherent outer depth jump) + Tier 2 (major geometric normal crease); synced with GLSL thresholds
  const isVegetationMat = matId === 13;
  const isStructCrease = !isVegetationMat && !isFlatFloor && (normalCurvature > 0.84 || minNormDot < 0.62);
  const isEdge = !isVegetationMat && (dEdge > edgeThreshold * 2.15 || isStructCrease) && depthNorm < 0.992;
  const horizBias = Math.abs(normalY) > 0.58 && absY >= absX * 0.65;
  let slot;
  let mode = 'primary';
  if (isEdge) {
    let eIdx = 0;
    if (horizBias) eIdx = 3;
    else if (absX > absY * 1.60) eIdx = 0;
    else if (absY > absX * 1.60) eIdx = 3;
    else eIdx = (gx * gy > 0) ? 2 : 1;
    slot = bank.edgeSlots[eIdx];
    mode = 'edge';
  } else if (
    matId > 1.5 && Math.abs(matId - 13.0) > 0.5 &&
    ((1.0 - rClamped) * fresnelRim > 0.44 && lum > 0.54)
  ) {
    const aIdx = patchHash > 0.88 ? 1 : 0;
    slot = bank.accentSlots[aIdx];
    mode = 'accent';
  } else {
    let pIdx;
    if (matId === 0 && isFlatFloor) {
      // Calm floor paving grammar stays strictly inside ['·', '.', ',', ':', ';'] (0..4)
      const floorCue = Math.min(0.999, 0.10 + multiCueIndex * 0.90);
      pIdx = Math.max(0, Math.min(4, Math.floor(floorCue * 4.85)));
    } else {
      // Solid-Material Density Floor: deep shadow crevices breathe sparsely, while lit solid 3D surfaces
      // step onto full-bodied structural ASCII glyphs so materials read solid without painted cell boxes.
      const solidFloorT = Math.max(0, Math.min(1, (lum - 0.045) / 0.16));
      const maxMinCol = 1.0;
      const solidMinCol = solidFloorT * Math.min(Math.max(0, bank.primaryCount - 3), maxMinCol);
      const shapedCue = matId === 0
        ? Math.max(0, Math.min(0.999, Math.pow(Math.max(0, multiCueIndex), 0.96)))
        : multiCueIndex;
      const mappedCol = solidMinCol + shapedCue * Math.max(1, bank.primaryCount - 1 - solidMinCol);
      pIdx = Math.max(0, Math.min(bank.primaryCount - 1, Math.floor(mappedCol)));
    }
    slot = bank.primarySlots[pIdx];
  }

  return {
    materialId: matId,
    family: bank.family,
    glyphCol: slot.col,
    bankRow: slot.row,
    atlasSlot: slot.slot,
    glyph: slot.glyph,
    mode,
    lum,
  };
}

/**
 * Fine-ornament companion banks used when the 256-glyph (16x16) atlas preset is selected.
 */
export const ASCII_ORNAMENT_BANKS = Object.freeze([
  Object.freeze({ id: 'stone_ornament',   glyphs: '  ·:░▒+╬#▓█▓║/\\═' }),
  Object.freeze({ id: 'wood_ornament',    glyphs: '  ._-=≡+╪#▓█║/\\═' }),
  Object.freeze({ id: 'metal_ornament',   glyphs: '  ·:+xX╬*#█▓║/\\═' }),
  Object.freeze({ id: 'fabric_ornament',  glyphs: '  ·,~≈cCmM#@|/\\~' }),
  Object.freeze({ id: 'foliage_ornament', glyphs: '  .,`";yYvW▓|/\\_' }),
  Object.freeze({ id: 'crystal_ornament', glyphs: '  ·`<>^vX*♦◊|/\\-' }),
  Object.freeze({ id: 'fire_ornament',    glyphs: '  ·`~^zZ%#@*|/\\~' }),
  Object.freeze({ id: 'water_ornament',   glyphs: '  ._~≈=oO0*█|/\\~' }),
]);

/**
 * Resolves a valid progressive atlas layout (14, 32, 64, 128, or 256 glyphs) into
 * deterministic rows of equal column width for 2D GPU NearestFilter sampling.
 */
export function resolveAsciiAtlasSpec(atlasSize = DEFAULT_ASCII_ATLAS_SIZE) {
  const n = Number(atlasSize);
  if (n <= 14) {
    return {
      preset: 14,
      cols: ASCII_ATLAS_GLYPHS.length,
      rows: 1,
      count: ASCII_ATLAS_GLYPHS.length,
      toneCount: ASCII_LUMINANCE_RAMP.length,
      edgeStart: ASCII_LUMINANCE_RAMP.length,
      banks: Object.freeze([Object.freeze({ id: 'legacy_14', glyphs: ASCII_ATLAS_GLYPHS })]),
    };
  }
  if (n <= 32) {
    const banks = Object.freeze([ASCII_MATERIAL_BANKS[0], ASCII_MATERIAL_BANKS[4]]);
    return { preset: 32, cols: 16, rows: 2, count: 32, toneCount: 12, edgeStart: 12, banks };
  }
  if (n <= 64) {
    const banks = Object.freeze([
      ASCII_MATERIAL_BANKS[0],
      ASCII_MATERIAL_BANKS[4],
      ASCII_MATERIAL_BANKS[2],
      ASCII_MATERIAL_BANKS[6],
    ]);
    return { preset: 64, cols: 16, rows: 4, count: 64, toneCount: 12, edgeStart: 12, banks };
  }
  if (n >= 256) {
    const banks = Object.freeze([...ASCII_MATERIAL_BANKS, ...ASCII_ORNAMENT_BANKS]);
    return { preset: 256, cols: 16, rows: 16, count: 256, toneCount: 12, edgeStart: 12, banks };
  }
  return {
    preset: 128,
    cols: 16,
    rows: 8,
    count: 128,
    toneCount: 12,
    edgeStart: 12,
    banks: ASCII_MATERIAL_BANKS,
  };
}

const _studioEnvCache = new WeakMap();

/**
 * Applies a unified Three.js RoomEnvironment PMREM reflection map to any scene
 * rendered by a given WebGLRenderer (cached per renderer to avoid duplicate GPU targets).
 * Ensures bronze, steel, carved jade, wet stone, and glazed tiles share identical PBR response
 * across Start Screen, Citadel, all 5 Biomes, Boss Sandbox, Character Forge, Item Forge & Catalog.
 */
export function applyUnifiedStudioEnvironment(renderer, scene, opts = {}) {
  if (!renderer || !scene) return null;
  try {
    let envTex = _studioEnvCache.get(renderer);
    if (!envTex) {
      const pmrem = new THREE.PMREMGenerator(renderer);
      const room = new RoomEnvironment();
      const rt = pmrem.fromScene(room, 0.04);
      envTex = rt.texture;
      if (typeof room.dispose === 'function') room.dispose();
      pmrem.dispose();
      _studioEnvCache.set(renderer, envTex);
    }
    scene.environment = envTex;
    if ('environmentIntensity' in scene) {
      scene.environmentIntensity = Number(opts.intensity) || 0.72;
    }
    return envTex;
  } catch (_) {
    return null;
  }
}

/**
 * Computes the reconciled GPU ASCII grid metrics, cleanly separating:
 *   1. Legible Glyph Grid (`gridCols x gridRows` at `>= 6x8` physical px/cell so every
 *      material glyph stroke from the 12x16 2:1 supersampled atlas is physically crisp and distinguishable).
 *   2. Sub-Cell Micro-Sample Framebuffer Budget (`framebufferWidth x framebufferHeight >= 1,152,000`
 *      on main viewports so every legible glyph integrates dense sub-cell scene micro-samples without
 *      violating Shannon-Nyquist glyph legibility or exceeding integrated-GPU fill-rate budgets).
 */
export function computeMicroAsciiGrid(width, height, opts = {}) {
  const w = Math.max(48, Math.round(Number(width) || 1440));
  const h = Math.max(48, Math.round(Number(height) || 900));
  const dpr = Math.max(1, Math.min(2, Number(opts.dpr) || 1));
  const useDynamic = opts.dynamicGrid !== false && w >= 320 && h >= 200;

  const defaultCellW = w >= 1280 ? 4 : LEGIBLE_GLYPH_CELL_W;
  const defaultCellH = w >= 1280 ? 6 : LEGIBLE_GLYPH_CELL_H;
  const targetCellW = Math.max(4, Number(opts.legibleCellW || opts.cellW) || defaultCellW);
  const targetCellH = Math.max(6, Number(opts.legibleCellH || opts.cellH) || defaultCellH);
  const intCellW = Math.max(4, Math.round(targetCellW));
  const intCellH = Math.max(6, Math.round(targetCellH));

  let framebufferWidth = Math.round(w * dpr);
  let framebufferHeight = Math.round(h * dpr);
  let gridCols;
  let gridRows;
  if (useDynamic) {
    const targetSamples = Math.max(1100000, Math.round(Number(opts.targetCells) || TARGET_MICRO_ASCII_CELLS));
    const currentSamples = framebufferWidth * framebufferHeight;
    if (currentSamples < targetSamples) {
      const scale = Math.sqrt(targetSamples / Math.max(1, currentSamples));
      framebufferWidth = Math.min(1920, Math.ceil(framebufferWidth * scale));
      framebufferHeight = Math.min(1200, Math.ceil(framebufferHeight * scale));
    } else {
      framebufferWidth = Math.min(2240, framebufferWidth);
      framebufferHeight = Math.min(1440, framebufferHeight);
    }
    // Snap framebuffer dimensions to EXACT integer multiples of (snapCellW x snapCellH)
    // so every ASCII glyph maps 1:1 to physical pixels with ZERO fractional sub-pixel moiré or glitching,
    // while scaling integer cell size on upscaled small viewports (<1280px) so glyphs remain >= 6x8px legible.
    const fbScaleX = framebufferWidth / Math.max(1, w);
    const fbScaleY = framebufferHeight / Math.max(1, h);
    const snapCellW = w >= 1280 ? intCellW : Math.max(6, Math.round(targetCellW * Math.max(1, fbScaleX)));
    const snapCellH = w >= 1280 ? intCellH : Math.max(8, Math.round(targetCellH * Math.max(1, fbScaleY)));
    const maxCols = Math.max(16, Math.floor(2240 / snapCellW));
    const maxRows = Math.max(12, Math.floor(1440 / snapCellH));
    gridCols = Math.max(16, Math.min(maxCols, Math.round(framebufferWidth / snapCellW)));
    gridRows = Math.max(12, Math.min(maxRows, Math.round(framebufferHeight / snapCellH)));
    if (gridCols * snapCellW * gridRows * snapCellH < targetSamples) {
      const bump = Math.sqrt(targetSamples / Math.max(1, gridCols * snapCellW * gridRows * snapCellH));
      gridCols = Math.min(maxCols, Math.ceil(gridCols * bump));
      gridRows = Math.min(maxRows, Math.ceil(gridRows * bump));
    }
    framebufferWidth = gridCols * snapCellW;
    framebufferHeight = gridRows * snapCellH;
  } else {
    const physCellW = targetCellW * (framebufferWidth / Math.max(1, w));
    const physCellH = targetCellH * (framebufferHeight / Math.max(1, h));
    gridCols = Math.max(16, Math.round(framebufferWidth / physCellW));
    gridRows = Math.max(12, Math.round(framebufferHeight / physCellH));
  }
  const pixelsPerCellX = Number((framebufferWidth / gridCols).toFixed(4));
  const pixelsPerCellY = Number((framebufferHeight / gridRows).toFixed(4));
  const glyphCellCount = gridCols * gridRows;
  const microSampleCount = framebufferWidth * framebufferHeight;

  return {
    width: w,
    height: h,
    framebufferWidth,
    framebufferHeight,
    microSampleCount,
    gridCols,
    gridRows,
    glyphCellCount,
    pixelsPerCellX,
    pixelsPerCellY,
    legibleCellW: targetCellW,
    legibleCellH: targetCellH,
    // Reconciled legacy field aliases:
    cols: gridCols,
    rows: gridRows,
    totalCells: microSampleCount,
    cellW: pixelsPerCellX,
    cellH: pixelsPerCellY,
    bufferW: framebufferWidth,
    bufferH: framebufferHeight,
    bufCellW: pixelsPerCellX,
    bufCellH: pixelsPerCellY,
    dynamicGrid: useDynamic,
  };
}

export const SHADER_PASS_MODES = Object.freeze([
  'FINAL_ASCII',
  'LIT_3D_PBR',
  'NORMALS_AND_DEPTH',
  'GLYPH_ATLAS_DIAGNOSTIC',
]);

let _globalShaderPassMode = 'FINAL_ASCII';

export function getActiveShaderPassMode() {
  return _globalShaderPassMode;
}

export function setActiveShaderPassMode(mode) {
  const m = String(mode || '').toUpperCase();
  if (SHADER_PASS_MODES.includes(m)) {
    _globalShaderPassMode = m;
  }
  return _globalShaderPassMode;
}

export function cycleActiveShaderPassMode() {
  const idx = SHADER_PASS_MODES.indexOf(_globalShaderPassMode);
  const next = SHADER_PASS_MODES[(idx + 1) % SHADER_PASS_MODES.length];
  _globalShaderPassMode = next;
  return next;
}

// ---------------------------------------------------------------------------
// Seamless Procedural PBR Texture Maps (256x256 Normal / Roughness / AO)
// ---------------------------------------------------------------------------
export const PBR_MAP_KINDS = Object.freeze([
  'stone_brick',
  'cracked_basalt',
  'carved_marble',
  'weathered_iron',
  'wood',
  'moss',
  'verdigris_copper',
  'glazed_ceramic',
  'woven_tapestry',
  'stained_crystal',
]);

const _pbrMapCache = new Map();

function tileHash(x, y, period, seed) {
  const tx = ((x % period) + period) % period;
  const ty = ((y % period) + period) % period;
  let n = Math.imul(tx, 374761393) + Math.imul(ty, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) | 0;
  n = Math.imul(n, 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function tileValueNoise(u, v, period, seed) {
  const x = u * period;
  const y = v * period;
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const a = tileHash(ix, iy, period, seed);
  const b = tileHash(ix + 1, iy, period, seed);
  const c = tileHash(ix, iy + 1, period, seed);
  const d = tileHash(ix + 1, iy + 1, period, seed);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}

function tileFbm(u, v, basePeriod, octaves, seed) {
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  let p = basePeriod;
  for (let i = 0; i < octaves; i++) {
    sum += amp * tileValueNoise(u, v, p, seed + i * 31);
    norm += amp;
    amp *= 0.5;
    p *= 2;
  }
  return norm > 0 ? sum / norm : 0.5;
}

/**
 * Generates and caches seamless tileable 256x256 DataTextures for PBR workflows:
 *   - normalMap: tangent-space Sobel normal map encoded in RGB [0..255]
 *   - roughnessMap: physically grounded roughness stored in RGBA
 *   - aoMap: ambient occlusion darkening crevices/mortar seams
 *
 * Safe to call in Node.js unit tests (returns plain typed arrays + DataTextures).
 */
export function createProceduralPbrMaps(kind = 'stone_brick', opts = {}) {
  const resolvedKind = PBR_MAP_KINDS.includes(kind) ? kind : 'stone_brick';
  const size = Math.max(32, Math.min(256, Math.round(Number(opts.size) || 128)));
  const seed = Number.isFinite(opts.seed) ? (opts.seed | 0) : 0;
  const cracks = Math.max(0, Math.min(1, Number(opts.cracks) || 0));
  const chips = Math.max(0, Math.min(1, Number(opts.chips) || 0));
  const variant = typeof opts.variant === 'string' ? opts.variant : '';
  const hasCustomVar = Boolean(seed || cracks || chips || variant);
  const cacheKey = hasCustomVar
    ? `${resolvedKind}:${size}:s${seed}:c${Math.round(cracks * 10)}:k${Math.round(chips * 10)}:${variant}`
    : `${resolvedKind}:${size}`;
  if (!opts.noCache && _pbrMapCache.has(cacheKey)) {
    return _pbrMapCache.get(cacheKey);
  }

  const height = new Float32Array(size * size);
  const rough = new Float32Array(size * size);
  const ao = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const idx = y * size + x;
      let h = 0.5;
      let r = 0.84;
      let a = 1.0;

      if (resolvedKind === 'stone_brick') {
        const rows = variant === 'ashlar_large' ? 3 : 4;
        const cols = variant === 'ashlar_large' ? 2 : 4;
        const rowF = v * rows;
        const rowI = Math.floor(rowF);
        const lv = rowF - rowI;
        const uOff = (rowI & 1) ? 0.5 : 0.0;
        const colF = ((u + uOff) % 1) * cols;
        const lu = colF - Math.floor(colF);
        const mortarX = Math.min(lu, 1 - lu) * 2.0;
        const mortarY = Math.min(lv, 1 - lv) * 2.0;
        // Crisp narrow mortar groove with flat weathered interior face (no pyramid bevel illusion)
        const grooveX = mortarX < 0.055 ? mortarX / 0.055 : 1.0;
        const grooveY = mortarY < 0.065 ? mortarY / 0.065 : 1.0;
        let blockMask = Math.min(grooveX, grooveY);
        const brickTint = tileHash(Math.floor(colF), rowI, 12, 17 + seed) * 0.16;
        const grain = tileFbm(u, v, 10, 4, 41 + seed);
        const pit = tileFbm(u, v, 20, 2, 97 + seed);
        const crevice = pit < 0.28 ? (0.28 - pit) * 1.15 : 0;
        // Optional chipped corner / weathered diagonal fissure for distinct architectural variants
        let crackCut = 0;
        if (cracks > 0) {
          const cf = tileFbm(u, v, 8, 3, 193 + seed);
          const ridge = Math.abs(cf * 2 - 1);
          if (ridge < 0.06 + cracks * 0.055) crackCut = (1 - ridge / (0.06 + cracks * 0.055)) * 0.42 * cracks;
        }
        if (chips > 0) {
          const cDist = Math.min(lu, 1 - lu) + Math.min(lv, 1 - lv);
          const cNoise = tileHash(Math.floor(colF), rowI, 16, 211 + seed);
          if (cNoise > 0.45 && cDist < 0.20 * chips) blockMask *= Math.max(0.25, cDist / (0.20 * chips));
        }
        h = (0.28 + 0.54 * blockMask) * (0.84 + grain * 0.18 + brickTint) - crevice * 0.12 - crackCut;
        r = 0.78 + (1 - blockMask) * 0.16 + (1 - grain) * 0.08 + crackCut * 0.35;
        a = Math.max(0.18, 0.52 + 0.48 * Math.pow(blockMask, 0.45) - crevice * 0.16 - crackCut * 0.45);
      } else if (resolvedKind === 'cracked_basalt') {
        const n1 = tileFbm(u, v, 6, 4, 13 + seed);
        const n2 = tileFbm(u, v, 12, 3, 59 + seed);
        // Ridged crack veins (non-periodic swirling noise — zero Moire!)
        const ridgeA = Math.abs(n1 * 2 - 1);
        const ridgeB = Math.abs(n2 * 2 - 1);
        const crack = Math.min(ridgeA, ridgeB);
        const crackThresh = 0.085 + cracks * 0.04;
        const crackMask = crack < crackThresh ? crack / crackThresh : 1.0;
        h = 0.22 + 0.62 * crackMask * (0.70 + n1 * 0.35);
        r = 0.68 + (1 - crackMask) * 0.28 + n2 * 0.10;
        a = 0.36 + 0.64 * Math.pow(crackMask, 0.65);
      } else if (resolvedKind === 'carved_marble') {
        const base = tileFbm(u, v, 4, 4, 23 + seed);
        const veinRaw = Math.sin((u * 2.0 + v * 1.0 + base * 2.6 + seed * 0.37) * Math.PI * 2.0) * 0.5 + 0.5;
        const vein = Math.pow(veinRaw, 4.0);
        const tileU = Math.min(u, 1 - u) * 2.0;
        const tileV = Math.min(v, 1 - v) * 2.0;
        const seam = Math.min(1, Math.min(tileU / 0.05, tileV / 0.05));
        let crackCut = 0;
        if (cracks > 0) {
          const cf = Math.abs(tileFbm(u, v, 7, 3, 307 + seed) * 2 - 1);
          if (cf < 0.05 + cracks * 0.045) crackCut = (1 - cf / (0.05 + cracks * 0.045)) * 0.36 * cracks;
        }
        h = (0.55 + base * 0.22 - vein * 0.14 - crackCut) * (0.35 + 0.65 * seam);
        r = 0.30 + vein * 0.35 + (1 - seam) * 0.45 + crackCut * 0.45;
        a = Math.max(0.22, 0.56 + 0.44 * seam - vein * 0.10 - crackCut * 0.42);
      } else if (resolvedKind === 'weathered_iron') {
        const broad = tileFbm(u, v, 6, 3, 73 + seed);
        const pit = tileFbm(u, v, 16, 3, 109 + seed);
        const scratch = tileValueNoise(u * 0.5, v * 4.0, 16, 131 + seed);
        const rust = pit > 0.62 ? (pit - 0.62) * 1.8 : 0;
        h = 0.50 + (broad - 0.5) * 0.28 + (scratch - 0.5) * 0.12 - rust * 0.15;
        r = 0.34 + rust * 0.48 + (1 - broad) * 0.14;
        a = 0.68 + broad * 0.28 - rust * 0.22;
      } else if (resolvedKind === 'wood') {
        const grainFreq = variant === 'driftwood' ? 14.0 : (variant === 'walnut' ? 8.5 : 10.0);
        const warp = tileFbm(u, v, 4, 3, 149 + seed);
        const ring = Math.sin((u * grainFreq + warp * 3.8 + seed * 0.41) * Math.PI) * 0.5 + 0.5;
        const plankCount = variant === 'walnut' ? 3.0 : (variant === 'driftwood' ? 5.0 : 4.0);
        const plankV = (v * plankCount) % 1;
        const seam = Math.min(1, Math.min(plankV, 1 - plankV) / 0.07);
        const knot = Math.max(0, 1 - Math.hypot((u - 0.35 - (seed % 5) * 0.08) * 5.0, (v - 0.52) * 8.0));
        h = (0.35 + ring * 0.42 + warp * 0.18 - knot * 0.16) * (0.40 + 0.60 * seam);
        r = 0.66 + (1 - ring) * 0.22 + (variant === 'driftwood' ? 0.10 : 0);
        a = 0.48 + 0.52 * seam * (0.78 + ring * 0.22 - knot * 0.20);
      } else if (resolvedKind === 'verdigris_copper') {
        const hammered = tileFbm(u, v, 8, 3, 223);
        const patina = tileFbm(u, v, 14, 4, 241);
        const seamU = Math.min((u * 2) % 1, 1 - ((u * 2) % 1)) * 2.0;
        const seamMask = seamU < 0.05 ? seamU / 0.05 : 1.0;
        const oxidation = patina > 0.52 ? (patina - 0.52) * 1.9 : 0;
        h = (0.48 + hammered * 0.24 - oxidation * 0.14) * (0.55 + 0.45 * seamMask);
        r = 0.26 + oxidation * 0.56 + (1 - seamMask) * 0.20;
        a = 0.62 + seamMask * 0.34 - oxidation * 0.18;
      } else if (resolvedKind === 'glazed_ceramic') {
        const tiles = 6;
        const lu = (u * tiles) % 1;
        const lv = (v * tiles) % 1;
        const gx = Math.min(lu, 1 - lu) * 2.0;
        const gy = Math.min(lv, 1 - lv) * 2.0;
        const grout = Math.min(gx < 0.08 ? gx / 0.08 : 1.0, gy < 0.08 ? gy / 0.08 : 1.0);
        const craze = tileFbm(u, v, 12, 3, 257);
        const dome = Math.sin(lu * Math.PI) * Math.sin(lv * Math.PI);
        h = (0.34 + 0.50 * grout) * (0.86 + dome * 0.14 + (craze - 0.5) * 0.06);
        r = 0.18 + (1 - grout) * 0.72 + craze * 0.08;
        a = 0.46 + 0.54 * Math.pow(grout, 0.55);
      } else if (resolvedKind === 'woven_tapestry') {
        const warp = Math.sin(u * Math.PI * 32.0) * 0.5 + 0.5;
        const weft = Math.sin(v * Math.PI * 32.0) * 0.5 + 0.5;
        const brocade = tileFbm(u, v, 8, 3, 271);
        const weave = (Math.floor(u * 16) + Math.floor(v * 16)) & 1 ? warp : weft;
        h = 0.32 + weave * 0.34 + brocade * 0.26;
        r = 0.80 + (1 - weave) * 0.16;
        a = 0.56 + weave * 0.26 + brocade * 0.16;
      } else if (resolvedKind === 'stained_crystal') {
        const facetA = tileFbm(u, v, 6, 3, 283);
        const facetB = Math.abs(Math.sin((u * 4.0 + v * 4.0) * Math.PI));
        const leadU = Math.min((u * 4) % 1, 1 - ((u * 4) % 1)) * 2.0;
        const leadV = Math.min((v * 4) % 1, 1 - ((v * 4) % 1)) * 2.0;
        const lead = Math.min(leadU < 0.07 ? leadU / 0.07 : 1.0, leadV < 0.07 ? leadV / 0.07 : 1.0);
        h = (0.36 + 0.46 * lead) * (0.78 + facetA * 0.16 + facetB * 0.10);
        r = 0.16 + (1 - lead) * 0.64 + facetA * 0.10;
        a = 0.54 + 0.46 * lead;
      } else {
        // moss
        const tuft = tileFbm(u, v, 8, 4, 179);
        const fine = tileFbm(u, v, 24, 2, 211);
        h = 0.25 + tuft * 0.52 + fine * 0.23;
        r = 0.88 + (1 - tuft) * 0.10;
        a = 0.38 + tuft * 0.62;
      }

      height[idx] = Math.max(0, Math.min(1, h));
      rough[idx] = Math.max(0.15, Math.min(1, r));
      ao[idx] = Math.max(0.22, Math.min(1, a));
    }
  }

  const normalBytes = new Uint8Array(size * size * 4);
  const roughBytes = new Uint8Array(size * size * 4);
  const aoBytes = new Uint8Array(size * size * 4);
  const strength = resolvedKind === 'carved_marble' || resolvedKind === 'glazed_ceramic'
    ? 2.2
    : (resolvedKind === 'stone_brick' || resolvedKind === 'stained_crystal' ? 1.85 : 2.9);

  for (let y = 0; y < size; y++) {
    const ym = (y - 1 + size) % size;
    const yp = (y + 1) % size;
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) % size;
      const xp = (x + 1) % size;
      const idx = y * size + x;
      const off = idx * 4;

      // Tileable Sobel normal derivation from heightfield
      const tl = height[ym * size + xm];
      const tc = height[ym * size + x];
      const tr = height[ym * size + xp];
      const ml = height[y * size + xm];
      const mr = height[y * size + xp];
      const bl = height[yp * size + xm];
      const bc = height[yp * size + x];
      const br = height[yp * size + xp];

      const dx = ((tr + 2 * mr + br) - (tl + 2 * ml + bl)) * strength;
      const dy = ((bl + 2 * bc + br) - (tl + 2 * tc + tr)) * strength;
      const invLen = 1 / Math.hypot(dx, dy, 1.0);
      normalBytes[off] = Math.round(((-dx * invLen) * 0.5 + 0.5) * 255);
      normalBytes[off + 1] = Math.round(((-dy * invLen) * 0.5 + 0.5) * 255);
      normalBytes[off + 2] = Math.round(((1.0 * invLen) * 0.5 + 0.5) * 255);
      normalBytes[off + 3] = 255;

      const rv = Math.round(rough[idx] * 255);
      roughBytes[off] = rv;
      roughBytes[off + 1] = rv;
      roughBytes[off + 2] = rv;
      roughBytes[off + 3] = 255;

      const av = Math.round(ao[idx] * 255);
      aoBytes[off] = av;
      aoBytes[off + 1] = av;
      aoBytes[off + 2] = av;
      aoBytes[off + 3] = 255;
    }
  }

  function makeDataTex(bytes) {
    const tex = new THREE.DataTexture(bytes, size, size, THREE.RGBAFormat);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.generateMipmaps = true;
    tex.colorSpace = THREE.NoColorSpace;
    tex.channel = 0;
    tex.needsUpdate = true;
    return tex;
  }

  const bundle = {
    kind: resolvedKind,
    size,
    normalMap: makeDataTex(normalBytes),
    roughnessMap: makeDataTex(roughBytes),
    aoMap: makeDataTex(aoBytes),
    dispose() {
      bundle.normalMap.dispose();
      bundle.roughnessMap.dispose();
      bundle.aoMap.dispose();
    },
  };

  if (!opts.noCache) {
    _pbrMapCache.set(cacheKey, bundle);
  }
  return bundle;
}

export function disposeProceduralPbrMapCache() {
  for (const bundle of _pbrMapCache.values()) {
    bundle.dispose();
  }
  _pbrMapCache.clear();
}

const _SOFTWARE_GL_RE = /swiftshader|llvmpipe|software|mesa offscreen|subzero/i;

/**
 * Detects software WebGL rasterizers strictly from WEBGL_debug_renderer_info.
 * Used ONLY to tune rendering cost (pixelRatio, antialias, shadowMapSize),
 * never to alter scene geometry, content, or layout.
 */
export function detectSoftwareWebGl(gl) {
  if (!gl || typeof gl.getExtension !== 'function') return false;
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (ext) {
      const rendererStr = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '');
      if (_SOFTWARE_GL_RE.test(rendererStr)) return true;
    }
    const baseStr = String(gl.getParameter(gl.RENDERER) || '');
    return _SOFTWARE_GL_RE.test(baseStr);
  } catch (_) {
    return false;
  }
}

let _cachedWebGlSupported = null;

/**
 * Checks whether the current runtime can create a WebGL2/WebGL canvas.
 * Result is cached and the temporary probe context is released immediately
 * so repeated frame calls NEVER trigger "Too many active WebGL contexts".
 */
export function isWebGlSupported() {
  if (_cachedWebGlSupported !== null) return _cachedWebGlSupported;
  if (typeof document === 'undefined' || typeof document.createElement !== 'function') {
    _cachedWebGlSupported = false;
    return false;
  }
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    if (gl) {
      try {
        const lose = gl.getExtension('WEBGL_lose_context');
        if (lose && typeof lose.loseContext === 'function') lose.loseContext();
      } catch (_) {}
      _cachedWebGlSupported = true;
    } else {
      _cachedWebGlSupported = false;
    }
  } catch (_) {
    _cachedWebGlSupported = false;
  }
  return _cachedWebGlSupported;
}

// Shader failure diagnostics extracted to ./shader_diagnostics.mjs (Wave 5).

/**
 * Generates a crisp HiDPI 2D monospace glyph texture atlas wrapped in a
 * THREE.CanvasTexture with THREE.NearestFilter (zero mipmap/bilinear blur).
 *
 * Default layout: 8 material banks x 16 glyphs = 128 glyphs (progressive presets: 14/32/64/128/256).
 *   cols 0..11  -> material-tuned luminance/texture density ramp
 *   cols 12..15 -> material-tuned directional Sobel edge glyphs (|, /, \, -)
 * Legacy single-row mode is preserved whenever opts.glyphs is supplied or opts.atlasSize === 14.
 */
export function createAsciiGlyphAtlas(opts = {}) {
  // 12x16 atlas = exact 2:1 supersampling ratio onto 6x8 screen cells (zero dropped 1px stems)
  const cellW = Math.max(6, Math.round(Number(opts.cellW) || 12));
  const cellH = Math.max(8, Math.round(Number(opts.cellH) || 16));
  const spec = opts.glyphs
    ? {
      preset: opts.glyphs.length,
      cols: opts.glyphs.length,
      rows: 1,
      count: opts.glyphs.length,
      toneCount: Math.max(1, opts.glyphs.length - 5),
      edgeStart: Math.max(1, opts.glyphs.length - 5),
      banks: [{ id: 'custom', glyphs: String(opts.glyphs) }],
    }
    : resolveAsciiAtlasSpec(opts.atlasSize ?? DEFAULT_ASCII_ATLAS_SIZE);

  const cols = spec.cols;
  const rows = spec.rows;
  const count = spec.count;
  const canvasW = cellW * cols;
  const canvasH = cellH * rows;

  if (typeof document === 'undefined' || typeof document.createElement !== 'function') {
    return {
      texture: null,
      canvas: null,
      cellW,
      cellH,
      cols,
      rows,
      count,
      preset: spec.preset,
      toneCount: spec.toneCount,
      edgeStart: spec.edgeStart,
      banks: spec.banks,
      dispose() {},
    };
  }

  const canvas = document.createElement('canvas');
  canvas.width = canvasW;
  canvas.height = canvasH;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, canvasW, canvasH);
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, canvasW, canvasH);

    // Draw crisp full-bodied white glyphs on black so red channel serves as a solid-reading alpha mask.
    // Bold 900-weight edge-to-edge proportions close dark sidebearing & row gaps while preserving readable letter counters.
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = 'rgba(255,255,255,0.94)';
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.lineWidth = Math.max(1.25, cellW * 0.145);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const fontSize = Math.max(11, Math.round(cellH * 1.10));
    ctx.font = `900 ${fontSize}px "JetBrains Mono", "Consolas", "Courier New", monospace`;
    if ('imageSmoothingEnabled' in ctx) ctx.imageSmoothingEnabled = false;

    const px1 = Math.max(2, Math.round(cellW * 0.30));
    const py1 = Math.max(2, Math.round(cellH * 0.25));

    for (let r = 0; r < rows; r++) {
      const bankGlyphs = Array.from(spec.banks[r]?.glyphs || ASCII_ATLAS_GLYPHS);
      const oy = r * cellH;
      for (let c = 0; c < cols; c++) {
        const ch = bankGlyphs[c] || ' ';
        const ox = c * cellW;
        const cx = ox + cellW * 0.5;
        const cy = oy + cellH * 0.52;

        // Material-styled crisp pixel-aligned directional edge glyphs (cols 12..15 on 16-col banks)
        // Subtle organic texture dashes break straight CRT wireframe lines while preserving sharp directional cues.
        if (cols === 16 && c >= 12) {
          const edgeKind = c - 12; // 0: vertical, 1: diag '/', 2: diag '\', 3: horizontal
          const bankMod = r % 8;
          const strokeW = Math.max(1, Math.round(cellW * (bankMod === 2 ? 0.22 : 0.17)));
          const strokeH = Math.max(1, Math.round(cellH * (bankMod === 2 ? 0.19 : 0.15)));
          if (edgeKind === 0) {
            if (bankMod === 1) {
              ctx.fillRect(ox + Math.round(cellW * 0.20), oy + 1, Math.max(1, strokeW - 1), cellH - 2);
              ctx.fillRect(ox + Math.round(cellW * 0.62), oy, Math.max(1, strokeW - 1), cellH - 3);
            } else if (bankMod === 0 || bankMod === 3 || bankMod === 4 || bankMod === 7) {
              // Organic weathered vertical contour (micro-broken strokes avoid rigid CAD ruler lines)
              const dashStep = bankMod === 4 ? 3 : 4;
              for (let py = 0; py < cellH; py += dashStep) {
                const xOff = (bankMod === 7 || bankMod === 0) ? ((py & 4) ? 1 : 0) : 0;
                ctx.fillRect(Math.round(cx - strokeW * 0.5) + xOff, oy + py, strokeW, Math.max(1, dashStep - 1));
              }
            } else {
              ctx.fillRect(Math.round(cx - strokeW * 0.5), oy, strokeW, cellH);
              if (bankMod === 5) {
                ctx.fillRect(Math.round(cx - strokeW), oy + Math.round(cellH * 0.42), strokeW * 2, strokeH);
              } else if (bankMod === 6) {
                ctx.fillRect(Math.round(cx - strokeW), oy + 1, strokeW * 2, strokeH);
              }
            }
          } else if (edgeKind === 1 || edgeKind === 2) {
            const steps = 6;
            const dw = Math.max(1, strokeW);
            const dh = Math.max(2, Math.ceil(cellH / steps));
            for (let s = 0; s < steps; s++) {
              const frac = s / (steps - 1);
              const gxPos = edgeKind === 1 ? (1 - frac) : frac;
              const jitter = ((bankMod === 6 || bankMod === 0) && s === 2) ? 1 : 0;
              ctx.fillRect(
                ox + Math.round(gxPos * Math.max(1, cellW - dw)) + jitter,
                oy + Math.round(frac * Math.max(1, cellH - dh)),
                dw,
                dh
              );
            }
            if (bankMod === 1 || bankMod === 5) {
              ctx.fillRect(edgeKind === 1 ? ox + cellW - dw : ox, oy, dw, strokeH);
            }
          } else {
            if (bankMod === 1) {
              ctx.fillRect(ox + 1, oy + Math.round(cellH * 0.25), Math.max(2, cellW - 3), strokeH);
              ctx.fillRect(ox + 2, oy + Math.round(cellH * 0.62), Math.max(2, cellW - 3), strokeH);
            } else if (bankMod === 0 || bankMod === 3 || bankMod === 4 || bankMod === 7) {
              for (let px = 0; px < cellW; px += 3) {
                const yOff = (bankMod === 7 || bankMod === 0) ? ((px & 2) ? -1 : 0) : 0;
                ctx.fillRect(ox + px, Math.round(cy - strokeH * 0.5) + yOff, 2, strokeH);
              }
            } else {
              ctx.fillRect(ox + 1, Math.round(cy - strokeH * 0.5), Math.max(2, cellW - 2), strokeH);
            }
          }
          continue;
        }

        if (ch === '▓' || ch === '▒' || ch === '░' || ch === '█') {
          if (ch === '█') {
            ctx.fillRect(ox, oy, cellW, cellH);
          } else {
            // Non-uniform mineral/masonry organic grain (breaks rigid CRT checkerboard grid lines!)
            const step = Math.max(1, Math.floor(cellW * 0.20));
            for (let py = 0; py < cellH; py += step) {
              for (let px = 0; px < cellW; px += step) {
                const gx = (px / step) | 0;
                const gy = (py / step) | 0;
                const h = ((gx * 73 + gy * 139 + r * 31 + c * 17) ^ ((gx + 1) * (gy + 3))) & 7;
                const fillCell = ch === '▓'
                  ? (h !== 0)
                  : (ch === '▒' ? (h >= 2) : (h >= 4));
                if (fillCell) {
                  ctx.fillRect(ox + px, oy + py, step, step);
                }
              }
            }
          }
        } else if (ch === '▪') {
          const sw = Math.max(5, Math.round(cellW * 0.80));
          const sh = Math.max(6, Math.round(cellH * 0.72));
          ctx.fillRect(Math.round(cx - sw * 0.5), Math.round(cy - sh * 0.5), sw, sh);
        } else if (ch === '◇' || ch === '◈' || ch === '◊' || ch === '♦') {
          const rx = Math.max(3, Math.round(cellW * 0.42));
          const ry = Math.max(4, Math.round(cellH * 0.43));
          for (let dy = -ry; dy <= ry; dy++) {
            const span = Math.max(0, Math.round(rx * (1 - Math.abs(dy) / Math.max(1, ry))));
            if (ch === '♦') {
              ctx.fillRect(Math.round(cx - span), Math.round(cy + dy), Math.max(2, span * 2 + 1), 1);
            } else {
              // 2px sculpted crystal facets prevent hollow black holes at 4x6 cell scale
              ctx.fillRect(Math.round(cx - span), Math.round(cy + dy), 2, 1);
              ctx.fillRect(Math.round(cx + Math.max(0, span - 1)), Math.round(cy + dy), 2, 1);
            }
          }
          if (ch === '◈' || ch === '◊') {
            ctx.fillRect(Math.round(cx - 2), Math.round(cy - 2), 4, 4);
          }
        } else if (ch === '✦' || ch === '✹') {
          const armW = Math.max(4, Math.round(cellW * 0.84));
          const armH = Math.max(5, Math.round(cellH * 0.82));
          ctx.fillRect(Math.round(cx - armW * 0.5), Math.round(cy - 1), armW, 3);
          ctx.fillRect(Math.round(cx - 1), Math.round(cy - armH * 0.5), 3, armH);
          if (ch === '✹') {
            ctx.fillRect(Math.round(cx - 2), Math.round(cy - 2), 5, 5);
            ctx.fillRect(ox + 1, oy + 2, 2, 2);
            ctx.fillRect(ox + cellW - 3, oy + 2, 2, 2);
            ctx.fillRect(ox + 1, oy + cellH - 4, 2, 2);
            ctx.fillRect(ox + cellW - 3, oy + cellH - 4, 2, 2);
          }
        } else if (ch === '♣' || ch === '♠') {
          ctx.fillRect(Math.round(cx - 1), oy + 1, 3, Math.max(4, cellH - 2));
          ctx.fillRect(Math.round(cx - 4), oy + Math.round(cellH * (ch === '♣' ? 0.30 : 0.40)), 8, 4);
          if (ch === '♣') {
            ctx.fillRect(Math.round(cx - 3), oy + 1, 6, 3);
          } else {
            ctx.fillRect(Math.round(cx - 3), oy + Math.round(cellH * 0.22), 6, 3);
          }
        } else if (ch === '≈' || ch === '∼' || ch === '∿') {
          const rowsWave = ch === '≈' ? [0.28, 0.64] : [0.46];
          for (const rf of rowsWave) {
            const wy = oy + Math.round(cellH * rf);
            for (let px = 0; px < cellW; px++) {
              const dy = Math.round(Math.sin((px / Math.max(1, cellW - 1)) * Math.PI * (ch === '∿' ? 2.5 : 2.0)) * 1.4);
              ctx.fillRect(ox + px, wy + dy, 1, 3);
            }
          }
        } else if (ch === '°') {
          ctx.fillRect(Math.round(cx - 1), oy + 1, 3, 1);
          ctx.fillRect(Math.round(cx - 1), oy + 4, 3, 1);
          ctx.fillRect(Math.round(cx - 2), oy + 2, 1, 2);
          ctx.fillRect(Math.round(cx + 1), oy + 2, 1, 2);
        } else if (ch === '◌' || ch === '○' || ch === '◎' || ch === '●' || ch === '◉' || ch === '◐') {
          const rx = Math.max(2, Math.round(cellW * 0.34));
          const ry = Math.max(2, Math.round(cellH * 0.30));
          for (let dy = -ry; dy <= ry; dy++) {
            for (let dx = -rx; dx <= rx; dx++) {
              const dist = Math.hypot(dx / Math.max(1, rx), dy / Math.max(1, ry));
              let draw = false;
              if (ch === '●') draw = dist <= 1.05;
              else if (ch === '◐') draw = dist <= 1.05 && (dx <= 0 || dist >= 0.72);
              else if (ch === '◌') draw = dist >= 0.72 && dist <= 1.08 && (((dx + dy) & 1) === 0);
              else if (ch === '○') draw = dist >= 0.70 && dist <= 1.08;
              else if (ch === '◎') draw = (dist >= 0.74 && dist <= 1.08) || dist <= 0.36;
              else if (ch === '◉') draw = (dist >= 0.72 && dist <= 1.08) || dist <= 0.48;
              if (draw) ctx.fillRect(Math.round(cx + dx), Math.round(cy + dy), 1, 1);
            }
          }
        } else if (ch === '·' || ch === '.') {
          const sw = Math.max(3, Math.round(cellW * 0.36));
          const sh = Math.max(3, Math.round(cellH * 0.26));
          const dotY = ch === '.' ? (oy + Math.round(cellH * 0.66)) : Math.round(cy - sh * 0.5);
          ctx.fillRect(Math.round(cx - sw * 0.5), dotY, sw, sh);
        } else if (ch === ':') {
          const sw = Math.max(3, Math.round(cellW * 0.38));
          const sh = Math.max(3, Math.round(cellH * 0.25));
          ctx.fillRect(Math.round(cx - sw * 0.5), oy + Math.round(cellH * 0.18), sw, sh);
          ctx.fillRect(Math.round(cx - sw * 0.5), oy + Math.round(cellH * 0.58), sw, sh);
        } else if (ch === ';') {
          const sw = Math.max(3, Math.round(cellW * 0.38));
          const sh = Math.max(3, Math.round(cellH * 0.24));
          ctx.fillRect(Math.round(cx - sw * 0.5), oy + Math.round(cellH * 0.16), sw, sh);
          ctx.fillRect(Math.round(cx - sw * 0.5), oy + Math.round(cellH * 0.52), sw, sh);
          ctx.fillRect(Math.round(cx - sw * 0.8), oy + Math.round(cellH * 0.70), sw, sh);
        } else if (ch === '+') {
          const armW = Math.max(4, Math.round(cellW * 0.94));
          const armH = Math.max(4, Math.round(cellH * 0.86));
          ctx.fillRect(Math.round(cx - armW * 0.5), Math.round(cy - py1 * 0.5), armW, py1);
          ctx.fillRect(Math.round(cx - px1 * 0.5), Math.round(cy - armH * 0.5), px1, armH);
        } else if (ch === '=' || ch === '═') {
          const bw = Math.max(4, cellW);
          ctx.fillRect(ox, oy + Math.round(cellH * 0.20), bw, py1);
          ctx.fillRect(ox, oy + Math.round(cellH * 0.58), bw, py1);
        } else if (ch === '#') {
          ctx.fillRect(ox + Math.round(cellW * 0.18), oy, px1, cellH);
          ctx.fillRect(ox + Math.round(cellW * 0.58), oy, px1, cellH);
          ctx.fillRect(ox, oy + Math.round(cellH * 0.22), cellW, py1);
          ctx.fillRect(ox, oy + Math.round(cellH * 0.58), cellW, py1);
        } else if (ch === '|' || ch === '║' || ch === '│') {
          const w = Math.max(2, Math.round(cellW * (ch === '║' ? 0.28 : 0.40)));
          if (ch === '║') {
            ctx.fillRect(ox + Math.round(cellW * 0.14), oy, w, cellH);
            ctx.fillRect(ox + Math.round(cellW * 0.58), oy, w, cellH);
          } else {
            ctx.fillRect(Math.round(cx - w * 0.5), oy, w, cellH);
          }
        } else if (ch === '-' || ch === '─') {
          const h = Math.max(3, Math.round(cellH * 0.28));
          ctx.fillRect(ox, Math.round(cy - h * 0.5), cellW, h);
        } else if (ch === '_') {
          const h = Math.max(3, Math.round(cellH * 0.28));
          ctx.fillRect(ox, oy + cellH - h, cellW, h);
        } else if (ch === '/' || ch === '\\' || ch === '╱' || ch === '╲') {
          const steps = 4;
          const dw = Math.max(3, Math.round(cellW * 0.38));
          const dh = Math.max(2, Math.ceil(cellH / steps));
          const isSlash = ch === '/' || ch === '╱';
          for (let s = 0; s < steps; s++) {
            const frac = s / (steps - 1);
            const gxPos = isSlash ? (1 - frac) : frac;
            ctx.fillRect(
              ox + Math.round(gxPos * Math.max(1, cellW - dw)),
              oy + Math.round(frac * Math.max(1, cellH - dh)),
              dw,
              dh
            );
          }
        } else if (ch !== ' ') {
          ctx.save();
          ctx.beginPath();
          ctx.rect(ox, oy, cellW, cellH);
          ctx.clip();
          // Expand slightly to neutralize monospace sidebearings & line-height gutters so adjacent glyphs knit organically
          ctx.translate(cx, cy);
          ctx.scale(1.24, 1.14);
          if (ch !== ',' && ch !== '\'' && ch !== '`' && ch !== '^') {
            ctx.strokeText(ch, 0, 0);
          }
          ctx.fillText(ch, 0, 0);
          ctx.restore();
        }
      }
    }
    // One-shot gentle contrast curve at atlas build time (keeps anti-aliased curves smooth at 4x6 / 6x8 without harsh jagged aliasing)
    if (typeof ctx.getImageData === 'function' && typeof ctx.putImageData === 'function') {
      try {
        const img = ctx.getImageData(0, 0, canvasW, canvasH);
        const data = img.data;
        for (let i = 0; i < data.length; i += 4) {
          const raw = data[i];
          const v = raw <= 20 ? 0 : Math.min(255, Math.round(Math.pow((raw - 20) / 235, 0.84) * 255));
          data[i] = v;
          data[i + 1] = v;
          data[i + 2] = v;
          data[i + 3] = 255;
        }
        ctx.putImageData(img, 0, 0);
      } catch {
        // Ignore readback restriction in exotic sandboxes
      }
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.minFilter = THREE.NearestFilter;
  texture.magFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.colorSpace = THREE.NoColorSpace;
  texture.needsUpdate = true;

  return {
    texture,
    canvas,
    cellW,
    cellH,
    cols,
    rows,
    count,
    preset: spec.preset,
    toneCount: spec.toneCount,
    edgeStart: spec.edgeStart,
    banks: spec.banks,
    dispose() {
      texture.dispose();
    },
  };
}

export const ASCII_POST_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

export const ASCII_POST_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  uniform sampler2D tColor;
  uniform sampler2D tDepth;
  uniform sampler2D tMatAux;
  uniform sampler2D tMaterialLut;
  uniform sampler2D tAtlas;
  uniform vec2 uResolution;
  uniform vec2 uCellSize;
  uniform float uGlyphCount;
  uniform float uAtlasCols;
  uniform float uAtlasRows;
  uniform float uToneCount;
  uniform float uEdgeStart;
  uniform float uNear;
  uniform float uFar;
  uniform float uIsOrtho;
  uniform float uEdgeThreshold;
  uniform float uDepthEdgeWeight;
  uniform float uAmbientFloor;
  uniform float uContrast;
  uniform float uSaturation;
  uniform float uExposure;
  uniform vec3 uShadowFloorColor;
  uniform float uMenuDimWidth;
  uniform float uTime;
  uniform float uDpr;
  uniform float uDebugTier;

  varying vec2 vUv;

  const vec3 REC709_LUMA = vec3(0.2126, 0.7152, 0.0722);

  vec3 acesFilmic(vec3 x) {
    vec3 v = max(vec3(0.0), x);
    const float a = 2.51;
    const float b = 0.03;
    const float c = 2.43;
    const float d = 0.59;
    const float e = 0.14;
    return clamp((v * (a * v + b)) / (v * (c * v + d) + e), 0.0, 1.0);
  }

  vec3 linearToSrgb(vec3 lin) {
    vec3 c = clamp(lin, 0.0, 1.0);
    vec3 lo = c * 12.92;
    vec3 hi = 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055;
    return mix(lo, hi, step(vec3(0.0031308), c));
  }

  float linearizeDepth(float d) {
    if (uIsOrtho > 0.5) {
      return mix(uNear, uFar, d);
    }
    float zNdc = d * 2.0 - 1.0;
    return (2.0 * uNear * uFar) / max(0.0001, (uFar + uNear - zNdc * (uFar - uNear)));
  }

  vec3 sampleSrgbColor(vec2 uv) {
    vec3 lin = texture2D(tColor, clamp(uv, 0.0, 1.0)).rgb;
    return linearToSrgb(acesFilmic(lin * uExposure));
  }

  float sampleLuma(vec2 uv) {
    vec3 lin = texture2D(tColor, clamp(uv, 0.0, 1.0)).rgb * uExposure;
    float l = max(0.0, dot(lin, REC709_LUMA));
    return sqrt(l / (1.0 + l));
  }

  // Trig-free Dave Hoskins hash12 (eliminates 5x sin() calls per fragment)
  float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  // Deterministic 4x4 ordered Bayer threshold (0..1) for cohesive atmospheric sky & moon dithering
  float bayer4x4(vec2 cell) {
    float x = mod(floor(cell.x), 4.0);
    float y = mod(floor(cell.y), 4.0);
    float idx = mod(x, 2.0) * 8.0 + mod(y, 2.0) * 4.0 + floor(x * 0.5) * 2.0 + floor(y * 0.5);
    return (idx + 0.5) / 16.0;
  }

  float sampleDepthNorm(vec2 uv) {
    float raw = texture2D(tDepth, clamp(uv, 0.0, 1.0)).r;
    return linearizeDepth(raw) / max(1.0, uFar - uNear);
  }

  vec3 sampleAuxNormal(vec2 uv) {
    vec4 a = texture2D(tMatAux, clamp(uv, 0.0, 1.0));
    vec2 nxy = a.gb * 2.0 - 1.0;
    float nz = sqrt(max(0.0, 1.0 - min(1.0, dot(nxy, nxy))));
    return normalize(vec3(nxy, nz));
  }

  // Authoritative Material-ID lookup into the 32x15 Material Family LUT (tMaterialLut).
  // Maps (materialId 0..14, lutCol 0..21) -> exact (atlasCol, atlasRow, primaryCount) in tAtlas.
  vec3 lookupMaterialLut(float matId, float lutCol) {
    vec2 lutUv = vec2((lutCol + 0.5) / 32.0, (clamp(matId, 0.0, 14.0) + 0.5) / 15.0);
    vec4 raw = texture2D(tMaterialLut, lutUv);
    return vec3(
      floor(raw.r * 255.0 + 0.5),
      floor(raw.g * 255.0 + 0.5),
      max(1.0, floor(raw.b * 255.0 + 0.5))
    );
  }

  vec2 atlasUvForCell(float glyphCol, float bankRow, vec2 localUv) {
    vec2 safeLocal = clamp(localUv, vec2(0.002), vec2(0.998));
    float u = (glyphCol + safeLocal.x) / max(1.0, uAtlasCols);
    float v = ((uAtlasRows - 1.0 - bankRow) + safeLocal.y) / max(1.0, uAtlasRows);
    return vec2(u, v);
  }

  // Exact 2:1 supersampled glyph lookup (12x16 atlas onto 6x8 screen cell) prevents dropped 1px stems
  // while preserving crisp NearestFilter stroke edges at 60 FPS on weak integrated GPUs.
  float sampleGlyphMask(float glyphCol, float bankRow, vec2 px, vec2 cellSize, float focalWeight) {
    vec2 centerLocal = fract(px / cellSize);
    float mCenter = texture2D(tAtlas, atlasUvForCell(glyphCol, bankRow, centerLocal)).r;
    float minCell = min(cellSize.x, cellSize.y);
    if ((glyphCol <= 0.001 && bankRow <= 0.001) || (minCell >= 10.5 && focalWeight < 0.32)) {
      return mCenter;
    }
    // Fast 2-tap diagonal AA on dense small cells cuts ~2.6M atlas fetches/frame while staying razor sharp!
    if (minCell <= 6.5) {
      vec2 lA = fract((px + vec2(-0.28, -0.22)) / cellSize);
      vec2 lB = fract((px + vec2( 0.28,  0.22)) / cellSize);
      float mA = texture2D(tAtlas, atlasUvForCell(glyphCol, bankRow, lA)).r;
      float mB = texture2D(tAtlas, atlasUvForCell(glyphCol, bankRow, lB)).r;
      float sig = mix((mCenter + mA + mB) * 0.3333, max(mCenter, max(mA, mB)), 0.58);
      return smoothstep(0.12, 0.36, sig);
    }
    vec2 sub = vec2(0.30);
    vec2 l00 = fract((px + vec2(-sub.x, -sub.y)) / cellSize);
    vec2 l10 = fract((px + vec2( sub.x, -sub.y)) / cellSize);
    vec2 l01 = fract((px + vec2(-sub.x,  sub.y)) / cellSize);
    vec2 l11 = fract((px + vec2( sub.x,  sub.y)) / cellSize);
    float m00 = texture2D(tAtlas, atlasUvForCell(glyphCol, bankRow, l00)).r;
    float m10 = texture2D(tAtlas, atlasUvForCell(glyphCol, bankRow, l10)).r;
    float m01 = texture2D(tAtlas, atlasUvForCell(glyphCol, bankRow, l01)).r;
    float m11 = texture2D(tAtlas, atlasUvForCell(glyphCol, bankRow, l11)).r;
    float boxAvg = (m00 + m10 + m01 + m11) * 0.25;
    float peakStroke = max(mCenter, max(max(m00, m10), max(m01, m11)));
    float strokeSignal = mix(boxAvg, peakStroke, 0.56);
    float crispBox = smoothstep(0.11, 0.37, strokeSignal);
    return (minCell < 10.5) ? crispBox : mix(mCenter, crispBox, smoothstep(0.24, 0.62, focalWeight));
  }

  void main() {
    vec2 px = vUv * uResolution;
    // Organic multi-scale masonry/foliage cell stagger across ALL matte rock, floor, walls, stairs, water & portal
    // Breaks rigid vertical/horizontal CRT column/row alignments while keeping glyph shapes razor sharp!
    vec2 rawCellIdx = floor(px / uCellSize);
    vec4 rawAux = texture2D(tMatAux, clamp(((rawCellIdx + 0.5) * uCellSize) / uResolution, vec2(0.0), vec2(1.0)));
    float rawMat = floor(rawAux.r * 16.0);
    bool isFluidOrPortalRaw = (abs(rawMat - 11.0) < 0.25) || (abs(rawMat - 14.0) < 0.25);
    bool organicStagger = (rawAux.a > 0.004) && (rawMat < 14.5) && (abs(rawMat - 9.0) > 0.25);
    float rowNoise = hash12(vec2(rawCellIdx.y * 0.41, 4.19)) - 0.5;
    float colNoise = hash12(vec2(7.73, rawCellIdx.x * 0.47)) - 0.5;
    float diagDrift = sin(rawCellIdx.y * 0.21 - rawCellIdx.x * 0.17) * 0.5;
    float wavePhase = sin(rawCellIdx.y * 0.29 + rawCellIdx.x * 0.13 + uTime * (isFluidOrPortalRaw ? 1.65 : 0.0));
    float brickOffX = organicStagger
      ? (isFluidOrPortalRaw
          ? (mod(rawCellIdx.y, 2.0) * 0.48 + wavePhase * 0.40 + rowNoise * 0.48) * uCellSize.x
          : (mod(rawCellIdx.y, 2.0) * 0.48 + rowNoise * 0.56 + diagDrift * 0.34 + wavePhase * 0.22) * uCellSize.x)
      : 0.0;
    float brickOffY = organicStagger
      ? (isFluidOrPortalRaw
          ? (mod(rawCellIdx.x, 2.0) * 0.46 + cos(rawCellIdx.x * 0.27 - uTime * 1.1) * 0.36) * uCellSize.y
          : (mod(rawCellIdx.x, 2.0) * 0.38 + colNoise * 0.36 + diagDrift * 0.24) * uCellSize.y)
      : 0.0;
    vec2 gridOff = vec2(brickOffX, brickOffY);
    vec2 gridPx = px + gridOff;
    vec2 cellIdx = floor(gridPx / uCellSize);
    vec2 cellCenterUv = clamp(((cellIdx + 0.5) * uCellSize - gridOff) / uResolution, vec2(0.0), vec2(1.0));
    vec2 stepUv = uCellSize / uResolution;

    float centerDepth = sampleDepthNorm(cellCenterUv);

    // Authoritative Material-ID + View-Space Surface Normal + Roughness from tMatAux (ZERO RGB guessing!)
    vec4 aux = texture2D(tMatAux, clamp(cellCenterUv, 0.0, 1.0));
    float matIdRaw = floor(aux.r * 16.0);
    bool isAuxSky = (matIdRaw >= 15.0) || (aux.a <= 0.004);
    float matId = isAuxSky ? 0.0 : clamp(matIdRaw, 0.0, 14.0);
    vec2 nxy = aux.gb * 2.0 - 1.0;
    float nz = sqrt(max(0.0, 1.0 - min(1.0, dot(nxy, nxy))));
    vec3 surfNormal = normalize(vec3(nxy, nz));
    float roughness = clamp(aux.a, 0.04, 1.0);

    // 2x2 sub-cell linear box-averaged scene radiance -> ACES Filmic -> sRGB
    // Guard: when the cell center belongs to sky/deep void, reject off-center sub-samples that clip
    // foreground mesh edges (prevents cyan/white sub-cell halo leak outside Tier-1 dark ink contours).
    vec2 qOff = stepUv * 0.25;
    vec2 uv00 = clamp(cellCenterUv + vec2(-qOff.x, -qOff.y), 0.0, 1.0);
    vec2 uv10 = clamp(cellCenterUv + vec2( qOff.x, -qOff.y), 0.0, 1.0);
    vec2 uv01 = clamp(cellCenterUv + vec2(-qOff.x,  qOff.y), 0.0, 1.0);
    vec2 uv11 = clamp(cellCenterUv + vec2( qOff.x,  qOff.y), 0.0, 1.0);
    vec3 cCenter = texture2D(tColor, clamp(cellCenterUv, 0.0, 1.0)).rgb;
    vec3 c00 = texture2D(tColor, uv00).rgb;
    vec3 c10 = texture2D(tColor, uv10).rgb;
    vec3 c01 = texture2D(tColor, uv01).rgb;
    vec3 c11 = texture2D(tColor, uv11).rgb;
    if (isAuxSky || centerDepth >= 0.990) {
      vec4 a00 = texture2D(tMatAux, uv00);
      vec4 a10 = texture2D(tMatAux, uv10);
      vec4 a01 = texture2D(tMatAux, uv01);
      vec4 a11 = texture2D(tMatAux, uv11);
      if (a00.a > 0.004 && a00.r < 0.90) c00 = cCenter;
      if (a10.a > 0.004 && a10.r < 0.90) c10 = cCenter;
      if (a01.a > 0.004 && a01.r < 0.90) c01 = cCenter;
      if (a11.a > 0.004 && a11.r < 0.90) c11 = cCenter;
    }
    vec3 linColor = (c00 + c10 + c01 + c11) * 0.25;
    vec3 cellCenterColor = linearToSrgb(acesFilmic(linColor * uExposure));
    // Sub-cell per-pixel shaded surface sample keeps carved stone, mortar, arches, stair treads & moon craters razor sharp
    vec3 pxColor = sampleSrgbColor(vUv);
    float pxDepth = sampleDepthNorm(vUv);

    // Early classification for deep void / far sky skips redundant neighbor texture fetches!
    float lumCell = dot(cellCenterColor, REC709_LUMA);
    bool isDeepVoid = (centerDepth >= 0.9992 && lumCell < 0.012) || (isAuxSky && lumCell < 0.012);
    bool isFarSky = (centerDepth >= 0.990 || isAuxSky) && !isDeepVoid;
    // Rich sub-cell 2010-3D shading carried INSIDE the colored ASCII glyph strokes preserves fine stair treads,
    // carved masonry bevels, mortar seams, and gilded trim instead of flattening 4x6 cells to blocky single colors!
    vec3 pxMicroRelief = isDeepVoid ? vec3(0.0) : clamp((pxColor - cellCenterColor) * 0.96, vec3(-0.22), vec3(0.28));
    vec3 centerColor = isDeepVoid
      ? cellCenterColor
      : clamp(mix(cellCenterColor, pxColor, isFarSky ? 0.58 : 0.78) + pxMicroRelief * 0.38, 0.0, 1.0);
    float lum = dot(centerColor, REC709_LUMA);
    float cellStipple = hash12(cellIdx);

    float lgx = 0.0;
    float lgy = 0.0;
    float dgx = 0.0;
    float dgy = 0.0;
    float dLap = 0.0;
    float dSilPos = 0.0;
    float normalCurvature = 0.0;
    float minNormDot = 1.0;
    float dBehindJump = 0.0;
    float smoothWave = 0.5;
    float patchHash = cellStipple;
    float isDistantVista = isFarSky ? 1.0 : smoothstep(0.22, 0.50, centerDepth);
    bool horizBias = false;

    if (!isDeepVoid && !isFarSky) {
      // 4-neighbor cross gradients on Luminance (for subtle interior texture cues only), Depth & Normal
      float lTC = sampleLuma(cellCenterUv + vec2( 0.0,       stepUv.y));
      float lML = sampleLuma(cellCenterUv + vec2(-stepUv.x,  0.0));
      float lMR = sampleLuma(cellCenterUv + vec2( stepUv.x,  0.0));
      float lBC = sampleLuma(cellCenterUv + vec2( 0.0,      -stepUv.y));

      lgx = (lMR - lML) * 2.0;
      lgy = (lTC - lBC) * 2.0;

      float dTC = sampleDepthNorm(cellCenterUv + vec2( 0.0,       stepUv.y));
      float dML = sampleDepthNorm(cellCenterUv + vec2(-stepUv.x,  0.0));
      float dMR = sampleDepthNorm(cellCenterUv + vec2( stepUv.x,  0.0));
      float dBC = sampleDepthNorm(cellCenterUv + vec2( 0.0,      -stepUv.y));

      dgx = (dMR - dML) * 2.0;
      dgy = (dTC - dBC) * 2.0;
      dLap = abs((dML + dMR + dTC + dBC) - 4.0 * centerDepth) * uDepthEdgeWeight;
      // Single-sided outer foreground depth jump ONLY (prevents chunky double-wide 2-cell outline staircases)
      dSilPos = (
        max(0.0, dML - centerDepth) +
        max(0.0, dMR - centerDepth) +
        max(0.0, dTC - centerDepth) +
        max(0.0, dBC - centerDepth)
      ) * uDepthEdgeWeight;
      // Opposite-sided crevice jump for recessed background/floor occluded right behind closer foreground geometry
      float dMinNeighbor = min(min(dML, dMR), min(dTC, dBC));
      dBehindJump = max(0.0, centerDepth - dMinNeighbor) * uDepthEdgeWeight;

      // Single 4-tap read of tMatAux yields neighbor surface normals for true 3D geometric creases
      vec4 aTC = texture2D(tMatAux, clamp(cellCenterUv + vec2( 0.0,       stepUv.y), 0.0, 1.0));
      vec4 aML = texture2D(tMatAux, clamp(cellCenterUv + vec2(-stepUv.x,  0.0),      0.0, 1.0));
      vec4 aMR = texture2D(tMatAux, clamp(cellCenterUv + vec2( stepUv.x,  0.0),      0.0, 1.0));
      vec4 aBC = texture2D(tMatAux, clamp(cellCenterUv + vec2( 0.0,      -stepUv.y), 0.0, 1.0));

      vec2 nTC2 = aTC.gb * 2.0 - 1.0;
      vec2 nML2 = aML.gb * 2.0 - 1.0;
      vec2 nMR2 = aMR.gb * 2.0 - 1.0;
      vec2 nBC2 = aBC.gb * 2.0 - 1.0;
      vec3 nTC = normalize(vec3(nTC2, sqrt(max(0.0, 1.0 - min(1.0, dot(nTC2, nTC2))))));
      vec3 nML = normalize(vec3(nML2, sqrt(max(0.0, 1.0 - min(1.0, dot(nML2, nML2))))));
      vec3 nMR = normalize(vec3(nMR2, sqrt(max(0.0, 1.0 - min(1.0, dot(nMR2, nMR2))))));
      vec3 nBC = normalize(vec3(nBC2, sqrt(max(0.0, 1.0 - min(1.0, dot(nBC2, nBC2))))));
      float nDx = length(nMR - nML);
      float nDy = length(nTC - nBC);
      normalCurvature = clamp((nDx + nDy) * 0.45, 0.0, 1.0);
      minNormDot = min(min(dot(surfNormal, nML), dot(surfNormal, nMR)), min(dot(surfNormal, nTC), dot(surfNormal, nBC)));
      horizBias = (nDy > nDx * 1.15) || (abs(surfNormal.y) > 0.58 && abs(dgy) >= abs(dgx) * 0.65);

      // Smooth spatial wave (eliminates salt-and-pepper per-cell grain on flat stone walls & canopies)
      vec2 nUv = cellIdx * 0.14 + vec2(centerDepth * 2.8, -centerDepth * 1.9);
      vec2 ni = floor(nUv);
      vec2 nf = fract(nUv);
      nf = nf * nf * (3.0 - 2.0 * nf);
      float ha = hash12(ni);
      float hb = hash12(ni + vec2(1.0, 0.0));
      float hc = hash12(ni + vec2(0.0, 1.0));
      float hd = hash12(ni + vec2(1.0, 1.0));
      smoothWave = mix(mix(ha, hb, nf.x), mix(hc, hd, nf.x), nf.y);
      patchHash = mix(smoothWave, cellStipple, 0.18);
    }

    float dEdge = dSilPos;
    // Edge direction driven by geometric depth/normal gradients (NOT noisy stone fBM luminance)
    float gx = dgx;
    float gy = dgy;
    if (length(vec2(dgx, dgy)) < 0.002) {
      gx = lgx;
      gy = lgy;
    }
    float absX = abs(gx);
    float absY = abs(gy);

    // Material & surface-class flags for selective edge hierarchy (object form first, texture last)
    bool isVegetation = (abs(matId - 13.0) < 0.25);
    bool isEmissiveMat = (abs(matId - 9.0) < 0.25 || abs(matId - 14.0) < 0.25);
    bool isFlatFloor = (surfNormal.y > 0.72) && (dSilPos < uEdgeThreshold * 3.10);

    // Sculptural 3D normal-aware multi-cue tonal index (separates adjacent facets of the SAME material by orientation & depth)
    float fresnelRim = pow(1.0 - nz, 2.0);
    float normalSlope = surfNormal.x * 0.14 + surfNormal.y * 0.10;
    float baseSurfaceLift = isDeepVoid ? 0.0 : max(uAmbientFloor, 0.04);
    float boostedLum = isDeepVoid
      ? 0.0
      : clamp(pow(max(0.0, lum), max(0.62, uContrast * 0.94)) * 1.08 + baseSurfaceLift * 0.28, 0.02, 0.999);
    float curvatureCue = clamp(dLap * 0.10 + normalCurvature * 0.14, 0.0, 0.14);
    float anisoCue = (absX > absY * 1.55) ? 0.025 : ((absY > absX * 1.55) ? -0.025 : 0.0);
    float roughGrain = (smoothWave - 0.5) * mix(0.03, 0.085, roughness);
    float distToneCalm = (matId < 0.25) ? mix(1.0, 0.74, isDistantVista) : mix(1.0, 0.82, isDistantVista);
    float multiCueIndex = clamp((boostedLum * 0.92 + curvatureCue * 0.22 + normalSlope + anisoCue + roughGrain) * distToneCalm, 0.0, 0.999);

    // Subtle left-edge atmospheric menu dim (only active when uMenuDimWidth > 0, never crushes Hide UI mode)
    float menuDim = 1.0;
    if (uMenuDimWidth > 0.001) {
      menuDim = mix(0.68, 1.0, smoothstep(uMenuDimWidth * 0.72, uMenuDimWidth * 1.18, cellCenterUv.x));
    }

    // 4-TIER SELECTIVE CONTOUR HIERARCHY (Diablo II + FF Pixel Remaster painterly edge restraint):
    //   Tier 1 (PRIMARY):   Gentle foreground object silhouettes from BIG true depth jumps only (zero slab/brick box outlines!).
    //   Tier 2 (SECONDARY): Soft crease separation strictly on dramatic close architectural corners (never flat floors or dome).
    //   Tier 3 (TERTIARY):  Subtle crevice AO behind foreground overlaps.
    //   Tier 4 (MICRO):     Rich material-varied non-repeating glyphs without horizontal '=' CRT scanlines.
    float silThresh = isVegetation ? (uEdgeThreshold * 7.20) : (uEdgeThreshold * 3.85);
    bool isDepthSil = (dSilPos > silThresh) && (centerDepth < 0.992) && (isDistantVista < 0.52) && !isEmissiveMat && !isFlatFloor;
    bool isPrimarySilhouette = !isFarSky && !isDeepVoid && isDepthSil;

    // Only mark sharp close architectural folds — keep rock dome, stairs & floor completely free of cartoon marker lines!
    bool isStructuralEdge = !isFarSky && !isDeepVoid && !isPrimarySilhouette &&
      !isVegetation && !isEmissiveMat && !isFlatFloor &&
      (normalCurvature > 0.96 || minNormDot < 0.36) && (isDistantVista < 0.34) && (centerDepth < 0.62);

    float silBehind = !isFarSky && !isDeepVoid && !isEmissiveMat
      ? smoothstep(uEdgeThreshold * 1.15, uEdgeThreshold * 3.40, dBehindJump) * (1.0 - isDistantVista * 0.72)
      : 0.0;
    float normCreaseAo = !isFarSky && !isDeepVoid && !isVegetation && !isEmissiveMat && !isFlatFloor
      ? smoothstep(0.68, 0.28, minNormDot) * (1.0 - isDistantVista * 0.65)
      : 0.0;
    float creviceAo = clamp(1.0 - max(silBehind * 0.48, normCreaseAo * 0.36), 0.42, 1.0);

    bool isEdge = isPrimarySilhouette || isStructuralEdge;
    bool nearSilhouette = !isPrimarySilhouette && !isVegetation && (dSilPos > uEdgeThreshold * 2.40) && (isDistantVista < 0.48);
    bool nearStructCrease = !isEdge && !isVegetation && !isFlatFloor && (normalCurvature > 0.86 || minNormDot < 0.54) && (isDistantVista < 0.35);
    bool nearContour = nearSilhouette || nearStructCrease;

    float focalSharpness = isFarSky ? 0.0 : clamp(
      (smoothstep(uEdgeThreshold * 1.35, uEdgeThreshold * 2.65, dSilPos) * (isVegetation ? 0.28 : 0.82) +
       max(smoothstep(0.72, 0.98, normalCurvature), smoothstep(0.76, 0.40, minNormDot)) * (isVegetation || isFlatFloor ? 0.0 : 0.42)) *
      (1.0 - isDistantVista * 0.75),
      0.0,
      1.0
    );

    float glyphCol = 0.0;
    float renderBank = 0.0;
    float baseGlyphCol = 0.0;
    float baseRenderBank = 0.0;
    float skyBayer = bayer4x4(cellIdx);

    if (uAtlasRows >= 7.5) {
      // Authoritative 15-Material-Family LUT lookup into the 16x8 (128-glyph) master atlas
      if (isDeepVoid) {
        vec3 voidSlot = (cellStipple > 0.96)
          ? lookupMaterialLut(0.0, 0.0)
          : lookupMaterialLut(0.0, 21.0);
        glyphCol = voidSlot.x;
        renderBank = voidSlot.y;
        baseGlyphCol = glyphCol;
        baseRenderBank = renderBank;
      } else if (isFarSky) {
        // Cohesive ASCII atmospheric sky, cratered moon & radiant skylight oculus:
        // Uses airy celestial/mist glyphs (· ° ○ ◌ ~ ✦) — NEVER chunky white '▓' checkerboard blobs!
        float skyTone = clamp(lum * 1.10 + (skyBayer - 0.5) * 0.16, 0.0, 0.99);
        float lutSkyCol = lum > 0.46
          ? clamp(1.0 + floor(smoothstep(0.46, 0.92, lum) * 5.0), 1.0, 6.0)
          : (lum > 0.28 ? floor(skyTone * 3.0) : (skyTone > 0.20 ? 1.0 : 0.0));
        float skyMatId = lum > 0.46 ? 14.0 : 11.0;
        vec3 skySlot = lookupMaterialLut(skyMatId, clamp(lutSkyCol, 0.0, 6.0));
        glyphCol = skySlot.x;
        renderBank = skySlot.y;
        baseGlyphCol = glyphCol;
        baseRenderBank = renderBank;
      } else {
        vec3 lutHeader = lookupMaterialLut(matId, 0.0);
        float primaryCount = lutHeader.z;
        // True Multi-Material Amalgamation: real-life stone, floors, columns & rock combine weathered mineral,
        // moss/lichen pockets, earth/grime veins & chiseled bevels — NEVER monotonous single-glyph wallpaper!
        float pickMatId = matId;
        float creviceDensityDrop = silBehind * 1.05 + normCreaseAo * 0.65;
        float lutCol = 0.0;
        float varSeed = hash12(cellIdx * 0.73 + vec2(matId * 3.1, 1.7));
        float patchBroad = smoothstep(0.28, 0.74, smoothWave);
        float veinOsc = sin(vUv.x * 26.0 + smoothWave * 5.2 - vUv.y * 19.0) * 0.5 + 0.5;
        if (matId < 0.25 && isFlatFloor) {
          // Solid interlocking pure-ASCII flagstones: stay in dense readable glyphs (:+░▒#% c s m n v r)
          // while deep shadow recesses dip down to ':' / ',' without sparse tiny dots punching black holes.
          float floorCue = clamp(multiCueIndex * 0.88 + (smoothWave - 0.5) * 0.34 + (varSeed - 0.5) * 0.16, 0.0, 0.999);
          float minFloorSlot = mix(2.0, 5.0, smoothstep(0.03, 0.16, lum));
          lutCol = clamp(floor(minFloorSlot + floorCue * (primaryCount - 1.0 - minFloorSlot) - silBehind * 0.65), minFloorSlot, primaryCount - 1.0);
          if (abs(lutCol - 6.0) < 0.4) {
            lutCol = (varSeed > 0.45) ? 7.0 : 5.0; // replace flat '=' with stippled '░' or '+'
          }
          // Natural amalgamated mineral/earth/lichen/moss pockets on floors
          if (patchBroad > 0.64 && veinOsc > 0.52) {
            pickMatId = (varSeed > 0.52) ? 4.0 : 5.0; // curved organic stone/grime weave (c s m n)
            lutCol = clamp(floor(6.0 + floorCue * 5.0), 6.0, 11.0);
          } else if (roughness < 0.86 && varSeed > 0.72) {
            pickMatId = 11.0; // damp mineral pebble shimmer (~ ≈ o O)
            lutCol = clamp(floor(4.0 + floorCue * 5.0), 3.0, 10.0);
          } else if (patchBroad < 0.32 && veinOsc > 0.68) {
            pickMatId = 13.0; // dry mossy/lichen floor seam grain (u n w v)
            lutCol = clamp(floor(4.0 + floorCue * 5.0), 3.0, 9.0);
          }
        } else {
          // Solid columns, stairs, rock cavern dome & props: interlocking multi-material ASCII grains without painted fill
          float maxMinCol = (matId < 0.25) ? 5.0 : 3.2;
          float solidMinCol = mix(maxMinCol * 0.45, maxMinCol, smoothstep(0.025, 0.18, lum));
          solidMinCol = min(max(0.0, primaryCount - 3.0), solidMinCol);
          float shapedCue = (matId < 0.25)
            ? clamp(pow(max(multiCueIndex, 0.0), 0.92) + (smoothWave - 0.5) * 0.28 + (varSeed - 0.5) * 0.16, 0.0, 0.999)
            : clamp(multiCueIndex + (smoothWave - 0.5) * 0.18, 0.0, 0.999);
          float mappedCol = solidMinCol + shapedCue * max(1.0, primaryCount - 1.0 - solidMinCol);
          lutCol = clamp(floor(mappedCol - creviceDensityDrop * 0.55), solidMinCol, primaryCount - 1.0);
          if (matId < 0.25) {
            if (abs(lutCol - 6.0) < 0.4) {
              lutCol = (varSeed > 0.5) ? 8.0 : 7.0; // '▒' or '░' instead of '=' CRT bar
            }
            if (surfNormal.y < -0.15 && isDistantVista > 0.22 && patchBroad > 0.42) {
              pickMatId = 4.0; // natural weathered limestone grain on cavern ceiling
              lutCol = clamp(floor(6.0 + shapedCue * 5.0), 6.0, 11.0);
            } else if (patchBroad > 0.68 && veinOsc > 0.46) {
              pickMatId = 5.0; // earthy mortar / sedimentary seam amalgamation (n m [ ])
              lutCol = clamp(floor(5.0 + shapedCue * 5.0), 5.0, 10.0);
            } else if (varSeed > 0.78 && abs(surfNormal.x) > 0.45) {
              pickMatId = 8.0; // chiseled travertine/bone mineral fleck on column flanks
              lutCol = clamp(floor(5.0 + shapedCue * 5.0), 5.0, 10.0);
            }
          }
        }
        float baseLutCol = lutCol;
        if (matId > 1.5 && abs(matId - 13.0) > 0.5 && (1.0 - roughness) * fresnelRim > 0.44 && lum > 0.54) {
          baseLutCol = (patchHash > 0.88) ? 21.0 : 20.0;
        }
        vec3 baseResolved = lookupMaterialLut(pickMatId, baseLutCol);
        baseGlyphCol = baseResolved.x;
        baseRenderBank = baseResolved.y;
        // Organic broken contour edges (never draw an unbroken computer-straight ruler line along masonry!)
        bool brokenContourKeep = (hash12(cellIdx * 1.37 + vec2(3.1, 7.3)) > 0.22) || (smoothWave > 0.68);
        if (isPrimarySilhouette && brokenContourKeep) {
          float eIdx = 0.0;
          if (horizBias) eIdx = 3.0;
          else if (absX > absY * 1.60) eIdx = 0.0;
          else if (absY > absX * 1.60) eIdx = 3.0;
          else eIdx = (gx * gy > 0.0) ? 2.0 : 1.0;
          lutCol = 16.0 + eIdx;
          vec3 edgeResolved = lookupMaterialLut(matId, lutCol);
          glyphCol = edgeResolved.x;
          renderBank = edgeResolved.y;
        } else {
          glyphCol = baseGlyphCol;
          renderBank = baseRenderBank;
        }
        if (uAtlasRows > 8.5 && focalSharpness > 0.62 && (smoothWave * 0.55 + curvatureCue * 0.85) > 0.72) {
          renderBank = clamp(renderBank + 8.0, 0.0, uAtlasRows - 1.0);
        }
      }
    } else {
      // Legacy 14 / 32 / 64 progressive preset compatibility path
      renderBank = clamp(mod(matId, max(1.0, uAtlasRows)), 0.0, max(0.0, uAtlasRows - 1.0));
      glyphCol = isDeepVoid
        ? (cellStipple > 0.96 ? 1.0 : 0.0)
        : (isFarSky ? floor(clamp(lum + (skyBayer - 0.5) * 0.22, 0.0, 0.99) * 3.0) : clamp(floor(multiCueIndex * uToneCount), 0.0, max(0.0, uToneCount - 1.0)));
      if (isEdge) {
        if (uAtlasRows < 1.5) {
          if (horizBias) glyphCol = 12.0;
          else if (absX > absY * 1.8) glyphCol = 9.0;
          else if (absY > absX * 1.8) glyphCol = gy < 0.0 ? 13.0 : 12.0;
          else glyphCol = (gx * gy > 0.0) ? 11.0 : 10.0;
        } else {
          if (horizBias) glyphCol = uEdgeStart + 3.0;
          else if (absX > absY * 1.65) glyphCol = uEdgeStart;
          else if (absY > absX * 1.65) glyphCol = uEdgeStart + 3.0;
          else glyphCol = (gx * gy > 0.0) ? (uEdgeStart + 2.0) : (uEdgeStart + 1.0);
        }
      }
    }

    // Zero sub-pixel strokeWarp preserves razor-crisp carved masonry, stair treads, and ironwork edges
    vec2 strokeWarp = vec2(0.0);
    float glyphMask = sampleGlyphMask(glyphCol, renderBank, gridPx + strokeWarp, uCellSize, isPrimarySilhouette ? 1.0 : focalSharpness);

    // Chiaroscuro color balance (keeps twilight sky, warm masonry & crimson/gold accents cohesive)
    vec3 balancedColor = centerColor;
    if (!isDeepVoid && !isFarSky) {
      vec3 chromaticLift = mix(vec3(0.016, 0.022, 0.036), balancedColor * 0.38 + vec3(0.014, 0.019, 0.032), 0.52);
      balancedColor = max(balancedColor, chromaticLift);
    }

    float bLum = dot(balancedColor, REC709_LUMA);
    float adaptiveSat = mix(min(uSaturation * 1.02, 1.14), min(uSaturation * 1.12, 1.24), focalSharpness);
    vec3 chroma = mix(vec3(bLum), balancedColor, adaptiveSat);
    // Restrained saturation + sculpted highlight shoulder on BOTH flat floors AND angled stair treads/risers
    // (stops blurry white block blowout on carved staircases and restores crisp dark-riser separation!)
    bool isStairOrSlope = !isFlatFloor && (surfNormal.y > 0.34);
    // Broad painterly warm-sandstone / cool-slate / mossy-olive wash breaks flat single-color stone expanses!
    if (!isDeepVoid && !isFarSky && matId < 0.25) {
      float macroA = sin(vUv.x * 11.5 + vUv.y * 6.2 + centerDepth * 5.0) * 0.5 + 0.5;
      float macroB = cos(vUv.x * 7.3 - vUv.y * 13.8 - centerDepth * 3.4) * 0.5 + 0.5;
      vec3 macroWarm = vec3(1.22, 0.99, 0.78);
      vec3 macroCool = vec3(0.76, 0.92, 1.24);
      vec3 macroMoss = vec3(0.86, 1.04, 0.88);
      vec3 macroTint = mix(mix(macroCool, macroWarm, macroA), macroMoss, macroB * (isFlatFloor ? 0.34 : 0.18));
      chroma *= mix(vec3(1.0), macroTint, isFlatFloor ? 0.58 : 0.32);

      // Allow rich warm sandstone/amber fire bounce vs cool slate-indigo moonlight variation (classical oil glazing)
      float stoneSatCap = isFlatFloor ? 0.62 : (isStairOrSlope ? 0.62 : 0.66);
      float cMax = max(chroma.r, max(chroma.g, chroma.b));
      float cMin = min(chroma.r, min(chroma.g, chroma.b));
      float cSat = cMax > 0.0001 ? (cMax - cMin) / cMax : 0.0;
      if (cSat > stoneSatCap) {
        float sScale = stoneSatCap / cSat;
        chroma = vec3(cMax) - (vec3(cMax) - chroma) * sScale;
      }
      float sLum = dot(chroma, REC709_LUMA);
      float stoneShoulder = isFlatFloor ? 0.44 : (isStairOrSlope ? 0.38 : 0.58);
      if (sLum > stoneShoulder) {
        float rolledLum = stoneShoulder + (sLum - stoneShoulder) * (isStairOrSlope ? 0.24 : 0.40);
        chroma *= (rolledLum / max(sLum, 0.0001));
      }
    }
    vec3 liftedCol = pow(max(vec3(0.0), chroma), vec3(mix(0.95, 0.90, focalSharpness)));

    // CLASSICAL REALISM PAINTERLY VALUE SHIFT (Gurney / Sorolla / Rembrandt / Sargent):
    // 1. No pure black shadows: darks shift to darker, cooler/earthier chromatic versions of EACH material's hue.
    // 2. Warm key highlights: lights shift lighter & subtly warmer (ivory/ochre), rolled off gently (no flat white blowouts).
    // 3. Notan value grouping: recessed vaults & floors keep readable atmospheric darks instead of pitch-black holes.
    // 4. Lost-and-found edges: crisp dark ink ONLY where light meets shadow; soften edges inside deep shadow.
    float litMix = smoothstep(0.04, 0.42, bLum);
    float shadowMix = 1.0 - smoothstep(0.02, 0.34, bLum);
    float hiMix = smoothstep(0.42, 0.90, bLum);
    float distCalm = 1.0 - isDistantVista * 0.22;
    float silAo = nearSilhouette ? 0.92 : 1.0;
    float silDamp = nearSilhouette ? 0.97 : 1.0;

    // Dota 2 / SC2 / WoW Half-Lambert wrapped hemisphere fill so flat floors & curved domes read solid
    float upPlane = clamp(surfNormal.y * 0.5 + 0.5, 0.0, 1.0);
    float halfLambertWrap = pow(upPlane, 1.25);
    vec3 skyCoolShadow = vec3(0.145, 0.195, 0.335);
    vec3 earthWarmBounce = vec3(0.165, 0.122, 0.098);
    vec3 planeAmbientFill = mix(earthWarmBounce, skyCoolShadow, halfLambertWrap);

    // Classical oil glazing (cool ultramarine recesses vs warm burnt-umber bounce) + crisp scumbled highlights
    vec3 safeMatBase = max(chroma, vec3(0.088, 0.098, 0.138));
    float warmPoolHint = smoothstep(0.02, 0.18, chroma.r - chroma.b);
    vec3 glazeTempShift = mix(vec3(0.86, 0.94, 1.16), vec3(1.14, 0.94, 0.78), warmPoolHint);
    vec3 matShadowTint = mix(safeMatBase * 0.64 * glazeTempShift, planeAmbientFill, 0.32);
    vec3 matHighlightTint = mix(liftedCol, liftedCol * vec3(1.09, 1.03, 0.90) + vec3(0.04, 0.032, 0.014), 0.36);

    // Smoothly blend material shadow -> midtone -> warm lit highlight across luminance
    vec3 painterCol = (!isDeepVoid && !isFarSky && !isEmissiveMat)
      ? mix(mix(matShadowTint, chroma, litMix), matHighlightTint, hiMix * 0.58)
      : liftedCol;

    // 3D normal-oriented sculptural facet shading & subtle warm/cool directional temperature split
    float faceShade = (!isDeepVoid && !isFarSky && !isFlatFloor && !isEmissiveMat)
      ? clamp(0.86 + surfNormal.x * 0.20 + surfNormal.y * 0.15 + (1.0 - nz) * 0.14, 0.72, 1.20)
      : 1.0;
    vec3 warmCoolNormal = (!isDeepVoid && !isFarSky && !isEmissiveMat)
      ? vec3(1.0 + surfNormal.x * 0.08, 1.0 + surfNormal.y * 0.03, 1.0 - surfNormal.x * 0.08)
      : vec3(1.0);
    // Cool aerial perspective gently recedes distant colonnade piers behind warm/crisp foreground masonry
    vec3 aerialTint = mix(vec3(1.0), vec3(0.82, 0.90, 1.12), isDistantVista * 0.58);

    vec3 substrateCol = painterCol * faceShade * warmCoolNormal * aerialTint;
    if (!isDeepVoid && !isFarSky && !isEmissiveMat) {
      // Soft painterly highlight shoulder roll-off prevents blown-out white stairs / oculus rim
      float archLum = dot(substrateCol, REC709_LUMA);
      float shoulder = isVegetation ? 0.72 : (isStairOrSlope ? 0.52 : (matId >= 0.25 ? 0.68 : 0.62));
      if (archLum > shoulder) {
        float rolledArchLum = shoulder + (archLum - shoulder) * (isStairOrSlope ? 0.30 : 0.42);
        substrateCol *= (rolledArchLum / max(archLum, 0.0001));
      }
      // Guarantee solid chromatic shadow luminance so dark stonework & domes keep rich hue
      float minPainterLum = isFlatFloor ? 0.105 : 0.118;
      float curLum = dot(substrateCol, REC709_LUMA);
      if (curLum < minPainterLum) {
        substrateCol = mix(matShadowTint, substrateCol + matShadowTint * 0.62, curLum / max(minPainterLum, 0.001));
      }
    }

    // FF1/FF2 Pixel Remaster + Rembrandt soft contour: NO harsh thick black marker outlines on stone slabs/floors/dome!
    float litEdgeFocus = mix(0.18, 0.85, smoothstep(0.08, 0.48, bLum));
    float inkSilMask = 0.0;
    float inkCreaseMask = 0.0;
    if (!isDeepVoid && !isFarSky && !isEmissiveMat && !isFlatFloor) {
      vec2 pxStep = vec2(0.75) / max(vec2(1.0), uResolution);
      float pdL = sampleDepthNorm(vUv + vec2(-pxStep.x, 0.0));
      float pdR = sampleDepthNorm(vUv + vec2( pxStep.x, 0.0));
      float pdT = sampleDepthNorm(vUv + vec2( 0.0,  pxStep.y));
      float pdB = sampleDepthNorm(vUv + vec2( 0.0, -pxStep.y));
      float pxSilPos = (
        max(0.0, pdL - pxDepth) +
        max(0.0, pdR - pxDepth) +
        max(0.0, pdT - pxDepth) +
        max(0.0, pdB - pxDepth)
      ) * uDepthEdgeWeight;
      if (pxDepth < 0.992 && isDistantVista < 0.50) {
        float pxSilLo = isVegetation ? (uEdgeThreshold * 6.40) : (uEdgeThreshold * 3.10);
        float pxSilHi = isVegetation ? (uEdgeThreshold * 9.00) : (uEdgeThreshold * 4.80);
        inkSilMask = smoothstep(pxSilLo, pxSilHi, pxSilPos) * (1.0 - isDistantVista * 0.85) * (isVegetation ? 0.14 : 0.30) * litEdgeFocus;
      }
      if (!isVegetation && pxDepth < 0.48 && isDistantVista < 0.30) {
        vec3 pnL = sampleAuxNormal(vUv + vec2(-pxStep.x, 0.0));
        vec3 pnR = sampleAuxNormal(vUv + vec2( pxStep.x, 0.0));
        vec3 pnT = sampleAuxNormal(vUv + vec2( 0.0,  pxStep.y));
        vec3 pnB = sampleAuxNormal(vUv + vec2( 0.0, -pxStep.y));
        float pxNormCurv = clamp((length(pnR - pnL) + length(pnT - pnB)) * 0.45, 0.0, 1.0);
        inkCreaseMask = smoothstep(1.05, 1.32, pxNormCurv) * 0.08 * litEdgeFocus;
      }
    }
    float inkMask = clamp(max(inkSilMask, inkCreaseMask), 0.0, 1.0);

    // Zero chromatic background bleed (bgScale = 0.0): ASCII glyphs carry 100% of material hue & value,
    // seated over a rich twilight chromatic obsidian base rather than dead void #000000.
    float bgScale = 0.0;
    float fgScale = mix(1.16, 1.48, litMix);
    if (isEmissiveMat) {
      fgScale = mix(1.26, 1.66, litMix);
    } else if (isVegetation) {
      fgScale = mix(0.92, 1.24, litMix);
    } else if (isFlatFloor && matId < 0.25) {
      fgScale = mix(0.98, 1.28, litMix);
    } else if (isStairOrSlope && matId < 0.25) {
      fgScale = mix(0.96, 1.24, litMix);
    }

    vec3 obsidianFloor = max(uShadowFloorColor, vec3(0.036, 0.046, 0.078));
    vec3 baseBg = isDeepVoid
      ? mix(obsidianFloor, skyCoolShadow * 0.42, 0.35)
      : (isFarSky
        ? obsidianFloor * mix(0.96, 1.36, smoothstep(0.22, 0.72, lum))
        : obsidianFloor * mix(0.72, 0.96, silAo));

    vec3 interiorFg = isFarSky
      ? clamp(balancedColor * mix(1.22, 1.58, smoothstep(0.18, 0.68, lum)) + vec3(0.05, 0.065, 0.115), 0.0, 1.0)
      : clamp(max(matShadowTint * 0.92, substrateCol * fgScale) * distCalm * silDamp * mix(0.78, 1.0, creviceAo), 0.0, 1.0);

    // Rembrandt chromatic darks + material-faithful rimmed silhouette polarity
    vec3 darkInkPrimary = mix(vec3(0.032, 0.040, 0.072), matShadowTint * 0.48, 0.55);
    vec3 matHueDir = normalize(substrateCol + vec3(0.020, 0.024, 0.034));
    vec3 rimTintPrimary = clamp(substrateCol * 1.36 + matHueDir * (0.09 + 0.11 * fresnelRim), 0.0, 1.0);
    vec3 rimTintStruct  = clamp(substrateCol * 1.20 + matHueDir * 0.06, 0.0, 1.0);
    float silInkAmt = (isVegetation ? 0.18 : 0.34) * mix(0.55, 1.0, litEdgeFocus);
    float silBgInkAmt = (isVegetation ? 0.06 : 0.10) * litEdgeFocus;

    vec3 fgCol = isPrimarySilhouette
      ? mix(interiorFg, rimTintPrimary, silInkAmt)
      : (isStructuralEdge ? mix(interiorFg, rimTintStruct, 0.24) : interiorFg);
    vec3 bgCol = isPrimarySilhouette
      ? mix(baseBg, darkInkPrimary, silBgInkAmt)
      : baseBg;

    fgCol *= menuDim;
    bgCol *= menuDim;

    float floorStrengthMul = (isFlatFloor && matId < 0.25 && !isPrimarySilhouette && !isStructuralEdge) ? 0.94 : (isStairOrSlope && matId < 0.25 ? 0.96 : 1.0);
    float tierGlyphStrength = isPrimarySilhouette
      ? (isVegetation ? 0.92 : 0.98)
      : (isStructuralEdge
        ? 0.96
        : (isFarSky
          ? (lum > 0.22 ? 0.74 : 0.50)
          : clamp(mix(0.88, 1.00, litMix) * floorStrengthMul * mix(0.78, 1.0, creviceAo) * (isDistantVista > 0.5 ? 0.92 : 1.0) * (isEmissiveMat ? 1.15 : 1.0), 0.74, 1.0)));
    float glyphBlend = isDeepVoid ? 0.0 : clamp(glyphMask * tierGlyphStrength, 0.0, 1.0);
    // Honest 100% pure ASCII glyph output (bgScale = 0.0): ZERO painted under-tile rectangles or solidShadowVeil!
    // Surface solidity comes strictly from interlocking ASCII glyph masks over deep obsidian #030408 background.
    vec3 outRgb = mix(bgCol, fgCol, glyphBlend);

    // Very restrained painterly shadow accent strictly on close depth jumps
    if (inkMask > 0.005) {
      float inkStrength = mix(0.08, 0.17, inkSilMask) * (isVegetation ? 0.32 : 1.0) * (1.0 - glyphBlend * 0.65);
      outRgb = mix(outRgb, darkInkPrimary * menuDim, inkMask * inkStrength);
    }

    // Optional Isolation Debug Strip Modes:
    //   1=Clay Silhouettes, 2=Clay +Structural, 3=Quiet Shadows
    //   4=Material ID / Depth, 5=View-Space Normals, 6=Silhouette Mask, 7=Structural Edge Mask
    //   8=No Outline Pass (Material Texture), 9=Silhouettes Only, 10=Silhouettes + Structural
    if (uDebugTier > 0.5 && uDebugTier < 1.5) {
      vec3 clay = isFarSky ? balancedColor * menuDim : mix(vec3(0.42, 0.45, 0.50), balancedColor * 0.85, 0.55) * menuDim;
      outRgb = mix(clay, darkInkPrimary * menuDim, max(inkSilMask * 0.65, isPrimarySilhouette ? glyphMask * 0.48 : 0.0));
    } else if (uDebugTier >= 1.5 && uDebugTier < 2.5) {
      vec3 clay = isFarSky ? balancedColor * menuDim : mix(vec3(0.38, 0.41, 0.47), balancedColor * 0.88, 0.65) * menuDim;
      outRgb = mix(clay, darkInkPrimary * menuDim, max(inkMask * 0.62, isEdge ? glyphMask * 0.42 : 0.0));
    } else if (uDebugTier >= 2.5 && uDebugTier < 3.5) {
      vec3 quietFg = isPrimarySilhouette ? darkInkPrimary : (isStructuralEdge ? rimTintStruct : mix(baseBg, substrateCol * 1.04, 0.68 * litMix));
      outRgb = mix(bgCol, quietFg * menuDim, glyphBlend);
      if (inkMask > 0.005) outRgb = mix(outRgb, darkInkPrimary * menuDim, inkMask * 0.58);
    } else if (uDebugTier >= 3.5 && uDebugTier < 4.5) {
      // Mode 4 (B): Authoritative Material/Object ID tint + Linear Depth contour
      float dVis = isFarSky ? 0.08 : clamp(1.0 - centerDepth * 1.15, 0.14, 1.0);
      vec3 idCol = vec3(
        0.5 + 0.45 * cos(6.28318 * (matId / 15.0 + 0.00)),
        0.5 + 0.45 * cos(6.28318 * (matId / 15.0 + 0.33)),
        0.5 + 0.45 * cos(6.28318 * (matId / 15.0 + 0.67))
      );
      outRgb = isDeepVoid ? vec3(0.02, 0.02, 0.04) : (isFarSky ? vec3(0.08, 0.10, 0.18) : idCol * dVis);
    } else if (uDebugTier >= 4.5 && uDebugTier < 5.5) {
      // Mode 5 (C): View-Space Surface Normals from tMatAux
      outRgb = isDeepVoid ? vec3(0.02, 0.02, 0.04) : (isFarSky ? vec3(0.05, 0.07, 0.12) : surfNormal * 0.5 + 0.5);
    } else if (uDebugTier >= 5.5 && uDebugTier < 6.5) {
      // Mode 6 (D): Silhouette Mask (cyan = cell-level isPrimarySilhouette, red = pixel-level inkSilMask)
      float cellSil = isPrimarySilhouette ? 1.0 : 0.0;
      outRgb = vec3(inkSilMask, cellSil * 0.90, cellSil * 1.0);
      if (!isPrimarySilhouette && inkSilMask < 0.01) {
        outRgb = vec3(clamp(dSilPos * 0.45, 0.0, 0.18));
      }
    } else if (uDebugTier >= 6.5 && uDebugTier < 7.5) {
      // Mode 7 (E): Structural Edge Mask (amber = cell-level isStructuralEdge, magenta = pixel-level inkCreaseMask)
      float cellStruct = isStructuralEdge ? 1.0 : 0.0;
      outRgb = vec3(max(cellStruct * 0.95, inkCreaseMask), cellStruct * 0.72, inkCreaseMask * 0.95);
      if (!isStructuralEdge && inkCreaseMask < 0.01) {
        outRgb = vec3(clamp(normalCurvature * 0.35, 0.0, 0.28));
      }
    } else if (uDebugTier >= 7.5 && uDebugTier < 8.5) {
      // Mode 8 (Wave 4 A): NO OUTLINE PASS — Pure interior material-aware ASCII glyphs only
      float pureMask = sampleGlyphMask(baseGlyphCol, baseRenderBank, px, uCellSize, focalSharpness);
      float noEdgeStrength = isFarSky
        ? (lum > 0.28 ? 0.28 : 0.14)
        : clamp(mix(0.34, 0.58, litMix) * distCalm * (isEmissiveMat ? 1.15 : (isVegetation ? 1.04 : 0.96)), 0.18, 0.64);
      outRgb = mix(baseBg * menuDim, interiorFg * menuDim, isDeepVoid ? 0.0 : pureMask * noEdgeStrength);
    } else if (uDebugTier >= 8.5 && uDebugTier < 9.5) {
      // Mode 9 (Wave 4 B): SILHOUETTES ONLY over material-aware ASCII (no structural edge pass)
      float silOnlyMask = isPrimarySilhouette
        ? glyphMask
        : sampleGlyphMask(baseGlyphCol, baseRenderBank, px, uCellSize, focalSharpness);
      vec3 sFg = isPrimarySilhouette ? mix(interiorFg, darkInkPrimary, 0.42) : interiorFg;
      vec3 sBg = isPrimarySilhouette ? mix(baseBg, darkInkPrimary, 0.12) : baseBg;
      float sStr = isPrimarySilhouette
        ? 0.62
        : (isFarSky ? (lum > 0.28 ? 0.28 : 0.14) : clamp(mix(0.34, 0.58, litMix) * distCalm * (isEmissiveMat ? 1.15 : (isVegetation ? 1.04 : 0.96)), 0.18, 0.64));
      outRgb = mix(sBg * menuDim, sFg * menuDim, isDeepVoid ? 0.0 : silOnlyMask * sStr);
      if (inkSilMask > 0.005) {
        outRgb = mix(outRgb, darkInkPrimary * menuDim, inkSilMask * 0.62);
      }
    } else if (uDebugTier >= 9.5 && uDebugTier < 10.5) {
      // Mode 10 (Wave 4 C): SILHOUETTES + STRUCTURAL EDGES (before final distance attenuation balance)
      outRgb = mix(bgCol, fgCol, glyphBlend);
      if (inkMask > 0.005) {
        outRgb = mix(outRgb, darkInkPrimary * menuDim, inkMask * mix(0.40, 0.62, inkSilMask));
      }
    }

    outRgb = max(outRgb, uShadowFloorColor * 0.24);
    gl_FragColor = vec4(outRgb, 1.0);
  }
`;

export const PROCEDURAL_FIRE_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const PROCEDURAL_FIRE_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;
  uniform float uTime;
  uniform float uSeed;
  uniform vec3 uCoreColor;
  uniform vec3 uMidColor;
  uniform vec3 uOuterColor;
  uniform float uOpacity;
  varying vec2 vUv;

  float fireHash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float fireNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    float a = fireHash(i);
    float b = fireHash(i + vec2(1.0, 0.0));
    float c = fireHash(i + vec2(0.0, 1.0));
    float d = fireHash(i + vec2(1.0, 1.0));
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(a, b, u.x) + (c - a) * u.y * (1.0 - u.x) + (d - b) * u.x * u.y;
  }

  float fireFbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * fireNoise(p);
      p = p * 2.03 + vec2(1.7, 9.2);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 uv = vUv;
    float h = clamp(uv.y, 0.0, 1.0);
    // Organic sinuous turbulence warping flame horizontally so silhouettes curl like real torches
    vec2 q = vec2(uv.x * 3.2 + uSeed * 2.1, uv.y * 3.6 - uTime * 3.1);
    float n = fireFbm(q);
    float n2 = fireFbm(q * 2.1 + vec2(n * 1.4 - 0.7, -uTime * 1.9));
    float turb = mix(n, n2, 0.50);

    float sway = (sin(uTime * 4.1 + uSeed + h * 4.8) * 0.11 + (turb - 0.5) * 0.24) * smoothstep(0.0, 0.55, h);
    float cx = abs((uv.x - 0.5) - sway);
    // Teardrop torch silhouette: swells slightly above brazier bowl, curls smoothly to flickering wisps
    float bulge = sin(pow(h, 0.65) * 3.14159);
    float width = mix(0.14, 0.36, bulge) * (1.0 - smoothstep(0.55, 1.0, h) * 0.78);

    float shape = 1.0 - smoothstep(width * 0.22, width * (0.68 + turb * 0.85), cx);
    float vertMask = smoothstep(0.0, 0.12, h) * smoothstep(1.0, 0.10, h + (turb - 0.5) * 0.55);
    // Carve flickering lick holes near upper tips for authentic dancing tongues
    float lickCut = smoothstep(0.12, 0.62, turb + (1.0 - h) * 0.55);
    float flame = clamp(shape * vertMask * lickCut * 1.45, 0.0, 1.0);

    // Three-stop warm ember thermal ramp (avoid blowing out ASCII ramp into solid white blocks)
    vec3 col = mix(uOuterColor, uMidColor, smoothstep(0.15, 0.54, flame));
    col = mix(col, uCoreColor, smoothstep(0.58, 0.96, flame * (1.05 - h * 0.62)));

    float alpha = smoothstep(0.12, 0.62, flame) * uOpacity;
    if (alpha < 0.03) discard;
    gl_FragColor = vec4(col * (0.68 + flame * 0.52), alpha);
  }
`;

/**
 * Shared GLSL Procedural Turbulence Fire ShaderMaterial.
 * Replaces stacked-box/conical voxel flames and static ASCII text flames everywhere.
 */
export function createProceduralFireMaterial(opts = {}) {
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: Number(opts.time) || 0.0 },
      uSeed: { value: Number(opts.seed) || 0.0 },
      uCoreColor: { value: new THREE.Color(opts.coreColor ?? 0xfff0c8) },
      uMidColor: { value: new THREE.Color(opts.midColor ?? 0xff9438) },
      uOuterColor: { value: new THREE.Color(opts.outerColor ?? 0xa83214) },
      uOpacity: { value: opts.opacity !== undefined ? Number(opts.opacity) : 0.90 },
    },
    vertexShader: PROCEDURAL_FIRE_VERTEX_SHADER,
    fragmentShader: PROCEDURAL_FIRE_FRAGMENT_SHADER,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
  tagAsciiMaterialFamily(mat, 'FIRE', { roughnessOverride: 0.22 });
  mat.userData.isProceduralFire = true;
  return mat;
}

const MAT_AUX_VERTEX_SHADER = /* glsl */ `
  #include <common>
  #include <skinning_pars_vertex>
  varying vec3 vAuxViewNormal;
  varying vec2 vAuxUv;
  void main() {
    vAuxUv = uv;
    #include <beginnormal_vertex>
    #include <skinbase_vertex>
    #include <skinnormal_vertex>
    #include <defaultnormal_vertex>
    vAuxViewNormal = normalize(transformedNormal);
    #include <begin_vertex>
    #include <skinning_vertex>
    #include <project_vertex>
  }
`;

const MAT_AUX_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;
  uniform float uMatIdNorm;
  uniform float uRoughness;
  uniform float uUseAlphaMap;
  uniform float uAlphaTest;
  uniform sampler2D tAlphaMap;
  varying vec3 vAuxViewNormal;
  varying vec2 vAuxUv;
  void main() {
    if (uUseAlphaMap > 0.5) {
      float a = texture2D(tAlphaMap, vAuxUv).a;
      if (a < uAlphaTest) discard;
    }
    vec3 n = normalize(vAuxViewNormal);
    gl_FragColor = vec4(uMatIdNorm, n.x * 0.5 + 0.5, n.y * 0.5 + 0.5, uRoughness);
  }
`;

const MAT_AUX_FIRE_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;
  uniform float uTime;
  uniform float uSeed;
  uniform float uMatIdNorm;
  varying vec2 vUv;
  float fireHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
  float fireNoise(vec2 p) {
    vec2 i = floor(p); vec2 f = fract(p);
    float a = fireHash(i); float b = fireHash(i + vec2(1.0, 0.0));
    float c = fireHash(i + vec2(0.0, 1.0)); float d = fireHash(i + vec2(1.0, 1.0));
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(a, b, u.x) + (c - a) * u.y * (1.0 - u.x) + (d - b) * u.x * u.y;
  }
  float fireFbm(vec2 p) {
    float v = 0.0; float a = 0.5;
    for (int i = 0; i < 3; i++) { v += a * fireNoise(p); p = p * 2.03 + vec2(1.7, 9.2); a *= 0.5; }
    return v;
  }
  void main() {
    float h = clamp(vUv.y, 0.0, 1.0);
    vec2 q = vec2(vUv.x * 3.2 + uSeed * 2.1, vUv.y * 3.6 - uTime * 3.1);
    float turb = fireFbm(q);
    float sway = (sin(uTime * 4.1 + uSeed + h * 4.8) * 0.11 + (turb - 0.5) * 0.24) * smoothstep(0.0, 0.55, h);
    float cx = abs((vUv.x - 0.5) - sway);
    float width = mix(0.14, 0.36, sin(pow(h, 0.65) * 3.14159)) * (1.0 - smoothstep(0.55, 1.0, h) * 0.78);
    float flame = (1.0 - smoothstep(width * 0.22, width * (0.68 + turb * 0.85), cx)) *
                  smoothstep(0.0, 0.12, h) * smoothstep(1.0, 0.10, h + (turb - 0.5) * 0.55);
    if (flame < 0.14) discard;
    gl_FragColor = vec4(uMatIdNorm, 0.5, 0.72, 0.24);
  }
`;

/**
 * Reusable WebGL2 / Three.js GPU Post-Process ASCII Renderer.
 * Converts any (scene, camera) pair into a crisp ASCII-shaded canvas.
 */
export function createWebglAsciiRenderer(opts = {}) {
  const rendererId = String(opts.rendererId || nextShaderRendererId('webgl_ascii'));
  const initW = Math.max(48, Math.round(Number(opts.width) || 1920));
  const initH = Math.max(48, Math.round(Number(opts.height) || 1080));
  const gridOpts = {
    dynamicGrid: opts.dynamicGrid,
    targetCells: opts.targetCells,
    glyphAspect: opts.glyphAspect,
    cellW: opts.cellW,
    cellH: opts.cellH,
  };
  let activeGrid = computeMicroAsciiGrid(initW, initH, gridOpts);
  let cellW = activeGrid.cellW;
  let cellH = activeGrid.cellH;

  if (!isWebGlSupported()) {
    const unsupportedHealth = {
      ok: false,
      runnable: false,
      rendererId,
      preservedLastGood: false,
      fallbackMode: 'fallback_2d',
      error: formatShaderErrorReport({ rendererId, stage: 'capability', label: 'webgl_probe', message: 'WebGL2/WebGL unavailable; 2D fallback active', fallbackMode: 'fallback_2d' }),
      errorCount: 1,
    };
    return {
      supported: false,
      isSoftwareGl: false,
      canvas: null,
      renderer: null,
      reason: 'no_webgl',
      setSize(w, h) {
        activeGrid = computeMicroAsciiGrid(w, h, gridOpts);
        cellW = activeGrid.cellW;
        cellH = activeGrid.cellH;
      },
      render() { return null; },
      updatePostShader() { return { ok: false, preservedLastGood: false, error: unsupportedHealth.error }; },
      getShaderHealth() { return { ...unsupportedHealth }; },
      getDiagnostics() {
        return {
          supported: false,
          rendererId,
          isSoftwareGl: false,
          renderer: 'fallback_2d',
          shaderHealth: { ...unsupportedHealth },
          width: activeGrid.width,
          height: activeGrid.height,
          cols: activeGrid.cols,
          rows: activeGrid.rows,
          totalCells: activeGrid.totalCells,
          cellW,
          cellH,
        };
      },
      dispose() {},
    };
  }

  let canvas = null;
  let gl = null;
  let isSoftwareGl = false;
  let renderer = null;
  try {
    canvas = document.createElement('canvas');
    canvas.width = initW;
    canvas.height = initH;
    gl = canvas.getContext('webgl2', {
      antialias: false,
      alpha: false,
      depth: true,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    }) || canvas.getContext('webgl', {
      antialias: false,
      alpha: false,
      depth: true,
      preserveDrawingBuffer: true,
    });
    if (!gl) {
      reportShaderFailure({ rendererId, stage: 'context', label: 'getContext', message: 'WebGL context creation returned null', fallbackMode: 'fallback_2d' });
      return {
        supported: false,
        isSoftwareGl: false,
        canvas: null,
        renderer: null,
        reason: 'context_failed',
        setSize() {},
        render() { return null; },
        updatePostShader() { return { ok: false, preservedLastGood: false, error: getGlobalShaderDiagnostics().lastError }; },
        getShaderHealth() { return { ok: false, runnable: false, rendererId, preservedLastGood: false, fallbackMode: 'fallback_2d', error: getGlobalShaderDiagnostics().lastError, errorCount: 1 }; },
        getDiagnostics() { return { supported: false, rendererId, isSoftwareGl: false, renderer: 'fallback_2d', shaderHealth: { ok: false, runnable: false, fallbackMode: 'fallback_2d' } }; },
        dispose() {},
      };
    }
    isSoftwareGl = detectSoftwareWebGl(gl);
    const dpr = isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);

    renderer = new THREE.WebGLRenderer({
      canvas,
      context: gl,
      antialias: !isSoftwareGl && opts.antialias !== false,
      alpha: false,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    });
    renderer.debug.checkShaderErrors = true;
    renderer.setPixelRatio(dpr);
    renderer.setSize(initW, initH, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = Number(opts.exposure) || 1.15;
    // Real-time PCFShadowMap (Three.js r187 removed PCFSoftShadowMap alias).
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.setClearColor(opts.clearColor ?? 0x030408, 1);
  } catch (err) {
    const msg = String(err?.message || err);
    reportShaderFailure({ rendererId, stage: 'init', label: 'WebGLRenderer', message: msg, fallbackMode: 'fallback_2d' });
    return {
      supported: false,
      isSoftwareGl: false,
      canvas: null,
      renderer: null,
      reason: msg,
      setSize() {},
      render() { return null; },
      updatePostShader() { return { ok: false, preservedLastGood: false, error: getGlobalShaderDiagnostics().lastError }; },
      getShaderHealth() { return { ok: false, runnable: false, rendererId, preservedLastGood: false, fallbackMode: 'fallback_2d', error: getGlobalShaderDiagnostics().lastError, errorCount: 1 }; },
      getDiagnostics() { return { supported: false, rendererId, reason: msg, shaderHealth: { ok: false, runnable: false, fallbackMode: 'fallback_2d' } }; },
      dispose() {},
    };
  }

  const activeDpr = renderer.getPixelRatio();
  const glCtx = renderer.getContext();
  let _activeRenderStage = 'init';
  let _frameShaderError = null;
  let _postMatEverSucceeded = false;
  let _shaderHealth = {
    ok: true,
    runnable: true,
    rendererId,
    preservedLastGood: false,
    fallbackMode: 'none',
    error: null,
    errorCount: 0,
  };
  const _recordRuntimeShaderError = (stage, label, details = {}) => {
    const report = formatShaderErrorReport({
      rendererId,
      stage,
      label,
      vertexLog: details.vertexLog,
      fragmentLog: details.fragmentLog,
      programLog: details.programLog,
      message: details.message,
      preservedLastGood: Boolean(details.preservedLastGood),
      fallbackMode: details.fallbackMode || 'none',
    });
    _frameShaderError = report;
    _shaderHealth = {
      ok: false,
      runnable: Boolean(details.preservedLastGood),
      rendererId,
      preservedLastGood: Boolean(details.preservedLastGood),
      fallbackMode: report.fallbackMode,
      error: report,
      errorCount: (_shaderHealth.errorCount || 0) + 1,
    };
    reportShaderFailure(report);
    return report;
  };
  renderer.debug.onShaderError = (errGl, program, vShader, fShader) => {
    let vertexLog = '';
    let fragmentLog = '';
    let programLog = '';
    try {
      vertexLog = String(errGl?.getShaderInfoLog?.(vShader) || '').trim();
      fragmentLog = String(errGl?.getShaderInfoLog?.(fShader) || '').trim();
      programLog = String(errGl?.getProgramInfoLog?.(program) || '').trim();
    } catch (_) {}
    _recordRuntimeShaderError(_activeRenderStage || 'webgl_program', 'three_shader_compile', {
      vertexLog,
      fragmentLog,
      programLog,
      message: fragmentLog || vertexLog || programLog || 'Three.js ShaderProgram compilation failed',
      preservedLastGood: Boolean(_postMatEverSucceeded && _activeRenderStage === 'pass2'),
      fallbackMode: _activeRenderStage === 'pass2' ? (_postMatEverSucceeded ? 'preserved_last_shader' : 'lit_3d_pbr_fallback') : 'safe_2d_fallback',
    });
  };
  const debugExt = glCtx?.getExtension ? glCtx.getExtension('WEBGL_debug_renderer_info') : null;
  const gpuRendererString = glCtx
    ? String(glCtx.getParameter(debugExt ? debugExt.UNMASKED_RENDERER_WEBGL : glCtx.RENDERER) || 'unknown')
    : 'unknown';
  const timerExt = (glCtx && typeof glCtx.createQuery === 'function' && glCtx.getExtension)
    ? glCtx.getExtension('EXT_disjoint_timer_query_webgl2')
    : null;
  const _gpuQueryRing = timerExt ? [] : null;
  const _MAX_GPU_QUERIES = 12;
  let perfProbeEnabled = false;
  let _activeRenderStats = {
    gpuTimerSource: timerExt ? 'ext_disjoint_timer_query_webgl2' : 'cpu_fallback',
    gpuRenderer: gpuRendererString,
    isSoftwareGl,
    pass1aCpuMs: 0,
    pass1bCpuMs: 0,
    pass2CpuMs: 0,
    pass1aGpuMs: 0,
    pass1bGpuMs: 0,
    pass2GpuMs: 0,
    gpuPass2Available: false,
    pass1aCalls: 0,
    pass1aTriangles: 0,
    pass1bCalls: 0,
    pass1bTriangles: 0,
    totalPass1Calls: 0,
    totalPass1Triangles: 0,
    pass2Calls: 0,
    pass2Triangles: 0,
    geometries: 0,
    textures: 0,
    programs: 0,
  };
  const _drainGpuQueries = () => {
    if (!timerExt || !_gpuQueryRing || _gpuQueryRing.length === 0) return;
    const disjoint = glCtx.getParameter(timerExt.GPU_DISJOINT_EXT);
    while (_gpuQueryRing.length > 0) {
      const head = _gpuQueryRing[0];
      const available = glCtx.getQueryParameter(head.query, glCtx.QUERY_RESULT_AVAILABLE);
      if (!available) break;
      _gpuQueryRing.shift();
      if (!disjoint) {
        const ns = glCtx.getQueryParameter(head.query, glCtx.QUERY_RESULT);
        const ms = Number(ns) / 1e6;
        if (head.tag === 'p1a') _activeRenderStats.pass1aGpuMs = ms;
        else if (head.tag === 'p1b') _activeRenderStats.pass1bGpuMs = ms;
        else if (head.tag === 'p2') {
          _activeRenderStats.pass2GpuMs = ms;
          _activeRenderStats.gpuPass2Available = true;
        }
      }
      glCtx.deleteQuery(head.query);
    }
  };
  const _beginGpuQuery = (tag) => {
    if (!perfProbeEnabled || !timerExt || !_gpuQueryRing || _gpuQueryRing.length >= _MAX_GPU_QUERIES) return null;
    const q = glCtx.createQuery();
    if (!q) return null;
    glCtx.beginQuery(timerExt.TIME_ELAPSED_EXT, q);
    return { tag, query: q };
  };
  const _endGpuQuery = (handle) => {
    if (!handle || !timerExt || !_gpuQueryRing) return;
    glCtx.endQuery(timerExt.TIME_ELAPSED_EXT);
    _gpuQueryRing.push(handle);
  };

  const MAX_HARDWARE_OUT_PIXELS = 1360000;
  const _computeCappedOutDims = (grid) => {
    let tw = isSoftwareGl ? Math.min(initW, 1440) : grid.framebufferWidth;
    let th = isSoftwareGl ? Math.min(initH, 900) : grid.framebufferHeight;
    if (!isSoftwareGl && tw * th > MAX_HARDWARE_OUT_PIXELS) {
      const scale = Math.sqrt(Math.max(TARGET_MICRO_ASCII_CELLS, MAX_HARDWARE_OUT_PIXELS) / (tw * th));
      tw = Math.max(48, Math.round(tw * scale));
      th = Math.max(48, Math.round(th * scale));
    }
    return { tw, th };
  };
  gridOpts.dpr = activeDpr;
  activeGrid = computeMicroAsciiGrid(initW, initH, gridOpts);
  const { tw: targetOutW, th: targetOutH } = _computeCappedOutDims(activeGrid);
  const initSnapW = Math.max(4, Math.round(activeGrid.pixelsPerCellX));
  const initSnapH = Math.max(6, Math.round(activeGrid.pixelsPerCellY));
  const logicalOutW = Math.max(48, Math.ceil(targetOutW / activeDpr));
  const logicalOutH = Math.max(48, Math.ceil(targetOutH / activeDpr));
  renderer.setSize(logicalOutW, logicalOutH, false);
  const physOutW = Math.round(logicalOutW * activeDpr);
  const physOutH = Math.round(logicalOutH * activeDpr);
  cellW = isSoftwareGl ? Math.max(4, Math.round(physOutW / activeGrid.gridCols)) : initSnapW;
  cellH = isSoftwareGl ? Math.max(6, Math.round(physOutH / activeGrid.gridRows)) : initSnapH;
  let atlas = createAsciiGlyphAtlas({
    cellW: 12,
    cellH: 16,
    atlasSize: opts.atlasSize ?? DEFAULT_ASCII_ATLAS_SIZE,
  });
  const materialLutTex = createMaterialBankLutTexture();

  const rtW = Math.max(48, Math.min(initW, isSoftwareGl ? 720 : initW));
  const rtH = Math.max(48, Math.min(initH, isSoftwareGl ? 450 : initH));
  const depthTex = new THREE.DepthTexture(rtW, rtH);
  depthTex.type = THREE.UnsignedIntType;
  depthTex.minFilter = THREE.NearestFilter;
  depthTex.magFilter = THREE.NearestFilter;

  const renderTarget = new THREE.WebGLRenderTarget(rtW, rtH, {
    minFilter: THREE.NearestFilter,
    magFilter: THREE.NearestFilter,
    format: THREE.RGBAFormat,
    depthBuffer: true,
    depthTexture: depthTex,
  });

  // Lightweight Auxiliary G-Buffer Pass: authoritative MATERIAL_ID (R) + View-Space Normal (G,B) + Roughness (A)
  const matAuxTarget = new THREE.WebGLRenderTarget(rtW, rtH, {
    minFilter: THREE.NearestFilter,
    magFilter: THREE.NearestFilter,
    format: THREE.RGBAFormat,
    depthBuffer: true,
  });

  const _auxMatCache = new WeakMap();
  const _auxMatArrayCache = new WeakMap();
  const _auxMatDisposables = [];
  const _auxSwapMeshes = [];
  const _auxSwapOrigMats = [];
  const _auxHiddenMeshes = [];
  const _auxClearColor = new THREE.Color(1.0, 0.5, 0.5);
  const _savedClearColor = new THREE.Color();

  function _getAuxMaterialFor(origMat) {
    if (!origMat) return null;
    let cached = _auxMatCache.get(origMat);
    if (cached) return cached;

    const family = inferAsciiMaterialFamily(origMat);
    const matId = MATERIAL_FAMILY_ID_MAP[family] ?? 0;
    const matIdNorm = (matId + 0.5) / 16.0;
    const ud = origMat.userData || {};

    if (ud.isProceduralFire && origMat.uniforms?.uTime && origMat.uniforms?.uSeed) {
      cached = new THREE.ShaderMaterial({
        uniforms: {
          uTime: origMat.uniforms.uTime,
          uSeed: origMat.uniforms.uSeed,
          uMatIdNorm: { value: matIdNorm },
        },
        vertexShader: PROCEDURAL_FIRE_VERTEX_SHADER,
        fragmentShader: MAT_AUX_FIRE_FRAGMENT_SHADER,
        side: THREE.DoubleSide,
        depthWrite: true,
        depthTest: true,
      });
    } else {
      const rough = ud.asciiRoughnessOverride !== undefined
        ? Number(ud.asciiRoughnessOverride)
        : (origMat.roughness !== undefined ? Number(origMat.roughness) : 0.72);
      const customAuxFrag = typeof ud.asciiAuxFragmentShader === 'string' && ud.asciiAuxFragmentShader.length > 0
        ? ud.asciiAuxFragmentShader
        : null;
      const alphaTex = customAuxFrag ? null : (origMat.alphaMap || ((origMat.alphaTest > 0 || origMat.transparent) ? origMat.map : null));
      const auxUniforms = {
        uMatIdNorm: { value: matIdNorm },
        uRoughness: { value: Math.max(0.04, Math.min(1.0, rough)) },
        uUseAlphaMap: { value: alphaTex ? 1.0 : 0.0 },
        uAlphaTest: { value: Math.max(0.18, Number(origMat.alphaTest) || 0.25) },
        tAlphaMap: { value: alphaTex || null },
      };
      if (origMat.uniforms?.uSeed) {
        auxUniforms.uSeed = origMat.uniforms.uSeed;
      }
      cached = new THREE.ShaderMaterial({
        uniforms: auxUniforms,
        vertexShader: MAT_AUX_VERTEX_SHADER,
        fragmentShader: customAuxFrag || MAT_AUX_FRAGMENT_SHADER,
        side: origMat.side ?? THREE.FrontSide,
        depthWrite: true,
        depthTest: true,
      });
    }
    _auxMatCache.set(origMat, cached);
    _auxMatDisposables.push(cached);
    return cached;
  }

  function _renderMaterialAuxPass(scene, camera) {
    _auxSwapMeshes.length = 0;
    _auxSwapOrigMats.length = 0;
    _auxHiddenMeshes.length = 0;

    scene.traverse((obj) => {
      if (!obj.visible) return;
      if (!obj.isMesh && !obj.isInstancedMesh && !obj.isSkinnedMesh) return;
      const origMat = obj.material;
      if (!origMat) return;

      if (Array.isArray(origMat)) {
        let mapped = _auxMatArrayCache.get(origMat);
        if (!mapped || mapped.length !== origMat.length) {
          mapped = new Array(origMat.length);
          for (let i = 0; i < origMat.length; i++) {
            mapped[i] = _getAuxMaterialFor(origMat[i]) || origMat[i];
          }
          _auxMatArrayCache.set(origMat, mapped);
        }
        _auxSwapMeshes.push(obj);
        _auxSwapOrigMats.push(origMat);
        obj.material = mapped;
        return;
      }

      // Skip sky domes, transparent mist/cloud/shadow overlays, and additive non-fire glow halos
      if (
        origMat.userData?.asciiExcludeAux ||
        (origMat.blending === THREE.AdditiveBlending && !origMat.userData?.isProceduralFire) ||
        (origMat.transparent && origMat.depthWrite === false && !origMat.userData?.isProceduralFire && !origMat.userData?.asciiIncludeAux)
      ) {
        _auxHiddenMeshes.push(obj);
        obj.visible = false;
        return;
      }

      const auxMat = _getAuxMaterialFor(origMat);
      if (auxMat) {
        _auxSwapMeshes.push(obj);
        _auxSwapOrigMats.push(origMat);
        obj.material = auxMat;
      }
    });

    const prevShadows = renderer.shadowMap.enabled;
    const prevBg = scene.background;
    const prevFog = scene.fog;
    renderer.getClearColor(_savedClearColor);
    const prevClearAlpha = renderer.getClearAlpha();

    renderer.shadowMap.enabled = false;
    scene.background = null;
    scene.fog = null;
    renderer.setRenderTarget(matAuxTarget);
    renderer.setClearColor(_auxClearColor, 0.0);
    renderer.clear(true, true, false);
    renderer.render(scene, camera);

    renderer.setClearColor(_savedClearColor, prevClearAlpha);
    scene.background = prevBg;
    scene.fog = prevFog;
    renderer.shadowMap.enabled = prevShadows;

    for (let i = 0; i < _auxSwapMeshes.length; i++) {
      _auxSwapMeshes[i].material = _auxSwapOrigMats[i];
    }
    for (let i = 0; i < _auxHiddenMeshes.length; i++) {
      _auxHiddenMeshes[i].visible = true;
    }
    _auxSwapMeshes.length = 0;
    _auxSwapOrigMats.length = 0;
    _auxHiddenMeshes.length = 0;
  }

  const postScene = new THREE.Scene();
  const postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const postGeo = new THREE.PlaneGeometry(2, 2);

  const shadowFloorColor = new THREE.Color(opts.shadowFloorHex || '#050811');
  let postMat = new THREE.ShaderMaterial({
    uniforms: {
      tColor: { value: renderTarget.texture },
      tDepth: { value: depthTex },
      tMatAux: { value: matAuxTarget.texture },
      tMaterialLut: { value: materialLutTex },
      tAtlas: { value: atlas.texture },
      uResolution: { value: new THREE.Vector2(physOutW, physOutH) },
      uCellSize: { value: new THREE.Vector2(cellW, cellH) },
      uGlyphCount: { value: atlas.count },
      uAtlasCols: { value: atlas.cols },
      uAtlasRows: { value: atlas.rows },
      uToneCount: { value: atlas.toneCount },
      uEdgeStart: { value: atlas.edgeStart },
      uNear: { value: 0.5 },
      uFar: { value: 120.0 },
      uIsOrtho: { value: 0.0 },
      uEdgeThreshold: { value: Number(opts.edgeThreshold) || 0.11 },
      uDepthEdgeWeight: { value: Number(opts.depthEdgeWeight) || 38.0 },
      uAmbientFloor: { value: Number(opts.ambientFloor) || 0.02 },
      uContrast: { value: Number(opts.contrast) || 0.88 },
      uSaturation: { value: Number(opts.saturation) || 1.20 },
      uExposure: { value: renderer.toneMappingExposure },
      uShadowFloorColor: { value: shadowFloorColor },
      uMenuDimWidth: { value: Number(opts.menuDimWidth) || 0.0 },
      uTime: { value: 0.0 },
      uDpr: { value: activeDpr },
      uDebugTier: { value: 0.0 },
    },
    vertexShader: ASCII_POST_VERTEX_SHADER,
    fragmentShader: ASCII_POST_FRAGMENT_SHADER,
    depthTest: false,
    depthWrite: false,
  });
  let _lastGoodPostMat = null;

  const postQuad = new THREE.Mesh(postGeo, postMat);
  postScene.add(postQuad);

  // Cached normal override material for NORMALS_AND_DEPTH shader debugger mode
  const normalDebugMat = new THREE.MeshNormalMaterial();
  const depthDebugFrag = /* glsl */ `
    precision highp float;
    uniform sampler2D tColor;
    uniform sampler2D tDepth;
    uniform float uNear;
    uniform float uFar;
    uniform float uIsOrtho;
    varying vec2 vUv;
    float linDepth(float d) {
      if (uIsOrtho > 0.5) return mix(uNear, uFar, d);
      float zNdc = d * 2.0 - 1.0;
      return (2.0 * uNear * uFar) / max(0.0001, (uFar + uNear - zNdc * (uFar - uNear)));
    }
    void main() {
      vec3 normRgb = texture2D(tColor, vUv).rgb;
      float d = linDepth(texture2D(tDepth, vUv).r) / max(1.0, uFar - uNear);
      float contour = 1.0 - clamp(d * 1.15, 0.0, 0.92);
      vec3 col = mix(vec3(0.02, 0.04, 0.08), normRgb * 0.78 + vec3(contour * 0.35), smoothstep(0.0, 0.98, 1.0 - d * 0.85));
      gl_FragColor = vec4(col, 1.0);
    }
  `;
  const depthDebugMat = new THREE.ShaderMaterial({
    uniforms: {
      tColor: { value: renderTarget.texture },
      tDepth: { value: depthTex },
      uNear: { value: 0.5 },
      uFar: { value: 120.0 },
      uIsOrtho: { value: 0.0 },
    },
    vertexShader: ASCII_POST_VERTEX_SHADER,
    fragmentShader: depthDebugFrag,
    depthTest: false,
    depthWrite: false,
  });

  // Direct 16x8 = 128-glyph GPU atlas diagnostic inspection shader (GLYPH_ATLAS_DIAGNOSTIC)
  const atlasDebugFrag = /* glsl */ `
    precision highp float;
    uniform sampler2D tAtlas;
    uniform float uAtlasCols;
    uniform float uAtlasRows;
    varying vec2 vUv;
    void main() {
      vec2 grid = vec2(uAtlasCols, uAtlasRows);
      vec2 cell = floor(vUv * grid);
      vec2 local = fract(vUv * grid);
      float bankRow = (uAtlasRows - 1.0) - cell.y;
      vec2 sampleUv = vec2((cell.x + clamp(local.x, 0.01, 0.99)) / uAtlasCols, (cell.y + clamp(local.y, 0.01, 0.99)) / uAtlasRows);
      float mask = texture2D(tAtlas, sampleUv).r;
      vec3 bankTint = vec3(0.84, 0.88, 0.96);
      if (bankRow < 0.5) bankTint = vec3(0.82, 0.85, 0.92);
      else if (bankRow < 1.5) bankTint = vec3(0.88, 0.68, 0.44);
      else if (bankRow < 2.5) bankTint = vec3(0.95, 0.82, 0.48);
      else if (bankRow < 3.5) bankTint = vec3(0.92, 0.52, 0.62);
      else if (bankRow < 4.5) bankTint = vec3(0.46, 0.90, 0.62);
      else if (bankRow < 5.5) bankTint = vec3(0.76, 0.68, 0.98);
      else if (bankRow < 6.5) bankTint = vec3(1.00, 0.58, 0.28);
      else bankTint = vec3(0.38, 0.86, 0.98);
      bool isBorder = local.x < 0.035 || local.x > 0.965 || local.y < 0.035 || local.y > 0.965;
      bool isEdgeCol = cell.x >= 11.5;
      vec3 bg = isBorder ? vec3(0.14, 0.16, 0.24) : (isEdgeCol ? vec3(0.06, 0.08, 0.14) : vec3(0.03, 0.04, 0.07));
      vec3 outCol = mix(bg, bankTint, mask);
      gl_FragColor = vec4(outCol, 1.0);
    }
  `;
  const atlasDebugMat = new THREE.ShaderMaterial({
    uniforms: {
      tAtlas: { value: atlas.texture },
      uAtlasCols: { value: atlas.cols },
      uAtlasRows: { value: atlas.rows },
    },
    vertexShader: ASCII_POST_VERTEX_SHADER,
    fragmentShader: atlasDebugFrag,
    depthTest: false,
    depthWrite: false,
  });

  let curW = initW;
  let curH = initH;
  let localPassMode = null;
  let disposed = false;
  let contextLost = false;
  const onContextLost = (ev) => {
    ev?.preventDefault?.();
    contextLost = true;
    _recordRuntimeShaderError('webgl_context', 'webglcontextlost', {
      message: 'WebGL context lost — rendering fallback active until restored',
      preservedLastGood: false,
      fallbackMode: 'safe_2d_fallback',
    });
  };
  const onContextRestored = () => {
    contextLost = false;
    if (!disposed) {
      atlas.texture.needsUpdate = true;
      materialLutTex.needsUpdate = true;
      postMat.needsUpdate = true;
      _shaderHealth = {
        ok: true,
        runnable: true,
        rendererId,
        preservedLastGood: false,
        fallbackMode: 'none',
        error: null,
        errorCount: _shaderHealth.errorCount,
      };
      clearShaderFailure(rendererId);
    }
  };
  canvas?.addEventListener?.('webglcontextlost', onContextLost, false);
  canvas?.addEventListener?.('webglcontextrestored', onContextRestored, false);

  const logGridMetrics = (grid) => {
    if (typeof console !== 'undefined' && typeof console.info === 'function') {
      console.info(
        `[WebglAsciiRenderer:${rendererId}] Legible Glyph Grid ${grid.gridCols}x${grid.gridRows} (${grid.glyphCellCount.toLocaleString()} glyphs @ ${grid.pixelsPerCellX.toFixed(2)}x${grid.pixelsPerCellY.toFixed(2)}px/cell), ` +
        `Framebuffer ${grid.framebufferWidth}x${grid.framebufferHeight} (${grid.microSampleCount.toLocaleString()} micro-samples), 15 Material Families -> 128-glyph Atlas`
      );
    }
  };
  logGridMetrics(activeGrid);

  let _lastOutW = logicalOutW;
  let _lastOutH = logicalOutH;
  function setSize(w, h) {
    if (disposed) return;
    const nw = Math.max(48, Math.round(Number(w) || initW));
    const nh = Math.max(48, Math.round(Number(h) || initH));
    if (nw === curW && nh === curH) return;
    curW = nw;
    curH = nh;
    activeGrid = computeMicroAsciiGrid(nw, nh, gridOpts);
    let targetOutW = isSoftwareGl ? Math.min(nw, 1440) : activeGrid.framebufferWidth;
    let targetOutH = isSoftwareGl ? Math.min(nh, 900) : activeGrid.framebufferHeight;
    if (!isSoftwareGl && targetOutW * targetOutH > MAX_HARDWARE_OUT_PIXELS) {
      const scale = Math.sqrt(Math.max(TARGET_MICRO_ASCII_CELLS, MAX_HARDWARE_OUT_PIXELS) / (targetOutW * targetOutH));
      targetOutW = Math.max(48, Math.round(targetOutW * scale));
      targetOutH = Math.max(48, Math.round(targetOutH * scale));
    }
    const snapW = Math.max(4, Math.round(activeGrid.pixelsPerCellX));
    const snapH = Math.max(6, Math.round(activeGrid.pixelsPerCellY));
    const outW = Math.max(48, Math.ceil(targetOutW / activeDpr));
    const outH = Math.max(48, Math.ceil(targetOutH / activeDpr));
    const pOutW = Math.round(outW * activeDpr);
    const pOutH = Math.round(outH * activeDpr);
    cellW = isSoftwareGl ? Math.max(4, Math.round(pOutW / activeGrid.gridCols)) : snapW;
    cellH = isSoftwareGl ? Math.max(6, Math.round(pOutH / activeGrid.gridRows)) : snapH;
    const outChanged = (outW !== _lastOutW || outH !== _lastOutH);
    if (outChanged) {
      _lastOutW = outW;
      _lastOutH = outH;
      renderer.setSize(outW, outH, false);
      postMat.uniforms.uResolution.value.set(pOutW, pOutH);
      logGridMetrics(activeGrid);
    }
    postMat.uniforms.uCellSize.value.set(cellW, cellH);
    const nextRtW = Math.max(48, Math.min(nw, isSoftwareGl ? 720 : nw));
    const nextRtH = Math.max(48, Math.min(nh, isSoftwareGl ? 450 : nh));
    if (nextRtW !== renderTarget.width || nextRtH !== renderTarget.height) {
      renderTarget.setSize(nextRtW, nextRtH);
      matAuxTarget.setSize(nextRtW, nextRtH);
      _hasRenderedAuxOnce = false;
      renderer.shadowMap.needsUpdate = true;
    }
  }

  const _uniformDirtyCache = {
    edgeThreshold: postMat.uniforms.uEdgeThreshold.value,
    depthEdgeWeight: postMat.uniforms.uDepthEdgeWeight.value,
    ambientFloor: postMat.uniforms.uAmbientFloor.value,
    contrast: postMat.uniforms.uContrast.value,
    menuDimWidth: postMat.uniforms.uMenuDimWidth.value,
    shadowFloorHex: String(opts.shadowFloorHex || '#050811'),
    exposure: renderer.toneMappingExposure,
    near: 0.5,
    far: 120.0,
    isOrtho: 0.0,
  };
  let _hasRenderedAuxOnce = false;
  let _hasRenderedShadowOnce = false;
  const _compiledScenes = new WeakSet();

  function _hasUnrunnableProgram() {
    const progs = renderer.info?.programs;
    if (!Array.isArray(progs)) return false;
    for (let i = 0; i < progs.length; i++) {
      if (progs[i]?.diagnostics?.runnable === false) return true;
    }
    return false;
  }

  function updatePostShader(nextFragmentShader, nextVertexShader = ASCII_POST_VERTEX_SHADER, label = 'post_ascii_override') {
    if (disposed || contextLost) {
      return { ok: false, preservedLastGood: false, error: _shaderHealth.error };
    }
    const check = validateGlslProgram(glCtx, nextVertexShader, nextFragmentShader, label);
    if (!check.ok) {
      const preserved = Boolean(_postMatEverSucceeded || _lastGoodPostMat);
      const report = _recordRuntimeShaderError(check.stage, label, {
        vertexLog: check.vertexLog,
        fragmentLog: check.fragmentLog,
        programLog: check.programLog,
        message: check.message,
        preservedLastGood: preserved,
        fallbackMode: preserved ? 'preserved_last_shader' : (_shaderHealth.fallbackMode || 'lit_3d_pbr_fallback'),
      });
      return { ok: false, preservedLastGood: preserved, error: report };
    }
    const prevMat = postMat;
    const nextMat = new THREE.ShaderMaterial({
      uniforms: THREE.UniformsUtils.clone(prevMat.uniforms),
      vertexShader: nextVertexShader,
      fragmentShader: nextFragmentShader,
      depthTest: false,
      depthWrite: false,
    });
    // Re-bind live DataTexture/RenderTarget references directly so uniform clone doesn't decouple render targets
    nextMat.uniforms.tColor.value = renderTarget.texture;
    nextMat.uniforms.tDepth.value = depthTex;
    nextMat.uniforms.tMatAux.value = matAuxTarget.texture;
    nextMat.uniforms.tMaterialLut.value = materialLutTex;
    nextMat.uniforms.tAtlas.value = atlas.texture;
    if (_postMatEverSucceeded) {
      if (_lastGoodPostMat && _lastGoodPostMat !== prevMat) {
        try { _lastGoodPostMat.dispose(); } catch (_) {}
      }
      _lastGoodPostMat = prevMat;
    }
    postMat = nextMat;
    postQuad.material = postMat;
    _shaderHealth = {
      ok: true,
      runnable: true,
      rendererId,
      preservedLastGood: false,
      fallbackMode: 'none',
      error: null,
      errorCount: _shaderHealth.errorCount,
    };
    clearShaderFailure(rendererId);
    return { ok: true, preservedLastGood: false, error: null };
  }

  function render(scene, camera, renderOpts = null) {
    if (disposed || contextLost || !scene || !camera) return null;
    if (renderOpts) {
      if (renderOpts.cellW && renderOpts.cellH) {
        if (postMat.uniforms.uCellSize.value.x !== renderOpts.cellW || postMat.uniforms.uCellSize.value.y !== renderOpts.cellH) {
          postMat.uniforms.uCellSize.value.set(renderOpts.cellW, renderOpts.cellH);
        }
      } else if (postMat.uniforms.uCellSize.value.x !== cellW || postMat.uniforms.uCellSize.value.y !== cellH) {
        postMat.uniforms.uCellSize.value.set(cellW, cellH);
      }
      if (renderOpts.edgeThreshold !== undefined && renderOpts.edgeThreshold !== _uniformDirtyCache.edgeThreshold) {
        _uniformDirtyCache.edgeThreshold = renderOpts.edgeThreshold;
        postMat.uniforms.uEdgeThreshold.value = renderOpts.edgeThreshold;
      }
      if (renderOpts.depthEdgeWeight !== undefined && renderOpts.depthEdgeWeight !== _uniformDirtyCache.depthEdgeWeight) {
        _uniformDirtyCache.depthEdgeWeight = renderOpts.depthEdgeWeight;
        postMat.uniforms.uDepthEdgeWeight.value = renderOpts.depthEdgeWeight;
      }
      if (renderOpts.ambientFloor !== undefined && renderOpts.ambientFloor !== _uniformDirtyCache.ambientFloor) {
        _uniformDirtyCache.ambientFloor = renderOpts.ambientFloor;
        postMat.uniforms.uAmbientFloor.value = renderOpts.ambientFloor;
      }
      if (renderOpts.contrast !== undefined && renderOpts.contrast !== _uniformDirtyCache.contrast) {
        _uniformDirtyCache.contrast = renderOpts.contrast;
        postMat.uniforms.uContrast.value = renderOpts.contrast;
      }
      if (renderOpts.menuDimWidth !== undefined && renderOpts.menuDimWidth !== _uniformDirtyCache.menuDimWidth) {
        _uniformDirtyCache.menuDimWidth = renderOpts.menuDimWidth;
        postMat.uniforms.uMenuDimWidth.value = renderOpts.menuDimWidth;
      }
      if (renderOpts.time !== undefined) {
        postMat.uniforms.uTime.value = renderOpts.time;
      }
      if (renderOpts.shadowFloorHex && renderOpts.shadowFloorHex !== _uniformDirtyCache.shadowFloorHex) {
        _uniformDirtyCache.shadowFloorHex = renderOpts.shadowFloorHex;
        postMat.uniforms.uShadowFloorColor.value.set(renderOpts.shadowFloorHex);
      }
      if (renderOpts.exposure !== undefined) {
        const nextExp = Number(renderOpts.exposure) || 1.15;
        if (nextExp !== _uniformDirtyCache.exposure) {
          _uniformDirtyCache.exposure = nextExp;
          renderer.toneMappingExposure = nextExp;
          postMat.uniforms.uExposure.value = nextExp;
        }
      }
      if (renderOpts.debugTier !== undefined) {
        postMat.uniforms.uDebugTier.value = Number(renderOpts.debugTier) || 0.0;
      }
    }
    const globalTier = (typeof globalThis !== 'undefined' && Number.isFinite(Number(globalThis.__KIZUNA_CITADEL_DEBUG_TIER__)))
      ? Number(globalThis.__KIZUNA_CITADEL_DEBUG_TIER__)
      : null;
    if (globalTier !== null) {
      postMat.uniforms.uDebugTier.value = globalTier;
    }

    const activeMode = renderOpts?.passMode || localPassMode || _globalShaderPassMode;
    const near = camera.near ?? 0.5;
    const far = camera.far ?? 120.0;
    const isOrtho = camera.isOrthographicCamera ? 1.0 : 0.0;

    _frameShaderError = null;
    try {
      if (activeMode === 'LIT_3D_PBR') {
        _activeRenderStage = 'pass1b';
        renderer.setRenderTarget(null);
        renderer.render(scene, camera);
        _activeRenderStage = 'idle';
        if (_frameShaderError) return null;
        return canvas;
      }

      if (activeMode === 'NORMALS_AND_DEPTH') {
        _activeRenderStage = 'pass1b';
        const prevOverride = scene.overrideMaterial;
        scene.overrideMaterial = normalDebugMat;
        renderer.setRenderTarget(renderTarget);
        renderer.render(scene, camera);
        scene.overrideMaterial = prevOverride;

        _activeRenderStage = 'pass2';
        depthDebugMat.uniforms.uNear.value = near;
        depthDebugMat.uniforms.uFar.value = far;
        depthDebugMat.uniforms.uIsOrtho.value = isOrtho;
        postQuad.material = depthDebugMat;
        renderer.setRenderTarget(null);
        renderer.render(postScene, postCam);
        postQuad.material = postMat;
        _activeRenderStage = 'idle';
        if (_frameShaderError) return null;
        return canvas;
      }

      if (activeMode === 'GLYPH_ATLAS_DIAGNOSTIC') {
        _activeRenderStage = 'pass2';
        atlasDebugMat.uniforms.tAtlas.value = atlas.texture;
        atlasDebugMat.uniforms.uAtlasCols.value = atlas.cols;
        atlasDebugMat.uniforms.uAtlasRows.value = atlas.rows;
        postQuad.material = atlasDebugMat;
        renderer.setRenderTarget(null);
        renderer.render(postScene, postCam);
        postQuad.material = postMat;
        _activeRenderStage = 'idle';
        if (_frameShaderError) return null;
        return canvas;
      }

      postMat.uniforms.uNear.value = near;
      postMat.uniforms.uFar.value = far;
      postMat.uniforms.uIsOrtho.value = isOrtho;
      postMat.uniforms.uExposure.value = renderer.toneMappingExposure;

      const needShadow = !_hasRenderedShadowOnce || (renderOpts ? renderOpts.shadowDirty !== false : true);
      if (needShadow) {
        renderer.shadowMap.needsUpdate = true;
        _hasRenderedShadowOnce = true;
      }
      const needAux = !_hasRenderedAuxOnce || (renderOpts ? renderOpts.auxDirty !== false : true);
      if (!_compiledScenes.has(scene)) {
        _compiledScenes.add(scene);
        try {
          _activeRenderStage = 'pass1b';
          renderer.compile(scene, camera);
        } catch (compErr) {
          _recordRuntimeShaderError('pass1b_compile', 'scene_compile', {
            message: String(compErr?.message || compErr),
            preservedLastGood: false,
            fallbackMode: 'safe_2d_fallback',
          });
        }
      }

      let pass1Error = _frameShaderError;
      let pass2Error = null;
      const runPass2WithRecovery = () => {
        _activeRenderStage = 'pass2';
        _frameShaderError = null;
        postQuad.material = postMat;
        renderer.setRenderTarget(null);
        renderer.render(postScene, postCam);
        if (_frameShaderError || _hasUnrunnableProgram()) {
          pass2Error = _frameShaderError || formatShaderErrorReport({
            rendererId,
            stage: 'pass2',
            label: 'post_ascii',
            message: 'Post-process ASCII shader program not runnable',
            preservedLastGood: Boolean(_lastGoodPostMat && _lastGoodPostMat !== postMat),
            fallbackMode: (_lastGoodPostMat && _lastGoodPostMat !== postMat) ? 'preserved_last_shader' : 'lit_3d_pbr_fallback',
          });
          if (_lastGoodPostMat && _lastGoodPostMat !== postMat) {
            postMat = _lastGoodPostMat;
            postQuad.material = postMat;
            _frameShaderError = null;
            renderer.setRenderTarget(null);
            renderer.render(postScene, postCam);
            if (!_frameShaderError) {
              return 'preserved';
            }
          }
          if (!pass1Error) {
            _activeRenderStage = 'pass1b_fallback';
            _frameShaderError = null;
            renderer.setRenderTarget(null);
            renderer.render(scene, camera);
            if (!_frameShaderError) {
              _shaderHealth.fallbackMode = 'lit_3d_pbr_fallback';
              if (_shaderHealth.error) _shaderHealth.error.fallbackMode = 'lit_3d_pbr_fallback';
              reportShaderFailure(_shaderHealth.error || pass2Error);
              return 'lit_3d_fallback';
            }
          }
          return 'failed';
        }
        _postMatEverSucceeded = true;
        if (!_lastGoodPostMat) _lastGoodPostMat = postMat;
        return 'ok';
      };

      if (!perfProbeEnabled) {
        if (needAux) {
          _activeRenderStage = 'pass1a';
          _frameShaderError = null;
          _renderMaterialAuxPass(scene, camera);
          if (_frameShaderError) pass1Error = _frameShaderError;
          _hasRenderedAuxOnce = true;
        }

        _activeRenderStage = 'pass1b';
        _frameShaderError = null;
        renderer.setRenderTarget(renderTarget);
        renderer.render(scene, camera);
        if (_frameShaderError) pass1Error = _frameShaderError;

        const p2State = runPass2WithRecovery();
        _activeRenderStage = 'idle';
        if (p2State === 'failed' || pass1Error) return null;
        return canvas;
      }

      _drainGpuQueries();
      const nowFn = (typeof performance !== 'undefined' && performance.now) ? performance.now.bind(performance) : Date.now;

      // Pass 1A
      const t1a0 = nowFn();
      let p1aCalls = 0;
      let p1aTris = 0;
      if (needAux) {
        _activeRenderStage = 'pass1a';
        _frameShaderError = null;
        const q1a = _beginGpuQuery('p1a');
        _renderMaterialAuxPass(scene, camera);
        _endGpuQuery(q1a);
        if (_frameShaderError) pass1Error = _frameShaderError;
        p1aCalls = renderer.info.render.calls;
        p1aTris = renderer.info.render.triangles;
        _hasRenderedAuxOnce = true;
      }
      const t1a1 = nowFn();

      // Pass 1B
      _activeRenderStage = 'pass1b';
      _frameShaderError = null;
      const q1b = _beginGpuQuery('p1b');
      renderer.setRenderTarget(renderTarget);
      renderer.render(scene, camera);
      _endGpuQuery(q1b);
      if (_frameShaderError) pass1Error = _frameShaderError;
      const t1b1 = nowFn();
      const p1bCalls = renderer.info.render.calls;
      const p1bTris = renderer.info.render.triangles;

      // Pass 2
      const q2 = _beginGpuQuery('p2');
      const p2State = runPass2WithRecovery();
      _endGpuQuery(q2);
      const t21 = nowFn();

      _activeRenderStage = 'idle';
      _activeRenderStats.pass1aCpuMs = t1a1 - t1a0;
      _activeRenderStats.pass1bCpuMs = t1b1 - t1a1;
      _activeRenderStats.pass2CpuMs = t21 - t1b1;
      _activeRenderStats.pass1aCalls = p1aCalls;
      _activeRenderStats.pass1aTriangles = p1aTris;
      _activeRenderStats.pass1bCalls = p1bCalls;
      _activeRenderStats.pass1bTriangles = p1bTris;
      _activeRenderStats.totalPass1Calls = p1aCalls + p1bCalls;
      _activeRenderStats.totalPass1Triangles = p1aTris + p1bTris;
      _activeRenderStats.pass2Calls = renderer.info.render.calls;
      _activeRenderStats.pass2Triangles = renderer.info.render.triangles;
      _activeRenderStats.geometries = renderer.info.memory.geometries;
      _activeRenderStats.textures = renderer.info.memory.textures;
      _activeRenderStats.programs = renderer.info.programs ? renderer.info.programs.length : 0;

      if (p2State === 'failed' || pass1Error) return null;
      return canvas;
    } catch (renderErr) {
      _activeRenderStage = 'idle';
      _recordRuntimeShaderError('render_exception', 'webgl_render', {
        message: String(renderErr?.message || renderErr),
        preservedLastGood: false,
        fallbackMode: 'safe_2d_fallback',
      });
      return null;
    }
  }

  let lastGlyphTelemetry = null;

  /**
   * Zero-drift on-demand runtime telemetry sampler (NEVER called in hot 60 FPS loop!).
   * Reads back BOTH Pass-1A (tMatAux) and Pass-1B (tColor) render targets and runs the EXACT
   * synced evaluateCellGlyphSelection() kernel with ZERO synthetic scrambler drift.
   */
  function sampleGlyphUsageTelemetry(sampleStride = 2) {
    if (disposed || contextLost) return lastGlyphTelemetry;
    const w = renderTarget.width;
    const h = renderTarget.height;
    if (w < 4 || h < 4) return lastGlyphTelemetry;
    const stride = Math.max(1, Math.min(8, Math.round(Number(sampleStride) || 2)));
    const colorPixels = new Uint8Array(w * h * 4);
    const auxPixels = new Uint8Array(w * h * 4);
    try {
      renderer.readRenderTargetPixels(renderTarget, 0, 0, w, h, colorPixels);
      renderer.readRenderTargetPixels(matAuxTarget, 0, 0, w, h, auxPixels);
    } catch (_) {
      return lastGlyphTelemetry;
    }

    const exposure = postMat.uniforms.uExposure.value;
    const contrast = postMat.uniforms.uContrast.value;
    const ambientFloor = postMat.uniforms.uAmbientFloor.value;
    const edgeThreshold = postMat.uniforms.uEdgeThreshold.value;

    const slotCounts = new Uint32Array(128);
    const familyCells = new Uint32Array(MATERIAL_FAMILIES_15.length);
    const familyDistinctSets = Array.from({ length: MATERIAL_FAMILIES_15.length }, () => new Set());
    const familyFreqMaps = Array.from({ length: MATERIAL_FAMILIES_15.length }, () => ({}));

    const srgbLumaAt = (px, py) => {
      const cx = Math.max(0, Math.min(w - 1, px));
      const cy = Math.max(0, Math.min(h - 1, py));
      const o = (cy * w + cx) * 4;
      const lr = colorPixels[o] / 255;
      const lg = colorPixels[o + 1] / 255;
      const lb = colorPixels[o + 2] / 255;
      return computeRec709Luminance(
        linearToSrgbChannel(acesFilmicChannel(lr * exposure)),
        linearToSrgbChannel(acesFilmicChannel(lg * exposure)),
        linearToSrgbChannel(acesFilmicChannel(lb * exposure))
      );
    };

    const auxNormalAt = (px, py) => {
      const cx = Math.max(0, Math.min(w - 1, px));
      const cy = Math.max(0, Math.min(h - 1, py));
      const o = (cy * w + cx) * 4;
      const nx = (auxPixels[o + 1] / 255) * 2 - 1;
      const ny = (auxPixels[o + 2] / 255) * 2 - 1;
      const nz = Math.sqrt(Math.max(0, 1 - Math.min(1, nx * nx + ny * ny)));
      return [nx, ny, nz];
    };

    let sampled = 0;
    let nonSkySampled = 0;
    const scaleToGridX = activeGrid.gridCols / Math.max(1, w);
    const scaleToGridY = activeGrid.gridRows / Math.max(1, h);

    for (let y = 1; y < h - 1; y += stride) {
      for (let x = 1; x < w - 1; x += stride) {
        const o = (y * w + x) * 4;
        const linR = colorPixels[o] / 255;
        const linG = colorPixels[o + 1] / 255;
        const linB = colorPixels[o + 2] / 255;

        const auxR = auxPixels[o] / 255;
        const auxG = auxPixels[o + 1] / 255;
        const auxB = auxPixels[o + 2] / 255;
        const auxA = auxPixels[o + 3] / 255;
        const matIdRaw = Math.floor(auxR * 16.0);
        const isSky = matIdRaw >= 14.5 || auxA <= 0.004;
        const matId = isSky ? 0 : Math.max(0, Math.min(14, matIdRaw));

        const lML = srgbLumaAt(x - 1, y);
        const lMR = srgbLumaAt(x + 1, y);
        const lTC = srgbLumaAt(x, y + 1);
        const lBC = srgbLumaAt(x, y - 1);
        const lgx = (lMR - lML) * 2.0;
        const lgy = (lTC - lBC) * 2.0;

        const nL = auxNormalAt(x - 1, y);
        const nR = auxNormalAt(x + 1, y);
        const nT = auxNormalAt(x, y + 1);
        const nB = auxNormalAt(x, y - 1);
        const normalCurvature = Math.min(
          1.0,
          (Math.hypot(nR[0] - nL[0], nR[1] - nL[1], nR[2] - nL[2]) +
            Math.hypot(nT[0] - nB[0], nT[1] - nB[1], nT[2] - nB[2])) * 0.45
        );

        const res = evaluateCellGlyphSelection({
          materialId: matId,
          isSky,
          isDeepVoid: isSky && (linR + linG + linB) < 0.015,
          linearR: linR,
          linearG: linG,
          linearB: linB,
          exposure,
          contrast,
          ambientFloor,
          edgeThreshold,
          normalX: auxG * 2 - 1,
          normalY: auxB * 2 - 1,
          roughness: Math.max(0.04, auxA),
          lgx,
          lgy,
          normalCurvature,
          cellX: Math.floor(x * scaleToGridX),
          cellY: Math.floor(y * scaleToGridY),
          depthNorm: isSky ? 1.0 : 0.12,
        });

        sampled++;
        if (!isSky) {
          nonSkySampled++;
          slotCounts[res.atlasSlot]++;
          familyCells[matId]++;
          familyDistinctSets[matId].add(res.glyph);
          familyFreqMaps[matId][res.glyph] = (familyFreqMaps[matId][res.glyph] || 0) + 1;
        }
      }
    }

    let distinctGlyphsRendered = 0;
    const glyphUsageHistogram = {};
    for (let slot = 0; slot < 128; slot++) {
      const cnt = slotCounts[slot];
      if (cnt > 0) {
        distinctGlyphsRendered++;
        const entry = ASCII_128_GLYPH_REGISTRY[slot];
        glyphUsageHistogram[`${entry.bankId}:${entry.col}:${entry.glyph}`] = cnt;
      }
    }

    const materialGlyphUsage = {};
    const DISTINCT_GLYPHS_PER_MATERIAL = {};
    const GLYPH_FREQUENCY_PER_MATERIAL = {};
    for (let m = 0; m < MATERIAL_FAMILIES_15.length; m++) {
      const fam = MATERIAL_FAMILIES_15[m];
      DISTINCT_GLYPHS_PER_MATERIAL[fam] = familyDistinctSets[m].size;
      GLYPH_FREQUENCY_PER_MATERIAL[fam] = familyFreqMaps[m];
      materialGlyphUsage[fam] = {
        cells: familyCells[m],
        sharePct: nonSkySampled > 0 ? Number(((familyCells[m] / nonSkySampled) * 100).toFixed(2)) : 0,
        distinctGlyphs: familyDistinctSets[m].size,
      };
    }

    lastGlyphTelemetry = {
      AUTHORIZED_GLYPHS: atlas.count,
      REGISTERED_GLYPHS: ASCII_128_UNIQUE_GLYPH_COUNT,
      SHADER_REACHABLE_GLYPHS: SHADER_REACHABLE_GLYPH_COUNT,
      ACTUALLY_SELECTED_GLYPHS: distinctGlyphsRendered,
      DISTINCT_GLYPHS_PER_MATERIAL,
      GLYPH_FREQUENCY_PER_MATERIAL,
      atlasGlyphCount: atlas.count,
      uniqueAtlasGlyphCount: atlas.count === 128 ? ASCII_128_UNIQUE_GLYPH_COUNT : atlas.count,
      shaderSelectableGlyphCount: SHADER_REACHABLE_GLYPH_COUNT,
      distinctGlyphsRendered,
      totalCellsSampled: sampled,
      nonSkyCellsSampled: nonSkySampled,
      microAsciiCellCount: activeGrid.microSampleCount,
      framebufferWidth: activeGrid.framebufferWidth,
      framebufferHeight: activeGrid.framebufferHeight,
      gridCols: activeGrid.gridCols,
      gridRows: activeGrid.gridRows,
      glyphCellCount: activeGrid.glyphCellCount,
      pixelsPerCellX: activeGrid.pixelsPerCellX,
      pixelsPerCellY: activeGrid.pixelsPerCellY,
      shaderCellSizeX: postMat.uniforms.uCellSize.value.x,
      shaderCellSizeY: postMat.uniforms.uCellSize.value.y,
      materialGlyphUsage,
      glyphUsageHistogram,
    };
    return lastGlyphTelemetry;
  }

  function setAtlasSize(nextSize) {
    if (disposed) return atlas.count;
    const nextAtlas = createAsciiGlyphAtlas({
      cellW: atlas.cellW,
      cellH: atlas.cellH,
      atlasSize: nextSize,
    });
    const prevAtlas = atlas;
    atlas = nextAtlas;
    postMat.uniforms.tAtlas.value = atlas.texture;
    postMat.uniforms.uGlyphCount.value = atlas.count;
    postMat.uniforms.uAtlasCols.value = atlas.cols;
    postMat.uniforms.uAtlasRows.value = atlas.rows;
    postMat.uniforms.uToneCount.value = atlas.toneCount;
    postMat.uniforms.uEdgeStart.value = atlas.edgeStart;
    prevAtlas.dispose();
    return atlas.count;
  }

  return {
    supported: true,
    rendererId,
    isSoftwareGl,
    shadowMapSize: isSoftwareGl ? 1024 : 2048,
    canvas,
    renderer,
    get atlas() { return atlas; },
    setSize,
    setAtlasSize,
    render,
    updatePostShader,
    validateShaderSource(fragmentShader, vertexShader = ASCII_POST_VERTEX_SHADER, label = 'custom_probe') {
      return validateGlslProgram(glCtx, vertexShader, fragmentShader, label);
    },
    getShaderHealth() {
      return { ..._shaderHealth, contextLost };
    },
    clearShaderError() {
      _shaderHealth = {
        ok: true,
        runnable: true,
        rendererId,
        preservedLastGood: false,
        fallbackMode: 'none',
        error: null,
        errorCount: _shaderHealth.errorCount,
      };
      return clearShaderFailure(rendererId);
    },
    setPerfProbeEnabled(enabled) {
      perfProbeEnabled = Boolean(enabled);
      if (!perfProbeEnabled && _gpuQueryRing && timerExt) {
        while (_gpuQueryRing.length > 0) {
          const item = _gpuQueryRing.shift();
          try { glCtx.deleteQuery(item.query); } catch (_) {}
        }
      }
      return perfProbeEnabled;
    },
    getLastRenderStats() { return _activeRenderStats; },
    getActiveUniforms() {
      return {
        uEdgeThreshold: postMat.uniforms.uEdgeThreshold.value,
        uDepthEdgeWeight: postMat.uniforms.uDepthEdgeWeight.value,
        uEdgeStart: postMat.uniforms.uEdgeStart.value,
        uContrast: postMat.uniforms.uContrast.value,
        uSaturation: postMat.uniforms.uSaturation.value,
        uExposure: postMat.uniforms.uExposure.value,
        uAmbientFloor: postMat.uniforms.uAmbientFloor.value,
        uMenuDimWidth: postMat.uniforms.uMenuDimWidth.value,
        uAtlasRows: postMat.uniforms.uAtlasRows.value,
        uDebugTier: postMat.uniforms.uDebugTier.value,
      };
    },
    sampleGlyphUsageTelemetry,
    getLastGlyphTelemetry() { return lastGlyphTelemetry; },
    setPassMode(mode) {
      if (mode === null) { localPassMode = null; return _globalShaderPassMode; }
      const m = String(mode || '').toUpperCase();
      if (SHADER_PASS_MODES.includes(m)) localPassMode = m;
      return localPassMode || _globalShaderPassMode;
    },
    cyclePassMode() {
      return cycleActiveShaderPassMode();
    },
    getPassMode() {
      return localPassMode || _globalShaderPassMode;
    },
    getDiagnostics() {
      return {
        supported: true,
        rendererId,
        isSoftwareGl,
        renderer: 'webgl2_glsl_ascii_shader',
        passMode: localPassMode || _globalShaderPassMode,
        exposure: renderer.toneMappingExposure,
        width: curW,
        height: curH,
        dpr: activeDpr,
        framebufferWidth: activeGrid.framebufferWidth,
        framebufferHeight: activeGrid.framebufferHeight,
        gridCols: activeGrid.gridCols,
        gridRows: activeGrid.gridRows,
        glyphCellCount: activeGrid.glyphCellCount,
        pixelsPerCellX: activeGrid.pixelsPerCellX,
        pixelsPerCellY: activeGrid.pixelsPerCellY,
        shaderCellSizeX: postMat.uniforms.uCellSize.value.x,
        shaderCellSizeY: postMat.uniforms.uCellSize.value.y,
        cols: activeGrid.gridCols,
        rows: activeGrid.gridRows,
        totalCells: activeGrid.microSampleCount,
        microAsciiCellCount: activeGrid.microSampleCount,
        cellW: activeGrid.pixelsPerCellX,
        cellH: activeGrid.pixelsPerCellY,
        glyphCount: atlas.count,
        atlasSize: atlas.count,
        atlasGlyphCount: atlas.count,
        uniqueAtlasGlyphCount: atlas.count === 128 ? ASCII_128_UNIQUE_GLYPH_COUNT : atlas.count,
        shaderSelectableGlyphCount: SHADER_REACHABLE_GLYPH_COUNT,
        AUTHORIZED_GLYPHS: atlas.count,
        REGISTERED_GLYPHS: ASCII_128_UNIQUE_GLYPH_COUNT,
        SHADER_REACHABLE_GLYPHS: SHADER_REACHABLE_GLYPH_COUNT,
        ACTUALLY_SELECTED_GLYPHS: lastGlyphTelemetry?.ACTUALLY_SELECTED_GLYPHS ?? null,
        DISTINCT_GLYPHS_PER_MATERIAL: lastGlyphTelemetry?.DISTINCT_GLYPHS_PER_MATERIAL ?? null,
        GLYPH_FREQUENCY_PER_MATERIAL: lastGlyphTelemetry?.GLYPH_FREQUENCY_PER_MATERIAL ?? null,
        distinctGlyphsRendered: lastGlyphTelemetry?.distinctGlyphsRendered ?? null,
        glyphUsageHistogram: lastGlyphTelemetry?.glyphUsageHistogram ?? null,
        materialGlyphUsage: lastGlyphTelemetry?.materialGlyphUsage ?? null,
        atlasCols: atlas.cols,
        atlasRows: atlas.rows,
        materialBanks: MATERIAL_FAMILIES_15.length,
        shadowMapType: 'PCFShadowMap',
        shadowMapSize: isSoftwareGl ? 1024 : 2048,
        atlasFilter: 'NearestFilter',
        materialIdAuthority: 'tMatAux_G_BUFFER',
        contextLost,
        shaderHealth: { ..._shaderHealth, contextLost },
      };
    },
    getGpuMemoryEstimate() {
      const rtW = renderTarget.width || 0;
      const rtH = renderTarget.height || 0;
      const colorTargetBytes = rtW * rtH * 4;
      const depthTexBytes = rtW * rtH * 4;
      const auxW = matAuxTarget.width || 0;
      const auxH = matAuxTarget.height || 0;
      const matAuxTargetBytes = auxW * auxH * 4;
      const atlasCanvas = atlas?.texture?.image;
      const atlasBytes = atlasCanvas && atlasCanvas.width && atlasCanvas.height
        ? atlasCanvas.width * atlasCanvas.height * 4
        : 0;
      const lutImg = materialLutTex?.image;
      const lutBytes = lutImg && lutImg.width && lutImg.height
        ? lutImg.width * lutImg.height * 4
        : 0;
      const smSize = isSoftwareGl ? 1024 : 2048;
      const shadowMapBytes = renderer.shadowMap?.enabled ? smSize * smSize * 4 : 0;
      const memInfo = renderer.info?.memory || { geometries: 0, textures: 0 };
      const trackedTargetsBytes = colorTargetBytes + depthTexBytes + matAuxTargetBytes + atlasBytes + lutBytes + shadowMapBytes;
      // Conservative estimate for unmanaged scene textures/VBOs counted by renderer.info.memory
      const extraSceneTexCount = Math.max(0, (memInfo.textures || 0) - 5);
      const estSceneTexBytes = extraSceneTexCount * 256 * 256 * 4;
      const estGeometryBytes = (memInfo.geometries || 0) * 16384;
      return {
        colorTargetBytes,
        depthTexBytes,
        matAuxTargetBytes,
        atlasBytes,
        lutBytes,
        shadowMapBytes,
        trackedTargetsBytes,
        estSceneTexBytes,
        estGeometryBytes,
        totalEstimatedGpuBytes: trackedTargetsBytes + estSceneTexBytes + estGeometryBytes,
        geometries: memInfo.geometries || 0,
        textures: memInfo.textures || 0,
        programs: renderer.info?.programs ? renderer.info.programs.length : 0,
        source: 'renderer_info_plus_tracked_targets_bpp',
      };
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      clearShaderFailure(rendererId);
      canvas?.removeEventListener?.('webglcontextlost', onContextLost, false);
      canvas?.removeEventListener?.('webglcontextrestored', onContextRestored, false);
      for (let i = 0; i < _auxMatDisposables.length; i++) {
        _auxMatDisposables[i].dispose();
      }
      _auxMatDisposables.length = 0;
      postGeo.dispose();
      postMat.dispose();
      if (_lastGoodPostMat && _lastGoodPostMat !== postMat) {
        try { _lastGoodPostMat.dispose(); } catch (_) {}
      }
      _lastGoodPostMat = null;
      normalDebugMat.dispose();
      depthDebugMat.dispose();
      atlasDebugMat.dispose();
      materialLutTex.dispose();
      atlas.dispose();
      depthTex.dispose();
      renderTarget.dispose();
      matAuxTarget.dispose();
      if (_gpuQueryRing && timerExt) {
        while (_gpuQueryRing.length > 0) {
          const item = _gpuQueryRing.shift();
          try { glCtx.deleteQuery(item.query); } catch (_) {}
        }
      }
      renderer.dispose();
    },
  };
}
