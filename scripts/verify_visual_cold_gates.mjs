#!/usr/bin/env node
/**
 * KIZUNA / Anvil2D — Hard Automated Visual Cold-Test Gates (V1–V5)
 *
 * Deterministic pixel + DOM verifier powered by the container's pre-installed
 * `playwright-cli` (via `scripts/tools/run_playwright_bounded.mjs`) and pure-Node
 * PNG decoding/encoding (`node:zlib` only — zero extra npm packages).
 *
 * Exits 0 ONLY when every executed gate passes. Exits 1 on any visual/DOM failure.
 * Writes structured JSON report to `pipeline/visual_qa/last_gate_report.json`.
 * Exports 2x zoomed crops to `pipeline/visual_qa/crops/`.
 *
 * Usage:
 *   node scripts/verify_visual_cold_gates.mjs --surface=start|sandbox|studio|all
 *   node scripts/verify_visual_cold_gates.mjs --surface=start --baseline=path/to/before.png [--roi=x,y,w,h]
 *   node scripts/verify_visual_cold_gates.mjs --surface=all --out=pipeline/visual_qa/last_gate_report.json
 */

import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { runBoundedPlaywrightSession, verifySharedDevServer } from './tools/run_playwright_bounded.mjs';

const WORKSPACE_ROOT = process.cwd();
const DEFAULT_BASE_URL = 'http://127.0.0.1:3000';
const DEFAULT_REPORT_PATH = path.join(WORKSPACE_ROOT, 'pipeline/visual_qa/last_gate_report.json');
const DEFAULT_CROPS_DIR = path.join(WORKSPACE_ROOT, 'pipeline/visual_qa/crops');
const TMP_CAP_DIR = path.join(WORKSPACE_ROOT, '.playwright-cli/visual_gates');

export const GATE_THRESHOLDS = Object.freeze({
  V1_MIN_ROI_CHANGE_PCT: 0.03,
  V2_MAX_EDGE_PIXEL_SHARE: 0.15,
  V2_MAX_MASONRY_SALT_PEPPER_PCT: 0.08,
  V2_SALT_PEPPER_HIGH_LUMA: 0.85,
  V2_SALT_PEPPER_LOW_LUMA: 0.15,
  V2_STATIC_WIRE_HIGH_LUMA: 0.68,
  V2_STATIC_WIRE_LOW_LUMA: 0.40,
  V2_CONTOUR_GRAD_THRESHOLD: 0.35,
  V2_MAX_CONTOUR_MEAN_LUMA: 0.25,
  V3_MAX_ACTOR_BLEED_PCT: 0.05,
  V3_ERODE_RADIUS_PX: 2,
  V3_CLOSE_RADIUS_PX: 1,
  V3_FLOOR_CHANGE_DELTA: 24,
  V4_MAX_ARCHWAY_MEAN_LUMA: 0.22,
  V4_MAX_ARCHWAY_EDGE_DENSITY: 0.10,
  V4_ARCHWAY_GRAD_THRESHOLD: 0.16,
  V4_MIN_HAPPI_CONTRAST_DELTA: 0.25,
  V4_MAX_CORE_VFX_BURIAL_PCT: 0.10,
  V4_BURIAL_RGB_DELTA: 28,
  V5_TAB_OVERFLOW_TOL_PX: 1,
});

// ---------------------------------------------------------------------------
// Pure-Node PNG Decoder & Encoder (zero external dependencies)
// ---------------------------------------------------------------------------

const CRC32_TABLE = new Uint32Array(256);
for (let i = 0; i < 256; i++) {
  let c = i;
  for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
  CRC32_TABLE[i] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC32_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function paethPredictor(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

export function decodePngBuffer(buf) {
  const sig = [137, 80, 78, 71, 13, 10, 26, 10];
  for (let i = 0; i < 8; i++) {
    if (buf[i] !== sig[i]) throw new Error('Invalid PNG signature');
  }

  let offset = 8;
  let width = 0;
  let height = 0;
  let bitDepth = 0;
  let colorType = 0;
  let palette = null;
  let trns = null;
  const idatChunks = [];

  while (offset < buf.length) {
    const len = buf.readUInt32BE(offset);
    const type = buf.toString('ascii', offset + 4, offset + 8);
    const dataStart = offset + 8;
    const dataEnd = dataStart + len;
    if (type === 'IHDR') {
      width = buf.readUInt32BE(dataStart);
      height = buf.readUInt32BE(dataStart + 4);
      bitDepth = buf[dataStart + 8];
      colorType = buf[dataStart + 9];
      const interlace = buf[dataStart + 12];
      if (bitDepth !== 8) throw new Error(`Unsupported PNG bitDepth=${bitDepth}`);
      if (interlace !== 0) throw new Error('Interlaced PNG is not supported');
    } else if (type === 'PLTE') {
      palette = buf.subarray(dataStart, dataEnd);
    } else if (type === 'tRNS') {
      trns = buf.subarray(dataStart, dataEnd);
    } else if (type === 'IDAT') {
      idatChunks.push(buf.subarray(dataStart, dataEnd));
    } else if (type === 'IEND') {
      break;
    }
    offset = dataEnd + 4;
  }

  const channelsByType = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 };
  const bpp = channelsByType[colorType];
  if (!bpp) throw new Error(`Unsupported PNG colorType=${colorType}`);

  const inflated = zlib.inflateSync(Buffer.concat(idatChunks));
  const stride = width * bpp;
  const raw = new Uint8Array(height * stride);

  let inPos = 0;
  for (let y = 0; y < height; y++) {
    const filter = inflated[inPos++];
    const rowStart = y * stride;
    const prevStart = (y - 1) * stride;
    for (let x = 0; x < stride; x++) {
      const byte = inflated[inPos++];
      const left = x >= bpp ? raw[rowStart + x - bpp] : 0;
      const up = y > 0 ? raw[prevStart + x] : 0;
      const upLeft = (y > 0 && x >= bpp) ? raw[prevStart + x - bpp] : 0;
      let val = byte;
      if (filter === 1) val = (byte + left) & 0xff;
      else if (filter === 2) val = (byte + up) & 0xff;
      else if (filter === 3) val = (byte + ((left + up) >> 1)) & 0xff;
      else if (filter === 4) val = (byte + paethPredictor(left, up, upLeft)) & 0xff;
      raw[rowStart + x] = val;
    }
  }

  const rgba = new Uint8Array(width * height * 4);
  const pxCount = width * height;
  for (let i = 0; i < pxCount; i++) {
    const o = i * 4;
    if (colorType === 6) {
      const s = i * 4;
      rgba[o] = raw[s];
      rgba[o + 1] = raw[s + 1];
      rgba[o + 2] = raw[s + 2];
      rgba[o + 3] = raw[s + 3];
    } else if (colorType === 2) {
      const s = i * 3;
      rgba[o] = raw[s];
      rgba[o + 1] = raw[s + 1];
      rgba[o + 2] = raw[s + 2];
      rgba[o + 3] = 255;
    } else if (colorType === 0) {
      const g = raw[i];
      rgba[o] = g;
      rgba[o + 1] = g;
      rgba[o + 2] = g;
      rgba[o + 3] = 255;
    } else if (colorType === 4) {
      const s = i * 2;
      const g = raw[s];
      rgba[o] = g;
      rgba[o + 1] = g;
      rgba[o + 2] = g;
      rgba[o + 3] = raw[s + 1];
    } else if (colorType === 3) {
      const idx = raw[i];
      rgba[o] = palette[idx * 3];
      rgba[o + 1] = palette[idx * 3 + 1];
      rgba[o + 2] = palette[idx * 3 + 2];
      rgba[o + 3] = trns && idx < trns.length ? trns[idx] : 255;
    }
  }

  return { width, height, data: rgba };
}

export function readPngFile(filePath) {
  return decodePngBuffer(fs.readFileSync(filePath));
}

function pngChunk(type, dataBuf) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(dataBuf.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  const crc = crc32(Buffer.concat([typeBuf, dataBuf]));
  crcBuf.writeUInt32BE(crc, 0);
  return Buffer.concat([len, typeBuf, dataBuf, crcBuf]);
}

export function encodePngRgba(width, height, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    const rowOut = y * (stride + 1);
    raw[rowOut] = 0;
    raw.set(rgba.subarray(y * stride, y * stride + stride), rowOut + 1);
  }
  const idat = zlib.deflateSync(raw, { level: 6 });
  return Buffer.concat([sig, pngChunk('IHDR', ihdr), pngChunk('IDAT', idat), pngChunk('IEND', Buffer.alloc(0))]);
}

