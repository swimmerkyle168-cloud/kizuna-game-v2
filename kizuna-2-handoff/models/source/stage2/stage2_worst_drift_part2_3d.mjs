/**
 * KIZUNA STAGE-2 BESPOKE 3D REBUILD — WORST-DRIFT GROUP (PART 2 OF 2)
 *
 * Strictly concept-locked 1:1 to Contact Sheet 2 approved concepts:
 *   6. dreadnot   — Dreadnought: Dark gunmetal-slate mech, dome helm + cyan T-visor, bolted pauldrons, back exhaust stacks, huge left-arm cyan plasma cannon
 *   7. timeoracle — Time Oracle: Draped indigo robes, bent gear-adorned wizard hat, cyan eyes, ENORMOUS golden chest clock face + giant shoulder gears
 *   8. thorndjinn — Thorn Elemental Djinn: Gaunt bark horror, branching stag antlers, jagged shoulder wood, sculpted ribcage torso, clawed arms, coiling root-tentacle base
 *   9. leviathan  — Leviathan: Muscular Great-White shark-titan, pointed shark snout + toothy jaws, dorsal fin, scarred pecs, diagonal heavy iron anchor + chain, curved shark-serpent tail
 */
import * as THREE from 'three';
import {
  createHumanoidSkeleton,
  captureRestPose,
  makePartMesh,
  createTaperedLimbGeo,
  createUpwardLatheGeo,
  createCurvedPanelGeo,
  createExtrudedGeo
} from '../../../scripts/lib/kizuna_3d_skeletal_engine.mjs';
import {
  addSculptedHumanLimbs,
  applyCustom16FramePose
} from './stage2_pose_helpers.mjs';

/* ============================================================================
 * 6. DREADNOUGHT — Gunmetal Heavy Mech + Cyan T-Visor + Left-Arm Plasma Cannon
 * ============================================================================ */
const DREAD_MATS = {
  gunmetal: { baseHex: '#35414f', shadowHex: '#131920', hiHex: '#718296', accentHex: '#94a3b8', bank: 'armor', detailPattern: 'filigree' },
  darkPlate:{ baseHex: '#1c232b', shadowHex: '#0a0e13', hiHex: '#465466', bank: 'dark' },
  steel:    { baseHex: '#7c8b9c', shadowHex: '#2f3a47', hiHex: '#cbd5e1', bank: 'metal' },
  cyanGlow: { baseHex: '#38bdf8', shadowHex: '#0284c7', hiHex: '#e0f2fe', bank: 'glow', emissive: true }
};

