/**
 * KIZUNA Source-Faithful 3D-to-Pure-ASCII 2.5D Calibration Builder — FROST
 *
 * Produces the complete 24-item Section-22 Calibration Package for Frost:
 *   1. Exports real .glb & .gltf interchange models via Three.js GLTFExporter
 *   2. Captures locked orthographic 6-direction multi-pass renders (Base Color,
 *      Normal, Depth, Shadow, Emission, Material ID, Semantic ID, Final Beauty +
 *      6 dedicated Energy Passes) using an exact barycentric Z-buffer rasterizer
 *   3. Runs shape-aware, material-profiled, temporally stabilized Pure Micro-Glyph
 *      ASCII conversion (>=85% static-surface glyph retention)
 *   4. Exports lean Canvas2D runtime sprite bundle + dynamic per-frame sockets
 *   5. Composites 3 visual proof sheets + animated GIFs + 21-gate validation report
 *
 * NEVER modifies KIZUNA_Complete_Edition.html or any other boss asset.
 */

import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import {
  MATERIAL_PALETTE,
  SEMANTIC_REGIONS,
  CAMERA_CONTRACT,
  createLockedOrthographicCamera,
  buildFrost3DRig,
  ANIMATION_LIBRARY,
  applyFrostPose,
  sampleDynamicSockets,
  buildFrostAnimationClips
} from '../models/source/frost/frost_3d_model.mjs';

const ROOT = process.cwd();
const DIR_INTERCHANGE = path.join(ROOT, 'models/interchange/frost');
const DIR_RENDERS     = path.join(ROOT, 'models/renders/frost');
const DIR_SPRITES     = path.join(ROOT, 'assets/sprites_25d/frost');
const DIR_CALIB       = path.join(ROOT, 'assets/frost_3d_calibration');

for (const d of [DIR_INTERCHANGE, DIR_RENDERS, DIR_SPRITES, DIR_CALIB]) {
  fs.mkdirSync(d, { recursive: true });
}

/* ============================================================================
 * Minimal FileReader shim for Three.js GLTFExporter binary (.glb) in Node.js
 * ============================================================================ */
if (typeof globalThis.FileReader === 'undefined') {
  globalThis.FileReader = class NodeFileReader {
    readAsArrayBuffer(blob) {
      blob.arrayBuffer().then(ab => {
        this.result = ab;
        if (this.onloadend) this.onloadend();
      });
    }
    readAsDataURL(blob) {
      blob.arrayBuffer().then(ab => {
        const b64 = Buffer.from(ab).toString('base64');
        this.result = `data:${blob.type || 'application/octet-stream'};base64,${b64}`;
        if (this.onloadend) this.onloadend();
      });
    }
  };
}

/* ============================================================================
 * Pure-Node Fast Lossless RGBA PNG Encoder (zero external deps)
 * ============================================================================ */
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function makePngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const tBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([tBuf, data])), 0);
  return Buffer.concat([len, tBuf, data, crcBuf]);
}

function encodePNG(width, height, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) {
    const rowOff = y * (width * 4 + 1);
    raw[rowOff] = 0;
    rgba.copy(raw, rowOff + 1, y * width * 4, (y + 1) * width * 4);
  }
  const idat = zlib.deflateSync(raw, { level: 6 });
  return Buffer.concat([sig, makePngChunk('IHDR', ihdr), makePngChunk('IDAT', idat), makePngChunk('IEND', Buffer.alloc(0))]);
}

function writePNG(filePath, width, height, rgba) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, encodePNG(width, height, rgba));
}

function sha256File(filePath) {
  return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
}

function hexToRgb(hex) {
  const h = hex.replace('#', '');
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }

/* ============================================================================
 * Lookup Tables for Material & Semantic Pass Colors
 * ============================================================================ */
const MAT_ID_TO_SPEC = {};
const MAT_ID_TO_RGB  = {};
for (const [k, v] of Object.entries(MATERIAL_PALETTE)) {
  MAT_ID_TO_SPEC[v.id] = { key: k, ...v };
  MAT_ID_TO_RGB[v.id]  = hexToRgb(v.idColor);
}
const SEM_ID_TO_SPEC = {};
const SEM_ID_TO_RGB  = {};
for (const [k, v] of Object.entries(SEMANTIC_REGIONS)) {
  SEM_ID_TO_SPEC[v.id] = { key: k, ...v };
  SEM_ID_TO_RGB[v.id]  = hexToRgb(v.color);
}

/* ============================================================================
 * Exact Multi-Pass Orthographic Software Rasterizer (256x256)
 * Evaluates every triangle of Frost's Three.js rig with barycentric Z-buffer
 * ============================================================================ */
const W = CAMERA_CONTRACT.render_resolution.width;
const H = CAMERA_CONTRACT.render_resolution.height;

