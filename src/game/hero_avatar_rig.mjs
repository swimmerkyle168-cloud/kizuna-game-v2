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
import { HERO_RENDER_SCALES } from './scale_projection_contract.mjs';
import {
  getItemAnimationSpec,
  evaluateItemAnimationPose,
  getAnimatedItemAsciiStamp,
} from './item_animation_catalog.mjs';
import {
  evaluateWeaponPhaseMotion,
  getWeaponClassPhaseCurve,
} from './universal_animation_controller.mjs';

const _heroMotionScratch = {
  phase: 'coil',
  swingAngleOffset: 0,
  handAdvance: 0,
  bodyLunge: 0,
  squashX: 1,
  squashY: 1,
  smearAlpha: 0,
  smearProgress: 0,
  isReleaseWindow: false,
  isCancelOpen: false,
  style: 'crescent_arc',
  curve: null,
};

export const SEX_SILHOUETTE_PROFILES = Object.freeze({
  sev: Object.freeze({ shoulderFactor: 1.08, waistFactor: 0.94, browFactor: 1.05 }),
  sevf: Object.freeze({ shoulderFactor: 0.92, waistFactor: 0.84, browFactor: 0.88 }),
});

export const HERO_FOOT_OFFSET_Y = 36;
export const BOSS_FOOT_OFFSET_Y = 44;
export const MOB_FOOT_OFFSET_Y = 24;
export const HERO_DEFAULT_SCALE = HERO_RENDER_SCALES.humanoidBaseline;
export const HERO_WEREWOLF_SCALE = HERO_RENDER_SCALES.werewolfBeast;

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

export const APPEARANCE_PALETTES = Object.freeze({
  obsidian_gold: { primary: '#1e2433', trim: '#d4a938', accent: '#f5d073', hair: '#2e241f' },
  rime_silver:   { primary: '#17283b', trim: '#7dd3fc', accent: '#e0f2fe', hair: '#cbd5e1' },
  crimson_oath:  { primary: '#2f141c', trim: '#f43f5e', accent: '#fda4af', hair: '#3b151e' },
  astral_violet: { primary: '#241738', trim: '#c084fc', accent: '#f3e8ff', hair: '#4c1d95' },
  emerald_watch: { primary: '#122922', trim: '#34d399', accent: '#a7f3d0', hair: '#1f2937' },
});

export const BLADE_FINISH_COLORS = Object.freeze({
  citadel_steel: { core: '#f8fafc', edge: '#94a3b8' },
  antique_gold:  { core: '#fef3c7', edge: '#d4a938' },
  glacial_ice:   { core: '#e0f2fe', edge: '#38bdf8' },
  ember_forged:  { core: '#fed7aa', edge: '#f97316' },
  void_edged:    { core: '#f3e8ff', edge: '#a855f7' },
});

export const HAIR_COLOR_SWATCHES = Object.freeze({
  obsidian: '#1f232b',
  ash_silver: '#cbd5e1',
  amber_gold: '#d99b38',
  crimson_ember: '#991b1b',
  midnight_indigo: '#312e81',
  chestnut: '#5c3a21',
});

export const SKIN_TONE_SWATCHES = Object.freeze({
  porcelain: '#f4dfd0',
  warm_ivory: '#e8c4a6',
  olive_tan: '#cfa07a',
  bronze: '#a6724c',
  deep_umber: '#6d442d',
  ashen_citadel: '#c7cbd6',
});

export const BODY_TYPE_SCALES = Object.freeze({
  lean: { sx: 0.90, sy: 1.02 },
  athletic: { sx: 1.00, sy: 1.00 },
  broad: { sx: 1.14, sy: 1.03 },
  lithe: { sx: 0.94, sy: 0.98 },
});

export function resolvePlayerAppearanceColors(appearance = null) {
  const app = appearance && typeof appearance === 'object' ? appearance : {};
  const pal = APPEARANCE_PALETTES[app.paletteId] || APPEARANCE_PALETTES.obsidian_gold;
  const blade = BLADE_FINISH_COLORS[app.bladeFinish] || BLADE_FINISH_COLORS.citadel_steel;
  const hair = HAIR_COLOR_SWATCHES[app.hairColor] || pal.hair;
  const skin = SKIN_TONE_SWATCHES[app.skinTone] || SKIN_TONE_SWATCHES.warm_ivory;
  const bodyScale = BODY_TYPE_SCALES[app.bodyType] || BODY_TYPE_SCALES.athletic;
  return { ...pal, hair, skin, bodyScale, bladeCore: blade.core, bladeEdge: blade.edge };
}

function safeQuadCurve(ctx, cpx, cpy, x, y) {
  if (typeof ctx.quadraticCurveTo === 'function') ctx.quadraticCurveTo(cpx, cpy, x, y);
  else ctx.lineTo(x, y);
}

