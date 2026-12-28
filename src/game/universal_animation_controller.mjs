/**
 * KIZUNA Universal Animation Controller (Secret of Mana 1993 Engine Modernization)
 *
 * Implements:
 * 1. Canonical 15-state combat animation FSM (+ EXIT) with legal transition rules,
 *    dash-cancel recovery windows, and 9-stage event-notify hooks.
 * 2. Nonlinear asymmetric weapon-class phase curves:
 *    COIL (anticipation) -> EXPLOSIVE SNAP -> POINT RELEASE -> FOLLOW-THROUGH HOLD -> ELASTIC GUARD RECOVERY
 *    for all 12 weapon classes (Sword, Dagger, Spear, Javelin, Hammer, Claw, Shield,
 *    Bow, Crossbow, Wand, Staff, Charm) plus Fist fallback.
 * 3. Grip-pivot 8-direction socket math & exact weapon-tip / muzzle point-release origin.
 * 4. Impact Weight Trio spec resolver (micro-hitstop on hit ONLY / 0 on whiff,
 *    directional contact-point spark parameters, light flinch vs. heavy knockback/stun).
 * 5. Material-Aware Secondary Motion Solver (CMP-09) for cloth_cape (King Wobble),
 *    fur_mane, wing_membrane, chain_link, and robe_hem — purely visual, zero hurtbox mutation,
 *    zero per-frame allocations inside hot loops.
 */

export const UNIVERSAL_ANIM_STATES = Object.freeze({
  IDLE: 'IDLE',
  WALK: 'WALK',
  RUN: 'RUN',
  DASH: 'DASH',
  WINDUP: 'WINDUP',
  ATTACK: 'ATTACK',
  CAST: 'CAST',
  CONTACT: 'CONTACT',
  HIT_REACT: 'HIT_REACT',
  KNOCKBACK: 'KNOCKBACK',
  STUN: 'STUN',
  RECOVERY: 'RECOVERY',
  DEFEAT: 'DEFEAT',
  TRANSFORM: 'TRANSFORM',
  ENTRANCE: 'ENTRANCE',
  EXIT: 'EXIT',
  POSE_READY: 'POSE_READY',
  POSE_KNEEL: 'POSE_KNEEL',
  POSE_TAUNT: 'POSE_TAUNT',
  POSE_CHANNEL: 'POSE_CHANNEL',
  POSE_SUMMON: 'POSE_SUMMON',
  POSE_DESCEND: 'POSE_DESCEND',
});

export const ACTING_ANIM_STATES = Object.freeze([
  UNIVERSAL_ANIM_STATES.POSE_READY,
  UNIVERSAL_ANIM_STATES.POSE_KNEEL,
  UNIVERSAL_ANIM_STATES.POSE_TAUNT,
  UNIVERSAL_ANIM_STATES.POSE_CHANNEL,
  UNIVERSAL_ANIM_STATES.POSE_SUMMON,
  UNIVERSAL_ANIM_STATES.POSE_DESCEND,
]);

export const ANIM_EVENT_STAGES = Object.freeze([
  'ENTER',
  'COIL_START',
  'SNAP_START',
  'POINT_RELEASE',
  'CONTACT_FRAME',
  'FOLLOW_THROUGH',
  'CANCEL_WINDOW_OPEN',
  'RECOVERY_SETTLE',
  'EXIT',
]);

const _ACTING_TARGET_LIST = Object.freeze([
  'IDLE', 'WALK', 'WINDUP', 'ATTACK', 'CAST', 'ENTRANCE', 'EXIT', 'DEFEAT',
  'POSE_READY', 'POSE_KNEEL', 'POSE_TAUNT', 'POSE_CHANNEL', 'POSE_SUMMON', 'POSE_DESCEND',
]);

// Legal transition matrix. DEFEAT can interrupt any live state.
export const LEGAL_STATE_TRANSITIONS = Object.freeze({
  IDLE:      Object.freeze(['WALK', 'RUN', 'DASH', 'WINDUP', 'ATTACK', 'CAST', 'HIT_REACT', 'KNOCKBACK', 'STUN', 'TRANSFORM', 'ENTRANCE', 'EXIT', 'DEFEAT', ...ACTING_ANIM_STATES]),
  WALK:      Object.freeze(['IDLE', 'RUN', 'DASH', 'WINDUP', 'ATTACK', 'CAST', 'HIT_REACT', 'KNOCKBACK', 'STUN', 'TRANSFORM', 'EXIT', 'DEFEAT', ...ACTING_ANIM_STATES]),
  RUN:       Object.freeze(['IDLE', 'WALK', 'DASH', 'WINDUP', 'ATTACK', 'CAST', 'HIT_REACT', 'KNOCKBACK', 'STUN', 'TRANSFORM', 'EXIT', 'DEFEAT', ...ACTING_ANIM_STATES]),
  DASH:      Object.freeze(['IDLE', 'WALK', 'RUN', 'WINDUP', 'ATTACK', 'CAST', 'RECOVERY', 'HIT_REACT', 'STUN', 'DEFEAT']),
  WINDUP:    Object.freeze(['ATTACK', 'CAST', 'DASH', 'HIT_REACT', 'KNOCKBACK', 'STUN', 'IDLE', 'DEFEAT']),
  ATTACK:    Object.freeze(['CONTACT', 'RECOVERY', 'DASH', 'HIT_REACT', 'KNOCKBACK', 'STUN', 'IDLE', 'DEFEAT']),
  CAST:      Object.freeze(['CONTACT', 'RECOVERY', 'DASH', 'HIT_REACT', 'KNOCKBACK', 'STUN', 'IDLE', 'DEFEAT']),
  CONTACT:   Object.freeze(['RECOVERY', 'ATTACK', 'CAST', 'DASH', 'HIT_REACT', 'KNOCKBACK', 'STUN', 'DEFEAT']),
  HIT_REACT: Object.freeze(['IDLE', 'WALK', 'DASH', 'KNOCKBACK', 'STUN', 'RECOVERY', 'DEFEAT']),
  KNOCKBACK: Object.freeze(['STUN', 'RECOVERY', 'IDLE', 'DASH', 'DEFEAT']),
  STUN:      Object.freeze(['IDLE', 'WALK', 'HIT_REACT', 'RECOVERY', 'DEFEAT']),
  RECOVERY:  Object.freeze(['IDLE', 'WALK', 'RUN', 'DASH', 'WINDUP', 'ATTACK', 'CAST', 'HIT_REACT', 'KNOCKBACK', 'STUN', 'DEFEAT', ...ACTING_ANIM_STATES]),
  TRANSFORM: Object.freeze(['IDLE', 'WALK', 'DASH', 'ATTACK', 'CAST', 'DEFEAT', ...ACTING_ANIM_STATES]),
  ENTRANCE:  Object.freeze(['IDLE', 'WALK', 'WINDUP', 'ATTACK', 'DEFEAT', ...ACTING_ANIM_STATES]),
  EXIT:      Object.freeze(['IDLE', 'ENTRANCE', ...ACTING_ANIM_STATES]),
  DEFEAT:    Object.freeze(['IDLE', 'ENTRANCE', 'POSE_KNEEL']),
  POSE_READY:   _ACTING_TARGET_LIST,
  POSE_KNEEL:   _ACTING_TARGET_LIST,
  POSE_TAUNT:   _ACTING_TARGET_LIST,
  POSE_CHANNEL: _ACTING_TARGET_LIST,
  POSE_SUMMON:  _ACTING_TARGET_LIST,
  POSE_DESCEND: _ACTING_TARGET_LIST,
});

export function canTransitionAnimState(fromState, toState) {
  if (!fromState || !toState) return false;
  if (fromState === toState) return true;
  if (toState === UNIVERSAL_ANIM_STATES.DEFEAT) return true;
  const allowed = LEGAL_STATE_TRANSITIONS[fromState];
  return Array.isArray(allowed) ? allowed.includes(toState) : false;
}

