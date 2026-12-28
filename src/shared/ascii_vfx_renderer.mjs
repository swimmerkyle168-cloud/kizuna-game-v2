/**
 * KIZUNA / Anvil2D — Pure High-Density Luminous Painterly ASCII VFX Engine
 *
 * Implements the "Lina / Frost 90% Full ASCII Glory" visual standard for all
 * combat projectiles, ground strikes, meteors, blizzards, ice cages, and
 * Cold-Test Studio previews.
 *
 * Architectural rules:
 *  - ZERO flat solid `ctx.arc()` colored circles or MS-Paint stick lines.
 *  - ZERO `ctx.filter` or `ctx.shadowBlur` calls (100% crisp monospace ASCII).
 *  - ZERO per-frame heap allocations (no `.map()`, no temp arrays in hot loops).
 *  - Deterministic multi-octave pseudo-FBM turbulence for organic volumetric flames,
 *    faceted ice crystals, jagged lightning arcs, and glowing magma fissures.
 */

import { FLOOR_SQUASH, HEIGHT_SCALE } from './projection_38deg.mjs';

export const VFX_CLAMPS = Object.freeze({
  MAX_BEAM_CORE_PX: 6,
  MAX_BEAM_SHEATH_PX: 18,
  MAX_BURST_FADE_SEC: 0.35,
});

const MONO_FONT_FAMILY = '"JetBrains Mono", Consolas, monospace';

// Pure directional & geometric ASCII VFX glyph banks (ZERO alphanumeric letter clouds [A-Za-z0-9])
const FIRE_CORE_GLYPHS = ['@', '#', '%', '&', '✦', '*', '▓', '▒', '◈', '❖', '◆', '▲'];
const FIRE_MID_GLYPHS = ['#', '%', '&', '^', '*', '~', '}', '{', '(', ')', '╱', '╲', '>', '<'];
const FIRE_OUTER_GLYPHS = ['^', '~', '*', '+', '/', '\\', '╱', '╲', '>', '<', ';', ':'];
const EMBER_GLYPHS = ['·', '.', '+', '*', '\'', ':', '`', ',', '^', '~'];

const ICE_CORE_GLYPHS = ['◆', '✦', '@', '#', '*', '✧', '◈', '❖', '❄', '◇', '▲'];
const ICE_BODY_GLYPHS = ['◇', '╱', '╲', '┃', '▲', '+', '*', '│', '║', '├', '┤', '┌', '┐'];
const ICE_MIST_GLYPHS = ['*', '+', ':', '·', '.', '`', '\'', ',', '~', ';'];

const LIGHTNING_GLYPHS = ['⚡', '/', '\\', '>', '<', '*', '+', '~', '╱', '╲', '║', '!', '|'];
const VOID_GLYPHS = ['@', '%', '#', '~', '*', '+', ':', '·', '◈', '░', '▒', '≈', '&'];
const HOLY_GLYPHS = ['✦', '✧', '+', '*', '@', '#', ':', '·', '◈', '☀', '※', '¤'];
const POISON_GLYPHS = ['@', '&', '%', '~', '*', ':', '·', '§', '∞', '≈', '◈', '+'];
const STEEL_GLYPHS = ['/', '\\', '=', '-', '>', '<', '*', '+', '·', '╱', '╲', '─', '│', '║'];

const PALETTES = Object.freeze({
  fire: ['#fffef2', '#fef08a', '#fb923c', '#ea580c', '#dc2626', '#7f1d1d'],
  frost: ['#f8fdff', '#e0f2fe', '#7dd3fc', '#38bdf8', '#0284c7', '#1e3a8a'],
  ice: ['#f8fdff', '#e0f2fe', '#7dd3fc', '#38bdf8', '#0284c7', '#1e3a8a'],
  lightning: ['#ffffff', '#fef9c3', '#bae6fd', '#38bdf8', '#6366f1', '#312e81'],
  void: ['#fdf4ff', '#f0abfc', '#c084fc', '#9333ea', '#6b21a8', '#3b0764'],
  arcane: ['#fdf4ff', '#e9d5ff', '#c084fc', '#8b5cf6', '#5b21b6', '#2e1065'],
  holy: ['#fffef5', '#fef08a', '#fde047', '#f59e0b', '#d97706', '#78350f'],
  poison: ['#f7fee7', '#bef264', '#4ade80', '#16a34a', '#15803d', '#14532d'],
  physical: ['#ffffff', '#f1f5f9', '#cbd5e1', '#94a3b8', '#64748b', '#334155'],
});

function fastTurbulence(x, y, t) {
  const n1 = Math.sin(x * 1.73 + t * 4.2) * Math.cos(y * 1.91 - t * 3.1);
  const n2 = Math.sin((x * 3.17 - y * 2.41) + t * 7.6) * 0.5;
  const n3 = Math.cos((x * 5.83 + y * 4.97) - t * 11.4) * 0.25;
  return (n1 + n2 + n3) / 1.75;
}

function resolvePalette(element) {
  const k = String(element || 'fire').toLowerCase();
  if (k.includes('ice') || k.includes('frost') || k.includes('cryo') || k.includes('water')) return PALETTES.frost;
  if (k.includes('light') || k.includes('storm') || k.includes('shock') || k.includes('thunder')) return PALETTES.lightning;
  if (k.includes('void') || k.includes('shadow') || k.includes('dark') || k.includes('chaos') || k.includes('bungee')) return PALETTES.void;
  if (k.includes('arcane') || k.includes('astral') || k.includes('star')) return PALETTES.arcane;
  if (k.includes('holy') || k.includes('gold') || k.includes('solar') || k.includes('radiant')) return PALETTES.holy;
  if (k.includes('poison') || k.includes('venom') || k.includes('jade') || k.includes('acid') || k.includes('nature')) return PALETTES.poison;
  if (k.includes('phys') || k.includes('steel') || k.includes('iron') || k.includes('slash')) return PALETTES.physical;
  return PALETTES.fire;
}

