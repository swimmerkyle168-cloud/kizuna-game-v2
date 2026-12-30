import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  CLOTH_MATERIAL_PRESETS,
  MATERIAL_BREATHING_PROFILES,
  createSegmentedClothMesh,
  stepSegmentedClothMesh,
  stepUniversalMaterialBreathing3D,
  buildCharacterRigFromRecipe,
  applyForgePose,
  updateRigDynamicFx3D,
  DEFAULT_FORGE_RECIPES,
} from '../src/shared/kizuna_modular_part_kit.mjs';
import {
  ASCII_MATERIAL_BREATH_PROFILES,
  computeMaterialBreathModulation,
} from '../src/shared/ascii_material_shaders.mjs';
import { HERO_AVATAR_RECIPES } from '../src/shared/kizuna_avatars_mobs_items_3d.mjs';
import {
  createGrounded3dLocoState,
  stepGrounded3dLocomotion,
  buildModularCitadelColumn,
  buildModularCitadelArch,
  buildModularCitadelStairSection,
  buildModularCitadelBrazier,
  buildModularCitadelSculpture,
  buildModularCitadelNatureElement,
  buildModularCitadelPortal,
} from '../src/shared/three_world_scenes.mjs';

test('1. Multi-segment 3D cloth pins shoulder row, propagates traveling waves, enforces body clearance, and differentiates material stiffness', () => {
  const silk = createSegmentedClothMesh({ preset: 'silk_sash', cols: 6, rows: 8, bodyClearanceZ: -0.10 });
  const leather = createSegmentedClothMesh({ preset: 'heavy_leather', cols: 6, rows: 8, bodyClearanceZ: -0.10 });

  assert.ok(CLOTH_MATERIAL_PRESETS.silk_sash.stiffness < CLOTH_MATERIAL_PRESETS.heavy_leather.stiffness);

  const simS = silk.userData.clothSim;
  const origRow0 = [];
  for (let c = 0; c <= simS.cols; c++) {
    origRow0.push([simS.restX[c], simS.restY[c], simS.restZ[c]]);
  }

  // Step 45 frames of sprinting + sudden 90-degree turn + forward deceleration wind
  for (let i = 0; i < 45; i++) {
    const t = i / 60;
    const input = {
      dt: 1 / 60,
      timeSec: t,
      localVelFwd: i < 30 ? 2.4 : 0.0,
      localVelRight: i >= 20 && i < 32 ? 1.2 : 0.0,
      localAccelFwd: i === 30 ? -5.0 : (i === 1 ? 4.5 : 0.0),
      yawRate: i >= 20 && i < 30 ? 3.5 : 0.0,
      poseFlow: i < 30 ? 0.65 : 0.05,
      windX: 0.25,
      windZ: i >= 30 ? 3.5 : 0.0, // Forward-pushing gust testing body clearance!
    };
    stepSegmentedClothMesh(silk, input);
    stepSegmentedClothMesh(leather, input);
  }

  // Shoulder row (row 0) MUST remain 100% strictly pinned (zero drift!)
  const posS = silk.geometry.attributes.position.array;
  for (let c = 0; c <= simS.cols; c++) {
    const o = c * 3;
    assert.equal(posS[o], origRow0[c][0], `Row 0 col ${c} X drifted`);
    assert.equal(posS[o + 1], origRow0[c][1], `Row 0 col ${c} Y drifted`);
    assert.equal(posS[o + 2], origRow0[c][2], `Row 0 col ${c} Z drifted`);
  }

  // Body clearance guard: NO vertex in rows 1..rows may clip forward past bodyClearanceZ (-0.10)
  for (let r = 1; r <= simS.rows; r++) {
    for (let c = 0; c <= simS.cols; c++) {
      const idx = r * simS.vCols + c;
      const vz = posS[idx * 3 + 2];
      assert.ok(Number.isFinite(vz), 'Vertex Z must be finite');
      assert.ok(vz <= -0.099, `Cloth vertex clipped forward through torso at row ${r}, col ${c}: z=${vz}`);
    }
  }

  // Material stiffness difference during steady sprint: silk trails measurably more than heavy leather
  const silkRun = createSegmentedClothMesh({ preset: 'silk_sash', cols: 6, rows: 8 });
  const leatherRun = createSegmentedClothMesh({ preset: 'heavy_leather', cols: 6, rows: 8 });
  for (let i = 0; i < 40; i++) {
    const inp = { dt: 1 / 60, timeSec: i / 60, localVelFwd: 2.2, poseFlow: 0.6, windX: 0.2, windZ: -0.2 };
    stepSegmentedClothMesh(silkRun, inp);
    stepSegmentedClothMesh(leatherRun, inp);
  }
  const hemIdx = 8 * 7 + 3;
  const silkTrail = Math.abs(silkRun.geometry.attributes.position.array[hemIdx * 3 + 2] - silkRun.userData.clothSim.restZ[hemIdx]);
  const leatherTrail = Math.abs(leatherRun.geometry.attributes.position.array[hemIdx * 3 + 2] - leatherRun.userData.clothSim.restZ[hemIdx]);
  assert.ok(silkTrail > leatherTrail * 1.35, `Expected silk trail (${silkTrail.toFixed(4)}) > leather (${leatherTrail.toFixed(4)})`);

  // Mid row vs Hem row displacement differs cleanly (non-rigid bend & wave propagation)
  const midDisp = Math.abs(silkRun.userData.clothSim.rowDispZ[4]);
  const hemDisp = Math.abs(silkRun.userData.clothSim.rowDispZ[8]);
  assert.ok(hemDisp > midDisp * 1.3, `Expected hem displacement (${hemDisp.toFixed(4)}) > mid (${midDisp.toFixed(4)})`);
});

