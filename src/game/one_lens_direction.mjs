/**
 * KIZUNA — "One-Lens" Unified Art Direction & Optical Pipeline Tokens
 *
 * Pure deterministic ESM (zero DOM, zero Canvas, 100% node:test verifiable).
 * Ensures arena floor, biome lighting, 2.5D shadows, telegraphs, ASCII sprites,
 * projectiles, item icons, and gothic-tactical HUD chrome read as one single
 * cohesive game created through one camera lens.
 */

export const ONE_LENS_VALUE_LADDER = Object.freeze({
  floor: Object.freeze({ minValuePct: 8, maxValuePct: 22, maxSatPct: 25 }),
  telegraph: Object.freeze({ minValuePct: 40, maxValuePct: 65, windupFillAlpha: 0.14, activeFillAlpha: 0.30 }),
  entities: Object.freeze({ minValuePct: 35, maxValuePct: 85, shadowRgba: 'rgba(4, 4, 8, 0.56)' }),
  projectiles: Object.freeze({ minValuePct: 80, maxValuePct: 100, inkRimHex: '#09090b' }),
  uiChrome: Object.freeze({ obsidian: '#0b0b0f', surface: '#121218', bronze: '#523e1e', gold: '#d4a938' }),
});

/**
 * Shared material ramp linking boss palettes, reworked weapons, and all 233 item icons.
 */
export const MASTER_MATERIAL_SWATCHES = Object.freeze({
  wootz_steel: Object.freeze({ base: '#64748b', highlight: '#e2e8f0', shadow: '#1e293b', rim: '#09090b' }),
  tarnished_gold: Object.freeze({ base: '#c9a227', highlight: '#fde68a', shadow: '#523e1e', rim: '#1c1204' }),
  shakudo_patina: Object.freeze({ base: '#312e81', highlight: '#818cf8', shadow: '#131126', rim: '#09090b' }),
  obsidian: Object.freeze({ base: '#27272a', highlight: '#71717a', shadow: '#09090b', rim: '#030306' }),
  frost_crystal: Object.freeze({ base: '#0ea5e9', highlight: '#e0f2fe', shadow: '#0c4a6e', rim: '#082f49' }),
  spirit_jade: Object.freeze({ base: '#10b981', highlight: '#a7f3d0', shadow: '#064e3b', rim: '#022c22' }),
  void_onyx: Object.freeze({ base: '#7e22ce', highlight: '#e9d5ff', shadow: '#3b0764', rim: '#0f031a' }),
  bone_ivory: Object.freeze({ base: '#d6d3d1', highlight: '#fafaf9', shadow: '#57534e', rim: '#1c1917' }),
  ash_ember: Object.freeze({ base: '#ea580c', highlight: '#fed7aa', shadow: '#7c2d12', rim: '#2a0b04' }),
});

/**
 * Subtle floor-only atmospheric washes so every biome feels color-graded
 * through one optical lens without washing out projectiles or the gold hurtbox.
 */
export const BIOME_LENS_GRADES = Object.freeze({
  rime: Object.freeze({ id: 'rime', washRgba: 'rgba(14, 116, 144, 0.08)', edgeTint: 'rgba(56, 189, 248, 0.14)', label: 'Rime Slate Grade' }),
  sunken: Object.freeze({ id: 'sunken', washRgba: 'rgba(30, 58, 138, 0.10)', edgeTint: 'rgba(99, 102, 241, 0.12)', label: 'Abyssal Indigo Grade' }),
  ash: Object.freeze({ id: 'ash', washRgba: 'rgba(124, 45, 18, 0.09)', edgeTint: 'rgba(249, 115, 22, 0.12)', label: 'Ash-Kiln Umber Grade' }),
  amber: Object.freeze({ id: 'amber', washRgba: 'rgba(113, 63, 18, 0.08)', edgeTint: 'rgba(234, 179, 8, 0.12)', label: 'Amber Gallery Grade' }),
  obsidian: Object.freeze({ id: 'obsidian', washRgba: 'rgba(24, 24, 27, 0.12)', edgeTint: 'rgba(168, 85, 247, 0.10)', label: 'Obsidian Vault Grade' }),
  storm: Object.freeze({ id: 'storm', washRgba: 'rgba(15, 23, 42, 0.11)', edgeTint: 'rgba(56, 189, 248, 0.15)', label: 'Stormpeak Steel Grade' }),
  orchard: Object.freeze({ id: 'orchard', washRgba: 'rgba(120, 53, 15, 0.07)', edgeTint: 'rgba(250, 204, 21, 0.12)', label: 'Gilded Orchard Grade' }),
  default: Object.freeze({ id: 'default', washRgba: 'rgba(15, 23, 42, 0.07)', edgeTint: 'rgba(212, 169, 56, 0.09)', label: 'Citadel Obsidian Grade' }),
});

