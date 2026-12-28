/**
 * Anvil2D — Pure Tag-Driven Ability Algebra & Effect-Tree Evaluator
 * (Path of Exile 1 Tag Algebra + StarCraft II Effect-Tree / Actor Separation)
 *
 * Pure & game-agnostic: zero imports from /game, /shared, or /forge.
 * Zero allocations in `computeTaggedAbilityStats()` and `executeEffectTree()`.
 */

export const ABILITY_TAGS = Object.freeze({
  NONE: 0,
  MELEE: 1 << 0,
  PROJECTILE: 1 << 1,
  AOE: 1 << 2,
  FIRE: 1 << 3,
  COLD: 1 << 4,
  LIGHTNING: 1 << 5,
  CHAOS: 1 << 6,
  DURATION: 1 << 7,
  CHANNELLING: 1 << 8,
  STRIKE: 1 << 9,
  SLAM: 1 << 10,
  DOT: 1 << 11,
});

export const EFFECT_NODE_TYPES = Object.freeze({
  SET: 'SET',
  CREATE_PERSISTENT: 'CREATE_PERSISTENT',
  SEARCH_AREA: 'SEARCH_AREA',
  DAMAGE: 'DAMAGE',
  APPLY_BEHAVIOR: 'APPLY_BEHAVIOR',
});

/**
 * Compiles an array of tag strings (or bitmask) into a canonical integer bitmask.
 */
export function buildTagMask(tags) {
  if (typeof tags === 'number') return tags | 0;
  if (!Array.isArray(tags)) return 0;
  let mask = 0;
  for (let i = 0; i < tags.length; i++) {
    const key = String(tags[i] || '').trim().toUpperCase();
    const bit = ABILITY_TAGS[key];
    if (bit) mask |= bit;
  }
  return mask | 0;
}

const _abilityStatsScratch = {
  baseDamage: 0,
  finalDamage: 0,
  radius: 0,
  speed: 0,
  durationFrames: 0,
  projectileCount: 1,
  igniteProlifRadius: 0,
  tagMask: 0,
};

/**
 * PoE 1-style deterministic Tag & Support Modifier Algebra.
 * Separates additive `increasedPct` buckets from multiplicative `moreMult` buckets,
 * applying each support/map modifier ONLY if `(abilityTagMask & mod.requiredTagMask) === mod.requiredTagMask`
 * and `(abilityTagMask & mod.excludeTagMask) === 0`.
 * Zero heap allocations when passing or reusing `out`.
 */
export function computeTaggedAbilityStats(baseSpec, modifiers, out = null) {
  const dst = out || _abilityStatsScratch;
  const tagMask = typeof baseSpec.tagMask === 'number'
    ? (baseSpec.tagMask | 0)
    : buildTagMask(baseSpec.tags);

  let incDmgPct = 0;
  let moreDmgMult = 1;
  let incAoePct = 0;
  let moreAoeMult = 1;
  let incSpdPct = 0;
  let moreSpdMult = 1;
  let incDurPct = 0;
  let addProj = 0;
  let prolifR = Number(baseSpec.igniteProlifRadius) || 0;

  if (Array.isArray(modifiers)) {
    for (let i = 0; i < modifiers.length; i++) {
      const m = modifiers[i];
      if (!m) continue;
      const req = m.requiredTagMask !== undefined ? (m.requiredTagMask | 0) : buildTagMask(m.requiredTags);
      if (req !== 0 && (tagMask & req) === 0 && !m.matchAllTags) continue;
      if (m.matchAllTags && req !== 0 && (tagMask & req) !== req) continue;
      const excl = m.excludeTagMask !== undefined ? (m.excludeTagMask | 0) : buildTagMask(m.excludeTags);
      if (excl !== 0 && (tagMask & excl) !== 0) continue;

      if (m.incDamagePct) incDmgPct += m.incDamagePct;
      if (m.moreDamagePct) moreDmgMult *= 1 + m.moreDamagePct * 0.01;
      if (m.incAoePct) incAoePct += m.incAoePct;
      if (m.moreAoePct) moreAoeMult *= 1 + m.moreAoePct * 0.01;
      if (m.incSpeedPct) incSpdPct += m.incSpeedPct;
      if (m.moreSpeedPct) moreSpdMult *= 1 + m.moreSpeedPct * 0.01;
      if (m.incDurationPct) incDurPct += m.incDurationPct;
      if (m.addProjectiles) addProj += m.addProjectiles | 0;
      if (m.igniteProlifRadius && m.igniteProlifRadius > prolifR) {
        prolifR = m.igniteProlifRadius;
      }
    }
  }

  const baseDmg = Number(baseSpec.baseDamage) || 0;
  const baseR = Number(baseSpec.radius) || 0;
  const baseSpd = Number(baseSpec.speed) || 0;
  const baseDur = Number(baseSpec.durationFrames) || 0;
  const baseProj = Math.max(1, (baseSpec.projectileCount | 0) || 1);

  dst.baseDamage = baseDmg;
  dst.finalDamage = Math.max(0, Math.round(baseDmg * (1 + incDmgPct * 0.01) * moreDmgMult));
  dst.radius = Math.max(0, baseR * Math.sqrt(Math.max(0.1, 1 + incAoePct * 0.01)) * moreAoeMult);
  dst.speed = Math.max(0, baseSpd * (1 + incSpdPct * 0.01) * moreSpdMult);
  dst.durationFrames = Math.max(0, Math.round(baseDur * (1 + incDurPct * 0.01)));
  dst.projectileCount = Math.max(1, baseProj + addProj);
  dst.igniteProlifRadius = prolifR;
  dst.tagMask = tagMask;
  return dst;
}

