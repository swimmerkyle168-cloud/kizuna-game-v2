/**
 * KIZUNA — Spore-Style Procedural Gait & Secondary Motion Solver (Pillar 1)
 *
 * Pure ES module (Node + Browser safe, zero per-frame allocations in hot loops).
 * Supports arbitrary multi-legged kitbashes (biped, quadruped, hexapod, arachnid)
 * using Law-of-Cosines 2-bone IK, neighbor-planted step gating, 38° HEIGHT_SCALE
 * arc lifts, and damped-spring secondary motion for wings, tails, crests, and weapons.
 */

import { HEIGHT_SCALE, FLOOR_SQUASH } from './projection_38deg.mjs';

export const PART_ROLES = Object.freeze(['leg', 'wing', 'tail', 'head', 'weapon', 'crest']);

export const DEFAULT_PROCEDURAL_GAIT_CONFIG = Object.freeze({
  enabled: false,
  strideScale: 1.0,
  flapHz: 2.4,
  tailDamping: 0.72,
  stepHeight: 0.24,
  angleLimitRad: 0.82,
});

function clampNum(v, lo, hi, fb) {
  const n = Number(v);
  return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : fb;
}

/**
 * Soft-clamps hip-to-foot reach above 88% max extension to prevent abrupt knee popping during pivots.
 */
export function clampSoftHipReach(dist, maxReach) {
  const m = Math.max(0.05, Number(maxReach) || 0.88);
  const d = Math.max(0, Number(dist) || 0);
  const softStart = m * 0.88;
  if (d <= softStart) return d;
  const span = Math.max(1e-4, m - softStart);
  const excess = (d - softStart) / span;
  return Math.min(m - 1e-4, softStart + span * (1 - Math.exp(-excess)));
}

export function normalizeProceduralGaitConfig(raw = null) {
  const r = raw && typeof raw === 'object' ? raw : {};
  return {
    enabled: Boolean(r.enabled),
    strideScale: Number(clampNum(r.strideScale, 0.25, 2.5, DEFAULT_PROCEDURAL_GAIT_CONFIG.strideScale).toFixed(3)),
    flapHz: Number(clampNum(r.flapHz, 0.4, 8.0, DEFAULT_PROCEDURAL_GAIT_CONFIG.flapHz).toFixed(3)),
    tailDamping: Number(clampNum(r.tailDamping, 0.15, 0.98, DEFAULT_PROCEDURAL_GAIT_CONFIG.tailDamping).toFixed(3)),
    stepHeight: Number(clampNum(r.stepHeight, 0.04, 0.8, DEFAULT_PROCEDURAL_GAIT_CONFIG.stepHeight).toFixed(3)),
    angleLimitRad: Number(clampNum(r.angleLimitRad, 0.15, 1.45, DEFAULT_PROCEDURAL_GAIT_CONFIG.angleLimitRad).toFixed(3)),
  };
}

/**
 * Pure Law-of-Cosines 2-bone IK solver.
 * Guarantees finite transforms (0 NaNs) and clamps reach to avoid hyperextension
 * or zero-length collapse. Accepts optional reusable `out` object for zero-alloc loops.
 */
