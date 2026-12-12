#!/usr/bin/env node
// Bakes Frost (Ice Angel Wings) and Lina Reverse (Fire Demon Wings) 8-direction neutral & 16-frame attack JSONs
// directly from their upgraded 3D skeletal rigs, preserving all existing schema & metadata parity keys!

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import {
  COLS,
  ROWS,
  DIRS_8_SPEC,
  hexToRgb,
  createCameraForRig,
  resetRigPose,
  listPartObjectsManifest,
  rasterizeRigToAscii128,
  sampleRigSockets
} from './lib/kizuna_3d_skeletal_engine.mjs';
import {
  IDLE_TIMELINE,
  createAnimatableFrostRig,
  resetRigToNeutral,
  applyIdlePose,
  applyFrostAttackPose
} from '../models/source/frost/frost_3d_animator.mjs';
import {
  createLinaSolarBladeRig,
  applyLinaAttackPose3D,
  LINA_CAMERA_SPEC
} from '../models/source/lina/lina_solar_blade_3d.mjs';

const ATK_IDS = ['A01', 'A02', 'A03', 'A04', 'A05', 'A06', 'A07'];
const STAGES_16 = [
  'TELEGRAPH', 'TELEGRAPH', 'TELEGRAPH', 'TELEGRAPH',
  'TELEGRAPH', 'TELEGRAPH', 'TELEGRAPH', 'ACTIVE',
  'ACTIVE', 'ACTIVE', 'ACTIVE', 'ACTIVE',
  'RECOVERY', 'RECOVERY', 'RECOVERY', 'RECOVERY'
];

const __SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const EXPORT_DIR = path.resolve(__SCRIPT_DIR, '../models/export');

function hydrateFrostUserData(rootGroup) {
  rootGroup.traverse((obj) => {
    if (!obj.isMesh || !obj.userData) return;
    const u = obj.userData;
    const baseHex = u.baseColorHex || '#b4dcff';
    const shadowHex = u.shadowColorHex || '#5a94cf';
    const hiHex = u.hiColorHex || '#ffffff';
    u.baseRgb = hexToRgb(baseHex);
    u.shadowRgb = hexToRgb(shadowHex);
    u.hiRgb = hexToRgb(hiHex);
    const mid = String(u.materialId || '').toLowerCase();
    const sem = String(u.semantic || '').toLowerCase();
    if (mid.includes('ice_cape') || sem.includes('cape') || sem.includes('wing')) {
      u.bank = 'wing';
      u.emissive = true;
    } else if (mid.includes('orb') || mid.includes('iris') || mid.includes('crystal') || mid.includes('glow')) {
      u.bank = 'glow';
      u.emissive = true;
    } else if (mid.includes('gold') || mid.includes('crown') || mid.includes('trim')) {
      u.bank = 'gold';
    } else if (mid.includes('hair')) {
      u.bank = 'hair';
      u.detailPattern = 'hair_waves';
    } else if (mid.includes('skin') || mid.includes('face') || mid.includes('lip')) {
      u.bank = 'skin';
    } else if (mid.includes('staff') || mid.includes('metal') || mid.includes('boot')) {
      u.bank = 'armor';
    } else {
      u.bank = 'cloth';
      u.detailPattern = 'pleats';
    }
  });
}

function projectFrostSockets(rig, camera, cols, rows) {
  rig.rootGroup.updateMatrixWorld(true);
  const out = {};
  const v = new THREE.Vector3();
  const sampleOne = (obj) => {
    if (!obj) return { pixel: [cols * 2, rows * 3] };
    obj.getWorldPosition(v);
    const world = [Number(v.x.toFixed(4)), Number(v.y.toFixed(4)), Number(v.z.toFixed(4))];
    v.project(camera);
    const col = Math.max(0, Math.min(cols - 1, ((v.x + 1) * 0.5) * cols));
    const row = Math.max(0, Math.min(rows - 1, ((1 - v.y) * 0.5) * rows));
    return {
      world,
      pixel: [Number((col * 4).toFixed(1)), Number((row * 6).toFixed(1))]
    };
  };
  const s = rig.sockets || {};
  out.STAFF_TIP = sampleOne(s.STAFF_TIP || s.staff_tip);
  out.STAFF_CRYSTAL = sampleOne(s.staff_crystal_core || s.STAFF_CRYSTAL);
  out.staff_crystal_core = sampleOne(s.staff_crystal_core || s.STAFF_CRYSTAL);
  out.chest_core = sampleOne(s.chest_core);
  out.left_hand = sampleOne(s.left_hand);
  out.right_hand = sampleOne(s.right_hand);
  out.ground_anchor = sampleOne(s.ground_anchor);
  return out;
}