function resolveGlyphBank(element) {
  const k = String(element || 'fire').toLowerCase();
  if (k.includes('ice') || k.includes('frost') || k.includes('cryo')) return ICE_CORE_GLYPHS;
  if (k.includes('light') || k.includes('storm') || k.includes('thunder')) return LIGHTNING_GLYPHS;
  if (k.includes('void') || k.includes('shadow') || k.includes('arcane')) return VOID_GLYPHS;
  if (k.includes('holy') || k.includes('gold') || k.includes('solar')) return HOLY_GLYPHS;
  if (k.includes('poison') || k.includes('venom') || k.includes('jade')) return POISON_GLYPHS;
  if (k.includes('phys') || k.includes('steel') || k.includes('slash')) return STEEL_GLYPHS;
  return FIRE_CORE_GLYPHS;
}

/**
 * Draws a 100% pure luminous painterly ASCII volumetric fireball / elemental comet.
 * Zero flat `ctx.arc()` blobs, zero solid sticks — constructed entirely from a dense
 * directional turbulent ASCII glyph lattice + detached glowing ember sparks.
 */
export function drawAsciiVolumetricFireball(ctx, x, y, angle = 0, radius = 16, tick = 0, opts = null) {
  if (!ctx) return;
  const element = opts?.element || 'fire';
  const pal = resolvePalette(element);
  const coreBank = resolveGlyphBank(element);
  const t = tick * 0.055;
  const r = Math.max(9, Math.min(44, Number(radius) || 16));
  const cosA = Math.cos(angle);
  const sinA = Math.sin(angle);
  const perpX = -sinA;
  const perpY = cosA;
  const step = Math.max(4.6, Math.min(7.5, r * 0.31));
  const fontSize = Math.max(8, Math.round(step * 1.48));
  const tailLen = r * (opts?.tailMult || 4.1);
  const headLen = r * 1.25;
  const halfWidth = r * 1.38;

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // 1. Subtle ground-projected ASCII heat/scorch wake (strictly ASCII glyphs, no flat oval)
  if (opts?.groundOffsetY) {
    const gy = y + opts.groundOffsetY;
    ctx.font = `700 ${Math.max(8, fontSize - 1)}px ${MONO_FONT_FAMILY}`;
    for (let s = 0; s < 14; s++) {
      const u = s / 13;
      const sx = x - cosA * (u * tailLen * 0.88) + Math.sin(s * 2.7 + t) * 4;
      const sy = gy - sinA * (u * tailLen * 0.45) + ((s % 3) - 1) * 4.5;
      ctx.globalAlpha = (1 - u * 0.78) * 0.48;
      ctx.fillStyle = u < 0.35 ? pal[3] : pal[5];
      ctx.fillText(s % 3 === 0 ? '~' : (s % 2 === 0 ? ':' : '.'), sx, sy);
    }
  }

  // 2. Dense directional multi-octave turbulent ASCII combustion plume & incandescent core
  ctx.font = `800 ${fontSize}px ${MONO_FONT_FAMILY}`;
  for (let lx = -tailLen; lx <= headLen; lx += step) {
    // Normalized longitudinal coordinate: 0 at head nose, 1 at tail tip
    const uTail = lx < 0 ? (-lx / tailLen) : 0;
    const uHead = lx > 0 ? (lx / headLen) : 0;
    // Teardrop envelope tapers smoothly along the trailing plume and rounds cleanly at the nose
    const envWidth = lx >= 0
      ? Math.sqrt(Math.max(0, 1 - uHead * uHead)) * r * 1.05
      : Math.pow(Math.max(0, 1 - uTail), 0.72) * halfWidth * (1 + Math.sin(uTail * 5.2 - t * 4.5) * 0.14);

    if (envWidth < step * 0.25) continue;

    // Turbulent whip-sway of the trailing flame wake
    const wakeSway = lx < 0 ? Math.sin(uTail * 6.5 - t * 6.8) * (uTail * r * 0.52) : 0;

    for (let ly = -envWidth - step * 0.4; ly <= envWidth + step * 0.4; ly += step * 0.94) {
      const turb = fastTurbulence(lx * 0.14, ly * 0.16, t);
      const localY = ly + wakeSway;
      const radialDist = lx >= 0
        ? Math.hypot(lx / headLen, ly / (r * 0.98))
        : Math.hypot(uTail * 0.85, ly / Math.max(3, envWidth));

      // Heat field: 1.0 at incandescent center -> 0.0 at turbulent outer tongue tips
      const heat = 1.08 - radialDist * 0.92 + turb * (0.22 + uTail * 0.26) - uTail * 0.38;
      if (heat <= 0.12) continue;

      const wx = x + cosA * lx + perpX * localY;
      const wy = y + sinA * lx + perpY * localY;
      const hashIdx = Math.abs(Math.floor((lx * 13.7 + ly * 7.3 + tick * 0.45)));

      let color;
      let glyph;
      let alpha;

      if (heat > 0.86) {
        color = pal[0];
        glyph = coreBank[hashIdx % coreBank.length];
        alpha = 0.98;
      } else if (heat > 0.68) {
        color = pal[1];
        glyph = coreBank[(hashIdx + 1) % coreBank.length];
        alpha = 0.94;
      } else if (heat > 0.50) {
        const midArr = element === 'fire' ? FIRE_MID_GLYPHS : coreBank;
        color = pal[2];
        glyph = midArr[hashIdx % midArr.length];
        alpha = 0.88;
      } else if (heat > 0.34) {
        const outerArr = element === 'fire' ? FIRE_OUTER_GLYPHS : ICE_BODY_GLYPHS;
        color = pal[3];
        glyph = outerArr[hashIdx % outerArr.length];
        alpha = 0.76;
      } else if (heat > 0.22) {
        color = pal[4];
        glyph = FIRE_OUTER_GLYPHS[(hashIdx + 2) % FIRE_OUTER_GLYPHS.length];
        alpha = 0.60;
      } else {
        color = pal[5];
        glyph = EMBER_GLYPHS[hashIdx % EMBER_GLYPHS.length];
        alpha = 0.44;
      }

      // Tight shape-matched opaque dark ink silhouette backing (#05080f, alpha 0.88) behind core/mid flame cells
      if (heat > 0.34 && typeof ctx.fillRect === 'function') {
        ctx.globalAlpha = 0.88;
        ctx.fillStyle = '#05080f';
        ctx.fillRect(wx - step * 0.56, wy - step * 0.56, step * 1.12, step * 1.12);
      }

      ctx.globalAlpha = alpha;
      ctx.fillStyle = color;
      ctx.fillText(glyph, wx, wy);
    }
  }

  // 3. Detached spiraling ASCII sparks & ember motes shedding off the wake (Lina wing sparkle energy)
  const sparkCount = Math.max(10, Math.round(r * 0.75));
  ctx.font = `700 ${Math.max(8, fontSize - 2)}px ${MONO_FONT_FAMILY}`;
  for (let e = 0; e < sparkCount; e++) {
    const phase = (tick * 0.028 + e * 0.137) % 1;
    const distBack = r * 0.3 + phase * (tailLen * 1.18);
    const spreadY = Math.sin(e * 4.71 + tick * 0.12) * (r * (0.65 + phase * 1.15));
    const liftY = -phase * r * 0.62;
    const ex = x - cosA * distBack + perpX * spreadY;
    const ey = y - sinA * distBack + perpY * spreadY + liftY;
    ctx.globalAlpha = Math.max(0.18, (1 - phase) * 0.92);
    ctx.fillStyle = phase < 0.32 ? pal[0] : (phase < 0.68 ? pal[1] : pal[2]);
    ctx.fillText(EMBER_GLYPHS[(e + Math.floor(tick * 0.25)) % EMBER_GLYPHS.length], ex, ey);
  }

  ctx.restore();
}