export function createDreadnought3DRig() {
  const rig = createHumanoidSkeleton({
    pelvisY: 1.02, spineH: 0.22, chestH: 0.34, neckY: 0.24,
    shoulderX: 0.44, shoulderY: 0.24, upperArmL: 0.38, forearmL: 0.38,
    hipX: 0.20, thighL: 0.50, calfL: 0.48
  });
  const { bones, addSocket } = rig;

  // Armored pelvis & angled hip tasset armor plates
  const pelvisPlate = makePartMesh(new THREE.BoxGeometry(0.54, 0.26, 0.38), DREAD_MATS.darkPlate, 'DREAD_PELVIS_ARMOR');
  pelvisPlate.position.set(0, 0.04, 0);
  bones.pelvis.add(pelvisPlate);
  const groinPlate = makePartMesh(new THREE.BoxGeometry(0.24, 0.28, 0.42), DREAD_MATS.gunmetal, 'DREAD_GROIN_GUARD');
  groinPlate.position.set(0, -0.04, 0.03);
  bones.pelvis.add(groinPlate);
  for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
    const tasset = makePartMesh(new THREE.BoxGeometry(0.18, 0.28, 0.34), DREAD_MATS.gunmetal, `DREAD_TASSET_${side}`);
    tasset.position.set(sgn * 0.27, -0.05, 0.01);
    tasset.rotation.z = sgn * 0.16;
    bones.pelvis.add(tasset);
  }

  // Massive Layered Torso Hull + Chest Grille + Glowing Reactor Slit
  const hull = makePartMesh(
    createUpwardLatheGeo([[0, 0.26], [0.45, 0.38], [0.85, 0.40], [1, 0.26]], 0.48, 12, 1.24, 0.88),
    DREAD_MATS.gunmetal, 'DREAD_TORSO_HULL'
  );
  hull.position.set(0, -0.06, 0);
  bones.chest.add(hull);
  const chestPlate = makePartMesh(new THREE.BoxGeometry(0.62, 0.34, 0.44), DREAD_MATS.gunmetal, 'DREAD_BREASTPLATE');
  chestPlate.position.set(0, 0.17, 0.04);
  bones.chest.add(chestPlate);
  const grille = makePartMesh(new THREE.BoxGeometry(0.32, 0.20, 0.10), DREAD_MATS.darkPlate, 'DREAD_CHEST_GRILLE');
  grille.position.set(0, 0.15, 0.24);
  bones.chest.add(grille);
  const chestCore = makePartMesh(new THREE.CylinderGeometry(0.068, 0.068, 0.08, 10), DREAD_MATS.cyanGlow, 'DREAD_CHEST_VENT');
  chestCore.rotation.x = Math.PI * 0.5;
  chestCore.position.set(0, 0.17, 0.27);
  bones.chest.add(chestCore);

  // Towering Thick Bolted Steel Shoulder Pauldrons + Twin Angled Back Exhaust Stacks
  for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
    const pauldron = makePartMesh(new THREE.SphereGeometry(0.25, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.65), DREAD_MATS.gunmetal, `DREAD_PAULDRON_${side}`);
    pauldron.scale.set(1.12, 0.94, 1.05);
    pauldron.position.set(sgn * 0.46, 0.28, 0);
    pauldron.rotation.z = -sgn * 0.22;
    bones.chest.add(pauldron);

    const trim = makePartMesh(new THREE.TorusGeometry(0.245, 0.024, 6, 14), DREAD_MATS.steel, `DREAD_PAULDRON_RIM_${side}`);
    trim.rotation.y = Math.PI * 0.5;
    trim.position.set(sgn * 0.44, 0.24, 0);
    bones.chest.add(trim);

    // Angled back exhaust smokestack behind each shoulder
    const stack = makePartMesh(new THREE.CylinderGeometry(0.068, 0.086, 0.52, 8), DREAD_MATS.darkPlate, `DREAD_EXHAUST_${side}`);
    stack.position.set(sgn * 0.24, 0.44, -0.24);
    stack.rotation.z = -sgn * 0.28;
    stack.rotation.x = -0.26;
    bones.chest.add(stack);
    const stackTip = makePartMesh(new THREE.CylinderGeometry(0.078, 0.068, 0.08, 8), DREAD_MATS.steel, `DREAD_EXHAUST_TIP_${side}`);
    stackTip.position.set(sgn * 0.31, 0.68, -0.30);
    stackTip.rotation.z = -sgn * 0.28;
    stackTip.rotation.x = -0.26;
    bones.chest.add(stackTip);
  }

  // Rounded Dome Armored Helmet + Glowing Cyan T-Visor
  const dome = makePartMesh(new THREE.SphereGeometry(0.195, 12, 10), DREAD_MATS.gunmetal, 'DREAD_DOME_HELM');
  dome.scale.set(1.04, 1.06, 1.10);
  dome.position.set(0, 0.12, 0.02);
  bones.head.add(dome);
  const chinGuard = makePartMesh(new THREE.BoxGeometry(0.24, 0.12, 0.22), DREAD_MATS.darkPlate, 'DREAD_CHIN_GUARD');
  chinGuard.position.set(0, 0.03, 0.08);
  bones.head.add(chinGuard);
  const visorHoriz = makePartMesh(new THREE.BoxGeometry(0.21, 0.044, 0.06), DREAD_MATS.cyanGlow, 'DREAD_T_VISOR_H');
  visorHoriz.position.set(0, 0.145, 0.195);
  bones.head.add(visorHoriz);
  const visorVert = makePartMesh(new THREE.BoxGeometry(0.048, 0.12, 0.06), DREAD_MATS.cyanGlow, 'DREAD_T_VISOR_V');
  visorVert.position.set(0, 0.105, 0.198);
  bones.head.add(visorVert);

  // Armored Right Arm (-X) + Massive Hydraulic Legs + Knee Guards
  addSculptedHumanLimbs(bones, {
    upperArm: DREAD_MATS.darkPlate,
    forearm: DREAD_MATS.gunmetal,
    trim: DREAD_MATS.steel,
    skin: DREAD_MATS.steel,
    thigh: DREAD_MATS.darkPlate,
    calf: DREAD_MATS.gunmetal,
    boots: DREAD_MATS.darkPlate
  }, 'DREAD', {
    upperArmL: 0.38, forearmL: 0.38, thighL: 0.50, calfL: 0.48,
    armScale: 1.48, legScale: 1.42, includeKneePads: true, bootStyle: 'greave'
  });

  // Giant Left-Arm (+X) Heavy Cylindrical Cyan-Glowing Plasma Cannon!
  const cannonGroup = new THREE.Group();
  cannonGroup.position.set(0.02, -0.18, 0.05);
  const shroud = makePartMesh(new THREE.CylinderGeometry(0.165, 0.185, 0.68, 12), DREAD_MATS.gunmetal, 'DREAD_PLASMA_SHROUD');
  shroud.position.set(0, -0.16, 0);
  cannonGroup.add(shroud);
  for (let i = 0; i < 3; i++) {
    const ring = makePartMesh(new THREE.TorusGeometry(0.185, 0.024, 7, 14), DREAD_MATS.steel, `DREAD_CANNON_RING_${i}`);
    ring.rotation.x = Math.PI * 0.5;
    ring.position.set(0, -0.02 - i * 0.16, 0);
    cannonGroup.add(ring);
  }
  const ventGlow = makePartMesh(new THREE.BoxGeometry(0.36, 0.32, 0.06), DREAD_MATS.cyanGlow, 'DREAD_CANNON_VENTS');
  ventGlow.position.set(0, -0.22, 0.14);
  cannonGroup.add(ventGlow);
  const muzzleCore = makePartMesh(new THREE.CylinderGeometry(0.115, 0.115, 0.10, 10), DREAD_MATS.cyanGlow, 'DREAD_CANNON_MUZZLE');
  muzzleCore.position.set(0, -0.52, 0);
  cannonGroup.add(muzzleCore);
  bones.forearm_L.add(cannonGroup);

  // Heavy battle-ready stance with plasma cannon leveled slightly forward (+Z)
  bones.upper_arm_L.rotation.set(-0.34, 0, 0.18);
  bones.forearm_L.rotation.set(-0.56, 0, 0);
  bones.upper_arm_R.rotation.set(-0.18, 0, -0.18);
  bones.forearm_R.rotation.set(-0.36, 0, 0);

  addSocket('GROUND_ANCHOR', rig.rootGroup, 0, 0, 0);
  addSocket('CHEST_CORE', bones.chest, 0, 0.16, 0.28);
  addSocket('CROWN_APEX', bones.head, 0, 0.32, 0.02);
  addSocket('WEAPON_TIP_R', bones.hand_R, 0, -0.04, 0.10);
  addSocket('HAND_CAST_L', cannonGroup, 0, -0.56, 0.04);
  addSocket('BACK_WING_L', bones.chest, 0.44, 0.38, -0.22);
  addSocket('BACK_WING_R', bones.chest, -0.44, 0.38, -0.22);

  captureRestPose(rig);
  return rig;
}

