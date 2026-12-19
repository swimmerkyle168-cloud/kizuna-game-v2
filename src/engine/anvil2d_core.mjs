/**
 * Anvil2D v1.0.0 — Clean-Room Core Simulation Kernel
 *
 * Game-agnostic, deterministic 2.5D action engine primitives.
 * Contract: zero game-specific identifiers, zero global unseeded RNG or wall-clock calls.
 * All randomness flows through isolated seeded PRNG streams so cosmetic rolls
 * never perturb simulation or multiplayer state hashes.
 */

export const ANVIL_ENGINE_VERSION = '1.0.0';

/** Frame-time targets for locked 60 FPS on integrated GPUs (ms). */
export const ANVIL_BUDGET_MS = Object.freeze({
  totalFrameMs: 16.67,
  simMs: 3.0,
  renderMs: 6.0,
  fxMs: 2.0,
  uiMs: 1.5,
  networkMs: 0.5,
  headroomMs: 3.67,
});

export const ABILITY_PRIMITIVES = Object.freeze([
  'windup',
  'telegraph',
  'commitFrame',
  'projectileSpawn',
  'areaEffect',
  'statusEffect',
  'summon',
  'dash',
  'channel',
]);

/** FNV-1a sub-seed derivation ensures distinct labels produce uncorrelated streams. */
function deriveSubSeed(masterSeed, label) {
  let h = (masterSeed >>> 0) ^ 2166136261;
  const s = String(label || 'default');
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return (h >>> 0) || 1;
}

/**
 * Create a fast, seekable Mulberry32 deterministic PRNG stream.
 * Zero state is shared across stream instances.
 */
export function createDeterministicStream(seed = 1) {
  let state = (Number(seed) >>> 0) || 1;
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    int(min, max) {
      const lo = Math.floor(min);
      const hi = Math.floor(max);
      if (hi <= lo) return lo;
      return lo + Math.floor(next() * (hi - lo + 1));
    },
    pick(list) {
      if (!Array.isArray(list) || list.length === 0) return undefined;
      return list[Math.floor(next() * list.length)];
    },
    getState() {
      return state >>> 0;
    },
    setState(v) {
      state = (Number(v) >>> 0) || 1;
    },
  };
}

/**
 * Create isolated per-subsystem seeded PRNG streams.
 * Advancing fx or shop rolls never disturbs combat, ai, or loot streams.
 */
export function createSeededRngStreams(masterSeed = 20260401) {
  const seed = (Number(masterSeed) >>> 0) || 1;
  return {
    masterSeed: seed,
    drops: createDeterministicStream(deriveSubSeed(seed, 'drops')),
    bossDraw: createDeterministicStream(deriveSubSeed(seed, 'bossDraw')),
    shop: createDeterministicStream(deriveSubSeed(seed, 'shop')),
    combat: createDeterministicStream(deriveSubSeed(seed, 'combat')),
    ai: createDeterministicStream(deriveSubSeed(seed, 'ai')),
    fx: createDeterministicStream(deriveSubSeed(seed, 'fx')),
    snapshot() {
      return {
        masterSeed: seed,
        drops: this.drops.getState(),
        bossDraw: this.bossDraw.getState(),
        shop: this.shop.getState(),
        combat: this.combat.getState(),
        ai: this.ai.getState(),
        fx: this.fx.getState(),
      };
    },
    restore(snap) {
      if (!snap || typeof snap !== 'object') return;
      if (snap.drops != null) this.drops.setState(snap.drops);
      if (snap.bossDraw != null) this.bossDraw.setState(snap.bossDraw);
      if (snap.shop != null) this.shop.setState(snap.shop);
      if (snap.combat != null) this.combat.setState(snap.combat);
      if (snap.ai != null) this.ai.setState(snap.ai);
      if (snap.fx != null) this.fx.setState(snap.fx);
    },
  };
}

/**
 * Fixed-timestep simulation clock supporting pause, slow-motion, fast-forward,
 * and deterministic single-frame stepping for cold-test inspection.
 */