/**
 * Draws a 100% pure luminous ASCII Meteor Descent & Crater Impact (Diablo II / PoE2 standard).
 * Zero flat `ctx.arc` boulders, zero solid thick orange sticks.
 */
export function drawAsciiMeteorDescentAndImpact(
  ctx,
  tx,
  ty,
  radius = 74,
  prog = 0.5,
  isImpact = false,
  postT = 0,
  tick = 0,
  opts = null
) {
  if (!ctx) return;
  const r = Math.max(24, Number(radius) || 74);
  const sq = Number(opts?.floorSquash) || FLOOR_SQUASH;
  const startWz = Number(opts?.startWz) || 320;
  const driftX = Number(opts?.driftX) || 74;
  const pal = resolvePalette(opts?.element || 'fire');
  const t = tick * 0.06;

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (!isImpact) {
    const p = Math.max(0, Math.min(1, prog));

    // 1. Foreshortened 38-deg ground telegraph built from crisp projected ASCII rune ticks + subtle ring
    ctx.strokeStyle = p > 0.72 ? 'rgba(254, 240, 138, 0.85)' : 'rgba(251, 146, 60, 0.64)';
    ctx.lineWidth = p > 0.72 ? 2.0 : 1.4;
    ctx.beginPath();
    ctx.ellipse(tx, ty, r, r * sq, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Converging lock-on ASCII perimeter ticks
    const innerR = Math.max(8, r * (1 - p * 0.86));
    ctx.font = '800 10px "JetBrains Mono", Consolas, monospace';
    const ringTicks = 20;
    for (let i = 0; i < ringTicks; i++) {
      const a = (Math.PI * 2 * i) / ringTicks + t * 0.35;
      const rx = tx + Math.cos(a) * r;
      const ry = ty + Math.sin(a) * r * sq;
      ctx.globalAlpha = 0.45 + p * 0.48;
      ctx.fillStyle = (i % 4 === 0 || p > 0.75) ? pal[1] : pal[3];
      ctx.fillText(i % 2 === 0 ? '+' : ':', rx, ry);

      if (i % 2 === 0) {
        const ix = tx + Math.cos(a - t * 0.7) * innerR;
        const iy = ty + Math.sin(a - t * 0.7) * innerR * sq;
        ctx.globalAlpha = 0.55 + p * 0.42;
        ctx.fillStyle = p > 0.65 ? pal[0] : pal[2];
        ctx.fillText(p > 0.72 ? '*' : '~', ix, iy);
      }
    }

    // Growing dark ASCII ground-contact shadow cluster as meteor approaches impact
    const shR = 8 + p * Math.min(34, r * 0.44);
    for (let gx = -shR; gx <= shR; gx += 7) {
      for (let gy = -shR * sq; gy <= shR * sq; gy += 6) {
        const nd = Math.hypot(gx / shR, gy / Math.max(3, shR * sq));
        if (nd > 1) continue;
        ctx.globalAlpha = (1 - nd) * (0.30 + p * 0.45);
        ctx.fillStyle = '#09060c';
        ctx.fillText(nd < 0.45 ? '#' : '=', tx + gx, ty + gy);
      }
    }

    // 2. Descending blazing ASCII meteor comet: wz(t) = (1 - p) * startWz
    const curWz = (1 - p) * startWz;
    const mx = tx + (1 - p) * driftX;
    const my = ty - curWz * HEIGHT_SCALE;
    const moveAngle = Math.atan2(ty - my, tx - mx);
    const cosA = Math.cos(moveAngle);
    const sinA = Math.sin(moveAngle);
    const perpX = -sinA;
    const perpY = cosA;

    // Sweeping turbulent volumetric ASCII fire tail streaming behind the meteor
    const meteorR = Math.max(14, Math.min(26, r * 0.28));
    drawAsciiVolumetricFireball(ctx, mx, my, moveAngle, meteorR, tick, {
      element: opts?.element || 'fire',
      tailMult: 4.8,
    });

    // Craggy obsidian-magma ASCII boulder crust inlaid inside the leading incandescent bow shock
    ctx.font = '900 10px "JetBrains Mono", Consolas, monospace';
    const rockStep = 5.4;
    for (let rx = -meteorR * 0.85; rx <= meteorR * 0.85; rx += rockStep) {
      for (let ry = -meteorR * 0.85; ry <= meteorR * 0.85; ry += rockStep) {
        const crag = fastTurbulence(rx * 0.25, ry * 0.25, 0.8) * 0.24;
        const d = Math.hypot(rx, ry) / meteorR + crag;
        if (d > 0.84) continue;
        const px = mx + cosA * rx + perpX * ry;
        const py = my + sinA * rx + perpY * ry;
        const vein = Math.abs(Math.sin(rx * 0.42 + ry * 0.35));
        const isLeadingNose = rx > meteorR * 0.24;
        ctx.globalAlpha = 0.96;
        if (isLeadingNose) {
          ctx.fillStyle = pal[0];
          ctx.fillText('@', px, py);
        } else if (vein < 0.24) {
          // Glowing magma fissure veins inside the jagged stone
          ctx.fillStyle = pal[1];
          ctx.fillText('%', px, py);
        } else {
          // Charred obsidian-basalt crust glyphs
          ctx.fillStyle = d < 0.45 ? '#57534e' : '#7c2d12';
          ctx.fillText(d < 0.45 ? '▓' : '#', px, py);
        }
      }
    }
  } else {
    // 3. Post-impact pure-ASCII scorching crater, magma cracks, expanding shockwave & rising flame columns
    // Clamp burst fade tail strictly <= 0.35s when opts.burstDurationSec is supplied
    const rawPostT = Number.isFinite(opts?.burstElapsedSec)
      ? opts.burstElapsedSec / Math.max(0.05, Math.min(VFX_CLAMPS.MAX_BURST_FADE_SEC, Number(opts?.burstDurationSec) || VFX_CLAMPS.MAX_BURST_FADE_SEC))
      : postT;
    const clampedPostT = Math.max(0, Math.min(1, rawPostT));
    const fade = Math.max(0, 1 - clampedPostT);

    // Expanding incandescent ASCII shockwave ring in early impact frames
    if (clampedPostT < 0.36) {
      const blastT = clampedPostT / 0.36;
      const bR = r * (0.32 + blastT * 0.86);
      const count = 28;
      ctx.font = '800 11px "JetBrains Mono", Consolas, monospace';
      for (let i = 0; i < count; i++) {
        const a = (Math.PI * 2 * i) / count + blastT * 0.4;
        const sx = tx + Math.cos(a) * bR;
        const sy = ty + Math.sin(a) * bR * sq;
        ctx.globalAlpha = (1 - blastT) * 0.96;
        ctx.fillStyle = blastT < 0.4 ? pal[0] : (i % 2 === 0 ? pal[1] : pal[2]);
        ctx.fillText(i % 3 === 0 ? '✦' : (i % 2 === 0 ? '*' : '#'), sx, sy);
      }
    }

    // Radial charred obsidian + glowing molten magma ASCII fissure spokes
    ctx.font = '800 10px "JetBrains Mono", Consolas, monospace';
    const spokes = 10;
    for (let sp = 0; sp < spokes; sp++) {
      const a = (Math.PI * 2 * sp) / spokes + (sp % 2) * 0.14;
      for (let st = 1; st <= 6; st++) {
        const u = st / 6;
        const wobble = Math.sin(sp * 3.1 + st * 2.2) * 0.12;
        const fx = tx + Math.cos(a + wobble) * (r * u * 0.96);
        const fy = ty + Math.sin(a + wobble) * (r * u * 0.96) * sq;
        ctx.globalAlpha = fade * (0.92 - u * 0.45);
        ctx.fillStyle = u < 0.38 ? pal[0] : (u < 0.70 ? pal[2] : pal[4]);
        ctx.fillText(u < 0.4 ? '#' : (u < 0.75 ? '~' : ':'), fx, fy);
      }
    }

    // Scorched crater perimeter ASCII ring
    const rimCount = 24;
    for (let i = 0; i < rimCount; i++) {
      const a = (Math.PI * 2 * i) / rimCount;
      const rx = tx + Math.cos(a) * r;
      const ry = ty + Math.sin(a) * r * sq;
      ctx.globalAlpha = fade * 0.78;
      ctx.fillStyle = i % 3 === 0 ? pal[2] : pal[5];
      ctx.fillText(i % 2 === 0 ? '#' : '^', rx, ry);
    }

    // Multi-tier rising volumetric ASCII flame columns licking upward from the crater
    const colCount = 14;
    ctx.font = '800 11px "JetBrains Mono", Consolas, monospace';
    for (let c = 0; c < colCount; c++) {
      const a = (Math.PI * 2 * c) / colCount + 0.25;
      const distC = r * (0.18 + (c % 3) * 0.26);
      const baseX = tx + Math.cos(a) * distC;
      const baseY = ty + Math.sin(a) * distC * sq;
      const colH = (26 + (c % 4) * 11) * fade;
      for (let h = 0; h < 5; h++) {
        const hu = h / 4;
        const lift = ((tick * 1.15 + c * 7 + h * 6) % Math.max(12, colH + 10));
        const sway = Math.sin(t * 2.8 + c * 1.9 + h) * (3 + hu * 5);
        ctx.globalAlpha = fade * Math.max(0.18, 0.95 - hu * 0.65);
        ctx.fillStyle = h === 0 ? pal[0] : (h === 1 ? pal[1] : (h === 2 ? pal[2] : pal[4]));
        ctx.fillText(
          h < 2 ? FIRE_CORE_GLYPHS[(c + h + Math.floor(tick * 0.25)) % FIRE_CORE_GLYPHS.length]
            : FIRE_OUTER_GLYPHS[(c + h) % FIRE_OUTER_GLYPHS.length],
          baseX + sway,
          baseY - lift
        );
      }
    }

    // Incandescent seared ember kanji core
    ctx.globalAlpha = fade * 0.92;
    ctx.fillStyle = pal[1];
    ctx.font = '900 20px serif';
    ctx.fillText('火', tx, ty);
  }

  ctx.restore();
}

/**
 * Draws a 100% pure luminous ASCII Blizzard Storm Canopy + falling crystalline shards + ground frost shatter.
 */
export function drawAsciiBlizzardStorm(ctx, cx, cy, radius = 110, tick = 0, opts = null) {
  if (!ctx) return;
  const pal = PALETTES.frost;
  const sq = Number(opts?.floorSquash) || FLOOR_SQUASH;
  const cloudH = Number(opts?.cloudHeight) || 125;
  const t = tick * 0.05;

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // 1. Ground frost glyph boundary ring (pure ASCII)
  ctx.font = '700 10px "JetBrains Mono", Consolas, monospace';
  const rimPts = 26;
  for (let i = 0; i < rimPts; i++) {
    const a = (Math.PI * 2 * i) / rimPts + t * 0.15;
    ctx.globalAlpha = 0.65;
    ctx.fillStyle = i % 3 === 0 ? pal[1] : pal[3];
    ctx.fillText(i % 2 === 0 ? '✦' : ':', cx + Math.cos(a) * radius, cy + Math.sin(a) * radius * sq);
  }

  // 2. Dense layered overhead ASCII storm cloud canopy
  const cloudY = cy - cloudH;
  ctx.font = '800 11px "JetBrains Mono", Consolas, monospace';
  for (let gx = -radius * 0.96; gx <= radius * 0.96; gx += 8.5) {
    for (let gy = -24; gy <= 20; gy += 8) {
      const nd = Math.hypot(gx / (radius * 0.98), gy / 24);
      const turb = fastTurbulence(gx * 0.08, gy * 0.12, t * 0.55);
      const density = 1.0 - nd + turb * 0.34;
      if (density < 0.22) continue;
      ctx.globalAlpha = Math.min(0.92, density * 0.85);
      ctx.fillStyle = density > 0.72 ? pal[2] : (density > 0.48 ? pal[4] : pal[5]);
      const ch = density > 0.72 ? '@' : (density > 0.48 ? '#' : '~');
      ctx.fillText(ch, cx + gx + Math.sin(t + gy * 0.1) * 4, cloudY + gy);
    }
  }

  // 3. Angled falling faceted crystalline ASCII ice spears + micro-shatter bursts
  const shardCount = 24;
  ctx.font = '800 11px "JetBrains Mono", Consolas, monospace';
  for (let i = 0; i < shardCount; i++) {
    const p = (tick * 0.026 + i * 0.091) % 1;
    const lane = ((i * 53) % 100) / 100 - 0.5;
    const sx = cx + lane * radius * 1.72 - p * 22;
    const targetY = cy + (((i * 29) % 100) / 100 - 0.5) * radius * sq * 1.3;
    const sy = cloudY + 14 + p * (targetY - (cloudY + 14));
    if (p < 0.84) {
      ctx.globalAlpha = 0.92;
      ctx.fillStyle = i % 3 === 0 ? pal[0] : (i % 2 === 0 ? pal[1] : pal[2]);
      ctx.fillText(i % 3 === 0 ? '◆' : '╱', sx, sy);
      ctx.globalAlpha = 0.52;
      ctx.fillStyle = pal[3];
      ctx.fillText(':', sx + 5, sy - 9);
    } else {
      const k = (p - 0.84) / 0.16;
      const burstR = 4 + k * 14;
      ctx.globalAlpha = (1 - k) * 0.95;
      for (let b = 0; b < 5; b++) {
        const ba = (Math.PI * 2 * b) / 5 + i;
        ctx.fillStyle = b % 2 === 0 ? pal[0] : pal[2];
        ctx.fillText(b % 2 === 0 ? '✦' : '·', sx + Math.cos(ba) * burstR, targetY + Math.sin(ba) * burstR * sq);
      }
    }
  }

  ctx.restore();
}

/**
 * Draws sculpted multi-row faceted ASCII Ice Cage spires with crisp escape gaps.
 */
export function drawAsciiIceCage(ctx, cx, cy, rx = 86, ry = 46, rise = 1, tick = 0) {
  if (!ctx) return;
  const pal = PALETTES.frost;
  const rRise = Math.max(0.2, Math.min(1, rise));

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 10px "JetBrains Mono", Consolas, monospace';

  for (let g = 0; g < 3; g++) {
    const a0 = (Math.PI * 2 * g) / 3 + 0.36;
    const a1 = (Math.PI * 2 * (g + 1)) / 3 - 0.36;
    const spireCount = 7;
    for (let s = 0; s <= spireCount; s++) {
      const u = s / spireCount;
      const a = a0 + (a1 - a0) * u;
      const px = cx + Math.cos(a) * rx;
      const py = cy + Math.sin(a) * ry;
      const spireH = (26 + ((s + g) % 3) * 10) * rRise;
      const rows = Math.max(3, Math.round(spireH / 7));

      // Ground frost base glyphs
      ctx.globalAlpha = 0.72;
      ctx.fillStyle = pal[3];
      ctx.fillText('~', px - 5, py + 2);
      ctx.fillText('~', px + 5, py + 2);

      // Multi-row faceted ASCII ice crystal spire
      for (let row = 0; row < rows; row++) {
        const ru = row / Math.max(1, rows - 1);
        const sy = py - row * 7;
        ctx.globalAlpha = 0.96;
        if (row === rows - 1) {
          ctx.fillStyle = pal[0];
          ctx.fillText('▲', px, sy);
        } else if (row === rows - 2) {
          ctx.fillStyle = pal[1];
          ctx.fillText('◆', px, sy);
        } else {
          ctx.fillStyle = pal[2];
          ctx.fillText('▓', px, sy);
          ctx.fillStyle = pal[0];
          ctx.fillText('╱', px - 5, sy);
          ctx.fillStyle = pal[4];
          ctx.fillText('╲', px + 5, sy);
        }
      }
      // Subtle crystalline glint on alternating spires
      if ((s + Math.floor(tick * 0.08)) % 4 === 0) {
        ctx.globalAlpha = 0.92;
        ctx.fillStyle = pal[0];
        ctx.fillText('✦', px + 2, py - spireH - 4);
      }
    }
  }

  ctx.restore();
}

/**
 * Unified pure-ASCII elemental projectile renderer for live combat & sandbox previews.
 * Dispatches Fire, Frost/Ice, Lightning, Void/Arcane, Holy, Poison, and Steel Sword Waves.
 */
export function drawAsciiElementalProjectile(ctx, x, y, angle = 0, radius = 14, element = 'fire', weaponType = 'wand', tick = 0, opts = null) {
  if (!ctx) return;
  const el = String(element || 'fire').toLowerCase();
  const wt = String(weaponType || '').toLowerCase();

  // Sword/blade wave crescent: dense multi-tone luminous curved ASCII slash arc
  if (wt === 'sword' || wt === 'greatsword' || wt === 'blade' || wt === 'katana') {
    const pal = resolvePalette(el === 'physical' ? 'physical' : el);
    const r = Math.max(14, radius * 1.45);
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);
    const perpX = -sinA;
    const perpY = cosA;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '800 11px "JetBrains Mono", Consolas, monospace';
    for (let i = -8; i <= 8; i++) {
      const u = i / 8;
      const arcAng = u * 1.08;
      const lx = Math.cos(arcAng) * r - r * 0.45;
      const ly = Math.sin(arcAng) * r * 1.15;
      for (let layer = 0; layer < 3; layer++) {
        const ox = lx - layer * 6.5;
        const wx = x + cosA * ox + perpX * ly;
        const wy = y + sinA * ox + perpY * ly;
        ctx.globalAlpha = Math.max(0.25, (1 - Math.abs(u) * 0.55) * (1 - layer * 0.28));
        ctx.fillStyle = layer === 0 ? pal[0] : (layer === 1 ? pal[1] : pal[3]);
        ctx.fillText(layer === 0 ? (Math.abs(u) < 0.25 ? '✦' : '/') : (layer === 1 ? '=' : '~'), wx, wy);
      }
    }
    ctx.restore();
    return;
  }

  // Lightning bolt: jagged multi-branch high-voltage luminous ASCII arc
  if (el.includes('light') || el.includes('storm') || el.includes('thunder') || el.includes('shock')) {
    const pal = PALETTES.lightning;
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);
    const perpX = -sinA;
    const perpY = cosA;
    const r = Math.max(12, radius);
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '800 11px "JetBrains Mono", Consolas, monospace';
    for (let s = -8; s <= 2; s++) {
      const lx = s * (r * 0.55);
      const zig = Math.sin(s * 2.9 + tick * 0.9) * (r * 0.55);
      const wx = x + cosA * lx + perpX * zig;
      const wy = y + sinA * lx + perpY * zig;
      ctx.globalAlpha = 0.95;
      ctx.fillStyle = s >= 0 ? pal[0] : (s >= -3 ? pal[1] : pal[3]);
      ctx.fillText(s >= 0 ? '✦' : (s % 2 === 0 ? '/' : '\\'), wx, wy);
      ctx.globalAlpha = 0.52;
      ctx.fillStyle = pal[2];
      ctx.fillText(':', wx + perpX * 6, wy + perpY * 6);
    }
    ctx.restore();
    return;
  }

  // Default & Elemental Fire / Frost / Void / Arcane / Holy / Poison: full volumetric ASCII plume!
  drawAsciiVolumetricFireball(ctx, x, y, angle, radius, tick, {
    element: el,
    tailMult: opts?.tailMult || (el.includes('ice') || el.includes('frost') ? 3.4 : 4.1),
    groundOffsetY: opts?.groundOffsetY || 0,
  });
}

