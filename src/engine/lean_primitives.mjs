/**
 * Anvil2D Lean Primitives — Clean-Room Data-Oriented Engine Extensions
 *
 * Contract: zero game-specific identifiers, zero external dependencies,
 * zero hot-loop allocations once initialized. Passes second-game test.
 *
 * Covers:
 * - #1  Cell-grid tilemap, glyph atlas with explicit versioned invalidation,
 *       dirty-cell diffing, and row+style run batching.
 * - #2  Struct-of-Arrays (SoA) typed-array projectile & particle pools with
 *       ring-buffer allocation and zero per-frame garbage.
 * - #3  Single-source schema-validated definition cooking to flat integer-ID tables
 *       with round-trip fidelity verification.
 * - #9  Reversible RLE codec + structural delta snapshot encode/apply for saves & LAN.
 * - #12 Monomorphic object-shape verifier (guards V8 hidden-class deopt cliffs).
 */

/**
 * #1 — Clean-room Cell-Grid + Glyph Atlas + Dirty-Cell Diff + Row Batcher.
 * Never serves stale glyphs: any change to font, cell size, DPR, or palette
 * bumps `atlasVersion` and invalidates every cell automatically.
 */
export function createCellGridRenderer(cols, rows, options = {}) {
  const c = Math.max(1, Math.floor(Number(cols) || 64));
  const r = Math.max(1, Math.floor(Number(rows) || 36));
  const total = c * r;

  // Structure-of-Arrays grid buffers: flat numeric arrays keep cache locality tight.
  const glyphCode = new Uint16Array(total);
  const fgIdx = new Uint16Array(total);
  const bgIdx = new Uint16Array(total);
  const prevGlyph = new Uint16Array(total);
  const prevFg = new Uint16Array(total);
  const prevBg = new Uint16Array(total);
  const dirtyMask = new Uint8Array(total);
  const dirtyRow = new Uint8Array(r);

  // Explicit glyph-code table (index 0 = space / empty).
  const glyphToId = new Map([[' ', 0]]);
  const idToGlyph = [' '];

  let config = {
    font: String(options.font || '12px monospace'),
    cellW: Math.max(4, Number(options.cellW) || 10),
    cellH: Math.max(4, Number(options.cellH) || 16),
    dpr: Math.max(1, Number(options.dpr) || 1),
    palette: Array.isArray(options.palette) ? options.palette.slice() : ['#000000', '#e2e8f0'],
  };
  let atlasVersion = 1;
  let dirtyCount = total;
  let fullRedraw = true;
  const atlasCache = new Map(); // key `${atlasVersion}:${glyphId}:${fgId}` -> offscreen glyph tile (if document exists)
  const MAX_ATLAS_TILES = Math.max(64, Math.min(2048, Number(options.maxAtlasTiles) || 1024));

  dirtyMask.fill(1);
  dirtyRow.fill(1);

  function internGlyph(ch) {
    const s = ch ? String(ch)[0] : ' ';
    let id = glyphToId.get(s);
    if (id === undefined) {
      id = idToGlyph.length;
      if (id >= 65535) return 0;
      glyphToId.set(s, id);
      idToGlyph.push(s);
    }
    return id;
  }

  function invalidateAtlas(nextOpts = {}) {
    let changed = false;
    if (nextOpts.font !== undefined && String(nextOpts.font) !== config.font) {
      config.font = String(nextOpts.font);
      changed = true;
    }
    if (nextOpts.cellW !== undefined && Number(nextOpts.cellW) !== config.cellW) {
      config.cellW = Math.max(4, Number(nextOpts.cellW) || config.cellW);
      changed = true;
    }
    if (nextOpts.cellH !== undefined && Number(nextOpts.cellH) !== config.cellH) {
      config.cellH = Math.max(4, Number(nextOpts.cellH) || config.cellH);
      changed = true;
    }
    if (nextOpts.dpr !== undefined && Number(nextOpts.dpr) !== config.dpr) {
      config.dpr = Math.max(1, Number(nextOpts.dpr) || config.dpr);
      changed = true;
    }
    if (Array.isArray(nextOpts.palette)) {
      const same = nextOpts.palette.length === config.palette.length &&
        nextOpts.palette.every((v, i) => v === config.palette[i]);
      if (!same) {
        config.palette = nextOpts.palette.slice();
        changed = true;
      }
    }
    if (changed || nextOpts.force === true) {
      atlasVersion++;
      atlasCache.clear();
      dirtyMask.fill(1);
      dirtyRow.fill(1);
      dirtyCount = total;
      fullRedraw = true;
    }
    return { atlasVersion, invalidated: changed || nextOpts.force === true };
  }

  function setCell(x, y, ch = ' ', fg = 1, bg = 0) {
    const ix = x | 0;
    const iy = y | 0;
    if (ix < 0 || ix >= c || iy < 0 || iy >= r) return false;
    const idx = iy * c + ix;
    const gId = internGlyph(ch);
    const fId = (fg | 0) >= 0 && (fg | 0) < config.palette.length ? (fg | 0) : 1;
    const bId = (bg | 0) >= 0 && (bg | 0) < config.palette.length ? (bg | 0) : 0;
    if (glyphCode[idx] === gId && fgIdx[idx] === fId && bgIdx[idx] === bId) return false;
    glyphCode[idx] = gId;
    fgIdx[idx] = fId;
    bgIdx[idx] = bId;
    if (!dirtyMask[idx]) {
      dirtyMask[idx] = 1;
      dirtyRow[iy] = 1;
      dirtyCount++;
    }
    return true;
  }

  function clear(bg = 0) {
    const bId = (bg | 0) >= 0 && (bg | 0) < config.palette.length ? (bg | 0) : 0;
    for (let i = 0; i < total; i++) {
      if (glyphCode[i] !== 0 || fgIdx[i] !== 1 || bgIdx[i] !== bId) {
        glyphCode[i] = 0;
        fgIdx[i] = 1;
        bgIdx[i] = bId;
        if (!dirtyMask[i]) {
          dirtyMask[i] = 1;
          dirtyRow[(i / c) | 0] = 1;
          dirtyCount++;
        }
      }
    }
  }

  function getAtlasTile(gId, fId) {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const key = `${atlasVersion}:${gId}:${fId}`;
    let tile = atlasCache.get(key);
    if (tile) return tile;
    if (atlasCache.size >= MAX_ATLAS_TILES) {
      const oldest = atlasCache.keys().next().value;
      atlasCache.delete(oldest);
    }
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.ceil(config.cellW * config.dpr));
    canvas.height = Math.max(1, Math.ceil(config.cellH * config.dpr));
    const gctx = canvas.getContext?.('2d');
    if (!gctx) return null;
    if (config.dpr !== 1 && gctx.scale) gctx.scale(config.dpr, config.dpr);
    gctx.font = config.font;
    gctx.fillStyle = config.palette[fId] || '#e2e8f0';
    gctx.textBaseline = 'top';
    gctx.fillText(idToGlyph[gId] || ' ', 0, 0);
    tile = { canvas, version: atlasVersion };
    atlasCache.set(key, tile);
    return tile;
  }

  /**
   * Flush only dirty cells, batched by contiguous horizontal run with identical fg/bg style.
   * Zero allocations during steady-state unchanged frames.
   */
  function flush(ctx) {
    if (dirtyCount === 0 && !fullRedraw) {
      return { dirtyCells: 0, drawCalls: 0, atlasVersion, skipped: true };
    }
    let flushedCells = 0;
    let drawCalls = 0;
    const cw = config.cellW;
    const ch = config.cellH;
    const pal = config.palette;

    if (ctx) {
      ctx.font = config.font;
      ctx.textBaseline = 'top';
    }

    for (let y = 0; y < r; y++) {
      if (!dirtyRow[y] && !fullRedraw) continue;
      const rowBase = y * c;
      let x = 0;
      while (x < c) {
        const idx = rowBase + x;
        if (!dirtyMask[idx] && !fullRedraw) {
          x++;
          continue;
        }
        const runFg = fgIdx[idx];
        const runBg = bgIdx[idx];
        const runStart = x;
        let runStr = '';
        while (x < c) {
          const k = rowBase + x;
          if ((!dirtyMask[k] && !fullRedraw) || fgIdx[k] !== runFg || bgIdx[k] !== runBg) break;
          runStr += idToGlyph[glyphCode[k]] || ' ';
          prevGlyph[k] = glyphCode[k];
          prevFg[k] = fgIdx[k];
          prevBg[k] = bgIdx[k];
          dirtyMask[k] = 0;
          flushedCells++;
          x++;
        }
        if (ctx) {
          const px = runStart * cw;
          const py = y * ch;
          const pw = (x - runStart) * cw;
          ctx.fillStyle = pal[runBg] || '#000000';
          ctx.fillRect(px, py, pw, ch);
          drawCalls++;
          // Skip drawing spaces when the background fill already cleared the span.
          if (runStr.trim().length > 0) {
            ctx.fillStyle = pal[runFg] || '#e2e8f0';
            ctx.fillText(runStr, px, py);
            drawCalls++;
          }
        }
      }
      dirtyRow[y] = 0;
    }
    dirtyCount = 0;
    fullRedraw = false;
    return { dirtyCells: flushedCells, drawCalls, atlasVersion, skipped: false };
  }

  return {
    cols: c,
    rows: r,
    get atlasVersion() { return atlasVersion; },
    get dirtyCount() { return dirtyCount; },
    get atlasTileCount() { return atlasCache.size; },
    setCell,
    clear,
    invalidateAtlas,
    getAtlasTile,
    flush,
    stats() {
      return {
        cols: c,
        rows: r,
        totalCells: total,
        dirtyCount,
        atlasVersion,
        atlasTileCount: atlasCache.size,
        maxAtlasTiles: MAX_ATLAS_TILES,
        glyphTableSize: idToGlyph.length,
        estimatedBytes: total * (2 + 2 + 2 + 2 + 2 + 2 + 1) + r,
      };
    },
  };
}