export function createEngineClock(fixedDtSec = 1 / 60, maxStepsPerTick = 8) {
  const dt = Number(fixedDtSec) > 0 ? Number(fixedDtSec) : 1 / 60;
  let accumSec = 0;
  let paused = false;
  let timeScale = 1.0;
  let tick = 0;
  let pendingStepFrames = 0;

  return {
    fixedDtSec: dt,
    get paused() { return paused; },
    get timeScale() { return timeScale; },
    get tick() { return tick; },
    setPaused(v) { paused = Boolean(v); },
    setTimeScale(scale) {
      const n = Number(scale);
      // Clamp keeps accumulator bounded against spiral-of-death or division edge cases.
      timeScale = Number.isFinite(n) ? Math.max(0.1, Math.min(8.0, n)) : 1.0;
    },
    requestSingleStep(frames = 1) {
      paused = true;
      pendingStepFrames += Math.max(1, Math.floor(Number(frames) || 1));
    },
    advance(realDeltaSec, stepFn) {
      // Cap frame delta at 250ms so background tab switches cannot freeze recovery.
      const clamped = Math.max(0, Math.min(0.25, Number(realDeltaSec) || 0));
      let executed = 0;
      if (paused) {
        while (pendingStepFrames > 0 && executed < maxStepsPerTick) {
          pendingStepFrames--;
          tick++;
          executed++;
          if (typeof stepFn === 'function') stepFn(dt, tick);
        }
        return { executed, tick, timeScale, paused };
      }
      accumSec += clamped * timeScale;
      while (accumSec >= dt && executed < maxStepsPerTick) {
        accumSec -= dt;
        tick++;
        executed++;
        if (typeof stepFn === 'function') stepFn(dt, tick);
      }
      return { executed, tick, timeScale, paused };
    },
    reset() {
      accumSec = 0;
      tick = 0;
      pendingStepFrames = 0;
      paused = false;
      timeScale = 1.0;
    },
  };
}

/**
 * Zero-allocation ring-buffered frame profiler backed by Float32Array buckets.
 */
export function createFrameProfiler(windowSize = 120) {
  const cap = Math.max(16, Math.min(600, Math.floor(windowSize)));
  const buckets = {
    sim: new Float32Array(cap),
    render: new Float32Array(cap),
    fx: new Float32Array(cap),
    ui: new Float32Array(cap),
    network: new Float32Array(cap),
    total: new Float32Array(cap),
  };
  let cursor = 0;
  let count = 0;

  return {
    record(sample = {}) {
      const sim = Number(sample.sim) || 0;
      const render = Number(sample.render) || 0;
      const fx = Number(sample.fx) || 0;
      const ui = Number(sample.ui) || 0;
      const network = Number(sample.network) || 0;
      const total = sim + render + fx + ui + network;
      buckets.sim[cursor] = sim;
      buckets.render[cursor] = render;
      buckets.fx[cursor] = fx;
      buckets.ui[cursor] = ui;
      buckets.network[cursor] = network;
      buckets.total[cursor] = total;
      cursor = (cursor + 1) % cap;
      if (count < cap) count++;
    },
    summary() {
      const n = count || 1;
      const avg = (arr) => {
        let sum = 0;
        let max = 0;
        for (let i = 0; i < count; i++) {
          const v = arr[i];
          sum += v;
          if (v > max) max = v;
        }
        return { avgMs: Number((sum / n).toFixed(3)), maxMs: Number(max.toFixed(3)) };
      };
      const total = avg(buckets.total);
      return {
        samples: count,
        sim: avg(buckets.sim),
        render: avg(buckets.render),
        fx: avg(buckets.fx),
        ui: avg(buckets.ui),
        network: avg(buckets.network),
        total,
        withinBudget60Fps: total.avgMs <= ANVIL_BUDGET_MS.totalFrameMs,
        headroomAvgMs: Number((ANVIL_BUDGET_MS.totalFrameMs - total.avgMs).toFixed(3)),
      };
    },
  };
}

/**
 * Fixed-capacity reusable object pool eliminating hot-loop allocations.
 */
export function createObjectPool(capacity, factory) {
  const cap = Math.max(1, Math.floor(Number(capacity) || 64));
  const items = new Array(cap);
  for (let i = 0; i < cap; i++) {
    items[i] = factory(i);
    items[i].active = false;
  }
  return {
    capacity: cap,
    items,
    acquire() {
      for (let i = 0; i < cap; i++) {
        if (!items[i].active) {
          items[i].active = true;
          return items[i];
        }
      }
      return null;
    },
    release(item) {
      if (item) item.active = false;
    },
    clear() {
      for (let i = 0; i < cap; i++) items[i].active = false;
    },
    activeCount() {
      let n = 0;
      for (let i = 0; i < cap; i++) if (items[i].active) n++;
      return n;
    },
  };
}

/**
 * Record seed, input stream, and state-hash checkpoints for replay and desync checks.
 */
export function createReplayRecorder(seed = 1, meta = {}, schema = 'ANVIL2D_REPLAY_V1') {
  const frames = [];
  const checkpoints = [];
  return {
    seed: (Number(seed) >>> 0) || 1,
    schema: String(schema || 'ANVIL2D_REPLAY_V1'),
    meta: { ...meta, engineVersion: ANVIL_ENGINE_VERSION },
    recordFrame(tick, input) {
      frames.push({ tick: Number(tick) || 0, input: input ? { ...input } : {} });
    },
    recordInput(tick, input) {
      return this.recordFrame(tick, input);
    },
    recordHash(tick, hash) {
      checkpoints.push({ tick: Number(tick) || 0, hash: String(hash) });
    },
    exportReplay() {
      return {
        schema: this.schema,
        engineVersion: ANVIL_ENGINE_VERSION,
        seed: (Number(seed) >>> 0) || 1,
        meta: this.meta,
        frameCount: frames.length,
        frames,
        checkpoints,
      };
    },
  };
}