export function solveTwoBoneIK(hip, footTarget, upperLen, lowerLen, bendDir = null, out = null) {
  const hx = Number.isFinite(hip?.x) ? hip.x : (Array.isArray(hip) ? Number(hip[0]) || 0 : 0);
  const hy = Number.isFinite(hip?.y) ? hip.y : (Array.isArray(hip) ? Number(hip[1]) || 0 : 0);
  const hz = Number.isFinite(hip?.z) ? hip.z : (Array.isArray(hip) ? Number(hip[2]) || 0 : 0);

  const tx = Number.isFinite(footTarget?.x) ? footTarget.x : (Array.isArray(footTarget) ? Number(footTarget[0]) || 0 : 0);
  const ty = Number.isFinite(footTarget?.y) ? footTarget.y : (Array.isArray(footTarget) ? Number(footTarget[1]) || 0 : 0);
  const tz = Number.isFinite(footTarget?.z) ? footTarget.z : (Array.isArray(footTarget) ? Number(footTarget[2]) || 0 : 0);

  const L1 = Math.max(0.02, Number.isFinite(upperLen) ? upperLen : 0.45);
  const L2 = Math.max(0.02, Number.isFinite(lowerLen) ? lowerLen : 0.45);

  let dx = tx - hx;
  let dy = ty - hy;
  let dz = tz - hz;
  let rawDist = Math.hypot(dx, dy, dz);

  const minReach = Math.abs(L1 - L2) + 1e-4;
  const maxReach = (L1 + L2) - 1e-4;
  const clamped = rawDist < minReach || rawDist > maxReach;

  if (rawDist < 1e-6) {
    dx = 0;
    dy = -1;
    dz = 0;
    rawDist = 1;
  }
  const invRaw = 1 / rawDist;
  const dirX = dx * invRaw;
  const dirY = dy * invRaw;
  const dirZ = dz * invRaw;

  const dist = Math.max(minReach, Math.min(maxReach, rawDist));

  // Law of cosines:
  // cos(alpha) = (L1^2 + dist^2 - L2^2) / (2 * L1 * dist)
  // cos(beta)  = (L1^2 + L2^2 - dist^2) / (2 * L1 * L2)
  const cosAlpha = clampNum((L1 * L1 + dist * dist - L2 * L2) / (2 * L1 * dist), -1, 1, 1);
  const cosBeta = clampNum((L1 * L1 + L2 * L2 - dist * dist) / (2 * L1 * L2), -1, 1, -1);

  const alpha = Math.acos(cosAlpha);
  const interiorKnee = Math.acos(cosBeta);
  const bendAngle = Math.PI - interiorKnee;

  // Compute orthogonal pole vector from bendDir (Gram-Schmidt)
  let bx = Number.isFinite(bendDir?.x) ? bendDir.x : (Array.isArray(bendDir) ? Number(bendDir[0]) || 0 : 0);
  let by = Number.isFinite(bendDir?.y) ? bendDir.y : (Array.isArray(bendDir) ? Number(bendDir[1]) || 0 : 0);
  let bz = Number.isFinite(bendDir?.z) ? bendDir.z : (Array.isArray(bendDir) ? Number(bendDir[2]) || 0 : 1);

  const dotBD = bx * dirX + by * dirY + bz * dirZ;
  let px = bx - dotBD * dirX;
  let py = by - dotBD * dirY;
  let pz = bz - dotBD * dirZ;
  let pLen = Math.hypot(px, py, pz);
  if (pLen < 1e-5) {
    // Fallback orthogonal axis when bendDir is collinear with hip->foot
    const fx = Math.abs(dirX) < 0.8 ? 1 : 0;
    const fy = Math.abs(dirX) < 0.8 ? 0 : 1;
    px = dirY * 0 - dirZ * fy;
    py = dirZ * fx - dirX * 0;
    pz = dirX * fy - dirY * fx;
    pLen = Math.hypot(px, py, pz) || 1;
  }
  px /= pLen;
  py /= pLen;
  pz /= pLen;

  const along = L1 * cosAlpha;
  const outMag = L1 * Math.sin(alpha);

  const kx = hx + dirX * along + px * outMag;
  const ky = hy + dirY * along + py * outMag;
  const kz = hz + dirZ * along + pz * outMag;

  const fxOut = hx + dirX * dist;
  const fyOut = hy + dirY * dist;
  const fzOut = hz + dirZ * dist;

  // Compute pitch-plane upper & lower joint angles cleanly
  const upperAngle = Math.atan2(kz - hz, -(ky - hy) || 1e-6);
  const lowerAngle = Math.atan2(fzOut - kz, -(fyOut - ky) || 1e-6) - upperAngle;

  const res = out || {
    knee: { x: 0, y: 0, z: 0 },
    foot: { x: 0, y: 0, z: 0 },
    upperAngle: 0,
    lowerAngle: 0,
    bendAngle: 0,
    clamped: false,
    reach: 0,
  };
  res.knee.x = kx;
  res.knee.y = ky;
  res.knee.z = kz;
  res.foot.x = fxOut;
  res.foot.y = fyOut;
  res.foot.z = fzOut;
  res.upperAngle = upperAngle;
  res.lowerAngle = lowerAngle;
  res.bendAngle = bendAngle;
  res.clamped = clamped;
  res.reach = dist;
  return res;
}