export function applyDreadnoughtPose3D(rig, atkId, fi) {
  applyCustom16FramePose(rig, atkId, fi, { heavy: true, caster: true, leftMain: true });
}

/* ============================================================================
 * 7. TIME ORACLE — Draped Indigo Wizard + Giant Chest Clock + Towering Shoulder Gears
 * ============================================================================ */
const ORACLE_MATS = {
  robe:     { baseHex: '#252154', shadowHex: '#0d0b24', hiHex: '#5048a2', accentHex: '#eab308', bank: 'cloth', detailPattern: 'pleats' },
  hatTrim:  { baseHex: '#352f75', shadowHex: '#161238', hiHex: '#6b62c4', accentHex: '#facc15', bank: 'armor', detailPattern: 'filigree' },
  brass:    { baseHex: '#d99a26', shadowHex: '#69440a', hiHex: '#fef08a', accentHex: '#ffffff', bank: 'gold', detailPattern: 'filigree' },
  tealGear: { baseHex: '#2d6870', shadowHex: '#102d32', hiHex: '#62aeb8', bank: 'metal' },
  clockFace:{ baseHex: '#141726', shadowHex: '#06070c', hiHex: '#334155', bank: 'dark' },
  cyanEye:  { baseHex: '#67e8f9', shadowHex: '#0284c7', hiHex: '#ffffff', bank: 'glow', emissive: true },
  shadow:   { baseHex: '#070812', shadowHex: '#020206', hiHex: '#1e1b4b', bank: 'dark' }
};

function buildClockworkGear(radius, thickness, teethCount, mat, prefix) {
  const g = new THREE.Group();
  g.add(makePartMesh(new THREE.TorusGeometry(radius, thickness, 6, 20), mat, `${prefix}_RIM`));
  const hub = makePartMesh(new THREE.CylinderGeometry(radius * 0.28, radius * 0.28, thickness * 1.4, 8), mat, `${prefix}_HUB`);
  hub.rotation.x = Math.PI * 0.5;
  g.add(hub);
  for (let s = 0; s < 4; s++) {
    const spoke = makePartMesh(new THREE.BoxGeometry(radius * 1.85, thickness * 0.7, thickness * 0.8), mat, `${prefix}_SPOKE_${s}`);
    spoke.rotation.z = (s / 4) * Math.PI;
    g.add(spoke);
  }
  for (let i = 0; i < teethCount; i++) {
    const a = (i / teethCount) * Math.PI * 2;
    const tooth = makePartMesh(new THREE.BoxGeometry(thickness * 1.35, radius * 0.24, thickness * 1.2), mat, `${prefix}_TOOTH_${i}`);
    tooth.position.set(Math.cos(a) * (radius + radius * 0.11), Math.sin(a) * (radius + radius * 0.11), 0);
    tooth.rotation.z = a - Math.PI * 0.5;
    g.add(tooth);
  }
  return g;
}

