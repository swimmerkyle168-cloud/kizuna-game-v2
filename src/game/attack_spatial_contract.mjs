/**
 * KIZUNA Authoritative Attack Spatial & Timeline Contract
 *
 * Single source of truth coupling:
 *   1. Boss body pose & animation frame timeline (10 canonical stages, 0..15 / castTicks)
 *   2. Weapon socket trajectory from .kpack.json (`WEAPON_GRIP_R`, `WEAPON_TIP_R`, `GROUND_ANCHOR`)
 *   3. Floor telegraph geometry (derived from weapon sweep / impact / corridor envelope)
 *   4. Swept-volume collision geometry (never disconnected from visual weapon path)
 *   5. Impact VFX origin & residue center
 *   6. Directional transforms across all 8 directions & continuous aim angles
 *   7. Quantitative alignment telemetry (`computeSpatialAlignmentMetrics`)
 */

import {
  CANONICAL_ATTACK_CLASSES_8,
  mapLegacyAttackClassToHydrogen8,
} from './hydrogen_contracts.mjs';
import { extractKpackAttackEnvelope } from './kpack_streamer.mjs';

export { CANONICAL_ATTACK_CLASSES_8, mapLegacyAttackClassToHydrogen8 };

export const ATTACK_CLASSES = Object.freeze({
  MELEE_SWEEP: 'MELEE_SWEEP',
  MELEE_SLAM: 'MELEE_SLAM',
  MELEE_LUNGE: 'MELEE_LUNGE',
  LINEAR_PROJECTILE: 'LINEAR_PROJECTILE',
  SPREAD_FAN: 'SPREAD_FAN',
  THROW_RETRIEVE: 'THROW_RETRIEVE',
  LEAP_SLAM: 'LEAP_SLAM',
  RADIAL_AOE: 'RADIAL_AOE',
  TARGETED_ZONE: 'TARGETED_ZONE',
  BEAM_CORRIDOR: 'BEAM_CORRIDOR',
  ORBIT_SWARM: 'ORBIT_SWARM',
  SELF_BUFF: 'SELF_BUFF',
  OHK_CORRIDOR: 'OHK_CORRIDOR',
});

export const ATTACK_TIMELINE_STAGES = Object.freeze([
  'INTENT_START',
  'WINDUP_POSE',
  'TELEGRAPH_GROW',
  'AIM_LOCK',
  'WEAPON_SWING_OR_RELEASE',
  'ACTIVE_SWEPT_HITBOX',
  'PEAK_CONTACT',
  'IMPACT_VFX',
  'RESIDUE_LINGER',
  'RECOVERY_END',
]);

export const PROTECTED_BENCHMARK_BOSS_IDS = Object.freeze([
  'ronin',
  'brinebeard',
  'frost',
  'lina_reverse',
  'vespa',
  'moonhowl',
]);

export const SPACE_KINDS_8 = Object.freeze({
  WORLD_XY: 'WORLD_XY',
  WORLD_HEIGHT: 'WORLD_HEIGHT',
  GROUND_ANCHOR: 'GROUND_ANCHOR',
  BONE_LOCAL: 'BONE_LOCAL',
  WEAPON_LOCAL: 'WEAPON_LOCAL',
  SCREEN_XY: 'SCREEN_XY',
  ASCII_CELL: 'ASCII_CELL',
  COLLISION: 'COLLISION',
});

export const OWNERSHIP_CLASSES_10 = Object.freeze({
  ATTACHED_PHYSICAL_MELEE: 'ATTACHED_PHYSICAL_MELEE',
  THROWN_PHYSICAL_WEAPON: 'THROWN_PHYSICAL_WEAPON',
  MAGICAL_PROJECTILE: 'MAGICAL_PROJECTILE',
  ATTACHED_MAGICAL_EFFECT: 'ATTACHED_MAGICAL_EFFECT',
  GROUND_AOE: 'GROUND_AOE',
  OVERHEAD_ATTACK: 'OVERHEAD_ATTACK',
  REMOTE_TARGET_AOE: 'REMOTE_TARGET_AOE',
  PERSISTENT_FIELD: 'PERSISTENT_FIELD',
  SUMMONED_ENTITY: 'SUMMONED_ENTITY',
  TRANSFORMATION: 'TRANSFORMATION',
});

export const CANONICAL_8_TO_OWNERSHIP_10 = Object.freeze({
  ATTACHED_PHYSICAL_MELEE: OWNERSHIP_CLASSES_10.ATTACHED_PHYSICAL_MELEE,
  THROWN_PHYSICAL_WEAPON: OWNERSHIP_CLASSES_10.THROWN_PHYSICAL_WEAPON,
  MAGICAL_PROJECTILE: OWNERSHIP_CLASSES_10.MAGICAL_PROJECTILE,
  ATTACHED_MAGICAL_EFFECT: OWNERSHIP_CLASSES_10.ATTACHED_MAGICAL_EFFECT,
  WORLD_SPACE_AOE: OWNERSHIP_CLASSES_10.GROUND_AOE,
  GROUND_ERUPTION: OWNERSHIP_CLASSES_10.REMOTE_TARGET_AOE,
  OVERHEAD_ATTACK: OWNERSHIP_CLASSES_10.OVERHEAD_ATTACK,
  TRANSFORMATION: OWNERSHIP_CLASSES_10.TRANSFORMATION,
});

export function mapAttackClassToOwnership10(attackClass, spec = null) {
  if (spec?.ownershipClass && OWNERSHIP_CLASSES_10[spec.ownershipClass]) {
    return spec.ownershipClass;
  }
  const ek = String(spec?.effectKind || '');
  if (ek.includes('swarm') || ek.includes('hoglets') || ek.includes('decoys') || ek.includes('summon') || ek.includes('nutcracker')) {
    return OWNERSHIP_CLASSES_10.SUMMONED_ENTITY;
  }
  if (ek.includes('puddle') || ek.includes('blizzard') || ek.includes('maze') || ek.includes('barrier') || ek.includes('bungee_wall') || ek.includes('mist')) {
    return OWNERSHIP_CLASSES_10.PERSISTENT_FIELD;
  }
  if (attackClass === 'TARGETED_ZONE') return OWNERSHIP_CLASSES_10.REMOTE_TARGET_AOE;
  if (attackClass === 'RADIAL_AOE') return OWNERSHIP_CLASSES_10.GROUND_AOE;
  if (attackClass === 'LEAP_SLAM' || attackClass === 'MELEE_SLAM' || attackClass === 'OHK_CORRIDOR') return OWNERSHIP_CLASSES_10.OVERHEAD_ATTACK;
  if (attackClass === 'SELF_BUFF') return OWNERSHIP_CLASSES_10.TRANSFORMATION;
  if (attackClass === 'THROW_RETRIEVE') return OWNERSHIP_CLASSES_10.THROWN_PHYSICAL_WEAPON;
  if (attackClass === 'MELEE_SWEEP' || attackClass === 'MELEE_LUNGE') return OWNERSHIP_CLASSES_10.ATTACHED_PHYSICAL_MELEE;
  if (attackClass === 'BEAM_CORRIDOR' || attackClass === 'ORBIT_SWARM') return OWNERSHIP_CLASSES_10.ATTACHED_MAGICAL_EFFECT;
  const c8 = mapLegacyAttackClassToHydrogen8(attackClass, spec);
  return CANONICAL_8_TO_OWNERSHIP_10[c8] || OWNERSHIP_CLASSES_10.MAGICAL_PROJECTILE;
}

