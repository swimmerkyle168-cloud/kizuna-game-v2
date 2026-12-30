/**
 * KIZUNA — Shared CPU-Skinned & Morph-Target 128x74 ASCII Rasterizer
 *
 * Extracted into src/shared/ so runtime modules (terrain_arena_system.mjs,
 * drop_artifact_engine.mjs) run cleanly in standalone builds where src/forge/ is stripped.
 */
import * as THREE from 'three';
import {
  COLS,
  ROWS,
  MATERIAL_BANKS,
  mixRgb,
  rgbToHexQ,
  packAscii128,
} from './kizuna_3d_skeletal_engine.mjs';

const BANK_LIST = ['skin', 'cloth', 'armor', 'gold', 'hair', 'metal', 'glow', 'chitin', 'wing', 'dark', 'flame'];
const BANK_INDEX = Object.fromEntries(BANK_LIST.map((b, i) => [b, i]));

let _bufW = 0;
let _bufH = 0;
let _zbuf = new Float32Array(0);
let _alpha = new Uint8Array(0);
let _colR = new Float32Array(0);
let _colG = new Float32Array(0);
let _colB = new Float32Array(0);
let _nxBuf = new Float32Array(0);
let _nyBuf = new Float32Array(0);
let _bankIdx = new Uint8Array(0);
let _forceCh = new Uint16Array(0);
let _deformedVerts = new Float32Array(0);

function ensureRasterBuffers(rw, rh) {
  if (_bufW === rw && _bufH === rh) return;
  _bufW = rw;
  _bufH = rh;
  const n = rw * rh;
  _zbuf = new Float32Array(n);
  _alpha = new Uint8Array(n);
  _colR = new Float32Array(n);
  _colG = new Float32Array(n);
  _colB = new Float32Array(n);
  _nxBuf = new Float32Array(n);
  _nyBuf = new Float32Array(n);
  _bankIdx = new Uint8Array(n);
  _forceCh = new Uint16Array(n);
}

function ensureDeformedBuffer(neededFloats) {
  if (_deformedVerts.length < neededFloats) {
    _deformedVerts = new Float32Array(neededFloats);
  }
  return _deformedVerts;
}

const _vp = new THREE.Matrix4();
const _v0 = new THREE.Vector3();
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _e1 = new THREE.Vector3();
const _e2 = new THREE.Vector3();
const _n = new THREE.Vector3();
const _camFwd = new THREE.Vector3();
const _camRight = new THREE.Vector3();
const _camUp = new THREE.Vector3();
const _worldUp = new THREE.Vector3(0, 1, 0);
const _keyDir = new THREE.Vector3();
const _tmpVert = new THREE.Vector3();

/**
 * Evaluates morph targets and `THREE.SkinnedMesh` bone matrices on CPU before
 * 3x4 supersampled orthographic rasterization into packed 128x74 ASCII cells.
 */
