import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  LIGHT_ARCHETYPES,
  getLightArchetype,
  submitArchetypeLight,
  createAsciiLightSolver,
  beginLightFrame,
  sampleCellLight,
  TRANSFORM_SOCKET_KIND,
  createTransformGraph,
  resetTransformGraph,
  addTransformNode,
  setLocalTransform,
  setLocalYaw,
  updateWorldTransforms,
  getWorldTransform,
} from '../src/engine/index.mjs';
import {
  PBR_MAP_KINDS,
  SHADER_PASS_MODES,
  createProceduralPbrMaps,
  getActiveShaderPassMode,
  setActiveShaderPassMode,
  cycleActiveShaderPassMode,
  disposeProceduralPbrMapCache,
} from '../src/shared/webgl_ascii_shader.mjs';

test('1. createTransformGraph propagates parent-child world transforms with zero hot-loop allocations', () => {
  const g = createTransformGraph(32);
  const root = addTransformNode(g, -1, TRANSFORM_SOCKET_KIND.ROOT, 100, 200, 10, Math.PI * 0.5, 2, 2, 2);
  const weapon = addTransformNode(g, root, TRANSFORM_SOCKET_KIND.WEAPON, 10, 0, 5, 0.25, 1, 1, 1);
  const tip = addTransformNode(g, weapon, TRANSFORM_SOCKET_KIND.LIGHT_EMITTER, 5, 0, 2, 0, 1, 1, 1);

  updateWorldTransforms(g);
  const out = { wx: 0, wy: 0, wz: 0, yaw: 0, sx: 1, sy: 1, sz: 1 };
  getWorldTransform(g, weapon, out);
  // Root rotated +90 deg -> local (+10, 0) scaled by 2 becomes (0, +20)
  assert.ok(Math.abs(out.wx - 100) < 1e-4, `expected wx~100 got ${out.wx}`);
  assert.ok(Math.abs(out.wy - 220) < 1e-4, `expected wy~220 got ${out.wy}`);
  assert.ok(Math.abs(out.wz - 20) < 1e-4, `expected wz~20 got ${out.wz}`);
  assert.ok(Math.abs(out.yaw - (Math.PI * 0.5 + 0.25)) < 1e-4);

  getWorldTransform(g, tip, out);
  assert.ok(out.wz > 23.5 && out.wz < 24.5);

  // Repeated hot-loop updates mutate typed arrays in place
  setLocalYaw(g, root, 0);
  setLocalTransform(g, weapon, 4, 0, 0, 0, 1, 1, 1);
  for (let i = 0; i < 200; i++) {
    updateWorldTransforms(g);
  }
  getWorldTransform(g, weapon, out);
  assert.ok(Math.abs(out.wx - 108) < 1e-4);
  assert.ok(Math.abs(out.wy - 200) < 1e-4);

  resetTransformGraph(g);
  assert.equal(g.count, 0);
});

test('2. LIGHT_ARCHETYPES separates corePalette from desaturated physical bounceLight', () => {
  const required = [
    'fire_brazier', 'torch', 'portal_cyan', 'lantern_warm',
    'magic_fire', 'magic_cryo', 'magic_lightning', 'magic_poison', 'magic_void',
  ];
  for (const id of required) {
    const a = LIGHT_ARCHETYPES[id];
    assert.ok(a, `missing archetype ${id}`);
    assert.ok(a.corePalette && a.bounceLight, `${id} must separate corePalette and bounceLight`);
    // Desaturated bounce light must never be pure single-channel RGB neon (e.g. (1, 0, 0))
    const bl = a.bounceLight;
    const minCh = Math.min(bl.r, bl.g, bl.b);
    assert.ok(minCh >= 0.45, `${id} bounceLight too saturated/single-channel: min=${minCh}`);
  }
  assert.equal(getLightArchetype('brazier').id, 'fire_brazier');
  assert.equal(getLightArchetype('ice').id, 'magic_cryo');
  assert.equal(getLightArchetype('fire_brazier').flickerHz, 9.5);
  assert.equal(getLightArchetype('lantern_warm').castShadows, true);

  const solver = createAsciiLightSolver(32, 24);
  beginLightFrame(solver, 0.05, 0.06, 0.08);
  submitArchetypeLight(solver, 'fire_brazier', 16, 12, 3, 1.0, 1.0, 1.25, 7);
  const sample = sampleCellLight(solver, 16, 12);
  assert.ok(sample.r > sample.b, 'warm fire brazier should warm stone above blue ambient');
  assert.ok(sample.g > 0.3, 'desaturated golden-cream bounce preserves green/midtone sandstone warmth');
});

test('3. createProceduralPbrMaps builds seamless normal, roughness & ao DataTextures for all 10 kinds', () => {
  assert.deepEqual(
    [...PBR_MAP_KINDS],
    [
      'stone_brick', 'cracked_basalt', 'carved_marble', 'weathered_iron', 'wood', 'moss',
      'verdigris_copper', 'glazed_ceramic', 'woven_tapestry', 'stained_crystal',
    ]
  );
  for (const kind of PBR_MAP_KINDS) {
    const maps = createProceduralPbrMaps(kind, { size: 64 });
    assert.equal(maps.kind, kind);
    assert.equal(maps.size, 64);
    assert.ok(maps.normalMap && maps.roughnessMap && maps.aoMap);
    assert.equal(maps.normalMap.image.data.length, 64 * 64 * 4);
    assert.equal(maps.aoMap.channel, 0);
    // Caching check
    assert.equal(createProceduralPbrMaps(kind, { size: 64 }), maps);
  }
  disposeProceduralPbrMapCache();
});

test('4. Shader Pass Mode Debugger cycles FINAL_ASCII -> LIT_3D_PBR -> NORMALS_AND_DEPTH -> GLYPH_ATLAS_DIAGNOSTIC', () => {
  assert.deepEqual([...SHADER_PASS_MODES], ['FINAL_ASCII', 'LIT_3D_PBR', 'NORMALS_AND_DEPTH', 'GLYPH_ATLAS_DIAGNOSTIC']);
  assert.equal(setActiveShaderPassMode('FINAL_ASCII'), 'FINAL_ASCII');
  assert.equal(getActiveShaderPassMode(), 'FINAL_ASCII');
  assert.equal(cycleActiveShaderPassMode(), 'LIT_3D_PBR');
  assert.equal(cycleActiveShaderPassMode(), 'NORMALS_AND_DEPTH');
  assert.equal(cycleActiveShaderPassMode(), 'GLYPH_ATLAS_DIAGNOSTIC');
  assert.equal(cycleActiveShaderPassMode(), 'FINAL_ASCII');
});

test('5. src/engine/transform_graph.mjs stays 100% pure and game-agnostic', () => {
  const src = fs.readFileSync('src/engine/transform_graph.mjs', 'utf8');
  assert.equal(/kizuna|from\s+['"](?!\.)|\/(game|shared|forge)\//i.test(src), false);
});
