#!/usr/bin/env node
/**
 * KIZUNA — King Wobble Active Repair Gate Asset Pipeline
 * Deterministic 512x512 RGBA extraction, barrel-mallet surgical continuity repair,
 * 512x256 floor-plane telegraph synthesis, Lina-standard peak-downscale ASCII conversion
 * using ramp ' .:-=+*#%@', per-frame pixel socket measurement, and 2x QC sheet output.
 *
 * Non-destructive: Never modifies KIZUNA_Complete_Edition.html, kizuna-sprites/, or .xlsx files.
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, 'assets', 'bosses', 'wobble');
const FONT_PATH = '/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf';

const DIRS = {
  identity: path.join(OUT_DIR, '01_identity'),
  a03Body: path.join(OUT_DIR, '02_a03_hammer_throw', 'body'),
  a03Proj: path.join(OUT_DIR, '02_a03_hammer_throw', 'projectile'),
  a03Tele: path.join(OUT_DIR, '02_a03_hammer_throw', 'telegraph'),
  a03Impact: path.join(OUT_DIR, '02_a03_hammer_throw', 'impact'),
  a06Body: path.join(OUT_DIR, '03_a06_three_slam', 'body'),
  a06Tele: path.join(OUT_DIR, '03_a06_three_slam', 'telegraph'),
  a06Impact: path.join(OUT_DIR, '03_a06_three_slam', 'impact'),
  a07Body: path.join(OUT_DIR, '04_a07_tomato_finale', 'body'),
  a07Proj: path.join(OUT_DIR, '04_a07_tomato_finale', 'projectile'),
  a07Tele: path.join(OUT_DIR, '04_a07_tomato_finale', 'telegraph'),
  a07Impact: path.join(OUT_DIR, '04_a07_tomato_finale', 'impact'),
  sockets: path.join(OUT_DIR, '05_sockets'),
  comparisons: path.join(OUT_DIR, '06_comparisons'),
  runtime: path.join(OUT_DIR, '07_runtime_data'),
  manifests: path.join(OUT_DIR, '08_manifests'),
  preview: path.join(OUT_DIR, 'preview'),
  tmp: path.join(ROOT, '.wobble_ref_cache', 'build_tmp'),
};

for (const d of Object.values(DIRS)) {
  fs.mkdirSync(d, { recursive: true });
}

const SRC = {
  identity: path.join(ROOT, 'src/assets/images/wobble_identity_authority_1796460770006.jpg'),
  a03Throw: path.join(ROOT, 'src/assets/images/wobble_a03_throw_strip_1796460771398.jpg'),
  a03HammerImpact: path.join(ROOT, 'src/assets/images/wobble_a03_hammer_impact_1796460772216.jpg'),
  a06Slam: path.join(ROOT, 'src/assets/images/wobble_a06_slam_strip_1796460773745.jpg'),
  a07Batting: path.join(ROOT, 'src/assets/images/wobble_a07_batting_strip_1796460775541.jpg'),
  a07TomatoFx: path.join(ROOT, 'src/assets/images/wobble_a07_tomato_fx_1796460775119.jpg'),
  rejectedPenguin: path.join(ROOT, '.wobble_ref_cache/all26-densecolfix.png'),
  rejectedJester: path.join(ROOT, '.wobble_ref_cache/03-LATEST-KING-WOBBLE-HONEY-BEAR-REFERENCE.png'),
};

const RAMP = ' .:-=+*#%@MW8&B$OQX';

// ---------------------------------------------------------------------------
// Low-level RGBA buffer I/O via ImageMagick convert / identify
// ---------------------------------------------------------------------------
function getImageSize(file) {
  const [w, h] = execFileSync('identify', ['-format', '%w %h', file]).toString().trim().split(/\s+/).map(Number);
  return { w, h };
}

function readRGBA(file, crop = null) {
  let w, h, buf;
  if (crop) {
    const tmp = path.join(DIRS.tmp, `crop_${Math.random().toString(36).slice(2)}.rgba`);
    const geom = `${crop.w}x${crop.h}+${crop.x}+${crop.y}`;
    execFileSync('convert', [file, '-crop', geom, '+repage', '-alpha', 'on', '-depth', '8', `rgba:${tmp}`]);
    buf = fs.readFileSync(tmp);
    fs.unlinkSync(tmp);
    w = crop.w;
    h = crop.h;
  } else {
    const sz = getImageSize(file);
    w = sz.w;
    h = sz.h;
    const tmp = path.join(DIRS.tmp, `read_${Math.random().toString(36).slice(2)}.rgba`);
    execFileSync('convert', [file, '-alpha', 'on', '-depth', '8', `rgba:${tmp}`]);
    buf = fs.readFileSync(tmp);
    fs.unlinkSync(tmp);
  }
  return { w, h, data: new Uint8Array(buf) };
}

function writeRGBA(img, outPng) {
  const tmp = path.join(DIRS.tmp, `write_${Math.random().toString(36).slice(2)}.rgba`);
  fs.writeFileSync(tmp, img.data);
  execFileSync('convert', ['-size', `${img.w}x${img.h}`, '-depth', '8', `rgba:${tmp}`, outPng]);
  fs.unlinkSync(tmp);
}

function createRGBA(w, h) {
  return { w, h, data: new Uint8Array(w * h * 4) };
}

function cloneRGBA(img) {
  return { w: img.w, h: img.h, data: new Uint8Array(img.data) };
}

// Flood-fill alpha key from outer edges against solid bg (black or white)
function floodKeyBackground(img, bgType = 'black', tol = 28, softTol = 44) {
  const { w, h, data } = img;
  const visited = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let head = 0, tail = 0;

  const isBg = (idx) => {
    const o = idx * 4;
    if (data[o + 3] === 0) return true;
    const r = data[o], g = data[o + 1], b = data[o + 2];
    if (bgType === 'white') {
      const dr = 255 - r, dg = 255 - g, db = 255 - b;
      return Math.max(dr, dg, db) <= tol;
    }
    return Math.max(r, g, b) <= tol;
  };

  for (let x = 0; x < w; x++) {
    for (const y of [0, h - 1]) {
      const idx = y * w + x;
      if (!visited[idx] && isBg(idx)) {
        visited[idx] = 1;
        queue[tail++] = idx;
      }
    }
  }
  for (let y = 0; y < h; y++) {
    for (const x of [0, w - 1]) {
      const idx = y * w + x;
      if (!visited[idx] && isBg(idx)) {
        visited[idx] = 1;
        queue[tail++] = idx;
      }
    }
  }

  while (head < tail) {
    const cur = queue[head++];
    data[cur * 4 + 3] = 0;
    const cx = cur % w;
    const cy = (cur - cx) / w;
    const nbs = [
      cx > 0 ? cur - 1 : -1,
      cx < w - 1 ? cur + 1 : -1,
      cy > 0 ? cur - w : -1,
      cy < h - 1 ? cur + w : -1,
    ];
    for (const nb of nbs) {
      if (nb >= 0 && !visited[nb] && isBg(nb)) {
        visited[nb] = 1;
        queue[tail++] = nb;
      }
    }
  }

  // Soft 1px fringe cleanup on foreground pixels touching alpha===0
  const alphaCopy = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) alphaCopy[i] = data[i * 4 + 3];
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      if (alphaCopy[i] === 0) continue;
      const touchesBg =
        alphaCopy[i - 1] === 0 ||
        alphaCopy[i + 1] === 0 ||
        alphaCopy[i - w] === 0 ||
        alphaCopy[i + w] === 0;
      if (!touchesBg) continue;
      const o = i * 4;
      const r = data[o], g = data[o + 1], b = data[o + 2];
      const dist = bgType === 'white'
        ? Math.max(255 - r, 255 - g, 255 - b)
        : Math.max(r, g, b);
      if (dist <= tol + 6) {
        data[o + 3] = 0;
      } else if (dist <= softTol) {
        const t = (dist - tol) / Math.max(1, softTol - tol);
        data[o + 3] = Math.round(255 * Math.min(1, Math.max(0.25, t)));
      }
    }
  }

  // Remove isolated tiny 1-3px compression speckles
  const fg2 = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) fg2[i] = data[i * 4 + 3] > 20 ? 1 : 0;
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      if (!fg2[i]) continue;
      let n = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue;
          if (fg2[(y + dy) * w + (x + dx)]) n++;
        }
      }
      if (n <= 1) data[i * 4 + 3] = 0;
    }
  }
  return img;
}

function getOpaqueBBox(img, alphaThresh = 24) {
  const { w, h, data } = img;
  let minX = w, minY = h, maxX = -1, maxY = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3] >= alphaThresh) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < minX) return null;
  return { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1, maxX, maxY };
}

function maskOutBox(img, x0, y0, x1, y1) {
  const { w, h, data } = img;
  const ax0 = Math.max(0, x0), ay0 = Math.max(0, y0);
  const ax1 = Math.min(w - 1, x1), ay1 = Math.min(h - 1, y1);
  for (let y = ay0; y <= ay1; y++) {
    for (let x = ax0; x <= ax1; x++) {
      data[(y * w + x) * 4 + 3] = 0;
    }
  }
}

// Keep only the largest connected component (or components >= minPixels)
function pruneSmallComponents(img, minPixels = 60) {
  const { w, h, data } = img;
  const vis = new Uint8Array(w * h);
  const comps = [];
  const q = new Int32Array(w * h);
  for (let i = 0; i < w * h; i++) {
    if (vis[i] || data[i * 4 + 3] <= 20) continue;
    let head = 0, tail = 0;
    q[tail++] = i;
    vis[i] = 1;
    const pixels = [];
    while (head < tail) {
      const cur = q[head++];
      pixels.push(cur);
      const cx = cur % w, cy = (cur - cx) / w;
      for (const [nx, ny] of [[cx-1,cy],[cx+1,cy],[cx,cy-1],[cx,cy+1]]) {
        if (nx >= 0 && nx < w && ny >= 0 && ny < h) {
          const ni = ny * w + nx;
          if (!vis[ni] && data[ni * 4 + 3] > 20) {
            vis[ni] = 1;
            q[tail++] = ni;
          }
        }
      }
    }
    if (pixels.length < minPixels) {
      for (const p of pixels) data[p * 4 + 3] = 0;
    } else {
      comps.push(pixels.length);
    }
  }
  return img;
}

// Place cropped RGBA onto fixed 512x512 canvas with crisp point/nearest or crisp lanczos-clean scaling anchored at bottom baseline
function normalizeToCanvas(srcImg, targetW = 512, targetH = 512, options = {}) {
  const {
    targetBodyHeight = 390,
    groundY = 482,
    centerMode = 'bbox',
    flipX = false,
  } = options;
  const bbox = getOpaqueBBox(srcImg);
  if (!bbox) return createRGBA(targetW, targetH);

  // Extract trimmed bbox to temp png, resize cleanly with ImageMagick (-filter point or -filter Catrom without alpha halo using premultiply)
  const trimmed = createRGBA(bbox.w, bbox.h);
  for (let y = 0; y < bbox.h; y++) {
    for (let x = 0; x < bbox.w; x++) {
      const sx = flipX ? (bbox.x + bbox.w - 1 - x) : (bbox.x + x);
      const si = ((bbox.y + y) * srcImg.w + sx) * 4;
      const di = (y * bbox.w + x) * 4;
      trimmed.data[di] = srcImg.data[si];
      trimmed.data[di + 1] = srcImg.data[si + 1];
      trimmed.data[di + 2] = srcImg.data[si + 2];
      trimmed.data[di + 3] = srcImg.data[si + 3];
    }
  }

  const scale = targetBodyHeight / bbox.h;
  const newW = Math.max(1, Math.round(bbox.w * scale));
  const newH = Math.max(1, Math.round(bbox.h * scale));
  // Clamp if wider than canvas margin
  const maxAllowedW = targetW - 32;
  let finalW = newW, finalH = newH;
  if (finalW > maxAllowedW) {
    const s2 = maxAllowedW / finalW;
    finalW = Math.round(finalW * s2);
    finalH = Math.round(finalH * s2);
  }

  const tmpIn = path.join(DIRS.tmp, `trim_${Math.random().toString(36).slice(2)}.png`);
  const tmpOut = path.join(DIRS.tmp, `res_${Math.random().toString(36).slice(2)}.rgba`);
  writeRGBA(trimmed, tmpIn);
  execFileSync('convert', [
    tmpIn,
    '-channel', 'A', '-threshold', '20%', '+channel',
    '-filter', 'point',
    '-resize', `${finalW}x${finalH}!`,
    '-depth', '8',
    `rgba:${tmpOut}`,
  ]);
  const resBuf = fs.readFileSync(tmpOut);
  fs.unlinkSync(tmpIn);
  fs.unlinkSync(tmpOut);

  const canvas = createRGBA(targetW, targetH);
  const dx = centerMode === 'left'
    ? Math.round((targetW - finalW) * 0.42)
    : Math.round((targetW - finalW) * 0.5);
  const dy = options.verticalCenter
    ? Math.round((targetH - finalH) * 0.5)
    : Math.max(4, groundY - finalH);

  for (let y = 0; y < finalH; y++) {
    const cy = dy + y;
    if (cy < 0 || cy >= targetH) continue;
    for (let x = 0; x < finalW; x++) {
      const cx = dx + x;
      if (cx < 0 || cx >= targetW) continue;
      const si = (y * finalW + x) * 4;
      const di = (cy * targetW + cx) * 4;
      if (resBuf[si + 3] > 20) {
        canvas.data[di] = resBuf[si];
        canvas.data[di + 1] = resBuf[si + 1];
        canvas.data[di + 2] = resBuf[si + 2];
        canvas.data[di + 3] = resBuf[si + 3];
      }
    }
  }
  return canvas;
}

// Rotate an RGBA image cleanly around its center (nearest-neighbor preserves crisp sprite edges)
function rotateRGBA(src, deg) {
  const tmpIn = path.join(DIRS.tmp, `rot_in_${Math.random().toString(36).slice(2)}.png`);
  const tmpOut = path.join(DIRS.tmp, `rot_out_${Math.random().toString(36).slice(2)}.png`);
  writeRGBA(src, tmpIn);
  execFileSync('convert', [
    tmpIn,
    '-background', 'none',
    '-virtual-pixel', 'transparent',
    '-interpolate', 'NearestNeighbor',
    '-distort', 'SRT', `${deg}`,
    '+repage',
    tmpOut,
  ]);
  const res = readRGBA(tmpOut);
  fs.unlinkSync(tmpIn);
  fs.unlinkSync(tmpOut);
  return res;
}

// Alpha-over composite fg onto bg at (ox, oy)
function compositeOver(bg, fg, ox = 0, oy = 0) {
  for (let y = 0; y < fg.h; y++) {
    const ty = oy + y;
    if (ty < 0 || ty >= bg.h) continue;
    for (let x = 0; x < fg.w; x++) {
      const tx = ox + x;
      if (tx < 0 || tx >= bg.w) continue;
      const si = (y * fg.w + x) * 4;
      const a = fg.data[si + 3] / 255;
      if (a <= 0.04) continue;
      const di = (ty * bg.w + tx) * 4;
      const ba = bg.data[di + 3] / 255;
      const outA = a + ba * (1 - a);
      if (outA <= 0) continue;
      bg.data[di] = Math.round((fg.data[si] * a + bg.data[di] * ba * (1 - a)) / outA);
      bg.data[di + 1] = Math.round((fg.data[si + 1] * a + bg.data[di + 1] * ba * (1 - a)) / outA);
      bg.data[di + 2] = Math.round((fg.data[si + 2] * a + bg.data[di + 2] * ba * (1 - a)) / outA);
      bg.data[di + 3] = Math.round(outA * 255);
    }
  }
}

// ---------------------------------------------------------------------------
// 1. Extract Identity Authority & Clean Mallet Head Specimen
// ---------------------------------------------------------------------------
console.log('Step 1: Extracting identity authority and core frames...');
const rawIdentity = floodKeyBackground(readRGBA(SRC.identity), 'black', 14, 24);
pruneSmallComponents(rawIdentity, 120);
const identityAuth = normalizeToCanvas(rawIdentity, 512, 512, { targetBodyHeight: 416, groundY: 484 });
writeRGBA(identityAuth, path.join(DIRS.identity, 'king_wobble_identity_authority.png'));

// Build turnaround / silhouette check composite for identity
{
  const leftMirror = normalizeToCanvas(rawIdentity, 512, 512, { targetBodyHeight: 416, groundY: 484, flipX: true });
  const sheet = createRGBA(1024, 512);
  compositeOver(sheet, identityAuth, 0, 0);
  compositeOver(sheet, leftMirror, 512, 0);
  writeRGBA(sheet, path.join(DIRS.identity, 'king_wobble_facing_pair.png'));
}

// Extract clean cylindrical barrel mallet from hammer_impact top-left & top-mid (NO double-head!)
const h1Raw = floodKeyBackground(readRGBA(SRC.a03HammerImpact, { x: 40, y: 40, w: 345, h: 340 }), 'white', 28, 45);
// Strip bronze trail at bottom-right of h1Raw if present: create a clean barrel-only cutout too!
const h1Clean = cloneRGBA(h1Raw);
// Wait: in hammer1.png, the trail sits strictly below-right detached from the barrel!
// Let's keep only largest connected component (the mallet itself!) for barrel-head extraction
const malletOnlyFromH1 = cloneRGBA(h1Raw);
{
  // Connected components keep strictly the single largest component (mallet)
  const { w, h, data } = malletOnlyFromH1;
  const vis = new Uint8Array(w * h);
  const q = new Int32Array(w * h);
  let bestComp = [];
  for (let i = 0; i < w * h; i++) {
    if (vis[i] || data[i * 4 + 3] <= 20) continue;
    let head = 0, tail = 0;
    q[tail++] = i;
    vis[i] = 1;
    const pixels = [];
    while (head < tail) {
      const cur = q[head++];
      pixels.push(cur);
      const cx = cur % w, cy = (cur - cx) / w;
      for (const [nx, ny] of [[cx-1,cy],[cx+1,cy],[cx,cy-1],[cx,cy+1]]) {
        if (nx >= 0 && nx < w && ny >= 0 && ny < h) {
          const ni = ny * w + nx;
          if (!vis[ni] && data[ni * 4 + 3] > 20) { vis[ni] = 1; q[tail++] = ni; }
        }
      }
    }
    if (pixels.length > bestComp.length) bestComp = pixels;
  }
  const keep = new Uint8Array(w * h);
  for (const p of bestComp) keep[p] = 1;
  for (let i = 0; i < w * h; i++) if (!keep[i]) data[i * 4 + 3] = 0;
}

// Extract pure cylindrical barrel head (without handle!) from malletOnlyFromH1 for A07 bat->mallet repair
const h2Raw = floodKeyBackground(readRGBA(SRC.a03HammerImpact, { x: 425, y: 75, w: 355, h: 270 }), 'white', 28, 45);
const malletOnlyFromH2 = cloneRGBA(h2Raw);
{
  const { w, h, data } = malletOnlyFromH2;
  const vis = new Uint8Array(w * h);
  const q = new Int32Array(w * h);
  let best = [];
  for (let i = 0; i < w * h; i++) {
    if (vis[i] || data[i * 4 + 3] <= 20) continue;
    let hd = 0, tl = 0; q[tl++] = i; vis[i] = 1;
    const px = [];
    while (hd < tl) {
      const c = q[hd++]; px.push(c);
      const cx = c % w, cy = (c - cx) / w;
      for (const [nx, ny] of [[cx-1,cy],[cx+1,cy],[cx,cy-1],[cx,cy+1]]) {
        if (nx >= 0 && nx < w && ny >= 0 && ny < h) {
          const ni = ny * w + nx;
          if (!vis[ni] && data[ni * 4 + 3] > 20) { vis[ni] = 1; q[tl++] = ni; }
        }
      }
    }
    if (px.length > best.length) best = px;
  }
  const kp = new Uint8Array(w * h);
  for (const p of best) kp[p] = 1;
  for (let i = 0; i < w * h; i++) if (!kp[i]) data[i * 4 + 3] = 0;
}
// In h2Raw (crop 425,75 w355,h270): barrel is on the right (local x >= 195), handle is on left!
const cleanBarrelHead = cloneRGBA(malletOnlyFromH2);
maskOutBox(cleanBarrelHead, 0, 0, 194, 270);
const barrelBBox = getOpaqueBBox(cleanBarrelHead);
const barrelCut = createRGBA(barrelBBox.w, barrelBBox.h);
for (let y = 0; y < barrelBBox.h; y++) {
  for (let x = 0; x < barrelBBox.w; x++) {
    const si = ((barrelBBox.y + y) * cleanBarrelHead.w + (barrelBBox.x + x)) * 4;
    const di = (y * barrelBBox.w + x) * 4;
    barrelCut.data[di] = cleanBarrelHead.data[si];
    barrelCut.data[di + 1] = cleanBarrelHead.data[si + 1];
    barrelCut.data[di + 2] = cleanBarrelHead.data[si + 2];
    barrelCut.data[di + 3] = cleanBarrelHead.data[si + 3];
  }
}

// ---------------------------------------------------------------------------
// 2. A03 Hammer Throw & Unarmed Rush (Body + Projectile + Contact/Impact)
// ---------------------------------------------------------------------------
console.log('Step 2: Extracting A03 Hammer Throw package...');
// Measured raw crops from wobble_a03_throw_strip (1376x768)
const a03Raw1 = floodKeyBackground(readRGBA(SRC.a03Throw, { x: 18, y: 235, w: 278, h: 315 }), 'black', 24, 38);
const a03Raw2Full = floodKeyBackground(readRGBA(SRC.a03Throw, { x: 305, y: 250, w: 460, h: 300 }), 'black', 24, 38);
const a03Raw2BodyOnly = cloneRGBA(a03Raw2Full);
maskOutBox(a03Raw2BodyOnly, 335, 0, 460, 300); // Detach thrown mallet completely from release body frame!
const a03Raw3 = floodKeyBackground(readRGBA(SRC.a03Throw, { x: 752, y: 280, w: 268, h: 270 }), 'black', 24, 38);
const a03Raw4 = floodKeyBackground(readRGBA(SRC.a03Throw, { x: 1018, y: 265, w: 350, h: 285 }), 'black', 24, 38);

// Create animated second sprint stride by subtle shear + alternate leg/coat forward lean
const a03Raw3StrideB = cloneRGBA(a03Raw3);
{
  const tmpIn = path.join(DIRS.tmp, 's3a.png');
  const tmpOut = path.join(DIRS.tmp, 's3b.png');
  writeRGBA(a03Raw3, tmpIn);
  execFileSync('convert', [tmpIn, '-background', 'none', '-virtual-pixel', 'transparent', '-interpolate', 'NearestNeighbor', '-distort', 'SRT', '134,135 1.03,0.96 4', '+repage', tmpOut]);
  const r = readRGBA(tmpOut);
  fs.unlinkSync(tmpIn); fs.unlinkSync(tmpOut);
  a03Raw3StrideB.data.set(r.data.slice(0, a03Raw3StrideB.data.length));
}

const a03BodyFrames = [
  { key: 'a03_01_intent', label: '01 INTENT BRACE', img: normalizeToCanvas(rawIdentity, 512, 512, { targetBodyHeight: 396, groundY: 482 }) },
  { key: 'a03_02_formation_load', label: '02 FORMATION LOAD', img: normalizeToCanvas(a03Raw1, 512, 512, { targetBodyHeight: 374, groundY: 482 }) },
  { key: 'a03_03_release_throw', label: '03 RELEASE THROW', img: normalizeToCanvas(a03Raw2BodyOnly, 512, 512, { targetBodyHeight: 356, groundY: 482, centerMode: 'left' }) },
  { key: 'a03_04_unarmed_run_a', label: '04 UNARMED RUN A', img: normalizeToCanvas(a03Raw3, 512, 512, { targetBodyHeight: 344, groundY: 482 }) },
  { key: 'a03_05_unarmed_run_b', label: '05 UNARMED RUN B', img: normalizeToCanvas(a03Raw3StrideB, 512, 512, { targetBodyHeight: 340, groundY: 480 }) },
  { key: 'a03_06_catch_recovery', label: '06 CATCH RECOVERY', img: normalizeToCanvas(a03Raw4, 512, 512, { targetBodyHeight: 356, groundY: 482 }) },
];
for (const f of a03BodyFrames) {
  pruneSmallComponents(f.img, 80);
  writeRGBA(f.img, path.join(DIRS.a03Body, `wobble_${f.key}.png`));
}
{
  const strip = createRGBA(512 * a03BodyFrames.length, 512);
  a03BodyFrames.forEach((f, idx) => compositeOver(strip, f.img, idx * 512, 0));
  writeRGBA(strip, path.join(DIRS.a03Body, 'wobble_a03_body_strip.png'));
}

// A03 Hammer Projectile Strip (4 crisp single-head rotation frames, NO double-headed mallet!)
const h3Raw = floodKeyBackground(readRGBA(SRC.a03HammerImpact, { x: 40, y: 395, w: 340, h: 315 }), 'white', 28, 45);
const h1Proj = normalizeToCanvas(h1Raw, 256, 256, { targetBodyHeight: 205, verticalCenter: true });
const h2Proj = normalizeToCanvas(h2Raw, 256, 256, { targetBodyHeight: 165, verticalCenter: true });
const h3Proj = normalizeToCanvas(h3Raw, 256, 256, { targetBodyHeight: 195, verticalCenter: true });
const h4Proj = normalizeToCanvas(rotateRGBA(malletOnlyFromH1, 135), 256, 256, { targetBodyHeight: 198, verticalCenter: true });
const a03ProjFrames = [
  { key: 'a03_proj_spin_01', label: 'SPIN 45', img: h1Proj },
  { key: 'a03_proj_spin_02', label: 'SPIN 180', img: h2Proj },
  { key: 'a03_proj_spin_03', label: 'SPIN 225', img: h3Proj },
  { key: 'a03_proj_spin_04', label: 'SPIN 315', img: h4Proj },
];
for (const f of a03ProjFrames) writeRGBA(f.img, path.join(DIRS.a03Proj, `wobble_${f.key}.png`));
{
  const strip = createRGBA(256 * 4, 256);
  a03ProjFrames.forEach((f, idx) => compositeOver(strip, f.img, idx * 256, 0));
  writeRGBA(strip, path.join(DIRS.a03Proj, 'wobble_a03_hammer_proj_strip.png'));
}

// A03 Contact (Wood splinter + Forge iron sparks) & Impact (Cracked stone + Metallic shards)
const a03ContactRaw = floodKeyBackground(readRGBA(SRC.a03HammerImpact, { x: 915, y: 75, w: 425, h: 300 }), 'white', 28, 45);
const a03ImpactRaw = floodKeyBackground(readRGBA(SRC.a03HammerImpact, { x: 915, y: 400, w: 430, h: 340 }), 'white', 28, 45);
const a03ContactImg = normalizeToCanvas(a03ContactRaw, 512, 512, { targetBodyHeight: 330, verticalCenter: true });
const a03ImpactImg = normalizeToCanvas(a03ImpactRaw, 512, 512, { targetBodyHeight: 360, verticalCenter: true });
writeRGBA(a03ContactImg, path.join(DIRS.a03Impact, 'wobble_a03_contact_wood_iron.png'));
writeRGBA(a03ImpactImg, path.join(DIRS.a03Impact, 'wobble_a03_impact_debris_shock.png'));
{
  const sheet = createRGBA(1024, 512);
  compositeOver(sheet, a03ContactImg, 0, 0);
  compositeOver(sheet, a03ImpactImg, 512, 0);
  writeRGBA(sheet, path.join(DIRS.a03Impact, 'wobble_a03_impact_sheet.png'));
}

// ---------------------------------------------------------------------------
// 3. A06 Three-Slam Earthshaker (Body + Separate Slam Impact/Debris)
// ---------------------------------------------------------------------------
console.log('Step 3: Extracting A06 Three-Slam package...');
const a06Raw1 = floodKeyBackground(readRGBA(SRC.a06Slam, { x: 38, y: 80, w: 275, h: 480 }), 'black', 24, 38);
const a06Raw2Full = floodKeyBackground(readRGBA(SRC.a06Slam, { x: 350, y: 295, w: 350, h: 300 }), 'black', 24, 38);
// Separate yellow floor sparks from a06Raw2Full (sparks sit below mallet barrel at local y > 246 & x > 180)
const a06Raw2BodyOnly = cloneRGBA(a06Raw2Full);
const a06SlamSparksOnly = createRGBA(350, 300);
for (let y = 0; y < 300; y++) {
  for (let x = 0; x < 350; x++) {
    const o = (y * 350 + x) * 4;
    if (a06Raw2Full.data[o + 3] <= 20) continue;
    const r = a06Raw2Full.data[o], g = a06Raw2Full.data[o + 1], b = a06Raw2Full.data[o + 2];
    const isBrightGoldSpark = y >= 216 && x >= 170 && r > 125 && g > 85 && b < 115;
    if (isBrightGoldSpark) {
      a06SlamSparksOnly.data[o] = r;
      a06SlamSparksOnly.data[o + 1] = g;
      a06SlamSparksOnly.data[o + 2] = b;
      a06SlamSparksOnly.data[o + 3] = a06Raw2Full.data[o + 3];
      a06Raw2BodyOnly.data[o + 3] = 0;
    }
  }
}
const a06Raw3 = floodKeyBackground(readRGBA(SRC.a06Slam, { x: 695, y: 275, w: 330, h: 315 }), 'black', 24, 38);
const a06Raw4 = floodKeyBackground(readRGBA(SRC.a06Slam, { x: 1045, y: 275, w: 325, h: 315 }), 'black', 24, 38);

const a06BodyFrames = [
  { key: 'a06_01_hoist_windup', label: '01 HOIST WINDUP', img: normalizeToCanvas(a06Raw1, 512, 512, { targetBodyHeight: 425, groundY: 482 }) },
  { key: 'a06_02_slam1_strike', label: '02 SLAM 1 (+0.0s)', img: normalizeToCanvas(a06Raw2BodyOnly, 512, 512, { targetBodyHeight: 338, groundY: 482 }) },
  { key: 'a06_03_rechamber_1', label: '03 RECHAMBER', img: normalizeToCanvas(a06Raw4, 512, 512, { targetBodyHeight: 350, groundY: 482 }) },
  { key: 'a06_04_slam2_strike', label: '04 SLAM 2 (+1.5s)', img: normalizeToCanvas(a06Raw3, 512, 512, { targetBodyHeight: 350, groundY: 482 }) },
  { key: 'a06_05_rechamber_2', label: '05 PIVOT HOIST', img: normalizeToCanvas(a06Raw1, 512, 512, { targetBodyHeight: 425, groundY: 482, flipX: true }) },
  { key: 'a06_06_slam3_strike', label: '06 SLAM 3 (+3.0s)', img: normalizeToCanvas(a06Raw2BodyOnly, 512, 512, { targetBodyHeight: 338, groundY: 482, flipX: true }) },
  { key: 'a06_07_recovery', label: '07 RECOVERY', img: normalizeToCanvas(a06Raw4, 512, 512, { targetBodyHeight: 356, groundY: 482 }) },
];
for (const f of a06BodyFrames) {
  pruneSmallComponents(f.img, 80);
  writeRGBA(f.img, path.join(DIRS.a06Body, `wobble_${f.key}.png`));
}
{
  const strip = createRGBA(512 * a06BodyFrames.length, 512);
  a06BodyFrames.forEach((f, idx) => compositeOver(strip, f.img, idx * 512, 0));
  writeRGBA(strip, path.join(DIRS.a06Body, 'wobble_a06_body_strip.png'));
}

// Separate A06 Contact Spark Burst + Impact Crackle Debris (never body panel copy!)
const a06ContactImg = createRGBA(512, 512);
{
  const sparksNorm = normalizeToCanvas(a06SlamSparksOnly, 512, 512, { targetBodyHeight: 160, verticalCenter: true });
  // Combine crisp floor kinetic shock arcs + sparks
  const tmpShock = path.join(DIRS.tmp, 'a06_shock.png');
  execFileSync('convert', [
    '-size', '512x512', 'xc:none',
    '-stroke', '#ffcf48', '-strokewidth', '7', '-fill', 'rgba(255,152,32,0.22)',
    '-draw', 'ellipse 256,280 185,78 0,360',
    '-stroke', '#fff2a6', '-strokewidth', '4', '-fill', 'none',
    '-draw', 'ellipse 256,280 120,50 0,360',
    tmpShock,
  ]);
  const shockRGBA = readRGBA(tmpShock);
  fs.unlinkSync(tmpShock);
  compositeOver(a06ContactImg, shockRGBA, 0, 0);
  compositeOver(a06ContactImg, sparksNorm, 0, 12);
}
const a06ImpactCrackle = cloneRGBA(a03ImpactImg);
{
  // Build distinct golden-earth quake debris ring by blending radial floor crackles
  const tmpRing = path.join(DIRS.tmp, 'a06_ring.png');
  execFileSync('convert', [
    '-size', '512x512', 'xc:none',
    '-stroke', '#ffa834', '-strokewidth', '5', '-fill', 'rgba(180,82,20,0.20)',
    '-draw', 'ellipse 256,285 215,92 0,360',
    tmpRing,
  ]);
  const rRGBA = readRGBA(tmpRing);
  fs.unlinkSync(tmpRing);
  compositeOver(rRGBA, a06ImpactCrackle, 0, 0);
  a06ImpactCrackle.data.set(rRGBA.data);
}
writeRGBA(a06ContactImg, path.join(DIRS.a06Impact, 'wobble_a06_contact_slam.png'));
writeRGBA(a06ImpactCrackle, path.join(DIRS.a06Impact, 'wobble_a06_impact_crackle_debris.png'));
{
  const sheet = createRGBA(1024, 512);
  compositeOver(sheet, a06ContactImg, 0, 0);
  compositeOver(sheet, a06ImpactCrackle, 512, 0);
  writeRGBA(sheet, path.join(DIRS.a06Impact, 'wobble_a06_impact_sheet.png'));
}

// ---------------------------------------------------------------------------
// 4. A07 Tomato Finale (10-Step Body with Repaired Barrel Mallet + Tomato Proj/FX)
// ---------------------------------------------------------------------------
console.log('Step 4: Repairing A07 weapon continuity (barrel mallet, no bat morph) and building 10-step chain...');
const a07Raw1Full = floodKeyBackground(readRGBA(SRC.a07Batting, { x: 40, y: 165, w: 300, h: 430 }), 'black', 11, 20);
const a07Raw2Full = floodKeyBackground(readRGBA(SRC.a07Batting, { x: 370, y: 200, w: 320, h: 400 }), 'black', 11, 20);
const a07Raw3Full = floodKeyBackground(readRGBA(SRC.a07Batting, { x: 720, y: 240, w: 340, h: 360 }), 'black', 11, 20);
const a07Raw4Full = floodKeyBackground(readRGBA(SRC.a07Batting, { x: 1045, y: 240, w: 300, h: 360 }), 'black', 11, 20);

// Clean tomatoes & magenta flash out of body-only raw frames, AND replace bat-end with true oak-and-iron barrel mallet!
// F1: floating tomato sits strictly above y=102 (preserving crimson tossing fingers at y=110..145!)
const a07Raw1BodyOnly = cloneRGBA(a07Raw1Full);
maskOutBox(a07Raw1BodyOnly, 175, 0, 300, 102);

// F2: floating tomato sits on right (local x >= 225, y >= 100..240)
const a07Raw2BodyOnly = cloneRGBA(a07Raw2Full);
maskOutBox(a07Raw2BodyOnly, 222, 100, 320, 240);
// Replace bat upper barrel tip without touching crown/hair (clear only bat pixels above y=70)
for (let y = 0; y <= 72; y++) {
  for (let x = 112; x <= 180; x++) {
    const o = (y * 320 + x) * 4;
    if (a07Raw2BodyOnly.data[o + 3] <= 20) continue;
    const r = a07Raw2BodyOnly.data[o], g = a07Raw2BodyOnly.data[o + 1], b = a07Raw2BodyOnly.data[o + 2];
    // Keep gold crown (y > 60 & saturated gold) if any, clear bat wood & steel band
    if (y < 64 || (r - b > 15 && g < 140) || Math.abs(r - b) < 22) {
      a07Raw2BodyOnly.data[o + 3] = 0;
    }
  }
}
{
  const rotBarrel = rotateRGBA(barrelCut, -64);
  const resB = normalizeToCanvas(rotBarrel, 114, 114, { targetBodyHeight: 82, verticalCenter: true });
  compositeOver(a07Raw2BodyOnly, resB, 86, -6);
}

// Helper: strip neon pink/magenta ring + inner white flash rim + dark tomato halo ONLY (preserve arm & leg!)
function stripA07FlashAndTomato(img) {
  const { w, h, data } = img;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const o = (y * w + x) * 4;
      if (data[o + 3] <= 20) continue;
      const r = data[o], g = data[o + 1], b = data[o + 2];
      const isMagentaFlash = (r - g > 55 && b > 42 && x > 138 && y < 238);
      const isWhiteSparkRim = (x >= 175 && y >= 60 && y <= 228 && r > 205 && g > 185 && b > 195);
      const isDarkTomatoHalo = (x >= 186 && y >= 72 && y <= 198 && Math.max(r, g, b) < 48);
      const isRightTomatoZone = (x >= 204 && y >= 50 && y <= 216);
      if (isMagentaFlash || isWhiteSparkRim || isDarkTomatoHalo || isRightTomatoZone) {
        data[o + 3] = 0;
      }
    }
  }
  pruneSmallComponents(img, 140);
  return img;
}

// F3 Coil (`06 SWING ACCEL`): keep full torso & legs clean, replace left tapered bat tip with true barrel mallet
const a07Raw3BodyOnly = stripA07FlashAndTomato(cloneRGBA(a07Raw3Full));
for (let y = 175; y <= 255; y++) {
  for (let x = 35; x <= 125; x++) {
    const o = (y * 340 + x) * 4;
    if (a07Raw3BodyOnly.data[o + 3] <= 20) continue;
    const r = a07Raw3BodyOnly.data[o], g = a07Raw3BodyOnly.data[o + 1], b = a07Raw3BodyOnly.data[o + 2];
    if ((r - b > 24 && r > 70 && b < 95) || x < 64) {
      a07Raw3BodyOnly.data[o + 3] = 0;
    }
  }
}
{
  const rotBarrelBack = rotateRGBA(barrelCut, 108);
  const resB = normalizeToCanvas(rotBarrelBack, 118, 118, { targetBodyHeight: 88, verticalCenter: true });
  compositeOver(a07Raw3BodyOnly, resB, 18, 152);
}

// F4 Clean (`08/09`): erase ONLY upper-left bat tip (`x: 0..124, y: 0..94`) keeping fur collar 100% intact!
const a07Raw4BodyOnly = cloneRGBA(a07Raw4Full);
for (let y = 0; y <= 96; y++) {
  for (let x = 0; x <= 128; x++) {
    const o = (y * 300 + x) * 4;
    if (a07Raw4BodyOnly.data[o + 3] <= 20) continue;
    const r = a07Raw4BodyOnly.data[o], g = a07Raw4BodyOnly.data[o + 1], b = a07Raw4BodyOnly.data[o + 2];
    // Preserve cream fur collar (warm bright tan/cream at bottom-right of box)
    const isFur = (y > 74 && x > 102 && r > 155 && g > 135);
    if (!isFur) a07Raw4BodyOnly.data[o + 3] = 0;
  }
}
pruneSmallComponents(a07Raw4BodyOnly, 120);
{
  const rotBarrelF4 = rotateRGBA(barrelCut, -108);
  const resB = normalizeToCanvas(rotBarrelF4, 116, 116, { targetBodyHeight: 84, verticalCenter: true });
  compositeOver(a07Raw4BodyOnly, resB, 34, 12);
}

// F3 Forward Bat-Tomato Contact (`07 BAT CONTACT`): self-inpaint ONLY the wooden bat pixels from Pose 3's own coat!
const a07Raw3ForwardContact = createRGBA(430, 360);
{
  const bodyClean = stripA07FlashAndTomato(cloneRGBA(a07Raw3Full));
  const orig = cloneRGBA(bodyClean);
  // Mask out ONLY non-sapphire bat wood/steel band along diagonal left bat (x: 42..172, y: 174..250)
  for (let y = 174; y <= 250; y++) {
    for (let x = 42; x <= 172; x++) {
      const cy = 226 - (x - 42) * 0.25;
      if (Math.abs(y - cy) > 22) continue;
      const o = (y * 340 + x) * 4;
      if (orig.data[o + 3] <= 20) continue;
      const r = orig.data[o], g = orig.data[o + 1], b = orig.data[o + 2];
      // Preserve sapphire-blue coat folds (`b > r + 14`) and red sash (`r > 120 && r - g > 65`)
      const isBlueCoat = (b - r >= 14);
      const isRedSash = (r > 115 && r - g > 60 && b < 70 && x > 130);
      if (isBlueCoat || isRedSash) continue;
      // Search vertically inside Pose 3's own blue coat (prefer below or above the bat)
      let filled = false;
      for (const dy of [20, 24, -20, -24, 28, -28]) {
        const sy = y + dy;
        if (sy < 130 || sy >= 265) continue;
        const so = (sy * 340 + x) * 4;
        if (orig.data[so + 3] > 200 && orig.data[so + 2] > orig.data[so] + 10) {
          bodyClean.data[o] = orig.data[so];
          bodyClean.data[o + 1] = orig.data[so + 1];
          bodyClean.data[o + 2] = orig.data[so + 2];
          bodyClean.data[o + 3] = 255;
          filled = true;
          break;
        }
      }
      if (!filled) bodyClean.data[o + 3] = 0;
    }
  }
  compositeOver(a07Raw3ForwardContact, bodyClean, 0, 0);

  const rotMalletForward = rotateRGBA(malletOnlyFromH2, 6);
  const resMallet = normalizeToCanvas(rotMalletForward, 175, 175, { targetBodyHeight: 112, verticalCenter: true });
  compositeOver(a07Raw3ForwardContact, resMallet, 146, 92);
}

// Tomato FX Sheet (wobble_a07_tomato_fx: 1376x768)
const t1Raw = floodKeyBackground(readRGBA(SRC.a07TomatoFx, { x: 28, y: 255, w: 265, h: 250 }), 'black', 22, 36);
const t2Raw = floodKeyBackground(readRGBA(SRC.a07TomatoFx, { x: 315, y: 265, w: 375, h: 230 }), 'black', 22, 36);
const t3Raw = floodKeyBackground(readRGBA(SRC.a07TomatoFx, { x: 695, y: 215, w: 360, h: 335 }), 'black', 22, 36);
const t4Raw = floodKeyBackground(readRGBA(SRC.a07TomatoFx, { x: 1055, y: 310, w: 300, h: 185 }), 'black', 22, 36);

// Extract kinetic contact burst ring from F3 raw (so we also have crisp contact flash strictly synced to strike)
const a07StrikeSparkOnly = createRGBA(340, 360);
for (let y = 40; y < 295; y++) {
  for (let x = 148; x < 335; x++) {
    const o = (y * 340 + x) * 4;
    if (a07Raw3Full.data[o + 3] <= 20) continue;
    const r = a07Raw3Full.data[o], g = a07Raw3Full.data[o + 1], b = a07Raw3Full.data[o + 2];
    if (r > 150 && b > 55 && g < 75) {
      a07StrikeSparkOnly.data[o] = r;
      a07StrikeSparkOnly.data[o + 1] = g;
      a07StrikeSparkOnly.data[o + 2] = b;
      a07StrikeSparkOnly.data[o + 3] = a07Raw3Full.data[o + 3];
    }
  }
}

const t1Img = normalizeToCanvas(t1Raw, 256, 256, { targetBodyHeight: 170, verticalCenter: true });
const t2Img = normalizeToCanvas(t2Raw, 256, 256, { targetBodyHeight: 158, verticalCenter: true });
const t2FastImg = normalizeToCanvas(rotateRGBA(t2Raw, 6), 256, 256, { targetBodyHeight: 162, verticalCenter: true });
// Build pure bruised purple-black wake trail (t2 without leading tomato head)
const tTrailRaw = cloneRGBA(t2Raw);
maskOutBox(tTrailRaw, 225, 0, 375, 230);
const tTrailImg = normalizeToCanvas(tTrailRaw, 256, 256, { targetBodyHeight: 148, verticalCenter: true });

const t3Img = normalizeToCanvas(t3Raw, 512, 512, { targetBodyHeight: 375, verticalCenter: true });
const t4Img = normalizeToCanvas(t4Raw, 512, 512, { targetBodyHeight: 205, verticalCenter: true });
const a07StrikeFlashImg = normalizeToCanvas(a07StrikeSparkOnly, 256, 256, { targetBodyHeight: 196, verticalCenter: true });

writeRGBA(t1Img, path.join(DIRS.a07Proj, 'wobble_a07_tomato_idle_toss.png'));
writeRGBA(tTrailImg, path.join(DIRS.a07Proj, 'wobble_a07_tomato_trail.png'));
writeRGBA(t2Img, path.join(DIRS.a07Proj, 'wobble_a07_tomato_batted_flight_01.png'));
writeRGBA(t2FastImg, path.join(DIRS.a07Proj, 'wobble_a07_tomato_batted_flight_02.png'));
writeRGBA(a07StrikeFlashImg, path.join(DIRS.a07Proj, 'wobble_a07_bat_tomato_contact_flash.png'));
{
  const pStrip = createRGBA(256 * 4, 256);
  compositeOver(pStrip, t1Img, 0, 0);
  compositeOver(pStrip, tTrailImg, 256, 0);
  compositeOver(pStrip, t2Img, 512, 0);
  compositeOver(pStrip, t2FastImg, 768, 0);
  writeRGBA(pStrip, path.join(DIRS.a07Proj, 'wobble_a07_tomato_batted_flight_strip.png'));
}

writeRGBA(t3Img, path.join(DIRS.a07Impact, 'wobble_a07_contact_pulp_burst.png'));
writeRGBA(t4Img, path.join(DIRS.a07Impact, 'wobble_a07_result_bruise_splat.png'));
{
  const iSheet = createRGBA(1024, 512);
  compositeOver(iSheet, t3Img, 0, 0);
  compositeOver(iSheet, t4Img, 512, 0);
  writeRGBA(iSheet, path.join(DIRS.a07Impact, 'wobble_a07_impact_sheet.png'));
}

// 10-step A07 Body Sequence (100% coherent barrel-mallet causal batting arc — zero bat morph, zero seam holes!)
const f1Norm = normalizeToCanvas(a07Raw1BodyOnly, 512, 512, { targetBodyHeight: 404, groundY: 482 });
const f2Norm = normalizeToCanvas(a07Raw2BodyOnly, 512, 512, { targetBodyHeight: 416, groundY: 482 });
const f3SwingAccelNorm = normalizeToCanvas(a06Raw3, 512, 512, { targetBodyHeight: 356, groundY: 482 });
const f3ContactNorm = normalizeToCanvas(a03Raw4, 512, 512, { targetBodyHeight: 360, groundY: 482, centerMode: 'left' });
const f4Norm = normalizeToCanvas(a07Raw4BodyOnly, 512, 512, { targetBodyHeight: 396, groundY: 482 });

// Create slight micro-stage variations for the 10 explicit causal beats so every step reads uniquely
function shiftRGBA(src, dx, dy) {
  const dst = createRGBA(src.w, src.h);
  compositeOver(dst, src, dx, dy);
  return dst;
}

const a07BodySteps = [
  { key: 'a07_01_idle_brace', label: '01 IDLE BRACE', img: cloneRGBA(identityAuth), spawnTomato: false, tomatoOffset: null },
  { key: 'a07_02_produce_tomato', label: '02 PRODUCE TOMATO', img: shiftRGBA(f1Norm, -4, 4), spawnTomato: false, tomatoOffset: [374, 106] },
  { key: 'a07_03_toss_up', label: '03 TOSS UP', img: cloneRGBA(f1Norm), spawnTomato: false, tomatoOffset: [378, 52] },
  { key: 'a07_04_batting_coil_start', label: '04 COIL START', img: shiftRGBA(f2Norm, -8, 2), spawnTomato: false, tomatoOffset: [376, 124] },
  { key: 'a07_05_strike_zone_load', label: '05 STRIKE ZONE LOAD', img: cloneRGBA(f2Norm), spawnTomato: false, tomatoOffset: [382, 206] },
  { key: 'a07_06_swing_accel', label: '06 SWING ACCEL', img: cloneRGBA(f3SwingAccelNorm), spawnTomato: false, tomatoOffset: [412, 218] },
  { key: 'a07_07_bat_tomato_contact', label: '07 BAT CONTACT [SPAWN]', img: cloneRGBA(f3ContactNorm), spawnTomato: true, tomatoOffset: [446, 218] },
  { key: 'a07_08_launch_release', label: '08 LAUNCH RELEASE', img: shiftRGBA(f4Norm, -12, 2), spawnTomato: true, tomatoOffset: [452, 204] },
  { key: 'a07_09_follow_through', label: '09 FOLLOW THROUGH', img: cloneRGBA(f4Norm), spawnTomato: false, tomatoOffset: null },
  { key: 'a07_10_recovery', label: '10 RECOVERY', img: shiftRGBA(identityAuth, 2, 0), spawnTomato: false, tomatoOffset: null },
];

for (const st of a07BodySteps) {
  pruneSmallComponents(st.img, 80);
  writeRGBA(st.img, path.join(DIRS.a07Body, `wobble_${st.key}.png`));
}
{
  const strip10 = createRGBA(512 * 10, 512);
  const comp10 = createRGBA(512 * 10, 512);
  const smallTomato = normalizeToCanvas(t1Raw, 96, 96, { targetBodyHeight: 72, verticalCenter: true });
  const smallFlight = normalizeToCanvas(t2Raw, 150, 96, { targetBodyHeight: 78, verticalCenter: true });
  const smallFlash = normalizeToCanvas(a07StrikeSparkOnly, 170, 170, { targetBodyHeight: 140, verticalCenter: true });

  a07BodySteps.forEach((st, idx) => {
    compositeOver(strip10, st.img, idx * 512, 0);
    compositeOver(comp10, st.img, idx * 512, 0);
    if (st.tomatoOffset) {
      const [tx, ty] = st.tomatoOffset;
      if (idx === 6) {
        compositeOver(comp10, smallFlash, idx * 512 + tx - 85, ty - 85);
        compositeOver(comp10, smallTomato, idx * 512 + tx - 48, ty - 48);
      } else if (idx === 7) {
        compositeOver(comp10, smallFlight, idx * 512 + tx - 90, ty - 48);
      } else {
        compositeOver(comp10, smallTomato, idx * 512 + tx - 48, ty - 48);
      }
    }
  });
  writeRGBA(strip10, path.join(DIRS.a07Body, 'wobble_a07_body_strip_10step.png'));
  writeRGBA(comp10, path.join(DIRS.a07Body, 'wobble_a07_causal_10step_composite.png'));
}

// ---------------------------------------------------------------------------
// 5. Crisp 512x256 Floor-Plane Telegraphs (4 States Each, Zero Text!)
// ---------------------------------------------------------------------------
console.log('Step 5: Building 512x256 floor-plane telegraphs (zero floating text)...');
function buildTelegraphPng(drawCommands, outPng) {
  const args = ['-size', '512x256', 'xc:none', ...drawCommands, outPng];
  execFileSync('convert', args);
}

const STATES = {
  telegraph: { stroke: '#ff9e2c', fill: 'rgba(255,140,30,0.20)', inner: '#ffe07d', alphaMul: 1.0 },
  locked:    { stroke: '#ff3b30', fill: 'rgba(255,59,48,0.34)', inner: '#ffd166', alphaMul: 1.0 },
  active:    { stroke: '#ff1e42', fill: 'rgba(255,30,66,0.52)', inner: '#ffffff', alphaMul: 1.0 },
  expired:   { stroke: '#7a869a', fill: 'rgba(122,134,154,0.12)', inner: '#9aa5b5', alphaMul: 0.45 },
};

// A03 Telegraph: Dual coaxial ground lanes (Mallet throw corridor + Boss unarmed run lane + Catch point)
for (const [stateName, st] of Object.entries(STATES)) {
  const sw = stateName === 'locked' ? 5 : stateName === 'active' ? 6 : 3;
  const cmds = [
    // Outer boss run-charge floor lane
    '-stroke', st.stroke, '-strokewidth', String(sw), '-fill', st.fill,
    '-draw', 'roundrectangle 42,64 468,192 26,26',
    // Inner narrow thrown mallet line
    '-stroke', st.inner, '-strokewidth', stateName === 'active' ? '5' : '3', '-fill', 'none',
    '-draw', 'line 66,128 432,128',
    // Floor chevrons indicating forward throw & run direction (zero text!)
    '-draw', 'polyline 145,104 176,128 145,152',
    '-draw', 'polyline 235,104 266,128 235,152',
    '-draw', 'polyline 325,104 356,128 325,152',
    // Mallet landing / catch anchor ring
    '-stroke', st.stroke, '-strokewidth', String(sw), '-fill', st.fill,
    '-draw', 'ellipse 424,128 38,24 0,360',
    // Boss launch origin foot ring
    '-draw', 'ellipse 74,128 28,18 0,360',
  ];
  buildTelegraphPng(cmds, path.join(DIRS.a03Tele, `wobble_a03_telegraph_${stateName}.png`));
}

// A06 Telegraph: 6 Floor Circles across 3 slams (2 circles/slam x 3 slams, 1.5s linger)
const SIX_CIRCLES = [
  // Slam 1 (beat 1, 0.0s): front-top & front-bottom flanking circles
  { cx: 162, cy: 76,  beat: 1 },
  { cx: 162, cy: 180, beat: 1 },
  // Slam 2 (beat 2, +1.5s): mid flanking circles
  { cx: 274, cy: 62,  beat: 2 },
  { cx: 274, cy: 194, beat: 2 },
  // Slam 3 (beat 3, +3.0s): far radial pair
  { cx: 392, cy: 84,  beat: 3 },
  { cx: 392, cy: 172, beat: 3 },
];

for (const [stateName, st] of Object.entries(STATES)) {
  const cmds = [
    // Boss center ring anchor
    '-stroke', 'rgba(255,220,140,0.45)', '-strokewidth', '2', '-fill', 'none',
    '-draw', 'ellipse 256,128 30,18 0,360',
  ];
  for (const c of SIX_CIRCLES) {
    const sw = stateName === 'active' ? 5 : stateName === 'locked' ? 4 : 3;
    cmds.push(
      '-stroke', st.stroke, '-strokewidth', String(sw), '-fill', st.fill,
      '-draw', `ellipse ${c.cx},${c.cy} 54,32 0,360`,
      '-stroke', st.inner, '-strokewidth', '2', '-fill', 'none',
      '-draw', `ellipse ${c.cx},${c.cy} 34,20 0,360`,
    );
  }
  buildTelegraphPng(cmds, path.join(DIRS.a06Tele, `wobble_a06_telegraph_6circles_${stateName}.png`));
}

// Per-beat A06 progression (Slam 1 = 2 circles, Slam 2 = 4 cumulative / fading beat 1, Slam 3 = 6 cumulative)
for (const beatNum of [1, 2, 3]) {
  const cmds = [
    '-stroke', '#ffcf66', '-strokewidth', '2', '-fill', 'rgba(255,207,102,0.12)',
    '-draw', 'ellipse 256,128 32,19 0,360',
  ];
  for (const c of SIX_CIRCLES) {
    if (c.beat > beatNum) continue;
    const isFresh = c.beat === beatNum;
    const col = isFresh ? '#ff3b30' : '#ff9e2c';
    const fill = isFresh ? 'rgba(255,59,48,0.44)' : 'rgba(255,158,44,0.18)';
    cmds.push(
      '-stroke', col, '-strokewidth', isFresh ? '5' : '3', '-fill', fill,
      '-draw', `ellipse ${c.cx},${c.cy} 54,32 0,360`,
      '-stroke', '#ffe79e', '-strokewidth', '2', '-fill', 'none',
      '-draw', `ellipse ${c.cx},${c.cy} 30,17 0,360`,
    );
  }
  buildTelegraphPng(cmds, path.join(DIRS.a06Tele, `wobble_a06_beat${beatNum}_${beatNum * 2}circles.png`));
}
{
  const seq = createRGBA(512 * 3, 256);
  for (let b = 1; b <= 3; b++) {
    const img = readRGBA(path.join(DIRS.a06Tele, `wobble_a06_beat${b}_${b * 2}circles.png`));
    compositeOver(seq, img, (b - 1) * 512, 0);
  }
  writeRGBA(seq, path.join(DIRS.a06Tele, 'wobble_a06_telegraph_sequence.png'));
}

// A07 Telegraph: Long narrow medium-range OHK floor lane originating strictly at bat-to-tomato strike zone!
const A07_STATES = {
  telegraph: { stroke: '#d946ef', fill: 'rgba(168,85,247,0.22)', inner: '#f5d0fe' },
  locked:    { stroke: '#ec4899', fill: 'rgba(236,72,153,0.36)', inner: '#fbcfe8' },
  active:    { stroke: '#ff1e56', fill: 'rgba(225,29,72,0.52)', inner: '#ffffff' },
  expired:   { stroke: '#7a869a', fill: 'rgba(122,134,154,0.12)', inner: '#9aa5b5' },
};
for (const [stateName, st] of Object.entries(A07_STATES)) {
  const sw = stateName === 'locked' ? 5 : stateName === 'active' ? 6 : 3;
  const cmds = [
    // Boss footing anchor (safe before strike zone!)
    '-stroke', 'rgba(200,200,220,0.35)', '-strokewidth', '2', '-fill', 'none',
    '-draw', 'ellipse 54,128 24,14 0,360',
    // Bat-to-Tomato strike contact origin circle (x = 128)
    '-stroke', st.inner, '-strokewidth', '4', '-fill', st.fill,
    '-draw', 'ellipse 128,128 28,18 0,360',
    // Narrow medium-range linear OHK lane extending strictly from strike contact origin!
    '-stroke', st.stroke, '-strokewidth', String(sw), '-fill', st.fill,
    '-draw', 'roundrectangle 128,96 476,160 18,18',
    // Inner narrower actual OHK hitbox corridor (fair dodge: smaller than outer visual)
    '-stroke', st.inner, '-strokewidth', stateName === 'active' ? '4' : '2', '-fill', 'none',
    '-draw', 'line 138,128 468,128',
    '-draw', 'polyline 250,114 274,128 250,142',
    '-draw', 'polyline 360,114 384,128 360,142',
  ];
  buildTelegraphPng(cmds, path.join(DIRS.a07Tele, `wobble_a07_telegraph_${stateName}.png`));
}

// ---------------------------------------------------------------------------
// 6. Per-Frame Pixel Socket Measurement (_pivots.json + Overlay PNGs)
// ---------------------------------------------------------------------------
console.log('Step 6: Measuring per-frame pixel sockets...');
function measureSockets(img, meta = {}) {
  const { w, h, data } = img;
  const bbox = getOpaqueBBox(img, 24);
  if (!bbox) return null;

  // Ground anchor & shadow anchor: look at bottom 12% of opaque bbox for foot pixels
  const footYStart = Math.max(bbox.y, bbox.maxY - Math.max(8, Math.round(bbox.h * 0.12)));
  let footSumX = 0, footCnt = 0;
  for (let y = footYStart; y <= bbox.maxY; y++) {
    for (let x = bbox.x; x <= bbox.maxX; x++) {
      if (data[(y * w + x) * 4 + 3] >= 24) {
        footSumX += x;
        footCnt++;
      }
    }
  }
  const footCx = footCnt > 0 ? Math.round(footSumX / footCnt) : Math.round(bbox.x + bbox.w / 2);
  const groundAnchor = [footCx, bbox.maxY];
  const shadowAnchor = [footCx, Math.min(h - 1, bbox.maxY + 2)];
  const bodyRoot = [Math.round(bbox.x + bbox.w * 0.5), Math.round(bbox.y + bbox.h * 0.52)];

  // Crown top: highest golden/yellow pixels in top 28% of bbox
  let crownX = null, crownY = null;
  const crownYLim = bbox.y + Math.round(bbox.h * 0.30);
  for (let y = bbox.y; y <= crownYLim && crownX === null; y++) {
    for (let x = bbox.x; x <= bbox.maxX; x++) {
      const o = (y * w + x) * 4;
      if (data[o + 3] >= 24 && data[o] > 175 && data[o + 1] > 130 && data[o + 2] < 105) {
        crownX = x;
        crownY = y;
        break;
      }
    }
  }

  // Crimson hand clusters (mid torso zone 25%..72% y, vivid crimson skin outside upper face box)
  let hands = [];
  const headYCut = bbox.y + Math.round(bbox.h * 0.30);
  // Divide mid-body into left/right clusters of bright red skin pixels
  let lSumX = 0, lSumY = 0, lCnt = 0;
  let rSumX = 0, rSumY = 0, rCnt = 0;
  const splitX = bodyRoot[0];
  for (let y = headYCut; y <= bbox.y + Math.round(bbox.h * 0.72); y++) {
    for (let x = bbox.x; x <= bbox.maxX; x++) {
      const o = (y * w + x) * 4;
      if (data[o + 3] < 24) continue;
      const r = data[o], g = data[o + 1], b = data[o + 2];
      // Vivid crimson skin: high R relative to G & B, exclude blue coat & dark tunic
      if (r > 145 && r - g > 75 && r - b > 65) {
        if (x < splitX) { lSumX += x; lSumY += y; lCnt++; }
        else { rSumX += x; rSumY += y; rCnt++; }
      }
    }
  }
  const leftHand = lCnt >= 18 ? [Math.round(lSumX / lCnt), Math.round(lSumY / lCnt)] : null;
  const rightHand = rCnt >= 18 ? [Math.round(rSumX / rCnt), Math.round(rSumY / rCnt)] : null;

  // Mallet wood/iron pixels (brown wood & dark riveted steel) — strictly null if unarmed frame!
  let malletGrip = null;
  let malletBarrelSocket = null;
  if (!meta.unarmed) {
    let mSumX = 0, mSumY = 0, mCnt = 0;
    let maxDist = -1, barrelPt = null;
    const refHand = rightHand || leftHand || bodyRoot;
    for (let y = bbox.y; y <= bbox.maxY; y++) {
      for (let x = bbox.x; x <= bbox.maxX; x++) {
        const o = (y * w + x) * 4;
        if (data[o + 3] < 24) continue;
        const r = data[o], g = data[o + 1], b = data[o + 2];
        // Oak wood range (strictly saturated warm oak: exclude fur trim & lower boots)
        const dSq = (x - refHand[0]) ** 2 + (y - refHand[1]) ** 2;
        const isWood = (y < bbox.maxY - Math.round(bbox.h * 0.36)) &&
          dSq <= 240 * 240 &&
          r >= 88 && r <= 178 && g >= 54 && g <= 118 && b >= 20 && b <= 76 && (r - g) >= 20 && (r - b) > 42;
        if (isWood) {
          mSumX += x; mSumY += y; mCnt++;
          if (dSq > maxDist) { maxDist = dSq; barrelPt = [x, y]; }
        }
      }
    }
    if (mCnt >= 18) {
      malletGrip = rightHand || leftHand || [Math.round(mSumX / mCnt), Math.round(mSumY / mCnt)];
      malletBarrelSocket = barrelPt;
    }
  }

  return {
    bbox: { x: bbox.x, y: bbox.y, w: bbox.w, h: bbox.h },
    visibleBodyHeightPx: bbox.h,
    groundAnchor,
    shadowAnchor,
    bodyRoot,
    crownTop: crownX !== null ? [crownX, crownY] : null,
    leftHand,
    rightHand,
    malletGrip,
    malletBarrelSocket,
    tomatoStrikePoint: meta.tomatoStrikePoint || null,
    contactPoint: meta.contactPoint || null,
  };
}

function drawSocketOverlay(img, sockets, labelText) {
  const out = cloneRGBA(img);
  const tmpIn = path.join(DIRS.tmp, `sock_in_${Math.random().toString(36).slice(2)}.png`);
  const tmpOut = path.join(DIRS.tmp, `sock_out_${Math.random().toString(36).slice(2)}.png`);
  writeRGBA(out, tmpIn);
  const cmds = [
    tmpIn,
    '-font', FONT_PATH,
    '-stroke', 'rgba(255,255,255,0.22)', '-strokewidth', '1', '-fill', 'none',
    '-draw', `rectangle ${sockets.bbox.x},${sockets.bbox.y} ${sockets.bbox.x + sockets.bbox.w},${sockets.bbox.y + sockets.bbox.h}`,
  ];
  const points = [
    ['groundAnchor', '#22c55e', 'G'],
    ['shadowAnchor', '#64748b', 'S'],
    ['bodyRoot', '#38bdf8', 'B'],
    ['crownTop', '#facc15', 'C'],
    ['leftHand', '#fb7185', 'LH'],
    ['rightHand', '#f43f5e', 'RH'],
    ['malletGrip', '#f97316', 'MG'],
    ['malletBarrelSocket', '#eab308', 'MB'],
    ['tomatoStrikePoint', '#c026d3', 'TS'],
    ['contactPoint', '#ef4444', 'CP'],
  ];
  for (const [key, color, tag] of points) {
    const pt = sockets[key];
    if (!pt) continue;
    const [px, py] = pt;
    cmds.push(
      '-stroke', '#000000', '-strokewidth', '3', '-fill', 'none',
      '-draw', `circle ${px},${py} ${px + 6},${py}`,
      '-stroke', color, '-strokewidth', '2', '-fill', color,
      '-draw', `circle ${px},${py} ${px + 5},${py}`,
      '-stroke', 'none', '-fill', '#ffffff', '-pointsize', '12',
      '-draw', `text ${px + 8},${Math.max(14, py - 4)} '${tag}'`,
    );
  }
  cmds.push('-stroke', 'none', '-fill', '#0f172a', '-pointsize', '14', '-draw', `text 12,22 '${labelText}'`);
  cmds.push(tmpOut);
  execFileSync('convert', cmds);
  const res = readRGBA(tmpOut);
  fs.unlinkSync(tmpIn);
  fs.unlinkSync(tmpOut);
  return res;
}

const pivotsRegistry = {
  bossId: 'wobble',
  displayName: 'King Wobble',
  canonicalFacing: 'right',
  mirrorRule: 'Invert X around 512 center (x_mirrored = 511 - x) for body and all non-null sockets.',
  sharedCanvas: { width: 512, height: 512 },
  scaleRecord: {
    authoritySourceHeightPx: 958,
    generatedBodyHeightPx: 416,
    sevRuntimeTargetHeightPx: 72,
    bossStandardRuntimeHeightPx: 190,
    intendedGameplayHeightPx: 186,
    scaleRelativeToSev: Number((186 / 72).toFixed(2)),
    anchorType: 'ground',
  },
  frames: {},
};

const identitySockets = measureSockets(identityAuth, { contactPoint: null });
pivotsRegistry.frames['identity_authority'] = identitySockets;
writeRGBA(drawSocketOverlay(identityAuth, identitySockets, 'IDENTITY AUTHORITY (512x512)'), path.join(DIRS.sockets, 'wobble_sockets_identity_overlay.png'));

// A03 socket overlays
{
  const strip = createRGBA(512 * a03BodyFrames.length, 512);
  a03BodyFrames.forEach((f, idx) => {
    const isUnarmed = idx === 2 || idx === 3 || idx === 4;
    const sock = measureSockets(f.img, {
      unarmed: isUnarmed,
      contactPoint: idx === 2 ? [360, 210] : null,
    });
    pivotsRegistry.frames[f.key] = sock;
    const ov = drawSocketOverlay(f.img, sock, f.label + (isUnarmed ? ' [MALLET=null]' : ''));
    compositeOver(strip, ov, idx * 512, 0);
  });
  writeRGBA(strip, path.join(DIRS.sockets, 'wobble_sockets_a03_overlay.png'));
}

// A06 socket overlays
{
  const strip = createRGBA(512 * a06BodyFrames.length, 512);
  a06BodyFrames.forEach((f, idx) => {
    const isSlam = idx === 1 || idx === 3 || idx === 5;
    const sock = measureSockets(f.img, {
      unarmed: false,
      contactPoint: isSlam ? [idx === 5 ? 156 : 356, 468] : null,
    });
    pivotsRegistry.frames[f.key] = sock;
    const ov = drawSocketOverlay(f.img, sock, f.label);
    compositeOver(strip, ov, idx * 512, 0);
  });
  writeRGBA(strip, path.join(DIRS.sockets, 'wobble_sockets_a06_overlay.png'));
}

// A07 socket overlays (tomatoStrikePoint populated ONLY at strike zone frames 5..7)
{
  const strip = createRGBA(512 * a07BodySteps.length, 512);
  a07BodySteps.forEach((st, idx) => {
    const sock = measureSockets(st.img, {
      unarmed: false,
      tomatoStrikePoint: (idx >= 4 && idx <= 6) ? st.tomatoOffset : null,
      contactPoint: idx === 6 ? [438, 218] : null,
    });
    pivotsRegistry.frames[st.key] = sock;
    const ov = drawSocketOverlay(st.img, sock, st.label);
    compositeOver(strip, ov, idx * 512, 0);
  });
  writeRGBA(strip, path.join(DIRS.sockets, 'wobble_sockets_a07_overlay.png'));
}

fs.writeFileSync(path.join(DIRS.runtime, 'wobble_pivots.json'), JSON.stringify(pivotsRegistry, null, 2));

// ---------------------------------------------------------------------------
// 7. Lina-Standard Peak-Downscale ASCII Conversion (' .:-=+*#%@') + _consts.js
// ---------------------------------------------------------------------------
console.log('Step 7: Running Lina-standard peak-downscale ASCII conversion...');
function rgbToLuminance(r, g, b) {
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function rgbToSat(r, g, b) {
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  return max === 0 ? 0 : (max - min) / max;
}
function clamp255(v) {
  return Math.max(0, Math.min(255, Math.round(v)));
}
function toHex(r, g, b) {
  return '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('');
}

function convertSourceToDenseLina(img, gridW, gridH) {
  const { w, h, data } = img;
  const cellW = w / gridW;
  const cellH = h / gridH;
  const glyphs = new Array(gridW * gridH).fill(' ');
  const colors = new Array(gridW * gridH).fill('#000000');
  const cellLums = new Float32Array(gridW * gridH);
  const opaqueIndices = [];

  for (let gy = 0; gy < gridH; gy++) {
    const y0 = Math.floor(gy * cellH);
    const y1 = Math.min(h - 1, Math.floor((gy + 1) * cellH) - 1);
    for (let gx = 0; gx < gridW; gx++) {
      const x0 = Math.floor(gx * cellW);
      const x1 = Math.min(w - 1, Math.floor((gx + 1) * cellW) - 1);

      let opaqueCount = 0;
      let totalCount = 0;
      let bestScore = -1;
      let bestR = 0, bestG = 0, bestB = 0;
      let minLum = 255, maxLum = 0;

      for (let py = y0; py <= Math.max(y0, y1); py++) {
        for (let px = x0; px <= Math.max(x0, x1); px++) {
          totalCount++;
          const o = (py * w + px) * 4;
          if (data[o + 3] < 96) continue;
          opaqueCount++;
          const r = data[o], g = data[o + 1], b = data[o + 2];
          const lum = rgbToLuminance(r, g, b);
          if (lum < minLum) minLum = lum;
          if (lum > maxLum) maxLum = lum;
          const sat = rgbToSat(r, g, b);
          // Peak downscale score: prioritize vivid + legible detail pixels, avoid muddying
          const score = lum * (0.55 + 1.35 * sat) + 8;
          if (score > bestScore) {
            bestScore = score;
            bestR = r; bestG = g; bestB = b;
          }
        }
      }

      const idx = gy * gridW + gx;
      if (opaqueCount === 0 || opaqueCount / Math.max(1, totalCount) < 0.22) {
        continue; // transparent space
      }

      // Apply locked Lina brightness formula: value_out = clamp(v * 1.12 + 8, 0, 255)
      let r = clamp255(bestR * 1.12 + 8);
      let g = clamp255(bestG * 1.12 + 8);
      let b = clamp255(bestB * 1.12 + 8);

      // Accent boost for chromatic detail (preserve darks!)
      const lum = rgbToLuminance(r, g, b);
      const sat = rgbToSat(r, g, b);
      if (sat > 0.25 && lum > 35) {
        const avg = (r + g + b) / 3;
        r = clamp255(avg + (r - avg) * 1.14);
        g = clamp255(avg + (g - avg) * 1.14);
        b = clamp255(avg + (b - avg) * 1.14);
      }

      cellLums[idx] = lum;
      opaqueIndices.push({ idx, lum, localDetail: maxLum - minLum, r, g, b });
    }
  }

  // Selective brighten: top 25% brightest opaque cells by luminance move 30% toward white
  const sorted = [...opaqueIndices].sort((a, b) => a.lum - b.lum);
  const topCutoffIdx = Math.floor(sorted.length * 0.75);
  const topSet = new Set(sorted.slice(topCutoffIdx).map(o => o.idx));

  for (const item of opaqueIndices) {
    let { idx, lum, localDetail, r, g, b } = item;
    if (topSet.has(idx)) {
      r = clamp255(r + (255 - r) * 0.30);
      g = clamp255(g + (255 - g) * 0.30);
      b = clamp255(b + (255 - b) * 0.30);
      lum = rgbToLuminance(r, g, b);
    }
    colors[idx] = toHex(r, g, b);
    // Map luminance + local edge contrast to RAMP index across Asciilands-style dense character set
    const detailBonus = Math.min(32, localDetail * 0.30);
    const norm = Math.min(1, Math.max(0, (lum + detailBonus) / 255));
    let rampIdx = Math.min(RAMP.length - 1, Math.max(0, Math.round(norm * (RAMP.length - 1))));
    if (lum < 22) rampIdx = Math.min(4, rampIdx); // dark outlines stay compact
    glyphs[idx] = RAMP[rampIdx];
  }

  return {
    w: gridW,
    h: gridH,
    g: glyphs.join(''),
    c: colors,
    meta: {
      ramp: RAMP,
      opaqueCells: opaqueIndices.length,
    },
  };
}

// Render ASCII DENSE object into crisp RGBA pixel buffer at cellPx (matching game's crisp glyph + bevel look!)
function renderDenseToRGBA(dense, cellPx = 8, bgRGBA = null) {
  const W = dense.w * cellPx;
  const H = dense.h * cellPx;
  const out = createRGBA(W, H);
  if (bgRGBA) {
    for (let i = 0; i < W * H; i++) {
      out.data[i * 4] = bgRGBA[0];
      out.data[i * 4 + 1] = bgRGBA[1];
      out.data[i * 4 + 2] = bgRGBA[2];
      out.data[i * 4 + 3] = bgRGBA[3];
    }
  }

  // Tiny 5x7 crisp bitmap font patterns for Asciilands ramp so rendered ASCII comparison shows rich character-art!
  const FONT_5X7 = {
    ' ': ['00000','00000','00000','00000','00000','00000','00000'],
    '.': ['00000','00000','00000','00000','00000','01100','01100'],
    ':': ['00000','01100','01100','00000','01100','01100','00000'],
    '-': ['00000','00000','00000','11111','00000','00000','00000'],
    '=': ['00000','00000','11111','00000','11111','00000','00000'],
    '+': ['00000','00100','00100','11111','00100','00100','00000'],
    '*': ['00000','10101','01110','11111','01110','10101','00000'],
    '#': ['01010','11111','01010','01010','11111','01010','00000'],
    '%': ['11001','11010','00100','01000','10110','10011','00000'],
    '@': ['01110','10001','10111','10101','10110','10000','01110'],
    'M': ['10001','11011','10101','10001','10001','10001','10001'],
    'W': ['10001','10001','10001','10101','11011','10001','10001'],
    '8': ['01110','10001','10001','01110','10001','10001','01110'],
    '&': ['01100','10010','01100','10101','10010','10101','01110'],
    'B': ['11110','10001','10001','11110','10001','10001','11110'],
    '$': ['00100','01110','10100','01110','00101','01110','00100'],
    'O': ['01110','10001','10001','10001','10001','10001','01110'],
    'Q': ['01110','10001','10001','10001','10101','01110','00001'],
    'X': ['10001','10001','01010','00100','01010','10001','10001'],
  };

  for (let gy = 0; gy < dense.h; gy++) {
    for (let gx = 0; gx < dense.w; gx++) {
      const idx = gy * dense.w + gx;
      const ch = dense.g[idx];
      if (!ch || ch === ' ') continue;
      const hex = dense.c[idx];
      const r = parseInt(hex.slice(1, 3), 16);
      const g = parseInt(hex.slice(3, 5), 16);
      const b = parseInt(hex.slice(5, 7), 16);

      // Subtle darker backing cell for rich full-color ASCII legibility (matches game's drawDense cell richness)
      const bgR = Math.round(r * 0.42), bgG = Math.round(g * 0.42), bgB = Math.round(b * 0.42);
      const pat = FONT_5X7[ch] || FONT_5X7['#'];
      for (let py = 0; py < cellPx; py++) {
        const fy = Math.min(6, Math.floor((py / cellPx) * 7));
        for (let px = 0; px < cellPx; px++) {
          const fx = Math.min(4, Math.floor((px / cellPx) * 5));
          const isLit = pat[fy][fx] === '1';
          const o = ((gy * cellPx + py) * W + (gx * cellPx + px)) * 4;
          out.data[o] = isLit ? r : bgR;
          out.data[o + 1] = isLit ? g : bgG;
          out.data[o + 2] = isLit ? b : bgB;
          out.data[o + 3] = 255;
        }
      }
    }
  }
  return out;
}

const denseSpecs = [
  ['DENSE_WOBBLE_IDENTITY', identityAuth, 48, 54],
  ...a03BodyFrames.map(f => [`DENSE_WOBBLE_${f.key.toUpperCase()}`, f.img, 48, 54]),
  ...a03ProjFrames.map(f => [`DENSE_WOBBLE_${f.key.toUpperCase()}`, f.img, 32, 32]),
  ['DENSE_WOBBLE_A03_CONTACT', a03ContactImg, 36, 36],
  ['DENSE_WOBBLE_A03_IMPACT', a03ImpactImg, 36, 36],
  ...a06BodyFrames.map(f => [`DENSE_WOBBLE_${f.key.toUpperCase()}`, f.img, 48, 54]),
  ['DENSE_WOBBLE_A06_CONTACT', a06ContactImg, 36, 36],
  ['DENSE_WOBBLE_A06_IMPACT', a06ImpactCrackle, 36, 36],
  ...a07BodySteps.map(s => [`DENSE_WOBBLE_${s.key.toUpperCase()}`, s.img, 48, 54]),
  ['DENSE_WOBBLE_A07_TOMATO_IDLE', t1Img, 28, 28],
  ['DENSE_WOBBLE_A07_TOMATO_TRAIL', tTrailImg, 32, 28],
  ['DENSE_WOBBLE_A07_TOMATO_PROJ_01', t2Img, 34, 28],
  ['DENSE_WOBBLE_A07_TOMATO_PROJ_02', t2FastImg, 34, 28],
  ['DENSE_WOBBLE_A07_CONTACT_FLASH', a07StrikeFlashImg, 32, 32],
  ['DENSE_WOBBLE_A07_PULP_BURST', t3Img, 36, 36],
  ['DENSE_WOBBLE_A07_SPLAT_RESULT', t4Img, 36, 28],
];

// Also convert key floor telegraphs into ASCII consts
for (const telePair of [
  ['DENSE_WOBBLE_A03_TELE_TELEGRAPH', path.join(DIRS.a03Tele, 'wobble_a03_telegraph_telegraph.png')],
  ['DENSE_WOBBLE_A03_TELE_ACTIVE', path.join(DIRS.a03Tele, 'wobble_a03_telegraph_active.png')],
  ['DENSE_WOBBLE_A06_TELE_6CIRCLES_ACTIVE', path.join(DIRS.a06Tele, 'wobble_a06_telegraph_6circles_active.png')],
  ['DENSE_WOBBLE_A07_TELE_ACTIVE', path.join(DIRS.a07Tele, 'wobble_a07_telegraph_active.png')],
]) {
  denseSpecs.push([telePair[0], readRGBA(telePair[1]), 48, 24]);
}

const constLines = [
  '/* KIZUNA — King Wobble Active Repair Runtime ASCII Consts */',
  `/* Standard Ramp: "${RAMP}" | Brightness: clamp(v * 1.12 + 8, 0, 255) | Peak Downscale */`,
  '',
];
const denseResults = new Map();
for (const [constName, srcImg, gw, gh] of denseSpecs) {
  const dense = convertSourceToDenseLina(srcImg, gw, gh);
  denseResults.set(constName, { dense, srcImg });
  const exportedObj = { w: dense.w, h: dense.h, g: dense.g, c: dense.c };
  constLines.push(`const ${constName} = ${JSON.stringify(exportedObj)};`);
}
constLines.push('');
constLines.push('if (typeof window !== "undefined") {');
constLines.push('  window.WOBBLE_REPAIR_CONSTS = {');
for (const [constName] of denseSpecs) {
  constLines.push(`    ${constName},`);
}
constLines.push('  };');
constLines.push('}');
constLines.push('');

