/**
 * KIZUNA Canonical World-Unit, 2.5D Elevation & Unified Scale Projection Contract (CMP-23)
 *
 * Establishes the single source of truth approved under Creator Gate CG-01 (Option A):
 * - 1 World Unit (WU) = 64 px
 * - Hero render scales locked to 0.52 (humanoid) / 0.58 (werewolf beast)
 * - Independent Visual, Collision, Reach, and Telegraph dimensions so oversized boss
 *   silhouettes never inflate hurtboxes or telegraph floors
 * - Discrete 2.5D elevation heightZ contact bands synchronized across arena combat and Sandbox
 */

import {
  CANONICAL_BASE_SCALE_2D,
  CANONICAL_BASE_SCALE_3D,
  BASE_BOSS_SCALE,
  FROST_VISIBLE_BODY_BENCHMARK,
  BOSS_SCALE_MULTIPLIERS,
  BOSS_VISIBLE_BODY_METRICS,
  HERO_TARGET_FROST_RATIO,
  HERO_WEREWOLF_FROST_RATIO,
  MOB_TARGET_FROST_RATIOS,
  ENTITY_SCALE_MULTIPLIERS,
  WORLD_3D_SCALE_CONTRACT,
  normalizeCanonicalBossId,
  resolveCanonicalEntityScale,
  resolveCanonicalBossScale,
  resolveUnified3dEntityScale,
  measureVisibleBodyBoundsFromGrid,
  computeNormalizedRenderScale,
} from '../shared/projection_38deg.mjs';

export {
  CANONICAL_BASE_SCALE_2D,
  CANONICAL_BASE_SCALE_3D,
  BASE_BOSS_SCALE,
  FROST_VISIBLE_BODY_BENCHMARK,
  BOSS_SCALE_MULTIPLIERS,
  BOSS_VISIBLE_BODY_METRICS,
  HERO_TARGET_FROST_RATIO,
  HERO_WEREWOLF_FROST_RATIO,
  MOB_TARGET_FROST_RATIOS,
  ENTITY_SCALE_MULTIPLIERS,
  WORLD_3D_SCALE_CONTRACT,
  normalizeCanonicalBossId,
  resolveCanonicalEntityScale,
  resolveCanonicalBossScale,
  resolveUnified3dEntityScale,
  measureVisibleBodyBoundsFromGrid,
  computeNormalizedRenderScale,
};

export const WORLD_UNIT_PX = 64;

const _scale2d = (mult) => Number((CANONICAL_BASE_SCALE_2D * mult).toFixed(2));
const _bossScale2d = (bossId) => Number((BASE_BOSS_SCALE * (BOSS_SCALE_MULTIPLIERS[bossId] ?? 1.00)).toFixed(2));

export const HERO_RENDER_SCALES = Object.freeze({
  humanoidBaseline: _scale2d(ENTITY_SCALE_MULTIPLIERS.hero_humanoid),
  werewolfBeast: _scale2d(ENTITY_SCALE_MULTIPLIERS.hero_werewolf),
});

export const BOSS_BENCHMARK_RENDER_SCALES = Object.freeze({
  kingWobble: _bossScale2d('wobble'),
  honeybear: _bossScale2d('honeybear'),
  captainBrinebeard: _bossScale2d('brinebeard'),
  ronin: _bossScale2d('ronin'),
  frost: _bossScale2d('frost'),
  lina_reverse: _bossScale2d('lina_reverse'),
  vespa: _bossScale2d('vespa'),
  moonhowl: _bossScale2d('moonhowl'),
  hollowwarden: _bossScale2d('hollowwarden'),
});

export const ELEVATION_Z_BANDS = Object.freeze({
  ground:   { id: 'ground',   minZ: 0,    maxZ: 18,  label: 'Ground / Floor Slam' },
  lowSwept: { id: 'lowSwept', minZ: 12,   maxZ: 38,  label: 'Low Cleave / Ankle-Waist' },
  torso:    { id: 'torso',    minZ: 24,   maxZ: 56,  label: 'Torso / Center-Mass Blade' },
  chest:    { id: 'chest',    minZ: 34,   maxZ: 68,  label: 'Chest / High Thrust' },
  overhead: { id: 'overhead', minZ: 52,   maxZ: 92,  label: 'Overhead / Airborne Arc' },
  fullBody: { id: 'fullBody', minZ: 0,    maxZ: 84,  label: 'Full-Height Pillar / Shockwave' },
});

