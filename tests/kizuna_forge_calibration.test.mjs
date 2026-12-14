import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';

import {
  createCameraForRig,
  makePartMesh
} from '../kizuna-2-handoff/scripts/lib/kizuna_3d_skeletal_engine.mjs';
import {
  DEFAULT_FORGE_RECIPES,
  buildCharacterRigFromRecipe,
  disposeRigResources
} from '../kizuna-2-handoff/scripts/lib/kizuna_modular_part_kit.mjs';
import {
  ALL_BODY_PLANS,
  DEFAULT_FORGE_ASSET_REGISTRY,
  assembleModularWeapon,
  swapWeaponSubComponent,
  ensureAnatomicalUnderlay
} from '../src/forge/asset_registry.mjs';
import {
  BODY_PLANS,
  createBodyPlanSkeleton,
  attachSkeletonMirrors,
  bindGeometryToSkeleton,
  paintVertexBoneWeights,
  validateSkinWeights,
  solveTwoBoneIK,
  attachToBoneSocket,
  measureSocketGripDistance,
  rasterizeSkinnedRigToAscii128
} from '../src/forge/rigging_skinning.mjs';
import {
  ForgeTimelinePlayer,
  DEFAULT_7_ATTACK_BOSS_CLIPS,
  sampleSocketArcTrajectory
} from '../src/forge/animation_timeline.mjs';
import {
  applyCrystalShellModifier,
  removeCrystalShellModifier,
  applyMaterialLayerSpec
} from '../src/forge/materials_vfx.mjs';
import {
  ForgeCommandHistory,
  classifyAndRouteForgeIntent,
  comparePackedAsciiFrames,
  verifyVisualDiffGate,
  verifyClipDistinctnessGate,
  runDeterministicExportPipeline
} from '../src/forge/history_intent_export.mjs';

test('Canonical AssetRegistry enforces exact ID lookup (zero filename similarity guessing) and indexes all slots & sub-components', () => {
  const summary = DEFAULT_FORGE_ASSET_REGISTRY.getSummary();
  assert.ok(summary.total > 150, `Expected > 150 canonical registered assets, got ${summary.total}`);
  assert.ok(DEFAULT_FORGE_ASSET_REGISTRY.resolveById('blade_wavy_flamberge'));
  assert.ok(DEFAULT_FORGE_ASSET_REGISTRY.resolveById('crystal_frost_glacier'));
  assert.equal(DEFAULT_FORGE_ASSET_REGISTRY.resolveById('wavy_flamberge_almost'), null);
  assert.throws(() => DEFAULT_FORGE_ASSET_REGISTRY.assertExactAssetId('fuzzy_sword_guess.glb'));
});

test('All 9 canonical body plans construct valid skeletons with real THREE.Bone & THREE.Skeleton', () => {
  for (const planId of ALL_BODY_PLANS) {
    assert.ok(BODY_PLANS[planId], `Missing BODY_PLANS[${planId}]`);
    const rig = createBodyPlanSkeleton(planId);
    assert.equal(rig.bodyPlan, planId);
    assert.ok(rig.skeleton instanceof THREE.Skeleton, `${planId} should own THREE.Skeleton`);
    assert.ok(rig.orderedThreeBones.length >= 4, `${planId} should have articulated bones`);
    assert.ok(rig.sockets.GROUND_ANCHOR, `${planId} must include GROUND_ANCHOR socket`);
    disposeRigResources(rig);
  }
});