// Asymmetric weapon-class motion curves (normalized durations sum to 1.0).
// Every melee and ranged class has a distinct silhouette, tip lead, lunge, hold, and recovery.
export const WEAPON_CLASS_PHASE_CURVES = Object.freeze({
  Sword: Object.freeze({
    weaponClass: 'Sword', style: 'crescent_arc', isMelee: true,
    coilEnd: 0.22, snapEnd: 0.42, holdEnd: 0.64, cancelAt: 0.62,
    releaseT: 0.32, tipReachPx: 34, smearRadiusPx: 38, arcSpanRad: 1.95,
    coilPullRad: -1.18, snapSwingRad: 1.25, followRad: 0.96,
    lungePx: 7.5, recoilPx: -1.2, hitstopFrames: 2, knockbackPx: 6.5, heavy: false,
    smearWidthPx: 8.5, tipLeadRad: 0.22,
  }),
  Dagger: Object.freeze({
    weaponClass: 'Dagger', style: 'twin_flick', isMelee: true,
    coilEnd: 0.14, snapEnd: 0.34, holdEnd: 0.50, cancelAt: 0.48,
    releaseT: 0.24, tipReachPx: 26, smearRadiusPx: 28, arcSpanRad: 1.32,
    coilPullRad: -0.78, snapSwingRad: 0.92, followRad: 0.72,
    lungePx: 8.5, recoilPx: -0.8, hitstopFrames: 1, knockbackPx: 3.0, heavy: false,
    smearWidthPx: 5.0, tipLeadRad: 0.30,
  }),
  Spear: Object.freeze({
    weaponClass: 'Spear', style: 'linear_thrust', isMelee: true,
    coilEnd: 0.24, snapEnd: 0.40, holdEnd: 0.66, cancelAt: 0.60,
    releaseT: 0.30, tipReachPx: 52, smearRadiusPx: 52, arcSpanRad: 0.28,
    coilPullRad: -0.14, snapSwingRad: 0.04, followRad: 0.02,
    lungePx: 12.0, recoilPx: -1.8, hitstopFrames: 2, knockbackPx: 8.5, heavy: false,
    smearWidthPx: 6.0, tipLeadRad: 0.0,
  }),
  Javelin: Object.freeze({
    weaponClass: 'Javelin', style: 'linear_thrust', isMelee: true,
    coilEnd: 0.24, snapEnd: 0.42, holdEnd: 0.66, cancelAt: 0.62,
    releaseT: 0.30, tipReachPx: 48, smearRadiusPx: 46, arcSpanRad: 0.30,
    coilPullRad: -0.22, snapSwingRad: 0.08, followRad: 0.04,
    lungePx: 10.5, recoilPx: -1.5, hitstopFrames: 2, knockbackPx: 7.5, heavy: false,
    smearWidthPx: 5.5, tipLeadRad: 0.0,
  }),
  Hammer: Object.freeze({
    weaponClass: 'Hammer', style: 'overhead_crush', isMelee: true,
    coilEnd: 0.34, snapEnd: 0.50, holdEnd: 0.78, cancelAt: 0.72,
    releaseT: 0.42, tipReachPx: 38, smearRadiusPx: 42, arcSpanRad: 2.35,
    coilPullRad: -1.58, snapSwingRad: 1.52, followRad: 1.28,
    lungePx: 9.0, recoilPx: -2.4, hitstopFrames: 3, knockbackPx: 13.5, heavy: true,
    smearWidthPx: 11.5, tipLeadRad: 0.16,
  }),
  Claw: Object.freeze({
    weaponClass: 'Claw', style: 'parallel_rake', isMelee: true,
    coilEnd: 0.16, snapEnd: 0.36, holdEnd: 0.56, cancelAt: 0.54,
    releaseT: 0.26, tipReachPx: 30, smearRadiusPx: 34, arcSpanRad: 1.60,
    coilPullRad: -0.95, snapSwingRad: 1.15, followRad: 0.85,
    lungePx: 9.5, recoilPx: -1.0, hitstopFrames: 2, knockbackPx: 6.0, heavy: false,
    smearWidthPx: 4.5, tipLeadRad: 0.26,
  }),
  Shield: Object.freeze({
    weaponClass: 'Shield', style: 'bash_wave', isMelee: true,
    coilEnd: 0.26, snapEnd: 0.44, holdEnd: 0.70, cancelAt: 0.64,
    releaseT: 0.34, tipReachPx: 26, smearRadiusPx: 32, arcSpanRad: 1.40,
    coilPullRad: -0.60, snapSwingRad: 0.55, followRad: 0.35,
    lungePx: 10.0, recoilPx: -1.4, hitstopFrames: 3, knockbackPx: 14.0, heavy: true,
    smearWidthPx: 9.0, tipLeadRad: 0.08,
  }),
  Bow: Object.freeze({
    weaponClass: 'Bow', style: 'bow_release', isMelee: false,
    coilEnd: 0.34, snapEnd: 0.46, holdEnd: 0.70, cancelAt: 0.60,
    releaseT: 0.38, tipReachPx: 28, smearRadiusPx: 24, arcSpanRad: 0.5,
    coilPullRad: -0.06, snapSwingRad: 0.02, followRad: 0.0,
    lungePx: -2.2, recoilPx: -4.2, hitstopFrames: 0, knockbackPx: 4.0, heavy: false,
    smearWidthPx: 3.0, tipLeadRad: 0.0,
  }),
  Crossbow: Object.freeze({
    weaponClass: 'Crossbow', style: 'bolt_kick', isMelee: false,
    coilEnd: 0.20, snapEnd: 0.34, holdEnd: 0.60, cancelAt: 0.56,
    releaseT: 0.26, tipReachPx: 30, smearRadiusPx: 22, arcSpanRad: 0.4,
    coilPullRad: -0.04, snapSwingRad: -0.10, followRad: -0.03,
    lungePx: -1.4, recoilPx: -5.2, hitstopFrames: 0, knockbackPx: 5.0, heavy: false,
    smearWidthPx: 3.6, tipLeadRad: 0.0,
  }),
  Wand: Object.freeze({
    weaponClass: 'Wand', style: 'rune_flick', isMelee: false,
    coilEnd: 0.22, snapEnd: 0.40, holdEnd: 0.64, cancelAt: 0.58,
    releaseT: 0.32, tipReachPx: 32, smearRadiusPx: 26, arcSpanRad: 0.85,
    coilPullRad: -0.42, snapSwingRad: 0.38, followRad: 0.18,
    lungePx: 2.5, recoilPx: -2.4, hitstopFrames: 0, knockbackPx: 3.5, heavy: false,
    smearWidthPx: 3.5, tipLeadRad: 0.10,
  }),
  Staff: Object.freeze({
    weaponClass: 'Staff', style: 'arcane_bloom', isMelee: false,
    coilEnd: 0.30, snapEnd: 0.48, holdEnd: 0.72, cancelAt: 0.64,
    releaseT: 0.38, tipReachPx: 38, smearRadiusPx: 34, arcSpanRad: 1.05,
    coilPullRad: -0.58, snapSwingRad: 0.48, followRad: 0.24,
    lungePx: 3.5, recoilPx: -3.2, hitstopFrames: 0, knockbackPx: 5.0, heavy: true,
    smearWidthPx: 4.5, tipLeadRad: 0.06,
  }),
  Charm: Object.freeze({
    weaponClass: 'Charm', style: 'spirit_ring', isMelee: false,
    coilEnd: 0.24, snapEnd: 0.44, holdEnd: 0.68, cancelAt: 0.58,
    releaseT: 0.34, tipReachPx: 28, smearRadiusPx: 30, arcSpanRad: 1.15,
    coilPullRad: -0.35, snapSwingRad: 0.45, followRad: 0.20,
    lungePx: 1.8, recoilPx: -1.6, hitstopFrames: 0, knockbackPx: 3.0, heavy: false,
    smearWidthPx: 3.5, tipLeadRad: 0.08,
  }),
  Fist: Object.freeze({
    weaponClass: 'Fist', style: 'parallel_rake', isMelee: true,
    coilEnd: 0.18, snapEnd: 0.36, holdEnd: 0.56, cancelAt: 0.54,
    releaseT: 0.26, tipReachPx: 24, smearRadiusPx: 26, arcSpanRad: 1.15,
    coilPullRad: -0.55, snapSwingRad: 0.68, followRad: 0.42,
    lungePx: 6.5, recoilPx: -0.8, hitstopFrames: 1, knockbackPx: 4.5, heavy: false,
    smearWidthPx: 5.0, tipLeadRad: 0.14,
  }),
});

export function getWeaponClassPhaseCurve(weaponType = 'Sword') {
  const key = String(weaponType || 'Sword');
  if (WEAPON_CLASS_PHASE_CURVES[key]) return WEAPON_CLASS_PHASE_CURVES[key];
  const low = key.toLowerCase();
  if (low.includes('dagger') || low.includes('knife')) return WEAPON_CLASS_PHASE_CURVES.Dagger;
  if (low.includes('spear') || low.includes('lance') || low.includes('halberd')) return WEAPON_CLASS_PHASE_CURVES.Spear;
  if (low.includes('javelin')) return WEAPON_CLASS_PHASE_CURVES.Javelin;
  if (low.includes('hammer') || low.includes('mace') || low.includes('axe') || low.includes('club')) return WEAPON_CLASS_PHASE_CURVES.Hammer;
  if (low.includes('claw') || low.includes('katar') || low.includes('knuckle')) return WEAPON_CLASS_PHASE_CURVES.Claw;
  if (low.includes('shield') || low.includes('buckler')) return WEAPON_CLASS_PHASE_CURVES.Shield;
  if (low.includes('crossbow') || low.includes('xbow')) return WEAPON_CLASS_PHASE_CURVES.Crossbow;
  if (low.includes('bow')) return WEAPON_CLASS_PHASE_CURVES.Bow;
  if (low.includes('wand') || low.includes('rod')) return WEAPON_CLASS_PHASE_CURVES.Wand;
  if (low.includes('staff') || low.includes('scepter')) return WEAPON_CLASS_PHASE_CURVES.Staff;
  if (low.includes('charm') || low.includes('orb') || low.includes('talisman')) return WEAPON_CLASS_PHASE_CURVES.Charm;
  if (low.includes('fist') || low.includes('unarmed')) return WEAPON_CLASS_PHASE_CURVES.Fist;
  return WEAPON_CLASS_PHASE_CURVES.Sword;
}

