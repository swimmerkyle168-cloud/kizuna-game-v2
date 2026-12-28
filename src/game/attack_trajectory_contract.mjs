/**
 * KIZUNA — Single Authoritative 60Hz Attack Trajectory Contract
 *
 * Unifies:
 *   TELEGRAPH = PREDICTED DANGER
 *   PROJECTILE = ACTUAL MOTION
 *   TRAIL = RING-BUFFER HISTORY OF ACTUAL MOTION
 *   HITBOX = CONTINUOUS SWEPT CONTACT ENVELOPE
 *   DAMAGE = VERIFIED CONTACT EVENT
 *
 * Modeled on documented Unreal (PredictProjectilePath / swept ProjectileMovementComponent),
 * Dota 2 / Source 2 (CreateLinearProjectile / CreateTrackingProjectile), Unity (FixedUpdate +
 * continuous swept queries), Godot (fixed physics tick + ShapeCast), SC2 (Missile Movers /
 * Launch Sites), and WoW (crisp hard-edge telegraphs + live homing reticles).
 */

export const TRAIL_RING_CAPACITY = 14;

export const TARGETING_POLICIES = Object.freeze({
  FIXED_LOCK: 'FIXED_LOCK',
  HOMING: 'HOMING',
  RE_AIM: 'RE_AIM',
  BOOMERANG: 'BOOMERANG',
  ORBIT: 'ORBIT',
  BUNGEE_MULTI_TURN: 'BUNGEE_MULTI_TURN',
  DESCENDING: 'DESCENDING',
  PHYSICAL_SWEEP: 'PHYSICAL_SWEEP',
  PERSISTENT_ZONE: 'PERSISTENT_ZONE',
});

export const AOE_CAUSALITY = Object.freeze({
  FALLING_PROJECTILE: 'FALLING_PROJECTILE',
  LAUNCHED_PROJECTILE: 'LAUNCHED_PROJECTILE',
  GROUND_ERUPTION: 'GROUND_ERUPTION',
  MAGICAL_FIELD: 'MAGICAL_FIELD',
  PHYSICAL_STRIKE: 'PHYSICAL_STRIKE',
  PERSISTENT_CONSTRUCT: 'PERSISTENT_CONSTRUCT',
  INSTANT_CAST: 'INSTANT_CAST',
});

function finiteOr(val, fallback = 0) {
  return typeof val === 'number' && Number.isFinite(val) ? val : fallback;
}

/**
 * Classifies any canonical boss attack spec (all 210 slots) into its exact targeting policy
 * so telegraphs obey WoW + Dota 2 rules without converting unique attacks into generic sectors.
 */
export function resolveAttackTargetingPolicy(spec = {}) {
  const ek = String(spec.effectKind || '').toLowerCase();
  const ac = String(spec.attackClass || spec.class || '').toUpperCase();
  if (spec.homing || ek.includes('homing') || ek.includes('tracking')) return TARGETING_POLICIES.HOMING;
  if (ek.includes('bungee_4turn') || ek.includes('bungee_turn') || ek.includes('bungee_card')) return TARGETING_POLICIES.BUNGEE_MULTI_TURN;
  if (ek.includes('orbit') || ek.includes('9card') || ek.includes('hammer_ring')) return TARGETING_POLICIES.ORBIT;
  if (ek.includes('boomerang') || ek.includes('chakram') || ek.includes('hook') || ek.includes('anchor')) return TARGETING_POLICIES.BOOMERANG;
  if (ek.includes('meteor') || ek.includes('starfall') || ek.includes('blizzard') || ek.includes('drop') || ek.includes('rain') || ek.includes('hail')) {
    return TARGETING_POLICIES.DESCENDING;
  }
  if (ek.includes('reaim') || ek.includes('re_aim') || ek.includes('multi_beat') || ek.includes('triple_slam')) return TARGETING_POLICIES.RE_AIM;
  if (ek.includes('wall') || ek.includes('cage') || ek.includes('barrier') || ek.includes('puddle') || ek.includes('caltrop') || ek.includes('aura') || ek.includes('field') || ek.includes('quake') || ek.includes('spire')) {
    return TARGETING_POLICIES.PERSISTENT_ZONE;
  }
  if (ac === 'MELEE' || ac === 'SWEEP' || ac === 'CLEAVE' || ek.includes('iaijutsu') || ek.includes('swipe') || ek.includes('slash') || ek.includes('mallet') || ek.includes('slam')) {
    return TARGETING_POLICIES.PHYSICAL_SWEEP;
  }
  return TARGETING_POLICIES.FIXED_LOCK;
}

