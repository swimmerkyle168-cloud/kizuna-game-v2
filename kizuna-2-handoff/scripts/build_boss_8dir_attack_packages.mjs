#!/usr/bin/env node
/**
 * KIZUNA — FULL 2.5D 8-DIRECTION ANIMATED ATTACK PACKAGES FOR FROST & LINA REVERSE
 *
 * Generates native turned 16-frame animated attack packages (without altering
 * frozen Frost V4 or Lina V5 showcase calibration assets or KIZUNA_Complete_Edition.html):
 *   - models/export/frost_attack_dir_{S,SE,E,NE,N,NW,W,SW}.json
 *     (3D Frost rig rotated smoothly across all 8 headings under 16 deg 2.5D ortho camera)
 *   - models/export/lina_reverse_attack_dir_{SE,E,NE,N,NW,W,SW}.json
 *     (36-layer articulated Lina kinematics projected across all 7 turned 2.5D headings)
 */
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import {
  MATERIAL_REGISTRY,
  SEMANTIC_REGISTRY,
  createOrthographicCameraFromSpec,
  sampleNeutralSockets
} from '../models/source/frost/frost_ice_maiden_neutral.mjs';
import {
  createAnimatableFrostRig,
  applyFrostAttackPose,
  resetRigToNeutral
} from '../models/source/frost/frost_3d_animator.mjs';

const ROOT = process.cwd();
const OUT_EXPORT = path.join(ROOT, 'models/export');
fs.mkdirSync(OUT_EXPORT, { recursive: true });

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
    const hex = (cArr[i] || '#93c5fd').toLowerCase();
    let pi = pMap.get(hex);
    if (pi === undefined) {
      pi = p.length;
      pMap.set(hex, pi);
      p.push(hex);
    }
    ci.push(pi);
  }
  return { g: gStr, p, ci, occupied };
}

/* ============================================================================
 * PART 1: FROST WARDEN — FULL 3D 8-DIRECTION 16-FRAME ATTACK PACKAGES
 *   Frost model front faces +Z in local space; rotating rig.rootGroup.rotation.y
 *   faces her cleanly toward each screen compass direction:
 *     S: 0, SE: +45°, E: +90°, NE: +135°, N: 180°, NW: -135°, W: -90°, SW: -45°
 * ============================================================================ */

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

function collectFrostTriangles(rootObj) {
  rootObj.updateMatrixWorld(true);
  const tris = [];
  const v0 = new THREE.Vector3(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3();
  const e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), n = new THREE.Vector3();
  rootObj.traverse((obj) => {
    if (!obj.isMesh || !obj.geometry) return;
    const ud = obj.userData || {};
    const pos = obj.geometry.attributes.position;
    if (!pos) return;
    const mSpec = MATERIAL_REGISTRY[ud.materialId] || MATERIAL_REGISTRY.cloth_primary;
    const sSpec = SEMANTIC_REGISTRY[ud.semanticId] || SEMANTIC_REGISTRY.bodice;
    const baseRgb = hexToRgb(ud.baseColorHex || mSpec.baseHex);
    const shadowRgb = hexToRgb(ud.shadowColorHex || mSpec.shadowHex);
    const hiRgb = hexToRgb(ud.hiColorHex || mSpec.hiHex);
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
        baseRgb, shadowRgb, hiRgb, matNum, semNum
      });
    }
  });
  return tris;
}

function rasterizeFrostToAscii(rootObj, camera, W, H, cols, rows) {
  const tris = collectFrostTriangles(rootObj);
  const N = W * H;
  const baseColor = Buffer.alloc(N * 3);
  const alphaBuf = new Uint8Array(N);
  const matNumGrid = new Uint8Array(N);
  const semNumGrid = new Uint8Array(N);
  const normalX = new Float32Array(N);
  const normalY = new Float32Array(N);
  const zbuf = new Float32Array(N);
  zbuf.fill(Infinity);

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
          alphaBuf[pIdx] = 255;
          matNumGrid[pIdx] = t.matNum;
          semNumGrid[pIdx] = t.semNum;
          normalX[pIdx] = cnx;
          normalY[pIdx] = cny;
        }
      }
    }
  }

  const cw = W / cols;
  const ch = H / rows;
  const bodyGlyphs = new Array(cols * rows).fill(' ');
  const bodyColors = new Array(cols * rows).fill('');
  let minRow = rows - 1, maxRow = 0;

  for (let r = 0; r < rows; r++) {
    const py0 = Math.floor(r * ch), py1 = Math.min(H, Math.ceil((r + 1) * ch));
    for (let c = 0; c < cols; c++) {
      const px0 = Math.floor(c * cw), px1 = Math.min(W, Math.ceil((c + 1) * cw));
      const idx = r * cols + c;
      let alphaHits = 0, totalPx = 0, sumR = 0, sumG = 0, sumB = 0, sumNx = 0, sumNy = 0;
      const matCounts = {}, semCounts = {};
      for (let py = py0; py < py1; py++) {
        for (let px = px0; px < px1; px++) {
          totalPx++;
          const pi = py * W + px;
          const o = pi * 3;
          if (alphaBuf[pi]) {
            alphaHits++;
            sumR += baseColor[o]; sumG += baseColor[o + 1]; sumB += baseColor[o + 2];
            sumNx += normalX[pi]; sumNy += normalY[pi];
            matCounts[matNumGrid[pi]] = (matCounts[matNumGrid[pi]] || 0) + 1;
            semCounts[semNumGrid[pi]] = (semCounts[semNumGrid[pi]] || 0) + 1;
          }
        }
      }
      const cov = alphaHits / Math.max(1, totalPx);
      if (cov >= 0.24) {
        if (r < minRow) minRow = r;
        if (r > maxRow) maxRow = r;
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
        if (domMat === 3) glyph = 'o';
        if (domMat === 14) glyph = '*';
        if (domSem === 20) glyph = '/';
        if (domSem === 21) glyph = '\\';
        if (domSem === 26) glyph = '=';

        bodyGlyphs[idx] = glyph;
        bodyColors[idx] = rgbToHex(avgR, avgG, avgB);
      }
    }
  }
  return {
    packed: packAsciiLayer(bodyGlyphs.join(''), bodyColors),
    bounds: { minRow, maxRow }
  };
}

const FROST_YAWS_8DIR = {
  S:  0.0,
  SE: Math.PI * 0.25,
  E:  Math.PI * 0.50,
  NE: Math.PI * 0.75,
  N:  Math.PI,
  NW: -Math.PI * 0.75,
  W:  -Math.PI * 0.50,
  SW: -Math.PI * 0.25
};

const F_W = 432, F_H = 360, F_COLS = 108, F_ROWS = 60;
const frostCam = createOrthographicCameraFromSpec(
  { target: [0.0, 1.18, 0.0], halfHeight: 1.56, azimuth_deg: 0, elevation_deg: 16 },
  F_W / F_H
);
const frostRig = createAnimatableFrostRig();
const frostDirResults = {};