/**
 * Builds a pre-allocated procedural locomotion state from arbitrary tagged parts.
 * Automatically groups legs by side (x < 0 left, x >= 0 right) and leg length
 * to assign alternating biped, quadruped, hexapod, or arachnid gait phases.
 */
export function createProceduralRigState(parts = [], config = null) {
  const cfg = normalizeProceduralGaitConfig(config);
  const normParts = [];
  const legIndices = [];

  for (let i = 0; i < parts.length; i++) {
    const p = parts[i];
    if (!p || typeof p !== 'object') continue;
    const role = PART_ROLES.includes(p.role) ? p.role : 'crest';
    const hipArr = Array.isArray(p.hipPos) ? p.hipPos : [Number(p.x) || 0, Number(p.y) || 0.85, Number(p.z) || 0];
    const homeArr = Array.isArray(p.homePos)
      ? p.homePos
      : [hipArr[0], 0, hipArr[2]];
    const side = hipArr[0] < 0 ? -1 : 1;
    const upperLen = Math.max(0.08, Number(p.upperLen) || 0.44);
    const lowerLen = Math.max(0.08, Number(p.lowerLen) || 0.44);
    const bendArr = Array.isArray(p.bendDir) ? p.bendDir : [side * 0.25, 0.15, 0.92];

    const slot = {
      id: String(p.id || `${role}_${i}`),
      role,
      side,
      legLength: upperLen + lowerLen,
      hip: { x: Number(hipArr[0]) || 0, y: Number(hipArr[1]) || 0, z: Number(hipArr[2]) || 0 },
      home: { x: Number(homeArr[0]) || 0, y: Number(homeArr[1]) || 0, z: Number(homeArr[2]) || 0 },
      upperLen,
      lowerLen,
      bendDir: { x: Number(bendArr[0]) || 0, y: Number(bendArr[1]) || 0, z: Number(bendArr[2]) || 1 },
      phaseOffset: 0,
      chainIndex: Math.max(0, Math.round(Number(p.chainIndex) || 0)),
      angleLimit: clampNum(p.angleLimit, 0.15, 1.45, cfg.angleLimitRad),
      // Mutable pre-allocated runtime fields
      planted: true,
      swingT: 0,
      stepLiftZ: 0,
      footTarget: { x: Number(homeArr[0]) || 0, y: Number(homeArr[1]) || 0, z: Number(homeArr[2]) || 0 },
      ik: {
        knee: { x: 0, y: 0, z: 0 },
        foot: { x: 0, y: 0, z: 0 },
        upperAngle: 0,
        lowerAngle: 0,
        bendAngle: 0,
        clamped: false,
        reach: upperLen + lowerLen,
      },
      springAngle: 0,
      springVel: 0,
      rotX: 0,
      rotY: 0,
      rotZ: 0,
      offsetY: 0,
      neighborIndices: [],
    };
    const idx = normParts.length;
    normParts.push(slot);
    if (role === 'leg') legIndices.push(idx);
  }

  // Group legs by side (left: x < 0, right: x >= 0) sorted front-to-back (z desc) & length
  const leftLegs = legIndices
    .filter((i) => normParts[i].side < 0)
    .sort((a, b) => (normParts[b].hip.z - normParts[a].hip.z) || (normParts[b].legLength - normParts[a].legLength));
  const rightLegs = legIndices
    .filter((i) => normParts[i].side >= 0)
    .sort((a, b) => (normParts[b].hip.z - normParts[a].hip.z) || (normParts[b].legLength - normParts[a].legLength));

  const pairCount = Math.max(leftLegs.length, rightLegs.length);
  for (let rank = 0; rank < pairCount; rank++) {
    const lIdx = leftLegs[rank];
    const rIdx = rightLegs[rank];
    // Alternating tripod/trot/biped phase assignment:
    // rank 0: L=0.0, R=0.5 | rank 1: L=0.5, R=0.0 | rank 2: L=0.0, R=0.5 ...
    const evenRank = (rank % 2) === 0;
    if (lIdx !== undefined) normParts[lIdx].phaseOffset = evenRank ? 0.0 : 0.5;
    if (rIdx !== undefined) normParts[rIdx].phaseOffset = evenRank ? 0.5 : 0.0;
  }

  // Wire neighbor-planted relationships (opposite side same rank + adjacent same side)
  for (let rank = 0; rank < pairCount; rank++) {
    const lIdx = leftLegs[rank];
    const rIdx = rightLegs[rank];
    if (lIdx !== undefined) {
      if (rIdx !== undefined) normParts[lIdx].neighborIndices.push(rIdx);
      if (rank > 0 && leftLegs[rank - 1] !== undefined) normParts[lIdx].neighborIndices.push(leftLegs[rank - 1]);
      if (rank + 1 < leftLegs.length) normParts[lIdx].neighborIndices.push(leftLegs[rank + 1]);
    }
    if (rIdx !== undefined) {
      if (lIdx !== undefined) normParts[rIdx].neighborIndices.push(lIdx);
      if (rank > 0 && rightLegs[rank - 1] !== undefined) normParts[rIdx].neighborIndices.push(rightLegs[rank - 1]);
      if (rank + 1 < rightLegs.length) normParts[rIdx].neighborIndices.push(rightLegs[rank + 1]);
    }
  }

  return {
    config: cfg,
    parts: normParts,
    legIndices,
    leftLegs,
    rightLegs,
    gaitKind: legIndices.length <= 2 ? 'biped' : (legIndices.length <= 4 ? 'quadruped' : 'multi_legged'),
    bodyBobY: 0,
    bodyRollZ: 0,
    prevSpeed: 0,
  };
}

