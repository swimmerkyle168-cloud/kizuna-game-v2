#!/usr/bin/env node
/**
 * Converts the high-resolution dark-fantasy painted concept art of Mature Dark Sinister Isoka
 * (/src/assets/images/isoka_dark_concept_art_1796691690968.jpg) into:
 *   1. /public/assets/aistudio/isoka_dark_concept_art.png (canonical concept tile)
 *   2. /public/assets/aistudio/isoka_mature_concept.json (128x74 sculptural micro-glyph ASCII JSON)
 *
 * Uses the exact supersampled 512x444 (4x6 px per cell) Sobel-tangent + 3x3 local micro-relief
 * + sculptural tone S-curve rasterizer used for the benchmark roster sprites.
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const ROOT = process.cwd();
const SRC_JPG = path.join(ROOT, 'src/assets/images/isoka_dark_concept_art_1796691690968.jpg');
const CANON_PNG = path.join(ROOT, 'public/assets/aistudio/isoka_dark_concept_art.png');
const OUT_JSON = path.join(ROOT, 'public/assets/aistudio/isoka_mature_concept.json');

if (!fs.existsSync(SRC_JPG)) {
  throw new Error(`Missing generated concept art: ${SRC_JPG}`);
}

// 1. Copy/convert concept art to canonical PNG and trim outer black margins, then fit into 512x444
//    so crown sits at row ~3..4 and boots sit at row ~69 (matching pyre_a2690e86.json & ronin_50e93b25.json).
execFileSync('convert', [SRC_JPG, CANON_PNG]);

const W_PX = 512;
const H_PX = 444;
const COLS = 128;
const ROWS = 74;
const CW = W_PX / COLS; // 4
const CH = H_PX / ROWS; // 6

// Fit trimmed character into 400x408 centered at (256, 222) inside 512x444 (top ~row 3, bottom ~row 69)
const rawRgbBuf = execFileSync('convert', [
  SRC_JPG,
  '-fuzz', '8%',
  '-trim',
  '+repage',
  '-resize', '388x404',
  '-background', '#000000',
  '-gravity', 'center',
  '-extent', `${W_PX}x${H_PX}`,
  '-depth', '8',
  'rgb:-'
]);

if (rawRgbBuf.length !== W_PX * H_PX * 3) {
  throw new Error(`Unexpected RGB buffer size: ${rawRgbBuf.length}`);
}

function rgbToHex(r, g, b) {
  const cl = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
  return '#' + cl(r) + cl(g) + cl(b);
}

// 2. Flood-fill exterior black background from border on 512x444 pixel grid
//    so dark interior obsidian armor/pants (even lum 8..15) are NEVER mistaken for background!
const extBg = new Uint8Array(W_PX * H_PX);
const q = new Int32Array(W_PX * H_PX);
let qH = 0, qT = 0;

function isBgCandidate(pIdx) {
  const o = pIdx * 3;
  const r = rawRgbBuf[o], g = rawRgbBuf[o + 1], b = rawRgbBuf[o + 2];
  const mx = Math.max(r, g, b);
  return mx <= 24;
}

for (let x = 0; x < W_PX; x++) {
  const topIdx = x;
  const botIdx = (H_PX - 1) * W_PX + x;
  if (isBgCandidate(topIdx)) { extBg[topIdx] = 1; q[qT++] = topIdx; }
  if (isBgCandidate(botIdx)) { extBg[botIdx] = 1; q[qT++] = botIdx; }
}
for (let y = 0; y < H_PX; y++) {
  const lIdx = y * W_PX;
  const rIdx = y * W_PX + (W_PX - 1);
  if (!extBg[lIdx] && isBgCandidate(lIdx)) { extBg[lIdx] = 1; q[qT++] = lIdx; }
  if (!extBg[rIdx] && isBgCandidate(rIdx)) { extBg[rIdx] = 1; q[qT++] = rIdx; }
}

while (qH < qT) {
  const cur = q[qH++];
  const cx = cur % W_PX;
  const cy = (cur / W_PX) | 0;
  const nbrs = [
    cx > 0 ? cur - 1 : -1,
    cx + 1 < W_PX ? cur + 1 : -1,
    cy > 0 ? cur - W_PX : -1,
    cy + 1 < H_PX ? cur + W_PX : -1
  ];
  for (let i = 0; i < 4; i++) {
    const ni = nbrs[i];
    if (ni >= 0 && !extBg[ni] && isBgCandidate(ni)) {
      extBg[ni] = 1;
      q[qT++] = ni;
    }
  }
}

// Compute per-pixel luminance and Sobel gradients (gx, gy)
const pxLum = new Float32Array(W_PX * H_PX);
for (let i = 0; i < W_PX * H_PX; i++) {
  if (extBg[i]) continue;
  const o = i * 3;
  pxLum[i] = 0.2126 * rawRgbBuf[o] + 0.7152 * rawRgbBuf[o + 1] + 0.0722 * rawRgbBuf[o + 2];
}

const cellOcc = new Uint8Array(COLS * ROWS);
const cellR = new Float32Array(COLS * ROWS);
const cellG = new Float32Array(COLS * ROWS);
const cellB = new Float32Array(COLS * ROWS);
const cellLum = new Float32Array(COLS * ROWS);
const cellSat = new Float32Array(COLS * ROWS);
const cellGx = new Float32Array(COLS * ROWS);
const cellGy = new Float32Array(COLS * ROWS);
const cellCov = new Float32Array(COLS * ROWS);

for (let r = 0; r < ROWS; r++) {
  const py0 = r * CH;
  const py1 = py0 + CH;
  for (let c = 0; c < COLS; c++) {
    const px0 = c * CW;
    const px1 = px0 + CW;
    const cIdx = r * COLS + c;

    let fgHits = 0;
    let sR = 0, sG = 0, sB = 0, sGx = 0, sGy = 0;
    for (let py = py0; py < py1; py++) {
      for (let px = px0; px < px1; px++) {
        const pIdx = py * W_PX + px;
        if (extBg[pIdx]) continue;
        fgHits++;
        const o = pIdx * 3;
        sR += rawRgbBuf[o];
        sG += rawRgbBuf[o + 1];
        sB += rawRgbBuf[o + 2];

        const xL = Math.max(0, px - 1), xR = Math.min(W_PX - 1, px + 1);
        const yU = Math.max(0, py - 1), yD = Math.min(H_PX - 1, py + 1);
        const gx = pxLum[py * W_PX + xR] - pxLum[py * W_PX + xL];
        const gy = pxLum[yD * W_PX + px] - pxLum[yU * W_PX + px];
        sGx += gx;
        sGy += gy;
      }
    }

    const cov = fgHits / (CW * CH);
    cellCov[cIdx] = cov;
    if (cov >= 0.25) {
      cellOcc[cIdx] = 1;
      const aR = sR / fgHits;
      const aG = sG / fgHits;
      const aB = sB / fgHits;
      cellR[cIdx] = aR;
      cellG[cIdx] = aG;
      cellB[cIdx] = aB;
      const lum = 0.2126 * aR + 0.7152 * aG + 0.0722 * aB;
      cellLum[cIdx] = lum;
      const mx = Math.max(aR, aG, aB), mn = Math.min(aR, aG, aB);
      cellSat[cIdx] = mx > 1 ? (mx - mn) / mx : 0;
      cellGx[cIdx] = sGx / fgHits;
      cellGy[cIdx] = sGy / fgHits;
    }
  }
}

// Compute luminance rank & 3x3 local micro-relief across occupied cells
const occList = [];
for (let i = 0; i < COLS * ROWS; i++) {
  if (cellOcc[i]) occList.push(i);
}
occList.sort((a, b) => cellLum[a] - cellLum[b]);
const lumRank = new Float32Array(COLS * ROWS);
for (let k = 0; k < occList.length; k++) {
  lumRank[occList[k]] = k / Math.max(1, occList.length - 1);
}

const localRelief = new Float32Array(COLS * ROWS);
const isOuterEdge = new Uint8Array(COLS * ROWS);

for (let r = 0; r < ROWS; r++) {
  for (let c = 0; c < COLS; c++) {
    const idx = r * COLS + c;
    if (!cellOcc[idx]) continue;
    let sum = 0, cnt = 0, emptyNbr = 0;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const nr = r + dy, nc = c + dx;
        if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS || !cellOcc[nr * COLS + nc]) {
          if (Math.abs(dx) + Math.abs(dy) === 1) emptyNbr++;
        } else {
          sum += cellLum[nr * COLS + nc];
          cnt++;
        }
      }
    }
    localRelief[idx] = cellLum[idx] - (cnt > 0 ? sum / cnt : cellLum[idx]);
    if (emptyNbr > 0) isOuterEdge[idx] = 1;
  }
}

// Sculptural Glyph Selection + Contrast & Color Calibration
const DENSITY_RAMP = ['.', ':', ';', '-', '=', '+', '*', '%', '#', '@'];
const glyphs = new Array(COLS * ROWS).fill(' ');
const colors = new Array(COLS * ROWS).fill('#000000');

for (let r = 0; r < ROWS; r++) {
  for (let c = 0; c < COLS; c++) {
    const idx = r * COLS + c;
    if (!cellOcc[idx]) continue;

    const rank = lumRank[idx];
    const lum = cellLum[idx];
    const sat = cellSat[idx];
    const gx = cellGx[idx];
    const gy = cellGy[idx];
    const gMag = Math.hypot(gx, gy);
    const ld = localRelief[idx];

    // Choose directional bevel glyph on boundaries/strong folds, or sculptural density glyph inside forms
    let ch;
    if (isOuterEdge[idx] || cellCov[idx] < 0.66 || gMag > 42) {
      // Tangent angle is perpendicular to gradient (gx, gy): (-gy, gx)
      const tang = Math.atan2(-gx, gy);
      const a = ((tang % Math.PI) + Math.PI) % Math.PI; // [0, PI)
      if (a < 0.36 || a > 2.78) ch = '|';
      else if (a > 1.22 && a < 1.92) ch = rank > 0.55 ? '=' : '-';
      else if (a >= 0.36 && a <= 1.22) ch = '/';
      else ch = '\\';
    } else {
      const effectiveRank = Math.max(0, Math.min(0.999, rank * 0.78 + (ld / 65) * 0.22));
      const bi = Math.min(DENSITY_RAMP.length - 1, Math.max(1, Math.floor(effectiveRank * DENSITY_RAMP.length)));
      ch = DENSITY_RAMP[bi];
    }

    // Lift dark interior obsidian armor/trousers so they never vanish into #050814 background,
    // while keeping deep sculptural fold contrast and glowing card/eye highlights crisp
    let r0 = cellR[idx], g0 = cellG[idx], b0 = cellB[idx];
    let targetLum;
    if (rank < 0.22) {
      targetLum = 44 + (rank / 0.22) * 36; // 44 -> 80 (rich dark obsidian-violet/slate)
    } else if (rank < 0.82) {
      targetLum = 80 + ((rank - 0.22) / 0.60) * 95; // 80 -> 175 (sculpted crimson/skin/gold midtones)
    } else {
      targetLum = 175 + ((rank - 0.82) / 0.18) * 72; // 175 -> 247 (glowing cards, slit eyes, gold trim)
    }
    targetLum = Math.max(38, Math.min(252, targetLum + ld * 0.68));

    let outR, outG, outB;
    if (lum > 6) {
      const sc = targetLum / lum;
      outR = r0 * sc;
      outG = g0 * sc;
      outB = b0 * sc;
    } else {
      // Dark obsidian-violet armor shadow tint
      outR = targetLum * 0.82;
      outG = targetLum * 0.64;
      outB = targetLum * 1.15;
    }

    // Boost saturation slightly so crimson, gold, and obsidian-violet pop
    const curL = 0.2126 * outR + 0.7152 * outG + 0.0722 * outB;
    const satBoost = sat < 0.18 ? 1.16 : 1.26;
    outR = curL + (outR - curL) * satBoost;
    outG = curL + (outG - curL) * satBoost;
    outB = curL + (outB - curL) * satBoost;

    // Subtle crimson-magenta rim highlight on outer silhouette edge
    if (isOuterEdge[idx]) {
      outR = outR * 0.72 + 244 * 0.28;
      outG = outG * 0.72 + 63 * 0.28;
      outB = outB * 0.72 + 94 * 0.28;
    }

    glyphs[idx] = ch;
    colors[idx] = rgbToHex(outR, outG, outB);
  }
}

const outData = {
  w: COLS,
  h: ROWS,
  g: glyphs.join(''),
  c: colors
};

fs.writeFileSync(OUT_JSON, JSON.stringify(outData));
console.log(JSON.stringify({
  ok: true,
  sourceConceptArt: SRC_JPG,
  canonicalConceptPng: CANON_PNG,
  outputAsciiJson: OUT_JSON,
  occupiedCells: occList.length
}, null, 2));