export function createTimeOracle3DRig() {
  const rig = createHumanoidSkeleton({
    pelvisY: 1.18, spineH: 0.22, chestH: 0.28, neckY: 0.24,
    shoulderX: 0.28, shoulderY: 0.23, upperArmL: 0.37, forearmL: 0.36,
    hipX: 0.12, thighL: 0.58, calfL: 0.58
  });
  const { bones, addSocket } = rig;

  // Flowing Pleated Dark-Indigo Oracle Skirt & Layered Mantle
  const skirt = makePartMesh(
    createUpwardLatheGeo([[0, 0.52], [0.25, 0.42], [0.60, 0.27], [0.90, 0.17], [1, 0.15]], 1.16, 16, 1.06, 0.90),
    ORACLE_MATS.robe, 'TIME_PLEATED_ROBE'
  );
  skirt.position.set(0, -1.16, 0);
  bones.pelvis.add(skirt);
  bones.skirt_back.add(makePartMesh(
    createCurvedPanelGeo((v) => 0.44 + v * 0.52, (v) => -0.02 - v * 0.20, () => 0, 1.12, 7, 5, 0.08),
    ORACLE_MATS.robe, 'TIME_CLOAK_BACK'
  ));
  const chestBody = makePartMesh(createUpwardLatheGeo([[0, 0.16], [0.55, 0.24], [1, 0.17]], 0.40, 14), ORACLE_MATS.robe, 'TIME_TORSO');
  chestBody.position.set(0, -0.04, 0);
  bones.chest.add(chestBody);

  // ENORMOUS Ornate Golden Roman-Numeral Clock Face Mounted Across Chest!
  const clockBack = makePartMesh(new THREE.CylinderGeometry(0.28, 0.28, 0.06, 20), ORACLE_MATS.clockFace, 'TIME_CHEST_CLOCK_DIAL');
  clockBack.rotation.x = Math.PI * 0.5;
  clockBack.position.set(0, 0.14, 0.21);
  bones.chest.add(clockBack);
  const clockBezel = makePartMesh(new THREE.TorusGeometry(0.285, 0.032, 7, 24), ORACLE_MATS.brass, 'TIME_CHEST_CLOCK_BEZEL');
  clockBezel.position.set(0, 0.14, 0.24);
  bones.chest.add(clockBezel);
  for (let h = 0; h < 12; h++) {
    const a = (h / 12) * Math.PI * 2;
    const tick = makePartMesh(new THREE.BoxGeometry(0.018, 0.046, 0.024), ORACLE_MATS.brass, `TIME_DIAL_NUMERAL_${h}`);
    tick.position.set(Math.sin(a) * 0.225, 0.14 + Math.cos(a) * 0.225, 0.245);
    tick.rotation.z = -a;
    bones.chest.add(tick);
  }
  const hourHand = makePartMesh(new THREE.BoxGeometry(0.026, 0.14, 0.022), ORACLE_MATS.brass, 'TIME_CLOCK_HOUR_HAND');
  hourHand.position.set(-0.045, 0.19, 0.258);
  hourHand.rotation.z = 0.72;
  bones.chest.add(hourHand);
  const minHand = makePartMesh(new THREE.BoxGeometry(0.020, 0.20, 0.022), ORACLE_MATS.brass, 'TIME_CLOCK_MIN_HAND');
  minHand.position.set(0.055, 0.21, 0.262);
  minHand.rotation.z = -0.58;
  bones.chest.add(minHand);

  // Giant Stacked Brass & Teal Clockwork Gears Towering Behind Left & Right Shoulders
  const gearConfigs = [
    [-0.46, 0.44, -0.22, 0.34, 0.034, 10, ORACLE_MATS.brass, 'TIME_GEAR_BIG_R'],
    [-0.36, 0.14, -0.26, 0.22, 0.026, 8,  ORACLE_MATS.tealGear, 'TIME_GEAR_SUB_R'],
    [ 0.48, 0.40, -0.22, 0.32, 0.034, 10, ORACLE_MATS.tealGear, 'TIME_GEAR_BIG_L'],
    [ 0.34, 0.68, -0.24, 0.20, 0.024, 8,  ORACLE_MATS.brass, 'TIME_GEAR_SUB_L']
  ];
  for (const [gx, gy, gz, r, th, teeth, mat, gid] of gearConfigs) {
    const gr = buildClockworkGear(r, th, teeth, mat, gid);
    gr.position.set(gx, gy, gz);
    bones.chest.add(gr);
  }

  // Deep Hooded Shadow + Glowing Cyan Dot Eyes + Wide-Brimmed Bent Wizard Hat w/ Brass Gear!
  const cowl = makePartMesh(new THREE.SphereGeometry(0.145, 10, 8), ORACLE_MATS.shadow, 'TIME_HOOD_SHADOW');
  cowl.position.set(0, 0.12, 0.02);
  bones.head.add(cowl);
  for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
    const eye = makePartMesh(new THREE.SphereGeometry(0.024, 7, 5), ORACLE_MATS.cyanEye, `TIME_EYE_${side}`, { forceGlyph: '@' });
    eye.position.set(sgn * 0.050, 0.13, 0.152);
    bones.head.add(eye);
  }
  const hatBrim = makePartMesh(new THREE.CylinderGeometry(0.38, 0.40, 0.030, 16), ORACLE_MATS.hatTrim, 'TIME_WIZARD_BRIM');
  hatBrim.position.set(0, 0.23, 0);
  hatBrim.rotation.x = 0.08;
  bones.head.add(hatBrim);
  const hatCone = makePartMesh(new THREE.ConeGeometry(0.18, 0.44, 12), ORACLE_MATS.hatTrim, 'TIME_WIZARD_CONE');
  hatCone.position.set(0, 0.43, -0.02);
  hatCone.rotation.x = -0.22;
  hatCone.rotation.z = -0.14;
  bones.head.add(hatCone);
  const hatTip = makePartMesh(new THREE.ConeGeometry(0.08, 0.22, 8), ORACLE_MATS.hatTrim, 'TIME_WIZARD_BENT_TIP');
  hatTip.position.set(0.12, 0.60, -0.10);
  hatTip.rotation.z = -0.95;
  bones.head.add(hatTip);
  const hatGear = buildClockworkGear(0.095, 0.018, 8, ORACLE_MATS.brass, 'TIME_HAT_GEAR');
  hatGear.position.set(0.02, 0.35, 0.16);
  bones.head.add(hatGear);

  // Flowing draped wizard sleeves + brass-trimmed cuffs
  addSculptedHumanLimbs(bones, {
    upperArm: ORACLE_MATS.robe,
    forearm: ORACLE_MATS.hatTrim,
    trim: ORACLE_MATS.brass,
    skin: ORACLE_MATS.shadow
  }, 'TIME', {
    upperArmL: 0.37, forearmL: 0.36, armScale: 1.04, includeLegs: false
  });

  // Ornate Chrono Pocket-Watch Wand / Staff (Right Hand) + Brass Gear Talisman (Left Hand)
  const chronoStaff = new THREE.Group();
  chronoStaff.position.set(0, 0, 0.05);
  chronoStaff.add(makePartMesh(new THREE.CylinderGeometry(0.020, 0.024, 1.18, 8), ORACLE_MATS.brass, 'TIME_STAFF_SHAFT'));
  const staffOrb = buildClockworkGear(0.13, 0.022, 8, ORACLE_MATS.brass, 'TIME_STAFF_CLOCK');
  staffOrb.position.set(0, 0.64, 0);
  chronoStaff.add(staffOrb);
  bones.weapon_R.add(chronoStaff);

  const watchOrb = makePartMesh(new THREE.SphereGeometry(0.095, 10, 8), ORACLE_MATS.cyanEye, 'TIME_CHRONO_ORB');
  watchOrb.position.set(0, -0.02, 0.06);
  bones.hand_L.add(watchOrb);

  bones.upper_arm_R.rotation.set(-0.38, 0, -0.26);
  bones.forearm_R.rotation.set(-0.56, 0, 0);
  bones.upper_arm_L.rotation.set(-0.58, 0, 0.32);
  bones.forearm_L.rotation.set(-0.76, 0, 0);

  addSocket('GROUND_ANCHOR', rig.rootGroup, 0, 0, 0);
  addSocket('CHEST_CORE', bones.chest, 0, 0.14, 0.26);
  addSocket('CROWN_APEX', bones.head, 0.06, 0.64, -0.04);
  addSocket('WEAPON_TIP_R', chronoStaff, 0, 0.76, 0);
  addSocket('HAND_CAST_L', bones.hand_L, 0, -0.02, 0.08);
  addSocket('BACK_WING_L', bones.chest, 0.56, 0.40, -0.22);
  addSocket('BACK_WING_R', bones.chest, -0.56, 0.40, -0.22);

  captureRestPose(rig);
  return rig;
}

