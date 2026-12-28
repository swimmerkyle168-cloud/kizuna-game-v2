/**
 * KIZUNA Combat Core — Standardized Dual-Radius Hulls, Edge-to-Edge Melee,
 * Swept Collision + Hit Markers, Facing Gates, Dash Disjoint, Input Ring Buffer,
 * Standardized WoW Telegraph Semantics & Deterministic FNV-1a State Hash.
 *
 * Inspired by SC2 / WC3 / Dota 2 / Diablo 2 / WoW simulation discipline:
 * - Simulation owns exact shapes; presentation only reads them.
 * - Every unit has two standardized radii:
 *     1. collisionRadius: impassable body radius for unit separation & body-blocking.
 *     2. boundRadius: combat hull radius for edge-to-edge melee reach & telegraph edge forgiveness.
 */

export const INSTANT_FACING_CONE_DEG = 23;
export const INSTANT_FACING_HALF_RAD = ((INSTANT_FACING_CONE_DEG * 0.5) * Math.PI) / 180;

export const STANDARD_HULL_CLASSES = Object.freeze({
  HERO: Object.freeze({
    id: 'HERO',
    label: 'Hero',
    collisionRadius: 20,
    boundRadius: 28,
    turnRateRadPerSec: 18.0,
  }),
  SMALL_MOB: Object.freeze({
    id: 'SMALL_MOB',
    label: 'Small Mob',
    collisionRadius: 14,
    boundRadius: 22,
    turnRateRadPerSec: 10.5,
  }),
  REGULAR_MOB: Object.freeze({
    id: 'REGULAR_MOB',
    label: 'Regular Mob',
    collisionRadius: 22,
    boundRadius: 32,
    turnRateRadPerSec: 8.5,
  }),
  ELITE: Object.freeze({
    id: 'ELITE',
    label: 'Elite',
    collisionRadius: 28,
    boundRadius: 42,
    turnRateRadPerSec: 7.0,
  }),
  BOSS: Object.freeze({
    id: 'BOSS',
    label: 'Boss',
    collisionRadius: 42,
    boundRadius: 62,
    turnRateRadPerSec: 4.8,
  }),
  HUGE_BOSS: Object.freeze({
    id: 'HUGE_BOSS',
    label: 'Huge Boss',
    collisionRadius: 56,
    boundRadius: 82,
    turnRateRadPerSec: 3.6,
  }),
});

export const TELEGRAPH_SEMANTICS = Object.freeze({
  AVOID: Object.freeze({
    role: 'AVOID',
    stroke: '#ff3b4f',
    fill: 'rgba(255, 45, 70, 0.22)',
    edgeStyle: 'solid',
    label: 'AVOID',
  }),
  SOAK: Object.freeze({
    role: 'SOAK',
    stroke: '#f5c542',
    fill: 'rgba(245, 197, 66, 0.20)',
    edgeStyle: 'dashed',
    label: 'SOAK',
  }),
  SAFE: Object.freeze({
    role: 'SAFE',
    stroke: '#34d399',
    fill: 'rgba(52, 211, 153, 0.18)',
    edgeStyle: 'double',
    label: 'SAFE',
  }),
});

const HUGE_BOSS_IDS = new Set([
  'leviathan', 'golem', 'honeybear', 'porkking', 'frost', 'brinebeard', 'storm', 'dragon', 'scarab',
  'gargantua', 'forge_scarab_juggernaut',
]);

export function resolveEntityHull(entityOrClass, opts = {}) {
  if (typeof entityOrClass === 'string' && STANDARD_HULL_CLASSES[entityOrClass]) {
    return STANDARD_HULL_CLASSES[entityOrClass];
  }
  const e = entityOrClass && typeof entityOrClass === 'object' ? entityOrClass : {};
  const explicit = e.hullClass || opts.hullClass;
  if (explicit && STANDARD_HULL_CLASSES[explicit]) {
    return STANDARD_HULL_CLASSES[explicit];
  }
  if (opts.isHero || e.isHero || e.kind === 'hero' || e.role === 'player') {
    return STANDARD_HULL_CLASSES.HERO;
  }
  if (opts.isBoss || e.isBoss || e.bossId) {
    const id = String(e.bossId || e.id || '').toLowerCase();
    if (HUGE_BOSS_IDS.has(id) || Number(e.hurtboxRadius || 0) >= 74) {
      return STANDARD_HULL_CLASSES.HUGE_BOSS;
    }
    return STANDARD_HULL_CLASSES.BOSS;
  }
  if (e.isElite || e.elite || opts.isElite) {
    return STANDARD_HULL_CLASSES.ELITE;
  }
  const r = Number(e.hurtboxRadius || e.radius || 0);
  if (r > 0 && r <= 24) {
    return STANDARD_HULL_CLASSES.SMALL_MOB;
  }
  return STANDARD_HULL_CLASSES.REGULAR_MOB;
}

