/**
 * KIZUNA Single-Source-of-Truth Telegraph Engine
 *
 * Enforces the core readability contract:
 *   "Every telegraph is derived directly from the live hitbox motion OR the exact
 *    projectile spawn descriptor (count, angle, radius, range). Never hand-guess
 *    telegraphs separately from combat truth, and never linger past active frames."
 *
 * Pure deterministic ESM (zero DOM, zero Canvas, 100% node:test verifiable).
 */

import { TELEGRAPH_SEMANTICS } from './combat_core.mjs';

export const TELEGRAPH_SOURCE = Object.freeze({
  UNIFIED_MOTION: 'UNIFIED_MOTION',
  SWEPT_SECTOR: 'SWEPT_SECTOR',
  PROJECTILE_CORRIDOR: 'PROJECTILE_CORRIDOR',
  PROJECTILE_IMPACT: 'PROJECTILE_IMPACT',
  GROUND_ZONE: 'GROUND_ZONE',
  SUMMON_RING: 'SUMMON_RING',
  PROTECTED_BENCHMARK: 'PROTECTED_BENCHMARK',
});

export const TELEGRAPH_PHASE = Object.freeze({
  TRACKING: 'windup_track',
  LOCKED: 'windup_lock',
  ACTIVE: 'active',
  RECOVERY: 'recovery',
});

function num(v, fallback = 0) {
  return typeof v === 'number' && Number.isFinite(v) ? v : fallback;
}

/**
 * Single source of truth for projectile fan/line/beam/corridor counts,
 * widths, angles, and ranges. Used identically by BOTH telegraph emission
 * and projectile spawning so floor warnings cannot diverge from shots.
 */
export function resolveProjectileVolleyGeometry(opts = {}) {
  const {
    originX = 0,
    originY = 0,
    aimAngle = 0,
    rayCount = 1,
    spreadStep = 0.19,
    rayRangePx = 420,
    projRadius = 15,
    telePaddingPx = 0,
    startOffsetPx = 16,
    isBeam = false,
  } = opts;

  const count = Math.max(1, Math.floor(num(rayCount, 1)));
  const step = num(spreadStep, 0.19);
  const range = Math.max(24, num(rayRangePx, 420));
  const radius = Math.max(8, num(projRadius, 15));
  const teleRadius = radius + Math.max(0, num(telePaddingPx, 0));
  const startOff = Math.max(0, num(startOffsetPx, 16));

  const lanes = [];
  for (let i = 0; i < count; i++) {
    const angleOffset = count > 1 ? (i - (count - 1) / 2) * step : 0;
    const angle = aimAngle + angleOffset;
    const sx = originX + Math.cos(angle) * startOff;
    const sy = originY + Math.sin(angle) * startOff;
    lanes.push({
      index: i,
      total: count,
      angle,
      angleOffset,
      startOffsetPx: startOff,
      projRadius: radius,
      source: isBeam ? TELEGRAPH_SOURCE.UNIFIED_MOTION : TELEGRAPH_SOURCE.PROJECTILE_CORRIDOR,
      shape: {
        kind: 'capsule',
        x: originX,
        y: originY,
        x2: originX + Math.cos(angle) * range,
        y2: originY + Math.sin(angle) * range,
        length: range,
        radius: teleRadius,
        angle,
        exactReach: true,
      },
      spawnOrigin: { x: sx, y: sy },
    });
  }
  return lanes;
}

/**
 * Single source of truth for radial spoke volleys (boss shoots N projectiles
 * symmetrically around itself). Replaces arbitrary disc telegraphs.
 */
export function resolveRadialSpokeGeometry(opts = {}) {
  const {
    originX = 0,
    originY = 0,
    spokeCount = 9,
    basePhase = 0,
    rangePx = 220,
    projRadius = 15,
  } = opts;
  const count = Math.max(1, Math.floor(num(spokeCount, 9)));
  const range = Math.max(24, num(rangePx, 220));
  const radius = Math.max(8, num(projRadius, 15));
  const lanes = [];
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + basePhase;
    lanes.push({
      index: i,
      total: count,
      angle,
      angleOffset: angle,
      projRadius: radius,
      source: TELEGRAPH_SOURCE.PROJECTILE_CORRIDOR,
      shape: {
        kind: 'capsule',
        x: originX,
        y: originY,
        x2: originX + Math.cos(angle) * range,
        y2: originY + Math.sin(angle) * range,
        length: range,
        radius,
        angle,
        exactReach: true,
      },
    });
  }
  return lanes;
}

