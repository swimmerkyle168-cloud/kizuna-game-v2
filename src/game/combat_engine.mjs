/**
 * @module combat_engine
 * @ownership Layer 3 (Game Runtime) — Deterministic 60 Hz 2.5D Combat Simulation & Fixed Entity/Projectile Pools.
 * @inputs Player input frame, seeded Mulberry32 PRNG streams, `stepBossDirector` callback, active spells/modifiers.
 * @outputs Updated `state` snapshot, damage/status events, `fxEvents`, partitioned projectiles (`256/256`), and hitboxes (`128`).
 * @invariants
 *   - Fixed `1/60s` step clock; `hitstopFrames` freezes visual pose updates only (NEVER advances/rewinds sim time).
 *   - `POOL_PROJECTILES_MAX = 512` stays strictly partitioned (`[0..255]` player, `[256..511]` enemy) so spam cannot starve boss shots.
 *   - Pooled objects reuse pre-allocated buffers (`hitMarkers.clear()`, zero per-hit `Set` allocation) and guard finite aim coords.
 *   - DO NOT import `/forge` or renderer internals, and DO NOT mutate player hurtbox `0.85` grace or D2 IAS breakpoint rules.
 */

import { getHeroDisplayName } from './canonical_names.mjs';
import { FLOOR_SQUASH } from '../shared/projection_38deg.mjs';
import { normalizeKmap } from '../shared/kmap_schema.mjs';
import { createTriggerRuntimeState, stepKmapTriggers } from './trigger_engine.mjs';
import {
  MOD_STATE_FLAGS,
  createModifierPool,
  registerModifierDef,
  applyModifier,
  stepModifierPool,
  dispatchModifierTakeDamage,
  createEffectRuntime,
  stepEffectRuntime,
} from '../engine/index.mjs';
import {
  ENGINE_CONSTANTS,
  KIRBY_8_DROP_SKILLS,
  DROP_SKILL_RADIUS_RULES,
  D2_IAS_BREAKPOINTS_PCT,
  calcD2BreakpointTierPct,
  calcSignatureBonusTierMult,
  resolveDropComboSpec,
  calcNgAutoWeaponScale,
  angleToDir8,
  createSeededRng,
  createInputBufferState,
  triggerBufferedAction,
  tickInputBuffer,
  consumeBufferedAction,
} from './contracts.mjs';
import { getCanonicalWeaponRangePx } from './item_art_engine.mjs';
import {
  generateBiomeObstacles,
  generateBiomeEcosystemProps,
  resolveCircleObstacleCollisions,
  projectileHitsObstacle,
} from './terrain_arena_system.mjs';
import {
  resolveItemSpellExecutionSpec,
  guardSpellTrigger,
} from '../shared/item_spell_contracts.mjs';
import {
  ATTACK_RESOLUTION,
  BODY_TARGET_SOCKETS,
  resolveEntity25DSpatialBody,
  evaluateUniversal25DContact,
  computeWorld25DAim,
  resolveAttackContractDescriptor,
} from './attack_spatial_contract.mjs';
import {
  TARGETING_POLICIES,
  AOE_CAUSALITY,
  resolveAttackTargetingPolicy,
  resolveAoeCausality,
  resetProjectileTrailBuffer,
  pushProjectileTrailSample,
  sweptProjectileHitsCircle,
} from './attack_trajectory_contract.mjs';
import {
  STANDARD_HULL_CLASSES,
  applyStandardHullToEntity,
  resolveUnitSeparation,
  disjointHomingProjectilesOnDash,
  createSimInputLog,
  recordSimInputFrame,
  computeSimStateHash,
  claimSweepHitMarker,
} from './combat_core.mjs';
import { spawnRadialWavefront } from './radial_wavefront_grammar.mjs';
import {
  UNIVERSAL_ANIM_STATES,
  computeWeaponTipReleaseOrigin,
  resolveImpactWeightSpec,
  evaluateWeaponPhaseMotion,
  getWeaponClassPhaseCurve,
  validateFiniteProjectile,
  triggerVisualHitstop,
  stepVisualHitstop,
  stepEntityAnimController,
  isActingAnimState,
} from './universal_animation_controller.mjs';

import {
  getDropSkillForMob,
  resolveFullDropSkillSpec,
  applyElementalAuraAndReaction,
} from './player_projectiles_and_skills.mjs';

const _stepMotionScratch = {
  phase: 'coil',
  swingAngleOffset: 0,
  handAdvance: 0,
  bodyLunge: 0,
  squashX: 1,
  squashY: 1,
  smearAlpha: 0,
  smearProgress: 0,
  isReleaseWindow: false,
  isCancelOpen: false,
  style: 'crescent_arc',
  curve: null,
};

/**
 * Deterministic per-entity simulation hitstop (freezes ONLY the struck/striking entity's
 * movement & attack progression while global tick, projectiles, particles, and trauma keep running).
 */
export function triggerEntityHitstop(ent, frames) {
  if (!ent) return;
  const n = Math.max(0, Math.min(12, Math.round(Number(frames) || 0)));
  if (n > (ent.entityHitstopFrames || 0)) {
    ent.entityHitstopFrames = n;
  }
}

export const PLAYER_MELEE_WEAPON_TYPES = Object.freeze([
  'Sword', 'Axe', 'Mace', 'Hammer', 'Spear', 'Dagger', 'Claw', 'Katana',
  'Greatsword', 'Polearm', 'Scythe', 'Halberd', 'Flail', 'Blade', 'Club', 'Fist', 'Rapier',
  'Twinblade', 'Cleaver', 'Warhammer', 'Saber', 'Glaive', 'Whip', 'Machete', 'Katar',
]);

export function isPlayerMeleeWeapon(weaponType = 'Sword', heroForm = 'base') {
  if (heroForm === 'werewolf') return true;
  const raw = String(weaponType || 'Sword').toLowerCase();
  if (raw.includes('bow') || raw.includes('staff') || raw.includes('wand') || raw.includes('orb') || raw.includes('tome') || raw.includes('scepter') || raw.includes('chakram') || raw.includes('throw') || raw.includes('gun') || raw.includes('cannon') || raw.includes('pistol') || raw.includes('sling')) {
    return false;
  }
  return PLAYER_MELEE_WEAPON_TYPES.some((k) => raw.includes(k.toLowerCase()));
}

function circleOverlapsEllipseLocal2D(lx, ly, a, b, r) {
  const aa = Math.max(1e-4, a);
  const bb = Math.max(1e-4, b);
  const nx = lx / aa;
  const ny = ly / bb;
  if (nx * nx + ny * ny <= 1) return true;
  if (r <= 0) return false;
  const px = Math.abs(lx);
  const py = Math.abs(ly);
  let tx = 0.7071067811865475;
  let ty = 0.7071067811865475;
  const cdiff = aa * aa - bb * bb;
  for (let i = 0; i < 4; i++) {
    const x = aa * tx;
    const y = bb * ty;
    const ex = (cdiff * tx * tx * tx) / aa;
    const ey = (-cdiff * ty * ty * ty) / bb;
    const rx = x - ex;
    const ry = y - ey;
    const qx = px - ex;
    const qy = py - ey;
    const rLen = Math.hypot(rx, ry);
    const qLen = Math.hypot(qx, qy);
    if (qLen <= 1e-12) break;
    const scale = rLen / qLen;
    const tcx = Math.min(1, Math.max(0, (qx * scale + ex) / aa));
    const tcy = Math.min(1, Math.max(0, (qy * scale + ey) / bb));
    const tLen = Math.hypot(tcx, tcy);
    if (tLen <= 1e-12) break;
    tx = tcx / tLen;
    ty = tcy / tLen;
  }
  const dx = px - aa * tx;
  const dy = py - bb * ty;
  return dx * dx + dy * dy <= r * r;
}

function pointToSegDistSq2D(px, py, ax, ay, bx, by) {
  const abx = bx - ax;
  const aby = by - ay;
  const abLenSq = abx * abx + aby * aby;
  let t = 0;
  if (abLenSq > 1e-8) {
    t = Math.max(0, Math.min(1, ((px - ax) * abx + (py - ay) * aby) / abLenSq));
  }
  const dx = px - (ax + abx * t);
  const dy = py - (ay + aby * t);
  return dx * dx + dy * dy;
}

export function pointTestCombatShape(px, py, r, shape, targetZMin = 0, targetZMax = null) {
  if (!shape) return false;
  // Universal 2.5D Depth Contact Gate: tests [weaponBottomZ, weaponTopZ] ∩ [targetZMin, targetZMax]
  if (typeof shape.elevationZ === 'number') {
    const strikeThick = typeof shape.strikeThicknessZ === 'number' ? shape.strikeThicknessZ : 34;
    const weaponBottomZ = shape.elevationZ - strikeThick * 0.5;
    const weaponTopZ = shape.elevationZ + strikeThick * 0.5;
    const effMinZ = Math.max(0, Number(targetZMin) || 0);
    const effMaxZ = typeof targetZMax === 'number'
      ? targetZMax
      : (typeof shape.maxPlayerHeightZ === 'number' ? shape.maxPlayerHeightZ : null);
    if (effMaxZ !== null && weaponBottomZ > effMaxZ) return false;
    if (weaponTopZ < effMinZ) return false;
  }
  const kind = shape.kind || 'circle';

  if (kind === 'circle') {
    const dx = px - shape.x;
    const dy = py - shape.y;
    const rad = (shape.radius || 0) + r;
    return dx * dx + dy * dy <= rad * rad;
  }

  if (kind === 'ellipse') {
    const cos = Math.cos(-(shape.angle || 0));
    const sin = Math.sin(-(shape.angle || 0));
    const tx = px - shape.x;
    const ty = py - shape.y;
    const lx = tx * cos - ty * sin;
    const ly = tx * sin + ty * cos;
    const rx = Math.max(1, shape.rx || 10);
    const ry = Math.max(1, shape.ry || 10);
    return circleOverlapsEllipseLocal2D(lx, ly, rx, ry, Math.max(0, r));
  }

  if (kind === 'obb') {
    const cos = Math.cos(-(shape.angle || 0));
    const sin = Math.sin(-(shape.angle || 0));
    const tx = px - shape.x;
    const ty = py - shape.y;
    const lx = tx * cos - ty * sin;
    const ly = tx * sin + ty * cos;
    const hw = Math.max(1, (shape.halfW || 10) + r);
    const hh = Math.max(1, (shape.halfH || 10) + r);
    return Math.abs(lx) <= hw && Math.abs(ly) <= hh;
  }

  if (kind === 'capsule') {
    const ax = shape.x;
    const ay = shape.y;
    const rawLen = shape.length ?? 120;
    const radRaw = shape.radius || 12;
    const effLen = shape.exactReach ? Math.max(4, rawLen - radRaw) : rawLen;
    const bx = shape.x2 ?? shape.x1 ?? (ax + Math.cos(shape.angle || 0) * effLen);
    const by = shape.y2 ?? shape.y1 ?? (ay + Math.sin(shape.angle || 0) * effLen);
    const rad = radRaw + r;
    return pointToSegDistSq2D(px, py, ax, ay, bx, by) <= rad * rad;
  }

  if (kind === 'swept_multi_capsule') {
    const segs = shape.segments;
    if (!Array.isArray(segs) || segs.length === 0) return false;
    for (let i = 0; i < segs.length; i++) {
      const s = segs[i];
      const ax = s.x;
      const ay = s.y;
      const bx = s.x2 ?? s.x1 ?? ax;
      const by = s.y2 ?? s.y1 ?? ay;
      const rad = (s.radius || 12) + r;
      if (pointToSegDistSq2D(px, py, ax, ay, bx, by) <= rad * rad) return true;
    }
    return false;
  }

  if (kind === 'ring_arc' || kind === 'sector') {
    const cx = shape.cx ?? shape.x ?? 0;
    const cy = shape.cy ?? shape.y ?? 0;
    const dx = px - cx;
    const dy = py - cy;
    const dist = Math.hypot(dx, dy);
    const rawInner = Math.max(0, shape.rInner ?? shape.innerRadius ?? 0);
    const rawOuter = Math.max(rawInner, shape.rOuter ?? shape.outerRadius ?? 100);
    const innerR = Math.max(0, rawInner - r);
    const outerR = rawOuter + r;
    if (dist < innerR || dist > outerR) return false;
    const rawHalf = shape.halfSpan ?? shape.halfAngle;
    const arcHalf = Number.isFinite(rawHalf)
      ? rawHalf
      : (Number.isFinite(shape.arcSpan) ? shape.arcSpan * 0.5 : (Number.isFinite(shape.arcRad) ? shape.arcRad * 0.5 : Math.PI));
    if (arcHalf >= Math.PI - 1e-4) return true;
    // Origin overlap: when circle center is at sector vertex, any r >= rawInner overlaps the arc.
    if (dist <= 1e-6) return rawInner <= r + 1e-6;
    const centerAng = shape.angCenter ?? shape.angle ?? 0;
    const ang = Math.atan2(dy, dx);
    let diff = ang - centerAng;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    if (Math.abs(diff) <= arcHalf && dist >= rawInner && dist <= rawOuter) return true;
    // Check inner/outer arc edge closeness within angular span
    if (Math.abs(diff) <= arcHalf && dist >= innerR && dist <= outerR) return true;
    // Exact straight boundary ray segment checks for sectors/ring-arcs (covers thin wedge corners & grazes)
    const rSq = r * r;
    const aMin = centerAng - arcHalf;
    const aMax = centerAng + arcHalf;
    if (pointToSegDistSq2D(px, py, cx + Math.cos(aMin) * rawInner, cy + Math.sin(aMin) * rawInner, cx + Math.cos(aMin) * rawOuter, cy + Math.sin(aMin) * rawOuter) <= rSq) return true;
    if (pointToSegDistSq2D(px, py, cx + Math.cos(aMax) * rawInner, cy + Math.sin(aMax) * rawInner, cx + Math.cos(aMax) * rawOuter, cy + Math.sin(aMax) * rawOuter) <= rSq) return true;
    return false;
  }

  return false;
}

export function evaluateHitAndGraze(px, py, playerBaseRadius, shape, targetEntity = null) {
  let zMin = 0;
  let zMax = typeof shape?.maxPlayerHeightZ === 'number' ? shape.maxPlayerHeightZ : null;
  if (targetEntity) {
    const body = targetEntity.hurtVolume ? targetEntity : resolveEntity25DSpatialBody(targetEntity);
    zMin = body.hurtVolume.zMin;
    zMax = body.hurtVolume.zMax;
  }
  const innerR = playerBaseRadius * ENGINE_CONSTANTS.HITBOX_FORGIVENESS_SCALE;
  return pointTestCombatShape(px, py, innerR, shape, zMin, zMax) ? 'hit' : 'miss';
}

export function calcAttackPeriodFrames(baseFrames = 24, fireRateBonusPct = 0) {
  const eff = Math.max(0.25, 1 + Math.max(-50, fireRateBonusPct) / 100);
  return Math.max(7, Math.round(baseFrames / eff));
}

export function calcD2BreakpointPeriodFrames(baseFrames = 24, fireRateBonusPct = 0) {
  const tierPct = calcD2BreakpointTierPct(fireRateBonusPct);
  return calcAttackPeriodFrames(baseFrames, tierPct);
}

export function createSecondarySpringState() {
  return {
    cloakX: 0, cloakY: 0, cloakVx: 0, cloakVy: 0,
    hairX: 0, hairY: 0, hairVx: 0, hairVy: 0,
    ribbonX: 0, ribbonY: 0, ribbonVx: 0, ribbonVy: 0,
    armorLagX: 0, armorLagY: 0, armorVx: 0, armorVy: 0,
    breathPhase: 0,
    steps: 0,
  };
}

/**
 * Deterministic fixed-60Hz secondary motion spring integrator (zero allocations).
 * Eliminates variable-FPS drift across cloak, hair, ribbon, armor, and 15-material breathing.
 */
export function stepFixedSecondaryMotion(s, vx = 0, vy = 0, _aimAngle = 0, dtSec = 1 / 60, isDash = false) {
  if (!s) return null;
  const fixedDt = 1 / 60;
  const stepDt = dtSec > 0 ? Math.min(fixedDt * 2, dtSec) : fixedDt;
  const dashBoost = isDash ? 1.85 : 1.0;
  const breathDt = fixedDt;
  s.breathPhase = (s.breathPhase + breathDt * 0.42 * Math.PI * 2) % (Math.PI * 2);
  const ambientSway = Math.sin(s.breathPhase) * 0.35;

  const targetCloakX = Math.max(-18, Math.min(18, -vx * 1.45 * dashBoost + ambientSway));
  const targetCloakY = Math.max(-14, Math.min(14, -vy * 1.25 * dashBoost));
  const kCloak = 64, dCloak = 11;
  s.cloakVx += ((targetCloakX - s.cloakX) * kCloak - s.cloakVx * dCloak) * stepDt;
  s.cloakVy += ((targetCloakY - s.cloakY) * kCloak - s.cloakVy * dCloak) * stepDt;
  s.cloakX += s.cloakVx * stepDt;
  s.cloakY += s.cloakVy * stepDt;

  const targetHairX = Math.max(-12, Math.min(12, -vx * 0.95 * dashBoost - ambientSway * 0.5));
  const targetHairY = Math.max(-10, Math.min(10, -vy * 0.85 * dashBoost));
  const kHair = 96, dHair = 13;
  s.hairVx += ((targetHairX - s.hairX) * kHair - s.hairVx * dHair) * stepDt;
  s.hairVy += ((targetHairY - s.hairY) * kHair - s.hairVy * dHair) * stepDt;
  s.hairX += s.hairVx * stepDt;
  s.hairY += s.hairVy * stepDt;

  const targetRibX = Math.max(-20, Math.min(20, -vx * 1.7 * dashBoost + Math.sin(s.breathPhase * 2) * 0.6));
  const targetRibY = Math.max(-15, Math.min(15, -vy * 1.4 * dashBoost));
  const kRib = 48, dRib = 9;
  s.ribbonVx += ((targetRibX - s.ribbonX) * kRib - s.ribbonVx * dRib) * stepDt;
  s.ribbonVy += ((targetRibY - s.ribbonY) * kRib - s.ribbonVy * dRib) * stepDt;
  s.ribbonX += s.ribbonVx * stepDt;
  s.ribbonY += s.ribbonVy * stepDt;

  const targetArmX = Math.max(-4, Math.min(4, -vx * 0.25));
  const targetArmY = Math.max(-4, Math.min(4, -vy * 0.25));
  const kArm = 180, dArm = 20;
  s.armorVx += ((targetArmX - s.armorLagX) * kArm - s.armorVx * dArm) * stepDt;
  s.armorVy += ((targetArmY - s.armorLagY) * kArm - s.armorVy * dArm) * stepDt;
  s.armorLagX += s.armorVx * stepDt;
  s.armorLagY += s.armorVy * stepDt;

  s.steps++;
  return s;
}

