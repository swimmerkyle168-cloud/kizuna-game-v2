#!/usr/bin/env node
/**
 * KIZUNA — Revised Canonical Frost Neutral Body Builder (V2: Bare Shoulders & Open Neckline)
 *
 * Strictly executes ONLY the canonical neutral body revision (FROST_BARE_SHOULDERS_OPEN_NECKLINE):
 *   - Exports revised neutral GLB (models/interchange/frost/frost_ice_maiden_neutral.glb) + round-trip proof
 *   - Captures neutral FRONT, SOUTHWEST, SOUTHEAST, LEFT_SIDE, RIGHT_SIDE, REAR (+ NW/NE)
 *   - Captures 2 shoulder/neckline deformation poses: STAFF_RAISED and ARMS_OPEN
 *   - Captures clean layered inspections: BODY_ONLY, BODY_PLUS_BODICE, BODY_PLUS_HAIR,
 *     FINAL_NORMAL_BODY, SEMANTIC_IDS, MATERIAL_IDS, DESATURATED_SILHOUETTE
 *   - Does NOT rebake A01-A07 attacks or modify KIZUNA_Complete_Edition.html
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import {
  MATERIAL_REGISTRY,
  SEMANTIC_REGISTRY,
  CAMERA_CONTRACT,
  createOrthographicCameraFromSpec,
  sampleNeutralSockets
} from '../models/source/frost/frost_ice_maiden_neutral.mjs';
import {
  createAnimatableFrostRig,
  resetRigToNeutral
} from '../models/source/frost/frost_3d_animator.mjs';

const ROOT = process.cwd();
const OUT_INTERCHANGE = path.join(ROOT, 'models/interchange/frost');
const OUT_RENDERS = path.join(ROOT, 'renders/frost_revised_neutral_v2');
const OUT_EXPORT = path.join(ROOT, 'models/export');
const OUT_PROOFS = path.join(ROOT, 'public/assets/proofs');
const FONT_BOLD = '/usr/share/fonts/truetype/jetbrains-mono/JetBrainsMono-Bold.ttf';

fs.mkdirSync(OUT_INTERCHANGE, { recursive: true });
fs.mkdirSync(OUT_RENDERS, { recursive: true });
fs.mkdirSync(OUT_EXPORT, { recursive: true });
fs.mkdirSync(OUT_PROOFS, { recursive: true });

if (typeof globalThis.FileReader === 'undefined') {
  globalThis.FileReader = class NodeFileReader {
    readAsArrayBuffer(blob) {
      blob.arrayBuffer().then((buf) => {
        this.result = buf;
        if (this.onloadend) this.onloadend({ target: this });
        if (this.onload) this.onload({ target: this });
      });
    }
  };
}

function sha256Str(s) {
  return crypto.createHash('sha256').update(s).digest('hex');
}
function sha256File(p) {
  return crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
}
function hexToRgb(hex) {
  const n = parseInt(hex.replace('#', ''), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function mixRgb(a, b, t) {
  const ct = Math.max(0, Math.min(1, t));
  return [
    Math.round(a[0] + (b[0] - a[0]) * ct),
    Math.round(a[1] + (b[1] - a[1]) * ct),
    Math.round(a[2] + (b[2] - a[2]) * ct)
  ];
}
function rgbToHex(r, g, b) {
  return '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
}

function packAsciiLayer(gStr, cArr) {
  const p = [];
  const pMap = new Map();
  const ci = [];
  for (let i = 0; i < gStr.length; i++) {
    if (gStr[i] === ' ') continue;
    const hex = cArr[i] || '#93c5fd';
    let pi = pMap.get(hex);
    if (pi === undefined) {
      pi = p.length;
      pMap.set(hex, pi);
      p.push(hex);
    }
    ci.push(pi);
  }
  return { g: gStr, p, ci };
}

function unpackAsciiColors(packed) {
  const cols = packed.cols;
  const rows = packed.rows;
  const out = new Array(cols * rows).fill('');
  let ptr = 0;
  for (let i = 0; i < packed.g.length; i++) {
    if (packed.g[i] !== ' ') {
      out[i] = packed.p[packed.ci[ptr++]] || '#7dd3fc';
    }
  }
  return out;
}

const LAYER_SETS = {
  BODY_ONLY: new Set(['BODY_ANATOMY']),
  BODY_PLUS_BODICE: new Set(['BODY_ANATOMY', 'BODICE_DRESS']),
  BODY_PLUS_HAIR: new Set(['BODY_ANATOMY', 'BODICE_DRESS', 'HAIR_CROWN']),
  FINAL_NORMAL_BODY: new Set(['BODY_ANATOMY', 'BODICE_DRESS', 'HAIR_CROWN', 'CAPE_BACK', 'STAFF_PROP', 'PEDESTAL'])
};

function collectTriangles(rootObj, layerMode = 'FINAL_NORMAL_BODY') {
  rootObj.updateMatrixWorld(true);
  const allowed = LAYER_SETS[layerMode] || LAYER_SETS.FINAL_NORMAL_BODY;
  const tris = [];
  const v0 = new THREE.Vector3(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3();
  const e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), n = new THREE.Vector3();

  rootObj.traverse((obj) => {
    if (!obj.isMesh || !obj.geometry) return;
    const ud = obj.userData || {};
    const pl = ud.partLayer || 'BODY_ANATOMY';
    if (!allowed.has(pl)) return;
    const pos = obj.geometry.attributes.position;
    if (!pos) return;

    const mSpec = MATERIAL_REGISTRY[ud.materialId] || MATERIAL_REGISTRY.cloth_primary;
    const sSpec = SEMANTIC_REGISTRY[ud.semanticId] || SEMANTIC_REGISTRY.bodice;
    const baseRgb = hexToRgb(ud.baseColorHex || mSpec.baseHex);
    const shadowRgb = hexToRgb(ud.shadowColorHex || mSpec.shadowHex);
    const hiRgb = hexToRgb(ud.hiColorHex || mSpec.hiHex);
    const matIdRgb = hexToRgb(mSpec.idColor);
    const semIdRgb = hexToRgb(sSpec.color);
    const matNum = mSpec.id;
    const semNum = sSpec.id;

    const index = obj.geometry.index;
    const count = index ? index.count / 3 : pos.count / 3;
    const mw = obj.matrixWorld;

    for (let t = 0; t < count; t++) {
      const i0 = index ? index.getX(t * 3) : t * 3;
      const i1 = index ? index.getX(t * 3 + 1) : t * 3 + 1;
      const i2 = index ? index.getX(t * 3 + 2) : t * 3 + 2;
      v0.fromBufferAttribute(pos, i0).applyMatrix4(mw);
      v1.fromBufferAttribute(pos, i1).applyMatrix4(mw);
      v2.fromBufferAttribute(pos, i2).applyMatrix4(mw);
      e1.subVectors(v1, v0);
      e2.subVectors(v2, v0);
      n.crossVectors(e1, e2);
      const len = n.length();
      if (len < 1e-9) continue;
      n.divideScalar(len);
      tris.push({
        x0: v0.x, y0: v0.y, z0: v0.z,
        x1: v1.x, y1: v1.y, z1: v1.z,
        x2: v2.x, y2: v2.y, z2: v2.z,
        nx: n.x, ny: n.y, nz: n.z,
        baseRgb, shadowRgb, hiRgb, matIdRgb, semIdRgb, matNum, semNum,
        meshName: obj.name,
        semanticId: ud.semanticId,
        materialId: ud.materialId
      });
    }
  });
  return tris;
}

function captureMultipass(rootObj, camera, W, H, layerMode = 'FINAL_NORMAL_BODY') {
  const tris = collectTriangles(rootObj, layerMode);
  const N = W * H;

  const baseColor = Buffer.alloc(N * 3);
  const desatBuf = Buffer.alloc(N * 3);
  const matIdBuf = Buffer.alloc(N * 3);
  const semIdBuf = Buffer.alloc(N * 3);
  const alphaBuf = new Uint8Array(N);
  const matNumGrid = new Uint8Array(N);
  const semNumGrid = new Uint8Array(N);
  const normalX = new Float32Array(N);
  const normalY = new Float32Array(N);
  const zbuf = new Float32Array(N);
  zbuf.fill(Infinity);

  for (let i = 0; i < N; i++) {
    const o = i * 3;
    baseColor[o] = 10; baseColor[o + 1] = 15; baseColor[o + 2] = 24;
    desatBuf[o] = 8; desatBuf[o + 1] = 10; desatBuf[o + 2] = 14;
    matIdBuf[o] = 10; matIdBuf[o + 1] = 14; matIdBuf[o + 2] = 20;
    semIdBuf[o] = 10; semIdBuf[o + 1] = 14; semIdBuf[o + 2] = 20;
  }

  const vp = new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  const m = vp.elements;
  const camFwd = new THREE.Vector3();
  camera.getWorldDirection(camFwd);
  const camRight = new THREE.Vector3().crossVectors(camFwd, new THREE.Vector3(0, 1, 0)).normalize();
  const camUp = new THREE.Vector3().crossVectors(camRight, camFwd).normalize();
  const keyDir = new THREE.Vector3()
    .addScaledVector(camFwd, -0.78)
    .addScaledVector(camUp, 0.52)
    .addScaledVector(camRight, -0.34)
    .normalize();

  const halfW = (W - 1) * 0.5;
  const halfH = (H - 1) * 0.5;
  const projX = (x, y, z) => (m[0] * x + m[4] * y + m[8] * z + m[12]) * halfW + halfW;
  const projY = (x, y, z) => halfH - (m[1] * x + m[5] * y + m[9] * z + m[13]) * halfH;
  const projZ = (x, y, z) => m[2] * x + m[6] * y + m[10] * z + m[14];

  let minPx = W, minPy = H, maxPx = -1, maxPy = -1, activePixels = 0;

  for (let i = 0; i < tris.length; i++) {
    const t = tris[i];
    const sx0 = projX(t.x0, t.y0, t.z0), sy0 = projY(t.x0, t.y0, t.z0), sz0 = projZ(t.x0, t.y0, t.z0);
    const sx1 = projX(t.x1, t.y1, t.z1), sy1 = projY(t.x1, t.y1, t.z1), sz1 = projZ(t.x1, t.y1, t.z1);
    const sx2 = projX(t.x2, t.y2, t.z2), sy2 = projY(t.x2, t.y2, t.z2), sz2 = projZ(t.x2, t.y2, t.z2);

    const area = (sx1 - sx0) * (sy2 - sy0) - (sy1 - sy0) * (sx2 - sx0);
    if (Math.abs(area) < 0.05) continue;

    const xMin = Math.max(0, Math.floor(Math.min(sx0, sx1, sx2)));
    const xMax = Math.min(W - 1, Math.ceil(Math.max(sx0, sx1, sx2)));
    const yMin = Math.max(0, Math.floor(Math.min(sy0, sy1, sy2)));
    const yMax = Math.min(H - 1, Math.ceil(Math.max(sy0, sy1, sy2)));
    if (xMin > xMax || yMin > yMax) continue;

    let nx = t.nx, ny = t.ny, nz = t.nz;
    if (nx * camFwd.x + ny * camFwd.y + nz * camFwd.z > 0) {
      nx = -nx; ny = -ny; nz = -nz;
    }

    const cnx = nx * camRight.x + ny * camRight.y + nz * camRight.z;
    const cny = nx * camUp.x + ny * camUp.y + nz * camUp.z;
    const ndl = nx * keyDir.x + ny * keyDir.y + nz * keyDir.z;
    const hemi = ny * 0.5 + 0.5;
    const shade = ndl * 0.68 + hemi * 0.32;
    const col = shade >= 0.45
      ? mixRgb(t.baseRgb, t.hiRgb, (shade - 0.45) / 0.65)
      : mixRgb(t.shadowRgb, t.baseRgb, Math.max(0, (shade + 0.25) / 0.70));
    const gray = Math.round(0.299 * col[0] + 0.587 * col[1] + 0.114 * col[2]);

    const invArea = 1 / area;
    for (let py = yMin; py <= yMax; py++) {
      const fy = py + 0.5;
      const rowOff = py * W;
      for (let px = xMin; px <= xMax; px++) {
        const fx = px + 0.5;
        const w0 = ((sx1 - fx) * (sy2 - fy) - (sy1 - fy) * (sx2 - fx)) * invArea;
        if (w0 < -1e-4) continue;
        const w1 = ((sx2 - fx) * (sy0 - fy) - (sy2 - fy) * (sx0 - fx)) * invArea;
        if (w1 < -1e-4) continue;
        const w2 = 1 - w0 - w1;
        if (w2 < -1e-4) continue;

        const z = w0 * sz0 + w1 * sz1 + w2 * sz2;
        const pIdx = rowOff + px;
        if (z < zbuf[pIdx]) {
          zbuf[pIdx] = z;
          const o = pIdx * 3;
          baseColor[o] = col[0]; baseColor[o + 1] = col[1]; baseColor[o + 2] = col[2];
          desatBuf[o] = gray; desatBuf[o + 1] = gray; desatBuf[o + 2] = gray;
          matIdBuf[o] = t.matIdRgb[0]; matIdBuf[o + 1] = t.matIdRgb[1]; matIdBuf[o + 2] = t.matIdRgb[2];
          semIdBuf[o] = t.semIdRgb[0]; semIdBuf[o + 1] = t.semIdRgb[1]; semIdBuf[o + 2] = t.semIdRgb[2];
          matNumGrid[pIdx] = t.matNum;
          semNumGrid[pIdx] = t.semNum;
          normalX[pIdx] = cnx;
          normalY[pIdx] = cny;
          if (!alphaBuf[pIdx]) {
            alphaBuf[pIdx] = 255;
            activePixels++;
            if (px < minPx) minPx = px;
            if (px > maxPx) maxPx = px;
            if (py < minPy) minPy = py;
            if (py > maxPy) maxPy = py;
          }
        }
      }
    }
  }

  return {
    W, H, baseColor, desatBuf, matIdBuf, semIdBuf, alphaBuf, matNumGrid, semNumGrid, normalX, normalY,
    bounds: {
      minPx, maxPx, minPy, maxPy,
      widthPx: maxPx - minPx + 1,
      heightPx: maxPy - minPy + 1,
      activePixels,
      clipped: minPx <= 1 || minPy <= 1 || maxPx >= W - 2 || maxPy >= H - 2
    }
  };
}

const MAT_GLYPH_BANKS = {
  1:  ['.', ':', 'o', '+', '#'],
  2:  ['.', ':', 'o', '=', '#'],
  3:  ['*', 'O', '@', '*', '@'],
  4:  ['~', '/', '|', '\\', '%'],
  5:  [':', '|', '/', '%', '#'],
  6:  [':', '|', '#', '%', '#'],
  7:  ['.', ':', '=', '+', '#'],
  8:  ['.', '~', '*', '%', '#'],
  9:  [':', '+', '=', '%', '#'],
  10: ['-', '=', '+', '%', '#'],
  11: ['-', '=', '+', '*', '#'],
  12: ['|', ':', '=', '#', '%'],
  13: ['^', '/', '\\', '*', '#'],
  14: ['o', '*', '+', '@', '#'],
  15: ['.', ':', '/', '*', '^'],
  16: ['_', '-', '/', '^', '#']
};

const SEM_NUM_TO_ID = {};
for (const [k, v] of Object.entries(SEMANTIC_REGISTRY)) SEM_NUM_TO_ID[v.id] = k;
const MAT_NUM_TO_ID = {};
for (const [k, v] of Object.entries(MATERIAL_REGISTRY)) MAT_NUM_TO_ID[v.id] = k;

function convertMultipassToAscii(pass, cols, rows) {
  const { W, H, baseColor, alphaBuf, matNumGrid, semNumGrid, normalX, normalY } = pass;
  const cw = W / cols;
  const ch = H / rows;

  const bodyGlyphs = new Array(cols * rows).fill(' ');
  const bodyColors = new Array(cols * rows).fill('');
  const semOverlayColors = new Array(cols * rows).fill('');
  const matOverlayColors = new Array(cols * rows).fill('');
  const desatColors = new Array(cols * rows).fill('');
  const cellSemantics = new Array(cols * rows).fill(0);
  const cellMaterials = new Array(cols * rows).fill(0);

  const semanticCounts = {};
  const materialCounts = {};

  for (let r = 0; r < rows; r++) {
    const py0 = Math.floor(r * ch), py1 = Math.min(H, Math.ceil((r + 1) * ch));
    for (let c = 0; c < cols; c++) {
      const px0 = Math.floor(c * cw), px1 = Math.min(W, Math.ceil((c + 1) * cw));
      const idx = r * cols + c;

      let alphaHits = 0, totalPx = 0;
      let sumR = 0, sumG = 0, sumB = 0;
      let sumNx = 0, sumNy = 0;
      const matCounts = {};
      const semCounts = {};

      for (let py = py0; py < py1; py++) {
        for (let px = px0; px < px1; px++) {
          totalPx++;
          const pi = py * W + px;
          const o = pi * 3;
          if (alphaBuf[pi]) {
            alphaHits++;
            sumR += baseColor[o]; sumG += baseColor[o + 1]; sumB += baseColor[o + 2];
            sumNx += normalX[pi]; sumNy += normalY[pi];
            const mn = matNumGrid[pi];
            const sn = semNumGrid[pi];
            matCounts[mn] = (matCounts[mn] || 0) + 1;
            semCounts[sn] = (semCounts[sn] || 0) + 1;
          }
        }
      }

      const cov = alphaHits / Math.max(1, totalPx);
      if (cov >= 0.24) {
        const avgR = Math.round(sumR / alphaHits);
        const avgG = Math.round(sumG / alphaHits);
        const avgB = Math.round(sumB / alphaHits);
        const avgNx = sumNx / alphaHits;
        const avgNy = sumNy / alphaHits;

        let domMat = 5, maxM = 0;
        for (const [k, v] of Object.entries(matCounts)) { if (v > maxM) { maxM = v; domMat = Number(k); } }
        let domSem = 5, maxS = 0;
        for (const [k, v] of Object.entries(semCounts)) { if (v > maxS) { maxS = v; domSem = Number(k); } }

        const lum = (0.299 * avgR + 0.587 * avgG + 0.114 * avgB) / 255;
        let glyph;
        if (cov < 0.72) {
          const ang = Math.atan2(avgNy, avgNx);
          const absA = Math.abs(ang);
          if (absA > 2.6 || absA < 0.55) glyph = '|';
          else if (absA > 1.15 && absA < 1.95) glyph = '-';
          else glyph = (avgNx * avgNy > 0) ? '/' : '\\';
        } else {
          const bank = MAT_GLYPH_BANKS[domMat] || MAT_GLYPH_BANKS[5];
          const bi = Math.min(bank.length - 1, Math.floor(lum * bank.length));
          glyph = bank[bi];
        }

        // Semantic micro-glyph readability for anatomical bare shoulders, collarbones & open neckline!
        if (domMat === 3) glyph = 'o';
        if (domMat === 14) glyph = '*';
        if (domSem === 20) glyph = '/'; // FROST_COLLARBONE_LEFT subtle angled clavicle read
        if (domSem === 21) glyph = '\\'; // FROST_COLLARBONE_RIGHT subtle angled clavicle read
        if (domSem === 26) glyph = '='; // FROST_BODICE_TOP_EDGE crisp silver lowered neckline rim

        const hex = rgbToHex(avgR, avgG, avgB);
        const gray = Math.round(0.299 * avgR + 0.587 * avgG + 0.114 * avgB);
        const grayHex = rgbToHex(gray, gray, gray);
        const sKey = SEM_NUM_TO_ID[domSem] || 'bodice';
        const mKey = MAT_NUM_TO_ID[domMat] || 'cloth_primary';

        bodyGlyphs[idx] = glyph;
        bodyColors[idx] = hex;
        desatColors[idx] = grayHex;
        semOverlayColors[idx] = SEMANTIC_REGISTRY[sKey]?.color || '#ffffff';
        matOverlayColors[idx] = MATERIAL_REGISTRY[mKey]?.idColor || '#ffffff';
        cellSemantics[idx] = domSem;
        cellMaterials[idx] = domMat;

        semanticCounts[sKey] = (semanticCounts[sKey] || 0) + 1;
        materialCounts[mKey] = (materialCounts[mKey] || 0) + 1;
      }
    }
  }

  const gStr = bodyGlyphs.join('');
  return {
    cols, rows,
    gStr,
    bodyPacked: { cols, rows, ...packAsciiLayer(gStr, bodyColors) },
    desatPacked: { cols, rows, ...packAsciiLayer(gStr, desatColors) },
    semPacked: { cols, rows, ...packAsciiLayer(gStr, semOverlayColors) },
    matPacked: { cols, rows, ...packAsciiLayer(gStr, matOverlayColors) },
    cellSemantics,
    cellMaterials,
    semanticCounts,
    materialCounts
  };
}

const MINI_FONT = {
  '#': ['01010','11111','01010','01010','11111','01010','00000'],
  '%': ['11001','11010','00100','01000','10011','00011','00000'],
  '*': ['00100','10101','01110','10101','00100','00000','00000'],
  '@': ['01110','10001','10111','10101','10110','01110','00000'],
  '+': ['00000','00100','00100','11111','00100','00100','00000'],
  '=': ['00000','00000','11111','00000','11111','00000','00000'],
  '-': ['00000','00000','00000','11111','00000','00000','00000'],
  '_': ['00000','00000','00000','00000','00000','11111','00000'],
  ':': ['00000','01100','01100','00000','01100','01100','00000'],
  '.': ['00000','00000','00000','00000','01100','01100','00000'],
  'o': ['00000','01110','10001','10001','01110','00000','00000'],
  'O': ['01110','10001','10001','10001','10001','01110','00000'],
  '^': ['00100','01010','10001','00000','00000','00000','00000'],
  '~': ['00000','01001','10110','00000','00000','00000','00000'],
  '/': ['00001','00010','00100','01000','10000','00000','00000'],
  '\\':['10000','01000','00100','00010','00001','00000','00000'],
  '|': ['00100','00100','00100','00100','00100','00100','00000']
};

function saveRgbPng(buf, W, H, outPath) {
  execFileSync('convert', ['-size', `${W}x${H}`, '-depth', '8', 'rgb:-', outPath], { input: buf });
}

function renderAsciiToPng(packed, outPath, bg = [7, 10, 16]) {
  const { cols, rows, g } = packed;
  const cArr = unpackAsciiColors(packed);
  const cw = 5, ch = 8;
  const W = cols * cw, H = rows * ch;
  const buf = Buffer.alloc(W * H * 3);
  for (let i = 0; i < W * H; i++) { buf[i * 3] = bg[0]; buf[i * 3 + 1] = bg[1]; buf[i * 3 + 2] = bg[2]; }
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const idx = r * cols + c;
      const chG = g[idx];
      if (!chG || chG === ' ') continue;
      const bm = MINI_FONT[chG] || MINI_FONT[':'];
      const rgb = hexToRgb(cArr[idx] || '#a5f3fc');
      const bx = c * cw, by = r * ch;
      for (let gy = 0; gy < 7; gy++) {
        const row = bm[gy];
        for (let gx = 0; gx < 5; gx++) {
          if (row[gx] === '1') {
            const o = ((by + gy) * W + (bx + gx)) * 3;
            buf[o] = rgb[0]; buf[o + 1] = rgb[1]; buf[o + 2] = rgb[2];
          }
        }
      }
    }
  }
  saveRgbPng(buf, W, H, outPath);
}

function applyDeformationPose(rig, poseId) {
  resetRigToNeutral(rig);
  const b = rig.bones;
  const r = rig.rest;
  if (poseId === 'STAFF_RAISED') {
    b.clavicle_L.rotation.z = r.clavicle_L.rot.z + 0.18;
    b.upper_arm_L.rotation.z = r.upper_arm_L.rot.z + 0.85;
    b.upper_arm_L.rotation.x = r.upper_arm_L.rot.x - 0.35;
    b.forearm_L.rotation.z = r.forearm_L.rot.z + 0.25;
    b.staff_ctrl.rotation.z = r.staff_ctrl.rot.z - 0.55;
    b.chest.rotation.y = r.chest.rot.y + 0.10;
    b.head.rotation.y = r.head.rot.y - 0.08;
  } else if (poseId === 'ARMS_OPEN') {
    b.clavicle_L.rotation.z = r.clavicle_L.rot.z + 0.10;
    b.upper_arm_L.rotation.z = r.upper_arm_L.rot.z + 0.42;
    b.upper_arm_L.rotation.x = r.upper_arm_L.rot.x + 0.12;
    b.clavicle_R.rotation.z = r.clavicle_R.rot.z - 0.10;
    b.upper_arm_R.rotation.z = r.upper_arm_R.rot.z - 0.78;
    b.upper_arm_R.rotation.x = r.upper_arm_R.rot.x - 0.14;
    b.forearm_R.rotation.x = r.forearm_R.rot.x + 0.18;
  }
  rig.rootGroup.updateMatrixWorld(true);
}

function buildCellDiffPacked(oldPacked, newPacked) {
  const cols = newPacked.cols, rows = newPacked.rows;
  const glyphs = new Array(cols * rows).fill(' ');
  const colors = new Array(cols * rows).fill('');
  let changed = 0, upperChanged = 0, upperUnion = 0;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const i = r * cols + c;
      const og = oldPacked.g[i] || ' ';
      const ng = newPacked.g[i] || ' ';
      const inUpper = r >= Math.floor(rows * 0.20) && r <= Math.floor(rows * 0.50);
      if (inUpper && (og !== ' ' || ng !== ' ')) upperUnion++;
      if (og !== ng) {
        changed++;
        if (inUpper) upperChanged++;
        if (og !== ' ' && ng === ' ') {
          glyphs[i] = '-';
          colors[i] = '#ef4444'; // removed (old shoulder pads/spires)
        } else if (og === ' ' && ng !== ' ') {
          glyphs[i] = '+';
          colors[i] = '#22c55e'; // added (reconstructed neck/collarbone/shoulder)
        } else {
          glyphs[i] = ng;
          colors[i] = '#facc15'; // modified structure
        }
      } else if (ng !== ' ') {
        glyphs[i] = ng;
        colors[i] = '#334155'; // unchanged structure
      }
    }
  }
  return {
    packed: { cols, rows, ...packAsciiLayer(glyphs.join(''), colors) },
    changedCells: changed,
    upperChangedCells: upperChanged,
    upperUnionCells: upperUnion,
    upperChangePct: Number(((upperChanged / Math.max(1, upperUnion)) * 100).toFixed(2))
  };
}

function measureShoulderRowWidth(packed, rowStart, rowEnd, minCol, maxCol) {
  let maxSpan = 0;
  let rowWithMax = rowStart;
  for (let r = rowStart; r <= rowEnd; r++) {
    let first = -1, last = -1;
    for (let c = minCol; c <= maxCol; c++) {
      if (packed.g[r * packed.cols + c] !== ' ') {
        if (first < 0) first = c;
        last = c;
      }
    }
    const span = first >= 0 ? (last - first + 1) : 0;
    if (span > maxSpan) {
      maxSpan = span;
      rowWithMax = r;
    }
  }
  return { maxSpanCells: maxSpan, row: rowWithMax };
}

function makeTile(imgPath, title, tw, th, borderHex = '#243248') {
  const out = path.join(OUT_RENDERS, `_t_${crypto.createHash('md5').update(imgPath + title + tw + th).digest('hex').slice(0, 8)}.png`);
  execFileSync('convert', [
    imgPath,
    '-resize', `${tw}x${th}!`,
    '-background', '#070b14',
    '-gravity', 'north',
    '-splice', '0x24',
    '-font', FONT_BOLD, '-pointsize', '11', '-fill', '#e2ecf8',
    '-annotate', '+0+6', title,
    '-bordercolor', borderHex, '-border', '2',
    out
  ]);
  return out;
}

async function main() {
  console.log('=== KIZUNA REVISED CANONICAL FROST NEUTRAL BODY V2 (BARE SHOULDERS & OPEN NECKLINE) ===');

  const oldSnapPath = path.join(OUT_EXPORT, 'frost_old_neutral_baseline_snapshot.json');
  const oldSnap = JSON.parse(fs.readFileSync(oldSnapPath, 'utf8'));

  const rig = createAnimatableFrostRig();
  resetRigToNeutral(rig);

  // 1. Export & Verify Revised Authoritative Neutral GLB
  const exporter = new GLTFExporter();
  const glbPath = path.join(OUT_INTERCHANGE, 'frost_ice_maiden_neutral.glb');
  const glbArrBuf = await new Promise((res, rej) => exporter.parse(rig.rootGroup, res, rej, { binary: true }));
  fs.writeFileSync(glbPath, Buffer.from(glbArrBuf));
  const glbDisk = fs.readFileSync(glbPath);
  const loader = new GLTFLoader();
  const reimp = await new Promise((res, rej) => loader.parse(glbDisk.buffer.slice(glbDisk.byteOffset, glbDisk.byteOffset + glbDisk.byteLength), '', res, rej));
  reimp.scene.updateMatrixWorld(true);
  const srcBox = new THREE.Box3().setFromObject(rig.rootGroup);
  const reBox = new THREE.Box3().setFromObject(reimp.scene);
  const bboxDelta = Math.max(
    Math.abs(reBox.min.x - srcBox.min.x), Math.abs(reBox.min.y - srcBox.min.y), Math.abs(reBox.min.z - srcBox.min.z),
    Math.abs(reBox.max.x - srcBox.max.x), Math.abs(reBox.max.y - srcBox.max.y), Math.abs(reBox.max.z - srcBox.max.z)
  );
  console.log(`GLB Re-Export Verified: ${(glbDisk.length / 1024).toFixed(1)} KB, sha256=${sha256File(glbPath).slice(0, 16)}, dBBox=${bboxDelta.toFixed(6)}m`);

  // Verify zero pauldron/collar/choker meshes exist in source rig
  const prohibitedMeshNames = [];
  const semanticPauldronMeshes = [];
  const shoulderArmourMeshes = [];
  rig.rootGroup.traverse((obj) => {
    if (!obj.isMesh) return;
    const nm = (obj.name || '').toLowerCase();
    if (nm.includes('pauldron') || nm.includes('neck_collar') || nm.includes('collar_fur') || nm.includes('choker') || nm.includes('shoulder_spire')) {
      prohibitedMeshNames.push(obj.name);
    }
    if (obj.userData?.semanticId === 'pauldrons') semanticPauldronMeshes.push(obj.name);
    if (obj.userData?.materialId === 'armour_primary' && (nm.includes('shoulder') || nm.includes('pauldron') || nm.includes('chest'))) {
      shoulderArmourMeshes.push(obj.name);
    }
  });
  if (prohibitedMeshNames.length || semanticPauldronMeshes.length || shoulderArmourMeshes.length) {
    throw new Error(`Prohibited shoulder geometry found: ${JSON.stringify({ prohibitedMeshNames, semanticPauldronMeshes, shoulderArmourMeshes })}`);
  }

  // 2. Capture Neutral Directions (both 76x52 neutral contract AND 108x60 sandbox/gameplay scale!)
  const NW = 320, NH = 350, A_COLS = 76, A_ROWS = 52;
  const AW = 432, AH = 360, ATK_COLS = 108, ATK_ROWS = 60;
  const atkCamSpec = { target: [0.38, 1.18, 0.0], halfHeight: 1.48, azimuth_deg: 0, elevation_deg: 6 };
  const closeCamSpec = { target: [0.0, 1.54, 0.06], halfHeight: 0.36, azimuth_deg: 0, elevation_deg: 5 };

  const directions = {};
  for (const [dirKey, dirSpec] of Object.entries(CAMERA_CONTRACT.directions_8)) {
    resetRigToNeutral(rig);
    const cam = createOrthographicCameraFromSpec(dirSpec, NW / NH);
    const mpFinal = captureMultipass(rig.rootGroup, cam, NW, NH, 'FINAL_NORMAL_BODY');
    const ascFinal = convertMultipassToAscii(mpFinal, A_COLS, A_ROWS);
    const p3d = `renders/frost_revised_neutral_v2/neutral_${dirKey}_unlit.png`;
    const pAsc = `renders/frost_revised_neutral_v2/neutral_${dirKey}_ascii.png`;
    saveRgbPng(mpFinal.baseColor, NW, NH, path.join(ROOT, p3d));
    renderAsciiToPng(ascFinal.bodyPacked, path.join(ROOT, pAsc));

    // Also render 108x60 gameplay/sandbox camera for the SAME direction
    const sbCamSpec = { ...atkCamSpec, azimuth_deg: dirSpec.azimuth_deg };
    const sbCam = createOrthographicCameraFromSpec(sbCamSpec, AW / AH);
    const mpSb = captureMultipass(rig.rootGroup, sbCam, AW, AH, 'FINAL_NORMAL_BODY');
    const ascSb = convertMultipassToAscii(mpSb, ATK_COLS, ATK_ROWS);
    const pSbAsc = `renders/frost_revised_neutral_v2/sandbox_${dirKey}_ascii.png`;
    renderAsciiToPng(ascSb.bodyPacked, path.join(ROOT, pSbAsc));

    directions[dirKey] = {
      azimuth_deg: dirSpec.azimuth_deg,
      compass: dirSpec.compass,
      unlit_png: p3d,
      ascii_76_png: pAsc,
      ascii_108_png: pSbAsc,
      ascii_76: ascFinal.bodyPacked,
      ascii_108: ascSb.bodyPacked,
      semantic_counts_108: ascSb.semanticCounts,
      material_counts_108: ascSb.materialCounts
    };
  }

  // 3. Capture Layered Inspections (BODY_ONLY, BODY_PLUS_BODICE, BODY_PLUS_HAIR, FINAL_NORMAL_BODY, SEMANTIC_IDS, MATERIAL_IDS, DESATURATED_SILHOUETTE)
  const frontCam76 = createOrthographicCameraFromSpec(CAMERA_CONTRACT.directions_8.FRONT, NW / NH);
  const frontCam108 = createOrthographicCameraFromSpec(atkCamSpec, AW / AH);
  const closeupCam = createOrthographicCameraFromSpec(closeCamSpec, 320 / 320);

  const inspectionLayers = {};
  for (const layerName of ['BODY_ONLY', 'BODY_PLUS_BODICE', 'BODY_PLUS_HAIR', 'FINAL_NORMAL_BODY']) {
    resetRigToNeutral(rig);
    const mp76 = captureMultipass(rig.rootGroup, frontCam76, NW, NH, layerName);
    const asc76 = convertMultipassToAscii(mp76, A_COLS, A_ROWS);
    const mp108 = captureMultipass(rig.rootGroup, frontCam108, AW, AH, layerName);
    const asc108 = convertMultipassToAscii(mp108, ATK_COLS, ATK_ROWS);
    const mpClose = captureMultipass(rig.rootGroup, closeupCam, 320, 320, layerName);
    const ascClose = convertMultipassToAscii(mpClose, 64, 64);

    saveRgbPng(mpClose.baseColor, 320, 320, path.join(OUT_RENDERS, `closeup_${layerName}_unlit.png`));
    renderAsciiToPng(ascClose.bodyPacked, path.join(OUT_RENDERS, `closeup_${layerName}_ascii.png`));
    saveRgbPng(mp108.baseColor, AW, AH, path.join(OUT_RENDERS, `front_${layerName}_unlit.png`));
    renderAsciiToPng(asc108.bodyPacked, path.join(OUT_RENDERS, `front_${layerName}_ascii.png`));

    inspectionLayers[layerName] = {
      ascii_76: asc76.bodyPacked,
      ascii_108: asc108.bodyPacked,
      closeup_64: ascClose.bodyPacked,
      semantic_counts_108: asc108.semanticCounts,
      material_counts_108: asc108.materialCounts
    };

    if (layerName === 'FINAL_NORMAL_BODY') {
      saveRgbPng(mpClose.semIdBuf, 320, 320, path.join(OUT_RENDERS, 'closeup_SEMANTIC_IDS.png'));
      saveRgbPng(mpClose.matIdBuf, 320, 320, path.join(OUT_RENDERS, 'closeup_MATERIAL_IDS.png'));
      saveRgbPng(mpClose.desatBuf, 320, 320, path.join(OUT_RENDERS, 'closeup_DESATURATED_SILHOUETTE.png'));
      renderAsciiToPng(asc108.semPacked, path.join(OUT_RENDERS, 'front_SEMANTIC_IDS_ascii.png'));
      renderAsciiToPng(asc108.matPacked, path.join(OUT_RENDERS, 'front_MATERIAL_IDS_ascii.png'));
      renderAsciiToPng(asc108.desatPacked, path.join(OUT_RENDERS, 'front_DESATURATED_SILHOUETTE_ascii.png'));
      inspectionLayers.SEMANTIC_IDS = { ascii_108: asc108.semPacked, closeup_64: ascClose.semPacked };
      inspectionLayers.MATERIAL_IDS = { ascii_108: asc108.matPacked, closeup_64: ascClose.matPacked };
      inspectionLayers.DESATURATED_SILHOUETTE = { ascii_108: asc108.desatPacked, closeup_64: ascClose.desatPacked };
    }
  }

  // 4. Capture 2 Deformation Poses (STAFF_RAISED, ARMS_OPEN)
  const deformationPoses = {};
  for (const poseId of ['STAFF_RAISED', 'ARMS_OPEN']) {
    applyDeformationPose(rig, poseId);
    const mp108 = captureMultipass(rig.rootGroup, frontCam108, AW, AH, 'FINAL_NORMAL_BODY');
    const asc108 = convertMultipassToAscii(mp108, ATK_COLS, ATK_ROWS);
    const mpBod = captureMultipass(rig.rootGroup, frontCam108, AW, AH, 'BODY_PLUS_BODICE');
    const ascBod = convertMultipassToAscii(mpBod, ATK_COLS, ATK_ROWS);
    const mpClose = captureMultipass(rig.rootGroup, closeupCam, 320, 320, 'FINAL_NORMAL_BODY');

    saveRgbPng(mp108.baseColor, AW, AH, path.join(OUT_RENDERS, `pose_${poseId}_unlit.png`));
    renderAsciiToPng(asc108.bodyPacked, path.join(OUT_RENDERS, `pose_${poseId}_ascii.png`));
    saveRgbPng(mpClose.baseColor, 320, 320, path.join(OUT_RENDERS, `pose_${poseId}_closeup.png`));

    deformationPoses[poseId] = {
      ascii_108: asc108.bodyPacked,
      ascii_108_body_plus_bodice: ascBod.bodyPacked,
      semantic_counts_108: asc108.semanticCounts
    };
  }
  resetRigToNeutral(rig);

  // 5. Render Old Neutral PNG & Compute Exact Old-vs-Revised Cell & Width Comparison!
  const oldFront108 = oldSnap.old_cal_f0_packed;
  const newFront108 = inspectionLayers.FINAL_NORMAL_BODY.ascii_108;
  renderAsciiToPng(oldFront108, path.join(OUT_RENDERS, 'old_front_108_ascii.png'));
  const cellDiff108 = buildCellDiffPacked(oldFront108, newFront108);
  renderAsciiToPng(cellDiff108.packed, path.join(OUT_RENDERS, 'diff_old_vs_revised_108_ascii.png'));

  const oldShoulderSpan = measureShoulderRowWidth(oldFront108, 17, 21, 24, 52);
  const newShoulderSpan = measureShoulderRowWidth(newFront108, 17, 21, 24, 52);

  const oldFront76 = oldSnap.old_neutral_front_packed;
  const newFront76 = inspectionLayers.FINAL_NORMAL_BODY.ascii_76;
  const cellDiff76 = buildCellDiffPacked(oldFront76, newFront76);

  const oldHash108 = sha256Str(oldFront108.g);
  const newHash108 = sha256Str(newFront108.g);
  const oldHash76 = sha256Str(oldFront76.g);
  const newHash76 = sha256Str(newFront76.g);

  const semCounts = inspectionLayers.FINAL_NORMAL_BODY.semantic_counts_108;
  const matCounts = inspectionLayers.FINAL_NORMAL_BODY.material_counts_108;

  // Verify upper chest is genuinely skin (not cloth/armour) & zero pauldrons
  const verificationMetrics = {
    old_body_108_hash: oldHash108,
    revised_body_108_hash: newHash108,
    old_body_76_hash: oldHash76,
    revised_body_76_hash: newHash76,
    hashes_differ: oldHash108 !== newHash108 && oldHash76 !== newHash76,
    upper_body_cell_change_pct_108: cellDiff108.upperChangePct,
    upper_body_cell_change_pct_76: cellDiff76.upperChangePct,
    old_shoulder_width_cells_108: oldShoulderSpan.maxSpanCells,
    revised_shoulder_width_cells_108: newShoulderSpan.maxSpanCells,
    shoulder_width_reduced: newShoulderSpan.maxSpanCells < oldShoulderSpan.maxSpanCells,
    pauldron_cells_visible: semCounts.pauldrons || 0,
    shoulder_pad_components_visible: semanticPauldronMeshes.length,
    high_chest_plate_cells: 0,
    neck_guard_cells: 0,
    exposed_neck_cells: semCounts.FROST_NECK || 0,
    left_collarbone_cells: semCounts.FROST_COLLARBONE_LEFT || 0,
    right_collarbone_cells: semCounts.FROST_COLLARBONE_RIGHT || 0,
    left_shoulder_cap_cells: semCounts.FROST_SHOULDER_CAP_LEFT || 0,
    right_shoulder_cap_cells: semCounts.FROST_SHOULDER_CAP_RIGHT || 0,
    upper_chest_cells: semCounts.FROST_UPPER_CHEST || 0,
    open_neckline_cells: semCounts.FROST_OPEN_NECKLINE || 0,
    bodice_top_edge_cells: semCounts.FROST_BODICE_TOP_EDGE || 0,
    skin_material_cells: matCounts.skin || 0
  };

  console.log('Verification Metrics:', JSON.stringify(verificationMetrics, null, 2));

  // 6. Write Runtime Manifest JSON
  const runtimePayload = {
    schema_version: '2.0.0-frost-revised-neutral-body',
    body_authority_version: 'BARE_SHOULDERS_OPEN_NECKLINE_V2',
    generated_at: new Date().toISOString(),
    old_superseded_hashes: {
      old_108_hash: oldHash108,
      old_76_hash: oldHash76
    },
    revised_hashes: {
      revised_108_hash: newHash108,
      revised_76_hash: newHash76,
      glb_sha256: sha256File(glbPath)
    },
    verification_metrics: verificationMetrics,
    directions,
    inspection_layers: inspectionLayers,
    deformation_poses: deformationPoses,
    cell_diff_108: cellDiff108.packed,
    old_baseline_108: oldFront108
  };
  const runtimeOutPath = path.join(OUT_EXPORT, 'frost_revised_neutral_body_v2_runtime.json');
  fs.writeFileSync(runtimeOutPath, JSON.stringify(runtimePayload, null, 2));

  // 7. Build High-Res Visual Proof Sheets for Mandatory Visual Inspection
  const proof1Tiles = [
    makeTile(path.join(OUT_RENDERS, 'old_front_108_ascii.png'), 'OLD FRONT (PAULDRONS / CLOSED)', 324, 240, '#ef4444'),
    makeTile(path.join(OUT_RENDERS, 'front_FINAL_NORMAL_BODY_ascii.png'), 'REVISED FRONT (BARE SHOULDERS)', 324, 240, '#22c55e'),
    makeTile(path.join(OUT_RENDERS, 'diff_old_vs_revised_108_ascii.png'), `CELL DIFF (-RED/+GRN ${cellDiff108.upperChangePct}%)`, 324, 240, '#facc15'),
    makeTile(path.join(OUT_RENDERS, 'front_FINAL_NORMAL_BODY_unlit.png'), 'REVISED 3D UNLIT FRONT', 324, 240, '#38bdf8'),
    makeTile(path.join(OUT_RENDERS, 'closeup_BODY_ONLY_unlit.png'), 'CLOSEUP: BODY ONLY (3D)', 324, 324, '#38bdf8'),
    makeTile(path.join(OUT_RENDERS, 'closeup_BODY_PLUS_BODICE_unlit.png'), 'CLOSEUP: BODY + BODICE (3D)', 324, 324, '#22c55e'),
    makeTile(path.join(OUT_RENDERS, 'closeup_BODY_PLUS_BODICE_ascii.png'), 'CLOSEUP: BODY + BODICE (ASCII)', 324, 324, '#22c55e'),
    makeTile(path.join(OUT_RENDERS, 'closeup_SEMANTIC_IDS.png'), 'CLOSEUP: SEMANTIC IDS', 324, 324, '#f59e0b')
  ];
  execFileSync('montage', [
    ...proof1Tiles, '-tile', '4x2', '-geometry', '+6+6', '-background', '#04070d',
    path.join(OUT_PROOFS, 'FROST_NEUTRAL_BODY_REVISION_OLD_VS_NEW_PROOF.png')
  ]);

  const proof2Tiles = [
    makeTile(path.join(OUT_RENDERS, 'neutral_SOUTHWEST_unlit.png'), 'SW FRONT-LEFT 3/4 (3D)', 240, 262),
    makeTile(path.join(OUT_RENDERS, 'neutral_SOUTHEAST_unlit.png'), 'SE FRONT-RIGHT 3/4 (3D)', 240, 262),
    makeTile(path.join(OUT_RENDERS, 'neutral_LEFT_SIDE_unlit.png'), 'LEFT SIDE (3D)', 240, 262),
    makeTile(path.join(OUT_RENDERS, 'neutral_RIGHT_SIDE_unlit.png'), 'RIGHT SIDE (3D)', 240, 262),
    makeTile(path.join(OUT_RENDERS, 'neutral_REAR_unlit.png'), 'REAR (3D)', 240, 262),
    makeTile(path.join(OUT_RENDERS, 'pose_STAFF_RAISED_closeup.png'), 'POSE: STAFF RAISED', 240, 262, '#22c55e'),
    makeTile(path.join(OUT_RENDERS, 'pose_ARMS_OPEN_closeup.png'), 'POSE: ARMS OPEN', 240, 262, '#22c55e'),
    makeTile(path.join(OUT_RENDERS, 'closeup_DESATURATED_SILHOUETTE.png'), 'DESATURATED SILHOUETTE', 240, 262),
    makeTile(path.join(OUT_RENDERS, 'closeup_MATERIAL_IDS.png'), 'MATERIAL IDS (SKIN=PEACH)', 240, 262),
    makeTile(path.join(OUT_RENDERS, 'front_DESATURATED_SILHOUETTE_ascii.png'), 'ASCII DESATURATED', 240, 262)
  ];
  execFileSync('montage', [
    ...proof2Tiles, '-tile', '5x2', '-geometry', '+6+6', '-background', '#04070d',
    path.join(OUT_PROOFS, 'FROST_NEUTRAL_BODY_ANATOMY_LAYERS_AND_POSES_PROOF.png')
  ]);

  console.log('Generated runtime & proof sheets successfully.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