const _BUNGEE_GLYPHS = ['~', '=', '≈', '∼', ':', '✦'];
const _RONIN_BLADE_GLYPHS = ['━', '═', '╱', '╲', '✦', '·'];
const _CHAIN_LINK_GLYPHS = ['[=]', '◈', '═', '⟋', '─'];
const _LIGHTNING_GLYPHS = ['/', '\\', '✦', '*', '⚡', ':'];

/**
 * Pure Luminous Painterly ASCII Isoka Bungee Gum Tether.
 * Elastic twin harmonic Nen strands with tension waves, pinch knots & specular beads.
 * Zero ctx.arc(), zero ctx.filter, zero heap allocations.
 */
export function drawAsciiBungeeGumTether(ctx, x0, y0, x1, y1, tick = 0, opts = null) {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const dist = Math.hypot(dx, dy);
  if (dist < 2) return;
  const nx = -dy / dist;
  const ny = dx / dist;
  const coreCol = opts?.coreCol || '#fff1f2';
  const mainCol = opts?.mainCol || '#f472b6';
  const glowCol = opts?.glowCol || '#be185d';
  const amp = Number.isFinite(opts?.amp) ? opts.amp : Math.min(8, 2.5 + dist * 0.015);
  const steps = Math.max(8, Math.min(40, Math.round(dist / 9)));
  const phase = tick * 0.28;

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 11px "JetBrains Mono", Consolas, monospace';

  // Outer magenta ASCII aura envelope
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const env = Math.sin(u * Math.PI);
    const wave = env * Math.sin(phase + u * 9.5) * amp;
    const bx = x0 + dx * u + nx * wave;
    const by = y0 + dy * u + ny * wave;
    if ((i & 1) === 0) {
      ctx.globalAlpha = 0.34;
      ctx.fillStyle = glowCol;
      ctx.fillText('░', bx + nx * 5, by + ny * 5);
      ctx.fillText('░', bx - nx * 5, by - ny * 5);
    }
    // Twin elastic braided strands
    const spread = (2.8 + env * 2.2) * Math.cos(u * 12 + phase * 0.8);
    ctx.globalAlpha = 0.90;
    ctx.fillStyle = mainCol;
    ctx.fillText(_BUNGEE_GLYPHS[(i + Math.floor(tick * 0.25)) % 4], bx + nx * spread, by + ny * spread);
    ctx.globalAlpha = 0.96;
    ctx.fillStyle = coreCol;
    ctx.fillText((i % 5 === 0) ? '✦' : '=', bx - nx * (spread * 0.72), by - ny * (spread * 0.72));
  }
  ctx.restore();
}

