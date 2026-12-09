/**
 * KIZUNA Source-Driven Internal Energy Lighting & Pure-ASCII Pipeline (v4.0)
 *
 * Reusable Skill Engine (`/skills/kizuna-ascii-art-pipeline/scripts/kizuna_ascii_pipeline.mjs`).
 *
 * Enforces the required production order:
 *   1. DETAILED BASE CHARACTER (passes independently with NO energy, NO glow, NO rim, NO ground ring)
 *   2. SEMANTIC REGION MAP + MATERIAL MAP (METAL, CRYSTAL, CLOTH, FUR, WOOD, STONE, SKIN, SPECTRAL)
 *   3. REAL ENERGY SOURCE MAP (concept-supported sockets & 4-band palette)
 *   4. ANATOMICAL ENERGY PROPAGATION & FLOW MAP (connected conduits — zero random speckle, zero uniform rim)
 *   5. MATERIAL-SPECIFIC REFLECTED LIGHT (source-based directional lighting preserving underlying material & base glyph)
 *   6. CONTROLLED EXTERNAL PARTICLES & 10-STAGE ATTACK PROGRESSION (IDLE -> DISSIPATION)
 *
 * Strictly hits the creator's visual budget at IDLE/CALIBRATION:
 *   - Base character detail: 70–85%
 *   - Energy propagation (active conduits + reflected light): 10–20%
 *   - Bright emissive core: 2–5%
 *   - External glow/particles: 3–10%
 *   - Exterior silhouette energy outline: 15–35% max (NEVER a uniform silhouette border!)
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const UNIFIED_STYLE = JSON.parse(
  fs.readFileSync(path.join(__dirname, '../config/unified_style_v3.json'), 'utf8')
);

export function hexToRgb(hex) {
  const h = (hex || '#c8d0dc').replace('#', '');
  const f = h.length === 3 ? h[0] + h[0] + h[1] + h[1] + h[2] + h[2] : h.padEnd(6, '8');
  return [
    parseInt(f.slice(0, 2), 16) || 0,
    parseInt(f.slice(2, 4), 16) || 0,
    parseInt(f.slice(4, 6), 16) || 0,
  ];
}

export function rgbToHex(r, g, b) {
  const cl = v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
  return '#' + cl(r) + cl(g) + cl(b);
}

export function lumaOfRgb(r, g, b) {
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

// ============================================================================
// STAGE 1: BUILD DETAILED BASE CHARACTER (NO ENERGY, NO GLOW, NO RIM)
// ============================================================================
export function buildDetailedBaseArt({
  figW,
  figH,
  figRgb,
  w = 128,
  h = 74,
  marginCols = 4,
  marginRows = 2,
}) {
  const cfg = UNIFIED_STYLE.base_art_lighting;
  const W = w;
  const H = h;
  const CELL_ASPECT = 0.60;

  const availW = W - marginCols * 2;
  const availH = H - marginRows * 2;
  const figAspect = figW / figH;
  const availPixAspect = (availW * CELL_ASPECT) / availH;

  let drawCols, drawRows;
  if (figAspect > availPixAspect) {
    drawCols = availW;
    drawRows = Math.max(8, Math.round((drawCols * CELL_ASPECT) / figAspect));
  } else {
    drawRows = availH;
    drawCols = Math.max(8, Math.round((drawRows * figAspect) / CELL_ASPECT));
  }
  const offX = Math.floor((W - drawCols) / 2);
  const offY = Math.floor((H - drawRows) / 2);

  const total = W * H;
  const occ = new Uint8Array(total);
  const peakLum = new Float32Array(total);
  const meanLum = new Float32Array(total);
  const rawR = new Float32Array(total);
  const rawG = new Float32Array(total);
  const rawB = new Float32Array(total);
  const rawSat = new Float32Array(total);
  const fgLums = [];

  for (let gy = 0; gy < drawRows; gy++) {
    const sy0 = Math.floor((gy * figH) / drawRows);
    const sy1 = Math.max(sy0 + 1, Math.floor(((gy + 1) * figH) / drawRows));
    for (let gx = 0; gx < drawCols; gx++) {
      const sx0 = Math.floor((gx * figW) / drawCols);
      const sx1 = Math.max(sx0 + 1, Math.floor(((gx + 1) * figW) / drawCols));

      let maxL = 0, sumL = 0, cnt = 0, litCnt = 0;
      let wSumR = 0, wSumG = 0, wSumB = 0, wTot = 0;

      for (let sy = sy0; sy < sy1; sy++) {
        for (let sx = sx0; sx < sx1; sx++) {
          const o = (sy * figW + sx) * 3;
          const r = figRgb[o], g = figRgb[o + 1], b = figRgb[o + 2];
          const l = lumaOfRgb(r, g, b);
          cnt++;
          sumL += l;
          if (l > maxL) maxL = l;
          if (l > 22) {
            litCnt++;
            const wt = Math.pow(l / 255, 1.35) + 0.05;
            wSumR += r * wt;
            wSumG += g * wt;
            wSumB += b * wt;
            wTot += wt;
          }
        }
      }

      const idx = (offY + gy) * W + (offX + gx);
      const meanL = cnt > 0 ? sumL / cnt : 0;
      const litRatio = cnt > 0 ? litCnt / cnt : 0;

      if (maxL > 28 && (litRatio >= 0.08 || maxL > 56)) {
        occ[idx] = 1;
        const effLum = 0.62 * maxL + 0.38 * meanL;
        peakLum[idx] = effLum;
        meanLum[idx] = meanL;
        const r = wTot > 0 ? wSumR / wTot : 0;
        const g = wTot > 0 ? wSumG / wTot : 0;
        const b = wTot > 0 ? wSumB / wTot : 0;
        rawR[idx] = r;
        rawG[idx] = g;
        rawB[idx] = b;
        const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
        rawSat[idx] = mx > 1 ? (mx - mn) / mx : 0;
        fgLums.push(effLum);
      }
    }
  }

  fgLums.sort((a, b) => a - b);
  const pct = q => fgLums[Math.min(fgLums.length - 1, Math.floor(fgLums.length * q))] || 0;
  const p05 = pct(0.05);
  const p95 = pct(0.95);
  const span = Math.max(38, p95 - p05);

  // Outside-in flood fill to separate exterior contour cells from interior negative spaces
  const outside = new Uint8Array(total);
  const q = new Int32Array(total);
  let qh = 0, qt = 0;
  for (let x = 0; x < W; x++) {
    if (!occ[x]) { outside[x] = 1; q[qt++] = x; }
    const bIdx = (H - 1) * W + x;
    if (!occ[bIdx]) { outside[bIdx] = 1; q[qt++] = bIdx; }
  }
  for (let y = 1; y < H - 1; y++) {
    const lIdx = y * W, rIdx = y * W + (W - 1);
    if (!occ[lIdx]) { outside[lIdx] = 1; q[qt++] = lIdx; }
    if (!occ[rIdx]) { outside[rIdx] = 1; q[qt++] = rIdx; }
  }
  while (qh < qt) {
    const cur = q[qh++];
    const cx = cur % W, cy = (cur / W) | 0;
    if (cx > 0 && !outside[cur - 1] && !occ[cur - 1]) { outside[cur - 1] = 1; q[qt++] = cur - 1; }
    if (cx + 1 < W && !outside[cur + 1] && !occ[cur + 1]) { outside[cur + 1] = 1; q[qt++] = cur + 1; }
    if (cy > 0 && !outside[cur - W] && !occ[cur - W]) { outside[cur - W] = 1; q[qt++] = cur - W; }
    if (cy + 1 < H && !outside[cur + W] && !occ[cur + W]) { outside[cur + W] = 1; q[qt++] = cur + W; }
  }

  const exteriorContour = new Uint8Array(total);
  const gradX = new Float32Array(total);
  const gradY = new Float32Array(total);
  const gradMag = new Float32Array(total);
  const relief = new Float32Array(total);
  const relLum = new Float32Array(total);

  const lumAt = (xx, yy) => (xx < 0 || xx >= W || yy < 0 || yy >= H) ? 0 : peakLum[yy * W + xx];

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const idx = y * W + x;
      if (!occ[idx]) continue;

      if (
        (x > 0 && outside[idx - 1]) || (x < W - 1 && outside[idx + 1]) ||
        (y > 0 && outside[idx - W]) || (y < H - 1 && outside[idx + W]) ||
        x === 0 || x === W - 1 || y === 0 || y === H - 1
      ) {
        exteriorContour[idx] = 1;
      }

      const tl = lumAt(x - 1, y - 1), tc = lumAt(x, y - 1), tr = lumAt(x + 1, y - 1);
      const ml = lumAt(x - 1, y),     mc = lumAt(x, y),     mr = lumAt(x + 1, y);
      const bl = lumAt(x - 1, y + 1), bc = lumAt(x, y + 1), br = lumAt(x + 1, y + 1);

      const gx = -tl + tr - 2 * ml + 2 * mr - bl + br;
      const gy = -tl - 2 * tc - tr + bl + 2 * bc + br;
      gradX[idx] = gx;
      gradY[idx] = gy;
      gradMag[idx] = Math.hypot(gx, gy);
      relLum[idx] = Math.max(0, Math.min(1, (mc - p05) / span));

      // High-pass interior detail relief (sculpts folds, seams, face, crown, facets WITHOUT glow!)
      let nSum = 0, nCnt = 0;
      const rad = cfg.highpass_detail_radius || 2;
      for (let dy = -rad; dy <= rad; dy++) {
        const ny = y + dy;
        if (ny < 0 || ny >= H) continue;
        for (let dx = -rad; dx <= rad; dx++) {
          const nx = x + dx;
          if (nx < 0 || nx >= W) continue;
          const ni = ny * W + nx;
          if (occ[ni]) { nSum += peakLum[ni]; nCnt++; }
        }
      }
      const localAvg = nCnt > 0 ? nSum / nCnt : mc;
      relief[idx] = (mc - localAvg) / Math.max(24, span * 0.52);
    }
  }

  // Synthesize pure, high-detail BASE ART (zero energy, zero rim, zero glow!)
  const VOL_RAMP = ['.', ':', ';', '~', 'c', 'o', 's', '+', '%', '#', '8', '0', '@', '&'];
  const [keyR, keyG, keyB] = hexToRgb(cfg.global_key_light_tint);
  const [kDx, kDy] = cfg.global_key_light_dir;
  const kLen = Math.hypot(kDx, kDy) || 1;
  const kNx = kDx / kLen, kNy = kDy / kLen;

  const baseGlyphs = new Array(total).fill(' ');
  const baseColors = new Array(total).fill('#000000');
  const baseRgb = new Float32Array(total * 3);
  let fgCount = 0;
  let contourCount = 0;

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const idx = y * W + x;
      if (!occ[idx]) continue;
      fgCount++;
      if (exteriorContour[idx]) contourCount++;

      const rel = relLum[idx];
      const gx = gradX[idx], gy = gradY[idx], mag = gradMag[idx];
      const rf = relief[idx];
      const isEdge = exteriorContour[idx] === 1;

      const invM = mag > 1 ? 1 / mag : 0;
      const nx = gx * invM, ny = gy * invM;
      const keyDot = Math.max(0, nx * (-kNx) + ny * (-kNy));

      // Structural directional glyph aligned to anatomy, pleats, facets, and silhouettes
      let ch;
      if (isEdge || mag > 112) {
        let ang = Math.atan2(gy, gx) + Math.PI / 2;
        ang = ((ang % Math.PI) + Math.PI) % Math.PI;
        if (ang < Math.PI / 8 || ang >= 7 * Math.PI / 8) {
          ch = rel > 0.68 ? '=' : (y > offY + drawRows * 0.88 ? '_' : '-');
        } else if (ang < 3 * Math.PI / 8) {
          ch = '\\';
        } else if (ang < 5 * Math.PI / 8) {
          if (isEdge) {
            ch = x < offX + drawCols / 2 ? (rel > 0.45 ? '(' : '|') : (rel > 0.45 ? ')' : '|');
          } else {
            ch = rf > 0.22 ? (x < offX + drawCols / 2 ? '(' : ')') : '|';
          }
        } else {
          ch = '/';
        }
      } else {
        const wgt = Math.max(0, Math.min(0.999, rel * 0.80 + Math.max(0, rf) * 0.22 + keyDot * 0.06));
        ch = VOL_RAMP[Math.min(VOL_RAMP.length - 1, Math.floor(wgt * VOL_RAMP.length))];
      }

      // Base Art Sculptural Luminance — MUST READ CLEARLY ON ITS OWN WITHOUT ANY ENERGY!
      // NO silhouette outline boost! Edges stay true to their local material shading.
      let targetL = cfg.shadow_floor_luma + Math.pow(rel, 0.92) * (cfg.midtone_ceiling_luma - cfg.shadow_floor_luma);
      if (rf > 0) {
        targetL += Math.min(44, rf * 42 * cfg.highpass_detail_gain);
      } else {
        targetL = Math.max(cfg.shadow_floor_luma, targetL + rf * 20);
      }
      targetL += keyDot * 22 * (0.35 + rel * 0.65);
      targetL = Math.max(cfg.shadow_floor_luma, Math.min(cfg.interior_detail_highlight_luma, targetL));

      let r = rawR[idx], g = rawG[idx], b = rawB[idx];
      const curL = Math.max(1, lumaOfRgb(r, g, b));
      const sc = targetL / curL;
      r *= sc; g *= sc; b *= sc;

      // Preserve crisp natural material chroma (NO artificial cyan tinting!)
      const nl = lumaOfRgb(r, g, b);
      r = nl + (r - nl) * cfg.chroma_boost_base;
      g = nl + (g - nl) * cfg.chroma_boost_base;
      b = nl + (b - nl) * cfg.chroma_boost_base;

      // Subtle unified arena key light on top-left facing bevels only
      if (keyDot > 0.35 && rel > 0.42) {
        const km = cfg.global_key_strength * keyDot * 0.32;
        r = r * (1 - km) + keyR * km;
        g = g * (1 - km) + keyG * km;
        b = b * (1 - km) + keyB * km;
      }

      r = Math.max(0, Math.min(255, r));
      g = Math.max(0, Math.min(255, g));
      b = Math.max(0, Math.min(255, b));

      baseGlyphs[idx] = ch;
      baseColors[idx] = rgbToHex(r, g, b);
      baseRgb[idx * 3] = r;
      baseRgb[idx * 3 + 1] = g;
      baseRgb[idx * 3 + 2] = b;
    }
  }

  return {
    w: W,
    h: H,
    g: baseGlyphs.join(''),
    c: baseColors,
    baseRgb,
    occ,
    outside,
    exteriorContour,
    gradX,
    gradY,
    gradMag,
    relief,
    relLum,
    rawSat,
    fgCount,
    contourCount,
    bounds: [offX, offY, offX + drawCols - 1, offY + drawRows - 1],
  };
}

// ============================================================================
// STAGE 2: SOURCE-DRIVEN INTERNAL ENERGY LIGHTING + MATERIAL RESPONSE
// ============================================================================
const STAGE_PROFILES = {
  IDLE:        { coreGain: 0.56, propGain: 0.28, reflGain: 0.30, extGain: 0.26, coreCap: 0.024, propCap: 0.068, extCap: 0.032, projectile: null },
  INTENT:      { coreGain: 0.78, propGain: 0.52, reflGain: 0.48, extGain: 0.42, coreCap: 0.030, propCap: 0.110, extCap: 0.042, projectile: null },
  FORMATION:   { coreGain: 0.96, propGain: 0.78, reflGain: 0.72, extGain: 0.65, coreCap: 0.036, propCap: 0.145, extCap: 0.056, projectile: { phase: 'form', xOff: 6, yOff: -2, r: 2.5 } },
  LOAD:        { coreGain: 1.18, propGain: 1.08, reflGain: 0.96, extGain: 0.88, coreCap: 0.042, propCap: 0.178, extCap: 0.072, projectile: { phase: 'load', xOff: 8, yOff: -3, r: 4.0 } },
  RELEASE:     { coreGain: 0.94, propGain: 0.92, reflGain: 0.80, extGain: 1.02, coreCap: 0.038, propCap: 0.165, extCap: 0.088, projectile: { phase: 'release', xOff: 17, yOff: -3, r: 4.6 } },
  TRAVEL:      { coreGain: 0.66, propGain: 0.46, reflGain: 0.42, extGain: 0.86, coreCap: 0.026, propCap: 0.092, extCap: 0.078, projectile: { phase: 'travel', xOff: 27, yOff: -2, r: 4.2 } },
  CONTACT:     { coreGain: 0.64, propGain: 0.44, reflGain: 0.40, extGain: 1.05, coreCap: 0.025, propCap: 0.088, extCap: 0.090, projectile: { phase: 'contact', xOff: 33, yOff: -2, r: 5.4 } },
  IMPACT:      { coreGain: 0.62, propGain: 0.42, reflGain: 0.56, extGain: 1.15, coreCap: 0.025, propCap: 0.105, extCap: 0.098, projectile: { phase: 'impact', xOff: 34, yOff: -2, r: 8.2 } },
  RECOVERY:    { coreGain: 0.52, propGain: 0.30, reflGain: 0.32, extGain: 0.34, coreCap: 0.020, propCap: 0.072, extCap: 0.038, projectile: null },
  DISSIPATION: { coreGain: 0.42, propGain: 0.18, reflGain: 0.18, extGain: 0.22, coreCap: 0.014, propCap: 0.042, extCap: 0.030, projectile: null },
};

/**
 * Connected-component despeckle filter for emissive core & active propagation bands.
 * Prevents random isolated bright pixels (FAIL_ENERGY_SPECKLE).
 */