// Canonical .kpack.json reference pixel factors:
// Sandbox uses cellW=2.6, cellH=4.05 over c=232,r=144 with refW=c*4, refH=r*6 -> 0.65 X, 0.675 Y per scaleMul.
export const KPACK_SOCKET_REF = Object.freeze({
  REF_COLS: 232,
  REF_ROWS: 144,
  REF_W: 232 * 4,
  REF_H: 144 * 6,
  CELL_W: 2.6,
  CELL_H: 4.05,
  SCALE_X: 2.6 / 4, // 0.65
  SCALE_Y: 4.05 / 6, // 0.675
  PROD_BOSS_SCALE: 0.62,
});

export const DIR8_TO_ANGLE = Object.freeze({
  E: 0,
  SE: Math.PI * 0.25,
  S: Math.PI * 0.5,
  SW: Math.PI * 0.75,
  W: Math.PI,
  NW: -Math.PI * 0.75,
  N: -Math.PI * 0.5,
  NE: -Math.PI * 0.25,
});

/**
 * Canonical calibrated East-facing (`dir = E`) weapon/cast trajectories extracted directly
 * from `models/pack/boss_<id>.kpack.json` (`s` sockets relative to `GROUND_ANCHOR`).
 * Coordinates are normalized in Sandbox-1.0 ground-relative pixels (`dxFwd`, `dyUp`, `gripFwd`, `gripUp`, `liftPx`).
 * Rotating `(fwd, lat)` by `aimAngle` yields exact directional parity in all 8 directions & free-aim.
 */