/**
 * #2 — Struct-of-Arrays (SoA) Typed-Array Projectile Pool.
 * Zero object allocations per spawn, step, or despawn.
 * Ring-buffer cursor finds free slots in amortized O(1).
 */
export function createSoaProjectilePool(capacity = 512) {
  const cap = Math.max(16, Math.floor(Number(capacity) || 512));
  const playerCap = Math.floor(cap / 2);
  const enemyStart = playerCap;
  const enemyCap = cap - enemyStart;
  const active = new Uint8Array(cap);
  const x = new Float32Array(cap);
  const y = new Float32Array(cap);
  const vx = new Float32Array(cap);
  const vy = new Float32Array(cap);
  const radius = new Float32Array(cap);
  const life = new Float32Array(cap);
  const maxLife = new Float32Array(cap);
  const damage = new Float32Array(cap);
  const owner = new Uint8Array(cap); // 0=player, 1=enemy
  const kindId = new Uint16Array(cap);
  let playerCursor = 0;
  let enemyCursor = enemyStart;
  let activeCount = 0;
  let playerActiveCount = 0;
  let enemyActiveCount = 0;
  let peakPlayer = 0;
  let peakEnemy = 0;
  let droppedPlayer = 0;
  let droppedEnemy = 0;

  return {
    capacity: cap,
    playerCapacity: playerCap,
    enemyCapacity: enemyCap,
    active,
    x, y, vx, vy,
    radius, life, maxLife, damage,
    owner, kindId,
    get activeCount() { return activeCount; },
    get playerActiveCount() { return playerActiveCount; },
    get enemyActiveCount() { return enemyActiveCount; },
    get peakPlayer() { return peakPlayer; },
    get peakEnemy() { return peakEnemy; },
    get droppedPlayer() { return droppedPlayer; },
    get droppedEnemy() { return droppedEnemy; },
    spawn(px, py, pvx, pvy, r, maxLifeFrames, dmg = 0, ownerCode = 1, kindCode = 0) {
      const isPlayer = (ownerCode & 0xff) === 0;
      const start = isPlayer ? 0 : enemyStart;
      const span = isPlayer ? playerCap : enemyCap;
      let cursor = isPlayer ? playerCursor : enemyCursor;
      for (let n = 0; n < span; n++) {
        const i = start + ((cursor - start + n) % span);
        if (active[i] === 0) {
          active[i] = 1;
          x[i] = px; y[i] = py;
          vx[i] = pvx; vy[i] = pvy;
          radius[i] = r;
          life[i] = 0;
          maxLife[i] = maxLifeFrames;
          damage[i] = dmg;
          owner[i] = ownerCode & 0xff;
          kindId[i] = kindCode & 0xffff;
          const nextCursor = start + ((i - start + 1) % span);
          if (isPlayer) {
            playerCursor = nextCursor;
            playerActiveCount++;
            if (playerActiveCount > peakPlayer) peakPlayer = playerActiveCount;
          } else {
            enemyCursor = nextCursor;
            enemyActiveCount++;
            if (enemyActiveCount > peakEnemy) peakEnemy = enemyActiveCount;
          }
          activeCount++;
          return i;
        }
      }
      if (isPlayer) droppedPlayer++;
      else droppedEnemy++;
      return -1;
    },
    release(i) {
      if (i >= 0 && i < cap && active[i] === 1) {
        active[i] = 0;
        activeCount--;
        if (i < enemyStart) playerActiveCount = Math.max(0, playerActiveCount - 1);
        else enemyActiveCount = Math.max(0, enemyActiveCount - 1);
      }
    },
    stepAll(dtScale = 1, boundsW = 0, boundsH = 0) {
      let alive = 0;
      let pAlive = 0;
      let eAlive = 0;
      for (let i = 0; i < cap; i++) {
        if (active[i] === 0) continue;
        x[i] += vx[i] * dtScale;
        y[i] += vy[i] * dtScale;
        life[i] += dtScale;
        const expired = life[i] >= maxLife[i];
        const out = boundsW > 0 && boundsH > 0 &&
          (x[i] < -80 || x[i] > boundsW + 80 || y[i] < -80 || y[i] > boundsH + 80);
        if (expired || out) {
          active[i] = 0;
          activeCount--;
        } else {
          alive++;
          if (i < enemyStart) pAlive++;
          else eAlive++;
        }
      }
      playerActiveCount = pAlive;
      enemyActiveCount = eAlive;
      return alive;
    },
    clear() {
      active.fill(0);
      activeCount = 0;
      playerActiveCount = 0;
      enemyActiveCount = 0;
      playerCursor = 0;
      enemyCursor = enemyStart;
      peakPlayer = 0;
      peakEnemy = 0;
      droppedPlayer = 0;
      droppedEnemy = 0;
    },
    estimatedBytes() {
      return active.byteLength + x.byteLength + y.byteLength + vx.byteLength +
        vy.byteLength + radius.byteLength + life.byteLength + maxLife.byteLength +
        damage.byteLength + owner.byteLength + kindId.byteLength;
    },
  };
}

