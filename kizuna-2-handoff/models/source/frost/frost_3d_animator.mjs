/**
 * KIZUNA Frost 3D Rig Animator — Floating Locomotion Test & 16-Frame Staff-Based Frost Bolt
 *
 * Strictly uses the creator-approved neutral 3D Frost Ice Maiden model
 * (models/source/frost/frost_ice_maiden_neutral.mjs — primary authority image_b470d595.png).
 *
 * Implements:
 *   1. Controlled Floating Locomotion Test (6 authored frames, ground shadow locked y=0)
 *   2. 16-Frame Authored 24fps->60Hz Staff-Based Frost Bolt Attack:
 *      - Body motion leads EVERY frame before energy & projectile!
 *      - Ordered 9-node energy transfer chain:
 *        chest_core -> torso -> shoulder_L -> upper_arm_L -> forearm_L -> left_hand
 *        -> staff_grip -> staff_shaft -> staff_crystal_core -> STAFF_TIP
 *      - Frost Bolt forms and separates strictly at Frame 7 (RELEASE) from STAFF_TIP socket!
 *      - Zero projectile pop-in before release frame.
 */

import * as THREE from 'three';
import { buildFrostIceMaidenNeutral } from './frost_ice_maiden_neutral.mjs';

export const ENERGY_PATH_NODES = [
  { id: 'chest_core',        bone: 'chest',       local: [0.0, -0.05, 0.14],  radius: 0.11, stage: 0.08 },
  { id: 'torso_upper',       bone: 'chest',       local: [0.07, 0.02, 0.08],  radius: 0.10, stage: 0.18 },
  { id: 'shoulder_L',        bone: 'upper_arm_L', local: [0.0, -0.02, 0.0],   radius: 0.10, stage: 0.30 },
  { id: 'upper_arm_L',       bone: 'upper_arm_L', local: [0.0, -0.16, 0.0],   radius: 0.09, stage: 0.42 },
  { id: 'forearm_L',         bone: 'forearm_L',   local: [0.0, -0.14, 0.0],   radius: 0.09, stage: 0.54 },
  { id: 'left_hand',         bone: 'hand_L',      local: [0.0, -0.04, 0.02],  radius: 0.09, stage: 0.64 },
  { id: 'staff_grip',        bone: 'staff_ctrl',  local: [0.0,  0.00, 0.0],   radius: 0.10, stage: 0.72 },
  { id: 'staff_shaft',       bone: 'staff_ctrl',  local: [0.0,  0.34, 0.0],   radius: 0.10, stage: 0.82 },
  { id: 'staff_crystal_core',bone: 'staff_ctrl',  local: [0.0,  0.68, 0.0],   radius: 0.14, stage: 0.92 },
  { id: 'STAFF_TIP',         bone: 'staff_ctrl',  local: [0.0,  0.88, 0.0],   radius: 0.16, stage: 1.00 }
];

/* ============================================================================
 * 1A. 6-FRAME STANCE / FLOATING IDLE (Subtle Breathing, Independent Drift)
 * ============================================================================ */

export const IDLE_TIMELINE = [
  { frame: 0, tick: 0,  stage: 'IDLE_0', label: 'Breathe In',   phase: 0.00 },
  { frame: 1, tick: 6,  stage: 'IDLE_1', label: 'Hover Peak',   phase: 0.17 },
  { frame: 2, tick: 12, stage: 'IDLE_2', label: 'Settle Right', phase: 0.33 },
  { frame: 3, tick: 18, stage: 'IDLE_3', label: 'Breathe Out',  phase: 0.50 },
  { frame: 4, tick: 24, stage: 'IDLE_4', label: 'Low Drift',    phase: 0.67 },
  { frame: 5, tick: 30, stage: 'IDLE_5', label: 'Cycle Return', phase: 0.83 }
];

/* ============================================================================
 * 1B. 4-FRAME 8-DIRECTION 2.5D LOCOMOTION CYCLE (Ground Anchor Locked y=0)
 * ============================================================================ */

export const FLOATING_MOVEMENT_TIMELINE = [
  { frame: 0, tick: 0,  stage: 'LOCO_0', label: 'Glide Forward', phase: 0.00 },
  { frame: 1, tick: 6,  stage: 'LOCO_1', label: 'Hover Apex',    phase: 0.25 },
  { frame: 2, tick: 12, stage: 'LOCO_2', label: 'Counter Drift', phase: 0.50 },
  { frame: 3, tick: 18, stage: 'LOCO_3', label: 'Settle Loop',   phase: 0.75 }
];

/* ============================================================================
 * 1C. 4-FRAME CASTING PREPARATION (Zero Projectile — Body & Staff Alignment)
 * ============================================================================ */

export const CASTING_PREP_TIMELINE = [
  { frame: 0, tick: 0,  stage: 'PREP_SUPPORT',  label: 'Support & Balance',  t: 0.15 },
  { frame: 1, tick: 4,  stage: 'PREP_TORSO',    label: 'Torso Turn',         t: 0.45 },
  { frame: 2, tick: 8,  stage: 'PREP_ARM_HAND', label: 'Arm Raise & Open',   t: 0.75 },
  { frame: 3, tick: 12, stage: 'PREP_ALIGN',    label: 'Staff Align (No Proj)', t: 1.00 }
];

/* ============================================================================
 * 2. 16-FRAME AUTHORED 24fps->60Hz STAFF-BASED FROST BOLT ATTACK TIMELINE
 * ============================================================================ */

