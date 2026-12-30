/**
 * KIZUNA Universal Scale & Collision Calibration Mode + Parity Tools (CMP-22)
 *
 * Modular Boss Sandbox overlay powered exclusively by live production math:
 * - src/game/scale_projection_contract.mjs (1 WU = 64px, 0.52/0.58 hero scales, heightZ bands)
 * - src/game/attack_spatial_contract.mjs (buildAuthoritativeAttackEnvelope, evaluateWorld25DWeaponContact,
 *   buildCanonicalEventTimeline, evaluateAttackNotifyState, reconcileAnimationVsMechanicReach)
 * - src/game/hero_avatar_rig.mjs (getHeroRenderScale, HERO_FOOT_OFFSET_Y)
 *
 * Provides:
 * 1. Live 1.0x gameplay scale ruler + Sev/SevF 2.5D vertical hurtbox & socket overlay next to any boss
 * 2. Timeline Event Inspector (F00..F15 stage/notify/hit-window audit)
 * 3. Trajectory Recorder (full 16-frame weapon grip/head/tip + swept capsule capture & JSON export)
 * 4. Accuracy Heatmap (grid contact evaluation comparing live 2.5D hits vs floor telegraph footprint)
 */

import {
  WORLD_UNIT_PX,
  HERO_RENDER_SCALES,
  ELEVATION_Z_BANDS,
  wuToPx,
  pxToWu,
  getEntityDimensionsPx,
  evaluateElevationContact,
} from '../game/scale_projection_contract.mjs';
import { getHeroDisplayName } from '../game/canonical_names.mjs';
import {
  getCalibratedAttackProfile,
  buildCanonicalEventTimeline,
  evaluateAttackNotifyState,
  buildAuthoritativeAttackEnvelope,
  evaluateWorld25DWeaponContact,
  reconcileAnimationVsMechanicReach,
  isPointInsideSpatialShape,
} from '../game/attack_spatial_contract.mjs';
import {
  HERO_FOOT_OFFSET_Y,
  getHeroRenderScale,
} from '../game/hero_avatar_rig.mjs';
import {
  UNIVERSAL_ANIM_STATES,
  BOSS_SECONDARY_MOTION_BINDINGS,
  evaluateWeaponPhaseMotion,
  getWeaponClassPhaseCurve,
  computeWeaponTransformSnapshot,
} from '../game/universal_animation_controller.mjs';
import {
  BOSS_ENHANCEMENT_SCHEMA_VERSION,
  resolveBossEnhancement,
} from '../game/boss_enhancement_layer.mjs';
import {
  BASE_BOSS_SCALE,
  FLOOR_SQUASH,
  HEIGHT_SCALE,
  FROST_VISIBLE_BODY_BENCHMARK,
  BOSS_VISIBLE_BODY_METRICS,
  normalizeCanonicalBossId,
  resolveCanonicalBossScale,
} from '../shared/projection_38deg.mjs';
import {
  resolveWorldWeaponSocket,
  resolveRoninAnimatedBladeWorld,
  evaluateDeterministicAttackReach,
} from '../game/boss_socket_sidecar.mjs';
import {
  deriveTelegraphFromHitbox,
  resolveTelegraphDangerStyle,
} from '../game/telegraph_truth.mjs';

export const CALIBRATION_OVERLAY_VERSION = '1.0.0-cmp22';
export const WAVE2_FORENSIC_OVERLAY_VERSION = '2.0.0-wave2-forensic';
export const CALIBRATION_CONSOLIDATED_CONTRACT = true;

export const WAVE2_TEN_STAGES = Object.freeze([
  { idx: 0, id: 'SOURCE_ART',  label: '1. Source Art',  frameIdx: 0 },
  { idx: 1, id: 'ANIMATION',   label: '2. Animation',   frameIdx: 1 },
  { idx: 2, id: 'FORMATION',   label: '3. Formation',   frameIdx: 2 },
  { idx: 3, id: 'PROJECTILE',  label: '4. Projectile',  frameIdx: 4 },
  { idx: 4, id: 'TRAJECTORY',  label: '5. Trajectory',  frameIdx: 5 },
  { idx: 5, id: 'TELEGRAPH',   label: '6. Telegraph',   frameIdx: 5 },
  { idx: 6, id: 'COLLISION',   label: '7. Collision',   frameIdx: 6 },
  { idx: 7, id: 'DAMAGE',      label: '8. Damage',      frameIdx: 7 },
  { idx: 8, id: 'IMPACT',      label: '9. Impact',      frameIdx: 8 },
  { idx: 9, id: 'RECOVERY',    label: '10. Recovery',   frameIdx: 12 },
]);

export function inspectWeaponClassCurve(weaponType = 'Sword', sampleCount = 16) {
  const curve = getWeaponClassPhaseCurve(weaponType);
  const samples = [];
  const n = Math.max(2, Math.round(sampleCount));
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const snap = computeWeaponTransformSnapshot(weaponType, t, 0, 0, 0);
    samples.push({
      t: Number(t.toFixed(3)),
      phase: snap.phase,
      isReleaseWindow: snap.isReleaseWindow,
      isCancelOpen: snap.isCancelOpen,
      reachPx: Number(snap.reachPx.toFixed(2)),
      smearAlpha: Number(snap.smearAlpha.toFixed(3)),
    });
  }
  return {
    weaponClass: curve.weaponClass,
    style: curve.style,
    isMelee: curve.isMelee,
    hitstopFramesVisualOnly: curve.hitstopFrames,
    cancelAt: curve.cancelAt,
    releaseT: curve.releaseT,
    samples,
  };
}

function extractCapsulesFromEnvelope(env) {
  const capsules = [];
  if (!env) return capsules;
  if (Array.isArray(env.collisionShapes)) {
    for (let i = 0; i < env.collisionShapes.length; i++) {
      const sh = env.collisionShapes[i];
      if (!sh) continue;
      if (sh.kind === 'capsule' || (Number.isFinite(sh.x1) && Number.isFinite(sh.x2))) {
        capsules.push({
          x: sh.x1 ?? sh.x ?? 0,
          y: sh.y1 ?? sh.y ?? 0,
          x2: sh.x2 ?? sh.x ?? 0,
          y2: sh.y2 ?? sh.y ?? 0,
          radius: sh.radius ?? sh.r ?? 14,
          station: sh.station || `SHAPE_${i}`,
        });
      } else if (sh.kind === 'circle' || Number.isFinite(sh.r)) {
        capsules.push({
          x: sh.x ?? sh.cx ?? 0,
          y: sh.y ?? sh.cy ?? 0,
          x2: sh.x ?? sh.cx ?? 0,
          y2: sh.y ?? sh.cy ?? 0,
          radius: sh.r ?? sh.radius ?? 16,
          station: sh.station || `CIRCLE_${i}`,
        });
      } else if (Number.isFinite(sh.x) && Number.isFinite(sh.y) && Number.isFinite(sh.w) && Number.isFinite(sh.h)) {
        const cx = sh.x + sh.w * 0.5;
        const cy = sh.y + sh.h * 0.5;
        capsules.push({
          x: sh.x,
          y: cy,
          x2: sh.x + sh.w,
          y2: cy,
          radius: Math.max(8, sh.h * 0.5),
          station: sh.station || `RECT_${i}`,
        });
      }
    }
  }
  if (capsules.length === 0 && env.weaponGrip && env.weaponTip) {
    capsules.push({
      x: env.weaponGrip.x,
      y: env.weaponGrip.y,
      x2: env.weaponTip.x,
      y2: env.weaponTip.y,
      radius: Math.max(12, (env.halfW || 28) * 0.35),
      station: 'WEAPON_SEGMENT',
    });
  }
  return capsules;
}

function pointInAnyShape(px, py, shapes = []) {
  if (!Array.isArray(shapes)) return false;
  for (let i = 0; i < shapes.length; i++) {
    const sh = shapes[i];
    if (!sh) continue;
    try {
      if (isPointInsideSpatialShape(px, py, sh)) return true;
    } catch (_err) {
      // Fall back to circle/capsule distance if custom shape
      const dx = px - (sh.x ?? sh.cx ?? 0);
      const dy = py - (sh.y ?? sh.cy ?? 0);
      const r = sh.r ?? sh.radius ?? 0;
      if (r > 0 && dx * dx + dy * dy <= r * r) return true;
    }
  }
  return false;
}

/**
 * Timeline Event Inspector: audits all frames (0..totalFrames-1) using live
 * buildCanonicalEventTimeline + evaluateAttackNotifyState.
 */