export function writeCrop2x(img, roi, outPath) {
  const sx = Math.max(0, Math.min(img.width - 1, Math.round(roi.x)));
  const sy = Math.max(0, Math.min(img.height - 1, Math.round(roi.y)));
  const sw = Math.max(1, Math.min(img.width - sx, Math.round(roi.w)));
  const sh = Math.max(1, Math.min(img.height - sy, Math.round(roi.h)));
  const dw = sw * 2;
  const dh = sh * 2;
  const out = new Uint8Array(dw * dh * 4);
  for (let y = 0; y < sh; y++) {
    for (let x = 0; x < sw; x++) {
      const si = ((sy + y) * img.width + (sx + x)) * 4;
      const r = img.data[si];
      const g = img.data[si + 1];
      const b = img.data[si + 2];
      const a = img.data[si + 3];
      for (let dy = 0; dy < 2; dy++) {
        for (let dx = 0; dx < 2; dx++) {
          const di = ((y * 2 + dy) * dw + (x * 2 + dx)) * 4;
          out[di] = r;
          out[di + 1] = g;
          out[di + 2] = b;
          out[di + 3] = a;
        }
      }
    }
  }
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, encodePngRgba(dw, dh, out));
  return { outPath: path.relative(WORKSPACE_ROOT, outPath), srcRoi: { x: sx, y: sy, w: sw, h: sh }, size: `${dw}x${dh}` };
}

// ---------------------------------------------------------------------------
// Pixel & Morphological Analysis Primitives
// ---------------------------------------------------------------------------

function lumaAt(img, x, y) {
  const cx = Math.max(0, Math.min(img.width - 1, x));
  const cy = Math.max(0, Math.min(img.height - 1, y));
  const o = (cy * img.width + cx) * 4;
  return (0.2126 * img.data[o] + 0.7152 * img.data[o + 1] + 0.0722 * img.data[o + 2]) / 255;
}

function rgbAt(img, x, y) {
  const cx = Math.max(0, Math.min(img.width - 1, x));
  const cy = Math.max(0, Math.min(img.height - 1, y));
  const o = (cy * img.width + cx) * 4;
  return [img.data[o], img.data[o + 1], img.data[o + 2]];
}

function clampRoi(img, roi) {
  const x = Math.max(0, Math.min(img.width - 1, Math.round(roi.x)));
  const y = Math.max(0, Math.min(img.height - 1, Math.round(roi.y)));
  const w = Math.max(1, Math.min(img.width - x, Math.round(roi.w)));
  const h = Math.max(1, Math.min(img.height - y, Math.round(roi.h)));
  return { x, y, w, h };
}

function dilateBinary(mask, w, h, radius) {
  if (radius <= 0) return new Uint8Array(mask);
  const out = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    const y0 = Math.max(0, y - radius);
    const y1 = Math.min(h - 1, y + radius);
    for (let x = 0; x < w; x++) {
      const x0 = Math.max(0, x - radius);
      const x1 = Math.min(w - 1, x + radius);
      let hit = 0;
      for (let yy = y0; yy <= y1 && !hit; yy++) {
        const row = yy * w;
        for (let xx = x0; xx <= x1; xx++) {
          if (mask[row + xx]) {
            hit = 1;
            break;
          }
        }
      }
      out[y * w + x] = hit;
    }
  }
  return out;
}

function erodeBinary(mask, w, h, radius) {
  if (radius <= 0) return new Uint8Array(mask);
  const out = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    const y0 = Math.max(0, y - radius);
    const y1 = Math.min(h - 1, y + radius);
    for (let x = 0; x < w; x++) {
      const x0 = Math.max(0, x - radius);
      const x1 = Math.min(w - 1, x + radius);
      let all = 1;
      for (let yy = y0; yy <= y1 && all; yy++) {
        const row = yy * w;
        for (let xx = x0; xx <= x1; xx++) {
          if (!mask[row + xx]) {
            all = 0;
            break;
          }
        }
      }
      out[y * w + x] = all;
    }
  }
  return out;
}

function fillInteriorHoles(closedMask, w, h) {
  const exterior = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let head = 0;
  let tail = 0;
  const push = (idx) => {
    if (!exterior[idx] && !closedMask[idx]) {
      exterior[idx] = 1;
      queue[tail++] = idx;
    }
  };
  for (let x = 0; x < w; x++) {
    push(x);
    push((h - 1) * w + x);
  }
  for (let y = 1; y < h - 1; y++) {
    push(y * w);
    push(y * w + (w - 1));
  }
  while (head < tail) {
    const idx = queue[head++];
    const x = idx % w;
    const y = (idx - x) / w;
    if (x > 0) push(idx - 1);
    if (x < w - 1) push(idx + 1);
    if (y > 0) push(idx - w);
    if (y < h - 1) push(idx + w);
  }
  const filled = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) filled[i] = exterior[i] ? 0 : 1;
  return filled;
}

function computeRoiStaticAndContourMetrics(img, rawRoi) {
  const roi = clampRoi(img, rawRoi);
  let lumaSum = 0;
  let count = 0;
  let spStrictPairs = 0;
  let spBroadPairs = 0;
  let totalPairs = 0;
  let edgePixels = 0;
  let contourPixels = 0;
  let contourLumaSum = 0;
  let brightEdgePixels = 0;
  let darkEdgePixels = 0;

  for (let y = roi.y; y < roi.y + roi.h; y++) {
    for (let x = roi.x; x < roi.x + roi.w; x++) {
      const l = lumaAt(img, x, y);
      lumaSum += l;
      count++;

      // Adjacent horizontal + vertical pairs (step 1 & step 2 to catch crisp micro-ASCII grid bars)
      for (const [dx, dy] of [[1, 0], [0, 1], [2, 0], [0, 2]]) {
        if (x + dx < roi.x + roi.w && y + dy < roi.y + roi.h) {
          const l2 = lumaAt(img, x + dx, y + dy);
          const hi = l > l2 ? l : l2;
          const lo = l < l2 ? l : l2;
          totalPairs++;
          if (hi > GATE_THRESHOLDS.V2_SALT_PEPPER_HIGH_LUMA && lo < GATE_THRESHOLDS.V2_SALT_PEPPER_LOW_LUMA) {
            spStrictPairs++;
          }
          if (hi > GATE_THRESHOLDS.V2_STATIC_WIRE_HIGH_LUMA && lo < GATE_THRESHOLDS.V2_STATIC_WIRE_LOW_LUMA) {
            spBroadPairs++;
          }
        }
      }

      // Sobel-like luminance gradient magnitude
      const gx = (lumaAt(img, x + 1, y - 1) + 2 * lumaAt(img, x + 1, y) + lumaAt(img, x + 1, y + 1)) -
        (lumaAt(img, x - 1, y - 1) + 2 * lumaAt(img, x - 1, y) + lumaAt(img, x - 1, y + 1));
      const gy = (lumaAt(img, x - 1, y + 1) + 2 * lumaAt(img, x, y + 1) + lumaAt(img, x + 1, y + 1)) -
        (lumaAt(img, x - 1, y - 1) + 2 * lumaAt(img, x, y - 1) + lumaAt(img, x + 1, y - 1));
      const grad = Math.min(1, Math.hypot(gx, gy) * 0.5);

      if (grad > GATE_THRESHOLDS.V4_ARCHWAY_GRAD_THRESHOLD) {
        edgePixels++;
      }
      if (grad > GATE_THRESHOLDS.V2_CONTOUR_GRAD_THRESHOLD) {
        contourPixels++;
        contourLumaSum += l;
        if (l > 0.5) brightEdgePixels++;
        else if (l < 0.2) darkEdgePixels++;
      }
    }
  }

  return {
    roi,
    pixelCount: count,
    meanLuma: Number((lumaSum / Math.max(1, count)).toFixed(4)),
    saltPepperRatio: Number((spStrictPairs / Math.max(1, totalPairs)).toFixed(4)),
    highContrastPairRatioBroad: Number((spBroadPairs / Math.max(1, totalPairs)).toFixed(4)),
    edgeDensity: Number((edgePixels / Math.max(1, count)).toFixed(4)),
    contourPixelCount: contourPixels,
    contourMeanLuma: Number((contourLumaSum / Math.max(1, contourPixels)).toFixed(4)),
    brightContourShare: Number((brightEdgePixels / Math.max(1, contourPixels)).toFixed(4)),
    darkContourShare: Number((darkEdgePixels / Math.max(1, contourPixels)).toFixed(4)),
  };
}

// ---------------------------------------------------------------------------
// Gate Evaluators (Pure functions — reusable in unit tests)
// ---------------------------------------------------------------------------

