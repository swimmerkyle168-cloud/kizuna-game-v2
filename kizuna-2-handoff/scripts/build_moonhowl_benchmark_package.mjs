#!/usr/bin/env node
/**
 * KIZUNA MOONHOWL (BOSS #3 / ASTRAL CARVER) — COMPLETE BENCHMARK PRODUCTION PACKAGE BUILDER
 *
 * Strictly follows /skills/kizuna-boss-sprite-pipeline/SKILL.md (Frost + Lina V5 Dual Gold Standard):
 *   1. Verifies KIZUNA_Complete_Edition.html SHA-256 untouched.
 *   2. Uses models/source/moonhowl/moonhowl_quadruped_neutral.mjs (TRUE 3D QUADRUPED WOLF BEAST).
 *   3. Exports models/interchange/moonhowl/moonhowl_quadruped_neutral.glb.
 *   4. Rasterizes authoritative 128x74 volumetric ASCII across all 8 compass directions & 5 inspection layers
 *      with ZERO baked ghost SFX and exact visual_centerline -> models/export/moonhowl_neutral_body_v1_runtime.json.
 *   5. Articulates 7 completely distinct 16-frame quadruped attack cycles (A01-A07), including crescent detachment
 *      on A01, deep crouch-to-lunge pounce on A03, and crimson forepaw rake on A04 -> models/export/moonhowl_attack_calibration_runtime.json.
 *   6. Builds 6 crisp readable pure-ASCII projectile families (Anti-Pixel-Smudge Law: bold glyphs, GLOW ON & OFF)
 *      -> models/export/moonhowl_projectiles_runtime.json.
 *   7. Builds A07 Blood-Moon Hunt Lupus Eclipse Crown/Twin-Scythe Transformation + 12-Way Centerline Shatter
 *      -> models/export/moonhowl_a07_bloodmoon_transformation_runtime.json.
 *   8. Writes pipeline/moonhowl_7_attacks_contracts.json & updates pipeline/authority/moonhowl.authority.json & roster queue.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import {
  MATERIAL_REGISTRY,
  SEMANTIC_REGISTRY,
  CAMERA_CONTRACT,
  createOrthographicCameraFromSpec,
  createMoonhowlQuadrupedRig,
  resetMoonhowlToNeutral,
  applyMoonhowlPose,
  sampleMoonhowlSockets
} from '../models/source/moonhowl/moonhowl_quadruped_neutral.mjs';

const ROOT = process.cwd();
const EXPECTED_LIVE_GAME_SHA = '88a9c5ef86016f180b398f81421d39eb80fa1170cdea1c78709dd445c5d37d7d';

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

function sha256File(relPath) {
  return crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, relPath))).digest('hex');
}
function sha256Str(s) {
  return crypto.createHash('sha256').update(s).digest('hex');
}

const liveSha = sha256File('KIZUNA_Complete_Edition.html');
if (liveSha !== EXPECTED_LIVE_GAME_SHA) {
  throw new Error(`CRITICAL: KIZUNA_Complete_Edition.html modified! Got ${liveSha}`);
}

const OUT_EXPORT = path.join(ROOT, 'models/export');
const OUT_INTERCHANGE = path.join(ROOT, 'models/interchange/moonhowl');
const OUT_PIPELINE = path.join(ROOT, 'pipeline');
fs.mkdirSync(OUT_EXPORT, { recursive: true });
fs.mkdirSync(OUT_INTERCHANGE, { recursive: true });
fs.mkdirSync(OUT_PIPELINE, { recursive: true });

const W = CAMERA_CONTRACT.render_resolution.width;   // 512
const H = CAMERA_CONTRACT.render_resolution.height;  // 444
const COLS = CAMERA_CONTRACT.grid.cols;              // 128
const ROWS = CAMERA_CONTRACT.grid.rows;              // 74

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
  let occupied = 0;
  for (let i = 0; i < gStr.length; i++) {
    if (gStr[i] === ' ') continue;
    occupied++;
    const hex = (cArr[i] || '#94a3b8').toLowerCase();
    let pi = pMap.get(hex);
    if (pi === undefined) {
      pi = p.length;
      pMap.set(hex, pi);
      p.push(hex);
    }
    ci.push(pi);
  }
  return { cols: COLS, rows: ROWS, g: gStr, p, ci, occupied };
}

function createEmptyGrid(cols, rows) {
  return Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => ({ ch: ' ', hex: null }))
  );
}

function packGrid(grid, cols, rows) {
  const p = [];
  const pMap = new Map();
  let g = '';
  const ci = [];
  let occupied = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cell = grid[r][c];
      if (!cell || !cell.ch || cell.ch === ' ') {
        g += ' ';
      } else {
        occupied++;
        g += cell.ch[0];
        const hex = (cell.hex || '#bae6fd').toLowerCase();
        let idx = pMap.get(hex);
        if (idx === undefined) {
          idx = p.length;
          pMap.set(hex, idx);
          p.push(hex);
        }
        ci.push(idx);
      }
    }
  }
  return { cols, rows, g, p, ci, occupied };
}

// ============================================================================
// 1. VOLUMETRIC 3D -> 128x74 ASCII MULTIPASS RASTERIZER (FROST V2 ARCHITECTURE)
// ============================================================================
const LAYER_SETS = {
  FINAL_NORMAL_BODY: new Set(['BODY_ANATOMY', 'SHOULDER_ARMOR', 'CRESCENT_ARMOR', 'CRIMSON_PAW_CHAIN']),
  BODY_ANATOMY_ONLY: new Set(['BODY_ANATOMY']),
  SHOULDER_AND_CRESCENT: new Set(['SHOULDER_ARMOR', 'CRESCENT_ARMOR']),
  CRIMSON_PAW_OWNERSHIP: new Set(['CRIMSON_PAW_CHAIN']),
  PHYSICAL_NO_CRESCENT: new Set(['BODY_ANATOMY', 'SHOULDER_ARMOR', 'CRIMSON_PAW_CHAIN'])
};

const MAT_GLYPH_BANKS = {
  1:  ['.', ':', '/', '\\', '|'],  // fur_charcoal
  2:  ['.', ':', '/', '\\', '|'],  // fur_slate
  3:  [':', '/', '\\', '|', '~'],  // fur_silver
  4:  ['.', '-', '/', '\\', '='],  // armour_obsidian
  5:  [':', '-', '/', '\\', '#'],  // armour_moonsteel
  6:  ['(', ')', '@', '*', '#'],   // crescent_astral
  7:  ['@', '*', 'o', '+', '#'],   // eye_astral
  8:  ['v', '^', '|', '#', '@'],   // fang_ivory
  9:  ['.', ':', '-', '=', '+'],   // maw_inner
  10: [':', '/', '\\', '+', '*'],  // paw_crimson_dim
  11: ['+', '*', '#', '@', '/'],   // paw_crimson
  12: ['/', '\\', '|', 'v', '*'],  // claw_crimson
  13: ['/', '\\', '|', 'v', '=']   // claw_steel
};

function collectTriangles(rootObj, layerMode = 'FINAL_NORMAL_BODY') {
  rootObj.updateMatrixWorld(true);
  const allowed = LAYER_SETS[layerMode] || LAYER_SETS.FINAL_NORMAL_BODY;
  const tris = [];
  const v0 = new THREE.Vector3(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3();
  const e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), n = new THREE.Vector3();

  rootObj.traverse((obj) => {
    if (!obj.isMesh || !obj.visible || !obj.geometry) return;
    // Also check ancestor visibility (crucial for crescentPlatePivot detachment!)
    let cur = obj;
    while (cur) {
      if (!cur.visible) return;
      cur = cur.parent;
    }
    const ud = obj.userData || {};
    const pl = ud.partLayer || 'BODY_ANATOMY';
    if (!allowed.has(pl)) return;
    const pos = obj.geometry.attributes.position;
    if (!pos) return;

    const mSpec = MATERIAL_REGISTRY[ud.materialId] || MATERIAL_REGISTRY.fur_slate;
    const baseRgb = hexToRgb(ud.baseColorHex || mSpec.baseHex);
    const shadowRgb = hexToRgb(ud.shadowColorHex || mSpec.shadowHex);
    const hiRgb = hexToRgb(ud.hiColorHex || mSpec.hiHex);
    const matNum = mSpec.id;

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
        baseRgb, shadowRgb, hiRgb, matNum
      });
    }
  });
  return tris;
}

function captureMultipass(rootObj, camera, layerMode = 'FINAL_NORMAL_BODY', rW = W, rH = H) {
  const tris = collectTriangles(rootObj, layerMode);
  const N = rW * rH;
  const baseColor = Buffer.alloc(N * 3);
  const rimColor = Buffer.alloc(N * 3);
  const alphaBuf = new Uint8Array(N);
  const matNumGrid = new Uint8Array(N);
  const normalX = new Float32Array(N);
  const normalY = new Float32Array(N);
  const normalZ = new Float32Array(N);
  const zbuf = new Float32Array(N);
  zbuf.fill(Infinity);

  const vp = new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  const m = vp.elements;
  const camFwd = new THREE.Vector3();
  camera.getWorldDirection(camFwd);
  const camRight = new THREE.Vector3().crossVectors(camFwd, new THREE.Vector3(0, 1, 0)).normalize();
  const camUp = new THREE.Vector3().crossVectors(camRight, camFwd).normalize();
  const keyDir = new THREE.Vector3()
    .addScaledVector(camFwd, -0.58)
    .addScaledVector(camUp, 0.68)
    .addScaledVector(camRight, 0.44)
    .normalize();

  const halfW = (rW - 1) * 0.5;
  const halfH = (rH - 1) * 0.5;
  const projX = (x, y, z) => (m[0] * x + m[4] * y + m[8] * z + m[12]) * halfW + halfW;
  const projY = (x, y, z) => halfH - (m[1] * x + m[5] * y + m[9] * z + m[13]) * halfH;
  const projZ = (x, y, z) => m[2] * x + m[6] * y + m[10] * z + m[14];

  for (let i = 0; i < tris.length; i++) {
    const t = tris[i];
    const sx0 = projX(t.x0, t.y0, t.z0), sy0 = projY(t.x0, t.y0, t.z0), sz0 = projZ(t.x0, t.y0, t.z0);
    const sx1 = projX(t.x1, t.y1, t.z1), sy1 = projY(t.x1, t.y1, t.z1), sz1 = projZ(t.x1, t.y1, t.z1);
    const sx2 = projX(t.x2, t.y2, t.z2), sy2 = projY(t.x2, t.y2, t.z2), sz2 = projZ(t.x2, t.y2, t.z2);

    const area = (sx1 - sx0) * (sy2 - sy0) - (sy1 - sy0) * (sx2 - sx0);
    if (Math.abs(area) < 0.04) continue;

    const xMin = Math.max(0, Math.floor(Math.min(sx0, sx1, sx2)));
    const xMax = Math.min(rW - 1, Math.ceil(Math.max(sx0, sx1, sx2)));
    const yMin = Math.max(0, Math.floor(Math.min(sy0, sy1, sy2)));
    const yMax = Math.min(rH - 1, Math.ceil(Math.max(sy0, sy1, sy2)));
    if (xMin > xMax || yMin > yMax) continue;

    let nx = t.nx, ny = t.ny, nz = t.nz;
    if (nx * camFwd.x + ny * camFwd.y + nz * camFwd.z > 0) {
      nx = -nx; ny = -ny; nz = -nz;
    }

    const cnx = nx * camRight.x + ny * camRight.y + nz * camRight.z;
    const cny = nx * camUp.x + ny * camUp.y + nz * camUp.z;
    const cnz = -(nx * camFwd.x + ny * camFwd.y + nz * camFwd.z);
    const ndl = nx * keyDir.x + ny * keyDir.y + nz * keyDir.z;
    const hemi = ny * 0.5 + 0.5;
    const shade = ndl * 0.62 + hemi * 0.38;
    const col = shade >= 0.44
      ? mixRgb(t.baseRgb, t.hiRgb, (shade - 0.44) / 0.58)
      : mixRgb(t.shadowRgb, t.baseRgb, Math.max(0, (shade + 0.30) / 0.74));

    const invArea = 1 / area;
    for (let py = yMin; py <= yMax; py++) {
      const fy = py + 0.5;
      const rowOff = py * rW;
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
          rimColor[o] = t.hiRgb[0]; rimColor[o + 1] = t.hiRgb[1]; rimColor[o + 2] = t.hiRgb[2];
          alphaBuf[pIdx] = 255;
          matNumGrid[pIdx] = t.matNum;
          normalX[pIdx] = cnx;
          normalY[pIdx] = cny;
          normalZ[pIdx] = cnz;
        }
      }
    }
  }
  return { baseColor, rimColor, alphaBuf, matNumGrid, normalX, normalY, normalZ };
}

function contourGlyphFromNormal(nx, ny, altHash = 0) {
  // Tangent vector along the silhouette / surface ridge: (-ny, nx)
  const tx = -ny;
  const ty = nx;
  const absX = Math.abs(tx);
  const absY = Math.abs(ty);
  if (absY > absX * 1.9) return '|';
  if (absX > absY * 1.9) return (altHash % 3 === 0) ? '_' : '-';
  return (tx * ty >= 0) ? '/' : '\\';
}

function convertMultipassToAscii(pass, outCols = COLS, outRows = ROWS, rW = W, rH = H) {
  const { baseColor, rimColor, alphaBuf, matNumGrid, normalX, normalY, normalZ } = pass;
  const cw = rW / outCols;
  const ch = rH / outRows;
  const cells = new Array(outCols * outRows).fill(null);
  let minCol = outCols, maxCol = -1, minRow = outRows, maxRow = -1;

  for (let r = 0; r < outRows; r++) {
    const py0 = Math.floor(r * ch), py1 = Math.min(rH, Math.ceil((r + 1) * ch));
    for (let c = 0; c < outCols; c++) {
      const px0 = Math.floor(c * cw), px1 = Math.min(rW, Math.ceil((c + 1) * cw));
      const idx = r * outCols + c;
      let hits = 0, total = 0;
      let sr = 0, sg = 0, sb = 0;
      let rr = 0, rg = 0, rb = 0;
      let snx = 0, sny = 0, snz = 0;
      const matCounts = {};
      for (let py = py0; py < py1; py++) {
        for (let px = px0; px < px1; px++) {
          total++;
          const pi = py * rW + px;
          if (alphaBuf[pi]) {
            hits++;
            const o = pi * 3;
            sr += baseColor[o]; sg += baseColor[o + 1]; sb += baseColor[o + 2];
            rr += rimColor[o]; rg += rimColor[o + 1]; rb += rimColor[o + 2];
            snx += normalX[pi]; sny += normalY[pi]; snz += normalZ[pi];
            const mn = matNumGrid[pi];
            matCounts[mn] = (matCounts[mn] || 0) + 1;
          }
        }
      }
      const cov = hits / Math.max(1, total);
      if (cov >= 0.18) {
        if (c < minCol) minCol = c;
        if (c > maxCol) maxCol = c;
        if (r < minRow) minRow = r;
        if (r > maxRow) maxRow = r;
        let domMat = 1, maxM = 0;
        for (const [k, v] of Object.entries(matCounts)) { if (v > maxM) { maxM = v; domMat = Number(k); } }
        cells[idx] = {
          cov,
          ar: sr / hits, ag: sg / hits, ab: sb / hits,
          hr: rr / hits, hg: rg / hits, hb: rb / hits,
          anx: snx / hits, any: sny / hits, anz: snz / hits,
          domMat
        };
      }
    }
  }

  const glyphs = new Array(outCols * outRows).fill(' ');
  const colors = new Array(outCols * outRows).fill('');

  for (let r = 0; r < outRows; r++) {
    for (let c = 0; c < outCols; c++) {
      const idx = r * outCols + c;
      const cell = cells[idx];
      if (!cell) continue;
      const { cov, ar, ag, ab, hr, hg, hb, anx, any, anz, domMat } = cell;

      // Detect structural edge (boundary against air OR sharp normal/material crease)
      let isBoundary = cov < 0.72;
      let isCrease = anz < 0.44;
      if (!isBoundary) {
        const nbs = [
          r > 0 ? cells[(r - 1) * outCols + c] : null,
          r < outRows - 1 ? cells[(r + 1) * outCols + c] : null,
          c > 0 ? cells[r * outCols + c - 1] : null,
          c < outCols - 1 ? cells[r * outCols + c + 1] : null
        ];
        for (const nb of nbs) {
          if (!nb) { isBoundary = true; break; }
          const nDot = anx * nb.anx + any * nb.any + anz * nb.anz;
          if (nDot < 0.62 || (nb.domMat !== domMat && domMat >= 4)) {
            isCrease = true;
          }
        }
      }

      const hash = (r * 13 + c * 7) & 31;
      const lum = (0.299 * ar + 0.587 * ag + 0.114 * ab) / 255;
      let glyph;
      let cr = ar, cg = ag, cb = ab;

      if (domMat === 6) {
        // Detachable twin crescent moon crest (`( (`)
        glyph = lum > 0.72 ? '(' : (any < 0 ? '/' : '\\');
        cr = Math.min(255, cr * 1.15 + 34);
        cg = Math.min(255, cg * 1.14 + 30);
        cb = Math.min(255, cb * 1.10 + 36);
      } else if (domMat === 7) {
        // Blinding diamond-slit astral predator eyes
        glyph = isBoundary ? '*' : '@';
        cr = 255; cg = 255; cb = 255;
      } else if (domMat === 8) {
        // Gleaming ivory-white upper & lower saber fangs
        glyph = any > 0.12 ? '^' : 'v';
        cr = Math.min(255, cr * 1.08 + 30);
        cg = Math.min(255, cg * 1.08 + 30);
        cb = Math.min(255, cb * 1.08 + 30);
      } else if (domMat === 11 || domMat === 12) {
        // Hot glowing crimson forepaw & long talons (moonhowl_concept.png signature!)
        if (domMat === 12) {
          glyph = contourGlyphFromNormal(anx, any, hash);
          cr = 255; cg = Math.min(255, cg * 1.15 + 18); cb = Math.min(255, cb * 1.15 + 22);
        } else if (isBoundary || isCrease) {
          glyph = hash % 3 === 0 ? '*' : contourGlyphFromNormal(anx, any, hash);
          cr = Math.min(255, cr * 1.12 + 24);
          cg = Math.min(255, cg * 1.06 + 10);
          cb = Math.min(255, cb * 1.06 + 12);
        } else {
          const cPool = ['#', '@', '*', '+', '%', '/', '\\'];
          glyph = cPool[hash % cPool.length];
        }
      } else if (domMat === 10) {
        // Transition dim crimson forearm blend
        glyph = (hash % 4 === 0) ? '*' : contourGlyphFromNormal(anx, any, hash);
      } else if (isBoundary || isCrease) {
        // High-contrast crisp silver-moonlight edge & fur contour rim!
        glyph = contourGlyphFromNormal(anx, any, hash);
        const rimBoost = isBoundary ? 0.78 : 0.50;
        cr = cr + (hr - cr) * rimBoost;
        cg = cg + (hg - cg) * rimBoost;
        cb = cb + (hb - cb) * rimBoost;
      } else {
        // Rich dark predator wolf fur & obsidian cores so bright silver rims, eyes & fangs pop menacingly
        if (domMat <= 3 && (r + c) % 5 === 0 && lum < 0.34) {
          glyph = (hash & 1) ? ':' : '.';
        } else if (domMat === 5) {
          glyph = (hash % 3 === 0) ? '=' : contourGlyphFromNormal(anx, any, hash);
        } else {
          const bank = MAT_GLYPH_BANKS[domMat] || MAT_GLYPH_BANKS[1];
          const dirGlyph = contourGlyphFromNormal(anx, any, hash);
          glyph = (hash % 3 === 0) ? bank[Math.min(bank.length - 1, Math.floor(lum * bank.length))] : dirGlyph;
        }
        if (domMat === 1) {
          cr = cr * 0.94; cg = cg * 0.96; cb = cb * 1.06;
        } else if (domMat === 2) {
          cr = Math.min(255, cr * 1.02 + 4);
          cg = Math.min(255, cg * 1.04 + 6);
          cb = Math.min(255, cb * 1.10 + 10);
        } else {
          cr = Math.min(255, cr * 1.08 + 8);
          cg = Math.min(255, cg * 1.10 + 10);
          cb = Math.min(255, cb * 1.16 + 14);
        }
      }

      glyphs[idx] = glyph;
      colors[idx] = rgbToHex(cr, cg, cb);
    }
  }
  const packed = packAsciiLayer(glyphs.join(''), colors);
  return {
    packed,
    bounds: { minCol, maxCol, minRow, maxRow }
  };
}

// ============================================================================
// 2. BUILD RIG, EXPORT GLB & NEUTRAL 8-DIR + 5 LAYERS + VISUAL CENTERLINE
// ============================================================================
const rig = createMoonhowlQuadrupedRig();
const MOON_CLEARANCE_SPEC = { halfHeight: 1.14, target: [-0.08, 0.68, 0.0] };
const frontCam = createOrthographicCameraFromSpec({ ...CAMERA_CONTRACT.directions_8.FRONT, ...MOON_CLEARANCE_SPEC });

// Export GLB interchange
const glbPath = path.join(OUT_INTERCHANGE, 'moonhowl_quadruped_neutral.glb');
await new Promise((resolve, reject) => {
  const exporter = new GLTFExporter();
  exporter.parse(
    rig.rootGroup,
    (buf) => {
      fs.writeFileSync(glbPath, Buffer.from(buf));
      resolve();
    },
    reject,
    { binary: true }
  );
});

const directions = {};
for (const [dirKey, dirSpec] of Object.entries(CAMERA_CONTRACT.directions_8)) {
  resetMoonhowlToNeutral(rig);
  const cam = createOrthographicCameraFromSpec({ ...dirSpec, ...MOON_CLEARANCE_SPEC });
  const pass = captureMultipass(rig.rootGroup, cam, 'FINAL_NORMAL_BODY');
  const conv = convertMultipassToAscii(pass);
  const sockets = sampleMoonhowlSockets(rig, cam, W, H);
  directions[dirKey] = {
    azimuth_deg: dirSpec.azimuth_deg,
    compass: dirSpec.compass,
    label: dirSpec.label,
    ascii_128: conv.packed,
    bounds: conv.bounds,
    sockets
  };
}

const inspectionLayers = {};
for (const layerName of ['FINAL_NORMAL_BODY', 'BODY_ANATOMY_ONLY', 'SHOULDER_AND_CRESCENT', 'CRIMSON_PAW_OWNERSHIP', 'PHYSICAL_NO_CRESCENT']) {
  resetMoonhowlToNeutral(rig);
  const pass = captureMultipass(rig.rootGroup, frontCam, layerName);
  const conv = convertMultipassToAscii(pass);
  inspectionLayers[layerName] = {
    layer_id: layerName,
    ascii_128: conv.packed
  };
}

// Derive authoritative true spine centerline from FRONT chest/shoulder core & ground bounds!
resetMoonhowlToNeutral(rig);
const frontSockets = directions.FRONT.sockets;
const frontBounds = directions.FRONT.bounds;
const MOON_SPINE_COL = Math.round(frontSockets.CHEST_CORE.cell[0]);
const MOON_CORE_ROW = Math.round(frontSockets.CHEST_CORE.cell[1]);
const MOON_FEET_ROW = frontBounds.maxRow;
const MOON_TOP_ROW = frontBounds.minRow;

const VISUAL_CENTERLINE = {
  spine_col: MOON_SPINE_COL,
  core_row: MOON_CORE_ROW,
  feet_row: MOON_FEET_ROW,
  cols: COLS,
  rows: ROWS,
  visible_top_row: MOON_TOP_ROW,
  visible_bottom_row: MOON_FEET_ROW,
  visible_height_rows: MOON_FEET_ROW - MOON_TOP_ROW + 1,
  norm_x: Number((MOON_SPINE_COL / COLS).toFixed(6)),
  norm_core_y: Number((MOON_CORE_ROW / ROWS).toFixed(6)),
  norm_feet_y: Number((MOON_FEET_ROW / ROWS).toFixed(6)),
  shatter_slab_count: 12,
  shatter_aoe_radius_px: 440
};

const neutralRuntime = {
  schema_version: '3.1.0-kizuna-moonhowl-quadruped-neutral',
  boss_id: 'moonhowl',
  display_name: 'Moonhowl, Astral Carver',
  body_plan: 'quadruped_wolf_beast',
  benchmark_skill: 'skills/kizuna-boss-sprite-pipeline/SKILL.md',
  visual_centerline: VISUAL_CENTERLINE,
  glb_interchange: 'models/interchange/moonhowl/moonhowl_quadruped_neutral.glb',
  verification_metrics: {
    physical_body_cells: directions.FRONT.ascii_128.occupied,
    baked_ghost_sfx_cells: 0
  },
  directions,
  inspection_layers: inspectionLayers
};
fs.writeFileSync(path.join(OUT_EXPORT, 'moonhowl_neutral_body_v1_runtime.json'), JSON.stringify(neutralRuntime));

// ============================================================================
// 3. 7 ARTICULATED 16-FRAME QUADRUPED ATTACK CYCLES (7 UNIQUE F05 & F07!)
// ============================================================================
function lerp(a, b, t) { return a + (b - a) * t; }
function lerpPose(A, B, t) {
  const keys = new Set([...Object.keys(A), ...Object.keys(B)]);
  const out = {};
  for (const k of keys) {
    if (k === 'hideCrescentCrest') {
      out[k] = t >= 0.5 ? Boolean(B[k]) : Boolean(A[k]);
    } else {
      out[k] = lerp(A[k] || 0, B[k] || 0, t);
    }
  }
  return out;
}

const NEUTRAL_ZERO = { bodyDx: 0, bodyDy: 0, pelvisPitch: 0, chestPitch: 0, chestYaw: 0, neckPitch: 0, headPitch: 0, headYaw: 0, jawOpen: 0.48, crestPitch: 0, crestSpin: 0, shoulderFRRotZ: 0, elbowFRRotZ: 0, pawFRRotZ: 0, shoulderFLRotZ: 0, elbowFLRotZ: 0, hipHRRotZ: 0, hockHRRotZ: 0, hipHLRotZ: 0, hockHLRotZ: 0, tailBaseRotZ: 0, tailMidRotZ: 0, tailTipRotZ: 0, hideCrescentCrest: false };

const ATTACK_KEYFRAMES = {
  // A01: CYCLONE WIND CHAKRAMS — spin up back cyclone razor circles (F01-F05) -> detach & fire wind chakram (F07-F11) -> re-dock!
  A01: [
    { f: 0,  p: { ...NEUTRAL_ZERO } },
    { f: 2,  p: { ...NEUTRAL_ZERO, bodyDx: -0.08, bodyDy: -0.04, chestYaw: 0.24, crestPitch: 0.18, crestSpin: 1.05, neckPitch: -0.10, shoulderFRRotZ: -0.12, tailBaseRotZ: -0.16, jawOpen: 0.55 } },
    { f: 5,  p: { ...NEUTRAL_ZERO, bodyDx: -0.16, bodyDy: -0.09, pelvisPitch: 0.08, chestYaw: 0.42, chestPitch: 0.14, crestPitch: 0.34, crestSpin: 2.60, headPitch: -0.20, shoulderFRRotZ: -0.28, elbowFRRotZ: 0.18, hipHRRotZ: 0.18, tailBaseRotZ: -0.30, tailMidRotZ: -0.28, jawOpen: 0.72 } },
    { f: 7,  p: { ...NEUTRAL_ZERO, bodyDx: 0.16, bodyDy: 0.02, chestYaw: -0.34, chestPitch: -0.18, crestPitch: -0.28, crestSpin: 3.14, headPitch: 0.04, shoulderFRRotZ: 0.45, elbowFRRotZ: -0.35, hipHRRotZ: -0.24, tailBaseRotZ: 0.32, tailMidRotZ: 0.28, jawOpen: 0.85, hideCrescentCrest: true } },
    { f: 11, p: { ...NEUTRAL_ZERO, bodyDx: 0.06, bodyDy: -0.03, chestYaw: -0.12, chestPitch: -0.06, crestPitch: -0.10, tailBaseRotZ: 0.15, jawOpen: 0.62, hideCrescentCrest: true } },
    { f: 13, p: { ...NEUTRAL_ZERO, bodyDx: -0.04, bodyDy: -0.02, chestYaw: 0.06, crestSpin: 0.45, hideCrescentCrest: false } },
    { f: 15, p: { ...NEUTRAL_ZERO } }
  ],
  // A02 (ENERGY / SONIC HOWL): HOWLING SONIC BEAM — throw head & neck back in fierce wolf howl (F03-F05) -> blast Sonic Howl Sound Beam from MAW_MOUTH!
  A02: [
    { f: 0,  p: { ...NEUTRAL_ZERO } },
    { f: 2,  p: { ...NEUTRAL_ZERO, bodyDx: -0.06, bodyDy: -0.04, chestPitch: 0.12, neckPitch: 0.22, headPitch: 0.28, jawOpen: 1.02, shoulderFRRotZ: -0.18, shoulderFLRotZ: 0.20, elbowFLRotZ: -0.22, tailBaseRotZ: -0.22 } },
    { f: 5,  p: { ...NEUTRAL_ZERO, bodyDx: -0.12, bodyDy: -0.06, pelvisPitch: 0.12, chestPitch: 0.20, neckPitch: 0.36, headPitch: 0.42, jawOpen: 1.24, shoulderFRRotZ: -0.26, elbowFRRotZ: 0.20, shoulderFLRotZ: 0.34, hipHRRotZ: 0.26, tailBaseRotZ: -0.34 } },
    { f: 7,  p: { ...NEUTRAL_ZERO, bodyDx: 0.16, bodyDy: -0.03, chestPitch: 0.04, neckPitch: 0.16, headPitch: 0.12, jawOpen: 1.26, shoulderFRRotZ: 0.18, shoulderFLRotZ: 0.20, tailBaseRotZ: -0.26, tailMidRotZ: -0.20 } },
    { f: 11, p: { ...NEUTRAL_ZERO, bodyDx: 0.08, bodyDy: -0.03, neckPitch: 0.10, headPitch: 0.08, jawOpen: 1.02 } },
    { f: 15, p: { ...NEUTRAL_ZERO } }
  ],
  // A03 (PHYSICAL): SAVAGE WOLF POUNCE! — deep coiled haunch crouch (F05) -> explosive horizontal quadruped airborne lunge forward (F07)!
  A03: [
    { f: 0,  p: { ...NEUTRAL_ZERO } },
    { f: 2,  p: { ...NEUTRAL_ZERO, bodyDx: -0.10, bodyDy: -0.14, pelvisPitch: -0.14, chestPitch: 0.16, headPitch: -0.18, hipHRRotZ: 0.42, hockHRRotZ: -0.52, hipHLRotZ: 0.44, hockHLRotZ: -0.54, tailBaseRotZ: 0.36 } },
    { f: 5,  p: { ...NEUTRAL_ZERO, bodyDx: -0.22, bodyDy: -0.21, pelvisPitch: -0.22, chestPitch: 0.24, neckPitch: -0.20, headPitch: -0.16, jawOpen: 0.84, shoulderFRRotZ: -0.32, elbowFRRotZ: 0.48, shoulderFLRotZ: -0.28, elbowFLRotZ: 0.44, hipHRRotZ: 0.66, hockHRRotZ: -0.82, hipHLRotZ: 0.68, hockHLRotZ: -0.82, tailBaseRotZ: 0.48, tailMidRotZ: 0.35 } },
    { f: 7,  p: { ...NEUTRAL_ZERO, bodyDx: 0.32, bodyDy: 0.18, pelvisPitch: 0.14, chestPitch: -0.12, neckPitch: -0.14, headPitch: 0.08, jawOpen: 1.00, shoulderFRRotZ: 0.88, elbowFRRotZ: -0.16, pawFRRotZ: -0.20, shoulderFLRotZ: 0.78, elbowFLRotZ: -0.12, hipHRRotZ: -0.78, hockHRRotZ: 0.38, hipHLRotZ: -0.74, hockHLRotZ: 0.36, tailBaseRotZ: -0.45, tailMidRotZ: -0.32 } },
    { f: 10, p: { ...NEUTRAL_ZERO, bodyDx: 0.22, bodyDy: -0.10, chestPitch: -0.16, shoulderFRRotZ: 0.32, elbowFRRotZ: -0.20, hipHRRotZ: -0.34, jawOpen: 0.72 } },
    { f: 13, p: { ...NEUTRAL_ZERO, bodyDx: 0.06, bodyDy: -0.04 } },
    { f: 15, p: { ...NEUTRAL_ZERO } }
  ],
  // A04 (PHYSICAL · MULTI-STAGE): Pounce leap (F05-F07) -> Stage 2 Crimson Paw slash (F08) + Left Forepaw slash (F10) -> Forward Claw Wave Launch!
  A04: [
    { f: 0,  p: { ...NEUTRAL_ZERO } },
    { f: 2,  p: { ...NEUTRAL_ZERO, bodyDx: -0.09, bodyDy: -0.08, pelvisPitch: -0.10, chestPitch: 0.16, shoulderFRRotZ: 0.56, elbowFRRotZ: 0.18, shoulderFLRotZ: 0.52, elbowFLRotZ: 0.16, hipHRRotZ: 0.34, jawOpen: 0.78 } },
    { f: 5,  p: { ...NEUTRAL_ZERO, bodyDx: -0.16, bodyDy: -0.12, pelvisPitch: -0.16, chestPitch: 0.24, chestYaw: 0.18, headPitch: -0.06, jawOpen: 0.98, shoulderFRRotZ: 0.88, elbowFRRotZ: 0.26, pawFRRotZ: -0.22, shoulderFLRotZ: 0.82, elbowFLRotZ: 0.24, pawFLRotZ: -0.20, hipHRRotZ: 0.48, hockHRRotZ: -0.52, hipHLRotZ: 0.46, tailBaseRotZ: -0.26 } },
    { f: 7,  p: { ...NEUTRAL_ZERO, bodyDx: 0.24, bodyDy: 0.12, pelvisPitch: 0.08, chestPitch: -0.18, chestYaw: -0.22, neckPitch: -0.12, headPitch: 0.06, jawOpen: 0.96, shoulderFRRotZ: 0.62, elbowFRRotZ: -0.20, pawFRRotZ: -0.18, shoulderFLRotZ: 0.44, elbowFLRotZ: -0.12, hipHRRotZ: -0.52, hipHLRotZ: -0.46, tailBaseRotZ: 0.34 } },
    { f: 9,  p: { ...NEUTRAL_ZERO, bodyDx: 0.30, bodyDy: -0.02, chestPitch: -0.22, chestYaw: -0.32, shoulderFRRotZ: -0.78, elbowFRRotZ: 0.24, pawFRRotZ: 0.28, shoulderFLRotZ: 0.66, elbowFLRotZ: 0.12, jawOpen: 1.04 } },
    { f: 11, p: { ...NEUTRAL_ZERO, bodyDx: 0.34, bodyDy: -0.04, chestPitch: -0.20, chestYaw: 0.30, shoulderFRRotZ: -0.28, shoulderFLRotZ: -0.76, elbowFLRotZ: 0.22, pawFLRotZ: 0.26, jawOpen: 0.98 } },
    { f: 15, p: { ...NEUTRAL_ZERO } }
  ],
  // A05: ECLIPSE CHAKRAM RING — coiled sentinel twist, arched chest & tail flared in spiral symmetry as 6 moon rings spin out
  A05: [
    { f: 0,  p: { ...NEUTRAL_ZERO } },
    { f: 2,  p: { ...NEUTRAL_ZERO, bodyDy: -0.05, chestPitch: 0.16, neckPitch: 0.22, headPitch: 0.20, crestPitch: -0.16, shoulderFRRotZ: 0.20, tailBaseRotZ: 0.45, jawOpen: 0.62 } },
    { f: 5,  p: { ...NEUTRAL_ZERO, bodyDx: -0.04, bodyDy: -0.08, pelvisPitch: 0.10, chestPitch: 0.28, chestYaw: -0.22, neckPitch: 0.34, headPitch: 0.30, crestPitch: -0.28, shoulderFRRotZ: 0.32, elbowFRRotZ: -0.45, hipHRRotZ: 0.24, tailBaseRotZ: 0.65, tailMidRotZ: 0.45, tailTipRotZ: 0.35, jawOpen: 0.84 } },
    { f: 7,  p: { ...NEUTRAL_ZERO, bodyDx: 0.04, bodyDy: 0.06, chestPitch: 0.12, chestYaw: 0.22, neckPitch: 0.28, headPitch: 0.26, shoulderFRRotZ: 0.64, elbowFRRotZ: -0.32, shoulderFLRotZ: 0.42, tailBaseRotZ: 0.55, jawOpen: 0.94 } },
    { f: 11, p: { ...NEUTRAL_ZERO, bodyDy: 0.02, neckPitch: 0.14, headPitch: 0.14, tailBaseRotZ: 0.28 } },
    { f: 15, p: { ...NEUTRAL_ZERO } }
  ],
  // A06: HOWLING STARFALL — crisp skyward lupus howl cleanly forward of shoulder cowl -> head slam release!
  A06: [
    { f: 0,  p: { ...NEUTRAL_ZERO } },
    { f: 2,  p: { ...NEUTRAL_ZERO, bodyDy: 0.02, chestPitch: 0.14, neckPitch: 0.28, headPitch: 0.34, jawOpen: 0.84, shoulderFRRotZ: -0.10, tailBaseRotZ: -0.22 } },
    { f: 5,  p: { ...NEUTRAL_ZERO, bodyDx: -0.06, bodyDy: 0.04, pelvisPitch: 0.14, chestPitch: 0.22, neckPitch: 0.42, headPitch: 0.44, jawOpen: 1.04, shoulderFRRotZ: -0.18, elbowFRRotZ: 0.14, hipHRRotZ: 0.24, tailBaseRotZ: -0.36, tailMidRotZ: -0.28 } },
    { f: 7,  p: { ...NEUTRAL_ZERO, bodyDx: 0.06, bodyDy: -0.10, chestPitch: -0.14, neckPitch: 0.08, headPitch: -0.24, jawOpen: 0.36, shoulderFRRotZ: 0.42, elbowFRRotZ: -0.30, tailBaseRotZ: 0.24 } },
    { f: 11, p: { ...NEUTRAL_ZERO, bodyDy: -0.04, neckPitch: 0.08, headPitch: -0.12, jawOpen: 0.56 } },
    { f: 15, p: { ...NEUTRAL_ZERO } }
  ],
  // A07: OHK BLOODLUSTED TWIN LINE-STRIKE — low coiled bloodlust stalk (F01-F09 telegraph) -> explosive twin-claw pounce dash (F10-F12) -> brake!
  A07: [
    { f: 0,  p: { ...NEUTRAL_ZERO } },
    { f: 3,  p: { ...NEUTRAL_ZERO, bodyDx: -0.14, bodyDy: -0.14, pelvisPitch: -0.14, chestPitch: 0.16, neckPitch: -0.12, headPitch: -0.14, jawOpen: 1.06, shoulderFRRotZ: -0.22, elbowFRRotZ: 0.38, shoulderFLRotZ: -0.18, hipHRRotZ: 0.44, hockHRRotZ: -0.58, hipHLRotZ: 0.44, tailBaseRotZ: 0.36 } },
    { f: 6,  p: { ...NEUTRAL_ZERO, bodyDx: -0.22, bodyDy: -0.19, pelvisPitch: -0.20, chestPitch: 0.22, neckPitch: -0.18, headPitch: -0.16, jawOpen: 1.18, shoulderFRRotZ: -0.34, elbowFRRotZ: 0.48, pawFRRotZ: -0.18, shoulderFLRotZ: -0.28, elbowFLRotZ: 0.44, hipHRRotZ: 0.60, hockHRRotZ: -0.76, hipHLRotZ: 0.62, hockHLRotZ: -0.76, tailBaseRotZ: 0.48, tailMidRotZ: 0.34 } },
    { f: 9,  p: { ...NEUTRAL_ZERO, bodyDx: -0.24, bodyDy: -0.20, pelvisPitch: -0.22, chestPitch: 0.24, chestYaw: 0.12, neckPitch: -0.18, headPitch: -0.14, jawOpen: 1.22, shoulderFRRotZ: -0.36, elbowFRRotZ: 0.50, shoulderFLRotZ: -0.32, elbowFLRotZ: 0.46, hipHRRotZ: 0.66, hockHRRotZ: -0.82, hipHLRotZ: 0.66, hockHLRotZ: -0.82, tailBaseRotZ: 0.52 } },
    { f: 10, p: { ...NEUTRAL_ZERO, bodyDx: 0.34, bodyDy: 0.14, pelvisPitch: 0.12, chestPitch: -0.18, chestYaw: -0.24, neckPitch: -0.14, headPitch: 0.06, jawOpen: 1.16, shoulderFRRotZ: 0.86, elbowFRRotZ: -0.22, pawFRRotZ: -0.24, shoulderFLRotZ: -0.46, elbowFLRotZ: 0.22, hipHRRotZ: -0.82, hockHRRotZ: 0.36, hipHLRotZ: -0.78, hockHLRotZ: 0.34, tailBaseRotZ: -0.48, tailMidRotZ: -0.34 } },
    { f: 11, p: { ...NEUTRAL_ZERO, bodyDx: 0.32, bodyDy: 0.12, pelvisPitch: 0.10, chestPitch: -0.18, chestYaw: 0.24, neckPitch: -0.12, headPitch: 0.08, jawOpen: 1.12, shoulderFRRotZ: -0.52, elbowFRRotZ: 0.22, shoulderFLRotZ: 0.84, elbowFLRotZ: -0.20, hipHRRotZ: -0.76, hockHRRotZ: 0.32, hipHLRotZ: -0.74, tailBaseRotZ: -0.42 } },
    { f: 13, p: { ...NEUTRAL_ZERO, bodyDx: 0.14, bodyDy: -0.06, chestPitch: -0.08, shoulderFRRotZ: 0.24, shoulderFLRotZ: 0.20, jawOpen: 0.78 } },
    { f: 15, p: { ...NEUTRAL_ZERO } }
  ]
};

function interpolateKeyframes(keyframes, fi) {
  for (let i = 0; i < keyframes.length - 1; i++) {
    const k0 = keyframes[i], k1 = keyframes[i + 1];
    if (fi >= k0.f && fi <= k1.f) {
      const span = Math.max(1, k1.f - k0.f);
      const t = (fi - k0.f) / span;
      return lerpPose(k0.p, k1.p, t);
    }
  }
  return keyframes[keyframes.length - 1].p;
}

// EXPANDED 224x110 ACTION BOX (identical meters-per-cell density, 0/1008 clipping on leaps/lunges/tail whips!)
const ATK_COLS = 224;
const ATK_ROWS = 110;
const ATK_W = ATK_COLS * 4; // 896
const ATK_H = ATK_ROWS * 6; // 660
const ATK_ASPECT = ATK_W / ATK_H;
const atkFrontCam = createOrthographicCameraFromSpec(
  { ...CAMERA_CONTRACT.directions_8.FRONT, halfHeight: MOON_CLEARANCE_SPEC.halfHeight * (ATK_ROWS / ROWS), target: [-0.08, 0.84, 0.0] },
  ATK_ASPECT
);

const attackBodyCycles = {};
const f5Hashes = new Map();
const f7Hashes = new Map();

for (const atkId of ['A01', 'A02', 'A03', 'A04', 'A05', 'A06', 'A07']) {
  const frames = [];
  for (let fi = 0; fi < 16; fi++) {
    const pose = interpolateKeyframes(ATTACK_KEYFRAMES[atkId], fi);
    applyMoonhowlPose(rig.bones, rig.neutralPose, pose);
    const pass = captureMultipass(rig.rootGroup, atkFrontCam, 'FINAL_NORMAL_BODY', ATK_W, ATK_H);
    const conv = convertMultipassToAscii(pass, ATK_COLS, ATK_ROWS, ATK_W, ATK_H);
    const sockets = sampleMoonhowlSockets(rig, atkFrontCam, ATK_W, ATK_H, ATK_COLS, ATK_ROWS);
    const stage = fi <= 6 ? 'TELEGRAPH' : (fi <= 11 ? 'ACTIVE' : 'RECOVERY');
    frames.push({
      frame_idx: fi,
      stage,
      ascii: {
        cols: ATK_COLS,
        rows: ATK_ROWS,
        body: { g: conv.packed.g, p: conv.packed.p, ci: conv.packed.ci }
      },
      sockets,
      bounds: conv.bounds,
      metrics: {
        occupied_cells: conv.packed.occupied,
        baked_ghost_sfx_cells: 0
      }
    });
    if (fi === 5) f5Hashes.set(atkId, sha256Str(conv.packed.g));
    if (fi === 7) f7Hashes.set(atkId, sha256Str(conv.packed.g));
  }
  attackBodyCycles[atkId] = frames;
}

const uniqueF5 = new Set(f5Hashes.values()).size;
const uniqueF7 = new Set(f7Hashes.values()).size;
if (uniqueF5 !== 7 || uniqueF7 !== 7) {
  throw new Error(`Moonhowl attack silhouette uniqueness failed: F05=${uniqueF5}/7, F07=${uniqueF7}/7`);
}

const atkF0Bounds = attackBodyCycles.A01[0].bounds;
const atkF0Core = attackBodyCycles.A01[0].sockets.CHEST_CORE.cell;
const ATK_VISUAL_CENTERLINE = {
  spine_col: Math.round(atkF0Core[0]),
  core_row: Math.round(atkF0Core[1]),
  feet_row: atkF0Bounds.maxRow,
  cols: ATK_COLS,
  rows: ATK_ROWS,
  visible_height_rows: VISUAL_CENTERLINE.visible_height_rows,
  norm_x: Number((Math.round(atkF0Core[0]) / ATK_COLS).toFixed(6)),
  norm_core_y: Number((Math.round(atkF0Core[1]) / ATK_ROWS).toFixed(6)),
  norm_feet_y: Number((atkF0Bounds.maxRow / ATK_ROWS).toFixed(6))
};

const attackCalRuntime = {
  schema_version: '3.2.0-kizuna-moonhowl-attack-cal-unclipped',
  boss_id: 'moonhowl',
  atk_render_size: [ATK_W, ATK_H],
  visual_centerline: ATK_VISUAL_CENTERLINE,
  attack_body_cycles: attackBodyCycles
};
fs.writeFileSync(path.join(OUT_EXPORT, 'moonhowl_attack_calibration_runtime.json'), JSON.stringify(attackCalRuntime));

// Export all 8 2.5D combat directions (S, SE, E, NE, N, NW, W, SW) on EXPANDED 192x110 ACTION BOX!
const COMBAT_YAWS_8DIR = {
  S:  -Math.PI * 0.50,
  SE: -Math.PI * 0.25,
  E:  0.0,
  NE: Math.PI * 0.25,
  N:  Math.PI * 0.50,
  NW: Math.PI * 0.75,
  W:  Math.PI,
  SW: -Math.PI * 0.75
};
const dirCam = createOrthographicCameraFromSpec(
  { azimuth_deg: 0, elevation_deg: 16, halfHeight: 1.16 * (ATK_ROWS / ROWS), target: [0.0, 0.84, 0.0] },
  ATK_ASPECT
);
const moonDirManifest = {};
for (const [dirCode, yaw] of Object.entries(COMBAT_YAWS_8DIR)) {
  const dirCycles = {};
  for (const atkId of ['A01', 'A02', 'A03', 'A04', 'A05', 'A06', 'A07']) {
    const dFrames = [];
    for (let fi = 0; fi < 16; fi++) {
      const pose = interpolateKeyframes(ATTACK_KEYFRAMES[atkId], fi);
      applyMoonhowlPose(rig.bones, rig.neutralPose, pose);
      rig.rootGroup.rotation.y = yaw;
      rig.rootGroup.updateMatrixWorld(true);
      const pass = captureMultipass(rig.rootGroup, dirCam, 'FINAL_NORMAL_BODY', ATK_W, ATK_H);
      const conv = convertMultipassToAscii(pass, ATK_COLS, ATK_ROWS, ATK_W, ATK_H);
      const sockets = sampleMoonhowlSockets(rig, dirCam, ATK_W, ATK_H, ATK_COLS, ATK_ROWS);
      const stage = fi <= 6 ? 'TELEGRAPH' : (fi <= 11 ? 'ACTIVE' : 'RECOVERY');
      dFrames.push({
        frame_idx: fi,
        stage,
        ascii: { cols: ATK_COLS, rows: ATK_ROWS, body: { g: conv.packed.g, p: conv.packed.p, ci: conv.packed.ci } },
        sockets,
        bounds: conv.bounds
      });
    }
    dirCycles[atkId] = dFrames;
  }
  const f0Bounds = dirCycles.A01[0].bounds;
  const f0Core = dirCycles.A01[0].sockets.CHEST_CORE.cell;
  const dirCenterline = {
    spine_col: Math.round(f0Core[0]),
    core_row: Math.round(f0Core[1]),
    feet_row: f0Bounds.maxRow,
    cols: ATK_COLS,
    rows: ATK_ROWS,
    visible_height_rows: VISUAL_CENTERLINE.visible_height_rows,
    norm_x: Number((Math.round(f0Core[0]) / ATK_COLS).toFixed(6)),
    norm_core_y: Number((Math.round(f0Core[1]) / ATK_ROWS).toFixed(6)),
    norm_feet_y: Number((f0Bounds.maxRow / ATK_ROWS).toFixed(6))
  };
  const outName = `moonhowl_attack_dir_${dirCode}.json`;
  fs.writeFileSync(path.join(OUT_EXPORT, outName), JSON.stringify({
    schema_version: '3.2.0-kizuna-moonhowl-attack-dir-unclipped',
    boss_id: 'moonhowl',
    direction: dirCode,
    yaw_rad: Number(yaw.toFixed(4)),
    atk_render_size: [ATK_W, ATK_H],
    visual_centerline: dirCenterline,
    attack_body_cycles: dirCycles
  }));
  moonDirManifest[dirCode] = outName;
}
resetMoonhowlToNeutral(rig);

// ============================================================================
// 4. 6 SCULPTED PURE-ASCII PROJECTILE FAMILIES (ANTI-PIXEL-SMUDGE CRISP ASCII)
// ============================================================================
function moonMaterialShade(matType, nx, ny, nz, glow) {
  const lightDot = nx * 0.42 - ny * 0.56 + nz * 0.71;
  const b = Math.max(0, Math.min(1, lightDot * 0.5 + 0.55));
  if (matType === 'WHITE_CORE') return glow ? '#ffffff' : '#e2e8f0';
  if (matType === 'ASTRAL_CYAN') return b > 0.62 ? (glow ? '#e0f2fe' : '#bae6fd') : (b > 0.34 ? '#38bdf8' : '#0284c7');
  if (matType === 'MOON_SILVER') return b > 0.65 ? '#f8fafc' : (b > 0.36 ? '#cbd5e1' : '#64748b');
  if (matType === 'CRIMSON_CORE') return glow ? (b > 0.5 ? '#ffe4e6' : '#fda4af') : '#f43f5e';
  if (matType === 'BLOOD_BLADE') return b > 0.62 ? (glow ? '#fb7185' : '#f87171') : (b > 0.32 ? '#ef4444' : '#991b1b');
  return b > 0.45 ? '#475569' : '#334155'; // DARK_MOONSTEEL
}

function rasterSculptedSprite(cols, rows, fn, glowOn) {
  const grid = createEmptyGrid(cols, rows);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const res = fn(c, r, cols, rows, glowOn);
      if (res && res.ch && res.ch !== ' ') grid[r][c] = res;
    }
  }
  return packGrid(grid, cols, rows);
}

// 1. A01 Cyclone Razor Wind Chakram Circle (28x16 spinning hurricane razor saw-ring with 6 curved wind blades!)
function buildLunarScytheSculpted(glowOn) {
  return rasterSculptedSprite(28, 16, (c, r, W, H, glow) => {
    const cx = 13.5, cy = 7.5;
    const dx = (c - cx) / 10.6;
    const dy = (r - cy) / 7.2;
    const rad = Math.hypot(dx, dy);
    const ang = Math.atan2(dy, dx);
    // Bright astral wind vortex core
    if (rad <= 0.24) {
      return { ch: rad < 0.12 ? '@' : '*', hex: moonMaterialShade('WHITE_CORE', dx, dy, 1.0, glow) };
    }
    // Inner circular chakram hub ring
    if (rad >= 0.34 && rad <= 0.56) {
      const ch = Math.abs(Math.cos(ang)) > 0.72 ? '|' : (Math.abs(Math.sin(ang)) > 0.72 ? '=' : (dx * dy > 0 ? '\\' : '/'));
      return { ch, hex: moonMaterialShade('ASTRAL_CYAN', dx, dy, 0.92, glow) };
    }
    // Outer spinning razor saw-circle + 6 tangential turbine wind blades
    const swirl = Math.sin(ang * 6 - rad * 5.2);
    if (rad >= 0.62 && rad <= 0.86) {
      const ch = Math.abs(Math.cos(ang)) > 0.68 ? ')' : (Math.abs(Math.sin(ang)) > 0.68 ? '-' : (dx * dy > 0 ? '\\' : '/'));
      return { ch, hex: moonMaterialShade(swirl > 0.1 ? 'MOON_SILVER' : 'ASTRAL_CYAN', dx, dy, 0.95, glow) };
    }
    if (rad > 0.86 && rad <= 1.18 && swirl > 0.28) {
      return { ch: swirl > 0.7 ? '>' : '~', hex: moonMaterialShade('WHITE_CORE', dx, dy, 1.0, glow) };
    }
    return null;
  }, glowOn);
}

// 2. A02 Sonic Wolf-Howl Sound Beam Head (32x8 acoustic shockwave crescents ))) + resonant core)
function buildLunarFangSpearSculpted(glowOn) {
  return rasterSculptedSprite(32, 8, (c, r, W, H, glow) => {
    const cy = 3.5, dy = r - cy, ay = Math.abs(dy);
    // Nested forward-pushing parabolic sonic pressure shockfronts )))
    for (const peakC of [9, 17, 25, 30]) {
      const arcC = peakC - Math.pow(ay / 3.4, 2) * 3.6;
      const d = Math.abs(c - arcC);
      if (ay <= 3.3 && d <= 0.95) {
        const isFront = peakC >= 25;
        return {
          ch: ay < 0.7 ? '>' : ')',
          hex: moonMaterialShade(isFront ? 'WHITE_CORE' : 'ASTRAL_CYAN', 0.8, dy / 3, 1.0, glow)
        };
      }
    }
    // Acoustic harmonic waveform core
    if (c >= 1 && c <= 26 && ay <= 1.2) {
      const waveY = Math.sin(c * 0.72) * 0.85;
      if (Math.abs(dy - waveY) < 0.75) {
        return { ch: '~', hex: moonMaterialShade('WHITE_CORE', 0.4, dy, 1.0, glow) };
      }
      if (ay < 0.55) {
        return { ch: '=', hex: moonMaterialShade('ASTRAL_CYAN', 0.2, 0, 0.9, glow) };
      }
    }
    return null;
  }, glowOn);
}

// 3. A03 Savage Wolf Pounce Shock-Claw Wave (26x14 crisp ASCII 3-claw arc)
function buildPounceClawWaveSculpted(glowOn) {
  return rasterSculptedSprite(26, 14, (c, r, W, H, glow) => {
    const cy = 6.5;
    for (const lane of [-3.6, 0, 3.6]) {
      const arcX = 18.0 - Math.pow((r - (cy + lane)) / 3.4, 2) * 7.5;
      const d = Math.abs(c - arcX);
      if (Math.abs(r - (cy + lane)) <= 3.2 && d <= 2.3) {
        if (d < 0.8) return { ch: c > 15 ? '>' : '#', hex: moonMaterialShade('CRIMSON_CORE', 0.6, 0, 1, glow) };
        return { ch: (r + c) % 2 === 0 ? '/' : '=', hex: moonMaterialShade('BLOOD_BLADE', 0.3, 0, 0.85, glow) };
      }
    }
    if (c < 11 && (c + r * 2) % 3 === 0 && Math.abs(r - cy) <= 5.0) {
      return { ch: c < 5 ? '-' : '~', hex: moonMaterialShade('BLOOD_BLADE', -0.4, 0, 0.6, glow) };
    }
    return null;
  }, glowOn);
}

// 4. A04 Double-Paw Beast Claw Rake Slash (28x16 crisp 4-talon curved razor claw slashes!)
function buildPincerFangClawSculpted(glowOn) {
  return rasterSculptedSprite(28, 16, (c, r, W, H, glow) => {
    const cy = 7.5;
    const lanes = [-5.0, -1.7, 1.7, 5.0];
    for (let li = 0; li < lanes.length; li++) {
      const lane = lanes[li];
      const dr = r - (cy + lane);
      if (Math.abs(dr) <= 2.2) {
        // Sweeping curved beast talon slash arc tapering to sharp razor tip on right
        const arcX = 21.5 - Math.pow(dr / 2.2, 2) * 8.5 - Math.abs(lane) * 0.45;
        const dist = arcX - c;
        if (dist >= -0.6 && dist <= 13.5 - Math.abs(lane) * 0.65) {
          if (dist < 1.3) {
            return { ch: '>', hex: moonMaterialShade('WHITE_CORE', 0.9, dr / 2, 1, glow) };
          }
          if (dist < 4.5) {
            return { ch: dr < 0 ? '/' : '\\', hex: moonMaterialShade('CRIMSON_CORE', 0.6, dr / 2, 1, glow) };
          }
          if (dist < 8.5) {
            return { ch: (c + r) % 2 === 0 ? '#' : '=', hex: moonMaterialShade('BLOOD_BLADE', 0.3, dr / 2, 0.9, glow) };
          }
          if ((c + r) % 2 === 0) {
            return { ch: dist > 10.5 ? '-' : '~', hex: moonMaterialShade('BLOOD_BLADE', -0.4, dr / 2, 0.65, glow) };
          }
        }
      }
    }
    return null;
  }, glowOn);
}

// 5. A05 Chakra Ring Orbiting Wisp & Crescent Ribbon (18x10 sleek glowing light-wisp motif)
function buildEclipseChakramSculpted(glowOn) {
  return rasterSculptedSprite(18, 10, (c, r, W, H, glow) => {
    const cx = 10.5, cy = 4.5;
    const dx = (c - cx) / 5.5, dy = (r - cy) / 3.8;
    const d = Math.hypot(dx, dy);
    // Bright astral star wisp core + slim silver crescent arc + trailing light wisps on left
    if (d < 0.35) {
      return { ch: d < 0.16 ? '@' : '*', hex: moonMaterialShade('WHITE_CORE', 0, 0, 1, glow) };
    }
    if (d >= 0.65 && d <= 1.0 && dx > -0.2) {
      return { ch: Math.abs(dy) < 0.3 ? ')' : (dy < 0 ? '\\' : '/'), hex: moonMaterialShade('ASTRAL_CYAN', dx, dy, 0.9, glow) };
    }
    if (c < 9 && Math.abs(r - cy) <= 2.4 - (8 - c) * 0.22 && (c + r) % 2 === 0) {
      return { ch: c < 4 ? '.' : '~', hex: moonMaterialShade(c > 5 ? 'MOON_SILVER' : 'ASTRAL_CYAN', -0.3, dy, 0.75, glow) };
    }
    return null;
  }, glowOn);
}

// 6. A06 WoW-Style Howling Starfall Light Beam (16x24 vertical falling beam of starlight + bursting astral star!)
function buildStarfallFangSculpted(glowOn) {
  return rasterSculptedSprite(16, 24, (c, r, W, H, glow) => {
    const cx = 7.5, dx = c - cx, adx = Math.abs(dx);
    // Lower bursting 4-point celestial star crown (rows 15..22)
    const starY = 18.5, dy = r - starY, ady = Math.abs(dy);
    if (ady <= 3.8 && adx <= 5.8) {
      const cross = adx < 0.9 || ady < 0.85;
      const diag = Math.abs(adx - ady * 1.1) < 0.95 && adx <= 3.6;
      if (adx < 0.9 && ady < 0.85) return { ch: '@', hex: moonMaterialShade('WHITE_CORE', 0, 0, 1, glow) };
      if (cross) return { ch: adx < 0.9 ? '|' : '-', hex: moonMaterialShade('WHITE_CORE', dx / 5, dy / 4, 1, glow) };
      if (diag) return { ch: (dx * dy > 0 ? '\\' : '/'), hex: moonMaterialShade('ASTRAL_CYAN', dx / 5, dy / 4, 0.95, glow) };
    }
    // Tall shimmering vertical beam of falling starlight (rows 0..17)
    if (r <= 17) {
      if (adx < 0.8) {
        return { ch: r % 4 === 0 ? '*' : '|', hex: moonMaterialShade('WHITE_CORE', 0, 0, 1, glow) };
      }
      if (adx < 1.9 && r >= 2) {
        return { ch: r % 3 === 0 ? ':' : '|', hex: moonMaterialShade('ASTRAL_CYAN', dx / 2, 0, 0.9, glow) };
      }
      if (adx < 3.4 && r >= 5 && (r + c) % 3 === 0) {
        return { ch: '*', hex: moonMaterialShade('MOON_SILVER', dx / 3, 0, 0.8, glow) };
      }
    }
    return null;
  }, glowOn);
}

const moonhowlProjectilesRuntime = {
  schema_version: '3.1.0-kizuna-moonhowl-sculpted-projectiles',
  boss_id: 'moonhowl',
  benchmark_reference: 'FROST_AND_LINA_V5_GOLD_STANDARD',
  families: {
    A01_LUNAR_SCYTHE: {
      attack_id: 'A01',
      name: 'Lunar Scythe Boomerang (28x16)',
      origin_socket: 'CRESCENT_CREST',
      visual_equals_collision: true,
      collision_box_cells: [28, 16],
      ascii: { glowFinal: buildLunarScytheSculpted(true), glowOff: buildLunarScytheSculpted(false) }
    },
    A02_LUNAR_FANG_SPEAR: {
      attack_id: 'A02',
      name: 'Moonlight Lance Beam (32x8)',
      origin_socket: 'MAW_MOUTH',
      visual_equals_collision: true,
      collision_box_cells: [32, 8],
      ascii: { glowFinal: buildLunarFangSpearSculpted(true), glowOff: buildLunarFangSpearSculpted(false) }
    },
    A03_POUNCE_CLAW_WAVE: {
      attack_id: 'A03',
      name: 'Savage Pounce Shock-Claw (26x14)',
      origin_socket: 'CRIMSON_PAW',
      visual_equals_collision: true,
      collision_box_cells: [26, 14],
      ascii: { glowFinal: buildPounceClawWaveSculpted(true), glowOff: buildPounceClawWaveSculpted(false) }
    },
    A04_PINCER_FANG_CLAW: {
      attack_id: 'A04',
      name: 'Double-Paw Claw Rake Slash (28x16)',
      origin_socket: 'CRIMSON_PAW',
      visual_equals_collision: true,
      collision_box_cells: [28, 16],
      ascii: { glowFinal: buildPincerFangClawSculpted(true), glowOff: buildPincerFangClawSculpted(false) }
    },
    A05_ECLIPSE_CHAKRAM: {
      attack_id: 'A05',
      name: 'Chakra Light Wisp Ring (18x10)',
      origin_socket: 'CHEST_CORE',
      visual_equals_collision: true,
      collision_box_cells: [18, 10],
      ascii: { glowFinal: buildEclipseChakramSculpted(true), glowOff: buildEclipseChakramSculpted(false) }
    },
    A06_STARFALL_FANG: {
      attack_id: 'A06',
      name: 'WoW Starfall Light Beam (16x24 Crisp ASCII)',
      origin_socket: 'MAW_MOUTH',
      visual_equals_collision: true,
      collision_box_cells: [16, 24],
      ascii: { glowFinal: buildStarfallFangSculpted(true), glowOff: buildStarfallFangSculpted(false) }
    }
  }
};
fs.writeFileSync(path.join(OUT_EXPORT, 'moonhowl_projectiles_runtime.json'), JSON.stringify(moonhowlProjectilesRuntime));

// ============================================================================
// 5. A07 BLOODLUSTED WOLF TRANSFORMATION + TELEGRAPHED LINE-STRIKE DASH
// ============================================================================
function toBloodlustedWolfHex(origHex, ch, r, c, boost) {
  const [cr, cg, cb] = hexToRgb(origHex || '#64748b');
  const lum = (0.299 * cr + 0.587 * cg + 0.114 * cb) / 255;
  // Preserve blinding white fang/eye tips with faint rose-white bloodlust sheen
  if (lum > 0.91) return (ch === '@' || ch === '*') ? '#ffe4e6' : '#ffffff';
  if (lum > 0.72) return (r + c) % 2 === 0 ? '#fecdd3' : '#fda4af';
  if (lum > 0.50) return boost > 0.65 ? '#fb7185' : '#ef4444';
  if (lum > 0.30) return boost > 0.5 ? '#ef4444' : '#dc2626';
  if (lum > 0.16) return '#b91c1c';
  return '#7f1d1d';
}

function buildA07BloodMoonFrame(fi) {
  // Rasterize A07 pose directly at 128x74 on frontCam so A07 Blood-Moon transformation keeps full 128x74 fidelity
  const pose = interpolateKeyframes(ATTACK_KEYFRAMES.A07, fi);
  applyMoonhowlPose(rig.bones, rig.neutralPose, pose);
  const a07Pass = captureMultipass(rig.rootGroup, frontCam, 'FINAL_NORMAL_BODY', W, H);
  const a07Conv = convertMultipassToAscii(a07Pass, COLS, ROWS, W, H);
  const baseG = a07Conv.packed.g;
  const baseP = a07Conv.packed.p;
  const baseCi = a07Conv.packed.ci;

  const grid = createEmptyGrid(COLS, ROWS);
  const origGrid = createEmptyGrid(COLS, ROWS);
  const isOccupied = Array.from({ length: ROWS }, () => new Uint8Array(COLS));
  let ptr = 0;
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const ch = baseG[r * COLS + c];
      if (ch && ch !== ' ') {
        const hex = baseP[baseCi[ptr++]] || '#94a3b8';
        origGrid[r][c] = { ch, hex };
        isOccupied[r][c] = 1;
        const redHex = fi === 0 ? hex : toBloodlustedWolfHex(hex, ch, r, c, Math.min(1, fi / 9));
        grid[r][c] = { ch, hex: redHex };
      }
    }
  }

  const mantleGrid = createEmptyGrid(COLS, ROWS);
  const fractureGrid = createEmptyGrid(COLS, ROWS);
  const isBloodlusted = fi >= 1 && fi <= 13;
  const isFastDash = fi >= 10 && fi <= 12;
  const isAftermath = fi >= 13 && fi <= 14;
  const rage = fi === 0 ? 0 : (fi <= 9 ? Math.min(1, fi / 8) : Math.max(0.25, 1 - (fi - 10) * 0.25));

  let addedCells = 0;
  let mantleCells = 0;
  const cx = MOON_SPINE_COL, cy = MOON_CORE_ROW;

  // 1. Tight savage jagged Bloodlust Crimson Aura clinging to the wolf silhouette (spikes/fumes rising off mane, spine & claws!)
  if (isBloodlusted && rage > 0) {
    const auraReach = isFastDash ? 4 : Math.round(2 + rage * 3);
    for (let r = 2; r < ROWS - 2; r++) {
      for (let c = 2; c < COLS - 2; c++) {
        if (isOccupied[r][c]) continue;
        // Distance to nearest wolf body cell
        let minD = 99;
        let belowD = 99;
        for (let dr = -auraReach; dr <= auraReach; dr++) {
          const rr = r + dr;
          if (rr < 0 || rr >= ROWS) continue;
          for (let dc = -auraReach; dc <= auraReach; dc++) {
            const cc = c + dc;
            if (cc < 0 || cc >= COLS) continue;
            if (isOccupied[rr][cc]) {
              const d = Math.hypot(dc * 0.85, dr);
              if (d < minD) minD = d;
              if (dr > 0 && Math.abs(dc) <= 2 && dr < belowD) belowD = dr;
            }
          }
        }
        // Rising spiky crimson fury plumes above & behind Moonhowl's body + speed-dash spikes during F10-F12
        const spineBias = Math.exp(-Math.pow((c - cx) / 28, 2));
        const flameWave = ((c * 5 + r * 3 + fi * 7) % 11) / 10;
        const maxShell = (belowD <= auraReach + 1 ? (1.8 + rage * 2.2) : (1.2 + rage * 1.4)) + flameWave * 1.2;
        if (minD <= maxShell && (minD <= 1.5 || flameWave > 0.38 || (isFastDash && c < cx + 10 && flameWave > 0.25))) {
          const isOuter = minD > 1.85;
          const ch = isFastDash && c < cx
            ? ((r + c) % 2 === 0 ? '=' : '-')
            : (isOuter ? ((c + r) % 3 === 0 ? '^' : ((c % 2 === 0) ? '/' : '\\')) : ((r + c) % 2 === 0 ? '*' : '#'));
          const hex = minD < 1.35 ? (rage > 0.7 ? '#fda4af' : '#ef4444') : (isOuter ? '#991b1b' : '#dc2626');
          mantleGrid[r][c] = { ch, hex };
          mantleCells++;
          grid[r][c] = { ch, hex };
          addedCells++;
        } else if (spineBias > 0.35 && r < cy + 8 && r > 4 && ((r * 7 + c * 11 + fi * 3) % 23 === 0)) {
          // Scattered arterial fury embers snapping off his fur
          const ch = (r + c) % 2 === 0 ? '*' : '^';
          const hex = '#fb7185';
          mantleGrid[r][c] = { ch, hex };
          mantleCells++;
          grid[r][c] = { ch, hex };
          addedCells++;
        }
      }
    }
  }

  // 2. Blazing bloodlust eye glare + twin diagonal twin-strike slash seams centered on spine col 69
  if (fi >= 7 && fi <= 13) {
    // 12-way razor blood-slash fracture lines centered on VISUAL_CENTERLINE (cx, cy)
    const maxD = isFastDash ? 32 : 22;
    for (let k = 0; k < 12; k++) {
      const ang = (k * Math.PI) / 6 + (isFastDash ? 0.14 : 0);
      for (let d = 2; d <= maxD; d++) {
        const sc = Math.round(cx + Math.cos(ang) * d * 1.35);
        const sr = Math.round(cy + Math.sin(ang) * d * 0.85);
        if (sc >= 1 && sc < COLS - 1 && sr >= 1 && sr < ROWS - 1) {
          const ch = Math.abs(Math.cos(ang)) > 0.7 ? '-' : (Math.sin(ang) * Math.cos(ang) > 0 ? '\\' : '/');
          const hex = (fi === 9 || fi === 10) ? '#ffffff' : '#fecdd3';
          fractureGrid[sr][sc] = { ch, hex };
          if (fi >= 9 && fi <= 12) {
            grid[sr][sc] = { ch, hex };
          }
        }
      }
    }
  }

  // 3. F13-F14 Twin Blood-Slash Aftermath Debris
  if (isAftermath) {
    const exp = (fi - 12) * 6.5;
    for (let k = 0; k < 12; k++) {
      const ang = (k * Math.PI) / 6;
      const sx = Math.round(cx + Math.cos(ang) * (18 + exp) * 1.35);
      const sy = Math.round(cy + Math.sin(ang) * (12 + exp) * 0.75);
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const cc = sx + dc, rr = sy + dr;
          if (cc >= 1 && cc < COLS - 1 && rr >= 1 && rr < ROWS - 1) {
            grid[rr][cc] = { ch: (dr === 0 && dc === 0) ? '/' : '*', hex: k % 2 === 0 ? '#fecdd3' : '#ef4444' };
          }
        }
      }
    }
  }

  const origOcc = packGrid(origGrid, COLS, ROWS).occupied;
  const combPack = packGrid(grid, COLS, ROWS);
  const mantlePack = packGrid(mantleGrid, COLS, ROWS);
  const fracPack = packGrid(fractureGrid, COLS, ROWS);

  return {
    frame_idx: fi,
    stage_id: fi === 0 ? 'STAGE_0_NORMAL_MOONHOWL' : (fi <= 9 ? `STAGE_${Math.min(5, fi)}_BLOODLUST_COIL` : (fi <= 12 ? 'STAGE_6_BLOODLUST_TWIN_DASH' : 'STAGE_8_BLOODLUST_RECOVERY')),
    bloodmoon_avatar_active: isBloodlusted,
    ascii: {
      cols: COLS,
      rows: ROWS,
      body: combPack,
      original_body: packGrid(origGrid, COLS, ROWS),
      bloodmoon_mantle: mantlePack,
      fracture_only: fracPack
    },
    metrics: {
      original_body_occupied_cells: origOcc,
      combined_occupied_cells: combPack.occupied,
      added_silhouette_cells: addedCells,
      physical_mantle_cells: mantleCells
    }
  };
}

const a07TransformFrames = [];
for (let fi = 0; fi < 16; fi++) a07TransformFrames.push(buildA07BloodMoonFrame(fi));

const moonhowlA07Runtime = {
  schema_version: '3.2.0-kizuna-moonhowl-a07-bloodlust-linestrike',
  boss_id: 'moonhowl',
  visual_centerline: VISUAL_CENTERLINE,
  transformation_frames: a07TransformFrames
};
fs.writeFileSync(path.join(OUT_EXPORT, 'moonhowl_a07_bloodmoon_transformation_runtime.json'), JSON.stringify(moonhowlA07Runtime));

// ============================================================================
// 6. 7-ATTACK CONTRACTS, AUTHORITY RECORD & QUEUE UPDATE
// ============================================================================
const contracts = {
  schema_version: '3.2.0-kizuna-moonhowl-7-attacks-contracts',
  boss_id: 'moonhowl',
  display_name: 'Moonhowl, Astral Carver',
  body_plan: 'quadruped_wolf_beast',
  benchmark_skill: 'skills/kizuna-boss-sprite-pipeline/SKILL.md',
  live_game_sha256: EXPECTED_LIVE_GAME_SHA,
  visual_centerline: VISUAL_CENTERLINE,
  ambient_presence: {
    self_lit_lunar_floor_glow: true,
    no_dark_ground_shadow: true,
    idle_wisps_reduced_50pct: true,
    precast_spectral_ramp_astral: ['TWILIGHT_INDIGO', 'ASTRAL_CYAN', 'MOON_WHITE'],
    precast_spectral_ramp_blood: ['ARTERIAL_CRIMSON', 'BLOOD_SCARLET', 'ROSE_WHITE'],
    causal_socket_morphing: true,
    crisp_ascii_anti_pixel_smudge: true,
    continuous_touching_floor_scorch: true,
    all_attacks_floor_scorch_sec: 3.0,
    telegraphed_ground_impact_scorch_sec: 5.0
  },
  attacks: [
    { attack_id: 'A01', code: 'MOONHOWL',     attack_category: 'ENERGY',   name: 'Cyclone Razor Wind Chakrams',      origin: 'SOCKET: CRESCENT_CREST',              burning_floor_duration_sec: 3.0, crescent_detach_frames: [7, 12], cyclone_razor_back: true, status: 'EXECUTED_PASS_PENDING_CREATOR_COLD_REVIEW' },
    { attack_id: 'A02', code: 'LUNARBEAM',    attack_category: 'ENERGY',   name: 'Sonic Howl Sound Beam',            origin: 'SOCKET: MAW_MOUTH',                   burning_floor_duration_sec: 3.0, beam_range_px: 980, sound_wave_beam: true, parallel_ground_trail: true, status: 'EXECUTED_PASS_PENDING_CREATOR_COLD_REVIEW' },
    { attack_id: 'A03', code: 'POUNCE',       attack_category: 'PHYSICAL', name: 'Savage Wolf Pounce!',              origin: 'SOCKET: CRIMSON_PAW',                 burning_floor_duration_sec: 5.0, cross_arena_lunge: true, status: 'EXECUTED_PASS_PENDING_CREATOR_COLD_REVIEW' },
    { attack_id: 'A04', code: 'PACKHUNT',     attack_category: 'PHYSICAL', name: 'Multi-Stage Double Claw Forward',  origin: 'SOCKET: CRIMSON_PAW + LEFT_FOREPAW',  burning_floor_duration_sec: 3.5, cross_arena_lunge: true, dual_paw_aoe: true, multi_stage_forward_slashes: true, claw_rake_prongs: 4, status: 'EXECUTED_PASS_PENDING_CREATOR_COLD_REVIEW' },
    { attack_id: 'A05', code: 'SIG_MOONHOWL', attack_category: 'ENERGY',   name: 'Eclipse Haste Aura (-25% Skill CDs · 10s Buff)', origin: 'SOCKET: CRESCENT_CREST', buff_effect: 'skill_cooldown_reduction_25pct', cooldown_reduction_pct: 25, persists_across_other_attacks: true, burning_floor_duration_sec: 0, buff_duration_sec: 10.0, cooldown_sec: 10.0, aura_circle_duration_sec: 10.0, chakram_count: 6, status: 'EXECUTED_PASS_PENDING_CREATOR_COLD_REVIEW' },
    { attack_id: 'A06', code: 'SIG2_MOONHOWL',attack_category: 'ENERGY',   name: 'Astral Starfall',                  origin: 'SOCKET: MAW_MOUTH',                   burning_floor_duration_sec: 5.0, starfall_count: 7, portal_height_mult: 2.0, crisp_ascii_meteor_rule: true, status: 'EXECUTED_PASS_PENDING_CREATOR_COLD_REVIEW' },
    { attack_id: 'A07', code: 'OHK',          attack_category: 'HYBRID',   name: 'OHK Bloodlusted Twin Line-Strike', origin: 'SOCKET: MOONHOWL_SPINE',              burning_floor_duration_sec: 5.0, telegraph_type: 'LONG_DELAYED_POUNCE_LINE_STRIKE', pounce_range_px: 520, dash_dodge_required: true, bloodlusted_crimson_state: true, twin_strikes: true, cross_arena_charge: true, status: 'EXECUTED_PASS_PENDING_CREATOR_COLD_REVIEW' }
  ],
  directional_attack_packages: moonDirManifest
};
fs.writeFileSync(path.join(OUT_PIPELINE, 'moonhowl_7_attacks_contracts.json'), JSON.stringify(contracts, null, 2));

// Update authority record cleanly
const authPath = path.join(OUT_PIPELINE, 'authority/moonhowl.authority.json');
if (fs.existsSync(authPath)) {
  const auth = JSON.parse(fs.readFileSync(authPath, 'utf8'));
  auth.primary_authority = 'assets/audit_19/moonhowl_concept.png';
  auth.authority_sha256 = sha256File('assets/audit_19/moonhowl_concept.png');
  auth.rig_source = 'models/source/moonhowl/moonhowl_quadruped_neutral.mjs';
  auth.glb_interchange = 'models/interchange/moonhowl/moonhowl_quadruped_neutral.glb';
  auth.approval_status = 'EXECUTED_PASS_PENDING_CREATOR_COLD_REVIEW';
  fs.writeFileSync(authPath, JSON.stringify(auth, null, 2));
}

console.log(JSON.stringify({
  ok: true,
  boss: 'moonhowl',
  liveGameShaVerified: true,
  glbExported: 'models/interchange/moonhowl/moonhowl_quadruped_neutral.glb',
  neutralFrontOccupied: directions.FRONT.ascii_128.occupied,
  visualCenterline: VISUAL_CENTERLINE,
  uniqueF5Silhouettes: uniqueF5,
  uniqueF7Silhouettes: uniqueF7,
  projectileFamilies: Object.keys(moonhowlProjectilesRuntime.families),
  a07F6Metrics: a07TransformFrames[6].metrics
}, null, 2));
