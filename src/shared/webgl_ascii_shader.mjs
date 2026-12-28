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
  const isEdge = !isVegetationMat && (dEdge > edgeThreshold * 2.25 || normalCurvature > 0.90) && depthNorm < 0.992;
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
    ((1.0 - rClamped) * fresnelRim > 0.48 && lum > 0.58)
  ) {
    const aIdx = patchHash > 0.88 ? 1 : 0;
    slot = bank.accentSlots[aIdx];
    mode = 'accent';
  } else {
    const pIdx = Math.max(0, Math.min(bank.primaryCount - 1, Math.floor(multiCueIndex * bank.primaryCount)));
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

  let framebufferWidth = Math.round(w * dpr);
  let framebufferHeight = Math.round(h * dpr);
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
  }

  const physCellW = targetCellW * (framebufferWidth / Math.max(1, w));
  const physCellH = targetCellH * (framebufferHeight / Math.max(1, h));
  const gridCols = Math.max(16, Math.round(framebufferWidth / physCellW));
  const gridRows = Math.max(12, Math.round(framebufferHeight / physCellH));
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
  const size = Math.max(32, Math.min(256, Math.round(Number(opts.size) || 256)));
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

    // Draw razor-sharp white glyphs on black so red channel serves as crisp alpha mask
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const fontSize = Math.max(7, Math.round(cellH * 0.90));
    ctx.font = `800 ${fontSize}px "JetBrains Mono", "Consolas", "Courier New", monospace`;
    if ('imageSmoothingEnabled' in ctx) ctx.imageSmoothingEnabled = false;

    const px1 = Math.max(1, Math.round(cellW * 0.26));
    const py1 = Math.max(1, Math.round(cellH * 0.18));

    for (let r = 0; r < rows; r++) {
      const bankGlyphs = Array.from(spec.banks[r]?.glyphs || ASCII_ATLAS_GLYPHS);
      const oy = r * cellH;
      for (let c = 0; c < cols; c++) {
        const ch = bankGlyphs[c] || ' ';
        const ox = c * cellW;
        const cx = ox + cellW * 0.5;
        const cy = oy + cellH * 0.52;

        // Material-styled crisp pixel-aligned directional edge glyphs (cols 12..15 on 16-col banks)
        // Guarantees razor-sharp directional silhouettes and ZERO missing-font tofu on Linux headless Chromium.
        if (cols === 16 && c >= 12) {
          const edgeKind = c - 12; // 0: vertical, 1: diag '/', 2: diag '\', 3: horizontal
          const bankMod = r % 8;
          const strokeW = Math.max(1, Math.round(cellW * (bankMod === 2 ? 0.24 : 0.18)));
          const strokeH = Math.max(1, Math.round(cellH * (bankMod === 2 ? 0.20 : 0.16)));
          if (edgeKind === 0) {
            if (bankMod === 1) {
              // Wood double vertical grain
              ctx.fillRect(ox + Math.round(cellW * 0.18), oy, Math.max(1, strokeW - 1), cellH);
              ctx.fillRect(ox + Math.round(cellW * 0.62), oy, Math.max(1, strokeW - 1), cellH);
            } else if (bankMod === 3 || bankMod === 4 || bankMod === 7) {
              // Fabric stitched / foliage stem / water ripple vertical
              const dashStep = bankMod === 4 ? 3 : 4;
              for (let py = 0; py < cellH; py += dashStep) {
                const xOff = bankMod === 7 ? ((py & 4) ? 1 : -1) : 0;
                ctx.fillRect(Math.round(cx - strokeW * 0.5) + xOff, oy + py, strokeW, Math.max(1, dashStep - 1));
              }
            } else {
              // Stone / metal / crystal / fire solid vertical edge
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
              const jitter = (bankMod === 6 && s === 2) ? 1 : 0;
              ctx.fillRect(
                ox + Math.round(gxPos * Math.max(1, cellW - dw)) + jitter,
                oy + Math.round(frac * Math.max(1, cellH - dh)),
                dw,
                dh
              );
            }
            if (bankMod === 1 || bankMod === 5) {
              // Corner serif accent for wood/crystal bevel diagonals
              ctx.fillRect(edgeKind === 1 ? ox + cellW - dw : ox, oy, dw, strokeH);
            }
          } else {
            if (bankMod === 1) {
              // Wood double plank seam
              ctx.fillRect(ox + 1, oy + Math.round(cellH * 0.25), Math.max(2, cellW - 2), strokeH);
              ctx.fillRect(ox + 1, oy + Math.round(cellH * 0.62), Math.max(2, cellW - 2), strokeH);
            } else if (bankMod === 3 || bankMod === 4 || bankMod === 7) {
              for (let px = 0; px < cellW; px += 3) {
                const yOff = bankMod === 7 ? ((px & 2) ? -1 : 1) : 0;
                ctx.fillRect(ox + px, Math.round(cy - strokeH * 0.5) + yOff, 2, strokeH);
              }
            } else {
              ctx.fillRect(ox + 1, Math.round(cy - strokeH * 0.5), Math.max(2, cellW - 2), strokeH);
            }
          }
          continue;
        }

        if (ch === '▓' || ch === '▒' || ch === '░' || ch === '█') {
          const padX = ch === '█' ? 0 : Math.max(0, Math.floor(cellW * 0.08));
          const padY = ch === '█' ? 0 : Math.max(0, Math.floor(cellH * 0.06));
          if (ch === '█') {
            ctx.fillRect(ox + 1, oy + 1, Math.max(2, cellW - 2), Math.max(2, cellH - 2));
          } else {
            const step = Math.max(1, Math.floor(cellW * 0.25));
            for (let py = padY; py < cellH - padY; py += step) {
              for (let px = padX; px < cellW - padX; px += step) {
                const checker = (((px / step) | 0) + ((py / step) | 0));
                const fillCell = ch === '▓'
                  ? (checker % 2 === 0 || py === padY)
                  : (ch === '▒' ? (checker % 2 === 0) : (checker % 3 === 0));
                if (fillCell) {
                  ctx.fillRect(ox + px, oy + py, step, step);
                }
              }
            }
          }
        } else if (ch === '▪') {
          const sw = Math.max(3, Math.round(cellW * 0.56));
          const sh = Math.max(4, Math.round(cellH * 0.48));
          ctx.fillRect(Math.round(cx - sw * 0.5), Math.round(cy - sh * 0.5), sw, sh);
        } else if (ch === '◇' || ch === '◈' || ch === '◊' || ch === '♦') {
          const rx = Math.max(2, Math.round(cellW * 0.36));
          const ry = Math.max(3, Math.round(cellH * 0.38));
          for (let dy = -ry; dy <= ry; dy++) {
            const span = Math.max(0, Math.round(rx * (1 - Math.abs(dy) / Math.max(1, ry))));
            if (ch === '♦') {
              ctx.fillRect(Math.round(cx - span), Math.round(cy + dy), Math.max(1, span * 2 + 1), 1);
            } else {
              ctx.fillRect(Math.round(cx - span), Math.round(cy + dy), 1, 1);
              ctx.fillRect(Math.round(cx + span), Math.round(cy + dy), 1, 1);
            }
          }
          if (ch === '◈' || ch === '◊') {
            ctx.fillRect(Math.round(cx - 1), Math.round(cy - 1), 2, 2);
          }
        } else if (ch === '✦' || ch === '✹') {
          const armW = Math.max(3, Math.round(cellW * 0.78));
          const armH = Math.max(4, Math.round(cellH * 0.74));
          ctx.fillRect(Math.round(cx - armW * 0.5), Math.round(cy - 1), armW, 2);
          ctx.fillRect(Math.round(cx - 1), Math.round(cy - armH * 0.5), 2, armH);
          if (ch === '✹') {
            ctx.fillRect(Math.round(cx - 2), Math.round(cy - 2), 4, 4);
            ctx.fillRect(ox + 1, oy + 2, 1, 1);
            ctx.fillRect(ox + cellW - 2, oy + 2, 1, 1);
            ctx.fillRect(ox + 1, oy + cellH - 3, 1, 1);
            ctx.fillRect(ox + cellW - 2, oy + cellH - 3, 1, 1);
          }
        } else if (ch === '♣' || ch === '♠') {
          ctx.fillRect(Math.round(cx - 1), oy + 2, 2, Math.max(3, cellH - 4));
          ctx.fillRect(Math.round(cx - 3), oy + Math.round(cellH * (ch === '♣' ? 0.32 : 0.42)), 6, 3);
          if (ch === '♣') {
            ctx.fillRect(Math.round(cx - 2), oy + 2, 4, 2);
          } else {
            ctx.fillRect(Math.round(cx - 2), oy + Math.round(cellH * 0.25), 4, 2);
          }
        } else if (ch === '≈' || ch === '∼' || ch === '∿') {
          const rowsWave = ch === '≈' ? [0.30, 0.64] : [0.48];
          for (const rf of rowsWave) {
            const wy = oy + Math.round(cellH * rf);
            for (let px = 0; px < cellW; px++) {
              const dy = Math.round(Math.sin((px / Math.max(1, cellW - 1)) * Math.PI * (ch === '∿' ? 2.5 : 2.0)) * 1.4);
              ctx.fillRect(ox + px, wy + dy, 1, 2);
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
          const sw = Math.max(2, Math.round(cellW * 0.30));
          const sh = Math.max(2, Math.round(cellH * 0.22));
          const dotY = ch === '.' ? (oy + Math.round(cellH * 0.70)) : Math.round(cy - sh * 0.5);
          ctx.fillRect(Math.round(cx - sw * 0.5), dotY, sw, sh);
        } else if (ch === ':') {
          const sw = Math.max(2, Math.round(cellW * 0.32));
          const sh = Math.max(2, Math.round(cellH * 0.22));
          ctx.fillRect(Math.round(cx - sw * 0.5), oy + Math.round(cellH * 0.22), sw, sh);
          ctx.fillRect(Math.round(cx - sw * 0.5), oy + Math.round(cellH * 0.62), sw, sh);
        } else if (ch === ';') {
          const sw = Math.max(2, Math.round(cellW * 0.32));
          const sh = Math.max(2, Math.round(cellH * 0.20));
          ctx.fillRect(Math.round(cx - sw * 0.5), oy + Math.round(cellH * 0.20), sw, sh);
          ctx.fillRect(Math.round(cx - sw * 0.5), oy + Math.round(cellH * 0.56), sw, sh);
          ctx.fillRect(Math.round(cx - sw * 0.8), oy + Math.round(cellH * 0.72), sw, sh);
        } else if (ch === '+') {
          const armW = Math.max(2, Math.round(cellW * 0.72));
          const armH = Math.max(2, Math.round(cellH * 0.62));
          ctx.fillRect(Math.round(cx - armW * 0.5), Math.round(cy - py1 * 0.5), armW, py1);
          ctx.fillRect(Math.round(cx - px1 * 0.5), Math.round(cy - armH * 0.5), px1, armH);
        } else if (ch === '=' || ch === '═') {
          const bw = Math.max(3, cellW - 2);
          ctx.fillRect(ox + 1, oy + Math.round(cellH * 0.24), bw, py1);
          ctx.fillRect(ox + 1, oy + Math.round(cellH * 0.60), bw, py1);
        } else if (ch === '#') {
          const bw = Math.max(3, cellW - 1);
          const bh = Math.max(4, cellH - 1);
          ctx.fillRect(ox + Math.round(cellW * 0.22), oy + 1, px1, bh);
          ctx.fillRect(ox + Math.round(cellW * 0.62), oy + 1, px1, bh);
          ctx.fillRect(ox, oy + Math.round(cellH * 0.26), bw, py1);
          ctx.fillRect(ox, oy + Math.round(cellH * 0.60), bw, py1);
        } else if (ch === '|' || ch === '║' || ch === '│') {
          const w = Math.max(2, Math.round(cellW * (ch === '║' ? 0.24 : 0.34)));
          if (ch === '║') {
            ctx.fillRect(ox + Math.round(cellW * 0.18), oy, w, cellH);
            ctx.fillRect(ox + Math.round(cellW * 0.58), oy, w, cellH);
          } else {
            ctx.fillRect(Math.round(cx - w * 0.5), oy, w, cellH);
          }
        } else if (ch === '-' || ch === '─') {
          const h = Math.max(2, Math.round(cellH * 0.22));
          ctx.fillRect(ox + 1, Math.round(cy - h * 0.5), Math.max(2, cellW - 2), h);
        } else if (ch === '_') {
          const h = Math.max(2, Math.round(cellH * 0.22));
          ctx.fillRect(ox, oy + cellH - h, cellW, h);
        } else if (ch === '/' || ch === '\\' || ch === '╱' || ch === '╲') {
          const steps = 4;
          const dw = Math.max(2, Math.round(cellW * 0.32));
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
          ctx.fillText(ch, cx, cy);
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
    vec2 sub = vec2(0.25);
    vec2 l00 = fract((px + vec2(-sub.x, -sub.y)) / cellSize);
    vec2 l10 = fract((px + vec2( sub.x, -sub.y)) / cellSize);
    vec2 l01 = fract((px + vec2(-sub.x,  sub.y)) / cellSize);
    vec2 l11 = fract((px + vec2( sub.x,  sub.y)) / cellSize);
    float m00 = texture2D(tAtlas, atlasUvForCell(glyphCol, bankRow, l00)).r;
    float m10 = texture2D(tAtlas, atlasUvForCell(glyphCol, bankRow, l10)).r;
    float m01 = texture2D(tAtlas, atlasUvForCell(glyphCol, bankRow, l01)).r;
    float m11 = texture2D(tAtlas, atlasUvForCell(glyphCol, bankRow, l11)).r;
    float boxAvg = (m00 + m10 + m01 + m11) * 0.25;
    // Smooth supersampled stroke transition preserves delicate curves and reduces mechanical stair-stepping
    float crispBox = smoothstep(0.14, 0.72, boxAvg);
    return (minCell < 10.5) ? crispBox : mix(mCenter, crispBox, smoothstep(0.32, 0.72, focalWeight));
  }

  void main() {
    vec2 px = vUv * uResolution;
    vec2 cellIdx = floor(px / uCellSize);
    vec2 cellCenterUv = (cellIdx * uCellSize + uCellSize * 0.5) / uResolution;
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
    // Blend 58% cell-averaged color with 42% per-pixel sample (calm texture coherence without high-freq seam chatter)
    vec3 centerColor = isDeepVoid
      ? cellCenterColor
      : mix(cellCenterColor, pxColor, isFarSky ? 0.80 : 0.42);
    float lum = dot(centerColor, REC709_LUMA);
    float cellStipple = hash12(cellIdx);

    float lgx = 0.0;
    float lgy = 0.0;
    float dgx = 0.0;
    float dgy = 0.0;
    float dLap = 0.0;
    float dSilPos = 0.0;
    float normalCurvature = 0.0;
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

    // Calm multi-cue tonal index (preserves all 15 material banks & 128 glyphs while damping distant hill stripes)
    float fresnelRim = pow(1.0 - nz, 2.0);
    float normalSlope = surfNormal.x * 0.06 - surfNormal.y * 0.04;
    float baseSurfaceLift = isDeepVoid ? 0.0 : max(uAmbientFloor, 0.05);
    float boostedLum = isDeepVoid
      ? 0.0
      : clamp(pow(max(0.0, lum), max(0.66, uContrast * 1.00)) * 0.96 + baseSurfaceLift * 0.34, 0.04, 0.999);
    float curvatureCue = clamp(dLap * 0.08 + normalCurvature * 0.10, 0.0, 0.10);
    float anisoCue = (absX > absY * 1.55) ? 0.02 : ((absY > absX * 1.55) ? -0.02 : 0.0);
    float roughGrain = (smoothWave - 0.5) * mix(0.02, 0.055, roughness);
    float distToneCalm = (matId < 0.25) ? mix(1.0, 0.38, isDistantVista) : mix(1.0, 0.62, isDistantVista);
    float multiCueIndex = clamp((boostedLum * 0.88 + curvatureCue * 0.18 + normalSlope + anisoCue + roughGrain) * distToneCalm, 0.0, 0.999);

    // Subtle left-edge atmospheric menu dim (only active when uMenuDimWidth > 0, never crushes Hide UI mode)
    float menuDim = 1.0;
    if (uMenuDimWidth > 0.001) {
      menuDim = mix(0.68, 1.0, smoothstep(uMenuDimWidth * 0.72, uMenuDimWidth * 1.18, cellCenterUv.x));
    }

    // 4-TIER SELECTIVE CONTOUR HIERARCHY:
    //   Tier 1 (PRIMARY):   Coherent outer silhouettes from true foreground depth jumps only.
    //                       Vegetation requires a much larger jump so individual leaf cards never shred into black clouds.
    //   Tier 2 (SECONDARY): Restrained structural creases only on sharp non-coplanar, non-foliage foreground geometry.
    //   Tier 3 (TERTIARY):  Material bank transitions (NO dark contour ink box around material boundaries).
    //   Tier 4 (MICRO):     Calm surface detail glyphs harmonized with cell background pigment.
    float silThresh = isVegetation ? (uEdgeThreshold * 5.20) : (uEdgeThreshold * 2.25);
    bool isDepthSil = (dSilPos > silThresh) && (centerDepth < 0.992) && (isDistantVista < 0.55) && !isEmissiveMat;
    bool isPrimarySilhouette = !isFarSky && !isDeepVoid && isDepthSil;

    // Suppress structural crease noise on foliage, emissives, distant vista, and coplanar courtyard floor flagstones
    bool isStructuralEdge = !isFarSky && !isDeepVoid && !isPrimarySilhouette &&
      !isVegetation && !isEmissiveMat && !isFlatFloor &&
      (normalCurvature > 0.90) && (isDistantVista < 0.30) && (centerDepth < 0.52);

    bool isEdge = isPrimarySilhouette || isStructuralEdge;
    bool nearSilhouette = !isPrimarySilhouette && !isVegetation && (dSilPos > uEdgeThreshold * 1.65) && (isDistantVista < 0.55);
    bool nearStructCrease = !isEdge && !isVegetation && !isFlatFloor && (normalCurvature > 0.78) && (isDistantVista < 0.35);
    bool nearContour = nearSilhouette || nearStructCrease;

    float focalSharpness = isFarSky ? 0.0 : clamp(
      (smoothstep(uEdgeThreshold * 1.45, uEdgeThreshold * 2.75, dSilPos) * (isVegetation ? 0.25 : 0.78) +
       smoothstep(0.76, 1.0, normalCurvature) * (isVegetation || isFlatFloor ? 0.0 : 0.32)) *
      (1.0 - isDistantVista * 0.85),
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
        // Cohesive sparse ASCII atmospheric sky & cratered moon dither (no blurry non-ASCII mismatch!)
        float skyTone = clamp(lum * 1.15 + (skyBayer - 0.5) * 0.20, 0.0, 0.99);
        float lutSkyCol = lum > 0.34 ? floor(skyTone * 4.0) : (skyTone > 0.22 ? 1.0 : 0.0);
        vec3 skySlot = lookupMaterialLut(0.0, clamp(lutSkyCol, 0.0, 3.0));
        glyphCol = skySlot.x;
        renderBank = skySlot.y;
        baseGlyphCol = glyphCol;
        baseRenderBank = renderBank;
      } else {
        vec3 lutHeader = lookupMaterialLut(matId, 0.0);
        float primaryCount = lutHeader.z;
        float lutCol = clamp(floor(multiCueIndex * primaryCount), 0.0, primaryCount - 1.0);
        float baseLutCol = lutCol;
        if (matId > 1.5 && abs(matId - 13.0) > 0.5 && (1.0 - roughness) * fresnelRim > 0.48 && lum > 0.58) {
          baseLutCol = (patchHash > 0.88) ? 21.0 : 20.0;
        }
        vec3 baseResolved = lookupMaterialLut(matId, baseLutCol);
        baseGlyphCol = baseResolved.x;
        baseRenderBank = baseResolved.y;
        if (isEdge) {
          float eIdx = 0.0;
          if (horizBias) eIdx = 3.0;
          else if (absX > absY * 1.60) eIdx = 0.0;
          else if (absY > absX * 1.60) eIdx = 3.0;
          else eIdx = (gx * gy > 0.0) ? 2.0 : 1.0;
          lutCol = 16.0 + eIdx;
        } else {
          lutCol = baseLutCol;
        }
        vec3 resolved = lookupMaterialLut(matId, lutCol);
        glyphCol = resolved.x;
        renderBank = resolved.y;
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

    float glyphMask = sampleGlyphMask(glyphCol, renderBank, px, uCellSize, isEdge ? 1.0 : focalSharpness);

    // Chiaroscuro color balance (keeps twilight sky, warm masonry & crimson/gold accents cohesive)
    vec3 balancedColor = centerColor;
    if (!isDeepVoid && !isFarSky) {
      vec3 chromaticLift = mix(vec3(0.018, 0.025, 0.042), balancedColor * 0.40 + vec3(0.016, 0.022, 0.036), 0.55);
      balancedColor = max(balancedColor, chromaticLift);
    }

    float bLum = dot(balancedColor, REC709_LUMA);
    float adaptiveSat = mix(min(uSaturation, 1.04), min(uSaturation * 1.06, 1.18), focalSharpness);
    vec3 chroma = mix(vec3(bLum), balancedColor, adaptiveSat);
    // Cap STONE (matId == 0) HSV saturation <= 0.34 & smooth moonlit highlight rolloff
    if (!isDeepVoid && !isFarSky && matId < 0.25) {
      float cMax = max(chroma.r, max(chroma.g, chroma.b));
      float cMin = min(chroma.r, min(chroma.g, chroma.b));
      float cSat = cMax > 0.0001 ? (cMax - cMin) / cMax : 0.0;
      if (cSat > 0.34) {
        float sScale = 0.34 / cSat;
        chroma = vec3(cMax) - (vec3(cMax) - chroma) * sScale;
      }
      float sLum = dot(chroma, REC709_LUMA);
      if (sLum > 0.30) {
        float rolledLum = 0.30 + (sLum - 0.30) * 0.28;
        chroma *= (rolledLum / max(sLum, 0.0001));
      }
    }
    vec3 liftedCol = pow(max(vec3(0.0), chroma), vec3(mix(0.98, 0.94, focalSharpness)));

    // HARMONIZED TONAL CELL BACKGROUNDS & FOREGROUNDS (form-first monumental architecture, zero mechanical static!):
    //   Lit interior cells:    bg = lit * 0.72, fg = lit * 1.08
    //   Shadow interior cells: bg = lit * 0.58, fg = lit * 0.86
    //   Vegetation:            bg = lit * 0.56, fg = lit * 1.12 (keeps cherry blossoms & ginkgo luminous)
    float litMix = smoothstep(0.06, 0.38, bLum);
    float distCalm = 1.0 - isDistantVista * 0.66;
    float silAo = nearSilhouette ? 0.94 : 1.0;
    float silDamp = nearSilhouette ? 0.90 : 1.0;

    vec3 substrateCol = (!isDeepVoid && !isFarSky && matId < 0.25) ? chroma : liftedCol;
    if (!isDeepVoid && !isFarSky && !isEmissiveMat && matId >= 0.25) {
      float archLum = dot(substrateCol, REC709_LUMA);
      float shoulder = isVegetation ? 0.52 : 0.42;
      if (archLum > shoulder) {
        float rolledArchLum = shoulder + (archLum - shoulder) * 0.46;
        substrateCol *= (rolledArchLum / max(archLum, 0.0001));
      }
    }

    // Restrained sub-cell contour ink (suppressed on vegetation & distant hills so edges feel drawn, not stamped!)
    float inkSilMask = 0.0;
    float inkCreaseMask = 0.0;
    if (!isDeepVoid && !isFarSky && !isEmissiveMat) {
      vec2 pxStep = vec2(1.25) / max(vec2(1.0), uResolution);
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
      if (pxDepth < 0.992 && isDistantVista < 0.55) {
        // Gate pixel silhouette cleanly against vegetation internal leaf jumps
        float pxSilLo = isVegetation ? (uEdgeThreshold * 4.20) : (uEdgeThreshold * 1.65);
        float pxSilHi = isVegetation ? (uEdgeThreshold * 6.50) : (uEdgeThreshold * 3.10);
        inkSilMask = smoothstep(pxSilLo, pxSilHi, pxSilPos) * (1.0 - isDistantVista * 0.80) * (isVegetation ? 0.35 : 1.0);
      }
      if (!isVegetation && !isFlatFloor && pxDepth < 0.52 && isDistantVista < 0.30) {
        vec3 pnL = sampleAuxNormal(vUv + vec2(-pxStep.x, 0.0));
        vec3 pnR = sampleAuxNormal(vUv + vec2( pxStep.x, 0.0));
        vec3 pnT = sampleAuxNormal(vUv + vec2( 0.0,  pxStep.y));
        vec3 pnB = sampleAuxNormal(vUv + vec2( 0.0, -pxStep.y));
        float pxNormCurv = clamp((length(pnR - pnL) + length(pnT - pnB)) * 0.45, 0.0, 1.0);
        // Only true sharp geometric corners pass (NOT curved arches, flutes, or masonry mortar)
        inkCreaseMask = smoothstep(0.92, 1.18, pxNormCurv) * 0.36;
      }
    }
    float inkMask = clamp(max(inkSilMask, inkCreaseMask), 0.0, 1.0);

    // Harmonized bg/fg tonal pairing (sculptural lit-vs-shadow separation, zero harsh mechanical static!)
    float bgScale = mix(0.54, 0.76, litMix);
    float fgScale = mix(0.84, 1.16, litMix);
    if (isEmissiveMat) {
      bgScale = mix(0.52, 0.70, litMix);
      fgScale = mix(1.14, 1.40, litMix);
    } else if (isVegetation) {
      bgScale = mix(0.54, 0.74, litMix);
      fgScale = mix(0.92, 1.22, litMix);
    }

    vec3 baseBg = isDeepVoid
      ? uShadowFloorColor
      : (isFarSky
        ? balancedColor * mix(0.94, 0.98, smoothstep(0.20, 0.65, lum))
        : clamp(mix(uShadowFloorColor * 0.28, substrateCol * bgScale, 0.92) * silAo, 0.0, 1.0));

    vec3 interiorFg = isFarSky
      ? clamp(balancedColor * mix(1.03, 1.07, smoothstep(0.25, 0.70, lum)), 0.0, 1.0)
      : clamp(mix(baseBg, substrateCol * fgScale, mix(0.76, 0.98, litMix) * distCalm * silDamp), 0.0, 1.0);

    // Gently calm bright rim directly adjacent to dark silhouette ink
    if (!isDeepVoid && !isFarSky && nearContour && !isEmissiveMat && bLum > 0.34) {
      float fringeCalm = smoothstep(0.34, 0.66, bLum) * 0.24;
      baseBg *= (1.0 - fringeCalm);
      interiorFg *= (1.0 - fringeCalm * 0.65);
    }

    // Restrained dark navy ink polarity (material-tinted dark ink; lighter touch on foliage canopies!)
    vec3 darkInkPrimary = mix(substrateCol * 0.16, vec3(0.025, 0.035, 0.062), 0.76);
    vec3 darkInkStruct  = mix(substrateCol * 0.42, vec3(0.035, 0.048, 0.082), 0.52);
    float silInkAmt = isVegetation ? 0.22 : 0.44;
    float silBgInkAmt = isVegetation ? 0.05 : 0.12;

    vec3 fgCol = isPrimarySilhouette
      ? mix(interiorFg, darkInkPrimary, silInkAmt)
      : (isStructuralEdge ? mix(interiorFg, darkInkStruct, 0.34) : interiorFg);
    vec3 bgCol = isPrimarySilhouette
      ? mix(baseBg, darkInkPrimary, silBgInkAmt)
      : (isStructuralEdge ? mix(baseBg, darkInkStruct, 0.07) : baseBg);

    fgCol *= menuDim;
    bgCol *= menuDim;

    float tierGlyphStrength = isPrimarySilhouette
      ? (isVegetation ? 0.50 : 0.64)
      : (isStructuralEdge
        ? 0.56
        : (isFarSky
          ? (lum > 0.28 ? 0.28 : 0.14)
          : clamp(mix(0.32, 0.60, litMix) * distCalm * (isEmissiveMat ? 1.15 : (isVegetation ? 1.06 : 0.98)), 0.18, 0.66)));
    float glyphBlend = isDeepVoid ? 0.0 : glyphMask * tierGlyphStrength;
    vec3 outRgb = mix(bgCol, fgCol, glyphBlend);

    // Subtle thin outer silhouette ink (primary=0.64, structural=0.40, vegetation softened)
    if (inkMask > 0.005) {
      float inkStrength = mix(0.40, 0.64, inkSilMask) * (isVegetation ? 0.55 : 1.0);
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
      vec3 quietFg = isPrimarySilhouette ? darkInkPrimary : (isStructuralEdge ? darkInkStruct : mix(baseBg, substrateCol * 1.04, 0.68 * litMix));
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
      getDiagnostics() {
        return {
          supported: false,
          isSoftwareGl: false,
          renderer: 'fallback_2d',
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
      return {
        supported: false,
        isSoftwareGl: false,
        canvas: null,
        renderer: null,
        reason: 'context_failed',
        setSize() {},
        render() { return null; },
        getDiagnostics() { return { supported: false, isSoftwareGl: false, renderer: 'fallback_2d' }; },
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
    return {
      supported: false,
      isSoftwareGl: false,
      canvas: null,
      renderer: null,
      reason: String(err?.message || err),
      setSize() {},
      render() { return null; },
      getDiagnostics() { return { supported: false, reason: String(err?.message || err) }; },
      dispose() {},
    };
  }

  const activeDpr = renderer.getPixelRatio();
  const glCtx = renderer.getContext();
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
  const logicalOutW = Math.max(48, Math.ceil(targetOutW / activeDpr));
  const logicalOutH = Math.max(48, Math.ceil(targetOutH / activeDpr));
  renderer.setSize(logicalOutW, logicalOutH, false);
  const physOutW = Math.round(logicalOutW * activeDpr);
  const physOutH = Math.round(logicalOutH * activeDpr);
  cellW = physOutW / activeGrid.gridCols;
  cellH = physOutH / activeGrid.gridRows;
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
      const alphaTex = origMat.alphaMap || ((origMat.alphaTest > 0 || origMat.transparent) ? origMat.map : null);
      cached = new THREE.ShaderMaterial({
        uniforms: {
          uMatIdNorm: { value: matIdNorm },
          uRoughness: { value: Math.max(0.04, Math.min(1.0, rough)) },
          uUseAlphaMap: { value: alphaTex ? 1.0 : 0.0 },
          uAlphaTest: { value: Math.max(0.18, Number(origMat.alphaTest) || 0.25) },
          tAlphaMap: { value: alphaTex || null },
        },
        vertexShader: MAT_AUX_VERTEX_SHADER,
        fragmentShader: MAT_AUX_FRAGMENT_SHADER,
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
  const postMat = new THREE.ShaderMaterial({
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
  };
  const onContextRestored = () => {
    contextLost = false;
    if (!disposed) {
      atlas.texture.needsUpdate = true;
      materialLutTex.needsUpdate = true;
      postMat.needsUpdate = true;
    }
  };
  canvas?.addEventListener?.('webglcontextlost', onContextLost, false);
  canvas?.addEventListener?.('webglcontextrestored', onContextRestored, false);

  const logGridMetrics = (grid) => {
    if (typeof console !== 'undefined' && typeof console.info === 'function') {
      console.info(
        `[WebglAsciiRenderer] Legible Glyph Grid ${grid.gridCols}x${grid.gridRows} (${grid.glyphCellCount.toLocaleString()} glyphs @ ${grid.pixelsPerCellX.toFixed(2)}x${grid.pixelsPerCellY.toFixed(2)}px/cell), ` +
        `Framebuffer ${grid.framebufferWidth}x${grid.framebufferHeight} (${grid.microSampleCount.toLocaleString()} micro-samples), 15 Material Families -> 128-glyph Atlas`
      );
    }
  };
  logGridMetrics(activeGrid);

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
    const outW = Math.max(48, Math.ceil(targetOutW / activeDpr));
    const outH = Math.max(48, Math.ceil(targetOutH / activeDpr));
    const pOutW = Math.round(outW * activeDpr);
    const pOutH = Math.round(outH * activeDpr);
    cellW = pOutW / activeGrid.gridCols;
    cellH = pOutH / activeGrid.gridRows;
    renderer.setSize(outW, outH, false);
    const nextRtW = Math.max(48, Math.min(nw, isSoftwareGl ? 720 : nw));
    const nextRtH = Math.max(48, Math.min(nh, isSoftwareGl ? 450 : nh));
    renderTarget.setSize(nextRtW, nextRtH);
    matAuxTarget.setSize(nextRtW, nextRtH);
    _hasRenderedAuxOnce = false;
    renderer.shadowMap.needsUpdate = true;
    postMat.uniforms.uResolution.value.set(pOutW, pOutH);
    postMat.uniforms.uCellSize.value.set(cellW, cellH);
    logGridMetrics(activeGrid);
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

  function render(scene, camera, renderOpts = null) {
    if (disposed || contextLost || !scene || !camera) return null;
    if (renderOpts) {
      if (renderOpts.cellW && renderOpts.cellH) {
        if (postMat.uniforms.uCellSize.value.x !== renderOpts.cellW || postMat.uniforms.uCellSize.value.y !== renderOpts.cellH) {
          postMat.uniforms.uCellSize.value.set(renderOpts.cellW, renderOpts.cellH);
        }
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

    if (activeMode === 'LIT_3D_PBR') {
      renderer.setRenderTarget(null);
      renderer.render(scene, camera);
      return canvas;
    }

    if (activeMode === 'NORMALS_AND_DEPTH') {
      const prevOverride = scene.overrideMaterial;
      scene.overrideMaterial = normalDebugMat;
      renderer.setRenderTarget(renderTarget);
      renderer.render(scene, camera);
      scene.overrideMaterial = prevOverride;

      depthDebugMat.uniforms.uNear.value = near;
      depthDebugMat.uniforms.uFar.value = far;
      depthDebugMat.uniforms.uIsOrtho.value = isOrtho;
      postQuad.material = depthDebugMat;
      renderer.setRenderTarget(null);
      renderer.render(postScene, postCam);
      postQuad.material = postMat;
      return canvas;
    }

    if (activeMode === 'GLYPH_ATLAS_DIAGNOSTIC') {
      atlasDebugMat.uniforms.tAtlas.value = atlas.texture;
      atlasDebugMat.uniforms.uAtlasCols.value = atlas.cols;
      atlasDebugMat.uniforms.uAtlasRows.value = atlas.rows;
      postQuad.material = atlasDebugMat;
      renderer.setRenderTarget(null);
      renderer.render(postScene, postCam);
      postQuad.material = postMat;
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
      try { renderer.compile(scene, camera); } catch (_) {}
    }

    if (!perfProbeEnabled) {
      // Pass 1A: Render authoritative Material-ID + View-Space Normal + Roughness auxiliary G-buffer (dirty-gated!)
      if (needAux) {
        _renderMaterialAuxPass(scene, camera);
        _hasRenderedAuxOnce = true;
      }

      // Pass 1B: Render real 3D Three.js scene (linear radiance + depth + cached PCFShadowMap)
      renderer.setRenderTarget(renderTarget);
      renderer.render(scene, camera);

      // Pass 2: Fullscreen GLSL Material-Aware ASCII Post-Process (15 Families -> 128-Glyph Atlas)
      postQuad.material = postMat;
      renderer.setRenderTarget(null);
      renderer.render(postScene, postCam);
      return canvas;
    }

    _drainGpuQueries();
    const nowFn = (typeof performance !== 'undefined' && performance.now) ? performance.now.bind(performance) : Date.now;

    // Pass 1A
    const t1a0 = nowFn();
    let p1aCalls = 0;
    let p1aTris = 0;
    if (needAux) {
      const q1a = _beginGpuQuery('p1a');
      _renderMaterialAuxPass(scene, camera);
      _endGpuQuery(q1a);
      p1aCalls = renderer.info.render.calls;
      p1aTris = renderer.info.render.triangles;
      _hasRenderedAuxOnce = true;
    }
    const t1a1 = nowFn();

    // Pass 1B
    const q1b = _beginGpuQuery('p1b');
    renderer.setRenderTarget(renderTarget);
    renderer.render(scene, camera);
    _endGpuQuery(q1b);
    const t1b1 = nowFn();
    const p1bCalls = renderer.info.render.calls;
    const p1bTris = renderer.info.render.triangles;

    // Pass 2
    const q2 = _beginGpuQuery('p2');
    postQuad.material = postMat;
    renderer.setRenderTarget(null);
    renderer.render(postScene, postCam);
    _endGpuQuery(q2);
    const t21 = nowFn();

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

    return canvas;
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
    isSoftwareGl,
    shadowMapSize: isSoftwareGl ? 1024 : 2048,
    canvas,
    renderer,
    get atlas() { return atlas; },
    setSize,
    setAtlasSize,
    render,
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
      canvas?.removeEventListener?.('webglcontextlost', onContextLost, false);
      canvas?.removeEventListener?.('webglcontextrestored', onContextRestored, false);
      for (let i = 0; i < _auxMatDisposables.length; i++) {
        _auxMatDisposables[i].dispose();
      }
      _auxMatDisposables.length = 0;
      postGeo.dispose();
      postMat.dispose();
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