/**
 * Independent dimension contract separating rendered sprite silhouette from
 * authoritative gameplay collision, attack reach, and ground telegraph footprint.
 * All linear radii/ranges are expressed in canonical World Units (WU) with px helpers.
 */
export const ENTITY_SCALE_PROFILES = Object.freeze({
  hero_humanoid: Object.freeze({
    id: 'hero_humanoid',
    entityMultiplier: ENTITY_SCALE_MULTIPLIERS.hero_humanoid,
    renderScale: HERO_RENDER_SCALES.humanoidBaseline,
    visualHeightWu: 1.125,     // ~72 px rendered silhouette
    collisionRadiusWu: 0.25,   // 16 px outer body radius
    hurtboxInnerRatio: 0.85,   // 85% bullet-hell inner hurtbox
    hurtboxHeightWu: 0.90,     // ~57.6 px center-mass vertical column
    targetCenterZWu: 0.45,     // ~28.8 px above feet (torso midpoint)
    meleeReachWu: 1.15,        // ~73.6 px base sword reach
    telegraphPadWu: 0.0,
  }),
  hero_werewolf: Object.freeze({
    id: 'hero_werewolf',
    entityMultiplier: ENTITY_SCALE_MULTIPLIERS.hero_werewolf,
    renderScale: HERO_RENDER_SCALES.werewolfBeast,
    visualHeightWu: 1.25,      // ~80 px hunched beast silhouette
    collisionRadiusWu: 0.28,   // 17.9 px outer body radius
    hurtboxInnerRatio: 0.85,
    hurtboxHeightWu: 0.96,     // ~61.4 px
    targetCenterZWu: 0.42,     // slightly lower hunched spine
    meleeReachWu: 1.22,
    telegraphPadWu: 0.0,
  }),
  boss_standard: Object.freeze({
    id: 'boss_standard',
    entityMultiplier: ENTITY_SCALE_MULTIPLIERS.boss_standard,
    renderScale: _scale2d(ENTITY_SCALE_MULTIPLIERS.boss_standard),
    visualHeightWu: 1.75,      // ~112 px rendered boss silhouette
    collisionRadiusWu: 0.50,   // 32 px physical torso radius (decoupled from sprite width)
    hurtboxInnerRatio: 1.0,
    hurtboxHeightWu: 1.50,     // ~96 px
    targetCenterZWu: 0.72,     // ~46 px
    meleeReachWu: 1.85,        // ~118.4 px
    telegraphPadWu: 0.08,      // subtle ground warning clarity rim
  }),
  boss_heavy: Object.freeze({
    id: 'boss_heavy',
    entityMultiplier: ENTITY_SCALE_MULTIPLIERS.boss_heavy,
    renderScale: _scale2d(ENTITY_SCALE_MULTIPLIERS.boss_heavy),
    visualHeightWu: 2.15,      // ~137.6 px heavy silhouette (e.g. Honey Bear / Wobble)
    collisionRadiusWu: 0.58,   // 37.1 px physical core radius
    hurtboxInnerRatio: 1.0,
    hurtboxHeightWu: 1.80,
    targetCenterZWu: 0.82,
    meleeReachWu: 2.10,
    telegraphPadWu: 0.10,
  }),
  boss_guardian: Object.freeze({
    id: 'boss_guardian',
    entityMultiplier: ENTITY_SCALE_MULTIPLIERS.boss_hollowwarden,
    renderScale: BOSS_BENCHMARK_RENDER_SCALES.hollowwarden,
    visualHeightWu: 2.40,      // ~153.6 px imposing guardian (e.g. Hollow Warden)
    collisionRadiusWu: 0.62,   // 39.7 px physical core radius (never bloated by cape/pauldron)
    hurtboxInnerRatio: 1.0,
    hurtboxHeightWu: 2.00,
    targetCenterZWu: 0.90,
    meleeReachWu: 2.35,
    telegraphPadWu: 0.12,
  }),
  mob_standard: Object.freeze({
    id: 'mob_standard',
    entityMultiplier: ENTITY_SCALE_MULTIPLIERS.mob_brute,
    renderScale: _scale2d(ENTITY_SCALE_MULTIPLIERS.mob_brute),
    visualHeightWu: 0.82,
    collisionRadiusWu: 0.22,
    hurtboxInnerRatio: 1.0,
    hurtboxHeightWu: 0.75,
    targetCenterZWu: 0.36,
    meleeReachWu: 0.78,
    telegraphPadWu: 0.04,
  }),
});