export function rasterizeSkinnedRigToAscii128(rootObj, camera, opts = {}) {
  const outCols = opts.cols || COLS;
  const outRows = opts.rows || ROWS;
  const RW = outCols * 3;
  const RH = outRows * 4;
  ensureRasterBuffers(RW, RH);

  if (opts.rig && typeof opts.syncRigBones === 'function') {
    opts.syncRigBones(opts.rig, 'groups_to_skeleton');
  } else {
    rootObj.updateMatrixWorld(true);
  }

  _zbuf.fill(Infinity);
  _alpha.fill(0);
  _forceCh.fill(0);

  _vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  const m = _vp.elements;
  camera.getWorldDirection(_camFwd);
  _camRight.crossVectors(_camFwd, _worldUp).normalize();
  _camUp.crossVectors(_camRight, _camFwd).normalize();
  _keyDir
    .set(0, 0, 0)
    .addScaledVector(_camFwd, -0.60)
    .addScaledVector(_camUp, 0.66)
    .addScaledVector(_camRight, 0.44)
    .normalize();

  const halfW = (RW - 1) * 0.5;
  const halfH = (RH - 1) * 0.5;
  const allowedLayers = opts.allowedLayers || null;
  const fireBounce = opts.fireBounce || 0;
  const flamePhase = opts.flamePhase || 0;

  rootObj.traverse((obj) => {
    if (!obj.isMesh || !obj.visible || !obj.geometry) return;
    let cur = obj;
    while (cur) {
      if (!cur.visible) return;
      cur = cur.parent;
    }
    const ud = obj.userData || {};
    if (allowedLayers && !allowedLayers.has(ud.partLayer || 'BODY')) return;
    const pos = obj.geometry.attributes.position;
    if (!pos) return;

    const hasSkinning = !!(obj.isSkinnedMesh && obj.skeleton && obj.geometry.attributes.skinIndex && obj.geometry.attributes.skinWeight);
    const hasMorphs = !!(obj.geometry.morphAttributes?.position?.length && obj.morphTargetInfluences?.some((w) => Math.abs(w) > 1e-6));
    let defArr = null;
    if (hasSkinning || hasMorphs) {
      if (hasSkinning) obj.skeleton.update();
      defArr = ensureDeformedBuffer(pos.count * 3);
      for (let vi = 0; vi < pos.count; vi++) {
        obj.getVertexPosition(vi, _tmpVert);
        defArr[vi * 3] = _tmpVert.x;
        defArr[vi * 3 + 1] = _tmpVert.y;
        defArr[vi * 3 + 2] = _tmpVert.z;
      }
    }

    const baseRgb = ud.baseRgb || [180, 180, 195];
    const shadowRgb = ud.shadowRgb || [70, 75, 95];
    const hiRgb = ud.hiRgb || [245, 245, 255];
    const accentRgb = ud.accentRgb || hiRgb;
    const detailPattern = ud.detailPattern || null;
    const emissive = !!ud.emissive;
    const bIdx = BANK_INDEX[ud.bank] ?? 1;
    const fChCode = ud.forceGlyph ? ud.forceGlyph.charCodeAt(0) : 0;

    const index = obj.geometry.index;
    const triCount = index ? index.count / 3 : pos.count / 3;
    const mw = obj.matrixWorld;

    for (let t = 0; t < triCount; t++) {
      const i0 = index ? index.getX(t * 3) : t * 3;
      const i1 = index ? index.getX(t * 3 + 1) : t * 3 + 1;
      const i2 = index ? index.getX(t * 3 + 2) : t * 3 + 2;

      const lx = (pos.getX(i0) + pos.getX(i1) + pos.getX(i2)) / 3;
      const ly = (pos.getY(i0) + pos.getY(i1) + pos.getY(i2)) / 3;
      const lz = (pos.getZ(i0) + pos.getZ(i1) + pos.getZ(i2)) / 3;

      if (defArr) {
        _v0.set(defArr[i0 * 3], defArr[i0 * 3 + 1], defArr[i0 * 3 + 2]).applyMatrix4(mw);
        _v1.set(defArr[i1 * 3], defArr[i1 * 3 + 1], defArr[i1 * 3 + 2]).applyMatrix4(mw);
        _v2.set(defArr[i2 * 3], defArr[i2 * 3 + 1], defArr[i2 * 3 + 2]).applyMatrix4(mw);
      } else {
        _v0.fromBufferAttribute(pos, i0).applyMatrix4(mw);
        _v1.fromBufferAttribute(pos, i1).applyMatrix4(mw);
        _v2.fromBufferAttribute(pos, i2).applyMatrix4(mw);
      }

      const sx0 = (m[0] * _v0.x + m[4] * _v0.y + m[8] * _v0.z + m[12]) * halfW + halfW;
      const sy0 = halfH - (m[1] * _v0.x + m[5] * _v0.y + m[9] * _v0.z + m[13]) * halfH;
      const sz0 = m[2] * _v0.x + m[6] * _v0.y + m[10] * _v0.z + m[14];

      const sx1 = (m[0] * _v1.x + m[4] * _v1.y + m[8] * _v1.z + m[12]) * halfW + halfW;
      const sy1 = halfH - (m[1] * _v1.x + m[5] * _v1.y + m[9] * _v1.z + m[13]) * halfH;
      const sz1 = m[2] * _v1.x + m[6] * _v1.y + m[10] * _v1.z + m[14];

      const sx2 = (m[0] * _v2.x + m[4] * _v2.y + m[8] * _v2.z + m[12]) * halfW + halfW;
      const sy2 = halfH - (m[1] * _v2.x + m[5] * _v2.y + m[9] * _v2.z + m[13]) * halfH;
      const sz2 = m[2] * _v2.x + m[6] * _v2.y + m[10] * _v2.z + m[14];

      const area = (sx1 - sx0) * (sy2 - sy0) - (sy1 - sy0) * (sx2 - sx0);
      if (Math.abs(area) < 0.04) continue;

      const xMin = Math.max(0, Math.floor(Math.min(sx0, sx1, sx2)));
      const xMax = Math.min(RW - 1, Math.ceil(Math.max(sx0, sx1, sx2)));
      const yMin = Math.max(0, Math.floor(Math.min(sy0, sy1, sy2)));
      const yMax = Math.min(RH - 1, Math.ceil(Math.max(sy0, sy1, sy2)));
      if (xMin > xMax || yMin > yMax) continue;

      _e1.subVectors(_v1, _v0);
      _e2.subVectors(_v2, _v0);
      _n.crossVectors(_e1, _e2);
      const nLen = _n.length();
      if (nLen < 1e-8) continue;
      _n.divideScalar(nLen);
      if (_n.dot(_camFwd) > 0) _n.negate();

      const cnx = _n.dot(_camRight);
      const cny = _n.dot(_camUp);
      const cnz = -_n.dot(_camFwd);
      const ndl = _n.dot(_keyDir);
      const hemi = _n.y * 0.5 + 0.5;
      const rim = Math.pow(Math.max(0, 1 - Math.abs(cnz)), 1.75) * (0.28 + fireBounce * 0.34);
      const shade = emissive ? 0.94 : (ndl * 0.58 + hemi * 0.34 + rim + 0.06);

      let col = shade >= 0.44
        ? mixRgb(baseRgb, hiRgb, Math.min(1, (shade - 0.44) / 0.56))
        : mixRgb(shadowRgb, baseRgb, Math.max(0, (shade + 0.22) / 0.66));

      if (!emissive) {
        if (ndl > 0.35) {
          col = mixRgb(col, [255, 240, 210], Math.min(0.14, (ndl - 0.35) * 0.22));
        } else if (ndl < -0.10) {
          col = mixRgb(col, [26, 40, 68], Math.min(0.18, (-0.10 - ndl) * 0.24));
        }
      }

      if (detailPattern === 'crystal_facets') {
        const facet = Math.abs(Math.sin(lx * 24 + ly * 32) + Math.cos(lz * 28));
        if (facet > 1.35 || rim > 0.34) col = mixRgb(col, hiRgb, 0.80);
        else if (facet < 0.45) col = mixRgb(col, shadowRgb, 0.45);
      } else if (detailPattern === 'filigree') {
        const wave = Math.sin(lx * 38 + ly * 26) * Math.cos(lz * 34 - ly * 22);
        if (wave > 0.42 || Math.abs(Math.sin(ly * 28)) > 0.92) col = mixRgb(col, accentRgb, 0.78);
      } else if (detailPattern === 'blade_runes') {
        const rune = Math.sin(ly * 42) * Math.cos(lx * 60);
        if (Math.abs(lx) < 0.032 || rune > 0.52) col = mixRgb(col, accentRgb, 0.85);
      }

      const invArea = 1 / area;
      for (let py = yMin; py <= yMax; py++) {
        const fy = py + 0.5;
        const rowOff = py * RW;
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
          if (z < _zbuf[pIdx]) {
            _zbuf[pIdx] = z;
            _alpha[pIdx] = 255;
            _colR[pIdx] = col[0];
            _colG[pIdx] = col[1];
            _colB[pIdx] = col[2];
            _nxBuf[pIdx] = cnx;
            _nyBuf[pIdx] = cny;
            _bankIdx[pIdx] = bIdx;
            _forceCh[pIdx] = fChCode;
          }
        }
      }
    }
  });

  const glyphs = new Array(outCols * outRows).fill(' ');
  const colors = new Array(outCols * outRows).fill('');
  const cellCount = outCols * outRows;
  const cellHits = new Uint8Array(cellCount);
  const cellR = new Float32Array(cellCount);
  const cellG = new Float32Array(cellCount);
  const cellB = new Float32Array(cellCount);
  const cellNx = new Float32Array(cellCount);
  const cellNy = new Float32Array(cellCount);
  const cellZ = new Float32Array(cellCount);
  const cellBank = new Uint8Array(cellCount);
  const cellForced = new Uint16Array(cellCount);
  let minRow = outRows - 1, maxRow = 0, minCol = outCols - 1, maxCol = 0;

  for (let r = 0; r < outRows; r++) {
    const py0 = r * 4;
    for (let c = 0; c < outCols; c++) {
      const px0 = c * 3;
      let hits = 0, sumR = 0, sumG = 0, sumB = 0, sumNx = 0, sumNy = 0;
      let frontZ = Infinity, domBank = 1, forced = 0;
      for (let dy = 0; dy < 4; dy++) {
        const rowOff = (py0 + dy) * RW;
        for (let dx = 0; dx < 3; dx++) {
          const pi = rowOff + px0 + dx;
          if (_alpha[pi]) {
            hits++;
            sumR += _colR[pi];
            sumG += _colG[pi];
            sumB += _colB[pi];
            sumNx += _nxBuf[pi];
            sumNy += _nyBuf[pi];
            if (_zbuf[pi] < frontZ) {
              frontZ = _zbuf[pi];
              domBank = _bankIdx[pi];
              if (_forceCh[pi]) forced = _forceCh[pi];
            }
          }
        }
      }
      const idx = r * outCols + c;
      cellHits[idx] = hits;
      cellZ[idx] = frontZ;
      if (hits >= 3) {
        if (r < minRow) minRow = r;
        if (r > maxRow) maxRow = r;
        if (c < minCol) minCol = c;
        if (c > maxCol) maxCol = c;
        cellR[idx] = sumR / hits;
        cellG[idx] = sumG / hits;
        cellB[idx] = sumB / hits;
        cellNx[idx] = sumNx / hits;
        cellNy[idx] = sumNy / hits;
        cellBank[idx] = domBank;
        cellForced[idx] = forced;
      }
    }
  }

  const camDepthSpan = Math.max(1, (camera.far || 50) - (camera.near || 0.1));
  const depthCreviceThresh = (2.0 * 0.14) / camDepthSpan;

  for (let r = 0; r < outRows; r++) {
    for (let c = 0; c < outCols; c++) {
      const idx = r * outCols + c;
      const hits = cellHits[idx];
      if (hits < 3) continue;

      let avgR = cellR[idx];
      let avgG = cellG[idx];
      let avgB = cellB[idx];
      const avgNx = cellNx[idx];
      const avgNy = cellNy[idx];
      const frontZ = cellZ[idx];
      const bankName = BANK_LIST[cellBank[idx]];
      const forced = cellForced[idx];

      // Interior normal-crease & Mach-band depth-step detector
      let isInteriorCrease = false;
      let isCreviceRecessed = false;
      let isForegroundLip = false;
      let edgeNx = avgNx;
      let edgeNy = avgNy;
      if (bankName !== 'flame' && c > 0 && c + 1 < outCols && r > 0 && r + 1 < outRows) {
        const iL = idx - 1, iR = idx + 1, iU = idx - outCols, iD = idx + outCols;
        let minNeighborZ = frontZ;
        let maxNeighborZ = frontZ;
        if (cellHits[iL] >= 3) { if (cellZ[iL] < minNeighborZ) minNeighborZ = cellZ[iL]; if (cellZ[iL] > maxNeighborZ) maxNeighborZ = cellZ[iL]; }
        if (cellHits[iR] >= 3) { if (cellZ[iR] < minNeighborZ) minNeighborZ = cellZ[iR]; if (cellZ[iR] > maxNeighborZ) maxNeighborZ = cellZ[iR]; }
        if (cellHits[iU] >= 3) { if (cellZ[iU] < minNeighborZ) minNeighborZ = cellZ[iU]; if (cellZ[iU] > maxNeighborZ) maxNeighborZ = cellZ[iU]; }
        if (cellHits[iD] >= 3) { if (cellZ[iD] < minNeighborZ) minNeighborZ = cellZ[iD]; if (cellZ[iD] > maxNeighborZ) maxNeighborZ = cellZ[iD]; }

        if (minNeighborZ < frontZ - depthCreviceThresh) {
          isCreviceRecessed = true;
          avgR = avgR * 0.64 + 6;
          avgG = avgG * 0.64 + 8;
          avgB = avgB * 0.68 + 14;
        } else if (maxNeighborZ > frontZ + depthCreviceThresh) {
          isForegroundLip = true;
          avgR = Math.min(255, avgR * 1.10 + 6);
          avgG = Math.min(255, avgG * 1.09 + 5);
          avgB = Math.min(255, avgB * 1.06 + 3);
        }

        if (hits > 8 && cellHits[iL] >= 3 && cellHits[iR] >= 3 && cellHits[iU] >= 3 && cellHits[iD] >= 3) {
          const zDiffX = Math.abs(cellZ[iR] - cellZ[iL]);
          const zDiffY = Math.abs(cellZ[iD] - cellZ[iU]);
          const nDiffX = Math.hypot(cellNx[iR] - cellNx[iL], cellNy[iR] - cellNy[iL]);
          const nDiffY = Math.hypot(cellNx[iD] - cellNx[iU], cellNy[iD] - cellNy[iU]);
          const depthStep = Math.max(zDiffX, zDiffY);
          const normCrease = nDiffX + nDiffY;
          if (depthStep > depthCreviceThresh * 1.5 || normCrease > 0.72) {
            isInteriorCrease = true;
            if (!isCreviceRecessed && !isForegroundLip) {
              avgR *= 0.82;
              avgG *= 0.82;
              avgB = Math.min(255, avgB * 0.86 + 6);
            }
            if (zDiffX + nDiffX >= zDiffY + nDiffY) {
              edgeNx = cellNx[iR] - cellNx[iL];
              edgeNy = cellNy[iR] - cellNy[iL];
            } else {
              edgeNx = cellNx[iD] - cellNx[iU];
              edgeNy = cellNy[iD] - cellNy[iU];
            }
          }
        }
      }

      const lum = (0.2126 * avgR + 0.7152 * avgG + 0.0722 * avgB) / 255;

      let ch;
      if (forced) {
        ch = String.fromCharCode(forced);
      } else if (bankName === 'flame') {
        const edgeChars = ['^', "'", '~', '*', 's', '`'];
        ch = edgeChars[(r * 7 + c * 13 + Math.floor(flamePhase * 5)) % edgeChars.length];
      } else if (hits <= 8 || isInteriorCrease) {
        const dirNx = isInteriorCrease ? edgeNx : avgNx;
        const dirNy = isInteriorCrease ? edgeNy : avgNy;
        const ang = Math.atan2(dirNy, dirNx);
        const absA = Math.abs(ang);
        if (absA > 2.6 || absA < 0.55) ch = '|';
        else if (absA > 1.15 && absA < 1.95) ch = '-';
        else ch = (dirNx * dirNy > 0) ? '/' : '\\';
      } else {
        const bank = MATERIAL_BANKS[bankName] || MATERIAL_BANKS.cloth;
        const lumMod = isCreviceRecessed ? Math.max(0, lum - 0.12) : (isForegroundLip ? Math.min(0.99, lum + 0.08) : lum);
        const bi = Math.max(0, Math.min(bank.length - 1, Math.floor(lumMod * bank.length)));
        ch = bank[bi];
      }

      glyphs[idx] = ch;
      colors[idx] = rgbToHexQ(avgR, avgG, avgB);
    }
  }

  return {
    packed: packAscii128(glyphs.join(''), colors, outCols, outRows),
    bounds: { minRow, maxRow, minCol, maxCol }
  };
}