export function buildTimelineEventInspector(bossId, attackId = 'A01', totalFrames = 16) {
  const profile = getCalibratedAttackProfile(bossId, attackId);
  const timeline = buildCanonicalEventTimeline(profile, totalFrames);
  const frames = [];
  let activeFrameCount = 0;
  let windupSeenBeforeActive = false;
  let unwarnedDamageFrames = 0;

  for (let fi = 0; fi < totalFrames; fi++) {
    const notify = evaluateAttackNotifyState(timeline, fi, fi > 0 ? fi - 1 : null);
    const stage = notify?.phase || 'WINDUP';
    const isActive = Boolean(notify?.canDealDamage || notify?.windows?.ACTIVE_SWEPT_CONTACT?.active || stage === 'ACTIVE');
    if (stage === 'WINDUP' || notify?.windows?.WINDUP_WARNING?.active) {
      windupSeenBeforeActive = true;
    }
    if (isActive) {
      activeFrameCount++;
      if (!windupSeenBeforeActive && fi === 0) {
        unwarnedDamageFrames++;
      }
    }
    frames.push({
      frameIdx: fi,
      stage,
      isActive,
      hitWindowOpen: Boolean(notify?.canDealDamage),
      showTelegraph: Boolean(notify?.showTelegraph),
      targetLocked: Boolean(notify?.targetLocked),
      released: Boolean(notify?.released),
      eventsFired: Array.isArray(notify?.triggeredEvents) ? notify.triggeredEvents.slice() : [],
      activeStart: timeline?.ACTIVE_START ?? 6,
      activeEnd: timeline?.ACTIVE_END ?? 12,
    });
  }

  return {
    bossId,
    attackId,
    totalFrames,
    hasCalibratedProfile: Boolean(profile),
    universalAnimStates: UNIVERSAL_ANIM_STATES,
    hitstopMode: 'visual_only_sprite_micro_freeze',
    timeline,
    frames,
    activeFrameCount,
    unwarnedDamageFrames,
  };
}

/**
 * Trajectory Recorder: steps production buildAuthoritativeAttackEnvelope across
 * all frames and captures grip/head/tip coordinates, elevationZ, swept capsules,
 * and reach reconciliation against approved mechanic reach.
 */
export function recordAttackTrajectory({
  bossId = 'ronin',
  attackId = 'A01',
  originX = 480,
  originY = 340,
  aimAngle = 0,
  totalFrames = 16,
  scale = 1.0,
  spec = null,
  kpackData = null,
} = {}) {
  const profile = getCalibratedAttackProfile(bossId, attackId);
  const samples = [];
  let maxTipReachPx = 0;
  let sweptCapsuleCount = 0;

  for (let fi = 0; fi < totalFrames; fi++) {
    const env = buildAuthoritativeAttackEnvelope({
      bossId,
      attackId,
      originX,
      originY,
      aimAngle,
      frameIdx: fi,
      totalFrames,
      scale,
      spec,
      kpackData,
    });
    const capsules = extractCapsulesFromEnvelope(env);
    sweptCapsuleCount += capsules.length;

    let tipReachPx = 0;
    if (env?.weaponTip) {
      tipReachPx = Math.hypot(env.weaponTip.x - originX, env.weaponTip.y - originY);
      if (tipReachPx > maxTipReachPx) maxTipReachPx = tipReachPx;
    }

    samples.push({
      frameIdx: fi,
      stage: env?.stage || (env?.isActive ? 'ACTIVE' : 'WINDUP'),
      isActive: Boolean(env?.isActive),
      dispDx: Number((env?.dispDx || 0).toFixed(2)),
      dispDy: Number((env?.dispDy || 0).toFixed(2)),
      liftY: Number((env?.liftY || 0).toFixed(2)),
      weaponElevationZ: Number((env?.weaponElevationZ ?? 42).toFixed(2)),
      weaponGrip: env?.weaponGrip ? { x: Number(env.weaponGrip.x.toFixed(1)), y: Number(env.weaponGrip.y.toFixed(1)) } : null,
      weaponHead: env?.weaponHead ? { x: Number(env.weaponHead.x.toFixed(1)), y: Number(env.weaponHead.y.toFixed(1)) } : null,
      weaponTip: env?.weaponTip ? { x: Number(env.weaponTip.x.toFixed(1)), y: Number(env.weaponTip.y.toFixed(1)) } : null,
      tipReachPx: Number(tipReachPx.toFixed(2)),
      capsuleCount: capsules.length,
      telegraphCount: Array.isArray(env?.telegraphShapes) ? env.telegraphShapes.length : 0,
      impactPoints: Array.isArray(env?.impactPoints) ? env.impactPoints.slice() : [],
    });
  }

  const approvedMechanicReachPx = (profile?.reachPx ?? spec?.rangePx ?? 220) * (scale || 1.0);
  const reachAudit = reconcileAnimationVsMechanicReach({
    bossId,
    attackId,
    visibleMaxReachPx: maxTipReachPx,
    approvedMechanicReachPx,
  });

  return {
    version: CALIBRATION_OVERLAY_VERSION,
    bossId,
    attackId,
    origin: { x: originX, y: originY },
    aimAngle,
    scale,
    worldUnitPx: WORLD_UNIT_PX,
    totalFrames,
    maxTipReachPx: Number(maxTipReachPx.toFixed(2)),
    maxTipReachWu: Number(pxToWu(maxTipReachPx).toFixed(3)),
    sweptCapsuleCount,
    reachAudit,
    samples,
  };
}

/**
 * Accuracy Heatmap: evaluates a 2D arena grid against live production
 * evaluateWorld25DWeaponContact and compares HIT cells with projected floor telegraphs.
 */
export function computeCalibrationAccuracyHeatmap({
  bossId = 'ronin',
  attackId = 'A01',
  originX = 480,
  originY = 340,
  aimAngle = 0,
  frameIdx = 7,
  totalFrames = 16,
  scale = 1.0,
  playerForm = 'base',
  playerBaseZ = 0,
  gridHalfExtentPx = 220,
  stepPx = 28,
  spec = null,
} = {}) {
  const env = buildAuthoritativeAttackEnvelope({
    bossId,
    attackId,
    originX,
    originY,
    aimAngle,
    frameIdx,
    totalFrames,
    scale,
    spec,
  });
  const capsules = extractCapsulesFromEnvelope(env);
  const heroDims = getEntityDimensionsPx(playerForm === 'werewolf' ? 'hero_werewolf' : 'hero_humanoid');
  const weaponElevationZ = Number.isFinite(env?.weaponElevationZ) ? env.weaponElevationZ : 42;
  const weaponStrikeThicknessZ = Number.isFinite(env?.weaponStrikeThicknessZ) ? env.weaponStrikeThicknessZ : 34;

  const cells = [];
  const counts = {
    hit: 0,
    graze: 0,
    overheadClearance: 0,
    telegraphedHit: 0,
    untelegraphedHit: 0,
    falseAlarmTelegraph: 0,
    total: 0,
  };

  const safeStep = Math.max(12, Math.round(stepPx));
  for (let dy = -gridHalfExtentPx; dy <= gridHalfExtentPx; dy += safeStep) {
    for (let dx = -gridHalfExtentPx; dx <= gridHalfExtentPx; dx += safeStep) {
      const px = originX + dx;
      const py = originY + dy;
      const contact = evaluateWorld25DWeaponContact({
        weaponCapsules: capsules,
        weaponElevationZ,
        weaponStrikeThicknessZ,
        playerX: px,
        playerY: py,
        playerBaseZ,
        playerHurtboxRadius: heroDims.hurtboxRadiusPx,
        playerHeightZ: heroDims.hurtboxHeightPx,
      });
      const inTelegraph = pointInAnyShape(px, py, env?.telegraphShapes);
      const status = contact.hit
        ? 'HIT'
        : (contact.rejectionReason || 'OUT_OF_REACH');

      counts.total++;
      if (contact.hit) {
        counts.hit++;
        if (inTelegraph) counts.telegraphedHit++;
        else counts.untelegraphedHit++;
      } else if (status === 'OVERHEAD_CLEARANCE') {
        counts.overheadClearance++;
      }
      if (inTelegraph && !contact.hit) {
        counts.falseAlarmTelegraph++;
      }

      if (contact.hit || inTelegraph) {
        cells.push({
          x: Math.round(px),
          y: Math.round(py),
          status,
          inTelegraph,
          horizontalDistPx: contact.horizontalDistPx,
          elevationGapZ: contact.elevationGapZ,
        });
      }
    }
  }

  const union = counts.telegraphedHit + counts.untelegraphedHit + counts.falseAlarmTelegraph;
  const precisionPct = counts.hit > 0 ? Number(((counts.telegraphedHit / counts.hit) * 100).toFixed(1)) : 100;
  const recallDenom = counts.telegraphedHit + counts.falseAlarmTelegraph;
  const recallPct = recallDenom > 0 ? Number(((counts.telegraphedHit / recallDenom) * 100).toFixed(1)) : 100;
  const iouPct = union > 0 ? Number(((counts.telegraphedHit / union) * 100).toFixed(1)) : 100;

  return {
    bossId,
    attackId,
    frameIdx,
    stepPx: safeStep,
    weaponElevationZ,
    counts,
    precisionPct,
    recallPct,
    iouPct,
    unwarnedHitCells: counts.untelegraphedHit,
    cells,
  };
}