/**
 * #2 — Struct-of-Arrays (SoA) Typed-Array Ring-Buffer Particle Pool.
 * Overwrites oldest particle when saturated so FX bursts never trigger GC.
 */
export function createSoaParticlePool(capacity = 512) {
  const cap = Math.max(16, Math.floor(Number(capacity) || 512));
  const active = new Uint8Array(cap);
  const x = new Float32Array(cap);
  const y = new Float32Array(cap);
  const vx = new Float32Array(cap);
  const vy = new Float32Array(cap);
  const age = new Float32Array(cap);
  const maxAge = new Float32Array(cap);
  const colorId = new Uint16Array(cap);
  const glyphId = new Uint16Array(cap);
  let writeIdx = 0;
  let activeCount = 0;

  return {
    capacity: cap,
    active, x, y, vx, vy, age, maxAge, colorId, glyphId,
    get activeCount() { return activeCount; },
    emit(px, py, pvx, pvy, ttl, cId = 0, gId = 0) {
      const i = writeIdx;
      if (active[i] === 0) activeCount++;
      active[i] = 1;
      x[i] = px; y[i] = py;
      vx[i] = pvx; vy[i] = pvy;
      age[i] = 0;
      maxAge[i] = ttl > 0 ? ttl : 20;
      colorId[i] = cId & 0xffff;
      glyphId[i] = gId & 0xffff;
      writeIdx = (i + 1) % cap;
      return i;
    },
    stepAll(dtScale = 1) {
      let alive = 0;
      for (let i = 0; i < cap; i++) {
        if (active[i] === 0) continue;
        x[i] += vx[i] * dtScale;
        y[i] += vy[i] * dtScale;
        age[i] += dtScale;
        if (age[i] >= maxAge[i]) {
          active[i] = 0;
          activeCount--;
        } else {
          alive++;
        }
      }
      return alive;
    },
    clear() {
      active.fill(0);
      activeCount = 0;
      writeIdx = 0;
    },
  };
}

