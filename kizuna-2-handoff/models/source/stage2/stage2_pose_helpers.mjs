/**
 * KIZUNA STAGE-2 BESPOKE POSE HELPERS (16-Frame True 3D Anatomical Pose Drivers)
 *
 * Strictly uses canonical applyAnatomicalPose() keys from kizuna_3d_skeletal_engine.mjs:
 *   lungeZ, liftY, shiftX, pelvisPitch, pelvisYaw, pelvisRoll,
 *   spinePitch, spineYaw, spineRoll, headYaw, headPitch, headRoll,
 *   armRFwd, armROut, armRTwist, elbowRBend, forearmRRoll, weaponRPitch, weaponRYaw, weaponRRoll,
 *   armLFwd, armLOut, armLTwist, elbowLBend, forearmLRoll, weaponLPitch, weaponLYaw, weaponLRoll,
 *   thighRFwd, thighROut, kneeRBend, thighLFwd, thighLOut, kneeLBend,
 *   cloakFlow, hairFlow, skirtFlare, wingFlap
 */
import * as THREE from 'three';
import { applyAnatomicalPose, makePartMesh, createTaperedLimbGeo } from '../../../scripts/lib/kizuna_3d_skeletal_engine.mjs';

export function clampFrame(fi) {
  return Math.max(0, Math.min(15, Math.round(fi || 0)));
}

export function addSculptedHumanLimbs(bones, mats, prefix, opts = {}) {
  const {
    upperArmL = 0.36, forearmL = 0.34, thighL = 0.56, calfL = 0.55,
    armScale = 1.0, legScale = 1.0,
    upperArmMatR = mats.upperArm || mats.primary,
    upperArmMatL = mats.upperArmL || mats.upperArm || mats.primary,
    forearmMatR = mats.forearm || mats.trim,
    forearmMatL = mats.forearmL || mats.forearm || mats.trim,
    handMat = mats.skin || mats.trim,
    thighMatR = mats.thigh || mats.legs || mats.primary,
    thighMatL = mats.thighL || mats.thigh || mats.legs || mats.primary,
    calfMatR = mats.calf || mats.boots || mats.dark,
    calfMatL = mats.calfL || mats.calf || mats.boots || mats.dark,
    bootMatR = mats.boots || mats.dark,
    bootMatL = mats.bootsL || mats.boots || mats.dark,
    includeLegs = true,
    includeCuffRings = true,
    includeKneePads = false,
    bootStyle = 'standard'
  } = opts;

  for (const [sgn, side, uArm, fArm, hand, uMat, fMat, tMat, cMat, bMat, thigh, calf, foot] of [
    [-1, 'R', bones.upper_arm_R, bones.forearm_R, bones.hand_R, upperArmMatR, forearmMatR, thighMatR, calfMatR, bootMatR, bones.thigh_R, bones.calf_R, bones.foot_R],
    [1,  'L', bones.upper_arm_L, bones.forearm_L, bones.hand_L, upperArmMatL, forearmMatL, thighMatL, calfMatL, bootMatL, bones.thigh_L, bones.calf_L, bones.foot_L]
  ]) {
    uArm.add(makePartMesh(
      createTaperedLimbGeo([[0, 0.068 * armScale], [0.42, 0.062 * armScale], [0.85, 0.052 * armScale], [1, 0.048 * armScale]], upperArmL, 9, 1.04, 1.08),
      uMat, `${prefix}_UPPER_ARM_${side}`
    ));
    fArm.add(makePartMesh(
      createTaperedLimbGeo([[0, 0.054 * armScale], [0.45, 0.052 * armScale], [0.85, 0.042 * armScale], [1, 0.038 * armScale]], forearmL, 9, 1.04, 1.08),
      fMat, `${prefix}_FOREARM_${side}`
    ));
    if (includeCuffRings) {
      const cuff = makePartMesh(new THREE.TorusGeometry(0.050 * armScale, 0.014 * armScale, 6, 12), mats.trim || fMat, `${prefix}_CUFF_${side}`);
      cuff.rotation.x = Math.PI * 0.5;
      cuff.position.set(0, -forearmL * 0.86, 0);
      fArm.add(cuff);
    }
    const fist = makePartMesh(new THREE.SphereGeometry(0.048 * armScale, 8, 6), handMat, `${prefix}_HAND_${side}`);
    fist.scale.set(0.95, 1.12, 1.05);
    fist.position.set(0, 0, 0.01);
    hand.add(fist);

    if (includeLegs) {
      thigh.add(makePartMesh(
        createTaperedLimbGeo([[0, 0.094 * legScale], [0.42, 0.084 * legScale], [0.85, 0.068 * legScale], [1, 0.062 * legScale]], thighL, 10, 1.04, 1.08),
        tMat, `${prefix}_THIGH_${side}`
      ));
      calf.add(makePartMesh(
        createTaperedLimbGeo([[0, 0.068 * legScale], [0.35, 0.070 * legScale], [0.80, 0.052 * legScale], [1, 0.048 * legScale]], calfL, 10, 1.04, 1.08),
        cMat, `${prefix}_CALF_${side}`
      ));
      if (includeKneePads) {
        const knee = makePartMesh(new THREE.SphereGeometry(0.068 * legScale, 8, 6), mats.trim || cMat, `${prefix}_KNEE_${side}`);
        knee.scale.set(1.05, 1.15, 0.72);
        knee.position.set(0, 0.0, 0.056 * legScale);
        calf.add(knee);
      }
      if (bootStyle === 'chunky') {
        const shoe = makePartMesh(new THREE.BoxGeometry(0.16 * legScale, 0.11 * legScale, 0.30 * legScale), bMat, `${prefix}_BOOT_${side}`);
        shoe.position.set(0, -0.02, 0.08 * legScale);
        foot.add(shoe);
        const toe = makePartMesh(new THREE.SphereGeometry(0.086 * legScale, 8, 6), bMat, `${prefix}_BOOT_TOE_${side}`);
        toe.scale.set(1.02, 0.72, 1.18);
        toe.position.set(0, -0.025, 0.21 * legScale);
        foot.add(toe);
      } else if (bootStyle === 'greave') {
        const greave = makePartMesh(new THREE.BoxGeometry(0.14 * legScale, 0.10 * legScale, 0.27 * legScale), bMat, `${prefix}_BOOT_${side}`);
        greave.position.set(0, -0.02, 0.065 * legScale);
        foot.add(greave);
      } else {
        const boot = makePartMesh(new THREE.BoxGeometry(0.105 * legScale, 0.076 * legScale, 0.23 * legScale), bMat, `${prefix}_BOOT_${side}`);
        boot.position.set(0, -0.02, 0.055 * legScale);
        foot.add(boot);
      }
    }
    void sgn;
  }
}