/**
 * Unified single-frame snapshot combining Scale Contract + Live Production Envelope
 * + 2.5D Weapon Contact + Elevation Gate + Timeline Inspector.
 */
export function evaluateCalibrationSnapshot({
  bossId = 'ronin',
  attackId = 'A01',
  originX = 480,
  originY = 340,
  playerX = 620,
  playerY = 340,
  playerGender = 'male',
  playerForm = 'base',
  playerBaseZ = 0,
  aimAngle = 0,
  frameIdx = 7,
  totalFrames = 16,
  scale = 1.0,
  spec = null,
} = {}) {
  const heroProfileId = playerForm === 'werewolf' ? 'hero_werewolf' : 'hero_humanoid';
  const heroDims = getEntityDimensionsPx(heroProfileId);
  const heroRenderScale = getHeroRenderScale({ heroForm: playerForm });
  const env = buildAuthoritativeAttackEnvelope({
    bossId,
    attackId,
    originX,
    originY,
    aimAngle,
    frameIdx,
    totalFrames,
    scale,
    spec,
  });
  const capsules = extractCapsulesFromEnvelope(env);
  const weaponElevationZ = Number.isFinite(env?.weaponElevationZ) ? env.weaponElevationZ : 42;
  const weaponStrikeThicknessZ = Number.isFinite(env?.weaponStrikeThicknessZ) ? env.weaponStrikeThicknessZ : 34;

  const contact = evaluateWorld25DWeaponContact({
    weaponCapsules: capsules,
    weaponElevationZ,
    weaponStrikeThicknessZ,
    playerX,
    playerY,
    playerBaseZ,
    playerHurtboxRadius: heroDims.hurtboxRadiusPx,
    playerHeightZ: heroDims.hurtboxHeightPx,
  });

  const elevationGate = evaluateElevationContact({
    attackMinZ: contact.weaponBottomZ,
    attackMaxZ: contact.weaponTopZ,
    targetBaseZ: playerBaseZ,
    targetHeightZ: heroDims.hurtboxHeightPx,
  });

  const timelineInspector = buildTimelineEventInspector(bossId, attackId, totalFrames);
  const currentFrameAudit = timelineInspector.frames[Math.max(0, Math.min(totalFrames - 1, Math.round(frameIdx)))] || null;

  return {
    version: CALIBRATION_OVERLAY_VERSION,
    worldUnitPx: WORLD_UNIT_PX,
    bossId,
    attackId,
    frameIdx,
    hero: {
      label: getHeroDisplayName(playerGender === 'female' ? 'sevf' : 'sev'),
      gender: playerGender,
      form: playerForm,
      renderScale: heroRenderScale,
      profileId: heroProfileId,
      footOffsetY: HERO_FOOT_OFFSET_Y,
      x: playerX,
      y: playerY,
      baseZ: playerBaseZ,
      dimensionsPx: heroDims,
      sockets: {
        GROUND_ANCHOR: { x: playerX, y: playerY, z: playerBaseZ },
        NECK: { x: playerX, y: playerY - 34 * heroRenderScale, z: playerBaseZ + heroDims.hurtboxHeightPx * 0.72 },
        LEFT_HAND: { x: playerX - 16 * heroRenderScale, y: playerY - 24 * heroRenderScale, z: playerBaseZ + heroDims.targetCenterZPx },
        RIGHT_HAND: { x: playerX + 16 * heroRenderScale, y: playerY - 24 * heroRenderScale, z: playerBaseZ + heroDims.targetCenterZPx },
      },
    },
    envelope: env,
    capsules,
    contact,
    elevationGate,
    currentFrameAudit,
    sharedWeaponMotion: evaluateWeaponPhaseMotion('Sword', frameIdx / Math.max(1, totalFrames - 1)),
    hitstopMode: 'visual_only_sprite_micro_freeze',
    distanceBossToHeroWu: Number(pxToWu(Math.hypot(playerX - originX, playerY - originY)).toFixed(3)),
  };
}

/**
 * Unreal-style Animation Insights synchronized frame trace for Creator Sandbox inspection.
 * Combines animation state/frame, notify events, grip/tip coordinates, swept capsules,
 * hurtbox contact verdict, visual-only hitstop, secondary-motion spring, eval µs, and cache state.
 */