/**
 * Single source of truth for multi-zone ground impact telegraphs
 * (meteors, drums, bombs, book barrage, pools).
 */
export function resolveGroundZoneGeometry(opts = {}) {
  const {
    anchorX = 0,
    anchorY = 0,
    bossX = anchorX,
    bossY = anchorY,
    zoneCount = 1,
    zoneRadius = 88,
    offsetDist = 95,
    bossAnchored = false,
    clampX = (v) => v,
    clampY = (v) => v,
  } = opts;
  const count = Math.max(1, Math.floor(num(zoneCount, 1)));
  const r = Math.max(16, num(zoneRadius, 88));
  const baseX = bossAnchored ? bossX : anchorX;
  const baseY = bossAnchored ? bossY : anchorY;

  const zones = [];
  for (let z = 0; z < count; z++) {
    const offA = (Math.PI * 2 * z) / count;
    const dist = count === 1 ? 0 : offsetDist;
    const offsetX = Math.cos(offA) * dist;
    const offsetY = Math.sin(offA) * dist;
    const x = clampX(baseX + offsetX);
    const y = clampY(baseY + offsetY);
    zones.push({
      index: z,
      total: count,
      x,
      y,
      r,
      offsetX,
      offsetY,
      bossAnchored: Boolean(bossAnchored),
      source: TELEGRAPH_SOURCE.GROUND_ZONE,
      shape: {
        kind: 'circle',
        x,
        y,
        radius: r,
      },
    });
  }
  return zones;
}

/**
 * Determine canonical danger semantics directly from hitbox phase & flags.
 */
export function resolveTelegraphDangerStyle(hb) {
  const isPlayer = hb?.owner === 'player';
  const isOhk = Boolean(hb?.isOhk);
  const phase = hb?.phase || TELEGRAPH_PHASE.TRACKING;
  const isActive = phase === TELEGRAPH_PHASE.ACTIVE;
  const isLocked = phase === TELEGRAPH_PHASE.LOCKED;
  const isTrack = !isLocked && !isActive && phase !== TELEGRAPH_PHASE.RECOVERY;

  if (isPlayer) {
    return {
      key: 'PLAYER',
      stroke: '#38bdf8',
      fill: isActive ? 'rgba(56, 189, 248, 0.30)' : 'rgba(56, 189, 248, 0.10)',
      dashed: isTrack,
      lineWidth: isActive ? 3.2 : 2.0,
      isTrack,
      isLocked,
      isActive,
    };
  }

  if (isOhk) {
    const sem = TELEGRAPH_SEMANTICS.OHK;
    return {
      key: 'OHK',
      stroke: sem.color || '#ff2a55',
      fill: isActive ? 'rgba(255, 42, 85, 0.38)' : isLocked ? 'rgba(255, 42, 85, 0.20)' : 'rgba(253, 224, 71, 0.11)',
      dashed: isTrack,
      lineWidth: isActive ? 4.0 : isLocked ? 3.0 : 2.2,
      isTrack,
      isLocked,
      isActive,
    };
  }

  if (isActive) {
    return {
      key: 'ACTIVE',
      stroke: '#f43f5e',
      fill: 'rgba(244, 63, 94, 0.34)',
      dashed: false,
      lineWidth: 3.4,
      isTrack: false,
      isLocked: false,
      isActive: true,
    };
  }

  if (isLocked) {
    return {
      key: 'LOCKED',
      stroke: '#fb7185',
      fill: 'rgba(244, 63, 94, 0.16)',
      dashed: false,
      lineWidth: 2.6,
      isTrack: false,
      isLocked: true,
      isActive: false,
    };
  }

  return {
    key: 'TRACKING',
    stroke: '#facc15',
    fill: 'rgba(245, 158, 11, 0.09)',
    dashed: true,
    lineWidth: 1.9,
    isTrack: true,
    isLocked: false,
    isActive: false,
  };
}