function easeOutExpoish(u) {
  const c = Math.max(0, Math.min(1, u));
  return 1 - Math.pow(1 - c, 3.2);
}

function easeInQuad(u) {
  const c = Math.max(0, Math.min(1, u));
  return c * c;
}

function easeOutBackSoft(u) {
  const c = Math.max(0, Math.min(1, u));
  const s = 1.15;
  const t = c - 1;
  return 1 + t * t * ((s + 1) * t + s);
}

/**
 * Evaluate asymmetric Secret-of-Mana attack motion curve at normalized progress t in [0, 1].
 * Writes into `out` when supplied to avoid per-frame allocations in 60 Hz render loops.
 */
export function evaluateWeaponPhaseMotion(weaponType, progress, out = null) {
  const curve = getWeaponClassPhaseCurve(weaponType);
  const t = Math.max(0, Math.min(1, Number(progress) || 0));
  const res = out || {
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
    style: curve.style,
    curve,
  };

  res.style = curve.style;
  res.curve = curve;
  res.isCancelOpen = t >= curve.cancelAt;
  res.isReleaseWindow = t >= curve.coilEnd && t <= curve.snapEnd + 0.08;

  if (t < curve.coilEnd) {
    // 1. COIL: pull back tightly with anticipation squash
    const u = easeInQuad(t / Math.max(0.01, curve.coilEnd));
    res.phase = 'coil';
    res.swingAngleOffset = curve.coilPullRad * u;
    res.handAdvance = -4.2 * u;
    res.bodyLunge = -curve.lungePx * 0.32 * u;
    res.squashX = 1 + 0.06 * u;
    res.squashY = 1 - 0.05 * u;
    res.smearAlpha = 0;
    res.smearProgress = 0;
  } else if (t < curve.snapEnd) {
    // 2. EXPLOSIVE SNAP: violent acceleration through point-release apex
    const u = easeOutExpoish((t - curve.coilEnd) / Math.max(0.01, curve.snapEnd - curve.coilEnd));
    res.phase = 'snap';
    res.swingAngleOffset = curve.coilPullRad + (curve.snapSwingRad - curve.coilPullRad) * u;
    res.handAdvance = -4.2 + (curve.lungePx * 1.45 + 4.2) * u;
    res.bodyLunge = -curve.lungePx * 0.32 + (curve.lungePx * 1.32) * u;
    res.squashX = 1.06 - 0.14 * u;
    res.squashY = 0.95 + 0.11 * u;
    res.smearAlpha = Math.min(1, 0.35 + u * 0.65);
    res.smearProgress = u;
  } else if (t < curve.holdEnd) {
    // 3. FOLLOW-THROUGH HOLD: crisp weight pause at extended reach
    const u = (t - curve.snapEnd) / Math.max(0.01, curve.holdEnd - curve.snapEnd);
    res.phase = 'hold';
    res.swingAngleOffset = curve.snapSwingRad + (curve.followRad - curve.snapSwingRad) * (u * 0.35);
    res.handAdvance = curve.lungePx * (1.45 - 0.25 * u);
    res.bodyLunge = curve.lungePx * (1.0 - 0.22 * u);
    res.squashX = 0.94 + 0.04 * u;
    res.squashY = 1.05 - 0.04 * u;
    res.smearAlpha = Math.max(0, (1 - u) * 0.85);
    res.smearProgress = 1;
  } else {
    // 4. ELASTIC GUARD RECOVERY: settle cleanly back to neutral stance
    const u = easeOutBackSoft((t - curve.holdEnd) / Math.max(0.01, 1 - curve.holdEnd));
    res.phase = 'recovery';
    const inv = 1 - Math.min(1.08, u);
    res.swingAngleOffset = (curve.snapSwingRad + (curve.followRad - curve.snapSwingRad) * 0.35) * inv;
    res.handAdvance = curve.lungePx * 1.2 * Math.max(0, inv) + curve.recoilPx * (1 - Math.abs(u * 2 - 1));
    res.bodyLunge = curve.lungePx * 0.78 * Math.max(0, inv);
    res.squashX = 0.98 + 0.02 * Math.min(1, u);
    res.squashY = 1.01 - 0.01 * Math.min(1, u);
    res.smearAlpha = 0;
    res.smearProgress = 1;
  }

  return res;
}

/**
 * Compute exact weapon-tip / muzzle point-release world origin for projectiles and sparks.
 * Mirrors the grip-pivot offset used by hero_avatar_rig.mjs so projectiles visibly leave
 * the bowstring, crossbow rail, staff crystal, or wand tip instead of the hero center.
 */
export function computeWeaponTipReleaseOrigin(player, weaponType, aimAngle) {
  const curve = getWeaponClassPhaseCurve(weaponType);
  const px = Number(player?.x) || 0;
  const py = Number(player?.y) || 0;
  const ang = Number.isFinite(aimAngle) ? aimAngle : (Number(player?.aimAngle) || 0);
  const sideSign = player?.attackHand === 'left' ? -1 : 1;
  const perp = ang + sideSign * Math.PI * 0.5;
  const gripLateral = curve.weaponClass === 'Bow' || curve.weaponClass === 'Crossbow' ? 4 : 8;
  const tipDist = Math.max(18, Math.min(54, curve.tipReachPx));
  return {
    x: px + Math.cos(ang) * tipDist + Math.cos(perp) * gripLateral,
    y: py + Math.sin(ang) * tipDist + Math.sin(perp) * gripLateral,
    tipDist,
    gripLateral,
    weaponClass: curve.weaponClass,
  };
}

/**
 * Impact Weight Trio resolver:
 * - Hitstop fires ONLY on clean contact (0 frames on whiff!).
 * - Directional spark burst spec anchored to exact contact point.
 * - Flinch vs. heavy knockback/stun thresholds for non-boss enemies.
 */
export function resolveImpactWeightSpec({
  weaponType = 'Sword',
  didHit = false,
  isCrit = false,
  isDeadly = false,
  isKill = false,
  isMelee = true,
  isBoss = false,
} = {}) {
  if (!didHit) {
    return {
      hitstopFrames: 0,
      traumaAdd: 0,
      sparkCount: 0,
      knockbackPx: 0,
      flinchFrames: 0,
      stunFrames: 0,
      flashFrames: 0,
      heavy: false,
    };
  }
  const curve = getWeaponClassPhaseCurve(weaponType);
  const baseHitstop = isMelee ? curve.hitstopFrames : 0;
  const hitstopFrames = isKill
    ? Math.max(4, baseHitstop + 2)
    : (isCrit || isDeadly)
      ? Math.max(3, baseHitstop + 1)
      : baseHitstop;
  const heavy = Boolean(curve.heavy || isCrit || isDeadly || isKill);
  return {
    hitstopFrames,
    traumaAdd: isKill ? 0.35 : isDeadly ? 0.22 : isCrit ? 0.14 : (heavy ? 0.08 : 0.04),
    sparkCount: isKill ? 12 : (isCrit || isDeadly) ? 9 : (isMelee ? 6 : 4),
    knockbackPx: isBoss ? 0 : (curve.knockbackPx * (isCrit || isDeadly ? 1.45 : 1.0)),
    flinchFrames: isBoss ? 0 : (heavy ? 10 : 6),
    stunFrames: (!isBoss && curve.heavy && (isCrit || isDeadly)) ? 14 : 0,
    flashFrames: heavy ? 7 : 5,
    heavy,
  };
}

/**
 * Godot-Style Animation Data vs. Playback Separation:
 * - ANIMATION_CLIP_DATA_REGISTRY holds immutable static clip definitions (tracks, curves, notifies)
 *   comparable to Godot's AnimationPlayer data resource.
 * - createAnimationPlaybackTree / travelAnimationState manages per-entity runtime playback cursors
 *   and legal transitions comparable to Godot's AnimationTree / AnimationNodeStateMachinePlayback.
 */
