/**
 * KIZUNA / Anvil2D — Tailored 233-Item & 29-Pattern Multi-Frame ASCII Spell VFX Engine
 *
 * Shared cleanly via ESM between Live Arena (`player_projectiles_and_skills.mjs`,
 * `arena_renderer.mjs`) and Unified Sandbox (`KIZUNA_CREATOR_SANDBOX.html`).
 *
 * Guarantees:
 *  - Tailors ALL 233 catalog items & ALL 29 special spell patterns with 3-frame
 *    kinetic ASCII glyph matrices (`rowsA`, `rowsB`, `rowsC`), elemental wakes,
 *    and motion-accurate trajectories (wolves/summons, prison spires, rain meteors,
 *    bounce ricochets, zigzag arcs, sinefan waves, boomerang glaives, ring8 waves, etc.).
 *  - Preserves Lina/Frost boss sprite benchmarks untouched; applies only to player
 *    weapon/item special spells and showcases.
 *  - Strict performance hygiene: ZERO `ctx.filter`, ZERO `shadowBlur`, ZERO solid
 *    `ctx.arc()` colored blobs, tight `#05080f` silhouette backing for legibility.
 */

import {
  getItemContract,
  resolveItemSpellExecutionSpec,
} from './item_spell_contracts.mjs';
import { MASTER_233_ITEMS_CATALOG } from './kizuna_items_db_233.mjs';
import { FLOOR_SQUASH } from './projection_38deg.mjs';
import {
  drawAsciiVolumetricFireball,
  drawAsciiElementalProjectile,
  drawAsciiMeteorDescentAndImpact,
  drawAsciiChainLightningBolt,
  drawAsciiElementalNovaRing,
  drawAsciiIceCage,
  drawAsciiRoninIaijutsuSlash,
} from './ascii_vfx_renderer.mjs';

const ELEMENT_PALETTE_HEX = Object.freeze({
  physical: Object.freeze({ core: '#f8fafc', mid: '#cbd5e1', edge: '#64748b', trail: '#94a3b8' }),
  fire:     Object.freeze({ core: '#fef08a', mid: '#fb923c', edge: '#ea580c', trail: '#ef4444' }),
  ice:      Object.freeze({ core: '#f0f9ff', mid: '#7dd3fc', edge: '#0284c7', trail: '#38bdf8' }),
  lightning:Object.freeze({ core: '#fefce8', mid: '#facc15', edge: '#eab308', trail: '#38bdf8' }),
  poison:   Object.freeze({ core: '#ecfccb', mid: '#4ade80', edge: '#15803d', trail: '#84cc16' }),
  void:     Object.freeze({ core: '#fdf4ff', mid: '#c084fc', edge: '#7e22ce', trail: '#6366f1' }),
});

