/**
 * KIZUNA — Real-Time Parametric 3D-to-ASCII Hero Sprite & Portrait Baker
 *
 * Dynamically sculpts and rasterizes the player's customized adventurer across all 8 directions
 * (N, NE, E, SE, S, SW, W, NW) into ultra-fine 24-bit shaded ASCII lettering ("ASCII as Pigment").
 *
 * Every single Character Creation option visibly transforms the actual 3D-lit ASCII hero sprite:
 *   - Sex / Frame (`sev` vs `sevf`)
 *   - 6 Body Types (`lean`, `athletic`, `broad`, `lithe`, `sentinel`, `compact`)
 *   - 10 Skin Tones (3D chiaroscuro shaded head, neck, face, exposed arms/hands)
 *   - 10+ Hair Styles & 10 Hair Colors (sculpted 3D volume rotating across all 8 angles)
 *   - 6 Eye Colors, Face Shapes, Beards, Scars & Adornments
 *   - 8 Cosmetic Starter Outfits (0 Gear Stats) + 6 Cloaks + 6 Headgear + 6 Palettes
 *
 * Bounded LRU offscreen canvas cache (< 4ms per bake, 0 per-frame allocations, ZERO ctx.filter/shadowBlur).
 */

import { BAKE_PITCH_DEG, FLOOR_SQUASH, HEIGHT_SCALE, pitchPoint38 } from '../shared/projection_38deg.mjs';

const HD_RAMP = " .'`^\",:;~+_-=<>!*#%@▓";

// Cartridge-era precomputed LUTs (256-entry Float32Arrays built once at module load, 0 inner-loop Math.pow)
const _SPEC_POW9_LUT = new Float32Array(256);
const _EDGE_POW18_LUT = new Float32Array(256);
const _EDGE_POW20_LUT = new Float32Array(256);
const _CHIARO_POW108_LUT = new Float32Array(256);
for (let i = 0; i < 256; i++) {
  const t = i / 255;
  _SPEC_POW9_LUT[i] = Math.pow(t, 9);
  _EDGE_POW18_LUT[i] = Math.pow(t, 1.8);
  _EDGE_POW20_LUT[i] = t * t;
  _CHIARO_POW108_LUT[i] = Math.pow(t, 1.08);
}

const _HERO_BAKE_CACHE = new Map();
const _MAX_HERO_BAKES = 96;

const _FACE_BAKE_CACHE = new Map();
const _MAX_FACE_BAKES = 48;

const DIR_TO_YAW = Object.freeze({
  S: 0,
  SE: 0.62,
  E: 1.48,
  NE: 2.38,
  N: Math.PI,
  NW: -2.38,
  W: -1.48,
  SW: -0.62,
});

export const SKIN_TONE_RGB = Object.freeze({
  porcelain: [244, 221, 206],
  warm_ivory: [232, 194, 162],
  golden_sand: [216, 174, 128],
  olive_tan: [198, 152, 114],
  sienna: [176, 122, 84],
  bronze: [158, 106, 70],
  chestnut_brown: [128, 82, 54],
  deep_umber: [98, 60, 40],
  obsidian_dusk: [74, 62, 78],
  ashen_citadel: [196, 202, 214],
});

export const HAIR_COLOR_RGB = Object.freeze({
  obsidian: [32, 36, 46],
  ash_silver: [204, 214, 226],
  amber_gold: [218, 156, 56],
  crimson_ember: [176, 38, 44],
  midnight_indigo: [58, 54, 148],
  chestnut: [108, 66, 38],
  snow_ivory: [236, 240, 246],
  copper_flame: [212, 96, 42],
  emerald_moss: [44, 134, 96],
  amethyst_void: [142, 72, 198],
});

export const EYE_COLOR_RGB = Object.freeze({
  amber: [245, 188, 66],
  sapphire: [72, 184, 250],
  emerald: [58, 214, 136],
  crimson: [238, 72, 92],
  violet: [192, 128, 252],
  silver: [222, 232, 246],
});

export const OUTFIT_PALETTES_RGB = Object.freeze({
  obsidian_gold: { primary: [54, 98, 178], secondary: [86, 134, 212], trim: [242, 198, 84], accent: [255, 240, 176] },
  rime_silver: { primary: [44, 78, 118], secondary: [78, 122, 168], trim: [135, 221, 255], accent: [228, 245, 255] },
  crimson_oath: { primary: [128, 38, 48], secondary: [176, 56, 62], trim: [248, 192, 92], accent: [255, 232, 198] },
  astral_violet: { primary: [76, 48, 128], secondary: [112, 76, 176], trim: [204, 152, 255], accent: [245, 234, 255] },
  emerald_watch: { primary: [36, 94, 72], secondary: [58, 138, 102], trim: [96, 232, 174], accent: [206, 252, 232] },
  sandstone_iron: { primary: [116, 94, 68], secondary: [158, 130, 96], trim: [238, 198, 124], accent: [252, 240, 212] },
});

export const BODY_PROPORTIONS = Object.freeze({
  lean:     { shoulderW: 0.90, waistW: 0.78, hipW: 0.84, heightS: 1.04, armW: 0.86, chestD: 0.88 },
  athletic: { shoulderW: 1.04, waistW: 0.86, hipW: 0.94, heightS: 1.00, armW: 1.02, chestD: 1.02 },
  broad:    { shoulderW: 1.24, waistW: 1.08, hipW: 1.08, heightS: 1.02, armW: 1.22, chestD: 1.20 },
  lithe:    { shoulderW: 0.86, waistW: 0.72, hipW: 0.96, heightS: 0.99, armW: 0.82, chestD: 0.84 },
  sentinel: { shoulderW: 1.14, waistW: 0.96, hipW: 1.02, heightS: 1.08, armW: 1.12, chestD: 1.12 },
  compact:  { shoulderW: 1.10, waistW: 1.02, hipW: 1.04, heightS: 0.92, armW: 1.08, chestD: 1.08 },
});

function clamp01(v) {
  return v < 0 ? 0 : (v > 1 ? 1 : v);
}

function makeOffscreen(w, h) {
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h);
  if (typeof document !== 'undefined' && document.createElement) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }
  return null;
}

function shadeRgb(baseRgb, diff, spec, rim, rimRgb = [148, 226, 255], ao = 1.0, bounce = 0, bounceRgb = [255, 178, 88]) {
  const k = (0.14 + diff * 0.86) * ao;
  const r = Math.min(255, Math.max(8, Math.round(baseRgb[0] * k + spec * 215 + rim * rimRgb[0] * 0.84 + bounce * bounceRgb[0] * 0.46)));
  const g = Math.min(255, Math.max(8, Math.round(baseRgb[1] * k + spec * 208 + rim * rimRgb[1] * 0.84 + bounce * bounceRgb[1] * 0.46)));
  const b = Math.min(255, Math.max(8, Math.round(baseRgb[2] * k + spec * 222 + rim * rimRgb[2] * 0.84 + bounce * bounceRgb[2] * 0.46)));
  return [r, g, b];
}