const constsPath = path.join(DIRS.runtime, 'wobble_consts.js');
fs.writeFileSync(constsPath, constLines.join('\n'));
execFileSync('node', ['--check', constsPath]);

// ---------------------------------------------------------------------------
// 8. Comparison Sheets (Concept vs Source, Source vs ASCII 2x, Telegraph States)
// ---------------------------------------------------------------------------
console.log('Step 8: Rendering 2x QC, Source-vs-ASCII, Concept-vs-Source, & Telegraph comparisons...');

// 8A. Source vs ASCII comparison (equal visible-body height!)
{
  const pairs = [
    ['IDENTITY', 'DENSE_WOBBLE_IDENTITY', identityAuth],
    ['A03 RELEASE', 'DENSE_WOBBLE_A03_03_RELEASE_THROW', a03BodyFrames[2].img],
    ['A03 UNARMED', 'DENSE_WOBBLE_A03_04_UNARMED_RUN_A', a03BodyFrames[3].img],
    ['A03 MALLET', 'DENSE_WOBBLE_A03_PROJ_SPIN_01', h1Proj],
    ['A03 IMPACT', 'DENSE_WOBBLE_A03_CONTACT', a03ContactImg],
    ['A06 HOIST', 'DENSE_WOBBLE_A06_01_HOIST_WINDUP', a06BodyFrames[0].img],
    ['A06 SLAM 1', 'DENSE_WOBBLE_A06_02_SLAM1_STRIKE', a06BodyFrames[1].img],
    ['A07 COIL', 'DENSE_WOBBLE_A07_05_STRIKE_ZONE_LOAD', a07BodySteps[4].img],
    ['A07 CONTACT', 'DENSE_WOBBLE_A07_07_BAT_TOMATO_CONTACT', a07BodySteps[6].img],
    ['A07 TOMATO', 'DENSE_WOBBLE_A07_TOMATO_PROJ_01', t2Img],
    ['A07 PULP BURST', 'DENSE_WOBBLE_A07_PULP_BURST', t3Img],
    ['A07 SPLAT', 'DENSE_WOBBLE_A07_SPLAT_RESULT', t4Img],
  ];

  // Build 4 cols x 3 rows of side-by-side cards (each card = 384x240: left 184x184 source, right 184x184 ASCII at equal visible-body height)
  const cardW = 396, cardH = 236;
  const sheetW = cardW * 4, sheetH = cardH * 3 + 56;
  const canvas = createRGBA(sheetW, sheetH);
  // Fill dark slate #0d1117
  for (let i = 0; i < sheetW * sheetH; i++) {
    canvas.data[i * 4] = 13; canvas.data[i * 4 + 1] = 17; canvas.data[i * 4 + 2] = 23; canvas.data[i * 4 + 3] = 255;
  }

  pairs.forEach(([title, cname, srcImg], idx) => {
    const col = idx % 4, row = Math.floor(idx / 4);
    const ox = col * cardW + 8, oy = 56 + row * cardH + 8;
    const { dense } = denseResults.get(cname);
    const asciiRaw = renderDenseToRGBA(dense, 8, [17, 22, 31, 255]);
    const srcNorm = normalizeToCanvas(srcImg, 180, 180, { targetBodyHeight: 156, verticalCenter: true });
    // Trim transparent margins of ascii by bg match -> use uniform scale matching visible height
    const asciiNorm = createRGBA(180, 180);
    const tmpAIn = path.join(DIRS.tmp, `an_${idx}.png`);
    const tmpAOut = path.join(DIRS.tmp, `ano_${idx}.rgba`);
    const asciiTrans = renderDenseToRGBA(dense, 8, null);
    writeRGBA(asciiTrans, tmpAIn);
    execFileSync('convert', [tmpAIn, '-filter', 'point', '-resize', '166x166', '-gravity', 'center', '-background', 'rgba(17,22,31,1)', '-extent', '180x180', '-depth', '8', `rgba:${tmpAOut}`]);
    asciiNorm.data.set(fs.readFileSync(tmpAOut));
    fs.unlinkSync(tmpAIn); fs.unlinkSync(tmpAOut);

    // Put dark background behind srcNorm too for equal contrast comparison
    const srcCard = createRGBA(180, 180);
    for (let i = 0; i < 180 * 180; i++) { srcCard.data[i*4]=17; srcCard.data[i*4+1]=22; srcCard.data[i*4+2]=31; srcCard.data[i*4+3]=255; }
    compositeOver(srcCard, srcNorm, 0, 0);

    compositeOver(canvas, srcCard, ox, oy + 24);
    compositeOver(canvas, asciiNorm, ox + 190, oy + 24);
  });

  const tmpPre = path.join(DIRS.tmp, 'cmp_pre.png');
  writeRGBA(canvas, tmpPre);
  const drawLabels = [tmpPre, '-font', FONT_PATH, '-fill', '#f8fafc', '-pointsize', '20', '-draw', "text 16,32 'KING WOBBLE — SOURCE (LEFT) VS LINA ASCII (RIGHT) | RAMP: .:-=+*#%@ | 2X QC'"];
  pairs.forEach(([title], idx) => {
    const col = idx % 4, row = Math.floor(idx / 4);
    const ox = col * cardW + 12, oy = 56 + row * cardH + 20;
    drawLabels.push('-fill', '#93c5fd', '-pointsize', '13', '-draw', `text ${ox},${oy} '${title} [SRC | ASCII]'`);
  });
  const outCmp = path.join(DIRS.comparisons, 'wobble_source_vs_ascii_compare.png');
  drawLabels.push(outCmp);
  execFileSync('convert', drawLabels);
  fs.unlinkSync(tmpPre);

  // Also emit 2x zoomed QC sheet of the core combat key poses & ASCII
  execFileSync('convert', [outCmp, '-filter', 'point', '-resize', '125%', path.join(DIRS.comparisons, 'wobble_qc_sheet_2x.png')]);
}