test('Calibration Test A: Armor Removal & Anatomy Exposure renders hole-free bare shoulders on generic humanoid & Frost', () => {
  // 1. Generic armored humanoid (Ronin / Knight shoulders ON -> OFF)
  const armoredRecipe = structuredClone(DEFAULT_FORGE_RECIPES[0]);
  armoredRecipe.parts.torso = 'ronin_samurai_kimono';
  armoredRecipe.parts.shoulders = 'heavy_spiked_pauldrons';
  const rigArmored = buildCharacterRigFromRecipe(armoredRecipe);
  const cam = createCameraForRig(rigArmored.camSpec || rigArmored.archetype.camSpec);
  const frameWithArmor = rasterizeSkinnedRigToAscii128(rigArmored.rootGroup, cam, { rig: rigArmored }).packed;

  const bareRecipe = structuredClone(armoredRecipe);
  bareRecipe.parts.shoulders = 'none';
  const rigBare = buildCharacterRigFromRecipe(bareRecipe);
  const underlayRes = ensureAnatomicalUnderlay(rigBare, bareRecipe, rigBare.materials);
  assert.equal(underlayRes.applied, true);
  assert.ok(underlayRes.meshesAdded >= 4, 'Must inject bilateral bare shoulder caps, collarbones & trapezius bridge');

  const frameBare = rasterizeSkinnedRigToAscii128(rigBare.rootGroup, cam, { rig: rigBare }).packed;
  const diff = verifyVisualDiffGate(frameWithArmor, frameBare, { minChangedCells: 18, minDeltaPct: 2.0 });
  assert.equal(diff.passed, true, `Test A failed diff: ${diff.reason}`);

  // Check Frost neutral shoulders stay bare and valid when pauldrons are off
  const frostRecipe = structuredClone(DEFAULT_FORGE_RECIPES.find((r) => r.rosterSourceId === 'frost') || DEFAULT_FORGE_RECIPES[1]);
  frostRecipe.rosterSourceId = 'frost';
  frostRecipe.parts.torso = 'canon_frost_torso';
  frostRecipe.parts.shoulders = 'none';
  const rigFrost = buildCharacterRigFromRecipe(frostRecipe);
  const frostAnatomy = ensureAnatomicalUnderlay(rigFrost, frostRecipe, rigFrost.materials);
  assert.equal(frostAnatomy.applied, true);
  const frostFrame = rasterizeSkinnedRigToAscii128(rigFrost.rootGroup, cam, { rig: rigFrost }).packed;
  assert.ok(frostFrame.occupied > 250, 'Frost bare-shoulder rig must render solid torso & shoulder anatomy');

  disposeRigResources(rigArmored);
  disposeRigResources(rigBare);
  disposeRigResources(rigFrost);
});

test('Calibration Test B: Component-Level Weapon Assembly replaces ONLY blade node while keeping guard/grip/pommel intact', () => {
  const recipe = structuredClone(DEFAULT_FORGE_RECIPES[0]);
  recipe.parts.weaponR = 'custom_forged_sword';
  const rig = buildCharacterRigFromRecipe(recipe);
  const cam = createCameraForRig(rig.camSpec || rig.archetype.camSpec);
  const slotGrp = rig.bones.weapon_R.children.find((c) => c.name === 'slot_weaponR');
  assert.ok(slotGrp, 'Expected slot_weaponR on weapon_R');

  const assembled = assembleModularWeapon(slotGrp, { bladeShape: 'broad_greatsword', guardStyle: 'winged_dragon', pommelStyle: 'crystal_hex' }, rig.materials);
  const guardRefBefore = assembled.nodes.guard;
  const gripRefBefore = assembled.nodes.grip;
  const pommelRefBefore = assembled.nodes.pommel;
  const bladeRefBefore = assembled.nodes.blade;

  const beforeAscii = rasterizeSkinnedRigToAscii128(rig.rootGroup, cam, { rig }).packed;

  const swapRes = swapWeaponSubComponent(rig, 'weaponR', 'blade', 'blade_wavy_flamberge', rig.materials);
  assert.equal(swapRes.changedRole, 'blade');
  assert.equal(swapRes.nextId, 'blade_wavy_flamberge');
  assert.equal(swapRes.preservedNodes.guard, guardRefBefore, 'Guard node object must remain identical');
  assert.equal(swapRes.preservedNodes.grip, gripRefBefore, 'Grip node object must remain identical');
  assert.equal(swapRes.preservedNodes.pommel, pommelRefBefore, 'Pommel node object must remain identical');
  assert.notEqual(swapRes.replacedNode, bladeRefBefore, 'Blade node must be replaced');

  const afterAscii = rasterizeSkinnedRigToAscii128(rig.rootGroup, cam, { rig }).packed;
  const diff = verifyVisualDiffGate(beforeAscii, afterAscii, { minChangedCells: 10, minDeltaPct: 1.0 });
  assert.equal(diff.passed, true, `Test B blade swap produced insufficient visual diff: ${diff.reason}`);

  disposeRigResources(rig);
});

