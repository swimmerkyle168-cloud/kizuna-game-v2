/**
 * KIZUNA Unified 38° Orthographic Projection Math (Single Source of Truth)
 * Pure ES module — Node + Browser compatible, zero external dependencies.
 *
 * Right-handed 3D Baker Space (+Y up, +Z toward viewer):
 *   Camera pitched down by BAKE_PITCH_DEG = 38° around +X.
 * 2D Arena Simulation Space:
 *   (wx, wy) = flat ground-floor coordinates (GROUND_ANCHOR, wz = 0).
 *   wz       = vertical elevation above the floor (>= 0).
 *
 * Exact Orthographic Identity:
 *   sx = wx
 *   sy = wy * sin(38°) - wz * cos(38°)
 *      = wy * FLOOR_SQUASH - wz * HEIGHT_SCALE
 *   screenToFloor(worldToScreen(wx, wy, 0)) === (wx, wy)
 */

export const BAKE_PITCH_DEG = 38;
export const PITCH_RAD = (BAKE_PITCH_DEG * Math.PI) / 180; // 0.6632251158 rad
export const FLOOR_SQUASH = Math.sin(PITCH_RAD);           // 0.6156614753
export const HEIGHT_SCALE = Math.cos(PITCH_RAD);           // 0.7880107536

export function worldToScreen(wx, wy, wz = 0) {
  return {
    sx: wx,
    sy: wy * FLOOR_SQUASH - wz * HEIGHT_SCALE,
  };
}

export function worldYToScreenY(wy, wz = 0) {
  return wy * FLOOR_SQUASH - wz * HEIGHT_SCALE;
}

export function screenToFloor(mx, my, camX = 0, camY = 0) {
  return {
    wx: mx + camX,
    wy: (my + camY) / FLOOR_SQUASH,
  };
}

/**
 * Applies exact 38° floor projection transform to a Canvas 2D context.
 * ALWAYS scales Y by FLOOR_SQUASH *before* rotating by worldAngle so rotated
 * ellipses/capsules/arcs remain mathematically concentric with flat floor hitboxes.
 */
export function projectTelegraphTransform(ctx, wx, wy, worldAngle = 0) {
  ctx.translate(wx, wy * FLOOR_SQUASH);
  if (typeof ctx.scale === 'function') ctx.scale(1, FLOOR_SQUASH);
  if (worldAngle && typeof ctx.rotate === 'function') ctx.rotate(worldAngle);
}

/**
 * Applies an X-axis pitch rotation of 38° to a 3D point (+Y up, +Z toward viewer).
 */
export function pitchPoint38(x, y, z) {
  return {
    x,
    y: y * HEIGHT_SCALE - z * FLOOR_SQUASH,
    z: y * FLOOR_SQUASH + z * HEIGHT_SCALE,
  };
}

/**
 * Single Global Scale Authority across 2D KPACK, 3D Three.js, GLB, Forges,
 * Sandbox, Shadows, Sockets, and Collision anchored to Happi (`hero_humanoid = 1.00`).
 *
 *   FINAL_SCALE = CANONICAL_BASE_SCALE * ENTITY_MULTIPLIER
 */
export const CANONICAL_BASE_SCALE_2D = 0.52;
export const CANONICAL_BASE_SCALE_3D = 1.78;

/**
 * P0 Frost-Anchored Visible-Body Boss Scale Authority (Reconciled to Production 2.6 x 4.05 Cells).
 * Measured directly from non-transparent ASCII body rows in models/pack/boss_*.kpack.json
 * at production rasterization metrics (cellW = 2.6 px, cellH = 4.05 px):
 *   Frost visible body = 78 cols x 34 rows -> rawBodyH = 137.7 px.
 *   BASE_BOSS_SCALE    = 139 / 137.7 = 1.0094 -> Frost rendered height = 139 px (1.00x).
 *   FINAL_BOSS_SCALE   = BASE_BOSS_SCALE * BOSS_SCALE_MULTIPLIERS[bossId]
 */
