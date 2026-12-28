import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import * as THREE from 'three';

import {
  normalizeGlbGroupGroundAnchor,
  deriveSobelNormalAndRoughnessRgba,
  bindGlbAnimationActions,
  stepGlbAnimationMixer,
  NANO_BANANA_PRO_PROMPTS,
} from '../src/shared/glb_ascii_loader.mjs';
import {
  resolveGlbTargetPath,
  verifyAssetMagicBytes,
  listGlbManifest,
  saveGlbAssetFromBase64,
} from '../src/server/glb_asset_store.mjs';

test('normalizeGlbGroupGroundAnchor centers X/Z, snaps min.y === 0, scales uniformly, and calibrates PBR materials', () => {
  const grp = new THREE.Group();
  const boxA = new THREE.Mesh(
    new THREE.BoxGeometry(2, 4, 2),
    new THREE.MeshBasicMaterial({ color: 0xffffff }),
  );
  // Offset wildly away from origin and below floor
  boxA.position.set(10, -7, -6);
  const handNode = new THREE.Group();
  handNode.name = 'weapon_R';
  handNode.position.set(10.5, -6, -6);
  grp.add(boxA, handNode);

  const norm = normalizeGlbGroupGroundAnchor(grp, { targetHeight: 2.0, name: 'test_sculpt' });
  assert.ok(norm.meshCount >= 1);
  assert.ok(Math.abs(norm.bounds.min[1]) < 1e-4, `Expected min.y === 0, got ${norm.bounds.min[1]}`);
  assert.ok(Math.abs(norm.bounds.size[1] - 2.0) < 1e-3, `Expected height 2.0, got ${norm.bounds.size[1]}`);
  assert.ok(Math.abs(norm.bounds.center[0]) < 1e-3, `Expected X centered at 0, got ${norm.bounds.center[0]}`);
  assert.ok(Math.abs(norm.bounds.center[2]) < 1e-3, `Expected Z centered at 0, got ${norm.bounds.center[2]}`);
  assert.equal(boxA.castShadow, true);
  assert.equal(boxA.receiveShadow, true);
  assert.equal(boxA.material.isMeshStandardMaterial, true);
  assert.ok(norm.sockets.weapon_R, 'Expected weapon_R socket to be detected');
});

test('deriveSobelNormalAndRoughnessRgba synthesizes deterministic tangent-space normal & roughness maps seamlessly', () => {
  const w = 16;
  const h = 16;
  const rgba = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const v = (x < 8) ? 200 : 60; // sharp stone seam edge
      rgba[idx] = v;
      rgba[idx + 1] = v;
      rgba[idx + 2] = v;
      rgba[idx + 3] = 255;
    }
  }
  const out = deriveSobelNormalAndRoughnessRgba(rgba, w, h, 3.0);
  assert.equal(out.normalRgba.length, w * h * 4);
  assert.equal(out.roughnessRgba.length, w * h * 4);
  assert.equal(out.aoRgba.length, w * h * 4);
  // Flat interior pixel should point straight +Z: (128, 128, 255)
  const flatIdx = (4 * w + 4) * 4;
  assert.equal(out.normalRgba[flatIdx], 128);
  assert.equal(out.normalRgba[flatIdx + 1], 128);
  assert.equal(out.normalRgba[flatIdx + 2], 255);
  // Edge transition pixel should exhibit tilted X normal != 128
  const seamIdx = (4 * w + 8) * 4;
  assert.notEqual(out.normalRgba[seamIdx], 128);
  // Dark crevice should have higher roughness than bright stone face
  const brightRough = out.roughnessRgba[flatIdx];
  const darkRough = out.roughnessRgba[(4 * w + 12) * 4];
  assert.ok(darkRough > brightRough);
});

test('bindGlbAnimationActions maps clips cleanly and stepGlbAnimationMixer advances time', () => {
  const root = new THREE.Group();
  root.name = 'RigRoot';
  const track = new THREE.VectorKeyframeTrack('.position', [0, 1], [0, 0, 0, 0, 1, 0]);
  const clipIdle = new THREE.AnimationClip('Idle_Breath', 1.0, [track]);
  const clipAtk = new THREE.AnimationClip('Slash_Attack', 0.6, [track]);

  const anim = bindGlbAnimationActions(root, [clipIdle, clipAtk]);
  assert.ok(anim.actionsBySlot.idle);
  assert.ok(anim.actionsBySlot.attack);
  anim.playSlot('attack');
  assert.equal(anim.getActiveSlot(), 'attack');
  stepGlbAnimationMixer(anim.mixer, 1 / 60);
});