export const CALIBRATED_ATTACK_PROFILES = Object.freeze({
  wobble: {
    A01: {
      attackClass: ATTACK_CLASSES.MELEE_SWEEP,
      label: 'Royal Mallet Swipe',
      timeline: { windupEnd: 6, lockFrame: 5, activeStart: 7, activeEnd: 11, peakContact: 8, impactFrame: 8, residueEnd: 13, totalFrames: 16 },
      reachPx: 204,
      halfW: 54,
      headStartFrac: 0.42,
      weaponArcRad: 1.05,
      // Pre-sampled from boss_wobble.kpack.json E.A01 (GA=[464,592], tip peaks at [793,296] -> fwd=214px)
      keyFrames: {
        4: { gripFwd: -56, gripLat: -14, tipFwd: 33, tipLat: -32, airH: 213 },
        5: { gripFwd: -41, gripLat: -10, tipFwd: 42, tipLat: -28, airH: 215 },
        6: { gripFwd: 38, gripLat: -4, tipFwd: 112, tipLat: -12, airH: 203 },
        7: { gripFwd: 110, gripLat: 8, tipFwd: 214, tipLat: 16, airH: 200 },
        8: { gripFwd: 107, gripLat: 18, tipFwd: 211, tipLat: 28, airH: 198 },
        9: { gripFwd: 110, gripLat: 8, tipFwd: 214, tipLat: 18, airH: 200 },
        10: { gripFwd: 106, gripLat: -4, tipFwd: 199, tipLat: 4, airH: 204 },
        11: { gripFwd: 86, gripLat: -8, tipFwd: 168, tipLat: -6, airH: 203 },
      },
    },
    A02: {
      attackClass: ATTACK_CLASSES.RADIAL_AOE,
      label: 'Whirlwind Barrel Spin',
      timeline: { windupEnd: 5, lockFrame: 5, activeStart: 6, activeEnd: 13, peakContact: 9, impactFrame: 6, residueEnd: 14, totalFrames: 16 },
      reachPx: 146,
      aoeR: 146,
      halfW: 48,
    },
    A03: {
      attackClass: ATTACK_CLASSES.THROW_RETRIEVE,
      label: 'Mallet Throw & Charge Retrieval',
      timeline: { windupEnd: 5, lockFrame: 5, activeStart: 6, activeEnd: 13, peakContact: 10, impactFrame: 9, residueEnd: 14, totalFrames: 16 },
      reachPx: 390,
      halfW: 36,
      chargeDashFrac: 0.72,
    },
    A04: {
      attackClass: ATTACK_CLASSES.LEAP_SLAM,
      label: 'Seismic Floor Smack',
      timeline: { windupEnd: 6, lockFrame: 5, activeStart: 7, activeEnd: 12, peakContact: 7, impactFrame: 7, residueEnd: 14, totalFrames: 16 },
      reachPx: 195,
      aoeR: 184,
      halfW: 64,
      // Leap peaks F4..F5 (overhead mallet [340,241]), lands exactly at F7 ([825,381] -> fwd 235px)
      leapPeakLiftPx: 58,
      leapEndFrame: 7,
      impactFwdOffsetPx: 118,
    },
    A05: {
      attackClass: ATTACK_CLASSES.TARGETED_ZONE,
      label: 'Cursed Purple Tomato Drop',
      timeline: { windupEnd: 5, lockFrame: 5, activeStart: 6, activeEnd: 13, peakContact: 10, impactFrame: 10, residueEnd: 15, totalFrames: 16 },
      reachPx: 280,
      aoeR: 94,
      halfW: 32,
    },
    A06: {
      attackClass: ATTACK_CLASSES.TARGETED_ZONE,
      label: 'Triple Slam 6-Circle Slow',
      timeline: { windupEnd: 5, lockFrame: 5, activeStart: 6, activeEnd: 13, peakContact: 10, impactFrame: 10, residueEnd: 15, totalFrames: 16 },
      reachPx: 207,
      aoeR: 62,
      slamPairs: [
        { activeFrame: 6, indices: [0, 1] },
        { activeFrame: 8, indices: [2, 3] },
        { activeFrame: 10, indices: [4, 5] },
      ],
    },
    A07: {
      attackClass: ATTACK_CLASSES.OHK_CORRIDOR,
      label: 'Tomato Baseball Grand Slam OHK',
      timeline: { windupEnd: 9, lockFrame: 8, activeStart: 10, activeEnd: 14, peakContact: 12, impactFrame: 10, residueEnd: 15, totalFrames: 16 },
      reachPx: 510,
      halfW: 30,
    },
  },
  honeybear: {
    A01: {
      attackClass: ATTACK_CLASSES.MELEE_SWEEP,
      label: 'Ursa Fury Swipes',
      timeline: { windupEnd: 5, lockFrame: 4, activeStart: 6, activeEnd: 12, peakContact: 8, impactFrame: 6, residueEnd: 14, totalFrames: 16 },
      reachPx: 235,
      halfW: 54,
      headStartFrac: 0.45,
      keyFrames: {
        5: { gripFwd: 147, gripLat: -10, tipFwd: 218, tipLat: -26, airH: 216 },
        6: { gripFwd: 144, gripLat: 0, tipFwd: 229, tipLat: 8, airH: 208 },
        7: { gripFwd: 127, gripLat: -14, tipFwd: 181, tipLat: -18, airH: 227 },
        8: { gripFwd: -5, gripLat: 24, tipFwd: 125, tipLat: 24, airH: 165 },
        9: { gripFwd: -12, gripLat: 28, tipFwd: 117, tipLat: 26, airH: 161 },
        10: { gripFwd: 120, gripLat: -12, tipFwd: 175, tipLat: -16, airH: 228 },
        11: { gripFwd: 136, gripLat: 8, tipFwd: 216, tipLat: 14, airH: 210 },
        12: { gripFwd: 114, gripLat: 18, tipFwd: 205, tipLat: 22, airH: 205 },
      },
    },
    A02: {
      attackClass: ATTACK_CLASSES.LINEAR_PROJECTILE,
      label: 'Rolling Honey Jar',
      timeline: { windupEnd: 6, lockFrame: 5, activeStart: 7, activeEnd: 15, peakContact: 10, impactFrame: 7, residueEnd: 15, totalFrames: 16 },
      reachPx: 460,
      halfW: 34,
    },
    A03: {
      attackClass: ATTACK_CLASSES.MELEE_LUNGE,
      label: 'Honeypot Slowswipe',
      timeline: { windupEnd: 6, lockFrame: 5, activeStart: 7, activeEnd: 13, peakContact: 8, impactFrame: 8, residueEnd: 14, totalFrames: 16 },
      reachPx: 220,
      halfW: 48,
      dashSpanPx: 116,
      keyFrames: {
        6: { gripFwd: -14, gripLat: 22, tipFwd: 100, tipLat: 30, airH: 18 },
        7: { gripFwd: 47, gripLat: 8, tipFwd: 168, tipLat: 6, airH: 137 },
        8: { gripFwd: 149, gripLat: -18, tipFwd: 185, tipLat: -12, airH: 232 },
        9: { gripFwd: 144, gripLat: -14, tipFwd: 180, tipLat: -8, airH: 162 },
        10: { gripFwd: 140, gripLat: -10, tipFwd: 178, tipLat: -6, airH: 153 },
      },
    },
    A04: {
      attackClass: ATTACK_CLASSES.RADIAL_AOE,
      label: 'Honey Nova + Bee Swarm',
      timeline: { windupEnd: 5, lockFrame: 5, activeStart: 6, activeEnd: 12, peakContact: 9, impactFrame: 8, residueEnd: 14, totalFrames: 16 },
      reachPx: 145,
      aoeR: 138,
    },
    A05: {
      attackClass: ATTACK_CLASSES.TARGETED_ZONE,
      label: 'Overhead Honey Pot Swarm',
      timeline: { windupEnd: 7, lockFrame: 6, activeStart: 8, activeEnd: 14, peakContact: 12, impactFrame: 12, residueEnd: 15, totalFrames: 16 },
      reachPx: 270,
      aoeR: 102,
    },
    A06: {
      attackClass: ATTACK_CLASSES.TARGETED_ZONE,
      label: 'Tummy Drum Shockwave',
      timeline: { windupEnd: 6, lockFrame: 5, activeStart: 7, activeEnd: 14, peakContact: 9, impactFrame: 7, residueEnd: 15, totalFrames: 16 },
      reachPx: 260,
      aoeR: 96,
    },
    A07: {
      attackClass: ATTACK_CLASSES.OHK_CORRIDOR,
      label: 'Christopher Robin Letter OHK',
      timeline: { windupEnd: 9, lockFrame: 8, activeStart: 10, activeEnd: 14, peakContact: 12, impactFrame: 10, residueEnd: 15, totalFrames: 16 },
      reachPx: 520,
      halfW: 26,
    },
  },
  conductor: {
    A01: { attackClass: ATTACK_CLASSES.LINEAR_PROJECTILE, label: '4/4 Chant Sine Score', timeline: { windupEnd: 5, lockFrame: 5, activeStart: 6, activeEnd: 13, peakContact: 9, impactFrame: 6, residueEnd: 14, totalFrames: 16 }, reachPx: 660, halfW: 34 },
    A02: { attackClass: ATTACK_CLASSES.LINEAR_PROJECTILE, label: 'Half-Note Sine Score', timeline: { windupEnd: 5, lockFrame: 5, activeStart: 6, activeEnd: 13, peakContact: 9, impactFrame: 6, residueEnd: 14, totalFrames: 16 }, reachPx: 840, halfW: 34 },
    A03: { attackClass: ATTACK_CLASSES.LINEAR_PROJECTILE, label: 'Concert Flute Echo Score', timeline: { windupEnd: 5, lockFrame: 5, activeStart: 6, activeEnd: 13, peakContact: 9, impactFrame: 6, residueEnd: 14, totalFrames: 16 }, reachPx: 660, halfW: 38 },
    A04: { attackClass: ATTACK_CLASSES.RADIAL_AOE, label: 'Sonic Howl Blast', timeline: { windupEnd: 5, lockFrame: 5, activeStart: 6, activeEnd: 12, peakContact: 8, impactFrame: 6, residueEnd: 14, totalFrames: 16 }, reachPx: 345, aoeR: 345 },
    A05: { attackClass: ATTACK_CLASSES.SPREAD_FAN, label: 'Floating Guzheng 3-Way', timeline: { windupEnd: 5, lockFrame: 5, activeStart: 6, activeEnd: 13, peakContact: 9, impactFrame: 6, residueEnd: 14, totalFrames: 16 }, reachPx: 900, halfW: 30 },
    A06: { attackClass: ATTACK_CLASSES.TARGETED_ZONE, label: 'Taiko Drum Circles', timeline: { windupEnd: 5, lockFrame: 5, activeStart: 6, activeEnd: 13, peakContact: 9, impactFrame: 6, residueEnd: 14, totalFrames: 16 }, reachPx: 420, aoeR: 135 },
    A07: { attackClass: ATTACK_CLASSES.OHK_CORRIDOR, label: 'Spinning Baton Chuck OHK', timeline: { windupEnd: 9, lockFrame: 8, activeStart: 10, activeEnd: 14, peakContact: 12, impactFrame: 10, residueEnd: 15, totalFrames: 16 }, reachPx: 720, halfW: 28 },
  },
  isoka: {
    A01: { attackClass: ATTACK_CLASSES.THROW_RETRIEVE, label: 'Razor Card Throw & Recall', timeline: { windupEnd: 5, lockFrame: 4, activeStart: 6, activeEnd: 13, peakContact: 9, impactFrame: 6, residueEnd: 14, totalFrames: 16 }, reachPx: 460, halfW: 18 },
    A02: { attackClass: ATTACK_CLASSES.SPREAD_FAN, label: '5-Card Fan Spread', timeline: { windupEnd: 5, lockFrame: 4, activeStart: 6, activeEnd: 13, peakContact: 9, impactFrame: 6, residueEnd: 14, totalFrames: 16 }, reachPx: 640, halfW: 20 },
    A03: { attackClass: ATTACK_CLASSES.ORBIT_SWARM, label: 'Blessed Hammer 9-Card Orbit', timeline: { windupEnd: 5, lockFrame: 5, activeStart: 6, activeEnd: 14, peakContact: 10, impactFrame: 6, residueEnd: 15, totalFrames: 16 }, reachPx: 440, aoeR: 320 },
    A04: { attackClass: ATTACK_CLASSES.MELEE_LUNGE, label: 'Crimson Neck-Swipe Dash', timeline: { windupEnd: 5, lockFrame: 4, activeStart: 6, activeEnd: 12, peakContact: 8, impactFrame: 6, residueEnd: 14, totalFrames: 16 }, reachPx: 320, halfW: 26 },
    A05: { attackClass: ATTACK_CLASSES.LINEAR_PROJECTILE, label: 'Bungee 4-Turn Card', timeline: { windupEnd: 5, lockFrame: 5, activeStart: 6, activeEnd: 14, peakContact: 10, impactFrame: 6, residueEnd: 15, totalFrames: 16 }, reachPx: 420, halfW: 20 },
    A06: { attackClass: ATTACK_CLASSES.TARGETED_ZONE, label: 'Bungee Snare Wall', timeline: { windupEnd: 5, lockFrame: 5, activeStart: 6, activeEnd: 14, peakContact: 10, impactFrame: 6, residueEnd: 15, totalFrames: 16 }, reachPx: 480, aoeR: 150 },
    A07: { attackClass: ATTACK_CLASSES.OHK_CORRIDOR, label: 'Black-Flame Red Ace OHK', timeline: { windupEnd: 9, lockFrame: 8, activeStart: 10, activeEnd: 14, peakContact: 12, impactFrame: 10, residueEnd: 15, totalFrames: 16 }, reachPx: 640, halfW: 28 },
  },
});

