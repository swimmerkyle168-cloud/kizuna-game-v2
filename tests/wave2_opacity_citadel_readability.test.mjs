import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';

import { enforceSolidActorMeshOpacity } from '../src/shared/three_world_scenes.mjs';
import { makePartMesh } from '../src/shared/kizuna_3d_skeletal_engine.mjs';
import {
  buildSilhouetteOcclusionMask,
  computeEnclosedInteriorHoleMask,
  deriveActorOpaqueUnderlayStyle,
} from '../src/game/kpack_streamer.mjs';
import {
  capRgbHsvSaturation,
  capColorHsvSaturation,
} from '../src/game/terrain_arena_system.mjs';
import {
  ASCII_POST_FRAGMENT_SHADER,
  evaluateCellGlyphSelection,
} from '../src/shared/webgl_ascii_shader.mjs';

function rgbToHsvSat(r, g, b) {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  return max <= 1e-6 ? 0 : (max - min) / max;
}

test('Wave 2 — enforceSolidActorMeshOpacity hardens solid & garment meshes while skipping VFX/aura meshes', () => {
  const root = new THREE.Group();

  const torso = new THREE.Mesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshStandardMaterial({ transparent: true, opacity: 0.45, depthWrite: false, depthTest: false })
  );
  torso.name = 'frost_torso_armor';

  const cloak = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshStandardMaterial({ transparent: true, opacity: 0.6, side: THREE.FrontSide, depthWrite: false })
  );
  cloak.name = 'happi_blue_cloak';

  const aura = new THREE.Mesh(
    new THREE.SphereGeometry(1, 8, 8),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  aura.name = 'frost_ice_aura_vfx';
  aura.material.userData = { isVfx: true };

  root.add(torso, cloak, aura);
  const updated = enforceSolidActorMeshOpacity(root);
  assert.equal(updated, 2, 'torso and cloak should both be updated while aura VFX is skipped');

  assert.equal(torso.material.transparent, false);
  assert.equal(torso.material.opacity, 1.0);
  assert.equal(torso.material.depthWrite, true);
  assert.equal(torso.material.depthTest, true);

  assert.equal(cloak.material.transparent, false);
  assert.equal(cloak.material.opacity, 1.0);
  assert.equal(cloak.material.depthWrite, true);
  assert.equal(cloak.material.depthTest, true);
  assert.equal(cloak.material.side, THREE.DoubleSide, 'open garments must be DoubleSide');

  assert.equal(aura.material.transparent, true, 'dedicated VFX mesh must remain transparent');
  assert.equal(aura.material.opacity, 0.25);
});

test('Wave 2 — makePartMesh enforces opaque depth-writing DoubleSide materials by default', () => {
  const mesh = makePartMesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), { baseHex: '#3b82f6', bank: 'cloth' }, 'test_part');
  assert.equal(mesh.material.transparent, false);
  assert.equal(mesh.material.opacity, 1.0);
  assert.equal(mesh.material.depthWrite, true);
  assert.equal(mesh.material.depthTest, true);
  assert.equal(mesh.material.side, THREE.DoubleSide);
});

test('Wave 2 — kpack_streamer silhouette occlusion closes 1-cell interior holes without creating outer rectangles', () => {
  // 7x7 body block with an exterior notch at (1,1) (must stay transparent) and a 1-cell interior pinhole at (3,3)
  const cols = 7;
  const rows = 7;
  const spans = [
    { y: 1, x: 2, text: '####', hex: '#7dd3fc' },
    { y: 2, x: 1, text: '#####', hex: '#7dd3fc' },
    { y: 3, x: 1, text: '## ##', hex: '#7dd3fc' },
    { y: 4, x: 1, text: '#####', hex: '#7dd3fc' },
    { y: 5, x: 1, text: '#####', hex: '#7dd3fc' },
  ];
  const decoded = { cols, rows, spans };
  const res = buildSilhouetteOcclusionMask(decoded, 0, 0, cols, rows);
  assert.equal(res.mask[3 * cols + 3], 2, 'enclosed interior 1-cell body hole must be sealed (code 2)');
  assert.equal(res.mask[0 * cols + 0], 0, 'exterior corner background must remain transparent (not a bounding rectangle)');
  assert.equal(res.mask[1 * cols + 1], 0, 'outer silhouette concavity must be preserved');

  const holesOnly = computeEnclosedInteriorHoleMask(res.occ, cols, rows);
  assert.equal(holesOnly.enclosed[3 * cols + 3], 1, 'interior hole detected cleanly');
  assert.equal(holesOnly.enclosed[0], 0, 'exterior cell is never marked as interior hole');
  assert.equal(holesOnly.enclosedCount, 1, 'exactly 1 enclosed interior hole detected');

  const style = deriveActorOpaqueUnderlayStyle('#7dd3fc', 0.97);
  assert.match(style, /^rgba\(\d+,\s*\d+,\s*\d+,\s*0\.9[4-8]\d*\)$/, 'underlay must be dark high-opacity rgba [0.94..0.98]');
});

