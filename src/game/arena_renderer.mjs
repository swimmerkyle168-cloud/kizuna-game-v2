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
import { RARITY_COLORS } from './loot_economy.mjs';
import { sharedItemIconAtlas } from './item_art_engine.mjs';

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
  } else if (sh.kind === 'capsule') {
    const ang = sh.angle || 0;
    const len = sh.length || 240;
    const r = sh.radius || 32;
    ctx.translate(sh.x, sh.y);
    ctx.rotate(ang);
    ctx.roundRect(-r * 0.25, -r, len + r * 0.5, r * 2, r);
    ctx.fill();
    ctx.stroke();
    if (!isActive) {
      ctx.setLineDash([]);
      ctx.fillStyle = strokeCol;
      ctx.font = '700 13px monospace';
      ctx.textBaseline = 'middle';
      ctx.globalAlpha = 0.72;
      for (let d = 36; d < len - 20; d += 54) ctx.fillText('>>>', d + ((tick * 1.4) % 36), 0);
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
  return streamer.getFrameBitmap('core_heroes', `${entity.id}:${pose}:${dir}`, rle, pack.palette, ENGINE_CONSTANTS.CELL_W, ENGINE_CONSTANTS.CELL_H);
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
  return streamer.getFrameBitmap('core_mobs', `${entity.id}:${pose}:${dir}`, rle, pack.palette, ENGINE_CONSTANTS.CELL_W, ENGINE_CONSTANTS.CELL_H);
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
    return streamer.getFrameBitmap('core_secrets', `${boss.entityId}:${dir}`, rle, pack.palette, ENGINE_CONSTANTS.CELL_W, ENGINE_CONSTANTS.CELL_H);
  }

  if (boss.isInsect) {
    const entity = pack.entities?.[boss.entityId];
    if (!entity) return null;
    const pose = boss.attackState === 'casting' ? (boss.castTick < boss.castLockTick ? 'windup' : 'active') : 'idle';
    const dir = boss.facingDir || 'S';
    const rle = entity.poses?.[pose]?.[dir] || entity.dirs?.[dir] || entity.dirs?.S;
    if (!rle) return null;
    return streamer.getFrameBitmap(boss.packKey, `${boss.entityId}:${pose}:${dir}`, rle, pack.palette, ENGINE_CONSTANTS.CELL_W, ENGINE_CONSTANTS.CELL_H);
  }

  const dir = boss.facingDir || 'S';
  let rle = null;
  let key = `${boss.bossId}:neutral:${dir}`;
  if (boss.attackState === 'casting' && pack.attacks?.[dir]?.[boss.attackId]) {
    const frames = pack.attacks[dir][boss.attackId];
    const idx = Math.max(0, Math.min(frames.length - 1, boss.attackFrame || 0));
    rle = frames[idx] || pack.neutral?.[dir];
    key = `${boss.bossId}:${boss.attackId}:${dir}:${idx}`;
  } else {
    rle = pack.neutral?.[dir] || pack.neutral?.S;
  }
  if (!rle) return null;
  return streamer.getFrameBitmap(boss.packKey, key, rle, pack.palette, ENGINE_CONSTANTS.CELL_W, ENGINE_CONSTANTS.CELL_H);
}

function getSecretBitmap(streamer, entityId) {
  const pack = streamer?.rawPacks?.get('core_secrets');
  if (!pack) return null;
  const ent = pack.entities?.[entityId];
  const rle = ent?.rle || ent?.dirs?.S || ent?.poses?.idle?.S;
  if (!rle) return null;
  return streamer.getFrameBitmap('core_secrets', `sec:${entityId}`, rle, pack.palette, 2.0, 3.0);
}