for (const [dirCode, yaw] of Object.entries(FROST_YAWS_8DIR)) {
  const cycles = {};
  for (const atkId of ['A01', 'A02', 'A03', 'A04', 'A05', 'A06', 'A07']) {
    const frames = [];
    for (let fi = 0; fi < 16; fi++) {
      applyFrostAttackPose(frostRig, atkId, fi);
      frostRig.rootGroup.rotation.y = yaw;
      frostRig.rootGroup.updateMatrixWorld(true);
      const asc = rasterizeFrostToAscii(frostRig.rootGroup, frostCam, F_W, F_H, F_COLS, F_ROWS);
      const rawSock = sampleNeutralSockets(frostRig, frostCam, F_W, F_H);
      const clampPx = (p) => [
        Math.max(4, Math.min(F_W - 4, Math.round(p[0]))),
        Math.max(4, Math.min(F_H - 4, Math.round(p[1])))
      ];
      const tipPx = clampPx(rawSock.STAFF_TIP.pixel);
      const cryPx = clampPx(rawSock.staff_crystal_core.pixel);
      const corePx = clampPx(rawSock.chest_core.pixel);
      const gndPx = clampPx(rawSock.ground_anchor.pixel);
      const stage = fi <= 6 ? 'TELEGRAPH' : (fi <= 11 ? 'ACTIVE' : 'RECOVERY');
      frames.push({
        frame_idx: fi,
        stage,
        ascii: { cols: F_COLS, rows: F_ROWS, body: { g: asc.packed.g, p: asc.packed.p, ci: asc.packed.ci } },
        sockets: {
          STAFF_TIP: { pixel: tipPx },
          STAFF_CRYSTAL: { pixel: cryPx },
          staff_crystal_core: { pixel: cryPx },
          chest_core: { pixel: corePx },
          ground_anchor: { pixel: gndPx }
        },
        bounds: asc.bounds
      });
    }
    cycles[atkId] = frames;
  }
  const f0Core = cycles.A01[0].sockets.chest_core.pixel;
  const f0Gnd = cycles.A01[0].sockets.ground_anchor.pixel;
  const spineCol = Math.round(f0Gnd[0] / (F_W / F_COLS));
  const coreRow = Math.round(f0Core[1] / (F_H / F_ROWS));
  const feetRow = Math.round(f0Gnd[1] / (F_H / F_ROWS));
  const dirVcl = {
    spine_col: spineCol,
    core_row: coreRow,
    feet_row: feetRow,
    cols: F_COLS,
    rows: F_ROWS,
    norm_x: Number((spineCol / F_COLS).toFixed(6)),
    norm_core_y: Number((coreRow / F_ROWS).toFixed(6)),
    norm_feet_y: Number((feetRow / F_ROWS).toFixed(6))
  };
  const outName = `frost_attack_dir_${dirCode}.json`;
  fs.writeFileSync(path.join(OUT_EXPORT, outName), JSON.stringify({
    schema_version: '1.0.0-kizuna-frost-attack-dir',
    boss_id: 'frost',
    direction: dirCode,
    yaw_rad: Number(yaw.toFixed(4)),
    atk_render_size: [F_W, F_H],
    visual_centerline: dirVcl,
    attack_body_cycles: cycles
  }));
  frostDirResults[dirCode] = { outName, f5Occ: cycles.A01[5].ascii.body.ci.length };
}
resetRigToNeutral(frostRig);

/* ============================================================================
 * PART 2: LINA REVERSE — 2.5D 8-DIRECTION 16-FRAME ATTACK PACKAGES
 *   Uses Lina's 36-layer disassembled kinematics + rearView/squeezeX/flipX
 *   across SE, E, NE, N, NW, W, SW (preserving S frozen V5 calibration!).
 * ============================================================================ */

const dis = JSON.parse(fs.readFileSync(path.join(ROOT, 'models/source/lina/lina_disassembly_runtime.json'), 'utf8'));
const cleanConcept = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/assets/aistudio/lina_clean_concept.json'), 'utf8'));
const L_W = dis.w || 128;
const L_H = dis.h || 74;
const J = dis.joints;
const SOCKETS = dis.sockets;
const LAYER_NAMES = dis.layerNames;
const LAYER_ORDER = dis.layerOrder;
const LINA_SPINE_COL = 65;
const LINA_CORE_ROW = 31;
const LINA_FEET_ROW = 69;

const layerCells = {};
for (const ln of LAYER_NAMES) layerCells[ln] = [];
const occupiedMap = new Map();

for (const c of dis.cells) {
  const [x, y, ch, hex, layerIdx, depth, refLight] = c;
  const layer = LAYER_NAMES[layerIdx] || 'LINA_TORSO';
  const cIdx = y * L_W + x;
  const cleanCh = cleanConcept.g[cIdx];
  const cleanHex = cleanConcept.c[cIdx];
  const finalCh = cleanCh && cleanCh !== ' ' ? cleanCh : ch;
  const finalHex = cleanHex && cleanCh && cleanCh !== ' ' ? cleanHex : hex;
  const cellObj = { x, y, ch: finalCh, hex: finalHex, layer, depth, refLight: Boolean(refLight) };
  layerCells[layer].push(cellObj);
  occupiedMap.set(`${x},${y}`, cellObj);
}
const isFireLayer = (l) => l.startsWith('LINA_FIRE_');
const isSwordLayer = (l) => l.startsWith('LINA_SWORD_');
const isDressLayer = (l) => l.startsWith('LINA_DRESS_');
const isRearFireLayer = (l) => l.startsWith('LINA_FIRE_REAR_');
const isFrontFireLayer = (l) => l.startsWith('LINA_FIRE_FRONT_');

function distSeg2D(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const l2 = dx * dx + dy * dy;
  if (l2 === 0) return Math.hypot(px - ax, py - ay);
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l2));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

function restoreCleanConceptInteriorCells8Dir() {
  const classifyMissingConceptCell = (x, y) => {
    if (Math.hypot((x - 63.5) / 4.2, (y - 13.5) / 4.2) <= 1.02) return 'LINA_BODY_HEAD';
    if (y >= 17 && y <= 20 && x >= 60 && x <= 67) return 'LINA_BODY_HEAD';
    if (y >= 5 && y <= 20 && x >= 52 && x <= 77) return 'LINA_HAIR_FRONT';
    if (y >= 8 && y <= 26 && x >= 29 && x <= 56) return 'LINA_HAIR_REAR';
    if (distSeg2D(x, y, 39.0, 34.5, 45.5, 41.5) <= 1.6) return 'LINA_SWORD_GRIP';
    if (distSeg2D(x, y, 41.5, 44.5, 50.0, 39.5) <= 1.7) return 'LINA_SWORD_GUARD';
    if (distSeg2D(x, y, 46.5, 43.0, 64.5, 58.5) <= 2.4) return (x >= 60 && y >= 54) ? 'LINA_SWORD_TIP' : 'LINA_SWORD_BLADE';
    if (distSeg2D(x, y, 52, 23, 48, 32) <= 3.0) return 'LINA_ARM_RIGHT_UPPER';
    if (distSeg2D(x, y, 48, 32, 46, 39) <= 2.7) return 'LINA_ARM_RIGHT_FOREARM';
    if (distSeg2D(x, y, 46, 39, 46, 42) <= 2.5) return 'LINA_HAND_RIGHT';
    if (distSeg2D(x, y, 75, 22, 81, 26) <= 2.8) return 'LINA_ARM_LEFT_UPPER';
    if (distSeg2D(x, y, 81, 26, 87, 25) <= 2.6) return 'LINA_ARM_LEFT_FOREARM';
    if (distSeg2D(x, y, 87, 24, 90, 22) <= 2.5) return 'LINA_HAND_LEFT';
    if (y >= 18 && y <= 25 && (x <= 57 || x >= 72) && x >= 47 && x <= 80) return 'LINA_TORSO';
    if (y >= 20 && y <= 30 && x >= 57 && x <= 74) return 'LINA_DRESS_BODICE';
    if (y >= 29 && y <= 34 && x >= 56 && x <= 75) return 'LINA_PELVIS';
    if (y >= 64 && y <= 69 && x >= 57 && x <= 65) return 'LINA_FOOT_RIGHT';
    if (y >= 64 && y <= 69 && x >= 66 && x <= 75) return 'LINA_FOOT_LEFT';
    if (y >= 45 && y <= 64 && distSeg2D(x, y, 61.5, 45.0, 61.2, 65.0) <= 2.6) return 'LINA_LEG_RIGHT';
    if (y >= 46 && y <= 64 && distSeg2D(x, y, 69.5, 46.0, 70.2, 65.0) <= 2.6) return 'LINA_LEG_LEFT';
    if (y >= 33 && y <= 48 && x >= 63 && x <= 72) return 'LINA_DRESS_CENTRE';
    if (y >= 34 && y <= 59 && x >= 72 && x <= 84) return y >= 56 ? 'LINA_DRESS_HEM' : 'LINA_DRESS_LEFT';
    if (y >= 36 && y <= 60 && x >= 36 && x <= 59) return y >= 57 ? 'LINA_DRESS_HEM' : 'LINA_DRESS_RIGHT';
    if (y >= 45 && y <= 60 && x >= 56 && x <= 73) return 'LINA_DRESS_REAR';
    return null;
  };

  for (let y = 0; y < L_H; y++) {
    for (let x = 0; x < L_W; x++) {
      const idx = y * L_W + x;
      const ch = cleanConcept.g[idx];
      if (!ch || ch === ' ') continue;
      const hex = cleanConcept.c[idx] || '#ef4444';
      const key = `${x},${y}`;
      const existing = occupiedMap.get(key);
      if (!existing) {
        const layer = classifyMissingConceptCell(x, y);
        if (layer) {
          const cellObj = { x, y, ch, hex, layer, depth: 5, refLight: false };
          layerCells[layer].push(cellObj);
          occupiedMap.set(key, cellObj);
        }
      } else if (isFrontFireLayer(existing.layer)) {
        const underLayer = classifyMissingConceptCell(x, y);
        if (underLayer && !isFireLayer(underLayer)) {
          const underHex = underLayer.startsWith('LINA_LEG') ? '#e59f6d' : '#dc2626';
          layerCells[underLayer].push({ x, y, ch, hex: underHex, layer: underLayer, depth: 5, refLight: true });
        }
      }
    }
  }
}

