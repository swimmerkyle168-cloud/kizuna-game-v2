/**
 * KIZUNA STAGE-2 BESPOKE 3D REBUILD — WORST-DRIFT GROUP (PART 1 OF 2)
 *
 * Strictly concept-locked 1:1 to approved PNG / Contact Sheet references:
 *   1. pip          — Pip (Duo): Floating white-gold smiling radiant orb, 3-pt gold crown, 2x2 feathery angel wings, stardust ring (ZERO legs!)
 *   2. pop          — Pop (Duo): Floating obsidian shadow orb, slanted neon-violet eyes, frowned grimace, flame crown, bat wings, smoke tail (ZERO legs!)
 *   3. bananqueen   — Banana Queen: Regal human monarch in pleated crimson-gold gown, long billowing blonde hair, 5-peak crown, curved golden banana scepter
 *   4. hollowwarden — Hollow Warden: Tall tattered asymmetric split wraith (bone-grey -X / bark-brown +X), hood + glowing eyes, iron amber lantern (+X), rusted sword (-X)
 *   5. gargantua    — Gargantua: Colossal craggy sandstone boulder golem, sunken head crevice flush with broad shoulders, rock fists, shredded loincloth (NO magma/horns/tail!)
 */
import * as THREE from 'three';
import {
  createHumanoidSkeleton,
  captureRestPose,
  applyAnatomicalPose,
  makePartMesh,
  createTaperedLimbGeo,
  createUpwardLatheGeo,
  createCurvedPanelGeo,
  createExtrudedGeo,
  buildSculptedHeadParts
} from '../../../scripts/lib/kizuna_3d_skeletal_engine.mjs';
import {
  clampFrame,
  addSculptedHumanLimbs,
  applyIdleBreathingStubPose,
  applyCustom16FramePose
} from './stage2_pose_helpers.mjs';

/* ============================================================================
 * 1. PIP (DUO) — Celestial Floating White-Gold Orb + 4 Feathery Angel Wings
 * ============================================================================ */
const PIP_MATS = {
  orbCore:  { baseHex: '#fef3c7', shadowHex: '#d9a441', hiHex: '#ffffff', accentHex: '#fffbeb', bank: 'gold', emissive: true },
  orbRim:   { baseHex: '#fde68a', shadowHex: '#b45309', hiHex: '#ffffff', bank: 'glow', emissive: true },
  faceDark: { baseHex: '#3f2e18', shadowHex: '#1c1408', hiHex: '#78582c', bank: 'dark' },
  crown:    { baseHex: '#fbbf24', shadowHex: '#92400e', hiHex: '#fef9c3', bank: 'gold' },
  wingCream:{ baseHex: '#f5ebd6', shadowHex: '#9c8664', hiHex: '#ffffff', accentHex: '#fef3c7', bank: 'wing', detailPattern: 'pleats' },
  wingTip:  { baseHex: '#e5d4b3', shadowHex: '#7c6848', hiHex: '#fffbeb', bank: 'wing' },
  stardust: { baseHex: '#fde047', shadowHex: '#ca8a04', hiHex: '#ffffff', bank: 'glow', emissive: true }
};

export function createPip3DRig() {
  const rig = createHumanoidSkeleton({
    pelvisY: 1.04, spineH: 0.16, chestH: 0.18, neckY: 0.24,
    shoulderX: 0.36, shoulderY: 0.14, upperArmL: 0.28, forearmL: 0.24,
    hipX: 0.12, thighL: 0.40, calfL: 0.40
  });
  const { bones, addSocket } = rig;

  // Radiant celestial white-gold orb core (no legs attached anywhere!)
  const orb = makePartMesh(new THREE.SphereGeometry(0.42, 18, 14), PIP_MATS.orbCore, 'PIP_RADIANT_ORB');
  orb.position.set(0, 0.14, 0);
  bones.chest.add(orb);

  // Subtle glowing concentric outer aura ring framing the orb
  const haloRim = makePartMesh(new THREE.TorusGeometry(0.45, 0.022, 8, 28), PIP_MATS.orbRim, 'PIP_AURA_HALO');
  haloRim.position.set(0, 0.14, -0.02);
  bones.chest.add(haloRim);

  // Happy squinting cheeky eyes & curved wide smirk on +Z face plane
  for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
    const eyeSquint = makePartMesh(new THREE.BoxGeometry(0.115, 0.036, 0.045), PIP_MATS.faceDark, `PIP_SQUINT_EYE_${side}`, { forceGlyph: '^' });
    eyeSquint.position.set(sgn * 0.135, 0.19, 0.39);
    eyeSquint.rotation.z = sgn * 0.28;
    bones.chest.add(eyeSquint);

    const pupilDot = makePartMesh(new THREE.SphereGeometry(0.030, 6, 5), PIP_MATS.faceDark, `PIP_EYE_DOT_${side}`);
    pupilDot.position.set(sgn * 0.125, 0.168, 0.40);
    bones.chest.add(pupilDot);

    const cheek = makePartMesh(new THREE.SphereGeometry(0.048, 7, 5), PIP_MATS.crown, `PIP_CHEEK_${side}`);
    cheek.scale.set(1.2, 0.7, 0.4);
    cheek.position.set(sgn * 0.21, 0.11, 0.36);
    bones.chest.add(cheek);
  }
  const smileCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.14, 0.08, 0.39),
    new THREE.Vector3(-0.06, 0.035, 0.415),
    new THREE.Vector3(0.06, 0.035, 0.415),
    new THREE.Vector3(0.14, 0.08, 0.39)
  ]);
  bones.chest.add(makePartMesh(new THREE.TubeGeometry(smileCurve, 10, 0.018, 6, false), PIP_MATS.faceDark, 'PIP_SMILE'));

  // Three-point golden celestial crown atop the orb
  const crownBand = makePartMesh(new THREE.CylinderGeometry(0.16, 0.14, 0.08, 12), PIP_MATS.crown, 'PIP_CROWN_BAND');
  crownBand.position.set(0, 0.56, 0.01);
  bones.head.add(crownBand);
  for (let i = 0; i < 3; i++) {
    const ox = (i - 1) * 0.115;
    const h = i === 1 ? 0.19 : 0.145;
    const pt = makePartMesh(new THREE.ConeGeometry(0.044, h, 5), PIP_MATS.crown, `PIP_CROWN_PT_${i}`);
    pt.position.set(ox, 0.64 + (i === 1 ? 0.025 : 0), 0.03);
    pt.rotation.z = -ox * 1.4;
    bones.head.add(pt);
    const jewel = makePartMesh(new THREE.SphereGeometry(0.024, 6, 5), PIP_MATS.stardust, `PIP_CROWN_ORB_${i}`);
    jewel.position.set(ox * 1.15, 0.73 + (i === 1 ? 0.04 : 0), 0.03);
    bones.head.add(jewel);
  }

  // 2 Pairs of Layered Feathery Angel Wings mounted onto upper_arm_R / upper_arm_L for true 3D flapping!
  for (const [sgn, side, armBone, handBone] of [
    [-1, 'R', bones.upper_arm_R, bones.weapon_R],
    [1,  'L', bones.upper_arm_L, bones.weapon_L]
  ]) {
    // Upper large angelic wing made of 5 layered sculpted feather blades
    for (let f = 0; f < 5; f++) {
      const len = 0.58 - f * 0.068;
      const wid = 0.115 - f * 0.008;
      const feather = makePartMesh(
        createExtrudedGeo([[0, 0], [sgn * len * 0.45, wid * 0.6], [sgn * len, wid * 0.15], [sgn * len * 0.78, -wid * 0.55]], 0.024, 0.006),
        f < 2 ? PIP_MATS.wingCream : PIP_MATS.wingTip,
        `PIP_UPPER_WING_${side}_F${f}`
      );
      feather.position.set(sgn * 0.04, 0.12 - f * 0.055, -0.06 - f * 0.01);
      feather.rotation.z = sgn * (0.48 - f * 0.14);
      feather.rotation.y = -sgn * 0.24;
      armBone.add(feather);
    }
    // Lower smaller pinion wing beneath upper wing
    for (let f = 0; f < 3; f++) {
      const len = 0.36 - f * 0.05;
      const lFeather = makePartMesh(
        createExtrudedGeo([[0, 0], [sgn * len * 0.55, 0.06], [sgn * len, -0.02], [sgn * len * 0.60, -0.075]], 0.020, 0.005),
        PIP_MATS.wingTip,
        `PIP_LOWER_WING_${side}_F${f}`
      );
      lFeather.position.set(sgn * 0.06, -0.14 - f * 0.04, -0.04);
      lFeather.rotation.z = sgn * (-0.34 - f * 0.15);
      lFeather.rotation.y = -sgn * 0.22;
      armBone.add(lFeather);
    }
    // Radiant stardust sparkle satellites bound to weapon pivots
    const starSat = makePartMesh(new THREE.OctahedronGeometry(0.065, 0), PIP_MATS.stardust, `PIP_STARDUST_${side}`);
    starSat.position.set(sgn * 0.22, 0.26, 0.12);
    handBone.add(starSat);
  }

  // Swirling golden stardust spiral ring orbiting around Pip's lower-front arc
  const dustRing = makePartMesh(new THREE.TorusGeometry(0.56, 0.020, 6, 26, Math.PI * 1.65), PIP_MATS.stardust, 'PIP_STARDUST_ARC');
  dustRing.position.set(0, -0.02, 0.06);
  dustRing.rotation.set(1.12, 0.35, -0.25);
  bones.pelvis.add(dustRing);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.35;
    const mote = makePartMesh(new THREE.OctahedronGeometry(0.042, 0), PIP_MATS.stardust, `PIP_MOTE_${i}`);
    mote.position.set(Math.cos(a) * 0.56, -0.02 + Math.sin(a * 2) * 0.22, Math.sin(a) * 0.42);
    bones.pelvis.add(mote);
  }

  addSocket('GROUND_ANCHOR', rig.rootGroup, 0, 0, 0);
  addSocket('CHEST_CORE', bones.chest, 0, 0.14, 0.36);
  addSocket('CROWN_APEX', bones.head, 0, 0.78, 0.02);
  addSocket('WEAPON_TIP_R', bones.weapon_R, -0.22, 0.26, 0.16);
  addSocket('HAND_CAST_L', bones.weapon_L, 0.22, 0.26, 0.16);
  addSocket('BACK_WING_L', bones.upper_arm_L, 0.52, 0.22, -0.14);
  addSocket('BACK_WING_R', bones.upper_arm_R, -0.52, 0.22, -0.14);

  bones.chest.rotation.x = 0.04;
  captureRestPose(rig);
  return rig;
}

