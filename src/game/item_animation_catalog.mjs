/**
 * KIZUNA Canonical 233-Item Dense-ASCII Animation Catalog
 *
 * Provides per-item combat phase animation specs, pose evaluation
 * (idle, walk, windup, commit, recovery), cached offscreen ASCII stamps,
 * and full 233/233 coverage auditing.
 */

import { MASTER_233_ITEMS_CATALOG } from '../shared/kizuna_items_db_233.mjs';

const ELEMENT_PALETTES = Object.freeze({
  physical: Object.freeze({ core: '#f8fafc', mid: '#cbd5e1', edge: '#64748b', glyph: '+' }),
  fire:     Object.freeze({ core: '#fef08a', mid: '#fb923c', edge: '#ea580c', glyph: '*' }),
  ice:      Object.freeze({ core: '#f0f9ff', mid: '#7dd3fc', edge: '#0284c7', glyph: '`' }),
  lightning:Object.freeze({ core: '#fefce8', mid: '#facc15', edge: '#eab308', glyph: '/' }),
  poison:   Object.freeze({ core: '#ecfccb', mid: '#4ade80', edge: '#15803d', glyph: '~' }),
  void:     Object.freeze({ core: '#faf5ff', mid: '#c084fc', edge: '#7e22ce', glyph: ':' }),
});

const SET_CRAFT_TRADITIONS = Object.freeze({
  AEGIS: 'bastion_plate',
  CROWN: 'sovereign_gilt',
  DEADEYE: 'ranger_ballistics',
  DRAGONLANCE: 'drake_forged',
  SUNFIRE: 'solar_crucible',
  MOONFANG: 'lunar_pack',
  STARWEAVER: 'astral_loom',
  STORMCALLER: 'tempest_coil',
  VENOM: 'viper_alchemical',
  TEMPEST: 'gale_smith',
  THUNDERBOLT: 'fulgur_spire',
  VOID: 'abyssal_rift',
  FROSTBOUND: 'glacier_carved',
});

const TYPE_CRAFT_DEFAULTS = Object.freeze({
  Sword: 'citadel_blade',
  Dagger: 'shadow_edge',
  Spear: 'lancer_guild',
  Javelin: 'skirmisher_throw',
  Crossbow: 'siege_arbalest',
  Bow: 'ranger_recurve',
  Wand: 'arcane_spindle',
  Staff: 'high_sanctum',
  Shield: 'bulwark_forge',
  Charm: 'reliquary_seal',
});

const TYPE_MOTION_PROFILES = Object.freeze({
  Sword:    Object.freeze({ windupDx: -4.0, windupDy: -3.5, windupRot: -0.78, commitDx: 9.5, commitDy: -1.5, commitRot: 0.92, commitScale: 1.18, idleAmp: 1.1 }),
  Dagger:   Object.freeze({ windupDx: -3.2, windupDy: -1.8, windupRot: -0.52, commitDx: 10.5, commitDy: 0.5, commitRot: 0.45, commitScale: 1.14, idleAmp: 1.4 }),
  Spear:    Object.freeze({ windupDx: -6.5, windupDy: -1.0, windupRot: -0.22, commitDx: 13.0, commitDy: -0.5, commitRot: 0.14, commitScale: 1.16, idleAmp: 0.9 }),
  Javelin:  Object.freeze({ windupDx: -5.8, windupDy: -3.8, windupRot: -0.46, commitDx: 11.8, commitDy: -1.2, commitRot: 0.34, commitScale: 1.15, idleAmp: 1.0 }),
  Crossbow: Object.freeze({ windupDx: -2.0, windupDy: -0.8, windupRot: -0.14, commitDx: -4.2, commitDy: -1.2, commitRot: -0.28, commitScale: 1.12, idleAmp: 0.7 }),
  Bow:      Object.freeze({ windupDx: -3.0, windupDy: -1.2, windupRot: -0.26, commitDx: 4.5, commitDy: -0.4, commitRot: 0.22, commitScale: 1.15, idleAmp: 0.8 }),
  Wand:     Object.freeze({ windupDx: -2.8, windupDy: -3.2, windupRot: -0.62, commitDx: 6.5, commitDy: -2.0, commitRot: 0.56, commitScale: 1.22, idleAmp: 1.3 }),
  Staff:    Object.freeze({ windupDx: -3.4, windupDy: -4.0, windupRot: -0.58, commitDx: 7.2, commitDy: -1.8, commitRot: 0.48, commitScale: 1.20, idleAmp: 1.0 }),
  Shield:   Object.freeze({ windupDx: -2.6, windupDy: 0.6, windupRot: -0.28, commitDx: 6.8, commitDy: -1.2, commitRot: 0.24, commitScale: 1.16, idleAmp: 0.8 }),
  Charm:    Object.freeze({ windupDx: 0.0, windupDy: -2.4, windupRot: -0.35, commitDx: 1.8, commitDy: -3.6, commitRot: 0.35, commitScale: 1.24, idleAmp: 1.6 }),
});