export function getCalibratedAttackProfile(bossId, attackId) {
  return CALIBRATED_ATTACK_PROFILES[bossId]?.[attackId] || null;
}

export function resolveAttackSocketEnvelopeFromPack(packData, dir = 'E', attackId = 'A01', scale = KPACK_SOCKET_REF.PROD_BOSS_SCALE) {
  if (!packData) return null;
  return extractKpackAttackEnvelope(packData, dir, attackId, scale);
}

/**
 * Rotate local `(fwd, lat)` coordinates (where +fwd points along aimAngle, +lat is right perpendicular)
 * into arena coordinates centered at `(ox, oy)`.
 */
export function transformLocalToArena(ox, oy, aimAngle, fwd, lat = 0) {
  const ux = Math.cos(aimAngle);
  const uy = Math.sin(aimAngle);
  const nx = -uy;
  const ny = ux;
  return {
    x: ox + ux * fwd + nx * lat,
    y: oy + uy * fwd + ny * lat,
  };
}

/**
 * Convert a `.kpack.json` socket pixel `[px, py]` relative to `GROUND_ANCHOR` `[gaX, gaY]`
 * into scaled ground-relative arena offsets.
 */
export function projectKpackSocket(socketPx, groundAnchorPx, scale = 1.0) {
  if (!Array.isArray(socketPx) || !Array.isArray(groundAnchorPx)) {
    return { dx: 0, dy: 0 };
  }
  return {
    dx: (socketPx[0] - groundAnchorPx[0]) * KPACK_SOCKET_REF.SCALE_X * scale,
    dy: (socketPx[1] - groundAnchorPx[1]) * KPACK_SOCKET_REF.SCALE_Y * scale,
  };
}

/**
 * Compute directional mirror/rotation transform for any of the 8 facing directions (`dir8`)
 * or continuous aim angle. Guarantees symmetric left/right/up/down weapon trajectories.
 */
export function computeDirectionalTransform(dir8OrAngle) {
  const ang = typeof dir8OrAngle === 'number'
    ? dir8OrAngle
    : (DIR8_TO_ANGLE[dir8OrAngle] ?? 0);
  const ux = Math.cos(ang);
  const uy = Math.sin(ang);
  return {
    angle: ang,
    ux,
    uy,
    nx: -uy,
    ny: ux,
    flipSign: ux < -0.05 ? -1 : 1,
  };
}

/**
 * Map a normalized cast progress `u` (0..1) or sandbox frame `fi` (0..15) onto the 10-stage timeline.
 */
export function resolveAttackTimelineStage(profileOrTimeline, frameIdx, totalFrames = 16) {
  const tl = profileOrTimeline?.timeline || profileOrTimeline || {
    windupEnd: 5,
    lockFrame: 5,
    activeStart: 6,
    activeEnd: 12,
    peakContact: 8,
    impactFrame: 8,
    residueEnd: 14,
    totalFrames: 16,
  };
  const normFi = totalFrames === tl.totalFrames
    ? frameIdx
    : (frameIdx / Math.max(1, totalFrames - 1)) * (tl.totalFrames - 1);

  if (normFi <= 0.5) return { stage: 'INTENT_START', normFi, isWindup: true, isLocked: false, isActive: false, isRecovery: false };
  if (normFi < Math.max(2, tl.lockFrame - 1)) return { stage: 'WINDUP_POSE', normFi, isWindup: true, isLocked: false, isActive: false, isRecovery: false };
  if (normFi < tl.lockFrame) return { stage: 'TELEGRAPH_GROW', normFi, isWindup: true, isLocked: false, isActive: false, isRecovery: false };
  if (normFi < tl.activeStart) return { stage: 'AIM_LOCK', normFi, isWindup: true, isLocked: true, isActive: false, isRecovery: false };
  if (Math.abs(normFi - tl.activeStart) < 0.6) return { stage: 'WEAPON_SWING_OR_RELEASE', normFi, isWindup: false, isLocked: true, isActive: true, isRecovery: false };
  if (Math.abs(normFi - tl.peakContact) < 0.6) return { stage: 'PEAK_CONTACT', normFi, isWindup: false, isLocked: true, isActive: true, isRecovery: false };
  if (Math.abs(normFi - tl.impactFrame) < 0.6) return { stage: 'IMPACT_VFX', normFi, isWindup: false, isLocked: true, isActive: true, isRecovery: false };
  if (normFi <= tl.activeEnd) return { stage: 'ACTIVE_SWEPT_HITBOX', normFi, isWindup: false, isLocked: true, isActive: true, isRecovery: false };
  if (normFi <= tl.residueEnd) return { stage: 'RESIDUE_LINGER', normFi, isWindup: false, isLocked: true, isActive: false, isRecovery: true };
  return { stage: 'RECOVERY_END', normFi, isWindup: false, isLocked: true, isActive: false, isRecovery: true };
}

/**
 * Sample a calibrated weapon keyframe at frame `fi` (0..15) with linear interpolation.
 */
function sampleProfileKeyFrame(profile, fi) {
  const kf = profile?.keyFrames;
  if (!kf) return null;
  const keys = Object.keys(kf).map(Number).sort((a, b) => a - b);
  if (keys.length === 0) return null;
  if (fi <= keys[0]) return kf[keys[0]];
  if (fi >= keys[keys.length - 1]) return kf[keys[keys.length - 1]];
  for (let i = 0; i < keys.length - 1; i++) {
    const k0 = keys[i];
    const k1 = keys[i + 1];
    if (fi >= k0 && fi <= k1) {
      const t = (fi - k0) / Math.max(1, k1 - k0);
      const a = kf[k0];
      const b = kf[k1];
      return {
        gripFwd: a.gripFwd + (b.gripFwd - a.gripFwd) * t,
        gripLat: a.gripLat + (b.gripLat - a.gripLat) * t,
        tipFwd: a.tipFwd + (b.tipFwd - a.tipFwd) * t,
        tipLat: a.tipLat + (b.tipLat - a.tipLat) * t,
        airH: (a.airH || 0) + ((b.airH || 0) - (a.airH || 0)) * t,
      };
    }
  }
  return kf[keys[0]];
}

/**
 * Derive ONE authoritative spatial envelope for any attack frame:
 * - Boss displacement `(dispDx, dispDy, liftY)`
 * - Visual weapon segment (`weaponGrip`, `weaponHead`, `weaponTip`, `prevWeaponTip`)
 * - Swept ground-projected `collisionShapes`
 * - Matching `telegraphShapes` that tightly bound the actual active collision envelope
 * - `impactPoints` where weapon strike / slam VFX must originate
 */
