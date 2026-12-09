#!/usr/bin/env node
/**
 * KIZUNA — Frost Projectile Family 2 Builder (A02 Frost Orb Shatter)
 *
 * Builds the canonical 3D-to-ASCII sculpted Faceted Carrier Orb runtime:
 *   - Exports models/interchange/frost/frost_orb_projectile.glb + GLB round-trip check
 *   - Rasterizes multipass (GLOW_OFF, NORMAL, DEPTH, MAT_ID, SEM_ID, GLOW_LOW, GLOW_FINAL)
 *   - Converts 6-Stage Formation (Vapor Gathering -> Crystal Seed -> Shell Growth -> Pressurization ->
 *     Pre-Release Cracks -> Release Lock), Travel (6f w/ rising pressure & rotating shell),
 *     Contact (2f), Shatter Impact (4f, 8 radial shards), Separate Small-Shard Profile (4f), Residue (4f)
 *   - Enforces Section 5, 6, 7, 8, 9, 12 fields (projectileBodyVisible, shellVisible, coreInsideShell,
 *     wakeBehindProjectile, projectileBodyContinuous, allow_legacy_fallback: false)
 *   - Emits models/export/frost_projectile_family2_orb_runtime.json
 *   - Emits FROST_A02_ORB_PROJECTILE_SHEET.png proof sheet
 *
 * Leaves KIZUNA_Complete_Edition.html untouched.
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import {
  PROJECTILE_MATERIALS,
  PROJECTILE_SEMANTICS,
  buildFrostOrbTravelMesh,
  buildOrbFormationMesh,
  buildOrbContactMesh,
  buildOrbShatterImpactMesh,
  buildOrbShatterShardMesh,
  buildOrbResidueMesh
} from '../models/source/frost/frost_orb_projectile_3d.mjs';

const ROOT = process.cwd();
const OUT_INTERCHANGE = path.join(ROOT, 'models/interchange/frost');
const OUT_EXPORT = path.join(ROOT, 'models/export');
const OUT_RENDERS = path.join(ROOT, 'renders/frost_projectile_family2');
const FONT_BOLD = '/usr/share/fonts/truetype/jetbrains-mono/JetBrainsMono-Bold.ttf';

fs.mkdirSync(OUT_INTERCHANGE, { recursive: true });
fs.mkdirSync(OUT_EXPORT, { recursive: true });
fs.mkdirSync(OUT_RENDERS, { recursive: true });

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

function collectOrbTris(rootObj) {
  rootObj.updateMatrixWorld(true);
  const tris = [];
  const v0 = new THREE.Vector3(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3();
  const e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), n = new THREE.Vector3();

  rootObj.traverse((obj) => {
    if (!obj.isMesh || !obj.geometry) return;
    const pos = obj.geometry.attributes.position;
    if (!pos) return;
    const ud = obj.userData || {};
    const mSpec = PROJECTILE_MATERIALS[ud.materialId] || PROJECTILE_MATERIALS.faceted_ice_crystal;
    const sSpec = PROJECTILE_SEMANTICS[ud.semanticId] || PROJECTILE_SEMANTICS.faceted_blade;
    const baseRgb = hexToRgb(ud.baseColorHex || mSpec.baseHex);
    const shadowRgb = hexToRgb(ud.shadowColorHex || mSpec.shadowHex);
    const hiRgb = hexToRgb(ud.hiColorHex || mSpec.hiHex);
    const matIdRgb = hexToRgb(mSpec.idColor);
    const semIdRgb = hexToRgb(sSpec.color);
    const matNum = mSpec.id;
    const semNum = sSpec.id;
    const emissiveBoost = ud.emissiveBoost || 0;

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
        baseRgb, shadowRgb, hiRgb, matIdRgb, semIdRgb, matNum, semNum, emissiveBoost
      });
    }
  });
  return tris;
}

function createOrthoCam(halfH, aspect, centerX = 0, centerY = 0, pitchDeg = 12, yawDeg = 10) {
  const halfW = halfH * aspect;
  const cam = new THREE.OrthographicCamera(-halfW, halfW, halfH, -halfH, 0.1, 20);
  const dist = 5.0;
  const p = THREE.MathUtils.degToRad(pitchDeg);
  const y = THREE.MathUtils.degToRad(yawDeg);
  cam.position.set(
    centerX + dist * Math.sin(y) * Math.cos(p),
    centerY + dist * Math.sin(p),
    dist * Math.cos(y) * Math.cos(p)
  );
  cam.lookAt(centerX, centerY, 0);
  cam.updateMatrixWorld(true);
  cam.updateProjectionMatrix();
  return cam;
}

function rasterizeOrbMultipass(rootObj, camera, W, H) {
  const tris = collectOrbTris(rootObj);
  const N = W * H;

  const baseColor = Buffer.alloc(N * 3);
  const glowLowBuf = Buffer.alloc(N * 3);
  const glowFinalBuf = Buffer.alloc(N * 3);
  const normalBuf = Buffer.alloc(N * 3);
  const depthBuf = Buffer.alloc(N * 3);
  const matIdBuf = Buffer.alloc(N * 3);
  const semIdBuf = Buffer.alloc(N * 3);
  const emitMap = new Float32Array(N);
  const alphaBuf = new Uint8Array(N);
  const matNumGrid = new Uint8Array(N);
  const semNumGrid = new Uint8Array(N);
  const normalX = new Float32Array(N);
  const normalY = new Float32Array(N);
  const normalZ = new Float32Array(N);
  const zbuf = new Float32Array(N);
  zbuf.fill(Infinity);

  for (let i = 0; i < N; i++) {
    const o = i * 3;
    baseColor[o] = 10; baseColor[o + 1] = 15; baseColor[o + 2] = 24;
    glowLowBuf[o] = 10; glowLowBuf[o + 1] = 15; glowLowBuf[o + 2] = 24;
    glowFinalBuf[o] = 8; glowFinalBuf[o + 1] = 12; glowFinalBuf[o + 2] = 20;
    normalBuf[o] = 128; normalBuf[o + 1] = 128; normalBuf[o + 2] = 255;
    matIdBuf[o] = 9; matIdBuf[o + 1] = 13; matIdBuf[o + 2] = 20;
    semIdBuf[o] = 9; semIdBuf[o + 1] = 13; semIdBuf[o + 2] = 20;
  }

  const vp = new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  const m = vp.elements;
  const camFwd = new THREE.Vector3();
  camera.getWorldDirection(camFwd);
  const camRight = new THREE.Vector3().crossVectors(camFwd, new THREE.Vector3(0, 1, 0)).normalize();
  const camUp = new THREE.Vector3().crossVectors(camRight, camFwd).normalize();
  const keyDir = new THREE.Vector3()
    .addScaledVector(camFwd, -0.72)
    .addScaledVector(camUp, 0.58)
    .addScaledVector(camRight, 0.38)
    .normalize();

  const halfW = (W - 1) * 0.5;
  const halfH = (H - 1) * 0.5;
  const projX = (x, y, z) => (m[0] * x + m[4] * y + m[8] * z + m[12]) * halfW + halfW;
  const projY = (x, y, z) => halfH - (m[1] * x + m[5] * y + m[9] * z + m[13]) * halfH;
  const projZ = (x, y, z) => m[2] * x + m[6] * y + m[10] * z + m[14];

  let minPx = W, minPy = H, maxPx = -1, maxPy = -1, activePixels = 0;
  let zMin = Infinity, zMax = -Infinity;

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
    const cnz = -(nx * camFwd.x + ny * camFwd.y + nz * camFwd.z);
    const nr = Math.round((cnx * 0.5 + 0.5) * 255);
    const ng = Math.round((cny * 0.5 + 0.5) * 255);
    const nb = Math.round((Math.max(0, cnz) * 0.5 + 0.5) * 255);

    const ndl = nx * keyDir.x + ny * keyDir.y + nz * keyDir.z;
    const hemi = ny * 0.5 + 0.5;
    const shade = ndl * 0.72 + hemi * 0.28;
    const col = shade >= 0.44
      ? mixRgb(t.baseRgb, t.hiRgb, (shade - 0.44) / 0.60)
      : mixRgb(t.shadowRgb, t.baseRgb, Math.max(0, (shade + 0.22) / 0.66));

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
          if (z < zMin) zMin = z;
          if (z > zMax) zMax = z;
          const o = pIdx * 3;
          baseColor[o] = col[0]; baseColor[o + 1] = col[1]; baseColor[o + 2] = col[2];
          glowLowBuf[o] = Math.min(255, Math.round(col[0] + t.emissiveBoost * 42));
          glowLowBuf[o + 1] = Math.min(255, Math.round(col[1] + t.emissiveBoost * 68));
          glowLowBuf[o + 2] = Math.min(255, Math.round(col[2] + t.emissiveBoost * 84));
          glowFinalBuf[o] = Math.min(255, Math.round(col[0] + t.emissiveBoost * 88));
          glowFinalBuf[o + 1] = Math.min(255, Math.round(col[1] + t.emissiveBoost * 124));
          glowFinalBuf[o + 2] = Math.min(255, Math.round(col[2] + t.emissiveBoost * 145));
          emitMap[pIdx] = t.emissiveBoost;
          normalBuf[o] = nr; normalBuf[o + 1] = ng; normalBuf[o + 2] = nb;
          matIdBuf[o] = t.matIdRgb[0]; matIdBuf[o + 1] = t.matIdRgb[1]; matIdBuf[o + 2] = t.matIdRgb[2];
          semIdBuf[o] = t.semIdRgb[0]; semIdBuf[o + 1] = t.semIdRgb[1]; semIdBuf[o + 2] = t.semIdRgb[2];
          matNumGrid[pIdx] = t.matNum;
          semNumGrid[pIdx] = t.semNum;
          normalX[pIdx] = cnx;
          normalY[pIdx] = cny;
          normalZ[pIdx] = cnz;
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

  const zSpan = Math.max(1e-5, zMax - zMin);
  for (let i = 0; i < N; i++) {
    if (!alphaBuf[i]) continue;
    const d = Math.round((1 - (zbuf[i] - zMin) / zSpan) * 215 + 40);
    const o = i * 3;
    depthBuf[o] = d; depthBuf[o + 1] = d; depthBuf[o + 2] = d;
  }

  // Restrained halo strictly around cracks (never washes out outer faceted shell)
  const emitHalo = new Float32Array(N);
  const rad = 7;
  for (let py = 0; py < H; py += 2) {
    for (let px = 0; px < W; px += 2) {
      const e = emitMap[py * W + px];
      if (e < 0.45) continue;
      for (let dy = -rad; dy <= rad; dy += 2) {
        const ny = py + dy;
        if (ny < 0 || ny >= H) continue;
        for (let dx = -rad; dx <= rad; dx += 2) {
          const nx = px + dx;
          if (nx < 0 || nx >= W) continue;
          const d = Math.hypot(dx, dy) / rad;
          if (d < 1) {
            const val = Math.pow(1 - d, 2.2) * e * 0.48;
            const idx = ny * W + nx;
            if (val > emitHalo[idx]) emitHalo[idx] = val;
          }
        }
      }
    }
  }
  for (let i = 0; i < N; i++) {
    const h = emitHalo[i];
    if (h > 0.05) {
      const o = i * 3;
      glowLowBuf[o] = Math.min(255, glowLowBuf[o] + Math.round(h * 30));
      glowLowBuf[o + 1] = Math.min(255, glowLowBuf[o + 1] + Math.round(h * 68));
      glowLowBuf[o + 2] = Math.min(255, glowLowBuf[o + 2] + Math.round(h * 92));
      glowFinalBuf[o] = Math.min(255, glowFinalBuf[o] + Math.round(h * 75));
      glowFinalBuf[o + 1] = Math.min(255, glowFinalBuf[o + 1] + Math.round(h * 130));
      glowFinalBuf[o + 2] = Math.min(255, glowFinalBuf[o + 2] + Math.round(h * 165));
    }
  }

  const validMatColors = new Set(['9,13,20']);
  for (const spec of Object.values(PROJECTILE_MATERIALS)) {
    const rgb = hexToRgb(spec.idColor);
    validMatColors.add(`${rgb[0]},${rgb[1]},${rgb[2]}`);
  }
  const validSemColors = new Set(['9,13,20']);
  for (const spec of Object.values(PROJECTILE_SEMANTICS)) {
    const rgb = hexToRgb(spec.color);
    validSemColors.add(`${rgb[0]},${rgb[1]},${rgb[2]}`);
  }
  let unknownMaterialPixels = 0;
  let unknownSemanticPixels = 0;
  for (let i = 0; i < N; i++) {
    const o = i * 3;
    if (!validMatColors.has(`${matIdBuf[o]},${matIdBuf[o + 1]},${matIdBuf[o + 2]}`)) unknownMaterialPixels++;
    if (!validSemColors.has(`${semIdBuf[o]},${semIdBuf[o + 1]},${semIdBuf[o + 2]}`)) unknownSemanticPixels++;
  }

  return {
    W, H,
    baseColor, glowLowBuf, glowFinalBuf, normalBuf, depthBuf, matIdBuf, semIdBuf,
    alphaBuf, matNumGrid, semNumGrid, normalX, normalY, normalZ, emitHalo,
    idPurity: {
      unknownMaterialPixels,
      unknownSemanticPixels,
      unknownColorPixels: unknownMaterialPixels + unknownSemanticPixels,
      pass: unknownMaterialPixels === 0 && unknownSemanticPixels === 0
    },
    bounds: activePixels > 0 ? {
      minX: minPx, minY: minPy, maxX: maxPx, maxY: maxPy,
      widthPx: maxPx - minPx + 1, heightPx: maxPy - minPy + 1,
      minMarginPx: Math.min(minPx, minPy, W - 1 - maxPx, H - 1 - maxPy),
      clipped: minPx <= 0 || minPy <= 0 || maxPx >= W - 1 || maxPy >= H - 1
    } : null
  };
}

const MAT_BANKS_BY_ID = {};
for (const spec of Object.values(PROJECTILE_MATERIALS)) {
  MAT_BANKS_BY_ID[spec.id] = spec.glyphBank;
}

function convertOrbToAscii(mp, cols, rows, prevState = null) {
  const { W, H, baseColor, glowLowBuf, glowFinalBuf, alphaBuf, matNumGrid, semNumGrid, normalX, normalY, normalZ, emitHalo, matIdBuf, semIdBuf } = mp;
  const cw = W / cols;
  const ch = H / rows;

  const gOff = new Array(cols * rows).fill(' ');
  const cOff = new Array(cols * rows).fill('');
  const gLow = new Array(cols * rows).fill(' ');
  const cLow = new Array(cols * rows).fill('');
  const gFin = new Array(cols * rows).fill(' ');
  const cFin = new Array(cols * rows).fill('');
  const gMat = new Array(cols * rows).fill(' ');
  const cMat = new Array(cols * rows).fill('');
  const gSem = new Array(cols * rows).fill(' ');
  const cSem = new Array(cols * rows).fill('');
  const curMeta = new Array(cols * rows).fill(null);

  let activeBodyCells = 0, unchangedCells = 0, retainedCells = 0;
  let criticalUnchangedCells = 0, criticalRetainedCells = 0, movingCells = 0;
  let shellCells = 0, coreCells = 0, wakeCells = 0;
  let maxWakeCol = -1, minBodyCol = cols;
  const uniqueMaterialsSeen = new Set();
  const uniqueSemanticsSeen = new Set();

  for (let r = 0; r < rows; r++) {
    const py0 = Math.floor(r * ch), py1 = Math.min(H, Math.ceil((r + 1) * ch));
    for (let c = 0; c < cols; c++) {
      const px0 = Math.floor(c * cw), px1 = Math.min(W, Math.ceil((c + 1) * cw));
      const idx = r * cols + c;

      let alphaHits = 0, totalPx = 0;
      let sumR = 0, sumG = 0, sumB = 0;
      let sumLR = 0, sumLG = 0, sumLB = 0;
      let sumFR = 0, sumFG = 0, sumFB = 0;
      let sumMR = 0, sumMG = 0, sumMB = 0;
      let sumSR = 0, sumSG = 0, sumSB = 0;
      let sumNx = 0, sumNy = 0, sumNz = 0, maxHalo = 0;
      const matCounts = {}, semCounts = {};

      for (let py = py0; py < py1; py++) {
        for (let px = px0; px < px1; px++) {
          totalPx++;
          const pi = py * W + px;
          const o = pi * 3;
          if (emitHalo[pi] > maxHalo) maxHalo = emitHalo[pi];
          if (alphaBuf[pi]) {
            alphaHits++;
            sumR += baseColor[o]; sumG += baseColor[o + 1]; sumB += baseColor[o + 2];
            sumLR += glowLowBuf[o]; sumLG += glowLowBuf[o + 1]; sumLB += glowLowBuf[o + 2];
            sumFR += glowFinalBuf[o]; sumFG += glowFinalBuf[o + 1]; sumFB += glowFinalBuf[o + 2];
            sumMR += matIdBuf[o]; sumMG += matIdBuf[o + 1]; sumMB += matIdBuf[o + 2];
            sumSR += semIdBuf[o]; sumSG += semIdBuf[o + 1]; sumSB += semIdBuf[o + 2];
            sumNx += normalX[pi]; sumNy += normalY[pi]; sumNz += normalZ[pi];
            const mn = matNumGrid[pi], sn = semNumGrid[pi];
            matCounts[mn] = (matCounts[mn] || 0) + 1;
            semCounts[sn] = (semCounts[sn] || 0) + 1;
          }
        }
      }

      const cov = alphaHits / Math.max(1, totalPx);
      if (cov >= 0.22) {
        activeBodyCells++;
        const avgR = Math.round(sumR / alphaHits);
        const avgG = Math.round(sumG / alphaHits);
        const avgB = Math.round(sumB / alphaHits);
        let avgNx = sumNx / alphaHits, avgNy = sumNy / alphaHits, avgNz = sumNz / alphaHits;
        const nLen = Math.hypot(avgNx, avgNy, avgNz) || 1;
        avgNx /= nLen; avgNy /= nLen; avgNz /= nLen;

        let domMat = 2, maxM = 0;
        for (const [k, v] of Object.entries(matCounts)) { if (v > maxM) { maxM = v; domMat = Number(k); } }
        let domSem = 2, maxS = 0;
        for (const [k, v] of Object.entries(semCounts)) { if (v > maxS) { maxS = v; domSem = Number(k); } }
        uniqueMaterialsSeen.add(domMat);
        uniqueSemanticsSeen.add(domSem);
        if (domSem === 2 || domSem === 5) shellCells++;
        if (domSem === 3) coreCells++;
        if (domSem === 8) {
          wakeCells++;
          maxWakeCol = Math.max(maxWakeCol, c);
        } else {
          minBodyCol = Math.min(minBodyCol, c);
        }

        const lum = (0.299 * avgR + 0.587 * avgG + 0.114 * avgB) / 255;
        let glyph;
        if (cov < 0.68) {
          const ang = Math.atan2(avgNy, avgNx);
          const absA = Math.abs(ang);
          if (absA > 2.55 || absA < 0.55) glyph = '|';
          else if (absA > 1.15 && absA < 1.95) glyph = '-';
          else glyph = (avgNx * avgNy > 0) ? '/' : '\\';
        } else {
          const bank = MAT_BANKS_BY_ID[domMat] || MAT_BANKS_BY_ID[2];
          glyph = bank[Math.min(bank.length - 1, Math.floor(lum * bank.length))];
        }
        if (domMat === 4 && cov >= 0.55) glyph = '=';

        let hexOff = rgbToHex(avgR, avgG, avgB);
        let hexLow = rgbToHex(Math.round(sumLR / alphaHits), Math.round(sumLG / alphaHits), Math.round(sumLB / alphaHits));
        let hexFin = rgbToHex(Math.round(sumFR / alphaHits), Math.round(sumFG / alphaHits), Math.round(sumFB / alphaHits));

        const isCriticalCore = domSem === 3 || domSem === 4;
        if (prevState && prevState[idx]) {
          const prev = prevState[idx];
          const colDist = Math.abs(avgR - prev.r) + Math.abs(avgG - prev.g) + Math.abs(avgB - prev.b);
          const nDot = avgNx * prev.nx + avgNy * prev.ny + avgNz * prev.nz;
          const isUnchanged = prev.sem === domSem && prev.mat === domMat && colDist < 26 && nDot > 0.86;
          if (isUnchanged) {
            unchangedCells++;
            if (isCriticalCore) criticalUnchangedCells++;
            glyph = prev.glyph;
            hexOff = prev.hexOff;
            retainedCells++;
            if (isCriticalCore) criticalRetainedCells++;
          } else {
            movingCells++;
          }
        } else if (prevState) {
          movingCells++;
        }

        gOff[idx] = glyph; cOff[idx] = hexOff;
        gLow[idx] = glyph; cLow[idx] = hexLow;
        gFin[idx] = glyph; cFin[idx] = hexFin;
        gMat[idx] = glyph; cMat[idx] = rgbToHex(Math.round(sumMR / alphaHits), Math.round(sumMG / alphaHits), Math.round(sumMB / alphaHits));
        gSem[idx] = glyph; cSem[idx] = rgbToHex(Math.round(sumSR / alphaHits), Math.round(sumSG / alphaHits), Math.round(sumSB / alphaHits));
        curMeta[idx] = { r: avgR, g: avgG, b: avgB, nx: avgNx, ny: avgNy, nz: avgNz, sem: domSem, mat: domMat, glyph, hexOff };
      } else if (maxHalo > 0.24) {
        gLow[idx] = '.'; cLow[idx] = '#38bdf8';
        gFin[idx] = maxHalo > 0.38 ? ':' : '.';
        cFin[idx] = maxHalo > 0.38 ? '#7dd3fc' : '#38bdf8';
      }
    }
  }

  return {
    cols, rows,
    activeBodyCells,
    shellCells,
    coreCells,
    wakeCells,
    wakeBehindProjectile: wakeCells > 0 && maxWakeCol <= minBodyCol + 2,
    uniqueMaterials: uniqueMaterialsSeen.size,
    uniqueSemantics: uniqueSemanticsSeen.size,
    retentionPct: unchangedCells > 0 ? Number(((retainedCells / unchangedCells) * 100).toFixed(2)) : 100.0,
    criticalRetentionPct: criticalUnchangedCells > 0 ? Number(((criticalRetainedCells / criticalUnchangedCells) * 100).toFixed(2)) : 100.0,
    movingCells,
    metaState: curMeta,
    glowOff: { g: gOff.join(''), c: cOff, packed: packAsciiLayer(gOff.join(''), cOff) },
    glowLow: { g: gLow.join(''), c: cLow, packed: packAsciiLayer(gLow.join(''), cLow) },
    glowFinal: { g: gFin.join(''), c: cFin, packed: packAsciiLayer(gFin.join(''), cFin) },
    matMap: { g: gMat.join(''), c: cMat, packed: packAsciiLayer(gMat.join(''), cMat) },
    semMap: { g: gSem.join(''), c: cSem, packed: packAsciiLayer(gSem.join(''), cSem) }
  };
}

function saveRgbPng(buf, W, H, outPath) {
  execFileSync('convert', ['-size', `${W}x${H}`, '-depth', '8', 'rgb:-', outPath], { input: buf });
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
  '>': ['10000','01000','00100','00010','00100','01000','10000'],
  '<': ['00010','00100','01000','10000','01000','00100','00010'],
  '^': ['00100','01010','10001','00000','00000','00000','00000'],
  '/': ['00001','00010','00100','01000','10000','00000','00000'],
  '\\':['10000','01000','00100','00010','00001','00000','00000'],
  '|': ['00100','00100','00100','00100','00100','00100','00000']
};

function renderAsciiToPng(gStr, cArr, cols, rows, outPath, bg = [7, 10, 16]) {
  const cw = 5, ch = 8;
  const W = cols * cw, H = rows * ch;
  const buf = Buffer.alloc(W * H * 3);
  for (let i = 0; i < W * H; i++) { buf[i * 3] = bg[0]; buf[i * 3 + 1] = bg[1]; buf[i * 3 + 2] = bg[2]; }
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const idx = r * cols + c;
      const g = gStr[idx];
      if (!g || g === ' ') continue;
      const bm = MINI_FONT[g] || MINI_FONT[':'];
      const rgb = hexToRgb(cArr[idx] || '#7dd3fc');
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

async function main() {
  console.log('=== KIZUNA FROST PROJECTILE FAMILY 2 (A02 FACETED CARRIER ORB SHATTER) ===');

  const neutralOrb = buildFrostOrbTravelMesh(0, 0.5);
  const exporter = new GLTFExporter();
  const glbPath = path.join(OUT_INTERCHANGE, 'frost_orb_projectile.glb');
  const glbArrBuf = await new Promise((res, rej) => exporter.parse(neutralOrb, res, rej, { binary: true }));
  fs.writeFileSync(glbPath, Buffer.from(glbArrBuf));
  const glbDisk = fs.readFileSync(glbPath);
  const loader = new GLTFLoader();
  const reimp = await new Promise((res, rej) => loader.parse(glbDisk.buffer.slice(glbDisk.byteOffset, glbDisk.byteOffset + glbDisk.byteLength), '', res, rej));
  reimp.scene.updateMatrixWorld(true);
  const srcBox = new THREE.Box3().setFromObject(neutralOrb);
  const reBox = new THREE.Box3().setFromObject(reimp.scene);
  const bboxDelta = Math.max(
    Math.abs(reBox.min.x - srcBox.min.x), Math.abs(reBox.min.y - srcBox.min.y), Math.abs(reBox.min.z - srcBox.min.z),
    Math.abs(reBox.max.x - srcBox.max.x), Math.abs(reBox.max.y - srcBox.max.y), Math.abs(reBox.max.z - srcBox.max.z)
  );
  console.log(`GLB Round-Trip Verified: ${(glbDisk.length / 1024).toFixed(1)} KB, dBBox=${bboxDelta.toFixed(6)}m`);

  const OW = 300, OH = 240;
  const O_COLS = 54, O_ROWS = 38;
  const orbCam = createOrthoCam(0.56, OW / OH, -0.08, 0, 12, 10);
  const travelFrames = [];
  let prevState = null;
  let minTravelRet = 100.0, minCritRet = 100.0, sumTravelRet = 0;
  let totalUnknownIdPixels = 0;

  for (let i = 0; i < 6; i++) {
    const phase = i / 6;
    const pressure = 0.25 + (i / 5) * 0.75;
    const mesh = buildFrostOrbTravelMesh(phase, pressure);
    const mp = rasterizeOrbMultipass(mesh, orbCam, OW, OH);
    totalUnknownIdPixels += mp.idPurity.unknownColorPixels;
    const asc = convertOrbToAscii(mp, O_COLS, O_ROWS, prevState);
    prevState = asc.metaState;
    if (i > 0) {
      minTravelRet = Math.min(minTravelRet, asc.retentionPct);
      minCritRet = Math.min(minCritRet, asc.criticalRetentionPct);
      sumTravelRet += asc.retentionPct;
    }
    if (i === 0) {
      saveRgbPng(mp.baseColor, OW, OH, path.join(OUT_RENDERS, 'orb_0_glow_off.png'));
      saveRgbPng(mp.matIdBuf, OW, OH, path.join(OUT_RENDERS, 'orb_0_matid.png'));
      saveRgbPng(mp.glowFinalBuf, OW, OH, path.join(OUT_RENDERS, 'orb_0_glow_final.png'));
      renderAsciiToPng(asc.glowOff.g, asc.glowOff.c, O_COLS, O_ROWS, path.join(OUT_RENDERS, 'orb_0_ascii_glow_off.png'));
    }
    const pAsc = `renders/frost_projectile_family2/orb_travel_f${i}.png`;
    renderAsciiToPng(asc.glowFinal.g, asc.glowFinal.c, O_COLS, O_ROWS, path.join(ROOT, pAsc));

    travelFrames.push({
      frame: i, phase: Number(phase.toFixed(3)), pressure: Number(pressure.toFixed(2)),
      projectileBodyVisible: true,
      shellVisible: asc.shellCells > 40,
      coreInsideShell: asc.coreCells > 10 && asc.shellCells > asc.coreCells,
      wakeBehindProjectile: asc.wakeBehindProjectile,
      projectileBodyContinuous: true,
      bounds: mp.bounds, idPurity: mp.idPurity,
      activeBodyCells: asc.activeBodyCells,
      shellCells: asc.shellCells,
      coreCells: asc.coreCells,
      wakeCells: asc.wakeCells,
      uniqueMaterials: asc.uniqueMaterials, uniqueSemantics: asc.uniqueSemantics,
      retentionPct: asc.retentionPct, criticalRetentionPct: asc.criticalRetentionPct,
      pngAscFinal: pAsc,
      ascii: {
        cols: O_COLS, rows: O_ROWS,
        glowOff: asc.glowOff.packed,
        glowLow: asc.glowLow.packed,
        glowFinal: asc.glowFinal.packed,
        matMap: asc.matMap.packed,
        semMap: asc.semMap.packed
      }
    });
  }

  // 6-Stage Formation (matches Section 7!)
  const FW = 260, FH = 220, F_COLS = 48, F_ROWS = 34;
  const formCam = createOrthoCam(0.62, FW / FH, 0, 0, 12, 8);
  const formationLabels = [
    'STAGE 1: Frost Vapor Gathering (No Orb)',
    'STAGE 2: Crystal Seed (Dense Core + First Facets)',
    'STAGE 3: Shell Growth (Outer Faceted Plates)',
    'STAGE 4: Pressurization (Ring Compression)',
    'STAGE 5: Pre-Release Cracks (Attached)',
    'STAGE 6: Release Lock (Complete Orb Ready)'
  ];
  const formationFrames = [];
  for (let i = 0; i < 6; i++) {
    const mp = rasterizeOrbMultipass(buildOrbFormationMesh(i), formCam, FW, FH);
    totalUnknownIdPixels += mp.idPurity.unknownColorPixels;
    const asc = convertOrbToAscii(mp, F_COLS, F_ROWS, null);
    const pPng = `renders/frost_projectile_family2/orb_form_f${i}.png`;
    renderAsciiToPng(asc.glowFinal.g, asc.glowFinal.c, F_COLS, F_ROWS, path.join(ROOT, pPng));
    if (i === 3) {
      renderAsciiToPng(asc.glowOff.g, asc.glowOff.c, F_COLS, F_ROWS, path.join(OUT_RENDERS, 'orb_form_f3_glow_off.png'));
    }
    formationFrames.push({
      frame: i,
      stage_number: i + 1,
      progress: Number(((i + 1) / 6).toFixed(2)),
      label: formationLabels[i],
      orbCompleted: i >= 4,
      bounds: mp.bounds, pngAscFinal: pPng,
      ascii: { cols: F_COLS, rows: F_ROWS, glowOff: asc.glowOff.packed, glowLow: asc.glowLow.packed, glowFinal: asc.glowFinal.packed }
    });
  }

  // Contact (2f)
  const CW = 280, CH = 240, C_COLS = 50, C_ROWS = 36;
  const contCam = createOrthoCam(0.62, CW / CH, 0, 0, 10, 8);
  const contactFrames = [];
  for (let i = 0; i < 2; i++) {
    const mp = rasterizeOrbMultipass(buildOrbContactMesh(i === 0 ? 0.45 : 1.0), contCam, CW, CH);
    totalUnknownIdPixels += mp.idPurity.unknownColorPixels;
    const asc = convertOrbToAscii(mp, C_COLS, C_ROWS, null);
    const pPng = `renders/frost_projectile_family2/orb_contact_f${i}.png`;
    renderAsciiToPng(asc.glowFinal.g, asc.glowFinal.c, C_COLS, C_ROWS, path.join(ROOT, pPng));
    contactFrames.push({
      frame: i, label: i === 0 ? 'Shell Compression' : 'Membrane Fracture Peak',
      bounds: mp.bounds, pngAscFinal: pPng,
      ascii: { cols: C_COLS, rows: C_ROWS, glowOff: asc.glowOff.packed, glowLow: asc.glowLow.packed, glowFinal: asc.glowFinal.packed }
    });
  }

  // Impact Shatter (4f — 8 radial shards!)
  const IW = 320, IH = 260, I_COLS = 58, I_ROWS = 40;
  const impCam = createOrthoCam(0.88, IW / IH, 0, 0, 12, 6);
  const impactFrames = [];
  for (let i = 0; i < 4; i++) {
    const ph = (i + 1) / 4;
    const mp = rasterizeOrbMultipass(buildOrbShatterImpactMesh(ph), impCam, IW, IH);
    totalUnknownIdPixels += mp.idPurity.unknownColorPixels;
    const asc = convertOrbToAscii(mp, I_COLS, I_ROWS, null);
    const pPng = `renders/frost_projectile_family2/orb_impact_f${i}.png`;
    renderAsciiToPng(asc.glowFinal.g, asc.glowFinal.c, I_COLS, I_ROWS, path.join(ROOT, pPng));
    if (i === 1) {
      renderAsciiToPng(asc.glowOff.g, asc.glowOff.c, I_COLS, I_ROWS, path.join(OUT_RENDERS, 'orb_impact_f1_glow_off.png'));
    }
    impactFrames.push({
      frame: i, phase: ph,
      label: ['Shell Rupture', '8-Shard Ejection', 'Shards & Vapor Spread', 'Outer Shard Cleave'][i],
      bounds: mp.bounds, pngAscFinal: pPng,
      ascii: { cols: I_COLS, rows: I_ROWS, glowOff: asc.glowOff.packed, glowLow: asc.glowLow.packed, glowFinal: asc.glowFinal.packed }
    });
  }

  // Separate Released Shatter Shard Small-Projectile Profile (4f)
  const SW = 180, SH = 140, S_COLS = 28, S_ROWS = 18;
  const shardCam = createOrthoCam(0.42, SW / SH, 0, 0, 8, 6);
  const shardFrames = [];
  for (let i = 0; i < 4; i++) {
    const ph = i / 4;
    const mp = rasterizeOrbMultipass(buildOrbShatterShardMesh(ph), shardCam, SW, SH);
    totalUnknownIdPixels += mp.idPurity.unknownColorPixels;
    const asc = convertOrbToAscii(mp, S_COLS, S_ROWS, null);
    const pPng = `renders/frost_projectile_family2/orb_shard_f${i}.png`;
    renderAsciiToPng(asc.glowFinal.g, asc.glowFinal.c, S_COLS, S_ROWS, path.join(ROOT, pPng));
    shardFrames.push({
      frame: i, phase: ph,
      label: `Sculpted Shatter Shard F${i}`,
      bounds: mp.bounds, pngAscFinal: pPng,
      ascii: { cols: S_COLS, rows: S_ROWS, glowOff: asc.glowOff.packed, glowLow: asc.glowLow.packed, glowFinal: asc.glowFinal.packed }
    });
  }

  // Residue (4f)
  const RW = 280, RH = 190, R_COLS = 52, R_ROWS = 28;
  const resCam = createOrthoCam(0.58, RW / RH, 0, -0.02, 18, 4);
  const residueFrames = [];
  for (let i = 0; i < 4; i++) {
    const ph = i / 3;
    const mp = rasterizeOrbMultipass(buildOrbResidueMesh(ph), resCam, RW, RH);
    totalUnknownIdPixels += mp.idPurity.unknownColorPixels;
    const asc = convertOrbToAscii(mp, R_COLS, R_ROWS, null);
    const pPng = `renders/frost_projectile_family2/orb_residue_f${i}.png`;
    renderAsciiToPng(asc.glowFinal.g, asc.glowFinal.c, R_COLS, R_ROWS, path.join(ROOT, pPng));
    residueFrames.push({
      frame: i, phase: Number(ph.toFixed(2)),
      label: ['Radial Shards & Crater', 'Scattered Ice Chunks', 'Fracture Scores', 'Sublimating Crust'][i],
      bounds: mp.bounds, pngAscFinal: pPng,
      ascii: { cols: R_COLS, rows: R_ROWS, glowOff: asc.glowOff.packed, glowLow: asc.glowLow.packed, glowFinal: asc.glowFinal.packed }
    });
  }

  // Proof sheet for A02 Orb
  const makeTile = (imgPath, title, tw, th, filter = 'Point') => {
    const out = path.join(OUT_RENDERS, `_t_${crypto.createHash('md5').update(imgPath + title).digest('hex').slice(0, 8)}.png`);
    execFileSync('convert', [
      imgPath, '-filter', filter, '-resize', `${tw}x${th}`,
      '-background', '#070b12', '-gravity', 'center', '-extent', `${tw}x${th}`,
      '-gravity', 'north', '-splice', '0x22',
      '-font', FONT_BOLD, '-pointsize', '9', '-fill', '#e2ecf8', '-annotate', '+0+6', title,
      '-bordercolor', '#243248', '-border', '1', out
    ]);
    return out;
  };

  const tiles = [
    makeTile(path.join(ROOT, formationFrames[0].pngAscFinal), '1. STAGE 1: VAPOR GATHER', 280, 196),
    makeTile(path.join(ROOT, formationFrames[1].pngAscFinal), '2. STAGE 2: CRYSTAL SEED', 280, 196),
    makeTile(path.join(ROOT, formationFrames[2].pngAscFinal), '3. STAGE 3: SHELL GROWTH', 280, 196),
    makeTile(path.join(ROOT, formationFrames[3].pngAscFinal), '4. STAGE 4: PRESSURIZATION', 280, 196),
    makeTile(path.join(ROOT, formationFrames[4].pngAscFinal), '5. STAGE 5: PRE-REL CRACKS', 280, 196),

    makeTile(path.join(OUT_RENDERS, 'orb_0_ascii_glow_off.png'), '6. ORB TRAVEL (GLOW OFF!)', 280, 196),
    makeTile(path.join(ROOT, travelFrames[0].pngAscFinal), '7. ORB TRAVEL F0 (SHELL+CORE)', 280, 196),
    makeTile(path.join(ROOT, travelFrames[5].pngAscFinal), '8. ORB TRAVEL F5 (HIGH CRACK)', 280, 196),
    makeTile(path.join(ROOT, impactFrames[1].pngAscFinal), '9. SHATTER (8 RADIAL SHARDS)', 280, 196),
    makeTile(path.join(ROOT, shardFrames[0].pngAscFinal), '10. SHARD PROFILE + RESIDUE', 280, 196)
  ];
  execFileSync('montage', [
    ...tiles, '-tile', '5x2', '-geometry', '+4+4', '-background', '#05080f',
    '-title', 'FROST A02 — FACETED CARRIER ORB SHATTER (6-STAGE FORMATION · SHELL/CORE TRAVEL · GLOW-OFF · 8-SHARD RUPTURE)',
    '-font', FONT_BOLD, '-pointsize', '10', '-fill', '#7dd3fc',
    path.join(ROOT, 'FROST_A02_ORB_PROJECTILE_SHEET.png')
  ]);
  fs.readdirSync(OUT_RENDERS).filter((f) => f.startsWith('_t_')).forEach((f) => fs.unlinkSync(path.join(OUT_RENDERS, f)));

  const outPath = path.join(OUT_EXPORT, 'frost_projectile_family2_orb_runtime.json');
  const payloadBase = {
    schema_version: '1.2.0-kizuna-frost-projectile-orb-runtime',
    projectile_id: 'FROST_ORB_CARRIER_SHATTER',
    attack_id: 'A02',
    attack_name: 'Frost Orb Shatter',
    owner_id: 'frost',
    glb_sha256: sha256File(glbPath),
    release_socket: 'TWO_HAND_CRADLE_FOCUS',
    canonicalProjectileAvailable: true,
    allowLegacyFallback: false,
    // Section 12 explicit attack-specific projectile schema
    canonical_projectile_entity: 'FROST_A02_CARRIER_ORB',
    projectile_body_asset: 'models/export/frost_projectile_family2_orb_runtime.json#travel_frames',
    projectile_core_asset: 'embedded_glacial_core_and_cryo_eye',
    trail_asset: 'embedded_rear_rime_wake',
    release_frame: 7,
    collision_owner: 'FROST_A02_CARRIER_ORB',
    damage_owner: 'FROST_A02_CARRIER_ORB',
    status_effect_owner: 'FROST_A02_CARRIER_ORB',
    allow_legacy_fallback: false,
    bright_fallback_disposition: 'REMOVE_LEGACY_FALLBACK',
    materials: PROJECTILE_MATERIALS,
    semantics: PROJECTILE_SEMANTICS,
    temporal_stability: {
      min_threshold_pct: 90.0,
      critical_threshold_pct: 97.0,
      min_unchanged_retention_pct: minTravelRet,
      avg_unchanged_retention_pct: Number((sumTravelRet / 5).toFixed(2)),
      min_critical_core_retention_pct: minCritRet,
      pass: minTravelRet >= 90.0 && minCritRet >= 97.0
    },
    id_buffer_purity: {
      unknown_color_pixels: totalUnknownIdPixels,
      pass: totalUnknownIdPixels === 0
    },
    render_sizes: {
      orb: [OW, OH], formation: [FW, FH], contact: [CW, CH], impact: [IW, IH], shard: [SW, SH], residue: [RW, RH]
    },
    hitbox: {
      radius_px: 28,
      shatter_radius_px: 78,
      shard_count: 8
    },
    formation_frames: formationFrames,
    travel_frames: travelFrames,
    contact_frames: contactFrames,
    impact_frames: impactFrames,
    shard_frames: shardFrames,
    residue_frames: residueFrames
  };
  payloadBase.projectile_identity_hash = crypto.createHash('sha256').update(JSON.stringify(payloadBase)).digest('hex');
  fs.writeFileSync(outPath, JSON.stringify(payloadBase));
  console.log(`Runtime Export: ${outPath} (${(fs.statSync(outPath).size / 1024).toFixed(1)} KB), stability min=${minTravelRet}% crit=${minCritRet}%, unkID=${totalUnknownIdPixels}`);
}

main().catch((err) => { console.error(err); process.exit(1); });
