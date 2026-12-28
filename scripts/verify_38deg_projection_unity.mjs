#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {
  BAKE_PITCH_DEG,
  FLOOR_SQUASH,
  HEIGHT_SCALE,
  worldToScreen,
  screenToFloor,
} from '../src/shared/projection_38deg.mjs';
import { getArenaDimensionsForWave } from '../src/game/contracts.mjs';
import { normalizeModularRecipe } from '../src/shared/kizuna_modular_part_kit.mjs';
import { ForgeCommandHistory } from '../src/forge/history_intent_export.mjs';

const ROOT = process.cwd();
const PACK_DIR = path.join(ROOT, 'models', 'pack');

const results = [];
function record(name, ok, detail) {
  results.push({ name, ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'} [${name}] ${detail}`);
}

// 1. Check bakePitchDeg === 38 across all boss packs + core_heroes/core_mobs/core_insects
const packFiles = fs.readdirSync(PACK_DIR).filter((f) => f.endsWith('.kpack.json'));
const targetPacks = packFiles.filter((f) =>
  f.startsWith('boss_') ||
  f === 'core_heroes.kpack.json' ||
  f === 'core_mobs.kpack.json' ||
  f === 'core_insects.kpack.json'
).filter((f) => f !== 'boss_projectiles_hd_ascii.kpack.json');

let badPitch = [];
let clipIssues = [];
let missingDualSockets = 0;
let checkedDualSockets = 0;

for (const file of targetPacks) {
  const full = path.join(PACK_DIR, file);
  const pack = JSON.parse(fs.readFileSync(full, 'utf8'));
  if (pack.bakePitchDeg !== 38) {
    badPitch.push(`${file}:${pack.bakePitchDeg}`);
  }
  const maxNdc = Number(pack.maxNDC ?? pack.bakeMeta?.maxNDC ?? 0);
  if (Number.isFinite(maxNdc) && maxNdc > 0.92) {
    clipIssues.push(`${file}:maxNDC=${maxNdc}`);
  }
  // Check dual sockets on neutral S/E frames and attacks where sockets exist
  const inspectSocketMap = (s, ctxLabel) => {
    if (!s || typeof s !== 'object') return;
    for (const [k, v] of Object.entries(s)) {
      if (!v || typeof v !== 'object') continue;
      checkedDualSockets++;
      const hasWorld = Array.isArray(v.worldPos) && v.worldPos.length === 3 && v.worldPos.every(Number.isFinite);
      const hasMuzzle = Array.isArray(v.muzzleOffset) && v.muzzleOffset.length === 2 && v.muzzleOffset.every(Number.isFinite);
      const hasFloor = Array.isArray(v.floorOffset) && v.floorOffset.length === 2 && v.floorOffset.every(Number.isFinite);
      if (!hasWorld || !hasMuzzle || !hasFloor) {
        missingDualSockets++;
        if (missingDualSockets <= 5) {
          console.log(`  missing dual socket fields at ${ctxLabel}.${k}:`, Object.keys(v));
        }
      }
    }
  };
  if (file.startsWith('boss_') && pack.neutral) {
    for (const [dir, frame] of Object.entries(pack.neutral)) {
      inspectSocketMap(frame?.s, `${file}:neutral:${dir}`);
    }
    if (pack.attacks?.S) {
      for (const [aid, frames] of Object.entries(pack.attacks.S)) {
        if (Array.isArray(frames) && frames[0]) {
          inspectSocketMap(frames[0].s, `${file}:attacks:S:${aid}:0`);
        }
      }
    }
  }
}

record(
  '1_BAKE_PITCH_38',
  targetPacks.length >= 25 && badPitch.length === 0,
  `${targetPacks.length - badPitch.length}/${targetPacks.length} packs at bakePitchDeg=38${badPitch.length ? ` (bad: ${badPitch.join(', ')})` : ''}`
);
record(
  '2_NO_ORTHO_CLIPS',
  clipIssues.length === 0,
  clipIssues.length === 0 ? `0 clips across ${targetPacks.length} packs (|ndc| <= 0.92)` : `Clips: ${clipIssues.join(', ')}`
);
record(
  '3_DUAL_SOCKETS',
  checkedDualSockets > 0 && missingDualSockets === 0,
  `${checkedDualSockets - missingDualSockets}/${checkedDualSockets} sampled sockets have worldPos/muzzleOffset/floorOffset`
);

// 4. Round-trip screenToFloor(worldToScreen(wx, wy, 0)) error < 1e-6
let maxErr = 0;
for (const [wx, wy] of [[0, 0], [450, 320], [1920, 1320], [-210.5, 888.25], [1234.56, 789.01]]) {
  const s = worldToScreen(wx, wy, 0);
  const back = screenToFloor(s.sx, s.sy, 0, 0);
  const err = Math.hypot(back.wx - wx, back.wy - wy);
  if (err > maxErr) maxErr = err;
  // Also with non-zero camera offset
  const camX = 320;
  const camY = 180;
  const backCam = screenToFloor(s.sx - camX, s.sy - camY, camX, camY);
  const errCam = Math.hypot(backCam.wx - wx, backCam.wy - wy);
  if (errCam > maxErr) maxErr = errCam;
}
record(
  '4_PROJECTION_ROUNDTRIP',
  BAKE_PITCH_DEG === 38 && Math.abs(FLOOR_SQUASH - Math.sin(38 * Math.PI / 180)) < 1e-12 && Math.abs(HEIGHT_SCALE - Math.cos(38 * Math.PI / 180)) < 1e-12 && maxErr < 1e-6,
  `maxErr=${maxErr.toExponential(3)} FLOOR_SQUASH=${FLOOR_SQUASH.toFixed(4)} HEIGHT_SCALE=${HEIGHT_SCALE.toFixed(4)}`
);

// 5. bananqueen self-parenting regression check
const bqSrc = fs.readFileSync(path.join(ROOT, 'src', 'shared', 'boss_sources', 'stage2', 'stage2_worst_drift_part1_3d.mjs'), 'utf8');
const hasSelfParent = /sceptreL\.add\(\s*sceptreL\s*\)|BQ_SCEPTRE_HILT_L[^;\n]*\.add\(\s*BQ_SCEPTRE_HILT_L/.test(bqSrc);
const bqHasProperTip = /sceptreL\.add\(\s*tipL\s*\)/.test(bqSrc);
record(
  '5_BANANQUEEN_RIG',
  !hasSelfParent && bqHasProperTip,
  `selfParent=${hasSelfParent} properTipParent=${bqHasProperTip}`
);

// 6. wobble_seismic_slam emits world-space circle (no pre-squash 0.64)
const bdSrc = fs.readFileSync(path.join(ROOT, 'src', 'game', 'boss_director.mjs'), 'utf8');
const hasWobbleDoubleSquash = /wobble_seismic_slam[\s\S]{0,600}0\.64/.test(bdSrc);
const hasWobbleCircle = /kind:\s*'circle',\s*x:\s*imp\.x,\s*y:\s*imp\.y,\s*radius:\s*slamR/.test(bdSrc);
record(
  '6_WOBBLE_SEISMIC_CIRCLE',
  !hasWobbleDoubleSquash && hasWobbleCircle,
  `doubleSquash064=${hasWobbleDoubleSquash} worldCircle=${hasWobbleCircle}`
);

// 7. arenaH >= 1320 on all waves (1..31)
let minArenaH = Infinity;
for (let w = 1; w <= 31; w++) {
  const dims = getArenaDimensionsForWave(w);
  const h = Number(dims.height ?? dims.arenaH);
  if (h < minArenaH) minArenaH = h;
}
record(
  '7_ARENA_HEIGHT_MIN',
  Number.isFinite(minArenaH) && minArenaH >= 1320,
  `minArenaH across waves 1..31 = ${minArenaH} (>= 1320)`
);

// 8. Lossless .krecipe.json round-trip + non-empty provenanceLog
const hist = new ForgeCommandHistory({ id: 'test_unit' });
hist.recordEditEvent({ intentClass: 'COMPONENT_SWAP', action: 'swap_weapon', target: 'weaponR', before: 'a', after: 'b' });
hist.recordEditEvent({ intentClass: 'MATERIAL_EDIT', action: 'tint_armor', target: 'torso', before: '#111111', after: '#ff4444' });
const prov = hist.getProvenanceLog({ id: 'test_unit' });
const inputRecipe = {
  id: 'roundtrip_hero',
  name: 'Roundtrip Hero',
  entityClass: 'HERO',
  parts: { weaponR: 'ronin_katana' },
  weaponSubOverrides: { blade: 'obsidian_edge', guard: 'jade_ring' },
  nineLayerMaterial: { baseHex: '#123456', roughness: 0.42 },
  crystalModifier: { enabled: true, targetBones: ['chest'], shellThickness: 0.03, spireLength: 0.25, density: 8, crystalHex: '#a5f3fc' },
  customClips: [{ id: 'custom_a01', label: 'Custom Slash', duration: 0.9 }],
  glbAttachment: { name: 'helm.glb', boneName: 'HEAD_TOP', scale: 1.25, offsetY: 0.1 },
  provenanceLog: prov,
};
const outRecipe = normalizeModularRecipe(JSON.parse(JSON.stringify(inputRecipe)));
const losslessOk =
  outRecipe.entityClass === 'HERO' &&
  outRecipe.weaponSubOverrides?.blade === 'obsidian_edge' &&
  outRecipe.nineLayerMaterial?.roughness === 0.42 &&
  outRecipe.crystalModifier?.enabled === true &&
  outRecipe.crystalModifier?.density === 8 &&
  outRecipe.customClips?.length === 1 &&
  outRecipe.glbAttachment?.name === 'helm.glb' &&
  outRecipe.provenanceLog?.editCount === 2 &&
  outRecipe.provenanceLog?.events?.length === 2;
record(
  '8_KRECIPE_LOSSLESS_PROVENANCE',
  losslessOk,
  `entityClass=${outRecipe.entityClass} editCount=${outRecipe.provenanceLog?.editCount} events=${outRecipe.provenanceLog?.events?.length} subOverrides=${Object.keys(outRecipe.weaponSubOverrides || {}).length}`
);

// Bonus invariant: zero ctx.shadowBlur / ctx.filter in arena_renderer.mjs
const arSrc = fs.readFileSync(path.join(ROOT, 'src', 'game', 'arena_renderer.mjs'), 'utf8');
const shadowBlurHits = (arSrc.match(/ctx\.shadowBlur/g) || []).length;
const filterHits = (arSrc.match(/ctx\.filter\b/g) || []).length;
record(
  '9_ARENA_RENDERER_HYGIENE',
  shadowBlurHits === 0 && filterHits === 0,
  `ctx.shadowBlur=${shadowBlurHits} ctx.filter=${filterHits}`
);

const failed = results.filter((r) => !r.ok);
console.log(`\nSUMMARY: ${results.length - failed.length}/${results.length} passed`);
if (failed.length > 0) {
  process.exitCode = 1;
}