export const ANIMATION_CLIP_DATA_REGISTRY = Object.freeze({
  IDLE:      Object.freeze({ clipId: 'IDLE',      defaultFrames: 16, loop: true,  cancelable: true,  notifyStages: Object.freeze(['ENTER']) }),
  WALK:      Object.freeze({ clipId: 'WALK',      defaultFrames: 12, loop: true,  cancelable: true,  notifyStages: Object.freeze(['ENTER']) }),
  RUN:       Object.freeze({ clipId: 'RUN',       defaultFrames: 10, loop: true,  cancelable: true,  notifyStages: Object.freeze(['ENTER']) }),
  DASH:      Object.freeze({ clipId: 'DASH',      defaultFrames: 10, loop: false, cancelable: false, notifyStages: Object.freeze(['ENTER', 'RECOVERY_SETTLE', 'EXIT']) }),
  WINDUP:    Object.freeze({ clipId: 'WINDUP',    defaultFrames: 10, loop: false, cancelable: true,  notifyStages: Object.freeze(['ENTER', 'COIL_START']) }),
  ATTACK:    Object.freeze({ clipId: 'ATTACK',    defaultFrames: 16, loop: false, cancelable: true,  notifyStages: ANIM_EVENT_STAGES }),
  CAST:      Object.freeze({ clipId: 'CAST',      defaultFrames: 16, loop: false, cancelable: true,  notifyStages: ANIM_EVENT_STAGES }),
  CONTACT:   Object.freeze({ clipId: 'CONTACT',   defaultFrames: 6,  loop: false, cancelable: false, notifyStages: Object.freeze(['CONTACT_FRAME', 'FOLLOW_THROUGH']) }),
  HIT_REACT: Object.freeze({ clipId: 'HIT_REACT', defaultFrames: 8,  loop: false, cancelable: false, notifyStages: Object.freeze(['ENTER', 'RECOVERY_SETTLE']) }),
  KNOCKBACK: Object.freeze({ clipId: 'KNOCKBACK', defaultFrames: 12, loop: false, cancelable: false, notifyStages: Object.freeze(['ENTER', 'RECOVERY_SETTLE']) }),
  STUN:      Object.freeze({ clipId: 'STUN',      defaultFrames: 18, loop: true,  cancelable: false, notifyStages: Object.freeze(['ENTER']) }),
  RECOVERY:  Object.freeze({ clipId: 'RECOVERY',  defaultFrames: 10, loop: false, cancelable: true,  notifyStages: Object.freeze(['CANCEL_WINDOW_OPEN', 'RECOVERY_SETTLE', 'EXIT']) }),
  TRANSFORM: Object.freeze({ clipId: 'TRANSFORM', defaultFrames: 18, loop: false, cancelable: false, notifyStages: Object.freeze(['ENTER', 'POINT_RELEASE', 'EXIT']) }),
  ENTRANCE:     Object.freeze({ clipId: 'ENTRANCE',     defaultFrames: 24, loop: false, cancelable: false, notifyStages: Object.freeze(['ENTER', 'EXIT']) }),
  EXIT:         Object.freeze({ clipId: 'EXIT',         defaultFrames: 12, loop: false, cancelable: false, notifyStages: Object.freeze(['EXIT']) }),
  DEFEAT:       Object.freeze({ clipId: 'DEFEAT',       defaultFrames: 24, loop: false, cancelable: false, notifyStages: Object.freeze(['ENTER', 'EXIT']) }),
  POSE_READY:   Object.freeze({ clipId: 'POSE_READY',   defaultFrames: 30, loop: true,  cancelable: true,  notifyStages: Object.freeze(['ENTER']) }),
  POSE_KNEEL:   Object.freeze({ clipId: 'POSE_KNEEL',   defaultFrames: 36, loop: true,  cancelable: true,  notifyStages: Object.freeze(['ENTER']) }),
  POSE_TAUNT:   Object.freeze({ clipId: 'POSE_TAUNT',   defaultFrames: 30, loop: true,  cancelable: true,  notifyStages: Object.freeze(['ENTER', 'POINT_RELEASE']) }),
  POSE_CHANNEL: Object.freeze({ clipId: 'POSE_CHANNEL', defaultFrames: 36, loop: true,  cancelable: true,  notifyStages: Object.freeze(['ENTER', 'COIL_START']) }),
  POSE_SUMMON:  Object.freeze({ clipId: 'POSE_SUMMON',  defaultFrames: 36, loop: true,  cancelable: true,  notifyStages: Object.freeze(['ENTER', 'POINT_RELEASE']) }),
  POSE_DESCEND: Object.freeze({ clipId: 'POSE_DESCEND', defaultFrames: 42, loop: false, cancelable: true,  notifyStages: Object.freeze(['ENTER', 'EXIT']) }),
});

export const ACTING_STATE_MAPPINGS = Object.freeze({
  POSE_READY: Object.freeze({
    hero: Object.freeze({ offsetX: 0, offsetY: -1.5, scaleX: 1.03, scaleY: 0.98, rotation: -0.02, handAdvance: 4.5, swingAngleOffset: -0.22, bobAmp: 1.1, bobFreq: 0.11, auraAlpha: 0.12 }),
    boss: Object.freeze({ kpackClip: 'neutral', frameStart: 0, frameEnd: 0, liftY: 0, scaleX: 1.02, scaleY: 1.0, auraPulse: 0.2 }),
  }),
  POSE_KNEEL: Object.freeze({
    hero: Object.freeze({ offsetX: 0, offsetY: 7.5, scaleX: 1.08, scaleY: 0.84, rotation: 0.05, handAdvance: -2.0, swingAngleOffset: 0.42, bobAmp: 0.5, bobFreq: 0.06, auraAlpha: 0.06 }),
    boss: Object.freeze({ kpackClip: 'A01', frameStart: 13, frameEnd: 15, liftY: -4, scaleX: 1.06, scaleY: 0.86, auraPulse: 0.12 }),
  }),
  POSE_TAUNT: Object.freeze({
    hero: Object.freeze({ offsetX: 1.5, offsetY: -3.5, scaleX: 1.05, scaleY: 1.04, rotation: -0.06, handAdvance: 7.0, swingAngleOffset: -0.58, bobAmp: 1.8, bobFreq: 0.18, auraAlpha: 0.25 }),
    boss: Object.freeze({ kpackClip: 'A05', frameStart: 2, frameEnd: 6, liftY: 6, scaleX: 1.05, scaleY: 1.05, auraPulse: 0.42 }),
  }),
  POSE_CHANNEL: Object.freeze({
    hero: Object.freeze({ offsetX: 0, offsetY: -5.0, scaleX: 0.98, scaleY: 1.06, rotation: 0, handAdvance: 5.5, swingAngleOffset: -0.85, bobAmp: 2.2, bobFreq: 0.22, auraAlpha: 0.42 }),
    boss: Object.freeze({ kpackClip: 'A06', frameStart: 1, frameEnd: 5, liftY: 14, scaleX: 1.02, scaleY: 1.06, auraPulse: 0.62 }),
  }),
  POSE_SUMMON: Object.freeze({
    hero: Object.freeze({ offsetX: 0, offsetY: -6.5, scaleX: 1.02, scaleY: 1.09, rotation: -0.04, handAdvance: 8.5, swingAngleOffset: -1.12, bobAmp: 2.6, bobFreq: 0.24, auraAlpha: 0.52 }),
    boss: Object.freeze({ kpackClip: 'A07', frameStart: 2, frameEnd: 7, liftY: 22, scaleX: 1.06, scaleY: 1.08, auraPulse: 0.72 }),
  }),
  POSE_DESCEND: Object.freeze({
    hero: Object.freeze({ offsetX: 0, offsetY: -10.0, scaleX: 0.95, scaleY: 1.07, rotation: 0.03, handAdvance: 2.0, swingAngleOffset: -0.35, bobAmp: 1.0, bobFreq: 0.14, auraAlpha: 0.30 }),
    boss: Object.freeze({ kpackClip: 'A01', frameStart: 0, frameEnd: 4, liftY: 68, scaleX: 1.0, scaleY: 1.04, auraPulse: 0.55 }),
  }),
});

export function isActingAnimState(stateId) {
  return Boolean(stateId && ACTING_STATE_MAPPINGS[stateId]);
}

/**
 * Resolves a non-combat acting pose for either the hero avatar rig or a boss `.kpack` rig.
 * Writes into `out` when provided for zero hot-loop allocations.
 */