export function applyPipPose3D(rig, atkId, fi) {
  const f = clampFrame(fi);
  const wingOsc = Math.sin((f / 15) * Math.PI * 4) * 0.38;
  const charge = [0, 0.22, 0.45, 0.68, 0.85, 0.96, 1.0, 1.0, 0.94, 0.35, 0, 0, 0, 0, 0, 0][f];
  const blast = [0, 0, 0, 0, 0, 0, 0, 0.25, 0.85, 1.0, 0.90, 0.62, 0.34, 0.14, 0.04, 0][f];
  let p = { liftY: 0.14 + Math.sin(f * 0.4) * 0.06 };
  if (atkId === 'A01') {
    p = { liftY: 0.18 + blast * 0.10, lungeZ: -charge * 0.14 + blast * 0.36, spinePitch: -charge * 0.16 + blast * 0.28, armROut: -0.25 + blast * 0.55, armLOut: -0.25 + blast * 0.55, armRFwd: charge * 0.45 - blast * 0.35, armLFwd: charge * 0.45 - blast * 0.35 };
  } else if (atkId === 'A02') {
    const spin = (f / 15) * Math.PI * 2;
    p = { liftY: 0.20 + Math.sin(f * 0.42) * 0.12, lungeZ: Math.sin(f * 0.4) * 0.32, spineYaw: spin, pelvisRoll: Math.sin(f * 0.42) * 0.22, armROut: wingOsc, armLOut: wingOsc };
  } else if (atkId === 'A03') {
    p = { liftY: 0.24 + blast * 0.14, spinePitch: -charge * 0.24 + blast * 0.20, armROut: -charge * 0.35 + blast * 0.72, armLOut: -charge * 0.35 + blast * 0.72, armRFwd: blast * 0.55, armLFwd: blast * 0.55 };
  } else if (atkId === 'A04' || atkId === 'A05' || atkId === 'A06') {
    p = { liftY: 0.22 + Math.sin(f * 0.5) * 0.10, spineYaw: Math.sin(f * 0.6) * 0.42, spineRoll: Math.cos(f * 0.5) * 0.18, armROut: wingOsc, armLOut: wingOsc };
  } else {
    p = { liftY: 0.18 + charge * 0.28 - blast * 0.10, lungeZ: -charge * 0.16 + blast * 0.42, spinePitch: -charge * 0.28 + blast * 0.35, armROut: -charge * 0.40 + blast * 0.85, armLOut: -charge * 0.40 + blast * 0.85 };
  }
  applyAnatomicalPose(rig, p);
}

/* ============================================================================
 * 2. POP (DUO) — Obsidian Shadow-Flame Orb + Neon Violet Aura + Bat Wings + Tail
 * ============================================================================ */
const POP_MATS = {
  obsidian: { baseHex: '#150d1e', shadowHex: '#06030a', hiHex: '#3b1d5e', bank: 'dark' },
  violetRim:{ baseHex: '#c084fc', shadowHex: '#6b21a8', hiHex: '#f5d0fe', bank: 'glow', emissive: true },
  eyeGlow:  { baseHex: '#e879f9', shadowHex: '#9333ea', hiHex: '#ffffff', bank: 'glow', emissive: true },
  batWing:  { baseHex: '#3b175e', shadowHex: '#120521', hiHex: '#9333ea', accentHex: '#d8b4fe', bank: 'wing', detailPattern: 'filigree' },
  smoke:    { baseHex: '#7e22ce', shadowHex: '#1e0b36', hiHex: '#d8b4fe', bank: 'flame' }
};