/**
 * Pure Luminous Painterly ASCII Ronin Iaijutsu Crescent Slash.
 * Layered forged-steel cutting arc with razor edge glints & velocity trailing streaks.
 * Zero ctx.arc(), zero ctx.filter, zero heap allocations.
 */
export function drawAsciiRoninIaijutsuSlash(ctx, cx, cy, angle = 0, radius = 70, sweepSpan = 1.45, tick = 0, opts = null) {
  const rBase = Math.max(18, Number(radius) || 70);
  const span = Math.max(0.35, Number(sweepSpan) || 1.45);
  const coreCol = opts?.coreCol || '#f8fafc';
  const steelCol = opts?.steelCol || '#cbd5e1';
  const edgeCol = opts?.edgeCol || '#38bdf8';
  const sparkCol = opts?.sparkCol || '#fef08a';
  const segs = Math.max(12, Math.min(34, Math.round(rBase * span * 0.28)));

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 11px "JetBrains Mono", Consolas, monospace';

  for (let i = 0; i <= segs; i++) {
    const u = i / segs; // 0 = tail, 1 = leading blade tip
    const ang = angle - span * (1 - u);
    const ca = Math.cos(ang);
    const sa = Math.sin(ang);
    const taper = Math.sin(u * Math.PI * 0.85);
    const isTip = i >= segs - 2;
    const slashGlyph = isTip ? '✦' : (Math.abs(sa) > 0.68 ? (ca * sa > 0 ? '╲' : '╱') : '═');

    // Outer steel wake
    ctx.globalAlpha = Math.max(0.16, u * 0.42);
    ctx.fillStyle = steelCol;
    ctx.fillText('·', cx + ca * (rBase + 8 * taper), cy + sa * (rBase + 8 * taper));
    ctx.fillText('~', cx + ca * (rBase - 11 * taper), cy + sa * (rBase - 11 * taper));

    // Mid cutting crescent
    ctx.globalAlpha = Math.max(0.35, u * 0.84);
    ctx.fillStyle = u > 0.65 ? edgeCol : steelCol;
    ctx.fillText(_RONIN_BLADE_GLYPHS[i % 4], cx + ca * (rBase - 2), cy + sa * (rBase - 2));

    // Razor incandescent leading edge
    ctx.globalAlpha = Math.min(1, 0.45 + u * 0.55);
    ctx.fillStyle = isTip ? sparkCol : coreCol;
    ctx.fillText(slashGlyph, cx + ca * (rBase + 3), cy + sa * (rBase + 3));
  }

  // Edge spark burst at tip
  const tipX = cx + Math.cos(angle) * (rBase + 3);
  const tipY = cy + Math.sin(angle) * (rBase + 3);
  const shimmer = Math.sin(tick * 0.8) * 3;
  ctx.globalAlpha = 0.95;
  ctx.fillStyle = sparkCol;
  ctx.fillText('✦', tipX, tipY);
  ctx.fillStyle = edgeCol;
  ctx.fillText('+', tipX - Math.cos(angle) * 14 + shimmer * 0.4, tipY - Math.sin(angle) * 14 - 6);
  ctx.restore();
}