export function buildAuthoritativeAttackEnvelope({
  bossId,
  attackId,
  originX,
  originY,
  aimAngle,
  frameIdx,
  totalFrames = 16,
  scale = 1.0,
  spec = null,
  liveSockets = null,
  kpackData = null,
}) {
  const profile = getCalibratedAttackProfile(bossId, attackId);
  const kpackEnv = kpackData ? extractKpackAttackEnvelope(kpackData, 'E', attackId, scale || KPACK_SOCKET_REF.PROD_BOSS_SCALE) : null;
  const tlInfo = resolveAttackTimelineStage(profile, frameIdx, totalFrames);
  const fi = tlInfo.normFi;
  const dir = computeDirectionalTransform(aimAngle);
  const s = scale || 1.0;

  const reachPx = (profile?.reachPx ?? kpackEnv?.maxTipReachPx ?? spec?.rangePx ?? 220) * s;
  const halfW = (profile?.halfW ?? spec?.halfW ?? 44) * s;
  const aoeR = (profile?.aoeR ?? spec?.aoeR ?? 120) * s;
  const headStartFrac = profile?.headStartFrac ?? 0.44;
  const activeStart = profile?.timeline?.activeStart ?? kpackEnv?.activeStartFrame ?? 6;
  const activeEnd = profile?.timeline?.activeEnd ?? kpackEnv?.activeEndFrame ?? 12;
  const isActive = fi >= activeStart && fi <= activeEnd;
  const wProg = Math.min(1, Math.max(0.08, fi / Math.max(1, activeStart)));

  // 1. Boss body displacement (unified between Sandbox and Production)
  let dispFwd = 0;
  let liftY = 0;
  if (bossId === 'wobble' && attackId === 'A03') {
    // Throw mallet forward (F6..8), then charge toward hammer to retrieve (F9..12), recover (F13..15)
    if (fi >= 8 && fi <= 12) {
      const u = Math.min(1, (fi - 7) / 4);
      dispFwd = reachPx * (profile?.chargeDashFrac ?? 0.72) * u;
    } else if (fi > 12) {
      const ret = Math.max(0, 1 - (fi - 12) / 3);
      dispFwd = reachPx * (profile?.chargeDashFrac ?? 0.72) * ret;
    }
  } else if (bossId === 'wobble' && attackId === 'A04') {
    // Jump up during windup (F3..6), land squarely on F7 when seismic hammer smash hits floor!
    if (fi >= 3 && fi <= 6.5) {
      liftY = Math.sin(((fi - 2.5) / 4.5) * Math.PI) * (profile?.leapPeakLiftPx ?? 58) * s;
    }
  } else if (bossId === 'honeybear' && attackId === 'A03') {
    const dashSpan = (profile?.dashSpanPx ?? 116) * s;
    const dashFrac = (fi <= 4) ? 0
      : (fi <= 5) ? 0.38
      : (fi <= 6) ? 0.82
      : (fi <= 12) ? 1.0
      : (fi <= 13) ? 0.66
      : (fi <= 14) ? 0.30 : 0;
    dispFwd = dashSpan * dashFrac;
  }

  const anchorX = originX + dir.ux * dispFwd;
  const anchorY = originY + dir.uy * dispFwd;

  // 2. Authoritative Weapon Trajectory + Swept Envelope
  const sampled = sampleProfileKeyFrame(profile, fi);
  const prevSampled = sampleProfileKeyFrame(profile, Math.max(0, fi - 1));

  let weaponGrip = { x: anchorX, y: anchorY };
  let weaponTip = { x: originX + dir.ux * reachPx, y: originY + dir.uy * reachPx };
  let prevWeaponTip = weaponTip;

  if (liveSockets && Number.isFinite(liveSockets.tipX) && Number.isFinite(liveSockets.tipY)) {
    const gX = Number.isFinite(liveSockets.gripX) ? liveSockets.gripX : anchorX;
    const gY = Number.isFinite(liveSockets.gripY) ? liveSockets.gripY : anchorY;
    weaponGrip = { x: gX, y: gY };
    weaponTip = { x: liveSockets.tipX, y: liveSockets.tipY };
    prevWeaponTip = {
      x: Number.isFinite(liveSockets.prevTipX) ? liveSockets.prevTipX : weaponTip.x,
      y: Number.isFinite(liveSockets.prevTipY) ? liveSockets.prevTipY : weaponTip.y,
    };
  } else if (sampled) {
    weaponGrip = transformLocalToArena(anchorX, anchorY, aimAngle, sampled.gripFwd * s, sampled.gripLat * s);
    weaponTip = transformLocalToArena(anchorX, anchorY, aimAngle, sampled.tipFwd * s, sampled.tipLat * s);
    if (prevSampled) {
      prevWeaponTip = transformLocalToArena(anchorX, anchorY, aimAngle, prevSampled.tipFwd * s, prevSampled.tipLat * s);
    }
  }

  const weaponHead = {
    x: weaponGrip.x + (weaponTip.x - weaponGrip.x) * headStartFrac,
    y: weaponGrip.y + (weaponTip.y - weaponGrip.y) * headStartFrac,
  };

  // Compute tight swept bounds over active frames [activeStart..activeEnd] so telegraph 100% covers active reach
  let maxActiveFwd = reachPx;
  let minActiveFwd = 0;
  let maxAbsLat = halfW;
  if (profile?.keyFrames) {
    let hiFwd = -Infinity;
    let loFwd = Infinity;
    let hiLat = 0;
    for (let f = activeStart; f <= activeEnd; f += 0.5) {
      const kf = sampleProfileKeyFrame(profile, f);
      if (!kf) continue;
      const headF = kf.gripFwd + (kf.tipFwd - kf.gripFwd) * headStartFrac;
      hiFwd = Math.max(hiFwd, kf.tipFwd * s, headF * s);
      loFwd = Math.min(loFwd, headF * s, kf.tipFwd * s);
      hiLat = Math.max(hiLat, Math.abs(kf.tipLat) * s, Math.abs(kf.gripLat) * s);
    }
    if (Number.isFinite(hiFwd)) {
      maxActiveFwd = Math.max(reachPx * 0.85, hiFwd + halfW * 0.4);
      minActiveFwd = Math.max(0, loFwd - halfW * 0.35);
      maxAbsLat = Math.max(halfW, hiLat + halfW * 0.45);
    }
  }

  const telegraphShapes = [];
  const collisionShapes = [];
  const impactPoints = [];
  const cls = profile?.attackClass || ATTACK_CLASSES.MELEE_SWEEP;

  if (cls === ATTACK_CLASSES.MELEE_SWEEP || cls === ATTACK_CLASSES.MELEE_LUNGE) {
    const startPt = transformLocalToArena(originX, originY, aimAngle, minActiveFwd, 0);
    const totalLen = Math.max(60 * s, (dispFwd + maxActiveFwd) - minActiveFwd);
    const laneShape = {
      kind: 'obb',
      type: 'obb',
      x0: startPt.x,
      y0: startPt.y,
      ang: aimAngle,
      len: totalLen,
      halfW: maxAbsLat,
      progress: wProg,
      active: isActive,
      tag: attackId,
    };
    telegraphShapes.push({ ...laneShape, active: false });

    if (isActive) {
      // Swept active hitbox strictly bounded inside telegraph corridor (end-caps inset by capR)
      const activeSpanT = Math.min(1, Math.max(0.2, (fi - activeStart + 1) / Math.max(1, activeEnd - activeStart + 1)));
      const capR = Math.min(maxAbsLat * 0.9, halfW * 0.85);
      const segStartFwd = minActiveFwd + capR;
      const segEndFwd = Math.max(segStartFwd + 4 * s, minActiveFwd + totalLen - capR);
      const curTipFwd = sampled
        ? Math.max(segStartFwd, Math.min(segEndFwd, sampled.tipFwd * s + dispFwd))
        : (segStartFwd + (segEndFwd - segStartFwd) * activeSpanT);
      const tipLat = sampled ? Math.max(-(maxAbsLat - capR) * 0.6, Math.min((maxAbsLat - capR) * 0.6, sampled.tipLat * s)) : 0;
      const impactPt = transformLocalToArena(originX, originY, aimAngle, curTipFwd, tipLat);
      const startSweepPt = transformLocalToArena(originX, originY, aimAngle, segStartFwd, 0);
      const endSweepPt = transformLocalToArena(originX, originY, aimAngle, segEndFwd, 0);

      impactPoints.push(impactPt);
      collisionShapes.push({
        kind: 'obb',
        type: 'obb',
        x0: startPt.x,
        y0: startPt.y,
        ang: aimAngle,
        len: totalLen * Math.min(1, 0.45 + activeSpanT * 0.55),
        halfW: maxAbsLat * 0.96,
        active: true,
        tag: attackId,
      });
      collisionShapes.push({
        kind: 'capsule',
        type: 'capsule',
        x0: startSweepPt.x,
        y0: startSweepPt.y,
        x1: endSweepPt.x,
        y1: endSweepPt.y,
        r: capR,
        active: true,
        tag: attackId,
      });
    }
  } else if (cls === ATTACK_CLASSES.LEAP_SLAM) {
    // Center slam and radial shockwave strictly at boss's forward hammer impact point
    const impFwd = (profile?.impactFwdOffsetPx ?? 96) * s;
    const impPt = transformLocalToArena(originX, originY, aimAngle, impFwd, 0);
    telegraphShapes.push({
      kind: 'ellipse',
      type: 'ellipse',
      x: impPt.x,
      y: impPt.y,
      rx: aoeR,
      ry: aoeR * 0.56,
      progress: wProg,
      active: false,
      tag: attackId,
    });
    impactPoints.push(impPt);
    if (isActive) {
      const expandT = Math.min(1, 0.55 + ((fi - activeStart) / Math.max(1, activeEnd - activeStart)) * 0.45);
      collisionShapes.push({
        kind: 'ellipse',
        type: 'ellipse',
        x: impPt.x,
        y: impPt.y,
        rx: aoeR * expandT,
        ry: aoeR * 0.56 * expandT,
        active: true,
        tag: attackId,
      });
    }
  } else if (cls === ATTACK_CLASSES.THROW_RETRIEVE) {
    const lane = {
      kind: 'obb',
      type: 'obb',
      x0: originX,
      y0: originY,
      ang: aimAngle,
      len: reachPx,
      halfW,
      progress: wProg,
      active: isActive,
      tag: attackId,
    };
    telegraphShapes.push({ ...lane, active: false });
    if (isActive) {
      const activeT = (fi - activeStart) / Math.max(1, activeEnd - activeStart);
      const projPt = transformLocalToArena(originX, originY, aimAngle, reachPx * Math.min(1, activeT * 1.6), 0);
      impactPoints.push(projPt);
      collisionShapes.push({
        kind: 'obb',
        type: 'obb',
        x0: originX,
        y0: originY,
        ang: aimAngle,
        len: reachPx * Math.min(1, 0.35 + activeT * 0.65),
        halfW: halfW * 0.96,
        active: true,
        tag: attackId,
      });
    }
  } else if (cls === ATTACK_CLASSES.RADIAL_AOE) {
    telegraphShapes.push({
      kind: 'ellipse',
      type: 'ellipse',
      x: originX,
      y: originY,
      rx: aoeR,
      ry: aoeR * 0.56,
      progress: wProg,
      active: false,
      tag: attackId,
    });
    impactPoints.push({ x: originX, y: originY });
    if (isActive) {
      collisionShapes.push({
        kind: 'ellipse',
        type: 'ellipse',
        x: originX,
        y: originY,
        rx: aoeR,
        ry: aoeR * 0.56,
        active: true,
        tag: attackId,
      });
    }
  } else if (cls === ATTACK_CLASSES.TARGETED_ZONE) {
    if (bossId === 'wobble' && attackId === 'A06') {
      // 3 paired hammer slams spawning 2 slow rings per slam (F6, F8, F10)
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.3;
        const cx = originX + Math.cos(a) * 145 * s;
        const cy = originY + Math.sin(a) * 86 * s;
        telegraphShapes.push({
          kind: 'ellipse',
          type: 'ellipse',
          x: cx,
          y: cy,
          rx: aoeR,
          ry: aoeR * 0.56,
          progress: wProg,
          active: false,
          tag: attackId,
        });
        const unlockFi = i < 2 ? 6 : (i < 4 ? 8 : 10);
        if (fi >= unlockFi && fi <= activeEnd + 1) {
          impactPoints.push({ x: cx, y: cy });
          collisionShapes.push({
            kind: 'ellipse',
            type: 'ellipse',
            x: cx,
            y: cy,
            rx: aoeR,
            ry: aoeR * 0.56,
            active: true,
            tag: attackId,
          });
        }
      }
    } else if (bossId === 'honeybear' && attackId === 'A06') {
      // 3 Tummy Drum Shockwave rings (boss origin + 2 locked side drums ahead)
      const centers = [
        { x: originX, y: originY },
        transformLocalToArena(originX, originY, aimAngle, 130 * s, -85 * s),
        transformLocalToArena(originX, originY, aimAngle, 130 * s, 85 * s),
      ];
      for (let i = 0; i < centers.length; i++) {
        const c = centers[i];
        telegraphShapes.push({
          kind: 'ellipse',
          type: 'ellipse',
          x: c.x,
          y: c.y,
          rx: aoeR,
          ry: aoeR * 0.56,
          progress: wProg,
          active: false,
          tag: attackId,
        });
        if (fi >= 7 + i && fi <= activeEnd + 1) {
          impactPoints.push({ x: c.x, y: c.y });
          collisionShapes.push({
            kind: 'ellipse',
            type: 'ellipse',
            x: c.x,
            y: c.y,
            rx: aoeR,
            ry: aoeR * 0.56,
            active: true,
            tag: attackId,
          });
        }
      }
    } else {
      const targetPt = transformLocalToArena(originX, originY, aimAngle, Math.min(reachPx, 220 * s), 0);
      telegraphShapes.push({
        kind: 'ellipse',
        type: 'ellipse',
        x: targetPt.x,
        y: targetPt.y,
        rx: aoeR,
        ry: aoeR * 0.56,
        progress: wProg,
        active: false,
        tag: attackId,
      });
      impactPoints.push(targetPt);
      if (isActive) {
        collisionShapes.push({
          kind: 'ellipse',
          type: 'ellipse',
          x: targetPt.x,
          y: targetPt.y,
          rx: aoeR,
          ry: aoeR * 0.56,
          active: true,
          tag: attackId,
        });
      }
    }
  } else if (cls === ATTACK_CLASSES.SPREAD_FAN) {
    const offsets = [-0.28, 0, 0.28];
    for (const da of offsets) {
      telegraphShapes.push({
        kind: 'obb',
        type: 'obb',
        x0: originX,
        y0: originY,
        ang: aimAngle + da,
        len: reachPx,
        halfW,
        progress: wProg,
        active: false,
        tag: attackId,
      });
      if (isActive) {
        const prog = Math.min(1, 0.35 + ((fi - activeStart) / Math.max(1, activeEnd - activeStart)) * 0.65);
        const pt = transformLocalToArena(originX, originY, aimAngle + da, reachPx * prog, 0);
        impactPoints.push(pt);
        collisionShapes.push({
          kind: 'obb',
          type: 'obb',
          x0: originX,
          y0: originY,
          ang: aimAngle + da,
          len: reachPx * prog,
          halfW: halfW * 0.96,
          active: true,
          tag: attackId,
        });
      }
    }
  } else if (cls === ATTACK_CLASSES.ORBIT_SWARM) {
    telegraphShapes.push({
      kind: 'ellipse',
      type: 'ellipse',
      x: originX,
      y: originY,
      rx: aoeR,
      ry: aoeR * 0.56,
      progress: wProg,
      active: false,
      tag: attackId,
    });
    impactPoints.push({ x: originX, y: originY });
    if (isActive) {
      collisionShapes.push({
        kind: 'ellipse',
        type: 'ellipse',
        x: originX,
        y: originY,
        rx: aoeR,
        ry: aoeR * 0.56,
        active: true,
        tag: attackId,
      });
    }
  } else if (cls === ATTACK_CLASSES.OHK_CORRIDOR || cls === ATTACK_CLASSES.LINEAR_PROJECTILE) {
    telegraphShapes.push({
      kind: 'obb',
      type: 'obb',
      x0: originX,
      y0: originY,
      ang: aimAngle,
      len: reachPx,
      halfW,
      progress: wProg,
      isOhk: cls === ATTACK_CLASSES.OHK_CORRIDOR,
      active: false,
      tag: attackId,
    });
    if (isActive) {
      const prog = Math.min(1, 0.5 + ((fi - activeStart) / Math.max(1, activeEnd - activeStart)) * 0.5);
      const pt = transformLocalToArena(originX, originY, aimAngle, reachPx * prog, 0);
      impactPoints.push(pt);
      collisionShapes.push({
        kind: 'obb',
        type: 'obb',
        x0: originX,
        y0: originY,
        ang: aimAngle,
        len: reachPx * prog,
        halfW: halfW * 0.96,
        isOhk: cls === ATTACK_CLASSES.OHK_CORRIDOR,
        active: true,
        tag: attackId,
      });
    }
  }

  const maxComputedReach = cls === ATTACK_CLASSES.LEAP_SLAM
    ? ((profile?.impactFwdOffsetPx ?? 96) * s + aoeR)
    : (cls === ATTACK_CLASSES.RADIAL_AOE || cls === ATTACK_CLASSES.ORBIT_SWARM)
      ? aoeR
      : (cls === ATTACK_CLASSES.TARGETED_ZONE)
        ? ((bossId === 'wobble' && attackId === 'A06') ? (145 * s + aoeR) : (Math.min(reachPx, 220 * s) + aoeR))
        : (cls === ATTACK_CLASSES.THROW_RETRIEVE || cls === ATTACK_CLASSES.LINEAR_PROJECTILE || cls === ATTACK_CLASSES.SPREAD_FAN || cls === ATTACK_CLASSES.OHK_CORRIDOR)
          ? reachPx
          : (maxActiveFwd + dispFwd);

  return {
    bossId,
    attackId,
    attackClass: cls,
    canonicalClass8: mapLegacyAttackClassToHydrogen8(cls, profile || spec),
    timeline: tlInfo,
    isActive,
    displacement: { dx: dir.ux * dispFwd, dy: dir.uy * dispFwd, liftY, fwd: dispFwd },
    weaponGrip,
    weaponHead,
    weaponTip,
    prevWeaponTip,
    telegraphShapes,
    collisionShapes,
    impactPoints,
    maxReachPx: maxComputedReach,
    kpackEnvelope: kpackEnv,
  };
}