export function createPop3DRig() {
  const rig = createHumanoidSkeleton({
    pelvisY: 1.04, spineH: 0.16, chestH: 0.18, neckY: 0.24,
    shoulderX: 0.36, shoulderY: 0.14, upperArmL: 0.28, forearmL: 0.24,
    hipX: 0.12, thighL: 0.40, calfL: 0.40
  });
  const { bones, addSocket } = rig;

  // Obsidian dark shadow orb (zero legs!)
  const orb = makePartMesh(new THREE.SphereGeometry(0.41, 18, 14), POP_MATS.obsidian, 'POP_OBSIDIAN_ORB');
  orb.position.set(0, 0.14, 0);
  bones.chest.add(orb);

  // Glowing neon-violet crackling rim halo
  const auraRing = makePartMesh(new THREE.TorusGeometry(0.435, 0.026, 8, 28), POP_MATS.violetRim, 'POP_NEON_RIM');
  auraRing.position.set(0, 0.14, -0.01);
  bones.chest.add(auraRing);

  // Jagged spiky shadow-flame crown atop the dark sphere
  for (let i = 0; i < 9; i++) {
    const a = ((i - 4) / 4) * 1.15;
    const h = 0.22 + (i % 2 === 0 ? 0.12 : 0.02);
    const spike = makePartMesh(new THREE.ConeGeometry(0.062, h, 5), i % 2 === 0 ? POP_MATS.violetRim : POP_MATS.batWing, `POP_FLAME_SPIKE_${i}`);
    spike.position.set(Math.sin(a) * 0.30, 0.50 + Math.cos(a) * 0.08, -0.02 + (i % 3 - 1) * 0.04);
    spike.rotation.z = -a * 0.92;
    bones.head.add(spike);
  }

  // Fierce slanted neon-violet eyes + jagged frowning grimace mouth on +Z face
  for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
    const eye = makePartMesh(
      createExtrudedGeo([[0, -0.03], [sgn * 0.14, 0.055], [sgn * 0.11, -0.045]], 0.035, 0.005),
      POP_MATS.eyeGlow, `POP_ANGRY_EYE_${side}`, { forceGlyph: '@' }
    );
    eye.position.set(sgn * 0.055, 0.17, 0.38);
    bones.chest.add(eye);
  }
  const frownCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.15, 0.015, 0.385),
    new THREE.Vector3(-0.06, 0.058, 0.405),
    new THREE.Vector3(0.06, 0.058, 0.405),
    new THREE.Vector3(0.15, 0.015, 0.385)
  ]);
  bones.chest.add(makePartMesh(new THREE.TubeGeometry(frownCurve, 10, 0.020, 6, false), POP_MATS.violetRim, 'POP_FROWN_MOUTH'));

  // Spiky Dark Purple Bat Wings attached to upper_arm_R / upper_arm_L
  for (const [sgn, side, armBone, handBone] of [
    [-1, 'R', bones.upper_arm_R, bones.weapon_R],
    [1,  'L', bones.upper_arm_L, bones.weapon_L]
  ]) {
    const membrane = makePartMesh(
      createExtrudedGeo([
        [0, 0.12], [sgn * 0.52, 0.44], [sgn * 0.46, 0.18],
        [sgn * 0.62, 0.04], [sgn * 0.42, -0.12], [sgn * 0.50, -0.30], [sgn * 0.14, -0.18]
      ], 0.024, 0.006),
      POP_MATS.batWing, `POP_BAT_WING_${side}`
    );
    membrane.position.set(sgn * 0.06, 0.14, -0.08);
    membrane.rotation.y = -sgn * 0.24;
    armBone.add(membrane);

    for (let s = 0; s < 3; s++) {
      const rib = makePartMesh(new THREE.CylinderGeometry(0.014, 0.022, 0.46 - s * 0.06, 6), POP_MATS.violetRim, `POP_WING_RIB_${side}_${s}`);
      rib.position.set(sgn * 0.26, 0.22 - s * 0.15, -0.07);
      rib.rotation.z = sgn * (-1.15 - s * 0.34);
      armBone.add(rib);
    }

    const shard = makePartMesh(new THREE.OctahedronGeometry(0.078, 0), POP_MATS.eyeGlow, `POP_SHARD_MOTE_${side}`);
    shard.scale.set(0.75, 1.35, 0.75);
    shard.position.set(sgn * 0.24, 0.22, 0.12);
    handBone.add(shard);
  }

  // Wispy tapering violet shadow-smoke tail swirling underneath Pop's orb
  const tailMain = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.12, -0.02),
    new THREE.Vector3(-0.14, -0.36, 0.04),
    new THREE.Vector3(0.12, -0.58, -0.04),
    new THREE.Vector3(-0.08, -0.82, 0.02),
    new THREE.Vector3(0.04, -0.96, 0)
  ]);
  bones.pelvis.add(makePartMesh(new THREE.TubeGeometry(tailMain, 14, 0.095, 7, false), POP_MATS.smoke, 'POP_SMOKE_TAIL'));
  for (let i = 0; i < 4; i++) {
    const sgn = i % 2 === 0 ? -1 : 1;
    const curl = makePartMesh(new THREE.ConeGeometry(0.075 - i * 0.012, 0.26, 6), POP_MATS.violetRim, `POP_SMOKE_WISP_${i}`);
    curl.position.set(sgn * (0.28 - i * 0.04), -0.18 - i * 0.14, 0.04);
    curl.rotation.z = sgn * (0.65 + i * 0.18);
    bones.pelvis.add(curl);
  }

  addSocket('GROUND_ANCHOR', rig.rootGroup, 0, 0, 0);
  addSocket('CHEST_CORE', bones.chest, 0, 0.14, 0.36);
  addSocket('CROWN_APEX', bones.head, 0, 0.74, 0);
  addSocket('WEAPON_TIP_R', bones.weapon_R, -0.24, 0.22, 0.16);
  addSocket('HAND_CAST_L', bones.weapon_L, 0.24, 0.22, 0.16);
  addSocket('BACK_WING_L', bones.upper_arm_L, 0.56, 0.26, -0.12);
  addSocket('BACK_WING_R', bones.upper_arm_R, -0.56, 0.26, -0.12);

  bones.chest.rotation.x = 0.06;
  captureRestPose(rig);
  return rig;
}

