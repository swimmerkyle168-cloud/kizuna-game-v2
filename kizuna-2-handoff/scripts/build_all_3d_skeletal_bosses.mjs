#!/usr/bin/env node
/**
 * KIZUNA AAA 3D XYZ SKELETAL BOSS PACKAGE BUILDER
 *
 * Rebuilds true 3D Three.js skeletal 8-direction runtime packages (128x74) for:
 *   - FROST WARDEN (Boss #1): 8-dir attack packages rebuilt from anatomically audited frost_3d_animator.mjs
 *   - LINA REVERSE (Boss #2): True 3D sculpted rig + 29 manipulable part objects (incl. 6 hair segments)
 *   - ISOKA (Boss #4), RONIN (Boss #5), CAPTAIN BRINEBEARD (Boss #6),
 *     THE GRAND CONDUCTOR (Boss #7), QUEEN VESPA (Boss #8): True 3D sculpted rigs
 *
 * Guarantees true 3D side-profile anatomy on E (+90°) and W (-90°) and all oblique views,
 * preserving KIZUNA_Complete_Edition.html untouched and preserving all projectile families,
 * Lina A07 Phoenix Avatar, contracts, and Conductor's stripped ambient music notes metadata.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import * as THREE from 'three';
import {
  COLS,
  ROWS,
  REF_W,
  REF_H,
  DIRS_8_SPEC,
  createCameraForRig,
  resetRigPose,
  rasterizeRigToAscii128,
  sampleRigSockets,
  listPartObjectsManifest
} from './lib/kizuna_3d_skeletal_engine.mjs';
import {
  createLinaSolarBladeRig,
  LINA_CAMERA_SPEC,
  applyLinaAttackPose3D
} from '../models/source/lina/lina_solar_blade_3d.mjs';
import {
  BATCH1_3D_REGISTRY
} from '../models/source/batch1/batch1_five_bosses_3d.mjs';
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

const ATTACK_IDS = ['A01', 'A02', 'A03', 'A04', 'A05', 'A06', 'A07'];

function readJsonIfExists(relPath) {
  const full = path.join(ROOT, relPath);
  if (!fs.existsSync(full)) return null;
  return JSON.parse(fs.readFileSync(full, 'utf8'));
}

function sha256Text(str) {
  return crypto.createHash('sha256').update(str).digest('hex');
}

function stageForFrame(fi) {
  if (fi <= 6) return 'TELEGRAPH';
  if (fi <= 11) return 'ACTIVE';
  return 'RECOVERY';
}

/* ============================================================================
 * PART 1: FROST WARDEN — REBUILD 8-DIRECTION PACKAGES FROM AUDITED 3D ANIMATOR
 * ============================================================================ */