restoreCleanConceptInteriorCells8Dir();

function classifyLinaPartObject8Dir(cell) {
  const { x, y, layer } = cell;
  if (layer === 'LINA_HAIR_FRONT') {
    if (y <= 8) return 'LINA_HAIR_CROWN';
    return x < 64 ? 'LINA_HAIR_BANGS_R' : 'LINA_HAIR_BANGS_L';
  }
  if (layer === 'LINA_HAIR_REAR') {
    if (x >= 49) return 'LINA_HAIR_STREAM_ROOT';
    if (x >= 39) return 'LINA_HAIR_STREAM_MID';
    return 'LINA_HAIR_STREAM_TIP';
  }
  if (layer === 'LINA_BODY_HEAD') return y >= 17 ? 'LINA_NECK_COLLAR' : 'LINA_FACE_CORE';
  if (layer === 'LINA_TORSO') return x < 65 ? 'LINA_PAULDRON_R' : 'LINA_PAULDRON_L';
  if (layer === 'LINA_LEG_RIGHT') return y < 55 ? 'LINA_THIGH_R' : 'LINA_GREAVE_R';
  if (layer === 'LINA_LEG_LEFT') return y < 55 ? 'LINA_THIGH_L' : 'LINA_GREAVE_L';
  return layer;
}

const LINA_PART_3D_SPECS = {
  LINA_HAIR_STREAM_TIP:    { baseZ: -5.6, thickZ: 3.6 },
  LINA_HAIR_STREAM_MID:    { baseZ: -4.6, thickZ: 4.2 },
  LINA_HAIR_STREAM_ROOT:   { baseZ: -3.5, thickZ: 4.5 },
  LINA_DRESS_REAR:         { baseZ: -3.8, thickZ: 4.4 },
  LINA_DRESS_HEM:          { baseZ: -2.6, thickZ: 4.4 },
  LINA_DRESS_LEFT:         { baseZ: -1.8, thickZ: 4.6 },
  LINA_DRESS_RIGHT:        { baseZ: -1.6, thickZ: 4.6 },
  LINA_DRESS_TRIM:         { baseZ:  1.4, thickZ: 4.2 },
  LINA_DRESS_CENTRE:       { baseZ:  2.0, thickZ: 3.8 },
  LINA_DRESS_BODICE:       { baseZ:  1.8, thickZ: 5.8 },
  LINA_PELVIS:             { baseZ:  0.6, thickZ: 5.4 },
  LINA_PAULDRON_R:         { baseZ:  1.8, thickZ: 4.8 },
  LINA_PAULDRON_L:         { baseZ:  1.4, thickZ: 4.8 },
  LINA_THIGH_L:            { baseZ: -1.6, thickZ: 4.2 },
  LINA_GREAVE_L:           { baseZ: -1.8, thickZ: 4.0 },
  LINA_FOOT_LEFT:          { baseZ: -1.0, thickZ: 4.5 },
  LINA_THIGH_R:            { baseZ:  1.8, thickZ: 4.2 },
  LINA_GREAVE_R:           { baseZ:  2.2, thickZ: 4.0 },
  LINA_FOOT_RIGHT:         { baseZ:  3.2, thickZ: 4.6 },
  LINA_NECK_COLLAR:        { baseZ:  1.2, thickZ: 4.4 },
  LINA_FACE_CORE:          { baseZ:  2.2, thickZ: 5.0 },
  LINA_HAIR_CROWN:         { baseZ:  2.4, thickZ: 5.0 },
  LINA_HAIR_BANGS_R:       { baseZ:  3.1, thickZ: 4.0 },
  LINA_HAIR_BANGS_L:       { baseZ:  3.1, thickZ: 4.0 },
  LINA_ARM_LEFT_UPPER:     { baseZ: -0.8, thickZ: 4.0 },
  LINA_ARM_LEFT_FOREARM:   { baseZ:  1.2, thickZ: 3.8 },
  LINA_HAND_LEFT:          { baseZ:  2.8, thickZ: 3.5 },
  LINA_ARM_RIGHT_UPPER:    { baseZ:  2.2, thickZ: 4.1 },
  LINA_ARM_RIGHT_FOREARM:  { baseZ:  4.2, thickZ: 3.8 },
  LINA_HAND_RIGHT:         { baseZ:  5.8, thickZ: 3.5 },
  LINA_SWORD_GRIP:         { baseZ:  6.4, thickZ: 3.2 },
  LINA_SWORD_GUARD:        { baseZ:  7.0, thickZ: 3.4 },
  LINA_SWORD_BLADE:        { baseZ:  7.8, thickZ: 3.0 },
  LINA_SWORD_TIP:          { baseZ:  8.4, thickZ: 2.8 }
};

const linaMocapVoxels = [];
for (const layerName of LAYER_ORDER) {
  if (isFireLayer(layerName) || layerName === 'LINA_SHADOW' || layerName === 'LINA_GROUND_CONTACT') continue;
  const cells = layerCells[layerName] || [];
  if (!cells.length) continue;
  const rowSpans = new Map();
  let minY = L_H, maxY = 0;
  for (const c of cells) {
    c.partObj = classifyLinaPartObject8Dir(c);
    if (c.y < minY) minY = c.y;
    if (c.y > maxY) maxY = c.y;
    const sp = rowSpans.get(c.y);
    if (!sp) rowSpans.set(c.y, { minX: c.x, maxX: c.x });
    else {
      if (c.x < sp.minX) sp.minX = c.x;
      if (c.x > sp.maxX) sp.maxX = c.x;
    }
  }
  const midY = (minY + maxY) * 0.5;
  const halfH = Math.max(2.0, (maxY - minY) * 0.5);
  for (const c of cells) {
    const spec3D = LINA_PART_3D_SPECS[c.partObj] || { baseZ: 0.0, thickZ: 4.5 };
    const sp = rowSpans.get(c.y);
    const cx = (sp.minX + sp.maxX) * 0.5;
    const rx = Math.max(1.6, (sp.maxX - sp.minX) * 0.5 + 0.75);
    const u = Math.max(-0.98, Math.min(0.98, (c.x - cx) / rx));
    const v = Math.max(-0.98, Math.min(0.98, (c.y - midY) / halfH));
    const cyl = Math.sqrt(Math.max(0.06, 1.0 - u * u));
    const partThickZ = Math.max(spec3D.thickZ, Math.min(9.5, rx * 0.64));
    const dz = cyl * partThickZ;
    const nx0 = u * 0.84, ny0 = v * 0.28, nz0 = Math.sqrt(Math.max(0.08, 1.0 - nx0 * nx0 - ny0 * ny0));
    const [r0, g0, b0] = hexToRgb(c.hex || '#ef4444');
    linaMocapVoxels.push({
      x: c.x, y: c.y, z: spec3D.baseZ + dz,
      nx: nx0, ny: ny0, nz: nz0,
      ch: c.ch, r: r0, g: g0, b: b0,
      layer: layerName, partObj: c.partObj, isBack: false
    });
    const isFace = c.partObj === 'LINA_FACE_CORE';
    const backR = isFace ? 210 : Math.max(48, Math.round(r0 * 0.84));
    const backG = isFace ? 42  : Math.max(44, Math.round(g0 * 0.82));
    const backB = isFace ? 42  : Math.max(52, Math.round(b0 * 0.86));
    linaMocapVoxels.push({
      x: c.x, y: c.y, z: spec3D.baseZ - dz * 0.92,
      nx: nx0, ny: ny0, nz: -nz0,
      ch: isFace ? '#' : c.ch, r: backR, g: backG, b: backB,
      layer: layerName, partObj: c.partObj, isBack: true
    });
    if (partThickZ >= 3.0) {
      const sideSign = u >= 0 ? 1 : -1;
      for (const zFrac of [-0.78, -0.52, -0.26, 0.26, 0.52, 0.78]) {
        const sliceN = Math.sqrt(Math.max(0.05, 1.0 - zFrac * zFrac));
        linaMocapVoxels.push({
          x: c.x, y: c.y, z: spec3D.baseZ + dz * zFrac,
          nx: sideSign * sliceN * 0.88, ny: ny0 * 0.25, nz: zFrac * 0.55,
          ch: c.ch,
          r: Math.round((isFace && zFrac < 0 ? backR : r0) * (0.86 + 0.12 * zFrac)),
          g: Math.round((isFace && zFrac < 0 ? backG : g0) * (0.86 + 0.12 * zFrac)),
          b: Math.round((isFace && zFrac < 0 ? backB : b0) * (0.86 + 0.12 * zFrac)),
          layer: layerName, partObj: c.partObj, isBack: zFrac < 0
        });
      }
    }
  }
}

