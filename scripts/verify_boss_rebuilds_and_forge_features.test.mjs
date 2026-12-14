import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createGargantua3DRig } from '../kizuna-2-handoff/models/source/stage2/stage2_worst_drift_part1_3d.mjs';
import { createDreadnought3DRig } from '../kizuna-2-handoff/models/source/stage2/stage2_worst_drift_part2_3d.mjs';
import {
  buildCharacterRigFromRecipe,
  applyForgePose,
  bakeRecipeToCanvas2DPack,
  DEFAULT_FORGE_RECIPES
} from '../kizuna-2-handoff/scripts/lib/kizuna_modular_part_kit.mjs';

test('Gargantua 3D rig is a multi-stone sentient rock formation golem with zero smiley face', () => {
  const rig = createGargantua3DRig();
  let meshCount = 0;
  let rockCount = 0;
  let smileyParts = 0;
  const paletteSet = new Set();
  rig.rootGroup.traverse((o) => {
    if (!o.isMesh) return;
    meshCount++;
    if (/ROCK|PEBBLE|SHARD|SLAB|CLUSTER|CORE/i.test(o.name)) rockCount++;
    if (/SMILE|MOUTH_CURVE/i.test(o.name)) smileyParts++;
    if (o.material?.color?.getHexString) paletteSet.add(o.material.color.getHexString());
  });
  assert.ok(meshCount >= 90, `Expected rich Gargantua mesh count >= 90, got ${meshCount}`);
  assert.ok(rockCount >= 25, `Expected >= 25 sentient rock formation meshes, got ${rockCount}`);
  assert.equal(smileyParts, 0, 'Gargantua must have zero smiley-face geometry');
  assert.ok(paletteSet.size >= 5, `Expected >= 5 distinct stone/molten colors on Gargantua, got ${paletteSet.size}`);
});

test('Dreadnought 3D rig has rich ancient-relic multi-color palette and intricate tainted beam cannon', () => {
  const rig = createDreadnought3DRig();
  let meshCount = 0;
  let cannonMeshes = 0;
  const paletteSet = new Set();
  rig.rootGroup.traverse((o) => {
    if (!o.isMesh) return;
    meshCount++;
    if (/CANNON|RAIL|HALO|CRADLE|CRYSTAL|EMITTER|VANE|CONDUIT/i.test(o.name)) cannonMeshes++;
    if (o.material?.color?.getHexString) paletteSet.add(o.material.color.getHexString());
  });
  assert.ok(meshCount >= 95, `Expected rich Dreadnought mesh count >= 95, got ${meshCount}`);
  assert.ok(cannonMeshes >= 14, `Expected intricate beam cannon >= 14 sculpted parts, got ${cannonMeshes}`);
  assert.ok(paletteSet.size >= 6, `Expected >= 6 ancient-relic + corrupted colors, got ${paletteSet.size}`);
});

test('Scarab Juggernaut and Obsidian Broodmother have anatomically grounded non-crossing legs & foldable elytra', () => {
  const scarabRecipe = DEFAULT_FORGE_RECIPES.find((p) => p.id === 'forge_scarab_juggernaut');
  const spiderRecipe = DEFAULT_FORGE_RECIPES.find((p) => p.id === 'forge_broodmother_widow');
  assert.ok(scarabRecipe && spiderRecipe, 'Scarab and Spider starter recipes must exist');

  const scarabRig = buildCharacterRigFromRecipe(scarabRecipe);
  for (let i = 1; i <= 3; i++) {
    assert.ok(scarabRig.bones[`gxCoxa${i}_L`], `Scarab missing gxCoxa${i}_L`);
    assert.ok(scarabRig.bones[`gxCoxa${i}_R`], `Scarab missing gxCoxa${i}_R`);
  }
  assert.ok(scarabRig.bones.elytra_L && scarabRig.bones.elytra_R, 'Scarab missing Left/Right dome elytra bones');
  assert.ok(scarabRig.bones.hindwing_L && scarabRig.bones.hindwing_R, 'Scarab missing foldable hindwing bones');
  applyForgePose(scarabRig, 'idle', 0);
  const idleWingScale = scarabRig.bones.hindwing_L.scale.x;
  applyForgePose(scarabRig, 'cast', 0.25);
  const castWingScale = scarabRig.bones.hindwing_L.scale.x;
  assert.ok(castWingScale > idleWingScale + 0.4, `Expected Scarab wings to unfurl on cast (${idleWingScale} -> ${castWingScale})`);

  const spiderRig = buildCharacterRigFromRecipe(spiderRecipe);
  for (let i = 1; i <= 4; i++) {
    assert.ok(spiderRig.bones[`spCoxa${i}_L`], `Spider missing spCoxa${i}_L`);
    assert.ok(spiderRig.bones[`spCoxa${i}_R`], `Spider missing spCoxa${i}_R`);
  }
  applyForgePose(spiderRig, 'idle', 0);
  assert.ok(spiderRig.bones.spCoxa1_L.rotation.y < 0, `Spider spCoxa1_L should angle forward (rot.y < 0), got ${spiderRig.bones.spCoxa1_L.rotation.y}`);
  assert.ok(spiderRig.bones.spCoxa4_L.rotation.y > 0, `Spider spCoxa4_L should angle backward (rot.y > 0), got ${spiderRig.bones.spCoxa4_L.rotation.y}`);
});

test('Interactive jointOverrides apply across poses and companion custom color wheel exports to 2D ASCII fx_profile', () => {
  const linaRecipe = DEFAULT_FORGE_RECIPES.find((p) => p.id === 'forge_lina_pyre_sovereign');
  assert.ok(linaRecipe, 'Lina starter recipe must exist');
  const recipe = structuredClone(linaRecipe);
  recipe.jointOverrides = { upper_arm_R: { rx: 0.45, ry: -0.2, rz: 0.3 } };
  recipe.partTweaks = {
    ...(recipe.partTweaks || {}),
    companions: { tintHex: '#38bdf8', accentHex: '#a855f7' }
  };

  const baseRig = buildCharacterRigFromRecipe(linaRecipe);
  const modRig = buildCharacterRigFromRecipe(recipe);
  applyForgePose(baseRig, 'idle', 0);
  applyForgePose(modRig, 'idle', 0);
  const dx = Math.abs(modRig.bones.upper_arm_R.rotation.x - baseRig.bones.upper_arm_R.rotation.x);
  assert.ok(Math.abs(dx - 0.45) < 0.01, `Expected upper_arm_R jointOverride delta ~0.45, got ${dx}`);

  const pack = bakeRecipeToCanvas2DPack(recipe);
  assert.equal(pack.fx_profile.companionTintHex, '#38bdf8', 'Companion primary color wheel hex must export to fx_profile');
  assert.equal(pack.fx_profile.companionAccentHex, '#a855f7', 'Companion accent color wheel hex must export to fx_profile');

  const rootHtml = fs.readFileSync(path.resolve('KIZUNA_CREATOR_SANDBOX.html'));
  const handoffHtml = fs.readFileSync(path.resolve('kizuna-2-handoff/KIZUNA_CREATOR_SANDBOX.html'));
  assert.ok(rootHtml.equals(handoffHtml), 'Root and handoff Sandbox HTML must be byte-identical');
});