function drawBackAppearanceLayer(ctx, appearance, dir, feetX, feetY, animTime = 0, scale = 1) {
  if (!appearance || appearance.backProp === 'none') return;
  const cols = resolvePlayerAppearanceColors(appearance);
  const sway = Math.sin(animTime * 0.12) * 2.5 * scale;
  const facingNorth = dir === 'N' || dir === 'NE' || dir === 'NW';
  ctx.save();
  ctx.translate(feetX, feetY);
  if (appearance.backProp === 'obsidian_cloak') {
    ctx.fillStyle = cols.primary;
    ctx.strokeStyle = cols.trim;
    ctx.lineWidth = Math.max(1.1, 1.5 * scale);
    ctx.beginPath();
    ctx.moveTo(-11 * scale, -42 * scale);
    ctx.lineTo(11 * scale, -42 * scale);
    ctx.lineTo((18 + sway) * scale, -7 * scale);
    safeQuadCurve(ctx, sway * 0.5 * scale, -3 * scale, (-18 + sway) * scale, -7 * scale);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (appearance.backProp === 'gilded_scarf') {
    ctx.fillStyle = cols.trim;
    ctx.strokeStyle = cols.accent;
    ctx.lineWidth = Math.max(1, 1.2 * scale);
    ctx.beginPath();
    ctx.moveTo(-6 * scale, -40 * scale);
    ctx.lineTo(6 * scale, -40 * scale);
    ctx.lineTo((14 + sway * 1.4) * scale, -14 * scale);
    ctx.lineTo((4 + sway * 1.1) * scale, -18 * scale);
    ctx.lineTo((-5 + sway * 0.9) * scale, -12 * scale);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (appearance.backProp === 'dawn_wings') {
    const spread = (facingNorth ? 1.08 : 0.96) * scale;
    ctx.fillStyle = cols.accent;
    ctx.strokeStyle = cols.trim;
    ctx.lineWidth = Math.max(1, 1.4 * scale);
    for (const sx of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(sx * 6 * scale, -38 * scale);
      ctx.lineTo(sx * (24 + Math.abs(sway)) * spread, -52 * scale);
      ctx.lineTo(sx * (20 + Math.abs(sway) * 0.6) * spread, -26 * scale);
      ctx.lineTo(sx * 7 * scale, -30 * scale);
      ctx.closePath();
      ctx.globalAlpha = 0.86;
      ctx.fill();
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawFrontAppearanceLayer(ctx, appearance, dir, feetX, feetY, scale = 1) {
  if (!appearance) return;
  const cols = resolvePlayerAppearanceColors(appearance);
  const headY = feetY - 52 * scale;
  const torsoY = feetY - 34 * scale;
  ctx.save();

  // Torso accent sash / armor trim
  if (appearance.torso === 'gilded_tabard' || appearance.torso === 'obsidian_plate' || appearance.torso === 'rime_coat') {
    ctx.fillStyle = appearance.torso === 'gilded_tabard' ? cols.trim : cols.primary;
    ctx.strokeStyle = cols.accent;
    ctx.lineWidth = Math.max(1, 1.3 * scale);
    ctx.beginPath();
    ctx.roundRect?.(feetX - 8 * scale, torsoY - 5 * scale, 16 * scale, 15 * scale, 3 * scale);
    if (!ctx.roundRect) ctx.rect(feetX - 8 * scale, torsoY - 5 * scale, 16 * scale, 15 * scale);
    ctx.globalAlpha = 0.72;
    ctx.fill();
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  // Hair style silhouette accent (male + female catalogs)
  const hairId = appearance.hairStyle || appearance.hair || 'classic_swept';
  if (hairId && hairId !== 'classic_swept' && hairId !== 'short_crop') {
    ctx.fillStyle = cols.hair;
    ctx.strokeStyle = cols.trim;
    ctx.lineWidth = Math.max(0.8, 1.0 * scale);
    ctx.beginPath();
    if (hairId === 'crest_tuft' || hairId === 'valkyrie_plume') {
      ctx.moveTo(feetX - 5 * scale, headY - 4 * scale);
      ctx.lineTo(feetX, headY - (hairId === 'valkyrie_plume' ? 16 : 13) * scale);
      ctx.lineTo(feetX + 6 * scale, headY - 4 * scale);
      ctx.closePath();
    } else if (hairId === 'high_ponytail') {
      const side = (dir === 'W' || dir === 'NW' || dir === 'SW') ? 9 : -9;
      ctx.moveTo(feetX, headY - 6 * scale);
      safeQuadCurve(ctx, feetX + side * 1.4 * scale, headY - 11 * scale, feetX + side * 1.5 * scale, headY + 6 * scale);
      ctx.lineTo(feetX + side * 0.6 * scale, headY + 3 * scale);
      ctx.closePath();
    } else if (hairId === 'long_mantle' || hairId === 'ribbon_locks') {
      ctx.moveTo(feetX - 10 * scale, headY - 3 * scale);
      ctx.lineTo(feetX - 12 * scale, headY + 13 * scale);
      ctx.lineTo(feetX + 12 * scale, headY + 13 * scale);
      ctx.lineTo(feetX + 10 * scale, headY - 3 * scale);
      ctx.closePath();
    } else if (hairId === 'twin_braids' || hairId === 'war_braid') {
      ctx.moveTo(feetX - 8 * scale, headY - 2 * scale);
      ctx.lineTo(feetX - 11 * scale, headY + 12 * scale);
      ctx.lineTo(feetX - 6 * scale, headY + 12 * scale);
      ctx.moveTo(feetX + 8 * scale, headY - 2 * scale);
      ctx.lineTo(feetX + 11 * scale, headY + 12 * scale);
      ctx.lineTo(feetX + 6 * scale, headY + 12 * scale);
    } else if (hairId === 'crescent_bob') {
      ctx.moveTo(feetX - 10 * scale, headY - 4 * scale);
      ctx.lineTo(feetX - 10 * scale, headY + 6 * scale);
      ctx.lineTo(feetX + 10 * scale, headY + 6 * scale);
      ctx.lineTo(feetX + 10 * scale, headY - 4 * scale);
      ctx.closePath();
    }
    ctx.fill();
  }

  // Headgear accent
  if (appearance.headgear === 'gold_circlet') {
    ctx.strokeStyle = cols.trim;
    ctx.lineWidth = Math.max(1.5, 2.2 * scale);
    ctx.beginPath();
    ctx.arc(feetX, headY - 2 * scale, 9.5 * scale, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
    ctx.fillStyle = cols.accent;
    ctx.beginPath();
    ctx.arc(feetX, headY - 11 * scale, 2.2 * scale, 0, Math.PI * 2);
    ctx.fill();
  } else if (appearance.headgear === 'citadel_hood') {
    ctx.fillStyle = cols.primary;
    ctx.strokeStyle = cols.trim;
    ctx.lineWidth = Math.max(1.1, 1.5 * scale);
    ctx.beginPath();
    ctx.moveTo(feetX - 11 * scale, headY + 3 * scale);
    safeQuadCurve(ctx, feetX, headY - 17 * scale, feetX + 11 * scale, headY + 3 * scale);
    ctx.closePath();
    ctx.globalAlpha = 0.85;
    ctx.fill();
    ctx.stroke();
  } else if (appearance.headgear === 'ribbon_band') {
    ctx.strokeStyle = '#e11d48';
    ctx.lineWidth = Math.max(1.6, 2.4 * scale);
    ctx.beginPath();
    ctx.moveTo(feetX - 9 * scale, headY - 5 * scale);
    ctx.lineTo(feetX + 9 * scale, headY - 5 * scale);
    ctx.moveTo(feetX + 8 * scale, headY - 5 * scale);
    ctx.lineTo(feetX + 15 * scale, headY + 4 * scale);
    ctx.stroke();
  }

  ctx.restore();
}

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

function resolveSocketAnimPhase(p, animState) {
  if (animState === HERO_ANIMATION_STATES.ATTACK_MELEE || animState === HERO_ANIMATION_STATES.ATTACK_CAST) {
    if (p?.pose === 'windup') return 'windup';
    if (p?.pose === 'active') return 'commit';
    return 'recovery';
  }
  if (animState === HERO_ANIMATION_STATES.WALK || animState === HERO_ANIMATION_STATES.DASH) return 'walk';
  return 'idle';
}

function drawEquipSocketItem(ctx, item, sx, sy, angleRad = 0, scalePx = 22, isNeck = false, animCtx = null) {
  if (!item) return;
  const tTick = animCtx?.tick || 0;
  const phase = animCtx?.phase || 'idle';
  const progress = animCtx?.progress ?? 0.5;
  const heroForm = animCtx?.heroForm || 'base';
  const spec = getItemAnimationSpec(item);
  const pose = evaluateItemAnimationPose(spec, phase, tTick, progress, heroForm);
  const asciiStamp = getAnimatedItemAsciiStamp(item, Math.floor(tTick / 10) % 2);
  const iconCanvas = asciiStamp?.canvas || sharedItemIconAtlas?.getIconCanvas?.(item, 32, { auraOn: item.rarity !== 'Magic' });

  ctx.save();
  ctx.translate(sx + pose.dx * (isNeck ? 0.25 : 0.7), sy + pose.dy * (isNeck ? 0.35 : 0.8));
  if (isNeck) {
    const glowCol = spec?.midHex || '#facc15';
    ctx.fillStyle = glowCol;
    ctx.globalAlpha = 0.26 * (pose.fxAlpha || 0.7);
    ctx.beginPath();
    ctx.arc(0, 0, 8 * pose.scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.94;
    if (asciiStamp?.canvas) {
      const w = Math.min(18, Math.max(12, asciiStamp.width * 0.42)) * pose.scale;
      const h = Math.min(18, Math.max(12, asciiStamp.height * 0.42)) * pose.scale;
      ctx.drawImage(asciiStamp.canvas, -w * 0.5, -h * 0.5, w, h);
    } else if (iconCanvas) {
      ctx.drawImage(iconCanvas, -8, -8, 16, 16);
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  ctx.rotate(angleRad + pose.rot * 0.42);
  const drawScale = pose.scale || 1;
  if (asciiStamp?.canvas) {
    const aspect = asciiStamp.width / Math.max(1, asciiStamp.height);
    const drawH = scalePx * 1.18 * drawScale;
    const drawW = Math.max(14, drawH * aspect);
    ctx.drawImage(asciiStamp.canvas, -drawW * 0.5, -drawH * 0.72, drawW, drawH);
  } else if (iconCanvas) {
    ctx.drawImage(iconCanvas, -scalePx * 0.5 * drawScale, -scalePx * 0.65 * drawScale, scalePx * drawScale, scalePx * drawScale);
  } else {
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(-3, -10, 6, 16);
  }

  // Subtle craft-tradition micro-glyph spark at blade/staff tip
  if (pose.fxGlyph && typeof ctx.fillText === 'function' && (item.rarity !== 'Magic' || heroForm !== 'base')) {
    ctx.globalAlpha = Math.min(0.85, pose.fxAlpha || 0.6);
    ctx.fillStyle = spec?.coreHex || '#fef08a';
    ctx.font = 'bold 9px monospace';
    ctx.fillText(pose.fxGlyph, 4, -scalePx * 0.72);
  }
  ctx.restore();
}

function drawHeroAttackRibbon(ctx, p, animState, feetX, feetY) {
  if (animState !== HERO_ANIMATION_STATES.ATTACK_MELEE && animState !== HERO_ANIMATION_STATES.ATTACK_CAST) {
    return;
  }
  const dur = Math.max(1, p.attackAnimDuration || 12);
  const rawT = 1 - Math.max(0, p.poseFrames || 0) / dur;
  const t = (p.visualHitstopFrames || 0) > 0 && Number.isFinite(p._frozenAnimProg) ? p._frozenAnimProg : rawT;
  const wType = p.lastAttackWeaponType || p.stats?.weaponType || 'Sword';
  const motion = evaluateWeaponPhaseMotion(wType, t, _heroMotionScratch);
  if (motion.smearAlpha <= 0.04 && motion.phase === 'coil') {
    return;
  }
  const curve = motion.curve || getWeaponClassPhaseCurve(wType);
  const ele = p.stats?.element || 'physical';
  const bladeFinish = p.appearance?.bladeFinish && BLADE_FINISH_COLORS[p.appearance.bladeFinish]
    ? BLADE_FINISH_COLORS[p.appearance.bladeFinish]
    : null;
  const pal = (ele === 'physical' && bladeFinish) ? bladeFinish : (ELEMENT_RIBBON_COLORS[ele] || ELEMENT_RIBBON_COLORS.physical);
  const aim = p.aimAngle || 0;
  const cx = feetX;
  const cy = feetY - HERO_FOOT_OFFSET_Y;
  const sp = motion.smearProgress;
  const alpha = Math.max(0, Math.min(0.95, motion.smearAlpha * 0.92));

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.lineCap = 'round';

  if (motion.style === 'linear_thrust') {
    // Spear / Javelin: crisp piercing air-cone lance shooting forward from shoulder
    const len = 18 + curve.smearRadiusPx * (0.45 + sp * 0.72);
    const tipX = cx + Math.cos(aim) * len;
    const tipY = cy + Math.sin(aim) * len;
    const perp = aim + Math.PI * 0.5;
    const halfW = (curve.smearWidthPx || 6) * (1 - sp * 0.35);
    ctx.strokeStyle = pal.edge;
    ctx.lineWidth = halfW * 1.1;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(aim) * 14, cy + Math.sin(aim) * 14);
    ctx.lineTo(tipX, tipY);
    ctx.stroke();

    ctx.strokeStyle = pal.core;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(aim) * 20, cy + Math.sin(aim) * 20);
    ctx.lineTo(tipX + Math.cos(aim) * 6, tipY + Math.sin(aim) * 6);
    ctx.stroke();

    // Twin air-slip chevrons flanking the thrust tip
    ctx.strokeStyle = pal.edge;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(tipX - Math.cos(aim) * 14 + Math.cos(perp) * 9, tipY - Math.sin(aim) * 14 + Math.sin(perp) * 9);
    ctx.lineTo(tipX + Math.cos(aim) * 5, tipY + Math.sin(aim) * 5);
    ctx.lineTo(tipX - Math.cos(aim) * 14 - Math.cos(perp) * 9, tipY - Math.sin(aim) * 14 - Math.sin(perp) * 9);
    ctx.stroke();
  } else if (motion.style === 'parallel_rake') {
    // Claw / Fist: 3 parallel curved talon rakes
    const arcSpan = curve.arcSpanRad;
    const leadAngle = aim - arcSpan * 0.5 + arcSpan * sp;
    const tailAngle = Math.max(aim - arcSpan * 0.5, leadAngle - 1.05);
    for (let rIdx = -1; rIdx <= 1; rIdx++) {
      const r = curve.smearRadiusPx + rIdx * 6;
      ctx.strokeStyle = rIdx === 0 ? pal.core : pal.edge;
      ctx.lineWidth = rIdx === 0 ? 3.2 : 4.2;
      ctx.beginPath();
      ctx.arc(cx, cy, r, tailAngle, leadAngle);
      ctx.stroke();
    }
  } else if (motion.style === 'twin_flick') {
    // Dagger: fast tight cross-flick with bright leading glint
    const arcSpan = curve.arcSpanRad;
    const leadAngle = aim - arcSpan * 0.5 + arcSpan * sp;
    const tailAngle = Math.max(aim - arcSpan * 0.5, leadAngle - 0.72);
    ctx.strokeStyle = pal.edge;
    ctx.lineWidth = 5.2 * (1 - sp * 0.3);
    ctx.beginPath();
    ctx.arc(cx, cy, curve.smearRadiusPx, tailAngle, leadAngle);
    ctx.stroke();
    ctx.strokeStyle = pal.core;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(cx, cy, curve.smearRadiusPx + 3, Math.max(tailAngle, leadAngle - 0.45), leadAngle + 0.14);
    ctx.stroke();
  } else if (motion.style === 'overhead_crush') {
    // Hammer: thick heavy crescent smash + ground impact shock ring during hold
    const arcSpan = curve.arcSpanRad;
    const leadAngle = aim - arcSpan * 0.55 + arcSpan * sp;
    const tailAngle = Math.max(aim - arcSpan * 0.55, leadAngle - 1.25);
    ctx.strokeStyle = pal.edge;
    ctx.lineWidth = 11 * (1 - sp * 0.35);
    ctx.beginPath();
    ctx.arc(cx, cy, curve.smearRadiusPx, tailAngle, leadAngle);
    ctx.stroke();
    ctx.strokeStyle = pal.core;
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.arc(cx, cy, curve.smearRadiusPx + 4, Math.max(tailAngle, leadAngle - 0.65), leadAngle);
    ctx.stroke();
    if (motion.phase === 'hold' || sp >= 0.75) {
      const impX = cx + Math.cos(aim) * (curve.tipReachPx * 0.92);
      const impY = cy + Math.sin(aim) * (curve.tipReachPx * 0.92);
      ctx.strokeStyle = pal.core;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(impX, impY, 12 + (t - 0.4) * 32, 6 + (t - 0.4) * 16, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (motion.style === 'bash_wave') {
    // Shield: convex pressure wave pushing outward along aim
    const pushR = 16 + sp * 22;
    ctx.strokeStyle = pal.edge;
    ctx.lineWidth = 8 * (1 - sp * 0.4);
    ctx.beginPath();
    ctx.arc(cx, cy, pushR, aim - 0.68, aim + 0.68);
    ctx.stroke();
    ctx.strokeStyle = pal.core;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(cx, cy, pushR + 4, aim - 0.52, aim + 0.52);
    ctx.stroke();
  } else if (animState === HERO_ANIMATION_STATES.ATTACK_MELEE) {
    // Sword (default crescent arc): Secret of Mana tip-leads tapered crescent
    const arcSpan = curve.arcSpanRad;
    const leadAngle = aim - arcSpan * 0.5 + arcSpan * sp;
    const tailAngle = Math.max(aim - arcSpan * 0.5, leadAngle - 1.15);
    ctx.strokeStyle = pal.edge;
    ctx.lineWidth = (curve.smearWidthPx || 8.5) * (1 - sp * 0.38);
    ctx.beginPath();
    ctx.arc(cx, cy, curve.smearRadiusPx, tailAngle, leadAngle);
    ctx.stroke();

    ctx.strokeStyle = pal.core;
    ctx.lineWidth = 3.0;
    ctx.beginPath();
    ctx.arc(cx, cy, curve.smearRadiusPx + 3.5, Math.max(tailAngle, leadAngle - 0.62), leadAngle + curve.tipLeadRad * 0.5);
    ctx.stroke();
  } else {
    // Ranged / Cast (Bow, Crossbow, Wand, Staff, Charm): crisp tip-release muzzle flash ring
    const muzzleDist = Math.max(20, curve.tipReachPx + sp * 10);
    const muzzleX = cx + Math.cos(aim) * muzzleDist;
    const muzzleY = cy + Math.sin(aim) * muzzleDist;
    ctx.strokeStyle = pal.edge;
    ctx.lineWidth = 2.8 * (1 - sp * 0.4);
    ctx.beginPath();
    if (motion.style === 'bow_release' || motion.style === 'bolt_kick') {
      // Crisp vertical release bowstring/muzzle flare
      ctx.ellipse(muzzleX, muzzleY, 4 + sp * 6, 13 + sp * 7, aim, 0, Math.PI * 2);
    } else {
      // Expanding arcane rune ring for Wand / Staff / Charm
      ctx.ellipse(muzzleX, muzzleY, 8 + sp * 12, 12 + sp * 11, aim, 0, Math.PI * 2);
    }
    ctx.stroke();
    ctx.strokeStyle = pal.core;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(muzzleX, muzzleY, 4 + sp * 5, 0, Math.PI * 2);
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
    const rawProg = 1 - Math.max(0, p.poseFrames || 0) / dur;
    const isFrozen = (p.visualHitstopFrames || 0) > 0;
    if (!isFrozen) {
      p._frozenAnimProg = rawProg;
    }
    const prog = isFrozen && Number.isFinite(p._frozenAnimProg) ? p._frozenAnimProg : rawProg;
    const wType = p.lastAttackWeaponType || p.stats?.weaponType || 'Sword';
    const motion = evaluateWeaponPhaseMotion(wType, prog, _heroMotionScratch);
    const microX = isFrozen ? ((tTime % 2 === 0 ? 1 : -1) * 1.2) : 0;
    const microY = isFrozen ? ((tTime % 3 === 0 ? -1 : 1) * 0.8) : 0;
    offsetX = Math.cos(p.aimAngle || 0) * motion.bodyLunge + microX;
    offsetY = Math.sin(p.aimAngle || 0) * motion.bodyLunge * 0.62 + microY;
    scaleX = motion.squashX;
    scaleY = motion.squashY;
    handAdvance = motion.handAdvance;
    swingAngleOffset = motion.swingAngleOffset;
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

  const itemPhase = resolveSocketAnimPhase(p, animState);
  const itemDur = Math.max(1, p.attackAnimDuration || 12);
  const itemProg = 1 - Math.max(0, p.poseFrames || 0) / itemDur;
  const itemAnimCtx = { tick: tTime, phase: itemPhase, progress: itemProg, heroForm: form };

  // 4. Back-Z appearance & equipment sockets (base appearance overlays only in base form; 3-piece set forms transform cleanly)
  const facingBack = dir === 'N' || dir === 'NE' || dir === 'NW';
  const isBaseForm = !form || form === 'base';
  const baseBodyScale = isBaseForm ? resolvePlayerAppearanceColors(p.appearance).bodyScale : { sx: 1, sy: 1 };
  const sexProf = SEX_SILHOUETTE_PROFILES[p.heroBase === 'sevf' ? 'sevf' : 'sev'] || SEX_SILHOUETTE_PROFILES.sev;
  const bodyScale = isBaseForm
    ? { sx: baseBodyScale.sx * (p.heroBase === 'sevf' ? 0.96 : 1.02), sy: baseBodyScale.sy }
    : { sx: 1, sy: 1 };
  if (isBaseForm && p.appearance && !facingBack) {
    drawBackAppearanceLayer(ctx, p.appearance, dir, feetX + offsetX, feetY + offsetY, tTime, heroScale / HERO_DEFAULT_SCALE);
  }
  if (eq.neck && zOrder.neck === 'back') drawEquipSocketItem(ctx, eq.neck, nx, ny, 0, 16, true, itemAnimCtx);
  if (eq.leftHand && zOrder.leftArm === 'back') drawEquipSocketItem(ctx, eq.leftHand, lx, ly, leftAngle, 24, false, itemAnimCtx);
  if (eq.rightHand && zOrder.rightArm === 'back') drawEquipSocketItem(ctx, eq.rightHand, rx, ry, rightAngle, 24, false, itemAnimCtx);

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
    { offsetX, offsetY, scaleX: scaleX * bodyScale.sx, scaleY: scaleY * bodyScale.sy, rotation }
  );
  if (!drewBody) {
    const appCol = resolvePlayerAppearanceColors(p.appearance);
    ctx.fillStyle = appCol.trim || '#38bdf8';
    ctx.beginPath();
    ctx.arc(p.x, p.y, 16 * sexProf.shoulderFactor, 0, Math.PI * 2);
    ctx.fill();
  }

  // 6. Front-Z appearance & equipment sockets (rendered in front of hero body)
  if (isBaseForm && p.appearance) {
    drawFrontAppearanceLayer(ctx, p.appearance, dir, feetX + offsetX, feetY + offsetY, heroScale / HERO_DEFAULT_SCALE);
    if (facingBack) {
      drawBackAppearanceLayer(ctx, p.appearance, dir, feetX + offsetX, feetY + offsetY, tTime, heroScale / HERO_DEFAULT_SCALE);
    }
  }
  if (eq.neck && zOrder.neck === 'front') drawEquipSocketItem(ctx, eq.neck, nx, ny, 0, 16, true, itemAnimCtx);
  if (eq.leftHand && zOrder.leftArm === 'front') drawEquipSocketItem(ctx, eq.leftHand, lx, ly, leftAngle, 24, false, itemAnimCtx);
  if (eq.rightHand && zOrder.rightArm === 'front') drawEquipSocketItem(ctx, eq.rightHand, rx, ry, rightAngle, 24, false, itemAnimCtx);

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

/**
 * Player-safe rotatable 8-direction character portrait renderer used on Save Cards,
 * Character Creation preview, and the Shop / Loadout Paperdoll.
 */
function drawFaceCloseupInset(ctx, x, y, size, heroBase, appearance, cols) {
  const app = appearance && typeof appearance === 'object' ? appearance : {};
  const sexProf = SEX_SILHOUETTE_PROFILES[heroBase === 'sevf' ? 'sevf' : 'sev'] || SEX_SILHOUETTE_PROFILES.sev;
  const cx = x + size * 0.5;
  const cy = y + size * 0.55;
  const r = size * 0.30;

  ctx.save();
  ctx.fillStyle = 'rgba(9, 9, 14, 0.90)';
  ctx.strokeStyle = `${cols.trim}aa`;
  ctx.lineWidth = 1.2;
  ctx.fillRect(x, y, size, size);
  ctx.strokeRect(x, y, size, size);

  // Face shape contour tuned by sex silhouette profile
  const baseJawWidth = heroBase === 'sevf' ? 0.90 : 1.02;
  const jawRx = (app.faceShape === 'broad' ? r * 1.06
    : app.faceShape === 'angular' ? r * 0.90
    : app.faceShape === 'heart' ? r * 0.92
    : app.faceShape === 'soft' ? r * 0.96
    : r * 0.94) * baseJawWidth;
  const jawRy = app.faceShape === 'oval' ? r * 1.16 : app.faceShape === 'chiseled' ? r * 1.12 : r * 1.06;
  ctx.fillStyle = cols.skin;
  ctx.strokeStyle = '#1b1410';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  if (app.faceShape === 'chiseled' || app.faceShape === 'angular' || app.faceShape === 'heart') {
    ctx.moveTo(cx - jawRx, cy - jawRy * 0.45);
    ctx.lineTo(cx - jawRx * (heroBase === 'sevf' ? 0.80 : 0.92), cy + jawRy * 0.32);
    ctx.lineTo(cx, cy + jawRy);
    ctx.lineTo(cx + jawRx * (heroBase === 'sevf' ? 0.80 : 0.92), cy + jawRy * 0.32);
    ctx.lineTo(cx + jawRx, cy - jawRy * 0.45);
    safeQuadCurve(ctx, cx, cy - jawRy * 1.25, cx - jawRx, cy - jawRy * 0.45);
  } else {
    ctx.ellipse(cx, cy, jawRx, jawRy, 0, 0, Math.PI * 2);
  }
  ctx.fill();
  ctx.stroke();

  // Sex-distinct Hair Silhouette in chosen hair color
  const hairId = app.hairStyle || app.hair || 'classic_swept';
  ctx.fillStyle = cols.hair;
  ctx.beginPath();
  if (hairId === 'crest_tuft' || hairId === 'valkyrie_plume') {
    ctx.moveTo(cx - jawRx * 1.05, cy - jawRy * 0.35);
    ctx.lineTo(cx - jawRx * 0.4, cy - jawRy * 1.48);
    ctx.lineTo(cx + jawRx * 0.2, cy - jawRy * 1.12);
    ctx.lineTo(cx + jawRx * 0.65, cy - jawRy * 1.45);
    ctx.lineTo(cx + jawRx * 1.05, cy - jawRy * 0.35);
  } else if (hairId === 'long_mantle' || hairId === 'ribbon_locks') {
    ctx.moveTo(cx - jawRx * 1.12, cy + jawRy * 0.95);
    ctx.lineTo(cx - jawRx * 1.12, cy - jawRy * 0.65);
    safeQuadCurve(ctx, cx, cy - jawRy * 1.45, cx + jawRx * 1.12, cy - jawRy * 0.65);
    ctx.lineTo(cx + jawRx * 1.12, cy + jawRy * 0.95);
    ctx.lineTo(cx + jawRx * 0.82, cy + jawRy * 0.95);
    ctx.lineTo(cx + jawRx * 0.82, cy - jawRy * 0.38);
    ctx.lineTo(cx - jawRx * 0.82, cy - jawRy * 0.38);
    ctx.lineTo(cx - jawRx * 0.82, cy + jawRy * 0.95);
  } else if (hairId === 'high_ponytail') {
    ctx.ellipse(cx, cy - jawRy * 0.72, jawRx * 1.05, jawRy * 0.48, 0, Math.PI, Math.PI * 2);
    ctx.moveTo(cx + jawRx * 0.55, cy - jawRy * 1.0);
    ctx.lineTo(cx + jawRx * 1.38, cy - jawRy * 0.25);
    ctx.lineTo(cx + jawRx * 0.95, cy + jawRy * 0.52);
  } else if (hairId === 'twin_braids' || hairId === 'war_braid') {
    ctx.ellipse(cx, cy - jawRy * 0.68, jawRx * 1.06, jawRy * 0.46, 0, Math.PI, Math.PI * 2);
    ctx.rect(cx - jawRx * 1.08, cy - jawRy * 0.32, jawRx * 0.28, jawRy * 1.28);
    ctx.rect(cx + jawRx * 0.80, cy - jawRy * 0.32, jawRx * 0.28, jawRy * 1.28);
  } else if (hairId === 'crescent_bob') {
    ctx.ellipse(cx, cy - jawRy * 0.55, jawRx * 1.12, jawRy * 0.68, 0, Math.PI, Math.PI * 2);
    ctx.rect(cx - jawRx * 1.08, cy - jawRy * 0.45, jawRx * 0.26, jawRy * 0.92);
    ctx.rect(cx + jawRx * 0.82, cy - jawRy * 0.45, jawRx * 0.26, jawRy * 0.92);
  } else if (hairId === 'short_crop') {
    ctx.ellipse(cx, cy - jawRy * 0.65, jawRx * 0.98, jawRy * 0.38, 0, Math.PI, Math.PI * 2);
  } else {
    ctx.moveTo(cx - jawRx * 1.06, cy - jawRy * 0.25);
    safeQuadCurve(ctx, cx - jawRx * 0.2, cy - jawRy * 1.45, cx + jawRx * 1.10, cy - jawRy * 0.45);
    ctx.lineTo(cx + jawRx * 0.85, cy - jawRy * 0.15);
    ctx.lineTo(cx - jawRx * 0.75, cy - jawRy * 0.42);
  }
  ctx.closePath();
  ctx.fill();

  // Eyes + Eyebrow weight by sex profile
  const eyeY = cy - jawRy * 0.08;
  const eyeDx = jawRx * 0.38;
  const eyeH = (app.eyes === 'wide' || app.eyes === 'luminous') ? 2.8 : app.eyes === 'hooded' ? 1.4 : 2.1;
  ctx.strokeStyle = cols.hair;
  ctx.lineWidth = 1.1 * sexProf.browFactor;
  for (const sx of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(cx + sx * (eyeDx - 3), eyeY - 4.2);
    ctx.lineTo(cx + sx * (eyeDx + 3), eyeY - (heroBase === 'sevf' ? 4.8 : 3.8));
    ctx.stroke();
  }

  ctx.fillStyle = '#0f172a';
  for (const sx of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(cx + sx * eyeDx, eyeY, (app.eyes === 'sharp' || app.eyes === 'cat_eyed') ? 3.2 : 2.6, eyeH, (app.eyes === 'sharp' || app.eyes === 'cat_eyed') ? sx * -0.18 : 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath();
    ctx.arc(cx + sx * eyeDx + 0.6, eyeY - 0.5, 0.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
  }
  if (app.eyes === 'scarred' || app.facialHairOrAccessory === 'jaw_scar') {
    ctx.strokeStyle = '#991b1b';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(cx - eyeDx - 2.2, eyeY - 4.5);
    ctx.lineTo(cx - eyeDx + 2.4, eyeY + 5.2);
    ctx.stroke();
  }

  // Nose
  const noseY = cy + jawRy * 0.18;
  ctx.strokeStyle = 'rgba(30, 18, 12, 0.65)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  if (app.nose === 'aquiline') {
    ctx.moveTo(cx, eyeY + 1);
    ctx.lineTo(cx + 2.2, noseY);
    ctx.lineTo(cx - 1.2, noseY + 1.4);
  } else if (app.nose === 'broad') {
    ctx.moveTo(cx - 2.6, noseY + 1);
    ctx.lineTo(cx, noseY - 2);
    ctx.lineTo(cx + 2.6, noseY + 1);
  } else if (app.nose === 'refined' || app.nose === 'delicate' || app.nose === 'button') {
    ctx.moveTo(cx - 1.2, noseY + 0.5);
    ctx.lineTo(cx + 1.2, noseY + 0.5);
  } else {
    ctx.moveTo(cx, eyeY + 2);
    ctx.lineTo(cx, noseY + 1);
    ctx.lineTo(cx + 1.5, noseY + 1.2);
  }
  ctx.stroke();

  // Lips
  const lipY = cy + jawRy * 0.48;
  ctx.strokeStyle = heroBase === 'sevf' ? '#9f3b4a' : '#5c2b29';
  ctx.lineWidth = (app.lips === 'full' || app.lips === 'velvet') ? 2.2 : 1.4;
  ctx.beginPath();
  if (app.lips === 'smirk') {
    ctx.moveTo(cx - 4.2, lipY + 0.5);
    safeQuadCurve(ctx, cx + 1, lipY + 1.2, cx + 5.0, lipY - 1.4);
  } else if (app.lips === 'stern') {
    ctx.moveTo(cx - 4.2, lipY);
    ctx.lineTo(cx + 4.2, lipY);
  } else {
    ctx.moveTo(cx - 4.2, lipY);
    safeQuadCurve(ctx, cx, lipY + ((app.lips === 'full' || app.lips === 'velvet') ? 2.2 : 1.2), cx + 4.2, lipY);
  }
  ctx.stroke();

  // Sex-distinct facial hair (male) vs accessories (female)
  const acc = app.facialHairOrAccessory || 'none';
  if (heroBase !== 'sevf') {
    if (acc === 'battle_stubble') {
      ctx.fillStyle = `${cols.hair}66`;
      ctx.beginPath();
      ctx.ellipse(cx, cy + jawRy * 0.65, jawRx * 0.68, jawRy * 0.34, 0, 0, Math.PI);
      ctx.fill();
    } else if (acc === 'trimmed_beard') {
      ctx.fillStyle = cols.hair;
      ctx.beginPath();
      ctx.moveTo(cx - jawRx * 0.78, cy + jawRy * 0.25);
      ctx.lineTo(cx, cy + jawRy * 1.12);
      ctx.lineTo(cx + jawRx * 0.78, cy + jawRy * 0.25);
      ctx.closePath();
      ctx.fill();
    } else if (acc === 'war_goatee') {
      ctx.fillStyle = cols.hair;
      ctx.beginPath();
      ctx.moveTo(cx - jawRx * 0.34, lipY + 1);
      ctx.lineTo(cx, cy + jawRy * 1.10);
      ctx.lineTo(cx + jawRx * 0.34, lipY + 1);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    if (acc === 'gold_earcuffs') {
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(cx - jawRx * 1.02, eyeY + 4, 2.2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx + jawRx * 1.02, eyeY + 4, 2.2, 0, Math.PI * 2);
      ctx.stroke();
    } else if (acc === 'crimson_ribbon') {
      ctx.fillStyle = '#e11d48';
      ctx.fillRect(cx + jawRx * 0.6, cy - jawRy * 0.92, 6, 3.5);
    } else if (acc === 'star_bindi') {
      ctx.fillStyle = cols.accent || '#facc15';
      ctx.beginPath();
      ctx.arc(cx, eyeY - 5, 1.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (acc === 'ashen_mark') {
      ctx.strokeStyle = '#c084fc';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(cx + eyeDx - 2, eyeY + 4);
      ctx.lineTo(cx + eyeDx + 2, eyeY + 6.5);
      ctx.stroke();
    }
  }

  if (typeof ctx.fillText === 'function') {
    ctx.fillStyle = cols.trim;
    ctx.font = 'bold 8px monospace';
    ctx.fillText(heroBase === 'sevf' ? 'FACE · F' : 'FACE · M', x + 4, y + 10);
  }
  ctx.restore();
}

export function computePortraitFitTransform(bmp, width = 272, height = 284, bodyScale = { sx: 1, sy: 1 }, heroBase = 'sev') {
  const W = Math.max(48, Number(width) || 272);
  const H = Math.max(52, Number(height) || 284);
  const isMini = W < 140 || H < 140;
  const feetY = isMini ? Math.round(H * 0.9) : Math.min(H - 16, Math.round(H * 0.86));
  const topMargin = isMini ? 6 : 20;
  const availableH = Math.max(28, feetY - topMargin);
  const availableW = isMini ? Math.max(30, W - 12) : Math.max(48, W - 56);
  const rawH = Math.max(40, Number(bmp?.height) || 140);
  const rawW = Math.max(40, Number(bmp?.width) || 120);
  const effectiveSy = Math.max(0.75, Number(bodyScale?.sy) || 1.0);
  const effectiveSx = Math.max(0.75, Number(bodyScale?.sx) || 1.0);
  const headroomRatio = isMini ? 1.08 : 1.22;
  const scaleByH = availableH / (rawH * effectiveSy * headroomRatio);
  const scaleByW = availableW / (rawW * effectiveSx * (isMini ? 1.05 : 1.15));
  const drawScale = Math.min(scaleByH, scaleByW);
  const drawW = rawW * drawScale;
  const drawH = rawH * drawScale;
  const scaledTotalH = drawH * effectiveSy * headroomRatio;
  const topY = Math.max(isMini ? 2 : 18, Math.round(feetY - scaledTotalH));
  const feetX = W >= 200 ? Math.round(W * 0.42) : Math.round(W * 0.5);
  return { drawScale, feetX, feetY, topY, drawW, drawH, heroBase };
}

export function renderHeroPortraitWithAppearance(
  ctx,
  width,
  height,
  heroBmp,
  heroBase = 'sev',
  appearance = null,
  dir = 'S',
  tick = 0
) {
  if (!ctx) return false;
  const W = Number(width) || 272;
  const H = Number(height) || 284;
  const cols = resolvePlayerAppearanceColors(appearance);
  const bodyScale = cols.bodyScale || BODY_TYPE_SCALES.athletic;
  const fit = computePortraitFitTransform(heroBmp, W, H, bodyScale, heroBase);

  ctx.save();
  ctx.clearRect(0, 0, W, H);

  // Dark obsidian & antique gold pedestal halo
  const bg = ctx.createRadialGradient(W * 0.5, H * 0.56, 8, W * 0.5, H * 0.56, Math.max(W, H) * 0.55);
  bg.addColorStop(0, `${cols.trim}30`);
  bg.addColorStop(0.6, '#12121a');
  bg.addColorStop(1, '#09090e');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  const feetX = fit.feetX;
  const feetY = fit.feetY;
  const portraitScale = Math.min(W, H) / 215;

  // Ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  ctx.beginPath();
  ctx.ellipse(feetX, feetY + 2, 24 * portraitScale * bodyScale.sx, 8 * portraitScale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = `${cols.trim}66`;
  ctx.lineWidth = 1.2;
  ctx.stroke();

  const facingBack = dir === 'N' || dir === 'NE' || dir === 'NW';
  if (!facingBack) {
    drawBackAppearanceLayer(ctx, appearance, dir, feetX, feetY, tick, portraitScale);
  }

  let drew = false;
  if (heroBmp && heroBmp.canvas) {
    drew = blitGroundAnchoredSprite(
      ctx,
      heroBmp,
      feetX,
      feetY,
      fit.drawScale,
      false,
      null,
      0,
      { offsetY: Math.sin(tick * 0.08) * 1.4, scaleX: bodyScale.sx, scaleY: bodyScale.sy }
    );
  }
  if (!drew) {
    ctx.fillStyle = cols.primary;
    ctx.strokeStyle = cols.trim;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(feetX, feetY - 26 * portraitScale, 14 * portraitScale * bodyScale.sx, 20 * portraitScale * bodyScale.sy, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = cols.skin;
    ctx.beginPath();
    ctx.arc(feetX, feetY - 50 * portraitScale, 10 * portraitScale, 0, Math.PI * 2);
    ctx.fill();
  }

  drawFrontAppearanceLayer(ctx, appearance, dir, feetX, feetY, portraitScale);
  if (facingBack) {
    drawBackAppearanceLayer(ctx, appearance, dir, feetX, feetY, tick, portraitScale);
  }

  if (W >= 180) {
    drawFaceCloseupInset(ctx, W - 74, 8, 66, heroBase, appearance, cols);
  }

  ctx.restore();
  return true;
}
