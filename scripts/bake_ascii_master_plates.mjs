#!/usr/bin/env node
/**
 * KIZUNA — Offline 24-bit Luminance + Sobel Edge-Oriented ASCII Master Plate Baker
 *
 * Converts the master Gothic Citadel & Opening Shot paintings into ultra-dense,
 * 1:1 painterly ASCII plates with per-cell semantic animation masks so the runtime
 * title screen & directed cinematics animate fire, portal vortex, runes, wet stone
 * reflections, and drifting clouds DIRECTLY inside ASCII cells at 60 FPS (<3ms/frame).
 *
 * Zero runtime dependencies, zero blur, zero canvas filters.
 */

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, 'src', 'assets', 'ascii_plates');

// Rich painterly density ramp (dark -> bright)
const DENSITY_RAMP = " .'`^\",:;Il!i><~+_-?][}{1)(|/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$";

const PLATES = [
  {
    id: 'title_citadel',
    src: 'src/assets/images/kizuna_title_citadel_1797772297167.jpg',
    cols: 230,
    rows: 96,
    mode: 'citadel_title',
  },
  {
    id: 'shot1_sahra',
    src: 'src/assets/images/kizuna_beat1_sahra_1797772297491.jpg',
    cols: 208,
    rows: 86,
    mode: 'opening_shot',
  },
  {
    id: 'shot2_search',
    src: 'src/assets/images/kizuna_beat2_search_1797772299010.jpg',
    cols: 208,
    rows: 86,
    mode: 'opening_shot',
  },
  {
    id: 'shot3_sinkhole',
    src: 'src/assets/images/kizuna_beat3_sinkhole_1797772299692.jpg',
    cols: 208,
    rows: 86,
    mode: 'opening_shot',
  },
  {
    id: 'shot4_arrival',
    src: 'src/assets/images/kizuna_beat4_arrival_1797772299300.jpg',
    cols: 208,
    rows: 86,
    mode: 'opening_shot',
  },
];

function decodeRgb(imgPath, cols, rows) {
  const buf = execFileSync('ffmpeg', [
    '-v', 'error',
    '-i', imgPath,
    '-vf', `scale=${cols}:${rows}:flags=lanczos`,
    '-f', 'rawvideo',
    '-pix_fmt', 'rgb24',
    '-',
  ], { maxBuffer: cols * rows * 4 + 1024 });
  if (buf.length < cols * rows * 3) {
    throw new Error(`Unexpected RGB buffer size for ${imgPath}: ${buf.length}`);
  }
  return buf;
}

function luma(r, g, b) {
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
}

function hexColor(r, g, b) {
  // 4-bit-per-channel quantization shrinks JSON size cleanly while preserving full 12-bit painterly palette
  const qr = Math.min(15, Math.round(r / 17));
  const qg = Math.min(15, Math.round(g / 17));
  const qb = Math.min(15, Math.round(b / 17));
  return qr.toString(16) + qg.toString(16) + qb.toString(16);
}

function pickEdgeGlyph(gx, gy) {
  const angle = Math.atan2(gy, gx); // -PI..PI
  const absA = Math.abs(angle);
  if (absA < 0.36 || absA > Math.PI - 0.36) return '|';
  if (absA > 1.21 && absA < 1.93) return '=';
  return (angle > 0) ? '/' : '\\';
}

