#!/usr/bin/env node
/**
 * scripts/build_pure_ascii_128_registry.mjs
 * Compiles all 25 pure 128x74 monospace micro-ASCII boss sprites from public/assets/aistudio/
 * into a lossless, contrast-calibrated, 2-pass sculptural ASCII registry:
 *   /assets/bosses/roster/pure_ascii_128_registry.js
 *
 * Visual Calibration & Lighting Architecture (Pipeline Contract v1.0.0):
 * 1. Per-Boss Sculptural Tone Normalization (fixes too-bright, too-dark, & washed-out shadows):
 *    - Deep shadow crevices anchored cleanly to rich dark tones (lum 16..46) so forms carve out of #050608.
 *    - Crushed dark bosses (Conductor, Pop, Thorn Djinn, Hollow Warden) lifted into readable sculptural midtones.
 *    - Blown-out flat-white masses (Vespa, Pip, Moonhowl, Jester, Wobble) compressed below satin ceiling (~172)
 *      with 3x3 local relief sharpening so internal folds, ribs, wings, and armor seams read with 3D clarity.
 * 2. Strict Energy & Silhouette Highlighting Discipline:
 *    - Bright/emitting luminance (>195) is RESERVED strictly for:
 *        (a) Outer silhouette rim-light contour (8-neighbor boundary glyphs) in each boss's elemental color.
 *        (b) High-energy focal cores/weapons/crowns that accumulate power dynamically during attack windup.
 *    - Pre-baked into 2 crisp offscreen layers per boss:
 *        - bodyCv: Sculpted 3D-shaded pure monospace glyphs (pixelUnderlayAlpha = 0.0)
 *        - energyRimCv: Silhouette rim contour + elemental energy nodes (drawn with additive 'lighter' scaled by energyCharge 0..1)
 * 3. High-Quality Anti-Aliased Downscale Mips:
 *    - Avoids nearest-neighbor stroke shredding when drawing 68-row pure monospace grids onto arena canvases.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const SRC_DIR = path.join(ROOT, 'public', 'assets', 'aistudio');
const OUT_FILE = path.join(ROOT, 'assets', 'bosses', 'roster', 'pure_ascii_128_registry.js');

const BOSS_FILES = {
  pyre: 'pyre_a2690e86.json',
  frost: 'DENSE_CRYSTALWARDEN_652cf525.json',
  moonhowl: 'moonhowl_0e6d6fd4.json',
  jester: 'jester_beb2d06f.json',
  brinebeard: 'brinebeard_528d23d6.json',
  ronin: 'ronin_50e93b25.json',
  conductor: 'conductor_2109ee7b.json',
  honeybear: 'honeybear_da376849.json',
  vespa: 'vespa_2e513372.json',
  wobble: 'wobble_36e1389b.json',
  librarian: 'librarian_239559d5.json',
  gargantua: 'gargantua_43bc90e1.json',
  dreadnought: 'dreadnought_0d346138.json',
  starweaver: 'starweaver_0e6eb8b6.json',
  bananaking: 'bananaking_7980a25c.json',
  oracle: 'oracle_80df0c22.json',
  sugarwitch: 'sugarwitch_72236b21.json',
  thornregent: 'thornregent_cdc09604.json',
  leviathan: 'leviathan_d3378edb.json',
  indie: 'indiejones_fa33b8ec.json',
  gatekeeper: 'gatekeeper_2649e6a5.json',
  pip: 'pip_b47c17a5.json',
  pop: 'pop_80e3f13a.json',
  porkking: 'porkking_aeaf1046.json',
  hollowwarden: 'hollowwarden_805b2497.json',
};

// Elemental rim & power accumulation colors per boss (never washes out body; strictly marks silhouette & energy!)
const BOSS_ENERGY_COLORS = {
  pyre:         { rim: '#ff8a3d', core: '#ffe082', tint: [255, 130, 60] },
  frost:        { rim: '#5ce1ff', core: '#d8fbff', tint: [92, 225, 255] },
  moonhowl:     { rim: '#9db4ff', core: '#e6ecff', tint: [150, 175, 255] },
  jester:       { rim: '#ff5c8a', core: '#ffd1e0', tint: [255, 92, 138] },
  brinebeard:   { rim: '#38d3e8', core: '#c8f8ff', tint: [56, 211, 232] },
  ronin:        { rim: '#ff6b6b', core: '#ffe8a3', tint: [255, 110, 100] },
  conductor:    { rim: '#ffd147', core: '#fff5b8', tint: [255, 210, 72] },
  honeybear:    { rim: '#ffbd38', core: '#fff0b3', tint: [255, 189, 56] },
  vespa:        { rim: '#ffb72b', core: '#ffefb0', tint: [255, 183, 43] },
  wobble:       { rim: '#d58cff', core: '#ffe899', tint: [213, 140, 255] },
  librarian:    { rim: '#c48bff', core: '#f0dcff', tint: [196, 139, 255] },
  gargantua:    { rim: '#ff9447', core: '#ffe299', tint: [255, 148, 71] },
  dreadnought:  { rim: '#ff7838', core: '#ffd699', tint: [255, 120, 56] },
  starweaver:   { rim: '#6ee7ff', core: '#f5c2ff', tint: [110, 231, 255] },
  bananaking:   { rim: '#ffe047', core: '#fff8bf', tint: [255, 224, 71] },
  oracle:       { rim: '#5cd6ff', core: '#fff0a6', tint: [92, 214, 255] },
  sugarwitch:   { rim: '#ff70b8', core: '#ffd6eb', tint: [255, 112, 184] },
  thornregent:  { rim: '#52e887', core: '#ccffdd', tint: [82, 232, 135] },
  leviathan:    { rim: '#3de6cc', core: '#c7fff4', tint: [61, 230, 204] },
  indie:        { rim: '#ffbe4d', core: '#ffebb8', tint: [255, 190, 77] },
  gatekeeper:   { rim: '#69b0ff', core: '#fff1b3', tint: [105, 176, 255] },
  pip:          { rim: '#6ee7ff', core: '#e0faff', tint: [110, 231, 255] },
  pop:          { rim: '#ff6e8c', core: '#ffe8a8', tint: [255, 110, 140] },
  porkking:     { rim: '#ff7d5c', core: '#ffe099', tint: [255, 125, 92] },
  hollowwarden: { rim: '#aebdff', core: '#edf1ff', tint: [174, 189, 255] },
};

function hexToRgb(hex) {
  const h = (hex || '#c8d0dc').replace('#', '');
  const full = h.length === 3 ? h[0]+h[0]+h[1]+h[1]+h[2]+h[2] : h.padEnd(6, '8');
  return [
    parseInt(full.slice(0, 2), 16) || 0,
    parseInt(full.slice(2, 4), 16) || 0,
    parseInt(full.slice(4, 6), 16) || 0
  ];
}

function rgbToHex(r, g, b) {
  const cl = v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
  return '#' + cl(r) + cl(g) + cl(b);
}

/**
 * Computes per-boss sculptural 3D contrast & tone calibration + local 3x3 relief sharpening
 * + explicit energy/rim mask classification during build time so runtime stays 60+ FPS!
 *
 * Output per packed sprite:
 *   w, h, g (string of w*h), p (palette array), ci (color index per non-space cell),
 *   em (Uint8-like packed string per non-space cell: '0'=body, '1'=silhouette rim, '2'=energy core, '3'=rim+core)
 */