/**
 * Geometric containment helper for spatial alignment metrics & hitbox parity auditing.
 */
export function isPointInsideSpatialShape(px, py, sh) {
  if (!sh) return false;
  const kind = sh.kind || sh.type;
  if (kind === 'circle') {
    const r = sh.r ?? sh.radius ?? 0;
    const dx = px - sh.x;
    const dy = py - sh.y;
    return dx * dx + dy * dy <= r * r;
  }
  if (kind === 'ellipse') {
    const rx = Math.max(1, sh.rx ?? sh.radius ?? 1);
    const ry = Math.max(1, sh.ry ?? rx * 0.56);
    const nx = (px - sh.x) / rx;
    const ny = (py - sh.y) / ry;
    return nx * nx + ny * ny <= 1;
  }
  if (kind === 'obb') {
    const x0 = sh.x0 ?? sh.x ?? 0;
    const y0 = sh.y0 ?? sh.y ?? 0;
    const ang = sh.ang ?? sh.angle ?? 0;
    const len = sh.len ?? sh.length ?? 0;
    const hw = sh.halfW ?? sh.halfH ?? 0;
    const cos = Math.cos(-ang);
    const sin = Math.sin(-ang);
    const dx = px - x0;
    const dy = py - y0;
    const lx = dx * cos - dy * sin;
    const ly = dx * sin + dy * cos;
    return lx >= -hw * 0.15 && lx <= len + hw * 0.15 && Math.abs(ly) <= hw;
  }
  if (kind === 'capsule') {
    const x0 = sh.x0 ?? sh.x ?? 0;
    const y0 = sh.y0 ?? sh.y ?? 0;
    const x1 = sh.x1 ?? sh.x2 ?? x0;
    const y1 = sh.y1 ?? sh.y2 ?? y0;
    const r = sh.r ?? sh.radius ?? 0;
    const vx = x1 - x0;
    const vy = y1 - y0;
    const vLenSq = vx * vx + vy * vy || 1;
    const t = Math.max(0, Math.min(1, ((px - x0) * vx + (py - y0) * vy) / vLenSq));
    const cx = x0 + vx * t;
    const cy = y0 + vy * t;
    const dx = px - cx;
    const dy = py - cy;
    return dx * dx + dy * dy <= r * r;
  }
  return false;
}