export function applyPopPose3D(rig, atkId, fi) {
  const f = clampFrame(fi);
  const batOsc = Math.sin((f / 15) * Math.PI * 4) * 0.44;
  const wind = [0, 0.26, 0.52, 0.78, 0.94, 1.0, 0.92, 0.20, 0, 0, 0, 0, 0, 0, 0, 0][f];
  const slam = [0, 0, 0, 0, 0, 0, 0.30, 0.94, 1.0, 0.88, 0.58, 0.32, 0.14, 0.04, 0, 0][f];
  let p = { liftY: 0.16 + Math.sin(f * 0.45) * 0.07 };
  if (atkId === 'A01') {
    p = { liftY: 0.18 + slam * 0.08, lungeZ: -wind * 0.14 + slam * 0.38, spinePitch: -wind * 0.18 + slam * 0.32, armROut: -wind * 0.3 + slam * 0.65, armLOut: -wind * 0.3 + slam * 0.65 };
  } else if (atkId === 'A02') {
    p = { liftY: 0.22, lungeZ: Math.sin(f * 0.44) * 0.34, spineYaw: (f / 15) * Math.PI * 2, armROut: batOsc, armLOut: batOsc };
  } else if (atkId === 'A03') {
    p = { liftY: 0.24 + slam * 0.14, spinePitch: -wind * 0.24 + slam * 0.28, armROut: -wind * 0.42 + slam * 0.78, armLOut: -wind * 0.42 + slam * 0.78 };
  } else if (atkId === 'A04' || atkId === 'A05' || atkId === 'A06') {
    p = { liftY: 0.20 + Math.sin(f * 0.55) * 0.12, spineYaw: Math.cos(f * 0.55) * 0.48, pelvisRoll: Math.sin(f * 0.55) * 0.22, armROut: batOsc, armLOut: batOsc };
  } else {
    p = { liftY: 0.20 + wind * 0.26 - slam * 0.12, lungeZ: -wind * 0.18 + slam * 0.46, spinePitch: -wind * 0.32 + slam * 0.42, armROut: -wind * 0.45 + slam * 0.86, armLOut: -wind * 0.45 + slam * 0.86 };
  }
  applyAnatomicalPose(rig, p);
}

/* ============================================================================
 * 3. BANANA QUEEN — Tall Regal Human Sovereign in Pleated Crimson-Gold Gown
 * ============================================================================ */
const BQUEEN_MATS = {
  skin:     { baseHex: '#ebd1be', shadowHex: '#9d7660', hiHex: '#fff5ec', bank: 'skin' },
  eyeGold:  { baseHex: '#fde047', shadowHex: '#ca8a04', hiHex: '#ffffff', bank: 'glow', emissive: true },
  blonde:   { baseHex: '#e6b84c', shadowHex: '#7c5312', hiHex: '#fef3c7', accentHex: '#fde68a', bank: 'hair', detailPattern: 'hair_waves' },
  gown:     { baseHex: '#5a1e2e', shadowHex: '#250912', hiHex: '#9a3b52', accentHex: '#eab308', bank: 'cloth', detailPattern: 'pleats' },
  bodice:   { baseHex: '#3f1523', shadowHex: '#1b070e', hiHex: '#7c2b44', accentHex: '#facc15', bank: 'armor', detailPattern: 'filigree' },
  gold:     { baseHex: '#eab308', shadowHex: '#854d0e', hiHex: '#fef08a', accentHex: '#ffffff', bank: 'gold' },
  banana:   { baseHex: '#facc15', shadowHex: '#a16207', hiHex: '#fef9c3', bank: 'gold', emissive: true }
};