const TYPE_ASCII_TEMPLATES = Object.freeze({
  Sword: Object.freeze({
    rowsA: [
      '    /\\    ',
      '   /@@\\   ',
      '   |##|   ',
      '   |##|   ',
      '  =|@@|=  ',
      ' ===++=== ',
      '    ||    ',
      '    ()    ',
    ],
    rowsB: [
      '     /\\   ',
      '    /@@\\  ',
      '   /##/   ',
      '  /##/    ',
      ' =|@@|=   ',
      '===++===  ',
      '   ||     ',
      '   ()     ',
    ],
  }),
  Dagger: Object.freeze({
    rowsA: [
      '    /\\    ',
      '   |@@|   ',
      '   |##|   ',
      '  =|++|=  ',
      '    ||    ',
      '    []    ',
    ],
    rowsB: [
      '     /\\   ',
      '    /@/   ',
      '   /#/    ',
      '  =|++|=  ',
      '   ||     ',
      '   []     ',
    ],
  }),
  Spear: Object.freeze({
    rowsA: [
      '    /\\    ',
      '   /@@\\   ',
      '  \\_##_/  ',
      '    ||    ',
      '    ||    ',
      '    ||    ',
      '    ||    ',
      '    ::    ',
    ],
    rowsB: [
      '    /\\    ',
      '   <@@>   ',
      '  \\+##+/  ',
      '    ||    ',
      '    ||    ',
      '    ||    ',
      '    ||    ',
      '    ()    ',
    ],
  }),
  Javelin: Object.freeze({
    rowsA: [
      '    /\\    ',
      '   <@@>   ',
      '    \\/    ',
      '    ||    ',
      '    ||    ',
      '    ||    ',
      '   /||\\   ',
    ],
    rowsB: [
      '     /\\   ',
      '    <@@>  ',
      '     \\/   ',
      '    ||    ',
      '   ||     ',
      '   ||     ',
      '  /||\\    ',
    ],
  }),
  Crossbow: Object.freeze({
    rowsA: [
      ' .==++==. ',
      '/##@@@@##\\',
      '\\--||||--/',
      '   |##|   ',
      '   |__|   ',
      '    ||    ',
    ],
    rowsB: [
      '.===**===.',
      '/##@@@@##\\',
      '\\--||||--/',
      '   |@@|   ',
      '   |__|   ',
      '    ||    ',
    ],
  }),
  Bow: Object.freeze({
    rowsA: [
      '   .==.   ',
      '  /    |  ',
      ' /#   .|  ',
      '(@====+>> ',
      ' \\#   .|  ',
      '  \\    |  ',
      '   `==`   ',
    ],
    rowsB: [
      '   .==.   ',
      '  /    |  ',
      ' /#  .:|  ',
      '(@====*>> ',
      ' \\#  .:|  ',
      '  \\    |  ',
      '   `==`   ',
    ],
  }),
  Wand: Object.freeze({
    rowsA: [
      '   *@@*   ',
      '   \\##/   ',
      '    ||    ',
      '    ++    ',
      '    ||    ',
      '    ||    ',
      '    []    ',
    ],
    rowsB: [
      '  .*@@*.  ',
      '   \\++/   ',
      '    ||    ',
      '    @@    ',
      '    ||    ',
      '    ||    ',
      '    ()    ',
    ],
  }),
  Staff: Object.freeze({
    rowsA: [
      '  .@@@@.  ',
      ' (##**##) ',
      '  `+##+`  ',
      '    ||    ',
      '    ||    ',
      '    ||    ',
      '    ||    ',
      '    <>    ',
    ],
    rowsB: [
      ' *@@@@@@* ',
      '(##+**+##)',
      '  `+##+`  ',
      '    ||    ',
      '    ++    ',
      '    ||    ',
      '    ||    ',
      '    <>    ',
    ],
  }),
  Shield: Object.freeze({
    rowsA: [
      ' .======. ',
      '|##@@@@##|',
      '|##+##+##|',
      '|##@@@@##|',
      ' \\##++##/ ',
      '  \\####/  ',
      '   `\\/´   ',
    ],
    rowsB: [
      ' .======. ',
      '|@@####@@|',
      '|@@+@@+@@|',
      '|@@####@@|',
      ' \\@@++@@/ ',
      '  \\####/  ',
      '   `\\/´   ',
    ],
  }),
  Charm: Object.freeze({
    rowsA: [
      '    ..    ',
      '  ./@@\\.  ',
      ' (@@**@@) ',
      '  `\\##/´  ',
      '    \\/    ',
    ],
    rowsB: [
      '   .++.   ',
      ' ./@@@@\\. ',
      '(@*++++*@)',
      ' `\\####/´ ',
      '    \\/    ',
    ],
  }),
});