/**
 * Derive the SINGLE canonical renderable telegraph descriptor from a live hitbox.
 * Returns null during RECOVERY (strict zero-linger guarantee).
 */
export function deriveTelegraphFromHitbox(hb) {
  if (!hb || !hb.active || !hb.shape) return null;
  if (hb.phase === TELEGRAPH_PHASE.RECOVERY) return null;
  if (hb.wobbleA01?.phase === 'RECOVERY') return null;
  if (hb.honeybearA01?.phase === 'RECOVERY') return null;
  if (hb.roninA01?.phase === 'RECOVERY') return null;

  const progress = Math.max(0, Math.min(1, num(hb.elapsedFrames, 0) / Math.max(1, num(hb.activeStartFrame, 1))));
  const style = resolveTelegraphDangerStyle(hb);

  let source = hb.telegraphSource || TELEGRAPH_SOURCE.UNIFIED_MOTION;
  if (!hb.telegraphSource) {
    if (hb.isWobbleA01 || hb.isHoneyBearA01) source = TELEGRAPH_SOURCE.SWEPT_SECTOR;
    else if (hb.rayAngleOffset !== undefined || hb.isThrowCorridor) source = TELEGRAPH_SOURCE.PROJECTILE_CORRIDOR;
    else if (hb.shape.kind === 'circle' || hb.shape.kind === 'ellipse') source = TELEGRAPH_SOURCE.GROUND_ZONE;
    else if (hb.shape.kind === 'ring_arc') source = TELEGRAPH_SOURCE.UNIFIED_MOTION;
  }

  return {
    source,
    shape: hb.shape,
    style,
    progress,
    isRecovery: false,
    projectileIndex: typeof hb.projectileIndex === 'number' ? hb.projectileIndex : null,
    projectileTotal: typeof hb.projectileTotal === 'number' ? hb.projectileTotal : null,
    followBossMotion: Boolean(hb.followBossMotion),
    label: hb.label || '',
    isOhk: Boolean(hb.isOhk),
    isVisualOnly: Boolean(hb.visualOnly),
    isProtectedBenchmark: Boolean(hb.isProtectedBenchmark),
  };
}

/**
 * Immediately clears all active enemy telegraphs/hitboxes belonging to a boss
 * (or all telegraphs if sourceEntityId is omitted). Used on phase reset / cancel / death.
 */
export function resetHitboxTelegraphs(state, sourceEntityId = null) {
  const pool = state?.pools?.hitboxes;
  if (!Array.isArray(pool)) return 0;
  let cleared = 0;
  for (let i = 0; i < pool.length; i++) {
    const hb = pool[i];
    if (!hb || !hb.active) continue;
    if (sourceEntityId !== null && hb.sourceEntityId !== sourceEntityId) continue;
    hb.active = false;
    hb.phase = TELEGRAPH_PHASE.RECOVERY;
    hb.wobbleA01 = null;
    hb.honeybearA01 = null;
    hb.roninA01 = null;
    cleared++;
  }
  return cleared;
}

/**
 * Pure audit helper confirming telegraph truth parity against actual spawned
 * projectile lanes or zone counts.
 */
export function auditTelegraphTruthParity(lanes = [], activeHitboxes = []) {
  const activeCount = activeHitboxes.filter((hb) => hb && hb.active && hb.phase !== TELEGRAPH_PHASE.RECOVERY).length;
  const recoveryLeaks = activeHitboxes.filter((hb) => hb && hb.active && hb.phase === TELEGRAPH_PHASE.RECOVERY).length;
  const expectedCount = lanes.length;
  const radiusMismatches = [];

  for (let i = 0; i < Math.min(lanes.length, activeHitboxes.length); i++) {
    const laneR = lanes[i]?.shape?.radius ?? lanes[i]?.r ?? null;
    const hbR = activeHitboxes[i]?.shape?.radius ?? null;
    if (laneR !== null && hbR !== null && Math.abs(laneR - hbR) > 1.5) {
      radiusMismatches.push({ index: i, expected: laneR, actual: hbR });
    }
  }

  return {
    pass: activeCount === expectedCount && recoveryLeaks === 0 && radiusMismatches.length === 0,
    expectedCount,
    activeCount,
    recoveryLeaks,
    radiusMismatches,
  };
}
