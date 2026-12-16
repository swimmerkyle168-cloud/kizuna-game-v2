/**
 * KIZUNA Sev & SevF AAA Canvas2D Avatar Rig & 2.5D Ground-Anchor Blitter
 *
 * Implements:
 * - Exact GROUND_ANCHOR foot-to-shadow alignment (0.0 px neutral/attack parity)
 * - All 14 Hero Forms (hero_sev_*, hero_sevf_* across base, ice, sunfire, swarm, tempest, void, werewolf)
 * - 8 Directions (N, NE, E, SE, S, SW, W, NW) with Z-sorted Left Arm / Right Arm / Neck sockets
 * - 7-State Animation Rig (idle, 6-phase walk + dust, dash + 4-frame trail, attack_melee, attack_cast, hit_react, dead)
 * - Dynamic Equipment Socket Rendering from sharedItemIconAtlas
 */

import { HERO_ANIMATION_STATES, HERO_SOCKET_LAYER_Z } from './hydrogen_contracts.mjs';
import { sharedItemIconAtlas } from './item_art_engine.mjs';

export const HERO_FOOT_OFFSET_Y = 30;
export const BOSS_FOOT_OFFSET_Y = 44;
export const MOB_FOOT_OFFSET_Y = 24;
export const HERO_DEFAULT_SCALE = 0.42;
export const HERO_WEREWOLF_SCALE = 0.48;

export function getHeroRenderScale(player) {
  if (!player) return HERO_DEFAULT_SCALE;
  return player.heroForm === 'werewolf' ? HERO_WEREWOLF_SCALE : HERO_DEFAULT_SCALE;
}

const MELEE_WEAPON_TYPES = new Set(['Sword', 'Dagger', 'Spear', 'Shield']);

const SOCKET_OFFSETS_8DIR = Object.freeze({
  N:  { left: { x: -16, y: -32 }, right: { x: 16, y: -32 }, neck: { x: 0, y: -38 } },
  NE: { left: { x: -12, y: -32 }, right: { x: 17, y: -28 }, neck: { x: 2, y: -36 } },
  E:  { left: { x: -8,  y: -28 }, right: { x: 19, y: -26 }, neck: { x: 5, y: -35 } },
  SE: { left: { x: -12, y: -24 }, right: { x: 18, y: -24 }, neck: { x: 4, y: -34 } },
  S:  { left: { x: -17, y: -24 }, right: { x: 17, y: -24 }, neck: { x: 0, y: -34 } },
  SW: { left: { x: -18, y: -24 }, right: { x: 12, y: -24 }, neck: { x: -4, y: -34 } },
  W:  { left: { x: -19, y: -26 }, right: { x: 8,  y: -28 }, neck: { x: -5, y: -35 } },
  NW: { left: { x: -17, y: -28 }, right: { x: 12, y: -32 }, neck: { x: -2, y: -36 } },
});

const ELEMENT_RIBBON_COLORS = Object.freeze({
  physical: { core: '#f8fafc', edge: '#94a3b8' },
  fire: { core: '#fef08a', edge: '#f97316' },
  ice: { core: '#e0f2fe', edge: '#38bdf8' },
  lightning: { core: '#fef9c3', edge: '#facc15' },
  poison: { core: '#dcfce7', edge: '#22c55e' },
  void: { core: '#f3e8ff', edge: '#a855f7' },
});

export function getPackNeutralToeOffset(pack, dir = 'S') {
  if (!pack) return 0;
  if (pack._toeOffsetCache && pack._toeOffsetCache[dir] !== undefined) {
    return pack._toeOffsetCache[dir];
  }
  if (!pack._toeOffsetCache) pack._toeOffsetCache = {};

  const dirAttacks = pack.attacks?.[dir] || pack.attacks?.S;
  let toe = 0;
  if (dirAttacks) {
    const firstClip = dirAttacks.A01 || Object.values(dirAttacks)[0];
    const frame0 = Array.isArray(firstClip) ? firstClip[0] : null;
    if (frame0) {
      const ga = frame0.s?.GROUND_ANCHOR?.cell || frame0.sockets?.GROUND_ANCHOR?.cell;
      const rowsArr = Array.isArray(frame0) ? frame0 : (frame0.rows || []);
      const aBot = rowsArr.length ? Number(rowsArr[rowsArr.length - 1][0]) : -1;
      if (Array.isArray(ga) && aBot >= 0) {
        toe = Math.max(0, Math.min(6, aBot - Number(ga[1])));
      }
    }
  }
  pack._toeOffsetCache[dir] = toe;
  return toe;
}

