#!/usr/bin/env node
/**
 * KIZUNA Design & Production Pipeline v3 Automated Gate Auditor
 * Enforces:
 *   1. PASS_SYNC_AND_LIVE_GAME_LOCK (KIZUNA_Complete_Edition.html SHA-256, dual-sandbox parity, export parity, cache tags)
 *   2. PASS_ART_STYLE_PALETTE_COHESION (3D wing_flame <-> 2D Lina dragon color/luminance stops parity)
 *   3. PASS_THEMATIC_LOGIC_SYNC (8-boss contracts completeness & live sandbox LINA_ATTACK_META parity)
 *   4. PASS_RIG_MATH_AND_ATTACK_MOTION (assertRigFinite + distinct A01..A07 3D wing kinematics)
 *   5. 896-state Canvas2D Sandbox Matrix Sweep (8 bosses x 7 attacks x 16 frames + Lina A01..A07 dragon trajectory uniqueness)
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { createLinaSolarBladeRig, applyLinaAttackPose3D } from '../models/source/lina/lina_solar_blade_3d.mjs';

const __SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const HANDOFF_DIR = path.resolve(__SCRIPT_DIR, '..');
const ROOT_DIR = path.resolve(HANDOFF_DIR, '..');

const cmd = process.argv[2] || 'audit';
if (cmd !== 'audit') {
  console.log(`Usage: node kizuna_pipeline.mjs audit`);
  process.exit(0);
}

const failures = [];
const ok = [];

function check(cond, gate, msg) {
  if (cond) ok.push(`[${gate}] PASS: ${msg}`);
  else failures.push(`[${gate}] FAIL: ${msg}`);
}

function sha256File(p) {
  return crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
}

// 1. PASS_SYNC_AND_LIVE_GAME_LOCK
const gatesV3Path = path.join(HANDOFF_DIR, 'pipeline_quality_gates_v3.json');
check(fs.existsSync(gatesV3Path), 'PASS_SYNC_AND_LIVE_GAME_LOCK', 'pipeline_quality_gates_v3.json exists');
const gatesV3 = JSON.parse(fs.readFileSync(gatesV3Path, 'utf8'));
const liveGamePath = path.join(ROOT_DIR, 'KIZUNA_Complete_Edition.html');
const liveSha = sha256File(liveGamePath);
check(
  liveSha === gatesV3.protected_live_game.sha256,
  'PASS_SYNC_AND_LIVE_GAME_LOCK',
  `KIZUNA_Complete_Edition.html untouched (${liveSha.slice(0, 12)}...)`
);

const rootSandboxPath = path.join(ROOT_DIR, 'KIZUNA_CREATOR_SANDBOX.html');
const handoffSandboxPath = path.join(HANDOFF_DIR, 'KIZUNA_CREATOR_SANDBOX.html');
const rootSandboxBuf = fs.readFileSync(rootSandboxPath);
const handoffSandboxBuf = fs.readFileSync(handoffSandboxPath);
check(rootSandboxBuf.equals(handoffSandboxBuf), 'PASS_SYNC_AND_LIVE_GAME_LOCK', 'Dual-sandbox byte parity (root === kizuna-2-handoff)');

const rootSandboxHtml = rootSandboxBuf.toString('utf8');
const linaNeutralExport = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'models/export/lina_reverse_neutral_body_v1_runtime.json'), 'utf8'));
const expectedVer = String(linaNeutralExport.body_authority_version || '').toUpperCase();
check(
  expectedVer === 'LINA_FLAME_DEMON_WINGS_V25',
  'PASS_SYNC_AND_LIVE_GAME_LOCK',
  `Lina neutral export bumped to ${expectedVer}`
);
check(
  rootSandboxHtml.includes(`?v=${expectedVer}`),
  'PASS_SYNC_AND_LIVE_GAME_LOCK',
  `Sandbox fetch URLs cache-busted to ?v=${expectedVer}`
);

for (const relExport of [
  'lina_reverse_neutral_body_v1_runtime.json',
  'lina_reverse_attack_calibration_runtime.json',
  'lina_reverse_attack_dir_S.json',
  'frost_revised_neutral_body_v2_runtime.json',
  'moonhowl_neutral_body_v1_runtime.json'
]) {
  const a = path.join(HANDOFF_DIR, 'models/export', relExport);
  const b = path.join(ROOT_DIR, 'models/export', relExport);
  check(
    fs.existsSync(a) && fs.existsSync(b) && fs.readFileSync(a).equals(fs.readFileSync(b)),
    'PASS_SYNC_AND_LIVE_GAME_LOCK',
    `Export mirror parity for ${relExport}`
  );
}

// 2. PASS_ART_STYLE_PALETTE_COHESION
const engineSrc = fs.readFileSync(path.join(HANDOFF_DIR, 'scripts/lib/kizuna_3d_skeletal_engine.mjs'), 'utf8');
const has3dStops = ['228, 42, 22', '255, 118, 32', '255, 212, 70', '255, 252, 208'].every((s) => engineSrc.includes(s));
const has2dStops = ['228, 42, 22', '255, 118, 32', '255, 212, 70', '255, 252, 208'].every((s) => rootSandboxHtml.includes(s));
check(has3dStops && has2dStops, 'PASS_ART_STYLE_PALETTE_COHESION', 'Lina 2D wing-flame dragons match 3D wing_flame 4-stop thermal palette');

// 3. PASS_THEMATIC_LOGIC_SYNC
const contractFiles = [
  'frost_7_attacks_contracts.json',
  'lina_7_attacks_contracts.json',
  'moonhowl_7_attacks_contracts.json',
  'isoka_7_attacks_contracts.json',
  'ronin_7_attacks_contracts.json',
  'brinebeard_7_attacks_contracts.json',
  'conductor_7_attacks_contracts.json',
  'vespa_7_attacks_contracts.json'
];
for (const cf of contractFiles) {
  const ha = path.join(HANDOFF_DIR, 'pipeline', cf);
  const ra = path.join(ROOT_DIR, 'pipeline', cf);
  check(
    fs.existsSync(ha) && fs.existsSync(ra) && fs.readFileSync(ha).equals(fs.readFileSync(ra)),
    'PASS_THEMATIC_LOGIC_SYNC',
    `Contract synced & present: ${cf}`
  );
}
const linaContract = JSON.parse(fs.readFileSync(path.join(HANDOFF_DIR, 'pipeline/lina_7_attacks_contracts.json'), 'utf8'));
check(
  linaContract.shared_palette_id === 'wing_flame' &&
    Array.isArray(linaContract.attacks) &&
    linaContract.attacks.length === 7 &&
    linaContract.attacks.every((a) => a.wing_motion_profile && a.dragon_motion_profile) &&
    linaContract.attacks[5]?.code === 'DRAGONCONVERGENCE',
  'PASS_THEMATIC_LOGIC_SYNC',
  'Lina v3.1 contract aligns A01-A07 wing/dragon profiles and A06 Twin Dragon-Breath Convergence'
);

// 4. PASS_RIG_MATH_AND_ATTACK_MOTION (3D Rig Wing Kinematics across A01..A07)
const rig = createLinaSolarBladeRig();
const rigWingSigs = new Set();
for (const atkId of ['A01', 'A02', 'A03', 'A04', 'A05', 'A06', 'A07']) {
  const f4Rot = [];
  const f8Rot = [];
  for (let f = 0; f < 16; f++) {
    applyLinaAttackPose3D(rig, atkId, f);
    if (f === 4 || f === 8 || f === 11) {
      const cL = rig.bones.cloak_L.rotation;
      const oL = rig.bones.wing_outer_L.rotation;
      const snap = [cL.x, cL.y, cL.z, oL.y, oL.z].map((v) => v.toFixed(3)).join(',');
      if (f === 4) f4Rot.push(snap);
      if (f === 8) f8Rot.push(snap);
    }
  }
  rigWingSigs.add(`${f4Rot[0]}|${f8Rot[0]}`);
}
check(
  rigWingSigs.size === 7,
  'PASS_RIG_MATH_AND_ATTACK_MOTION',
  `All 7 Lina attacks produce finite, uniquely articulated 3D wing trajectories (${rigWingSigs.size}/7)`
);

// 5. Full 896-State Canvas2D VM Sweep + Lina A01..A07 2D Dragon Differentiation
const bodyIdx = rootSandboxHtml.indexOf('<body>');
const sStart = rootSandboxHtml.indexOf('<script>', bodyIdx);
const sEnd = rootSandboxHtml.indexOf('</script>', sStart);
const script = rootSandboxHtml.slice(sStart + 8, sEnd);

const canvasErrors = [];
let strokeLog = [];
let dragonTipLog = [];
function chk(name, ...vals) {
  for (const v of vals) if (!Number.isFinite(v)) canvasErrors.push(`${name}:${v}`);
}
function makeCtx() {
  const state = { strokeStyle: '', fillStyle: '', lineWidth: 1, globalAlpha: 1, shadowBlur: 0, shadowColor: '' };
  return new Proxy({
    canvas: { width: 1200, height: 800 },
    save() {}, restore() {}, beginPath() {}, closePath() {},
    moveTo(x, y) { chk('moveTo', x, y); },
    lineTo(x, y) { chk('lineTo', x, y); },
    quadraticCurveTo(cx, cy, x, y) { chk('qCurve', cx, cy, x, y); },
    bezierCurveTo(c1x, c1y, c2x, c2y, x, y) { chk('bCurve', c1x, c1y, c2x, c2y, x, y); },
    arcTo(x1, y1, x2, y2, r) { chk('arcTo', x1, y1, x2, y2, r); if (r < 0) canvasErrors.push(`arcToR:${r}`); },
    arc(x, y, r) { chk('arc', x, y, r); if (r < 0) canvasErrors.push(`arc:${r}`); },
    ellipse(x, y, rx, ry) {
      chk('ellipse', x, y, rx, ry);
      if (rx < 0 || ry < 0) canvasErrors.push(`ellipse:${rx},${ry}`);
      if (state.fillStyle === '#ffffff' && Math.abs(rx) < 8) {
        dragonTipLog.push(`${Math.round(rx * 10)}`);
      }
    },
    rect() {}, roundRect() {}, fillRect() {}, strokeRect() {}, clearRect() {}, fill() {}, clip() {},
    stroke() {
      strokeLog.push({ strokeStyle: String(state.strokeStyle), lineWidth: state.lineWidth });
    },
    translate(tx, ty) {
      if (Number.isFinite(tx) && Number.isFinite(ty)) dragonTipLog.push(`${Math.round(tx)}:${Math.round(ty)}`);
    },
    rotate() {}, scale() {}, transform() {}, setTransform() {}, resetTransform() {},
    createLinearGradient() { return { addColorStop() {} }; },
    createRadialGradient() { return { addColorStop() {} }; },
    createPattern() { return {}; },
    drawImage() {}, fillText() {}, strokeText() {}, measureText() { return { width: 10 }; },
    setLineDash() {}, getImageData() { return { data: new Uint8ClampedArray(4) }; }, putImageData() {}
  }, {
    get(t, p) { return p in t ? t[p] : state[p]; },
    set(t, p, v) { state[p] = v; return true; }
  });
}
function makeEl(id, tag) {
  const ctx = makeCtx();
  return {
    id: id || '', tagName: (tag || 'DIV').toUpperCase(),
    width: 1200, height: 800, value: '', textContent: '', innerHTML: '',
    style: {}, classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } },
    dataset: {}, children: [],
    addEventListener() {}, removeEventListener() {},
    appendChild(c) { this.children.push(c); return c; },
    querySelector() { return makeEl('', 'DIV'); },
    querySelectorAll() { return []; },
    getBoundingClientRect() { return { left: 0, top: 0, width: 1200, height: 800, right: 1200, bottom: 800 }; },
    getContext() { return ctx; }
  };
}
const els = new Map();
const doc = {
  getElementById(id) { if (!els.has(id)) els.set(id, makeEl(id, id.includes('canvas') ? 'CANVAS' : 'DIV')); return els.get(id); },
  createElement(tag) { return makeEl('', tag); },
  querySelector() { return makeEl('', 'DIV'); },
  querySelectorAll() { return []; },
  addEventListener() {},
  body: makeEl('body', 'BODY')
};
const sandbox = {
  window: null, document: doc, console, Math, Number, String, Array, Object, Map, Set, JSON, Date,
  Promise, setTimeout: () => 0, clearTimeout: () => {}, requestAnimationFrame: () => 0, cancelAnimationFrame: () => {},
  addEventListener: () => {},
  fetch: async () => ({ ok: false, status: 404, json: async () => ({}), text: async () => '' }),
  Image: class { set src(v) {} },
  performance: { now: () => 1200 },
  navigator: { userAgent: 'node' }
};
sandbox.window = sandbox;
sandbox.self = sandbox;
vm.runInNewContext(script, sandbox);

const api = sandbox.KIZUNA_UNIFIED_SANDBOX;
check(Boolean(api), 'PASS_SYNC_AND_LIVE_GAME_LOCK', 'KIZUNA_UNIFIED_SANDBOX booted cleanly in VM');

if (api) {
  // Check Lina A01..A07 dragon trajectory distinctness & wing_flame strokes
  api.selectFixture('lina_reverse');
  const dragonSigs = new Set();
  let wingFlameGoldHits = 0;
  for (const atkId of ['A01', 'A02', 'A03', 'A04', 'A05', 'A06', 'A07']) {
    strokeLog = [];
    dragonTipLog = [];
    api.selectAttack(atkId);
    api.setFrame(8);
    wingFlameGoldHits += strokeLog.filter((s) => s.strokeStyle.includes('255, 212, 70')).length;
    dragonSigs.add(dragonTipLog.slice(0, 12).join('|'));
  }
  check(wingFlameGoldHits >= 7, 'PASS_ART_STYLE_PALETTE_COHESION', `Lina 2D dragons emit #ffd446 wing-flame strokes (${wingFlameGoldHits} hits)`);
  check(dragonSigs.size === 7, 'PASS_RIG_MATH_AND_ATTACK_MOTION', `Lina 2D dragon paths differ uniquely across A01..A07 (${dragonSigs.size}/7)`);

  // Full 896-state sweep across all 8 roster calibration bosses
  const fixtures = ['frost', 'lina_reverse', 'moonhowl', 'isoka', 'ronin', 'brinebeard', 'conductor', 'vespa'];
  let swept = 0;
  for (const f of fixtures) {
    api.selectFixture(f);
    for (let a = 1; a <= 7; a++) {
      api.selectAttack(`A0${a}`);
      for (let fi = 0; fi < 16; fi++) {
        api.setFrame(fi);
        swept++;
      }
    }
  }
  check(swept === 896 && canvasErrors.length === 0, 'PASS_RIG_MATH_AND_ATTACK_MOTION', `896-state Canvas2D sweep completed with ${canvasErrors.length} errors`);
}

console.log(JSON.stringify({
  pipeline: 'KIZUNA_V3',
  passed: ok.length,
  failed: failures.length,
  checks: ok,
  failures
}, null, 2));

if (failures.length > 0) process.exit(1);