test('GLB & PBR server store enforces path confinement, magic bytes, and manifest listing', async () => {
  const tmpRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'kizuna_glb_test_'));
  try {
    assert.equal(resolveGlbTargetPath(tmpRoot, 'bosses', '../../evil.glb'), null);
    assert.equal(resolveGlbTargetPath(tmpRoot, 'bosses', 'Boss_Upper.glb')?.filename, 'boss_upper.glb');
    assert.equal(resolveGlbTargetPath(tmpRoot, 'bosses', 'stone.png'), null);
    assert.equal(resolveGlbTargetPath(tmpRoot, 'textures', 'stone.png')?.category, 'textures');

    // Fake .glb header -> rejected
    const badRes = await saveGlbAssetFromBase64(tmpRoot, {
      category: 'bosses',
      filename: 'bad.glb',
      dataBase64: Buffer.from('NOT_A_GLB_FILE_123456').toString('base64'),
    });
    assert.equal(badRes.ok, false);

    // Valid GLB magic bytes ('glTF' + version 2 + length 12)
    const glbBuf = Buffer.alloc(16);
    glbBuf.write('glTF', 0, 'ascii');
    glbBuf.writeUInt32LE(2, 4);
    glbBuf.writeUInt32LE(16, 8);
    assert.equal(verifyAssetMagicBytes(glbBuf, '.glb').ok, true);

    const goodRes = await saveGlbAssetFromBase64(tmpRoot, {
      category: 'bosses',
      filename: 'Warden_Sculpt.glb',
      dataBase64: glbBuf.toString('base64'),
    });
    assert.equal(goodRes.ok, true);
    assert.equal(goodRes.asset.url, '/models/glb/bosses/warden_sculpt.glb');

    const manifest = await listGlbManifest(tmpRoot);
    assert.equal(manifest.categories.bosses.length, 1);
    assert.equal(manifest.categories.bosses[0].filename, 'warden_sculpt.glb');
  } finally {
    await fs.rm(tmpRoot, { recursive: true, force: true });
  }
});

test('Nano Banana Pro prompt templates are exposed for studio copy workflow', () => {
  assert.ok(NANO_BANANA_PRO_PROMPTS.characterSculpt.prompt.includes('A-pose'));
  assert.ok(NANO_BANANA_PRO_PROMPTS.pbrStoneTexture.prompt.includes('Seamless tileable'));
});

test('FL-09: All 5 global-craft biome architecture .glb props exist, pass GLB magic bytes, and replace boxy [#] pillars', async () => {
  const { TERRAIN_MATERIALS } = await import('../src/game/terrain_arena_system.mjs');
  const { BIOME_ARCHITECTURE_GLB_URLS } = await import('../src/shared/three_world_scenes.mjs');
  const expectedBiomes = [
    'obsidian_courtyard',
    'amber_catacombs',
    'sunken_foundry',
    'briar_abyss',
    'astral_sanctum',
  ];
  for (const id of expectedBiomes) {
    const mat = TERRAIN_MATERIALS[id];
    assert.ok(mat, `Missing TERRAIN_MATERIALS entry for ${id}`);
    assert.notEqual(mat.pillarGlyph, '[#]', `Biome ${id} must not use boxy [#] pillar glyph`);
    assert.equal(mat.glbPropUrl, BIOME_ARCHITECTURE_GLB_URLS[id]);
    const diskPath = path.resolve(mat.glbPropUrl.replace(/^\//, ''));
    const buf = await fs.readFile(diskPath);
    assert.ok(buf.length > 2048, `Expected real .glb > 2KB at ${diskPath}, got ${buf.length}`);
    assert.equal(verifyAssetMagicBytes(buf, '.glb').ok, true, `Invalid GLB magic bytes at ${diskPath}`);
  }
});