function blitCroppedSprite(ctx, bmp, cx, cy, targetScale = 1, flashWhite = false) {
  if (!bmp || !bmp.canvas) return false;
  const dx = cx - (bmp.fullW * targetScale) * 0.5 + bmp.offsetX * targetScale;
  const dy = cy - (bmp.fullH * targetScale) * 0.56 + bmp.offsetY * targetScale;
  const dw = bmp.width * targetScale;
  const dh = bmp.height * targetScale;

  if (flashWhite) {
    ctx.save();
    ctx.filter = 'brightness(3.2) contrast(1.6)';
    ctx.drawImage(bmp.canvas, dx, dy, dw, dh);
    ctx.restore();
  } else {
    ctx.drawImage(bmp.canvas, dx, dy, dw, dh);
  }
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

  ctx.save();
  // Layer 1: Dark Abyssal Background (Value Hierarchy: background strictly darker than playable floor)
  ctx.fillStyle = biome.bgHex;
  ctx.fillRect(0, 0, w, h);
  ctx.translate(state.shakeOffsetX * shakeScale, state.shakeOffsetY * shakeScale);

  // Layer 2: Playable Arena Floor
  const fx = state.marginX;
  const fy = state.marginY;
  const fw = w - state.marginX * 2;
  const fh = h - state.marginY - 28;
  ctx.fillStyle = biome.floorHex;
  ctx.fillRect(fx, fy, fw, fh);

  ctx.strokeStyle = biome.gridLineHex;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let gx = fx + 64; gx < fx + fw; gx += 64) { ctx.moveTo(gx, fy); ctx.lineTo(gx, fy + fh); }
  for (let gy = fy + 64; gy < fy + fh; gy += 64) { ctx.moveTo(fx, gy); ctx.lineTo(fx + fw, gy); }
  ctx.stroke();

  // Subtle D2 floor border + Stormpeak Maze pillar markers in NG+2
  ctx.strokeStyle = biome.borderHex;
  ctx.lineWidth = 2.5;
  ctx.strokeRect(fx, fy, fw, fh);

  // Layer 3: Hero-Only Radial Light Radius (No light aura circles around mobs!)
  const lightX = p.isDead ? (p.deadX || p.x) : p.x;
  const lightY = p.isDead ? (p.deadY || p.y) : p.y;
  const heroGlow = ctx.createRadialGradient(lightX, lightY, 18, lightX, lightY, 270);
  heroGlow.addColorStop(0, 'rgba(201, 162, 39, 0.14)');
  heroGlow.addColorStop(0.45, 'rgba(56, 189, 248, 0.06)');
  heroGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = heroGlow;
  ctx.fillRect(fx, fy, fw, fh);

  // Subtle dark-fantasy edge shadow vignette so center floor stays luminous around player
  const vig = ctx.createRadialGradient(lightX, lightY, Math.min(fw, fh) * 0.25, w * 0.5, h * 0.5, w * 0.72);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(3, 3, 6, 0.52)');
  ctx.fillStyle = vig;
  ctx.fillRect(fx, fy, fw, fh);

  // Layer 4: Telegraphs & Floor-Plane Elliptical Hitboxes
  const hbs = state.pools.hitboxes;
  for (let i = 0; i < hbs.length; i++) if (hbs[i].active) drawTelegraphShape(ctx, hbs[i], pal, state.tick);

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
    const secKey = obj.kind === 'feather' ? 'feather' : obj.kind === 'sign' ? `sign_${obj.signId.toLowerCase()}` : null;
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
        const bmp = rle ? streamer.getFrameBitmap('core_items', `drop:${drop.item.type}:${spinKey}`, rle, itemsPack.palette, 1.4, 2.2) : null;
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

  // Layer 7: Shadows (all characters) + Boss/Elite-Only Ground Auras (NO rings around regular mobs!)
  ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
  ctx.beginPath();
  ctx.ellipse(lightX, lightY + 18, 22, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < state.enemies.length; i++) {
    const en = state.enemies[i];
    if (en.dead || en.hp <= 0) continue;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
    ctx.beginPath();
    ctx.ellipse(en.x, en.y + (en.isBoss ? 34 : 18), en.hurtboxRadius * 1.15, en.isBoss ? 14 : 8, 0, 0, Math.PI * 2);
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
      ctx.ellipse(en.x, en.y + (en.isBoss ? 30 : 16), en.hurtboxRadius * 1.32 + pulseR, en.isBoss ? 15 : 9, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  // Layer 8: Hero OR Persistent Sev Corpse + Drop Skill Orbiters + Always-On Gold Diamond Hurtbox
  if (p.hp > 0 && !p.isDead) {
    const heroBmp = getHeroBitmap(streamer, p);
    ctx.save();
    if (p.invulnFrames > 0 && Math.floor(p.invulnFrames / 2) % 2 === 0) ctx.globalAlpha = 0.55;
    if (!blitCroppedSprite(ctx, heroBmp, p.x, p.y, 0.42, p.hitFlashFrames > 0)) {
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 16, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Drop Skill Orbiters (1-3 glowing mini orbs around Sev)
    const dropEff = getEffectiveDropSkillState(state);
    if (dropEff.orbitCount > 0) {
      for (let oi = 0; oi < dropEff.orbitCount; oi++) {
        const oa = state.tick * 0.065 + (Math.PI * 2 * oi) / dropEff.orbitCount;
        const ox = p.x + Math.cos(oa) * 34;
        const oy = p.y - 6 + Math.sin(oa) * 18;
        const col = oi === 0 ? (dropEff.combo?.colorA || '#c9a227') : (dropEff.combo?.colorB || '#38bdf8');
        ctx.save();
        ctx.fillStyle = col;
        ctx.shadowColor = col;
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(ox, oy, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    // 85% Outer Rim Graze indicator + Always-On Gold Diamond Hurtbox Marker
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
  } else {
    // Persistent Sev Corpse visible beneath the YOU DIED overlay
    const cx = p.deadX || p.x;
    const cy = p.deadY || p.y;
    const deadBmp = getHeroBitmap(streamer, p, 'dead');
    ctx.save();
    ctx.globalAlpha = 0.85;
    if (deadBmp && deadBmp.canvas) {
      ctx.translate(cx, cy);
      ctx.rotate(Math.PI * 0.44);
      ctx.filter = 'grayscale(0.75) brightness(0.65)';
      ctx.drawImage(deadBmp.canvas, -(deadBmp.width * 0.21), -(deadBmp.height * 0.21), deadBmp.width * 0.42, deadBmp.height * 0.42);
    } else {
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.ellipse(cx, cy, 22, 10, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Layer 9: Enemies & Bosses (or Space Invaders Wave Row)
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

  for (let i = 0; i < state.enemies.length; i++) {
    const en = state.enemies[i];
    if (en.dead || en.hp <= 0) continue;
    if (en.isBoss) {
      const bBmp = getBossBitmap(streamer, en);
      if (!blitCroppedSprite(ctx, bBmp, en.x, en.y, 0.62 * (en.scale || 1), en.hitFlashFrames > 0)) {
        ctx.fillStyle = en.accentHex || '#f43f5e';
        ctx.beginPath();
        ctx.arc(en.x, en.y, en.hurtboxRadius, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0b0b0d';
        ctx.font = '700 12px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.fillText(en.displayName.slice(0, 12), en.x, en.y + 4);
      }
    } else {
      const mBmp = getMobBitmap(streamer, en);
      if (!blitCroppedSprite(ctx, mBmp, en.x, en.y, 0.36 * (en.scale || 1), en.hitFlashFrames > 0)) {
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
    }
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
        const bmp = rle ? streamer.getFrameBitmap('core_secrets', `dproj:${pr.spriteKey}`, rle, secretsPack.palette, 1.35, 2.0) : null;
        if (bmp && bmp.canvas) {
          ctx.translate(pr.x, pr.y);
          ctx.rotate(pr.angle);
          ctx.drawImage(bmp.canvas, -bmp.width * 0.5, -bmp.height * 0.5, bmp.width, bmp.height);
          drew = true;
        }
      } else if (itemsPack && pr.spriteKey) {
        const rle = pr.kind === 'spell' ? itemsPack.specialSpells?.[pr.spriteKey]?.f0 : itemsPack.weaponProjectiles?.[pr.spriteKey];
        if (rle) {
          const bmp = streamer.getFrameBitmap('core_items', `proj:${pr.spriteKey}`, rle, itemsPack.palette, 1.3, 2.0);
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
      const bPack = pr.packKey ? streamer?.rawPacks?.get(pr.packKey) : null;
      let drew = false;
      if (bPack && pr.spriteKey && bPack.projectiles?.[pr.spriteKey]) {
        const bmp = streamer.getFrameBitmap(pr.packKey, `bproj:${pr.spriteKey}`, bPack.projectiles[pr.spriteKey], bPack.palette, 1.35, 2.1);
        if (bmp && bmp.canvas) {
          ctx.translate(pr.x, pr.y);
          ctx.rotate(pr.angle);
          ctx.drawImage(bmp.canvas, -bmp.width * 0.5, -bmp.height * 0.5, bmp.width, bmp.height);
          drew = true;
        }
      }
      if (!drew) {
        ctx.fillStyle = pr.grazed ? '#38bdf8' : pal.enemyProjRim;
        ctx.beginPath();
        ctx.arc(pr.x, pr.y, pr.radius + 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#090d16';
        ctx.beginPath();
        ctx.arc(pr.x, pr.y, Math.max(3, pr.radius - 2.5), 0, Math.PI * 2);
        ctx.fill();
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

  // Layer 14: Low-HP Pulse Border
  if (p.hp > 0 && p.hp / p.maxHp < 0.28) {
    const pulse = 0.22 + Math.sin(state.tick * 0.2) * 0.08;
    const vg = ctx.createRadialGradient(w * 0.5, h * 0.5, h * 0.28, w * 0.5, h * 0.5, w * 0.72);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, `rgba(225, 29, 72, ${pulse.toFixed(3)})`);
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, w, h);
  }
}