/**
 * Pure Luminous Painterly ASCII Brinebeard Hook & Articulated Iron Chain.
 * Forged alternating ASCII links + sculpted crescent iron anchor head + sea spray.
 * Zero ctx.arc(), zero ctx.filter, zero heap allocations.
 */
export function drawAsciiBrinebeardHookChain(ctx, x0, y0, x1, y1, tick = 0, opts = null) {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const dist = Math.hypot(dx, dy);
  if (dist < 4) return;
  const ux = dx / dist;
  const uy = dy / dist;
  const nx = -uy;
  const ny = ux;
  const ironDark = opts?.ironDark || '#64748b';
  const ironLight = opts?.ironLight || '#e2e8f0';
  const sprayCol = opts?.sprayCol || '#38bdf8';
  const links = Math.max(3, Math.min(36, Math.floor(dist / 13)));

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 11px "JetBrains Mono", Consolas, monospace';

  for (let i = 1; i < links; i++) {
    const u = i / links;
    const slack = Math.sin(u * Math.PI) * Math.sin(tick * 0.18 + u * 6) * 2.2;
    const lx = x0 + dx * u + nx * slack;
    const ly = y0 + dy * u + ny * slack;
    const isAlt = (i & 1) === 1;
    ctx.globalAlpha = 0.94;
    ctx.fillStyle = isAlt ? ironLight : ironDark;
    ctx.fillText(isAlt ? '[=]' : 'o', lx, ly);
    if ((i % 4) === 0) {
      ctx.globalAlpha = 0.42;
      ctx.fillStyle = sprayCol;
      ctx.fillText('·', lx + nx * 6, ly + ny * 6);
    }
  }

  // Sculpted iron anchor head (flukes + shank + tip barbs — pure ASCII!)
  if (opts?.drawHead !== false) {
    ctx.fillStyle = ironLight;
    ctx.globalAlpha = 1.0;
    ctx.fillText('═', x1 - ux * 6, y1 - uy * 6);
    ctx.fillText('╬', x1 + ux * 2, y1 + uy * 2);
    ctx.fillText('╱', x1 + ux * 6 + nx * 8, y1 + uy * 6 + ny * 8);
    ctx.fillText('╲', x1 + ux * 6 - nx * 8, y1 + uy * 6 - ny * 8);
    ctx.fillText('▲', x1 - ux * 1 + nx * 13, y1 - uy * 1 + ny * 13);
    ctx.fillText('▼', x1 - ux * 1 - nx * 13, y1 - uy * 1 - ny * 13);
    ctx.fillStyle = sprayCol;
    ctx.globalAlpha = 0.85;
    ctx.fillText('*', x1 + ux * 12, y1 + uy * 12);
  }
  ctx.restore();
}