export function createCombatState(options = {}) {
  const arenaW = options.arenaW || ENGINE_CONSTANTS.ARENA_W;
  const arenaH = options.arenaH || ENGINE_CONSTANTS.ARENA_H;

  const projectiles = [];
  for (let i = 0; i < ENGINE_CONSTANTS.POOL_PROJECTILES_MAX; i++) {
    projectiles.push({
      active: false, owner: 'enemy', kind: 'orb',
      x: 0, y: 0, vx: 0, vy: 0, ax: 0, ay: 0, radius: 9, damage: 10, physDamage: 0, eleDamage: 0, visualOnly: false,
      element: 'physical', colorHex: '#fb7185', coreHex: '#0f172a',
      spriteKey: '', packKey: '', bossId: '', attackId: '',
      angle: 0, spin: 0, cellW: 0, cellH: 0,
      lifeFrames: 0, maxLifeFrames: 180, maxRangePx: 0, traveledPx: 0,
      pierceLeft: 0, bounceLeft: 0,
      homing: false, splitOnImpact: false, explodeRadius: 0,
      statusEffect: '', statusFrames: 120, isOhk: false,
      shatterOnEnd: false, shatterRadius: 0, shatterDamage: 0,
      isFragment: false, fragmentIndex: 0,
      boomerangAtFrame: 0, casterEntityId: 0, returnedOnce: false, straightReturn: false,
      bungeeTurnsLeft: 0, bungeeLegRange: 260, bungeeLegTraveled: 0, bungeeFixedSign: 0,
      bungeePath: null,
      orbitCasterId: 0, orbitRadius: 0, orbitAngle: 0, orbitSpeed: 0.055, orbitPhase: 0, orbitHoverFrames: 0, orbitMode: false, orbitCenterX: 0, orbitCenterY: 0,
      hookPullCasterId: 0, hookPullMaxFrames: 38, hookLatchedPlayer: false,
      loopAmp: 0, loopFreq: 0.22, loopPhase: 0,
      growRate: 0, maxRadius: 0, hopAmp: 0, hopFreq: 0.24, homingTurnRate: 0,
      plantOnEnd: false, spawnZoneOnEnd: null,
      resolution: ATTACK_RESOLUTION.PROJECTILE, targetSocket: BODY_TARGET_SOCKETS.TORSO,
      elevationZ: 46, strikeThicknessZ: 36, sharedHitMobIds: null,
      lastHitId: -1, isCrit: false, isDeadly: false, isSpecial: false, isDropSkill: false,
      weaponType: '', dropComboKey: '', secondaryAura: '', aoeOnExpire: false,
      prevX: 0, prevY: 0, travelAngle: 0,
      trailX: null, trailY: null, trailHead: 0, trailCount: 0,
      targetingPolicy: TARGETING_POLICIES.FIXED_LOCK,
      aoeCausality: AOE_CAUSALITY.LAUNCHED_PROJECTILE,
      trajectoryId: '',
      wz: 0, muzzleOffX: 0, muzzleOffY: 0, channelSlot: '',
    });
  }

  const hitboxes = [];
  for (let i = 0; i < ENGINE_CONSTANTS.POOL_HITBOXES_MAX; i++) {
    hitboxes.push({
      active: false, id: i + 1, owner: 'enemy', sourceEntityId: 0, isCommitted: false,
      shape: { kind: 'circle', x: 0, y: 0, radius: 60, angle: 0, halfW: 40, halfH: 40, rx: 40, ry: 40, innerRadius: 0, outerRadius: 60, halfAngle: Math.PI, length: 120, x2: 0, y2: 0, segments: null, elevationZ: undefined, strikeThicknessZ: undefined, isPhysicalHitbox: false },
      phase: 'windup_track', elapsedFrames: 0, lockFrame: 24, activeStartFrame: 40, activeEndFrame: 52, totalFrames: 64,
      damage: 18, physDamage: 0, eleDamage: 0, visualOnly: false, element: 'physical', isOhk: false, label: '',
      statusEffect: '', statusFrames: 120, bossId: '', attackId: '',
      resolution: ATTACK_RESOLUTION.SWEPT_MELEE, targetSocket: BODY_TARGET_SOCKETS.TORSO, contactSource: '',
      didHitPlayer: false, didGrazePlayer: false, hitMobIds: [], sharedHitMobIds: null, trackPlayer: true,
      followBossMotion: false, followCaster: false, usesCustomSweptStations: false, hitMarkers: new Set(), weaponReachPx: 0, chargeSpanPx: 0, isHoneyBearA01: false, honeybearA01: null, isWobbleA01: false, wobbleA01: null, roninA01: null, sweptHitboxes: null, floorWarningProjection: null, notifyState: null, lastBeatIndex: 0,
      originLockX: 0, originLockY: 0, lockedAngle: 0,
      telegraphX: NaN, telegraphY: NaN, telegraphX2: NaN, telegraphY2: NaN,
      zoneOffsetX: 0, zoneOffsetY: 0, zoneIsBossAnchored: false,
      rayAngleOffset: 0, telegraphSource: '', projectileIndex: -1, projectileTotal: 0,
      isProtectedBenchmark: false, isThrowCorridor: false, throwMaxRangePx: 0,
      isPerpWall: false, perpHalfLen: 115, isBungeeLeg2: false, bungeeLegIdx: 1, bungeeLeg1Len: 260, bungeeLeg2Len: 210, bungeeTurnSign: 1,
      startOffsetPx: 0,
      isFrostA04Wall: false, circleCenterTrack: false,
      isFrostA06Spire: false, spireStep: 0, spireRangePx: 0,
      telegraphIndex: -1, telegraphTotal: 0,
      targetingPolicy: TARGETING_POLICIES.FIXED_LOCK,
      aoeCausality: AOE_CAUSALITY.LAUNCHED_PROJECTILE,
    });
  }

  const particles = [];
  for (let i = 0; i < ENGINE_CONSTANTS.POOL_PARTICLES_MAX; i++) {
    particles.push({
      active: false, x: 0, y: 0, vx: 0, vy: 0,
      wz: 0, vz: 0, gravity: 0, gridSnapPx: 0,
      mode: 0, targetX: 0, targetY: 0, targetZ: 0,
      size: 3, glyph: '', colorHex: '#38bdf8', life: 0, maxLife: 20, drag: 0.92,
    });
  }

  const floatTexts = [];
  for (let i = 0; i < ENGINE_CONSTANTS.POOL_FLOAT_TEXT_MAX; i++) {
    floatTexts.push({ active: false, x: 0, y: 0, vy: -1.1, text: '', colorHex: '#f8fafc', scale: 1, life: 0, maxLife: 42 });
  }

  const viewW = options.viewW || ENGINE_CONSTANTS.VIEWPORT_W || 1280;
  const viewH = options.viewH || ENGINE_CONSTANTS.VIEWPORT_H || 760;
  const startPlayerX = arenaW * 0.5;
  const startPlayerY = arenaH >= 1200 ? Math.round(arenaH * 0.5 + 170) : Math.round(arenaH * 0.72);
  const startCamX = Math.max(0, Math.min(Math.max(0, arenaW - viewW), startPlayerX - viewW * 0.5));
  const startCamY = Math.max(0, Math.min(Math.max(0, arenaH - viewH), startPlayerY - viewH * 0.5));
  const initialObstacles = generateBiomeObstacles(options.biomeId || 'obsidian_courtyard', arenaW, arenaH, options.seed || 1);
  const initialEcosystemProps = generateBiomeEcosystemProps(options.biomeId || 'obsidian_courtyard', arenaW, arenaH, options.seed || 1, {
    obstacles: initialObstacles,
    heroSpawn: { x: startPlayerX, y: startPlayerY },
  });

  return {
    arenaW,
    arenaH,
    viewW,
    viewH,
    marginX: ENGINE_CONSTANTS.ARENA_MARGIN_X,
    marginY: ENGINE_CONSTANTS.ARENA_MARGIN_Y,
    camera: {
      x: startCamX,
      y: startCamY,
      viewW,
      viewH,
    },
    obstacles: initialObstacles,
    ecosystemProps: initialEcosystemProps,
    tick: 0,
    ngPlus: options.ngPlus || 0,
    hitstopFrames: 0,
    rejectedProjectileCount: 0,
    peakPlayerProjectiles: 0,
    peakEnemyProjectiles: 0,
    droppedPlayerProjectiles: 0,
    droppedEnemyProjectiles: 0,
    totalPlayerProjectilesSpawned: 0,
    totalEnemyProjectilesSpawned: 0,
    channelFireCounts: { dropSkill: 0, item1: 0, item2: 0, sig1: 0, sig2: 0, sig3: 0 },
    trauma: 0,
    shakeOffsetX: 0,
    shakeOffsetY: 0,
    rngStreams: options.rngStreams || null,
    rng: options.rng || options.rngStreams?.combat?.next || createSeededRng(options.seed || 0x4b495a55),
    fxRng: options.fxRng || options.rngStreams?.fx?.next || null,
    events: [],
    player: {
      id: 1,
      heroBase: options.heroBase || 'sev',
      characterName: options.characterName || getHeroDisplayName(options.heroBase),
      appearance: options.appearance ? { ...options.appearance } : null,
      heroForm: 'base',
      x: startPlayerX,
      y: startPlayerY,
      vx: 0,
      vy: 0,
      facingDir: 'N',
      aimAngle: -Math.PI / 2,
      facingRad: -Math.PI / 2,
      hullClass: STANDARD_HULL_CLASSES.HERO.id,
      collisionRadius: STANDARD_HULL_CLASSES.HERO.collisionRadius,
      boundRadius: STANDARD_HULL_CLASSES.HERO.boundRadius,
      hurtboxRadius: 15,
      hp: 200,
      maxHp: 200,
      shieldHp: 0,
      maxShieldHp: 0,
      invulnFrames: 0,
      grazeInvulnFrames: 0,
      dashActiveFrames: 0,
      dashDirX: 0,
      dashDirY: -1,
      dashCooldownFrames: 0,
      dashCharges: 1,
      dashRechargeFrames: 0,
      framesSinceLastDash: 999,
      attackCooldownFrames: 0,
      itemAttackCooldowns: [0, 0],
      signatureCooldownFrames: 0,
      sigCooldowns: [0, 0, 0],
      autoSignaturesCast: 0,
      dropSkillCooldownFrames: 0,
      potionCharges: 3,
      maxPotionCharges: 3,
      potionCooldownFrames: 0,
      pose: 'idle',
      poseFrames: 0,
      animTime: 0,
      walkCyclePhase: 0,
      attackAnimDuration: 10,
      dashTrail: [],
      equipment: options.equipment || { leftHand: null, rightHand: null, neck: null },
      hitFlashFrames: 0,
      chillFrames: 0,
      slowFrames: 0,
      slowMult: 1,
      rootFrames: 0,
      burnFrames: 0,
      burnTickDmg: 0,
      burnTickCd: 0,
      poisonFrames: 0,
      poisonTickDmg: 0,
      poisonTickCd: 0,
      isDead: false,
      deadX: 0,
      deadY: 0,
      deadPose: 'dead',
      kills: 0,
      comboCount: 0,
      comboDecayFrames: 0,
      specialCooldowns: {},
      dropSkillSlotA: null,
      dropSkillSlotB: null,
      dropSlots: null,
      dropCooldown: 0,
      dropMoveSpeedMult: 1,
      dropMoveSpeedFrames: 0,
      dropSkillLockA: false,
      dropSkillLockB: false,
      secondarySpringState: createSecondarySpringState(),
      stats: {
        baseDmgMin: 9, baseDmgMax: 15, baseFrames: 24, weaponType: 'Fist', element: 'physical',
        edmgPct: 0, flatDmg: 0, flatEle: 0, eleDmgPct: 0, fireRatePct: 0, projSpeedPct: 0,
        critChancePct: 8, critDmgPct: 0, deadlyChancePct: 0, cdrPct: 0, armorMitigationPct: 0,
        flatDr: 0, moveSpeedPct: 0, maxHpBonus: 0, pierce: 0, bounce: 0, multiShot: 1,
        lifeOnKill: 0, leechPct: 0, thorns: 0, magicFindPct: 0, goldFindPct: 0, sigDmgPct: 0, sigCdrPct: 0, sigBonusTier: 0, executePct: 0, dashChargeMax: 1,
        sigStarMult: 0, starMult: 1, chillResistPct: 0,
      },
    },
    enemies: [],
    zones: [],
    missingCanonicalAssets: [],
    groundDrops: [],
    dropPickups: [],
    absorbingDropRelics: [],
    citadelProps: [],
    secretObjects: [],
    ascendingSouls: [],
    debugShowHulls: Boolean(options.debugShowHulls),
    recordSimInput: Boolean(options.recordSimInput),
    simInputLog: createSimInputLog(600),
    lastStateHash: '00000000',
    secrets: {
      signsCollected: [],
      feathers: 0,
      stones: 0,
      jaminaFound: false,
      gatekeeperArmed: false,
      gatekeeperSpawned: false,
      gatekeeperCleared: false,
      stormTriggered: false,
      stormCleared: false,
      porkKingArmed: false,
      porkKingTriggered: false,
      porkKingCleared: false,
    },
    spaceInvaders: {
      active: false,
      unlocked: false,
      score: 0,
      waveNum: 1,
      invaders: [],
      fallingRelics: [],
    },
    pools: { projectiles, hitboxes, particles, floatTexts },
    input: { up: false, down: false, left: false, right: false, fire: false, aimX: startPlayerX, aimY: startPlayerY - 220, useCursorAim: true },
    inputBuffer: createInputBufferState(),
    activeKmap: options.kmap ? normalizeKmap(options.kmap) : null,
    triggerRuntime: options.kmap ? createTriggerRuntimeState(options.kmap) : null,
    triggerHooks: options.triggerHooks || null,
    bannerText: '',
    bannerColorHex: '#fbbf24',
    bannerFrames: 0,
    cinematicMode: null,
    openedGates: Object.create(null),
    lightingOverrides: Object.create(null),
    modifierPool: createStandardCombatModifierPool(),
    effectRuntime: createEffectRuntime(64),
  };
}

function createStandardCombatModifierPool() {
  const pool = createModifierPool(256);
  registerModifierDef(pool, { id: 'stun', stateMask: MOD_STATE_FLAGS.STUNNED, durationFrames: 60, priority: 10 });
  registerModifierDef(pool, { id: 'invulnerable', stateMask: MOD_STATE_FLAGS.INVULNERABLE, durationFrames: 45, priority: 20 });
  registerModifierDef(pool, { id: 'phasing', stateMask: MOD_STATE_FLAGS.PHASING, durationFrames: 60, priority: 5 });
  registerModifierDef(pool, { id: 'rooted', stateMask: MOD_STATE_FLAGS.ROOTED, durationFrames: 90, priority: 8 });
  registerModifierDef(pool, { id: 'haste', stateMask: MOD_STATE_FLAGS.HASTED, durationFrames: 180, speedMult: 1.25 });
  registerModifierDef(pool, { id: 'enrage', stateMask: MOD_STATE_FLAGS.ENRAGED, durationFrames: 360, damageMult: 1.22, speedMult: 1.15 });
  registerModifierDef(pool, { id: 'cinematic_lock', stateMask: MOD_STATE_FLAGS.CINEMATIC_LOCK | MOD_STATE_FLAGS.INVULNERABLE, durationFrames: 180, priority: 99 });
  registerModifierDef(pool, { id: 'unstoppable', stateMask: MOD_STATE_FLAGS.UNSTOPPABLE, durationFrames: 120, priority: 30 });
  return pool;
}

export function applyCombatModifier(state, entityId, modifierId, durationFrames = undefined, opts = null) {
  if (!state?.modifierPool || !modifierId) return -1;
  return applyModifier(state.modifierPool, entityId | 0, modifierId, durationFrames !== undefined ? { ...opts, durationFrames } : opts, state);
}

export function applyKmapToCombatState(state, rawKmap, opts = {}) {
  if (!state || !rawKmap) return null;
  const kmap = normalizeKmap(rawKmap);
  state.arenaW = kmap.arenaW;
  state.arenaH = kmap.arenaH;
  state.activeKmap = kmap;
  state.triggerRuntime = createTriggerRuntimeState(kmap);
  if (opts.triggerHooks) state.triggerHooks = opts.triggerHooks;

  // Convert .kmap.json obstacles into combat_engine obstacle entries
  const mappedObs = [];
  for (let i = 0; i < kmap.obstacles.length; i++) {
    const o = kmap.obstacles[i];
    mappedObs.push({
      id: o.id,
      kind: o.kind || 'pillar',
      x: o.x,
      y: o.y,
      radius: o.radius || 38,
      blocksMovement: o.blocksMovement !== false,
      blocksProjectiles: o.blocksProjectiles !== false,
      destructible: false,
      hp: 9999,
      maxHp: 9999,
    });
  }
  state.obstacles = mappedObs;

  // Move player to designated player spawn if present
  const pSpawn = kmap.spawns.find((s) => s.kind === 'player');
  if (pSpawn && state.player) {
    state.player.x = Math.max(state.marginX + 32, Math.min(state.arenaW - state.marginX - 32, pSpawn.x));
    state.player.y = Math.max(state.marginY + 32, Math.min(state.arenaH - state.marginY - 32, pSpawn.y));
    snapCameraToPlayer(state);
  }
  return kmap;
}

export function snapCameraToPlayer(state) {
  if (!state || !state.player) return;
  const viewW = state.viewW || ENGINE_CONSTANTS.VIEWPORT_W || 1280;
  const viewH = state.viewH || ENGINE_CONSTANTS.VIEWPORT_H || 760;
  const maxCamX = Math.max(0, (state.arenaW || viewW) - viewW);
  const maxCamY = Math.max(0, Math.round((state.arenaH || viewH) * FLOOR_SQUASH) - viewH);
  if (!state.camera) state.camera = { x: 0, y: 0, viewW, viewH };
  state.camera.viewW = viewW;
  state.camera.viewH = viewH;
  state.camera.x = Math.max(0, Math.min(maxCamX, state.player.x - viewW * 0.5));
  state.camera.y = Math.max(0, Math.min(maxCamY, state.player.y * FLOOR_SQUASH - viewH * 0.5));
}

export function resetCombatInputs(state) {
  if (!state) return;
  state.input.up = false;
  state.input.down = false;
  state.input.left = false;
  state.input.right = false;
  state.input.fire = false;
}

export function getEffectiveDropSkillState(state) {
  const p = state?.player;
  if (!p) return { hasAny: false, isCombo: false, reachPx: DROP_SKILL_RADIUS_RULES.BASE_ORB_RADIUS, combo: null, fullSpec: null, orbitCount: 0 };
  const slotsArr = Array.isArray(p.dropSlots) ? p.dropSlots : null;
  const a = p.dropSkillSlotA || (slotsArr ? slotsArr[0] || null : null);
  const b = p.dropSkillSlotB || (slotsArr ? slotsArr[1] || null : null);
  const combo = (a || b) ? resolveDropComboSpec(a, b) : null;
  const fullSpec = (a || b) ? resolveFullDropSkillSpec(a, b) : null;
  const isCombo = Boolean(a && b);
  const reachPx = (a || b) ? DROP_SKILL_RADIUS_RULES.COMBO_RADIUS : DROP_SKILL_RADIUS_RULES.BASE_ORB_RADIUS;
  const orbitCount = Math.min(DROP_SKILL_RADIUS_RULES.ORBIT_COUNT_MAX, (a ? 1 : 0) + (b ? 1 : 0) + (isCombo ? 1 : 0));
  return { hasAny: Boolean(a || b), isCombo, reachPx, combo, fullSpec, orbitCount };
}

export function equipDropSkill(state, skillId, slotPref = 'auto') {
  const p = state?.player;
  if (!p) return { ok: false, combo: null };
  const valid = KIRBY_8_DROP_SKILLS.find((s) => s.id === skillId);
  if (!valid) return { ok: false, combo: null };

  if (slotPref === 'A' && !p.dropSkillLockA) {
    p.dropSkillSlotA = skillId;
  } else if (slotPref === 'B' && !p.dropSkillLockB) {
    p.dropSkillSlotB = skillId;
  } else {
    if (!p.dropSkillSlotA && !p.dropSkillLockA) p.dropSkillSlotA = skillId;
    else if (!p.dropSkillSlotB && !p.dropSkillLockB) p.dropSkillSlotB = skillId;
    else if (!p.dropSkillLockB) p.dropSkillSlotB = skillId;
    else if (!p.dropSkillLockA) p.dropSkillSlotA = skillId;
    else return { ok: false, lockedBoth: true, combo: resolveDropComboSpec(p.dropSkillSlotA, p.dropSkillSlotB) };
  }

  const combo = resolveDropComboSpec(p.dropSkillSlotA, p.dropSkillSlotB);
  spawnFloatText(state, p.x, p.y - 34, combo.isCombo ? `COMBO: ${combo.name}` : `SKILL: ${skillId}`, valid.color, 1.15, 50);
  state.events.push({ type: 'dropSkillEquip', skillId, combo });
  return { ok: true, combo };
}

export function toggleDropSkillLock(state, slot = 'A') {
  const p = state?.player;
  if (!p) return false;
  if (slot === 'A') { p.dropSkillLockA = !p.dropSkillLockA; return p.dropSkillLockA; }
  p.dropSkillLockB = !p.dropSkillLockB;
  return p.dropSkillLockB;
}

export function spawnDropSkillPickup(state, x, y, skillId = null) {
  if (!state?.dropPickups) return null;
  const idx = Math.floor(state.rng() * KIRBY_8_DROP_SKILLS.length);
  const chosen = KIRBY_8_DROP_SKILLS.find((s) => s.id === skillId) || KIRBY_8_DROP_SKILLS[idx] || KIRBY_8_DROP_SKILLS[0];
  if (state.dropPickups.length > 16) state.dropPickups.shift();
  const pk = { x, y, skillId: chosen.id, life: 0, maxLife: 900 };
  state.dropPickups.push(pk);
  return pk;
}

export function seedCitadelExplorationProps(state, wave = 1) {
  if (!state) return [];
  const w = state.arenaW || ENGINE_CONSTANTS.ARENA_W;
  const h = state.arenaH || ENGINE_CONSTANTS.ARENA_H;
  const cx = w * 0.5;
  const cy = h * 0.5;
  const spreadX = Math.min(w * 0.32, 480);
  const spreadY = Math.min(h * 0.28, 300);
  const mx = w >= 1800 ? Math.round(cx - spreadX) : ((state.marginX || 56) + 74);
  const rx = w >= 1800 ? Math.round(cx + spreadX) : (w - (state.marginX || 56) - 74);
  const my = h >= 1200 ? Math.round(cy - spreadY) : ((state.marginY || 64) + 58);
  const by = h >= 1200 ? Math.round(cy + spreadY) : (h - 92);
  const wMod = Math.max(1, Number(wave) || 1);
  const props = [
    {
      id: `prop_cache_${wMod}`,
      kind: 'cracked_cache',
      label: 'Cracked Ashlar Cache',
      x: mx,
      y: my,
      radius: 22,
      triggered: false,
      triggerElements: ['fire'],
      triggerSkills: ['FIRE', 'BOMB'],
      cooldown: 0,
    },
    {
      id: `prop_vent_${wMod}`,
      kind: 'ember_vent',
      label: 'Sealed Ember Vent',
      x: rx,
      y: my,
      radius: 22,
      triggered: false,
      triggerElements: ['ice'],
      triggerSkills: ['ICE'],
      cooldown: 0,
    },
    {
      id: `prop_pylon_${wMod}`,
      kind: 'rune_pylon',
      label: 'Citadel Rune Pylon',
      x: mx,
      y: by,
      radius: 22,
      triggered: false,
      triggerElements: ['lightning', 'physical'],
      triggerSkills: ['PIERCE', 'RAPID'],
      cooldown: 0,
    },
    {
      id: `prop_mirror_${wMod}`,
      kind: 'shard_mirror',
      label: 'Astral Prism Mirror',
      x: rx,
      y: by,
      radius: 22,
      triggered: false,
      triggerElements: ['void', 'poison'],
      triggerSkills: ['SPLIT', 'HOMING', 'TRI'],
      cooldown: 0,
    },
  ];
  state.citadelProps = props;
  return props;
}

export function spawnAscendingSoul(state, x, y, large = false, colorHex = '#38bdf8') {
  if (!state?.ascendingSouls) return;
  if (state.ascendingSouls.length > 24) state.ascendingSouls.shift();
  state.ascendingSouls.push({
    x,
    y,
    vy: large ? -1.4 : -2.1,
    heightPx: large ? 130 : 70,
    large,
    colorHex,
    life: 0,
    maxLife: large ? 90 : 48,
  });
}

export const PARTICLE_MODES = Object.freeze({
  BALLISTIC: 0,
  INWARD_WINDUP: 1,
  GROUND_BURN: 2,
  DUST_WAKE: 3,
  RADIAL_SHATTER: 4,
});

const PARTICLE_MODE_BY_NAME = Object.freeze({
  ballistic: PARTICLE_MODES.BALLISTIC,
  inward_windup: PARTICLE_MODES.INWARD_WINDUP,
  ground_burn: PARTICLE_MODES.GROUND_BURN,
  dust_wake: PARTICLE_MODES.DUST_WAKE,
  radial_shatter: PARTICLE_MODES.RADIAL_SHATTER,
});

export const DEFAULT_CUSTOM_PARTICLE_PRESETS = Object.freeze({
  windup_inward_ember: {
    id: 'windup_inward_ember',
    label: 'Inward Ember Charge',
    behavior: 'inward_windup',
    socket: 'WEAPON_TIP_R',
    gridSnapPx: 4,
    count: 14,
    radiusPx: 46,
    lifeFrames: 18,
    glyphs: ['✦', '*', '+', '.'],
    colorHex: '#f97316',
    secondaryHex: '#fef08a',
    wzBase: 22,
    vzMin: -0.3,
    vzMax: 0.6,
    gravity: 0,
  },
  slam_dust_wake: {
    id: 'slam_dust_wake',
    label: 'Seismic Dust Wake',
    behavior: 'dust_wake',
    socket: 'GROUND_ANCHOR',
    gridSnapPx: 4,
    count: 18,
    radiusPx: 54,
    lifeFrames: 24,
    glyphs: ['▒', '░', '.', ','],
    colorHex: '#cbd5e1',
    secondaryHex: '#94a3b8',
    wzBase: 0,
    vzMin: 0.9,
    vzMax: 2.2,
    gravity: 0.12,
  },
  ground_burn_scorch: {
    id: 'ground_burn_scorch',
    label: 'Ground Burn Cinders',
    behavior: 'ground_burn',
    socket: 'GROUND_ANCHOR',
    gridSnapPx: 4,
    count: 16,
    radiusPx: 40,
    lifeFrames: 26,
    glyphs: ['^', '*', ':', '.'],
    colorHex: '#ef4444',
    secondaryHex: '#facc15',
    wzBase: 2,
    vzMin: 0.4,
    vzMax: 1.4,
    gravity: -0.02,
  },
  crystal_radial_shatter: {
    id: 'crystal_radial_shatter',
    label: 'Radial Crystal Shatter',
    behavior: 'radial_shatter',
    socket: 'WEAPON_TIP_R',
    gridSnapPx: 4,
    count: 16,
    radiusPx: 28,
    lifeFrames: 20,
    glyphs: ['◆', '✦', '/', '.'],
    colorHex: '#38bdf8',
    secondaryHex: '#e0f2fe',
    wzBase: 16,
    vzMin: 1.2,
    vzMax: 2.8,
    gravity: 0.16,
  },
});

export function spawnParticle(state, x, y, vx, vy, colorHex = '#38bdf8', size = 3, maxLife = 20, glyph = '', opts = null) {
  const pool = state?.pools?.particles;
  if (!pool) return null;
  for (let i = 0; i < pool.length; i++) {
    const p = pool[i];
    if (!p.active) {
      p.active = true; p.x = x; p.y = y; p.vx = vx; p.vy = vy;
      p.wz = opts && Number.isFinite(opts.wz) ? opts.wz : 0;
      p.vz = opts && Number.isFinite(opts.vz) ? opts.vz : 0;
      p.gravity = opts && Number.isFinite(opts.gravity) ? opts.gravity : 0;
      p.gridSnapPx = opts && Number.isFinite(opts.gridSnapPx) ? Math.max(0, opts.gridSnapPx) : 0;
      p.mode = opts && Number.isFinite(opts.mode) ? opts.mode : PARTICLE_MODES.BALLISTIC;
      p.targetX = opts && Number.isFinite(opts.targetX) ? opts.targetX : x;
      p.targetY = opts && Number.isFinite(opts.targetY) ? opts.targetY : y;
      p.targetZ = opts && Number.isFinite(opts.targetZ) ? opts.targetZ : p.wz;
      p.colorHex = colorHex; p.size = size; p.glyph = glyph;
      p.life = 0; p.maxLife = maxLife;
      p.drag = opts && Number.isFinite(opts.drag) ? opts.drag : 0.92;
      return p;
    }
  }
  return null;
}

