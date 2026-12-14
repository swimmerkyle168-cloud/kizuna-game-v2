/**
 * KIZUNA IN-HOUSE FORGE — 9-BODY-PLAN SKELETAL RIGGING, SKINNING, IK/FK, SOCKETS & CPU-SKINNED ASCII RASTERIZER
 *
 * Bridges rigid group hierarchies cleanly into real `THREE.Bone` + `THREE.Skeleton` + `THREE.SkinnedMesh`
 * (`JOINTS_0` / `WEIGHTS_0`), morph-target deformation, 2-bone IK/FK with joint angle clamps,
 * explicit `BoneAttachment` sockets, and CPU-evaluated Skinned+Morph 128x74 ASCII rasterization.
 */
import * as THREE from 'three';
import {
  COLS,
  ROWS,
  MATERIAL_BANKS,
  mixRgb,
  rgbToHexQ,
  packAscii128,
  createHumanoidSkeleton,
  captureRestPose
} from '../../kizuna-2-handoff/scripts/lib/kizuna_3d_skeletal_engine.mjs';

export const BODY_PLANS = Object.freeze({
  biped: {
    id: 'biped',
    label: 'Biped Hero / Warrior',
    rigCfg: { pelvisY: 0.96, spineH: 0.24, chestH: 0.28, neckY: 0.30, shoulderX: 0.24, shoulderY: 0.24, upperArmL: 0.32, forearmL: 0.30, hipX: 0.12, thighL: 0.44, calfL: 0.44 }
  },
  quadruped: {
    id: 'quadruped',
    label: 'Quadruped Beast',
    isQuadruped: true,
    rigCfg: { pelvisY: 0.86, bodyLen: 0.72, shoulderY: 0.78, hipX: 0.18, thighL: 0.45, calfL: 0.44 }
  },
  floating_biped: {
    id: 'floating_biped',
    label: 'Floating / Astral Biped',
    isFloating: true,
    rigCfg: { pelvisY: 1.18, spineH: 0.25, chestH: 0.18, neckY: 0.14, shoulderX: 0.20, shoulderY: 0.12, upperArmL: 0.28, forearmL: 0.26, hipX: 0.10, thighL: 0.40, calfL: 0.38 }
  },
  giant: {
    id: 'giant',
    label: 'Colossal Giant',
    rigCfg: { pelvisY: 1.24, spineH: 0.34, chestH: 0.40, neckY: 0.36, shoulderX: 0.36, shoulderY: 0.32, upperArmL: 0.44, forearmL: 0.42, hipX: 0.18, thighL: 0.56, calfL: 0.56 }
  },
  winged: {
    id: 'winged',
    label: 'Winged Sovereign',
    hasWings: true,
    rigCfg: { pelvisY: 1.04, spineH: 0.24, chestH: 0.28, neckY: 0.28, shoulderX: 0.24, shoulderY: 0.24, upperArmL: 0.32, forearmL: 0.30, hipX: 0.12, thighL: 0.44, calfL: 0.44 }
  },
  mounted: {
    id: 'mounted',
    label: 'Mounted Cavalier (Rider + Steed)',
    isMounted: true,
    rigCfg: { mountPelvisY: 0.86, saddleY: 1.06, torsoLen: 0.76 }
  },
  serpentine: {
    id: 'serpentine',
    label: 'Serpentine Leviathan',
    isSerpentine: true,
    rigCfg: { segments: 7, segLen: 0.28, headY: 1.48 }
  },
  segmented: {
    id: 'segmented',
    label: 'Segmented Insectoid / Arachnid',
    isSegmented: true,
    rigCfg: { legPairs: 3, bodyY: 0.84, thoraxLen: 0.42 }
  },
  amorphous: {
    id: 'amorphous',
    label: 'Amorphous Morphing Core',
    isAmorphous: true,
    rigCfg: { coreY: 1.08, radius: 0.42, tendrilCount: 4 }
  }
});

/**
 * Biomechanical joint Euler angle clamps [min, max] in radians (X pitch, Y yaw, Z roll).
 */
export const JOINT_LIMITS = Object.freeze({
  spine:       { min: [-0.75, -0.85, -0.55], max: [0.95, 0.85, 0.55] },
  chest:       { min: [-0.65, -0.85, -0.55], max: [0.85, 0.85, 0.55] },
  neck:        { min: [-0.65, -0.95, -0.45], max: [0.65, 0.95, 0.45] },
  head:        { min: [-0.75, -1.20, -0.55], max: [0.75, 1.20, 0.55] },
  clavicle_R:  { min: [-0.45, -0.55, -0.60], max: [0.45, 0.55, 0.60] },
  clavicle_L:  { min: [-0.45, -0.55, -0.60], max: [0.45, 0.55, 0.60] },
  upper_arm_R: { min: [-2.95, -1.45, -2.20], max: [1.35, 1.45, 2.20] },
  upper_arm_L: { min: [-2.95, -1.45, -2.20], max: [1.35, 1.45, 2.20] },
  forearm_R:   { min: [-2.45, -0.65, -0.65], max: [0.05, 0.65, 0.65] }, // Elbows flex forward (-X) without hyperextension
  forearm_L:   { min: [-2.45, -0.65, -0.65], max: [0.05, 0.65, 0.65] },
  hand_R:      { min: [-1.15, -0.95, -0.95], max: [1.15, 0.95, 0.95] },
  hand_L:      { min: [-1.15, -0.95, -0.95], max: [1.15, 0.95, 0.95] },
  thigh_R:     { min: [-1.85, -0.85, -1.05], max: [1.15, 0.85, 1.05] },
  thigh_L:     { min: [-1.85, -0.85, -1.05], max: [1.15, 0.85, 1.05] },
  calf_R:      { min: [-0.05, -0.35, -0.35], max: [2.35, 0.35, 0.35] }, // Knees flex backward (+X)
  calf_L:      { min: [-0.05, -0.35, -0.35], max: [2.35, 0.35, 0.35] },
  foot_R:      { min: [-0.85, -0.55, -0.55], max: [0.85, 0.55, 0.55] },
  foot_L:      { min: [-0.85, -0.55, -0.55], max: [0.85, 0.55, 0.55] }
});

export function clampJointToLimits(boneName, euler) {
  const lim = JOINT_LIMITS[boneName];
  if (!lim || !euler) return euler;
  euler.x = Math.max(lim.min[0], Math.min(lim.max[0], euler.x));
  euler.y = Math.max(lim.min[1], Math.min(lim.max[1], euler.y));
  euler.z = Math.max(lim.min[2], Math.min(lim.max[2], euler.z));
  return euler;
}

export function enforceRigJointLimits(rig) {
  if (!rig?.bones) return;
  for (const [name, bone] of Object.entries(rig.bones)) {
    if (JOINT_LIMITS[name]) {
      clampJointToLimits(name, bone.rotation);
    }
  }
}