/**
 * Compute quantitative alignment diagnostics for a full 16-frame attack cycle
 * (used by both the Sandbox `ATTACK GEOMETRY PARITY` HUD and automated regression tests).
 */
export function computeSpatialAlignmentMetrics({
  bossId,
  attackId,
  originX = 500,
  originY = 340,
  aimAngle = 0,
  scale = 1.0,
  spec = null,
}) {
  const teleUnion = [];
  const activeUnion = [];
  const visualHeadPoints = [];
  const impactPoints = [];
  let firstVisualActiveFrame = null;
  let firstCollisionActiveFrame = null;
  let maxVisualReach = 0;
  let maxCollisionReach = 0;

  for (let fi = 0; fi < 16; fi++) {
    const env = buildAuthoritativeAttackEnvelope({
      bossId,
      attackId,
      originX,
      originY,
      aimAngle,
      frameIdx: fi,
      totalFrames: 16,
      scale,
      spec,
    });
    for (const ts of env.telegraphShapes) teleUnion.push(ts);
    if (env.isActive) {
      if (firstVisualActiveFrame === null) firstVisualActiveFrame = env.timeline.normFi;
      if (firstCollisionActiveFrame === null && env.collisionShapes.length > 0) {
        firstCollisionActiveFrame = env.timeline.normFi;
      }
      const dTip = Math.hypot(env.weaponTip.x - originX, env.weaponTip.y - originY);
      maxVisualReach = Math.max(maxVisualReach, dTip, env.maxReachPx);
      visualHeadPoints.push(env.weaponTip);
      for (const cs of env.collisionShapes) {
        activeUnion.push(cs);
        if (cs.kind === 'capsule') {
          maxCollisionReach = Math.max(maxCollisionReach, Math.hypot(cs.x1 - originX, cs.y1 - originY) + cs.r);
        } else if (cs.kind === 'obb') {
          maxCollisionReach = Math.max(maxCollisionReach, Math.hypot(cs.x0 - originX, cs.y0 - originY) + cs.len);
        } else if (cs.kind === 'ellipse' || cs.kind === 'circle') {
          maxCollisionReach = Math.max(maxCollisionReach, Math.hypot(cs.x - originX, cs.y - originY) + (cs.rx || cs.r || 0));
        }
      }
      for (const ip of env.impactPoints) impactPoints.push(ip);
    }
  }

  // Sample bounding grid around origin for exact area IoU
  const span = Math.max(360, Math.ceil(Math.max(maxVisualReach, maxCollisionReach) + 80));
  const step = 14;
  let inTele = 0;
  let inAct = 0;
  let inBoth = 0;
  for (let gx = originX - span; gx <= originX + span; gx += step) {
    for (let gy = originY - span; gy <= originY + span; gy += step) {
      const tHit = teleUnion.some((s) => isPointInsideSpatialShape(gx, gy, s));
      const aHit = activeUnion.some((s) => isPointInsideSpatialShape(gx, gy, s));
      if (tHit) inTele++;
      if (aHit) inAct++;
      if (tHit && aHit) inBoth++;
    }
  }

  const union = inTele + inAct - inBoth;
  const iou = union > 0 ? inBoth / union : 1;
  const uncoveredActivePct = inAct > 0 ? ((inAct - inBoth) / inAct) * 100 : 0;
  const telegraphedSafePct = inTele > 0 ? ((inTele - inBoth) / inTele) * 100 : 0;
  const timingOffsetFrames = (firstVisualActiveFrame !== null && firstCollisionActiveFrame !== null)
    ? Math.abs(firstCollisionActiveFrame - firstVisualActiveFrame)
    : 0;

  let impactDisplacementPx = 0;
  if (impactPoints.length > 0 && activeUnion.length > 0) {
    const midImpact = impactPoints[Math.floor(impactPoints.length * 0.5)];
    const contained = activeUnion.some((s) => isPointInsideSpatialShape(midImpact.x, midImpact.y, s));
    impactDisplacementPx = contained ? 0 : 24;
  }

  const reachMatchRatio = maxVisualReach > 0
    ? Number((maxCollisionReach / maxVisualReach).toFixed(3))
    : 1;

  return {
    bossId,
    attackId,
    telegraphVsCollisionIoU: Number(iou.toFixed(3)),
    uncoveredActivePct: Number(uncoveredActivePct.toFixed(2)),
    telegraphedSafePct: Number(telegraphedSafePct.toFixed(2)),
    impactDisplacementPx: Number(impactDisplacementPx.toFixed(1)),
    timingOffsetFrames,
    reachMatchRatio,
    maxVisualReachPx: Math.round(maxVisualReach),
    maxCollisionReachPx: Math.round(maxCollisionReach),
  };
}

