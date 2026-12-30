import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';

import {
  COMBAT_FLOOR_MAX_HSV_SAT,
  BIOME_ARCH_PALETTES,
  capRgbHsvSaturation,
  capColorHsvSaturation,
  applyBiomePresetOverride,
} from '../src/game/terrain_arena_system.mjs';
import { deriveActorOpaqueUnderlayStyle } from '../src/game/kpack_streamer.mjs';
import { enforceSolidActorMeshOpacity } from '../src/shared/three_world_scenes.mjs';
import { VFX_CLAMPS, drawAsciiSkyBeamStrike } from '../src/shared/ascii_vfx_renderer.mjs';
import {
  createGrounded3dLocoState,
  stepGrounded3dLocomotion,
  MIN_POSE_SEPARATION_DEG,
  CANONICAL_COMBAT_POSE_ANGLES,
  computePoseSeparationDeg,
} from '../src/shared/grounded_locomotion_3d.mjs';
import { clampSoftHipReach, createProceduralRigState, stepProceduralCreatureGait } from '../src/shared/procedural_locomotion.mjs';

function rgbSaturation(rgb) {
  const r = rgb[0] / 255;
  const g = rgb[1] / 255;
  const b = rgb[2] / 255;
  const maxC = Math.max(r, g, b);
  const minC = Math.min(r, g, b);
  return maxC > 1e-6 ? (maxC - minC) / maxC : 0;
}

function hexToRgb(hex) {
  const h = hex.replace('#', '');
  return [
    parseInt(h.slice(0, 2), 16),
    parseInt(h.slice(2, 4), 16),
    parseInt(h.slice(4, 6), 16),
  ];
}

test('Item 1: deriveActorOpaqueUnderlayStyle clamps alpha in [0..1] with 0.90 default', () => {
  const def = deriveActorOpaqueUnderlayStyle('#475569');
  const lo = deriveActorOpaqueUnderlayStyle('#475569', 0.2);
  const clampedNeg = deriveActorOpaqueUnderlayStyle('#475569', -0.4);
  const mid = deriveActorOpaqueUnderlayStyle('#475569', 0.96);
  const hi = deriveActorOpaqueUnderlayStyle('#475569', 1.4);
  const matchAlpha = (s) => {
    const m = String(s).match(/rgba\([^,]+,[^,]+,[^,]+,\s*([0-9.]+)\)/);
    return m ? Number(m[1]) : NaN;
  };
  assert.equal(matchAlpha(def), 0.90, `expected default alpha 0.90, got ${def}`);
  assert.equal(matchAlpha(lo), 0.20, `expected preserved lo alpha 0.20, got ${lo}`);
  assert.equal(matchAlpha(clampedNeg), 0.0, `expected clamped negative alpha 0.00, got ${clampedNeg}`);
  assert.equal(matchAlpha(mid), 0.96, `expected mid alpha 0.96, got ${mid}`);
  assert.equal(matchAlpha(hi), 1.0, `expected clamped hi alpha 1.00, got ${hi}`);
});

test('Item 1: kpack_streamer contains #03060a dark exterior ink rim constant', () => {
  const src = fs.readFileSync(path.resolve('src/game/kpack_streamer.mjs'), 'utf8');
  const rimHits = (src.match(/#03060a/g) || []).length;
  assert.ok(rimHits >= 1, `expected #03060a rim subpass constant in kpack_streamer, found ${rimHits}`);
});

test('Item 1: enforceSolidActorMeshOpacity enforces opaque depth-write on body meshes and skips VFX/aura', () => {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ transparent: true, opacity: 0.45, depthWrite: false, depthTest: false });
  const bodyMesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), bodyMat);
  bodyMesh.name = 'torso_plate';

  const auraMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.35, depthWrite: false });
  auraMat.userData = { isAura: true };
  const auraMesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), auraMat);
  auraMesh.name = 'frost_aura_ring';

  const glowMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending });
  const glowMesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), glowMat);
  glowMesh.name = 'blade_glow';

  group.add(bodyMesh, auraMesh, glowMesh);
  const updated = enforceSolidActorMeshOpacity(group);
  assert.equal(updated, 1);
  assert.equal(bodyMat.transparent, false);
  assert.equal(bodyMat.opacity, 1.0);
  assert.equal(bodyMat.depthWrite, true);
  assert.equal(bodyMat.depthTest, true);
  assert.equal(auraMat.transparent, true);
  assert.equal(glowMat.transparent, true);
});

test('Item 2: all biome combat-floor stone palettes and preset overrides stay <= 0.36 HSV saturation', () => {
  assert.equal(COMBAT_FLOOR_MAX_HSV_SAT, 0.36);
  for (const [biomeId, pal] of Object.entries(BIOME_ARCH_PALETTES)) {
    for (const key of ['baseRgb', 'shadowRgb', 'hiRgb']) {
      const s = rgbSaturation(pal.stone[key]);
      assert.ok(s <= 0.365, `${biomeId}.stone.${key} saturation ${s.toFixed(3)} exceeds 0.36`);
    }
  }
  const capped = capColorHsvSaturation('#ff2200', 0.36);
  assert.ok(rgbSaturation(hexToRgb(capped)) <= 0.365);

  const clampedRgb = capRgbHsvSaturation([255, 0, 0], 0.36);
  assert.ok(rgbSaturation(clampedRgb) <= 0.365);

  const ov = applyBiomePresetOverride(
    { name: 'Base', bg: '#0000ff', floor: '#ff0000', accent: '#ffffff', trim: '#00ff00' },
    { id: 'test_bright', floorBgHex: '#0044ff', floorTileHex: '#ff6600' },
  );
  assert.ok(rgbSaturation(hexToRgb(ov.bg)) <= 0.365, `ov.bg ${ov.bg} exceeds cap`);
  assert.ok(rgbSaturation(hexToRgb(ov.floor)) <= 0.365, `ov.floor ${ov.floor} exceeds cap`);
});

