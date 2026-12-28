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
import {
  computeWeaponTransformSnapshot,
  evaluateWeaponPhaseMotion,
  getWeaponClassPhaseCurve,
} from './universal_animation_controller.mjs';
import { BASE_BOSS_SCALE } from '../shared/projection_38deg.mjs';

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

// Explicit 9-event combat animation-event contract (Diablo II discrete frame events + Unreal Notify States)
export const ATTACK_EVENT_STAGES = Object.freeze({
  WARNING_START: 'WARNING_START',
  TARGET_LOCK: 'TARGET_LOCK',
  RELEASE: 'RELEASE',
  ACTIVE_START: 'ACTIVE_START',
  CONTACT: 'CONTACT',
  IMPACT: 'IMPACT',
  ACTIVE_END: 'ACTIVE_END',
  RECOVERY_START: 'RECOVERY_START',
  RECOVERY_END: 'RECOVERY_END',
});

// Strict 4-layer Bullet-Hell / Action-RPG collision & visual separation (pure 0.85 inner hurtbox, zero graze)
export const COMBAT_COLLISION_LAYERS = Object.freeze({
  HITBOX: 'HITBOX',
  HURTBOX: 'HURTBOX',
  TELEGRAPH: 'TELEGRAPH',
  VISUAL_ART: 'VISUAL_ART',
});

export const MELEE_WEAPON_ARCHETYPES = Object.freeze({
  HAMMER: 'HAMMER',
  SWORD: 'SWORD',
  SPEAR: 'SPEAR',
  CLAW: 'CLAW',
  BODY_LUNGE: 'BODY_LUNGE',
});

/**
 * Blizzard-inspired Hybrid Attack Resolution Models:
 * - TARGETED_MELEE: Damage-point + combat-reach + facing check (ordinary mobs, simple melee)
 * - SWEPT_MELEE: Physical swept weapon contact W(t) ∩ H_target ≠ ∅ in 2.5D (Ronin blade, Wobble hammer head, Honey Bear mace/claws)
 * - PROJECTILE: Explicit projectile collision volume at projectile-specific elevation
 * - GROUND_AOE: Ground shockwave / slam impact volume anchored near ground plane
 * - PERSISTENT_FIELD: Caltrops / puddles / fire / frost floor zones with ground-band Z height
 */
export const ATTACK_RESOLUTION = Object.freeze({
  TARGETED_MELEE: 'TARGETED_MELEE',
  SWEPT_MELEE: 'SWEPT_MELEE',
  PROJECTILE: 'PROJECTILE',
  GROUND_AOE: 'GROUND_AOE',
  PERSISTENT_FIELD: 'PERSISTENT_FIELD',
});

/**
 * Semantic Body Target Sockets (derived from entity proportions & world scale,
 * NEVER hard-coded identical pixel offsets or sprite bounding-box centers).
 */
export const BODY_TARGET_SOCKETS = Object.freeze({
  GROUND: 'GROUND',
  LOWER_BODY: 'LOWER_BODY',
  TORSO: 'TORSO',
  UPPER_BODY: 'UPPER_BODY',
  HEAD: 'HEAD',
  WEAPON: 'WEAPON',
  CUSTOM_CONTACT: 'CUSTOM_CONTACT',
});

/**
 * Canonical world-space body proportions calibrated from real .kpack.json rigs.
 * Note: Large bosses preserve independent `combatReach` separate from decorative sprite bounds (WoW principle).
 */