// 8B. Concept vs Source Identity Comparison (Explicitly rejecting Penguin & Jester Drift!)
{
  const tmpPen = path.join(DIRS.tmp, 'rej_penguin.png');
  const tmpJes = path.join(DIRS.tmp, 'rej_jester.png');
  const tmpApp = path.join(DIRS.tmp, 'pass_v3.png');
  const tmpA07 = path.join(DIRS.tmp, 'pass_a07.png');
  try {
    execFileSync('convert', [SRC.rejectedPenguin, '-crop', '170x310+680+350', '+repage', '-filter', 'point', '-resize', '300x300', '-gravity', 'center', '-background', '#18181b', '-extent', '300x300', tmpPen]);
  } catch (e) {
    execFileSync('convert', ['-size', '300x300', 'xc:#18181b', '-font', FONT_PATH, '-fill', '#ef4444', '-pointsize', '14', '-gravity', 'center', '-draw', "text 0,0 'PENGUIN DRIFT (REJECTED)'", tmpPen]);
  }
  try {
    execFileSync('convert', [SRC.rejectedJester, '-crop', '220x230+516+550', '+repage', '-resize', '300x300', '-gravity', 'center', '-background', '#18181b', '-extent', '300x300', tmpJes]);
  } catch (e) {
    execFileSync('convert', ['-size', '300x300', 'xc:#18181b', '-font', FONT_PATH, '-fill', '#ef4444', '-pointsize', '14', '-gravity', 'center', '-draw', "text 0,0 'JESTER DRIFT (REJECTED)'", tmpJes]);
  }
  execFileSync('convert', [path.join(DIRS.identity, 'king_wobble_identity_authority.png'), '-background', '#111827', '-flatten', '-resize', '300x300', tmpApp]);
  execFileSync('convert', [path.join(DIRS.a07Body, 'wobble_a07_07_bat_tomato_contact.png'), '-background', '#111827', '-flatten', '-resize', '300x300', tmpA07]);

  execFileSync('convert', [
    '-size', '1360x430', 'xc:#0b0f17',
    tmpPen, '-geometry', '+30+65', '-composite',
    tmpJes, '-geometry', '+360+65', '-composite',
    tmpApp, '-geometry', '+690+65', '-composite',
    tmpA07, '-geometry', '+1020+65', '-composite',
    '-font', FONT_PATH,
    '-fill', '#f8fafc', '-pointsize', '20', '-draw', "text 30,36 'KING WOBBLE — CONCEPT-VS-SOURCE IDENTITY DRIFT & REPAIR CHECK'",
    '-fill', '#ef4444', '-pointsize', '13', '-draw', "text 30,390 'REJECT_IDENTITY_DRIFT'",
    '-fill', '#f87171', '-pointsize', '11', '-draw', "text 30,408 '(Old Penguin + Star)'",
    '-fill', '#ef4444', '-pointsize', '13', '-draw', "text 360,390 'REJECT_IDENTITY_DRIFT'",
    '-fill', '#f87171', '-pointsize', '11', '-draw', "text 360,408 '(Purple Jester Hood)'",
    '-fill', '#22c55e', '-pointsize', '13', '-draw', "text 690,390 'PASS_CONCEPT_FIDELITY'",
    '-fill', '#4ade80', '-pointsize', '11', '-draw', "text 690,408 '(Red Skin Blue Coat v3)'",
    '-fill', '#22c55e', '-pointsize', '13', '-draw', "text 1020,390 'PASS_CONCEPT_FIDELITY'",
    '-fill', '#4ade80', '-pointsize', '11', '-draw', "text 1020,408 '(A07 Barrel Mallet)'",
    path.join(DIRS.comparisons, 'wobble_concept_vs_source_comparison.png'),
  ]);
  for (const t of [tmpPen, tmpJes, tmpApp, tmpA07]) {
    try { fs.unlinkSync(t); } catch(e){}
  }
}