export function resolveActingPose(stateId, rigKind = 'hero', progress = 0, tick = 0, out = null) {
  const entry = ACTING_STATE_MAPPINGS[stateId];
  const p = Math.max(0, Math.min(1, Number(progress) || 0));
  const t = Number(tick) || 0;
  const res = out || {
    active: false,
    stateId: null,
    offsetX: 0,
    offsetY: 0,
    coilOffsetX: 0,
    coilOffsetY: 0,
    scaleX: 1,
    scaleY: 1,
    rotation: 0,
    handAdvance: 0,
    swingAngleOffset: 0,
    auraAlpha: 0,
    glintAlpha: 0,
    recoveryCueAlpha: 0,
    beatPhase: 'IDLE',
    kpackClip: 'neutral',
    frameIndex: 0,
    liftY: 0,
  };
  if (!entry) {
    res.active = false;
    res.stateId = null;
    res.offsetX = 0;
    res.offsetY = 0;
    res.coilOffsetX = 0;
    res.coilOffsetY = 0;
    res.scaleX = 1;
    res.scaleY = 1;
    res.rotation = 0;
    res.handAdvance = 0;
    res.swingAngleOffset = 0;
    res.auraAlpha = 0;
    res.glintAlpha = 0;
    res.recoveryCueAlpha = 0;
    res.beatPhase = 'IDLE';
    res.kpackClip = 'neutral';
    res.frameIndex = 0;
    res.liftY = 0;
    return res;
  }
  res.active = true;
  res.stateId = stateId;
  res.coilOffsetX = 0;
  res.coilOffsetY = 0;
  res.glintAlpha = 0;
  res.recoveryCueAlpha = 0;
  res.beatPhase = 'ACTING';
  if (rigKind === 'boss') {
    const b = entry.boss;
    const span = Math.max(0, b.frameEnd - b.frameStart);
    const wave = Math.sin(t * 0.14) * 0.5 + 0.5;
    res.kpackClip = b.kpackClip;
    res.frameIndex = b.frameStart + Math.round(span * (stateId === 'POSE_DESCEND' ? p : wave));
    res.liftY = stateId === 'POSE_DESCEND'
      ? Math.round(b.liftY * Math.pow(1 - p, 2.2))
      : b.liftY + Math.sin(t * 0.12) * 2.0;
    res.scaleX = b.scaleX;
    res.scaleY = b.scaleY;
    res.auraAlpha = b.auraPulse * (0.7 + 0.3 * Math.sin(t * 0.16));
    res.offsetX = 0;
    res.offsetY = 0;
    res.rotation = 0;
    res.handAdvance = 0;
    res.swingAngleOffset = 0;
    return res;
  }
  const h = entry.hero;
  const bob = Math.sin(t * h.bobFreq) * h.bobAmp;
  const descendLift = stateId === 'POSE_DESCEND' ? -Math.pow(1 - p, 2.0) * 32 : 0;
  res.offsetX = h.offsetX;
  res.offsetY = h.offsetY + bob + descendLift;
  res.scaleX = h.scaleX;
  res.scaleY = h.scaleY;
  res.rotation = h.rotation;
  res.handAdvance = h.handAdvance;
  res.swingAngleOffset = h.swingAngleOffset;
  res.auraAlpha = h.auraAlpha * (0.75 + 0.25 * Math.sin(t * 0.16));
  res.kpackClip = 'neutral';
  res.frameIndex = 0;
  res.liftY = 0;
  return res;
}

/**
 * FL-08: Zero-allocation 3-beat combat acting evaluator:
 *  - ANTICIPATION: counter-motion coil + squash + peak release glint warning
 *  - ACTIVE: explosive forward stretch snap + weapon flash glint
 *  - RECOVERY: readable punish-window dip & settle cue
 */
export function evaluateThreeBeatPose(phase = 'IDLE', progress = 0, aimAngle = 0, out = null) {
  const p = Math.max(0, Math.min(1, Number(progress) || 0));
  const cosA = Math.cos(aimAngle);
  const sinA = Math.sin(aimAngle);
  const res = out || {
    beatPhase: 'IDLE',
    coilOffsetX: 0,
    coilOffsetY: 0,
    scaleX: 1,
    scaleY: 1,
    glintAlpha: 0,
    recoveryCueAlpha: 0,
  };
  const key = String(phase || 'IDLE').toUpperCase();
  if (key === 'WINDUP' || key === 'ANTICIPATION' || key === 'WINDUP_TRACK' || key === 'WINDUP_LOCK') {
    const coil = Math.sin(p * Math.PI * 0.5);
    res.beatPhase = 'ANTICIPATION';
    res.coilOffsetX = -cosA * (6 + coil * 6);
    res.coilOffsetY = -sinA * (3 + coil * 3) + coil * 2.5;
    res.scaleX = 1 + coil * 0.08;
    res.scaleY = 1 - coil * 0.08;
    res.glintAlpha = p > 0.65 ? (p - 0.65) / 0.35 : 0;
    res.recoveryCueAlpha = 0;
  } else if (key === 'ACTIVE' || key === 'RELEASE' || key === 'ATTACK') {
    const snap = 1 - p * 0.65;
    res.beatPhase = 'ACTIVE';
    res.coilOffsetX = cosA * (9 * snap);
    res.coilOffsetY = sinA * (5 * snap) - 2 * snap;
    res.scaleX = 1 - snap * 0.09;
    res.scaleY = 1 + snap * 0.12;
    res.glintAlpha = snap * 0.9;
    res.recoveryCueAlpha = 0;
  } else if (key === 'RECOVERY' || key === 'RECOVER') {
    const settle = 1 - p;
    res.beatPhase = 'RECOVERY';
    res.coilOffsetX = -cosA * (2.5 * settle);
    res.coilOffsetY = 3.0 * settle;
    res.scaleX = 1 + settle * 0.04;
    res.scaleY = 1 - settle * 0.05;
    res.glintAlpha = 0;
    res.recoveryCueAlpha = settle * 0.72;
  } else {
    res.beatPhase = 'IDLE';
    res.coilOffsetX = 0;
    res.coilOffsetY = 0;
    res.scaleX = 1;
    res.scaleY = 1;
    res.glintAlpha = 0;
    res.recoveryCueAlpha = 0;
  }
  return res;
}

export function getAnimationClipData(stateId = UNIVERSAL_ANIM_STATES.IDLE) {
  return ANIMATION_CLIP_DATA_REGISTRY[stateId] || ANIMATION_CLIP_DATA_REGISTRY.IDLE;
}

export function createAnimationPlaybackTree(entityKind = 'actor', initialState = UNIVERSAL_ANIM_STATES.IDLE) {
  const clip = getAnimationClipData(initialState);
  return {
    entityKind: String(entityKind || 'actor'),
    currentState: clip.clipId,
    previousState: clip.clipId,
    frame: 0,
    duration: clip.defaultFrames,
    transitionCount: 0,
    loopCount: 0,
  };
}

export function travelAnimationState(tree, targetState, durationFrames = null, isVisuallyFrozen = false) {
  if (!tree) return null;
  const prev = tree.currentState || UNIVERSAL_ANIM_STATES.IDLE;
  const clip = getAnimationClipData(targetState || prev);
  if (targetState && targetState !== prev && canTransitionAnimState(prev, targetState)) {
    tree.previousState = prev;
    tree.currentState = clip.clipId;
    tree.frame = 0;
    tree.duration = Math.max(1, Number(durationFrames) || clip.defaultFrames);
    tree.transitionCount++;
  } else if (!isVisuallyFrozen) {
    tree.frame = (tree.frame || 0) + 1;
    if (clip.loop && tree.frame >= tree.duration) {
      tree.frame = 0;
      tree.loopCount++;
    }
  }
  const dur = Math.max(1, tree.duration || clip.defaultFrames);
  const progress = Math.max(0, Math.min(1, tree.frame / dur));
  return {
    state: tree.currentState,
    previousState: tree.previousState,
    frame: tree.frame,
    duration: dur,
    progress,
    clip,
    isVisuallyFrozen: Boolean(isVisuallyFrozen),
  };
}

/**
 * Lightweight Universal Animation Controller state updater (per entity).
 * Backed by the Godot-style clip data registry & per-entity playback cursor,
 * with optional Unreal Animation Insights observer callback.
 */
export function stepEntityAnimController(entity, targetState, durationFrames = 12, onInsightRecord = null) {
  if (!entity) return null;
  const isVisuallyFrozen = (entity.visualHitstopFrames || 0) > 0;
  const prev = entity.animState || UNIVERSAL_ANIM_STATES.IDLE;
  if (targetState && canTransitionAnimState(prev, targetState)) {
    entity.animState = targetState;
    if (prev !== targetState) {
      entity.animStateFrame = 0;
      entity.animStateDuration = Math.max(1, durationFrames || getAnimationClipData(targetState).defaultFrames);
    } else if (!isVisuallyFrozen) {
      entity.animStateFrame = (entity.animStateFrame || 0) + 1;
    }
  } else if (!isVisuallyFrozen) {
    entity.animStateFrame = (entity.animStateFrame || 0) + 1;
  }
  const dur = Math.max(1, entity.animStateDuration || durationFrames);
  const norm = Math.max(0, Math.min(1, (entity.animStateFrame || 0) / dur));
  const result = {
    state: entity.animState,
    frame: entity.animStateFrame || 0,
    duration: dur,
    progress: norm,
    isVisuallyFrozen,
    clip: getAnimationClipData(entity.animState),
  };
  if (typeof onInsightRecord === 'function') {
    onInsightRecord(entity, result);
  }
  return result;
}