export const FROST_VISIBLE_BODY_BENCHMARK = Object.freeze({
  bossId: 'frost',
  packFile: 'models/pack/boss_frost.kpack.json',
  visCols: 78,
  visRows: 34,
  cellW: 2.6,
  cellH: 4.05,
  rawBodyW: 202.8,
  rawBodyH: 137.7,
  baseBossScale2d: Number((139 / (34 * 4.05)).toFixed(4)),
  renderedBodyH: 139,
});

export const BASE_BOSS_SCALE = FROST_VISIBLE_BODY_BENCHMARK.baseBossScale2d; // 1.0094

/**
 * Measured 2-decimal per-boss multipliers anchored to Frost (1.00 = 139 px visible body).
 * Eliminates raw sprite bounding-box inflation (43-61 visible rows vs Frost's 34 rows)
 * and removes all legacy meta.scale double-scaling across all 30 bosses.
 */
export const BOSS_SCALE_MULTIPLIERS = Object.freeze({
  frost: 1.00,
  moonhowl: 1.13,
  pip: 0.80,
  pop: 0.80,
  sugarplum: 0.84,
  isoka: 0.60,
  indie: 0.63,
  sora: 0.66,
  ronin: 0.68,
  bananqueen: 0.68,
  vespa: 0.79,
  conductor: 0.70,
  librarian: 0.69,
  starweaver: 0.70,
  timeoracle: 0.73,
  wobble: 0.89,
  brinebeard: 0.72,
  honeybear: 1.10,
  thorndjinn: 0.88,
  lina_reverse: 0.96,
  dreadnot: 0.75,
  porkking: 0.74,
  gargantua: 0.84,
  leviathan: 0.92,
  gatekeeper: 0.80,
  storm: 0.83,
  hollowwarden: 0.99,
  forge_crimson_hornet: 1.08,
  forge_broodmother_widow: 0.74,
  forge_scarab_juggernaut: 0.80,
});

const _BOSS_VIS_ROWS_30 = Object.freeze({
  frost: 34,
  moonhowl: 29,
  pip: 44,
  pop: 43,
  sugarplum: 43,
  isoka: 61,
  indie: 58,
  sora: 56,
  ronin: 55,
  bananqueen: 55,
  vespa: 48,
  conductor: 55,
  librarian: 56,
  starweaver: 58,
  timeoracle: 54,
  wobble: 45,
  brinebeard: 56,
  honeybear: 37,
  thorndjinn: 47,
  lina_reverse: 44,
  dreadnot: 56,
  porkking: 59,
  gargantua: 52,
  leviathan: 48,
  gatekeeper: 54,
  storm: 53,
  hollowwarden: 48,
  forge_crimson_hornet: 31,
  forge_broodmother_widow: 53,
  forge_scarab_juggernaut: 52,
});

export const BOSS_VISIBLE_BODY_METRICS = Object.freeze(
  Object.fromEntries(
    Object.entries(BOSS_SCALE_MULTIPLIERS).map(([bossId, bossMult]) => {
      const visRows = _BOSS_VIS_ROWS_30[bossId] || 34;
      const rawBodyH = visRows * FROST_VISIBLE_BODY_BENCHMARK.cellH;
      const finalScale2d = Number((BASE_BOSS_SCALE * bossMult).toFixed(4));
      const renderedHeightPx = Math.round(rawBodyH * finalScale2d);
      const ratioVsFrost = Number((renderedHeightPx / FROST_VISIBLE_BODY_BENCHMARK.renderedBodyH).toFixed(2));
      return [
        bossId,
        Object.freeze({
          bossId,
          visRows,
          rawBodyH,
          bossMultiplier: bossMult,
          finalScale2d,
          renderedHeightPx,
          ratioVsFrost,
        }),
      ];
    })
  )
);

const _BOSS_BASE_MULT_2D = BASE_BOSS_SCALE / CANONICAL_BASE_SCALE_2D;