/**
 * Deterministic biome grade lookup (accepts biome object or string).
 */
export function resolveOneLensBiomeGrade(biome) {
  const key = `${biome?.id || ''} ${biome?.name || ''} ${typeof biome === 'string' ? biome : ''}`.toLowerCase();
  if (/rime|frost|ice|glacier|tundra/.test(key)) return BIOME_LENS_GRADES.rime;
  if (/sunken|abyss|ocean|deep|cloister|water/.test(key)) return BIOME_LENS_GRADES.sunken;
  if (/ash|fire|ember|magma|volcan|kiln|furnace/.test(key)) return BIOME_LENS_GRADES.ash;
  if (/amber|honey|desert|dune|temple/.test(key)) return BIOME_LENS_GRADES.amber;
  if (/storm|peak|sky|wind|thunder/.test(key)) return BIOME_LENS_GRADES.storm;
  if (/orchard|banana|gilded|royal|gold/.test(key)) return BIOME_LENS_GRADES.orchard;
  if (/obsidian|void|ossuary|tristram|crypt|vault|shadow/.test(key)) return BIOME_LENS_GRADES.obsidian;
  return BIOME_LENS_GRADES.default;
}

/**
 * Canonical 2.5D elliptical ground-shadow geometry for heroes, bosses,
 * airborne props, and flying projectiles.
 */
export function computeUnifiedShadowEllipse(x, y, baseRadius = 14, elevationPx = 0) {
  const r = Math.max(4, Number(baseRadius) || 14);
  const elev = Math.max(0, Math.min(96, Number(elevationPx) || 0));
  const shrink = 1 - (elev / 180);
  return {
    cx: Number(x) || 0,
    cy: (Number(y) || 0) + Math.max(6, Math.min(20, r * 0.65 + elev * 0.16)),
    rx: Math.max(4, r * 0.88 * shrink),
    ry: Math.max(2.5, r * 0.36 * shrink),
    alpha: Math.max(0.18, Math.min(0.56, 0.48 * shrink)),
  };
}

/**
 * Unified procedural hero motion cue bridging the 3 baked poses
 * (idle, windup, active) into crisp stride bob, dash stretch, and hit flash.
 */
export function computeHeroMotionCue(player, tick = 0) {
  const speed = Math.hypot(Number(player?.vx) || 0, Number(player?.vy) || 0);
  const isMoving = speed > 0.35;
  const isDashing = Boolean(player?.dashActive || (Number(player?.dashFrames) > 0));
  const hitFlash = Number(player?.hitFlashFrames) > 0 || Number(player?.hurtFlashFrames) > 0;
  const bobY = isDashing ? -2.5 : (isMoving ? -Math.abs(Math.sin(tick * 0.24)) * 3.2 : Math.sin(tick * 0.06) * 0.9);
  const shadowScale = isDashing ? 0.82 : (isMoving ? 0.92 + Math.cos(tick * 0.24) * 0.06 : 1.0);
  return {
    isMoving,
    isDashing,
    hitFlash,
    bobY,
    shadowScale,
    dashRingAlpha: isDashing ? 0.55 : 0,
  };
}