const _specCache = new Map();
const _stampCache = new Map();

function hashKey(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0);
}

/**
 * Returns the canonical animation specification for an item.
 */
export function getItemAnimationSpec(item) {
  if (!item) return null;
  const cacheKey = item.id || `${item.type || 'Sword'}_${item.element || 'physical'}_${item.name || 'item'}`;
  const cached = _specCache.get(cacheKey);
  if (cached) return cached;

  const type = TYPE_ASCII_TEMPLATES[item.type] ? item.type : 'Sword';
  const element = ELEMENT_PALETTES[item.element] ? item.element : 'physical';
  const pal = ELEMENT_PALETTES[element];
  const tpl = TYPE_ASCII_TEMPLATES[type];
  const motionProfile = TYPE_MOTION_PROFILES[type] || TYPE_MOTION_PROFILES.Sword;
  const craftTradition = (item.set && SET_CRAFT_TRADITIONS[item.set])
    ? SET_CRAFT_TRADITIONS[item.set]
    : (TYPE_CRAFT_DEFAULTS[type] || 'citadel_forge');
  const seed = hashKey(cacheKey);

  const spec = Object.freeze({
    id: item.id || cacheKey,
    name: item.name || type,
    type,
    element,
    rarity: item.rarity || 'Magic',
    craftTradition,
    coreHex: pal.core,
    midHex: pal.mid,
    edgeHex: pal.edge,
    fxGlyph: pal.glyph,
    seed,
    phaseOffset: (seed % 360) * (Math.PI / 180),
    asciiRowsA: tpl.rowsA,
    asciiRowsB: tpl.rowsB,
    motionProfile,
  });

  if (_specCache.size < 512) _specCache.set(cacheKey, spec);
  return spec;
}

/**
 * Evaluates deterministic per-phase animation transform for an item spec.
 */