test('2. Happi (hero_sev_base) builds capeless per canon while caped Forge rigs mount segmented cloth meshes cleanly without NaN', () => {
  const recipe = HERO_AVATAR_RECIPES.find((r) => r.id === 'hero_sev_base');
  assert.ok(recipe, 'hero_sev_base recipe must exist');
  assert.equal(recipe.parts?.backProp, 'none', 'Canonical Happi (hero_sev_base) must be capeless (NO CAPE rule)');
  const rig = buildCharacterRigFromRecipe(recipe);
  assert.ok(rig?.rootGroup, 'Hero rig rootGroup must build');
  applyForgePose(rig, 'run', 0.35, { moveBlend: 0.9 });
  updateRigDynamicFx3D(rig, 1.25, { dt: 1 / 60, localVelFwd: 2.1, localVelRight: 0.3, localAccelFwd: 1.5, yawRate: 1.2, poseFlow: 0.6 });

  const capedRig = buildCharacterRigFromRecipe({
    ...recipe,
    parts: { ...recipe.parts, backProp: 'conductor_jojo_cape' },
  });
  assert.ok(Array.isArray(capedRig.dynamicFxRefs?.clothMeshes) && capedRig.dynamicFxRefs.clothMeshes.length >= 2, 'Caped modular rig must register segmented outer + lining cloth meshes');

  applyForgePose(capedRig, 'run', 0.35, { moveBlend: 0.9 });
  updateRigDynamicFx3D(capedRig, 1.25, { dt: 1 / 60, localVelFwd: 2.1, localVelRight: 0.3, localAccelFwd: 1.5, yawRate: 1.2, poseFlow: 0.6 });

  const arr = capedRig.dynamicFxRefs.clothMeshes[0].geometry.attributes.position.array;
  for (let i = 0; i < arr.length; i++) {
    assert.ok(Number.isFinite(arr[i]), `Cloth vertex component ${i} must be finite`);
  }
});