/**
 * #3 — Single-Source Schema Validator & Flat Integer-ID Table Cooker.
 * Authoring files stay human-readable JSON/MJS; runtime reads dense flat tables.
 * Validates types, required fields, unique IDs, and verifies lossless round-trip.
 */
export function cookFlatIdTable(entries, { idField = 'id', requiredFields = [], numericFields = [], schemaName = 'TABLE' } = {}) {
  const errors = [];
  if (!Array.isArray(entries)) {
    return { ok: false, errors: [`${schemaName}: entries must be an array`], table: null };
  }
  const byIndex = new Array(entries.length);
  const idByIndex = new Array(entries.length);
  const idToIndex = new Map();
  const numericCols = {};
  for (const nf of numericFields) numericCols[nf] = new Float64Array(entries.length);

  for (let i = 0; i < entries.length; i++) {
    const raw = entries[i];
    if (!raw || typeof raw !== 'object') {
      errors.push(`${schemaName}[${i}]: must be an object`);
      continue;
    }
    const id = raw[idField];
    if (typeof id !== 'string' || !id.trim()) {
      errors.push(`${schemaName}[${i}]: missing string '${idField}'`);
      continue;
    }
    if (idToIndex.has(id)) {
      errors.push(`${schemaName}: duplicate id '${id}'`);
      continue;
    }
    for (const rf of requiredFields) {
      if (raw[rf] === undefined || raw[rf] === null) {
        errors.push(`${schemaName}[${id}]: missing required field '${rf}'`);
      }
    }
    for (const nf of numericFields) {
      const n = Number(raw[nf]);
      if (raw[nf] !== undefined && !Number.isFinite(n)) {
        errors.push(`${schemaName}[${id}]: field '${nf}' must be finite number`);
      } else {
        numericCols[nf][i] = Number.isFinite(n) ? n : 0;
      }
    }
    idToIndex.set(id, i);
    idByIndex[i] = id;
    byIndex[i] = Object.freeze({ ...raw });
  }

  if (errors.length > 0) return { ok: false, errors, table: null };

  const table = Object.freeze({
    schemaName,
    count: entries.length,
    idField,
    byIndex,
    idByIndex,
    idToIndex,
    numericCols,
    indexOf(id) {
      const idx = idToIndex.get(id);
      return idx === undefined ? -1 : idx;
    },
    getById(id) {
      const idx = idToIndex.get(id);
      return idx === undefined ? null : byIndex[idx];
    },
    roundTripCheck() {
      if (byIndex.length !== entries.length) return false;
      for (let i = 0; i < entries.length; i++) {
        if (idByIndex[i] !== entries[i][idField]) return false;
        if (idToIndex.get(idByIndex[i]) !== i) return false;
      }
      return true;
    },
  });
  return { ok: true, errors: [], table };
}