function filterConnectedClusters(mask, w, h, minClusterSize) {
  const visited = new Uint8Array(w * h);
  const out = new Uint8Array(w * h);
  const stack = [];
  for (let i = 0; i < w * h; i++) {
    if (!mask[i] || visited[i]) continue;
    const comp = [];
    visited[i] = 1;
    stack.push(i);
    while (stack.length) {
      const cur = stack.pop();
      comp.push(cur);
      const cx = cur % w, cy = (cur / w) | 0;
      for (let dy = -1; dy <= 1; dy++) {
        const ny = cy + dy;
        if (ny < 0 || ny >= h) continue;
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue;
          const nx = cx + dx;
          if (nx < 0 || nx >= w) continue;
          const ni = ny * w + nx;
          if (mask[ni] && !visited[ni]) {
            visited[ni] = 1;
            stack.push(ni);
          }
        }
      }
    }
    if (comp.length >= minClusterSize) {
      for (const idx of comp) out[idx] = 1;
    }
  }
  return out;
}

function pointToSegmentDist(px, py, ax, ay, bx, by) {
  const vx = bx - ax, vy = by - ay;
  const wx = px - ax, wy = py - ay;
  const c1 = vx * wx + vy * wy;
  if (c1 <= 0) return Math.hypot(px - ax, py - ay);
  const c2 = vx * vx + vy * vy;
  if (c2 <= c1) return Math.hypot(px - bx, py - by);
  const t = c1 / c2;
  return Math.hypot(px - (ax + t * vx), py - (ay + t * vy));
}