function rotPt3D(px, py, pz, cx, cy, cz, pitchX = 0, yawY = 0, rollZ = 0) {
  let x = px - cx, y = py - cy, z = pz - cz;
  if (rollZ) { const c = Math.cos(rollZ), s = Math.sin(rollZ); const nx = x * c - y * s, ny = x * s + y * c; x = nx; y = ny; }
  if (pitchX) { const c = Math.cos(pitchX), s = Math.sin(pitchX); const ny = y * c - z * s, nz = y * s + z * c; y = ny; z = nz; }
  if (yawY) { const c = Math.cos(yawY), s = Math.sin(yawY); const nx = x * c + z * s, nz = -x * s + z * c; x = nx; z = nz; }
  return [cx + x, cy + y, cz + z];
}
function rotVec3D(nx, ny, nz, pitchX = 0, yawY = 0, rollZ = 0) {
  let x = nx, y = ny, z = nz;
  if (rollZ) { const c = Math.cos(rollZ), s = Math.sin(rollZ); const rx = x * c - y * s, ry = x * s + y * c; x = rx; y = ry; }
  if (pitchX) { const c = Math.cos(pitchX), s = Math.sin(pitchX); const ry = y * c - z * s, rz = y * s + z * c; y = ry; z = rz; }
  if (yawY) { const c = Math.cos(yawY), s = Math.sin(yawY); const rx = x * c + z * s, rz = -x * s + z * c; x = rx; z = rz; }
  return [x, y, z];
}
function mirrorGlyph(ch) {
  const map = { '/': '\\', '\\': '/', '<': '>', '>': '<', '(': ')', ')': '(', '[': ']', ']': '[' };
  return map[ch] || ch;
}
function lerp(a, b, t) { return a + (b - a) * t; }
function interpolateKeyframes(keyframes, fi) {
  let k0 = keyframes[0], k1 = keyframes[keyframes.length - 1];
  for (let i = 0; i < keyframes.length - 1; i++) {
    if (fi >= keyframes[i].f && fi <= keyframes[i + 1].f) { k0 = keyframes[i]; k1 = keyframes[i + 1]; break; }
  }
  const t = Math.max(0, Math.min(1, (fi - k0.f) / Math.max(1, k1.f - k0.f)));
  const keys = ['pelvisDx', 'pelvisDy', 'torsoRot', 'headRot', 'armRRot', 'forearmRRot', 'swordExtraRot', 'armLRot', 'forearmLRot', 'legLShift', 'legRShift', 'dressLag', 'fireLag'];
  const out = {};
  for (const k of keys) out[k] = lerp(k0[k] || 0, k1[k] || 0, t);
  return out;
}

function transformLinaVoxel3D(px0, py0, pz0, layer, partObj, pose, nVec = null) {
  const dx = pose.pelvisDx || 0;
  const dy = pose.pelvisDy || 0;
  const latX = dx * 0.58;
  const pelX = J.pelvis.x + latX;
  const pelY = J.pelvis.y + dy;
  const pelZ = dx * 1.15;
  const torsoRollZ = (pose.torsoRot || 0) * 0.65;
  const torsoYawY = -(pose.torsoRot || 0) * 0.68 + ((pose.armRRot || 0) - (pose.armLRot || 0)) * 0.14;
  const torsoPitchX = -(pose.torsoRot || 0) * 0.58;
  const applyTorso3D = (px, py, pz) => rotPt3D(px + latX, py + dy, pz + pelZ, pelX, pelY, pelZ, torsoPitchX, torsoYawY, torsoRollZ);

  let outX, outY, outZ;
  let rPitch = torsoPitchX, rYaw = torsoYawY, rRoll = torsoRollZ;

  if (layer === 'LINA_FOOT_RIGHT' || layer === 'LINA_FOOT_LEFT') {
    const isR = layer === 'LINA_FOOT_RIGHT';
    const rawSh = isR ? (pose.legRShift || 0) : (pose.legLShift || 0);
    const shX = rawSh * 0.36;
    const dzFoot = rawSh * 0.65;
    outX = px0 + shX; outY = py0; outZ = pz0 + dzFoot;
    rPitch = 0; rYaw = 0; rRoll = 0;
  } else if (layer === 'LINA_LEG_RIGHT' || layer === 'LINA_LEG_LEFT') {
    const isR = layer === 'LINA_LEG_RIGHT';
    const t = Math.max(0, Math.min(1, (J.ankle_R.y - py0) / Math.max(1, J.ankle_R.y - J.pelvis.y)));
    const sh = isR ? (pose.legRShift || 0) : (pose.legLShift || 0);
    const kneeFactor = Math.max(0, 1.0 - Math.abs(py0 - 54.0) / 10.0);
    const kneeZ = Math.abs(sh) * 0.45 * kneeFactor;
    const strideZ = sh * 0.68 * (1 - t * 0.35) + pelZ * t;
    outX = px0 + latX * t + sh * (1 - t) * 0.42;
    outY = py0 + dy * t;
    outZ = pz0 + kneeZ + strideZ;
    rPitch = -kneeZ * 0.04 * (partObj.includes('THIGH') ? 1 : -1);
    rYaw = 0; rRoll = sh * 0.02;
  } else if (isDressLayer(layer) && layer !== 'LINA_DRESS_BODICE') {
    const baseLag = (pose.dressLag || 0) || (-torsoRollZ * 0.55 - dx * 0.03);
    let segMult = 1.0;
    if (partObj === 'LINA_DRESS_CENTRE') segMult = 0.75;
    else if (partObj === 'LINA_DRESS_LEFT' || partObj === 'LINA_DRESS_RIGHT') segMult = 1.15;
    else if (partObj === 'LINA_DRESS_HEM') segMult = 1.45;
    const dRoll = baseLag * segMult;
    const dPitch = torsoPitchX * 0.45 + dx * 0.045 * segMult;
    [outX, outY, outZ] = rotPt3D(px0 + latX, py0 + dy, pz0 + pelZ, pelX, pelY, pelZ, dPitch, torsoYawY * 0.6, dRoll);
    rPitch = dPitch; rYaw = torsoYawY * 0.6; rRoll = dRoll;
  } else if (layer === 'LINA_BODY_HEAD' || layer === 'LINA_HAIR_FRONT' || layer === 'LINA_HAIR_REAR') {
    const [tx, ty, tz] = applyTorso3D(px0, py0, pz0);
    const [nx, ny, nz] = applyTorso3D(J.neck.x, J.neck.y, 1.2);
    const whipBase = (pose.dressLag || 0) * 1.15 - torsoRollZ * 0.45 - dx * 0.025;
    let hairMult = 0.0;
    if (partObj === 'LINA_HAIR_CROWN') hairMult = 0.12;
    else if (partObj === 'LINA_HAIR_BANGS_R' || partObj === 'LINA_HAIR_BANGS_L') hairMult = 0.36;
    else if (partObj === 'LINA_HAIR_STREAM_ROOT') hairMult = 0.72;
    else if (partObj === 'LINA_HAIR_STREAM_MID') hairMult = 1.18;
    else if (partObj === 'LINA_HAIR_STREAM_TIP') hairMult = 1.68;
    const hRoll = (pose.headRot || 0) + whipBase * hairMult;
    const hYaw = -torsoYawY * 0.4 + (pose.headRot || 0) * 0.35 + whipBase * hairMult * 0.28;
    const hPitch = -torsoPitchX * 0.35 + dx * 0.03 * hairMult;
    [outX, outY, outZ] = rotPt3D(tx, ty, tz, nx, ny, nz, hPitch, hYaw, hRoll);
    rPitch += hPitch; rYaw += hYaw; rRoll += hRoll;
  } else if (layer === 'LINA_ARM_LEFT_UPPER' || layer === 'LINA_ARM_LEFT_FOREARM' || layer === 'LINA_HAND_LEFT' || layer === 'LINA_FIRE_ATTACHED_LEFT' || layer === 'LINA_FIRE_PARTICLES') {
    const [tx, ty, tz] = applyTorso3D(px0, py0, pz0);
    const [sx, sy, sz] = applyTorso3D(J.shoulder_L.x, J.shoulder_L.y, 1.0);
    const aRoll = pose.armLRot || 0, aPitch = -(pose.armLRot || 0) * 0.42 - dx * 0.035, aYaw = (pose.armLRot || 0) * 0.28;
    let [px, py, pz] = rotPt3D(tx, ty, tz, sx, sy, sz, aPitch, aYaw, aRoll);
    rPitch += aPitch; rYaw += aYaw; rRoll += aRoll;
    if (layer !== 'LINA_ARM_LEFT_UPPER' && pose.forearmLRot) {
      const [ex0, ey0, ez0] = applyTorso3D(J.elbow_L.x, J.elbow_L.y, 2.0);
      const [ex, ey, ez] = rotPt3D(ex0, ey0, ez0, sx, sy, sz, aPitch, aYaw, aRoll);
      const fRoll = pose.forearmLRot, fPitch = -pose.forearmLRot * 0.45;
      [px, py, pz] = rotPt3D(px, py, pz, ex, ey, ez, fPitch, 0, fRoll);
      rPitch += fPitch; rRoll += fRoll;
    }
    pz += dx * 0.42;
    outX = px; outY = py; outZ = pz;
  } else if (layer === 'LINA_ARM_RIGHT_UPPER' || layer === 'LINA_ARM_RIGHT_FOREARM' || layer === 'LINA_HAND_RIGHT' || isSwordLayer(layer) || layer === 'LINA_FIRE_ATTACHED_RIGHT') {
    const [tx, ty, tz] = applyTorso3D(px0, py0, pz0);
    const [sx, sy, sz] = applyTorso3D(J.shoulder_R.x, J.shoulder_R.y, 1.6);
    const aRoll = pose.armRRot || 0, aPitch = Math.sin(aRoll) * 0.40 - dx * 0.035, aYaw = Math.sin(aRoll) * 0.26;
    let [px, py, pz] = rotPt3D(tx, ty, tz, sx, sy, sz, aPitch, aYaw, aRoll);
    rPitch += aPitch; rYaw += aYaw; rRoll += aRoll;
    if (layer !== 'LINA_ARM_RIGHT_UPPER') {
      const [ex0, ey0, ez0] = applyTorso3D(J.elbow_R.x, J.elbow_R.y, 3.0);
      const [ex, ey, ez] = rotPt3D(ex0, ey0, ez0, sx, sy, sz, aPitch, aYaw, aRoll);
      const fRoll = pose.forearmRRot || 0, fPitch = (pose.forearmRRot || 0) * 0.42;
      [px, py, pz] = rotPt3D(px, py, pz, ex, ey, ez, fPitch, 0, fRoll);
      rPitch += fPitch; rRoll += fRoll;
      if (isSwordLayer(layer) || layer === 'LINA_FIRE_ATTACHED_RIGHT') {
        const [hx0, hy0, hz0] = applyTorso3D(J.hand_R.x, J.hand_R.y, 4.8);
        const [hx1, hy1, hz1] = rotPt3D(hx0, hy0, hz0, sx, sy, sz, aPitch, aYaw, aRoll);
        const [hx, hy, hz] = rotPt3D(hx1, hy1, hz1, ex, ey, ez, fPitch, 0, fRoll);
        const sRoll = pose.swordExtraRot || 0;
        [px, py, pz] = rotPt3D(px, py, pz, hx, hy, hz, sRoll * 0.32, 0, sRoll);
        rRoll += sRoll;
      }
      pz += dx * 0.45;
    }
    outX = px; outY = py; outZ = pz;
  } else {
    [outX, outY, outZ] = applyTorso3D(px0, py0, pz0);
  }

  if (!nVec) return [outX, outY, outZ];
  const [rnx, rny, rnz] = rotVec3D(nVec[0], nVec[1], nVec[2], rPitch, rYaw, rRoll);
  return [outX, outY, outZ, rnx, rny, rnz];
}