export function computeGroundAnchoredRect(bmp, feetX, feetY, targetScale = 1, toeOffsetRows = 0) {
  if (!bmp) return null;
  const cols = Math.max(1, bmp.cols || 1);
  const rows = Math.max(1, bmp.rows || 1);
  const cellW = (bmp.fullW || cols) / cols;
  const cellH = (bmp.fullH || rows) / rows;
  const effectiveToe = bmp.sockets?.GROUND_ANCHOR ? 0 : toeOffsetRows;
  const feetCol = bmp.feetCol ?? cols * 0.5;
  const feetRow = (bmp.feetRow ?? bmp.rawMaxRow ?? rows * 0.68) - effectiveToe;
  const anchorLocalX = feetCol * cellW - (bmp.offsetX || 0);
  const anchorLocalY = feetRow * cellH - (bmp.offsetY || 0);
  const dw = (bmp.width || 1) * targetScale;
  const dh = (bmp.height || 1) * targetScale;
  return {
    dx: feetX - anchorLocalX * targetScale,
    dy: feetY - anchorLocalY * targetScale,
    dw,
    dh,
    anchorLocalX,
    anchorLocalY,
    feetCol,
    feetRow,
  };
}

export function blitGroundAnchoredSprite(
  ctx,
  bmp,
  feetX,
  feetY,
  targetScale = 1,
  flashWhite = false,
  streamer = null,
  toeOffsetRows = 0,
  transform = null
) {
  if (!bmp || !bmp.canvas) return false;
  const drawBmp = (flashWhite && streamer && typeof streamer.getDerivedStamp === 'function')
    ? streamer.getDerivedStamp(bmp, 'flash')
    : bmp;
  const targetCanvas = drawBmp?.canvas || bmp.canvas;
  const rect = computeGroundAnchoredRect(bmp, feetX, feetY, targetScale, toeOffsetRows);
  if (!rect) return false;

  if (!transform) {
    ctx.drawImage(targetCanvas, rect.dx, rect.dy, rect.dw, rect.dh);
    return true;
  }

  ctx.save();
  if (transform.alpha !== undefined) ctx.globalAlpha *= transform.alpha;
  const pivotX = feetX + (transform.offsetX || 0);
  const pivotY = feetY + (transform.offsetY || 0);
  ctx.translate(pivotX, pivotY);
  if (transform.rotation) ctx.rotate(transform.rotation);
  if (transform.scaleX !== undefined || transform.scaleY !== undefined) {
    ctx.scale(transform.scaleX ?? 1, transform.scaleY ?? 1);
  }
  ctx.drawImage(targetCanvas, rect.dx - feetX, rect.dy - feetY, rect.dw, rect.dh);
  ctx.restore();
  return true;
}

export function resolveHeroAnimationState(player) {
  if (!player) return HERO_ANIMATION_STATES.IDLE;
  if (player.forceAnimState && Object.values(HERO_ANIMATION_STATES).includes(player.forceAnimState)) {
    return player.forceAnimState;
  }
  if (player.hp <= 0 || player.isDead) return HERO_ANIMATION_STATES.DEAD;
  if ((player.transformFrames || 0) > 0) return HERO_ANIMATION_STATES.TRANSFORM;
  if ((player.dashActiveFrames || 0) > 0) return HERO_ANIMATION_STATES.DASH;
  if ((player.hitFlashFrames || 0) > 0) return HERO_ANIMATION_STATES.HIT_REACT;
  if ((player.poseFrames || 0) > 0 && (player.pose === 'active' || player.pose === 'windup')) {
    const wType = player.lastAttackWeaponType || player.stats?.weaponType || 'Sword';
    return MELEE_WEAPON_TYPES.has(wType)
      ? HERO_ANIMATION_STATES.ATTACK_MELEE
      : HERO_ANIMATION_STATES.ATTACK_CAST;
  }
  if (Math.hypot(player.vx || 0, player.vy || 0) > 0.25) return HERO_ANIMATION_STATES.WALK;
  return HERO_ANIMATION_STATES.IDLE;
}

