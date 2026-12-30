/**
 * KIZUNA / ANVIL2D — Wave 1 Offline Glyph Descriptors & Empirical Shape-Error Model
 *
 * Precomputes geometric shape descriptors offline (or once at atlas init time) for all
 * 128 strictly unique slots in the canonical 16x8 ASCII atlas (ASCII_128_GLYPH_REGISTRY)
 * and builds bounded GPU-ready lookup tables for all 15 authoritative material families
 * (MATERIAL_FAMILY_BANKS_15).
 *
 * Architectural Contracts:
 *   - ZERO descriptor generation inside the per-cell / per-frame hot loop.
 *   - Preserves all 128 atlas slots (126+ authorized glyphs), 15 material banks,
 *     and 60Hz deterministic simulation.
 *   - All error weights are explicitly tagged EMPIRICAL_TO_CALIBRATE (calibrated on
 *     locked reference scenes in Wave 3 — never claimed as universal constants).
 *   - Pure module: zero imports from /game, /forge, or /engine.
 */

import {
  ASCII_128_GLYPH_REGISTRY,
  MATERIAL_FAMILIES_15,
  MATERIAL_FAMILY_BANKS_15,
} from './webgl_ascii_shader.mjs';

export const GLYPH_BITMAP_W = 12;
export const GLYPH_BITMAP_H = 16;
export const GLYPH_DESCRIPTOR_TEX_W = 128;
export const GLYPH_DESCRIPTOR_TEX_H = 4;
export const MAX_BANK_CANDIDATES = 16;
export const FAST_BUCKET_COUNT = 4;
export const FAST_BUCKET_CANDIDATES = 8;

/**
 * Staggered 2x3 sampling disc centers (normalized [0, 1]^2) and radius,
 * inspired by publicly documented 6D sampling-circle shape vectors (Alex Harri / asciify-engine)
 * adapted to KIZUNA's 12x16 (3:4) monospace glyph cell aspect ratio.
 */
export const SUBCELL_6D_ZONES = Object.freeze([
  Object.freeze({ id: 'TL', cx: 0.28, cy: 0.20, radius: 0.24 }),
  Object.freeze({ id: 'TR', cx: 0.72, cy: 0.24, radius: 0.24 }),
  Object.freeze({ id: 'ML', cx: 0.26, cy: 0.50, radius: 0.24 }),
  Object.freeze({ id: 'MR', cx: 0.74, cy: 0.50, radius: 0.24 }),
  Object.freeze({ id: 'BL', cx: 0.28, cy: 0.76, radius: 0.24 }),
  Object.freeze({ id: 'BR', cx: 0.72, cy: 0.80, radius: 0.24 }),
]);

/**
 * Empirical initial weights for the Wave 2/3 shape-error objective.
 * EXPLICITLY MARKED EMPIRICAL_TO_CALIBRATE: NOT universal constants.
 * Wave 3 locked-scene A/B calibration will tune these per-regime weights.
 */
export const SHAPE_ERROR_WEIGHTS_INITIAL = Object.freeze({
  calibrationStatus: 'EMPIRICAL_TO_CALIBRATE_IN_WAVE_3',
  isUniversalConstant: false,
  interior: Object.freeze({
    wSubcellPattern: 1.00,
    wEdgeDirection: 0.35,
    wCoverage: 0.75,
    wMaterialMismatch: 0.90,
    wCurvatureCorner: 0.25,
    wTemporalHysteresis: 0.045,
  }),
  silhouetteOrCrease: Object.freeze({
    wSubcellPattern: 0.85,
    wEdgeDirection: 1.35,
    wCoverage: 0.30,
    wMaterialMismatch: 0.65,
    wCurvatureCorner: 0.55,
    wTemporalHysteresis: 0.035,
  }),
  materialPenalty: Object.freeze({
    primary: 0.00,
    edge: 0.04,
    accent: 0.14,
    crossBankFallback: 0.45,
  }),
});

/**
 * Compact deterministic 5x7 pixel font for printable ASCII glyphs rendered via
 * ctx.fillText in the browser atlas. Used strictly for headless Node offline
 * descriptor generation so Node builds produce accurate stroke geometry without
 * requiring a DOM Canvas2D font engine.
 */