export function evaluateGateV1Diff(currentImg, baselineImg, roiOpt = null) {
  const roi = roiOpt
    ? clampRoi(currentImg, roiOpt)
    : { x: 0, y: 0, w: Math.min(currentImg.width, baselineImg.width), h: Math.min(currentImg.height, baselineImg.height) };
  let changed = 0;
  let total = 0;
  for (let y = roi.y; y < roi.y + roi.h; y++) {
    for (let x = roi.x; x < roi.x + roi.w; x++) {
      const [r1, g1, b1] = rgbAt(currentImg, x, y);
      const [r2, g2, b2] = rgbAt(baselineImg, x, y);
      const maxD = Math.max(Math.abs(r1 - r2), Math.abs(g1 - g2), Math.abs(b1 - b2));
      if (maxD >= 8) changed++;
      total++;
    }
  }
  const changedPct = changed / Math.max(1, total);
  const failures = [];
  if (changedPct < GATE_THRESHOLDS.V1_MIN_ROI_CHANGE_PCT) {
    failures.push(`NOOP_OR_DEAD_SHADER_PATH: ROI changed ${(changedPct * 100).toFixed(2)}% (< 3.00%)`);
  }
  return {
    gate: 'V1_NOOP_DIFF',
    status: failures.length ? 'FAIL' : 'PASS',
    failures,
    metrics: {
      roi,
      totalPixels: total,
      changedPixels: changed,
      changedPct: Number(changedPct.toFixed(4)),
    },
  };
}

export function evaluateGateV2StartScreen(img, telemetry) {
  const w = img.width;
  const h = img.height;

  // Citadel architectural ROIs calibrated for 1440x900 monumental centered facade
  const rois = {
    masonryLeft: { x: Math.round(w * 0.34), y: Math.round(h * 0.36), w: Math.round(w * 0.08), h: Math.round(h * 0.24) },
    masonryRight: { x: Math.round(w * 0.58), y: Math.round(h * 0.36), w: Math.round(w * 0.08), h: Math.round(h * 0.24) },
    roof: { x: Math.round(w * 0.37), y: Math.round(h * 0.14), w: Math.round(w * 0.26), h: Math.round(h * 0.16) },
    stairs: { x: Math.round(w * 0.40), y: Math.round(h * 0.68), w: Math.round(w * 0.20), h: Math.round(h * 0.18) },
    silhouetteBand: { x: Math.round(w * 0.26), y: Math.round(h * 0.12), w: Math.round(w * 0.48), h: Math.round(h * 0.72) },
  };

  const masonryL = computeRoiStaticAndContourMetrics(img, rois.masonryLeft);
  const masonryR = computeRoiStaticAndContourMetrics(img, rois.masonryRight);
  const roof = computeRoiStaticAndContourMetrics(img, rois.roof);
  const stairs = computeRoiStaticAndContourMetrics(img, rois.stairs);
  const silhouette = computeRoiStaticAndContourMetrics(img, rois.silhouetteBand);

  const masonrySaltPepper = Math.max(masonryL.saltPepperRatio, masonryR.saltPepperRatio);
  const masonryBroadStatic = Math.max(masonryL.highContrastPairRatioBroad, masonryR.highContrastPairRatioBroad);
  const contourMeanLuma = Math.max(silhouette.contourMeanLuma, masonryL.contourMeanLuma, masonryR.contourMeanLuma, roof.contourMeanLuma);

  // Extract edgePixelShare from shader telemetry (fallback to cols 12..15 edge glyphs in histogram)
  let edgePixelShare = null;
  let edgeShareSource = 'unavailable';
  if (telemetry && typeof telemetry.edgePixelShare === 'number') {
    edgePixelShare = telemetry.edgePixelShare;
    edgeShareSource = 'telemetry.edgePixelShare';
  } else if (telemetry && telemetry.glyphUsageHistogram && telemetry.nonSkyCellsSampled > 0) {
    let edgeCells = 0;
    for (const [k, cnt] of Object.entries(telemetry.glyphUsageHistogram)) {
      const parts = k.split(':');
      const col = Number(parts[1]);
      if (Number.isFinite(col) && col >= 12) edgeCells += Number(cnt) || 0;
    }
    edgePixelShare = edgeCells / telemetry.nonSkyCellsSampled;
    edgeShareSource = 'glyphUsageHistogram(cols>=12)';
  }

  const failures = [];
  if (edgePixelShare !== null && edgePixelShare > GATE_THRESHOLDS.V2_MAX_EDGE_PIXEL_SHARE) {
    failures.push(`EDGE_OVERFIRE: foreground edgePixelShare=${(edgePixelShare * 100).toFixed(2)}% (> 15.00%)`);
  }
  const masonryStaticMax = Math.max(masonrySaltPepper, masonryBroadStatic);
  if (masonryStaticMax > GATE_THRESHOLDS.V2_MAX_MASONRY_SALT_PEPPER_PCT) {
    failures.push(
      `CIRCUIT_BOARD_STATIC: flat masonry high-contrast static pair ratio=${(masonryStaticMax * 100).toFixed(2)}% (strict=${(masonrySaltPepper * 100).toFixed(2)}%, > 8.00%)`
    );
  }
  if (contourMeanLuma > GATE_THRESHOLDS.V2_MAX_CONTOUR_MEAN_LUMA) {
    failures.push(`INVERTED_WHITE_OUTLINE: primary depth-contour mean luminance=${contourMeanLuma.toFixed(3)} (> 0.250)`);
  }

  return {
    gate: 'V2_START_CIRCUIT_STATIC_AND_OUTLINE_POLARITY',
    status: failures.length ? 'FAIL' : 'PASS',
    failures,
    metrics: {
      edgePixelShare: edgePixelShare !== null ? Number(edgePixelShare.toFixed(4)) : null,
      edgeShareSource,
      distinctGlyphsRendered: telemetry?.distinctGlyphsRendered ?? null,
      microAsciiCellCount: telemetry?.microAsciiCellCount ?? null,
      masonrySaltPepperMax: Number(masonrySaltPepper.toFixed(4)),
      masonryBroadStaticMax: Number(masonryBroadStatic.toFixed(4)),
      contourMeanLumaMax: Number(contourMeanLuma.toFixed(4)),
      rois: {
        masonryLeft: masonryL,
        masonryRight: masonryR,
        roof,
        stairs,
        silhouetteBand: silhouette,
      },
    },
  };
}

function isGroundShadowPixel(r1, g1, b1, r2, g2, b2) {
  // Pure floor shadow on #000000 stays dark (<=24) while darkening #ff00ff proportionally (r2≈b2, g2 low)
  return (
    Math.max(r1, g1, b1) <= 24 &&
    g2 <= 18 &&
    Math.abs(r2 - b2) <= 28 &&
    r2 >= 36 &&
    b2 >= 36 &&
    r2 < 236
  );
}

/**
 * Differential opacity test on an isolated actor across two contrasting floor colors
 * (black #000000 vs magenta #ff00ff). Uses morphological closing + border flood-fill
 * to capture enclosed hollow holes inside the actor body, then erodes 2px inward from
 * the outer silhouette so limb gaps and anti-aliased fringes are excluded.
 */