function projectLina3DVoxelToCamera(vx, vy, vz, vnx, vny, vnz, yawRad = 0, elevRad = 0.27925) {
  const cosY = Math.cos(yawRad), sinY = Math.sin(yawRad);
  const cosE = Math.cos(elevRad), sinE = Math.sin(elevRad);
  const dx = vx - LINA_SPINE_COL;
  const zCol = vz * 1.56;
  const rx = dx * cosY + zCol * sinY;
  const rz = -dx * sinY + zCol * cosY;
  const screenX = LINA_SPINE_COL + rx;
  const screenY = LINA_FEET_ROW + (vy - LINA_FEET_ROW) * cosE + rz * sinE * 0.44;
  const camZ = rz * cosE - (vy - LINA_CORE_ROW) * sinE * 0.18;
  const cnx = vnx * cosY + vnz * sinY;
  const cnz0 = -vnx * sinY + vnz * cosY;
  const cny = vny * cosE - cnz0 * sinE;
  const cnz = vny * sinE + cnz0 * cosE;
  return [Math.max(1, Math.min(L_W - 2, screenX)), Math.max(1, Math.min(L_H - 2, screenY)), camZ, cnx, cny, cnz];
}

const LINA_ATTACK_KEYFRAMES = {
  A01: [
    { f: 0,  pelvisDx: 0,    pelvisDy: 0,   torsoRot: 0,     headRot: 0,     armRRot: 0,      forearmRRot: 0,     swordExtraRot: 0,     armLRot: 0,     forearmLRot: 0,     legLShift: 0,    legRShift: 0,    dressLag: 0 },
    { f: 2,  pelvisDx: -1.8, pelvisDy: 1.4, torsoRot: -0.10, headRot: 0.08,  armRRot: 0.95,   forearmRRot: 0.55,  swordExtraRot: 0.40,  armLRot: 0.24,  forearmLRot: 0.14,  legLShift: 1.4,  legRShift: -1.4, dressLag: 0.14 },
    { f: 4,  pelvisDx: -2.8, pelvisDy: 3.4, torsoRot: -0.18, headRot: 0.16,  armRRot: 1.98,   forearmRRot: 1.35,  swordExtraRot: -0.45, armLRot: 0.44,  forearmLRot: 0.24,  legLShift: 2.4,  legRShift: -2.2, dressLag: 0.24 },
    { f: 5,  pelvisDx: -2.2, pelvisDy: 3.6, torsoRot: -0.14, headRot: 0.14,  armRRot: 2.20,   forearmRRot: 1.25,  swordExtraRot: -0.95, armLRot: 0.40,  forearmLRot: 0.20,  legLShift: 2.2,  legRShift: -2.0, dressLag: 0.22 },
    { f: 6,  pelvisDx: 2.6,  pelvisDy: 2.6, torsoRot: 0.16,  headRot: -0.08, armRRot: 4.18,   forearmRRot: 0.52,  swordExtraRot: 0.62,  armLRot: -0.26, forearmLRot: -0.12, legLShift: -1.8, legRShift: 2.0,  dressLag: -0.18 },
    { f: 7,  pelvisDx: 5.2,  pelvisDy: 4.8, torsoRot: 0.28,  headRot: -0.18, armRRot: 5.12,   forearmRRot: 0.26,  swordExtraRot: 0.66,  armLRot: -0.56, forearmLRot: -0.24, legLShift: -3.2, legRShift: 3.4,  dressLag: -0.32 },
    { f: 9,  pelvisDx: 4.4,  pelvisDy: 4.6, torsoRot: 0.24,  headRot: -0.14, armRRot: 5.40,   forearmRRot: 0.18,  swordExtraRot: 0.56,  armLRot: -0.44, forearmLRot: -0.16, legLShift: -2.6, legRShift: 2.8,  dressLag: -0.24 },
    { f: 11, pelvisDx: 2.4,  pelvisDy: 2.4, torsoRot: 0.14,  headRot: -0.06, armRRot: 5.82,   forearmRRot: 0.08,  swordExtraRot: 0.24,  armLRot: -0.22, forearmLRot: -0.08, legLShift: -1.4, legRShift: 1.4,  dressLag: -0.12 },
    { f: 15, pelvisDx: 0,    pelvisDy: 0,   torsoRot: 0,     headRot: 0,     armRRot: 6.2832, forearmRRot: 0,     swordExtraRot: 0,     armLRot: 0,     forearmLRot: 0,     legLShift: 0,    legRShift: 0,    dressLag: 0 }
  ],
  A02: [
    { f: 0,  pelvisDx: 0, pelvisDy: 0, torsoRot: 0, armRRot: 0, armLRot: 0 },
    { f: 3,  pelvisDx: -0.8, pelvisDy: 2.4, torsoRot: -0.05, headRot: -0.12, armRRot: 0.45, forearmRRot: 0.42, swordExtraRot: 0.25, armLRot: 0.72, forearmLRot: 0.38, legLShift: -1.4, legRShift: 1.4, dressLag: 0.08 },
    { f: 5,  pelvisDx: 0.0, pelvisDy: 3.2, torsoRot: 0.02, headRot: -0.16, armRRot: 0.62, forearmRRot: 0.55, swordExtraRot: 0.35, armLRot: 0.95, forearmLRot: 0.55, legLShift: -1.8, legRShift: 1.8, dressLag: 0.12 },
    { f: 7,  pelvisDx: 0.5, pelvisDy: -2.4, torsoRot: -0.02, headRot: 0.22, armRRot: -1.05, forearmRRot: -0.32, swordExtraRot: -0.45, armLRot: -1.18, forearmLRot: -0.35, legLShift: 3.2, legRShift: -3.2, dressLag: -0.24 },
    { f: 11, pelvisDx: 0.2, pelvisDy: -1.2, torsoRot: 0.0, headRot: 0.12, armRRot: -0.78, forearmRRot: -0.18, swordExtraRot: -0.25, armLRot: -0.88, forearmLRot: -0.20, legLShift: 2.2, legRShift: -2.2, dressLag: -0.12 },
    { f: 15, pelvisDx: 0, pelvisDy: 0, torsoRot: 0, armRRot: 0, armLRot: 0 }
  ],
  A03: [
    { f: 0,  pelvisDx: 0, pelvisDy: 0, torsoRot: 0, headRot: 0, armRRot: 0, forearmRRot: 0, swordExtraRot: 0, armLRot: 0 },
    { f: 2,  pelvisDx: -1.6, pelvisDy: 0.8, torsoRot: -0.10, headRot: 0.10, armRRot: 0.82, forearmRRot: 0.42, swordExtraRot: 0.32, armLRot: -0.45, legLShift: 1.2, legRShift: -1.2, dressLag: 0.14 },
    { f: 4,  pelvisDx: -2.6, pelvisDy: 1.4, torsoRot: -0.16, headRot: 0.18, armRRot: 1.48, forearmRRot: 0.72, swordExtraRot: 0.50, armLRot: -0.92, legLShift: 1.8, legRShift: -1.8, dressLag: 0.22 },
    { f: 5,  pelvisDx: -2.4, pelvisDy: 1.6, torsoRot: -0.14, headRot: 0.18, armRRot: 1.56, forearmRRot: 0.78, swordExtraRot: 0.54, armLRot: -0.98, legLShift: 1.9, legRShift: -1.9, dressLag: 0.24 },
    { f: 6,  pelvisDx: 1.6, pelvisDy: 2.8, torsoRot: 0.12, headRot: -0.06, armRRot: 0.18, forearmRRot: 0.32, swordExtraRot: 0.25, armLRot: 0.12, legLShift: -1.2, legRShift: 1.2, dressLag: -0.18 },
    { f: 7,  pelvisDx: 4.4, pelvisDy: 5.2, torsoRot: 0.26, headRot: -0.22, armRRot: -0.68, forearmRRot: 0.28, swordExtraRot: 0.78, armLRot: 0.58, legLShift: -3.0, legRShift: 3.0, dressLag: -0.32 },
    { f: 11, pelvisDx: 3.8, pelvisDy: 4.6, torsoRot: 0.22, headRot: -0.18, armRRot: -0.62, forearmRRot: 0.24, swordExtraRot: 0.70, armLRot: 0.46, legLShift: -2.6, legRShift: 2.6, dressLag: -0.22 },
    { f: 15, pelvisDx: 0, pelvisDy: 0, torsoRot: 0, headRot: 0, armRRot: 0, forearmRRot: 0, swordExtraRot: 0, armLRot: 0 }
  ],
  A04: [
    { f: 0,  pelvisDx: 0,    pelvisDy: 0,    torsoRot: 0,     headRot: 0,     armRRot: 0,     forearmRRot: 0,     swordExtraRot: 0,     armLRot: 0,     forearmLRot: 0,     legLShift: 0,    legRShift: 0,    dressLag: 0 },
    { f: 2,  pelvisDx: -2.0, pelvisDy: 2.2,  torsoRot: 0.06,  headRot: 0.14,  armRRot: 0.35,  forearmRRot: 0.20,  swordExtraRot: 0.16,  armLRot: 0.65,  forearmLRot: -0.38, legLShift: 1.6,  legRShift: -1.6, dressLag: 0.12 },
    { f: 4,  pelvisDx: -2.6, pelvisDy: -1.6, torsoRot: -0.14, headRot: 0.28,  armRRot: 0.58,  forearmRRot: 0.32,  swordExtraRot: 0.24,  armLRot: -0.42, forearmLRot: -0.18, legLShift: 2.2,  legRShift: -2.2, dressLag: 0.20 },
    { f: 5,  pelvisDx: -2.4, pelvisDy: -2.4, torsoRot: -0.18, headRot: 0.34,  armRRot: 0.68,  forearmRRot: 0.36,  swordExtraRot: 0.28,  armLRot: -0.58, forearmLRot: -0.22, legLShift: 2.4,  legRShift: -2.4, dressLag: 0.24 },
    { f: 6,  pelvisDx: 1.0,  pelvisDy: 0.6,  torsoRot: 0.06,  headRot: 0.10,  armRRot: 0.28,  forearmRRot: 0.16,  swordExtraRot: 0.12,  armLRot: 0.28,  forearmLRot: 0.16,  legLShift: -0.8, legRShift: 0.8,  dressLag: -0.08 },
    { f: 7,  pelvisDx: 3.6,  pelvisDy: 3.4,  torsoRot: 0.22,  headRot: -0.16, armRRot: -0.24, forearmRRot: -0.10, swordExtraRot: -0.12, armLRot: 0.92,  forearmLRot: 0.48,  legLShift: -2.8, legRShift: 2.8,  dressLag: -0.26 },
    { f: 9,  pelvisDx: 2.8,  pelvisDy: 2.8,  torsoRot: 0.18,  headRot: -0.10, armRRot: -0.18, forearmRRot: -0.06, swordExtraRot: -0.08, armLRot: 1.04,  forearmLRot: 0.52,  legLShift: -2.2, legRShift: 2.2,  dressLag: -0.20 },
    { f: 12, pelvisDx: 1.2,  pelvisDy: 1.4,  torsoRot: 0.08,  headRot: -0.04, armRRot: -0.06, forearmRRot: 0,     swordExtraRot: 0,     armLRot: 0.45,  forearmLRot: 0.22,  legLShift: -1.0, legRShift: 1.0,  dressLag: -0.10 },
    { f: 15, pelvisDx: 0,    pelvisDy: 0,    torsoRot: 0,     headRot: 0,     armRRot: 0,     forearmRRot: 0,     swordExtraRot: 0,     armLRot: 0,     forearmLRot: 0,     legLShift: 0,    legRShift: 0,    dressLag: 0 }
  ],
  A05: [
    { f: 0,  pelvisDx: 0, pelvisDy: 0, torsoRot: 0, armRRot: 0, armLRot: 0 },
    { f: 3,  pelvisDx: -2.6, pelvisDy: -1.2, torsoRot: -0.14, headRot: 0.14, armRRot: 0.35, forearmRRot: 0.22, swordExtraRot: 0.20, armLRot: -1.25, forearmLRot: -0.42, legLShift: 1.8, legRShift: -1.8, dressLag: 0.18 },
    { f: 5,  pelvisDx: -3.2, pelvisDy: -1.8, torsoRot: -0.18, headRot: 0.18, armRRot: 0.42, forearmRRot: 0.28, swordExtraRot: 0.25, armLRot: -1.55, forearmLRot: -0.52, legLShift: 2.2, legRShift: -2.2, dressLag: 0.22 },
    { f: 7,  pelvisDx: 4.2, pelvisDy: 1.4, torsoRot: 0.22, headRot: -0.12, armRRot: -0.35, forearmRRot: -0.12, swordExtraRot: -0.18, armLRot: 0.55, forearmLRot: 0.15, legLShift: -2.6, legRShift: 2.6, dressLag: -0.24 },
    { f: 11, pelvisDx: 2.0, pelvisDy: 0.8, torsoRot: 0.10, headRot: -0.06, armRRot: -0.18, forearmRRot: -0.06, swordExtraRot: -0.08, armLRot: 0.30, forearmLRot: 0.10, legLShift: -1.2, legRShift: 1.2, dressLag: -0.12 },
    { f: 15, pelvisDx: 0, pelvisDy: 0, torsoRot: 0, armRRot: 0, armLRot: 0 }
  ],
  A06: [
    { f: 0,  pelvisDx: 0, pelvisDy: 0, torsoRot: 0, armRRot: 0, armLRot: 0 },
    { f: 3,  pelvisDx: -4.2, pelvisDy: 2.2, torsoRot: -0.16, headRot: 0.08, armRRot: 0.55, forearmRRot: 0.35, swordExtraRot: 0.35, armLRot: -0.78, forearmLRot: 0.65, legLShift: 3.2, legRShift: -3.0, dressLag: 0.20 },
    { f: 5,  pelvisDx: -4.8, pelvisDy: 2.6, torsoRot: -0.20, headRot: 0.10, armRRot: 0.68, forearmRRot: 0.42, swordExtraRot: 0.42, armLRot: -0.95, forearmLRot: 0.78, legLShift: 3.6, legRShift: -3.4, dressLag: 0.24 },
    { f: 7,  pelvisDx: 6.2, pelvisDy: 1.8, torsoRot: 0.28, headRot: -0.18, armRRot: 0.85, forearmRRot: 0.30, swordExtraRot: 0.48, armLRot: 0.22, forearmLRot: -0.25, legLShift: -3.8, legRShift: 4.0, dressLag: -0.32 },
    { f: 11, pelvisDx: 3.8, pelvisDy: 1.2, torsoRot: 0.18, headRot: -0.10, armRRot: 0.52, forearmRRot: 0.18, swordExtraRot: 0.28, armLRot: 0.12, forearmLRot: -0.15, legLShift: -2.2, legRShift: 2.4, dressLag: -0.18 },
    { f: 15, pelvisDx: 0, pelvisDy: 0, torsoRot: 0, armRRot: 0, armLRot: 0 }
  ],
  A07: [
    { f: 0,  pelvisDx: 0, pelvisDy: 0, torsoRot: 0, armRRot: 0, armLRot: 0 },
    { f: 3,  pelvisDx: 0, pelvisDy: -1.8, torsoRot: 0.0, headRot: 0.15, armRRot: -1.55, forearmRRot: 0.42, swordExtraRot: 0.25, armLRot: -1.35, forearmLRot: 0.35, legLShift: -0.6, legRShift: 0.6, dressLag: 0.05 },
    { f: 6,  pelvisDx: 0, pelvisDy: -3.2, torsoRot: 0.0, headRot: 0.22, armRRot: -1.72, forearmRRot: 0.52, swordExtraRot: 0.32, armLRot: -1.58, forearmLRot: 0.45, legLShift: -0.8, legRShift: 0.8, dressLag: 0.0 },
    { f: 9,  pelvisDx: 0, pelvisDy: -3.6, torsoRot: 0.0, headRot: 0.24, armRRot: -1.78, forearmRRot: 0.54, swordExtraRot: 0.35, armLRot: -1.62, forearmLRot: 0.48, legLShift: -0.8, legRShift: 0.8, dressLag: 0.0 },
    { f: 11, pelvisDx: -2.6, pelvisDy: 2.8, torsoRot: -0.16, headRot: -0.18, armRRot: 0.85, forearmRRot: 0.25, swordExtraRot: 0.45, armLRot: 0.85, forearmLRot: 0.15, legLShift: 2.8, legRShift: -2.8, dressLag: 0.26 },
    { f: 15, pelvisDx: 0, pelvisDy: 0, torsoRot: 0, armRRot: 0, armLRot: 0 }
  ]
};