const BITMAP_FONT_5X7 = Object.freeze({
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
  ',': ['00000', '00000', '00000', '00000', '00110', '00110', '01100'],
  '%': ['11001', '11010', '00100', '00100', '01011', '10011', '00000'],
  '~': ['00000', '01000', '10101', '00010', '00000', '00000', '00000'],
  '^': ['00100', '01010', '10001', '00000', '00000', '00000', '00000'],
  '`': ['01000', '00100', '00000', '00000', '00000', '00000', '00000'],
  '\'': ['00100', '00100', '00000', '00000', '00000', '00000', '00000'],
  '"': ['01010', '01010', '00000', '00000', '00000', '00000', '00000'],
  '!': ['00100', '00100', '00100', '00100', '00100', '00000', '00100'],
  '?': ['01110', '10001', '00010', '00100', '00100', '00000', '00100'],
  '*': ['00000', '10101', '01110', '11111', '01110', '10101', '00000'],
  '@': ['01110', '10001', '10111', '10101', '10111', '10000', '01110'],
  '$': ['00100', '01111', '10100', '01110', '00101', '11110', '00100'],
  '&': ['01100', '10010', '10100', '01000', '10101', '10010', '01101'],
  '(': ['00010', '00100', '01000', '01000', '01000', '00100', '00010'],
  ')': ['01000', '00100', '00010', '00010', '00010', '00100', '01000'],
  '{': ['00010', '00100', '00100', '01000', '00100', '00100', '00010'],
  '}': ['01000', '00100', '00100', '00010', '00100', '00100', '01000'],
  '[': ['01110', '01000', '01000', '01000', '01000', '01000', '01110'],
  ']': ['01110', '00010', '00010', '00010', '00010', '00010', '01110'],
  '<': ['00010', '00100', '01000', '10000', '01000', '00100', '00010'],
  '>': ['01000', '00100', '00010', '00001', '00010', '00100', '01000'],
  '0': ['01110', '10011', '10101', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  'a': ['00000', '00000', '01110', '00001', '01111', '10001', '01111'],
  'A': ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  'c': ['00000', '00000', '01110', '10000', '10000', '10001', '01110'],
  'C': ['01110', '10001', '10000', '10000', '10000', '10001', '01110'],
  'd': ['00001', '00001', '01101', '10011', '10001', '10001', '01111'],
  'D': ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  'E': ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  'f': ['00110', '01001', '01000', '11100', '01000', '01000', '01000'],
  'F': ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  'H': ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  'i': ['00100', '00000', '01100', '00100', '00100', '00100', '01110'],
  'I': ['01110', '00100', '00100', '00100', '00100', '00100', '01110'],
  'j': ['00010', '00000', '00110', '00010', '00010', '10010', '01100'],
  'J': ['00111', '00010', '00010', '00010', '10010', '10010', '01100'],
  'k': ['10000', '10000', '10010', '10100', '11000', '10100', '10010'],
  'K': ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  'l': ['01100', '00100', '00100', '00100', '00100', '00100', '01110'],
  'L': ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  'm': ['00000', '00000', '11010', '10101', '10101', '10101', '10101'],
  'M': ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  'n': ['00000', '00000', '10110', '11001', '10001', '10001', '10001'],
  'o': ['00000', '00000', '01110', '10001', '10001', '10001', '01110'],
  'O': ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  'r': ['00000', '00000', '10110', '11001', '10000', '10000', '10000'],
  's': ['00000', '00000', '01111', '10000', '01110', '00001', '11110'],
  'S': ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  'T': ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  'u': ['00000', '00000', '10001', '10001', '10001', '10011', '01101'],
  'U': ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  'v': ['00000', '00000', '10001', '10001', '10001', '01010', '00100'],
  'V': ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  'w': ['00000', '00000', '10001', '10101', '10101', '10101', '01010'],
  'W': ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
  'x': ['00000', '00000', '10001', '01010', '00100', '01010', '10001'],
  'X': ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  'y': ['00000', '00000', '10001', '10001', '01111', '00001', '01110'],
  'Y': ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  'z': ['00000', '00000', '11111', '00010', '00100', '01000', '11111'],
  'Z': ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
});

function _fillRect(buf, W, H, x, y, w, h, val = 1.0) {
  const x0 = Math.max(0, Math.round(x));
  const y0 = Math.max(0, Math.round(y));
  const x1 = Math.min(W, Math.round(x + w));
  const y1 = Math.min(H, Math.round(y + h));
  for (let py = y0; py < y1; py++) {
    const rowOff = py * W;
    for (let px = x0; px < x1; px++) {
      buf[rowOff + px] = val;
    }
  }
}

/**
 * Deterministic software rasterizer mirroring createAsciiGlyphAtlas() in webgl_ascii_shader.mjs
 * at exact 12x16 resolution. Used offline (and in headless Node tests) so every one of the
 * 128 slots produces its real procedural or monospace pixel footprint.
 */
export function rasterizeGlyphBitmap12x16(entry) {
  const W = GLYPH_BITMAP_W;
  const H = GLYPH_BITMAP_H;
  const buf = new Float32Array(W * H);
  const ch = entry?.glyph ?? ' ';
  const col = Number(entry?.col) || 0;
  const bankIndex = Number(entry?.bankIndex) || 0;
  const cx = W * 0.5;
  const cy = H * 0.52;
  const px1 = Math.max(1, Math.round(W * 0.26));
  const py1 = Math.max(1, Math.round(H * 0.18));

  // Columns 12..15: exact procedural directional edge glyphs matching createAsciiGlyphAtlas
  if (col >= 12) {
    const edgeKind = col - 12; // 0: V, 1: '/', 2: '\', 3: H
    const bankMod = bankIndex % 8;
    const strokeW = Math.max(1, Math.round(W * (bankMod === 2 ? 0.24 : 0.18)));
    const strokeH = Math.max(1, Math.round(H * (bankMod === 2 ? 0.20 : 0.16)));
    if (edgeKind === 0) {
      if (bankMod === 1) {
        _fillRect(buf, W, H, Math.round(W * 0.18), 0, Math.max(1, strokeW - 1), H);
        _fillRect(buf, W, H, Math.round(W * 0.62), 0, Math.max(1, strokeW - 1), H);
      } else if (bankMod === 3 || bankMod === 4 || bankMod === 7) {
        const dashStep = bankMod === 4 ? 3 : 4;
        for (let py = 0; py < H; py += dashStep) {
          const xOff = bankMod === 7 ? ((py & 4) ? 1 : -1) : 0;
          _fillRect(buf, W, H, Math.round(cx - strokeW * 0.5) + xOff, py, strokeW, Math.max(1, dashStep - 1));
        }
      } else {
        _fillRect(buf, W, H, Math.round(cx - strokeW * 0.5), 0, strokeW, H);
        if (bankMod === 5) _fillRect(buf, W, H, Math.round(cx - strokeW), Math.round(H * 0.42), strokeW * 2, strokeH);
        else if (bankMod === 6) _fillRect(buf, W, H, Math.round(cx - strokeW), 1, strokeW * 2, strokeH);
      }
    } else if (edgeKind === 1 || edgeKind === 2) {
      const steps = 6;
      const dw = Math.max(1, strokeW);
      const dh = Math.max(2, Math.ceil(H / steps));
      for (let s = 0; s < steps; s++) {
        const frac = s / (steps - 1);
        const gxPos = edgeKind === 1 ? (1 - frac) : frac;
        const jitter = (bankMod === 6 && s === 2) ? 1 : 0;
        _fillRect(buf, W, H, Math.round(gxPos * Math.max(1, W - dw)) + jitter, Math.round(frac * Math.max(1, H - dh)), dw, dh);
      }
      if (bankMod === 1 || bankMod === 5) {
        _fillRect(buf, W, H, edgeKind === 1 ? W - dw : 0, 0, dw, strokeH);
      }
    } else {
      if (bankMod === 1) {
        _fillRect(buf, W, H, 1, Math.round(H * 0.25), Math.max(2, W - 2), strokeH);
        _fillRect(buf, W, H, 1, Math.round(H * 0.62), Math.max(2, W - 2), strokeH);
      } else if (bankMod === 3 || bankMod === 4 || bankMod === 7) {
        for (let px = 0; px < W; px += 3) {
          const yOff = bankMod === 7 ? ((px & 2) ? -1 : 1) : 0;
          _fillRect(buf, W, H, px, Math.round(cy - strokeH * 0.5) + yOff, 2, strokeH);
        }
      } else {
        _fillRect(buf, W, H, 1, Math.round(cy - strokeH * 0.5), Math.max(2, W - 2), strokeH);
      }
    }
    return buf;
  }

  // Exact procedural symbols matching createAsciiGlyphAtlas (webgl_ascii_shader.mjs:1179-1328)
  if (ch === '▓' || ch === '▒' || ch === '░' || ch === '█') {
    const padX = ch === '█' ? 0 : Math.max(0, Math.floor(W * 0.08));
    const padY = ch === '█' ? 0 : Math.max(0, Math.floor(H * 0.06));
    if (ch === '█') {
      _fillRect(buf, W, H, 1, 1, Math.max(2, W - 2), Math.max(2, H - 2));
    } else {
      const step = Math.max(1, Math.floor(W * 0.25));
      for (let py = padY; py < H - padY; py += step) {
        for (let px = padX; px < W - padX; px += step) {
          const checker = (((px / step) | 0) + ((py / step) | 0));
          const fillCell = ch === '▓'
            ? (checker % 2 === 0 || py === padY)
            : (ch === '▒' ? (checker % 2 === 0) : (checker % 3 === 0));
          if (fillCell) _fillRect(buf, W, H, px, py, step, step);
        }
      }
    }
  } else if (ch === '▪') {
    const sw = Math.max(3, Math.round(W * 0.56));
    const sh = Math.max(4, Math.round(H * 0.48));
    _fillRect(buf, W, H, Math.round(cx - sw * 0.5), Math.round(cy - sh * 0.5), sw, sh);
  } else if (ch === '◇' || ch === '◈' || ch === '◊' || ch === '♦') {
    const rx = Math.max(2, Math.round(W * 0.36));
    const ry = Math.max(3, Math.round(H * 0.38));
    for (let dy = -ry; dy <= ry; dy++) {
      const span = Math.max(0, Math.round(rx * (1 - Math.abs(dy) / Math.max(1, ry))));
      if (ch === '♦') {
        _fillRect(buf, W, H, Math.round(cx - span), Math.round(cy + dy), Math.max(1, span * 2 + 1), 1);
      } else {
        _fillRect(buf, W, H, Math.round(cx - span), Math.round(cy + dy), 1, 1);
        _fillRect(buf, W, H, Math.round(cx + span), Math.round(cy + dy), 1, 1);
      }
    }
    if (ch === '◈' || ch === '◊') _fillRect(buf, W, H, Math.round(cx - 1), Math.round(cy - 1), 2, 2);
  } else if (ch === '✦' || ch === '✹') {
    const armW = Math.max(3, Math.round(W * 0.78));
    const armH = Math.max(4, Math.round(H * 0.74));
    _fillRect(buf, W, H, Math.round(cx - armW * 0.5), Math.round(cy - 1), armW, 2);
    _fillRect(buf, W, H, Math.round(cx - 1), Math.round(cy - armH * 0.5), 2, armH);
    if (ch === '✹') {
      _fillRect(buf, W, H, Math.round(cx - 2), Math.round(cy - 2), 4, 4);
      _fillRect(buf, W, H, 1, 2, 1, 1);
      _fillRect(buf, W, H, W - 2, 2, 1, 1);
      _fillRect(buf, W, H, 1, H - 3, 1, 1);
      _fillRect(buf, W, H, W - 2, H - 3, 1, 1);
    }
  } else if (ch === '♣' || ch === '♠') {
    _fillRect(buf, W, H, Math.round(cx - 1), 2, 2, Math.max(3, H - 4));
    _fillRect(buf, W, H, Math.round(cx - 3), Math.round(H * (ch === '♣' ? 0.32 : 0.42)), 6, 3);
    _fillRect(buf, W, H, Math.round(cx - 2), ch === '♣' ? 2 : Math.round(H * 0.25), 4, 2);
  } else if (ch === '≈' || ch === '∼' || ch === '∿') {
    const rowsWave = ch === '≈' ? [0.30, 0.64] : [0.48];
    for (const rf of rowsWave) {
      const wy = Math.round(H * rf);
      for (let px = 0; px < W; px++) {
        const dy = Math.round(Math.sin((px / Math.max(1, W - 1)) * Math.PI * (ch === '∿' ? 2.5 : 2.0)) * 1.4);
        _fillRect(buf, W, H, px, wy + dy, 1, 2);
      }
    }
  } else if (ch === '°') {
    _fillRect(buf, W, H, Math.round(cx - 1), 1, 3, 1);
    _fillRect(buf, W, H, Math.round(cx - 1), 4, 3, 1);
    _fillRect(buf, W, H, Math.round(cx - 2), 2, 1, 2);
    _fillRect(buf, W, H, Math.round(cx + 1), 2, 1, 2);
  } else if (ch === '◌' || ch === '○' || ch === '◎' || ch === '●' || ch === '◉' || ch === '◐') {
    const rx = Math.max(2, Math.round(W * 0.34));
    const ry = Math.max(2, Math.round(H * 0.30));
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
        if (draw) _fillRect(buf, W, H, Math.round(cx + dx), Math.round(cy + dy), 1, 1);
      }
    }
  } else if (ch === '·' || ch === '.') {
    const sw = Math.max(2, Math.round(W * 0.30));
    const sh = Math.max(2, Math.round(H * 0.22));
    const dotY = ch === '.' ? Math.round(H * 0.70) : Math.round(cy - sh * 0.5);
    _fillRect(buf, W, H, Math.round(cx - sw * 0.5), dotY, sw, sh);
  } else if (ch === ':') {
    const sw = Math.max(2, Math.round(W * 0.32));
    const sh = Math.max(2, Math.round(H * 0.22));
    _fillRect(buf, W, H, Math.round(cx - sw * 0.5), Math.round(H * 0.22), sw, sh);
    _fillRect(buf, W, H, Math.round(cx - sw * 0.5), Math.round(H * 0.62), sw, sh);
  } else if (ch === ';') {
    const sw = Math.max(2, Math.round(W * 0.32));
    const sh = Math.max(2, Math.round(H * 0.20));
    _fillRect(buf, W, H, Math.round(cx - sw * 0.5), Math.round(H * 0.20), sw, sh);
    _fillRect(buf, W, H, Math.round(cx - sw * 0.5), Math.round(H * 0.56), sw, sh);
    _fillRect(buf, W, H, Math.round(cx - sw * 0.8), Math.round(H * 0.72), sw, sh);
  } else if (ch === '+') {
    const armW = Math.max(2, Math.round(W * 0.72));
    const armH = Math.max(2, Math.round(H * 0.62));
    _fillRect(buf, W, H, Math.round(cx - armW * 0.5), Math.round(cy - py1 * 0.5), armW, py1);
    _fillRect(buf, W, H, Math.round(cx - px1 * 0.5), Math.round(cy - armH * 0.5), px1, armH);
  } else if (ch === '=' || ch === '═') {
    const bw = Math.max(3, W - 2);
    _fillRect(buf, W, H, 1, Math.round(H * 0.24), bw, py1);
    _fillRect(buf, W, H, 1, Math.round(H * 0.60), bw, py1);
  } else if (ch === '#') {
    const bw = Math.max(3, W - 1);
    const bh = Math.max(4, H - 1);
    _fillRect(buf, W, H, Math.round(W * 0.22), 1, px1, bh);
    _fillRect(buf, W, H, Math.round(W * 0.62), 1, px1, bh);
    _fillRect(buf, W, H, 0, Math.round(H * 0.26), bw, py1);
    _fillRect(buf, W, H, 0, Math.round(H * 0.60), bw, py1);
  } else if (ch === '-' || ch === '─') {
    const h = Math.max(2, Math.round(H * 0.22));
    _fillRect(buf, W, H, 1, Math.round(cy - h * 0.5), Math.max(2, W - 2), h);
  } else if (ch === '_') {
    const h = Math.max(2, Math.round(H * 0.22));
    _fillRect(buf, W, H, 0, H - h, W, h);
  } else if (BITMAP_FONT_5X7[ch]) {
    const rows5x7 = BITMAP_FONT_5X7[ch];
    const scaleX = 2;
    const scaleY = 2;
    const ox = 1;
    const oy = 1;
    for (let gy = 0; gy < 7; gy++) {
      const rowStr = rows5x7[gy];
      for (let gx = 0; gx < 5; gx++) {
        if (rowStr[gx] === '1') {
          _fillRect(buf, W, H, ox + gx * scaleX, oy + gy * scaleY, scaleX, scaleY);
        }
      }
    }
  }
  return buf;
}

