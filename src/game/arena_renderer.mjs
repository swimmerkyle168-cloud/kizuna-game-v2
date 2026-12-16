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
import { getEffectiveDropSkillState } from './combat_engine.mjs';
import { resolveCanonicalAttackFrame } from './boss_attack_catalog.mjs';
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

export { blitGroundAnchoredSprite, computeGroundAnchoredRect };

function recordMissingCanonicalAsset(state, bossId, attackId, packKey, spriteKey, reason) {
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
        const bmp = fetchFrameNonBlocking(streamer, 'boss_frost', `z:${z.kind}:${z.spriteKey}:${idx}`, arr[idx], fPack.palette, 1.0, 1.45, fb);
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
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 7;
      for (let g = 0; g < 3; g++) {
        const aStart = z.rotOffset + (Math.PI * 2 * g) / 3 + 0.34;
        const aEnd = z.rotOffset + (Math.PI * 2 * (g + 1)) / 3 - 0.34;
        ctx.beginPath();
        ctx.arc(z.x, z.y, z.radius, aStart, aEnd);
        ctx.stroke();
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
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(z.x, z.y, z.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#e0f2fe';
      for (let h = 0; h < 8; h++) {
        const ha = z.lifeFrames * 0.08 + (Math.PI * 2 * h) / 8;
        const hr = (z.radius * 0.72) * (((h * 37 + z.lifeFrames * 3) % 100) / 100);
        ctx.fillRect(z.x + Math.cos(ha) * hr, z.y + Math.sin(ha) * hr - 8, 2, 10);
      }
      ctx.restore();
      continue;
    }
    if (z.kind === 'frost_ice_spire') {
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
  const sh = hb.shape;
  const isPlayer = hb.owner === 'player';
  const isTrack = hb.phase === 'windup_track';
  const isLock = hb.phase === 'windup_lock';
  const isActive = hb.phase === 'active';

  const strokeCol = isPlayer ? pal.playerSafe : isTrack ? pal.telegraphTrack : pal.telegraphLock;
  const progress = Math.min(1, hb.elapsedFrames / Math.max(1, hb.activeStartFrame));

  ctx.save();
  if (isTrack) {
    ctx.setLineDash([9, 6]);
    ctx.lineDashOffset = -(tick * 0.8);
  } else {
    ctx.setLineDash([]);
  }

  ctx.strokeStyle = strokeCol;
  ctx.lineWidth = isActive ? 3.5 : isLock ? 2.6 : 1.8;
  ctx.fillStyle = isActive
    ? (isPlayer ? 'rgba(56, 189, 248, 0.34)' : 'rgba(244, 63, 94, 0.38)')
    : isLock
      ? 'rgba(244, 63, 94, 0.16)'
      : 'rgba(245, 158, 11, 0.09)';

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
    if (isActive && hb.followBossMotion && hb.telegraphX !== undefined && hb.telegraphY !== undefined) {
      const tX2 = hb.telegraphX2 ?? hb.telegraphX;
      const tY2 = hb.telegraphY2 ?? hb.telegraphY;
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
      ctx.fillStyle = strokeCol;
      ctx.font = '700 13px monospace';
      ctx.textBaseline = 'middle';
      ctx.globalAlpha = 0.72;
      for (let d = 24; d < segLen - 8; d += 54) ctx.fillText('>>>', d + ((tick * 1.4) % 36), 0);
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
  } else if (sh.kind === 'obb') {
    ctx.translate(sh.x, sh.y);
    ctx.rotate(sh.angle || 0);
    ctx.rect(-sh.halfW, -sh.halfH, sh.halfW * 2, sh.halfH * 2);
    ctx.fill();
    ctx.stroke();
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
  const rle = ent?.rle || ent?.dirs?.S || ent?.poses?.idle?.S;
  if (!rle) return null;
  return fetchFrameNonBlocking(streamer, 'core_secrets', `sec:${entityId}`, rle, pack.palette, 2.0, 3.0, [], 1);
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

  staticFloorCache.key = key;
  staticFloorCache.canvas = off;
  return off;
}

function drawGoldDiamond(ctx, x, y, radius = 9, strokeHex = D2_CHROME_PALETTE.antiqueGold) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.moveTo(0, -radius);
  ctx.lineTo(radius, 0);
  ctx.lineTo(0, radius);
  ctx.lineTo(-radius, 0);
  ctx.closePath();
  ctx.fillStyle = 'rgba(201, 162, 39, 0.25)';
  ctx.fill();
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = strokeHex;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 0, 2.5, 0, Math.PI * 2);
  ctx.fillStyle = '#fef08a';
  ctx.fill();
  ctx.restore();
}

export function renderArenaFrame(ctx, state, director, streamer, options = {}) {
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

  // Layer 3: Hero-Only Radial Light Radius & Arena Vignette (LRU-cached offscreen stamps)
  const lightX = p.isDead ? (p.deadX || p.x) : p.x;
  const lightY = p.isDead ? (p.deadY || p.y) : p.y;
  const heroLightStamp = streamer?.getRadialStamp?.(
    'hero_light:270',
    540,
    540,
    270,
    270,
    18,
    270,
    270,
    270,
    [
      [0, 'rgba(201, 162, 39, 0.14)'],
      [0.45, 'rgba(56, 189, 248, 0.06)'],
      [1, 'rgba(0, 0, 0, 0)'],
    ]
  );
  const vigPad = 80;
  const vigW = w + vigPad * 2;
  const vigH = h + vigPad * 2;
  const vigStamp = streamer?.getRadialStamp?.(
    `vignette:${w}x${h}:${Math.round(fw)}x${Math.round(fh)}`,
    vigW,
    vigH,
    vigW * 0.5,
    vigH * 0.5,
    Math.min(fw, fh) * 0.25,
    vigW * 0.5,
    vigH * 0.5,
    w * 0.72,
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
    ctx.restore();
  }

  // Kinetic Boss Entrance / Defeat Floor Geometry (non-damaging spectacle)
  const bossCue = options.presentation?.bossCue;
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

  for (let i = 0; i < (state.dropPickups || []).length; i++) {
    const pk = state.dropPickups[i];
    const sk = KIRBY_8_DROP_SKILLS.find((s) => s.id === pk.skillId) || KIRBY_8_DROP_SKILLS[0];
    const bob = Math.sin(state.tick * 0.12 + i) * 3;
    ctx.save();
    ctx.strokeStyle = sk.color;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(pk.x, pk.y + 10, 14, 6, 0, 0, Math.PI * 2);
    ctx.stroke();
    const bmp = getSecretBitmap(streamer, `dropskill_${sk.id.toLowerCase()}`);
    if (!blitCroppedSprite(ctx, bmp, pk.x, pk.y + bob, 0.9, false)) {
      ctx.fillStyle = sk.color;
      ctx.beginPath();
      ctx.arc(pk.x, pk.y + bob, 9, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.font = '700 10px monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = sk.color;
    ctx.fillText(`${sk.icon} ${sk.id}`, pk.x, pk.y - 18 + bob);
    ctx.restore();
  }

  // Layer 6: Ground Loot Drops
  const itemsPack = streamer?.rawPacks?.get('core_items');
  for (let i = 0; i < state.groundDrops.length; i++) {
    const drop = state.groundDrops[i];
    const rCol = RARITY_COLORS[drop.item.rarity] || '#60a5fa';
    const bob = Math.sin(state.tick * 0.09 + i) * 3;
    if (drop.item.rarity !== 'Magic') {
      const grad = ctx.createLinearGradient(drop.x, drop.y - 70, drop.x, drop.y);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(1, `${rCol}66`);
      ctx.fillStyle = grad;
      ctx.fillRect(drop.x - 10, drop.y - 70, 20, 70);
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
  ctx.ellipse(lightX, lightY + (p.isDead ? 6 : HERO_FOOT_OFFSET_Y), 22, 9, 0, 0, Math.PI * 2);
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

  const drawActors = [
    {
      kind: 'hero',
      feetY: (p.isDead ? (p.deadY || p.y) : p.y) + HERO_FOOT_OFFSET_Y,
    },
  ];
  for (let i = 0; i < state.enemies.length; i++) {
    const en = state.enemies[i];
    if (en.dead || en.hp <= 0) continue;
    drawActors.push({
      kind: 'enemy',
      en,
      feetY: en.y + (en.isBoss ? BOSS_FOOT_OFFSET_Y : MOB_FOOT_OFFSET_Y),
    });
  }
  drawActors.sort((a, b) => a.feetY - b.feetY);

  for (let ai = 0; ai < drawActors.length; ai++) {
    const actor = drawActors[ai];
    if (actor.kind === 'hero') {
      if (p.hp > 0 && !p.isDead) {
        const heroBmp = getHeroBitmap(streamer, p);
        renderHeroAvatarRig(ctx, state, p, streamer, heroBmp);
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
      const drawY = en.y + BOSS_FOOT_OFFSET_Y - (en.liftY || 0);
      if (!blitGroundAnchoredSprite(ctx, bBmp, en.x, drawY, 0.62 * (en.scale || 1) * frameScaleGuard, en.hitFlashFrames > 0, streamer, toeOffsetRows)) {
        ctx.fillStyle = en.accentHex || '#f43f5e';
        ctx.beginPath();
        ctx.arc(en.x, en.y - (en.liftY || 0), en.hurtboxRadius, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0b0b0d';
        ctx.font = '700 12px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.fillText(en.displayName.slice(0, 12), en.x, en.y - (en.liftY || 0) + 4);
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
        const beeBmp = fetchFrameNonBlocking(streamer, en.bossPackKey, `bee:${en.spriteKey}`, beeRle, beePack.palette, 0.95, 1.45, [], 2);
        drewBee = blitCroppedSprite(ctx, beeBmp, en.x, en.y, 1.0, en.hitFlashFrames > 0, streamer);
      }
      if (!drewBee) {
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.arc(en.x, en.y, 10, 0, Math.PI * 2);
        ctx.fill();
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
  }

  // Always-On Tactical Player Hurtbox, Graze Rim & Drop Skill Orbiters drawn cleanly above sprites
  if (p.hp > 0 && !p.isDead) {
    const dropEff = getEffectiveDropSkillState(state);
    if (dropEff.orbitCount > 0) {
      ctx.save();
      for (let oi = 0; oi < dropEff.orbitCount; oi++) {
        const oa = state.tick * 0.065 + (Math.PI * 2 * oi) / dropEff.orbitCount;
        const ox = p.x + Math.cos(oa) * 34;
        const oy = p.y - 6 + Math.sin(oa) * 18;
        const col = oi === 0 ? (dropEff.combo?.colorA || '#c9a227') : (dropEff.combo?.colorB || '#38bdf8');
        ctx.globalAlpha = 0.28;
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(ox, oy, 8.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.beginPath();
        ctx.arc(ox, oy, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    ctx.save();
    ctx.strokeStyle = pal.graze;
    ctx.globalAlpha = 0.42;
    ctx.lineWidth = 1.2;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.hurtboxRadius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    drawGoldDiamond(ctx, p.x, p.y, 7.5, D2_CHROME_PALETTE.antiqueGold);
  }

  // Layer 10: Projectiles
  const projs = state.pools.projectiles;
  const secretsPack = streamer?.rawPacks?.get('core_secrets');
  for (let i = 0; i < projs.length; i++) {
    const pr = projs[i];
    if (!pr.active) continue;
    ctx.save();
    if (pr.owner === 'player') {
      ctx.globalAlpha = 0.86;
      let drew = false;
      if (pr.kind === 'dropskill' && secretsPack && pr.spriteKey && secretsPack.entities?.[pr.spriteKey]) {
        const rle = secretsPack.entities[pr.spriteKey].rle;
        const bmp = rle ? fetchFrameNonBlocking(streamer, 'core_secrets', `dproj:${pr.spriteKey}`, rle, secretsPack.palette, 1.35, 2.0, [], 2) : null;
        if (bmp && bmp.canvas) {
          ctx.translate(pr.x, pr.y);
          ctx.rotate(pr.angle);
          ctx.drawImage(bmp.canvas, -bmp.width * 0.5, -bmp.height * 0.5, bmp.width, bmp.height);
          drew = true;
        }
      } else if (itemsPack && pr.spriteKey) {
        const rle = pr.kind === 'spell' ? itemsPack.specialSpells?.[pr.spriteKey]?.f0 : itemsPack.weaponProjectiles?.[pr.spriteKey];
        if (rle) {
          const bmp = fetchFrameNonBlocking(streamer, 'core_items', `proj:${pr.spriteKey}`, rle, itemsPack.palette, 1.3, 2.0, [], 2);
          if (bmp && bmp.canvas) {
            ctx.translate(pr.x, pr.y);
            ctx.rotate(pr.angle);
            ctx.drawImage(bmp.canvas, -bmp.width * 0.5, -bmp.height * 0.5, bmp.width, bmp.height);
            drew = true;
          }
        }
      }
      if (!drew) {
        ctx.translate(pr.x, pr.y);
        ctx.rotate(pr.angle);
        ctx.fillStyle = pr.colorHex;
        ctx.beginPath();
        ctx.ellipse(0, 0, pr.radius * 1.4, pr.radius * 0.65, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // Minor mob / Space Invaders shot (distinct energy dart, never boss fallback)
      if (!pr.packKey && !pr.spriteKey && (pr.kind === 'mob_shot' || pr.kind === 'orb')) {
        ctx.translate(pr.x, pr.y);
        ctx.rotate(pr.angle || 0);
        ctx.fillStyle = pr.grazed ? '#38bdf8' : (pr.colorHex || '#fb7185');
        ctx.beginPath();
        ctx.moveTo(pr.radius * 1.4, 0);
        ctx.lineTo(0, pr.radius * 0.7);
        ctx.lineTo(-pr.radius * 1.2, 0);
        ctx.lineTo(0, -pr.radius * 0.7);
        ctx.closePath();
        ctx.fill();
      } else {
        const bPack = pr.packKey ? streamer?.rawPacks?.get(pr.packKey) : null;
        const resolved = resolveCanonicalAttackFrame(bPack, pr, state.tick);
        let drew = false;
        let pendingRaster = false;
        if (resolved.ok && resolved.rle && bPack) {
          const cw = pr.cellW || 1.15;
          const ch = pr.cellH || 1.7;
          if (resolved.trailRle) {
            const trailBmp = fetchFrameNonBlocking(streamer, pr.packKey, resolved.trailCacheKey, resolved.trailRle, bPack.palette, cw, ch, [], 2);
            if (trailBmp && trailBmp.canvas) {
              ctx.save();
              ctx.globalAlpha = 0.72;
              ctx.translate(pr.x - Math.cos(pr.angle || 0) * 14, pr.y - Math.sin(pr.angle || 0) * 14);
              if (!resolved.alreadyOriented) ctx.rotate(pr.angle || 0);
              ctx.drawImage(trailBmp.canvas, -trailBmp.width * 0.5, -trailBmp.height * 0.5, trailBmp.width, trailBmp.height);
              ctx.restore();
            }
          }
          const projFallbacks = pr.spriteKey ? [`bproj:${pr.spriteKey}`] : [];
          const bmp = fetchFrameNonBlocking(streamer, pr.packKey, resolved.cacheKey, resolved.rle, bPack.palette, cw, ch, projFallbacks, 3);
          if (bmp && bmp.canvas) {
            ctx.translate(pr.x, pr.y);
            if (!resolved.alreadyOriented) ctx.rotate(pr.angle || 0);
            ctx.drawImage(bmp.canvas, -bmp.width * 0.5, -bmp.height * 0.5, bmp.width, bmp.height);
            drew = true;
          } else {
            // Canonical RLE asset exists and is queued for idle rasterization (do not false-flag missing)
            pendingRaster = true;
          }
        }
        if (!drew && pendingRaster) {
          ctx.translate(pr.x, pr.y);
          ctx.fillStyle = pr.colorHex || '#7dd3fc';
          ctx.beginPath();
          ctx.arc(0, 0, Math.max(4, pr.radius * 0.75), 0, Math.PI * 2);
          ctx.fill();
        } else if (!drew) {
          // Strict creator rule: flag missing canonical slots explicitly without generic pink fallback art
          recordMissingCanonicalAsset(state, pr.bossId, pr.attackId, pr.packKey, pr.spriteKey, resolved.reason);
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
          ctx.fillText('MISSING', 0, -16);
        }
      }
    }
    ctx.restore();
  }

  // Layer 11: Ascending Souls (70px minor / 130px Sovereign arcs)
  for (let i = 0; i < (state.ascendingSouls || []).length; i++) {
    const sl = state.ascendingSouls[i];
    const alpha = Math.max(0, 1 - sl.life / sl.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    const beamH = sl.heightPx || 70;
    const grad = ctx.createLinearGradient(sl.x, sl.y, sl.x, sl.y - beamH);
    grad.addColorStop(0, sl.colorHex || '#38bdf8');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.strokeStyle = grad;
    ctx.lineWidth = sl.large ? 6 : 3;
    ctx.beginPath();
    ctx.moveTo(sl.x, sl.y);
    ctx.quadraticCurveTo(sl.x + Math.sin(sl.life * 0.25) * (sl.large ? 18 : 8), sl.y - beamH * 0.5, sl.x, sl.y - beamH);
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(sl.x, sl.y - beamH * 0.15, sl.large ? 7 : 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Layer 12: Particles
  const parts = state.pools.particles;
  ctx.save();
  ctx.font = '700 12px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < parts.length; i++) {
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
    const lowHpStamp = streamer?.getRadialStamp?.(
      `low_hp:${w}x${h}`,
      w,
      h,
      w * 0.5,
      h * 0.5,
      h * 0.28,
      w * 0.5,
      h * 0.5,
      w * 0.72,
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
}