/**
 * Classifies canonical AoE / impact causality so falling meteors always show descending boulders,
 * instant fields never invent fake projectiles, and ground eruptions visibly rise from the floor.
 */
export function resolveAoeCausality(spec = {}) {
  const ek = String(spec.effectKind || '').toLowerCase();
  const ac = String(spec.attackClass || spec.class || '').toUpperCase();
  if (ek.includes('meteor') || ek.includes('starfall') || ek.includes('blizzard') || ek.includes('rain') || ek.includes('hail') || ek.includes('light_strike')) {
    return AOE_CAUSALITY.FALLING_PROJECTILE;
  }
  if (ek.includes('cage') || ek.includes('barrier') || ek.includes('wall') || ek.includes('spire') || ek.includes('caltrop') || ek.includes('planted')) {
    return AOE_CAUSALITY.PERSISTENT_CONSTRUCT;
  }
  if (ek.includes('quake') || ek.includes('eruption') || ek.includes('slam') || ek.includes('geyser') || ek.includes('nova') || ek.includes('ring')) {
    return AOE_CAUSALITY.GROUND_ERUPTION;
  }
  if (ek.includes('aura') || ek.includes('puddle') || ek.includes('field') || ek.includes('eclipse') || ek.includes('zone')) {
    return AOE_CAUSALITY.MAGICAL_FIELD;
  }
  if (ac === 'MELEE' || ac === 'SWEEP' || ac === 'CLEAVE' || ek.includes('iaijutsu') || ek.includes('swipe') || ek.includes('slash') || ek.includes('mallet')) {
    return AOE_CAUSALITY.PHYSICAL_STRIKE;
  }
  if (ac === 'BEAM_CORRIDOR' || ek.includes('beam')) {
    return AOE_CAUSALITY.INSTANT_CAST;
  }
  return AOE_CAUSALITY.LAUNCHED_PROJECTILE;
}

let _trajSeq = 1;

/**
 * Creates a finite-number-validated authoritative AttackTrajectory record shared by
 * telegraph prediction, projectile stepping, renderer trails, LAN server, and Sandbox Inspector.
 */