/**
 * Extracts normalized 12x16 bitmaps from a browser createAsciiGlyphAtlas() canvas once at startup.
 * Falls back transparently to rasterizeGlyphBitmap12x16() in headless Node environments.
 */
export function extractGlyphBitmapsFromAtlasCanvas(atlas = null) {
  const bitmaps = new Array(128);
  const canvas = atlas?.canvas;
  const cellW = Number(atlas?.cellW) || GLYPH_BITMAP_W;
  const cellH = Number(atlas?.cellH) || GLYPH_BITMAP_H;

  if (canvas && typeof canvas.getContext === 'function') {
    try {
      const ctx = canvas.getContext('2d');
      const img = ctx?.getImageData?.(0, 0, canvas.width, canvas.height);
      if (img && img.data && img.data.length >= canvas.width * canvas.height * 4) {
        const data = img.data;
        const imgW = canvas.width;
        for (let i = 0; i < ASCII_128_GLYPH_REGISTRY.length; i++) {
          const entry = ASCII_128_GLYPH_REGISTRY[i];
          const buf = new Float32Array(GLYPH_BITMAP_W * GLYPH_BITMAP_H);
          const ox = entry.col * cellW;
          const oy = entry.bankIndex * cellH;
          for (let py = 0; py < GLYPH_BITMAP_H; py++) {
            const sy = Math.min(cellH - 1, Math.floor(((py + 0.5) / GLYPH_BITMAP_H) * cellH));
            for (let px = 0; px < GLYPH_BITMAP_W; px++) {
              const sx = Math.min(cellW - 1, Math.floor(((px + 0.5) / GLYPH_BITMAP_W) * cellW));
              const idx = ((oy + sy) * imgW + (ox + sx)) * 4;
              buf[py * GLYPH_BITMAP_W + px] = data[idx] / 255;
            }
          }
          bitmaps[entry.slot] = buf;
        }
        return bitmaps;
      }
    } catch {
      // Fall back to deterministic offline software rasterizer
    }
  }

  for (let i = 0; i < ASCII_128_GLYPH_REGISTRY.length; i++) {
    const entry = ASCII_128_GLYPH_REGISTRY[i];
    bitmaps[entry.slot] = rasterizeGlyphBitmap12x16(entry);
  }
  return bitmaps;
}