export function applyStandardHullToEntity(entity, opts = {}) {
  if (!entity || typeof entity !== 'object') return STANDARD_HULL_CLASSES.REGULAR_MOB;
  const hull = resolveEntityHull(entity, opts);
  entity.hullClass = hull.id;
  entity.collisionRadius = hull.collisionRadius;
  entity.boundRadius = hull.boundRadius;
  if (!Number.isFinite(entity.hurtboxRadius) || opts.syncHurtbox) {
    entity.hurtboxRadius = hull.boundRadius;
  }
  if (!Number.isFinite(entity.turnRateRadPerSec)) {
    entity.turnRateRadPerSec = hull.turnRateRadPerSec;
  }
  return hull;
}

/**
 * Push movers apart using inner `collisionRadius` so mobs never stack into one glyph.
 * Deterministic ordering by array index.
 */
export function resolveUnitSeparation(entities, bounds = null, iterations = 1) {
  if (!Array.isArray(entities) || entities.length < 2) return 0;
  let adjustments = 0;
  const minX = bounds ? Number(bounds.minX ?? -Infinity) : -Infinity;
  const maxX = bounds ? Number(bounds.maxX ?? Infinity) : Infinity;
  const minY = bounds ? Number(bounds.minY ?? -Infinity) : -Infinity;
  const maxY = bounds ? Number(bounds.maxY ?? Infinity) : Infinity;

  for (let iter = 0; iter < iterations; iter++) {
    for (let i = 0; i < entities.length; i++) {
      const a = entities[i];
      if (!a || (Number.isFinite(a.hp) && a.hp <= 0) || a.dead) continue;
      const ra = Number(a.collisionRadius || resolveEntityHull(a).collisionRadius);
      for (let j = i + 1; j < entities.length; j++) {
        const b = entities[j];
        if (!b || (Number.isFinite(b.hp) && b.hp <= 0) || b.dead) continue;
        const rb = Number(b.collisionRadius || resolveEntityHull(b).collisionRadius);
        const minDist = ra + rb;
        let dx = b.x - a.x;
        let dy = b.y - a.y;
        let dist = Math.hypot(dx, dy);
        if (dist >= minDist) continue;
        if (dist < 1e-4) {
          // Deterministic entity-ID hash tie-break vector across full 360 deg (zero north/-Y bias)
          const idA = Number.isFinite(Number(a.id)) ? Number(a.id) : (i + 1);
          const idB = Number.isFinite(Number(b.id)) ? Number(b.id) : (j + 1);
          const angle = (((idA * 137 + idB * 53 + i * 29 + j * 17) & 0x7fffffff) % 360) * (Math.PI / 180);
          dx = Math.cos(angle);
          dy = Math.sin(angle);
          dist = 1;
        }
        const overlap = minDist - dist;
        const nx = dx / dist;
        const ny = dy / dist;
        const aImmovable = Boolean(a.immovable || a.isBoss);
        const bImmovable = Boolean(b.immovable || b.isBoss);
        let pushA = 0.5;
        let pushB = 0.5;
        if (aImmovable && !bImmovable) { pushA = 0; pushB = 1; }
        else if (!aImmovable && bImmovable) { pushA = 1; pushB = 0; }
        else if (aImmovable && bImmovable) { pushA = 0.5; pushB = 0.5; }

        a.x = Math.max(minX, Math.min(maxX, a.x - nx * overlap * pushA));
        a.y = Math.max(minY, Math.min(maxY, a.y - ny * overlap * pushA));
        b.x = Math.max(minX, Math.min(maxX, b.x + nx * overlap * pushB));
        b.y = Math.max(minY, Math.min(maxY, b.y + ny * overlap * pushB));
        adjustments++;
      }
    }
  }
  return adjustments;
}

/**
 * Edge-to-edge melee distance: center distance minus both combat bound radii.
 */
export function computeEdgeToEdgeDistance(attacker, target) {
  if (!attacker || !target) return Infinity;
  const centerDist = Math.hypot((target.x || 0) - (attacker.x || 0), (target.y || 0) - (attacker.y || 0));
  const rA = Number(attacker.boundRadius || attacker.hurtboxRadius || resolveEntityHull(attacker).boundRadius);
  const rB = Number(target.boundRadius || target.hurtboxRadius || resolveEntityHull(target).boundRadius);
  return Math.max(0, centerDist - (rA + rB));
}

export function isWithinEdgeToEdgeRange(attacker, target, weaponReach) {
  return computeEdgeToEdgeDistance(attacker, target) <= Number(weaponReach || 0);
}

/**
 * Swept circle segment intersection (prevents tunneling on fast projectiles/dashes).
 */