/**
 * Shared visual-only micro-freeze hitstop helpers.
 * Freezes ONLY the impacted sprite's pose for a few frames without ever pausing
 * the 60 Hz simulation clock, unrelated projectiles, status timers, or LAN ticks.
 */
export function triggerVisualHitstop(entity, frames = 0) {
  if (!entity || !Number.isFinite(frames) || frames <= 0) return 0;
  const f = Math.min(8, Math.max(0, Math.round(frames)));
  entity.visualHitstopFrames = Math.max(entity.visualHitstopFrames || 0, f);
  return entity.visualHitstopFrames;
}

export function stepVisualHitstop(entity) {
  if (!entity || !(entity.visualHitstopFrames > 0)) return false;
  entity.visualHitstopFrames = Math.max(0, entity.visualHitstopFrames - 1);
  return true;
}

/**
 * Shared creation-time & simulation-boundary projectile validator.
 * Prevents NaN, Infinity, non-numeric velocity, negative radius, or invalid lifetime
 * from entering or corrupting combat_engine.mjs or lan_multiplayer_server.mjs.
 */
export function validateFiniteProjectile(cfg, { requireVelocity = true } = {}) {
  if (!cfg || typeof cfg !== 'object') {
    return { ok: false, reason: 'INVALID_CONFIG', fields: ['cfg'] };
  }
  const bad = [];
  const x = cfg.x ?? 0;
  const y = cfg.y ?? 0;
  if (!Number.isFinite(x)) bad.push('x');
  if (!Number.isFinite(y)) bad.push('y');

  if (requireVelocity) {
    if (!Number.isFinite(cfg.vx ?? 0)) bad.push('vx');
    if (!Number.isFinite(cfg.vy ?? 0)) bad.push('vy');
    if (cfg.vx === undefined && cfg.vy === undefined && cfg.strictVelocity === true) {
      bad.push('vx', 'vy');
    }
  } else {
    if (cfg.vx !== undefined && !Number.isFinite(cfg.vx)) bad.push('vx');
    if (cfg.vy !== undefined && !Number.isFinite(cfg.vy)) bad.push('vy');
  }

  if (cfg.ax !== undefined && !Number.isFinite(cfg.ax)) bad.push('ax');
  if (cfg.ay !== undefined && !Number.isFinite(cfg.ay)) bad.push('ay');
  if (cfg.elevationZ !== undefined && !Number.isFinite(cfg.elevationZ)) bad.push('elevationZ');

  const radius = cfg.radius === undefined ? 9 : cfg.radius;
  if (!Number.isFinite(radius) || radius <= 0) bad.push('radius');

  const damage = cfg.damage === undefined ? 0 : cfg.damage;
  if (!Number.isFinite(damage) || damage < 0) bad.push('damage');

  const maxLife = cfg.maxLifeFrames === undefined ? 240 : cfg.maxLifeFrames;
  if (!Number.isFinite(maxLife) || maxLife <= 0) bad.push('maxLifeFrames');

  if (bad.length > 0) {
    return { ok: false, reason: 'NON_FINITE_OR_INVALID_PROJECTILE', fields: bad };
  }
  return { ok: true, reason: null, fields: [] };
}

/**
 * Shared weapon-transform snapshot consumed by attack_spatial_contract.mjs and
 * sandbox_calibration_overlay.mjs so 2.5D spatial checks derive tip/grip/reach
 * from the exact same asymmetric weapon phase curve rendered by hero_avatar_rig.mjs.
 */
export function computeWeaponTransformSnapshot(weaponType = 'Sword', progress = 0, aimAngle = 0, originX = 0, originY = 0) {
  const m = evaluateWeaponPhaseMotion(weaponType, progress);
  const curve = m.curve;
  const ang = Number.isFinite(aimAngle) ? aimAngle : 0;
  const swingAng = ang + m.swingAngleOffset;
  const gripDist = 12 + m.handAdvance;
  const tipDist = Math.max(18, gripDist + curve.tipReachPx * 0.72);
  const ox = Number.isFinite(originX) ? originX : 0;
  const oy = Number.isFinite(originY) ? originY : 0;
  return {
    weaponClass: curve.weaponClass,
    style: m.style,
    phase: m.phase,
    isMelee: curve.isMelee,
    isReleaseWindow: m.isReleaseWindow,
    isCancelOpen: m.isCancelOpen,
    bodyLunge: m.bodyLunge,
    smearAlpha: m.smearAlpha,
    swingAngle: swingAng,
    reachPx: tipDist,
    grip: {
      x: ox + Math.cos(ang) * m.bodyLunge + Math.cos(swingAng) * gripDist,
      y: oy + Math.sin(ang) * m.bodyLunge + Math.sin(swingAng) * gripDist,
    },
    tip: {
      x: ox + Math.cos(ang) * m.bodyLunge + Math.cos(swingAng) * tipDist,
      y: oy + Math.sin(ang) * m.bodyLunge + Math.sin(swingAng) * tipDist,
    },
  };
}

/**
 * Material-Aware Secondary Motion Solver (CMP-09).
 * Purely visual damped spring driven by root velocity, acceleration, torso tilt,
 * and attack-release impulse. Zero per-frame heap allocation; never mutates hurtboxes.
 * Single parameter contract shared with SecondarySpringSolver in src/forge/animation_timeline.mjs.
 */
export const SECONDARY_MATERIAL_PRESETS = Object.freeze({
  cloth_cape:    Object.freeze({ stiffness: 0.16, damping: 0.78, dragX: 1.65, dragY: 1.25, maxDisp: 24, flutterAmp: 2.2, flutterFreq: 0.14, forgeStiffness: 11.5, forgeDamping: 0.78, breathClass: 'cloth',   glyphRows: Object.freeze([' /==\\ ', '|#::#|', '|#::#|', '\\~**~/']) }),
  fur_mane:      Object.freeze({ stiffness: 0.28, damping: 0.70, dragX: 1.05, dragY: 0.85, maxDisp: 14, flutterAmp: 1.1, flutterFreq: 0.22, forgeStiffness: 18.0, forgeDamping: 0.70, breathClass: 'fur',     glyphRows: Object.freeze([' /^\\^\\ ', '{~#~#~}', ' \\~~~//']) }),
  wing_membrane: Object.freeze({ stiffness: 0.22, damping: 0.74, dragX: 1.20, dragY: 1.40, maxDisp: 18, flutterAmp: 3.4, flutterFreq: 0.26, forgeStiffness: 14.5, forgeDamping: 0.74, breathClass: 'feather', glyphRows: Object.freeze(['<//\\//>', '|::v::|', ' \\*/*/ ']) }),
  chain_link:    Object.freeze({ stiffness: 0.12, damping: 0.84, dragX: 1.95, dragY: 1.50, maxDisp: 26, flutterAmp: 0.8, flutterFreq: 0.11, forgeStiffness: 8.5,  forgeDamping: 0.84, breathClass: 'metal',   glyphRows: Object.freeze(['  oo  ', ' [==] ', '  oo  ', ' [==] ']) }),
  robe_hem:      Object.freeze({ stiffness: 0.19, damping: 0.76, dragX: 1.35, dragY: 1.00, maxDisp: 16, flutterAmp: 1.6, flutterFreq: 0.16, forgeStiffness: 13.0, forgeDamping: 0.76, breathClass: 'cloth',   glyphRows: Object.freeze([' /::\\ ', '|::::|', '/~**~\\']) }),
  silk_ribbon:   Object.freeze({ stiffness: 0.14, damping: 0.82, dragX: 2.10, dragY: 1.55, maxDisp: 28, flutterAmp: 3.1, flutterFreq: 0.20, forgeStiffness: 9.8,  forgeDamping: 0.82, breathClass: 'silk',    glyphRows: Object.freeze([' (~) ', ' /~/ ', ' \\~\\ ', '  ~  ']) }),
  feather_plume: Object.freeze({ stiffness: 0.24, damping: 0.73, dragX: 1.15, dragY: 1.30, maxDisp: 17, flutterAmp: 2.6, flutterFreq: 0.24, forgeStiffness: 15.2, forgeDamping: 0.73, breathClass: 'feather', glyphRows: Object.freeze([' /\\/\\ ', '|v::v|', ' \\~~/ ']) }),
  hair_strand:   Object.freeze({ stiffness: 0.21, damping: 0.75, dragX: 1.45, dragY: 1.15, maxDisp: 19, flutterAmp: 1.9, flutterFreq: 0.19, forgeStiffness: 13.8, forgeDamping: 0.75, breathClass: 'hair',    glyphRows: Object.freeze([' |\\/| ', ' |||| ', ' \\//  ']) }),
  leather_strap: Object.freeze({ stiffness: 0.30, damping: 0.68, dragX: 0.85, dragY: 0.75, maxDisp: 11, flutterAmp: 0.6, flutterFreq: 0.12, forgeStiffness: 19.5, forgeDamping: 0.68, breathClass: 'leather', glyphRows: Object.freeze([' [##] ', ' |##| ', '  vv  ']) }),
  armor_plate:   Object.freeze({ stiffness: 0.42, damping: 0.62, dragX: 0.35, dragY: 0.28, maxDisp: 6,  flutterAmp: 0.2, flutterFreq: 0.10, forgeStiffness: 26.0, forgeDamping: 0.62, breathClass: 'metal',   glyphRows: Object.freeze([' ┌══┐ ', ' │╬╬│ ', ' └══┘ ']) }),
  stone_golem:   Object.freeze({ stiffness: 0.48, damping: 0.58, dragX: 0.22, dragY: 0.18, maxDisp: 4,  flutterAmp: 0.15, flutterFreq: 0.08, forgeStiffness: 29.0, forgeDamping: 0.58, breathClass: 'organic', glyphRows: Object.freeze([' ▓▓▓ ', ' █░█ ', ' ▒▒▒ ']) }),
  crystal_shard: Object.freeze({ stiffness: 0.34, damping: 0.66, dragX: 0.55, dragY: 0.65, maxDisp: 10, flutterAmp: 0.9, flutterFreq: 0.28, forgeStiffness: 21.0, forgeDamping: 0.66, breathClass: 'crystal', glyphRows: Object.freeze(['  ◇  ', ' ◈◊◈ ', '  ♦  ']) }),
  flame_aura:    Object.freeze({ stiffness: 0.15, damping: 0.79, dragX: 1.50, dragY: 1.80, maxDisp: 24, flutterAmp: 3.6, flutterFreq: 0.32, forgeStiffness: 10.5, forgeDamping: 0.79, breathClass: 'crystal', glyphRows: Object.freeze(['  ^  ', ' *✦* ', ' ~@~ ']) }),
  frost_rime:    Object.freeze({ stiffness: 0.26, damping: 0.72, dragX: 0.95, dragY: 1.05, maxDisp: 14, flutterAmp: 1.5, flutterFreq: 0.18, forgeStiffness: 16.5, forgeDamping: 0.72, breathClass: 'crystal', glyphRows: Object.freeze([' ╱*╲ ', ' ◇≈◇ ', ' ╲·╱ ']) }),
  arcane_wisp:   Object.freeze({ stiffness: 0.13, damping: 0.83, dragX: 1.80, dragY: 1.65, maxDisp: 26, flutterAmp: 2.8, flutterFreq: 0.29, forgeStiffness: 9.2,  forgeDamping: 0.83, breathClass: 'silk',    glyphRows: Object.freeze(['  ✦  ', ' ?§? ', '  ·  ']) }),
});