function bakeFrostWings() {
  const FROST_COLS = 108;
  const FROST_ROWS = 60;
  const rig = createAnimatableFrostRig();
  hydrateFrostUserData(rig.rootGroup);

  // Orthographic camera tuned so Frost's tall Ice Angel Wings (span ~2.1m, apex ~2.4m) never clip in 108x60!
  const frostCam = createCameraForRig({
    target: [0.0, 1.18, 0.0],
    halfHeight: 1.44,
    aspect: (FROST_COLS * 4) / (FROST_ROWS * 6),
    elevationDeg: 8
  });

  // 1. Neutral 8-dir runtime JSON (preserve all metadata & update ascii_108 per direction)
  const neutralPath = path.join(EXPORT_DIR, 'frost_revised_neutral_body_v2_runtime.json');
  const neutralDoc = JSON.parse(fs.readFileSync(neutralPath, 'utf8'));
  const neutralCounts = {};
  for (const dirSpec of DIRS_8_SPEC) {
    resetRigToNeutral(rig);
    rig.rootGroup.rotation.y = dirSpec.yaw;
    const { packed } = rasterizeRigToAscii128(rig.rootGroup, frostCam, { cols: FROST_COLS, rows: FROST_ROWS });
    neutralCounts[dirSpec.code] = packed.occupied;
    if (!neutralDoc.directions[dirSpec.key]) neutralDoc.directions[dirSpec.key] = {};
    neutralDoc.directions[dirSpec.key].ascii_108 = {
      cols: FROST_COLS,
      rows: FROST_ROWS,
      g: packed.g,
      p: packed.p,
      ci: packed.ci
    };
  }
  neutralDoc.body_authority_version = 'frost_staff_wings_ohk_v22';
  fs.writeFileSync(neutralPath, JSON.stringify(neutralDoc));

  // Compute exact Frost centerline from S neutral sockets
  resetRigToNeutral(rig);
  rig.rootGroup.rotation.y = 0;
  const sSocks = projectFrostSockets(rig, frostCam, FROST_COLS, FROST_ROWS);
  const spineCol = Math.round(sSocks.ground_anchor.pixel[0] / 4);
  const coreRow = Math.round(sSocks.chest_core.pixel[1] / 6);
  const feetRow = Math.round(sSocks.ground_anchor.pixel[1] / 6);
  const frostCenterline = {
    spine_col: spineCol,
    core_row: coreRow,
    feet_row: feetRow,
    cols: FROST_COLS,
    rows: FROST_ROWS,
    norm_x: Number((spineCol / FROST_COLS).toFixed(6)),
    norm_core_y: Number((coreRow / FROST_ROWS).toFixed(6)),
    norm_feet_y: Number((feetRow / FROST_ROWS).toFixed(6))
  };

  // 2. Attack 8-dir runtime JSONs (16 frames per A01..A07) + calibration S JSON + idle_6f
  const calibPath = path.join(EXPORT_DIR, 'frost_3d_attack_calibration_runtime.json');
  const calibDoc = JSON.parse(fs.readFileSync(calibPath, 'utf8'));
  let minOcc = Infinity;
  let maxOcc = 0;

  for (const dirSpec of DIRS_8_SPEC) {
    const attackBodyCycles = {};
    for (const atkId of ATK_IDS) {
      const frames = [];
      for (let f = 0; f < 16; f++) {
        applyFrostAttackPose(rig, atkId, f);
        rig.rootGroup.rotation.y = dirSpec.yaw;
        const { packed, bounds } = rasterizeRigToAscii128(rig.rootGroup, frostCam, { cols: FROST_COLS, rows: FROST_ROWS });
        const sockets = projectFrostSockets(rig, frostCam, FROST_COLS, FROST_ROWS);
        if (packed.occupied < minOcc) minOcc = packed.occupied;
        if (packed.occupied > maxOcc) maxOcc = packed.occupied;
        frames.push({
          frame: f,
          frame_idx: f,
          tick: f,
          stage: STAGES_16[f],
          bounds,
          sockets,
          ascii: {
            cols: FROST_COLS,
            rows: FROST_ROWS,
            body: { g: packed.g, p: packed.p, ci: packed.ci }
          }
        });
      }
      attackBodyCycles[atkId] = frames;
    }

    const dirDoc = {
      schema_version: 'kizuna_attack_dir_v1',
      boss_id: 'frost',
      direction: dirSpec.code,
      yaw_rad: Number(dirSpec.yaw.toFixed(6)),
      atk_render_size: [FROST_COLS * 4, FROST_ROWS * 6],
      visual_centerline: frostCenterline,
      attack_body_cycles: attackBodyCycles
    };
    fs.writeFileSync(path.join(EXPORT_DIR, `frost_attack_dir_${dirSpec.code}.json`), JSON.stringify(dirDoc));

    if (dirSpec.code === 'S') {
      calibDoc.body_authority_version = 'frost_staff_wings_ohk_v22';
      calibDoc.atk_render_size = [FROST_COLS * 4, FROST_ROWS * 6];
      calibDoc.visual_centerline = frostCenterline;
      calibDoc.attack_body_cycles = attackBodyCycles;
      // Refresh idle_6f with gentle Ice Angel Wing flutter!
      if (Array.isArray(calibDoc.idle_6f)) {
        calibDoc.idle_6f = calibDoc.idle_6f.map((entry, idx) => {
          applyIdlePose(rig, IDLE_TIMELINE[idx % IDLE_TIMELINE.length]);
          rig.rootGroup.rotation.y = 0;
          const { packed, bounds } = rasterizeRigToAscii128(rig.rootGroup, frostCam, { cols: FROST_COLS, rows: FROST_ROWS });
          const sockets = projectFrostSockets(rig, frostCam, FROST_COLS, FROST_ROWS);
          return {
            ...entry,
            bounds,
            sockets,
            ascii: { cols: FROST_COLS, rows: FROST_ROWS, body: { g: packed.g, p: packed.p, ci: packed.ci } }
          };
        });
      }
      fs.writeFileSync(calibPath, JSON.stringify(calibDoc));
    }
  }

  return { neutralCounts, atkOccRange: [minOcc, maxOcc], centerline: frostCenterline };
}