const _BOSS_ENTITY_MULTIPLIERS_2D = Object.fromEntries(
  Object.entries(BOSS_SCALE_MULTIPLIERS).map(([bossId, bossMult]) => [
    `boss_${bossId}`,
    Number((_BOSS_BASE_MULT_2D * bossMult).toFixed(2)),
  ])
);

export const ENTITY_SCALE_MULTIPLIERS = Object.freeze({
  hero_humanoid: 1.00,
  hero_werewolf: 1.12,
  npc: 0.96,
  mob_swarmer: 0.63,
  mob_standard: 0.76,
  mob_brute: 0.93,
  boss_standard: 1.31,
  boss_heavy: 1.38,
  boss_guardian: 1.48,
  ..._BOSS_ENTITY_MULTIPLIERS_2D,
});

const _BOSS_ID_ALIASES = Object.freeze({
  lina: 'lina_reverse',
  linareverse: 'lina_reverse',
  kingwobble: 'wobble',
  king_wobble: 'wobble',
  honey_bear: 'honeybear',
  captain_brinebeard: 'brinebeard',
  captainbrinebeard: 'brinebeard',
  thorn_djinn: 'thorndjinn',
  hollow_warden: 'hollowwarden',
  banana_queen: 'bananqueen',
  bananaqueen: 'bananqueen',
  pork_king: 'porkking',
  time_oracle: 'timeoracle',
  star_weaver: 'starweaver',
  sugar_plum: 'sugarplum',
  crimson_hornet: 'forge_crimson_hornet',
  broodmother_widow: 'forge_broodmother_widow',
  scarab_juggernaut: 'forge_scarab_juggernaut',
});

export function normalizeCanonicalBossId(subId = '') {
  const raw = String(subId || '').trim().toLowerCase().replace(/^boss_/, '');
  if (!raw) return '';
  if (Object.prototype.hasOwnProperty.call(BOSS_SCALE_MULTIPLIERS, raw)) return raw;
  if (Object.prototype.hasOwnProperty.call(_BOSS_ID_ALIASES, raw)) return _BOSS_ID_ALIASES[raw];
  const compact = raw.replace(/[\s-]+/g, '_');
  if (Object.prototype.hasOwnProperty.call(BOSS_SCALE_MULTIPLIERS, compact)) return compact;
  if (Object.prototype.hasOwnProperty.call(_BOSS_ID_ALIASES, compact)) return _BOSS_ID_ALIASES[compact];
  return raw;
}

const _HEAVY_BOSS_RE = /honeybear|wobble|pork|golem|crystalwarden|crusher|colossus|gargantua|leviathan|dreadnot/i;
const _GUARDIAN_BOSS_RE = /hollowwarden|dacer|storm|sovereign|gatekeeper|monarch/i;

export function resolveEntityScaleProfileKey(entityKind = 'hero', subId = '', domain = '2d') {
  const kind = String(entityKind || 'hero').toLowerCase();
  const sub = String(subId || '').toLowerCase();
  if (kind === 'hero' || kind === 'player' || kind === 'hero_humanoid' || kind === 'hero_werewolf') {
    if (kind === 'hero_werewolf' || /werewolf|beast|wolf/.test(sub)) return 'hero_werewolf';
    return 'hero_humanoid';
  }
  if (kind === 'npc') return 'npc';
  if (kind === 'mob' || kind === 'enemy' || kind.startsWith('mob_')) {
    if (kind === 'mob_swarmer' || sub === 'swarmer' || /orb|wisp|bee|insect|swarmer|flying|fairy|saturn|mirror|scarab/.test(sub)) return 'mob_swarmer';
    if (kind === 'mob_brute' || sub === 'brute' || /heavy|tank|mech|pig_elite|brute|golem|ogre|juggernaut/.test(sub)) return 'mob_brute';
    return 'mob_standard';
  }
  if (kind === 'boss' || kind.startsWith('boss_')) {
    if (domain === '3d') {
      if (kind === 'boss_guardian' || kind === 'boss_hollowwarden' || _GUARDIAN_BOSS_RE.test(sub)) return 'boss_guardian';
      if (kind === 'boss_heavy' || _HEAVY_BOSS_RE.test(sub)) return 'boss_heavy';
      return 'boss_standard';
    }
    const candidate = kind.startsWith('boss_') && kind !== 'boss_standard' && kind !== 'boss_heavy' && kind !== 'boss_guardian'
      ? kind.slice(5)
      : sub;
    const normBoss = normalizeCanonicalBossId(candidate);
    const exactKey = normBoss ? `boss_${normBoss}` : '';
    if (exactKey && Object.prototype.hasOwnProperty.call(ENTITY_SCALE_MULTIPLIERS, exactKey)) {
      return exactKey;
    }
    if (kind === 'boss_guardian' || _GUARDIAN_BOSS_RE.test(sub)) return 'boss_guardian';
    if (kind === 'boss_heavy' || _HEAVY_BOSS_RE.test(sub)) return 'boss_heavy';
    return 'boss_standard';
  }
  if (Object.prototype.hasOwnProperty.call(ENTITY_SCALE_MULTIPLIERS, kind)) {
    return kind;
  }
  return 'hero_humanoid';
}