/**
 * Pure Luminous Painterly ASCII Elemental Nova Wavefront Ring.
 * Expanding 38°-squashed shockwave ring composed solely of element-matched ASCII marks.
 * Zero ctx.arc(), zero ctx.filter, zero heap allocations.
 */
export function drawAsciiElementalNovaRing(ctx, cx, cy, radius = 64, element = 'fire', tick = 0, opts = null) {
  const el = String(element || 'fire').toLowerCase();
  const pal = el.includes('ice') || el.includes('frost')
    ? PALETTES.frost
    : (el.includes('light') || el.includes('shock') ? PALETTES.lightning : (el.includes('arcane') || el.includes('void') ? PALETTES.arcane : PALETTES.fire));
  const glyphs = el.includes('ice') || el.includes('frost')
    ? ['◇', '◊', '*', '+', '╱', '╲']
    : (el.includes('light') ? ['⚡', '*', '✦', '/', '\\', ':'] : ['*', '@', '^', '~', '✦', '░']);
  const squashY = Number.isFinite(opts?.squashY) ? opts.squashY : 0.6157;
  const r = Math.max(10, Number(radius) || 64);
  const count = Math.max(14, Math.min(54, Math.round(r * 0.48)));

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 11px "JetBrains Mono", Consolas, monospace';
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + tick * 0.03;
    const rx = cx + Math.cos(a) * r;
    const ry = cy + Math.sin(a) * r * squashY;
    ctx.globalAlpha = 0.88;
    ctx.fillStyle = (i % 3 === 0) ? pal[0] : ((i % 2 === 0) ? pal[1] : pal[2]);
    ctx.fillText(glyphs[(i + Math.floor(tick * 0.2)) % glyphs.length], rx, ry);
    if ((i & 1) === 0) {
      ctx.globalAlpha = 0.44;
      ctx.fillStyle = pal[3];
      ctx.fillText('·', cx + Math.cos(a) * (r * 0.84), cy + Math.sin(a) * (r * 0.84) * squashY);
    }
  }
  ctx.restore();
}