export function createBananqueen3DRig() {
  const rig = createHumanoidSkeleton({
    pelvisY: 1.16, spineH: 0.20, chestH: 0.25, neckY: 0.25,
    shoulderX: 0.22, shoulderY: 0.21, upperArmL: 0.35, forearmL: 0.33,
    hipX: 0.105, thighL: 0.58, calfL: 0.56
  });
  const { bones, addSocket } = rig;

  // Tall Floor-Length Flared Pleated Ballgown Skirt (overlapping sculpted drape + lathe inner bell)
  const innerGown = makePartMesh(
    createUpwardLatheGeo([[0, 0.56], [0.22, 0.44], [0.55, 0.29], [0.85, 0.17], [1, 0.135]], 1.14, 16, 1.06, 0.92),
    BQUEEN_MATS.gown, 'BQ_GOWN_CORE'
  );
  innerGown.position.set(0, -1.14, 0);
  bones.pelvis.add(innerGown);

  // Flowing front/side/back pleated gown drape panels for dramatic silhouette
  bones.skirt_back.add(makePartMesh(
    createCurvedPanelGeo((v) => 0.36 + v * 0.72, (v) => -0.02 - v * 0.24, () => 0, 1.12, 8, 5, 0.08),
    BQUEEN_MATS.gown, 'BQ_GOWN_TRAIN_BACK'
  ));
  for (const [sgn, side, sb] of [[-1, 'R', bones.skirt_R], [1, 'L', bones.skirt_L]]) {
    sb.add(makePartMesh(
      createCurvedPanelGeo((v) => 0.26 + v * 0.42, (v) => -0.01 - v * 0.08, (v) => sgn * (0.04 + v * 0.22), 1.08, 7, 4, 0.05),
      BQUEEN_MATS.gown, `BQ_GOWN_PANEL_${side}`
    ));
  }

  // Ornate Gold-Filigreed Corset Bodice & Royal Gold Waist Belt
  const corset = makePartMesh(
    createUpwardLatheGeo([[0, 0.125], [0.35, 0.132], [0.75, 0.185], [1, 0.140]], 0.36, 14, 1.10, 0.82),
    BQUEEN_MATS.bodice, 'BQ_CORSET_BODICE'
  );
  corset.position.set(0, -0.03, 0);
  bones.chest.add(corset);
  const waistSash = makePartMesh(new THREE.TorusGeometry(0.142, 0.024, 7, 16), BQUEEN_MATS.gold, 'BQ_GOLD_BELT');
  waistSash.rotation.x = Math.PI * 0.5;
  waistSash.scale.set(1.08, 0.82, 1.0);
  waistSash.position.set(0, 0.05, 0);
  bones.pelvis.add(waistSash);
  const beltGem = makePartMesh(new THREE.OctahedronGeometry(0.045, 0), BQUEEN_MATS.banana, 'BQ_WAIST_BROOCH');
  beltGem.scale.set(0.9, 1.3, 0.5);
  beltGem.position.set(0, 0.05, 0.135);
  bones.pelvis.add(beltGem);

  // Sculpted Royal Pauldron Collar & Jeweled Gold Gorget
  const gorget = makePartMesh(new THREE.TorusGeometry(0.155, 0.022, 6, 14), BQUEEN_MATS.gold, 'BQ_ROYAL_COLLAR');
  gorget.rotation.x = Math.PI * 0.5;
  gorget.position.set(0, 0.26, 0.01);
  bones.chest.add(gorget);
  for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
    const sh = makePartMesh(new THREE.SphereGeometry(0.105, 9, 7, 0, Math.PI * 2, 0, Math.PI * 0.55), BQUEEN_MATS.bodice, `BQ_PAULDRON_${side}`);
    sh.scale.set(1.22, 0.68, 0.94);
    sh.position.set(sgn * 0.21, 0.23, 0);
    bones.chest.add(sh);
  }

  // Slender Royal Neck, Sculpted Regal Face, Long Billowing Blonde Hair & 5-Peak Crown
  bones.neck.add(makePartMesh(createUpwardLatheGeo([[0, 0.052], [0.5, 0.045], [1, 0.048]], 0.15, 8), BQUEEN_MATS.skin, 'BQ_NECK'));
  buildSculptedHeadParts(bones.head, BQUEEN_MATS.skin, BQUEEN_MATS.eyeGold, 'BQ', 0.80);

  // Full Blonde Hair Shell + Flowing Side Locks + Long Cascading Back Mane
  const hairCap = makePartMesh(new THREE.SphereGeometry(0.145, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.65), BQUEEN_MATS.blonde, 'BQ_HAIR_CAP');
  hairCap.scale.set(1.06, 1.08, 1.08);
  hairCap.position.set(0, 0.15, -0.018);
  hairCap.rotation.x = -0.25;
  bones.head.add(hairCap);
  for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
    const sideLock = makePartMesh(
      createCurvedPanelGeo((v) => 0.12 - v * 0.03, (v) => 0.03 - v * 0.08, (v) => sgn * (0.14 + Math.sin(v * 3.1) * 0.04), 0.58, 6, 3, 0.03),
      BQUEEN_MATS.blonde, `BQ_HAIR_SIDE_${side}`
    );
    sideLock.position.set(0, 0.16, 0.02);
    bones.head.add(sideLock);
  }
  bones.hair_root.add(makePartMesh(
    createCurvedPanelGeo((v) => 0.30 + v * 0.26, (v) => -0.02 - v * 0.18, () => 0, 0.42, 6, 4, 0.06),
    BQUEEN_MATS.blonde, 'BQ_HAIR_MANE_TOP'
  ));
  bones.hair_mid.add(makePartMesh(
    createCurvedPanelGeo((v) => 0.48 + v * 0.12, (v) => -0.02 - v * 0.14, () => 0, 0.46, 6, 4, 0.06),
    BQUEEN_MATS.blonde, 'BQ_HAIR_MANE_MID'
  ));
  bones.hair_tip.add(makePartMesh(
    createCurvedPanelGeo((v) => 0.54 * (1 - v * 0.48), (v) => -0.02 - v * 0.12, () => 0, 0.40, 5, 4, 0.04),
    BQUEEN_MATS.blonde, 'BQ_HAIR_MANE_TIP'
  ));

  // Tall 5-Peak Jeweled Golden Crown
  const crownBase = makePartMesh(new THREE.CylinderGeometry(0.145, 0.132, 0.095, 12), BQUEEN_MATS.gold, 'BQ_CROWN_RING');
  crownBase.position.set(0, 0.29, 0);
  bones.head.add(crownBase);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const h = i === 0 ? 0.22 : 0.16;
    const peak = makePartMesh(new THREE.ConeGeometry(0.034, h, 5), BQUEEN_MATS.gold, `BQ_CROWN_PEAK_${i}`);
    peak.position.set(Math.sin(a) * 0.125, 0.36 + (i === 0 ? 0.025 : 0), Math.cos(a) * 0.125);
    bones.head.add(peak);
  }

  addSculptedHumanLimbs(bones, {
    upperArm: BQUEEN_MATS.bodice,
    forearm: BQUEEN_MATS.bodice,
    trim: BQUEEN_MATS.gold,
    skin: BQUEEN_MATS.skin,
    legs: BQUEEN_MATS.gown,
    boots: BQUEEN_MATS.gold
  }, 'BQ', {
    upperArmL: 0.35, forearmL: 0.33, thighL: 0.58, calfL: 0.56,
    armScale: 0.86, legScale: 0.88, includeLegs: false
  });

  // Iconic Long Curved Crescent Golden Banana Sceptre-Blade in Right Hand (weapon_R)
  const sceptre = new THREE.Group();
  sceptre.position.set(0, 0.0, 0.04);
  sceptre.add(makePartMesh(new THREE.CylinderGeometry(0.020, 0.024, 0.56, 8), BQUEEN_MATS.bodice, 'BQ_SCEPTRE_HILT'));
  const guard = makePartMesh(new THREE.TorusGeometry(0.085, 0.020, 6, 12), BQUEEN_MATS.gold, 'BQ_SCEPTRE_GUARD');
  guard.position.set(0, 0.18, 0);
  sceptre.add(guard);
  const crescentArc = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.22, 0),
    new THREE.Vector3(-0.16, 0.48, 0.04),
    new THREE.Vector3(-0.22, 0.84, 0.02),
    new THREE.Vector3(-0.04, 1.14, 0)
  ]);
  sceptre.add(makePartMesh(new THREE.TubeGeometry(crescentArc, 14, 0.048, 8, false), BQUEEN_MATS.banana, 'BQ_BANANA_CRESCENT'));
  const tip = makePartMesh(new THREE.ConeGeometry(0.042, 0.16, 6), BQUEEN_MATS.banana, 'BQ_BANANA_TIP');
  tip.position.set(-0.01, 1.19, 0);
  tip.rotation.z = -0.58;
  sceptre.add(tip);
  bones.weapon_R.add(sceptre);

  // Left hand poised regal casting pose + resting sword stance
  bones.upper_arm_R.rotation.set(-0.34, 0.10, -0.32);
  bones.forearm_R.rotation.set(-0.56, 0, 0);
  bones.upper_arm_L.rotation.set(-0.68, -0.18, 0.34);
  bones.forearm_L.rotation.set(-0.88, 0, 0);

  addSocket('GROUND_ANCHOR', rig.rootGroup, 0, 0, 0);
  addSocket('CHEST_CORE', bones.chest, 0, 0.16, 0.18);
  addSocket('CROWN_APEX', bones.head, 0, 0.48, 0.02);
  addSocket('WEAPON_TIP_R', sceptre, -0.02, 1.24, 0);
  addSocket('HAND_CAST_L', bones.hand_L, 0, -0.02, 0.06);
  addSocket('BACK_WING_L', bones.chest, 0.32, 0.22, -0.18);
  addSocket('BACK_WING_R', bones.chest, -0.32, 0.22, -0.18);

  captureRestPose(rig);
  return rig;
}

/* ============================================================================
 * 4. HOLLOW WARDEN — Tall Split Asymmetric Hooded Wraith (Lantern +X, Broadsword -X)
 * ============================================================================ */
const WARDEN_MATS = {
  boneLeft:   { baseHex: '#9ba3ab', shadowHex: '#434a52', hiHex: '#dbe2e8', accentHex: '#cbd5e1', bank: 'cloth', detailPattern: 'pleats' },
  barkRight:  { baseHex: '#84654d', shadowHex: '#3c2a1d', hiHex: '#bc9677', accentHex: '#d6b496', bank: 'cloth', detailPattern: 'pleats' },
  voidCowl:   { baseHex: '#151922', shadowHex: '#06080c', hiHex: '#334155', bank: 'dark' },
  eyePale:    { baseHex: '#fef08a', shadowHex: '#ca8a04', hiHex: '#ffffff', bank: 'glow', emissive: true },
  mistBlue:   { baseHex: '#6e8ea8', shadowHex: '#2f4558', hiHex: '#a5c4dc', bank: 'wing', detailPattern: 'hair_waves' },
  iron:       { baseHex: '#525b66', shadowHex: '#1e242b', hiHex: '#94a3b8', bank: 'metal' },
  rustBlade:  { baseHex: '#9a8b7d', shadowHex: '#4a3d33', hiHex: '#d6cabd', accentHex: '#785a44', bank: 'metal', detailPattern: 'blade_runes' },
  lanternGlow:{ baseHex: '#fde68a', shadowHex: '#d97706', hiHex: '#ffffff', bank: 'glow', emissive: true }
};