/**
 * Computes all 8 offline geometric descriptors for a single 12x16 glyph bitmap:
 *   1. coverage
 *   2. centroid { x, y }
 *   3. subcellOccupancy (raw 6D + shape-normalized 6D)
 *   4. directionalEnergy { h, v, d1, d2 }
 *   5. strokeOrientation { angleRad, coherence, dominantAxis }
 *   6. edgeResponse
 *   7. symmetry { horizontal, vertical, rotational }
 *   8. curvatureAffinity { curveScore, cornerScore }
 */
export function computeGlyphDescriptorFromBitmap(entry, bitmap, W = GLYPH_BITMAP_W, H = GLYPH_BITMAP_H) {
  const N = W * H;
  let sumInk = 0;
  let sumX = 0;
  let sumY = 0;
  let minX = W;
  let maxX = -1;
  let minY = H;
  let maxY = -1;

  for (let y = 0; y < H; y++) {
    const ny = (y + 0.5) / H;
    const rowOff = y * W;
    for (let x = 0; x < W; x++) {
      const v = bitmap[rowOff + x];
      if (v > 0) {
        sumInk += v;
        sumX += ((x + 0.5) / W) * v;
        sumY += ny * v;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  const coverage = Math.max(0, Math.min(1, sumInk / N));
  const centroidX = sumInk > 1e-6 ? sumX / sumInk : 0.5;
  const centroidY = sumInk > 1e-6 ? sumY / sumInk : 0.5;
  const spanX = maxX >= minX ? (maxX - minX + 1) / W : 0;
  const spanY = maxY >= minY ? (maxY - minY + 1) / H : 0;
  const bboxArea = spanX * spanY;
  const bboxFillRatio = bboxArea > 1e-5 ? coverage / bboxArea : 0;
  const extentFactor = Math.max(0, Math.min(1, (Math.max(spanX, spanY) - 0.34) / 0.38));

  // 6D staggered 2x3 circular subcell occupancy
  const subcellRaw = new Float32Array(6);
  let maxZone = 0;
  for (let z = 0; z < 6; z++) {
    const zone = SUBCELL_6D_ZONES[z];
    let wSum = 0;
    let vSum = 0;
    const r2 = zone.radius * zone.radius;
    for (let y = 0; y < H; y++) {
      const dy = (y + 0.5) / H - zone.cy;
      const dy2 = dy * dy;
      const rowOff = y * W;
      for (let x = 0; x < W; x++) {
        const dx = (x + 0.5) / W - zone.cx;
        const dist2 = dx * dx + dy2;
        if (dist2 <= r2) {
          const w = 1.0 - 0.35 * (dist2 / r2);
          wSum += w;
          vSum += bitmap[rowOff + x] * w;
        }
      }
    }
    const density = wSum > 0 ? vSum / wSum : 0;
    subcellRaw[z] = density;
    if (density > maxZone) maxZone = density;
  }

  const subcellNorm = new Float32Array(6);
  const invMaxZone = maxZone > 1e-6 ? 1 / maxZone : 0;
  for (let z = 0; z < 6; z++) {
    subcellNorm[z] = subcellRaw[z] * invMaxZone;
  }

  // Structure tensor & 4-orientation stroke tangent energy (Sobel 3x3)
  let jxx = 0;
  let jyy = 0;
  let jxy = 0;
  let eH = 0;
  let eV = 0;
  let eD1 = 0; // '/' ascending tangent -> gradient along (-1, -1) / (+1, +1) -> (gx + gy)
  let eD2 = 0; // '\' descending tangent -> gradient along (+1, -1) -> (gx - gy)
  let gradSum = 0;
  let angleCos2 = 0;
  let angleSin2 = 0;
  let angleWeight = 0;

  const sample = (x, y) => {
    const cx = x < 0 ? 0 : (x >= W ? W - 1 : x);
    const cy = y < 0 ? 0 : (y >= H ? H - 1 : y);
    return bitmap[cy * W + cx];
  };

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const tl = sample(x - 1, y - 1);
      const tc = sample(x, y - 1);
      const tr = sample(x + 1, y - 1);
      const ml = sample(x - 1, y);
      const mr = sample(x + 1, y);
      const bl = sample(x - 1, y + 1);
      const bc = sample(x, y + 1);
      const br = sample(x + 1, y + 1);

      const gx = (tr + 2 * mr + br) - (tl + 2 * ml + bl);
      const gy = (bl + 2 * bc + br) - (tl + 2 * tc + tr);
      const mag = Math.hypot(gx, gy);
      if (mag > 1e-4) {
        jxx += gx * gx;
        jyy += gy * gy;
        jxy += gx * gy;
        gradSum += mag;

        // Tangent direction is perpendicular to image gradient (in y-down screen coords):
        // unit gradient g = (gx, gy)/mag -> unit tangent t = (-gy, gx)/mag.
        // Zero-crosstalk cos^4 angular wedge filter: max(0, |t . u_k|^4 - 0.25):
        //   - Pure H (0°)   -> 100% H, 0% V/D1/D2
        //   - Pure V (90°)  -> 100% V, 0% H/D1/D2
        //   - Pure '/' (-45° in y-down: tx*ty < 0) -> 100% D1, 0% H/V/D2
        //   - Pure '\' (+45° in y-down: tx*ty > 0) -> 100% D2, 0% H/V/D1
        const tx = -gy / mag;
        const ty = gx / mag;
        const cH = tx * tx;
        const cV = ty * ty;
        const pD1 = (tx - ty) * 0.70710678; // '/' in y-down coords: (+x, -y)
        const pD2 = (tx + ty) * 0.70710678; // '\' in y-down coords: (+x, +y)
        const cD1 = pD1 * pD1;
        const cD2 = pD2 * pD2;
        eH += mag * Math.max(0, cH * cH - 0.25);
        eV += mag * Math.max(0, cV * cV - 0.25);
        eD1 += mag * Math.max(0, cD1 * cD1 - 0.25);
        eD2 += mag * Math.max(0, cD2 * cD2 - 0.25);

        // Orientation dispersion for curvature/corner analysis (double-angle circular mean)
        const theta = Math.atan2(gy, gx);
        angleCos2 += Math.cos(2 * theta) * mag;
        angleSin2 += Math.sin(2 * theta) * mag;
        angleWeight += mag;
      }
    }
  }

  const dirTotal = eH + eV + eD1 + eD2 + 1e-6;
  const dirH = sumInk > 1e-6 ? eH / dirTotal : 0;
  const dirV = sumInk > 1e-6 ? eV / dirTotal : 0;
  const dirD1 = sumInk > 1e-6 ? eD1 / dirTotal : 0;
  const dirD2 = sumInk > 1e-6 ? eD2 / dirTotal : 0;

  const trace = jxx + jyy;
  const diff = jxx - jyy;
  const coherence = trace > 1e-6 ? Math.min(1, Math.hypot(diff, 2 * jxy) / trace) : 0;
  const gradAngle = 0.5 * Math.atan2(2 * jxy, diff);
  let angleRad = (gradAngle + Math.PI * 0.5) % Math.PI;
  if (angleRad < 0) angleRad += Math.PI;

  // Perimeter-weighted edge sharpness response
  const normGrad = Math.min(1, gradSum / (N * 1.45));
  const edgeResponse = sumInk > 1e-6
    ? Math.max(0, Math.min(1, normGrad * (0.45 + 0.55 * coherence) * (1.15 - Math.abs(coverage - 0.34))))
    : 0;

  // Mirror & 180° rotational symmetry
  let diffH = 0;
  let diffV = 0;
  let diffR = 0;
  for (let y = 0; y < H; y++) {
    const ry = H - 1 - y;
    for (let x = 0; x < W; x++) {
      const rx = W - 1 - x;
      const v = bitmap[y * W + x];
      diffH += Math.abs(v - bitmap[y * W + rx]);
      diffV += Math.abs(v - bitmap[ry * W + x]);
      diffR += Math.abs(v - bitmap[ry * W + rx]);
    }
  }
  const symDenom = Math.max(1e-6, 2 * sumInk);
  const hSym = sumInk > 1e-6 ? Math.max(0, Math.min(1, 1 - diffH / symDenom)) : 1;
  const vSym = sumInk > 1e-6 ? Math.max(0, Math.min(1, 1 - diffV / symDenom)) : 1;
  const rSym = sumInk > 1e-6 ? Math.max(0, Math.min(1, 1 - diffR / symDenom)) : 1;

  // Curvature & corner affinity (zero-crosstalk separation):
  // - Curved glyphs: large extent, hollow interior, diagonal tangent energy (dirD1 + dirD2) + angular spread
  // - Corner/junction glyphs: large extent, strong dual orthogonal H+V energy (min(dirH, dirV)), low diagonal leakage
  const circularR = angleWeight > 1e-6 ? Math.hypot(angleCos2, angleSin2) / angleWeight : 1;
  const angularSpread = Math.max(0, Math.min(1, 1 - circularR));
  const hollowFactor = Math.max(0, Math.min(1, (0.84 - bboxFillRatio) / 0.45));
  const diagShare = Math.min(1, (dirD1 + dirD2) * 1.85);
  const orthoPair = Math.min(1, Math.min(dirH, dirV) * 2.4);
  const orthoPurity = Math.max(0, Math.min(1, (dirH + dirV) - (dirD1 + dirD2) * 0.5));
  const asymBonus = 0.55 + 0.45 * Math.min(1, (1 - Math.min(hSym, vSym)) * 1.15 + Math.hypot(centroidX - 0.5, centroidY - 0.5) * 1.6);
  const fillNotSolid = Math.max(0, Math.min(1, 1 - Math.max(0, coverage - 0.62) * 2.5));

  const curveScore = sumInk > 1e-6
    ? Math.max(0, Math.min(1, extentFactor * hollowFactor * angularSpread * diagShare * fillNotSolid * (entry.col < 12 ? 1.0 : 0.35)))
    : 0;
  const cornerScore = sumInk > 1e-6
    ? Math.max(0, Math.min(1, extentFactor * hollowFactor * orthoPair * orthoPurity * asymBonus * fillNotSolid))
    : 0;

  let dominantAxis = 'NONE';
  if (sumInk > 1e-6) {
    if (cornerScore >= 0.42 && coherence < 0.55) dominantAxis = 'CORNER';
    else if (curveScore >= 0.35 && coherence < 0.45) dominantAxis = 'CURVE';
    else if (coherence >= 0.22 || entry.col >= 12) {
      const best = Math.max(dirH, dirV, dirD1, dirD2);
      if (best === dirV) dominantAxis = 'V';
      else if (best === dirH) dominantAxis = 'H';
      else if (best === dirD1) dominantAxis = 'DIAG_SLASH';
      else dominantAxis = 'DIAG_BACKSLASH';
    }
  }

  return Object.freeze({
    slot: entry.slot,
    glyph: entry.glyph,
    bankIndex: entry.bankIndex,
    bankId: entry.bankId,
    col: entry.col,
    role: entry.role,
    coverage,
    centroid: Object.freeze({ x: centroidX, y: centroidY }),
    subcellRaw: Object.freeze(Array.from(subcellRaw)),
    subcellOccupancy: Object.freeze(Array.from(subcellNorm)),
    directionalEnergy: Object.freeze({ h: dirH, v: dirV, d1: dirD1, d2: dirD2 }),
    strokeOrientation: Object.freeze({ angleRad, coherence, dominantAxis }),
    edgeResponse,
    symmetry: Object.freeze({ horizontal: hSym, vertical: vSym, rotational: rSym }),
    curvatureAffinity: Object.freeze({ curveScore, cornerScore }),
  });
}

function _quant8(v) {
  return Math.max(0, Math.min(255, Math.round(Math.max(0, Math.min(1, Number(v) || 0)) * 255)));
}

/**
 * Packs all 128 precomputed glyph descriptors into a 128x4 RGBA8 Uint8Array (2,048 bytes)
 * for zero-cost GPU texture sampling in Wave 2:
 *   Row 0: (subcell TL, TR, ML, MR)
 *   Row 1: (subcell BL, BR, coverage, edgeResponse)
 *   Row 2: (dirH, dirV, dirD1 '/', dirD2 '\')
 *   Row 3: (centroidX, centroidY, curveScore, cornerScore)
 */
export function packGlyphDescriptorTextureData(descriptors) {
  const W = GLYPH_DESCRIPTOR_TEX_W;
  const H = GLYPH_DESCRIPTOR_TEX_H;
  const data = new Uint8Array(W * H * 4);
  for (let i = 0; i < descriptors.length && i < W; i++) {
    const d = descriptors[i];
    const s = d.slot;
    const r0 = (0 * W + s) * 4;
    data[r0 + 0] = _quant8(d.subcellRaw[0]);
    data[r0 + 1] = _quant8(d.subcellRaw[1]);
    data[r0 + 2] = _quant8(d.subcellRaw[2]);
    data[r0 + 3] = _quant8(d.subcellRaw[3]);

    const r1 = (1 * W + s) * 4;
    data[r1 + 0] = _quant8(d.subcellRaw[4]);
    data[r1 + 1] = _quant8(d.subcellRaw[5]);
    data[r1 + 2] = _quant8(d.coverage);
    data[r1 + 3] = _quant8(d.edgeResponse);

    const r2 = (2 * W + s) * 4;
    data[r2 + 0] = _quant8(d.directionalEnergy.h);
    data[r2 + 1] = _quant8(d.directionalEnergy.v);
    data[r2 + 2] = _quant8(d.directionalEnergy.d1);
    data[r2 + 3] = _quant8(d.directionalEnergy.d2);

    const r3 = (3 * W + s) * 4;
    data[r3 + 0] = _quant8(d.centroid.x);
    data[r3 + 1] = _quant8(d.centroid.y);
    data[r3 + 2] = _quant8(d.curvatureAffinity.curveScore);
    data[r3 + 3] = _quant8(d.curvatureAffinity.cornerScore);
  }
  return { width: W, height: H, byteLength: data.byteLength, data };
}

/**
 * Builds bounded GPU candidate LUTs for all 15 authoritative material families:
 *   1. Bounded 16-candidate bank table (16x15 RGBA8 = 960 bytes):
 *      - All 4 directional edge slots first (indices 0..3)
 *      - Up to 12 coverage-stratified native primary/accent slots (indices 4..15)
 *   2. Fast luminance-quartile 8-candidate table (32x15 RGBA8 = 1,920 bytes):
 *      - 4 luminance quartiles x 8 candidates (4 best coverage-band interior + 4 directional edges)
 *        for ultra-fast bounded O(8) GPU inner loops.
 */
export function buildMaterialCandidateLuts(descriptors) {
  const bySlot = new Map(descriptors.map((d) => [d.slot, d]));
  const numBanks = MATERIAL_FAMILY_BANKS_15.length; // 15

  const bankCandidates = new Array(numBanks);
  const fullData = new Uint8Array(MAX_BANK_CANDIDATES * numBanks * 4);
  const fastData = new Uint8Array(FAST_BUCKET_COUNT * FAST_BUCKET_CANDIDATES * numBanks * 4);

  for (let m = 0; m < numBanks; m++) {
    const bank = MATERIAL_FAMILY_BANKS_15[m];
    const seen = new Set();
    const list = [];

    // 1) Reserve indices 0..3 for the material's 4 canonical directional edge glyphs
    for (let i = 0; i < bank.edgeSlots.length; i++) {
      const s = bank.edgeSlots[i];
      if (!seen.has(s.slot)) {
        seen.add(s.slot);
        list.push({ ...s, roleKind: 'edge', materialPenalty: SHAPE_ERROR_WEIGHTS_INITIAL.materialPenalty.edge });
      }
    }

    // 2) Add native primary glyphs sorted by measured coverage so stratification spans full dynamic range
    const primaryRanked = bank.primarySlots
      .filter((s) => !seen.has(s.slot))
      .map((s) => ({ ...s, cov: bySlot.get(s.slot)?.coverage ?? 0 }))
      .sort((a, b) => a.cov - b.cov);

    const interiorSlots = [];
    for (let i = 0; i < primaryRanked.length; i++) {
      const s = primaryRanked[i];
      if (!seen.has(s.slot)) {
        seen.add(s.slot);
        interiorSlots.push({
          glyph: s.glyph,
          col: s.col,
          row: s.row,
          slot: s.slot,
          roleKind: 'primary',
          materialPenalty: SHAPE_ERROR_WEIGHTS_INITIAL.materialPenalty.primary,
          cov: s.cov,
        });
      }
    }

    // 3) Include bank accents if space remains within MAX_BANK_CANDIDATES (16)
    for (let i = 0; i < bank.accentSlots.length; i++) {
      const s = bank.accentSlots[i];
      if (!seen.has(s.slot)) {
        seen.add(s.slot);
        interiorSlots.push({
          ...s,
          roleKind: 'accent',
          materialPenalty: SHAPE_ERROR_WEIGHTS_INITIAL.materialPenalty.accent,
          cov: bySlot.get(s.slot)?.coverage ?? 0,
        });
      }
    }

    // Select up to 12 coverage-stratified interior slots (preserving extremes + full ramp)
    const maxInterior = MAX_BANK_CANDIDATES - list.length;
    if (interiorSlots.length <= maxInterior) {
      for (const s of interiorSlots) list.push(s);
    } else {
      for (let k = 0; k < maxInterior; k++) {
        const pickIdx = Math.round((k / Math.max(1, maxInterior - 1)) * (interiorSlots.length - 1));
        list.push(interiorSlots[pickIdx]);
      }
    }

    // Pad safely (never happens for our 15 banks which all have 15..19 unique slots)
    while (list.length < MAX_BANK_CANDIDATES) {
      list.push(list[list.length - 1]);
    }

    bankCandidates[m] = Object.freeze({
      id: bank.id,
      family: bank.family,
      candidates: Object.freeze(list.slice(0, MAX_BANK_CANDIDATES)),
      allUniqueSlots: Object.freeze([...bank.edgeSlots, ...bank.primarySlots, ...bank.accentSlots]
        .filter((s, idx, arr) => arr.findIndex((x) => x.slot === s.slot) === idx)),
    });

    // Pack 16x15 RGBA8 LUT: R=col, G=row, B=slot, A=penalty*255
    for (let k = 0; k < MAX_BANK_CANDIDATES; k++) {
      const c = list[k];
      const off = (m * MAX_BANK_CANDIDATES + k) * 4;
      fullData[off + 0] = c.col;
      fullData[off + 1] = c.row;
      fullData[off + 2] = c.slot;
      fullData[off + 3] = _quant8(c.materialPenalty);
    }

    // Pack 32x15 RGBA8 fast quartile LUT: 4 luminance bands x 8 candidates (4 local-coverage + 4 edges)
    const interiorOnly = list.slice(4);
    const edgesOnly = list.slice(0, 4);
    for (let b = 0; b < FAST_BUCKET_COUNT; b++) {
      const targetCov = (b + 0.5) / FAST_BUCKET_COUNT;
      const closestInterior = interiorOnly
        .slice()
        .sort((a, z) => Math.abs((bySlot.get(a.slot)?.coverage ?? 0) - targetCov) - Math.abs((bySlot.get(z.slot)?.coverage ?? 0) - targetCov))
        .slice(0, 4);
      const bucketList = [...closestInterior, ...edgesOnly];
      for (let k = 0; k < FAST_BUCKET_CANDIDATES; k++) {
        const c = bucketList[k];
        const colIdx = b * FAST_BUCKET_CANDIDATES + k;
        const off = (m * (FAST_BUCKET_COUNT * FAST_BUCKET_CANDIDATES) + colIdx) * 4;
        fastData[off + 0] = c.col;
        fastData[off + 1] = c.row;
        fastData[off + 2] = c.slot;
        fastData[off + 3] = _quant8(c.materialPenalty);
      }
    }
  }

  return Object.freeze({
    bankCandidates: Object.freeze(bankCandidates),
    fullLut: Object.freeze({
      width: MAX_BANK_CANDIDATES,
      height: numBanks,
      byteLength: fullData.byteLength,
      data: fullData,
    }),
    fastBucketLut: Object.freeze({
      width: FAST_BUCKET_COUNT * FAST_BUCKET_CANDIDATES,
      height: numBanks,
      byteLength: fastData.byteLength,
      data: fastData,
    }),
  });
}

/**
 * Evaluates the empirical weighted shape-error objective E(cell, glyph):
 *
 *   E = wSubcell  * mean_z((cellSubcell[z] - glyphSubcell[z])^2)
 *     + wEdgeDir  * edgeStrength * (1 - dot(cellDir4, glyphDir4) / (|cellDir4|*|glyphDir4| + eps))
 *     + wCoverage * (cellCoverage - glyph.coverage)^2
 *     + wMaterial * materialPenalty
 *     + wCurve    * (cellCurve * (1 - glyph.curveScore) + cellCorner * (1 - glyph.cornerScore))
 *     - (glyph.slot === prevSlot ? wTemporalHysteresis : 0)
 *
 * Lower error = better geometric + material reconstruction match.
 */
export function evaluateGlyphShapeError(cellFeatures, glyphDesc, opts = {}) {
  const isEdgeRegime = Boolean(cellFeatures.edgeStrength >= 0.45 || opts.forceEdgeRegime);
  const weights = opts.weights || (isEdgeRegime
    ? SHAPE_ERROR_WEIGHTS_INITIAL.silhouetteOrCrease
    : SHAPE_ERROR_WEIGHTS_INITIAL.interior);

  // 1) 6D subcell pattern squared error
  const cSub = cellFeatures.subcell || [0, 0, 0, 0, 0, 0];
  const gSub = glyphDesc.subcellRaw;
  let subErr = 0;
  for (let z = 0; z < 6; z++) {
    const d = (cSub[z] || 0) - gSub[z];
    subErr += d * d;
  }
  subErr /= 6;

  // 2) Directional edge orientation error (cosine dissimilarity on 4D tangent energy)
  const edgeStrength = Math.max(0, Math.min(1, Number(cellFeatures.edgeStrength) || 0));
  let dirErr = 0;
  if (edgeStrength > 0.02 && cellFeatures.dirEnergy) {
    const ch = cellFeatures.dirEnergy.h || 0;
    const cv = cellFeatures.dirEnergy.v || 0;
    const cd1 = cellFeatures.dirEnergy.d1 || 0;
    const cd2 = cellFeatures.dirEnergy.d2 || 0;
    const gh = glyphDesc.directionalEnergy.h;
    const gv = glyphDesc.directionalEnergy.v;
    const gd1 = glyphDesc.directionalEnergy.d1;
    const gd2 = glyphDesc.directionalEnergy.d2;
    const cNorm = Math.hypot(ch, cv, cd1, cd2);
    const gNorm = Math.hypot(gh, gv, gd1, gd2);
    const cosSim = (cNorm > 1e-5 && gNorm > 1e-5)
      ? Math.max(0, Math.min(1, (ch * gh + cv * gv + cd1 * gd1 + cd2 * gd2) / (cNorm * gNorm)))
      : 0;
    // Penalize blurry non-edge blobs when cell has a strong contour
    const sharpnessPenalty = Math.max(0, 0.55 - glyphDesc.edgeResponse);
    dirErr = edgeStrength * ((1 - cosSim) * 0.75 + sharpnessPenalty * 0.25);
  }

  // 3) Coverage error
  const targetCov = Math.max(0, Math.min(1, Number(cellFeatures.coverage) || 0));
  const covDiff = targetCov - glyphDesc.coverage;
  const covErr = covDiff * covDiff;

  // 4) Material bank penalty
  const matPenalty = Math.max(0, Number(opts.materialPenalty) || 0);

  // 5) Curvature / corner affinity error
  const cellCurve = Math.max(0, Math.min(1, Number(cellFeatures.curvature) || 0));
  const cellCorner = Math.max(0, Math.min(1, Number(cellFeatures.corner) || 0));
  const curveErr = cellCurve * (1 - glyphDesc.curvatureAffinity.curveScore)
    + cellCorner * (1 - glyphDesc.curvatureAffinity.cornerScore);

  // 6) Temporal hysteresis bonus to suppress boundary chatter under sub-pixel motion
  const hysteresis = (opts.prevSlot !== undefined && opts.prevSlot === glyphDesc.slot)
    ? weights.wTemporalHysteresis
    : 0;

  return (
    weights.wSubcellPattern * subErr +
    weights.wEdgeDirection * dirErr +
    weights.wCoverage * covErr +
    weights.wMaterialMismatch * matPenalty +
    weights.wCurvatureCorner * curveErr -
    hysteresis
  );
}

/**
 * Bounded O(K) candidate selector (K = 16 for full bank, or K = 8 for fast quartile mode)
 * matching the planned Wave 2 GPU fragment shader inner loop.
 */
export function selectBestGlyphCandidate(cellFeatures, materialFamilyId, descriptorBank, opts = {}) {
  const matId = Math.max(0, Math.min(MATERIAL_FAMILIES_15.length - 1, Number(materialFamilyId) | 0));
  const bankEntry = descriptorBank.luts.bankCandidates[matId];
  const candidates = bankEntry.candidates;
  const bySlot = descriptorBank.bySlot;

  let bestCandidate = candidates[0];
  let bestDesc = bySlot[bestCandidate.slot];
  let bestError = Infinity;

  for (let i = 0; i < candidates.length; i++) {
    const cand = candidates[i];
    const desc = bySlot[cand.slot];
    const err = evaluateGlyphShapeError(cellFeatures, desc, {
      materialPenalty: cand.materialPenalty,
      prevSlot: opts.prevSlot,
      weights: opts.weights,
      forceEdgeRegime: opts.forceEdgeRegime,
    });
    if (err < bestError) {
      bestError = err;
      bestCandidate = cand;
      bestDesc = desc;
    }
  }

  return {
    slot: bestCandidate.slot,
    glyph: bestCandidate.glyph,
    col: bestCandidate.col,
    row: bestCandidate.row,
    roleKind: bestCandidate.roleKind,
    materialFamily: MATERIAL_FAMILIES_15[matId],
    error: bestError,
    descriptor: bestDesc,
    candidatesEvaluated: candidates.length,
  };
}

let _cachedOfflineDescriptorBank = null;

/**
 * Builds (or returns memoized) offline descriptor bank for all 128 glyphs + GPU packed LUTs.
 * Executed ONCE at offline build or renderer init — NEVER inside the per-cell/per-frame hot loop.
 */
export function buildOfflineGlyphDescriptorBank(atlas = null) {
  if (!atlas && _cachedOfflineDescriptorBank) {
    return _cachedOfflineDescriptorBank;
  }
  const bitmaps = extractGlyphBitmapsFromAtlasCanvas(atlas);
  const descriptors = new Array(128);
  for (let i = 0; i < ASCII_128_GLYPH_REGISTRY.length; i++) {
    const entry = ASCII_128_GLYPH_REGISTRY[i];
    descriptors[entry.slot] = computeGlyphDescriptorFromBitmap(entry, bitmaps[entry.slot]);
  }
  const descriptorTexture = packGlyphDescriptorTextureData(descriptors);
  const luts = buildMaterialCandidateLuts(descriptors);

  const bank = Object.freeze({
    version: 'WAVE1_OFFLINE_DESCRIPTORS_V1',
    glyphCount: descriptors.length,
    materialBankCount: MATERIAL_FAMILIES_15.length,
    maxCandidatesPerCell: MAX_BANK_CANDIDATES,
    weightsMeta: SHAPE_ERROR_WEIGHTS_INITIAL,
    descriptors: Object.freeze(descriptors),
    bySlot: Object.freeze(descriptors),
    descriptorTexture: Object.freeze(descriptorTexture),
    luts,
  });

  if (!atlas) _cachedOfflineDescriptorBank = bank;
  return bank;
}