export function applyTimeOraclePose3D(rig, atkId, fi) {
  applyCustom16FramePose(rig, atkId, fi, { caster: true, floatH: 0.04 });
}

/* ============================================================================
 * 8. THORN ELEMENTAL DJINN — Antlered Bark Horror + Ribcage + Coiling Root Tentacles
 * ============================================================================ */
const THORN_MATS = {
  barkDark:  { baseHex: '#252d26', shadowHex: '#0d110e', hiHex: '#4f5f51', accentHex: '#7d8f72', bank: 'armor', detailPattern: 'hair_waves' },
  deadwood:  { baseHex: '#485647', shadowHex: '#1b221c', hiHex: '#8fa382', bank: 'armor' },
  mossFoliage:{ baseHex: '#3f573b', shadowHex: '#172315', hiHex: '#7da174', bank: 'hair', detailPattern: 'hair_waves' },
  eyeEmber:  { baseHex: '#fef08a', shadowHex: '#ea580c', hiHex: '#ffffff', bank: 'glow', emissive: true }
};

export function createThornDjinn3DRig() {
  const rig = createHumanoidSkeleton({
    pelvisY: 1.04, spineH: 0.24, chestH: 0.30, neckY: 0.24,
    shoulderX: 0.36, shoulderY: 0.24, upperArmL: 0.44, forearmL: 0.44,
    hipX: 0.16, thighL: 0.50, calfL: 0.50
  });
  const { bones, addSocket } = rig;

  // Hollowed Sculpted Wooden Ribcage Torso + Dark Ember Core (NO generic blob torso!)
  const spineTrunk = makePartMesh(createUpwardLatheGeo([[0, 0.16], [0.5, 0.12], [1, 0.15]], 0.52, 8), THORN_MATS.barkDark, 'THORN_SPINE_TRUNK');
  spineTrunk.position.set(0, -0.04, -0.06);
  bones.chest.add(spineTrunk);
  const forestEmber = makePartMesh(new THREE.OctahedronGeometry(0.085, 0), THORN_MATS.eyeEmber, 'THORN_HEART_EMBER');
  forestEmber.position.set(0, 0.16, 0.06);
  bones.chest.add(forestEmber);

  for (let r = 0; r < 3; r++) {
    const ry = 0.04 + r * 0.105;
    const rad = 0.19 + r * 0.036;
    for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
      const ribCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sgn * 0.06, ry, -0.10),
        new THREE.Vector3(sgn * rad, ry - 0.01, 0.02),
        new THREE.Vector3(sgn * (rad * 0.42), ry - 0.04, 0.17)
      ]);
      bones.chest.add(makePartMesh(new THREE.TubeGeometry(ribCurve, 8, 0.032, 6, false), THORN_MATS.deadwood, `THORN_RIB_${side}_${r}`));
    }
  }

  // Jagged Gnarled Shoulder Branch Clusters erupting upward
  for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
    const shCore = makePartMesh(new THREE.DodecahedronGeometry(0.18, 0), THORN_MATS.barkDark, `THORN_SHLDR_KNOT_${side}`);
    shCore.position.set(sgn * 0.34, 0.26, 0);
    bones.chest.add(shCore);
    for (let b = 0; b < 3; b++) {
      const sp = makePartMesh(new THREE.ConeGeometry(0.045, 0.32 + b * 0.08, 5), THORN_MATS.deadwood, `THORN_SHLDR_BRANCH_${side}_${b}`);
      sp.position.set(sgn * (0.36 + b * 0.05), 0.42 + b * 0.06, -0.02 + b * 0.03);
      sp.rotation.z = -sgn * (0.35 + b * 0.22);
      bones.chest.add(sp);
    }
  }

  // Craggy Deadwood Skull + Piercing Fiery-White Eyes + Towering Sweeping Stag Antlers!
  const skull = makePartMesh(new THREE.DodecahedronGeometry(0.185, 0), THORN_MATS.barkDark, 'THORN_BARK_HEAD');
  skull.scale.set(0.94, 1.18, 1.04);
  skull.position.set(0, 0.14, 0.02);
  bones.head.add(skull);
  for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
    const eye = makePartMesh(new THREE.SphereGeometry(0.028, 7, 5), THORN_MATS.eyeEmber, `THORN_EYE_${side}`, { forceGlyph: '@' });
    eye.position.set(sgn * 0.065, 0.155, 0.178);
    bones.head.add(eye);

    const beam = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sgn * 0.08, 0.26, 0),
      new THREE.Vector3(sgn * 0.26, 0.48, -0.04),
      new THREE.Vector3(sgn * 0.38, 0.72, 0.02),
      new THREE.Vector3(sgn * 0.32, 0.90, 0.06)
    ]);
    bones.head.add(makePartMesh(new THREE.TubeGeometry(beam, 12, 0.032, 6, false), THORN_MATS.deadwood, `THORN_ANTLER_MAIN_${side}`));
    for (let t = 0; t < 2; t++) {
      const tine = makePartMesh(new THREE.ConeGeometry(0.026, 0.24, 5), THORN_MATS.deadwood, `THORN_ANTLER_TINE_${side}_${t}`);
      tine.position.set(sgn * (0.28 + t * 0.08), 0.56 + t * 0.18, 0.06);
      tine.rotation.z = -sgn * (0.45 - t * 0.25);
      tine.rotation.x = 0.28;
      bones.head.add(tine);
    }
  }

  // Long Gaunt Clawed Bark Arms with Elongated Briar Finger-Claws
  for (const [sgn, side, uArm, fArm, hand] of [
    [-1, 'R', bones.upper_arm_R, bones.forearm_R, bones.hand_R],
    [1,  'L', bones.upper_arm_L, bones.forearm_L, bones.hand_L]
  ]) {
    uArm.add(makePartMesh(createTaperedLimbGeo([[0, 0.095], [0.5, 0.075], [1, 0.070]], 0.44, 7), THORN_MATS.barkDark, `THORN_UARM_${side}`));
    fArm.add(makePartMesh(createTaperedLimbGeo([[0, 0.075], [0.45, 0.092], [1, 0.062]], 0.44, 7), THORN_MATS.deadwood, `THORN_FARM_${side}`));
    for (let s = 0; s < 3; s++) {
      const thorn = makePartMesh(new THREE.ConeGeometry(0.028, 0.14, 5), THORN_MATS.mossFoliage, `THORN_ARM_BRIAR_${side}_${s}`);
      thorn.position.set(sgn * 0.08, -0.10 - s * 0.12, 0.02);
      thorn.rotation.z = -sgn * 1.15;
      fArm.add(thorn);
    }
    for (let c = -1; c <= 1; c++) {
      const claw = makePartMesh(new THREE.ConeGeometry(0.022, 0.22, 5), THORN_MATS.deadwood, `THORN_CLAW_${side}_${c + 1}`);
      claw.position.set(c * 0.042, -0.09, 0.05);
      claw.rotation.x = Math.PI + 0.28;
      hand.add(claw);
    }
  }

  // 6 Thick Coiling Serpentine Briar-Root Tentacles Replacing Human Legs!
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.28;
    const rOuter = 0.46 + (i % 2) * 0.18;
    const tCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(a) * 0.14, 0.04, Math.sin(a) * 0.12),
      new THREE.Vector3(Math.cos(a + 0.45) * (rOuter * 0.58), -0.44, Math.sin(a + 0.45) * (rOuter * 0.54)),
      new THREE.Vector3(Math.cos(a - 0.35) * rOuter, -0.88, Math.sin(a - 0.35) * (rOuter * 0.86)),
      new THREE.Vector3(Math.cos(a + 0.25) * (rOuter * 1.16), -1.00, Math.sin(a + 0.25) * (rOuter * 0.92))
    ]);
    bones.pelvis.add(makePartMesh(new THREE.TubeGeometry(tCurve, 14, 0.072 - (i % 2) * 0.012, 7, false), i % 2 === 0 ? THORN_MATS.barkDark : THORN_MATS.mossFoliage, `THORN_ROOT_TENTACLE_${i}`));
  }

  bones.upper_arm_R.rotation.set(-0.22, 0, -0.22);
  bones.forearm_R.rotation.set(-0.34, 0, 0);
  bones.upper_arm_L.rotation.set(-0.22, 0, 0.22);
  bones.forearm_L.rotation.set(-0.34, 0, 0);

  addSocket('GROUND_ANCHOR', rig.rootGroup, 0, 0, 0);
  addSocket('CHEST_CORE', bones.chest, 0, 0.16, 0.14);
  addSocket('CROWN_APEX', bones.head, 0, 0.88, 0.02);
  addSocket('WEAPON_TIP_R', bones.hand_R, 0, -0.18, 0.08);
  addSocket('HAND_CAST_L', bones.hand_L, 0, -0.18, 0.08);
  addSocket('BACK_WING_L', bones.chest, 0.38, 0.32, -0.18);
  addSocket('BACK_WING_R', bones.chest, -0.38, 0.32, -0.18);

  captureRestPose(rig);
  return rig;
}