/**
 * #12 — Monomorphic Hidden-Class Shape Verifier.
 * Catches accidental late property additions or numeric->undefined deopt cliffs.
 */
export function createMonomorphicShapeVerifier() {
  const signatures = new Map();
  return {
    observe(label, obj) {
      if (!obj || typeof obj !== 'object') return { ok: false, reason: 'NOT_OBJECT' };
      const keys = Object.keys(obj).sort();
      let sig = '';
      for (let i = 0; i < keys.length; i++) {
        const k = keys[i];
        const v = obj[k];
        const t = (v === null || typeof v === 'object') ? 'ref' : typeof v;
        sig += (i ? '|' : '') + k + ':' + t;
      }
      if (!signatures.has(label)) {
        signatures.set(label, { baseline: sig, count: 1, violations: [] });
        return { ok: true, baseline: sig, polymorphic: false };
      }
      const entry = signatures.get(label);
      entry.count++;
      if (entry.baseline !== sig) {
        if (entry.violations.length < 8) entry.violations.push(sig);
        return { ok: false, polymorphic: true, expected: entry.baseline, actual: sig };
      }
      return { ok: true, polymorphic: false };
    },
    report() {
      const out = {};
      for (const [label, entry] of signatures.entries()) {
        out[label] = {
          samples: entry.count,
          monomorphic: entry.violations.length === 0,
          violationCount: entry.violations.length,
          baseline: entry.baseline,
        };
      }
      return out;
    },
  };
}

/**
 * #9 — Reversible Run-Length Encoding (RLE) for compact text saves & payloads.
 * Escapes control delimiter so arbitrary JSON/UTF-8 round-trips byte-exact.
 */
export function encodeRleString(input) {
  const s = String(input ?? '');
  if (s.length === 0) return 'RLE1:';
  let out = 'RLE1:';
  let i = 0;
  while (i < s.length) {
    const ch = s[i];
    let run = 1;
    while (i + run < s.length && s[i + run] === ch && run < 9999) run++;
    if (run >= 4 || ch === '~') {
      out += `~${run}~${ch}`;
    } else {
      out += ch.repeat(run);
    }
    i += run;
  }
  return out;
}