export function createHollowWarden3DRig() {
  const rig = createHumanoidSkeleton({
    pelvisY: 1.24, spineH: 0.24, chestH: 0.28, neckY: 0.28,
    shoulderX: 0.24, shoulderY: 0.23, upperArmL: 0.40, forearmL: 0.38,
    hipX: 0.11, thighL: 0.60, calfL: 0.60
  });
  const { bones, addSocket } = rig;

  // Split Asymmetric Tattered Torso: -X cool bone-grey / +X warm bark-brown
  const coreVoid = makePartMesh(
    createUpwardLatheGeo([[0, 0.12], [0.5, 0.15], [1, 0.12]], 0.56, 10, 0.96, 0.78),
    WARDEN_MATS.voidCowl, 'HW_VOID_CORE'
  );
  coreVoid.position.set(0, -0.22, 0);
  bones.chest.add(coreVoid);

  for (const [sgn, side, mat] of [[-1, 'R', WARDEN_MATS.boneLeft], [1, 'L', WARDEN_MATS.barkRight]]) {
    // Tattered upper wrap
    const wrap = makePartMesh(new THREE.BoxGeometry(0.18, 0.40, 0.24), mat, `HW_CHEST_HALF_${side}`);
    wrap.position.set(sgn * 0.085, 0.12, 0.01);
    bones.chest.add(wrap);

    // Jagged shredded shoulder rags
    for (let t = 0; t < 3; t++) {
      const strip = makePartMesh(
        createCurvedPanelGeo((v) => 0.16 - v * 0.09, (v) => -0.02 - v * 0.10, (v) => sgn * (0.04 + v * 0.10), 0.46 + t * 0.08, 5, 3, 0.03),
        mat, `HW_SHOULDER_TATTER_${side}_${t}`
      );
      strip.position.set(sgn * (0.14 + t * 0.045), 0.28, -0.02 + t * 0.04);
      bones.chest.add(strip);
    }

    // Long split ragged cloak tatters descending to ankles
    const cloakHalf = makePartMesh(
      createCurvedPanelGeo((v) => 0.22 + v * 0.20, (v) => -0.06 - v * 0.16, (v) => sgn * (0.04 + v * 0.12), 1.32, 8, 4, 0.06),
      mat, `HW_CLOAK_HALF_${side}`
    );
    cloakHalf.position.set(sgn * 0.09, 0.26, -0.04);
    bones.chest.add(cloakHalf);

    // Shredded front skirt ribbons
    for (let r = 0; r < 3; r++) {
      const ribbon = makePartMesh(
        createCurvedPanelGeo((v) => 0.11 * (1 - v * 0.55), (v) => 0.04 - v * 0.06, () => 0, 0.88 + r * 0.08, 6, 2, 0.02),
        mat, `HW_TATTER_RIBBON_${side}_${r}`
      );
      ribbon.position.set(sgn * (0.06 + r * 0.065), 0.04, 0.10 - r * 0.03);
      bones.pelvis.add(ribbon);
    }
  }

  // Pointed Ragged Split Hood + Deep Shadowed Cowl + Twin Pale-Yellow Glowing Eyes (NO horns!)
  const cowlShadow = makePartMesh(new THREE.SphereGeometry(0.145, 10, 8), WARDEN_MATS.voidCowl, 'HW_COWL_SHADOW');
  cowlShadow.scale.set(0.86, 1.16, 0.94);
  cowlShadow.position.set(0, 0.12, 0.02);
  bones.head.add(cowlShadow);

  for (const [sgn, side, mat] of [[-1, 'R', WARDEN_MATS.boneLeft], [1, 'L', WARDEN_MATS.barkRight]]) {
    const eye = makePartMesh(new THREE.SphereGeometry(0.028, 7, 5), WARDEN_MATS.eyePale, `HW_EYE_${side}`, { forceGlyph: '@' });
    eye.scale.set(1.15, 0.85, 0.65);
    eye.position.set(sgn * 0.046, 0.135, 0.142);
    bones.head.add(eye);

    const hoodSide = makePartMesh(
      createCurvedPanelGeo((v) => 0.16 + v * 0.08, (v) => 0.06 - v * 0.18, (v) => sgn * (0.04 + v * 0.08), 0.38, 5, 3, 0.05),
      mat, `HW_HOOD_DRAPE_${side}`
    );
    hoodSide.position.set(sgn * 0.03, 0.34, 0.02);
    bones.head.add(hoodSide);
  }
  const hoodPeak = makePartMesh(new THREE.ConeGeometry(0.16, 0.28, 7), WARDEN_MATS.boneLeft, 'HW_HOOD_PEAK');
  hoodPeak.position.set(0, 0.33, -0.02);
  hoodPeak.rotation.x = -0.18;
  bones.head.add(hoodPeak);

  // Swirling Dusty-Blue Spectral Mist Wisps at Feet
  for (let m = 0; m < 6; m++) {
    const a = (m / 6) * Math.PI * 2 + 0.25;
    const wisp = makePartMesh(new THREE.ConeGeometry(0.11, 0.36, 6), WARDEN_MATS.mistBlue, `HW_SPECTRAL_MIST_${m}`);
    wisp.position.set(Math.cos(a) * 0.28, 0.18, Math.sin(a) * 0.22);
    wisp.rotation.z = -Math.cos(a) * 0.42;
    wisp.rotation.x = Math.sin(a) * 0.30;
    rig.rootGroup.add(wisp);
  }

  addSculptedHumanLimbs(bones, {
    upperArm: WARDEN_MATS.boneLeft,
    upperArmL: WARDEN_MATS.barkRight,
    forearm: WARDEN_MATS.boneLeft,
    forearmL: WARDEN_MATS.barkRight,
    trim: WARDEN_MATS.voidCowl,
    skin: WARDEN_MATS.voidCowl,
    thigh: WARDEN_MATS.voidCowl,
    calf: WARDEN_MATS.mistBlue,
    boots: WARDEN_MATS.voidCowl
  }, 'HW', {
    upperArmL: 0.40, forearmL: 0.38, thighL: 0.60, calfL: 0.60,
    armScale: 0.84, legScale: 0.82, includeCuffRings: false
  });

  // Rusted Straight Broadsword angled downward in Right Hand (weapon_R)
  const sword = new THREE.Group();
  sword.position.set(0, -0.02, 0.04);
  sword.rotation.x = 1.95; // angled downward & slightly forward as in hollowwarden-idle.png
  sword.add(makePartMesh(new THREE.CylinderGeometry(0.020, 0.024, 0.24, 7), WARDEN_MATS.voidCowl, 'HW_SWORD_HILT'));
  const crossguard = makePartMesh(new THREE.BoxGeometry(0.24, 0.036, 0.045), WARDEN_MATS.rustBlade, 'HW_SWORD_GUARD');
  crossguard.position.set(0, 0.11, 0);
  sword.add(crossguard);
  const blade = makePartMesh(
    createExtrudedGeo([[-0.045, 0], [0.045, 0], [0.036, 0.82], [0, 1.02], [-0.036, 0.82]], 0.024, 0.006),
    WARDEN_MATS.rustBlade, 'HW_SWORD_BLADE'
  );
  blade.position.set(0, 0.13, 0);
  sword.add(blade);
  bones.weapon_R.add(sword);

  // Ornate Iron Hanging Amber Lantern held aloft in Left Hand (weapon_L)
  const lantern = new THREE.Group();
  lantern.position.set(0.04, 0.02, 0.06);
  const chain = makePartMesh(new THREE.CylinderGeometry(0.012, 0.012, 0.20, 6), WARDEN_MATS.iron, 'HW_LANTERN_CHAIN');
  chain.position.set(0, -0.10, 0);
  lantern.add(chain);
  const cap = makePartMesh(new THREE.ConeGeometry(0.11, 0.10, 6), WARDEN_MATS.iron, 'HW_LANTERN_CAP');
  cap.position.set(0, -0.18, 0);
  lantern.add(cap);
  const core = makePartMesh(new THREE.OctahedronGeometry(0.095, 0), WARDEN_MATS.lanternGlow, 'HW_LANTERN_FLAME');
  core.scale.set(0.85, 1.35, 0.85);
  core.position.set(0, -0.32, 0);
  lantern.add(core);
  const base = makePartMesh(new THREE.CylinderGeometry(0.085, 0.065, 0.05, 6), WARDEN_MATS.iron, 'HW_LANTERN_BASE');
  base.position.set(0, -0.45, 0);
  lantern.add(base);
  bones.weapon_L.add(lantern);

  // Natural wraith silhouette stance: left arm lifted holding lantern, right sword lowered
  bones.upper_arm_L.rotation.set(-1.35, 0, 0.24);
  bones.forearm_L.rotation.set(-0.92, 0, 0);
  bones.upper_arm_R.rotation.set(-0.18, 0, -0.22);
  bones.forearm_R.rotation.set(-0.28, 0, 0);

  addSocket('GROUND_ANCHOR', rig.rootGroup, 0, 0, 0);
  addSocket('CHEST_CORE', bones.chest, 0, 0.16, 0.18);
  addSocket('CROWN_APEX', bones.head, 0, 0.44, -0.02);
  addSocket('WEAPON_TIP_R', sword, 0, 1.14, 0);
  addSocket('HAND_CAST_L', lantern, 0, -0.32, 0);
  addSocket('BACK_WING_L', bones.chest, 0.34, 0.24, -0.18);
  addSocket('BACK_WING_R', bones.chest, -0.34, 0.24, -0.18);

  captureRestPose(rig);
  return rig;
}