export function getHeroEquipmentSockets(player, heroBmp = null, packEntity = null) {
  const dir = player?.facingDir || 'S';
  const fallback = SOCKET_OFFSETS_8DIR[dir] || SOCKET_OFFSETS_8DIR.S;
  const scale = getHeroRenderScale(player);
  const sockData = packEntity?.neutralSockets?.[dir] || packEntity?.neutralSockets?.S;
  if (!sockData || !sockData.GROUND_ANCHOR) {
    return {
      ground: { x: 0, y: 0 },
      left: { ...fallback.left },
      right: { ...fallback.right },
      neck: { ...fallback.neck },
      backWingL: { x: 18, y: -42 },
      backWingR: { x: -18, y: -42 },
      source: 'fallback_table',
    };
  }
  const cols = Math.max(1, heroBmp?.cols || 128);
  const rows = Math.max(1, heroBmp?.rows || 74);
  const cellW = (heroBmp?.fullW || cols * 4) / cols;
  const cellH = (heroBmp?.fullH || rows * 6) / rows;
  const gaCell = sockData.GROUND_ANCHOR.cell || [64, 67];
  const mapCell = (entry, fb) => {
    if (!entry?.cell) return { ...fb };
    return {
      x: (entry.cell[0] - gaCell[0]) * cellW * scale,
      y: (entry.cell[1] - gaCell[1]) * cellH * scale,
    };
  };
  return {
    ground: { x: 0, y: 0 },
    left: mapCell(sockData.LEFT_HAND || sockData.HAND_CAST_L, fallback.left),
    right: mapCell(sockData.RIGHT_HAND || sockData.WEAPON_TIP_R, fallback.right),
    neck: mapCell(sockData.NECK || sockData.CHEST_CORE, fallback.neck),
    backWingL: mapCell(sockData.BACK_WING_L, { x: 18, y: -42 }),
    backWingR: mapCell(sockData.BACK_WING_R, { x: -18, y: -42 }),
    source: 'kpack_neutral_sockets',
  };
}

