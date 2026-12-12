#!/usr/bin/env node
/**
 * 3D-to-ASCII Projectile & Weapon Sprite Baker for Honey Bear
 * Rasterizes the actual 3D Spare Honey Pot and Christopher Robin Sealed Letter meshes
 * via rasterizeRigToAscii128 so thrown projectiles match Honey Bear's 3D armor/pot models 1:1.
 * Mirrors output to both models/export/ and kizuna-2-handoff/models/export/.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { createCameraForRig, rasterizeRigToAscii128 } from './lib/kizuna_3d_skeletal_engine.mjs';
import { makeHoneyPotGroup, makeSealedLetterGroup } from '../models/source/stage2/stage2_remaining_part1_3d.mjs';

function makePropFamily(attackId, name, buildGroupFn, rotEuler, cols, rows, halfHeight) {
  const root = new THREE.Group();
  const meshGrp = buildGroupFn();
  meshGrp.rotation.set(rotEuler[0], rotEuler[1], rotEuler[2]);
  root.add(meshGrp);

  const aspect = (cols * 2.6) / (rows * 4.05);
  const cam = createCameraForRig({
    target: [0, 0, 0],
    halfHeight,
    aspect,
    elevationDeg: 18
  });

  const { packed } = rasterizeRigToAscii128(root, cam, { cols, rows, fireBounce: 0.25 });
  return {
    attack_id: attackId,
    name,
    ascii: {
      glowFinal: packed,
      glowOff: packed
    }
  };
}

const families = {
  A02_ROLLING_POT_0: makePropFamily('A02', 'Rolling Honey Pot Spin 0', () => makeHoneyPotGroup('PROJ_ROLL_0', 1.15), [0.35, 0.2, 0.25], 20, 14, 0.36),
  A02_ROLLING_POT_1: makePropFamily('A02', 'Rolling Honey Pot Spin 1', () => makeHoneyPotGroup('PROJ_ROLL_1', 1.15), [1.10, 0.4, 1.35], 20, 14, 0.36),
  A02_ROLLING_POT_2: makePropFamily('A02', 'Rolling Honey Pot Spin 2', () => makeHoneyPotGroup('PROJ_ROLL_2', 1.15), [2.15, 0.3, 2.55], 20, 14, 0.36),
  A02_ROLLING_POT_3: makePropFamily('A02', 'Rolling Honey Pot Spin 3', () => makeHoneyPotGroup('PROJ_ROLL_3', 1.15), [3.10, -0.2, 3.85], 20, 14, 0.36),
  A04_SPLAT_POT:     makePropFamily('A04', 'Nova Scatter Honey Pot', () => makeHoneyPotGroup('PROJ_SPLAT', 1.05), [0.55, 0.45, -0.45], 18, 12, 0.34),
  A05_THROWN_POT_0:  makePropFamily('A05', 'Overhead Lobbed Honey Pot 0', () => makeHoneyPotGroup('PROJ_LOB_0', 1.18), [0.28, 0.1, -0.35], 22, 14, 0.37),
  A05_THROWN_POT_1:  makePropFamily('A05', 'Overhead Lobbed Honey Pot 1', () => makeHoneyPotGroup('PROJ_LOB_1', 1.18), [1.15, 0.3, -1.25], 22, 14, 0.37),
  A05_THROWN_POT_2:  makePropFamily('A05', 'Overhead Lobbed Honey Pot 2', () => makeHoneyPotGroup('PROJ_LOB_2', 1.18), [2.10, -0.2, -2.20], 22, 14, 0.37),
  A05_THROWN_POT_3:  makePropFamily('A05', 'Overhead Lobbed Honey Pot 3', () => makeHoneyPotGroup('PROJ_LOB_3', 1.18), [2.95, 0.15, -3.10], 22, 14, 0.37),
  A07_CHRISTOPHER_ROBIN_LETTER: makePropFamily('A07', 'Christopher Robin Wax-Sealed Letter', () => makeSealedLetterGroup('PROJ_LETTER', 1.38), [0.35, -0.35, -0.18], 20, 10, 0.25)
};

const doc = {
  schema_version: '4.0.0-kizuna-stage2-projectiles',
  boss_id: 'honeybear',
  families
};

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const HANDOFF_ROOT = path.resolve(__dirname, '..');
const WORKSPACE_ROOT = path.resolve(HANDOFF_ROOT, '..');

const out1 = path.join(WORKSPACE_ROOT, 'models', 'export', 'honeybear_projectiles_runtime.json');
const out2 = path.join(HANDOFF_ROOT, 'models', 'export', 'honeybear_projectiles_runtime.json');
fs.mkdirSync(path.dirname(out1), { recursive: true });
fs.mkdirSync(path.dirname(out2), { recursive: true });
const jsonStr = JSON.stringify(doc);
fs.writeFileSync(out1, jsonStr);
fs.writeFileSync(out2, jsonStr);
console.log(JSON.stringify({ ok: true, boss_id: 'honeybear', families: Object.keys(families), bytes: jsonStr.length }, null, 2));