const LINA_DIR_SPECS = {
  SE: { yawRad: Math.PI * 0.24,   rearView: false, yawBiasRot: 0.00 },
  E:  { yawRad: Math.PI * 0.44,   rearView: false, yawBiasRot: 0.00 },
  NE: { yawRad: Math.PI * 0.76,   rearView: true,  yawBiasRot: 0.00 },
  N:  { yawRad: Math.PI,          rearView: true,  yawBiasRot: 0.00 },
  NW: { yawRad: -Math.PI * 0.76,  rearView: true,  yawBiasRot: 0.00 },
  W:  { yawRad: -Math.PI * 0.44,  rearView: false, yawBiasRot: 0.00 },
  SW: { yawRad: -Math.PI * 0.24,  rearView: false, yawBiasRot: 0.00 }
};

function projectLinaPoint(x, y, layer, partObj, pose, sp) {
  const baseZ = LINA_PART_3D_SPECS[partObj]?.baseZ || 2.0;
  const [vx, vy, vz] = transformLinaVoxel3D(x, y, baseZ, layer, partObj, pose);
  const [sx, sy] = projectLina3DVoxelToCamera(vx, vy, vz, 0, 0, 1, sp.yawRad, 0.27925);
  return [sx, sy];
}

const SCULPT_RAMP = ['.', ':', ';', '-', '=', '+', '*', '%', '#', '@'];