export function applyThornDjinnPose3D(rig, atkId, fi) {
  applyCustom16FramePose(rig, atkId, fi, { heavy: true, spinA05: true });
}

/* ============================================================================
 * 9. LEVIATHAN — Muscular Great-White Shark-Titan + Anchor & Chain + Serpent Tail
 * ============================================================================ */
const LEV_MATS = {
  sharkTop:  { baseHex: '#256175', shadowHex: '#0c2834', hiHex: '#63acc2', accentHex: '#a5e1f0', bank: 'chitin', detailPattern: 'filigree' },
  bellyPale: { baseHex: '#d8e6eb', shadowHex: '#73919c', hiHex: '#ffffff', bank: 'skin' },
  scarRed:   { baseHex: '#be123c', shadowHex: '#4c0519', hiHex: '#fb7185', bank: 'armor' },
  anchorIron:{ baseHex: '#475569', shadowHex: '#171f28', hiHex: '#94a3b8', bank: 'metal' },
  eyeCyan:   { baseHex: '#67e8f9', shadowHex: '#0284c7', hiHex: '#ffffff', bank: 'glow', emissive: true },
  fangWhite: { baseHex: '#f8fafc', shadowHex: '#94a3b8', hiHex: '#ffffff', bank: 'armor' }
};

export function createLeviathan3DRig() {
  const rig = createHumanoidSkeleton({
    pelvisY: 1.02, spineH: 0.22, chestH: 0.32, neckY: 0.24,
    shoulderX: 0.36, shoulderY: 0.24, upperArmL: 0.38, forearmL: 0.36,
    hipX: 0.16, thighL: 0.48, calfL: 0.48
  });
  const { bones, addSocket } = rig;

  // Muscular Shark-Titan Torso + Pale Underbelly + Crimson Diagonal Scars + Sweeping Dorsal Fin
  const waist = makePartMesh(createUpwardLatheGeo([[0, 0.26], [0.5, 0.22], [1, 0.23]], 0.28, 12, 1.12, 0.90), LEV_MATS.sharkTop, 'LEV_WAIST');
  waist.position.set(0, -0.02, 0);
  bones.pelvis.add(waist);

  const chest = makePartMesh(createUpwardLatheGeo([[0, 0.23], [0.55, 0.34], [1, 0.22]], 0.44, 14, 1.18, 0.92), LEV_MATS.sharkTop, 'LEV_TORSO_MUSCLE');
  chest.position.set(0, -0.04, 0);
  bones.chest.add(chest);

  const bellyPlate = makePartMesh(new THREE.SphereGeometry(0.24, 12, 10), LEV_MATS.bellyPale, 'LEV_SHARK_ABS');
  bellyPlate.scale.set(0.96, 1.28, 0.56);
  bellyPlate.position.set(0, 0.14, 0.18);
  bones.chest.add(bellyPlate);

  const scar = makePartMesh(new THREE.BoxGeometry(0.26, 0.036, 0.05), LEV_MATS.scarRed, 'LEV_CHEST_SCAR');
  scar.position.set(-0.04, 0.22, 0.295);
  scar.rotation.z = 0.45;
  bones.chest.add(scar);

  // Towering Swept Shark Dorsal Fin on Back
  const dorsalFin = makePartMesh(
    createExtrudedGeo([[0, 0], [0, 0.68], [-0.46, 0.42], [-0.26, 0.04]], 0.055, 0.010),
    LEV_MATS.sharkTop, 'LEV_DORSAL_FIN'
  );
  dorsalFin.rotation.y = Math.PI * 0.5;
  dorsalFin.position.set(0, 0.04, -0.22);
  bones.chest.add(dorsalFin);

  // Unmistakable Elongated Great-White Shark Head + Pointed Snout + Wide Toothy Jaws!
  const cranium = makePartMesh(new THREE.SphereGeometry(0.21, 12, 10), LEV_MATS.sharkTop, 'LEV_SHARK_HEAD');
  cranium.scale.set(1.06, 0.92, 1.25);
  cranium.position.set(0, 0.14, 0.06);
  bones.head.add(cranium);

  const snout = makePartMesh(new THREE.ConeGeometry(0.165, 0.36, 10), LEV_MATS.sharkTop, 'LEV_SHARK_SNOUT');
  snout.rotation.x = Math.PI * 0.46;
  snout.scale.set(1.08, 1.0, 0.68);
  snout.position.set(0, 0.19, 0.28);
  bones.head.add(snout);

  const lowerJaw = makePartMesh(new THREE.BoxGeometry(0.22, 0.075, 0.28), LEV_MATS.bellyPale, 'LEV_LOWER_JAW');
  lowerJaw.position.set(0, 0.04, 0.20);
  lowerJaw.rotation.x = 0.18;
  bones.head.add(lowerJaw);

  for (let t = -2; t <= 2; t++) {
    const fangTop = makePartMesh(new THREE.ConeGeometry(0.020, 0.065, 4), LEV_MATS.fangWhite, `LEV_FANG_TOP_${t + 2}`);
    fangTop.position.set(t * 0.042, 0.125, 0.32 - Math.abs(t) * 0.032);
    fangTop.rotation.x = Math.PI;
    bones.head.add(fangTop);
  }
  for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
    const eye = makePartMesh(new THREE.SphereGeometry(0.034, 7, 5), LEV_MATS.eyeCyan, `LEV_EYE_${side}`, { forceGlyph: '@' });
    eye.position.set(sgn * 0.135, 0.19, 0.20);
    bones.head.add(eye);
  }

  // Muscular Fin-Vaned Arms
  addSculptedHumanLimbs(bones, {
    upperArm: LEV_MATS.sharkTop,
    forearm: LEV_MATS.sharkTop,
    trim: LEV_MATS.bellyPale,
    skin: LEV_MATS.sharkTop
  }, 'LEV', {
    upperArmL: 0.38, forearmL: 0.36, armScale: 1.24, includeLegs: false
  });
  for (const [sgn, side, fArm] of [[-1, 'R', bones.forearm_R], [1, 'L', bones.forearm_L]]) {
    const armFin = makePartMesh(
      createExtrudedGeo([[0, 0], [sgn * 0.18, -0.10], [sgn * 0.04, -0.28]], 0.024, 0.005),
      LEV_MATS.sharkTop, `LEV_ARM_FIN_${side}`
    );
    armFin.position.set(sgn * 0.06, -0.06, -0.02);
    fArm.add(armFin);
  }

  // Heavy Iron Sea Anchor Gripped Diagonally + Hanging Chain Links (Right Hand weapon_R)
  const anchor = new THREE.Group();
  anchor.position.set(0.08, -0.02, 0.08);
  anchor.rotation.set(0.24, 0, -0.68);
  anchor.add(makePartMesh(new THREE.CylinderGeometry(0.038, 0.042, 1.32, 8), LEV_MATS.anchorIron, 'LEV_ANCHOR_SHAFT'));
  const cross = makePartMesh(new THREE.BoxGeometry(0.38, 0.068, 0.068), LEV_MATS.anchorIron, 'LEV_ANCHOR_CROSSBAR');
  cross.position.set(0, -0.44, 0);
  anchor.add(cross);
  const fluke = makePartMesh(new THREE.TorusGeometry(0.30, 0.048, 7, 14, Math.PI), LEV_MATS.anchorIron, 'LEV_ANCHOR_FLUKE');
  fluke.position.set(0, 0.50, 0);
  fluke.rotation.z = Math.PI;
  anchor.add(fluke);
  for (let c = 0; c < 5; c++) {
    const link = makePartMesh(new THREE.TorusGeometry(0.045, 0.014, 5, 10), LEV_MATS.anchorIron, `LEV_ANCHOR_CHAIN_${c}`);
    link.position.set(-0.08 * c, -0.62 - c * 0.08, 0.04);
    link.rotation.y = (c % 2) * Math.PI * 0.5;
    anchor.add(link);
  }
  bones.weapon_R.add(anchor);

  // Muscular Curved Teal-and-White Shark-Serpent Tail Coiling at Base (NO octopus legs!)
  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.02, 0),
    new THREE.Vector3(-0.18, -0.34, 0.02),
    new THREE.Vector3(-0.34, -0.74, 0.14),
    new THREE.Vector3(-0.04, -0.96, 0.34),
    new THREE.Vector3(0.42, -0.90, 0.24),
    new THREE.Vector3(0.70, -0.68, 0.06)
  ]);
  bones.pelvis.add(makePartMesh(new THREE.TubeGeometry(tailCurve, 18, 0.175, 10, false), LEV_MATS.sharkTop, 'LEV_SHARK_TAIL'));
  const tailStripe = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.02, 0.12),
    new THREE.Vector3(-0.16, -0.36, 0.14),
    new THREE.Vector3(-0.30, -0.74, 0.24),
    new THREE.Vector3(0.0, -0.94, 0.42),
    new THREE.Vector3(0.40, -0.88, 0.30)
  ]);
  bones.pelvis.add(makePartMesh(new THREE.TubeGeometry(tailStripe, 14, 0.105, 8, false), LEV_MATS.bellyPale, 'LEV_TAIL_BELLY'));

  const tailFin = makePartMesh(
    createExtrudedGeo([[0, 0], [0.24, 0.34], [0.06, 0.04], [0.28, -0.22]], 0.036, 0.008),
    LEV_MATS.sharkTop, 'LEV_CAUDAL_FIN'
  );
  tailFin.position.set(0.68, -0.66, 0.06);
  tailFin.rotation.z = 0.28;
  bones.pelvis.add(tailFin);

  bones.upper_arm_R.rotation.set(-0.36, 0.14, -0.24);
  bones.forearm_R.rotation.set(-0.62, 0, 0);
  bones.upper_arm_L.rotation.set(-0.42, -0.18, 0.26);
  bones.forearm_L.rotation.set(-0.68, 0, 0);

  addSocket('GROUND_ANCHOR', rig.rootGroup, 0, 0, 0);
  addSocket('CHEST_CORE', bones.chest, 0, 0.18, 0.28);
  addSocket('CROWN_APEX', bones.head, 0, 0.34, 0.08);
  addSocket('WEAPON_TIP_R', anchor, 0, 0.72, 0);
  addSocket('HAND_CAST_L', bones.hand_L, 0, -0.04, 0.10);
  addSocket('BACK_WING_L', bones.chest, 0.38, 0.32, -0.20);
  addSocket('BACK_WING_R', bones.chest, -0.38, 0.32, -0.20);

  captureRestPose(rig);
  return rig;
}

