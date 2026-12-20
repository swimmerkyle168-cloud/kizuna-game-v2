/**
 * KIZUNA 16-Layer Canvas2D Arena Renderer
 * Enforces D2 Value Hierarchy, Hero-Only Radial Light Radius,
 * Always-On Gold Diamond Hurtbox, Persistent Sev Corpse,
 * 70px/130px Ascending Souls, Drop Skill Orbiters, Secret Floor Props,
 * NG++ Open Field / Tristram->Dungeon / Stormpeak->Maze Aesthetics & Space Invaders.
 */

import {
  D2_CHROME_PALETTE,
  ENGINE_CONSTANTS,
  KIRBY_8_DROP_SKILLS,
  getBiomeForWave,
  getSemanticPalette,
} from './contracts.mjs';
import { paintStaticTerrainFloor } from './terrain_arena_system.mjs';
import { getEffectiveDropSkillState } from './combat_engine.mjs';
import {
  PROJECTILE_ASSET_STATE,
  resolveCanonicalAttackFrame,
  resolveCanonicalProjectileCellMetrics,
} from './boss_attack_catalog.mjs';
import { RARITY_COLORS } from './loot_economy.mjs';
import { sharedItemIconAtlas } from './item_art_engine.mjs';
import { computeBossFrameScaleFactor } from './attack_spatial_contract.mjs';
import {
  HERO_FOOT_OFFSET_Y,
  BOSS_FOOT_OFFSET_Y,
  MOB_FOOT_OFFSET_Y,
  getPackNeutralToeOffset,
  blitGroundAnchoredSprite,
  computeGroundAnchoredRect,
  renderHeroAvatarRig,
} from './hero_avatar_rig.mjs';
import {
  BOSS_SECONDARY_MOTION_BINDINGS,
  createSecondarySpringState,
  stepSecondarySpring,
} from './universal_animation_controller.mjs';
import { renderActiveRadialWavefronts } from './radial_wavefront_grammar.mjs';
import {
  INSTANT_FACING_HALF_RAD,
  TELEGRAPH_SEMANTICS,
  resolveEntityHull,
  computeSimStateHash,
} from './combat_core.mjs';
import { deriveTelegraphFromHitbox } from './telegraph_truth.mjs';
import {
  ONE_LENS_VALUE_LADDER,
  resolveOneLensBiomeGrade,
  computeUnifiedShadowEllipse,
  computeHeroMotionCue,
} from './one_lens_direction.mjs';
import {
  BASE_DROP_SKILLS_8,
  ELEMENT_ASCII_PALETTES,
  drawDenseAsciiPlayerProjectile,
} from './player_projectiles_and_skills.mjs';
import {
  drawDropRelicOnCanvas,
  getDropRelicStamp,
} from './drop_artifact_engine.mjs';

const _EFFECT_STAMP_CACHE = new Map();
const _MAX_EFFECT_STAMPS = 32;

function getVerticalBeamStamp(colorHex, width, height, alphaSuffix = '66') {
  const key = `${colorHex}|${width}x${height}|${alphaSuffix}`;
  if (_EFFECT_STAMP_CACHE.has(key)) return _EFFECT_STAMP_CACHE.get(key);
  if (typeof document === 'undefined' || !document.createElement) return null;
  if (_EFFECT_STAMP_CACHE.size >= _MAX_EFFECT_STAMPS) {
    const firstKey = _EFFECT_STAMP_CACHE.keys().next().value;
    _EFFECT_STAMP_CACHE.delete(firstKey);
  }
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const gctx = c.getContext?.('2d');
  if (!gctx || !gctx.createLinearGradient) return null;
  const grad = gctx.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0, 'rgba(0,0,0,0)');
  grad.addColorStop(1, alphaSuffix ? `${colorHex}${alphaSuffix}` : colorHex);
  gctx.fillStyle = grad;
  gctx.fillRect(0, 0, width, height);
  _EFFECT_STAMP_CACHE.set(key, c);
  return c;
}

function getCachedAsciiEffectStamp(key, width, height, paintFn) {
  if (_EFFECT_STAMP_CACHE.has(key)) return _EFFECT_STAMP_CACHE.get(key);
  if (typeof document === 'undefined' || !document.createElement) return null;
  if (_EFFECT_STAMP_CACHE.size >= _MAX_EFFECT_STAMPS) {
    const firstKey = _EFFECT_STAMP_CACHE.keys().next().value;
    _EFFECT_STAMP_CACHE.delete(firstKey);
  }
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const gctx = c.getContext?.('2d');
  if (!gctx) return null;
  paintFn(gctx, width, height);
  _EFFECT_STAMP_CACHE.set(key, c);
  return c;
}

function getFrostA04PillarStamp(variant = 0) {
  const v = ((variant % 3) + 3) % 3;
  return getCachedAsciiEffectStamp(`frost_a04_pillar:${v}`, 28, 72, (gctx, w, h) => {
    const cx = w * 0.5;
    gctx.font = '700 9.5px "JetBrains Mono", Consolas, monospace';
    gctx.textAlign = 'center';
    gctx.textBaseline = 'middle';
    const spireCh = v === 0 ? '/^\\' : (v === 1 ? ' A ' : '/|\\');
    const tiers = [
      { dy: 4, col: '#1e3a8a', txt: '===' },
      { dy: 13, col: '#0284c7', txt: v === 0 ? '###' : '#=#' },
      { dy: 22, col: '#0284c7', txt: '[#%]' },
      { dy: 31, col: '#38bdf8', txt: v === 1 ? '|##|' : '[#%]' },
      { dy: 40, col: '#7dd3fc', txt: '/#\\' },
      { dy: 49, col: '#e0f2fe', txt: '|%|' },
      { dy: 58, col: '#f8fafc', txt: spireCh },
    ];
    for (let i = 0; i < tiers.length; i++) {
      gctx.fillStyle = tiers[i].col;
      gctx.fillText(tiers[i].txt, cx, h - tiers[i].dy);
    }
  });
}

function getFrostA05CloudStamp() {
  return getCachedAsciiEffectStamp('frost_a05_cloud:v1', 380, 74, (gctx, w, h) => {
    const cx = w * 0.5;
    const cy = h * 0.62;
    gctx.font = '700 10px "JetBrains Mono", Consolas, monospace';
    gctx.textAlign = 'center';
    gctx.textBaseline = 'middle';
    const cloudTiers = [
      { dy: -36, col: '#e0f2fe', str: '    .-~*#%#*~-.    .-~*#%@@%#*~-.    .-~*#%#*~-.    ' },
      { dy: -26, col: '#bae6fd', str: ' .~*#%@@@@@%#*~..~*#%@@@@@@@@@@%#*~..~*#%@@@@@%#*~. ' },
      { dy: -16, col: '#7dd3fc', str: ':*#%@@@@@@@@@@@@#%@@@@@@@@@@@@@@@@#%@@@@@@@@@@@@#%*: ' },
      { dy: -6, col: '#38bdf8', str: ':#%%@@@@@@@@@@@@@@@%%@@@@@@@@@@%%@@@@@@@@@@@@@@@%%#: ' },
      { dy: 4, col: '#0284c7', str: '.:~*#%%##########%%#*~*######*~*#%%##########%%#*~:. ' },
      { dy: 14, col: '#1e3a8a', str: '  . : ~ : = # % # = : ~ : ~~ : ~ : = # % # = : ~ : .  ' },
    ];
    for (let i = 0; i < cloudTiers.length; i++) {
      gctx.fillStyle = cloudTiers[i].col;
      gctx.fillText(cloudTiers[i].str, cx, cy + cloudTiers[i].dy);
    }
  });
}

function getFrostA05IcicleStamp(tall = true) {
  return getCachedAsciiEffectStamp(tall ? 'frost_a05_icicle:tall' : 'frost_a05_icicle:short', 42, 62, (gctx, w, h) => {
    const cx = w * 0.5;
    const cy = h - 10;
    gctx.font = '700 9.5px "JetBrains Mono", Consolas, monospace';
    gctx.textAlign = 'center';
    gctx.textBaseline = 'middle';
    if (tall) {
      gctx.fillStyle = '#0284c7'; gctx.fillText("  .' ", cx + 10, cy - 42);
      gctx.fillStyle = '#38bdf8'; gctx.fillText('  /:/', cx + 8, cy - 34);
      gctx.fillStyle = '#7dd3fc'; gctx.fillText(' /#||', cx + 6, cy - 26);
      gctx.fillStyle = '#bae6fd'; gctx.fillText('/#%#|', cx + 4, cy - 18);
      gctx.fillStyle = '#e0f2fe'; gctx.fillText('\\#@|/', cx + 2, cy - 10);
      gctx.fillStyle = '#ffffff'; gctx.fillText(' \\|/ ', cx + 1, cy - 2);
      gctx.fillStyle = '#ffffff'; gctx.fillText('  V  ', cx - 1, cy + 5);
    } else {
      gctx.fillStyle = '#38bdf8'; gctx.fillText("  .' ", cx + 7, cy - 30);
      gctx.fillStyle = '#7dd3fc'; gctx.fillText(' /#| ', cx + 5, cy - 22);
      gctx.fillStyle = '#bae6fd'; gctx.fillText('/#%\\ ', cx + 3, cy - 14);
      gctx.fillStyle = '#f8fafc'; gctx.fillText('\\#|/ ', cx + 1, cy - 6);
      gctx.fillStyle = '#ffffff'; gctx.fillText('  V  ', cx - 1, cy + 2);
    }
  });
}

function getFrostA06SpireStamp() {
  return getCachedAsciiEffectStamp('frost_a06_spire:v1', 112, 118, (gctx, w, h) => {
    const cx = w * 0.5;
    const baseY = h - 8;
    gctx.font = '700 10px "JetBrains Mono", Consolas, monospace';
    gctx.textAlign = 'center';
    gctx.textBaseline = 'middle';
    const rows = [
      { dy: 0, col: '#0284c7', txt: '<=/###====###\\=>' },
      { dy: 8, col: '#0284c7', txt: '/###===###\\' },
      { dy: 16, col: '#0284c7', txt: '/###===###\\' },
      { dy: 24, col: '#38bdf8', txt: '</##%@#=\\>' },
      { dy: 32, col: '#38bdf8', txt: '/##%@##\\' },
      { dy: 40, col: '#38bdf8', txt: '</##%@#=\\>' },
      { dy: 48, col: '#7dd3fc', txt: '/#%@#|\\' },
      { dy: 56, col: '#7dd3fc', txt: '/#|%#|\\' },
      { dy: 64, col: '#bae6fd', txt: '</#%|\\>' },
      { dy: 72, col: '#bae6fd', txt: '/#%|\\' },
      { dy: 80, col: '#e0f2fe', txt: '/#|\\' },
      { dy: 88, col: '#e0f2fe', txt: '/#|\\' },
      { dy: 96, col: '#f8fafc', txt: '/|\\' },
      { dy: 104, col: '#ffffff', txt: '^' },
    ];
    for (let i = 0; i < rows.length; i++) {
      gctx.fillStyle = rows[i].col;
      gctx.fillText(rows[i].txt, cx, baseY - rows[i].dy);
    }
  });
}

export { blitGroundAnchoredSprite, computeGroundAnchoredRect, TELEGRAPH_SEMANTICS, drawTelegraphShape };

function recordMissingCanonicalAsset(state, bossId, attackId, packKey, spriteKey, reason, assetState = null) {
  if (!state) return;
  if (!Array.isArray(state.missingCanonicalAssets)) state.missingCanonicalAssets = [];
  const sig = `${bossId || packKey || 'unknown'}:${attackId || 'unknown'}:${spriteKey || 'none'}`;
  if (!state.missingCanonicalAssets.some((m) => m.sig === sig)) {
    state.missingCanonicalAssets.push({
      sig,
      bossId: bossId || null,
      attackId: attackId || null,
      packKey: packKey || null,
      spriteKey: spriteKey || null,
      reason: reason || 'MISSING_CANONICAL_ATTACK_ASSET',
      assetState: assetState || reason || 'CANONICAL_ASSET_MISSING',
    });
  }
}