test('3. Grounded 3D locomotion guarantees zero foot skating when idle, world-distance stride sync, smooth stop & 90-degree turn banking', () => {
  const loco = createGrounded3dLocoState();

  // 1. Stationary IDLE for 30 frames -> stridePhase MUST NOT advance!
  for (let i = 0; i < 30; i++) {
    stepGrounded3dLocomotion(loco, { x: 2.0, z: 3.0, targetYaw: 0, timeSec: i / 60, requestedPose: 'idle' });
  }
  assert.equal(loco.stridePhase, 0, 'Stationary hero must never advance stridePhase (zero skating!)');
  assert.equal(loco.poseId, 'idle');
  assert.ok(loco.idleBreathPhase > 0.1, 'IDLE breathing phase must advance organically');

  // 2. Walk 3.3 meters forward along +X -> stridePhase advances strictly by dist / strideLength (~2.0 cycles)
  let x = 2.0;
  const dt = 1 / 60;
  for (let i = 30; i < 90; i++) {
    x += 3.3 / 60;
    stepGrounded3dLocomotion(loco, { x, z: 3.0, targetYaw: 0, timeSec: i * dt, requestedPose: 'run', strideLength: 1.65 });
  }
  assert.ok(Math.abs(loco.stridePhase - 2.0) < 0.08, `Expected ~2.0 stride cycles for 3.3m travel, got ${loco.stridePhase}`);
  assert.equal(loco.poseId, 'run');
  assert.ok(loco.clothInput.localVelFwd > 1.5, 'Running forward must drive positive localVelFwd into cloth');

  // 3. Sharp 90-degree turn -> generates smooth yawRate & non-zero bankRoll
  stepGrounded3dLocomotion(loco, { x, z: 3.05, targetYaw: Math.PI * 0.5, timeSec: 90 * dt, requestedPose: 'run' });
  assert.ok(Math.abs(loco.yawRate) > 1.0, '90-degree turn must produce non-zero yawRate');
  assert.ok(Math.abs(loco.bankRoll) > 0.001, '90-degree turn must induce subtle banking lean');

  // 4. Sudden stop for 45 frames -> stridePhase freezes and moveBlend settles back to idle
  const frozenStride = loco.stridePhase;
  for (let i = 91; i < 136; i++) {
    stepGrounded3dLocomotion(loco, { x, z: 3.05, targetYaw: Math.PI * 0.5, timeSec: i * dt, requestedPose: 'idle' });
  }
  assert.equal(loco.stridePhase, frozenStride, 'Stopped hero must freeze stridePhase immediately');
  assert.equal(loco.poseId, 'idle', 'Stopped hero must settle cleanly back into idle');
  assert.ok(loco.moveBlend < 0.05, `Expected moveBlend near 0 after stop, got ${loco.moveBlend}`);
});

test('4. All 7 Sculpted Gaudí-Gothic Modular Citadel Entrance components build independently with grounded geometry and weathering asymmetry', () => {
  const colIntact = buildModularCitadelColumn({ variant: 'intact' });
  const colWeathered = buildModularCitadelColumn({ variant: 'weathered' });
  const colRepaired = buildModularCitadelColumn({ variant: 'repaired' });
  const arch = buildModularCitadelArch({ voussoirCount: 13 });
  const stairs = buildModularCitadelStairSection();
  const brazier = buildModularCitadelBrazier({ seed: 2.2 });
  const sculpture = buildModularCitadelSculpture({ side: 'left', weathered: true });
  const nature = buildModularCitadelNatureElement({ seed: 1.5 });
  const portal = buildModularCitadelPortal();

  // Verify asymmetric variation across column variants (not identical clones!)
  assert.ok(colRepaired.children.length > colIntact.children.length, 'Repaired column must include forged tension straps/rivets');
  assert.ok(colWeathered.children.length > colIntact.children.length, 'Weathered column must include rubble/climbing ivy detail');
  assert.ok(colIntact.children.some((c) => c.name.startsWith('COL_VAULT_SPRINGER_')), 'Compound column must include Gaudí branching vault springer ribs');

  // Verify articulated pointed stone voussoirs, outer hood mold & keystone on arch
  const archNames = arch.children.map((c) => c.name);
  assert.ok(archNames.includes('ARCH_KEYSTONE_BLOCK'), 'Arch must include articulated keystone block');
  assert.ok(archNames.includes('ARCH_OUTER_HOOD_MOLD'), 'Arch must include sculpted outer dripstone hood mold');
  assert.ok(archNames.filter((n) => n.startsWith('ARCH_VOUSSOIR_')).length >= 12, 'Arch must include individual radial voussoir blocks');

  // Verify ground anchoring & non-empty bounding boxes across all 7 independent components
  const groups = [colIntact, arch, stairs, brazier.group, sculpture, nature, portal.group];
  for (const g of groups) {
    assert.ok(g instanceof THREE.Group, `${g?.name} must be a THREE.Group`);
    const box = new THREE.Box3().setFromObject(g);
    assert.ok(!box.isEmpty(), `${g.name} must have non-empty geometry`);
    assert.ok(Number.isFinite(box.min.y) && Number.isFinite(box.max.y), `${g.name} bounds must be finite`);
    assert.ok(box.min.y >= -0.25, `${g.name} must anchor cleanly at/above ground plane (min.y=${box.min.y})`);
  }
});

