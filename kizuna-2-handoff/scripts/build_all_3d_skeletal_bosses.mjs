import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  COLS,
  ROWS,
  DIRS_8_SPEC,
  createCameraForRig,
  resetRigPose,
  assertRigFinite,
  listPartObjectsManifest,
  rasterizeRigToAscii128,
  sampleRigSockets
} from './lib/kizuna_3d_skeletal_engine.mjs';
import { BATCH1_3D_REGISTRY } from '../models/source/batch1/batch1_five_bosses_3d.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const HANDOFF_ROOT = path.resolve(__dirname, '..');
const EXPORT_DIR = path.join(HANDOFF_ROOT, 'models', 'export');

const ATK_COLS = 232;
const ATK_ROWS = 144;
const ATK_IDS = ['A01', 'A02', 'A03', 'A04', 'A05', 'A06', 'A07'];
const STAGES_16 = [
  'TELEGRAPH', 'TELEGRAPH', 'TELEGRAPH', 'TELEGRAPH',
  'TELEGRAPH', 'TELEGRAPH', 'TELEGRAPH', 'ACTIVE',
  'ACTIVE', 'ACTIVE', 'ACTIVE', 'ACTIVE',
  'RECOVERY', 'RECOVERY', 'RECOVERY', 'RECOVERY'
];