test('Calibration Test C: Socket Parenting, SkinnedMesh Deformation & CPU-Skinned ASCII parity with zero hand-grip drift', () => {
  const rig = createBodyPlanSkeleton('biped');
  attachSkeletonMirrors(rig);
  const cam = createCameraForRig();

  // Add a real SkinnedMesh sleeve spanning upper_arm_R -> forearm_R -> hand_R
  const armSleeveGeo = new THREE.CylinderGeometry(0.065, 0.055, 0.62, 10, 8);
  const skinnedSleeve = bindGeometryToSkeleton(
    armSleeveGeo,
    new THREE.MeshBasicMaterial({ color: '#60a5fa', side: THREE.DoubleSide }),
    rig,
    {
      name: 'SKINNED_ARM_SLEEVE_R',
      position: [-0.24, 1.15, 0.02],
      allowedBoneIndices: [
        rig.threeBoneIndexByName.upper_arm_R,
        rig.threeBoneIndexByName.forearm_R,
        rig.threeBoneIndexByName.hand_R
      ]
    }
  );
  // Test interactive weight painting + weight validation
  paintVertexBoneWeights(skinnedSleeve, 'hand_R', [0, -0.25, 0], 0.18, 0.45, 'add');
  const weightReport = validateSkinWeights(skinnedSleeve);
  assert.equal(weightReport.valid, true, `Skin weight validation failed: ${JSON.stringify(weightReport)}`);

  // Attach weapon to explicit WEAPON_SOCKET_R inside hand_R
  const swordAnchor = new THREE.Group();
  swordAnchor.name = 'SOCKETED_CALIBRATION_BLADE';
  const bladeMesh = makePartMesh(new THREE.BoxGeometry(0.06, 0.95, 0.02), {
    baseHex: '#e2e8f0',
    shadowHex: '#475569',
    hiHex: '#ffffff',
    bank: 'metal'
  }, 'CALIBRATION_BLADE_MESH', { partLayer: 'SWORD' });
  bladeMesh.position.y = 0.46;
  swordAnchor.add(bladeMesh);
  attachToBoneSocket(rig, 'WEAPON_SOCKET_R', swordAnchor);

  const player = new ForgeTimelinePlayer(rig);
  player.registerClip(DEFAULT_7_ATTACK_BOSS_CLIPS[0]);

  player.seek('attack_1_cleave_windup', 0.0);
  const driftStart = measureSocketGripDistance(rig, 'WEAPON_SOCKET_R', swordAnchor);
  assert.ok(driftStart < 1e-5, `Expected zero grip drift at t=0, got ${driftStart}`);
  const frameT0 = rasterizeSkinnedRigToAscii128(rig.rootGroup, cam, { rig }).packed;

  player.seek('attack_1_cleave_windup', 0.45);
  const driftPeak = measureSocketGripDistance(rig, 'WEAPON_SOCKET_R', swordAnchor);
  assert.ok(driftPeak < 1e-5, `Expected zero grip drift at peak windup, got ${driftPeak}`);
  const frameT1 = rasterizeSkinnedRigToAscii128(rig.rootGroup, cam, { rig }).packed;

  const skinDiff = verifyVisualDiffGate(frameT0, frameT1, { minChangedCells: 25, minDeltaPct: 5.0 });
  assert.equal(skinDiff.passed, true, `Test C skinned animation diff failed: ${skinDiff.reason}`);

  // Verify 2-bone IK solves target within tolerance & respects elbow flexion clamp
  const ikRes = solveTwoBoneIK(
    rig.bones.upper_arm_R,
    rig.bones.forearm_R,
    rig.bones.hand_R,
    new THREE.Vector3(-0.34, 1.38, 0.36),
    new THREE.Vector3(-0.40, 1.05, -0.25),
    1.0
  );
  assert.equal(ikRes.solved, true);
  assert.ok(rig.bones.forearm_R.rotation.x <= 0.051, 'Elbow must obey biomechanical flexion clamp');

  player.dispose();
  disposeRigResources(rig);
});

