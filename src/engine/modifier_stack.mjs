/**
 * Anvil2D — Pure Zero-Allocation Modifier Stack (Source 2 / Dota 2 Architecture)
 *
 * Preallocated typed-array pool governing buffs, debuffs, gear affixes, boss phase
 * states, drop-skill effects, and cinematic locks. Zero heap allocations inside
 * `stepModifierPool()` and `computeModifierStateMask()`.
 *
 * Pure & game-agnostic: zero imports from /game, /shared, or /forge.
 */

export const MOD_STATE_FLAGS = Object.freeze({
  NONE: 0,
  STUNNED: 1 << 0,
  INVULNERABLE: 1 << 1,
  PHASING: 1 << 2,
  ROOTED: 1 << 3,
  SILENCED: 1 << 4,
  HASTED: 1 << 5,
  ENRAGED: 1 << 6,
  DISARMED: 1 << 7,
  CINEMATIC_LOCK: 1 << 8,
  UNSTOPPABLE: 1 << 9,
});

export const MOD_HOOKS = Object.freeze({
  ON_CREATED: 'onCreated',
  ON_REFRESH: 'onRefresh',
  ON_INTERVAL_THINK: 'onIntervalThink',
  ON_TAKE_DAMAGE: 'onTakeDamage',
  ON_DESTROY: 'onDestroy',
});

/**
 * Creates a fixed-capacity zero-allocation Modifier pool.
 */
export function createModifierPool(capacity = 256) {
  const cap = Math.max(16, capacity | 0);
  return {
    capacity: cap,
    activeCount: 0,
    active: new Uint8Array(cap),
    ownerId: new Int32Array(cap),
    defIndex: new Int32Array(cap),
    stateMask: new Int32Array(cap),
    priority: new Int16Array(cap),
    stacks: new Int16Array(cap),
    maxStacks: new Int16Array(cap),
    remainingFrames: new Int32Array(cap),
    durationFrames: new Int32Array(cap),
    intervalFrames: new Int32Array(cap),
    thinkAccum: new Int32Array(cap),
    magnitudePct: new Float32Array(cap),
    damageMult: new Float32Array(cap),
    speedMult: new Float32Array(cap),
    tagMask: new Int32Array(cap),
    // Preallocated metadata slots (only string key references set on apply)
    key: new Array(cap).fill(''),
    sourceId: new Int32Array(cap),
    // Reusable scratch output objects (zero per-frame allocations)
    defRegistry: new Map(),
    defList: [],
    _dmgScratch: { incoming: 0, outDamage: 0, blocked: false, triggeredCount: 0 },
    _statsScratch: {
      stateMask: 0,
      damageMult: 1,
      speedMult: 1,
      magnitudePct: 0,
      activeCount: 0,
    },
    _nextSeq: 1,
    appliedSeq: new Int32Array(cap),
  };
}

/**
 * Registers a reusable modifier definition (lifecycle callbacks + state flags).
 */
export function registerModifierDef(pool, def) {
  if (!pool || !def || !def.id) return -1;
  const id = String(def.id);
  const existing = pool.defRegistry.get(id);
  if (existing !== undefined) return existing;
  const idx = pool.defList.length;
  pool.defList.push({
    id,
    stateMask: (def.stateMask | 0) || MOD_STATE_FLAGS.NONE,
    priority: (def.priority | 0) || 0,
    maxStacks: Math.max(1, (def.maxStacks | 0) || 1),
    durationFrames: Number.isFinite(def.durationFrames) ? (def.durationFrames | 0) : 180,
    intervalFrames: Math.max(0, (def.intervalFrames | 0) || 0),
    magnitudePct: Number.isFinite(def.magnitudePct) ? Number(def.magnitudePct) : 0,
    damageMult: Number.isFinite(def.damageMult) ? Number(def.damageMult) : 1,
    speedMult: Number.isFinite(def.speedMult) ? Number(def.speedMult) : 1,
    tagMask: (def.tagMask | 0) || 0,
    onCreated: typeof def.onCreated === 'function' ? def.onCreated : null,
    onRefresh: typeof def.onRefresh === 'function' ? def.onRefresh : null,
    onIntervalThink: typeof def.onIntervalThink === 'function' ? def.onIntervalThink : null,
    onTakeDamage: typeof def.onTakeDamage === 'function' ? def.onTakeDamage : null,
    onDestroy: typeof def.onDestroy === 'function' ? def.onDestroy : null,
  });
  pool.defRegistry.set(id, idx);
  return idx;
}

/**
 * Applies or refreshes a modifier on `ownerId`. Zero allocation on steady state.
 * Returns slot index (>= 0) or -1 if pool full.
 */