export const FROST_BOLT_TIMELINE = [
  {
    frame: 0, tick: 0, stage: 'INTENT', eventId: 'evt_intent',
    desc: 'Floating support stabilizes; feet counterbalance; gaze locks target.',
    floatDy: 0.01, floatDx: 0.0, pelvisYaw: -0.05, torsoYaw: -0.08, torsoPitch: 0.02, headYaw: 0.12,
    armLPitch: -0.06, armLRoll: 0.04, forearmLPitch: -0.04, staffTiltZ: 0.03, staffTiltX: -0.04,
    armRPitch: -0.08, armRRoll: -0.04, legSwing: 0.04, dressLag: 0.02, capeLag: 0.02,
    energyProgress: 0.0, energyIntensity: 0.0, residual: 0.0, projectileActive: false, projectileTravel: 0.0, impactBurst: 0.0, damageState: 'NONE'
  },
  {
    frame: 1, tick: 3, stage: 'FORMATION_START', eventId: 'evt_formation_start',
    desc: 'Pelvis coils right; internal frost source ignites inside chest core.',
    floatDy: 0.04, floatDx: -0.03, pelvisYaw: -0.14, torsoYaw: -0.20, torsoPitch: -0.04, headYaw: 0.28,
    armLPitch: -0.16, armLRoll: 0.12, forearmLPitch: -0.10, staffTiltZ: 0.10, staffTiltX: -0.10,
    armRPitch: -0.26, armRRoll: -0.12, legSwing: 0.10, dressLag: 0.09, capeLag: 0.12,
    energyProgress: 0.14, energyIntensity: 0.48, residual: 0.0, projectileActive: false, projectileTravel: 0.0, impactBurst: 0.0, damageState: 'TELEGRAPH'
  },
  {
    frame: 2, tick: 6, stage: 'FORMATION_PEAK', eventId: 'evt_formation_peak',
    desc: 'Shoulders align; channeling right hand lifts; frost travels chest->shoulder_L.',
    floatDy: 0.07, floatDx: -0.06, pelvisYaw: -0.22, torsoYaw: -0.32, torsoPitch: -0.08, headYaw: 0.42,
    armLPitch: -0.28, armLRoll: 0.22, forearmLPitch: -0.16, staffTiltZ: 0.18, staffTiltX: -0.16,
    armRPitch: -0.48, armRRoll: -0.20, legSwing: 0.16, dressLag: 0.16, capeLag: 0.22,
    energyProgress: 0.30, energyIntensity: 0.68, residual: 0.0, projectileActive: false, projectileTravel: 0.0, impactBurst: 0.0, damageState: 'TELEGRAPH'
  },
  {
    frame: 3, tick: 9, stage: 'LOAD_EARLY', eventId: 'evt_load_early',
    desc: 'Left arm draws tall crystal staff back; energy advances down upper_arm_L -> forearm_L.',
    floatDy: 0.10, floatDx: -0.09, pelvisYaw: -0.30, torsoYaw: -0.44, torsoPitch: -0.12, headYaw: 0.54,
    armLPitch: -0.42, armLRoll: 0.34, forearmLPitch: -0.22, staffTiltZ: 0.28, staffTiltX: -0.24,
    armRPitch: -0.68, armRRoll: -0.28, legSwing: 0.22, dressLag: 0.24, capeLag: 0.34,
    energyProgress: 0.48, energyIntensity: 0.80, residual: 0.0, projectileActive: false, projectileTravel: 0.0, impactBurst: 0.0, damageState: 'WINDUP'
  },
  {
    frame: 4, tick: 12, stage: 'LOAD_MID', eventId: 'evt_load_mid',
    desc: 'Full coil; legs counterbalance; frost enters staff_grip through left hand.',
    floatDy: 0.12, floatDx: -0.11, pelvisYaw: -0.36, torsoYaw: -0.52, torsoPitch: -0.15, headYaw: 0.62,
    armLPitch: -0.54, armLRoll: 0.44, forearmLPitch: -0.28, staffTiltZ: 0.36, staffTiltX: -0.30,
    armRPitch: -0.82, armRRoll: -0.34, legSwing: 0.28, dressLag: 0.32, capeLag: 0.44,
    energyProgress: 0.66, energyIntensity: 0.88, residual: 0.0, projectileActive: false, projectileTravel: 0.0, impactBurst: 0.0, damageState: 'WINDUP'
  },
  {
    frame: 5, tick: 15, stage: 'LOAD_PEAK', eventId: 'evt_load_peak',
    desc: 'Peak staff load; dress & cape sweep back; frost surges up staff shaft into crystal head.',
    floatDy: 0.13, floatDx: -0.12, pelvisYaw: -0.40, torsoYaw: -0.58, torsoPitch: -0.17, headYaw: 0.68,
    armLPitch: -0.62, armLRoll: 0.52, forearmLPitch: -0.32, staffTiltZ: 0.42, staffTiltX: -0.34,
    armRPitch: -0.92, armRRoll: -0.38, legSwing: 0.32, dressLag: 0.38, capeLag: 0.52,
    energyProgress: 0.82, energyIntensity: 0.96, residual: 0.0, projectileActive: false, projectileTravel: 0.0, impactBurst: 0.0, damageState: 'WINDUP_PEAK'
  },
  {
    frame: 6, tick: 18, stage: 'AIM_LOCK', eventId: 'evt_aim_lock',
    desc: 'Torso whips forward; staff snaps toward aim plane; crystal core saturates at STAFF_TIP.',
    floatDy: 0.08, floatDx: 0.02, pelvisYaw: 0.08, torsoYaw: 0.14, torsoPitch: 0.06, headYaw: -0.12,
    armLPitch: 0.18, armLRoll: -0.12, forearmLPitch: 0.14, staffTiltZ: -0.18, staffTiltX: 0.24,
    armRPitch: -0.40, armRRoll: -0.16, legSwing: -0.12, dressLag: 0.14, capeLag: 0.26,
    energyProgress: 0.95, energyIntensity: 1.00, residual: 0.0, projectileActive: false, projectileTravel: 0.0, impactBurst: 0.0, damageState: 'COMMIT'
  },
  {
    frame: 7, tick: 21, stage: 'RELEASE', eventId: 'evt_release_staff_tip',
    desc: 'EXACT RELEASE: Staff thrusts forward; Frost Bolt crystallizes at STAFF_TIP socket!',
    floatDy: 0.05, floatDx: 0.11, pelvisYaw: 0.28, torsoYaw: 0.42, torsoPitch: 0.14, headYaw: -0.36,
    armLPitch: 0.56, armLRoll: -0.34, forearmLPitch: 0.30, staffTiltZ: -0.44, staffTiltX: 0.52,
    armRPitch: 0.14, armRRoll: 0.08, legSwing: -0.26, dressLag: -0.18, capeLag: -0.10,
    energyProgress: 1.00, energyIntensity: 1.00, residual: 0.25, projectileActive: true, projectileTravel: 0.00, impactBurst: 0.0, damageState: 'RELEASE'
  },
  {
    frame: 8, tick: 24, stage: 'FIRST_PROJECTILE_FRAME', eventId: 'evt_projectile_separate',
    desc: 'Frost Bolt cleanly separates from STAFF_TIP; staff crystal dims as energy transfers out.',
    floatDy: 0.04, floatDx: 0.14, pelvisYaw: 0.34, torsoYaw: 0.50, torsoPitch: 0.16, headYaw: -0.42,
    armLPitch: 0.68, armLRoll: -0.38, forearmLPitch: 0.34, staffTiltZ: -0.52, staffTiltX: 0.60,
    armRPitch: 0.24, armRRoll: 0.12, legSwing: -0.30, dressLag: -0.30, capeLag: -0.26,
    energyProgress: 1.00, energyIntensity: 0.72, residual: 0.55, projectileActive: true, projectileTravel: 0.24, impactBurst: 0.0, damageState: 'ACTIVE_PROJECTILE'
  },
  {
    frame: 9, tick: 27, stage: 'FOLLOW_THROUGH', eventId: 'evt_follow_through',
    desc: 'Full arm & staff follow-through; Frost Bolt darts mid-flight along locked aim vector.',
    floatDy: 0.03, floatDx: 0.13, pelvisYaw: 0.36, torsoYaw: 0.52, torsoPitch: 0.15, headYaw: -0.44,
    armLPitch: 0.72, armLRoll: -0.40, forearmLPitch: 0.32, staffTiltZ: -0.54, staffTiltX: 0.62,
    armRPitch: 0.28, armRRoll: 0.14, legSwing: -0.28, dressLag: -0.36, capeLag: -0.38,
    energyProgress: 1.00, energyIntensity: 0.45, residual: 0.48, projectileActive: true, projectileTravel: 0.56, impactBurst: 0.0, damageState: 'ACTIVE_PROJECTILE'
  },
  {
    frame: 10, tick: 30, stage: 'CONTACT', eventId: 'evt_contact',
    desc: 'Frost Bolt strikes contact plane; body transitions from follow-through to recoil.',
    floatDy: 0.02, floatDx: 0.09, pelvisYaw: 0.28, torsoYaw: 0.40, torsoPitch: 0.10, headYaw: -0.34,
    armLPitch: 0.54, armLRoll: -0.28, forearmLPitch: 0.22, staffTiltZ: -0.40, staffTiltX: 0.46,
    armRPitch: 0.20, armRRoll: 0.10, legSwing: -0.18, dressLag: -0.32, capeLag: -0.40,
    energyProgress: 1.00, energyIntensity: 0.26, residual: 0.38, projectileActive: true, projectileTravel: 0.86, impactBurst: 0.35, damageState: 'CONTACT'
  },
  {
    frame: 11, tick: 33, stage: 'IMPACT', eventId: 'evt_impact',
    desc: 'Crystalline Frost Bolt shatter burst at target; Frost torso & staff recoil smoothly.',
    floatDy: 0.04, floatDx: 0.02, pelvisYaw: 0.14, torsoYaw: 0.18, torsoPitch: -0.02, headYaw: -0.14,
    armLPitch: 0.26, armLRoll: -0.10, forearmLPitch: 0.08, staffTiltZ: -0.20, staffTiltX: 0.20,
    armRPitch: 0.08, armRRoll: 0.04, legSwing: -0.06, dressLag: -0.22, capeLag: -0.32,
    energyProgress: 1.00, energyIntensity: 0.14, residual: 0.30, projectileActive: false, projectileTravel: 1.00, impactBurst: 1.00, damageState: 'IMPACT'
  },
  {
    frame: 12, tick: 36, stage: 'RECOIL', eventId: 'evt_recoil',
    desc: 'Counter-recoil sway; legs swing forward; dress panels & snowflake cape billow.',
    floatDy: 0.06, floatDx: -0.04, pelvisYaw: -0.06, torsoYaw: -0.08, torsoPitch: -0.06, headYaw: 0.08,
    armLPitch: -0.06, armLRoll: 0.08, forearmLPitch: -0.04, staffTiltZ: 0.08, staffTiltX: -0.08,
    armRPitch: -0.06, armRRoll: -0.04, legSwing: 0.10, dressLag: -0.10, capeLag: -0.18,
    energyProgress: 1.00, energyIntensity: 0.06, residual: 0.22, projectileActive: false, projectileTravel: 1.00, impactBurst: 0.42, damageState: 'RECOVERY'
  },
  {
    frame: 13, tick: 40, stage: 'RECOVERY', eventId: 'evt_recovery',
    desc: 'Left hand restores tall crystal staff upright; torso centers over ice pedestal.',
    floatDy: 0.04, floatDx: -0.02, pelvisYaw: -0.04, torsoYaw: -0.05, torsoPitch: -0.02, headYaw: 0.04,
    armLPitch: -0.04, armLRoll: 0.04, forearmLPitch: -0.02, staffTiltZ: 0.04, staffTiltX: -0.04,
    armRPitch: -0.04, armRRoll: -0.02, legSwing: 0.05, dressLag: -0.04, capeLag: -0.08,
    energyProgress: 1.00, energyIntensity: 0.02, residual: 0.14, projectileActive: false, projectileTravel: 1.00, impactBurst: 0.12, damageState: 'RECOVERY'
  },
  {
    frame: 14, tick: 45, stage: 'DISSIPATION', eventId: 'evt_dissipation',
    desc: 'Residual frost sparkles dissipate; dress & cape settle smoothly.',
    floatDy: 0.015, floatDx: 0.0, pelvisYaw: -0.01, torsoYaw: -0.01, torsoPitch: 0.0, headYaw: 0.01,
    armLPitch: -0.01, armLRoll: 0.01, forearmLPitch: 0.0, staffTiltZ: 0.01, staffTiltX: -0.01,
    armRPitch: -0.01, armRRoll: 0.0, legSwing: 0.02, dressLag: -0.01, capeLag: -0.02,
    energyProgress: 1.00, energyIntensity: 0.0, residual: 0.06, projectileActive: false, projectileTravel: 1.00, impactBurst: 0.0, damageState: 'NONE'
  },
  {
    frame: 15, tick: 50, stage: 'NEUTRAL_RETURN', eventId: 'evt_neutral_return',
    desc: 'Complete return to unlit neutral floating Ice Maiden stance.',
    floatDy: 0.0, floatDx: 0.0, pelvisYaw: 0.0, torsoYaw: 0.0, torsoPitch: 0.0, headYaw: 0.0,
    armLPitch: 0.0, armLRoll: 0.0, forearmLPitch: 0.0, staffTiltZ: 0.0, staffTiltX: 0.0,
    armRPitch: 0.0, armRRoll: 0.0, legSwing: 0.0, dressLag: 0.0, capeLag: 0.0,
    energyProgress: 0.0, energyIntensity: 0.0, residual: 0.0, projectileActive: false, projectileTravel: 0.0, impactBurst: 0.0, damageState: 'NONE'
  }
];