export function sweptCircleHitsTarget(prevX, prevY, currX, currY, projRadius, targetX, targetY, targetRadius) {
  const sumR = Number(projRadius || 0) + Number(targetRadius || 0);
  const dx = currX - prevX;
  const dy = currY - prevY;
  const segLenSq = dx * dx + dy * dy;
  let t = 0;
  if (segLenSq > 1e-6) {
    t = ((targetX - prevX) * dx + (targetY - prevY) * dy) / segLenSq;
    if (t < 0) t = 0;
    else if (t > 1) t = 1;
  }
  const closestX = prevX + dx * t;
  const closestY = prevY + dy * t;
  const distSq = (targetX - closestX) ** 2 + (targetY - closestY) ** 2;
  return distSq <= sumR * sumR;
}

/**
 * Hit marker registry: guarantees each target is hit at most once per swing/sweepId.
 */
export function claimSweepHitMarker(swingOrRegistry, targetId) {
  if (!swingOrRegistry || targetId === undefined || targetId === null) return false;
  if (!(swingOrRegistry.hitMarkers instanceof Set)) {
    swingOrRegistry.hitMarkers = new Set();
  }
  const key = String(targetId);
  if (swingOrRegistry.hitMarkers.has(key)) return false;
  swingOrRegistry.hitMarkers.add(key);
  return true;
}

export function normalizeAngleRad(a) {
  let out = Number(a || 0);
  while (out > Math.PI) out -= Math.PI * 2;
  while (out < -Math.PI) out += Math.PI * 2;
  return out;
}

export function angleDeltaRad(fromRad, toRad) {
  return normalizeAngleRad(toRad - fromRad);
}

/**
 * 23-degree instant-action facing cone (±11.5° half-angle).
 */
export function isWithinInstantFacingCone(facingRad, targetAngleRad, coneDeg = INSTANT_FACING_CONE_DEG) {
  const halfRad = ((Number(coneDeg || INSTANT_FACING_CONE_DEG) * 0.5) * Math.PI) / 180;
  return Math.abs(angleDeltaRad(facingRad, targetAngleRad)) <= halfRad + 1e-6;
}

/**
 * Turn-rate stepping with windup facing lock support.
 */
export function stepFacingTowardAngle(currentRad, targetRad, turnRateRadPerSec, dtSec, locked = false) {
  const curr = normalizeAngleRad(currentRad);
  if (locked) {
    return { angle: curr, aligned: isWithinInstantFacingCone(curr, targetRad), locked: true };
  }
  const delta = angleDeltaRad(curr, targetRad);
  const maxStep = Math.max(0, Number(turnRateRadPerSec || 6) * Math.max(0, Number(dtSec || 0)));
  const next = Math.abs(delta) <= maxStep
    ? normalizeAngleRad(targetRad)
    : normalizeAngleRad(curr + Math.sign(delta) * maxStep);
  return {
    angle: next,
    aligned: isWithinInstantFacingCone(next, targetRad),
    locked: false,
  };
}

/**
 * Dash disjoint: when hero dashes/blinks, homing projectiles lose lock & continue
 * straight on their last velocity vector (Dota 2 disjoint mechanic).
 */
export function disjointHomingProjectilesOnDash(projectiles, targetOwner = 'enemy') {
  if (!Array.isArray(projectiles)) return 0;
  let disjointed = 0;
  for (const pr of projectiles) {
    if (!pr) continue;
    const ownerMatch = !targetOwner || pr.owner === targetOwner || (targetOwner === 'enemy' && pr.owner !== 'player');
    if (!ownerMatch) continue;
    if (pr.homing || pr.homingStrength > 0 || pr.trackPlayer || pr.steerRate > 0) {
      pr.homing = false;
      pr.homingStrength = 0;
      pr.trackPlayer = false;
      pr.steerRate = 0;
      pr.disjointed = true;
      disjointed++;
    }
  }
  return disjointed;
}

/**
 * Cancelable backswing helper: movement or dash can cancel recovery frames
 * strictly AFTER the commit frame has already fired.
 */
export function canCancelBackswing(actionState, inputCommand) {
  if (!actionState) return true;
  if (actionState.phase === 'recovery' || actionState.committed === true) {
    return inputCommand === 'move' || inputCommand === 'dash' || inputCommand === 'skill';
  }
  return false;
}

/**
 * Deterministic input ring buffer (for replay verification & debugging).
 */
export function createSimInputLog(capacity = 600) {
  return {
    capacity: Math.max(16, Number(capacity) || 600),
    entries: [],
    totalRecorded: 0,
  };
}