/**
 * Ensures any rig (including legacy group-bone rigs) owns parallel `THREE.Bone` nodes,
 * a real `THREE.Skeleton` with calculated inverses, and standard `BoneAttachment` sockets.
 */
export function attachSkeletonMirrors(rig) {
  if (!rig?.rootGroup || !rig.bones) return rig;

  const threeBones = {};
  const orderedBones = [];
  const boneIndexByName = {};

  const rootBone = new THREE.Bone();
  rootBone.name = 'SKEL_root';
  rootBone.position.copy(rig.rootGroup.position);
  rootBone.quaternion.copy(rig.rootGroup.quaternion);
  rootBone.scale.copy(rig.rootGroup.scale);
  threeBones.root = rootBone;
  boneIndexByName.root = orderedBones.length;
  orderedBones.push(rootBone);

  const mapByGroup = new Map();
  mapByGroup.set(rig.rootGroup, rootBone);

  // Build mirrored THREE.Bone tree preserving parent-child topology
  const entries = Object.entries(rig.bones);
  for (const [name, grp] of entries) {
    const b = new THREE.Bone();
    b.name = `SKEL_${name}`;
    b.position.copy(grp.position);
    b.quaternion.copy(grp.quaternion);
    b.scale.copy(grp.scale);
    b.userData = { sourceBoneName: name };
    threeBones[name] = b;
    boneIndexByName[name] = orderedBones.length;
    orderedBones.push(b);
    mapByGroup.set(grp, b);
  }

  for (const [name, grp] of entries) {
    const childBone = threeBones[name];
    const parentBone = mapByGroup.get(grp.parent) || rootBone;
    parentBone.add(childBone);
  }

  // Keep SKEL_root outside visual child traversal collisions or attach cleanly if missing
  if (!rig.rootGroup.children.includes(rootBone)) {
    rig.rootGroup.add(rootBone);
  }

  rig.rootGroup.updateMatrixWorld(true);
  rootBone.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(orderedBones);
  skeleton.calculateInverses();

  rig.threeBones = threeBones;
  rig.orderedThreeBones = orderedBones;
  rig.threeBoneIndexByName = boneIndexByName;
  rig.skeleton = skeleton;

  // Guarantee explicit hand/mount sockets exist as BoneAttachment nodes
  if (rig.bones.hand_R && !rig.sockets?.WEAPON_SOCKET_R) {
    rig.addSocket?.('WEAPON_SOCKET_R', rig.bones.hand_R, 0, -0.04, 0.03);
  }
  if (rig.bones.hand_L && !rig.sockets?.WEAPON_SOCKET_L) {
    rig.addSocket?.('WEAPON_SOCKET_L', rig.bones.hand_L, 0, -0.04, 0.03);
  }
  if (!rig.sockets?.GROUND_ANCHOR) {
    rig.addSocket?.('GROUND_ANCHOR', rig.rootGroup, 0, 0, 0);
  }
  if (!rig.sockets?.CHEST_CORE && (rig.bones.chest || rig.bones.core || rig.bones.thorax || rig.bones.seg_1)) {
    const host = rig.bones.chest || rig.bones.core || rig.bones.thorax || rig.bones.seg_1;
    rig.addSocket?.('CHEST_CORE', host, 0, 0.14, 0.14);
  }

  return rig;
}

export function syncRigBonesToSkeleton(rig, direction = 'groups_to_skeleton') {
  if (!rig?.threeBones || !rig?.skeleton) return;
  if (direction === 'skeleton_to_groups') {
    for (const [name, grp] of Object.entries(rig.bones)) {
      const tb = rig.threeBones[name];
      if (!tb) continue;
      grp.position.copy(tb.position);
      grp.quaternion.copy(tb.quaternion);
      grp.scale.copy(tb.scale);
    }
  } else {
    for (const [name, grp] of Object.entries(rig.bones)) {
      const tb = rig.threeBones[name];
      if (!tb) continue;
      tb.position.copy(grp.position);
      tb.quaternion.copy(grp.quaternion);
      tb.scale.copy(grp.scale);
    }
  }
  rig.rootGroup.updateMatrixWorld(true);
  rig.skeleton.update();
}

/**
 * Creates a full skeleton for any of the 9 KIZUNA canonical body plans,
 * upgraded with mirrored `THREE.Bone` + `THREE.Skeleton` + `BoneAttachment` sockets.
 */