/**
 * Create an animated rig instance with cached neutral rest transforms so every frame
 * evaluates deterministically from exact rest pose (zero accumulated drift!).
 */
export function createAnimatableFrostRig() {
  const rig = buildFrostIceMaidenNeutral();
  const rest = {};
  for (const [name, bone] of Object.entries(rig.bones)) {
    rest[name] = {
      pos: bone.position.clone(),
      rot: bone.rotation.clone()
    };
  }
  rig.rest = rest;
  return rig;
}

export function resetRigToNeutral(rig) {
  for (const [name, bone] of Object.entries(rig.bones)) {
    bone.position.copy(rig.rest[name].pos);
    bone.rotation.copy(rig.rest[name].rot);
  }
  rig.rootGroup.updateMatrixWorld(true);
}

/**
 * Apply subtle independent Stance / Floating Idle pose (ground_anchor & shadow locked y=0).
 */
export function applyIdlePose(rig, idf) {
  resetRigToNeutral(rig);
  const b = rig.bones;
  const r = rig.rest;
  const a = idf.phase * Math.PI * 2;
  const s = Math.sin(a);
  const c = Math.cos(a);

  // Subtle torso breathing & gentle float altitude oscillation
  b.float_altitude_ctrl.position.y = r.float_altitude_ctrl.pos.y + s * 0.032;
  b.chest.rotation.x = r.chest.rot.x + s * 0.025;
  b.head.rotation.x = r.head.rot.x - s * 0.025;
  b.head.rotation.y = r.head.rot.y + c * 0.035;
  b.upper_arm_R.rotation.z = r.upper_arm_R.rot.z + s * 0.05;
  b.upper_arm_L.rotation.z = r.upper_arm_L.rot.z - s * 0.03;
  b.staff_ctrl.rotation.z = r.staff_ctrl.rot.z + s * 0.035;
  // Gentle gown, hair drift & rhythmic Ice Angel Wing flutter
  b.skirt_center_tab.rotation.z = r.skirt_center_tab.rot.z + c * 0.04;
  b.skirt_slit_L.rotation.z = r.skirt_slit_L.rot.z + s * 0.04;
  b.skirt_slit_R.rotation.z = r.skirt_slit_R.rot.z - s * 0.04;
  b.cape_L.rotation.y = r.cape_L.rot.y - s * 0.12;
  b.cape_L.rotation.z = r.cape_L.rot.z + c * 0.08;
  b.cape_R.rotation.y = r.cape_R.rot.y + s * 0.12;
  b.cape_R.rotation.z = r.cape_R.rot.z - c * 0.08;
  b.cape_outer_sweep.rotation.y = r.cape_outer_sweep.rot.y + c * 0.14;
  b.cape_outer_sweep.rotation.z = r.cape_outer_sweep.rot.z - s * 0.10;
  if (b.wing_outer_L && r.wing_outer_L) {
    b.wing_outer_L.rotation.y = r.wing_outer_L.rot.y - c * 0.14;
    b.wing_outer_L.rotation.z = r.wing_outer_L.rot.z + s * 0.10;
  }
  b.hair_L.rotation.z = r.hair_L.rot.z + c * 0.04;
  b.hair_R.rotation.z = r.hair_R.rot.z - c * 0.04;
  // Subtle bare foot & leg float balance
  b.thigh_L.rotation.x = r.thigh_L.rot.x + s * 0.05;
  b.foot_L.rotation.x = r.foot_L.rot.x - s * 0.06;
  b.foot_R.rotation.x = r.foot_R.rot.x + c * 0.05;
  rig.rootGroup.updateMatrixWorld(true);
}