export function reconcileSpringParamsWithForge(material = 'cloth_cape') {
  const p = SECONDARY_MATERIAL_PRESETS[material] || SECONDARY_MATERIAL_PRESETS.cloth_cape;
  return {
    material: SECONDARY_MATERIAL_PRESETS[material] ? material : 'cloth_cape',
    stiffness: p.forgeStiffness,
    damping: p.forgeDamping,
    breathClass: p.breathClass || 'cloth',
    glyphRows: p.glyphRows,
  };
}

/**
 * Wave 3 23-Material Animation & Secondary Motion Binding Map.
 * Connects every canonical material in MATERIAL_LIBRARY_23 to its physical spring preset and breathing response.
 */
export const MATERIAL_23_ANIMATION_BINDINGS = Object.freeze({
  stone:     Object.freeze({ springPreset: 'stone_golem',   breathClass: 'stone',     rigidity: 0.98 }),
  marble:    Object.freeze({ springPreset: 'stone_golem',   breathClass: 'marble',    rigidity: 0.97 }),
  granite:   Object.freeze({ springPreset: 'stone_golem',   breathClass: 'granite',   rigidity: 0.99 }),
  limestone: Object.freeze({ springPreset: 'stone_golem',   breathClass: 'limestone', rigidity: 0.96 }),
  wood:      Object.freeze({ springPreset: 'leather_strap', breathClass: 'wood',      rigidity: 0.88 }),
  bronze:    Object.freeze({ springPreset: 'armor_plate',   breathClass: 'bronze',    rigidity: 0.94 }),
  copper:    Object.freeze({ springPreset: 'armor_plate',   breathClass: 'copper',    rigidity: 0.92 }),
  iron:      Object.freeze({ springPreset: 'chain_link',    breathClass: 'iron',      rigidity: 0.95 }),
  steel:     Object.freeze({ springPreset: 'armor_plate',   breathClass: 'steel',     rigidity: 0.96 }),
  gold:      Object.freeze({ springPreset: 'armor_plate',   breathClass: 'gold',      rigidity: 0.93 }),
  silver:    Object.freeze({ springPreset: 'chain_link',    breathClass: 'silver',    rigidity: 0.92 }),
  ceramic:   Object.freeze({ springPreset: 'crystal_shard', breathClass: 'ceramic',   rigidity: 0.95 }),
  glass:     Object.freeze({ springPreset: 'crystal_shard', breathClass: 'glass',     rigidity: 0.94 }),
  crystal:   Object.freeze({ springPreset: 'crystal_shard', breathClass: 'crystal',   rigidity: 0.92 }),
  leather:   Object.freeze({ springPreset: 'leather_strap', breathClass: 'leather',   rigidity: 0.72 }),
  fabric:    Object.freeze({ springPreset: 'cloth_cape',    breathClass: 'fabric',    rigidity: 0.24 }),
  fur:       Object.freeze({ springPreset: 'fur_mane',      breathClass: 'fur',       rigidity: 0.42 }),
  feathers:  Object.freeze({ springPreset: 'feather_plume', breathClass: 'feathers',  rigidity: 0.34 }),
  bone:      Object.freeze({ springPreset: 'stone_golem',   breathClass: 'bone',      rigidity: 0.90 }),
  water:     Object.freeze({ springPreset: 'silk_ribbon',   breathClass: 'water',     rigidity: 0.10 }),
  fire:      Object.freeze({ springPreset: 'flame_aura',    breathClass: 'fire',      rigidity: 0.05 }),
  ice:       Object.freeze({ springPreset: 'frost_rime',    breathClass: 'ice',       rigidity: 0.86 }),
  arcane:    Object.freeze({ springPreset: 'arcane_wisp',   breathClass: 'arcane',    rigidity: 0.14 }),
});

export function resolveMaterial23AnimationResponse(materialId = 'stone') {
  const key = String(materialId || 'stone').trim().toLowerCase();
  const binding = MATERIAL_23_ANIMATION_BINDINGS[key] || MATERIAL_23_ANIMATION_BINDINGS.stone;
  const preset = SECONDARY_MATERIAL_PRESETS[binding.springPreset] || SECONDARY_MATERIAL_PRESETS.stone_golem;
  return {
    materialId: MATERIAL_23_ANIMATION_BINDINGS[key] ? key : 'stone',
    springPreset: binding.springPreset,
    breathClass: binding.breathClass,
    rigidity: binding.rigidity,
    stiffness: preset.stiffness,
    damping: preset.damping,
    flutterAmp: preset.flutterAmp,
    flutterFreq: preset.flutterFreq,
  };
}

