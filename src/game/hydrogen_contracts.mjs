/**
 * KIZUNA -> Hydrogen Canonical Engineering Contracts
 *
 * Single source of truth for:
 *  1. 8-Class Physical Melee vs. Projectile/Zone Attack Separation
 *  2. Kpack 2.5D Ground-Anchor Coordinate & Socket Transform Schema
 *  3. Sev & SevF 8-Direction Animation & Equipment Socket Schema
 *  4. 233-Item Silhouette IoU (<0.80 Aura-OFF/Color-OFF) & 2D/3D Forge Parity Contract
 *  5. Encounter Progression, Protected Benchmarks & Chrome Memory Guardrails
 */

export const CANONICAL_ATTACK_CLASSES_8 = Object.freeze({
  ATTACHED_PHYSICAL_MELEE: 'ATTACHED_PHYSICAL_MELEE',
  THROWN_PHYSICAL_WEAPON: 'THROWN_PHYSICAL_WEAPON',
  MAGICAL_PROJECTILE: 'MAGICAL_PROJECTILE',
  ATTACHED_MAGICAL_EFFECT: 'ATTACHED_MAGICAL_EFFECT',
  WORLD_SPACE_AOE: 'WORLD_SPACE_AOE',
  GROUND_ERUPTION: 'GROUND_ERUPTION',
  OVERHEAD_ATTACK: 'OVERHEAD_ATTACK',
  TRANSFORMATION: 'TRANSFORMATION',
});

/**
 * Maps all 13 legacy spatial classes to the clean 8-class Hydrogen contract.
 */
export const LEGACY_TO_CANONICAL_CLASS_8 = Object.freeze({
  MELEE_SWEEP: CANONICAL_ATTACK_CLASSES_8.ATTACHED_PHYSICAL_MELEE,
  MELEE_LUNGE: CANONICAL_ATTACK_CLASSES_8.ATTACHED_PHYSICAL_MELEE,
  THROW_RETRIEVE: CANONICAL_ATTACK_CLASSES_8.THROWN_PHYSICAL_WEAPON,
  LINEAR_PROJECTILE: CANONICAL_ATTACK_CLASSES_8.MAGICAL_PROJECTILE,
  SPREAD_FAN: CANONICAL_ATTACK_CLASSES_8.MAGICAL_PROJECTILE,
  BEAM_CORRIDOR: CANONICAL_ATTACK_CLASSES_8.ATTACHED_MAGICAL_EFFECT,
  ORBIT_SWARM: CANONICAL_ATTACK_CLASSES_8.ATTACHED_MAGICAL_EFFECT,
  RADIAL_AOE: CANONICAL_ATTACK_CLASSES_8.WORLD_SPACE_AOE,
  TARGETED_ZONE: CANONICAL_ATTACK_CLASSES_8.GROUND_ERUPTION,
  LEAP_SLAM: CANONICAL_ATTACK_CLASSES_8.OVERHEAD_ATTACK,
  OHK_CORRIDOR: CANONICAL_ATTACK_CLASSES_8.OVERHEAD_ATTACK,
  SELF_BUFF: CANONICAL_ATTACK_CLASSES_8.TRANSFORMATION,
  MELEE_SLAM: CANONICAL_ATTACK_CLASSES_8.OVERHEAD_ATTACK,
});

export function mapLegacyAttackClassToHydrogen8(legacyClass, spec = null) {
  if (spec?.canonicalClass8 && CANONICAL_ATTACK_CLASSES_8[spec.canonicalClass8]) {
    return spec.canonicalClass8;
  }
  return LEGACY_TO_CANONICAL_CLASS_8[legacyClass] || CANONICAL_ATTACK_CLASSES_8.MAGICAL_PROJECTILE;
}

export const HYDROGEN_PROTECTED_BENCHMARKS = Object.freeze([
  'ronin',
  'brinebeard',
  'frost',
  'lina_reverse',
  'vespa',
  'moonhowl',
]);

export const HYDROGEN_COMBAT_INVARIANTS = Object.freeze({
  SIM_HZ: 60,
  HITBOX_FORGIVENESS_SCALE: 0.85,
  ELLIPSE_FLATTEN_RATIO: 0.64,
  GROUND_ANCHOR_TOLERANCE_PX: 1.0,
  VISUAL_ONLY_TELEGRAPH_DAMAGE: 0,
  MAX_BOSS_PACKS_IN_MEMORY: 3,
  MAX_LRU_BITMAPS: 256,
  MAX_LRU_BYTES: 24 * 1024 * 1024,
  MAX_GAME_MANAGED_BYTES: 64 * 1024 * 1024,
});

export const HERO_ANIMATION_STATES = Object.freeze({
  IDLE: 'idle',
  WALK: 'walk',
  DASH: 'dash',
  ATTACK_MELEE: 'attack_melee',
  ATTACK_CAST: 'attack_cast',
  HIT_REACT: 'hit_react',
  DEAD: 'dead',
  TRANSFORM: 'transform',
});

/**
 * Per-direction Layer Z-order for 2.5D Canvas2D Sev/SevF equipment rendering:
 * - back: drawn BEFORE character body bitmap (away from camera)
 * - front: drawn AFTER character body bitmap (closer to camera)
 */
export const HERO_SOCKET_LAYER_Z = Object.freeze({
  N:  { leftArm: 'back',  rightArm: 'back',  neck: 'back',  weaponAngleBias: -Math.PI * 0.5 },
  NE: { leftArm: 'back',  rightArm: 'front', neck: 'front', weaponAngleBias: -Math.PI * 0.25 },
  E:  { leftArm: 'back',  rightArm: 'front', neck: 'front', weaponAngleBias: 0 },
  SE: { leftArm: 'front', rightArm: 'front', neck: 'front', weaponAngleBias: Math.PI * 0.25 },
  S:  { leftArm: 'front', rightArm: 'front', neck: 'front', weaponAngleBias: Math.PI * 0.5 },
  SW: { leftArm: 'front', rightArm: 'front', neck: 'front', weaponAngleBias: Math.PI * 0.75 },
  W:  { leftArm: 'front', rightArm: 'back',  neck: 'front', weaponAngleBias: Math.PI },
  NW: { leftArm: 'front', rightArm: 'back',  neck: 'back',  weaponAngleBias: -Math.PI * 0.75 },
});

export const ITEM_SILHOUETTE_GATE = Object.freeze({
  MASK_SIZE_PX: 64,
  MAX_SAME_CLASS_IOU: 0.80,
  ALPHA_THRESHOLD: 24,
  REQUIRE_AURA_OFF: true,
  REQUIRE_COLOR_OFF: true,
  REQUIRE_BORDER_OFF: true,
  REQUIRE_NAME_OFF: true,
  TOTAL_CATALOG_ITEMS: 233,
});

export function validateHydrogenBossContract(envelope) {
  if (!envelope || typeof envelope !== 'object') return { ok: false, reason: 'MISSING_ENVELOPE' };
  if (!Array.isArray(envelope.telegraphShapes) || envelope.telegraphShapes.length === 0) {
    return { ok: false, reason: 'MISSING_TELEGRAPH_SHAPES' };
  }
  if (!envelope.attackClass) {
    return { ok: false, reason: 'MISSING_ATTACK_CLASS' };
  }
  return { ok: true };
}