function bakePlate(spec) {
  const srcAbs = path.join(ROOT, spec.src);
  if (!fs.existsSync(srcAbs)) {
    throw new Error(`Missing source painting: ${spec.src}`);
  }
  const { cols, rows, mode } = spec;
  const rgb = decodeRgb(srcAbs, cols, rows);

  // Build grayscale matrix for Sobel gradient edge detection
  const gray = new Float32Array(cols * rows);
  for (let i = 0; i < cols * rows; i++) {
    const o = i * 3;
    gray[i] = luma(rgb[o], rgb[o + 1], rgb[o + 2]);
  }

  const chars = new Array(cols * rows);
  const colorIdx = new Uint16Array(cols * rows);
  const mask = new Uint8Array(cols * rows); // 0=static, 1=fireL, 2=fireR, 3=portal, 4=rune, 5=water/wet, 6=cloud
  const paletteMap = new Map();
  const palette = [];

  const getColorIndex = (r, g, b) => {
    const key = hexColor(r, g, b);
    let idx = paletteMap.get(key);
    if (idx === undefined) {
      idx = palette.length;
      paletteMap.set(key, idx);
      palette.push('#' + key);
    }
    return idx;
  };

  // Detect true light anchor centroids directly from painting pixels
  const fireLPts = [], fireRPts = [], portalPts = [], moonPts = [];

  const rampMax = DENSITY_RAMP.length - 1;
  for (let y = 0; y < rows; y++) {
    const ny = y / rows;
    for (let x = 0; x < cols; x++) {
      const nx = x / cols;
      const i = y * cols + x;
      const o = i * 3;
      const r = rgb[o];
      const g = rgb[o + 1];
      const b = rgb[o + 2];
      const lum = gray[i];

      // Sobel 3x3 edge operator
      let gx = 0;
      let gy = 0;
      if (x > 0 && x < cols - 1 && y > 0 && y < rows - 1) {
        const tl = gray[(y - 1) * cols + (x - 1)];
        const tc = gray[(y - 1) * cols + x];
        const tr = gray[(y - 1) * cols + (x + 1)];
        const ml = gray[y * cols + (x - 1)];
        const mr = gray[y * cols + (x + 1)];
        const bl = gray[(y + 1) * cols + (x - 1)];
        const bc = gray[(y + 1) * cols + x];
        const br = gray[(y + 1) * cols + (x + 1)];
        gx = (tr + 2 * mr + br) - (tl + 2 * ml + bl);
        gy = (bl + 2 * bc + br) - (tl + 2 * tc + tr);
      }
      const mag = Math.hypot(gx, gy);

      // Contrast boost for crisp gothic chiaroscuro ASCII readability
      const boostedLum = Math.pow(Math.max(0, Math.min(1, lum * 1.16)), 0.90);
      // Quiet left framing margin ONLY on title screen so the docked menu sits in clean shadow
      const leftScrim = mode === 'citadel_title'
        ? (nx < 0.22 ? 0.14 : (nx < 0.34 ? 0.14 + ((nx - 0.22) / 0.12) * 0.86 : 1.0))
        : 1.0;

      const finalLum = boostedLum * leftScrim;

      // Semantic classification driven strictly by pixel color + spatial region
      let m = 0;
      if (mode === 'citadel_title') {
        const isWarmFire = r > 165 && g > 70 && b < 115 && (r - b) > 75;
        const isCyanGlow = b > 140 && g > 115 && r < 145 && (b - r) > 40;
        const isMoonZone = ny < 0.22 && lum > 0.56 && nx > 0.45 && nx < 0.65;
        if (isMoonZone) moonPts.push([nx, ny]);
        if (isWarmFire && ny > 0.36 && ny < 0.68 && nx > 0.36 && nx < 0.54) {
          m = 1; fireLPts.push([nx, ny]);
        } else if (isWarmFire && ny > 0.36 && ny < 0.68 && nx > 0.78 && nx < 0.94) {
          m = 2; fireRPts.push([nx, ny]);
        } else if (isCyanGlow && nx > 0.56 && nx < 0.77 && ny > 0.44 && ny < 0.88) {
          m = 3; portalPts.push([nx, ny]);
        } else if (isCyanGlow && nx > 0.50 && nx < 0.83 && ny > 0.26 && ny <= 0.48) {
          m = 4; // glowing arch runes
        } else if (ny > 0.79 && (isWarmFire || isCyanGlow || (lum > 0.20 && r > g * 1.15) || (lum > 0.20 && b > r * 1.18))) {
          m = 5; // wet cobblestone reflections
        } else if (ny < 0.38 && nx > 0.28 && lum > 0.14 && lum < 0.42 && b > r * 1.15) {
          m = 6; // subtle moonlit sky clouds
        }
      }

      if (finalLum < 0.045) {
        chars[i] = ' ';
        colorIdx[i] = 0;
        mask[i] = 0;
        continue;
      }

      // Preserve bold architectural silhouettes, buttresses, gargoyles & armillary curves with Sobel edges
      let ch;
      if (m === 1 || m === 2) {
        ch = finalLum > 0.72 ? '$' : (finalLum > 0.50 ? '#' : (finalLum > 0.34 ? '%' : '^'));
      } else if (m === 3) {
        ch = mag > 0.36 ? pickEdgeGlyph(gx, gy) : DENSITY_RAMP[Math.min(rampMax, Math.round(finalLum * rampMax))];
      } else if (mag > 0.34 && finalLum > 0.12) {
        ch = pickEdgeGlyph(gx, gy);
      } else {
        ch = DENSITY_RAMP[Math.max(1, Math.min(rampMax, Math.round(finalLum * rampMax)))];
      }

      // Rich saturated chiaroscuro tint (lift emissives slightly while keeping obsidian darks deep)
      const gain = (m === 1 || m === 2 || m === 3 || m === 4) ? 1.24 : (1.06 * (0.42 + leftScrim * 0.58));
      const cr = Math.min(255, Math.round(r * gain * (m === 0 ? (0.85 + 0.15 * leftScrim) : 1)));
      const cg = Math.min(255, Math.round(g * gain * (m === 0 ? (0.85 + 0.15 * leftScrim) : 1)));
      const cb = Math.min(255, Math.round(b * gain * (m === 0 ? (0.85 + 0.15 * leftScrim) : 1)));

      chars[i] = ch;
      colorIdx[i] = getColorIndex(cr, cg, cb);
      mask[i] = m;
    }
  }

  const centroid = (pts, fallback) => pts.length
    ? {
        x: +(pts.reduce((a, p) => a + p[0], 0) / pts.length).toFixed(4),
        y: +(pts.reduce((a, p) => a + p[1], 0) / pts.length).toFixed(4),
        minX: +Math.min(...pts.map((p) => p[0])).toFixed(4),
        maxX: +Math.max(...pts.map((p) => p[0])).toFixed(4),
        minY: +Math.min(...pts.map((p) => p[1])).toFixed(4),
        maxY: +Math.max(...pts.map((p) => p[1])).toFixed(4),
      }
    : fallback;

  // Run-length / string-pack compact rows (single string of glyphs + flat ci + flat mask arrays)
  const rowsStr = [];
  for (let y = 0; y < rows; y++) {
    rowsStr.push(chars.slice(y * cols, (y + 1) * cols).join(''));
  }

  // Only emit animated cell indices (compact fast runtime loop!)
  const animCells = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const i = y * cols + x;
      if (mask[i] !== 0) {
        animCells.push([x, y, mask[i], colorIdx[i], chars[i]]);
      }
    }
  }

  return {
    schema: 'KIZUNA_ASCII_PLATE_V1',
    id: spec.id,
    source: spec.src,
    cols,
    rows,
    palette,
    rowsStr,
    // Compact base-36 color index strings per row (2 chars per cell -> tiny JSON!)
    ciRows: Array.from({ length: rows }, (_, y) => {
      let s = '';
      for (let x = 0; x < cols; x++) {
        const idx = colorIdx[y * cols + x];
        s += idx.toString(36).padStart(2, '0');
      }
      return s;
    }),
    anchors: mode === 'citadel_title'
      ? {
          fireL: centroid(fireLPts, { x: 0.456, y: 0.56, minX: 0.43, maxX: 0.48, minY: 0.50, maxY: 0.62 }),
          fireR: centroid(fireRPts, { x: 0.857, y: 0.52, minX: 0.83, maxX: 0.89, minY: 0.45, maxY: 0.60 }),
          portal: centroid(portalPts, { x: 0.678, y: 0.66, minX: 0.62, maxX: 0.73, minY: 0.48, maxY: 0.84 }),
          moon: centroid(moonPts, { x: 0.54, y: 0.08, minX: 0.52, maxX: 0.57, minY: 0.04, maxY: 0.13 }),
        }
      : {},
    animCells,
    stats: {
      totalCells: cols * rows,
      paletteSize: palette.length,
      animatedCells: animCells.length,
      fireLCells: fireLPts.length,
      fireRCells: fireRPts.length,
      portalCells: portalPts.length,
    },
  };
}

function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const summary = [];
  for (const spec of PLATES) {
    const plate = bakePlate(spec);
    const outPath = path.join(OUT_DIR, `${spec.id}.plate.json`);
    const json = JSON.stringify(plate);
    fs.writeFileSync(outPath, json, 'utf8');
    summary.push({
      id: spec.id,
      bytes: json.length,
      kb: Number((json.length / 1024).toFixed(1)),
      ...plate.stats,
      anchors: plate.anchors,
    });
  }
  console.log(JSON.stringify(summary, null, 2));
}

main();