test('Calibration Test D: Two distinct boss attack windups produce >15% silhouette/ASCII delta', () => {
  const recipe = structuredClone(DEFAULT_FORGE_RECIPES[0]);
  const rig = buildCharacterRigFromRecipe(recipe);
  attachSkeletonMirrors(rig);
  const cam = createCameraForRig(rig.camSpec || rig.archetype.camSpec);
  const player = new ForgeTimelinePlayer(rig);

  const cleaveClip = DEFAULT_7_ATTACK_BOSS_CLIPS.find((c) => c.id === 'attack_1_cleave_windup');
  const thrustClip = DEFAULT_7_ATTACK_BOSS_CLIPS.find((c) => c.id === 'attack_2_thrust_windup');
  assert.ok(cleaveClip && thrustClip);

  player.registerClip(cleaveClip);
  player.registerClip(thrustClip);

  player.seek(cleaveClip.id, 0.45);
  const cleaveFrame = rasterizeSkinnedRigToAscii128(rig.rootGroup, cam, { rig }).packed;

  player.seek(thrustClip.id, 0.42);
  const thrustFrame = rasterizeSkinnedRigToAscii128(rig.rootGroup, cam, { rig }).packed;

  const distinctCheck = verifyClipDistinctnessGate(cleaveFrame, thrustFrame, 15.0);
  assert.equal(distinctCheck.passed, true, `Test D failed: ${distinctCheck.reason}`);

  const arc = sampleSocketArcTrajectory(rig, cleaveClip, 'WEAPON_TIP_R', 8);
  assert.equal(arc.length, 9);

  player.dispose();
  disposeRigResources(rig);
});

test('Calibration Test E: Non-destructive Physical Crystal Shell Growth expands geometry/ASCII and removes cleanly', () => {
  const recipe = structuredClone(DEFAULT_FORGE_RECIPES[0]);
  const rig = buildCharacterRigFromRecipe(recipe);
  attachSkeletonMirrors(rig);
  const cam = createCameraForRig(rig.camSpec || rig.archetype.camSpec);

  const boxBefore = new THREE.Box3().setFromObject(rig.rootGroup);
  const sizeBefore = new THREE.Vector3();
  boxBefore.getSize(sizeBefore);
  const frameBefore = rasterizeSkinnedRigToAscii128(rig.rootGroup, cam, { rig }).packed;

  const cryRes = applyCrystalShellModifier(rig, {
    targetBones: ['chest', 'upper_arm_R', 'upper_arm_L'],
    shellThickness: 0.032,
    spireLength: 0.24,
    density: 8,
    crystalHex: '#7dd3fc'
  });
  assert.equal(cryRes.applied, true);
  assert.ok(cryRes.spireCount >= 12, `Expected extruded crystal spires >= 12, got ${cryRes.spireCount}`);
  assert.ok(cryRes.shellPlateCount >= 3, 'Expected normal-offset crystal shell plates');

  const boxAfter = new THREE.Box3().setFromObject(rig.rootGroup);
  const sizeAfter = new THREE.Vector3();
  boxAfter.getSize(sizeAfter);
  assert.ok(sizeAfter.x > sizeBefore.x || sizeAfter.y > sizeBefore.y || sizeAfter.z > sizeBefore.z, 'Crystal growth must physically expand mesh bounds');

  const frameCrystal = rasterizeSkinnedRigToAscii128(rig.rootGroup, cam, { rig }).packed;
  const cryDiff = verifyVisualDiffGate(frameBefore, frameCrystal, { minChangedCells: 30, minDeltaPct: 5.0 });
  assert.equal(cryDiff.passed, true, `Test E crystal diff failed: ${cryDiff.reason}`);

  // Clean non-destructive removal restores exact pre-modifier output
  removeCrystalShellModifier(rig);
  const frameRestored = rasterizeSkinnedRigToAscii128(rig.rootGroup, cam, { rig }).packed;
  const restoreDiff = comparePackedAsciiFrames(frameBefore, frameRestored);
  assert.equal(restoreDiff.changedCells, 0, 'Removing crystal shell modifier must restore exact pre-modifier pixels');

  disposeRigResources(rig);
});