test('Item 2: Pass 2 shader caps STONE floor saturation <= 0.36 and sandbox overlay uses 4-corner brackets', () => {
  const shaderSrc = fs.readFileSync(path.resolve('src/shared/webgl_ascii_shader.mjs'), 'utf8');
  assert.ok(shaderSrc.includes('matId < 0.25') && shaderSrc.includes('0.36'), 'missing GLSL STONE saturation cap');

  const overlaySrc = fs.readFileSync(path.resolve('src/forge/sandbox_calibration_overlay.mjs'), 'utf8');
  assert.ok(!overlaySrc.includes("fillText('TARGET SNAP'"), 'old torso-blocking TARGET SNAP label still present');
  assert.ok(!overlaySrc.includes("fillText('0.85× HURTBOX'"), 'old torso-blocking 0.85× HURTBOX label still present');
  assert.ok(overlaySrc.includes('0.85× HB'), 'expected compact side-offset 0.85× HB label');
});

test('Item 3: VFX_CLAMPS enforce beam core <= 6px, sheath <= 18px, fade tail <= 0.35s, pure ASCII (no ctx.arc/shadowBlur)', () => {
  assert.equal(VFX_CLAMPS.MAX_BEAM_CORE_PX, 6);
  assert.equal(VFX_CLAMPS.MAX_BEAM_SHEATH_PX, 18);
  assert.equal(VFX_CLAMPS.MAX_BURST_FADE_SEC, 0.35);

  const rects = [];
  let texts = 0;
  let usedArc = false;
  const mockCtx = {
    save() {}, restore() {},
    fillStyle: '', globalAlpha: 1, font: '', textAlign: '', textBaseline: '',
    fillRect(x, y, w, h) { rects.push({ x, y, w, h }); },
    fillText() { texts++; },
    arc() { usedArc = true; },
  };
  // Pass intentionally oversized dimensions to verify hard clamp enforcement
  drawAsciiSkyBeamStrike(mockCtx, 200, 300, 0.4, { corePx: 40, sheathPx: 90, element: 'frost', tick: 3 });
  assert.equal(usedArc, false, 'drawAsciiSkyBeamStrike must NOT use ctx.arc');
  assert.ok(texts > 10, 'drawAsciiSkyBeamStrike should draw ASCII energy glyphs and ground rings');
  assert.ok(rects.length >= 2, 'expected sheath + core fillRect passes');
  assert.ok(rects[0].w <= 18, `sheath width ${rects[0].w} exceeds 18px clamp`);
  assert.ok(rects[1].w <= 6, `core width ${rects[1].w} exceeds 6px clamp`);

  // After burst tail exceeds 0.35s, nothing should be drawn
  rects.length = 0;
  texts = 0;
  drawAsciiSkyBeamStrike(mockCtx, 200, 300, 0.99, { burstFadeSec: 2.0, burstElapsedSec: 0.40 });
  assert.equal(rects.length, 0);
  assert.equal(texts, 0);
});

test('Item 4: grounded stance-foot lock freezes stride with 0 drift when speed < 1e-3 and poses separate >= 25deg', () => {
  const loco = createGrounded3dLocoState();
  stepGrounded3dLocomotion(loco, { x: 2.0, z: -1.5, targetYaw: 0, timeSec: 0.0 });
  const initPhase = loco.stridePhase;
  const initFootX = loco.plantedFootX;
  const initFootZ = loco.plantedFootZ;

  // Pivot 180 degrees in place while stationary
  for (let i = 1; i <= 10; i++) {
    stepGrounded3dLocomotion(loco, { x: 2.0, z: -1.5, targetYaw: i * 0.3, timeSec: i * 0.05 });
  }
  assert.equal(loco.stanceLocked, true);
  assert.equal(loco.stridePhase, initPhase, 'stridePhase must stay frozen when stationary');
  assert.equal(loco.plantedFootX, initFootX, 'plantedFootX must have 0 drift during stationary pivot');
  assert.equal(loco.plantedFootZ, initFootZ, 'plantedFootZ must have 0 drift during stationary pivot');

  // Verify soft hip reach clamp never exceeds maxReach
  const soft = clampSoftHipReach(1.5, 0.88);
  assert.ok(soft > 0.77 && soft < 0.88, `expected soft clamped reach in (0.77, 0.88), got ${soft}`);

  // Verify procedural gait freezes swing when speed < 1e-3
  const rig = createProceduralRigState([
    { id: 'legL', role: 'leg', hipPos: [-0.2, 0.8, 0] },
    { id: 'legR', role: 'leg', hipPos: [0.2, 0.8, 0] },
  ]);
  stepProceduralCreatureGait(rig, 1 / 60, 0.0005, 1.2);
  assert.equal(rig.parts[0].planted, true);
  assert.equal(rig.parts[1].planted, true);

  // Verify canonical combat pose separation >= 25 degrees
  assert.equal(MIN_POSE_SEPARATION_DEG, 25);
  assert.ok(computePoseSeparationDeg(CANONICAL_COMBAT_POSE_ANGLES.idle, CANONICAL_COMBAT_POSE_ANGLES.windup) >= 25);
  assert.ok(computePoseSeparationDeg(CANONICAL_COMBAT_POSE_ANGLES.windup, CANONICAL_COMBAT_POSE_ANGLES.strike) >= 25);
  assert.ok(computePoseSeparationDeg(CANONICAL_COMBAT_POSE_ANGLES.idle, CANONICAL_COMBAT_POSE_ANGLES.strike) >= 25);
});