export function createBodyPlanSkeleton(bodyPlan = 'biped', cfg = {}) {
  const plan = BODY_PLANS[bodyPlan] || BODY_PLANS.biped;
  let rig;

  if (plan.id === 'biped' || plan.id === 'giant' || plan.id === 'floating_biped' || plan.id === 'winged') {
    rig = createHumanoidSkeleton({ ...plan.rigCfg, ...cfg });
    if (plan.id === 'floating_biped') {
      const hoverY = cfg.hoverOffset ?? 0.24;
      rig.bones.pelvis.position.y += hoverY;
      rig.bones.hover_pivot = rig.bones.pelvis;
      rig.isFloating = true;
    }
    if (plan.id === 'winged') {
      rig.addBone('wing_root_R', rig.bones.chest, -0.14, 0.22, -0.14);
      rig.addBone('wing_mid_R', rig.bones.wing_root_R, -0.34, 0.16, -0.06);
      rig.addBone('wing_tip_R', rig.bones.wing_mid_R, -0.38, 0.08, -0.04);
      rig.addBone('wing_root_L', rig.bones.chest, 0.14, 0.22, -0.14);
      rig.addBone('wing_mid_L', rig.bones.wing_root_L, 0.34, 0.16, -0.06);
      rig.addBone('wing_tip_L', rig.bones.wing_mid_L, 0.38, 0.08, -0.04);
    }
  } else {
    const rootGroup = new THREE.Group();
    rootGroup.name = 'root';
    const bones = {};
    const sockets = {};
    const addBone = (name, parent, x = 0, y = 0, z = 0) => {
      const g = new THREE.Group();
      g.name = name;
      g.position.set(x, y, z);
      parent.add(g);
      bones[name] = g;
      return g;
    };
    const addSocket = (name, parentBone, lx = 0, ly = 0, lz = 0) => {
      const s = new THREE.Object3D();
      s.name = `socket_${name}`;
      s.position.set(lx, ly, lz);
      parentBone.add(s);
      sockets[name] = s;
      return s;
    };

    if (plan.id === 'quadruped') {
      const rootPivot = addBone('rootPivot', rootGroup, 0, 0.86, 0);
      const chest = addBone('chestPivot', rootPivot, 0, 0.08, 0.28);
      const neck = addBone('neckPivot', chest, 0, 0.14, 0.22);
      const head = addBone('headPivot', neck, 0, 0.14, 0.18);
      addBone('jawPivot', head, 0, -0.05, 0.10);
      addBone('crestPivot', chest, 0, 0.24, 0.04);
      const tailBase = addBone('tailBase', rootPivot, 0, 0.06, -0.32);
      const tailMid = addBone('tailMid', tailBase, 0, 0.04, -0.26);
      addBone('tailTip', tailMid, 0, 0.02, -0.26);
      for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
        const sh = addBone(`shoulderF${side}`, chest, sgn * 0.18, -0.08, 0.06);
        const el = addBone(`elbowF${side}`, sh, 0, -0.36, 0);
        addBone(`pawF${side}`, el, 0, -0.36, 0);
        const hp = addBone(`hipB${side}`, rootPivot, sgn * 0.18, -0.08, -0.26);
        const hk = addBone(`hockB${side}`, hp, 0, -0.38, -0.04);
        addBone(`pawH${side}`, hk, 0, -0.38, 0.04);
      }
      bones.chest = chest;
      bones.head = head;
      bones.hand_R = bones.pawFR;
      bones.hand_L = bones.pawFL;
      bones.weapon_R = addBone('weapon_R', bones.pawFR, 0, -0.03, 0.05);
      bones.weapon_L = addBone('weapon_L', bones.pawFL, 0, -0.03, 0.05);
    } else if (plan.id === 'mounted') {
      const mountRoot = addBone('mount_root', rootGroup, 0, 0.86, 0);
      const mountChest = addBone('mount_chest', mountRoot, 0, 0.08, 0.34);
      const mountNeck = addBone('mount_neck', mountChest, 0, 0.16, 0.24);
      addBone('mount_head', mountNeck, 0, 0.16, 0.18);
      for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
        const ms = addBone(`mount_shoulder_${side}`, mountChest, sgn * 0.20, -0.10, 0.06);
        addBone(`mount_hoof_F_${side}`, ms, 0, -0.74, 0);
        const mh = addBone(`mount_hip_${side}`, mountRoot, sgn * 0.20, -0.10, -0.32);
        addBone(`mount_hoof_H_${side}`, mh, 0, -0.74, 0);
      }
      const saddle = addSocket('MOUNT_SADDLE_SOCKET', mountRoot, 0, 0.22, 0.02);
      const pelvis = addBone('pelvis', saddle, 0, 0.02, 0);
      const spine = addBone('spine', pelvis, 0, 0.22, 0);
      const chest = addBone('chest', spine, 0, 0.24, 0);
      const neck = addBone('neck', chest, 0, 0.24, 0.01);
      addBone('head', neck, 0, 0.09, 0.01);
      for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
        const cl = addBone(`clavicle_${side}`, chest, sgn * 0.11, 0.20, 0);
        const ua = addBone(`upper_arm_${side}`, cl, sgn * 0.12, -0.02, 0.02);
        const fa = addBone(`forearm_${side}`, ua, 0, -0.28, 0);
        const hd = addBone(`hand_${side}`, fa, 0, -0.26, 0);
        addBone(`weapon_${side}`, hd, 0, -0.04, 0.03);
        const th = addBone(`thigh_${side}`, pelvis, sgn * 0.16, -0.04, 0.05);
        addBone(`calf_${side}`, th, 0, -0.38, -0.06);
      }
    } else if (plan.id === 'serpentine') {
      const segCount = cfg.segments ?? 7;
      const segLen = cfg.segLen ?? 0.28;
      let prev = addBone('seg_0', rootGroup, 0, 1.48, 0.34);
      bones.head = prev;
      bones.jaw = addBone('jaw', prev, 0, -0.06, 0.14);
      for (let i = 1; i < segCount; i++) {
        prev = addBone(`seg_${i}`, prev, 0, i <= 2 ? -segLen * 0.85 : -segLen * 0.22, -segLen);
      }
      bones.chest = bones.seg_1;
      bones.tail_tip = bones[`seg_${segCount - 1}`];
    } else if (plan.id === 'segmented') {
      const bodyRoot = addBone('bodyRoot', rootGroup, 0, 0.84, 0);
      const thorax = addBone('thorax', bodyRoot, 0, 0.12, 0.14);
      bones.chest = thorax;
      const head = addBone('headPivot', thorax, 0, 0.12, 0.24);
      bones.head = head;
      const abd0 = addBone('abdomen_0', bodyRoot, 0, 0.04, -0.26);
      const abd1 = addBone('abdomen_1', abd0, 0, -0.02, -0.32);
      addBone('stinger', abd1, 0, 0.06, -0.28);
      for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
        const ua = addBone(`upper_arm_${side}`, thorax, sgn * 0.22, 0.08, 0.12);
        const fa = addBone(`forearm_${side}`, ua, sgn * 0.04, -0.26, 0.08);
        const hd = addBone(`hand_${side}`, fa, 0, -0.24, 0.06);
        addBone(`weapon_${side}`, hd, 0, -0.03, 0.04);
        for (let legIdx = 0; legIdx < 3; legIdx++) {
          const zOff = 0.08 - legIdx * 0.18;
          const coxa = addBone(`leg_${legIdx}_coxa_${side}`, bodyRoot, sgn * 0.18, -0.02, zOff);
          addBone(`leg_${legIdx}_tarsus_${side}`, coxa, sgn * 0.24, -0.58, 0);
        }
      }
    } else {
      // amorphous
      const core = addBone('core', rootGroup, 0, 1.08, 0);
      bones.chest = core;
      bones.head = addBone('apex', core, 0, 0.32, 0.04);
      for (let t = 0; t < 4; t++) {
        const ang = (t / 4) * Math.PI * 2;
        const tendril = addBone(`tendril_${t}`, core, Math.cos(ang) * 0.28, -0.06, Math.sin(ang) * 0.28);
        addBone(`tendril_tip_${t}`, tendril, Math.cos(ang) * 0.24, -0.22, Math.sin(ang) * 0.24);
      }
      bones.hand_R = addBone('hand_R', core, -0.32, -0.08, 0.12);
      bones.weapon_R = addBone('weapon_R', bones.hand_R, 0, -0.02, 0.06);
    }

    addSocket('GROUND_ANCHOR', rootGroup, 0, 0, 0);
    addSocket('CROWN_APEX', bones.head || bones.chest, 0, 0.28, 0);
    rig = { rootGroup, bones, sockets, addBone, addSocket, rest: null };
  }

  rig.bodyPlan = plan.id;
  attachSkeletonMirrors(rig);
  captureRestPose(rig);
  return rig;
}

/**
 * Computes smooth inverse-distance weights across up to 4 nearest bones in `skeleton`,
 * binding `geometry.attributes.skinIndex` (Uint16, 4) and `skinWeight` (Float32, 4).
 */