// Pure geometric/directional multi-frame ASCII glyph banks per spell motif (ZERO [A-Za-z0-9] clouds)
const MOTIF_FRAMES = Object.freeze({
  wolf_spirit: Object.freeze({
    rowsA: [
      '      /\\_/\\     ',
      '   ~=( @◈@ )>>  ',
      ' .:=##@@@@#===\\ ',
      '   /\\/    \\/\\   ',
      '  ~  `    `  ~  ',
    ],
    rowsB: [
      '       /\\_/\\    ',
      '  ~~==( *◈@ )>>>',
      ' .:=##@@@@@#==/ ',
      '    /\\    /\\    ',
      '   `  ~  ~  `   ',
    ],
    rowsC: [
      '     /\\_/\\      ',
      '  ~=( @✦@ )>>>> ',
      '::=##@@@@@@#==\\ ',
      '   \\/\\    /\\/   ',
      '   ~  `  `  ~   ',
    ],
  }),
  summon_sentinel: Object.freeze({
    rowsA: [
      '     .✦◈✦.     ',
      '   ./#@@@#\\.   ',
      '  <==*@@@@*==> ',
      '   `\\#@@@#/\'   ',
      '     `+:+`     ',
    ],
    rowsB: [
      '     ✧*◈*✧     ',
      '   ./%@@@%\\.   ',
      '  <==◈@@@@◈==> ',
      '   `\\#@@@#/\'   ',
      '     ~+*+~     ',
    ],
    rowsC: [
      '     ✦+◈+✦     ',
      '   ./&@@@&\\.   ',
      '  <==✦@@@@✦==> ',
      '   `\\%@@@%/\'   ',
      '     :+*+:     ',
    ],
  }),
  prison_spire: Object.freeze({
    rowsA: [
      '      /▲\\      ',
      '     /◆@◆\\     ',
      '    |▓@@@▓|    ',
      '    |▓###▓|    ',
      '   ~=======~   ',
    ],
    rowsB: [
      '      ✦▲✦      ',
      '     /◈@◈\\     ',
      '    ║▓@@@▓║    ',
      '    ║▓%%%▓║    ',
      '   ~===✦===~   ',
    ],
    rowsC: [
      '      /✦\\      ',
      '     /◆*◆\\     ',
      '    |▓@@@▓|    ',
      '    |▓###▓|    ',
      '   ≈=======≈   ',
    ],
  }),
  boomerang_glaive: Object.freeze({
    rowsA: [
      '    .,/===\\,.   ',
      '  .:/##@@✦#\\:.  ',
      '  ((##@@@@##))  ',
      '  `:\\#✦@@##/:\'  ',
      '    `\\===/\'     ',
    ],
    rowsB: [
      '   .✦//==\\\\✦.   ',
      '  :/##*@@*##\\:  ',
      '  ((###◈###))   ',
      '  :\\##*@@*##/:  ',
      '   `✦\\\\==//✦\'   ',
    ],
    rowsC: [
      '    .,\\\\=//,.   ',
      '  .:/#✦@@##\\:.  ',
      '  ((##@@@@##))  ',
      '  `:\\##@@✦#/:\'  ',
      '    `\\===/\'     ',
    ],
  }),
  piercing_lance: Object.freeze({
    rowsA: [
      '              .\\  ',
      '   ~~~===####@@#> ',
      '~~~~~====###@@@@>>',
      '   ~~~===####@@#> ',
      '              ./  ',
    ],
    rowsB: [
      '               .\\ ',
      '  ~~~~===####@@##>',
      '~~~~~~===###@@@@@>',
      '  ~~~~===####@@##>',
      '               ./ ',
    ],
    rowsC: [
      '             ./\\  ',
      '  ~~~====####✦@#>>',
      '~~~~~====###@@@@>>',
      '  ~~~====####✦@#>>',
      '             .\\/  ',
    ],
  }),
  zigzag_bolt: Object.freeze({
    rowsA: [
      '     /\\/\\      ',
      ' ~--/##@@\\--✦> ',
      '   \\====##/    ',
      '    \\/\\/       ',
    ],
    rowsB: [
      '    \\/\\/       ',
      ' ~~-\\##@@/--⚡> ',
      '    /====##\\   ',
      '     /\\/\\      ',
    ],
    rowsC: [
      '     /✦\\/      ',
      '~---/##@@@\\--✦>',
      '   \\===✦##/    ',
      '    \\/\\/       ',
    ],
  }),
  bounce_chakram: Object.freeze({
    rowsA: [
      '    .✦===✦.    ',
      '  ./#@@@@@#\\.  ',
      '  <==*◈✦◈*==>  ',
      '  `\\#@@@@@#/`  ',
      '    `~===~`    ',
    ],
    rowsB: [
      '    ✧/===\\✧    ',
      '  .|%@@@@@%|.  ',
      '  <==◈✦*✦◈==>  ',
      '  `|%@@@@@%|`  ',
      '    `~===~`    ',
    ],
    rowsC: [
      '    +=====+    ',
      '  ./&@@@@@&\\.  ',
      '  <==✦*◈*✦==>  ',
      '  `\\&@@@@@&/`  ',
      '    `✦===✦`    ',
    ],
  }),
  meteor_comet: Object.freeze({
    rowsA: [
      '   ..::~~===..   ',
      ' .::%%#####@@@\\  ',
      '::=%%##@@@@@@@✦> ',
      ' `::%%#####@@@/  ',
      '   ``::~~===``   ',
    ],
    rowsB: [
      '  ...::~~~==..   ',
      '.::%%%#####@@@\\  ',
      ':==%%##@@@@@@@#>>',
      '`::%%%#####@@@/  ',
      '  ```::~~~==``   ',
    ],
    rowsC: [
      '   .:✦:~~===..   ',
      ' .::&%#####@@@\\  ',
      '::=%###@@@@@@@✦>>',
      ' `::&%#####@@@/  ',
      '   ``:✦:~~==``   ',
    ],
  }),
  blade_crescent: Object.freeze({
    rowsA: [
      '       .,/##\\    ',
      '     .:/###@@\\   ',
      '   .:/##@@@@@>>  ',
      '  ::/##@@@@@@>>> ',
      '   .:\\##@@@@@>>  ',
      '     .:\\###@@/   ',
      '       .`\\##/    ',
    ],
    rowsB: [
      '        ,/✦#\\    ',
      '      ./###@@\\   ',
      '    ./##@@@@@>>> ',
      '   :/##@@@@@@>>>>',
      '    .\\##@@@@@>>> ',
      '      .\\###@@/   ',
      '        `\\✦#/    ',
    ],
    rowsC: [
      '       .,/##\\    ',
      '     .:/##✦@@\\   ',
      '   .:/##@@@@@>>  ',
      '  ::/#✦@@@@@@>>> ',
      '   .:\\##@@@@@>>  ',
      '     .:\\##✦@@/   ',
      '       .`\\##/    ',
    ],
  }),
  spiral_vortex: Object.freeze({
    rowsA: [
      '    .~//✦\\\\~.   ',
      '  ./##@@@@##\\.  ',
      '  ||@@✦◈✦@@||   ',
      '  `\\##@@@@##/\'  ',
      '    `~\\\\✦//~`   ',
    ],
    rowsB: [
      '    .+==✦==+.   ',
      '  ./%%@@@@%%\\.  ',
      '  ||@@◈*◈@@||   ',
      '  `\\%@@@@@%%/\'  ',
      '    `+==✦==+`   ',
    ],
    rowsC: [
      '    .~\\\\✧//~.   ',
      '  ./##@@@@##\\.  ',
      '  ||✦@◈@◈@✦||   ',
      '  `\\##@@@@##/\'  ',
      '    `~//✧\\\\~`   ',
    ],
  }),
  aegis_sigil: Object.freeze({
    rowsA: [
      '     [✦===✦]    ',
      '   ./#@@@@@#\\.  ',
      '  ||#@@◈+◈@@#|| ',
      '   `\\#@@@@@#/`  ',
      '     \\+===+/    ',
    ],
    rowsB: [
      '     [✧===✧]    ',
      '   ./%@@@@@%\\.  ',
      '  ||%@@+◈+@@%|| ',
      '   `\\%@@@@@%/`  ',
      '     \\*===*/    ',
    ],
    rowsC: [
      '     [◈===◈]    ',
      '   ./#@@@@@#\\.  ',
      '  ||#@✦◈◈◈✦@#|| ',
      '   `\\#@@@@@#/`  ',
      '     \\✦===✦/    ',
    ],
  }),
  venom_plume: Object.freeze({
    rowsA: [
      '    .≈≈***≈≈.   ',
      '  .~%&&@@@@&%~. ',
      ' ≈≈%&&@@@@@✦&>> ',
      '  `~%&&@@@@&%~\' ',
      '    `≈≈***≈≈`   ',
    ],
    rowsB: [
      '   .≈≈*✦*≈≈.    ',
      ' .~%%&@@@@@&%~. ',
      '≈≈%%&@@@@@@&✦>> ',
      ' `~%%&@@@@@&%~\' ',
      '   `≈≈*✦*≈≈`    ',
    ],
    rowsC: [
      '    .≈*≈*≈*≈.   ',
      '  .~%&@@@@@@%~. ',
      ' ≈≈%&@@@@@✦&&>> ',
      '  `~%&@@@@@@%~\' ',
      '    `≈*≈*≈*≈`   ',
    ],
  }),
});