function renderLinaDirGrid(pose, sp) {
  const total = L_W * L_H;
  const zbuf = new Float32Array(total);
  zbuf.fill(-Infinity);
  const occBuf = new Uint8Array(total);
  const chBuf = new Array(total).fill(' ');
  const rBuf = new Float32Array(total);
  const gBuf = new Float32Array(total);
  const bBuf = new Float32Array(total);
  const nxBuf = new Float32Array(total);
  const nyBuf = new Float32Array(total);
  const nzBuf = new Float32Array(total);
  const isBackBuf = new Uint8Array(total);

  const sinAbs = Math.abs(Math.sin(sp.yawRad));
  const mirrorCh = sp.yawRad < -0.1;

  for (let i = 0; i < linaMocapVoxels.length; i++) {
    const vox = linaMocapVoxels[i];
    const [vx, vy, vz, vnx, vny, vnz] = transformLinaVoxel3D(
      vox.x, vox.y, vox.z, vox.layer, vox.partObj, pose, [vox.nx, vox.ny, vox.nz]
    );
    const [sx, sy, camZ, cnx, cny, cnz] = projectLina3DVoxelToCamera(
      vx, vy, vz, vnx, vny, vnz, sp.yawRad, 0.27925
    );
    if (cnz < -0.35) continue;
    const gx = Math.round(sx), gy = Math.round(sy);
    const ch = mirrorCh ? mirrorGlyph(vox.ch) : vox.ch;
    const splatOffsets = sinAbs > 0.35 ? [[0, 0], [sx >= gx ? 1 : -1, 0]] : [[0, 0]];
    for (let s = 0; s < splatOffsets.length; s++) {
      const cx = gx + splatOffsets[s][0], cy = gy + splatOffsets[s][1];
      if (cx < 0 || cx >= L_W || cy < 0 || cy >= L_H) continue;
      const pIdx = cy * L_W + cx;
      const zVal = camZ - s * 0.15;
      if (zVal > zbuf[pIdx]) {
        zbuf[pIdx] = zVal;
        occBuf[pIdx] = 1;
        chBuf[pIdx] = ch;
        rBuf[pIdx] = vox.r; gBuf[pIdx] = vox.g; bBuf[pIdx] = vox.b;
        nxBuf[pIdx] = cnx; nyBuf[pIdx] = cny; nzBuf[pIdx] = cnz;
        isBackBuf[pIdx] = vox.isBack || sp.rearView ? 1 : 0;
      }
    }
  }

  const pw = L_W + 2, ph = L_H + 2;
  const outside = new Uint8Array(pw * ph);
  const q = new Int32Array(pw * ph);
  let qH = 0, qT = 0;
  outside[0] = 1; q[qT++] = 0;
  while (qH < qT) {
    const cur = q[qH++];
    const px = cur % pw, py = (cur / pw) | 0;
    const nbrs = [
      px + 1 < pw ? cur + 1 : -1,
      px > 0 ? cur - 1 : -1,
      py + 1 < ph ? cur + pw : -1,
      py > 0 ? cur - pw : -1
    ];
    for (let i = 0; i < 4; i++) {
      const ni = nbrs[i];
      if (ni < 0 || outside[ni]) continue;
      const gx = (ni % pw) - 1, gy = ((ni / pw) | 0) - 1;
      const isOcc = gx >= 0 && gx < L_W && gy >= 0 && gy < L_H ? occBuf[gy * L_W + gx] : 0;
      if (!isOcc) { outside[ni] = 1; q[qT++] = ni; }
    }
  }

  const isEdge = new Uint8Array(total);
  const rawLum = new Float32Array(total);
  for (let r = 0; r < L_H; r++) {
    for (let c = 0; c < L_W; c++) {
      const idx = r * L_W + c;
      if (!occBuf[idx]) continue;
      rawLum[idx] = 0.2126 * rBuf[idx] + 0.7152 * gBuf[idx] + 0.0722 * bBuf[idx];
      const ox = c + 1, oy = r + 1;
      if (outside[oy * pw + (ox - 1)] || outside[oy * pw + (ox + 1)] || outside[(oy - 1) * pw + ox] || outside[(oy + 1) * pw + ox]) {
        isEdge[idx] = 1;
      }
    }
  }

  const gArr = new Array(total).fill(' ');
  const cArr = new Array(total).fill('');
  const keyX = -0.34, keyY = -0.52, keyZ = 0.78;
  const [rimR, rimG, rimB] = [255, 157, 59];

  for (let r = 0; r < L_H; r++) {
    for (let c = 0; c < L_W; c++) {
      const idx = r * L_W + c;
      if (!occBuf[idx]) continue;
      let sumL = 0, cntL = 0;
      for (let dy = -1; dy <= 1; dy++) {
        const nr = r + dy;
        if (nr < 0 || nr >= L_H) continue;
        for (let dx = -1; dx <= 1; dx++) {
          const nc = c + dx;
          if (nc < 0 || nc >= L_W) continue;
          const nIdx = nr * L_W + nc;
          if (occBuf[nIdx]) { sumL += rawLum[nIdx]; cntL++; }
        }
      }
      const localAvg = cntL > 0 ? sumL / cntL : rawLum[idx];
      const localDetail = rawLum[idx] - localAvg;
      const cnx = nxBuf[idx], cny = nyBuf[idx], cnz = nzBuf[idx];
      const ndl = cnx * keyX + cny * keyY + cnz * keyZ;
      const hemi = (-cny * 0.5 + 0.5) * 0.25;
      const shade3D = Math.max(0.68, Math.min(1.26, 0.80 + ndl * 0.36 + hemi));
      const lum0 = Math.max(1, rawLum[idx]);
      let targetLum = Math.max(52, Math.min(248, lum0 * shade3D + localDetail * 0.54));
      const scale = targetLum / lum0;
      let rr = rBuf[idx] * scale, gg = gBuf[idx] * scale, bb = bBuf[idx] * scale;
      const curL = 0.2126 * rr + 0.7152 * gg + 0.0722 * bb;
      rr = curL + (rr - curL) * 1.18;
      gg = curL + (gg - curL) * 1.18;
      bb = curL + (bb - curL) * 1.18;
      if (isEdge[idx]) {
        rr = rr * 0.68 + rimR * 0.32;
        gg = gg * 0.68 + rimG * 0.32;
        bb = bb * 0.68 + rimB * 0.32;
      }
      let ch = chBuf[idx] || '#';
      if (isEdge[idx]) {
        const tang = Math.atan2(-cnx, cny);
        const a = ((tang % Math.PI) + Math.PI) % Math.PI;
        if (a < 0.38 || a > 2.76) ch = '|';
        else if (a > 1.20 && a < 1.94) ch = targetLum > 125 ? '=' : '-';
        else if (a >= 0.38 && a <= 1.20) ch = '/';
        else ch = '\\';
      } else if (isBackBuf[idx]) {
        const normRank = Math.max(0, Math.min(0.999, (targetLum - 42) / 185));
        const bi = Math.min(SCULPT_RAMP.length - 1, Math.max(1, Math.floor(normRank * SCULPT_RAMP.length)));
        ch = SCULPT_RAMP[bi];
      } else if (localDetail > 26 && (ch === '.' || ch === ':' || ch === '-')) {
        ch = '+';
      }
      gArr[idx] = ch;
      cArr[idx] = rgbToHex(rr, gg, bb);
    }
  }
  return packAsciiLayer(gArr.join(''), cArr);
}