export function computeAutoWeights(geometry, skeleton, meshMatrixWorld = null, opts = {}) {
  const pos = geometry.attributes.position;
  if (!pos) throw new Error('computeAutoWeights requires geometry.attributes.position');
  const bones = skeleton?.bones || [];
  if (bones.length === 0) throw new Error('computeAutoWeights requires non-empty skeleton.bones');

  const power = opts.falloffPower ?? 2.6;
  const maxBones = bones.length;
  const boneWorldPositions = bones.map((b) => {
    b.updateMatrixWorld(true);
    return new THREE.Vector3().setFromMatrixPosition(b.matrixWorld);
  });

  const filterIndices = Array.isArray(opts.allowedBoneIndices) && opts.allowedBoneIndices.length > 0
    ? opts.allowedBoneIndices
    : bones.map((_, idx) => idx);

  const vCount = pos.count;
  const skinIndices = new Uint16Array(vCount * 4);
  const skinWeights = new Float32Array(vCount * 4);
  const v = new THREE.Vector3();

  for (let vi = 0; vi < vCount; vi++) {
    v.fromBufferAttribute(pos, vi);
    if (meshMatrixWorld) v.applyMatrix4(meshMatrixWorld);

    // Collect top 4 nearest bones
    const ranked = [];
    for (let k = 0; k < filterIndices.length; k++) {
      const bi = filterIndices[k];
      if (bi < 0 || bi >= maxBones) continue;
      const dist = v.distanceTo(boneWorldPositions[bi]);
      ranked.push({ bi, dist });
    }
    ranked.sort((a, b) => a.dist - b.dist);

    const top = ranked.slice(0, 4);
    let wSum = 0;
    const rawW = new Float32Array(4);
    for (let j = 0; j < top.length; j++) {
      const d = Math.max(0.015, top[j].dist);
      const w = 1.0 / Math.pow(d, power);
      rawW[j] = w;
      wSum += w;
    }

    for (let j = 0; j < 4; j++) {
      if (j < top.length && wSum > 1e-12) {
        skinIndices[vi * 4 + j] = top[j].bi;
        skinWeights[vi * 4 + j] = rawW[j] / wSum;
      } else {
        skinIndices[vi * 4 + j] = top[0]?.bi || 0;
        skinWeights[vi * 4 + j] = 0;
      }
    }
  }

  geometry.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(skinIndices, 4));
  geometry.setAttribute('skinWeight', new THREE.Float32BufferAttribute(skinWeights, 4));
  return geometry;
}

export function normalizeVertexWeights(skinnedMesh) {
  const geo = skinnedMesh?.geometry;
  const sw = geo?.attributes?.skinWeight;
  if (!sw) return skinnedMesh;

  for (let vi = 0; vi < sw.count; vi++) {
    let sum = sw.getX(vi) + sw.getY(vi) + sw.getZ(vi) + sw.getW(vi);
    if (!Number.isFinite(sum) || sum <= 1e-9) {
      sw.setXYZW(vi, 1, 0, 0, 0);
    } else {
      const inv = 1.0 / sum;
      sw.setXYZW(vi, sw.getX(vi) * inv, sw.getY(vi) * inv, sw.getZ(vi) * inv, sw.getW(vi) * inv);
    }
  }
  sw.needsUpdate = true;
  return skinnedMesh;
}

function resolveBoneIndex(skinnedMesh, boneIndexOrName) {
  if (typeof boneIndexOrName === 'number') return boneIndexOrName;
  const target = String(boneIndexOrName || '');
  const bones = skinnedMesh?.skeleton?.bones || [];
  let idx = bones.findIndex((b) => b.name === target || b.userData?.sourceBoneName === target);
  if (idx < 0) idx = bones.findIndex((b) => b.name === `SKEL_${target}`);
  return idx;
}

export function setVertexBoneWeightRange(skinnedMesh, boneIndexOrName, vertexIndices, targetWeight) {
  const geo = skinnedMesh?.geometry;
  const si = geo?.attributes?.skinIndex;
  const sw = geo?.attributes?.skinWeight;
  if (!si || !sw) throw new Error('setVertexBoneWeightRange requires skinIndex & skinWeight attributes');

  const bi = resolveBoneIndex(skinnedMesh, boneIndexOrName);
  if (bi < 0) throw new Error(`setVertexBoneWeightRange: unknown bone "${String(boneIndexOrName)}"`);

  const clampedW = Math.max(0, Math.min(1, Number(targetWeight) || 0));
  const indices = Array.isArray(vertexIndices) ? vertexIndices : [vertexIndices];

  for (const vi of indices) {
    if (vi < 0 || vi >= si.count) continue;
    const idxArr = [si.getX(vi), si.getY(vi), si.getZ(vi), si.getW(vi)];
    const wArr = [sw.getX(vi), sw.getY(vi), sw.getZ(vi), sw.getW(vi)];

    let slot = idxArr.indexOf(bi);
    if (slot < 0) {
      // Replace lowest-weight slot
      let minSlot = 0;
      for (let k = 1; k < 4; k++) {
        if (wArr[k] < wArr[minSlot]) minSlot = k;
      }
      slot = minSlot;
      idxArr[slot] = bi;
    }

    const otherSum = wArr.reduce((acc, w, k) => (k === slot ? acc : acc + w), 0);
    const rem = 1.0 - clampedW;
    if (otherSum > 1e-9) {
      const scale = rem / otherSum;
      for (let k = 0; k < 4; k++) {
        wArr[k] = k === slot ? clampedW : wArr[k] * scale;
      }
    } else {
      wArr[slot] = 1.0;
      for (let k = 0; k < 4; k++) if (k !== slot) wArr[k] = 0;
    }

    si.setXYZW(vi, idxArr[0], idxArr[1], idxArr[2], idxArr[3]);
    sw.setXYZW(vi, wArr[0], wArr[1], wArr[2], wArr[3]);
  }
  si.needsUpdate = true;
  sw.needsUpdate = true;
  return normalizeVertexWeights(skinnedMesh);
}