/**
 * Zero-allocation procedural locomotion & secondary-motion step.
 */
export function stepProceduralCreatureGait(rigState, dt = 1 / 60, moveSpeed = 1.0, phaseTime = 0) {
  if (!rigState || !Array.isArray(rigState.parts)) return rigState;
  const safeDt = clampNum(dt, 0.001, 0.1, 1 / 60);
  const speed = clampNum(moveSpeed, 0, 5.0, 0);
  const cfg = rigState.config || DEFAULT_PROCEDURAL_GAIT_CONFIG;
  const parts = rigState.parts;
  const legIndices = rigState.legIndices || [];
  const strideScale = cfg.strideScale || 1.0;
  const stepHeight = cfg.stepHeight || 0.24;
  const flapHz = cfg.flapHz || 2.4;
  const tailDamping = cfg.tailDamping ?? 0.72;

  // Cycle frequency scales gently with average leg length (shorter legs cycle faster)
  let avgLegLen = 0.88;
  if (legIndices.length > 0) {
    let sum = 0;
    for (let i = 0; i < legIndices.length; i++) sum += parts[legIndices[i]].legLength;
    avgLegLen = Math.max(0.25, sum / legIndices.length);
  }
  const cycleHz = (1.35 + speed * 1.15) * (0.88 / avgLegLen);
  const baseCycle = phaseTime * cycleHz;

  let liftedCount = 0;
  let rollAccum = 0;

  // Pass 1: Step legs with neighbor-planted gating & 38° HEIGHT_SCALE arc lift (frozen when speed < 1e-3)
  const isStopped = speed < 1e-3;
  for (let i = 0; i < legIndices.length; i++) {
    const leg = parts[legIndices[i]];
    const localPhase = ((baseCycle + leg.phaseOffset) % 1 + 1) % 1;
    const wantsSwing = !isStopped && speed > 0.03 && localPhase < 0.46;

    // Neighbor-planted gate: allow lifting only if all immediate neighbors aren't currently mid-swing
    let neighborPlanted = true;
    const neighbors = leg.neighborIndices;
    if (neighbors.length > 0) {
      let plantedNeighbors = 0;
      for (let n = 0; n < neighbors.length; n++) {
        if (parts[neighbors[n]].planted) plantedNeighbors++;
      }
      neighborPlanted = plantedNeighbors > 0;
    }

    const inSwing = wantsSwing && (neighborPlanted || !leg.planted);
    leg.planted = !inSwing;

    const strideAmp = leg.legLength * 0.34 * strideScale * Math.min(1.4, speed);
    let forwardZ = 0;
    let liftY = 0;

    if (inSwing) {
      const sT = localPhase / 0.46; // 0..1 across swing
      leg.swingT = sT;
      forwardZ = (sT * 2 - 1) * strideAmp;
      // Vertical step arc scaled by canonical 38° HEIGHT_SCALE
      liftY = Math.sin(sT * Math.PI) * stepHeight * HEIGHT_SCALE * Math.min(1.25, 0.35 + speed * 0.75);
      liftedCount++;
      rollAccum += leg.side * liftY;
    } else {
      const stanceT = speed > 0.03 ? ((localPhase - 0.46) / 0.54) : 0.5;
      leg.swingT = 0;
      forwardZ = (1 - stanceT * 2) * strideAmp * (speed > 0.03 ? 1 : 0);
      liftY = 0;
    }

    leg.stepLiftZ = liftY;
    leg.footTarget.x = leg.home.x;
    leg.footTarget.y = leg.home.y + liftY;
    leg.footTarget.z = leg.home.z + forwardZ * FLOOR_SQUASH;

    solveTwoBoneIK(leg.hip, leg.footTarget, leg.upperLen, leg.lowerLen, leg.bendDir, leg.ik);
    leg.rotX = clampNum(leg.ik.upperAngle, -leg.angleLimit, leg.angleLimit, 0);
    leg.rotZ = clampNum(leg.ik.bendAngle * 0.35 * leg.side, -leg.angleLimit, leg.angleLimit, 0);
    leg.offsetY = liftY;
  }

  // Body vertical bob & lateral roll driven by stride rhythm
  rigState.bodyBobY = speed > 0.03
    ? Math.abs(Math.sin(baseCycle * Math.PI * 2)) * 0.055 * strideScale * HEIGHT_SCALE
    : Math.sin(phaseTime * 2.2) * 0.015;
  rigState.bodyRollZ = clampNum(rollAccum * 0.28, -0.22, 0.22, 0);

  // Pass 2: Secondary motion for wings, tails, crests, heads, and weapons
  const accel = (speed - rigState.prevSpeed) / safeDt;
  rigState.prevSpeed = speed;
  const omega = Math.PI * 2 * flapHz;

  for (let i = 0; i < parts.length; i++) {
    const part = parts[i];
    if (part.role === 'leg') continue;

    const lim = part.angleLimit;
    if (part.role === 'wing') {
      const flap = Math.sin(phaseTime * omega + part.chainIndex * 0.35);
      const secondaryLag = Math.cos(phaseTime * omega + part.chainIndex * 0.35) * 0.14;
      part.rotZ = clampNum((0.35 + flap * 0.48) * part.side, -lim, lim, 0);
      part.rotY = clampNum((0.18 + secondaryLag) * part.side, -lim, lim, 0);
      part.rotX = clampNum(flap * 0.12, -lim, lim, 0);
      part.offsetY = flap * 0.04 * HEIGHT_SCALE;
    } else if (part.role === 'tail' || part.role === 'crest') {
      // Damped spring trailing-joint solver
      const phaseLag = part.chainIndex * 0.65;
      const targetAngle = Math.sin(baseCycle * Math.PI * 2 - phaseLag) * (0.24 + speed * 0.16)
        - clampNum(accel * 0.02, -0.25, 0.25, 0);
      const stiffness = 28.0;
      const damping = 4.0 + tailDamping * 10.0;
      const force = (targetAngle - part.springAngle) * stiffness - part.springVel * damping;
      part.springVel += force * safeDt;
      part.springAngle = clampNum(part.springAngle + part.springVel * safeDt, -lim, lim, 0);
      part.rotY = part.springAngle;
      part.rotX = clampNum(-Math.abs(part.springAngle) * 0.22 - speed * 0.08, -lim, lim, 0);
      part.rotZ = clampNum(part.springAngle * 0.35, -lim, lim, 0);
    } else if (part.role === 'weapon') {
      // Follow-through inertia + counter-swing
      const target = -Math.sin(baseCycle * Math.PI * 2) * 0.22 * Math.min(1.2, 0.25 + speed)
        + clampNum(-accel * 0.025, -0.3, 0.3, 0);
      const stiffness = 24.0;
      const damping = 5.5 + tailDamping * 8.0;
      const force = (target - part.springAngle) * stiffness - part.springVel * damping;
      part.springVel += force * safeDt;
      part.springAngle = clampNum(part.springAngle + part.springVel * safeDt, -lim, lim, 0);
      part.rotX = part.springAngle;
      part.rotZ = clampNum(part.springAngle * 0.25 * part.side, -lim, lim, 0);
    } else if (part.role === 'head') {
      // Stabilization counter-nod against body bob
      part.rotX = clampNum(-rigState.bodyBobY * 1.4, -lim * 0.5, lim * 0.5, 0);
      part.rotY = clampNum(Math.sin(phaseTime * 1.6) * 0.08, -lim * 0.5, lim * 0.5, 0);
      part.rotZ = clampNum(-rigState.bodyRollZ * 0.65, -lim * 0.5, lim * 0.5, 0);
    }
  }

  return rigState;
}