export function wuToPx(wu) {
  return Number(wu) * WORLD_UNIT_PX;
}

export function pxToWu(px) {
  return Number(px) / WORLD_UNIT_PX;
}

export function resolveScaleProfile(entityKind = 'hero_humanoid') {
  return ENTITY_SCALE_PROFILES[entityKind] || ENTITY_SCALE_PROFILES.hero_humanoid;
}

export function resolveMobTargetFrostRatio(mobTypeOrClass = 'standard') {
  const key = String(mobTypeOrClass || 'standard').trim().toLowerCase();
  if (/swarmer|imp|wisp|bat|rat|mite|spider|crawler|slime|bug/.test(key)) {
    return MOB_TARGET_FROST_RATIOS.swarmer;
  }
  if (/brute|golem|titan|juggernaut|heavy|ogre|tank|behemoth|colossus|crusher/.test(key)) {
    return MOB_TARGET_FROST_RATIOS.brute;
  }
  return MOB_TARGET_FROST_RATIOS.standard;
}

export function resolveElevationBand(bandId = 'torso') {
  return ELEVATION_Z_BANDS[bandId] || ELEVATION_Z_BANDS.torso;
}

export function getEntityDimensionsPx(entityKind = 'hero_humanoid') {
  const p = resolveScaleProfile(entityKind);
  const collisionRadiusPx = wuToPx(p.collisionRadiusWu);
  return {
    id: p.id,
    renderScale: p.renderScale,
    visualHeightPx: wuToPx(p.visualHeightWu),
    collisionRadiusPx,
    hurtboxRadiusPx: collisionRadiusPx * p.hurtboxInnerRatio,
    hurtboxHeightPx: wuToPx(p.hurtboxHeightWu),
    targetCenterZPx: wuToPx(p.targetCenterZWu),
    meleeReachPx: wuToPx(p.meleeReachWu),
    telegraphPadPx: wuToPx(p.telegraphPadWu),
  };
}

/**
 * 2.5D vertical contact gate: verifies whether an attack's elevation band overlaps
 * a target's vertical body span [targetBaseZ, targetBaseZ + targetHeightZ].
 * Prevents ground telegraphs from silently hitting airborne targets and ensures
 * torso-level weapon sweeps intersect center-mass accurately.
 */
export function evaluateElevationContact({
  attackBand = 'torso',
  attackMinZ = null,
  attackMaxZ = null,
  targetBaseZ = 0,
  targetHeightZ = 57.6,
  toleranceZ = 2,
} = {}) {
  const band = typeof attackBand === 'string' ? resolveElevationBand(attackBand) : attackBand;
  const aMin = Number.isFinite(attackMinZ) ? attackMinZ : (band?.minZ ?? 0);
  const aMax = Number.isFinite(attackMaxZ) ? attackMaxZ : (band?.maxZ ?? 60);
  const tMin = Number(targetBaseZ) || 0;
  const tMax = tMin + Math.max(1, Number(targetHeightZ) || 57.6);
  const overlapMin = Math.max(aMin, tMin);
  const overlapMax = Math.min(aMax, tMax);
  const overlapPx = overlapMax - overlapMin;
  return {
    hit: overlapPx >= -Math.max(0, Number(toleranceZ) || 0),
    overlapPx,
    attackRangeZ: [aMin, aMax],
    targetRangeZ: [tMin, tMax],
    targetCenterZ: (tMin + tMax) * 0.5,
  };
}

export function assertScaleContractIntegrity() {
  if (WORLD_UNIT_PX !== 64) {
    throw new Error(`Expected WORLD_UNIT_PX === 64, got ${WORLD_UNIT_PX}`);
  }
  for (const [id, p] of Object.entries(ENTITY_SCALE_PROFILES)) {
    if (p.collisionRadiusWu >= p.visualHeightWu) {
      throw new Error(`Scale profile ${id} collision radius must stay smaller than visual height`);
    }
    if (p.hurtboxInnerRatio <= 0 || p.hurtboxInnerRatio > 1.0) {
      throw new Error(`Scale profile ${id} hurtboxInnerRatio must be in (0, 1]`);
    }
    if (p.meleeReachWu < p.collisionRadiusWu) {
      throw new Error(`Scale profile ${id} meleeReachWu cannot be shorter than collisionRadiusWu`);
    }
  }
  return true;
}