/**
 * Applies source-driven internal energy lighting onto a verified Detailed Base Art grid.
 * Preserves base glyph and base material RGB independently (recoverable bit-for-bit).
 */
export function applySourceDrivenEnergyLighting({
  base,
  regionMap,
  materialMap,
  depthMap = null,
  sources,
  flowPaths,
  blockedRegions = [],
  stage = 'IDLE',
}) {
  const { w: W, h: H, occ, exteriorContour, gradX, gradY, gradMag, relief, relLum, baseRgb } = base;
  const total = W * H;
  const sp = STAGE_PROFILES[stage] || STAGE_PROFILES.IDLE;
  const matRules = UNIFIED_STYLE.material_responses;
  const blockedSet = new Set(blockedRegions);

  const coreField = new Float32Array(total);
  const activeField = new Float32Array(total);
  const reflectField = new Float32Array(total);
  const eColR = new Float32Array(total);
  const eColG = new Float32Array(total);
  const eColB = new Float32Array(total);
  const eColW = new Float32Array(total);
  const minDistToSource = new Float32Array(total).fill(999);

  // 1. Evaluate every declared Energy Source (Section 5 & Section 9 Directional Occlusion)
  for (const src of sources) {
    const [sx, sy] = src.socket || src.source_socket;
    const [cR, cG, cB] = src.core_rgb || hexToRgb(src.energy_color_core);
    const [mR, mG, mB] = src.active_rgb || hexToRgb(src.energy_color_mid);
    const [eR, eG, eB] = src.edge_rgb || hexToRgb(src.energy_color_edge || '#0f6a8a');
    const rad = src.radius_cells;
    const baseInt = src.intensity;
    const srcReg = src.semantic_region || src.source_region;

    for (let y = Math.max(0, Math.floor(sy - rad)); y <= Math.min(H - 1, Math.ceil(sy + rad)); y++) {
      for (let x = Math.max(0, Math.floor(sx - rad * 1.5)); x <= Math.min(W - 1, Math.ceil(sx + rad * 1.5)); x++) {
        const idx = y * W + x;
        if (!occ[idx]) continue;

        const reg = regionMap[idx];
        const mat = materialMap[idx] || 'CLOTH';
        const depth = depthMap ? depthMap[idx] : 'MID';
        const mRule = matRules[mat] || matRules.CLOTH;

        const dx = (x - sx) * 0.60;
        const dy = y - sy;
        const dist = Math.hypot(dx, dy);
        if (dist < minDistToSource[idx]) minDistToSource[idx] = dist;
        if (dist > rad) continue;

        // Depth-layer & blocked-region occlusion (Section 4 & 9): REAR surfaces blocked from front sources
        const isBlocked = (blockedSet.has(reg) && reg !== srcReg) || (depth === 'REAR' && reg !== srcReg && dist > 3.2);
        if (isBlocked) continue;

        const coreRad = Math.max(2.7, rad * 0.34);
        if (dist <= coreRad && (reg === srcReg || dist <= 2.9)) {
          const cf = Math.pow(1 - dist / (coreRad + 0.01), 1.05) * baseInt * sp.coreGain;
          const boosted = cf * (0.82 + relLum[idx] * 0.34 + Math.max(0, relief[idx]) * 0.22);
          if (boosted > coreField[idx]) coreField[idx] = boosted;
          eColR[idx] += cR * boosted * 2;
          eColG[idx] += cG * boosted * 2;
          eColB[idx] += cB * boosted * 2;
          eColW[idx] += boosted * 2;
        }

        const mag = gradMag[idx];
        const invM = mag > 1 ? 1 / mag : 0;
        const nx = gradX[idx] * invM;
        const ny = gradY[idx] * invM;
        const invD = dist > 0.05 ? 1 / dist : 0;
        const lx = -dx * invD;
        const ly = -dy * invD;
        const facing = Math.max(0.18, 0.32 + 0.68 * Math.max(0, nx * lx + ny * ly));

        const hashNoise = (((x * 374761393 + y * 668265263) ^ (x * y)) >>> 0) % 100 / 100;
        const breakupMod = 1.0 - mRule.breakup * hashNoise;
        const distFalloff = Math.pow(Math.max(0, 1 - dist / rad), mRule.falloff_exp);

        // Penalize exterior contour outside source region so silhouette NEVER becomes a uniform outline!
        const contourDamp = (exteriorContour[idx] && reg !== srcReg && dist > coreRad * 1.25) ? 0.22 : 1.0;

        const refl = baseInt * sp.reflGain * distFalloff * mRule.reflect_gain * facing * breakupMod * contourDamp;
        if (refl > 0.025) {
          reflectField[idx] += refl;
          const useR = mR * 0.68 + eR * 0.32;
          const useG = mG * 0.68 + eG * 0.32;
          const useB = mB * 0.68 + eB * 0.32;
          eColR[idx] += useR * refl;
          eColG[idx] += useG * refl;
          eColB[idx] += useB * refl;
          eColW[idx] += refl;
        }
      }
    }
  }

  // 2. Evaluate Physical Energy-Transfer Paths (Section 6 Energy Flow Map)
  for (const fp of flowPaths) {
    const [mR, mG, mB] = hexToRgb(fp.color || '#38d9f5');
    const pts = fp.waypoints;
    const width = fp.width_cells || 2.1;
    const pGain = (fp.intensity || 0.88) * sp.propGain;

    for (let s = 0; s < pts.length - 1; s++) {
      const [ax, ay] = pts[s];
      const [bx, by] = pts[s + 1];
      const minX = Math.max(0, Math.floor(Math.min(ax, bx) - width * 2.6));
      const maxX = Math.min(W - 1, Math.ceil(Math.max(ax, bx) + width * 2.6));
      const minY = Math.max(0, Math.floor(Math.min(ay, by) - width * 2.6));
      const maxY = Math.min(H - 1, Math.ceil(Math.max(ay, by) + width * 2.6));

      for (let y = minY; y <= maxY; y++) {
        for (let x = minX; x <= maxX; x++) {
          const idx = y * W + x;
          if (!occ[idx]) continue;
          const reg = regionMap[idx];
          const depth = depthMap ? depthMap[idx] : 'MID';
          if (blockedSet.has(reg) || depth === 'REAR') continue;

          const d = pointToSegmentDist(x * 0.60, y, ax * 0.60, ay, bx * 0.60, by);
          if (d > width * 2.1) continue;

          const mat = materialMap[idx] || 'CLOTH';
          const mRule = matRules[mat] || matRules.CLOTH;
          const alongFalloff = 1 - (s / Math.max(1, pts.length)) * 0.18;
          const ridgeAff = 0.76 + Math.max(0, relief[idx]) * 0.55 + (gradMag[idx] > 70 ? 0.22 : 0);

          if (d <= width) {
            const af = Math.pow(1 - d / (width + 0.01), 1.05) * pGain * alongFalloff * Math.min(1.28, mRule.reflect_gain) * ridgeAff;
            if (af > activeField[idx]) activeField[idx] = af;
            eColR[idx] += mR * af * 1.5;
            eColG[idx] += mG * af * 1.5;
            eColB[idx] += mB * af * 1.5;
            eColW[idx] += af * 1.5;
          } else {
            const rf = Math.pow(1 - (d - width) / (width * 1.1), 1.3) * pGain * 0.52 * mRule.reflect_gain;
            reflectField[idx] += rf;
            eColR[idx] += mR * rf;
            eColG[idx] += mG * rf;
            eColB[idx] += mB * rf;
            eColW[idx] += rf;
          }
        }
      }
    }
  }

  // 3. Classify cells into exact 4-Band Budget with Connected-Cluster Anti-Speckle Filter
  const rawCoreMask = new Uint8Array(total);
  const rawActiveMask = new Uint8Array(total);

  const coreScores = [];
  for (let i = 0; i < total; i++) {
    if (occ[i] && coreField[i] > 0.14) coreScores.push({ i, v: coreField[i] });
  }
  coreScores.sort((a, b) => b.v - a.v);
  const targetCoreMax = Math.max(12, Math.round(base.fgCount * sp.coreCap));
  const coreCutoff = coreScores.length > targetCoreMax ? coreScores[targetCoreMax].v : 0.18;

  const activeScores = [];
  for (let i = 0; i < total; i++) {
    if (!occ[i]) continue;
    if (coreField[i] >= Math.max(0.16, coreCutoff)) rawCoreMask[i] = 1;
    else if (activeField[i] > 0.16) activeScores.push({ i, v: activeField[i] });
  }
  activeScores.sort((a, b) => b.v - a.v);
  const targetActiveMax = Math.max(8, Math.round(base.fgCount * sp.propCap * 0.46));
  const activeCutoff = activeScores.length > targetActiveMax ? activeScores[targetActiveMax].v : 0.22;
  for (const it of activeScores) {
    if (it.v >= Math.max(0.18, activeCutoff)) rawActiveMask[it.i] = 1;
  }

  const coreMask = filterConnectedClusters(rawCoreMask, W, H, 2);
  const activeMask = filterConnectedClusters(rawActiveMask, W, H, 3);

  const reflCandidates = [];
  let activeCountInit = 0;
  for (let i = 0; i < total; i++) {
    if (!occ[i] || coreMask[i]) continue;
    if (activeMask[i]) { activeCountInit++; continue; }
    if (reflectField[i] > 0.08) reflCandidates.push({ i, v: reflectField[i] });
  }
  reflCandidates.sort((a, b) => b.v - a.v);
  const targetReflMax = Math.max(12, Math.round(base.fgCount * sp.propCap) - activeCountInit);
  const reflCutoff = reflCandidates.length > targetReflMax ? reflCandidates[targetReflMax].v : 0.10;

  const bandMap = new Uint8Array(total);
  for (let i = 0; i < total; i++) {
    if (!occ[i]) continue;
    if (coreMask[i]) bandMap[i] = 3;
    else if (activeMask[i]) bandMap[i] = 2;
    else if (reflectField[i] >= Math.max(0.08, reflCutoff)) bandMap[i] = 1;
    else bandMap[i] = 0;
  }

  // 4. Composite Final Sprite + Isolated Diagnostic Views + Per-Cell Layer Records
  const compG = base.g.split('');
  const compC = base.c.slice();
  const energyOnlyG = new Array(total).fill(' ');
  const energyOnlyC = new Array(total).fill('#000000');
  const reflOnlyG = new Array(total).fill(' ');
  const reflOnlyC = new Array(total).fill('#000000');
  const cellLayerSample = [];

  let baseOnlyCount = 0;
  let coreCount = 0;
  let activeCount = 0;
  let reflCount = 0;
  let extContourEnergyCount = 0;
  let interiorEnergyCount = 0;
  let baseGlyphPreservedCount = 0;
  let sumEnergyDist = 0;
  let energyCellCount = 0;
  const matStats = {};

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const idx = y * W + x;
      if (!occ[idx]) continue;

      const band = bandMap[idx];
      const baseCh = base.g[idx];
      const mat = materialMap[idx] || 'CLOTH';
      const reg = regionMap[idx] || 'BODY';
      const depth = depthMap ? depthMap[idx] : 'MID';
      const mRule = matRules[mat] || matRules.CLOTH;

      if (!matStats[mat]) matStats[mat] = { total: 0, lit: 0, core: 0, active: 0, reflected: 0, avgLumaDelta: 0 };
      matStats[mat].total++;

      const br = baseRgb[idx * 3];
      const bg = baseRgb[idx * 3 + 1];
      const bb = baseRgb[idx * 3 + 2];
      const bLum = lumaOfRgb(br, bg, bb);

      if (band === 0) {
        baseOnlyCount++;
        baseGlyphPreservedCount++;
        continue;
      }

      energyCellCount++;
      sumEnergyDist += Math.min(40, minDistToSource[idx]);
      if (exteriorContour[idx]) extContourEnergyCount++;
      else interiorEnergyCount++;

      const ew = Math.max(0.001, eColW[idx]);
      const er = eColR[idx] / ew;
      const eg = eColG[idx] / ew;
      const eb = eColB[idx] / ew;

      let outR = br, outG = bg, outB = bb;
      let outCh = baseCh;

      if (band === 3) {
        coreCount++;
        matStats[mat].lit++;
        matStats[mat].core++;
        const mix = 0.84;
        outR = br * (1 - mix) + Math.min(255, er * 0.72 + 255 * 0.28) * mix;
        outG = bg * (1 - mix) + Math.min(255, eg * 0.72 + 255 * 0.28) * mix;
        outB = bb * (1 - mix) + Math.min(255, eb * 0.72 + 255 * 0.28) * mix;
        outCh = coreField[idx] > 0.85 ? '@' : (coreField[idx] > 0.60 ? '%' : '#');
        energyOnlyG[idx] = outCh;
        energyOnlyC[idx] = rgbToHex(outR, outG, outB);
      } else if (band === 2) {
        activeCount++;
        matStats[mat].lit++;
        matStats[mat].active++;
        const strength = Math.min(1, activeField[idx]);
        const mix = Math.min(0.64, (1 - mRule.hue_preserve) + strength * 0.30);
        outR = br * (1 - mix) + Math.min(255, er * 1.06) * mix;
        outG = bg * (1 - mix) + Math.min(255, eg * 1.06) * mix;
        outB = bb * (1 - mix) + Math.min(255, eb * 1.06) * mix;
        if (mRule.glyph_upgrade && strength > 0.72 && (baseCh === '.' || baseCh === ':' || baseCh === ';' || baseCh === 'c')) {
          outCh = mat === 'CRYSTAL' ? (x % 2 === 0 ? '/' : '\\') : '#';
        } else {
          baseGlyphPreservedCount++;
        }
        energyOnlyG[idx] = outCh;
        energyOnlyC[idx] = rgbToHex(outR, outG, outB);
      } else if (band === 1) {
        reflCount++;
        matStats[mat].lit++;
        matStats[mat].reflected++;
        baseGlyphPreservedCount++;
        const strength = Math.min(1, reflectField[idx] * 0.9);
        // Material-preserving light mixing (Section 14 Color Hierarchy)
        const baseVis = Math.max(0.72, mRule.hue_preserve);
        const eAdd = Math.min(0.42, strength * 0.36 * mRule.reflect_gain);
        outR = Math.min(220, br * baseVis + er * eAdd);
        outG = Math.min(220, bg * baseVis + eg * eAdd);
        outB = Math.min(220, bb * baseVis + eb * eAdd);
        const curL = Math.max(1, lumaOfRgb(outR, outG, outB));
        const tgtL = Math.min(206, Math.max(bLum + 10, bLum + Math.min(50, strength * 44 * mRule.reflect_gain)));
        const sc = tgtL / curL;
        outR = Math.min(220, outR * sc);
        outG = Math.min(220, outG * sc);
        outB = Math.min(220, outB * sc);

        const hex = rgbToHex(outR, outG, outB);
        energyOnlyG[idx] = baseCh;
        energyOnlyC[idx] = rgbToHex(er * 0.45, eg * 0.45, eb * 0.45);
        reflOnlyG[idx] = baseCh;
        reflOnlyC[idx] = hex;
      }

      matStats[mat].avgLumaDelta += Math.max(0, lumaOfRgb(outR, outG, outB) - bLum);
      compG[idx] = outCh;
      compC[idx] = rgbToHex(outR, outG, outB);

      if (cellLayerSample.length < 24 && (band === 3 || band === 2 || band === 1) && (x + y) % 5 === 0) {
        const mag = gradMag[idx] || 1;
        cellLayerSample.push({
          x, y,
          glyph: outCh,
          base_rgb: [Math.round(br), Math.round(bg), Math.round(bb)],
          alpha: 1.0,
          material_id: mat,
          semantic_region_id: reg,
          depth_layer: depth,
          surface_normal: [+(gradX[idx] / mag).toFixed(2), +(gradY[idx] / mag).toFixed(2)],
          energy_emission: band === 3 ? +Math.min(1, coreField[idx]).toFixed(2) : (band === 2 ? +Math.min(1, activeField[idx]).toFixed(2) : 0),
          energy_rgb: [Math.round(er), Math.round(eg), Math.round(eb)],
          reflected_energy: band === 1 ? +Math.min(1, reflectField[idx]).toFixed(2) : 0,
          final_rgb: [Math.round(outR), Math.round(outG), Math.round(outB)],
        });
      }
    }
  }

  // 5. Controlled External Particles / Local Atmospheric Sparks (3–10% of fgCount)
  const targetExtCount = Math.round(base.fgCount * sp.extCap);
  const extGlyphs = ['.', ':', '*', '`', "'", '~'];
  const externalParticles = [];
  const usedExt = new Uint8Array(total);
  const primarySources = sources.filter(s => s.intensity >= 0.72);
  let placedExt = 0;

  for (let pass = 0; pass < 4 && placedExt < targetExtCount; pass++) {
    for (const src of primarySources) {
      const [sx, sy] = src.socket || src.source_socket;
      const [mR, mG, mB] = src.active_rgb || hexToRgb(src.energy_color_mid);
      const [eR, eG, eB] = src.edge_rgb || hexToRgb(src.energy_color_edge || '#0f6a8a');
      const spread = 2.8 + pass * 2.2;
      const countHere = Math.ceil((targetExtCount / Math.max(1, primarySources.length)) / 3);
      for (let k = 0; k < countHere && placedExt < targetExtCount; k++) {
        const angle = ((k * 2.39996 + pass * 1.1 + sx * 0.3) % (Math.PI * 2));
        const dist = 1.6 + ((k * 0.73 + pass * 0.9) % spread);
        const px = Math.round(sx + Math.cos(angle) * dist / 0.60);
        const py = Math.round(sy + Math.sin(angle) * dist - (pass * 0.45));
        if (px < 1 || px >= W - 1 || py < 1 || py >= H - 1) continue;
        const idx = py * W + px;
        if (occ[idx] || usedExt[idx]) continue;

        usedExt[idx] = 1;
        bandMap[idx] = 4;
        const fade = Math.max(0.32, 1 - dist / (spread + 4));
        const ch = (stage === 'RELEASE' || stage === 'IMPACT') && dist < 4 ? '*' : extGlyphs[(k + pass) % extGlyphs.length];
        const col = rgbToHex(
          (mR * fade + eR * (1 - fade)) * (0.55 + fade * 0.35),
          (mG * fade + eG * (1 - fade)) * (0.55 + fade * 0.35),
          (mB * fade + eB * (1 - fade)) * (0.55 + fade * 0.35)
        );
        compG[idx] = ch;
        compC[idx] = col;
        energyOnlyG[idx] = ch;
        energyOnlyC[idx] = col;
        externalParticles.push([px, py, ch, col]);
        placedExt++;
      }
    }
  }

  // 6. Stage-Specific Attack Projectile / Impact Burst from Release Socket
  if (sp.projectile && primarySources.length > 0) {
    const relSrc = sources.find(s => s.is_release_socket) || primarySources[0];
    const [rx, ry] = relSrc.socket || relSrc.source_socket;
    const cx = Math.min(W - 6, Math.round(rx + sp.projectile.xOff));
    const cy = Math.max(4, Math.min(H - 6, Math.round(ry + sp.projectile.yOff)));
    const rad = sp.projectile.r;
    const [cR, cG, cB] = relSrc.core_rgb || hexToRgb(relSrc.energy_color_core);
    const [mR, mG, mB] = relSrc.active_rgb || hexToRgb(relSrc.energy_color_mid);
    const [eR, eG, eB] = relSrc.edge_rgb || hexToRgb(relSrc.energy_color_edge || '#0f6a8a');

    for (let dy = -Math.ceil(rad); dy <= Math.ceil(rad); dy++) {
      for (let dx = -Math.ceil(rad * 1.8); dx <= Math.ceil(rad * 1.8); dx++) {
        const px = cx + dx, py = cy + dy;
        if (px < 1 || px >= W - 1 || py < 1 || py >= H - 1) continue;
        const d = Math.hypot(dx * 0.60, dy);
        if (d > rad) continue;
        const idx = py * W + px;
        if (occ[idx]) continue;

        let ch = '*';
        let col;
        if (sp.projectile.phase === 'impact') {
          const ang = Math.atan2(dy, dx * 0.60);
          const ray = Math.abs(Math.sin(ang * 4));
          if (d > rad * 0.42 && ray < 0.45) continue;
          ch = d < rad * 0.35 ? '@' : (d < rad * 0.68 ? (dx * dy > 0 ? '\\' : '/') : '*');
          col = d < rad * 0.38 ? rgbToHex(cR, cG, cB) : (d < rad * 0.72 ? rgbToHex(mR, mG, mB) : rgbToHex(eR, eG, eB));
        } else {
          const lanceShape = Math.abs(dy) <= (rad * 0.55) * (1 - Math.abs(dx) / (rad * 1.9));
          if (!lanceShape && d > rad * 0.62) continue;
          ch = d < rad * 0.32 ? '@' : (dx > 0 ? '>' : (dy < 0 ? '/' : '\\'));
          col = d < rad * 0.35 ? rgbToHex(cR, cG, cB) : (d < rad * 0.7 ? rgbToHex(mR, mG, mB) : rgbToHex(eR, eG, eB));
        }
        compG[idx] = ch;
        compC[idx] = col;
        energyOnlyG[idx] = ch;
        energyOnlyC[idx] = col;
      }
    }
  }

  for (const m of Object.keys(matStats)) {
    const ms = matStats[m];
    ms.lit_pct = ms.total ? +(ms.lit / ms.total * 100).toFixed(1) : 0;
    ms.avg_luma_delta = ms.lit ? +(ms.avgLumaDelta / ms.lit).toFixed(1) : 0;
    delete ms.avgLumaDelta;
  }

  const fg = Math.max(1, base.fgCount);
  const propCount = activeCount + reflCount;

  const stats = {
    stage,
    foreground_cells: base.fgCount,
    base_character_detail_pct: +(baseOnlyCount / fg * 100).toFixed(1),
    energy_propagation_pct: +(propCount / fg * 100).toFixed(1),
    active_conduit_pct: +(activeCount / fg * 100).toFixed(1),
    reflected_light_pct: +(reflCount / fg * 100).toFixed(1),
    bright_emissive_core_pct: +(coreCount / fg * 100).toFixed(1),
    external_glow_particles_pct: +(placedExt / fg * 100).toFixed(1),
    exterior_energy_ratio: +(extContourEnergyCount / Math.max(1, base.contourCount)).toFixed(3),
    exterior_energy_outline_pct: +(extContourEnergyCount / Math.max(1, base.contourCount) * 100).toFixed(1),
    interior_energy_pct: +(interiorEnergyCount / Math.max(1, fg - base.contourCount) * 100).toFixed(1),
    base_glyph_preservation_pct: +(baseGlyphPreservedCount / fg * 100).toFixed(1),
    avg_energy_distance_cells: energyCellCount ? +(sumEnergyDist / energyCellCount).toFixed(2) : 0,
    material_response: matStats,
  };

  return {
    compositeGrid: { w: W, h: H, g: compG.join(''), c: compC, bandMap: Array.from(bandMap).join('') },
    energyOnlyGrid: { w: W, h: H, g: energyOnlyG.join(''), c: energyOnlyC },
    reflectedOnlyGrid: { w: W, h: H, g: reflOnlyG.join(''), c: reflOnlyC },
    bandMap,
    externalParticles,
    cellLayerSample,
    stats,
  };
}