export function createAttackTrajectory(cfg = {}) {
  const sx = finiteOr(cfg.sourceX ?? cfg.x, 0);
  const sy = finiteOr(cfg.sourceY ?? cfg.y, 0);
  const sz = finiteOr(cfg.sourceZ ?? cfg.elevationZ, 42);
  const tx = finiteOr(cfg.targetX, sx);
  const ty = finiteOr(cfg.targetY, sy + 180);
  const tz = finiteOr(cfg.targetZ, 36);
  const ang = Number.isFinite(cfg.aimAngle) ? cfg.aimAngle : Math.atan2(ty - sy, tx - sx);
  const speed = Math.max(0, finiteOr(cfg.speed, 0));
  const vx = Number.isFinite(cfg.vx) ? cfg.vx : Math.cos(ang) * speed;
  const vy = Number.isFinite(cfg.vy) ? cfg.vy : Math.sin(ang) * speed;
  const castId = cfg.castId || `traj_${_trajSeq++}`;

  return {
    attackId: String(cfg.attackId || 'A01'),
    bossId: String(cfg.bossId || ''),
    castId,
    sourceEntityId: cfg.sourceEntityId || 0,
    sourceSocket: String(cfg.sourceSocket || 'MUZZLE'),
    sourceWorldPos: { x: sx, y: sy, z: sz },
    targetId: cfg.targetId || 'player',
    targetSnapshot: {
      x: tx,
      y: ty,
      z: tz,
      vx: finiteOr(cfg.targetVx, 0),
      vy: finiteOr(cfg.targetVy, 0),
      tick: Math.max(0, Math.floor(finiteOr(cfg.snapshotTick ?? cfg.launchTick, 0))),
    },
    targetingPolicy: cfg.targetingPolicy || TARGETING_POLICIES.FIXED_LOCK,
    aoeCausality: cfg.aoeCausality || AOE_CAUSALITY.LAUNCHED_PROJECTILE,
    launchTick: Math.max(0, Math.floor(finiteOr(cfg.launchTick, 0))),
    aimAngle: ang,
    launchVelocity: { vx, vy, speed: Math.hypot(vx, vy) },
    motionProfile: {
      ax: finiteOr(cfg.ax, 0),
      ay: finiteOr(cfg.ay, 0),
      maxRangePx: Math.max(0, finiteOr(cfg.maxRangePx, 0)),
      maxLifeFrames: Math.max(1, Math.floor(finiteOr(cfg.maxLifeFrames, 120))),
      loopAmp: finiteOr(cfg.loopAmp, 0),
      loopFreq: finiteOr(cfg.loopFreq, 0.22),
      loopPhase: finiteOr(cfg.loopPhase, 0),
      boomerangAtFrame: Math.max(0, Math.floor(finiteOr(cfg.boomerangAtFrame, 0))),
      bungeeTurns: Math.max(0, Math.floor(finiteOr(cfg.bungeeTurns, 0))),
      bungeeLegRange: Math.max(20, finiteOr(cfg.bungeeLegRange, 220)),
      bungeeTurnSign: cfg.bungeeTurnSign === -1 ? -1 : 1,
      orbitRadius: Math.max(0, finiteOr(cfg.orbitRadius, 0)),
      orbitSpeed: finiteOr(cfg.orbitSpeed, 0.048),
      orbitHoverFrames: Math.max(0, Math.floor(finiteOr(cfg.orbitHoverFrames, 0))),
      descentFrames: Math.max(0, Math.floor(finiteOr(cfg.descentFrames, 0))),
    },
    collisionGeometry: {
      radius: Math.max(1, finiteOr(cfg.radius, 12)),
      elevationZ: sz,
      strikeThicknessZ: Math.max(8, finiteOr(cfg.strikeThicknessZ, 36)),
    },
    impactPolicy: String(cfg.impactPolicy || 'ON_CONTACT'),
    despawnPolicy: String(cfg.despawnPolicy || 'RANGE_OR_WALL'),
  };
}

/**
 * Single shared motion evaluator for deterministic trajectory prediction (telegraphs &
 * Sandbox Attack Inspector). Evaluates exact (x, y, z, angle) at `tickOffset` ticks post-launch.
 */