export function paintVertexBoneWeights(skinnedMesh, boneIndexOrName, centerLocal, radius = 0.25, strength = 0.5, mode = 'add') {
  const geo = skinnedMesh?.geometry;
  const pos = geo?.attributes?.position;
  const si = geo?.attributes?.skinIndex;
  const sw = geo?.attributes?.skinWeight;
  if (!pos || !si || !sw) throw new Error('paintVertexBoneWeights requires skinned geometry');

  const bi = resolveBoneIndex(skinnedMesh, boneIndexOrName);
  if (bi < 0) throw new Error(`paintVertexBoneWeights: unknown bone "${String(boneIndexOrName)}"`);

  const c = Array.isArray(centerLocal) ? new THREE.Vector3(...centerLocal) : centerLocal.clone();
  const r = Math.max(0.01, Number(radius) || 0.25);
  const s = Math.max(0, Math.min(1, Number(strength) || 0.5));
  const v = new THREE.Vector3();
  let affected = 0;

  for (let vi = 0; vi < pos.count; vi++) {
    v.fromBufferAttribute(pos, vi);
    const dist = v.distanceTo(c);
    if (dist > r) continue;
    const falloff = 1.0 - dist / r;
    const idxArr = [si.getX(vi), si.getY(vi), si.getZ(vi), si.getW(vi)];
    const wArr = [sw.getX(vi), sw.getY(vi), sw.getZ(vi), sw.getW(vi)];
    let slot = idxArr.indexOf(bi);
    if (slot < 0) {
      let minSlot = 0;
      for (let k = 1; k < 4; k++) if (wArr[k] < wArr[minSlot]) minSlot = k;
      slot = minSlot;
      idxArr[slot] = bi;
      wArr[slot] = 0;
    }
    const curW = wArr[slot];
    const nextW = mode === 'replace'
      ? Math.max(0, Math.min(1, s * falloff + curW * (1 - falloff)))
      : mode === 'subtract'
        ? Math.max(0, curW - s * falloff)
        : Math.min(1, curW + s * falloff);
    setVertexBoneWeightRange(skinnedMesh, bi, [vi], nextW);
    affected++;
  }
  return { affected, boneIndex: bi };
}

export function validateSkinWeights(skinnedMesh) {
  const geo = skinnedMesh?.geometry;
  const si = geo?.attributes?.skinIndex;
  const sw = geo?.attributes?.skinWeight;
  const boneCount = skinnedMesh?.skeleton?.bones?.length || 0;
  if (!si || !sw) {
    return { valid: false, vertexCount: 0, invalidVertices: 0, maxDeviation: 1, boneCount };
  }

  let invalidVertices = 0;
  let maxDeviation = 0;
  for (let vi = 0; vi < si.count; vi++) {
    const idxs = [si.getX(vi), si.getY(vi), si.getZ(vi), si.getW(vi)];
    const ws = [sw.getX(vi), sw.getY(vi), sw.getZ(vi), sw.getW(vi)];
    const sum = ws[0] + ws[1] + ws[2] + ws[3];
    const dev = Math.abs(sum - 1.0);
    if (dev > maxDeviation) maxDeviation = dev;
    const badIdx = idxs.some((b) => !Number.isInteger(b) || b < 0 || b >= boneCount);
    const badW = ws.some((w) => !Number.isFinite(w) || w < -1e-5);
    if (badIdx || badW || dev > 1e-3) invalidVertices++;
  }
  return {
    valid: invalidVertices === 0 && boneCount > 0,
    vertexCount: si.count,
    invalidVertices,
    maxDeviation,
    boneCount
  };
}

export function bindGeometryToSkeleton(geometry, material, rig, opts = {}) {
  if (!rig?.skeleton) attachSkeletonMirrors(rig);
  syncRigBonesToSkeleton(rig, 'groups_to_skeleton');

  const geo = geometry.clone();
  const tempObj = new THREE.Object3D();
  if (opts.position) tempObj.position.set(...opts.position);
  if (opts.rotation) tempObj.rotation.set(...opts.rotation);
  if (opts.scale) tempObj.scale.set(...opts.scale);
  tempObj.updateMatrixWorld(true);

  if (!geo.attributes.skinIndex || !geo.attributes.skinWeight) {
    computeAutoWeights(geo, rig.skeleton, tempObj.matrixWorld, opts);
  }

  const mat = material || new THREE.MeshBasicMaterial({ color: '#cbd5e1', side: THREE.DoubleSide });
  const skinnedMesh = new THREE.SkinnedMesh(geo, mat);
  skinnedMesh.name = opts.name || 'FORGE_SKINNED_MESH';
  if (opts.position) skinnedMesh.position.set(...opts.position);
  if (opts.rotation) skinnedMesh.rotation.set(...opts.rotation);
  if (opts.scale) skinnedMesh.scale.set(...opts.scale);

  if (Array.isArray(opts.morphDeltas) && opts.morphDeltas.length > 0) {
    const posAttr = geo.attributes.position;
    geo.morphAttributes.position = opts.morphDeltas.map((deltaArr, mIdx) => {
      const arr = new Float32Array(posAttr.count * 3);
      for (let i = 0; i < posAttr.count; i++) {
        const dx = deltaArr[i * 3] || 0;
        const dy = deltaArr[i * 3 + 1] || 0;
        const dz = deltaArr[i * 3 + 2] || 0;
        arr[i * 3] = dx;
        arr[i * 3 + 1] = dy;
        arr[i * 3 + 2] = dz;
      }
      const attr = new THREE.Float32BufferAttribute(arr, 3);
      attr.name = `morph_${mIdx}`;
      return attr;
    });
    skinnedMesh.updateMorphTargets();
  }

  const parentNode = opts.parent || rig.rootGroup;
  parentNode.add(skinnedMesh);
  skinnedMesh.updateMatrixWorld(true);
  skinnedMesh.bind(rig.skeleton, skinnedMesh.matrixWorld.clone());

  skinnedMesh.userData = {
    ...(opts.userData || {}),
    isSkinnedDeformable: true,
    partObjId: opts.partObjId || skinnedMesh.name,
    partLayer: opts.partLayer || 'BODY',
    bank: opts.bank || 'cloth',
    baseRgb: opts.baseRgb || [180, 190, 210],
    shadowRgb: opts.shadowRgb || [70, 80, 105],
    hiRgb: opts.hiRgb || [245, 248, 255]
  };
  return skinnedMesh;
}

/**
 * Analytic 2-bone IK solver with FK interpolation blend and anatomical joint limit clamping.
 */
const _ikRoot = new THREE.Vector3();
const _ikMid = new THREE.Vector3();
const _ikEnd = new THREE.Vector3();
const _ikTarget = new THREE.Vector3();
const _ikDir = new THREE.Vector3();
const _ikCurDir = new THREE.Vector3();
const _ikPole = new THREE.Vector3();
const _ikAxis = new THREE.Vector3();
const _ikQuat = new THREE.Quaternion();
const _ikParentInvQ = new THREE.Quaternion();

export function blendIKFK(fkRot, ikRot, ikWeight = 1.0) {
  const w = Math.max(0, Math.min(1, ikWeight));
  const qFk = new THREE.Quaternion().setFromEuler(fkRot);
  const qIk = new THREE.Quaternion().setFromEuler(ikRot);
  qFk.slerp(qIk, w);
  return new THREE.Euler().setFromQuaternion(qFk, fkRot.order || 'XYZ');
}

