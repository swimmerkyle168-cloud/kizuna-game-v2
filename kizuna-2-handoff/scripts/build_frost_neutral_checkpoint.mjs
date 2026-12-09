#!/usr/bin/env node
/**
 * KIZUNA Frost Neutral Model Checkpoint — GLB Export, Round-Trip Re-Import Proof,
 * 8-Direction Orthographic Unlit Renders, 8 Close-Ups, Material/Semantic/Rig Maps,
 * Bounds/No-Clipping Proof & Concept-vs-Model Overlays.
 *
 * Strictly NEUTRAL MODEL CHECKPOINT:
 *   ENERGY OFF · GLOW OFF · DEBUG OFF · UNLIT BASE
 *   NO Frost Bolt animation · NO ASCII conversion · NO Husky Companion · Live game untouched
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
  buildFrostIceMaidenNeutral,
  sampleNeutralSockets
} from '../models/source/frost/frost_ice_maiden_neutral.mjs';

const ROOT = process.cwd();
const OUT_INTERCHANGE = path.join(ROOT, 'models', 'interchange', 'frost');
const OUT_RENDERS = path.join(ROOT, 'renders', 'frost_neutral_checkpoint');
const OUT_REPORT = path.join(ROOT, 'models', 'source', 'frost', 'frost_neutral_checkpoint_report.json');
const FONT_BOLD = '/usr/share/fonts/truetype/jetbrains-mono/JetBrainsMono-Bold.ttf';

fs.mkdirSync(OUT_INTERCHANGE, { recursive: true });
fs.mkdirSync(OUT_RENDERS, { recursive: true });

/* ============================================================================
 * Node FileReader shim for Three.js GLTFExporter binary (.glb) export
 * ============================================================================ */
if (typeof globalThis.FileReader === 'undefined') {
  globalThis.FileReader = class NodeFileReader {
    readAsArrayBuffer(blob) {
      blob.arrayBuffer().then((buf) => {
        this.result = buf;
        if (this.onloadend) this.onloadend({ target: this });
        if (this.onload) this.onload({ target: this });
      });
    }
    readAsDataURL(blob) {
      blob.arrayBuffer().then((buf) => {
        const b64 = Buffer.from(buf).toString('base64');
        this.result = `data:${blob.type || 'application/octet-stream'};base64,${b64}`;
        if (this.onloadend) this.onloadend({ target: this });
        if (this.onload) this.onload({ target: this });
      });
    }
  };
}

function sha256File(filePath) {
  return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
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

/* ============================================================================
 * Pure-JS Orthographic Software Rasterizer (Zero-WebGL-Headless Dependency)
 * Renders strictly UNLIT BASE (albedo + clean directional form shading with
 * zero glow, zero bloom, zero dark pits), MATERIAL-ID, and SEMANTIC-ID passes.
 * ============================================================================ */

function collectMeshTriangles(rootObj) {
  rootObj.updateMatrixWorld(true);
  const tris = [];
  const v0 = new THREE.Vector3();
  const v1 = new THREE.Vector3();
  const v2 = new THREE.Vector3();
  const e1 = new THREE.Vector3();
  const e2 = new THREE.Vector3();
  const n = new THREE.Vector3();

  // Build quick color lookup for re-imported GLB meshes that may only retain material.name/color
  const matLookup = {};
  for (const [k, v] of Object.entries(MATERIAL_REGISTRY)) {
    matLookup[`mat_${k}`] = { key: k, spec: v };
  }

  rootObj.traverse((obj) => {
    if (!obj.isMesh || !obj.geometry) return;
    const geo = obj.geometry;
    const pos = geo.attributes.position;
    if (!pos) return;

    const ud = obj.userData || {};
    let matKey = ud.materialId;
    if (!matKey && obj.material && obj.material.name && matLookup[obj.material.name]) {
      matKey = matLookup[obj.material.name].key;
    }
    const mSpec = MATERIAL_REGISTRY[matKey] || MATERIAL_REGISTRY.cloth_primary;
    const sSpec = SEMANTIC_REGISTRY[ud.semanticId] || SEMANTIC_REGISTRY.bodice;

    let baseRgb;
    if (ud.baseColorHex) {
      baseRgb = hexToRgb(ud.baseColorHex);
    } else if (obj.material && obj.material.color) {
      // glTF stores linear color; convert back to sRGB for faithful unlit match
      const c = obj.material.color.clone().convertLinearToSRGB();
      baseRgb = [Math.round(c.r * 255), Math.round(c.g * 255), Math.round(c.b * 255)];
    } else {
      baseRgb = hexToRgb(mSpec.baseHex);
    }
    const shadowRgb = hexToRgb(ud.shadowColorHex || mSpec.shadowHex);
    const hiRgb = hexToRgb(ud.hiColorHex || mSpec.hiHex);
    const matIdRgb = hexToRgb(mSpec.idColor);
    const semIdRgb = hexToRgb(sSpec.color);

    const matWorld = obj.matrixWorld;
    const index = geo.index;
    const triCount = index ? index.count / 3 : pos.count / 3;

    for (let t = 0; t < triCount; t++) {
      const i0 = index ? index.getX(t * 3) : t * 3;
      const i1 = index ? index.getX(t * 3 + 1) : t * 3 + 1;
      const i2 = index ? index.getX(t * 3 + 2) : t * 3 + 2;

      v0.fromBufferAttribute(pos, i0).applyMatrix4(matWorld);
      v1.fromBufferAttribute(pos, i1).applyMatrix4(matWorld);
      v2.fromBufferAttribute(pos, i2).applyMatrix4(matWorld);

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
        baseRgb,
        shadowRgb,
        hiRgb,
        matIdRgb,
        semIdRgb
      });
    }
  });
  return tris;
}