export function evaluateTrajectoryAtTick(traj, tickOffset) {
  const tMax = traj.motionProfile.maxLifeFrames || 120;
  const ticks = Math.max(0, Math.min(tMax, Math.floor(finiteOr(tickOffset, 0))));
  let x = traj.sourceWorldPos.x;
  let y = traj.sourceWorldPos.y;
  let z = traj.sourceWorldPos.z;
  let vx = traj.launchVelocity.vx;
  let vy = traj.launchVelocity.vy;
  const mp = traj.motionProfile;
  let traveled = 0;
  let turnsLeft = mp.bungeeTurns;
  let legTraveled = 0;
  let returned = false;
  let orbitMode = false;
  let orbitAngle = Math.atan2(vy, vx);
  const startX = x;
  const startY = y;

  if (traj.targetingPolicy === TARGETING_POLICIES.DESCENDING && mp.descentFrames > 0) {
    const u = Math.min(1, ticks / mp.descentFrames);
    x = traj.sourceWorldPos.x + (traj.targetSnapshot.x - traj.sourceWorldPos.x) * u;
    y = traj.sourceWorldPos.y + (traj.targetSnapshot.y - traj.sourceWorldPos.y) * u;
    z = (1 - u) * Math.max(180, traj.sourceWorldPos.z);
    const a = Math.atan2(traj.targetSnapshot.y - traj.sourceWorldPos.y, traj.targetSnapshot.x - traj.sourceWorldPos.x);
    return { x, y, z, vx, vy, angle: a, traveled: Math.hypot(x - startX, y - startY), done: u >= 1 };
  }

  for (let f = 1; f <= ticks; f++) {
    if (mp.boomerangAtFrame > 0 && !returned && f >= mp.boomerangAtFrame) {
      returned = true;
      vx = -vx;
      vy = -vy;
    }
    vx += mp.ax;
    vy += mp.ay;
    let stepVx = vx;
    let stepVy = vy;
    if (mp.loopAmp > 0) {
      const baseSpd = Math.hypot(vx, vy) || 1;
      const nx = -vy / baseSpd;
      const ny = vx / baseSpd;
      const osc = Math.cos(f * mp.loopFreq + mp.loopPhase) * mp.loopAmp;
      stepVx += nx * osc;
      stepVy += ny * osc;
    }
    if (orbitMode) {
      orbitAngle += mp.orbitSpeed;
      x = startX + Math.cos(orbitAngle) * mp.orbitRadius;
      y = startY + Math.sin(orbitAngle) * mp.orbitRadius;
      if (f >= mp.orbitHoverFrames) {
        return { x, y, z, vx, vy, angle: orbitAngle + Math.PI * 0.5, traveled, done: true };
      }
      continue;
    }
    x += stepVx;
    y += stepVy;
    const dist = Math.hypot(stepVx, stepVy);
    traveled += dist;
    if (mp.orbitRadius > 0 && mp.orbitHoverFrames > 0 && traveled >= mp.orbitRadius) {
      orbitAngle = Math.atan2(y - startY, x - startX);
      orbitMode = true;
    }
    if (turnsLeft > 0) {
      legTraveled += dist;
      if (legTraveled >= mp.bungeeLegRange) {
        legTraveled = 0;
        turnsLeft--;
        const spd = Math.hypot(vx, vy) || 8;
        const curA = Math.atan2(vy, vx) + mp.bungeeTurnSign * (Math.PI * 0.5);
        vx = Math.cos(curA) * spd;
        vy = Math.sin(curA) * spd;
      }
    }
    if (mp.maxRangePx > 0 && traveled >= mp.maxRangePx && !orbitMode) {
      return { x, y, z, vx, vy, angle: Math.atan2(stepVy, stepVx), traveled, done: true };
    }
  }

  return {
    x,
    y,
    z,
    vx,
    vy,
    angle: orbitMode ? orbitAngle + Math.PI * 0.5 : Math.atan2(vy, vx),
    traveled,
    done: ticks >= tMax,
  };
}

/**
 * Generates predicted trajectory samples for telegraphs and Attack Inspector visualization.
 */
export function samplePredictedTrajectory(traj, stepStride = 3, maxSamples = 48) {
  const samples = [];
  const total = Math.min(traj.motionProfile.maxLifeFrames || 90, stepStride * maxSamples);
  for (let t = 0; t <= total; t += Math.max(1, stepStride)) {
    const pt = evaluateTrajectoryAtTick(traj, t);
    samples.push({ tickOffset: t, ...pt });
    if (pt.done) break;
  }
  return samples;
}

/**
 * Continuous closest-point-on-segment squared distance from (cx, cy) to segment (x1, y1)-(x2, y2).
 * Prevents fast-projectile tunneling and dashing-target misses across discrete 60Hz ticks.
 */
export function sweptSegmentCircleDistSq(x1, y1, x2, y2, cx, cy) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq <= 1e-8) {
    const ex = cx - x1;
    const ey = cy - y1;
    return ex * ex + ey * ey;
  }
  let u = ((cx - x1) * dx + (cy - y1) * dy) / lenSq;
  if (u < 0) u = 0;
  else if (u > 1) u = 1;
  const px = x1 + u * dx;
  const py = y1 + u * dy;
  const ex = cx - px;
  const ey = cy - py;
  return ex * ex + ey * ey;
}

/**
 * Exact continuous swept projectile-to-circle test from (prevX, prevY) to (x, y).
 */