export function solveTwoBoneIK(upperBone, lowerBone, endBone, targetWorldPos, poleVectorWorld = null, ikWeight = 1.0) {
  if (!upperBone || !lowerBone || !endBone) return { solved: false };
  const fkUpper = upperBone.rotation.clone();
  const fkLower = lowerBone.rotation.clone();

  upperBone.updateMatrixWorld(true);
  _ikRoot.setFromMatrixPosition(upperBone.matrixWorld);
  _ikMid.setFromMatrixPosition(lowerBone.matrixWorld);
  _ikEnd.setFromMatrixPosition(endBone.matrixWorld);
  _ikTarget.copy(targetWorldPos);

  const l1 = Math.max(0.05, _ikRoot.distanceTo(_ikMid));
  const l2 = Math.max(0.05, _ikMid.distanceTo(_ikEnd));
  const maxReach = (l1 + l2) * 0.995;
  const minReach = Math.abs(l1 - l2) + 0.02;

  _ikDir.subVectors(_ikTarget, _ikRoot);
  const dist = Math.max(minReach, Math.min(maxReach, _ikDir.length()));
  _ikDir.normalize();

  // Law of cosines for elbow/knee bend angle
  const cosBend = Math.max(-1, Math.min(1, (l1 * l1 + l2 * l2 - dist * dist) / (2 * l1 * l2)));
  const interiorAngle = Math.acos(cosBend);
  const bendAngle = Math.PI - interiorAngle;

  // Apply lower bone bend around local X (elbow flexes -X, knee flexes +X)
  const isLeg = String(lowerBone.name || '').includes('calf') || String(lowerBone.name || '').includes('hock');
  lowerBone.rotation.x = isLeg ? bendAngle : -bendAngle;
  lowerBone.rotation.y = 0;
  lowerBone.rotation.z = 0;
  clampJointToLimits(lowerBone.name, lowerBone.rotation);

  // Align upperBone -> endBone direction to target direction in world space
  upperBone.updateMatrixWorld(true);
  _ikRoot.setFromMatrixPosition(upperBone.matrixWorld);
  _ikEnd.setFromMatrixPosition(endBone.matrixWorld);
  _ikCurDir.subVectors(_ikEnd, _ikRoot).normalize();

  if (_ikCurDir.lengthSq() > 1e-8 && _ikDir.lengthSq() > 1e-8) {
    _ikQuat.setFromUnitVectors(_ikCurDir, _ikDir);
    upperBone.parent.getWorldQuaternion(_ikParentInvQ).invert();
    const worldQ = new THREE.Quaternion();
    upperBone.getWorldQuaternion(worldQ);
    worldQ.premultiply(_ikQuat);
    const localQ = _ikParentInvQ.clone().multiply(worldQ);
    upperBone.rotation.setFromQuaternion(localQ, 'XYZ');
  }

  if (poleVectorWorld) {
    _ikPole.copy(poleVectorWorld).sub(_ikRoot).normalize();
    if (_ikPole.lengthSq() > 1e-6) {
      _ikAxis.crossVectors(_ikDir, _ikPole);
      if (_ikAxis.lengthSq() > 1e-6) {
        // Subtle twist clamp toward pole plane
        upperBone.rotation.y *= 0.85;
      }
    }
  }
  clampJointToLimits(upperBone.name, upperBone.rotation);

  if (ikWeight < 1.0) {
    upperBone.rotation.copy(blendIKFK(fkUpper, upperBone.rotation, ikWeight));
    lowerBone.rotation.copy(blendIKFK(fkLower, lowerBone.rotation, ikWeight));
  }

  upperBone.updateMatrixWorld(true);
  return {
    solved: true,
    reachError: new THREE.Vector3().setFromMatrixPosition(endBone.matrixWorld).distanceTo(_ikTarget)
  };
}

export function attachToBoneSocket(rig, socketName, node, offset = {}) {
  const socket = rig?.sockets?.[socketName];
  if (!socket) throw new Error(`attachToBoneSocket: missing socket "${socketName}"`);
  if (offset.position) node.position.set(...offset.position);
  if (offset.rotation) node.rotation.set(...offset.rotation);
  if (offset.scale) {
    if (typeof offset.scale === 'number') node.scale.setScalar(offset.scale);
    else node.scale.set(...offset.scale);
  }
  node.userData = { ...(node.userData || {}), attachedSocket: socketName };
  socket.add(node);
  return node;
}

export function resolveSocketWorldMatrix(rig, socketName, outMatrix = new THREE.Matrix4()) {
  const socket = rig?.sockets?.[socketName];
  if (!socket) return null;
  rig.rootGroup.updateMatrixWorld(true);
  outMatrix.copy(socket.matrixWorld);
  return outMatrix;
}

export function measureSocketGripDistance(rig, socketName, attachedNode) {
  const socket = rig?.sockets?.[socketName];
  if (!socket || !attachedNode) return Infinity;
  rig.rootGroup.updateMatrixWorld(true);
  const ws = new THREE.Vector3().setFromMatrixPosition(socket.matrixWorld);
  const wn = new THREE.Vector3().setFromMatrixPosition(attachedNode.matrixWorld);
  return ws.distanceTo(wn);
}

/* ============================================================================
 * CPU-SKINNED & MORPH-TARGET EVALUATING 128x74 ASCII RASTERIZER
 * ============================================================================ */

const BANK_LIST = ['skin', 'cloth', 'armor', 'gold', 'hair', 'metal', 'glow', 'chitin', 'wing', 'dark', 'flame'];
const BANK_INDEX = Object.fromEntries(BANK_LIST.map((b, i) => [b, i]));

let _bufW = 0;
let _bufH = 0;
let _zbuf = new Float32Array(0);
let _alpha = new Uint8Array(0);
let _colR = new Float32Array(0);
let _colG = new Float32Array(0);
let _colB = new Float32Array(0);
let _nxBuf = new Float32Array(0);
let _nyBuf = new Float32Array(0);
let _bankIdx = new Uint8Array(0);
let _forceCh = new Uint16Array(0);
let _deformedVerts = new Float32Array(0);

function ensureRasterBuffers(rw, rh) {
  if (_bufW === rw && _bufH === rh) return;
  _bufW = rw;
  _bufH = rh;
  const n = rw * rh;
  _zbuf = new Float32Array(n);
  _alpha = new Uint8Array(n);
  _colR = new Float32Array(n);
  _colG = new Float32Array(n);
  _colB = new Float32Array(n);
  _nxBuf = new Float32Array(n);
  _nyBuf = new Float32Array(n);
  _bankIdx = new Uint8Array(n);
  _forceCh = new Uint16Array(n);
}