function packAndCalibrateSprite(bossId, spr) {
  const { w, h, g, c } = spr;
  let minX = w, maxX = -1, minY = h, maxY = -1;
  for (let y = 0; y < h; y++) {
    const rowOff = y * w;
    for (let x = 0; x < w; x++) {
      const ch = g[rowOff + x];
      if (ch && ch !== ' ') {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < minX) return { w: 1, h: 1, g: ' ', p: ['#ffffff'], ci: [], em: '' };

  const cw = maxX - minX + 1;
  const chH = maxY - minY + 1;
  const fullColor = Array.isArray(c) && c.length === g.length;

  let nsMap = null;
  if (!fullColor && Array.isArray(c)) {
    nsMap = new Int32Array(g.length).fill(-1);
    let ptr = 0;
    for (let i = 0; i < g.length; i++) {
      if (g[i] && g[i] !== ' ') nsMap[i] = ptr++;
    }
  }

  // Extract trimmed 2D grids of chars and raw RGB/luminance
  const total = cw * chH;
  const chars = new Array(total);
  const rawR = new Float32Array(total);
  const rawG = new Float32Array(total);
  const rawB = new Float32Array(total);
  const rawLum = new Float32Array(total).fill(-1);
  const rawSat = new Float32Array(total);
  const occupied = new Uint8Array(total);
  const lumList = [];

  for (let ty = 0; ty < chH; ty++) {
    const sy = minY + ty;
    const sRow = sy * w;
    const tRow = ty * cw;
    for (let tx = 0; tx < cw; tx++) {
      const sx = minX + tx;
      const sIdx = sRow + sx;
      const tIdx = tRow + tx;
      const ch = g[sIdx] || ' ';
      chars[tIdx] = ch;
      if (ch !== ' ') {
        occupied[tIdx] = 1;
        const rawCol = fullColor
          ? (c[sIdx] || '#c8d0dc')
          : (nsMap && nsMap[sIdx] >= 0 ? (c[nsMap[sIdx]] || '#c8d0dc') : '#c8d0dc');
        const [r, gr, b] = hexToRgb(rawCol);
        rawR[tIdx] = r;
        rawG[tIdx] = gr;
        rawB[tIdx] = b;
        const lum = 0.2126 * r + 0.7152 * gr + 0.0722 * b;
        const mx = Math.max(r, gr, b);
        const mn = Math.min(r, gr, b);
        rawLum[tIdx] = lum;
        rawSat[tIdx] = mx > 1 ? (mx - mn) / mx : 0;
        lumList.push(lum);
      }
    }
  }

  // Compute per-cell luminance rank [0..1] for adaptive hybrid tone calibration
  // (Guarantees every boss has deep crevices, readable sculpted midtones, and zero blown-out white walls!)
  const occIndices = [];
  for (let i = 0; i < total; i++) {
    if (occupied[i]) occIndices.push(i);
  }
  occIndices.sort((a, b) => rawLum[a] - rawLum[b]);
  const lumRank = new Float32Array(total);
  const occCount = Math.max(1, occIndices.length - 1);
  for (let k = 0; k < occIndices.length; k++) {
    lumRank[occIndices[k]] = k / occCount;
  }

  const sortedLums = occIndices.map(i => rawLum[i]);
  const pct = q => sortedLums[Math.min(sortedLums.length - 1, Math.floor(sortedLums.length * q))] || 0;
  const p05 = pct(0.05);
  const p97 = pct(0.97);
  const span = Math.max(40, p97 - p05);

  const energyTheme = BOSS_ENERGY_COLORS[bossId] || { rim: '#93c5fd', core: '#ffffff', tint: [150, 200, 255] };
  const [tR, tG, tB] = energyTheme.tint;

  // 1. TRUE OUTER SILHOUETTE DETECTION via outside-in flood fill (BFS) on 1-cell padded empty space
  // Keeps internal dark crevices/gaps pitch dark while tracing ONLY the true outer figure silhouette!
  const pw = cw + 2, ph = chH + 2;
  const outside = new Uint8Array(pw * ph);
  const q = new Int32Array(pw * ph);
  let qHead = 0, qTail = 0;
  outside[0] = 1;
  q[qTail++] = 0;
  while (qHead < qTail) {
    const cur = q[qHead++];
    const px = cur % pw;
    const py = (cur / pw) | 0;
    const dirs = [[1,0],[-1,0],[0,1],[0,-1]];
    for (let d = 0; d < 4; d++) {
      const nx = px + dirs[d][0];
      const ny = py + dirs[d][1];
      if (nx < 0 || nx >= pw || ny < 0 || ny >= ph) continue;
      const nIdx = ny * pw + nx;
      if (outside[nIdx]) continue;
      const gx = nx - 1, gy = ny - 1;
      const isOcc = (gx >= 0 && gx < cw && gy >= 0 && gy < chH) ? occupied[gy * cw + gx] : 0;
      if (!isOcc) {
        outside[nIdx] = 1;
        q[qTail++] = nIdx;
      }
    }
  }

  const isEdge = new Uint8Array(total);
  for (let y = 0; y < chH; y++) {
    for (let x = 0; x < cw; x++) {
      const idx = y * cw + x;
      if (!occupied[idx]) continue;
      const ox = x + 1, oy = y + 1;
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

  // 2. Precompute 3x3 local micro-relief & focal Energy Score per occupied cell
  // Flat blown-out white regions have localDetail ~ 0 & sat ~ 0 -> ZERO false glow!
  // Glowing eyes, weapon runes, flames, crystals, crowns have high sat and/or sharp local peak -> crisp Energy Cores!
  const localDetails = new Float32Array(total);
  const energyScores = new Float32Array(total);
  const scoreList = [];

  for (let y = 0; y < chH; y++) {
    for (let x = 0; x < cw; x++) {
      const idx = y * cw + x;
      if (!occupied[idx]) continue;
      const ch = chars[idx];
      const lum = rawLum[idx];
      const sat = rawSat[idx];

      let nSum = 0, nCnt = 0;
      for (let dy = -1; dy <= 1; dy++) {
        const ny = y + dy;
        if (ny < 0 || ny >= chH) continue;
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx;
          if (nx < 0 || nx >= cw) continue;
          const nIdx = ny * cw + nx;
          if (occupied[nIdx]) {
            nSum += rawLum[nIdx];
            nCnt++;
          }
        }
      }
      const localAvg = nCnt > 0 ? nSum / nCnt : lum;
      const ld = lum - localAvg;
      localDetails[idx] = ld;

      const isHotGlyph = (ch === '*' || ch === '@' || ch === '+' || ch === '%' || ch === '#' || ch === '^' || ch === 'O' || ch === '0' || ch === '&');
      const relLin = Math.max(0, Math.min(1, (lum - p05) / span));
      const peakRelief = Math.max(0, ld) / 45;
      // Favor upper-body/head/weapon energy points and vivid saturated/high-relief hot spots
      const upperBias = y < chH * 0.65 ? 1.15 : 0.85;
      const sc = (sat * 0.58 + peakRelief * 0.42) * (0.45 + 0.55 * relLin) * (isHotGlyph ? 1.35 : 0.72) * upperBias;
      energyScores[idx] = sc;
      if (!isEdge[idx] && lum > 85) scoreList.push(sc);
    }
  }

  // Reserve the top ~6% highest energy-scoring internal cells as authentic Power Accumulation Cores
  scoreList.sort((a, b) => a - b);
  const coreThresh = Math.max(0.28, scoreList[Math.floor(scoreList.length * 0.94)] || 0.45);

  const palMap = new Map();
  const pal = [];
  const outCi = [];
  const outEm = [];

  for (let y = 0; y < chH; y++) {
    for (let x = 0; x < cw; x++) {
      const idx = y * cw + x;
      if (!occupied[idx]) continue;

      const ch = chars[idx];
      const r0 = rawR[idx], g0 = rawG[idx], b0 = rawB[idx];
      const lum = rawLum[idx];
      const sat = rawSat[idx];
      const localDetail = localDetails[idx];

      // Hybrid rank + linear tone coordinate [0..1]:
      // Fixes both washed-out bright sprites (Vespa/Pip/Wobble/Moonhowl) AND crushed dark sprites (Conductor/Pop/Leviathan/Thorn)!
      const relLin = Math.max(0, Math.min(1, (lum - p05) / span));
      const rank = lumRank[idx];
      const tone = 0.56 * rank + 0.44 * relLin;

      // Subtle 3D sculptural directional shading (breaks flat areas into curved volume)
      const nxPos = (x / Math.max(1, cw - 1)) - 0.5;
      const nyPos = (y / Math.max(1, chH - 1)) - 0.5;
      const formShade = (-nyPos * 14) + (-nxPos * 7) - (nxPos * nxPos + nyPos * nyPos) * 16;

      // Calibrated Sculptural 3D Body Luminance S-Curve:
      // - Bottom 22% crevices: anchored DEEP DARK (15 -> 44)
      // - Mid 58% body/armor/folds: rich sculpted midtones (44 -> 136)
      // - Top 20% passive speculars: controlled satin ceiling (136 -> 166)
      let targetLum;
      if (tone < 0.24) {
        targetLum = 15 + Math.pow(tone / 0.24, 1.15) * 30; // 15 -> 45
      } else if (tone < 0.80) {
        const t = (tone - 0.24) / 0.56;
        targetLum = 45 + Math.pow(t, 0.96) * 91; // 45 -> 136
      } else {
        const t = (tone - 0.80) / 0.20;
        targetLum = 136 + Math.pow(t, 0.90) * 30; // 136 -> 166
      }

      // Apply crisp 3x3 local micro-relief so every cloth fold, rib, crown spike, and eye pops!
      targetLum += localDetail * 0.62 + formShade * 0.48;

      const isSilhouetteRim = isEdge[idx] === 1;
      const isFocalEnergy = (!isSilhouetteRim && energyScores[idx] >= coreThresh && lum > 85);

      // Deepen sparse shadow-glyph crevices cleanly
      if (!isSilhouetteRim && !isFocalEnergy && (ch === '.' || ch === ':' || ch === '`' || ch === ',' || ch === '-')) {
        targetLum *= 0.80;
      }

      // STRICT ENERGY LIGHT DISCIPLINE:
      // Passive body stays cleanly <= 170; ONLY Energy Cores & Silhouette Rims shine brightly!
      if (isFocalEnergy) {
        targetLum = Math.max(185, Math.min(228, targetLum + 52));
      } else {
        targetLum = Math.max(14, Math.min(170, targetLum));
      }

      // Reconstruct rich RGB preserving original material hue
      let r, gr, b;
      if (lum > 3) {
        const scale = targetLum / lum;
        r = r0 * scale;
        gr = g0 * scale;
        b = b0 * scale;
      } else {
        r = targetLum * 0.84;
        gr = targetLum * 0.90;
        b = targetLum * 1.06;
      }

      // Enrich material saturation (+26% on body, +42% on focal energy cores)
      const curL = 0.2126 * r + 0.7152 * gr + 0.0722 * b;
      const satBoost = isFocalEnergy ? 1.42 : (sat < 0.14 ? 1.18 : 1.28);
      r = curL + (r - curL) * satBoost;
      gr = curL + (gr - curL) * satBoost;
      b = curL + (b - curL) * satBoost;

      // Gently tint flat achromatic white patches with subtle elemental ambient tone so they read as sculpted material
      if (sat < 0.16 && !isFocalEnergy) {
        const tintAmt = 0.16 + (1 - tone) * 0.10;
        const tLum = Math.max(1, 0.2126 * tR + 0.7152 * tG + 0.0722 * tB);
        const tScale = curL / tLum;
        r = r * (1 - tintAmt) + (tR * tScale) * tintAmt;
        gr = gr * (1 - tintAmt) + (tG * tScale) * tintAmt;
        b = b * (1 - tintAmt) + (tB * tScale) * tintAmt;
      }

      // Cool-ink deep shadow crevices slightly so 3D form separates sharply from #050608
      if (curL < 44 && !isSilhouetteRim) {
        r *= 0.86;
        gr *= 0.90;
        b *= 1.06;
      }

      // Outer Silhouette Rim: crisp elemental energy edge highlight carving out the figure silhouette
      if (isSilhouetteRim) {
        const rimMix = 0.44;
        const rimLumTarget = Math.max(138, Math.min(205, curL * 0.55 + 92));
        const tLum = Math.max(1, 0.2126 * tR + 0.7152 * tG + 0.0722 * tB);
        const rScale = rimLumTarget / tLum;
        r = r * (1 - rimMix) + (tR * rScale) * rimMix;
        gr = gr * (1 - rimMix) + (tG * rScale) * rimMix;
        b = b * (1 - rimMix) + (tB * rScale) * rimMix;
      }

      // Focal Energy Core: infuse vivid elemental core glow color
      if (isFocalEnergy) {
        const coreMix = 0.40;
        const [cR, cG, cB] = hexToRgb(energyTheme.core);
        r = r * (1 - coreMix) + cR * coreMix;
        gr = gr * (1 - coreMix) + cG * coreMix;
        b = b * (1 - coreMix) + cB * coreMix;
      }

      const hex = rgbToHex(r, gr, b);
      let pid = palMap.get(hex);
      if (pid === undefined) {
        pid = pal.length;
        palMap.set(hex, pid);
        pal.push(hex);
      }
      outCi.push(pid);

      const emCode = (isSilhouetteRim && isFocalEnergy) ? '3'
        : isFocalEnergy ? '2'
        : isSilhouetteRim ? '1'
        : '0';
      outEm.push(emCode);
    }
  }

  return {
    w: cw,
    h: chH,
    ow: w,
    oh: h,
    g: chars.join(''),
    p: pal,
    ci: outCi,
    em: outEm.join(''),
    rim: energyTheme.rim,
    core: energyTheme.core
  };
}

const packedBosses = {};
let totalGlyphs = 0;

console.log('Calibrating 3D contrast, dark crevices, satin highlights, and silhouette energy rims for 25 bosses:');
for (const [bossId, filename] of Object.entries(BOSS_FILES)) {
  const fullPath = path.join(SRC_DIR, filename);
  if (!fs.existsSync(fullPath)) {
    console.warn(`Missing file for ${bossId}: ${filename}`);
    continue;
  }
  let raw = JSON.parse(fs.readFileSync(fullPath, 'utf8'));
  if (raw.DENSE_CRYSTALWARDEN) raw = raw.DENSE_CRYSTALWARDEN;
  const packed = packAndCalibrateSprite(bossId, raw);
  packedBosses[bossId] = packed;
  totalGlyphs += packed.ci.length;

  // Quick stats
  let lums = [], rimCnt = 0, coreCnt = 0;
  for (let i = 0; i < packed.ci.length; i++) {
    const [r, gr, b] = hexToRgb(packed.p[packed.ci[i]]);
    lums.push(0.2126 * r + 0.7152 * gr + 0.0722 * b);
    const e = packed.em[i];
    if (e === '1' || e === '3') rimCnt++;
    if (e === '2' || e === '3') coreCnt++;
  }
  lums.sort((a, b) => a - b);
  const p = q => (lums[Math.floor(lums.length * q)] || 0).toFixed(0).padStart(3);
  console.log(
    `  ✓ ${bossId.padEnd(13)} ${String(packed.w+'x'+packed.h).padEnd(7)} ` +
    `p05=${p(0.05)} p50=${p(0.50)} p95=${p(0.95)} ` +
    `rim=${(rimCnt/packed.ci.length*100).toFixed(0).padStart(2)}% core=${(coreCnt/packed.ci.length*100).toFixed(0).padStart(2)}%`
  );
}

// Include King Wobble Arm B combat poses calibrated with the same pipeline
const wobbleArmBPath = path.join(SRC_DIR, 'wobble-arm-b-sprites-12_6b59054e.json');
const wobblePoses = {};
if (fs.existsSync(wobbleArmBPath)) {
  const wb = JSON.parse(fs.readFileSync(wobbleArmBPath, 'utf8'));
  const wanted = [
    'DENSE_WOBBLE_A03_03_RELEASE_THROW',
    'DENSE_WOBBLE_A06_01_HOIST_WINDUP',
    'DENSE_WOBBLE_A06_02_SLAM_01',
    'DENSE_WOBBLE_A07_07_BAT_TOMATO_CONTACT'
  ];
  for (const k of wanted) {
    if (wb[k]) {
      wobblePoses[k] = packAndCalibrateSprite('wobble', wb[k]);
      console.log(`  ✓ wobble pose ${k} (${wobblePoses[k].w}x${wobblePoses[k].h})`);
    }
  }
}

const outJs = `/* KIZUNA — Calibrated 3D-Lit Pure Monospace 128x74 Micro-ASCII Boss Registry (v2.0)
 * - 25 Unique Bosses • Zero Pixel Underlay (pixelUnderlayAlpha = 0.0)
 * - Sculptural Contrast Normalization: deep dark crevices + lifted midtones + tamed non-energy highlights
 * - Dedicated Silhouette Rim & Energy Accumulation Pass: bright/emitting light strictly represents
 *   elemental energy accumulation and carves out the boss's silhouette from dark arena space!
 */
(function() {
  const root = typeof window !== 'undefined' ? window : globalThis;

  root.KIZUNA_PURE_ASCII_BOSSES = ${JSON.stringify(packedBosses)};
  root.KIZUNA_WOBBLE_POSES = ${JSON.stringify(wobblePoses)};

  const bodyCache = new Map();
  const energyCache = new Map();
  const flashCache = new Map();

  function bakeLayers(key, spr, cellW, cellH) {
    const cacheKey = key + '_' + cellW + 'x' + cellH;
    if (bodyCache.has(cacheKey)) {
      return {
        body: bodyCache.get(cacheKey),
        energy: energyCache.get(cacheKey),
        flash: flashCache.get(cacheKey)
      };
    }

    const cw = spr.w * cellW;
    const ch = spr.h * cellH;
    const fontStr = 'bold ' + Math.round(cellH * 0.94) + 'px "JetBrains Mono", "DejaVu Sans Mono", "Courier New", monospace';

    // 1. Sculpted 3D Body Volume Canvas (pixelUnderlayAlpha = 0.0)
    const bodyCv = document.createElement('canvas');
    bodyCv.width = cw;
    bodyCv.height = ch;
    const bCtx = bodyCv.getContext('2d');
    bCtx.clearRect(0, 0, cw, ch);
    bCtx.font = fontStr;
    bCtx.textAlign = 'center';
    bCtx.textBaseline = 'middle';

    // 2. Dedicated Silhouette Rim + Energy Core Canvas (bright emitting colors ONLY!)
    const energyCv = document.createElement('canvas');
    energyCv.width = cw;
    energyCv.height = ch;
    const eCtx = energyCv.getContext('2d');
    eCtx.clearRect(0, 0, cw, ch);
    eCtx.font = fontStr;
    eCtx.textAlign = 'center';
    eCtx.textBaseline = 'middle';

    // 3. Instant Hit-Flash White Silhouette Canvas
    const flashCv = document.createElement('canvas');
    flashCv.width = cw;
    flashCv.height = ch;
    const fCtx = flashCv.getContext('2d');
    fCtx.clearRect(0, 0, cw, ch);
    fCtx.font = fontStr;
    fCtx.textAlign = 'center';
    fCtx.textBaseline = 'middle';
    fCtx.fillStyle = '#ffffff';

    const g = spr.g;
    const p = spr.p;
    const ci = spr.ci;
    const em = spr.em || '';
    const w = spr.w;
    const h = spr.h;
    const rimCol = spr.rim || '#93c5fd';
    const coreCol = spr.core || '#ffffff';
    let cPtr = 0;

    // Pass 1: Pure Monospace Body + Flash + Energy/Rim Collection
    for (let y = 0; y < h; y++) {
      const py = y * cellH + cellH * 0.54;
      const rowOff = y * w;
      for (let x = 0; x < w; x++) {
        const chGlyph = g[rowOff + x];
        if (!chGlyph || chGlyph === ' ') continue;
        const px = x * cellW + cellW * 0.5;
        const col = p[ci[cPtr]] || '#b8c4d4';
        const emTag = em[cPtr] || '0';
        cPtr++;

        // Draw crisp calibrated body glyph
        bCtx.fillStyle = col;
        bCtx.fillText(chGlyph, px, py);

        // Draw hit-flash glyph
        fCtx.fillText(chGlyph, px, py);

        // Draw Silhouette Rim & Focal Energy Cores onto dedicated Emissive Canvas
        if (emTag === '1') {
          // Outer Silhouette Contour Rim: tight elemental outline glow carving silhouette from dark void
          eCtx.save();
          eCtx.shadowColor = rimCol;
          eCtx.shadowBlur = Math.max(4, Math.round(cellH * 0.55));
          eCtx.fillStyle = rimCol;
          eCtx.globalAlpha = 0.88;
          eCtx.fillText(chGlyph, px, py);
          eCtx.restore();
        } else if (emTag === '2') {
          // Internal Energy Accumulation Core (eyes, weapon, crown, elemental runes)
          eCtx.save();
          eCtx.shadowColor = rimCol;
          eCtx.shadowBlur = Math.max(5, Math.round(cellH * 0.70));
          eCtx.fillStyle = coreCol;
          eCtx.globalAlpha = 0.92;
          eCtx.fillText(chGlyph, px, py);
          eCtx.restore();
        } else if (emTag === '3') {
          // Peak Silhouette + Energy Core Intersection
          eCtx.save();
          eCtx.shadowColor = rimCol;
          eCtx.shadowBlur = Math.max(6, Math.round(cellH * 0.85));
          eCtx.fillStyle = coreCol;
          eCtx.globalAlpha = 1.0;
          eCtx.fillText(chGlyph, px, py);
          eCtx.restore();
        }
      }
    }

    bodyCache.set(cacheKey, bodyCv);
    energyCache.set(cacheKey, energyCv);
    flashCache.set(cacheKey, flashCv);
    return { body: bodyCv, energy: energyCv, flash: flashCv };
  }

  root.getPureAsciiBossCanvas = function(bossId, opts) {
    const spr = root.KIZUNA_PURE_ASCII_BOSSES[bossId];
    if (!spr) return null;
    const o = opts || {};
    const layers = bakeLayers(bossId, spr, o.cellW || 7, o.cellH || 12);
    return o.whiteFlash ? layers.flash : layers.body;
  };

  /**
   * Renders a calibrated 3D-shaded pure monospace ASCII boss sprite with dynamic
   * Silhouette Rim-Lighting and Energy/Power Accumulation!
   *
   * opts:
   *   energyCharge (0.0..1.0): controls bright emitting energy & silhouette rim power!
   *     - Idle: ~0.32 (crisp silhouette definition, calm moody body)
   *     - Windup/Telegraph/Load: 0.65..1.0 (surging power accumulation illuminating silhouette & energy cores!)
   *     - Recovery: ~0.18 (visibly drained energy)
   *   whiteFlash (bool): instant damage hit-flash
   *   cellW / cellH: optional bake resolution (auto-chooses crisp mip if omitted)
   */
  root.drawPureAsciiBoss = function(ctx, bossId, cx, cy, targetH, opts) {
    const spr = root.KIZUNA_PURE_ASCII_BOSSES[bossId];
    if (!spr) return false;
    const o = opts || {};

    // Auto-select crisp cell mip matched to targetH so glyphs stay ultra-sharp without stroke shredding!
    let cellW = o.cellW;
    let cellH = o.cellH;
    if (!cellW || !cellH) {
      if (targetH <= 180) {
        cellW = 5; cellH = 9;   // Crisp arena mip (~360x610 -> high-quality supersampled draw)
      } else {
        cellW = 8; cellH = 14;  // Ultra-crisp previewer & 2x loupe mip
      }
    }

    const layers = bakeLayers(bossId, spr, cellW, cellH);
    const scale = targetH / layers.body.height;
    const dw = Math.round(layers.body.width * scale);
    const dh = Math.round(targetH);
    const dx = -Math.round(dw / 2);
    const dy = -Math.round(dh / 2);

    ctx.save();
    // High-quality supersampled downscale preserves every thin monospace glyph stroke cleanly
    // (pixelated projectiles still keep imageSmoothingEnabled = false separately!)
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.translate(Math.round(cx), Math.round(cy));
    if (o.flipX) ctx.scale(-1, 1);
    if (o.scaleX || o.scaleY) ctx.scale(o.scaleX || 1, o.scaleY || 1);
    if (o.rotation) ctx.rotate(o.rotation);

    if (o.whiteFlash) {
      ctx.drawImage(layers.flash, dx, dy, dw, dh);
      ctx.restore();
      return true;
    }

    // Pass 1: Sculpted 3D-lit Pure Monospace Body Volume (rich dark crevices + balanced midtones)
    ctx.drawImage(layers.body, dx, dy, dw, dh);

    // Pass 2: Energy Accumulation & Silhouette Rim-Light (bright emitting colors strictly represent energy!)
    const charge = Math.max(0.08, Math.min(1.0, o.energyCharge !== undefined ? o.energyCharge : 0.38));
    ctx.globalCompositeOperation = 'lighter';

    // 2a. Crisp Silhouette Rim & Energy Core Highlight
    ctx.globalAlpha = Math.min(1.0, 0.28 + charge * 0.72);
    ctx.drawImage(layers.energy, dx, dy, dw, dh);

    // 2b. Power Accumulation Surge (activates strongly during attack Telegraph / Load / Release!)
    if (charge > 0.52) {
      const surge = (charge - 0.52) / 0.48; // 0..1
      ctx.globalAlpha = surge * 0.70;
      ctx.shadowColor = spr.rim || '#ffffff';
      ctx.shadowBlur = Math.round(6 + surge * 14);
      ctx.drawImage(layers.energy, dx, dy, dw, dh);
    }

    ctx.restore();
    return true;
  };
})();
`;

fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
fs.writeFileSync(OUT_FILE, outJs);
const kb = (fs.statSync(OUT_FILE).size / 1024).toFixed(1);
console.log(`\n✓ Built ${OUT_FILE} (${kb} KB, ${Object.keys(packedBosses).length} bosses, ${totalGlyphs} calibrated pure ASCII glyphs)`);