/**
 * Canonical Projectile Scale Profiles calibrated against Happi's 72 px rendered height
 * (WORLD_UNIT_PX = 64, hero_humanoid visualHeightWu = 1.125 -> 72 px).
 * Prevents standard spells/bolts from inflating to 84-116 px "beach balls" larger than the hero.
 */
export const PROJECTILE_SCALE_PROFILES = Object.freeze({
  bolt_small: Object.freeze({
    id: 'bolt_small',
    minLengthPx: 18,
    maxLengthPx: 26,
    defaultLengthPx: 24,
    aspectRatio: 0.62,
    heroHeightRatioMax: 26 / 72,
    label: 'Small Bolt / Needle / Card',
  }),
  bolt_standard: Object.freeze({
    id: 'bolt_standard',
    minLengthPx: 28,
    maxLengthPx: 34,
    defaultLengthPx: 32,
    aspectRatio: 0.64,
    heroHeightRatioMax: 34 / 72,
    label: 'Standard Bolt / Lance / Dart',
  }),
  fireball_core: Object.freeze({
    id: 'fireball_core',
    minLengthPx: 36,
    maxLengthPx: 46,
    defaultLengthPx: 44,
    aspectRatio: 0.66,
    heroHeightRatioMax: 46 / 72,
    label: 'Fireball / Combustion Core',
  }),
  sweep_crescent: Object.freeze({
    id: 'sweep_crescent',
    minLengthPx: 44,
    maxLengthPx: 58,
    defaultLengthPx: 52,
    aspectRatio: 0.72,
    heroHeightRatioMax: 58 / 72,
    label: 'Sword Crescent / Wave Arc',
  }),
  heavy_signature: Object.freeze({
    id: 'heavy_signature',
    minLengthPx: 64,
    maxLengthPx: 110,
    defaultLengthPx: 78,
    aspectRatio: 0.68,
    heroHeightRatioMax: 110 / 72,
    label: 'Heavy Boss Signature / Siege Bomb',
  }),
});

export function resolveProjectileScaleProfile(archetypeOrKind = 'bolt_standard', meta = null) {
  const key = String(archetypeOrKind || '').toLowerCase();
  const radius = Number(meta?.radius) || 0;
  if (meta?.isHeavySignature || key === 'heavy_signature' || key === 'siege_bomb' || key === 'hammer_shockwave' || radius >= 24) {
    return PROJECTILE_SCALE_PROFILES.heavy_signature;
  }
  if (key === 'sword_crescent' || key === 'sweep_crescent' || key === 'holy_lance') {
    return PROJECTILE_SCALE_PROFILES.sweep_crescent;
  }
  if (key === 'fireball_core' || key === 'fireball_meteor' || key === 'void_wraith_eye' || key === 'prism_sawblade') {
    return PROJECTILE_SCALE_PROFILES.fireball_core;
  }
  if (key === 'bolt_small' || key === 'wind_needles' || key === 'dagger_dart' || key === 'venom_stinger' || key === 'mob_shot') {
    return PROJECTILE_SCALE_PROFILES.bolt_small;
  }
  return PROJECTILE_SCALE_PROFILES.bolt_standard;
}

export function getProjectileScaleAudit(happiHeightPx = wuToPx(ENTITY_SCALE_PROFILES.hero_humanoid.visualHeightWu)) {
  const heroH = Math.max(1, Number(happiHeightPx) || 72);
  const legacyBaseline = {
    label: 'Legacy Stamp (38x24 @ 2.05x2.85 + pad)',
    widthPx: 84,
    heightPx: 74,
    maxScaledWidthPx: 116,
    maxScaledHeightPx: 102,
    ratioToHero: Number((84 / heroH).toFixed(2)),
    maxRatioToHero: Number((116 / heroH).toFixed(2)),
    exceedsHero: true,
  };
  const profiles = Object.values(PROJECTILE_SCALE_PROFILES).map((p) => ({
    id: p.id,
    label: p.label,
    minLengthPx: p.minLengthPx,
    maxLengthPx: p.maxLengthPx,
    defaultLengthPx: p.defaultLengthPx,
    defaultHeightPx: Math.round(p.defaultLengthPx * p.aspectRatio),
    ratioToHero: Number((p.defaultLengthPx / heroH).toFixed(2)),
    maxRatioToHero: Number((p.maxLengthPx / heroH).toFixed(2)),
    smallerThanHero: p.maxLengthPx < heroH,
  }));
  return {
    worldUnitPx: WORLD_UNIT_PX,
    happiHeightPx: heroH,
    legacyBaseline,
    profiles,
  };
}

