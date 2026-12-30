/**
 * @module arena_renderer
 * @ownership Layer 3 (Game Runtime) — 15-Layer Hybrid WebGL2 + Canvas2D 38° Arena Composite Renderer.
 * @inputs Target 2D `ctx`, read-only simulation `state`, `director`, `KpackStreamer`, and render options.
 * @outputs Ground-anchored WebGL2 biome background + layered telegraphs, actors, projectiles, ASCII VFX, and HUD overlays.
 * @invariants
 *   - Pure read-only presentation: rendering NEVER mutates deterministic 60 Hz simulation state (`state`).
 *   - Strict Rec.709 luminance, zero 2D blur/filter/readback stalls, and zero hot-loop object spreads (`_dropRelic*Scratch`).
 *   - Telegraphs derive solely from live `deriveTelegraphFromHitbox()` and clear immediately in `RECOVERY`.
 *   - DO NOT import `/forge` or reintroduce `en.scale` double-scaling on canonical Frost-benchmarked bosses.
 */

import {
  D2_CHROME_PALETTE,
  ENGINE_CONSTANTS,
  KIRBY_8_DROP_SKILLS,
  getBiomeForWave,
  getSemanticPalette,
  resolveBossPackFacingDir,
  resolveBossAttackFrameAndMirror,
} from './contracts.mjs';
import {
  paintStaticTerrainFloor,
  drawScrollingBiomeFloor,
  drawSingleSculptedObstacle,
  getTiledBiomeFloorChunk,
  getHdAsciiObstacleStamp,
  submitTerrainObstaclesToLightSolver,
} from './terrain_arena_system.mjs';
import {
  FLOOR_SQUASH,
  HEIGHT_SCALE,
  projectTelegraphTransform,
  resolveCanonicalBossScale,
  resolveCanonicalEntityScale,
  resolveNormalizedMobScale,
  FROST_VISIBLE_BODY_BENCHMARK,
} from '../shared/projection_38deg.mjs';
import {
  LIGHT_TYPES,
  computeSpriteLightingEnvelope,
  createSpriteLightingEnvelope,
} from './lighting_shadow_engine.mjs';
import {
  shadeAnsenjeoFireCell,
  sampleStoneStippleGlyph,
  evaluateRadialLightAtCell,
  sampleWeatherParticleCell,
  shadeWaterReflectionCell,
  computeMaterialBreathModulation,
} from '../shared/ascii_material_shaders.mjs';
import { renderArenaBiome3D } from '../shared/three_world_scenes.mjs';
import {
  drawAsciiMeteorDescentAndImpact,
  drawAsciiElementalProjectile,
  drawAsciiBungeeGumTether,
  drawAsciiBrinebeardHookChain,
} from '../shared/ascii_vfx_renderer.mjs';
import {
  createAsciiLightSolver,
  beginLightFrame,
  submitLightSource,
  sampleCellLight,
  sampleLightGlyphDensity,
} from '../engine/ascii_light_solver.mjs';
import { getEffectiveDropSkillState } from './combat_engine.mjs';
import { drawHdAsciiProjectile, drawSculptedMobAsciiFallback } from './hd_ascii_vfx_engine.mjs';
import {
  PROJECTILE_ASSET_STATE,
  resolveCanonicalAttackFrame,
  resolveCanonicalProjectileCellMetrics,
} from './boss_attack_catalog.mjs';
import { RARITY_COLORS } from './loot_economy.mjs';
import { sharedItemIconAtlas } from './item_art_engine.mjs';
import { computeBossFrameScaleFactor } from './attack_spatial_contract.mjs';
import {
  readProjectileTrailPoints,
  computeTelegraphVisualSemantics,
} from './attack_trajectory_contract.mjs';
import {
  HERO_FOOT_OFFSET_Y,
  BOSS_FOOT_OFFSET_Y,
  MOB_FOOT_OFFSET_Y,
  getPackNeutralToeOffset,
  blitGroundAnchoredSprite,
  computeGroundAnchoredRect,
  renderHeroAvatarRig,
  drawActorRimAndFillLight,
} from './hero_avatar_rig.mjs';
import {
  BOSS_SECONDARY_MOTION_BINDINGS,
  createSecondarySpringState,
  stepSecondarySpring,
  isActingAnimState,
  resolveActingPose,
} from './universal_animation_controller.mjs';
import {
  BIO_ASCII_MARK_MAKING_11,
  selectEcoAsciiGlyph,
  sampleEcoAnimation,
  ECO_PRIORITY_ASSET_SPECS,
} from '../shared/ecosystem_art_and_animation.mjs';

const _ecoAnimScratch = { dx: 0, dy: 0, dz: 0, rotX: 0, rotZ: 0, glow: 1, alpha: 1 };
const _ECO_SPECIES_RENDER_MAP = Object.freeze({
  flora_velvet_moss: Object.freeze({ markClass: 'MOSS', animProfile: 'foliage_sway_fern', hex: '#4f7a61', accentHex: '#6ea381' }),
  flora_cavern_fern: Object.freeze({ markClass: 'LEAVES', animProfile: 'foliage_sway_fern', hex: '#48765c', accentHex: '#74ab89' }),
  flora_moonblossom: Object.freeze({ markClass: 'PETALS', animProfile: 'bioluminescence_breath', hex: '#7ab8c8', accentHex: '#b4e6f2' }),
  flora_amber_resin_lichen: Object.freeze({ markClass: 'LICHENS', animProfile: 'wind_canopy_gust', hex: '#947a4c', accentHex: '#bea06a' }),
  fungi_waxcap_saprophyte: Object.freeze({ markClass: 'FUNGI', animProfile: 'spore_release_drift', hex: '#9e8860', accentHex: '#cbb383' }),
  flora_foundry_crust_lichen: Object.freeze({ markClass: 'LICHENS', animProfile: 'wind_canopy_gust', hex: '#8b6852', accentHex: '#b5886c' }),
  fungi_rust_puffball: Object.freeze({ markClass: 'FUNGI', animProfile: 'spore_release_drift', hex: '#9b6e52', accentHex: '#c68f6d' }),
  flora_banyan_briar_bamboo: Object.freeze({ markClass: 'LEAVES', animProfile: 'foliage_sway_fern', hex: '#46735a', accentHex: '#6ca082' }),
  fungi_spore_lantern: Object.freeze({ markClass: 'FUNGI', animProfile: 'bioluminescence_breath', hex: '#5da693', accentHex: '#8ad4bf' }),
  fungi_astral_mycorrhiza: Object.freeze({ markClass: 'LICHENS', animProfile: 'bioluminescence_breath', hex: '#6c8aa6', accentHex: '#9ac0e0' }),
  fungi_seep_polypore: Object.freeze({ markClass: 'FUNGI', animProfile: 'spore_release_drift', hex: '#7c8791', accentHex: '#aab5c0' }),
  fungi_quartz_cap: Object.freeze({ markClass: 'FUNGI', animProfile: 'spore_release_drift', hex: '#899eb0', accentHex: '#b6ccd9' }),
});
import { renderActiveRadialWavefronts } from './radial_wavefront_grammar.mjs';
import {
  INSTANT_FACING_HALF_RAD,
  TELEGRAPH_SEMANTICS,
  resolveEntityHull,
  computeSimStateHash,
} from './combat_core.mjs';
import { deriveTelegraphFromHitbox, hasActiveTier1LethalLock, resolveTelegraphDangerStyle } from './telegraph_truth.mjs';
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
import { evaluateFireFlicker } from './lighting_shadow_engine.mjs';
import {
  drawIceCageEnclosure,
  drawBlizzardFallingShafts,
  drawStarMeteorDescent,
  drawUkiyoTidalCrest,
} from './material_ascii_vfx.mjs';

const _weatherParticleScratch = { x: 0, y: 0, glyph: '|', colorHex: '#93c5fd', alpha: 0.4, isSplash: false };
const _arenaReflectScratch = { glyph: '~', colorHex: '#38bdf8', alpha: 0.45 };
const _arenaProjLightsScratch = Array.from({ length: 24 }, () => ({
  x: 0, y: 0, z: 0, vx: 1, vy: 0, r: 14, angle: 0,
  owner: '', weaponType: '', dropComboKey: '', dropSkillId: '',
  color: '#ffe4b5', colorHex: '', element: 'magic_fire',
  kind: 'orb', bossId: '', spriteKey: '',
}));
const _arenaProjActiveScratch = [];
const _arenaMobScratch = Array.from({ length: 12 }, () => ({ x: 0, y: 0, z: 0, facing: 0, scale: 0.95, color: '#5e3c48' }));
const _arenaMobActiveScratch = [];
const _arenaSlashScratch = Array.from({ length: 6 }, () => ({ x: 0, y: 0, z: 0, angle: 0, radius: 64, color: '#ffe4b5', alpha: 0.72 }));
const _arenaSlashActiveScratch = [];
const _arenaHubNpcsScratch = [
  { id: 'dacer', x: 0, y: 0, z: 0, facing: 0.4, pose: 'idle', scale: 1.44 },
  { id: 'sahra', x: 0, y: 0, z: 0, facing: -0.4, pose: 'idle', scale: 1.40 },
];
const _arena3dOptsScratch = {
  viewW: 1280, viewH: 760, camX: 0, camY: 0, fx: 0, fy: 0, fw: 1280, fh: 760,
  biomeId: 'obsidian_courtyard', tick: 0, cueZoom: 1, obstacles: null,
  waveDepth: 1, heroX: 0, heroY: 0, heroZ: 0, heroFacing: 0, heroPose: 'idle',
  heroGender: 'm', heroElement: 'physical', heroLightRadiusMult: 1,
  bossX: NaN, bossY: NaN, bossZ: 0, bossFacing: 0, bossPose: 'idle',
  bossName: '', bossId: '', bossElement: 'magic_fire', bossColorHex: '#f87171',
  mobs: null, npcs: null, projectiles: null, slashes: null,
  ambientTintHex: null, isHub: false, shrines: null, render3dEntities: false, render3dBosses: false,
};
const _pillarFireScratch = { glyph: '@', colorHex: '#fff3c4', stage: 0, alpha: 1 };
const _pillarLightScratchOut = { addR: 0, addG: 0, addB: 0, boost: 0 };
const _pillarLightScratchArr = [{ x: 0, y: 0, radius: 185, r: 251, g: 146, b: 60, intensity: 0.85, flicker: false }];
const ARENA_LG_COLS = 80;
const ARENA_LG_ROWS = 48;
const _arenaLightSolver = createAsciiLightSolver(ARENA_LG_COLS, ARENA_LG_ROWS);
const _arenaLightOut = { r: 0, g: 0, b: 0, lum: 0 };
const _HERO_EL_RGB = Object.freeze({
  fire: [255, 118, 36], lightning: [250, 214, 72], frost: [96, 218, 255],
  ice: [96, 218, 255], void: [184, 108, 255], poison: [110, 231, 130],
  holy: [254, 240, 168], physical: [208, 174, 82],
});
const _bossRgbScratch = [251, 113, 133];
const _projRgbScratch = [251, 146, 60];
function _fillHexRgb(hex, dst) {
  if (!hex || hex[0] !== '#' || hex.length < 7) return false;
  dst[0] = parseInt(hex.slice(1, 3), 16) || 0;
  dst[1] = parseInt(hex.slice(3, 5), 16) || 0;
  dst[2] = parseInt(hex.slice(5, 7), 16) || 0;
  return true;
}
let _getActiveVisualModeImpl = () => 'AFTER';
function getActiveVisualMode(id) {
  return _getActiveVisualModeImpl(id);
}
if (typeof globalThis !== 'undefined' && globalThis.__KIZUNA_STANDALONE__ !== true) {
  import('../forge/candidate_compare_ledger.mjs')
    .then((m) => { if (typeof m?.getActiveVisualMode === 'function') _getActiveVisualModeImpl = m.getActiveVisualMode; })
    .catch(() => { /* Standalone/prod build strips src/forge/ — keep AFTER mode */ });
}

const _EFFECT_STAMP_CACHE = new Map();
const _MAX_EFFECT_STAMPS = 32;
const _bossActingScratch = {
  active: false,
  stateId: null,
  offsetX: 0,
  offsetY: 0,
  coilOffsetX: 0,
  coilOffsetY: 0,
  scaleX: 1,
  scaleY: 1,
  rotation: 0,
  handAdvance: 0,
  swingAngleOffset: 0,
  auraAlpha: 0,
  glintAlpha: 0,
  recoveryCueAlpha: 0,
  beatPhase: 'IDLE',
  kpackClip: 'neutral',
  frameIndex: 0,
  liftY: 0,
};
const _dropRelicPkScratch = {};
const _dropRelicPlayerScratch = { x: 0, y: 0 };
const _arenaActorLightEnv = createSpriteLightingEnvelope();
const _arenaHeroHelpersScratch = { lightEnv: null, lightStrength: 0.58, lightAlpha: 0.42, lightBlend: 'screen' };
const _arenaMobLitScratch = { lightEnv: null, lightStrength: 0.62, lightAlpha: 0.44, lightBlend: 'screen', rimColor: '#6b7b94', rimAlpha: 0.42, rimWidth: 1.05 };
const _arenaSceneLights = [];
function _hexToRgbFast(hex, outArr) {
  const s = String(hex || '#ffd28a').replace('#', '');
  const full = s.length === 3 ? (s[0] + s[0] + s[1] + s[1] + s[2] + s[2]) : s.padEnd(6, '8').slice(0, 6);
  const n = parseInt(full, 16);
  outArr[0] = (n >> 16) & 255;
  outArr[1] = (n >> 8) & 255;
  outArr[2] = n & 255;
}
function _ensureArenaLightSlot(idx) {
  while (_arenaSceneLights.length <= idx) {
    _arenaSceneLights.push({
      lightType: LIGHT_TYPES.FIRE,
      falloff: 'inverse_square',
      sourcePosition: { x: 0, y: 0 },
      direction: { x: -0.25, y: 0.55, z: 0.80 },
      heightZ: 34,
      radius: 260,
      sourceRadius: 18,
      rgb: [255, 190, 110],
      intensity: 0,
      flickerProfile: 'steady_directional',
      phaseSeed: 0,
      floorSpill: null,
    });
  }
  return _arenaSceneLights[idx];
}
function _gatherArenaLightSourcesForActor(state, ax, ay) {
  let cnt = 0;
  // 0: Directional biome sky light (subtle cool moonlight or warm solar key)
  const sky = _ensureArenaLightSlot(cnt++);
  sky.lightType = LIGHT_TYPES.MOON;
  sky.falloff = 'parallel';
  sky.intensity = 0.55;
  sky.direction.x = -0.22;
  sky.direction.y = 0.56;
  sky.direction.z = 0.80;
  const biHex = state?.biome?.accentHex || state?.biome?.fogHex || '#8cb8de';
  _hexToRgbFast(biHex, sky.rgb);
  // Up to 4 nearby lit braziers/pillars/obstacles
  const obs = state?.obstacles;
  if (Array.isArray(obs)) {
    let addedObs = 0;
    for (let i = 0; i < obs.length && addedObs < 4; i++) {
      const ob = obs[i];
      if (!ob || (!ob.isBrazier && !ob.isTorch && !ob.lightColor && ob.kind !== 'brazier')) continue;
      const sx = ob.x;
      const sy = ob.y * FLOOR_SQUASH;
      if (Math.hypot(sx - ax, sy - ay) > 420) continue;
      const sl = _ensureArenaLightSlot(cnt++);
      sl.lightType = LIGHT_TYPES.FIRE;
      sl.falloff = 'inverse_square';
      sl.sourcePosition.x = sx;
      sl.sourcePosition.y = sy - 16;
      sl.heightZ = 34;
      sl.radius = 290;
      sl.sourceRadius = 22;
      sl.intensity = 1.25;
      _hexToRgbFast(ob.lightColor || '#ff9e42', sl.rgb);
      sl.phaseSeed = i * 1.7;
      addedObs++;
    }
  }
  // Up to 3 nearby active AoE / explosion zones
  const zones = state?.zones;
  if (Array.isArray(zones)) {
    let addedZ = 0;
    for (let i = 0; i < zones.length && addedZ < 3; i++) {
      const z = zones[i];
      if (!z) continue;
      const sx = z.x;
      const sy = z.y * FLOOR_SQUASH;
      const rad = Math.max(110, (z.radius || 80) * 1.6);
      if (Math.hypot(sx - ax, sy - ay) > rad * 1.45) continue;
      const sl = _ensureArenaLightSlot(cnt++);
      sl.lightType = LIGHT_TYPES.RUNE;
      sl.falloff = 'inverse_square';
      sl.sourcePosition.x = sx;
      sl.sourcePosition.y = sy;
      sl.heightZ = 18;
      sl.radius = rad;
      sl.sourceRadius = Math.max(18, (z.radius || 60) * 0.4);
      const ageT = Math.min(1, (z.lifeFrames || 0) / Math.max(1, z.maxLifeFrames || 40));
      sl.intensity = (1.35 - ageT * 0.55);
      _hexToRgbFast(z.colorHex || '#fb923c', sl.rgb);
      sl.phaseSeed = i * 0.9;
      addedZ++;
    }
  }
  // Up to 4 nearest active glowing projectiles
  const projs = state?.pools?.projectiles;
  if (Array.isArray(projs)) {
    let addedP = 0;
    for (let i = 0; i < projs.length && addedP < 4; i++) {
      const pr = projs[i];
      if (!pr || !pr.active) continue;
      const sx = pr.x;
      const sy = pr.y * FLOOR_SQUASH;
      if (Math.hypot(sx - ax, sy - ay) > 220) continue;
      const sl = _ensureArenaLightSlot(cnt++);
      sl.lightType = LIGHT_TYPES.PROJECTILE;
      sl.falloff = 'inverse_square';
      sl.sourcePosition.x = sx;
      sl.sourcePosition.y = sy;
      sl.heightZ = 24;
      sl.radius = 190;
      sl.sourceRadius = 14;
      sl.intensity = pr.isOhk ? 1.55 : 0.95;
      _hexToRgbFast(pr.colorHex || '#7dd3fc', sl.rgb);
      sl.phaseSeed = i * 0.5;
      addedP++;
    }
  }
  _arenaSceneLights.length = cnt;
  return _arenaSceneLights;
}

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

const _prewarmedPackKeys = new WeakMap();
const _trailScratch = [];
const _hdPackLoadRequested = new WeakSet();

function ensureHdAsciiPackRequested(streamer) {
  if (!streamer || !streamer.rawPacks || _hdPackLoadRequested.has(streamer)) return null;
  if (streamer.rawPacks.has('boss_projectiles_hd_ascii')) {
    return streamer.rawPacks.get('boss_projectiles_hd_ascii');
  }
  if (typeof streamer.loadPack === 'function' && typeof fetch === 'function') {
    _hdPackLoadRequested.add(streamer);
    streamer.loadPack('boss_projectiles_hd_ascii', { skipAutoPrewarm: true }).catch(() => {});
  }
  return null;
}

/**
 * Proactively queues rasterization for all canonical projectile stamps in a boss pack
 * so attacks render their authentic sprite on frame 1 rather than transient loading glyphs.
 */