export const ENTITY_ARCHETYPE_PROPORTIONS = Object.freeze({
  sev: Object.freeze({
    id: 'sev',
    heightPx: 92,
    radiusPx: 15,
    innerScale: 0.85,
    grazeScale: 1.48,
    combatReachPx: 22,
    defaultBaseZ: 0,
    ratios: Object.freeze({ GROUND: 0.0, LOWER_BODY: 0.28, TORSO: 0.56, UPPER_BODY: 0.74, HEAD: 0.90, WEAPON: 0.50, CUSTOM_CONTACT: 0.56 }),
  }),
  sevf: Object.freeze({
    id: 'sevf',
    heightPx: 88,
    radiusPx: 14.5,
    innerScale: 0.85,
    grazeScale: 1.48,
    combatReachPx: 21,
    defaultBaseZ: 0,
    ratios: Object.freeze({ GROUND: 0.0, LOWER_BODY: 0.28, TORSO: 0.58, UPPER_BODY: 0.75, HEAD: 0.90, WEAPON: 0.52, CUSTOM_CONTACT: 0.58 }),
  }),
  werewolf: Object.freeze({
    id: 'werewolf',
    heightPx: 108,
    radiusPx: 18,
    innerScale: 0.85,
    grazeScale: 1.48,
    combatReachPx: 28,
    defaultBaseZ: 0,
    ratios: Object.freeze({ GROUND: 0.0, LOWER_BODY: 0.26, TORSO: 0.54, UPPER_BODY: 0.70, HEAD: 0.86, WEAPON: 0.36, CUSTOM_CONTACT: 0.54 }),
  }),
  valkyrie: Object.freeze({
    id: 'valkyrie',
    heightPx: 102,
    radiusPx: 15,
    innerScale: 0.85,
    grazeScale: 1.48,
    combatReachPx: 24,
    defaultBaseZ: 14,
    ratios: Object.freeze({ GROUND: 0.0, LOWER_BODY: 0.30, TORSO: 0.62, UPPER_BODY: 0.78, HEAD: 0.92, WEAPON: 0.66, CUSTOM_CONTACT: 0.62 }),
  }),
  mob: Object.freeze({
    id: 'mob',
    heightPx: 62,
    radiusPx: 18,
    innerScale: 0.88,
    grazeScale: 1.35,
    combatReachPx: 24,
    defaultBaseZ: 0,
    ratios: Object.freeze({ GROUND: 0.0, LOWER_BODY: 0.26, TORSO: 0.52, UPPER_BODY: 0.72, HEAD: 0.88, WEAPON: 0.48, CUSTOM_CONTACT: 0.52 }),
  }),
  elite: Object.freeze({
    id: 'elite',
    heightPx: 96,
    radiusPx: 26,
    innerScale: 0.90,
    grazeScale: 1.35,
    combatReachPx: 36,
    defaultBaseZ: 0,
    ratios: Object.freeze({ GROUND: 0.0, LOWER_BODY: 0.28, TORSO: 0.55, UPPER_BODY: 0.74, HEAD: 0.90, WEAPON: 0.52, CUSTOM_CONTACT: 0.55 }),
  }),
  boss: Object.freeze({
    id: 'boss',
    heightPx: 188,
    radiusPx: 44,
    innerScale: 0.92,
    grazeScale: 1.30,
    combatReachPx: 64,
    defaultBaseZ: 0,
    ratios: Object.freeze({ GROUND: 0.0, LOWER_BODY: 0.26, TORSO: 0.54, UPPER_BODY: 0.74, HEAD: 0.90, WEAPON: 0.50, CUSTOM_CONTACT: 0.54 }),
  }),
  summon: Object.freeze({
    id: 'summon',
    heightPx: 54,
    radiusPx: 14,
    innerScale: 0.88,
    grazeScale: 1.35,
    combatReachPx: 18,
    defaultBaseZ: 0,
    ratios: Object.freeze({ GROUND: 0.0, LOWER_BODY: 0.26, TORSO: 0.54, UPPER_BODY: 0.74, HEAD: 0.88, WEAPON: 0.50, CUSTOM_CONTACT: 0.54 }),
  }),
  flying: Object.freeze({
    id: 'flying',
    heightPx: 58,
    radiusPx: 18,
    innerScale: 0.88,
    grazeScale: 1.35,
    combatReachPx: 24,
    defaultBaseZ: 76,
    ratios: Object.freeze({ GROUND: 0.0, LOWER_BODY: 0.22, TORSO: 0.50, UPPER_BODY: 0.72, HEAD: 0.88, WEAPON: 0.46, CUSTOM_CONTACT: 0.50 }),
  }),
});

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
  PROD_BOSS_SCALE: BASE_BOSS_SCALE, // Frost-anchored BASE_BOSS_SCALE (1.0094 at 2.6x4.05 cells)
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
  ronin: {
    A01: {
      attackClass: ATTACK_CLASSES.MELEE_SWEEP,
      weaponArchetype: MELEE_WEAPON_ARCHETYPES.SWORD,
      label: 'Iaijutsu Horizon Cut',
      classification: 'LOWERED_WAIST_SWEPT_BLADE',
      timeline: { windupEnd: 5, lockFrame: 4, activeStart: 6, activeEnd: 9, peakContact: 7, impactFrame: 7, residueEnd: 15, totalFrames: 16 },
      eventFrames: {
        WARNING_START: 1,
        TARGET_LOCK: 4,
        RELEASE: 5,
        ACTIVE_START: 6,
        CONTACT: 7,
        IMPACT: 7,
        ACTIVE_END: 9,
        RECOVERY_START: 10,
        RECOVERY_END: 15,
      },
      reachPx: 246,
      halfW: 16,
      bladeRadiusPx: 14,
      strikeElevationZ: 40, // Waist/torso strike height matching player hurtbox (0..58px), NOT overhead!
      strikeThicknessZ: 34,
      headStartFrac: 0.0,
      runTotalPx: 92,
      // 16-frame Ronin A01 trajectory calibrated from real models/pack/boss_ronin.kpack.json E.A01 sockets (GA=[116,107])
      // Wave 2 fix: eliminated double-counting of dispFwd + tipFwd so total reach (dispFwd + tipFwd) matches
      // Ronin's real rendered KATANA_TIP (~242..248 px at s=1.0, ~184 px in world space at Frost-anchored boss_ronin scale).
      frames16: [
        // F00-F05: WINDUP (coiled iaijutsu stance in scabbard; ZERO active collision)
        { fi: 0,  phase: 'WINDUP',   dispFwd: 0,  hiltFwd: 34, hiltLat: -3, tipFwd: -28, tipLat: -8,  airH: 112, worldY: 1.54 },
        { fi: 1,  phase: 'WINDUP',   dispFwd: 0,  hiltFwd: 26, hiltLat: -4, tipFwd: -42, tipLat: -9,  airH: 108, worldY: 1.48 },
        { fi: 2,  phase: 'WINDUP',   dispFwd: 0,  hiltFwd: 14, hiltLat: -5, tipFwd: -56, tipLat: -10, airH: 100, worldY: 1.40 },
        { fi: 3,  phase: 'WINDUP',   dispFwd: 0,  hiltFwd: 2,  hiltLat: -6, tipFwd: -68, tipLat: -8,  airH: 92,  worldY: 1.30 },
        { fi: 4,  phase: 'WINDUP',   dispFwd: 6,  hiltFwd: -4, hiltLat: -6, tipFwd: -74, tipLat: -5,  airH: 82,  worldY: 1.18 },
        { fi: 5,  phase: 'WINDUP',   dispFwd: 18, hiltFwd: 12, hiltLat: -4, tipFwd: -46, tipLat: -4,  airH: 72,  worldY: 1.04 },
        // F06-F09: ACTIVE LOWERED WAIST-LEVEL IAIJUTSU HORIZON CUT (swept 3-station blade Hilt -> Mid -> Tip at airH=36..42px!)
        { fi: 6,  phase: 'ACTIVE',   dispFwd: 40, hiltFwd: 44, hiltLat: -4, tipFwd: 152, tipLat: -3,  airH: 40,  worldY: 0.78 },
        { fi: 7,  phase: 'ACTIVE',   dispFwd: 68, hiltFwd: 58, hiltLat: 0,  tipFwd: 174, tipLat: 2,   airH: 38,  worldY: 0.72 },
        { fi: 8,  phase: 'ACTIVE',   dispFwd: 86, hiltFwd: 60, hiltLat: 2,  tipFwd: 162, tipLat: 4,   airH: 36,  worldY: 0.70 },
        { fi: 9,  phase: 'ACTIVE',   dispFwd: 92, hiltFwd: 48, hiltLat: 3,  tipFwd: 136, tipLat: 3,   airH: 42,  worldY: 0.76 },
        // F10-F15: RECOVERY (re-sheath lift; ZERO telegraph, ZERO active collision!)
        { fi: 10, phase: 'RECOVERY', dispFwd: 92, hiltFwd: 38, hiltLat: 2,  tipFwd: 96,  tipLat: -3,  airH: 96,  worldY: 1.28 },
        { fi: 11, phase: 'RECOVERY', dispFwd: 90, hiltFwd: 34, hiltLat: 0,  tipFwd: 70,  tipLat: -5,  airH: 110, worldY: 1.48 },
        { fi: 12, phase: 'RECOVERY', dispFwd: 86, hiltFwd: 30, hiltLat: -1, tipFwd: 44,  tipLat: -6,  airH: 118, worldY: 1.58 },
        { fi: 13, phase: 'RECOVERY', dispFwd: 82, hiltFwd: 32, hiltLat: -2, tipFwd: 18,  tipLat: -7,  airH: 122, worldY: 1.62 },
        { fi: 14, phase: 'RECOVERY', dispFwd: 76, hiltFwd: 34, hiltLat: -3, tipFwd: -8,  tipLat: -8,  airH: 116, worldY: 1.58 },
        { fi: 15, phase: 'RECOVERY', dispFwd: 72, hiltFwd: 34, hiltLat: -3, tipFwd: -28, tipLat: -8,  airH: 112, worldY: 1.54 },
      ],
    },
  },
  wobble: {
    A01: {
      attackClass: ATTACK_CLASSES.MELEE_SWEEP,
      weaponArchetype: MELEE_WEAPON_ARCHETYPES.HAMMER,
      label: 'Royal Mallet Swipe',
      classification: 'FORWARD_RUN_SWEPT_MELEE',
      timeline: { windupEnd: 5, lockFrame: 5, activeStart: 6, activeEnd: 9, peakContact: 7, impactFrame: 7, residueEnd: 15, totalFrames: 16 },
      reachPx: 290,
      halfW: 54,
      headStartFrac: 0.44,
      weaponArcRad: 1.12,
      runTotalPx: 58,
      // Tightened curved mallet-cleave sector hugging rebaked 3D mallet-head sweep (Creator Finding #0: ~36% leaner area, 0% unwarned)
      sweptSectorSpec: { pivotFwd: 42, rInner: 104, rOuter: 236, angOffset: 0.02, halfSpan: 0.50, sweepDir: -1 },
      // Complete 16-frame sampling from rebaked models/pack/boss_wobble.kpack.json E.A01
      // (GA=[464,592], SCALE_X=0.65, SCALE_Y=0.675, real 3D world-space tipWorldY in [0.63..1.05] during F06-F09!)
      frames16: [
        // F00-F05: WINDUP (back-right coil + lean into run; ZERO active collision)
        { fi: 0,  phase: 'WINDUP',   dispFwd: 0,  gripFwd: 46,  gripLat: 16,  tipFwd: 127, tipLat: 36,  airH: 194, tipWorldY: 1.79, sliceCenter: 0,     sliceHalf: 0 },
        { fi: 1,  phase: 'WINDUP',   dispFwd: 0,  gripFwd: 9,   gripLat: 24,  tipFwd: 95,  tipLat: 54,  airH: 188, tipWorldY: 1.81, sliceCenter: 0,     sliceHalf: 0 },
        { fi: 2,  phase: 'WINDUP',   dispFwd: 0,  gripFwd: -42, gripLat: 30,  tipFwd: 52,  tipLat: 68,  airH: 178, tipWorldY: 1.78, sliceCenter: 0,     sliceHalf: 0 },
        { fi: 3,  phase: 'WINDUP',   dispFwd: 0,  gripFwd: -79, gripLat: 34,  tipFwd: 18,  tipLat: 74,  airH: 169, tipWorldY: 1.72, sliceCenter: 0,     sliceHalf: 0 },
        { fi: 4,  phase: 'WINDUP',   dispFwd: 4,  gripFwd: -86, gripLat: 34,  tipFwd: 10,  tipLat: 75,  airH: 166, tipWorldY: 1.70, sliceCenter: 0,     sliceHalf: 0 },
        { fi: 5,  phase: 'WINDUP',   dispFwd: 12, gripFwd: -56, gripLat: 38,  tipFwd: 46,  tipLat: 82,  airH: 150, tipWorldY: 1.58, sliceCenter: 0,     sliceHalf: 0 },
        // F06-F09: ACTIVE WAIST-LEVEL CURVED HAMMER CLEAVE (R->L across player torso height y=0.63..1.05)
        // Each active frame sweeps a moving curved slice inside [-0.48 .. +0.52] matching the physical mallet head!
        { fi: 6,  phase: 'ACTIVE',   dispFwd: 22, gripFwd: 38,  gripLat: 26,  tipFwd: 157, tipLat: 62,  airH: 88,  tipWorldY: 1.05, sliceCenter: 0.36,  sliceHalf: 0.16 },
        { fi: 7,  phase: 'ACTIVE',   dispFwd: 40, gripFwd: 105, gripLat: 6,   tipFwd: 228, tipLat: 14,  airH: 81,  tipWorldY: 0.75, sliceCenter: 0.12,  sliceHalf: 0.16 },
        { fi: 8,  phase: 'ACTIVE',   dispFwd: 52, gripFwd: 109, gripLat: -16, tipFwd: 200, tipLat: -46, airH: 97,  tipWorldY: 0.63, sliceCenter: -0.11, sliceHalf: 0.16 },
        { fi: 9,  phase: 'ACTIVE',   dispFwd: 58, gripFwd: 95,  gripLat: -26, tipFwd: 161, tipLat: -66, airH: 111, tipWorldY: 0.66, sliceCenter: -0.33, sliceHalf: 0.15 },
        // F10-F15: RECOVERY (mallet lifts back to neutral; ZERO telegraph, ZERO active collision)
        { fi: 10, phase: 'RECOVERY', dispFwd: 56, gripFwd: 94,  gripLat: -18, tipFwd: 179, tipLat: -46, airH: 143, tipWorldY: 1.02, sliceCenter: 0,     sliceHalf: 0 },
        { fi: 11, phase: 'RECOVERY', dispFwd: 52, gripFwd: 86,  gripLat: -6,  tipFwd: 181, tipLat: -16, airH: 172, tipWorldY: 1.40, sliceCenter: 0,     sliceHalf: 0 },
        { fi: 12, phase: 'RECOVERY', dispFwd: 46, gripFwd: 71,  gripLat: 4,   tipFwd: 161, tipLat: 10,  airH: 188, tipWorldY: 1.65, sliceCenter: 0,     sliceHalf: 0 },
        { fi: 13, phase: 'RECOVERY', dispFwd: 42, gripFwd: 57,  gripLat: 12,  tipFwd: 140, tipLat: 26,  airH: 194, tipWorldY: 1.75, sliceCenter: 0,     sliceHalf: 0 },
        { fi: 14, phase: 'RECOVERY', dispFwd: 38, gripFwd: 48,  gripLat: 15,  tipFwd: 129, tipLat: 34,  airH: 195, tipWorldY: 1.79, sliceCenter: 0,     sliceHalf: 0 },
        { fi: 15, phase: 'RECOVERY', dispFwd: 36, gripFwd: 46,  gripLat: 16,  tipFwd: 127, tipLat: 36,  airH: 194, tipWorldY: 1.79, sliceCenter: 0,     sliceHalf: 0 },
      ],
      keyFrames: {
        4: { gripFwd: -86, gripLat: 34,  tipFwd: 10,  tipLat: 75,  airH: 166 },
        5: { gripFwd: -56, gripLat: 38,  tipFwd: 46,  tipLat: 82,  airH: 150 },
        6: { gripFwd: 38,  gripLat: 26,  tipFwd: 157, tipLat: 62,  airH: 88 },
        7: { gripFwd: 105, gripLat: 6,   tipFwd: 228, tipLat: 14,  airH: 81 },
        8: { gripFwd: 109, gripLat: -16, tipFwd: 200, tipLat: -46, airH: 97 },
        9: { gripFwd: 95,  gripLat: -26, tipFwd: 161, tipLat: -66, airH: 111 },
        10: { gripFwd: 94, gripLat: -18, tipFwd: 179, tipLat: -46, airH: 143 },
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
      weaponArchetype: MELEE_WEAPON_ARCHETYPES.HAMMER,
      label: 'Ursa Fury Swipes',
      classification: 'COMBINED_PHYSICAL_MULTI_LUNGE_MELEE',
      timeline: { windupEnd: 3, lockFrame: 3, activeStart: 4, activeEnd: 12, peakContact: 8, impactFrame: 4, residueEnd: 15, totalFrames: 16 },
      eventFrames: {
        WARNING_START: 0,
        TARGET_LOCK: 3,
        RELEASE: 3,
        ACTIVE_START: 4,
        CONTACT: 5,
        IMPACT: 5,
        ACTIVE_END: 12,
        RECOVERY_START: 13,
        RECOVERY_END: 15,
      },
      reachPx: 344,
      corridorStartFwdPx: 34,
      corridorLenPx: 310,
      halfW: 46,
      headStartFrac: 0.48,
      lungeTotalPx: 114,
      // 3 distinct advancing curved sweep sectors tightened ~36% around physical 3D beehive mace & claw (Creator Finding #0)
      beatSectorSpecs: [
        { beat: 1, striker: 'BEEHIVE_MACE_R', pivotFwd: 30,  rInner: 106, rOuter: 228, angOffset: 0.08,  halfSpan: 0.46, sweepDir: -1 },
        { beat: 2, striker: 'BEAR_CLAW_L',    pivotFwd: 68,  rInner: 72,  rOuter: 148, angOffset: -0.08, halfSpan: 0.44, sweepDir: 1 },
        { beat: 3, striker: 'BEEHIVE_MACE_R', pivotFwd: 106, rInner: 112, rOuter: 238, angOffset: 0.07,  halfSpan: 0.46, sweepDir: -1 },
      ],
      // Complete 16-frame sampling from rebaked models/pack/boss_honeybear.kpack.json E.A01
      // (GA=[464,570], SCALE_X=0.65, SCALE_Y=0.675)
      // Beat 1 (F04-F06): Lunge Step 1 + Low waist-level Right Beehive Mace cleave (tipWorldY=1.07->0.50->0.40, airH=45..55px)
      // Beat 2 (F07-F09): Lunge Step 2 + Left Bear Claw cross-swipe (clawWorldY=1.38->1.05->1.05, airH=84..93px)
      // Beat 3 (F10-F12): Lunge Step 3 + Low heavy Right Beehive Mace finisher (tipWorldY=1.05->0.46->0.33, airH=45..51px)
      // Recovery (F13-F15): Planted settle, ZERO telegraph, ZERO active collision
      frames16: [
        // F00-F03: WINDUP (coil back-right, 3 staggered crescent arcs previewed, ZERO collision)
        { fi: 0,  phase: 'WINDUP',   beat: 0, striker: 'BEEHIVE_MACE_R', dispFwd: 0,   gripFwd: 29,  gripLat: 16,  tipFwd: 141, tipLat: 42,  airH: 140, tipWorldY: 1.84, clawFwd: 38,  clawLat: -34, clawAirH: 109, clawWorldY: 1.06, chestFwd: 49, sliceCenter: 0,     sliceHalf: 0,    impactFwd: 152, impactLat: 48 },
        { fi: 1,  phase: 'WINDUP',   beat: 0, striker: 'BEEHIVE_MACE_R', dispFwd: 0,   gripFwd: -20, gripLat: 26,  tipFwd: 101, tipLat: 64,  airH: 122, tipWorldY: 1.74, clawFwd: 60,  clawLat: -24, clawAirH: 107, clawWorldY: 1.09, chestFwd: 40, sliceCenter: 0,     sliceHalf: 0,    impactFwd: 152, impactLat: 48 },
        { fi: 2,  phase: 'WINDUP',   beat: 0, striker: 'BEEHIVE_MACE_R', dispFwd: 0,   gripFwd: -83, gripLat: 38,  tipFwd: 27,  tipLat: 84,  airH: 91,  tipWorldY: 1.50, clawFwd: 77,  clawLat: -8,  clawAirH: 103, clawWorldY: 1.13, chestFwd: 25, sliceCenter: 0,     sliceHalf: 0,    impactFwd: 152, impactLat: 48 },
        { fi: 3,  phase: 'WINDUP',   beat: 0, striker: 'BEEHIVE_MACE_R', dispFwd: 0,   gripFwd: -99, gripLat: 42,  tipFwd: -12, tipLat: 88,  airH: 75,  tipWorldY: 1.34, clawFwd: 88,  clawLat: 4,   clawAirH: 103, clawWorldY: 1.18, chestFwd: 23, sliceCenter: 0,     sliceHalf: 0,    impactFwd: 152, impactLat: 48 },
        // F04-F06: ACTIVE BEAT 1 (Lunge Step 1 + Low R->L Beehive Mace cleave inside [-0.38 .. +0.54])
        { fi: 4,  phase: 'ACTIVE',   beat: 1, striker: 'BEEHIVE_MACE_R', dispFwd: 14,  gripFwd: 20,  gripLat: 36,  tipFwd: 139, tipLat: 72,  airH: 50,  tipWorldY: 1.07, clawFwd: 79,  clawLat: -28, clawAirH: 99,  clawWorldY: 0.96, chestFwd: 67, sliceCenter: 0.36,  sliceHalf: 0.18, impactFwd: 168, impactLat: 62 },
        { fi: 5,  phase: 'ACTIVE',   beat: 1, striker: 'BEEHIVE_MACE_R', dispFwd: 30,  gripFwd: 103, gripLat: 2,   tipFwd: 232, tipLat: -3,  airH: 45,  tipWorldY: 0.50, clawFwd: 12,  clawLat: -42, clawAirH: 111, clawWorldY: 1.02, chestFwd: 72, sliceCenter: 0.08,  sliceHalf: 0.18, impactFwd: 222, impactLat: 6 },
        { fi: 6,  phase: 'ACTIVE',   beat: 1, striker: 'BEEHIVE_MACE_R', dispFwd: 38,  gripFwd: 101, gripLat: -16, tipFwd: 210, tipLat: -40, airH: 55,  tipWorldY: 0.40, clawFwd: -16, clawLat: -36, clawAirH: 113, clawWorldY: 1.09, chestFwd: 63, sliceCenter: -0.20, sliceHalf: 0.18, impactFwd: 208, impactLat: -44 },
        // F07-F09: ACTIVE BEAT 2 (Lunge Step 2 + L->R Left Bear Claw cross-swipe inside [-0.52 .. +0.36]; Beat 1 cleared!)
        { fi: 7,  phase: 'ACTIVE',   beat: 2, striker: 'BEAR_CLAW_L',    dispFwd: 52,  gripFwd: 59,  gripLat: 10,  tipFwd: 157, tipLat: 14,  airH: 136, tipWorldY: 1.59, clawFwd: 90,  clawLat: -44, clawAirH: 152, clawWorldY: 1.38, chestFwd: 79, sliceCenter: -0.35, sliceHalf: 0.17, impactFwd: 160, impactLat: -42 },
        { fi: 8,  phase: 'ACTIVE',   beat: 2, striker: 'BEAR_CLAW_L',    dispFwd: 68,  gripFwd: -20, gripLat: 26,  tipFwd: 116, tipLat: 52,  airH: 66,  tipWorldY: 1.04, clawFwd: 135, clawLat: -2,  clawAirH: 93,  clawWorldY: 1.05, chestFwd: 73, sliceCenter: -0.08, sliceHalf: 0.17, impactFwd: 190, impactLat: -6 },
        { fi: 9,  phase: 'ACTIVE',   beat: 2, striker: 'BEAR_CLAW_L',    dispFwd: 76,  gripFwd: -39, gripLat: 30,  tipFwd: 89,  tipLat: 60,  airH: 58,  tipWorldY: 0.99, clawFwd: 114, clawLat: 20,  clawAirH: 84,  clawWorldY: 1.05, chestFwd: 64, sliceCenter: 0.19,  sliceHalf: 0.17, impactFwd: 184, impactLat: 26 },
        // F10-F12: ACTIVE BEAT 3 (Lunge Step 3 + Low Heavy R->L Beehive Mace finisher inside [-0.39 .. +0.53]; Beats 1-2 cleared!)
        { fi: 10, phase: 'ACTIVE',   beat: 3, striker: 'BEEHIVE_MACE_R', dispFwd: 90,  gripFwd: 27,  gripLat: 36,  tipFwd: 145, tipLat: 74,  airH: 48,  tipWorldY: 1.05, clawFwd: 91,  clawLat: -28, clawAirH: 98,  clawWorldY: 0.95, chestFwd: 78, sliceCenter: 0.35,  sliceHalf: 0.18, impactFwd: 256, impactLat: 64 },
        { fi: 11, phase: 'ACTIVE',   beat: 3, striker: 'BEEHIVE_MACE_R', dispFwd: 106, gripFwd: 111, gripLat: -4,  tipFwd: 237, tipLat: -10, airH: 45,  tipWorldY: 0.46, clawFwd: 12,  clawLat: -40, clawAirH: 111, clawWorldY: 1.03, chestFwd: 77, sliceCenter: 0.07,  sliceHalf: 0.18, impactFwd: 312, impactLat: 6 },
        { fi: 12, phase: 'ACTIVE',   beat: 3, striker: 'BEEHIVE_MACE_R', dispFwd: 114, gripFwd: 100, gripLat: -20, tipFwd: 203, tipLat: -44, airH: 51,  tipWorldY: 0.33, clawFwd: -19, clawLat: -34, clawAirH: 113, clawWorldY: 1.10, chestFwd: 62, sliceCenter: -0.21, sliceHalf: 0.18, impactFwd: 294, impactLat: -46 },
        // F13-F15: RECOVERY (planted settle back to neutral; ZERO telegraph, ZERO active collision)
        { fi: 13, phase: 'RECOVERY', beat: 0, striker: 'BEEHIVE_MACE_R', dispFwd: 114, gripFwd: 83,  gripLat: 6,   tipFwd: 212, tipLat: 10,  airH: 99,  tipWorldY: 1.18, clawFwd: 18,  clawLat: -40, clawAirH: 114, clawWorldY: 1.07, chestFwd: 65, sliceCenter: 0,     sliceHalf: 0,    impactFwd: 294, impactLat: 0 },
        { fi: 14, phase: 'RECOVERY', beat: 0, striker: 'BEEHIVE_MACE_R', dispFwd: 106, gripFwd: 49,  gripLat: 12,  tipFwd: 174, tipLat: 32,  airH: 123, tipWorldY: 1.59, clawFwd: 33,  clawLat: -36, clawAirH: 111, clawWorldY: 1.06, chestFwd: 56, sliceCenter: 0,     sliceHalf: 0,    impactFwd: 294, impactLat: 0 },
        { fi: 15, phase: 'RECOVERY', beat: 0, striker: 'BEEHIVE_MACE_R', dispFwd: 100, gripFwd: 29,  gripLat: 16,  tipFwd: 141, tipLat: 42,  airH: 140, tipWorldY: 1.84, clawFwd: 38,  clawLat: -34, clawAirH: 109, clawWorldY: 1.06, chestFwd: 49, sliceCenter: 0,     sliceHalf: 0,    impactFwd: 294, impactLat: 0 },
      ],
      keyFrames: {
        0:  { gripFwd: 29,  gripLat: 16,  tipFwd: 141, tipLat: 42,  airH: 140 },
        3:  { gripFwd: -99, gripLat: 42,  tipFwd: -12, tipLat: 88,  airH: 75 },
        4:  { gripFwd: 20,  gripLat: 36,  tipFwd: 139, tipLat: 72,  airH: 50 },
        5:  { gripFwd: 103, gripLat: 2,   tipFwd: 232, tipLat: -3,  airH: 45 },
        6:  { gripFwd: 101, gripLat: -16, tipFwd: 210, tipLat: -40, airH: 55 },
        7:  { gripFwd: 59,  gripLat: 10,  tipFwd: 90,  tipLat: -44, airH: 152 },
        8:  { gripFwd: -20, gripLat: 26,  tipFwd: 135, tipLat: -2,  airH: 93 },
        9:  { gripFwd: -39, gripLat: 30,  tipFwd: 114, tipLat: 20,  airH: 84 },
        10: { gripFwd: 27,  gripLat: 36,  tipFwd: 145, tipLat: 74,  airH: 48 },
        11: { gripFwd: 111, gripLat: -4,  tipFwd: 237, tipLat: -10, airH: 45 },
        12: { gripFwd: 100, gripLat: -20, tipFwd: 203, tipLat: -44, airH: 51 },
        15: { gripFwd: 29,  gripLat: 16,  tipFwd: 141, tipLat: 42,  airH: 140 },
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
 * Build an explicit 9-event attack timeline (Diablo II discrete frame events).
 * Guarantees every attack has explicit, non-arbitrary warning, lock, release, active, contact, impact, and recovery frames.
 */
export function buildCanonicalEventTimeline(profileOrSpec = null, totalFrames = 16) {
  const explicit = profileOrSpec?.eventFrames;
  if (explicit) {
    return {
      totalFrames: profileOrSpec?.timeline?.totalFrames ?? totalFrames,
      WARNING_START: explicit.WARNING_START ?? 0,
      TARGET_LOCK: explicit.TARGET_LOCK ?? 4,
      RELEASE: explicit.RELEASE ?? 5,
      ACTIVE_START: explicit.ACTIVE_START ?? 6,
      CONTACT: explicit.CONTACT ?? 7,
      IMPACT: explicit.IMPACT ?? 7,
      ACTIVE_END: explicit.ACTIVE_END ?? 9,
      RECOVERY_START: explicit.RECOVERY_START ?? 10,
      RECOVERY_END: explicit.RECOVERY_END ?? (totalFrames - 1),
    };
  }
  const tl = profileOrSpec?.timeline;
  if (tl) {
    const activeStart = tl.activeStart ?? 6;
    const activeEnd = tl.activeEnd ?? 11;
    const lockFrame = tl.lockFrame ?? Math.max(1, activeStart - 1);
    return {
      totalFrames: tl.totalFrames ?? totalFrames,
      WARNING_START: 0,
      TARGET_LOCK: lockFrame,
      RELEASE: Math.max(lockFrame, activeStart - 1),
      ACTIVE_START: activeStart,
      CONTACT: tl.peakContact ?? activeStart,
      IMPACT: tl.impactFrame ?? tl.peakContact ?? activeStart,
      ACTIVE_END: activeEnd,
      RECOVERY_START: Math.min(totalFrames - 1, activeEnd + 1),
      RECOVERY_END: tl.residueEnd ?? (totalFrames - 1),
    };
  }
  // Derive from boss_attack_catalog timing specs (lock/fire/dur in ticks) if no calibrated profile exists
  const dur = Math.max(16, profileOrSpec?.dur || 56);
  const lockTick = profileOrSpec?.lock ?? Math.round(dur * 0.28);
  const fireTick = profileOrSpec?.fire ?? Math.round(dur * 0.38);
  const activeStart = Math.max(2, Math.min(totalFrames - 4, Math.round((fireTick / dur) * totalFrames)));
  const lockFrame = Math.max(1, Math.min(activeStart - 1, Math.round((lockTick / dur) * totalFrames)));
  const activeSpan = profileOrSpec?.ohk ? 4 : Math.max(3, Math.round(totalFrames * 0.25));
  const activeEnd = Math.min(totalFrames - 3, activeStart + activeSpan);
  return {
    totalFrames,
    WARNING_START: 0,
    TARGET_LOCK: lockFrame,
    RELEASE: Math.max(lockFrame, activeStart - 1),
    ACTIVE_START: activeStart,
    CONTACT: Math.min(activeEnd, activeStart + 1),
    IMPACT: Math.min(activeEnd, activeStart + 1),
    ACTIVE_END: activeEnd,
    RECOVERY_START: Math.min(totalFrames - 1, activeEnd + 1),
    RECOVERY_END: totalFrames - 1,
  };
}

/**
 * Evaluate Unreal-style Animation Notify State windows (`onBegin`, `onTick`, `onEnd`)
 * and discrete event triggers for a given simulation frame.
 * Enforces: ZERO active collision during Windup or Recovery.
 */
export function evaluateAttackNotifyState(eventTimeline, frameIdx, prevFrameIdx = null) {
  const tl = eventTimeline?.ACTIVE_START !== undefined
    ? eventTimeline
    : buildCanonicalEventTimeline(eventTimeline);
  const fi = Math.max(0, Math.min(tl.totalFrames - 1, Math.round(Number(frameIdx) || 0)));
  const prev = prevFrameIdx === null || prevFrameIdx === undefined ? null : Math.round(Number(prevFrameIdx));

  const inWindup = fi >= tl.WARNING_START && fi < tl.ACTIVE_START;
  const prevInWindup = prev !== null && prev >= tl.WARNING_START && prev < tl.ACTIVE_START;

  const inActive = fi >= tl.ACTIVE_START && fi <= tl.ACTIVE_END;
  const prevInActive = prev !== null && prev >= tl.ACTIVE_START && prev <= tl.ACTIVE_END;

  const inRecovery = fi >= tl.RECOVERY_START && fi <= tl.RECOVERY_END;
  const prevInRecovery = prev !== null && prev >= tl.RECOVERY_START && prev <= tl.RECOVERY_END;

  const makeWindow = (active, wasActive) => ({
    active,
    onBegin: active && !wasActive,
    onTick: active,
    onEnd: !active && wasActive,
  });

  const triggeredEvents = [];
  const crossed = (evFrame) => (prev === null ? fi === evFrame : (prev < evFrame && fi >= evFrame));
  if (crossed(tl.WARNING_START)) triggeredEvents.push(ATTACK_EVENT_STAGES.WARNING_START);
  if (crossed(tl.TARGET_LOCK)) triggeredEvents.push(ATTACK_EVENT_STAGES.TARGET_LOCK);
  if (crossed(tl.RELEASE)) triggeredEvents.push(ATTACK_EVENT_STAGES.RELEASE);
  if (crossed(tl.ACTIVE_START)) triggeredEvents.push(ATTACK_EVENT_STAGES.ACTIVE_START);
  if (crossed(tl.CONTACT)) triggeredEvents.push(ATTACK_EVENT_STAGES.CONTACT);
  if (crossed(tl.IMPACT)) triggeredEvents.push(ATTACK_EVENT_STAGES.IMPACT);
  if (crossed(tl.ACTIVE_END)) triggeredEvents.push(ATTACK_EVENT_STAGES.ACTIVE_END);
  if (crossed(tl.RECOVERY_START)) triggeredEvents.push(ATTACK_EVENT_STAGES.RECOVERY_START);
  if (crossed(tl.RECOVERY_END)) triggeredEvents.push(ATTACK_EVENT_STAGES.RECOVERY_END);

  return {
    frameIdx: fi,
    phase: inActive ? 'ACTIVE' : (inRecovery ? 'RECOVERY' : 'WINDUP'),
    targetLocked: fi >= tl.TARGET_LOCK,
    released: fi >= tl.RELEASE,
    canDealDamage: inActive,
    showTelegraph: !inRecovery,
    windows: {
      WINDUP_WARNING: makeWindow(inWindup, prevInWindup),
      ACTIVE_SWEPT_CONTACT: makeWindow(inActive, prevInActive),
      RECOVERY_CLEAR: makeWindow(inRecovery, prevInRecovery),
    },
    triggeredEvents,
  };
}

/**
 * Compute true continuous swept melee weapon hitboxes between `t-1` and `t`:
 * - HAMMER: Head-only swept capsule `Capsule(P_{t-1}, P_t, r_head)` (shaft & decorative glow explicitly non-damaging).
 * - SWORD: Multi-station swept blade across Hilt, Mid, Tip (`Capsule(B_{i,t-1}, B_{i,t}, r_blade)`) + live blade edge `Capsule(Hilt_t, Tip_t, r_blade)`.
 * - CLAW / SPEAR / BODY_LUNGE: Swept tip / body capsule `Capsule(P_{t-1}, P_t, r)`.
 */
export function computeSweptWeaponHitboxes(prevTransform, currTransform, weaponSpec = {}) {
  if (!currTransform) return { archetype: 'HAMMER', segments: [], nonDamagingParts: [] };
  const archetype = weaponSpec.archetype || MELEE_WEAPON_ARCHETYPES.HAMMER;
  const prev = prevTransform || currTransform;

  if (archetype === MELEE_WEAPON_ARCHETYPES.SWORD) {
    const rBlade = Math.max(4, weaponSpec.bladeRadiusPx ?? 14);
    const pHilt = prev.hilt || prev.grip || prev.tip;
    const pTip = prev.tip || pHilt;
    const cHilt = currTransform.hilt || currTransform.grip || currTransform.tip;
    const cTip = currTransform.tip || cHilt;
    const pMid = { x: (pHilt.x + pTip.x) * 0.5, y: (pHilt.y + pTip.y) * 0.5 };
    const cMid = { x: (cHilt.x + cTip.x) * 0.5, y: (cHilt.y + cTip.y) * 0.5 };

    const segments = [
      { station: 'LIVE_BLADE', x: cHilt.x, y: cHilt.y, x2: cTip.x, y2: cTip.y, radius: rBlade },
      { station: 'SWEPT_HILT', x: pHilt.x, y: pHilt.y, x2: cHilt.x, y2: cHilt.y, radius: rBlade * 0.85 },
      { station: 'SWEPT_MID',  x: pMid.x,  y: pMid.y,  x2: cMid.x,  y2: cMid.y,  radius: rBlade },
      { station: 'SWEPT_TIP',  x: pTip.x,  y: pTip.y,  x2: cTip.x,  y2: cTip.y,  radius: rBlade },
    ];
    return {
      archetype,
      layer: COMBAT_COLLISION_LAYERS.HITBOX,
      segments,
      elevationZ: currTransform.elevationZ ?? weaponSpec.strikeElevationZ ?? 42,
      strikeThicknessZ: weaponSpec.strikeThicknessZ ?? 34,
      nonDamagingParts: ['DECORATIVE_GLOW', 'SCABBARD', 'GUARD_TASSEL'],
    };
  }

  if (archetype === MELEE_WEAPON_ARCHETYPES.HAMMER) {
    const rHead = Math.max(8, weaponSpec.headRadiusPx ?? 32);
    const pHead = prev.head || prev.tip;
    const cHead = currTransform.head || currTransform.tip;
    const segments = [
      { station: 'HAMMER_HEAD_SWEEP', x: pHead.x, y: pHead.y, x2: cHead.x, y2: cHead.y, radius: rHead },
    ];
    return {
      archetype,
      layer: COMBAT_COLLISION_LAYERS.HITBOX,
      segments,
      elevationZ: currTransform.elevationZ ?? weaponSpec.strikeElevationZ ?? 52,
      strikeThicknessZ: weaponSpec.strikeThicknessZ ?? 44,
      shaftNonDamaging: true,
      glowNonDamaging: true,
      nonDamagingParts: ['HAMMER_SHAFT', 'DECORATIVE_GLOW', 'GRIP_HANDLE'],
    };
  }

  const rStrike = Math.max(6, weaponSpec.radiusPx ?? (archetype === MELEE_WEAPON_ARCHETYPES.CLAW ? 24 : 26));
  const pPt = prev.tip || prev.head || prev.center || { x: 0, y: 0 };
  const cPt = currTransform.tip || currTransform.head || currTransform.center || pPt;
  return {
    archetype,
    layer: COMBAT_COLLISION_LAYERS.HITBOX,
    segments: [
      { station: `${archetype}_SWEEP`, x: pPt.x, y: pPt.y, x2: cPt.x, y2: cPt.y, radius: rStrike },
    ],
    elevationZ: currTransform.elevationZ ?? weaponSpec.strikeElevationZ ?? 48,
    strikeThicknessZ: weaponSpec.strikeThicknessZ ?? 40,
    nonDamagingParts: ['DECORATIVE_GLOW'],
  };
}

/**
 * Derive a physically grounded Future-Danger Telegraph strictly from the union of future active swept hitboxes:
 *   TELEGRAPH = Union(Future Active Swept Hitboxes) + fairnessMarginPx
 * Never inflates telegraphs to conceal short weapon reach.
 */
export function buildFutureDangerTelegraphFromSweptTrace(sweptFrames = [], fairnessMarginPx = 6) {
  const margin = Math.max(0, Number(fairnessMarginPx) || 0);
  const capsules = [];
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (let i = 0; i < sweptFrames.length; i++) {
    const frame = sweptFrames[i];
    const segs = frame?.segments || [];
    for (let j = 0; j < segs.length; j++) {
      const s = segs[j];
      const r = (s.radius || 12) + margin;
      capsules.push({
        kind: 'capsule',
        x: s.x,
        y: s.y,
        x2: s.x2,
        y2: s.y2,
        radius: r,
        station: s.station,
        frameIdx: frame.frameIdx,
      });
      minX = Math.min(minX, s.x - r, s.x2 - r);
      minY = Math.min(minY, s.y - r, s.y2 - r);
      maxX = Math.max(maxX, s.x + r, s.x2 + r);
      maxY = Math.max(maxY, s.y + r, s.y2 + r);
    }
  }

  return {
    layer: COMBAT_COLLISION_LAYERS.TELEGRAPH,
    fairnessMarginPx: margin,
    kind: 'swept_multi_capsule',
    segments: capsules,
    bounds: capsules.length > 0
      ? { minX, minY, maxX, maxY, width: maxX - minX, height: maxY - minY }
      : { minX: 0, minY: 0, maxX: 0, maxY: 0, width: 0, height: 0 },
  };
}

export function distPointToSeg2D(px, py, ax, ay, bx, by) {
  const vx = bx - ax;
  const vy = by - ay;
  const lenSq = vx * vx + vy * vy;
  const t = lenSq > 1e-8 ? Math.max(0, Math.min(1, ((px - ax) * vx + (py - ay) * vy) / lenSq)) : 0;
  const cx = ax + vx * t;
  const cy = ay + vy * t;
  return Math.hypot(px - cx, py - cy);
}

/**
 * Authoritative 2.5D Depth Contact Evaluator:
 * Distinguishes elevated weapon world height (`weaponElevationZ`), ground projection,
 * player hurtbox height (`0..playerHeightZ`), inner bullet-hell hurtbox, and outer graze region.
 * Overhead weapons (`elevationZ > playerHeightZ`) NEVER damage grounded players even when floor projections overlap!
 */
export function evaluateWorld25DWeaponContact({
  weaponCapsules = [],
  weaponElevationZ = 42,
  weaponStrikeThicknessZ = 34,
  playerX = 0,
  playerY = 0,
  playerBaseZ = 0,             // Supports grounded (0) and airborne/flying (>0) hurt volumes
  playerHurtboxRadius = 12.75, // Sev 15 * 0.85 bullet-hell inner core
  playerGrazeRadius = 22.2,    // Sev 15 * 1.48 graze shell
  playerHeightZ = 92,          // Standing hurtbox height above playerBaseZ (Sev 0..92px)
}) {
  const targetZMin = Math.max(0, Number(playerBaseZ) || 0);
  const targetZMax = targetZMin + Math.max(1, Number(playerHeightZ) || 92);
  const weaponBottomZ = weaponElevationZ - weaponStrikeThicknessZ * 0.5;
  const weaponTopZ = weaponElevationZ + weaponStrikeThicknessZ * 0.5;
  const zOverlap = weaponBottomZ <= targetZMax && weaponTopZ >= targetZMin;

  let minCenterDist = Infinity;
  let minEdgeDist = Infinity;
  let hitStation = null;

  for (let i = 0; i < weaponCapsules.length; i++) {
    const seg = weaponCapsules[i];
    const d = distPointToSeg2D(playerX, playerY, seg.x, seg.y, seg.x2 ?? seg.x, seg.y2 ?? seg.y);
    const edgeD = d - (seg.radius || 0);
    if (edgeD < minEdgeDist) {
      minEdgeDist = edgeD;
      minCenterDist = d;
      hitStation = seg.station || 'SEGMENT';
    }
  }

  if (!zOverlap) {
    const isOverhead = weaponBottomZ > targetZMax;
    const isBelowBody = weaponTopZ < targetZMin;
    const gap = isOverhead ? (weaponBottomZ - targetZMax) : (isBelowBody ? (targetZMin - weaponTopZ) : 0);
    return {
      hit: false,
      grazed: false,
      rejectionReason: isOverhead ? 'OVERHEAD_CLEARANCE' : (isBelowBody ? 'BELOW_BODY_CLEARANCE' : 'UNDERGROUND_CLEARANCE'),
      horizontalDistPx: Number.isFinite(minEdgeDist) ? Number(Math.max(0, minEdgeDist).toFixed(2)) : Infinity,
      elevationGapZ: Number(Math.max(0, gap).toFixed(2)),
      weaponBottomZ,
      weaponTopZ,
      targetZMin,
      targetZMax,
      playerHeightZ,
      hitStation: null,
    };
  }

  const hit = minEdgeDist <= playerHurtboxRadius;
  return {
    hit,
    grazed: false,
    rejectionReason: hit ? null : 'OUT_OF_REACH',
    horizontalDistPx: Number.isFinite(minEdgeDist) ? Number(Math.max(0, minEdgeDist).toFixed(2)) : Infinity,
    elevationGapZ: 0,
    weaponBottomZ,
    weaponTopZ,
    targetZMin,
    targetZMax,
    playerHeightZ,
    hitStation: hit ? hitStation : null,
    minCenterDistPx: Number.isFinite(minCenterDist) ? Number(minCenterDist.toFixed(2)) : Infinity,
  };
}

/**
 * Audit visual weapon reach against approved mechanic reach without silently inflating hitboxes.
 * Returns ALIGNED | FLAG_ANIMATION_SHORT_OF_MECHANIC | FLAG_ANIMATION_EXCEEDS_MECHANIC.
 */
export function reconcileAnimationVsMechanicReach({
  bossId,
  attackId,
  visibleMaxReachPx,
  approvedMechanicReachPx,
  tolerancePx = 22,
}) {
  const vis = Number(visibleMaxReachPx) || 0;
  const mech = Number(approvedMechanicReachPx) || 0;
  const deltaPx = vis - mech;
  if (Math.abs(deltaPx) <= tolerancePx) {
    return {
      bossId,
      attackId,
      status: 'ALIGNED',
      visibleMaxReachPx: Math.round(vis),
      approvedMechanicReachPx: Math.round(mech),
      deltaPx: Math.round(deltaPx),
      action: 'NONE',
    };
  }
  if (deltaPx < -tolerancePx) {
    return {
      bossId,
      attackId,
      status: 'FLAG_ANIMATION_SHORT_OF_MECHANIC',
      visibleMaxReachPx: Math.round(vis),
      approvedMechanicReachPx: Math.round(mech),
      deltaPx: Math.round(deltaPx),
      action: 'ADD_FORWARD_STEP_OR_AUTHOR_SHOCKWAVE_OR_SHORTEN_MECHANIC_NEVER_INFLATE_INVISIBLE_HITBOX',
    };
  }
  return {
    bossId,
    attackId,
    status: 'FLAG_ANIMATION_EXCEEDS_MECHANIC',
    visibleMaxReachPx: Math.round(vis),
    approvedMechanicReachPx: Math.round(mech),
    deltaPx: Math.round(deltaPx),
    action: 'TIGHTEN_VISUAL_WEAPON_REACH_OR_EXTEND_TELEGRAPH_TO_MATCH_STEEL',
  };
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
  let honeybearA01Frame = null;
  let wobbleA01Frame = null;
  let roninA01Frame = null;
  if (bossId === 'ronin' && attackId === 'A01' && Array.isArray(profile?.frames16)) {
    const idxClamped = Math.max(0, Math.min(15, Math.round(fi)));
    roninA01Frame = profile.frames16[idxClamped];
    dispFwd = (roninA01Frame?.dispFwd ?? 0) * s;
  } else if (bossId === 'honeybear' && attackId === 'A01' && Array.isArray(profile?.frames16)) {
    const idxClamped = Math.max(0, Math.min(15, Math.round(fi)));
    honeybearA01Frame = profile.frames16[idxClamped];
    dispFwd = (honeybearA01Frame?.dispFwd ?? 0) * s;
  } else if (bossId === 'wobble' && attackId === 'A01' && Array.isArray(profile?.frames16)) {
    const idxClamped = Math.max(0, Math.min(15, Math.round(fi)));
    wobbleA01Frame = profile.frames16[idxClamped];
    dispFwd = (wobbleA01Frame?.dispFwd ?? 0) * s;
  } else if (bossId === 'wobble' && attackId === 'A03') {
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
  } else if (roninA01Frame) {
    const prevIdx = Math.max(0, Math.min(15, Math.round(fi) - 1));
    const prevF = profile.frames16[prevIdx];
    const prevDisp = (prevF?.dispFwd ?? 0) * s;
    const prevAx = originX + dir.ux * prevDisp;
    const prevAy = originY + dir.uy * prevDisp;
    weaponGrip = transformLocalToArena(anchorX, anchorY, aimAngle, roninA01Frame.hiltFwd * s, roninA01Frame.hiltLat * s);
    weaponTip = transformLocalToArena(anchorX, anchorY, aimAngle, roninA01Frame.tipFwd * s, roninA01Frame.tipLat * s);
    prevWeaponTip = transformLocalToArena(prevAx, prevAy, aimAngle, prevF.tipFwd * s, prevF.tipLat * s);
  } else if (wobbleA01Frame) {
    const prevIdx = Math.max(0, Math.min(15, Math.round(fi) - 1));
    const prevF = profile.frames16[prevIdx];
    const prevDisp = (prevF?.dispFwd ?? 0) * s;
    const prevAx = originX + dir.ux * prevDisp;
    const prevAy = originY + dir.uy * prevDisp;
    weaponGrip = transformLocalToArena(anchorX, anchorY, aimAngle, wobbleA01Frame.gripFwd * s, wobbleA01Frame.gripLat * s);
    weaponTip = transformLocalToArena(anchorX, anchorY, aimAngle, wobbleA01Frame.tipFwd * s, wobbleA01Frame.tipLat * s);
    prevWeaponTip = transformLocalToArena(prevAx, prevAy, aimAngle, prevF.tipFwd * s, prevF.tipLat * s);
  } else if (honeybearA01Frame) {
    const isClawBeat = honeybearA01Frame.striker === 'BEAR_CLAW_L';
    const actFwd = isClawBeat ? honeybearA01Frame.clawFwd : honeybearA01Frame.tipFwd;
    const actLat = isClawBeat ? honeybearA01Frame.clawLat : honeybearA01Frame.tipLat;
    const prevIdx = Math.max(0, Math.min(15, Math.round(fi) - 1));
    const prevF = profile.frames16[prevIdx];
    const prevDisp = (prevF?.dispFwd ?? 0) * s;
    const prevAx = originX + dir.ux * prevDisp;
    const prevAy = originY + dir.uy * prevDisp;
    const prevClaw = prevF?.striker === 'BEAR_CLAW_L';
    weaponGrip = transformLocalToArena(anchorX, anchorY, aimAngle, honeybearA01Frame.gripFwd * s, honeybearA01Frame.gripLat * s);
    weaponTip = transformLocalToArena(anchorX, anchorY, aimAngle, actFwd * s, actLat * s);
    prevWeaponTip = transformLocalToArena(
      prevAx,
      prevAy,
      aimAngle,
      (prevClaw ? prevF.clawFwd : prevF.tipFwd) * s,
      (prevClaw ? prevF.clawLat : prevF.tipLat) * s
    );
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
  if (profile?.keyFrames && !honeybearA01Frame && !wobbleA01Frame) {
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
  let honeybearA01 = null;
  let wobbleA01 = null;
  let roninA01 = null;
  let sweptHitboxes = null;
  let futureDangerTelegraph = null;
  let elevationZ = 42 * s;
  const eventTimeline = buildCanonicalEventTimeline(profile || spec, totalFrames);
  const notifyState = evaluateAttackNotifyState(eventTimeline, fi, Math.max(0, Math.round(fi) - 1));

  if (bossId === 'ronin' && attackId === 'A01' && roninA01Frame) {
    const isRecovery = roninA01Frame.phase === 'RECOVERY';
    const bladeRadius = (profile.bladeRadiusPx ?? 14) * s;
    elevationZ = roninA01Frame.airH * s;
    const sweptFrames = [];
    for (let af = activeStart; af <= activeEnd; af++) {
      const currF = profile.frames16[af];
      const prevF = profile.frames16[Math.max(activeStart, af - 1)];
      const cAx = originX + dir.ux * (currF.dispFwd * s);
      const cAy = originY + dir.uy * (currF.dispFwd * s);
      const pAx = originX + dir.ux * (prevF.dispFwd * s);
      const pAy = originY + dir.uy * (prevF.dispFwd * s);
      const currT = {
        hilt: transformLocalToArena(cAx, cAy, aimAngle, currF.hiltFwd * s, currF.hiltLat * s),
        tip: transformLocalToArena(cAx, cAy, aimAngle, currF.tipFwd * s, currF.tipLat * s),
        elevationZ: currF.airH * s,
      };
      const prevT = {
        hilt: transformLocalToArena(pAx, pAy, aimAngle, prevF.hiltFwd * s, prevF.hiltLat * s),
        tip: transformLocalToArena(pAx, pAy, aimAngle, prevF.tipFwd * s, prevF.tipLat * s),
        elevationZ: prevF.airH * s,
      };
      const swept = computeSweptWeaponHitboxes(prevT, currT, {
        archetype: MELEE_WEAPON_ARCHETYPES.SWORD,
        bladeRadiusPx: bladeRadius,
        strikeElevationZ: currF.airH * s,
        strikeThicknessZ: (profile.strikeThicknessZ ?? 34) * s,
      });
      sweptFrames.push({ frameIdx: af, ...swept });
      if (Math.round(fi) === af && isActive) {
        sweptHitboxes = swept;
      }
    }
    futureDangerTelegraph = buildFutureDangerTelegraphFromSweptTrace(sweptFrames, 6 * s);
    const defaultSevHurt = resolveEntity25DSpatialBody({ kind: 'sev', scale: s }).hurtVolume;
    const floorWarningProjection = projectFutureDangerFloorTelegraph(sweptFrames, defaultSevHurt, 6 * s);

    // Unified lowered waist/torso-plane floor warning projection anchored directly to Ronin's live body/lunge (ZERO dead gap!)
    const fPeak = profile.frames16[8];
    const corridorStartFwd = isActive ? Math.max(0, dispFwd) : 0;
    const maxBladeFwd = Math.max(corridorStartFwd + 40 * s, (fPeak.dispFwd + fPeak.tipFwd) * s);
    const corridorOrigin = transformLocalToArena(originX, originY, aimAngle, corridorStartFwd, 0);
    const corridorLen = Math.max(40 * s, maxBladeFwd - corridorStartFwd);
    const corridorHalfW = bladeRadius + 6 * s;

    if (!isRecovery) {
      telegraphShapes.push({
        kind: 'obb',
        type: 'obb',
        x0: corridorOrigin.x,
        y0: corridorOrigin.y,
        ang: aimAngle,
        len: corridorLen,
        halfW: corridorHalfW,
        progress: wProg,
        active: isActive,
        elevationZ: (profile.strikeElevationZ ?? 42) * s,
        strikeThicknessZ: (profile.strikeThicknessZ ?? 34) * s,
        isWarningProjection: true,
        isPhysicalHitbox: false,
        targetSocket: BODY_TARGET_SOCKETS.TORSO,
        resolution: ATTACK_RESOLUTION.SWEPT_MELEE,
        tag: attackId,
      });
    }

    if (isActive && sweptHitboxes) {
      const liveBlade = sweptHitboxes.segments[0];
      const midPt = { x: (liveBlade.x + liveBlade.x2) * 0.5, y: (liveBlade.y + liveBlade.y2) * 0.5 };
      impactPoints.push(midPt);
      collisionShapes.push({
        kind: 'swept_multi_capsule',
        type: 'swept_multi_capsule',
        segments: sweptHitboxes.segments,
        elevationZ: sweptHitboxes.elevationZ,
        strikeThicknessZ: sweptHitboxes.strikeThicknessZ,
        resolution: ATTACK_RESOLUTION.SWEPT_MELEE,
        targetSocket: BODY_TARGET_SOCKETS.TORSO,
        contactSource: 'KATANA_BLADE',
        isPhysicalHitbox: true,
        active: true,
        tag: attackId,
      });
    }

    roninA01 = {
      frameIdx: roninA01Frame.fi,
      phase: roninA01Frame.phase,
      resolution: ATTACK_RESOLUTION.SWEPT_MELEE,
      targetSocket: BODY_TARGET_SOCKETS.TORSO,
      contactSource: 'KATANA_BLADE',
      bossRoot: { x: anchorX, y: anchorY, z: 0, dispFwd },
      swordGrip: { ...weaponGrip, z: elevationZ },
      bladeRoot: { ...weaponGrip, z: elevationZ },
      bladeHilt: weaponGrip,
      bladeTip: { ...weaponTip, z: elevationZ },
      bladeElevationZ: elevationZ,
      strikeThicknessZ: (profile.strikeThicknessZ ?? 34) * s,
      strikePlaneOffsetY: (profile.strikeElevationZ ?? 42) * s,
      sweptHitboxes,
      futureDangerTelegraph,
      floorWarningProjection,
      corridor: { origin: corridorOrigin, len: corridorLen, halfW: corridorHalfW, ang: aimAngle, isWarningProjection: true, followCaster: true, casterRoot: { x: anchorX, y: anchorY } },
    };
  } else if (bossId === 'wobble' && attackId === 'A01' && wobbleA01Frame) {
    const isRecovery = wobbleA01Frame.phase === 'RECOVERY';
    const isWindup = wobbleA01Frame.phase === 'WINDUP';
    const secSpec = profile.sweptSectorSpec;
    const pivotPt = transformLocalToArena(originX, originY, aimAngle, secSpec.pivotFwd * s, 0);
    const sweptSector = {
      kind: 'sector',
      type: 'sector',
      cx: pivotPt.x,
      cy: pivotPt.y,
      rInner: secSpec.rInner * s,
      rOuter: secSpec.rOuter * s,
      angCenter: aimAngle + secSpec.angOffset,
      halfSpan: secSpec.halfSpan,
      sweepDir: secSpec.sweepDir,
      progress: wProg,
      active: isActive,
      tag: attackId,
    };

    const tipGround = transformLocalToArena(anchorX, anchorY, aimAngle, wobbleA01Frame.tipFwd * s, wobbleA01Frame.tipLat * s);
    const tipAirH = wobbleA01Frame.airH * s;
    const malletWorld = (liveSockets && Number.isFinite(liveSockets.tipX) && Number.isFinite(liveSockets.tipY))
      ? { x: liveSockets.tipX, y: liveSockets.tipY, airH: Math.max(0, tipGround.y - liveSockets.tipY), worldY: wobbleA01Frame.tipWorldY }
      : { x: tipGround.x, y: tipGround.y - tipAirH, airH: tipAirH, worldY: wobbleA01Frame.tipWorldY };

    // Windup (F00-F05): Curved swept hammer cleave sector (ZERO static box, ZERO collision)
    // Active (F06-F09): Dimmed curved guide + moving swept mallet-head capsule sweeping R->L inside the sector
    // Recovery (F10-F15): ZERO telegraphShapes, ZERO collisionShapes, ZERO impactPoints!
    if (!isRecovery) {
      telegraphShapes.push({ ...sweptSector, active: isActive });
    }

    const activeTrailPts = [];
    let activeSlice = null;
    if (isActive && wobbleA01Frame.sliceHalf > 0) {
      activeSlice = {
        kind: 'sector',
        type: 'sector',
        cx: sweptSector.cx,
        cy: sweptSector.cy,
        rInner: sweptSector.rInner,
        rOuter: sweptSector.rOuter,
        angCenter: aimAngle + wobbleA01Frame.sliceCenter,
        halfSpan: wobbleA01Frame.sliceHalf,
        sweepDir: sweptSector.sweepDir,
        active: true,
        worldY: wobbleA01Frame.tipWorldY,
        halfHeightWorldY: 0.44,
        tag: attackId,
      };
      const midR = (sweptSector.rInner + sweptSector.rOuter) * 0.62;
      const impPt = {
        x: sweptSector.cx + Math.cos(activeSlice.angCenter) * midR,
        y: sweptSector.cy + Math.sin(activeSlice.angCenter) * midR,
      };
      impactPoints.push(impPt);
      collisionShapes.push(activeSlice);
      for (let tf = activeStart; tf <= Math.round(fi); tf++) {
        const tfRow = profile.frames16[tf];
        if (!tfRow) continue;
        const a = aimAngle + tfRow.sliceCenter;
        activeTrailPts.push({
          x: sweptSector.cx + Math.cos(a) * midR,
          y: sweptSector.cy + Math.sin(a) * midR,
        });
      }
    }

    const activeSpanProg = isActive
      ? Math.max(0, Math.min(1, (fi - activeStart) / Math.max(1, activeEnd - activeStart)))
      : (isWindup ? 0 : 1);

    const groundContactPt = impactPoints[0] || { x: tipGround.x, y: tipGround.y };
    const groundProjPt = {
      x: groundContactPt.x,
      y: groundContactPt.y,
      fwd: wobbleA01Frame.tipFwd * s,
      lat: wobbleA01Frame.tipLat * s,
    };

    // Compute hammer-head-only swept capsule trace (shaft & decorative glow non-damaging!)
    elevationZ = wobbleA01Frame.airH * s;
    const wobbleSweptFrames = [];
    for (let af = activeStart; af <= activeEnd; af++) {
      const cF = profile.frames16[af];
      const pF = profile.frames16[Math.max(activeStart, af - 1)];
      const cAx = originX + dir.ux * (cF.dispFwd * s);
      const cAy = originY + dir.uy * (cF.dispFwd * s);
      const pAx = originX + dir.ux * (pF.dispFwd * s);
      const pAy = originY + dir.uy * (pF.dispFwd * s);
      const cHead = transformLocalToArena(cAx, cAy, aimAngle, cF.tipFwd * s, cF.tipLat * s);
      const pHead = transformLocalToArena(pAx, pAy, aimAngle, pF.tipFwd * s, pF.tipLat * s);
      const sw = computeSweptWeaponHitboxes(
        { head: pHead, elevationZ: pF.airH * s },
        { head: cHead, elevationZ: cF.airH * s },
        { archetype: MELEE_WEAPON_ARCHETYPES.HAMMER, headRadiusPx: 34 * s, strikeElevationZ: cF.airH * s, strikeThicknessZ: 48 * s }
      );
      wobbleSweptFrames.push({ frameIdx: af, ...sw });
      if (Math.round(fi) === af && isActive) {
        sweptHitboxes = sw;
      }
    }
    futureDangerTelegraph = buildFutureDangerTelegraphFromSweptTrace(wobbleSweptFrames, 6 * s);

    wobbleA01 = {
      frameIdx: wobbleA01Frame.fi,
      phase: wobbleA01Frame.phase,
      bossRoot: { x: anchorX, y: anchorY, dispFwd },
      malletWorld,
      tipWorldY: wobbleA01Frame.tipWorldY,
      groundContact: groundContactPt,
      groundProjection: groundProjPt,
      shadowEllipse: {
        x: groundContactPt.x,
        y: groundContactPt.y,
        rx: (isActive ? 34 : 22) * s,
        ry: (isActive ? 17 : 11) * s,
        alpha: isActive ? 0.44 : (isRecovery ? 0.12 : 0.22),
      },
      sweptSector,
      activeSlice,
      sweptHitboxes,
      futureDangerTelegraph,
      sweepProgress: activeSpanProg,
      activeTrailPts,
    };
  } else if (bossId === 'honeybear' && attackId === 'A01' && honeybearA01Frame) {
    const isRecovery = honeybearA01Frame.phase === 'RECOVERY';
    const isClawBeat = honeybearA01Frame.striker === 'BEAR_CLAW_L';
    const strikerAirH = (isClawBeat ? honeybearA01Frame.clawAirH : honeybearA01Frame.airH) * s;
    const strikerWorldY = isClawBeat ? honeybearA01Frame.clawWorldY : honeybearA01Frame.tipWorldY;
    const strikerFwdLocal = (isClawBeat ? honeybearA01Frame.clawFwd : honeybearA01Frame.tipFwd) * s;
    const strikerLatLocal = (isClawBeat ? honeybearA01Frame.clawLat : honeybearA01Frame.tipLat) * s;
    const strikerGroundBase = transformLocalToArena(anchorX, anchorY, aimAngle, strikerFwdLocal, strikerLatLocal);
    const strikerWorld = (liveSockets && Number.isFinite(liveSockets.tipX) && Number.isFinite(liveSockets.tipY))
      ? { x: liveSockets.tipX, y: liveSockets.tipY, airH: Math.max(0, strikerGroundBase.y - liveSockets.tipY), worldY: strikerWorldY }
      : { x: strikerGroundBase.x, y: strikerGroundBase.y - strikerAirH, airH: strikerAirH, worldY: strikerWorldY };

    // 3 DISTINCT ADVANCING CRESCENT SWEEP SECTORS (replaces the rejected static horizontal rectangle!)
    const beatSectors = (profile.beatSectorSpecs || []).map((bs) => {
      const piv = transformLocalToArena(originX, originY, aimAngle, bs.pivotFwd * s, 0);
      const state = isRecovery
        ? 'CLEARED'
        : honeybearA01Frame.beat === 0
          ? 'UPCOMING'
          : (bs.beat < honeybearA01Frame.beat ? 'COMPLETED' : (bs.beat === honeybearA01Frame.beat ? 'ACTIVE' : 'UPCOMING'));
      return {
        kind: 'sector',
        type: 'sector',
        beat: bs.beat,
        striker: bs.striker,
        cx: piv.x,
        cy: piv.y,
        rInner: bs.rInner * s,
        rOuter: bs.rOuter * s,
        angCenter: aimAngle + bs.angOffset,
        halfSpan: bs.halfSpan,
        sweepDir: bs.sweepDir,
        state,
        progress: wProg,
        active: state === 'ACTIVE',
        tag: attackId,
      };
    });

    const curBeatSector = beatSectors.find((bs) => bs.beat === honeybearA01Frame.beat) || beatSectors[0];
    const activeMidR = curBeatSector ? (curBeatSector.rInner + curBeatSector.rOuter) * 0.60 : 160 * s;
    const sliceAng = aimAngle + (honeybearA01Frame.sliceCenter || 0);
    const groundProj = isActive && curBeatSector
      ? {
          x: curBeatSector.cx + Math.cos(sliceAng) * activeMidR,
          y: curBeatSector.cy + Math.sin(sliceAng) * activeMidR,
        }
      : transformLocalToArena(originX, originY, aimAngle, honeybearA01Frame.impactFwd * s, honeybearA01Frame.impactLat * s);

    const shadowAlpha = isActive ? (isClawBeat ? 0.42 : 0.48) : (isRecovery ? 0.12 : 0.22);
    const shadowRx = (isActive ? (isClawBeat ? 28 : 34) : 22) * s;
    const shadowRy = shadowRx * 0.48;

    // Natural waist-height horizontal slash trail points for the CURRENT beat only (NO artificial sky-to-floor ribbon!)
    const activeBeatTrail = [];
    if (isActive && curBeatSector) {
      const bStartFi = honeybearA01Frame.beat === 1 ? 4 : (honeybearA01Frame.beat === 2 ? 7 : 10);
      for (let bf = bStartFi; bf <= Math.round(fi); bf++) {
        const row = profile.frames16[bf];
        if (!row) continue;
        const a = aimAngle + row.sliceCenter;
        const gx = curBeatSector.cx + Math.cos(a) * activeMidR;
        const gy = curBeatSector.cy + Math.sin(a) * activeMidR;
        const h = (row.striker === 'BEAR_CLAW_L' ? row.clawAirH : row.airH) * s;
        activeBeatTrail.push({ x: gx, y: gy - h * 0.55, gx, gy });
      }
    }

    const beatStepCenters = [
      { beat: 1, fwd: 184 * s, r: 36 * s, striker: 'BEEHIVE_MACE_R' },
      { beat: 2, fwd: 176 * s, r: 32 * s, striker: 'BEAR_CLAW_L' },
      { beat: 3, fwd: 274 * s, r: 36 * s, striker: 'BEEHIVE_MACE_R' },
    ];
    const stepMarkers = beatStepCenters.map((bs) => {
      const pt = transformLocalToArena(originX, originY, aimAngle, bs.fwd, 0);
      const state = isRecovery
        ? 'CLEARED'
        : honeybearA01Frame.beat === 0
          ? 'UPCOMING'
          : (bs.beat < honeybearA01Frame.beat ? 'COMPLETED' : (bs.beat === honeybearA01Frame.beat ? 'ACTIVE' : 'UPCOMING'));
      return {
        beat: bs.beat,
        striker: bs.striker,
        x: pt.x,
        y: pt.y,
        rx: bs.r,
        ry: bs.r * 0.54,
        fwd: bs.fwd,
        state,
      };
    });

    // Strict Windup -> Active -> Cleared Recovery lifecycle:
    // Windup (F00-F03): Emit all 3 distinct advancing beat crescent sectors (ZERO static rectangle, ZERO collision).
    // Active (F04-F12): Emit active + upcoming beat sectors only (past completed beats cleared) + current beat's moving swept slice.
    // Recovery (F13-F15): ZERO telegraphShapes, ZERO collisionShapes, ZERO impactPoints.
    if (!isRecovery) {
      for (const sec of beatSectors) {
        if (sec.state === 'ACTIVE' || sec.state === 'UPCOMING') {
          telegraphShapes.push(sec);
        }
      }
    }

    let activeSlice = null;
    if (isActive && curBeatSector && honeybearA01Frame.sliceHalf > 0) {
      activeSlice = {
        kind: 'sector',
        type: 'sector',
        cx: curBeatSector.cx,
        cy: curBeatSector.cy,
        rInner: curBeatSector.rInner,
        rOuter: curBeatSector.rOuter,
        angCenter: aimAngle + honeybearA01Frame.sliceCenter,
        halfSpan: honeybearA01Frame.sliceHalf,
        sweepDir: curBeatSector.sweepDir,
        active: true,
        beat: honeybearA01Frame.beat,
        striker: honeybearA01Frame.striker,
        worldY: strikerWorldY,
        halfHeightWorldY: isClawBeat ? 0.36 : 0.44,
        tag: attackId,
      };
      impactPoints.push(groundProj);
      collisionShapes.push(activeSlice);
    }

    // Compute 3-stage swept melee hitboxes (Beat 1 Beehive Mace F04-06, Beat 2 Bear Claw F07-09, Beat 3 Heavy Mace F10-12)
    elevationZ = strikerAirH;
    const hbSweptFrames = [];
    for (let af = activeStart; af <= activeEnd; af++) {
      const cF = profile.frames16[af];
      const sameBeatPrev = af > activeStart && profile.frames16[af - 1].beat === cF.beat ? af - 1 : af;
      const pF = profile.frames16[sameBeatPrev];
      const claw = cF.striker === 'BEAR_CLAW_L';
      const cAx = originX + dir.ux * (cF.dispFwd * s);
      const cAy = originY + dir.uy * (cF.dispFwd * s);
      const pAx = originX + dir.ux * (pF.dispFwd * s);
      const pAy = originY + dir.uy * (pF.dispFwd * s);
      const cPt = transformLocalToArena(cAx, cAy, aimAngle, (claw ? cF.clawFwd : cF.tipFwd) * s, (claw ? cF.clawLat : cF.tipLat) * s);
      const pPt = transformLocalToArena(pAx, pAy, aimAngle, (claw ? pF.clawFwd : pF.tipFwd) * s, (claw ? pF.clawLat : pF.tipLat) * s);
      const cElev = (claw ? cF.clawAirH : cF.airH) * s;
      const sw = computeSweptWeaponHitboxes(
        { head: pPt, tip: pPt, elevationZ: cElev },
        { head: cPt, tip: cPt, elevationZ: cElev },
        {
          archetype: claw ? MELEE_WEAPON_ARCHETYPES.CLAW : MELEE_WEAPON_ARCHETYPES.HAMMER,
          headRadiusPx: 32 * s,
          radiusPx: 26 * s,
          strikeElevationZ: cElev,
          strikeThicknessZ: (claw ? 40 : 46) * s,
        }
      );
      hbSweptFrames.push({ frameIdx: af, beat: cF.beat, striker: cF.striker, ...sw });
      if (Math.round(fi) === af && isActive) {
        sweptHitboxes = sw;
      }
    }
    futureDangerTelegraph = buildFutureDangerTelegraphFromSweptTrace(hbSweptFrames, 6 * s);

    honeybearA01 = {
      frameIdx: honeybearA01Frame.fi,
      phase: honeybearA01Frame.phase,
      beatIndex: honeybearA01Frame.beat,
      strikerType: honeybearA01Frame.striker,
      strikerWorldY,
      bossRoot: { x: anchorX, y: anchorY, dispFwd },
      strikerWorld,
      groundProjection: { x: groundProj.x, y: groundProj.y, fwd: honeybearA01Frame.impactFwd * s, lat: honeybearA01Frame.impactLat * s },
      shadowEllipse: { x: groundProj.x, y: groundProj.y, rx: shadowRx, ry: shadowRy, alpha: shadowAlpha },
      beatSectors,
      activeSlice,
      sweptHitboxes,
      futureDangerTelegraph,
      activeBeatTrail,
      stepMarkers,
    };
  } else if (cls === ATTACK_CLASSES.MELEE_SWEEP || cls === ATTACK_CLASSES.MELEE_LUNGE) {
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

  const maxComputedReach = roninA01
    ? ((profile.frames16[8].dispFwd + profile.frames16[8].tipFwd) * s)
    : wobbleA01
      ? ((profile.sweptSectorSpec.pivotFwd + profile.sweptSectorSpec.rOuter) * s)
      : honeybearA01
        ? ((profile.beatSectorSpecs[2].pivotFwd + profile.beatSectorSpecs[2].rOuter) * s)
        : cls === ATTACK_CLASSES.LEAP_SLAM
          ? ((profile?.impactFwdOffsetPx ?? 96) * s + aoeR)
          : (cls === ATTACK_CLASSES.RADIAL_AOE || cls === ATTACK_CLASSES.ORBIT_SWARM)
            ? aoeR
            : (cls === ATTACK_CLASSES.TARGETED_ZONE)
              ? ((bossId === 'wobble' && attackId === 'A06') ? (145 * s + aoeR) : (Math.min(reachPx, 220 * s) + aoeR))
              : (cls === ATTACK_CLASSES.THROW_RETRIEVE || cls === ATTACK_CLASSES.LINEAR_PROJECTILE || cls === ATTACK_CLASSES.SPREAD_FAN || cls === ATTACK_CLASSES.OHK_CORRIDOR)
                ? reachPx
                : (maxActiveFwd + dispFwd);

  const attackDescriptor = resolveAttackContractDescriptor(bossId, attackId, profile || spec, cls);

  return {
    bossId,
    attackId,
    attackClass: cls,
    canonicalClass8: mapLegacyAttackClassToHydrogen8(cls, profile || spec),
    attackDescriptor,
    resolution: attackDescriptor.resolution,
    targetSocket: attackDescriptor.targetSocket,
    contactSource: attackDescriptor.contactSource,
    timeline: tlInfo,
    eventTimeline,
    notifyState,
    isActive,
    elevationZ,
    displacement: { dx: dir.ux * dispFwd, dy: dir.uy * dispFwd, liftY, fwd: dispFwd },
    weaponGrip,
    weaponHead,
    weaponTip,
    prevWeaponTip,
    telegraphShapes,
    collisionShapes,
    sweptHitboxes,
    futureDangerTelegraph,
    floorWarningProjection: roninA01?.floorWarningProjection || (futureDangerTelegraph ? { ...futureDangerTelegraph, isWarningProjection: true, isPhysicalHitbox: false } : null),
    impactPoints,
    maxReachPx: maxComputedReach,
    kpackEnvelope: kpackEnv,
    roninA01,
    honeybearA01,
    wobbleA01,
  };
}

/**
 * Authoritative 2.5D player body contact volumes for BOTH Happi (internal id sev) and SevF (internal id sevf).
 * Evaluates BOTH arena XY footprint AND world-space weapon height overlap so sky-high swings
 * cannot falsely hit ground-level players, while waist/torso sweeps intersect honestly.
 */
export const PLAYER_25D_BODIES = Object.freeze({
  sev:  { id: 'sev',  label: 'Happi (Male)', radiusPx: 14, minWorldY: 0.0, maxWorldY: 1.48 },
  sevf: { id: 'sevf', label: 'SevF (Female)', radiusPx: 13, minWorldY: 0.0, maxWorldY: 1.42 },
});

export function evaluatePlayer25DContact({
  playerKind = 'sev',
  playerX,
  playerY,
  collisionShapes = [],
  scale = 1.0,
}) {
  const body = PLAYER_25D_BODIES[playerKind] || PLAYER_25D_BODIES.sev;
  const r = body.radiusPx * (scale || 1.0);
  for (const sh of collisionShapes) {
    if (!sh) continue;
    // 1. Check 2.5D vertical body height overlap when worldY is specified
    if (Number.isFinite(sh.worldY)) {
      const hh = Number.isFinite(sh.halfHeightWorldY) ? sh.halfHeightWorldY : 0.42;
      const wMin = sh.worldY - hh;
      const wMax = sh.worldY + hh;
      if (wMax < body.minWorldY || wMin > body.maxWorldY) continue;
    }
    // 2. Check XY circle-vs-shape contact (inflated by player collision radius)
    const inflated = sh.kind === 'capsule'
      ? { ...sh, r: (sh.r ?? 0) + r }
      : sh.kind === 'sector'
        ? { ...sh, rInner: Math.max(0, (sh.rInner ?? 0) - r), rOuter: (sh.rOuter ?? 0) + r }
        : sh.kind === 'circle'
          ? { ...sh, r: (sh.r ?? 0) + r }
          : sh.kind === 'ellipse'
            ? { ...sh, rx: (sh.rx ?? 0) + r, ry: (sh.ry ?? 0) + r }
            : sh;
    if (isPointInsideSpatialShape(playerX, playerY, inflated)) {
      return { hit: true, playerKind: body.id, shape: sh };
    }
  }
  return { hit: false, playerKind: body.id, shape: null };
}

/**
 * Authoritative forward-run displacement for King Wobble A01 (Royal Mallet Swipe).
 */
export function getWobbleA01RunDisplacement(frameIdx, scale = 1.0) {
  const frames = CALIBRATED_ATTACK_PROFILES.wobble.A01.frames16;
  const idx = Math.max(0, Math.min(15, Math.round(Number(frameIdx) || 0)));
  return (frames[idx]?.dispFwd ?? 0) * (scale || 1.0);
}

/**
 * Sample all 16 frames (F00..F15) of King Wobble A01 with complete root, mallet height,
 * curved swept sector, active collision capsule, and recovery clear diagnostics.
 */
export function sampleWobbleA01AllFrames({
  originX = 500,
  originY = 340,
  aimAngle = 0,
  scale = 1.0,
} = {}) {
  const rows = [];
  for (let fi = 0; fi < 16; fi++) {
    const env = buildAuthoritativeAttackEnvelope({
      bossId: 'wobble',
      attackId: 'A01',
      originX,
      originY,
      aimAngle,
      frameIdx: fi,
      totalFrames: 16,
      scale,
    });
    rows.push({
      frame: fi,
      phase: env.wobbleA01.phase,
      beat: env.wobbleA01.phase === 'ACTIVE' ? 1 : 0,
      striker: 'ROYAL_MALLET',
      bossRoot: env.wobbleA01.bossRoot,
      malletWorld: env.wobbleA01.malletWorld,
      tipWorldY: env.wobbleA01.tipWorldY,
      groundContact: env.wobbleA01.groundContact,
      groundProjection: env.wobbleA01.groundProjection,
      shadowEllipse: env.wobbleA01.shadowEllipse,
      sweptSector: env.wobbleA01.sweptSector,
      telegraphCount: env.telegraphShapes.length,
      collisionCount: env.collisionShapes.length,
      activeCollision: env.collisionShapes[0] || null,
    });
  }
  return rows;
}

/**
 * Authoritative 3-step forward lunge displacement for Honey Bear A01 (Ursa Fury Swipes).
 * Shared identically by Creator Sandbox, Production Runtime, and Cold Review Sheet.
 */
export function getHoneyBearA01LungeDisplacement(frameIdx, scale = 1.0) {
  const frames = CALIBRATED_ATTACK_PROFILES.honeybear.A01.frames16;
  const idx = Math.max(0, Math.min(15, Math.round(Number(frameIdx) || 0)));
  return (frames[idx]?.dispFwd ?? 0) * (scale || 1.0);
}

/**
 * Sample all 16 frames (F00..F15) of Honey Bear A01 with complete root, striker,
 * 3-beat crescent sectors, ground shadow, telegraph, and active collision measurements.
 */
export function sampleHoneyBearA01AllFrames({
  originX = 500,
  originY = 340,
  aimAngle = 0,
  scale = 1.0,
} = {}) {
  const rows = [];
  for (let fi = 0; fi < 16; fi++) {
    const env = buildAuthoritativeAttackEnvelope({
      bossId: 'honeybear',
      attackId: 'A01',
      originX,
      originY,
      aimAngle,
      frameIdx: fi,
      totalFrames: 16,
      scale,
    });
    rows.push({
      frame: fi,
      phase: env.honeybearA01.phase,
      beat: env.honeybearA01.beatIndex,
      striker: env.honeybearA01.strikerType,
      strikerWorldY: env.honeybearA01.strikerWorldY,
      bossRoot: env.honeybearA01.bossRoot,
      strikerWorld: env.honeybearA01.strikerWorld,
      groundProjection: env.honeybearA01.groundProjection,
      shadowEllipse: env.honeybearA01.shadowEllipse,
      beatSectors: env.honeybearA01.beatSectors,
      activeBeatTrail: env.honeybearA01.activeBeatTrail,
      telegraphCount: env.telegraphShapes.length,
      telegraphBoundary: env.telegraphShapes[0] || null,
      collisionCount: env.collisionShapes.length,
      activeCollision: env.collisionShapes[0] || null,
      stepMarkers: env.honeybearA01.stepMarkers,
    });
  }
  return rows;
}

/**
 * Sample all 16 frames (F00..F15) of Ronin A01 (Iaijutsu Horizon Cut) with lowered waist-level blade,
 * 3-station swept capsules, future-danger telegraph, 2.5D blade elevation, and notify state transitions.
 */
export function sampleRoninA01AllFrames({
  originX = 500,
  originY = 340,
  aimAngle = 0,
  scale = 1.0,
} = {}) {
  const rows = [];
  for (let fi = 0; fi < 16; fi++) {
    const env = buildAuthoritativeAttackEnvelope({
      bossId: 'ronin',
      attackId: 'A01',
      originX,
      originY,
      aimAngle,
      frameIdx: fi,
      totalFrames: 16,
      scale,
    });
    rows.push({
      frame: fi,
      phase: env.roninA01.phase,
      bossRoot: env.roninA01.bossRoot,
      bladeHilt: env.roninA01.bladeHilt,
      bladeTip: env.roninA01.bladeTip,
      bladeElevationZ: env.roninA01.bladeElevationZ,
      strikePlaneOffsetY: env.roninA01.strikePlaneOffsetY,
      notifyState: env.notifyState,
      sweptHitboxes: env.sweptHitboxes,
      futureDangerTelegraph: env.futureDangerTelegraph,
      telegraphCount: env.telegraphShapes.length,
      collisionCount: env.collisionShapes.length,
      corridor: env.roninA01.corridor,
    });
  }
  return rows;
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
  if (kind === 'sector') {
    const dx = px - sh.cx;
    const dy = py - sh.cy;
    const dist = Math.hypot(dx, dy);
    if (dist < (sh.rInner ?? 0) || dist > (sh.rOuter ?? 0)) return false;
    const ang = Math.atan2(dy, dx);
    const dAng = Math.atan2(Math.sin(ang - sh.angCenter), Math.cos(ang - sh.angCenter));
    return Math.abs(dAng) <= (sh.halfSpan ?? 0.5);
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
  if (kind === 'swept_multi_capsule') {
    const segs = sh.segments || [];
    for (let i = 0; i < segs.length; i++) {
      const s = segs[i];
      if (isPointInsideSpatialShape(px, py, { kind: 'capsule', x0: s.x, y0: s.y, x1: s.x2 ?? s.x, y1: s.y2 ?? s.y, r: s.radius || 0 })) {
        return true;
      }
    }
    return false;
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
        } else if (cs.kind === 'sector') {
          maxCollisionReach = Math.max(maxCollisionReach, Math.hypot(cs.cx - originX, cs.cy - originY) + cs.rOuter);
        } else if (cs.kind === 'obb') {
          maxCollisionReach = Math.max(maxCollisionReach, Math.hypot(cs.x0 - originX, cs.y0 - originY) + cs.len);
        } else if (cs.kind === 'ellipse' || cs.kind === 'circle') {
          maxCollisionReach = Math.max(maxCollisionReach, Math.hypot(cs.x - originX, cs.y - originY) + (cs.rx || cs.r || 0));
        } else if (cs.kind === 'swept_multi_capsule') {
          const segs = cs.segments || [];
          for (let si = 0; si < segs.length; si++) {
            const sg = segs[si];
            maxCollisionReach = Math.max(
              maxCollisionReach,
              Math.hypot(sg.x - originX, sg.y - originY) + (sg.radius || 0),
              Math.hypot((sg.x2 ?? sg.x) - originX, (sg.y2 ?? sg.y) - originY) + (sg.radius || 0)
            );
          }
        }
      }
      for (const ip of env.impactPoints) impactPoints.push(ip);
    }
  }

  // Sample bounding grid around origin for exact area IoU
  const span = Math.max(380, Math.ceil(Math.max(maxVisualReach, maxCollisionReach) + 80));
  const step = 10;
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

// =============================================================================
// UNIVERSAL 2.5D BODY TARGET SOCKETS, HURT VOLUMES & HYBRID ATTACK RESOLUTION
// Shared 1:1 between KIZUNA.html (Production) and KIZUNA_CREATOR_SANDBOX.html
// =============================================================================

function normalizeAngleDelta(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return Math.abs(d);
}

/**
 * Derive world-space hurt volume + semantic body target sockets for ANY entity
 * (Sev, SevF, transformed Werewolf/Valkyrie, mobs, elites, bosses, summons, flying entities)
 * from body proportions, world scale, and optional real `.kpack.json` neutralSockets.
 * Never uses identical hard-coded pixel offsets or decorative sprite bounding-box centers.
 */
export function resolveEntity25DSpatialBody(entity = {}) {
  const e = entity || {};
  const rawForm = String(e.heroForm || e.form || '').toLowerCase();
  const rawBase = String(e.heroBase || e.playerKind || e.kind || e.entityType || '').toLowerCase();
  const isFlying = Boolean(e.isFlying || e.flying || rawBase === 'flying' || e.archetype === 'flying' || Number(e.flyZ || 0) > 0);
  const isBoss = Boolean(e.isBoss || rawBase === 'boss' || e.bossId);
  const isElite = Boolean(e.isElite || rawBase === 'elite');
  const isSummon = Boolean(e.isSummon || rawBase === 'summon');

  let archetypeKey = 'sev';
  if (rawForm === 'werewolf' || rawBase === 'werewolf') archetypeKey = 'werewolf';
  else if (rawForm === 'valkyrie' || rawForm === 'sunfire' || rawForm === 'ice' || rawBase === 'valkyrie') archetypeKey = 'valkyrie';
  else if (isFlying) archetypeKey = 'flying';
  else if (isBoss) archetypeKey = 'boss';
  else if (isElite) archetypeKey = 'elite';
  else if (isSummon) archetypeKey = 'summon';
  else if (rawBase === 'sevf' || rawBase === 'hero_sevf') archetypeKey = 'sevf';
  else if (rawBase === 'mob' || e.mobType || e.entityId?.startsWith?.('mob_')) archetypeKey = 'mob';
  else if (ENTITY_ARCHETYPE_PROPORTIONS[rawBase]) archetypeKey = rawBase;

  const proto = ENTITY_ARCHETYPE_PROPORTIONS[archetypeKey] || ENTITY_ARCHETYPE_PROPORTIONS.sev;
  const scale = Math.max(0.25, Number(e.scale ?? e.scaleMul ?? 1.0) || 1.0);

  // Derive socket vertical ratios from real .kpack.json neutralSockets when supplied
  // Prefer true 3D worldPos[1] heights (orthographic pitch-invariant) over screen pixel deltas
  let ratios = proto.ratios;
  const ns = e.neutralSockets?.S || e.neutralSockets?.E || e.neutralSockets;
  const clampR = (v) => Number(Math.max(0.05, Math.min(0.98, v)).toFixed(3));
  if (Array.isArray(ns?.GROUND_ANCHOR?.worldPos) && Array.isArray(ns?.CROWN_APEX?.worldPos)) {
    const gaY = Number(ns.GROUND_ANCHOR.worldPos[1]);
    const crownY = Number(ns.CROWN_APEX.worldPos[1]);
    const span = Math.max(0.25, crownY - gaY);
    const chestY = Array.isArray(ns.CHEST_CORE?.worldPos) ? Number(ns.CHEST_CORE.worldPos[1]) : (gaY + span * proto.ratios.TORSO);
    const neckY = Array.isArray(ns.NECK?.worldPos) ? Number(ns.NECK.worldPos[1]) : (gaY + span * proto.ratios.UPPER_BODY);
    const weapY = Array.isArray(ns.WEAPON_TIP_R?.worldPos) ? Number(ns.WEAPON_TIP_R.worldPos[1]) : (gaY + span * proto.ratios.WEAPON);
    const torsoR = clampR((chestY - gaY) / span);
    const upperR = clampR(Math.max(torsoR + 0.08, (neckY - gaY) / span));
    const headR = clampR(Math.max(upperR + 0.06, 0.90));
    ratios = {
      GROUND: 0.0,
      LOWER_BODY: clampR(torsoR * 0.48),
      TORSO: torsoR,
      UPPER_BODY: upperR,
      HEAD: headR,
      WEAPON: clampR((weapY - gaY) / span),
      CUSTOM_CONTACT: clampR(Number.isFinite(e.customContactRatio) ? e.customContactRatio : torsoR),
    };
  } else if (ns?.GROUND_ANCHOR?.pixel && ns?.CROWN_APEX?.pixel) {
    const gaY = Number(ns.GROUND_ANCHOR.pixel[1]);
    const crownY = Number(ns.CROWN_APEX.pixel[1]);
    const span = Math.max(20, gaY - crownY);
    const chestY = ns.CHEST_CORE?.pixel ? Number(ns.CHEST_CORE.pixel[1]) : (gaY - span * proto.ratios.TORSO);
    const neckY = ns.NECK?.pixel ? Number(ns.NECK.pixel[1]) : (gaY - span * proto.ratios.UPPER_BODY);
    const weapY = ns.WEAPON_TIP_R?.pixel ? Number(ns.WEAPON_TIP_R.pixel[1]) : (gaY - span * proto.ratios.WEAPON);
    const torsoR = clampR((gaY - chestY) / span);
    const upperR = clampR(Math.max(torsoR + 0.08, (gaY - neckY) / span));
    const headR = clampR(Math.max(upperR + 0.06, 0.90));
    ratios = {
      GROUND: 0.0,
      LOWER_BODY: clampR(torsoR * 0.48),
      TORSO: torsoR,
      UPPER_BODY: upperR,
      HEAD: headR,
      WEAPON: clampR((gaY - weapY) / span),
      CUSTOM_CONTACT: clampR(Number.isFinite(e.customContactRatio) ? e.customContactRatio : torsoR),
    };
  }

  const x = Number.isFinite(e.x) ? Number(e.x) : 0;
  const y = Number.isFinite(e.y) ? Number(e.y) : 0;
  const baseZ = Math.max(
    0,
    Number.isFinite(e.baseZ)
      ? Number(e.baseZ)
      : (Number.isFinite(e.flyZ)
          ? Number(e.flyZ)
          : (Number.isFinite(e.z)
              ? Number(e.z)
              : (Number.isFinite(e.liftY) && e.liftY > 0 ? Number(e.liftY) : proto.defaultBaseZ * scale)))
  );

  const height = Math.max(16, (Number.isFinite(e.heightPx) ? Number(e.heightPx) : proto.heightPx) * scale);
  const baseRadius = Math.max(6, (Number.isFinite(e.hurtboxRadius) ? Number(e.hurtboxRadius) : (Number.isFinite(e.radius) ? Number(e.radius) : proto.radiusPx)) * (Number.isFinite(e.hurtboxRadius) ? 1 : scale));
  const innerRadius = Number((baseRadius * proto.innerScale).toFixed(2));
  const grazeRadius = Number((baseRadius * proto.grazeScale).toFixed(2));
  // WoW principle: large bosses maintain explicit combatReach independent of visual wings/capes
  const combatReach = Number((Number.isFinite(e.combatReach) ? Number(e.combatReach) : proto.combatReachPx * scale).toFixed(2));

  const customRatio = Number.isFinite(e.customContactRatio) ? e.customContactRatio : ratios.CUSTOM_CONTACT;
  const makeSocket = (ratio) => ({
    x,
    y,
    z: Number((baseZ + height * ratio).toFixed(2)),
  });

  return {
    entityKind: archetypeKey,
    scale,
    groundAnchor: { x, y, z: Number(baseZ.toFixed(2)) },
    hurtVolume: {
      x,
      y,
      baseZ: Number(baseZ.toFixed(2)),
      zMin: Number(baseZ.toFixed(2)),
      zMax: Number((baseZ + height).toFixed(2)),
      height: Number(height.toFixed(2)),
      radius: Number(baseRadius.toFixed(2)),
      innerRadius,
      grazeRadius,
      combatReach,
    },
    targetSockets: {
      [BODY_TARGET_SOCKETS.GROUND]: makeSocket(ratios.GROUND),
      [BODY_TARGET_SOCKETS.LOWER_BODY]: makeSocket(ratios.LOWER_BODY),
      [BODY_TARGET_SOCKETS.TORSO]: makeSocket(ratios.TORSO),
      [BODY_TARGET_SOCKETS.UPPER_BODY]: makeSocket(ratios.UPPER_BODY),
      [BODY_TARGET_SOCKETS.HEAD]: makeSocket(ratios.HEAD),
      [BODY_TARGET_SOCKETS.WEAPON]: makeSocket(ratios.WEAPON),
      [BODY_TARGET_SOCKETS.CUSTOM_CONTACT]: makeSocket(customRatio),
    },
  };
}

/**
 * Authoritative hybrid attack descriptor resolver.
 * Classifies every attack into TARGETED_MELEE, SWEPT_MELEE, PROJECTILE, GROUND_AOE, or PERSISTENT_FIELD
 * with attack-specific target socket, contact source, and vertical strike band.
 */
export function resolveAttackContractDescriptor(bossId = '', attackId = '', spec = null, attackClassOverride = null) {
  const bId = String(bossId || '').toLowerCase();
  const aId = String(attackId || '').toUpperCase();
  const s = spec || {};
  const prof = getCalibratedAttackProfile(bId, aId);
  const cls = attackClassOverride || s.attackClass || prof?.attackClass || null;
  const ek = String(s.effectKind || '').toLowerCase();
  const explicitRes = s.resolution && ATTACK_RESOLUTION[s.resolution] ? s.resolution : null;

  // Explicit Ronin physical sword sweeps
  if (bId === 'ronin' && (aId === 'A01' || aId === 'A05')) {
    return {
      bossId: bId,
      attackId: aId,
      resolution: explicitRes || ATTACK_RESOLUTION.SWEPT_MELEE,
      targetSocket: BODY_TARGET_SOCKETS.TORSO,
      contactSource: 'KATANA_BLADE',
      timelineSource: 'ANIMATION_NOTIFY_WINDOW',
      telegraphSource: 'PROJECTED_FUTURE_SWEPT_CONTACT',
      damagePointFrame: s.timeline?.activeStart ?? 6,
      backswingStartFrame: (s.timeline?.activeEnd ?? 9) + 1,
      strikeElevationZ: s.strikeElevationZ ?? 46,
      strikeThicknessZ: s.strikeThicknessZ ?? 34,
      combatReachPx: s.rangePx ?? 526,
      facingHalfConeRad: 0.72,
    };
  }
  if (bId === 'ronin' && aId === 'A06') {
    return {
      bossId: bId,
      attackId: aId,
      resolution: explicitRes || ATTACK_RESOLUTION.PERSISTENT_FIELD,
      targetSocket: BODY_TARGET_SOCKETS.GROUND,
      contactSource: 'GROUND_CALTROPS',
      timelineSource: 'FIELD_LIFETIME',
      telegraphSource: 'FLOOR_ZONE_OUTLINE',
      damagePointFrame: 6,
      backswingStartFrame: 15,
      strikeElevationZ: 8,
      strikeThicknessZ: 18,
      combatReachPx: s.rangePx ?? 300,
      facingHalfConeRad: Math.PI,
    };
  }
  // King Wobble / Honey Bear physical hammer & claw sweeps (hammer head only, shaft non-damaging)
  if ((bId === 'wobble' && aId === 'A01') || (bId === 'honeybear' && (aId === 'A01' || aId === 'A03'))) {
    return {
      bossId: bId,
      attackId: aId,
      resolution: explicitRes || ATTACK_RESOLUTION.SWEPT_MELEE,
      targetSocket: BODY_TARGET_SOCKETS.TORSO,
      contactSource: bId === 'wobble' ? 'HAMMER_HEAD' : 'MACE_HEAD_AND_CLAW',
      timelineSource: 'ANIMATION_NOTIFY_WINDOW',
      telegraphSource: 'PROJECTED_FUTURE_SWEPT_CONTACT',
      damagePointFrame: s.timeline?.activeStart ?? 4,
      backswingStartFrame: (s.timeline?.activeEnd ?? 12) + 1,
      strikeElevationZ: s.strikeElevationZ ?? 48,
      strikeThicknessZ: s.strikeThicknessZ ?? 40,
      combatReachPx: s.rangePx ?? 280,
      facingHalfConeRad: 1.15,
    };
  }
  // Captain Brinebeard A01 (Protected Benchmark — Iron-Fist Power Charge Rush)
  if (bId === 'brinebeard' && aId === 'A01') {
    return {
      bossId: bId,
      attackId: aId,
      resolution: explicitRes || ATTACK_RESOLUTION.SWEPT_MELEE,
      targetSocket: BODY_TARGET_SOCKETS.TORSO,
      contactSource: 'IRON_GAUNTLET_FIST',
      timelineSource: 'ANIMATION_NOTIFY_WINDOW',
      telegraphSource: 'PROJECTED_FUTURE_SWEPT_CONTACT',
      damagePointFrame: s.timeline?.activeStart ?? 6,
      backswingStartFrame: (s.timeline?.activeEnd ?? 12) + 1,
      strikeElevationZ: s.strikeElevationZ ?? 46,
      strikeThicknessZ: s.strikeThicknessZ ?? 36,
      combatReachPx: s.rangePx ?? 300,
      facingHalfConeRad: 0.85,
    };
  }
  // Ordinary mob / elite / summon melee (Diablo II / Warcraft III damage-point + reach + facing)
  if (
    explicitRes === ATTACK_RESOLUTION.TARGETED_MELEE ||
    bId === 'mob' ||
    bId === 'elite' ||
    bId === 'summon' ||
    s.behavior === 'targeted_melee' ||
    s.kind === 'mob_melee'
  ) {
    return {
      bossId: bId || 'mob',
      attackId: aId || 'MELEE',
      resolution: ATTACK_RESOLUTION.TARGETED_MELEE,
      targetSocket: s.targetSocket || BODY_TARGET_SOCKETS.TORSO,
      contactSource: 'COMBAT_REACH_DAMAGE_POINT',
      timelineSource: 'DAMAGE_POINT_FRAME',
      telegraphSource: 'ATTACK_RANGE_ARC',
      damagePointFrame: s.damagePointFrame ?? 5,
      backswingStartFrame: s.backswingStartFrame ?? 8,
      strikeElevationZ: s.strikeElevationZ ?? 44,
      strikeThicknessZ: s.strikeThicknessZ ?? 42,
      combatReachPx: s.combatReachPx ?? s.rangePx ?? 58,
      facingHalfConeRad: s.facingHalfConeRad ?? 1.05,
    };
  }
  // Persistent floor fields (caltrops, puddles, blizzards, barriers, walls, mist, whirlpools, traps, cauldrons)
  const isPersistentFieldEk =
    ek.includes('puddle') ||
    ek.includes('blizzard') ||
    ek.includes('maze') ||
    ek.includes('barrier') ||
    ek.includes('bungee_wall') ||
    ek.includes('mist') ||
    ek.includes('caltrop') ||
    ek.includes('whirlpool') ||
    ek.includes('pitfall') ||
    ek.includes('silence_zone') ||
    ek.includes('chrono_slow') ||
    ek.includes('cauldron') ||
    ek.includes('banan_peel') ||
    ek.includes('seed_slow') ||
    ek.includes('gravity_vortex') ||
    ek.includes('laser_web') ||
    ek.includes('tentacle_pools');
  if (
    explicitRes === ATTACK_RESOLUTION.PERSISTENT_FIELD ||
    s.behavior === 'persistent_field' ||
    s.behavior === 'puddle' ||
    isPersistentFieldEk
  ) {
    return {
      bossId: bId,
      attackId: aId,
      resolution: ATTACK_RESOLUTION.PERSISTENT_FIELD,
      targetSocket: BODY_TARGET_SOCKETS.GROUND,
      contactSource: 'PERSISTENT_FLOOR_HAZARD',
      timelineSource: 'FIELD_LIFETIME',
      telegraphSource: 'FLOOR_ZONE_OUTLINE',
      damagePointFrame: 1,
      backswingStartFrame: 15,
      strikeElevationZ: s.strikeElevationZ ?? 10,
      strikeThicknessZ: s.strikeThicknessZ ?? 22,
      combatReachPx: s.aoeR ?? s.rangePx ?? 110,
      facingHalfConeRad: Math.PI,
    };
  }
  // Ground AoE / slams / shockwaves / targeted floor impacts
  if (
    explicitRes === ATTACK_RESOLUTION.GROUND_AOE ||
    cls === ATTACK_CLASSES.LEAP_SLAM ||
    cls === ATTACK_CLASSES.MELEE_SLAM ||
    cls === ATTACK_CLASSES.RADIAL_AOE ||
    cls === ATTACK_CLASSES.TARGETED_ZONE ||
    cls === ATTACK_CLASSES.SELF_BUFF ||
    s.behavior === 'slam' ||
    s.behavior === 'radial_pulse' ||
    s.behavior === 'ring_hazard'
  ) {
    return {
      bossId: bId,
      attackId: aId,
      resolution: ATTACK_RESOLUTION.GROUND_AOE,
      targetSocket: BODY_TARGET_SOCKETS.GROUND,
      contactSource: 'GROUND_SHOCKWAVE',
      timelineSource: 'IMPACT_DETONATION',
      telegraphSource: 'GROUND_FOOTPRINT',
      damagePointFrame: s.timeline?.activeStart ?? 6,
      backswingStartFrame: (s.timeline?.activeEnd ?? 10) + 1,
      strikeElevationZ: s.strikeElevationZ ?? 12,
      strikeThicknessZ: s.strikeThicknessZ ?? 26,
      combatReachPx: s.aoeR ?? s.rangePx ?? 160,
      facingHalfConeRad: Math.PI,
    };
  }
  // Swept physical melee (swords, hammers, spears, claws, lunges, player melee)
  if (
    explicitRes === ATTACK_RESOLUTION.SWEPT_MELEE ||
    cls === ATTACK_CLASSES.MELEE_SWEEP ||
    cls === ATTACK_CLASSES.MELEE_LUNGE ||
    bId === 'player'
  ) {
    return {
      bossId: bId,
      attackId: aId,
      resolution: ATTACK_RESOLUTION.SWEPT_MELEE,
      targetSocket: s.targetSocket || BODY_TARGET_SOCKETS.TORSO,
      contactSource: bId === 'player' ? 'PLAYER_MELEE_WEAPON_SWEEP' : 'PHYSICAL_WEAPON_SWEEP',
      timelineSource: 'ANIMATION_NOTIFY_WINDOW',
      telegraphSource: 'PROJECTED_FUTURE_SWEPT_CONTACT',
      damagePointFrame: s.timeline?.activeStart ?? 6,
      backswingStartFrame: (s.timeline?.activeEnd ?? 10) + 1,
      strikeElevationZ: s.strikeElevationZ ?? 46,
      strikeThicknessZ: s.strikeThicknessZ ?? 36,
      combatReachPx: s.rangePx ?? 240,
      facingHalfConeRad: 0.95,
    };
  }
  // Projectiles / fans / thrown weapons / beams / orbit swarms / OHK corridors
  return {
    bossId: bId,
    attackId: aId,
    resolution: explicitRes || ATTACK_RESOLUTION.PROJECTILE,
    targetSocket: s.targetSocket || BODY_TARGET_SOCKETS.TORSO,
    contactSource: 'PROJECTILE_VOLUME',
    timelineSource: 'PROJECTILE_FLIGHT',
    telegraphSource: 'PROJECTILE_LANE',
    damagePointFrame: s.timeline?.activeStart ?? 5,
    backswingStartFrame: (s.timeline?.activeEnd ?? 12) + 1,
    strikeElevationZ: s.strikeElevationZ ?? 46,
    strikeThicknessZ: s.strikeThicknessZ ?? 38,
    combatReachPx: s.rangePx ?? 420,
    facingHalfConeRad: 0.65,
  };
}

/**
 * Separate horizontal ground-plane facing from vertical 3D target socket height.
 * Guarantees ground-plane aim stays horizontal while weapon strike elevation targets
 * the semantic body socket (TORSO, GROUND, UPPER_BODY, HEAD, etc.) cleanly.
 */
export function computeWorld25DAim(attacker, target, attackDescriptor = null) {
  const attackerBody = attacker?.hurtVolume && attacker?.targetSockets ? attacker : resolveEntity25DSpatialBody(attacker);
  const targetBody = target?.hurtVolume && target?.targetSockets ? target : resolveEntity25DSpatialBody(target);
  const dx = targetBody.groundAnchor.x - attackerBody.groundAnchor.x;
  const dy = targetBody.groundAnchor.y - attackerBody.groundAnchor.y;
  const horizontalDistancePx = Math.hypot(dx, dy);
  const aimAngle = horizontalDistancePx > 1e-4 ? Math.atan2(dy, dx) : 0;
  const ux = Math.cos(aimAngle);
  const uy = Math.sin(aimAngle);
  const socketName = attackDescriptor?.targetSocket || BODY_TARGET_SOCKETS.TORSO;
  const targetSocketPoint = targetBody.targetSockets[socketName] || targetBody.targetSockets[BODY_TARGET_SOCKETS.TORSO];

  return {
    aimAngle,
    ux,
    uy,
    horizontalDistancePx: Number(horizontalDistancePx.toFixed(2)),
    targetSocket: socketName,
    targetSocketPoint,
    aimElevationZ: targetSocketPoint.z,
    attackerBody,
    targetBody,
  };
}

/**
 * Project ONLY future active weapon contact frames whose weapon Z-band actually intersects
 * the target's vulnerable hurt volume `[zMin, zMax]` onto the ground plane (`z = 0`).
 * Floor telegraphs are WARNING PROJECTIONS (`isWarningProjection: true, isPhysicalHitbox: false`),
 * never the physical weapon hitbox itself. Non-intersecting overhead frames are excluded.
 */
export function projectFutureDangerFloorTelegraph(sweptFrames = [], targetHurtVolume = null, fairnessMarginPx = 6) {
  const margin = Math.max(0, Number(fairnessMarginPx) || 0);
  const zMin = Number.isFinite(targetHurtVolume?.zMin) ? targetHurtVolume.zMin : 0;
  const zMax = Number.isFinite(targetHurtVolume?.zMax) ? targetHurtVolume.zMax : 92;
  const filterByZ = Boolean(targetHurtVolume);

  const intersectingFrames = [];
  let excludedNonIntersectingSegmentsCount = 0;

  for (let i = 0; i < sweptFrames.length; i++) {
    const fr = sweptFrames[i];
    if (!fr || !Array.isArray(fr.segments) || fr.segments.length === 0) continue;
    const elevZ = Number.isFinite(fr.elevationZ) ? fr.elevationZ : 46;
    const thickZ = Number.isFinite(fr.strikeThicknessZ) ? fr.strikeThicknessZ : 34;
    const wMin = elevZ - thickZ * 0.5;
    const wMax = elevZ + thickZ * 0.5;
    const intersectsTargetZ = !filterByZ || (wMin <= zMax && wMax >= zMin);
    if (!intersectsTargetZ) {
      excludedNonIntersectingSegmentsCount += fr.segments.length;
      continue;
    }
    intersectingFrames.push(fr);
  }

  const base = buildFutureDangerTelegraphFromSweptTrace(intersectingFrames, margin);
  return {
    ...base,
    isWarningProjection: true,
    isPhysicalHitbox: false,
    zFilterApplied: filterByZ,
    targetZBand: filterByZ ? { zMin, zMax } : null,
    includedFrameCount: intersectingFrames.length,
    excludedNonIntersectingSegmentsCount,
  };
}

function circleOverlapsRotatedEllipse2D(px, py, cx, cy, rx, ry, angle, radius) {
  const cos = Math.cos(-(angle || 0));
  const sin = Math.sin(-(angle || 0));
  const tx = px - cx;
  const ty = py - cy;
  const lx = tx * cos - ty * sin;
  const ly = tx * sin + ty * cos;
  const a = Math.max(1e-4, rx);
  const b = Math.max(1e-4, ry);
  if ((lx * lx) / (a * a) + (ly * ly) / (b * b) <= 1) return true;
  if (radius <= 0) return false;
  const ax = Math.abs(lx);
  const ay = Math.abs(ly);
  let exT = 0.7071067811865475;
  let eyT = 0.7071067811865475;
  const cdiff = a * a - b * b;
  for (let i = 0; i < 4; i++) {
    const x = a * exT;
    const y = b * eyT;
    const evX = (cdiff * exT * exT * exT) / a;
    const evY = (-cdiff * eyT * eyT * eyT) / b;
    const rdx = x - evX;
    const rdy = y - evY;
    const qdx = ax - evX;
    const qdy = ay - evY;
    const rLen = Math.hypot(rdx, rdy);
    const qLen = Math.hypot(qdx, qdy);
    if (qLen <= 1e-12) break;
    const s = rLen / qLen;
    const ntx = Math.min(1, Math.max(0, (qdx * s + evX) / a));
    const nty = Math.min(1, Math.max(0, (qdy * s + evY) / b));
    const tLen = Math.hypot(ntx, nty);
    if (tLen <= 1e-12) break;
    exT = ntx / tLen;
    eyT = nty / tLen;
  }
  const dx = ax - a * exT;
  const dy = ay - b * eyT;
  return dx * dx + dy * dy <= radius * radius;
}

export function testShapeXYAgainstRadius(px, py, radius, shape) {
  if (!shape) return false;
  const r = Math.max(0, Number(radius) || 0);
  const kind = shape.kind || shape.type;
  if (kind === 'swept_multi_capsule' && Array.isArray(shape.segments)) {
    for (let i = 0; i < shape.segments.length; i++) {
      const seg = shape.segments[i];
      const d = distPointToSeg2D(px, py, seg.x, seg.y, seg.x2 ?? seg.x1 ?? seg.x, seg.y2 ?? seg.y1 ?? seg.y);
      if (d <= (seg.radius || 0) + r) return true;
    }
    return false;
  }
  if (kind === 'capsule') {
    const endX = Number.isFinite(shape.x2) ? shape.x2 : (Number.isFinite(shape.x1) ? shape.x1 : null);
    const endY = Number.isFinite(shape.y2) ? shape.y2 : (Number.isFinite(shape.y1) ? shape.y1 : null);
    if (endX !== null && endY !== null) {
      return distPointToSeg2D(px, py, shape.x, shape.y, endX, endY) <= (shape.r ?? shape.radius ?? 0) + r;
    }
    const ang = shape.angle ?? shape.ang ?? 0;
    const len = shape.length ?? shape.len ?? 0;
    const x2 = shape.x + Math.cos(ang) * len;
    const y2 = shape.y + Math.sin(ang) * len;
    return distPointToSeg2D(px, py, shape.x, shape.y, x2, y2) <= (shape.radius ?? shape.r ?? 0) + r;
  }
  if (kind === 'circle') {
    return Math.hypot(px - shape.x, py - shape.y) <= (shape.r ?? shape.radius ?? 0) + r;
  }
  if (kind === 'ellipse') {
    const rx = Math.max(1, shape.rx ?? 1);
    const ry = Math.max(1, shape.ry ?? shape.rx ?? 1);
    return circleOverlapsRotatedEllipse2D(px, py, shape.x, shape.y, rx, ry, shape.angle ?? shape.ang ?? 0, r);
  }
  if (kind === 'ring') {
    const d = Math.hypot(px - shape.x, py - shape.y);
    return d >= Math.max(0, (shape.innerRadius ?? 0) - r) && d <= (shape.outerRadius ?? 0) + r;
  }
  if (kind === 'obb') {
    const ox = shape.x0 ?? shape.x ?? 0;
    const oy = shape.y0 ?? shape.y ?? 0;
    const ang = shape.ang ?? shape.angle ?? 0;
    const c = Math.cos(ang);
    const s = Math.sin(ang);
    const dx = px - ox;
    const dy = py - oy;
    const localX = dx * c + dy * s;
    const localY = -dx * s + dy * c;
    if (Number.isFinite(shape.len)) {
      return localX >= -r && localX <= shape.len + r && Math.abs(localY) <= (shape.halfW ?? 0) + r;
    }
    return Math.abs(localX) <= (shape.halfW ?? 0) + r && Math.abs(localY) <= (shape.halfH ?? 0) + r;
  }
  if (kind === 'sector' || kind === 'cone' || kind === 'ring_arc') {
    const cx = shape.cx ?? shape.x ?? 0;
    const cy = shape.cy ?? shape.y ?? 0;
    const dx = px - cx;
    const dy = py - cy;
    const d = Math.hypot(dx, dy);
    const rawInner = Math.max(0, shape.rInner ?? shape.innerRadius ?? 0);
    const rawOuter = Math.max(rawInner, shape.rOuter ?? shape.outerRadius ?? shape.radius ?? 0);
    const rMin = Math.max(0, rawInner - r);
    const rMax = rawOuter + r;
    if (d < rMin || d > rMax) return false;
    const angCenter = shape.angCenter ?? shape.angle ?? 0;
    const halfSpan = Number.isFinite(shape.halfSpan)
      ? shape.halfSpan
      : (Number.isFinite(shape.halfAngle)
          ? shape.halfAngle
          : (Number.isFinite(shape.arcSpan) ? shape.arcSpan * 0.5 : ((shape.arcRad ?? Math.PI * 0.5) * 0.5)));
    if (halfSpan >= Math.PI - 1e-4) return true;
    if (d <= 1e-6) return rawInner <= r + 1e-6;
    if (normalizeAngleDelta(Math.atan2(dy, dx), angCenter) <= halfSpan) return true;
    const aMin = angCenter - halfSpan;
    const aMax = angCenter + halfSpan;
    if (distPointToSeg2D(px, py, cx + Math.cos(aMin) * rawInner, cy + Math.sin(aMin) * rawInner, cx + Math.cos(aMin) * rawOuter, cy + Math.sin(aMin) * rawOuter) <= r) return true;
    if (distPointToSeg2D(px, py, cx + Math.cos(aMax) * rawInner, cy + Math.sin(aMax) * rawInner, cx + Math.cos(aMax) * rawOuter, cy + Math.sin(aMax) * rawOuter) <= r) return true;
    return false;
  }
  return isPointInsideSpatialShape(px, py, shape);
}

/**
 * Single Universal 2.5D Contact Evaluator shared by BOTH Production (KIZUNA.html)
 * and Creator Sandbox (KIZUNA_CREATOR_SANDBOX.html).
 *
 * Enforces:
 * 1. Strict active-phase gating (windup & recovery NEVER deal damage)
 * 2. Full 2.5D vertical Z-band intersection [weaponBottomZ, weaponTopZ] ∩ [target.zMin, target.zMax]
 *    (cleanly distinguishes OVERHEAD_CLEARANCE and BELOW_BODY_CLEARANCE)
 * 3. Hybrid resolution: TARGETED_MELEE, SWEPT_MELEE, PROJECTILE, GROUND_AOE, PERSISTENT_FIELD
 * 4. Bullet-hell 85% inner hurtbox forgiveness + outer graze shell
 */
export function evaluateUniversal25DContact({
  resolution = ATTACK_RESOLUTION.SWEPT_MELEE,
  activePhase = true,
  damagePointReached = true,
  shape = null,
  sweptHitboxes = null,
  attacker = null,
  target = null,
  aimAngle = 0,
  combatReachPx = null,
  facingHalfConeRad = 1.05,
  weaponElevationZ = null,
  weaponStrikeThicknessZ = null,
} = {}) {
  const targetBody = target?.hurtVolume && target?.targetSockets ? target : resolveEntity25DSpatialBody(target);
  const hv = targetBody.hurtVolume;

  if (!activePhase || !damagePointReached) {
    return {
      hit: false,
      grazed: false,
      status: 'SAFE',
      resolution,
      rejectionReason: 'INACTIVE_PHASE',
      targetKind: targetBody.entityKind,
      targetZBand: { zMin: hv.zMin, zMax: hv.zMax },
      weaponZBand: null,
    };
  }

  const elevZ = Number.isFinite(weaponElevationZ)
    ? weaponElevationZ
    : (Number.isFinite(sweptHitboxes?.elevationZ)
        ? sweptHitboxes.elevationZ
        : (Number.isFinite(shape?.elevationZ)
            ? shape.elevationZ
            : (resolution === ATTACK_RESOLUTION.GROUND_AOE || resolution === ATTACK_RESOLUTION.PERSISTENT_FIELD ? 12 : 46)));

  const thickZ = Number.isFinite(weaponStrikeThicknessZ)
    ? weaponStrikeThicknessZ
    : (Number.isFinite(sweptHitboxes?.strikeThicknessZ)
        ? sweptHitboxes.strikeThicknessZ
        : (Number.isFinite(shape?.strikeThicknessZ)
            ? shape.strikeThicknessZ
            : (resolution === ATTACK_RESOLUTION.GROUND_AOE || resolution === ATTACK_RESOLUTION.PERSISTENT_FIELD ? 24 : 34)));

  const weaponBottomZ = Number((elevZ - thickZ * 0.5).toFixed(2));
  const weaponTopZ = Number((elevZ + thickZ * 0.5).toFixed(2));
  const weaponZBand = { zMin: weaponBottomZ, zMax: weaponTopZ, elevationZ: elevZ, thicknessZ: thickZ };
  const targetZBand = { zMin: hv.zMin, zMax: hv.zMax };

  if (weaponBottomZ > hv.zMax) {
    return {
      hit: false,
      grazed: false,
      status: 'SAFE',
      resolution,
      rejectionReason: 'OVERHEAD_CLEARANCE',
      targetKind: targetBody.entityKind,
      targetZBand,
      weaponZBand,
      elevationGapZ: Number((weaponBottomZ - hv.zMax).toFixed(2)),
    };
  }
  if (weaponTopZ < hv.zMin) {
    return {
      hit: false,
      grazed: false,
      status: 'SAFE',
      resolution,
      rejectionReason: 'BELOW_BODY_CLEARANCE',
      targetKind: targetBody.entityKind,
      targetZBand,
      weaponZBand,
      elevationGapZ: Number((hv.zMin - weaponTopZ).toFixed(2)),
    };
  }

  // Hybrid Model 1: TARGETED_MELEE (Diablo II / Warcraft III / WoW)
  if (resolution === ATTACK_RESOLUTION.TARGETED_MELEE) {
    const attackerBody = attacker?.hurtVolume ? attacker : resolveEntity25DSpatialBody(attacker);
    const dx = hv.x - attackerBody.groundAnchor.x;
    const dy = hv.y - attackerBody.groundAnchor.y;
    const dist = Math.hypot(dx, dy);
    const effectiveReach = (Number.isFinite(combatReachPx) ? combatReachPx : attackerBody.hurtVolume.combatReach) + hv.combatReach;
    const angleDiff = dist > 1e-4 ? normalizeAngleDelta(Math.atan2(dy, dx), aimAngle) : 0;

    if (angleDiff > facingHalfConeRad) {
      return {
        hit: false,
        grazed: false,
        status: 'SAFE',
        resolution,
        rejectionReason: 'OUT_OF_FACING',
        targetKind: targetBody.entityKind,
        targetZBand,
        weaponZBand,
        horizontalDistPx: Number(dist.toFixed(2)),
      };
    }
    const hit = dist <= effectiveReach;
    return {
      hit,
      grazed: false,
      status: hit ? 'HIT' : 'SAFE',
      resolution,
      rejectionReason: hit ? null : 'OUT_OF_REACH',
      targetKind: targetBody.entityKind,
      targetZBand,
      weaponZBand,
      horizontalDistPx: Number(dist.toFixed(2)),
      effectiveReachPx: Number(effectiveReach.toFixed(2)),
    };
  }

  // Hybrid Model 2: SWEPT_MELEE (Physical swept weapon capsules W(t) ∩ H_target ≠ ∅)
  if (resolution === ATTACK_RESOLUTION.SWEPT_MELEE && Array.isArray(sweptHitboxes?.segments) && sweptHitboxes.segments.length > 0) {
    const res = evaluateWorld25DWeaponContact({
      weaponCapsules: sweptHitboxes.segments,
      weaponElevationZ: elevZ,
      weaponStrikeThicknessZ: thickZ,
      playerX: hv.x,
      playerY: hv.y,
      playerBaseZ: hv.baseZ,
      playerHurtboxRadius: hv.innerRadius,
      playerHeightZ: hv.height,
    });
    return {
      ...res,
      grazed: false,
      status: res.hit ? 'HIT' : 'SAFE',
      resolution,
      targetKind: targetBody.entityKind,
      targetZBand,
      weaponZBand,
    };
  }

  // Hybrid Models 2b / 3 / 4 / 5: Explicit 2.5D Shape (SWEPT_MELEE fallback shape, PROJECTILE, GROUND_AOE, PERSISTENT_FIELD)
  const hit = testShapeXYAgainstRadius(hv.x, hv.y, hv.innerRadius, shape);
  return {
    hit,
    grazed: false,
    status: hit ? 'HIT' : 'SAFE',
    resolution,
    rejectionReason: hit ? null : 'OUT_OF_REACH',
    targetKind: targetBody.entityKind,
    targetZBand,
    weaponZBand,
  };
}

/**
 * Extract real world-space socket measurements directly from a `.kpack.json` attack frame
 * (e.g., protected `models/pack/boss_ronin.kpack.json` E.A01 F00..F15) without mutating the asset.
 */
export function extractKpackWeaponFrameMetrics(pack, direction = 'E', attackId = 'A01', frameIdx = 7, renderHeightPx = 256, cellH = 768, cellW = 1024) {
  const frames = pack?.attacks?.[direction]?.[attackId] || pack?.attacks?.E?.[attackId] || [];
  const f = frames[Math.max(0, Math.min(frames.length - 1, Math.round(frameIdx)))];
  const s = f?.s || f?.sockets || null;
  if (!s || !s.GROUND_ANCHOR?.pixel) return null;
  const ga = s.GROUND_ANCHOR.pixel;
  const chest = s.CHEST_CORE?.pixel || ga;
  const hilt = s.KATANA_HILT?.pixel || s.WEAPON_GRIP?.pixel || chest;
  const tip = s.KATANA_TIP?.pixel || s.WEAPON_TIP?.pixel || hilt;
  const pxScaleY = renderHeightPx / cellH;
  const pxScaleX = renderHeightPx / cellH; // isotropic render aspect
  return {
    direction,
    attackId,
    frameIdx: Math.round(frameIdx),
    rawPixels: { groundAnchor: ga, chestCore: chest, weaponGrip: hilt, weaponTip: tip },
    worldOffsets: {
      chestZ: Number(((ga[1] - chest[1]) * pxScaleY).toFixed(2)),
      gripDx: Number(((hilt[0] - ga[0]) * pxScaleX).toFixed(2)),
      gripZ: Number(((ga[1] - hilt[1]) * pxScaleY).toFixed(2)),
      tipDx: Number(((tip[0] - ga[0]) * pxScaleX).toFixed(2)),
      tipZ: Number(((ga[1] - tip[1]) * pxScaleY).toFixed(2)),
      bladeLengthPx: Number((Math.hypot(tip[0] - hilt[0], tip[1] - hilt[1]) * pxScaleX).toFixed(2)),
    },
  };
}

/**
 * Shared weapon-motion spatial transform descriptor consumed by 2.5D contact checks
 * and Sandbox calibration overlay. Derives grip/tip/reach directly from the unified
 * universal_animation_controller phase curve without overriding canonical boss attack timings.
 */
export function evaluateWeaponMotionContactTransform(weaponType = 'Sword', progress = 0, originX = 0, originY = 0, aimAngle = 0) {
  const snap = computeWeaponTransformSnapshot(weaponType, progress, aimAngle, originX, originY);
  const curve = getWeaponClassPhaseCurve(weaponType);
  return {
    ...snap,
    hitstopOnContactFrames: curve.hitstopFrames,
    weaponPhaseSample: evaluateWeaponPhaseMotion(weaponType, progress),
    capsule: {
      x: snap.grip.x,
      y: snap.grip.y,
      x2: snap.tip.x,
      y2: snap.tip.y,
      radius: Math.max(8, (curve.smearWidthPx || 8) * 1.15),
    },
  };
}