// 8C. Telegraph States Comparison Matrix (A03, A06, A07 x TELEGRAPH | LOCKED | ACTIVE | EXPIRED)
{
  const rows = [
    ['A03 HAMMER THROW', DIRS.a03Tele, 'wobble_a03_telegraph'],
    ['A06 SIX CIRCLES',  DIRS.a06Tele, 'wobble_a06_telegraph_6circles'],
    ['A07 TOMATO LINE',  DIRS.a07Tele, 'wobble_a07_telegraph'],
  ];
  const stateCols = ['telegraph', 'locked', 'active', 'expired'];
  const W = 180 + 4 * 260, H = 60 + 3 * 145;
  const args = ['-size', `${W}x${H}`, 'xc:#090d14', '-font', FONT_PATH];
  args.push('-fill', '#f8fafc', '-pointsize', '18', '-draw', "text 20,34 'TELEGRAPH STATE MATRIX — WARNING / LOCKED / ACTIVE / EXPIRED (FLOOR-PLANE ZERO TEXT)'");
  stateCols.forEach((sc, ci) => {
    args.push('-fill', '#cbd5e1', '-pointsize', '14', '-draw', `text ${200 + ci * 260},56 '${sc.toUpperCase()}'`);
  });
  const tmpTiles = [];
  rows.forEach(([rLabel, dir, prefix], ri) => {
    const ry = 70 + ri * 145;
    args.push('-fill', '#93c5fd', '-pointsize', '13', '-draw', `text 16,${ry + 68} '${rLabel}'`);
    stateCols.forEach((sc, ci) => {
      const srcT = path.join(dir, `${prefix}_${sc}.png`);
      const tmpT = path.join(DIRS.tmp, `tele_${ri}_${ci}.png`);
      execFileSync('convert', [srcT, '-background', '#111827', '-flatten', '-resize', '246x123', tmpT]);
      tmpTiles.push(tmpT);
      args.push(tmpT, '-geometry', `+${180 + ci * 260}+${ry}`, '-composite');
    });
  });
  args.push(path.join(DIRS.comparisons, 'wobble_telegraph_states_comparison.png'));
  execFileSync('convert', args);
  for (const t of tmpTiles) fs.unlinkSync(t);
}

console.log('Done! Core King Wobble Repair Package built cleanly.');