/**
 * Apply Casting Preparation pose (support -> torso turn -> arm/hand open -> staff align, NO projectile!).
 */
export function applyCastingPrepPose(rig, pf) {
  resetRigToNeutral(rig);
  const b = rig.bones;
  const r = rig.rest;
  const t = pf.t;

  b.float_altitude_ctrl.position.y = r.float_altitude_ctrl.pos.y + t * 0.08;
  b.pelvis.rotation.y = r.pelvis.rot.y - t * 0.24;
  b.spine_02.rotation.y = r.spine_02.rot.y - t * 0.28;
  b.head.rotation.y = r.head.rot.y + t * 0.44;
  b.upper_arm_R.rotation.x = r.upper_arm_R.rot.x - t * 0.62;
  b.upper_arm_R.rotation.z = r.upper_arm_R.rot.z - t * 0.24;
  b.upper_arm_L.rotation.x = r.upper_arm_L.rot.x - t * 0.36;
  b.upper_arm_L.rotation.z = r.upper_arm_L.rot.z + t * 0.28;
  b.staff_ctrl.rotation.z = r.staff_ctrl.rot.z + t * 0.24;
  b.thigh_R.rotation.x = r.thigh_R.rot.x + t * 0.14;
  b.thigh_L.rotation.x = r.thigh_L.rot.x - t * 0.16;
  b.skirt_center_tab.rotation.z = r.skirt_center_tab.rot.z + t * 0.14;
  b.cape_R.rotation.z = r.cape_R.rot.z + t * 0.22;
  rig.rootGroup.updateMatrixWorld(true);
}

/**
 * Apply controlled floating locomotion pose (ground_anchor & pedestal remain locked at y=0!).
 */
export function applyFloatingMovementPose(rig, mf) {
  resetRigToNeutral(rig);
  const b = rig.bones;
  const r = rig.rest;
  const a = mf.phase * Math.PI * 2;
  const s = Math.sin(a);
  const c = Math.cos(a);

  // Float altitude oscillates gently while pedestal & ground shadow stay locked at y=0
  b.float_altitude_ctrl.position.y = r.float_altitude_ctrl.pos.y + s * 0.065;
  b.float_altitude_ctrl.position.x = r.float_altitude_ctrl.pos.x + c * 0.055;
  b.pelvis.rotation.z = r.pelvis.rot.z + c * 0.06;
  b.pelvis.rotation.y = r.pelvis.rot.y + s * 0.08;
  b.spine_01.rotation.z = r.spine_01.rot.z - c * 0.04;
  b.chest.rotation.y = r.chest.rot.y - s * 0.06;
  b.head.rotation.z = r.head.rot.z - c * 0.04;

  // Alternating floating bare leg/foot counterbalance
  b.thigh_R.rotation.x = r.thigh_R.rot.x + s * 0.16;
  b.calf_R.rotation.x = r.calf_R.rot.x + Math.max(0, -s) * 0.18;
  b.foot_R.rotation.x = r.foot_R.rot.x + s * 0.12;

  b.thigh_L.rotation.x = r.thigh_L.rot.x - s * 0.16;
  b.calf_L.rotation.x = r.calf_L.rot.x + Math.max(0, s) * 0.18;
  b.foot_L.rotation.x = r.foot_L.rot.x - s * 0.12;

  // Dress & snowflake cape follow-through lag
  b.skirt_center_tab.rotation.z = r.skirt_center_tab.rot.z - c * 0.12;
  b.skirt_slit_L.rotation.z = r.skirt_slit_L.rot.z - c * 0.10 + s * 0.06;
  b.skirt_slit_R.rotation.z = r.skirt_slit_R.rot.z - c * 0.10 - s * 0.06;
  b.cape_R.rotation.z = r.cape_R.rot.z - c * 0.14;
  b.cape_outer_sweep.rotation.z = r.cape_outer_sweep.rot.z - s * 0.18;
  b.cape_C.rotation.x = r.cape_C.rot.x + s * 0.10;

  // Staff stabilization counter-rotation
  b.upper_arm_L.rotation.z = r.upper_arm_L.rot.z - c * 0.06;
  b.staff_ctrl.rotation.z = r.staff_ctrl.rot.z + c * 0.08;
  b.upper_arm_R.rotation.z = r.upper_arm_R.rot.z + s * 0.08;

  rig.rootGroup.updateMatrixWorld(true);
}

/**
 * Apply authored full-body Frost Bolt pose from FROST_BOLT_TIMELINE.
 */