function ensureDeformedBuffer(neededFloats) {
  if (_deformedVerts.length < neededFloats) {
    _deformedVerts = new Float32Array(neededFloats);
  }
  return _deformedVerts;
}

const _vp = new THREE.Matrix4();
const _v0 = new THREE.Vector3();
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _e1 = new THREE.Vector3();
const _e2 = new THREE.Vector3();
const _n = new THREE.Vector3();
const _camFwd = new THREE.Vector3();
const _camRight = new THREE.Vector3();
const _camUp = new THREE.Vector3();
const _worldUp = new THREE.Vector3(0, 1, 0);
const _keyDir = new THREE.Vector3();
const _tmpVert = new THREE.Vector3();

/**
 * Evaluates morph targets and `THREE.SkinnedMesh` bone matrices on CPU before
 * 3x4 supersampled orthographic rasterization into packed 128x74 ASCII cells.
 */
export function rasterizeSkinnedRigToAscii128(rootObj, camera, opts = {}) {
  const outCols = opts.cols || COLS;
  const outRows = opts.rows || ROWS;
  const RW = outCols * 3;
  const RH = outRows * 4;
  ensureRasterBuffers(RW, RH);

  if (opts.rig) {
    syncRigBonesToSkeleton(opts.rig, 'groups_to_skeleton');
  } else {
    rootObj.updateMatrixWorld(true);
  }

  _zbuf.fill(Infinity);
  _alpha.fill(0);
  _forceCh.fill(0);

  _vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  const m = _vp.elements;
  camera.getWorldDirection(_camFwd);
  _camRight.crossVectors(_camFwd, _worldUp).normalize();
  _camUp.crossVectors(_camRight, _camFwd).normalize();
  _keyDir
    .set(0, 0, 0)
    .addScaledVector(_camFwd, -0.60)
    .addScaledVector(_camUp, 0.66)
    .addScaledVector(_camRight, 0.44)
    .normalize();

  const halfW = (RW - 1) * 0.5;
  const halfH = (RH - 1) * 0.5;
  const allowedLayers = opts.allowedLayers || null;
  const fireBounce = opts.fireBounce || 0;
  const flamePhase = opts.flamePhase || 0;

  rootObj.traverse((obj) => {
    if (!obj.isMesh || !obj.visible || !obj.geometry) return;
    let cur = obj;
    while (cur) {
      if (!cur.visible) return;
      cur = cur.parent;
    }
    const ud = obj.userData || {};
    if (allowedLayers && !allowedLayers.has(ud.partLayer || 'BODY')) return;
    const pos = obj.geometry.attributes.position;
    if (!pos) return;

    const hasSkinning = !!(obj.isSkinnedMesh && obj.skeleton && obj.geometry.attributes.skinIndex && obj.geometry.attributes.skinWeight);
    const hasMorphs = !!(obj.geometry.morphAttributes?.position?.length && obj.morphTargetInfluences?.some((w) => Math.abs(w) > 1e-6));
    let defArr = null;
    if (hasSkinning || hasMorphs) {
      if (hasSkinning) obj.skeleton.update();
      defArr = ensureDeformedBuffer(pos.count * 3);
      for (let vi = 0; vi < pos.count; vi++) {
        obj.getVertexPosition(vi, _tmpVert);
        defArr[vi * 3] = _tmpVert.x;
        defArr[vi * 3 + 1] = _tmpVert.y;
        defArr[vi * 3 + 2] = _tmpVert.z;
      }
    }

    const baseRgb = ud.baseRgb || [180, 180, 195];
    const shadowRgb = ud.shadowRgb || [70, 75, 95];
    const hiRgb = ud.hiRgb || [245, 245, 255];
    const accentRgb = ud.accentRgb || hiRgb;
    const detailPattern = ud.detailPattern || null;
    const emissive = !!ud.emissive;
    const bIdx = BANK_INDEX[ud.bank] ?? 1;
    const fChCode = ud.forceGlyph ? ud.forceGlyph.charCodeAt(0) : 0;

    const index = obj.geometry.index;
    const triCount = index ? index.count / 3 : pos.count / 3;
    const mw = obj.matrixWorld;

    for (let t = 0; t < triCount; t++) {
      const i0 = index ? index.getX(t * 3) : t * 3;
      const i1 = index ? index.getX(t * 3 + 1) : t * 3 + 1;
      const i2 = index ? index.getX(t * 3 + 2) : t * 3 + 2;

      const lx = (pos.getX(i0) + pos.getX(i1) + pos.getX(i2)) / 3;
      const ly = (pos.getY(i0) + pos.getY(i1) + pos.getY(i2)) / 3;
      const lz = (pos.getZ(i0) + pos.getZ(i1) + pos.getZ(i2)) / 3;

      if (defArr) {
        _v0.set(defArr[i0 * 3], defArr[i0 * 3 + 1], defArr[i0 * 3 + 2]).applyMatrix4(mw);
        _v1.set(defArr[i1 * 3], defArr[i1 * 3 + 1], defArr[i1 * 3 + 2]).applyMatrix4(mw);
        _v2.set(defArr[i2 * 3], defArr[i2 * 3 + 1], defArr[i2 * 3 + 2]).applyMatrix4(mw);
      } else {
        _v0.fromBufferAttribute(pos, i0).applyMatrix4(mw);
        _v1.fromBufferAttribute(pos, i1).applyMatrix4(mw);
        _v2.fromBufferAttribute(pos, i2).applyMatrix4(mw);
      }

      const sx0 = (m[0] * _v0.x + m[4] * _v0.y + m[8] * _v0.z + m[12]) * halfW + halfW;
      const sy0 = halfH - (m[1] * _v0.x + m[5] * _v0.y + m[9] * _v0.z + m[13]) * halfH;
      const sz0 = m[2] * _v0.x + m[6] * _v0.y + m[10] * _v0.z + m[14];

      const sx1 = (m[0] * _v1.x + m[4] * _v1.y + m[8] * _v1.z + m[12]) * halfW + halfW;
      const sy1 = halfH - (m[1] * _v1.x + m[5] * _v1.y + m[9] * _v1.z + m[13]) * halfH;
      const sz1 = m[2] * _v1.x + m[6] * _v1.y + m[10] * _v1.z + m[14];

      const sx2 = (m[0] * _v2.x + m[4] * _v2.y + m[8] * _v2.z + m[12]) * halfW + halfW;
      const sy2 = halfH - (m[1] * _v2.x + m[5] * _v2.y + m[9] * _v2.z + m[13]) * halfH;
      const sz2 = m[2] * _v2.x + m[6] * _v2.y + m[10] * _v2.z + m[14];

      const area = (sx1 - sx0) * (sy2 - sy0) - (sy1 - sy0) * (sx2 - sx0);
      if (Math.abs(area) < 0.04) continue;

      const xMin = Math.max(0, Math.floor(Math.min(sx0, sx1, sx2)));
      const xMax = Math.min(RW - 1, Math.ceil(Math.max(sx0, sx1, sx2)));
      const yMin = Math.max(0, Math.floor(Math.min(sy0, sy1, sy2)));
      const yMax = Math.min(RH - 1, Math.ceil(Math.max(sy0, sy1, sy2)));
      if (xMin > xMax || yMin > yMax) continue;

      _e1.subVectors(_v1, _v0);
      _e2.subVectors(_v2, _v0);
      _n.crossVectors(_e1, _e2);
      const nLen = _n.length();
      if (nLen < 1e-8) continue;
      _n.divideScalar(nLen);
      if (_n.dot(_camFwd) > 0) _n.negate();

      const cnx = _n.dot(_camRight);
      const cny = _n.dot(_camUp);
      const cnz = -_n.dot(_camFwd);
      const ndl = _n.dot(_keyDir);
      const hemi = _n.y * 0.5 + 0.5;
      const rim = Math.pow(Math.max(0, 1 - Math.abs(cnz)), 1.75) * (0.28 + fireBounce * 0.34);
      const shade = emissive ? 0.94 : (ndl * 0.58 + hemi * 0.34 + rim + 0.06);

      let col = shade >= 0.44
        ? mixRgb(baseRgb, hiRgb, Math.min(1, (shade - 0.44) / 0.56))
        : mixRgb(shadowRgb, baseRgb, Math.max(0, (shade + 0.22) / 0.66));

      if (detailPattern === 'crystal_facets') {
        const facet = Math.abs(Math.sin(lx * 24 + ly * 32) + Math.cos(lz * 28));
        if (facet > 1.35 || rim > 0.34) col = mixRgb(col, hiRgb, 0.80);
        else if (facet < 0.45) col = mixRgb(col, shadowRgb, 0.45);
      } else if (detailPattern === 'filigree') {
        const wave = Math.sin(lx * 38 + ly * 26) * Math.cos(lz * 34 - ly * 22);
        if (wave > 0.42 || Math.abs(Math.sin(ly * 28)) > 0.92) col = mixRgb(col, accentRgb, 0.78);
      } else if (detailPattern === 'blade_runes') {
        const rune = Math.sin(ly * 42) * Math.cos(lx * 60);
        if (Math.abs(lx) < 0.032 || rune > 0.52) col = mixRgb(col, accentRgb, 0.85);
      }

      const invArea = 1 / area;
      for (let py = yMin; py <= yMax; py++) {
        const fy = py + 0.5;
        const rowOff = py * RW;
        for (let px = xMin; px <= xMax; px++) {
          const fx = px + 0.5;
          const w0 = ((sx1 - fx) * (sy2 - fy) - (sy1 - fy) * (sx2 - fx)) * invArea;
          if (w0 < -1e-4) continue;
          const w1 = ((sx2 - fx) * (sy0 - fy) - (sy2 - fy) * (sx0 - fx)) * invArea;
          if (w1 < -1e-4) continue;
          const w2 = 1 - w0 - w1;
          if (w2 < -1e-4) continue;
          const z = w0 * sz0 + w1 * sz1 + w2 * sz2;
          const pIdx = rowOff + px;
          if (z < _zbuf[pIdx]) {
            _zbuf[pIdx] = z;
            _alpha[pIdx] = 255;
            _colR[pIdx] = col[0];
            _colG[pIdx] = col[1];
            _colB[pIdx] = col[2];
            _nxBuf[pIdx] = cnx;
            _nyBuf[pIdx] = cny;
            _bankIdx[pIdx] = bIdx;
            _forceCh[pIdx] = fChCode;
          }
        }
      }
    }
  });

  const glyphs = new Array(outCols * outRows).fill(' ');
  const colors = new Array(outCols * outRows).fill('');
  let minRow = outRows - 1, maxRow = 0, minCol = outCols - 1, maxCol = 0;

  for (let r = 0; r < outRows; r++) {
    const py0 = r * 4;
    for (let c = 0; c < outCols; c++) {
      const px0 = c * 3;
      let hits = 0, sumR = 0, sumG = 0, sumB = 0, sumNx = 0, sumNy = 0;
      let frontZ = Infinity, domBank = 1, forced = 0;
      for (let dy = 0; dy < 4; dy++) {
        const rowOff = (py0 + dy) * RW;
        for (let dx = 0; dx < 3; dx++) {
          const pi = rowOff + px0 + dx;
          if (_alpha[pi]) {
            hits++;
            sumR += _colR[pi];
            sumG += _colG[pi];
            sumB += _colB[pi];
            sumNx += _nxBuf[pi];
            sumNy += _nyBuf[pi];
            if (_zbuf[pi] < frontZ) {
              frontZ = _zbuf[pi];
              domBank = _bankIdx[pi];
              if (_forceCh[pi]) forced = _forceCh[pi];
            }
          }
        }
      }
      if (hits >= 3) {
        if (r < minRow) minRow = r;
        if (r > maxRow) maxRow = r;
        if (c < minCol) minCol = c;
        if (c > maxCol) maxCol = c;

        const avgR = sumR / hits;
        const avgG = sumG / hits;
        const avgB = sumB / hits;
        const avgNx = sumNx / hits;
        const avgNy = sumNy / hits;
        const lum = (0.299 * avgR + 0.587 * avgG + 0.114 * avgB) / 255;
        const bankName = BANK_LIST[domBank];

        let ch;
        if (forced) {
          ch = String.fromCharCode(forced);
        } else if (bankName === 'flame') {
          const edgeChars = ['^', "'", '~', '*', 's', '`'];
          ch = edgeChars[(r * 7 + c * 13 + Math.floor(flamePhase * 5)) % edgeChars.length];
        } else if (hits <= 8) {
          const ang = Math.atan2(avgNy, avgNx);
          const absA = Math.abs(ang);
          if (absA > 2.6 || absA < 0.55) ch = '|';
          else if (absA > 1.15 && absA < 1.95) ch = '-';
          else ch = (avgNx * avgNy > 0) ? '/' : '\\';
        } else {
          const bank = MATERIAL_BANKS[bankName] || MATERIAL_BANKS.cloth;
          const jitter = ((r * 7 + c * 13) % 3 === 0) ? 0.08 : 0;
          const bi = Math.max(0, Math.min(bank.length - 1, Math.floor((lum + jitter) * bank.length)));
          ch = bank[bi];
        }

        const idx = r * outCols + c;
        glyphs[idx] = ch;
        colors[idx] = rgbToHexQ(avgR, avgG, avgB);
      }
    }
  }

  return {
    packed: packAscii128(glyphs.join(''), colors, outCols, outRows),
    bounds: { minRow, maxRow, minCol, maxCol }
  };
}
