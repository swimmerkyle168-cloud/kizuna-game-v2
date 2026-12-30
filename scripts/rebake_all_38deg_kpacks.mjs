#!/usr/bin/env node
/**
 * KIZUNA Unified 38° Orthographic Projection Full .kpack.json Rebaker
 *
 * Re-bakes:
 *   - All 25 canonical boss packs (`models/pack/boss_*.kpack.json`)
 *   - Proxy/metadata upgrades for `boss_gatekeeper.kpack.json` and `boss_storm.kpack.json`
 *   - `models/pack/core_heroes.kpack.json` (14 hero avatars)
 *   - `models/pack/core_mobs.kpack.json` (15 dungeon mobs)
 *   - `models/pack/core_insects.kpack.json` (3 forged insect bosses)
 *   - Updates `models/pack/pack_manifest.json`
 *   - Regenerates `pipeline/approved_boss_baselines.json` SHA-256 hashes for the 6 benchmark bosses
 *
 * Usage:
 *   node scripts/rebake_all_38deg_kpacks.mjs [--boss=id] [--skip-core] [--skip-baselines] [--workers=4]
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { execFileSync, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';

import {
  BAKE_PITCH_DEG,
  FLOOR_SQUASH,
  HEIGHT_SCALE,
  COLS,
  ROWS,
  DIRS_8_SPEC,
  autoFitOrtho38Camera,
  createCameraForRig,
  resetRigPose,
  assertRigFinite,
  rasterizeRigToAscii128,
  sampleRigSockets,
} from '../src/shared/kizuna_3d_skeletal_engine.mjs';
import { BATCH1_3D_REGISTRY } from '../src/shared/boss_sources/batch1/batch1_five_bosses_3d.mjs';
import { STAGE2_3D_REGISTRY } from '../src/shared/boss_sources/stage2/stage2_registry_3d.mjs';
import { createLinaSolarBladeRig, applyLinaAttackPose3D, LINA_CAMERA_SPEC } from '../src/shared/boss_sources/lina/lina_solar_blade_3d.mjs';
import { createAnimatableFrostRig, resetRigToNeutral as resetFrost, applyFrostAttackPose } from '../src/shared/boss_sources/frost/frost_3d_animator.mjs';
import { createMoonhowlQuadrupedRig, resetMoonhowlToNeutral, applyMoonhowlPose, CAMERA_CONTRACT as MOON_CAM } from '../src/shared/boss_sources/moonhowl/moonhowl_quadruped_neutral.mjs';
import { buildCharacterRigFromRecipe, DEFAULT_FORGE_RECIPES, POSE_PRESETS } from '../src/shared/kizuna_modular_part_kit.mjs';
import { HERO_AVATAR_RECIPES, MOB_ROSTER_RECIPES } from '../src/shared/kizuna_avatars_mobs_items_3d.mjs';
import { encodePackedFrameToRle, KPACK_SCHEMA } from '../src/game/kpack_streamer.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const PACK_DIR = path.join(ROOT, 'models', 'pack');
const MANIFEST_PATH = path.join(PACK_DIR, 'pack_manifest.json');
const BASELINES_PATH = path.join(ROOT, 'pipeline', 'approved_boss_baselines.json');

const BENCHMARK_6 = ['ronin', 'brinebeard', 'frost', 'lina_reverse', 'vespa', 'moonhowl'];
const ATTACK_IDS = ['A01', 'A02', 'A03', 'A04', 'A05', 'A06', 'A07'];

const CANONICAL_25 = [
  'frost', 'lina_reverse', 'moonhowl',
  'isoka', 'ronin', 'brinebeard', 'conductor', 'vespa',
  'bananqueen', 'dreadnot', 'gargantua', 'hollowwarden', 'honeybear', 'indie',
  'leviathan', 'librarian', 'pip', 'pop', 'porkking', 'sora', 'starweaver',
  'sugarplum', 'thorndjinn', 'timeoracle', 'wobble',
];

function sha256Hex(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function writePackWithBrotli(packPath, obj) {
  const json = JSON.stringify(obj);
  fs.writeFileSync(packPath, json, 'utf8');
  const br = zlib.brotliCompressSync(Buffer.from(json, 'utf8'), {
    params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 6 },
  });
  fs.writeFileSync(`${packPath}.br`, br);
  return Buffer.byteLength(json, 'utf8');
}

function hydrateMaterialColorsForRasterizer(rootGroup) {
  rootGroup.traverse((obj) => {
    if (!obj.isMesh) return;
    if (!obj.userData) obj.userData = {};
    if (!obj.userData.baseRgb && obj.material?.color) {
      const c = obj.material.color;
      const r = Math.round(c.r * 255);
      const g = Math.round(c.g * 255);
      const b = Math.round(c.b * 255);
      obj.userData.baseRgb = [r, g, b];
      obj.userData.shadowRgb = [Math.round(r * 0.36), Math.round(g * 0.38), Math.round(b * 0.44)];
      obj.userData.hiRgb = [Math.min(255, Math.round(r * 1.25 + 24)), Math.min(255, Math.round(g * 1.25 + 24)), Math.min(255, Math.round(b * 1.25 + 24))];
      if (obj.material.emissiveIntensity > 0.25) obj.userData.emissive = true;
    }
  });
}

function ensureNeutralWeaponAlias(rig) {
  if (!rig?.sockets) return;
  if (!rig.sockets.GROUND_ANCHOR && rig.rootGroup) {
    const ga = new THREE.Object3D();
    ga.position.set(0, 0, 0);
    rig.rootGroup.add(ga);
    rig.sockets.GROUND_ANCHOR = ga;
  }
  if (!rig.sockets.WEAPON_TIP_R) {
    const fallback = rig.sockets.STAFF_TIP || rig.sockets.SWORD_TIP || rig.sockets.KATANA_TIP ||
      rig.sockets.BATON_TIP || rig.sockets.STINGER_TIP || rig.sockets.CARD_HAND_R ||
      rig.sockets.BRAWLER_FIST || rig.sockets.CRIMSON_PAW || rig.sockets.MAW_MOUTH ||
      rig.sockets.HAND_CAST_L || rig.sockets.left_hand || rig.sockets.right_hand;
    if (fallback) rig.sockets.WEAPON_TIP_R = fallback;
  }
}

function applyMoonhowlAttackPose3D(rig, atkId, fi) {
  const f = Math.max(0, Math.min(15, Math.round(fi || 0)));
  const t = f / 15;
  const w1 = [0, 0.30, 0.62, 0.90, 1.0, 0.92, 0.28, -0.84, -1.0, -0.86, -0.58, -0.32, -0.14, -0.04, 0, 0][f];
  const wind = Math.max(0, w1);
  const strike = Math.max(0, -w1);
  const p = {};
  if (atkId === 'A01') {
    p.bodyDy = -wind * 0.08 + strike * 0.06;
    p.bodyDx = -wind * 0.14 + strike * 0.26;
    p.chestPitch = wind * 0.14 - strike * 0.22;
    p.headPitch = -wind * 0.18 + strike * 0.24;
    p.shoulderFRRotZ = -wind * 0.62 + strike * 0.84;
    p.jawOpen = 0.32 + strike * 0.56;
    p.crestSpin = t * Math.PI * 1.4;
  } else if (atkId === 'A02') {
    p.headPitch = -0.32 * wind + 0.18 * strike;
    p.jawOpen = 0.45 + 0.55 * strike;
    p.chestPitch = -0.18 * wind + 0.24 * strike;
    p.crestSpin = t * Math.PI * 2.0;
  } else if (atkId === 'A03') {
    p.bodyDy = -wind * 0.16 + strike * 0.26;
    p.bodyDx = -wind * 0.18 + strike * 0.38;
    p.pelvisPitch = wind * 0.20 - strike * 0.26;
    p.shoulderFRRotZ = -wind * 0.48 + strike * 0.78;
    p.shoulderFLRotZ = -wind * 0.42 + strike * 0.72;
    p.hipHRRotZ = wind * 0.36 - strike * 0.58;
    p.jawOpen = 0.62;
  } else if (atkId === 'A04') {
    p.bodyDx = strike * 0.22;
    p.neckPitch = -0.18 * wind + 0.28 * strike;
    p.headYaw = Math.sin(t * Math.PI * 2) * 0.42;
    p.jawOpen = 0.24 + strike * 0.78;
    p.shoulderFRRotZ = strike * 0.45;
  } else if (atkId === 'A05') {
    p.bodyDy = Math.sin(t * Math.PI) * 0.14;
    p.chestYaw = Math.sin(t * Math.PI * 2) * 0.36;
    p.crestSpin = t * Math.PI * 3.0;
    p.tailBaseRotZ = Math.sin(t * Math.PI * 2) * 0.42;
    p.jawOpen = 0.52;
  } else if (atkId === 'A06') {
    const howl = Math.sin(t * Math.PI);
    p.chestPitch = -howl * 0.28;
    p.neckPitch = -howl * 0.52;
    p.headPitch = -howl * 0.36;
    p.jawOpen = 0.35 + howl * 0.65;
    p.crestSpin = t * Math.PI * 2.4;
  } else {
    const chg = [0, 0.20, 0.40, 0.62, 0.80, 0.94, 1.0, 1.0, 0.92, 0.24, 0, 0, 0, 0, 0, 0][f];
    const rel = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0.28, 0.96, 1.0, 0.88, 0.58, 0.26, 0][f];
    p.bodyDy = -chg * 0.14 + rel * 0.28;
    p.bodyDx = -chg * 0.18 + rel * 0.44;
    p.pelvisPitch = chg * 0.22 - rel * 0.32;
    p.shoulderFRRotZ = chg * 0.62 - rel * 0.96;
    p.jawOpen = 0.35 + rel * 0.65;
    p.crestSpin = t * Math.PI * 3.5;
  }
  applyMoonhowlPose(rig.bones, rig.neutralPose, p);
  rig.rootGroup.updateMatrixWorld(true);
}

function getBossSpec(bossId) {
  if (bossId === 'frost') {
    return {
      bossId,
      createRig: () => {
        const rig = createAnimatableFrostRig();
        hydrateMaterialColorsForRasterizer(rig.rootGroup);
        ensureNeutralWeaponAlias(rig);
        return rig;
      },
      resetPose: (rig) => resetFrost(rig),
      applyPose: (rig, atkId, f) => {
        applyFrostAttackPose(rig, atkId, f);
        rig.rootGroup.updateMatrixWorld(true);
      },
      camSpec: { target: [0.0, 1.18, 0.0], halfHeight: 1.44, elevationDeg: BAKE_PITCH_DEG },
      neutralCols: 108,
      neutralRows: 60,
      atkCols: 108,
      atkRows: 60,
    };
  }
  if (bossId === 'moonhowl') {
    return {
      bossId,
      createRig: () => {
        const rig = createMoonhowlQuadrupedRig();
        hydrateMaterialColorsForRasterizer(rig.rootGroup);
        ensureNeutralWeaponAlias(rig);
        return rig;
      },
      resetPose: (rig) => resetMoonhowlToNeutral(rig),
      applyPose: (rig, atkId, f) => applyMoonhowlAttackPose3D(rig, atkId, f),
      camSpec: { target: MOON_CAM.target, halfHeight: MOON_CAM.ortho_half_height, elevationDeg: BAKE_PITCH_DEG },
      neutralCols: 128,
      neutralRows: 74,
      atkCols: 224,
      atkRows: 110,
    };
  }
  if (bossId === 'lina_reverse') {
    return {
      bossId,
      createRig: () => {
        const rig = createLinaSolarBladeRig();
        hydrateMaterialColorsForRasterizer(rig.rootGroup);
        ensureNeutralWeaponAlias(rig);
        return rig;
      },
      resetPose: (rig) => resetRigPose(rig),
      applyPose: (rig, atkId, f) => applyLinaAttackPose3D(rig, atkId, f),
      camSpec: { ...LINA_CAMERA_SPEC, elevationDeg: BAKE_PITCH_DEG },
      neutralCols: 128,
      neutralRows: 74,
      atkCols: 236,
      atkRows: 152,
    };
  }
  if (BATCH1_3D_REGISTRY[bossId]) {
    const b = BATCH1_3D_REGISTRY[bossId];
    return {
      bossId,
      createRig: () => {
        const rig = b.createRig();
        hydrateMaterialColorsForRasterizer(rig.rootGroup);
        ensureNeutralWeaponAlias(rig);
        return rig;
      },
      resetPose: (rig) => resetRigPose(rig),
      applyPose: (rig, atkId, f) => b.applyPose(rig, atkId, f),
      camSpec: { ...b.camSpec, elevationDeg: BAKE_PITCH_DEG },
      neutralCols: 128,
      neutralRows: 74,
      atkCols: 232,
      atkRows: 144,
    };
  }
  if (STAGE2_3D_REGISTRY[bossId]) {
    const s = STAGE2_3D_REGISTRY[bossId];
    return {
      bossId,
      createRig: () => {
        const rig = s.createRig();
        hydrateMaterialColorsForRasterizer(rig.rootGroup);
        ensureNeutralWeaponAlias(rig);
        return rig;
      },
      resetPose: (rig) => resetRigPose(rig),
      applyPose: (rig, atkId, f) => s.applyPose(rig, atkId, f),
      camSpec: { ...s.camSpec, elevationDeg: BAKE_PITCH_DEG },
      neutralCols: 128,
      neutralRows: 74,
      atkCols: 232,
      atkRows: 144,
    };
  }
  throw new Error(`No 3D rig spec for bossId="${bossId}"`);
}

function measurePoseMaxNdc(rootGroup, camera) {
  rootGroup.updateMatrixWorld(true);
  const v = new THREE.Vector3();
  const box = new THREE.Box3();
  let maxAbs = 0;
  rootGroup.traverse((child) => {
    if (!child.isMesh || !child.visible || !child.geometry || child.userData?.excludeFromFit) return;
    if (!child.geometry.boundingBox) child.geometry.computeBoundingBox();
    if (!child.geometry.boundingBox) return;
    box.copy(child.geometry.boundingBox);
    if (!isFinite(box.min.x)) return;
    const mn = box.min, mx = box.max;
    for (const x of [mn.x, mx.x]) {
      for (const y of [mn.y, mx.y]) {
        for (const z of [mn.z, mx.z]) {
          v.set(x, y, z).applyMatrix4(child.matrixWorld).project(camera);
          const m = Math.max(Math.abs(v.x), Math.abs(v.y));
          if (m > maxAbs) maxAbs = m;
        }
      }
    }
  });
  return maxAbs;
}

function bakeSingleBoss(bossId) {
  const t0 = Date.now();
  const spec = getBossSpec(bossId);
  const packPath = path.join(PACK_DIR, `boss_${bossId}.kpack.json`);
  const existing = fs.existsSync(packPath) ? JSON.parse(fs.readFileSync(packPath, 'utf8')) : {};

  // Build fresh rig & run 2-pass auto-fit at 38°
  const rig = spec.createRig();
  const neutralCols = spec.neutralCols;
  const neutralRows = spec.neutralRows;
  const atkCols = spec.atkCols;
  const atkRows = spec.atkRows;

  // For frost/moonhowl, provide a custom reset so autoFit doesn't crash on missing restPose
  const origReset = rig.restPose;
  if (!origReset && spec.resetPose) {
    rig.restPose = {};
  }

  const fitAspectN = (neutralCols * 2.6) / (neutralRows * 4.05);
  const fitAspectA = (atkCols * 2.6) / (atkRows * 4.05);

  // Sample neutral bounds manually using spec.resetPose so ALL rig types work identically
  const sampleBoundsAt = (poseFn, aspect) => {
    let minCamY = Infinity, maxCamY = -Infinity, maxAbsCamX = 0;
    const c = new THREE.Vector3();
    const b = new THREE.Box3();
    for (const dirSpec of DIRS_8_SPEC) {
      spec.resetPose(rig);
      if (poseFn) poseFn(rig);
      rig.rootGroup.rotation.y = dirSpec.yaw;
      rig.rootGroup.updateMatrixWorld(true);
      rig.rootGroup.traverse((child) => {
        if (!child.isMesh || !child.visible || !child.geometry || child.userData?.excludeFromFit) return;
        if (!child.geometry.boundingBox) child.geometry.computeBoundingBox();
        if (!child.geometry.boundingBox) return;
        b.copy(child.geometry.boundingBox);
        if (!isFinite(b.min.x)) return;
        const mn = b.min, mx = b.max;
        for (const x of [mn.x, mx.x]) {
          for (const y of [mn.y, mx.y]) {
            for (const z of [mn.z, mx.z]) {
              c.set(x, y, z).applyMatrix4(child.matrixWorld);
              const cx = c.x;
              const cy = c.y * HEIGHT_SCALE - c.z * FLOOR_SQUASH;
              if (Math.abs(cx) > maxAbsCamX) maxAbsCamX = Math.abs(cx);
              if (cy < minCamY) minCamY = cy;
              if (cy > maxCamY) maxCamY = cy;
            }
          }
        }
      });
    }
    return { minCamY, maxCamY, maxAbsCamX, aspect };
  };

  const makeCamFromBounds = (bounds, refCols, refRows, baseHalfH) => {
    const midCamY = (bounds.minCamY + bounds.maxCamY) * 0.5;
    const targetY = Number((midCamY / HEIGHT_SCALE).toFixed(4));
    const spanY = Math.max(0.5, bounds.maxCamY - bounds.minCamY);
    const maxNdc = 0.84;
    const halfH = Number(Math.max(baseHalfH, spanY / (2 * maxNdc), bounds.maxAbsCamX / (maxNdc * bounds.aspect)).toFixed(4));
    const camSpec = { target: [0.0, targetY, 0.0], halfHeight: halfH, aspect: bounds.aspect, elevationDeg: BAKE_PITCH_DEG };
    const camera = createCameraForRig(camSpec);
    const refW = refCols * 4;
    const refH = refRows * 6;
    const gv = new THREE.Vector3(0, 0, 0).project(camera);
    const gaPx = Math.round((gv.x * 0.5 + 0.5) * refW);
    const gaPy = Math.round((-gv.y * 0.5 + 0.5) * refH);
    const cv = new THREE.Vector3(0, targetY, 0).project(camera);
    const cPy = Math.round((-cv.y * 0.5 + 0.5) * refH);
    const pxPerMeter = Number(((refH / 2) / halfH).toFixed(4));
    return { camera, camSpec, halfHeight: halfH, targetY, pxPerMeter, groundAnchorPx: [gaPx, gaPy], centerOffsetY: cPy - gaPy };
  };

  // Pass 1: neutral bounds
  const nBounds = sampleBoundsAt(null, fitAspectN);
  // Pass 1b: sweep all 16 frames of A01..A07 across all 8 azimuths
  let aMinY = nBounds.minCamY, aMaxY = nBounds.maxCamY, aMaxX = nBounds.maxAbsCamX;
  const sweepFrames = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15];
  for (const atkId of ATTACK_IDS) {
    for (const fi of sweepFrames) {
      const ab = sampleBoundsAt((r) => spec.applyPose(r, atkId, fi), fitAspectA);
      if (ab.minCamY < aMinY) aMinY = ab.minCamY;
      if (ab.maxCamY > aMaxY) aMaxY = ab.maxCamY;
      if (ab.maxAbsCamX > aMaxX) aMaxX = ab.maxAbsCamX;
    }
  }

  const fitN = makeCamFromBounds(nBounds, neutralCols, neutralRows, spec.camSpec.halfHeight || 1.24);
  const fitA = makeCamFromBounds({ minCamY: aMinY, maxCamY: aMaxY, maxAbsCamX: aMaxX, aspect: fitAspectA }, atkCols, atkRows, fitN.halfHeight);

  const palette = [];
  const lookup = new Map();
  let maxNdcObserved = 0;

  // Bake neutral (8 dirs)
  const neutral = {};
  const neutralSockets = {};
  for (const dirSpec of DIRS_8_SPEC) {
    spec.resetPose(rig);
    rig.rootGroup.rotation.y = dirSpec.yaw;
    rig.rootGroup.updateMatrixWorld(true);
    const ndc = measurePoseMaxNdc(rig.rootGroup, fitN.camera);
    if (ndc > maxNdcObserved) maxNdcObserved = ndc;
    const { packed } = rasterizeRigToAscii128(rig.rootGroup, fitN.camera, { cols: neutralCols, rows: neutralRows });
    const sockets = sampleRigSockets(rig, fitN.camera, { cols: neutralCols, rows: neutralRows });
    neutralSockets[dirSpec.code] = sockets;
    neutral[dirSpec.code] = encodePackedFrameToRle({ ...packed, sockets }, lookup, palette);
  }

  // Bake attacks (8 dirs × 7 attacks × 16 frames)
  const attacks = {};
  for (const dirSpec of DIRS_8_SPEC) {
    const dir = dirSpec.code;
    attacks[dir] = {};
    for (const atkId of ATTACK_IDS) {
      const frames = [];
      for (let f = 0; f < 16; f++) {
        spec.resetPose(rig);
        spec.applyPose(rig, atkId, f);
        rig.rootGroup.rotation.y = dirSpec.yaw;
        rig.rootGroup.updateMatrixWorld(true);
        const ndc = measurePoseMaxNdc(rig.rootGroup, fitA.camera);
        if (ndc > maxNdcObserved) maxNdcObserved = ndc;
        const { packed } = rasterizeRigToAscii128(rig.rootGroup, fitA.camera, { cols: atkCols, rows: atkRows });
        const sockets = sampleRigSockets(rig, fitA.camera, { cols: atkCols, rows: atkRows });
        frames.push(encodePackedFrameToRle({ ...packed, sockets }, lookup, palette));
      }
      attacks[dir][atkId] = frames;
    }
  }

  // Seed existing projectile colors safely into the NEW palette? Wait — re-index existing projectiles cleanly via existing.palette!
  const remapFrame = (fr, oldPalette) => {
    if (!fr || !Array.isArray(fr.rows)) return fr;
    const rows = fr.rows.map(([ry, rowStr]) => {
      if (!rowStr) return [ry, rowStr];
      const segs = rowStr.split('\t').map((seg) => {
        const parts = seg.split(':');
        if (parts.length < 3) return seg;
        const oldIdx = Number(parts[1]);
        const hex = (oldPalette[oldIdx] || '#ffffff').toLowerCase();
        let ni = lookup.get(hex);
        if (ni === undefined) {
          ni = palette.length;
          lookup.set(hex, ni);
          palette.push(hex);
        }
        parts[1] = String(ni);
        return parts.join(':');
      });
      return [ry, segs.join('\t')];
    });
    return { ...fr, rows };
  };

  const oldPal = existing.palette || [];
  const projectiles = {};
  for (const [k, fr] of Object.entries(existing.projectiles || {})) {
    projectiles[k] = remapFrame(fr, oldPal);
  }
  const projectileStages = {};
  for (const [k, stObj] of Object.entries(existing.projectileStages || {})) {
    projectileStages[k] = {};
    for (const [sk, sv] of Object.entries(stObj || {})) {
      if (Array.isArray(sv)) {
        projectileStages[k][sk] = sv.map((fr) => remapFrame(fr, oldPal));
      } else if (sv && typeof sv === 'object') {
        projectileStages[k][sk] = {};
        for (const [dk, dv] of Object.entries(sv)) {
          projectileStages[k][sk][dk] = Array.isArray(dv) ? dv.map((fr) => remapFrame(fr, oldPal)) : dv;
        }
      } else {
        projectileStages[k][sk] = sv;
      }
    }
  }

  const outPack = {
    schema: KPACK_SCHEMA,
    packId: `boss_${bossId}`,
    bossId,
    displayName: existing.displayName || bossId,
    rigArchetype: existing.rigArchetype || 'HUMANOID',
    isOrbEntity: Boolean(existing.isOrbEntity),
    bakePitchDeg: BAKE_PITCH_DEG,
    halfHeight: fitA.halfHeight,
    targetY: fitA.targetY,
    pxPerMeter: fitN.pxPerMeter,
    groundAnchorPx: fitN.groundAnchorPx,
    centerOffsetY: fitN.centerOffsetY,
    neutralCam: {
      halfHeight: fitN.halfHeight,
      targetY: fitN.targetY,
      pxPerMeter: fitN.pxPerMeter,
      groundAnchorPx: fitN.groundAnchorPx,
      centerOffsetY: fitN.centerOffsetY,
      cols: neutralCols,
      rows: neutralRows,
    },
    attackCam: {
      halfHeight: fitA.halfHeight,
      targetY: fitA.targetY,
      pxPerMeter: fitA.pxPerMeter,
      groundAnchorPx: fitA.groundAnchorPx,
      centerOffsetY: fitA.centerOffsetY,
      cols: atkCols,
      rows: atkRows,
    },
    neutralSockets,
    palette,
    neutral,
    attacks,
    projectiles,
    projectileStages,
    attackAssetIndex: existing.attackAssetIndex || {},
    ...(existing.weaponMetadata ? { weaponMetadata: existing.weaponMetadata } : {}),
    ...(existing.projectileDesignSheets ? { projectileDesignSheets: existing.projectileDesignSheets } : {}),
  };

  const bytes = writePackWithBrotli(packPath, outPack);
  const elapsed = ((Date.now() - t0) / 1000).toFixed(1);
  console.log(`[38° BAKE] boss_${bossId}: ${(bytes / (1024 * 1024)).toFixed(2)} MB | pal=${palette.length} | maxNDC=${maxNdcObserved.toFixed(3)} | halfH=${fitA.halfHeight} | ${elapsed}s`);
  return { bossId, bytes, maxNdc: maxNdcObserved };
}

function bakeCoreBundle(packId, recipes, poseList = ['idle', 'windup', 'active'], opts = {}) {
  const t0 = Date.now();
  const packPath = path.join(PACK_DIR, `${packId}.kpack.json`);
  const existing = fs.existsSync(packPath) ? JSON.parse(fs.readFileSync(packPath, 'utf8')) : {};
  const onlyIds = Array.isArray(opts.onlyIds) && opts.onlyIds.length > 0 ? new Set(opts.onlyIds) : null;
  const oldPal = existing.palette || [];
  const palette = onlyIds && Array.isArray(oldPal) ? [...oldPal] : [];
  const lookup = new Map();
  palette.forEach((h, i) => lookup.set(String(h).toLowerCase(), i));
  const entities = onlyIds && existing.entities ? { ...existing.entities } : {};

  for (const rawRec of recipes) {
    const id = rawRec.id;
    if (onlyIds && !onlyIds.has(id)) continue;
    const rig = buildCharacterRigFromRecipe(rawRec);
    hydrateMaterialColorsForRasterizer(rig.rootGroup);
    ensureNeutralWeaponAlias(rig);
    const baseSpec = rig.camSpec || rig.archetype?.camSpec || { target: [0, 1.0, 0], halfHeight: 1.44, elevationDeg: BAKE_PITCH_DEG };
    const fit = autoFitOrtho38Camera(rig, [], { ...baseSpec, elevationDeg: BAKE_PITCH_DEG }, { cols: COLS, rows: ROWS });

    const dirs = {};
    const neutralSockets = {};
    for (const dirSpec of DIRS_8_SPEC) {
      resetRigPose(rig);
      rig.rootGroup.rotation.y = dirSpec.yaw;
      rig.rootGroup.updateMatrixWorld(true);
      const { packed } = rasterizeRigToAscii128(rig.rootGroup, fit.camera, { cols: COLS, rows: ROWS });
      const sockets = sampleRigSockets(rig, fit.camera, { cols: COLS, rows: ROWS });
      neutralSockets[dirSpec.code] = sockets;
      dirs[dirSpec.code] = encodePackedFrameToRle({ ...packed, sockets }, lookup, palette);
    }

    const poses = {};
    for (const poseKey of poseList) {
      poses[poseKey] = {};
      for (const dirSpec of DIRS_8_SPEC) {
        resetRigPose(rig);
        if (poseKey === 'windup' && rig.bones?.upper_arm_R) {
          rig.bones.upper_arm_R.rotation.x = -0.65;
          if (rig.bones.spine) rig.bones.spine.rotation.y = -0.25;
        } else if (poseKey === 'active' && rig.bones?.upper_arm_R) {
          rig.bones.upper_arm_R.rotation.x = 0.72;
          if (rig.bones.spine) { rig.bones.spine.rotation.x = 0.22; rig.bones.spine.rotation.y = 0.32; }
        } else if (poseKey === 'walk' && rig.bones?.thigh_R) {
          rig.bones.thigh_R.rotation.x = -0.35;
          if (rig.bones.thigh_L) rig.bones.thigh_L.rotation.x = 0.35;
        } else if (poseKey === 'dash' && rig.bones?.spine) {
          rig.bones.spine.rotation.x = 0.42;
          if (rig.bones.thigh_R) rig.bones.thigh_R.rotation.x = -0.32;
          if (rig.bones.thigh_L) rig.bones.thigh_L.rotation.x = 0.40;
          if (rig.bones.upper_arm_R) rig.bones.upper_arm_R.rotation.x = 0.55;
        } else if (poseKey === 'hit_react') {
          if (rig.bones?.spine) { rig.bones.spine.rotation.x = -0.40; rig.bones.spine.rotation.y = -0.22; }
          if (rig.bones?.head) rig.bones.head.rotation.x = -0.28;
          if (rig.bones?.upper_arm_R) rig.bones.upper_arm_R.rotation.z = 0.52;
          if (rig.bones?.upper_arm_L) rig.bones.upper_arm_L.rotation.z = -0.48;
          if (rig.bones?.pelvis) rig.bones.pelvis.position.z = -0.14;
        } else if (poseKey === 'dead') {
          if (rig.bones?.pelvis) { rig.bones.pelvis.rotation.x = -1.28; rig.bones.pelvis.position.y = Math.max(0.18, (rig.bones.pelvis.position.y || 0.9) * 0.24); }
          if (rig.bones?.upper_arm_R) rig.bones.upper_arm_R.rotation.z = 0.72;
          if (rig.bones?.upper_arm_L) rig.bones.upper_arm_L.rotation.z = -0.68;
          if (rig.bones?.head) rig.bones.head.rotation.x = -0.25;
        } else if (poseKey === 'transform') {
          if (rig.bones?.spine) rig.bones.spine.rotation.x = -0.22;
          if (rig.bones?.chest) rig.bones.chest.rotation.x = -0.14;
          if (rig.bones?.upper_arm_R) { rig.bones.upper_arm_R.rotation.z = 0.95; rig.bones.upper_arm_R.rotation.x = -0.35; }
          if (rig.bones?.upper_arm_L) { rig.bones.upper_arm_L.rotation.z = -0.95; rig.bones.upper_arm_L.rotation.x = -0.35; }
          if (rig.bones?.thigh_R) rig.bones.thigh_R.rotation.z = 0.22;
          if (rig.bones?.thigh_L) rig.bones.thigh_L.rotation.z = -0.22;
        }
        rig.rootGroup.rotation.y = dirSpec.yaw;
        rig.rootGroup.updateMatrixWorld(true);
        const { packed } = rasterizeRigToAscii128(rig.rootGroup, fit.camera, { cols: COLS, rows: ROWS });
        const sockets = sampleRigSockets(rig, fit.camera, { cols: COLS, rows: ROWS });
        poses[poseKey][dirSpec.code] = encodePackedFrameToRle({ ...packed, sockets }, lookup, palette);
      }
    }

    const prevEnt = existing.entities?.[id] || {};
    entities[id] = {
      id,
      displayName: prevEnt.displayName || rawRec.name || id,
      entityClass: prevEnt.entityClass || rawRec.entityClass || 'HERO',
      archetype: rawRec.archetype || prevEnt.archetype || 'humanoid_athletic',
      accentHex: prevEnt.accentHex || '#facc15',
      glowHex: prevEnt.glowHex || '#38bdf8',
      fxProfile: prevEnt.fxProfile || null,
      bakePitchDeg: BAKE_PITCH_DEG,
      halfHeight: fit.halfHeight,
      targetY: fit.targetY,
      pxPerMeter: fit.pxPerMeter,
      groundAnchorPx: fit.groundAnchorPx,
      centerOffsetY: fit.centerOffsetY,
      neutralSockets,
      dirs,
      poses,
    };
  }

  // Remap existing projectiles into new palette
  const remapFrame = (fr) => {
    if (!fr || !Array.isArray(fr.rows)) return fr;
    const rows = fr.rows.map(([ry, rowStr]) => {
      if (!rowStr) return [ry, rowStr];
      const segs = rowStr.split('\t').map((seg) => {
        const parts = seg.split(':');
        if (parts.length < 3) return seg;
        const hex = (oldPal[Number(parts[1])] || '#ffffff').toLowerCase();
        let ni = lookup.get(hex);
        if (ni === undefined) { ni = palette.length; lookup.set(hex, ni); palette.push(hex); }
        parts[1] = String(ni);
        return parts.join(':');
      });
      return [ry, segs.join('\t')];
    });
    return { ...fr, rows };
  };
  const projectiles = {};
  for (const [k, fr] of Object.entries(existing.projectiles || {})) {
    projectiles[k] = remapFrame(fr);
  }

  const outPack = {
    schema: KPACK_SCHEMA,
    packId,
    bakePitchDeg: BAKE_PITCH_DEG,
    groundAnchorPx: [Math.round(COLS * 2), Math.round(ROWS * 5.2)],
    centerOffsetY: -108,
    palette,
    entities,
    ...(Object.keys(projectiles).length > 0 ? { projectiles } : {}),
    ...(existing.attackAssetIndex ? { attackAssetIndex: existing.attackAssetIndex } : {}),
    ...(existing.projectileDesignSheets ? { projectileDesignSheets: existing.projectileDesignSheets } : {}),
  };
  const bytes = writePackWithBrotli(packPath, outPack);
  console.log(`[38° CORE] ${packId}: ${Object.keys(entities).length} entities | ${(bytes / (1024 * 1024)).toFixed(2)} MB | ${((Date.now() - t0) / 1000).toFixed(1)}s`);
  return { bytes, count: Object.keys(entities).length };
}

function remapRleFrameToPalette(fr, oldPal, lookup, palette) {
  if (!fr || !Array.isArray(fr.rows)) return fr;
  const rows = fr.rows.map(([ry, rowStr]) => {
    if (!rowStr) return [ry, rowStr];
    const segs = rowStr.split('\t').map((seg) => {
      const parts = seg.split(':');
      if (parts.length < 3) return seg;
      const hex = (oldPal[Number(parts[1])] || '#ffffff').toLowerCase();
      let ni = lookup.get(hex);
      if (ni === undefined) { ni = palette.length; lookup.set(hex, ni); palette.push(hex); }
      parts[1] = String(ni);
      return parts.join(':');
    });
    return [ry, segs.join('\t')];
  });
  return { ...fr, rows };
}

function bakeSculptedTbdBossPack(packFile, recipe, metaOverrides = {}) {
  const t0 = Date.now();
  const packPath = path.join(PACK_DIR, packFile);
  const existing = fs.existsSync(packPath) ? JSON.parse(fs.readFileSync(packPath, 'utf8')) : {};
  const oldPal = existing.palette || [];
  const palette = [];
  const lookup = new Map();

  const rig = buildCharacterRigFromRecipe(recipe);
  hydrateMaterialColorsForRasterizer(rig.rootGroup);
  ensureNeutralWeaponAlias(rig);
  const baseSpec = rig.camSpec || rig.archetype?.camSpec || { target: [0, 1.05, 0], halfHeight: 1.56, elevationDeg: BAKE_PITCH_DEG };
  const fit = autoFitOrtho38Camera(rig, [], { ...baseSpec, elevationDeg: BAKE_PITCH_DEG }, { cols: COLS, rows: ROWS });

  const neutral = {};
  const neutralSockets = {};
  for (const dirSpec of DIRS_8_SPEC) {
    resetRigPose(rig);
    rig.rootGroup.rotation.y = dirSpec.yaw;
    rig.rootGroup.updateMatrixWorld(true);
    const { packed } = rasterizeRigToAscii128(rig.rootGroup, fit.camera, { cols: COLS, rows: ROWS });
    const sockets = sampleRigSockets(rig, fit.camera, { cols: COLS, rows: ROWS });
    neutralSockets[dirSpec.code] = sockets;
    neutral[dirSpec.code] = encodePackedFrameToRle({ ...packed, sockets }, lookup, palette);
  }

  const projectiles = {};
  for (const [k, fr] of Object.entries(existing.projectiles || {})) {
    projectiles[k] = remapRleFrameToPalette(fr, oldPal, lookup, palette);
  }
  const projectileStages = {};
  for (const [k, st] of Object.entries(existing.projectileStages || {})) {
    const outSt = {};
    for (const [sk, arr] of Object.entries(st || {})) {
      outSt[sk] = Array.isArray(arr) ? arr.map((fr) => remapRleFrameToPalette(fr, oldPal, lookup, palette)) : arr;
    }
    projectileStages[k] = outSt;
  }

  const outPack = {
    ...existing,
    schema: KPACK_SCHEMA,
    bakePitchDeg: BAKE_PITCH_DEG,
    halfHeight: fit.halfHeight,
    targetY: fit.targetY,
    pxPerMeter: fit.pxPerMeter,
    groundAnchorPx: fit.groundAnchorPx,
    centerOffsetY: fit.centerOffsetY,
    neutralCam: {
      halfHeight: fit.halfHeight,
      targetY: fit.targetY,
      pxPerMeter: fit.pxPerMeter,
      groundAnchorPx: fit.groundAnchorPx,
      centerOffsetY: fit.centerOffsetY,
      cols: COLS,
      rows: ROWS,
    },
    neutralSockets,
    palette,
    neutral,
    attacks: existing.attacks || {},
    projectiles,
    projectileStages,
    attackAssetIndex: existing.attackAssetIndex || Object.keys(projectiles),
    ...metaOverrides,
  };

  const bytes = writePackWithBrotli(packPath, outPack);
  console.log(`[38° SCULPTED TBD] ${packFile}: ${(bytes / 1024).toFixed(1)} KB | pal=${palette.length} | halfH=${fit.halfHeight} | ${((Date.now() - t0) / 1000).toFixed(1)}s`);
}

function upgradeProxyBossPacks() {
  const stormRecipe = DEFAULT_FORGE_RECIPES.find((r) => r.id === 'forge_storm_sovereign');
  if (stormRecipe) {
    bakeSculptedTbdBossPack('boss_storm.kpack.json', stormRecipe, {
      packId: 'boss_storm',
      bossId: 'storm',
      displayName: 'Storm Sovereign',
      excelStatus: 'EXCEL_SLOT_TBD',
      fallback: false,
    });
  }
  const gatekeeperRecipe = {
    id: 'forge_sanctum_gatekeeper',
    name: 'Sora Gateguard — Sanctum Gatekeeper',
    archetype: 'humanoid_heavy',
    stanceId: 'samurai_ready',
    paletteId: 'maestro_amethyst',
    parts: {
      head: 'dread_tvisor_helm',
      hair: 'none',
      headgear: 'frost_crystal_diadem',
      collar: 'armored_gorget',
      torso: 'conductor_tuxedo',
      shoulders: 'moon_crescent_mantle',
      waist: 'star_astrolabe_rings',
      legs: 'armored_hip_faulds',
      arms: 'conductor_gold_cuff_gloves',
      backProp: 'starweaver_cosmic_cloak',
      weaponR: 'glacial_spire_staff',
      weaponL: 'thorned_tower_shield',
    },
  };
  bakeSculptedTbdBossPack('boss_gatekeeper.kpack.json', gatekeeperRecipe, {
    packId: 'boss_gatekeeper',
    bossId: 'gatekeeper',
    displayName: 'Sora Gateguard',
    excelStatus: 'EXCEL_SLOT_TBD',
    fallback: false,
  });
}

function syncBoss30NeutralsPack() {
  const out = { bakePitchDeg: BAKE_PITCH_DEG };
  for (const file of fs.readdirSync(PACK_DIR).filter((f) => f.startsWith('boss_') && f.endsWith('.kpack.json') && f !== 'boss_30_neutrals.kpack.json' && f !== 'boss_projectiles_hd_ascii.kpack.json').sort()) {
    const key = file.replace(/\.kpack\.json$/, '');
    const p = JSON.parse(fs.readFileSync(path.join(PACK_DIR, file), 'utf8'));
    out[key] = {
      palette: p.palette || [],
      neutral: p.neutral || {},
      neutralSockets: p.neutralSockets || {},
      displayName: p.displayName || p.bossId || key,
    };
  }
  const insectsPath = path.join(PACK_DIR, 'core_insects.kpack.json');
  if (fs.existsSync(insectsPath)) {
    const ins = JSON.parse(fs.readFileSync(insectsPath, 'utf8'));
    const slimEntities = {};
    for (const [eid, ent] of Object.entries(ins.entities || {})) {
      slimEntities[eid] = {
        id: ent.id || eid,
        displayName: ent.displayName || eid,
        dirs: ent.dirs || {},
        neutralSockets: ent.neutralSockets || {},
      };
    }
    out.core_insects = { palette: ins.palette || [], entities: slimEntities };
  }
  const outPath = path.join(PACK_DIR, 'boss_30_neutrals.kpack.json');
  const bytes = writePackWithBrotli(outPath, out);
  console.log(`[NEUTRALS SYNC] boss_30_neutrals.kpack.json: ${Object.keys(out).length - 1} packs | ${(bytes / (1024 * 1024)).toFixed(2)} MB`);
}

function updateManifest() {
  const manifest = fs.existsSync(MANIFEST_PATH)
    ? JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'))
    : { schema: KPACK_SCHEMA, packs: {} };
  manifest.generatedAt = new Date().toISOString();
  manifest.bakePitchDeg = BAKE_PITCH_DEG;
  let total = 0;
  for (const file of fs.readdirSync(PACK_DIR).filter((f) => f.endsWith('.kpack.json')).sort()) {
    const id = file.replace(/\.kpack\.json$/, '');
    const bytes = fs.statSync(path.join(PACK_DIR, file)).size;
    total += bytes;
    manifest.packs[id] = { ...(manifest.packs[id] || {}), bytes, bakePitchDeg: BAKE_PITCH_DEG };
  }
  manifest.totalPackedBytes = total;
  manifest.totalPackedMB = Number((total / (1024 * 1024)).toFixed(2));
  fs.writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2), 'utf8');
  console.log(`[MANIFEST] Updated ${Object.keys(manifest.packs).length} packs (${manifest.totalPackedMB} MB)`);
}

function regenerateApprovedBaselines() {
  const out = {};
  for (const bossId of BENCHMARK_6) {
    const full = path.join(PACK_DIR, `boss_${bossId}.kpack.json`);
    const raw = fs.readFileSync(full);
    const p = JSON.parse(raw.toString('utf8'));
    if (p.bakePitchDeg !== BAKE_PITCH_DEG) {
      throw new Error(`Cannot regenerate baseline for ${bossId}: bakePitchDeg=${p.bakePitchDeg}`);
    }
    out[bossId] = {
      fileSha256: sha256Hex(raw),
      neutralHash: sha256Hex(Buffer.from(JSON.stringify(p.neutral))),
      attacksHash: sha256Hex(Buffer.from(JSON.stringify(p.attacks))),
      projectilesHash: sha256Hex(Buffer.from(JSON.stringify(p.projectiles))),
      projKeys: Object.keys(p.projectiles || {}),
      attackKeys: Object.keys(p.attacks?.S || {}),
      bakePitchDeg: BAKE_PITCH_DEG,
    };
  }
  fs.writeFileSync(BASELINES_PATH, JSON.stringify(out, null, 2) + '\n', 'utf8');
  console.log(`[BASELINES] Regenerated SHA-256 hashes for ${BENCHMARK_6.length} benchmark bosses @ 38°`);
}

function runWorkerBoss(bossId) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [__filename, `--boss=${bossId}`, '--skip-manifest'], { stdio: 'inherit' });
    child.on('exit', (code) => (code === 0 ? resolve() : reject(new Error(`Worker failed for ${bossId} (exit ${code})`))));
  });
}

async function main() {
  const args = process.argv.slice(2);
  const bossArg = args.find((a) => a.startsWith('--boss='));
  const bossesArg = args.find((a) => a.startsWith('--bosses='));
  const workersArg = args.find((a) => a.startsWith('--workers='));
  const workers = Math.max(1, Math.min(8, Number(workersArg?.split('=')[1] || 4)));

  const heroArg = args.find((a) => a.startsWith('--hero='));
  if (heroArg) {
    const heroIds = heroArg.split('=')[1].split(',').map((s) => s.trim()).filter(Boolean);
    bakeCoreBundle('core_heroes', HERO_AVATAR_RECIPES, ['idle', 'windup', 'active', 'walk', 'dash', 'hit_react', 'dead', 'transform'], { onlyIds: heroIds });
    updateManifest();
    return;
  }

  if (bossArg) {
    const bossId = bossArg.split('=')[1];
    bakeSingleBoss(bossId);
    if (!args.includes('--skip-manifest')) updateManifest();
    return;
  }

  if (args.includes('--tbd-bosses') || args.includes('--insects') || args.includes('--sync-neutrals')) {
    if (args.includes('--tbd-bosses')) upgradeProxyBossPacks();
    if (args.includes('--insects')) {
      const insectRecipes = DEFAULT_FORGE_RECIPES.filter((r) =>
        r.id === 'forge_crimson_hornet' || r.id === 'forge_broodmother_widow' || r.id === 'forge_scarab_juggernaut'
      );
      bakeCoreBundle('core_insects', insectRecipes, ['idle', 'windup', 'active']);
    }
    if (args.includes('--sync-neutrals')) syncBoss30NeutralsPack();
    if (!args.includes('--skip-manifest')) updateManifest();
    return;
  }

  const tStart = Date.now();
  const bossList = bossesArg
    ? bossesArg.split('=')[1].split(',').map((s) => s.trim()).filter(Boolean)
    : [...CANONICAL_25];
  console.log(`=== KIZUNA 38° FULL RE-BAKE (${bossList.length} bosses + core bundles, workers=${workers}) ===`);

  // Bake selected bosses in parallel worker batches
  const queue = [...bossList];
  const running = [];
  while (queue.length > 0 || running.length > 0) {
    while (queue.length > 0 && running.length < workers) {
      const next = queue.shift();
      const pr = runWorkerBoss(next).finally(() => {
        const i = running.indexOf(pr);
        if (i >= 0) running.splice(i, 1);
      });
      running.push(pr);
    }
    if (running.length > 0) await Promise.race(running);
  }

  // Upgrade sculpted TBD boss packs
  if (!args.includes('--skip-tbd')) {
    upgradeProxyBossPacks();
  }

  // Bake core bundles
  if (!args.includes('--skip-core')) {
    bakeCoreBundle('core_heroes', HERO_AVATAR_RECIPES, ['idle', 'windup', 'active', 'walk', 'dash', 'hit_react', 'dead', 'transform']);
    bakeCoreBundle('core_mobs', MOB_ROSTER_RECIPES, ['idle', 'windup', 'active']);
    const insectRecipes = DEFAULT_FORGE_RECIPES.filter((r) =>
      r.id === 'forge_crimson_hornet' || r.id === 'forge_broodmother_widow' || r.id === 'forge_scarab_juggernaut'
    );
    bakeCoreBundle('core_insects', insectRecipes, ['idle', 'windup', 'active']);
  }

  syncBoss30NeutralsPack();
  updateManifest();

  if (!args.includes('--skip-baselines')) {
    regenerateApprovedBaselines();
  }

  console.log(`=== 38° RE-BAKE COMPLETE in ${((Date.now() - tStart) / 1000).toFixed(1)}s ===`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