function rebuildFrost8Dir() {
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
      if (pi === undefined) { pi = p.length; pMap.set(hex, pi); p.push(hex); }
      ci.push(pi);
    }
    return { g: gStr, p, ci, occupied };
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
      if (nx * camFwd.x + ny * camFwd.y + nz * camFwd.z > 0) { nx = -nx; ny = -ny; nz = -nz; }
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
            glyph = bank[Math.min(bank.length - 1, Math.floor(lum * bank.length))];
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
    return { packed: packAsciiLayer(bodyGlyphs.join(''), bodyColors), bounds: { minRow, maxRow } };
  }

  const F_W = 432, F_H = 360, F_COLS = 108, F_ROWS = 60;
  const frostCam = createOrthographicCameraFromSpec(
    { target: [0.0, 1.18, 0.0], halfHeight: 1.56, azimuth_deg: 0, elevation_deg: 16 },
    F_W / F_H
  );
  const frostRig = createAnimatableFrostRig();
  const frostSummary = {};

  for (const dSpec of DIRS_8_SPEC) {
    const cycles = {};
    for (const atkId of ATTACK_IDS) {
      const frames = [];
      for (let fi = 0; fi < 16; fi++) {
        applyFrostAttackPose(frostRig, atkId, fi);
        frostRig.rootGroup.rotation.y = dSpec.yaw;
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
        frames.push({
          frame_idx: fi,
          stage: stageForFrame(fi),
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
      spine_col: spineCol, core_row: coreRow, feet_row: feetRow,
      cols: F_COLS, rows: F_ROWS,
      norm_x: Number((spineCol / F_COLS).toFixed(6)),
      norm_core_y: Number((coreRow / F_ROWS).toFixed(6)),
      norm_feet_y: Number((feetRow / F_ROWS).toFixed(6))
    };
    fs.writeFileSync(path.join(OUT_EXPORT, `frost_attack_dir_${dSpec.code}.json`), JSON.stringify({
      schema_version: '1.1.0-kizuna-frost-attack-dir-xyz-audited',
      boss_id: 'frost',
      direction: dSpec.code,
      yaw_rad: Number(dSpec.yaw.toFixed(4)),
      atk_render_size: [F_W, F_H],
      visual_centerline: dirVcl,
      attack_body_cycles: cycles
    }));
    frostSummary[dSpec.code] = cycles.A01[5].ascii.body.ci.length;
  }
  resetRigToNeutral(frostRig);
  return frostSummary;
}

/* ============================================================================
 * PART 2: LINA REVERSE — TRUE 3D SKELETAL NEUTRAL + 8-DIR 7x16 ATTACK PACKAGES
 * ============================================================================ */
function rebuildLina3D() {
  const existingNeutral = readJsonIfExists('models/export/lina_reverse_neutral_body_v1_runtime.json') || {};
  const rig = createLinaSolarBladeRig();
  const cam = createCameraForRig(LINA_CAMERA_SPEC);
  const bodyOnlyLayers = new Set(['BODY', 'HAIR', 'SWORD', 'DRESS_LEGS']);
  const partObjects = listPartObjectsManifest(rig.rootGroup).filter((p) => p.parent_layer !== 'FIRE');

  // 1. Neutral 8 Compass Directions (0 FIRE baked into physical body!)
  const directions = {};
  const dirCounts = {};
  for (const dSpec of DIRS_8_SPEC) {
    resetRigPose(rig);
    rig.rootGroup.rotation.y = dSpec.yaw;
    const res = rasterizeRigToAscii128(rig.rootGroup, cam, { allowedLayers: bodyOnlyLayers, fireBounce: 0.72 });
    const socks = sampleRigSockets(rig, cam);
    directions[dSpec.key] = {
      direction_code: dSpec.code,
      yaw_rad: Number(dSpec.yaw.toFixed(4)),
      occupied_cells: res.packed.occupied,
      bounds: res.bounds,
      sockets: socks,
      ascii_128: { cols: COLS, rows: ROWS, g: res.packed.g, p: res.packed.p, ci: res.packed.ci }
    };
    dirCounts[dSpec.code] = res.packed.occupied;
  }

  // 2. 5 Required Inspection Layers (at FRONT / S yaw = 0)
  resetRigPose(rig);
  const frontSocks = sampleRigSockets(rig, cam);
  const layerConfigs = {
    FINAL_NORMAL_BODY: bodyOnlyLayers,
    FULL_COMPOSITE_WITH_FIRE: null,
    DRESS_AND_LEGS_ONLY: new Set(['DRESS_LEGS']),
    SWORD_OWNERSHIP_CHAIN: new Set(['SWORD']),
    FIRE_LAYERS_ONLY: new Set(['FIRE'])
  };
  const inspection_layers = {};
  for (const [layerName, allowed] of Object.entries(layerConfigs)) {
    const res = rasterizeRigToAscii128(rig.rootGroup, cam, { allowedLayers: allowed, fireBounce: 0.72 });
    inspection_layers[layerName] = {
      occupied_cells: res.packed.occupied,
      ascii_128: { cols: COLS, rows: ROWS, g: res.packed.g, p: res.packed.p, ci: res.packed.ci }
    };
  }

  const vcl = {
    spine_col: 65,
    core_row: 31,
    feet_row: 69,
    cols: COLS,
    rows: ROWS,
    visible_top_row: directions.FRONT.bounds.minRow,
    visible_bottom_row: directions.FRONT.bounds.maxRow,
    visible_height_rows: directions.FRONT.bounds.maxRow - directions.FRONT.bounds.minRow + 1,
    norm_x: Number((65 / COLS).toFixed(6)),
    norm_core_y: Number((31 / ROWS).toFixed(6)),
    norm_feet_y: Number((69 / ROWS).toFixed(6)),
    shatter_slab_count: 12,
    shatter_aoe_radius_px: 440
  };

  const neutralOut = {
    ...existingNeutral,
    schema_version: '3.0.0-kizuna-lina-3d-skeletal-xyz',
    boss_id: 'lina_reverse',
    display_name: existingNeutral.display_name || 'LINA REVERSE, THE SOLAR BLADE',
    body_authority_version: 'LINA_3D_XYZ_SKELETAL_V9',
    status: 'TRUE_3D_THREEJS_SKELETAL_RIG_8DIR',
    grid_dimensions: [COLS, ROWS],
    visual_centerline: vcl,
    neutral_sockets: frontSocks,
    part_objects_count: partObjects.length,
    part_objects: partObjects,
    neutral_body_hash: sha256Text(directions.FRONT.ascii_128.g),
    directions,
    inspection_layers
  };
  fs.writeFileSync(path.join(OUT_EXPORT, 'lina_reverse_neutral_body_v1_runtime.json'), JSON.stringify(neutralOut));

  // 3. All 8 Directions x 7 Attacks x 16 Frames on EXPANDED 236x152 ACTION BOX (same meters-per-cell, 0/896 clipping!)
  const ATK_COLS = 236;
  const ATK_ROWS = 152;
  const ATK_REF_W = ATK_COLS * 4;
  const ATK_REF_H = ATK_ROWS * 6;
  const atkCam = createCameraForRig({
    target: [-0.02, 1.42, 0.0],
    halfHeight: LINA_CAMERA_SPEC.halfHeight * (ATK_ROWS / ROWS),
    elevationDeg: LINA_CAMERA_SPEC.elevationDeg,
    aspect: (ATK_COLS * 2.6) / (ATK_ROWS * 4.05)
  });

  // Derive exact attack centerline from rest pose in expanded action box
  resetRigPose(rig);
  const atkRestSocks = sampleRigSockets(rig, atkCam, { cols: ATK_COLS, rows: ATK_ROWS });
  const atkSpineCol = atkRestSocks.GROUND_ANCHOR?.cell?.[0] ?? Math.round(ATK_COLS * 0.508);
  const atkCoreRow = atkRestSocks.CHEST_CORE?.cell?.[1] ?? 57;
  const atkFeetRow = atkRestSocks.GROUND_ANCHOR?.cell?.[1] ?? 95;
  const atkVcl = {
    spine_col: atkSpineCol,
    core_row: atkCoreRow,
    feet_row: atkFeetRow,
    cols: ATK_COLS,
    rows: ATK_ROWS,
    visible_height_rows: vcl.visible_height_rows,
    norm_x: Number((atkSpineCol / ATK_COLS).toFixed(6)),
    norm_core_y: Number((atkCoreRow / ATK_ROWS).toFixed(6)),
    norm_feet_y: Number((atkFeetRow / ATK_ROWS).toFixed(6)),
    shatter_slab_count: 12,
    shatter_aoe_radius_px: 440
  };

  let minAtkOcc = Infinity;
  let maxAtkOcc = 0;
  for (const dSpec of DIRS_8_SPEC) {
    const attack_body_cycles = {};
    for (const atkId of ATTACK_IDS) {
      const frames = [];
      for (let fi = 0; fi < 16; fi++) {
        applyLinaAttackPose3D(rig, atkId, fi);
        rig.rootGroup.rotation.y = dSpec.yaw;
        const res = rasterizeRigToAscii128(rig.rootGroup, atkCam, {
          allowedLayers: bodyOnlyLayers,
          fireBounce: 0.72,
          flamePhase: fi * 0.85,
          cols: ATK_COLS,
          rows: ATK_ROWS
        });
        const socks = sampleRigSockets(rig, atkCam, { cols: ATK_COLS, rows: ATK_ROWS });
        if (res.packed.occupied < minAtkOcc) minAtkOcc = res.packed.occupied;
        if (res.packed.occupied > maxAtkOcc) maxAtkOcc = res.packed.occupied;
        frames.push({
          frame: fi,
          frame_idx: fi,
          attack_id: atkId,
          stage: stageForFrame(fi),
          sockets: socks,
          metrics: {
            occupied_cells: res.packed.occupied,
            baked_ghost_sfx_cells: 0
          },
          bounds: res.bounds,
          ascii: {
            cols: ATK_COLS,
            rows: ATK_ROWS,
            body: { g: res.packed.g, p: res.packed.p, ci: res.packed.ci }
          }
        });
      }
      attack_body_cycles[atkId] = frames;
    }

    if (dSpec.code === 'S') {
      fs.writeFileSync(path.join(OUT_EXPORT, 'lina_reverse_attack_calibration_runtime.json'), JSON.stringify({
        schema_version: '3.1.0-kizuna-lina-3d-attack-cal-unclipped',
        boss_id: 'lina_reverse',
        body_authority_version: 'LINA_3D_XYZ_SKELETAL_V10',
        atk_render_size: [ATK_REF_W, ATK_REF_H],
        visual_centerline: atkVcl,
        attack_body_cycles
      }));
    } else {
      fs.writeFileSync(path.join(OUT_EXPORT, `lina_reverse_attack_dir_${dSpec.code}.json`), JSON.stringify({
        schema_version: '3.1.0-kizuna-lina-3d-attack-dir-unclipped',
        boss_id: 'lina_reverse',
        direction: dSpec.code,
        yaw_rad: Number(dSpec.yaw.toFixed(4)),
        atk_render_size: [ATK_REF_W, ATK_REF_H],
        visual_centerline: atkVcl,
        attack_body_cycles
      }));
    }
  }

  return {
    partObjectsCount: partObjects.length,
    dirCounts,
    atkGrid: [ATK_COLS, ATK_ROWS],
    atkOccRange: [minAtkOcc, maxAtkOcc]
  };
}

/* ============================================================================
 * PART 3: BATCH-1 FIVE BOSSES (ISOKA, RONIN, BRINEBEARD, CONDUCTOR, VESPA)
 * ============================================================================ */
function rebuildBatch1Boss3D(bossId) {
  const entry = BATCH1_3D_REGISTRY[bossId];
  const existingNeutral = readJsonIfExists(`models/export/${bossId}_neutral_body_v1_runtime.json`) || {};
  const rig = entry.createRig();
  const cam = createCameraForRig(entry.camSpec);
  const partObjects = listPartObjectsManifest(rig.rootGroup);
  const ohkSet = new Set(entry.ohkCrimsonFrames || []);

  // 1. Neutral 8 Compass Directions
  const neutralDirs = {};
  const dirCounts = {};
  let frontBounds = null;
  let frontSocks = null;

  for (const dSpec of DIRS_8_SPEC) {
    resetRigPose(rig);
    rig.rootGroup.rotation.y = dSpec.yaw;
    const res = rasterizeRigToAscii128(rig.rootGroup, cam);
    const socks = sampleRigSockets(rig, cam);
    neutralDirs[dSpec.code] = {
      cols: COLS,
      rows: ROWS,
      g: res.packed.g,
      p: res.packed.p,
      ci: res.packed.ci
    };
    dirCounts[dSpec.code] = res.packed.occupied;
    if (dSpec.code === 'S') {
      frontBounds = res.bounds;
      frontSocks = socks;
    }
  }

  const spineCol = frontSocks.GROUND_ANCHOR?.cell?.[0] ?? 64;
  const coreRow = frontSocks.CHEST_CORE?.cell?.[1] ?? 31;
  const feetRow = Math.min(71, Math.max(66, frontBounds.maxRow));
  const vcl = {
    spine_col: spineCol,
    core_row: coreRow,
    feet_row: feetRow,
    cols: COLS,
    rows: ROWS,
    visible_top_row: frontBounds.minRow,
    visible_bottom_row: frontBounds.maxRow,
    visible_height_rows: frontBounds.maxRow - frontBounds.minRow + 1,
    norm_x: Number((spineCol / COLS).toFixed(6)),
    norm_core_y: Number((coreRow / ROWS).toFixed(6)),
    norm_feet_y: Number((feetRow / ROWS).toFixed(6))
  };

  const neutralOut = {
    ...existingNeutral,
    schema_version: '3.0.0-kizuna-batch1-3d-skeletal-xyz',
    boss_id: bossId,
    body_authority_version: `${bossId.toUpperCase()}_3D_XYZ_SKELETAL_V3`,
    status: 'TRUE_3D_THREEJS_SKELETAL_RIG_8DIR',
    grid_dimensions: [COLS, ROWS],
    visual_centerline: vcl,
    neutral_sockets: frontSocks,
    part_objects_count: partObjects.length,
    part_objects: partObjects,
    ghost_sfx_count: 0,
    ambient_stripped_cells: existingNeutral.ambient_stripped_cells || [],
    directions: neutralDirs,
    inspection_layers: {
      FINAL_NORMAL_BODY: neutralDirs.S
    }
  };
  fs.writeFileSync(path.join(OUT_EXPORT, `${bossId}_neutral_body_v1_runtime.json`), JSON.stringify(neutralOut));

  // 2. All 8 Directions x 7 Attacks x 16 Frames on EXPANDED 232x144 ACTION BOX (same meters-per-cell, 0/896 clipping!)
  const ATK_COLS = 232;
  const ATK_ROWS = 144;
  const ATK_REF_W = ATK_COLS * 4;
  const ATK_REF_H = ATK_ROWS * 6;
  const atkCam = createCameraForRig({
    target: [0.0, entry.atkTargetY ?? 1.32, 0.0],
    halfHeight: entry.camSpec.halfHeight * (ATK_ROWS / ROWS),
    elevationDeg: entry.camSpec.elevationDeg,
    aspect: (ATK_COLS * 2.6) / (ATK_ROWS * 4.05)
  });

  // Derive exact attack centerline from rest pose in expanded action box
  resetRigPose(rig);
  const atkRestSocks = sampleRigSockets(rig, atkCam, { cols: ATK_COLS, rows: ATK_ROWS });
  const atkSpineCol = atkRestSocks.GROUND_ANCHOR?.cell?.[0] ?? Math.round(ATK_COLS * 0.5);
  const atkCoreRow = atkRestSocks.CHEST_CORE?.cell?.[1] ?? Math.round(ATK_ROWS * 0.42);
  const atkFeetRow = atkRestSocks.GROUND_ANCHOR?.cell?.[1] ?? Math.round(ATK_ROWS * 0.68);
  const atkVcl = {
    spine_col: atkSpineCol,
    core_row: atkCoreRow,
    feet_row: atkFeetRow,
    cols: ATK_COLS,
    rows: ATK_ROWS,
    visible_height_rows: vcl.visible_height_rows,
    norm_x: Number((atkSpineCol / ATK_COLS).toFixed(6)),
    norm_core_y: Number((atkCoreRow / ATK_ROWS).toFixed(6)),
    norm_feet_y: Number((atkFeetRow / ATK_ROWS).toFixed(6))
  };

  const allDirsPayload = {};
  let calCyclesS = null;
  let minAtkOcc = Infinity;
  let maxAtkOcc = 0;

  for (const dSpec of DIRS_8_SPEC) {
    const attack_body_cycles = {};
    for (const atkId of ATTACK_IDS) {
      const frames = [];
      for (let fi = 0; fi < 16; fi++) {
        entry.applyPose(rig, atkId, fi);
        rig.rootGroup.rotation.y = dSpec.yaw;
        const crimsonTint = (atkId === 'A07' && ohkSet.has(fi)) ? 0.68 : 0;
        const res = rasterizeRigToAscii128(rig.rootGroup, atkCam, {
          crimsonTint,
          cols: ATK_COLS,
          rows: ATK_ROWS
        });
        const socks = sampleRigSockets(rig, atkCam, { cols: ATK_COLS, rows: ATK_ROWS });
        if (res.packed.occupied < minAtkOcc) minAtkOcc = res.packed.occupied;
        if (res.packed.occupied > maxAtkOcc) maxAtkOcc = res.packed.occupied;
        frames.push({
          frame_idx: fi,
          stage: stageForFrame(fi),
          ascii: {
            cols: ATK_COLS,
            rows: ATK_ROWS,
            body: { g: res.packed.g, p: res.packed.p, ci: res.packed.ci }
          },
          sockets: socks,
          bounds: res.bounds
        });
      }
      attack_body_cycles[atkId] = frames;
    }
    if (dSpec.code === 'S') calCyclesS = attack_body_cycles;
    allDirsPayload[dSpec.code] = {
      direction: dSpec.code,
      yaw_rad: Number(dSpec.yaw.toFixed(4)),
      atk_render_size: [ATK_REF_W, ATK_REF_H],
      visual_centerline: atkVcl,
      attack_body_cycles
    };
  }

  fs.writeFileSync(path.join(OUT_EXPORT, `${bossId}_attack_calibration_runtime.json`), JSON.stringify({
    schema_version: '3.1.0-kizuna-batch1-3d-attack-cal-unclipped',
    boss_id: bossId,
    display_name: existingNeutral.display_name || bossId.toUpperCase(),
    atk_render_size: [ATK_REF_W, ATK_REF_H],
    visual_centerline: atkVcl,
    part_objects_count: partObjects.length,
    part_objects: partObjects,
    attack_body_cycles: calCyclesS
  }));

  // Write 8 separate per-direction files (~4.5 MB each, matching Frost/Lina/Moonhowl) so every file persists cleanly!
  for (const dSpec of DIRS_8_SPEC) {
    fs.writeFileSync(path.join(OUT_EXPORT, `${bossId}_attack_dir_${dSpec.code}.json`), JSON.stringify({
      schema_version: '3.1.0-kizuna-batch1-3d-dir-unclipped',
      boss_id: bossId,
      direction: dSpec.code,
      yaw_rad: Number(dSpec.yaw.toFixed(4)),
      atk_render_size: [ATK_REF_W, ATK_REF_H],
      visual_centerline: atkVcl,
      attack_body_cycles: allDirsPayload[dSpec.code].attack_body_cycles
    }));
  }

  return {
    partObjectsCount: partObjects.length,
    dirCounts,
    atkGrid: [ATK_COLS, ATK_ROWS],
    atkOccRange: [minAtkOcc, maxAtkOcc]
  };
}

const t0 = Date.now();
const frostOnly = process.argv.includes('--frost-only');
const linaOnly = process.argv.includes('--lina-only');
const batch1Only = process.argv.includes('--batch1-only');
const singleBossArg = process.argv.find((a) => a.startsWith('--boss='));
const singleBossId = singleBossArg ? singleBossArg.split('=')[1] : null;
const frostStats = (linaOnly || batch1Only || singleBossId) ? null : rebuildFrost8Dir();
const linaStats = (frostOnly || batch1Only || singleBossId) ? null : rebuildLina3D();
const batch1Stats = {};
if (!frostOnly && !linaOnly) {
  const ids = singleBossId ? [singleBossId] : ['isoka', 'ronin', 'brinebeard', 'conductor', 'vespa'];
  for (const id of ids) {
    batch1Stats[id] = rebuildBatch1Boss3D(id);
  }
}

console.log(JSON.stringify({
  ok: true,
  elapsedSec: Number(((Date.now() - t0) / 1000).toFixed(2)),
  ...(frostStats ? { frost8DirA01F5: frostStats } : {}),
  ...(linaStats ? { lina3D: linaStats } : {}),
  ...(!frostOnly && !linaOnly ? { batch1_3D: batch1Stats } : {})
}, null, 2));