/**
 * Play back and checkpoint-verify a recorded replay payload.
 */
export function createReplayPlayer(replayData, expectedSchema = null) {
  if (!replayData || typeof replayData !== 'object' || !replayData.schema) {
    throw new Error('Invalid replay payload: missing schema');
  }
  if (expectedSchema && replayData.schema !== expectedSchema) {
    throw new Error(`Invalid replay payload: expected ${expectedSchema}, got ${replayData.schema}`);
  }
  const byTick = new Map();
  for (const f of replayData.frames || []) byTick.set(f.tick, f.input);
  const hashByTick = new Map();
  for (const c of replayData.checkpoints || []) hashByTick.set(c.tick, c.hash);

  return {
    seed: replayData.seed,
    schema: replayData.schema,
    frameCount: replayData.frameCount || 0,
    getInputForTick(tick) {
      return byTick.get(tick) || null;
    },
    verifyCheckpoint(tick, actualHash) {
      if (!hashByTick.has(tick)) return { checked: false, ok: true };
      const expected = hashByTick.get(tick);
      return { checked: true, ok: expected === String(actualHash), expected, actual: String(actualHash) };
    },
  };
}

/**
 * Lightweight deterministic ECS world executing systems in explicit order.
 */
export function createEntityWorld() {
  let nextId = 1;
  const entities = new Map();
  const systems = [];

  return {
    createEntity(tag = 'entity', components = {}) {
      const id = nextId++;
      const ent = { id, tag: String(tag), alive: true, components: {} };
      for (const [k, v] of Object.entries(components)) ent.components[k] = v;
      entities.set(id, ent);
      return ent;
    },
    destroyEntity(id) {
      const ent = entities.get(id);
      if (ent) ent.alive = false;
      entities.delete(id);
    },
    getEntity(id) {
      return entities.get(id) || null;
    },
    query(...componentNames) {
      const out = [];
      for (const ent of entities.values()) {
        if (!ent.alive) continue;
        let ok = true;
        for (let i = 0; i < componentNames.length; i++) {
          if (ent.components[componentNames[i]] === undefined) { ok = false; break; }
        }
        if (ok) out.push(ent);
      }
      return out;
    },
    registerSystem(name, fn, order = 100) {
      systems.push({ name: String(name), fn, order: Number(order) || 100 });
      systems.sort((a, b) => a.order - b.order);
    },
    stepSystems(dtSec, context = {}) {
      for (let i = 0; i < systems.length; i++) systems[i].fn(this, dtSec, context);
    },
    stats() {
      return { entityCount: entities.size, systemOrder: systems.map((s) => s.name) };
    },
  };
}

/**
 * Spatial hash grid broadphase partition with reusable scratch Set to reduce GC.
 */
export function createSpatialHashGrid(cellSize = 96) {
  const size = Math.max(16, Number(cellSize) || 96);
  const buckets = new Map();
  const seenScratch = new Set();
  // Offset by 2048 so negative coordinates hash without collisions inside 12-bit bands.
  const keyFor = (cx, cy) => ((cx + 2048) << 12) | ((cy + 2048) & 0xfff);

  return {
    cellSize: size,
    clear() {
      buckets.clear();
    },
    insert(entity, x, y, radius = 0) {
      const r = Math.max(0, Number(radius) || 0);
      const minX = Math.floor((x - r) / size);
      const maxX = Math.floor((x + r) / size);
      const minY = Math.floor((y - r) / size);
      const maxY = Math.floor((y + r) / size);
      for (let cy = minY; cy <= maxY; cy++) {
        for (let cx = minX; cx <= maxX; cx++) {
          const k = keyFor(cx, cy);
          let bucket = buckets.get(k);
          if (!bucket) {
            bucket = [];
            buckets.set(k, bucket);
          }
          bucket.push(entity);
        }
      }
    },
    queryAabb(x0, y0, x1, y1, out = []) {
      out.length = 0;
      seenScratch.clear();
      const minX = Math.floor(Math.min(x0, x1) / size);
      const maxX = Math.floor(Math.max(x0, x1) / size);
      const minY = Math.floor(Math.min(y0, y1) / size);
      const maxY = Math.floor(Math.max(y0, y1) / size);
      for (let cy = minY; cy <= maxY; cy++) {
        for (let cx = minX; cx <= maxX; cx++) {
          const bucket = buckets.get(keyFor(cx, cy));
          if (!bucket) continue;
          for (let i = 0; i < bucket.length; i++) {
            const item = bucket[i];
            if (!seenScratch.has(item)) {
              seenScratch.add(item);
              out.push(item);
            }
          }
        }
      }
      return out;
    },
    bucketCount() {
      return buckets.size;
    },
  };
}