export function buildAnimationInsightsFrameTrace({
  bossId = 'ronin',
  attackId = 'A01',
  originX = 480,
  originY = 340,
  playerX = 620,
  playerY = 340,
  playerGender = 'male',
  playerForm = 'base',
  playerBaseZ = 0,
  aimAngle = 0,
  frameIdx = 7,
  totalFrames = 16,
  scale = 1.0,
  springState = null,
  cacheStatus = 'CACHE_HIT',
  spec = null,
} = {}) {
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const snapshot = evaluateCalibrationSnapshot({
    bossId,
    attackId,
    originX,
    originY,
    playerX,
    playerY,
    playerGender,
    playerForm,
    playerBaseZ,
    aimAngle,
    frameIdx,
    totalFrames,
    scale,
    spec,
  });
  const timelineInspector = buildTimelineEventInspector(bossId, attackId, totalFrames);
  const evalUs = Number((((typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0) * 1000).toFixed(1));
  const binding = BOSS_SECONDARY_MOTION_BINDINGS[bossId] || null;
  const verdict = snapshot.contact.hit
    ? `HIT:${snapshot.contact.hitStation || 'CONTACT'}`
    : (snapshot.contact.rejectionReason || 'CLEAR');
  const stage = snapshot.currentFrameAudit?.stage || 'IDLE';
  const animState = stage === 'ACTIVE'
    ? UNIVERSAL_ANIM_STATES.ATTACK
    : (stage === 'RECOVERY' ? UNIVERSAL_ANIM_STATES.RECOVERY : UNIVERSAL_ANIM_STATES.WINDUP);

  const enhancement = resolveBossEnhancement(bossId, attackId);

  return {
    bossId,
    attackId,
    enhancementSchemaVersion: BOSS_ENHANCEMENT_SCHEMA_VERSION,
    enhancement: enhancement || null,
    frameIdx,
    totalFrames,
    animState,
    stage,
    notifiesFired: snapshot.currentFrameAudit?.eventsFired || [],
    hitWindowOpen: Boolean(snapshot.currentFrameAudit?.hitWindowOpen),
    showTelegraph: Boolean(snapshot.currentFrameAudit?.showTelegraph),
    weaponGrip: snapshot.envelope?.weaponGrip || null,
    weaponTip: snapshot.envelope?.weaponTip || null,
    capsuleCount: snapshot.capsules.length,
    telegraphCount: Array.isArray(snapshot.envelope?.telegraphShapes) ? snapshot.envelope.telegraphShapes.length : 0,
    contactVerdict: verdict,
    visualHitstopFrames: snapshot.contact.hit ? (snapshot.sharedWeaponMotion?.curve?.hitstopFrames ?? 2) : 0,
    hitstopMode: 'visual_only_sprite_micro_freeze',
    secondaryMotion: {
      bound: Boolean(binding),
      material: binding?.material || 'none',
      dispX: Number((springState?.dispX || 0).toFixed(2)),
      dispY: Number((springState?.dispY || 0).toFixed(2)),
    },
    evalUs,
    cacheStatus: String(cacheStatus || 'CACHE_HIT'),
    timelineFrames: timelineInspector.frames,
    snapshot,
  };
}

/**
 * Pure Canvas2D overlay renderer for the Sandbox unifiedCanvas.
 */
export function drawSandboxCalibrationOverlay(ctx, frameInfo, overlayState = {}) {
  if (!ctx || !overlayState?.enabled) return null;
  const bossId = frameInfo?.bossId || 'ronin';
  const attackId = frameInfo?.atkId || 'A01';
  const fi = Number.isFinite(frameInfo?.fi) ? frameInfo.fi : 0;
  const originX = Number.isFinite(frameInfo?.groundOriginX) ? frameInfo.groundOriginX : (frameInfo?.originX ?? 480);
  const originY = Number.isFinite(frameInfo?.groundOriginY) ? frameInfo.groundOriginY : (frameInfo?.originY ?? 340);
  const playerX = Number.isFinite(frameInfo?.playerX) ? frameInfo.playerX : originX + wuToPx(2.2);
  const playerY = Number.isFinite(frameInfo?.playerY) ? frameInfo.playerY : originY;
  const scale = Number.isFinite(frameInfo?.scaleMul) ? frameInfo.scaleMul : 1.0;
  const aimAngle = Math.atan2(playerY - originY, playerX - originX);

  const snapshot = evaluateCalibrationSnapshot({
    bossId,
    attackId,
    originX,
    originY,
    playerX,
    playerY,
    playerGender: overlayState.playerGender || frameInfo?.playerGender || 'male',
    playerForm: overlayState.playerForm || frameInfo?.playerForm || 'base',
    playerBaseZ: Number(overlayState.playerBaseZ) || 0,
    aimAngle,
    frameIdx: fi,
    scale,
  });

  ctx.save();

  // 1. Canonical 1.0x Gameplay Scale Ruler (1 WU = 64px)
  if (overlayState.showScaleRuler !== false) {
    const rulerX = originX;
    const rulerY = originY + 56;
    const wuPx = WORLD_UNIT_PX * scale;
    ctx.strokeStyle = 'rgba(212, 169, 56, 0.78)';
    ctx.fillStyle = 'rgba(245, 208, 115, 0.92)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(rulerX, rulerY);
    ctx.lineTo(rulerX + wuPx * 3, rulerY);
    for (let u = 0; u <= 3; u++) {
      const tx = rulerX + wuPx * u;
      ctx.moveTo(tx, rulerY - 6);
      ctx.lineTo(tx, rulerY + 6);
    }
    ctx.stroke();
    ctx.font = '11px monospace';
    ctx.fillText(`1 WU = ${WORLD_UNIT_PX}px (${scale.toFixed(2)}x) · dist ${snapshot.distanceBossToHeroWu} WU`, rulerX, rulerY + 18);
  }

  // 2. Accuracy Heatmap cells (optional layer)
  if (overlayState.showHeatmap) {
    const heatmap = computeCalibrationAccuracyHeatmap({
      bossId,
      attackId,
      originX,
      originY,
      aimAngle,
      frameIdx: fi,
      scale,
      playerForm: snapshot.hero.form,
      playerBaseZ: snapshot.hero.baseZ,
      gridHalfExtentPx: 196,
      stepPx: 28,
    });
    for (let i = 0; i < heatmap.cells.length; i++) {
      const c = heatmap.cells[i];
      if (c.status === 'HIT') {
        ctx.fillStyle = c.inTelegraph ? 'rgba(239, 68, 68, 0.34)' : 'rgba(249, 115, 22, 0.55)';
      } else {
        ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
      }
      ctx.fillRect(c.x - 10, c.y - 10, 20, 20);
    }
  }

  // 3. Trajectory Recorder path (optional layer)
  if (overlayState.showTrajectory) {
    const traj = recordAttackTrajectory({ bossId, attackId, originX, originY, aimAngle, scale });
    ctx.strokeStyle = 'rgba(192, 132, 252, 0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    let started = false;
    for (let i = 0; i < traj.samples.length; i++) {
      const tip = traj.samples[i].weaponTip;
      if (!tip) continue;
      if (!started) { ctx.moveTo(tip.x, tip.y); started = true; }
      else ctx.lineTo(tip.x, tip.y);
    }
    ctx.stroke();
  }

  // 4. Live Production Swept Weapon Capsules
  ctx.strokeStyle = snapshot.contact.hit ? '#ef4444' : '#38bdf8';
  ctx.lineWidth = 2;
  for (let i = 0; i < snapshot.capsules.length; i++) {
    const cap = snapshot.capsules[i];
    ctx.beginPath();
    ctx.moveTo(cap.x, cap.y);
    ctx.lineTo(cap.x2, cap.y2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cap.x2, cap.y2, Math.max(4, cap.radius * 0.5), 0, Math.PI * 2);
    ctx.stroke();
  }

  // 5. Live Sev / SevF Ground-Projected 85% Hurtbox Ellipse + 4-Corner Floor Ticks + Sockets
  const hd = snapshot.hero.dimensionsPx;
  const hX = snapshot.hero.x;
  const hY = snapshot.hero.y;

  // Ground-projected 85% bullet-hell inner hurtbox ellipse + 4-corner floor ticks strictly under Happi's feet (zero torso overlap)
  const hRx = hd.hurtboxRadiusPx * scale;
  const hRy = hRx * FLOOR_SQUASH;
  const hArm = Math.max(4, 5.5 * scale);
  ctx.strokeStyle = snapshot.contact.hit ? '#ef4444' : '#34d399';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  if (typeof ctx.ellipse === 'function') {
    ctx.ellipse(hX, hY, hRx, hRy, 0, 0, Math.PI * 2);
  } else if (typeof ctx.arc === 'function') {
    ctx.arc(hX, hY, hRx, 0, Math.PI * 2);
  }
  ctx.stroke();

  ctx.strokeStyle = snapshot.contact.hit ? 'rgba(239, 68, 68, 0.85)' : 'rgba(52, 211, 153, 0.78)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(hX - hRx, hY - hRy + hArm); ctx.lineTo(hX - hRx, hY - hRy); ctx.lineTo(hX - hRx + hArm, hY - hRy);
  ctx.moveTo(hX + hRx - hArm, hY - hRy); ctx.lineTo(hX + hRx, hY - hRy); ctx.lineTo(hX + hRx, hY - hRy + hArm);
  ctx.moveTo(hX - hRx, hY + hRy - hArm); ctx.lineTo(hX - hRx, hY + hRy); ctx.lineTo(hX - hRx + hArm, hY + hRy);
  ctx.moveTo(hX + hRx - hArm, hY + hRy); ctx.lineTo(hX + hRx, hY + hRy); ctx.lineTo(hX + hRx, hY + hRy - hArm);
  ctx.stroke();

  // Socket dots (GROUND_ANCHOR, NECK, LEFT_HAND, RIGHT_HAND)
  ctx.fillStyle = '#f5d073';
  for (const sock of Object.values(snapshot.hero.sockets)) {
    ctx.beginPath();
    ctx.arc(sock.x, sock.y, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  // 6. Compact Top-Left Calibration Verdict Badge
  const verdict = snapshot.contact.hit
    ? `HIT (${snapshot.contact.hitStation || 'CONTACT'})`
    : (snapshot.contact.rejectionReason || 'CLEAR');
  ctx.fillStyle = 'rgba(9, 12, 20, 0.88)';
  ctx.strokeStyle = 'rgba(212, 169, 56, 0.72)';
  ctx.lineWidth = 1;
  ctx.fillRect(14, 14, 390, 62);
  ctx.strokeRect(14, 14, 390, 62);
  ctx.fillStyle = '#f5d073';
  ctx.font = 'bold 11px monospace';
  ctx.fillText(`CMP-22 CALIBRATION · ${bossId}.${attackId} F${String(fi).padStart(2, '0')} [${snapshot.currentFrameAudit?.stage || 'IDLE'}]`, 22, 31);
  ctx.fillStyle = snapshot.contact.hit ? '#f87171' : '#a7f3d0';
  ctx.font = '11px monospace';
  ctx.fillText(`${snapshot.hero.label} (${snapshot.hero.renderScale}x) Z:[${snapshot.contact.targetZMin}..${Math.round(snapshot.contact.targetZMax)}] vs WpnZ:[${Math.round(snapshot.contact.weaponBottomZ)}..${Math.round(snapshot.contact.weaponTopZ)}]`, 22, 48);
  ctx.fillStyle = '#e2e8f0';
  ctx.fillText(`Verdict: ${verdict} · horizDist ${snapshot.contact.horizontalDistPx}px · gapZ ${snapshot.contact.elevationGapZ}px`, 22, 65);

  // 7. Synchronized 16-Frame Unreal-Style Animation Insights Strip (optional toggle)
  if (overlayState.showInsights) {
    const trace = buildAnimationInsightsFrameTrace({
      bossId,
      attackId,
      originX,
      originY,
      playerX,
      playerY,
      playerGender: snapshot.hero.gender,
      playerForm: snapshot.hero.form,
      playerBaseZ: snapshot.hero.baseZ,
      aimAngle,
      frameIdx: fi,
      scale,
      springState: frameInfo?.springState || null,
      cacheStatus: frameInfo?.cacheStatus || 'PACK_CACHED',
    });
    const stripX = 14;
    const stripY = 82;
    const stripW = 390;
    const stripH = 82;
    ctx.fillStyle = 'rgba(9, 12, 20, 0.90)';
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.60)';
    ctx.lineWidth = 1;
    ctx.fillRect(stripX, stripY, stripW, stripH);
    ctx.strokeRect(stripX, stripY, stripW, stripH);

    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 10.5px monospace';
    const enhTag = trace.enhancement ? `ENH:${trace.enhancementSchemaVersion}` : `ENH:BASE`;
    ctx.fillText(
      `ANIMATION INSIGHTS · ${trace.animState} · HS:${trace.visualHitstopFrames}f · ${trace.evalUs}us · ${trace.cacheStatus} · ${enhTag}`,
      stripX + 8,
      stripY + 15,
    );

    // 16-frame track cells
    const cellW = 21;
    const trackX = stripX + 8;
    const trackY = stripY + 23;
    for (let f = 0; f < trace.timelineFrames.length && f < 16; f++) {
      const fr = trace.timelineFrames[f];
      const cx = trackX + f * (cellW + 2);
      ctx.fillStyle = fr.isActive
        ? 'rgba(248, 113, 113, 0.72)'
        : (fr.stage === 'RECOVERY' ? 'rgba(52, 211, 153, 0.40)' : 'rgba(245, 208, 115, 0.32)');
      ctx.fillRect(cx, trackY, cellW, 18);
      if (f === fi) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(cx, trackY, cellW, 18);
      }
      ctx.fillStyle = '#f8fafc';
      ctx.font = '9.5px monospace';
      ctx.fillText(String(f).padStart(2, '0'), cx + 4, trackY + 12);
    }

    const notifiesTxt = trace.notifiesFired.length > 0 ? trace.notifiesFired.join(',') : 'NONE';
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '10px monospace';
    ctx.fillText(
      `Notifies: ${notifiesTxt.slice(0, 42)} · Caps:${trace.capsuleCount} Tele:${trace.telegraphCount}`,
      stripX + 8,
      stripY + 57,
    );
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText(
      `Spring:${trace.secondaryMotion.material} (${trace.secondaryMotion.dispX},${trace.secondaryMotion.dispY}) · Verdict:${trace.contactVerdict}`,
      stripX + 8,
      stripY + 72,
    );
  }

  ctx.restore();
  return snapshot;
}

/**
 * Wave 2 Authoritative Forensic Overlay:
 * Renders Boss Root & Ground Anchor (z=0), Frost-anchored Visible Body Bounds,
 * 3D Animated Weapon Socket + Ground Shadow + Vertical Plumb Line, Player Ground Anchor
 * + 0.85x Inner Hurtbox, Blue Targeting Line + Attack Path, Outer Contracting Countdown Ring,
 * and deterministic IN_REACH / BOUNDARY / OUT_OF_REACH / OVERHEAD_CLEARANCE verdict.
 */
export function drawWave2ForensicOverlay(ctx, frameInfo, overlayState = {}) {
  if (!ctx || (!overlayState?.forensicEnabled && !overlayState?.enabled)) return null;
  const bossId = normalizeCanonicalBossId(frameInfo?.bossId || 'ronin') || 'ronin';
  const attackId = frameInfo?.atkId || 'A01';
  const fi = Number.isFinite(frameInfo?.fi) ? frameInfo.fi : 7;
  const originX = Number.isFinite(frameInfo?.groundOriginX) ? frameInfo.groundOriginX : (frameInfo?.originX ?? 480);
  const originY = Number.isFinite(frameInfo?.groundOriginY) ? frameInfo.groundOriginY : (frameInfo?.originY ?? 340);
  const playerX = Number.isFinite(frameInfo?.playerX) ? frameInfo.playerX : originX + 140;
  const playerY = Number.isFinite(frameInfo?.playerY) ? frameInfo.playerY : originY;
  const targetX = Number.isFinite(frameInfo?.targetX) ? frameInfo.targetX : playerX;
  const targetY = Number.isFinite(frameInfo?.targetY) ? frameInfo.targetY : playerY;
  const scaleMul = Number.isFinite(frameInfo?.scaleMul) ? frameInfo.scaleMul : 1.0;
  const colorblindMode = overlayState.colorblindMode || 'off';
  const reducedFlashing = Boolean(overlayState.reducedFlashing);

  // Convert screen-space delta back to arena world-space floor delta (pure floor plane, ZERO Z unprojection!)
  const dxWorld = (targetX - originX) / Math.max(0.25, scaleMul);
  const dyWorld = (targetY - originY) / Math.max(0.25, scaleMul * FLOOR_SQUASH);
  const aimAngle = Math.atan2(dyWorld, dxWorld);

  const playerDxWorld = (playerX - originX) / Math.max(0.25, scaleMul);
  const playerDyWorld = (playerY - originY) / Math.max(0.25, scaleMul * FLOOR_SQUASH);

  const scaleInfo = resolveCanonicalBossScale(bossId, '2d');
  const bodyMetrics = BOSS_VISIBLE_BODY_METRICS[bossId] || BOSS_VISIBLE_BODY_METRICS.frost;
  const reachEval = evaluateDeterministicAttackReach({
    boss: { bossId, x: 0, y: 0, aimAngle },
    bossId,
    attackId,
    aimAngle,
    frameIdx: fi,
    totalFrames: 16,
    targetWorldPos: { x: playerDxWorld, y: playerDyWorld, z: Number(overlayState.playerBaseZ) || 0 },
    targetHurtboxRadius: 13.6,
    targetBaseZ: Number(overlayState.playerBaseZ) || 0,
    targetHeightZ: 57.6,
  });

  const sock = bossId === 'ronin'
    ? resolveRoninAnimatedBladeWorld({ bossX: 0, bossY: 0, aimAngle, attackId, frameIdx: fi, totalFrames: 16 })
    : resolveWorldWeaponSocket({ boss: { bossId, x: 0, y: 0, aimAngle }, bossId, attackId, frameIdx: fi, totalFrames: 16, aimAngle, mode: 'melee' });

  // Helper: map local world (wx, wy, wz) anchored at Boss Ground (originX, originY) to canvas screen coords
  const toCanvas = (wx, wy, wz = 0) => ({
    x: originX + wx * scaleMul,
    y: originY + wy * FLOOR_SQUASH * scaleMul - wz * HEIGHT_SCALE * scaleMul,
  });

  const layerFilter = overlayState?.layerFilter || 'all';
  const showGroundLayer = layerFilter === 'all' || layerFilter === 'ground';
  const showHudLayer = layerFilter === 'all' || layerFilter === 'hud';

  const hiltGround = toCanvas(sock.hilt.wx, sock.hilt.wy, 0);
  const hiltElev = toCanvas(sock.hilt.wx, sock.hilt.wy, sock.hilt.wz);
  const hasLiveTip = bossId !== 'ronin' && Number.isFinite(frameInfo?.staffTipX) && Number.isFinite(frameInfo?.staffTipY);
  const tipGround = hasLiveTip
    ? { x: frameInfo.staffTipX, y: Math.max(originY - 12 * scaleMul, Math.min(originY + 24 * scaleMul, originY + (frameInfo.staffTipX - originX) * 0.08)) }
    : toCanvas(sock.world.wx, sock.world.wy, 0);
  const tipElev = hasLiveTip
    ? { x: frameInfo.staffTipX, y: frameInfo.staffTipY }
    : toCanvas(sock.world.wx, sock.world.wy, sock.world.wz);
  const displayTipZ = hasLiveTip
    ? Math.max(0, Math.round((tipGround.y - tipElev.y) / Math.max(0.25, HEIGHT_SCALE * scaleMul)))
    : Math.round(sock.world.wz);

  // Build synthetic authoritative hitbox for live outer contracting countdown ring inspection
  const activeStartFrame = 6;
  const activeEndFrame = 10;
  const isRecovery = fi >= activeEndFrame;
  const hbSpec = {
    id: `forensic_${bossId}_${attackId}`,
    active: true,
    shape: { kind: 'circle', x: tipGround.x, y: tipGround.y, r: Math.max(24, (sock.bladeRadius || 18) * 2.1 * scaleMul) },
    elapsedFrames: fi,
    activeStartFrame,
    activeEndFrame,
    phase: isRecovery ? 'RECOVERY' : (fi >= activeStartFrame ? 'ACTIVE' : 'WINDUP'),
    damage: 24,
    isOhk: attackId === 'A07',
  };
  const teleTruth = deriveTelegraphFromHitbox(hbSpec, { colorblindMode, reducedFlashing });
  const teleStyle = teleTruth?.style || resolveTelegraphDangerStyle(hbSpec, colorblindMode);

  ctx.save();

  // ---- LAYER A (GROUND & UNDER-ACTOR TELEGRAPHS — drawn strictly underneath Frost & Sev!) ----
  if (showGroundLayer) {
    // 1. Boss Root & Ground Anchor (z = 0)
    ctx.strokeStyle = '#14b8a6';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(originX, originY, 22 * scaleMul, 22 * FLOOR_SQUASH * scaleMul, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(originX - 10, originY); ctx.lineTo(originX + 10, originY);
    ctx.moveTo(originX, originY - 8); ctx.lineTo(originX, originY + 8);
    ctx.stroke();
    ctx.fillStyle = '#5eead4';
    ctx.font = '700 9.5px "JetBrains Mono", monospace';
    ctx.fillText(`ROOT z=0 (${bossId})`, originX - 42, originY + 18 * scaleMul);

    // 2. Blue Targeting Line + thin ground-projected 4-corner target bracket (strictly under actors)
    ctx.save();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.56)';
    ctx.lineWidth = 1.3;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(originX, originY);
    ctx.lineTo(targetX, targetY);
    ctx.stroke();
    ctx.setLineDash([]);
    const tRx = 10 * scaleMul;
    const tRy = 10 * FLOOR_SQUASH * scaleMul;
    const tArm = 4 * scaleMul;
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(targetX - tRx, targetY - tRy + tArm); ctx.lineTo(targetX - tRx, targetY - tRy); ctx.lineTo(targetX - tRx + tArm, targetY - tRy);
    ctx.moveTo(targetX + tRx - tArm, targetY - tRy); ctx.lineTo(targetX + tRx, targetY - tRy); ctx.lineTo(targetX + tRx, targetY - tRy + tArm);
    ctx.moveTo(targetX - tRx, targetY + tRy - tArm); ctx.lineTo(targetX - tRx, targetY + tRy); ctx.lineTo(targetX - tRx + tArm, targetY + tRy);
    ctx.moveTo(targetX + tRx - tArm, targetY + tRy); ctx.lineTo(targetX + tRx, targetY + tRy); ctx.lineTo(targetX + tRx, targetY + tRy - tArm);
    ctx.stroke();
    ctx.fillStyle = '#7dd3fc';
    ctx.font = '700 8.5px "JetBrains Mono", monospace';
    ctx.fillText('TARGET', targetX + tRx + 6 * scaleMul, targetY + tRy + 12 * scaleMul);
    ctx.restore();

    // 3. Ground-plane attack segment (z = 0)
    ctx.strokeStyle = 'rgba(248, 113, 113, 0.70)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(hiltGround.x, hiltGround.y);
    ctx.lineTo(tipGround.x, tipGround.y);
    ctx.stroke();

    // 4. Outer Contracting Countdown Ring (from live deriveTelegraphFromHitbox)
    if (teleTruth) {
      const innerR = hbSpec.shape.r;
      const outerR = innerR * teleTruth.outerRingScale;
      ctx.save();
      ctx.strokeStyle = teleStyle?.stroke || teleStyle?.border || '#fbbf24';
      ctx.globalAlpha = teleTruth.impactTickSync ? 0.95 : (reducedFlashing ? 0.78 : 0.85);
      ctx.lineWidth = teleTruth.impactTickSync ? 2.4 : 1.6;
      ctx.beginPath();
      ctx.ellipse(tipGround.x, tipGround.y, innerR, innerR * FLOOR_SQUASH, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = teleStyle?.accent || '#facc15';
      ctx.lineWidth = teleTruth.impactTickSync ? 2.6 : 1.4;
      ctx.setLineDash(teleTruth.impactTickSync ? [] : [5, 3]);
      ctx.beginPath();
      ctx.ellipse(tipGround.x, tipGround.y, outerR, outerR * FLOOR_SQUASH, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 5. Player Ground Anchor + thin 4-corner 0.85x hurtbox brackets (strictly under feet, zero torso overlap)
    const innerHeroR = 13.6 * scaleMul;
    const hRx = innerHeroR;
    const hRy = innerHeroR * FLOOR_SQUASH;
    const hArm = 5.5 * scaleMul;
    ctx.save();
    ctx.strokeStyle = reachEval.canDamage ? '#ef4444' : '#34d399';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    // 4 crisp ground-projected corner ticks
    ctx.moveTo(playerX - hRx, playerY - hRy + hArm); ctx.lineTo(playerX - hRx, playerY - hRy); ctx.lineTo(playerX - hRx + hArm, playerY - hRy);
    ctx.moveTo(playerX + hRx - hArm, playerY - hRy); ctx.lineTo(playerX + hRx, playerY - hRy); ctx.lineTo(playerX + hRx, playerY - hRy + hArm);
    ctx.moveTo(playerX - hRx, playerY + hRy - hArm); ctx.lineTo(playerX - hRx, playerY + hRy); ctx.lineTo(playerX - hRx + hArm, playerY + hRy);
    ctx.moveTo(playerX + hRx - hArm, playerY + hRy); ctx.lineTo(playerX + hRx, playerY + hRy); ctx.lineTo(playerX + hRx, playerY + hRy - hArm);
    ctx.stroke();
    ctx.fillStyle = reachEval.canDamage ? '#fca5a5' : '#6ee7b7';
    ctx.font = '700 8.5px "JetBrains Mono", monospace';
    ctx.fillText('0.85× HB', playerX + hRx + 6 * scaleMul, playerY + hRy + 6 * scaleMul);
    ctx.restore();
  }

  if (!showHudLayer) {
    ctx.restore();
    return { version: CALIBRATION_OVERLAY_VERSION, layerFilter, bossId, attackId, frameIdx: fi, reachEval, teleTruth };
  }

  // ---- LAYER D/HUD (non-occluding bracket ticks + live socket pin + verdict badge) ----
  // Corner-tick body bounds (leaves actor interior 100% unobstructed!)
  const bodyPxH = bodyMetrics?.renderedHeightPx || FROST_VISIBLE_BODY_BENCHMARK.renderedBodyH;
  const visW = Math.round((bodyMetrics?.visRows ? bodyMetrics.visRows * 2.2 : 78) * scaleInfo.finalScale * scaleMul * 2.2);
  const visH = Math.round(bodyPxH * scaleMul);
  const bxL = originX - visW * 0.5;
  const bxR = originX + visW * 0.5;
  const byT = originY - visH;
  const tickL = 10;
  ctx.save();
  ctx.strokeStyle = 'rgba(245, 208, 115, 0.58)';
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.moveTo(bxL, byT + tickL); ctx.lineTo(bxL, byT); ctx.lineTo(bxL + tickL, byT);
  ctx.moveTo(bxR - tickL, byT); ctx.lineTo(bxR, byT); ctx.lineTo(bxR, byT + tickL);
  ctx.moveTo(bxL, originY - tickL); ctx.lineTo(bxL, originY); ctx.lineTo(bxL + tickL, originY);
  ctx.moveTo(bxR - tickL, originY); ctx.lineTo(bxR, originY); ctx.lineTo(bxR, originY - tickL);
  ctx.stroke();
  ctx.fillStyle = '#f5d073';
  ctx.font = '700 9.5px "JetBrains Mono", monospace';
  const bodyLabelY = Math.abs(byT - 8 - tipElev.y) < 18 ? (originY + 32 * scaleMul) : (byT - 8);
  ctx.fillText(
    `BODY ${bodyPxH}px (${scaleInfo.bossMultiplier.toFixed(2)}× Frost · scale ${scaleInfo.finalScale.toFixed(4)})`,
    bxL,
    bodyLabelY
  );
  ctx.restore();
  // Socket & tip markers (pinned cleanly to live animated socket apex!)
  ctx.strokeStyle = 'rgba(250, 204, 21, 0.65)';
  ctx.lineWidth = 1.4;
  ctx.setLineDash([3, 3]);
  ctx.beginPath();
  ctx.moveTo(tipElev.x, tipElev.y); ctx.lineTo(tipGround.x, tipGround.y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#facc15';
  ctx.beginPath(); ctx.arc(tipElev.x, tipElev.y, 4.0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ef4444';
  ctx.beginPath(); ctx.arc(tipGround.x, tipGround.y, 3.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fef08a';
  ctx.font = '700 9px "JetBrains Mono", monospace';
  ctx.fillText(`${sock.socketName} z=${displayTipZ}px`, tipElev.x + 10, tipElev.y - 4);

  // 7. Wave 2 Forensic HUD Verdict Badge (Top-Right under Hero Bar)
  const stageIdx = Number.isInteger(overlayState.stageStepIdx) && overlayState.stageStepIdx >= 0
    ? overlayState.stageStepIdx
    : Math.min(9, Math.floor((fi / 15) * 9));
  const stageObj = WAVE2_TEN_STAGES[stageIdx] || WAVE2_TEN_STAGES[0];
  const verdictColors = {
    IN_REACH: '#f87171',
    BOUNDARY: '#fbbf24',
    OUT_OF_REACH: '#4ade80',
    OVERHEAD_CLEARANCE: '#38bdf8',
    INACTIVE_PHASE: '#cbd5e1',
  };
  const vCol = verdictColors[reachEval.verdict] || '#e2e8f0';
  const bx = Math.max(14, (ctx.canvas?.width || 1100) - 424);
  const by = 48;
  ctx.fillStyle = 'rgba(8, 12, 22, 0.92)';
  ctx.strokeStyle = vCol;
  ctx.lineWidth = 1.4;
  ctx.fillRect(bx, by, 410, 96);
  ctx.strokeRect(bx, by, 410, 96);

  ctx.fillStyle = '#f5d073';
  ctx.font = 'bold 10.5px "JetBrains Mono", monospace';
  ctx.fillText(`WAVE 2 FORENSIC · ${bossId.toUpperCase()} ${attackId} F${String(fi).padStart(2, '0')} · ${stageObj.label.toUpperCase()}`, bx + 10, by + 17);

  ctx.fillStyle = vCol;
  ctx.font = 'bold 11.5px "JetBrains Mono", monospace';
  ctx.fillText(`VERDICT: ${reachEval.verdict} (margin ${reachEval.signedMarginPx >= 0 ? '+' : ''}${reachEval.signedMarginPx}px · max ${Math.round(reachEval.maxReachPx)}px)`, bx + 10, by + 35);

  ctx.fillStyle = '#e2e8f0';
  ctx.font = '10px "JetBrains Mono", monospace';
  ctx.fillText(
    `Scale: ${scaleInfo.finalScale.toFixed(4)} (${scaleInfo.bossMultiplier.toFixed(2)}× Frost ${BASE_BOSS_SCALE}) · Socket: ${sock.socketName}`,
    bx + 10,
    by + 53
  );
  ctx.fillStyle = '#94a3b8';
  ctx.fillText(
    `Countdown: ${teleTruth ? `${(teleTruth.countdownRatio * 100).toFixed(0)}% (ring ${teleTruth.outerRingScale.toFixed(2)}×)` : 'CLEARED (RECOVERY)'} · Z-Drift: 0px`,
    bx + 10,
    by + 70
  );
  ctx.fillStyle = '#7dd3fc';
  ctx.fillText(
    `Access: CB=${colorblindMode} · ReducedFlash=${reducedFlashing ? 'ON' : 'OFF'} · ImpactSync=${teleTruth?.impactTickSync ? 'LOCK!' : 'no'}`,
    bx + 10,
    by + 86
  );

  ctx.restore();
  return {
    bossId,
    attackId,
    frameIdx: fi,
    stage: stageObj,
    scaleInfo,
    bodyMetrics,
    socket: sock,
    reachEval,
    telegraph: teleTruth,
    colorblindMode,
    reducedFlashing,
  };
}

/**
 * Interactive controller wired into KIZUNA_CREATOR_SANDBOX.html.
 */
export function createSandboxCalibrationController({ sandbox = null, documentRef = null } = {}) {
  const state = {
    enabled: false,
    forensicEnabled: false,
    stageStepIdx: -1,
    reducedFlashing: false,
    colorblindMode: 'off',
    showScaleRuler: true,
    showHeatmap: false,
    showTrajectory: true,
    showInsights: false,
    playerBaseZ: 0,
    lastSnapshot: null,
    lastForensicReport: null,
    lastTrajectory: null,
    lastHeatmap: null,
    lastInsightsTrace: null,
  };

  function requestRedraw() {
    try {
      const sb = sandbox || (typeof window !== 'undefined' ? window.KIZUNA_UNIFIED_SANDBOX : null);
      if (sb?.setScaleMode && sb?.getState) {
        const s = sb.getState();
        sb.setScaleMode(s.scaleMode || 'GAMEPLAY_SCALE');
      }
    } catch (_err) {
      // Ignore if sandbox not booted yet
    }
  }

  const CB_MODES = ['off', 'deuteranopia', 'protanopia', 'tritanopia', 'high_contrast'];

  const api = {
    version: CALIBRATION_OVERLAY_VERSION,
    worldUnitPx: WORLD_UNIT_PX,
    heroRenderScales: HERO_RENDER_SCALES,
    elevationBands: ELEVATION_Z_BANDS,
    tenStages: WAVE2_TEN_STAGES,
    getState: () => ({ ...state }),
    getForensicReport: () => state.lastForensicReport,
    setEnabled(next) {
      state.enabled = Boolean(next);
      requestRedraw();
      return state.enabled;
    },
    setForensicEnabled(next) {
      state.forensicEnabled = Boolean(next);
      const btn = documentRef?.getElementById('wave2ForensicToggleBtn');
      if (btn) {
        btn.textContent = state.forensicEnabled ? 'Forensic: ON' : 'Forensic: OFF';
        btn.style.background = state.forensicEnabled ? '#0f3d2e' : '#161e2e';
        btn.style.color = state.forensicEnabled ? '#4ade80' : '#cbd5e1';
      }
      requestRedraw();
      return state.forensicEnabled;
    },
    setStageStep(idx) {
      const n = Number(idx);
      if (!Number.isFinite(n) || n < 0) {
        state.stageStepIdx = -1;
      } else {
        state.stageStepIdx = Math.max(0, Math.min(WAVE2_TEN_STAGES.length - 1, Math.round(n)));
        const stage = WAVE2_TEN_STAGES[state.stageStepIdx];
        const sb = sandbox || (typeof window !== 'undefined' ? window.KIZUNA_UNIFIED_SANDBOX : null);
        if (sb?.setFrame) sb.setFrame(stage.frameIdx);
      }
      const btn = documentRef?.getElementById('wave2StageStepBtn');
      if (btn) {
        btn.textContent = state.stageStepIdx >= 0
          ? `Stage ${state.stageStepIdx + 1}/10: ${WAVE2_TEN_STAGES[state.stageStepIdx].id}`
          : '10-Stage Step';
      }
      requestRedraw();
      return state.stageStepIdx;
    },
    setAccessibility({ reducedFlashing, colorblindMode } = {}) {
      if (typeof reducedFlashing === 'boolean') state.reducedFlashing = reducedFlashing;
      if (typeof colorblindMode === 'string' && CB_MODES.includes(colorblindMode)) {
        state.colorblindMode = colorblindMode;
      }
      const rfBtn = documentRef?.getElementById('wave2ReducedFlashBtn');
      if (rfBtn) {
        rfBtn.textContent = state.reducedFlashing ? 'RedFlash: ON' : 'RedFlash: OFF';
        rfBtn.style.color = state.reducedFlashing ? '#38bdf8' : '#cbd5e1';
      }
      const cbBtn = documentRef?.getElementById('wave2ColorblindBtn');
      if (cbBtn) {
        cbBtn.textContent = `CB: ${state.colorblindMode}`;
        cbBtn.style.color = state.colorblindMode !== 'off' ? '#fbbf24' : '#cbd5e1';
      }
      requestRedraw();
      return { reducedFlashing: state.reducedFlashing, colorblindMode: state.colorblindMode };
    },
    setOptions(patch = {}) {
      if (typeof patch.showScaleRuler === 'boolean') state.showScaleRuler = patch.showScaleRuler;
      if (typeof patch.showHeatmap === 'boolean') state.showHeatmap = patch.showHeatmap;
      if (typeof patch.showTrajectory === 'boolean') state.showTrajectory = patch.showTrajectory;
      if (typeof patch.showInsights === 'boolean') state.showInsights = patch.showInsights;
      if (typeof patch.forensicEnabled === 'boolean') state.forensicEnabled = patch.forensicEnabled;
      if (typeof patch.reducedFlashing === 'boolean') state.reducedFlashing = patch.reducedFlashing;
      if (typeof patch.colorblindMode === 'string' && CB_MODES.includes(patch.colorblindMode)) state.colorblindMode = patch.colorblindMode;
      if (Number.isFinite(patch.playerBaseZ)) state.playerBaseZ = Math.max(0, Number(patch.playerBaseZ));
      requestRedraw();
      return this.getState();
    },
    drawGroundOnCanvas(ctx, frameInfo) {
      if (!state.forensicEnabled) return null;
      return drawWave2ForensicOverlay(ctx, frameInfo, { ...state, layerFilter: 'ground' });
    },
    drawOnCanvas(ctx, frameInfo) {
      let out = null;
      if (state.enabled) {
        state.lastSnapshot = drawSandboxCalibrationOverlay(ctx, frameInfo, state);
        out = state.lastSnapshot;
      }
      if (state.forensicEnabled) {
        state.lastForensicReport = drawWave2ForensicOverlay(ctx, frameInfo, {
          ...state,
          layerFilter: frameInfo?.groundPreDrawn ? 'hud' : 'all',
        });
      }
      return out || state.lastForensicReport;
    },
    inspectTimeline(bossId, attackId = 'A01') {
      const st = (sandbox || window?.KIZUNA_UNIFIED_SANDBOX)?.getState?.() || {};
      return buildTimelineEventInspector(bossId || st.selectedBossId || 'ronin', attackId || st.selectedAttackId || 'A01');
    },
    inspectAnimationInsights(opts = {}) {
      const st = (sandbox || window?.KIZUNA_UNIFIED_SANDBOX)?.getState?.() || {};
      state.lastInsightsTrace = buildAnimationInsightsFrameTrace({
        bossId: opts.bossId || st.selectedBossId || 'ronin',
        attackId: opts.attackId || st.selectedAttackId || 'A01',
        frameIdx: opts.frameIdx ?? st.selectedFrame ?? 7,
        playerForm: opts.playerForm || st.playerForm || 'base',
        playerBaseZ: opts.playerBaseZ ?? state.playerBaseZ,
        ...opts,
      });
      return state.lastInsightsTrace;
    },
    recordTrajectory(opts = {}) {
      const st = (sandbox || window?.KIZUNA_UNIFIED_SANDBOX)?.getState?.() || {};
      state.lastTrajectory = recordAttackTrajectory({
        bossId: opts.bossId || st.selectedBossId || 'ronin',
        attackId: opts.attackId || st.selectedAttackId || 'A01',
        ...opts,
      });
      return state.lastTrajectory;
    },
    computeHeatmap(opts = {}) {
      const st = (sandbox || window?.KIZUNA_UNIFIED_SANDBOX)?.getState?.() || {};
      state.lastHeatmap = computeCalibrationAccuracyHeatmap({
        bossId: opts.bossId || st.selectedBossId || 'ronin',
        attackId: opts.attackId || st.selectedAttackId || 'A01',
        frameIdx: opts.frameIdx ?? st.selectedFrame ?? 7,
        playerForm: opts.playerForm || st.playerForm || 'base',
        playerBaseZ: opts.playerBaseZ ?? state.playerBaseZ,
        ...opts,
      });
      return state.lastHeatmap;
    },
  };

  if (documentRef && documentRef.body && !documentRef.getElementById('cmp22CalibrationToggleBtn')) {
    const canvasHost = documentRef.getElementById('canvasStage') || documentRef.body;
    const isCanvasHost = canvasHost && canvasHost.id === 'canvasStage';
    const bar = documentRef.createElement('div');
    bar.id = 'cmp22CalibrationDock';
    bar.style.cssText = isCanvasHost
      ? 'position:absolute;right:10px;bottom:10px;z-index:25;display:flex;gap:5px;flex-wrap:wrap;align-items:center;background:rgba(11,16,27,0.94);border:1px solid rgba(212,169,56,0.65);padding:5px 7px;border-radius:4px;font-family:monospace;font-size:10.5px;color:#f5d073;box-shadow:0 2px 10px rgba(0,0,0,0.55);'
      : 'position:fixed;right:14px;bottom:14px;z-index:9999;display:flex;gap:5px;flex-wrap:wrap;align-items:center;background:#0b101b;border:1px solid rgba(212,169,56,0.65);padding:6px 8px;border-radius:4px;font-family:monospace;font-size:11px;color:#f5d073;';

    const mkBtn = (id, label, border = 'rgba(148,163,184,0.35)') => {
      const b = documentRef.createElement('button');
      b.id = id;
      b.type = 'button';
      b.textContent = label;
      b.style.cssText = `background:#161e2e;color:#cbd5e1;border:1px solid ${border};padding:4px 7px;border-radius:3px;cursor:pointer;font-family:inherit;font-size:11px;white-space:nowrap;`;
      return b;
    };

    const forensicBtn = mkBtn('wave2ForensicToggleBtn', 'Forensic: OFF', 'rgba(74,222,128,0.55)');
    forensicBtn.addEventListener('click', () => {
      api.setForensicEnabled(!state.forensicEnabled);
    });

    const stageBtn = mkBtn('wave2StageStepBtn', '10-Stage Step', 'rgba(250,204,21,0.45)');
    stageBtn.addEventListener('click', () => {
      if (!state.forensicEnabled) api.setForensicEnabled(true);
      const next = (state.stageStepIdx + 1) % WAVE2_TEN_STAGES.length;
      api.setStageStep(next);
    });

    const rfBtn = mkBtn('wave2ReducedFlashBtn', 'RedFlash: OFF', 'rgba(56,189,248,0.45)');
    rfBtn.addEventListener('click', () => {
      api.setAccessibility({ reducedFlashing: !state.reducedFlashing });
    });

    const cbBtn = mkBtn('wave2ColorblindBtn', 'CB: off', 'rgba(251,191,36,0.45)');
    cbBtn.addEventListener('click', () => {
      const next = CB_MODES[(CB_MODES.indexOf(state.colorblindMode) + 1) % CB_MODES.length];
      api.setAccessibility({ colorblindMode: next });
    });

    const toggleBtn = mkBtn('cmp22CalibrationToggleBtn', 'CMP-22: OFF', 'rgba(212,169,56,0.55)');
    toggleBtn.style.color = '#f5d073';
    toggleBtn.addEventListener('click', () => {
      const on = api.setEnabled(!state.enabled);
      toggleBtn.textContent = on ? 'CMP-22: ON' : 'CMP-22: OFF';
      toggleBtn.style.background = on ? '#3a2b0d' : '#161e2e';
    });

    const insightsBtn = mkBtn('cmp22InsightsBtn', 'Insights', 'rgba(56,189,248,0.45)');
    insightsBtn.addEventListener('click', () => {
      api.setOptions({ showInsights: !state.showInsights });
      if (!state.enabled) toggleBtn.click();
      insightsBtn.style.color = state.showInsights ? '#38bdf8' : '#cbd5e1';
      insightsBtn.style.background = state.showInsights ? '#0f2940' : '#161e2e';
    });

    const heatBtn = mkBtn('cmp22HeatmapBtn', 'Heatmap');
    heatBtn.addEventListener('click', () => {
      api.setOptions({ showHeatmap: !state.showHeatmap });
      if (!state.enabled) toggleBtn.click();
      heatBtn.style.color = state.showHeatmap ? '#f5d073' : '#cbd5e1';
    });

    const trajBtn = mkBtn('cmp22TrajectoryBtn', 'Record Trace');
    trajBtn.addEventListener('click', () => {
      const trace = api.recordTrajectory();
      trajBtn.textContent = `Trace: ${trace.maxTipReachWu} WU`;
    });

    bar.append(forensicBtn, stageBtn, rfBtn, cbBtn, toggleBtn, insightsBtn, heatBtn, trajBtn);
    canvasHost.appendChild(bar);
  }

  return api;
}

// Auto-mount inside KIZUNA_CREATOR_SANDBOX.html browser runtime
if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  const mount = () => {
    if (!window.__KIZUNA_CALIBRATION_OVERLAY__) {
      window.__KIZUNA_CALIBRATION_OVERLAY__ = createSandboxCalibrationController({
        sandbox: window.KIZUNA_UNIFIED_SANDBOX || null,
        documentRef: document,
      });
    }
  };
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mount, { once: true });
  } else {
    mount();
  }
}