/**
 * SC2-style Effect-Tree Evaluator decoupled from visual/audio Actors.
 * Gameplay nodes (`SET`, `CREATE_PERSISTENT`, `SEARCH_AREA`, `DAMAGE`, `APPLY_BEHAVIOR`)
 * run deterministically and emit actor cue callbacks (`hooks.onActorCue`) without
 * embedding rendering logic in combat math.
 */
export function createEffectRuntime(maxPersistent = 64) {
  const cap = Math.max(8, maxPersistent | 0);
  return {
    capacity: cap,
    active: new Uint8Array(cap),
    x: new Float32Array(cap),
    y: new Float32Array(cap),
    remainingPulses: new Int16Array(cap),
    periodFrames: new Int16Array(cap),
    accumFrames: new Int16Array(cap),
    sourceId: new Int32Array(cap),
    nodeRef: new Array(cap).fill(null),
    activeCount: 0,
    executedNodes: 0,
    _cueScratch: { cueId: '', x: 0, y: 0, radius: 0, amount: 0, targetId: 0, tagMask: 0 },
  };
}

function emitActorCue(rt, hooks, cueId, x, y, radius, amount, targetId, tagMask) {
  if (!hooks || typeof hooks.onActorCue !== 'function' || !cueId) return;
  const c = rt._cueScratch;
  c.cueId = cueId;
  c.x = x;
  c.y = y;
  c.radius = radius;
  c.amount = amount;
  c.targetId = targetId | 0;
  c.tagMask = tagMask | 0;
  hooks.onActorCue(c);
}

/**
 * Evaluates a declarative Effect-Tree node at `(x, y)` with zero per-call heap churn.
 */