// Boss material bindings for crisp ASCII-styled secondary motion accents + breathing across the full roster
export const BOSS_SECONDARY_MOTION_BINDINGS = Object.freeze({
  wobble:       Object.freeze({ material: 'cloth_cape',    primaryHex: '#8b1e24', trimHex: '#d4af37', anchorY: -46, spanW: 36, dropLen: 46, glyphRows: SECONDARY_MATERIAL_PRESETS.cloth_cape.glyphRows }),
  ronin:        Object.freeze({ material: 'robe_hem',      primaryHex: '#991b1b', trimHex: '#facc15', anchorY: -42, spanW: 28, dropLen: 38, glyphRows: SECONDARY_MATERIAL_PRESETS.robe_hem.glyphRows }),
  frost:        Object.freeze({ material: 'robe_hem',      primaryHex: '#0284c7', trimHex: '#e0f2fe', anchorY: -44, spanW: 34, dropLen: 40, glyphRows: SECONDARY_MATERIAL_PRESETS.frost_rime.glyphRows }),
  honeybear:    Object.freeze({ material: 'fur_mane',      primaryHex: '#92400e', trimHex: '#fbbf24', anchorY: -42, spanW: 36, dropLen: 24, glyphRows: SECONDARY_MATERIAL_PRESETS.fur_mane.glyphRows }),
  brinebeard:   Object.freeze({ material: 'chain_link',    primaryHex: '#1e3a5f', trimHex: '#38bdf8', anchorY: -44, spanW: 34, dropLen: 42, glyphRows: SECONDARY_MATERIAL_PRESETS.chain_link.glyphRows }),
  lina_reverse: Object.freeze({ material: 'wing_membrane', primaryHex: '#ea580c', trimHex: '#fef08a', anchorY: -46, spanW: 40, dropLen: 34, glyphRows: SECONDARY_MATERIAL_PRESETS.wing_membrane.glyphRows }),
  lina:         Object.freeze({ material: 'flame_aura',    primaryHex: '#ea580c', trimHex: '#fef08a', anchorY: -46, spanW: 36, dropLen: 34, glyphRows: SECONDARY_MATERIAL_PRESETS.flame_aura.glyphRows }),
  moonhowl:     Object.freeze({ material: 'fur_mane',      primaryHex: '#4c1d95', trimHex: '#c084fc', anchorY: -40, spanW: 30, dropLen: 28, glyphRows: SECONDARY_MATERIAL_PRESETS.fur_mane.glyphRows }),
  hollowwarden: Object.freeze({ material: 'chain_link',    primaryHex: '#334155', trimHex: '#94a3b8', anchorY: -44, spanW: 30, dropLen: 44, glyphRows: SECONDARY_MATERIAL_PRESETS.chain_link.glyphRows }),
  isoka:        Object.freeze({ material: 'silk_ribbon',   primaryHex: '#be185d', trimHex: '#fbcfe8', anchorY: -42, spanW: 26, dropLen: 36, glyphRows: SECONDARY_MATERIAL_PRESETS.silk_ribbon.glyphRows }),
  crystal:      Object.freeze({ material: 'crystal_shard', primaryHex: '#38bdf8', trimHex: '#e0f2fe', anchorY: -44, spanW: 32, dropLen: 36, glyphRows: SECONDARY_MATERIAL_PRESETS.crystal_shard.glyphRows }),
  pyre:         Object.freeze({ material: 'flame_aura',    primaryHex: '#c2410c', trimHex: '#fde047', anchorY: -46, spanW: 38, dropLen: 40, glyphRows: SECONDARY_MATERIAL_PRESETS.flame_aura.glyphRows }),
  dreadnought:  Object.freeze({ material: 'armor_plate',   primaryHex: '#475569', trimHex: '#e2e8f0', anchorY: -46, spanW: 38, dropLen: 34, glyphRows: SECONDARY_MATERIAL_PRESETS.armor_plate.glyphRows }),
  gargantua:    Object.freeze({ material: 'stone_golem',   primaryHex: '#78716c', trimHex: '#fb923c', anchorY: -46, spanW: 40, dropLen: 32, glyphRows: SECONDARY_MATERIAL_PRESETS.stone_golem.glyphRows }),
  starweaver:   Object.freeze({ material: 'arcane_wisp',   primaryHex: '#6d28d9', trimHex: '#e9d5ff', anchorY: -46, spanW: 34, dropLen: 38, glyphRows: SECONDARY_MATERIAL_PRESETS.arcane_wisp.glyphRows }),
  conductor:    Object.freeze({ material: 'cloth_cape',    primaryHex: '#4c1d95', trimHex: '#facc15', anchorY: -44, spanW: 36, dropLen: 46, glyphRows: SECONDARY_MATERIAL_PRESETS.cloth_cape.glyphRows }),
  sugarwitch:   Object.freeze({ material: 'silk_ribbon',   primaryHex: '#9d174d', trimHex: '#fbcfe8', anchorY: -42, spanW: 30, dropLen: 38, glyphRows: SECONDARY_MATERIAL_PRESETS.silk_ribbon.glyphRows }),
  librarian:    Object.freeze({ material: 'robe_hem',      primaryHex: '#312e81', trimHex: '#fde68a', anchorY: -44, spanW: 32, dropLen: 42, glyphRows: SECONDARY_MATERIAL_PRESETS.robe_hem.glyphRows }),
  oracle:       Object.freeze({ material: 'arcane_wisp',   primaryHex: '#0f766e', trimHex: '#fef08a', anchorY: -44, spanW: 30, dropLen: 40, glyphRows: SECONDARY_MATERIAL_PRESETS.arcane_wisp.glyphRows }),
  leviathan:    Object.freeze({ material: 'frost_rime',    primaryHex: '#0e7490', trimHex: '#bae6fd', anchorY: -46, spanW: 40, dropLen: 38, glyphRows: SECONDARY_MATERIAL_PRESETS.frost_rime.glyphRows }),
  jester:       Object.freeze({ material: 'silk_ribbon',   primaryHex: '#7e22ce', trimHex: '#fde047', anchorY: -42, spanW: 28, dropLen: 36, glyphRows: SECONDARY_MATERIAL_PRESETS.silk_ribbon.glyphRows }),
  vespa:        Object.freeze({ material: 'wing_membrane', primaryHex: '#a16207', trimHex: '#fef08a', anchorY: -44, spanW: 36, dropLen: 32, glyphRows: SECONDARY_MATERIAL_PRESETS.wing_membrane.glyphRows }),
  sora:         Object.freeze({ material: 'feather_plume', primaryHex: '#0369a1', trimHex: '#e0f2fe', anchorY: -44, spanW: 32, dropLen: 36, glyphRows: SECONDARY_MATERIAL_PRESETS.feather_plume.glyphRows }),
  porkking:     Object.freeze({ material: 'cloth_cape',    primaryHex: '#9f1239', trimHex: '#facc15', anchorY: -44, spanW: 38, dropLen: 44, glyphRows: SECONDARY_MATERIAL_PRESETS.cloth_cape.glyphRows }),
  indie:        Object.freeze({ material: 'leather_strap', primaryHex: '#713f12', trimHex: '#fde68a', anchorY: -42, spanW: 28, dropLen: 30, glyphRows: SECONDARY_MATERIAL_PRESETS.leather_strap.glyphRows }),
  bananaking:   Object.freeze({ material: 'hair_strand',   primaryHex: '#ca8a04', trimHex: '#fef9c3', anchorY: -42, spanW: 30, dropLen: 34, glyphRows: SECONDARY_MATERIAL_PRESETS.hair_strand.glyphRows }),
});

export function createSecondarySpringState(material = 'cloth_cape') {
  return {
    material: SECONDARY_MATERIAL_PRESETS[material] ? material : 'cloth_cape',
    prevX: 0,
    prevY: 0,
    vx: 0,
    vy: 0,
    dispX: 0,
    dispY: 0,
    velX: 0,
    velY: 0,
    whipPhase: 0,
    initialized: false,
  };
}

/**
 * Step a secondary-motion spring in-place for an entity.
 * Accepts optional attackReleaseImpulse { x, y } so cape/mane/robe whips outward on cast/swing.
 */
export function stepSecondarySpring(spring, x, y, tick = 0, attackImpulseX = 0, attackImpulseY = 0) {
  if (!spring) return spring;
  const preset = SECONDARY_MATERIAL_PRESETS[spring.material] || SECONDARY_MATERIAL_PRESETS.cloth_cape;
  if (!spring.initialized) {
    spring.prevX = x;
    spring.prevY = y;
    spring.initialized = true;
  }
  const rootVx = Math.max(-28, Math.min(28, x - spring.prevX));
  const rootVy = Math.max(-28, Math.min(28, y - spring.prevY));
  spring.prevX = x;
  spring.prevY = y;
  spring.vx = rootVx;
  spring.vy = rootVy;

  const flutterX = Math.sin(tick * preset.flutterFreq + spring.whipPhase) * preset.flutterAmp;
  const flutterY = Math.cos(tick * preset.flutterFreq * 0.7) * preset.flutterAmp * 0.45;
  const targetX = Math.max(-preset.maxDisp, Math.min(preset.maxDisp, -rootVx * preset.dragX + flutterX));
  const targetY = Math.max(-preset.maxDisp, Math.min(preset.maxDisp, -rootVy * preset.dragY + flutterY));

  const ax = (targetX - spring.dispX) * preset.stiffness + attackImpulseX;
  const ay = (targetY - spring.dispY) * preset.stiffness + attackImpulseY;
  spring.velX = (spring.velX + ax) * preset.damping;
  spring.velY = (spring.velY + ay) * preset.damping;
  spring.dispX = Math.max(-preset.maxDisp, Math.min(preset.maxDisp, spring.dispX + spring.velX));
  spring.dispY = Math.max(-preset.maxDisp, Math.min(preset.maxDisp, spring.dispY + spring.velY));
  return spring;
}