export function applyHollowWardenPose3D(rig, atkId, fi) {
  // EXCEL_SLOT_TBD stub across all 7 slots: eerie breathing + gentle lantern raise/sway
  void atkId;
  applyIdleBreathingStubPose(rig, fi, { rFwd: 0.04, rOut: 0.05, rBend: 0.08, lFwd: 0.08, lOut: 0.06, lBend: 0.08 });
}

/* ============================================================================
 * 5. GARGANTUA — Colossal Craggy Sandstone Boulder Golem (NO magma/horns/tail!)
 * ============================================================================ */
const GARG_MATS = {
  sandstone:{ baseHex: '#b4957c', shadowHex: '#594538', hiHex: '#e6d1be', accentHex: '#cbb29b', bank: 'armor', detailPattern: 'filigree' },
  cragDark: { baseHex: '#6c5648', shadowHex: '#2c221b', hiHex: '#9d8371', bank: 'armor' },
  crevice:  { baseHex: '#231b16', shadowHex: '#0b0806', hiHex: '#4b3b30', bank: 'dark' },
  eyeGlint: { baseHex: '#d6a468', shadowHex: '#785020', hiHex: '#fef3c7', bank: 'glow', emissive: true },
  leather:  { baseHex: '#433328', shadowHex: '#1d1510', hiHex: '#705848', bank: 'cloth', detailPattern: 'pleats' }
};