export function applyFrostBoltPose(rig, kf) {
  resetRigToNeutral(rig);
  const b = rig.bones;
  const r = rig.rest;

  // 1. Float altitude & true 3D forward weight shift along +Z (pedestal & ground_anchor stay locked on y=0!)
  b.float_altitude_ctrl.position.y = r.float_altitude_ctrl.pos.y + kf.floatDy;
  b.float_altitude_ctrl.position.z = r.float_altitude_ctrl.pos.z + kf.floatDx * 1.35;

  // 2. Pelvis, spine & chest rotation (Left-handed staff caster at +X:
  //    natural ~24° shoulder coil on windup and forward snap on release, keeping gaze locked on +Z!)
  b.pelvis.rotation.y = r.pelvis.rot.y - kf.pelvisYaw * 0.42;
  b.spine_01.rotation.y = r.spine_01.rot.y - kf.torsoYaw * 0.22;
  b.spine_02.rotation.y = r.spine_02.rot.y - kf.torsoYaw * 0.18;
  b.chest.rotation.y = r.chest.rot.y - kf.torsoYaw * 0.14;
  b.spine_02.rotation.x = r.spine_02.rot.x + kf.torsoPitch;
  b.head.rotation.y = r.head.rot.y + (kf.pelvisYaw * 0.42 + kf.torsoYaw * 0.46);

  // 3. Left Arm (+X Primary Staff-Driving Kinetic Chain — downward -Y limb:
  //    -rx swings arm FORWARD (+Z), +rx pulls arm BACKWARD (-Z); elbow ALWAYS flexes forward (rx <= 0)!)
  b.clavicle_L.rotation.y = r.clavicle_L.rot.y - kf.torsoYaw * 0.22;
  b.upper_arm_L.rotation.x = r.upper_arm_L.rot.x - kf.armLPitch;
  b.upper_arm_L.rotation.z = r.upper_arm_L.rot.z + kf.armLRoll;
  b.forearm_L.rotation.x = r.forearm_L.rot.x - Math.max(0, 0.34 - kf.forearmLPitch * 0.85);
  b.staff_ctrl.rotation.z = r.staff_ctrl.rot.z + kf.staffTiltZ;
  b.staff_ctrl.rotation.x = r.staff_ctrl.rot.x + kf.staffTiltX;

  // 4. Right Arm (-X Channeling / Counterbalance Support Hand)
  b.upper_arm_R.rotation.x = r.upper_arm_R.rot.x + kf.armRPitch;
  b.upper_arm_R.rotation.z = r.upper_arm_R.rot.z + kf.armRRoll;
  b.forearm_R.rotation.x = r.forearm_R.rot.x - Math.max(0, Math.abs(kf.armRPitch) * 0.45);

  // 5. Visible Floating Legs & Exposed Bare Feet Counterbalance (knees flex backward: calf.rx >= 0)
  b.thigh_R.rotation.x = r.thigh_R.rot.x - kf.legSwing * 0.75;
  b.calf_R.rotation.x = r.calf_R.rot.x + Math.abs(kf.legSwing) * 0.45;
  b.foot_R.rotation.x = r.foot_R.rot.x + kf.legSwing * 0.35;
  b.thigh_L.rotation.x = r.thigh_L.rot.x + kf.legSwing * 0.85;
  b.calf_L.rotation.x = r.calf_L.rot.x + Math.max(0, -kf.legSwing) * 0.55;
  b.foot_L.rotation.x = r.foot_L.rot.x - kf.legSwing * 0.30;

  // 6. High-Slit Dress Panels & Snowflake Ice Cape Secondary Lag
  b.skirt_center_tab.rotation.z = r.skirt_center_tab.rot.z + kf.dressLag * 0.55;
  b.skirt_slit_L.rotation.z = r.skirt_slit_L.rot.z + kf.dressLag * 0.65;
  b.skirt_slit_R.rotation.z = r.skirt_slit_R.rot.z + kf.dressLag * 0.65;
  b.skirt_back.rotation.x = r.skirt_back.rot.x + Math.abs(kf.dressLag) * 0.45;

  // Symmetric wide Ice Angel Wing flare during cast windup -> forward snap on release
  const wingSpread = Math.abs(kf.capeLag) * 0.72 + (kf.energyIntensity || 0) * 0.24;
  b.cape_L.rotation.y = r.cape_L.rot.y - wingSpread * 0.55;
  b.cape_L.rotation.z = r.cape_L.rot.z + wingSpread * 0.36;
  b.cape_R.rotation.y = r.cape_R.rot.y + wingSpread * 0.55;
  b.cape_R.rotation.z = r.cape_R.rot.z - wingSpread * 0.36;
  b.cape_outer_sweep.rotation.y = r.cape_outer_sweep.rot.y + wingSpread * 0.42;
  b.cape_outer_sweep.rotation.z = r.cape_outer_sweep.rot.z - wingSpread * 0.28;
  if (b.wing_outer_L && r.wing_outer_L) {
    b.wing_outer_L.rotation.y = r.wing_outer_L.rot.y - wingSpread * 0.42;
    b.wing_outer_L.rotation.z = r.wing_outer_L.rot.z + wingSpread * 0.28;
  }
  b.cape_C.rotation.x = r.cape_C.rot.x + Math.abs(kf.capeLag) * 0.16;

  // 7. Hair wave follow-through
  b.hair_L.rotation.z = r.hair_L.rot.z + kf.dressLag * 0.32;
  b.hair_R.rotation.z = r.hair_R.rot.z + kf.dressLag * 0.32;
  b.hair_02.rotation.x = r.hair_02.rot.x + Math.abs(kf.capeLag) * 0.35;

  rig.rootGroup.updateMatrixWorld(true);
}

/**
 * Sample ordered world-space energy path nodes for a posed Frost rig.
 */
export function sampleEnergyPathWorld(rig, kf) {
  rig.rootGroup.updateMatrixWorld(true);
  const nodes = [];
  const tmp = new THREE.Vector3();
  for (const n of ENERGY_PATH_NODES) {
    const bone = rig.bones[n.bone];
    tmp.set(n.local[0], n.local[1], n.local[2]);
    bone.localToWorld(tmp);
    // Node activates strictly in ordered sequence as energyProgress passes its stage!
    let activation = 0;
    if (kf.energyIntensity > 0 && kf.energyProgress >= n.stage - 0.14) {
      const ramp = Math.max(0, Math.min(1, (kf.energyProgress - (n.stage - 0.14)) / 0.18));
      // Wave crest emphasis: brightest near the advancing front & at staff crystal/tip during Aim/Release
      const distFromHead = Math.abs(kf.energyProgress - n.stage);
      const waveFocus = Math.max(0.28, 1.0 - distFromHead * 1.45);
      activation = ramp * waveFocus * kf.energyIntensity;
    }
    // Residual glow lingers lightly on staff_crystal_core & STAFF_TIP after release
    if (kf.residual > 0 && (n.id === 'staff_crystal_core' || n.id === 'STAFF_TIP')) {
      activation = Math.max(activation, kf.residual * 0.72);
    }
    nodes.push({
      id: n.id,
      stage: n.stage,
      radius: n.radius,
      world: [Number(tmp.x.toFixed(4)), Number(tmp.y.toFixed(4)), Number(tmp.z.toFixed(4))],
      activation: Number(activation.toFixed(3))
    });
  }
  return nodes;
}