function hash32(str) {
  let h = 2166136261 >>> 0;
  const s = String(str || '');
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

function resolveMotif(profile, item) {
  const arch = String(profile?.archetype || 'single');
  const spellKey = String(profile?.spellKey || item?.specialSpell?.key || '').toLowerCase();
  const ele = String(profile?.element || item?.element || 'physical').toLowerCase();
  const itemType = String(profile?.type || item?.type || 'Sword').toLowerCase();
  const name = String(profile?.itemName || item?.name || '').toLowerCase();

  if (arch === 'wolves' || spellKey.includes('wolf') || name.includes('moonfang')) return 'wolf_spirit';
  if (arch === 'summon' || arch === 'roamer') return 'summon_sentinel';
  if (arch === 'prison') return 'prison_spire';
  if (arch === 'boomerang') return 'boomerang_glaive';
  if (arch === 'piercing' || itemType === 'spear' || itemType === 'crossbow') return 'piercing_lance';
  if (arch === 'zigzag' || ele === 'lightning' || spellKey.includes('volt') || spellKey.includes('thunder')) return 'zigzag_bolt';
  if (arch === 'bounce' || itemType === 'javelin') return 'bounce_chakram';
  if (arch === 'rain' || spellKey.includes('meteor') || spellKey.includes('rain')) return 'meteor_comet';
  if (arch === 'spiral' || ele === 'void' || spellKey.includes('void') || spellKey.includes('rift')) return 'spiral_vortex';
  if (arch === 'passive' || arch === 'aoeAttacker' || itemType === 'shield' || itemType === 'charm') return 'aegis_sigil';
  if (ele === 'poison' || spellKey.includes('venom') || spellKey.includes('blight')) return 'venom_plume';
  if (itemType === 'sword' || itemType === 'dagger' || arch === 'fan' || arch === 'sinefan') return 'blade_crescent';
  return 'meteor_comet';
}

const _VISUAL_SPEC_CACHE = new Map();

/**
 * Resolves a deterministic, pattern- and item-tailored 3-frame ASCII visual spec
 * for any of the 233 catalog items (or explicit spell key / item descriptor).
 */
export function resolveItemSpellVisualSpec(itemOrSpellKey) {
  let cacheId = '';
  let contract = null;
  let rawItem = null;
  let spellKey = '';

  if (typeof itemOrSpellKey === 'string') {
    cacheId = `str:${itemOrSpellKey}`;
    contract = getItemContract(itemOrSpellKey);
    spellKey = itemOrSpellKey;
  } else if (itemOrSpellKey && typeof itemOrSpellKey === 'object') {
    rawItem = itemOrSpellKey;
    contract = getItemContract(rawItem.id) || getItemContract(rawItem.name);
    spellKey = rawItem.specialSpell?.key || rawItem.spellKey || rawItem.spriteKey || contract?.specialSpellKey || '';
    cacheId = `obj:${contract?.id || rawItem.id || rawItem.name || spellKey}:${rawItem.element || ''}:${rawItem.specialSpell?.pattern || ''}`;
  }

  if (_VISUAL_SPEC_CACHE.has(cacheId)) {
    return _VISUAL_SPEC_CACHE.get(cacheId);
  }

  const profile = contract?.spellProfile || resolveItemSpellExecutionSpec(spellKey);
  const effectiveItem = contract || rawItem || {};
  const ele = String(effectiveItem.element || profile?.element || 'fire').toLowerCase();
  const pal = ELEMENT_PALETTE_HEX[ele] || ELEMENT_PALETTE_HEX.fire;
  const motif = resolveMotif(profile, effectiveItem);
  const frames = MOTIF_FRAMES[motif] || MOTIF_FRAMES.meteor_comet;
  const seed = hash32(`${contract?.id || rawItem?.id || spellKey}|${motif}|${ele}|${profile?.patternRaw || ''}`);

  const trailGlyphs = ele === 'ice' ? ['◆', '✦', '*', ':', '·']
    : (ele === 'lightning' ? ['⚡', '/', '\\', '*', ':']
      : (ele === 'poison' ? ['≈', '&', '~', '*', '·']
        : (ele === 'void' ? ['◈', '~', '░', '+', '·']
          : (ele === 'physical' ? ['=', '-', '>', '+', '·'] : ['✦', '*', '~', '^', '·']))));

  const spec = Object.freeze({
    key: `u233_vfx:${contract?.id || spellKey || motif}`,
    itemId: contract?.id || rawItem?.id || null,
    itemName: contract?.name || rawItem?.name || profile?.name || 'Citadel Spell',
    spellKey: profile?.spellKey || spellKey || 'spell_homing_orb',
    spellName: profile?.name || rawItem?.specialSpell?.name || 'ARCANE CAST',
    patternRaw: profile?.patternRaw || rawItem?.specialSpell?.pattern || 'single',
    archetype: profile?.archetype || 'single',
    waves: profile?.waves || 1,
    count: profile?.count || 1,
    motif,
    element: ele,
    coreHex: pal.core,
    midHex: pal.mid,
    edgeHex: pal.edge,
    trailHex: pal.trail,
    rowsA: frames.rowsA,
    rowsB: frames.rowsB,
    rowsC: frames.rowsC,
    trailGlyphs,
    scale: Math.max(0.90, Math.min(1.50, 0.96 + ((seed % 5) * 0.08))),
    auraPulse: motif === 'aegis_sigil' || profile?.archetype === 'ring' || profile?.archetype === 'burst',
    chainLightning: ele === 'lightning' || profile?.archetype === 'zigzag' || (profile?.chainArcCount || 0) > 0,
    seed,
  });

  if (_VISUAL_SPEC_CACHE.size < 600) {
    _VISUAL_SPEC_CACHE.set(cacheId, spec);
  }
  return spec;
}

export function getAll233ItemSpellVisualSpecs() {
  return MASTER_233_ITEMS_CATALOG.map((it) => resolveItemSpellVisualSpec(it));
}

function drawAsciiRowsWithBacking(ctx, rows, x, y, angle, scale, coreHex, midHex, edgeHex, flipCos = true) {
  if (!ctx || !Array.isArray(rows) || rows.length === 0) return;
  const cellW = 5.4 * scale;
  const cellH = 7.8 * scale;
  const totalW = (rows[0]?.length || 10) * cellW;
  const totalH = rows.length * cellH;
  const ox = -totalW * 0.5;
  const oy = -totalH * 0.5;

  ctx.save();
  ctx.translate(x, y);
  if (angle) ctx.rotate(angle);
  if (flipCos && Math.cos(angle || 0) < -0.15 && typeof ctx.scale === 'function') {
    ctx.scale(1, -1);
  }

  ctx.font = `800 ${Math.max(8, Math.round(9.2 * scale))}px "JetBrains Mono", Consolas, monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const canStroke = typeof ctx.strokeText === 'function';
  if (canStroke) {
    ctx.strokeStyle = '#05080f';
    ctx.lineWidth = 2.0;
    ctx.lineJoin = 'round';
  }

  for (let r = 0; r < rows.length; r++) {
    const line = rows[r];
    const cy = oy + (r + 0.5) * cellH;
    for (let c = 0; c < line.length; c++) {
      const ch = line[c];
      if (ch === ' ') continue;
      const cx = ox + (c + 0.5) * cellW;
      if (canStroke) ctx.strokeText(ch, cx, cy);
      if (ch === '@' || ch === '✦' || ch === '◈' || ch === '▲' || ch === '⚡') {
        ctx.fillStyle = coreHex;
      } else if (ch === '#' || ch === '%' || ch === '&' || ch === '◆' || ch === '▓' || ch === '=' || ch === '>') {
        ctx.fillStyle = midHex;
      } else {
        ctx.fillStyle = edgeHex;
      }
      ctx.fillText(ch, cx, cy);
    }
  }
  ctx.restore();
}

/**
 * Draws a rich, tailored multi-frame ASCII special-spell projectile or field effect.
 * Zero `ctx.filter`, zero `shadowBlur`, zero generic circles.
 */
export function drawTailoredItemSpellProjectile(ctx, proj, stateTick = 0, opts = null) {
  if (!ctx || !proj) return false;
  const spec = opts?.spec || resolveItemSpellVisualSpec(proj.item || proj.spellKey || proj.spriteKey || proj);
  const scaleMul = Number(opts?.scaleMul) || 1;
  const life = Number(proj.life || proj.lifeFrames || 0);
  const tick = Number(stateTick || life || 0);
  const fIdx = Math.floor(life / 4) % 3;
  const rows = fIdx === 0 ? spec.rowsA : (fIdx === 1 ? spec.rowsB : spec.rowsC);

  const hasVel = Number.isFinite(proj.vx) && Number.isFinite(proj.vy) && (Math.abs(proj.vx) > 0.01 || Math.abs(proj.vy) > 0.01);
  const angle = hasVel ? Math.atan2(proj.vy, proj.vx) : (Number.isFinite(proj.angle) ? proj.angle : 0);

  // Special multi-tier VFX overlays by archetype
  if (spec.archetype === 'rain' || spec.motif === 'meteor_comet') {
    if (proj.rainPhase === 'descent' || (proj.kind === 'special_spell' && spec.archetype === 'rain')) {
      const pNorm = Math.min(1, life / Math.max(1, proj.maxLife || 36));
      if (proj.rainTargetY != null) {
        drawAsciiMeteorDescentAndImpact(ctx, proj.rainTargetX ?? proj.x, proj.rainTargetY, (proj.explodeRadius || 54) * scaleMul, pNorm, pNorm > 0.86, Math.max(0, (pNorm - 0.86) / 0.14), tick, {
          element: spec.element,
          floorSquash: FLOOR_SQUASH,
        });
        return true;
      }
      drawAsciiVolumetricFireball(ctx, proj.x, proj.y, angle, 15 * scaleMul, tick, { element: spec.element, tailMult: 3.6 });
      return true;
    }
  }

  if (spec.archetype === 'prison' && proj.prisonSpire) {
    drawAsciiRowsWithBacking(ctx, rows, proj.x, proj.y - 10 * scaleMul, 0, spec.scale * scaleMul * 1.15, spec.coreHex, spec.midHex, spec.edgeHex, false);
    return true;
  }

  if (spec.archetype === 'zigzag' || spec.chainLightning) {
    const tailLen = 32 * scaleMul;
    const x0 = proj.x - Math.cos(angle) * tailLen;
    const y0 = proj.y - Math.sin(angle) * tailLen;
    drawAsciiChainLightningBolt(ctx, x0, y0, proj.x, proj.y, tick, {
      palette: [spec.coreHex, spec.midHex, spec.edgeHex, spec.trailHex],
    });
  } else if (spec.archetype === 'burst' || spec.archetype === 'ring') {
    if (life <= 6 || proj.shatterFlash) {
      drawAsciiElementalNovaRing(ctx, proj.x, proj.y, (18 + life * 3.5) * scaleMul, spec.element, tick);
    }
  } else {
    // Tight directional elemental glyph wake behind projectile
    ctx.save();
    ctx.font = `800 ${Math.max(8, Math.round(9 * scaleMul))}px "JetBrains Mono", Consolas, monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let s = 1; s <= 4; s++) {
      const dist = s * 11 * scaleMul;
      const wx = proj.x - Math.cos(angle) * dist;
      const wy = proj.y - Math.sin(angle) * dist + Math.sin(life * 0.4 + s) * 2.5;
      ctx.globalAlpha = 0.85 - s * 0.16;
      ctx.fillStyle = s === 1 ? spec.midHex : spec.edgeHex;
      ctx.fillText(spec.trailGlyphs[(s + fIdx) % spec.trailGlyphs.length], wx, wy);
    }
    ctx.restore();
  }

  // Spinning rotation for boomerang glaives, bounce chakrams & spirals
  let drawAngle = angle;
  let flip = true;
  if (spec.motif === 'boomerang_glaive' || spec.motif === 'bounce_chakram' || spec.motif === 'spiral_vortex') {
    drawAngle = angle + life * 0.42;
    flip = false;
  }

  drawAsciiRowsWithBacking(
    ctx,
    rows,
    proj.x,
    proj.y,
    drawAngle,
    spec.scale * scaleMul * (proj.kind === 'special_spell' || proj.kind === 'spell' ? 1.05 : 0.92),
    spec.coreHex,
    spec.midHex,
    spec.edgeHex,
    flip
  );
  return true;
}