function bakeLinaWings() {
  const LINA_ATK_COLS = 236;
  const LINA_ATK_ROWS = 152;
  const rig = createLinaSolarBladeRig();
  const partManifest = listPartObjectsManifest(rig.rootGroup);

  // Winged Lina camera framed identically to Frost so her full swept Wings of Flame never clip across 8 directions!
  const neutralCamSpec = {
    target: [LINA_CAMERA_SPEC.target[0], LINA_CAMERA_SPEC.target[1], 0.0],
    halfHeight: LINA_CAMERA_SPEC.halfHeight,
    elevationDeg: LINA_CAMERA_SPEC.elevationDeg
  };
  const neutralCam = createCameraForRig(neutralCamSpec);
  const atkHalfH = neutralCamSpec.halfHeight * (LINA_ATK_ROWS / ROWS);
  const atkAspect = (LINA_ATK_COLS * 2.6) / (LINA_ATK_ROWS * 4.05);
  const atkCam = createCameraForRig({
    target: [0.0, LINA_CAMERA_SPEC.target[1] + 0.05, 0.0],
    halfHeight: atkHalfH,
    aspect: atkAspect,
    elevationDeg: LINA_CAMERA_SPEC.elevationDeg
  });

  // 1. Neutral 8-dir runtime JSON
  const neutralPath = path.join(EXPORT_DIR, 'lina_reverse_neutral_body_v1_runtime.json');
  const neutralDoc = JSON.parse(fs.readFileSync(neutralPath, 'utf8'));
  const neutralCounts = {};
  let neutralSocketsS = null;
  let sBounds = null;

  resetRigPose(rig);
  for (const dirSpec of DIRS_8_SPEC) {
    rig.rootGroup.rotation.y = dirSpec.yaw;
    const { packed, bounds } = rasterizeRigToAscii128(rig.rootGroup, neutralCam, { cols: COLS, rows: ROWS, flamePhase: 0.35, fireBounce: 0.48 });
    const sockets = sampleRigSockets(rig, neutralCam, { cols: COLS, rows: ROWS });
    neutralCounts[dirSpec.code] = packed.occupied;
    neutralDoc.directions[dirSpec.key] = {
      direction_code: dirSpec.code,
      yaw_rad: Number(dirSpec.yaw.toFixed(6)),
      occupied_cells: packed.occupied,
      bounds,
      sockets,
      ascii_128: packed
    };
    if (dirSpec.code === 'S') {
      neutralSocketsS = sockets;
      sBounds = bounds;
    }
  }
  const gAnchorCell = neutralSocketsS?.GROUND_ANCHOR?.cell || [64, 67];
  const chestCell = neutralSocketsS?.CHEST_CORE?.cell || [64, 24];
  const topRow = sBounds ? sBounds.minRow : 0;
  const botRow = Math.max(sBounds ? sBounds.maxRow : 67, gAnchorCell[1]);
  const visHeightRows = Math.max(40, botRow - topRow + 1);

  neutralDoc.body_authority_version = 'lina_flame_demon_wings_v25';
  neutralDoc.grid_dimensions = [COLS, ROWS];
  neutralDoc.visual_centerline = {
    spine_col: gAnchorCell[0],
    core_row: chestCell[1],
    feet_row: gAnchorCell[1],
    cols: COLS,
    rows: ROWS,
    visible_top_row: topRow,
    visible_bottom_row: botRow,
    visible_height_rows: visHeightRows,
    norm_x: Number((gAnchorCell[0] / COLS).toFixed(6)),
    norm_core_y: Number((chestCell[1] / ROWS).toFixed(6)),
    norm_feet_y: Number((gAnchorCell[1] / ROWS).toFixed(6))
  };
  neutralDoc.neutral_sockets = neutralSocketsS;
  neutralDoc.part_objects_count = partManifest.length;
  neutralDoc.part_objects = partManifest;
  fs.writeFileSync(neutralPath, JSON.stringify(neutralDoc));

  // 2. Attack 236x152 per-direction + calibration JSON
  resetRigPose(rig);
  rig.rootGroup.rotation.y = 0;
  const atkBaseS = sampleRigSockets(rig, atkCam, { cols: LINA_ATK_COLS, rows: LINA_ATK_ROWS });
  const atkG = atkBaseS?.GROUND_ANCHOR?.cell || [118, 117];
  const atkC = atkBaseS?.CHEST_CORE?.cell || [118, 69];
  const atkCenterline = {
    spine_col: atkG[0],
    core_row: atkC[1],
    feet_row: atkG[1],
    cols: LINA_ATK_COLS,
    rows: LINA_ATK_ROWS,
    visible_height_rows: visHeightRows,
    norm_x: Number((atkG[0] / LINA_ATK_COLS).toFixed(6)),
    norm_core_y: Number((atkC[1] / LINA_ATK_ROWS).toFixed(6)),
    norm_feet_y: Number((atkG[1] / LINA_ATK_ROWS).toFixed(6)),
    shatter_slab_count: 12,
    shatter_aoe_radius_px: 440
  };

  const calibPath = path.join(EXPORT_DIR, 'lina_reverse_attack_calibration_runtime.json');
  const calibDoc = JSON.parse(fs.readFileSync(calibPath, 'utf8'));
  let minOcc = Infinity;
  let maxOcc = 0;

  for (const dirSpec of DIRS_8_SPEC) {
    const attackBodyCycles = {};
    for (const atkId of ATK_IDS) {
      const frames = [];
      for (let f = 0; f < 16; f++) {
        applyLinaAttackPose3D(rig, atkId, f);
        rig.rootGroup.rotation.y = dirSpec.yaw;
        const { packed, bounds } = rasterizeRigToAscii128(rig.rootGroup, atkCam, { cols: LINA_ATK_COLS, rows: LINA_ATK_ROWS, flamePhase: f * 0.45, fireBounce: 0.56 });
        const sockets = sampleRigSockets(rig, atkCam, { cols: LINA_ATK_COLS, rows: LINA_ATK_ROWS });
        if (packed.occupied < minOcc) minOcc = packed.occupied;
        if (packed.occupied > maxOcc) maxOcc = packed.occupied;
        frames.push({
          frame: f,
          frame_idx: f,
          attack_id: atkId,
          stage: STAGES_16[f],
          sockets,
          metrics: { occupied_cells: packed.occupied },
          bounds,
          ascii: {
            cols: packed.cols,
            rows: packed.rows,
            body: { g: packed.g, p: packed.p, ci: packed.ci }
          }
        });
      }
      attackBodyCycles[atkId] = frames;
    }

    const dirDoc = {
      schema_version: 'kizuna_attack_dir_v1',
      boss_id: 'lina_reverse',
      direction: dirSpec.code,
      yaw_rad: Number(dirSpec.yaw.toFixed(6)),
      atk_render_size: [LINA_ATK_COLS * 4, LINA_ATK_ROWS * 6],
      visual_centerline: atkCenterline,
      attack_body_cycles: attackBodyCycles
    };
    fs.writeFileSync(path.join(EXPORT_DIR, `lina_reverse_attack_dir_${dirSpec.code}.json`), JSON.stringify(dirDoc));

    if (dirSpec.code === 'S') {
      calibDoc.body_authority_version = 'lina_flame_demon_wings_v25';
      calibDoc.atk_render_size = [LINA_ATK_COLS * 4, LINA_ATK_ROWS * 6];
      calibDoc.visual_centerline = atkCenterline;
      calibDoc.attack_body_cycles = attackBodyCycles;
      fs.writeFileSync(calibPath, JSON.stringify(calibDoc));
    }
  }

  // Verify A01..A07 attack wing/body differentiation on South peak frames (F04, F08, F11)
  const sCalib = JSON.parse(fs.readFileSync(calibPath, 'utf8'));
  const sigs = ATK_IDS.map((id) => {
    const f4 = sCalib.attack_body_cycles[id][4]?.metrics?.occupied_cells || 0;
    const f8 = sCalib.attack_body_cycles[id][8]?.metrics?.occupied_cells || 0;
    const f11 = sCalib.attack_body_cycles[id][11]?.metrics?.occupied_cells || 0;
    return `${id}:${f4}-${f8}-${f11}`;
  });
  const uniqueSigs = new Set(sigs);
  if (uniqueSigs.size < ATK_IDS.length) {
    throw new Error(`[LINA_MOTION_DIFF_GATE] Non-unique attack silhouettes: ${sigs.join(', ')}`);
  }

  return { neutralCounts, atkOccRange: [minOcc, maxOcc], atkSigs: sigs, centerline: atkCenterline };
}

const t0 = performance.now();
const linaOnly = process.argv.includes('--lina-only');
const frostReport = linaOnly ? { skipped: true } : bakeFrostWings();
const linaReport = bakeLinaWings();
const elapsedSec = Number(((performance.now() - t0) / 1000).toFixed(2));
console.log(JSON.stringify({ ok: true, elapsedSec, frost: frostReport, lina: linaReport }, null, 2));