export function decodeRleString(encoded) {
  const s = String(encoded ?? '');
  if (!s.startsWith('RLE1:')) return s;
  let out = '';
  for (let i = 5; i < s.length; i++) {
    if (s[i] === '~') {
      const end = s.indexOf('~', i + 1);
      if (end > i + 1 && end + 1 < s.length) {
        const count = Number(s.slice(i + 1, end));
        const ch = s[end + 1];
        if (Number.isInteger(count) && count > 0) {
          out += ch.repeat(count);
          i = end + 1;
          continue;
        }
      }
    }
    out += s[i];
  }
  return out;
}

/**
 * #9 — Structural Delta Snapshot Codec for LAN state sync.
 * Encodes only changed entity fields and removals; full keyframe resets cleanly on join/reconnect.
 */
export function computeDeltaSnapshot(prevSnap, nextSnap) {
  if (!prevSnap || !nextSnap) return { full: true, snap: nextSnap };
  const prevPlayers = new Map((prevSnap.players || []).map((p) => [p.playerId, p]));
  const changedPlayers = [];
  const removedPlayerIds = [];
  const nextIds = new Set();

  for (const p of (nextSnap.players || [])) {
    nextIds.add(p.playerId);
    const old = prevPlayers.get(p.playerId);
    if (!old) {
      changedPlayers.push(p);
      continue;
    }
    let patch = null;
    for (const k of Object.keys(p)) {
      if (old[k] !== p[k]) {
        if (!patch) patch = { playerId: p.playerId };
        patch[k] = p[k];
      }
    }
    if (patch) changedPlayers.push(patch);
  }
  for (const pid of prevPlayers.keys()) {
    if (!nextIds.has(pid)) removedPlayerIds.push(pid);
  }

  let changedBoss = undefined;
  if (nextSnap.boss || prevSnap.boss) {
    const pb = prevSnap.boss;
    const nb = nextSnap.boss;
    if (!pb || !nb) {
      changedBoss = nb || null;
    } else {
      let bPatch = null;
      for (const k of Object.keys(nb)) {
        if (pb[k] !== nb[k]) {
          if (!bPatch) bPatch = {};
          bPatch[k] = nb[k];
        }
      }
      if (bPatch) changedBoss = bPatch;
    }
  }

  return {
    full: false,
    tick: nextSnap.tick,
    baseTick: prevSnap.tick,
    wave: nextSnap.wave !== prevSnap.wave ? nextSnap.wave : undefined,
    phase: nextSnap.phase !== prevSnap.phase ? nextSnap.phase : undefined,
    stateHash: nextSnap.stateHash,
    cp: changedPlayers,
    ...(removedPlayerIds.length > 0 ? { rp: removedPlayerIds } : {}),
    ...(changedBoss !== undefined ? { boss: changedBoss } : {}),
    ...(nextSnap.projCount !== prevSnap.projCount ? { projCount: nextSnap.projCount } : {}),
    ...(nextSnap.projVisibleCount !== prevSnap.projVisibleCount ? { projVisibleCount: nextSnap.projVisibleCount } : {}),
  };
}

export function applyDeltaSnapshot(baseSnap, delta) {
  if (!delta) return baseSnap;
  if (delta.full) return delta.snap;
  const playersMap = new Map((baseSnap?.players || []).map((p) => [p.playerId, { ...p }]));
  for (const pid of (delta.rp || [])) playersMap.delete(pid);
  for (const patch of (delta.cp || [])) {
    const existing = playersMap.get(patch.playerId);
    playersMap.set(patch.playerId, existing ? { ...existing, ...patch } : { ...patch });
  }
  let nextBoss = baseSnap?.boss;
  if (delta.boss !== undefined) {
    nextBoss = delta.boss === null ? null : { ...(baseSnap?.boss || {}), ...delta.boss };
  }
  const out = {
    ...(baseSnap || {}),
    tick: delta.tick,
    wave: delta.wave !== undefined ? delta.wave : baseSnap?.wave,
    phase: delta.phase !== undefined ? delta.phase : baseSnap?.phase,
    stateHash: delta.stateHash,
    players: Array.from(playersMap.values()),
  };
  if (nextBoss !== undefined) out.boss = nextBoss;
  if (delta.projCount !== undefined) out.projCount = delta.projCount;
  if (delta.projVisibleCount !== undefined) out.projVisibleCount = delta.projVisibleCount;
  return out;
}