const linaDirResults = {};
for (const [dirCode, sp] of Object.entries(LINA_DIR_SPECS)) {
  const cycles = {};
  for (const [atkId, kfs] of Object.entries(LINA_ATTACK_KEYFRAMES)) {
    const frames = [];
    for (let fi = 0; fi < 16; fi++) {
      const basePose = interpolateKeyframes(kfs, fi);
      const pose = {
        ...basePose,
        torsoRot: (basePose.torsoRot || 0) + sp.yawBiasRot,
        headRot: (basePose.headRot || 0) - sp.yawBiasRot * 0.5
      };
      const bodyPack = renderLinaDirGrid(pose, sp);
      const [tipX, tipY] = projectLinaPoint(SOCKETS.SWORD_TIP.x, SOCKETS.SWORD_TIP.y, 'LINA_SWORD_TIP', 'LINA_SWORD_TIP', pose, sp);
      const [guardX, guardY] = projectLinaPoint(SOCKETS.sword_guard_socket.x, SOCKETS.sword_guard_socket.y, 'LINA_SWORD_GUARD', 'LINA_SWORD_GUARD', pose, sp);
      const [orbX, orbY] = projectLinaPoint(SOCKETS.left_hand_orb_socket.x, SOCKETS.left_hand_orb_socket.y, 'LINA_HAND_LEFT', 'LINA_HAND_LEFT', pose, sp);
      const [chestX, chestY] = projectLinaPoint(SOCKETS.chest_fire_source.x, SOCKETS.chest_fire_source.y, 'LINA_TORSO', 'LINA_DRESS_BODICE', pose, sp);
      frames.push({
        frame: fi,
        attack_id: atkId,
        stage: fi <= 1 ? 'INTENT' : (fi <= 5 ? 'WINDUP' : (fi <= 7 ? 'RELEASE' : (fi <= 11 ? 'ACTIVE' : (fi <= 13 ? 'FOLLOW_THROUGH' : 'RECOVERY')))),
        sockets: {
          SWORD_TIP: { cell: [Number(tipX.toFixed(2)), Number(tipY.toFixed(2))], pixel: [Math.round(tipX * 4), Math.round(tipY * 6)] },
          SWORD_GUARD: { cell: [Number(guardX.toFixed(2)), Number(guardY.toFixed(2))], pixel: [Math.round(guardX * 4), Math.round(guardY * 6)] },
          LEFT_HAND_ORB: { cell: [Number(orbX.toFixed(2)), Number(orbY.toFixed(2))], pixel: [Math.round(orbX * 4), Math.round(orbY * 6)] },
          CHEST_CORE: { cell: [Number(chestX.toFixed(2)), Number(chestY.toFixed(2))], pixel: [Math.round(chestX * 4), Math.round(chestY * 6)] },
          GROUND_ANCHOR: { cell: [LINA_SPINE_COL, LINA_FEET_ROW], pixel: [LINA_SPINE_COL * 4, LINA_FEET_ROW * 6] }
        },
        ascii: { cols: L_W, rows: L_H, body: { g: bodyPack.g, p: bodyPack.p, ci: bodyPack.ci } }
      });
    }
    cycles[atkId] = frames;
  }
  const outName = `lina_reverse_attack_dir_${dirCode}.json`;
  fs.writeFileSync(path.join(OUT_EXPORT, outName), JSON.stringify({
    schema_version: '3.1.0-kizuna-lina-reverse-3d-volumetric-attack-dir',
    boss_id: 'lina_reverse',
    direction: dirCode,
    yaw_rad: Number(sp.yawRad.toFixed(4)),
    atk_render_size: [L_W * 4, L_H * 6],
    visual_centerline: {
      spine_col: LINA_SPINE_COL,
      core_row: LINA_CORE_ROW,
      feet_row: LINA_FEET_ROW,
      cols: L_W,
      rows: L_H,
      norm_x: Number((LINA_SPINE_COL / L_W).toFixed(6)),
      norm_core_y: Number((LINA_CORE_ROW / L_H).toFixed(6)),
      norm_feet_y: Number((LINA_FEET_ROW / L_H).toFixed(6))
    },
    attack_body_cycles: cycles
  }));
  linaDirResults[dirCode] = { outName, f5Occ: cycles.A01[5].ascii.body.ci.length };
}

console.log(JSON.stringify({ ok: true, frostDirs: frostDirResults, linaDirs: linaDirResults }, null, 2));