export function resolveCanonicalEntityScale(entityKind = 'hero', subId = '', domain = '2d', opts = {}) {
  const dom = String(domain || '2d').toLowerCase() === '3d' ? '3d' : '2d';
  const profileKey = resolveEntityScaleProfileKey(entityKind, subId, dom);
  const canonicalBaseScale = dom === '3d' ? CANONICAL_BASE_SCALE_3D : CANONICAL_BASE_SCALE_2D;
  const entityMultiplier = ENTITY_SCALE_MULTIPLIERS[profileKey] ?? 1.00;
  const rawInstance = Number(opts?.instanceScale);
  const instanceScale = Number.isFinite(rawInstance) && rawInstance > 0
    ? Math.max(0.50, Math.min(2.25, rawInstance))
    : 1.00;
  const finalScale = Number((canonicalBaseScale * entityMultiplier * instanceScale).toFixed(4));
  return {
    domain: dom,
    profileKey,
    canonicalBaseScale,
    entityMultiplier,
    instanceScale,
    finalScale,
    finalScale2d: Number((CANONICAL_BASE_SCALE_2D * entityMultiplier * instanceScale).toFixed(4)),
    finalScale3d: Number((CANONICAL_BASE_SCALE_3D * entityMultiplier * instanceScale).toFixed(4)),
  };
}

/**
 * Direct Frost-anchored boss scale resolver:
 *   FINAL_BOSS_SCALE = BASE_BOSS_SCALE * BOSS_SCALE_MULTIPLIERS[bossId] (* optional temp buff scale).
 */
export function resolveCanonicalBossScale(bossId = 'frost', domain = '2d', opts = {}) {
  const normBoss = normalizeCanonicalBossId(bossId) || 'frost';
  const dom = String(domain || '2d').toLowerCase() === '3d' ? '3d' : '2d';
  const bossMultiplier = BOSS_SCALE_MULTIPLIERS[normBoss] ?? 1.00;
  const metrics = BOSS_VISIBLE_BODY_METRICS[normBoss] || BOSS_VISIBLE_BODY_METRICS.frost;
  const rawBuff = Number(opts?.buffScaleMult ?? opts?.instanceScale);
  const buffScaleMult = Number.isFinite(rawBuff) && rawBuff > 0
    ? Math.max(0.50, Math.min(2.25, rawBuff))
    : 1.00;
  const entityResolved = resolveCanonicalEntityScale('boss', normBoss, dom, { instanceScale: buffScaleMult });
  const finalScale2d = Number((BASE_BOSS_SCALE * bossMultiplier * buffScaleMult).toFixed(4));
  const finalScale = dom === '3d' ? entityResolved.finalScale : finalScale2d;
  const renderedHeightPx = Math.round(metrics.rawBodyH * finalScale2d);
  const ratioVsFrost = Number((renderedHeightPx / FROST_VISIBLE_BODY_BENCHMARK.renderedBodyH).toFixed(2));
  return {
    bossId: normBoss,
    domain: dom,
    profileKey: entityResolved.profileKey,
    baseBossScale: BASE_BOSS_SCALE,
    bossMultiplier,
    buffScaleMult,
    finalScale,
    finalScale2d,
    finalScale3d: entityResolved.finalScale3d,
    renderedHeightPx,
    ratioVsFrost,
    metrics,
  };
}