export function applyLeviathanPose3D(rig, atkId, fi) {
  applyCustom16FramePose(rig, atkId, fi, { heavy: true });
}

export const STAGE2_WORST_PART2_REGISTRY = {
  dreadnot: {
    bossId: 'dreadnot',
    displayName: 'Dreadnought',
    excelFilled: 7,
    stubAttacks: [],
    camSpec: { target: [0, 1.08, 0], halfHeight: 1.36, elevationDeg: 13 },
    createRig: createDreadnought3DRig,
    applyPose: applyDreadnoughtPose3D
  },
  timeoracle: {
    bossId: 'timeoracle',
    displayName: 'Time Oracle',
    excelFilled: 7,
    stubAttacks: [],
    camSpec: { target: [0, 1.16, 0], halfHeight: 1.38, elevationDeg: 13 },
    createRig: createTimeOracle3DRig,
    applyPose: applyTimeOraclePose3D
  },
  thorndjinn: {
    bossId: 'thorndjinn',
    displayName: 'Thorn Elemental Djinn',
    excelFilled: 7,
    stubAttacks: [],
    camSpec: { target: [0, 1.08, 0], halfHeight: 1.38, elevationDeg: 13 },
    createRig: createThornDjinn3DRig,
    applyPose: applyThornDjinnPose3D
  },
  leviathan: {
    bossId: 'leviathan',
    displayName: 'Leviathan',
    excelFilled: 7,
    stubAttacks: [],
    camSpec: { target: [0, 1.04, 0], halfHeight: 1.34, elevationDeg: 13 },
    createRig: createLeviathan3DRig,
    applyPose: applyLeviathanPose3D
  }
};