function drawSandboxAttackZones(ctx, state, streamer) {
  const zones = state.zones || [];
  for (let i = 0; i < zones.length; i++) {
    const z = zones[i];
    const alpha = Math.max(0.18, Math.min(1, (z.maxLifeFrames - z.lifeFrames) / 18));
    ctx.save();
    ctx.globalAlpha = alpha;

    // 1. Frost lifecycle stage stamps (contact / residue / shatter impact)
    if (z.kind === 'frost_bolt_contact' || z.kind === 'frost_bolt_residue' || z.kind === 'frost_orb_shatter_impact') {
      const fPack = streamer?.rawPacks?.get('boss_frost');
      const stages = fPack?.projectileStages?.[z.spriteKey];
      let arr = null;
      if (z.kind === 'frost_bolt_contact') arr = stages?.contact;
      else if (z.kind === 'frost_bolt_residue') arr = stages?.residue;
      else arr = stages?.impact;

      if (Array.isArray(arr) && arr.length > 0) {
        const idx = Math.min(arr.length - 1, Math.floor((z.lifeFrames / Math.max(1, z.maxLifeFrames)) * arr.length));
        const fb = idx > 0 ? [`z:${z.kind}:${z.spriteKey}:${idx - 1}`, `z:${z.kind}:${z.spriteKey}:0`] : [];
        const stageRle = arr[idx];
        const { cellW, cellH } = resolveCanonicalProjectileCellMetrics(stageRle, z);
        const bmp = fetchProjectileBitmap(streamer, 'boss_frost', `z:${z.kind}:${z.spriteKey}:${idx}`, stageRle, fPack.palette, cellW, cellH, fb, 3);
        if (bmp && bmp.canvas) {
          ctx.drawImage(bmp.canvas, z.x - bmp.width * 0.5, z.y - bmp.height * 0.5, bmp.width, bmp.height);
          ctx.restore();
          continue;
        }
      }
      ctx.strokeStyle = z.colorHex || '#7dd3fc';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(z.x, z.y, z.radius * (0.4 + 0.6 * (z.lifeFrames / Math.max(1, z.maxLifeFrames))), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      continue;
    }

    // 2. Frost A03 Solid Frost Ring, A04 3-Gap Ice Barrier, A05 Blizzard, A06 5 Ice Spires, A07 Central Crystal
    if (z.kind === 'frost_ring_fx') {
      const t = z.lifeFrames / Math.max(1, z.maxLifeFrames);
      ctx.strokeStyle = '#7dd3fc';
      ctx.lineWidth = 8 * (1 - t * 0.5);
      ctx.beginPath();
      ctx.arc(z.x, z.y, 60 + t * (z.radius - 60), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      continue;
    }
    if (z.kind === 'frost_barrier_cage') {
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.72)';
      ctx.lineWidth = 5;
      const pillarStamps = [
        getFrostA04PillarStamp(0),
        getFrostA04PillarStamp(1),
        getFrostA04PillarStamp(2),
      ];
      const riseScale = z.lifeFrames < (z.warmupFrames || 10)
        ? Math.max(0.35, z.lifeFrames / Math.max(1, z.warmupFrames || 10))
        : 1.0;
      for (let g = 0; g < 3; g++) {
        const aStart = z.rotOffset + (Math.PI * 2 * g) / 3 + 0.34;
        const aEnd = z.rotOffset + (Math.PI * 2 * (g + 1)) / 3 - 0.34;
        ctx.beginPath();
        ctx.arc(z.x, z.y, z.radius, aStart, aEnd);
        ctx.stroke();

        const steps = 11;
        for (let stp = 0; stp <= steps; stp++) {
          const a = aStart + ((aEnd - aStart) * stp) / steps;
          const px = z.x + Math.cos(a) * z.radius;
          const py = z.y + Math.sin(a) * z.radius;
          const stBmp = pillarStamps[(stp + g) % 3];
          if (stBmp) {
            const dh = stBmp.height * riseScale;
            ctx.drawImage(stBmp, px - stBmp.width * 0.5, py - dh + 6, stBmp.width, dh);
          }
        }
      }
      ctx.restore();
      continue;
    }
    if (z.kind === 'frost_blizzard') {
      const rBucket = Math.max(32, Math.round((z.radius || 120) / 16) * 16);
      const stampSize = rBucket * 2;
      const blizStamp = streamer?.getRadialStamp?.(
        `blizzard:${rBucket}`,
        stampSize,
        stampSize,
        rBucket,
        rBucket,
        Math.min(14, rBucket * 0.25),
        rBucket,
        rBucket,
        rBucket,
        [
          [0, 'rgba(186, 230, 253, 0.28)'],
          [1, 'rgba(56, 189, 248, 0.04)'],
        ],
        { cx: rBucket, cy: rBucket, r: rBucket }
      );
      if (blizStamp && blizStamp.canvas) {
        ctx.drawImage(blizStamp.canvas, z.x - z.radius, z.y - z.radius, z.radius * 2, z.radius * 2);
      } else {
        ctx.fillStyle = 'rgba(125, 211, 252, 0.16)';
        ctx.beginPath();
        ctx.arc(z.x, z.y, z.radius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = '#7dd3fc';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(z.x, z.y, z.radius, 0, Math.PI * 2);
      ctx.stroke();

      // Storm atmosphere tint band (flat fill — zero mainCtx gradients)
      const cloudY = z.y - 160;
      const stormScale = Math.max(0.75, (z.radius || 186) / 186);
      ctx.fillStyle = 'rgba(14, 165, 233, 0.08)';
      ctx.fillRect(z.x - z.radius * 0.92, cloudY, z.radius * 1.84, (z.y + z.radius * 0.35) - cloudY);

      const cloudBmp = getFrostA05CloudStamp();
      const driftX = Math.sin(z.lifeFrames * 0.045) * 9;
      if (cloudBmp) {
        const cw = cloudBmp.width * stormScale;
        const ch = cloudBmp.height * stormScale;
        ctx.drawImage(cloudBmp, z.x + driftX - cw * 0.5, cloudY - ch * 0.62, cw, ch);
      }

      // Driving diagonal wind gusts
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.55)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      for (let g = 0; g < 16; g++) {
        const u = ((g / 16) + z.lifeFrames * 0.022) % 1;
        const gx = z.x + ((g * 37) % Math.max(20, Math.round(z.radius * 1.6))) - z.radius * 0.8 - u * 26;
        const gy = cloudY + 12 + u * (z.y - cloudY + z.radius * 0.28);
        ctx.moveTo(gx, gy);
        ctx.lineTo(gx - 4, gy + 11);
      }
      ctx.stroke();

      // 14 staggered falling jagged ASCII icicle spears + impact splashes
      const tallIcicle = getFrostA05IcicleStamp(true);
      const shortIcicle = getFrostA05IcicleStamp(false);
      const shards = [
        [-142, -22, 0.00, true], [-96, 26, 0.14, false], [-54, -38, 0.27, true], [-14, 12, 0.41, true],
        [28, -28, 0.54, false], [72, 32, 0.68, true], [118, -16, 0.81, true], [152, 18, 0.93, false],
        [-118, 8, 0.34, false], [-36, 42, 0.61, true], [46, 6, 0.08, true], [96, -40, 0.47, false],
        [-76, -6, 0.74, true], [10, -46, 0.21, false],
      ];
      const baseProg = (z.lifeFrames / 60) * 2.15;
      const cycleSpan = 1.28;
      for (let si = 0; si < shards.length; si++) {
        const [dx, dy, phase, tall] = shards[si];
        const u = (baseProg + phase * cycleSpan) % cycleSpan;
        const gx = z.x + dx * stormScale;
        const gy = z.y + dy * stormScale * 0.65;
        if (u < 0.96) {
          const fallT = u / 0.96;
          const curH = (1 - fallT) * 155;
          const sx = gx + 0.28 * curH;
          const sy = gy - curH;
          if (fallT > 0.55) {
            ctx.strokeStyle = fallT > 0.82 ? '#e0f2fe' : '#0284c7';
            ctx.lineWidth = 1.3;
            ctx.beginPath();
            ctx.ellipse(gx, gy, 8 * fallT, 4 * fallT, 0, 0, Math.PI * 2);
            ctx.stroke();
          }
          const stBmp = tall ? tallIcicle : shortIcicle;
          if (stBmp) {
            ctx.drawImage(stBmp, sx - stBmp.width * 0.5, sy - stBmp.height + 6, stBmp.width, stBmp.height);
          } else {
            ctx.fillStyle = '#e0f2fe';
            ctx.fillRect(sx - 1, sy - 10, 2, 10);
          }
        } else {
          ctx.strokeStyle = '#e0f2fe';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(gx - 7, gy - 3); ctx.lineTo(gx + 7, gy + 3);
          ctx.moveTo(gx + 7, gy - 3); ctx.lineTo(gx - 7, gy + 3);
          ctx.stroke();
        }
      }
      ctx.restore();
      continue;
    }
    if (z.kind === 'frost_ice_spire') {
      const spireBmp = getFrostA06SpireStamp();
      const warmed = z.lifeFrames >= (z.warmupFrames || 0);
      const growFrac = warmed ? Math.min(1, 0.55 + ((z.lifeFrames - (z.warmupFrames || 0)) / 18) * 0.45) : Math.max(0.2, z.lifeFrames / Math.max(1, z.warmupFrames || 6) * 0.45);
      ctx.fillStyle = warmed ? 'rgba(56, 189, 248, 0.16)' : 'rgba(251, 191, 36, 0.12)';
      ctx.strokeStyle = warmed ? 'rgba(186, 230, 253, 0.72)' : '#fbbf24';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(z.x, z.y + 3, z.radius, z.radius * 0.62, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      if (spireBmp) {
        const dw = spireBmp.width * 0.92;
        const dh = spireBmp.height * growFrac;
        ctx.drawImage(spireBmp, z.x - dw * 0.5, z.y - dh + 8, dw, dh);
      } else {
        ctx.fillStyle = 'rgba(125, 211, 252, 0.34)';
        ctx.strokeStyle = '#bae6fd';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(z.x, z.y - z.radius * 1.15);
        ctx.lineTo(z.x + z.radius * 0.65, z.y + z.radius * 0.35);
        ctx.lineTo(z.x - z.radius * 0.65, z.y + z.radius * 0.35);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
      continue;
    }
    if (z.kind === 'frost_crystal_ohk') {
      ctx.fillStyle = 'rgba(224, 242, 254, 0.35)';
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let s = 0; s < 6; s++) {
        const a = (Math.PI * 2 * s) / 6;
        const px = z.x + Math.cos(a) * z.radius * 0.68;
        const py = z.y + Math.sin(a) * z.radius * 0.68;
        if (s === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      continue;
    }

    // 3. Isoka A06 Bungee Tether Wall
    if (z.kind === 'isoka_bungee_wall') {
      ctx.strokeStyle = '#f472b6';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(z.x, z.y);
      ctx.lineTo(z.x2, z.y2);
      ctx.stroke();
      const bPack = z.packKey ? streamer?.rawPacks?.get(z.packKey) : null;
      const rle = z.spriteKey ? bPack?.projectiles?.[z.spriteKey] : null;
      if (rle) {
        const bmp = fetchFrameNonBlocking(streamer, z.packKey, `zone:${z.spriteKey}`, rle, bPack.palette, 0.9, 1.35);
        if (bmp && bmp.canvas) {
          ctx.drawImage(bmp.canvas, z.x - bmp.width * 0.5, z.y - bmp.height * 0.5, bmp.width, bmp.height);
          ctx.drawImage(bmp.canvas, z.x2 - bmp.width * 0.5, z.y2 - bmp.height * 0.5, bmp.width, bmp.height);
        }
      }
      ctx.restore();
      continue;
    }

    // 4. Generic canonical zone with optional sprite stamp (Caltrops, Planted Card, Light Strike Seal, Puddles)
    ctx.fillStyle = `${z.colorHex || '#f59e0b'}2e`;
    ctx.strokeStyle = z.colorHex || '#f59e0b';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(z.x, z.y, z.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (z.packKey && z.spriteKey) {
      const zPack = streamer?.rawPacks?.get(z.packKey);
      const stg = zPack?.projectileStages?.[z.spriteKey];
      const rle = zPack?.projectiles?.[z.spriteKey]
        || stg?.impact?.[0]
        || stg?.residue?.[0]
        || stg?.travel?.[0]
        || stg?.formation?.[0]
        || stg?.travel8dir?.S?.[0];
      if (rle) {
        const bmp = fetchFrameNonBlocking(streamer, z.packKey, `zone:${z.spriteKey}`, rle, zPack.palette, 0.95, 1.4);
        if (bmp && bmp.canvas) {
          ctx.drawImage(bmp.canvas, z.x - bmp.width * 0.5, z.y - bmp.height * 0.5, bmp.width, bmp.height);
        }
      }
    }
    if (z.kind === 'lina_light_strike') {
      ctx.fillStyle = '#fde047';
      ctx.font = '900 28px serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('火', z.x, z.y);
    }
    ctx.restore();
  }
}

function drawTelegraphShape(ctx, hb, pal, tick) {
  // Law 2: Player shots & swings NEVER draw warning telegraphs
  if (!hb || hb.owner === 'player') return;
  const truth = deriveTelegraphFromHitbox(hb);
  if (!truth) return;
  const sh = truth.shape;
  const isTrack = truth.style.isTrack;
  const isLock = truth.style.isLocked;
  const isActive = truth.style.isActive;

  const drawSweptSectorBand = (sec, fillStyle, strokeStyle, lineWidth = 2.0, dashed = false, drawDirectionArrows = false) => {
    const a0 = sec.angCenter - sec.halfSpan;
    const a1 = sec.angCenter + sec.halfSpan;
    ctx.save();
    ctx.beginPath();
    ctx.arc(sec.cx, sec.cy, sec.rOuter, a0, a1, false);
    ctx.arc(sec.cx, sec.cy, sec.rInner, a1, a0, true);
    ctx.closePath();
    if (fillStyle) {
      ctx.fillStyle = fillStyle;
      ctx.fill();
    }
    if (strokeStyle) {
      ctx.strokeStyle = strokeStyle;
      ctx.lineWidth = lineWidth;
      if (dashed) ctx.setLineDash([7, 5]);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    if (drawDirectionArrows) {
      const rMid = (sec.rInner + sec.rOuter) * 0.56;
      const dirSign = sec.sweepDir < 0 ? -1 : 1; // -1 = R->L (+ang to -ang), +1 = L->R (-ang to +ang)
      ctx.strokeStyle = strokeStyle || 'rgba(255,255,255,0.65)';
      ctx.lineWidth = Math.max(1.4, lineWidth * 0.85);
      for (const frac of [-0.46, 0, 0.46]) {
        const a = sec.angCenter + sec.halfSpan * frac;
        const px = sec.cx + Math.cos(a) * rMid;
        const py = sec.cy + Math.sin(a) * rMid;
        const tang = a + dirSign * (Math.PI * 0.5);
        ctx.beginPath();
        ctx.moveTo(px - Math.cos(tang - 0.55) * 9, py - Math.sin(tang - 0.55) * 9);
        ctx.lineTo(px + Math.cos(tang) * 5, py + Math.sin(tang) * 5);
        ctx.lineTo(px - Math.cos(tang + 0.55) * 9, py - Math.sin(tang + 0.55) * 9);
        ctx.stroke();
      }
    }
    ctx.restore();
  };

  // Production 1:1 parity for King Wobble A01 (Royal Mallet Swipe):
  // Curved swept mallet-cleave sector on Windup -> Live moving curved slice & natural dust trail on Active -> Cleared on Recovery
  if (hb.isWobbleA01 && hb.wobbleA01) {
    const wd = hb.wobbleA01;
    if (wd.phase === 'RECOVERY') return;
    const isWindup = wd.phase === 'WINDUP';
    const progress = Math.min(1, hb.elapsedFrames / Math.max(1, hb.activeStartFrame));
    drawSweptSectorBand(
      wd.sweptSector,
      isWindup ? `rgba(56, 189, 248, ${(0.08 + progress * 0.10).toFixed(3)})` : 'rgba(56, 189, 248, 0.05)',
      isWindup ? `rgba(125, 211, 252, ${(0.45 + progress * 0.45).toFixed(3)})` : 'rgba(125, 211, 252, 0.30)',
      isWindup ? 2.2 : 1.3,
      isWindup && progress < 0.78,
      isWindup
    );
    if (isActive && wd.phase === 'ACTIVE' && wd.activeSlice) {
      const shEl = wd.shadowEllipse;
      ctx.save();
      ctx.fillStyle = `rgba(12, 18, 28, ${shEl.alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(shEl.x, shEl.y + 2, shEl.rx, shEl.ry, wd.sweptSector.angCenter, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      drawSweptSectorBand(wd.activeSlice, 'rgba(56, 189, 248, 0.34)', '#e0f2fe', 2.8, false, true);
    }
    return;
  }

  // Production 1:1 parity for Honey Bear A01 (Ursa Fury Swipes):
  // 3 distinct advancing curved crescent sweep sectors (NO long static rectangle, NO sky-to-floor projection ribbon!)
  if (hb.isHoneyBearA01 && hb.honeybearA01) {
    const hd = hb.honeybearA01;
    if (hd.phase === 'RECOVERY') return;
    const isWindup = hd.phase === 'WINDUP';
    const progress = Math.min(1, hb.elapsedFrames / Math.max(1, hb.activeStartFrame));

    for (const sec of hd.beatSectors || []) {
      const isClaw = sec.striker === 'BEAR_CLAW_L';
      if (sec.state === 'COMPLETED') {
        drawSweptSectorBand(sec, 'rgba(120, 53, 15, 0.08)', 'rgba(180, 83, 9, 0.16)', 1.0, true, false);
      } else if (sec.state === 'UPCOMING') {
        const beatFade = isWindup ? (sec.beat === 1 ? 1.0 : sec.beat === 2 ? 0.78 : 0.62) : 0.48;
        drawSweptSectorBand(
          sec,
          isClaw
            ? `rgba(254, 240, 138, ${(0.05 * beatFade).toFixed(3)})`
            : `rgba(245, 158, 11, ${(0.07 * beatFade + (isWindup ? progress * 0.05 : 0)).toFixed(3)})`,
          isClaw
            ? `rgba(254, 240, 138, ${(0.48 * beatFade).toFixed(3)})`
            : `rgba(251, 191, 36, ${(0.56 * beatFade).toFixed(3)})`,
          isWindup && sec.beat === 1 ? 2.0 : 1.3,
          true,
          isWindup
        );
      } else if (sec.state === 'ACTIVE') {
        drawSweptSectorBand(
          sec,
          isClaw ? 'rgba(254, 240, 138, 0.08)' : 'rgba(245, 158, 11, 0.08)',
          isClaw ? 'rgba(254, 240, 138, 0.45)' : 'rgba(251, 191, 36, 0.45)',
          1.6,
          false,
          false
        );
      }
    }

    if (isActive && hd.phase === 'ACTIVE' && hd.activeSlice) {
      const isClaw = hd.strikerType === 'BEAR_CLAW_L';
      const shEl = hd.shadowEllipse;
      ctx.save();
      ctx.fillStyle = `rgba(12, 8, 4, ${shEl.alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(shEl.x, shEl.y + 3, shEl.rx, shEl.ry, hd.activeSlice.angCenter, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      drawSweptSectorBand(
        hd.activeSlice,
        isClaw ? 'rgba(254, 240, 138, 0.30)' : 'rgba(245, 158, 11, 0.34)',
        isClaw ? '#ffffff' : '#fef08a',
        2.6,
        false,
        true
      );
    }
    return;
  }

  const strokeCol = truth.style.stroke;
  const progress = truth.progress;

  ctx.save();
  if (truth.style.dashed) {
    ctx.setLineDash([9, 6]);
    ctx.lineDashOffset = -(tick * 0.8);
  } else {
    ctx.setLineDash([]);
  }

  ctx.strokeStyle = strokeCol;
  ctx.lineWidth = truth.style.lineWidth;
  ctx.fillStyle = truth.style.fill;

  ctx.beginPath();
  if (sh.kind === 'circle') {
    ctx.arc(sh.x, sh.y, sh.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Floor-plane elliptical inner ring for 2.5D ground readability
    ctx.save();
    ctx.setLineDash([]);
    ctx.globalAlpha = isActive ? 0.55 : 0.42;
    ctx.beginPath();
    ctx.ellipse(sh.x, sh.y + sh.radius * 0.08, sh.radius * 0.96, sh.radius * 0.64, 0, 0, Math.PI * 2);
    ctx.stroke();
    if (!isActive) {
      ctx.beginPath();
      ctx.ellipse(sh.x, sh.y + sh.radius * 0.08, Math.max(6, sh.radius * (1 - progress * 0.85)), Math.max(4, sh.radius * 0.64 * (1 - progress * 0.85)), 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (hb.isFrostA06Spire && hb.spireStep) {
      ctx.fillStyle = isActive ? '#e0f2fe' : '#bae6fd';
      ctx.font = '800 11px "JetBrains Mono", Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`(${hb.spireStep})`, sh.x, sh.y);
    }
    ctx.restore();
  } else if (sh.kind === 'ellipse') {
    ctx.ellipse(sh.x, sh.y, sh.rx || sh.radius || 80, sh.ry || sh.radius || 52, sh.angle || 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (!isActive) {
      ctx.save();
      ctx.setLineDash([]);
      ctx.globalAlpha = 0.45;
      ctx.beginPath();
      const sScale = Math.max(0.15, 1 - progress * 0.85);
      ctx.ellipse(sh.x, sh.y, (sh.rx || 80) * sScale, (sh.ry || 52) * sScale, sh.angle || 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  } else if (sh.kind === 'capsule') {
    const r = sh.radius || 32;
    if (isActive && hb.followBossMotion && Number.isFinite(hb.telegraphX) && Number.isFinite(hb.telegraphY)) {
      const tX2 = Number.isFinite(hb.telegraphX2) ? hb.telegraphX2 : hb.telegraphX;
      const tY2 = Number.isFinite(hb.telegraphY2) ? hb.telegraphY2 : hb.telegraphY;
      const tLen = Math.hypot(tX2 - hb.telegraphX, tY2 - hb.telegraphY);
      const tAng = Math.atan2(tY2 - hb.telegraphY, tX2 - hb.telegraphX);
      ctx.save();
      ctx.translate(hb.telegraphX, hb.telegraphY);
      ctx.rotate(tAng);
      ctx.fillStyle = 'rgba(244, 63, 94, 0.11)';
      ctx.strokeStyle = 'rgba(244, 63, 94, 0.48)';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.roundRect(-r, -r, tLen + r * 2, r * 2, r);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    const rawLen = sh.length ?? 120;
    const effLen = sh.exactReach ? Math.max(4, rawLen - r) : rawLen;
    const hasEndpoints = sh.x2 != null && sh.y2 != null && !(sh.x2 === 0 && sh.y2 === 0 && sh.length);
    const segLen = hasEndpoints ? Math.hypot(sh.x2 - sh.x, sh.y2 - sh.y) : effLen;
    const drawAng = hasEndpoints ? Math.atan2(sh.y2 - sh.y, sh.x2 - sh.x) : (sh.angle || 0);
    ctx.translate(sh.x, sh.y);
    ctx.rotate(drawAng);
    ctx.roundRect(-r, -r, segLen + r * 2, r * 2, r);
    ctx.fill();
    ctx.stroke();
    if (!isActive) {
      ctx.setLineDash([]);
      ctx.strokeStyle = strokeCol;
      ctx.lineWidth = 1.6;
      ctx.globalAlpha = 0.72;
      const offset = (tick * 1.4) % 36;
      for (let d = 24; d < segLen - 10; d += 44) {
        const cx = d + offset;
        if (cx >= segLen - 6) continue;
        ctx.beginPath();
        ctx.moveTo(cx - 5, -5.5);
        ctx.lineTo(cx + 3, 0);
        ctx.lineTo(cx - 5, 5.5);
        ctx.stroke();
      }
      if (truth.projectileTotal && truth.projectileTotal > 1 && truth.projectileIndex !== null && truth.projectileIndex >= 0 && segLen >= 48) {
        const pipGap = 7;
        const totalW = (truth.projectileTotal - 1) * pipGap;
        const startX = Math.min(segLen - 18, 36) - totalW * 0.5;
        ctx.globalAlpha = 0.88;
        ctx.fillStyle = strokeCol;
        for (let pi = 0; pi < Math.min(truth.projectileTotal, 9); pi++) {
          ctx.beginPath();
          ctx.arc(startX + pi * pipGap, -r - 6, pi === truth.projectileIndex ? 2.4 : 1.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  } else if (sh.kind === 'ring_arc') {
    const innerR = sh.innerRadius || 0;
    const outerR = sh.outerRadius || 120;
    const startA = (sh.angle || 0) - (sh.halfAngle ?? Math.PI);
    const endA = (sh.angle || 0) + (sh.halfAngle ?? Math.PI);
    if ((sh.halfAngle ?? Math.PI) >= Math.PI - 0.01) {
      ctx.arc(sh.x, sh.y, outerR, 0, Math.PI * 2);
      if (innerR > 0) ctx.arc(sh.x, sh.y, innerR, 0, Math.PI * 2, true);
    } else {
      ctx.arc(sh.x, sh.y, outerR, startA, endA);
      ctx.arc(sh.x, sh.y, Math.max(2, innerR), endA, startA, true);
      ctx.closePath();
    }
    ctx.fill();
    ctx.stroke();

    // Floor-plane elliptical foreshortened ring cue
    ctx.save();
    ctx.globalAlpha = 0.35;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.ellipse(sh.x, sh.y + outerR * 0.06, outerR * 0.94, outerR * 0.62, 0, startA, endA);
    ctx.stroke();
    ctx.restore();
  } else if (sh.kind === 'swept_multi_capsule') {
    const segs = sh.segments || [];
    for (let i = 0; i < segs.length; i++) {
      const s = segs[i];
      const dx = (s.x2 ?? s.x) - s.x;
      const dy = (s.y2 ?? s.y) - s.y;
      const len = Math.hypot(dx, dy);
      const ang = Math.atan2(dy, dx);
      const r = s.radius || 14;
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(ang);
      ctx.beginPath();
      ctx.roundRect(-r, -r, len + r * 2, r * 2, r);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  } else if (sh.kind === 'obb') {
    ctx.translate(sh.x, sh.y);
    ctx.rotate(sh.angle || 0);
    ctx.rect(-sh.halfW, -sh.halfH, sh.halfW * 2, sh.halfH * 2);
    ctx.fill();
    ctx.stroke();
  }
  // Ronin A01 2.5D separation: grounded floor warning projection + elevated torso-height active blade contact
  if (hb.roninA01) {
    const corr = hb.roninA01.corridor;
    if (corr && corr.origin && hb.roninA01.phase !== 'RECOVERY') {
      ctx.save();
      ctx.translate(corr.origin.x, corr.origin.y);
      ctx.rotate(corr.ang || 0);
      ctx.fillStyle = hb.phase === 'active' ? 'rgba(239, 68, 68, 0.16)' : 'rgba(239, 68, 68, 0.10)';
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.65)';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([6, 4]);
      ctx.fillRect(0, -corr.halfW, corr.len, corr.halfW * 2);
      ctx.strokeRect(0, -corr.halfW, corr.len, corr.halfW * 2);
      ctx.restore();
    }
    if (hb.phase === 'active' && hb.roninA01.bladeHilt && hb.roninA01.bladeTip) {
      const hPt = hb.roninA01.bladeHilt;
      const tPt = hb.roninA01.bladeTip;
      const lift = Math.min(54, hb.roninA01.bladeElevationZ || hb.roninA01.strikePlaneOffsetY || 46);
      ctx.save();
      ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.72)';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(hPt.x, hPt.y - lift);
      ctx.lineTo(tPt.x, tPt.y - lift);
      ctx.stroke();
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(hPt.x, hPt.y - lift);
      ctx.lineTo(tPt.x, tPt.y - lift);
      ctx.stroke();
      ctx.restore();
    }
  }
  ctx.restore();
}

function fetchFrameNonBlocking(streamer, packKey, cacheKey, rleFrame, palette, cellW, cellH, fallbackKeys = [], priority = 2) {
  if (!streamer || !rleFrame) return null;
  if (typeof streamer.requestFrameBitmap === 'function') {
    return streamer.requestFrameBitmap(packKey, cacheKey, rleFrame, palette, cellW, cellH, fallbackKeys, priority);
  }
  return streamer.getFrameBitmap(packKey, cacheKey, rleFrame, palette, cellW, cellH);
}

function fetchProjectileBitmap(streamer, packKey, cacheKey, rleFrame, palette, cellW, cellH, fallbackKeys = [], priority = 3, opts = {}) {
  if (!streamer || !rleFrame) return null;
  if (typeof streamer.requestProjectileBitmap === 'function') {
    return streamer.requestProjectileBitmap(packKey, cacheKey, rleFrame, palette, cellW, cellH, fallbackKeys, priority, opts);
  }
  return fetchFrameNonBlocking(streamer, packKey, cacheKey, rleFrame, palette, cellW, cellH, fallbackKeys, priority);
}

function drawProceduralAsciiProjectile(ctx, pr, profile, stateTick) {
  const angle = pr.angle || Math.atan2(pr.vy || 0, pr.vx || 1);
  const pulse = (Math.floor(((pr.lifeFrames || stateTick) || 0) / 4) % 2) === 0;
  const rows = Array.isArray(profile.glyphRows) && profile.glyphRows.length > 0
    ? profile.glyphRows
    : [pulse ? (profile.glyph || '=<*>=') : (profile.altGlyph || profile.glyph || '=<*>=')];
  const radius = Math.max(10, Number(pr.radius) || 14);
  const shadowOffsetY = Math.max(10, Math.min(22, radius * 0.85));

  ctx.save();
  ctx.fillStyle = profile.shadowHex || 'rgba(2, 6, 23, 0.45)';
  ctx.beginPath();
  ctx.ellipse(pr.x, pr.y + shadowOffsetY, radius * 0.95, Math.max(4, radius * 0.34), 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(pr.x, pr.y);
  ctx.rotate(angle);
  const cosA = Math.cos(angle);
  if (cosA < -0.15 && typeof ctx.scale === 'function') ctx.scale(1, -1);

  const lineH = 9.5;
  const startY = -((rows.length - 1) * lineH) * 0.5;
  ctx.font = '800 10.5px "JetBrains Mono", Consolas, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 2.6;
  ctx.strokeStyle = 'rgba(5, 6, 10, 0.92)';
  for (let i = 0; i < rows.length; i++) {
    const ly = startY + i * lineH;
    ctx.strokeText(rows[i], 0, ly);
    ctx.fillStyle = (i === Math.floor(rows.length / 2) || pulse)
      ? (profile.primaryHex || pr.colorHex || '#7dd3fc')
      : (profile.accentHex || '#f8fafc');
    ctx.fillText(rows[i], 0, ly);
  }
  ctx.restore();
}

function getHeroBitmap(streamer, player, forcePose = null) {
  const pack = streamer?.rawPacks?.get('core_heroes');
  if (!pack) return null;
  const baseKey = player.heroBase === 'sevf' ? 'hero_sevf' : 'hero_sev';
  const form = player.heroForm || 'base';
  const entity = pack.entities?.[`${baseKey}_${form}`] || pack.entities?.[`${baseKey}_base`];
  if (!entity) return null;
  const pose = forcePose || player.pose || 'idle';
  const dir = player.facingDir || 'S';
  const rle = entity.poses?.[pose]?.[dir] || entity.dirs?.[dir] || entity.dirs?.S || entity.poses?.idle?.S;
  if (!rle) return null;
  const fallbacks = [`${entity.id}:idle:${dir}`, `${entity.id}:idle:S`, `${baseKey}_base:idle:S`];
  return fetchFrameNonBlocking(streamer, 'core_heroes', `${entity.id}:${pose}:${dir}`, rle, pack.palette, ENGINE_CONSTANTS.CELL_W, ENGINE_CONSTANTS.CELL_H, fallbacks, 3);
}

function getMobBitmap(streamer, mob) {
  const pack = streamer?.rawPacks?.get('core_mobs');
  if (!pack) return null;
  const entity = pack.entities?.[mob.entityId];
  if (!entity) return null;
  const pose = mob.pose || 'idle';
  const dir = mob.facingDir || 'S';
  const rle = entity.poses?.[pose]?.[dir] || entity.dirs?.[dir] || entity.dirs?.S;
  if (!rle) return null;
  const fallbacks = [`${entity.id}:idle:${dir}`, `${entity.id}:idle:S`];
  return fetchFrameNonBlocking(streamer, 'core_mobs', `${entity.id}:${pose}:${dir}`, rle, pack.palette, ENGINE_CONSTANTS.CELL_W, ENGINE_CONSTANTS.CELL_H, fallbacks, 2);
}

function getBossBitmap(streamer, boss) {
  if (!streamer) return null;
  const pack = streamer.rawPacks.get(boss.packKey);
  if (!pack) return null;

  if (boss.packKey === 'core_secrets' && pack.entities?.[boss.entityId]) {
    const entity = pack.entities[boss.entityId];
    const dir = boss.facingDir || 'S';
    const rle = entity.poses?.idle?.[dir] || entity.dirs?.[dir] || entity.dirs?.S || entity.rle;
    if (!rle) return null;
    return fetchFrameNonBlocking(streamer, 'core_secrets', `${boss.entityId}:${dir}`, rle, pack.palette, ENGINE_CONSTANTS.CELL_W, ENGINE_CONSTANTS.CELL_H, [`${boss.entityId}:S`], 3);
  }

  if (boss.isInsect) {
    const entity = pack.entities?.[boss.entityId];
    if (!entity) return null;
    const pose = boss.attackState === 'casting' ? (boss.castTick < boss.castLockTick ? 'windup' : 'active') : 'idle';
    const dir = boss.facingDir || 'S';
    const rle = entity.poses?.[pose]?.[dir] || entity.dirs?.[dir] || entity.dirs?.S;
    if (!rle) return null;
    return fetchFrameNonBlocking(streamer, boss.packKey, `${boss.entityId}:${pose}:${dir}`, rle, pack.palette, ENGINE_CONSTANTS.CELL_W, ENGINE_CONSTANTS.CELL_H, [`${boss.entityId}:idle:${dir}`, `${boss.entityId}:idle:S`], 3);
  }

  const dir = boss.facingDir || 'S';
  let rle = null;
  let key = `${boss.bossId}:neutral:${dir}`;
  const fallbacks = [`${boss.bossId}:neutral:${dir}`, `${boss.bossId}:neutral:S`];
  if (boss.attackState === 'casting' && pack.attacks?.[dir]?.[boss.attackId]) {
    const frames = pack.attacks[dir][boss.attackId];
    const idx = Math.max(0, Math.min(frames.length - 1, boss.attackFrame || 0));
    rle = frames[idx] || pack.neutral?.[dir];
    key = `${boss.bossId}:${boss.attackId}:${dir}:${idx}`;
    if (idx > 0) fallbacks.unshift(`${boss.bossId}:${boss.attackId}:${dir}:${idx - 1}`);
    if (idx > 1) fallbacks.splice(1, 0, `${boss.bossId}:${boss.attackId}:${dir}:0`);
  } else {
    rle = pack.neutral?.[dir] || pack.neutral?.S;
  }
  if (!rle) return null;
  return fetchFrameNonBlocking(streamer, boss.packKey, key, rle, pack.palette, ENGINE_CONSTANTS.CELL_W, ENGINE_CONSTANTS.CELL_H, fallbacks, 3);
}

function getSecretBitmap(streamer, entityId) {
  const pack = streamer?.rawPacks?.get('core_secrets');
  if (!pack) return null;
  const ent = pack.entities?.[entityId];
  const rle = ent?.rle || ent?.dirs?.S || ent?.poses?.idle?.S || (ent?.rows ? ent : null);
  if (!rle) return null;
  return fetchFrameNonBlocking(streamer, 'core_secrets', `sec:${entityId}`, rle, pack.palette, 2.6, 4.05, [], 1);
}

function blitCroppedSprite(ctx, bmp, cx, cy, targetScale = 1, flashWhite = false, streamer = null) {
  if (!bmp || !bmp.canvas) return false;
  const drawBmp = (flashWhite && streamer && typeof streamer.getDerivedStamp === 'function')
    ? streamer.getDerivedStamp(bmp, 'flash')
    : bmp;
  const targetCanvas = drawBmp?.canvas || bmp.canvas;
  const dx = cx - (bmp.fullW * targetScale) * 0.5 + bmp.offsetX * targetScale;
  const dy = cy - (bmp.fullH * targetScale) * 0.56 + bmp.offsetY * targetScale;
  const dw = bmp.width * targetScale;
  const dh = bmp.height * targetScale;

  ctx.drawImage(targetCanvas, dx, dy, dw, dh);
  return true;
}

function resolveArenaFloorColors(biome, director) {
  if (!director || director.ngPlus === 0) return biome;
  if (director.mapTier === 'open_field') {
    return {
      ...biome,
      bgHex: '#040806',
      floorHex: '#09120b',
      gridLineHex: '#122215',
      borderHex: '#2f4b2f',
    };
  }
  if (director.mapTier === 'tristram_dungeon') {
    return {
      ...biome,
      bgHex: '#070504',
      floorHex: '#120d09',
      gridLineHex: '#241810',
      borderHex: '#634321',
    };
  }
  if (director.mapTier === 'stormpeak_maze') {
    return {
      ...biome,
      bgHex: '#04070d',
      floorHex: '#0a121f',
      gridLineHex: '#15253f',
      borderHex: '#2b4b75',
    };
  }
  return biome;
}

const staticFloorCache = { key: '', canvas: null };

function getStaticFloorLayer(w, h, fx, fy, fw, fh, biome, mapTier) {
  if (typeof document === 'undefined') return null;
  const key = `${w}:${h}:${fx}:${fy}:${biome.bgHex}:${biome.floorHex}:${biome.gridLineHex}:${biome.borderHex}:${mapTier || ''}`;
  if (staticFloorCache.canvas && staticFloorCache.key === key) return staticFloorCache.canvas;

  const off = staticFloorCache.canvas || document.createElement('canvas');
  off.width = w;
  off.height = h;
  const octx = off.getContext('2d');
  if (!octx) return null;

  octx.fillStyle = biome.bgHex;
  octx.fillRect(0, 0, w, h);
  octx.fillStyle = biome.floorHex;
  octx.fillRect(fx, fy, fw, fh);

  octx.strokeStyle = biome.gridLineHex;
  octx.lineWidth = 1;
  octx.beginPath();
  for (let gx = fx + 64; gx < fx + fw; gx += 64) { octx.moveTo(gx, fy); octx.lineTo(gx, fy + fh); }
  for (let gy = fy + 64; gy < fy + fh; gy += 64) { octx.moveTo(fx, gy); octx.lineTo(fx + fw, gy); }
  octx.stroke();

  octx.strokeStyle = biome.borderHex;
  octx.lineWidth = 2.5;
  octx.strokeRect(fx, fy, fw, fh);

  paintStaticTerrainFloor(octx, fx, fy, fw, fh, biome);

  staticFloorCache.key = key;
  staticFloorCache.canvas = off;
  return off;
}

function drawPainterlyTacticalPip(ctx, x, y, tick = 0, goldHex = D2_CHROME_PALETTE.antiqueGold) {
  ctx.save();
  ctx.translate(x, y);
  // Subtle directional rune ticks (no flat rotated diamond polygon!)
  const spin = tick * 0.03;
  ctx.font = '800 9px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = goldHex;
  for (let k = 0; k < 4; k++) {
    const a = spin + (k * Math.PI) / 2;
    ctx.fillText('·', Math.cos(a) * 8.5, Math.sin(a) * 8.5);
  }
  // Compact 3D-lit astral center pip (shadow + core + top-left specular highlight)
  ctx.fillStyle = 'rgba(7, 10, 18, 0.9)';
  ctx.beginPath();
  ctx.arc(0, 0, 4.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = goldHex;
  ctx.beginPath();
  ctx.arc(0, 0, 3.0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fef9c3';
  ctx.beginPath();
  ctx.arc(-0.9, -0.9, 1.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function prewarmRendererStamps(ctx, streamer, dims = { width: 1280, height: 720, marginX: 56, marginY: 64 }, biome = null, mapTier = '') {
  if (!streamer) return 0;
  const w = Number(dims?.width) || 1280;
  const h = Number(dims?.height) || 720;
  const fx = Number(dims?.marginX) || 56;
  const fy = Number(dims?.marginY) || 64;
  const fw = w - fx * 2;
  const fh = h - fy - 28;
  let warmed = 0;

  // 1. Touch canvas glyph rasterizer off combat critical path (WC3 first-cast preload)
  if (ctx && typeof ctx.save === 'function') {
    ctx.save();
    ctx.globalAlpha = 0.001;
    ctx.font = '700 10px "JetBrains Mono", Consolas, monospace';
    ctx.fillStyle = '#000000';
    ctx.fillText('.:*@+=#', -200, -200);
    ctx.restore();
    warmed++;
  }

  // 2. Pre-bake Layer 1-2 static floor layer
  if (biome) {
    getStaticFloorLayer(w, h, fx, fy, fw, fh, biome, mapTier);
    warmed++;
  }

  // 3. Pre-bake hero light, arena vignette, and low-HP border radial stamps
  if (typeof streamer.getRadialStamp === 'function') {
    streamer.getRadialStamp(
      'hero_light:270:q',
      135, 135, 67.5, 67.5, 4.5, 67.5, 67.5, 67.5,
      [[0, 'rgba(201, 162, 39, 0.14)'], [0.45, 'rgba(56, 189, 248, 0.06)'], [1, 'rgba(0, 0, 0, 0)']]
    );
    const vigPad = 80;
    const qVigW = Math.max(64, Math.round((w + vigPad * 2) * 0.25));
    const qVigH = Math.max(48, Math.round((h + vigPad * 2) * 0.25));
    streamer.getRadialStamp(
      `vignette:${w}x${h}:${Math.round(fw)}x${Math.round(fh)}:q`,
      qVigW, qVigH, qVigW * 0.5, qVigH * 0.5, Math.min(fw, fh) * 0.25 * 0.25,
      qVigW * 0.5, qVigH * 0.5, w * 0.72 * 0.25,
      [[0, 'rgba(0,0,0,0)'], [1, 'rgba(3, 3, 6, 0.52)']]
    );
    const qLw = Math.max(64, Math.round(w * 0.25));
    const qLh = Math.max(48, Math.round(h * 0.25));
    streamer.getRadialStamp(
      `low_hp:${w}x${h}:q`,
      qLw, qLh, qLw * 0.5, qLh * 0.5, qLh * 0.28,
      qLw * 0.5, qLh * 0.5, qLw * 0.72,
      [[0, 'rgba(0,0,0,0)'], [1, 'rgba(225, 29, 72, 1)']]
    );
    warmed += 3;
  }

  // 4. Pre-bake Frost dense ASCII zone stamps off combat path
  getFrostA04PillarStamp(0);
  getFrostA04PillarStamp(1);
  getFrostA04PillarStamp(2);
  getFrostA05CloudStamp();
  getFrostA05IcicleStamp(true);
  getFrostA05IcicleStamp(false);
  getFrostA06SpireStamp();
  warmed += 7;
  return warmed;
}

export function renderArenaFrame(ctx, state, director, streamer, options = {}) {
  streamer?.beginFrame?.();
  const effectCullLevel = Math.max(0, Math.min(2, Number(options.effectCullLevel) || 0));
  const w = state.arenaW;
  const h = state.arenaH;
  const baseBiome = director?.biome || getBiomeForWave(director?.wave || 1);
  const biome = resolveArenaFloorColors(baseBiome, director);
  const pal = getSemanticPalette(options.colorblindMode || 'off');
  const shakeScale = options.shakeScale ?? 0.85;
  const p = state.player;
  const fx = state.marginX;
  const fy = state.marginY;
  const fw = w - state.marginX * 2;
  const fh = h - state.marginY - 28;

  ctx.save();
  // Layer 1 & 2: Static offscreen cached background + playable floor + grid
  ctx.fillStyle = biome.bgHex;
  ctx.fillRect(0, 0, w, h);
  ctx.translate(state.shakeOffsetX * shakeScale, state.shakeOffsetY * shakeScale);

  const floorLayer = getStaticFloorLayer(w, h, fx, fy, fw, fh, biome, director?.mapTier);
  if (floorLayer) {
    ctx.drawImage(floorLayer, 0, 0);
  } else {
    ctx.fillStyle = biome.floorHex;
    ctx.fillRect(fx, fy, fw, fh);
    ctx.strokeStyle = biome.gridLineHex;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let gx = fx + 64; gx < fx + fw; gx += 64) { ctx.moveTo(gx, fy); ctx.lineTo(gx, fy + fh); }
    for (let gy = fy + 64; gy < fy + fh; gy += 64) { ctx.moveTo(fx, gy); ctx.lineTo(fx + fw, gy); }
    ctx.stroke();
    ctx.strokeStyle = biome.borderHex;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(fx, fy, fw, fh);
  }

  // Layer 3: Hero-Only Radial Light Radius & Arena Vignette (1/4-res LRU-cached offscreen stamps)
  const lightX = p.isDead ? (p.deadX || p.x) : p.x;
  const lightY = p.isDead ? (p.deadY || p.y) : p.y;
  const heroLightStamp = streamer?.getRadialStamp?.(
    'hero_light:270:q',
    135,
    135,
    67.5,
    67.5,
    4.5,
    67.5,
    67.5,
    67.5,
    [
      [0, 'rgba(201, 162, 39, 0.14)'],
      [0.45, 'rgba(56, 189, 248, 0.06)'],
      [1, 'rgba(0, 0, 0, 0)'],
    ]
  );
  const vigPad = 80;
  const vigW = w + vigPad * 2;
  const vigH = h + vigPad * 2;
  const qVigW = Math.max(64, Math.round(vigW * 0.25));
  const qVigH = Math.max(48, Math.round(vigH * 0.25));
  const vigStamp = streamer?.getRadialStamp?.(
    `vignette:${w}x${h}:${Math.round(fw)}x${Math.round(fh)}:q`,
    qVigW,
    qVigH,
    qVigW * 0.5,
    qVigH * 0.5,
    Math.min(fw, fh) * 0.25 * 0.25,
    qVigW * 0.5,
    qVigH * 0.5,
    w * 0.72 * 0.25,
    [
      [0, 'rgba(0,0,0,0)'],
      [1, 'rgba(3, 3, 6, 0.52)'],
    ]
  );
  if ((heroLightStamp && heroLightStamp.canvas) || (vigStamp && vigStamp.canvas)) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(fx, fy, fw, fh);
    ctx.clip();
    if (heroLightStamp && heroLightStamp.canvas) {
      ctx.drawImage(heroLightStamp.canvas, lightX - 270, lightY - 270, 540, 540);
    }
    if (vigStamp && vigStamp.canvas) {
      const shiftX = Math.max(-vigPad, Math.min(vigPad, (lightX - w * 0.5) * 0.22));
      const shiftY = Math.max(-vigPad, Math.min(vigPad, (lightY - h * 0.5) * 0.22));
      ctx.drawImage(vigStamp.canvas, -vigPad + shiftX, -vigPad + shiftY, vigW, vigH);
    }
    // One-Lens Biome Atmospheric Grade (floor & shadow plane only — keeps threats & hurtbox pure)
    const lensGrade = resolveOneLensBiomeGrade(biome);
    if (lensGrade?.washRgba) {
      ctx.fillStyle = lensGrade.washRgba;
      ctx.fillRect(fx, fy, fw, fh);
      ctx.strokeStyle = lensGrade.edgeTint;
      ctx.lineWidth = 2;
      ctx.strokeRect(fx + 1, fy + 1, fw - 2, fh - 2);
    }
    ctx.restore();
  }
  if ('imageSmoothingEnabled' in ctx) ctx.imageSmoothingEnabled = false;

  // Kinetic Boss Entrance / Defeat Floor Geometry (non-damaging spectacle — culled at level 2 under heavy load)
  const bossCue = effectCullLevel < 2 ? options.presentation?.bossCue : null;
  if (bossCue?.active) {
    const t = Math.min(1, bossCue.frame / Math.max(1, bossCue.totalFrames));
    ctx.save();
    if (bossCue.kind === 'frost_entrance') {
      const iceR = 32 + Math.sin(t * Math.PI) * 96;
      ctx.strokeStyle = '#7dd3fc';
      ctx.globalAlpha = 0.65 * (1 - t * 0.45);
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      for (let s = 0; s < 6; s++) {
        const a = (Math.PI * 2 * s) / 6 + t * 0.4;
        const px = bossCue.x + Math.cos(a) * iceR;
        const py = 210 + Math.sin(a) * iceR * 0.55;
        if (s === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
      ctx.fill();
      ctx.stroke();
    } else if (bossCue.kind === 'frost_shatter') {
      ctx.strokeStyle = '#bae6fd';
      ctx.globalAlpha = Math.max(0, 1 - t);
      ctx.lineWidth = 2.5;
      for (let s = 0; s < 10; s++) {
        const a = (Math.PI * 2 * s) / 10 + 0.18;
        const r0 = 18 + t * 44;
        const r1 = r0 + 24 + (1 - t) * 42;
        ctx.beginPath();
        ctx.moveTo(bossCue.x + Math.cos(a) * r0, bossCue.y + Math.sin(a) * r0 * 0.65);
        ctx.lineTo(bossCue.x + Math.cos(a) * r1, bossCue.y + Math.sin(a) * r1 * 0.65);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // Layer 4: Telegraphs & Floor-Plane Elliptical Hitboxes
  const hbs = state.pools.hitboxes;
  for (let i = 0; i < hbs.length; i++) if (hbs[i].active) drawTelegraphShape(ctx, hbs[i], pal, state.tick);

  // Layer 4.5: Sandbox Attack Zones (Frost Stages/Blizzard/Barrier/Spires, Caltrops, Cards, Bungee Wall, Fire Seal, Honey Puddles)
  drawSandboxAttackZones(ctx, state, streamer);

  // Layer 5: Secret Floor Objects (5 Signs, 5 Feathers, 3 Stones) & Drop Skill Pickups
  for (let i = 0; i < (state.secretObjects || []).length; i++) {
    const obj = state.secretObjects[i];
    const pulse = 0.65 + Math.sin(state.tick * 0.1 + i) * 0.3;
    ctx.save();
    ctx.strokeStyle = D2_CHROME_PALETTE.antiqueGold;
    ctx.globalAlpha = pulse;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(obj.x, obj.y + 8, 20, 10, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
    const secKey = obj.kind === 'feather'
      ? 'feather'
      : obj.kind === 'sign'
        ? `sign_${obj.signId.toLowerCase()}`
        : obj.kind === 'stone'
          ? 'stone_storm'
          : obj.kind === 'butcher_seal'
            ? 'porkking_seal'
            : null;
    const bmp = secKey ? getSecretBitmap(streamer, secKey) : null;
    if (!blitCroppedSprite(ctx, bmp, obj.x, obj.y - 4, 0.85, false)) {
      ctx.fillStyle = obj.kind === 'stone' ? '#38bdf8' : '#c9a227';
      ctx.beginPath();
      ctx.arc(obj.x, obj.y - 4, 9, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.font = '700 11px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#e7d9b4';
    ctx.fillText(obj.label || obj.kind, obj.x, obj.y - 26);
    ctx.restore();
  }

  // Citadel interactive exploration anchors (Cracked Cache / Ember Vent / Rune Pylon / Prism Mirror)
  for (let i = 0; i < (state.citadelProps || []).length; i++) {
    const cp = state.citadelProps[i];
    if (!cp) continue;
    const isSpent = Boolean(cp.triggered);
    const onCd = (cp.cooldown || 0) > 0;
    const propCol = cp.kind === 'cracked_cache'
      ? '#fb923c'
      : cp.kind === 'ember_vent'
        ? '#38bdf8'
        : cp.kind === 'rune_pylon'
          ? '#facc15'
          : '#e879f9';
    const propGlyph = cp.kind === 'cracked_cache'
      ? '[▓#▓]'
      : cp.kind === 'ember_vent'
        ? '{*≈*}'
        : cp.kind === 'rune_pylon'
          ? '║✦║'
          : '<◇>';
    ctx.save();
    ctx.globalAlpha = isSpent ? 0.28 : (onCd ? 0.55 : 0.88);
    ctx.fillStyle = 'rgba(4, 6, 12, 0.72)';
    ctx.beginPath();
    ctx.ellipse(cp.x, cp.y + 8, 16, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = '800 12px "JetBrains Mono", Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(4, 6, 12, 0.92)';
    ctx.fillText(propGlyph, cp.x + 1, cp.y + 1);
    ctx.fillStyle = isSpent ? '#64748b' : propCol;
    ctx.fillText(propGlyph, cp.x, cp.y);
    ctx.restore();
  }

  for (let i = 0; i < (state.dropPickups || []).length; i++) {
    const pk = state.dropPickups[i];
    drawDropRelicOnCanvas(ctx, pk, p, state.tick, i);
  }
  for (let i = 0; i < (state.absorbingDropRelics || []).length; i++) {
    const ab = state.absorbingDropRelics[i];
    drawDropRelicOnCanvas(ctx, ab, p, state.tick, i);
  }

  // Layer 6: Ground Loot Drops
  const itemsPack = streamer?.rawPacks?.get('core_items');
  for (let i = 0; i < state.groundDrops.length; i++) {
    const drop = state.groundDrops[i];
    const rCol = RARITY_COLORS[drop.item.rarity] || '#60a5fa';
    const bob = Math.sin(state.tick * 0.09 + i) * 3;
    if (drop.item.rarity !== 'Magic') {
      const beamStamp = getVerticalBeamStamp(rCol, 20, 70, '66');
      if (beamStamp) {
        ctx.drawImage(beamStamp, drop.x - 10, drop.y - 70, 20, 70);
      } else {
        ctx.save();
        ctx.globalAlpha = 0.28;
        ctx.fillStyle = rCol;
        ctx.fillRect(drop.x - 10, drop.y - 70, 20, 70);
        ctx.restore();
      }
    }
    ctx.fillStyle = 'rgba(2, 6, 23, 0.72)';
    ctx.beginPath();
    ctx.ellipse(drop.x, drop.y + 10, 14, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    let drewItem = false;
    const iconCanvas = sharedItemIconAtlas.getIconCanvas(drop.item, 36, { auraOn: drop.item.rarity !== 'Magic' });
    if (iconCanvas) {
      ctx.drawImage(iconCanvas, drop.x - 18, drop.y - 18 + bob, 36, 36);
      drewItem = true;
    } else {
      const itemArt = itemsPack?.items?.[drop.item.type];
      if (itemArt) {
        const spinKey = (Math.floor(state.tick / 18) % 2 === 1 && itemArt.spinB) ? 'spinB' : 'spinA';
        const rle = itemArt[spinKey] || itemArt.spinA || itemArt.hero;
        const bmp = rle ? fetchFrameNonBlocking(streamer, 'core_items', `drop:${drop.item.type}:${spinKey}`, rle, itemsPack.palette, 1.4, 2.2, [`drop:${drop.item.type}:spinA`], 1) : null;
        if (bmp) drewItem = blitCroppedSprite(ctx, bmp, drop.x, drop.y + bob, 1.0, false);
      }
    }
    if (!drewItem) {
      ctx.fillStyle = rCol;
      ctx.beginPath();
      ctx.arc(drop.x, drop.y + bob, 7, 0, Math.PI * 2);
      ctx.fill();
    }

    const dist = Math.hypot(p.x - drop.x, p.y - drop.y);
    if (dist < 140 || drop.item.rarity === 'Mythic' || drop.item.rarity === 'Set' || drop.item.rarity === 'Unique') {
      ctx.save();
      ctx.font = '700 11px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      const stars = drop.item.stars ? ` ${'★'.repeat(drop.item.stars)}` : '';
      const label = dist < 76 ? `[F] ${drop.item.name}${stars} · [G] +${drop.item.goldValue}g` : `${drop.item.name}${stars}`;
      const tw = ctx.measureText(label).width + 14;
      ctx.fillStyle = 'rgba(11, 11, 13, 0.92)';
      ctx.strokeStyle = rCol;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(drop.x - tw * 0.5, drop.y - 36 + bob, tw, 18, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = rCol;
      ctx.fillText(label, drop.x, drop.y - 23 + bob);
      ctx.restore();
    }
  }

  // Layer 7: Floor Shadows (always anchored on ground footY) + Boss/Elite-Only Ground Auras
  ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
  ctx.beginPath();
  ctx.ellipse(lightX, lightY + (p.isDead ? 6 : HERO_FOOT_OFFSET_Y), 26, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < state.enemies.length; i++) {
    const en = state.enemies[i];
    if (en.dead || en.hp <= 0) continue;
    const footY = en.y + (en.isBoss ? BOSS_FOOT_OFFSET_Y : MOB_FOOT_OFFSET_Y);
    const liftShrink = en.isBoss ? Math.max(0.55, 1 - (en.liftY || 0) / 140) : 1.0;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
    ctx.beginPath();
    ctx.ellipse(en.x, footY, en.hurtboxRadius * 1.15 * liftShrink, (en.isBoss ? 14 : 8) * liftShrink, 0, 0, Math.PI * 2);
    ctx.fill();

    // Boss & Elite-only ground aura rings (regular mobs stay crisp without floor aura rings)
    const isElite = en.entityId === 'mob_pig_elite' || en.entityId === 'mob_tank' || en.isGoldGoblin;
    if (en.isBoss || isElite) {
      ctx.save();
      ctx.strokeStyle = en.isBoss ? (en.phase2 ? 'rgba(244, 63, 94, 0.65)' : (en.accentHex || '#c9a227')) : '#facc15';
      ctx.globalAlpha = en.isBoss ? 0.55 : 0.45;
      ctx.lineWidth = en.isBoss ? 2.2 : 1.5;
      ctx.beginPath();
      const pulseR = Math.sin(state.tick * 0.1 + i) * (en.isBoss ? 3.5 : 1.5);
      ctx.ellipse(en.x, footY, en.hurtboxRadius * 1.32 + pulseR, en.isBoss ? 15 : 9, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  // Layer 8 & 9: 2.5D Depth-Sorted Actors (Hero, Bosses with liftY + attack scale guard, Mobs)
  if (state.spaceInvaders?.active) {
    const si = state.spaceInvaders;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '800 18px monospace';
    for (let i = 0; i < si.invaders.length; i++) {
      const inv = si.invaders[i];
      if (!inv.alive) continue;
      ctx.fillStyle = 'rgba(11, 11, 13, 0.88)';
      ctx.strokeStyle = inv.colorHex;
      ctx.lineWidth = 1.5;
      ctx.fillRect(inv.x - 36, inv.y - 16, 72, 32);
      ctx.strokeRect(inv.x - 36, inv.y - 16, 72, 32);
      ctx.fillStyle = inv.colorHex;
      ctx.fillText(inv.glyph, inv.x, inv.y);
    }
    ctx.font = '800 12px Georgia, serif';
    for (let i = 0; i < si.fallingRelics.length; i++) {
      const rel = si.fallingRelics[i];
      ctx.fillStyle = '#0b0b0d';
      ctx.strokeStyle = D2_CHROME_PALETTE.antiqueGold;
      ctx.fillRect(rel.x - 42, rel.y - 11, 84, 22);
      ctx.strokeRect(rel.x - 42, rel.y - 11, 84, 22);
      ctx.fillStyle = D2_CHROME_PALETTE.antiqueGold;
      ctx.fillText(`★ ${rel.skill}`, rel.x, rel.y);
    }
    ctx.restore();
  }

  const drawActors = state._drawActorsScratch || (state._drawActorsScratch = []);
  let actorCount = 0;
  if (!drawActors[actorCount]) drawActors[actorCount] = { kind: 'hero', en: null, feetY: 0 };
  drawActors[actorCount].kind = 'hero';
  drawActors[actorCount].en = null;
  drawActors[actorCount].feetY = (p.isDead ? (p.deadY || p.y) : p.y) + HERO_FOOT_OFFSET_Y;
  actorCount++;

  for (let i = 0; i < state.enemies.length; i++) {
    const en = state.enemies[i];
    if (en.dead || en.hp <= 0) continue;
    if (!drawActors[actorCount]) drawActors[actorCount] = { kind: 'enemy', en: null, feetY: 0 };
    drawActors[actorCount].kind = 'enemy';
    drawActors[actorCount].en = en;
    drawActors[actorCount].feetY = en.y + (en.isBoss ? BOSS_FOOT_OFFSET_Y : MOB_FOOT_OFFSET_Y);
    actorCount++;
  }
  for (let i = 1; i < actorCount; i++) {
    const keyActor = drawActors[i];
    const keyFeet = keyActor.feetY;
    let j = i - 1;
    while (j >= 0 && drawActors[j].feetY > keyFeet) {
      drawActors[j + 1] = drawActors[j];
      j--;
    }
    drawActors[j + 1] = keyActor;
  }

  for (let ai = 0; ai < actorCount; ai++) {
    const actor = drawActors[ai];
    if (actor.kind === 'hero') {
      if (p.hp > 0 && !p.isDead) {
        const heroBmp = getHeroBitmap(streamer, p);
        renderHeroAvatarRig(ctx, state, p, streamer, heroBmp);
        // Locked 0.85 inner hurtbox core (outer 15% of player sprite passes harmlessly; no dodge graze bonus)
        const innerR = (p.hurtboxRadius || 15) * ENGINE_CONSTANTS.HITBOX_FORGIVENESS_SCALE;
        ctx.save();
        ctx.fillStyle = 'rgba(248, 250, 252, 0.88)';
        ctx.strokeStyle = 'rgba(14, 165, 233, 0.92)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(p.x, p.y, Math.max(3.5, innerR * 0.34), 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      } else {
        const deadBmp = getHeroBitmap(streamer, p, 'dead');
        renderHeroAvatarRig(ctx, state, p, streamer, deadBmp, { deadBmp });
      }
      continue;
    }

    const en = actor.en;
    if (en.isBoss) {
      const bBmp = getBossBitmap(streamer, en);
      const bPack = streamer?.rawPacks?.get(en.packKey);
      const toeOffsetRows = getPackNeutralToeOffset(bPack, en.facingDir || 'S');
      const frameScaleGuard = computeBossFrameScaleFactor(
        bPack,
        en.bossId,
        en.attackState === 'casting',
        en.facingDir || 'S',
        en.attackId || 'A01'
      );
      const hsFreeze = (en.visualHitstopFrames || 0) > 0;
      const hsJitterX = hsFreeze ? ((state.tick % 2 === 0 ? 1 : -1) * 1.6) : 0;
      const hsJitterY = hsFreeze ? ((state.tick % 3 === 0 ? -1 : 1) * 0.9) : 0;
      const drawX = en.x + hsJitterX;
      const drawY = en.y + BOSS_FOOT_OFFSET_Y - (en.liftY || 0) + hsJitterY;
      // CMP-09 Material-Aware ASCII Secondary Motion (purely visual spring trail matching boss palette — zero hurtbox mutation, zero gradients/filters)
      const secBind = BOSS_SECONDARY_MOTION_BINDINGS[en.bossId];
      if (secBind && Array.isArray(secBind.glyphRows) && secBind.glyphRows.length > 0) {
        if (!en._secSpring) {
          en._secSpring = createSecondarySpringState(secBind.material);
        }
        const atkImp = en.attackState === 'casting' ? Math.sin((en.castTick || 0) * 0.45) * 2.2 : 0;
        const impX = atkImp * Math.cos(en.castAngle || 0);
        const impY = atkImp * Math.sin(en.castAngle || 0) * 0.6;
        const spr = hsFreeze
          ? en._secSpring
          : stepSecondarySpring(en._secSpring, en.x, en.y, state.tick || 0, impX, impY);
        const scale = en.scale || 1;
        const ancY = drawY + secBind.anchorY * scale;
        const rowCount = secBind.glyphRows.length;
        const rowStep = (secBind.dropLen * scale) / Math.max(1, rowCount);
        const fontSize = Math.max(9, Math.round(11 * scale));
        ctx.save();
        ctx.font = `700 ${fontSize}px monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        for (let rIdx = 0; rIdx < rowCount; rIdx++) {
          const frac = (rIdx + 0.5) / rowCount;
          const rx = drawX + spr.dispX * (0.28 + frac * 0.92);
          const ry = ancY + rIdx * rowStep + spr.dispY * (0.18 + frac * 0.55);
          ctx.fillStyle = rIdx === rowCount - 1 ? secBind.trimHex : secBind.primaryHex;
          ctx.fillText(secBind.glyphRows[rIdx], rx, ry);
        }
        ctx.restore();
      }
      if (!blitGroundAnchoredSprite(ctx, bBmp, drawX, drawY, 0.62 * (en.scale || 1) * frameScaleGuard, en.hitFlashFrames > 0 || hsFreeze, streamer, toeOffsetRows)) {
        const cy = en.y - (en.liftY || 0) + hsJitterY;
        const r = Math.max(22, en.hurtboxRadius || 32);
        ctx.save();
        ctx.strokeStyle = en.accentHex || '#d4a938';
        ctx.lineWidth = 1.5;
        ctx.globalAlpha = 0.72;
        ctx.beginPath();
        ctx.moveTo(drawX, cy - r);
        ctx.lineTo(drawX + r * 0.85, cy);
        ctx.lineTo(drawX, cy + r);
        ctx.lineTo(drawX - r * 0.85, cy);
        ctx.closePath();
        ctx.stroke();
        ctx.setLineDash([4, 4]);
        ctx.globalAlpha = 0.42;
        ctx.beginPath();
        ctx.arc(drawX, cy, r * 0.62, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#fde68a';
        ctx.globalAlpha = 0.85;
        ctx.font = '700 12px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('◇', drawX, cy);
        ctx.restore();
      }
    } else if (en.isSwattableMinion && en.bossPackKey && en.spriteKey) {
      const beePack = streamer?.rawPacks?.get(en.bossPackKey);
      const beeRle = beePack?.projectiles?.[en.spriteKey];
      let drewBee = false;
      ctx.save();
      if ((en.spawnGraceFrames || 0) > 0) {
        ctx.globalAlpha = 0.45 + 0.35 * Math.sin((en.spawnGraceFrames || 0) * 0.4);
      }
      if (beePack && beeRle) {
        const { cellW, cellH } = resolveCanonicalProjectileCellMetrics(beeRle, { radius: 14 });
        const beeBmp = fetchProjectileBitmap(streamer, en.bossPackKey, `bee:${en.spriteKey}`, beeRle, beePack.palette, cellW, cellH, [], 3);
        drewBee = blitCroppedSprite(ctx, beeBmp, en.x, en.y, 1.0, en.hitFlashFrames > 0, streamer);
      }
      if (!drewBee) {
        drawProceduralAsciiProjectile(ctx, { x: en.x, y: en.y, angle: 0, radius: 11, lifeFrames: state.tick }, {
          glyph: '=(#)>', altGlyph: '=(*)>', primaryHex: '#fbbf24', accentHex: '#fef08a', shadowHex: 'rgba(15,23,42,0.45)',
        }, state.tick);
      }
      ctx.fillStyle = '#fde047';
      ctx.font = '800 9px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('1-HP', en.x, en.y - 18);
      ctx.restore();
    } else {
      const mBmp = getMobBitmap(streamer, en);
      ctx.save();
      if ((en.spawnGraceFrames || 0) > 0) {
        ctx.globalAlpha = 0.45 + 0.35 * Math.sin((en.spawnGraceFrames || 0) * 0.4);
      }
      if (!blitGroundAnchoredSprite(ctx, mBmp, en.x, en.y + MOB_FOOT_OFFSET_Y, 0.36 * (en.scale || 1), en.hitFlashFrames > 0, streamer, 0)) {
        ctx.fillStyle = en.accentHex || '#fb7185';
        ctx.beginPath();
        ctx.arc(en.x, en.y, en.hurtboxRadius, 0, Math.PI * 2);
        ctx.fill();
      }
      if (en.hp < en.maxHp) {
        const bw = 34;
        ctx.fillStyle = 'rgba(11, 11, 13, 0.85)';
        ctx.fillRect(en.x - bw * 0.5, en.y - en.hurtboxRadius - 12, bw, 4);
        ctx.fillStyle = en.isGoldGoblin ? '#facc15' : '#f43f5e';
        ctx.fillRect(en.x - bw * 0.5, en.y - en.hurtboxRadius - 12, bw * (en.hp / en.maxHp), 4);
      }
      ctx.restore();
    }

    // Active elemental aura & armor shred indicator badge
    if ((en.auraFrames > 0 && en.auraElement) || (en.armorShredFrames || 0) > 0) {
      const auraEl = en.auraFrames > 0 ? en.auraElement : 'ice';
      const palA = ELEMENT_ASCII_PALETTES[auraEl] || ELEMENT_ASCII_PALETTES.physical;
      const badgeTxt = en.auraFrames > 0 && en.armorShredFrames > 0
        ? `[${auraEl.toUpperCase()}·SHRED]`
        : en.auraFrames > 0
          ? `[${auraEl.toUpperCase()}]`
          : '[SHRED]';
      ctx.save();
      ctx.font = '800 9px monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(4, 6, 12, 0.88)';
      ctx.fillRect(en.x - 24, en.y - en.hurtboxRadius - 26, 48, 11);
      ctx.fillStyle = palA.mid || '#fef08a';
      ctx.fillText(badgeTxt, en.x, en.y - en.hurtboxRadius - 17);
      ctx.restore();
    }
  }

  // Always-On Tactical Player Hurtbox, Graze Rim & Drop Skill Orbiters drawn cleanly above sprites
  if (p.hp > 0 && !p.isDead) {
    const dropEff = getEffectiveDropSkillState(state);
    if (dropEff.orbitCount > 0) {
      ctx.save();
      const slotIds = [p.dropSkillSlotA, p.dropSkillSlotB].filter(Boolean);
      const orbFrame = Math.floor(state.tick / 14) % 2;
      for (let oi = 0; oi < dropEff.orbitCount; oi++) {
        const oa = state.tick * 0.065 + (Math.PI * 2 * oi) / dropEff.orbitCount;
        const ox = p.x + Math.cos(oa) * 36;
        const oy = p.y - 8 + Math.sin(oa) * 19;
        const skA = slotIds[oi % slotIds.length] || dropEff.fullSpec?.idA || 'FIRE';
        const skB = dropEff.isCombo ? (slotIds[(oi + 1) % slotIds.length] || dropEff.fullSpec?.idB) : null;
        const orbStamp = getDropRelicStamp(skA, skB, orbFrame);
        if (orbStamp?.canvas) {
          ctx.drawImage(orbStamp.canvas, ox - 11, oy - 11, 22, 22);
        } else {
          const col = oi === 0 ? (dropEff.combo?.colorA || '#c9a227') : (dropEff.combo?.colorB || '#38bdf8');
          ctx.font = '800 11px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = col;
          ctx.fillText('*', ox, oy);
        }
      }
      ctx.restore();
    }

    const motionCue = computeHeroMotionCue(p, state.tick);
    ctx.save();
    ctx.strokeStyle = motionCue.hitFlash ? '#fef2f2' : pal.playerSafe;
    ctx.globalAlpha = motionCue.isDashing ? 0.72 : (motionCue.hitFlash ? 0.85 : 0.42);
    ctx.lineWidth = motionCue.isDashing ? 2.0 : 1.2;
    ctx.setLineDash(motionCue.isDashing ? [] : [4, 3]);
    ctx.beginPath();
    ctx.arc(p.x, p.y + motionCue.bobY * 0.25, p.hurtboxRadius * (motionCue.isDashing ? 1.12 : 1.0), 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    drawPainterlyTacticalPip(ctx, p.x, p.y, state.tick, D2_CHROME_PALETTE.antiqueGold);
  }

  // Layer 10: Projectiles (1:1 Sandbox-Parity Canonical ASCII Sprites + 2.5D Ground Shadows)
  const projs = state.pools.projectiles;
  const secretsPack = streamer?.rawPacks?.get('core_secrets');
  const projStats = {
    totalActive: 0,
    canonicalAssetReady: 0,
    canonicalAsciiDrawn: 0,
    proceduralApproved: 0,
    proceduralAsciiDrawn: 0,
    loadingCount: 0,
    missingOrInvalidCount: 0,
    missingAssetMarkersDrawn: 0,
    genericCircleFallbacks: 0,
  };
  for (let i = 0; i < projs.length; i++) {
    const pr = projs[i];
    if (!pr.active) continue;
    projStats.totalActive++;
    // One-Lens 2.5D grounding shadow beneath every active projectile
    const pShadow = computeUnifiedShadowEllipse(pr.x, pr.y, Math.max(8, pr.radius || 12), 18);
    ctx.save();
    ctx.fillStyle = ONE_LENS_VALUE_LADDER.entities.shadowRgba;
    ctx.globalAlpha = pShadow.alpha * 0.68;
    ctx.beginPath();
    ctx.ellipse(pShadow.cx, pShadow.cy, pShadow.rx, pShadow.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.save();
    if (pr.owner === 'player') {
      ctx.globalAlpha = 0.96;
      const drew = drawDenseAsciiPlayerProjectile(ctx, pr, state.tick);
      if (drew) {
        projStats.proceduralApproved++;
        projStats.proceduralAsciiDrawn++;
      }
    } else {
      // Skill-bearing mob projectiles reuse dense-ASCII skill forms at slower cadence
      if (pr.dropComboKey) {
        ctx.globalAlpha = 0.92;
        drawDenseAsciiPlayerProjectile(ctx, pr, state.tick);
        projStats.proceduralApproved++;
        projStats.proceduralAsciiDrawn++;
      } else if (!pr.packKey && !pr.spriteKey && (pr.kind === 'mob_shot' || pr.kind === 'orb')) {
        drawProceduralAsciiProjectile(ctx, pr, {
          glyph: '<*>',
          altGlyph: '<+>',
          primaryHex: pr.colorHex || '#fb7185',
          accentHex: '#fff1f2',
          shadowHex: 'rgba(2,6,23,0.4)',
        }, state.tick);
        projStats.proceduralApproved++;
        projStats.proceduralAsciiDrawn++;
      } else {
        const bPack = pr.packKey ? streamer?.rawPacks?.get(pr.packKey) : null;
        const packLoading = Boolean(pr.packKey && streamer?.inflight?.has(pr.packKey));
        const resolved = resolveCanonicalAttackFrame(bPack, pr, state.tick, { packLoading });
        let drew = false;

        if (resolved.assetState === PROJECTILE_ASSET_STATE.PROCEDURAL_EFFECT_APPROVED) {
          drawProceduralAsciiProjectile(ctx, pr, resolved.proceduralProfile, state.tick);
          drew = true;
          projStats.proceduralApproved++;
          projStats.proceduralAsciiDrawn++;
        } else if (resolved.assetState === PROJECTILE_ASSET_STATE.CANONICAL_ASSET_READY && resolved.rle && bPack) {
          const cw = resolved.cellW || pr.cellW || 1.65;
          const ch = resolved.cellH || pr.cellH || 2.55;
          const projFallbacks = pr.spriteKey ? [`bproj:${pr.spriteKey}`] : [];
          const bmp = fetchProjectileBitmap(streamer, pr.packKey, resolved.cacheKey, resolved.rle, bPack.palette, cw, ch, projFallbacks, 3);

          // 2.5D ground projection shadow beneath canonical ASCII projectile
          const shadowW = bmp ? Math.max(12, Math.min(54, bmp.width * 0.42)) : Math.max(10, (pr.radius || 14) * 0.9);
          const shadowOffY = bmp ? Math.max(10, Math.min(24, bmp.height * 0.36)) : 12;
          ctx.fillStyle = 'rgba(2, 6, 23, 0.44)';
          ctx.beginPath();
          ctx.ellipse(pr.x, pr.y + shadowOffY, shadowW, Math.max(4, shadowW * 0.32), 0, 0, Math.PI * 2);
          ctx.fill();

          if (resolved.trailRle && effectCullLevel === 0) {
            const trailBmp = fetchProjectileBitmap(streamer, pr.packKey, resolved.trailCacheKey, resolved.trailRle, bPack.palette, cw, ch, [], 2, { allowSync: false });
            if (trailBmp && trailBmp.canvas) {
              ctx.save();
              ctx.globalAlpha = 0.72;
              ctx.translate(pr.x - Math.cos(pr.angle || 0) * 14, pr.y - Math.sin(pr.angle || 0) * 14);
              if (!resolved.alreadyOriented) {
                ctx.rotate(pr.angle || 0);
                if (Math.cos(pr.angle || 0) < -0.15 && typeof ctx.scale === 'function') ctx.scale(1, -1);
              }
              ctx.drawImage(trailBmp.canvas, -trailBmp.width * 0.5, -trailBmp.height * 0.5, trailBmp.width, trailBmp.height);
              ctx.restore();
            }
          }

          if (bmp && bmp.canvas) {
            ctx.translate(pr.x, pr.y);
            if (!resolved.alreadyOriented) {
              ctx.rotate(pr.angle || 0);
              if (Math.cos(pr.angle || 0) < -0.15 && typeof ctx.scale === 'function') ctx.scale(1, -1);
            }
            if ('imageSmoothingEnabled' in ctx) ctx.imageSmoothingEnabled = true;
            if ('imageSmoothingQuality' in ctx) ctx.imageSmoothingQuality = 'high';
            ctx.drawImage(bmp.canvas, -bmp.width * 0.5, -bmp.height * 0.5, bmp.width, bmp.height);
            drew = true;
            projStats.canonicalAssetReady++;
            projStats.canonicalAsciiDrawn++;
          } else {
            // Large multi-row RLE currently rasterizing asynchronously: render subtle kinetic glyph chevron (never generic circle)
            drawProceduralAsciiProjectile(ctx, pr, {
              glyph: '>>=>>',
              altGlyph: '==>>=',
              primaryHex: pr.colorHex || '#7dd3fc',
              accentHex: '#e0f2fe',
              shadowHex: 'rgba(2,6,23,0.4)',
            }, state.tick);
            drew = true;
            projStats.loadingCount++;
          }
        } else if (resolved.assetState === PROJECTILE_ASSET_STATE.CANONICAL_ASSET_LOADING) {
          drawProceduralAsciiProjectile(ctx, pr, {
            glyph: '>>=>>',
            altGlyph: '==>>=',
            primaryHex: pr.colorHex || '#7dd3fc',
            accentHex: '#e0f2fe',
            shadowHex: 'rgba(2,6,23,0.4)',
          }, state.tick);
          drew = true;
          projStats.loadingCount++;
        }

        if (!drew) {
          // Strict creator rule: flag missing/invalid/unmapped canonical slots explicitly without generic circle fallback
          projStats.missingOrInvalidCount++;
          projStats.missingAssetMarkersDrawn++;
          recordMissingCanonicalAsset(state, pr.bossId, pr.attackId, pr.packKey, pr.spriteKey, resolved.reason || resolved.assetState, resolved.assetState);
          ctx.translate(pr.x, pr.y);
          ctx.strokeStyle = '#facc15';
          ctx.lineWidth = 1.6;
          ctx.setLineDash([4, 3]);
          ctx.beginPath();
          ctx.moveTo(0, -12);
          ctx.lineTo(12, 0);
          ctx.lineTo(0, 12);
          ctx.lineTo(-12, 0);
          ctx.closePath();
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = '#facc15';
          ctx.font = '800 9px monospace';
          ctx.textAlign = 'center';
          ctx.fillText(resolved.assetState === PROJECTILE_ASSET_STATE.CANONICAL_ATTACK_UNMAPPED ? 'UNMAPPED' : 'MISSING', 0, -16);
        }
      }
    }
    ctx.restore();
  }
  state.projectileRenderStats = projStats;

  // Layer 11: Ascending Souls (70px minor / 130px Sovereign arcs; culled at heavy load level 2)
  if (effectCullLevel < 2) {
    for (let i = 0; i < (state.ascendingSouls || []).length; i++) {
      if (effectCullLevel === 1 && (i & 1) === 1) continue;
      const sl = state.ascendingSouls[i];
      const alpha = Math.max(0, 1 - sl.life / sl.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      const beamH = sl.heightPx || 70;
      const beamW = sl.large ? 8 : 4;
      const soulColor = sl.colorHex || '#38bdf8';
      const soulStamp = getVerticalBeamStamp(soulColor, beamW, beamH, '');
      if (soulStamp) {
        ctx.drawImage(soulStamp, sl.x - beamW * 0.5, sl.y - beamH, beamW, beamH);
      } else {
        ctx.strokeStyle = soulColor;
        ctx.lineWidth = sl.large ? 6 : 3;
        ctx.beginPath();
        ctx.moveTo(sl.x, sl.y);
        ctx.quadraticCurveTo(sl.x + Math.sin(sl.life * 0.25) * (sl.large ? 18 : 8), sl.y - beamH * 0.5, sl.x, sl.y - beamH);
        ctx.stroke();
      }

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(sl.x, sl.y - beamH * 0.15, sl.large ? 7 : 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // Layer 11b: Shared Radial Wavefront Grammar (material-distinct Nova/burst lifecycle)
  renderActiveRadialWavefronts(ctx, state, effectCullLevel);

  // Layer 12: Particles (PoE dynamic effect culling under load — gameplay telegraphs/hitboxes untouched)
  const parts = state.pools.particles;
  const partStride = effectCullLevel >= 2 ? 4 : (effectCullLevel === 1 ? 2 : 1);
  ctx.save();
  ctx.font = '700 12px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < parts.length; i += partStride) {
    const pt = parts[i];
    if (!pt.active) continue;
    ctx.globalAlpha = Math.max(0, 1 - pt.life / pt.maxLife);
    ctx.fillStyle = pt.colorHex;
    if (pt.glyph) ctx.fillText(pt.glyph, pt.x, pt.y);
    else ctx.fillRect(pt.x - pt.size * 0.5, pt.y - pt.size * 0.5, pt.size, pt.size);
  }
  ctx.restore();

  // Layer 13: Floating Combat Text
  const fts = state.pools.floatTexts;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < fts.length; i++) {
    const ft = fts[i];
    if (!ft.active) continue;
    ctx.globalAlpha = Math.max(0, 1 - Math.pow(ft.life / ft.maxLife, 1.6));
    const px = Math.round(13 * ft.scale);
    ctx.font = `800 ${px}px Georgia, system-ui, serif`;
    ctx.strokeStyle = '#050608';
    ctx.lineWidth = 3;
    ctx.strokeText(ft.text, ft.x, ft.y);
    ctx.fillStyle = ft.colorHex;
    ctx.fillText(ft.text, ft.x, ft.y);
  }
  ctx.restore();
  ctx.restore();

  // Layer 14: Low-HP Pulse Border (LRU-cached full-alpha stamp modulated via globalAlpha)
  if (p.hp > 0 && p.hp / p.maxHp < 0.28) {
    const pulse = 0.22 + Math.sin(state.tick * 0.2) * 0.08;
    const qLw = Math.max(64, Math.round(w * 0.25));
    const qLh = Math.max(48, Math.round(h * 0.25));
    const lowHpStamp = streamer?.getRadialStamp?.(
      `low_hp:${w}x${h}:q`,
      qLw,
      qLh,
      qLw * 0.5,
      qLh * 0.5,
      qLh * 0.28,
      qLw * 0.5,
      qLh * 0.5,
      qLw * 0.72,
      [
        [0, 'rgba(0,0,0,0)'],
        [1, 'rgba(225, 29, 72, 1)'],
      ]
    );
    if (lowHpStamp && lowHpStamp.canvas) {
      ctx.save();
      ctx.globalAlpha = pulse;
      ctx.drawImage(lowHpStamp.canvas, 0, 0, w, h);
      ctx.restore();
    }
  }

  // Layer 15 (Dev-Only): Dual-Radius Hulls, 23° Facing Cone & Live Sim State Hash (KeyH in ?dev=1)
  if (state.debugShowHulls) {
    ctx.save();
    ctx.translate(state.shakeOffsetX || 0, state.shakeOffsetY || 0);
    const drawEntityHull = (ent, isHero = false) => {
      if (!ent || ent.dead || (Number.isFinite(ent.hp) && ent.hp <= 0)) return;
      const hull = resolveEntityHull(ent, { isHero, isBoss: Boolean(ent.isBoss), isElite: Boolean(ent.isElite) });
      const colR = Number(ent.collisionRadius || hull.collisionRadius);
      const bndR = Number(ent.boundRadius || ent.hurtboxRadius || hull.boundRadius);
      const facing = Number.isFinite(ent.facingRad) ? ent.facingRad : (Number.isFinite(ent.aimAngle) ? ent.aimAngle : 0);

      // Outer combat boundRadius ring
      ctx.strokeStyle = isHero ? '#38bdf8' : (ent.isBoss ? '#f43f5e' : '#f59e0b');
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.arc(ent.x, ent.y, bndR, 0, Math.PI * 2);
      ctx.stroke();

      // Inner impassable collisionRadius ring
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.arc(ent.x, ent.y, colR, 0, Math.PI * 2);
      ctx.stroke();

      // 23° instant-action facing cone wedge (±11.5°)
      ctx.fillStyle = 'rgba(250, 204, 21, 0.16)';
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.72)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(ent.x, ent.y);
      ctx.arc(ent.x, ent.y, bndR + 28, facing - INSTANT_FACING_HALF_RAD, facing + INSTANT_FACING_HALF_RAD);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Gold center anchor diamond
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.moveTo(ent.x, ent.y - 4);
      ctx.lineTo(ent.x + 4, ent.y);
      ctx.lineTo(ent.x, ent.y + 4);
      ctx.lineTo(ent.x - 4, ent.y);
      ctx.closePath();
      ctx.fill();

      // Hull class label
      ctx.font = '700 10px monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fef08a';
      ctx.fillText(`${hull.id} C:${colR} B:${bndR}`, ent.x, ent.y - bndR - 6);
    };

    drawEntityHull(p, true);
    for (let i = 0; i < (state.enemies || []).length; i++) {
      drawEntityHull(state.enemies[i], false);
    }
    ctx.restore();

    // Live deterministic simulation state hash readout (dev overlay only)
    const hashHex = state.lastStateHash || computeSimStateHash(state);
    ctx.save();
    ctx.fillStyle = 'rgba(2, 6, 23, 0.86)';
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 1;
    ctx.fillRect(14, h - 38, 290, 24);
    ctx.strokeRect(14, h - 38, 290, 24);
    ctx.fillStyle = '#fef08a';
    ctx.font = '700 11px monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`DEV HULLS [H] · TICK ${state.tick} · HASH #${hashHex}`, 22, h - 26);
    ctx.restore();
  }
}
