#!/usr/bin/env node
/**
 * KIZUNA STAGE-2 3D-TO-ASCII BESPOKE PROJECTILE BAKER (16 REMAINING STAGE-2 BOSSES)
 *
 * Bakes real Three.js 3D sculpted projectile, weapon, and minion models via rasterizeRigToAscii128
 * into <bossId>_projectiles_runtime.json, matching Honey Bear's 3D projectile standard.
 * Keeps honeybear_projectiles_runtime.json untouched (already baked via build_honeybear_projectiles.mjs).
 * Strictly NEVER touches Frost through Queen Vespa!
 * Mirrors every output byte-identically to both models/export/ and kizuna-2-handoff/models/export/.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import {
  createCameraForRig,
  rasterizeRigToAscii128,
  makePartMesh,
  createUpwardLatheGeo,
  createExtrudedGeo
} from './lib/kizuna_3d_skeletal_engine.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const HANDOFF_ROOT = path.resolve(__dirname, '..');
const WORKSPACE_ROOT = path.resolve(HANDOFF_ROOT, '..');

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
  const { packed } = rasterizeRigToAscii128(root, cam, { cols, rows, fireBounce: 0.22 });
  return {
    attack_id: attackId,
    name,
    ascii: {
      glowFinal: packed,
      glowOff: packed
    }
  };
}

const MAT = {
  wood:     { baseHex: '#7c4a24', shadowHex: '#381e0b', hiHex: '#c4864f', bank: 'armor' },
  iron:     { baseHex: '#525f70', shadowHex: '#1b222c', hiHex: '#cbd5e1', bank: 'metal' },
  gold:     { baseHex: '#eab308', shadowHex: '#78350f', hiHex: '#fef08a', bank: 'gold' },
  goldGlow: { baseHex: '#fde047', shadowHex: '#b45309', hiHex: '#ffffff', bank: 'glow', emissive: true },
  crimson:  { baseHex: '#dc2626', shadowHex: '#5c0c14', hiHex: '#fca5a5', bank: 'glow', emissive: true },
  purple:   { baseHex: '#9333ea', shadowHex: '#3b0764', hiHex: '#e9d5ff', bank: 'glow', emissive: true },
  obsidian: { baseHex: '#1c1029', shadowHex: '#06030a', hiHex: '#581c87', bank: 'dark' },
  cyanGlow: { baseHex: '#38bdf8', shadowHex: '#0369a1', hiHex: '#e0f2fe', bank: 'glow', emissive: true },
  parchment:{ baseHex: '#f5ecd7', shadowHex: '#8c7a5b', hiHex: '#ffffff', bank: 'cloth' },
  stone:    { baseHex: '#b4957c', shadowHex: '#4f3d31', hiHex: '#e6d1be', bank: 'armor' },
  bark:     { baseHex: '#485647', shadowHex: '#182019', hiHex: '#8fa382', bank: 'armor' },
  ember:    { baseHex: '#f59e0b', shadowHex: '#9a3412', hiHex: '#fef3c7', bank: 'glow', emissive: true },
  teal:     { baseHex: '#256175', shadowHex: '#0c2834', hiHex: '#67e8f9', bank: 'chitin' },
  candyPink:{ baseHex: '#e879f9', shadowHex: '#701a75', hiHex: '#ffffff', bank: 'glow', emissive: true },
  ivory:    { baseHex: '#f8fafc', shadowHex: '#94a3b8', hiHex: '#ffffff', bank: 'ivory' },
  pinkSkin: { baseHex: '#f6b3a8', shadowHex: '#a3564d', hiHex: '#ffe6e0', bank: 'skin' },
  deadwood: { baseHex: '#4b5944', shadowHex: '#182016', hiHex: '#8da37c', bank: 'armor' },
  moss:     { baseHex: '#334631', shadowHex: '#111a10', hiHex: '#6c8d64', bank: 'hair' },
  sandstone:{ baseHex: '#c8a484', shadowHex: '#4f3a2c', hiHex: '#f2dcc7', bank: 'armor' },
  rustBlade:{ baseHex: '#9a8b7d', shadowHex: '#4a3d33', hiHex: '#d6cabd', bank: 'metal' },
  emerald:  { baseHex: '#22c55e', shadowHex: '#14532d', hiHex: '#bbf7d0', bank: 'glow', emissive: true },
  mistSlate:{ baseHex: '#6e8ea8', shadowHex: '#2f4558', hiHex: '#cbd5e1', bank: 'wing' },
  meat:     { baseHex: '#c87732', shadowHex: '#63300c', hiHex: '#f7be7c', bank: 'armor' }
};

function buildBarrelMallet() {
  const g = new THREE.Group();
  g.add(makePartMesh(new THREE.CylinderGeometry(0.036, 0.042, 0.78, 8), MAT.wood, 'MALLET_HAFT'));
  const barrel = makePartMesh(createUpwardLatheGeo([[0, 0.14], [0.5, 0.21], [1, 0.14]], 0.44, 10), MAT.wood, 'MALLET_HEAD');
  barrel.rotation.z = Math.PI * 0.5;
  barrel.position.set(0.22, 0.24, 0);
  g.add(barrel);
  for (const ox of [-0.12, 0.12]) {
    const hoop = makePartMesh(new THREE.TorusGeometry(0.185, 0.022, 6, 12), MAT.iron, `MALLET_HOOP_${ox}`);
    hoop.rotation.y = Math.PI * 0.5;
    hoop.position.set(ox, 0.24, 0);
    g.add(hoop);
  }
  return g;
}

function buildCursedTomato(matCore = MAT.purple) {
  const g = new THREE.Group();
  const body = makePartMesh(new THREE.SphereGeometry(0.22, 10, 8), matCore, 'TOMATO_BODY');
  body.scale.set(1.12, 0.88, 1.12);
  g.add(body);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const leaf = makePartMesh(new THREE.ConeGeometry(0.045, 0.16, 4), MAT.bark, `TOMATO_LEAF_${i}`);
    leaf.position.set(Math.cos(a) * 0.08, 0.20, Math.sin(a) * 0.08);
    leaf.rotation.z = -Math.cos(a) * 0.85;
    leaf.rotation.x = Math.sin(a) * 0.85;
    g.add(leaf);
  }
  return g;
}

function buildFlyingPage(mat = MAT.parchment) {
  const g = new THREE.Group();
  const sheet = makePartMesh(new THREE.BoxGeometry(0.32, 0.40, 0.024), mat, 'PAGE_SHEET');
  g.add(sheet);
  const seal = makePartMesh(new THREE.OctahedronGeometry(0.06, 0), MAT.goldGlow, 'PAGE_SIGIL');
  seal.position.set(0, 0, 0.02);
  g.add(seal);
  return g;
}

function buildArcaneTome() {
  const g = new THREE.Group();
  const cover = makePartMesh(new THREE.BoxGeometry(0.36, 0.44, 0.11), MAT.obsidian, 'TOME_COVER');
  g.add(cover);
  const pages = makePartMesh(new THREE.BoxGeometry(0.32, 0.40, 0.08), MAT.parchment, 'TOME_PAGES');
  pages.position.set(0.02, 0, 0);
  g.add(pages);
  const clasp = makePartMesh(new THREE.OctahedronGeometry(0.08, 0), MAT.goldGlow, 'TOME_CLASP');
  clasp.position.set(0, 0, 0.065);
  g.add(clasp);
  return g;
}

function buildBoulder(scale = 1.0, flat = false) {
  const g = new THREE.Group();
  const core = makePartMesh(new THREE.OctahedronGeometry(0.14 * scale, 0), MAT.ember, 'BOULDER_EMBER_CORE');
  g.add(core);
  const rocks = [
    [0, 0, 0, 0.21, MAT.sandstone],
    [0.14, 0.08, 0.08, 0.11, MAT.stone],
    [-0.14, 0.05, -0.07, 0.10, MAT.sandstone],
    [0.06, -0.12, -0.10, 0.095, MAT.rustBlade],
    [-0.08, -0.09, 0.12, 0.09, MAT.stone],
    [0.02, 0.15, -0.04, 0.085, MAT.sandstone]
  ];
  rocks.forEach(([x, y, z, r, m], idx) => {
    const rk = makePartMesh(new THREE.DodecahedronGeometry(r * scale, 0), m, `BOULDER_ROCK_${idx}`);
    rk.position.set(x * scale, y * scale, z * scale);
    rk.rotation.set(idx * 0.7, idx * 1.1, idx * 0.5);
    g.add(rk);
  });
  if (flat) g.scale.set(1.38, 0.44, 1.24);
  return g;
}

function buildPlasmaOrb(mat = MAT.cyanGlow, scale = 1.0) {
  const g = new THREE.Group();
  g.add(makePartMesh(new THREE.OctahedronGeometry(0.18 * scale, 1), mat, 'PLASMA_CORE'));
  const taint = makePartMesh(new THREE.IcosahedronGeometry(0.13 * scale, 0), MAT.crimson, 'PLASMA_TAINT_HEART');
  g.add(taint);
  const goldHalo = makePartMesh(new THREE.TorusGeometry(0.25 * scale, 0.024 * scale, 6, 18), MAT.gold, 'PLASMA_ASTROLABE_GOLD');
  goldHalo.rotation.set(0.55, 0.35, 0);
  g.add(goldHalo);
  const tealHalo = makePartMesh(new THREE.TorusGeometry(0.29 * scale, 0.018 * scale, 6, 18), MAT.teal, 'PLASMA_ASTROLABE_TEAL');
  tealHalo.rotation.set(-0.65, 0.85, 0.4);
  g.add(tealHalo);
  return g;
}

function buildSiegeRocket() {
  const g = new THREE.Group();
  g.add(makePartMesh(new THREE.CylinderGeometry(0.072, 0.088, 0.42, 8), MAT.obsidian, 'ROCKET_BODY'));
  const goldBand = makePartMesh(new THREE.TorusGeometry(0.086, 0.018, 6, 12), MAT.gold, 'ROCKET_GOLD_BAND');
  goldBand.rotation.x = Math.PI * 0.5;
  goldBand.position.set(0, 0.08, 0);
  g.add(goldBand);
  const nose = makePartMesh(new THREE.ConeGeometry(0.078, 0.20, 6), MAT.crimson, 'ROCKET_NOSE');
  nose.position.set(0, 0.30, 0);
  g.add(nose);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const fin = makePartMesh(new THREE.BoxGeometry(0.02, 0.14, 0.09), MAT.teal, `ROCKET_FIN_${i}`);
    fin.position.set(Math.cos(a) * 0.095, -0.14, Math.sin(a) * 0.095);
    fin.rotation.y = -a;
    g.add(fin);
  }
  const flame = makePartMesh(new THREE.ConeGeometry(0.068, 0.18, 6), MAT.cyanGlow, 'ROCKET_FLAME');
  flame.rotation.x = Math.PI;
  flame.position.set(0, -0.29, 0);
  g.add(flame);
  return g;
}

function buildLandmine() {
  const g = new THREE.Group();
  g.add(makePartMesh(new THREE.CylinderGeometry(0.22, 0.27, 0.11, 8), MAT.obsidian, 'MINE_BODY'));
  const rim = makePartMesh(new THREE.TorusGeometry(0.24, 0.026, 6, 16), MAT.gold, 'MINE_GOLD_RIM');
  rim.rotation.x = Math.PI * 0.5;
  rim.position.set(0, 0.03, 0);
  g.add(rim);
  const beacon = makePartMesh(new THREE.OctahedronGeometry(0.09, 0), MAT.crimson, 'MINE_BEACON');
  beacon.position.set(0, 0.10, 0);
  g.add(beacon);
  return g;
}

function buildAstralStar(mat = MAT.goldGlow) {
  const g = new THREE.Group();
  g.add(makePartMesh(new THREE.OctahedronGeometry(0.18, 0), mat, 'STAR_CORE'));
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const ray = makePartMesh(new THREE.ConeGeometry(0.045, 0.24, 4), mat, `STAR_RAY_${i}`);
    ray.position.set(Math.cos(a) * 0.18, Math.sin(a) * 0.18, 0);
    ray.rotation.z = a - Math.PI * 0.5;
    g.add(ray);
  }
  return g;
}

function buildBanana(bunch = false) {
  const g = new THREE.Group();
  const count = bunch ? 3 : 1;
  for (let i = 0; i < count; i++) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.18, -0.14, 0),
      new THREE.Vector3(-0.04, 0.08, 0.04),
      new THREE.Vector3(0.18, 0.16, 0)
    ]);
    const b = makePartMesh(new THREE.TubeGeometry(curve, 10, 0.055, 7, false), MAT.goldGlow, `BANANA_${i}`);
    b.rotation.z = (i - (count - 1) * 0.5) * 0.42;
    b.position.x = (i - (count - 1) * 0.5) * 0.06;
    g.add(b);
  }
  return g;
}

function buildRoyalCrown() {
  const g = new THREE.Group();
  g.add(makePartMesh(new THREE.CylinderGeometry(0.22, 0.20, 0.12, 10), MAT.gold, 'CROWN_RING'));
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const pk = makePartMesh(new THREE.ConeGeometry(0.045, 0.18, 5), MAT.goldGlow, `CROWN_PK_${i}`);
    pk.position.set(Math.cos(a) * 0.18, 0.13, Math.sin(a) * 0.18);
    g.add(pk);
  }
  return g;
}

function buildGear(mat = MAT.gold, radius = 0.22) {
  const g = new THREE.Group();
  g.add(makePartMesh(new THREE.TorusGeometry(radius, 0.036, 6, 16), mat, 'GEAR_RIM'));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const t = makePartMesh(new THREE.BoxGeometry(0.05, 0.09, 0.045), mat, `GEAR_T_${i}`);
    t.position.set(Math.cos(a) * (radius + 0.04), Math.sin(a) * (radius + 0.04), 0);
    t.rotation.z = a - Math.PI * 0.5;
    g.add(t);
  }
  return g;
}

function buildMiniDragon() {
  const g = new THREE.Group();
  const body = makePartMesh(new THREE.OctahedronGeometry(0.14, 0), MAT.gold, 'DRK_BODY');
  body.scale.set(0.9, 0.85, 1.5);
  g.add(body);
  for (const sgn of [-1, 1]) {
    const wing = makePartMesh(createExtrudedGeo([[0, 0], [sgn * 0.28, 0.16], [sgn * 0.22, -0.10]], 0.02, 0.004), MAT.ember, `DRK_W_${sgn}`);
    wing.position.set(sgn * 0.08, 0.04, 0);
    g.add(wing);
  }
  return g;
}

function buildNutcrackerMinion() {
  const g = new THREE.Group();
  g.add(makePartMesh(new THREE.CylinderGeometry(0.10, 0.12, 0.34, 8), MAT.crimson, 'NUT_BODY'));
  const head = makePartMesh(new THREE.BoxGeometry(0.16, 0.18, 0.16), MAT.ivory, 'NUT_HEAD');
  head.position.set(0, 0.24, 0);
  g.add(head);
  const hat = makePartMesh(new THREE.CylinderGeometry(0.11, 0.11, 0.16, 8), MAT.obsidian, 'NUT_HAT');
  hat.position.set(0, 0.38, 0);
  g.add(hat);
  return g;
}

function buildThornLance() {
  const g = new THREE.Group();
  g.add(makePartMesh(new THREE.ConeGeometry(0.085, 0.62, 6), MAT.bark, 'THORN_LANCE'));
  for (let i = 0; i < 3; i++) {
    const barb = makePartMesh(new THREE.ConeGeometry(0.032, 0.16, 4), MAT.ember, `THORN_BARB_${i}`);
    barb.position.set((i % 2 ? 1 : -1) * 0.07, -0.14 + i * 0.14, 0);
    barb.rotation.z = (i % 2 ? -1 : 1) * 0.75;
    g.add(barb);
  }
  return g;
}

function buildSeaAnchor() {
  const g = new THREE.Group();
  g.add(makePartMesh(new THREE.CylinderGeometry(0.035, 0.038, 0.56, 7), MAT.iron, 'ANC_SHAFT'));
  const bar = makePartMesh(new THREE.BoxGeometry(0.24, 0.05, 0.05), MAT.iron, 'ANC_BAR');
  bar.position.set(0, 0.18, 0);
  g.add(bar);
  const fluke = makePartMesh(new THREE.TorusGeometry(0.18, 0.036, 6, 12, Math.PI), MAT.iron, 'ANC_FLUKE');
  fluke.position.set(0, -0.16, 0);
  fluke.rotation.z = Math.PI;
  g.add(fluke);
  return g;
}

function buildSharkFin() {
  const g = new THREE.Group();
  const fin = makePartMesh(createExtrudedGeo([[-0.18, -0.16], [0.18, -0.16], [0.06, 0.24], [-0.10, 0.08]], 0.05, 0.01), MAT.teal, 'FIN_CREST');
  g.add(fin);
  return g;
}

function buildSnakeJar() {
  const g = new THREE.Group();
  g.add(makePartMesh(createUpwardLatheGeo([[0, 0.12], [0.45, 0.21], [0.85, 0.13], [1, 0.16]], 0.42, 10), MAT.wood, 'JAR_BODY'));
  const viper = makePartMesh(new THREE.ConeGeometry(0.06, 0.24, 6), MAT.bark, 'JAR_VIPER');
  viper.position.set(0, 0.28, 0.04);
  viper.rotation.x = 0.45;
  g.add(viper);
  return g;
}

function buildKeyblade() {
  const g = new THREE.Group();
  g.add(makePartMesh(new THREE.CylinderGeometry(0.032, 0.036, 0.72, 8), MAT.iron, 'KEY_SHAFT'));
  const guard = makePartMesh(new THREE.BoxGeometry(0.22, 0.18, 0.045), MAT.gold, 'KEY_GUARD');
  guard.position.set(0, -0.28, 0);
  g.add(guard);
  const teeth = makePartMesh(new THREE.BoxGeometry(0.18, 0.18, 0.04), MAT.goldGlow, 'KEY_TEETH');
  teeth.position.set(0.10, 0.26, 0);
  g.add(teeth);
  return g;
}

function buildMiniCelestialOrb(coreMat, ringMat, isPop = false) {
  const g = new THREE.Group();
  g.add(makePartMesh(isPop ? new THREE.DodecahedronGeometry(0.18, 0) : new THREE.IcosahedronGeometry(0.18, 1), coreMat, 'MINI_ORB_CORE'));
  const r1 = makePartMesh(new THREE.TorusGeometry(0.26, 0.024, 6, 16), ringMat, 'MINI_ORB_RING_A');
  r1.rotation.set(0.55, 0.35, 0);
  g.add(r1);
  const r2 = makePartMesh(new THREE.TorusGeometry(0.31, 0.020, 6, 16), coreMat, 'MINI_ORB_RING_B');
  r2.rotation.set(-0.52, -0.35, 0.5);
  g.add(r2);
  return g;
}

function buildLanternWisp() {
  const g = new THREE.Group();
  g.add(makePartMesh(new THREE.OctahedronGeometry(0.16, 0), MAT.ember, 'WISP_FLAME'));
  const cage = makePartMesh(new THREE.TorusGeometry(0.22, 0.022, 6, 12), MAT.iron, 'WISP_CAGE');
  cage.rotation.x = Math.PI * 0.5;
  g.add(cage);
  return g;
}

function buildHollowBell() {
  const g = new THREE.Group();
  const bell = makePartMesh(createUpwardLatheGeo([[0, 0.24], [0.35, 0.18], [0.85, 0.14], [1, 0.08]], 0.44, 10), MAT.iron, 'BELL_BODY');
  bell.position.set(0, -0.22, 0);
  g.add(bell);
  const clapper = makePartMesh(new THREE.SphereGeometry(0.075, 8, 6), MAT.crimson, 'BELL_CLAPPER');
  clapper.position.set(0, -0.24, 0);
  g.add(clapper);
  return g;
}

function buildCauldron() {
  const g = new THREE.Group();
  g.add(makePartMesh(new THREE.SphereGeometry(0.23, 10, 8), MAT.iron, 'CAULDRON_POT'));
  const broth = makePartMesh(new THREE.CylinderGeometry(0.18, 0.18, 0.06, 10), MAT.ember, 'CAULDRON_BROTH');
  broth.position.set(0, 0.16, 0);
  g.add(broth);
  return g;
}

function buildMeatHook() {
  const g = new THREE.Group();
  g.add(makePartMesh(new THREE.TorusGeometry(0.18, 0.032, 6, 14, Math.PI * 1.45), MAT.iron, 'HOOK_CURVE'));
  const tip = makePartMesh(new THREE.ConeGeometry(0.045, 0.16, 5), MAT.crimson, 'HOOK_TIP');
  tip.position.set(0.16, -0.06, 0);
  tip.rotation.z = -0.6;
  g.add(tip);
  return g;
}

function buildHogletMinion() {
  const g = new THREE.Group();
  const body = makePartMesh(new THREE.SphereGeometry(0.17, 10, 8), MAT.pinkSkin, 'HOG_BODY');
  body.scale.set(1.15, 0.92, 1.28);
  g.add(body);
  const helm = makePartMesh(new THREE.SphereGeometry(0.13, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.55), MAT.iron, 'HOG_HELM');
  helm.position.set(0, 0.08, 0.06);
  g.add(helm);
  for (const sgn of [-1, 1]) {
    const tusk = makePartMesh(new THREE.ConeGeometry(0.028, 0.11, 4), MAT.ivory, `HOG_TUSK_${sgn}`);
    tusk.position.set(sgn * 0.09, 0.02, 0.22);
    tusk.rotation.x = 0.7;
    g.add(tusk);
  }
  return g;
}

function buildCleaver() {
  const g = new THREE.Group();
  g.add(makePartMesh(new THREE.BoxGeometry(0.28, 0.46, 0.045), MAT.iron, 'CLEAVER_BLADE'));
  const edge = makePartMesh(new THREE.BoxGeometry(0.05, 0.46, 0.052), MAT.crimson, 'CLEAVER_EDGE');
  edge.position.set(0.14, 0, 0);
  g.add(edge);
  const handle = makePartMesh(new THREE.CylinderGeometry(0.036, 0.040, 0.22, 6), MAT.wood, 'CLEAVER_HILT');
  handle.position.set(-0.08, -0.32, 0);
  g.add(handle);
  return g;
}

function buildBarrelMalletSwing() {
  const g = new THREE.Group();
  const m = buildBarrelMallet();
  m.rotation.z = -Math.PI * 0.5; // +Y barrel head now points straight toward +X!
  m.position.set(0.08, 0, 0);
  g.add(m);
  const arc = makePartMesh(new THREE.TorusGeometry(0.32, 0.042, 6, 14, Math.PI * 0.9), MAT.cyanGlow, 'WOB_SWIPE_ARC');
  arc.rotation.z = -Math.PI * 0.45;
  arc.position.set(0.16, 0, 0);
  g.add(arc);
  return g;
}

function buildBarrelMalletForward() {
  const g = new THREE.Group();
  const m = buildBarrelMallet();
  m.rotation.z = -Math.PI * 0.5; // barrel head leads squarely along +X!
  m.position.set(0.08, 0, 0);
  g.add(m);
  return g;
}

function buildBrineSplash() {
  const g = new THREE.Group();
  const pool = makePartMesh(new THREE.TorusGeometry(0.30, 0.045, 6, 14), MAT.purple, 'BRINE_RING');
  pool.rotation.x = Math.PI * 0.5;
  g.add(pool);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const shard = makePartMesh(new THREE.ConeGeometry(0.055, 0.22, 5), i % 2 === 0 ? MAT.cyanGlow : MAT.purple, `BRINE_SPIKE_${i}`);
    shard.position.set(Math.cos(a) * 0.24, 0.08, Math.sin(a) * 0.22);
    shard.rotation.z = -Math.cos(a) * 0.65;
    shard.rotation.x = Math.sin(a) * 0.65;
    g.add(shard);
  }
  return g;
}

function buildSilenceSeal() {
  const g = new THREE.Group();
  const ring = makePartMesh(new THREE.TorusGeometry(0.26, 0.032, 6, 16), MAT.purple, 'SILENCE_RING');
  g.add(ring);
  const lockBody = makePartMesh(new THREE.BoxGeometry(0.18, 0.16, 0.06), MAT.gold, 'SILENCE_LOCK');
  lockBody.position.set(0, -0.04, 0.02);
  g.add(lockBody);
  const shackle = makePartMesh(new THREE.TorusGeometry(0.065, 0.018, 5, 10, Math.PI), MAT.goldGlow, 'SILENCE_SHACKLE');
  shackle.position.set(0, 0.05, 0.02);
  g.add(shackle);
  const quill = makePartMesh(new THREE.ConeGeometry(0.045, 0.34, 5), MAT.parchment, 'SILENCE_QUILL');
  quill.position.set(0.12, 0.06, 0.06);
  quill.rotation.z = -0.55;
  g.add(quill);
  return g;
}

function buildTomeSwipe() {
  const g = new THREE.Group();
  const tome = buildArcaneTome();
  tome.position.set(-0.08, 0, 0);
  g.add(tome);
  const crescent = makePartMesh(new THREE.TorusGeometry(0.28, 0.038, 6, 14, Math.PI * 0.95), MAT.goldGlow, 'TOME_SLASH_ARC');
  crescent.rotation.z = -Math.PI * 0.48;
  crescent.position.set(0.10, 0, 0);
  g.add(crescent);
  return g;
}

function buildBoulderFist() {
  const g = new THREE.Group();
  const forearm = makePartMesh(new THREE.DodecahedronGeometry(0.17, 0), MAT.bark, 'GARG_FIST_ARM');
  forearm.scale.set(1.45, 0.85, 0.85);
  forearm.position.set(-0.22, 0, 0);
  g.add(forearm);
  const fist = makePartMesh(new THREE.DodecahedronGeometry(0.24, 0), MAT.sandstone, 'GARG_FIST_CORE');
  fist.scale.set(1.18, 0.98, 1.0);
  fist.position.set(0.12, 0, 0);
  g.add(fist);
  for (let k = -1; k <= 1; k++) {
    const kn = makePartMesh(new THREE.DodecahedronGeometry(0.08, 0), MAT.ember, `GARG_KNUCKLE_${k + 1}`);
    kn.position.set(0.32, k * 0.11, 0.04);
    g.add(kn);
  }
  const rift = makePartMesh(new THREE.BoxGeometry(0.24, 0.045, 0.22), MAT.ember, 'GARG_FIST_EMBER');
  rift.position.set(0.08, 0, 0.06);
  g.add(rift);
  return g;
}

function buildFalconKickBoot() {
  const g = new THREE.Group();
  const shin = makePartMesh(new THREE.DodecahedronGeometry(0.16, 0), MAT.sandstone, 'GARG_BOOT_SHIN');
  shin.scale.set(1.4, 0.85, 0.85);
  shin.position.set(-0.18, 0.04, 0);
  g.add(shin);
  const boot = makePartMesh(new THREE.DodecahedronGeometry(0.22, 0), MAT.sandstone, 'GARG_BOOT_TOE');
  boot.scale.set(1.45, 0.72, 0.92);
  boot.position.set(0.14, -0.02, 0);
  g.add(boot);
  const wake = makePartMesh(new THREE.ConeGeometry(0.16, 0.26, 6), MAT.ember, 'GARG_BOOT_WAKE');
  wake.rotation.z = -Math.PI * 0.5;
  wake.position.set(0.34, -0.02, 0);
  g.add(wake);
  return g;
}

function buildGrabClaws() {
  const g = new THREE.Group();
  for (const sgn of [-1, 1]) {
    const claw = makePartMesh(new THREE.DodecahedronGeometry(0.19, 0), MAT.sandstone, `GARG_GRAB_PALM_${sgn}`);
    claw.scale.set(1.15, 0.72, 0.92);
    claw.position.set(0, sgn * 0.17, 0);
    g.add(claw);
  }
  const shock = makePartMesh(new THREE.TorusGeometry(0.22, 0.036, 6, 14), MAT.ember, 'GARG_CLAP_RING');
  g.add(shock);
  return g;
}

function buildTitanAura() {
  const g = new THREE.Group();
  const mono = makePartMesh(new THREE.OctahedronGeometry(0.22, 0), MAT.sandstone, 'TITAN_MONOLITH');
  g.add(mono);
  const ring = makePartMesh(new THREE.TorusGeometry(0.30, 0.036, 6, 16), MAT.ember, 'TITAN_RING');
  ring.rotation.x = Math.PI * 0.5;
  g.add(ring);
  return g;
}

function buildPlasmaConeFlare() {
  const g = new THREE.Group();
  const cone = makePartMesh(new THREE.ConeGeometry(0.20, 0.54, 10), MAT.cyanGlow, 'PLASMA_MUZZLE_CONE');
  cone.rotation.z = -Math.PI * 0.5;
  cone.position.set(0.06, 0, 0);
  g.add(cone);
  const ring = makePartMesh(new THREE.TorusGeometry(0.18, 0.030, 6, 12), MAT.ivory, 'PLASMA_MUZZLE_RING');
  ring.rotation.y = Math.PI * 0.5;
  ring.position.set(-0.12, 0, 0);
  g.add(ring);
  return g;
}

function buildGravityVortex() {
  const g = new THREE.Group();
  g.add(makePartMesh(new THREE.OctahedronGeometry(0.18, 0), MAT.purple, 'VORTEX_CORE'));
  const r1 = makePartMesh(new THREE.TorusGeometry(0.28, 0.030, 6, 16), MAT.goldGlow, 'VORTEX_RING_1');
  r1.rotation.set(0.8, 0.3, 0);
  g.add(r1);
  const r2 = makePartMesh(new THREE.TorusGeometry(0.35, 0.022, 6, 16), MAT.cyanGlow, 'VORTEX_RING_2');
  r2.rotation.set(-0.6, 0.4, 0.5);
  g.add(r2);
  return g;
}

function buildBananaSceptreX() {
  const g = new THREE.Group();
  const shaft = makePartMesh(new THREE.CylinderGeometry(0.026, 0.030, 0.66, 7), MAT.gold, 'BQS_SHAFT');
  shaft.rotation.z = -Math.PI * 0.5;
  shaft.position.set(-0.08, 0, 0);
  g.add(shaft);
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.02, 0, 0),
    new THREE.Vector3(0.16, 0.14, 0),
    new THREE.Vector3(0.36, 0.02, 0)
  ]);
  g.add(makePartMesh(new THREE.TubeGeometry(curve, 12, 0.052, 7, false), MAT.goldGlow, 'BQS_CRESCENT'));
  const ruby = makePartMesh(new THREE.OctahedronGeometry(0.065, 0), MAT.crimson, 'BQS_GUARD');
  ruby.position.set(-0.18, 0, 0);
  g.add(ruby);
  return g;
}

function buildChronoSundial() {
  const g = new THREE.Group();
  g.add(makePartMesh(new THREE.TorusGeometry(0.24, 0.030, 6, 16), MAT.gold, 'SUNDIAL_RIM'));
  const topCone = makePartMesh(new THREE.ConeGeometry(0.11, 0.18, 8), MAT.cyanGlow, 'HOURGLASS_TOP');
  topCone.rotation.x = Math.PI;
  topCone.position.set(0, 0.08, 0);
  g.add(topCone);
  const botCone = makePartMesh(new THREE.ConeGeometry(0.11, 0.18, 8), MAT.goldGlow, 'HOURGLASS_BOT');
  botCone.position.set(0, -0.08, 0);
  g.add(botCone);
  return g;
}

function buildGearSmashX() {
  const g = new THREE.Group();
  const gear = buildGear(MAT.gold, 0.22);
  gear.position.set(0.10, 0, 0);
  g.add(gear);
  const wake = makePartMesh(new THREE.TorusGeometry(0.28, 0.036, 6, 14, Math.PI), MAT.cyanGlow, 'GEAR_SMASH_ARC');
  wake.rotation.z = -Math.PI * 0.5;
  g.add(wake);
  return g;
}

function buildDragonFlameX() {
  const g = new THREE.Group();
  const core = makePartMesh(new THREE.ConeGeometry(0.13, 0.42, 8), MAT.goldGlow, 'FLAME_CORE');
  core.rotation.z = -Math.PI * 0.5;
  core.position.set(-0.08, 0, 0);
  g.add(core);
  const mid = makePartMesh(new THREE.ConeGeometry(0.21, 0.56, 8), MAT.ember, 'FLAME_MID');
  mid.rotation.z = -Math.PI * 0.5;
  mid.position.set(0.06, 0, 0);
  g.add(mid);
  for (let i = -1; i <= 1; i++) {
    const tongue = makePartMesh(new THREE.ConeGeometry(0.075, 0.28, 6), MAT.crimson, `FLAME_TONGUE_${i + 1}`);
    tongue.rotation.z = -Math.PI * 0.5 + i * 0.24;
    tongue.position.set(0.24, i * 0.10, 0);
    g.add(tongue);
  }
  return g;
}

function buildGiantCandyCaneX() {
  const g = new THREE.Group();
  const shaft = makePartMesh(new THREE.CylinderGeometry(0.045, 0.045, 0.56, 8), MAT.ivory, 'CANDY_SHAFT');
  shaft.rotation.z = -Math.PI * 0.5;
  shaft.position.set(-0.08, -0.04, 0);
  g.add(shaft);
  const hook = makePartMesh(new THREE.TorusGeometry(0.13, 0.046, 6, 14, Math.PI * 1.15), MAT.candyPink, 'CANDY_HOOK');
  hook.position.set(0.18, 0.09, 0);
  hook.rotation.z = -0.35;
  g.add(hook);
  for (let s = 0; s < 3; s++) {
    const stripe = makePartMesh(new THREE.CylinderGeometry(0.050, 0.050, 0.055, 8), MAT.candyPink, `CANDY_STRIPE_${s}`);
    stripe.rotation.z = Math.PI * 0.5;
    stripe.position.set(-0.24 + s * 0.14, -0.04, 0);
    g.add(stripe);
  }
  return g;
}

function buildStarWandX() {
  const g = new THREE.Group();
  const shaft = makePartMesh(new THREE.CylinderGeometry(0.024, 0.028, 0.60, 8), MAT.ivory, 'SW_SHAFT');
  shaft.rotation.z = -Math.PI * 0.5;
  shaft.position.set(-0.10, 0, 0);
  g.add(shaft);
  const star = buildAstralStar(MAT.candyPink);
  star.scale.set(0.75, 0.75, 0.75);
  star.position.set(0.22, 0, 0);
  g.add(star);
  return g;
}

function buildBriarArmPunchX() {
  const g = new THREE.Group();
  // Elongated gnarled oaken forearm extending cleanly from -X (wrist/elbow root) -> +X (splayed 4-claw fist)
  const armCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.46, 0.02, 0),
    new THREE.Vector3(-0.18, -0.02, 0.02),
    new THREE.Vector3(0.10, 0.01, 0)
  ]);
  g.add(makePartMesh(new THREE.TubeGeometry(armCurve, 12, 0.072, 7, false), MAT.deadwood, 'BRIAR_FOREARM'));
  for (let b = 0; b < 4; b++) {
    const thorn = makePartMesh(new THREE.ConeGeometry(0.028, 0.14, 5), MAT.moss, `BRIAR_THORN_${b}`);
    const sgn = b % 2 === 0 ? 1 : -1;
    thorn.position.set(-0.32 + b * 0.12, sgn * 0.09, 0);
    thorn.rotation.z = sgn * -0.45;
    g.add(thorn);
  }
  const palm = makePartMesh(new THREE.DodecahedronGeometry(0.115, 0), MAT.bark, 'BRIAR_PALM');
  palm.scale.set(1.20, 1.05, 0.85);
  palm.position.set(0.18, 0, 0);
  g.add(palm);
  for (let c = 0; c < 4; c++) {
    const spread = (c - 1.5) / 1.5;
    const claw = makePartMesh(new THREE.ConeGeometry(0.028, 0.28, 5), MAT.deadwood, `BRIAR_CLAW_${c}`);
    claw.position.set(0.34, spread * 0.11, 0);
    claw.rotation.z = -Math.PI * 0.5 + spread * 0.24;
    g.add(claw);
  }
  return g;
}

function buildVineGrappleX() {
  const g = new THREE.Group();
  const vineCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.44, 0.03, 0),
    new THREE.Vector3(-0.20, -0.05, 0),
    new THREE.Vector3(0.02, 0.04, 0),
    new THREE.Vector3(0.20, 0, 0)
  ]);
  g.add(makePartMesh(new THREE.TubeGeometry(vineCurve, 12, 0.044, 6, false), MAT.moss, 'VINE_TENDRIL'));
  for (let k = -1; k <= 1; k++) {
    const hook = makePartMesh(new THREE.ConeGeometry(0.034, 0.22, 5), MAT.deadwood, `VINE_HOOK_${k + 1}`);
    hook.position.set(0.32, k * 0.09, 0);
    hook.rotation.z = -Math.PI * 0.5 + k * 0.36;
    g.add(hook);
  }
  return g;
}

function buildBrambleWallSeg() {
  const g = new THREE.Group();
  const log = makePartMesh(new THREE.CylinderGeometry(0.085, 0.095, 0.56, 7), MAT.bark, 'BRAMBLE_LOG');
  log.rotation.z = Math.PI * 0.5;
  g.add(log);
  for (let s = 0; s < 5; s++) {
    const sp = makePartMesh(new THREE.ConeGeometry(0.042, 0.24, 5), MAT.deadwood, `BRAMBLE_SPIKE_${s}`);
    sp.position.set(-0.20 + s * 0.10, (s % 2 === 0 ? 1 : -1) * 0.06, 0.04);
    sp.rotation.z = (s % 2 === 0 ? -0.35 : 0.35);
    g.add(sp);
  }
  return g;
}

function buildVineWhipX() {
  const g = new THREE.Group();
  const arc = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.38, -0.10, 0),
    new THREE.Vector3(-0.08, 0.12, 0),
    new THREE.Vector3(0.24, 0.06, 0),
    new THREE.Vector3(0.42, -0.06, 0)
  ]);
  g.add(makePartMesh(new THREE.TubeGeometry(arc, 14, 0.044, 6, false), MAT.moss, 'WHIP_VINE_ARC'));
  for (let s = 0; s < 4; s++) {
    const th = makePartMesh(new THREE.ConeGeometry(0.026, 0.14, 4), MAT.deadwood, `WHIP_VINE_THORN_${s}`);
    th.position.set(-0.18 + s * 0.16, 0.10, 0);
    g.add(th);
  }
  return g;
}

function buildTentacleWhipX() {
  const g = new THREE.Group();
  const c = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.40, 0.06, 0),
    new THREE.Vector3(-0.12, -0.10, 0),
    new THREE.Vector3(0.16, 0.10, 0),
    new THREE.Vector3(0.42, -0.02, 0)
  ]);
  g.add(makePartMesh(new THREE.TubeGeometry(c, 14, 0.056, 7, false), MAT.teal, 'TENTACLE_BODY'));
  const tip = makePartMesh(new THREE.ConeGeometry(0.055, 0.18, 6), MAT.cyanGlow, 'TENTACLE_TIP');
  tip.rotation.z = -Math.PI * 0.5;
  tip.position.set(0.44, -0.02, 0);
  g.add(tip);
  return g;
}

function buildAbyssCrest() {
  const g = new THREE.Group();
  const fin = makePartMesh(createExtrudedGeo([[-0.22, -0.18], [0.22, -0.18], [0.06, 0.26], [-0.14, 0.10]], 0.055, 0.01), MAT.crimson, 'ABYSS_CREST_FIN');
  g.add(fin);
  const rim = makePartMesh(new THREE.TorusGeometry(0.28, 0.028, 6, 14), MAT.cyanGlow, 'ABYSS_CREST_RING');
  rim.rotation.x = Math.PI * 0.5;
  g.add(rim);
  return g;
}

function buildSharkJaws(isOhk = false) {
  const g = new THREE.Group();
  const outerMat = isOhk ? MAT.crimson : MAT.teal;
  const upperArch = makePartMesh(new THREE.TorusGeometry(0.25, 0.065, 7, 14, Math.PI), outerMat, 'JAW_UPPER');
  upperArch.position.set(0, 0.04, 0);
  g.add(upperArch);
  const lowerArch = makePartMesh(new THREE.TorusGeometry(0.24, 0.058, 7, 14, Math.PI), MAT.ivory, 'JAW_LOWER');
  lowerArch.rotation.z = Math.PI;
  lowerArch.position.set(0, -0.04, 0);
  g.add(lowerArch);
  for (let i = -3; i <= 3; i++) {
    const tx = i * 0.068;
    const fUp = makePartMesh(new THREE.ConeGeometry(0.024, 0.11, 4), MAT.ivory, `FANG_UP_${i + 3}`);
    fUp.rotation.x = Math.PI;
    fUp.position.set(tx, 0.17 - Math.abs(i) * 0.025, 0.03);
    g.add(fUp);
    const fLo = makePartMesh(new THREE.ConeGeometry(0.022, 0.10, 4), MAT.ivory, `FANG_LO_${i + 3}`);
    fLo.position.set(tx, -0.17 + Math.abs(i) * 0.025, 0.03);
    g.add(fLo);
  }
  return g;
}

function buildBullwhipX(purple = false, grapple = false) {
  const g = new THREE.Group();
  const coilMat = purple ? MAT.purple : MAT.wood;
  const tipMat = grapple ? MAT.crimson : (purple ? MAT.cyanGlow : MAT.goldGlow);
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.42, 0.04, 0),
    new THREE.Vector3(-0.14, -0.10, 0),
    new THREE.Vector3(0.14, 0.10, 0),
    new THREE.Vector3(0.38, 0.0, 0)
  ]);
  g.add(makePartMesh(new THREE.TubeGeometry(curve, 14, 0.034, 6, false), coilMat, 'BULLWHIP_LASH'));
  const crack = makePartMesh(new THREE.ConeGeometry(0.052, 0.20, 5), tipMat, 'BULLWHIP_TIP');
  crack.rotation.z = -Math.PI * 0.5;
  crack.position.set(0.42, 0, 0);
  g.add(crack);
  return g;
}

function buildPitfallTrap() {
  const g = new THREE.Group();
  const rim = makePartMesh(new THREE.TorusGeometry(0.28, 0.052, 6, 12), MAT.stone, 'PIT_RIM');
  rim.rotation.x = Math.PI * 0.5;
  g.add(rim);
  const abyss = makePartMesh(new THREE.CylinderGeometry(0.24, 0.20, 0.08, 12), MAT.obsidian, 'PIT_CORE');
  g.add(abyss);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const sp = makePartMesh(new THREE.ConeGeometry(0.035, 0.16, 4), MAT.iron, `PIT_SPIKE_${i}`);
    sp.position.set(Math.cos(a) * 0.16, 0.06, Math.sin(a) * 0.14);
    g.add(sp);
  }
  return g;
}

function buildTempleViper() {
  const g = new THREE.Group();
  const body = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.20, -0.06, 0),
    new THREE.Vector3(-0.04, 0.08, 0.04),
    new THREE.Vector3(0.14, -0.02, 0),
    new THREE.Vector3(0.24, 0.14, 0.06)
  ]);
  g.add(makePartMesh(new THREE.TubeGeometry(body, 12, 0.048, 6, false), MAT.emerald, 'VIPER_COIL'));
  const head = makePartMesh(new THREE.ConeGeometry(0.068, 0.14, 5), MAT.emerald, 'VIPER_HEAD');
  head.rotation.z = -Math.PI * 0.5;
  head.position.set(0.28, 0.16, 0.06);
  g.add(head);
  return g;
}

function buildKeybladeSlashX() {
  const g = new THREE.Group();
  const kb = buildKeyblade();
  kb.rotation.z = -Math.PI * 0.5;
  kb.position.set(0.06, 0, 0);
  g.add(kb);
  const wake = makePartMesh(new THREE.TorusGeometry(0.30, 0.032, 6, 14, Math.PI * 0.85), MAT.cyanGlow, 'KB_SLASH_WAKE');
  wake.rotation.z = -Math.PI * 0.42;
  g.add(wake);
  return g;
}

function buildThunderBoltPillar() {
  const g = new THREE.Group();
  const boltPts = [
    new THREE.Vector3(-0.06, 0.44, 0),
    new THREE.Vector3(0.10, 0.16, 0),
    new THREE.Vector3(-0.10, -0.10, 0),
    new THREE.Vector3(0.06, -0.44, 0)
  ];
  g.add(makePartMesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(boltPts), 12, 0.048, 6, false), MAT.goldGlow, 'THUNDER_BOLT'));
  const ring = makePartMesh(new THREE.TorusGeometry(0.20, 0.026, 6, 12), MAT.cyanGlow, 'THUNDER_RING');
  ring.rotation.x = Math.PI * 0.5;
  ring.position.set(0, -0.36, 0);
  g.add(ring);
  return g;
}

function buildBlackHeart() {
  const g = new THREE.Group();
  for (const sgn of [-1, 1]) {
    const lobe = makePartMesh(new THREE.SphereGeometry(0.14, 10, 8), MAT.obsidian, `HEART_LOBE_${sgn}`);
    lobe.position.set(sgn * 0.11, 0.08, 0);
    g.add(lobe);
  }
  const tip = makePartMesh(new THREE.ConeGeometry(0.22, 0.30, 8), MAT.obsidian, 'HEART_TIP');
  tip.rotation.x = Math.PI;
  tip.position.set(0, -0.06, 0);
  g.add(tip);
  const aura = makePartMesh(new THREE.TorusGeometry(0.27, 0.032, 6, 16), MAT.crimson, 'HEART_AURA');
  g.add(aura);
  return g;
}

function buildChainLinkX(isPop = false) {
  const g = new THREE.Group();
  const link = makePartMesh(new THREE.TorusGeometry(0.14, 0.042, 6, 12), isPop ? MAT.purple : MAT.goldGlow, 'CHAIN_LINK');
  link.scale.set(1.5, 0.72, 0.8);
  g.add(link);
  return g;
}

function buildRustBroadswordX() {
  const g = new THREE.Group();
  const hilt = makePartMesh(new THREE.CylinderGeometry(0.024, 0.028, 0.24, 7), MAT.obsidian, 'HW_SWORD_H');
  hilt.rotation.z = -Math.PI * 0.5;
  hilt.position.set(-0.30, 0, 0);
  g.add(hilt);
  const guard = makePartMesh(new THREE.BoxGeometry(0.045, 0.24, 0.05), MAT.rustBlade, 'HW_SWORD_G');
  guard.position.set(-0.18, 0, 0);
  g.add(guard);
  const blade = makePartMesh(new THREE.BoxGeometry(0.56, 0.085, 0.028), MAT.rustBlade, 'HW_SWORD_B');
  blade.position.set(0.10, 0, 0);
  g.add(blade);
  const tip = makePartMesh(new THREE.ConeGeometry(0.048, 0.14, 4), MAT.ivory, 'HW_SWORD_T');
  tip.rotation.z = -Math.PI * 0.5;
  tip.position.set(0.42, 0, 0);
  g.add(tip);
  return g;
}

function buildMourningMistCloud() {
  const g = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const puff = makePartMesh(new THREE.DodecahedronGeometry(0.16, 0), MAT.mistSlate, `MIST_PUFF_${i}`);
    puff.position.set(Math.cos(a) * 0.14, Math.sin(a) * 0.08, Math.sin(a) * 0.10);
    g.add(puff);
  }
  const core = makePartMesh(new THREE.OctahedronGeometry(0.12, 0), MAT.cyanGlow, 'MIST_CORE');
  g.add(core);
  return g;
}

function buildWarHaunchX() {
  const g = new THREE.Group();
  const bone = makePartMesh(new THREE.CylinderGeometry(0.036, 0.042, 0.48, 7), MAT.ivory, 'WH_BONE');
  bone.rotation.z = -Math.PI * 0.5;
  bone.position.set(-0.14, 0, 0);
  g.add(bone);
  const meat = makePartMesh(new THREE.SphereGeometry(0.19, 10, 8), MAT.meat, 'WH_MEAT');
  meat.scale.set(1.35, 0.92, 0.92);
  meat.position.set(0.14, 0, 0);
  g.add(meat);
  const crest = makePartMesh(new THREE.BoxGeometry(0.24, 0.14, 0.04), MAT.iron, 'WH_CREST');
  crest.position.set(0.16, 0.15, 0);
  g.add(crest);
  return g;
}

function buildBoarChargeCrestX() {
  const g = new THREE.Group();
  const arc = makePartMesh(new THREE.TorusGeometry(0.28, 0.048, 6, 14, Math.PI), MAT.crimson, 'BOAR_WAKE');
  arc.rotation.z = -Math.PI * 0.5;
  g.add(arc);
  for (const sgn of [-1, 1]) {
    const tusk = makePartMesh(new THREE.ConeGeometry(0.045, 0.28, 5), MAT.ivory, `BOAR_TUSK_${sgn}`);
    tusk.rotation.z = -Math.PI * 0.5 + sgn * 0.25;
    tusk.position.set(0.18, sgn * 0.16, 0);
    g.add(tusk);
  }
  return g;
}

function buildBrothSplashRing(isQuake = false) {
  const g = new THREE.Group();
  const ring = makePartMesh(new THREE.TorusGeometry(0.30, 0.044, 6, 16), isQuake ? MAT.crimson : MAT.ember, 'BROTH_RING');
  ring.rotation.x = Math.PI * 0.5;
  g.add(ring);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const drop = makePartMesh(new THREE.SphereGeometry(0.065, 6, 5), isQuake ? MAT.goldGlow : MAT.ember, `BROTH_DROP_${i}`);
    drop.position.set(Math.cos(a) * 0.26, 0.06, Math.sin(a) * 0.24);
    g.add(drop);
  }
  return g;
}

const STAGE2_PROJ_BUILDERS = {
  wobble: () => ({
    A01_BARREL_MALLET_SWING: makePropFamily('A01', 'Barrel Mallet Frost Sweep', buildBarrelMalletSwing, [0.18, 0.0, 0.0], 24, 14, 0.42),
    A03_MALLET_0: makePropFamily('A03', 'Thrown Barrel Mallet 0', buildBarrelMalletForward, [0.22, 0.0, 0.12], 22, 14, 0.42),
    A03_MALLET_1: makePropFamily('A03', 'Thrown Barrel Mallet 1', buildBarrelMalletForward, [0.22, 0.0, -0.18], 22, 14, 0.42),
    A04_BRINE_SPLASH: makePropFamily('A04', 'Nightshade Brine Splash', buildBrineSplash, [0.24, 0.0, 0.0], 22, 14, 0.40),
    A05_TOMATO:   makePropFamily('A05', 'Cursed Purple Tomato', () => buildCursedTomato(MAT.purple), [0.3, 0.2, 0.1], 18, 12, 0.32),
    A07_TOMATO_OHK: makePropFamily('A07', 'Grand Slam Crimson Tomato OHK', () => buildCursedTomato(MAT.crimson), [0.25, 0.35, 0.2], 22, 14, 0.32)
  }),
  librarian: () => ({
    A01_PAGE_WHITE: makePropFamily('A01', 'Grimoire White Page', () => buildFlyingPage(MAT.parchment), [0.4, 0.35, 0.2], 16, 12, 0.30),
    A03_PAGE_FROST: makePropFamily('A03', 'Frost Spiral Page', () => buildFlyingPage(MAT.cyanGlow), [0.4, -0.35, 0.3], 16, 12, 0.30),
    A04_TOME_0:     makePropFamily('A04', 'Arcane Grimoire Tome', buildArcaneTome, [0.35, 0.45, 0.2], 18, 14, 0.34),
    A05_SILENCE_SEAL: makePropFamily('A05', 'Violet Silence Padlock Seal', buildSilenceSeal, [0.22, 0.0, 0.0], 20, 14, 0.36),
    A06_TOME_SWIPE: makePropFamily('A06', 'Arcane Grimoire Dash Slash', buildTomeSwipe, [0.20, 0.0, 0.0], 22, 14, 0.38),
    A07_OVERDUE:    makePropFamily('A07', 'Overdue Crimson Card OHK', () => buildFlyingPage(MAT.crimson), [0.25, 0.2, -0.15], 20, 12, 0.30)
  }),
  gargantua: () => ({
    A01_BOULDER_0: makePropFamily('A01', 'Rolling Sandstone Boulder 0', () => buildBoulder(1.15), [0.3, 0.2, 0.3], 20, 14, 0.36),
    A01_BOULDER_1: makePropFamily('A01', 'Rolling Sandstone Boulder 1', () => buildBoulder(1.15), [1.3, 0.7, 1.4], 20, 14, 0.36),
    A02_SHARD:     makePropFamily('A02', 'Shattered Sandstone Shard', () => buildBoulder(0.85), [0.4, 0.5, 0.6], 16, 12, 0.32),
    A03_BOULDER_FIST: makePropFamily('A03', 'Sandstone Boulder Fist Punch', buildBoulderFist, [0.20, 0.0, 0.0], 26, 14, 0.38),
    A04_FALCON_KICK: makePropFamily('A04', 'Sandstone Greave Falcon Kick', buildFalconKickBoot, [0.20, 0.0, 0.0], 24, 14, 0.38),
    A05_GRAB_CLAW: makePropFamily('A05', 'Titan Clapping Boulder Claws', buildGrabClaws, [0.22, 0.0, 0.0], 24, 16, 0.42),
    A06_TITAN_AURA: makePropFamily('A06', 'Rift Monolith Stance Sigil', buildTitanAura, [0.24, 0.0, 0.0], 22, 16, 0.42),
    A07_SKIP_SLAB: makePropFamily('A07', 'Skipping Monolith Slab OHK', () => buildBoulder(1.25, true), [0.32, 0.22, 0.1], 24, 12, 0.34)
  }),
  dreadnot: () => ({
    A01_MUZZLE_FLARE: makePropFamily('A01', 'Cyan Plasma Cannon Flare', buildPlasmaConeFlare, [0.18, 0.0, 0.0], 22, 12, 0.34),
    A01_PLASMA:    makePropFamily('A01', 'Cyan Plasma Orb', () => buildPlasmaOrb(MAT.cyanGlow, 1.0), [0.2, 0.3, 0.1], 18, 12, 0.34),
    A02_GIANT:     makePropFamily('A02', 'Charged Giant Plasma', () => buildPlasmaOrb(MAT.cyanGlow, 1.35), [0.3, 0.4, 0.2], 24, 16, 0.42),
    A05_ROCKET:    makePropFamily('A05', 'Siege Barrage Rocket', buildSiegeRocket, [0.2, 0.2, -0.78], 18, 12, 0.38),
    A07_LANDMINE:  makePropFamily('A07', 'Proximity Landmine OHK', buildLandmine, [0.35, 0.2, 0], 20, 12, 0.32)
  }),
  starweaver: () => ({
    A00_ORB_STAR:  makePropFamily('A00', 'Ambient Starlight Shard', () => buildAstralStar(MAT.cyanGlow), [0.25, 0.2, 0.1], 14, 10, 0.28),
    A01_STAR:      makePropFamily('A01', 'Shooting Astral Star', () => buildAstralStar(MAT.goldGlow), [0.25, 0.25, 0.2], 18, 12, 0.36),
    A02_FIREWORK:  makePropFamily('A02', 'Firework Split Star', () => buildAstralStar(MAT.cyanGlow), [0.35, -0.25, 0.4], 18, 12, 0.36),
    A06_GRAVITY_VORTEX: makePropFamily('A06', 'Astrolabe Gravity Singularity', buildGravityVortex, [0.25, 0.0, 0.0], 24, 16, 0.42),
    A07_SUPERNOVA: makePropFamily('A07', 'Supernova Collapse Core OHK', () => buildPlasmaOrb(MAT.crimson, 1.3), [0.3, 0.3, 0.3], 24, 16, 0.42)
  }),
  bananqueen: () => ({
    A01_PEEL:      makePropFamily('A01', 'Slippery Banana Peel', () => buildBanana(false), [0.4, 0.3, 0.2], 16, 12, 0.32),
    A02_BUNCH:     makePropFamily('A02', 'Banana Cluster Grenade', () => buildBanana(true), [0.35, 0.25, 0.15], 20, 14, 0.34),
    A03_BANANA_SCEPTRE: makePropFamily('A03', 'Golden Crescent Banana Sceptre', buildBananaSceptreX, [0.20, 0.0, 0.0], 24, 12, 0.42),
    A07_CROWN_0:   makePropFamily('A07', 'Spinning Royal Crown 0 OHK', buildRoyalCrown, [0.38, 0.2, 0.1], 22, 14, 0.34),
    A07_CROWN_1:   makePropFamily('A07', 'Spinning Royal Crown 1 OHK', buildRoyalCrown, [0.38, 1.5, 0.2], 22, 14, 0.34)
  }),
  timeoracle: () => ({
    A01_GEAR:      makePropFamily('A01', 'Brass Clockwork Gear', () => buildGear(MAT.gold, 0.24), [0.3, 0.2, 0.2], 20, 14, 0.34),
    A03_CHRONO_SUNDIAL: makePropFamily('A03', 'Chrono Hourglass Sundial', buildChronoSundial, [0.22, 0.0, 0.0], 20, 16, 0.38),
    A04_SHIELD_GEAR: makePropFamily('A04', 'Teal Orbiting Gear', () => buildGear(MAT.cyanGlow, 0.20), [0.25, 0.3, 0.5], 18, 12, 0.32),
    A05_GEAR_SMASH: makePropFamily('A05', 'Clockwork Gauntlet Gear Smash', buildGearSmashX, [0.20, 0.0, 0.0], 24, 14, 0.40),
    A06_DRAGON_FLAME: makePropFamily('A06', '4-Stop Dragon Flame Cone', buildDragonFlameX, [0.18, 0.0, 0.0], 26, 14, 0.38),
    A06_MINI_DRAGON: makePropFamily('A06', 'Clockwork Ember Mini-Dragon', buildMiniDragon, [0.3, 0.4, 0.1], 22, 14, 0.34),
    A07_CLOCK_HAND:  makePropFamily('A07', 'Black Clock Hand Blade OHK', buildCleaver, [0.2, 0.2, -0.5], 20, 14, 0.42)
  }),
  sugarplum: () => ({
    A01_NUT:       makePropFamily('A01', 'Spiced Confection Nut', () => buildBoulder(0.88), [0.3, 0.3, 0.2], 16, 10, 0.30),
    A02_CANDY:     makePropFamily('A02', 'Candy Spiral Sweet', () => buildPlasmaOrb(MAT.candyPink, 0.9), [0.3, 0.4, 0.3], 16, 12, 0.32),
    A03_GIANT_CANDY_CANE: makePropFamily('A03', 'Giant Striped Candy Cane', buildGiantCandyCaneX, [0.20, 0.0, 0.0], 26, 14, 0.44),
    A04_STAR_WAND: makePropFamily('A04', 'Silver Starburst Witch Wand', buildStarWandX, [0.20, 0.0, 0.0], 24, 12, 0.40),
    A05_NUTCRACKER:makePropFamily('A05', '1-HP Nutcracker Soldier', buildNutcrackerMinion, [0.2, 0.3, 0], 18, 16, 0.44),
    A06_SUGAR_DUST: makePropFamily('A06', 'Rose-Quartz Sugar Crystal', () => buildAstralStar(MAT.candyPink), [0.25, 0.25, 0.1], 20, 14, 0.36),
    A07_GOBSTOPPER:makePropFamily('A07', 'Growing Gobstopper OHK', () => buildPlasmaOrb(MAT.crimson, 1.45), [0.35, 0.45, 0.25], 24, 16, 0.44)
  }),
  thorndjinn: () => ({
    A01_BRIAR_ARM: makePropFamily('A01', 'Extending Oaken Claw Arm', buildBriarArmPunchX, [0.18, 0.0, 0.0], 30, 14, 0.38),
    A02_VINE_GRAPPLE: makePropFamily('A02', 'Barbed Vine Grapple Claw', buildVineGrappleX, [0.18, 0.0, 0.0], 26, 12, 0.34),
    A03_THORN:     makePropFamily('A03', 'Ground Root Thorn Spike', buildThornLance, [0.25, 0.2, 0.1], 18, 14, 0.40),
    A04_BRAMBLE_WALL: makePropFamily('A04', 'Deadwood Bramble Maze Hedge', buildBrambleWallSeg, [0.22, 0.0, 0.0], 22, 14, 0.40),
    A05_VINE_WHIP: makePropFamily('A05', 'Barbed Vine Whip Cyclone', buildVineWhipX, [0.20, 0.0, 0.0], 26, 12, 0.40),
    A06_SEED:      makePropFamily('A06', 'Giant Briar Seed Pod', () => buildCursedTomato(MAT.bark), [0.35, 0.2, 0.1], 20, 14, 0.34),
    A07_LANCE:     makePropFamily('A07', 'Execution Thorn Lance OHK', buildThornLance, [0.2, 0.2, -1.2], 24, 12, 0.42)
  }),
  leviathan: () => ({
    A01_HYDRO:     makePropFamily('A01', 'Abyssal Hydro Orb', () => buildPlasmaOrb(MAT.cyanGlow, 1.05), [0.25, 0.3, 0.1], 18, 12, 0.34),
    A02_TENTACLE_WHIP: makePropFamily('A02', 'Abyssal Tentacle Whip Flail', buildTentacleWhipX, [0.20, 0.0, 0.0], 26, 12, 0.38),
    A03_ANCHOR:    makePropFamily('A03', 'Iron Sea Anchor', buildSeaAnchor, [0.3, 0.25, 0.4], 22, 14, 0.42),
    A04_ABYSS_CREST: makePropFamily('A04', 'Crimson Shark Rage Crest', buildAbyssCrest, [0.22, 0.0, 0.0], 22, 14, 0.38),
    A05_SHARK_FIN: makePropFamily('A05', 'Diving Shark Dorsal Fin', buildSharkFin, [0.25, 0.35, 0], 20, 12, 0.32),
    A06_SHARK_JAWS: makePropFamily('A06', 'Great-White Shark Breach Jaws', () => buildSharkJaws(false), [0.20, 0.0, 0.0], 24, 18, 0.42),
    A07_BREACH_JAWS_OHK: makePropFamily('A07', 'Megalodon Breach Jaws OHK', () => buildSharkJaws(true), [0.20, 0.0, 0.0], 28, 20, 0.46)
  }),
  indie: () => ({
    A01_BULLWHIP_LASH: makePropFamily('A01', 'Braided Leather Bullwhip Lash', () => buildBullwhipX(false, false), [0.18, 0.0, 0.0], 26, 12, 0.40),
    A02_GRAPPLE_WHIP: makePropFamily('A02', 'Crimson Barbed Grapple Whip', () => buildBullwhipX(false, true), [0.18, 0.0, 0.0], 26, 12, 0.38),
    A03_PURPLE_WHIP_FLURRY: makePropFamily('A03', 'Violet Whip Cyclone Flurry', () => buildBullwhipX(true, false), [0.22, 0.0, 0.0], 24, 16, 0.42),
    A04_PITFALL_TRAP: makePropFamily('A04', 'Spiked Temple Pitfall Trap', buildPitfallTrap, [0.28, 0.0, 0.0], 24, 16, 0.42),
    A05_SNAKE_JAR: makePropFamily('A05', 'Shattering Snake Urn (1-HP)', buildSnakeJar, [0.28, 0.22, 0.1], 18, 14, 0.38),
    A05_TEMPLE_VIPER: makePropFamily('A05', '1-HP Emerald Temple Viper', buildTempleViper, [0.22, 0.0, 0.0], 20, 14, 0.36),
    A06_BOULDER_0: makePropFamily('A06', 'Rolling Temple Boulder 0', () => buildBoulder(1.45), [0.3, 0.2, 0.2], 24, 16, 0.44),
    A06_BOULDER_1: makePropFamily('A06', 'Rolling Temple Boulder 1', () => buildBoulder(1.45), [1.4, 0.8, 1.2], 24, 16, 0.44),
    A07_SLUG:      makePropFamily('A07', 'Silver Frontier Round OHK', buildSiegeRocket, [0.2, 0.2, -1.57], 18, 10, 0.36)
  }),
  sora: () => ({
    A01_KEYBLADE_SLASH: makePropFamily('A01', 'Kingdom Keyblade Slash Arc', buildKeybladeSlashX, [0.20, 0.0, 0.0], 26, 12, 0.42),
    A02_KEYBLADE_0:makePropFamily('A02', 'Boomerang Keyblade 0', buildKeyblade, [0.3, 0.2, 0.4], 22, 14, 0.44),
    A02_KEYBLADE_1:makePropFamily('A02', 'Boomerang Keyblade 1', buildKeyblade, [0.3, 0.2, 2.0], 22, 14, 0.44),
    A03_BOLT:      makePropFamily('A03', 'Starlight Energy Particle', () => buildAstralStar(MAT.cyanGlow), [0.2, 0.3, 0.2], 16, 12, 0.34),
    A05_METEOR:    makePropFamily('A05', 'Crimson Key Meteor', () => buildPlasmaOrb(MAT.crimson, 1.2), [0.3, 0.3, 0.2], 22, 14, 0.40),
    A06_THUNDER_BOLT: makePropFamily('A06', 'Starlight Thunderbolt Pillar', buildThunderBoltPillar, [0.16, 0.0, 0.0], 18, 20, 0.48),
    A07_BLACK_HEART: makePropFamily('A07', 'Obsidian Black Heart Core OHK', buildBlackHeart, [0.20, 0.0, 0.0], 22, 18, 0.40)
  }),
  pip: () => ({
    A01_SOLAR_ORB: makePropFamily('A01', 'Orbiting Solar Prism Orb', () => buildMiniCelestialOrb(MAT.goldGlow, MAT.gold, false), [0.3, 0.25, 0.15], 20, 14, 0.38),
    A02_CHAIN_LINK: makePropFamily('A02', 'Golden Astral Chain Link', () => buildChainLinkX(false), [0.18, 0.0, 0.0], 16, 10, 0.28),
    A04_MIRROR_PIP:makePropFamily('A04', 'Static Solar Mirror Decoy (1-HP)', () => buildMiniCelestialOrb(MAT.gold, MAT.ivory, false), [0.22, 0.12, 0], 22, 16, 0.40),
    A05_POP_PARTNER:makePropFamily('A05', 'Tethered Lunar Partner Pop', () => buildMiniCelestialOrb(MAT.obsidian, MAT.purple, true), [0.25, -0.2, 0], 22, 16, 0.40),
    A07_SOLAR_NOVA: makePropFamily('A07', 'Radiant Solar Nova Core OHK', () => buildMiniCelestialOrb(MAT.goldGlow, MAT.crimson, false), [0.24, 0.2, 0], 24, 18, 0.44)
  }),
  pop: () => ({
    A01_ECLIPSE_ORB:makePropFamily('A01', 'Orbiting Eclipse Shard Orb', () => buildMiniCelestialOrb(MAT.obsidian, MAT.purple, true), [0.3, -0.25, 0.15], 20, 14, 0.38),
    A02_CHAIN_LINK: makePropFamily('A02', 'Amethyst Astral Chain Link', () => buildChainLinkX(true), [0.18, 0.0, 0.0], 16, 10, 0.28),
    A04_MIRROR_POP: makePropFamily('A04', 'Static Eclipse Mirror Decoy (1-HP)', () => buildMiniCelestialOrb(MAT.purple, MAT.obsidian, true), [0.22, -0.12, 0], 22, 16, 0.40),
    A05_PIP_PARTNER:makePropFamily('A05', 'Tethered Solar Partner Pip', () => buildMiniCelestialOrb(MAT.goldGlow, MAT.gold, false), [0.25, 0.2, 0], 22, 16, 0.40),
    A07_ECLIPSE_NOVA: makePropFamily('A07', 'Obsidian Eclipse Nova Core OHK', () => buildMiniCelestialOrb(MAT.obsidian, MAT.crimson, true), [0.24, -0.2, 0], 24, 18, 0.44)
  }),
  hollowwarden: () => ({
    A00_SPECTRAL_ORB: makePropFamily('A00', 'Ambient Lantern Mist Wisp', buildLanternWisp, [0.28, 0.2, 0.1], 14, 10, 0.28),
    A01_RUST_BROADSWORD: makePropFamily('A01', 'Runed Rusted Broadsword', buildRustBroadswordX, [0.18, 0.0, 0.0], 26, 12, 0.42),
    A02_WISP_ORB:  makePropFamily('A02', 'Amber Soul-Wisp Tether Bolt', buildLanternWisp, [0.3, 0.25, 0.1], 18, 12, 0.32),
    A04_MOURNING_MIST: makePropFamily('A04', 'Mourning Censer Spectral Cloud', buildMourningMistCloud, [0.24, 0.0, 0.0], 22, 16, 0.42),
    A05_SWARM_WISP:makePropFamily('A05', '1-HP Lantern Soul Wisp', buildLanternWisp, [0.25, 0.6, 0.15], 18, 14, 0.34),
    A07_HOLLOW_BELL:makePropFamily('A07', 'Toll of the Hollow Bell OHK', buildHollowBell, [0.25, 0.2, 0.1], 22, 16, 0.38)
  }),
  porkking: () => ({
    A01_WAR_HAUNCH: makePropFamily('A01', 'Iron-Crested War-Haunch Cleaver', buildWarHaunchX, [0.20, 0.0, 0.0], 24, 14, 0.42),
    A02_BOAR_CHARGE: makePropFamily('A02', 'Tusked Boar Charge Shock Crest', buildBoarChargeCrestX, [0.20, 0.0, 0.0], 24, 14, 0.40),
    A03_BROTH_SPLASH: makePropFamily('A03', 'Scalding Broth Splash Ring', () => buildBrothSplashRing(false), [0.22, 0.0, 0.0], 22, 14, 0.38),
    A03_CAULDRON:  makePropFamily('A03', 'Scalding Broth Cauldron', buildCauldron, [0.32, 0.22, 0.15], 20, 14, 0.34),
    A04_MEAT_HOOK: makePropFamily('A04', 'Iron Butcher Meat-Hook', buildMeatHook, [0.2, 0.2, -0.4], 18, 12, 0.32),
    A05_HOGLET:    makePropFamily('A05', '1-HP Armored Hoglet Raider', buildHogletMinion, [0.2, 0.35, 0], 18, 14, 0.34),
    A06_BELLY_QUAKE: makePropFamily('A06', 'Crimson Belly Quake Shockwave', () => buildBrothSplashRing(true), [0.22, 0.0, 0.0], 24, 16, 0.44),
    A07_CLEAVER:   makePropFamily('A07', 'Crimson Execution Cleaver OHK', buildCleaver, [0.25, 0.2, -0.78], 22, 14, 0.42)
  })
};

const requested = process.argv.slice(2);
const targets = requested.length ? requested : Object.keys(STAGE2_PROJ_BUILDERS);
const t0 = Date.now();
let totalPacks = 0;

for (const bossId of targets) {
  const buildFn = STAGE2_PROJ_BUILDERS[bossId];
  if (!buildFn) {
    console.error(`Unknown Stage-2 projectile bossId: ${bossId}`);
    process.exit(1);
  }
  const families = buildFn();
  const doc = {
    schema_version: '5.0.0-kizuna-stage2-projectiles',
    boss_id: bossId,
    families
  };
  const jsonStr = JSON.stringify(doc);
  const out1 = path.join(WORKSPACE_ROOT, 'models', 'export', `${bossId}_projectiles_runtime.json`);
  const out2 = path.join(HANDOFF_ROOT, 'models', 'export', `${bossId}_projectiles_runtime.json`);
  fs.mkdirSync(path.dirname(out1), { recursive: true });
  fs.mkdirSync(path.dirname(out2), { recursive: true });
  fs.writeFileSync(out1, jsonStr);
  fs.writeFileSync(out2, jsonStr);
  totalPacks++;
  console.log(`[STAGE2-PROJ] Baked ${bossId.padEnd(13)} | families=${Object.keys(families).length} | bytes=${jsonStr.length}`);
}
console.log(`[STAGE2-PROJ] Completed ${totalPacks} Stage-2 projectile packs in ${((Date.now() - t0) / 1000).toFixed(2)}s`);