export function executeEffectNode(rt, node, x, y, sourceId, targets, hooks, modifiers = null) {
  if (!rt || !node || !node.type) return 0;
  rt.executedNodes++;
  let ops = 1;
  const t = node.type;
  const tagMask = typeof node.tagMask === 'number' ? (node.tagMask | 0) : buildTagMask(node.tags);

  if (node.actorCue) {
    emitActorCue(rt, hooks, node.actorCue, x, y, node.radius || 0, node.amount || 0, 0, tagMask);
  }

  if (t === EFFECT_NODE_TYPES.SET) {
    const children = node.effects;
    if (Array.isArray(children)) {
      for (let i = 0; i < children.length; i++) {
        ops += executeEffectNode(rt, children[i], x, y, sourceId, targets, hooks, modifiers);
      }
    }
    return ops;
  }

  if (t === EFFECT_NODE_TYPES.CREATE_PERSISTENT) {
    const pulses = Math.max(1, (node.pulseCount | 0) || 1);
    const period = Math.max(1, (node.periodFrames | 0) || 15);
    if (node.initialEffect) {
      ops += executeEffectNode(rt, node.initialEffect, x, y, sourceId, targets, hooks, modifiers);
    }
    for (let i = 0; i < rt.capacity; i++) {
      if (rt.active[i] === 0) {
        rt.active[i] = 1;
        rt.x[i] = x;
        rt.y[i] = y;
        rt.remainingPulses[i] = pulses;
        rt.periodFrames[i] = period;
        rt.accumFrames[i] = 0;
        rt.sourceId[i] = sourceId | 0;
        rt.nodeRef[i] = node;
        rt.activeCount++;
        break;
      }
    }
    return ops;
  }

  if (t === EFFECT_NODE_TYPES.SEARCH_AREA) {
    let radius = Number(node.radius) || 64;
    if (modifiers && modifiers.length > 0) {
      const scaled = computeTaggedAbilityStats({ radius, tagMask }, modifiers, _abilityStatsScratch);
      radius = scaled.radius;
    }
    const r2 = radius * radius;
    const child = node.effect;
    if (child && Array.isArray(targets)) {
      const maxTargets = node.maxTargets > 0 ? (node.maxTargets | 0) : targets.length;
      let hit = 0;
      for (let i = 0; i < targets.length && hit < maxTargets; i++) {
        const tgt = targets[i];
        if (!tgt || tgt.dead || (tgt.hp !== undefined && tgt.hp <= 0)) continue;
        const dx = tgt.x - x;
        const dy = tgt.y - y;
        const pad = tgt.radius || tgt.hurtboxRadius || 0;
        const effR = radius + pad;
        if (dx * dx + dy * dy <= effR * effR) {
          hit++;
          if (child.type === EFFECT_NODE_TYPES.DAMAGE) {
            ops += applyDamageNode(rt, child, tgt, sourceId, hooks, modifiers);
          } else if (child.type === EFFECT_NODE_TYPES.APPLY_BEHAVIOR) {
            ops += applyBehaviorNode(rt, child, tgt, sourceId, hooks);
          } else {
            ops += executeEffectNode(rt, child, tgt.x, tgt.y, sourceId, targets, hooks, modifiers);
          }
        }
      }
    } else if (child && r2 >= 0) {
      ops += 0;
    }
    return ops;
  }

  if (t === EFFECT_NODE_TYPES.DAMAGE && Array.isArray(targets) && targets.length > 0) {
    ops += applyDamageNode(rt, node, targets[0], sourceId, hooks, modifiers);
    return ops;
  }

  if (t === EFFECT_NODE_TYPES.APPLY_BEHAVIOR && Array.isArray(targets) && targets.length > 0) {
    ops += applyBehaviorNode(rt, node, targets[0], sourceId, hooks);
    return ops;
  }

  return ops;
}

function applyDamageNode(rt, node, target, sourceId, hooks, modifiers) {
  const tagMask = typeof node.tagMask === 'number' ? (node.tagMask | 0) : buildTagMask(node.tags);
  let amt = Number(node.amount) || 0;
  if (modifiers && modifiers.length > 0) {
    const scaled = computeTaggedAbilityStats({ baseDamage: amt, tagMask }, modifiers, _abilityStatsScratch);
    amt = scaled.finalDamage;
  }
  if (hooks && typeof hooks.onApplyDamage === 'function') {
    hooks.onApplyDamage(target, amt, sourceId | 0, tagMask, node);
  }
  if (node.impactCue) {
    emitActorCue(rt, hooks, node.impactCue, target.x, target.y, 0, amt, target.id || 0, tagMask);
  }
  return 1;
}

function applyBehaviorNode(rt, node, target, sourceId, hooks) {
  if (hooks && typeof hooks.onApplyBehavior === 'function' && node.behaviorId) {
    hooks.onApplyBehavior(target, node.behaviorId, node.durationFrames, sourceId | 0, node);
  }
  if (node.behaviorCue) {
    emitActorCue(rt, hooks, node.behaviorCue, target.x, target.y, 0, node.durationFrames || 0, target.id || 0, 0);
  }
  return 1;
}

/**
 * Steps all active `CREATE_PERSISTENT` nodes deterministically at 60 Hz. Zero allocations.
 */
export function stepEffectRuntime(rt, targets, hooks, modifiers = null) {
  if (!rt || rt.activeCount === 0) return 0;
  let fired = 0;
  for (let i = 0; i < rt.capacity; i++) {
    if (rt.active[i] !== 1) continue;
    rt.accumFrames[i]++;
    if (rt.accumFrames[i] >= rt.periodFrames[i]) {
      rt.accumFrames[i] -= rt.periodFrames[i];
      const node = rt.nodeRef[i];
      if (node && node.periodicEffect) {
        executeEffectNode(rt, node.periodicEffect, rt.x[i], rt.y[i], rt.sourceId[i], targets, hooks, modifiers);
        fired++;
      }
      rt.remainingPulses[i]--;
      if (rt.remainingPulses[i] <= 0) {
        if (node && node.finalEffect) {
          executeEffectNode(rt, node.finalEffect, rt.x[i], rt.y[i], rt.sourceId[i], targets, hooks, modifiers);
        }
        rt.active[i] = 0;
        rt.nodeRef[i] = null;
        rt.activeCount--;
      }
    }
  }
  return fired;
}