function drawEquipSocketItem(ctx, item, sx, sy, angleRad = 0, scalePx = 22, isNeck = false) {
  if (!item) return;
  const iconCanvas = sharedItemIconAtlas?.getIconCanvas?.(item, 32, { auraOn: item.rarity !== 'Magic' });
  ctx.save();
  ctx.translate(sx, sy);
  if (isNeck) {
    // Subtle glowing medallion / collar charm badge
    const glowCol = item.element === 'fire' ? '#fb923c'
      : item.element === 'ice' ? '#38bdf8'
      : item.element === 'void' ? '#c084fc'
      : item.element === 'poison' ? '#4ade80'
      : '#facc15';
    ctx.fillStyle = glowCol;
    ctx.globalAlpha = 0.28;
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.92;
    if (iconCanvas) {
      ctx.drawImage(iconCanvas, -8, -8, 16, 16);
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  ctx.rotate(angleRad);
  if (iconCanvas) {
    ctx.drawImage(iconCanvas, -scalePx * 0.5, -scalePx * 0.65, scalePx, scalePx);
  } else {
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(-3, -10, 6, 16);
  }
  ctx.restore();
}

function drawHeroAttackRibbon(ctx, p, animState, feetX, feetY) {
  if (animState !== HERO_ANIMATION_STATES.ATTACK_MELEE && animState !== HERO_ANIMATION_STATES.ATTACK_CAST) {
    return;
  }
  const dur = Math.max(1, p.attackAnimDuration || 12);
  const t = 1 - Math.max(0, p.poseFrames || 0) / dur;
  const ele = p.stats?.element || 'physical';
  const pal = ELEMENT_RIBBON_COLORS[ele] || ELEMENT_RIBBON_COLORS.physical;
  const aim = p.aimAngle || 0;
  const cx = feetX;
  const cy = feetY - HERO_FOOT_OFFSET_Y;

  ctx.save();
  ctx.globalAlpha = Math.max(0, 0.85 * (1 - t * 0.65));
  if (animState === HERO_ANIMATION_STATES.ATTACK_MELEE) {
    const arcSpan = 1.45;
    const leadAngle = aim - arcSpan * 0.5 + arcSpan * Math.min(1, t * 1.25);
    const tailAngle = Math.max(aim - arcSpan * 0.5, leadAngle - 0.95);
    ctx.strokeStyle = pal.edge;
    ctx.lineWidth = 7 * (1 - t * 0.45);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx, cy, 34, tailAngle, leadAngle);
    ctx.stroke();

    ctx.strokeStyle = pal.core;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(cx, cy, 34, Math.max(tailAngle, leadAngle - 0.55), leadAngle);
    ctx.stroke();
  } else {
    // Crisp spell/bolt release flash ring
    const muzzleX = cx + Math.cos(aim) * (20 + t * 14);
    const muzzleY = cy + Math.sin(aim) * (20 + t * 14);
    ctx.strokeStyle = pal.edge;
    ctx.lineWidth = 2.5 * (1 - t * 0.5);
    ctx.beginPath();
    ctx.ellipse(muzzleX, muzzleY, 6 + t * 10, 12 + t * 8, aim, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

export function renderHeroAvatarRig(ctx, state, player, streamer, heroBmp, helpers = {}) {
  const p = player || state?.player;
  if (!p) return false;

  const animState = resolveHeroAnimationState(p);
  const dir = p.facingDir || 'S';
  const heroScale = helpers.scaleOverride || getHeroRenderScale(p);
  const baseKey = p.heroBase === 'sevf' ? 'hero_sevf' : 'hero_sev';
  const form = p.heroForm || 'base';
  const packEntity = helpers.packEntity
    || streamer?.rawPacks?.get?.('core_heroes')?.entities?.[`${baseKey}_${form}`]
    || null;
  const zOrder = HERO_SOCKET_LAYER_Z[dir] || HERO_SOCKET_LAYER_Z.S;
  const sock = getHeroEquipmentSockets(p, heroBmp, packEntity);

  // Persistent Corpse (Layer 8 dead state)
  if (animState === HERO_ANIMATION_STATES.DEAD) {
    const cx = p.deadX || p.x;
    const cy = p.deadY || p.y;
    const deadBmp = helpers.deadBmp || heroBmp;
    ctx.save();
    ctx.globalAlpha = 0.88;
    if (deadBmp && deadBmp.canvas) {
      const corpseStamp = (streamer && typeof streamer.getDerivedStamp === 'function')
        ? streamer.getDerivedStamp(deadBmp, 'corpse')
        : deadBmp;
      ctx.translate(cx, cy);
      ctx.rotate(Math.PI * 0.44);
      ctx.drawImage(
        corpseStamp.canvas,
        -(deadBmp.width * heroScale * 0.5),
        -(deadBmp.height * heroScale * 0.5),
        deadBmp.width * heroScale,
        deadBmp.height * heroScale
      );
    } else {
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.ellipse(cx, cy, 22, 10, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Dropped weapon lying beside the fallen hero
    const droppedWeapon = p.equipment?.leftHand || p.equipment?.rightHand;
    if (droppedWeapon) {
      drawEquipSocketItem(ctx, droppedWeapon, cx + 22, cy + 10, 0.72, 24, false);
    }
    return true;
  }

  const feetX = p.x;
  const feetY = p.y + HERO_FOOT_OFFSET_Y;

  // 1. Dash afterimage trail (4 ghost frames)
  if (Array.isArray(p.dashTrail) && p.dashTrail.length > 0 && heroBmp?.canvas) {
    for (let i = p.dashTrail.length - 1; i >= 0; i--) {
      const dt = p.dashTrail[i];
      if (!dt || dt.alpha <= 0.02) continue;
      blitGroundAnchoredSprite(
        ctx,
        heroBmp,
        dt.x,
        dt.y + HERO_FOOT_OFFSET_Y,
        heroScale,
        false,
        streamer,
        0,
        { alpha: dt.alpha * 0.45 }
      );
    }
  }

  // 2. Walk stride dust wisps near feet
  if (animState === HERO_ANIMATION_STATES.WALK) {
    const phase = p.walkCyclePhase || 0;
    const stepSin = Math.sin(phase);
    if (Math.abs(stepSin) > 0.72) {
      ctx.save();
      ctx.fillStyle = 'rgba(203, 213, 225, 0.28)';
      ctx.beginPath();
      ctx.ellipse(feetX - (p.vx || 0) * 2.2, feetY - 1, 7, 3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // 3. Compute state-driven rig transform (strictly anchored around feet)
  const tTime = p.animTime || state?.tick || 0;
  let offsetX = 0;
  let offsetY = 0;
  let scaleX = 1;
  let scaleY = 1;
  let rotation = 0;
  let handAdvance = 0;
  let swingAngleOffset = 0;

  if (animState === HERO_ANIMATION_STATES.IDLE) {
    offsetY = Math.sin(tTime * 0.09) * 1.2;
    scaleY = 1 + Math.sin(tTime * 0.09) * 0.015;
  } else if (animState === HERO_ANIMATION_STATES.WALK) {
    const ph = p.walkCyclePhase || (tTime * 0.24);
    offsetY = -Math.abs(Math.sin(ph)) * 3.2;
    rotation = Math.sin(ph) * 0.045;
    scaleX = 1 + Math.abs(Math.sin(ph)) * 0.025;
    scaleY = 1 - Math.abs(Math.sin(ph)) * 0.02;
  } else if (animState === HERO_ANIMATION_STATES.DASH) {
    const dashSign = (p.dashDirX || 1) >= 0 ? 1 : -1;
    rotation = dashSign * 0.18;
    scaleX = 1.12;
    scaleY = 0.90;
  } else if (animState === HERO_ANIMATION_STATES.ATTACK_MELEE || animState === HERO_ANIMATION_STATES.ATTACK_CAST) {
    const dur = Math.max(1, p.attackAnimDuration || 12);
    const prog = 1 - Math.max(0, p.poseFrames || 0) / dur;
    const lunge = Math.sin(prog * Math.PI);
    offsetX = Math.cos(p.aimAngle || 0) * lunge * 5.0;
    offsetY = Math.sin(p.aimAngle || 0) * lunge * 3.0;
    handAdvance = lunge * 10;
    swingAngleOffset = (prog - 0.45) * 1.35;
  } else if (animState === HERO_ANIMATION_STATES.HIT_REACT) {
    offsetX = -Math.cos(p.aimAngle || 0) * 4.0;
    offsetY = -Math.sin(p.aimAngle || 0) * 2.5;
    rotation = -0.07;
  } else if (animState === HERO_ANIMATION_STATES.TRANSFORM) {
    const pulse = Math.sin(tTime * 0.35);
    scaleX = 1.06 + pulse * 0.06;
    scaleY = 1.08 - pulse * 0.05;
    offsetY = -4 - Math.abs(pulse) * 4;
  }

  const eq = p.equipment || {};
  const aim = p.aimAngle ?? zOrder.weaponAngleBias;
  const activeHand = p.attackHand === 'left' ? 'left' : 'right';
  const leftSwing = (animState === HERO_ANIMATION_STATES.ATTACK_MELEE && activeHand === 'left') ? swingAngleOffset : 0;
  const rightSwing = (animState === HERO_ANIMATION_STATES.ATTACK_MELEE && activeHand === 'right') ? swingAngleOffset : 0;
  const leftPush = activeHand === 'left' ? handAdvance : 0;
  const rightPush = activeHand === 'right' ? handAdvance : 0;

  const lx = feetX + offsetX + sock.left.x + Math.cos(aim) * leftPush;
  const ly = feetY + offsetY + sock.left.y + Math.sin(aim) * leftPush;
  const rx = feetX + offsetX + sock.right.x + Math.cos(aim) * rightPush;
  const ry = feetY + offsetY + sock.right.y + Math.sin(aim) * rightPush;
  const nx = feetX + offsetX + sock.neck.x;
  const ny = feetY + offsetY + sock.neck.y;

  const leftAngle = aim + Math.PI * 0.25 + leftSwing;
  const rightAngle = aim + Math.PI * 0.25 + rightSwing;

  // Transform surge ring beneath/around hero
  if (animState === HERO_ANIMATION_STATES.TRANSFORM) {
    const tPulse = 0.5 + 0.5 * Math.sin(tTime * 0.35);
    ctx.save();
    ctx.strokeStyle = form === 'werewolf' ? '#f59e0b' : form === 'ice' ? '#38bdf8' : '#fb923c';
    ctx.lineWidth = 2.4;
    ctx.globalAlpha = 0.45 + tPulse * 0.35;
    ctx.beginPath();
    ctx.ellipse(feetX, feetY - 2, 26 + tPulse * 14, 10 + tPulse * 5, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  ctx.save();
  if (p.invulnFrames > 0 && Math.floor(p.invulnFrames / 2) % 2 === 0) {
    ctx.globalAlpha = 0.55;
  }

  // 4. Back-Z equipment sockets (rendered behind hero body)
  if (eq.neck && zOrder.neck === 'back') drawEquipSocketItem(ctx, eq.neck, nx, ny, 0, 16, true);
  if (eq.leftHand && zOrder.leftArm === 'back') drawEquipSocketItem(ctx, eq.leftHand, lx, ly, leftAngle, 22, false);
  if (eq.rightHand && zOrder.rightArm === 'back') drawEquipSocketItem(ctx, eq.rightHand, rx, ry, rightAngle, 22, false);

  // 5. Hero 2.5D Ground-Anchored Body Sprite
  const drewBody = blitGroundAnchoredSprite(
    ctx,
    heroBmp,
    feetX,
    feetY,
    heroScale,
    p.hitFlashFrames > 0,
    streamer,
    0,
    { offsetX, offsetY, scaleX, scaleY, rotation }
  );
  if (!drewBody) {
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(p.x, p.y, 16, 0, Math.PI * 2);
    ctx.fill();
  }

  // 6. Front-Z equipment sockets (rendered in front of hero body)
  if (eq.neck && zOrder.neck === 'front') drawEquipSocketItem(ctx, eq.neck, nx, ny, 0, 16, true);
  if (eq.leftHand && zOrder.leftArm === 'front') drawEquipSocketItem(ctx, eq.leftHand, lx, ly, leftAngle, 22, false);
  if (eq.rightHand && zOrder.rightArm === 'front') drawEquipSocketItem(ctx, eq.rightHand, rx, ry, rightAngle, 22, false);

  ctx.restore();

  // 7. Tapered Weapon Slash / Cast Ribbon
  drawHeroAttackRibbon(ctx, p, animState, feetX, feetY);

  // 8. Optional Cold Review / Sandbox Socket Calibration Pins
  if (helpers.drawSocketDebug) {
    const pins = [
      { label: 'GND', x: feetX, y: feetY, col: '#22c55e' },
      { label: 'NECK', x: nx, y: ny, col: '#facc15' },
      { label: 'L', x: lx, y: ly, col: '#38bdf8' },
      { label: 'R', x: rx, y: ry, col: '#f43f5e' },
    ];
    if (form === 'sunfire' || form === 'ice') {
      pins.push(
        { label: 'WL', x: feetX + sock.backWingL.x, y: feetY + sock.backWingL.y, col: '#fb923c' },
        { label: 'WR', x: feetX + sock.backWingR.x, y: feetY + sock.backWingR.y, col: '#fb923c' }
      );
    }
    ctx.save();
    ctx.font = 'bold 9px monospace';
    for (const pin of pins) {
      ctx.fillStyle = pin.col;
      ctx.beginPath();
      ctx.arc(pin.x, pin.y, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#090d16';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillText(pin.label, pin.x + 5, pin.y + 3);
    }
    ctx.restore();
  }

  return true;
}