export function emitParticlePreset(state, presetSpec, originWx, originWy, originWz = 0, opts = null) {
  if (!state?.pools?.particles || !presetSpec) return 0;
  const rng = typeof state.rng === 'function' ? state.rng : Math.random;
  const mode = PARTICLE_MODE_BY_NAME[presetSpec.behavior] ?? PARTICLE_MODES.BALLISTIC;
  const count = Math.max(1, Math.min(36, Math.round(Number(presetSpec.count) || 12)));
  const radius = Math.max(4, Number(presetSpec.radiusPx) || 36);
  const lifeFrames = Math.max(4, Math.min(90, Math.round(Number(presetSpec.lifeFrames) || 20)));
  const gridSnapPx = Math.max(0, Math.min(16, Math.round(Number(presetSpec.gridSnapPx ?? 4))));
  const glyphs = Array.isArray(presetSpec.glyphs) && presetSpec.glyphs.length > 0 ? presetSpec.glyphs : ['*', '+', '.'];
  const c1 = presetSpec.colorHex || '#f97316';
  const c2 = presetSpec.secondaryHex || '#fef08a';
  const wzBase = Number.isFinite(opts?.wz) ? opts.wz : (Number(presetSpec.wzBase) || originWz || 0);
  const vzMin = Number.isFinite(presetSpec.vzMin) ? presetSpec.vzMin : 0.2;
  const vzMax = Number.isFinite(presetSpec.vzMax) ? presetSpec.vzMax : 1.4;
  const gravity = Number.isFinite(presetSpec.gravity) ? presetSpec.gravity : (mode === PARTICLE_MODES.RADIAL_SHATTER || mode === PARTICLE_MODES.DUST_WAKE ? 0.14 : 0);

  let spawned = 0;
  for (let i = 0; i < count; i++) {
    const ang = (Math.PI * 2 * i) / count + (rng() - 0.5) * 0.35;
    const glyph = glyphs[i % glyphs.length];
    const color = i % 2 === 0 ? c1 : c2;
    const vz = vzMin + rng() * Math.max(0.01, vzMax - vzMin);

    let sx = originWx;
    let sy = originWy;
    let vx = 0;
    let vy = 0;
    let sz = wzBase;

    if (mode === PARTICLE_MODES.INWARD_WINDUP) {
      const dist = radius * (0.7 + rng() * 0.45);
      sx = originWx + Math.cos(ang) * dist;
      sy = originWy + Math.sin(ang) * dist;
      sz = Math.max(0, wzBase + (rng() - 0.5) * 14);
      vx = ((originWx - sx) / lifeFrames) * 0.9;
      vy = ((originWy - sy) / lifeFrames) * 0.9;
    } else if (mode === PARTICLE_MODES.GROUND_BURN) {
      const dist = radius * Math.sqrt(rng());
      sx = originWx + Math.cos(ang) * dist;
      sy = originWy + Math.sin(ang) * dist;
      sz = 0;
      vx = (rng() - 0.5) * 0.6;
      vy = (rng() - 0.5) * 0.6;
    } else if (mode === PARTICLE_MODES.DUST_WAKE) {
      const sp = 1.6 + rng() * 2.4;
      sx = originWx + Math.cos(ang) * (radius * 0.25);
      sy = originWy + Math.sin(ang) * (radius * 0.25);
      sz = 0;
      vx = Math.cos(ang) * sp;
      vy = Math.sin(ang) * sp;
    } else {
      const sp = 2.2 + rng() * 3.4;
      vx = Math.cos(ang) * sp;
      vy = Math.sin(ang) * sp;
    }

    const pt = spawnParticle(state, sx, sy, vx, vy, color, 3.5, lifeFrames, glyph, {
      wz: sz,
      vz,
      gravity,
      drag: mode === PARTICLE_MODES.INWARD_WINDUP ? 0.96 : 0.91,
      gridSnapPx,
      mode,
      targetX: originWx,
      targetY: originWy,
      targetZ: wzBase,
    });
    if (pt) spawned++;
  }
  return spawned;
}

export function spawnFloatText(state, x, y, text, colorHex = '#f8fafc', scale = 1, maxLife = 42) {
  const pool = state.pools.floatTexts;
  for (let i = 0; i < pool.length; i++) {
    const ft = pool[i];
    if (!ft.active) {
      ft.active = true; ft.x = x; ft.y = y; ft.vy = -1.05;
      ft.text = String(text); ft.colorHex = colorHex; ft.scale = scale;
      ft.life = 0; ft.maxLife = maxLife;
      return ft;
    }
  }
  return null;
}

export function spawnAttackZone(state, cfg) {
  if (!state?.zones) state.zones = [];
  if (state.zones.length >= 42) state.zones.shift();
  const z = {
    id: (state.tick || 0) * 100 + state.zones.length + 1,
    kind: cfg.kind || 'hazard_circle',
    bossId: cfg.bossId || null,
    attackId: cfg.attackId || null,
    packKey: cfg.packKey || null,
    spriteKey: cfg.spriteKey || null,
    x: cfg.x || 0,
    y: cfg.y || 0,
    x2: cfg.x2 || cfg.x || 0,
    y2: cfg.y2 || cfg.y || 0,
    radius: cfg.radius || 80,
    damage: cfg.damage ?? 10,
    tickInterval: cfg.tickInterval || 30,
    lifeFrames: 0,
    maxLifeFrames: cfg.maxLifeFrames || 180,
    warmupFrames: cfg.warmupFrames || 0,
    statusEffect: cfg.statusEffect || null,
    statusFrames: cfg.statusFrames || 90,
    colorHex: cfg.colorHex || '#38bdf8',
    rotOffset: cfg.rotOffset || 0,
    rotSpeed: cfg.rotSpeed || 0,
    pushSign: cfg.pushSign || 0,
    suitColor: cfg.suitColor || '#f43f5e',
    visualOnly: Boolean(cfg.visualOnly),
    hitOnce: Boolean(cfg.hitOnce),
    didHit: false,
    resolution: cfg.resolution || (cfg.hitOnce ? ATTACK_RESOLUTION.GROUND_AOE : ATTACK_RESOLUTION.PERSISTENT_FIELD),
    targetSocket: cfg.targetSocket || BODY_TARGET_SOCKETS.GROUND,
    elevationZ: typeof cfg.elevationZ === 'number' ? cfg.elevationZ : 10,
    strikeThicknessZ: typeof cfg.strikeThicknessZ === 'number' ? cfg.strikeThicknessZ : 24,
    blocksMovement: Boolean(cfg.blocksMovement),
    spireIndex: cfg.spireIndex || 0,
  };
  state.zones.push(z);
  return z;
}

export function applyStatusToPlayer(state, status, durationFrames = 120, srcX = null, srcY = null) {
  const p = state?.player;
  if (!p || !status || p.hp <= 0) return;
  if (status === 'CHILL') {
    p.chillFrames = Math.max(p.chillFrames || 0, durationFrames);
  } else if (status === 'SLOW' || status === 'HONEYED') {
    p.slowFrames = Math.max(p.slowFrames || 0, durationFrames);
    p.slowMult = status === 'HONEYED' ? 0.62 : 0.58;
  } else if (status === 'ROOT') {
    p.rootFrames = Math.max(p.rootFrames || 0, Math.min(90, durationFrames));
    spawnFloatText(state, p.x, p.y - 28, 'ROOTED!', '#f472b6', 1.0, 32);
  } else if (status === 'BURN') {
    p.burnFrames = Math.max(p.burnFrames || 0, durationFrames);
    p.burnTickDmg = Math.max(p.burnTickDmg || 0, 5);
  } else if (status === 'POISON') {
    p.poisonFrames = Math.max(p.poisonFrames || 0, durationFrames);
    p.poisonTickDmg = Math.max(p.poisonTickDmg || 0, 4);
    spawnFloatText(state, p.x, p.y - 28, 'POISONED!', '#4ade80', 0.95, 28);
  } else if (status === 'PUSH' || status === 'PULL') {
    const refEnemy = (srcX == null || srcY == null) ? getNearestEnemy(state, p.x, p.y) : null;
    const ox = srcX != null ? srcX : (refEnemy?.x ?? state.arenaW * 0.5);
    const oy = srcY != null ? srcY : (refEnemy?.y ?? state.arenaH * 0.5);
    const dx = p.x - ox;
    const dy = p.y - oy;
    const dist = Math.hypot(dx, dy) || 1;
    const dirSign = status === 'PUSH' ? 1 : -1;
    const shiftPx = status === 'PUSH' ? 52 : Math.min(64, Math.max(16, dist * 0.35));
    p.x += (dx / dist) * shiftPx * dirSign;
    p.y += (dy / dist) * shiftPx * dirSign;
    clampToArena(state, p, 24);
    spawnFloatText(state, p.x, p.y - 28, status === 'PUSH' ? 'KNOCKBACK!' : 'PULLED!', '#38bdf8', 0.95, 26);
  }
}

export function spawnProjectile(state, cfg) {
  const vCheck = validateFiniteProjectile(cfg, { requireVelocity: true });
  if (!vCheck.ok) {
    state.rejectedProjectileCount = (state.rejectedProjectileCount || 0) + 1;
    return null;
  }
  const pool = state.pools.projectiles;
  const wantOwner = cfg.owner || 'enemy';
  const isPlayerProj = wantOwner === 'player';
  const playerCap = Math.min(pool.length, ENGINE_CONSTANTS.POOL_PROJECTILES_PLAYER_MAX || Math.floor(pool.length / 2));
  // Hard 256/256 partition: player spam [0..255] can NEVER evict or starve boss/enemy spawns [256..511].
  const slotStart = isPlayerProj ? 0 : playerCap;
  const slotEnd = isPlayerProj ? playerCap : pool.length;
  for (let i = slotStart; i < slotEnd; i++) {
    const pr = pool[i];
    if (!pr.active) {
      pr.active = true;
      pr.owner = wantOwner;
      pr.kind = cfg.kind || 'orb';
      pr.x = cfg.x || 0; pr.y = cfg.y || 0;
      pr.vx = cfg.vx || 0; pr.vy = cfg.vy || 0;
      pr.ax = cfg.ax || 0; pr.ay = cfg.ay || 0;
      pr.radius = cfg.radius || 9;
      pr.damage = cfg.damage ?? 10;
      pr.element = cfg.element || 'physical';
      const defaultIsPhys = pr.element === 'physical';
      pr.physDamage = Number.isFinite(cfg.physDamage) ? cfg.physDamage : (defaultIsPhys ? pr.damage : 0);
      pr.eleDamage = Number.isFinite(cfg.eleDamage) ? cfg.eleDamage : (defaultIsPhys ? 0 : pr.damage);
      pr.visualOnly = Boolean(cfg.visualOnly);
      pr.colorHex = cfg.colorHex || (pr.owner === 'enemy' ? '#fb7185' : '#38bdf8');
      pr.coreHex = cfg.coreHex || '#0f172a';
      pr.spriteKey = cfg.spriteKey || '';
      pr.packKey = cfg.packKey || '';
      pr.bossId = cfg.bossId || '';
      pr.attackId = cfg.attackId || '';
      pr.angle = cfg.angle ?? Math.atan2(pr.vy, pr.vx);
      pr.spin = cfg.spin || 0;
      pr.cellW = cfg.cellW || 0;
      pr.cellH = cfg.cellH || 0;
      pr.lifeFrames = 0;
      pr.maxLifeFrames = cfg.maxLifeFrames || 240;
      pr.maxRangePx = cfg.maxRangePx || 0;
      pr.traveledPx = 0;
      pr.pierceLeft = cfg.pierceLeft || 0;
      pr.bounceLeft = cfg.bounceLeft || 0;
      pr.homing = Boolean(cfg.homing);
      pr.splitOnImpact = Boolean(cfg.splitOnImpact);
      pr.explodeRadius = cfg.explodeRadius || 0;
      pr.statusEffect = cfg.statusEffect || '';
      pr.statusFrames = cfg.statusFrames || 120;
      pr.isOhk = Boolean(cfg.isOhk);
      pr.shatterOnEnd = Boolean(cfg.shatterOnEnd);
      pr.shatterRadius = cfg.shatterRadius || 0;
      pr.shatterDamage = cfg.shatterDamage || 0;
      pr.isFragment = Boolean(cfg.isFragment);
      pr.fragmentIndex = cfg.fragmentIndex || 0;
      pr.boomerangAtFrame = cfg.boomerangAtFrame || 0;
      pr.casterEntityId = cfg.casterEntityId || 0;
      pr.returnedOnce = false;
      pr.straightReturn = Boolean(cfg.straightReturn);
      pr.bungeeTurnsLeft = cfg.bungeeTurnsLeft || 0;
      pr.bungeeLegRange = cfg.bungeeLegRange || 260;
      pr.bungeeLegTraveled = 0;
      pr.bungeeFixedSign = cfg.bungeeFixedSign || 0;
      pr.bungeePath = pr.bungeeTurnsLeft > 0 ? [{ x: pr.x, y: pr.y }] : null;
      pr.orbitCasterId = cfg.orbitCasterId || 0;
      pr.orbitRadius = cfg.orbitRadius || 0;
      pr.orbitAngle = cfg.orbitAngle || 0;
      pr.orbitSpeed = cfg.orbitSpeed || 0.055;
      pr.orbitPhase = 0;
      pr.orbitHoverFrames = cfg.orbitHoverFrames || 0;
      pr.orbitMode = false;
      pr.hookPullCasterId = cfg.hookPullCasterId || 0;
      pr.hookPullMaxFrames = cfg.hookPullMaxFrames || 38;
      pr.hookLatchedPlayer = false;
      pr.loopAmp = cfg.loopAmp || 0;
      pr.loopFreq = cfg.loopFreq || 0.22;
      pr.loopPhase = cfg.loopPhase || 0;
      pr.growRate = cfg.growRate || 0;
      pr.maxRadius = cfg.maxRadius || 0;
      pr.hopAmp = cfg.hopAmp || 0;
      pr.hopFreq = cfg.hopFreq || 0.24;
      pr.homingTurnRate = cfg.homingTurnRate || 0;
      pr.plantOnEnd = Boolean(cfg.plantOnEnd);
      pr.spawnZoneOnEnd = cfg.spawnZoneOnEnd || null;
      pr.resolution = cfg.resolution || ATTACK_RESOLUTION.PROJECTILE;
      pr.targetSocket = cfg.targetSocket || BODY_TARGET_SOCKETS.TORSO;
      pr.elevationZ = typeof cfg.elevationZ === 'number' ? cfg.elevationZ : 46;
      pr.strikeThicknessZ = typeof cfg.strikeThicknessZ === 'number' ? cfg.strikeThicknessZ : 36;
      pr.sharedHitMobIds = Array.isArray(cfg.sharedHitMobIds) ? cfg.sharedHitMobIds : null;
      pr.lastHitId = -1;
      pr.isCrit = Boolean(cfg.isCrit);
      pr.isDeadly = Boolean(cfg.isDeadly);
      pr.isSpecial = Boolean(cfg.isSpecial);
      pr.isDropSkill = Boolean(cfg.isDropSkill);
      pr.weaponType = cfg.weaponType || '';
      pr.dropComboKey = cfg.dropComboKey || '';
      pr.secondaryAura = cfg.secondaryAura || '';
      pr.aoeOnExpire = Boolean(cfg.aoeOnExpire);
      pr.prevX = pr.x;
      pr.prevY = pr.y;
      pr.travelAngle = Math.atan2(pr.vy, pr.vx);
      resetProjectileTrailBuffer(pr);
      pushProjectileTrailSample(pr, pr.x, pr.y);
      pr.targetingPolicy = cfg.targetingPolicy || resolveAttackTargetingPolicy(cfg);
      pr.aoeCausality = cfg.aoeCausality || resolveAoeCausality(cfg);
      pr.trajectoryId = cfg.trajectoryId || '';
      pr.wz = typeof cfg.wz === 'number' ? cfg.wz : 0;
      pr.muzzleOffX = cfg.muzzleOffX || 0;
      pr.muzzleOffY = cfg.muzzleOffY || 0;
      pr.channelSlot = cfg.channelSlot || '';
      // Slots [slotStart..i-1] are all active; count only remaining active tail slots.
      let activeInPartition = (i - slotStart) + 1;
      for (let k = i + 1; k < slotEnd; k++) {
        if (pool[k].active) activeInPartition++;
      }
      if (isPlayerProj) {
        state.totalPlayerProjectilesSpawned = (state.totalPlayerProjectilesSpawned || 0) + 1;
        if (activeInPartition > (state.peakPlayerProjectiles || 0)) state.peakPlayerProjectiles = activeInPartition;
      } else {
        state.totalEnemyProjectilesSpawned = (state.totalEnemyProjectilesSpawned || 0) + 1;
        if (activeInPartition > (state.peakEnemyProjectiles || 0)) state.peakEnemyProjectiles = activeInPartition;
      }
      return pr;
    }
  }
  if (isPlayerProj) state.droppedPlayerProjectiles = (state.droppedPlayerProjectiles || 0) + 1;
  else state.droppedEnemyProjectiles = (state.droppedEnemyProjectiles || 0) + 1;
  return null;
}

export function spawnTelegraphHitbox(state, cfg) {
  const pool = state.pools.hitboxes;
  for (let i = 0; i < pool.length; i++) {
    const hb = pool[i];
    if (!hb.active) {
      hb.active = true;
      hb.owner = cfg.owner || 'enemy';
      hb.isCommitted = Boolean(cfg.isCommitted ?? (hb.owner === 'player'));
      hb.sourceEntityId = cfg.sourceEntityId || 0;
      const sh = hb.shape;
      const src = cfg.shape || {};
      sh.kind = src.kind || 'circle';
      sh.x = src.x || 0; sh.y = src.y || 0;
      sh.radius = src.radius || 64; sh.angle = src.angle || 0;
      sh.halfW = src.halfW || 44; sh.halfH = src.halfH || 44;
      sh.rx = src.rx || 48; sh.ry = src.ry || 36;
      sh.innerRadius = src.innerRadius || 0; sh.outerRadius = src.outerRadius || 96;
      sh.halfAngle = src.halfAngle ?? Math.PI; sh.length = src.length || 220;
      sh.exactReach = Boolean(src.exactReach);
      sh.segments = Array.isArray(src.segments) ? src.segments : null;
      sh.isPhysicalHitbox = Boolean(src.isPhysicalHitbox ?? cfg.isPhysicalHitbox);
      const inferredDesc = (cfg.bossId && cfg.attackId)
        ? resolveAttackContractDescriptor(cfg.bossId, cfg.attackId, cfg.spec || null)
        : null;
      const defaultElevZ = typeof src.elevationZ === 'number'
        ? src.elevationZ
        : (typeof cfg.elevationZ === 'number'
            ? cfg.elevationZ
            : (inferredDesc?.strikeElevationZ ?? (sh.kind === 'circle' || sh.kind === 'ring_arc' ? 12 : 46)));
      const defaultThickZ = typeof src.strikeThicknessZ === 'number'
        ? src.strikeThicknessZ
        : (typeof cfg.strikeThicknessZ === 'number'
            ? cfg.strikeThicknessZ
            : (inferredDesc?.strikeThicknessZ ?? (sh.kind === 'circle' || sh.kind === 'ring_arc' ? 26 : 36)));
      sh.elevationZ = defaultElevZ;
      sh.strikeThicknessZ = defaultThickZ;
      if (src.x2 !== undefined && src.y2 !== undefined) {
        sh.x2 = src.x2;
        sh.y2 = src.y2;
      } else if (sh.kind === 'capsule') {
        const effLen = sh.exactReach ? Math.max(4, sh.length - sh.radius) : sh.length;
        sh.x2 = sh.x + Math.cos(sh.angle) * effLen;
        sh.y2 = sh.y + Math.sin(sh.angle) * effLen;
      } else {
        sh.x2 = undefined;
        sh.y2 = undefined;
      }

      hb.phase = 'windup_track';
      hb.elapsedFrames = 0;
      hb.lockFrame = cfg.lockFrame ?? 22;
      hb.activeStartFrame = cfg.activeStartFrame ?? 38;
      hb.activeEndFrame = cfg.activeEndFrame ?? 48;
      hb.totalFrames = cfg.totalFrames ?? 60;
      hb.damage = cfg.damage ?? 20;
      hb.element = cfg.element || 'physical';
      const hbDefaultIsPhys = hb.element === 'physical';
      hb.physDamage = Number.isFinite(cfg.physDamage) ? cfg.physDamage : (hbDefaultIsPhys ? hb.damage : 0);
      hb.eleDamage = Number.isFinite(cfg.eleDamage) ? cfg.eleDamage : (hbDefaultIsPhys ? 0 : hb.damage);
      hb.visualOnly = Boolean(cfg.visualOnly) || hb.damage <= 0;
      hb.isOhk = Boolean(cfg.isOhk);
      hb.label = cfg.label || '';
      hb.statusEffect = cfg.statusEffect || '';
      hb.statusFrames = cfg.statusFrames || 120;
      hb.bossId = cfg.bossId || '';
      hb.attackId = cfg.attackId || '';
      hb.resolution = cfg.resolution || inferredDesc?.resolution || (sh.kind === 'circle' || sh.kind === 'ring_arc' ? ATTACK_RESOLUTION.GROUND_AOE : ATTACK_RESOLUTION.SWEPT_MELEE);
      hb.targetSocket = cfg.targetSocket || inferredDesc?.targetSocket || (hb.resolution === ATTACK_RESOLUTION.GROUND_AOE || hb.resolution === ATTACK_RESOLUTION.PERSISTENT_FIELD ? BODY_TARGET_SOCKETS.GROUND : BODY_TARGET_SOCKETS.TORSO);
      hb.contactSource = cfg.contactSource || inferredDesc?.contactSource || '';
      hb.didHitPlayer = false;
      hb.didGrazePlayer = false;
      hb.hitMobIds.length = 0;
      hb.sharedHitMobIds = Array.isArray(cfg.sharedHitMobIds) ? cfg.sharedHitMobIds : null;
      hb.trackPlayer = cfg.trackPlayer !== false;
      hb.followBossMotion = Boolean(cfg.followBossMotion);
      hb.followCaster = Boolean(cfg.followCaster);
      hb.isHoneyBearA01 = Boolean(cfg.isHoneyBearA01);
      hb.honeybearA01 = null;
      hb.isWobbleA01 = Boolean(cfg.isWobbleA01);
      hb.wobbleA01 = null;
      hb.roninA01 = null;
      hb.usesCustomSweptStations = Boolean(cfg.usesCustomSweptStations || cfg.isHoneyBearA01 || cfg.isWobbleA01);
      if (!hb.hitMarkers) hb.hitMarkers = new Set();
      else hb.hitMarkers.clear();
      hb.sweptHitboxes = null;
      hb.floorWarningProjection = cfg.floorWarningProjection || null;
      hb.notifyState = null;
      hb.lastBeatIndex = 0;
      hb.weaponReachPx = cfg.weaponReachPx || 0;
      hb.chargeSpanPx = cfg.chargeSpanPx || 0;
      hb.originLockX = sh.x;
      hb.originLockY = sh.y;
      hb.lockedAngle = cfg.lockedAngle ?? sh.angle ?? 0;
      hb.telegraphX = NaN;
      hb.telegraphY = NaN;
      hb.telegraphX2 = NaN;
      hb.telegraphY2 = NaN;
      hb.zoneOffsetX = cfg.zoneOffsetX || 0;
      hb.zoneOffsetY = cfg.zoneOffsetY || 0;
      hb.zoneIsBossAnchored = Boolean(cfg.zoneIsBossAnchored);
      hb.rayAngleOffset = cfg.rayAngleOffset || 0;
      hb.telegraphSource = cfg.telegraphSource || '';
      hb.projectileIndex = typeof cfg.projectileIndex === 'number' ? cfg.projectileIndex : -1;
      hb.projectileTotal = typeof cfg.projectileTotal === 'number' ? cfg.projectileTotal : 0;
      hb.isProtectedBenchmark = Boolean(cfg.isProtectedBenchmark);
      hb.isThrowCorridor = Boolean(cfg.isThrowCorridor);
      hb.throwMaxRangePx = cfg.throwMaxRangePx || 0;
      hb.isPerpWall = Boolean(cfg.isPerpWall);
      hb.perpHalfLen = cfg.perpHalfLen || 115;
      hb.isBungeeLeg2 = Boolean(cfg.isBungeeLeg2);
      hb.bungeeLegIdx = cfg.bungeeLegIdx || 1;
      hb.bungeeLeg1Len = cfg.bungeeLeg1Len || 260;
      hb.bungeeLeg2Len = cfg.bungeeLeg2Len || 210;
      hb.bungeeTurnSign = cfg.bungeeTurnSign || 1;
      hb.startOffsetPx = cfg.startOffsetPx || 0;
      hb.isFrostA04Wall = Boolean(cfg.isFrostA04Wall);
      hb.circleCenterTrack = Boolean(cfg.circleCenterTrack);
      hb.isFrostA06Spire = Boolean(cfg.isFrostA06Spire);
      hb.spireStep = cfg.spireStep || 0;
      hb.spireRangePx = cfg.spireRangePx || 0;
      hb.telegraphIndex = typeof cfg.telegraphIndex === 'number' ? cfg.telegraphIndex : -1;
      hb.telegraphTotal = typeof cfg.telegraphTotal === 'number' ? cfg.telegraphTotal : 0;
      hb.targetingPolicy = cfg.targetingPolicy || resolveAttackTargetingPolicy(cfg.spec || cfg);
      hb.aoeCausality = cfg.aoeCausality || resolveAoeCausality(cfg.spec || cfg);
      if (hb.shape.kind === 'capsule' && hb.startOffsetPx > 0) {
        const ang0 = hb.shape.angle || 0;
        const sx0 = hb.shape.x + Math.cos(ang0) * hb.startOffsetPx;
        const sy0 = hb.shape.y + Math.sin(ang0) * hb.startOffsetPx;
        const effLen0 = hb.shape.exactReach
          ? Math.max(4, (hb.shape.length || 240) - hb.startOffsetPx - (hb.shape.radius || 24))
          : (hb.shape.length || 240);
        hb.shape.x = sx0;
        hb.shape.y = sy0;
        hb.shape.x2 = sx0 + Math.cos(ang0) * effLen0;
        hb.shape.y2 = sy0 + Math.sin(ang0) * effLen0;
        hb.originLockX = sx0;
        hb.originLockY = sy0;
      }
      return hb;
    }
  }
  return null;
}