export function applyModifier(pool, ownerId, defId, opts = null, ctx = null) {
  if (!pool || !defId) return -1;
  let defIdx = pool.defRegistry.get(String(defId));
  if (defIdx === undefined) return -1;
  const def = pool.defList[defIdx];
  const oid = ownerId | 0;
  const sid = (opts?.sourceId | 0) || 0;
  const refresh = opts?.refresh !== false;

  // Search existing slot for same owner + modifier key
  if (refresh) {
    for (let i = 0; i < pool.capacity; i++) {
      if (pool.active[i] === 1 && pool.ownerId[i] === oid && pool.defIndex[i] === defIdx) {
        const addStacks = Math.max(0, opts?.stacks ?? 1);
        const nextStacks = Math.min(pool.maxStacks[i], pool.stacks[i] + addStacks);
        pool.stacks[i] = Math.max(1, nextStacks);
        const dur = opts?.durationFrames !== undefined ? (opts.durationFrames | 0) : def.durationFrames;
        if (dur < 0 || dur > pool.remainingFrames[i] || opts?.overwriteDuration) {
          pool.remainingFrames[i] = dur;
          pool.durationFrames[i] = dur;
        }
        if (opts?.magnitudePct !== undefined) pool.magnitudePct[i] = Number(opts.magnitudePct);
        if (opts?.damageMult !== undefined) pool.damageMult[i] = Number(opts.damageMult);
        if (opts?.speedMult !== undefined) pool.speedMult[i] = Number(opts.speedMult);
        if (def.onRefresh) def.onRefresh(i, oid, pool, ctx);
        return i;
      }
    }
  }

  // Allocate free slot
  for (let i = 0; i < pool.capacity; i++) {
    if (pool.active[i] === 0) {
      const dur = opts?.durationFrames !== undefined ? (opts.durationFrames | 0) : def.durationFrames;
      pool.active[i] = 1;
      pool.ownerId[i] = oid;
      pool.sourceId[i] = sid;
      pool.defIndex[i] = defIdx;
      pool.key[i] = def.id;
      pool.stateMask[i] = opts?.stateMask !== undefined ? (opts.stateMask | 0) : def.stateMask;
      pool.priority[i] = opts?.priority !== undefined ? (opts.priority | 0) : def.priority;
      pool.maxStacks[i] = Math.max(1, (opts?.maxStacks | 0) || def.maxStacks);
      pool.stacks[i] = Math.max(1, Math.min(pool.maxStacks[i], (opts?.stacks | 0) || 1));
      pool.remainingFrames[i] = dur; // < 0 means permanent/aura until removed
      pool.durationFrames[i] = dur;
      pool.intervalFrames[i] = opts?.intervalFrames !== undefined ? Math.max(0, opts.intervalFrames | 0) : def.intervalFrames;
      pool.thinkAccum[i] = 0;
      pool.magnitudePct[i] = opts?.magnitudePct !== undefined ? Number(opts.magnitudePct) : def.magnitudePct;
      pool.damageMult[i] = opts?.damageMult !== undefined ? Number(opts.damageMult) : def.damageMult;
      pool.speedMult[i] = opts?.speedMult !== undefined ? Number(opts.speedMult) : def.speedMult;
      pool.tagMask[i] = opts?.tagMask !== undefined ? (opts.tagMask | 0) : def.tagMask;
      pool.appliedSeq[i] = pool._nextSeq++;
      pool.activeCount++;
      if (def.onCreated) def.onCreated(i, oid, pool, ctx);
      return i;
    }
  }
  return -1;
}

/**
 * Removes all modifiers matching `ownerId` and `defId`. Returns count removed.
 */
export function removeModifier(pool, ownerId, defId, ctx = null) {
  if (!pool || !defId) return 0;
  const defIdx = pool.defRegistry.get(String(defId));
  if (defIdx === undefined) return 0;
  const oid = ownerId | 0;
  let removed = 0;
  for (let i = 0; i < pool.capacity; i++) {
    if (pool.active[i] === 1 && pool.ownerId[i] === oid && pool.defIndex[i] === defIdx) {
      const def = pool.defList[defIdx];
      pool.active[i] = 0;
      pool.activeCount--;
      removed++;
      if (def && def.onDestroy) def.onDestroy(i, oid, pool, ctx);
    }
  }
  return removed;
}

/**
 * Clears every modifier attached to `ownerId`. Zero allocations.
 */
export function clearOwnerModifiers(pool, ownerId, ctx = null) {
  if (!pool) return 0;
  const oid = ownerId | 0;
  let removed = 0;
  for (let i = 0; i < pool.capacity; i++) {
    if (pool.active[i] === 1 && pool.ownerId[i] === oid) {
      const def = pool.defList[pool.defIndex[i]];
      pool.active[i] = 0;
      pool.activeCount--;
      removed++;
      if (def && def.onDestroy) def.onDestroy(i, oid, pool, ctx);
    }
  }
  return removed;
}

/**
 * Advances every active modifier deterministically by `frameStep` ticks (default 1 @ 60 Hz).
 * Runs `onIntervalThink` and expires finite modifiers firing `onDestroy`. Zero allocations.
 */
