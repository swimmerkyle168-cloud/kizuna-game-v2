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

export const WORLD_UNIT_PX = 64;

export const HERO_RENDER_SCALES = Object.freeze({
  humanoidBaseline: 0.52,
  werewolfBeast: 0.58,
});

export const BOSS_BENCHMARK_RENDER_SCALES = Object.freeze({
  kingWobble: 0.68,
  honeybear: 0.72,
  captainBrinebeard: 0.64,
  ronin: 0.66,
  frost: 0.68,
  lina_reverse: 0.68,
  vespa: 0.70,
  moonhowl: 0.70,
  hollowwarden: 1.10,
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
    renderScale: 0.68,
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
    renderScale: 0.72,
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
    renderScale: 0.48,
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