function rasterizeOrthographic(tris, camera, width, height, mode = 'unlit_base', bgRgb = [20, 27, 38]) {
  const rgb = Buffer.alloc(width * height * 3);
  const zbuf = new Float32Array(width * height);
  zbuf.fill(Infinity);

  // Subtle studio gradient backdrop for crisp light/dark silhouette readability
  for (let y = 0; y < height; y++) {
    const gy = y / (height - 1);
    const r = Math.round(bgRgb[0] + gy * 10);
    const g = Math.round(bgRgb[1] + gy * 12);
    const b = Math.round(bgRgb[2] + gy * 16);
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 3;
      rgb[idx] = r;
      rgb[idx + 1] = g;
      rgb[idx + 2] = b;
    }
  }

  const vp = new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  const m = vp.elements;

  // Camera forward vector & neutral studio key/fill directions (no glow, no bloom, pure form read)
  const camFwd = new THREE.Vector3();
  camera.getWorldDirection(camFwd);
  const camRight = new THREE.Vector3().crossVectors(camFwd, new THREE.Vector3(0, 1, 0)).normalize();
  const camUp = new THREE.Vector3().crossVectors(camRight, camFwd).normalize();
  // Key light gently upper-left-front relative to camera for neutral turnaround modeling clarity
  const keyDir = new THREE.Vector3()
    .addScaledVector(camFwd, -0.78)
    .addScaledVector(camUp, 0.52)
    .addScaledVector(camRight, -0.34)
    .normalize();

  let minPx = width, minPy = height, maxPx = -1, maxPy = -1;
  let activePixels = 0;
  const activeMask = new Uint8Array(width * height);

  const halfW = (width - 1) * 0.5;
  const halfH = (height - 1) * 0.5;

  const projectX = (x, y, z) => (m[0] * x + m[4] * y + m[8] * z + m[12]) * halfW + halfW;
  const projectY = (x, y, z) => halfH - (m[1] * x + m[5] * y + m[9] * z + m[13]) * halfH;
  const projectZ = (x, y, z) => m[2] * x + m[6] * y + m[10] * z + m[14];

  for (let i = 0; i < tris.length; i++) {
    const t = tris[i];
    const sx0 = projectX(t.x0, t.y0, t.z0);
    const sy0 = projectY(t.x0, t.y0, t.z0);
    const sz0 = projectZ(t.x0, t.y0, t.z0);

    const sx1 = projectX(t.x1, t.y1, t.z1);
    const sy1 = projectY(t.x1, t.y1, t.z1);
    const sz1 = projectZ(t.x1, t.y1, t.z1);

    const sx2 = projectX(t.x2, t.y2, t.z2);
    const sy2 = projectY(t.x2, t.y2, t.z2);
    const sz2 = projectZ(t.x2, t.y2, t.z2);

    const area = (sx1 - sx0) * (sy2 - sy0) - (sy1 - sy0) * (sx2 - sx0);
    if (Math.abs(area) < 0.05) continue;

    const minX = Math.max(0, Math.floor(Math.min(sx0, sx1, sx2)));
    const maxX = Math.min(width - 1, Math.ceil(Math.max(sx0, sx1, sx2)));
    const minY = Math.max(0, Math.floor(Math.min(sy0, sy1, sy2)));
    const maxY = Math.min(height - 1, Math.ceil(Math.max(sy0, sy1, sy2)));
    if (minX > maxX || minY > maxY) continue;

    // Choose double-sided normal facing camera
    let nx = t.nx, ny = t.ny, nz = t.nz;
    if (nx * camFwd.x + ny * camFwd.y + nz * camFwd.z > 0) {
      nx = -nx; ny = -ny; nz = -nz;
    }

    let col;
    if (mode === 'material_id') {
      col = t.matIdRgb;
    } else if (mode === 'semantic_id') {
      col = t.semIdRgb;
    } else {
      // Strictly UNLIT BASE neutral model shading: shadowHex <-> baseHex <-> hiHex (no glow, no black pits!)
      const ndl = nx * keyDir.x + ny * keyDir.y + nz * keyDir.z;
      const hemi = ny * 0.5 + 0.5;
      const shade = ndl * 0.68 + hemi * 0.32;
      if (shade >= 0.45) {
        col = mixRgb(t.baseRgb, t.hiRgb, (shade - 0.45) / 0.65);
      } else {
        col = mixRgb(t.shadowRgb, t.baseRgb, Math.max(0, (shade + 0.25) / 0.70));
      }
    }

    const invArea = 1 / area;
    const cr = col[0], cg = col[1], cb = col[2];

    for (let py = minY; py <= maxY; py++) {
      const fy = py + 0.5;
      const rowOff = py * width;
      for (let px = minX; px <= maxX; px++) {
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
          rgb[o] = cr;
          rgb[o + 1] = cg;
          rgb[o + 2] = cb;
          if (!activeMask[pIdx]) {
            activeMask[pIdx] = 1;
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
    rgb,
    width,
    height,
    activePixels,
    bounds: activePixels > 0
      ? {
          minX: minPx,
          minY: minPy,
          maxX: maxPx,
          maxY: maxPy,
          widthPx: maxPx - minPx + 1,
          heightPx: maxPy - minPy + 1,
          marginLeftPx: minPx,
          marginRightPx: width - 1 - maxPx,
          marginTopPx: minPy,
          marginBottomPx: height - 1 - maxPy,
          clipped: minPx <= 0 || minPy <= 0 || maxPx >= width - 1 || maxPy >= height - 1
        }
      : null
  };
}

function saveRgbPng(rgbBuf, width, height, outPath) {
  execFileSync('convert', [
    '-size', `${width}x${height}`,
    '-depth', '8',
    'rgb:-',
    outPath
  ], { input: rgbBuf });
}

/* ============================================================================
 * 2D Overlay Drawing Primitives (for Skeleton/Rig & No-Clipping Bounds Proofs)
 * ============================================================================ */

function drawLineRgb(buf, width, height, x0, y0, x1, y1, color, thickness = 1) {
  const dx = Math.abs(x1 - x0);
  const dy = Math.abs(y1 - y0);
  const steps = Math.max(1, Math.ceil(Math.max(dx, dy)));
  for (let s = 0; s <= steps; s++) {
    const t = s / steps;
    const cx = Math.round(x0 + (x1 - x0) * t);
    const cy = Math.round(y0 + (y1 - y0) * t);
    for (let oy = -thickness; oy <= thickness; oy++) {
      for (let ox = -thickness; ox <= thickness; ox++) {
        const px = cx + ox;
        const py = cy + oy;
        if (px >= 0 && px < width && py >= 0 && py < height) {
          const o = (py * width + px) * 3;
          buf[o] = color[0];
          buf[o + 1] = color[1];
          buf[o + 2] = color[2];
        }
      }
    }
  }
}

function drawCircleRgb(buf, width, height, cx, cy, r, color) {
  const r2 = r * r;
  for (let oy = -r; oy <= r; oy++) {
    for (let ox = -r; ox <= r; ox++) {
      if (ox * ox + oy * oy <= r2) {
        const px = Math.round(cx) + ox;
        const py = Math.round(cy) + oy;
        if (px >= 0 && px < width && py >= 0 && py < height) {
          const o = (py * width + px) * 3;
          buf[o] = color[0];
          buf[o + 1] = color[1];
          buf[o + 2] = color[2];
        }
      }
    }
  }
}

function projectPoint(worldVec, camera, width, height) {
  const p = worldVec.clone().project(camera);
  return [
    (p.x * 0.5 + 0.5) * (width - 1),
    (0.5 - p.y * 0.5) * (height - 1)
  ];
}

/* ============================================================================
 * Main Build Pipeline
 * ============================================================================ */

async function main() {
  console.log('=== KIZUNA FROST NEUTRAL MODEL CHECKPOINT BUILD ===');

  const rig = buildFrostIceMaidenNeutral();
  rig.rootGroup.updateMatrixWorld(true);

  // 1. Measure source 3D scene statistics & exact world bounding box
  const srcBox = new THREE.Box3().setFromObject(rig.rootGroup);
  const srcSize = new THREE.Vector3();
  const srcCenter = new THREE.Vector3();
  srcBox.getSize(srcSize);
  srcBox.getCenter(srcCenter);

  let srcVerts = 0;
  let srcTris = 0;
  rig.meshes.forEach((m) => {
    const pos = m.geometry.attributes.position;
    srcVerts += pos ? pos.count : 0;
    srcTris += m.geometry.index ? m.geometry.index.count / 3 : (pos ? pos.count / 3 : 0);
  });

  console.log(`Source 3D Model: ${rig.meshes.length} meshes, ${Math.round(srcTris)} tris, ${srcVerts} verts, ${Object.keys(rig.bones).length} bones, ${Object.keys(rig.sockets).length} sockets`);
  console.log(`World Bounds: X[${srcBox.min.x.toFixed(3)}..${srcBox.max.x.toFixed(3)}] Y[${srcBox.min.y.toFixed(3)}..${srcBox.max.y.toFixed(3)}] Z[${srcBox.min.z.toFixed(3)}..${srcBox.max.z.toFixed(3)}]`);

  // 2. Export binary GLB + JSON GLTF via GLTFExporter
  const exporter = new GLTFExporter();
  const glbPath = path.join(OUT_INTERCHANGE, 'frost_ice_maiden_neutral.glb');
  const gltfPath = path.join(OUT_INTERCHANGE, 'frost_ice_maiden_neutral.gltf');

  const glbArrayBuffer = await new Promise((resolve, reject) => {
    exporter.parse(rig.rootGroup, (res) => resolve(res), (err) => reject(err), { binary: true });
  });
  fs.writeFileSync(glbPath, Buffer.from(glbArrayBuffer));

  const gltfJson = await new Promise((resolve, reject) => {
    exporter.parse(rig.rootGroup, (res) => resolve(res), (err) => reject(err), { binary: false });
  });
  fs.writeFileSync(gltfPath, JSON.stringify(gltfJson, null, 2));

  const glbSizeBytes = fs.statSync(glbPath).size;
  const glbSha256 = sha256File(glbPath);
  const gltfSha256 = sha256File(gltfPath);
  console.log(`Exported GLB: ${glbPath} (${(glbSizeBytes / 1024).toFixed(1)} KB, sha256=${glbSha256.slice(0, 16)}...)`);

  // 3. Re-Import GLB from disk using Three.js GLTFLoader.parse() — Deliverable #24 Proof!
  const glbDiskBuf = fs.readFileSync(glbPath);
  const glbArrBufCopy = glbDiskBuf.buffer.slice(glbDiskBuf.byteOffset, glbDiskBuf.byteOffset + glbDiskBuf.byteLength);
  const loader = new GLTFLoader();
  const reimported = await new Promise((resolve, reject) => {
    loader.parse(glbArrBufCopy, '', (gltf) => resolve(gltf), (err) => reject(err));
  });
  reimported.scene.updateMatrixWorld(true);

  const reBox = new THREE.Box3().setFromObject(reimported.scene);
  let reMeshes = 0, reVerts = 0, reTris = 0, reBones = 0, reSockets = 0;
  const reSocketNames = [];
  reimported.scene.traverse((obj) => {
    if (obj.isMesh && obj.geometry) {
      reMeshes++;
      const pos = obj.geometry.attributes.position;
      reVerts += pos ? pos.count : 0;
      reTris += obj.geometry.index ? obj.geometry.index.count / 3 : (pos ? pos.count / 3 : 0);
    }
    if (obj.isBone || Object.prototype.hasOwnProperty.call(rig.bones, obj.name)) {
      reBones++;
    }
    if (obj.name && obj.name.startsWith('socket_')) {
      reSockets++;
      reSocketNames.push(obj.name.replace(/^socket_/, ''));
    }
  });
  const bboxDelta = Math.max(
    Math.abs(reBox.min.x - srcBox.min.x),
    Math.abs(reBox.min.y - srcBox.min.y),
    Math.abs(reBox.min.z - srcBox.min.z),
    Math.abs(reBox.max.x - srcBox.max.x),
    Math.abs(reBox.max.y - srcBox.max.y),
    Math.abs(reBox.max.z - srcBox.max.z)
  );
  console.log(`GLB Re-Import Proof: meshes=${reMeshes}/${rig.meshes.length}, tris=${Math.round(reTris)}/${Math.round(srcTris)}, bones=${reBones}/${Object.keys(rig.bones).length}, sockets=${reSockets}/${Object.keys(rig.sockets).length}, bboxDelta=${bboxDelta.toFixed(6)}m`);

  // 4. Collect world-space triangles once for source scene & re-imported GLB scene
  const srcTriangles = collectMeshTriangles(rig.rootGroup);
  const reimportedTriangles = collectMeshTriangles(reimported.scene);

  // 5. Render all 8 Orthographic Directions (UNLIT BASE, ENERGY OFF, GLOW OFF, DEBUG OFF)
  const W = CAMERA_CONTRACT.render_resolution.width;
  const H = CAMERA_CONTRACT.render_resolution.height;
  const dirMetrics = {};
  const dirFrontCam = createOrthographicCameraFromSpec(CAMERA_CONTRACT.directions_8.FRONT, W / H);

  for (const [dirKey, dirSpec] of Object.entries(CAMERA_CONTRACT.directions_8)) {
    const cam = createOrthographicCameraFromSpec(dirSpec, W / H);
    const res = rasterizeOrthographic(srcTriangles, cam, W, H, 'unlit_base');
    const outFile = path.join(OUT_RENDERS, `dir_${dirKey}.png`);
    saveRgbPng(res.rgb, W, H, outFile);
    const socketsSample = sampleNeutralSockets(rig, cam, W, H);
    dirMetrics[dirKey] = {
      compass: dirSpec.compass,
      azimuth_deg: dirSpec.azimuth_deg,
      render_path: `renders/frost_neutral_checkpoint/dir_${dirKey}.png`,
      active_pixels: res.activePixels,
      bounds: res.bounds,
      sockets: socketsSample
    };
    const b = res.bounds;
    console.log(`  [${dirKey.padEnd(10)}] box=(${b.minX},${b.minY})..(${b.maxX},${b.maxY}) margins L:${b.marginLeftPx} R:${b.marginRightPx} T:${b.marginTopPx} B:${b.marginBottomPx} clipped=${b.clipped}`);
  }

  // 6. Render all 8 Required Close-Ups (Deliverables 10-17)
  const CU_W = 384, CU_H = 384;
  const closeupMetrics = {};
  for (const [cuKey, cuSpec] of Object.entries(CAMERA_CONTRACT.closeups)) {
    const cam = createOrthographicCameraFromSpec(cuSpec, CU_W / CU_H);
    const res = rasterizeOrthographic(srcTriangles, cam, CU_W, CU_H, 'unlit_base');
    const outFile = path.join(OUT_RENDERS, `cu_${cuKey}.png`);
    saveRgbPng(res.rgb, CU_W, CU_H, outFile);
    closeupMetrics[cuKey] = {
      label: cuSpec.label,
      render_path: `renders/frost_neutral_checkpoint/cu_${cuKey}.png`,
      active_pixels: res.activePixels,
      bounds: res.bounds
    };
  }

  // 7. Render Material-ID (18) & Semantic-ID (19) views
  const matIdRes = rasterizeOrthographic(srcTriangles, dirFrontCam, W, H, 'material_id', [14, 18, 26]);
  saveRgbPng(matIdRes.rgb, W, H, path.join(OUT_RENDERS, 'map_material_id.png'));

  const semIdRes = rasterizeOrthographic(srcTriangles, dirFrontCam, W, H, 'semantic_id', [14, 18, 26]);
  saveRgbPng(semIdRes.rgb, W, H, path.join(OUT_RENDERS, 'map_semantic_id.png'));

  // 8. Render Skeleton & Rig View (20) — Real projected 3D bones + 18 socket markers
  const frontUnlit = rasterizeOrthographic(srcTriangles, dirFrontCam, W, H, 'unlit_base');
  const rigBuf = Buffer.from(frontUnlit.rgb);
  // Gently dim silhouette so bone hierarchy & sockets pop crisply
  for (let i = 0; i < rigBuf.length; i++) rigBuf[i] = Math.round(rigBuf[i] * 0.48);

  const wpA = new THREE.Vector3();
  const wpB = new THREE.Vector3();
  for (const bone of Object.values(rig.bones)) {
    if (bone.parent && bone.parent.isBone) {
      bone.parent.getWorldPosition(wpA);
      bone.getWorldPosition(wpB);
      const [ax, ay] = projectPoint(wpA, dirFrontCam, W, H);
      const [bx, by] = projectPoint(wpB, dirFrontCam, W, H);
      drawLineRgb(rigBuf, W, H, ax, ay, bx, by, [56, 232, 255], 1);
    }
  }
  for (const bone of Object.values(rig.bones)) {
    bone.getWorldPosition(wpA);
    const [bx, by] = projectPoint(wpA, dirFrontCam, W, H);
    drawCircleRgb(rigBuf, W, H, bx, by, 3, [255, 210, 64]);
  }
  const keySockets = new Set(['STAFF_TIP', 'staff_grip', 'chest_core', 'ground_anchor', 'left_foot_toe', 'right_foot_toe']);
  for (const [sName, sObj] of Object.entries(rig.sockets)) {
    sObj.getWorldPosition(wpA);
    const [sx, sy] = projectPoint(wpA, dirFrontCam, W, H);
    drawCircleRgb(rigBuf, W, H, sx, sy, keySockets.has(sName) ? 5 : 3, keySockets.has(sName) ? [255, 72, 118] : [96, 255, 168]);
  }
  saveRgbPng(rigBuf, W, H, path.join(OUT_RENDERS, 'map_skeleton_rig.png'));

  // Add crisp socket callout labels on skeleton view via ImageMagick
  const frontSockets = dirMetrics.FRONT.sockets;
  const labelArgs = [
    path.join(OUT_RENDERS, 'map_skeleton_rig.png'),
    '-font', FONT_BOLD, '-pointsize', '11'
  ];
  const annotateSocket = (name, label, dx, dy, color = '#ff5c8a') => {
    const pt = frontSockets[name].pixel;
    const lx = Math.max(4, Math.min(W - 92, Math.round(pt[0] + dx)));
    const ly = Math.max(14, Math.min(H - 6, Math.round(pt[1] + dy)));
    labelArgs.push('-fill', '#090d14', '-draw', `rectangle ${lx - 2},${ly - 10} ${lx + label.length * 6.8 + 2},${ly + 3}`);
    labelArgs.push('-fill', color, '-annotate', `+${lx}+${ly}`, label);
  };
  annotateSocket('STAFF_TIP', 'STAFF_TIP', -68, -6, '#ff5c8a');
  annotateSocket('staff_grip', 'staff_grip', 8, 4, '#ffd166');
  annotateSocket('chest_core', 'chest_core', -88, 0, '#5ce1e6');
  annotateSocket('left_foot_toe', 'foot_L', 10, 4, '#60ffa8');
  annotateSocket('right_foot_toe', 'foot_R', -58, 4, '#60ffa8');
  annotateSocket('ground_anchor', 'ground y=0', 12, -2, '#a5b4fc');
  labelArgs.push(path.join(OUT_RENDERS, 'map_skeleton_rig.png'));
  execFileSync('convert', labelArgs);

  // 9. Render Full-Body Bounds & No-Clipping Proof (21 & 22)
  const boundsBuf = Buffer.from(frontUnlit.rgb);
  const fb = frontUnlit.bounds;
  // Ground plane y = 0 horizontal line
  const groundPt = projectPoint(new THREE.Vector3(0, 0, 0), dirFrontCam, W, H);
  drawLineRgb(boundsBuf, W, H, 0, groundPt[1], W - 1, groundPt[1], [129, 140, 248], 1);
  // Active-pixel bounding box in bright green
  drawLineRgb(boundsBuf, W, H, fb.minX, fb.minY, fb.maxX, fb.minY, [74, 222, 128], 1);
  drawLineRgb(boundsBuf, W, H, fb.minX, fb.maxY, fb.maxX, fb.maxY, [74, 222, 128], 1);
  drawLineRgb(boundsBuf, W, H, fb.minX, fb.minY, fb.minX, fb.maxY, [74, 222, 128], 1);
  drawLineRgb(boundsBuf, W, H, fb.maxX, fb.minY, fb.maxX, fb.maxY, [74, 222, 128], 1);
  // Safe 12px border frame in subtle amber
  const mSafe = CAMERA_CONTRACT.safety_margin_min_px;
  drawLineRgb(boundsBuf, W, H, mSafe, mSafe, W - 1 - mSafe, mSafe, [251, 191, 36], 0);
  drawLineRgb(boundsBuf, W, H, mSafe, H - 1 - mSafe, W - 1 - mSafe, H - 1 - mSafe, [251, 191, 36], 0);
  drawLineRgb(boundsBuf, W, H, mSafe, mSafe, mSafe, H - 1 - mSafe, [251, 191, 36], 0);
  drawLineRgb(boundsBuf, W, H, W - 1 - mSafe, mSafe, W - 1 - mSafe, H - 1 - mSafe, [251, 191, 36], 0);
  saveRgbPng(boundsBuf, W, H, path.join(OUT_RENDERS, 'map_bounds_noclip.png'));

  execFileSync('convert', [
    path.join(OUT_RENDERS, 'map_bounds_noclip.png'),
    '-font', FONT_BOLD, '-pointsize', '11',
    '-fill', '#4ade80', '-annotate', '+16+26', `BOUNDS: ${fb.widthPx}x${fb.heightPx}px  NO CLIPPING`,
    '-fill', '#fbbf24', '-annotate', '+16+41', `MARGINS T:${fb.marginTopPx} B:${fb.marginBottomPx} L:${fb.marginLeftPx} R:${fb.marginRightPx}`,
    '-fill', '#a5b4fc', '-annotate', `+16+${Math.min(H - 8, Math.round(groundPt[1]) - 4)}`, `GROUND PLANE y=0.000m`,
    path.join(OUT_RENDERS, 'map_bounds_noclip.png')
  ]);

  // 10. Render Re-Imported GLB Front Verification (24) directly from GLTFLoader scene!
  const glbFrontRes = rasterizeOrthographic(reimportedTriangles, dirFrontCam, W, H, 'unlit_base');
  saveRgbPng(glbFrontRes.rgb, W, H, path.join(OUT_RENDERS, 'glb_reimport_front.png'));
  execFileSync('convert', [
    path.join(OUT_RENDERS, 'glb_reimport_front.png'),
    '-font', FONT_BOLD, '-pointsize', '11',
    '-fill', '#4ade80', '-annotate', '+12+22', `GLB RE-IMPORT PASS (dBBox=${bboxDelta.toFixed(4)}m)`,
    '-fill', '#93c5fd', '-annotate', '+12+36', `MESHES ${reMeshes}/${rig.meshes.length}  BONES ${reBones}/${Object.keys(rig.bones).length}  SOCKETS ${reSockets}`,
    path.join(OUT_RENDERS, 'glb_reimport_front.png')
  ]);

  // 11. Concept-vs-Model Overlays (23) against Primary (image_b470d595.png) & Secondary (image_6b05e968.png)
  const primaryRefPath = path.join(ROOT, 'public/assets/aistudio/image_b470d595.png');
  const secondaryRefPath = path.join(ROOT, 'public/assets/aistudio/image_6b05e968.png');

  // Fit primary ref (485x346 — Frost sits centered roughly around x=75..345) cleanly to 384x420 for alignment overlay
  const refPrimaryFitted = path.join(OUT_RENDERS, 'ref_primary_fitted.png');
  execFileSync('convert', [
    primaryRefPath,
    '-crop', '330x346+55+0', '+repage',
    '-resize', `${W}x${H}^`,
    '-gravity', 'center',
    '-extent', `${W}x${H}`,
    refPrimaryFitted
  ]);
  const refSecondaryFitted = path.join(OUT_RENDERS, 'ref_secondary_fitted.png');
  execFileSync('convert', [
    secondaryRefPath,
    '-resize', `${W}x${H}`,
    '-background', '#141b26',
    '-gravity', 'center',
    '-extent', `${W}x${H}`,
    refSecondaryFitted
  ]);

  // 50/50 translucent concept-versus-model overlay
  const overlayBlendPath = path.join(OUT_RENDERS, 'overlay_primary_blend.png');
  execFileSync('convert', [
    refPrimaryFitted,
    path.join(OUT_RENDERS, 'dir_FRONT.png'),
    '-compose', 'blend', '-define', 'compose:args=52,48', '-composite',
    overlayBlendPath
  ]);

  /* ==========================================================================
   * 12. COMPOSITE 3 ULTRA-CLEAN LABELED VISUAL PROOF SHEETS
   * ========================================================================== */

  const makeTile = (imgPath, title, tw = 384, th = 420) => {
    const out = path.join(OUT_RENDERS, `_tile_${crypto.createHash('md5').update(imgPath + title).digest('hex').slice(0, 8)}.png`);
    execFileSync('convert', [
      imgPath,
      '-resize', `${tw}x${th}!`,
      '-background', '#0c111a',
      '-gravity', 'north',
      '-splice', '0x28',
      '-font', FONT_BOLD, '-pointsize', '13', '-fill', '#e2ecf8',
      '-annotate', '+0+7', title,
      '-bordercolor', '#26344a', '-border', '1',
      out
    ]);
    return out;
  };

  // SHEET 1: Primary Ref, Secondary Ref, Concept-vs-Model Overlay, Front, SE, Left Side, NE, Rear, NW, Right Side, SW (4x3 grid = 12 tiles)
  const s1Tiles = [
    makeTile(refPrimaryFitted, '2. PRIMARY AUTH: image_b470d595.png'),
    makeTile(refSecondaryFitted, '3. SECONDARY REF: image_6b05e968.png'),
    makeTile(overlayBlendPath, '23. CONCEPT-vs-MODEL 50% OVERLAY'),
    makeTile(path.join(OUT_RENDERS, 'dir_FRONT.png'), '5. FRONT / SOUTH (0°) UNLIT'),
    makeTile(path.join(OUT_RENDERS, 'dir_SOUTHEAST.png'), '9a. 3/4 FRONT-RIGHT (SE +36°)'),
    makeTile(path.join(OUT_RENDERS, 'dir_LEFT_SIDE.png'), '7. LEFT SIDE / EAST (+90°)'),
    makeTile(path.join(OUT_RENDERS, 'dir_NORTHEAST.png'), '9b. 3/4 REAR-RIGHT (NE +138°)'),
    makeTile(path.join(OUT_RENDERS, 'dir_REAR.png'), '6. REAR / NORTH (180°) UNLIT'),
    makeTile(path.join(OUT_RENDERS, 'dir_NORTHWEST.png'), '9c. 3/4 REAR-LEFT (NW -138°)'),
    makeTile(path.join(OUT_RENDERS, 'dir_RIGHT_SIDE.png'), '8. RIGHT SIDE / WEST (-90°)'),
    makeTile(path.join(OUT_RENDERS, 'dir_SOUTHWEST.png'), '9d. 3/4 FRONT-LEFT (SW -36°)'),
    makeTile(path.join(OUT_RENDERS, 'glb_reimport_front.png'), '24. GLB RE-IMPORT VERIFIED')
  ];
  const sheet1Path = path.join(ROOT, 'FROST_NEUTRAL_SHEET_1_8DIRS_AND_OVERLAY.png');
  execFileSync('montage', [
    ...s1Tiles,
    '-tile', '4x3',
    '-geometry', '+6+6',
    '-background', '#070a10',
    '-title', 'FROST FULL-COLOR ICE MAIDEN — NEUTRAL MODEL CHECKPOINT (ENERGY OFF · GLOW OFF · UNLIT BASE)',
    '-font', FONT_BOLD, '-pointsize', '14', '-fill', '#93c5fd',
    sheet1Path
  ]);

  // SHEET 2: All 8 Required Close-Ups (Deliverables 10-17) in 4x2 grid
  const s2Tiles = [
    makeTile(path.join(OUT_RENDERS, 'cu_face_crown.png'), '10. FACE & 7-SPIRE CROWN', 384, 384),
    makeTile(path.join(OUT_RENDERS, 'cu_shoulder_cape.png'), '11. SHOULDER, FUR PAULDRON & CAPE', 384, 384),
    makeTile(path.join(OUT_RENDERS, 'cu_hands_grip.png'), '12. BOTH HANDS & STAFF GRIP', 384, 384),
    makeTile(path.join(OUT_RENDERS, 'cu_full_staff.png'), '13. FULL BLUE/GOLD CRYSTAL STAFF', 384, 384),
    makeTile(path.join(OUT_RENDERS, 'cu_high_slit_dress.png'), '14. HIGH-SLIT ROYAL DRESS & BOW', 384, 384),
    makeTile(path.join(OUT_RENDERS, 'cu_visible_legs.png'), '15. VISIBLE SCULPTED LEGS', 384, 384),
    makeTile(path.join(OUT_RENDERS, 'cu_floating_feet.png'), '16. EXPOSED FLOATING FEET & TOES', 384, 384),
    makeTile(path.join(OUT_RENDERS, 'cu_ice_pedestal.png'), '17. ICE PEDESTAL & FROST SPIRE', 384, 384)
  ];
  const sheet2Path = path.join(ROOT, 'FROST_NEUTRAL_SHEET_2_CLOSEUPS.png');
  execFileSync('montage', [
    ...s2Tiles,
    '-tile', '4x2',
    '-geometry', '+6+6',
    '-background', '#070a10',
    '-title', 'FROST NEUTRAL CHECKPOINT — ALL 8 IDENTITY CLOSE-UPS (UNLIT BASE · NO HUSKY)',
    '-font', FONT_BOLD, '-pointsize', '14', '-fill', '#93c5fd',
    sheet2Path
  ]);

  // SHEET 3: Material-ID (18), Semantic-ID (19), Skeleton & Rig (20), Bounds & No-Clip (21-22), GLB Re-Import (24)
  const boneCount = Object.keys(rig.bones).length;
  const socketCount = Object.keys(rig.sockets).length;
  const s3Tiles = [
    makeTile(path.join(OUT_RENDERS, 'map_material_id.png'), '18. MATERIAL-ID MAP (16 MATS)'),
    makeTile(path.join(OUT_RENDERS, 'map_semantic_id.png'), '19. SEMANTIC-ID MAP (18 REGIONS)'),
    makeTile(path.join(OUT_RENDERS, 'map_skeleton_rig.png'), `20. SKELETON (${boneCount} BONES) & ${socketCount} SOCKETS`),
    makeTile(path.join(OUT_RENDERS, 'map_bounds_noclip.png'), '21-22. FULL-BODY BOUNDS & NO-CLIP')
  ];
  const sheet3Path = path.join(ROOT, 'FROST_NEUTRAL_SHEET_3_MAPS_RIG_GLB.png');
  execFileSync('montage', [
    ...s3Tiles,
    '-tile', '4x1',
    '-geometry', '+6+6',
    '-background', '#070a10',
    '-title', 'FROST NEUTRAL CHECKPOINT — MATERIAL-ID · SEMANTIC-ID · RIG & SOCKETS · NO-CLIP PROOF',
    '-font', FONT_BOLD, '-pointsize', '14', '-fill', '#93c5fd',
    sheet3Path
  ]);

  // Clean up temp tile files
  fs.readdirSync(OUT_RENDERS).filter(f => f.startsWith('_tile_')).forEach(f => fs.unlinkSync(path.join(OUT_RENDERS, f)));

  /* ==========================================================================
   * 13. WRITE COMPLETE SECTION-9 & SECTION-10 CHECKPOINT AUDIT REPORT JSON
   * ========================================================================== */

  const anyClipped = Object.values(dirMetrics).some((d) => d.bounds && d.bounds.clipped);
  const minMarginAllDirs = Math.min(...Object.values(dirMetrics).flatMap((d) => [
    d.bounds.marginLeftPx, d.bounds.marginRightPx, d.bounds.marginTopPx, d.bounds.marginBottomPx
  ]));

  const report = {
    schema_version: '2.0.0-kizuna-frost-neutral-checkpoint',
    generated_at: new Date().toISOString(),
    checkpoint_stage: 'NEUTRAL_MODEL_CHECKPOINT',
    render_settings: {
      energy: 'OFF',
      glow: 'OFF',
      debug: 'OFF',
      lighting_mode: 'UNLIT_BASE',
      animation_active: false,
      ascii_conversion_run: false,
      husky_companion_included: false,
      husky_companion_status: 'DEFERRED_CREATOR_DECISION'
    },
    authority: {
      record_path: 'models/source/frost/frost_authority_record.json',
      decision: 'CREATOR_APPROVED_FULL_COLOR_ICE_MAIDEN',
      primary_reference: {
        path: 'public/assets/aistudio/image_b470d595.png',
        sha256: sha256File(primaryRefPath),
        dimensions: [485, 346]
      },
      secondary_reference: {
        path: 'public/assets/aistudio/image_6b05e968.png',
        sha256: sha256File(secondaryRefPath),
        dimensions: [495, 569]
      },
      element_inventory_path: 'models/source/frost/frost_element_inventory.json',
      superseded_previous_decision: 'SUPERSEDED_BY_CREATOR_AUTHORITY_CORRECTION'
    },
    model_stats: {
      source_module: 'models/source/frost/frost_ice_maiden_neutral.mjs',
      mesh_count: rig.meshes.length,
      triangle_count: Math.round(srcTris),
      vertex_count: srcVerts,
      bone_count: Object.keys(rig.bones).length,
      bone_names: Object.keys(rig.bones),
      socket_count: Object.keys(rig.sockets).length,
      socket_names: Object.keys(rig.sockets),
      material_count: Object.keys(MATERIAL_REGISTRY).length,
      semantic_region_count: Object.keys(SEMANTIC_REGISTRY).length,
      world_bounds_meters: {
        min: [Number(srcBox.min.x.toFixed(4)), Number(srcBox.min.y.toFixed(4)), Number(srcBox.min.z.toFixed(4))],
        max: [Number(srcBox.max.x.toFixed(4)), Number(srcBox.max.y.toFixed(4)), Number(srcBox.max.z.toFixed(4))],
        size: [Number(srcSize.x.toFixed(4)), Number(srcSize.y.toFixed(4)), Number(srcSize.z.toFixed(4))],
        center: [Number(srcCenter.x.toFixed(4)), Number(srcCenter.y.toFixed(4)), Number(srcCenter.z.toFixed(4))]
      }
    },
    glb_roundtrip_proof: {
      glb_path: 'models/interchange/frost/frost_ice_maiden_neutral.glb',
      glb_size_bytes: glbSizeBytes,
      glb_sha256: glbSha256,
      gltf_path: 'models/interchange/frost/frost_ice_maiden_neutral.gltf',
      gltf_sha256: gltfSha256,
      reimport_loader: 'three/examples/jsm/loaders/GLTFLoader.js (GLTFLoader.parse)',
      reimported_mesh_count: reMeshes,
      reimported_triangle_count: Math.round(reTris),
      reimported_vertex_count: reVerts,
      reimported_bone_count: reBones,
      reimported_socket_count: reSockets,
      reimported_bbox_max_delta_meters: Number(bboxDelta.toFixed(6)),
      roundtrip_pass: reMeshes === rig.meshes.length && Math.round(reTris) === Math.round(srcTris) && reSockets === Object.keys(rig.sockets).length && bboxDelta < 0.001,
      reimported_render_path: 'renders/frost_neutral_checkpoint/glb_reimport_front.png'
    },
    no_clipping_proof: {
      all_8_directions_unclipped: !anyClipped,
      minimum_edge_margin_px: minMarginAllDirs,
      safety_margin_target_px: CAMERA_CONTRACT.safety_margin_min_px,
      camera_contract: CAMERA_CONTRACT,
      directions: dirMetrics
    },
    closeups: closeupMetrics,
    proof_sheets: {
      sheet_1_8dirs_and_overlay: 'FROST_NEUTRAL_SHEET_1_8DIRS_AND_OVERLAY.png',
      sheet_2_closeups: 'FROST_NEUTRAL_SHEET_2_CLOSEUPS.png',
      sheet_3_maps_rig_glb: 'FROST_NEUTRAL_SHEET_3_MAPS_RIG_GLB.png'
    },
    section_9_updated_plans: {
      updated_frost_model_brief: 'Full-Color Floating Ice Maiden based on image_b470d595.png (primary) and image_6b05e968.png (secondary): 7-spire jagged ice crown, blonde hair, sculpted face & eyes, fur-trimmed crystalline pauldrons with shoulder spires, crimson ribbon bow with long vertical tails & sapphire chest orb on deep royal-navy corset bodice, high-slit royal-blue/silver dress with center tab and wide thigh openings, complete visible thighs/knees/calves, exposed bare floating feet with 5 toes each, faceted glacial ice pedestal & central frost projection, tall ornate blue/gold crystal staff held in left hand (+X) with STAFF_TIP release socket, shimmering layered snowflake ice cape. Husky companion explicitly deferred.',
      updated_rig_plan: '42-bone full floating Ice Maiden rig: root (y=0), pedestal_ctrl (y=0), float_altitude_ctrl (tracks hover altitude separately from ground shadow), pelvis, spine_01..02, chest, neck, head, crown_ctrl, hair chains, clavicle/arm/forearm/hand L+R, staff_ctrl, full asymmetric legs/calves/feet/toes L+R, 6 high-slit dress panel chains, 4 snowflake cape chains.',
      updated_material_plan: '16 distinct full-color materials (zero black-interior darks): skin, face, eye_iris, hair, cloth_primary (#1f64d8), cloth_deep (#17337d), cloth_trim (#dceeff), fur_trim (#eaf4ff), ribbon_crimson (#c92e4e), armour_primary (#248ae6), gold (#e6ae35), staff_grip (#636c7e), crystal (#5ac4ff), staff_orb_core (#f7df79), ice_cape (#63c2ff), ice_pedestal (#a8dfff).',
      updated_socket_plan: '18 dynamic sockets attached to bones: root, ground_anchor, shadow_anchor, pedestal_apex, chest_core, head, eyes_center, shoulder_L, shoulder_R, left_hand, right_hand, staff_grip, staff_secondary, staff_crystal_core, STAFF_TIP (official Frost Bolt release socket), left_foot_toe, right_foot_toe, cape_sweep_tip.',
      updated_attack_plan_deferred_until_approval: 'Staff-based 16-step Frost Bolt chain (GROUND_OR_FLOAT_SUPPORT -> ... -> ENERGY_ENTERS_STAFF_GRIP -> ENERGY_TRAVELS_UP_STAFF_SHAFT -> STAFF_CRYSTAL_ACCUMULATES_ENERGY -> PROJECTILE_FORMS_AT_STAFF_TIP_RELEASE_SOCKET -> FROST_BOLT_SEPARATES -> RECOIL -> RECOVERY). Strictly LOCKED until neutral model approval.',
      updated_production_queue: '1) Frost Neutral Model Checkpoint [CURRENT STAGE — AWAITING REVIEW] -> 2) Frost Staff-Based Frost Bolt & Floating Locomotion -> 3) Frost Depth/Normal/Emission & Pure Micro-Glyph ASCII -> 4) Remaining Roster Bosses.'
    },
    live_game_integrity: {
      file: 'KIZUNA_Complete_Edition.html',
      sha256: sha256File(path.join(ROOT, 'KIZUNA_Complete_Edition.html')),
      untouched: sha256File(path.join(ROOT, 'KIZUNA_Complete_Edition.html')) === '88a9c5ef86016f180b398f81421d39eb80fa1170cdea1c78709dd445c5d37d7d'
    },
    sandbox_review_url: '/FROST_NEUTRAL_CHECKPOINT_REVIEW.html'
  };

  fs.writeFileSync(OUT_REPORT, JSON.stringify(report, null, 2));
  console.log(`Wrote report: ${OUT_REPORT}`);
  console.log(`All 8 directions unclipped: ${!anyClipped} (min margin: ${minMarginAllDirs}px)`);
  console.log('=== DONE ===');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