export function prewarmBossProjectileStamps(streamer, packKey) {
  if (!streamer || !packKey || !streamer.rawPacks) return 0;
  let seen = _prewarmedPackKeys.get(streamer);
  if (!seen) {
    seen = new Set();
    _prewarmedPackKeys.set(streamer, seen);
  }
  if (seen.has(packKey)) return 0;
  const pack = streamer.rawPacks.get(packKey);
  if (!pack || !pack.projectiles) return 0;
  seen.add(packKey);
  let queued = 0;
  for (const [key, entry] of Object.entries(pack.projectiles)) {
    const frames = Array.isArray(entry?.frames) ? entry.frames : (entry?.rle ? [entry.rle] : []);
    if (!frames.length) continue;
    const cw = entry?.cellW || 1.65;
    const ch = entry?.cellH || 2.55;
    const rle = typeof frames[0] === 'string' ? frames[0] : frames[0]?.rle;
    if (!rle) continue;
    fetchProjectileBitmap(streamer, packKey, `prewarm:${packKey}:${key}:0`, rle, pack.palette, cw, ch, [`bproj:${key}`], 1, { allowSync: false });
    queued++;
  }
  return queued;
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

function renderElevatedBeamRibbon(ctx, z) {
  const x0 = z.x || 0;
  const y0 = z.y || 0;
  const x1 = Number.isFinite(z.x2) ? z.x2 : (x0 + Math.cos(z.angle || 0) * (z.length || 520));
  const y1 = Number.isFinite(z.y2) ? z.y2 : (y0 + Math.sin(z.angle || 0) * (z.length || 520));
  const wz0 = Math.max(0, Number(z.wzStart ?? z.wz ?? 28));
  const wz1 = Math.max(0, Number(z.wzEnd ?? wz0));
  const halfW = Math.max(4, (z.radius || 18) * 0.72);
  const sy0 = y0 * FLOOR_SQUASH;
  const sy1 = y1 * FLOOR_SQUASH;
  const progress = Math.min(1, (z.lifeFrames || 0) / Math.max(1, z.maxLifeFrames || 24));
  const fade = Math.max(0.08, 1 - progress * 0.85);
  const col = z.colorHex || '#38bdf8';

  ctx.save();
  ctx.lineCap = 'round';
  // Floor-plane contact shadow corridor at wz = 0
  ctx.strokeStyle = 'rgba(2, 6, 16, 0.36)';
  ctx.lineWidth = halfW * 2.1;
  ctx.globalAlpha = fade * 0.55;
  ctx.beginPath();
  ctx.moveTo(x0, sy0);
  ctx.lineTo(x1, sy1);
  ctx.stroke();

  // Elevated luminous beam outer sheath + incandescent white core (lean flat fills, zero canvas blurs/gradients)
  const ey0 = sy0 - wz0 * HEIGHT_SCALE;
  const ey1 = sy1 - wz1 * HEIGHT_SCALE;
  ctx.globalAlpha = fade * 0.42;
  ctx.strokeStyle = col;
  ctx.lineWidth = halfW * 2.0 * (1 - progress * 0.25);
  ctx.beginPath();
  ctx.moveTo(x0, ey0);
  ctx.lineTo(x1, ey1);
  ctx.stroke();

  ctx.globalAlpha = fade * 0.92;
  ctx.strokeStyle = col;
  ctx.lineWidth = Math.max(3, halfW * 0.95 * (1 - progress * 0.3));
  ctx.beginPath();
  ctx.moveTo(x0, ey0);
  ctx.lineTo(x1, ey1);
  ctx.stroke();

  ctx.globalAlpha = fade;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = Math.max(1.5, halfW * 0.36 * (1 - progress * 0.35));
  ctx.beginPath();
  ctx.moveTo(x0, ey0);
  ctx.lineTo(x1, ey1);
  ctx.stroke();
  ctx.restore();
}

function drawSandboxAttackZones(ctx, state, streamer) {
  const zones = state.zones || [];
  for (let i = 0; i < zones.length; i++) {
    const z = zones[i];
    if (z.kind === 'beam_corridor') {
      renderElevatedBeamRibbon(ctx, z);
      continue;
    }
    const zy = z.y * FLOOR_SQUASH;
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
          ctx.drawImage(bmp.canvas, z.x - bmp.width * 0.5, zy - bmp.height * 0.5, bmp.width, bmp.height);
          ctx.restore();
          continue;
        }
      }
      ctx.strokeStyle = z.colorHex || '#7dd3fc';
      ctx.lineWidth = 2;
      const rr = z.radius * (0.4 + 0.6 * (z.lifeFrames / Math.max(1, z.maxLifeFrames)));
      ctx.beginPath();
      ctx.ellipse(z.x, zy, rr, rr * FLOOR_SQUASH, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      continue;
    }

    // 2. Frost A03 Solid Frost Ring, A04 3-Gap Ice Barrier, A05 Blizzard, A06 5 Ice Spires, A07 Central Crystal
    if (z.kind === 'frost_ring_fx') {
      const t = z.lifeFrames / Math.max(1, z.maxLifeFrames);
      const easeOut = 1 - Math.pow(1 - t, 2.2);
      const rNow = 56 + easeOut * (z.radius - 56);
      const rTrail = Math.max(24, rNow - 24 * (1 - t * 0.35));
      // Outer frost pressure halo
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.35)';
      ctx.lineWidth = Math.max(2, 16 * (1 - t * 0.55));
      ctx.beginPath();
      ctx.ellipse(z.x, zy, rNow, rNow * FLOOR_SQUASH, 0, 0, Math.PI * 2);
      ctx.stroke();
      // Main crystalline frost wave ring
      ctx.strokeStyle = '#7dd3fc';
      ctx.lineWidth = Math.max(2, 8 * (1 - t * 0.45));
      ctx.beginPath();
      ctx.ellipse(z.x, zy, rNow, rNow * FLOOR_SQUASH, 0, 0, Math.PI * 2);
      ctx.stroke();
      // Trailing ice shard rim
      ctx.strokeStyle = 'rgba(224, 242, 254, 0.85)';
      ctx.lineWidth = 2;
      ctx.setLineDash([10, 8]);
      ctx.beginPath();
      ctx.ellipse(z.x, zy, rTrail, rTrail * FLOOR_SQUASH, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      // Crisp ASCII radiating frost burst glyphs
      const shardN = 16;
      ctx.font = '800 13px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#e0f2fe';
      for (let s = 0; s < shardN; s++) {
        const a = (Math.PI * 2 * s) / shardN + t * 0.35;
        const sx = z.x + Math.cos(a) * rNow;
        const sy = zy + Math.sin(a) * rNow * FLOOR_SQUASH;
        ctx.fillText((s & 1) === 0 ? '*' : '◇', sx, sy);
      }
      ctx.restore();
      continue;
    }
    if (z.kind === 'frost_barrier_cage') {
      const cageMode = getActiveVisualMode('vfx_ice_cage');
      if (cageMode === 'BEFORE') {
        ctx.strokeStyle = 'rgba(125, 211, 252, 0.72)';
        ctx.lineWidth = 3;
        ctx.setLineDash([8, 6]);
        for (let g = 0; g < 3; g++) {
          const aStart = z.rotOffset + (Math.PI * 2 * g) / 3 + 0.34;
          const aEnd = z.rotOffset + (Math.PI * 2 * (g + 1)) / 3 - 0.34;
          ctx.beginPath();
          ctx.ellipse(z.x, zy, z.radius, z.radius * FLOOR_SQUASH, 0, aStart, aEnd);
          ctx.stroke();
        }
        ctx.setLineDash([]);
        ctx.restore();
        continue;
      }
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
        ctx.ellipse(z.x, zy, z.radius, z.radius * FLOOR_SQUASH, 0, aStart, aEnd);
        ctx.stroke();

        const steps = 11;
        for (let stp = 0; stp <= steps; stp++) {
          const a = aStart + ((aEnd - aStart) * stp) / steps;
          const px = z.x + Math.cos(a) * z.radius;
          const py = zy + Math.sin(a) * z.radius * FLOOR_SQUASH;
          const stBmp = pillarStamps[(stp + g) % 3];
          if (stBmp) {
            const dh = stBmp.height * riseScale;
            ctx.drawImage(stBmp, px - stBmp.width * 0.5, py - dh + 6, stBmp.width, dh);
          }
        }
      }
      const cageProg = Math.min(1, z.lifeFrames / Math.max(1, z.maxLifeFrames || 60));
      drawIceCageEnclosure(ctx, z.x, zy, z.radius, cageProg, state.tick || z.lifeFrames);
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
        ctx.drawImage(blizStamp.canvas, z.x - z.radius, zy - z.radius * FLOOR_SQUASH, z.radius * 2, z.radius * 2 * FLOOR_SQUASH);
      } else {
        ctx.fillStyle = 'rgba(125, 211, 252, 0.16)';
        ctx.beginPath();
        ctx.ellipse(z.x, zy, z.radius, z.radius * FLOOR_SQUASH, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = '#7dd3fc';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(z.x, zy, z.radius, z.radius * FLOOR_SQUASH, 0, 0, Math.PI * 2);
      ctx.stroke();

      if (getActiveVisualMode('vfx_blizzard') === 'BEFORE') {
        ctx.fillStyle = '#bae6fd';
        ctx.font = '12px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        for (let b = 0; b < 8; b++) {
          const ang = (Math.PI * 2 * b) / 8 + z.lifeFrames * 0.03;
          ctx.fillText('*', z.x + Math.cos(ang) * z.radius * 0.65, zy + Math.sin(ang) * z.radius * FLOOR_SQUASH * 0.65);
        }
        ctx.restore();
        continue;
      }

      // Storm atmosphere tint band (flat fill — zero mainCtx gradients)
      const cloudY = zy - 160;
      const stormScale = Math.max(0.75, (z.radius || 186) / 186);
      ctx.fillStyle = 'rgba(14, 165, 233, 0.08)';
      ctx.fillRect(z.x - z.radius * 0.92, cloudY, z.radius * 1.84, (zy + z.radius * FLOOR_SQUASH * 0.35) - cloudY);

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
        const gy = cloudY + 12 + u * (zy - cloudY + z.radius * FLOOR_SQUASH * 0.28);
        ctx.moveTo(gx, gy);
        ctx.lineTo(gx - 4, gy + 11);
      }
      ctx.stroke();

      // FL-07: Layered angled falling blizzard ice shafts synced to storm cycle
      const blizProg = (z.lifeFrames % Math.max(1, z.maxLifeFrames || 90)) / Math.max(1, z.maxLifeFrames || 90);
      drawBlizzardFallingShafts(ctx, z.x, zy, z.radius || 120, blizProg, state.tick || z.lifeFrames);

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
        const gy = zy + dy * stormScale * FLOOR_SQUASH;
        if (u < 0.96) {
          const fallT = u / 0.96;
          const curWz = (1 - fallT) * 195;
          const curH = curWz * HEIGHT_SCALE;
          const sx = gx + 0.28 * curH;
          const sy = gy - curH;
          if (fallT > 0.55) {
            ctx.strokeStyle = fallT > 0.82 ? '#e0f2fe' : '#0284c7';
            ctx.lineWidth = 1.3;
            ctx.beginPath();
            ctx.ellipse(gx, gy, 8 * fallT, 8 * fallT * FLOOR_SQUASH, 0, 0, Math.PI * 2);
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
      ctx.ellipse(z.x, zy, z.radius, z.radius * FLOOR_SQUASH, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      if (spireBmp) {
        const dw = spireBmp.width * 0.92;
        const dh = spireBmp.height * growFrac;
        ctx.drawImage(spireBmp, z.x - dw * 0.5, zy - dh + 8, dw, dh);
      } else {
        ctx.fillStyle = 'rgba(125, 211, 252, 0.34)';
        ctx.strokeStyle = '#bae6fd';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(z.x, zy - z.radius * 1.15);
        ctx.lineTo(z.x + z.radius * 0.65, zy + z.radius * 0.35 * FLOOR_SQUASH);
        ctx.lineTo(z.x - z.radius * 0.65, zy + z.radius * 0.35 * FLOOR_SQUASH);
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
        const py = zy + Math.sin(a) * z.radius * 0.68 * FLOOR_SQUASH;
        if (s === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      continue;
    }

    // 3. Isoka A06 Bungee Tether Wall — quivering elastic harmonic ASCII strands + pinned cards (or BEFORE straight line)
    if (z.kind === 'isoka_bungee_wall') {
      const zy2 = (z.y2 ?? z.y) * FLOOR_SQUASH;
      if (getActiveVisualMode('vfx_isoka_bungee_gum') === 'BEFORE') {
        ctx.strokeStyle = '#f472b6';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(z.x, zy);
        ctx.lineTo(z.x2, zy2);
        ctx.stroke();
        ctx.restore();
        continue;
      }
      drawAsciiBungeeGumTether(ctx, z.x, zy, z.x2, zy2, state.tick || 0, { amp: 5.5 });
      const bPack = z.packKey ? streamer?.rawPacks?.get(z.packKey) : null;
      const rle = z.spriteKey ? bPack?.projectiles?.[z.spriteKey] : null;
      if (rle) {
        const bmp = fetchFrameNonBlocking(streamer, z.packKey, `zone:${z.spriteKey}`, rle, bPack.palette, 0.9, 1.35);
        if (bmp && bmp.canvas) {
          const cardFit = Math.min(1, 24 / Math.max(1, bmp.height));
          const dw = bmp.width * cardFit;
          const dh = bmp.height * cardFit;
          ctx.drawImage(bmp.canvas, z.x - dw * 0.5, zy - dh * 0.5, dw, dh);
          ctx.drawImage(bmp.canvas, z.x2 - dw * 0.5, zy2 - dh * 0.5, dw, dh);
        }
      }
      ctx.restore();
      continue;
    }

    // 4a. Authored Starweaver Sky-Drop & Ukiyo-e Tidal Crest (FL-07)
    if (z.kind === 'star_meteor' || z.kind === 'starweaver_drop') {
      const pStar = Math.min(1, z.lifeFrames / Math.max(1, z.maxLifeFrames || 48));
      drawStarMeteorDescent(ctx, z.x, zy, z.radius || 58, pStar, state.tick || z.lifeFrames);
      ctx.restore();
      continue;
    }
    if (z.kind === 'tidal_crest' || z.kind === 'ukiyo_wave') {
      const pWave = Math.min(1, z.lifeFrames / Math.max(1, z.maxLifeFrames || 42));
      drawUkiyoTidalCrest(ctx, z.x, zy, z.radius || 72, pWave, state.tick || z.lifeFrames, z.angle || 0);
      ctx.restore();
      continue;
    }

    // 4a. Authored Lina Reverse Meteor / Light Strike Array (Pure Luminous ASCII Diablo II / PoE2 standard)
    if (z.kind === 'lina_light_strike' || z.kind === 'meteor_strike') {
      const warmF = Math.max(12, z.warmupFrames || 28);
      const isWarmup = z.lifeFrames < warmF;
      const r = z.radius || 76;
      const prog = isWarmup ? Math.min(1, z.lifeFrames / warmF) : 1;
      const postT = isWarmup ? 0 : Math.min(1, (z.lifeFrames - warmF) / Math.max(1, (z.maxLifeFrames || 70) - warmF));
      drawAsciiMeteorDescentAndImpact(ctx, z.x, zy, r, prog, !isWarmup, postT, state.tick || 0, {
        element: z.element || 'fire',
        floorSquash: FLOOR_SQUASH,
        startWz: z.startWz || 320,
        driftX: 58,
      });
      ctx.restore();
      continue;
    }

    // 4b. Canonical 3-Beat AoE Detonation / Shockwave / Explosion Burst (guarantees every AoE reads as an explosive impact, never a flat circle!)
    const zCol = z.colorHex || '#f59e0b';
    const zMax = Math.max(1, z.maxLifeFrames || 60);
    const zWarm = Math.max(0, z.warmupFrames || 0);
    const zIsWarmup = z.lifeFrames < zWarm;
    const zProg = zIsWarmup
      ? Math.min(1, z.lifeFrames / Math.max(1, zWarm))
      : Math.min(1, (z.lifeFrames - zWarm) / Math.max(1, zMax - zWarm));
    const zRad = Math.max(18, z.radius || 56);
    const isHazardTick = !z.hitOnce && zMax >= 120;
    const burstScale = zIsWarmup ? (0.35 + 0.65 * zProg) : (isHazardTick ? (0.94 + 0.06 * Math.sin(z.lifeFrames * 0.28)) : (0.52 + 0.60 * Math.pow(zProg, 0.55)));
    const curR = zRad * Math.min(1.12, burstScale);

    // Base glowing floor pool
    ctx.fillStyle = `${zCol}${zIsWarmup ? '22' : (isHazardTick ? '34' : '42')}`;
    ctx.beginPath();
    ctx.ellipse(z.x, zy, zRad, zRad * FLOOR_SQUASH, 0, 0, Math.PI * 2);
    ctx.fill();

    // Expanding shockwave detonation ring
    ctx.strokeStyle = zCol;
    ctx.lineWidth = zIsWarmup ? 1.8 : Math.max(2.0, (1 - zProg) * 6.5 + 1.8);
    if (zIsWarmup) ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.ellipse(z.x, zy, curR, curR * FLOOR_SQUASH, 0, 0, Math.PI * 2);
    ctx.stroke();
    if (zIsWarmup) ctx.setLineDash([]);

    // Active explosion core flash + ASCII radial spark/shrapnel starburst
    if (!zIsWarmup) {
      const sparkGlyphs = z.kind?.includes('frost') || z.kind?.includes('ice') || z.kind?.includes('star')
        ? ['*', '◇', '✦', '+']
        : (z.kind?.includes('bee') || z.kind?.includes('swarm') || z.kind?.includes('drum')
          ? ['~', '•', '*', 'o']
          : ['*', '▲', '#', '✦']);
      const sparkCount = Math.min(14, Math.max(6, Math.round(zRad / 14)));
      const flashA = isHazardTick ? (0.58 + 0.22 * Math.sin(z.lifeFrames * 0.35)) : Math.max(0.18, 1 - zProg * 0.85);
      ctx.font = `800 ${Math.max(10, Math.min(16, Math.round(zRad * 0.16)))}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = zCol;
      ctx.globalAlpha = alpha * flashA;
      for (let sk = 0; sk < sparkCount; sk++) {
        const angS = (Math.PI * 2 * sk) / sparkCount + (isHazardTick ? z.lifeFrames * 0.03 : zProg * 0.65);
        const radFrac = isHazardTick ? (0.45 + 0.45 * ((sk * 3 + Math.floor(z.lifeFrames / 5)) % 4) / 3) : (0.28 + 0.78 * zProg);
        const sx = z.x + Math.cos(angS) * zRad * radFrac;
        const lift = isHazardTick ? (4 + ((sk + Math.floor(z.lifeFrames / 6)) % 3) * 5) : (Math.sin(Math.min(1, zProg * 1.4) * Math.PI) * Math.min(28, zRad * 0.28));
        const sy = zy + Math.sin(angS) * zRad * radFrac * FLOOR_SQUASH - lift;
        ctx.fillText(sparkGlyphs[(sk + Math.floor(z.lifeFrames / 6)) % sparkGlyphs.length], sx, sy);
      }
      // Crisp bright detonation core center
      if (!isHazardTick && zProg < 0.42) {
        ctx.fillStyle = '#fff7ed';
        ctx.globalAlpha = alpha * (1 - zProg / 0.42) * 0.85;
        ctx.beginPath();
        ctx.ellipse(z.x, zy, zRad * 0.38 * (1 - zProg * 0.6), zRad * 0.38 * FLOOR_SQUASH * (1 - zProg * 0.6), 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = alpha;
    }

    if (z.packKey && z.spriteKey) {
      const zPack = streamer?.rawPacks?.get(z.packKey);
      const stg = zPack?.projectileStages?.[z.spriteKey];
      const rle = stg?.impact?.[0]
        || zPack?.projectiles?.[z.spriteKey]
        || stg?.residue?.[0]
        || stg?.travel?.[0]
        || stg?.formation?.[0]
        || stg?.travel8dir?.S?.[0];
      if (rle) {
        const bmp = fetchFrameNonBlocking(streamer, z.packKey, `zone:${z.spriteKey}`, rle, zPack.palette, 0.95, 1.4);
        if (bmp && bmp.canvas) {
          const isIsokaCard = z.bossId === 'isoka' || z.kind === 'isoka_planted_card';
          const fit = isIsokaCard ? Math.min(1, 24 / Math.max(1, bmp.height)) : 1;
          const dw = bmp.width * fit;
          const dh = bmp.height * fit;
          ctx.drawImage(bmp.canvas, z.x - dw * 0.5, zy - dh * 0.5, dw, dh);
        }
      }
    }
    ctx.restore();
  }
}

function drawTelegraphShape(ctx, hb, pal, tick, colorblindMode = 'off', reducedFlashing = false) {
  // Law 2: Player shots & swings NEVER draw warning telegraphs
  if (!hb || hb.owner === 'player') return;
  const truth = deriveTelegraphFromHitbox(hb, { colorblindMode, reducedFlashing, tick });
  if (!truth) return;
  const cbStyle = truth.style;
  const sh = truth.shape;
  const isTrack = cbStyle.isTrack;
  const isLock = cbStyle.isLocked;
  const isActive = cbStyle.isActive;
  const outerRingScale = truth.outerRingScale;
  const countdownRatio = truth.countdownRatio;
  const pulseAlpha = truth.lockPulseAlpha;

  const drawSweptSectorBand = (sec, fillStyle, strokeStyle, lineWidth = 2.0, dashed = false, drawDirectionArrows = false) => {
    const a0 = sec.angCenter - sec.halfSpan;
    const a1 = sec.angCenter + sec.halfSpan;
    ctx.save();
    projectTelegraphTransform(ctx, sec.cx, sec.cy, 0);
    ctx.beginPath();
    ctx.arc(0, 0, sec.rOuter, a0, a1, false);
    ctx.arc(0, 0, sec.rInner, a1, a0, true);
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
        const px = Math.cos(a) * rMid;
        const py = Math.sin(a) * rMid;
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
      projectTelegraphTransform(ctx, shEl.x, shEl.y, wd.sweptSector.angCenter);
      ctx.fillStyle = `rgba(12, 18, 28, ${shEl.alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(0, 0, shEl.rx, shEl.ry, 0, 0, Math.PI * 2);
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
      projectTelegraphTransform(ctx, shEl.x, shEl.y, hd.activeSlice.angCenter);
      ctx.fillStyle = `rgba(12, 8, 4, ${shEl.alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(0, 0, shEl.rx, shEl.ry, 0, 0, Math.PI * 2);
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

  let strokeCol = cbStyle.stroke;
  let fillCol = cbStyle.fill;
  const progress = truth.progress;
  const sem = computeTelegraphVisualSemantics(hb);
  const bId = hb.bossId || '';

  // Element-authored hard-edge telegraph tinting (fill alpha strictly <= 0.16 for actor readability)
  if (!colorblindMode || colorblindMode === 'off') {
    if (bId === 'frost') {
      strokeCol = isActive ? '#e0f2fe' : (isLock ? '#38bdf8' : '#7dd3fc');
      fillCol = isActive ? 'rgba(56, 189, 248, 0.16)' : (isLock ? 'rgba(14, 165, 233, 0.12)' : 'rgba(56, 189, 248, 0.08)');
    } else if (bId === 'ronin') {
      strokeCol = isActive ? '#f8fafc' : (isLock ? '#fb7185' : '#cbd5e1');
      fillCol = isActive ? 'rgba(248, 250, 252, 0.16)' : (isLock ? 'rgba(244, 63, 94, 0.12)' : 'rgba(148, 163, 184, 0.08)');
    } else if (bId === 'isoka') {
      strokeCol = isActive ? '#fdf2f8' : (isLock ? '#f472b6' : '#e879f9');
      fillCol = isActive ? 'rgba(244, 114, 182, 0.16)' : (isLock ? 'rgba(232, 121, 249, 0.12)' : 'rgba(244, 114, 182, 0.08)');
    } else if (bId === 'lina_reverse') {
      strokeCol = isActive ? '#fef08a' : (isLock ? '#f97316' : '#fb923c');
      fillCol = isActive ? 'rgba(234, 88, 12, 0.16)' : (isLock ? 'rgba(249, 115, 22, 0.12)' : 'rgba(251, 146, 60, 0.08)');
    } else if (bId === 'brinebeard') {
      strokeCol = isActive ? '#bae6fd' : (isLock ? '#0ea5e9' : '#94a3b8');
      fillCol = isActive ? 'rgba(14, 165, 233, 0.16)' : (isLock ? 'rgba(56, 189, 248, 0.11)' : 'rgba(148, 163, 184, 0.08)');
    }
  }

  ctx.save();
  // WoW + Dota 2 Combined Telegraph Standard: locked fixed-path threats switch to crisp solid hard edges (or geometric colorblind dash)
  if ((cbStyle.dashed && !sem.hardBorder) || (cbStyle.lineDash && cbStyle.lineDash.length > 0 && colorblindMode && colorblindMode !== 'off')) {
    ctx.setLineDash(cbStyle.lineDash && cbStyle.lineDash.length > 0 ? cbStyle.lineDash : [9, 6]);
    ctx.lineDashOffset = -(tick * 0.8);
  } else {
    ctx.setLineDash([]);
  }

  ctx.strokeStyle = strokeCol;
  ctx.lineWidth = sem.hardBorder ? Math.max(2.6, cbStyle.lineWidth) : cbStyle.lineWidth;
  ctx.fillStyle = fillCol;

  ctx.beginPath();
  if (sh.kind === 'circle') {
    ctx.save();
    projectTelegraphTransform(ctx, sh.x, sh.y, 0);
    ctx.arc(0, 0, sh.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Subtle 38deg floor-plane cardinal rim ticks for instant edge & center readability
    ctx.setLineDash([]);
    const tickIn = Math.max(4, sh.radius - 7);
    const tickOut = sh.radius + 2;
    ctx.beginPath();
    for (let ti = 0; ti < 4; ti++) {
      const ang = (Math.PI * 0.5) * ti + (cbStyle.rimPattern === 'double_chevron' ? Math.PI * 0.25 : 0);
      ctx.moveTo(Math.cos(ang) * tickIn, Math.sin(ang) * tickIn);
      ctx.lineTo(Math.cos(ang) * tickOut, Math.sin(ang) * tickOut);
    }
    ctx.stroke();

    // Layer A/B Telegraph Contract: 1.5-2px solid outer danger rim + dashed inner timing ring synced to damage tick
    ctx.setLineDash([]);
    ctx.lineWidth = isActive ? 2.0 : 1.8;
    ctx.stroke();
    if (!isActive && countdownRatio > 0.001) {
      const innerTimingR = Math.max(4, sh.radius * Math.max(0.18, Math.min(1, progress)));
      ctx.setLineDash([6, 4]);
      ctx.globalAlpha = isLock ? pulseAlpha : 0.72;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, innerTimingR, 0, Math.PI * 2);
      ctx.stroke();
      // Authoritative outer contracting countdown ring (1.52 -> 1.00, unified with ellipse/capsule/ring_arc)
      ctx.setLineDash([]);
      ctx.globalAlpha = isLock ? pulseAlpha * 0.9 : 0.56;
      ctx.lineWidth = isLock ? 2.2 : 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, sh.radius * outerRingScale, 0, Math.PI * 2);
      ctx.stroke();
    } else if (truth.impactTickSync && !reducedFlashing) {
      ctx.setLineDash([]);
      ctx.globalAlpha = 0.92;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(0, 0, sh.radius + 2, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
    if (hb.isFrostA06Spire && hb.spireStep) {
      ctx.save();
      ctx.fillStyle = isActive ? '#e0f2fe' : '#bae6fd';
      ctx.font = '800 11px "JetBrains Mono", Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`(${hb.spireStep})`, sh.x, sh.y * FLOOR_SQUASH);
      ctx.restore();
    }
  } else if (sh.kind === 'ellipse') {
    const erx = sh.rx || sh.radius || 80;
    const ery = sh.ry || sh.radius || 52;
    ctx.save();
    projectTelegraphTransform(ctx, sh.x, sh.y, sh.angle || 0);
    ctx.ellipse(0, 0, erx, ery, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (!isActive && countdownRatio > 0.001) {
      ctx.setLineDash([]);
      ctx.globalAlpha = isLock ? pulseAlpha : 0.60;
      ctx.lineWidth = isLock ? 2.2 : 1.6;
      ctx.beginPath();
      ctx.ellipse(0, 0, erx * outerRingScale, ery * outerRingScale, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  } else if (sh.kind === 'capsule' && !(hb.roninA01 && hb.roninA01.corridor)) {
    const r = sh.radius || 32;
    if (isActive && hb.followBossMotion && Number.isFinite(hb.telegraphX) && Number.isFinite(hb.telegraphY)) {
      const tX2 = Number.isFinite(hb.telegraphX2) ? hb.telegraphX2 : hb.telegraphX;
      const tY2 = Number.isFinite(hb.telegraphY2) ? hb.telegraphY2 : hb.telegraphY;
      const tLen = Math.hypot(tX2 - hb.telegraphX, tY2 - hb.telegraphY);
      const tAng = Math.atan2(tY2 - hb.telegraphY, tX2 - hb.telegraphX);
      ctx.save();
      projectTelegraphTransform(ctx, hb.telegraphX, hb.telegraphY, tAng);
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
    ctx.save();
    projectTelegraphTransform(ctx, sh.x, sh.y, drawAng);
    ctx.roundRect(-r, -r, segLen + r * 2, r * 2, r);
    ctx.fill();
    ctx.stroke();
    if (!isActive) {
      ctx.setLineDash([]);
      ctx.strokeStyle = strokeCol;
      ctx.lineWidth = 1.6;
      ctx.globalAlpha = 0.78;
      const offset = (tick * 1.4) % 36;
      if (bId !== 'isoka') {
        for (let d = 24; d < segLen - 10; d += 44) {
          const cx = d + offset;
          if (cx >= segLen - 6) continue;
          ctx.beginPath();
          ctx.moveTo(cx - 5, -5.5);
          ctx.lineTo(cx + 3, 0);
          ctx.lineTo(cx - 5, 5.5);
          ctx.stroke();
        }
      }
      if (!isActive && countdownRatio > 0.001) {
        const rOut = r * outerRingScale;
        ctx.setLineDash([]);
        ctx.strokeStyle = strokeCol;
        ctx.globalAlpha = isLock ? pulseAlpha * 0.85 : 0.48;
        ctx.lineWidth = isLock ? 2.0 : 1.4;
        ctx.beginPath();
        ctx.roundRect(-rOut, -rOut, segLen + rOut * 2, rOut * 2, rOut);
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
    ctx.restore();
    // Draw directional ASCII markers un-squashed in screen space after restoring 38° floor transform
    if (!isActive) {
      const cosA = Math.cos(drawAng);
      const sinA = Math.sin(drawAng);
      if (bId === 'isoka') {
        const offset = (tick * 1.4) % 36;
        ctx.save();
        ctx.fillStyle = strokeCol;
        ctx.globalAlpha = 0.85;
        ctx.font = '800 10px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        for (let d = 24; d < segLen - 10; d += 44) {
          const cx = d + offset;
          if (cx >= segLen - 6) continue;
          ctx.fillText('♦', sh.x + cosA * cx, (sh.y + sinA * cx) * FLOOR_SQUASH);
        }
        ctx.restore();
      }
      if (isLock && (bId === 'ronin' || bId === 'frost')) {
        ctx.save();
        ctx.fillStyle = bId === 'ronin' ? '#ffffff' : '#e0f2fe';
        ctx.font = '900 14px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(bId === 'ronin' ? '✦' : '❄', sh.x, sh.y * FLOOR_SQUASH);
        ctx.restore();
      }
    }
  } else if (sh.kind === 'ring_arc') {
    const innerR = sh.innerRadius || 0;
    const outerR = sh.outerRadius || 120;
    const startA = (sh.angle || 0) - (sh.halfAngle ?? Math.PI);
    const endA = (sh.angle || 0) + (sh.halfAngle ?? Math.PI);
    ctx.save();
    projectTelegraphTransform(ctx, sh.x, sh.y, 0);
    if ((sh.halfAngle ?? Math.PI) >= Math.PI - 0.01) {
      ctx.arc(0, 0, outerR, 0, Math.PI * 2);
      if (innerR > 0) ctx.arc(0, 0, innerR, 0, Math.PI * 2, true);
    } else {
      ctx.arc(0, 0, outerR, startA, endA);
      ctx.arc(0, 0, Math.max(2, innerR), endA, startA, true);
      ctx.closePath();
    }
    ctx.fill();
    ctx.stroke();
    if (!isActive && countdownRatio > 0.001) {
      ctx.setLineDash([]);
      ctx.globalAlpha = isLock ? pulseAlpha : 0.56;
      ctx.lineWidth = isLock ? 2.2 : 1.5;
      ctx.beginPath();
      const cOuterR = outerR * outerRingScale;
      if ((sh.halfAngle ?? Math.PI) >= Math.PI - 0.01) {
        ctx.arc(0, 0, cOuterR, 0, Math.PI * 2);
      } else {
        ctx.arc(0, 0, cOuterR, startA, endA);
      }
      ctx.stroke();
    }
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
      projectTelegraphTransform(ctx, s.x, s.y, ang);
      ctx.beginPath();
      ctx.roundRect(-r, -r, len + r * 2, r * 2, r);
      ctx.fill();
      ctx.stroke();
      if (!isActive && countdownRatio > 0.001) {
        const rOut = r * outerRingScale;
        ctx.setLineDash([]);
        ctx.globalAlpha = isLock ? pulseAlpha * 0.85 : 0.48;
        ctx.lineWidth = isLock ? 2.0 : 1.4;
        ctx.beginPath();
        ctx.roundRect(-rOut, -rOut, len + rOut * 2, rOut * 2, rOut);
        ctx.stroke();
      }
      ctx.restore();
    }
  } else if (sh.kind === 'obb') {
    ctx.save();
    projectTelegraphTransform(ctx, sh.x, sh.y, sh.angle || 0);
    ctx.rect(-sh.halfW, -sh.halfH, sh.halfW * 2, sh.halfH * 2);
    ctx.fill();
    ctx.stroke();
    if (!isActive && countdownRatio > 0.001) {
      const ow = sh.halfW * outerRingScale;
      const oh = sh.halfH * outerRingScale;
      ctx.setLineDash([]);
      ctx.globalAlpha = isLock ? pulseAlpha * 0.88 : 0.52;
      ctx.lineWidth = isLock ? 2.1 : 1.5;
      ctx.beginPath();
      ctx.rect(-ow, -oh, ow * 2, oh * 2);
      ctx.stroke();
    }
    ctx.restore();
  }
  // Ronin A01 2.5D separation: grounded floor warning projection + elevated torso-height active blade contact
  if (hb.roninA01) {
    const corr = hb.roninA01.corridor;
    if (corr && corr.origin && hb.roninA01.phase !== 'RECOVERY') {
      ctx.save();
      projectTelegraphTransform(ctx, corr.origin.x, corr.origin.y, corr.ang || 0);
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
      const lift = Math.min(54, hb.roninA01.bladeElevationZ || hb.roninA01.strikePlaneOffsetY || 46) * HEIGHT_SCALE;
      const hy = hPt.y * FLOOR_SQUASH;
      const ty = tPt.y * FLOOR_SQUASH;
      ctx.save();
      ctx.lineCap = 'round';
      // Ground-wake trail at wz = 0
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(hPt.x, hy);
      ctx.lineTo(tPt.x, ty);
      ctx.stroke();
      // Elevated torso-height blade ribbon sharing exact (hPt.x, hPt.y) -> (tPt.x, tPt.y) horizontal coordinates
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.72)';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(hPt.x, hy - lift);
      ctx.lineTo(tPt.x, ty - lift);
      ctx.stroke();
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(hPt.x, hy - lift);
      ctx.lineTo(tPt.x, ty - lift);
      ctx.stroke();
      if (hb.debugShowHulls || (typeof window !== 'undefined' && window.__KIZUNA_DEBUG_HULLS__)) {
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.65)';
        ctx.lineWidth = 1.2;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(hPt.x, hy - lift); ctx.lineTo(hPt.x, hy);
        ctx.moveTo(tPt.x, ty - lift); ctx.lineTo(tPt.x, ty);
        ctx.stroke();
      }
      ctx.restore();
    }
  }
  // WoW + Dota 2 explicit tracking/impact indicators so players never misread homing or falling threats
  if (sem.kind === 'HOMING_RETICLE' || sem.kind === 'RE_AIM_TETHER' || sem.kind === 'DESCENDING_SHADOW') {
    const mx = sh.kind === 'capsule' && Number.isFinite(sh.x2) ? sh.x2 : (sh.x || 0);
    const my = (sh.kind === 'capsule' && Number.isFinite(sh.y2) ? sh.y2 : (sh.y || 0)) * FLOOR_SQUASH;
    ctx.save();
    ctx.setLineDash([]);
    ctx.strokeStyle = sem.kind === 'HOMING_RETICLE' ? '#f97316' : (sem.kind === 'DESCENDING_SHADOW' ? '#fef08a' : '#fb7185');
    ctx.lineWidth = 1.8;
    const arm = 8;
    ctx.beginPath();
    ctx.moveTo(mx - arm, my); ctx.lineTo(mx + arm, my);
    ctx.moveTo(mx, my - arm); ctx.lineTo(mx, my + arm);
    ctx.stroke();
    ctx.fillStyle = sem.kind === 'HOMING_RETICLE' ? '#fed7aa' : (sem.kind === 'DESCENDING_SHADOW' ? '#fef9c3' : '#fecdd3');
    ctx.font = '800 9px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(sem.label, mx, my - 13);
    ctx.restore();
  }
  ctx.restore();
}

function fetchFrameNonBlocking(streamer, packKey, cacheKey, rleFrame, palette, cellW, cellH, fallbackKeys = [], priority = 2, rasterOpts = null) {
  if (!streamer || !rleFrame) return null;
  if (typeof streamer.requestFrameBitmap === 'function') {
    return streamer.requestFrameBitmap(packKey, cacheKey, rleFrame, palette, cellW, cellH, fallbackKeys, priority, rasterOpts || {});
  }
  return streamer.getFrameBitmap(packKey, cacheKey, rleFrame, palette, cellW, cellH, rasterOpts || null);
}

function fetchProjectileBitmap(streamer, packKey, cacheKey, rleFrame, palette, cellW, cellH, fallbackKeys = [], priority = 3, opts = {}) {
  if (!streamer || !rleFrame) return null;
  if (typeof streamer.requestProjectileBitmap === 'function') {
    return streamer.requestProjectileBitmap(packKey, cacheKey, rleFrame, palette, cellW, cellH, fallbackKeys, priority, opts);
  }
  return fetchFrameNonBlocking(streamer, packKey, cacheKey, rleFrame, palette, cellW, cellH, fallbackKeys, priority);
}

function drawProceduralAsciiProjectile(ctx, pr, profile, stateTick) {
  // Pure High-Density Luminous Painterly ASCII Projectile Engine (Lina 90% ASCII standard)
  const el = pr.element || profile?.element || 'fire';
  const ang = Number.isFinite(pr.angle) ? pr.angle : Math.atan2(pr.vy || 0, pr.vx || 1);
  const py = Number.isFinite(pr.sy) ? pr.sy : (pr.y * FLOOR_SQUASH - (pr.wz || 0) * HEIGHT_SCALE);
  drawAsciiElementalProjectile(ctx, pr.x, py, ang, Math.max(11, pr.r || pr.radius || 14), el, pr.weaponType || profile?.weaponType || 'wand', stateTick || pr.lifeFrames || 0);
  return true;
}

export function resolveBossVisualPackKey(streamer, boss) {
  if (!boss) return null;
  if (boss.packKey === 'core_secrets' && boss.bossId === 'gatekeeper') {
    const secPack = streamer?.rawPacks?.get('core_secrets');
    if (!secPack?.entities?.[boss.entityId] && streamer?.rawPacks?.has('boss_sora')) {
      return 'boss_sora';
    }
  }
  return boss.packKey || null;
}

const _bossLookupScratch = { rle: null, mappedDir: 'S', mirrorX: false, usedFallback: false, lungeLean: false, frameIndex: 0, sourceKey: 'neutral' };
const _bossFlipTransformScratch = { scaleX: -1, scaleY: 1, offsetX: 0, offsetY: 0, rimColor: '#ffd48a', rimWidth: 1.35, rimAlpha: 0.52 };
const _bossLeanTransformScratch = { scaleX: 1, scaleY: 1, offsetX: 0, offsetY: 0, rotation: 0, rimColor: '#ffd48a', rimWidth: 1.35, rimAlpha: 0.52 };
const _bossLitTransformScratch = { scaleX: 1, scaleY: 1, offsetX: 0, offsetY: 0, rimColor: '#ffd48a', rimWidth: 1.30, rimAlpha: 0.46 };

export function getHeroBitmap(streamer, player, forcePose = null) {
  const pack = streamer?.rawPacks?.get('core_heroes');
  const pose = forcePose || player.pose || 'idle';
  const dir = player.facingDir || 'S';
  const HERO_CELL_W = ENGINE_CONSTANTS.CELL_W;
  const HERO_CELL_H = ENGINE_CONSTANTS.CELL_H;
  if (!pack) {
    globalThis.__KIZUNA_HERO_DEBUG__ = {
      source: 'live_baked_ellipsoid',
      surface: 'arena',
      packKey: 'core_heroes',
      pose,
      dir,
      cellW: HERO_CELL_W,
      cellH: HERO_CELL_H,
      foregroundMinLuma: 74,
      visibleBodyPx: 0,
      frostBenchmarkPx: FROST_VISIBLE_BODY_BENCHMARK.renderedBodyH,
    };
    return null;
  }
  const baseKey = player.heroBase === 'sevf' ? 'hero_sevf' : 'hero_sev';
  const form = player.heroForm || 'base';
  const entity = pack.entities?.[`${baseKey}_${form}`] || pack.entities?.[`${baseKey}_base`];
  if (!entity) return null;
  const rle = entity.poses?.[pose]?.[dir] || entity.dirs?.[dir] || entity.dirs?.S || entity.poses?.idle?.S;
  if (!rle) return null;
  const fallbacks = [`${entity.id}:idle:${dir}`, `${entity.id}:idle:S`, `${baseKey}_base:idle:S`];
  const heroOpts = { bodyOcclusion: 'silhouette_opaque', foregroundMinLuma: 74, dpr: 2 };
  const bmp = fetchFrameNonBlocking(streamer, 'core_heroes', `${entity.id}:${pose}:${dir}`, rle, pack.palette, HERO_CELL_W, HERO_CELL_H, fallbacks, 3, heroOpts);
  const resolved = bmp || (typeof streamer.getFrameBitmap === 'function'
    ? streamer.getFrameBitmap('core_heroes', `${entity.id}:idle:${dir}`, entity.poses?.idle?.[dir] || entity.poses?.idle?.S || entity.dirs?.[dir] || entity.dirs?.S || rle, pack.palette, HERO_CELL_W, HERO_CELL_H, heroOpts)
    : null);
  globalThis.__KIZUNA_HERO_DEBUG__ = {
    source: resolved?.canvas ? 'kpack' : 'live_baked_ellipsoid',
    surface: 'arena',
    packKey: 'core_heroes',
    entityId: entity.id,
    pose,
    dir,
    cellW: HERO_CELL_W,
    cellH: HERO_CELL_H,
    foregroundMinLuma: 74,
    visibleBodyPx: resolved?.height ? Math.round(resolved.height) : 0,
    frostBenchmarkPx: FROST_VISIBLE_BODY_BENCHMARK.renderedBodyH,
  };
  return resolved;
}

export function getMobBitmap(streamer, mob) {
  const pack = streamer?.rawPacks?.get('core_mobs');
  if (!pack) return null;
  const entity = pack.entities?.[mob.entityId];
  if (!entity) return null;
  const pose = mob.pose || 'idle';
  const dir = mob.facingDir || 'S';
  const rle = entity.poses?.[pose]?.[dir] || entity.dirs?.[dir] || entity.dirs?.S;
  if (!rle) return null;
  const fallbacks = [`${entity.id}:idle:${dir}`, `${entity.id}:idle:S`];
  const mobOpts = { bodyOcclusion: 'silhouette_opaque', foregroundMinLuma: 56, dpr: 2 };
  const bmp = fetchFrameNonBlocking(streamer, 'core_mobs', `${entity.id}:${pose}:${dir}`, rle, pack.palette, ENGINE_CONSTANTS.CELL_W, ENGINE_CONSTANTS.CELL_H, fallbacks, 2, mobOpts);
  if (bmp) return bmp;
  // Synchronously warm the base idle:S sprite ONCE on first appearance so mobs never flash as fallback shapes
  const baseRle = entity.poses?.idle?.S || entity.dirs?.S || rle;
  return typeof streamer.getFrameBitmap === 'function'
    ? streamer.getFrameBitmap('core_mobs', `${entity.id}:idle:S`, baseRle, pack.palette, ENGINE_CONSTANTS.CELL_W, ENGINE_CONSTANTS.CELL_H, mobOpts)
    : null;
}

export function getBossBitmap(streamer, boss, actingPose = null, metaOut = null, dxToTarget = 0) {
  if (metaOut) {
    metaOut.mirrorX = false;
    metaOut.lungeLean = false;
    metaOut.usedFallback = false;
    metaOut.mappedDir = boss?.facingDir || 'S';
  }
  if (!streamer) return null;
  const visualPackKey = resolveBossVisualPackKey(streamer, boss);
  const pack = visualPackKey ? streamer.rawPacks.get(visualPackKey) : null;
  if (!pack) return null;

  if (visualPackKey === 'core_secrets' && pack.entities?.[boss.entityId]) {
    const entity = pack.entities[boss.entityId];
    const dir = boss.facingDir || 'S';
    const rle = entity.poses?.idle?.[dir] || entity.dirs?.[dir] || entity.dirs?.S || entity.rle;
    if (!rle) return null;
    const bmp = fetchFrameNonBlocking(streamer, 'core_secrets', `${boss.entityId}:${dir}`, rle, pack.palette, ENGINE_CONSTANTS.CELL_W, ENGINE_CONSTANTS.CELL_H, [`${boss.entityId}:S`], 3);
    return bmp || (typeof streamer.getFrameBitmap === 'function' ? streamer.getFrameBitmap('core_secrets', `${boss.entityId}:S`, rle, pack.palette, ENGINE_CONSTANTS.CELL_W, ENGINE_CONSTANTS.CELL_H) : null);
  }

  if (boss.isInsect) {
    const entity = pack.entities?.[boss.entityId];
    if (!entity) return null;
    const actingInsectPose = actingPose && actingPose.kpackClip && actingPose.kpackClip !== 'neutral'
      ? (actingPose.frameIndex > 0 ? 'active' : 'windup')
      : null;
    const pose = actingInsectPose || (boss.attackState === 'casting' ? (boss.castTick < boss.castLockTick ? 'windup' : 'active') : 'idle');
    const dir = boss.facingDir || 'S';
    const rle = entity.poses?.[pose]?.[dir] || entity.dirs?.[dir] || entity.dirs?.S;
    if (!rle) return null;
    const bmp = fetchFrameNonBlocking(streamer, visualPackKey, `${boss.entityId}:${pose}:${dir}`, rle, pack.palette, ENGINE_CONSTANTS.CELL_W, ENGINE_CONSTANTS.CELL_H, [`${boss.entityId}:idle:${dir}`, `${boss.entityId}:idle:S`], 3);
    if (bmp) return bmp;
    const baseRle = entity.poses?.idle?.S || entity.dirs?.S || rle;
    return typeof streamer.getFrameBitmap === 'function'
      ? streamer.getFrameBitmap(visualPackKey, `${boss.entityId}:idle:S`, baseRle, pack.palette, ENGINE_CONSTANTS.CELL_W, ENGINE_CONSTANTS.CELL_H)
      : null;
  }

  const dirBossId = visualPackKey === 'boss_sora' ? 'sora' : boss.bossId;
  const activeClip = (actingPose && actingPose.kpackClip && actingPose.kpackClip !== 'neutral')
    ? actingPose.kpackClip
    : (boss.attackState === 'casting' ? boss.attackId : null);
  const activeFrame = (actingPose && actingPose.kpackClip && actingPose.kpackClip !== 'neutral')
    ? (actingPose.frameIndex || 0)
    : (boss.attackFrame || 0);
  const resolved = resolveBossAttackFrameAndMirror(
    pack,
    dirBossId,
    boss.facingDir || 'S',
    activeClip,
    activeFrame,
    dxToTarget,
    _bossLookupScratch
  );
  const dir = resolved.mappedDir;
  if (metaOut) {
    metaOut.mirrorX = resolved.mirrorX;
    metaOut.lungeLean = resolved.lungeLean;
    metaOut.usedFallback = resolved.usedFallback;
    metaOut.mappedDir = dir;
  }
  const rle = resolved.rle;
  if (!rle) return null;
  const key = `${boss.bossId}:${resolved.sourceKey}`;
  const fallbacks = [`${boss.bossId}:neutral:${dir}`, `${boss.bossId}:neutral:S`];
  if (activeClip && !resolved.usedFallback && resolved.frameIndex > 0) {
    fallbacks.unshift(`${boss.bossId}:${activeClip}:${dir}:${resolved.frameIndex - 1}`);
    if (resolved.frameIndex > 1) fallbacks.splice(1, 0, `${boss.bossId}:${activeClip}:${dir}:0`);
  }
  // Luminous rim-lit boss silhouette parity: opaque connected-core backing + foregroundMinLuma: 88
  const bossOpts = { bodyOcclusion: 'silhouette_opaque', foregroundMinLuma: 88, dpr: 2 };
  const bmp = fetchFrameNonBlocking(streamer, visualPackKey, key, rle, pack.palette, ENGINE_CONSTANTS.CELL_W, ENGINE_CONSTANTS.CELL_H, fallbacks, 3, bossOpts);
  if (bmp) return bmp;
  // Synchronously warm neutral:dir once on first encounter frame so bosses never appear as wireframe diamonds
  const neutralRle = pack.neutral?.[dir] || pack.neutral?.S || rle;
  return typeof streamer.getFrameBitmap === 'function'
    ? streamer.getFrameBitmap(visualPackKey, `${boss.bossId}:neutral:${dir}`, neutralRle, pack.palette, ENGINE_CONSTANTS.CELL_W, ENGINE_CONSTANTS.CELL_H, bossOpts)
    : null;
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
  const dx = Math.round(cx - (bmp.fullW * targetScale) * 0.5 + bmp.offsetX * targetScale);
  const dy = Math.round(cy - (bmp.fullH * targetScale) * 0.56 + bmp.offsetY * targetScale);
  const dw = Math.max(1, Math.round(bmp.width * targetScale));
  const dh = Math.max(1, Math.round(bmp.height * targetScale));
  if ('imageSmoothingEnabled' in ctx) ctx.imageSmoothingEnabled = false;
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

  // 2. Pre-bake Layer 1-2 tiled weathered HD-ASCII floor chunk + sculpted kiting pillar stamps
  if (biome) {
    getTiledBiomeFloorChunk(biome, mapTier);
    getHdAsciiObstacleStamp(biome.id, 0);
    getHdAsciiObstacleStamp(biome.id, 1);
    warmed += 3;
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

const _lastArenaRenderSplit = {
  webglMs: 0,
  pass3Canvas2dMs: 0,
  totalMs: 0,
  used3dArena: false,
};

export function getLastArenaRenderSplit() {
  return _lastArenaRenderSplit;
}

export function renderArenaFrame(ctx, state, director, streamer, options = {}) {
  const _perfOn = typeof window !== 'undefined' && window.__KIZUNA_PERF_PROFILE_ACTIVE__ === true;
  const _tFrame0 = _perfOn ? performance.now() : 0;
  let _tWebgl0 = 0;
  let _tWebgl1 = 0;
  streamer?.beginFrame?.();
  if ('imageSmoothingEnabled' in ctx) ctx.imageSmoothingEnabled = false;
  const effectCullLevel = Math.max(0, Math.min(2, Number(options.effectCullLevel) || 0));
  const w = state.arenaW;
  const h = state.arenaH;
  const viewW = options.logicalW || state.viewW || ENGINE_CONSTANTS.VIEWPORT_W || 1280;
  const viewH = options.logicalH || state.viewH || ENGINE_CONSTANTS.VIEWPORT_H || 760;
  const maxCamX = Math.max(0, w - viewW);
  const maxCamY = Math.max(0, Math.round(h * FLOOR_SQUASH) - viewH);
  const activeBossCue = options.presentation?.bossCue?.active ? options.presentation.bossCue : null;
  const baseCamX = Math.max(0, Math.min(maxCamX, Number(state.camera?.x) || 0));
  const baseCamY = Math.max(0, Math.min(maxCamY, Number(state.camera?.y) || 0));
  let camX = baseCamX;
  let camY = baseCamY;
  let cueZoom = 1;
  if (activeBossCue) {
    const camBlend = Math.max(0, Math.min(1, Number(activeBossCue.cameraBlend ?? 0)));
    cueZoom = 1 + (Math.max(1, Math.min(1.45, Number(activeBossCue.cameraZoom) || 1)) - 1) * camBlend;
    if (Number.isFinite(activeBossCue.cameraTargetX) && Number.isFinite(activeBossCue.cameraTargetY) && camBlend > 0.001) {
      const targetCamX = Math.max(0, Math.min(maxCamX, activeBossCue.cameraTargetX - viewW * 0.5));
      const targetCamY = Math.max(0, Math.min(maxCamY, activeBossCue.cameraTargetY * FLOOR_SQUASH - viewH * 0.5));
      camX = baseCamX + (targetCamX - baseCamX) * camBlend;
      camY = baseCamY + (targetCamY - baseCamY) * camBlend;
    }
  }
  const baseBiome = director?.biome || getBiomeForWave(director?.wave || 1);
  const biome = resolveArenaFloorColors(baseBiome, director);
  const pal = getSemanticPalette(options.colorblindMode || 'off');
  const shakeScale = options.shakeScale ?? 0.85;
  const p = state.player;
  const fx = state.marginX;
  const fy = state.marginY;
  const fw = w - state.marginX * 2;
  const fh = h - state.marginY - 28;
  const floorOpts = {
    dpr: options.dpr || 1,
    viewportPxW: options.viewportPxW || Math.round(viewW * (options.dpr || 1)),
    viewportPxH: options.viewportPxH || Math.round(viewH * (options.dpr || 1)),
  };

  ctx.save();
  if ('imageSmoothingEnabled' in ctx) ctx.imageSmoothingEnabled = false;
  // Layer 1 & 2: Real 3D 38° Orthographic Three.js + GPU GLSL ASCII World (safe 2D fallback in Node/no-WebGL)
  ctx.fillStyle = biome.bgHex;
  ctx.fillRect(0, 0, viewW, viewH);

  let used3dArena = false;
  if (!options.forceCpuFloorFallback) {
    _arenaProjActiveScratch.length = 0;
    const pList = state.pools?.projectiles || state.projectiles;
    if (pList && pList.length > 0) {
      let n = 0;
      for (let i = 0; i < pList.length && n < _arenaProjLightsScratch.length; i++) {
        const pr = pList[i];
        if (!pr || pr.active === false || !Number.isFinite(pr.x) || !Number.isFinite(pr.y)) continue;
        const slot = _arenaProjLightsScratch[n++];
        slot.x = pr.x;
        slot.y = pr.y;
        slot.z = Number(pr.z ?? pr.wz) || 0;
        slot.vx = Number(pr.vx) || 0;
        slot.vy = Number(pr.vy) || 0;
        slot.angle = Number.isFinite(pr.angle) ? pr.angle : Math.atan2(slot.vy, slot.vx || 1);
        slot.r = Number(pr.r || pr.radius) || 14;
        slot.owner = pr.owner || '';
        slot.weaponType = pr.weaponType || '';
        slot.dropComboKey = pr.dropComboKey || '';
        slot.dropSkillId = pr.dropSkillId || '';
        slot.colorHex = pr.colorHex || '';
        slot.color = pr.colorHex || pr.color || pr.accentHex || '#ffe4b5';
        slot.element = pr.element || pr.damageType || 'magic_fire';
        slot.kind = pr.kind || 'orb';
        slot.bossId = pr.bossId || '';
        slot.spriteKey = pr.spriteKey || '';
        _arenaProjActiveScratch.push(slot);
      }
    }
    let primaryBoss = null;
    _arenaMobActiveScratch.length = 0;
    const eList = state.enemies;
    if (eList && eList.length > 0) {
      let mn = 0;
      for (let i = 0; i < eList.length; i++) {
        const e = eList[i];
        if (!e || e.dead || e.hp <= 0) continue;
        if (!primaryBoss && (e.isBoss || e.isActiveBoss)) {
          primaryBoss = e;
          continue;
        }
        if (mn < _arenaMobScratch.length && Number.isFinite(e.x) && Number.isFinite(e.y)) {
          const ms = _arenaMobScratch[mn++];
          ms.x = e.x;
          ms.y = e.y;
          ms.z = Number(e.z) || 0;
          ms.facing = Math.atan2(p.y - e.y, p.x - e.x);
          ms.scale = Math.max(0.75, Math.min(1.45, (Number(e.r || e.radius) || 18) / 18));
          const mk = `${e.archetype || ''} ${e.kind || ''} ${e.name || ''} ${e.id || ''}`.toLowerCase();
          const arch = (mk.includes('brute') || mk.includes('golem') || mk.includes('juggernaut') || (Number(e.r) || 0) >= 24)
            ? 'brute'
            : (mk.includes('caster') || mk.includes('mage') || mk.includes('witch') || mk.includes('acolyte') || mk.includes('oracle') || mk.includes('ranged'))
              ? 'caster'
              : (mk.includes('swarm') || mk.includes('wasp') || mk.includes('imp') || mk.includes('bat') || mk.includes('hornet'))
                ? 'swarmer'
                : (mn % 4 === 0 ? 'caster' : (mn % 3 === 0 ? 'brute' : 'stalker'));
          ms.archetype = arch;
          ms.color = arch === 'brute'
            ? '#7c3a32'
            : (arch === 'caster' ? '#58407a' : (arch === 'swarmer' ? '#3a6b60' : '#733846'));
          ms.speed = Math.hypot(Number(e.vx) || 0, Number(e.vy) || 0);
          ms.windup = e.pose === 'windup' ? 1 : 0;
          ms.attacking = e.pose === 'active' ? 1 : 0;
          _arenaMobActiveScratch.push(ms);
        }
      }
    }
    _arenaSlashActiveScratch.length = 0;
    const sList = state.pools?.hitboxes || state.hitboxes;
    if (sList && sList.length > 0) {
      let sn = 0;
      for (let i = 0; i < sList.length && sn < _arenaSlashScratch.length; i++) {
        const hb = sList[i];
        const sx = hb?.shape?.x ?? hb?.x;
        const sy = hb?.shape?.y ?? hb?.y;
        if (!hb || hb.active === false || !Number.isFinite(sx) || !Number.isFinite(sy)) continue;
        const sk = hb.shape?.kind || hb.kind;
        if (sk === 'slash' || sk === 'melee' || sk === 'ring_arc' || sk === 'sector' || hb.arc) {
          const ss = _arenaSlashScratch[sn++];
          ss.x = sx;
          ss.y = sy;
          ss.z = Number(hb.shape?.elevationZ ?? hb.z) || 0;
          ss.angle = Number(hb.shape?.angle ?? hb.angle) || Math.atan2(p.aimY || 0, p.aimX || 1);
          ss.radius = Number(hb.shape?.outerRadius || hb.shape?.radius || hb.radius || hb.r) || 64;
          ss.color = hb.color || '#ffe4b5';
          ss.alpha = 0.72;
          _arenaSlashActiveScratch.push(ss);
        }
      }
    }
    const isHubFlag = Boolean(options.isHub || state.isHub);
    if (isHubFlag && Array.isArray(options.shrines) && options.shrines.length > 0) {
      const sh0 = options.shrines[0];
      const sh1 = options.shrines[1];
      _arenaHubNpcsScratch[0].x = (sh0?.x ?? (fx + fw * 0.25)) + 74;
      _arenaHubNpcsScratch[0].y = (sh0?.y ?? (fy + fh * 0.45)) + 18;
      _arenaHubNpcsScratch[1].x = (sh1?.x ?? (fx + fw * 0.5)) - 86;
      _arenaHubNpcsScratch[1].y = (sh1?.y ?? (fy + fh * 0.4)) + 20;
    }
    _arena3dOptsScratch.viewW = viewW;
    _arena3dOptsScratch.viewH = viewH;
    _arena3dOptsScratch.camX = camX - Math.round(state.shakeOffsetX * shakeScale);
    _arena3dOptsScratch.camY = camY - Math.round(state.shakeOffsetY * shakeScale);
    _arena3dOptsScratch.fx = fx;
    _arena3dOptsScratch.fy = fy;
    _arena3dOptsScratch.fw = fw;
    _arena3dOptsScratch.fh = fh;
    _arena3dOptsScratch.biomeId = biome?.id || 'obsidian_courtyard';
    _arena3dOptsScratch.tick = state.tick || 0;
    _arena3dOptsScratch.cueZoom = cueZoom;
    _arena3dOptsScratch.obstacles = state.obstacles || null;
    _arena3dOptsScratch.waveDepth = Number(director?.wave) || 1;
    _arena3dOptsScratch.heroX = p.isDead ? (p.deadX || p.x) : p.x;
    _arena3dOptsScratch.heroY = p.isDead ? (p.deadY || p.y) : p.y;
    _arena3dOptsScratch.heroZ = Number(p.z) || 0;
    _arena3dOptsScratch.heroFacing = Number.isFinite(p.aimAngle) ? p.aimAngle : (Number.isFinite(p.facingRad) ? p.facingRad : 0);
    const heroSpeed = Math.hypot(Number(p.vx) || 0, Number(p.vy) || 0);
    _arena3dOptsScratch.heroPose = (p.dashFrames || 0) > 0
      ? 'lunge'
      : (p.pose === 'attack' || (p.attackCooldownFrames || 0) > 8
        ? 'slash'
        : (p.pose === 'move' || heroSpeed > 0.5 ? 'run' : 'idle'));
    _arena3dOptsScratch.heroGender = p.appearance?.gender || p.gender || 'm';
    _arena3dOptsScratch.heroElement = p.stats?.element || p.equipment?.rightHand?.element || 'physical';
    _arena3dOptsScratch.heroLightRadiusMult = Math.max(0.7, Math.min(2.2, (Number(p.stats?.lightRadius) || 100) / 100));
    _arena3dOptsScratch.bossX = primaryBoss ? primaryBoss.x : NaN;
    _arena3dOptsScratch.bossY = primaryBoss ? primaryBoss.y : NaN;
    _arena3dOptsScratch.bossZ = primaryBoss ? (Number(primaryBoss.z) || 0) : 0;
    _arena3dOptsScratch.bossFacing = primaryBoss ? Math.atan2(p.y - primaryBoss.y, p.x - primaryBoss.x) : 0;
    _arena3dOptsScratch.bossPose = primaryBoss
      ? (primaryBoss.attackState === 'casting'
        ? (primaryBoss.castTick < primaryBoss.castLockTick ? 'windup' : 'cast')
        : 'idle')
      : 'idle';
    _arena3dOptsScratch.bossName = primaryBoss?.displayName || primaryBoss?.name || '';
    _arena3dOptsScratch.bossId = primaryBoss?.bossId || primaryBoss?.entityId || (typeof primaryBoss?.id === 'string' ? primaryBoss.id : (primaryBoss?.archetype || ''));
    _arena3dOptsScratch.bossElement = primaryBoss?.element || 'magic_fire';
    _arena3dOptsScratch.bossColorHex = primaryBoss?.accentHex || '#f87171';
    _arena3dOptsScratch.mobs = _arenaMobActiveScratch;
    _arena3dOptsScratch.npcs = isHubFlag ? _arenaHubNpcsScratch : null;
    _arena3dOptsScratch.projectiles = _arenaProjActiveScratch;
    _arena3dOptsScratch.slashes = _arenaSlashActiveScratch;
    _arena3dOptsScratch.ambientTintHex = state.lightingOverrides?.ambientTintHex || null;
    _arena3dOptsScratch.isHub = isHubFlag;
    _arena3dOptsScratch.shrines = options.shrines || state.hubShrines || state.shrines || null;
    const hybridKpackBosses = options.hybridKpackBosses !== undefined
      ? Boolean(options.hybridKpackBosses)
      : !(typeof window !== 'undefined' && window.__KIZUNA_HYBRID_KPACK_BOSSES__ === false);
    _arena3dOptsScratch.render3dEntities = options.render3dEntities === true
      || (options.render3dEntities === undefined && typeof window !== 'undefined' && window.__KIZUNA_3D_ACTORS__ === true);
    _arena3dOptsScratch.render3dBosses = _arena3dOptsScratch.render3dEntities && !hybridKpackBosses;
    const render3dArenaFn = typeof options.renderArenaBiome3D === 'function' ? options.renderArenaBiome3D : renderArenaBiome3D;
    if (_perfOn) _tWebgl0 = performance.now();
    used3dArena = render3dArenaFn(ctx, _arena3dOptsScratch);
    if (_perfOn) _tWebgl1 = performance.now();
  }
  const use3dActors = used3dArena && _arena3dOptsScratch.render3dEntities;
  const use3dBossActors = use3dActors && _arena3dOptsScratch.render3dBosses;

  if (cueZoom > 1.001) {
    ctx.translate(viewW * 0.5, viewH * 0.5);
    ctx.scale(cueZoom, cueZoom);
    ctx.translate(-viewW * 0.5, -viewH * 0.5);
  }
  ctx.translate(-Math.round(camX) + Math.round(state.shakeOffsetX * shakeScale), -Math.round(camY) + Math.round(state.shakeOffsetY * shakeScale));

  if (floorOpts) {
    floorOpts.tick = state.tick || 0;
    floorOpts.effectCullLevel = effectCullLevel;
  }
  if (!used3dArena) {
    drawScrollingBiomeFloor(ctx, camX, camY, viewW, viewH, w, h, fx, fy, fw, fh, biome, director?.mapTier, floorOpts);
  }

  // Layer 3: Motivated Pillar Sconce Brazier Lights + Restrained Hero Lantern Rim + One-Lens Biome Grade
  const lightX = p.isDead ? (p.deadX || p.x) : p.x;
  const lightY = p.isDead ? (p.deadY || p.y) : p.y;
  const heroLightStamp = streamer?.getRadialStamp?.(
    'hero_light:220:q2',
    110,
    110,
    55,
    55,
    4,
    55,
    55,
    55,
    [
      [0, 'rgba(201, 162, 39, 0.085)'],
      [0.45, 'rgba(56, 189, 248, 0.032)'],
      [1, 'rgba(0, 0, 0, 0)'],
    ]
  );
  const pillarBrazierStamp = streamer?.getRadialStamp?.(
    'pillar_brazier_light:190:q',
    96,
    96,
    48,
    48,
    3,
    48,
    48,
    48,
    [
      [0, 'rgba(251, 146, 60, 0.20)'],
      [0.42, 'rgba(234, 88, 12, 0.10)'],
      [1, 'rgba(0, 0, 0, 0)'],
    ]
  );
  ctx.save();
  if (typeof ctx.clip === 'function' && typeof ctx.rect === 'function') {
    ctx.beginPath();
    ctx.rect(fx, fy * FLOOR_SQUASH, fw, fh * FLOOR_SQUASH);
    ctx.clip();
  }
  // Grounded warm fire pools + Ansenjeo dynamic per-cell lit stone stipple & multi-stage brazier fire
  const arenaObs = state.obstacles || [];
  const tickNow = state.tick || 0;
  if (!used3dArena && pillarBrazierStamp && pillarBrazierStamp.canvas) {
    ctx.font = '700 10px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const fireOut = _pillarFireScratch;
    const pLight = _pillarLightScratchArr[0];
    for (let oi = 0; oi < arenaObs.length; oi++) {
      const ob = arenaObs[oi];
      if (!ob) continue;
      const obSy = ob.y * FLOOR_SQUASH;
      if (ob.x + 220 < camX || ob.x - 220 > camX + viewW || obSy + 220 < camY || obSy - 220 > camY + viewH) continue;
      const flk = evaluateFireFlicker(tickNow, oi * 2.17 + 0.8);
      const rad = 185 * (0.94 + (flk - 1) * 0.18);
      ctx.globalAlpha = Math.min(1, 0.78 + (flk - 1) * 0.4);
      ctx.drawImage(pillarBrazierStamp.canvas, ob.x - rad, obSy - rad * FLOOR_SQUASH, rad * 2, rad * 2 * FLOOR_SQUASH);
      // Real-time per-cell stone luminance modulation around pillar sconce (zero allocations)
      if (effectCullLevel < 2) {
        pLight.x = ob.x;
        pLight.y = ob.y;
        pLight.radius = rad;
        pLight.intensity = 0.85 * flk;
        const ringR = 52;
        for (let si = 0; si < 8; si++) {
          const sa = (si / 8) * Math.PI * 2 + oi * 0.4;
          const cellWx = ob.x + Math.cos(sa) * ringR;
          const cellWy = ob.y + Math.sin(sa) * ringR;
          const sx = cellWx;
          const sy = cellWy * FLOOR_SQUASH;
          const lRes = evaluateRadialLightAtCell(cellWx, cellWy, _pillarLightScratchArr, tickNow, _pillarLightScratchOut);
          const lum = Math.max(0.18, Math.min(0.95, 0.16 + lRes.boost));
          ctx.globalAlpha = 0.28 * lum;
          ctx.fillStyle = '#fb923c';
          ctx.fillText(sampleStoneStippleGlyph(lum, 0, 0, si, oi), sx, sy);
        }
        // Multi-stage ASCII brazier flame fallback ONLY when WebGL 3D GLSL fire plumes are unavailable
        if (!used3dArena) {
          const baseY = obSy - (ob.height || 34) * HEIGHT_SCALE;
          for (let fi = 0; fi < 4; fi++) {
            const nh = fi / 3.2;
            const nx = ((fi % 2 === 0 ? -1 : 1) * 0.18) * (1 - nh * 0.4);
            shadeAnsenjeoFireCell(nh, nx, tickNow, oi * 3.1 + fi, fireOut);
            ctx.globalAlpha = fireOut.alpha;
            ctx.fillStyle = fireOut.colorHex;
            ctx.fillText(fireOut.glyph, ob.x + nx * 14, baseY - fi * 7);
          }
        }
      }
    }
    ctx.globalAlpha = 1;
  }
  if (!used3dArena && heroLightStamp && heroLightStamp.canvas) {
    ctx.drawImage(heroLightStamp.canvas, lightX - 220, lightY * FLOOR_SQUASH - 220 * FLOOR_SQUASH, 440, 440 * FLOOR_SQUASH);
  }
  // Unified real-time ASCII dynamic lighting & Bresenham shadows (only in 2D CPU fallback; 3D WebGL already computes full PBR + GLSL ASCII lighting)
  if (!used3dArena && effectCullLevel < 2) {
    const timeSec = tickNow / 60;
    const lxScale = ARENA_LG_COLS / viewW;
    const lyScale = ARENA_LG_ROWS / viewH;
    const waveDepth = Math.max(1, Number(state.wave) || 1);
    const depthDim = Math.max(0.55, 1 - (waveDepth - 1) * 0.032);
    const gearLightBonus = Math.min(8, (Number(p.stats?.lightRadius) || 0) / 24);
    const heroLightRadius = 13 + gearLightBonus;
    beginLightFrame(_arenaLightSolver, 0.04 * depthDim, 0.06 * depthDim, 0.11 * depthDim);
    submitTerrainObstaclesToLightSolver(_arenaLightSolver, arenaObs, camX, camY, viewW, viewH, tickNow, state.shrines || state.hubShrines || null);

    // Hero lantern + equipped bladeFinish / elemental weapon glow
    const eqEl = String(p.stats?.element || p.equipment?.rightHand?.element || p.equipment?.leftHand?.element || 'physical').toLowerCase();
    const bf = p.appearance?.bladeFinish || 'citadel_steel';
    const hRgb = _HERO_EL_RGB[eqEl] || (bf === 'frost_glass' ? _HERO_EL_RGB.frost : (bf === 'crimson_lacquer' ? _HERO_EL_RGB.fire : (bf === 'gilded_sun' ? _HERO_EL_RGB.holy : (bf === 'obsidian_ash' ? _HERO_EL_RGB.void : _HERO_EL_RGB.physical))));
    submitLightSource(_arenaLightSolver, (lightX - camX) * lxScale, (lightY * FLOOR_SQUASH - camY) * lyScale, 3.4, hRgb[0], hRgb[1], hRgb[2], 0.72, heroLightRadius, 0.10, 2.2, 0.18, true, timeSec, 7);

    // Boss phase auras
    const ens = state.enemies || [];
    for (let ei = 0; ei < ens.length; ei++) {
      const en = ens[ei];
      if (!en || !en.isBoss || en.dead) continue;
      _bossRgbScratch[0] = 251; _bossRgbScratch[1] = 113; _bossRgbScratch[2] = 133;
      _fillHexRgb(en.accentHex, _bossRgbScratch);
      submitLightSource(_arenaLightSolver, (en.x - camX) * lxScale, (en.y * FLOOR_SQUASH - camY) * lyScale, 4.2, _bossRgbScratch[0], _bossRgbScratch[1], _bossRgbScratch[2], en.phase2 ? 0.96 : 0.62, en.phase2 ? 17 : 12, 0.16, 2.8, 0.25, false, timeSec, 31 + ei);
    }

    // Active projectiles (castShadows: true for heavy/sovereign orbs, false for fast bolts)
    const lProjs = state.pools?.projectiles || [];
    let projLights = 0;
    const maxProjLights = effectCullLevel === 1 ? 6 : 14;
    for (let pi = 0; pi < lProjs.length && projLights < maxProjLights; pi++) {
      const pr = lProjs[pi];
      if (!pr || !pr.active) continue;
      const py = pr.y * FLOOR_SQUASH;
      if (pr.x + 120 < camX || pr.x - 120 > camX + viewW || py + 120 < camY || py - 120 > camY + viewH) continue;
      _projRgbScratch[0] = pr.owner === 'player' ? hRgb[0] : 251;
      _projRgbScratch[1] = pr.owner === 'player' ? hRgb[1] : 146;
      _projRgbScratch[2] = pr.owner === 'player' ? hRgb[2] : 60;
      if (pr.colorHex) _fillHexRgb(pr.colorHex, _projRgbScratch);
      const heavyOrb = (pr.radius || 0) >= 18 || Boolean(pr.isSovereign) || pr.kind === 'orb';
      submitLightSource(_arenaLightSolver, (pr.x - camX) * lxScale, (py - camY) * lyScale, 2.2, _projRgbScratch[0], _projRgbScratch[1], _projRgbScratch[2], heavyOrb ? 0.88 : 0.56, heavyOrb ? 11 : 7, 0.12, 4.0, 0.15, heavyOrb, timeSec, 200 + pi);
      projLights++;
    }

    // Active floor telegraphs & ascending souls
    const lSouls = state.ascendingSouls || [];
    for (let si = 0; si < lSouls.length && si < 6; si++) {
      const sl = lSouls[si];
      if (!sl) continue;
      _projRgbScratch[0] = 56; _projRgbScratch[1] = 189; _projRgbScratch[2] = 248;
      if (sl.colorHex) _fillHexRgb(sl.colorHex, _projRgbScratch);
      submitLightSource(_arenaLightSolver, (sl.x - camX) * lxScale, (sl.y * FLOOR_SQUASH - camY) * lyScale, 2.8, _projRgbScratch[0], _projRgbScratch[1], _projRgbScratch[2], sl.large ? 0.90 : 0.55, sl.large ? 12 : 8, 0.18, 3.0, 0.1, false, timeSec, 300 + si);
    }

    // Smooth zero-alloc offscreen lightmap composite (eliminates chunky stair-step rects while keeping ASCII razor sharp)
    if (!renderArenaFrame._lmCvs && typeof document !== 'undefined') {
      const lmc = document.createElement('canvas');
      lmc.width = ARENA_LG_COLS;
      lmc.height = ARENA_LG_ROWS;
      const lmg = lmc.getContext('2d');
      if (lmg && typeof lmg.createImageData === 'function') {
        renderArenaFrame._lmCvs = lmc;
        renderArenaFrame._lmCtx = lmg;
        renderArenaFrame._lmImg = lmg.createImageData(ARENA_LG_COLS, ARENA_LG_ROWS);
      }
    }
    const cw = viewW / ARENA_LG_COLS;
    const ch = viewH / ARENA_LG_ROWS;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    if (renderArenaFrame._lmCvs && renderArenaFrame._lmImg) {
      const px = renderArenaFrame._lmImg.data;
      for (let gy = 0; gy < ARENA_LG_ROWS; gy++) {
        for (let gx = 0; gx < ARENA_LG_COLS; gx++) {
          const pi = (gy * ARENA_LG_COLS + gx) * 4;
          sampleCellLight(_arenaLightSolver, gx, gy, _arenaLightOut);
          const exR = Math.max(0, Math.min(0.85, _arenaLightOut.r - 0.04));
          const exG = Math.max(0, Math.min(0.85, _arenaLightOut.g - 0.06));
          const exB = Math.max(0, Math.min(0.85, _arenaLightOut.b - 0.11));
          const lum = exR * 0.2126 + exG * 0.7152 + exB * 0.0722;
          if (lum <= 0.025) { px[pi] = px[pi + 1] = px[pi + 2] = 0; px[pi + 3] = 0; continue; }
          px[pi] = Math.min(255, Math.round(exR * 255 * 0.16));
          px[pi + 1] = Math.min(255, Math.round(exG * 255 * 0.16));
          px[pi + 2] = Math.min(255, Math.round(exB * 255 * 0.16));
          px[pi + 3] = 255;
        }
      }
      renderArenaFrame._lmCtx.putImageData(renderArenaFrame._lmImg, 0, 0);
      if ('imageSmoothingEnabled' in ctx) ctx.imageSmoothingEnabled = false;
      ctx.drawImage(renderArenaFrame._lmCvs, camX, camY, viewW, viewH);
    }
    if (effectCullLevel === 0) {
      ctx.font = '700 9px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (let gy = 0; gy < ARENA_LG_ROWS; gy += 2) {
        const wy = camY + (gy + 0.5) * ch;
        for (let gx = 0; gx < ARENA_LG_COLS; gx += 2) {
          sampleCellLight(_arenaLightSolver, gx, gy, _arenaLightOut);
          const lum = _arenaLightOut.lum - 0.05;
          if (lum < 0.14) continue;
          const chG = sampleLightGlyphDensity(Math.min(0.90, lum));
          if (chG === ' ' || chG === '▓') continue;
          ctx.globalAlpha = Math.min(0.76, (lum - 0.10) * 0.88);
          ctx.fillStyle = `rgb(${Math.min(255, Math.round(_arenaLightOut.r * 252))},${Math.min(250, Math.round(_arenaLightOut.g * 244))},${Math.min(255, Math.round(_arenaLightOut.b * 248))})`;
          ctx.fillText(chG, camX + (gx + 0.5) * cw, wy);
        }
      }
    }
    // Dynamic puddle reflection glint beneath hero echoing active blade/lantern color
    if (effectCullLevel < 2) {
      const refOut = shadeWaterReflectionCell(Math.round(lightX / 24), Math.round(lightY / 24), tickNow, hRgb[0], hRgb[1], hRgb[2], 0.52, _arenaReflectScratch);
      ctx.font = '700 10px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.globalAlpha = 0.28;
      ctx.fillStyle = refOut.colorHex;
      ctx.fillText(refOut.glyph, lightX - 8, lightY * FLOOR_SQUASH + 12);
      ctx.fillText('·', lightX + 9, lightY * FLOOR_SQUASH + 15);
    }
    ctx.restore();
  }
  // Biome-Specific Atmospheric Weather & Micro-Particles (falling rain + splash glints, rising embers, frost motes)
  if (effectCullLevel < 2) {
    ctx.save();
    ctx.font = '700 10px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const bWeatherId = biome?.id || 'obsidian_courtyard';
    const wCount = effectCullLevel === 1 ? 14 : 26;
    for (let wi = 0; wi < wCount; wi++) {
      const wp = sampleWeatherParticleCell(wi, tickNow, viewW, viewH, bWeatherId, _weatherParticleScratch);
      ctx.globalAlpha = wp.alpha;
      ctx.fillStyle = wp.colorHex;
      ctx.fillText(wp.glyph, camX + wp.x, camY + wp.y);
    }
    ctx.restore();
  }
  const lensGrade = resolveOneLensBiomeGrade(biome);
  if (lensGrade?.washRgba) {
    ctx.fillStyle = lensGrade.washRgba;
    ctx.fillRect(camX, camY, viewW, viewH);
  }
  ctx.restore();
  if ('imageSmoothingEnabled' in ctx) ctx.imageSmoothingEnabled = false;

  // Kinetic Boss Entrance / Defeat Floor Geometry (non-damaging spectacle — culled at level 2 under heavy load)
  const bossCue = effectCullLevel < 2 ? options.presentation?.bossCue : null;
  if (bossCue?.active) {
    const t = Math.min(1, bossCue.frame / Math.max(1, bossCue.totalFrames));
    ctx.save();
    if (bossCue.kind === 'frost_entrance') {
      const iceR = 32 + Math.sin(t * Math.PI) * 96;
      const cueBaseSy = (bossCue.y || 210) * FLOOR_SQUASH;
      ctx.strokeStyle = '#7dd3fc';
      ctx.globalAlpha = 0.65 * (1 - t * 0.45);
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      for (let s = 0; s < 6; s++) {
        const a = (Math.PI * 2 * s) / 6 + t * 0.4;
        const px = bossCue.x + Math.cos(a) * iceR;
        const py = cueBaseSy + Math.sin(a) * iceR * FLOOR_SQUASH;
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
        ctx.moveTo(bossCue.x + Math.cos(a) * r0, bossCue.y * FLOOR_SQUASH + Math.sin(a) * r0 * FLOOR_SQUASH);
        ctx.lineTo(bossCue.x + Math.cos(a) * r1, bossCue.y * FLOOR_SQUASH + Math.sin(a) * r1 * FLOOR_SQUASH);
        ctx.stroke();
      }
    } else {
      const cueAccent = bossCue.accentHex || '#c9a227';
      const ringR = 28 + Math.sin(t * Math.PI) * 86;
      const cueSy = (bossCue.y || 320) * FLOOR_SQUASH;
      ctx.strokeStyle = cueAccent;
      ctx.globalAlpha = Math.max(0, 0.72 * (1 - t * 0.42));
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(bossCue.x || (w * 0.5), cueSy, ringR, ringR * FLOOR_SQUASH, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = Math.max(0, 0.42 * (1 - t * 0.5));
      ctx.lineWidth = 1.4;
      for (let s = 0; s < 8; s++) {
        const a = (Math.PI * 2 * s) / 8 + t * 0.6;
        const r0 = ringR * 0.45;
        const r1 = ringR * 1.12;
        ctx.beginPath();
        ctx.moveTo((bossCue.x || (w * 0.5)) + Math.cos(a) * r0, cueSy + Math.sin(a) * r0 * FLOOR_SQUASH);
        ctx.lineTo((bossCue.x || (w * 0.5)) + Math.cos(a) * r1, cueSy + Math.sin(a) * r1 * FLOOR_SQUASH);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // Layer 4: Telegraphs & Floor-Plane Elliptical Hitboxes (strictly beneath actor feet)
  const hbs = state.pools.hitboxes;
  const tier1LethalActive = hasActiveTier1LethalLock(hbs);
  const tier3FxAlphaMul = tier1LethalActive ? 0.50 : 1.0;
  const cbMode = options.colorblindMode || 'off';
  const reducedFlashing = Boolean(options.reducedFlashing || options.reducedMotion);
  for (let i = 0; i < hbs.length; i++) if (hbs[i].active) drawTelegraphShape(ctx, hbs[i], pal, state.tick, cbMode, reducedFlashing);

  // Layer 4.5: Sandbox Attack Zones (Frost Stages/Blizzard/Barrier/Spires, Caltrops, Cards, Bungee Wall, Fire Seal, Honey Puddles)
  drawSandboxAttackZones(ctx, state, streamer);

  // Layer 5: Secret Floor Objects (5 Signs, 5 Feathers, 3 Stones) & Drop Skill Pickups
  for (let i = 0; i < (state.secretObjects || []).length; i++) {
    const obj = state.secretObjects[i];
    const objSy = obj.y * FLOOR_SQUASH;
    const pulse = 0.65 + Math.sin(state.tick * 0.1 + i) * 0.3;
    ctx.save();
    ctx.strokeStyle = D2_CHROME_PALETTE.antiqueGold;
    ctx.globalAlpha = pulse;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(obj.x, objSy, 20, 20 * FLOOR_SQUASH, 0, 0, Math.PI * 2);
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
    if (!blitCroppedSprite(ctx, bmp, obj.x, objSy - 10, 0.85, false)) {
      ctx.fillStyle = obj.kind === 'stone' ? '#38bdf8' : '#c9a227';
      ctx.beginPath();
      ctx.arc(obj.x, objSy - 10, 9, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.font = '700 11px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#e7d9b4';
    ctx.fillText(obj.label || obj.kind, obj.x, objSy - 32);
    ctx.restore();
  }

  // Citadel interactive exploration anchors (Cracked Cache / Ember Vent / Rune Pylon / Prism Mirror)
  for (let i = 0; i < (state.citadelProps || []).length; i++) {
    const cp = state.citadelProps[i];
    if (!cp) continue;
    const cpSy = cp.y * FLOOR_SQUASH;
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
    ctx.globalAlpha = isSpent ? 0.24 : (onCd ? 0.50 : 0.84);
    if (used3dArena) {
      // Engraved 38-deg floor sigil medallion + subtle luminous relic crystal (zero floating bracket text!)
      ctx.fillStyle = 'rgba(4, 6, 12, 0.52)';
      ctx.beginPath();
      ctx.ellipse(cp.x, cpSy, 15, 15 * FLOOR_SQUASH, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = isSpent ? '#475569' : propCol;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(cp.x, cpSy, 13.5, 13.5 * FLOOR_SQUASH, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 245, 214, 0.45)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(cp.x, cpSy, 8.5, 8.5 * FLOOR_SQUASH, 0, 0, Math.PI * 2);
      ctx.stroke();
      if (!isSpent) {
        ctx.fillStyle = propCol;
        ctx.beginPath();
        ctx.moveTo(cp.x, cpSy - 8);
        ctx.lineTo(cp.x + 5, cpSy - 2);
        ctx.lineTo(cp.x, cpSy + 3);
        ctx.lineTo(cp.x - 5, cpSy - 2);
        ctx.closePath();
        ctx.fill();
      }
    } else {
      ctx.fillStyle = 'rgba(4, 6, 12, 0.72)';
      ctx.beginPath();
      ctx.ellipse(cp.x, cpSy, 16, 16 * FLOOR_SQUASH, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = '800 12px "JetBrains Mono", Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(4, 6, 12, 0.92)';
      ctx.fillText(propGlyph, cp.x + 1, cpSy - 6);
      ctx.fillStyle = isSpent ? '#64748b' : propCol;
      ctx.fillText(propGlyph, cp.x, cpSy - 7);
    }
    ctx.restore();
  }

  // ECO-E5: Deterministic ecological micro-props (pure colored ASCII glyphs with dark outline, zero chromatic cell fills, zero-GC, culled by viewport & cullLevel)
  const ecoProps = state.ecosystemProps;
  if (ecoProps && ecoProps.length > 0 && effectCullLevel < 2) {
    const tSec = (state.tick || 0) * (1 / 60);
    const camMinX = camX - 48;
    const camMaxX = camX + viewW + 48;
    const camMinY = camY - 48;
    const camMaxY = camY + viewH + 48;
    ctx.save();
    ctx.font = '700 11px "JetBrains Mono", Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    for (let i = 0; i < ecoProps.length; i++) {
      const ep = ecoProps[i];
      if (!ep) continue;
      if (ep.x < camMinX || ep.x > camMaxX) continue;
      const epSy = ep.y * FLOOR_SQUASH;
      if (epSy < camMinY || epSy > camMaxY) continue;
      const meta = _ECO_SPECIES_RENDER_MAP[ep.speciesId]
        || (ECO_PRIORITY_ASSET_SPECS[i % ECO_PRIORITY_ASSET_SPECS.length]?.markClass === 'PETALS'
          ? _ECO_SPECIES_RENDER_MAP.flora_moonblossom
          : _ECO_SPECIES_RENDER_MAP.flora_velvet_moss);
      const specClass = BIO_ASCII_MARK_MAKING_11[meta.markClass] ? meta.markClass : 'MOSS';
      sampleEcoAnimation(meta.animProfile, tSec, ep.x * 0.01, 0, ep.y * 0.01, (i * 0.173) % 1, _ecoAnimScratch);
      const swayX = _ecoAnimScratch.rotZ * 18 + _ecoAnimScratch.dx * 6;
      const swayY = _ecoAnimScratch.dy * 4;
      const gCore = selectEcoAsciiGlyph(specClass, 0.55 + (_ecoAnimScratch.glow - 1) * 0.3, 0, 0.15);
      const gLeft = selectEcoAsciiGlyph(specClass, 0.32, 3, 0.30);
      const gRight = selectEcoAsciiGlyph(specClass, 0.38, 4, 0.30);
      const sc = ep.scale || 1;
      const gx = ep.x + swayX;
      const gy = epSy - 4 + swayY;
      ctx.globalAlpha = Math.max(0.28, Math.min(0.68, 0.48 * _ecoAnimScratch.alpha * _ecoAnimScratch.glow));
      ctx.strokeStyle = '#04060b';
      ctx.lineWidth = 2.0;
      ctx.strokeText(gLeft, gx - 7 * sc, gy + 1);
      ctx.strokeText(gRight, gx + 7 * sc, gy + 1);
      ctx.strokeText(gCore, gx, gy - 3 * sc);
      ctx.fillStyle = meta.hex;
      ctx.fillText(gLeft, gx - 7 * sc, gy + 1);
      ctx.fillText(gRight, gx + 7 * sc, gy + 1);
      ctx.fillStyle = meta.accentHex;
      ctx.fillText(gCore, gx, gy - 3 * sc);
    }
    ctx.restore();
  }

  _dropRelicPlayerScratch.x = p.x;
  _dropRelicPlayerScratch.y = p.y * FLOOR_SQUASH;
  const dropPickups = state.dropPickups;
  if (dropPickups && dropPickups.length > 0) {
    for (let i = 0; i < dropPickups.length; i++) {
      const pk = dropPickups[i];
      Object.assign(_dropRelicPkScratch, pk);
      _dropRelicPkScratch.y = pk.y * FLOOR_SQUASH;
      drawDropRelicOnCanvas(ctx, _dropRelicPkScratch, _dropRelicPlayerScratch, state.tick, i);
    }
  }
  const absorbingRelics = state.absorbingDropRelics;
  if (absorbingRelics && absorbingRelics.length > 0) {
    for (let i = 0; i < absorbingRelics.length; i++) {
      const ab = absorbingRelics[i];
      Object.assign(_dropRelicPkScratch, ab);
      _dropRelicPkScratch.y = ab.y * FLOOR_SQUASH;
      drawDropRelicOnCanvas(ctx, _dropRelicPkScratch, _dropRelicPlayerScratch, state.tick, i);
    }
  }

  // Layer 6: Ground Loot Drops
  const itemsPack = streamer?.rawPacks?.get('core_items');
  for (let i = 0; i < state.groundDrops.length; i++) {
    const drop = state.groundDrops[i];
    const dropSy = drop.y * FLOOR_SQUASH;
    const rCol = RARITY_COLORS[drop.item.rarity] || '#60a5fa';
    const bob = Math.sin(state.tick * 0.09 + i) * 3;
    if (drop.item.rarity !== 'Magic') {
      const beamStamp = getVerticalBeamStamp(rCol, 20, 70, '66');
      if (beamStamp) {
        ctx.drawImage(beamStamp, drop.x - 10, dropSy - 76, 20, 70);
      } else {
        ctx.save();
        ctx.globalAlpha = 0.28;
        ctx.fillStyle = rCol;
        ctx.fillRect(drop.x - 10, dropSy - 76, 20, 70);
        ctx.restore();
      }
    }
    ctx.fillStyle = 'rgba(2, 6, 23, 0.72)';
    ctx.beginPath();
    ctx.ellipse(drop.x, dropSy, 14, 14 * FLOOR_SQUASH, 0, 0, Math.PI * 2);
    ctx.fill();

    let drewItem = false;
    const iconCanvas = sharedItemIconAtlas.getIconCanvas(drop.item, 36, { auraOn: drop.item.rarity !== 'Magic' });
    if (iconCanvas) {
      ctx.drawImage(iconCanvas, drop.x - 18, dropSy - 26 + bob, 36, 36);
      drewItem = true;
    } else {
      const itemArt = itemsPack?.items?.[drop.item.type];
      if (itemArt) {
        const spinKey = (Math.floor(state.tick / 18) % 2 === 1 && itemArt.spinB) ? 'spinB' : 'spinA';
        const rle = itemArt[spinKey] || itemArt.spinA || itemArt.hero;
        const bmp = rle ? fetchFrameNonBlocking(streamer, 'core_items', `drop:${drop.item.type}:${spinKey}`, rle, itemsPack.palette, 1.4, 2.2, [`drop:${drop.item.type}:spinA`], 1) : null;
        if (bmp) drewItem = blitCroppedSprite(ctx, bmp, drop.x, dropSy - 8 + bob, 1.0, false);
      }
    }
    if (!drewItem) {
      ctx.fillStyle = rCol;
      ctx.beginPath();
      ctx.arc(drop.x, dropSy - 8 + bob, 7, 0, Math.PI * 2);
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
      ctx.roundRect(drop.x - tw * 0.5, dropSy - 44 + bob, tw, 18, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = rCol;
      ctx.fillText(label, drop.x, dropSy - 31 + bob);
      ctx.restore();
    }
  }

  // Layer 7: Dark Ground Contact Ovals (Happi/Sev/Mobs) + Dark Radial Cracked Boss Footplates (ROOT z=0)
  if (!use3dActors) {
    ctx.fillStyle = 'rgba(3, 6, 10, 0.66)';
    ctx.beginPath();
    ctx.ellipse(lightX, lightY * FLOOR_SQUASH, 22, 22 * FLOOR_SQUASH, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < state.enemies.length; i++) {
    const en = state.enemies[i];
    if (en.dead || en.hp <= 0) continue;
    const footY = en.y * FLOOR_SQUASH;
    if (!use3dActors) {
      const liftShrink = en.isBoss ? Math.max(0.55, 1 - (en.wz || en.liftY || 0) / 160) : 1.0;
      const shRx = en.hurtboxRadius * (en.isBoss ? 1.38 : 1.15) * liftShrink;
      const shRy = shRx * FLOOR_SQUASH;
      if (en.isBoss) {
        // Dark radial cracked contact decal / footplate beneath boss ROOT z=0
        ctx.save();
        ctx.fillStyle = 'rgba(3, 6, 10, 0.72)';
        ctx.beginPath();
        ctx.ellipse(en.x, footY, shRx, shRy, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(6, 10, 18, 0.56)';
        ctx.beginPath();
        ctx.ellipse(en.x, footY, shRx * 0.72, shRy * 0.72, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(2, 4, 8, 0.82)';
        ctx.lineWidth = 1.4;
        for (let ci = 0; ci < 7; ci++) {
          const ca = ci * 0.897597 + ((en.bossId || '').length * 0.37);
          const midR = shRx * (0.52 + (ci % 2) * 0.14);
          const endR = shRx * (0.98 + (ci % 3) * 0.08);
          const bend = (ci % 2 === 0 ? 1 : -1) * 0.16;
          ctx.beginPath();
          ctx.moveTo(en.x + Math.cos(ca) * shRx * 0.24, footY + Math.sin(ca) * shRy * 0.24);
          ctx.lineTo(en.x + Math.cos(ca + bend) * midR, footY + Math.sin(ca + bend) * midR * FLOOR_SQUASH);
          ctx.lineTo(en.x + Math.cos(ca) * endR, footY + Math.sin(ca) * endR * FLOOR_SQUASH);
          ctx.stroke();
        }
        ctx.restore();
      } else {
        ctx.fillStyle = 'rgba(3, 6, 10, 0.62)';
        ctx.beginPath();
        ctx.ellipse(en.x, footY, shRx, shRy, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Boss & Elite-only ground aura rings (Back VFX pass — strictly beneath actor body!)
    const isElite = en.entityId === 'mob_pig_elite' || en.entityId === 'mob_tank' || en.isGoldGoblin;
    if (en.isBoss || isElite) {
      ctx.save();
      ctx.strokeStyle = en.isBoss ? (en.phase2 ? 'rgba(244, 63, 94, 0.65)' : (en.accentHex || '#c9a227')) : '#facc15';
      ctx.globalAlpha = en.isBoss ? 0.55 : 0.45;
      ctx.lineWidth = en.isBoss ? 1.8 : 1.5;
      ctx.beginPath();
      const pulseR = Math.sin(state.tick * 0.1 + i) * (en.isBoss ? 3.5 : 1.5);
      const auraRx = en.hurtboxRadius * 1.38 + pulseR;
      ctx.ellipse(en.x, footY, auraRx, auraRx * FLOOR_SQUASH, 0, 0, Math.PI * 2);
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
  if (!drawActors[actorCount]) drawActors[actorCount] = { kind: 'hero', en: null, ob: null, feetY: 0 };
  drawActors[actorCount].kind = 'hero';
  drawActors[actorCount].en = null;
  drawActors[actorCount].ob = null;
  drawActors[actorCount].feetY = p.isDead ? (p.deadY || p.y) : p.y;
  actorCount++;

  // Depth-sort visible sculpted 3D-to-ASCII kiting pillars alongside Hero, Bosses & Mobs (strictly by world wy)
  const obsList = state.obstacles || [];
  for (let i = 0; i < obsList.length; i++) {
    const ob = obsList[i];
    if (!ob) continue;
    const obSy = ob.y * FLOOR_SQUASH;
    if (ob.x + 140 < camX || ob.x - 140 > camX + viewW || obSy + 180 < camY || obSy - 180 > camY + viewH) continue;
    if (!drawActors[actorCount]) drawActors[actorCount] = { kind: 'obstacle', en: null, ob: null, feetY: 0 };
    drawActors[actorCount].kind = 'obstacle';
    drawActors[actorCount].en = null;
    drawActors[actorCount].ob = ob;
    drawActors[actorCount].feetY = ob.y;
    actorCount++;
  }

  for (let i = 0; i < state.enemies.length; i++) {
    const en = state.enemies[i];
    if (en.dead || en.hp <= 0) continue;
    if (!drawActors[actorCount]) drawActors[actorCount] = { kind: 'enemy', en: null, ob: null, feetY: 0 };
    drawActors[actorCount].kind = 'enemy';
    drawActors[actorCount].en = en;
    drawActors[actorCount].ob = null;
    drawActors[actorCount].feetY = en.y;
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

  // Layer A (Actor-Safe Ground Plane): standardized dark contact shadows beneath ROOT z=0
  // for every player, boss, and mob + 0.85x hurtbox ring strictly UNDERNEATH all actor bodies.
  ctx.save();
  for (let ai = 0; ai < actorCount; ai++) {
    const actor = drawActors[ai];
    if (actor.kind === 'obstacle') continue;
    if (actor.kind === 'hero') {
      if (p.hp > 0 && !p.isDead) {
        const pSy = p.y * FLOOR_SQUASH;
        ctx.fillStyle = 'rgba(3, 6, 12, 0.56)';
        ctx.beginPath();
        ctx.ellipse(p.x, pSy + 1, 20, 8.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(2, 4, 10, 0.42)';
        ctx.beginPath();
        ctx.ellipse(p.x, pSy + 1, 11.5, 4.8, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      continue;
    }
    const en = actor.en;
    if (!en || en.dead || en.hp <= 0 || en.isSwattableMinion) continue;
    const eSy = en.y * FLOOR_SQUASH;
    const rad = en.isBoss ? Math.max(26, (en.hurtboxRadius || 32) * 0.92) : Math.max(14, (en.hurtboxRadius || 16) * 0.95);
    ctx.fillStyle = 'rgba(3, 6, 12, 0.58)';
    ctx.beginPath();
    ctx.ellipse(en.x, eSy + 1.5, rad, rad * FLOOR_SQUASH * 0.48, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  if (p.hp > 0 && !p.isDead) {
    const motionCue = computeHeroMotionCue(p, state.tick);
    const pSy = p.y * FLOOR_SQUASH;
    const innerR = (p.hurtboxRadius || 15) * ENGINE_CONSTANTS.HITBOX_FORGIVENESS_SCALE;
    ctx.save();
    ctx.strokeStyle = motionCue.hitFlash ? '#fef2f2' : pal.playerSafe;
    ctx.globalAlpha = motionCue.isDashing ? 0.68 : (motionCue.hitFlash ? 0.80 : 0.40);
    ctx.lineWidth = motionCue.isDashing ? 2.0 : 1.2;
    ctx.setLineDash(motionCue.isDashing ? [] : [4, 3]);
    const hr = p.hurtboxRadius * (motionCue.isDashing ? 1.12 : 1.0);
    ctx.beginPath();
    ctx.ellipse(p.x, pSy + motionCue.bobY * 0.25, hr, hr * FLOOR_SQUASH, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(248, 250, 252, 0.72)';
    ctx.strokeStyle = 'rgba(14, 165, 233, 0.88)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(p.x, pSy, Math.max(3.5, innerR * 0.34), 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    drawPainterlyTacticalPip(ctx, p.x, pSy, state.tick, D2_CHROME_PALETTE.antiqueGold);
  }

  // Layer C (Actor Body Pass — Y-sorted across hero, bosses, mobs, obstacles)
  for (let ai = 0; ai < actorCount; ai++) {
    const actor = drawActors[ai];
    if (actor.kind === 'obstacle') {
      // Skip 2D box pillar & static (*) text flame when real 3D fluted pillar + GLSL fire plume is rendered
      if (used3dArena) continue;
      drawSingleSculptedObstacle(ctx, actor.ob, biome.id, state.tick);
      const flk = evaluateFireFlicker(state.tick || 0, (actor.ob.x || 0) * 0.013);
      const sway = Math.sin((state.tick || 0) * 0.042 + (actor.ob.x || 0) * 0.02) * 1.4;
      const topY = actor.ob.y * FLOOR_SQUASH - 68;
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '800 11px "JetBrains Mono", Consolas, monospace';
      ctx.fillStyle = '#fb923c';
      ctx.fillText('(*)', actor.ob.x + sway * 0.4, topY + 2);
      ctx.fillStyle = flk > 1.02 ? '#fef9c3' : '#fde047';
      ctx.fillText(Math.floor((state.tick || 0) / 14) % 2 === 0 ? '^' : '*', actor.ob.x + sway, topY - 6);
      ctx.restore();
      continue;
    }
    if (actor.kind === 'hero') {
      if (p.hp > 0 && !p.isDead) {
        if (!use3dActors) {
          const heroBmp = getHeroBitmap(streamer, p);
          drawActorRimAndFillLight(ctx, p.x, p.y * FLOOR_SQUASH, 46, 86, {
            rimHex: '#7dd3fc',
            bounceHex: '#fb923c',
            keyHex: '#fef08a',
            intensity: 0.36,
          });
          const heroLights = _gatherArenaLightSourcesForActor(state, p.x, p.y * FLOOR_SQUASH);
          computeSpriteLightingEnvelope(p.x, p.y * FLOOR_SQUASH - 34, heroLights, {
            tick: state.tick || 0,
            materialResponse: 'CLOTH',
            exposure: 0.68,
            maxBackAlpha: 0.28,
            maxSideAlpha: 0.26,
            maxBounceAlpha: 0.18,
            maxCoreAlpha: 0.08,
          }, _arenaActorLightEnv);
          _arenaHeroHelpersScratch.lightEnv = _arenaActorLightEnv;
          renderHeroAvatarRig(ctx, state, p, streamer, heroBmp, _arenaHeroHelpersScratch);
        }
      } else if (!use3dActors) {
        const deadBmp = getHeroBitmap(streamer, p, 'dead');
        renderHeroAvatarRig(ctx, state, p, streamer, deadBmp, { deadBmp });
      }
      continue;
    }

    const en = actor.en;
    if (en.isBoss) {
      const visualPackKey = resolveBossVisualPackKey(streamer, en);
      if ((visualPackKey || en.packKey) && streamer) prewarmBossProjectileStamps(streamer, visualPackKey || en.packKey);
      const hasActing = Boolean(en.actingState && isActingAnimState(en.actingState));
      const actingPose = hasActing
        ? resolveActingPose(en.actingState, 'boss', Number.isFinite(en.actingProgress) ? en.actingProgress : 0.5, state.tick || 0, _bossActingScratch)
        : null;
      const dxToTarget = state.player ? (state.player.x - en.x) : 0;
      const bBmp = getBossBitmap(streamer, en, actingPose, _bossLookupScratch, dxToTarget);
      const bPack = visualPackKey ? streamer?.rawPacks?.get(visualPackKey) : null;
      const dirBossId = visualPackKey === 'boss_sora' ? 'sora' : en.bossId;
      const packFacingDir = resolveBossPackFacingDir(dirBossId, en.facingDir || 'S');
      const toeOffsetRows = getPackNeutralToeOffset(bPack, packFacingDir);
      const frameScaleGuard = computeBossFrameScaleFactor(
        bPack,
        dirBossId,
        en.attackState === 'casting',
        packFacingDir,
        en.attackId || 'A01'
      );
      const hsFreeze = (en.visualHitstopFrames || 0) > 0;
      const hsJitterX = hsFreeze ? ((state.tick % 2 === 0 ? 1 : -1) * 1.6) : 0;
      const hsJitterY = hsFreeze ? ((state.tick % 3 === 0 ? -1 : 1) * 0.9) : 0;
      const actingLift = actingPose ? (actingPose.liftY || 0) : 0;
      const actingBob = actingPose ? (actingPose.offsetY || 0) : 0;
      const drawX = en.x + hsJitterX;
      const drawY = en.y * FLOOR_SQUASH - ((en.wz || en.liftY || 0) + actingLift) * HEIGHT_SCALE + actingBob + hsJitterY;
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
      // Universal SHA-256-safe 30-Boss Runtime HD-ASCII Clarity Pass (subtle grounded aura + Phase-2 glyph embers)
      if (en.phase2) {
        ctx.save();
        ctx.font = '700 9px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const p2Glyphs = ['*', '+', '^', ':'];
        const p2Col = en.accentHex || '#fb7185';
        for (let gi = 0; gi < 6; gi++) {
          const ga = state.tick * 0.05 + gi * (Math.PI / 3);
          const gx = drawX + Math.cos(ga) * ((en.hurtboxRadius || 36) * 1.18);
          const gy = (drawY - 42) + Math.sin(ga * 1.5 + state.tick * 0.04) * 28;
          ctx.fillStyle = (gi & 1) === 0 ? p2Col : '#fde68a';
          ctx.globalAlpha = 0.58 + Math.sin(state.tick * 0.14 + gi) * 0.25;
          ctx.fillText(p2Glyphs[(gi + Math.floor(state.tick / 8)) % p2Glyphs.length], gx, gy);
        }
        ctx.restore();
      }
      const bossBreathMat = secBind?.material === 'flame_aura' || secBind?.material === 'crystal_shard' || secBind?.material === 'frost_rime'
        ? 'crystal'
        : (secBind?.material === 'fur_mane' ? 'fur' : (secBind?.material === 'wing_membrane' || secBind?.material === 'feather_plume' ? 'feather' : (secBind?.material === 'chain_link' || secBind?.material === 'armor_plate' ? 'metal' : (secBind?.material === 'silk_ribbon' ? 'silk' : 'cloth'))));
      const bossBreath = computeMaterialBreathModulation(bossBreathMat, (state.tick || 0) / 60, (en.id || 0) * 1.13);
      const bDrawX = drawX + (hsFreeze ? 0 : bossBreath.swayX * 0.45);
      const bDrawY = drawY - (hsFreeze ? 0 : bossBreath.liftY * 1.8);
      const bossCanonicalScale = resolveCanonicalBossScale(en.bossId || en.archetype || 'frost', '2d', { buffScaleMult: en.buffScaleMult || 1 }).finalScale2d;
      let bossDrawScale = bossCanonicalScale * frameScaleGuard;
      if (bBmp && bBmp.height > 0) {
        const maxBossH = Math.max(160, (state.viewH || ctx.canvas?.height || 720) * 0.45);
        if (bBmp.height * bossDrawScale > maxBossH) {
          bossDrawScale = maxBossH / bBmp.height;
        }
      }
      const bossRimHex = en.accentHex || (en.element === 'cryo' ? '#7dd3fc' : (en.element === 'void' || en.element === 'shadow' ? '#c4b5fd' : '#ffd28a'));
      const bossRimAlpha = hsFreeze ? 0.65 : (0.42 + 0.14 * Math.sin(((state.tick || 0) * 0.045) + (en.x || 0) * 0.01));
      let bossTransform = _bossLitTransformScratch;
      if (_bossLookupScratch.mirrorX) {
        _bossFlipTransformScratch.scaleX = -1;
        _bossFlipTransformScratch.offsetX = 0;
        _bossFlipTransformScratch.offsetY = 0;
        _bossFlipTransformScratch.rimColor = bossRimHex;
        _bossFlipTransformScratch.rimAlpha = bossRimAlpha;
        bossTransform = _bossFlipTransformScratch;
      } else if (_bossLookupScratch.lungeLean) {
        const leanSign = dxToTarget < 0 ? -1 : 1;
        _bossLeanTransformScratch.offsetX = leanSign * 4;
        _bossLeanTransformScratch.rotation = leanSign * 0.06;
        _bossLeanTransformScratch.rimColor = bossRimHex;
        _bossLeanTransformScratch.rimAlpha = bossRimAlpha;
        bossTransform = _bossLeanTransformScratch;
      } else {
        _bossLitTransformScratch.rimColor = bossRimHex;
        _bossLitTransformScratch.rimAlpha = bossRimAlpha;
      }
      const bossLights = _gatherArenaLightSourcesForActor(state, bDrawX, bDrawY);
      computeSpriteLightingEnvelope(bDrawX, bDrawY - 58, bossLights, {
        tick: state.tick || 0,
        materialResponse: 'FORGED_METAL',
        exposure: 0.72,
        maxBackAlpha: 0.30,
        maxSideAlpha: 0.28,
        maxBounceAlpha: 0.20,
        maxCoreAlpha: 0.09,
      }, _arenaActorLightEnv);
      bossTransform.lightEnv = _arenaActorLightEnv;
      bossTransform.lightStrength = 0.62;
      bossTransform.lightAlpha = 0.44;
      bossTransform.lightBlend = 'screen';
      if (!use3dBossActors && !blitGroundAnchoredSprite(ctx, bBmp, bDrawX, bDrawY, bossDrawScale, en.hitFlashFrames > 0 || hsFreeze, streamer, toeOffsetRows, bossTransform)) {
        const cy = drawY - 38 * (en.scale || 1);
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
      const enSy = en.y * FLOOR_SQUASH;
      if (beePack && beeRle) {
        const { cellW, cellH } = resolveCanonicalProjectileCellMetrics(beeRle, { radius: 14 });
        const beeBmp = fetchProjectileBitmap(streamer, en.bossPackKey, `bee:${en.spriteKey}`, beeRle, beePack.palette, cellW, cellH, [], 3);
        drewBee = blitCroppedSprite(ctx, beeBmp, en.x, enSy - 14, 1.0, en.hitFlashFrames > 0, streamer);
      }
      if (!drewBee) {
        drawSculptedMobAsciiFallback(ctx, { ...en, entityId: en.entityId || 'bee', isSwattableMinion: true }, en.x, enSy, state.tick, en.hitFlashFrames > 0);
      }
      ctx.fillStyle = '#fde047';
      ctx.font = '800 9px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('1-HP', en.x, enSy - 32);
      ctx.restore();
    } else {
      const mBmp = getMobBitmap(streamer, en);
      const enSy = en.y * FLOOR_SQUASH;
      const centerOffY = en.centerOffsetY || (en.hurtboxRadius + 14);
      ctx.save();
      if ((en.spawnGraceFrames || 0) > 0) {
        ctx.globalAlpha = 0.45 + 0.35 * Math.sin((en.spawnGraceFrames || 0) * 0.4);
      }
      const mobBreath = computeMaterialBreathModulation(en.archetype === 'caster' ? 'silk' : (en.archetype === 'brute' ? 'metal' : 'organic'), (state.tick || 0) / 60, (en.id || 0) * 0.77);
      const mobBaseScale = resolveNormalizedMobScale(en.mobId || en.entityId || en.archetype || 'mob_shambler', en.archetype || 'standard');
      const mobCanonicalScale = mobBaseScale * (Number.isFinite(en.buffScaleMult) && en.buffScaleMult > 0 ? en.buffScaleMult : 1.0);
      const mobLights = _gatherArenaLightSourcesForActor(state, en.x, enSy);
      computeSpriteLightingEnvelope(en.x, enSy - 24, mobLights, {
        tick: state.tick || 0,
        materialResponse: 'CLOTH',
        exposure: 0.70,
        maxBackAlpha: 0.26,
        maxSideAlpha: 0.24,
        maxBounceAlpha: 0.16,
        maxCoreAlpha: 0.07,
      }, _arenaActorLightEnv);
      _arenaMobLitScratch.lightEnv = _arenaActorLightEnv;
      _arenaMobLitScratch.rimColor = en.accentHex || '#8ca3bf';
      if (!use3dActors && !blitGroundAnchoredSprite(ctx, mBmp, en.x + mobBreath.swayX * 0.35, enSy - mobBreath.liftY * 1.4, mobCanonicalScale, en.hitFlashFrames > 0, streamer, 0, _arenaMobLitScratch)) {
        drawSculptedMobAsciiFallback(ctx, en, en.x + mobBreath.swayX * 0.35, enSy - mobBreath.liftY * 1.4, state.tick, en.hitFlashFrames > 0);
      }
      if (en.hp < en.maxHp) {
        const bw = 34;
        ctx.fillStyle = 'rgba(11, 11, 13, 0.85)';
        ctx.fillRect(en.x - bw * 0.5, enSy - centerOffY - 12, bw, 4);
        ctx.fillStyle = en.isGoldGoblin ? '#facc15' : '#f43f5e';
        ctx.fillRect(en.x - bw * 0.5, enSy - centerOffY - 12, bw * (en.hp / en.maxHp), 4);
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
      const enSyBadge = en.y * FLOOR_SQUASH - (en.centerOffsetY || (en.hurtboxRadius + 14));
      ctx.save();
      ctx.font = '800 9px monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(4, 6, 12, 0.88)';
      ctx.fillRect(en.x - 24, enSyBadge - 26, 48, 11);
      ctx.fillStyle = palA.mid || '#fef08a';
      ctx.fillText(badgeTxt, en.x, enSyBadge - 17);
      ctx.restore();
    }
  }

  // Always-On Tactical 0.85 Inner Hurtbox Core & Drop Skill Orbiters drawn cleanly above sprites
  if (p.hp > 0 && !p.isDead) {
    const dropEff = getEffectiveDropSkillState(state);
    if (dropEff.orbitCount > 0) {
      ctx.save();
      const s0 = p.dropSkillSlotA || p.dropSkillSlotB || '';
      const s1 = (p.dropSkillSlotA && p.dropSkillSlotB) ? p.dropSkillSlotB : s0;
      const slotCount = (p.dropSkillSlotA && p.dropSkillSlotB) ? 2 : (s0 ? 1 : 0);
      const orbFrame = Math.floor(state.tick / 14) % 2;
      for (let oi = 0; oi < dropEff.orbitCount; oi++) {
        const oa = state.tick * 0.065 + (Math.PI * 2 * oi) / dropEff.orbitCount;
        const ox = p.x + Math.cos(oa) * 36;
        const oy = p.y * FLOOR_SQUASH - 18 + Math.sin(oa) * 36 * FLOOR_SQUASH;
        const skA = (slotCount === 2 ? ((oi & 1) === 0 ? s0 : s1) : s0) || dropEff.fullSpec?.idA || 'FIRE';
        const skB = dropEff.isCombo ? ((slotCount === 2 ? ((oi & 1) === 0 ? s1 : s0) : s0) || dropEff.fullSpec?.idB) : null;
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

    // Drop Skill Orbiters drawn cleanly in Layer D (hurtbox ellipse & tactical pip already live in Layer A under actor bodies)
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
  const drawSingleProjectile = (pr) => {
    projStats.totalActive++;
    const prGroundY = pr.y * FLOOR_SQUASH;
    const prWz = Number.isFinite(pr.wz) ? Math.max(0, pr.wz) : (Number.isFinite(pr.elevationZ) ? Math.max(0, pr.elevationZ) : 0);
    const prScreenY = prGroundY - prWz * HEIGHT_SCALE;
    // Articulated iron chain-link tether for Brinebeard A02 anchor hook / Pork King meat hook
    if (pr.hookPullCasterId && pr.casterEntityId) {
      const hookCaster = state.enemies.find((e) => e.id === pr.casterEntityId && !e.dead);
      if (hookCaster) {
        const hx0 = hookCaster.x + (Number(pr.muzzleOffX) || 0);
        const hy0 = hookCaster.y * FLOOR_SQUASH + (Number(pr.muzzleOffY) || -28 * HEIGHT_SCALE);
        const hx1 = pr.x;
        const hy1 = prScreenY;
        if (getActiveVisualMode('vfx_brinebeard_hook') === 'BEFORE') {
          ctx.save();
          ctx.strokeStyle = '#94a3b8';
          ctx.lineWidth = 2;
          ctx.setLineDash([6, 6]);
          ctx.beginPath();
          ctx.moveTo(hx0, hy0);
          ctx.lineTo(hx1, hy1);
          ctx.stroke();
          ctx.restore();
        } else {
          drawAsciiBrinebeardHookChain(ctx, hx0, hy0, hx1, hy1, state.tick || 0, { drawHead: false });
        }
      }
    }
    // Stretched pink elastic Bungee Gum wake behind Isoka A05 4-turn cards AND subtle elastic Nen trail on all Isoka cards
    if (Array.isArray(pr.bungeePath) && pr.bungeePath.length > 0) {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      if (getActiveVisualMode('vfx_isoka_bungee_gum') === 'BEFORE') {
        ctx.strokeStyle = '#f472b6';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(pr.bungeePath[0].x, pr.bungeePath[0].y * FLOOR_SQUASH);
        for (let bi = 1; bi < pr.bungeePath.length; bi++) ctx.lineTo(pr.bungeePath[bi].x, pr.bungeePath[bi].y * FLOOR_SQUASH);
        ctx.lineTo(pr.x, prScreenY);
        ctx.stroke();
      } else {
        for (let bi = 0; bi < pr.bungeePath.length - 1; bi++) {
          drawAsciiBungeeGumTether(ctx, pr.bungeePath[bi].x, pr.bungeePath[bi].y * FLOOR_SQUASH, pr.bungeePath[bi + 1].x, pr.bungeePath[bi + 1].y * FLOOR_SQUASH, state.tick || 0, { amp: 4.0 });
        }
        const lastBp = pr.bungeePath[pr.bungeePath.length - 1];
        drawAsciiBungeeGumTether(ctx, lastBp.x, lastBp.y * FLOOR_SQUASH, pr.x, prScreenY, state.tick || 0, { amp: 4.6 });
      }
      ctx.restore();
    } else if (pr.bossId === 'isoka' && effectCullLevel === 0) {
      const cardPts = readProjectileTrailPoints(pr, _trailScratch);
      if (cardPts.length >= 2) {
        const tailStart = cardPts[0];
        ctx.save();
        ctx.globalAlpha = 0.78;
        drawAsciiBungeeGumTether(ctx, tailStart.x, tailStart.y * FLOOR_SQUASH, pr.x, prScreenY, state.tick || 0, { amp: 3.0 });
        ctx.restore();
      }
    }
    // 38° floor-plane contact shadow scaled inversely with true pr.wz height above floor
    const pLiftScale = Math.max(0.45, 1 - prWz / 220);
    const pShadowRx = Math.max(6, (pr.radius || 12) * 0.92 * pLiftScale);
    ctx.save();
    ctx.fillStyle = ONE_LENS_VALUE_LADDER.entities.shadowRgba;
    ctx.globalAlpha = 0.42 * pLiftScale;
    ctx.beginPath();
    ctx.ellipse(pr.x, prGroundY, pShadowRx, pShadowRx * FLOOR_SQUASH, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    const origPrY = pr.y;
    ctx.save();
    try {
      pr.y = prScreenY;
      if (pr.owner === 'player') {
        if (!use3dActors || !options.hasActive3dProjectiles) {
          ctx.globalAlpha = use3dActors ? 0.88 : 0.96;
          const drew = drawDenseAsciiPlayerProjectile(ctx, pr, state.tick);
          if (drew) {
            projStats.proceduralApproved++;
            projStats.proceduralAsciiDrawn++;
          }
        } else {
          // Sculpted 3D Xianxia/Wuxia projectile already rendered in Three.js pass
          projStats.proceduralApproved++;
          projStats.proceduralAsciiDrawn++;
        }
      } else {
        // Skill-bearing mob projectiles reuse dense-ASCII skill forms only when 3D actor pass is inactive
        if (pr.dropComboKey) {
          if (!use3dActors) {
            ctx.globalAlpha = 0.92;
            drawDenseAsciiPlayerProjectile(ctx, pr, state.tick);
          }
          projStats.proceduralApproved++;
          projStats.proceduralAsciiDrawn++;
        } else if (!pr.packKey && !pr.spriteKey && (pr.kind === 'mob_shot' || pr.kind === 'orb')) {
          // Always render sculpted elemental HD-ASCII mob shots (visible in BOTH 2D and 3D modes!)
          ctx.globalAlpha = use3dActors ? 0.94 : 0.98;
          drawHdAsciiProjectile(ctx, pr, state.tick);
          projStats.proceduralApproved++;
          projStats.proceduralAsciiDrawn++;
        } else {
          const bPack = pr.packKey ? streamer?.rawPacks?.get(pr.packKey) : null;
          const hdPack = streamer?.rawPacks?.get('boss_projectiles_hd_ascii') || ensureHdAsciiPackRequested(streamer);
          const packLoading = Boolean(pr.packKey && streamer?.inflight?.has(pr.packKey));
          const projCompareId = (pr.bossId && pr.attackId) ? `proj:${pr.bossId}:${pr.attackId}` : 'vfx_hd_ascii_projectiles';
          const visualMode = getActiveVisualMode(projCompareId);
          const resolved = resolveCanonicalAttackFrame(bPack, pr, state.tick, { packLoading, hdAsciiPack: hdPack, visualMode });
          let drew = false;

          if (resolved.assetState === PROJECTILE_ASSET_STATE.PROCEDURAL_EFFECT_APPROVED) {
            drawProceduralAsciiProjectile(ctx, pr, resolved.proceduralProfile, state.tick);
            drew = true;
            projStats.proceduralApproved++;
            projStats.proceduralAsciiDrawn++;
          } else if (resolved.assetState === PROJECTILE_ASSET_STATE.CANONICAL_ASSET_READY && resolved.rle && (bPack || resolved.palette)) {
            const isHdAscii = resolved.mode === 'hd_ascii';
            const drawPackKey = isHdAscii ? 'boss_projectiles_hd_ascii' : pr.packKey;
            const drawPalette = resolved.palette || bPack?.palette;
            const cw = resolved.cellW || pr.cellW || 1.65;
            const ch = resolved.cellH || pr.cellH || 2.55;
            const projFallbacks = (!isHdAscii && pr.spriteKey) ? [`bproj:${pr.spriteKey}`] : [];
            const bmp = fetchProjectileBitmap(streamer, drawPackKey, resolved.cacheKey, resolved.rle, drawPalette, cw, ch, projFallbacks, 3);

            // Real motion-history trail wake (ring buffer aligned to travelAngle, never visual spin)
            const trailPts = effectCullLevel === 0 ? readProjectileTrailPoints(pr, _trailScratch) : [];
            if (trailPts.length >= 2) {
              ctx.save();
              ctx.lineCap = 'round';
              ctx.lineJoin = 'round';
              ctx.strokeStyle = pr.colorHex || '#7dd3fc';
              for (let ti = 1; ti < trailPts.length; ti++) {
                const frac = ti / trailPts.length;
                ctx.globalAlpha = 0.08 + frac * 0.28;
                ctx.lineWidth = Math.max(1.5, Math.min(10, (pr.radius || 10) * 0.72 * frac));
                ctx.beginPath();
                ctx.moveTo(trailPts[ti - 1].x, trailPts[ti - 1].y * FLOOR_SQUASH - prWz * HEIGHT_SCALE);
                ctx.lineTo(trailPts[ti].x, trailPts[ti].y * FLOOR_SQUASH - prWz * HEIGHT_SCALE);
                ctx.stroke();
              }
              ctx.restore();
            }

            if (resolved.trailRle && effectCullLevel === 0) {
              const trailBmp = fetchProjectileBitmap(streamer, drawPackKey, resolved.trailCacheKey, resolved.trailRle, drawPalette, cw, ch, [], 2, { allowSync: false });
              if (trailBmp && trailBmp.canvas) {
                const motionAng = Number.isFinite(pr.travelAngle) ? pr.travelAngle : (pr.angle || 0);
                const tx = trailPts.length >= 2 ? trailPts[trailPts.length - 2].x : (pr.x - Math.cos(motionAng) * 14);
                const ty = (trailPts.length >= 2 ? trailPts[trailPts.length - 2].y : (origPrY - Math.sin(motionAng) * 14)) * FLOOR_SQUASH - prWz * HEIGHT_SCALE;
                ctx.save();
                ctx.globalAlpha = 0.68;
                ctx.translate(tx, ty);
                if (!resolved.alreadyOriented) {
                  ctx.rotate(motionAng);
                  if (Math.cos(motionAng) < -0.15 && typeof ctx.scale === 'function') ctx.scale(1, -1);
                }
                ctx.drawImage(trailBmp.canvas, -trailBmp.width * 0.5, -trailBmp.height * 0.5, trailBmp.width, trailBmp.height);
                ctx.restore();
              }
            }

            if (bmp && bmp.canvas) {
              ctx.translate(Math.round(pr.x), Math.round(prScreenY));
              if (!resolved.alreadyOriented) {
                ctx.rotate(pr.angle || 0);
                if (Math.cos(pr.angle || 0) < -0.15 && typeof ctx.scale === 'function') ctx.scale(1, -1);
              }
              if ('imageSmoothingEnabled' in ctx) ctx.imageSmoothingEnabled = false;
              ctx.drawImage(bmp.canvas, Math.round(-bmp.width * 0.5), Math.round(-bmp.height * 0.5), Math.round(bmp.width), Math.round(bmp.height));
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
          ctx.translate(pr.x, prScreenY);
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
    } finally {
      pr.y = origPrY;
      ctx.restore();
    }
  };

  // Pass 10a: Player projectiles strictly underneath boss telegraphs & boss projectiles
  // Dim player spam slightly when a Tier-1 lethal boss lock is active so safe zones stay crystal clear.
  for (let i = 0; i < projs.length; i++) {
    const pr = projs[i];
    if (!pr.active || pr.owner !== 'player') continue;
    if (tier3FxAlphaMul < 1) {
      ctx.save();
      ctx.globalAlpha = tier3FxAlphaMul;
      drawSingleProjectile(pr);
      ctx.restore();
    } else {
      drawSingleProjectile(pr);
    }
  }

  // Pass 10b: Re-assert active boss/enemy ground telegraphs strictly ABOVE player projectile spam
  // so 6-channel player volleys can never obscure a lethal safe zone or countdown ring.
  let hasActiveEnemyTelegraph = false;
  for (let i = 0; i < hbs.length; i++) {
    if (hbs[i].active && hbs[i].owner !== 'player') {
      hasActiveEnemyTelegraph = true;
      break;
    }
  }
  if (hasActiveEnemyTelegraph) {
    ctx.save();
    ctx.globalAlpha = 0.72;
    for (let i = 0; i < hbs.length; i++) {
      if (hbs[i].active && hbs[i].owner !== 'player') {
        drawTelegraphShape(ctx, hbs[i], pal, state.tick, cbMode, reducedFlashing);
      }
    }
    ctx.restore();
  }

  // Pass 10c: Boss & enemy projectiles strictly ON TOP at full 100% visibility
  for (let i = 0; i < projs.length; i++) {
    const pr = projs[i];
    if (!pr.active || pr.owner === 'player') continue;
    drawSingleProjectile(pr);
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
      const slSy = sl.y * FLOOR_SQUASH;
      const soulStamp = getVerticalBeamStamp(soulColor, beamW, beamH, '');
      if (soulStamp) {
        ctx.drawImage(soulStamp, sl.x - beamW * 0.5, slSy - beamH, beamW, beamH);
      } else {
        ctx.strokeStyle = soulColor;
        ctx.lineWidth = sl.large ? 6 : 3;
        ctx.beginPath();
        ctx.moveTo(sl.x, slSy);
        ctx.quadraticCurveTo(sl.x + Math.sin(sl.life * 0.25) * (sl.large ? 18 : 8), slSy - beamH * 0.5, sl.x, slSy - beamH);
        ctx.stroke();
      }

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(sl.x, slSy - beamH * 0.15, sl.large ? 7 : 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // Layer 11b: Shared Radial Wavefront Grammar (auto-dimmed 50% during Tier-1 lethal telegraph locks)
  ctx.save();
  ctx.globalAlpha = tier3FxAlphaMul;
  renderActiveRadialWavefronts(ctx, state, effectCullLevel);
  ctx.restore();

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
    const rawSx = pt.x;
    const rawSy = pt.y * FLOOR_SQUASH - (pt.wz || 0) * HEIGHT_SCALE;
    const snap = pt.gridSnapPx > 1 ? pt.gridSnapPx : 0;
    const ptSx = snap ? Math.round(rawSx / snap) * snap : rawSx;
    const ptSy = snap ? Math.round(rawSy / snap) * snap : rawSy;
    ctx.globalAlpha = Math.max(0, 1 - pt.life / pt.maxLife) * tier3FxAlphaMul;
    ctx.fillStyle = pt.colorHex;
    if (pt.glyph) ctx.fillText(pt.glyph, ptSx, ptSy);
    else ctx.fillRect(ptSx - pt.size * 0.5, ptSy - pt.size * 0.5, pt.size, pt.size);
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
    const ftSy = ft.y * FLOOR_SQUASH - 24;
    ctx.globalAlpha = Math.max(0, 1 - Math.pow(ft.life / ft.maxLife, 1.6));
    const px = Math.round(13 * ft.scale);
    ctx.font = `800 ${px}px Georgia, system-ui, serif`;
    ctx.strokeStyle = '#050608';
    ctx.lineWidth = 3;
    ctx.strokeText(ft.text, ft.x, ftSy);
    ctx.fillStyle = ft.colorHex;
    ctx.fillText(ft.text, ft.x, ftSy);
  }
  ctx.restore();
  ctx.restore();

  // Layer 14a: Screen-Space Dark-Fantasy Vignette (1/4-res cached stamp sized to viewport)
  const qVigW = Math.max(64, Math.round(viewW * 0.25));
  const qVigH = Math.max(48, Math.round(viewH * 0.25));
  const vigStamp = streamer?.getRadialStamp?.(
    `vignette_vp:${viewW}x${viewH}:q`,
    qVigW,
    qVigH,
    qVigW * 0.5,
    qVigH * 0.5,
    Math.min(qVigW, qVigH) * 0.36,
    qVigW * 0.5,
    qVigH * 0.5,
    qVigW * 0.68,
    [
      [0, 'rgba(0,0,0,0)'],
      [1, 'rgba(3, 3, 7, 0.56)'],
    ]
  );
  if (vigStamp && vigStamp.canvas) {
    ctx.drawImage(vigStamp.canvas, 0, 0, viewW, viewH);
  }

  // Layer 14b: Low-HP Pulse Border (LRU-cached full-alpha stamp modulated via globalAlpha)
  if (p.hp > 0 && p.hp / p.maxHp < 0.28) {
    const pulse = 0.22 + Math.sin(state.tick * 0.2) * 0.08;
    const qLw = Math.max(64, Math.round(viewW * 0.25));
    const qLh = Math.max(48, Math.round(viewH * 0.25));
    const lowHpStamp = streamer?.getRadialStamp?.(
      `low_hp:${viewW}x${viewH}:q`,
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
      ctx.drawImage(lowHpStamp.canvas, 0, 0, viewW, viewH);
      ctx.restore();
    }
  }

  // Layer 14c: Dota 2 / PoE2 Tactical Corner Minimap (for 4-5x scrolling dungeons)
  if ((w > viewW + 40 || h > viewH + 40) && !(activeBossCue && (activeBossCue.letterboxRatio || 0) > 0.04)) {
    if (state.showMinimap !== false) {
      drawTacticalMinimap(ctx, state, director, biome, camX, camY, viewW, viewH);
    }
  }

  // Layer 14d: In-Arena Scene Block Widescreen Letterbox & Live Caption
  if (activeBossCue && (activeBossCue.letterboxRatio || 0) > 0.005) {
    const barH = Math.max(12, Math.round(viewH * Math.min(0.18, activeBossCue.letterboxRatio)));
    const accent = activeBossCue.accentHex || '#c9a227';
    ctx.save();
    ctx.fillStyle = '#06060b';
    ctx.fillRect(0, 0, viewW, barH);
    ctx.fillRect(0, viewH - barH, viewW, barH);
    ctx.fillStyle = accent;
    ctx.globalAlpha = 0.72;
    ctx.fillRect(0, barH - 1, viewW, 1.5);
    ctx.fillRect(0, viewH - barH, viewW, 1.5);
    ctx.globalAlpha = 1;
    if (barH >= 28) {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      if (activeBossCue.label) {
        ctx.font = '700 12px "Cinzel", Georgia, serif';
        ctx.fillStyle = accent;
        ctx.fillText(String(activeBossCue.label), viewW * 0.5, barH * 0.52);
      }
      const captionLine = activeBossCue.subtitleLine || activeBossCue.subtitle || '';
      if (captionLine) {
        const speakerPrefix = activeBossCue.speaker ? `${activeBossCue.speaker}: ` : '';
        ctx.font = 'italic 14px Georgia, serif';
        ctx.fillStyle = '#f8fafc';
        ctx.fillText(`${speakerPrefix}${captionLine}`, viewW * 0.5, viewH - barH * 0.56, viewW - 88);
      }
      if (activeBossCue.controlsLocked) {
        ctx.font = '700 10px "JetBrains Mono", monospace';
        ctx.fillStyle = '#94a3b8';
        ctx.textAlign = 'right';
        ctx.fillText('[SPACE] FAST-FORWARD  ·  [ESC] SKIP', viewW - 22, viewH - Math.max(12, barH * 0.22));
      }
    }
    ctx.restore();
  }

  // Layer 15 (Dev-Only): Dual-Radius Hulls, 23° Facing Cone & Live Sim State Hash (KeyH in ?dev=1)
  if (state.debugShowHulls) {
    ctx.save();
    ctx.translate(-Math.round(camX) + (state.shakeOffsetX || 0), -Math.round(camY) + (state.shakeOffsetY || 0));
    const drawEntityHull = (ent, isHero = false) => {
      if (!ent || ent.dead || (Number.isFinite(ent.hp) && ent.hp <= 0)) return;
      const hull = resolveEntityHull(ent, { isHero, isBoss: Boolean(ent.isBoss), isElite: Boolean(ent.isElite) });
      const colR = Number(ent.collisionRadius || hull.collisionRadius);
      const bndR = Number(ent.boundRadius || ent.hurtboxRadius || hull.boundRadius);
      const facing = Number.isFinite(ent.facingRad) ? ent.facingRad : (Number.isFinite(ent.aimAngle) ? ent.aimAngle : 0);

      ctx.strokeStyle = isHero ? '#38bdf8' : (ent.isBoss ? '#f43f5e' : '#f59e0b');
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.ellipse(ent.x, ent.y * FLOOR_SQUASH, bndR, bndR * FLOOR_SQUASH, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.ellipse(ent.x, ent.y * FLOOR_SQUASH, colR, colR * FLOOR_SQUASH, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.save();
      projectTelegraphTransform(ctx, ent.x, ent.y, 0);
      ctx.fillStyle = 'rgba(250, 204, 21, 0.16)';
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.72)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, bndR + 28, facing - INSTANT_FACING_HALF_RAD, facing + INSTANT_FACING_HALF_RAD);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      const entSy = ent.y * FLOOR_SQUASH;
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.moveTo(ent.x, entSy - 4);
      ctx.lineTo(ent.x + 4, entSy);
      ctx.lineTo(ent.x, entSy + 4);
      ctx.lineTo(ent.x - 4, entSy);
      ctx.closePath();
      ctx.fill();

      ctx.font = '700 10px monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fef08a';
      ctx.fillText(`${hull.id} C:${colR} B:${bndR}`, ent.x, entSy - bndR * FLOOR_SQUASH - 6);
    };

    drawEntityHull(p, true);
    for (let i = 0; i < (state.enemies || []).length; i++) {
      drawEntityHull(state.enemies[i], false);
    }

    // Live (wx, wy) active hurtbox wireframe overlay directly atop active telegraphs for 1:1 parity inspection
    const dbgHbs = state.pools?.hitboxes || [];
    for (let i = 0; i < dbgHbs.length; i++) {
      const hb = dbgHbs[i];
      if (!hb || !hb.active || !hb.shape) continue;
      const sh = hb.shape;
      const isAct = hb.phase === 'active';
      ctx.save();
      ctx.strokeStyle = isAct ? '#22d3ee' : '#e879f9';
      ctx.lineWidth = isAct ? 2.2 : 1.35;
      ctx.setLineDash(isAct ? [] : [5, 3]);
      if (sh.kind === 'circle') {
        ctx.save();
        projectTelegraphTransform(ctx, sh.x, sh.y, 0);
        ctx.beginPath();
        ctx.arc(0, 0, sh.radius || 32, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      } else if (sh.kind === 'ellipse') {
        ctx.save();
        projectTelegraphTransform(ctx, sh.x, sh.y, sh.angle || 0);
        ctx.beginPath();
        ctx.ellipse(0, 0, sh.rx || sh.radius || 64, sh.ry || sh.radius || 44, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      } else if (sh.kind === 'capsule') {
        const r = sh.radius || 28;
        const hasEnd = sh.x2 != null && sh.y2 != null && !(sh.x2 === 0 && sh.y2 === 0 && sh.length);
        const segLen = hasEnd ? Math.hypot(sh.x2 - sh.x, sh.y2 - sh.y) : (sh.length || 120);
        const ang = hasEnd ? Math.atan2(sh.y2 - sh.y, sh.x2 - sh.x) : (sh.angle || 0);
        ctx.save();
        projectTelegraphTransform(ctx, sh.x, sh.y, ang);
        ctx.beginPath();
        ctx.roundRect(-r, -r, segLen + r * 2, r * 2, r);
        ctx.stroke();
        ctx.restore();
      } else if (sh.kind === 'swept_multi_capsule' && Array.isArray(sh.segments)) {
        for (let si = 0; si < sh.segments.length; si++) {
          const sg = sh.segments[si];
          const len = Math.hypot((sg.x2 ?? sg.x) - sg.x, (sg.y2 ?? sg.y) - sg.y);
          const ang = Math.atan2((sg.y2 ?? sg.y) - sg.y, (sg.x2 ?? sg.x) - sg.x);
          const r = sg.radius || 14;
          ctx.save();
          projectTelegraphTransform(ctx, sg.x, sg.y, ang);
          ctx.beginPath();
          ctx.roundRect(-r, -r, len + r * 2, r * 2, r);
          ctx.stroke();
          ctx.restore();
        }
      } else if (sh.kind === 'obb') {
        ctx.save();
        projectTelegraphTransform(ctx, sh.x, sh.y, sh.angle || 0);
        ctx.strokeRect(-sh.halfW, -sh.halfH, sh.halfW * 2, sh.halfH * 2);
        ctx.restore();
      } else if (sh.kind === 'ring_arc') {
        const startA = (sh.angle || 0) - (sh.halfAngle ?? Math.PI);
        const endA = (sh.angle || 0) + (sh.halfAngle ?? Math.PI);
        ctx.save();
        projectTelegraphTransform(ctx, sh.x, sh.y, 0);
        ctx.beginPath();
        ctx.arc(0, 0, sh.outerRadius || 120, startA, endA);
        if ((sh.innerRadius || 0) > 0) ctx.arc(0, 0, sh.innerRadius, endA, startA, true);
        ctx.closePath();
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
    }
    ctx.restore();

    const hashHex = state.lastStateHash || computeSimStateHash(state);
    ctx.save();
    ctx.fillStyle = 'rgba(2, 6, 23, 0.86)';
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 1;
    ctx.fillRect(14, viewH - 38, 290, 24);
    ctx.strokeRect(14, viewH - 38, 290, 24);
    ctx.fillStyle = '#fef08a';
    ctx.font = '700 11px monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`DEV HULLS [H] · TICK ${state.tick} · HASH #${hashHex}`, 22, viewH - 26);
    ctx.restore();
  }
  if (_perfOn) {
    const _tFrame1 = performance.now();
    const _webglMs = used3dArena ? (_tWebgl1 - _tWebgl0) : 0;
    const _totMs = _tFrame1 - _tFrame0;
    _lastArenaRenderSplit.webglMs = _webglMs;
    _lastArenaRenderSplit.pass3Canvas2dMs = Math.max(0, _totMs - _webglMs);
    _lastArenaRenderSplit.totalMs = _totMs;
    _lastArenaRenderSplit.used3dArena = used3dArena;
  }
}

/**
 * Dota 2 / PoE2-style Tactical Dungeon Minimap rendered in screen space (bottom-right).
 * Shows dungeon perimeter, sculpted kiting pillars, active camera viewport box, Bosses, Elites,
 * Mobs, Drop Relics, Secret Stones/Signs, and Happi's live heading.
 */
function drawTacticalMinimap(ctx, state, director, biome, camX, camY, viewW, viewH) {
  if (state.showMinimap === false) return;
  const mmW = 164;
  const mmH = 104;
  const padRight = 14;
  const padBottom = 14;
  const x0 = viewW - mmW - padRight;
  const y0 = viewH - mmH - padBottom;
  const w = Math.max(1, state.arenaW || 2880);
  const h = Math.max(1, state.arenaH || 1920);
  const sx = mmW / w;
  const sy = mmH / h;
  const mapX = x0;
  const mapY = y0;
  const mapW = mmW;
  const mapH = mmH;

  ctx.save();
  // Translucent Zelda OoT corner map (zero opaque slab / heavy bronze border / header bar)
  ctx.fillStyle = 'rgba(5, 8, 14, 0.34)';
  ctx.fillRect(x0, y0, mmW, mmH);
  ctx.strokeStyle = 'rgba(212, 169, 56, 0.38)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x0 + 0.5, y0 + 0.5, mmW - 1, mmH - 1);

  // Sculpted kiting pillars (slate stone dots)
  const obs = state.obstacles || [];
  ctx.fillStyle = 'rgba(148, 163, 184, 0.62)';
  for (let i = 0; i < obs.length; i++) {
    const ob = obs[i];
    const ox = mapX + ob.x * sx;
    const oy = mapY + ob.y * sy;
    const or = Math.max(2.6, (ob.radius || 42) * sx);
    ctx.beginPath();
    ctx.arc(ox, oy, or, 0, Math.PI * 2);
    ctx.fill();
  }

  // Secret relics (violet/gold stars)
  for (let i = 0; i < (state.secretObjects || []).length; i++) {
    const so = state.secretObjects[i];
    ctx.fillStyle = '#c084fc';
    ctx.fillRect(mapX + so.x * sx - 2, mapY + so.y * sy - 2, 4, 4);
  }

  // Drop skill relics (cyan diamonds)
  for (let i = 0; i < (state.dropPickups || []).length; i++) {
    const pk = state.dropPickups[i];
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(mapX + pk.x * sx - 1.5, mapY + pk.y * sy - 1.5, 3, 3);
  }

  // Active camera viewport rectangle (subtle gold frustum)
  ctx.strokeStyle = 'rgba(201, 162, 39, 0.55)';
  ctx.lineWidth = 1;
  ctx.strokeRect(mapX + camX * sx, mapY + (camY / FLOOR_SQUASH) * sy, Math.min(mapW, viewW * sx), Math.min(mapH, (viewH / FLOOR_SQUASH) * sy));

  // Enemies: Mobs (small rose), Elites (amber), Bosses (pulsing crimson diamond)
  const pulse = 0.7 + Math.sin((state.tick || 0) * 0.16) * 0.3;
  for (let i = 0; i < (state.enemies || []).length; i++) {
    const en = state.enemies[i];
    if (!en || en.dead || en.hp <= 0) continue;
    const ex = mapX + en.x * sx;
    const ey = mapY + en.y * sy;
    if (en.isBoss) {
      ctx.fillStyle = '#f43f5e';
      ctx.globalAlpha = pulse;
      ctx.beginPath();
      ctx.moveTo(ex, ey - 4.5);
      ctx.lineTo(ex + 4.5, ey);
      ctx.lineTo(ex, ey + 4.5);
      ctx.lineTo(ex - 4.5, ey);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1;
    } else if (en.isElite) {
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.arc(ex, ey, 2.6, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#fb7185';
      ctx.fillRect(ex - 1.3, ey - 1.3, 2.6, 2.6);
    }
  }

  // Happi (Hero): Bright antique gold marker + facing pip
  const p = state.player;
  if (p) {
    const hx = mapX + p.x * sx;
    const hy = mapY + p.y * sy;
    const ang = Number.isFinite(p.aimAngle) ? p.aimAngle : -Math.PI * 0.5;
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(hx, hy, 3.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(hx, hy);
    ctx.lineTo(hx + Math.cos(ang) * 6.5, hy + Math.sin(ang) * 6.5);
    ctx.stroke();
  }
  ctx.restore();
}