export function sweptProjectileHitsCircle(pr, cx, cy, targetRadius = 15) {
  const x1 = Number.isFinite(pr.prevX) ? pr.prevX : pr.x;
  const y1 = Number.isFinite(pr.prevY) ? pr.prevY : pr.y;
  const rSum = (pr.radius || 0) + targetRadius;
  return sweptSegmentCircleDistSq(x1, y1, pr.x, pr.y, cx, cy) <= rSum * rSum;
}

/**
 * Initializes or resets the pre-allocated ring-buffer motion trail on a pooled projectile.
 * Preserves V8 monomorphic hidden class with zero hot-loop array allocations.
 */
export function resetProjectileTrailBuffer(pr) {
  if (!pr.trailX || pr.trailX.length !== TRAIL_RING_CAPACITY) {
    pr.trailX = new Float32Array(TRAIL_RING_CAPACITY);
    pr.trailY = new Float32Array(TRAIL_RING_CAPACITY);
  }
  pr.trailHead = 0;
  pr.trailCount = 0;
  pr.prevX = finiteOr(pr.x, 0);
  pr.prevY = finiteOr(pr.y, 0);
  pr.travelAngle = finiteOr(pr.angle, 0);
}

/**
 * Appends the projectile's true physical world coordinate into its ring-buffer trail history.
 */
export function pushProjectileTrailSample(pr, x = pr.x, y = pr.y) {
  if (!pr.trailX || pr.trailX.length !== TRAIL_RING_CAPACITY) {
    resetProjectileTrailBuffer(pr);
  }
  const idx = pr.trailHead % TRAIL_RING_CAPACITY;
  pr.trailX[idx] = finiteOr(x, 0);
  pr.trailY[idx] = finiteOr(y, 0);
  pr.trailHead = (idx + 1) % TRAIL_RING_CAPACITY;
  if (pr.trailCount < TRAIL_RING_CAPACITY) pr.trailCount++;
}

/**
 * Reads trail history ordered oldest -> newest into an optional caller buffer (zero allocation).
 */
export function readProjectileTrailPoints(pr, out = []) {
  out.length = 0;
  const count = pr.trailCount || 0;
  if (!pr.trailX || !pr.trailY || count <= 0) return out;
  const cap = pr.trailX.length;
  const start = (pr.trailHead - count + cap) % cap;
  for (let i = 0; i < count; i++) {
    const idx = (start + i) % cap;
    out.push({ x: pr.trailX[idx], y: pr.trailY[idx] });
  }
  return out;
}

/**
 * Computes combined WoW + Dota 2 telegraph warning semantics so fixed-path threats lock with
 * crisp hard edges and tracking/homing threats display honest live-tracking reticles.
 */
export function computeTelegraphVisualSemantics(hb) {
  const policy = hb?.targetingPolicy || TARGETING_POLICIES.FIXED_LOCK;
  const isLocked = hb?.phase === 'windup_lock' || hb?.phase === 'active';
  if (policy === TARGETING_POLICIES.HOMING) {
    return { kind: 'HOMING_RETICLE', isFixedDestination: false, hardBorder: false, label: 'HOMING' };
  }
  if (policy === TARGETING_POLICIES.RE_AIM) {
    return { kind: 'RE_AIM_TETHER', isFixedDestination: isLocked, hardBorder: isLocked, label: isLocked ? 'LOCKED' : 'RE-AIM' };
  }
  if (policy === TARGETING_POLICIES.DESCENDING) {
    return { kind: 'DESCENDING_SHADOW', isFixedDestination: true, hardBorder: true, label: 'IMPACT' };
  }
  if (policy === TARGETING_POLICIES.BOOMERANG) {
    return { kind: 'BOOMERANG_ROUNDTRIP', isFixedDestination: true, hardBorder: isLocked, label: 'RETURN' };
  }
  if (policy === TARGETING_POLICIES.PERSISTENT_ZONE) {
    return { kind: 'PERSISTENT_ZONE', isFixedDestination: true, hardBorder: true, label: 'ZONE' };
  }
  return {
    kind: isLocked ? 'LOCKED_HARD_EDGE' : 'FIXED_CORRIDOR',
    isFixedDestination: true,
    hardBorder: isLocked,
    label: isLocked ? 'LOCKED' : 'AIM',
  };
}