/**
 * Applies Spore-style procedural gait & secondary motion onto a Three.js character rig
 * (works on humanoid, quadruped, flying insect, arachnid spider, and ground insect rigs)
 * during live Forge preview and 38° `.kpack.json` baking.
 */
export function applyProceduralGaitToThreeRig(rig, rawConfig = null, phaseTime = 0, moveSpeed = 1.0, partRoleTags = null) {
  const cfg = normalizeProceduralGaitConfig(rawConfig);
  if (!cfg.enabled || !rig?.bones) return null;

  if (!rig._proceduralGaitState || rig._proceduralGaitSig !== `${Object.keys(rig.bones).length}:${cfg.strideScale}:${cfg.flapHz}:${cfg.tailDamping}`) {
    const parts = [];
    const b = rig.bones;
    const addLeg = (id, hipX, hipY, hipZ, upperLen, lowerLen) => {
      parts.push({ id, role: 'leg', hipPos: [hipX, hipY, hipZ], homePos: [hipX, 0, hipZ], upperLen, lowerLen });
    };

    if (b.thigh_L && b.thigh_R) {
      addLeg('thigh_L', -0.14, 0.92, 0, 0.44, 0.44);
      addLeg('thigh_R', 0.14, 0.92, 0, 0.44, 0.44);
    }
    if (b.front_leg_L) addLeg('front_leg_L', -0.22, 0.82, 0.34, 0.42, 0.42);
    if (b.front_leg_R) addLeg('front_leg_R', 0.22, 0.82, 0.34, 0.42, 0.42);
    if (b.hind_leg_L) addLeg('hind_leg_L', -0.22, 0.82, -0.34, 0.42, 0.42);
    if (b.hind_leg_R) addLeg('hind_leg_R', 0.22, 0.82, -0.34, 0.42, 0.42);

    // Arachnid / insect multi-legs (leg_L0..leg_L3, leg_R0..leg_R3)
    for (let li = 0; li < 4; li++) {
      if (b[`leg_L${li}`]) addLeg(`leg_L${li}`, -0.32, 0.65, 0.36 - li * 0.24, 0.40, 0.42);
      if (b[`leg_R${li}`]) addLeg(`leg_R${li}`, 0.32, 0.65, 0.36 - li * 0.24, 0.40, 0.42);
    }

    if (b.wing_L) parts.push({ id: 'wing_L', role: 'wing', hipPos: [-0.24, 1.38, -0.1], chainIndex: 0 });
    if (b.wing_R) parts.push({ id: 'wing_R', role: 'wing', hipPos: [0.24, 1.38, -0.1], chainIndex: 0 });
    if (b.tail_0 || b.tail || b.abdomen) {
      parts.push({ id: b.tail_0 ? 'tail_0' : (b.tail ? 'tail' : 'abdomen'), role: 'tail', hipPos: [0, 0.9, -0.35], chainIndex: 0 });
    }
    if (b.tail_1) parts.push({ id: 'tail_1', role: 'tail', hipPos: [0, 0.85, -0.58], chainIndex: 1 });
    if (b.head) parts.push({ id: 'head', role: 'head', hipPos: [0, 1.62, 0], chainIndex: 0 });
    if (b.hand_R) parts.push({ id: 'hand_R', role: 'weapon', hipPos: [0.34, 1.05, 0.1], chainIndex: 0 });
    if (b.hand_L) parts.push({ id: 'hand_L', role: 'weapon', hipPos: [-0.34, 1.05, 0.1], chainIndex: 1 });

    // Optional explicit role tags from recipe.partRoleTags
    if (partRoleTags && typeof partRoleTags === 'object') {
      for (const [slotId, roleTag] of Object.entries(partRoleTags)) {
        if (!PART_ROLES.includes(roleTag)) continue;
        if (parts.some((p) => p.id === slotId)) continue;
        parts.push({ id: slotId, role: roleTag, hipPos: [slotId.endsWith('_L') ? -0.25 : 0.25, 1.0, 0], chainIndex: 1 });
      }
    }

    rig._proceduralGaitState = createProceduralRigState(parts, cfg);
    rig._proceduralGaitSig = `${Object.keys(rig.bones).length}:${cfg.strideScale}:${cfg.flapHz}:${cfg.tailDamping}`;
  } else {
    rig._proceduralGaitState.config = cfg;
  }

  const st = stepProceduralCreatureGait(rig._proceduralGaitState, 1 / 60, moveSpeed, phaseTime);
  const b = rig.bones;

  if (b.pelvis) {
    b.pelvis.position.y += st.bodyBobY;
    b.pelvis.rotation.z += st.bodyRollZ;
  }

  for (let i = 0; i < st.parts.length; i++) {
    const p = st.parts[i];
    const bone = b[p.id];
    if (!bone) continue;
    if (p.role === 'leg') {
      bone.rotation.x += p.rotX * 0.65;
      bone.rotation.z += p.rotZ * 0.35;
      // Apply matching knee bend on calf if present
      const calfId = p.id.replace('thigh_', 'calf_');
      if (calfId !== p.id && b[calfId]) {
        b[calfId].rotation.x += Math.max(0, p.ik.bendAngle * 0.45);
      }
    } else if (p.role === 'wing') {
      bone.rotation.z += p.rotZ * 0.55;
      bone.rotation.y += p.rotY * 0.45;
    } else if (p.role === 'tail' || p.role === 'crest') {
      bone.rotation.y += p.rotY * 0.7;
      bone.rotation.x += p.rotX * 0.45;
    } else if (p.role === 'weapon') {
      bone.rotation.x += p.rotX * 0.55;
      bone.rotation.z += p.rotZ * 0.35;
    } else if (p.role === 'head') {
      bone.rotation.x += p.rotX;
      bone.rotation.y += p.rotY;
      bone.rotation.z += p.rotZ;
    }
  }

  return st;
}
