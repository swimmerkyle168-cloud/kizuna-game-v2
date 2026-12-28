/**
 * src/shared/grounded_locomotion_3d.mjs
 *
 * Pure zero-GC 3D world-distance foot-locked locomotion & cloth kinematics driver.
 * Extracted from src/shared/three_world_scenes.mjs (M10 modular split) so gameplay,
 * Forge previews, and Anvil2D consumers can reuse grounded locomotion without Three.js.
 */

export function createGrounded3dLocoState() {
  return {
    initialized: false,
    prevX: 0,
    prevZ: 0,
    prevTime: 0,
    vx: 0,
    vz: 0,
    prevVx: 0,
    prevVz: 0,
    stridePhase: 0,
    idleBreathPhase: 0,
    moveBlend: 0,
    smoothYaw: 0,
    yawRate: 0,
    bankRoll: 0,
    poseId: 'idle',
    posePhase: 0,
    // Stance-foot world XZ lock state (zero skating during idle & pivots)
    supportFoot: 'L',
    stanceLocked: true,
    plantedFootX: 0,
    plantedFootZ: 0,
    ikBlendWeight: 1,
    swingLiftFactor: 0,
    earlyRecoveryActive: false,
    plantedFootDrift: 0,
    // Pre-allocated scratch objects (zero GC per frame)
    poseOpts: { moveBlend: 0, ikBlendWeight: 1, swingLiftFactor: 0 },
    clothInput: {
      dt: 1 / 60,
      timeSec: 0,
      localVelFwd: 0,
      localVelRight: 0,
      localAccelFwd: 0,
      yawRate: 0,
      poseFlow: 0,
      windX: 0,
      windZ: 0,
    },
  };
}