export function applyIdleBreathingStubPose(rig, fi, opts = {}) {
  const f = clampFrame(fi);
  const ph = (f / 16) * Math.PI * 2;
  const breath = Math.sin(ph);
  const sway = Math.cos(ph);
  applyAnatomicalPose(rig, {
    liftY: (opts.floatBase || 0) + breath * 0.028,
    spinePitch: 0.03 + breath * 0.035,
    pelvisYaw: sway * 0.04,
    spineYaw: -sway * 0.05,
    armRFwd: (opts.rFwd ?? 0.12) + breath * 0.06,
    armROut: (opts.rOut ?? 0.08) + sway * 0.03,
    elbowRBend: opts.rBend ?? 0.34,
    armLFwd: (opts.lFwd ?? 0.20) - breath * 0.06,
    armLOut: (opts.lOut ?? 0.10) - sway * 0.03,
    elbowLBend: opts.lBend ?? 0.38,
    cloakFlow: 0.08 + breath * 0.08,
    hairFlow: 0.08 + sway * 0.06
  });
}

/**
 * Shared 7-attack choreography library parameterized per boss archetype so EVERY boss
 * has smooth, readable 16-frame silhouettes across F00..F15 with ZERO frozen joints.
 */
export function applyCustom16FramePose(rig, atkId, fi, cfg = {}) {
  const f = clampFrame(fi);
  const floatH = cfg.floatH || 0;
  const isCaster = !!cfg.caster;
  const isHeavy = !!cfg.heavy;
  const leftMain = !!cfg.leftMain; // e.g., Dreadnought's cannon on +X left arm!

  const w1 = [0, 0.30, 0.62, 0.90, 1.0, 0.94, 0.35, -0.82, -1.0, -0.88, -0.58, -0.32, -0.16, -0.06, 0, 0][f];
  const wind = Math.max(0, w1);
  const strike = Math.max(0, -w1);
  const ohkChg = [0, 0.18, 0.38, 0.56, 0.72, 0.86, 0.96, 1.0, 1.0, 0.95, 0.25, 0, 0, 0, 0, 0][f];
  const ohkRel = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0.25, 0.96, 1.0, 0.88, 0.58, 0.26, 0][f];
  const spinEnv = [0, 0.25, 0.55, 0.85, 1.0, 1.0, 0.98, 0.94, 0.88, 0.78, 0.62, 0.44, 0.26, 0.12, 0.04, 0][f];
  const slamEnv = [0, 0.28, 0.58, 0.88, 1.0, 0.96, 0.25, -0.92, -1.0, -0.88, -0.62, -0.36, -0.18, -0.06, 0, 0][f];
  const slamW = Math.max(0, slamEnv);
  const slamS = Math.max(0, -slamEnv);

  let p = { liftY: floatH };
  const sgnMain = leftMain ? -1 : 1;

  if (atkId === 'A01') {
    p = {
      liftY: floatH + strike * 0.05,
      lungeZ: -wind * 0.12 + strike * 0.30,
      pelvisYaw: sgnMain * (-wind * 0.36 + strike * 0.48),
      spineYaw: sgnMain * (-wind * 0.44 + strike * 0.56),
      spinePitch: -wind * 0.14 + strike * (isHeavy ? 0.34 : 0.24),
      armRFwd: leftMain ? (wind * 0.20 - strike * 0.22) : (isCaster ? (wind * 0.35 + strike * 1.15) : (-wind * 0.38 + strike * 1.18)),
      armROut: leftMain ? 0.14 : (wind * 0.48 - strike * 0.14),
      elbowRBend: leftMain ? 0.35 : (wind * 0.62 + strike * 0.12),
      armLFwd: leftMain ? (wind * 0.35 + strike * 1.20) : (wind * 0.24 - strike * 0.26),
      armLOut: leftMain ? (wind * 0.32 + strike * 0.10) : 0.18,
      elbowLBend: leftMain ? (wind * 0.38 + strike * 0.05) : 0.38,
      thighRFwd: strike * 0.36,
      kneeRBend: strike * 0.32,
      thighLFwd: -strike * 0.26,
      cloakFlow: strike * 0.55,
      hairFlow: wind * 0.25 + strike * 0.65,
      wingFlap: Math.sin(f * 0.65) * 0.32
    };
  } else if (atkId === 'A02') {
    p = {
      liftY: floatH + wind * 0.10 - strike * 0.06,
      lungeZ: -wind * 0.10 + strike * 0.24,
      pelvisYaw: sgnMain * (wind * 0.34 - strike * 0.42),
      spineYaw: cfg.spinA02 ? (spinEnv * Math.PI * 1.65) : (sgnMain * (wind * 0.42 - strike * 0.52)),
      spinePitch: -wind * 0.22 + strike * 0.36,
      armRFwd: wind * 1.25 + strike * 0.68,
      armROut: wind * 0.46 + strike * 0.36,
      elbowRBend: wind * 0.44 + 0.14,
      armLFwd: wind * 1.15 + strike * 0.72,
      armLOut: wind * 0.46 + strike * 0.36,
      elbowLBend: wind * 0.44 + 0.14,
      thighLFwd: strike * 0.34,
      kneeLBend: strike * 0.30,
      cloakFlow: strike * 0.62,
      hairFlow: strike * 0.70,
      skirtFlare: spinEnv * 0.36,
      wingFlap: spinEnv * 0.48
    };
  } else if (atkId === 'A03') {
    const radial = Math.sin((f / 15) * Math.PI);
    p = {
      liftY: floatH + radial * 0.14,
      pelvisYaw: Math.sin(f * 0.52) * 0.46 * spinEnv,
      spineYaw: Math.cos(f * 0.52) * 0.52 * spinEnv,
      spinePitch: -radial * 0.16,
      armRFwd: radial * 0.85,
      armROut: radial * 0.92,
      elbowRBend: 0.16,
      armLFwd: radial * 0.85,
      armLOut: radial * 0.92,
      elbowLBend: 0.16,
      thighRFwd: radial * 0.14,
      thighLFwd: -radial * 0.14,
      cloakFlow: radial * 0.58,
      hairFlow: radial * 0.64,
      skirtFlare: radial * 0.42,
      wingFlap: radial * 0.65
    };
  } else if (atkId === 'A04') {
    const cr = [0, 0.35, 0.72, 0.95, 1.0, 0.88, 0.18, 0, 0, 0, 0, 0, 0, 0, 0, 0][f];
    const dash = [0, 0, 0, 0, 0, 0, 0.42, 0.96, 1.0, 0.92, 0.74, 0.46, 0.24, 0.10, 0, 0][f];
    p = {
      liftY: floatH - cr * 0.16 + dash * 0.04,
      lungeZ: -cr * 0.16 + dash * 0.44,
      pelvisYaw: -cr * 0.38 + dash * 0.54,
      spineYaw: -cr * 0.46 + dash * 0.64,
      spinePitch: cr * 0.26 + dash * 0.22,
      armRFwd: cr * 0.52 + dash * (leftMain ? 0.32 : 1.05),
      armROut: cr * 0.25 + dash * 0.62,
      elbowRBend: cr * 0.92 + dash * 0.20,
      armLFwd: cr * 0.52 + dash * (leftMain ? 1.08 : 0.36),
      armLOut: cr * 0.25 + dash * 0.62,
      elbowLBend: cr * 0.88 + dash * 0.22,
      thighRFwd: dash * 0.52,
      kneeRBend: cr * 0.44 + dash * 0.42,
      thighLFwd: -dash * 0.42,
      cloakFlow: dash * 0.68,
      hairFlow: dash * 0.72,
      wingFlap: Math.sin(f * 1.1) * 0.45
    };
  } else if (atkId === 'A05') {
    const lift = [0, 0.28, 0.60, 0.88, 1.0, 0.96, 0.84, 0.48, 0.18, 0.08, 0.04, 0, 0, 0, 0, 0][f];
    const dive = [0, 0, 0, 0, 0, 0, 0.20, 0.76, 1.0, 0.92, 0.68, 0.40, 0.18, 0.06, 0, 0][f];
    p = {
      liftY: floatH + lift * 0.24 - dive * 0.08,
      lungeZ: dive * 0.28,
      spineYaw: cfg.spinA05 ? (spinEnv * Math.PI * 1.9) : (Math.sin(f * 0.45) * 0.38),
      spinePitch: -lift * 0.24 + dive * 0.38,
      headPitch: -lift * 0.22 + dive * 0.14,
      armRFwd: lift * 1.65 + dive * 0.45,
      armROut: lift * 0.56 + dive * 0.28,
      elbowRBend: 0.24,
      armLFwd: lift * 1.60 + dive * 0.45,
      armLOut: lift * 0.56 + dive * 0.28,
      elbowLBend: 0.24,
      kneeRBend: lift * 0.26,
      kneeLBend: lift * 0.26,
      cloakFlow: lift * 0.45 + dive * 0.72,
      hairFlow: lift * 0.52 + dive * 0.80,
      skirtFlare: lift * 0.38,
      wingFlap: lift * 0.62
    };
  } else if (atkId === 'A06') {
    p = {
      liftY: floatH + slamW * 0.10 - slamS * 0.12,
      lungeZ: slamS * 0.18,
      spinePitch: -slamW * 0.18 + slamS * 0.42,
      spineYaw: -slamW * 0.24 + slamS * 0.28,
      armRFwd: slamW * 1.48 - slamS * 0.35,
      armROut: 0.34 + slamS * 0.38,
      elbowRBend: 0.32 + slamS * 0.34,
      armLFwd: slamW * 1.48 - slamS * 0.35,
      armLOut: 0.34 + slamS * 0.38,
      elbowLBend: 0.32 + slamS * 0.34,
      kneeRBend: slamS * 0.38,
      kneeLBend: slamS * 0.38,
      cloakFlow: slamS * 0.56,
      hairFlow: slamS * 0.58,
      wingFlap: Math.sin(f * 0.9) * 0.36
    };
  } else {
    // A07 OHK: Long dramatic charge (F01..F09) -> massive release (F10..F13) -> follow-through
    p = {
      liftY: floatH + ohkChg * 0.18 - ohkRel * 0.06,
      lungeZ: -ohkChg * 0.18 + ohkRel * 0.46,
      pelvisYaw: sgnMain * (-ohkChg * 0.42 + ohkRel * 0.64),
      spineYaw: sgnMain * (-ohkChg * 0.50 + ohkRel * 0.78),
      spinePitch: -ohkChg * 0.26 + ohkRel * 0.42,
      headPitch: -ohkChg * 0.18 + ohkRel * 0.14,
      armRFwd: leftMain ? (ohkChg * 0.42 - ohkRel * 0.32) : (ohkChg * 1.55 + ohkRel * 0.68),
      armROut: ohkChg * 0.44 + ohkRel * 0.28,
      elbowRBend: leftMain ? 0.38 : (ohkChg * 0.64 - ohkRel * 0.46),
      armLFwd: leftMain ? (ohkChg * 1.45 + ohkRel * 0.85) : (ohkChg * 0.68 - ohkRel * 0.36),
      armLOut: ohkChg * 0.46 + ohkRel * 0.24,
      elbowLBend: leftMain ? (ohkChg * 0.42 - ohkRel * 0.32) : 0.48,
      thighRFwd: ohkRel * 0.46,
      kneeRBend: ohkChg * 0.24 + ohkRel * 0.38,
      thighLFwd: -ohkRel * 0.36,
      cloakFlow: ohkChg * 0.38 + ohkRel * 0.82,
      hairFlow: ohkChg * 0.45 + ohkRel * 0.88,
      skirtFlare: ohkChg * 0.30 + ohkRel * 0.45,
      wingFlap: ohkChg * 0.55 - ohkRel * 0.42
    };
  }
  applyAnatomicalPose(rig, p);
}