/**
 * Pure Luminous Painterly ASCII Chain Lightning Arc.
 * Deterministic jagged ionized bolt connecting two points with hot core & forks.
 * Zero ctx.arc(), zero ctx.filter, zero heap allocations.
 */
export function drawAsciiChainLightningBolt(ctx, x0, y0, x1, y1, tick = 0, opts = null) {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const dist = Math.hypot(dx, dy);
  if (dist < 4) return;
  const nx = -dy / dist;
  const ny = dx / dist;
  const pal = opts?.palette || PALETTES.lightning;
  const segs = Math.max(6, Math.min(28, Math.round(dist / 12)));
  const amp = Math.min(18, Math.max(5, dist * 0.08));
  const phase = Math.floor(tick * 0.45);

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 11px "JetBrains Mono", Consolas, monospace';

  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    const env = Math.sin(u * Math.PI);
    const jig = Math.sin(i * 3.1 + phase * 1.7) * Math.cos(i * 1.9 - phase * 0.9) * amp * env;
    const bx = x0 + dx * u + nx * jig;
    const by = y0 + dy * u + ny * jig;
    ctx.globalAlpha = 0.42;
    ctx.fillStyle = pal[3];
    ctx.fillText(':', bx + nx * 6, by + ny * 6);
    ctx.fillText(':', bx - nx * 6, by - ny * 6);
    ctx.globalAlpha = 0.96;
    ctx.fillStyle = (i % 3 === 0) ? pal[0] : pal[1];
    ctx.fillText(_LIGHTNING_GLYPHS[(i + phase) % 4], bx, by);
    if (env > 0.5 && (i % 5) === 2) {
      const side = (i & 1) ? 1 : -1;
      ctx.globalAlpha = 0.65;
      ctx.fillStyle = pal[2];
      ctx.fillText(side > 0 ? '/' : '\\', bx + nx * side * 12, by + ny * side * 12);
    }
  }
  ctx.restore();
}

/**
 * Pure Luminous ASCII Sky-Beam Strike.
 * Enforces VFX_CLAMPS: white core <= 6px, bounded color sheath <= 18px,
 * concentric 38°-squashed ground impact rings, and burst fade tail <= 0.35s.
 * Zero ctx.arc(), zero ctx.shadowBlur, zero ctx.filter.
 */
export function drawAsciiSkyBeamStrike(ctx, x, y, progress = 0.5, opts = null) {
  if (!ctx) return;
  const p = Math.max(0, Math.min(1, Number(progress) || 0));
  const rawCore = Number(opts?.corePx) || 5;
  const rawSheath = Number(opts?.sheathPx) || 16;
  const coreHalfW = Math.min(VFX_CLAMPS.MAX_BEAM_CORE_PX, Math.max(1, rawCore)) * 0.5;
  const sheathHalfW = Math.min(VFX_CLAMPS.MAX_BEAM_SHEATH_PX, Math.max(coreHalfW * 2, rawSheath)) * 0.5;
  const beamHeight = Math.max(120, Math.min(540, Number(opts?.heightPx) || 340));
  const fadeSec = Math.min(VFX_CLAMPS.MAX_BURST_FADE_SEC, Math.max(0.05, Number(opts?.burstFadeSec) || VFX_CLAMPS.MAX_BURST_FADE_SEC));
  const elapsedFade = Number.isFinite(opts?.burstElapsedSec)
    ? Math.max(0, Math.min(1, opts.burstElapsedSec / fadeSec))
    : Math.max(0, (p - 0.65) / 0.35);
  const alpha = Math.max(0, p <= 0.65 ? (0.45 + (p / 0.65) * 0.55) : (1 - elapsedFade));
  if (alpha <= 0.01) return;

  const pal = resolvePalette(opts?.element || 'frost');
  const sq = Number(opts?.floorSquash) || FLOOR_SQUASH;
  const tick = Number(opts?.tick) || 0;
  const stepY = 12;

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // 1. Bounded outer color sheath (strictly <= 18px total width)
  ctx.fillStyle = pal[3];
  ctx.globalAlpha = alpha * 0.36;
  ctx.fillRect(x - sheathHalfW, y - beamHeight, sheathHalfW * 2, beamHeight);

  // 2. Clamped white spine core (strictly <= 6px total width)
  ctx.fillStyle = '#ffffff';
  ctx.globalAlpha = alpha * 0.92;
  ctx.fillRect(x - coreHalfW, y - beamHeight, coreHalfW * 2, beamHeight);

  // 3. Ascending/descending pure-ASCII energy glyphs strictly inside sheath bounds
  ctx.font = `800 10px ${MONO_FONT_FAMILY}`;
  const glyphBank = resolveGlyphBank(opts?.element || 'frost');
  for (let dy = 0; dy <= beamHeight; dy += stepY) {
    const idx = Math.floor(dy / stepY + tick * 0.35);
    const gx = x + Math.sin(idx * 1.9 + tick * 0.18) * Math.max(0, sheathHalfW - 2);
    ctx.globalAlpha = alpha * (dy < 64 ? 0.9 : 0.68);
    ctx.fillStyle = (idx & 1) === 0 ? pal[0] : pal[2];
    ctx.fillText(glyphBank[idx % glyphBank.length], gx, y - dy);
  }

  // 4. Concentric 38°-squashed ground impact rings (pure ASCII ticks, zero ctx.arc)
  const baseR = Math.max(18, Math.min(72, Number(opts?.radius) || 44));
  const ringCount = 2;
  for (let rIdx = 0; rIdx < ringCount; rIdx++) {
    const ringR = baseR * (0.45 + rIdx * 0.42 + p * 0.25);
    const nTicks = rIdx === 0 ? 14 : 20;
    ctx.fillStyle = rIdx === 0 ? pal[0] : pal[2];
    ctx.globalAlpha = alpha * (rIdx === 0 ? 0.92 : 0.62);
    for (let i = 0; i < nTicks; i++) {
      const a = (i / nTicks) * Math.PI * 2 + (rIdx === 0 ? tick * 0.04 : -tick * 0.025);
      const rx = x + Math.cos(a) * ringR;
      const ry = y + Math.sin(a) * ringR * sq;
      ctx.fillText(rIdx === 0 ? '+' : (i % 2 === 0 ? '·' : '-'), rx, ry);
    }
  }
  ctx.restore();
}
