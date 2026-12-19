#!/usr/bin/env node
/**
 * Surgical A01-Only Forge Rebaker for King Wobble & Honey Bear
 *
 * Strictly replaces ONLY `attacks[dir].A01` (F00..F15, 8 directions) inside:
 *   - models/pack/boss_wobble.kpack.json
 *   - models/pack/boss_honeybear.kpack.json
 * (and mirrored export files if present)
 *
 * Guarantees:
 *   1. Archives pre-rebake Rejected E.A01 frames into models/export/a01_rejected_before_snapshots.json
 *      (never overwrites once archived) for authentic Before vs. After Cold Review playback.
 *   2. Preserves existing palette indices so neutral, A02-A07, and projectiles remain 100% byte-identical.
 *   3. Never touches any protected benchmark boss pack or any other attack slot.
 *   4. Prints exact 16-frame 3D world-space + 2D socket tables for canonical spatial contract calibration.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import {
  COLS,
  ROWS,
  DIRS_8_SPEC,
  createCameraForRig,
  resetRigPose,
  assertRigFinite,
  rasterizeRigToAscii128,
  sampleRigSockets,
} from '../kizuna-2-handoff/scripts/lib/kizuna_3d_skeletal_engine.mjs';
import { STAGE2_3D_REGISTRY } from '../kizuna-2-handoff/models/source/stage2/stage2_registry_3d.mjs';
import { encodePackedFrameToRle, decodeRleFrameToSpans } from '../src/game/kpack_streamer.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const PACK_DIR = path.join(ROOT, 'models', 'pack');
const ROOT_EXPORT_DIR = path.join(ROOT, 'models', 'export');
const HANDOFF_EXPORT_DIR = path.join(ROOT, 'kizuna-2-handoff', 'models', 'export');

const ATK_COLS = 232;
const ATK_ROWS = 144;
const TARGET_BOSSES = ['wobble', 'honeybear'];
const SCALE_X = 2.6 / 4; // 0.65
const SCALE_Y = 4.05 / 6; // 0.675

const STAGES_16_BY_BOSS = {
  wobble: [
    'TELEGRAPH', 'TELEGRAPH', 'TELEGRAPH', 'TELEGRAPH', 'TELEGRAPH', 'TELEGRAPH',
    'ACTIVE', 'ACTIVE', 'ACTIVE', 'ACTIVE', 'ACTIVE',
    'RECOVERY', 'RECOVERY', 'RECOVERY', 'RECOVERY', 'RECOVERY',
  ],
  honeybear: [
    'TELEGRAPH', 'TELEGRAPH', 'TELEGRAPH', 'TELEGRAPH',
    'ACTIVE', 'ACTIVE', 'ACTIVE', 'ACTIVE', 'ACTIVE', 'ACTIVE', 'ACTIVE', 'ACTIVE', 'ACTIVE',
    'RECOVERY', 'RECOVERY', 'RECOVERY',
  ],
};

function getWorldPos(obj) {
  if (!obj) return null;
  const v = new THREE.Vector3();
  obj.getWorldPosition(v);
  return {
    x: Number(v.x.toFixed(3)),
    y: Number(v.y.toFixed(3)),
    z: Number(v.z.toFixed(3)),
  };
}

function archiveRejectedSnapshotsIfMissing() {
  const archivePath = path.join(ROOT_EXPORT_DIR, 'a01_rejected_before_snapshots.json');
  if (fs.existsSync(archivePath)) {
    console.log(`[Archive] Preserving existing pre-rebake snapshot: ${archivePath}`);
    return JSON.parse(fs.readFileSync(archivePath, 'utf8'));
  }
  const snapshot = {
    schema: 'kizuna_a01_rejected_before_v1',
    archivedAt: new Date().toISOString(),
    note: 'Authentic pre-rebake E.A01 frames archived before P0 full weapon-trajectory reconciliation.',
    bosses: {},
  };
  for (const bossId of TARGET_BOSSES) {
    const packPath = path.join(PACK_DIR, `boss_${bossId}.kpack.json`);
    const pack = JSON.parse(fs.readFileSync(packPath, 'utf8'));
    snapshot.bosses[bossId] = {
      bossId,
      dir: 'E',
      attackId: 'A01',
      palette: pack.palette,
      frames: pack.attacks.E.A01,
    };
  }
  fs.mkdirSync(ROOT_EXPORT_DIR, { recursive: true });
  fs.writeFileSync(archivePath, JSON.stringify(snapshot), 'utf8');
  if (fs.existsSync(HANDOFF_EXPORT_DIR)) {
    fs.writeFileSync(path.join(HANDOFF_EXPORT_DIR, 'a01_rejected_before_snapshots.json'), JSON.stringify(snapshot), 'utf8');
  }
  console.log(`[Archive] Saved pre-rebake Rejected A01 snapshots -> ${archivePath}`);
  return snapshot;
}

function rebakeBossA01(bossId) {
  const spec = STAGE2_3D_REGISTRY[bossId];
  if (!spec) throw new Error(`Missing STAGE2_3D_REGISTRY spec for ${bossId}`);

  const packPath = path.join(PACK_DIR, `boss_${bossId}.kpack.json`);
  const pack = JSON.parse(fs.readFileSync(packPath, 'utf8'));

  // Snapshot untouched slots for strict integrity check
  const beforeNeutral = JSON.stringify(pack.neutral);
  const beforeProjectiles = JSON.stringify(pack.projectiles);
  const beforeOtherAttacks = {};
  for (const dirSpec of DIRS_8_SPEC) {
    beforeOtherAttacks[dirSpec.code] = {};
    for (const atkId of ['A02', 'A03', 'A04', 'A05', 'A06', 'A07']) {
      beforeOtherAttacks[dirSpec.code][atkId] = JSON.stringify(pack.attacks?.[dirSpec.code]?.[atkId] || null);
    }
  }

  // Seed palette lookup from existing palette so existing indices NEVER shift
  const palette = [...pack.palette];
  const lookup = new Map();
  for (let i = 0; i < palette.length; i++) {
    lookup.set(palette[i], i);
  }

  const rig = spec.createRig();
  const atkHalfH = spec.camSpec.halfHeight * (ATK_ROWS / ROWS);
  const atkAspect = (ATK_COLS * 2.6) / (ATK_ROWS * 4.05);
  const atkCam = createCameraForRig({
    target: [0.0, spec.camSpec.target[1], 0.0],
    halfHeight: atkHalfH,
    aspect: atkAspect,
    elevationDeg: spec.camSpec.elevationDeg ?? 13,
  });

  const eastSummary = [];
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;

  for (const dirSpec of DIRS_8_SPEC) {
    const dir = dirSpec.code;
    const rleFrames = [];
    const rawExportFrames = [];

    for (let f = 0; f < 16; f++) {
      resetRigPose(rig);
      spec.applyPose(rig, 'A01', f);
      assertRigFinite(rig, `${bossId}_${dir}_A01_F${String(f).padStart(2, '0')}`);
      rig.rootGroup.rotation.y = dirSpec.yaw;
      rig.rootGroup.updateMatrixWorld(true);

      const { packed } = rasterizeRigToAscii128(rig.rootGroup, atkCam, { cols: ATK_COLS, rows: ATK_ROWS });
      const sockets = sampleRigSockets(rig, atkCam, { cols: ATK_COLS, rows: ATK_ROWS });

      // Track socket bounds across all 8 directions
      for (const sKey of ['WEAPON_TIP_R', 'WEAPON_GRIP_R', 'HAND_CAST_L', 'GROUND_ANCHOR']) {
        const px = sockets?.[sKey]?.px;
        if (Array.isArray(px)) {
          if (px[0] < minX) minX = px[0];
          if (px[0] > maxX) maxX = px[0];
          if (px[1] < minY) minY = px[1];
          if (px[1] > maxY) maxY = px[1];
        }
      }

      if (dir === 'E') {
        const ga = sockets?.GROUND_ANCHOR?.px || [464, 580];
        const tipPx = sockets?.WEAPON_TIP_R?.px || ga;
        const gripPx = sockets?.WEAPON_GRIP_R?.px || ga;
        const clawPx = sockets?.HAND_CAST_L?.px || ga;
        const chestPx = sockets?.CHEST_CORE?.px || ga;
        const tip3D = getWorldPos(rig.sockets?.WEAPON_TIP_R);
        const grip3D = getWorldPos(rig.sockets?.WEAPON_GRIP_R);
        const claw3D = getWorldPos(rig.sockets?.HAND_CAST_L);

        eastSummary.push({
          fi: f,
          ga,
          tipFwd: Math.round((tipPx[0] - ga[0]) * SCALE_X),
          tipAirH: Math.round((ga[1] - tipPx[1]) * SCALE_Y),
          gripFwd: Math.round((gripPx[0] - ga[0]) * SCALE_X),
          gripAirH: Math.round((ga[1] - gripPx[1]) * SCALE_Y),
          clawFwd: Math.round((clawPx[0] - ga[0]) * SCALE_X),
          clawAirH: Math.round((ga[1] - clawPx[1]) * SCALE_Y),
          chestFwd: Math.round((chestPx[0] - ga[0]) * SCALE_X),
          tip3D,
          grip3D,
          claw3D,
        });
      }

      const rle = encodePackedFrameToRle(
        { cols: packed.cols, rows: packed.rows, g: packed.g, p: packed.p, ci: packed.ci || [], sockets },
        lookup,
        palette
      );
      rleFrames.push(rle);

      rawExportFrames.push({
        frame_idx: f,
        stage: STAGES_16_BY_BOSS[bossId][f],
        ascii: {
          cols: packed.cols,
          rows: packed.rows,
          body: { g: packed.g, p: packed.p, ci: packed.ci, occupied: packed.occupied },
        },
        sockets,
      });
    }

    if (!pack.attacks[dir]) pack.attacks[dir] = {};
    pack.attacks[dir].A01 = rleFrames;

    // Update mirrored raw export files if present (ONLY attack_body_cycles.A01)
    for (const expDir of [ROOT_EXPORT_DIR, HANDOFF_EXPORT_DIR]) {
      const atkFile = path.join(expDir, `${bossId}_attack_dir_${dir}.json`);
      if (fs.existsSync(atkFile)) {
        const doc = JSON.parse(fs.readFileSync(atkFile, 'utf8'));
        if (doc.attack_body_cycles) {
          doc.attack_body_cycles.A01 = { attack_id: 'A01', frames: rawExportFrames };
          fs.writeFileSync(atkFile, JSON.stringify(doc), 'utf8');
        }
      }
    }
  }

  pack.palette = palette;

  // Verify untouched slots remain 100% identical
  if (JSON.stringify(pack.neutral) !== beforeNeutral) throw new Error(`${bossId} neutral mutated!`);
  if (JSON.stringify(pack.projectiles) !== beforeProjectiles) throw new Error(`${bossId} projectiles mutated!`);
  for (const dirSpec of DIRS_8_SPEC) {
    for (const atkId of ['A02', 'A03', 'A04', 'A05', 'A06', 'A07']) {
      if (JSON.stringify(pack.attacks?.[dirSpec.code]?.[atkId] || null) !== beforeOtherAttacks[dirSpec.code][atkId]) {
        throw new Error(`${bossId} ${dirSpec.code}.${atkId} mutated!`);
      }
    }
  }

  // Round-trip decode verification on E.A01[0] and E.A01[7]
  for (const fi of [0, 5, 7, 11, 15]) {
    const dec = decodeRleFrameToSpans(pack.attacks.E.A01[fi], pack.palette);
    if (!dec || dec.spans.length < 20) {
      throw new Error(`${bossId} E.A01 F${fi} failed RLE decode check`);
    }
  }

  fs.writeFileSync(packPath, JSON.stringify(pack), 'utf8');
  console.log(`\n=== REBAKED ${bossId.toUpperCase()} A01 (8 dirs × 16 frames) ===`);
  console.log(`8-dir socket bounds: X=[${minX}..${maxX}] (0..928), Y=[${minY}..${maxY}] (0..864), palette=${palette.length}`);
  console.log('fi | tipFwd | tipAirH | tip3D (x,y,z)           | gripFwd | clawFwd | clawAirH | claw3D (x,y,z)');
  for (const r of eastSummary) {
    const t3 = r.tip3D ? `(${r.tip3D.x.toFixed(2)},${r.tip3D.y.toFixed(2)},${r.tip3D.z.toFixed(2)})` : 'null';
    const c3 = r.claw3D ? `(${r.claw3D.x.toFixed(2)},${r.claw3D.y.toFixed(2)},${r.claw3D.z.toFixed(2)})` : 'null';
    console.log(
      `${String(r.fi).padStart(2, '0')} | ${String(r.tipFwd).padStart(6)} | ${String(r.tipAirH).padStart(7)} | ${t3.padEnd(23)} | ${String(r.gripFwd).padStart(7)} | ${String(r.clawFwd).padStart(7)} | ${String(r.clawAirH).padStart(8)} | ${c3}`
    );
  }
  return eastSummary;
}

archiveRejectedSnapshotsIfMissing();
rebakeBossA01('wobble');
rebakeBossA01('honeybear');
console.log('\nDone. Protected benchmark packs and A02-A07 untouched.');