/**
 * Spawns all projectiles/entities for a sandbox spell cast matching ANY of the 233 items
 * and all 29 special spell patterns!
 */
export function spawnSandboxItemSpellProjectiles(list, originX, originY, targetAngle, eq, prof, dmgMeta = {}, targetPos = null) {
  if (!Array.isArray(list) || !eq?.specialSpell) return 0;
  const spec = resolveItemSpellVisualSpec(eq);
  const profile = resolveItemSpellExecutionSpec(eq.specialSpell.key || eq.id);
  const arch = profile.archetype || spec.archetype || 'single';
  const spDmg = dmgMeta.spDmg || 60;
  const isCrit = Boolean(dmgMeta.isCrit);
  const glow = prof?.glow || spec.midHex;
  const tx = Number.isFinite(targetPos?.x) ? targetPos.x : (originX + Math.cos(targetAngle) * 200);
  const ty = Number.isFinite(targetPos?.y) ? targetPos.y : (originY + Math.sin(targetAngle) * 140);

  let spawned = 0;
  const push = (ang, spd, extra = {}) => {
    const perp = Number(extra.perpOffset) || 0;
    const fwd = Number.isFinite(extra.fwdOffset) ? extra.fwdOffset : 26;
    list.push({
      kind: 'special_spell',
      spellKey: spec.spellKey,
      spellName: spec.spellName,
      item: eq,
      spec,
      x: originX + Math.cos(ang) * fwd - Math.sin(ang) * perp,
      y: (originY - 24) + Math.sin(ang) * fwd + Math.cos(ang) * perp,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd,
      angle: ang,
      life: 0,
      maxLife: profile.maxLifeFrames || 68,
      dmg: spDmg,
      isCrit,
      col: glow,
      piercing: (profile.pierceLeft || 0) > 0 || arch === 'ring' || arch === 'piercing' || arch === 'boomerang',
      bounceLeft: profile.bounceLeft || 0,
      loopAmp: profile.loopAmp || 0,
      loopFreq: profile.loopFreq || 0.24,
      loopPhase: extra.loopPhase || 0,
      homing: Boolean(profile.homing),
      boomerangAt: profile.boomerangAtFrame || 0,
      delayFrames: extra.delayFrames || 0,
      ...extra,
    });
    spawned++;
  };

  if (arch === 'ring') {
    const waves = profile.waves || 1;
    const bolts = Math.min(12, Math.max(6, profile.count || 8));
    for (let w = 0; w < waves; w++) {
      for (let i = 0; i < bolts; i++) {
        push(targetAngle + (i / bolts) * Math.PI * 2 + w * 0.35, (profile.speed || 7.6) + w * 1.4, { delayFrames: w * 10 });
      }
    }
  } else if (arch === 'burst') {
    const waves = profile.waves || 1;
    const bolts = Math.min(12, Math.max(6, profile.count || 8));
    for (let w = 0; w < waves; w++) {
      for (let i = 0; i < bolts; i++) {
        push(targetAngle + (i / bolts) * Math.PI * 2 + w * 0.25, (profile.speed || 8.4) + w * 1.6, { delayFrames: w * 8 });
      }
    }
  } else if (arch === 'prison') {
    const bolts = Math.max(8, profile.count || 8);
    const ringR = 78;
    for (let i = 0; i < bolts; i++) {
      const a = (i / bolts) * Math.PI * 2;
      list.push({
        kind: 'special_spell',
        spellKey: spec.spellKey,
        spellName: spec.spellName,
        item: eq,
        spec,
        prisonSpire: true,
        prisonTargetX: tx,
        prisonTargetY: ty,
        x: tx + Math.cos(a) * ringR,
        y: ty + Math.sin(a) * ringR * FLOOR_SQUASH,
        vx: -Math.cos(a) * 1.9,
        vy: -Math.sin(a) * 1.9 * FLOOR_SQUASH,
        angle: a + Math.PI,
        life: 0,
        maxLife: 58,
        dmg: spDmg,
        isCrit,
        col: glow,
        piercing: true,
      });
      spawned++;
    }
  } else if (arch === 'rain') {
    const count = Math.min(7, Math.max(3, profile.count || 3));
    for (let i = 0; i < count; i++) {
      const u = count > 1 ? (i / (count - 1) - 0.5) : 0;
      const hitX = tx + u * 64 + ((i % 2) * 10 - 5);
      const hitY = ty + ((i % 3) - 1) * 18;
      list.push({
        kind: 'special_spell',
        spellKey: spec.spellKey,
        spellName: spec.spellName,
        item: eq,
        spec,
        rainPhase: 'descent',
        rainTargetX: hitX,
        rainTargetY: hitY,
        x: hitX + 36,
        y: hitY - 180,
        vx: -1.0,
        vy: 5.4,
        angle: Math.PI * 0.55,
        explodeRadius: profile.explodeRadius || 68,
        life: 0,
        maxLife: 38 + i * 3,
        delayFrames: i * 4,
        dmg: spDmg,
        isCrit,
        col: glow,
        piercing: true,
      });
      spawned++;
    }
  } else if (arch === 'wolves' || arch === 'summon' || arch === 'roamer') {
    const count = Math.min(4, Math.max(1, profile.count || 3));
    for (let i = 0; i < count; i++) {
      const spread = (i - (count - 1) * 0.5) * 0.44;
      const perpOffset = count > 1 ? (i - (count - 1) * 0.5) * 24 : 0;
      push(targetAngle + spread, profile.speed || 8.0, {
        homing: true,
        bounceLeft: 2,
        maxLife: 105,
        perpOffset,
      });
    }
  } else if (arch === 'fan' || arch === 'sinefan') {
    const count = Math.min(7, Math.max(2, profile.count || 3));
    const spreadSpan = profile.spreadRad || 0.72;
    for (let i = 0; i < count; i++) {
      const off = count > 1 ? ((i / (count - 1) - 0.5) * spreadSpan) : 0;
      const perpOffset = count > 1 ? (i - (count - 1) * 0.5) * 22 : 0;
      push(targetAngle + off, profile.speed || 9.4, {
        loopAmp: arch === 'sinefan' ? (profile.loopAmp || 3.4) : 0,
        loopFreq: profile.loopFreq || 0.25,
        loopPhase: i * 0.9,
        perpOffset,
      });
    }
  } else if (arch === 'zigzag') {
    const count = profile.count || 3;
    for (let i = 0; i < count; i++) {
      const off = (i - (count - 1) * 0.5) * 0.26;
      const perpOffset = count > 1 ? (i - (count - 1) * 0.5) * 26 : 0;
      push(targetAngle + off, profile.speed || 10.8, {
        loopAmp: 5.2,
        loopFreq: 0.44,
        loopPhase: i * 1.4,
        perpOffset,
      });
    }
  } else if (arch === 'bounce') {
    const count = Math.min(4, Math.max(1, profile.count || 2));
    for (let i = 0; i < count; i++) {
      const off = count > 1 ? ((i - (count - 1) * 0.5) * 0.34) : 0;
      const perpOffset = count > 1 ? (i - (count - 1) * 0.5) * 26 : 0;
      push(targetAngle + off, profile.speed || 10.2, {
        bounceLeft: profile.bounceLeft || 3,
        maxLife: 90,
        perpOffset,
      });
    }
  } else if (arch === 'spiral') {
    const count = Math.min(8, Math.max(4, profile.count || 6));
    for (let i = 0; i < count; i++) {
      push(targetAngle + (i * Math.PI * 2) / count, profile.speed || 8.4, {
        loopAmp: 2.8,
        loopFreq: 0.22,
        loopPhase: i * 0.9,
        maxLife: 76,
      });
    }
  } else if (arch === 'passive' || arch === 'aoeAttacker') {
    const bolts = 8;
    for (let i = 0; i < bolts; i++) {
      push(targetAngle + (i / bolts) * Math.PI * 2, 7.8, { maxLife: 62, auraOrigin: true });
    }
  } else if (arch === 'boomerang') {
    const count = profile.count || 1;
    for (let i = 0; i < count; i++) {
      const off = count > 1 ? ((i - (count - 1) * 0.5) * 0.28) : 0;
      const perpOffset = count > 1 ? (i - (count - 1) * 0.5) * 24 : 0;
      push(targetAngle + off, profile.speed || 10.0, {
        boomerangAt: profile.boomerangAtFrame || 26,
        maxLife: 74,
        perpOffset,
      });
    }
  } else if (arch === 'piercing') {
    const count = profile.count || 1;
    for (let i = 0; i < count; i++) {
      const off = count > 1 ? ((i - (count - 1) * 0.5) * 0.16) : 0;
      const perpOffset = count > 1 ? (i - (count - 1) * 0.5) * 20 : 0;
      push(targetAngle + off, profile.speed || 14.0, {
        piercing: true,
        maxLife: 56,
        perpOffset,
      });
    }
  } else {
    push(targetAngle, profile.speed || 11.4, { maxLife: 62 });
  }

  return spawned;
}