export function evaluateDifferentialActorOpacity(imgBlack, imgMagenta, actorId, searchRoi = null) {
  const roi = searchRoi
    ? clampRoi(imgBlack, searchRoi)
    : { x: 0, y: 0, w: imgBlack.width, h: imgBlack.height };

  const rw = roi.w;
  const rh = roi.h;
  const fgMask = new Uint8Array(rw * rh);
  let fgCount = 0;

  // Detect true foreground actor pixels (differs from #000000 in Frame A OR from #ff00ff in Frame B),
  // excluding translucent ground cast shadow ellipses outside the body.
  for (let y = 0; y < rh; y++) {
    for (let x = 0; x < rw; x++) {
      const [r1, g1, b1] = rgbAt(imgBlack, roi.x + x, roi.y + y);
      const [r2, g2, b2] = rgbAt(imgMagenta, roi.x + x, roi.y + y);
      if (isGroundShadowPixel(r1, g1, b1, r2, g2, b2)) continue;
      const dBlack = Math.max(r1, g1, b1);
      const dMag = Math.max(Math.abs(r2 - 255), g2, Math.abs(b2 - 255));
      if (dBlack > 16 || dMag > 22) {
        fgMask[y * rw + x] = 1;
        fgCount++;
      }
    }
  }

  if (fgCount < 40) {
    return {
      actorId,
      status: 'FAIL',
      failure: `ACTOR_NOT_FOUND: only ${fgCount} foreground pixels detected for ${actorId}`,
      metrics: { fgPixels: fgCount, interiorPixels: 0, changedInteriorPixels: 0, bleedPct: null },
    };
  }

  // Tight bounding box of detected foreground pixels inside search ROI
  let minX = rw, maxX = 0, minY = rh, maxY = 0;
  for (let y = 0; y < rh; y++) {
    for (let x = 0; x < rw; x++) {
      if (fgMask[y * rw + x]) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  const pad = 8;
  const bx = Math.max(0, minX - pad);
  const by = Math.max(0, minY - pad);
  const bw = Math.min(rw - bx, maxX - minX + 1 + pad * 2);
  const bh = Math.min(rh - by, maxY - minY + 1 + pad * 2);

  const subFg = new Uint8Array(bw * bh);
  for (let y = 0; y < bh; y++) {
    for (let x = 0; x < bw; x++) {
      subFg[y * bw + x] = fgMask[(by + y) * rw + (bx + x)];
    }
  }

  // Close narrow hollow glyph gaps (radius 4px), fill enclosed body holes, erode 2px inward
  const dilated = dilateBinary(subFg, bw, bh, GATE_THRESHOLDS.V3_CLOSE_RADIUS_PX);
  const closed = erodeBinary(dilated, bw, bh, GATE_THRESHOLDS.V3_CLOSE_RADIUS_PX);
  const filledBody = fillInteriorHoles(closed, bw, bh);
  const erodedInterior = erodeBinary(filledBody, bw, bh, GATE_THRESHOLDS.V3_ERODE_RADIUS_PX);

  let interiorPixels = 0;
  let changedInteriorPixels = 0;
  let rawHolePixels = 0;
  let translucentInkPixels = 0;
  for (let y = 0; y < bh; y++) {
    for (let x = 0; x < bw; x++) {
      const idx = y * bw + x;
      if (!erodedInterior[idx]) continue;
      interiorPixels++;
      const [r1, g1, b1] = rgbAt(imgBlack, roi.x + bx + x, roi.y + by + y);
      const [r2, g2, b2] = rgbAt(imgMagenta, roi.x + bx + x, roi.y + by + y);
      const delta = Math.max(Math.abs(r1 - r2), Math.abs(g1 - g2), Math.abs(b1 - b2));
      if (delta > GATE_THRESHOLDS.V3_FLOOR_CHANGE_DELTA) {
        changedInteriorPixels++;
        if (Math.max(r1, g1, b1) <= 16) rawHolePixels++;
        else translucentInkPixels++;
      }
    }
  }

  const bleedPct = interiorPixels > 0 ? changedInteriorPixels / interiorPixels : 1;
  const failed = bleedPct > GATE_THRESHOLDS.V3_MAX_ACTOR_BLEED_PCT;
  return {
    actorId,
    status: failed ? 'FAIL' : 'PASS',
    failure: failed
      ? `ACTOR_TRANSLUCENT_BLEED: ${actorId} interior floor bleed=${(bleedPct * 100).toFixed(2)}% (> 5.00%)`
      : null,
    bbox: { x: roi.x + minX, y: roi.y + minY, w: maxX - minX + 1, h: maxY - minY + 1 },
    metrics: {
      fgPixels: fgCount,
      interiorPixels,
      changedInteriorPixels,
      rawHolePixels,
      translucentInkPixels,
      bleedPct: Number(bleedPct.toFixed(4)),
    },
  };
}

export function evaluateGateV4Archway(startArtImg) {
  const w = startArtImg.width;
  const h = startArtImg.height;
  // Tight core hero torso/cape ROI for figure luma measurement
  const happiRoi = clampRoi(startArtImg, { x: w * 0.483, y: h * 0.515, w: w * 0.034, h: h * 0.130 });
  // Full silhouette envelope (hat, outstretched left hand, raised right sword) excluded from doorway stone background stats
  const happiExcludeRoi = clampRoi(startArtImg, { x: w * 0.464, y: h * 0.495, w: w * 0.072, h: h * 0.155 });
  // U-shaped doorway recess immediately behind Happi's head and shoulders
  const archRoi = clampRoi(startArtImg, { x: w * 0.445, y: h * 0.47, w: w * 0.11, h: h * 0.18 });

  let archLumaSum = 0;
  let archCount = 0;
  let archEdgeCount = 0;
  let happiLumaSum = 0;
  let happiCount = 0;

  for (let y = archRoi.y; y < archRoi.y + archRoi.h; y++) {
    for (let x = archRoi.x; x < archRoi.x + archRoi.w; x++) {
      const insideHappiCore = x >= happiRoi.x && x < happiRoi.x + happiRoi.w && y >= happiRoi.y && y < happiRoi.y + happiRoi.h;
      const insideHappiExclude = x >= happiExcludeRoi.x && x < happiExcludeRoi.x + happiExcludeRoi.w && y >= happiExcludeRoi.y && y < happiExcludeRoi.y + happiExcludeRoi.h;
      const l = lumaAt(startArtImg, x, y);
      if (insideHappiCore) {
        happiLumaSum += l;
        happiCount++;
        continue;
      }
      if (insideHappiExclude) {
        continue;
      }
      archLumaSum += l;
      archCount++;
      const gx = lumaAt(startArtImg, x + 1, y) - lumaAt(startArtImg, x - 1, y);
      const gy = lumaAt(startArtImg, x, y + 1) - lumaAt(startArtImg, x, y - 1);
      if (Math.hypot(gx, gy) > GATE_THRESHOLDS.V4_ARCHWAY_GRAD_THRESHOLD) archEdgeCount++;
    }
  }

  const archwayMeanLuma = archLumaSum / Math.max(1, archCount);
  const archwayEdgeDensity = archEdgeCount / Math.max(1, archCount);
  const happiMeanLuma = happiLumaSum / Math.max(1, happiCount);
  const contrastDelta = Math.abs(happiMeanLuma - archwayMeanLuma);

  const failures = [];
  if (archwayMeanLuma > GATE_THRESHOLDS.V4_MAX_ARCHWAY_MEAN_LUMA) {
    failures.push(`NOISY_DOORWAY_ERASING_HAPPI: archway mean luma=${archwayMeanLuma.toFixed(3)} (> 0.220)`);
  }
  if (archwayEdgeDensity > GATE_THRESHOLDS.V4_MAX_ARCHWAY_EDGE_DENSITY) {
    failures.push(`NOISY_DOORWAY_ERASING_HAPPI: archway edge density=${(archwayEdgeDensity * 100).toFixed(2)}% (> 10.00%)`);
  }
  if (contrastDelta < GATE_THRESHOLDS.V4_MIN_HAPPI_CONTRAST_DELTA) {
    failures.push(`NOISY_DOORWAY_ERASING_HAPPI: Happi-vs-archway contrast delta=${contrastDelta.toFixed(3)} (< 0.250)`);
  }

  return {
    subcheck: 'start_archway',
    status: failures.length ? 'FAIL' : 'PASS',
    failures,
    metrics: {
      happiRoi,
      happiExcludeRoi,
      archRoi,
      archwayMeanLuma: Number(archwayMeanLuma.toFixed(4)),
      archwayEdgeDensity: Number(archwayEdgeDensity.toFixed(4)),
      happiMeanLuma: Number(happiMeanLuma.toFixed(4)),
      contrastDelta: Number(contrastDelta.toFixed(4)),
    },
  };
}

export function evaluateActorCoreBurial(imgVfxOff, imgVfxOn, actorBbox, label) {
  if (!actorBbox || actorBbox.w < 4 || actorBbox.h < 4) {
    return {
      label,
      status: 'FAIL',
      failure: `ACTOR_NOT_FOUND: missing bounding box for ${label}`,
      metrics: { corePixels: 0, obscuredPixels: 0, burialPct: null },
    };
  }
  // Core head & upper-torso band: center 44% width, top 5%..42% height (excludes wide wings & lower hover disc)
  const cx = Math.round(actorBbox.x + actorBbox.w * 0.28);
  const cy = Math.round(actorBbox.y + actorBbox.h * 0.05);
  const cw = Math.max(4, Math.round(actorBbox.w * 0.44));
  const ch = Math.max(4, Math.round(actorBbox.h * 0.37));
  const roi = clampRoi(imgVfxOff, { x: cx, y: cy, w: cw, h: ch });

  let corePixels = 0;
  let obscuredPixels = 0;
  for (let y = roi.y; y < roi.y + roi.h; y++) {
    for (let x = roi.x; x < roi.x + roi.w; x++) {
      const [r1, g1, b1] = rgbAt(imgVfxOff, x, y);
      const [r2, g2, b2] = rgbAt(imgVfxOn, x, y);
      // Only test pixels that actually belong to the actor silhouette in VFX-OFF frame
      if (Math.max(r1, g1, b1) <= 14) continue;
      corePixels++;
      const d = Math.max(Math.abs(r1 - r2), Math.abs(g1 - g2), Math.abs(b1 - b2));
      if (d > GATE_THRESHOLDS.V4_BURIAL_RGB_DELTA) obscuredPixels++;
    }
  }
  const burialPct = corePixels > 0 ? obscuredPixels / corePixels : 1;
  const failed = burialPct > GATE_THRESHOLDS.V4_MAX_CORE_VFX_BURIAL_PCT;
  return {
    label,
    status: failed ? 'FAIL' : 'PASS',
    failure: failed
      ? `VFX_OR_OVERLAY_BURIAL: ${label} core head/torso obscured ${(burialPct * 100).toFixed(2)}% (> 10.00%)`
      : null,
    coreRoi: roi,
    metrics: {
      corePixels,
      obscuredPixels,
      burialPct: Number(burialPct.toFixed(4)),
    },
  };
}

// ---------------------------------------------------------------------------
// Helpers to execute run-code JSON payloads via bounded playwright-cli
// ---------------------------------------------------------------------------

function saveDataUrlPng(dataUrl, outPath) {
  const idx = dataUrl.indexOf(',');
  const b64 = idx >= 0 ? dataUrl.slice(idx + 1) : dataUrl;
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, Buffer.from(b64, 'base64'));
}

function parseLastJsonFromStdout(stdout) {
  const lines = String(stdout || '').split('\n').map((l) => l.trim()).filter(Boolean);
  for (let i = lines.length - 1; i >= 0; i--) {
    if (lines[i].startsWith('{') && lines[i].endsWith('}')) {
      try { return JSON.parse(lines[i]); } catch {}
    }
  }
  // playwright-cli run-code prints `### Result\n"...json..."`
  const marker = stdout.indexOf('### Result');
  if (marker >= 0) {
    const after = stdout.slice(marker + 10).trim();
    const endMarker = after.indexOf('\n### ');
    const payload = (endMarker >= 0 ? after.slice(0, endMarker) : after).trim();
    try {
      const parsed = JSON.parse(payload);
      return typeof parsed === 'string' ? JSON.parse(parsed) : parsed;
    } catch {
      return null;
    }
  }
  return null;
}

// ---------------------------------------------------------------------------
// Surface Runners
// ---------------------------------------------------------------------------

async function runStartSurface(baseUrl, cropsDir, includeMenuFraming) {
  fs.mkdirSync(TMP_CAP_DIR, { recursive: true });
  const artRel = '.playwright-cli/visual_gates/start_art_1440.png';
  const menu1440Rel = '.playwright-cli/visual_gates/start_menu_1440.png';
  const menu1280Rel = '.playwright-cli/visual_gates/start_menu_1280.png';

  const targetUrl = `${baseUrl.replace(/\/$/, '')}/KIZUNA.html`;
  const startScript = `async (page) => {
    await page.route(/fonts\\.(googleapis|gstatic)\\.com/, (route) => route.abort());
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(${JSON.stringify(targetUrl)}, { waitUntil: 'domcontentloaded', timeout: 25000 });
    await page.waitForSelector('#title-scene-canvas', { timeout: 15000 });
    await page.waitForTimeout(1600);
    // Ensure MODE: CANDIDATE
    const modeBefore = await page.locator('#ctb-visual-mode').textContent().catch(() => '');
    if (modeBefore && !modeBefore.includes('CANDIDATE')) {
      await page.locator('#ctb-visual-mode').click();
      await page.waitForTimeout(450);
    }
    await page.waitForTimeout(900);

    // Measure framing at 1440x900 with Hide UI OFF
    const framing1440 = await page.evaluate(() => {
      const m = document.querySelector('.title-modal')?.getBoundingClientRect();
      const t = document.querySelector('#creator-topbar')?.getBoundingClientRect();
      return {
        viewport: { w: window.innerWidth, h: window.innerHeight },
        menuRect: m ? { left: m.left, top: m.top, right: m.right, bottom: m.bottom, w: m.width, h: m.height } : null,
        topBarRect: t ? { left: t.left, top: t.top, right: t.right, bottom: t.bottom, w: t.width, h: t.height } : null,
      };
    });
    await page.screenshot({ path: '${menu1440Rel}', animations: 'disabled', timeout: 25000 });

    // Measure framing at 1280x720 with Hide UI OFF
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.waitForTimeout(600);
    const framing1280 = await page.evaluate(() => {
      const m = document.querySelector('.title-modal')?.getBoundingClientRect();
      const t = document.querySelector('#creator-topbar')?.getBoundingClientRect();
      return {
        viewport: { w: window.innerWidth, h: window.innerHeight },
        menuRect: m ? { left: m.left, top: m.top, right: m.right, bottom: m.bottom, w: m.width, h: m.height } : null,
        topBarRect: t ? { left: t.left, top: t.top, right: t.right, bottom: t.bottom, w: t.width, h: t.height } : null,
      };
    });

    // Switch back to 1440x900 and click Hide UI for clean pixel & telemetry analysis
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.waitForTimeout(600);
    await page.evaluate(() => {
      const b = document.getElementById('btn-title-toggle-ui');
      const scr = document.getElementById('screen-title');
      if (b && scr && !scr.classList.contains('title-ui-hidden')) b.click();
    });
    await page.waitForTimeout(900);
    const telemetry = await page.evaluate(() => {
      const fn = window.__KIZUNA_SAMPLE_GLYPH_TELEMETRY__;
      if (typeof fn !== 'function') return null;
      const t = fn('active', 2);
      return t ? {
        edgePixelShare: typeof t.edgePixelShare === 'number' ? t.edgePixelShare : null,
        distinctGlyphsRendered: t.distinctGlyphsRendered,
        nonSkyCellsSampled: t.nonSkyCellsSampled,
        microAsciiCellCount: t.microAsciiCellCount,
        glyphUsageHistogram: t.glyphUsageHistogram || {},
      } : null;
    });
    await page.screenshot({ path: '${artRel}', animations: 'disabled', timeout: 25000 });
    return JSON.stringify({ ok: true, modeBefore: (modeBefore || '').trim(), framing1440, framing1280, telemetry });
  }`;

  const res = await runBoundedPlaywrightSession({
    url: 'about:blank',
    baseUrl,
    stepTimeoutMs: 75000,
    steps: [{ cmd: ['run-code', startScript], timeoutMs: 75000 }],
  });

  if (!res.ok) {
    return {
      ok: false,
      error: res.error || 'Start screen capture failed',
      rawStdout: res.results?.at(-1)?.stdout?.slice(0, 600),
    };
  }

  const payload = parseLastJsonFromStdout(res.results.at(-1)?.stdout || '');
  if (!payload || !fs.existsSync(path.join(WORKSPACE_ROOT, artRel))) {
    return { ok: false, error: 'Failed to retrieve start screen telemetry or screenshot' };
  }

  const startImg = readPngFile(path.join(WORKSPACE_ROOT, artRel));
  const v2 = evaluateGateV2StartScreen(startImg, payload.telemetry);
  const v4Arch = evaluateGateV4Archway(startImg);

  // Export mandatory 2x zoomed crops
  const crops = {
    happi_archway_2x: writeCrop2x(startImg, { x: startImg.width * 0.42, y: startImg.height * 0.44, w: startImg.width * 0.16, h: startImg.height * 0.25 }, path.join(cropsDir, 'happi_archway_2x.png')),
    citadel_masonry_2x: writeCrop2x(startImg, { x: startImg.width * 0.31, y: startImg.height * 0.32, w: startImg.width * 0.14, h: startImg.height * 0.26 }, path.join(cropsDir, 'citadel_masonry_2x.png')),
    citadel_stairs_2x: writeCrop2x(startImg, { x: startImg.width * 0.38, y: startImg.height * 0.65, w: startImg.width * 0.24, h: startImg.height * 0.22 }, path.join(cropsDir, 'citadel_stairs_2x.png')),
  };

  // Start Screen V5 framing check against the centered Citadel entrance focal bounding box
  let startFramingV5 = null;
  if (includeMenuFraming) {
    const checks = [];
    for (const [label, f] of [['1440x900', payload.framing1440], ['1280x720', payload.framing1280]]) {
      const vw = f.viewport.w;
      const vh = f.viewport.h;
      // Monumental centered Citadel entrance focal box (left tower wing through right tower wing)
      const citadelFocal = { left: vw * 0.24, right: vw * 0.76, top: vh * 0.12, bottom: vh * 0.88 };
      const mr = f.menuRect;
      const tr = f.topBarRect;
      const errs = [];
      if (!mr) {
        errs.push(`MENU_NOT_FOUND (${label})`);
      } else {
        const horizOverlap = mr.right > citadelFocal.left && mr.left < citadelFocal.right;
        const vertOverlap = mr.bottom > citadelFocal.top && mr.top < citadelFocal.bottom;
        if (horizOverlap && vertOverlap) {
          errs.push(`MENU_OVERLAPS_CITADEL (${label}): menuRect.right=${Math.round(mr.right)} > citadelFocal.left=${Math.round(citadelFocal.left)}`);
        }
        if (tr && mr.top < tr.bottom) {
          errs.push(`MENU_OVERLAPS_TOPBAR (${label}): menuRect.top=${Math.round(mr.top)} < topBarRect.bottom=${Math.round(tr.bottom)}`);
        }
      }
      checks.push({ viewport: label, status: errs.length ? 'FAIL' : 'PASS', failures: errs, menuRect: mr, topBarRect: tr, citadelFocal });
    }
    startFramingV5 = {
      status: checks.some((c) => c.status === 'FAIL') ? 'FAIL' : 'PASS',
      failures: checks.flatMap((c) => c.failures),
      checks,
    };
  }

  return {
    ok: true,
    screenshots: { startArt: artRel, startMenu1440: menu1440Rel, startMenu1280: menu1280Rel },
    crops,
    v2,
    v4Arch,
    startFramingV5,
  };
}

async function runSandboxSurface(baseUrl, cropsDir) {
  fs.mkdirSync(TMP_CAP_DIR, { recursive: true });
  const tempFiles = {
    frostBlack: path.join(TMP_CAP_DIR, 'v3_frost_black.png'),
    frostMagenta: path.join(TMP_CAP_DIR, 'v3_frost_magenta.png'),
    frostPlusSevBlack: path.join(TMP_CAP_DIR, 'v3_frost_sev_black.png'),
    frostPlusSevMagenta: path.join(TMP_CAP_DIR, 'v3_frost_sev_magenta.png'),
    roninBlack: path.join(TMP_CAP_DIR, 'v3_ronin_black.png'),
    roninMagenta: path.join(TMP_CAP_DIR, 'v3_ronin_magenta.png'),
    frostVfxOff: path.join(TMP_CAP_DIR, 'v4_frost_vfx_off.png'),
    frostVfxOn: path.join(TMP_CAP_DIR, 'v4_frost_vfx_on.png'),
  };

  const sandboxScript = `async (page) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.waitForSelector('#unifiedCanvas', { timeout: 15000 });
    await page.waitForTimeout(1600);

    const grabCanvas = async () => page.evaluate(() => {
      const c = document.getElementById('unifiedCanvas');
      return c ? c.toDataURL('image/png') : null;
    });

    const setToggle = async (id, wantActive) => page.evaluate(({ id, wantActive }) => {
      const el = document.getElementById(id);
      if (!el) return;
      const isAct = el.classList.contains('active') || /: ON$/i.test(el.textContent || '');
      if (isAct !== wantActive) el.click();
    }, { id, wantActive });

    const setFloorOverride = async (hex) => page.evaluate((hex) => {
      if (!window.__KIZUNA_ORIG_SANDBOX_3D__ && typeof window.__KIZUNA_RENDER_ARENA_3D__ === 'function') {
        window.__KIZUNA_ORIG_SANDBOX_3D__ = window.__KIZUNA_RENDER_ARENA_3D__;
      }
      if (hex === null) {
        if (window.__KIZUNA_ORIG_SANDBOX_3D__) window.__KIZUNA_RENDER_ARENA_3D__ = window.__KIZUNA_ORIG_SANDBOX_3D__;
      } else {
        window.__KIZUNA_RENDER_ARENA_3D__ = (ctx, opts) => {
          ctx.fillStyle = hex;
          ctx.fillRect(0, 0, opts.viewW || ctx.canvas.width, opts.viewH || ctx.canvas.height);
          return true;
        };
      }
      // Also force canvas redraw through timeline scrubber input event
      const r = document.getElementById('rngTimeline');
      if (r) r.dispatchEvent(new Event('input', { bubbles: true }));
    }, hex);

    const selectBossAndFrame = async (bossId, frameIdx) => {
      await page.evaluate(({ bossId, frameIdx }) => {
        const items = Array.from(document.querySelectorAll('#fixtureList .fixture-item'));
        const hit = items.find((el) => (el.dataset.bossId || el.textContent || '').toLowerCase().includes(bossId));
        if (hit) hit.click();
      }, { bossId, frameIdx });
      await page.waitForTimeout(350);
      await page.evaluate((frameIdx) => {
        const r = document.getElementById('rngTimeline');
        if (r) {
          r.value = String(frameIdx);
          r.dispatchEvent(new Event('input', { bubbles: true }));
        }
      }, frameIdx);
      await page.waitForTimeout(300);
    };

    // Pause playback and capture FROST A01 F05
    await selectBossAndFrame('frost', 5);
    // Keep default VFX + overlays ON first for V4 burial ON capture + combat 2x crop
    await setFloorOverride(null);
    await setToggle('btnEffectsToggle', true);
    await setToggle('btnGlowToggle', true);
    await setToggle('btnPlayerMarkerToggle', true);
    await setToggle('btnParityMetrics', true);
    await setToggle('btnParityGroundAnchor', true);
    await page.evaluate(() => {
      const r = document.getElementById('rngTimeline');
      if (r) r.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await page.waitForTimeout(350);
    const frostVfxOn = await grabCanvas();

    // Disable VFX + overlays for V4 OFF & V3 diagnostic opacity captures
    await setToggle('btnEffectsToggle', false);
    await setToggle('btnGlowToggle', false);
    await setToggle('btnDebugToggle', false);
    await setToggle('btnHitboxOverlayToggle', false);
    await setToggle('btnParityMetrics', false);
    await setToggle('btnParityGroundAnchor', false);
    await page.evaluate(() => {
      const r = document.getElementById('rngTimeline');
      if (r) r.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await page.waitForTimeout(250);
    const frostVfxOff = await grabCanvas();

    // V3 Frost + Sev (player ON)
    await setFloorOverride('#000000');
    await page.waitForTimeout(250);
    const frostPlusSevBlack = await grabCanvas();
    await setFloorOverride('#ff00ff');
    await page.waitForTimeout(250);
    const frostPlusSevMagenta = await grabCanvas();

    // V3 Frost isolated (player OFF)
    await setToggle('btnPlayerMarkerToggle', false);
    await setFloorOverride('#000000');
    await page.waitForTimeout(250);
    const frostBlack = await grabCanvas();
    await setFloorOverride('#ff00ff');
    await page.waitForTimeout(250);
    const frostMagenta = await grabCanvas();

    // V3 Ronin isolated benchmark (player OFF, A01 F05)
    await setFloorOverride('#000000');
    await selectBossAndFrame('ronin', 5);
    await setToggle('btnEffectsToggle', false);
    await setToggle('btnGlowToggle', false);
    await setToggle('btnDebugToggle', false);
    await setToggle('btnHitboxOverlayToggle', false);
    await setToggle('btnParityMetrics', false);
    await setToggle('btnParityGroundAnchor', false);
    await setToggle('btnPlayerMarkerToggle', false);
    await setFloorOverride('#000000');
    await page.waitForTimeout(300);
    const roninBlack = await grabCanvas();
    await setFloorOverride('#ff00ff');
    await page.waitForTimeout(300);
    const roninMagenta = await grabCanvas();

    await setFloorOverride(null);
    return JSON.stringify({
      ok: true,
      frostVfxOn,
      frostVfxOff,
      frostPlusSevBlack,
      frostPlusSevMagenta,
      frostBlack,
      frostMagenta,
      roninBlack,
      roninMagenta,
    });
  }`;

  const res = await runBoundedPlaywrightSession({
    url: `${baseUrl.replace(/\/$/, '')}/KIZUNA_CREATOR_SANDBOX.html?fixture=frost`,
    baseUrl,
    stepTimeoutMs: 60000,
    steps: [{ cmd: ['run-code', sandboxScript], timeoutMs: 60000 }],
  });

  if (!res.ok) {
    return { ok: false, error: res.error || 'Sandbox capture failed' };
  }

  const payload = parseLastJsonFromStdout(res.results.at(-1)?.stdout || '');
  if (!payload || !payload.frostBlack || !payload.roninBlack) {
    return { ok: false, error: 'Sandbox capture missing canvas frames' };
  }

  for (const [k, p] of Object.entries(tempFiles)) {
    saveDataUrlPng(payload[k], p);
  }

  const frostBlack = readPngFile(tempFiles.frostBlack);
  const frostMagenta = readPngFile(tempFiles.frostMagenta);
  const frostPlusSevBlack = readPngFile(tempFiles.frostPlusSevBlack);
  const frostPlusSevMagenta = readPngFile(tempFiles.frostPlusSevMagenta);
  const roninBlack = readPngFile(tempFiles.roninBlack);
  const roninMagenta = readPngFile(tempFiles.roninMagenta);
  const frostVfxOff = readPngFile(tempFiles.frostVfxOff);
  const frostVfxOn = readPngFile(tempFiles.frostVfxOn);

  // V3 actor differential opacity checks (Frost, Sev/Happi right side isolated by excluding Frost's region, Ronin benchmark)
  const frostV3 = evaluateDifferentialActorOpacity(frostBlack, frostMagenta, 'frost_a01_f05');
  // Derive Sev/Happi search ROI strictly outside Frost's boss bbox (right side of canvas where @ player stands)
  const sevSearchX = frostV3.bbox ? Math.min(frostBlack.width - 10, frostV3.bbox.x + frostV3.bbox.w + 24) : Math.round(frostBlack.width * 0.55);
  const sevSearchRoi = { x: sevSearchX, y: Math.round(frostBlack.height * 0.10), w: frostBlack.width - sevSearchX, h: Math.round(frostBlack.height * 0.80) };
  const sevV3 = evaluateDifferentialActorOpacity(frostPlusSevBlack, frostPlusSevMagenta, 'sev_happi_sandbox', sevSearchRoi);
  const roninV3 = evaluateDifferentialActorOpacity(roninBlack, roninMagenta, 'ronin_a01_f05_benchmark');

  const v3Failures = [frostV3, sevV3, roninV3].filter((a) => a.status === 'FAIL').map((a) => a.failure);
  const v3 = {
    gate: 'V3_DIFFERENTIAL_ACTOR_OPACITY',
    status: v3Failures.length ? 'FAIL' : 'PASS',
    failures: v3Failures,
    actors: { frost: frostV3, sev_happi: sevV3, ronin: roninV3 },
  };

  // V4 combat VFX / overlay burial (Frost & Sev core head/torso mask on VFX ON vs OFF)
  const frostBurial = evaluateActorCoreBurial(frostVfxOff, frostVfxOn, frostV3.bbox, 'frost_a01_f05');
  const sevBurial = evaluateActorCoreBurial(frostVfxOff, frostVfxOn, sevV3.bbox, 'sev_happi_sandbox');
  const v4CombatFailures = [frostBurial, sevBurial].filter((c) => c.status === 'FAIL').map((c) => c.failure);
  const v4Combat = {
    subcheck: 'combat_vfx_burial',
    status: v4CombatFailures.length ? 'FAIL' : 'PASS',
    failures: v4CombatFailures,
    actors: { frost: frostBurial, sev_happi: sevBurial },
  };

  // Export 2x zoomed combat crop framing Frost & Sev together
  let combatCropRoi = { x: Math.round(frostVfxOn.width * 0.08), y: Math.round(frostVfxOn.height * 0.12), w: Math.round(frostVfxOn.width * 0.84), h: Math.round(frostVfxOn.height * 0.78) };
  if (frostV3.bbox && sevV3.bbox) {
    const x0 = Math.max(0, Math.min(frostV3.bbox.x, sevV3.bbox.x) - 36);
    const y0 = Math.max(0, Math.min(frostV3.bbox.y, sevV3.bbox.y) - 36);
    const x1 = Math.min(frostVfxOn.width, Math.max(frostV3.bbox.x + frostV3.bbox.w, sevV3.bbox.x + sevV3.bbox.w) + 36);
    const y1 = Math.min(frostVfxOn.height, Math.max(frostV3.bbox.y + frostV3.bbox.h, sevV3.bbox.y + sevV3.bbox.h) + 36);
    combatCropRoi = { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  }
  const combatCrop = writeCrop2x(frostVfxOn, combatCropRoi, path.join(cropsDir, 'frost_sev_combat_2x.png'));

  return {
    ok: true,
    screenshots: {
      frostVfxOn: path.relative(WORKSPACE_ROOT, tempFiles.frostVfxOn),
      frostVfxOff: path.relative(WORKSPACE_ROOT, tempFiles.frostVfxOff),
    },
    crops: { frost_sev_combat_2x: combatCrop },
    v3,
    v4Combat,
  };
}

async function runStudioSurface(baseUrl) {
  const studioScript = `async (page) => {
    const results = [];
    for (const vp of [{ width: 1440, height: 900 }, { width: 1280, height: 720 }]) {
      await page.setViewportSize(vp);
      await page.waitForSelector('#kiz-btn-toggle-studio', { timeout: 15000 });
      await page.waitForTimeout(700);
      // Open ANVIL2D Studio drawer if closed
      await page.evaluate(() => {
        const drawer = document.getElementById('kiz-studio-drawer');
        const btn = document.getElementById('kiz-btn-toggle-studio');
        const isOpen = drawer && (drawer.classList.contains('is-open') || getComputedStyle(drawer).display !== 'none');
        if (!isOpen && btn) btn.click();
      });
      await page.waitForTimeout(800);

      const audit = await page.evaluate(() => {
        const vw = window.innerWidth;
        const isVis = (el) => {
          if (!el) return false;
          const s = getComputedStyle(el);
          if (s.display === 'none' || s.visibility === 'hidden' || Number(s.opacity) === 0) return false;
          const r = el.getBoundingClientRect();
          return r.width > 1 && r.height > 1;
        };

        const scope = document.getElementById('kiz-studio-drawer') || document.body;
        const clipped = [];
        const sel = 'h1, h2, h3, h4, button, [role="tab"], .kiz-cand-row, .kiz-cand-item, .kiz-tab, .kiz-group-tab, .kiz-sub-tab';
        for (const el of scope.querySelectorAll(sel)) {
          if (!isVis(el)) continue;
          const r = el.getBoundingClientRect();
          if (r.left < -0.5 || r.right > vw + 0.5) {
            clipped.push({
              tag: el.tagName.toLowerCase(),
              text: (el.textContent || '').trim().slice(0, 48),
              left: Number(r.left.toFixed(1)),
              right: Number(r.right.toFixed(1)),
              viewportW: vw,
            });
          }
        }

        const tabOverflows = [];
        for (const bar of scope.querySelectorAll('[role="tablist"], .kiz-tabs, .kiz-group-nav, .kiz-sub-nav, .kiz-nav-groups, .kiz-nav-tabs, nav')) {
          if (!isVis(bar)) continue;
          const delta = bar.scrollWidth - bar.clientWidth;
          if (delta > 1) {
            tabOverflows.push({
              id: bar.id || bar.className || 'nav',
              scrollWidth: bar.scrollWidth,
              clientWidth: bar.clientWidth,
              overflowPx: delta,
            });
          }
        }

        let saveNoteCount = 0;
        let keepCandCount = 0;
        for (const btn of scope.querySelectorAll('button')) {
          if (!isVis(btn)) continue;
          const t = (btn.textContent || '').trim().replace(/\\s+/g, ' ');
          if (/^Save Note & Sync$/i.test(t)) saveNoteCount++;
          if (/^KEEP CANDIDATE$/i.test(t)) keepCandCount++;
        }

        const docOverflowX = document.documentElement.scrollWidth - document.documentElement.clientWidth;
        return {
          viewport: { w: vw, h: window.innerHeight },
          docOverflowX,
          clippedCount: clipped.length,
          clipped: clipped.slice(0, 12),
          tabOverflows,
          saveNoteCount,
          keepCandCount,
        };
      });
      results.push(audit);
    }
    return JSON.stringify({ ok: true, results });
  }`;

  const res = await runBoundedPlaywrightSession({
    url: `${baseUrl.replace(/\/$/, '')}/KIZUNA_CREATOR_SANDBOX.html`,
    baseUrl,
    stepTimeoutMs: 45000,
    steps: [{ cmd: ['run-code', studioScript], timeoutMs: 45000 }],
  });

  if (!res.ok) {
    return { ok: false, error: res.error || 'Studio UI audit failed' };
  }

  const payload = parseLastJsonFromStdout(res.results.at(-1)?.stdout || '');
  if (!payload || !Array.isArray(payload.results)) {
    return { ok: false, error: 'Failed to parse Studio UI DOM audit' };
  }

  const failures = [];
  for (const a of payload.results) {
    const tag = `${a.viewport.w}x${a.viewport.h}`;
    if (a.clippedCount > 0) {
      failures.push(`VIEWPORT_CLIPPING (${tag}): ${a.clippedCount} visible control(s) outside [0, ${a.viewport.w}]`);
    }
    if (a.tabOverflows.length > 0) {
      failures.push(`TAB_BAR_OVERFLOW (${tag}): ${a.tabOverflows.map((o) => `${o.id} +${o.overflowPx}px`).join(', ')}`);
    }
    if (a.saveNoteCount !== 1 || a.keepCandCount !== 1) {
      failures.push(`DUPLICATE_CONTROLS (${tag}): Save Note & Sync=${a.saveNoteCount}, KEEP CANDIDATE=${a.keepCandCount}`);
    }
  }

  return {
    ok: true,
    studioAudit: {
      status: failures.length ? 'FAIL' : 'PASS',
      failures,
      viewports: payload.results,
    },
  };
}

// ---------------------------------------------------------------------------
// CLI Runner
// ---------------------------------------------------------------------------

function parseCliArgs(argv) {
  const opts = {
    surface: 'all',
    baseUrl: DEFAULT_BASE_URL,
    baseline: null,
    roi: null,
    out: DEFAULT_REPORT_PATH,
    cropsDir: DEFAULT_CROPS_DIR,
    skipServerCheck: false,
  };
  for (const arg of argv) {
    if (arg.startsWith('--surface=')) opts.surface = arg.slice(10).trim().toLowerCase();
    else if (arg.startsWith('--base-url=')) opts.baseUrl = arg.slice(11).trim();
    else if (arg.startsWith('--baseline=')) opts.baseline = arg.slice(11).trim();
    else if (arg.startsWith('--out=')) opts.out = path.resolve(WORKSPACE_ROOT, arg.slice(6).trim());
    else if (arg.startsWith('--crops-dir=')) opts.cropsDir = path.resolve(WORKSPACE_ROOT, arg.slice(12).trim());
    else if (arg === '--skip-server-check') opts.skipServerCheck = true;
    else if (arg.startsWith('--roi=')) {
      const nums = arg.slice(6).split(',').map(Number);
      if (nums.length === 4 && nums.every(Number.isFinite)) {
        opts.roi = { x: nums[0], y: nums[1], w: nums[2], h: nums[3] };
      }
    }
  }
  return opts;
}

async function main() {
  const opts = parseCliArgs(process.argv.slice(2));
  const wantStart = opts.surface === 'all' || opts.surface === 'start';
  const wantSandbox = opts.surface === 'all' || opts.surface === 'sandbox';
  const wantStudio = opts.surface === 'all' || opts.surface === 'studio';

  if (!wantStart && !wantSandbox && !wantStudio) {
    process.stderr.write(`Invalid --surface=${opts.surface}. Expected start|sandbox|studio|all.\n`);
    process.exit(1);
  }

  if (!opts.skipServerCheck) {
    const server = await verifySharedDevServer(opts.baseUrl);
    if (!server.ok) {
      process.stderr.write(`Shared dev server unreachable at ${opts.baseUrl} (status ${server.status}).\n`);
      process.exit(1);
    }
  }

  const report = {
    schemaVersion: 'ANVIL2D_VISUAL_COLD_GATES_V1',
    generatedAt: new Date().toISOString(),
    surface: opts.surface,
    baseUrl: opts.baseUrl,
    thresholds: GATE_THRESHOLDS,
    overallStatus: 'PASS',
    gates: {},
    crops: {},
    screenshots: {},
  };

  let startRes = null;
  if (wantStart) {
    startRes = await runStartSurface(opts.baseUrl, opts.cropsDir, true);
    if (!startRes.ok) {
      report.gates.V2 = { gate: 'V2_START_CIRCUIT_STATIC_AND_OUTLINE_POLARITY', status: 'FAIL', failures: [startRes.error] };
    } else {
      report.gates.V2 = startRes.v2;
      Object.assign(report.crops, startRes.crops);
      Object.assign(report.screenshots, startRes.screenshots);
    }
  }

  // V1 No-op diff gate (only enforced when --baseline is provided)
  if (opts.baseline) {
    const baselinePath = path.resolve(WORKSPACE_ROOT, opts.baseline);
    const compareTarget = startRes?.screenshots?.startArt
      ? path.join(WORKSPACE_ROOT, startRes.screenshots.startArt)
      : null;
    if (!fs.existsSync(baselinePath)) {
      report.gates.V1 = { gate: 'V1_NOOP_DIFF', status: 'FAIL', failures: [`BASELINE_NOT_FOUND: ${opts.baseline}`] };
    } else if (!compareTarget || !fs.existsSync(compareTarget)) {
      report.gates.V1 = { gate: 'V1_NOOP_DIFF', status: 'SKIPPED', failures: [], reason: 'no fresh start screenshot captured for diff' };
    } else {
      report.gates.V1 = evaluateGateV1Diff(readPngFile(compareTarget), readPngFile(baselinePath), opts.roi);
    }
  } else {
    report.gates.V1 = { gate: 'V1_NOOP_DIFF', status: 'SKIPPED', failures: [], reason: 'no --baseline supplied' };
  }

  let sandboxRes = null;
  if (wantSandbox) {
    sandboxRes = await runSandboxSurface(opts.baseUrl, opts.cropsDir);
    if (!sandboxRes.ok) {
      report.gates.V3 = { gate: 'V3_DIFFERENTIAL_ACTOR_OPACITY', status: 'FAIL', failures: [sandboxRes.error] };
    } else {
      report.gates.V3 = sandboxRes.v3;
      Object.assign(report.crops, sandboxRes.crops);
      Object.assign(report.screenshots, sandboxRes.screenshots);
    }
  }

  // V4 Figure-Ground Separation & VFX Burial
  if (wantStart || wantSandbox) {
    const subchecks = {};
    const v4Failures = [];
    if (wantStart) {
      const a = startRes?.v4Arch || { subcheck: 'start_archway', status: 'FAIL', failures: [startRes?.error || 'start capture missing'] };
      subchecks.start_archway = a;
      v4Failures.push(...(a.failures || []));
    }
    if (wantSandbox) {
      const c = sandboxRes?.v4Combat || { subcheck: 'combat_vfx_burial', status: 'FAIL', failures: [sandboxRes?.error || 'sandbox capture missing'] };
      subchecks.combat_vfx_burial = c;
      v4Failures.push(...(c.failures || []));
    }
    report.gates.V4 = {
      gate: 'V4_FIGURE_GROUND_AND_VFX_BURIAL',
      status: v4Failures.length ? 'FAIL' : 'PASS',
      failures: v4Failures,
      subchecks,
    };
  }

  // V5 Layout Clipping, Duplicate Controls & Menu Framing
  if (wantStudio || wantStart) {
    const v5Failures = [];
    const subchecks = {};
    if (wantStudio) {
      const studioRes = await runStudioSurface(opts.baseUrl);
      if (!studioRes.ok) {
        subchecks.studio_ui = { status: 'FAIL', failures: [studioRes.error] };
        v5Failures.push(studioRes.error);
      } else {
        subchecks.studio_ui = studioRes.studioAudit;
        v5Failures.push(...studioRes.studioAudit.failures);
      }
    }
    if (wantStart) {
      const framing = startRes?.startFramingV5 || { status: 'FAIL', failures: [startRes?.error || 'start framing missing'] };
      subchecks.start_menu_framing = framing;
      v5Failures.push(...framing.failures);
    }
    report.gates.V5 = {
      gate: 'V5_LAYOUT_CLIPPING_DUPLICATES_AND_FRAMING',
      status: v5Failures.length ? 'FAIL' : 'PASS',
      failures: v5Failures,
      subchecks,
    };
  }

  const anyFailed = Object.values(report.gates).some((g) => g && g.status === 'FAIL');
  report.overallStatus = anyFailed ? 'FAIL' : 'PASS';

  fs.mkdirSync(path.dirname(opts.out), { recursive: true });
  fs.writeFileSync(opts.out, JSON.stringify(report, null, 2) + '\n', 'utf8');

  process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
  process.exit(anyFailed ? 1 : 0);
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  main().catch((err) => {
    process.stderr.write(`${err?.stack || err?.message || String(err)}\n`);
    process.exit(1);
  });
}