function buildBatch1Boss3D(bossId, spec) {
  const rig = spec.createRig();
  const neutralCam = createCameraForRig(spec.camSpec);
  const atkHalfH = spec.camSpec.halfHeight * (ATK_ROWS / ROWS);
  const atkAspect = (ATK_COLS * 2.6) / (ATK_ROWS * 4.05);
  const atkCam = createCameraForRig({
    target: [0.0, spec.atkTargetY ?? spec.camSpec.target[1], 0.0],
    halfHeight: atkHalfH,
    aspect: atkAspect,
    elevationDeg: spec.camSpec.elevationDeg ?? 13
  });

  fs.mkdirSync(EXPORT_DIR, { recursive: true });
  const neutralPath = path.join(EXPORT_DIR, `${bossId}_neutral_body_v1_runtime.json`);
  const calibPath = path.join(EXPORT_DIR, `${bossId}_attack_calibration_runtime.json`);
  const neutralDoc = fs.existsSync(neutralPath) ? JSON.parse(fs.readFileSync(neutralPath, 'utf8')) : {
    schema_version: 'kizuna_neutral_body_v1',
    boss_id: bossId
  };
  const calibDoc = fs.existsSync(calibPath) ? JSON.parse(fs.readFileSync(calibPath, 'utf8')) : {
    schema_version: 'kizuna_attack_calibration_v1',
    boss_id: bossId
  };

  const partManifest = listPartObjectsManifest(rig.rootGroup);
  const directions = {};
  const dirCounts = {};
  let neutralSocketsS = null;
  let sBounds = null;

  resetRigPose(rig);
  assertRigFinite(rig, `${bossId}_neutral_rest`);
  for (const dirSpec of DIRS_8_SPEC) {
    rig.rootGroup.rotation.y = dirSpec.yaw;
    const { packed, bounds } = rasterizeRigToAscii128(rig.rootGroup, neutralCam, { cols: COLS, rows: ROWS });
    directions[dirSpec.code] = packed;
    dirCounts[dirSpec.code] = packed.occupied;
    if (dirSpec.code === 'S') {
      neutralSocketsS = sampleRigSockets(rig, neutralCam, { cols: COLS, rows: ROWS });
      sBounds = bounds;
    }
  }

  const gAnchorCell = neutralSocketsS?.GROUND_ANCHOR?.cell || [64, 70];
  const chestCell = neutralSocketsS?.CHEST_CORE?.cell || [64, 24];
  const topRow = sBounds ? sBounds.minRow : 0;
  const botRow = Math.max(sBounds ? sBounds.maxRow : 70, gAnchorCell[1]);
  const visHeightRows = Math.max(40, botRow - topRow + 1);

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
  neutralDoc.directions = directions;
  fs.writeFileSync(neutralPath, JSON.stringify(neutralDoc));

  // Attack 232x144 unclipped per-direction bake
  resetRigPose(rig);
  rig.rootGroup.rotation.y = 0;
  const atkBaseSocketsS = sampleRigSockets(rig, atkCam, { cols: ATK_COLS, rows: ATK_ROWS });
  const atkGroundCell = atkBaseSocketsS?.GROUND_ANCHOR?.cell || [116, 107];
  const atkChestCell = atkBaseSocketsS?.CHEST_CORE?.cell || [116, 62];
  const atkCenterline = {
    spine_col: atkGroundCell[0],
    core_row: atkChestCell[1],
    feet_row: atkGroundCell[1],
    cols: ATK_COLS,
    rows: ATK_ROWS,
    visible_height_rows: visHeightRows,
    norm_x: Number((atkGroundCell[0] / ATK_COLS).toFixed(6)),
    norm_core_y: Number((atkChestCell[1] / ATK_ROWS).toFixed(6)),
    norm_feet_y: Number((atkGroundCell[1] / ATK_ROWS).toFixed(6))
  };

  let minOcc = Infinity;
  let maxOcc = 0;
  const ohkCrimsonSet = new Set(spec.ohkCrimsonFrames || []);

  for (const dirSpec of DIRS_8_SPEC) {
    const attackBodyCycles = {};
    for (const atkId of ATK_IDS) {
      const frames = [];
      for (let f = 0; f < 16; f++) {
        spec.applyPose(rig, atkId, f);
        assertRigFinite(rig, `${bossId}_${dirSpec.code}_${atkId}_F${String(f).padStart(2, '0')}`);
        rig.rootGroup.rotation.y = dirSpec.yaw;
        const crimsonTint = (atkId === 'A07' && ohkCrimsonSet.has(f)) ? 0.55 : 0;
        const { packed, bounds } = rasterizeRigToAscii128(rig.rootGroup, atkCam, {
          cols: ATK_COLS,
          rows: ATK_ROWS,
          crimsonTint
        });
        const sockets = sampleRigSockets(rig, atkCam, { cols: ATK_COLS, rows: ATK_ROWS });
        if (packed.occupied < minOcc) minOcc = packed.occupied;
        if (packed.occupied > maxOcc) maxOcc = packed.occupied;
        frames.push({
          frame_idx: f,
          stage: STAGES_16[f],
          ascii: {
            cols: packed.cols,
            rows: packed.rows,
            body: {
              g: packed.g,
              p: packed.p,
              ci: packed.ci,
              occupied: packed.occupied
            }
          },
          sockets,
          bounds
        });
      }
      attackBodyCycles[atkId] = frames;
    }

    const dirDoc = {
      schema_version: 'kizuna_attack_dir_v1',
      boss_id: bossId,
      direction: dirSpec.code,
      yaw_rad: Number(dirSpec.yaw.toFixed(6)),
      atk_render_size: [ATK_COLS * 4, ATK_ROWS * 6],
      visual_centerline: atkCenterline,
      attack_body_cycles: attackBodyCycles
    };
    const dirOutPath = path.join(EXPORT_DIR, `${bossId}_attack_dir_${dirSpec.code}.json`);
    fs.writeFileSync(dirOutPath, JSON.stringify(dirDoc));

    if (dirSpec.code === 'S') {
      calibDoc.atk_render_size = [ATK_COLS * 4, ATK_ROWS * 6];
      calibDoc.visual_centerline = atkCenterline;
      calibDoc.part_objects_count = partManifest.length;
      calibDoc.part_objects = partManifest;
      calibDoc.attack_body_cycles = attackBodyCycles;
      fs.writeFileSync(calibPath, JSON.stringify(calibDoc));
    }
  }

  return {
    partObjectsCount: partManifest.length,
    dirCounts,
    atkGrid: [ATK_COLS, ATK_ROWS],
    atkOccRange: [minOcc, maxOcc]
  };
}

const t0 = performance.now();
const flagBoss = process.argv.find((a) => a.startsWith('--boss='))?.split('=')[1] || null;
const posBosses = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const targetBosses = flagBoss
  ? flagBoss.split(',').map((s) => s.trim()).filter(Boolean)
  : (posBosses.length > 0 ? posBosses : Object.keys(BATCH1_3D_REGISTRY));
const report = {};
for (const bId of targetBosses) {
  const spec = BATCH1_3D_REGISTRY[bId];
  if (!spec) throw new Error(`Unknown bossId: ${bId}`);
  report[bId] = buildBatch1Boss3D(bId, spec);
}
const elapsedSec = Number(((performance.now() - t0) / 1000).toFixed(2));
console.log(JSON.stringify({ ok: true, elapsedSec, batch1_3D: report }, null, 2));