test('Calibration Test F: 11-Stage Deterministic Export produces valid GLB + 8-dir runtime pack + intent/history checks', async () => {
  const recipe = structuredClone(DEFAULT_FORGE_RECIPES[0]);
  recipe.id = 'calibration_sovereign_v5';
  recipe.name = 'Calibration Sovereign';

  // Command History & Intent Classification verification
  const history = new ForgeCommandHistory(recipe);
  const nextRecipe = structuredClone(recipe);
  nextRecipe.parts.shoulders = 'none';
  history.pushCommand('Remove Pauldrons', 'COMPONENT_SWAP', nextRecipe);
  assert.equal(history.canUndo(), true);
  const undone = history.undo();
  assert.equal(undone.parts.shoulders, recipe.parts.shoulders);
  const redone = history.redo();
  assert.equal(redone.parts.shoulders, 'none');

  const intentA = classifyAndRouteForgeIntent('Swap blade to wavy flamberge', { selectedSlot: 'weaponR' });
  assert.equal(intentA.intentClass, 'COMPONENT_SWAP');
  assert.equal(intentA.contextBound.selectedRole, 'blade');
  const intentB = classifyAndRouteForgeIntent('Apply crystal shell growth to chest', { selectedBone: 'chest' });
  assert.equal(intentB.intentClass, 'EFFECT_EDIT');
  assert.equal(intentB.operation, 'apply_crystal_shell');

  // Material 9-layer check
  const dummyMesh = makePartMesh(new THREE.BoxGeometry(0.2, 0.2, 0.2), { baseHex: '#ffffff' }, 'TEST_9L');
  applyMaterialLayerSpec(dummyMesh, {
    physical: { presetId: 'obsidian' },
    emission: { enabled: true, glowHex: '#a855f7', intensity: 1.2 }
  });
  assert.equal(dummyMesh.userData.detailPattern, 'dragon_scales');
  assert.equal(dummyMesh.userData.emissive, true);
  dummyMesh.geometry.dispose();
  dummyMesh.material.dispose();

  // Execute 11-stage export
  const result = await runDeterministicExportPipeline(recipe, {
    weaponSubOverrides: { weaponR: { blade: 'blade_wavy_flamberge' } },
    crystalShellModifier: { enabled: true, targetBones: ['chest', 'upper_arm_R'], density: 6 },
    clips: DEFAULT_7_ATTACK_BOSS_CLIPS
  });

  assert.equal(result.stageLog.length, 11, 'Must log all 11 deterministic export stages');
  assert.ok(result.stageLog.every((s) => s.ok === true));

  // Verify GLB magic bytes "glTF" (0x67 0x6C 0x54 0x46)
  assert.ok(result.glbBytes.byteLength > 1024, `Expected GLB > 1KB, got ${result.glbBytes.byteLength}`);
  const magic = String.fromCharCode(result.glbBytes[0], result.glbBytes[1], result.glbBytes[2], result.glbBytes[3]);
  assert.equal(magic, 'glTF');

  // Verify runtime pack schema & 8-dir turnaround & 7 boss clips (Creator Sandbox readiness)
  const { pack } = result;
  assert.equal(pack.schema_version, 'kizuna_modular_forge_pack_v5');
  assert.deepEqual(Object.keys(pack.directions), ['S', 'SE', 'E', 'NE', 'N', 'NW', 'W', 'SW']);
  assert.ok(Object.keys(pack.animation_clips).length >= 7, 'Runtime pack must carry all 7 boss attacks');
  assert.ok(pack.neutral_sockets.GROUND_ANCHOR && pack.neutral_sockets.WEAPON_TIP_R);
  assert.ok(pack.content_hash.startsWith('kzh_'));
});