export const WORLD_3D_SCALE_CONTRACT = Object.freeze({
  anchor: 'happi_humanoid',
  bossAnchor: 'frost_visible_body',
  worldScalePxToUnits: 0.02,
  canonicalBaseScale2d: CANONICAL_BASE_SCALE_2D,
  canonicalBaseScale3d: CANONICAL_BASE_SCALE_3D,
  baseBossScale: BASE_BOSS_SCALE,
  frostBenchmark: FROST_VISIBLE_BODY_BENCHMARK,
  bossScaleMultipliers: BOSS_SCALE_MULTIPLIERS,
  hero: Number((CANONICAL_BASE_SCALE_3D * ENTITY_SCALE_MULTIPLIERS.hero_humanoid).toFixed(2)),
  npc: Number((CANONICAL_BASE_SCALE_3D * ENTITY_SCALE_MULTIPLIERS.npc).toFixed(2)),
  swarmer: Number((CANONICAL_BASE_SCALE_3D * ENTITY_SCALE_MULTIPLIERS.mob_swarmer).toFixed(2)),
  mob_standard: Number((CANONICAL_BASE_SCALE_3D * ENTITY_SCALE_MULTIPLIERS.mob_standard).toFixed(2)),
  mob_brute: Number((CANONICAL_BASE_SCALE_3D * ENTITY_SCALE_MULTIPLIERS.mob_brute).toFixed(2)),
  boss_standard: Number((CANONICAL_BASE_SCALE_3D * ENTITY_SCALE_MULTIPLIERS.boss_standard).toFixed(2)),
  boss_heavy: Number((CANONICAL_BASE_SCALE_3D * ENTITY_SCALE_MULTIPLIERS.boss_heavy).toFixed(2)),
  boss_guardian: Number((CANONICAL_BASE_SCALE_3D * ENTITY_SCALE_MULTIPLIERS.boss_guardian).toFixed(2)),
  arenaPillarScale: 0.86,
  startScreenHeroHeightRatio: 136,
});

export function resolveUnified3dEntityScale(entityKind = 'hero', subId = '', overrideScale = null) {
  const kind = String(entityKind || 'hero').toLowerCase();
  const ov = Number(overrideScale);

  if (kind === 'pillar' || kind === 'obstacle') {
    const r = Number.isFinite(ov) && ov > 0 ? ov : 26;
    const raw = (r / 26) * WORLD_3D_SCALE_CONTRACT.arenaPillarScale;
    return Number(Math.max(0.58, Math.min(1.85, raw)).toFixed(3));
  }

  const resolved = resolveCanonicalEntityScale(kind, subId, '3d');
  const base = resolved.finalScale;
  if (kind === 'hero' || kind === 'player') {
    return Number.isFinite(ov) && ov > 0 ? Math.max(1.35, Math.min(2.30, ov)) : base;
  }
  if (kind === 'npc') {
    return Number.isFinite(ov) && ov > 0 ? Math.max(1.35, Math.min(2.15, ov)) : base;
  }
  if (kind === 'boss') {
    if (Number.isFinite(ov) && ov > 0) {
      return Number(Math.max(1.95, Math.min(2.95, ov >= 1.8 ? ov : base * ov)).toFixed(3));
    }
    return Number(base.toFixed(3));
  }
  if (kind === 'mob' || kind === 'enemy') {
    const mult = Number.isFinite(ov) && ov > 0 ? Math.max(0.80, Math.min(1.28, ov)) : 1.0;
    return Number((base * mult).toFixed(3));
  }
  return base;
}

