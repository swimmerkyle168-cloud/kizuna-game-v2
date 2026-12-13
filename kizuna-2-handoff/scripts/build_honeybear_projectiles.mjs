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
import { createCameraForRig, rasterizeRigToAscii128, makePartMesh } from './lib/kizuna_3d_skeletal_engine.mjs';
import { makeHoneyPotGroup, makeSealedLetterGroup } from '../models/source/stage2/stage2_remaining_part1_3d.mjs';

const HB_PROJ_MAT = {
  honeyGlow: { baseHex: '#eab308', shadowHex: '#92400e', hiHex: '#fef08a', bank: 'glow', emissive: true },
  redArmor:  { baseHex: '#dc2626', shadowHex: '#450a0a', hiHex: '#fca5a5', bank: 'glow', emissive: true },
  ivory:     { baseHex: '#f8fafc', shadowHex: '#94a3b8', hiHex: '#ffffff', bank: 'ivory' },
  dark:      { baseHex: '#18110c', shadowHex: '#050302', hiHex: '#3b2820', bank: 'dark' }
};

function makeHammerStrikeGroup(isUppercut = false) {
  const g = new THREE.Group();
  const potHead = makeHoneyPotGroup(isUppercut ? 'HB_UPP' : 'HB_STRK', 1.15);
  potHead.rotation.z = -Math.PI * 0.5;
  potHead.position.set(0.18, 0, 0);
  g.add(potHead);
  const trail = makePartMesh(new THREE.TorusGeometry(0.32, isUppercut ? 0.055 : 0.045, 6, 14, Math.PI * 0.9), isUppercut ? HB_PROJ_MAT.honeyGlow : HB_PROJ_MAT.redArmor, 'HB_HAMMER_ARC');
  trail.rotation.z = -Math.PI * 0.45;
  g.add(trail);
  const haft = makePartMesh(new THREE.CylinderGeometry(0.04, 0.045, 0.54, 7), HB_PROJ_MAT.dark, 'HB_MINI_HAFT');
  haft.rotation.z = Math.PI * 0.5;
  haft.position.set(-0.24, 0, 0);
  g.add(haft);
  return g;
}

function makeApiaryBeeGroup() {
  const g = new THREE.Group();
  const body = makePartMesh(new THREE.OctahedronGeometry(0.12, 0), HB_PROJ_MAT.honeyGlow, 'HB_BEE_ABDOMEN');
  body.scale.set(1.55, 0.95, 0.95);
  g.add(body);
  const stripe = makePartMesh(new THREE.BoxGeometry(0.08, 0.17, 0.16), HB_PROJ_MAT.dark, 'HB_BEE_STRIPE');
  stripe.position.set(-0.02, 0, 0);
  g.add(stripe);
  const stinger = makePartMesh(new THREE.ConeGeometry(0.04, 0.13, 5), HB_PROJ_MAT.dark, 'HB_BEE_STINGER');
  stinger.rotation.z = Math.PI * 0.5;
  stinger.position.set(-0.22, 0, 0);
  g.add(stinger);
  for (const sgn of [-1, 1]) {
    const wing = makePartMesh(new THREE.BoxGeometry(0.15, 0.025, 0.18), HB_PROJ_MAT.ivory, `HB_BEE_WING_${sgn}`);
    wing.position.set(-0.02, 0.10, sgn * 0.13);
    wing.rotation.x = sgn * 0.35;
    g.add(wing);
  }
  return g;
}