/**
 * Authored 16-frame 3D body pose evaluator for ALL 7 Frost attacks (A01–A07).
 * Every attack has a genuinely distinct body silhouette, staff motion path, free-hand gesture,
 * recoil, and recovery while preserving bare shoulders, open neckline, raised corset, slender crown,
 * snowflake cape, floating bare feet, and y=0 locked pedestal!
 */
export function applyFrostAttackPose(rig, attackId, frameIdx) {
  const fi = Math.max(0, Math.min(15, Math.round(frameIdx)));
  if (attackId === 'A01') {
    applyFrostBoltPose(rig, FROST_BOLT_TIMELINE[fi]);
    return;
  }

  resetRigToNeutral(rig);
  const b = rig.bones;
  const r = rig.rest;

  if (attackId === 'A02') {
    // A02 FROST ORB SHATTER — Wide asymmetric two-hand lateral cradle, lean back -> heavy two-arm forward heave -> weighted counterweight recoil
    const loadCurve = [0.0, 0.22, 0.44, 0.66, 0.86, 1.0, 0.72, -0.82, -0.95, -0.88, -0.62, -0.25, 0.22, 0.14, 0.05, 0.0];
    const w = loadCurve[fi];
    const heave = w < 0 ? -w : 0;
    const cradle = w > 0 ? w : 0;

    b.float_altitude_ctrl.position.y = r.float_altitude_ctrl.pos.y + cradle * 0.09 - heave * 0.04;
    b.float_altitude_ctrl.position.z = r.float_altitude_ctrl.pos.z - cradle * 0.14 + heave * 0.22;
    b.pelvis.rotation.y = r.pelvis.rot.y + cradle * 0.34 - heave * 0.38;
    b.spine_01.rotation.y = r.spine_01.rot.y + cradle * 0.24 - heave * 0.28;
    b.spine_02.rotation.x = r.spine_02.rot.x - cradle * 0.22 + heave * 0.26; // leans back cradling heavy orb, then drives forward (+Z)
    b.chest.rotation.y = r.chest.rot.y + cradle * 0.18 - heave * 0.22;
    b.head.rotation.y = r.head.rot.y - cradle * 0.42 + heave * 0.34;

    // Left arm & staff cradled back during load, then sweeping FORWARD (-rx toward +Z) in heavy heave
    b.clavicle_L.rotation.z = r.clavicle_L.rot.z + cradle * 0.14 + heave * 0.06;
    b.upper_arm_L.rotation.z = r.upper_arm_L.rot.z + cradle * 0.56 - heave * 0.32;
    b.upper_arm_L.rotation.x = r.upper_arm_L.rot.x + cradle * 0.38 - heave * 0.72;
    b.forearm_L.rotation.x = r.forearm_L.rot.x - cradle * 0.46 - heave * 0.14;
    b.staff_ctrl.rotation.z = r.staff_ctrl.rot.z + cradle * 0.62 - heave * 0.58;
    b.staff_ctrl.rotation.x = r.staff_ctrl.rot.x - cradle * 0.18 + heave * 0.54;

    // Free right arm extends wide & forward (-rx toward +Z) to cradle & heave pressurized orb
    b.clavicle_R.rotation.z = r.clavicle_R.rot.z - cradle * 0.12;
    b.upper_arm_R.rotation.z = r.upper_arm_R.rot.z - cradle * 0.68 + heave * 0.22;
    b.upper_arm_R.rotation.x = r.upper_arm_R.rot.x - cradle * 0.24 - heave * 0.68;
    b.forearm_R.rotation.x = r.forearm_R.rot.x - cradle * 0.48 - heave * 0.12;

    // Legs & wide dramatic Ice Angel Wing spread on orb heave
    b.thigh_R.rotation.x = r.thigh_R.rot.x + cradle * 0.24 - heave * 0.22;
    b.thigh_L.rotation.x = r.thigh_L.rot.x - cradle * 0.22 + heave * 0.24;
    const wFl = cradle * 0.48 + heave * 0.62;
    b.cape_L.rotation.y = r.cape_L.rot.y - wFl * 0.52;
    b.cape_L.rotation.z = r.cape_L.rot.z + wFl * 0.32;
    b.cape_R.rotation.y = r.cape_R.rot.y + wFl * 0.52;
    b.cape_R.rotation.z = r.cape_R.rot.z - wFl * 0.32;
    b.cape_outer_sweep.rotation.z = r.cape_outer_sweep.rot.z - wFl * 0.24;
    if (b.wing_outer_L && r.wing_outer_L) b.wing_outer_L.rotation.z = r.wing_outer_L.rot.z + wFl * 0.24;
    b.skirt_slit_L.rotation.z = r.skirt_slit_L.rot.z + cradle * 0.24 - heave * 0.22;
    b.skirt_slit_R.rotation.z = r.skirt_slit_R.rot.z + cradle * 0.24 - heave * 0.22;
  } else if (attackId === 'A03') {
    // A03 SOLID FROST RING — Lowered central ground brace, vertical staff planted downward into floor, free right hand sweeps 360 perimeter
    const brace = [0.0, 0.25, 0.55, 0.80, 0.95, 1.0, 1.0, 0.92, 0.88, 0.84, 0.78, 0.62, 0.42, 0.22, 0.08, 0.0][fi];
    const sweepAng = fi >= 1 && fi <= 10 ? ((fi - 1) / 9) * Math.PI * 1.45 : 0;

    // Lower hover altitude smoothly to plant vertical staff toward pedestal/floor
    b.float_altitude_ctrl.position.y = r.float_altitude_ctrl.pos.y - brace * 0.11;
    b.spine_02.rotation.x = r.spine_02.rot.x + brace * 0.06;
    b.chest.rotation.y = r.chest.rot.y + Math.sin(sweepAng) * 0.14 * brace;
    b.head.rotation.x = r.head.rot.x - brace * 0.06;

    // Left arm & staff stay strictly vertical plumb near center axis and drive straight down
    b.clavicle_L.rotation.z = r.clavicle_L.rot.z - brace * 0.06;
    b.upper_arm_L.rotation.z = r.upper_arm_L.rot.z - brace * 0.18;
    b.upper_arm_L.rotation.x = r.upper_arm_L.rot.x + brace * 0.12;
    b.forearm_L.rotation.x = r.forearm_L.rot.x + brace * 0.16;
    b.staff_ctrl.rotation.z = r.staff_ctrl.rot.z - brace * 0.14;
    b.staff_ctrl.rotation.x = r.staff_ctrl.rot.x - brace * 0.06;

    // Free right arm sweeps wide laterally in a commanding horizontal perimeter arc
    b.clavicle_R.rotation.z = r.clavicle_R.rot.z - brace * 0.14;
    b.upper_arm_R.rotation.z = r.upper_arm_R.rot.z - brace * (0.72 + Math.sin(sweepAng) * 0.24);
    b.upper_arm_R.rotation.x = r.upper_arm_R.rot.x - brace * (0.28 + Math.cos(sweepAng) * 0.34);
    b.forearm_R.rotation.x = r.forearm_R.rot.x - brace * 0.22;

    // Symmetric 360° seraphic Ice Angel Wing shockwave spread!
    b.skirt_slit_L.rotation.z = r.skirt_slit_L.rot.z + brace * 0.28;
    b.skirt_slit_R.rotation.z = r.skirt_slit_R.rot.z - brace * 0.28;
    b.cape_L.rotation.y = r.cape_L.rot.y - brace * 0.48;
    b.cape_L.rotation.z = r.cape_L.rot.z + brace * 0.36;
    b.cape_R.rotation.y = r.cape_R.rot.y + brace * 0.48;
    b.cape_R.rotation.z = r.cape_R.rot.z - brace * 0.36;
    b.cape_outer_sweep.rotation.z = r.cape_outer_sweep.rot.z - brace * 0.26;
    if (b.wing_outer_L && r.wing_outer_L) b.wing_outer_L.rotation.z = r.wing_outer_L.rot.z + brace * 0.26;
    b.cape_C.rotation.x = r.cape_C.rot.x + brace * 0.14;
  } else if (attackId === 'A04') {
    // A04 THREE-GAP ICE BARRIER — Upright remote conductor stance, elevated tracing staff + 3 crisp free-hand gap-carving chops
    const conduct = [0.0, 0.35, 0.65, 0.85, 0.95, 1.0, 1.0, 0.92, 0.88, 0.82, 0.72, 0.56, 0.38, 0.22, 0.08, 0.0][fi];
    const traceWave = Math.sin((fi / 6) * Math.PI * 1.5);
    // 3 discrete chopping beats at frames 2, 4, 6 corresponding to the 3 carved escape gaps
    const chopBeat = (fi === 2 || fi === 4 || fi === 6) ? 1.0 : ((fi === 3 || fi === 5) ? -0.35 : 0.0);

    b.float_altitude_ctrl.position.y = r.float_altitude_ctrl.pos.y + conduct * 0.07;
    b.pelvis.rotation.y = r.pelvis.rot.y + conduct * 0.14;
    b.chest.rotation.y = r.chest.rot.y + conduct * (0.16 + traceWave * 0.10);
    b.head.rotation.y = r.head.rot.y - conduct * 0.12;

    // Elevated left conductor arm tracing circular remote barrier arcs
    b.clavicle_L.rotation.z = r.clavicle_L.rot.z + conduct * 0.16;
    b.upper_arm_L.rotation.z = r.upper_arm_L.rot.z + conduct * (0.58 + traceWave * 0.18);
    b.upper_arm_L.rotation.x = r.upper_arm_L.rot.x + conduct * 0.28;
    b.forearm_L.rotation.x = r.forearm_L.rot.x + conduct * 0.18;
    b.staff_ctrl.rotation.z = r.staff_ctrl.rot.z - conduct * (0.36 + traceWave * 0.22);
    b.staff_ctrl.rotation.x = r.staff_ctrl.rot.x + conduct * 0.24;

    // Right hand executes 3 crisp carving gap-cut chops
    b.clavicle_R.rotation.z = r.clavicle_R.rot.z - conduct * 0.10;
    b.upper_arm_R.rotation.z = r.upper_arm_R.rot.z - conduct * (0.44 + chopBeat * 0.22);
    b.upper_arm_R.rotation.x = r.upper_arm_R.rot.x - conduct * (0.34 - chopBeat * 0.42);
    b.forearm_R.rotation.x = r.forearm_R.rot.x - conduct * (0.28 - chopBeat * 0.35);

    b.cape_R.rotation.z = r.cape_R.rot.z + conduct * 0.18 * traceWave;
    b.cape_outer_sweep.rotation.z = r.cape_outer_sweep.rot.z + conduct * 0.26 * traceWave;
  } else if (attackId === 'A05') {
    // A05 BLIZZARD HAIL — Stationary tall two-hand skyward storm channel, head tilted up, sustained tremor -> fatigued lowering
    const channel = [0.0, 0.30, 0.62, 0.88, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 0.96, 0.82, 0.56, 0.32, 0.12, 0.0][fi];
    const tremor = (fi >= 4 && fi <= 11) ? (fi % 2 === 0 ? 0.04 : -0.04) : 0;
    const fatigue = (fi >= 12 && fi <= 14) ? (15 - fi) * 0.06 : 0;

    b.float_altitude_ctrl.position.y = r.float_altitude_ctrl.pos.y + channel * 0.12 - fatigue * 0.18;
    b.spine_02.rotation.x = r.spine_02.rot.x - channel * 0.12 + fatigue * 0.18;
    b.head.rotation.x = r.head.rot.x - channel * 0.24 + fatigue * 0.22; // tilts skyward during storm channel

    // Both arms raised high overhead holding the tall crystal staff skyward as a vertical conduit
    b.clavicle_L.rotation.z = r.clavicle_L.rot.z + channel * 0.24;
    b.upper_arm_L.rotation.z = r.upper_arm_L.rot.z + channel * (0.98 + tremor);
    b.upper_arm_L.rotation.x = r.upper_arm_L.rot.x - channel * 0.24;
    b.forearm_L.rotation.z = r.forearm_L.rot.z + channel * 0.22;
    b.staff_ctrl.rotation.z = r.staff_ctrl.rot.z - channel * (0.68 + tremor);

    b.clavicle_R.rotation.z = r.clavicle_R.rot.z - channel * 0.22;
    b.upper_arm_R.rotation.z = r.upper_arm_R.rot.z - channel * (0.96 - tremor);
    b.upper_arm_R.rotation.x = r.upper_arm_R.rot.x - channel * 0.28;
    b.forearm_R.rotation.z = r.forearm_R.rot.z - channel * 0.24;

    // Updraft billowing hair, dress, and towering skyward Ice Angel Wings!
    b.hair_L.rotation.z = r.hair_L.rot.z + channel * (0.24 + tremor);
    b.hair_R.rotation.z = r.hair_R.rot.z - channel * (0.24 - tremor);
    b.cape_L.rotation.y = r.cape_L.rot.y - channel * (0.42 + tremor * 2);
    b.cape_L.rotation.z = r.cape_L.rot.z + channel * (0.48 + tremor * 2);
    b.cape_R.rotation.y = r.cape_R.rot.y + channel * (0.42 - tremor * 2);
    b.cape_R.rotation.z = r.cape_R.rot.z - channel * (0.48 - tremor * 2);
    b.cape_outer_sweep.rotation.z = r.cape_outer_sweep.rot.z - channel * (0.34 - tremor * 2);
    if (b.wing_outer_L && r.wing_outer_L) b.wing_outer_L.rotation.z = r.wing_outer_L.rot.z + channel * (0.34 + tremor * 2);
    b.skirt_slit_L.rotation.z = r.skirt_slit_L.rot.z + channel * 0.18;
    b.skirt_slit_R.rotation.z = r.skirt_slit_R.rot.z - channel * 0.18;
  } else if (attackId === 'A06') {
    // A06 FIVE-SPIKE ICE LINE — Low floor-directed forward lean, horizontal low staff line with 5 sequential floor pulses
    const lean = [0.0, 0.35, 0.68, 0.86, 0.96, 1.0, 1.0, 0.96, 0.92, 0.86, 0.78, 0.60, 0.38, 0.20, 0.08, 0.0][fi];
    const pulse = (fi >= 2 && fi <= 10) ? Math.sin((fi - 2) * Math.PI * 0.55) * 0.14 : 0;

    b.float_altitude_ctrl.position.y = r.float_altitude_ctrl.pos.y - lean * 0.09;
    b.float_altitude_ctrl.position.z = r.float_altitude_ctrl.pos.z + lean * 0.18;
    b.pelvis.rotation.y = r.pelvis.rot.y - lean * 0.26;
    b.spine_02.rotation.x = r.spine_02.rot.x + lean * 0.26; // leans forward low toward floor line (+Z)
    b.chest.rotation.y = r.chest.rot.y - lean * 0.22;
    b.head.rotation.x = r.head.rot.x + lean * 0.14;
    b.head.rotation.y = r.head.rot.y + lean * 0.26;

    // Staff angled low and forward (-rx arm + +rx staff pitch) parallel to the floor spike line with 5 rhythmic drive pulses
    b.clavicle_L.rotation.z = r.clavicle_L.rot.z - lean * 0.08;
    b.upper_arm_L.rotation.z = r.upper_arm_L.rot.z - lean * 0.18;
    b.upper_arm_L.rotation.x = r.upper_arm_L.rot.x - lean * (0.62 + pulse);
    b.forearm_L.rotation.x = r.forearm_L.rot.x - lean * 0.22;
    b.staff_ctrl.rotation.x = r.staff_ctrl.rot.x + lean * (0.76 + pulse);
    b.staff_ctrl.rotation.z = r.staff_ctrl.rot.z - lean * 0.34;

    // Free right arm extends low forward (-rx) counting the 5 sequential ground nodes
    b.upper_arm_R.rotation.z = r.upper_arm_R.rot.z - lean * 0.34;
    b.upper_arm_R.rotation.x = r.upper_arm_R.rot.x - lean * (0.52 + pulse * 1.2);
    b.forearm_R.rotation.x = r.forearm_R.rot.x - lean * 0.24;

    b.thigh_L.rotation.x = r.thigh_L.rot.x - lean * 0.26;
    b.thigh_R.rotation.x = r.thigh_R.rot.x + lean * 0.18;
    b.cape_C.rotation.x = r.cape_C.rot.x + lean * 0.32;
    b.cape_outer_sweep.rotation.z = r.cape_outer_sweep.rot.z + lean * 0.34;
  } else if (attackId === 'A07') {
    // A07 CRYSTAL MAIDEN TRANSFORMATION — Inward ceremonial enclosure (F1..F5) -> frozen rigid lock (F6..F9) -> deep open-arms shatter recoil (F10..F13) -> neutral return (F14..F15)
    const enclose = [0.0, 0.32, 0.62, 0.84, 0.96, 1.0, 1.0, 1.0, 1.0, 1.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0][fi];
    const recoil = [0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.92, 1.0, 0.78, 0.44, 0.16, 0.0][fi];

    b.float_altitude_ctrl.position.y = r.float_altitude_ctrl.pos.y + enclose * 0.06 - recoil * 0.05;
    b.spine_02.rotation.x = r.spine_02.rot.x + enclose * 0.10 - recoil * 0.22;
    b.head.rotation.x = r.head.rot.x + enclose * 0.12 - recoil * 0.18;

    // During encasement: arms & staff draw tightly inward across chest core; on shatter: arms fling wide open in deep recoil
    b.clavicle_L.rotation.z = r.clavicle_L.rot.z - enclose * 0.10 + recoil * 0.16;
    b.upper_arm_L.rotation.z = r.upper_arm_L.rot.z - enclose * 0.24 + recoil * 0.62;
    b.upper_arm_L.rotation.x = r.upper_arm_L.rot.x - enclose * 0.26 - recoil * 0.28;
    b.forearm_L.rotation.x = r.forearm_L.rot.x - enclose * 0.48 + recoil * 0.18;
    b.staff_ctrl.rotation.z = r.staff_ctrl.rot.z + enclose * 0.24 - recoil * 0.46;

    b.clavicle_R.rotation.z = r.clavicle_R.rot.z + enclose * 0.10 - recoil * 0.16;
    b.upper_arm_R.rotation.z = r.upper_arm_R.rot.z + enclose * 0.28 - recoil * 0.78;
    b.upper_arm_R.rotation.x = r.upper_arm_R.rot.x - enclose * 0.36 - recoil * 0.22;
    b.forearm_R.rotation.x = r.forearm_R.rot.x - enclose * 0.56 + recoil * 0.16;

    // During A07 encasement (F01-F09): Ice Angel Wings wrap tightly FORWARD & INWARD across her shoulders/torso as a protective angel-wing cocoon while freezing over!
    // On F10-F13 shatter: wings EXPLODE wide back & outward into a grand triumphant seraph wingspan!
    b.cape_L.rotation.x = r.cape_L.rot.x + enclose * 0.16 - recoil * 0.08;
    b.cape_L.rotation.y = r.cape_L.rot.y + enclose * 1.18 - recoil * 0.68;
    b.cape_L.rotation.z = r.cape_L.rot.z - enclose * 0.42 + recoil * 0.52;
    b.cape_R.rotation.x = r.cape_R.rot.x + enclose * 0.16 - recoil * 0.08;
    b.cape_R.rotation.y = r.cape_R.rot.y - enclose * 1.18 + recoil * 0.68;
    b.cape_R.rotation.z = r.cape_R.rot.z + enclose * 0.42 - recoil * 0.52;
    b.cape_outer_sweep.rotation.y = r.cape_outer_sweep.rot.y - enclose * 0.78 + recoil * 0.46;
    b.cape_outer_sweep.rotation.z = r.cape_outer_sweep.rot.z + enclose * 0.34 - recoil * 0.44;
    if (b.wing_outer_L && r.wing_outer_L) {
      b.wing_outer_L.rotation.y = r.wing_outer_L.rot.y + enclose * 0.78 - recoil * 0.46;
      b.wing_outer_L.rotation.z = r.wing_outer_L.rot.z - enclose * 0.34 + recoil * 0.44;
    }
    b.skirt_slit_L.rotation.z = r.skirt_slit_L.rot.z - enclose * 0.10 + recoil * 0.26;
    b.skirt_slit_R.rotation.z = r.skirt_slit_R.rot.z + enclose * 0.10 - recoil * 0.26;
  }

  rig.rootGroup.updateMatrixWorld(true);
}