/**
 * Steps one Sandbox projectile (homing, bounce, zigzag/sinefan weave, boomerang, spiral, rain)
 * and renders its tailored ASCII sprite / VFX cleanly.
 */
export function stepAndDrawSandboxItemSpellProjectile(ctx, p, opts = {}) {
  if (!p) return false;
  if (p.delayFrames > 0) {
    p.delayFrames--;
    return false;
  }

  p.life = (p.life || 0) + 1;
  p.prevX = p.x;
  p.prevY = p.y;

  if (p.spin) {
    const curA = Math.atan2(p.vy, p.vx) + p.spin;
    const spd = Math.hypot(p.vx, p.vy);
    p.vx = Math.cos(curA) * spd;
    p.vy = Math.sin(curA) * spd;
    p.angle = curA;
  }

  if (p.boomerangAt && p.life === p.boomerangAt) {
    p.vx = -p.vx;
    p.vy = -p.vy;
    p.angle = Math.atan2(p.vy, p.vx);
  }

  if (p.prisonSpire) {
    const cx = opts.targetX ?? p.prisonTargetX;
    const cy = opts.targetY ?? p.prisonTargetY;
    if (cx != null && cy != null) {
      const dx = cx - p.x;
      const dy = cy - p.y;
      const d = Math.hypot(dx, dy) || 1;
      const pullSpd = Math.min(2.2, d * 0.14 + 0.8);
      p.vx = (dx / d) * pullSpd;
      p.vy = (dy / d) * pullSpd;
    }
  } else if (p.homing && opts.targetX != null && opts.targetY != null) {
    const dx = opts.targetX - p.x;
    const dy = opts.targetY - p.y;
    const dist = Math.hypot(dx, dy);
    const desired = Math.atan2(dy, dx);
    const cur = Math.atan2(p.vy, p.vx);
    let diff = desired - cur;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    // Close-range adaptive steering prevents wolves/summons from orbiting outside benchmark hurtbox
    const maxTurn = dist < 175 ? 0.34 : 0.15;
    const next = cur + Math.max(-maxTurn, Math.min(maxTurn, diff));
    const spd = Math.hypot(p.vx, p.vy) || 8.0;
    p.vx = Math.cos(next) * spd;
    p.vy = Math.sin(next) * spd;
    p.angle = next;
  }

  let latX = 0;
  let latY = 0;
  if (p.loopAmp) {
    const cur = Math.atan2(p.vy, p.vx);
    const wave = Math.sin(p.life * (p.loopFreq || 0.28) + (p.loopPhase || 0)) * p.loopAmp;
    latX = -Math.sin(cur) * wave;
    latY = Math.cos(cur) * wave;
  }

  p.x += p.vx + latX;
  p.y += p.vy + latY;

  if (p.bounceLeft > 0 && opts.arenaW && opts.arenaH) {
    const margin = 44;
    let bounced = false;
    if ((p.x <= margin && p.vx < 0) || (p.x >= opts.arenaW - margin && p.vx > 0)) {
      p.vx = -p.vx;
      bounced = true;
    }
    if ((p.y <= margin && p.vy < 0) || (p.y >= opts.arenaH - margin && p.vy > 0)) {
      p.vy = -p.vy;
      bounced = true;
    }
    if (bounced) {
      p.bounceLeft--;
      p.angle = Math.atan2(p.vy, p.vx);
    }
  }

  if (ctx) {
    drawTailoredItemSpellProjectile(ctx, p, p.life, { scaleMul: opts.scaleMul || 1 });
  }
  return true;
}