function clampToArena(state, entity, pad = 28) {
  const minX = state.marginX + pad;
  const maxX = state.arenaW - state.marginX - pad;
  const minY = state.marginY + pad;
  const maxY = state.arenaH - 36 - pad;
  if (entity.x < minX) entity.x = minX;
  else if (entity.x > maxX) entity.x = maxX;
  if (entity.y < minY) entity.y = minY;
  else if (entity.y > maxY) entity.y = maxY;
}

export function computePlayerHitDamage(player, dmgMult = 1, isSig = false, rng = null, ngPlus = 0, overrides = null) {
  const rollRng = typeof rng === 'function' ? rng : createSeededRng(0x4b495a55);
  const st = player.stats;
  const minD = Math.max(1, overrides?.baseDmgMin ?? st.baseDmgMin ?? 8);
  const maxD = Math.max(minD, overrides?.baseDmgMax ?? st.baseDmgMax ?? 14);
  const roll = minD + rollRng() * (maxD - minD);
  const edmg = 1 + (st.edmgPct || 0) / 100;
  const channelElement = overrides?.element ?? st.element;
  const isEleChannel = Boolean(channelElement && channelElement !== 'physical');
  const eleMult = 1 + (st.eleDmgPct || 0) / 100;
  const channelSigStar = overrides?.sigStarMult ?? st.sigStarMult ?? 0;
  const sigTierMult = isSig ? calcSignatureBonusTierMult(overrides?.sigBonusTier ?? st.sigBonusTier ?? 0) : 0;
  const sigBonus = isSig ? (1 + (st.sigDmgPct || 0) / 100) * (1 + channelSigStar) * (1 + sigTierMult) : 1;
  // All offensive player channels scale with NG+ unless caller flags ngScaledBaseDmg to prevent double-dipping.
  const ngScale = overrides?.ngScale ?? (overrides?.ngScaledBaseDmg ? 1 : calcNgAutoWeaponScale(ngPlus || 0));
  const commonMult = sigBonus * ngScale * dmgMult;

  const physRaw = (roll + (st.flatDmg || 0)) * edmg;
  const eleRaw = st.flatEle || 0;
  let physPart = isEleChannel ? 0 : physRaw * commonMult;
  let elePart = isEleChannel ? (physRaw + eleRaw) * eleMult * commonMult : eleRaw * eleMult * commonMult;

  const critChance = Math.min(0.75, Math.max(0, (st.critChancePct || 0) / 100));
  const deadlyChance = Math.min(1.0, Math.max(0, (st.deadlyChancePct || 0) / 100));
  // Strict Diablo II mutual exclusion: Critical Strike and Deadly Strike never stack on the same hit.
  const isCrit = rollRng() < critChance;
  const isDeadly = !isCrit && rollRng() < deadlyChance;

  // Zero dead zone: base crit multiplier is 2.0x and every point of critDmgPct adds directly above 2.0x.
  const critMult = isCrit ? (2.0 + Math.max(0, Number(st.critDmgPct) || 0) / 100) : (isDeadly ? 2.0 : 1.0);
  physPart *= critMult;
  elePart *= critMult;

  const physDamage = Math.max(0, Math.round(physPart));
  const eleDamage = Math.max(0, Math.round(elePart));
  const damage = Math.max(1, physDamage + eleDamage);
  return { damage, physDamage, eleDamage, isCrit, isDeadly };
}

export function applyDamageToPlayer(state, rawDmg, srcX = 0, srcY = 0, opts = null) {
  const p = state.player;
  if (p.invulnFrames > 0 || (p.grazeInvulnFrames || 0) > 0 || p.hp <= 0) return 0;

  const armorMit = Math.min(0.75, Math.max(0, (p.stats.armorMitigationPct || 0) / 100));
  const afterArmor = rawDmg * (1 - armorMit);
  const reduced = Math.round(afterArmor - (p.stats.flatDr || 0));
  // Complete flat DR chip absorption: zero damage, zero trauma, zero hitstop, zero i-frames.
  if (reduced <= 0) return 0;
  let finalDmg = reduced;
  if (state.modifierPool && state.modifierPool.activeCount > 0) {
    const modRes = dispatchModifierTakeDamage(state.modifierPool, 0, finalDmg, state);
    if (modRes.blocked) return 0;
    finalDmg = Math.max(0, Math.round(modRes.outDamage));
    if (finalDmg <= 0) return 0;
  }

  let rem = finalDmg;
  let shieldAbsorbedAll = false;
  if (p.shieldHp > 0) {
    const absorbed = Math.min(p.shieldHp, rem);
    p.shieldHp -= absorbed;
    rem -= absorbed;
    if (rem <= 0) shieldAbsorbedAll = true;
  }
  p.hp = Math.max(0, p.hp - rem);
  const pctMaxHp = finalDmg / Math.max(1, p.maxHp || 200);
  const isHeavyHit = Boolean(opts?.isBoss || opts?.isOhk || pctMaxHp >= 0.12);
  if (isHeavyHit) {
    p.invulnFrames = 36;
  } else {
    p.grazeInvulnFrames = Math.max(p.grazeInvulnFrames || 0, 10);
  }
  p.hitFlashFrames = shieldAbsorbedAll ? 4 : Math.max(5, Math.min(12, Math.round(4 + pctMaxHp * 24)));
  if (shieldAbsorbedAll || pctMaxHp < 0.03) {
    state.trauma = Math.min(1, state.trauma + (shieldAbsorbedAll ? 0.04 : Math.min(0.08, pctMaxHp * 2.5)));
  } else {
    const traumaAdd = Math.min(0.55, Math.max(0.08, pctMaxHp * 2.2));
    state.trauma = Math.min(1, state.trauma + traumaAdd);
    const hsFrames = opts?.isOhk ? 5 : (pctMaxHp >= 0.2 ? 4 : (pctMaxHp >= 0.08 ? 3 : 2));
    state.hitstopFrames = Math.max(state.hitstopFrames, hsFrames);
    triggerVisualHitstop(p, hsFrames);
    triggerEntityHitstop(p, hsFrames);
  }
  spawnFloatText(state, p.x, p.y - 24, `-${finalDmg}`, shieldAbsorbedAll ? '#7dd3fc' : '#fb7185', 1.0 + Math.min(0.3, pctMaxHp), 42);
  for (let i = 0; i < 10; i++) {
    const a = state.rng() * Math.PI * 2;
    const sp = 1.5 + state.rng() * 3.5;
    spawnParticle(state, p.x, p.y, Math.cos(a) * sp, Math.sin(a) * sp, shieldAbsorbedAll ? '#38bdf8' : '#f43f5e', 3, 22, '*');
  }
  if (p.hp <= 0) {
    p.isDead = true;
    p.deadX = p.x;
    p.deadY = p.y;
    p.deadPose = 'dead';
    spawnAscendingSoul(state, p.x, p.y - 10, true, '#c9a227');
  }
  if ((p.stats.thorns || 0) > 0 && p.hp > 0) {
    const thornsDmg = Math.max(1, Math.round(p.stats.thorns));
    const target = getNearestEnemy(state, srcX || p.x, srcY || p.y);
    if (target && !target.dead && target.hp > 0 && Math.hypot(target.x - p.x, target.y - p.y) <= 320) {
      applyDamageToEnemy(state, target, thornsDmg, false, false);
      spawnFloatText(state, target.x, target.y - 38, `THORNS ${thornsDmg}`, '#fbbf24', 0.9, 28);
    }
  }
  state.events.push({ type: 'playerHit', damage: finalDmg, x: srcX, y: srcY });
  return finalDmg;
}

export function applyDamageToEnemy(state, enemy, dmg, isCrit = false, isDeadly = false, split = null) {
  if (!enemy || enemy.hp <= 0) return 0;
  const execPct = state.player.stats.executePct || 0;
  let physPart = Number.isFinite(split?.physDamage) ? Math.max(0, split.physDamage) : Math.max(0, dmg);
  let elePart = Number.isFinite(split?.eleDamage) ? Math.max(0, split.eleDamage) : 0;
  // Armor shred exclusively amplifies physical damage — elemental damage bypasses physical armor.
  if ((enemy.armorShredFrames || 0) > 0) {
    physPart *= (enemy.armorShredMult || 1.25);
  }
  let actualDmg = Math.round(physPart + elePart);
  if (execPct > 0 && enemy.hp / enemy.maxHp <= 0.25) {
    actualDmg = Math.round(actualDmg * (1 + execPct / 100));
  }

  enemy.hp = Math.max(0, enemy.hp - actualDmg);
  enemy.hitFlashFrames = 5;

  const txtColor = isDeadly && isCrit ? '#facc15' : isDeadly ? '#f43f5e' : isCrit ? '#fb923c' : '#f8fafc';
  const label = isDeadly && isCrit ? `${actualDmg}!!` : (isCrit || isDeadly ? `${actualDmg}!` : `${actualDmg}`);
  const scale = isDeadly && isCrit ? 1.32 : (isCrit || isDeadly ? 1.15 : 0.95);
  const fxRand = state.fxRng || state.rng;
  spawnFloatText(state, enemy.x + (fxRand() - 0.5) * 18, enemy.y - 26, label, txtColor, scale, 36);

  if (isCrit || isDeadly) {
    state.hitstopFrames = Math.max(state.hitstopFrames, ENGINE_CONSTANTS.HITSTOP_CRIT_FRAMES);
    triggerVisualHitstop(enemy, ENGINE_CONSTANTS.HITSTOP_CRIT_FRAMES);
    triggerEntityHitstop(enemy, ENGINE_CONSTANTS.HITSTOP_CRIT_FRAMES);
    state.trauma = Math.min(1, state.trauma + (isDeadly ? 0.22 : 0.12));
    state.events.push({ type: isDeadly ? 'deadly' : 'crit', x: enemy.x, y: enemy.y });
  } else {
    state.events.push({ type: 'enemyHit', x: enemy.x, y: enemy.y });
  }

  const leech = state.player.stats.leechPct || 0;
  if (leech > 0 && state.player.hp > 0) {
    const heal = Math.max(0, Math.floor((actualDmg * leech) / 100));
    if (heal > 0) state.player.hp = Math.min(state.player.maxHp, state.player.hp + heal);
  }

  if (enemy.hp <= 0) {
    enemy.dead = true;
    state.player.kills++;
    state.player.comboCount++;
    state.player.comboDecayFrames = 240;
    const lok = state.player.stats.lifeOnKill || 0;
    if (lok > 0) state.player.hp = Math.min(state.player.maxHp, state.player.hp + lok);
    spawnAscendingSoul(state, enemy.x, enemy.y - 12, Boolean(enemy.isBoss), enemy.accentHex || '#38bdf8');
    // Law 4 & 5: ONLY the 8 specific skill-bearing mobs drop their exact carried Drop Skill
    // Mixed-squad economy: 22% drop rate on regular skill mobs (inside 18-25% band), 45% on Elites
    const carriedDropSkill = !enemy.isBoss ? getDropSkillForMob(enemy.entityId || enemy.mobId) : null;
    if (carriedDropSkill) {
      const isEliteDropper = Boolean(enemy.isElite || enemy.entityId === 'mob_pig_elite');
      const dropChance = isEliteDropper ? 0.45 : 0.22;
      if (state.rng() < dropChance) {
        spawnDropSkillPickup(state, enemy.x, enemy.y + 8, carriedDropSkill);
      }
    }
    if (enemy.isBoss) {
      state.hitstopFrames = Math.max(state.hitstopFrames, ENGINE_CONSTANTS.HITSTOP_KILL_FRAMES);
      triggerVisualHitstop(enemy, ENGINE_CONSTANTS.HITSTOP_KILL_FRAMES);
      triggerEntityHitstop(enemy, ENGINE_CONSTANTS.HITSTOP_KILL_FRAMES);
      state.trauma = Math.min(1, state.trauma + 0.65);
      state.events.push({ type: 'bossKill', enemyId: enemy.bossId || enemy.id, x: enemy.x, y: enemy.y });
    } else {
      state.events.push({ type: 'mobKill', enemyId: enemy.id, x: enemy.x, y: enemy.y });
      if (enemy.entityId === 'mob_pig_elite' && !state.secrets.porkKingArmed && !state.secrets.porkKingCleared) {
        state.secrets.porkKingArmed = true;
        state.events.push({ type: 'porkKingPortalArmed' });
      }
    }
    for (let i = 0; i < (enemy.isBoss ? 26 : 10); i++) {
      const a = state.rng() * Math.PI * 2;
      const sp = 1.4 + state.rng() * (enemy.isBoss ? 5.2 : 3.2);
      spawnParticle(state, enemy.x, enemy.y, Math.cos(a) * sp, Math.sin(a) * sp, enemy.accentHex || '#facc15', 3.5, 28, '#');
    }
  }
  return actualDmg;
}

function getNearestEnemy(state, x, y) {
  let best = null;
  let bestDist = Infinity;
  for (let i = 0; i < state.enemies.length; i++) {
    const e = state.enemies[i];
    if (e.dead || e.hp <= 0) continue;
    const d = Math.hypot(e.x - x, e.y - y);
    if (d < bestDist) { bestDist = d; best = e; }
  }
  return best;
}

function calcAutoWeaponRangePx(stats) {
  return getCanonicalWeaponRangePx(stats?.weaponType || 'Sword', stats);
}

export function executePlayerMeleeAttack(state, target = null) {
  if (!state?.player) return false;
  const p = state.player;
  if (target && typeof target.x === 'number' && typeof target.y === 'number') {
    p.aimAngle = Math.atan2(target.y - p.y, target.x - p.x);
    p.facingDir = angleToDir8(Math.cos(p.aimAngle), Math.sin(p.aimAngle));
  }
  firePlayerPrimary(state);
  return true;
}

function firePlayerPrimary(state, armIdx = 0) {
  const p = state.player;
  const st = p.stats;
  const speed = 9.2 * (1 + (st.projSpeedPct || 0) / 100);
  const armWeapon = Array.isArray(st.armWeapons) && st.armWeapons[armIdx] ? st.armWeapons[armIdx] : null;
  const wType = armWeapon
    ? armWeapon.weaponType
    : (armIdx === 1 && st.offhandWeaponType ? st.offhandWeaponType : (st.weaponType || 'Fist'));
  const wElem = armWeapon ? armWeapon.element : (st.element || 'physical');
  const maxRangePx = getCanonicalWeaponRangePx(wType, st);
  const eleColorMap = { physical: '#e2e8f0', fire: '#fb923c', ice: '#38bdf8', lightning: '#facc15', poison: '#4ade80', void: '#c084fc' };
  const col = eleColorMap[wElem] || '#38bdf8';

  const ang = p.aimAngle;
  const pBody = resolveEntity25DSpatialBody(p);
  const nearestTarget = getNearestEnemy(state, p.x, p.y);
  const isMelee = isPlayerMeleeWeapon(wType, p.heroForm);
  const attackDesc = resolveAttackContractDescriptor(
    isMelee ? 'player' : 'player_ranged',
    wType,
    {
      resolution: isMelee ? ATTACK_RESOLUTION.SWEPT_MELEE : ATTACK_RESOLUTION.PROJECTILE,
      targetSocket: BODY_TARGET_SOCKETS.TORSO,
      strikeElevationZ: pBody.targetSockets.TORSO.z,
      strikeThicknessZ: p.heroForm === 'werewolf' ? 42 : 36,
      rangePx: maxRangePx,
    }
  );
  const aim25 = computeWorld25DAim(
    pBody,
    nearestTarget || { kind: 'mob', x: p.x + Math.cos(ang) * 120, y: p.y + Math.sin(ang) * 120 },
    attackDesc
  );
  const strikeZ = pBody.targetSockets.TORSO.z;
  const strikeThickZ = attackDesc.strikeThicknessZ;
  const dmgOverrides = armWeapon
    ? { element: wElem, baseDmgMin: armWeapon.baseDmgMin, baseDmgMax: armWeapon.baseDmgMax }
    : { element: wElem };
  const hit = computePlayerHitDamage(p, 1.0, false, state.rng, state.ngPlus, dmgOverrides);
  const channelSlot = armIdx === 1 ? 'item2' : 'item1';
  if (state.channelFireCounts) state.channelFireCounts[channelSlot] = (state.channelFireCounts[channelSlot] || 0) + 1;

  if (isMelee) {
    // Immediate committed 2.5D SWEPT_MELEE physical arc — zero player warning telegraph
    const sharedHitMobIds = [];
    const meleeReach = Math.min(126, Math.max(82, Math.round(maxRangePx * 0.42)));
    const arcHalf = p.heroForm === 'werewolf' ? 0.56 : 0.46;
    const sweepR = p.heroForm === 'werewolf' ? 22 : 18;
    const aStart = ang - arcHalf;
    const aMid = ang;
    const aEnd = ang + arcHalf;
    const segs = [
      {
        station: 'SWEPT_BLADE_START',
        x: p.x + Math.cos(aStart) * 20,
        y: p.y + Math.sin(aStart) * 20,
        x2: p.x + Math.cos(aStart) * meleeReach,
        y2: p.y + Math.sin(aStart) * meleeReach,
        radius: sweepR,
      },
      {
        station: 'SWEPT_BLADE_APEX',
        x: p.x + Math.cos(aMid) * 18,
        y: p.y + Math.sin(aMid) * 18,
        x2: p.x + Math.cos(aMid) * (meleeReach + 10),
        y2: p.y + Math.sin(aMid) * (meleeReach + 10),
        radius: sweepR + 2,
      },
      {
        station: 'SWEPT_BLADE_END',
        x: p.x + Math.cos(aEnd) * 20,
        y: p.y + Math.sin(aEnd) * 20,
        x2: p.x + Math.cos(aEnd) * meleeReach,
        y2: p.y + Math.sin(aEnd) * meleeReach,
        radius: sweepR,
      },
    ];
    spawnTelegraphHitbox(state, {
      owner: 'player',
      isCommitted: true,
      sourceEntityId: p.id,
      resolution: ATTACK_RESOLUTION.SWEPT_MELEE,
      targetSocket: BODY_TARGET_SOCKETS.TORSO,
      contactSource: p.heroForm === 'werewolf' ? 'WEREWOLF_CLAW_SWEEP' : `PLAYER_${String(wType).toUpperCase()}_BLADE`,
      shape: {
        kind: 'swept_multi_capsule',
        x: p.x,
        y: p.y,
        angle: ang,
        segments: segs,
        elevationZ: strikeZ,
        strikeThicknessZ: strikeThickZ,
        isPhysicalHitbox: true,
      },
      lockFrame: 1,
      activeStartFrame: 1,
      activeEndFrame: 6,
      totalFrames: 9,
      damage: hit.damage,
      physDamage: hit.physDamage,
      eleDamage: hit.eleDamage,
      element: wElem,
      label: `${wType} Sweep`,
      trackPlayer: false,
      weaponReachPx: meleeReach,
      lockedAngle: ang,
      sharedHitMobIds,
    });
    spawnProjectile(state, {
      owner: 'player', kind: 'weapon', weaponType: wType, spriteKey: wType, packKey: 'core_items',
      channelSlot,
      resolution: ATTACK_RESOLUTION.PROJECTILE, targetSocket: BODY_TARGET_SOCKETS.TORSO,
      elevationZ: strikeZ, strikeThicknessZ: strikeThickZ, sharedHitMobIds,
      x: p.x + Math.cos(ang) * 18, y: p.y + Math.sin(ang) * 18,
      vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed,
      radius: wType === 'Staff' || wType === 'Crossbow' ? 12 : 11,
      damage: hit.damage, physDamage: hit.physDamage, eleDamage: hit.eleDamage, element: wElem, colorHex: col,
      angle: ang, maxLifeFrames: 110, maxRangePx,
      pierceLeft: st.pierce || 0, bounceLeft: st.bounce || 0,
      isCrit: hit.isCrit, isDeadly: hit.isDeadly,
    });
  } else {
    // Ranged weapons emit explicit 2.5D PROJECTILE from exact weapon-tip / muzzle origin
    const muzzle = computeWeaponTipReleaseOrigin(p, wType, ang);
    spawnProjectile(state, {
      owner: 'player', kind: 'weapon', weaponType: wType, spriteKey: wType, packKey: 'core_items',
      channelSlot,
      resolution: ATTACK_RESOLUTION.PROJECTILE, targetSocket: BODY_TARGET_SOCKETS.TORSO,
      elevationZ: strikeZ, strikeThicknessZ: strikeThickZ,
      x: muzzle.x, y: muzzle.y,
      vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed,
      radius: wType === 'Staff' || wType === 'Crossbow' ? 12 : 11,
      damage: hit.damage, physDamage: hit.physDamage, eleDamage: hit.eleDamage, element: wElem, colorHex: col,
      angle: ang, maxLifeFrames: 110, maxRangePx,
      pierceLeft: st.pierce || 0, bounceLeft: st.bounce || 0,
      isCrit: hit.isCrit, isDeadly: hit.isDeadly,
    });
  }

  const wCurve = getWeaponClassPhaseCurve(wType);
  p.pose = 'active';
  p.poseFrames = wCurve.heavy ? 14 : 12;
  p.attackAnimDuration = p.poseFrames;
  p.lastAttackWeaponType = wType;
  p.lastAttackResolution = isMelee ? ATTACK_RESOLUTION.SWEPT_MELEE : ATTACK_RESOLUTION.PROJECTILE;
  p.lastAimElevationZ = aim25.aimElevationZ;
  p.attackHand = armIdx === 1 ? 'right' : 'left';
  state.events.push({
    type: 'playerFire',
    channelSlot,
    weaponType: wType,
    element: wElem,
    resolution: isMelee ? ATTACK_RESOLUTION.SWEPT_MELEE : ATTACK_RESOLUTION.PROJECTILE,
    elevationZ: strikeZ,
  });
}