function makeHoneySplashRingGroup(isDrum = false) {
  const g = new THREE.Group();
  const matRing = isDrum ? HB_PROJ_MAT.redArmor : HB_PROJ_MAT.honeyGlow;
  const ring = makePartMesh(new THREE.TorusGeometry(0.32, 0.045, 6, 16), matRing, 'HB_SPLASH_RING');
  ring.rotation.x = Math.PI * 0.5;
  g.add(ring);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const drop = makePartMesh(new THREE.ConeGeometry(0.055, 0.18, 5), HB_PROJ_MAT.honeyGlow, `HB_SPLASH_DROP_${i}`);
    drop.position.set(Math.cos(a) * 0.30, 0.08, Math.sin(a) * 0.28);
    drop.rotation.z = -Math.cos(a) * 0.6;
    drop.rotation.x = Math.sin(a) * 0.6;
    g.add(drop);
  }
  return g;
}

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
  A01_HAMMER_STRIKE: makePropFamily('A01', 'Honey Hammer Sweeping Crest', () => makeHammerStrikeGroup(false), [0.20, 0.0, 0.0], 22, 12, 0.38),
  A02_ROLLING_POT_0: makePropFamily('A02', 'Rolling Honey Pot Spin 0', () => makeHoneyPotGroup('PROJ_ROLL_0', 1.15), [0.35, 0.2, 0.25], 20, 14, 0.36),
  A02_ROLLING_POT_1: makePropFamily('A02', 'Rolling Honey Pot Spin 1', () => makeHoneyPotGroup('PROJ_ROLL_1', 1.15), [1.10, 0.4, 1.35], 20, 14, 0.36),
  A02_ROLLING_POT_2: makePropFamily('A02', 'Rolling Honey Pot Spin 2', () => makeHoneyPotGroup('PROJ_ROLL_2', 1.15), [2.15, 0.3, 2.55], 20, 14, 0.36),
  A02_ROLLING_POT_3: makePropFamily('A02', 'Rolling Honey Pot Spin 3', () => makeHoneyPotGroup('PROJ_ROLL_3', 1.15), [3.10, -0.2, 3.85], 20, 14, 0.36),
  A03_HONEY_UPPERCUT: makePropFamily('A03', 'Dripping Honey War-Maul Uppercut', () => makeHammerStrikeGroup(true), [0.22, 0.0, 0.0], 22, 14, 0.40),
  A04_APIARY_BEE:    makePropFamily('A04', '3D Golden Apiary Bee', makeApiaryBeeGroup, [0.25, 0.0, 0.0], 14, 10, 0.24),
  A04_SPLAT_POT:     makePropFamily('A04', 'Nova Scatter Honey Pot', () => makeHoneyPotGroup('PROJ_SPLAT', 1.05), [0.55, 0.45, -0.45], 18, 12, 0.34),
  A05_SPLASH_RING:   makePropFamily('A05', 'Golden Honey Splash Ring', () => makeHoneySplashRingGroup(false), [0.22, 0.0, 0.0], 24, 14, 0.42),
  A05_THROWN_POT_0:  makePropFamily('A05', 'Overhead Lobbed Honey Pot 0', () => makeHoneyPotGroup('PROJ_LOB_0', 1.18), [0.28, 0.1, -0.35], 22, 14, 0.37),
  A05_THROWN_POT_1:  makePropFamily('A05', 'Overhead Lobbed Honey Pot 1', () => makeHoneyPotGroup('PROJ_LOB_1', 1.18), [1.15, 0.3, -1.25], 22, 14, 0.37),
  A05_THROWN_POT_2:  makePropFamily('A05', 'Overhead Lobbed Honey Pot 2', () => makeHoneyPotGroup('PROJ_LOB_2', 1.18), [2.10, -0.2, -2.20], 22, 14, 0.37),
  A05_THROWN_POT_3:  makePropFamily('A05', 'Overhead Lobbed Honey Pot 3', () => makeHoneyPotGroup('PROJ_LOB_3', 1.18), [2.95, 0.15, -3.10], 22, 14, 0.37),
  A06_DRUM_WAVE:     makePropFamily('A06', 'Crimson Dragon Drum Shockwave', () => makeHoneySplashRingGroup(true), [0.22, 0.0, 0.0], 24, 14, 0.42),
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