/**
 * Renders the Special Spell showcase lane inside `KIZUNA_CREATOR_SANDBOX.html`
 * for ANY of the 233 items & ALL 29 special patterns with accurate animated motion.
 */
export function drawSandboxItemShowcaseSpellLane(ctx, layout, item, fi = 0, nowSec = 0) {
  if (!ctx || !item) return null;
  const spec = resolveItemSpellVisualSpec(item);
  const profile = resolveItemSpellExecutionSpec(item.specialSpell?.key || item.id);
  const tNorm = (fi % 16) / 15;
  const { rangeStartX, rangeEndX, rangeMidX, laneSpellY, dummyX } = layout;
  const span = Math.max(80, (rangeEndX - rangeStartX - 36) * 0.86);
  const fIdx = Math.floor(fi / 2) % 3;
  const rows = fIdx === 0 ? spec.rowsA : (fIdx === 1 ? spec.rowsB : spec.rowsC);
  const arch = profile.archetype || spec.archetype;

  const spTitle = item.specialSpell
    ? `SPECIAL SPELL: ${item.specialSpell.name} [${item.specialSpell.pattern || 'single'} · ${item.specialSpell.cooldown || ''}]`
    : `ELEMENTAL SIGNATURE BURST (${(item.element || 'physical').toUpperCase()})`;

  ctx.save();
  ctx.font = '700 10px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  const titleY = laneSpellY - 68;
  const titleW = typeof ctx.measureText === 'function' ? ctx.measureText(spTitle).width : spTitle.length * 6.2;
  if (typeof ctx.fillRect === 'function') {
    ctx.fillStyle = 'rgba(5, 8, 15, 0.86)';
    ctx.fillRect(rangeStartX - 4, titleY - 11, titleW + 8, 15);
  }
  if (typeof ctx.strokeText === 'function') {
    ctx.strokeStyle = '#05080f';
    ctx.lineWidth = 2;
    ctx.strokeText(spTitle, rangeStartX, titleY);
  }
  ctx.fillStyle = spec.coreHex;
  ctx.fillText(spTitle, rangeStartX, titleY);
  ctx.restore();

  if (arch === 'prison') {
    drawAsciiIceCage(ctx, dummyX - 36, laneSpellY + 8, 72, 36, 0.35 + tNorm * 0.65, fi);
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2 + nowSec * 0.3;
      const rr = 82 * (1 - tNorm * 0.28);
      drawAsciiRowsWithBacking(ctx, rows, (dummyX - 36) + Math.cos(a) * rr, (laneSpellY + 8) + Math.sin(a) * rr * FLOOR_SQUASH, 0, 1.0, spec.coreHex, spec.midHex, spec.edgeHex, false);
    }
  } else if (arch === 'ring' || arch === 'burst') {
    const waves = profile.waves || 1;
    for (let w = 0; w < waves; w++) {
      const wNorm = (tNorm + w * 0.38) % 1;
      const radRing = 24 + wNorm * 92;
      drawAsciiElementalNovaRing(ctx, rangeMidX, laneSpellY, radRing, spec.element, fi + w * 5);
      const cnt = 8;
      for (let k = 0; k < cnt; k++) {
        const a = (k / cnt) * Math.PI * 2 + nowSec + w * 0.35;
        drawAsciiRowsWithBacking(
          ctx,
          rows,
          rangeMidX + Math.cos(a) * radRing,
          laneSpellY + Math.sin(a) * radRing * FLOOR_SQUASH,
          a,
          0.95,
          spec.coreHex,
          spec.midHex,
          spec.edgeHex,
          true
        );
      }
    }
  } else if (arch === 'rain') {
    const dropCount = Math.min(4, Math.max(2, Math.round((profile.count || 3) * 0.6)));
    for (let k = 0; k < dropCount; k++) {
      const u = dropCount > 1 ? (k / (dropCount - 1) - 0.5) : 0;
      const tx = dummyX - 50 + u * 84;
      const ty = laneSpellY + 26 + ((k & 1) ? -14 : 12);
      const pNorm = Math.min(1, ((fi + k * 3) % 16) / 14);
      drawAsciiMeteorDescentAndImpact(ctx, tx, ty, 52, pNorm, pNorm > 0.8, Math.max(0, (pNorm - 0.8) / 0.2), fi, {
        element: spec.element,
        floorSquash: FLOOR_SQUASH,
      });
    }
  } else if (arch === 'wolves' || arch === 'summon' || arch === 'roamer') {
    const cnt = Math.min(3, Math.max(1, profile.count || 3));
    for (let k = 0; k < cnt; k++) {
      const prog = (tNorm + k * 0.14) % 1;
      const sx = rangeStartX + span * prog;
      const sy = laneSpellY + 8 + (k - (cnt - 1) * 0.5) * 24 * (1 - prog * 0.45) + Math.sin(prog * Math.PI * 3 + k) * 9;
      drawAsciiRowsWithBacking(ctx, rows, sx, sy, 0, 1.1, spec.coreHex, spec.midHex, spec.edgeHex, true);
    }
  } else if (arch === 'zigzag' || arch === 'bounce') {
    const cnt = arch === 'zigzag' ? 3 : Math.min(3, profile.count || 2);
    for (let k = 0; k < cnt; k++) {
      const prog = (tNorm + k * 0.12) % 1;
      const sx = rangeStartX + span * (arch === 'bounce' && prog > 0.55 ? (1.1 - prog) : prog);
      const sy = laneSpellY + 6 + (arch === 'zigzag'
        ? Math.sin(prog * Math.PI * 6 + k) * 22
        : (k - (cnt - 1) * 0.5) * 24 * Math.cos(prog * Math.PI));
      const ang = arch === 'bounce' && prog > 0.55 ? Math.PI : 0;
      drawAsciiChainLightningBolt(ctx, sx - 28, sy - 8, sx, sy, fi, {
        palette: [spec.coreHex, spec.midHex, spec.edgeHex, spec.trailHex],
      });
      drawAsciiRowsWithBacking(ctx, rows, sx, sy, ang, 1.06, spec.coreHex, spec.midHex, spec.edgeHex, true);
    }
  } else if (arch === 'fan' || arch === 'sinefan') {
    const cnt = Math.min(5, Math.max(3, profile.count || 3));
    for (let k = 0; k < cnt; k++) {
      const u = (k / (cnt - 1)) - 0.5;
      const sx = rangeStartX + span * tNorm;
      const sy = laneSpellY + 6 + u * 64 * tNorm + (arch === 'sinefan' ? Math.sin(tNorm * Math.PI * 4 + k) * 12 : 0);
      drawAsciiRowsWithBacking(ctx, rows, sx, sy, u * 0.45, 1.02, spec.coreHex, spec.midHex, spec.edgeHex, true);
    }
  } else if (arch === 'passive' || arch === 'aoeAttacker') {
    drawAsciiElementalNovaRing(ctx, rangeMidX, laneSpellY, 34 + Math.sin(tNorm * Math.PI * 2) * 18, spec.element, fi);
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + tNorm * Math.PI * 2;
      drawAsciiRowsWithBacking(
        ctx,
        rows,
        rangeMidX + Math.cos(a) * 56,
        laneSpellY + Math.sin(a) * 56 * FLOOR_SQUASH,
        0,
        1.02,
        spec.coreHex,
        spec.midHex,
        spec.edgeHex,
        false
      );
    }
  } else if (arch === 'boomerang') {
    const out = tNorm < 0.5 ? tNorm * 2 : (1 - tNorm) * 2;
    const sx = rangeStartX + span * out;
    const sy = laneSpellY + (tNorm < 0.5 ? -20 : 20) * Math.sin(out * Math.PI);
    drawAsciiRoninIaijutsuSlash(ctx, sx, sy, fi * 0.55, 28, 1.6, fi, {
      coreCol: spec.coreHex,
      steelCol: spec.midHex,
      edgeCol: spec.edgeHex,
      sparkCol: spec.trailHex,
    });
    drawAsciiRowsWithBacking(ctx, rows, sx, sy, fi * 0.55, 1.12, spec.coreHex, spec.midHex, spec.edgeHex, false);
  } else {
    const sx = rangeStartX + span * tNorm;
    const sy = laneSpellY + Math.sin(tNorm * Math.PI * 2) * 12;
    drawAsciiElementalProjectile(ctx, sx, sy, 0, 15, spec.element, item.type || 'Wand', fi);
    drawAsciiRowsWithBacking(ctx, rows, sx, sy, 0, 1.12, spec.coreHex, spec.midHex, spec.edgeHex, true);
  }

  return spec;
}