export const HERO_TARGET_FROST_RATIO = 0.72;
export const HERO_WEREWOLF_FROST_RATIO = 0.80;
export const MOB_TARGET_FROST_RATIOS = Object.freeze({
  swarmer: 0.49,
  standard: 0.70,
  brute: 0.88,
});

/**
 * Exact measured visible body rows from models/pack/core_mobs.kpack.json (at cellH = 4.05 px).
 * Eliminates raw bounding-box variance across mobs (44–61 rows) so swarmers, standard mobs,
 * and heavy brutes maintain crisp Frost-anchored hierarchy in combat and Unified Forge.
 */
export const MOB_VISIBLE_BODY_ROWS = Object.freeze({
  mob_shambler: 49,
  mob_sprinter: 58,
  mob_tank: 60,
  mob_mech: 59,
  mob_ghost: 49,
  mob_pig: 55,
  mob_pig_elite: 61,
  mob_mr_saturn: 46,
  mob_gold_mob: 55,
  mob_scarab: 55,
  mob_bee: 45,
  mob_wisp: 44,
  mob_snake: 53,
  mob_nutcracker: 46,
  mob_mirror: 49,
});

export function resolveNormalizedMobScale(mobIdOrArchetype = 'mob_shambler', archetype = '', cellH = FROST_VISIBLE_BODY_BENCHMARK.cellH) {
  const normId = String(mobIdOrArchetype || '').toLowerCase();
  const key = normId.startsWith('mob_') ? normId : `mob_${normId}`;
  const visRows = MOB_VISIBLE_BODY_ROWS[key] || 52;
  const tierKey = resolveEntityScaleProfileKey('mob', `${normId} ${archetype}`, '2d');
  const ratio = tierKey === 'mob_swarmer'
    ? MOB_TARGET_FROST_RATIOS.swarmer
    : (tierKey === 'mob_brute' ? MOB_TARGET_FROST_RATIOS.brute : MOB_TARGET_FROST_RATIOS.standard);
  return computeNormalizedRenderScale({
    visRows,
    targetRatioVsFrost: ratio,
    cellH,
    frostRenderedBodyH: FROST_VISIBLE_BODY_BENCHMARK.renderedBodyH,
  });
}

/**
 * Measures the bounding box of non-empty ASCII cells from a packed grid
 * (array of row strings, flat cell array, or newline-delimited string).
 */