export function createGargantua3DRig() {
  const rig = createHumanoidSkeleton({
    pelvisY: 1.00, spineH: 0.22, chestH: 0.34, neckY: 0.16,
    shoulderX: 0.44, shoulderY: 0.24, upperArmL: 0.44, forearmL: 0.44,
    hipX: 0.21, thighL: 0.50, calfL: 0.48
  });
  const { bones, addSocket } = rig;

  // Massive hunched craggy sandstone torso & sculpted pectoral boulder plates
  const waist = makePartMesh(new THREE.DodecahedronGeometry(0.29, 0), GARG_MATS.cragDark, 'GARG_WAIST_ROCK');
  waist.scale.set(1.18, 0.92, 0.92);
  waist.position.set(0, 0.08, 0);
  bones.pelvis.add(waist);

  const chestMain = makePartMesh(new THREE.DodecahedronGeometry(0.42, 0), GARG_MATS.sandstone, 'GARG_CHEST_BOULDER');
  chestMain.scale.set(1.26, 0.98, 0.94);
  chestMain.position.set(0, 0.14, 0.02);
  bones.chest.add(chestMain);

  // Twin bulging boulder pectoral plates + sculpted craggy trap blocks forming flat broad shoulder horizon
  for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
    const pec = makePartMesh(new THREE.DodecahedronGeometry(0.24, 0), GARG_MATS.sandstone, `GARG_PEC_${side}`);
    pec.scale.set(1.06, 0.88, 0.72);
    pec.position.set(sgn * 0.20, 0.18, 0.22);
    bones.chest.add(pec);

    const trap = makePartMesh(new THREE.DodecahedronGeometry(0.22, 0), GARG_MATS.cragDark, `GARG_TRAP_${side}`);
    trap.scale.set(1.15, 0.72, 0.95);
    trap.position.set(sgn * 0.28, 0.32, -0.02);
    bones.chest.add(trap);

    const deltoid = makePartMesh(new THREE.DodecahedronGeometry(0.24, 0), GARG_MATS.sandstone, `GARG_BOULDER_SHLDR_${side}`);
    deltoid.scale.set(1.08, 0.96, 1.02);
    deltoid.position.set(sgn * 0.46, 0.24, 0.0);
    bones.chest.add(deltoid);
  }

  // Sunken craggy head nestled deeply between flat boulder shoulders (NO neck, NO horns!)
  const headCrag = makePartMesh(new THREE.DodecahedronGeometry(0.18, 0), GARG_MATS.cragDark, 'GARG_SUNKEN_HEAD');
  headCrag.scale.set(1.08, 0.86, 0.98);
  headCrag.position.set(0, 0.02, 0.08);
  bones.head.add(headCrag);
  const brow = makePartMesh(new THREE.BoxGeometry(0.22, 0.065, 0.14), GARG_MATS.sandstone, 'GARG_BROW_RIDGE');
  brow.position.set(0, 0.08, 0.15);
  bones.head.add(brow);
  const eyeHollow = makePartMesh(new THREE.BoxGeometry(0.16, 0.055, 0.08), GARG_MATS.crevice, 'GARG_EYE_CREVICE');
  eyeHollow.position.set(0, 0.03, 0.16);
  bones.head.add(eyeHollow);
  for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
    const eye = makePartMesh(new THREE.SphereGeometry(0.022, 6, 5), GARG_MATS.eyeGlint, `GARG_EYE_${side}`);
    eye.position.set(sgn * 0.052, 0.03, 0.195);
    bones.head.add(eye);
  }

  // Shredded dark leather loincloth hanging between massive boulder legs
  const loinFront = makePartMesh(
    createCurvedPanelGeo((v) => 0.34 * (1 - v * 0.42), (v) => 0.16 - v * 0.02, () => 0, 0.46, 5, 3, 0.04),
    GARG_MATS.leather, 'GARG_LOINCLOTH_FRONT'
  );
  loinFront.position.set(0, 0.02, 0.06);
  bones.pelvis.add(loinFront);
  const loinBack = makePartMesh(
    createCurvedPanelGeo((v) => 0.36 * (1 - v * 0.36), (v) => -0.16 - v * 0.02, () => 0, 0.44, 5, 3, 0.04),
    GARG_MATS.leather, 'GARG_LOINCLOTH_BACK'
  );
  loinBack.position.set(0, 0.02, -0.04);
  bones.pelvis.add(loinBack);

  // Massive Multi-Faceted Boulder Arms, Fists & Pillar Legs
  for (const [side, uArm, fArm, hand, thigh, calf, foot] of [
    ['R', bones.upper_arm_R, bones.forearm_R, bones.hand_R, bones.thigh_R, bones.calf_R, bones.foot_R],
    ['L', bones.upper_arm_L, bones.forearm_L, bones.hand_L, bones.thigh_L, bones.calf_L, bones.foot_L]
  ]) {
    const bicep = makePartMesh(new THREE.DodecahedronGeometry(0.18, 0), GARG_MATS.cragDark, `GARG_BICEP_${side}`);
    bicep.scale.set(0.95, 1.38, 0.95);
    bicep.position.set(0, -0.20, 0);
    uArm.add(bicep);

    const forearm = makePartMesh(new THREE.DodecahedronGeometry(0.195, 0), GARG_MATS.sandstone, `GARG_FOREARM_${side}`);
    forearm.scale.set(1.02, 1.42, 1.02);
    forearm.position.set(0, -0.22, 0.02);
    fArm.add(forearm);

    const fist = makePartMesh(new THREE.DodecahedronGeometry(0.22, 0), GARG_MATS.sandstone, `GARG_BOULDER_FIST_${side}`);
    fist.scale.set(1.08, 1.05, 1.12);
    fist.position.set(0, -0.02, 0.04);
    hand.add(fist);

    const thCrag = makePartMesh(new THREE.DodecahedronGeometry(0.20, 0), GARG_MATS.sandstone, `GARG_THIGH_${side}`);
    thCrag.scale.set(0.96, 1.42, 0.98);
    thCrag.position.set(0, -0.24, 0.02);
    thigh.add(thCrag);

    const caCrag = makePartMesh(new THREE.DodecahedronGeometry(0.175, 0), GARG_MATS.cragDark, `GARG_CALF_${side}`);
    caCrag.scale.set(0.94, 1.44, 0.96);
    caCrag.position.set(0, -0.24, 0);
    calf.add(caCrag);

    const stFoot = makePartMesh(new THREE.DodecahedronGeometry(0.16, 0), GARG_MATS.sandstone, `GARG_FOOT_${side}`);
    stFoot.scale.set(1.05, 0.58, 1.42);
    stFoot.position.set(0, -0.02, 0.08);
    foot.add(stFoot);
  }

  // Dynamic boulder-golem heavy stride rest stance (right knee slightly lifted, heavy fists forward!)
  bones.upper_arm_R.rotation.set(-0.28, 0, -0.20);
  bones.forearm_R.rotation.set(-0.44, 0, 0);
  bones.upper_arm_L.rotation.set(-0.24, 0, 0.20);
  bones.forearm_L.rotation.set(-0.38, 0, 0);
  bones.thigh_R.rotation.set(-0.32, 0, -0.08);
  bones.calf_R.rotation.set(0.48, 0, 0);
  bones.thigh_L.rotation.set(0.08, 0, 0.08);
  bones.calf_L.rotation.set(0.08, 0, 0);

  addSocket('GROUND_ANCHOR', rig.rootGroup, 0, 0, 0);
  addSocket('CHEST_CORE', bones.chest, 0, 0.16, 0.34);
  addSocket('CROWN_APEX', bones.head, 0, 0.18, 0.06);
  addSocket('WEAPON_TIP_R', bones.hand_R, 0, -0.08, 0.18);
  addSocket('HAND_CAST_L', bones.hand_L, 0, -0.08, 0.18);
  addSocket('BACK_WING_L', bones.chest, 0.44, 0.28, -0.18);
  addSocket('BACK_WING_R', bones.chest, -0.44, 0.28, -0.18);

  captureRestPose(rig);
  return rig;
}

export function applyGargantuaPose3D(rig, atkId, fi) {
  applyCustom16FramePose(rig, atkId, fi, { heavy: true, spinA05: true });
}

export const STAGE2_WORST_PART1_REGISTRY = {
  pip: {
    bossId: 'pip',
    displayName: 'Pip (Duo)',
    excelFilled: 7,
    stubAttacks: [],
    camSpec: { target: [0, 1.24, 0], halfHeight: 1.18, elevationDeg: 11 },
    createRig: createPip3DRig,
    applyPose: applyPipPose3D
  },
  pop: {
    bossId: 'pop',
    displayName: 'Pop (Duo)',
    excelFilled: 7,
    stubAttacks: [],
    camSpec: { target: [0, 1.16, 0], halfHeight: 1.22, elevationDeg: 11 },
    createRig: createPop3DRig,
    applyPose: applyPopPose3D
  },
  bananqueen: {
    bossId: 'bananqueen',
    displayName: 'Banana Queen',
    excelFilled: 7,
    stubAttacks: [],
    camSpec: { target: [0, 1.06, 0], halfHeight: 1.32, elevationDeg: 13 },
    createRig: createBananqueen3DRig,
    applyPose: (rig, atkId, f) => applyCustom16FramePose(rig, atkId, f, { spinA02: false })
  },
  hollowwarden: {
    bossId: 'hollowwarden',
    displayName: 'Hollow Warden',
    excelFilled: 0,
    stubAttacks: ['A01', 'A02', 'A03', 'A04', 'A05', 'A06', 'A07'],
    camSpec: { target: [0, 1.18, 0], halfHeight: 1.44, elevationDeg: 13 },
    createRig: createHollowWarden3DRig,
    applyPose: applyHollowWardenPose3D
  },
  gargantua: {
    bossId: 'gargantua',
    displayName: 'Gargantua',
    excelFilled: 7,
    stubAttacks: [],
    camSpec: { target: [0, 1.02, 0], halfHeight: 1.32, elevationDeg: 13 },
    createRig: createGargantua3DRig,
    applyPose: applyGargantuaPose3D
  }
};