function measureRleInkHeight(rleFrame) {
  if (!rleFrame || !Array.isArray(rleFrame.rows) || rleFrame.rows.length === 0) return 0;
  let minR = Infinity;
  let maxR = -1;
  for (let i = 0; i < rleFrame.rows.length; i++) {
    const rIdx = Number(rleFrame.rows[i][0]);
    if (Number.isFinite(rIdx)) {
      if (rIdx < minR) minR = rIdx;
      if (rIdx > maxR) maxR = rIdx;
    }
  }
  return maxR >= minR ? (maxR - minR + 1) : 0;
}

/**
 * Neutralize sudden neutral->attack silhouette size pops (such as Honeybear +11%..+22% and Wobble +4%..+8%)
 * while keeping protected benchmark bosses untouched at 1.0.
 */
export function computeBossFrameScaleFactor(packData, bossId, isAttacking = false, dir = 'S', attackId = 'A01') {
  if (!isAttacking || !packData || PROTECTED_BENCHMARK_BOSS_IDS.includes(bossId)) return 1.0;
  const cacheKey = `${dir}:${attackId}`;
  if (!packData._attackScaleFactorCache) packData._attackScaleFactorCache = {};
  if (packData._attackScaleFactorCache[cacheKey] !== undefined) {
    return packData._attackScaleFactorCache[cacheKey];
  }
  const nFrame = packData.neutral?.[dir] || packData.neutral?.S;
  const aFrames = packData.attacks?.[dir]?.[attackId] || packData.attacks?.S?.[attackId];
  const aFrame0 = Array.isArray(aFrames) ? aFrames[0] : null;
  const nH = measureRleInkHeight(nFrame);
  const aH = measureRleInkHeight(aFrame0);
  let factor = 1.0;
  if (nH > 10 && aH > 10) {
    const ratio = nH / aH;
    // Correct size jump only when neutral & attack heights differ meaningfully (>3%)
    if (ratio < 0.97 || ratio > 1.03) {
      factor = Math.max(0.76, Math.min(1.06, ratio));
    }
  }
  packData._attackScaleFactorCache[cacheKey] = Number(factor.toFixed(4));
  return packData._attackScaleFactorCache[cacheKey];
}

/**
 * Generalized Authoritative Attack Spatial Evaluator combining Brinebeard's Sandbox model
 * with production Target-Lock lifecycle (`TRACKING` -> `LOCKED` -> `RELEASED`), 8 Coordinate Spaces,
 * and 10 Attack Ownership Classes.
 */
export function evaluateAttackSpatialState(boss, attackOrSpec, animationFrame = 0, simulationTick = 0, targetState = null) {
  const bossId = boss?.bossId || attackOrSpec?.bossId || 'wobble';
  const attackId = typeof attackOrSpec === 'string' ? attackOrSpec : (attackOrSpec?.id || boss?.attackId || 'A01');
  const spec = typeof attackOrSpec === 'object' ? attackOrSpec : null;
  const profile = getCalibratedAttackProfile(bossId, attackId);
  const totalFrames = 16;
  const fi = Math.max(0, Math.min(15, Number(animationFrame) || 0));

  const lockFrame = profile?.timeline?.lockFrame ?? 5;
  const activeStart = profile?.timeline?.activeStart ?? 6;
  const rawLockState = boss?.targetLockState || targetState?.targetLockState;
  let targetLockState = rawLockState;
  if (!targetLockState || targetLockState === 'IDLE') {
    if (fi < lockFrame) targetLockState = 'TRACKING';
    else if (fi < activeStart) targetLockState = 'LOCKED';
    else targetLockState = 'RELEASED';
  }

  const originX = Number.isFinite(boss?.x) ? boss.x : (targetState?.originX ?? 500);
  const originY = Number.isFinite(boss?.y) ? boss.y : (targetState?.originY ?? 340);
  const aimAngle = targetLockState === 'TRACKING' && targetState && Number.isFinite(targetState.x)
    ? Math.atan2(targetState.y - originY, targetState.x - originX)
    : (boss?.lockedCastAngle ?? boss?.castAngle ?? targetState?.aimAngle ?? 0);

  const env = buildAuthoritativeAttackEnvelope({
    bossId,
    attackId,
    originX,
    originY,
    aimAngle,
    frameIdx: fi,
    totalFrames,
    scale: boss?.scale || targetState?.scale || 1.0,
    spec,
  });

  const ownershipClass10 = mapAttackClassToOwnership10(env.attackClass, spec);
  const targetPoint = targetLockState === 'TRACKING' && targetState && Number.isFinite(targetState.x)
    ? { x: targetState.x, y: targetState.y }
    : {
        x: boss?.lockedTargetX ?? boss?.castTargetX ?? env.impactPoints?.[0]?.x ?? (originX + Math.cos(aimAngle) * env.maxReachPx),
        y: boss?.lockedTargetY ?? boss?.castTargetY ?? env.impactPoints?.[0]?.y ?? (originY + Math.sin(aimAngle) * env.maxReachPx),
      };

  return {
    ...env,
    simulationTick: Number(simulationTick) || 0,
    targetLockState,
    aimAngle,
    targetPoint,
    ownershipClass10,
    spaces: {
      [SPACE_KINDS_8.WORLD_XY]: { x: originX + env.displacement.dx, y: originY + env.displacement.dy },
      [SPACE_KINDS_8.WORLD_HEIGHT]: { liftY: env.displacement.liftY },
      [SPACE_KINDS_8.GROUND_ANCHOR]: { x: originX, y: originY },
      [SPACE_KINDS_8.BONE_LOCAL]: { grip: env.weaponGrip },
      [SPACE_KINDS_8.WEAPON_LOCAL]: { head: env.weaponHead, tip: env.weaponTip, prevTip: env.prevWeaponTip },
      [SPACE_KINDS_8.COLLISION]: { telegraphs: env.telegraphShapes, hitboxes: env.collisionShapes },
    },
  };
}