export function measureVisibleBodyBoundsFromGrid(grid, cols = 128, rows = 74) {
  let minCol = Infinity;
  let maxCol = -1;
  let minRow = Infinity;
  let maxRow = -1;
  let totalRows = Math.max(1, Number(rows) || 74);
  let totalCols = Math.max(1, Number(cols) || 128);

  if (Array.isArray(grid)) {
    if (grid.length > 0 && typeof grid[0] === 'string') {
      totalRows = grid.length;
      for (let r = 0; r < grid.length; r++) {
        const line = grid[r] || '';
        if (line.length > totalCols) totalCols = line.length;
        for (let c = 0; c < line.length; c++) {
          const ch = line.charCodeAt(c);
          if (ch > 32) {
            if (c < minCol) minCol = c;
            if (c > maxCol) maxCol = c;
            if (r < minRow) minRow = r;
            if (r > maxRow) maxRow = r;
          }
        }
      }
    } else if (grid.length > 0 && Array.isArray(grid[0])) {
      totalRows = grid.length;
      for (let r = 0; r < grid.length; r++) {
        const rowArr = grid[r];
        if (!Array.isArray(rowArr)) continue;
        if (rowArr.length > totalCols) totalCols = rowArr.length;
        for (let c = 0; c < rowArr.length; c++) {
          const cell = rowArr[c];
          const occupied = typeof cell === 'string'
            ? cell.length > 0 && cell !== ' '
            : (typeof cell === 'number' ? cell > 0 : Boolean(cell && cell.ch && cell.ch !== ' '));
          if (occupied) {
            if (c < minCol) minCol = c;
            if (c > maxCol) maxCol = c;
            if (r < minRow) minRow = r;
            if (r > maxRow) maxRow = r;
          }
        }
      }
    } else {
      const len = grid.length;
      for (let i = 0; i < len; i++) {
        const cell = grid[i];
        const occupied = typeof cell === 'string'
          ? cell.length > 0 && cell !== ' '
          : (typeof cell === 'number' ? cell > 0 : Boolean(cell && cell.ch && cell.ch !== ' '));
        if (!occupied) continue;
        const r = Math.floor(i / totalCols);
        const c = i % totalCols;
        if (c < minCol) minCol = c;
        if (c > maxCol) maxCol = c;
        if (r < minRow) minRow = r;
        if (r > maxRow) maxRow = r;
      }
    }
  } else if (typeof grid === 'string' && grid.length > 0) {
    const lines = grid.includes('\n') ? grid.split('\n') : null;
    if (lines) {
      totalRows = lines.length;
      for (let r = 0; r < lines.length; r++) {
        const line = lines[r];
        if (line.length > totalCols) totalCols = line.length;
        for (let c = 0; c < line.length; c++) {
          if (line.charCodeAt(c) > 32) {
            if (c < minCol) minCol = c;
            if (c > maxCol) maxCol = c;
            if (r < minRow) minRow = r;
            if (r > maxRow) maxRow = r;
          }
        }
      }
    } else {
      for (let i = 0; i < grid.length; i++) {
        if (grid.charCodeAt(i) <= 32) continue;
        const r = Math.floor(i / totalCols);
        const c = i % totalCols;
        if (c < minCol) minCol = c;
        if (c > maxCol) maxCol = c;
        if (r < minRow) minRow = r;
        if (r > maxRow) maxRow = r;
      }
    }
  }

  if (maxRow < 0 || maxCol < 0) {
    return {
      visCols: 0,
      visRows: 0,
      visMinCol: 0,
      visMaxCol: 0,
      visMinRow: 0,
      visMaxRow: 0,
      cols: totalCols,
      rows: totalRows,
    };
  }
  return {
    visCols: maxCol - minCol + 1,
    visRows: maxRow - minRow + 1,
    visMinCol: minCol,
    visMaxCol: maxCol,
    visMinRow: minRow,
    visMaxRow: maxRow,
    cols: totalCols,
    rows: totalRows,
  };
}

/**
 * Computes a normalized 2D render scale so an actor with `visRows` visible body rows
 * hits `targetRatioVsFrost * frostRenderedBodyH` (optionally capped at <=45% viewport).
 */
export function computeNormalizedRenderScale({
  visRows = FROST_VISIBLE_BODY_BENCHMARK.visRows,
  targetRatioVsFrost = 1.0,
  cellH = FROST_VISIBLE_BODY_BENCHMARK.cellH,
  frostRenderedBodyH = FROST_VISIBLE_BODY_BENCHMARK.renderedBodyH,
  maxViewportHeightPx = 0,
} = {}) {
  const safeRows = Math.max(1, Number(visRows) || FROST_VISIBLE_BODY_BENCHMARK.visRows);
  const safeCellH = Math.max(1, Number(cellH) || FROST_VISIBLE_BODY_BENCHMARK.cellH);
  const safeRatio = Math.max(0.2, Number(targetRatioVsFrost) || 1.0);
  const safeFrostH = Math.max(32, Number(frostRenderedBodyH) || FROST_VISIBLE_BODY_BENCHMARK.renderedBodyH);
  let targetPx = safeFrostH * safeRatio;
  if (Number.isFinite(Number(maxViewportHeightPx)) && Number(maxViewportHeightPx) > 0) {
    targetPx = Math.min(targetPx, Number(maxViewportHeightPx) * 0.45);
  }
  return Number((targetPx / (safeRows * safeCellH)).toFixed(4));
}