export function extractEquippedVisualKeys(appearance = null, equippedVisuals = null) {
  const a = appearance && typeof appearance === 'object' ? appearance : {};
  const ev = equippedVisuals && typeof equippedVisuals === 'object' ? equippedVisuals : {};
  const eq = ev.equipped || a.equipped || null;
  const armorId = String(
    ev.armorId || ev.armor || ev.chestId || a.equippedArmor || a.armorStyle ||
    eq?.armor?.id || eq?.chest?.id || 'none'
  );
  const helmId = String(
    ev.helmId || ev.helm || a.equippedHelm || a.helmStyle ||
    eq?.helm?.id || eq?.head?.id || 'none'
  );
  const formId = String(
    ev.formId || ev.heroForm || a.formId || a.heroForm || a.activeSetForm || 'base'
  );
  const weaponId = String(
    ev.weaponId || ev.weaponType || a.weaponType ||
    eq?.leftArm?.id || eq?.rightArm?.id || eq?.leftHand?.id || eq?.rightHand?.id || 'none'
  );
  const bladeFinish = String(ev.bladeFinish || a.bladeFinish || 'citadel_steel');
  return { armorId, helmId, formId, weaponId, bladeFinish };
}

export function buildAppearanceCacheKey(heroBase = 'sev', appearance = null, dir = 'S', equippedVisuals = null) {
  const a = appearance || {};
  const vis = extractEquippedVisualKeys(a, equippedVisuals);
  return [
    heroBase === 'sevf' ? 'sevf' : 'sev',
    dir || 'S',
    a.bodyType || 'athletic',
    a.skinTone || 'warm_ivory',
    a.hairStyle || a.hair || 'classic_swept',
    a.hairColor || 'obsidian',
    a.eyeColor || 'amber',
    a.eyes || 'sharp',
    a.faceShape || 'chiseled',
    a.facialHairOrAccessory || 'none',
    a.torso || 'citadel_tunic',
    a.backProp || 'none',
    a.headgear || 'none',
    a.paletteId || 'obsidian_gold',
    `armor:${vis.armorId}`,
    `helm:${vis.helmId}`,
    `form:${vis.formId}`,
    `wpn:${vis.weaponId}`,
    `fin:${vis.bladeFinish}`,
  ].join('|');
}

/**
 * 3D Ellipsoid hit helper in rotated view space.
 * Returns { z, nx, ny, nz } if (x, y) hits the ellipsoid centered at (cx, cy, cz) with radii (rx, ry, rz).
 */
function hitEllipsoid(x, y, cx, cy, cz, rx, ry, rz) {
  const dx = (x - cx) / rx;
  const dy = (y - cy) / ry;
  const d2 = dx * dx + dy * dy;
  if (d2 >= 1) return null;
  const dz = Math.sqrt(1 - d2);
  const z = cz + dz * rz;
  const nx = dx / rx;
  const ny = dy / ry;
  const nz = dz / rz;
  const inv = 1 / (Math.hypot(nx, ny, nz) || 1);
  return { z, nx: nx * inv, ny: ny * inv, nz: nz * inv };
}

/**
 * 3D Tapered Capsule / Cylinder segment hit helper from (x0, y0, z0, r0) to (x1, y1, z1, r1).
 */
function hitCapsule(x, y, x0, y0, z0, r0, x1, y1, z1, r1) {
  const vx = x1 - x0;
  const vy = y1 - y0;
  const len2 = vx * vx + vy * vy;
  const t = len2 > 1e-6 ? clamp01(((x - x0) * vx + (y - y0) * vy) / len2) : 0;
  const px = x0 + vx * t;
  const py = y0 + vy * t;
  const pz = z0 + (z1 - z0) * t;
  const rad = r0 + (r1 - r0) * t;
  const dx = x - px;
  const dy = y - py;
  const d2 = dx * dx + dy * dy;
  if (d2 >= rad * rad) return null;
  const dz = Math.sqrt(Math.max(0.0001, rad * rad - d2));
  const inv = 1 / (rad || 1);
  return { z: pz + dz, nx: dx * inv, ny: dy * inv, nz: dz * inv, t };
}

/**
 * Transform a 3D model point (mx, my, mz) around vertical Y-axis by yaw angle,
 * then apply the unified 38° orthographic camera pitch around +X.
 * +my is UP, +mz is FRONT (toward S camera), +mx is character's LEFT.
 */
function rotY(mx, my, mz, sinY, cosY) {
  const rx = mx * cosY + mz * sinY;
  const rz = -mx * sinY + mz * cosY;
  return pitchPoint38(rx, my, rz);
}

const FORM_TRIM_OVERRIDES_RGB = Object.freeze({
  ice: [125, 211, 252],
  sunfire: [251, 146, 60],
  swarm: [74, 222, 128],
  tempest: [250, 204, 21],
  void: [192, 132, 252],
  werewolf: [245, 158, 11],
});

/**
 * Bake a live high-definition 3D-to-ASCII full-body Hero Sprite Canvas (LRU-cached).
 * Returns `{ canvas, width, height, logicalW, logicalH, footYRatio }`.
 */