test('5. Engine-wide Universal Material Breathing drives segmented cloth, rigid non-stretching armor, wings, and emissive crystals across Bosses & NPCs', () => {
  assert.equal(MATERIAL_BREATHING_PROFILES.armor_metal.stretchAllowed, false, 'Metal armor must never rubber-stretch');
  assert.ok(MATERIAL_BREATHING_PROFILES.crystal_arcane.amp > 0.1, 'Arcane crystals must pulse luminance');

  const brineRecipe = DEFAULT_FORGE_RECIPES.find((r) => r.id === 'forge_captain_brinebeard');
  const starRecipe = DEFAULT_FORGE_RECIPES.find((r) => r.id === 'forge_starweaver_astral');
  const vespaRecipe = DEFAULT_FORGE_RECIPES.find((r) => r.id === 'forge_queen_vespa');
  assert.ok(brineRecipe && starRecipe && vespaRecipe, 'Canonical boss/NPC recipes must exist');

  const brineRig = buildCharacterRigFromRecipe(brineRecipe);
  const brineCoatRig = buildCharacterRigFromRecipe({
    ...brineRecipe,
    parts: { ...brineRecipe.parts, backProp: 'brine_admiral_cape_coat' },
  });
  const starRig = buildCharacterRigFromRecipe(starRecipe);
  const starCloakRig = buildCharacterRigFromRecipe({
    ...starRecipe,
    parts: { ...starRecipe.parts, backProp: 'starweaver_cosmic_cloak' },
  });
  const vespaRig = buildCharacterRigFromRecipe(vespaRecipe);

  assert.ok(brineRig.dynamicFxRefs?.breathCache, 'Canonical Brinebeard must initialize universal breathCache');
  assert.ok(starRig.dynamicFxRefs?.breathCache, 'Canonical Starweaver must initialize universal breathCache');
  assert.ok(brineCoatRig.dynamicFxRefs?.clothMeshes?.length >= 2, 'Modular brine_admiral_cape_coat must use live segmented cloth');
  assert.ok(starCloakRig.dynamicFxRefs?.clothMeshes?.length >= 2, 'Modular starweaver_cosmic_cloak must use live segmented cloth');
  assert.ok(vespaRig.dynamicFxRefs?.breathCache?.wingBones?.length >= 4, 'Vespa quad wings must register in universal breathCache');

  // Step breathing on all rigs and verify non-zero articulated motion + rigid armor scale=1 + finite vertices
  const shoulderScaleBefore = brineRig.bones.shoulder_L ? brineRig.bones.shoulder_L.scale.clone() : null;
  const wingY0 = vespaRig.bones.wing_UL.rotation.y;
  stepUniversalMaterialBreathing3D(brineRig, 0.85, { localVelFwd: 0.4, yawRate: 0.6 });
  updateRigDynamicFx3D(starCloakRig, 0.85, { dt: 1 / 60, localVelFwd: 1.2, yawRate: -0.8, poseFlow: 0.4 });
  stepUniversalMaterialBreathing3D(vespaRig, 0.85, { localVelFwd: 0.2, yawRate: 0.0 });

  if (shoulderScaleBefore && brineRig.bones.shoulder_L) {
    assert.equal(brineRig.bones.shoulder_L.scale.x, shoulderScaleBefore.x, 'Rigid armor shoulder must never stretch on X');
    assert.equal(brineRig.bones.shoulder_L.scale.y, shoulderScaleBefore.y, 'Rigid armor shoulder must never stretch on Y');
  }
  assert.notEqual(vespaRig.bones.wing_UL.rotation.y, wingY0, 'Wing bones must breathe rhythmically');

  // 2D ASCII material breathing modulation matches 3D material distinction (metal swayX=0 vs silk swayX!=0)
  const outMetal = {};
  const outSilk = {};
  const outCrystal = {};
  computeMaterialBreathModulation('metal', 0.83, 0, outMetal);
  computeMaterialBreathModulation('silk', 0.52, 0, outSilk);
  computeMaterialBreathModulation('crystal', 0.43, 0, outCrystal);
  assert.equal(outMetal.swayX, 0, '2D rigid metal must not sway laterally like cloth');
  assert.equal(outMetal.stretchAllowed, false);
  assert.ok(Math.abs(outSilk.swayX) > 0.5, '2D silk must sway organically');
  assert.ok(Math.abs(outCrystal.lumMul - 1.0) > 0.05, '2D crystal must pulse luminance');
  assert.ok(Object.keys(ASCII_MATERIAL_BREATH_PROFILES).length >= 9);
});