function wrapAngleDiff(target, current) {
  let d = target - current;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

export function stepGrounded3dLocomotion(loco, input = {}) {
  const x = Number(input.x) || 0;
  const z = Number(input.z) || 0;
  const targetYaw = Number.isFinite(input.targetYaw) ? Number(input.targetYaw) : 0;
  const t = Number(input.timeSec) || 0;
  const requestedPose = String(input.requestedPose || 'idle');
  const strideLength = Math.max(0.4, Number(input.strideLength) || 1.65);

  if (!loco.initialized) {
    loco.initialized = true;
    loco.prevX = x;
    loco.prevZ = z;
    loco.prevTime = t;
    loco.smoothYaw = targetYaw;
    loco.plantedFootX = x;
    loco.plantedFootZ = z;
    loco.stanceLocked = true;
    loco.supportFoot = 'L';
    loco.ikBlendWeight = 1;
    loco.swingLiftFactor = 0;
    loco.earlyRecoveryActive = false;
    loco.plantedFootDrift = 0;
  }

  let dt = t - loco.prevTime;
  if (!(dt > 0.0005 && dt < 0.25)) dt = 1 / 60;
  const dx = x - loco.prevX;
  const dz = z - loco.prevZ;
  const dist = Math.hypot(dx, dz);

  // Instantaneous & smoothed world velocity + acceleration
  const rawVx = dist > 1e-5 ? dx / dt : 0;
  const rawVz = dist > 1e-5 ? dz / dt : 0;
  const velLerp = Math.min(1, dt * 14.0);
  const prevVx = loco.vx;
  const prevVz = loco.vz;
  loco.vx += (rawVx - loco.vx) * velLerp;
  loco.vz += (rawVz - loco.vz) * velLerp;
  if (dist < 1e-4 && Math.hypot(loco.vx, loco.vz) < 1e-3) {
    loco.vx = 0;
    loco.vz = 0;
  }
  const ax = (loco.vx - prevVx) / dt;
  const az = (loco.vz - prevVz) / dt;

  // Evaluate yaw delta early so sharp 180° turns / dash jumps can trigger early step recovery
  const yawDiff = wrapAngleDiff(targetYaw, loco.smoothYaw);
  const isSharpTurn = Math.abs(yawDiff) >= 1.8;
  const isDashStep = dist > strideLength * 0.55;

  // Foot-locked stride: ONLY advances by real world displacement (strictly frozen when speed < 1e-3)
  const speed = Math.hypot(loco.vx, loco.vz);
  const isStationary = speed < 1e-3 && dist < 1e-4;
  loco.earlyRecoveryActive = false;

  if ((isSharpTurn || isDashStep) && !isStationary) {
    // Early step recovery on 180° pivot or dash leap: transfer support foot cleanly & restart plant ramp
    loco.supportFoot = loco.supportFoot === 'L' ? 'R' : 'L';
    loco.plantedFootX = x;
    loco.plantedFootZ = z;
    loco.stanceLocked = false;
    loco.earlyRecoveryActive = true;
    loco.ikBlendWeight = Math.min(loco.ikBlendWeight, 0.25);
    loco.plantedFootDrift = 0;
  }

  if (!isStationary && dist > 0.0015) {
    const prevCycle = Math.floor(loco.stridePhase * 2);
    loco.stridePhase = (loco.stridePhase + dist / strideLength) % 1000.0;
    const nextCycle = Math.floor(loco.stridePhase * 2);
    const cycleFrac = (loco.stridePhase * 2) - Math.floor(loco.stridePhase * 2);
    if (nextCycle !== prevCycle) {
      loco.supportFoot = (nextCycle & 1) === 0 ? 'L' : 'R';
      loco.plantedFootX = x;
      loco.plantedFootZ = z;
    }
    loco.stanceLocked = false;
    // Smooth ikBlendWeight ramp: 0 -> 1 on plant (first 25% of step), steady 1 mid-stance, 1 -> 0 on toe-off (last 25%)
    const targetIk = cycleFrac < 0.25
      ? cycleFrac / 0.25
      : (cycleFrac > 0.75 ? (1.0 - cycleFrac) / 0.25 : 1.0);
    loco.ikBlendWeight += (targetIk - loco.ikBlendWeight) * Math.min(1, dt * 18.0);
    loco.ikBlendWeight = Math.max(0, Math.min(1, loco.ikBlendWeight));
    loco.swingLiftFactor = Math.sin(cycleFrac * Math.PI) * Math.min(1, speed / 1.5);
    loco.plantedFootDrift = 0;
  } else if (isStationary) {
    // Lock planted support foot XZ during idle / stationary pivots (drift strictly <= 0.02 world units)
    if (!loco.stanceLocked) {
      loco.plantedFootX = x;
      loco.plantedFootZ = z;
      loco.stanceLocked = true;
    }
    const rawDrift = Math.hypot(x - loco.plantedFootX, z - loco.plantedFootZ);
    if (rawDrift > 0.02) {
      // Re-anchor smoothly only if teleported beyond lock tolerance
      loco.plantedFootX = x;
      loco.plantedFootZ = z;
      loco.plantedFootDrift = 0;
    } else {
      loco.plantedFootDrift = rawDrift;
    }
    loco.ikBlendWeight += (1.0 - loco.ikBlendWeight) * Math.min(1, dt * 16.0);
    if (loco.ikBlendWeight > 0.995) loco.ikBlendWeight = 1.0;
    loco.swingLiftFactor = speed < 1e-3 ? 0 : loco.swingLiftFactor * Math.max(0, 1 - dt * 18.0);
  }
  const targetBlend = (!isStationary && dist > 0.0015) ? Math.min(1.0, speed / 2.2) : 0.0;
  const blendRate = targetBlend > loco.moveBlend ? 12.0 : 10.5;
  loco.moveBlend += (targetBlend - loco.moveBlend) * Math.min(1, dt * blendRate);
  if (loco.moveBlend < 0.01 && targetBlend === 0) loco.moveBlend = 0;
  if (speed < 1e-3) loco.swingLiftFactor = 0;

  // Organic IDLE breathing cycle (calm 0.42 Hz)
  loco.idleBreathPhase = (loco.idleBreathPhase + dt * 0.42) % 1000.0;

  // Smooth yaw turn & banking lean for believable 90-degree turns
  const yawStep = yawDiff * Math.min(1, dt * 16.0);
  loco.smoothYaw += yawStep;
  loco.yawRate = yawStep / dt;
  const targetBank = Math.max(-0.14, Math.min(0.14, -loco.yawRate * 0.022 * (0.25 + loco.moveBlend * 0.75)));
  loco.bankRoll += (targetBank - loco.bankRoll) * Math.min(1, dt * 12.0);

  // Resolve combat vs. locomotion pose cleanly
  const isCombatPose =
    requestedPose === 'lunge' ||
    requestedPose === 'slash' ||
    requestedPose === 'cast' ||
    requestedPose === 'windup' ||
    requestedPose === 'ohk';
  if (isCombatPose) {
    loco.poseId = requestedPose;
    loco.posePhase = (t * 2.2) % 1000.0;
  } else if (loco.moveBlend > 0.08) {
    loco.poseId = 'run';
    loco.posePhase = loco.stridePhase;
  } else {
    loco.poseId = 'idle';
    loco.posePhase = loco.idleBreathPhase;
  }

  // Transform world velocity & acceleration into rig local forward (+Z) / right (+X) for cloth physics
  const fwdX = Math.cos(loco.smoothYaw);
  const fwdZ = Math.sin(loco.smoothYaw);
  const rightX = -fwdZ;
  const rightZ = fwdX;

  const ci = loco.clothInput;
  ci.dt = dt;
  ci.timeSec = t;
  ci.localVelFwd = loco.vx * fwdX + loco.vz * fwdZ;
  ci.localVelRight = loco.vx * rightX + loco.vz * rightZ;
  ci.localAccelFwd = ax * fwdX + az * fwdZ;
  ci.yawRate = loco.yawRate;
  ci.poseFlow = requestedPose === 'lunge' ? 1.05
    : requestedPose === 'slash' ? 0.65
      : requestedPose === 'cast' ? 0.35
        : (0.05 + loco.moveBlend * 0.58);
  ci.windX = Math.sin(t * 0.85) * 0.18;
  ci.windZ = Math.cos(t * 0.65) * 0.14;

  loco.poseOpts.moveBlend = loco.moveBlend;
  loco.poseOpts.ikBlendWeight = loco.ikBlendWeight;
  loco.poseOpts.swingLiftFactor = loco.swingLiftFactor;
  loco.prevX = x;
  loco.prevZ = z;
  loco.prevTime = t;
  loco.prevVx = loco.vx;
  loco.prevVz = loco.vz;
  return loco;
}

export const MIN_POSE_SEPARATION_DEG = 25;

/**
 * Computes maximum joint/limb angular separation in degrees between two pose descriptors
 * so idle, anticipation windup, and active strike silhouettes stay unmistakably distinct (>= 25°).
 */
export function computePoseSeparationDeg(poseA = {}, poseB = {}) {
  const keys = new Set([...Object.keys(poseA || {}), ...Object.keys(poseB || {})]);
  let maxDeg = 0;
  for (const k of keys) {
    const a = Number(poseA?.[k]);
    const b = Number(poseB?.[k]);
    if (!Number.isFinite(a) || !Number.isFinite(b)) continue;
    const deg = Math.abs(a - b) * (180 / Math.PI);
    if (deg > maxDeg) maxDeg = deg;
  }
  return maxDeg;
}

/**
 * Canonical silhouette joint targets (radians) enforcing >= 25° separation across idle/windup/strike.
 */
export const CANONICAL_COMBAT_POSE_ANGLES = Object.freeze({
  idle: Object.freeze({ shoulderR: 0.14, elbowR: 0.32, torsoPitch: 0.04, hipL: -0.05 }),
  windup: Object.freeze({ shoulderR: -1.18, elbowR: 0.88, torsoPitch: -0.26, hipL: 0.34 }),
  strike: Object.freeze({ shoulderR: 0.92, elbowR: 0.14, torsoPitch: 0.42, hipL: -0.44 }),
});