test('Wave 2 — combat-floor HSV saturation cap enforces <= 0.36 without washing out greys', () => {
  const vividCyan = capRgbHsvSaturation([0, 230, 255]);
  assert.ok(rgbToHsvSat(...vividCyan) <= 0.365, `expected capped sat <= 0.365, got ${rgbToHsvSat(...vividCyan)}`);

  const vividHex = capColorHsvSaturation('#ff2200');
  assert.match(vividHex, /^#[0-9a-f]{6}$/i);
  const r = parseInt(vividHex.slice(1, 3), 16);
  const g = parseInt(vividHex.slice(3, 5), 16);
  const b = parseInt(vividHex.slice(5, 7), 16);
  assert.ok(rgbToHsvSat(r, g, b) <= 0.365, `expected hex capped sat <= 0.365, got ${rgbToHsvSat(r, g, b)}`);

  const neutralSlate = capRgbHsvSaturation([96, 102, 110]);
  assert.ok(rgbToHsvSat(...neutralSlate) <= 0.365);
});

test('Wave 2 — Citadel 4-tier dark-ink shader polarity & flat-wall silence invariants', () => {
  assert.ok(ASCII_POST_FRAGMENT_SHADER.includes('uniform float uDebugTier'), 'shader must expose uDebugTier for 4-stage inspection');
  assert.ok(ASCII_POST_FRAGMENT_SHADER.includes('isPrimarySilhouette'), 'Tier 1 primary silhouette must exist');
  assert.ok(ASCII_POST_FRAGMENT_SHADER.includes('isStructuralEdge'), 'Tier 2 structural edge must exist');
  assert.ok(ASCII_POST_FRAGMENT_SHADER.includes('darkInkPrimary'), 'primary contours must ink DARK, never white');
  assert.ok(!/\*\s*1\.24/.test(ASCII_POST_FRAGMENT_SHADER), 'legacy * 1.24 bright edge white-boost math must not exist');

  // JS mirror: flat masonry (high lEdge texture noise, low depth/normal discontinuity) must NOT trigger edge mode
  const flatMasonry = evaluateCellGlyphSelection({
    materialId: 1, // STONE
    linearR: 0.42,
    linearG: 0.45,
    linearB: 0.50,
    lgx: 0.45,
    lgy: 0.35,
    dgx: 0.0,
    dgy: 0.0,
    dLap: 0.01,
    normalCurvature: 0.02,
    cellX: 40,
    cellY: 40,
  });
  assert.notEqual(flatMasonry.mode, 'edge', 'flat textured stone must never trigger edge mode from luminance gradient alone');
});

test('Wave 2 — visual gate report PASS, proof artifacts present, and creator assets intact', () => {
  assert.ok(fs.existsSync('pipeline/visual_qa/wave2_citadel_4stage.png'), 'Wave 2 Artifact 1 must exist');
  assert.ok(fs.existsSync('pipeline/visual_qa/wave2_actor_opacity_4pass.png'), 'Wave 2 Artifact 2 must exist');
  assert.ok(fs.existsSync('pipeline/visual_qa/wave2_live_combat_keyframes.png'), 'Wave 2 Artifact 3 must exist');

  const gateReport = JSON.parse(fs.readFileSync('pipeline/visual_qa/last_gate_report.json', 'utf8'));
  assert.equal(gateReport.overallStatus, 'PASS', 'Hard Automated Visual Cold-Test Gates (V1-V5) must be PASS');

  const kpackFiles = fs.readdirSync('models/pack').filter((f) => f.endsWith('.kpack.json'));
  assert.ok(kpackFiles.length >= 20, 'canonical .kpack.json packs must remain intact');
});