/** Validate an ability composition against Anvil2D primitives. */
export function validateAbilityDefinition(def) {
  const errors = [];
  if (!def || typeof def !== 'object') return { ok: false, errors: ['Ability definition must be an object'] };
  if (!def.id || typeof def.id !== 'string') errors.push('Missing string ability id');
  const windupFrames = Number(def.castPointFrames ?? def.windupFrames ?? 0);
  const backswingFrames = Number(def.backswingFrames ?? def.recoveryFrames ?? 0);
  if (!Number.isFinite(windupFrames) || windupFrames < 0) errors.push('Invalid castPointFrames');
  if (!Number.isFinite(backswingFrames) || backswingFrames < 0) errors.push('Invalid backswingFrames');
  if (!Array.isArray(def.primitives) || def.primitives.length === 0) {
    errors.push('Ability must compose at least one primitive');
  } else {
    for (const p of def.primitives) {
      if (!ABILITY_PRIMITIVES.includes(p?.type)) errors.push(`Unknown ability primitive: ${String(p?.type)}`);
    }
  }
  return { ok: errors.length === 0, errors };
}

export function createAbilityCaster(entityId) {
  return {
    entityId,
    phase: 'idle',
    activeAbility: null,
    phaseFrame: 0,
    committed: false,
    interrupted: false,
  };
}

export function beginAbilityCast(caster, abilityDef) {
  const check = validateAbilityDefinition(abilityDef);
  if (!check.ok) return { ok: false, errors: check.errors };
  if (caster.phase === 'windup' || caster.phase === 'commit') return { ok: false, reason: 'CAST_IN_PROGRESS' };
  caster.activeAbility = abilityDef;
  caster.phase = 'windup';
  caster.phaseFrame = 0;
  caster.committed = false;
  caster.interrupted = false;
  return { ok: true, phase: caster.phase };
}

/**
 * Interrupt windup (if allowed) or cancel backswing cleanly.
 * Committed frames never cancel so telegraph and damage commit stay truthful.
 */
export function interruptAbilityCast(caster) {
  if (!caster || caster.phase === 'idle') return false;
  if (caster.phase === 'windup' && caster.activeAbility?.interruptible !== false) {
    caster.phase = 'idle';
    caster.activeAbility = null;
    caster.phaseFrame = 0;
    caster.interrupted = true;
    return true;
  }
  if (caster.phase === 'backswing') {
    caster.phase = 'idle';
    caster.activeAbility = null;
    caster.phaseFrame = 0;
    return true;
  }
  return false;
}

export function stepAbilityCaster(caster, callbacks = {}) {
  if (!caster || caster.phase === 'idle' || !caster.activeAbility) return { phase: 'idle', event: null };
  const ab = caster.activeAbility;
  const castPoint = Math.max(0, Math.round(Number(ab.castPointFrames ?? ab.windupFrames ?? 12)));
  const backswing = Math.max(0, Math.round(Number(ab.backswingFrames ?? ab.recoveryFrames ?? 10)));
  caster.phaseFrame++;

  if (caster.phase === 'windup') {
    if (caster.phaseFrame >= castPoint) {
      caster.phase = 'commit';
      caster.committed = true;
      caster.phaseFrame = 0;
      if (typeof callbacks.onCommit === 'function') callbacks.onCommit(ab);
      return { phase: 'commit', event: 'commit' };
    }
    return { phase: 'windup', event: 'telegraph' };
  }
  if (caster.phase === 'commit') {
    caster.phase = backswing > 0 ? 'backswing' : 'idle';
    caster.phaseFrame = 0;
    if (caster.phase === 'idle') caster.activeAbility = null;
    return { phase: caster.phase, event: 'released' };
  }
  if (caster.phase === 'backswing') {
    if (caster.phaseFrame >= backswing) {
      caster.phase = 'idle';
      caster.activeAbility = null;
      caster.phaseFrame = 0;
      return { phase: 'idle', event: 'finished' };
    }
    return { phase: 'backswing', event: null };
  }
  return { phase: caster.phase, event: null };
}

/** Deterministic FNV-1a 32-bit state hash for replay and LAN desync checks. */
export function hashStringFnv1a(text) {
  let h = 2166136261 >>> 0;
  const s = String(text || '');
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}