export function executeDropSkillRelease(state) {
  const p = state.player;
  const eff = getEffectiveDropSkillState(state);
  const fullSpec = eff.fullSpec;
  const baseAng = p.aimAngle;

  if (!eff.hasAny || !fullSpec) {
    // 0 Drop Skills = 300px base astral orb volley
    const hit = computePlayerHitDamage(p, 0.85, false, state.rng, state.ngPlus, { element: 'physical' });
    p.dropSkillCooldownFrames = Math.max(p.dropSkillCooldownFrames || 0, 75);
    p.dropCooldown = p.dropSkillCooldownFrames;
    if (state.channelFireCounts) state.channelFireCounts.dropSkill = (state.channelFireCounts.dropSkill || 0) + 1;
    spawnProjectile(state, {
      owner: 'player', kind: 'dropskill', weaponType: p.stats?.weaponType || 'Fist',
      channelSlot: 'dropSkill',
      packKey: 'core_secrets', spriteKey: 'dropskill_orb',
      x: p.x + Math.cos(baseAng) * 16, y: p.y + Math.sin(baseAng) * 16,
      vx: Math.cos(baseAng) * 8.0, vy: Math.sin(baseAng) * 8.0,
      radius: 12, damage: hit.damage, physDamage: hit.physDamage, eleDamage: hit.eleDamage, element: 'physical', colorHex: '#c9a227',
      maxRangePx: DROP_SKILL_RADIUS_RULES.BASE_ORB_RADIUS, maxLifeFrames: 90,
      isDropSkill: true, isCrit: hit.isCrit, isDeadly: hit.isDeadly,
    });
    return true;
  }

  const m = fullSpec.mechanics || {};
  const count = Math.max(1, m.count || 1);
  const spread = count > 1 ? (m.spreadRad || 0.16) : 0;
  const speed = m.speed || 8.5;
  const reach = eff.reachPx; // 475px when Drop Skill active!
  const dropElem = m.auraElement || fullSpec.element || 'fire';
  const cdr = Math.min(0.5, Math.max(0, (p.stats.cdrPct || 0) / 100));
  const cdFrames = Math.max(28, Math.round(118 * (m.cadenceMult || 1) * (1 - cdr)));
  p.dropSkillCooldownFrames = cdFrames;
  p.dropCooldown = cdFrames;
  p.dropMoveSpeedMult = m.moveSpeedMult || 1.0;
  p.dropMoveSpeedFrames = 24;
  if (state.channelFireCounts) state.channelFireCounts.dropSkill = (state.channelFireCounts.dropSkill || 0) + 1;

  for (let i = 0; i < count; i++) {
    const ang = baseAng + (i - (count - 1) / 2) * spread;
    // Drop Skills are NOT Signature Spells (isSig = false) so they scale on their own element + NG+ without stealing sigBonus.
    const hit = computePlayerHitDamage(p, (m.dmgMult || 1.0) * (fullSpec.isCombo ? 1.05 : 0.92), false, state.rng, state.ngPlus, { element: dropElem });
    spawnProjectile(state, {
      owner: 'player',
      kind: 'dropskill',
      channelSlot: 'dropSkill',
      dropComboKey: fullSpec.comboKey || fullSpec.key,
      packKey: 'core_secrets',
      spriteKey: `dropskill_${String(fullSpec.idA || 'fire').toLowerCase()}`,
      x: p.x + Math.cos(ang) * 18,
      y: p.y + Math.sin(ang) * 18,
      vx: Math.cos(ang) * speed,
      vy: Math.sin(ang) * speed,
      radius: m.radius || 12,
      damage: hit.damage,
      physDamage: hit.physDamage,
      eleDamage: hit.eleDamage,
      element: dropElem,
      secondaryAura: m.secondaryAura || '',
      colorHex: i % 2 === 0 ? fullSpec.colorA : fullSpec.colorB,
      angle: ang,
      maxLifeFrames: m.lifeFrames || 105,
      maxRangePx: reach,
      pierceLeft: m.pierce || 0,
      bounceLeft: m.bounce || 0,
      homing: Boolean(m.homing),
      splitOnImpact: Boolean(m.splitOnHit),
      explodeRadius: m.explodeRadius || 0,
      isDropSkill: true,
      isCrit: hit.isCrit,
      isDeadly: hit.isDeadly,
    });
  }
  state.events.push({ type: 'dropSkillFire', comboKey: fullSpec.comboKey || fullSpec.key, isCombo: Boolean(fullSpec.isCombo) });
  return true;
}

export function triggerSignatureSpell(state, spellKey = 'spell_fan_volley', isPeriodic = false, opts = {}) {
  if (!state?.player) return false;
  const gate = guardSpellTrigger(state, spellKey, opts.depth || 0);
  if (!gate.allowed) return false;

  const p = state.player;
  const st = p.stats;
  const spec = resolveItemSpellExecutionSpec(spellKey);
  const autoTarget = opts.autoTarget || null;
  const baseAng = typeof opts.aimAngle === 'number'
    ? opts.aimAngle
    : (autoTarget ? Math.atan2(autoTarget.y - p.y, autoTarget.x - p.x) : p.aimAngle);
  const eleColorMap = { physical: '#f8fafc', fire: '#f97316', ice: '#38bdf8', lightning: '#facc15', poison: '#4ade80', void: '#c084fc' };
  const elem = spec.isCoreSignature ? (opts.element || st.element || 'physical') : (opts.element || spec.element || st.element || 'physical');
  const col = spec.colorHex || eleColorMap[elem] || '#facc15';
  const sigOverrides = { element: elem };
  if (typeof opts.sigStarMult === 'number') sigOverrides.sigStarMult = opts.sigStarMult;
  const baseHit = computePlayerHitDamage(p, isPeriodic ? (spec.dmgMult || 1.5) : Math.max(1.8, (spec.dmgMult || 1.5) * 1.35), true, state.rng, state.ngPlus, sigOverrides);
  const sigDmg = (scale = 1) => {
    const pD = Math.max(0, Math.round((baseHit.physDamage || 0) * scale));
    const eD = Math.max(0, Math.round((baseHit.eleDamage || 0) * scale));
    return { damage: Math.max(1, pD + eD), physDamage: pD, eleDamage: eD };
  };
  const arch = spec.archetype || 'fan';
  const wType = spec.type === 'Spear' || spec.type === 'Javelin' ? spec.type : (spec.type === 'Staff' || spec.type === 'Wand' ? spec.type : 'Staff');

  if (spec.shieldGainPct > 0) {
    p.shieldHp = Math.min(Math.round(p.maxHp * 0.45), p.shieldHp + Math.round(p.maxHp * spec.shieldGainPct));
  }
  if (spec.healOnCast > 0 && p.hp > 0 && p.hp < p.maxHp) {
    p.hp = Math.min(p.maxHp, p.hp + spec.healOnCast);
  }

  if (arch === 'ring') {
    const bolts = spec.count || 12;
    const waves = spec.waves || 1;
    const spd = spec.speed || 7.6;
    const sd = sigDmg(1);
    for (let w = 0; w < waves; w++) {
      const angOff = w * (Math.PI / bolts);
      for (let i = 0; i < bolts; i++) {
        const ang = baseAng + (Math.PI * 2 * i) / bolts + angOff;
        spawnProjectile(state, {
          owner: 'player', kind: 'spell', weaponType: wType, packKey: 'core_items', spriteKey: spellKey,
          x: p.x, y: p.y, vx: Math.cos(ang) * (spd + w * 1.1), vy: Math.sin(ang) * (spd + w * 1.1),
          radius: spec.radius || 14, ...sd, element: elem, colorHex: col,
          angle: ang, maxLifeFrames: spec.maxLifeFrames || 85, pierceLeft: spec.pierceLeft ?? 1,
          statusEffect: spec.statusEffect || '', statusFrames: spec.statusFrames || 90,
          isCrit: baseHit.isCrit, isDeadly: baseHit.isDeadly, isSpecial: true,
        });
      }
    }
    spawnRadialWavefront(state, {
      owner: 'player', element: elem, x: p.x, y: p.y,
      maxRadius: Math.round(spd * 28), durationFrames: 36, label: spellKey,
    });
  } else if (arch === 'piercing') {
    const count = spec.count || 1;
    const spd = spec.speed || 14.5;
    const sd = sigDmg(1.35);
    for (let i = 0; i < count; i++) {
      const ang = baseAng + (i - (count - 1) * 0.5) * (spec.spreadRad || 0.12);
      spawnProjectile(state, {
        owner: 'player', kind: 'spell', weaponType: 'Spear', packKey: 'core_items', spriteKey: spellKey,
        x: p.x + Math.cos(ang) * 20, y: p.y + Math.sin(ang) * 20,
        vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
        radius: spec.radius || 16, ...sd, element: elem, colorHex: col,
        angle: ang, maxLifeFrames: spec.maxLifeFrames || 90, pierceLeft: spec.pierceLeft || 6,
        statusEffect: spec.statusEffect || '', statusFrames: spec.statusFrames || 100,
        isCrit: baseHit.isCrit, isDeadly: baseHit.isDeadly, isSpecial: true,
      });
    }
  } else if (arch === 'rain' || arch === 'prison') {
    const target = autoTarget || getNearestEnemy(state, state.input.aimX, state.input.aimY);
    const tx = target ? target.x : p.x + Math.cos(baseAng) * 220;
    const ty = target ? target.y : p.y + Math.sin(baseAng) * 220;
    const drops = Math.min(4, Math.max(1, arch === 'prison' ? 1 : (spec.count >= 5 ? 3 : 1)));
    const sdDrop = sigDmg(drops > 1 ? 1.15 : 1.75);
    for (let d = 0; d < drops; d++) {
      const jx = d === 0 ? 0 : Math.cos(d * 2.1) * 58;
      const jy = d === 0 ? 0 : Math.sin(d * 2.1) * 58;
      spawnTelegraphHitbox(state, {
        owner: 'player', isCommitted: true, sourceEntityId: p.id,
        shape: { kind: 'circle', x: tx + jx, y: ty + jy, radius: spec.telegraphRadius || 92 },
        lockFrame: 1, activeStartFrame: 4, activeEndFrame: 22, totalFrames: 26,
        ...sdDrop, element: elem, label: spellKey, trackPlayer: false,
      });
    }
    if (arch === 'prison') {
      const nodes = spec.count || 8;
      const sdNode = sigDmg(0.6);
      for (let i = 0; i < nodes; i++) {
        const a = (Math.PI * 2 * i) / nodes;
        spawnProjectile(state, {
          owner: 'player', kind: 'spell', weaponType: wType, packKey: 'core_items', spriteKey: spellKey,
          prisonSpire: true,
          x: tx + Math.cos(a) * 68, y: ty + Math.sin(a) * 68,
          vx: -Math.cos(a) * 2.6, vy: -Math.sin(a) * 2.6,
          radius: 12, ...sdNode, element: elem, colorHex: col,
          angle: a + Math.PI, maxLifeFrames: 38, pierceLeft: 2, isSpecial: true,
        });
      }
    }
    for (let i = 0; i < 12; i++) {
      const a = (Math.PI * 2 * i) / 12;
      spawnParticle(state, tx, ty, Math.cos(a) * 3.5, Math.sin(a) * 3.5, col, 4, 24, '*');
    }
  } else if (arch === 'boomerang') {
    const count = spec.count || 1;
    const sd = sigDmg(1);
    for (let i = 0; i < count; i++) {
      const ang = baseAng + (i - (count - 1) * 0.5) * (spec.spreadRad || 0.34);
      spawnProjectile(state, {
        owner: 'player', kind: 'spell', weaponType: wType, packKey: 'core_items', spriteKey: spellKey,
        x: p.x + Math.cos(ang) * 20, y: p.y + Math.sin(ang) * 20,
        vx: Math.cos(ang) * (spec.speed || 9.8), vy: Math.sin(ang) * (spec.speed || 9.8),
        radius: spec.radius || 15, ...sd, element: elem, colorHex: col,
        angle: ang, spin: 0.28, maxLifeFrames: spec.maxLifeFrames || 78, pierceLeft: spec.pierceLeft || 4,
        boomerangAtFrame: spec.boomerangAtFrame || 28,
        statusEffect: spec.statusEffect || '', statusFrames: spec.statusFrames || 90,
        isCrit: baseHit.isCrit, isDeadly: baseHit.isDeadly, isSpecial: true,
      });
    }
  } else if (arch === 'spiral') {
    const arms = spec.count || 6;
    const sd = sigDmg(1);
    for (let i = 0; i < arms; i++) {
      const ang = baseAng + (Math.PI * 2 * i) / arms;
      spawnProjectile(state, {
        owner: 'player', kind: 'spell', weaponType: wType, packKey: 'core_items', spriteKey: spellKey,
        x: p.x + Math.cos(ang) * 16, y: p.y + Math.sin(ang) * 16,
        vx: Math.cos(ang) * (spec.speed || 8.0), vy: Math.sin(ang) * (spec.speed || 8.0),
        radius: spec.radius || 12, ...sd, element: elem, colorHex: col,
        angle: ang, loopAmp: spec.loopAmp || 2.6, loopFreq: spec.loopFreq || 0.18, loopPhase: i * 0.7,
        maxLifeFrames: spec.maxLifeFrames || 92, pierceLeft: spec.pierceLeft || 2,
        statusEffect: spec.statusEffect || '', statusFrames: spec.statusFrames || 90,
        isCrit: baseHit.isCrit, isDeadly: baseHit.isDeadly, isSpecial: true,
      });
    }
  } else if (arch === 'wolves' || arch === 'summon' || arch === 'roamer') {
    const count = spec.count || 2;
    const sd = sigDmg(1);
    for (let i = 0; i < count; i++) {
      const ang = baseAng + (i - (count - 1) * 0.5) * 0.42;
      spawnProjectile(state, {
        owner: 'player', kind: 'spell', weaponType: wType, packKey: 'core_items', spriteKey: spellKey,
        x: p.x + Math.cos(ang) * 22, y: p.y + Math.sin(ang) * 22,
        vx: Math.cos(ang) * (spec.speed || 8.0), vy: Math.sin(ang) * (spec.speed || 8.0),
        radius: spec.radius || 15, ...sd, element: elem, colorHex: col,
        angle: ang, homing: true, pierceLeft: spec.pierceLeft || 3, bounceLeft: spec.bounceLeft || 2,
        maxLifeFrames: spec.maxLifeFrames || 135,
        statusEffect: spec.statusEffect || '', statusFrames: spec.statusFrames || 100,
        isCrit: baseHit.isCrit, isDeadly: baseHit.isDeadly, isSpecial: true,
      });
    }
  } else if (arch === 'burst') {
    const bolts = spec.count || 8;
    const waves = spec.waves || 1;
    const sd = sigDmg(1);
    for (let w = 0; w < waves; w++) {
      for (let i = 0; i < bolts; i++) {
        const ang = baseAng + ((Math.PI * 2 * i) / bolts) + w * 0.25;
        spawnProjectile(state, {
          owner: 'player', kind: 'spell', weaponType: wType, packKey: 'core_items', spriteKey: spellKey,
          x: p.x + Math.cos(ang) * 14, y: p.y + Math.sin(ang) * 14,
          vx: Math.cos(ang) * ((spec.speed || 8.2) + w * 1.4), vy: Math.sin(ang) * ((spec.speed || 8.2) + w * 1.4),
          radius: spec.radius || 12, ...sd, element: elem, colorHex: col,
          angle: ang, maxLifeFrames: spec.maxLifeFrames || 68, pierceLeft: 1,
          explodeRadius: spec.explodeRadius || 48, shatterOnEnd: Boolean(spec.shatterOnEnd),
          statusEffect: spec.statusEffect || '', statusFrames: spec.statusFrames || 90,
          isCrit: baseHit.isCrit, isDeadly: baseHit.isDeadly, isSpecial: true,
        });
      }
    }
  } else if (arch === 'passive' || arch === 'aoeAttacker') {
    const auraR = spec.auraRadius || 195;
    spawnRadialWavefront(state, {
      owner: 'player', element: elem, x: p.x, y: p.y,
      maxRadius: auraR, durationFrames: 28, label: spellKey,
    });
    spawnTelegraphHitbox(state, {
      owner: 'player', isCommitted: true, sourceEntityId: p.id,
      shape: { kind: 'circle', x: p.x, y: p.y, radius: auraR },
      lockFrame: 1, activeStartFrame: 2, activeEndFrame: 14, totalFrames: 18,
      ...sigDmg(1.25), element: elem, label: spellKey, trackPlayer: true,
    });
    const bolts = Math.max(8, spec.count || 8);
    const sdBolt = sigDmg(0.65);
    for (let i = 0; i < bolts; i++) {
      const ang = baseAng + (Math.PI * 2 * i) / bolts;
      spawnProjectile(state, {
        owner: 'player', kind: 'spell', weaponType: wType, packKey: 'core_items', spriteKey: spellKey,
        x: p.x, y: p.y, vx: Math.cos(ang) * 7.6, vy: Math.sin(ang) * 7.6,
        radius: 12, ...sdBolt, element: elem, colorHex: col,
        angle: ang, maxLifeFrames: 56, pierceLeft: 1, isSpecial: true,
      });
    }
  } else if (arch === 'single') {
    spawnProjectile(state, {
      owner: 'player', kind: 'spell', weaponType: wType, packKey: 'core_items', spriteKey: spellKey,
      x: p.x + Math.cos(baseAng) * 20, y: p.y + Math.sin(baseAng) * 20,
      vx: Math.cos(baseAng) * (spec.speed || 11.4), vy: Math.sin(baseAng) * (spec.speed || 11.4),
      radius: spec.radius || 15, ...sigDmg(1), element: elem, colorHex: col,
      angle: baseAng, maxLifeFrames: spec.maxLifeFrames || 96, pierceLeft: spec.pierceLeft ?? 2,
      explodeRadius: spec.explodeRadius || 0, shatterOnEnd: Boolean(spec.shatterOnEnd),
      splitOnImpact: Boolean(spec.splitOnImpact),
      statusEffect: spec.statusEffect || '', statusFrames: spec.statusFrames || 95,
      isCrit: baseHit.isCrit, isDeadly: baseHit.isDeadly, isSpecial: true,
    });
  } else {
    // 'fan', 'sinefan', 'zigzag', 'bounce'
    const bolts = spec.count || 5;
    const step = bolts > 1 ? ((spec.spreadRad || 0.64) / (bolts - 1)) : 0;
    const spd = spec.speed || 9.5;
    const sd = sigDmg(1);
    for (let i = 0; i < bolts; i++) {
      const ang = baseAng + (i - (bolts - 1) * 0.5) * step;
      spawnProjectile(state, {
        owner: 'player', kind: 'spell', weaponType: wType, packKey: 'core_items', spriteKey: spellKey,
        x: p.x + Math.cos(ang) * 18, y: p.y + Math.sin(ang) * 18,
        vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
        radius: spec.radius || 13, ...sd, element: elem, colorHex: col,
        angle: ang, maxLifeFrames: spec.maxLifeFrames || 105,
        pierceLeft: spec.pierceLeft ?? 2,
        bounceLeft: spec.bounceLeft || ((spellKey === 'spell_boomerang_glaive' || spellKey === 'spell_chain_lightning') ? 2 : 0),
        loopAmp: spec.loopAmp || 0, loopFreq: spec.loopFreq || 0.24, loopPhase: i * 0.8,
        statusEffect: spec.statusEffect || '', statusFrames: spec.statusFrames || 95,
        isCrit: baseHit.isCrit, isDeadly: baseHit.isDeadly, isSpecial: true,
      });
    }
  }

  p.pose = 'windup';
  p.poseFrames = 14;
  p.autoSignaturesCast = (p.autoSignaturesCast || 0) + 1;
  state.events.push({ type: 'signature', spellKey, archetype: arch, element: elem, automatic: true, depth: gate.depth });
  return true;
}

export function startSpaceInvadersMode(state) {
  if (!state) return;
  const si = state.spaceInvaders;
  si.active = true;
  si.unlocked = true;
  si.invaders = [];
  si.fallingRelics = [];
  const glyphs = ['[/MM\\]', '[\\@@/]', '<#@@#>', '[/OO\\]'];
  const colors = ['#fb923c', '#38bdf8', '#facc15', '#c084fc'];
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 8; c++) {
      si.invaders.push({
        id: r * 8 + c + 1,
        x: 240 + c * 112,
        y: 130 + r * 54,
        vx: 1.45,
        row: r,
        glyph: glyphs[r],
        colorHex: colors[r],
        alive: true,
      });
    }
  }
  state.player.x = state.arenaW * 0.5;
  state.player.y = state.arenaH - 110;
  state.events.push({ type: 'spaceInvadersStart', waveNum: si.waveNum });
}

export function stepSpaceInvadersFrame(state) {
  if (!state?.spaceInvaders?.active) return;
  const si = state.spaceInvaders;
  const p = state.player;
  let hitEdge = false;
  let aliveCount = 0;

  for (let i = 0; i < si.invaders.length; i++) {
    const inv = si.invaders[i];
    if (!inv.alive) continue;
    aliveCount++;
    inv.x += inv.vx;
    if (inv.x < state.marginX + 36 || inv.x > state.arenaW - state.marginX - 36) hitEdge = true;
    if (state.rng() < 0.0028) {
      spawnProjectile(state, {
        owner: 'enemy', kind: 'orb', x: inv.x, y: inv.y + 12,
        vx: 0, vy: 3.4, radius: 7, damage: 14, colorHex: inv.colorHex, maxLifeFrames: 240,
      });
    }
  }

  if (hitEdge) {
    for (let i = 0; i < si.invaders.length; i++) {
      const inv = si.invaders[i];
      if (!inv.alive) continue;
      inv.vx = -inv.vx;
      inv.y = Math.min(state.arenaH - 190, inv.y + 14);
    }
  }

  const projs = state.pools.projectiles;
  for (let i = 0; i < projs.length; i++) {
    const pr = projs[i];
    if (!pr.active || pr.owner !== 'player') continue;
    for (let j = 0; j < si.invaders.length; j++) {
      const inv = si.invaders[j];
      if (!inv.alive) continue;
      if (Math.hypot(pr.x - inv.x, pr.y - inv.y) < pr.radius + 18) {
        pr.active = false;
        inv.alive = false;
        si.score += 120;
        p.kills++;
        p.dashCooldownFrames = Math.max(0, p.dashCooldownFrames - 75);
        spawnFloatText(state, inv.x, inv.y - 12, '⚡ -1.25s DASH', '#facc15', 0.9, 28);
        if (state.rng() < 0.52) {
          const relics = ['SOVEREIGN LANCE', 'SOLAR BLADE-FAN', 'DASH OVERDRIVE'];
          si.fallingRelics.push({ x: inv.x, y: inv.y, vy: 2.0, skill: relics[j % 3], colorHex: inv.colorHex });
        }
        break;
      }
    }
  }

  for (let i = si.fallingRelics.length - 1; i >= 0; i--) {
    const rel = si.fallingRelics[i];
    rel.y += rel.vy;
    if (Math.hypot(rel.x - p.x, rel.y - p.y) < 32) {
      p.dashCooldownFrames = 0;
      spawnFloatText(state, p.x, p.y - 26, `★ ${rel.skill}! ★`, '#c9a227', 1.15, 42);
      for (let k = -2; k <= 2; k++) {
        const a = -Math.PI / 2 + k * 0.16;
        spawnProjectile(state, {
          owner: 'player', kind: 'spell', x: p.x, y: p.y - 16,
          vx: Math.cos(a) * 9.5, vy: Math.sin(a) * 9.5, radius: 11, damage: 45,
          colorHex: rel.colorHex, maxLifeFrames: 120, isSpecial: true,
        });
      }
      si.fallingRelics.splice(i, 1);
    } else if (rel.y > state.arenaH - 40) {
      si.fallingRelics.splice(i, 1);
    }
  }

  if (aliveCount === 0) {
    si.waveNum++;
    startSpaceInvadersMode(state);
  }
}

function checkPickupCollisions(state) {
  const p = state.player;
  if (p.hp <= 0) return;

  for (let i = state.dropPickups.length - 1; i >= 0; i--) {
    const pk = state.dropPickups[i];
    pk.life++;
    if (pk.life > pk.maxLife) { state.dropPickups.splice(i, 1); continue; }
    if (Math.hypot(p.x - pk.x, p.y - pk.y) < 30) {
      equipDropSkill(state, pk.skillId, 'auto');
      if (state.absorbingDropRelics) {
        if (state.absorbingDropRelics.length >= 12) state.absorbingDropRelics.shift();
        state.absorbingDropRelics.push({
          x: pk.x,
          y: pk.y,
          skillId: pk.skillId,
          life: pk.life,
          maxLife: pk.maxLife,
          pickedUp: true,
          pickupAnim: 1,
          pickupDuration: 18,
        });
      }
      state.dropPickups.splice(i, 1);
    }
  }

  if (Array.isArray(state.absorbingDropRelics)) {
    for (let i = state.absorbingDropRelics.length - 1; i >= 0; i--) {
      const ab = state.absorbingDropRelics[i];
      ab.pickupAnim = (ab.pickupAnim || 0) + 1;
      if (ab.pickupAnim > (ab.pickupDuration || 18)) {
        state.absorbingDropRelics.splice(i, 1);
      }
    }
  }

  if (Array.isArray(state.citadelProps)) {
    for (let i = 0; i < state.citadelProps.length; i++) {
      if ((state.citadelProps[i].cooldown || 0) > 0) state.citadelProps[i].cooldown--;
    }
  }

  for (let i = state.secretObjects.length - 1; i >= 0; i--) {
    const obj = state.secretObjects[i];
    if (Math.hypot(p.x - obj.x, p.y - obj.y) < (obj.radius || 32)) {
      if (obj.kind === 'sign') {
        if (!state.secrets.signsCollected.includes(obj.signId)) {
          state.secrets.signsCollected.push(obj.signId);
        }
        spawnFloatText(state, obj.x, obj.y - 24, `SIGN: ${obj.signId} (${state.secrets.signsCollected.length}/5)`, '#c9a227', 1.15, 55);
        state.events.push({ type: 'secretSign', signId: obj.signId, total: state.secrets.signsCollected.length });
        if (state.secrets.signsCollected.length >= 5 && !state.secrets.gatekeeperArmed) {
          state.secrets.gatekeeperArmed = true;
          state.events.push({ type: 'gatekeeperPortalArmed' });
        }
        state.secretObjects.splice(i, 1);
      } else if (obj.kind === 'feather') {
        state.secrets.feathers = Math.min(5, state.secrets.feathers + 1);
        spawnFloatText(state, obj.x, obj.y - 24, `FEATHER (${state.secrets.feathers}/5)`, '#fde047', 1.15, 55);
        state.events.push({ type: 'secretFeather', total: state.secrets.feathers });
        if (state.secrets.feathers >= 5) {
          state.secrets.jaminaFound = true;
          state.events.push({ type: 'jaminaSecretUnlocked' });
        }
        state.secretObjects.splice(i, 1);
      } else if (obj.kind === 'stone') {
        state.secrets.stones = Math.min(3, state.secrets.stones + 1);
        spawnFloatText(state, obj.x, obj.y - 24, `SUMMONING STONE (${state.secrets.stones}/3)`, '#38bdf8', 1.15, 55);
        state.events.push({ type: 'secretStone', total: state.secrets.stones });
        state.secretObjects.splice(i, 1);
      } else if (obj.kind === 'butcher_seal') {
        state.secrets.porkKingArmed = true;
        spawnFloatText(state, obj.x, obj.y - 24, "BUTCHER'S SEAL FOUND!", '#facc15', 1.15, 55);
        state.events.push({ type: 'porkKingPortalArmed' });
        state.secretObjects.splice(i, 1);
      }
    }
  }
}