export function stepModifierPool(pool, frameStep = 1, ctx = null) {
  if (!pool || pool.activeCount === 0) return 0;
  const step = Math.max(1, frameStep | 0);
  let thinkCount = 0;
  for (let i = 0; i < pool.capacity; i++) {
    if (pool.active[i] !== 1) continue;
    const def = pool.defList[pool.defIndex[i]];
    const interval = pool.intervalFrames[i];
    if (interval > 0) {
      pool.thinkAccum[i] += step;
      while (pool.thinkAccum[i] >= interval) {
        pool.thinkAccum[i] -= interval;
        thinkCount++;
        if (def && def.onIntervalThink) def.onIntervalThink(i, pool.ownerId[i], pool, ctx);
      }
    }
    const rem = pool.remainingFrames[i];
    if (rem >= 0) {
      const next = rem - step;
      pool.remainingFrames[i] = next;
      if (next <= 0) {
        const oid = pool.ownerId[i];
        pool.active[i] = 0;
        pool.activeCount--;
        if (def && def.onDestroy) def.onDestroy(i, oid, pool, ctx);
      }
    }
  }
  return thinkCount;
}

/**
 * Computes combined priority state flags and multipliers for an owner. Zero allocations.
 * `UNSTOPPABLE` suppresses `STUNNED` and `ROOTED`.
 */
export function evaluateOwnerModifiers(pool, ownerId, out = null) {
  const target = out || pool._statsScratch;
  target.stateMask = 0;
  target.damageMult = 1;
  target.speedMult = 1;
  target.magnitudePct = 0;
  target.activeCount = 0;
  if (!pool || pool.activeCount === 0) return target;
  const oid = ownerId | 0;
  for (let i = 0; i < pool.capacity; i++) {
    if (pool.active[i] !== 1 || pool.ownerId[i] !== oid) continue;
    target.stateMask |= pool.stateMask[i];
    const st = pool.stacks[i];
    const dm = pool.damageMult[i];
    const sm = pool.speedMult[i];
    if (dm !== 1) target.damageMult *= (st > 1 ? Math.pow(dm, st) : dm);
    if (sm !== 1) target.speedMult *= (st > 1 ? Math.pow(sm, st) : sm);
    target.magnitudePct += pool.magnitudePct[i] * st;
    target.activeCount++;
  }
  if ((target.stateMask & MOD_STATE_FLAGS.UNSTOPPABLE) !== 0) {
    target.stateMask &= ~(MOD_STATE_FLAGS.STUNNED | MOD_STATE_FLAGS.ROOTED);
  }
  return target;
}

/**
 * Fast bitwise state check (`hasModifierState(pool, entity.id, MOD_STATE_FLAGS.INVULNERABLE)`).
 */
export function hasModifierState(pool, ownerId, flag) {
  if (!pool || pool.activeCount === 0 || !flag) return false;
  const stats = evaluateOwnerModifiers(pool, ownerId, pool._statsScratch);
  return (stats.stateMask & flag) !== 0;
}

/**
 * Runs `onTakeDamage` hooks across all active modifiers on `ownerId` in deterministic slot order.
 * Zero allocations (returns reusable scratch object).
 */
export function dispatchModifierTakeDamage(pool, ownerId, incomingDamage, ctx = null) {
  const res = pool._dmgScratch;
  res.incoming = incomingDamage;
  res.outDamage = incomingDamage;
  res.blocked = false;
  res.triggeredCount = 0;
  if (!pool || pool.activeCount === 0) return res;
  const oid = ownerId | 0;
  let invuln = false;
  for (let i = 0; i < pool.capacity; i++) {
    if (pool.active[i] !== 1 || pool.ownerId[i] !== oid) continue;
    if ((pool.stateMask[i] & MOD_STATE_FLAGS.INVULNERABLE) !== 0) {
      invuln = true;
    }
    const def = pool.defList[pool.defIndex[i]];
    if (def && def.onTakeDamage) {
      const next = def.onTakeDamage(i, oid, res.outDamage, pool, ctx);
      if (Number.isFinite(next)) res.outDamage = Math.max(0, next);
      res.triggeredCount++;
    }
  }
  if (invuln) {
    res.outDamage = 0;
    res.blocked = true;
  }
  return res;
}

/**
 * Deterministic 32-bit FNV-1a hash of the active modifier pool for lockstep/replay checks.
 */
export function computeModifierPoolHash(pool) {
  let h = 0x811c9dc5;
  if (!pool || pool.activeCount === 0) return h >>> 0;
  for (let i = 0; i < pool.capacity; i++) {
    if (pool.active[i] !== 1) continue;
    h ^= pool.ownerId[i]; h = Math.imul(h, 0x01000193);
    h ^= pool.defIndex[i]; h = Math.imul(h, 0x01000193);
    h ^= pool.stacks[i]; h = Math.imul(h, 0x01000193);
    h ^= pool.remainingFrames[i]; h = Math.imul(h, 0x01000193);
    h ^= pool.stateMask[i]; h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}