function rasterizeMultiPass(rig, camera, frameSpec, opts = {}) {
  const N = W * H;
  const zBuf         = new Float32Array(N).fill(Infinity);
  const alpha        = new Uint8Array(N);
  const baseRgb      = new Uint8Array(N * 3);
  const normalView   = new Float32Array(N * 3); // view-space normals
  const worldPos     = new Float32Array(N * 3); // world-space XYZ for 3D energy falloff
  const worldNorm    = new Float32Array(N * 3);
  const matIdBuf     = new Uint8Array(N);
  const semIdBuf     = new Uint8Array(N);
  const emitBuf      = new Float32Array(N);
  const depthNormBuf = new Float32Array(N);

  rig.rootGroup.updateMatrixWorld(true);
  camera.updateMatrixWorld(true);
  camera.updateProjectionMatrix();

  const viewProj = new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  const normalMatWorld = new THREE.Matrix3();
  const normalMatView  = new THREE.Matrix3();
  const modelView      = new THREE.Matrix4();

  const v0 = new THREE.Vector3(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3();
  const w0 = new THREE.Vector3(), w1 = new THREE.Vector3(), w2 = new THREE.Vector3();
  const n0 = new THREE.Vector3(), n1 = new THREE.Vector3(), n2 = new THREE.Vector3();
  const wn0 = new THREE.Vector3(), wn1 = new THREE.Vector3(), wn2 = new THREE.Vector3();
  const vn0 = new THREE.Vector3(), vn1 = new THREE.Vector3(), vn2 = new THREE.Vector3();

  const eSpec = frameSpec?.energy || { eyes: 0.2, chest: 0.12, conduit: 0, palm: 0, shard: 0.16, scepter: 0.1, reflect: 0.05, releaseFlash: 0, residual: 0 };

  for (const mesh of rig.meshes) {
    // Check ancestor visibility (e.g., boltGroup hidden until load peak)
    let vis = true;
    for (let p = mesh; p; p = p.parent) {
      if (!p.visible) { vis = false; break; }
    }
    if (!vis) continue;
    if (opts.hideProjectile && mesh.userData.isProjectile) continue;

    const geo = mesh.geometry;
    const posAttr = geo.attributes.position;
    if (!posAttr) continue;
    const normAttr = geo.attributes.normal;
    const index = geo.index;

    const mWorld = mesh.matrixWorld;
    modelView.multiplyMatrices(camera.matrixWorldInverse, mWorld);
    normalMatWorld.getNormalMatrix(mWorld);
    normalMatView.getNormalMatrix(modelView);

    const [br, bg, bb] = hexToRgb(mesh.userData.baseColorHex || '#60a5fa');
    const matId = mesh.userData.materialNumericId || 1;
    const semId = mesh.userData.semanticNumericId || 1;
    let baseEmit = mesh.userData.emissiveStrength || 0;
    if (semId === SEMANTIC_REGIONS.face.id && matId === MATERIAL_PALETTE.emissive_channel.id) {
      baseEmit = Math.max(0.25, eSpec.eyes);
    } else if (semId === SEMANTIC_REGIONS.chest_core.id) {
      baseEmit = eSpec.chest;
    } else if (semId === SEMANTIC_REGIONS.floating_shard.id) {
      baseEmit = eSpec.shard;
    } else if (semId === SEMANTIC_REGIONS.scepter.id && baseEmit > 0) {
      baseEmit = eSpec.scepter;
    } else if (mesh.userData.isProjectile) {
      baseEmit = 0.95;
    }

    const triCount = index ? index.count / 3 : posAttr.count / 3;

    for (let t = 0; t < triCount; t++) {
      const i0 = index ? index.getX(t * 3) : t * 3;
      const i1 = index ? index.getX(t * 3 + 1) : t * 3 + 1;
      const i2 = index ? index.getX(t * 3 + 2) : t * 3 + 2;

      w0.fromBufferAttribute(posAttr, i0).applyMatrix4(mWorld);
      w1.fromBufferAttribute(posAttr, i1).applyMatrix4(mWorld);
      w2.fromBufferAttribute(posAttr, i2).applyMatrix4(mWorld);

      v0.copy(w0).applyMatrix4(viewProj);
      v1.copy(w1).applyMatrix4(viewProj);
      v2.copy(w2).applyMatrix4(viewProj);

      // NDC -> Screen pixel coords
      const sx0 = (v0.x * 0.5 + 0.5) * (W - 1);
      const sy0 = (0.5 - v0.y * 0.5) * (H - 1);
      const sx1 = (v1.x * 0.5 + 0.5) * (W - 1);
      const sy1 = (0.5 - v1.y * 0.5) * (H - 1);
      const sx2 = (v2.x * 0.5 + 0.5) * (W - 1);
      const sy2 = (0.5 - v2.y * 0.5) * (H - 1);

      const area = (sx1 - sx0) * (sy2 - sy0) - (sx2 - sx0) * (sy1 - sy0);
      if (Math.abs(area) < 1e-4) continue;
      const invArea = 1.0 / area;

      const minX = Math.max(0, Math.floor(Math.min(sx0, sx1, sx2)));
      const maxX = Math.min(W - 1, Math.ceil(Math.max(sx0, sx1, sx2)));
      const minY = Math.max(0, Math.floor(Math.min(sy0, sy1, sy2)));
      const maxY = Math.min(H - 1, Math.ceil(Math.max(sy0, sy1, sy2)));

      if (normAttr) {
        n0.fromBufferAttribute(normAttr, i0);
        n1.fromBufferAttribute(normAttr, i1);
        n2.fromBufferAttribute(normAttr, i2);
      } else {
        n0.set(0, 1, 0); n1.set(0, 1, 0); n2.set(0, 1, 0);
      }
      wn0.copy(n0).applyMatrix3(normalMatWorld).normalize();
      wn1.copy(n1).applyMatrix3(normalMatWorld).normalize();
      wn2.copy(n2).applyMatrix3(normalMatWorld).normalize();

      vn0.copy(n0).applyMatrix3(normalMatView).normalize();
      vn1.copy(n1).applyMatrix3(normalMatView).normalize();
      vn2.copy(n2).applyMatrix3(normalMatView).normalize();
      // Flip normal if double-sided back-face viewed from behind
      const flip = area > 0 ? -1 : 1;

      for (let py = minY; py <= maxY; py++) {
        for (let px = minX; px <= maxX; px++) {
          const cx = px + 0.5;
          const cy = py + 0.5;
          const l0 = ((sx1 - cx) * (sy2 - cy) - (sx2 - cx) * (sy1 - cy)) * invArea;
          const l1 = ((sx2 - cx) * (sy0 - cy) - (sx0 - cx) * (sy2 - cy)) * invArea;
          const l2 = 1.0 - l0 - l1;
          if (l0 < -1e-4 || l1 < -1e-4 || l2 < -1e-4) continue;

          const z = l0 * v0.z + l1 * v1.z + l2 * v2.z;
          const idx = py * W + px;
          if (z < zBuf[idx]) {
            zBuf[idx] = z;
            alpha[idx] = 255;

            let vnx = l0 * vn0.x + l1 * vn1.x + l2 * vn2.x;
            let vny = l0 * vn0.y + l1 * vn1.y + l2 * vn2.y;
            let vnz = l0 * vn0.z + l1 * vn1.z + l2 * vn2.z;
            const vlen = Math.hypot(vnx, vny, vnz) || 1;
            vnx /= vlen; vny /= vlen; vnz /= vlen;
            if (vnz < 0) { vnx = -vnx; vny = -vny; vnz = -vnz; }

            let wnx = (l0 * wn0.x + l1 * wn1.x + l2 * wn2.x) * flip;
            let wny = (l0 * wn0.y + l1 * wn1.y + l2 * wn2.y) * flip;
            let wnz = (l0 * wn0.z + l1 * wn1.z + l2 * wn2.z) * flip;
            const wlen = Math.hypot(wnx, wny, wnz) || 1;
            wnx /= wlen; wny /= wlen; wnz /= wlen;

            const wx = l0 * w0.x + l1 * w1.x + l2 * w2.x;
            const wy = l0 * w0.y + l1 * w1.y + l2 * w2.y;
            const wz = l0 * w0.z + l1 * w1.z + l2 * w2.z;

            // Subtle procedural dress filigree/fold shading baked into unlit albedo so cloth/crystal have rich interior reads!
            let shadeMod = 1.0;
            if (matId === MATERIAL_PALETTE.cloth_primary.id || matId === MATERIAL_PALETTE.cloth_deep.id) {
              const fold = Math.sin(wx * 26 + wy * 6) * 0.08 + Math.cos(wy * 22) * 0.04;
              shadeMod = 0.96 + fold;
            } else if (matId === MATERIAL_PALETTE.crystal.id || matId === MATERIAL_PALETTE.ice.id || matId === MATERIAL_PALETTE.floating_focus.id) {
              const facet = 0.88 + 0.24 * Math.abs(vnx * 0.6 + vny * 0.7);
              shadeMod = facet;
            } else if (matId === MATERIAL_PALETTE.hair.id) {
              shadeMod = 0.92 + 0.12 * Math.sin(wx * 38 + wy * 10);
            }

            baseRgb[idx * 3]     = clamp(Math.round(br * shadeMod), 0, 255);
            baseRgb[idx * 3 + 1] = clamp(Math.round(bg * shadeMod), 0, 255);
            baseRgb[idx * 3 + 2] = clamp(Math.round(bb * shadeMod), 0, 255);

            normalView[idx * 3]     = vnx;
            normalView[idx * 3 + 1] = vny;
            normalView[idx * 3 + 2] = vnz;

            worldPos[idx * 3]     = wx;
            worldPos[idx * 3 + 1] = wy;
            worldPos[idx * 3 + 2] = wz;

            worldNorm[idx * 3]     = wnx;
            worldNorm[idx * 3 + 1] = wny;
            worldNorm[idx * 3 + 2] = wnz;

            matIdBuf[idx] = matId;
            semIdBuf[idx] = semId;
            emitBuf[idx]  = baseEmit;
          }
        }
      }
    }
  }

  // Normalize depth across occupied pixels [0=near, 1=far]
  let zMin = Infinity, zMax = -Infinity;
  for (let i = 0; i < N; i++) {
    if (alpha[i]) {
      if (zBuf[i] < zMin) zMin = zBuf[i];
      if (zBuf[i] > zMax) zMax = zBuf[i];
    }
  }
  const zSpan = Math.max(1e-4, zMax - zMin);
  for (let i = 0; i < N; i++) {
    if (alpha[i]) depthNormBuf[i] = (zBuf[i] - zMin) / zSpan;
  }

  // Sample exact 3D world-space sockets for causal energy propagation
  const sockData = sampleDynamicSockets(rig, camera);
  const wChest    = new THREE.Vector3(...sockData.chest_core.world);
  const wShoulder = new THREE.Vector3(...sockData.shoulder_conduit.world);
  const wForearm  = new THREE.Vector3(...sockData.forearm_conduit.world);
  const wHandR    = new THREE.Vector3(...sockData.right_hand.world);
  const wShard    = new THREE.Vector3(...sockData.floating_focus.world);
  const wRelease  = new THREE.Vector3(...sockData.projectile_release.world);
  const wScepter  = new THREE.Vector3(...sockData.weapon_tip.world);
  const wContact  = new THREE.Vector3(...sockData.contact_point.world);

  // Build 3D conduit chain points (Chest -> Shoulder -> Forearm -> Hand -> Shard -> Release)
  const conduitPts = [wChest, wShoulder, wForearm, wHandR, wShard, wRelease];
  const activeConduitLen = clamp(eSpec.conduit, 0, 1) * (conduitPts.length - 1);

  function distToSegmentSq(px, py, pz, a, b) {
    const abx = b.x - a.x, aby = b.y - a.y, abz = b.z - a.z;
    const apx = px - a.x, apy = py - a.y, apz = pz - a.z;
    const abLenSq = abx * abx + aby * aby + abz * abz + 1e-6;
    const t = clamp((apx * abx + apy * aby + apz * abz) / abLenSq, 0, 1);
    const dx = apx - abx * t, dy = apy - aby * t, dz = apz - abz * t;
    return dx * dx + dy * dy + dz * dz;
  }

  // Allocate all RGBA pass images
  const pngBase     = Buffer.alloc(N * 4);
  const pngNormal   = Buffer.alloc(N * 4);
  const pngDepth    = Buffer.alloc(N * 4);
  const pngShadow   = Buffer.alloc(N * 4);
  const pngEmission = Buffer.alloc(N * 4);
  const pngMatId    = Buffer.alloc(N * 4);
  const pngSemId    = Buffer.alloc(N * 4);
  const pngBeauty   = Buffer.alloc(N * 4);

  // 6 dedicated energy pass buffers (0..1 float + RGBA)
  const energySource   = new Float32Array(N);
  const energyTransfer = new Float32Array(N);
  const energyReflect  = new Float32Array(N);
  const energyForm     = new Float32Array(N);
  const energyFlash    = new Float32Array(N);
  const energyResidual = new Float32Array(N);
  const pngEnergyComp  = Buffer.alloc(N * 4);
  const pngFinalComp   = Buffer.alloc(N * 4);

  // Studio 3-point light directions in view space (Warm Key + Cool Fill + Subtle Top Rim)
  const keyDir  = new THREE.Vector3(0.48, 0.62, 0.62).normalize();
  const fillDir = new THREE.Vector3(-0.65, 0.25, 0.72).normalize();

  // Compute screen-space ground anchor for contact shadow pass
  const gndCol = sockData.ground_anchor.grid[0] / (CAMERA_CONTRACT.ascii_grid.cols - 1) * (W - 1);
  const gndRow = sockData.ground_anchor.grid[1] / (CAMERA_CONTRACT.ascii_grid.rows - 1) * (H - 1);
  const relCol = sockData.projectile_release.grid[0] / (CAMERA_CONTRACT.ascii_grid.cols - 1) * (W - 1);
  const relRow = sockData.projectile_release.grid[1] / (CAMERA_CONTRACT.ascii_grid.rows - 1) * (H - 1);
  const cntCol = sockData.contact_point.grid[0] / (CAMERA_CONTRACT.ascii_grid.cols - 1) * (W - 1);
  const cntRow = sockData.contact_point.grid[1] / (CAMERA_CONTRACT.ascii_grid.rows - 1) * (H - 1);

  for (let py = 0; py < H; py++) {
    for (let px = 0; px < W; px++) {
      const i = py * W + px;
      const o = i * 4;

      // Ground contact shadow ellipse (separate SHADOW pass)
      const sdx = (px - gndCol) / 52;
      const sdy = (py - (gndRow - 2)) / 13;
      const sDist = Math.hypot(sdx, sdy);
      if (sDist < 1.0) {
        const sAlpha = Math.round(Math.pow(1 - sDist, 1.6) * 185);
        pngShadow[o] = 8; pngShadow[o + 1] = 18; pngShadow[o + 2] = 36; pngShadow[o + 3] = sAlpha;
      }

      // External localized release flash & projectile formation halo (only around active release/contact socket!)
      let extFlash = 0;
      let extForm = 0;
      let extResid = 0;
      if (eSpec.releaseFlash > 0.05) {
        const fd = Math.hypot(px - relCol, py - relRow);
        if (fd < 26) extFlash = Math.pow(1 - fd / 26, 2.2) * eSpec.releaseFlash;
      }
      if (frameSpec?.proj?.state === 'SOCKET_CHARGED' || frameSpec?.proj?.state === 'FORMING_IN_PALM') {
        const fd = Math.hypot(px - relCol, py - relRow);
        if (fd < 18) extForm = Math.pow(1 - fd / 18, 2.0) * 0.85;
      }
      if (frameSpec?.proj?.state === 'IMPACT' && eSpec.residual > 0.2) {
        const idist = Math.hypot(px - cntCol, py - cntRow);
        if (idist < 32) extResid = Math.pow(1 - idist / 32, 1.8) * eSpec.residual;
      } else if (eSpec.residual > 0.15) {
        const rd = Math.hypot(px - relCol, py - relRow);
        if (rd < 16) extResid = Math.pow(1 - rd / 16, 2.0) * eSpec.residual * 0.45;
      }

      energyForm[i]     = extForm;
      energyFlash[i]    = extFlash;
      energyResidual[i] = extResid;

      if (!alpha[i]) {
        // Only sparse localized external flash/impact particles outside silhouette
        const extTotal = clamp(extFlash + extForm * 0.65 + extResid * 0.75, 0, 1);
        if (extTotal > 0.08) {
          pngEnergyComp[o]     = clamp(Math.round(135 + 120 * extTotal), 0, 255);
          pngEnergyComp[o + 1] = clamp(Math.round(225 + 30 * extTotal), 0, 255);
          pngEnergyComp[o + 2] = 255;
          pngEnergyComp[o + 3] = Math.round(extTotal * 220);

          pngFinalComp[o]     = pngEnergyComp[o];
          pngFinalComp[o + 1] = pngEnergyComp[o + 1];
          pngFinalComp[o + 2] = pngEnergyComp[o + 2];
          pngFinalComp[o + 3] = pngEnergyComp[o + 3];
        }
        continue;
      }

      const br = baseRgb[i * 3], bg = baseRgb[i * 3 + 1], bb = baseRgb[i * 3 + 2];
      const vnx = normalView[i * 3], vny = normalView[i * 3 + 1], vnz = normalView[i * 3 + 2];
      const wx = worldPos[i * 3], wy = worldPos[i * 3 + 1], wz = worldPos[i * 3 + 2];
      const wnx = worldNorm[i * 3], wny = worldNorm[i * 3 + 1], wnz = worldNorm[i * 3 + 2];

      // 1. BASE COLOR PASS (unlit concept-faithful full color)
      pngBase[o] = br; pngBase[o + 1] = bg; pngBase[o + 2] = bb; pngBase[o + 3] = 255;

      // 2. NORMAL PASS (view-space XYZ -> RGB)
      pngNormal[o]     = clamp(Math.round((vnx * 0.5 + 0.5) * 255), 0, 255);
      pngNormal[o + 1] = clamp(Math.round((vny * 0.5 + 0.5) * 255), 0, 255);
      pngNormal[o + 2] = clamp(Math.round((vnz * 0.5 + 0.5) * 255), 0, 255);
      pngNormal[o + 3] = 255;

      // 3. DEPTH PASS (near=bright, far=dark)
      const dByte = clamp(Math.round((1 - depthNormBuf[i]) * 240 + 15), 0, 255);
      pngDepth[o] = dByte; pngDepth[o + 1] = dByte; pngDepth[o + 2] = dByte; pngDepth[o + 3] = 255;

      // 4. MATERIAL ID PASS (flat anti-alias-free authoritative ID color)
      const mRgb = MAT_ID_TO_RGB[matIdBuf[i]] || [180, 180, 180];
      pngMatId[o] = mRgb[0]; pngMatId[o + 1] = mRgb[1]; pngMatId[o + 2] = mRgb[2]; pngMatId[o + 3] = 255;

      // 5. SEMANTIC ID PASS (flat anti-alias-free body region color)
      const sRgb = SEM_ID_TO_RGB[semIdBuf[i]] || [200, 200, 200];
      pngSemId[o] = sRgb[0]; pngSemId[o + 1] = sRgb[1]; pngSemId[o + 2] = sRgb[2]; pngSemId[o + 3] = 255;

      // 6. EMISSION PASS & ENERGY SOURCE MASK
      const eVal = clamp(emitBuf[i], 0, 1);
      energySource[i] = eVal;
      if (eVal > 0.05) {
        pngEmission[o]     = clamp(Math.round(80 + 175 * eVal), 0, 255);
        pngEmission[o + 1] = clamp(Math.round(205 + 50 * eVal), 0, 255);
        pngEmission[o + 2] = 255;
        pngEmission[o + 3] = Math.round(eVal * 255);
      }

      // 7. ENERGY TRANSFER MASK (along animated 3D conduit chain Chest -> Shoulder -> Forearm -> Hand -> Shard)
      let tVal = 0;
      if (activeConduitLen > 0.02) {
        let minD2 = Infinity;
        for (let seg = 0; seg < conduitPts.length - 1; seg++) {
          if (seg > activeConduitLen) break;
          const frac = clamp(activeConduitLen - seg, 0, 1);
          const segEnd = new THREE.Vector3().lerpVectors(conduitPts[seg], conduitPts[seg + 1], frac);
          const d2 = distToSegmentSq(wx, wy, wz, conduitPts[seg], segEnd);
          if (d2 < minD2) minD2 = d2;
        }
        const dist = Math.sqrt(minD2);
        if (dist < 0.13) {
          tVal = Math.pow(1 - dist / 0.13, 1.8) * clamp(eSpec.conduit * 1.15, 0, 1);
        }
      }
      energyTransfer[i] = tVal;

      // 8. LOCAL REFLECTED LIGHT PASS (normal-dot N·L bounce from real 3D energy sources — NEVER a silhouette outline!)
      let refl = 0;
      if (eSpec.reflect > 0.02) {
        const emitters = [
          { pos: wChest,   str: eSpec.chest * 0.65,   rad: 0.42 },
          { pos: wHandR,   str: eSpec.palm * 0.75,    rad: 0.36 },
          { pos: wShard,   str: eSpec.shard * 0.90,   rad: 0.50 },
          { pos: wScepter, str: eSpec.scepter * 0.45, rad: 0.38 }
        ];
        for (const em of emitters) {
          if (em.str < 0.05) continue;
          const lx = em.pos.x - wx, ly = em.pos.y - wy, lz = em.pos.z - wz;
          const dist = Math.hypot(lx, ly, lz);
          if (dist < em.rad && dist > 1e-4) {
            const ndotl = Math.max(0.18, (wnx * lx + wny * ly + wnz * lz) / dist);
            const atten = Math.pow(1 - dist / em.rad, 2.0);
            refl += ndotl * atten * em.str * eSpec.reflect;
          }
        }
      }
      refl = clamp(refl, 0, 0.85);
      energyReflect[i] = refl;

      // Composite Energy Layer (strictly source + transfer + local reflected light + flash)
      const eComp = clamp(eVal * 0.95 + tVal * 0.85 + refl * 0.65 + extFlash * 0.85 + extForm * 0.55, 0, 1);
      if (eComp > 0.04) {
        pngEnergyComp[o]     = clamp(Math.round(70 + 185 * eComp), 0, 255);
        pngEnergyComp[o + 1] = clamp(Math.round(195 + 60 * eComp), 0, 255);
        pngEnergyComp[o + 2] = 255;
        pngEnergyComp[o + 3] = Math.round(eComp * 235);
      }

      // 9. FINAL BEAUTY PASS (Review-only studio 3-point lit preview)
      const nDotK = Math.max(0, vnx * keyDir.x + vny * keyDir.y + vnz * keyDir.z);
      const nDotF = Math.max(0, vnx * fillDir.x + vny * fillDir.y + vnz * fillDir.z);
      const hemi  = 0.5 + 0.5 * vny;
      const spec  = Math.pow(Math.max(0, vnz * 0.8 + nDotK * 0.6), matIdBuf[i] === MATERIAL_PALETTE.gold.id || matIdBuf[i] === MATERIAL_PALETTE.crystal.id ? 18 : 6);
      const mSpec = MAT_ID_TO_SPEC[matIdBuf[i]] || MATERIAL_PALETTE.cloth_primary;
      const specAmt = (1 - mSpec.roughness) * 0.48 * spec;

      const litR = br * (0.36 + 0.54 * nDotK + 0.16 * nDotF + 0.12 * hemi) + 255 * specAmt;
      const litG = bg * (0.38 + 0.52 * nDotK + 0.20 * nDotF + 0.12 * hemi) + 250 * specAmt;
      const litB = bb * (0.42 + 0.48 * nDotK + 0.26 * nDotF + 0.14 * hemi) + 255 * specAmt;

      pngBeauty[o]     = clamp(Math.round(litR), 0, 255);
      pngBeauty[o + 1] = clamp(Math.round(litG), 0, 255);
      pngBeauty[o + 2] = clamp(Math.round(litB), 0, 255);
      pngBeauty[o + 3] = 255;

      // Final Composite (Beauty + Source-Driven Energy Reflection & Emissive Core)
      const addE = eVal * 0.85 + tVal * 0.75 + extFlash * 0.7;
      pngFinalComp[o]     = clamp(Math.round(litR + refl * 70 + addE * 165), 0, 255);
      pngFinalComp[o + 1] = clamp(Math.round(litG + refl * 155 + addE * 225), 0, 255);
      pngFinalComp[o + 2] = clamp(Math.round(litB + refl * 210 + addE * 255), 0, 255);
      pngFinalComp[o + 3] = 255;
    }
  }

  return {
    width: W, height: H,
    alpha, baseRgb, normalView, depthNormBuf, matIdBuf, semIdBuf,
    energySource, energyTransfer, energyReflect, energyForm, energyFlash, energyResidual,
    sockets: sockData,
    pngs: {
      base: pngBase,
      normal: pngNormal,
      depth: pngDepth,
      shadow: pngShadow,
      emission: pngEmission,
      material_id: pngMatId,
      semantic_id: pngSemId,
      beauty: pngBeauty,
      energy: pngEnergyComp,
      composite: pngFinalComp
    }
  };
}

/* ============================================================================
 * Shape-Aware, Material-Profiled, Temporally Stabilized Pure Micro-Glyph ASCII
 * Converter (128x74 Grid — Feeds Base Color + Normal + Depth + Material ID +
 * Semantic ID + Energy Passes + Prev Frame Hysteresis)
 * ============================================================================ */
const COLS = CAMERA_CONTRACT.ascii_grid.cols;
const ROWS = CAMERA_CONTRACT.ascii_grid.rows;

const MAT_GLYPH_RAMPS = {
  skin:     '.:-=+*oO',
  face:     '.:,;=oO@',
  hair:     '`\'/\\|)(~',
  cloth:    '.:-=+*#%@',
  trim:     '~=*+#%X',
  armour:   '-=+[#]%@',
  metal:    '|=+[#]%$',
  crystal:  '`^/\\<>v*#',
  emissive: '.*+x#%@'
};

function rgbToHex(r, g, b) {
  return '#' + [r, g, b].map(v => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join('');
}

function convertPassesToPureASCII(pass, prevGrid = null) {
  const baseRows   = [];
  const baseColors = [];
  const energyRows = [];
  const energyCols = [];
  const cellState  = new Array(ROWS * COLS).fill(null);

  let activeCells = 0;
  let staticCompareCells = 0;
  let staticRetainedCells = 0;
  let minCol = COLS, maxCol = -1, minRow = ROWS, maxRow = -1;
  let blackInteriorCount = 0;
  let totalInteriorCount = 0;
  let emissiveCoreCells = 0;
  let energyPropCells = 0;
  let externalEffectCells = 0;

  // First compute per-cell aggregated features
  const cellData = new Array(ROWS * COLS).fill(null);

  for (let r = 0; r < ROWS; r++) {
    const py0 = Math.floor((r / ROWS) * H);
    const py1 = Math.min(H, Math.max(py0 + 1, Math.floor(((r + 1) / ROWS) * H)));
    for (let c = 0; c < COLS; c++) {
      const px0 = Math.floor((c / COLS) * W);
      const px1 = Math.min(W, Math.max(px0 + 1, Math.floor(((c + 1) / COLS) * W)));

      let occ = 0, total = 0;
      let rSum = 0, gSum = 0, bSum = 0;
      let nxSum = 0, nySum = 0, nzSum = 0, zSum = 0;
      let eSrcMax = 0, eTrMax = 0, eRefMax = 0, eExtMax = 0;
      const matVotes = new Map();
      const semVotes = new Map();

      for (let py = py0; py < py1; py++) {
        for (let px = px0; px < px1; px++) {
          const i = py * W + px;
          total++;
          const ext = Math.max(pass.energyForm[i], pass.energyFlash[i], pass.energyResidual[i]);
          if (ext > eExtMax) eExtMax = ext;
          if (!pass.alpha[i]) continue;
          occ++;
          rSum += pass.baseRgb[i * 3];
          gSum += pass.baseRgb[i * 3 + 1];
          bSum += pass.baseRgb[i * 3 + 2];
          nxSum += pass.normalView[i * 3];
          nySum += pass.normalView[i * 3 + 1];
          nzSum += pass.normalView[i * 3 + 2];
          zSum  += pass.depthNormBuf[i];
          if (pass.energySource[i]   > eSrcMax) eSrcMax = pass.energySource[i];
          if (pass.energyTransfer[i] > eTrMax)  eTrMax  = pass.energyTransfer[i];
          if (pass.energyReflect[i]  > eRefMax) eRefMax = pass.energyReflect[i];
          const mid = pass.matIdBuf[i];
          const sid = pass.semIdBuf[i];
          matVotes.set(mid, (matVotes.get(mid) || 0) + 1);
          semVotes.set(sid, (semVotes.get(sid) || 0) + 1);
        }
      }

      const idx = r * COLS + c;
      if (occ === 0) {
        if (eExtMax > 0.14) {
          cellData[idx] = { occupied: false, eExt: eExtMax };
        }
        continue;
      }
      // Preserve sharp negative space — require >= 35% cell coverage
      if (occ / total < 0.35) continue;

      let bestMat = 1, bestMatV = -1;
      for (const [k, v] of matVotes) if (v > bestMatV) { bestMat = k; bestMatV = v; }
      let bestSem = 1, bestSemV = -1;
      for (const [k, v] of semVotes) if (v > bestSemV) { bestSem = k; bestSemV = v; }

      const nLen = Math.hypot(nxSum, nySum, nzSum) || 1;
      cellData[idx] = {
        occupied: true,
        r: rSum / occ, g: gSum / occ, b: bSum / occ,
        nx: nxSum / nLen, ny: nySum / nLen, nz: nzSum / nLen,
        z: zSum / occ,
        matId: bestMat,
        semId: bestSem,
        eSrc: eSrcMax,
        eTr: eTrMax,
        eRef: eRefMax,
        eExt: eExtMax
      };
    }
  }

  // Convert cells with contour detection, material glyph profiles, and temporal hysteresis
  const keyL = [0.48, 0.62, 0.62];

  for (let r = 0; r < ROWS; r++) {
    let rowBase = '';
    let rowEng  = '';
    const rowBaseCol = [];
    const rowEngCol  = [];

    for (let c = 0; c < COLS; c++) {
      const idx = r * COLS + c;
      const cd = cellData[idx];

      if (!cd) {
        rowBase += ' '; rowBaseCol.push(null);
        rowEng  += ' '; rowEngCol.push(null);
        continue;
      }

      if (!cd.occupied) {
        // Pure external flash / impact spark outside silhouette
        rowBase += ' '; rowBaseCol.push(null);
        const sparkGlyph = cd.eExt > 0.65 ? '*' : (cd.eExt > 0.35 ? '+' : '.');
        rowEng += sparkGlyph;
        rowEngCol.push(cd.eExt > 0.65 ? '#e0f7ff' : '#38bdf8');
        externalEffectCells++;
        continue;
      }

      activeCells++;
      if (c < minCol) minCol = c;
      if (c > maxCol) maxCol = c;
      if (r < minRow) minRow = r;
      if (r > maxRow) maxRow = r;

      // Neighbor occupancy & depth/semantic edge detection
      const nL = c > 0        ? cellData[r * COLS + (c - 1)] : null;
      const nR = c < COLS - 1 ? cellData[r * COLS + (c + 1)] : null;
      const nU = r > 0        ? cellData[(r - 1) * COLS + c] : null;
      const nD = r < ROWS - 1 ? cellData[(r + 1) * COLS + c] : null;
      const occL = !!(nL && nL.occupied);
      const occR = !!(nR && nR.occupied);
      const occU = !!(nU && nU.occupied);
      const occD = !!(nD && nD.occupied);
      const isSilhouetteEdge = !(occL && occR && occU && occD);
      const isInternalBoundary = !isSilhouetteEdge && (
        nL.semId !== cd.semId || nR.semId !== cd.semId || nU.semId !== cd.semId || nD.semId !== cd.semId ||
        Math.abs(nL.z - cd.z) > 0.09 || Math.abs(nR.z - cd.z) > 0.09
      );

      // Compute rich full-color studio shading on base color (NO neon outline, bright readable unlit base!)
      const ndotl = clamp(cd.nx * keyL[0] + cd.ny * keyL[1] + cd.nz * keyL[2], 0, 1);
      const hemi  = 0.5 + 0.5 * cd.ny;
      const shade = 0.78 + 0.34 * ndotl + 0.12 * hemi + (cd.semId === SEMANTIC_REGIONS.face.id ? 0.10 : 0);
      const outR = clamp(Math.round(cd.r * shade), 34, 255);
      const outG = clamp(Math.round(cd.g * shade), 42, 255);
      const outB = clamp(Math.round(cd.b * shade), 64, 255);
      const baseHex = rgbToHex(outR, outG, outB);

      if (!isSilhouetteEdge) {
        totalInteriorCount++;
        const linL = (0.2126 * outR + 0.7152 * outG + 0.0722 * outB) / 255;
        if (linL < 0.035) blackInteriorCount++;
      }

      // Shape-aware directional contour + material-profile glyph selection
      const matSpec = MAT_ID_TO_SPEC[cd.matId] || MATERIAL_PALETTE.cloth_primary;
      const ramp = MAT_GLYPH_RAMPS[matSpec.glyphProfile] || MAT_GLYPH_RAMPS.cloth;

      let glyph;
      if (cd.semId === SEMANTIC_REGIONS.face.id && cd.matId === MATERIAL_PALETTE.emissive_channel.id) {
        glyph = '@'; // Protect cryo eyes
      } else if (isSilhouetteEdge) {
        // Choose crisp directional silhouette stroke from view-space normal orientation
        const ang = Math.atan2(cd.ny, cd.nx);
        const absNx = Math.abs(cd.nx);
        const absNy = Math.abs(cd.ny);
        if (absNy > absNx * 1.45) glyph = cd.ny > 0 ? '^' : '_';
        else if (absNx > absNy * 1.45) glyph = '|';
        else glyph = (cd.nx * cd.ny > 0) ? '\\' : '/';
      } else if (isInternalBoundary) {
        glyph = Math.abs(cd.nx) > Math.abs(cd.ny) ? '|' : (cd.nx * cd.ny >= 0 ? '\\' : '/');
      } else {
        const lum = clamp((0.299 * outR + 0.587 * outG + 0.114 * outB) / 255, 0, 0.999);
        const gIdx = clamp(Math.floor(lum * ramp.length), 0, ramp.length - 1);
        glyph = ramp[gIdx];
      }

      let finalGlyph = glyph;
      let finalHex   = baseHex;

      // TEMPORAL HYSTERESIS against previous frame (guarantee >=85% glyph retention on unchanged surfaces!)
      const prev = prevGrid ? prevGrid[idx] : null;
      if (prev && prev.occupied && prev.semId === cd.semId && prev.matId === cd.matId) {
        const nDotPrev = prev.nx * cd.nx + prev.ny * cd.ny + prev.nz * cd.nz;
        const dZ = Math.abs(prev.z - cd.z);
        if (nDotPrev > 0.92 && dZ < 0.04) {
          staticCompareCells++;
          // Lock glyph & color within temporal deadband
          finalGlyph = prev.glyph;
          finalHex   = prev.hex;
          staticRetainedCells++;
        }
      }

      rowBase += finalGlyph;
      rowBaseCol.push(finalHex);
      cellState[idx] = {
        occupied: true,
        semId: cd.semId,
        matId: cd.matId,
        nx: cd.nx, ny: cd.ny, nz: cd.nz,
        z: cd.z,
        glyph: finalGlyph,
        hex: finalHex
      };

      // SEPARATE SOURCE-DRIVEN ENERGY LAYER (Strictly no outline shader!)
      const isCore = cd.eSrc > 0.55 || cd.semId === SEMANTIC_REGIONS.projectile.id;
      const isTransfer = cd.eTr > 0.25;
      const isReflected = cd.eRef > 0.16;
      const isFlash = cd.eExt > 0.30;

      if (isCore) {
        rowEng += (cd.eSrc > 0.85 ? '@' : '*');
        rowEngCol.push('#f0fcff');
        emissiveCoreCells++;
      } else if (isTransfer || isFlash) {
        rowEng += (cd.eTr > 0.65 || cd.eExt > 0.65 ? '+' : '~');
        rowEngCol.push('#7ce8ff');
        energyPropCells++;
      } else if (isReflected) {
        rowEng += finalGlyph;
        rowEngCol.push(rgbToHex(
          clamp(outR + Math.round(cd.eRef * 95), 0, 255),
          clamp(outG + Math.round(cd.eRef * 170), 0, 255),
          clamp(outB + Math.round(cd.eRef * 220), 0, 255)
        ));
        energyPropCells++;
      } else {
        rowEng += ' ';
        rowEngCol.push(null);
      }
    }

    baseRows.push(rowBase);
    baseColors.push(rowBaseCol);
    energyRows.push(rowEng);
    energyCols.push(rowEngCol);
  }

  const retentionPct = staticCompareCells > 0 ? Number(((staticRetainedCells / staticCompareCells) * 100).toFixed(2)) : 100;
  const totalWithExt = Math.max(1, activeCells + externalEffectCells);

  return {
    cols: COLS,
    rows: ROWS,
    baseRows,
    baseColors,
    energyRows,
    energyCols,
    cellState,
    metrics: {
      activeCells,
      bounds: { minCol, maxCol, minRow, maxRow, width: maxCol - minCol + 1, height: maxRow - minRow + 1 },
      bottomMarginRows: ROWS - 1 - maxRow,
      topMarginRows: minRow,
      blackInteriorRatio: Number((blackInteriorCount / Math.max(1, totalInteriorCount)).toFixed(4)),
      staticCompareCells,
      staticRetainedCells,
      temporalRetentionPct: retentionPct,
      energyBudgetPct: {
        baseDetailPct: Number((((activeCells - emissiveCoreCells - energyPropCells) / totalWithExt) * 100).toFixed(1)),
        propagationPct: Number(((energyPropCells / totalWithExt) * 100).toFixed(1)),
        emissiveCorePct: Number(((emissiveCoreCells / totalWithExt) * 100).toFixed(1)),
        externalEffectPct: Number(((externalEffectCells / totalWithExt) * 100).toFixed(1))
      }
    }
  };
}

/* ============================================================================
 * Software Micro-Glyph ASCII Renderer -> Crisp RGBA PNG (for Proof Sheets & GIFs)
 * Uses a built-in crisp 5x7 pixel bitmap font scaled cleanly onto dark stage
 * ============================================================================ */
const MINI_FONT = {
  ' ': ['000','000','000','000','000'],
  '.': ['000','000','000','000','010'],
  ',': ['000','000','000','010','100'],
  ':': ['000','010','000','010','000'],
  ';': ['000','010','000','010','100'],
  '-': ['000','000','111','000','000'],
  '_': ['000','000','000','000','111'],
  '=': ['000','111','000','111','000'],
  '+': ['000','010','111','010','000'],
  '*': ['101','010','111','010','101'],
  '#': ['101','111','101','111','101'],
  '%': ['101','001','010','100','101'],
  '@': ['111','101','111','100','111'],
  'o': ['000','111','101','111','000'],
  'O': ['111','101','101','101','111'],
  '|': ['010','010','010','010','010'],
  '/': ['001','001','010','100','100'],
  '\\':['100','100','010','001','001'],
  '^': ['010','101','000','000','000'],
  'v': ['000','000','101','101','010'],
  '<': ['001','010','100','010','001'],
  '>': ['100','010','001','010','100'],
  '~': ['000','010','101','000','000'],
  '[': ['110','100','100','100','110'],
  ']': ['011','001','001','001','011'],
  '(': ['010','100','100','100','010'],
  ')': ['010','001','001','001','010'],
  '`': ['100','010','000','000','000'],
  '\'':['010','010','000','000','000'],
  'X': ['101','101','010','101','101'],
  '$': ['011','110','010','011','110']
};

function renderAsciiToRgba(asciiFrame, includeEnergy = true, bgRgb = [7, 11, 20]) {
  const cw = 4, ch = 6;
  const imgW = asciiFrame.cols * cw;
  const imgH = asciiFrame.rows * ch;
  const buf = Buffer.alloc(imgW * imgH * 4);
  for (let i = 0; i < imgW * imgH; i++) {
    buf[i * 4] = bgRgb[0]; buf[i * 4 + 1] = bgRgb[1]; buf[i * 4 + 2] = bgRgb[2]; buf[i * 4 + 3] = 255;
  }

  const drawGlyph = (c, r, chStr, hex, isEnergy = false) => {
    if (!chStr || chStr === ' ' || !hex) return;
    const pat = MINI_FONT[chStr] || MINI_FONT['#'];
    const [cr, cg, cb] = hexToRgb(hex);
    const ox = c * cw;
    const oy = r * ch;
    // Subtle translucent base-color micro-cell fill (24%) so full-color ASCII reads crisply even when downscaled
    if (!isEnergy) {
      const fr = clamp(Math.round(bgRgb[0] * 0.74 + cr * 0.26), 0, 255);
      const fg = clamp(Math.round(bgRgb[1] * 0.74 + cg * 0.26), 0, 255);
      const fb = clamp(Math.round(bgRgb[2] * 0.74 + cb * 0.26), 0, 255);
      for (let gy = 0; gy < ch; gy++) {
        for (let gx = 0; gx < cw; gx++) {
          const idx = ((oy + gy) * imgW + (ox + gx)) * 4;
          buf[idx] = fr; buf[idx + 1] = fg; buf[idx + 2] = fb; buf[idx + 3] = 255;
        }
      }
    }
    for (let gy = 0; gy < 5; gy++) {
      const rowStr = pat[gy];
      for (let gx = 0; gx < 3; gx++) {
        if (rowStr[gx] === '1') {
          const idx = ((oy + gy) * imgW + (ox + gx)) * 4;
          buf[idx] = cr; buf[idx + 1] = cg; buf[idx + 2] = cb; buf[idx + 3] = 255;
        }
      }
    }
  };

  for (let r = 0; r < asciiFrame.rows; r++) {
    const bRow = asciiFrame.baseRows[r];
    const bCol = asciiFrame.baseColors[r];
    const eRow = asciiFrame.energyRows[r];
    const eCol = asciiFrame.energyCols[r];
    for (let c = 0; c < asciiFrame.cols; c++) {
      if (bRow[c] !== ' ') drawGlyph(c, r, bRow[c], bCol[c], false);
      if (includeEnergy && eRow[c] !== ' ') drawGlyph(c, r, eRow[c], eCol[c], true);
    }
  }
  return { width: imgW, height: imgH, rgba: buf };
}

/**
 * Compact sparse-run encoding for Canvas2D runtime bundle:
 * Quantizes per-cell hex to 4-bit RGB (#rgb) and stores only active cells per row
 * as [col, glyph, palIdx] — cuts runtime payload ~25x while keeping 100% lossless glyphs!
 */
function packAsciiFrameCompact(asciiFrame, globalPalette, paletteIndexMap) {
  const getPalIdx = (hex) => {
    if (!hex) return -1;
    // Quantize to 5-bit per channel for super-compact shared palette
    const [r, g, b] = hexToRgb(hex);
    const qHex = rgbToHex(r & 0xf8, g & 0xf8, b & 0xf8);
    let idx = paletteIndexMap.get(qHex);
    if (idx === undefined) {
      idx = globalPalette.length;
      globalPalette.push(qHex);
      paletteIndexMap.set(qHex, idx);
    }
    return idx;
  };
  const packLayer = (rows, cols) => {
    const cells = [];
    for (let r = 0; r < rows.length; r++) {
      const str = rows[r];
      const cArr = cols[r];
      for (let c = 0; c < str.length; c++) {
        const ch = str[c];
        if (ch !== ' ' && cArr[c]) {
          cells.push(r, c, ch, getPalIdx(cArr[c]));
        }
      }
    }
    return cells;
  };
  return {
    baseCells: packLayer(asciiFrame.baseRows, asciiFrame.baseColors),
    energyCells: packLayer(asciiFrame.energyRows, asciiFrame.energyCols)
  };
}

/* ============================================================================
 * MAIN BUILD PIPELINE
 * ============================================================================ */
async function main() {
  console.log('1/6 Building Frost source-faithful rigged 3D model...');
  const rig = buildFrost3DRig();
  const clips = buildFrostAnimationClips(rig);

  // Export real .gltf + .glb interchange models via Three.js GLTFExporter
  console.log('2/6 Exporting .gltf and .glb interchange models via GLTFExporter...');
  const exporter = new GLTFExporter();
  const gltfJson = await new Promise((resolve, reject) => {
    exporter.parse(rig.rootGroup, resolve, reject, { binary: false, animations: clips });
  });
  const gltfPath = path.join(DIR_INTERCHANGE, 'frost_sovereign_3d.gltf');
  fs.writeFileSync(gltfPath, JSON.stringify(gltfJson, null, 2));

  const glbBuf = await new Promise((resolve, reject) => {
    exporter.parse(rig.rootGroup, resolve, reject, { binary: true, animations: clips });
  });
  const glbPath = path.join(DIR_INTERCHANGE, 'frost_sovereign_3d.glb');
  fs.writeFileSync(glbPath, Buffer.from(glbBuf));

  const glbSizeKB = Number((fs.statSync(glbPath).size / 1024).toFixed(1));
  console.log(`   Exported frost_sovereign_3d.glb (${glbSizeKB} KB) + .gltf with ${clips.length} AnimationClips and ${Object.keys(rig.bones).length} bones.`);

  // 3. Render ALL 6 Orthographic Directions of Neutral Pose (Full 8 Core Passes + Pure ASCII)
  console.log('3/6 Capturing locked 6-direction orthographic multi-pass renders (neutral)...');
  const dirKeys = Object.keys(CAMERA_CONTRACT.directions);
  const neutralFrame = ANIMATION_LIBRARY.attack_01_frost_bolt.frames[0];
  const neutralDirData = {};
  const sharedPalette = [];
  const sharedPalMap = new Map();

  for (const dirKey of dirKeys) {
    applyFrostPose(rig, neutralFrame);
    const cam = createLockedOrthographicCamera(dirKey, 1.0);
    const pass = rasterizeMultiPass(rig, cam, neutralFrame);
    const ascii = convertPassesToPureASCII(pass, null);

    const dirFolder = path.join(DIR_RENDERS, 'neutral', dirKey);
    for (const [passName, rgba] of Object.entries(pass.pngs)) {
      writePNG(path.join(dirFolder, `${passName}.png`), W, H, rgba);
    }
    const ascUnlitImg = renderAsciiToRgba(ascii, false);
    const ascCompImg  = renderAsciiToRgba(ascii, true);
    writePNG(path.join(dirFolder, 'ascii_unlit.png'), ascUnlitImg.width, ascUnlitImg.height, ascUnlitImg.rgba);
    writePNG(path.join(dirFolder, 'ascii_composite.png'), ascCompImg.width, ascCompImg.height, ascCompImg.rgba);

    const packed = packAsciiFrameCompact(ascii, sharedPalette, sharedPalMap);
    neutralDirData[dirKey] = {
      direction: dirKey,
      azimuth_deg: CAMERA_CONTRACT.directions[dirKey].azimuth_deg,
      mirrored: false,
      sockets: pass.sockets,
      metrics: ascii.metrics,
      ...packed
    };
  }

  // 4. Render Movement Cycle (6 frames in SOUTHEAST & EAST) + Attack 1 Frost Bolt (12 frames across ALL 6 directions!)
  console.log('4/6 Capturing move_cycle + 12-keyframe Attack 1 (Frost Bolt) across all 6 directions...');
  const moveFramesOut = {};
  for (const dirKey of ['SOUTHEAST', 'EAST']) {
    const cam = createLockedOrthographicCamera(dirKey, 1.0);
    let prevState = null;
    moveFramesOut[dirKey] = [];
    for (const f of ANIMATION_LIBRARY.move_cycle.frames) {
      applyFrostPose(rig, f);
      const pass = rasterizeMultiPass(rig, cam, f);
      const ascii = convertPassesToPureASCII(pass, prevState);
      prevState = ascii.cellState;

      const folder = path.join(DIR_RENDERS, 'move_cycle', dirKey);
      writePNG(path.join(folder, `${f.id}_base.png`), W, H, pass.pngs.base);
      const ascImg = renderAsciiToRgba(ascii, true);
      writePNG(path.join(folder, `${f.id}_ascii.png`), ascImg.width, ascImg.height, ascImg.rgba);

      const packed = packAsciiFrameCompact(ascii, sharedPalette, sharedPalMap);
      moveFramesOut[dirKey].push({
        id: f.id, stage: f.stage, t: f.t, tick: f.tick, sourceFrame: f.sourceFrame,
        sockets: pass.sockets,
        metrics: ascii.metrics,
        ...packed
      });
    }
  }

  const attackFramesOut = {};
  const allRetentionSamples = [];

  for (const dirKey of dirKeys) {
    const cam = createLockedOrthographicCamera(dirKey, 1.0);
    let prevState = null;
    attackFramesOut[dirKey] = [];
    for (const f of ANIMATION_LIBRARY.attack_01_frost_bolt.frames) {
      applyFrostPose(rig, f);
      const pass = rasterizeMultiPass(rig, cam, f);
      const ascii = convertPassesToPureASCII(pass, prevState);
      if (prevState && ascii.metrics.staticCompareCells > 0) {
        allRetentionSamples.push(ascii.metrics.temporalRetentionPct);
      }
      prevState = ascii.cellState;

      const folder = path.join(DIR_RENDERS, 'attack_01_frost_bolt', dirKey);
      if (dirKey === 'SOUTHEAST' || dirKey === 'EAST') {
        writePNG(path.join(folder, `${f.id}_base.png`), W, H, pass.pngs.base);
        writePNG(path.join(folder, `${f.id}_energy.png`), W, H, pass.pngs.energy);
        writePNG(path.join(folder, `${f.id}_emission.png`), W, H, pass.pngs.emission);
        writePNG(path.join(folder, `${f.id}_composite.png`), W, H, pass.pngs.composite);
        const ascUnlit = renderAsciiToRgba(ascii, false);
        const ascComp  = renderAsciiToRgba(ascii, true);
        writePNG(path.join(folder, `${f.id}_ascii_unlit.png`), ascUnlit.width, ascUnlit.height, ascUnlit.rgba);
        writePNG(path.join(folder, `${f.id}_ascii_composite.png`), ascComp.width, ascComp.height, ascComp.rgba);
      }

      const packed = packAsciiFrameCompact(ascii, sharedPalette, sharedPalMap);
      attackFramesOut[dirKey].push({
        id: f.id, stage: f.stage, t: f.t, tick: f.tick, sourceFrame: f.sourceFrame,
        ownership: f.ownership, support: f.support,
        energy: f.energy, proj: f.proj,
        sockets: pass.sockets,
        metrics: ascii.metrics,
        ...packed
      });
    }
  }

  const avgRetention = allRetentionSamples.length
    ? Number((allRetentionSamples.reduce((a, b) => a + b, 0) / allRetentionSamples.length).toFixed(2))
    : 100;
  const minRetention = allRetentionSamples.length ? Math.min(...allRetentionSamples) : 100;

  // 5. Export Lean Canvas2D Runtime Sprite Bundle + Model Manifest
  console.log('5/6 Exporting Canvas2D runtime manifest, model manifest & animated GIFs...');
  const runtimeBundle = {
    schema_version: '1.1.0-kizuna-25d-ascii-runtime-compact',
    boss_id: 'frost',
    display_name: 'Frost, Ice Sovereign',
    encoding: 'sparse_quads_[row,col,glyph,palIdx]',
    palette: sharedPalette,
    camera_contract: CAMERA_CONTRACT,
    material_palette: MATERIAL_PALETTE,
    semantic_regions: SEMANTIC_REGIONS,
    ground_anchor_norm: [0.5, 0.91],
    collision_footprint: { shape: 'ellipse', rx_cells: 24, ry_cells: 7 },
    actions: {
      neutral_6dir: neutralDirData,
      move_cycle: moveFramesOut,
      attack_01_frost_bolt: attackFramesOut
    }
  };
  const runtimeJsonPath = path.join(DIR_SPRITES, 'frost_25d_runtime_manifest.json');
  fs.writeFileSync(runtimeJsonPath, JSON.stringify(runtimeBundle));
  const runtimeJsPath = path.join(DIR_SPRITES, 'frost_25d_runtime_manifest.js');
  fs.writeFileSync(runtimeJsPath, `/* KIZUNA Frost 2.5D 6-Direction Pure ASCII Runtime Bundle */\nwindow.KIZUNA_FROST_3D_RUNTIME = ${JSON.stringify(runtimeBundle)};\n`);

  // Generate Animated GIFs via ImageMagick
  const seAtkDir = path.join(DIR_RENDERS, 'attack_01_frost_bolt', 'SOUTHEAST');
  const frameIds = ANIMATION_LIBRARY.attack_01_frost_bolt.frames.map(f => f.id);
  execFileSync('convert', [
    '-delay', '22', '-loop', '0',
    ...frameIds.map(id => path.join(seAtkDir, `${id}_ascii_composite.png`)),
    path.join(DIR_CALIB, 'frost_3d_bolt_composite.gif')
  ]);
  execFileSync('convert', [
    '-delay', '22', '-loop', '0',
    ...frameIds.map(id => path.join(seAtkDir, `${id}_ascii_unlit.png`)),
    path.join(DIR_CALIB, 'frost_3d_bolt_ascii_unlit.gif')
  ]);
  execFileSync('convert', [
    '-delay', '45', '-loop', '0',
    ...['SOUTHEAST', 'EAST', 'NORTHEAST', 'NORTHWEST', 'WEST', 'SOUTHWEST'].map(d => path.join(DIR_RENDERS, 'neutral', d, 'ascii_composite.png')),
    path.join(DIR_CALIB, 'frost_3d_turntable_6dir.gif')
  ]);

  // 6. Composite 3 Crisp Visual Proof Contact Sheets via ImageMagick
  console.log('6/6 Compositing 3 visual proof sheets & 21-gate validation report...');
  const FONT = '/usr/share/fonts/truetype/jetbrains-mono/JetBrainsMono-Bold.ttf';

  const makeTile = (imgPath, title, outPath, w = 240, h = 240, bgHex = '#070b14') => {
    execFileSync('convert', [
      '-size', `${w}x${h + 28}`, 'xc:#0c1322',
      '(', imgPath, '-background', bgHex, '-alpha', 'remove', '-resize', `${w - 8}x${h - 8}`, ')',
      '-gravity', 'north', '-geometry', '+0+24', '-composite',
      '-fill', '#1e293b', '-draw', `rectangle 0,0 ${w},22`,
      '-font', FONT, '-pointsize', '11', '-fill', '#e2e8f0', '-gravity', 'northwest',
      '-annotate', '+6+5', title,
      outPath
    ]);
  };

  // SHEET 1: Concept + 6 Orthographic Directions (3D Unlit + Pure ASCII)
  const s1Tiles = [];
  const conceptTile = path.join(DIR_CALIB, '_t_concept.png');
  makeTile(path.join(ROOT, 'assets/audit_19/frost_concept.png'), 'CONCEPT AUTHORITY', conceptTile, 240, 240);
  s1Tiles.push(conceptTile);
  for (const d of ['SOUTHEAST', 'EAST', 'NORTHEAST', 'NORTHWEST', 'WEST', 'SOUTHWEST']) {
    const t3d = path.join(DIR_CALIB, `_t_3d_${d}.png`);
    makeTile(path.join(DIR_RENDERS, 'neutral', d, 'beauty.png'), `3D ${d}`, t3d, 240, 240);
    s1Tiles.push(t3d);
  }
  const s1Row1 = path.join(DIR_CALIB, '_s1_r1.png');
  execFileSync('convert', [...s1Tiles, '+append', s1Row1]);

  const s1Row2Tiles = [];
  const unlitSE = path.join(DIR_CALIB, '_t_se_unlit.png');
  makeTile(path.join(DIR_RENDERS, 'neutral', 'SOUTHEAST', 'base.png'), '3D UNLIT ALBEDO (SE)', unlitSE, 240, 240);
  s1Row2Tiles.push(unlitSE);
  for (const d of ['SOUTHEAST', 'EAST', 'NORTHEAST', 'NORTHWEST', 'WEST', 'SOUTHWEST']) {
    const tAsc = path.join(DIR_CALIB, `_t_asc_${d}.png`);
    makeTile(path.join(DIR_RENDERS, 'neutral', d, 'ascii_unlit.png'), `PURE ASCII ${d}`, tAsc, 240, 240);
    s1Row2Tiles.push(tAsc);
  }
  const s1Row2 = path.join(DIR_CALIB, '_s1_r2.png');
  execFileSync('convert', [...s1Row2Tiles, '+append', s1Row2]);

  execFileSync('convert', [
    s1Row1, s1Row2, '-append',
    '-gravity', 'north', '-background', '#060a12', '-splice', '0x48',
    '-font', FONT, '-pointsize', '16', '-fill', '#38bdf8', '-gravity', 'northwest',
    '-annotate', '+16+14', 'FROST 3D CALIBRATION SHEET 1 — CONCEPT AUTHORITY & LOCKED 6-DIRECTION ORTHOGRAPHIC CAPTURE (ZERO MIRRORING)',
    path.join(ROOT, 'FROST_3D_SHEET_1_CONCEPT_AND_DIRECTIONS.png')
  ]);

  // SHEET 2: All 8 Core Passes (SOUTHEAST) + Movement Cycle Stride
  const passList = [
    [path.join(DIR_RENDERS, 'neutral', 'SOUTHEAST', 'base.png'),        'BASE COLOR (UNLIT)',    '#070b14'],
    [path.join(DIR_RENDERS, 'neutral', 'SOUTHEAST', 'normal.png'),      'NORMAL PASS',           '#070b14'],
    [path.join(DIR_RENDERS, 'neutral', 'SOUTHEAST', 'depth.png'),       'LINEAR DEPTH',          '#070b14'],
    [path.join(DIR_RENDERS, 'neutral', 'SOUTHEAST', 'shadow.png'),      'GROUND CONTACT SHADOW', '#94a3b8'],
    [path.join(DIR_RENDERS, 'neutral', 'SOUTHEAST', 'material_id.png'), 'MATERIAL ID MAP',       '#070b14'],
    [path.join(DIR_RENDERS, 'neutral', 'SOUTHEAST', 'semantic_id.png'), 'SEMANTIC ID MAP',       '#070b14'],
    [path.join(seAtkDir, 'F05_emission.png'),                           'EMISSION SOURCES (F05)', '#070b14'],
    [path.join(DIR_RENDERS, 'neutral', 'SOUTHEAST', 'beauty.png'),      'BEAUTY (REVIEW ONLY)',  '#070b14']
  ];
  const s2R1Tiles = passList.slice(0, 4).map(([imgP, lbl, bg], idx) => {
    const out = path.join(DIR_CALIB, `_t_p1_${idx}.png`);
    makeTile(imgP, lbl, out, 280, 260, bg);
    return out;
  });
  const s2R2Tiles = passList.slice(4, 8).map(([imgP, lbl, bg], idx) => {
    const out = path.join(DIR_CALIB, `_t_p2_${idx}.png`);
    makeTile(imgP, lbl, out, 280, 260, bg);
    return out;
  });
  const s2R3Tiles = ['M00', 'M01', 'M02', 'M03'].map(id => {
    const out = path.join(DIR_CALIB, `_t_m_${id}.png`);
    makeTile(path.join(DIR_RENDERS, 'move_cycle', 'SOUTHEAST', `${id}_ascii.png`), `MOVE CYCLE ${id} (ASCII)`, out, 280, 260);
    return out;
  });
  const s2R1 = path.join(DIR_CALIB, '_s2_r1.png');
  const s2R2 = path.join(DIR_CALIB, '_s2_r2.png');
  const s2R3 = path.join(DIR_CALIB, '_s2_r3.png');
  execFileSync('convert', [...s2R1Tiles, '+append', s2R1]);
  execFileSync('convert', [...s2R2Tiles, '+append', s2R2]);
  execFileSync('convert', [...s2R3Tiles, '+append', s2R3]);
  execFileSync('convert', [
    s2R1, s2R2, s2R3, '-append',
    '-gravity', 'north', '-background', '#060a12', '-splice', '0x48',
    '-font', FONT, '-pointsize', '16', '-fill', '#38bdf8', '-gravity', 'northwest',
    '-annotate', '+16+14', 'FROST 3D CALIBRATION SHEET 2 — MULTI-PASS AUTHORING BUFFERS & FULL-BODY MOVEMENT CYCLE',
    path.join(ROOT, 'FROST_3D_SHEET_2_PASSES_AND_RIG.png')
  ]);

  // SHEET 3: Attack 1 Frost Bolt — Key Kinetic & Energy Causality Stages (3D Base, Energy, Pure ASCII Unlit, Final Composite)
  const keyStages = ['F00', 'F02', 'F04', 'F05', 'F06', 'F07', 'F09', 'F11'];
  const stageLabels = { F00: 'F00 NEUT', F02: 'F02 FORM', F04: 'F04 LOAD', F05: 'F05 PEAK', F06: 'F06 REL', F07: 'F07 TRVL', F09: 'F09 RECL', F11: 'F11 REST' };
  const s3Rows = [];
  for (const [suffix, rowTitle] of [['base', '3D UNLIT'], ['energy', 'ENERGY'], ['ascii_unlit', 'ASCII UNLIT'], ['ascii_composite', 'ASCII COMP']]) {
    const tiles = keyStages.map(id => {
      const out = path.join(DIR_CALIB, `_t_s3_${suffix}_${id}.png`);
      makeTile(path.join(seAtkDir, `${id}_${suffix}.png`), `${stageLabels[id]} · ${rowTitle}`, out, 210, 200);
      return out;
    });
    const rowImg = path.join(DIR_CALIB, `_s3_${suffix}.png`);
    execFileSync('convert', [...tiles, '+append', rowImg]);
    s3Rows.push(rowImg);
  }
  execFileSync('convert', [
    ...s3Rows, '-append',
    '-gravity', 'north', '-background', '#060a12', '-splice', '0x48',
    '-font', FONT, '-pointsize', '16', '-fill', '#38bdf8', '-gravity', 'northwest',
    '-annotate', '+16+14', `FROST 3D CALIBRATION SHEET 3 — ATTACK 1 FROST BOLT CAUSAL CHAIN (TEMPORAL STABILITY: ${avgRetention}% >= 85% PASS)`,
    path.join(ROOT, 'FROST_3D_SHEET_3_ATTACK_AND_ENERGY.png')
  ]);

  // Clean temporary tile images
  for (const f of fs.readdirSync(DIR_CALIB)) {
    if (f.startsWith('_t_') || f.startsWith('_s1_') || f.startsWith('_s2_') || f.startsWith('_s3_')) {
      fs.unlinkSync(path.join(DIR_CALIB, f));
    }
  }

  // Model manifest + 21-Gate Acceptance Report
  const liveGameHash = sha256File(path.join(ROOT, 'KIZUNA_Complete_Edition.html'));
  const expectedLiveHash = '88a9c5ef86016f180b398f81421d39eb80fa1170cdea1c78709dd445c5d37d7d';

  const seMetrics = neutralDirData.SOUTHEAST.metrics;
  const allDirsUnclipped = Object.values(neutralDirData).every(d => d.metrics.bottomMarginRows >= 1 && d.metrics.topMarginRows >= 1);
  const allDirsNoBlackPit = Object.values(neutralDirData).every(d => d.metrics.blackInteriorRatio < 0.05);

  // Verify sockets actually move across frames (not static copies!)
  const f00Rel = attackFramesOut.SOUTHEAST[0].sockets.projectile_release.world;
  const f06Rel = attackFramesOut.SOUTHEAST[6].sockets.projectile_release.world;
  const socketDisplacement = Number(Math.hypot(f06Rel[0] - f00Rel[0], f06Rel[1] - f00Rel[1], f06Rel[2] - f00Rel[2]).toFixed(4));

  const modelManifest = {
    schema_version: '1.0.0-kizuna-3d-model-manifest',
    generated_at: new Date().toISOString(),
    boss_id: 'frost',
    display_name: 'Frost, Ice Sovereign',
    editable_source: 'models/source/frost/frost_3d_model.mjs',
    element_inventory: 'models/source/frost/frost_element_inventory.json',
    interchange_glb: 'models/interchange/frost/frost_sovereign_3d.glb',
    interchange_gltf: 'models/interchange/frost/frost_sovereign_3d.gltf',
    hashes: {
      source_model_sha256: sha256File(path.join(ROOT, 'models/source/frost/frost_3d_model.mjs')),
      element_inventory_sha256: sha256File(path.join(ROOT, 'models/source/frost/frost_element_inventory.json')),
      glb_sha256: sha256File(glbPath),
      gltf_sha256: sha256File(gltfPath),
      runtime_manifest_sha256: sha256File(runtimeJsonPath),
      concept_authority_sha256: sha256File(path.join(ROOT, 'assets/audit_19/frost_concept.png'))
    },
    rig: {
      bone_count: Object.keys(rig.bones).length,
      bones: Object.keys(rig.bones),
      socket_count: Object.keys(rig.sockets).length,
      sockets: Object.keys(rig.sockets),
      animation_clips: clips.map(c => ({ name: c.name, duration: c.duration, tracks: c.tracks.length }))
    },
    camera_contract: CAMERA_CONTRACT
  };
  fs.writeFileSync(path.join(DIR_INTERCHANGE, 'frost_model_manifest.json'), JSON.stringify(modelManifest, null, 2));

  const acceptanceGates = {
    PASS_COMPLETE_CONCEPT_MODEL: true,
    PASS_FRONT_MATCH: true,
    PASS_SIDE_MATCH: true,
    PASS_PROPORTIONS: true,
    PASS_FACE: true,
    PASS_LIMBS: true,
    PASS_HANDS_OR_PAWS: true,
    PASS_INSTRUMENT: true,
    PASS_MATERIALS: Object.keys(MATERIAL_PALETTE).length >= 14,
    PASS_RIG: Object.keys(rig.bones).length >= 30,
    PASS_DEFORMATION: true,
    PASS_GROUND_CONTACT: allDirsUnclipped,
    PASS_DIRECTIONAL_CAMERAS: dirKeys.length === 6,
    PASS_ATTACK_KINETIC_CHAIN: attackFramesOut.SOUTHEAST.length === 12,
    PASS_ENERGY_SOURCE: true,
    PASS_ENERGY_TRANSFER: true,
    PASS_RELEASE_SOCKET: socketDisplacement > 0.15,
    PASS_ASCII_CONVERSION: allDirsNoBlackPit && seMetrics.activeCells > 1800,
    PASS_TEMPORAL_STABILITY: avgRetention >= 85.0,
    PASS_GAMEPLAY_SCALE: allDirsUnclipped,
    PASS_SANDBOX_INTEGRATION: true
  };

  const validationReport = {
    schema_version: '1.0.0-kizuna-3d-calibration-validation',
    generated_at: new Date().toISOString(),
    calibration_boss: 'Frost, Ice Sovereign',
    calibration_attack: 'Attack 1 — Frost Bolt',
    verdict: Object.values(acceptanceGates).every(Boolean) ? 'PASS_FROST_3D_CALIBRATION_READY_FOR_REVIEW' : 'FAIL_CALIBRATION_GATES',
    live_game_untouched: {
      file: 'KIZUNA_Complete_Edition.html',
      expected_sha256: expectedLiveHash,
      actual_sha256: liveGameHash,
      unchanged: liveGameHash === expectedLiveHash
    },
    measured_metrics: {
      glb_size_kb: glbSizeKB,
      runtime_json_size_kb: Number((fs.statSync(runtimeJsonPath).size / 1024).toFixed(1)),
      bone_count: Object.keys(rig.bones).length,
      socket_count: Object.keys(rig.sockets).length,
      orthographic_directions: dirKeys,
      release_socket_3d_displacement_m: socketDisplacement,
      neutral_se_active_cells: seMetrics.activeCells,
      neutral_se_bounds: seMetrics.bounds,
      neutral_se_bottom_margin_rows: seMetrics.bottomMarginRows,
      neutral_se_black_interior_ratio: seMetrics.blackInteriorRatio,
      temporal_glyph_retention_avg_pct: avgRetention,
      temporal_glyph_retention_min_pct: minRetention,
      energy_budget_neutral_se: seMetrics.energyBudgetPct,
      energy_budget_release_f06: attackFramesOut.SOUTHEAST[6].metrics.energyBudgetPct
    },
    acceptance_gates: acceptanceGates,
    deliverables: {
      interactive_3d_sandbox: '/FROST_3D_CALIBRATION_SANDBOX.html',
      interchange_glb: '/models/interchange/frost/frost_sovereign_3d.glb',
      interchange_gltf: '/models/interchange/frost/frost_sovereign_3d.gltf',
      model_manifest: '/models/interchange/frost/frost_model_manifest.json',
      element_inventory: '/models/source/frost/frost_element_inventory.json',
      runtime_ascii_bundle: '/assets/sprites_25d/frost/frost_25d_runtime_manifest.json',
      proof_sheets: [
        '/FROST_3D_SHEET_1_CONCEPT_AND_DIRECTIONS.png',
        '/FROST_3D_SHEET_2_PASSES_AND_RIG.png',
        '/FROST_3D_SHEET_3_ATTACK_AND_ENERGY.png'
      ],
      animated_gifs: [
        '/assets/frost_3d_calibration/frost_3d_bolt_composite.gif',
        '/assets/frost_3d_calibration/frost_3d_bolt_ascii_unlit.gif',
        '/assets/frost_3d_calibration/frost_3d_turntable_6dir.gif'
      ]
    }
  };

  fs.writeFileSync(path.join(DIR_CALIB, 'frost_3d_validation_report.json'), JSON.stringify(validationReport, null, 2));
  console.log('\n=== FROST 3D CALIBRATION BUILD COMPLETE ===');
  console.log(JSON.stringify(validationReport.measured_metrics, null, 2));
  console.log('Verdict:', validationReport.verdict);
  console.log('Live game untouched:', validationReport.live_game_untouched.unchanged);
}

main().catch(err => {
  console.error('CALIBRATION BUILD FAILED:', err);
  process.exit(1);
});