export function stepCombatFrame(state, stepBossDirectorFn = null, activeSpells = [], opts = null) {
  state.events.length = 0;
  state.tick++;

  const controlsLocked = Boolean(opts?.controlsLocked || state.controlsLocked);

  state.trauma = Math.max(0, state.trauma - 0.025);
  const shakeMag = state.trauma * state.trauma * 12;
  const fxRand = state.fxRng || state.rng;
  state.shakeOffsetX = shakeMag > 0.1 ? (fxRand() * 2 - 1) * shakeMag : 0;
  state.shakeOffsetY = shakeMag > 0.1 ? (fxRand() * 2 - 1) * shakeMag : 0;

  // Visual-only hitstop: NEVER pauses the 60 Hz simulation clock, projectiles, timers, or boss directors.
  if (state.hitstopFrames > 0) {
    state.hitstopFrames--;
  }

  const p = state.player;
  const st = p.stats;
  stepVisualHitstop(p);
  const playerSimHitstop = (p.entityHitstopFrames || 0) > 0;
  if (playerSimHitstop) {
    p.entityHitstopFrames--;
  }

  tickInputBuffer(state.inputBuffer);

  if (p.invulnFrames > 0) p.invulnFrames--;
  if ((p.grazeInvulnFrames || 0) > 0) p.grazeInvulnFrames--;
  if (p.hitFlashFrames > 0) p.hitFlashFrames--;
  if (p.chillFrames > 0) p.chillFrames--;
  if (p.slowFrames > 0) { p.slowFrames--; if (p.slowFrames === 0) p.slowMult = 1; }
  if (p.rootFrames > 0) p.rootFrames--;
  if (!controlsLocked && p.burnFrames > 0) {
    p.burnFrames--;
    p.burnTickCd = (p.burnTickCd || 0) - 1;
    if (p.burnTickCd <= 0 && p.hp > 0) {
      p.burnTickCd = 36;
      p.hp = Math.max(0, p.hp - (p.burnTickDmg || 4));
      spawnFloatText(state, p.x, p.y - 22, `-${p.burnTickDmg || 4} BURN`, '#fb923c', 0.85, 24);
    }
  }
  if (!controlsLocked && p.poisonFrames > 0) {
    p.poisonFrames--;
    p.poisonTickCd = (p.poisonTickCd || 0) - 1;
    if (p.poisonTickCd <= 0 && p.hp > 0) {
      p.poisonTickCd = 30;
      p.hp = Math.max(0, p.hp - (p.poisonTickDmg || 4));
      spawnFloatText(state, p.x, p.y - 22, `-${p.poisonTickDmg || 4} POISON`, '#4ade80', 0.85, 24);
    }
  }
  const maxDashCharges = Math.max(1, Math.min(3, Math.floor(st.dashChargeMax || 1)));
  if (p.dashCharges === undefined) p.dashCharges = maxDashCharges;
  if (p.dashCooldownFrames > 0) p.dashCooldownFrames--;
  if (maxDashCharges > 1 && p.dashCharges < maxDashCharges) {
    if ((p.dashRechargeFrames || 0) > 0) p.dashRechargeFrames--;
    if ((p.dashRechargeFrames || 0) <= 0) {
      p.dashCharges = Math.min(maxDashCharges, p.dashCharges + 1);
      if (p.dashCharges < maxDashCharges) {
        const cdr = Math.min(0.5, Math.max(0, (st.cdrPct || 0) / 100));
        p.dashRechargeFrames = Math.max(ENGINE_CONSTANTS.DASH_MIN_FLOOR_FRAMES, Math.round(180 * (1 - cdr)));
      }
      p.dashCooldownFrames = 0;
    }
  } else if (maxDashCharges === 1) {
    p.dashCharges = p.dashCooldownFrames <= 0 ? 1 : 0;
  }
  p.framesSinceLastDash++;
  if (!Array.isArray(p.itemAttackCooldowns)) p.itemAttackCooldowns = [p.attackCooldownFrames || 0, 0];
  if (!Array.isArray(p.sigCooldowns)) p.sigCooldowns = [p.signatureCooldownFrames || 0, 0, 0];
  if (p.attackCooldownFrames > 0) p.attackCooldownFrames--;
  p.itemAttackCooldowns[0] = p.attackCooldownFrames;
  if (p.itemAttackCooldowns[1] > 0) p.itemAttackCooldowns[1]--;
  if (p.signatureCooldownFrames > 0) p.signatureCooldownFrames--;
  p.sigCooldowns[0] = p.signatureCooldownFrames;
  if (p.sigCooldowns[1] > 0) p.sigCooldowns[1]--;
  if (p.sigCooldowns[2] > 0) p.sigCooldowns[2]--;
  if (p.dropSkillCooldownFrames > 0) p.dropSkillCooldownFrames--;
  if (p.dropCooldown > 0) p.dropCooldown--;
  if (p.dropMoveSpeedFrames > 0) {
    p.dropMoveSpeedFrames--;
    if (p.dropMoveSpeedFrames === 0) p.dropMoveSpeedMult = 1;
  }
  if (p.potionCooldownFrames > 0) p.potionCooldownFrames--;
  if (p.comboDecayFrames > 0) {
    p.comboDecayFrames--;
    if (p.comboDecayFrames === 0) p.comboCount = 0;
  }
  p.animTime = (p.animTime || 0) + 1;
  if (p.poseFrames > 0) {
    p.poseFrames--;
    const atkDur = Math.max(1, p.attackAnimDuration || 12);
    const atkProg = 1 - p.poseFrames / atkDur;
    const mInfo = evaluateWeaponPhaseMotion(p.lastAttackWeaponType || st.weaponType || 'Sword', atkProg, _stepMotionScratch);
    p.attackCancelOpen = Boolean(mInfo.isCancelOpen);
    if (p.poseFrames === 0) {
      p.pose = 'idle';
      p.attackCancelOpen = false;
    }
  }
  const pTargetAnim = p.hp <= 0 || p.isDead
    ? UNIVERSAL_ANIM_STATES.DEFEAT
    : (p.actingState && isActingAnimState(p.actingState))
      ? p.actingState
      : p.dashActiveFrames > 0
        ? UNIVERSAL_ANIM_STATES.DASH
        : (p.poseFrames > 0 && (p.pose === 'active' || p.pose === 'attack'))
          ? ((getWeaponClassPhaseCurve(p.lastAttackWeaponType || st.weaponType || 'Sword').isMelee) ? UNIVERSAL_ANIM_STATES.ATTACK : UNIVERSAL_ANIM_STATES.CAST)
          : (p.hitFlashFrames > 2)
            ? UNIVERSAL_ANIM_STATES.HIT_REACT
            : (p.heroForm && p.heroForm !== 'base' && p.transformAnimFrames > 0)
              ? UNIVERSAL_ANIM_STATES.TRANSFORM
              : (!controlsLocked && Math.hypot(p.vx || 0, p.vy || 0) > 0.25 ? UNIVERSAL_ANIM_STATES.WALK : UNIVERSAL_ANIM_STATES.IDLE);
  stepEntityAnimController(p, pTargetAnim, p.attackAnimDuration || 12);

  let mx = controlsLocked ? 0 : ((state.input.right ? 1 : 0) - (state.input.left ? 1 : 0));
  let my = controlsLocked ? 0 : ((state.input.down ? 1 : 0) - (state.input.up ? 1 : 0));
  const mLen = Math.hypot(mx, my);
  if (mLen > 1) { mx /= mLen; my /= mLen; }

  if (!controlsLocked) {
    if (state.input.useCursorAim && Number.isFinite(state.input.aimX) && Number.isFinite(state.input.aimY)) {
      p.aimAngle = Math.atan2(state.input.aimY - p.y, state.input.aimX - p.x);
    } else if (mLen > 0.1) {
      p.aimAngle = Math.atan2(my, mx);
    }
    if (!Number.isFinite(p.aimAngle)) p.aimAngle = 0;
    p.facingDir = angleToDir8(Math.cos(p.aimAngle), Math.sin(p.aimAngle));
  }

  const hasDashCharge = maxDashCharges > 1 ? p.dashCharges > 0 : p.dashCooldownFrames <= 0;
  const dashChainFloor = maxDashCharges > 1 ? 14 : ENGINE_CONSTANTS.DASH_MIN_FLOOR_FRAMES;
  if (
    !controlsLocked &&
    p.hp > 0 &&
    hasDashCharge &&
    p.framesSinceLastDash >= dashChainFloor &&
    consumeBufferedAction(state.inputBuffer, 'dash')
  ) {
    const cdr = Math.min(0.5, Math.max(0, (st.cdrPct || 0) / 100));
    const dashCd = Math.max(ENGINE_CONSTANTS.DASH_MIN_FLOOR_FRAMES, Math.round(180 * (1 - cdr)));
    if (maxDashCharges > 1) {
      p.dashCharges = Math.max(0, p.dashCharges - 1);
      if ((p.dashRechargeFrames || 0) <= 0) p.dashRechargeFrames = dashCd;
      p.dashCooldownFrames = p.dashCharges <= 0 ? p.dashRechargeFrames : 0;
    } else {
      p.dashCooldownFrames = dashCd;
    }
    p.framesSinceLastDash = 0;
    p.dashActiveFrames = 10;
    p.rootFrames = 0;
    p.invulnFrames = Math.max(p.invulnFrames, 14);
    if (mLen > 0.1) { p.dashDirX = mx; p.dashDirY = my; }
    else { p.dashDirX = Math.cos(p.aimAngle); p.dashDirY = Math.sin(p.aimAngle); }
    const disjointedCount = disjointHomingProjectilesOnDash(state.pools.projectiles, 'enemy');
    state.events.push({ type: 'dash', x: p.x, y: p.y, disjointedCount });
    for (let i = 0; i < 8; i++) {
      spawnParticle(state, p.x, p.y, -p.dashDirX * 1.8 + (state.rng() - 0.5) * 2, -p.dashDirY * 1.8 + (state.rng() - 0.5) * 2, '#38bdf8', 3, 18, '»');
    }
  }

  if (p.hp > 0) {
    if (p.hookPull && p.hookPull.framesLeft > 0) {
      p.dashActiveFrames = 0;
      p.hookPull.framesLeft--;
      const caster = state.enemies.find((e) => e.id === p.hookPull.casterId && !e.dead);
      if (caster) {
        const dxC = caster.x - p.x;
        const dyC = caster.y - p.y;
        const distC = Math.hypot(dxC, dyC);
        const stopDist = (caster.hurtboxRadius || 36) + (p.hurtboxRadius || 16) + 18;
        if (distC <= stopDist) {
          p.hookPull = null;
          p.vx = 0;
          p.vy = 0;
        } else {
          const pullSpd = p.hookPull.speed || 15.5;
          p.vx = (dxC / distC) * Math.min(pullSpd, distC - stopDist);
          p.vy = (dyC / distC) * Math.min(pullSpd, distC - stopDist);
        }
      } else {
        p.hookPull = null;
        p.vx = 0;
        p.vy = 0;
      }
      if (p.hookPull && p.hookPull.framesLeft <= 0) p.hookPull = null;
    } else if (p.dashActiveFrames > 0) {
      p.dashActiveFrames--;
      p.vx = p.dashDirX * 13.5;
      p.vy = p.dashDirY * 13.5;
      if (!Array.isArray(p.dashTrail)) p.dashTrail = [];
      p.dashTrail.unshift({ x: p.x, y: p.y, facingDir: p.facingDir, alpha: 0.5 });
      if (p.dashTrail.length > 4) p.dashTrail.length = 4;
    } else if (p.rootFrames > 0) {
      p.vx = 0;
      p.vy = 0;
    } else {
      const chillScale = p.chillFrames > 0 ? 0.85 : 1.0;
      const slowScale = p.slowFrames > 0 ? (p.slowMult || 0.6) : 1.0;
      const skillMoveScale = (p.dropMoveSpeedFrames || 0) > 0 ? (p.dropMoveSpeedMult || 1.0) : 1.0;
      const moveSpeed = 4.2 * (1 + (st.moveSpeedPct || 0) / 100) * Math.min(chillScale, slowScale) * skillMoveScale;
      p.vx = mx * moveSpeed;
      p.vy = my * moveSpeed;
    }
    if (!playerSimHitstop) {
      p.x += p.vx;
      p.y += p.vy;
    } else {
      p.vx = 0;
      p.vy = 0;
    }
    resolveCircleObstacleCollisions(p, state.obstacles, p.collisionRadius || 16);
    clampToArena(state, p, 24);
    if (p.dashActiveFrames <= 0 && Array.isArray(p.dashTrail) && p.dashTrail.length > 0) {
      for (let dtIdx = p.dashTrail.length - 1; dtIdx >= 0; dtIdx--) {
        p.dashTrail[dtIdx].alpha -= 0.14;
        if (p.dashTrail[dtIdx].alpha <= 0) p.dashTrail.splice(dtIdx, 1);
      }
    }
    const moveMag = Math.hypot(p.vx, p.vy);
    if (moveMag > 0.25 && p.dashActiveFrames <= 0) {
      p.walkCyclePhase = ((p.walkCyclePhase || 0) + 0.26) % (Math.PI * 2);
    } else if (moveMag <= 0.25) {
      p.walkCyclePhase = 0;
    }
    if (!p.secondarySpringState) p.secondarySpringState = createSecondarySpringState();
    stepFixedSecondaryMotion(p.secondarySpringState, p.vx, p.vy, p.aimAngle, 1 / 60, p.dashActiveFrames > 0);
  }

  if (!controlsLocked && p.potionCharges > 0 && p.potionCooldownFrames <= 0 && p.hp > 0 && p.hp < p.maxHp && consumeBufferedAction(state.inputBuffer, 'potion')) {
    p.potionCharges--;
    p.potionCooldownFrames = 90;
    const healAmt = Math.round(p.maxHp * 0.45);
    p.hp = Math.min(p.maxHp, p.hp + healAmt);
    spawnFloatText(state, p.x, p.y - 26, `+${healAmt} HP`, '#4ade80', 1.1, 40);
    state.events.push({ type: 'potion', x: p.x, y: p.y });
  }

  // Creator Gameplay Requirement: All 3 equipped Signature Spells (neck, leftArm, rightArm)
  // cast automatically on 3 INDEPENDENT slot-keyed cooldown timers (p.sigCooldowns[0..2]).
  // Duplicate-Spell-ID Rule: Because timers are keyed by equipment slot (0..2), equipping two
  // items sharing the same specialSpell.key runs independent cooldowns per slot (zero collision),
  // guarded per-frame against recursion by guardSpellTrigger.
  // Discard any legacy manual 'signature' input buffer entries.
  consumeBufferedAction(state.inputBuffer, 'signature');
  if (!controlsLocked && p.hp > 0 && !state.spaceInvaders?.active) {
    const nearestThreat = getNearestEnemy(state, p.x, p.y);
    if (nearestThreat) {
      const distToThreat = Math.hypot(nearestThreat.x - p.x, nearestThreat.y - p.y);
      const aimToThreat = Math.atan2(nearestThreat.y - p.y, nearestThreat.x - p.x);
      const baseCdr = Math.min(0.5, Math.max(0, (st.cdrPct || 0) / 100));
      const sigCdrBonus = Math.min(0.4, Math.max(0, (st.sigCdrPct || 0) / 100));
      const cdr = Math.min(0.6, baseCdr + sigCdrBonus);
      const slotOrderNames = ['neck', 'leftArm', 'rightArm'];
      let usedSlotMask = 0;
      for (let i = 0; i < activeSpells.length; i++) {
        const rawSp = activeSpells[i];
        if (!rawSp) continue;
        const sp = typeof rawSp === 'string'
          ? { key: rawSp, cooldownFrames: 300, slotIndex: i, slot: slotOrderNames[i] || 'arm' }
          : rawSp;
        if (!sp.key) continue;
        let slotIdx = typeof sp.slotIndex === 'number' && sp.slotIndex >= 0 && sp.slotIndex < 3
          ? sp.slotIndex
          : Math.min(2, i);
        if ((usedSlotMask & (1 << slotIdx)) !== 0) {
          let freeIdx = -1;
          for (let cand = 0; cand < 3; cand++) {
            if ((usedSlotMask & (1 << cand)) === 0) { freeIdx = cand; break; }
          }
          if (freeIdx < 0) continue;
          slotIdx = freeIdx;
        }
        usedSlotMask |= (1 << slotIdx);

        const cdNow = slotIdx === 0 ? p.signatureCooldownFrames : (p.sigCooldowns[slotIdx] || 0);
        if (cdNow > 0) continue;

        const normKey = sp.key.startsWith('spell_') ? sp.key : `spell_${sp.key}`;
        const isRadial = normKey === 'spell_nova_ring' || normKey === 'spell_aegis_nova';
        const maxRange = isRadial ? 340 : 580;
        if (distToThreat > maxRange) continue;

        const baseCd = slotIdx === 0 ? (sp.cooldownFrames || 300) : (sp.cooldownFrames || 480);
        const minCd = slotIdx === 0 ? 120 : 150;
        const nextCd = Math.max(minCd, Math.round(baseCd * (1 - cdr)));
        p.sigCooldowns[slotIdx] = nextCd;
        if (slotIdx === 0) p.signatureCooldownFrames = nextCd;
        p.specialCooldowns[`slot_${slotIdx}:${sp.key}`] = nextCd;

        const sigCastOk = triggerSignatureSpell(state, normKey, slotIdx > 0, {
          autoTarget: nearestThreat,
          aimAngle: aimToThreat,
          element: sp.element,
          sigStarMult: sp.sigStarMult,
          slotIndex: slotIdx,
        });
        if (sigCastOk && state.channelFireCounts) {
          const chKey = slotIdx === 0 ? 'sig1' : (slotIdx === 1 ? 'sig2' : 'sig3');
          state.channelFireCounts[chKey] = (state.channelFireCounts[chKey] || 0) + 1;
        }
      }
    }
  }

  // Independent timers for up to 2 equipped weapon items (leftArm = slot 0, rightArm = slot 1).
  if (!controlsLocked && !playerSimHitstop && state.input.fire && p.hp > 0) {
    const armCount = Array.isArray(st.armWeapons) && st.armWeapons.length >= 2 ? 2 : 1;
    for (let armIdx = 0; armIdx < armCount; armIdx++) {
      const cdNow = armIdx === 0 ? p.attackCooldownFrames : (p.itemAttackCooldowns[1] || 0);
      if (cdNow > 0) continue;
      const wSpec = Array.isArray(st.armWeapons) ? st.armWeapons[armIdx] : null;
      const wBaseFrames = wSpec?.baseFrames || st.baseFrames || 24;
      const chillResist = Math.min(0.75, Math.max(0, (st.chillResistPct || 0) / 100));
      const chillSlowPct = p.chillFrames > 0 ? Math.round(-25 * (1 - chillResist)) : 0;
      const nextPeriod = calcD2BreakpointPeriodFrames(wBaseFrames, (st.fireRatePct || 0) + chillSlowPct);
      p.itemAttackCooldowns[armIdx] = nextPeriod;
      if (armIdx === 0) p.attackCooldownFrames = nextPeriod;
      firePlayerPrimary(state, armIdx);
    }
  }

  if (!controlsLocked && p.hp > 0 && p.dropSkillCooldownFrames <= 0 && (state.enemies.some((e) => !e.dead && e.hp > 0) || state.spaceInvaders.active)) {
    const effCheck = getEffectiveDropSkillState(state);
    if (effCheck.hasAny) {
      executeDropSkillRelease(state);
    }
  }

  if (state.spaceInvaders.active) stepSpaceInvadersFrame(state);
  else if (!controlsLocked && stepBossDirectorFn) stepBossDirectorFn(state);

  if (state.cinematicMode && state.cinematicMode.active) {
    state.cinematicMode.remainingFrames--;
    if (state.cinematicMode.remainingFrames <= 0) {
      state.cinematicMode.active = false;
      state.cinematicMode.letterbox = false;
    }
  }
  if (state.modifierPool && state.modifierPool.activeCount > 0) {
    stepModifierPool(state.modifierPool, 1, state);
  }
  if (state.effectRuntime && state.effectRuntime.activeCount > 0) {
    stepEffectRuntime(state.effectRuntime, state.enemies, state.effectHooks || null, state.mapModifiers || null);
  }
  if (state.triggerRuntime) {
    stepKmapTriggers(state, state.triggerRuntime, 1 / 60, state.triggerHooks || {});
  }

  checkPickupCollisions(state);

  const hbs = state.pools.hitboxes;
  for (let i = 0; i < hbs.length; i++) {
    const hb = hbs[i];
    if (!hb.active) continue;
    hb.elapsedFrames++;

    if (hb.elapsedFrames < hb.lockFrame) {
      hb.phase = 'windup_track';
      if (hb.owner === 'enemy' && hb.trackPlayer) {
        const src = state.enemies.find((e) => e.id === hb.sourceEntityId);
        // Never allow telegraph/hitbox geometry to rotate after the boss locks its aim.
        const srcLocked = src && (src.targetLockState === 'LOCKED' || src.targetLockState === 'RELEASED');
        if (src && !srcLocked) {
          // Single aim authority: prefer boss_director's computeWorld25DAim angle when available
          const ang = Number.isFinite(src.castAngle) ? src.castAngle : Math.atan2(p.y - src.y, p.x - src.x);
          const effAng = ang + (hb.rayAngleOffset || 0);
          hb.lockedAngle = effAng;
          if (hb.isFrostA06Spire && hb.shape.kind === 'circle') {
            const u = (hb.spireStep || 1) / Math.max(1, hb.telegraphTotal || 5);
            const maxR = hb.spireRangePx || 460;
            const d = 52 + (maxR - 52) * u;
            const sx = Math.max(state.marginX + 36, Math.min(state.arenaW - state.marginX - 36, src.x + Math.cos(effAng) * d));
            const sy = Math.max(state.marginY + 36, Math.min(state.arenaH - 64, src.y + Math.sin(effAng) * d));
            hb.shape.x = sx;
            hb.shape.y = sy;
            hb.shape.angle = effAng;
            if (!Array.isArray(src.pendingSpireCoords)) src.pendingSpireCoords = [];
            src.pendingSpireCoords[(hb.spireStep || 1) - 1] = { x: sx, y: sy };
          } else if (hb.shape.kind === 'circle' || hb.shape.kind === 'ellipse') {
            if (hb.zoneOffsetX || hb.zoneOffsetY) {
              hb.shape.x = Math.max(state.marginX + 50, Math.min(state.arenaW - state.marginX - 50, p.x + hb.zoneOffsetX));
              hb.shape.y = Math.max(state.marginY + 50, Math.min(state.arenaH - 70, p.y + hb.zoneOffsetY));
            } else {
              hb.shape.x = p.x; hb.shape.y = p.y;
            }
            hb.shape.angle = effAng;
          } else if (hb.isFrostA04Wall || hb.circleCenterTrack) {
            hb.shape.x = p.x;
            hb.shape.y = p.y;
            hb.originLockX = p.x;
            hb.originLockY = p.y;
          } else if (hb.isBungeeLeg2 && hb.shape.kind === 'capsule') {
            const legIdx = hb.bungeeLegIdx || 1;
            const turnSign = hb.bungeeTurnSign || 1;
            const leg1Len = hb.bungeeLeg1Len || 220;
            const legLen = hb.bungeeLeg2Len || 190;
            let cx = src.x;
            let cy = src.y;
            let curA = ang;
            cx += Math.cos(curA) * leg1Len;
            cy += Math.sin(curA) * leg1Len;
            curA += turnSign * (Math.PI * 0.5);
            for (let li = 1; li < legIdx; li++) {
              cx += Math.cos(curA) * legLen;
              cy += Math.sin(curA) * legLen;
              curA += turnSign * (Math.PI * 0.5);
            }
            const effLen = hb.shape.exactReach ? Math.max(4, legLen - (hb.shape.radius || 15)) : legLen;
            hb.shape.x = cx;
            hb.shape.y = cy;
            hb.shape.x2 = cx + Math.cos(curA) * effLen;
            hb.shape.y2 = cy + Math.sin(curA) * effLen;
            hb.shape.angle = curA;
            hb.lockedAngle = curA;
            hb.originLockX = cx;
            hb.originLockY = cy;
          } else if (hb.isPerpWall && hb.shape.kind === 'capsule') {
            const perp = ang + Math.PI * 0.5;
            const hl = hb.perpHalfLen || 115;
            hb.shape.x = p.x + Math.cos(perp) * hl;
            hb.shape.y = p.y + Math.sin(perp) * hl;
            hb.shape.x2 = p.x - Math.cos(perp) * hl;
            hb.shape.y2 = p.y - Math.sin(perp) * hl;
            hb.shape.angle = perp;
            hb.originLockX = hb.shape.x;
            hb.originLockY = hb.shape.y;
          } else if (hb.shape.kind === 'capsule' || hb.shape.kind === 'obb' || hb.shape.kind === 'ring_arc') {
            const off = hb.shape.kind === 'capsule' ? (hb.startOffsetPx || 0) : 0;
            const sx = src.x + Math.cos(effAng) * off;
            const sy = src.y + Math.sin(effAng) * off;
            hb.shape.x = sx; hb.shape.y = sy; hb.shape.angle = effAng;
            hb.originLockX = sx; hb.originLockY = sy;
            if (hb.shape.kind === 'capsule') {
              if (hb.isThrowCorridor) {
                const distToP = Math.hypot(p.x - src.x, p.y - src.y);
                const maxR = hb.throwMaxRangePx || hb.shape.length || 280;
                hb.shape.length = Math.max(40, Math.min(maxR, distToP));
              }
              const effLen = hb.shape.exactReach
                ? Math.max(4, (hb.shape.length || 240) - off - (hb.shape.radius || 24))
                : (hb.shape.length || 240);
              hb.shape.x2 = sx + Math.cos(effAng) * effLen;
              hb.shape.y2 = sy + Math.sin(effAng) * effLen;
            }
          }
        }
      }
    } else if (hb.elapsedFrames < hb.activeStartFrame) {
      if (hb.phase === 'windup_track') {
        hb.originLockX = hb.shape.x;
        hb.originLockY = hb.shape.y;
        hb.lockedAngle = hb.shape.angle;
        hb.telegraphX = Number.isFinite(hb.shape.x) ? hb.shape.x : NaN;
        hb.telegraphY = Number.isFinite(hb.shape.y) ? hb.shape.y : NaN;
        hb.telegraphX2 = Number.isFinite(hb.shape.x2) ? hb.shape.x2 : NaN;
        hb.telegraphY2 = Number.isFinite(hb.shape.y2) ? hb.shape.y2 : NaN;
      }
      hb.phase = 'windup_lock';
    } else if (hb.elapsedFrames <= hb.activeEndFrame) {
      hb.phase = 'active';
      if (hb.followBossMotion && !hb.usesCustomSweptStations && hb.owner === 'enemy' && hb.shape.kind === 'capsule') {
        const src = state.enemies.find((e) => e.id === hb.sourceEntityId);
        if (src) {
          const ang = hb.lockedAngle ?? hb.shape.angle ?? 0;
          const ux = Math.cos(ang);
          const uy = Math.sin(ang);
          const baseOx = Number.isFinite(hb.telegraphX) ? hb.telegraphX : (hb.originLockX ?? hb.shape.x);
          const baseOy = Number.isFinite(hb.telegraphY) ? hb.telegraphY : (hb.originLockY ?? hb.shape.y);
          const rawLaneLen = hb.shape.exactReach
            ? Math.max(4, (hb.shape.length || 240) - (hb.shape.radius || 24))
            : (hb.shape.length || 240);
          // Project boss live displacement along locked attack axis, clamped cleanly inside locked telegraph corridor
          const dispAlong = Math.max(0, Math.min(hb.chargeSpanPx || 120, (src.x - baseOx) * ux + (src.y - baseOy) * uy));
          const weaponSpan = hb.weaponReachPx > 0
            ? Math.max(4, hb.weaponReachPx - (hb.shape.radius || 24))
            : Math.max(4, rawLaneLen * 0.68);
          const startFwd = Math.min(dispAlong, Math.max(0, rawLaneLen - 16));
          const endFwd = Math.min(rawLaneLen, startFwd + weaponSpan);
          hb.shape.x = baseOx + ux * startFwd;
          hb.shape.y = baseOy + uy * startFwd;
          hb.shape.x2 = baseOx + ux * endFwd;
          hb.shape.y2 = baseOy + uy * endFwd;
        }
      }
      if (hb.owner === 'enemy' && p.hp > 0 && !hb.visualOnly && hb.damage > 0) {
        let res = 'miss';
        if (hb.resolution === ATTACK_RESOLUTION.TARGETED_MELEE) {
          const src = state.enemies.find((e) => e.id === hb.sourceEntityId);
          const contact = evaluateUniversal25DContact({
            resolution: ATTACK_RESOLUTION.TARGETED_MELEE,
            activePhase: true,
            damagePointReached: true,
            attacker: src || { kind: 'mob', x: hb.shape.x, y: hb.shape.y },
            target: p,
            aimAngle: hb.lockedAngle ?? hb.shape.angle ?? 0,
            combatReachPx: hb.weaponReachPx || hb.shape.length || 58,
            weaponElevationZ: hb.shape.elevationZ,
            weaponStrikeThicknessZ: hb.shape.strikeThicknessZ,
          });
          res = contact.hit ? 'hit' : 'miss';
        } else {
          res = evaluateHitAndGraze(p.x, p.y, p.hurtboxRadius, hb.shape, p);
        }
        if (res === 'hit' && !hb.didHitPlayer) {
          hb.didHitPlayer = true;
          const wasInvuln = p.invulnFrames > 0 || (p.grazeInvulnFrames || 0) > 0;
          const hbSrc = state.enemies.find((e) => e.id === hb.sourceEntityId);
          applyDamageToPlayer(state, hb.damage, hb.shape.x, hb.shape.y, { isBoss: Boolean(hbSrc?.isBoss || hb.bossId), isOhk: Boolean(hb.isOhk) });
          if (!wasInvuln && hb.statusEffect) applyStatusToPlayer(state, hb.statusEffect, hb.statusFrames || 120, hb.shape.x, hb.shape.y);
        }
      } else if (hb.owner === 'player') {
        for (let eIdx = 0; eIdx < state.enemies.length; eIdx++) {
          const en = state.enemies[eIdx];
          if (en.dead || en.hp <= 0 || hb.hitMobIds.includes(en.id)) continue;
          if (hb.sharedHitMobIds && hb.sharedHitMobIds.includes(en.id)) continue;
          const enBody = resolveEntity25DSpatialBody(en);
          if (pointTestCombatShape(en.x, en.y, en.hurtboxRadius || 28, hb.shape, enBody.hurtVolume.zMin, enBody.hurtVolume.zMax)) {
            if (!claimSweepHitMarker(hb, en.id)) continue;
            hb.hitMobIds.push(en.id);
            if (hb.sharedHitMobIds) hb.sharedHitMobIds.push(en.id);
            const dealt = applyDamageToEnemy(state, en, hb.damage, false, false, { physDamage: hb.physDamage, eleDamage: hb.eleDamage });
            if (dealt > 0) {
              // Secret of Mana Impact Weight Trio: hit-only micro-hitstop (0 on whiff),
              // directional contact-point sparks, and flinch/knockback on non-boss targets.
              const wTypeHit = p.lastAttackWeaponType || st.weaponType || 'Sword';
              const impact = resolveImpactWeightSpec({
                weaponType: wTypeHit,
                didHit: true,
                isMelee: true,
                isKill: Boolean(en.dead),
                isBoss: Boolean(en.isBoss),
              });
              if (impact.hitstopFrames > 0) {
                state.hitstopFrames = Math.max(state.hitstopFrames, impact.hitstopFrames);
                triggerVisualHitstop(p, impact.hitstopFrames);
                triggerVisualHitstop(en, impact.hitstopFrames);
                triggerEntityHitstop(p, Math.min(2, impact.hitstopFrames));
                triggerEntityHitstop(en, impact.hitstopFrames);
              }
              if (impact.traumaAdd > 0) {
                state.trauma = Math.min(1, state.trauma + impact.traumaAdd);
              }
              const contactX = (p.x + en.x) * 0.5;
              const contactY = (p.y + en.y) * 0.5;
              const hitAng = Math.atan2(en.y - p.y, en.x - p.x);
              for (let spI = 0; spI < impact.sparkCount; spI++) {
                const spread = (state.rng() - 0.5) * 1.35;
                const spd = 2.0 + state.rng() * 3.8;
                spawnParticle(state, contactX, contactY, Math.cos(hitAng + spread) * spd, Math.sin(hitAng + spread) * spd, spI % 2 === 0 ? '#fef08a' : '#f8fafc', 2.8, 13, '*');
              }
              if (!en.isBoss && !en.dead && impact.knockbackPx > 0) {
                en.x += Math.cos(hitAng) * impact.knockbackPx;
                en.y += Math.sin(hitAng) * impact.knockbackPx;
                en.flinchFrames = Math.max(en.flinchFrames || 0, impact.flinchFrames);
                clampToArena(state, en, 24);
              }
            }
            if (hb.element && hb.element !== 'physical' && dealt > 0 && !en.dead) {
              const r = applyElementalAuraAndReaction(state, en, hb.element, dealt, st.eleDmgPct || 0, p.heroForm || 'base');
              if (r.triggered && r.bonusDamage > 0) {
                applyDamageToEnemy(state, en, r.bonusDamage, false, false);
                spawnFloatText(state, en.x, en.y - 42, `${r.reaction.name.toUpperCase()}!`, r.reaction.colorHex || '#facc15', 1.12, 42);
              }
            }
          }
        }
      }
    } else {
      hb.phase = 'linger';
    }

    if (hb.elapsedFrames >= hb.totalFrames) hb.active = false;
  }

  // Step active Sandbox Attack Zones (Blizzard, 3-Gap Ice Barrier, Ice Spires, Caltrops, Bungee Wall, Fire Seal, Puddles)
  const zones = state.zones || [];
  const pBodyZones = p.hp > 0 ? resolveEntity25DSpatialBody(p) : null;
  for (let zi = zones.length - 1; zi >= 0; zi--) {
    const z = zones[zi];
    z.lifeFrames++;
    if (z.rotSpeed) z.rotOffset += z.rotSpeed;
    if (z.lifeFrames > z.maxLifeFrames) {
      zones.splice(zi, 1);
      continue;
    }
    if (z.visualOnly || p.hp <= 0 || z.lifeFrames < z.warmupFrames) continue;

    // Universal 2.5D vertical Z-band clearance check for ground/persistent fields
    if (pBodyZones && typeof z.elevationZ === 'number') {
      const zThick = typeof z.strikeThicknessZ === 'number' ? z.strikeThicknessZ : 24;
      const zBottom = z.elevationZ - zThick * 0.5;
      const zTop = z.elevationZ + zThick * 0.5;
      if (zBottom > pBodyZones.hurtVolume.zMax || zTop < pBodyZones.hurtVolume.zMin) continue;
    }

    if (z.kind === 'frost_barrier_cage') {
      const dist = Math.hypot(p.x - z.x, p.y - z.y);
      const thickness = 18;
      if (Math.abs(dist - z.radius) <= thickness + p.hurtboxRadius * 0.7) {
        const ang = Math.atan2(p.y - z.y, p.x - z.x);
        // 3 open gaps spaced 120° apart
        let inGap = false;
        for (let g = 0; g < 3; g++) {
          const gapA = z.rotOffset + (Math.PI * 2 * g) / 3;
          let diff = ang - gapA;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          if (Math.abs(diff) <= 0.34) { inGap = true; break; }
        }
        if (!inGap) {
          const pushR = dist < z.radius
            ? (z.radius - thickness - p.hurtboxRadius * 0.75)
            : (z.radius + thickness + p.hurtboxRadius * 0.75);
          p.x = z.x + Math.cos(ang) * pushR;
          p.y = z.y + Math.sin(ang) * pushR;
          clampToArena(state, p, 24);
          if (z.lifeFrames % 18 === 0) {
            const wasInvulnZ = p.invulnFrames > 0 || (p.grazeInvulnFrames || 0) > 0;
            applyDamageToPlayer(state, z.damage, z.x, z.y, { isBoss: Boolean(z.bossId) });
            if (!wasInvulnZ) applyStatusToPlayer(state, 'SLOW', 75);
          }
        }
      }
      continue;
    }

    if (z.kind === 'isoka_bungee_wall') {
      const hitWall = pointTestCombatShape(
        p.x,
        p.y,
        p.hurtboxRadius * 0.85,
        {
          kind: 'capsule', x: z.x, y: z.y, x2: z.x2, y2: z.y2, radius: 14,
          elevationZ: z.elevationZ, strikeThicknessZ: z.strikeThicknessZ,
        },
        pBodyZones ? pBodyZones.hurtVolume.zMin : 0,
        pBodyZones ? pBodyZones.hurtVolume.zMax : null
      );
      if (hitWall) {
        // Physically stop player movement and dashes on Bungee Gum contact and push outside wall thickness
        const sx = z.x2 - z.x;
        const sy = z.y2 - z.y;
        const segLen2 = sx * sx + sy * sy;
        const tProj = segLen2 > 1e-4 ? Math.max(0, Math.min(1, ((p.x - z.x) * sx + (p.y - z.y) * sy) / segLen2)) : 0;
        const nearX = z.x + sx * tProj;
        const nearY = z.y + sy * tProj;
        const nx = p.x - nearX;
        const ny = p.y - nearY;
        const nLen = Math.hypot(nx, ny);
        const minSep = 15 + p.hurtboxRadius * 0.85;
        if (nLen > 0.001) {
          p.x = nearX + (nx / nLen) * minSep;
          p.y = nearY + (ny / nLen) * minSep;
        } else {
          const perp = Math.atan2(sy, sx) + Math.PI * 0.5;
          p.x = nearX + Math.cos(perp) * minSep;
          p.y = nearY + Math.sin(perp) * minSep;
        }
        p.dashActiveFrames = 0;
        p.vx = 0;
        p.vy = 0;
        clampToArena(state, p, 24);
        if ((p.rootFrames || 0) <= 0 || z.lifeFrames % 45 === 0) {
          const wasInvulnW = p.invulnFrames > 0 || (p.grazeInvulnFrames || 0) > 0;
          applyDamageToPlayer(state, z.damage, (z.x + z.x2) * 0.5, (z.y + z.y2) * 0.5, { isBoss: Boolean(z.bossId) });
          if (!wasInvulnW) {
            applyStatusToPlayer(state, 'ROOT', 60);
            spawnFloatText(state, p.x, p.y - 34, 'SNARED!', '#f472b6', 1.0, 28);
          }
        }
      }
      continue;
    }

    const dZone = Math.hypot(p.x - z.x, p.y - z.y);
    const inZone = dZone <= z.radius + p.hurtboxRadius * 0.7;
    if (inZone) {
      if (z.blocksMovement) {
        const minSep = z.radius + p.hurtboxRadius * 0.75;
        const ux = dZone > 0.001 ? (p.x - z.x) / dZone : 1;
        const uy = dZone > 0.001 ? (p.y - z.y) / dZone : 0;
        p.x = z.x + ux * minSep;
        p.y = z.y + uy * minSep;
        clampToArena(state, p, 24);
      }
      if (z.hitOnce && !z.didHit) {
        z.didHit = true;
        const wasInvulnZo = p.invulnFrames > 0 || (p.grazeInvulnFrames || 0) > 0;
        applyDamageToPlayer(state, z.damage, z.x, z.y, { isBoss: Boolean(z.bossId) });
        if (!wasInvulnZo && z.statusEffect) applyStatusToPlayer(state, z.statusEffect, z.statusFrames || 90, z.x, z.y);
      } else if (!z.hitOnce && z.lifeFrames % (z.tickInterval || 30) === 0) {
        const wasInvulnZt = p.invulnFrames > 0 || (p.grazeInvulnFrames || 0) > 0;
        applyDamageToPlayer(state, z.damage, z.x, z.y, { isBoss: Boolean(z.bossId) });
        if (!wasInvulnZt && z.statusEffect) applyStatusToPlayer(state, z.statusEffect, z.statusFrames || 90, z.x, z.y);
      }
    }
  }

  const triggerEnemyProjEnd = (pr, didHitPlayer) => {
    if (pr.shatterOnEnd) {
      const shardCount = 8;
      const shRad = pr.shatterRadius || 180;
      const baseDmg = pr.shatterDamage || pr.damage || 16;
      for (let k = 0; k < shardCount; k++) {
        const ang = (Math.PI * 2 * k) / shardCount;
        spawnProjectile(state, {
          owner: 'enemy', kind: 'boss_shard', packKey: pr.packKey, spriteKey: pr.spriteKey || 'F2_ORB',
          bossId: pr.bossId || 'frost', attackId: pr.attackId || 'A02',
          isFragment: true, fragmentIndex: k,
          x: pr.x, y: pr.y, vx: Math.cos(ang) * 4.4, vy: Math.sin(ang) * 4.4,
          radius: 10, damage: Math.round(baseDmg * 0.72), colorHex: '#38bdf8',
          statusEffect: 'CHILL', statusFrames: 120,
          maxLifeFrames: 52, maxRangePx: shRad, cellW: 1.55, cellH: 2.3,
        });
      }
      spawnAttackZone(state, {
        kind: 'frost_orb_shatter_impact', bossId: pr.bossId || 'frost', attackId: pr.attackId || 'A02',
        packKey: pr.packKey, spriteKey: pr.spriteKey || 'F2_ORB',
        x: pr.x, y: pr.y, radius: Math.round(shRad * 0.65), damage: baseDmg,
        maxLifeFrames: 36, warmupFrames: 0, hitOnce: true, statusEffect: 'CHILL', statusFrames: 120,
        colorHex: '#7dd3fc',
      });
      state.events.push({ type: 'frostOrbShatter', x: pr.x, y: pr.y, shards: 8 });
    } else if (pr.spriteKey === 'F1_BOLT') {
      spawnAttackZone(state, {
        kind: didHitPlayer ? 'frost_bolt_contact' : 'frost_bolt_residue',
        bossId: 'frost', attackId: 'A01', packKey: pr.packKey, spriteKey: 'F1_BOLT',
        x: pr.x, y: pr.y, radius: 38, damage: 0, maxLifeFrames: 26, visualOnly: true,
        colorHex: '#7dd3fc',
      });
    } else if (pr.plantOnEnd) {
      const zonesList = state.zones || [];
      let plantedCount = 0;
      let oldestPlantedIdx = -1;
      for (let zi = 0; zi < zonesList.length; zi++) {
        if (zonesList[zi].kind === 'isoka_planted_card') {
          if (oldestPlantedIdx < 0) oldestPlantedIdx = zi;
          plantedCount++;
        }
      }
      if (plantedCount >= 5 && oldestPlantedIdx >= 0) {
        zonesList.splice(oldestPlantedIdx, 1);
      }
      spawnAttackZone(state, {
        kind: 'isoka_planted_card', bossId: 'isoka', attackId: 'A01',
        packKey: pr.packKey, spriteKey: pr.spriteKey,
        x: pr.x, y: pr.y, radius: 24, damage: Math.round(pr.damage * 0.65),
        maxLifeFrames: 900, tickInterval: 45, colorHex: '#f472b6',
      });
    } else if (pr.spawnZoneOnEnd) {
      spawnAttackZone(state, { ...pr.spawnZoneOnEnd, x: pr.spawnZoneOnEnd.x ?? pr.x, y: pr.spawnZoneOnEnd.y ?? pr.y });
    }
  };

  const projs = state.pools.projectiles;
  const minX = state.marginX;
  const maxX = state.arenaW - state.marginX;
  const minY = state.marginY;
  const maxY = state.arenaH - 28;
  // Hoist 2.5D hurt-volume bounds outside the 512-slot projectile loop to avoid per-projectile allocations
  const pHurtR = (p.hurtboxRadius || 15) * ENGINE_CONSTANTS.HITBOX_FORGIVENESS_SCALE;
  const pZMin = pBodyZones ? pBodyZones.hurtVolume.zMin : 0;
  const pZMax = pBodyZones ? pBodyZones.hurtVolume.zMax : null;
  const enemies = state.enemies;
  const enZMinArr = state._enZMinScratch || (state._enZMinScratch = []);
  const enZMaxArr = state._enZMaxScratch || (state._enZMaxScratch = []);
  const enLen = enemies.length;
  enZMinArr.length = enLen;
  enZMaxArr.length = enLen;
  for (let ei = 0; ei < enLen; ei++) {
    const en = enemies[ei];
    if (en.dead || en.hp <= 0) continue;
    const eb = resolveEntity25DSpatialBody(en);
    enZMinArr[ei] = eb.hurtVolume.zMin;
    enZMaxArr[ei] = eb.hurtVolume.zMax;
  }

  for (let i = 0; i < projs.length; i++) {
    const pr = projs[i];
    if (!pr.active) continue;
    if (!Number.isFinite(pr.x) || !Number.isFinite(pr.y) || !Number.isFinite(pr.vx) || !Number.isFinite(pr.vy)) {
      pr.active = false;
      state.rejectedProjectileCount = (state.rejectedProjectileCount || 0) + 1;
      continue;
    }
    pr.lifeFrames++;
    if (pr.lifeFrames > pr.maxLifeFrames) {
      if (pr.owner === 'enemy') triggerEnemyProjEnd(pr, false);
      pr.active = false;
      continue;
    }

    if (pr.boomerangAtFrame > 0 && !pr.returnedOnce && pr.lifeFrames >= pr.boomerangAtFrame) {
      pr.returnedOnce = true;
      if (pr.owner === 'player' && state.player) {
        const spd = Math.hypot(pr.vx, pr.vy) || 8.5;
        const aBack = Math.atan2(state.player.y - pr.y, state.player.x - pr.x);
        pr.vx = Math.cos(aBack) * spd;
        pr.vy = Math.sin(aBack) * spd;
      } else {
        const caster = (!pr.straightReturn && pr.casterEntityId) ? state.enemies.find((e) => e.id === pr.casterEntityId && !e.dead) : null;
        if (caster) {
          const spd = Math.hypot(pr.vx, pr.vy) || 7.2;
          const aBack = Math.atan2(caster.y - pr.y, caster.x - pr.x);
          pr.vx = Math.cos(aBack) * spd;
          pr.vy = Math.sin(aBack) * spd;
        } else {
          pr.vx = -pr.vx;
          pr.vy = -pr.vy;
        }
      }
    }

    if (pr.homing && pr.owner === 'player') {
      const target = getNearestEnemy(state, pr.x, pr.y);
      if (target) {
        const dx = target.x - pr.x;
        const dy = target.y - pr.y;
        const dist = Math.hypot(dx, dy);
        const spd = Math.hypot(pr.vx, pr.vy) || 8;
        const desired = Math.atan2(dy, dx);
        const cur = Math.atan2(pr.vy, pr.vx);
        let diff = desired - cur;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        // Close-range adaptive steering prevents wolves/summons from orbiting outside Frost or Lina hurtbox
        const maxTurn = dist < 175 ? 0.34 : 0.16;
        const nextAng = cur + Math.max(-maxTurn, Math.min(maxTurn, diff));
        pr.vx = Math.cos(nextAng) * spd;
        pr.vy = Math.sin(nextAng) * spd;
      }
    } else if (pr.homingTurnRate > 0 && pr.owner === 'enemy' && p.hp > 0 && pr.lifeFrames < 46) {
      const spd = Math.hypot(pr.vx, pr.vy) || 6;
      const desired = Math.atan2(p.y - pr.y, p.x - pr.x);
      const cur = Math.atan2(pr.vy, pr.vx);
      let diff = desired - cur;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      const turn = Math.max(-pr.homingTurnRate, Math.min(pr.homingTurnRate, diff));
      const nextAng = cur + turn;
      pr.vx = Math.cos(nextAng) * spd;
      pr.vy = Math.sin(nextAng) * spd;
    }

    if (pr.growRate > 0 && (!pr.maxRadius || pr.radius < pr.maxRadius)) {
      pr.radius = pr.maxRadius ? Math.min(pr.maxRadius, pr.radius + pr.growRate) : (pr.radius + pr.growRate);
    }

    pr.vx += pr.ax; pr.vy += pr.ay;
    let stepVx = pr.vx;
    let stepVy = pr.vy;
    if (pr.loopAmp > 0) {
      const baseSpd = Math.hypot(pr.vx, pr.vy) || 1;
      const nx = -pr.vy / baseSpd;
      const ny = pr.vx / baseSpd;
      const osc = Math.cos(pr.lifeFrames * (pr.loopFreq || 0.22) + (pr.loopPhase || 0)) * pr.loopAmp;
      stepVx += nx * osc;
      stepVy += ny * osc;
    }
    // Capture pre-step position for swept collision and real motion-history trail sampling
    pr.prevX = pr.x;
    pr.prevY = pr.y;
    // Sustained orbiting projectiles (e.g. Isoka A03 Blessed Hammer 9-Card 5.0s outer ring orbit)
    if (pr.orbitMode) {
      pr.orbitHoverFrames--;
      const caster = pr.orbitCasterId ? state.enemies.find((e) => e.id === pr.orbitCasterId && !e.dead) : null;
      const ox = caster ? caster.x : pr.orbitCenterX;
      const oy = caster ? caster.y : pr.orbitCenterY;
      pr.orbitAngle += pr.orbitSpeed || 0.048;
      pr.x = ox + Math.cos(pr.orbitAngle) * pr.orbitRadius;
      pr.y = oy + Math.sin(pr.orbitAngle) * pr.orbitRadius;
      const mdx = pr.x - pr.prevX;
      const mdy = pr.y - pr.prevY;
      if (mdx * mdx + mdy * mdy > 1e-6) pr.travelAngle = Math.atan2(mdy, mdx);
      pushProjectileTrailSample(pr, pr.x, pr.y);
      pr.angle = pr.spin ? pr.angle + pr.spin : pr.orbitAngle + Math.PI * 0.5;
      if (pr.orbitHoverFrames <= 0) {
        if (pr.owner === 'enemy') triggerEnemyProjEnd(pr, false);
        pr.active = false;
        continue;
      }
    } else {
      pr.x += stepVx; pr.y += stepVy;
      const stepDist = Math.hypot(stepVx, stepVy);
      pr.traveledPx += stepDist;
      if (stepDist > 1e-4) pr.travelAngle = Math.atan2(stepVy, stepVx);
      pushProjectileTrailSample(pr, pr.x, pr.y);

      if (pr.orbitRadius > 0 && pr.orbitHoverFrames > 0 && pr.traveledPx >= pr.orbitRadius) {
        const caster = pr.orbitCasterId ? state.enemies.find((e) => e.id === pr.orbitCasterId && !e.dead) : null;
        pr.orbitCenterX = caster ? caster.x : (pr.x - Math.cos(Math.atan2(pr.vy, pr.vx)) * pr.orbitRadius);
        pr.orbitCenterY = caster ? caster.y : (pr.y - Math.sin(Math.atan2(pr.vy, pr.vx)) * pr.orbitRadius);
        pr.orbitAngle = Math.atan2(pr.y - pr.orbitCenterY, pr.x - pr.orbitCenterX);
        pr.orbitMode = true;
      }

      if (pr.bungeeTurnsLeft > 0) {
        pr.bungeeLegTraveled += stepDist;
        if (pr.bungeeLegTraveled >= (pr.bungeeLegRange || 220)) {
          pr.bungeeLegTraveled = 0;
          pr.bungeeTurnsLeft--;
          if (Array.isArray(pr.bungeePath)) pr.bungeePath.push({ x: pr.x, y: pr.y });
          const spd = Math.hypot(pr.vx, pr.vy) || 8.0;
          const curAng = Math.atan2(pr.vy, pr.vx);
          const sign = pr.bungeeFixedSign
            ? pr.bungeeFixedSign
            : (Math.sin(Math.atan2(p.y - pr.y, p.x - pr.x) - curAng) >= 0 ? 1 : -1);
          const nextAng = curAng + sign * (Math.PI * 0.5);
          pr.vx = Math.cos(nextAng) * spd;
          pr.vy = Math.sin(nextAng) * spd;
          spawnParticle(state, pr.x, pr.y, 0, 0, '#f472b6', 5, 16, '✦');
        }
      }

      if (pr.hopAmp > 0) {
        pr.wz = Math.abs(Math.sin(pr.lifeFrames * (pr.hopFreq || 0.24))) * pr.hopAmp;
      } else if (pr.startWz > 0) {
        const travelProg = pr.maxRangePx > 0
          ? Math.min(1, pr.traveledPx / Math.max(1, pr.maxRangePx))
          : Math.min(1, pr.lifeFrames / Math.max(1, pr.maxLifeFrames || 60));
        const endWz = Number.isFinite(pr.targetWz) ? pr.targetWz : 6;
        pr.wz = Math.max(0, pr.startWz + (endWz - pr.startWz) * travelProg);
      }

      if (pr.maxRangePx > 0 && pr.traveledPx > pr.maxRangePx) {
        if (pr.owner === 'enemy') triggerEnemyProjEnd(pr, false);
        pr.active = false;
        continue;
      }
      pr.angle = pr.spin ? pr.angle + pr.spin : Math.atan2(pr.vy, pr.vx);
    }

    let hitWall = false;
    if (pr.x < minX || pr.x > maxX) {
      if (pr.bounceLeft > 0) { pr.vx = -pr.vx; pr.x = Math.max(minX, Math.min(maxX, pr.x)); pr.bounceLeft--; }
      else hitWall = true;
    }
    if (pr.y < minY || pr.y > maxY) {
      if (pr.bounceLeft > 0) { pr.vy = -pr.vy; pr.y = Math.max(minY, Math.min(maxY, pr.y)); pr.bounceLeft--; }
      else hitWall = true;
    }
    if (hitWall) {
      if (pr.owner === 'enemy') triggerEnemyProjEnd(pr, false);
      pr.active = false;
      continue;
    }

    // Solid sculpted kiting pillars block/deflect standard projectiles (visual-only melee slash arcs glide cleanly)
    if (!pr.visualOnly && !state.spaceInvaders?.active && state.obstacles?.length) {
      const hitOb = projectileHitsObstacle(pr, state.obstacles);
      if (hitOb) {
        if (pr.bounceLeft > 0) {
          const nx = pr.x - hitOb.x;
          const ny = pr.y - hitOb.y;
          const nLen = Math.hypot(nx, ny) || 1;
          const ux = nx / nLen;
          const uy = ny / nLen;
          const dot = pr.vx * ux + pr.vy * uy;
          pr.vx -= 2 * dot * ux;
          pr.vy -= 2 * dot * uy;
          pr.x = hitOb.x + ux * ((hitOb.radius || 42) + (pr.radius || 8) + 2);
          pr.y = hitOb.y + uy * ((hitOb.radius || 42) + (pr.radius || 8) + 2);
          pr.bounceLeft--;
        } else {
          spawnParticle(state, pr.x, pr.y, -pr.vx * 0.25, -pr.vy * 0.25, pr.colorHex || '#94a3b8', 2.4, 12, '*');
          if (pr.owner === 'enemy') triggerEnemyProjEnd(pr, false);
          pr.active = false;
          continue;
        }
      }
    }

    const prZHalf = (typeof pr.strikeThicknessZ === 'number' ? pr.strikeThicknessZ : 28) * 0.5;
    const prHasZ = typeof pr.elevationZ === 'number';
    const prZMin = prHasZ ? pr.elevationZ - prZHalf : 0;
    const prZMax = prHasZ ? pr.elevationZ + prZHalf : 0;

    if (pr.owner === 'enemy' && !pr.visualOnly && pr.damage > 0 && p.hp > 0) {
      const zOk = !prHasZ || pZMax === null || !(prZMin > pZMax || prZMax < pZMin);
      if (zOk && sweptProjectileHitsCircle(pr, p.x, p.y, pHurtR)) {
        if (pr.hookPullCasterId && !pr.hookLatchedPlayer) {
          pr.hookLatchedPlayer = true;
          pr.returnedOnce = true;
          const caster = state.enemies.find((e) => e.id === pr.hookPullCasterId && !e.dead);
          if (caster) {
            const spd = Math.max(12.5, Math.hypot(pr.vx, pr.vy) || 12.5);
            const aBack = Math.atan2(caster.y - pr.y, caster.x - pr.x);
            pr.vx = Math.cos(aBack) * spd;
            pr.vy = Math.sin(aBack) * spd;
            p.hookPull = { casterId: caster.id, framesLeft: pr.hookPullMaxFrames || 38, speed: spd };
            spawnFloatText(state, p.x, p.y - 36, 'HOOKED!', '#fbbf24', 1.15, 36);
            state.events.push({ type: 'hookLatch', bossId: pr.bossId, x: p.x, y: p.y });
          }
          const wasInvulnH = p.invulnFrames > 0 || (p.grazeInvulnFrames || 0) > 0;
          applyDamageToPlayer(state, pr.damage, pr.x, pr.y, { isBoss: Boolean(pr.bossId), isOhk: Boolean(pr.isOhk) });
          if (!wasInvulnH && pr.statusEffect) applyStatusToPlayer(state, pr.statusEffect, pr.statusFrames || 120, pr.x, pr.y);
          pr.active = false;
          continue;
        }
        const wasInvulnP = p.invulnFrames > 0 || (p.grazeInvulnFrames || 0) > 0;
        applyDamageToPlayer(state, pr.damage, pr.x, pr.y, { isBoss: Boolean(pr.bossId), isOhk: Boolean(pr.isOhk) });
        if (!wasInvulnP && pr.statusEffect) applyStatusToPlayer(state, pr.statusEffect, pr.statusFrames || 120, pr.x, pr.y);
        triggerEnemyProjEnd(pr, true);
        pr.active = false;
        continue;
      }
    } else if (pr.owner === 'player') {
      for (let eIdx = 0; eIdx < enLen; eIdx++) {
        const en = enemies[eIdx];
        if (en.dead || en.hp <= 0 || en.id === pr.lastHitId) continue;
        if (pr.sharedHitMobIds && pr.sharedHitMobIds.includes(en.id)) continue;
        if (prHasZ && (prZMin > enZMaxArr[eIdx] || prZMax < enZMinArr[eIdx])) continue;
        if (sweptProjectileHitsCircle(pr, en.x, en.y, en.hurtboxRadius || 28)) {
          pr.lastHitId = en.id;
          if (pr.sharedHitMobIds) pr.sharedHitMobIds.push(en.id);
          const hitDealt = applyDamageToEnemy(state, en, pr.damage, pr.isCrit, pr.isDeadly, { physDamage: pr.physDamage, eleDamage: pr.eleDamage });

          if (hitDealt > 0 && !en.dead && pr.element && pr.element !== 'physical') {
            const reactRes = applyElementalAuraAndReaction(state, en, pr.element, hitDealt, st.eleDmgPct || 0, p.heroForm || 'base');
            if (reactRes.triggered && reactRes.bonusDamage > 0) {
              applyDamageToEnemy(state, en, reactRes.bonusDamage, false, false);
              spawnFloatText(state, en.x, en.y - 42, `${reactRes.reaction.name.toUpperCase()}!`, reactRes.reaction.colorHex || '#facc15', 1.15, 44);
            }
            if (!en.dead && pr.secondaryAura && pr.secondaryAura !== pr.element && pr.secondaryAura !== 'physical') {
              const secRes = applyElementalAuraAndReaction(state, en, pr.secondaryAura, hitDealt, st.eleDmgPct || 0, p.heroForm || 'base');
              if (secRes.triggered && secRes.bonusDamage > 0) {
                applyDamageToEnemy(state, en, secRes.bonusDamage, false, false);
                spawnFloatText(state, en.x, en.y - 54, `${secRes.reaction.name.toUpperCase()}!`, secRes.reaction.colorHex || '#facc15', 1.1, 40);
              }
            }
          }

          if (pr.explodeRadius > 0) {
            const blastDmg = Math.round(pr.damage * 0.65);
            for (let bIdx = 0; bIdx < enLen; bIdx++) {
              const other = enemies[bIdx];
              if (!other || other.dead || other.hp <= 0 || other.id === en.id) continue;
              if (Math.hypot(other.x - pr.x, other.y - pr.y) <= pr.explodeRadius + (other.hurtboxRadius || 24)) {
                applyDamageToEnemy(state, other, blastDmg, false, false);
              }
            }
            for (let k = 0; k < 8; k++) {
              const ba = (Math.PI * 2 * k) / 8;
              spawnParticle(state, pr.x, pr.y, Math.cos(ba) * 3.4, Math.sin(ba) * 3.4, pr.colorHex || '#fb923c', 4, 16, '*');
            }
          }

          if (pr.splitOnImpact) {
            pr.splitOnImpact = false;
            for (const dAng of [-0.45, 0.45]) {
              const sAng = pr.angle + dAng;
              spawnProjectile(state, {
                owner: 'player', kind: 'dropskill', dropComboKey: pr.dropComboKey || '',
                x: pr.x, y: pr.y,
                vx: Math.cos(sAng) * 7.2, vy: Math.sin(sAng) * 7.2,
                radius: 9, damage: Math.round(pr.damage * 0.65),
                element: pr.element, colorHex: pr.colorHex, maxLifeFrames: 55, maxRangePx: 220, lastHitId: en.id, isDropSkill: true,
              });
            }
          }

          if (pr.pierceLeft > 0) pr.pierceLeft--;
          else if (pr.bounceLeft > 0) {
            pr.bounceLeft--;
            const nextT = state.enemies.find((other) => !other.dead && other.hp > 0 && other.id !== en.id);
            if (nextT) {
              const spd = Math.hypot(pr.vx, pr.vy) || 8;
              const ang = Math.atan2(nextT.y - pr.y, nextT.x - pr.x);
              pr.vx = Math.cos(ang) * spd;
              pr.vy = Math.sin(ang) * spd;
            } else pr.vx = -pr.vx;
          } else pr.active = false;
          break;
        }
      }

      // Drop Skill & Elemental Citadel Environmental Interactions
      if (pr.active && Array.isArray(state.citadelProps) && state.citadelProps.length > 0) {
        const comboUpper = String(pr.dropComboKey || '').toUpperCase();
        const elLower = String(pr.element || '').toLowerCase();
        for (let cpIdx = 0; cpIdx < state.citadelProps.length; cpIdx++) {
          const prop = state.citadelProps[cpIdx];
          if (!prop || prop.triggered || (prop.cooldown || 0) > 0) continue;
          const distP = Math.hypot(prop.x - pr.x, prop.y - pr.y);
          if (distP > prop.radius + (pr.radius || 12)) continue;
          const matchEl = prop.triggerElements?.includes(elLower);
          const matchSkill = prop.triggerSkills?.some((sk) => comboUpper.includes(sk));
          if (!matchEl && !matchSkill) continue;

          if (prop.kind === 'cracked_cache') {
            prop.triggered = true;
            p.potionCharges = Math.min(p.maxPotionCharges || 3, (p.potionCharges || 0) + 1);
            spawnFloatText(state, prop.x, prop.y - 24, 'CACHE BREACHED +POTION', '#fb923c', 1.05, 52);
            state.events.push({ type: 'citadelPropTriggered', kind: prop.kind, skill: comboUpper || elLower });
          } else if (prop.kind === 'ember_vent') {
            prop.triggered = true;
            p.shieldHp = Math.min(Math.round(p.maxHp * 0.4), (p.shieldHp || 0) + 18);
            spawnFloatText(state, prop.x, prop.y - 24, 'VENT QUENCHED +18 WARD', '#38bdf8', 1.05, 52);
            state.events.push({ type: 'citadelPropTriggered', kind: prop.kind, skill: comboUpper || elLower });
          } else if (prop.kind === 'rune_pylon') {
            prop.cooldown = 180;
            const shockDmg = Math.max(14, Math.round(pr.damage * 0.85));
            for (let eIdx = 0; eIdx < enLen; eIdx++) {
              const other = enemies[eIdx];
              if (!other || other.dead || other.hp <= 0) continue;
              if (Math.hypot(other.x - prop.x, other.y - prop.y) <= 240) {
                applyDamageToEnemy(state, other, shockDmg, false, false);
              }
            }
            spawnFloatText(state, prop.x, prop.y - 24, 'PYLON RESONANCE!', '#facc15', 1.05, 48);
            state.events.push({ type: 'citadelPropTriggered', kind: prop.kind, skill: comboUpper || elLower });
          } else if (prop.kind === 'shard_mirror') {
            prop.cooldown = 150;
            const nearest = getNearestEnemy(state, prop.x, prop.y);
            const mAng = nearest ? Math.atan2(nearest.y - prop.y, nearest.x - prop.x) : pr.angle + Math.PI;
            spawnProjectile(state, {
              owner: 'player', kind: 'dropskill', dropComboKey: pr.dropComboKey || 'SPLIT',
              x: prop.x, y: prop.y, vx: Math.cos(mAng) * 10.5, vy: Math.sin(mAng) * 10.5,
              radius: 10, damage: Math.max(12, Math.round(pr.damage * 0.8)),
              element: pr.element || 'void', colorHex: '#e879f9', maxLifeFrames: 70, homing: true, isDropSkill: true,
            });
            spawnFloatText(state, prop.x, prop.y - 24, 'PRISM REFRACTED!', '#f0abfc', 1.05, 48);
            state.events.push({ type: 'citadelPropTriggered', kind: prop.kind, skill: comboUpper || elLower });
          }
          for (let k = 0; k < 8; k++) {
            const pa = (Math.PI * 2 * k) / 8;
            spawnParticle(state, prop.x, prop.y, Math.cos(pa) * 3.0, Math.sin(pa) * 3.0, '#fef08a', 3.5, 18, '*');
          }
        }
      }
    }
  }

  for (let i = state.ascendingSouls.length - 1; i >= 0; i--) {
    const sl = state.ascendingSouls[i];
    sl.life++;
    sl.y += sl.vy;
    if (sl.life >= sl.maxLife) state.ascendingSouls.splice(i, 1);
  }

  const parts = state.pools.particles;
  for (let i = 0; i < parts.length; i++) {
    const pt = parts[i];
    if (!pt.active) continue;
    pt.life++;
    if (pt.life >= pt.maxLife) { pt.active = false; continue; }
    if (pt.mode === PARTICLE_MODES.INWARD_WINDUP) {
      const pull = 0.14;
      pt.vx += (pt.targetX - pt.x) * pull * 0.25;
      pt.vy += (pt.targetY - pt.y) * pull * 0.25;
      pt.vz += (pt.targetZ - pt.wz) * pull * 0.22;
    }
    pt.x += pt.vx;
    pt.y += pt.vy;
    pt.wz = (pt.wz || 0) + (pt.vz || 0);
    if (pt.gravity) {
      pt.vz = (pt.vz || 0) - pt.gravity;
      if (pt.wz < 0) {
        pt.wz = 0;
        pt.vz = Math.abs(pt.vz) * 0.35;
      }
    } else if (pt.wz < 0) {
      pt.wz = 0;
    }
    pt.vx *= pt.drag;
    pt.vy *= pt.drag;
  }

  const fts = state.pools.floatTexts;
  for (let i = 0; i < fts.length; i++) {
    const ft = fts[i];
    if (!ft.active) continue;
    ft.life++;
    if (ft.life >= ft.maxLife) { ft.active = false; continue; }
    ft.y += ft.vy; ft.vy *= 0.96;
  }

  // Standardized dual-radius hull sync + unit separation (prevents trash mobs from stacking into one glyph)
  p.facingRad = p.aimAngle;
  if (state.enemies.length > 0) {
    for (let i = 0; i < state.enemies.length; i++) {
      const en = state.enemies[i];
      if (!en || en.dead || en.hp <= 0) continue;
      stepVisualHitstop(en);
      if ((en.auraFrames || 0) > 0) {
        en.auraFrames--;
        if (en.auraFrames === 0) { en.auraElement = null; en.elementalAura = null; }
      }
      if ((en.chillFrames || 0) > 0) en.chillFrames--;
      if ((en.flinchFrames || 0) > 0) en.flinchFrames--;
      if ((en.armorShredFrames || 0) > 0) {
        en.armorShredFrames--;
        if (en.armorShredFrames === 0) en.armorShredMult = 1;
      }
      if (!en.isBoss) {
        const mobAnim = (en.flinchFrames || 0) > 0
          ? UNIVERSAL_ANIM_STATES.HIT_REACT
          : (en.pose === 'active')
            ? UNIVERSAL_ANIM_STATES.ATTACK
            : UNIVERSAL_ANIM_STATES.WALK;
        stepEntityAnimController(en, mobAnim, 16);
      }
      if (!en.hullClass || !Number.isFinite(en.collisionRadius)) {
        applyStandardHullToEntity(en, { isBoss: Boolean(en.isBoss), isElite: Boolean(en.isElite) });
      }
      resolveCircleObstacleCollisions(en, state.obstacles, en.collisionRadius || (en.isBoss ? 32 : 16));
    }
    if (state.enemies.length > 1) {
      resolveUnitSeparation(state.enemies, {
        minX: state.marginX,
        maxX: state.arenaW - state.marginX,
        minY: state.marginY,
        maxY: state.arenaH - state.marginY,
      }, 1);
    }
  }

  // Smooth damped follow-camera with subtle aim look-ahead clamped cleanly inside 4-5x world bounds
  if (!state.camera) {
    snapCameraToPlayer(state);
  } else {
    const viewW = state.viewW || ENGINE_CONSTANTS.VIEWPORT_W || 1280;
    const viewH = state.viewH || ENGINE_CONSTANTS.VIEWPORT_H || 760;
    const maxCamX = Math.max(0, (state.arenaW || viewW) - viewW);
    const maxCamY = Math.max(0, Math.round((state.arenaH || viewH) * FLOOR_SQUASH) - viewH);
    const lookX = state.input?.useCursorAim && !state.spaceInvaders?.active
      ? Math.max(-54, Math.min(54, ((state.input.aimX ?? p.x) - p.x) * 0.12))
      : 0;
    const lookY = state.input?.useCursorAim && !state.spaceInvaders?.active
      ? Math.max(-40, Math.min(40, ((state.input.aimY ?? p.y) - p.y) * FLOOR_SQUASH * 0.12))
      : 0;
    const targetCamX = Math.max(0, Math.min(maxCamX, p.x + lookX - viewW * 0.5));
    const targetCamY = Math.max(0, Math.min(maxCamY, p.y * FLOOR_SQUASH + lookY - viewH * 0.5));
    state.camera.viewW = viewW;
    state.camera.viewH = viewH;
    state.camera.x += (targetCamX - state.camera.x) * 0.14;
    state.camera.y += (targetCamY - state.camera.y) * 0.14;
  }

  if (state.recordSimInput || state.debugShowHulls) {
    recordSimInputFrame(state.simInputLog, state.tick, {
      mx,
      my,
      aimX: state.input.aimX,
      aimY: state.input.aimY,
      attack: Boolean(state.input.attack),
      dash: p.dashActiveFrames === 10,
      potion: p.potionCooldownFrames === 90,
    });
    state.lastStateHash = computeSimStateHash(state);
  }
}

export { triggerBufferedAction, D2_IAS_BREAKPOINTS_PCT, computeSimStateHash };