export function recordSimInputFrame(log, tick, input) {
  if (!log || !Array.isArray(log.entries)) return;
  const entry = {
    tick: Number(tick || 0),
    mx: Math.round((Number(input?.mx || 0)) * 1000),
    my: Math.round((Number(input?.my || 0)) * 1000),
    aimX: Math.round(Number(input?.aimX || 0)),
    aimY: Math.round(Number(input?.aimY || 0)),
    attack: Boolean(input?.attack),
    dash: Boolean(input?.dash),
    q: Boolean(input?.q || input?.skillQ),
    e: Boolean(input?.e || input?.skillE),
    r: Boolean(input?.r || input?.skillR),
    potion: Boolean(input?.potion),
  };
  log.entries.push(entry);
  log.totalRecorded = (log.totalRecorded || 0) + 1;
  if (log.entries.length > log.capacity) {
    log.entries.shift();
  }
}

function fnv1aMixInt(hash, val) {
  const n = (Math.trunc(Number(val) || 0)) | 0;
  let h = hash ^ (n & 0xff);
  h = Math.imul(h, 0x01000193);
  h ^= (n >>> 8) & 0xff;
  h = Math.imul(h, 0x01000193);
  h ^= (n >>> 16) & 0xff;
  h = Math.imul(h, 0x01000193);
  h ^= (n >>> 24) & 0xff;
  h = Math.imul(h, 0x01000193);
  return h >>> 0;
}

function fnv1aMixStr(hash, str) {
  const s = String(str || '');
  let h = hash >>> 0;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i) & 0xff;
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

/**
 * Pure deterministic FNV-1a simulation state hash (32-bit unsigned hex).
 * Hashes tick, player pos/HP/cooldowns, active enemies, bosses, and projectiles.
 */
export function computeSimStateHash(state) {
  let h = 0x811c9dc5;
  if (!state || typeof state !== 'object') return '00000000';

  h = fnv1aMixInt(h, state.tick || 0);
  h = fnv1aMixInt(h, state.wave || 0);
  h = fnv1aMixInt(h, state.score || 0);

  const p = state.player;
  if (p) {
    h = fnv1aMixInt(h, Math.round((p.x || 0) * 100));
    h = fnv1aMixInt(h, Math.round((p.y || 0) * 100));
    h = fnv1aMixInt(h, Math.round((p.hp || 0) * 100));
    h = fnv1aMixInt(h, Math.round((p.mana || 0) * 100));
    h = fnv1aMixInt(h, Math.round((p.facingRad || 0) * 1000));
    h = fnv1aMixInt(h, p.dashCooldownFrames || 0);
    h = fnv1aMixInt(h, p.potionCharges || 0);
    h = fnv1aMixInt(h, p.entityHitstopFrames || 0);
  }

  const enemies = Array.isArray(state.enemies) ? state.enemies : [];
  h = fnv1aMixInt(h, enemies.length);
  for (let i = 0; i < enemies.length; i++) {
    const e = enemies[i];
    if (!e) continue;
    h = fnv1aMixStr(h, e.id || e.type || i);
    h = fnv1aMixInt(h, Math.round((e.x || 0) * 100));
    h = fnv1aMixInt(h, Math.round((e.y || 0) * 100));
    h = fnv1aMixInt(h, Math.round((e.hp || 0) * 100));
    h = fnv1aMixInt(h, e.entityHitstopFrames || 0);
  }

  const bosses = Array.isArray(state.bosses) ? state.bosses : (state.boss ? [state.boss] : []);
  h = fnv1aMixInt(h, bosses.length);
  for (let i = 0; i < bosses.length; i++) {
    const b = bosses[i];
    if (!b) continue;
    h = fnv1aMixStr(h, b.bossId || b.id || i);
    h = fnv1aMixInt(h, Math.round((b.x || 0) * 100));
    h = fnv1aMixInt(h, Math.round((b.y || 0) * 100));
    h = fnv1aMixInt(h, Math.round((b.hp || 0) * 100));
    h = fnv1aMixInt(h, Math.round((b.facingRad || 0) * 1000));
    h = fnv1aMixStr(h, b.attackId || b.activeAttack?.id || b.state || '');
    h = fnv1aMixInt(h, b.entityHitstopFrames || 0);
  }

  const projs = Array.isArray(state.pools?.projectiles)
    ? state.pools.projectiles
    : (Array.isArray(state.projectiles) ? state.projectiles : []);
  let activeProjCount = 0;
  for (let i = 0; i < projs.length; i++) {
    const pr = projs[i];
    if (!pr || pr.active === false) continue;
    activeProjCount++;
    h = fnv1aMixInt(h, Math.round((pr.x || 0) * 100));
    h = fnv1aMixInt(h, Math.round((pr.y || 0) * 100));
    h = fnv1aMixInt(h, Math.round((pr.vx || 0) * 100));
    h = fnv1aMixInt(h, Math.round((pr.vy || 0) * 100));
    h = fnv1aMixStr(h, pr.spriteKey || pr.kind || '');
  }
  h = fnv1aMixInt(h, activeProjCount);

  return (h >>> 0).toString(16).padStart(8, '0');
}