export function evaluateItemAnimationPose(spec, phase = 'idle', tick = 0, progress = 0, heroForm = 'base') {
  const mp = spec?.motionProfile || TYPE_MOTION_PROFILES.Sword;
  const formBoost = heroForm && heroForm !== 'base' ? 1.12 : 1.0;
  const phOff = spec?.phaseOffset || 0;
  const p = Math.max(0, Math.min(1, Number(progress) || 0));

  let dx = 0;
  let dy = 0;
  let rot = 0;
  let scale = 1.0;
  let fxAlpha = 0.25;
  let fxGlyph = null;

  if (phase === 'idle') {
    const bob = Math.sin(tick * 0.08 + phOff);
    dy = bob * mp.idleAmp;
    rot = Math.cos(tick * 0.05 + phOff) * 0.04;
    scale = 1.0;
    fxAlpha = spec?.rarity && spec.rarity !== 'Magic' ? 0.35 + 0.15 * Math.sin(tick * 0.12 + phOff) : 0.18;
    fxGlyph = spec?.rarity && spec.rarity !== 'Magic' ? spec.fxGlyph : null;
  } else if (phase === 'walk') {
    const stride = Math.sin(tick * 0.22 + phOff);
    dx = stride * 1.4;
    dy = Math.abs(stride) * -2.0;
    rot = stride * 0.16;
    scale = 1.0;
    fxAlpha = 0.3;
    fxGlyph = null;
  } else if (phase === 'windup') {
    const ease = p * p;
    dx = mp.windupDx * (0.45 + 0.55 * ease);
    dy = mp.windupDy * (0.45 + 0.55 * ease);
    rot = mp.windupRot * (0.45 + 0.55 * ease);
    scale = 1.0 + 0.05 * ease;
    fxAlpha = 0.55 + 0.25 * ease;
    fxGlyph = spec?.fxGlyph || '*';
  } else if (phase === 'commit') {
    const snap = Math.sin(Math.min(1, p) * Math.PI * 0.65);
    dx = mp.commitDx * Math.max(0.65, snap);
    dy = mp.commitDy * Math.max(0.65, snap);
    rot = mp.commitRot * Math.max(0.65, snap);
    scale = (1.0 + (mp.commitScale - 1.0) * Math.max(0.7, snap)) * formBoost;
    fxAlpha = 0.92;
    fxGlyph = spec?.fxGlyph || '*';
  } else if (phase === 'recovery') {
    const settle = 1 - p;
    dx = mp.commitDx * 0.38 * settle;
    dy = mp.commitDy * 0.38 * settle;
    rot = mp.commitRot * 0.32 * settle;
    scale = 1.0 + (mp.commitScale - 1.0) * 0.25 * settle;
    fxAlpha = 0.45 * settle;
    fxGlyph = settle > 0.45 ? (spec?.fxGlyph || null) : null;
  }

  return { dx, dy, rot, scale, fxAlpha, fxGlyph };
}

/**
 * Returns a cached offscreen Canvas dense-ASCII stamp for an item (returns null in headless Node).
 */
export function getAnimatedItemAsciiStamp(item, frameIdx = 0) {
  if (!item || typeof document === 'undefined' || typeof document.createElement !== 'function') {
    return null;
  }
  const spec = getItemAnimationSpec(item);
  if (!spec) return null;
  const f = frameIdx ? 1 : 0;
  const key = `${spec.id}::${f}`;
  const cached = _stampCache.get(key);
  if (cached) return cached;

  const rows = f === 1 ? spec.asciiRowsB : spec.asciiRowsA;
  const cols = rows.reduce((m, r) => Math.max(m, r.length), 1);
  const cellW = 5;
  const cellH = 6;
  const width = Math.max(16, cols * cellW + 4);
  const height = Math.max(16, rows.length * cellH + 4);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, width, height);
  ctx.font = 'bold 7px monospace';
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';

  for (let r = 0; r < rows.length; r++) {
    const line = rows[r];
    for (let c = 0; c < line.length; c++) {
      const ch = line[c];
      if (ch === ' ') continue;
      if (ch === '@' || ch === '*') ctx.fillStyle = spec.coreHex;
      else if (ch === '#' || ch === '+' || ch === '=') ctx.fillStyle = spec.midHex;
      else ctx.fillStyle = spec.edgeHex;
      ctx.fillText(ch, 2 + c * cellW, 2 + r * cellH);
    }
  }

  const stamp = { canvas, width, height };
  if (_stampCache.size >= 512) {
    const firstKey = _stampCache.keys().next().value;
    _stampCache.delete(firstKey);
  }
  _stampCache.set(key, stamp);
  return stamp;
}

/**
 * Verifies every item in MASTER_233_ITEMS_CATALOG has a valid animation spec.
 */
export function auditAll233ItemAnimations() {
  const missing = [];
  let covered = 0;
  for (const item of MASTER_233_ITEMS_CATALOG) {
    const spec = getItemAnimationSpec(item);
    if (
      spec &&
      Array.isArray(spec.asciiRowsA) && spec.asciiRowsA.length >= 4 &&
      Array.isArray(spec.asciiRowsB) && spec.asciiRowsB.length >= 4 &&
      spec.motionProfile &&
      spec.craftTradition
    ) {
      covered++;
    } else {
      missing.push(item?.id || item?.name || 'unknown');
    }
  }
  return {
    total: MASTER_233_ITEMS_CATALOG.length,
    covered,
    missing,
  };
}