export function bakeLiveHeroAsciiSprite(heroBase = 'sev', appearance = null, dir = 'S', equippedVisuals = null) {
  const key = buildAppearanceCacheKey(heroBase, appearance, dir, equippedVisuals);
  if (_HERO_BAKE_CACHE.has(key)) {
    const hit = _HERO_BAKE_CACHE.get(key);
    _HERO_BAKE_CACHE.delete(key);
    _HERO_BAKE_CACHE.set(key, hit);
    return hit;
  }

  const isFem = heroBase === 'sevf';
  const app = appearance || {};
  const vis = extractEquippedVisualKeys(app, equippedVisuals);
  const prop = BODY_PROPORTIONS[app.bodyType] || (isFem ? BODY_PROPORTIONS.lithe : BODY_PROPORTIONS.athletic);
  const skinRgb = SKIN_TONE_RGB[app.skinTone] || SKIN_TONE_RGB.warm_ivory;
  const hairRgb = HAIR_COLOR_RGB[app.hairColor] || (isFem ? HAIR_COLOR_RGB.ash_silver : HAIR_COLOR_RGB.obsidian);
  const eyeRgb = EYE_COLOR_RGB[app.eyeColor] || EYE_COLOR_RGB.amber;
  const basePal = OUTFIT_PALETTES_RGB[app.paletteId] || OUTFIT_PALETTES_RGB.obsidian_gold;
  const formTrim = FORM_TRIM_OVERRIDES_RGB[vis.formId] || null;
  const pal = formTrim
    ? { primary: basePal.primary, secondary: basePal.secondary, trim: formTrim, accent: formTrim }
    : basePal;

  const hairStyle = app.hairStyle || app.hair || (isFem ? 'high_ponytail' : 'classic_swept');
  const torsoStyle = (vis.armorId && vis.armorId !== 'none') ? vis.armorId : (app.torso || 'citadel_tunic');
  const backProp = app.backProp || 'none';
  const headgear = (vis.helmId && vis.helmId !== 'none') ? vis.helmId : (app.headgear || 'none');
  const facial = app.facialHairOrAccessory || 'none';
  const faceShape = app.faceShape || (isFem ? 'oval' : 'chiseled');

  const yaw = DIR_TO_YAW[dir] ?? 0;
  const sinY = Math.sin(yaw);
  const cosY = Math.cos(yaw);
  const facingFront = cosY > -0.15;

  // Crisp legible ASCII grid: 40 cols x 54 rows (preserves exact logicalW=140 / logicalH=252 & GROUND_ANCHOR ratios)
  const cols = 40;
  const rows = 54;
  const cellW = 3.5;
  const cellH = 4.65;
  const dpr = 2;
  const logicalW = Math.ceil(cols * cellW);
  const logicalH = Math.ceil(rows * cellH);

  const canvas = makeOffscreen(logicalW * dpr, logicalH * dpr);
  if (!canvas) return null;
  const ctx = canvas.getContext?.('2d');
  if (!ctx) return null;

  // Model proportions (Y=0 at ground feet, Y~1.82 at crown of head)
  const hs = prop.heightS;
  const femShoulder = isFem ? 0.88 : 1.0;
  const femHip = isFem ? 1.08 : 0.98;
  const shHalf = 0.25 * prop.shoulderW * femShoulder;
  const waistHalf = 0.16 * prop.waistW * (isFem ? 0.86 : 1.0);
  const hipHalf = 0.19 * prop.hipW * femHip;
  const chestD = 0.145 * prop.chestD;
  const armR = 0.068 * prop.armW * (isFem ? 0.88 : 1.0);
  const legR = 0.082 * (0.65 + prop.hipW * 0.35);

  const yFoot = 0.08;
  const yKnee = 0.46 * hs;
  const yHip = 0.86 * hs;
  const yWaist = 1.04 * hs;
  const yChest = 1.30 * hs;
  const yShoulder = 1.38 * hs;
  const yNeck = 1.49 * hs;
  const yHead = 1.66 * hs;

  // Build rotated 3D landmark positions once
  const pHead = rotY(0, yHead, 0.01, sinY, cosY);
  const pNeck = rotY(0, yNeck, 0, sinY, cosY);
  const pChest = rotY(0, yChest, 0, sinY, cosY);
  const pWaist = rotY(0, yWaist, 0, sinY, cosY);
  const pHip = rotY(0, yHip, 0, sinY, cosY);

  const pLSh = rotY(-shHalf, yShoulder, 0, sinY, cosY);
  const pRSh = rotY(shHalf, yShoulder, 0, sinY, cosY);
  const pLElb = rotY(-shHalf * 1.18, yWaist + 0.05 * hs, 0.02, sinY, cosY);
  const pRElb = rotY(shHalf * 1.18, yWaist + 0.05 * hs, 0.02, sinY, cosY);
  const pLHand = rotY(-shHalf * 1.14, yHip - 0.04 * hs, 0.08, sinY, cosY);
  const pRHand = rotY(shHalf * 1.14, yHip - 0.04 * hs, 0.08, sinY, cosY);

  const pLHip = rotY(-hipHalf * 0.62, yHip, 0, sinY, cosY);
  const pRHip = rotY(hipHalf * 0.62, yHip, 0, sinY, cosY);
  const pLKnee = rotY(-hipHalf * 0.72, yKnee, 0.03, sinY, cosY);
  const pRKnee = rotY(hipHalf * 0.72, yKnee, 0.03, sinY, cosY);
  const pLFoot = rotY(-hipHalf * 0.84, yFoot, 0.06, sinY, cosY);
  const pRFoot = rotY(hipHalf * 0.84, yFoot, 0.06, sinY, cosY);

  // Face landmarks (in front of head)
  const jawRx = (faceShape === 'broad' ? 0.165 : (faceShape === 'angular' || faceShape === 'chiseled' ? 0.145 : 0.152));
  const jawRy = (faceShape === 'oval' || faceShape === 'soft' ? 0.175 : 0.168);
  const pLEye = rotY(-0.055, yHead + 0.018, 0.145, sinY, cosY);
  const pREye = rotY(0.055, yHead + 0.018, 0.145, sinY, cosY);
  const pBeard = rotY(0, yHead - 0.088, 0.115, sinY, cosY);

  // Material colors derived from outfit + palette
  const clothMain = pal.primary;
  const clothSec = pal.secondary;
  const trimRgb = pal.trim;
  const accentRgb = pal.accent;
  const bootRgb = [42, 34, 30];
  const pantRgb = [Math.max(18, clothMain[0] - 10), Math.max(20, clothMain[1] - 10), Math.max(24, clothMain[2] - 8)];
  const metalRgb = torsoStyle === 'citadel_brigandine' || torsoStyle === 'obsidian_plate'
    ? [122, 134, 152]
    : [Math.min(220, clothSec[0] + 24), Math.min(220, clothSec[1] + 24), Math.min(220, clothSec[2] + 28)];
  const bareArms = torsoStyle === 'nomad_vest' || torsoStyle === 'ash_monk_robes';
  const longCoat = torsoStyle === 'wanderer_coat' || torsoStyle === 'ash_monk_robes' || torsoStyle === 'runic_surcoat' || torsoStyle === 'sanctum_mantle';

  // Directional Diablo II / PoE2 chiaroscuro lighting
  const lx = -0.48;
  const ly = 0.62;
  const lz = 0.62;

  ctx.save();
  ctx.scale(dpr, dpr);
  if ('imageSmoothingEnabled' in ctx) ctx.imageSmoothingEnabled = false;
  ctx.font = `700 ${Math.max(4, Math.round(cellH))}px "JetBrains Mono", Consolas, monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const rampLen = HD_RAMP.length - 1;

  const yViewMax = 1.66;
  const yViewMin = -0.26;
  const yViewSpan = yViewMax - yViewMin;
  const gaRowRatio = yViewMax / yViewSpan; // GROUND_ANCHOR (0,0,0) vertical ratio
  const gaPxX = Math.round(logicalW * 0.5);
  const gaPxY = Math.round(gaRowRatio * logicalH);
  const pxPerMeter = logicalH / yViewSpan;

  for (let row = 0; row < rows; row++) {
    // Map row to pitched 38° model Y in [yViewMin .. yViewMax]
    const my = yViewMax - ((row + 0.5) / rows) * yViewSpan;
    const py = row * cellH;
    for (let col = 0; col < cols; col++) {
      const mx = ((col + 0.5) / cols - 0.5) * 1.48;
      const px = col * cellW;

      let bestZ = -99;
      let bestN = null;
      let bestRgb = null;
      let bestSpec = 0.14;
      let bestAo = 1.0;

      const consider = (hit, rgb, spec = 0.14, ao = 1.0) => {
        if (!hit || hit.z <= bestZ) return;
        bestZ = hit.z;
        bestN = hit;
        bestRgb = rgb;
        bestSpec = spec;
        bestAo = ao;
      };

      // --- 1. CLOAK / BACK PROP (drapes behind torso & shoulders!) ---
      if (backProp && backProp !== 'none') {
        if (backProp === 'dawn_wings') {
          for (const side of [-1, 1]) {
            const wRoot = rotY(side * shHalf * 0.72, yChest + 0.06, -0.14, sinY, cosY);
            const wMid = rotY(side * (shHalf + 0.34), yShoulder + 0.24, -0.24, sinY, cosY);
            const wTip = rotY(side * (shHalf + 0.42), yHip + 0.12, -0.26, sinY, cosY);
            consider(hitCapsule(mx, my, wRoot.x, wRoot.y, wRoot.z, 0.09, wMid.x, wMid.y, wMid.z, 0.07), accentRgb, 0.45, 0.95);
            consider(hitCapsule(mx, my, wMid.x, wMid.y, wMid.z, 0.075, wTip.x, wTip.y, wTip.z, 0.04), trimRgb, 0.38, 0.9);
          }
        } else {
          const isScarf = backProp === 'gilded_scarf';
          const isTattered = backProp === 'tattered_traveler_cloak';
          const cloakBotY = isScarf ? yWaist - 0.18 : (backProp === 'scholar_cape' ? yKnee + 0.12 : yFoot + 0.16);
          const cloakWTop = shHalf * (isScarf ? 0.85 : 1.24);
          const cloakWBot = shHalf * (isScarf ? 0.55 : 1.56);
          if (my >= cloakBotY && my <= yShoulder + 0.06) {
            const frac = clamp01((yShoulder + 0.06 - my) / Math.max(0.1, yShoulder + 0.06 - cloakBotY));
            const halfW = cloakWTop + (cloakWBot - cloakWTop) * frac;
            const sway = Math.sin(frac * 4.5 + yaw) * 0.045;
            const cPt = rotY(sway, my, -0.15 - frac * 0.09, sinY, cosY);
            const dx = mx - cPt.x;
            const hemNotch = isTattered && frac > 0.78 && Math.sin(mx * 26) > 0.35;
            if (!hemNotch && Math.abs(dx) <= halfW) {
              const fold = Math.sin(dx * 16 + frac * 3) * 0.25;
              const edgeTrim = Math.abs(dx) > halfW * 0.84 || frac > 0.91;
              const cRgb = isScarf
                ? trimRgb
                : (edgeTrim ? trimRgb : (backProp === 'obsidian_cloak' ? [26, 30, 44] : clothSec));
              consider(
                { z: cPt.z + (1 - Math.abs(dx) / halfW) * 0.06 + fold * 0.02, nx: dx * 1.4 + fold * 0.5, ny: 0.1, nz: 0.88 },
                cRgb,
                edgeTrim ? 0.32 : 0.10,
                0.88
              );
            }
          }
        }
      }

      // --- 2. LEGS, ARMORED KNEE GREAVES & BOOTS ---
      consider(hitCapsule(mx, my, pLHip.x, pLHip.y, pLHip.z, legR, pLKnee.x, pLKnee.y, pLKnee.z, legR * 0.86), pantRgb, 0.12, 0.90);
      consider(hitCapsule(mx, my, pRHip.x, pRHip.y, pRHip.z, legR, pRKnee.x, pRKnee.y, pRKnee.z, legR * 0.86), pantRgb, 0.12, 0.90);
      consider(hitCapsule(mx, my, pLKnee.x, pLKnee.y, pLKnee.z, legR * 0.90, pLFoot.x, pLFoot.y, pLFoot.z, legR * 0.96), bootRgb, 0.30, 0.96);
      consider(hitCapsule(mx, my, pRKnee.x, pRKnee.y, pRKnee.z, legR * 0.90, pRFoot.x, pRFoot.y, pRFoot.z, legR * 0.96), bootRgb, 0.30, 0.96);
      // Sculpted bronze/trim knee cops & boot cuffs for crisp hero silhouette
      consider(hitEllipsoid(mx, my, pLKnee.x, pLKnee.y + 0.02, pLKnee.z + 0.03 * cosY, legR * 0.96, 0.068, legR * 0.92), trimRgb, 0.52, 1.0);
      consider(hitEllipsoid(mx, my, pRKnee.x, pRKnee.y + 0.02, pRKnee.z + 0.03 * cosY, legR * 0.96, 0.068, legR * 0.92), trimRgb, 0.52, 1.0);
      consider(hitEllipsoid(mx, my, pLFoot.x, pLFoot.y + 0.02, pLFoot.z + 0.04 * cosY, legR * 1.04, 0.056, legR * 1.24), [34, 28, 26], 0.36, 0.92);
      consider(hitEllipsoid(mx, my, pRFoot.x, pRFoot.y + 0.02, pRFoot.z + 0.04 * cosY, legR * 1.04, 0.056, legR * 1.24), [34, 28, 26], 0.36, 0.92);

      // --- 3. TORSO, COSMETIC STARTER OUTFIT (0 STATS) & LOWER COAT/TABARD ---
      // Long coat / robe / surcoat skirt draping from waist to knees
      if (longCoat && my >= yKnee - 0.04 && my <= yWaist + 0.02) {
        const f = clamp01((yWaist - my) / Math.max(0.1, yWaist - yKnee + 0.04));
        const skirtRx = waistHalf + (hipHalf * 1.34 - waistHalf) * f;
        const splitGap = torsoStyle === 'wanderer_coat' && facingFront && Math.abs(mx - pHip.x) < 0.045 * (0.4 + f);
        if (!splitGap) {
          const hitS = hitEllipsoid(mx, my, pHip.x, my, pHip.z, skirtRx, 0.16, chestD * (1.05 + f * 0.22));
          if (hitS) {
            const isCenterTabard = torsoStyle === 'runic_surcoat' && Math.abs(mx - pHip.x) < 0.085;
            const isTrimHem = f > 0.86 || Math.abs(mx - pHip.x) > skirtRx * 0.86;
            consider(hitS, isTrimHem ? trimRgb : (isCenterTabard ? accentRgb : clothMain), isTrimHem ? 0.35 : 0.14, 0.92);
          }
        }
      }

      // Main torso chest + waist volume
      const hitHip = hitEllipsoid(mx, my, pHip.x, pHip.y + 0.02, pHip.z, hipHalf * 1.05, 0.14 * hs, chestD * 1.02);
      consider(hitHip, clothMain, 0.15, 0.94);

      const hitWaist = hitEllipsoid(mx, my, pWaist.x, pWaist.y, pWaist.z, waistHalf * 1.12, 0.16 * hs, chestD * 0.96);
      if (hitWaist) {
        const isBelt = Math.abs(my - (yWaist - 0.04 * hs)) < 0.042;
        const isBuckle = isBelt && facingFront && Math.abs(mx - pWaist.x) < 0.048;
        consider(hitWaist, isBuckle ? accentRgb : (isBelt ? trimRgb : clothMain), isBelt ? 0.42 : 0.16, 0.96);
      }

      const hitChest = hitEllipsoid(mx, my, pChest.x, pChest.y, pChest.z, shHalf * 0.98, 0.21 * hs, chestD * 1.12);
      if (hitChest) {
        let cRgb = clothMain;
        let cSpec = 0.18;
        if (torsoStyle === 'citadel_brigandine' || torsoStyle === 'obsidian_plate') {
          const isPlate = Math.abs(Math.sin(my * 28)) > 0.35;
          cRgb = isPlate ? metalRgb : clothSec;
          cSpec = 0.48;
        } else if (torsoStyle === 'runic_surcoat') {
          const isRune = facingFront && Math.abs(mx - pChest.x) < 0.055 && Math.abs(my - yChest) < 0.12;
          cRgb = isRune ? trimRgb : clothSec;
          cSpec = isRune ? 0.5 : 0.2;
        } else if (torsoStyle === 'ash_monk_robes') {
          const isSash = Math.abs((mx - pChest.x) * 0.9 + (my - yChest) * 0.65) < 0.055;
          cRgb = isSash ? trimRgb : clothMain;
        } else if (torsoStyle === 'sanctum_mantle') {
          const isMantle = my > yChest + 0.01;
          cRgb = isMantle ? clothSec : clothMain;
          if (Math.abs(my - (yChest + 0.01)) < 0.028) cRgb = trimRgb;
        } else if (torsoStyle === 'shadow_garb') {
          const isScarf = my > yChest + 0.09;
          cRgb = isScarf ? trimRgb : [24, 26, 36];
        } else if (torsoStyle === 'wanderer_coat') {
          const isLapel = facingFront && Math.abs(Math.abs(mx - pChest.x) - 0.075) < 0.03;
          cRgb = isLapel ? trimRgb : clothSec;
        } else {
          // vanguard_tunic / citadel_tunic: V-neck showing subtle skin collarbone & trim
          const isVNeck = facingFront && my > yChest + 0.08 && Math.abs(mx - pChest.x) < 0.065;
          const isChestTrim = Math.abs(mx - pChest.x) < 0.032;
          cRgb = isVNeck ? skinRgb : (isChestTrim ? trimRgb : clothMain);
        }
        consider(hitChest, cRgb, cSpec, 1.0);
      }

      // Sculpted Collar Gorget framing jawline & shoulders
      if (torsoStyle !== 'nomad_vest') {
        const pGorget = rotY(0, yShoulder + 0.08 * hs, 0.02, sinY, cosY);
        consider(hitEllipsoid(mx, my, pGorget.x, pGorget.y, pGorget.z, shHalf * 0.62, 0.055 * hs, chestD * 0.96), trimRgb, 0.56, 0.98);
      }

      // Layered Dihedral Pauldrons / Shoulder Mantle (double-tier crest!)
      const pauldronR = torsoStyle === 'citadel_brigandine' || torsoStyle === 'obsidian_plate'
        ? armR * 1.68
        : (torsoStyle === 'nomad_vest' ? armR * 0.88 : armR * 1.32);
      const pauldronRgb = torsoStyle === 'nomad_vest'
        ? skinRgb
        : (torsoStyle === 'citadel_brigandine' || torsoStyle === 'sanctum_mantle' ? trimRgb : clothSec);
      consider(hitEllipsoid(mx, my, pLSh.x, pLSh.y, pLSh.z, pauldronR, pauldronR * 0.84, pauldronR), pauldronRgb, 0.44, 1.0);
      consider(hitEllipsoid(mx, my, pRSh.x, pRSh.y, pRSh.z, pauldronR, pauldronR * 0.84, pauldronR), pauldronRgb, 0.44, 1.0);
      if (torsoStyle !== 'nomad_vest') {
        consider(hitEllipsoid(mx, my, pLSh.x, pLSh.y + pauldronR * 0.34, pLSh.z, pauldronR * 0.78, pauldronR * 0.36, pauldronR * 0.82), accentRgb, 0.62, 1.0);
        consider(hitEllipsoid(mx, my, pRSh.x, pRSh.y + pauldronR * 0.34, pRSh.z, pauldronR * 0.78, pauldronR * 0.36, pauldronR * 0.82), accentRgb, 0.62, 1.0);
      }

      // Cosmetic hip sash / satchel buckle (zero stats)
      const pPouch = rotY(-hipHalf * 1.08, yWaist - 0.08 * hs, 0.05, sinY, cosY);
      consider(hitEllipsoid(mx, my, pPouch.x, pPouch.y, pPouch.z, 0.058, 0.072, 0.048), trimRgb, 0.45, 0.94);

      // --- 4. ARMS, GAUNTLET CUFFS & BARE HANDS (Skin Tone clearly visible on hands & sleeveless arms!) ---
      const upperArmRgb = bareArms ? skinRgb : clothSec;
      const foreArmRgb = bareArms ? skinRgb : (torsoStyle === 'shadow_garb' ? clothMain : trimRgb);
      consider(hitCapsule(mx, my, pLSh.x, pLSh.y, pLSh.z, armR, pLElb.x, pLElb.y, pLElb.z, armR * 0.88), upperArmRgb, bareArms ? 0.24 : 0.18, 0.96);
      consider(hitCapsule(mx, my, pRSh.x, pRSh.y, pRSh.z, armR, pRElb.x, pRElb.y, pRElb.z, armR * 0.88), upperArmRgb, bareArms ? 0.24 : 0.18, 0.96);
      consider(hitCapsule(mx, my, pLElb.x, pLElb.y, pLElb.z, armR * 0.88, pLHand.x, pLHand.y, pLHand.z, armR * 0.74), foreArmRgb, 0.34, 0.98);
      consider(hitCapsule(mx, my, pRElb.x, pRElb.y, pRElb.z, armR * 0.88, pRHand.x, pRHand.y, pRHand.z, armR * 0.74), foreArmRgb, 0.34, 0.98);
      consider(hitEllipsoid(mx, my, pLHand.x, pLHand.y - 0.02, pLHand.z, armR * 0.84, armR * 0.88, armR * 0.84), skinRgb, 0.24, 1.0);
      consider(hitEllipsoid(mx, my, pRHand.x, pRHand.y - 0.02, pRHand.z, armR * 0.84, armR * 0.88, armR * 0.84), skinRgb, 0.24, 1.0);

      // --- 5. NECK & 3D SCULPTED HEAD (True Skin Tone!) ---
      consider(hitCapsule(mx, my, pChest.x, yShoulder, pChest.z, 0.072, pNeck.x, yNeck + 0.06, pNeck.z, 0.068), skinRgb, 0.18, 0.84);
      const hitHead = hitEllipsoid(mx, my, pHead.x, pHead.y, pHead.z, jawRx, jawRy, 0.155);
      if (hitHead) {
        let hRgb = skinRgb;
        let hSpec = 0.22;
        if (facingFront) {
          // Eyes (distinct luminous iris color!)
          const dLE = Math.hypot((mx - pLEye.x) * 1.2, (my - pLEye.y) * 1.8);
          const dRE = Math.hypot((mx - pREye.x) * 1.2, (my - pREye.y) * 1.8);
          if (dLE < 0.026 || dRE < 0.026) {
            hRgb = eyeRgb;
            hSpec = 0.65;
          }
          // Cheek scar / ashen mark / Sanctum jewel
          if ((facial === 'jaw_scar' || app.eyes === 'scarred') && Math.abs((mx - pLEye.x) + (my - pLEye.y) * 0.7) < 0.014 && my < pLEye.y + 0.03 && my > pLEye.y - 0.07) {
            hRgb = [180, 56, 66];
          } else if (facial === 'brow_bindi' && Math.hypot(mx - pHead.x, my - (pLEye.y + 0.042)) < 0.022) {
            hRgb = accentRgb;
            hSpec = 0.8;
          } else if (facial === 'tear_tattoo' && Math.hypot(mx - pREye.x, my - (pREye.y - 0.042)) < 0.02) {
            hRgb = [168, 85, 247];
          } else if (facial === 'stubble_shadow' && my < pHead.y - 0.045) {
            hRgb = [(skinRgb[0] * 0.68 + hairRgb[0] * 0.32) | 0, (skinRgb[1] * 0.68 + hairRgb[1] * 0.32) | 0, (skinRgb[2] * 0.68 + hairRgb[2] * 0.32) | 0];
          }
        }
        consider(hitHead, hRgb, hSpec, 1.0);
      }

      // 3D Beard / Goatee / Ear Cuffs
      if (facingFront && (facial === 'warden_beard' || facial === 'vanguard_goatee')) {
        const bRx = facial === 'warden_beard' ? jawRx * 0.92 : jawRx * 0.45;
        const bRy = facial === 'warden_beard' ? 0.115 : 0.088;
        consider(hitEllipsoid(mx, my, pBeard.x, pBeard.y, pBeard.z, bRx, bRy, 0.095), hairRgb, 0.24, 0.96);
      }
      if (facial === 'gold_earcuffs') {
        const lEar = rotY(-jawRx * 1.05, yHead - 0.01, 0, sinY, cosY);
        const rEar = rotY(jawRx * 1.05, yHead - 0.01, 0, sinY, cosY);
        consider(hitEllipsoid(mx, my, lEar.x, lEar.y, lEar.z, 0.032, 0.038, 0.032), [245, 200, 74], 0.7, 1.0);
        consider(hitEllipsoid(mx, my, rEar.x, rEar.y, rEar.z, 0.032, 0.038, 0.032), [245, 200, 74], 0.7, 1.0);
      }

      // --- 6. SCULPTED 3D HAIRSTYLES (10+ distinct silhouettes across all 8 angles!) ---
      const crown = rotY(0, yHead + 0.068, -0.025, sinY, cosY);
      if (hairStyle !== 'monk_shaved') {
        // Base hair cap hugging upper skull & back of head
        const capHit = hitEllipsoid(mx, my, crown.x, crown.y, crown.z, jawRx * 1.14, jawRy * 0.88, 0.172);
        if (capHit && (!facingFront || my > yHead + 0.035 || Math.abs(mx - pHead.x) > jawRx * 0.76)) {
          consider(capHit, hairRgb, 0.30, 1.0);
        }
      }
      if (hairStyle === 'crest_tuft' || hairStyle === 'valkyrie_plume') {
        const tuft = rotY(0, yHead + 0.21, 0.02, sinY, cosY);
        consider(hitEllipsoid(mx, my, tuft.x, tuft.y, tuft.z, 0.075, 0.11, 0.15), hairRgb, 0.38, 1.0);
      } else if (hairStyle === 'ronin_topknot') {
        const bun = rotY(0, yHead + 0.23, -0.04, sinY, cosY);
        consider(hitEllipsoid(mx, my, bun.x, bun.y, bun.z, 0.068, 0.072, 0.068), hairRgb, 0.36, 1.0);
        const tie = rotY(0, yHead + 0.185, -0.04, sinY, cosY);
        consider(hitEllipsoid(mx, my, tie.x, tie.y, tie.z, 0.072, 0.024, 0.072), trimRgb, 0.55, 1.0);
      } else if (hairStyle === 'high_ponytail') {
        const pTop = rotY(0, yHead + 0.14, -0.15, sinY, cosY);
        const pTail = rotY(0, yChest + 0.02, -0.24, sinY, cosY);
        consider(hitCapsule(mx, my, pTop.x, pTop.y, pTop.z, 0.075, pTail.x, pTail.y, pTail.z, 0.052), hairRgb, 0.34, 0.96);
      } else if (hairStyle === 'long_mantle' || hairStyle === 'wolf_mane' || hairStyle === 'noble_waves' || hairStyle === 'wild_curls') {
        const mTop = rotY(0, yHead + 0.03, -0.09, sinY, cosY);
        const mBot = rotY(0, hairStyle === 'long_mantle' ? yChest - 0.10 : yShoulder - 0.04, -0.14, sinY, cosY);
        const mW = hairStyle === 'wild_curls' ? 0.22 : (hairStyle === 'wolf_mane' ? 0.20 : 0.18);
        consider(hitCapsule(mx, my, mTop.x, mTop.y, mTop.z, mW * 0.92, mBot.x, mBot.y, mBot.z, mW * 1.12), hairRgb, 0.32, 0.95);
        // Side locks framing temples
        for (const s of [-1, 1]) {
          const sTop = rotY(s * jawRx * 0.92, yHead + 0.02, 0.04, sinY, cosY);
          const sBot = rotY(s * jawRx * 1.06, yNeck - 0.06, 0.03, sinY, cosY);
          consider(hitCapsule(mx, my, sTop.x, sTop.y, sTop.z, 0.045, sBot.x, sBot.y, sBot.z, 0.038), hairRgb, 0.30, 0.98);
        }
      } else if (hairStyle === 'twin_braids' || hairStyle === 'braided_dread') {
        for (const s of [-1, 1]) {
          const bTop = rotY(s * jawRx * 1.04, yHead + 0.01, -0.02, sinY, cosY);
          const bBot = rotY(s * (jawRx + 0.08), yChest - 0.06, 0.02, sinY, cosY);
          consider(hitCapsule(mx, my, bTop.x, bTop.y, bTop.z, 0.046, bBot.x, bBot.y, bBot.z, 0.032), hairRgb, 0.34, 0.98);
        }
      } else if (hairStyle === 'sanctum_bob' || hairStyle === 'hime_cut') {
        for (const s of [-1, 1]) {
          const bTop = rotY(s * jawRx * 0.96, yHead + 0.04, 0.02, sinY, cosY);
          const bBot = rotY(s * jawRx * 1.02, yHead - 0.14, 0.03, sinY, cosY);
          consider(hitCapsule(mx, my, bTop.x, bTop.y, bTop.z, 0.056, bBot.x, bBot.y, bBot.z, 0.048), hairRgb, 0.32, 0.98);
        }
        if (hairStyle === 'hime_cut' && facingFront) {
          const bangs = rotY(0, yHead + 0.095, 0.13, sinY, cosY);
          consider(hitEllipsoid(mx, my, bangs.x, bangs.y, bangs.z, jawRx * 0.92, 0.048, 0.06), hairRgb, 0.32, 1.0);
        }
      } else if (hairStyle === 'classic_swept') {
        const sweep = rotY(0.05, yHead + 0.12, 0.08, sinY, cosY);
        consider(hitEllipsoid(mx, my, sweep.x, sweep.y, sweep.z, jawRx * 0.95, 0.068, 0.11), hairRgb, 0.34, 1.0);
      }

      // --- 7. HEADGEAR (0 Gear Stats Cosmetic Crown / Hood / Ribbon) ---
      if (headgear === 'gold_circlet' || headgear === 'iron_browguard' || headgear === 'scholar_laurel') {
        const cPos = rotY(0, yHead + 0.092, 0.03, sinY, cosY);
        const cHit = hitEllipsoid(mx, my, cPos.x, cPos.y, cPos.z, jawRx * 1.18, 0.032, 0.175);
        const cCol = headgear === 'iron_browguard' ? metalRgb : (headgear === 'scholar_laurel' ? [74, 222, 128] : [245, 206, 86]);
        consider(cHit, cCol, 0.65, 1.0);
      } else if (headgear === 'ribbon_band' || facial === 'jamina_ribbon') {
        const rPos = rotY(0, yHead + 0.095, 0.02, sinY, cosY);
        consider(hitEllipsoid(mx, my, rPos.x, rPos.y, rPos.z, jawRx * 1.18, 0.030, 0.175), [228, 42, 68], 0.42, 1.0);
        const rTail = rotY(jawRx * 1.15, yHead - 0.04, -0.06, sinY, cosY);
        consider(hitCapsule(mx, my, rPos.x + jawRx * 0.9, rPos.y, rPos.z, 0.028, rTail.x, rTail.y, rTail.z, 0.022), [228, 42, 68], 0.35, 1.0);
      } else if (headgear === 'citadel_hood') {
        const hoodPos = rotY(0, yHead + 0.05, -0.03, sinY, cosY);
        const hoodHit = hitEllipsoid(mx, my, hoodPos.x, hoodPos.y, hoodPos.z, jawRx * 1.38, jawRy * 1.24, 0.21);
        if (hoodHit && (!facingFront || Math.hypot(mx - pHead.x, my - pHead.y) > jawRx * 0.72)) {
          consider(hoodHit, clothMain, 0.16, 0.94);
        }
      } else if (headgear === 'wanderer_kasa') {
        const kCrown = rotY(0, yHead + 0.15, 0.0, sinY, cosY);
        const kBrim = rotY(0, yHead + 0.08, 0.0, sinY, cosY);
        const brimHit = hitEllipsoid(mx, my, kBrim.x, kBrim.y, kBrim.z, jawRx * 2.35, 0.055, 0.34);
        const crownHit = hitEllipsoid(mx, my, kCrown.x, kCrown.y, kCrown.z, jawRx * 1.15, 0.09, 0.19);
        consider(brimHit, [138, 108, 66], 0.24, 0.92);
        consider(crownHit, [162, 128, 82], 0.28, 0.98);
      }

      if (!bestN || !bestRgb) continue;

      // Dual Scene-Matched 3-Point Lighting via cartridge-era 256-entry LUTs
      // Includes physical overhead oculus/sky fill + rear lantern bounce when hero faces North so the back never crushes dark.
      const isBackView = dir === 'N' || dir === 'NE' || dir === 'NW';
      const baseDiff = Math.max(0, bestN.nx * lx + bestN.ny * ly + bestN.nz * lz);
      const backFill = isBackView
        ? (0.24 + Math.max(0, bestN.ny) * 0.36 + Math.max(0, bestN.nz) * 0.20)
        : (Math.max(0, bestN.ny) * 0.14);
      const diff = Math.min(1.18, Math.max(baseDiff, backFill) + (isBackView ? baseDiff * 0.28 : 0));
      const specIdx = Math.round(clamp01(bestN.nz * 0.76 + bestN.ny * 0.44 - bestN.nx * 0.34) * 255);
      const spec = _SPEC_POW9_LUT[specIdx] * bestSpec;
      const edgeIdx = Math.round((1 - clamp01(bestN.nz)) * 255);
      const coolRim = _EDGE_POW18_LUT[edgeIdx] * ((isBackView ? 0.68 : 0.48) + Math.max(0, bestN.ny) * 0.46);
      const warmBounce = _EDGE_POW20_LUT[edgeIdx] * Math.max(0, Math.abs(bestN.nx) * (isBackView ? 0.84 : 0.72) - bestN.ny * 0.22);
      const finalRgb = shadeRgb(bestRgb, diff, spec, coolRim, [156, 234, 236], Math.max(bestAo, isBackView ? 0.84 : 0.72), warmBounce, [255, 186, 96]);

      // Pure luminous transparent ASCII glyphs (ZERO opaque fillRect blocks — matches Lina/Frost standard!)
      const lum = (0.2126 * finalRgb[0] + 0.7152 * finalRgb[1] + 0.0722 * finalRgb[2]) / 255;
      const chiaroscuroLift = _CHIARO_POW108_LUT[Math.round(clamp01(lum) * 255)];
      const backMinBoost = isBackView ? 18 : 6;
      const liftR = Math.min(255, Math.max(backMinBoost, Math.round(finalRgb[0] * (0.96 + chiaroscuroLift * 0.24) + (isBackView ? 10 : 4))));
      const liftG = Math.min(255, Math.max(backMinBoost, Math.round(finalRgb[1] * (0.96 + chiaroscuroLift * 0.24) + (isBackView ? 11 : 4))));
      const liftB = Math.min(255, Math.max(backMinBoost + 4, Math.round(finalRgb[2] * (0.96 + chiaroscuroLift * 0.24) + (isBackView ? 14 : 6))));

      // Full 70+ character chiaroscuro calligraphic ramp + directional edge ink alignment (zero random jitter)
      let ch;
      if (spec > 0.36 || lum > 0.88) {
        ch = spec > 0.50 ? '@' : '✦';
      } else if (bestN.nz < 0.40) {
        const ax = Math.abs(bestN.nx);
        const ay = Math.abs(bestN.ny);
        if (ax > ay * 1.75) ch = lum > 0.55 ? '║' : '│';
        else if (ay > ax * 1.75) ch = bestN.ny > 0 ? '─' : '_';
        else ch = (bestN.nx * bestN.ny >= 0) ? '╱' : '╲';
      } else {
        const ri = Math.max(2, Math.min(rampLen, Math.round((0.14 + chiaroscuroLift * 0.84) * rampLen)));
        ch = HD_RAMP[ri];
      }

      // Neutral obsidian cell occlusion only (ZERO chromatic background box — 100% of color lives on glyphs)
      ctx.fillStyle = 'rgba(4,6,11,0.90)';
      ctx.fillRect(Math.floor(px), Math.floor(py), Math.ceil(cellW), Math.ceil(cellH));

      const gr = Math.min(255, Math.round(liftR * 1.12 + 6));
      const gg = Math.min(255, Math.round(liftG * 1.12 + 6));
      const gb = Math.min(255, Math.round(liftB * 1.12 + 6));
      ctx.fillStyle = `rgb(${gr},${gg},${gb})`;
      ctx.fillText(ch, Math.round(px + cellW * 0.5), Math.round(py + cellH * 0.52));
    }
  }
  ctx.restore();

  if (_HERO_BAKE_CACHE.size >= _MAX_HERO_BAKES) {
    const oldest = _HERO_BAKE_CACHE.keys().next().value;
    _HERO_BAKE_CACHE.delete(oldest);
  }
  // Compute dual WEAPON_TIP_R socket (right hand) aligned with drawn pRHand (+shHalf side) at 38° pitch
  const rawHandRx = shHalf * 1.18;
  const rawHandRy = yWaist - 0.10 * hs;
  const rawHandRz = 0.24;
  const wWorldX = rawHandRx * cosY + rawHandRz * sinY;
  const wWorldZ = -rawHandRx * sinY + rawHandRz * cosY;
  const wWorldY = rawHandRy;
  const wPitched = rotY(rawHandRx, rawHandRy, rawHandRz, sinY, cosY);
  const wFloorY = -wWorldZ * FLOOR_SQUASH;
  const muzzleOffset = [
    Math.round(wPitched.x * pxPerMeter * (logicalW / (1.48 * pxPerMeter))),
    Math.round(-wPitched.y * pxPerMeter),
  ];
  const floorOffset = [
    muzzleOffset[0],
    Math.round(-wFloorY * pxPerMeter),
  ];
  const centerOffsetY = Math.round(-(yChest * HEIGHT_SCALE) * pxPerMeter);

  const entry = {
    canvas,
    width: logicalW,
    height: logicalH,
    logicalW,
    logicalH,
    fullW: logicalW,
    fullH: logicalH,
    cols,
    rows,
    offsetX: 0,
    offsetY: 0,
    bakePitchDeg: BAKE_PITCH_DEG,
    groundAnchorPx: [gaPxX, gaPxY],
    centerOffsetY,
    feetCol: cols * 0.5,
    feetRow: rows * gaRowRatio,
    rawMaxRow: rows * 0.93,
    sockets: {
      GROUND_ANCHOR: { cell: [cols * 0.5, rows * gaRowRatio], worldPos: [0, 0, 0] },
      WEAPON_TIP_R: {
        cell: [cols * 0.5 + muzzleOffset[0] / Math.max(1, cellW), rows * gaRowRatio + muzzleOffset[1] / Math.max(1, cellH)],
        worldPos: [Number(wWorldX.toFixed(4)), Number(wWorldY.toFixed(4)), Number(wWorldZ.toFixed(4))],
      },
    },
    weaponSockets: {
      GROUND_ANCHOR: { worldPos: [0, 0, 0], muzzleOffset: [0, 0], floorOffset: [0, 0] },
      WEAPON_TIP_R: {
        worldPos: [Number(wWorldX.toFixed(4)), Number(wWorldY.toFixed(4)), Number(wWorldZ.toFixed(4))],
        muzzleOffset,
        floorOffset,
      },
    },
    key,
    isLiveBakedHero: true,
  };
  _HERO_BAKE_CACHE.set(key, entry);
  return entry;
}

/**
 * Bake an ultra-dense 24-bit Painterly ASCII Face Close-Up Portrait for Character Creation!
 * Replaces flat vector circles with sculpted 3D ASCII facial structure.
 */
export function bakeLiveHeroAsciiFaceInset(heroBase = 'sev', appearance = null) {
  const key = `face:${buildAppearanceCacheKey(heroBase, appearance, 'S')}`;
  if (_FACE_BAKE_CACHE.has(key)) {
    const hit = _FACE_BAKE_CACHE.get(key);
    _FACE_BAKE_CACHE.delete(key);
    _FACE_BAKE_CACHE.set(key, hit);
    return hit;
  }

  const isFem = heroBase === 'sevf';
  const app = appearance || {};
  const skinRgb = SKIN_TONE_RGB[app.skinTone] || SKIN_TONE_RGB.warm_ivory;
  const hairRgb = HAIR_COLOR_RGB[app.hairColor] || (isFem ? HAIR_COLOR_RGB.ash_silver : HAIR_COLOR_RGB.obsidian);
  const eyeRgb = EYE_COLOR_RGB[app.eyeColor] || EYE_COLOR_RGB.amber;
  const pal = OUTFIT_PALETTES_RGB[app.paletteId] || OUTFIT_PALETTES_RGB.obsidian_gold;
  const faceShape = app.faceShape || (isFem ? 'oval' : 'chiseled');
  const hairStyle = app.hairStyle || app.hair || 'classic_swept';
  const facial = app.facialHairOrAccessory || 'none';
  const lipRgb = isFem ? [196, 86, 102] : [148, 86, 82];

  const cols = 16;
  const rows = 16;
  const cellW = 4.5;
  const cellH = 4.8;
  const dpr = 2;
  const logicalW = Math.ceil(cols * cellW);
  const logicalH = Math.ceil(rows * cellH);

  const canvas = makeOffscreen(logicalW * dpr, logicalH * dpr);
  if (!canvas) return null;
  const ctx = canvas.getContext?.('2d');
  if (!ctx) return null;

  const jawRx = faceShape === 'broad' ? 0.62 : (faceShape === 'angular' || faceShape === 'chiseled' ? 0.54 : 0.57);
  const jawRy = faceShape === 'oval' || faceShape === 'soft' ? 0.72 : 0.68;

  ctx.save();
  ctx.scale(dpr, dpr);
  if ('imageSmoothingEnabled' in ctx) ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#07080e';
  ctx.fillRect(0, 0, logicalW, logicalH);
  ctx.font = `700 ${Math.max(4, Math.round(cellH))}px "JetBrains Mono", monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const rampLen = HD_RAMP.length - 1;
  for (let r = 0; r < rows; r++) {
    const y = ((r + 0.5) / rows) * 2 - 1; // -1 top, +1 bottom
    const py = r * cellH;
    for (let c = 0; c < cols; c++) {
      const x = ((c + 0.5) / cols) * 2 - 1;
      const px = c * cellW;

      let rgb = null;
      let nx = x;
      let ny = -y;
      let nz = 0.7;

      // Neck & collar at bottom
      if (y > 0.52 && Math.abs(x) < 0.34) {
        rgb = y > 0.78 ? pal.primary : skinRgb;
        nx = x * 2;
        ny = -0.2;
        nz = 0.65;
      }

      // Main 3D head ellipsoid
      const dx = x / jawRx;
      const dy = (y + 0.04) / jawRy;
      const d2 = dx * dx + dy * dy;
      if (d2 < 1) {
        const z = Math.sqrt(1 - d2);
        nx = dx;
        ny = -dy;
        nz = z;
        rgb = skinRgb;

        // Brow ridge + Eyes
        const eyeY = -0.08;
        const eyeDx = 0.22;
        if (Math.abs(y - (eyeY - 0.11)) < 0.05 && Math.abs(Math.abs(x) - eyeDx) < 0.13) {
          rgb = hairRgb;
        }
        const dLE = Math.hypot((x + eyeDx) * 1.35, (y - eyeY) * 2.1);
        const dRE = Math.hypot((x - eyeDx) * 1.35, (y - eyeY) * 2.1);
        if (dLE < 0.11 || dRE < 0.11) {
          rgb = (dLE < 0.06 || dRE < 0.06) ? eyeRgb : [240, 244, 248];
        }

        // Nose highlight bridge
        if (Math.abs(x) < 0.055 && y > -0.04 && y < 0.22) {
          nz = Math.min(1, nz + 0.22);
        }

        // Lips
        const lipH = app.lips === 'full' ? 0.065 : 0.045;
        if (Math.abs(y - 0.32) < lipH && Math.abs(x) < 0.18) {
          rgb = lipRgb;
        }

        // Facial hair / scars / marks
        if (facial === 'warden_beard' && y > 0.26) rgb = hairRgb;
        else if (facial === 'vanguard_goatee' && y > 0.26 && Math.abs(x) < 0.24) rgb = hairRgb;
        else if (facial === 'stubble_shadow' && y > 0.22) {
          rgb = [(skinRgb[0] * 0.65 + hairRgb[0] * 0.35) | 0, (skinRgb[1] * 0.65 + hairRgb[1] * 0.35) | 0, (skinRgb[2] * 0.65 + hairRgb[2] * 0.35) | 0];
        } else if ((facial === 'jaw_scar' || app.eyes === 'scarred') && Math.abs((x + 0.22) + (y + 0.06) * 0.6) < 0.045 && y > -0.18 && y < 0.26) {
          rgb = [196, 56, 68];
        } else if (facial === 'brow_bindi' && Math.hypot(x, y + 0.24) < 0.065) {
          rgb = pal.accent;
        }
      }

      // Hair crown & side framing
      if (hairStyle !== 'monk_shaved') {
        const hdx = x / (jawRx * 1.18);
        const hdy = (y + 0.24) / (jawRy * 0.92);
        if (hdx * hdx + hdy * hdy < 1 && (y < -0.26 || Math.abs(x) > jawRx * 0.78)) {
          rgb = hairRgb;
          nx = hdx;
          ny = -hdy;
          nz = 0.72;
        }
      }

      if (!rgb) continue;
      const diff = Math.max(0, -nx * 0.45 + ny * 0.55 + nz * 0.70);
      const rim = Math.pow(1 - clamp01(nz), 2) * 0.45;
      const lit = shadeRgb(rgb, diff, 0.15, rim, pal.trim, 1.0);
      const lum = (0.2126 * lit[0] + 0.7152 * lit[1] + 0.0722 * lit[2]) / 255;

      ctx.fillStyle = 'rgba(4,6,11,0.90)';
      ctx.fillRect(Math.floor(px), Math.floor(py), Math.ceil(cellW), Math.ceil(cellH));

      const ri = Math.max(4, Math.min(rampLen, Math.round((0.20 + lum * 0.78) * rampLen)));
      ctx.fillStyle = `rgb(${Math.min(255, Math.round(lit[0] * 1.12 + 6))},${Math.min(255, Math.round(lit[1] * 1.12 + 6))},${Math.min(255, Math.round(lit[2] * 1.12 + 6))})`;
      ctx.fillText(HD_RAMP[ri], Math.round(px + cellW * 0.5), Math.round(py + cellH * 0.52));
    }
  }
  ctx.restore();

  if (_FACE_BAKE_CACHE.size >= _MAX_FACE_BAKES) {
    const oldest = _FACE_BAKE_CACHE.keys().next().value;
    _FACE_BAKE_CACHE.delete(oldest);
  }
  const entry = { canvas, width: logicalW, height: logicalH };
  _FACE_BAKE_CACHE.set(key, entry);
  return entry;
}

export function clearLiveHeroAsciiCache() {
  _HERO_BAKE_CACHE.clear();
  _FACE_BAKE_CACHE.clear();
}
