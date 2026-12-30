/**
 * KIZUNA — Real 3D Three.js World Scenes (Title Cathedral + 38° Orthographic Arenas + 3D Entities)
 *
 * Renders dark-fantasy gothic environments, articulated 3D PBR entities (Hero, NPCs,
 * 30-Boss Roster, Mobs), volumetric 3D projectiles, curved slash arcs, and cinematic
 * cutscene cameras through the unified GPU GLSL Post-Process ASCII Shader
 * (WebglAsciiRenderer) with:
 *   - Seamless procedural 256x256 PBR normal, roughness & AO maps
 *   - ACESFilmicToneMapping (exposure 1.15) + PCFShadowMap shadows
 *   - Universal LIGHT_ARCHETYPES broad-spectrum desaturated bounce lights
 *     (golden-cream firelight turns cool slate stone into sandstone/bronze; zero rainbow banding!)
 *   - Non-periodic fBM swirling pools & portals (zero radial sine-wave Moire!)
 *   - Shader Pass Mode debugger (FINAL_ASCII / LIT_3D_PBR / NORMALS_AND_DEPTH)
 *
 * Exact 38° Orthographic Camera Identity (mirrors projection_38deg.mjs):
 *   Three.js world: X = wx * S, Y = wz * S, Z = wy * S
 *   Camera offset:  (0, +D * sin(38°), +D * cos(38°)) looking at target
 *   Screen coords:  sx = wx, sy = wy * sin(38°) - wz * cos(38°)
 *
 * Zero hot-loop heap allocations.
 */

import * as THREE from 'three';
import {
  BAKE_PITCH_DEG,
  FLOOR_SQUASH,
  HEIGHT_SCALE,
  resolveUnified3dEntityScale,
} from './projection_38deg.mjs';
import { LIGHT_ARCHETYPES, getLightArchetype } from '../engine/ascii_light_solver.mjs';
import {
  createWebglAsciiRenderer,
  applyUnifiedStudioEnvironment,
  createProceduralFireMaterial,
  createProceduralPbrMaps,
  tagAsciiMaterialFamily,
  MATERIAL_FAMILIES_15,
  isWebGlSupported,
  getActiveShaderPassMode,
  setActiveShaderPassMode,
  cycleActiveShaderPassMode,
  SHADER_PASS_MODES,
  getGlobalShaderDiagnostics,
  subscribeShaderDiagnostics,
  syncShaderDiagnosticBanner,
} from './webgl_ascii_shader.mjs';
import { createSceneIntrospectionBridge } from './scene_introspection_bridge.mjs';
import {
  DEFAULT_FORGE_RECIPES,
  buildCharacterRigFromRecipe,
  applyForgePose,
  updateRigDynamicFx3D,
  disposeRigResources,
} from './kizuna_modular_part_kit.mjs';
import {
  buildEngineeredPillar,
  buildEngineeredArchedButtress,
  buildRecessedCeramicChannel,
  buildStonePlanterBed,
  buildProportionedRitualBrazier,
  buildCrossBeamPurlinArcade,
  BIOME_PILLAR_ORDER_MAP,
} from './architectural_block_kit.mjs';
import { HERO_AVATAR_RECIPES, MOB_ROSTER_RECIPES } from './kizuna_avatars_mobs_items_3d.mjs';
import {
  loadAsciiGlbAsset,
  loadCustomPbrTextureSet,
  stepGlbAnimationMixer,
  disposeAsciiGlbAsset,
} from './glb_ascii_loader.mjs';
import { getBiomeArtBible, UNIVERSE_BIOME_BIBLE } from './universe_art_bible.mjs';
import {
  createOrganicSoilTexture,
  createFissuredBarkTexture,
  createMossyRockTexture,
  buildBranchingFloweringTree,
  buildBranchingGinkgoTree,
  buildBranchingCypressTree,
  buildBranchingWindsweptPine,
  buildHangingIvyVine,
  buildFernRosette,
  buildGrassAndReedsClump,
  buildMoundedSoilBed,
  buildSculptedBoulderCluster,
  buildSeepShelfPolypore3D,
  buildQuartzCapMushroomCluster3D,
  buildMoonblossomTuft3D,
  buildAmbientMothCluster3D,
  buildSporeDriftCluster3D,
} from './sanctuary_flora_and_terrain.mjs';
import {
  sampleEcoAnimation,
  ECO_E4_CANDIDATE_SITES,
} from './ecosystem_art_and_animation.mjs';
import {
  createGrounded3dLocoState,
  stepGrounded3dLocomotion,
} from './grounded_locomotion_3d.mjs';
import {
  PORTAL_VERT,
  PORTAL_FRAG,
  MIST_FRAG,
  SHARED_FBM_GLSL,
  LIQUID_POOL_FRAG,
  LIQUID_POOL_AUX_FRAG,
  buildFlutedPillar,
  buildWarlockStatue,
  buildModularCitadelColumn,
  buildModularCitadelArch,
  buildModularCitadelStairSection,
  buildModularCitadelBrazier,
  buildModularCitadelSculpture,
  buildModularCitadelNatureElement,
  buildModularCitadelPortal,
} from './world_scene_modular_kit.mjs';
export {
  createGrounded3dLocoState,
  stepGrounded3dLocomotion,
  buildModularCitadelColumn,
  buildModularCitadelArch,
  buildModularCitadelStairSection,
  buildModularCitadelBrazier,
  buildModularCitadelSculpture,
  buildModularCitadelNatureElement,
  buildModularCitadelPortal,
};

const WORLD_SCALE = 0.02; // 100 arena px = 2.0 Three.js units

// ---------------------------------------------------------------------------
// Cached Nano Banana Hand-Painted Biome Texture Loader (Browser-Safe, Zero Allocs)
// ---------------------------------------------------------------------------
const _biomeAlbedoCache = new Map();
let _sharedTexLoader = null;

function getBiomePaintedAlbedoTexture(biomeId = 'obsidian_courtyard', renderer = null, repeatX = 6, repeatY = 6) {
  if (typeof window === 'undefined' || typeof Image === 'undefined') return null;
  const bible = getBiomeArtBible(biomeId);
  const url = bible?.nanoBananaTextureUrl;
  if (!url) return null;
  const cacheKey = `${biomeId}:${repeatX}:${repeatY}`;
  const existing = _biomeAlbedoCache.get(cacheKey);
  if (existing) return existing;
  try {
    if (!_sharedTexLoader) _sharedTexLoader = new THREE.TextureLoader();
    const tex = _sharedTexLoader.load(url);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    if (renderer?.capabilities?.getMaxAnisotropy) {
      tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    }
    _biomeAlbedoCache.set(cacheKey, tex);
    return tex;
  } catch (_) {
    return null;
  }
}

const _citadelTexCache = new Map();
function buildFastMasonryTexture(renderer = null, repeatX = 2, repeatY = 2) {
  if (typeof document === 'undefined') return null;
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const g = c.getContext('2d');
  if (!g) return null;
  // Base warm-cool weathered limestone/basalt undertone (zero flat monochrome grey!)
  g.fillStyle = '#5c6168';
  g.fillRect(0, 0, size, size);
  let seed = 1337;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  // Running-bond ashlar stones with unmistakable oil-painted warm ochre / terracotta-sand / mossy-olive / cool-indigo shifts
  const rows = 6;
  const rowH = size / rows;
  const tones = [
    [138, 108, 76],  // warm ochre sandstone
    [72, 92, 118],   // cool moonlit blue-slate
    [118, 96, 82],   // weathered umber limestone
    [62, 78, 104],   // deep ultramarine shadow slab
    [142, 114, 72],  // golden-ochre worn flagstone
    [82, 96, 84],    // damp mossy slate-olive
    [104, 88, 92],   // cool ironstone violet-grey
  ];
  for (let r = 0; r < rows; r++) {
    const cols = 3;
    const offset = (r % 2) * (size / (cols * 2)) + ((r * 37) % 19) - 9;
    for (let col = -1; col <= cols; col++) {
      const w = (size / cols) + (rnd() - 0.5) * 14;
      const x = col * (size / cols) + offset;
      const y = r * rowH;
      const t = tones[Math.floor(rnd() * tones.length)];
      const j = (rnd() - 0.5) * 28;
      const cr = Math.max(32, Math.min(188, Math.round(t[0] + j)));
      const cg = Math.max(34, Math.min(178, Math.round(t[1] + j * 0.88)));
      const cb = Math.max(40, Math.min(184, Math.round(t[2] + j * 0.82)));
      g.fillStyle = `rgb(${cr},${cg},${cb})`;
      g.fillRect(x + 2, y + 2, w - 4, rowH - 4);
      // Warm mineral scumble highlight along top bevel + deep indigo glaze seam at bottom
      g.fillStyle = `rgba(218,196,158,${(0.10 + rnd() * 0.12).toFixed(3)})`;
      g.fillRect(x + 2, y + 2, w - 4, 5);
      g.fillStyle = `rgba(22,28,44,${(0.24 + rnd() * 0.18).toFixed(3)})`;
      g.fillRect(x + 2, y + rowH - 6, w - 4, 4);
    }
  }
  // Broad painterly warm/cool mineral washes (kills flat single-color stone expanses!)
  for (let i = 0; i < 520; i++) {
    const px = rnd() * size;
    const py = rnd() * size;
    const rad = 8 + rnd() * 32;
    const pick = rnd();
    g.fillStyle = pick > 0.62
      ? `rgba(176,124,68,${(0.06 + rnd() * 0.09).toFixed(3)})`
      : (pick > 0.28
        ? `rgba(48,72,108,${(0.07 + rnd() * 0.10).toFixed(3)})`
        : `rgba(68,94,70,${(0.06 + rnd() * 0.08).toFixed(3)})`);
    g.beginPath();
    g.arc(px, py, rad, 0, Math.PI * 2);
    g.fill();
  }
  // Fine stone pitting & organic crack speckles
  for (let i = 0; i < 720; i++) {
    const px = rnd() * size;
    const py = rnd() * size;
    g.fillStyle = rnd() > 0.5 ? 'rgba(216,198,168,0.12)' : 'rgba(20,24,38,0.18)';
    g.fillRect(px, py, 2 + rnd() * 4, 1 + rnd() * 3);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  if (renderer?.capabilities?.getMaxAnisotropy) {
    tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  }
  tex.needsUpdate = true;
  return tex;
}

function getCitadelSurfaceTexture(url, renderer = null, repeatX = 2, repeatY = 2) {
  if (typeof window === 'undefined' || typeof Image === 'undefined' || !url) return null;
  const cacheKey = `${url}:${repeatX}:${repeatY}`;
  const existing = _citadelTexCache.get(cacheKey);
  if (existing) return existing;
  try {
    // Eliminate 4.83s cold-boot HTTP stall from 1.15MB weathered_masonry_tex JPG while adding richer warm/cool ashlar color variation!
    if (String(url).includes('weathered_masonry_tex_1798202763264')) {
      const fastTex = buildFastMasonryTexture(renderer, repeatX, repeatY);
      if (fastTex) {
        _citadelTexCache.set(cacheKey, fastTex);
        return fastTex;
      }
    }
    if (!_sharedTexLoader) _sharedTexLoader = new THREE.TextureLoader();
    const tex = _sharedTexLoader.load(url);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    if (renderer?.capabilities?.getMaxAnisotropy) {
      tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    }
    _citadelTexCache.set(cacheKey, tex);
    return tex;
  } catch (_) {
    return null;
  }
}

function createContactShadowMaterial() {
  return new THREE.MeshBasicMaterial({
    color: 0x04060b,
    transparent: true,
    opacity: 0.44,
    depthWrite: false,
  });
}

// ---------------------------------------------------------------------------
// Live Drop-In .GLB Model & Custom PBR Texture Override Registry
// ---------------------------------------------------------------------------
const _customPbrState = {
  version: 0,
  target: 'floor',
  diffuseName: '',
  normalName: '',
  roughnessName: '',
  textureSet: null,
};

const _glbOverrideState = {
  hero: { version: 0, name: '', url: '', scale: 1.0, rotY: 0, offsetX: 0, offsetZ: 0, asset: null },
  boss: { version: 0, name: '', url: '', scale: 1.0, rotY: 0, offsetX: 0, offsetZ: 0, asset: null },
  prop: { version: 0, name: '', url: '', scale: 1.0, rotY: 0, offsetX: 0, offsetZ: -2.0, asset: null },
};

export async function setArenaCustomPbrTextures(opts = {}) {
  const prevSet = _customPbrState.textureSet;
  const texSet = await loadCustomPbrTextureSet({
    diffuseUrl: opts.diffuseUrl,
    normalUrl: opts.normalUrl,
    roughnessUrl: opts.roughnessUrl,
    aoUrl: opts.aoUrl,
    repeatX: Number(opts.repeatX) || 1,
    repeatY: Number(opts.repeatY) || 1,
    normalStrength: Number(opts.normalStrength) || 2.4,
  });
  _customPbrState.target = opts.target === 'wall' || opts.target === 'both' ? opts.target : 'floor';
  _customPbrState.diffuseName = String(opts.diffuseName || opts.diffuseUrl || 'Custom Diffuse');
  _customPbrState.normalName = String(opts.normalName || (opts.normalUrl ? 'Custom Normal' : 'Auto Sobel'));
  _customPbrState.roughnessName = String(opts.roughnessName || (opts.roughnessUrl ? 'Custom Roughness' : 'Auto Sobel'));
  _customPbrState.textureSet = texSet;
  _customPbrState.version++;
  if (prevSet && prevSet !== texSet) {
    try { prevSet.dispose?.(); } catch (_) {}
  }
  return {
    version: _customPbrState.version,
    target: _customPbrState.target,
    hasDiffuse: Boolean(texSet.map),
    hasNormal: Boolean(texSet.normalMap),
    hasRoughness: Boolean(texSet.roughnessMap),
  };
}

export function clearArenaCustomPbrTextures() {
  const prevSet = _customPbrState.textureSet;
  _customPbrState.textureSet = null;
  _customPbrState.diffuseName = '';
  _customPbrState.normalName = '';
  _customPbrState.roughnessName = '';
  _customPbrState.version++;
  if (prevSet) {
    try { prevSet.dispose?.(); } catch (_) {}
  }
  return _customPbrState.version;
}

export async function setGlbPreviewOverride(opts = {}) {
  const role = opts.role === 'hero' || opts.role === 'prop' ? opts.role : 'boss';
  const slot = _glbOverrideState[role];
  const prevAsset = slot.asset;
  const defaultHeight = role === 'boss' ? 2.85 : (role === 'hero' ? 2.05 : 2.35);
  const asset = await loadAsciiGlbAsset(opts.source || opts.buffer || opts.url, {
    targetHeight: Number(opts.targetHeight) || defaultHeight,
    name: `glb_${role}_${opts.name || 'custom'}`,
  });
  slot.asset = asset;
  slot.name = String(opts.name || opts.url || 'custom.glb');
  slot.url = typeof opts.url === 'string' ? opts.url : '';
  slot.scale = Number.isFinite(opts.scale) ? Math.max(0.25, Math.min(3.5, opts.scale)) : 1.0;
  slot.rotY = Number.isFinite(opts.rotY) ? opts.rotY : 0;
  slot.offsetX = Number.isFinite(opts.offsetX) ? opts.offsetX : 0;
  slot.offsetZ = Number.isFinite(opts.offsetZ) ? opts.offsetZ : (role === 'prop' ? -2.0 : 0);
  slot.version++;
  if (prevAsset && prevAsset !== asset) {
    try { disposeAsciiGlbAsset(prevAsset); } catch (_) {}
  }
  return {
    role,
    name: slot.name,
    meshCount: asset.meshCount,
    materialCount: asset.materialCount,
    vertexCount: asset.vertexCount,
    animations: (asset.animations || []).map((c) => c.name || 'clip'),
    bounds: asset.bounds,
    version: slot.version,
  };
}

export function updateGlbPreviewTransform(role, transform = {}) {
  const slot = _glbOverrideState[role === 'hero' || role === 'prop' ? role : 'boss'];
  if (!slot) return null;
  if (Number.isFinite(transform.scale)) slot.scale = Math.max(0.25, Math.min(3.5, transform.scale));
  if (Number.isFinite(transform.rotY)) slot.rotY = transform.rotY;
  if (Number.isFinite(transform.offsetX)) slot.offsetX = transform.offsetX;
  if (Number.isFinite(transform.offsetZ)) slot.offsetZ = transform.offsetZ;
  if (transform.animSlot && slot.asset?.playSlot) {
    slot.asset.playSlot(transform.animSlot);
  }
  return getGlbPipelineState();
}

export function clearGlbPreviewOverride(role = 'all') {
  const roles = role === 'all' ? ['hero', 'boss', 'prop'] : [role === 'hero' || role === 'prop' ? role : 'boss'];
  for (const r of roles) {
    const slot = _glbOverrideState[r];
    if (!slot) continue;
    const prev = slot.asset;
    slot.asset = null;
    slot.name = '';
    slot.url = '';
    slot.version++;
    if (prev) {
      try { disposeAsciiGlbAsset(prev); } catch (_) {}
    }
  }
  return getGlbPipelineState();
}

export function getGlbPipelineState() {
  return {
    customPbr: {
      active: Boolean(_customPbrState.textureSet),
      version: _customPbrState.version,
      target: _customPbrState.target,
      diffuseName: _customPbrState.diffuseName,
      normalName: _customPbrState.normalName,
      roughnessName: _customPbrState.roughnessName,
    },
    glbOverrides: {
      hero: _glbOverrideState.hero.asset ? {
        name: _glbOverrideState.hero.name,
        url: _glbOverrideState.hero.url,
        scale: _glbOverrideState.hero.scale,
        rotY: _glbOverrideState.hero.rotY,
        meshCount: _glbOverrideState.hero.asset.meshCount,
        bounds: _glbOverrideState.hero.asset.bounds,
        animations: (_glbOverrideState.hero.asset.animations || []).map((c) => c.name || 'clip'),
      } : null,
      boss: _glbOverrideState.boss.asset ? {
        name: _glbOverrideState.boss.name,
        url: _glbOverrideState.boss.url,
        scale: _glbOverrideState.boss.scale,
        rotY: _glbOverrideState.boss.rotY,
        meshCount: _glbOverrideState.boss.asset.meshCount,
        bounds: _glbOverrideState.boss.asset.bounds,
        animations: (_glbOverrideState.boss.asset.animations || []).map((c) => c.name || 'clip'),
      } : null,
      prop: _glbOverrideState.prop.asset ? {
        name: _glbOverrideState.prop.name,
        url: _glbOverrideState.prop.url,
        scale: _glbOverrideState.prop.scale,
        rotY: _glbOverrideState.prop.rotY,
        offsetX: _glbOverrideState.prop.offsetX,
        offsetZ: _glbOverrideState.prop.offsetZ,
        meshCount: _glbOverrideState.prop.asset.meshCount,
        bounds: _glbOverrideState.prop.asset.bounds,
        animations: (_glbOverrideState.prop.asset.animations || []).map((c) => c.name || 'clip'),
      } : null,
    },
  };
}

// Expose shader pass controls safely for ?dev=1 hotkey & Playwright dual-mode capture
export { SHADER_PASS_MODES, getGlobalShaderDiagnostics, subscribeShaderDiagnostics, syncShaderDiagnosticBanner };
export function getShaderPassMode() { return getActiveShaderPassMode(); }
export function setShaderPassMode(mode) { return setActiveShaderPassMode(mode); }
export function cycleShaderPassMode() { return cycleActiveShaderPassMode(); }

if (typeof window !== 'undefined') {
  window.__KIZUNA_SET_SHADER_PASS__ = (mode) => setActiveShaderPassMode(mode);
  window.__KIZUNA_GET_SHADER_PASS__ = () => getActiveShaderPassMode();
  window.__KIZUNA_CYCLE_SHADER_PASS__ = () => cycleActiveShaderPassMode();
  window.__KIZUNA_3D_DIAG__ = () => getThreeWorldDiagnostics();
  window.__KIZUNA_SHADER_DIAG_SUMMARY__ = () => getGlobalShaderDiagnostics();
  window.__KIZUNA_SAMPLE_GLYPH_TELEMETRY__ = (target = 'active', stride = 4) => sampleActiveGlyphTelemetry(target, stride);
  window.__KIZUNA_SET_GLB_OVERRIDE__ = (opts) => setGlbPreviewOverride(opts);
  window.__KIZUNA_UPDATE_GLB_TRANSFORM__ = (role, t) => updateGlbPreviewTransform(role, t);
  window.__KIZUNA_CLEAR_GLB_OVERRIDE__ = (role) => clearGlbPreviewOverride(role);
  window.__KIZUNA_SET_CUSTOM_PBR__ = (opts) => setArenaCustomPbrTextures(opts);
  window.__KIZUNA_CLEAR_CUSTOM_PBR__ = () => clearArenaCustomPbrTextures();
  window.__KIZUNA_GLB_STATE__ = () => getGlbPipelineState();
}

// Reusable scratch objects (ZERO per-frame allocations)
const _dummy = new THREE.Object3D();
const _tmpColor = new THREE.Color();
const _tmpColorB = new THREE.Color();

// Rich polychrome dark-fantasy biome palettes (warm vs cool architectural contrast + jewel accents
// that engage all 8 material banks of the 128-glyph WebGL2 shader while preserving clear combat readability!)
const BIOME_3D_PALETTES = Object.freeze({
  obsidian_courtyard: {
    fogHex: 0x0a1020,
    fogDensity: 0.0044,
    stoneHex: 0x354663,
    stoneHiHex: 0x5c6880,
    wallHex: 0x384661,
    trimHex: 0xd9ad4e,
    accentHex: 0x3d8f7d,
    moonHex: 0xfff0cc,
    hemiSkyHex: 0x7b98c7,
    hemiGroundHex: 0x332a24,
    brazierArchetype: 'fire_brazier',
    poolHex: 0x16405e,
    poolEmissive: 0x4cc9eb,
    foliageHex: 0x466350,
    hasFoliage: true,
    hasPools: true,
    pbrFloorKind: 'stone_brick',
    pbrWallKind: 'cracked_basalt',
    shadowFloorHex: '#04060d',
  },
  amber_catacombs: {
    fogHex: 0x120b06,
    fogDensity: 0.0052,
    stoneHex: 0x543c26,
    stoneHiHex: 0x735232,
    wallHex: 0x47311f,
    trimHex: 0xe2b34f,
    accentHex: 0x3a8c7c,
    moonHex: 0xffe4b8,
    hemiSkyHex: 0xb8926a,
    hemiGroundHex: 0x382518,
    brazierArchetype: 'torch',
    poolHex: 0x4f3012,
    poolEmissive: 0xe6983e,
    foliageHex: 0x628044,
    hasFoliage: false,
    hasPools: false,
    pbrFloorKind: 'cracked_basalt',
    pbrWallKind: 'stone_brick',
    shadowFloorHex: '#060402',
  },
  sunken_foundry: {
    fogHex: 0x100a09,
    fogDensity: 0.0050,
    stoneHex: 0x383f52,
    stoneHiHex: 0x52576b,
    wallHex: 0x333747,
    trimHex: 0xd49144,
    accentHex: 0x48948a,
    moonHex: 0xf7d8b5,
    hemiSkyHex: 0x94847a,
    hemiGroundHex: 0x382018,
    brazierArchetype: 'fire_brazier',
    poolHex: 0x873212,
    poolEmissive: 0xff8d3b,
    foliageHex: 0x5c6e46,
    hasFoliage: false,
    hasPools: true,
    pbrFloorKind: 'cracked_basalt',
    pbrWallKind: 'verdigris_copper',
    shadowFloorHex: '#060304',
  },
  briar_abyss: {
    fogHex: 0x071213,
    fogDensity: 0.0052,
    stoneHex: 0x2a4547,
    stoneHiHex: 0x3c5f61,
    wallHex: 0x243b3e,
    trimHex: 0xb8a35a,
    accentHex: 0x42a87c,
    moonHex: 0xdaf2ec,
    hemiSkyHex: 0x6ca39e,
    hemiGroundHex: 0x1f362e,
    brazierArchetype: 'magic_poison',
    poolHex: 0x164742,
    poolEmissive: 0x4cd6b4,
    foliageHex: 0x446b54,
    hasFoliage: true,
    hasPools: true,
    pbrFloorKind: 'moss',
    pbrWallKind: 'cracked_basalt',
    shadowFloorHex: '#030708',
  },
  astral_sanctum: {
    fogHex: 0x0b091c,
    fogDensity: 0.0046,
    stoneHex: 0x37345c,
    stoneHiHex: 0x4e4a7d,
    wallHex: 0x2f2c52,
    trimHex: 0xe6c467,
    accentHex: 0x6d9ef2,
    moonHex: 0xe8e0ff,
    hemiSkyHex: 0x8d86cc,
    hemiGroundHex: 0x2b2447,
    brazierArchetype: 'magic_void',
    poolHex: 0x262866,
    poolEmissive: 0x9e8cff,
    foliageHex: 0x5c85b0,
    hasFoliage: false,
    hasPools: true,
    pbrFloorKind: 'carved_marble',
    pbrWallKind: 'stained_crystal',
    shadowFloorHex: '#04030b',
  },
});

// Deterministic hash (zero allocations)
function hash2(x, y, seed = 1) {
  let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(seed | 0, 1442695041);
  n = (n ^ (n >>> 13)) | 0;
  n = Math.imul(n, 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

// Helper: Bind cached procedural PBR normal/roughness/AO maps cleanly to a material (supports weathering variants!)
function makePbrMaterial(kind, opts = {}) {
  // Bucket procedural map variants (<=2 seeds, 0.5 crack/chip steps) so Start Screen shares cached 128x128 PBR maps
  const bucketSeed = opts.seed ? ((Math.abs(opts.seed | 0) & 1) + 1) : 0;
  const bucketCracks = opts.cracks ? Math.round(Math.max(0, Math.min(1, Number(opts.cracks))) * 2) / 2 : 0;
  const bucketChips = opts.chips ? Math.round(Math.max(0, Math.min(1, Number(opts.chips))) * 2) / 2 : 0;
  const maps = createProceduralPbrMaps(kind, {
    seed: bucketSeed,
    cracks: bucketCracks,
    chips: bucketChips,
    variant: opts.variant || '',
  });
  const repeatX = opts.repeatX ?? 1;
  const repeatY = opts.repeatY ?? 1;
  let nMap = maps.normalMap;
  let rMap = maps.roughnessMap;
  let aMap = maps.aoMap;
  if (repeatX !== 1 || repeatY !== 1) {
    nMap = maps.normalMap.clone();
    rMap = maps.roughnessMap.clone();
    aMap = maps.aoMap.clone();
    nMap.repeat.set(repeatX, repeatY);
    rMap.repeat.set(repeatX, repeatY);
    aMap.repeat.set(repeatX, repeatY);
    nMap.needsUpdate = true;
    rMap.needsUpdate = true;
    aMap.needsUpdate = true;
  }
  const mat = new THREE.MeshStandardMaterial({
    ...(opts.map ? { map: opts.map } : {}),
    color: opts.color ?? 0x2c3648,
    roughness: opts.roughness ?? 1.0,
    metalness: opts.metalness ?? 0.08,
    normalMap: nMap,
    normalScale: new THREE.Vector2(opts.normalScale ?? 0.95, opts.normalScale ?? 0.95),
    roughnessMap: rMap,
    aoMap: aMap,
    aoMapIntensity: opts.aoIntensity ?? 0.82,
    side: opts.side ?? THREE.FrontSide,
  });
  let family = opts.materialFamily;
  if (!family) {
    if (kind === 'wood') family = 'WOOD';
    else if (kind === 'moss') family = 'VEGETATION';
    else if (kind === 'woven_tapestry') family = 'FABRIC';
    else if (kind === 'stained_crystal') family = 'CRYSTAL';
    else if (kind === 'weathered_iron' || kind === 'verdigris_copper') {
      const c = mat.color;
      const isWarmGold = (opts.metalness ?? 0.08) >= 0.50 && c.r > 0.42 && c.g > 0.24 && c.b < 0.22;
      family = isWarmGold ? 'GOLD' : 'METAL';
    } else {
      family = 'STONE';
    }
  }
  tagAsciiMaterialFamily(mat, family);
  return mat;
}

// ---------------------------------------------------------------------------
// Shared fBM shaders (PORTAL_VERT, PORTAL_FRAG, MIST_FRAG, LIQUID_POOL_FRAG)
// and buildFlutedPillar / buildWarlockStatue live in ./world_scene_modular_kit.mjs (M10).

// Helper: Organic crossed-plane GLSL Procedural Turbulence Fire Plume using LIGHT_ARCHETYPES corePalette
function buildFirePlumeCluster(width, height, seed = 0, archId = 'fire_brazier') {
  const arch = getLightArchetype(archId);
  const cp = arch.corePalette;
  const mat = createProceduralFireMaterial({
    seed,
    coreColor: cp.core,
    midColor: cp.mid,
    outerColor: cp.outer,
  });
  const grp = new THREE.Group();
  const geo = new THREE.PlaneGeometry(width, height);
  geo.translate(0, height * 0.5, 0);
  const pA = new THREE.Mesh(geo, mat);
  grp.add(pA);
  const pB = new THREE.Mesh(geo, mat);
  pB.rotation.y = Math.PI * 0.34;
  pB.scale.set(0.86, 0.92, 0.86);
  grp.add(pB);
  const pC = new THREE.Mesh(geo, mat);
  pC.rotation.y = -Math.PI * 0.34;
  pC.scale.set(0.82, 0.86, 0.82);
  grp.add(pC);
  return { group: grp, material: mat };
}

// Helper: Ornate LatheGeometry Iron Brazier with glowing embers + GLSL fire plume
function buildIronBrazier(ironMat, emberMat, seed = 0) {
  const grp = new THREE.Group();
  const profile = [
    new THREE.Vector2(0.02, 0.0),
    new THREE.Vector2(0.46, 0.0),
    new THREE.Vector2(0.40, 0.18),
    new THREE.Vector2(0.19, 0.36),
    new THREE.Vector2(0.16, 1.05),
    new THREE.Vector2(0.28, 1.24),
    new THREE.Vector2(0.56, 1.48),
    new THREE.Vector2(0.62, 1.72),
    new THREE.Vector2(0.52, 1.72),
    new THREE.Vector2(0.36, 1.44),
  ];
  const body = new THREE.Mesh(new THREE.LatheGeometry(profile, 12), ironMat);
  body.castShadow = true;
  body.receiveShadow = true;
  grp.add(body);

  const prongGeo = new THREE.ConeGeometry(0.06, 0.42, 4);
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI * 0.25;
    const p = new THREE.Mesh(prongGeo, ironMat);
    p.position.set(Math.cos(a) * 0.56, 1.84, Math.sin(a) * 0.56);
    p.rotation.z = -Math.cos(a) * 0.22;
    p.rotation.x = Math.sin(a) * 0.22;
    grp.add(p);
  }

  const embers = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.34, 0.16, 10), emberMat);
  embers.position.y = 1.62;
  grp.add(embers);

  const flame = buildFirePlumeCluster(1.22, 1.78, seed, 'fire_brazier');
  flame.group.position.y = 1.62;
  grp.add(flame.group);

  return { group: grp, flameGroup: flame.group, flameMat: flame.material };
}

// Modular Citadel Entrance Kit & Grounded 3D Locomotion Driver extracted to
// ./world_scene_modular_kit.mjs and ./grounded_locomotion_3d.mjs (M10 modular split).

// Helper: Tattered gothic banner hanging from a crossbar
function buildTatteredBanner(fabricMat, trimMat) {
  const grp = new THREE.Group();
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.35, 6), trimMat);
  bar.rotation.z = Math.PI * 0.5;
  grp.add(bar);
  const shape = new THREE.Shape();
  shape.moveTo(-0.56, 0);
  shape.lineTo(0.56, 0);
  shape.lineTo(0.50, -2.15);
  shape.lineTo(0.24, -1.78);
  shape.lineTo(0.0, -2.55);
  shape.lineTo(-0.26, -1.86);
  shape.lineTo(-0.50, -2.28);
  shape.closePath();
  const cloth = new THREE.Mesh(new THREE.ShapeGeometry(shape), fabricMat);
  cloth.position.y = -0.05;
  cloth.castShadow = true;
  cloth.receiveShadow = true;
  grp.add(cloth);
  return grp;
}

// Helper: Composite multi-part 3D Hub Shrine Altar
function buildHubShrineAltar(kind, stoneMat, trimMat, ironMat, woodMat) {
  const grp = new THREE.Group();
  let animObj = null;
  let extraMat = null;

  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.38, 0.34, 8), stoneMat);
  base.position.y = 0.17;
  base.castShadow = true;
  base.receiveShadow = true;
  grp.add(base);
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(1.06, 1.16, 0.14, 8), trimMat);
  rim.position.y = 0.40;
  rim.receiveShadow = true;
  grp.add(rim);

  if (kind === 'lore') {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.46, 1.85, 6), stoneMat);
    shaft.position.y = 1.36;
    shaft.castShadow = true;
    grp.add(shaft);
    const cap = new THREE.Mesh(new THREE.OctahedronGeometry(0.38, 0), trimMat);
    cap.position.y = 2.66;
    grp.add(cap);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.74, 0.055, 6, 20), trimMat);
    ring.position.y = 2.66;
    ring.rotation.x = 0.52;
    grp.add(ring);
    animObj = ring;
  } else if (kind === 'stash') {
    const chest = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.72, 0.74), woodMat || ironMat);
    chest.position.y = 0.82;
    chest.castShadow = true;
    grp.add(chest);
    const band = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.14, 0.80), trimMat);
    band.position.y = 0.92;
    grp.add(band);
    for (const sx of [-0.82, 0.82]) {
      const py = new THREE.Mesh(new THREE.BoxGeometry(0.26, 1.55, 0.26), stoneMat);
      py.position.set(sx, 1.22, -0.2);
      py.castShadow = true;
      grp.add(py);
    }
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.30, 0), new THREE.MeshStandardMaterial({ color: 0x8fd8f5, emissive: 0x4ba8d4, emissiveIntensity: 0.75, roughness: 0.22, metalness: 0.3 }));
    gem.position.y = 1.85;
    grp.add(gem);
    animObj = gem;
  } else if (kind === 'shop') {
    const stump = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.62, 0.72), stoneMat);
    stump.position.y = 0.74;
    stump.castShadow = true;
    grp.add(stump);
    const anvilBase = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.22, 0.44), ironMat);
    anvilBase.position.y = 1.15;
    grp.add(anvilBase);
    const anvilTop = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.26, 0.42), ironMat);
    anvilTop.position.set(0.06, 1.38, 0);
    anvilTop.castShadow = true;
    grp.add(anvilTop);
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.56, 6), ironMat);
    horn.rotation.z = -Math.PI * 0.5;
    horn.position.set(0.80, 1.36, 0);
    grp.add(horn);
    const forgeFlame = buildFirePlumeCluster(0.88, 1.32, 7.2, 'fire_brazier');
    forgeFlame.group.position.set(-0.56, 0.92, -0.26);
    grp.add(forgeFlame.group);
    extraMat = forgeFlame.material;
  } else {
    const pL = buildFlutedPillar(0.26, 2.35, 8, stoneMat, trimMat);
    pL.position.set(-1.05, 0.42, 0);
    grp.add(pL);
    const pR = buildFlutedPillar(0.26, 2.35, 8, stoneMat, trimMat);
    pR.position.set(1.05, 0.42, 0);
    grp.add(pR);
    const arch = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.18, 6, 16, Math.PI), stoneMat);
    arch.position.set(0, 2.15, 0);
    arch.scale.set(1, 1.12, 1);
    arch.castShadow = true;
    grp.add(arch);
    const portalArch = LIGHT_ARCHETYPES.portal_cyan;
    const portalMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uCoreColor: { value: new THREE.Color(portalArch.corePalette.core) },
        uEdgeColor: { value: new THREE.Color(portalArch.corePalette.outer) },
      },
      vertexShader: PORTAL_VERT,
      fragmentShader: PORTAL_FRAG,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    tagAsciiMaterialFamily(portalMat, 'ARCANE', { roughnessOverride: 0.28 });
    portalMat.userData.asciiIncludeAux = true;
    const portalShape = new THREE.Shape();
    portalShape.moveTo(-0.85, 0);
    portalShape.lineTo(-0.85, 1.75);
    portalShape.absarc(0, 1.75, 0.85, Math.PI, 0, true);
    portalShape.lineTo(0.85, 0);
    portalShape.closePath();
    const pGeo = new THREE.ShapeGeometry(portalShape, 14);
    const pp = pGeo.attributes.position;
    const pu = pGeo.attributes.uv;
    for (let i = 0; i < pp.count; i++) pu.setXY(i, (pp.getX(i) + 0.85) / 1.70, pp.getY(i) / 2.60);
    const portal = new THREE.Mesh(pGeo, portalMat);
    portal.position.set(0, 0.46, -0.06);
    grp.add(portal);
    extraMat = portalMat;
  }

  grp.scale.setScalar(0.82);

  const groundHalo = new THREE.Mesh(
    new THREE.RingGeometry(1.16, 1.32, 24),
    new THREE.MeshBasicMaterial({
      color: kind === 'lore' ? 0xfbbf24 : kind === 'stash' ? 0x38bdf8 : kind === 'shop' ? 0xfb923c : 0xf43f5e,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
    })
  );
  groundHalo.rotation.x = -Math.PI * 0.5;
  groundHalo.position.y = 0.085;
  grp.add(groundHalo);

  return { group: grp, animObj, extraMat };
}

// Helper: True load-bearing curved Gothic masonry flying buttress with grounded piers & voussoir arch
function buildFlyingButtress(side, stoneMat, trimMat = stoneMat) {
  const grp = new THREE.Group();
  const s = side < 0 ? -1 : 1;
  const buttress = buildEngineeredArchedButtress({
    side: s,
    spanX: 3.1,
    pierHeight: 6.4,
    archSpringY: 3.1,
    archCrownY: 5.35,
    materials: { stone: stoneMat, trim: trimMat },
  });
  buttress.position.set(s * 6.3, 0, 0);
  grp.add(buttress);

  // Grounded inner nave compound pier receiving the compressive load of the curved flyer arch
  const innerPier = buildEngineeredPillar('gothic_compound_pier', {
    height: 7.2,
    radius: 0.44,
    materials: { stone: stoneMat, trim: trimMat },
  });
  innerPier.position.set(s * 3.05, 0, 0);
  grp.add(innerPier);
  return grp;
}

// Helper: Recessed Gothic Lancet Window & Blind-Arcade Wall Bay (eliminates bare flat wall slabs!)
function buildGothicWallBay(width, height, stoneMat, darkStoneMat, trimMat, ironMat, glassMat, hasSconce = true, seed = 1.0) {
  const grp = new THREE.Group();
  let flameMat = null;

  // Lower carved stone dado / plinth ledge
  const dadoH = Math.min(1.4, height * 0.24);
  const dado = new THREE.Mesh(new THREE.BoxGeometry(width, dadoH, 0.68), darkStoneMat);
  dado.position.y = dadoH * 0.5;
  dado.castShadow = true;
  dado.receiveShadow = true;
  grp.add(dado);

  const dadoCap = new THREE.Mesh(new THREE.BoxGeometry(width + 0.12, 0.18, 0.78), trimMat);
  dadoCap.position.y = dadoH + 0.06;
  grp.add(dadoCap);

  // Left & right thick jamb piers framing recessed central lancet niche
  const jambW = width * 0.24;
  for (const s of [-1, 1]) {
    const jamb = new THREE.Mesh(new THREE.BoxGeometry(jambW, height - dadoH, 0.66), stoneMat);
    jamb.position.set(s * (width * 0.5 - jambW * 0.5), dadoH + (height - dadoH) * 0.5, 0);
    jamb.castShadow = true;
    jamb.receiveShadow = true;
    grp.add(jamb);

    // Engaged slender colonnette along inner jamb reveal
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, height - dadoH - 0.6, 8), trimMat);
    col.position.set(s * (width * 0.5 - jambW - 0.06), dadoH + (height - dadoH) * 0.5 - 0.2, 0.24);
    grp.add(col);
  }

  // Recessed back panel + stained/moonlit glass lancet backing
  const innerW = width - jambW * 2;
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(innerW + 0.1, height - dadoH, 0.24), darkStoneMat);
  backWall.position.set(0, dadoH + (height - dadoH) * 0.5, -0.22);
  backWall.receiveShadow = true;
  grp.add(backWall);

  if (glassMat) {
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(innerW * 0.78, (height - dadoH) * 0.66), glassMat);
    glass.position.set(0, dadoH + (height - dadoH) * 0.46, -0.07);
    grp.add(glass);
  }

  // Vertical stone mullions + iron crossbars inside the recessed lancet
  for (const mx of [-innerW * 0.18, 0, innerW * 0.18]) {
    const mul = new THREE.Mesh(new THREE.BoxGeometry(0.08, (height - dadoH) * 0.74, 0.16), stoneMat);
    mul.position.set(mx, dadoH + (height - dadoH) * 0.48, 0.02);
    grp.add(mul);
  }
  for (let ri = 0; ri < 2; ri++) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(innerW * 0.86, 0.06, 0.12), ironMat);
    bar.position.set(0, dadoH + (height - dadoH) * (0.30 + ri * 0.24), 0.06);
    grp.add(bar);
  }

  // Architrave torus molding & carved lintel cornice
  const arch = new THREE.Mesh(new THREE.TorusGeometry(innerW * 0.50, 0.14, 6, 12, Math.PI), stoneMat);
  arch.position.set(0, height - innerW * 0.58 - 0.35, 0.18);
  arch.scale.set(1.0, 1.32, 1.0);
  arch.castShadow = true;
  grp.add(arch);

  const frieze = new THREE.Mesh(new THREE.BoxGeometry(width + 0.16, 0.36, 0.82), stoneMat);
  frieze.position.y = height - 0.18;
  frieze.castShadow = true;
  grp.add(frieze);

  const cornice = new THREE.Mesh(new THREE.BoxGeometry(width + 0.28, 0.16, 0.92), trimMat);
  cornice.position.y = height + 0.05;
  grp.add(cornice);

  if (hasSconce) {
    const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.32, 0.44), ironMat);
    bracket.position.set(0, dadoH + 1.15, 0.46);
    grp.add(bracket);
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.10, 0.22, 8), ironMat);
    cup.position.set(0, dadoH + 1.36, 0.62);
    grp.add(cup);
    const plume = buildFirePlumeCluster(0.66, 0.96, seed, 'torch');
    plume.group.position.set(0, dadoH + 1.44, 0.62);
    grp.add(plume.group);
    flameMat = plume.material;
  }

  return { group: grp, flameMat };
}

// buildWarlockStatue imported from ./world_scene_modular_kit.mjs (M10).

// Helper: Twisted Gnarled Gothic Deadwood / Briar Tree (no lollipop spheres!)
function buildGnarledTree(barkMat, foliageMat = null, seed = 1) {
  const grp = new THREE.Group();
  const rootFlange = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.54, 0.65, 6), barkMat);
  rootFlange.position.y = 0.32;
  rootFlange.castShadow = true;
  grp.add(rootFlange);

  const trunkLow = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.30, 1.85, 6), barkMat);
  trunkLow.position.set(0.08, 1.35, 0);
  trunkLow.rotation.z = -0.14;
  trunkLow.castShadow = true;
  grp.add(trunkLow);

  const trunkTop = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.20, 1.65, 6), barkMat);
  trunkTop.position.set(-0.04, 2.75, 0.06);
  trunkTop.rotation.z = 0.22;
  trunkTop.castShadow = true;
  grp.add(trunkTop);

  const branchSpecs = [
    { x: 0.42, y: 2.35, z: 0.18, rz: -0.78, rx: 0.22, len: 1.45 },
    { x: -0.44, y: 2.75, z: -0.15, rz: 0.85, rx: -0.18, len: 1.32 },
    { x: 0.22, y: 3.35, z: -0.24, rz: -0.52, rx: -0.42, len: 1.15 },
    { x: -0.28, y: 3.45, z: 0.22, rz: 0.64, rx: 0.36, len: 1.05 },
  ];
  for (let i = 0; i < branchSpecs.length; i++) {
    const b = branchSpecs[i];
    const br = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.095, b.len, 5), barkMat);
    br.position.set(b.x, b.y, b.z);
    br.rotation.set(b.rx, seed * 0.4 + i * 0.3, b.rz);
    br.castShadow = true;
    grp.add(br);
    if (foliageMat) {
      const tuft = new THREE.Mesh(new THREE.DodecahedronGeometry(0.46, 0), foliageMat);
      tuft.position.set(b.x * 1.45, b.y + 0.35, b.z * 1.3);
      tuft.scale.set(1.2, 0.65, 1.0);
      grp.add(tuft);
    }
  }
  return grp;
}

// Helper: Multi-Arch Ruined Stone Viaduct / Aqueduct for Chasm Background Horizons
function buildRuinedAqueductSpan(archCount, bayW, height, stoneMat, trimMat) {
  const grp = new THREE.Group();
  const totalW = archCount * bayW;
  for (let i = 0; i <= archCount; i++) {
    const px = -totalW * 0.5 + i * bayW;
    const pier = new THREE.Mesh(new THREE.BoxGeometry(0.85, height, 1.05), stoneMat);
    pier.position.set(px, height * 0.5, 0);
    grp.add(pier);
    if (i < archCount) {
      const ax = px + bayW * 0.5;
      const arch = new THREE.Mesh(new THREE.TorusGeometry(bayW * 0.45, 0.26, 6, 12, Math.PI), stoneMat);
      arch.position.set(ax, height - bayW * 0.42 - 0.5, 0);
      grp.add(arch);
      // Skip one broken deck bay at end for ruined gothic feel
      if (i < archCount - 1 || archCount <= 2) {
        const deck = new THREE.Mesh(new THREE.BoxGeometry(bayW + 0.1, 0.68, 1.18), stoneMat);
        deck.position.set(ax, height - 0.15, 0);
        grp.add(deck);
        const rail = new THREE.Mesh(new THREE.BoxGeometry(bayW + 0.1, 0.24, 1.24), trimMat);
        rail.position.set(ax, height + 0.28, 0);
        grp.add(rail);
      }
    }
  }
  return grp;
}

// ---------------------------------------------------------------------------
// Historical World Architecture + Xianxia / Wuxia Monumental 3D Builders
// ---------------------------------------------------------------------------

// Helper: Tang/Song Dougong Pagoda Lantern Column with Talud-Tablero Plinth & Bronze Ding Cauldron
function buildDougongPagodaPillar(wallMat, trimMat, ironMat, woodMat, seed = 0) {
  const grp = new THREE.Group();
  // Grounded dark contact shadow disc (anchors column into hand-painted stonework)
  const shadowDisc = new THREE.Mesh(
    new THREE.CircleGeometry(1.18, 16),
    createContactShadowMaterial()
  );
  shadowDisc.rotation.x = -Math.PI * 0.5;
  shadowDisc.position.y = 0.014;
  grp.add(shadowDisc);

  // Mesoamerican / Song battered Talud-Tablero stepped stone base
  const talud = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.88, 0.34, 8), wallMat);
  talud.position.y = 0.17;
  talud.castShadow = true;
  talud.receiveShadow = true;
  grp.add(talud);

  const tablero = new THREE.Mesh(new THREE.CylinderGeometry(0.60, 0.64, 0.20, 8), trimMat);
  tablero.position.y = 0.44;
  tablero.receiveShadow = true;
  grp.add(tablero);

  // Fluted stone/lacquer monolithic column shaft + gilded bronze collars
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.42, 1.56, 10), wallMat);
  shaft.position.y = 1.28;
  shaft.castShadow = true;
  shaft.receiveShadow = true;
  grp.add(shaft);

  for (const cy of [0.72, 1.88]) {
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.40, 0.052, 6, 12), trimMat);
    collar.rotation.x = Math.PI * 0.5;
    collar.position.y = cy;
    grp.add(collar);
  }

  // Tang/Song interlocking Dougong cantilevered timber/bronze bracket cluster
  const dougongMat = woodMat || trimMat;
  for (let tier = 0; tier < 2; tier++) {
    const span = 0.94 + tier * 0.30;
    const ty = 2.02 + tier * 0.14;
    const armX = new THREE.Mesh(new THREE.BoxGeometry(span, 0.10, 0.20), dougongMat);
    armX.position.y = ty;
    armX.castShadow = true;
    grp.add(armX);
    const armZ = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.10, span), dougongMat);
    armZ.position.y = ty;
    armZ.castShadow = true;
    grp.add(armZ);
  }

  // Upturned square pagoda eave collar crowning the Dougong brackets
  const eave = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.84, 0.19, 4), trimMat);
  eave.rotation.y = Math.PI * 0.25;
  eave.position.y = 2.28;
  eave.castShadow = true;
  grp.add(eave);

  // Bronze Ding (鼎) three-legged incense cauldron with twin side ring ears
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.25, 0.28, 8), ironMat);
  bowl.position.y = 2.49;
  bowl.castShadow = true;
  grp.add(bowl);

  for (const sx of [-0.40, 0.40]) {
    const ear = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.03, 5, 10), trimMat);
    ear.position.set(sx, 2.57, 0);
    grp.add(ear);
  }

  const flame = buildFirePlumeCluster(0.92, 1.42, seed * 2.7 + 0.5, 'fire_brazier');
  flame.group.position.y = 2.56;
  grp.add(flame.group);

  return { group: grp, flameMat: flame.material };
}

// Helper: Monumental 3-Bay Xianxia White-Jade & Timber Paifang (牌坊) Archway Gate
function buildXianxiaPaifangGate(stoneMat, trimMat, woodMat, ironMat) {
  const grp = new THREE.Group();
  const pierXs = [-4.2, -1.65, 1.65, 4.2];
  for (let i = 0; i < pierXs.length; i++) {
    const isInner = i === 1 || i === 2;
    const h = isInner ? 5.15 : 4.05;
    const px = pierXs[i];
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.58, 0.48, 8), stoneMat);
    plinth.position.set(px, 0.24, 0);
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    grp.add(plinth);
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, h, 10), stoneMat);
    col.position.set(px, 0.48 + h * 0.5, 0);
    col.castShadow = true;
    grp.add(col);
    const baseCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.16, 8), trimMat);
    baseCollar.position.set(px, 0.54, 0);
    grp.add(baseCollar);
  }

  // Main upper lintel beams + central inscribed crimson-gold Paifang plaque (牌匾)
  const mainBeam = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.34, 0.54), woodMat || stoneMat);
  mainBeam.position.set(0, 4.18, 0);
  mainBeam.castShadow = true;
  grp.add(mainBeam);

  const upperBeam = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.32, 0.50), woodMat || stoneMat);
  upperBeam.position.set(0, 5.25, 0);
  upperBeam.castShadow = true;
  grp.add(upperBeam);

  const plaque = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.72, 0.26), trimMat);
  plaque.position.set(0, 4.74, 0.18);
  grp.add(plaque);

  // Sweeping upturned 3-tier pagoda roofs (center high gable + flanking wing eaves)
  const roofSpecs = [
    { x: 0, y: 5.78, w: 4.9, d: 1.55, h: 0.58 },
    { x: -3.05, y: 4.62, w: 3.1, d: 1.32, h: 0.46 },
    { x: 3.05, y: 4.62, w: 3.1, d: 1.32, h: 0.46 },
  ];
  for (const r of roofSpecs) {
    const roofBase = new THREE.Mesh(new THREE.BoxGeometry(r.w, 0.18, r.d), stoneMat);
    roofBase.position.set(r.x, r.y - 0.14, 0);
    roofBase.castShadow = true;
    grp.add(roofBase);
    const roofSlope = new THREE.Mesh(new THREE.ConeGeometry(r.w * 0.44, r.h, 4), stoneMat);
    roofSlope.rotation.y = Math.PI * 0.25;
    roofSlope.scale.set(1.22, 1.0, r.d / (r.w * 0.65));
    roofSlope.position.set(r.x, r.y + r.h * 0.35, 0);
    roofSlope.castShadow = true;
    grp.add(roofSlope);
    const ridge = new THREE.Mesh(new THREE.BoxGeometry(r.w * 0.74, 0.14, 0.18), trimMat);
    ridge.position.set(r.x, r.y + r.h * 0.62, 0);
    grp.add(ridge);
    // Upturned gilded corner eaves
    for (const s of [-1, 1]) {
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.54, 4), trimMat);
      tip.position.set(r.x + s * r.w * 0.50, r.y + 0.08, 0);
      tip.rotation.z = s * -0.95;
      grp.add(tip);
    }
  }

  // Twin hanging iron/gold lanterns under outer Paifang bays
  const lanternGlowMat = new THREE.MeshBasicMaterial({ color: 0xffdf9a });
  for (const lx of [-2.92, 2.92]) {
    const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.75, 5), ironMat);
    chain.position.set(lx, 3.65, 0.12);
    grp.add(chain);
    const cage = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.20, 0.52, 6), lanternGlowMat);
    cage.position.set(lx, 3.08, 0.12);
    grp.add(cage);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.22, 6), trimMat);
    cap.position.set(lx, 3.42, 0.12);
    grp.add(cap);
  }
  return grp;
}

// Helper: Xianxia Floating Sword Peak (悬浮剑峰) hovering over outer chasm with giant spirit sword & iron chains
function buildFloatingSwordPeak(abyssMat, trimMat, ironMat, seed = 1) {
  const grp = new THREE.Group();
  // Inverted jagged mountain peak crag
  const peakBase = new THREE.Mesh(new THREE.ConeGeometry(1.75, 4.8, 6), abyssMat);
  peakBase.rotation.x = Math.PI;
  peakBase.position.y = -1.6;
  grp.add(peakBase);

  const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(1.48, 0), abyssMat);
  crown.scale.set(1.2, 0.55, 1.05);
  crown.position.y = 0.65;
  grp.add(crown);

  // Giant ancient spirit sword thrust diagonally into the floating crag
  const swordGrp = new THREE.Group();
  swordGrp.position.set(0, 1.35, 0);
  swordGrp.rotation.z = ((seed % 2 === 0) ? 1 : -1) * 0.18;
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.4, 0.08), trimMat);
  blade.position.y = 1.45;
  swordGrp.add(blade);
  const guard = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.18, 0.20), trimMat);
  guard.position.y = 2.92;
  swordGrp.add(guard);
  const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.92, 6), ironMat);
  hilt.position.y = 3.42;
  swordGrp.add(hilt);
  const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.20, 0), trimMat);
  pommel.position.y = 3.92;
  swordGrp.add(pommel);
  grp.add(swordGrp);

  // Hanging iron anchor chains draped down from the floating stone peak
  for (const cx of [-1.05, 1.05]) {
    const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 3.4, 5), ironMat);
    chain.position.set(cx, -2.3, 0.2);
    chain.rotation.z = cx * 0.14;
    grp.add(chain);
  }
  return grp;
}

// Helper: Biome-Specific Historical & Xianxia Monumental North Landmarks (5 distinct realms!)
function buildBiomeArchitecturalLandmarks(wallMat, trimMat, ironMat, woodMat, foliageMat) {
  const byBiome = {};

  // 1. obsidian_courtyard: Xianxia White-Jade Paifang Archway
  byBiome.obsidian_courtyard = buildXianxiaPaifangGate(wallMat, trimMat, woodMat, ironMat);

  // 2. amber_catacombs: Great Zimbabwe Conical Dry-Stone Tower + Lalibela Rock-Hewn Cruciform Reliquary
  const amberGrp = new THREE.Group();
  // Central Lalibela rock-hewn cruciform basalt monolith (stepped cross-plan)
  for (let tier = 0; tier < 3; tier++) {
    const span = 3.0 - tier * 0.56;
    const armW = 1.26 - tier * 0.22;
    const y = 0.45 + tier * 1.05;
    const barX = new THREE.Mesh(new THREE.BoxGeometry(span, 0.98, armW), wallMat);
    barX.position.set(0, y, 0);
    barX.castShadow = true;
    amberGrp.add(barX);
    const barZ = new THREE.Mesh(new THREE.BoxGeometry(armW, 0.98, span), wallMat);
    barZ.position.set(0, y, 0);
    barZ.castShadow = true;
    amberGrp.add(barZ);
    const cornice = new THREE.Mesh(new THREE.BoxGeometry(span + 0.16, 0.12, armW + 0.16), trimMat);
    cornice.position.set(0, y + 0.52, 0);
    amberGrp.add(cornice);
  }
  const crossRoofX = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.14, 0.42), trimMat);
  crossRoofX.position.set(0, 3.72, 0);
  const crossRoofZ = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 1.72), trimMat);
  crossRoofZ.position.set(0, 3.72, 0);
  amberGrp.add(crossRoofX, crossRoofZ);
  // Twin Great Zimbabwe tapered mortarless Conical Towers with Shona chevron granite collars
  for (const sx of [-3.65, 3.65]) {
    const conicalTower = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 1.24, 4.95, 14), wallMat);
    conicalTower.position.set(sx, 2.48, -0.2);
    conicalTower.castShadow = true;
    conicalTower.receiveShadow = true;
    amberGrp.add(conicalTower);
    for (const cy of [1.15, 2.65, 4.15]) {
      const rRing = 1.22 - (cy / 4.95) * 0.42;
      const chevronBand = new THREE.Mesh(new THREE.TorusGeometry(rRing, 0.095, 5, 14), trimMat);
      chevronBand.rotation.x = Math.PI * 0.5;
      chevronBand.position.set(sx, cy, -0.2);
      amberGrp.add(chevronBand);
    }
    const birdStele = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.92, 6), trimMat);
    birdStele.position.set(sx, 5.38, -0.2);
    amberGrp.add(birdStele);
  }
  byBiome.amber_catacombs = amberGrp;

  // 3. sunken_foundry: Inca Coricancha Battered Polygonal Sun-Wall + Trapezoidal Portal + Molten Crucible
  const foundryGrp = new THREE.Group();
  // Battered polygonal basalt terrace wall (sloping inward at authentic Inca 8-deg batter)
  for (let tier = 0; tier < 3; tier++) {
    const wTop = 7.4 - tier * 1.45;
    const wBot = wTop + 0.58;
    const talud = new THREE.Mesh(new THREE.CylinderGeometry(wTop * 0.58, wBot * 0.58, 1.02, 4), wallMat);
    talud.rotation.y = Math.PI * 0.25;
    talud.position.set(0, 0.51 + tier * 1.18, 0);
    talud.castShadow = true;
    foundryGrp.add(talud);
    // Inlaid Coricancha hammered gold sun-band frieze
    const sunBand = new THREE.Mesh(new THREE.BoxGeometry(wTop * 0.84, 0.16, 1.52), trimMat);
    sunBand.position.set(0, 1.04 + tier * 1.18, 0.18);
    foundryGrp.add(sunBand);
  }
  // Authentic Inca battered trapezoidal sun-doorway jambs flanking the central crucible
  for (const s of [-1, 1]) {
    const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.46, 2.55, 0.56), ironMat);
    jamb.position.set(s * 1.12, 1.38, 0.92);
    jamb.rotation.z = s * 0.11;
    jamb.castShadow = true;
    foundryGrp.add(jamb);
  }
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.44, 0.64), trimMat);
  lintel.position.set(0, 2.72, 0.92);
  foundryGrp.add(lintel);
  const crucibleMouth = new THREE.Mesh(
    new THREE.CylinderGeometry(0.95, 1.15, 0.9, 8),
    new THREE.MeshStandardMaterial({ color: 0x3b2a24, emissive: 0xd9581a, emissiveIntensity: 0.78, roughness: 0.46, metalness: 0.72 })
  );
  crucibleMouth.position.set(0, 4.15, 0.25);
  foundryGrp.add(crucibleMouth);
  for (const cx of [-2.9, 2.9]) {
    const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 5.0, 6), ironMat);
    chain.position.set(cx, 2.7, 0.55);
    foundryGrp.add(chain);
  }
  byBiome.sunken_foundry = foundryGrp;

  // 4. briar_abyss: Ta Prohm Root-Wrapped Lantern Shrine + Wuxia Misty Bamboo Culm Grove
  const briarGrp = new THREE.Group();
  const shrineTower = buildFlutedPillar(0.65, 3.8, 8, wallMat, trimMat);
  briarGrp.add(shrineTower);
  const pagodaCap = new THREE.Mesh(new THREE.ConeGeometry(1.55, 0.95, 6), wallMat);
  pagodaCap.position.set(0, 4.35, 0);
  briarGrp.add(pagodaCap);
  // Living root tendrils clasping the shrine stone
  for (let r = 0; r < 4; r++) {
    const a = (r / 4) * Math.PI * 2 + 0.4;
    const root = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.22, 3.4, 5), woodMat || wallMat);
    root.position.set(Math.cos(a) * 0.72, 1.55, Math.sin(a) * 0.72);
    root.rotation.z = Math.cos(a) * 0.24;
    root.rotation.x = -Math.sin(a) * 0.24;
    briarGrp.add(root);
  }
  // Tall segmented emerald Wuxia bamboo culms framing both flanks
  for (let b = 0; b < 8; b++) {
    const side = b < 4 ? -1 : 1;
    const idx = b % 4;
    const bx = side * (2.4 + idx * 0.85);
    const bh = 4.2 + (idx % 3) * 1.1;
    const culm = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, bh, 6), foliageMat);
    culm.position.set(bx, bh * 0.5, (idx % 2) * 0.35 - 0.15);
    culm.rotation.z = side * (0.04 + idx * 0.03);
    briarGrp.add(culm);
  }
  byBiome.briar_abyss = briarGrp;

  // 5. astral_sanctum: Andean Intihuatana Sun-Tying Megalith + Xianxia Nine-Heavens Armillary Sphere
  const astralGrp = new THREE.Group();
  for (const sx of [-3.2, 3.2]) {
    const p = buildFlutedPillar(0.38, 4.6, 10, wallMat, trimMat);
    p.position.set(sx, 0, 0);
    astralGrp.add(p);
  }
  // Stepped Inca Intihuatana solar altar & angled solstice gnomon stone
  const intiBase = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.58, 1.8), wallMat);
  intiBase.position.set(0, 0.29, 0.15);
  const intiStep = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.52, 1.25), wallMat);
  intiStep.position.set(0, 0.84, 0.15);
  const intiGnomon = new THREE.Mesh(new THREE.BoxGeometry(0.46, 1.12, 0.38), trimMat);
  intiGnomon.position.set(0, 1.56, 0.15);
  intiGnomon.rotation.x = 0.22;
  astralGrp.add(intiBase, intiStep, intiGnomon);

  const armillaryPivot = new THREE.Group();
  armillaryPivot.position.set(0, 4.25, 0.2);
  const ringA = new THREE.Mesh(new THREE.TorusGeometry(2.15, 0.085, 8, 28), trimMat);
  const ringB = new THREE.Mesh(new THREE.TorusGeometry(1.68, 0.075, 8, 24), trimMat);
  ringB.rotation.x = Math.PI * 0.38;
  const ringC = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.065, 8, 20), trimMat);
  ringC.rotation.y = Math.PI * 0.32;
  const starCore = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.44, 0),
    new THREE.MeshStandardMaterial({ color: 0xe9d5ff, emissive: 0xa855f7, emissiveIntensity: 1.15, roughness: 0.2, metalness: 0.4 })
  );
  armillaryPivot.add(ringA, ringB, ringC, starCore);
  astralGrp.add(armillaryPivot);
  astralGrp.userData.armillaryPivot = armillaryPivot;
  byBiome.astral_sanctum = astralGrp;

  return byBiome;
}

// Helper: 10 Bespoke Multi-Part Sculpted 3D Xianxia/Wuxia Weapon & Qi Projectile Rigs (Zero Hot-Loop Allocs)
const _PROJ_SHARED_GEOS = (() => {
  // Sculpted volumetric 3D crescent palm-wave + shockwave rings (reads crisply from 38-deg camera!)
  const fistArcMain = new THREE.TorusGeometry(0.46, 0.105, 8, 18, Math.PI * 0.92);
  fistArcMain.rotateX(Math.PI * 0.5);
  fistArcMain.rotateY(-Math.PI * 0.46);
  const fistArcInner = new THREE.TorusGeometry(0.30, 0.072, 7, 14, Math.PI * 0.86);
  fistArcInner.rotateX(Math.PI * 0.5);
  fistArcInner.rotateY(-Math.PI * 0.43);
  const fistShockRing = new THREE.TorusGeometry(0.36, 0.042, 6, 16);
  const fistCore = new THREE.OctahedronGeometry(0.24, 1);
  const swordBlade = new THREE.ConeGeometry(0.15, 1.24, 4);
  swordBlade.rotateX(Math.PI * 0.5);
  const swordGuard = new THREE.BoxGeometry(0.60, 0.09, 0.13);
  const swordHilt = new THREE.CylinderGeometry(0.048, 0.058, 0.40, 6);
  swordHilt.rotateX(Math.PI * 0.5);
  const lanceHead = new THREE.ConeGeometry(0.15, 1.32, 5);
  lanceHead.rotateX(Math.PI * 0.5);
  const lanceFin = new THREE.BoxGeometry(0.48, 0.045, 0.28);
  const fireCore = new THREE.OctahedronGeometry(0.26, 1);
  const firePetal = new THREE.ConeGeometry(0.14, 0.78, 4);
  firePetal.rotateX(-Math.PI * 0.5);
  const frostPetal = new THREE.OctahedronGeometry(0.17, 0);
  const boltSeg = new THREE.BoxGeometry(0.12, 0.10, 0.58);
  const boltHalo = new THREE.TorusGeometry(0.34, 0.042, 5, 14);
  const cardBody = new THREE.BoxGeometry(0.44, 0.05, 0.64);
  const cardRune = new THREE.BoxGeometry(0.15, 0.065, 0.44);
  const meteorRock = new THREE.DodecahedronGeometry(0.46, 0);
  const meteorRing = new THREE.TorusGeometry(0.52, 0.065, 5, 14);
  meteorRing.rotateX(Math.PI * 0.5);
  const chakramOuter = new THREE.TorusGeometry(0.42, 0.08, 6, 18);
  chakramOuter.rotateX(Math.PI * 0.5);
  const chakramStar = new THREE.OctahedronGeometry(0.24, 0);
  const venomFang = new THREE.ConeGeometry(0.14, 1.02, 5);
  venomFang.rotateX(Math.PI * 0.5);
  const venomWing = new THREE.BoxGeometry(0.54, 0.045, 0.24);
  const trailGeo = new THREE.ConeGeometry(0.20, 1.12, 7);
  trailGeo.rotateX(Math.PI * 0.5);
  return {
    fistArcMain, fistArcInner, fistShockRing, fistCore,
    swordBlade, swordGuard, swordHilt,
    lanceHead, lanceFin,
    fireCore, firePetal,
    frostPetal,
    boltSeg, boltHalo,
    cardBody, cardRune,
    meteorRock, meteorRing,
    chakramOuter, chakramStar,
    venomFang, venomWing,
    trailGeo,
  };
})();

function buildSculptedProjectileSlot(entityGroup) {
  const g = new THREE.Group();
  const coreMat = new THREE.MeshStandardMaterial({
    color: 0xffd27d,
    emissive: 0xffa834,
    emissiveIntensity: 1.75,
    roughness: 0.18,
    metalness: 0.26,
    side: THREE.DoubleSide,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: 0xfffbeb,
    emissive: 0xfff3c4,
    emissiveIntensity: 2.15,
    roughness: 0.14,
    metalness: 0.36,
    side: THREE.DoubleSide,
  });
  const trailMat = new THREE.MeshBasicMaterial({
    color: 0xffc66d,
    transparent: true,
    opacity: 0.58,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  // 1. fist_qi: Sculpted 3D Wuxia Palm-Strike Crescent Wave + expanding shock ring + incandescent core
  const fistQi = new THREE.Group();
  const fqOuter = new THREE.Mesh(_PROJ_SHARED_GEOS.fistArcMain, coreMat);
  fqOuter.position.z = 0.22;
  const fqInner = new THREE.Mesh(_PROJ_SHARED_GEOS.fistArcInner, accentMat);
  fqInner.position.set(0, 0.04, 0.28);
  const fqRing = new THREE.Mesh(_PROJ_SHARED_GEOS.fistShockRing, coreMat);
  fqRing.position.z = -0.18;
  const fqCore = new THREE.Mesh(_PROJ_SHARED_GEOS.fistCore, accentMat);
  fqCore.scale.set(0.95, 0.72, 1.48);
  fistQi.add(fqOuter, fqInner, fqRing, fqCore);

  // 2. sword_qi: Xianxia Flying Spirit Sword (Feijian) + crescent blade wake
  const swordQi = new THREE.Group();
  const swBlade = new THREE.Mesh(_PROJ_SHARED_GEOS.swordBlade, accentMat);
  swBlade.position.z = 0.28;
  const swGuard = new THREE.Mesh(_PROJ_SHARED_GEOS.swordGuard, coreMat);
  swGuard.position.z = -0.22;
  const swHilt = new THREE.Mesh(_PROJ_SHARED_GEOS.swordHilt, coreMat);
  swHilt.position.z = -0.46;
  const swWake = new THREE.Mesh(_PROJ_SHARED_GEOS.fistArcMain, coreMat);
  swWake.position.z = 0.16;
  swWake.scale.set(0.95, 1, 0.85);
  swordQi.add(swBlade, swGuard, swHilt, swWake);

  // 3. spear_lance: Fluted spirit lance/arrow + stabilizer fins
  const spearLance = new THREE.Group();
  const spHead = new THREE.Mesh(_PROJ_SHARED_GEOS.lanceHead, accentMat);
  spHead.position.z = 0.24;
  const spFinA = new THREE.Mesh(_PROJ_SHARED_GEOS.lanceFin, coreMat);
  spFinA.position.z = -0.32;
  const spFinB = new THREE.Mesh(_PROJ_SHARED_GEOS.lanceFin, coreMat);
  spFinB.position.z = -0.32;
  spFinB.rotation.z = Math.PI * 0.5;
  spearLance.add(spHead, spFinA, spFinB);

  // 4. fire_bolt: Incandescent flame-comet with 3 swept flame-petal blades
  const fireBolt = new THREE.Group();
  const fbCore = new THREE.Mesh(_PROJ_SHARED_GEOS.fireCore, accentMat);
  fireBolt.add(fbCore);
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * Math.PI * 2;
    const petal = new THREE.Mesh(_PROJ_SHARED_GEOS.firePetal, coreMat);
    petal.position.set(Math.cos(a) * 0.16, Math.sin(a) * 0.16, -0.26);
    petal.rotation.z = a;
    fireBolt.add(petal);
  }

  // 5. frost_lotus: 6-petal faceted crystalline ice lotus
  const frostLotus = new THREE.Group();
  const flCore = new THREE.Mesh(_PROJ_SHARED_GEOS.fistCore, accentMat);
  frostLotus.add(flCore);
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2;
    const pet = new THREE.Mesh(_PROJ_SHARED_GEOS.frostPetal, coreMat);
    pet.position.set(Math.cos(a) * 0.26, 0, Math.sin(a) * 0.26);
    pet.rotation.y = -a;
    pet.scale.set(0.75, 0.45, 1.45);
    frostLotus.add(pet);
  }

  // 6. lightning_arc: 3-segment jagged thunder-bolt + electric halo
  const lightningArc = new THREE.Group();
  const seg1 = new THREE.Mesh(_PROJ_SHARED_GEOS.boltSeg, accentMat);
  seg1.position.set(0.08, 0, 0.34);
  seg1.rotation.y = 0.35;
  const seg2 = new THREE.Mesh(_PROJ_SHARED_GEOS.boltSeg, coreMat);
  seg2.position.set(-0.08, 0, 0.0);
  seg2.rotation.y = -0.45;
  const seg3 = new THREE.Mesh(_PROJ_SHARED_GEOS.boltSeg, accentMat);
  seg3.position.set(0.08, 0, -0.34);
  seg3.rotation.y = 0.32;
  const halo = new THREE.Mesh(_PROJ_SHARED_GEOS.boltHalo, coreMat);
  lightningArc.add(seg1, seg2, seg3, halo);

  // 7. talisman_card: Xianxia Fulu Talisman / Isoka razor card with glowing rune inlay
  const talismanCard = new THREE.Group();
  const tcBody = new THREE.Mesh(_PROJ_SHARED_GEOS.cardBody, coreMat);
  const tcRune = new THREE.Mesh(_PROJ_SHARED_GEOS.cardRune, accentMat);
  talismanCard.add(tcBody, tcRune);

  // 8. meteor_boulder: Craggy volcanic meteorite + glowing magma fissure ring
  const meteorBoulder = new THREE.Group();
  const mbRock = new THREE.Mesh(_PROJ_SHARED_GEOS.meteorRock, coreMat);
  const mbRing = new THREE.Mesh(_PROJ_SHARED_GEOS.meteorRing, accentMat);
  mbRing.rotation.z = 0.42;
  meteorBoulder.add(mbRock, mbRing);

  // 9. spirit_ring: Celestial astrolabe chakram + spinning inner star
  const spiritRing = new THREE.Group();
  const srOuter = new THREE.Mesh(_PROJ_SHARED_GEOS.chakramOuter, coreMat);
  const srInner = new THREE.Mesh(_PROJ_SHARED_GEOS.chakramStar, accentMat);
  srInner.scale.set(1.15, 0.45, 1.15);
  spiritRing.add(srOuter, srInner);

  // 10. venom_dart: Barbed curved toxic fang + twin swept venom wing fins
  const venomDart = new THREE.Group();
  const vdFang = new THREE.Mesh(_PROJ_SHARED_GEOS.venomFang, coreMat);
  vdFang.position.z = 0.18;
  const vdWing = new THREE.Mesh(_PROJ_SHARED_GEOS.venomWing, accentMat);
  vdWing.position.z = -0.18;
  venomDart.add(vdFang, vdWing);

  const shapes = {
    fist_qi: fistQi,
    sword_qi: swordQi,
    spear_lance: spearLance,
    fire_bolt: fireBolt,
    frost_lotus: frostLotus,
    lightning_arc: lightningArc,
    talisman_card: talismanCard,
    meteor_boulder: meteorBoulder,
    spirit_ring: spiritRing,
    venom_dart: venomDart,
  };
  for (const key of Object.keys(shapes)) {
    shapes[key].visible = key === 'fist_qi';
    g.add(shapes[key]);
  }
  const trail = new THREE.Mesh(_PROJ_SHARED_GEOS.trailGeo, trailMat);
  trail.position.z = -0.56;
  g.add(trail);
  g.visible = false;
  entityGroup.add(g);
  return { group: g, coreMat, accentMat, trailMat, core: fistQi, trail, shapes };
}

function resolveProjectileRigKey(pr) {
  const pk = String(pr.kind || pr.spriteKey || '').toLowerCase();
  const pWeapon = String(pr.weaponType || '').toLowerCase();
  const pCombo = String(pr.dropComboKey || pr.dropSkillId || '').toLowerCase();
  const pBoss = String(pr.bossId || '').toLowerCase();
  const pElem = String(pr.element || '').toLowerCase();
  const tag = `${pk} ${pWeapon} ${pCombo} ${pBoss}`;

  if (tag.includes('card') || tag.includes('talisman') || pBoss.includes('isoka')) return 'talisman_card';
  if (tag.includes('meteor') || tag.includes('boulder') || tag.includes('stone') || tag.includes('hammer') || tag.includes('rock') || pBoss.includes('gargantua')) return 'meteor_boulder';
  if (tag.includes('frost') || tag.includes('ice') || tag.includes('lotus') || tag.includes('snow') || tag.includes('crystal') || pElem === 'ice' || pElem === 'frost') return 'frost_lotus';
  if (tag.includes('lightning') || tag.includes('thunder') || tag.includes('spark') || tag.includes('volt') || tag.includes('storm') || pBoss.includes('conductor') || pElem === 'lightning') return 'lightning_arc';
  if (tag.includes('venom') || tag.includes('poison') || tag.includes('sting') || tag.includes('thorn') || tag.includes('swarm') || pBoss.includes('hornet') || pBoss.includes('vespa') || pElem === 'poison') return 'venom_dart';
  if (tag.includes('ring') || tag.includes('nova') || tag.includes('halo') || tag.includes('clock') || tag.includes('chakram') || tag.includes('fan') || tag.includes('astral') || pBoss.includes('starweaver') || pBoss.includes('oracle')) return 'spirit_ring';
  if (tag.includes('sword') || tag.includes('katana') || tag.includes('blade') || tag.includes('scythe') || tag.includes('axe') || tag.includes('slash') || tag.includes('crescent') || tag.includes('cutter') || pBoss.includes('ronin')) return 'sword_qi';
  if (tag.includes('spear') || tag.includes('lance') || tag.includes('bow') || tag.includes('crossbow') || tag.includes('arrow') || tag.includes('dagger') || tag.includes('needle') || tag.includes('shard') || tag.includes('icicle')) return 'spear_lance';
  if (tag.includes('fire') || tag.includes('flame') || tag.includes('pyre') || tag.includes('ember') || tag.includes('bomb') || tag.includes('staff') || tag.includes('wand') || pBoss.includes('lina') || pElem === 'fire') return 'fire_bolt';
  if (pr.owner === 'player' || tag.includes('fist') || tag.includes('palm') || tag.includes('wave')) return 'fist_qi';
  return 'fire_bolt';
}

// ---------------------------------------------------------------------------
// Recipe Lookup Helpers for Live 3D PBR Entity Rigs
// ---------------------------------------------------------------------------
const _forgeRecipeById = new Map();
for (const r of (DEFAULT_FORGE_RECIPES || [])) {
  if (r?.id) _forgeRecipeById.set(r.id.toLowerCase(), r);
}
const _heroRecipeById = new Map();
for (const r of (HERO_AVATAR_RECIPES || [])) {
  if (r?.id) _heroRecipeById.set(r.id.toLowerCase(), r);
}
const _mobRecipeById = new Map();
for (const r of (MOB_ROSTER_RECIPES || [])) {
  if (r?.id) _mobRecipeById.set(r.id.toLowerCase(), r);
}

export function resolveBossRecipeId(bossNameOrId = '') {
  const k = String(bossNameOrId || '').trim().toLowerCase();
  if (!k || /^\d+$/.test(k)) return null;
  if (k.includes('lina')) return 'forge_lina_pyre_sovereign';
  if (k.includes('frost')) return 'forge_frost_ice_sovereign';
  if (k.includes('moon') || k.includes('howl')) return 'forge_moonhowl_astral_carver';
  if (k.includes('isoka')) return 'forge_isoka_phantom_duelist';
  if (k.includes('ronin')) return 'forge_ronin_blade_east';
  if (k.includes('brine')) return 'forge_captain_brinebeard';
  if (k.includes('conductor')) return 'forge_grand_conductor';
  if (k.includes('vespa')) return 'forge_queen_vespa';
  if (k.includes('banan')) return 'forge_bananqueen_sovereign';
  if (k.includes('gargantua')) return 'forge_gargantua_colossus';
  if (k.includes('dreadnot') || k.includes('dreadnought')) return 'forge_dreadnought_mech';
  if (k.includes('indie')) return 'forge_indie_adventurer';
  if (k.includes('sora') || k.includes('gatekeeper') || k.includes('gateguard')) return 'forge_sora_gateguard';
  if (k.includes('oracle') || k.includes('time')) return 'forge_timeoracle_chronomancer';
  if (k.includes('thorn') || k.includes('djinn')) return 'forge_thorndjinn_briar';
  if (k.includes('leviathan')) return 'forge_leviathan_abyss';
  if (k.includes('wobble')) return 'forge_wobble_emperor';
  if (k.includes('honey')) return 'forge_honeybear_brawler';
  if (k.includes('sugar') || k.includes('plum')) return 'forge_sugarplum_witch';
  if (k.includes('librarian') || k.includes('dacer')) return 'forge_librarian_sage';
  if (k.includes('star') || k.includes('weaver') || k.includes('sahra')) return 'forge_starweaver_astral';
  if (k.includes('storm')) return 'forge_storm_sovereign';
  if (k.includes('crystalwarden')) return 'forge_crystalwarden_golem';
  if (k.includes('hollow') || k.includes('warden')) return 'forge_hollowwarden_revenant';
  if (k.includes('pork') || k.includes('boar')) return 'forge_porkking_emperor';
  if (k.includes('hornet')) return 'forge_crimson_hornet';
  if (k.includes('brood') || k.includes('widow')) return 'forge_broodmother_widow';
  if (k.includes('scarab')) return 'forge_scarab_juggernaut';
  if (k.includes('pip')) return 'forge_pip_celestial_orb';
  if (k.includes('pop')) return 'forge_pop_shadow_orb';
  return null;
}

function resolveHeroRecipe(heroElem = 'physical', heroGender = 'm') {
  const isF = String(heroGender || '').toLowerCase().startsWith('f');
  const prefix = isF ? 'hero_sevf_' : 'hero_sev_';
  const e = String(heroElem || '').toLowerCase();
  const suffix = e === 'fire' ? 'sunfire'
    : (e === 'frost' || e === 'ice') ? 'ice'
    : e === 'poison' ? 'swarm'
    : e === 'lightning' ? 'tempest'
    : e === 'void' ? 'void'
    : 'base';
  return _heroRecipeById.get(prefix + suffix) || _heroRecipeById.get('hero_sev_base') || _forgeRecipeById.get('forge_indie_adventurer');
}

function enableRigShadows(rig) {
  const root = rig?.rootGroup || rig?.root;
  if (!root) return;
  root.traverse((obj) => {
    if (obj.isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });
}

// ---------------------------------------------------------------------------
// Singleton WebGL ASCII Renderer & Cached 3D Scene Instances
// ---------------------------------------------------------------------------
let _titleAscii = null;
let _titleSceneBundle = null;
let _lastTitleRenderCanvas = null;
let _lastTitleRenderKey = '';
let _lastTitleRenderMs = -1e9;
let _arenaAscii = null;
let _arenaSceneBundle = null;
let _portraitAscii = null;
let _portraitSceneBundle = null;

export const UNIFIED_WORLD_ASCII_PROFILE = Object.freeze({
  edgeThreshold: 0.15,
  depthEdgeWeight: 21.0,
  ambientFloor: 0.13,
  contrast: 0.88,
  saturation: 1.18,
  exposure: 1.15,
  shadowFloorHex: '#0d1424',
});

function ensureTitleAscii(W, H) {
  if (_titleAscii && !_titleAscii.supported) return null;
  if (!_titleAscii) {
    _titleAscii = createWebglAsciiRenderer({
      rendererId: 'title_cathedral',
      width: W,
      height: H,
      dynamicGrid: true,
      targetCells: 1152000,
      ...UNIFIED_WORLD_ASCII_PROFILE,
    });
    if (typeof window !== 'undefined') window.__KIZUNA_TITLE_ASCII__ = _titleAscii;
    if (!_titleAscii.supported) return null;
  }
  _titleAscii.setSize(W, H);
  return _titleAscii;
}

function buildSanctuaryFloweringTree(trunkMat, _darkFoliageMat, _brightFoliageMat, _blossomMat = null, seed = 1) {
  return buildBranchingFloweringTree(trunkMat, seed);
}

function buildSanctuaryGinkgoTree(trunkMat, _goldMat, _sageMat, seed = 1) {
  return buildBranchingGinkgoTree(trunkMat, seed);
}

function buildSanctuaryCypressTree(trunkMat, _darkMat, _brightMat, seed = 1) {
  return buildBranchingCypressTree(trunkMat, seed);
}

function buildSanctuaryWindsweptPine(trunkMat, _darkMat, _brightMat, seed = 1) {
  return buildBranchingWindsweptPine(trunkMat, seed);
}

function buildSanctuaryHangingVine(_vineMat, _leafMat, length = 1.8, seed = 1) {
  return buildHangingIvyVine(length, seed);
}

function buildSanctuaryRuinColonnade({ stoneMat, marbleMat, crackedMat, mossStoneMat, trimMat, roofMat, mossMat, leafLightMat, side = -1 }) {
  const grp = new THREE.Group();
  grp.name = side < 0 ? 'SANCTUARY_TERRACE_WEST' : 'SANCTUARY_TERRACE_EAST';

  // Stepped mossy dry-stone retaining terrace wall built from varied weathered courses
  const wallLen = 10.8;
  const wall = new THREE.Mesh(new THREE.BoxGeometry(1.18, 1.48, wallLen), stoneMat);
  wall.position.set(0, 0.74, 0.4);
  wall.castShadow = true;
  wall.receiveShadow = true;
  grp.add(wall);

  const lowerCourse = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.46, wallLen + 0.3), mossStoneMat);
  lowerCourse.position.set(0, 0.23, 0.4);
  lowerCourse.receiveShadow = true;
  grp.add(lowerCourse);

  const coping = new THREE.Mesh(new THREE.BoxGeometry(1.40, 0.22, wallLen + 0.26), side < 0 ? crackedMat : marbleMat);
  coping.position.set(0, 1.56, 0.4);
  coping.castShadow = true;
  coping.receiveShadow = true;
  grp.add(coping);

  const course = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.07, wallLen + 0.1), trimMat);
  course.position.set(0, 1.38, 0.4);
  grp.add(course);

  // Moss cushions, ferns & sculpted stratified rocky cliff embankment rising behind the terrace
  for (let mi = 0; mi < 5; mi++) {
    const fern = buildFernRosette(0.72 + (mi % 2) * 0.2, mi * 1.7 + side);
    fern.position.set(-side * 0.26, 1.66, -3.4 + mi * 1.9);
    grp.add(fern);
  }
  for (let ri = 0; ri < 3; ri++) {
    const outcrop = buildSculptedBoulderCluster({
      rockMat: stoneMat,
      mossRockMat: mossStoneMat,
      mossMat,
      seed: ri * 3.7 + (side < 0 ? 1 : 9),
      scale: 1.05 + ri * 0.24,
      count: 4,
    });
    outcrop.position.set(side * (2.05 + ri * 1.15), 0.18 + ri * 0.45, -2.9 + ri * 2.65);
    grp.add(outcrop);
  }

  // Grounded ancient sanctuary colonnade piers with moulded bases, bronze collars & varied heights
  const pierZs = [-3.2, 0.1, 3.4];
  const pierHeights = side < 0 ? [3.65, 2.55, 1.35] : [3.85, 3.85, 3.85];
  for (let pi = 0; pi < pierZs.length; pi++) {
    const ph = pierHeights[pi];
    const shaftMat = (pi === 1 && side < 0) ? crackedMat : marbleMat;
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.34, 0.98), pi === 2 ? mossStoneMat : marbleMat);
    plinth.position.set(0, 1.78, pierZs[pi]);
    grp.add(plinth);
    const bronzeRing = new THREE.Mesh(new THREE.CylinderGeometry(0.41, 0.43, 0.10, 12), trimMat);
    bronzeRing.position.set(0, 1.98, pierZs[pi]);
    grp.add(bronzeRing);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.36, ph, 10), shaftMat);
    shaft.position.set(0, 2.02 + ph * 0.5, pierZs[pi]);
    shaft.castShadow = true;
    shaft.receiveShadow = true;
    grp.add(shaft);
    if (side > 0 || pi === 0) {
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.31, 0.14, 10), trimMat);
      neck.position.set(0, 2.02 + ph + 0.05, pierZs[pi]);
      grp.add(neck);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.24, 1.04), stoneMat);
      cap.position.set(0, 2.02 + ph + 0.22, pierZs[pi]);
      cap.castShadow = true;
      grp.add(cap);
    }
  }

  // Complete East Pavilion Colonnade Roof & Cascading Hanging Vines (no disconnected floating lintel!)
  if (side > 0) {
    const architrave = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.28, 7.65), crackedMat);
    architrave.position.set(0, 6.20, 0.1);
    architrave.castShadow = true;
    grp.add(architrave);
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.26, 7.95), marbleMat);
    lintel.position.set(0, 6.46, 0.1);
    lintel.castShadow = true;
    grp.add(lintel);
    const eaveSlope = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.18, 8.28), roofMat);
    eaveSlope.position.set(0.18, 6.72, 0.1);
    eaveSlope.rotation.z = 0.24;
    eaveSlope.castShadow = true;
    grp.add(eaveSlope);
    const ridgeCap = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 8.34), trimMat);
    ridgeCap.position.set(1.12, 7.02, 0.1);
    grp.add(ridgeCap);
    for (let vi = 0; vi < 5; vi++) {
      const vine = buildSanctuaryHangingVine(mossMat, leafLightMat, 1.35 + (vi % 3) * 0.55, vi * 2.3 + 1.1);
      vine.position.set(-0.66, 6.42, -2.9 + vi * 1.45);
      grp.add(vine);
    }
    // Masonry return wall, coping, and overhead beam tie connecting east colonnade cleanly to gatehouse wing pier
    const wingWallReturn = new THREE.Mesh(new THREE.BoxGeometry(2.45, 4.15, 1.35), mossStoneMat);
    wingWallReturn.position.set(-1.05, 2.075, -4.55);
    wingWallReturn.castShadow = true;
    wingWallReturn.receiveShadow = true;
    grp.add(wingWallReturn);
    const wingCoping = new THREE.Mesh(new THREE.BoxGeometry(2.58, 0.24, 1.52), marbleMat);
    wingCoping.position.set(-1.05, 4.24, -4.55);
    wingCoping.castShadow = true;
    grp.add(wingCoping);
    const wingBeamTie = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.30, 2.15), crackedMat);
    wingBeamTie.position.set(0.0, 6.22, -4.52);
    wingBeamTie.castShadow = true;
    grp.add(wingBeamTie);
  } else {
    // Hanging vines cascading over the weathered west terrace wall
    for (let vi = 0; vi < 4; vi++) {
      const vine = buildSanctuaryHangingVine(mossMat, leafLightMat, 1.0 + (vi % 2) * 0.5, vi * 3.1 + 2.4);
      vine.position.set(0.68, 1.56, -2.4 + vi * 1.9);
      grp.add(vine);
    }
  }

  return grp;
}

function buildSideSpringwaterBasin({ marbleMat, mossStoneMat, bronzeMat, mossMat, leafLightMat, blossomIvoryMat, waterMat }) {
  const grp = new THREE.Group();
  grp.name = 'SANCTUARY_SPRING_BASIN';

  // Carved stone outer rim walls (completely off the center crimson walkway!)
  const w = 2.05;
  const d = 1.62;
  const wallH = 0.34;
  const rimT = 0.20;
  const floorBase = new THREE.Mesh(new THREE.BoxGeometry(w, 0.10, d), mossStoneMat);
  floorBase.position.y = 0.05;
  grp.add(floorBase);
  const north = new THREE.Mesh(new THREE.BoxGeometry(w, wallH, rimT), marbleMat);
  north.position.set(0, wallH * 0.5, -d * 0.5 + rimT * 0.5);
  north.castShadow = true; north.receiveShadow = true;
  grp.add(north);
  const south = new THREE.Mesh(new THREE.BoxGeometry(w, wallH, rimT), mossStoneMat);
  south.position.set(0, wallH * 0.5, d * 0.5 - rimT * 0.5);
  south.castShadow = true; south.receiveShadow = true;
  grp.add(south);
  const west = new THREE.Mesh(new THREE.BoxGeometry(rimT, wallH, d - rimT * 2), marbleMat);
  west.position.set(-w * 0.5 + rimT * 0.5, wallH * 0.5, 0);
  west.castShadow = true; west.receiveShadow = true;
  grp.add(west);
  const east = new THREE.Mesh(new THREE.BoxGeometry(rimT, wallH, d - rimT * 2), mossStoneMat);
  east.position.set(w * 0.5 - rimT * 0.5, wallH * 0.5, 0);
  east.castShadow = true; east.receiveShadow = true;
  grp.add(east);

  // Shimmering animated springwater plane
  const water = new THREE.Mesh(new THREE.PlaneGeometry(w - rimT * 2.05, d - rimT * 2.05), waterMat);
  water.rotation.x = -Math.PI * 0.5;
  water.position.y = 0.26;
  grp.add(water);

  // Stratified mossy feeder boulder outcrop & reeds beside hammered bronze dragon-head spout
  const feederRock = buildSculptedBoulderCluster({
    rockMat: marbleMat,
    mossRockMat: mossStoneMat,
    mossMat,
    seed: 12.4,
    scale: 0.48,
    count: 3,
  });
  feederRock.position.set(w * 0.5 + 0.18, 0.02, -0.05);
  grp.add(feederRock);
  const reeds = buildGrassAndReedsClump(leafLightMat, 11, 0.68, 7.3);
  reeds.position.set(w * 0.5 + 0.10, 0.04, 0.55);
  grp.add(reeds);
  const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 0.52, 8), bronzeMat);
  spout.position.set(w * 0.5 - 0.14, 0.56, -0.05);
  spout.rotation.z = Math.PI * 0.44;
  grp.add(spout);
  const streamCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(w * 0.5 - 0.36, 0.52, -0.05),
    new THREE.Vector3(w * 0.5 - 0.58, 0.42, -0.05),
    new THREE.Vector3(w * 0.5 - 0.72, 0.26, -0.05),
  ]);
  const stream = new THREE.Mesh(new THREE.TubeGeometry(streamCurve, 8, 0.032, 6, false), waterMat);
  grp.add(stream);

  // Floating emerald lotus pads & delicate ivory water-lilies
  const padGeo = new THREE.CylinderGeometry(0.20, 0.20, 0.02, 10, 1, false, 0.3, Math.PI * 1.85);
  const padCoords = [
    { x: -0.42, z: -0.22, s: 0.95, r: 0.5 },
    { x: -0.18, z: 0.28, s: 0.78, r: 2.1 },
    { x: 0.26, z: -0.26, s: 0.85, r: 4.0 },
  ];
  for (let i = 0; i < padCoords.length; i++) {
    const pc = padCoords[i];
    const pad = new THREE.Mesh(padGeo, i === 1 ? leafLightMat : mossMat);
    pad.position.set(pc.x, 0.275, pc.z);
    pad.rotation.y = pc.r;
    pad.scale.setScalar(pc.s);
    grp.add(pad);
    if (i !== 1) {
      const lily = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), blossomIvoryMat);
      lily.position.set(pc.x + 0.04, 0.33, pc.z - 0.02);
      lily.scale.set(1.15, 0.65, 1.15);
      grp.add(lily);
    }
  }
  return grp;
}

function buildWayfarerShrineStele({ stoneMat, crackedMat, woodWalnutMat, verdigrisMat, mossMat, flameMat }) {
  const grp = new THREE.Group();
  grp.name = 'SANCTUARY_WAYFARER_STELE';

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.26, 0.98), crackedMat);
  plinth.position.y = 0.13;
  plinth.receiveShadow = true; plinth.castShadow = true;
  grp.add(plinth);
  const step = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.22, 0.72), stoneMat);
  step.position.y = 0.36;
  step.castShadow = true;
  grp.add(step);
  const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.60, 1.18, 0.42), crackedMat);
  shaft.position.y = 1.04;
  shaft.castShadow = true; shaft.receiveShadow = true;
  grp.add(shaft);
  const alcove = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.40, 0.16), woodWalnutMat);
  alcove.position.set(0, 1.12, 0.16);
  grp.add(alcove);
  const lantern = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.34), flameMat);
  lantern.position.set(0, 1.16, 0.26);
  grp.add(lantern);
  const roofCap = new THREE.Mesh(new THREE.ConeGeometry(0.68, 0.46, 4), verdigrisMat);
  roofCap.position.y = 1.84;
  roofCap.rotation.y = Math.PI * 0.25;
  roofCap.castShadow = true;
  grp.add(roofCap);
  const mossCap = new THREE.Mesh(new THREE.DodecahedronGeometry(0.22, 0), mossMat);
  mossCap.position.set(-0.24, 1.66, 0.14);
  mossCap.scale.set(1.2, 0.35, 1.0);
  grp.add(mossCap);
  return grp;
}

function buildDistantViaductAndWatchtower(stoneMat, roofMat, mistTintMat) {
  const grp = new THREE.Group();
  grp.name = 'DISTANT_VALLEY_LANDMARKS';

  // Ancient 5-arch stone viaduct spanning the misty valley horizon
  const viaduct = new THREE.Group();
  viaduct.position.set(2.4, 0.6, -18.8);
  const deck = new THREE.Mesh(new THREE.BoxGeometry(20.5, 0.48, 1.1), mistTintMat);
  deck.position.y = 4.2;
  viaduct.add(deck);
  const parapet = new THREE.Mesh(new THREE.BoxGeometry(20.6, 0.18, 1.24), stoneMat);
  parapet.position.y = 4.52;
  viaduct.add(parapet);
  for (let i = -2; i <= 2; i++) {
    const px = i * 3.85;
    const pier = new THREE.Mesh(new THREE.BoxGeometry(0.92, 4.4, 1.08), mistTintMat);
    pier.position.set(px, 2.0, 0);
    viaduct.add(pier);
    if (i < 2) {
      const arch = new THREE.Mesh(new THREE.TorusGeometry(1.48, 0.22, 5, 12, Math.PI), mistTintMat);
      arch.position.set(px + 1.925, 2.55, 0);
      viaduct.add(arch);
    }
  }
  grp.add(viaduct);

  // Distant ruined cliffside watchtower catching golden morning sun on the east shoulder
  const tower = new THREE.Group();
  tower.position.set(11.8, 3.8, -21.5);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.28, 1.56, 3.8, 8), mistTintMat);
  base.position.y = 1.9;
  tower.add(base);
  const mid = new THREE.Mesh(new THREE.CylinderGeometry(1.08, 1.24, 2.2, 8), stoneMat);
  mid.position.y = 4.9;
  tower.add(mid);
  const eaves = new THREE.Mesh(new THREE.ConeGeometry(1.92, 0.95, 8), roofMat);
  eaves.position.y = 6.35;
  tower.add(eaves);
  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.12, 1.15, 6), stoneMat);
  spire.position.y = 7.25;
  tower.add(spire);
  grp.add(tower);

  return grp;
}

/**
 * Deterministic one-time vertex perturbation (build time only, zero runtime GC)
 * so stone shafts, curbs, treads, walls, ribs, and coping stones never read as razor-straight CAD geometry.
 */
function perturbGeometryOrganic(geo, ampX = 0.03, ampY = 0.02, ampZ = 0.03, freq = 2.6, seed = 1.0) {
  if (!geo?.attributes?.position) return geo;
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const p1 = Math.sin(x * freq + y * (freq * 1.17) + seed * 3.1) * Math.cos(z * (freq * 0.93) - seed * 1.7);
    const p2 = Math.cos(y * (freq * 1.71) - z * (freq * 1.29) + seed * 5.3) * Math.sin(x * (freq * 1.43) + seed * 2.3);
    const n = p1 * 0.65 + p2 * 0.35;
    pos.setXYZ(
      i,
      x + n * ampX,
      y + Math.sin(x * freq * 1.5 + z * freq * 1.3 + seed) * ampY,
      z + Math.cos(y * freq * 1.4 - x * freq * 1.1 + seed * 4.1) * ampZ
    );
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Chamfered, softly beveled ashlar block (breaks razor-sharp 2005 90-degree box edges!).
 */
function makeBeveledStoneGeo(w, h, d, bevel = 0.035, seed = 1.0, organicAmp = 0.018) {
  const b = Math.min(bevel, Math.min(w, h, d) * 0.24);
  const hw = Math.max(0.02, w * 0.5 - b);
  const hd = Math.max(0.02, d * 0.5 - b);
  const ch = Math.min(hw, hd) * (0.22 + (hash2(Math.round(seed * 7), 3, 19) * 0.14));
  const shape = new THREE.Shape();
  shape.moveTo(-hw + ch, -hd);
  shape.lineTo(hw - ch, -hd);
  shape.lineTo(hw, -hd + ch);
  shape.lineTo(hw, hd - ch);
  shape.lineTo(hw - ch, hd);
  shape.lineTo(-hw + ch, hd);
  shape.lineTo(-hw, hd - ch);
  shape.lineTo(-hw, -hd + ch);
  shape.closePath();
  const coreH = Math.max(0.01, h - b * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: coreH,
    bevelEnabled: true,
    bevelThickness: b,
    bevelSize: b,
    bevelSegments: 2,
    curveSegments: 2,
  });
  geo.rotateX(-Math.PI * 0.5);
  geo.translate(0, -coreH * 0.5, 0);
  if (organicAmp > 0.001) {
    perturbGeometryOrganic(geo, organicAmp, organicAmp * 0.55, organicAmp, 3.4, seed);
  } else {
    geo.computeVertexNormals();
  }
  return geo;
}

/**
 * Irregular beveled flagstone polygon (breaks checkerboard grids with natural hand-split masonry).
 */
function makeBeveledPolygonSlabGeo(w, h, d, seed = 1.0) {
  const b = Math.min(0.022, h * 0.34, w * 0.08, d * 0.08);
  const hw = Math.max(0.04, w * 0.5 - b);
  const hd = Math.max(0.04, d * 0.5 - b);
  const pts = [
    [-hw * (0.72 + hash2(seed, 1, 7) * 0.24), -hd * (0.86 + hash2(seed, 2, 11) * 0.14)],
    [ hw * (0.68 + hash2(seed, 3, 13) * 0.28), -hd * (0.84 + hash2(seed, 4, 17) * 0.16)],
    [ hw * (0.88 + hash2(seed, 5, 19) * 0.12), -hd * (0.28 + hash2(seed, 6, 23) * 0.28)],
    [ hw * (0.76 + hash2(seed, 7, 29) * 0.22),  hd * (0.78 + hash2(seed, 8, 31) * 0.20)],
    [-hw * (0.66 + hash2(seed, 9, 37) * 0.30),  hd * (0.84 + hash2(seed, 10, 41) * 0.14)],
    [-hw * (0.88 + hash2(seed, 11, 43) * 0.12),  hd * (0.22 + hash2(seed, 12, 47) * 0.34)],
  ];
  const shape = new THREE.Shape();
  shape.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) shape.lineTo(pts[i][0], pts[i][1]);
  shape.closePath();
  const coreH = Math.max(0.008, h - b * 1.5);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: coreH,
    bevelEnabled: true,
    bevelThickness: b,
    bevelSize: b,
    bevelSegments: 2,
  });
  geo.rotateX(-Math.PI * 0.5);
  geo.translate(0, -coreH * 0.5, 0);
  return perturbGeometryOrganic(geo, 0.016, 0.006, 0.016, 3.8, seed);
}

/**
 * Concept C — Mystical Subterranean Citadel:
 *   Circular rock-cut cavern cathedral carved directly inside the mountain beneath the sinkhole oculus.
 *   Preserves the original glowing cyan PORTAL_FRAG shader & billowing atmospheric smoke while integrating:
 *     - Vaulted stone dome with open jagged rock oculus & glowing sky-shaft chimney
 *     - Concentric antique-gold brass astrolabe rings etched around the oculus ceiling
 *     - 10-bay fluted Gothic rock-cut colonnade & shadow ambulatory with sweeping ceiling vault ribs
 *     - Symmetrical twin curved stone staircases wrapping rear flanks to upper ambulatory
 *     - Dark reflective circular altar pool + flanking sunken cisterns + gold-trimmed wet basalt causeway
 *     - Pointed-diamond obsidian portal + 4 warm amber-gold ritual braziers + billowing cyan-white mist
 *     - Soft volumetric overhead oculus light shaft + drifting dust motes
 */
function buildConceptCSubterraneanCitadel({
  stoneMat,
  darkStoneMat,
  crackedMarbleMat,
  warmCliffMat,
  trimMat,
  bronzeHammeredMat,
  ironMat,
  graniteRockMat,
  mossyRockMat,
  nanoMasonryTex,
  portalArch,
  isSw = false,
}) {
  const group = new THREE.Group();
  group.name = 'CONCEPT_C_SUBTERRANEAN_CITADEL';

  // Concept C palette: dark wet cavern basalt vs weathered ochre-grey limestone piers vs antique gold trim
  const basaltWallMat = makePbrMaterial('cracked_basalt', {
    map: nanoMasonryTex,
    color: 0x334254,
    repeatX: 6,
    repeatY: 3,
    normalScale: 1.08,
    roughness: 0.88,
    aoIntensity: 0.80,
    seed: 41,
  });
  basaltWallMat.envMapIntensity = 0.28;

  // Raw natural mountain cavern dome (NO brick masonry map! Matte basalt receding into soft cool atmospheric depth)
  const vaultStoneMat = makePbrMaterial('cracked_basalt', {
    color: 0x2e3b4a,
    repeatX: 6,
    repeatY: 3,
    normalScale: 1.24,
    roughness: 0.96,
    aoIntensity: 0.82,
    seed: 53,
    side: THREE.DoubleSide,
  });
  vaultStoneMat.emissive = new THREE.Color(0x071019);
  vaultStoneMat.emissiveIntensity = 0.04;
  vaultStoneMat.envMapIntensity = 0.08;

  const pierStoneMat = makePbrMaterial('carved_marble', {
    map: nanoMasonryTex,
    color: 0x67727f,
    repeatX: 2,
    repeatY: 4,
    normalScale: 1.02,
    roughness: 0.78,
    aoIntensity: 0.74,
    seed: 67,
    cracks: 0.70,
    chips: 0.66,
    variant: 'ashlar_large',
    materialFamily: 'BONE',
  });
  pierStoneMat.envMapIntensity = 0.38;

  const warmPierMat = makePbrMaterial('carved_marble', {
    map: nanoMasonryTex,
    color: 0x635b52,
    repeatX: 2,
    repeatY: 3,
    normalScale: 0.96,
    roughness: 0.80,
    aoIntensity: 0.74,
    seed: 71,
    cracks: 0.68,
    materialFamily: 'BONE',
  });
  warmPierMat.envMapIntensity = 0.38;

  // Cohesive weathered slate-limestone causeway materials (harmonious <=15% value step kills black/white checkerboard!)
  const wetCausewayMat = makePbrMaterial('stone_brick', {
    map: nanoMasonryTex,
    color: 0x626b78,
    repeatX: 2,
    repeatY: 4,
    normalScale: 1.24,
    roughness: 0.92,
    metalness: 0.02,
    aoIntensity: 0.84,
    seed: 79,
    cracks: 0.72,
    chips: 0.68,
    materialFamily: 'STONE',
  });
  wetCausewayMat.envMapIntensity = 0.14;

  const causewayToneWarmMat = makePbrMaterial('stone_brick', {
    map: nanoMasonryTex,
    color: 0x6a6c72,
    repeatX: 2,
    repeatY: 3,
    normalScale: 1.18,
    roughness: 0.91,
    metalness: 0.02,
    aoIntensity: 0.82,
    seed: 83,
    cracks: 0.65,
    materialFamily: 'STONE',
  });
  causewayToneWarmMat.envMapIntensity = 0.14;

  const causewayToneCoolMat = makePbrMaterial('cracked_basalt', {
    map: nanoMasonryTex,
    color: 0x566070,
    repeatX: 2,
    repeatY: 3,
    normalScale: 1.22,
    roughness: 0.93,
    metalness: 0.02,
    aoIntensity: 0.85,
    seed: 89,
    cracks: 0.78,
    materialFamily: 'STONE',
  });
  causewayToneCoolMat.envMapIntensity = 0.14;

  const goldInlayMat = makePbrMaterial('weathered_iron', {
    color: 0x58492e,
    roughness: 0.78,
    metalness: 0.32,
    normalScale: 0.78,
    materialFamily: 'GOLD',
  });
  goldInlayMat.envMapIntensity = 0.16;

  // Atmospheric subterranean slate-blue cavern haze behind the 10-bay colonnade (visible misty cavern depth through every tall arch!)
  const abyssBackdropMat = new THREE.ShaderMaterial({
    uniforms: {
      uLow: { value: new THREE.Color(0x13263a) },
      uMid: { value: new THREE.Color(0x2d4e6e) },
      uHigh: { value: new THREE.Color(0x0b1726) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      precision highp float;
      uniform vec3 uLow;
      uniform vec3 uMid;
      uniform vec3 uHigh;
      varying vec2 vUv;
      ${SHARED_FBM_GLSL}
      void main() {
        float mist = fFbm(vec2(vUv.x * 7.0, vUv.y * 3.5));
        float h = clamp(vUv.y, 0.0, 1.0);
        vec3 col = mix(uLow, uMid, smoothstep(0.04, 0.34, h) * (0.82 + 0.36 * mist));
        col = mix(col, uHigh, smoothstep(0.50, 0.90, h));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
    side: THREE.BackSide,
  });
  abyssBackdropMat.userData.asciiExcludeAux = true;

  const centerZ = -1.60;

  // 1. Subterranean Base Floor (extended deep cavern basin bed beneath all pools & outer colonnade)
  const bedGeo = new THREE.CircleGeometry(32, 48);
  const bedMesh = new THREE.Mesh(bedGeo, basaltWallMat);
  bedMesh.rotation.x = -Math.PI * 0.5;
  bedMesh.position.set(0, -0.34, centerZ);
  bedMesh.receiveShadow = true;
  group.add(bedMesh);

  // Outer ambulatory cavern rock backdrop enclosing all arches
  const backdropCyl = new THREE.Mesh(
    new THREE.CylinderGeometry(20.5, 21.0, 20.0, 36, 1, true),
    abyssBackdropMat
  );
  backdropCyl.position.set(0, 8.8, centerZ);
  group.add(backdropCyl);

  // Stepped concentric outer rock-cut amphitheatre terraces inside the misty ambulatory (5 rising tiers with INWARD-facing risers!)
  const terraceRiserMat = makePbrMaterial('stone_brick', {
    map: nanoMasonryTex,
    color: 0x2a3b4e,
    repeatX: 6,
    repeatY: 1,
    normalScale: 0.72,
    roughness: 0.90,
    aoIntensity: 0.55,
    seed: 91,
  });
  terraceRiserMat.side = THREE.DoubleSide;
  terraceRiserMat.emissive = new THREE.Color(0x08131f);
  terraceRiserMat.emissiveIntensity = 0.14;

  const terraceTreadMat = makePbrMaterial('stone_brick', {
    map: nanoMasonryTex,
    color: 0x3d546e,
    repeatX: 6,
    repeatY: 2,
    normalScale: 0.82,
    roughness: 0.86,
    aoIntensity: 0.56,
    seed: 93,
  });
  terraceTreadMat.emissive = new THREE.Color(0x0b1928);
  terraceTreadMat.emissiveIntensity = 0.14;

  for (let ti = 0; ti < 5; ti++) {
    const rIn = 11.75 + ti * 1.25;
    const rOut = rIn + 1.38;
    const tH = 0.42 + ti * 0.52;
    // Inward-facing vertical step riser at rIn (DoubleSide so camera at center ALWAYS sees properly shaded risers!)
    const riserGeo = new THREE.CylinderGeometry(rIn, rIn, tH, 44, 1, true);
    const terraceRiser = new THREE.Mesh(riserGeo, terraceRiserMat);
    terraceRiser.position.set(0, tH * 0.5, centerZ);
    group.add(terraceRiser);

    const terraceTop = new THREE.Mesh(new THREE.RingGeometry(rIn, rOut, 44), terraceTreadMat);
    terraceTop.rotation.x = -Math.PI * 0.5;
    terraceTop.position.set(0, tH, centerZ);
    group.add(terraceTop);
  }

  // Second outer ring of misty distant cavern buttress piers & background arches (smooth atmospheric blue-slate depth!)
  const distantArchMat = makePbrMaterial('stone_brick', {
    map: nanoMasonryTex,
    color: 0x2a4058,
    repeatX: 2,
    repeatY: 3,
    normalScale: 0.72,
    roughness: 0.90,
    aoIntensity: 0.52,
    seed: 97,
  });
  distantArchMat.emissive = new THREE.Color(0x091624);
  distantArchMat.emissiveIntensity = 0.18;

  const outerRingR = 16.4;
  for (let opi = 0; opi < 10; opi++) {
    const ang = ((-171 + opi * 18.0) * Math.PI) / 180;
    const pil = new THREE.Mesh(new THREE.BoxGeometry(1.75, 9.0, 1.65), distantArchMat);
    pil.position.set(Math.cos(ang) * outerRingR, 4.16, centerZ + Math.sin(ang) * outerRingR);
    pil.rotation.y = -ang - Math.PI * 0.5;
    group.add(pil);
    if (opi < 9) {
      const nextAng = ((-171 + (opi + 1) * 18.0) * Math.PI) / 180;
      const midA = (ang + nextAng) * 0.5;
      const oSpan = 2 * outerRingR * Math.sin(Math.abs(nextAng - ang) * 0.5);
      const oHw = oSpan * 0.5 + 0.18;
      const oShape = new THREE.Shape();
      oShape.moveTo(-oHw, 0);
      oShape.lineTo(-oHw, 3.05);
      oShape.lineTo(oHw, 3.05);
      oShape.lineTo(oHw, 0);
      oShape.lineTo(oHw - 0.64, 0);
      oShape.quadraticCurveTo(oHw - 0.64, 1.88, 0, 2.52);
      oShape.quadraticCurveTo(-oHw + 0.64, 1.88, -oHw + 0.64, 0);
      oShape.closePath();
      const oArchGeo = new THREE.ExtrudeGeometry(oShape, { depth: 1.35, bevelEnabled: false });
      oArchGeo.translate(0, 0, -0.675);
      const oArch = new THREE.Mesh(oArchGeo, distantArchMat);
      oArch.position.set(Math.cos(midA) * outerRingR, 5.55, centerZ + Math.sin(midA) * outerRingR);
      oArch.rotation.y = -midA - Math.PI * 0.5;
      group.add(oArch);
    }
  }

  // Unified concentric subterranean cavern mist veil tucked smoothly behind the tall Gothic arches (r = 12.9)
  // Eliminates patchy dark blotches and renders clean painterly depth falloff through EVERY arch!
  const archDepthHazeMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uLowMist: { value: new THREE.Color(0x2a4f70) },
      uHighMist: { value: new THREE.Color(0x13263a) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      precision highp float;
      uniform float uTime;
      uniform vec3 uLowMist;
      uniform vec3 uHighMist;
      varying vec2 vUv;
      ${SHARED_FBM_GLSL}
      void main() {
        float n = fFbm(vec2(vUv.x * 10.0 + uTime * 0.03, vUv.y * 3.5 - uTime * 0.02));
        float h = clamp(vUv.y, 0.0, 1.0);
        float band = smoothstep(0.0, 0.24, h) * smoothstep(0.96, 0.30, h);
        vec3 col = mix(uLowMist, uHighMist, smoothstep(0.18, 0.80, h));
        float alpha = band * (0.28 + 0.16 * n);
        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
    side: THREE.BackSide,
  });
  archDepthHazeMat.userData.asciiExcludeAux = true;
  const archDepthHaze = new THREE.Mesh(
    new THREE.CylinderGeometry(12.95, 13.15, 9.2, 40, 1, true),
    archDepthHazeMat
  );
  archDepthHaze.position.set(0, 4.4, centerZ);
  archDepthHaze.renderOrder = 2;
  group.add(archDepthHaze);

  // 2. Irregular Natural Fractured Mountain Cavern Ceiling & Non-Circular Jagged Sinkhole Oculus
  //    (Vertex-displaced with multi-frequency 3D ridged rock noise so the cavern & skylight are NEVER a smooth circle/oval!)
  const domePts = [
    new THREE.Vector2(18.60, -0.55),
    new THREE.Vector2(18.05, 1.15),
    new THREE.Vector2(17.35, 2.55),
    new THREE.Vector2(16.50, 3.95),
    new THREE.Vector2(15.30, 5.65),
    new THREE.Vector2(13.60, 7.12),
    new THREE.Vector2(11.45, 8.22),
    new THREE.Vector2(9.15, 8.98),
    new THREE.Vector2(6.80, 9.48),
    new THREE.Vector2(4.75, 9.76),
    new THREE.Vector2(3.25, 9.88),
  ];
  const domeGeo = new THREE.LatheGeometry(domePts, 52);
  const dPos = domeGeo.attributes.position;
  for (let i = 0; i < dPos.count; i++) {
    const vx = dPos.getX(i);
    const vy = dPos.getY(i);
    const vz = dPos.getZ(i);
    const rad = Math.hypot(vx, vz);
    const ang = Math.atan2(vz, vx);
    if (rad > 0.01) {
      // Strong natural geological fracture asymmetry + horizontal sedimentary cliff strata ledges
      const asym =
        Math.sin(ang * 2.0 + 0.45) * 0.52 +
        Math.cos(ang * 3.0 - 0.85) * 0.46 +
        Math.sin(ang * 5.0 + vy * 0.62) * 0.30 +
        Math.cos(ang * 7.0 - vy * 0.95) * 0.18;
      const strataStep = Math.sin(vy * 3.8 + ang * 2.0) * 0.22;
      const oculusWeight = vy > 8.6 ? 1.18 : 0.78;
      const newRad = Math.max(2.15, rad + asym * oculusWeight + strataStep * (vy < 8.5 ? 0.55 : 0.15));
      const scaleR = newRad / rad;
      const ridgeY = (Math.sin(ang * 3.0 + rad * 0.65) * 0.32 + Math.cos(ang * 6.0 - rad * 0.95) * 0.18) * (vy > 4.0 ? 1.0 : 0.35);
      dPos.setXYZ(i, vx * scaleR, vy + ridgeY, vz * scaleR);
    }
  }
  domeGeo.computeVertexNormals();
  const domeMesh = new THREE.Mesh(domeGeo, vaultStoneMat);
  domeMesh.position.set(0, 0, centerZ);
  domeMesh.receiveShadow = true;
  group.add(domeMesh);

  // Irregular fractured rock chimney ascending from the jagged mountain sinkhole into serene moonlit sky light
  const shaftWallMat = new THREE.ShaderMaterial({
    uniforms: {
      uBottom: { value: new THREE.Color(0x1f3f62) },
      uTop: { value: new THREE.Color(0x6ea8d6) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      precision highp float;
      uniform vec3 uBottom;
      uniform vec3 uTop;
      varying vec2 vUv;
      void main() {
        float g = smoothstep(0.0, 0.80, vUv.y);
        vec3 col = mix(uBottom, uTop, g) * mix(0.76, 0.94, g);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
    side: THREE.DoubleSide,
  });
  // Tag ARCANE so the top skylight renders with airy celestial glyphs (· ° ○ ◌ ✦) instead of chunky white checkerboard blocks
  tagAsciiMaterialFamily(shaftWallMat, 'ARCANE', { roughnessOverride: 0.24 });
  shaftWallMat.userData.asciiIncludeAux = true;
  shaftWallMat.userData.asciiExcludeAux = false;
  const shaftGeo = new THREE.CylinderGeometry(4.35, 3.35, 4.6, 36, 6, true);
  const sPos = shaftGeo.attributes.position;
  for (let i = 0; i < sPos.count; i++) {
    const sx = sPos.getX(i);
    const sy = sPos.getY(i);
    const sz = sPos.getZ(i);
    const sr = Math.hypot(sx, sz);
    const sa = Math.atan2(sz, sx);
    if (sr > 0.01) {
      const jag = Math.sin(sa * 2.0 + 0.45) * 0.54 + Math.cos(sa * 3.0 - 0.85) * 0.48 + Math.sin(sa * 5.0 + sy * 0.65) * 0.26;
      const sc = Math.max(2.1, sr + jag) / sr;
      sPos.setXYZ(i, sx * sc, sy, sz * sc);
    }
  }
  shaftGeo.computeVertexNormals();
  const shaftCyl = new THREE.Mesh(shaftGeo, shaftWallMat);
  shaftCyl.position.set(0, 11.75, centerZ);
  group.add(shaftCyl);

  // Serene moonlit open-sky oculus zenith disk visible right inside the jagged ceiling hole
  const skylightCapMat = new THREE.ShaderMaterial({
    uniforms: {
      uZenith: { value: new THREE.Color(0x1f436a) },
      uMoonCore: { value: new THREE.Color(0x78b4de) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      precision highp float;
      uniform vec3 uZenith;
      uniform vec3 uMoonCore;
      varying vec2 vUv;
      void main() {
        vec2 c = (vUv - 0.5) * 2.0;
        float r = length(c);
        float moonBloom = exp(-r * r * 1.9);
        float softMist = 0.88 + 0.12 * sin(c.x * 5.5 + c.y * 4.2);
        vec3 col = mix(uZenith, uMoonCore, clamp(moonBloom * 0.88, 0.0, 1.0)) * softMist;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
    side: THREE.DoubleSide,
  });
  tagAsciiMaterialFamily(skylightCapMat, 'ARCANE', { roughnessOverride: 0.18 });
  skylightCapMat.userData.asciiIncludeAux = true;
  skylightCapMat.userData.asciiExcludeAux = false;
  const skylightCap = new THREE.Mesh(new THREE.CircleGeometry(5.6, 28), skylightCapMat);
  skylightCap.rotation.x = Math.PI * 0.5;
  skylightCap.position.set(0, 13.45, centerZ);
  group.add(skylightCap);

  // Dedicated moonlit oculus source light seated tightly in the sinkhole aperture (lights jagged rim & gold rings without washing out lower rear apse)
  const oculusApertureLight = new THREE.PointLight(0xaad8ff, 9.2, 8.2, 1.75);
  oculusApertureLight.position.set(0, 10.25, centerZ + 0.35);
  group.add(oculusApertureLight);

  // Asymmetric natural limestone overhangs & subtle eroded ledges framing the sinkhole cleft (zero glowing stair-step chunks!)
  const oculusRimStoneMat = makePbrMaterial('cracked_basalt', {
    color: 0x3b4d60,
    repeatX: 3,
    repeatY: 2,
    normalScale: 1.18,
    roughness: 0.96,
    aoIntensity: 0.78,
    seed: 83,
  });
  oculusRimStoneMat.emissive = new THREE.Color(0x0f1f30);
  oculusRimStoneMat.emissiveIntensity = 0.04;
  oculusRimStoneMat.envMapIntensity = 0.10;

  for (let ri = 0; ri < 32; ri++) {
    const ang = (ri / 32) * Math.PI * 2;
    const jit = hash2(ri, 5, 19);
    const asymR = Math.sin(ang * 2.0 + 0.45) * 0.48 + Math.cos(ang * 3.0 - 0.85) * 0.38 + Math.sin(ang * 5.0) * 0.16;
    const rad = 3.55 + asymR + (jit - 0.5) * 0.34;
    const crag = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.42 + jit * 0.30, 1),
      oculusRimStoneMat
    );
    crag.position.set(
      Math.cos(ang) * rad,
      9.72 + (hash2(ri, 9, 23) - 0.5) * 0.42,
      centerZ + Math.sin(ang) * rad
    );
    crag.scale.set(1.42 + jit * 0.42, 0.38 + jit * 0.24, 1.05 + hash2(ri, 11, 29) * 0.42);
    crag.rotation.set(jit * 0.42, ang + 0.3, hash2(ri, 13, 31) * 0.38);
    group.add(crag);

    // Subtle damp limestone stalactites anchored cleanly into the dark overhang
    if (ri % 5 === 0) {
      const stalH = 0.48 + jit * 0.32;
      const stal = new THREE.Mesh(new THREE.ConeGeometry(0.18 + jit * 0.12, stalH, 6), oculusRimStoneMat);
      stal.rotation.x = Math.PI;
      stal.position.set(
        Math.cos(ang) * (rad + 0.36),
        9.46 - stalH * 0.22,
        centerZ + Math.sin(ang) * (rad + 0.36)
      );
      group.add(stal);
    }
  }

  // Weathered segmented antique-bronze astrolabe fragments recessed into the irregular rock oculus (broken ancient craft, zero CAD rings!)
  const oculusRings = [
    { r: 4.35, y: 9.52, t: 0.044, segs: 5 },
    { r: 5.42, y: 9.26, t: 0.036, segs: 6 },
  ];
  for (let oi = 0; oi < oculusRings.length; oi++) {
    const or = oculusRings[oi];
    const segSpan = (Math.PI * 2) / or.segs;
    for (let si = 0; si < or.segs; si++) {
      if ((si + oi) % 4 === 2) continue; // missing weathered arc section
      const a0 = si * segSpan + hash2(si, oi, 29) * 0.12;
      const arc = segSpan * (0.52 + hash2(si, oi, 37) * 0.24);
      const ringGeo = perturbGeometryOrganic(
        new THREE.TorusGeometry(or.r, or.t, 6, 12, arc),
        0.05, 0.04, 0.05, 1.8, si * 2.1 + oi
      );
      const ring = new THREE.Mesh(ringGeo, goldInlayMat);
      ring.rotation.x = Math.PI * 0.5;
      ring.rotation.z = a0;
      ring.position.set(0, or.y + (hash2(si, oi, 41) - 0.5) * 0.06, centerZ);
      group.add(ring);
    }
  }
  // Delicate inner astrolabe cross-ticks strictly between the two inner rings (r=4.35..5.42, zero wall clipping!)
  for (let si = 0; si < 10; si++) {
    if (si % 3 === 1) continue; // weathered interrupted ticks
    const ang = ((-171 + si * 18.0) * Math.PI) / 180;
    const tickCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(ang) * 4.35, 9.52, centerZ + Math.sin(ang) * 4.35),
      new THREE.Vector3(Math.cos(ang) * 5.42, 9.26, centerZ + Math.sin(ang) * 5.42),
    ]);
    const tick = new THREE.Mesh(new THREE.TubeGeometry(tickCurve, 4, 0.026, 4, false), goldInlayMat);
    group.add(tick);
  }

  // 3. Monumental Rock-Cut Gothic Colonnade (10 towering fractured rock-cut cathedral buttress piers)
  const colRadius = 11.35;
  const bayAngles = [];
  for (let bi = 0; bi < 10; bi++) {
    const deg = -171 + bi * 18.0;
    bayAngles.push((deg * Math.PI) / 180);
  }
  for (let bi = 0; bi < bayAngles.length; bi++) {
    const ang = bayAngles[bi];
    const px = Math.cos(ang) * colRadius;
    const pz = centerZ + Math.sin(ang) * colRadius;
    const pierGrp = new THREE.Group();
    pierGrp.position.set(px, 0, pz);
    pierGrp.rotation.y = -ang - Math.PI * 0.5;

    const pMat = bi % 3 === 0 ? warmPierMat : pierStoneMat;
    const jitter = hash2(bi, 7, 37);

    // Tapered bedrock plinth + fractured talus rock roots anchoring pier into the mountain cavern floor
    const plinthA = new THREE.Mesh(
      perturbGeometryOrganic(new THREE.BoxGeometry(2.05, 0.72, 2.25, 3, 2, 3), 0.06, 0.04, 0.06, 2.4, bi + 1),
      darkStoneMat
    );
    plinthA.position.y = 0.36;
    plinthA.receiveShadow = true;
    pierGrp.add(plinthA);
    const plinthB = new THREE.Mesh(
      perturbGeometryOrganic(new THREE.BoxGeometry(1.66, 0.54, 1.82, 3, 2, 3), 0.05, 0.03, 0.05, 2.8, bi + 11),
      pMat
    );
    plinthB.position.y = 0.96;
    pierGrp.add(plinthB);
    // Fractured rock-cut talus buttress wedges flanking the base of each pier (geological continuity!)
    for (const bsx of [-0.95, 0.95]) {
      const talus = new THREE.Mesh(
        perturbGeometryOrganic(new THREE.BoxGeometry(0.62, 1.15 + jitter * 0.35, 1.55, 2, 3, 3), 0.07, 0.06, 0.07, 3.1, bi + bsx),
        basaltWallMat
      );
      talus.position.set(bsx, 0.52, 0.14);
      talus.rotation.z = bsx > 0 ? 0.24 : -0.24;
      pierGrp.add(talus);
    }

    // Tall tapered rock-cut compound cathedral pier shaft with multi-course weathered masonry drums
    const lowerShaft = new THREE.Mesh(
      perturbGeometryOrganic(new THREE.BoxGeometry(1.36, 3.15, 1.54, 3, 6, 3), 0.055, 0.04, 0.055, 2.3, bi * 3.1),
      pMat
    );
    lowerShaft.position.y = 2.75;
    lowerShaft.castShadow = true;
    lowerShaft.receiveShadow = true;
    pierGrp.add(lowerShaft);
    const upperShaft = new THREE.Mesh(
      perturbGeometryOrganic(new THREE.BoxGeometry(1.16, 3.35, 1.32, 3, 6, 3), 0.05, 0.04, 0.05, 2.5, bi * 4.7),
      bi % 2 === 0 ? pierStoneMat : warmPierMat
    );
    upperShaft.position.y = 5.75;
    upperShaft.castShadow = true;
    upperShaft.receiveShadow = true;
    pierGrp.add(upperShaft);

    // Chipped sedimentary ashlar collar blocks breaking vertical shaft flatness
    for (const bandY of [2.15, 4.25, 6.15]) {
      const band = new THREE.Mesh(
        perturbGeometryOrganic(new THREE.BoxGeometry(1.52, 0.20, 1.66, 3, 2, 3), 0.045, 0.03, 0.045, 3.4, bi + bandY),
        darkStoneMat
      );
      band.position.set((hash2(bi, bandY, 5) - 0.5) * 0.05, bandY, 0.02);
      band.rotation.y = (hash2(bi, bandY, 9) - 0.5) * 0.04;
      pierGrp.add(band);
    }

    // Carved inner Gothic colonnette pilasters + rough-hewn angled buttress spine facing sanctuary center
    for (const sx of [-0.56, 0.56]) {
      const flute = new THREE.Mesh(
        perturbGeometryOrganic(new THREE.CylinderGeometry(0.16, 0.23, 6.25, 7, 10), 0.032, 0.02, 0.032, 2.9, bi + sx * 10),
        warmCliffMat
      );
      flute.position.set(sx, 4.22, 0.68);
      pierGrp.add(flute);
    }
    const frontSpine = new THREE.Mesh(
      perturbGeometryOrganic(new THREE.BoxGeometry(0.42, 6.10, 0.42, 2, 8, 2), 0.04, 0.03, 0.04, 2.7, bi * 7.3),
      warmPierMat
    );
    frontSpine.position.set(0, 4.20, 0.72);
    frontSpine.rotation.y = Math.PI * 0.25;
    pierGrp.add(frontSpine);

    // Sleek tapered Gothic springer collar merging smoothly into overhead pointed arch & vault rib
    const capA = new THREE.Mesh(
      perturbGeometryOrganic(new THREE.BoxGeometry(1.36, 0.30, 1.54, 3, 2, 3), 0.05, 0.03, 0.05, 3.0, bi + 21),
      darkStoneMat
    );
    capA.position.y = 7.26;
    pierGrp.add(capA);
    if (bi % 2 === 0) {
      const goldBand = new THREE.Mesh(
        perturbGeometryOrganic(new THREE.BoxGeometry(1.40, 0.08, 1.56, 3, 1, 3), 0.03, 0.015, 0.03, 3.5, bi + 31),
        goldInlayMat
      );
      goldBand.position.y = 7.42;
      pierGrp.add(goldBand);
    }
    group.add(pierGrp);

    // Sweeping weathered basalt rock-cut vault rib hugging the cavern ceiling up to oculus (organic vertex displacement!)
    const ribCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(ang) * colRadius, 7.35, centerZ + Math.sin(ang) * colRadius),
      new THREE.Vector3(Math.cos(ang) * 9.35, 8.66 + (jitter - 0.5) * 0.14, centerZ + Math.sin(ang) * 9.35),
      new THREE.Vector3(Math.cos(ang) * 7.25, 9.18 + (jitter - 0.5) * 0.12, centerZ + Math.sin(ang) * 7.25),
      new THREE.Vector3(Math.cos(ang) * 5.42, 9.26, centerZ + Math.sin(ang) * 5.42),
    ]);
    const ribGeo = perturbGeometryOrganic(new THREE.TubeGeometry(ribCurve, 14, 0.28, 6, false), 0.06, 0.05, 0.06, 2.2, bi * 3.7);
    const rib = new THREE.Mesh(ribGeo, basaltWallMat);
    group.add(rib);

    // Pointed Gothic rock-cut arch + carved chipped stone keystone connecting piers
    if (bi < bayAngles.length - 1) {
      const nextAng = bayAngles[bi + 1];
      const midAng = (ang + nextAng) * 0.5;
      const mx = Math.cos(midAng) * colRadius;
      const mz = centerZ + Math.sin(midAng) * colRadius;
      const span = 2 * colRadius * Math.sin(Math.abs(nextAng - ang) * 0.5);

      const archShape = new THREE.Shape();
      const hw = span * 0.5 + 0.14;
      archShape.moveTo(-hw, 0);
      archShape.lineTo(-hw, 2.95);
      archShape.lineTo(hw, 2.95);
      archShape.lineTo(hw, 0);
      archShape.lineTo(hw - 0.54, 0);
      archShape.quadraticCurveTo(hw - 0.54, 1.78, 0, 2.48);
      archShape.quadraticCurveTo(-hw + 0.54, 1.78, -hw + 0.54, 0);
      archShape.closePath();
      const archGeo = perturbGeometryOrganic(new THREE.ExtrudeGeometry(archShape, {
        depth: 1.24,
        bevelEnabled: true,
        bevelThickness: 0.08,
        bevelSize: 0.06,
        bevelSegments: 2,
      }), 0.045, 0.04, 0.045, 2.4, bi * 5.1);
      archGeo.translate(0, 0, -0.62);
      const archMesh = new THREE.Mesh(archGeo, bi % 2 === 0 ? pierStoneMat : warmPierMat);
      archMesh.position.set(mx, 5.62, mz);
      archMesh.rotation.y = -midAng - Math.PI * 0.5;
      group.add(archMesh);

      // Carved stone keystone block crowning every pointed Gothic arch apex
      const keystone = new THREE.Mesh(
        perturbGeometryOrganic(new THREE.BoxGeometry(0.44, 0.58, 1.48, 2, 2, 2), 0.035, 0.03, 0.035, 3.2, bi + 41),
        warmPierMat
      );
      keystone.position.set(mx, 8.18, mz);
      keystone.rotation.y = -midAng - Math.PI * 0.5;
      group.add(keystone);
    }
  }

  // Smooth uniform atmospheric cavern fill (zero patchy circular point-light hotspots behind the arches!)
  const rearCliffGrp = new THREE.Group();
  rearCliffGrp.name = 'CONCEPT_C_REAR_ROCK_RELIEF';
  const cavernMistHemi = new THREE.HemisphereLight(0x5282ad, 0x162638, 0.72);
  rearCliffGrp.add(cavernMistHemi);
  group.add(rearCliffGrp);

  // Full-height tapered basalt mountain cliff ribs plunging from cavern bed (y = -0.34) ALL THE WAY into vaulted dome ceiling
  // (eliminates flat-topped dark rock stumps stopping mid-air behind the portal & braziers!)
  const apseGrp = new THREE.Group();
  apseGrp.name = 'CONCEPT_C_APSE_CLIFF';
  const apseCragSpecs = [
    { x: -3.65, y: 4.45, z: -10.55, rt: 1.55, rb: 2.55, h: 9.8, seg: 6, ry: 0.35 },
    { x: -1.90, y: 4.65, z: -11.45, rt: 1.75, rb: 2.85, h: 10.2, seg: 6, ry: -0.22 },
    { x:  0.00, y: 4.80, z: -11.95, rt: 2.05, rb: 3.15, h: 10.5, seg: 7, ry: 0.14 },
    { x:  1.95, y: 4.65, z: -11.40, rt: 1.70, rb: 2.80, h: 10.2, seg: 6, ry: 0.42 },
    { x:  3.70, y: 4.45, z: -10.50, rt: 1.50, rb: 2.50, h: 9.8, seg: 6, ry: -0.38 },
  ];
  const apseShadowMat = makePbrMaterial('cracked_basalt', {
    map: nanoMasonryTex,
    color: 0x1e2c3e,
    repeatX: 4,
    repeatY: 3,
    normalScale: 1.06,
    roughness: 0.94,
    aoIntensity: 0.88,
    seed: 91,
  });
  apseShadowMat.envMapIntensity = 0.18;
  for (let ai = 0; ai < apseCragSpecs.length; ai++) {
    const ac = apseCragSpecs[ai];
    const crag = new THREE.Mesh(
      new THREE.CylinderGeometry(ac.rt, ac.rb, ac.h, ac.seg),
      ai % 2 === 0 ? apseShadowMat : darkStoneMat
    );
    crag.position.set(ac.x, ac.y, ac.z);
    crag.rotation.y = ac.ry;
    crag.scale.set(1.26, 1.0, 0.92);
    apseGrp.add(crag);
  }
  group.add(apseGrp);

  // Connected corner stone abutments, side promenade tie-in bridges, 4-step rock-cut cliff flights & faceted basalt cavern flanks
  // Exact diagonal walkway outer endpoint: (±8.85, 0.14, 1.70) — zero dead-end bridges or floating slab ledges!
  for (const sgn of [-1, 1]) {
    const cliffGrp = new THREE.Group();
    cliffGrp.name = sgn < 0 ? 'CONCEPT_C_CLIFF_WALL_WEST' : 'CONCEPT_C_CLIFF_WALL_EAST';

    // 1. Beveled ancient stone abutment bastion centered squarely at diagonal walkway outer endpoint (±8.85, 1.70)
    const abutment = new THREE.Mesh(makeBeveledStoneGeo(3.2, 0.72, 3.0, 0.06, 11 + sgn, 0.032), darkStoneMat);
    abutment.position.set(sgn * 8.85, -0.22, 1.70);
    abutment.receiveShadow = true;
    cliffGrp.add(abutment);
    const abutDeck = new THREE.Mesh(makeBeveledStoneGeo(3.15, 0.14, 2.95, 0.032, 13 + sgn, 0.018), causewayToneCoolMat);
    abutDeck.position.set(sgn * 8.85, 0.14, 1.70);
    abutDeck.receiveShadow = true;
    cliffGrp.add(abutDeck);
    const abutGoldRim = new THREE.Mesh(makeBeveledStoneGeo(2.35, 0.04, 0.085, 0.012, 17 + sgn, 0.008), goldInlayMat);
    abutGoldRim.position.set(sgn * 8.85, 0.18, 3.10);
    cliffGrp.add(abutGoldRim);

    // 2. Solid connecting side stone promenade bridge welding abutment (±8.85, 1.70) cleanly back into rearApron (z = -1.60)
    const tieWalk = new THREE.Mesh(makeBeveledStoneGeo(2.55, 0.66, 3.85, 0.055, 19 + sgn, 0.028), darkStoneMat);
    tieWalk.position.set(sgn * 9.05, -0.19, -0.12);
    tieWalk.receiveShadow = true;
    cliffGrp.add(tieWalk);
    const tieTop = new THREE.Mesh(makeBeveledStoneGeo(2.45, 0.12, 3.80, 0.028, 23 + sgn, 0.018), basaltWallMat);
    tieTop.position.set(sgn * 9.05, 0.14, -0.12);
    tieTop.receiveShadow = true;
    cliffGrp.add(tieTop);
    const tieCurbOut = new THREE.Mesh(makeBeveledStoneGeo(0.28, 0.34, 3.85, 0.035, 29 + sgn, 0.022), causewayToneCoolMat);
    tieCurbOut.position.set(sgn * 10.22, 0.24, -0.12);
    cliffGrp.add(tieCurbOut);

    // 3. Weathered rock-cut 4-step flight ascending outward from the abutment into the mountain cavern rim (zero sharp 2005 boxes!)
    for (let st = 0; st < 4; st++) {
      const stepH = 0.24 + st * 0.20;
      const step = new THREE.Mesh(
        makeBeveledStoneGeo(1.18, stepH + 0.36, 2.18, 0.048, 31 + st * 5 + sgn * 3, 0.026),
        st % 2 === 0 ? causewayToneWarmMat : basaltWallMat
      );
      step.position.set(sgn * (10.55 + st * 0.72), (stepH - 0.36) * 0.5 + 0.16, 1.65);
      step.rotation.set((hash2(st, sgn, 11) - 0.5) * 0.02, sgn * (hash2(st, sgn, 19) - 0.5) * 0.04, 0);
      step.receiveShadow = true;
      cliffGrp.add(step);
    }

    // 4. Full-height tapered angular basalt cliff walls tying cavern floor straight UP into the vaulted rock ceiling
    //    (zero flat-topped disconnected cylinder outcrops hanging mid-air on left/right flanks!)
    const sideStrata = [
      { dx: 12.95, y: 3.05, z: 4.85, rt: 1.65, rb: 2.65, h: 7.0, seg: 6, ry: 0.28 },
      { dx: 13.65, y: 3.45, z: 2.25, rt: 1.85, rb: 2.95, h: 7.8, seg: 6, ry: -0.42 },
      { dx: 14.10, y: 3.75, z: -0.45, rt: 2.05, rb: 3.15, h: 8.4, seg: 5, ry: 0.18 },
      { dx: 12.55, y: 2.75, z: 7.95, rt: 1.45, rb: 2.45, h: 6.4, seg: 6, ry: 0.54 },
    ];
    for (let si = 0; si < sideStrata.length; si++) {
      const ss = sideStrata[si];
      const outcrop = new THREE.Mesh(
        new THREE.CylinderGeometry(ss.rt, ss.rb, ss.h, ss.seg),
        si % 2 === 0 ? basaltWallMat : darkStoneMat
      );
      outcrop.position.set(sgn * ss.dx, ss.y, ss.z);
      outcrop.rotation.y = sgn * ss.ry;
      outcrop.scale.set(1.18, 1.0, 1.32);
      outcrop.receiveShadow = true;
      cliffGrp.add(outcrop);
    }
    group.add(cliffGrp);
  }

  // 4. Connected Recessed 3D Arched Mountain Corridors + Twin Sweeping Monolithic Rock-Cut Staircases
  //    (Dedicated grounded stone landings ONLY at West -144° & East -36° arched passages — zero floating rear horizontal bars!)
  const galleryY = 4.25;
  const galleryGroup = new THREE.Group();
  galleryGroup.name = 'CONCEPT_C_UPPER_GALLERY';

  // Subtle recessed lantern-lit arched mountain corridor interior shader (deep atmospheric tunnel, NOT a flat orange sticker!)
  const doorwayWarmGlowMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uInner: { value: new THREE.Color(0xd98a38) },
      uMid: { value: new THREE.Color(0x3a2a24) },
      uOuter: { value: new THREE.Color(0x0c1420) },
    },
    vertexShader: PORTAL_VERT,
    fragmentShader: /* glsl */ `
      precision highp float;
      uniform float uTime;
      uniform vec3 uInner;
      uniform vec3 uMid;
      uniform vec3 uOuter;
      varying vec2 vUv;
      void main() {
        vec2 c = (vUv - vec2(0.5, 0.34)) * vec2(1.5, 1.25);
        float d = length(c);
        float flk = 0.92 + 0.08 * sin(uTime * 5.8 + vUv.y * 4.0);
        float glow = smoothstep(0.88, 0.10, d) * flk;
        vec3 col = mix(uOuter, uMid, smoothstep(0.14, 0.68, glow));
        col = mix(col, uInner, smoothstep(0.62, 0.96, glow) * 0.55);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
    side: THREE.DoubleSide,
  });
  tagAsciiMaterialFamily(doorwayWarmGlowMat, 'STONE', { roughnessOverride: 0.72 });
  doorwayWarmGlowMat.userData.asciiIncludeAux = true;

  const galleryTorchLights = [];
  for (const sgn of [-1, 1]) {
    // Exact stairhead arrival angle matching top step (u = 1) inside West (-144°) & East (-36°) Gothic arches
    const arriveAng = sgn < 0 ? (-144 * Math.PI) / 180 : (-36 * Math.PI) / 180;
    const doorR = 12.65;
    const dx = Math.cos(arriveAng) * doorR;
    const dz = centerZ + Math.sin(arriveAng) * doorR;

    const doorGrp = new THREE.Group();
    doorGrp.name = sgn < 0 ? 'CONCEPT_C_GALLERY_DOOR_WEST' : 'CONCEPT_C_GALLERY_DOOR_EAST';
    doorGrp.position.set(dx, galleryY, dz);
    doorGrp.rotation.y = -arriveAng - Math.PI * 0.5;

    // Real 3D recessed pointed-arch stone passage tunnel (jambs, barrel arch surround, recessed corridor floor!)
    const tunShape = new THREE.Shape();
    tunShape.moveTo(-1.52, 0);
    tunShape.lineTo(-1.52, 3.15);
    tunShape.lineTo(1.52, 3.15);
    tunShape.lineTo(1.52, 0);
    tunShape.lineTo(0.96, 0);
    tunShape.quadraticCurveTo(0.96, 1.95, 0, 2.65);
    tunShape.quadraticCurveTo(-0.96, 1.95, -0.96, 0);
    tunShape.closePath();
    const tunGeo = new THREE.ExtrudeGeometry(tunShape, {
      depth: 2.15,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.05,
      bevelSegments: 2,
    });
    tunGeo.translate(0, 0, -1.075);
    const tunMesh = new THREE.Mesh(tunGeo, pierStoneMat);
    doorGrp.add(tunMesh);

    // Deeply recessed corridor interior backplane (set deep inside the rock-cut tunnel throat!)
    const doorRecess = new THREE.Mesh(new THREE.PlaneGeometry(1.94, 2.68), doorwayWarmGlowMat);
    doorRecess.position.set(0, 1.34, -0.82);
    doorGrp.add(doorRecess);

    // Stepped stone threshold & interior passage floor leading into the dark mountain sanctuary corridor
    const thresh = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.24, 2.55), crackedMarbleMat);
    thresh.position.set(0, 0.12, -0.05);
    doorGrp.add(thresh);

    // Unified wrought-iron wall sconce lantern on inner jamb using exact same shared fire plume shader
    const sconce = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.05, 0.30, 8), ironMat);
    sconce.position.set(sgn * -1.16, 1.85, 0.78);
    doorGrp.add(sconce);
    const sconceFlame = buildFirePlumeCluster(0.32, 0.46, sgn < 0 ? 1.5 : 3.3, 'fire_brazier');
    if (sconceFlame.material) {
      sconceFlame.material.blending = THREE.NormalBlending;
      if (sconceFlame.material.uniforms?.uCoreColor) sconceFlame.material.uniforms.uCoreColor.value.setHex(0xffe07a);
      if (sconceFlame.material.uniforms?.uMidColor) sconceFlame.material.uniforms.uMidColor.value.setHex(0xff7b1c);
      if (sconceFlame.material.uniforms?.uOuterColor) sconceFlame.material.uniforms.uOuterColor.value.setHex(0xa62006);
      if (sconceFlame.material.uniforms?.uOpacity) sconceFlame.material.uniforms.uOpacity.value = 0.0;
    }
    sconceFlame.group.position.set(sgn * -1.16, 1.98, 0.78);
    sconceFlame.group.visible = false;
    sconceFlame.group.renderOrder = 6;
    doorGrp.add(sconceFlame.group);
    galleryGroup.add(doorGrp);

    // Unified warm firelight color matching braziers & foreground lanterns (0xff9130)
    const galLight = new THREE.PointLight(0xffa846, 0.0, 10.5, 1.45);
    galLight.position.set(Math.cos(arriveAng) * 10.8, galleryY + 1.85, centerZ + Math.sin(arriveAng) * 10.8);
    galleryGroup.add(galLight);
    galleryTorchLights.push(galLight);
    galleryTorchLights._flames = galleryTorchLights._flames || [];
    galleryTorchLights._flames.push({ flameGroup: sconceFlame.group, flameMat: sconceFlame.material });
  }
  group.add(galleryGroup);

  // Symmetrical Twin Sweeping Curved Stone Staircases rising organically out of rock-cut sanctuary ledges
  // directly into the West (-144°) & East (-36°) recessed arched mountain passageways!
  for (const sgn of [-1, 1]) {
    const stepCount = 22;
    const stairGrp = new THREE.Group();
    stairGrp.name = sgn < 0 ? 'CONCEPT_C_STAIR_WEST' : 'CONCEPT_C_STAIR_EAST';
    const railPts = [];
    const outerCurbPts = [];
    // Starts solidly grounded on the sanctuary apron (r=5.15, y=0.18) -> sweeps cleanly to arched tunnel landing (r=11.35, y=4.25)
    const startAng = sgn < 0 ? (-176 * Math.PI) / 180 : (-4 * Math.PI) / 180;
    const endAng = sgn < 0 ? (-144 * Math.PI) / 180 : (-36 * Math.PI) / 180;
    const stepCenters = [];
    for (let si = 0; si < stepCount; si++) {
      const u = si / (stepCount - 1);
      const angle = startAng + (endAng - startAng) * u;
      const r = 5.15 + u * (11.25 - 5.15);
      const sx = Math.cos(angle) * r;
      const sz = centerZ - 1.05 * (1 - u) + Math.sin(angle) * r;
      const sy = 0.18 + u * (galleryY - 0.18);
      stepCenters.push({ x: sx, y: sy, z: sz, angle, r, u });
    }
    for (let si = 0; si < stepCount; si++) {
      const sc = stepCenters[si];
      const prv = stepCenters[Math.max(0, si - 1)];
      const nxt = stepCenters[Math.min(stepCount - 1, si + 1)];
      // Exact curve tangent yaw aligns every tread flush along the curved climb (zero sawtooth seams!)
      const tangentYaw = Math.atan2(nxt.x - prv.x, nxt.z - prv.z);

      // Individual weathered stone stair tread with subtle sunken ancient settling (NO glowing yellow escalator stripes!)
      const stepAsm = new THREE.Group();
      const settle = (hash2(si, sgn > 0 ? 17 : 31, 43) - 0.5) * 0.022;
      stepAsm.position.set(sc.x, sc.y + settle * 0.35, sc.z);
      stepAsm.rotation.set(settle * 0.5, tangentYaw + settle * 0.4, settle * 0.6);

      const tread = new THREE.Mesh(
        makeBeveledStoneGeo(1.94, 0.24, 0.72, 0.036, si + (sgn > 0 ? 5 : 19), 0.022),
        si % 3 === 0 ? basaltWallMat : causewayToneCoolMat
      );
      tread.castShadow = true;
      tread.receiveShadow = true;
      stepAsm.add(tread);

      const nosing = new THREE.Mesh(
        makeBeveledStoneGeo(1.90, 0.052, 0.085, 0.018, si + 31, 0.012),
        darkStoneMat
      );
      nosing.position.set(0, 0.106, -0.335);
      stepAsm.add(nosing);

      const riserLip = new THREE.Mesh(makeBeveledStoneGeo(1.88, 0.16, 0.09, 0.02, si + 47, 0.014), darkStoneMat);
      riserLip.position.set(0, -0.05, -0.33);
      stepAsm.add(riserLip);
      stairGrp.add(stepAsm);

      // Overlapping solid rock-cut masonry substructure plunging continuously down to the cavern bed (y = -0.34)
      const supH = sc.y + 0.34;
      const support = new THREE.Mesh(
        perturbGeometryOrganic(new THREE.BoxGeometry(1.94, supH, 0.98, 2, 3, 2), 0.035, 0.02, 0.035, 2.8, si + sgn * 7),
        darkStoneMat
      );
      support.position.set(sc.x, sc.y - supH * 0.5, sc.z);
      support.rotation.y = tangentYaw;
      stairGrp.add(support);

      const innerR = sc.r - 0.88;
      const innerRailPt = new THREE.Vector3(Math.cos(sc.angle) * innerR, sc.y + 0.44, centerZ - 1.05 * (1 - sc.u) + Math.sin(sc.angle) * innerR);
      railPts.push(innerRailPt);
      if (si % 2 === 1 && si < stepCount - 1) {
        // Tapered octagonal carved stone baluster anchoring inner balustrade cleanly into alternating steps
        const baluster = new THREE.Mesh(
          perturbGeometryOrganic(new THREE.CylinderGeometry(0.068, 0.092, 0.46, 8, 2), 0.01, 0.008, 0.01, 4.2, si),
          warmPierMat
        );
        baluster.position.set(innerRailPt.x, sc.y + 0.23, innerRailPt.z);
        baluster.rotation.y = tangentYaw;
        stairGrp.add(baluster);
      }
      const outerR = sc.r + 0.88;
      outerCurbPts.push(new THREE.Vector3(Math.cos(sc.angle) * outerR, sc.y + 0.36, centerZ - 1.05 * (1 - sc.u) + Math.sin(sc.angle) * outerR));
    }

    // Widened welded stone landing bridge joining top tread flush into the arched mountain passage threshold!
    const topX = Math.cos(endAng) * 11.95;
    const topZ = centerZ + Math.sin(endAng) * 11.95;
    const landingPad = new THREE.Mesh(makeBeveledStoneGeo(2.90, 0.46, 2.85, 0.048, 61 + sgn, 0.025), causewayToneCoolMat);
    landingPad.position.set(topX, galleryY - 0.22, topZ);
    landingPad.rotation.y = -endAng - Math.PI * 0.5;
    landingPad.receiveShadow = true;
    stairGrp.add(landingPad);
    const landingPierH = galleryY + 0.14;
    const landingPier = new THREE.Mesh(
      perturbGeometryOrganic(new THREE.BoxGeometry(2.55, landingPierH, 2.45, 2, 4, 2), 0.045, 0.03, 0.045, 2.4, 71 + sgn),
      basaltWallMat
    );
    landingPier.position.set(topX, landingPierH * 0.5 - 0.34, topZ);
    landingPier.rotation.y = -endAng - Math.PI * 0.5;
    stairGrp.add(landingPier);

    // Carved beveled rock-cut lower cheek wall & newel post anchoring stair foot to the sanctuary floor
    const footPt = railPts[0];
    const footNewel = new THREE.Mesh(makeBeveledStoneGeo(0.48, 0.92, 0.48, 0.042, 73 + sgn, 0.018), warmPierMat);
    footNewel.position.set(footPt.x, 0.46, footPt.z);
    stairGrp.add(footNewel);
    const footCap = new THREE.Mesh(makeBeveledStoneGeo(0.54, 0.10, 0.54, 0.02, 79 + sgn, 0.008), goldInlayMat);
    footCap.position.set(footPt.x, 0.94, footPt.z);
    stairGrp.add(footCap);

    // Upper stairhead newel post tying balustrade cleanly into the arched corridor jamb
    const headPt = railPts[railPts.length - 1];
    const headNewel = new THREE.Mesh(makeBeveledStoneGeo(0.46, 0.88, 0.46, 0.04, 83 + sgn, 0.018), warmPierMat);
    headNewel.position.set(headPt.x, galleryY + 0.40, headPt.z);
    stairGrp.add(headNewel);

    // Anchor outer curb handrail ends with grounded beveled stone newels
    const outFootPt = outerCurbPts[0];
    const outFootNewel = new THREE.Mesh(makeBeveledStoneGeo(0.42, 0.78, 0.42, 0.038, 89 + sgn, 0.018), darkStoneMat);
    outFootNewel.position.set(outFootPt.x, 0.39, outFootPt.z);
    stairGrp.add(outFootNewel);
    const outHeadPt = outerCurbPts[outerCurbPts.length - 1];
    const outHeadNewel = new THREE.Mesh(makeBeveledStoneGeo(0.42, 0.78, 0.42, 0.038, 97 + sgn, 0.018), darkStoneMat);
    outHeadNewel.position.set(outHeadPt.x, galleryY + 0.34, outHeadPt.z);
    stairGrp.add(outHeadNewel);

    const railWall = new THREE.Mesh(perturbGeometryOrganic(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(railPts), 22, 0.16, 6, false), 0.018, 0.014, 0.018, 3.2, 101 + sgn), basaltWallMat);
    stairGrp.add(railWall);
    const outerCurb = new THREE.Mesh(perturbGeometryOrganic(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(outerCurbPts), 22, 0.15, 6, false), 0.018, 0.014, 0.018, 3.2, 103 + sgn), darkStoneMat);
    stairGrp.add(outerCurb);
    const railCapPts = railPts.map((p) => new THREE.Vector3(p.x, p.y + 0.11, p.z));
    const railCap = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(railCapPts), 22, 0.048, 5, false), darkStoneMat);
    stairGrp.add(railCap);
    group.add(stairGrp);
  }

  // 5. Dark Reflective Circular Altar Basin + Flanking Sunken Cisterns + Gold-Trimmed Causeway
  const subWaterMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uIgnition: { value: 0.0 },
      uOculusColor: { value: new THREE.Color(0x4288b0) },
      uPortalColor: { value: new THREE.Color(0x6adce8) },
      uFireColor: { value: new THREE.Color(0xe6842c) },
      uDeep: { value: new THREE.Color(0x060e19) },
    },
    vertexShader: PORTAL_VERT,
    fragmentShader: /* glsl */ `
      precision highp float;
      uniform float uTime;
      uniform float uIgnition;
      uniform vec3 uOculusColor;
      uniform vec3 uPortalColor;
      uniform vec3 uFireColor;
      uniform vec3 uDeep;
      varying vec2 vUv;
      ${SHARED_FBM_GLSL}
      void main() {
        vec2 c = (vUv - 0.5) * 2.0;
        float dist = length(c);
        float ripple = sin(dist * 26.0 - uTime * 2.3) * 0.5 + 0.5;
        float noise = fFbm(vUv * 8.5 + vec2(uTime * 0.08, -uTime * 0.07));
        float waveShift = (noise - 0.5) * 0.12 + (ripple - 0.5) * 0.05;
        float oculusGlow = smoothstep(0.95, 0.10, dist) * (0.28 + 0.14 * noise + 0.06 * ripple);
        float pWake = smoothstep(0.32, 1.0, uIgnition);
        float fWake = smoothstep(0.12, 0.72, uIgnition);
        // Reflections of portal & braziers only appear once Start button ignites them!
        float reflWidth = mix(0.26, 0.08, clamp((c.y + 0.35) * 0.72, 0.0, 1.0));
        float portalRefl = smoothstep(reflWidth, 0.02, abs(c.x + waveShift)) * smoothstep(-0.75, 0.92, c.y) * (0.72 + 0.28 * ripple) * pWake;
        float portalCoreRefl = smoothstep(reflWidth * 0.52, 0.01, abs(c.x + waveShift * 0.7)) * smoothstep(-0.45, 0.88, c.y) * pWake;
        float fireL = smoothstep(0.54, 0.05, length(c - vec2(-0.56, 0.44))) * (0.62 + 0.24 * sin(uTime * 6.0 + noise * 4.0)) * fWake;
        float fireR = smoothstep(0.54, 0.05, length(c - vec2(0.56, 0.44))) * (0.62 + 0.24 * cos(uTime * 5.6 + noise * 4.0)) * fWake;
        vec3 col = uDeep;
        col = mix(col, uOculusColor, clamp(oculusGlow * 0.48, 0.0, 0.62));
        col += uPortalColor * (portalRefl * 0.72 + portalCoreRefl * 0.50);
        col += uFireColor * (fireL + fireR) * 0.38;
        col *= mix(0.62, 1.0, smoothstep(1.0, 0.84, dist));
        gl_FragColor = vec4(col, 0.97);
      }
    `,
    side: THREE.DoubleSide,
  });
  tagAsciiMaterialFamily(subWaterMat, 'WATER', { roughnessOverride: 0.18 });
  subWaterMat.userData.asciiIncludeAux = true;

  // Central circular reflection basin right under the oculus shaft
  const centralPool = new THREE.Mesh(new THREE.CircleGeometry(3.55, 48), subWaterMat);
  centralPool.rotation.x = -Math.PI * 0.5;
  centralPool.position.set(0, 0.04, centerZ);
  group.add(centralPool);

  // Dressed weathered basalt coping stones & broken tarnished bronze inlay segments enclosing central pool
  // (breaks continuous yellow CAD ring into staggered hand-hewn sanctuary masonry!)
  const poolStoneCount = 22;
  for (let pi = 0; pi < poolStoneCount; pi++) {
    const pa = (pi / poolStoneCount) * Math.PI * 2;
    const jit = hash2(pi, 13, 61);
    const stoneW = (Math.PI * 2 * 3.72 / poolStoneCount) * (0.88 + jit * 0.16);
    const cStoneGeo = perturbGeometryOrganic(
      new THREE.BoxGeometry(stoneW, 0.20 + jit * 0.07, 0.44 + jit * 0.10, 3, 2, 2),
      0.032, 0.025, 0.032, 3.6, pi * 2.3
    );
    const cStone = new THREE.Mesh(cStoneGeo, pi % 3 === 0 ? darkStoneMat : basaltWallMat);
    cStone.position.set(Math.cos(pa) * 3.72, 0.10 + (jit - 0.5) * 0.04, centerZ + Math.sin(pa) * 3.72);
    cStone.rotation.set((jit - 0.5) * 0.06, -pa + Math.PI * 0.5 + (hash2(pi, 3, 19) - 0.5) * 0.05, (jit - 0.5) * 0.05);
    cStone.receiveShadow = true;
    group.add(cStone);
    // Worn antique bronze trim fragments on alternating coping stones (never a continuous glowing circle!)
    if (pi % 3 !== 1 && jit > 0.24) {
      const trimFrag = new THREE.Mesh(
        perturbGeometryOrganic(new THREE.BoxGeometry(stoneW * (0.58 + jit * 0.24), 0.045, 0.09, 2, 1, 1), 0.015, 0.01, 0.015, 4.2, pi + 9),
        goldInlayMat
      );
      trimFrag.position.set(Math.cos(pa) * 3.55, 0.21 + (jit - 0.5) * 0.02, centerZ + Math.sin(pa) * 3.55);
      trimFrag.rotation.y = -pa + Math.PI * 0.5;
      group.add(trimFrag);
    }
  }

  // Readable moonlit subterranean water for flanking sunken cistern basins (zero flat black voids!)
  const cisternWaterMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uIgnition: { value: 0.0 },
      uTint: { value: new THREE.Color(0x285173) },
      uDeep: { value: new THREE.Color(0x0c1b2c) },
      uGlint: { value: new THREE.Color(0xd99242) },
    },
    vertexShader: PORTAL_VERT,
    fragmentShader: /* glsl */ `
      precision highp float;
      uniform float uTime;
      uniform float uIgnition;
      uniform vec3 uTint;
      uniform vec3 uDeep;
      uniform vec3 uGlint;
      varying vec2 vUv;
      ${SHARED_FBM_GLSL}
      void main() {
        float rip = fFbm(vUv * 9.5 + vec2(uTime * 0.06, -uTime * 0.05));
        float wave = sin(vUv.y * 28.0 - uTime * 1.4 + rip * 4.0) * 0.5 + 0.5;
        float sheen = smoothstep(0.24, 0.82, rip * 0.72 + wave * 0.28) * 0.54;
        float skyBounce = smoothstep(0.85, 0.05, length(vUv - vec2(0.48, 0.55))) * 0.20;
        float fireGlint = smoothstep(0.42, 0.04, length(vUv - vec2(0.52, 0.76))) * (0.20 + 0.12 * wave) * smoothstep(0.12, 0.72, uIgnition);
        vec3 col = mix(uDeep, uTint, clamp(sheen + skyBounce, 0.0, 0.70));
        col += uGlint * fireGlint;
        gl_FragColor = vec4(col, 0.98);
      }
    `,
    side: THREE.DoubleSide,
  });
  tagAsciiMaterialFamily(cisternWaterMat, 'WATER', { roughnessOverride: 0.20 });
  cisternWaterMat.userData.asciiIncludeAux = true;

  // Deeply recessed flanking sunken cistern basins (water at y = -0.26 strictly BELOW all elevated stone walkways!)
  for (const sgn of [-1, 1]) {
    const cisPool = new THREE.Mesh(new THREE.PlaneGeometry(15.5, 13.5), cisternWaterMat);
    cisPool.rotation.x = -Math.PI * 0.5;
    cisPool.position.set(sgn * 7.8, -0.26, 6.2);
    group.add(cisPool);
  }

  // Unified local-space weathered flagstone walkway builder:
  // Running-bond staggered beveled polygonal flagstones on a continuous mortar bed — ZERO black-vs-white checkerboard!
  const slabGeoPool = [0, 1, 2, 3].map((k) => makeBeveledPolygonSlabGeo(0.92, 0.036, 0.88, 7.1 + k * 3.7));
  function buildGoldTrimmedWalkway(deckW, length) {
    const wg = new THREE.Group();
    const halfW = deckW * 0.5;
    const goldInset = 0.14;
    const deckGeo = makeBeveledStoneGeo(deckW, 0.50, length, 0.055, deckW + length, 0.026);
    const deck = new THREE.Mesh(deckGeo, basaltWallMat);
    deck.position.set(0, -0.09, 0);
    deck.receiveShadow = true;
    wg.add(deck);

    // Running-bond staggered polygonal flagstones with subtle +/-12% mineral value shifts (no checkerboard contrast!)
    const rowCount = Math.max(5, Math.floor(length / 0.96));
    const baseCols = deckW > 2.0 ? 3 : 2;
    const slabMats = [wetCausewayMat, causewayToneWarmMat, causewayToneCoolMat];
    for (let ri = 0; ri < rowCount; ri++) {
      const rzBase = -length * 0.5 + (ri + 0.5) * (length / rowCount);
      const isStagger = ri % 2 === 1;
      const cols = isStagger ? baseCols + 1 : baseCols;
      const usableW = deckW - 0.34;
      for (let ci = 0; ci < cols; ci++) {
        const h = hash2(ri, ci, 73);
        const h2 = hash2(ri, ci, 91);
        const cellW = usableW / cols;
        const sx = -usableW * 0.5 + (ci + 0.5) * cellW + (h - 0.5) * 0.06;
        const sScaleX = (cellW / 0.92) * (0.94 + h * 0.12);
        const sScaleZ = ((length / rowCount) / 0.88) * (0.90 + h2 * 0.14);
        const slab = new THREE.Mesh(
          slabGeoPool[(ri * 3 + ci) % slabGeoPool.length],
          slabMats[(ri * 5 + ci * 2 + (h > 0.62 ? 1 : 0)) % slabMats.length]
        );
        slab.position.set(sx, 0.156 + (h - 0.5) * 0.008, rzBase + (h2 - 0.5) * 0.05);
        slab.rotation.set((h - 0.5) * 0.018, (ri % 2 === 0 ? 0 : Math.PI) + (hash2(ri, ci, 41) - 0.5) * 0.08, (h2 - 0.5) * 0.018);
        slab.scale.set(sScaleX, 0.85 + h * 0.25, sScaleZ);
        slab.receiveShadow = true;
        wg.add(slab);
      }
    }

    // Irregular beveled coping stones + recessed tarnished bronze clamp-inlays (zero unbroken CAD strips!)
    const curbCount = Math.max(5, Math.floor(length / 1.18));
    for (const edgeSgn of [-1, 1]) {
      for (let ci = 0; ci < curbCount; ci++) {
        const ch = hash2(ci, edgeSgn > 0 ? 11 : 23, 83);
        const cz = -length * 0.5 + (ci + 0.5) * (length / curbCount);
        const cLen = (length / curbCount) * (0.86 + ch * 0.16);
        const curbGeo = makeBeveledStoneGeo(0.26 + (ch - 0.5) * 0.04, 0.54 + ch * 0.07, cLen, 0.042, ci * 5 + edgeSgn, 0.024);
        const stoneCurb = new THREE.Mesh(curbGeo, ci % 3 === 0 ? basaltWallMat : causewayToneCoolMat);
        stoneCurb.position.set(edgeSgn * (halfW + 0.12 + (ch - 0.5) * 0.03), -0.07 + (ch - 0.5) * 0.025, cz);
        stoneCurb.rotation.set((ch - 0.5) * 0.03, (hash2(ci, edgeSgn + 3, 17) - 0.5) * 0.05, (ch - 0.5) * 0.03);
        stoneCurb.receiveShadow = true;
        stoneCurb.castShadow = true;
        wg.add(stoneCurb);

        // Recessed worn bronze joint-clamp inlays (subtle intermittent highlights, zero highway stripes!)
        if ((ci + (edgeSgn > 0 ? 1 : 0)) % 3 === 0 && ch > 0.28) {
          const fragLen = cLen * (0.36 + ch * 0.26);
          const goldGeo = makeBeveledStoneGeo(0.068, 0.026, fragLen, 0.008, ci * 3 + edgeSgn, 0.008);
          const goldFrag = new THREE.Mesh(goldGeo, goldInlayMat);
          goldFrag.position.set(edgeSgn * (halfW - goldInset + (ch - 0.5) * 0.02), 0.166, cz + (ch - 0.5) * 0.10);
          goldFrag.rotation.y = (ch - 0.5) * 0.06;
          wg.add(goldFrag);
        }
      }
    }
    return wg;
  }

  // Center approach causeway leading directly from foreground to the central circular mirror pool
  const causewayMain = buildGoldTrimmedWalkway(2.55, 10.6);
  causewayMain.name = 'CONCEPT_C_CENTER_CAUSEWAY';
  causewayMain.position.set(0, 0, 7.20);
  group.add(causewayMain);

  // Diagonal radiating side walkways connecting terrace -> outer cavern steps with cohesive weathered stone
  for (const sgn of [-1, 1]) {
    const diagWalk = buildGoldTrimmedWalkway(1.65, 10.4);
    diagWalk.name = sgn < 0 ? 'CONCEPT_C_DIAG_WALK_WEST' : 'CONCEPT_C_DIAG_WALK_EAST';
    diagWalk.position.set(sgn * 5.05, 0, 5.25);
    diagWalk.rotation.y = sgn * -0.82;
    group.add(diagWalk);
  }

  // Continuous elevated 360-deg stone sanctuary terrace encircling central pool + beveled coping outer rim & rear apron
  const poolTerraceRing = new THREE.Mesh(new THREE.RingGeometry(3.60, 5.35, 48), causewayToneCoolMat);
  poolTerraceRing.rotation.x = -Math.PI * 0.5;
  poolTerraceRing.position.set(0, 0.145, centerZ);
  poolTerraceRing.receiveShadow = true;
  group.add(poolTerraceRing);
  const poolTerraceSkirt = new THREE.Mesh(new THREE.CylinderGeometry(5.35, 5.35, 0.52, 48, 1, true), darkStoneMat);
  poolTerraceSkirt.position.set(0, -0.115, centerZ);
  group.add(poolTerraceSkirt);
  // Hand-hewn stone coping blocks breaking up the sharp circular outer ring edge of poolTerraceRing
  for (let ti = 0; ti < 18; ti++) {
    const ta = (ti / 18) * Math.PI * 0.96 + 0.06;
    const j = hash2(ti, 7, 131);
    const outerCoping = new THREE.Mesh(
      makeBeveledStoneGeo(0.86 + j * 0.24, 0.16, 0.42 + j * 0.12, 0.036, ti * 3.1, 0.022),
      ti % 2 === 0 ? basaltWallMat : causewayToneCoolMat
    );
    outerCoping.position.set(Math.cos(ta) * 5.22, 0.125 + (j - 0.5) * 0.018, centerZ + Math.sin(ta) * 5.22);
    outerCoping.rotation.y = -ta + Math.PI * 0.5 + (j - 0.5) * 0.05;
    outerCoping.receiveShadow = true;
    group.add(outerCoping);
  }

  const rearApron = new THREE.Mesh(new THREE.RingGeometry(3.60, 12.6, 48, 1, 0, Math.PI), basaltWallMat);
  rearApron.rotation.x = -Math.PI * 0.5;
  rearApron.position.set(0, 0.14, centerZ);
  rearApron.receiveShadow = true;
  group.add(rearApron);
  for (const sgn of [-1, 1]) {
    const apronWall = new THREE.Mesh(makeBeveledStoneGeo(8.2, 0.54, 0.40, 0.048, 41 + sgn, 0.024), darkStoneMat);
    apronWall.position.set(sgn * 8.6, -0.12, centerZ + 0.12);
    group.add(apronWall);
  }

  // 6. Xianxia / Wuxia Sacred Jade-Crystal Spirit Gate (山门 · 灵玉传送阵)
  const portalGroup = new THREE.Group();
  portalGroup.name = 'CONCEPT_C_DIAMOND_PORTAL';
  portalGroup.position.set(0, 0.12, -4.55);

  // Subterranean desaturated olive-slate moss & cavern flora strictly per ECO-E2 lore (hsvSat <= 0.25, zero neon glow!)
  const cavernMossMat = makePbrMaterial('cracked_basalt', {
    color: 0x314032,
    repeatX: 2,
    repeatY: 2,
    normalScale: 0.96,
    roughness: 0.97,
    aoIntensity: 0.84,
    seed: 109,
    materialFamily: 'VEGETATION',
  });
  cavernMossMat.emissive = new THREE.Color(0x000000);
  cavernMossMat.emissiveIntensity = 0.0;
  cavernMossMat.envMapIntensity = 0.02;

  const cavernVineMat = makePbrMaterial('cracked_basalt', {
    color: 0x283629,
    normalScale: 0.88,
    roughness: 0.97,
    aoIntensity: 0.82,
    seed: 113,
    materialFamily: 'VEGETATION',
  });
  cavernVineMat.emissive = new THREE.Color(0x000000);
  cavernVineMat.emissiveIntensity = 0.0;
  cavernVineMat.envMapIntensity = 0.02;

  // Dedicated Xianxia materials with distinct ASCII families:
  //   1) Carved Dark Meteorite-Basalt Gate Core (STONE)
  const obsidianPortalMat = makePbrMaterial('cracked_basalt', {
    map: nanoMasonryTex,
    color: 0x263242,
    repeatX: 2,
    repeatY: 3,
    normalScale: 0.96,
    roughness: 0.56,
    aoIntensity: 0.70,
    seed: 127,
    materialFamily: 'STONE',
  });
  obsidianPortalMat.emissive = new THREE.Color(0x091624);
  obsidianPortalMat.emissiveIntensity = 0.24;

  //   2) Carved Imperial Celadon-Jade Architecture (dormant cold slate-jade until portalWake!)
  const celadonJadeMat = new THREE.MeshStandardMaterial({
    color: 0x223638,
    emissive: new THREE.Color(0x0d403d),
    emissiveIntensity: 0.0,
    roughness: 0.68,
    metalness: 0.08,
  });
  tagAsciiMaterialFamily(celadonJadeMat, 'CRYSTAL', { roughnessOverride: 0.64 });
  celadonJadeMat.envMapIntensity = 0.22;

  //   3) Translucent Luminous Spirit-Quartz Crystal Prisms (dormant dark quartz until portalWake!)
  const spiritQuartzMat = new THREE.MeshStandardMaterial({
    color: 0x2a454a,
    emissive: new THREE.Color(0x16808a),
    emissiveIntensity: 0.0,
    roughness: 0.56,
    metalness: 0.10,
  });
  tagAsciiMaterialFamily(spiritQuartzMat, 'CRYSTAL', { roughnessOverride: 0.52 });
  spiritQuartzMat.envMapIntensity = 0.24;

  //   4) Carved Pale Sanctuary Altar Stone (BONE — crisp fluted architectural stone)
  const altarStoneMat = makePbrMaterial('carved_marble', {
    map: nanoMasonryTex,
    color: 0x6f7a86,
    repeatX: 3,
    repeatY: 1,
    normalScale: 0.78,
    roughness: 0.72,
    aoIntensity: 0.64,
    seed: 131,
    materialFamily: 'BONE',
  });

  // A. 3-Tier Stepped Octagonal Lotus-Altar Dais rising from the central mirror pool (softly beveled stonework!)
  const daisTiers = [
    { r: 2.68, h: 0.16, y: 0.06, mat: darkStoneMat, goldR: 2.62 },
    { r: 2.22, h: 0.16, y: 0.22, mat: altarStoneMat, goldR: 2.16 },
    { r: 1.78, h: 0.16, y: 0.38, mat: obsidianPortalMat, goldR: 1.72 },
  ];
  for (let ti = 0; ti < daisTiers.length; ti++) {
    const dt = daisTiers[ti];
    const tierMesh = new THREE.Mesh(
      perturbGeometryOrganic(new THREE.CylinderGeometry(dt.r, dt.r * 1.03, dt.h, 16, 2), 0.018, 0.008, 0.018, 3.0, 11 + ti),
      dt.mat
    );
    tierMesh.position.set(0, dt.y, 0.12);
    tierMesh.rotation.y = Math.PI / 8;
    tierMesh.receiveShadow = true;
    tierMesh.castShadow = true;
    portalGroup.add(tierMesh);

    // Antique-gold octagonal Bagua inlay collar edging every dais tier
    const collar = new THREE.Mesh(new THREE.TorusGeometry(dt.goldR, 0.026, 6, 16), goldInlayMat);
    collar.rotation.x = Math.PI * 0.5;
    collar.rotation.z = Math.PI / 8;
    collar.position.set(0, dt.y + dt.h * 0.5 + 0.008, 0.12);
    portalGroup.add(collar);
  }
  // Wide ceremonial front approach steps bridging the octagonal dais to the mirror pool (beveled bullnose flagstones)
  for (let st = 0; st < 3; st++) {
    const sw = 2.10 - st * 0.26;
    const step = new THREE.Mesh(makeBeveledStoneGeo(sw, 0.15, 0.44, 0.032, 37 + st, 0.014), st === 1 ? altarStoneMat : darkStoneMat);
    step.position.set(0, 0.06 + st * 0.15, 2.38 - st * 0.34);
    step.receiveShadow = true;
    step.castShadow = true;
    portalGroup.add(step);
  }

  // B. Grounded Angular Basalt Bedrock Roots + Clustered Hexagonal Spirit-Quartz Crystal Outcrops
  const cragSpurSpecs = [
    { x: -2.05, y: 0.38, z: -0.22, rt: 0.42, rb: 0.88, h: 0.88, seg: 6, rot: [0.05, 0.34, -0.20], mat: obsidianPortalMat },
    { x:  2.05, y: 0.38, z: -0.22, rt: 0.42, rb: 0.88, h: 0.88, seg: 6, rot: [0.05, -0.34, 0.20], mat: obsidianPortalMat },
    { x: -2.62, y: 0.24, z:  0.14, rt: 0.34, rb: 0.72, h: 0.56, seg: 5, rot: [0.08, 0.56, -0.14], mat: darkStoneMat },
    { x:  2.62, y: 0.24, z:  0.14, rt: 0.34, rb: 0.72, h: 0.56, seg: 5, rot: [0.08, -0.56, 0.14], mat: darkStoneMat },
  ];
  for (let csi = 0; csi < cragSpurSpecs.length; csi++) {
    const cs = cragSpurSpecs[csi];
    const crag = new THREE.Mesh(new THREE.CylinderGeometry(cs.rt, cs.rb, cs.h, cs.seg, 1), cs.mat);
    crag.position.set(cs.x, cs.y, cs.z);
    crag.rotation.set(cs.rot[0], cs.rot[1], cs.rot[2]);
    crag.castShadow = true;
    crag.receiveShadow = true;
    portalGroup.add(crag);
  }

  // Faceted hexagonal celadon-jade quartz crystal clusters sprouting organically out of the bedrock seams
  const buildHexCrystalPrism = (radius, bodyH, tipH, mat) => {
    const cg = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.86, radius, bodyH, 6), mat);
    shaft.position.y = bodyH * 0.5;
    cg.add(shaft);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(radius * 0.86, tipH, 6), mat);
    tip.position.y = bodyH + tipH * 0.5;
    cg.add(tip);
    return cg;
  };
  const crystalClusterSpecs = [
    { x: -1.82, y: 0.42, z: 0.30, r: 0.16, h: 0.96, tip: 0.34, rot: [0.14, 0.25, 0.26], mat: spiritQuartzMat },
    { x: -2.08, y: 0.38, z: 0.10, r: 0.12, h: 0.68, tip: 0.26, rot: [0.10, 0.72, 0.44], mat: celadonJadeMat },
    { x: -1.62, y: 0.44, z: 0.54, r: 0.10, h: 0.52, tip: 0.22, rot: [0.24, -0.20, 0.18], mat: spiritQuartzMat },
    { x:  1.82, y: 0.42, z: 0.30, r: 0.16, h: 0.96, tip: 0.34, rot: [0.14, -0.25, -0.26], mat: spiritQuartzMat },
    { x:  2.08, y: 0.38, z: 0.10, r: 0.12, h: 0.68, tip: 0.26, rot: [0.10, -0.72, -0.44], mat: celadonJadeMat },
    { x:  1.62, y: 0.44, z: 0.54, r: 0.10, h: 0.52, tip: 0.22, rot: [0.24, 0.20, -0.18], mat: spiritQuartzMat },
  ];
  for (let qi = 0; qi < crystalClusterSpecs.length; qi++) {
    const qc = crystalClusterSpecs[qi];
    const prism = buildHexCrystalPrism(qc.r, qc.h, qc.tip, qc.mat);
    prism.position.set(qc.x, qc.y, qc.z);
    prism.rotation.set(qc.rot[0], qc.rot[1], qc.rot[2]);
    portalGroup.add(prism);
  }

  // Subtle damp moss crevices tucked along the outer wet bedrock ledges
  const moundMossSpecs = [
    { x: -2.42, y: 0.48, z: 0.36, sx: 0.38, sy: 0.12, sz: 0.28 },
    { x:  2.42, y: 0.48, z: 0.36, sx: 0.38, sy: 0.12, sz: 0.28 },
    { x: -1.92, y: 0.72, z: -0.02, sx: 0.28, sy: 0.10, sz: 0.22 },
    { x:  1.92, y: 0.72, z: -0.02, sx: 0.28, sy: 0.10, sz: 0.22 },
  ];
  for (let mmi = 0; mmi < moundMossSpecs.length; mmi++) {
    const mm = moundMossSpecs[mmi];
    const moss = new THREE.Mesh(new THREE.DodecahedronGeometry(0.34, 0), cavernMossMat);
    moss.position.set(mm.x, mm.y, mm.z);
    moss.scale.set(mm.sx, mm.sy, mm.sz);
    moss.rotation.set(0.2 * mmi, 0.7 * mmi, 0.15 * mmi);
    portalGroup.add(moss);
  }

  // C. Twin Carved Xianxia Jade & Meteorite-Stone Spirit Gate (Paifang / Lingmen) Pillars + Upturned Dougong Eaves!
  for (const sgn of [-1, 1]) {
    const pillarGrp = new THREE.Group();
    pillarGrp.position.set(sgn * 1.46, 0.44, 0.0);

    // Carved dark-basalt stepped square plinth (beveled & softly weathered!)
    const pBase = new THREE.Mesh(makeBeveledStoneGeo(0.68, 0.44, 0.68, 0.045, 51 + sgn, 0.016), obsidianPortalMat);
    pBase.position.y = 0.22;
    pBase.castShadow = true;
    pBase.receiveShadow = true;
    pillarGrp.add(pBase);
    const pBaseGold = new THREE.Mesh(makeBeveledStoneGeo(0.72, 0.06, 0.72, 0.015, 53 + sgn, 0.008), goldInlayMat);
    pBaseGold.position.y = 0.45;
    pillarGrp.add(pBaseGold);

    // Octagonal fluted celadon-jade column shaft
    const pShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 3.24, 8), celadonJadeMat);
    pShaft.position.y = 2.08;
    pShaft.castShadow = true;
    pShaft.receiveShadow = true;
    pillarGrp.add(pShaft);

    // Engraved bronze/gold talisman collar bands around each pillar
    for (const bandY of [1.28, 2.38, 3.44]) {
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.09, 8), goldInlayMat);
      band.position.y = bandY;
      pillarGrp.add(band);
    }

    // Carved Xianxia dougong bracket capital
    const capBlock = new THREE.Mesh(makeBeveledStoneGeo(0.64, 0.24, 0.62, 0.036, 57 + sgn, 0.014), altarStoneMat);
    capBlock.position.y = 3.74;
    pillarGrp.add(capBlock);

    // Sweeping upturned Xianxia cloud-scroll eave wing projecting outward from each gate pillar
    const eaveWing = new THREE.Mesh(makeBeveledStoneGeo(0.92, 0.14, 0.56, 0.028, 59 + sgn, 0.012), obsidianPortalMat);
    eaveWing.position.set(sgn * 0.42, 3.92, 0.0);
    eaveWing.rotation.z = sgn * 0.18;
    pillarGrp.add(eaveWing);
    const eaveTip = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.44, 4), goldInlayMat);
    eaveTip.position.set(sgn * 0.90, 4.12, 0.0);
    eaveTip.rotation.z = -sgn * 0.85;
    pillarGrp.add(eaveTip);

    // Fluted jade finial spire crowning each gate post
    const postSpire = buildHexCrystalPrism(0.12, 0.36, 0.24, spiritQuartzMat);
    postSpire.position.set(0, 3.88, 0);
    pillarGrp.add(postSpire);

    portalGroup.add(pillarGrp);
  }

  // Sweeping Xianxia Dual-Tier Curved Paifang Architrave & Crowned Jade Spirit-Pearl Crest
  const lowerBeam = new THREE.Mesh(makeBeveledStoneGeo(3.46, 0.22, 0.52, 0.032, 61, 0.012), obsidianPortalMat);
  lowerBeam.position.set(0, 4.12, 0.0);
  lowerBeam.castShadow = true;
  portalGroup.add(lowerBeam);
  const lowerGoldTrim = new THREE.Mesh(makeBeveledStoneGeo(3.52, 0.05, 0.56, 0.012, 63, 0.006), goldInlayMat);
  lowerGoldTrim.position.set(0, 4.24, 0.0);
  portalGroup.add(lowerGoldTrim);

  // Upper tiered Xianxia ridge roof with graceful upward wing sweep
  const upperRidge = new THREE.Mesh(makeBeveledStoneGeo(2.68, 0.24, 0.44, 0.032, 67, 0.012), altarStoneMat);
  upperRidge.position.set(0, 4.54, 0.0);
  portalGroup.add(upperRidge);
  for (const sgn of [-1, 1]) {
    const ridgeWing = new THREE.Mesh(makeBeveledStoneGeo(0.76, 0.12, 0.40, 0.024, 71 + sgn, 0.01), obsidianPortalMat);
    ridgeWing.position.set(sgn * 1.56, 4.66, 0.0);
    ridgeWing.rotation.z = sgn * 0.26;
    portalGroup.add(ridgeWing);
    const ridgeAccent = new THREE.Mesh(makeBeveledStoneGeo(0.78, 0.04, 0.44, 0.01, 73 + sgn, 0.006), goldInlayMat);
    ridgeAccent.position.set(sgn * 1.56, 4.74, 0.0);
    ridgeAccent.rotation.z = sgn * 0.26;
    portalGroup.add(ridgeAccent);
  }

  // Crowned Lotus-Jade Keystone Cradle & Luminous Spirit Pearl (y = 5.02)
  const keystoneCradle = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.045, 6, 16, Math.PI), goldInlayMat);
  keystoneCradle.rotation.z = Math.PI;
  keystoneCradle.position.set(0, 4.98, 0.06);
  portalGroup.add(keystoneCradle);
  const spiritPearlMat = new THREE.MeshStandardMaterial({
    color: 0x2b4549,
    emissive: new THREE.Color(0x28d4c8),
    emissiveIntensity: 0.0,
    roughness: 0.48,
    metalness: 0.08,
  });
  tagAsciiMaterialFamily(spiritPearlMat, 'CRYSTAL', { roughnessOverride: 0.42 });
  const spiritPearl = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 1), spiritPearlMat);
  spiritPearl.position.set(0, 5.06, 0.06);
  portalGroup.add(spiritPearl);

  // D. Counter-Rotating Concentric Wu-Xing / Bagua Celestial Array Rings (animated smoothly in update!)
  const baguaOuterRing = new THREE.Group();
  baguaOuterRing.position.set(0, 2.28, 0.18);
  const outerRingMesh = new THREE.Mesh(new THREE.TorusGeometry(1.56, 0.032, 6, 48), goldInlayMat);
  baguaOuterRing.add(outerRingMesh);
  for (let ni = 0; ni < 8; ni++) {
    const a = (ni / 8) * Math.PI * 2;
    const node = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), ni % 2 === 0 ? goldInlayMat : spiritQuartzMat);
    node.position.set(Math.cos(a) * 1.56, Math.sin(a) * 1.56, 0.02);
    baguaOuterRing.add(node);
  }
  portalGroup.add(baguaOuterRing);

  const baguaInnerRing = new THREE.Group();
  baguaInnerRing.position.set(0, 2.28, 0.24);
  const innerRingMesh = new THREE.Mesh(new THREE.TorusGeometry(1.24, 0.024, 6, 40), celadonJadeMat);
  baguaInnerRing.add(innerRingMesh);
  for (let fi = 0; fi < 5; fi++) {
    const a = (fi / 5) * Math.PI * 2 + Math.PI * 0.5;
    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 0), spiritPearlMat);
    orb.position.set(Math.cos(a) * 1.24, Math.sin(a) * 1.24, 0.02);
    baguaInnerRing.add(orb);
  }
  portalGroup.add(baguaInnerRing);

  // E. Four Gently Levitating Inscribed Jade Seal Tablets (Yubei 玉碑) Flanking the Spirit Gate
  const floatingJadeTablets = [];
  const tabletSpecs = [
    { x: -2.52, y: 1.72, z: 0.42, h: 0.92, w: 0.26, phase: 0.0, tiltZ: 0.06 },
    { x:  2.52, y: 1.72, z: 0.42, h: 0.92, w: 0.26, phase: 1.6, tiltZ: -0.06 },
    { x: -2.18, y: 3.16, z: 0.26, h: 0.78, w: 0.22, phase: 3.1, tiltZ: -0.05 },
    { x:  2.18, y: 3.16, z: 0.26, h: 0.78, w: 0.22, phase: 4.7, tiltZ: 0.05 },
  ];
  for (let ti = 0; ti < tabletSpecs.length; ti++) {
    const ts = tabletSpecs[ti];
    const tGrp = new THREE.Group();
    tGrp.position.set(ts.x, ts.y, ts.z);
    tGrp.rotation.z = ts.tiltZ;
    const slab = new THREE.Mesh(new THREE.BoxGeometry(ts.w, ts.h, 0.08), celadonJadeMat);
    tGrp.add(slab);
    const tipTop = new THREE.Mesh(new THREE.ConeGeometry(ts.w * 0.62, 0.18, 4), spiritQuartzMat);
    tipTop.rotation.y = Math.PI * 0.25;
    tipTop.position.y = ts.h * 0.5 + 0.09;
    tGrp.add(tipTop);
    const sealBand = new THREE.Mesh(new THREE.BoxGeometry(ts.w * 1.12, 0.055, 0.10), goldInlayMat);
    sealBand.position.y = 0.08;
    tGrp.add(sealBand);
    portalGroup.add(tGrp);
    floatingJadeTablets.push({ group: tGrp, baseY: ts.y, phase: ts.phase, tiltZ: ts.tiltZ });
  }

  // F. Carved Inner Jade Arch Frame & Serene Liquid-Mercury / Aquamarine Spirit-Mirror Vortex
  const AP_BOT_Y = 0.48;
  const AP_MID_Y = 2.26;
  const AP_MID_X = 1.12;
  const AP_TOP_Y = 3.92;
  const archFrameShape = new THREE.Shape();
  archFrameShape.moveTo(-1.26, AP_BOT_Y);
  archFrameShape.lineTo(1.26, AP_BOT_Y);
  archFrameShape.lineTo(1.26, 2.75);
  archFrameShape.quadraticCurveTo(1.26, 3.62, 0.0, 4.06);
  archFrameShape.quadraticCurveTo(-1.26, 3.62, -1.26, 2.75);
  archFrameShape.closePath();

  const innerHole = new THREE.Path();
  innerHole.moveTo(-AP_MID_X, AP_BOT_Y + 0.06);
  innerHole.lineTo(AP_MID_X, AP_BOT_Y + 0.06);
  innerHole.lineTo(AP_MID_X, 2.72);
  innerHole.quadraticCurveTo(AP_MID_X, 3.48, 0.0, AP_TOP_Y);
  innerHole.quadraticCurveTo(-AP_MID_X, 3.48, -AP_MID_X, 2.72);
  innerHole.closePath();
  archFrameShape.holes.push(innerHole);

  const innerRimMesh = new THREE.Mesh(
    new THREE.ExtrudeGeometry(archFrameShape, { depth: 0.34, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.035, bevelSegments: 2 }),
    celadonJadeMat
  );
  innerRimMesh.position.set(0, 0, -0.17);
  innerRimMesh.castShadow = true;
  innerRimMesh.receiveShadow = true;
  portalGroup.add(innerRimMesh);

  // Serene Liquid-Jade / Silver Spirit-Mirror Portal Shader (ARCANE family — calm luminous constellation vortex, zero blowout!)
  const subPortalMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uIgnition: { value: 1.0 },
      uRimWhite: { value: new THREE.Color(0x9ff6ee) },
      uMistCyan: { value: new THREE.Color(0x28bca8) },
      uMidTeal: { value: new THREE.Color(0x0b5f6e) },
      uDeepCore: { value: new THREE.Color(0x061b2e) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec2 vLocalPos;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vLocalPos = position.xy;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      precision highp float;
      uniform float uTime;
      uniform float uIgnition;
      uniform vec3 uRimWhite;
      uniform vec3 uMistCyan;
      uniform vec3 uMidTeal;
      uniform vec3 uDeepCore;
      varying vec2 vUv;
      varying vec2 vLocalPos;
      varying vec3 vWorldPos;
      ${SHARED_FBM_GLSL}
      void main() {
        vec2 p = vec2(vLocalPos.x / 1.12, (vLocalPos.y - 2.18) / 1.68);
        float r = length(p * vec2(1.05, 0.88));
        float edgeDist = clamp(1.0 - r, 0.0, 1.0);

        // Serene counter-swirling Xianxia spirit-mirror ripples + liquid jade caustics
        float ang = atan(p.y, p.x);
        float spiral = sin(r * 11.5 - uTime * 1.45 + sin(ang * 3.0 + uTime * 0.45) * 1.4);
        vec2 warp = vec2(
          fFbm(p * 2.1 + vec2(uTime * 0.14, -uTime * 0.22)),
          fFbm(p * 2.3 + vec2(-uTime * 0.12, uTime * 0.16) + vec2(3.7, 1.9))
        );
        float mist = fFbm(p * 2.8 + (warp - 0.5) * 1.35 + vec2(0.0, -uTime * 0.24));
        float rippleRing = pow(max(0.0, spiral * 0.5 + 0.5), 4.0) * smoothstep(0.95, 0.12, r);
        float outerRim = smoothstep(0.32, 0.0, edgeDist);
        float coreDepth = smoothstep(0.68, 0.04, r);

        vec3 col = mix(uMidTeal, uDeepCore, coreDepth * 0.78);
        col = mix(col, uMistCyan, clamp(mist * 0.55 + rippleRing * 0.48 + outerRim * 0.65, 0.0, 0.88));
        col = mix(col, uRimWhite, clamp(outerRim * 0.52 + rippleRing * 0.32 * smoothstep(0.2, 0.85, mist), 0.0, 0.78));
        col *= (0.86 + 0.14 * sin(uTime * 1.2 + r * 3.0));
        // Dormant sunken carved slate mirror when unlit (uIgnition = 0), blazing liquid-jade vortex when awakened (1)
        float wake = smoothstep(0.32, 1.0, uIgnition);
        vec3 dormantStone = mix(vec3(0.018, 0.026, 0.044), vec3(0.048, 0.072, 0.105), clamp(edgeDist * 0.6 + mist * 0.28, 0.0, 1.0));
        col = mix(dormantStone, col, wake);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
    transparent: false,
    depthWrite: true,
    side: THREE.DoubleSide,
  });
  tagAsciiMaterialFamily(subPortalMat, 'ARCANE', { roughnessOverride: 0.12 });
  subPortalMat.userData.asciiIncludeAux = true;
  subPortalMat.userData.asciiExcludeAux = false;

  const pCoreShape = new THREE.Shape();
  pCoreShape.moveTo(-AP_MID_X, AP_BOT_Y + 0.05);
  pCoreShape.lineTo(AP_MID_X, AP_BOT_Y + 0.05);
  pCoreShape.lineTo(AP_MID_X, 2.72);
  pCoreShape.quadraticCurveTo(AP_MID_X, 3.48, 0.0, AP_TOP_Y);
  pCoreShape.quadraticCurveTo(-AP_MID_X, 3.48, -AP_MID_X, 2.72);
  pCoreShape.closePath();
  const pCoreMesh = new THREE.Mesh(new THREE.ShapeGeometry(pCoreShape, 20), subPortalMat);
  pCoreMesh.position.set(0, 0, 0.04);
  portalGroup.add(pCoreMesh);

  // Subtle Jade-Cyan Aura Halo peeking softly behind the Spirit Gate (zero white-out glare!)
  const portalSpillMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uIgnition: { value: 1.0 },
      uCyan: { value: new THREE.Color(0x22c8b8) },
      uPearl: { value: new THREE.Color(0x9ff6ee) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      precision highp float;
      uniform float uTime;
      uniform float uIgnition;
      uniform vec3 uCyan;
      uniform vec3 uPearl;
      varying vec2 vUv;
      void main() {
        vec2 c = (vUv - vec2(0.5, 0.48)) * vec2(2.0, 2.0);
        float r = length(c * vec2(1.05, 0.90));
        float ring = exp(-pow(r - 0.56, 2.0) * 14.0) * 0.20;
        float mist = exp(-r * r * 2.8) * 0.14;
        float pulse = 0.92 + 0.08 * sin(uTime * 1.25);
        float alpha = clamp((ring + mist) * pulse * smoothstep(1.02, 0.30, r), 0.0, 0.24) * smoothstep(0.35, 1.0, uIgnition);
        vec3 col = mix(uCyan, uPearl, clamp(ring * 1.4, 0.0, 1.0));
        gl_FragColor = vec4(col * alpha, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  portalSpillMat.userData.asciiExcludeAux = true;

  const portalHaloMesh = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 5.0), portalSpillMat);
  portalHaloMesh.position.set(0, 2.28, -0.18);
  portalHaloMesh.renderOrder = 7;
  portalGroup.add(portalHaloMesh);

  // Forward-sloping volumetric shine beam piercing gently across the mirror pool
  const portalBeamMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uIgnition: { value: 1.0 },
      uCyan: { value: new THREE.Color(0x16c8ee) },
      uPearl: { value: new THREE.Color(0x88f0ff) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      precision highp float;
      uniform float uTime;
      uniform float uIgnition;
      uniform vec3 uCyan;
      uniform vec3 uPearl;
      varying vec2 vUv;
      void main() {
        // vUv.y = 1 near portal throat, 0 fanning out into foreground mist/pool
        float along = smoothstep(0.0, 0.94, vUv.y) * smoothstep(1.0, 0.86, vUv.y);
        float widthMask = exp(-pow((vUv.x - 0.5) * (2.6 + (1.0 - vUv.y) * 1.1), 2.0) * 2.2);
        float streak = 0.78 + 0.22 * sin(vUv.x * 22.0 + uTime * 0.65) * sin(vUv.y * 8.0 - uTime * 1.1);
        float alpha = along * widthMask * streak * 0.14 * smoothstep(0.45, 1.0, uIgnition);
        vec3 col = mix(uCyan, uPearl, smoothstep(0.45, 0.96, vUv.y) * 0.55);
        gl_FragColor = vec4(col * alpha, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  portalBeamMat.userData.asciiExcludeAux = true;

  const portalForwardSpill = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 4.0), portalBeamMat);
  portalForwardSpill.position.set(0, 1.38, 2.15);
  portalForwardSpill.rotation.x = -0.96;
  portalForwardSpill.renderOrder = 7;
  portalGroup.add(portalForwardSpill);

  const portalPoolCaustic = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 3.6), portalBeamMat);
  portalPoolCaustic.position.set(0, 0.08, 2.50);
  portalPoolCaustic.rotation.x = -Math.PI * 0.5;
  portalPoolCaustic.renderOrder = 7;
  portalGroup.add(portalPoolCaustic);

  // Balanced cyan rift lights illuminating carved jambs, threshold steps & mirror pool without clipping to white
  const portalThroatLight = new THREE.PointLight(0x46e0ff, 0.0, 11.2, 1.48);
  portalThroatLight.position.set(0, 2.18, 1.15);
  portalGroup.add(portalThroatLight);
  const portalPoolMistLight = new THREE.PointLight(0x28c8f0, 0.0, 11.8, 1.42);
  portalPoolMistLight.position.set(0, 0.88, 2.65);
  portalGroup.add(portalPoolMistLight);

  group.add(portalGroup);

  // Sculpted Translucent Atmospheric Portal Mist Curling Around Both Flanks & Rolling Across the Obsidian Mirror Pool
  const subSmokeMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uIgnition: { value: 0.0 },
      uShadow: { value: new THREE.Color(0x164c6b) },
      uColor: { value: new THREE.Color(0x3eaed4) },
      uHighlight: { value: new THREE.Color(0x98e6ff) },
    },
    vertexShader: PORTAL_VERT,
    fragmentShader: /* glsl */ `
      precision highp float;
      uniform float uTime;
      uniform float uIgnition;
      uniform vec3 uShadow;
      uniform vec3 uColor;
      uniform vec3 uHighlight;
      varying vec2 vUv;
      ${SHARED_FBM_GLSL}
      void main() {
        vec2 warp = vec2(
          fFbm(vec2(vUv.x * 2.4 + uTime * 0.24, vUv.y * 2.2 - uTime * 0.34)),
          fFbm(vec2(vUv.x * 2.7 - uTime * 0.20, vUv.y * 2.5 + uTime * 0.20))
        );
        float billow = fFbm(vUv * vec2(3.0, 2.5) + warp * 2.0 + vec2(uTime * 0.22, -uTime * 0.40));
        float wisps = fFbm(vUv * vec2(5.2, 4.0) - warp * 1.5 + vec2(-uTime * 0.18, -uTime * 0.34));
        vec2 c = (vUv - vec2(0.5, 0.46)) * 2.0;
        float rad = length(c * vec2(0.84, 0.96)) + (warp.x - 0.5) * 0.38;
        float env = smoothstep(0.94, 0.16, rad);
        float plume = billow * 0.54 + wisps * 0.46;
        float density = smoothstep(0.22, 0.64, plume);
        float wake = smoothstep(0.28, 1.0, uIgnition);
        float a = clamp(env * pow(density, 0.94) * 0.34, 0.0, 0.34) * wake;
        vec3 col = mix(uShadow, uColor, smoothstep(0.18, 0.56, billow));
        col = mix(col, uHighlight, smoothstep(0.40, 0.78, wisps) * 0.72);
        gl_FragColor = vec4(col * 0.80, a);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
    side: THREE.DoubleSide,
  });
  subSmokeMat.userData.asciiExcludeAux = true;
  const smokePlanes = [];
  const smokeSpecs = [
    // Luminous vapor plumes framing the monolith shoulders outward so they catch (never smother!) the portal shine
    { x: -1.82, y: 2.28, z: -3.66, sx: 2.5, sy: 3.7, ry: 0.18, rx: -0.04 },
    { x:  1.82, y: 2.28, z: -3.66, sx: 2.5, sy: 3.7, ry: -0.18, rx: -0.04 },
    // Mid-flank swirling curtains curling outward past the monolith waist between inner braziers
    { x: -2.02, y: 1.32, z: -3.26, sx: 4.0, sy: 2.3, ry: 0.14, rx: -0.12 },
    { x:  2.02, y: 1.32, z: -3.26, sx: 4.0, sy: 2.3, ry: -0.14, rx: -0.12 },
    // Rolling luminous mist spilling cleanly down the steps across the central obsidian mirror pool
    { x:  0.00, y: 0.62, z: -2.86, sx: 6.2, sy: 2.1, ry: 0.00, rx: -0.28 },
    { x: -2.06, y: 0.54, z: -1.88, sx: 5.0, sy: 2.4, ry: 0.15, rx: -0.50 },
    { x:  2.06, y: 0.54, z: -1.88, sx: 5.0, sy: 2.4, ry: -0.15, rx: -0.50 },
    // Low icy pool-surface wisps drifting gracefully in front of Happi
    { x: -1.06, y: 0.38, z: -1.24, sx: 4.4, sy: 2.0, ry: 0.06, rx: -0.74 },
    { x:  1.06, y: 0.38, z: -1.24, sx: 4.4, sy: 2.0, ry: -0.06, rx: -0.74 },
  ];
  for (const sp of smokeSpecs) {
    const sm = new THREE.Mesh(new THREE.PlaneGeometry(sp.sx, sp.sy), subSmokeMat);
    sm.position.set(sp.x, sp.y, sp.z);
    sm.rotation.set(sp.rx, sp.ry, 0);
    sm.renderOrder = 5;
    group.add(sm);
    smokePlanes.push({ mesh: sm, baseX: sp.x, baseY: sp.y });
  }

  // 7. UNIFIED CITADEL FIRE SYSTEM: EXACTLY 4 symmetrically aligned sanctuary fire fixtures
  //    (2 outer flanking dais braziers + 2 aligned foreground causeway lantern pedestals — removed 2 cramped inner pillar braziers!)
  const UNIFIED_FIRE_CORE = 0xffe07a;
  const UNIFIED_FIRE_MID = 0xff7b1c;
  const UNIFIED_FIRE_OUTER = 0xa62006;
  const UNIFIED_FIRE_LIGHT = 0xffa846;
  const brazierCoords = [
    { x: -3.55, z: -2.85, seed: 3.7, sc: 1.00 },
    { x: 3.55,  z: -2.85, seed: 5.0, sc: 1.00 },
  ];
  // Start cold & dark (0x1a1f28) until Start button ignites braziers/lanterns!
  const subBrazierCoalMat = new THREE.MeshBasicMaterial({ color: 0x1a1f28 });
  tagAsciiMaterialFamily(subBrazierCoalMat, 'STONE', { roughnessOverride: 0.92 });
  const subBraziers = [];
  for (const bc of brazierCoords) {
    const built = buildProportionedRitualBrazier({
      materials: { stone: darkStoneMat, trim: bronzeHammeredMat, iron: ironMat },
    });
    const coalBed = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.22, 0.14, 10), subBrazierCoalMat);
    coalBed.position.set(0, built.flameAnchorY - 0.02, 0);
    built.group.add(coalBed);
    const flame = buildFirePlumeCluster(0.86, 1.38, bc.seed, 'fire_brazier');
    if (flame.material) {
      flame.material.blending = THREE.NormalBlending;
      if (flame.material.uniforms?.uCoreColor) flame.material.uniforms.uCoreColor.value.setHex(UNIFIED_FIRE_CORE);
      if (flame.material.uniforms?.uMidColor) flame.material.uniforms.uMidColor.value.setHex(UNIFIED_FIRE_MID);
      if (flame.material.uniforms?.uOuterColor) flame.material.uniforms.uOuterColor.value.setHex(UNIFIED_FIRE_OUTER);
      if (flame.material.uniforms?.uOpacity) flame.material.uniforms.uOpacity.value = 0.0;
    }
    flame.group.position.set(0, built.flameAnchorY + 0.02, 0);
    flame.group.visible = false;
    flame.group.renderOrder = 6;
    built.group.add(flame.group);
    built.group.position.set(bc.x, 0.26, bc.z);
    built.group.scale.setScalar(bc.sc);
    group.add(built.group);
    subBraziers.push({ group: built.group, flameGroup: flame.group, flameMat: flame.material });
  }

  // Unified outer-brazier point lights + flanking colonnade sconces + foreground lantern pedestals (EXACT same fire hue!)
  const outerFireL = new THREE.PointLight(UNIFIED_FIRE_LIGHT, 0.0, 14, 1.42);
  outerFireL.position.set(-3.55, 2.05, -2.75);
  group.add(outerFireL);
  const outerFireR = new THREE.PointLight(UNIFIED_FIRE_LIGHT, 0.0, 14, 1.42);
  outerFireR.position.set(3.55, 2.05, -2.75);
  group.add(outerFireR);

  const lanternCoreMat = tagAsciiMaterialFamily(new THREE.MeshBasicMaterial({ color: 0x1b212b }), 'METAL', { roughnessOverride: 0.88 });
  const pedFlames = [];
  const colSconceLights = [];
  const causewayLights = [];
  for (const sgn of [-1, 1]) {
    // Mid-colonnade warm amber sconce pool grazing pilasters & stairs (unified fire hue, off until ignite)
    const colSconceLight = new THREE.PointLight(UNIFIED_FIRE_LIGHT, 0.0, 13.5, 1.45);
    colSconceLight.position.set(sgn * 7.85, 4.45, -3.45);
    group.add(colSconceLight);
    colSconceLights.push(colSconceLight);

    // Symmetrically aligned foreground sanctuary lantern pedestal (exact matching height, placement & upright stance!)
    const pedGrp = new THREE.Group();
    pedGrp.position.set(sgn * 1.94, 0.13, 5.26);
    pedGrp.rotation.set(0, 0, 0);

    // Grounded contact occlusion shadow disc seated directly beneath the stone plinth
    const pedShadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.54, 16),
      createContactShadowMaterial()
    );
    pedShadow.rotation.x = -Math.PI * 0.5;
    pedShadow.position.y = 0.018;
    pedGrp.add(pedShadow);

    // Stepped octagonal stone plinth
    const pedPlinthLo = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 0.10, 8), darkStoneMat);
    pedPlinthLo.position.y = 0.05;
    pedPlinthLo.castShadow = true;
    pedPlinthLo.receiveShadow = true;
    pedGrp.add(pedPlinthLo);

    const pedPlinthHi = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 0.12, 8), basaltWallMat);
    pedPlinthHi.position.y = 0.16;
    pedPlinthHi.castShadow = true;
    pedPlinthHi.receiveShadow = true;
    pedGrp.add(pedPlinthHi);

    // 4 sculpted corner buttress brackets anchoring shaft to plinth
    for (let bi = 0; bi < 4; bi++) {
      const ang = (bi * Math.PI * 0.5) + Math.PI * 0.25;
      const butt = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.26, 0.15), darkStoneMat);
      butt.position.set(Math.cos(ang) * 0.21, 0.29, Math.sin(ang) * 0.21);
      butt.rotation.y = -ang + Math.PI * 0.5;
      butt.rotation.x = 0.26;
      butt.castShadow = true;
      pedGrp.add(butt);
    }

    // Tapered fluted octagonal stone shaft + mid-collar molding
    const pedShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.185, 0.62, 8), basaltWallMat);
    pedShaft.position.y = 0.52;
    pedShaft.castShadow = true;
    pedShaft.receiveShadow = true;
    pedGrp.add(pedShaft);

    const pedMidRing = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.05, 8), bronzeHammeredMat);
    pedMidRing.position.y = 0.44;
    pedGrp.add(pedMidRing);

    const pedTopRing = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.16, 0.06, 8), darkStoneMat);
    pedTopRing.position.y = 0.83;
    pedGrp.add(pedTopRing);

    // Sculpted bronze-rimmed fire basin deck
    const pedBasin = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.22, 0.07, 8), bronzeHammeredMat);
    pedBasin.position.y = 0.89;
    pedBasin.castShadow = true;
    pedGrp.add(pedBasin);

    // 4-bar wrought-iron openwork lantern cage framing the recessed flame chamber
    for (let ci = 0; ci < 4; ci++) {
      const ang = (ci * Math.PI * 0.5) + Math.PI * 0.25;
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.36, 6), ironMat);
      bar.position.set(Math.cos(ang) * 0.175, 1.10, Math.sin(ang) * 0.175);
      bar.castShadow = true;
      pedGrp.add(bar);
    }
    const pedCageBelt = new THREE.Mesh(new THREE.TorusGeometry(0.178, 0.014, 6, 8), ironMat);
    pedCageBelt.rotation.x = Math.PI * 0.5;
    pedCageBelt.position.y = 1.09;
    pedGrp.add(pedCageBelt);

    // Unified procedural fire plume inside the wrought-iron cage (replaces mismatched diamond gem!)
    const pedFlame = buildFirePlumeCluster(0.28, 0.36, sgn < 0 ? 1.9 : 4.2, 'fire_brazier');
    if (pedFlame.material) {
      pedFlame.material.blending = THREE.NormalBlending;
      if (pedFlame.material.uniforms?.uCoreColor) pedFlame.material.uniforms.uCoreColor.value.setHex(UNIFIED_FIRE_CORE);
      if (pedFlame.material.uniforms?.uMidColor) pedFlame.material.uniforms.uMidColor.value.setHex(UNIFIED_FIRE_MID);
      if (pedFlame.material.uniforms?.uOuterColor) pedFlame.material.uniforms.uOuterColor.value.setHex(UNIFIED_FIRE_OUTER);
      if (pedFlame.material.uniforms?.uOpacity) pedFlame.material.uniforms.uOpacity.value = 0.0;
    }
    pedFlame.group.position.y = 0.93;
    pedFlame.group.visible = false;
    pedFlame.group.renderOrder = 6;
    pedGrp.add(pedFlame.group);
    pedFlames.push({ flameGroup: pedFlame.group, flameMat: pedFlame.material });

    // Multi-tiered flared pagoda/gothic iron roof hood + upturned eaves + bronze finial spire
    const pedEave = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.34, 0.09, 4), ironMat);
    pedEave.position.y = 1.31;
    pedEave.rotation.y = Math.PI * 0.25;
    pedEave.castShadow = true;
    pedGrp.add(pedEave);

    const pedRoofHip = new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.16, 4), ironMat);
    pedRoofHip.position.y = 1.43;
    pedRoofHip.rotation.y = Math.PI * 0.25;
    pedRoofHip.castShadow = true;
    pedGrp.add(pedRoofHip);

    for (let ei = 0; ei < 4; ei++) {
      const ang = (ei * Math.PI * 0.5) + Math.PI * 0.25;
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.09, 4), bronzeHammeredMat);
      tip.position.set(Math.cos(ang) * 0.25, 1.325, Math.sin(ang) * 0.25);
      tip.rotation.z = -Math.cos(ang) * 0.72;
      tip.rotation.x = Math.sin(ang) * 0.72;
      pedGrp.add(tip);
    }

    const pedFinial = new THREE.Mesh(new THREE.ConeGeometry(0.034, 0.12, 6), goldInlayMat);
    pedFinial.position.y = 1.54;
    pedGrp.add(pedFinial);

    group.add(pedGrp);

    const causewayLight = new THREE.PointLight(UNIFIED_FIRE_LIGHT, 0.0, 11.2, 1.48);
    causewayLight.position.set(sgn * 1.92, 1.42, 5.25);
    group.add(causewayLight);
    causewayLights.push(causewayLight);
  }

  // 8. Soft Tapered Overhead Oculus Moonbeam (brightest inside the open top oculus, fading softly BEFORE the portal so it never blows out the diamond!)
  const shaftBeamMat = new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(0x88c8ff) },
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormalV;
      varying vec3 vViewPos;
      void main() {
        vUv = uv;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mv.xyz;
        vNormalV = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      precision highp float;
      uniform vec3 uColor;
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vNormalV;
      varying vec3 vViewPos;
      void main() {
        float fres = abs(dot(normalize(vNormalV), normalize(vViewPos)));
        float softEdge = pow(fres, 2.35);
        // Brightest right where sky pours through the jagged oculus mouth (top), tapering softly downward so the portal stays crisp
        float vert = smoothstep(0.06, 0.76, vUv.y) * smoothstep(1.0, 0.90, vUv.y);
        float streak = 0.78 + 0.22 * sin(vUv.x * 25.132 + uTime * 0.22);
        float a = softEdge * vert * streak * 0.042;
        gl_FragColor = vec4(uColor, a);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  shaftBeamMat.userData.asciiExcludeAux = true;
  const beamConfigs = [
    { rt: 2.35, rb: 3.15, h: 8.6 },
    { rt: 1.45, rb: 2.05, h: 8.4 },
  ];
  for (const bm of beamConfigs) {
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(bm.rt, bm.rb, bm.h, 24, 1, true), shaftBeamMat);
    beam.position.set(0, 6.85, centerZ + 0.75);
    group.add(beam);
  }

  // Strictly source-backed rising embers anchored to the 4 grounded ritual brazier bowls (ZERO orphan open-air sparks!)
  const MAX_BRAZIER_EMBERS = 24;
  const emberGeo = new THREE.OctahedronGeometry(0.036, 0);
  const brazierEmberMat = new THREE.MeshBasicMaterial({ color: 0xffb84d, transparent: true, opacity: 0.92 });
  tagAsciiMaterialFamily(brazierEmberMat, 'FIRE', { roughnessOverride: 0.25 });
  const brazierEmberMesh = new THREE.InstancedMesh(emberGeo, brazierEmberMat, MAX_BRAZIER_EMBERS);
  brazierEmberMesh.name = 'CONCEPT_C_BRAZIER_EMBERS';
  const emberSeeds = new Float32Array(MAX_BRAZIER_EMBERS * 4);
  for (let ei = 0; ei < MAX_BRAZIER_EMBERS; ei++) {
    emberSeeds[ei * 4 + 0] = ei % brazierCoords.length; // source brazier index
    emberSeeds[ei * 4 + 1] = hash2(ei, 2, 97);          // lifecycle phase offset
    emberSeeds[ei * 4 + 2] = 0.45 + hash2(ei, 3, 101) * 0.45; // bounded rise speed
    emberSeeds[ei * 4 + 3] = (hash2(ei, 4, 103) * 2 - 1) * 0.22; // tight lateral wander <= 0.22m
  }
  group.add(brazierEmberMesh);

  // 8B. Logical Subterranean Ruin Ecology (Sunlight + Rain through Sinkhole Oculus) & Broken Historical Ruins!
  //     - Hanging Sinkhole Ivy Vines draping from the sunlit jagged oculus rim into the sky beam
  //     - Damp Cavern Moss & Ferns clinging to wet pool coping, causeway curb cracks, pier roots & fallen stones
  //     - Broken Ruins (earthquake collapse debris): toppled fluted column drums in the sunken cisterns,
  //       snapped carved arch lintels, leaning broken Archive obelisk, and mossy masonry rubble piles
  const oculusVinesGrp = new THREE.Group();
  oculusVinesGrp.name = 'CONCEPT_C_OCULUS_VINES';
  // ECO-E2 §5.1 flora_oculus_ivy: Drapes strictly from the outer rocky overhang collar (vr >= 4.22)
  // hugging the rim curvature with desaturated olive-slate foliage sprays — NEVER crosses center sky aperture!
  for (let vi = 0; vi < 18; vi++) {
    const ang = (vi / 18) * Math.PI * 2 + 0.18;
    const jit = hash2(vi, 13, 127);
    // Keep front-center camera sightline clear of the sky moon bloom
    if (Math.sin(ang) > 0.15 && jit < 0.80) continue;
    const asymR = Math.sin(ang * 2.0 + 0.45) * 0.42 + Math.cos(ang * 3.0 - 0.85) * 0.34;
    const vr = 4.22 + asymR + (jit - 0.5) * 0.26;
    const vx = Math.cos(ang) * vr;
    const vz = centerZ + Math.sin(ang) * vr;
    const dropLen = 0.48 + jit * 0.56;
    const vineSpray = buildHangingIvyVine(dropLen, 10 + vi * 3.1, { tintHex: 0x5c6e5c, cardScale: 0.68 });
    vineSpray.position.set(vx, 9.64, vz);
    // Gently pull trailing tip outward along the rock overhang so center skylight remains wide open
    vineSpray.rotation.set(Math.sin(ang) * 0.18, -ang, -Math.cos(ang) * 0.18);
    oculusVinesGrp.add(vineSpray);
  }
  group.add(oculusVinesGrp);

  const ruinVegGrp = new THREE.Group();
  ruinVegGrp.name = 'CONCEPT_C_RUIN_VEGETATION';
  // Grounded alpha-cutout pinnate fern rosettes (desaturated olive-slate <= 0.25 HSV sat, zero neon ConeGeometry stars!)
  function addCavernFern(fx, fy, fz, scale = 0.65, seedIdx = 0) {
    const fern = buildFernRosette(scale, 5 + seedIdx * 2.9, { tintHex: 0x5d705e, frondCount: 5 });
    fern.position.set(fx, fy, fz);
    fern.rotation.y = hash2(seedIdx, 7, 139) * Math.PI * 2;
    ruinVegGrp.add(fern);
  }
  // Damp subterranean crevices strictly anchored to pool coping joints, cistern lips, pier plinths & bastion rubble seams
  // (Zero plastic shrubs out in open walkway lanes!)
  const dampMossSpots = [
    { x: -3.72, y: 0.14, z: -0.58, sx: 0.72, sy: 0.08, sz: 0.54, fern: true, fungi: 'polypore' },
    { x:  3.78, y: 0.14, z: -0.64, sx: 0.70, sy: 0.08, sz: 0.52, fern: true, fungi: 'polypore' },
    { x: -4.62, y: 0.15, z: -2.68, sx: 0.78, sy: 0.09, sz: 0.58, fern: false, fungi: 'quartz' },
    { x:  4.66, y: 0.15, z: -2.60, sx: 0.76, sy: 0.09, sz: 0.56, fern: false, fungi: 'quartz' },
    { x: -5.12, y: 0.15, z:  4.35, sx: 0.64, sy: 0.08, sz: 0.52, fern: true },
    { x:  5.35, y: 0.15, z:  4.62, sx: 0.62, sy: 0.08, sz: 0.50, fern: true },
    { x: -6.20, y: 0.16, z:  1.60, sx: 0.72, sy: 0.08, sz: 0.56, fern: true },
    { x:  6.30, y: 0.16, z:  1.45, sx: 0.70, sy: 0.08, sz: 0.54, fern: true },
    { x: -8.35, y: 0.18, z: -4.20, sx: 0.84, sy: 0.09, sz: 0.62, fern: false, fungi: 'polypore' },
    { x:  8.45, y: 0.18, z: -4.10, sx: 0.80, sy: 0.09, sz: 0.60, fern: false, fungi: 'quartz' },
    { x: -3.28, y: 0.15, z:  1.95, sx: 0.56, sy: 0.07, sz: 0.48, fern: false },
    { x:  3.34, y: 0.15, z:  1.82, sx: 0.54, sy: 0.07, sz: 0.46, fern: false },
  ];
  for (let mi = 0; mi < dampMossSpots.length; mi++) {
    const ms = dampMossSpots[mi];
    for (let ti = 0; ti < 2; ti++) {
      const ang = ti * 2.4 + mi * 0.7;
      const tuft = new THREE.Mesh(
        perturbGeometryOrganic(new THREE.DodecahedronGeometry(0.24, 1), 0.04, 0.015, 0.04, 3.6, mi + ti),
        ti % 2 === 0 ? cavernMossMat : cavernVineMat
      );
      tuft.position.set(ms.x + Math.cos(ang) * 0.14 * ms.sx, ms.y, ms.z + Math.sin(ang) * 0.14 * ms.sz);
      tuft.scale.set(ms.sx * 0.74, ms.sy, ms.sz * 0.74);
      tuft.rotation.set(0.06 * ti, ang, 0.04 * mi);
      ruinVegGrp.add(tuft);
    }
    if (ms.fern) addCavernFern(ms.x, ms.y + 0.01, ms.z, 0.48 + (mi % 3) * 0.07, mi);
    if (ms.fungi === 'polypore') {
      const poly = buildSeepShelfPolypore3D(11 + mi * 5, 0.68);
      poly.position.set(ms.x, ms.y + 0.02, ms.z);
      poly.rotation.y = mi * 1.3;
      ruinVegGrp.add(poly);
    } else if (ms.fungi === 'quartz') {
      const qCap = buildQuartzCapMushroomCluster3D(19 + mi * 7, 0.76);
      qCap.position.set(ms.x, ms.y + 0.01, ms.z);
      ruinVegGrp.add(qCap);
    }
  }
  group.add(ruinVegGrp);

  // ECO-E4 OPT-IN CANDIDATE (default OFF so TECHNICAL_BASELINE & Portal v8 remain 100% untouched)
  const _ecoAnimOut = { dx: 0, dy: 0, dz: 0, rotX: 0, rotZ: 0, glow: 1.0, alpha: 1.0 };
  const ecoMoonBlossoms = [];
  const ecoMothClusters = [];
  const ecoSporeClusters = [];
  if (globalThis.__KIZUNA_ECO_E4_CANDIDATE__ === true) {
    const ecoCandGrp = new THREE.Group();
    ecoCandGrp.name = 'CONCEPT_C_ECO_E4_CANDIDATE';

    for (let si = 0; si < ECO_E4_CANDIDATE_SITES.length; si++) {
      const site = ECO_E4_CANDIDATE_SITES[si];
      const seed = 11 + si * 7;
      let node = null;
      if (site.speciesId === 'fungi_seep_polypore') {
        node = buildSeepShelfPolypore3D(seed, site.scale);
      } else if (site.speciesId === 'fungi_quartz_cap') {
        node = buildQuartzCapMushroomCluster3D(seed, site.scale);
        const spores = buildSporeDriftCluster3D(4, seed + 19);
        spores.position.set(site.x, site.y + 0.16, site.z);
        spores.userData.ecoOrigin = { x: site.x, y: site.y + 0.16, z: site.z };
        ecoCandGrp.add(spores);
        ecoSporeClusters.push(spores);
      } else if (site.speciesId === 'flora_moonblossom') {
        node = buildMoonblossomTuft3D(seed, site.scale);
        node.userData.ecoOrigin = { x: site.x, y: site.y, z: site.z };
        ecoMoonBlossoms.push(node);
      }
      if (node) {
        node.name = `ECO_E4_${site.id.toUpperCase()}`;
        node.position.set(site.x, site.y, site.z);
        node.rotation.y = site.rotY;
        ecoCandGrp.add(node);
      }
    }

    // Anchor pale lantern moth clusters strictly at outer flanking braziers (brazierCoords[0], [1])
    // so ZERO moths ever cross or clutter the central Diamond Portal doorway.
    const outerBrazierAnchors = [
      { id: 'WEST', bc: brazierCoords[0], count: 3, seed: 41 },
      { id: 'EAST', bc: brazierCoords[1], count: 3, seed: 59 },
    ];
    for (const anchor of outerBrazierAnchors) {
      const mCluster = buildAmbientMothCluster3D(anchor.count, anchor.seed);
      mCluster.name = `ECO_E4_MOTHS_${anchor.id}`;
      mCluster.position.set(anchor.bc.x, 2.05, anchor.bc.z);
      mCluster.userData.ecoOrigin = { x: anchor.bc.x, y: 2.05, z: anchor.bc.z };
      ecoCandGrp.add(mCluster);
      ecoMothClusters.push(mCluster);
    }

    group.add(ecoCandGrp);
  }

  // Historically grounded broken ruins from the ancient ceiling collapse (toppled column drums, snapped lintels, leaning obelisk!)
  const ruinsGrp = new THREE.Group();
  ruinsGrp.name = 'CONCEPT_C_BROKEN_RUINS';
  // 1. Half-submerged toppled fluted column drums resting strictly in OPEN sunken cistern water (>= 2.0m clear of every walkway curb!)
  const fallenDrums = [
    { x: -3.35, y: -0.10, z: 4.05, r: 0.42, h: 1.42, rx: 1.40, ry: 0.42, rz: 0.26 },
    { x:  3.45, y: -0.10, z: 4.15, r: 0.40, h: 1.38, rx: 1.44, ry: -0.52, rz: -0.22 },
    { x: -7.25, y: -0.08, z: 6.25, r: 0.46, h: 1.56, rx: 1.48, ry: 0.24, rz: 0.16 },
    { x:  7.35, y: -0.08, z: 6.35, r: 0.44, h: 1.50, rx: 1.38, ry: -0.34, rz: -0.18 },
  ];
  for (let di = 0; di < fallenDrums.length; di++) {
    const fd = fallenDrums[di];
    // Damp submerged basalt drums avoid specular white blowout under the foreground causeway lanterns
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(fd.r, fd.r * 1.05, fd.h, 8), basaltWallMat);
    drum.position.set(fd.x, fd.y, fd.z);
    drum.rotation.set(fd.rx, fd.ry, fd.rz);
    drum.castShadow = true;
    drum.receiveShadow = true;
    ruinsGrp.add(drum);
    // Flat desaturated crevice moss film hugging the damp exposed stone flank
    const drumMoss = new THREE.Mesh(new THREE.DodecahedronGeometry(fd.r * 0.36, 1), cavernMossMat);
    drumMoss.position.set(fd.x, fd.y + fd.r * 0.52, fd.z);
    drumMoss.scale.set(0.95, 0.18, 0.76);
    ruinsGrp.add(drumMoss);
  }

  // 2. Cracked, leaning broken stone Archive obelisk resting on a grounded beveled left bastion pier welded to rearApron
  const brokenObeliskGrp = new THREE.Group();
  brokenObeliskGrp.position.set(-6.75, 0.14, -0.35);
  const obBastion = new THREE.Mesh(makeBeveledStoneGeo(2.04, 0.52, 2.38, 0.055, 81, 0.025), darkStoneMat);
  obBastion.position.set(0, -0.26, -0.36);
  obBastion.receiveShadow = true;
  brokenObeliskGrp.add(obBastion);
  const obCoping = new THREE.Mesh(makeBeveledStoneGeo(2.16, 0.09, 2.48, 0.025, 83, 0.014), basaltWallMat);
  obCoping.position.set(0, -0.02, -0.36);
  obCoping.receiveShadow = true;
  brokenObeliskGrp.add(obCoping);
  const obPlinth = new THREE.Mesh(makeBeveledStoneGeo(1.48, 0.44, 1.48, 0.048, 85, 0.02), darkStoneMat);
  obPlinth.position.y = 0.22;
  brokenObeliskGrp.add(obPlinth);
  const obShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.52, 2.35, 4), pierStoneMat);
  obShaft.position.set(0.08, 1.42, 0.04);
  obShaft.rotation.set(0.12, Math.PI * 0.25, -0.22); // fractured & leaning from ancient quake!
  obShaft.castShadow = true;
  obShaft.receiveShadow = true;
  brokenObeliskGrp.add(obShaft);
  const obGoldRing = new THREE.Mesh(makeBeveledStoneGeo(0.84, 0.08, 0.84, 0.018, 87, 0.008), goldInlayMat);
  obGoldRing.position.set(-0.02, 0.96, 0.02);
  obGoldRing.rotation.set(0.12, Math.PI * 0.25, -0.22);
  brokenObeliskGrp.add(obGoldRing);
  const obTipFallen = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.88, 4), basaltWallMat);
  obTipFallen.position.set(0.58, 0.24, 0.34);
  obTipFallen.rotation.set(1.22, 0.4, -0.85);
  brokenObeliskGrp.add(obTipFallen);
  // Flat crevice lichen seams nestled at plinth base (zero chunky floating spheres!)
  for (const [mx, my, mz, ms] of [[-0.58, 0.04, 0.56, 0.22], [-0.42, 0.42, 0.42, 0.18]]) {
    const tuft = new THREE.Mesh(new THREE.DodecahedronGeometry(ms, 1), cavernMossMat);
    tuft.position.set(mx, my, mz);
    tuft.scale.set(0.95, 0.22, 0.82);
    brokenObeliskGrp.add(tuft);
  }
  ruinsGrp.add(brokenObeliskGrp);

  // 3. Fallen carved Gothic lintel slab & broken stone blocks resting on a grounded beveled right bastion pier
  const rightRuinGrp = new THREE.Group();
  rightRuinGrp.position.set(6.85, 0.14, -0.28);
  const rightBastion = new THREE.Mesh(makeBeveledStoneGeo(2.74, 0.52, 2.50, 0.055, 91, 0.025), darkStoneMat);
  rightBastion.position.set(-0.08, -0.26, -0.44);
  rightBastion.receiveShadow = true;
  rightRuinGrp.add(rightBastion);
  const rightCoping = new THREE.Mesh(makeBeveledStoneGeo(2.86, 0.09, 2.60, 0.025, 93, 0.014), basaltWallMat);
  rightCoping.position.set(-0.08, -0.02, -0.44);
  rightCoping.receiveShadow = true;
  rightRuinGrp.add(rightCoping);
  const fallenLintel = new THREE.Mesh(makeBeveledStoneGeo(2.35, 0.56, 0.84, 0.048, 95, 0.024), pierStoneMat);
  fallenLintel.position.set(0, 0.44, 0);
  fallenLintel.rotation.set(0.10, -0.46, 0.26);
  fallenLintel.castShadow = true;
  fallenLintel.receiveShadow = true;
  rightRuinGrp.add(fallenLintel);
  const brokenPedestal = new THREE.Mesh(makeBeveledStoneGeo(1.18, 0.82, 1.12, 0.045, 97, 0.022), darkStoneMat);
  brokenPedestal.position.set(-0.65, 0.41, -0.48);
  brokenPedestal.rotation.y = 0.28;
  rightRuinGrp.add(brokenPedestal);
  for (const [mx, my, mz, ms] of [[-0.86, 0.80, -0.62, 0.20], [-0.46, 0.05, 0.36, 0.20]]) {
    const tuft = new THREE.Mesh(new THREE.DodecahedronGeometry(ms, 1), cavernMossMat);
    tuft.position.set(mx, my, mz);
    tuft.scale.set(0.92, 0.22, 0.82);
    rightRuinGrp.add(tuft);
  }
  ruinsGrp.add(rightRuinGrp);

  // 4. Scattered fallen ceiling rubble stones along outer pier plinths & rear terrace apron (strictly z <= -1.85 so none hover over open water)
  const rubbleSpecs = [
    { x: -5.6, y: 0.22, z: -3.9, s: 0.44 },
    { x: -6.1, y: 0.18, z: -3.4, s: 0.32 },
    { x:  5.8, y: 0.22, z: -3.7, s: 0.42 },
    { x:  6.3, y: 0.18, z: -3.2, s: 0.30 },
    { x: -9.4, y: 0.22, z: -1.95, s: 0.52 },
    { x:  9.5, y: 0.22, z: -1.88, s: 0.50 },
  ];
  for (let rbi = 0; rbi < rubbleSpecs.length; rbi++) {
    const rb = rubbleSpecs[rbi];
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(rb.s, 0), rbi % 2 === 0 ? basaltWallMat : darkStoneMat);
    rock.position.set(rb.x, rb.y, rb.z);
    rock.scale.set(1.35, 0.72, 1.15);
    rock.rotation.set(rbi * 0.4, rbi * 0.9, rbi * 0.3);
    ruinsGrp.add(rock);
  }
  // 5. WC3 World Editor / SC2 Galaxy Editor organic silhouette-breaking pass:
  //    Fractured stone chips, mossy rubble wedges, weathered basalt clusters, and creeping root mounds
  //    deliberately overlapping the razor-straight causeway yellow inlays, pool curb, and lantern plinths!
  const organicEdgeSpecs = [
    // Causeway left/right curb breaks (interrupts straight ruler stripes!)
    { x: -1.32, y: 0.16, z: 7.9,  sx: 0.72, sy: 0.24, sz: 0.58, r: 0.4, moss: true },
    { x:  1.28, y: 0.15, z: 8.7,  sx: 0.64, sy: 0.22, sz: 0.48, r: 1.1, moss: true },
    { x: -1.26, y: 0.15, z: 6.2,  sx: 0.48, sy: 0.18, sz: 0.44, r: 2.0, moss: true },
    { x:  1.34, y: 0.16, z: 6.8,  sx: 0.62, sy: 0.26, sz: 0.54, r: 0.8, moss: false },
    { x: -1.38, y: 0.17, z: 4.1,  sx: 0.56, sy: 0.22, sz: 0.48, r: 1.7, moss: true },
    { x:  1.36, y: 0.16, z: 3.7,  sx: 0.52, sy: 0.20, sz: 0.52, r: 2.5, moss: true },
    // Pool rim breaks & weathered plinth grounding around both foreground lanterns
    { x: -2.06, y: 0.18, z: 5.52, sx: 0.46, sy: 0.24, sz: 0.42, r: 0.6, moss: true },
    { x:  2.08, y: 0.18, z: 5.18, sx: 0.48, sy: 0.22, sz: 0.44, r: 1.9, moss: true },
    { x: -3.28, y: 0.18, z: 1.95, sx: 0.74, sy: 0.28, sz: 0.62, r: 0.9, moss: true },
    { x:  3.34, y: 0.19, z: 1.82, sx: 0.68, sy: 0.26, sz: 0.58, r: 2.3, moss: true },
    { x: -4.15, y: 0.20, z: -0.55,sx: 0.84, sy: 0.34, sz: 0.66, r: 1.4, moss: false },
    { x:  4.22, y: 0.20, z: -0.68,sx: 0.78, sy: 0.32, sz: 0.64, r: 2.7, moss: true },
    // Diagonal side-walkway organic breaks
    { x: -3.85, y: 0.16, z: 4.55, sx: 0.72, sy: 0.26, sz: 0.54, r: 0.5, moss: true },
    { x:  4.05, y: 0.16, z: 4.78, sx: 0.68, sy: 0.24, sz: 0.58, r: 1.6, moss: true },
    // Rear monolith & stair base rubble grounding (splat-grounding principle)
    { x: -2.85, y: 0.32, z: -4.10, sx: 0.92, sy: 0.48, sz: 0.74, r: 0.7, moss: true },
    { x:  2.92, y: 0.34, z: -4.02, sx: 0.88, sy: 0.52, sz: 0.70, r: 2.1, moss: true },
    { x: -4.65, y: 0.38, z: -3.85, sx: 1.15, sy: 0.64, sz: 0.82, r: 1.2, moss: false },
    { x:  4.75, y: 0.36, z: -3.72, sx: 1.08, sy: 0.58, sz: 0.86, r: 2.8, moss: true },
  ];
  for (let oi = 0; oi < organicEdgeSpecs.length; oi++) {
    const oe = organicEdgeSpecs[oi];
    const stoneChunk = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.42, 0),
      oi % 2 === 0 ? darkStoneMat : basaltWallMat
    );
    stoneChunk.position.set(oe.x, oe.y, oe.z);
    stoneChunk.scale.set(oe.sx, oe.sy, oe.sz);
    stoneChunk.rotation.set(oe.r * 0.45, oe.r, oe.r * 0.28);
    stoneChunk.castShadow = true;
    stoneChunk.receiveShadow = true;
    ruinsGrp.add(stoneChunk);
    if (oe.moss && oi % 3 === 0 && Math.abs(oe.x) > 1.45) {
      // Grounded flat lichen seam hugging outer rubble joints — never bright green spikes on center causeway!
      const mossPad = new THREE.Mesh(new THREE.DodecahedronGeometry(0.22, 1), cavernMossMat);
      mossPad.position.set(oe.x + (oi % 4 === 0 ? 0.14 : -0.14), Math.max(0.10, oe.y - oe.sy * 0.18), oe.z + 0.05);
      mossPad.scale.set(oe.sx * 0.85, Math.min(0.055, oe.sy * 0.16), oe.sz * 0.78);
      mossPad.rotation.set(0.03, oe.r * 1.3, 0.02);
      ruinsGrp.add(mossPad);
    }
  }
  group.add(ruinsGrp);

  const _coalWarmCol = new THREE.Color(0xff7b1a);
  const _lanternWarmCol = new THREE.Color(0xffcf6a);
  const _goldWakeCol = new THREE.Color(0x6f5322);
  const _jadeWakeCol = new THREE.Color(0x3b9a8a);
  const _quartzWakeCol = new THREE.Color(0x5be0d2);
  const _pearlWakeCol = new THREE.Color(0x7ef7e6);

  function update(t, animScale = 1, ignition = 1.0) {
    const ig = Math.max(0, Math.min(1, Number.isFinite(ignition) ? ignition : 1.0));
    const emberWake = Math.max(0, Math.min(1, ig / 0.35));
    const fireWake = Math.max(0, Math.min(1, (ig - 0.12) / 0.56));
    const portalWake = Math.max(0, Math.min(1, (ig - 0.32) / 0.68));
    subPortalMat.uniforms.uTime.value = t;
    subPortalMat.uniforms.uIgnition.value = ig;
    portalSpillMat.uniforms.uTime.value = t;
    portalSpillMat.uniforms.uIgnition.value = ig;
    portalBeamMat.uniforms.uTime.value = t;
    portalBeamMat.uniforms.uIgnition.value = ig;
    subWaterMat.uniforms.uTime.value = t;
    subWaterMat.uniforms.uIgnition.value = ig;
    cisternWaterMat.uniforms.uTime.value = t;
    cisternWaterMat.uniforms.uIgnition.value = ig;
    subSmokeMat.uniforms.uTime.value = t;
    subSmokeMat.uniforms.uIgnition.value = ig;
    shaftBeamMat.uniforms.uTime.value = t;
    doorwayWarmGlowMat.uniforms.uTime.value = t;
    archDepthHazeMat.uniforms.uTime.value = t;
    // Coals, lanterns, jade pillars, quartz spires & bronze inlays remain cold/dormant until Start hover/click!
    subBrazierCoalMat.color.setHex(0x1a1f28).lerp(_coalWarmCol, emberWake);
    lanternCoreMat.color.setHex(0x1b212b).lerp(_lanternWarmCol, fireWake);
    goldInlayMat.color.setHex(0x4a3d28).lerp(_goldWakeCol, fireWake);
    goldInlayMat.roughness = 0.84 - 0.16 * fireWake;
    goldInlayMat.envMapIntensity = 0.12 + 0.10 * fireWake;
    celadonJadeMat.color.setHex(0x223638).lerp(_jadeWakeCol, portalWake);
    celadonJadeMat.emissiveIntensity = 0.48 * portalWake;
    celadonJadeMat.roughness = 0.68 - 0.44 * portalWake;
    celadonJadeMat.envMapIntensity = 0.22 + 0.63 * portalWake;
    spiritQuartzMat.color.setHex(0x2a454a).lerp(_quartzWakeCol, portalWake);
    spiritQuartzMat.emissiveIntensity = 0.72 * portalWake;
    spiritQuartzMat.roughness = 0.56 - 0.42 * portalWake;
    spiritQuartzMat.envMapIntensity = 0.24 + 0.71 * portalWake;
    spiritPearlMat.color.setHex(0x2b4549).lerp(_pearlWakeCol, portalWake);
    spiritPearlMat.emissiveIntensity = 1.35 * portalWake;
    spiritPearlMat.roughness = 0.48 - 0.40 * portalWake;
    for (let li = 0; li < pedFlames.length; li++) {
      const pf = pedFlames[li];
      pf.flameMat.uniforms.uTime.value = t + li * 0.55;
      if (pf.flameMat.uniforms?.uOpacity) pf.flameMat.uniforms.uOpacity.value = 0.98 * fireWake;
      pf.flameGroup.visible = fireWake > 0.03;
      const lsc = 0.35 + 0.65 * fireWake;
      pf.flameGroup.scale.set(lsc, 0.18 + 0.82 * fireWake, lsc);
    }
    // Animate Xianxia Bagua array rings, crown Spirit Pearl & levitating Jade Seal Tablets (calm/dormant when unlit)
    baguaOuterRing.rotation.z = t * (0.02 + 0.12 * portalWake) * animScale;
    baguaInnerRing.rotation.z = -t * (0.03 + 0.21 * portalWake) * animScale;
    spiritPearl.rotation.y = t * (0.10 + 0.45 * portalWake) * animScale;
    spiritPearl.position.y = 4.96 + 0.10 * portalWake + Math.sin(t * 1.45) * (0.015 + 0.04 * portalWake) * animScale;
    for (let ti = 0; ti < floatingJadeTablets.length; ti++) {
      const ft = floatingJadeTablets[ti];
      ft.group.position.y = (ft.baseY - 0.14 * (1 - portalWake)) + Math.sin(t * 1.15 + ft.phase) * (0.015 + 0.065 * portalWake) * animScale;
      ft.group.rotation.y = Math.sin(t * 0.48 + ft.phase) * (0.04 + 0.12 * portalWake) * animScale;
    }
    // Unified wake & scale across ALL 4 ritual braziers + gallery sconces (zero mismatched heights!)
    for (let bi = 0; bi < subBraziers.length; bi++) {
      const sb = subBraziers[bi];
      sb.flameMat.uniforms.uTime.value = t + bi * 0.45;
      if (sb.flameMat.uniforms?.uOpacity) sb.flameMat.uniforms.uOpacity.value = 0.98 * fireWake;
      if (sb.flameGroup) {
        sb.flameGroup.visible = fireWake > 0.03;
        sb.flameGroup.scale.set(0.35 + 0.65 * fireWake, 0.18 + 0.82 * fireWake, 0.35 + 0.65 * fireWake);
      }
    }
    const gFlames = galleryTorchLights._flames || [];
    for (let gf = 0; gf < gFlames.length; gf++) {
      const sf = gFlames[gf];
      sf.flameMat.uniforms.uTime.value = t + gf * 0.6;
      if (sf.flameMat.uniforms?.uOpacity) sf.flameMat.uniforms.uOpacity.value = 0.98 * fireWake;
      sf.flameGroup.visible = fireWake > 0.03;
      sf.flameGroup.scale.set(0.35 + 0.65 * fireWake, 0.18 + 0.82 * fireWake, 0.35 + 0.65 * fireWake);
    }
    // Unified organic multi-harmonic breathing links moonlight, portal, braziers, sconces & lanterns into one living atmosphere
    const breath = 1.0 + 0.065 * Math.sin(t * 1.35) + 0.03 * Math.cos(t * 2.9);
    oculusApertureLight.intensity = 9.2 * (0.94 + 0.06 * Math.sin(t * 1.15 + 0.4));
    const flk = (0.90 + 0.08 * Math.sin(t * 6.8) + 0.04 * Math.cos(t * 12.6)) * breath;
    portalThroatLight.intensity = 4.9 * portalWake * breath * (0.95 + 0.05 * Math.sin(t * 2.7));
    portalPoolMistLight.intensity = 4.6 * portalWake * breath * (0.95 + 0.05 * Math.cos(t * 2.3));
    outerFireL.intensity = (isSw ? 10.4 : 9.4) * flk * fireWake;
    outerFireR.intensity = (isSw ? 9.8 : 8.8) * (0.93 + 0.07 * Math.cos(t * 6.4 + 1.2)) * breath * fireWake;
    for (let ci = 0; ci < colSconceLights.length; ci++) {
      colSconceLights[ci].intensity = (isSw ? 7.6 : 6.9) * (0.92 + 0.08 * Math.sin(t * 6.2 + ci * 1.9)) * breath * fireWake;
    }
    for (let cl = 0; cl < causewayLights.length; cl++) {
      causewayLights[cl].intensity = (isSw ? 5.2 : 4.6) * (0.92 + 0.08 * Math.cos(t * 6.6 + cl * 2.1)) * breath * fireWake;
    }
    for (let gi = 0; gi < galleryTorchLights.length; gi++) {
      galleryTorchLights[gi].intensity = (isSw ? 7.2 : 6.6) * (0.92 + 0.08 * Math.sin(t * 6.0 + gi * 2.3)) * breath * fireWake;
    }

    for (let si = 0; si < smokePlanes.length; si++) {
      const sp = smokePlanes[si];
      sp.mesh.position.x = sp.baseX + Math.sin(t * 0.52 + si * 1.1) * 0.28 * animScale;
      sp.mesh.position.y = sp.baseY + Math.cos(t * 0.65 + si * 0.8) * 0.07 * animScale;
    }

    brazierEmberMesh.visible = emberWake > 0.04;
    for (let ei = 0; ei < MAX_BRAZIER_EMBERS; ei++) {
      const bIdx = emberSeeds[ei * 4 + 0] | 0;
      const bc = brazierCoords[bIdx];
      const life = (t * 0.34 * emberSeeds[ei * 4 + 2] + emberSeeds[ei * 4 + 1]) % 1.0;
      const ex = bc.x + emberSeeds[ei * 4 + 3] * (0.4 + life) + Math.sin(t * 2.8 + ei * 1.7) * 0.11;
      const ey = 1.82 + life * (0.75 + 0.90 * fireWake);
      const ez = bc.z + Math.cos(t * 2.4 + ei * 1.3) * 0.11;
      const sc = Math.sin(life * Math.PI) * (0.85 - life * 0.45) * emberWake;
      _dummy.position.set(ex, ey, ez);
      _dummy.rotation.set(t * 1.8 + ei, t * 1.2, 0);
      _dummy.scale.setScalar(Math.max(0.01, sc));
      _dummy.updateMatrix();
      brazierEmberMesh.setMatrixAt(ei, _dummy.matrix);
    }
    brazierEmberMesh.instanceMatrix.needsUpdate = true;

    // Live zero-GC ECO-E4 candidate animation (skipped completely when toggle is OFF)
    for (let mbi = 0; mbi < ecoMoonBlossoms.length; mbi++) {
      const mb = ecoMoonBlossoms[mbi];
      const orig = mb.userData.ecoOrigin;
      sampleEcoAnimation('bioluminescence_breath', t, orig.x, orig.y, orig.z, mb.userData.ecoPhaseSeed || 0, _ecoAnimOut);
      const mats = mb.userData.ecoPulseMats;
      const bases = mb.userData.ecoBaseEmissive;
      for (let pi = 0; pi < mats.length; pi++) {
        mats[pi].emissiveIntensity = bases[pi] * _ecoAnimOut.glow;
      }
    }

    for (let mci = 0; mci < ecoMothClusters.length; mci++) {
      const mc = ecoMothClusters[mci];
      const orig = mc.userData.ecoOrigin;
      const moths = mc.userData.moths;
      let alphaAcc = 0;
      for (let mi = 0; mi < moths.length; mi++) {
        const moth = moths[mi];
        sampleEcoAnimation('insect_flight_orbit', t, orig.x, orig.y, orig.z, moth.userData.ecoPhaseSeed || 0, _ecoAnimOut);
        moth.position.set(_ecoAnimOut.dx * animScale, _ecoAnimOut.dy * animScale, _ecoAnimOut.dz * animScale);
        moth.rotation.y = _ecoAnimOut.dx >= 0 ? 0.35 : -0.35;
        moth.rotation.z = _ecoAnimOut.dx * 0.28;
        if (moth.userData.lWing && moth.userData.rWing) {
          moth.userData.lWing.rotation.z = Math.PI * 0.46 + _ecoAnimOut.rotZ;
          moth.userData.rWing.rotation.z = -Math.PI * 0.46 - _ecoAnimOut.rotZ;
        }
        alphaAcc += _ecoAnimOut.alpha;
      }
      if (mc.userData.wingMat && moths.length > 0) {
        mc.userData.wingMat.opacity = Math.min(0.54, alphaAcc / moths.length);
      }
    }

    for (let sci = 0; sci < ecoSporeClusters.length; sci++) {
      const scGrp = ecoSporeClusters[sci];
      const orig = scGrp.userData.ecoOrigin;
      const spores = scGrp.userData.spores;
      for (let si = 0; si < spores.length; si++) {
        const sp = spores[si];
        sampleEcoAnimation('spore_release_drift', t, orig.x, orig.y, orig.z, sp.userData.ecoPhaseSeed || 0, _ecoAnimOut);
        sp.position.set(_ecoAnimOut.dx * animScale, _ecoAnimOut.dy * animScale, _ecoAnimOut.dz * animScale);
        sp.scale.setScalar(Math.max(0.01, _ecoAnimOut.alpha / 0.62));
      }
    }
  }

  return { group, update, subPortalMat, subWaterMat, subSmokeMat };
}

function createTitleCathedralScene3D(ascii) {
  const shadowSize = ascii.shadowMapSize || 512;
  const isSw = Boolean(ascii.isSoftwareGl);

  const scene = new THREE.Scene();
  // Atmospheric Moonlight Sanctuary: deep indigo sky + readable cool silver-mist depth (warm fire vs cool moon!)
  scene.background = new THREE.Color(0x0b1b36);
  scene.fog = new THREE.FogExp2(0x162d4f, 0.013);
  applyUnifiedStudioEnvironment(ascii.renderer, scene, { intensity: 0.42 });

  const cam = new THREE.PerspectiveCamera(52, 16 / 9, 0.4, 140);
  cam.position.set(-1.10, 4.15, 13.8);
  cam.lookAt(-0.95, 3.65, -4.8);

  // Minimal startup materials needed immediately for Concept C Subterranean Citadel (Title Screen)
  const portalArch = LIGHT_ARCHETYPES.portal_cyan;
  const nanoMasonryTex = getCitadelSurfaceTexture('/src/assets/images/weathered_masonry_tex_1798202763264.jpg', ascii.renderer, 2, 2);
  const mossyRockMat = tagAsciiMaterialFamily(new THREE.MeshStandardMaterial({ map: nanoMasonryTex, color: 0x8ea190, roughness: 0.90, metalness: 0.02 }), 'STONE');
  const graniteRockMat = tagAsciiMaterialFamily(new THREE.MeshStandardMaterial({ map: nanoMasonryTex, color: 0x8d97a3, roughness: 0.86, metalness: 0.04 }), 'STONE');

  const stoneMat = makePbrMaterial('stone_brick', { map: nanoMasonryTex, color: 0x828b94, repeatX: 2, repeatY: 2, normalScale: 1.05, roughness: 0.88, aoIntensity: 0.78, seed: 7, cracks: 0.78, chips: 0.82, variant: 'ashlar_large' });
  const warmCliffMat = makePbrMaterial('cracked_basalt', { map: nanoMasonryTex, color: 0x5c646e, repeatX: 3, repeatY: 2, normalScale: 1.0, roughness: 0.92, aoIntensity: 0.76, seed: 11, cracks: 0.85 });
  const darkStoneMat = makePbrMaterial('cracked_basalt', { map: nanoMasonryTex, color: 0x454d58, repeatX: 6, repeatY: 6, normalScale: 0.88, roughness: 0.90, aoIntensity: 0.74, seed: 13 });
  darkStoneMat.envMapIntensity = 0.28;
  const crackedMarbleMat = makePbrMaterial('carved_marble', { map: nanoMasonryTex, color: 0x767f89, repeatX: 2, repeatY: 2, normalScale: 1.02, roughness: 0.86, metalness: 0.03, seed: 19, cracks: 0.95, materialFamily: 'BONE' });
  const trimMat = makePbrMaterial('weathered_iron', { color: 0xa67c32, roughness: 0.50, metalness: 0.58, normalScale: 0.62, materialFamily: 'GOLD' });
  trimMat.envMapIntensity = 0.55;
  const bronzeHammeredMat = makePbrMaterial('weathered_iron', { color: 0x82572e, roughness: 0.56, metalness: 0.52, normalScale: 0.82, seed: 23, materialFamily: 'METAL' });
  bronzeHammeredMat.envMapIntensity = 0.52;
  const ironMat = makePbrMaterial('weathered_iron', { color: 0x3b424d, roughness: 0.56, metalness: 0.74, normalScale: 0.78, materialFamily: 'METAL' });

  // Lazy-built outdoor surface sanctuary (ONLY materialized when Shots 1–2 'sahra_missing' / 'happi_search' run;
  // avoids generating 25+ procedural outdoor textures & ~900 lines of hidden geometry on Start Screen boot!)
  let _outdoor = null;
  function ensureSurfaceCourtyard() {
    if (_outdoor) return _outdoor;
    const _existingChildren = new Set(scene.children);
    const nanoVerdigrisTex = getCitadelSurfaceTexture('/src/assets/images/verdigris_roof_tex_1798202765301.jpg', ascii.renderer, 3, 2);
    const nanoBarkEarthTex = getCitadelSurfaceTexture('/src/assets/images/bark_earth_tex_1798202764441.jpg', ascii.renderer, 2, 2);
    const soilTex = nanoBarkEarthTex || createOrganicSoilTexture(3, { repeatX: 2, repeatY: 2 });
    const soilMat = tagAsciiMaterialFamily(new THREE.MeshStandardMaterial({ map: soilTex, color: 0xa69482, roughness: 0.96, metalness: 0.0 }), 'STONE');
    const barkCedarMat = tagAsciiMaterialFamily(new THREE.MeshStandardMaterial({ map: nanoBarkEarthTex || createFissuredBarkTexture('cedar', 1), color: 0xb8a391, roughness: 0.94, metalness: 0.0 }), 'WOOD');
    const barkWalnutMat = tagAsciiMaterialFamily(new THREE.MeshStandardMaterial({ map: nanoBarkEarthTex || createFissuredBarkTexture('walnut', 2), color: 0x998677, roughness: 0.94, metalness: 0.0 }), 'WOOD');
    const barkPineMat = tagAsciiMaterialFamily(new THREE.MeshStandardMaterial({ map: nanoBarkEarthTex || createFissuredBarkTexture('pine', 3), color: 0xa89280, roughness: 0.92, metalness: 0.0 }), 'WOOD');
    const marbleMat = makePbrMaterial('carved_marble', { map: nanoMasonryTex, color: 0x959ea8, repeatX: 2, repeatY: 2, normalScale: 0.82, roughness: 0.74, metalness: 0.04, seed: 17, cracks: 0.65 });
    const mossyStoneMat = makePbrMaterial('stone_brick', { map: nanoMasonryTex, color: 0x6f8072, repeatX: 2, repeatY: 2, normalScale: 1.04, roughness: 0.92, aoIntensity: 0.78, seed: 31, cracks: 0.84, chips: 0.86 });
    const sandstoneMat = makePbrMaterial('stone_brick', { map: nanoMasonryTex, color: 0x8d8478, repeatX: 2, repeatY: 2, normalScale: 0.92, roughness: 0.88, seed: 43, cracks: 0.62 });
    const roofCeladonMat = makePbrMaterial('glazed_ceramic', { map: nanoVerdigrisTex, color: 0x566c67, repeatX: 4, repeatY: 2, normalScale: 0.96, roughness: 0.84, metalness: 0.04 });
    roofCeladonMat.envMapIntensity = 0.42;
    const roofCeladonMossMat = makePbrMaterial('glazed_ceramic', { map: nanoVerdigrisTex, color: 0x455a51, repeatX: 4, repeatY: 2, normalScale: 1.02, roughness: 0.88, metalness: 0.03, seed: 15 });
    roofCeladonMossMat.envMapIntensity = 0.38;
    const silverTarnishedMat = makePbrMaterial('weathered_iron', { color: 0x9eaab8, roughness: 0.40, metalness: 0.76, normalScale: 0.52, seed: 37, materialFamily: 'METAL' });
    const verdigrisMat = makePbrMaterial('verdigris_copper', { color: 0x2f695b, repeatX: 2, repeatY: 2, roughness: 0.68, metalness: 0.36, normalScale: 0.78, materialFamily: 'METAL' });
    verdigrisMat.envMapIntensity = 0.45;
    const woodBeamMat = makePbrMaterial('wood', { color: 0x5c3622, repeatX: 2, repeatY: 1, roughness: 0.86, metalness: 0.04, normalScale: 0.92, variant: 'cedar', seed: 5 });
    const woodWalnutMat = makePbrMaterial('wood', { color: 0x362217, repeatX: 2, repeatY: 1, roughness: 0.90, metalness: 0.04, normalScale: 0.96, variant: 'walnut', seed: 17 });
    const woodEbonyMat = makePbrMaterial('wood', { color: 0x241d1b, repeatX: 2, repeatY: 1, roughness: 0.80, metalness: 0.06, normalScale: 0.88, variant: 'ebony', seed: 21 });
    const woodDriftwoodMat = makePbrMaterial('wood', { color: 0x776e63, repeatX: 2, repeatY: 1, roughness: 0.92, metalness: 0.02, normalScale: 0.88, variant: 'driftwood', seed: 29 });
    const carpetMat = makePbrMaterial('woven_tapestry', { color: 0x7a1b2b, repeatX: 1, repeatY: 5, roughness: 0.90, metalness: 0.03 });
    const bannerMat = makePbrMaterial('woven_tapestry', { color: 0x822030, repeatX: 2, repeatY: 3, roughness: 0.86, metalness: 0.05, side: THREE.DoubleSide });
    const indigoSilkMat = makePbrMaterial('woven_tapestry', { color: 0x263963, repeatX: 2, repeatY: 3, roughness: 0.82, metalness: 0.06, side: THREE.DoubleSide, seed: 33 });
    const mossMat = makePbrMaterial('moss', { color: 0x30693d, roughness: 0.92, metalness: 0.02 });
    const cypressDarkMat = makePbrMaterial('moss', { color: 0x1b4532, roughness: 0.92, metalness: 0.02 });
    const pineNeedleMat = makePbrMaterial('moss', { color: 0x22543b, roughness: 0.90, metalness: 0.02 });
    const leafLightMat = makePbrMaterial('moss', { color: 0x458749, roughness: 0.86, metalness: 0.02 });
    const blossomPinkMat = makePbrMaterial('moss', { color: 0xb5758c, roughness: 0.86, metalness: 0.02 });
    const blossomGoldMat = makePbrMaterial('moss', { color: 0xb38934, roughness: 0.84, metalness: 0.02 });
    const blossomIvoryMat = makePbrMaterial('moss', { color: 0xc8c0b4, roughness: 0.86, metalness: 0.02 });
    const wildflowerIndigoMat = makePbrMaterial('moss', { color: 0x5269b5, roughness: 0.82, metalness: 0.02 });
    const wildflowerCoralMat = makePbrMaterial('moss', { color: 0xc96054, roughness: 0.82, metalness: 0.02 });
    const leatherSatchelMat = makePbrMaterial('woven_tapestry', { color: 0x54321f, roughness: 0.88, metalness: 0.04, seed: 9, materialFamily: 'LEATHER' });
    const stainedPaletteHex = [0x3c111b, 0x483111, 0x102e22, 0x122d3d, 0x2a1c3f];
    const stainedGlassMats = stainedPaletteHex.map((hex) => {
      const sm = makePbrMaterial('stained_crystal', { color: hex, roughness: 0.90, metalness: 0.02, normalScale: 0.25, materialFamily: 'CRYSTAL' });
      sm.roughnessMap = null;
      sm.roughness = 0.90;
      sm.metalness = 0.02;
      sm.emissive = new THREE.Color(hex);
      sm.emissiveIntensity = 0.04;
      sm.envMapIntensity = 0.18;
      return sm;
    });
    const emberMat = tagAsciiMaterialFamily(new THREE.MeshBasicMaterial({ color: LIGHT_ARCHETYPES.fire_brazier.corePalette.core }), 'FIRE', { roughnessOverride: 0.25 });

    // Atmospheric Moonlit Sanctuary Sky Dome with luminous silver Moon + corona halo + pinpoint twinkling stars!
    const skyMat = new THREE.ShaderMaterial({
    uniforms: {
      uZenith: { value: new THREE.Color(0x060d1e) },
      uMid: { value: new THREE.Color(0x0e1f3e) },
      uHorizon: { value: new THREE.Color(0x1a3458) },
      uMoonGlow: { value: new THREE.Color(0x94bef0) },
      uMoonDir: { value: new THREE.Vector3(0.42, 0.34, -0.84).normalize() },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uZenith;
      uniform vec3 uMid;
      uniform vec3 uHorizon;
      uniform vec3 uMoonGlow;
      uniform vec3 uMoonDir;
      varying vec3 vWorldPos;
      ${SHARED_FBM_GLSL}
      float starHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float mFbm(vec2 p) { return fFbm(p); }
      void main() {
        vec3 dir = normalize(vWorldPos);
        float h = clamp((dir.y + 0.06) * 1.42, 0.0, 1.0);
        vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.42, h));
        col = mix(col, uZenith, smoothstep(0.36, 0.92, h));
        // Pinpoint round twinkling stars (high-frequency grid + smooth radial falloff, ZERO square blocks!)
        vec2 gridUv = vec2(atan(dir.x, dir.z) * 175.0, dir.y * 235.0);
        vec2 cell = floor(gridUv);
        vec2 local = fract(gridUv) - vec2(0.5);
        float st = starHash(cell);
        if (st > 0.992 && dir.y > 0.12) {
          float rad = length(local);
          float dotMask = smoothstep(0.22, 0.03, rad);
          col += vec3(0.84, 0.92, 1.0) * dotMask * smoothstep(0.992, 0.999, st) * smoothstep(0.12, 0.28, dir.y);
        }
        // Sculpted cratered silver-blue moon disc with lunar maria & limb darkening (never a flat lightbulb!)
        float mDot = max(dot(dir, uMoonDir), 0.0);
        col += uMoonGlow * pow(mDot, 28.0) * 0.12;
        col += vec3(0.76, 0.86, 0.98) * pow(mDot, 76.0) * 0.24;
        float disc = smoothstep(0.9963, 0.9972, mDot);
        if (disc > 0.001) {
          vec3 mRight = normalize(cross(vec3(0.0, 1.0, 0.0), uMoonDir));
          vec3 mUp = normalize(cross(uMoonDir, mRight));
          vec2 mUv = vec2(dot(dir - uMoonDir, mRight), dot(dir - uMoonDir, mUp)) * 12.2;
          float rNorm = clamp(length(mUv), 0.0, 1.0);
          float maria = mFbm(mUv * 2.3 + vec2(3.4, 1.8));
          float craters = mFbm(mUv * 5.8 - vec2(1.2, 4.7));
          float limb = smoothstep(1.04, 0.35, rNorm);
          float albedo = mix(0.60, 0.97, smoothstep(0.32, 0.72, maria) * 0.78 + craters * 0.22);
          float terminator = smoothstep(-0.85, 0.45, mUv.x * 0.55 + mUv.y * 0.35);
          vec3 moonCol = vec3(0.88, 0.92, 0.98) * albedo * mix(0.68, 1.0, limb) * mix(0.76, 1.02, terminator);
          col = mix(col, moonCol, disc);
        }
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }
    `,
    side: THREE.BackSide,
    depthWrite: false,
    toneMapped: false,
  });
  skyMat.userData.asciiExcludeAux = true;
  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(72, 24, 16), skyMat);
  scene.add(skyDome);

  // Wispy silver-indigo nocturnal cirrus clouds drifting past the moon
  const cloudMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(0x9abbe3) },
    },
    vertexShader: PORTAL_VERT,
    fragmentShader: /* glsl */ `
      precision highp float;
      uniform float uTime;
      uniform vec3 uColor;
      varying vec2 vUv;
      ${SHARED_FBM_GLSL}
      void main() {
        float w = fFbm(vec2(vUv.x * 4.5 + uTime * 0.018, vUv.y * 2.8));
        float env = smoothstep(0.0, 0.35, vUv.x) * smoothstep(1.0, 0.65, vUv.x)
                  * smoothstep(0.0, 0.45, vUv.y) * smoothstep(1.0, 0.45, vUv.y);
        float a = env * smoothstep(0.30, 0.80, w) * 0.28;
        gl_FragColor = vec4(uColor, a);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const cloudSpecs = [
    { x: -16, y: 12.6, z: -42, sx: 14.0, sy: 2.8 },
    { x: 14,  y: 13.8, z: -45, sx: 16.0, sy: 3.1 },
    { x: -1,  y: 15.6, z: -48, sx: 12.5, sy: 2.4 },
  ];
  const cloudMeshes = [];
  for (let ci = 0; ci < cloudSpecs.length; ci++) {
    const cs = cloudSpecs[ci];
    const cm = new THREE.Mesh(new THREE.PlaneGeometry(cs.sx, cs.sy), cloudMat);
    cm.position.set(cs.x, cs.y, cs.z);
    scene.add(cm);
    cloudMeshes.push({ mesh: cm, baseX: cs.x, speed: 0.14 + (ci % 3) * 0.05 });
  }

  // Continuous Sunlit Courtyard Base Ground Plane (warm sandstone mortar bed — zero black holes!)
  const floorGeo = new THREE.PlaneGeometry(46, 46, 16, 16);
  const floor = new THREE.Mesh(floorGeo, darkStoneMat);
  floor.rotation.x = -Math.PI * 0.5;
  floor.position.set(0, 0, 1.5);
  floor.receiveShadow = true;
  scene.add(floor);

  // Multi-Variant Dressed & Weathered Courtyard Flagstones (4 distinct stone materials + chipped chamfered geometry!)
  const flagFullGeo = new THREE.BoxGeometry(1.21, 0.06, 0.95);
  const chipShape = new THREE.Shape();
  chipShape.moveTo(-0.60, -0.47);
  chipShape.lineTo(0.42, -0.47);
  chipShape.lineTo(0.60, -0.26);
  chipShape.lineTo(0.60, 0.47);
  chipShape.lineTo(-0.48, 0.47);
  chipShape.lineTo(-0.60, 0.34);
  chipShape.closePath();
  const flagChipGeo = new THREE.ExtrudeGeometry(chipShape, { depth: 0.058, bevelEnabled: false });
  flagChipGeo.rotateX(-Math.PI * 0.5);
  flagChipGeo.translate(0, -0.029, 0);

  const flagMax = 15 * 13;
  const flagBuckets = [
    { mesh: new THREE.InstancedMesh(flagFullGeo, marbleMat, flagMax), n: 0 },
    { mesh: new THREE.InstancedMesh(flagFullGeo, crackedMarbleMat, flagMax), n: 0 },
    { mesh: new THREE.InstancedMesh(flagChipGeo, sandstoneMat, flagMax), n: 0 },
    { mesh: new THREE.InstancedMesh(flagFullGeo, mossyStoneMat, flagMax), n: 0 },
  ];
  flagBuckets.forEach((b) => { b.mesh.receiveShadow = true; scene.add(b.mesh); });

  const seamGrassGeo = new THREE.ConeGeometry(0.045, 0.24, 4);
  const seamGrassMesh = new THREE.InstancedMesh(seamGrassGeo, leafLightMat, 48);
  let sgIdx = 0;

  for (let rz = -3; rz < 10; rz++) {
    for (let cx = -7; cx <= 7; cx++) {
      const h = hash2(cx, rz, 33);
      const h2 = hash2(cx, rz, 71);
      const px = cx * 1.26 + (rz & 1) * 0.30;
      const pz = rz * 1.0;
      const isOuter = Math.abs(px) > 3.2;
      let bucketIdx = 0;
      if (isOuter && h2 > 0.72) bucketIdx = 3;
      else if (h2 > 0.58) bucketIdx = 2;
      else if (h2 > 0.30) bucketIdx = 1;

      _dummy.position.set(px, 0.014 + (h - 0.5) * 0.016 - (bucketIdx === 3 ? 0.008 : 0), pz);
      _dummy.rotation.set((bucketIdx === 1 || bucketIdx === 3) ? (h - 0.5) * 0.024 : 0, (h - 0.5) * 0.018 + (bucketIdx === 2 && h > 0.5 ? Math.PI : 0), (h2 - 0.5) * 0.016);
      _dummy.scale.set(bucketIdx === 2 ? 0.96 : 0.985, 1, bucketIdx === 2 ? 0.95 : 0.985);
      _dummy.updateMatrix();
      const b = flagBuckets[bucketIdx];
      b.mesh.setMatrixAt(b.n++, _dummy.matrix);

      // Tiny moss/grass tufts poking from cracked/mossy seams outside the crimson runner
      if (Math.abs(px) > 1.75 && rz >= 0 && rz <= 8 && (bucketIdx === 2 || bucketIdx === 3) && sgIdx < 48 && h > 0.44) {
        _dummy.position.set(px + (h - 0.5) * 0.65, 0.11, pz + (h2 - 0.5) * 0.55);
        _dummy.rotation.set((h - 0.5) * 0.25, h2 * Math.PI, (h2 - 0.5) * 0.28);
        _dummy.scale.set(0.9 + h * 0.5, 0.75 + h2 * 0.7, 0.9 + h * 0.5);
        _dummy.updateMatrix();
        seamGrassMesh.setMatrixAt(sgIdx++, _dummy.matrix);
      }
    }
  }
  flagBuckets.forEach((b) => { b.mesh.count = b.n; b.mesh.instanceMatrix.needsUpdate = true; });
  seamGrassMesh.count = sgIdx;
  seamGrassMesh.instanceMatrix.needsUpdate = true;
  scene.add(seamGrassMesh);

  // Flush Processional Royal Crimson & Antique Gold Sanctuary Runner leading straight to the steps
  const runnerGroup = new THREE.Group();
  runnerGroup.name = 'CITADEL_PROCESSIONAL_RUNNER';
  const runnerCloth = new THREE.Mesh(new THREE.BoxGeometry(2.36, 0.032, 8.2), carpetMat);
  runnerCloth.position.set(0, 0.056, 3.85);
  runnerCloth.receiveShadow = true;
  runnerGroup.add(runnerCloth);
  for (const sgn of [-1, 1]) {
    const goldEdge = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.036, 8.22), trimMat);
    goldEdge.position.set(sgn * 1.14, 0.058, 3.85);
    goldEdge.receiveShadow = true;
    runnerGroup.add(goldEdge);
    const curbStone = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.055, 8.3), stoneMat);
    curbStone.position.set(sgn * 1.40, 0.048, 3.85);
    curbStone.receiveShadow = true;
    runnerGroup.add(curbStone);
  }
  scene.add(runnerGroup);

  // =========================================================================
  // ANCIENT DILAPIDATED MONSTERIZED SANCTUARY GATEHOUSE
  // Asymmetrical broken battlements, exposed charred rafters, beast claw scars,
  // iron tension chains & cascading overgrown ivy (citadel_ruin_concept_1798202764399.jpg)
  // =========================================================================
  const shrineGrp = new THREE.Group();
  shrineGrp.name = 'SANCTUARY_SHRINE_GATEWAY';
  const charMat = new THREE.MeshStandardMaterial({ color: 0x161920, roughness: 0.96, metalness: 0.04 });

  // Asymmetrical weathered ashlar wing walls: west pier shattered half-way down, east pier mossed & leaning
  for (const sgn of [-1, 1]) {
    const isWest = sgn < 0;
    const wallH = isWest ? 3.55 : 4.20;
    const sideWall = new THREE.Mesh(new THREE.BoxGeometry(2.8, wallH, 1.9), isWest ? crackedMarbleMat : mossyStoneMat);
    sideWall.position.set(sgn * 4.35, wallH * 0.5, -5.85);
    sideWall.castShadow = true;
    sideWall.receiveShadow = true;
    shrineGrp.add(sideWall);

    const wallBase = new THREE.Mesh(new THREE.BoxGeometry(3.15, 0.92, 2.25), warmCliffMat);
    wallBase.position.set(sgn * 4.35, 0.46, -5.85);
    wallBase.receiveShadow = true;
    shrineGrp.add(wallBase);

    // Jagged broken parapet stones instead of smooth flat cornice caps
    for (let bi = 0; bi < 3; bi++) {
      const notchH = isWest ? (bi === 1 ? 0.28 : 0.62) : (bi === 0 ? 0.34 : 0.68);
      const block = new THREE.Mesh(new THREE.BoxGeometry(0.82, notchH, 1.65), bi % 2 === 0 ? stoneMat : mossyStoneMat);
      block.position.set(sgn * (3.35 + bi * 0.92), wallH + notchH * 0.46, -5.85);
      block.rotation.z = (bi - 1) * 0.03 * sgn;
      block.castShadow = true;
      shrineGrp.add(block);
    }

    // Broken or weathered wing eave + exposed rotten rafter beam ends
    if (!isWest) {
      const wingCap = new THREE.Mesh(new THREE.BoxGeometry(3.25, 0.24, 2.45), roofCeladonMossMat);
      wingCap.position.set(sgn * 4.35, wallH + 0.14, -5.85);
      wingCap.rotation.z = -0.04;
      wingCap.castShadow = true;
      shrineGrp.add(wingCap);
    }
    const wingTrim = new THREE.Mesh(new THREE.BoxGeometry(3.40, 0.14, 2.55), woodWalnutMat);
    wingTrim.position.set(sgn * 4.35, wallH - 0.04, -5.85);
    shrineGrp.add(wingTrim);

    // West end pier: shattered halfway down with rubble; East end pier: scarred monolith with tilted broken cap
    const pierH = isWest ? 2.95 : 4.65;
    const endPier = new THREE.Mesh(new THREE.BoxGeometry(1.16, pierH, 2.10), isWest ? crackedMarbleMat : stoneMat);
    endPier.position.set(sgn * 5.95, pierH * 0.5, -5.75);
    endPier.rotation.z = isWest ? 0.035 : -0.015;
    endPier.castShadow = true;
    endPier.receiveShadow = true;
    shrineGrp.add(endPier);

    if (isWest) {
      // Jagged sheared crown & fallen broken stone slab resting on west wing shoulder
      const jag = new THREE.Mesh(new THREE.DodecahedronGeometry(0.48, 0), crackedMarbleMat);
      jag.position.set(-5.78, pierH + 0.05, -5.70);
      jag.scale.set(1.2, 0.72, 1.0);
      shrineGrp.add(jag);
      const fallenSlab = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.42, 0.92), stoneMat);
      fallenSlab.position.set(-5.95, 0.42, -4.15);
      fallenSlab.rotation.set(0.18, 0.44, -0.32);
      fallenSlab.castShadow = true;
      shrineGrp.add(fallenSlab);
    } else {
      const pierCap = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.92, 0.68, 4), roofCeladonMossMat);
      pierCap.position.set(5.95, pierH + 0.34, -5.75);
      pierCap.rotation.set(0.06, Math.PI * 0.25, -0.05);
      pierCap.castShadow = true;
      shrineGrp.add(pierCap);
    }
  }

  // Ancient weathered ashlar gatehouse core wall + recessed mortar/claw-scarred pilasters
  const gateCoreWall = new THREE.Mesh(new THREE.BoxGeometry(6.4, 7.65, 2.2), stoneMat);
  gateCoreWall.position.set(0, 3.825, -6.65);
  gateCoreWall.castShadow = true;
  gateCoreWall.receiveShadow = true;
  shrineGrp.add(gateCoreWall);

  // Triple deep diagonal beast claw-gouges scarred across both gatehouse outer pilasters!
  for (const sgn of [-1, 1]) {
    const pilaster = new THREE.Mesh(new THREE.BoxGeometry(0.95, 6.2, 0.48), mossyStoneMat);
    pilaster.position.set(sgn * 2.86, 3.1, -5.42);
    pilaster.castShadow = true;
    pilaster.receiveShadow = true;
    shrineGrp.add(pilaster);
    for (let ci = 0; ci < 3; ci++) {
      const scar = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.085, 0.14), charMat);
      scar.position.set(sgn * 2.86, 2.35 + ci * 0.26, -5.16);
      scar.rotation.z = sgn * -0.46;
      shrineGrp.add(scar);
    }
  }

  // Weathered dark charred cedar Dougong lintel & bracket beam supporting the breached verdigris roof
  const timberBeam = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.34, 2.75), woodWalnutMat);
  timberBeam.position.set(0, 7.52, -6.52);
  timberBeam.castShadow = true;
  shrineGrp.add(timberBeam);

  for (let di = -3; di <= 3; di++) {
    if (di === -2) continue; // Missing broken bracket!
    const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.34, 0.56), di % 2 === 0 ? woodBeamMat : woodWalnutMat);
    bracket.position.set(di * 1.04, 7.28, -5.36);
    if (di === -1) bracket.rotation.z = 0.09;
    shrineGrp.add(bracket);
  }

  // Breached Pitched Oxidized Verdigris Sanctuary Roof:
  // Right shingle slope mostly intact (moss-stained); Left shoulder partially collapsed revealing exposed charred rafters!
  const rightRoofShape = new THREE.Shape();
  rightRoofShape.moveTo(-0.35, 2.48);
  rightRoofShape.lineTo(0, 2.74);
  rightRoofShape.quadraticCurveTo(2.1, 0.85, 4.85, 0);
  rightRoofShape.lineTo(-0.35, 0);
  rightRoofShape.closePath();
  const rightRoofGeo = new THREE.ExtrudeGeometry(rightRoofShape, { depth: 3.10, bevelEnabled: false });
  rightRoofGeo.translate(0, 0, -1.55);
  const shrineRoofR = new THREE.Mesh(rightRoofGeo, roofCeladonMat);
  shrineRoofR.position.set(0, 7.66, -6.52);
  shrineRoofR.castShadow = true;
  shrineRoofR.receiveShadow = true;
  shrineGrp.add(shrineRoofR);

  // Cohesive weathered left roof slope (solid base eliminates pitch-black triangular sky hole behind rose window)
  const leftRoofShape = new THREE.Shape();
  leftRoofShape.moveTo(-4.85, 0);
  leftRoofShape.quadraticCurveTo(-2.1, 0.85, 0, 2.74);
  leftRoofShape.lineTo(0.35, 2.48);
  leftRoofShape.lineTo(0.35, 0);
  leftRoofShape.closePath();
  const leftRoofGeo = new THREE.ExtrudeGeometry(leftRoofShape, { depth: 3.10, bevelEnabled: false });
  leftRoofGeo.translate(0, 0, -1.55);
  const shrineRoofL = new THREE.Mesh(leftRoofGeo, roofCeladonMossMat);
  shrineRoofL.position.set(0, 7.66, -6.52);
  shrineRoofL.castShadow = true;
  shrineRoofL.receiveShadow = true;
  shrineGrp.add(shrineRoofL);

  // Intact cedar rafter tails tucked cleanly underneath the left weathered roof eave
  for (let ri = 0; ri < 5; ri++) {
    const rz = -7.65 + ri * 0.56;
    const rafter = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.12, 0.14), woodWalnutMat);
    rafter.position.set(-1.82, 8.48, rz);
    rafter.rotation.z = 0.48 + (ri % 2) * 0.02;
    rafter.castShadow = true;
    shrineGrp.add(rafter);
  }
  const eavePurlin = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 2.95), woodEbonyMat);
  eavePurlin.position.set(-2.35, 8.18, -6.55);
  shrineGrp.add(eavePurlin);

  // Weathered timber fascia eaves & mossed broken roof ridge
  const eaveFascia = new THREE.Mesh(new THREE.BoxGeometry(9.8, 0.16, 3.28), woodWalnutMat);
  eaveFascia.position.set(0, 7.66, -6.52);
  shrineGrp.add(eaveFascia);

  // Dense hanging ivy curtains cascading from sanctuary wings, roof eaves & cracked arch masonry
  const vineSpots = [
    [-5.35, 3.72, -4.72, 1.85, 4.1],
    [-4.10, 3.72, -4.78, 1.35, 2.2],
    [5.30, 4.35, -4.66, 1.95, 6.7],
    [3.85, 4.35, -4.74, 1.45, 8.3],
    [-2.35, 7.36, -5.08, 2.15, 3.4],
    [2.42, 7.36, -5.08, 1.85, 5.9],
    [-1.45, 4.95, -4.45, 1.25, 9.2],
  ];
  for (const [vx, vy, vz, vLen, vSeed] of vineSpots) {
    const iv = buildSanctuaryHangingVine(mossMat, leafLightMat, vLen, vSeed);
    iv.position.set(vx, vy, vz);
    shrineGrp.add(iv);
  }

  // Tarnished verdigris ridge beam & chipped bronze finial
  const roofRidge = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.24, 3.25), verdigrisMat);
  roofRidge.position.set(0, 10.42, -6.52);
  shrineGrp.add(roofRidge);
  const roofFinial = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), bronzeHammeredMat);
  roofFinial.position.set(0, 10.72, -5.2);
  shrineGrp.add(roofFinial);

  scene.add(shrineGrp);

  // Component 3: Multi-tiered Weathered Granite Staircase leading up to the portal threshold
  const stairSection = buildModularCitadelStairSection({ marbleMat: crackedMarbleMat, stoneMat: mossyStoneMat, trimMat: bronzeHammeredMat });
  scene.add(stairSection);

  // Continuation runner strip climbing neatly onto top landing right up to the glowing doorway sill
  const upperRunner = new THREE.Mesh(new THREE.BoxGeometry(2.36, 0.032, 2.2), carpetMat);
  upperRunner.position.set(0, 1.10, -3.55);
  upperRunner.receiveShadow = true;
  scene.add(upperRunner);

  // Components 1, 2 & 7: Grounded Weathered Sanctuary Portal Archway cleanly forward of Shrine wall (z = -4.65)
  const portalArchGrp = new THREE.Group();
  portalArchGrp.position.set(0, 1.08, -4.65);

  const archLeft = buildModularCitadelColumn({ radius: 0.42, height: 4.3, flutes: 10, variant: 'weathered', stoneMat: crackedMarbleMat, trimMat: bronzeHammeredMat, ironMat, mossMat });
  archLeft.position.set(-2.45, 0, 0);
  portalArchGrp.add(archLeft);
  const archRight = buildModularCitadelColumn({ radius: 0.42, height: 4.3, flutes: 10, variant: 'repaired', stoneMat: marbleMat, trimMat: bronzeHammeredMat, ironMat, mossMat });
  archRight.position.set(2.45, 0, 0);
  portalArchGrp.add(archRight);

  const modularArch = buildModularCitadelArch({ spanRadius: 2.45, springY: 2.95, archScaleY: 0.96, voussoirCount: 11, stoneMat: crackedMarbleMat, trimMat: bronzeHammeredMat });
  portalArchGrp.add(modularArch);

  const portalArch = LIGHT_ARCHETYPES.portal_cyan;
  const modularPortal = buildModularCitadelPortal({ stoneMat: crackedMarbleMat, trimMat: bronzeHammeredMat, portalArch });
  const portalMat = modularPortal.portalMat;
  portalArchGrp.add(modularPortal.group);

  // Heavy forged-iron tension chains linking sanctuary gatehouse columns to the lower brazier pedestals
  for (const sgn of [-1, 1]) {
    const chainPts = [
      new THREE.Vector3(sgn * 2.45, 2.55, -4.35),
      new THREE.Vector3(sgn * 2.56, 1.48, -2.55),
      new THREE.Vector3(sgn * 2.66, 0.86, -0.75),
      new THREE.Vector3(sgn * 2.75, 0.72, 0.65),
    ];
    const chainGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(chainPts), 14, 0.042, 5, false);
    const ruinSagChainMesh = new THREE.Mesh(chainGeo, ironMat);
    ruinSagChainMesh.castShadow = true;
    scene.add(ruinSagChainMesh);
  }

  scene.add(portalArchGrp);

  // Subdued Smoked Leaded-Iron Stone Medallion holding the Five-Signs Seal
  const roseGrp = new THREE.Group();
  roseGrp.position.set(0, 8.78, -4.92);
  const roseStoneSurround = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.16, 8, 22), warmCliffMat);
  roseGrp.add(roseStoneSurround);
  const roseBronzeBezel = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.055, 6, 20), ironMat);
  roseGrp.add(roseBronzeBezel);
  const roseBacking = new THREE.Mesh(new THREE.CircleGeometry(0.70, 20), new THREE.MeshBasicMaterial({ color: 0x3b352d }));
  roseBacking.position.z = -0.02;
  roseGrp.add(roseBacking);
  const roseCore = new THREE.Mesh(new THREE.CircleGeometry(0.24, 12), stainedGlassMats[1]);
  roseCore.position.z = 0.02;
  roseGrp.add(roseCore);
  const roseLeadMat = new THREE.MeshStandardMaterial({ color: 0x4b4238, roughness: 0.80, metalness: 0.25 });
  for (let pi = 0; pi < 5; pi++) {
    const ang = (pi / 5) * Math.PI * 2 + Math.PI * 0.5;
    const petal = new THREE.Mesh(new THREE.CircleGeometry(0.21, 6), stainedGlassMats[pi % stainedGlassMats.length]);
    petal.position.set(Math.cos(ang) * 0.44, Math.sin(ang) * 0.44, 0.02);
    petal.rotation.z = ang;
    roseGrp.add(petal);
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.72, 0.05), roseLeadMat);
    spoke.position.set(Math.cos(ang + Math.PI / 5) * 0.34, Math.sin(ang + Math.PI / 5) * 0.34, 0.04);
    spoke.rotation.z = ang + Math.PI / 5 + Math.PI * 0.5;
    roseGrp.add(spoke);
  }
  shrineGrp.add(roseGrp);

  // Heraldic Five-Signs Sanctuary Banners mounted cleanly on the flanking limestone shrine walls
  const bannerL = buildTatteredBanner(bannerMat, trimMat);
  bannerL.position.set(-4.35, 3.85, -4.82);
  bannerL.scale.setScalar(0.80);
  scene.add(bannerL);
  const bannerR = buildTatteredBanner(indigoSilkMat, silverTarnishedMat);
  bannerR.position.set(4.35, 3.85, -4.82);
  bannerR.scale.setScalar(0.80);
  scene.add(bannerR);

  // =========================================================================
  // ANCIENT COURTYARD TERRACES, 4-SPECIES FLORA, LORE PROPS, SIDE SPRINGWATER BASIN
  // & LIVING FAUNA (birds, butterflies, drifting petals, diagonal morning sunbeams)
  // =========================================================================
  const westTerrace = buildSanctuaryRuinColonnade({
    stoneMat: warmCliffMat,
    marbleMat,
    crackedMat: crackedMarbleMat,
    mossStoneMat: mossyStoneMat,
    trimMat: bronzeHammeredMat,
    roofMat: roofCeladonMossMat,
    mossMat,
    leafLightMat,
    side: -1,
  });
  westTerrace.position.set(-8.1, 0, -0.35);
  westTerrace.rotation.y = 0.06;
  scene.add(westTerrace);

  const eastTerrace = buildSanctuaryRuinColonnade({
    stoneMat: warmCliffMat,
    marbleMat,
    crackedMat: crackedMarbleMat,
    mossStoneMat: mossyStoneMat,
    trimMat: bronzeHammeredMat,
    roofMat: roofCeladonMat,
    mossMat,
    leafLightMat,
    side: 1,
  });
  eastTerrace.position.set(8.1, 0, -0.35);
  eastTerrace.rotation.y = -0.06;
  scene.add(eastTerrace);

  // Grounded stone planters with mounded dark loamy SOIL beds, river pebbles, ferns, wildflowers & branching leaf-spray trees!
  const planterSpecs = [
    { x: -5.15, z: 2.55, w: 1.96, d: 1.60, ry: 0.05, seed: 1.4, species: 'sakura', stone: marbleMat, bark: barkCedarMat },
    { x: 5.15,  z: 2.55, w: 1.96, d: 1.60, ry: -0.05, seed: 3.7, species: 'ginkgo', stone: sandstoneMat, bark: barkCedarMat },
    { x: -5.05, z: -2.45, w: 1.72, d: 1.48, ry: 0.02, seed: 5.2, species: 'cypress', stone: crackedMarbleMat, bark: barkWalnutMat },
    { x: 5.05,  z: -2.45, w: 1.72, d: 1.48, ry: -0.02, seed: 7.9, species: 'pine', stone: mossyStoneMat, bark: barkPineMat },
  ];
  const flowerMats = [wildflowerIndigoMat, wildflowerCoralMat, blossomGoldMat, blossomIvoryMat, blossomPinkMat];
  for (let pi = 0; pi < planterSpecs.length; pi++) {
    const ps = planterSpecs[pi];
    const bed = buildStonePlanterBed({
      width: ps.w,
      depth: ps.d,
      seed: ps.seed,
      includeDefaultFerns: false,
      materials: { stone: ps.stone, trim: pi % 2 === 0 ? bronzeHammeredMat : silverTarnishedMat, soil: soilMat, foliage: mossMat, blossom: flowerMats[pi % flowerMats.length] },
    });
    bed.position.set(ps.x, 0, ps.z);
    bed.rotation.y = ps.ry;
    scene.add(bed);

    const mound = buildMoundedSoilBed(ps.w - 0.24, ps.d - 0.24, soilMat, graniteRockMat, flowerMats, ps.seed);
    mound.position.set(ps.x, 0.04, ps.z);
    mound.rotation.y = ps.ry;
    scene.add(mound);

    let tree;
    if (ps.species === 'cypress') {
      tree = buildSanctuaryCypressTree(ps.bark, cypressDarkMat, pineNeedleMat, ps.seed);
    } else if (ps.species === 'pine') {
      tree = buildSanctuaryWindsweptPine(ps.bark, pineNeedleMat, leafLightMat, ps.seed);
    } else if (ps.species === 'ginkgo') {
      tree = buildSanctuaryGinkgoTree(ps.bark, blossomGoldMat, leafLightMat, ps.seed);
    } else {
      tree = buildSanctuaryFloweringTree(ps.bark, mossMat, leafLightMat, blossomPinkMat, ps.seed);
    }
    tree.position.set(ps.x, 0.26, ps.z);
    tree.scale.setScalar(ps.species === 'pine' ? 1.24 : (pi < 2 ? 0.98 : 1.10));
    scene.add(tree);
  }

  // Sculpted outer terrace outcrops flanking wings cleanly; low cracked ashlar rubble + ferns at foreground corners (zero dark boulder blobs!)
  for (const [bx, bz, sc, sd] of [[-6.55, 1.35, 0.78, 2.1], [6.45, 1.65, 0.84, 5.4]]) {
    const cluster = buildSculptedBoulderCluster({ rockMat: graniteRockMat, mossRockMat: mossyRockMat, mossMat, seed: sd, scale: sc, count: 4 });
    cluster.position.set(bx, 0.02, bz);
    scene.add(cluster);
    const soilPatch = buildMoundedSoilBed(1.15 * sc, 0.95 * sc, soilMat, graniteRockMat, flowerMats, sd + 1);
    soilPatch.position.set(bx, -0.10, bz + 0.15);
    scene.add(soilPatch);
  }
  for (const [fx, fz, sd] of [[-4.75, 5.20, 8.2], [4.85, 5.25, 11.7]]) {
    const slab = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.14, 0.74), crackedMarbleMat);
    slab.position.set(fx, 0.07, fz);
    slab.rotation.y = (sd % 3) * 0.4;
    slab.receiveShadow = true;
    scene.add(slab);
    const cornerFern = buildFernRosette(0.92, sd);
    cornerFern.position.set(fx + (fx < 0 ? 0.32 : -0.32), 0.05, fz - 0.18);
    scene.add(cornerFern);
  }
  const westReeds = buildGrassAndReedsClump(leafLightMat, 12, 0.65, 3.1);
  westReeds.position.set(-5.95, 0.03, 1.05);
  scene.add(westReeds);
  const eastFerns = buildFernRosette(0.95, 4.8);
  eastFerns.position.set(3.55, 0.04, 4.82);
  scene.add(eastFerns);
  const westEbonyBench = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.10, 0.44), woodEbonyMat);
  westEbonyBench.position.set(-3.35, 0.46, 3.25);
  westEbonyBench.castShadow = true;
  scene.add(westEbonyBench);
  for (const sx of [-0.54, 0.54]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.42, 0.38), graniteRockMat);
    leg.position.set(-3.35 + sx, 0.21, 3.25);
    scene.add(leg);
  }

  // Animated Side Springwater Reflection Basin (strictly EAST alcove at x=5.35, z=0.08 — NEVER in the center path!)
  const springWaterMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uShallow: { value: new THREE.Color(0x52c4cc) },
      uDeep: { value: new THREE.Color(0x1f6e82) },
    },
    vertexShader: PORTAL_VERT,
    fragmentShader: /* glsl */ `
      precision highp float;
      uniform float uTime;
      uniform vec3 uShallow;
      uniform vec3 uDeep;
      varying vec2 vUv;
      void main() {
        vec2 c = vUv - vec2(0.72, 0.50);
        float d = length(c);
        float ripple = 0.5 + 0.5 * sin(d * 24.0 - uTime * 3.4);
        float shimmer = 0.5 + 0.5 * sin(vUv.x * 16.0 + uTime * 1.8) * cos(vUv.y * 14.0 - uTime * 1.3);
        vec3 col = mix(uDeep, uShallow, clamp(0.45 + ripple * 0.30 + shimmer * 0.25, 0.0, 1.0));
        gl_FragColor = vec4(col, 0.94);
      }
    `,
    side: THREE.DoubleSide,
  });
  tagAsciiMaterialFamily(springWaterMat, 'WATER', { roughnessOverride: 0.22 });
  const springBasin = buildSideSpringwaterBasin({
    marbleMat,
    mossStoneMat: mossyStoneMat,
    bronzeMat: bronzeHammeredMat,
    mossMat,
    leafLightMat,
    blossomIvoryMat,
    waterMat: springWaterMat,
  });
  springBasin.position.set(4.65, 0.03, 0.25);
  springBasin.rotation.y = -0.08;
  scene.add(springBasin);

  // West Wayfarer's Stone Shrine Stele (balances the east springwater basin with warm flickering lantern lore!)
  const shrineLanternMat = createProceduralFireMaterial({ seed: 6.2, opacity: 0.94 });
  const wayfarerStele = buildWayfarerShrineStele({
    stoneMat,
    crackedMat: crackedMarbleMat,
    woodWalnutMat,
    verdigrisMat,
    mossMat,
    flameMat: shrineLanternMat,
  });
  wayfarerStele.position.set(-5.35, 0.03, 0.08);
  wayfarerStele.rotation.y = 0.22;
  scene.add(wayfarerStele);

  // Lore Clue: Sahra's dropped crimson ribbon & weathered leather traveler's satchel on the west stair shoulder!
  const satchelGrp = new THREE.Group();
  satchelGrp.name = 'LORE_SAHRA_SATCHEL_AND_RIBBON';
  const satchelBody = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.26, 0.26), leatherSatchelMat);
  satchelBody.position.y = 0.13;
  satchelBody.castShadow = true;
  satchelGrp.add(satchelBody);
  const satchelStrap = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.04, 0.08), bronzeHammeredMat);
  satchelStrap.position.set(0, 0.22, 0.02);
  satchelGrp.add(satchelStrap);
  const ribbonCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.14, 0.20, 0.10),
    new THREE.Vector3(0.32, 0.09, 0.24),
    new THREE.Vector3(0.56, 0.04, 0.18),
    new THREE.Vector3(0.76, 0.03, 0.34),
  ]);
  const sahraRibbon = new THREE.Mesh(new THREE.TubeGeometry(ribbonCurve, 10, 0.034, 4, false), bannerMat);
  satchelGrp.add(sahraRibbon);
  satchelGrp.position.set(-2.05, 0.05, -0.35);
  satchelGrp.rotation.y = 0.42;
  scene.add(satchelGrp);

  // Twin Bronze-Rimmed Ceramic Incense Urns flanking the upper stair sill
  for (const sgn of [-1, 1]) {
    const urnGrp = new THREE.Group();
    const urnBody = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.40, 10), roofCeladonMossMat);
    urnBody.position.y = 0.20;
    urnBody.castShadow = true;
    urnGrp.add(urnBody);
    const urnLip = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.032, 6, 12), bronzeHammeredMat);
    urnLip.rotation.x = Math.PI * 0.5;
    urnLip.position.y = 0.40;
    urnGrp.add(urnLip);
    urnGrp.position.set(sgn * 1.92, 0.04, 1.85);
    scene.add(urnGrp);
  }

  // Fallen mossy broken marble column drums grounding history near the west foreground terrace
  const drumGeo = new THREE.CylinderGeometry(0.30, 0.32, 0.72, 10);
  const fallenDrumA = new THREE.Mesh(drumGeo, crackedMarbleMat);
  fallenDrumA.position.set(-6.85, 0.30, 3.35);
  fallenDrumA.rotation.set(Math.PI * 0.5, 0.38, 0.14);
  fallenDrumA.castShadow = true; fallenDrumA.receiveShadow = true;
  scene.add(fallenDrumA);
  const fallenDrumB = new THREE.Mesh(drumGeo, mossyStoneMat);
  fallenDrumB.position.set(-6.20, 0.28, 3.95);
  fallenDrumB.rotation.set(0.12, 0.85, Math.PI * 0.48);
  fallenDrumB.scale.set(0.92, 0.65, 0.92);
  scene.add(fallenDrumB);

  // Weathered Pale Driftwood Trail Signpost inviting exploration on the east foreground edge
  const signGrp = new THREE.Group();
  const signPost = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.55, 6), woodDriftwoodMat);
  signPost.position.y = 0.77;
  signPost.castShadow = true;
  signGrp.add(signPost);
  const signBoardA = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.22, 0.06), woodDriftwoodMat);
  signBoardA.position.set(-0.24, 1.24, 0.04);
  signBoardA.rotation.z = 0.06;
  signGrp.add(signBoardA);
  const signBoardB = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.19, 0.06), woodBeamMat);
  signBoardB.position.set(0.18, 0.96, -0.02);
  signBoardB.rotation.set(0, 0.36, -0.04);
  signGrp.add(signBoardB);
  signGrp.position.set(3.48, 0.03, 4.18);
  signGrp.rotation.y = -0.34;
  scene.add(signGrp);

  // Twin Grounded Bronze Sanctuary Ritual Braziers (warm waymarkers flanking the marble stairs)
  const bLBuilt = buildProportionedRitualBrazier({ materials: { stone: stoneMat, trim: bronzeHammeredMat, iron: ironMat } });
  const bLFlame = buildFirePlumeCluster(0.64, 1.02, 1.3, 'brazier');
  bLFlame.group.position.set(0, bLBuilt.flameAnchorY, 0);
  bLBuilt.group.add(bLFlame.group);
  bLBuilt.group.position.set(-2.75, 0, 0.85);
  bLBuilt.group.scale.setScalar(0.94);
  scene.add(bLBuilt.group);
  const bL = { group: bLBuilt.group, flameMat: bLFlame.material };

  const bRBuilt = buildProportionedRitualBrazier({ materials: { stone: stoneMat, trim: bronzeHammeredMat, iron: ironMat } });
  const bRFlame = buildFirePlumeCluster(0.64, 1.02, 4.9, 'brazier');
  bRFlame.group.position.set(0, bRBuilt.flameAnchorY, 0);
  bRBuilt.group.add(bRFlame.group);
  bRBuilt.group.position.set(2.75, 0, 0.85);
  bRBuilt.group.scale.setScalar(0.94);
  scene.add(bRBuilt.group);
  const bR = { group: bRBuilt.group, flameMat: bRFlame.material };

  // Low stepped weathered terrace curbs built from varied stones + bronze relief plaques & lush ferns
  for (const sgn of [-1, 1]) {
    const basePlinth = new THREE.Mesh(new THREE.BoxGeometry(3.42, 0.22, 0.80), mossyStoneMat);
    basePlinth.position.set(sgn * 5.2, 0.11, 4.45);
    basePlinth.receiveShadow = true;
    scene.add(basePlinth);
    const wall = new THREE.Mesh(new THREE.BoxGeometry(3.22, 0.56, 0.56), sgn < 0 ? stoneMat : crackedMarbleMat);
    wall.position.set(sgn * 5.2, 0.44, 4.45);
    wall.castShadow = true;
    wall.receiveShadow = true;
    scene.add(wall);
    const plaque = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.26, 0.06), bronzeHammeredMat);
    plaque.position.set(sgn * 5.2, 0.44, 4.74);
    scene.add(plaque);
    const coping = new THREE.Mesh(new THREE.BoxGeometry(3.40, 0.14, 0.72), sgn < 0 ? crackedMarbleMat : marbleMat);
    coping.position.set(sgn * 5.2, 0.79, 4.45);
    scene.add(coping);
    const curbMoss = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 0), mossMat);
    curbMoss.position.set(sgn * 3.85, 0.86, 4.52);
    curbMoss.scale.set(1.5, 0.34, 1.0);
    scene.add(curbMoss);

    const natureTuft = buildModularCitadelNatureElement({ mossMat, leafMat: leafLightMat, rootMat: woodWalnutMat, seed: sgn < 0 ? 1.8 : 4.2 });
    natureTuft.position.set(sgn * 3.85, 0.04, 3.55);
    scene.add(natureTuft);
  }

  // Sculpted Layered Rolling Mountain Ridges (3 atmospheric depth bands + Distant Viaduct & Watchtower!)
  const farRidgeShape = new THREE.Shape();
  farRidgeShape.moveTo(-52, -2);
  farRidgeShape.lineTo(-52, 8.8);
  farRidgeShape.quadraticCurveTo(-36, 15.6, -24, 9.6);
  farRidgeShape.quadraticCurveTo(-15, 13.4, -7, 7.8);
  farRidgeShape.quadraticCurveTo(2, 10.6, 12, 8.2);
  farRidgeShape.quadraticCurveTo(23, 15.2, 34, 9.8);
  farRidgeShape.quadraticCurveTo(43, 12.6, 52, 7.8);
  farRidgeShape.lineTo(52, -2);
  farRidgeShape.closePath();
  const ridgeFarMat = new THREE.MeshStandardMaterial({ color: 0x416696, roughness: 0.98, metalness: 0.0 });
  const farRidgeMesh = new THREE.Mesh(new THREE.ExtrudeGeometry(farRidgeShape, { depth: 4.0, bevelEnabled: false }), ridgeFarMat);
  farRidgeMesh.position.set(0, -1.5, -38);
  scene.add(farRidgeMesh);

  const midRidgeShape = new THREE.Shape();
  midRidgeShape.moveTo(-44, -2);
  midRidgeShape.lineTo(-44, 5.4);
  midRidgeShape.quadraticCurveTo(-28, 10.2, -16, 4.9);
  midRidgeShape.quadraticCurveTo(-6, 6.4, 6, 4.0);
  midRidgeShape.quadraticCurveTo(18, 9.8, 30, 5.3);
  midRidgeShape.quadraticCurveTo(38, 7.5, 44, 4.4);
  midRidgeShape.lineTo(44, -2);
  midRidgeShape.closePath();
  const ridgeMidMat = new THREE.MeshStandardMaterial({ color: 0x2f566c, roughness: 0.96, metalness: 0.0 });
  const midRidgeMesh = new THREE.Mesh(new THREE.ExtrudeGeometry(midRidgeShape, { depth: 3.5, bevelEnabled: false }), ridgeMidMat);
  midRidgeMesh.position.set(0, -1.2, -24);
  scene.add(midRidgeMesh);

  const distantStoneMat = new THREE.MeshStandardMaterial({ color: 0x6b84a3, roughness: 0.94, metalness: 0.0 });
  const distantRoofMat = new THREE.MeshStandardMaterial({ color: 0x356e85, roughness: 0.88, metalness: 0.06 });
  const distantLandmarks = buildDistantViaductAndWatchtower(distantStoneMat, distantRoofMat, ridgeFarMat);
  scene.add(distantLandmarks);

  // Soft cool silver-indigo mist bands cradling the moonlit valley base
  const mistMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(0x6e98c9) },
    },
    vertexShader: PORTAL_VERT,
    fragmentShader: MIST_FRAG,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const mistA = new THREE.Mesh(new THREE.PlaneGeometry(44, 5.4), mistMat);
  mistA.position.set(0, 1.75, -13.5);
  scene.add(mistA);
  const mistB = new THREE.Mesh(new THREE.PlaneGeometry(54, 7.2), mistMat);
  mistB.position.set(0, 3.0, -28.0);
  scene.add(mistB);

  // Soft Diagonal Silver Moonbeams descending from the moon across the courtyard!
  const sunbeamMat = new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(0xa6ceff) } },
    vertexShader: PORTAL_VERT,
    fragmentShader: /* glsl */ `
      precision highp float;
      uniform vec3 uColor;
      varying vec2 vUv;
      void main() {
        float edgeX = smoothstep(0.0, 0.45, vUv.x) * smoothstep(1.0, 0.55, vUv.x);
        float edgeY = smoothstep(0.0, 0.35, vUv.y) * smoothstep(1.0, 0.15, vUv.y);
        float a = edgeX * edgeY * 0.042;
        gl_FragColor = vec4(uColor, a);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const rayPositions = [
    { x: 6.0, y: 7.4, z: -2.4, sx: 2.6, sy: 14.2 },
    { x: 8.4, y: 6.6, z: -0.6, sx: 2.4, sy: 13.0 },
  ];
  for (let ri = 0; ri < rayPositions.length; ri++) {
    const rp = rayPositions[ri];
    const ray = new THREE.Mesh(new THREE.PlaneGeometry(rp.sx, rp.sy), sunbeamMat);
    ray.position.set(rp.x, rp.y, rp.z);
    ray.rotation.z = -0.34;
    scene.add(ray);
  }

  // Animated Fauna 1: 6 Silver-Rimmed Night Swallows gliding across the moonlit mountains
  const birdMat = new THREE.MeshBasicMaterial({ color: 0xb9d6f8, side: THREE.DoubleSide });
  const birdWingGeo = new THREE.BufferGeometry();
  birdWingGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([
    0, 0, 0,  -0.46, 0.12, -0.10,  -0.16, 0.04, 0.12,
  ]), 3));
  const birds = [];
  for (let bi = 0; bi < 6; bi++) {
    const bg = new THREE.Group();
    const lw = new THREE.Mesh(birdWingGeo, birdMat);
    const rw = new THREE.Mesh(birdWingGeo, birdMat);
    rw.scale.x = -1;
    bg.add(lw); bg.add(rw);
    const sc = 1.25 + (bi % 3) * 0.28;
    bg.scale.setScalar(sc);
    scene.add(bg);
    birds.push({ group: bg, lw, rw, baseY: 9.2 + (bi % 3) * 1.35, z: -18 - (bi % 3) * 3.2, speed: 0.14 + (bi % 3) * 0.04, phase: bi * 1.45 });
  }

  // Animated Fauna 2: 14 Luminous Golden-Lime Fireflies & Silver Moon-Moths hovering over flowers & springwater!
  const butterflies = [];
  const bfWingGeo = new THREE.PlaneGeometry(0.11, 0.08);
  const bfGoldMat = new THREE.MeshBasicMaterial({ color: 0xffe67a, side: THREE.DoubleSide });
  const bfAzureMat = new THREE.MeshBasicMaterial({ color: 0xa5f3fc, side: THREE.DoubleSide });
  const bfCenters = [
    { x: 5.2, y: 1.05, z: 0.15 }, { x: 4.8, y: 1.25, z: 2.25 },
    { x: 5.5, y: 0.92, z: 0.55 }, { x: -4.9, y: 1.35, z: 2.35 },
    { x: -5.2, y: 1.08, z: 0.45 }, { x: 4.4, y: 1.48, z: -1.65 },
    { x: -4.4, y: 1.52, z: -1.75 }, { x: 2.6, y: 1.35, z: 3.15 },
    { x: -3.2, y: 1.12, z: 3.85 }, { x: 3.6, y: 1.68, z: 1.85 },
    { x: -6.1, y: 1.22, z: 1.55 }, { x: 6.2, y: 1.34, z: 1.35 },
    { x: -1.8, y: 1.85, z: 0.65 }, { x: 1.8, y: 1.72, z: 0.95 },
  ];
  for (let bfi = 0; bfi < bfCenters.length; bfi++) {
    const bfg = new THREE.Group();
    const bm = bfi % 3 === 0 ? bfAzureMat : bfGoldMat;
    const wL = new THREE.Mesh(bfWingGeo, bm); wL.position.x = -0.055;
    const wR = new THREE.Mesh(bfWingGeo, bm); wR.position.x = 0.055;
    bfg.add(wL); bfg.add(wR);
    scene.add(bfg);
    butterflies.push({ group: bfg, wL, wR, c: bfCenters[bfi], phase: bfi * 1.9 });
  }

  // Drifting Sakura/Ginkgo Petals + Warm Brazier Embers (shared instanced zero-GC loop!)
  const MAX_TITLE_EMBERS = 24;
  const emberGeo = new THREE.OctahedronGeometry(0.048, 0);
  const titleEmberMesh = new THREE.InstancedMesh(emberGeo, emberMat, MAX_TITLE_EMBERS);
  const emberSeeds = new Float32Array(MAX_TITLE_EMBERS * 4);
  for (let ei = 0; ei < MAX_TITLE_EMBERS; ei++) {
    emberSeeds[ei * 4 + 0] = (ei & 1) === 0 ? -2.75 : 2.75;
    emberSeeds[ei * 4 + 1] = hash2(ei, 3, 71);
    emberSeeds[ei * 4 + 2] = 0.65 + hash2(ei, 7, 73) * 0.85;
    emberSeeds[ei * 4 + 3] = (hash2(ei, 11, 79) - 0.5) * 0.85;
  }
  scene.add(titleEmberMesh);

  const MAX_PETALS = 26;
  const petalGeo = new THREE.PlaneGeometry(0.11, 0.065);
  const petalMesh = new THREE.InstancedMesh(petalGeo, blossomPinkMat, MAX_PETALS);
  const petalSeeds = new Float32Array(MAX_PETALS * 4);
  for (let pi = 0; pi < MAX_PETALS; pi++) {
    petalSeeds[pi * 4 + 0] = (hash2(pi, 2, 19) - 0.5) * 14.0;
    petalSeeds[pi * 4 + 1] = hash2(pi, 5, 29);
    petalSeeds[pi * 4 + 2] = 0.55 + hash2(pi, 9, 37) * 0.65;
    petalSeeds[pi * 4 + 3] = (hash2(pi, 13, 41) - 0.5) * 9.0;
  }
  scene.add(petalMesh);

    // Move newly added outdoor surface sanctuary elements into `surfaceCourtyardGroup`
    const surfaceCourtyardGroup = new THREE.Group();
    surfaceCourtyardGroup.name = 'SURFACE_COURTYARD_GROUP';
    const _outdoorChildren = scene.children.slice();
    for (let oi = 0; oi < _outdoorChildren.length; oi++) {
      if (!_existingChildren.has(_outdoorChildren[oi])) {
        surfaceCourtyardGroup.add(_outdoorChildren[oi]);
      }
    }
    surfaceCourtyardGroup.visible = false;
    scene.add(surfaceCourtyardGroup);

    // Reusable Tier-1 Cinematic Storytelling Props (built alongside outdoor courtyard)
    const sahraStoryGroup = new THREE.Group();
    sahraStoryGroup.visible = false;
    const cinSatchelBody = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.30, 0.22), leatherSatchelMat);
    cinSatchelBody.position.set(1.55, 0.72, 3.15);
    cinSatchelBody.rotation.set(0.18, -0.52, 0.14);
    cinSatchelBody.castShadow = true;
    cinSatchelBody.receiveShadow = true;
    sahraStoryGroup.add(cinSatchelBody);
    const cinSatchelFlap = new THREE.Mesh(new THREE.BoxGeometry(0.47, 0.10, 0.24), leatherSatchelMat);
    cinSatchelFlap.position.set(1.55, 0.85, 3.16);
    cinSatchelFlap.rotation.set(0.24, -0.52, 0.14);
    sahraStoryGroup.add(cinSatchelFlap);
    const cinSatchelClasp = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.05), trimMat);
    cinSatchelClasp.position.set(1.48, 0.78, 3.26);
    sahraStoryGroup.add(cinSatchelClasp);
    const cinScrollMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.36, 8), blossomIvoryMat);
    cinScrollMesh.position.set(1.26, 0.63, 3.38);
    cinScrollMesh.rotation.set(Math.PI * 0.5, 0.2, 0.82);
    sahraStoryGroup.add(cinScrollMesh);
    const cinRibbonPost = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.12, 0.32), marbleMat);
    cinRibbonPost.position.set(2.35, 1.06, 3.35);
    cinRibbonPost.castShadow = true;
    cinRibbonPost.receiveShadow = true;
    sahraStoryGroup.add(cinRibbonPost);
    const cinRibbonPostCap = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.12, 0.40), trimMat);
    cinRibbonPostCap.position.set(2.35, 1.65, 3.35);
    sahraStoryGroup.add(cinRibbonPostCap);
    const ribbonSegments = [];
    const cinRibbonSegGeo = new THREE.PlaneGeometry(0.28, 0.085);
    for (let ri = 0; ri < 4; ri++) {
      const seg = new THREE.Mesh(cinRibbonSegGeo, bannerMat);
      seg.position.set(2.50 + ri * 0.24, 1.54 - ri * 0.05, 3.35);
      sahraStoryGroup.add(seg);
      ribbonSegments.push(seg);
    }
    scene.add(sahraStoryGroup);

    const fissureGroup = new THREE.Group();
    fissureGroup.visible = false;
    const fissureCoreMat = tagAsciiMaterialFamily(
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.92, side: THREE.DoubleSide }),
      'ENERGY',
      { roughnessOverride: 0.18 }
    );
    const fissureHaloMat = tagAsciiMaterialFamily(
      new THREE.MeshBasicMaterial({ color: 0x7c3aed, transparent: true, opacity: 0.58, side: THREE.DoubleSide }),
      'ENERGY',
      { roughnessOverride: 0.22 }
    );
    const fissureCore = new THREE.Mesh(new THREE.PlaneGeometry(1.45, 3.6), fissureCoreMat);
    fissureCore.rotation.x = -Math.PI * 0.5;
    fissureCore.position.set(0.0, 0.57, 3.65);
    fissureGroup.add(fissureCore);
    const fissureHalo = new THREE.Mesh(new THREE.PlaneGeometry(2.35, 4.2), fissureHaloMat);
    fissureHalo.rotation.x = -Math.PI * 0.5;
    fissureHalo.position.set(0.0, 0.56, 3.65);
    fissureGroup.add(fissureHalo);
    for (let fi = 0; fi < 6; fi++) {
      const side = (fi & 1) === 0 ? -1 : 1;
      const zOff = (Math.floor(fi / 2) - 1) * 1.12;
      const shard = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.24, 0.88), darkStoneMat);
      shard.position.set(side * (0.96 + (fi % 3) * 0.12), 0.62, 3.65 + zOff);
      shard.rotation.set(0.08 * side, 0.22 * (fi - 2.5), -0.18 * side);
      shard.castShadow = true;
      shard.receiveShadow = true;
      fissureGroup.add(shard);
    }
    scene.add(fissureGroup);

    const fissureLight = new THREE.PointLight(0x38bdf8, 0.0, 14, 1.5);
    fissureLight.position.set(0.0, 1.15, 3.65);
    scene.add(fissureLight);

    _outdoor = {
      surfaceCourtyardGroup,
      skyMat,
      portalMat,
      mistMat,
      cloudMat,
      springWaterMat,
      shrineLanternMat,
      bL,
      bR,
      bannerL,
      bannerR,
      cloudMeshes,
      birds,
      butterflies,
      titleEmberMesh,
      emberSeeds,
      MAX_TITLE_EMBERS,
      petalMesh,
      petalSeeds,
      MAX_PETALS,
      sahraStoryGroup,
      ribbonSegments,
      fissureGroup,
      fissureCoreMat,
      fissureHaloMat,
      fissureLight,
    };
    return _outdoor;
  }

  // Build Concept C Mystical Subterranean Citadel (default active for Title Screen & Shots 3-4)
  const subterraneanCitadel = buildConceptCSubterraneanCitadel({
    stoneMat,
    darkStoneMat,
    crackedMarbleMat,
    warmCliffMat,
    trimMat,
    bronzeHammeredMat,
    ironMat,
    graniteRockMat,
    mossyRockMat,
    nanoMasonryTex,
    portalArch,
    isSw,
  });
  subterraneanCitadel.group.visible = true;
  scene.add(subterraneanCitadel.group);

  // Atmospheric Concept C Subterranean Lighting (cold oculus skylight key + dark slate fill + warm fire contrast!)
  const brazierArch = LIGHT_ARCHETYPES.fire_brazier;
  const hemi = new THREE.HemisphereLight(0x628cd0, 0x2a241f, 0.98);
  scene.add(hemi);

  const sunDirLight = new THREE.DirectionalLight(0xc4ddff, 1.85);
  sunDirLight.position.set(12, 18, 10);
  sunDirLight.castShadow = true;
  sunDirLight.shadow.mapSize.set(shadowSize, shadowSize);
  sunDirLight.shadow.camera.near = 2;
  sunDirLight.shadow.camera.far = 56;
  sunDirLight.shadow.camera.left = -18;
  sunDirLight.shadow.camera.right = 18;
  sunDirLight.shadow.camera.top = 18;
  sunDirLight.shadow.camera.bottom = -10;
  sunDirLight.shadow.bias = -0.001;
  sunDirLight.shadow.normalBias = 0.04;
  scene.add(sunDirLight);

  const rearRim = new THREE.DirectionalLight(0x78beff, 0.36);
  rearRim.position.set(-10, 12, -14);
  scene.add(rearRim);

  const lightL = new THREE.PointLight(brazierArch.bounceLight.hex, 13.8, 15, brazierArch.decay);
  lightL.position.set(-2.75, 2.0, 1.0);
  lightL.castShadow = !isSw;
  if (!isSw) {
    lightL.shadow.mapSize.set(shadowSize, shadowSize);
    lightL.shadow.bias = -0.003;
  }
  scene.add(lightL);

  const lightR = new THREE.PointLight(LIGHT_ARCHETYPES.torch.bounceLight.hex, 13.2, 15, brazierArch.decay);
  lightR.position.set(2.75, 2.0, 1.0);
  scene.add(lightR);

  const portalLight = new THREE.PointLight(portalArch.bounceLight.hex, 2.8, 12, portalArch.decay);
  portalLight.position.set(0, 2.4, -3.9);
  scene.add(portalLight);

  const heroLight = new THREE.PointLight(LIGHT_ARCHETYPES.lantern_warm.bounceLight.hex, 5.6, 10, 1.4);
  heroLight.position.set(0, 2.35, -1.6);
  scene.add(heroLight);
  const heroRimLight = new THREE.PointLight(0x4be6ff, 0.0, 6.8, 1.48);
  heroRimLight.position.set(0, 2.15, 0.85);
  scene.add(heroRimLight);
  const _heroDormantCol = new THREE.Color(0x7aa4d6);
  const _heroWarmCol = new THREE.Color(0xffdca2);

  // Pre-allocated color/vector scratch constants so cinematic lighting shifts have zero GC pressure
  // Defaults match Concept C (Mystical Subterranean Citadel) for the live Title Screen!
  const _titleDefaults = {
    bg: new THREE.Color(0x050b14),
    fogColor: new THREE.Color(0x0c192b),
    fogDensity: 0.022,
    skyZenith: new THREE.Color(0x060d1e),
    skyMid: new THREE.Color(0x0e1f3e),
    skyHorizon: new THREE.Color(0x1a3458),
    skyMoonGlow: new THREE.Color(0x94bef0),
    skyMoonDir: new THREE.Vector3(0.42, 0.34, -0.84).normalize(),
    hemiSky: new THREE.Color(0x5280b0),
    hemiGround: new THREE.Color(0x161a22),
    hemiIntensity: 0.78,
    sunColor: new THREE.Color(0xaad8ff),
    sunIntensity: 2.35,
    sunPos: new THREE.Vector3(1.2, 19, 2.5),
    rimColor: new THREE.Color(0x63c5ff),
    rimIntensity: 0.42,
    camFov: 56,
  };
  const _cinColorA = new THREE.Color();
  const _cinColorB = new THREE.Color();

  function restoreTitleDefaults() {
    if (_outdoor) {
      _outdoor.surfaceCourtyardGroup.visible = false;
      _outdoor.sahraStoryGroup.visible = false;
      _outdoor.fissureGroup.visible = false;
      _outdoor.fissureLight.intensity = 0.0;
      _outdoor.skyMat.uniforms.uZenith.value.copy(_titleDefaults.skyZenith);
      _outdoor.skyMat.uniforms.uMid.value.copy(_titleDefaults.skyMid);
      _outdoor.skyMat.uniforms.uHorizon.value.copy(_titleDefaults.skyHorizon);
      _outdoor.skyMat.uniforms.uMoonGlow.value.copy(_titleDefaults.skyMoonGlow);
      _outdoor.skyMat.uniforms.uMoonDir.value.copy(_titleDefaults.skyMoonDir);
    }
    subterraneanCitadel.group.visible = true;
    scene.background.copy(_titleDefaults.bg);
    scene.fog.color.copy(_titleDefaults.fogColor);
    scene.fog.density = _titleDefaults.fogDensity;
    hemi.color.copy(_titleDefaults.hemiSky);
    hemi.groundColor.copy(_titleDefaults.hemiGround);
    hemi.intensity = _titleDefaults.hemiIntensity;
    sunDirLight.color.copy(_titleDefaults.sunColor);
    sunDirLight.intensity = _titleDefaults.sunIntensity;
    sunDirLight.position.copy(_titleDefaults.sunPos);
    rearRim.color.copy(_titleDefaults.rimColor);
    rearRim.intensity = _titleDefaults.rimIntensity;
    if (cam.fov !== _titleDefaults.camFov) {
      cam.fov = _titleDefaults.camFov;
      cam.updateProjectionMatrix();
    }
  }

  function applyCinematicShot(shotFocus, progress, tick, animScale, opts = {}) {
    const p = Math.max(0, Math.min(1, Number(progress) || 0));
    const t = (tick * animScale) / 60;
    const needsOutdoor = shotFocus === 'sahra_missing' || shotFocus === 'happi_search';
    const out = needsOutdoor ? ensureSurfaceCourtyard() : _outdoor;
    restoreTitleDefaults();
    if (needsOutdoor && out) {
      out.surfaceCourtyardGroup.visible = true;
      subterraneanCitadel.group.visible = false;
    }
    update(tick, animScale, opts.heroState || null, 'cinematic', true);

    if (shotFocus === 'sahra_missing' && out) {
      out.surfaceCourtyardGroup.visible = true;
      subterraneanCitadel.group.visible = false;
      out.sahraStoryGroup.visible = true;
      scene.background.setHex(0x281e27);
      scene.fog.color.setHex(0x473337);
      scene.fog.density = 0.011;
      out.skyMat.uniforms.uZenith.value.setHex(0x182747);
      out.skyMat.uniforms.uMid.value.setHex(0x69424f);
      out.skyMat.uniforms.uHorizon.value.setHex(0xde9159);
      out.skyMat.uniforms.uMoonGlow.value.setHex(0xffe7ad);
      out.skyMat.uniforms.uMoonDir.value.set(-0.54, 0.26, -0.80).normalize();
      hemi.color.setHex(0xffcb8c);
      hemi.groundColor.setHex(0x4a3529);
      hemi.intensity = 1.24;
      sunDirLight.color.setHex(0xffdca3);
      sunDirLight.intensity = 2.65;
      sunDirLight.position.set(-14, 11.5, 9);
      rearRim.color.setHex(0xffab6e);
      rearRim.intensity = 0.56;
      lightL.intensity *= 0.65;
      lightR.intensity *= 0.65;
      for (let ri = 0; ri < out.ribbonSegments.length; ri++) {
        const seg = out.ribbonSegments[ri];
        const wave = Math.sin(t * 3.1 + ri * 0.95) * (0.04 + ri * 0.032);
        seg.position.y = 1.54 - ri * 0.045 + wave;
        seg.position.z = 3.35 + Math.cos(t * 2.4 + ri * 0.8) * (0.02 + ri * 0.025);
        seg.rotation.z = Math.sin(t * 3.1 + ri * 0.95) * 0.22;
      }
      cam.fov = 48;
      cam.updateProjectionMatrix();
      cam.position.set(-3.6 + p * 5.1, 2.38 - p * 0.34, 9.1 - p * 2.55);
      cam.lookAt(0.35 + p * 1.48, 1.48 - p * 0.24, 2.65 - p * 0.55);
    } else if (shotFocus === 'happi_search' && out) {
      out.surfaceCourtyardGroup.visible = true;
      subterraneanCitadel.group.visible = false;
      out.fissureGroup.visible = true;
      _cinColorA.setHex(0x1f192f);
      _cinColorB.setHex(0x091326);
      scene.background.copy(_cinColorA).lerp(_cinColorB, p);
      _cinColorA.setHex(0x33253b);
      _cinColorB.setHex(0x112540);
      scene.fog.color.copy(_cinColorA).lerp(_cinColorB, p);
      scene.fog.density = 0.015 + p * 0.004;
      out.skyMat.uniforms.uZenith.value.setHex(0x0a1024).lerp(_cinColorB.setHex(0x050b1a), p);
      out.skyMat.uniforms.uMid.value.setHex(0x3a243d).lerp(_cinColorB.setHex(0x0e203d), p);
      out.skyMat.uniforms.uHorizon.value.setHex(0x8c4d45).lerp(_cinColorB.setHex(0x173557), p);
      out.skyMat.uniforms.uMoonGlow.value.setHex(0xd4a47c).lerp(_cinColorB.setHex(0x8cc2f5), p);
      hemi.color.setHex(0x8e729c).lerp(_cinColorB.setHex(0x4b77b8), p);
      hemi.groundColor.setHex(0x282128);
      hemi.intensity = 1.02 - p * 0.14;
      sunDirLight.color.setHex(0xe39c76).lerp(_cinColorB.setHex(0x8cb8eb), p);
      sunDirLight.intensity = 1.68 - p * 0.22;
      sunDirLight.position.set(10 - p * 4, 12, 9);
      rearRim.color.setHex(0x52c8ff);
      rearRim.intensity = 0.44 + p * 0.34;
      const pulse = 0.85 + 0.15 * Math.sin(t * 6.4);
      out.fissureLight.intensity = (4.8 + p * 11.2) * pulse;
      out.fissureCoreMat.opacity = 0.68 + p * 0.30;
      out.fissureHaloMat.opacity = 0.36 + p * 0.32;
      cam.fov = 50;
      cam.updateProjectionMatrix();
      cam.position.set(-4.1 + p * 4.1, 2.52 - p * 0.52, 11.2 - p * 3.7);
      cam.lookAt(0.0, 1.08 + p * 0.18, 3.2 - p * 1.65);
    } else if (shotFocus === 'chasm_fall') {
      if (out) {
        out.surfaceCourtyardGroup.visible = false;
        out.fissureGroup.visible = false;
      }
      subterraneanCitadel.group.visible = true;
      scene.background.setHex(0x040912);
      scene.fog.color.setHex(0x0b1a2e);
      scene.fog.density = 0.024;
      hemi.color.setHex(0x5484bd);
      hemi.groundColor.setHex(0x181c24);
      hemi.intensity = 0.78;
      sunDirLight.color.setHex(0xa8dcff);
      sunDirLight.intensity = 2.45;
      sunDirLight.position.set(0.6, 22, 1.8);
      rearRim.color.setHex(0x5ad8ff);
      rearRim.intensity = 0.55 + p * 0.35;
      lightL.intensity = 10.5 + p * 6.0;
      lightR.intensity = 10.5 + p * 6.0;
      lightL.position.set(-2.15, 1.95, -3.75);
      lightR.position.set(2.15, 1.95, -3.75);
      portalLight.intensity = 5.2 + p * 3.2;
      const swayX = Math.sin(t * 2.4) * (opts.reducedMotion ? 0.03 : 0.16);
      cam.fov = 62;
      cam.updateProjectionMatrix();
      cam.position.set(swayX, 11.4 - p * 7.6, 0.25 + p * 7.2);
      cam.lookAt(0.0, 1.8 + p * 1.55, -2.55 - p * 1.45);
    } else {
      if (out) out.surfaceCourtyardGroup.visible = false;
      subterraneanCitadel.group.visible = true;
      const handoff = p >= 0.78 ? Math.min(1, (p - 0.78) / 0.22) : 0;
      const handoffSmooth = handoff * handoff * (3 - 2 * handoff);
      cam.fov = 56;
      cam.updateProjectionMatrix();
      const settleY = 3.95 - p * 0.72;
      const settleZ = 12.1 - p * 1.25;
      cam.position.set(0.0, settleY + (3.22 - settleY) * handoffSmooth, settleZ + (10.75 - settleZ) * handoffSmooth);
      cam.lookAt(0.0, 3.85 - p * 0.22, -4.15);
      lightL.position.set(-2.15, 1.95, -3.75);
      lightR.position.set(2.15, 1.95, -3.75);
      lightL.intensity = 10.5 * (1.05 + p * 0.12);
      lightR.intensity = 10.5 * (1.05 + p * 0.12);
      portalLight.intensity = 6.2 + p * 1.8;
    }
    cam.updateMatrixWorld();
  }

  function update(tick, animScale, heroState, variant, hideUi = false, ignition = 1.0) {
    const t = (tick * animScale) / 60;
    const isTitle = variant === 'title';
    const ig = isTitle ? Math.max(0, Math.min(1, Number.isFinite(ignition) ? ignition : 0.0)) : 1.0;
    const fireWake = isTitle ? Math.max(0, Math.min(1, (ig - 0.12) / 0.56)) : 1.0;
    const portalWake = isTitle ? Math.max(0, Math.min(1, (ig - 0.32) / 0.68)) : 1.0;

    // Frame Concept C Subterranean Cathedral so oculus skylight, gold astrolabe rings, colonnade, twin stairs, Xianxia Spirit Gate & Happi all breathe cleanly!
    const camOffsetX = (isTitle && !hideUi) ? -1.75 : 0.0;
    cam.position.x = camOffsetX;
    cam.position.y = 2.65;
    cam.position.z = (isTitle && !hideUi) ? 12.65 : 12.15;
    cam.lookAt(camOffsetX * 0.55, 4.05, -4.15);

    subterraneanCitadel.update(t, animScale, ig);

    // Luminous cool moonlight keeps sunken vault ribs & masonry sculpted when dormant;
    // warm amber firelight & liquid-jade portal wake smoothly on START GAME hover (2.5s).
    if (isTitle && subterraneanCitadel.group.visible) {
      hemi.color.setHex(ig > 0.02 ? 0x769cd1 : 0x6b90c4);
      hemi.groundColor.setHex(ig > 0.02 ? 0x423630 : 0x323b52);
      hemi.intensity = 0.84 + 0.16 * ig;
      sunDirLight.intensity = 1.72 + 0.58 * ig;
    }

    // 9.5 Hz brazier flicker positioned at the Concept C inner portal braziers when subterranean!
    const flkL = 0.90 + brazierArch.flickerAmp * Math.sin(t * brazierArch.flickerHz * 0.85 + 1.1) + 0.05 * Math.sin(t * 17.3);
    const flkR = 0.90 + brazierArch.flickerAmp * Math.sin(t * brazierArch.flickerHz * 0.81 + 3.4) + 0.05 * Math.cos(t * 16.1);
    if (subterraneanCitadel.group.visible) {
      lightL.intensity = 10.8 * flkL * fireWake;
      lightL.position.set(-2.15 + Math.sin(t * 6.5) * brazierArch.jitter, 1.95 + Math.sin(t * 10.2) * 0.04, -3.75 + Math.cos(t * 5.9) * 0.04);
      lightR.intensity = 10.4 * flkR * fireWake;
      lightR.position.set(2.15 + Math.cos(t * 6.2) * brazierArch.jitter, 1.95 + Math.cos(t * 9.8) * 0.04, -3.75 + Math.sin(t * 5.7) * 0.04);
      portalLight.intensity = 3.2 * (0.92 + 0.08 * Math.sin(t * portalArch.flickerHz * 1.4)) * portalWake;
      portalLight.position.set(0, 2.35, -3.95);
    } else {
      lightL.intensity = 13.4 * flkL;
      lightL.position.set(-2.75 + Math.sin(t * 6.5) * brazierArch.jitter, 1.85 + Math.sin(t * 10.2) * 0.04, 0.95 + Math.cos(t * 5.9) * 0.04);
      lightR.intensity = 12.8 * flkR;
      lightR.position.set(2.75 + Math.cos(t * 6.2) * brazierArch.jitter, 1.85 + Math.cos(t * 9.8) * 0.04, 0.95 + Math.sin(t * 5.7) * 0.04);
      portalLight.intensity = 2.6 * (0.94 + 0.06 * Math.sin(t * portalArch.flickerHz * 1.5));
      portalLight.position.set(0, 2.4, -3.9);
    }

    const eq = heroState?.equipped || heroState?.equipment || null;
    const elem = String(heroState?.element || eq?.rightHand?.element || eq?.leftHand?.element || 'lantern_warm').toLowerCase();
    const hArch = getLightArchetype(elem);
    const titleBreath = 1.0 + 0.065 * Math.sin(t * 1.35) + 0.03 * Math.cos(t * 2.9);
    if (subterraneanCitadel.group.visible) {
      heroLight.color.copy(_heroDormantCol).lerp(_heroWarmCol, fireWake);
      heroLight.position.set(0, 2.10, 4.15);
      heroLight.intensity = (4.0 + 2.0 * fireWake) * titleBreath;
      heroRimLight.intensity = 3.4 * portalWake * titleBreath;
    } else {
      heroLight.color.setHex(hArch.bounceLight.hex);
      heroLight.position.set(0, 2.25, -1.6);
      heroLight.intensity = heroState ? 5.6 : 4.8;
      heroRimLight.intensity = 0.0;
    }

    // Only step hidden outdoor courtyard wildlife/clouds/petals when outdoor courtyard is actually active!
    if (_outdoor && _outdoor.surfaceCourtyardGroup.visible) {
      const out = _outdoor;
      out.portalMat.uniforms.uTime.value = t;
      out.mistMat.uniforms.uTime.value = t;
      out.cloudMat.uniforms.uTime.value = t;
      out.springWaterMat.uniforms.uTime.value = t;
      out.shrineLanternMat.uniforms.uTime.value = t;
      out.bL.flameMat.uniforms.uTime.value = t;
      out.bR.flameMat.uniforms.uTime.value = t;

      for (let ci = 0; ci < out.cloudMeshes.length; ci++) {
        const c = out.cloudMeshes[ci];
        c.mesh.position.x = c.baseX + Math.sin(t * c.speed * 0.25 + ci) * 2.2;
      }
      for (let bi = 0; bi < out.birds.length; bi++) {
        const bd = out.birds[bi];
        const bx = -18.5 + (((t * bd.speed * 5.2 + bd.phase * 3.8) % 21.0) + 21.0) % 21.0;
        const by = Math.min(8.6, bd.baseY - 1.9) + Math.sin(t * 0.9 + bd.phase) * 0.55;
        bd.group.position.set(bx, by, bd.z);
        const flap = Math.sin(t * 6.8 + bd.phase * 3.0) * 0.55;
        bd.lw.rotation.z = flap;
        bd.rw.rotation.z = -flap;
      }
      for (let bfi = 0; bfi < out.butterflies.length; bfi++) {
        const bf = out.butterflies[bfi];
        bf.group.position.set(
          bf.c.x + Math.sin(t * 1.15 + bf.phase) * 0.58,
          bf.c.y + Math.sin(t * 2.4 + bf.phase * 1.7) * 0.24,
          bf.c.z + Math.cos(t * 0.95 + bf.phase * 1.3) * 0.42
        );
        bf.group.rotation.y = Math.cos(t * 1.15 + bf.phase) * 0.9;
        const wf = 0.25 + Math.abs(Math.sin(t * 14.0 + bf.phase)) * 0.95;
        bf.wL.rotation.y = wf;
        bf.wR.rotation.y = -wf;
      }
      out.bannerL.rotation.x = Math.sin(t * 1.4) * 0.06 * animScale;
      out.bannerR.rotation.x = Math.cos(t * 1.3 + 0.8) * 0.06 * animScale;

      for (let ei = 0; ei < out.MAX_TITLE_EMBERS; ei++) {
        const bx = out.emberSeeds[ei * 4 + 0];
        const phase = (t * 0.30 * out.emberSeeds[ei * 4 + 2] + out.emberSeeds[ei * 4 + 1]) % 1.0;
        const swayX = Math.sin(t * 1.9 + ei * 1.3) * 0.24 + out.emberSeeds[ei * 4 + 3] * phase;
        const swayZ = 0.85 + Math.cos(t * 1.6 + ei * 0.9) * 0.20;
        const sc = (1.0 - phase * 0.72) * (0.55 + 0.35 * Math.sin(t * 8.0 + ei));
        _dummy.position.set(bx + swayX, 1.32 + phase * 2.6, swayZ);
        _dummy.rotation.set(t * 1.8 + ei, t * 1.4, 0);
        _dummy.scale.setScalar(Math.max(0.15, sc));
        _dummy.updateMatrix();
        out.titleEmberMesh.setMatrixAt(ei, _dummy.matrix);
      }
      out.titleEmberMesh.instanceMatrix.needsUpdate = true;

      for (let pi = 0; pi < out.MAX_PETALS; pi++) {
        const pPhase = (t * 0.14 * out.petalSeeds[pi * 4 + 2] + out.petalSeeds[pi * 4 + 1]) % 1.0;
        const px = out.petalSeeds[pi * 4 + 0] - pPhase * 5.2 + Math.sin(t * 1.3 + pi) * 0.45;
        const py = 5.6 - pPhase * 5.2;
        const pz = out.petalSeeds[pi * 4 + 3] + Math.cos(t * 1.1 + pi * 1.3) * 0.55;
        _dummy.position.set(px, py, pz);
        _dummy.rotation.set(t * 1.6 + pi, t * 2.1 + pi * 0.7, t * 0.9);
        _dummy.scale.setScalar(Math.sin(pPhase * Math.PI) * 0.95 + 0.15);
        _dummy.updateMatrix();
        out.petalMesh.setMatrixAt(pi, _dummy.matrix);
      }
      out.petalMesh.instanceMatrix.needsUpdate = true;
    }
  }

  return {
    scene,
    cam,
    update,
    applyCinematicShot,
    restoreTitleDefaults,
    dispose() {
      scene.traverse((obj) => {
        if (obj.geometry?.dispose) obj.geometry.dispose();
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m?.dispose?.());
        else if (obj.material?.dispose) obj.material.dispose();
      });
    },
  };
}

/**
 * Renders the Real 3D Three.js Ancient Sunlit Sanctuary Title Screen through the
 * GPU GLSL ASCII Post-Process Shader (or raw LIT_3D_PBR / NORMALS_AND_DEPTH when debugging).
 */
export function renderTitleCathedral3D(ctx, W, H, opts = {}) {
  if (!ctx || !isWebGlSupported()) return false;
  const ascii = ensureTitleAscii(W, H);
  if (!ascii) return false;
  if (!_titleSceneBundle) {
    _titleSceneBundle = createTitleCathedralScene3D(ascii);
  }
  const variant = opts.variant || 'title';
  const tick = Number(opts.tick) || 0;
  const animScale = opts.reducedMotion ? 0 : (Number.isFinite(opts.envAnimIntensity) ? opts.envAnimIntensity : 1);

  const hideUi = Boolean(opts.hideUi);
  const abOv = (typeof globalThis !== 'undefined' && globalThis.__KIZUNA_AB_CELL_OVERRIDE__) || null;
  const sHealth = ascii.getShaderHealth?.();
  // Title Start-Button Hover/Click Ritual Ignition (0 = unlit sunken ruins, 1 = blazing braziers & awakened portal over 3.5s wall-clock time)
  const gThis = typeof globalThis !== 'undefined' ? globalThis : null;
  if (gThis && typeof gThis.__KIZUNA_TITLE_IGNITION__ !== 'number') {
    gThis.__KIZUNA_TITLE_IGNITION__ = 0.0;
    gThis.__KIZUNA_TITLE_IGNITION_TARGET__ = 0.0;
    gThis.__KIZUNA_TITLE_IGNITION_START_VAL__ = 0.0;
    gThis.__KIZUNA_TITLE_IGNITION_START_MS__ = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    gThis.__KIZUNA_TITLE_IGNITION_DUR_MS__ = 3500;
    gThis.__KIZUNA_TITLE_IGNITION_LAST_MS__ = gThis.__KIZUNA_TITLE_IGNITION_START_MS__;
    gThis.__KIZUNA_SET_TITLE_IGNITION_TARGET__ = (val) => {
      const next = Math.max(0, Math.min(1, Number(val) || 0));
      const now = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
      const prevTgt = Number.isFinite(gThis.__KIZUNA_TITLE_IGNITION_TARGET__) ? gThis.__KIZUNA_TITLE_IGNITION_TARGET__ : 0.0;
      if (Math.abs(next - prevTgt) < 0.001) return;
      const curVal = Number.isFinite(gThis.__KIZUNA_TITLE_IGNITION__) ? gThis.__KIZUNA_TITLE_IGNITION__ : 0.0;
      const dist = Math.abs(next - curVal);
      const baseDur = next > curVal ? 3500 : 1800; // 3.5s full ritual wake, 1.8s gentle ember dim
      gThis.__KIZUNA_TITLE_IGNITION_START_VAL__ = curVal;
      gThis.__KIZUNA_TITLE_IGNITION_TARGET__ = next;
      gThis.__KIZUNA_TITLE_IGNITION_START_MS__ = now;
      gThis.__KIZUNA_TITLE_IGNITION_DUR_MS__ = Math.max(120, Math.round(baseDur * dist));
      gThis.__KIZUNA_TITLE_IGNITION_LAST_MS__ = now;
    };
  }
  const nowMs = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
  let curIg = 1.0;
  if (variant === 'title' && gThis) {
    const tgt = Number.isFinite(gThis.__KIZUNA_TITLE_IGNITION_TARGET__) ? gThis.__KIZUNA_TITLE_IGNITION_TARGET__ : 0.0;
    const startVal = Number.isFinite(gThis.__KIZUNA_TITLE_IGNITION_START_VAL__) ? gThis.__KIZUNA_TITLE_IGNITION_START_VAL__ : tgt;
    const startMs = Number.isFinite(gThis.__KIZUNA_TITLE_IGNITION_START_MS__) ? gThis.__KIZUNA_TITLE_IGNITION_START_MS__ : nowMs;
    const durMs = Math.max(1, Number(gThis.__KIZUNA_TITLE_IGNITION_DUR_MS__) || 3500);
    const tNorm = Math.max(0, Math.min(1, (nowMs - startMs) / durMs));
    // Smooth eased wake so embers catch immediately, braziers flare mid-ritual, and Jade Gate crowns cleanly at t=1.
    const eased = tNorm < 0.5 ? (2 * tNorm * tNorm) : (1 - Math.pow(-2 * tNorm + 2, 2) * 0.5);
    curIg = startVal + (tgt - startVal) * (Math.abs(tgt - startVal) < 0.001 ? 1 : eased);
    if (tNorm >= 1) curIg = tgt;
    if (Number.isFinite(opts.ignitionOverride)) curIg = Math.max(0, Math.min(1, opts.ignitionOverride));
    gThis.__KIZUNA_TITLE_IGNITION__ = curIg;
    gThis.__KIZUNA_TITLE_IGNITION_LAST_MS__ = nowMs;
  }

  const igBucket = Math.round(curIg * 25);
  const cacheKey = `${W}x${H}|${variant}|${hideUi ? 1 : 0}|${igBucket}|${opts.passMode ?? ''}|${animScale > 0 ? 1 : 0}|${sHealth?.errorCount || 0}|${sHealth?.ok ? 1 : 0}|${abOv ? `${abOv.cellW}x${abOv.cellH}` : 'base'}`;
  const isSoftware = Boolean(ascii.isSoftwareGl || ascii.getDiagnostics?.()?.isSoftwareGl);
  const minIntervalMs = isSoftware ? 650 : 33;
  const igMoving = variant === 'title' && gThis && Math.abs((gThis.__KIZUNA_TITLE_IGNITION_TARGET__ || 0) - curIg) > 0.005;
  const mustRender = Boolean(opts.forceRender)
    || !_lastTitleRenderCanvas
    || cacheKey !== _lastTitleRenderKey
    || (igMoving && (nowMs - _lastTitleRenderMs) >= Math.min(minIntervalMs, 110))
    || (animScale > 0 && (nowMs - _lastTitleRenderMs) >= minIntervalMs);

  if (!mustRender) {
    if ('imageSmoothingEnabled' in ctx) ctx.imageSmoothingEnabled = false;
    ctx.drawImage(_lastTitleRenderCanvas, 0, 0, W, H);
    return true;
  }

  _titleSceneBundle.restoreTitleDefaults();
  _titleSceneBundle.cam.aspect = W / Math.max(1, H);
  _titleSceneBundle.cam.updateProjectionMatrix();
  _titleSceneBundle.update(tick, animScale, opts.heroState || null, variant, hideUi, curIg);
  _titleSceneBundle.cam.updateMatrixWorld();

  // Export exact live 3D-to-screen coordinates for Happi AND every light source so cast shadows & glow stay 100% locked!
  if (typeof globalThis !== 'undefined') {
    const proj = (wx, wy, wz) => {
      const p = new THREE.Vector3(wx, wy, wz).project(_titleSceneBundle.cam);
      return { u: (p.x + 1) * 0.5, v: (1 - p.y) * 0.5 };
    };
    globalThis.__KIZUNA_TITLE_ANCHORS__ = {
      hero: proj(0.0, 0.16, 2.35),
      heroHead: proj(0.0, 1.85, 2.35),
      portalLight: proj(0.0, 2.35, -4.15),
      lanternL: proj(-1.92, 1.12, 5.25),
      lanternR: proj(1.92, 1.12, 5.25),
      brazierL: proj(-3.45, 1.72, -1.65),
      brazierR: proj(3.45, 1.72, -1.65),
      camOffsetX: _titleSceneBundle.cam.position.x,
      hideUi,
      citadelConcept: 'concept_c_subterranean_citadel',
    };
  }

  const webglCanvas = ascii.render(_titleSceneBundle.scene, _titleSceneBundle.cam, {
    ...UNIFIED_WORLD_ASCII_PROFILE,
    menuDimWidth: (variant === 'title' && !hideUi) ? 0.19 : 0.0,
    time: (tick * animScale) / 60,
    passMode: opts.passMode,
    ...(abOv?.cellW && abOv?.cellH ? { cellW: Number(abOv.cellW), cellH: Number(abOv.cellH) } : {}),
  });
  _lastActiveAsciiRenderer = ascii;
  if (!webglCanvas) return false;
  _lastTitleRenderCanvas = webglCanvas;
  _lastTitleRenderKey = cacheKey;
  _lastTitleRenderMs = nowMs;
  if (typeof globalThis !== 'undefined' && !globalThis.__KIZUNA_SCENE_MCP__) {
    globalThis.__KIZUNA_SCENE_MCP__ = createSceneIntrospectionBridge({
      getScene: () => _titleSceneBundle?.scene || null,
      getCamera: () => _titleSceneBundle?.cam || null,
      getCanvas: () => (typeof document !== 'undefined'
        ? (document.getElementById('title-vista-canvas') || _lastTitleRenderCanvas)
        : _lastTitleRenderCanvas),
      getHeroAnchor: () => globalThis.__KIZUNA_TITLE_ANCHORS__?.hero || { u: 0.5, v: 0.65 },
    });
  }
  if ('imageSmoothingEnabled' in ctx) ctx.imageSmoothingEnabled = false;
  ctx.drawImage(webglCanvas, 0, 0, W, H);
  return true;
}

/**
 * Renders any Tier-1 Opening Cutscene shot (`sahra_missing`, `happi_search`, `chasm_fall`, `citadel_gate`)
 * through the EXACT shared 3D Sanctuary + GPU GLSL ASCII Post-Process pipeline (`_titleSceneBundle` + `_titleAscii`,
 * `UNIFIED_WORLD_ASCII_PROFILE`, fine 4x6/5x7 cells, 1-2px ink contours, 128 glyphs, 15 material banks).
 * Zero additional WebGL context is ever created.
 */
export function renderCinematicShot3D(ctx, W, H, shotFocus = 'citadel_gate', progress = 0, tick = 0, opts = {}) {
  if (!ctx || !isWebGlSupported()) return false;
  const ascii = ensureTitleAscii(W, H);
  if (!ascii) return false;
  if (!_titleSceneBundle) {
    _titleSceneBundle = createTitleCathedralScene3D(ascii);
  }
  const animScale = opts.reducedMotion ? 0 : (Number.isFinite(opts.envAnimIntensity) ? opts.envAnimIntensity : 1);
  const p = Math.max(0, Math.min(1, Number(progress) || 0));

  _titleSceneBundle.cam.aspect = W / Math.max(1, H);
  _titleSceneBundle.applyCinematicShot(shotFocus, p, Number(tick) || 0, animScale, opts);

  const webglCanvas = ascii.render(_titleSceneBundle.scene, _titleSceneBundle.cam, {
    ...UNIFIED_WORLD_ASCII_PROFILE,
    menuDimWidth: 0.0,
    time: ((Number(tick) || 0) * animScale) / 60,
    passMode: opts.passMode,
  });

  // Restore Start Screen defaults immediately so the Title Screen never inherits cinematic lighting or props
  _titleSceneBundle.restoreTitleDefaults();
  _lastActiveAsciiRenderer = ascii;
  if (!webglCanvas) return false;
  if ('imageSmoothingEnabled' in ctx) ctx.imageSmoothingEnabled = false;
  ctx.drawImage(webglCanvas, 0, 0, W, H);
  return true;
}

// ---------------------------------------------------------------------------
// 38° Orthographic Three.js Arena / Biome / Hub / Sandbox / Cutscene Scene
// ---------------------------------------------------------------------------
function ensureArenaAscii(W, H) {
  if (_arenaAscii && !_arenaAscii.supported) return null;
  if (!_arenaAscii) {
    _arenaAscii = createWebglAsciiRenderer({
      rendererId: 'arena_biome',
      width: W,
      height: H,
      dynamicGrid: true,
      targetCells: 1152000,
      ...UNIFIED_WORLD_ASCII_PROFILE,
    });
    if (typeof window !== 'undefined') window.__KIZUNA_ARENA_ASCII__ = _arenaAscii;
    if (!_arenaAscii.supported) return null;
  }
  _arenaAscii.setSize(W, H);
  return _arenaAscii;
}

const MAX_OBS_PILLARS = 16;
const MAX_PROJ_LIGHTS = 6;
const MAX_PROJ_MESHES = 24;
const MAX_SLASH_ARCS = 6;
const MAX_FLAGSTONES = 260;
const MAX_GRASS_BLADES = 90;
const MAX_ABYSS_SPIRES = 28;
const MAX_CLIFF_CRAGS = 34;
const MAX_SIDE_PILASTERS = 16;
const MAX_SOUTH_FENCE_POSTS = 24;
const MAX_MOB_SLOTS = 12;
const MAX_ARENA_EMBERS = 56;

function createArenaBiomeScene3D(ascii) {
  const shadowSize = ascii.shadowMapSize || 512;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x070a12);
  scene.fog = new THREE.FogExp2(0x070a12, 0.0048);
  applyUnifiedStudioEnvironment(ascii.renderer, scene, { intensity: 0.72 });

  // Exact 38° Orthographic camera matching src/shared/projection_38deg.mjs
  const orthoCam = new THREE.OrthographicCamera(-12.8, 12.8, 7.6, -7.6, 0.5, 160);
  // Perspective camera used ONLY during cinematic cutscene camera shots!
  const cineCam = new THREE.PerspectiveCamera(40, 16 / 9, 0.4, 140);

  // Seamless Procedural PBR Materials tinted dynamically per biome (deep Start-Screen dark-slate stone!)
  const floorMat = makePbrMaterial('stone_brick', { color: 0x253044, repeatX: 10, repeatY: 10, normalScale: 0.72, roughness: 0.90, aoIntensity: 0.78 });
  floorMat.envMapIntensity = 0.40;
  const tileMat = makePbrMaterial('stone_brick', { color: 0x314059, repeatX: 1, repeatY: 1, normalScale: 0.68, roughness: 0.88, aoIntensity: 0.78 });
  tileMat.envMapIntensity = 0.42;
  const wallMat = makePbrMaterial('cracked_basalt', { color: 0x222d42, repeatX: 4, repeatY: 2, normalScale: 1.05, roughness: 0.90, aoIntensity: 0.84 });
  const defaultMaterialMaps = {
    floor: { map: floorMat.map, normalMap: floorMat.normalMap, roughnessMap: floorMat.roughnessMap, aoMap: floorMat.aoMap },
    tile: { map: tileMat.map, normalMap: tileMat.normalMap, roughnessMap: tileMat.roughnessMap, aoMap: tileMat.aoMap },
    wall: { map: wallMat.map, normalMap: wallMat.normalMap, roughnessMap: wallMat.roughnessMap, aoMap: wallMat.aoMap },
  };
  let appliedPbrVersion = -1;
  const trimMat = makePbrMaterial('weathered_iron', { color: 0xc29e58, roughness: 0.56, metalness: 0.58, normalScale: 0.6 });
  const woodMat = makePbrMaterial('wood', { color: 0x4d3a2c, roughness: 0.88, metalness: 0.05 });
  const ironSconceMat = makePbrMaterial('weathered_iron', { color: 0x495569, roughness: 0.48, metalness: 0.76 });
  const abyssMat = makePbrMaterial('cracked_basalt', { color: 0x232d40, roughness: 0.94, metalness: 0.06 });
  const foliageMat = tagAsciiMaterialFamily(new THREE.MeshStandardMaterial({ color: 0x3e6b56, roughness: 0.78, metalness: 0.05, side: THREE.DoubleSide }), 'VEGETATION');
  const runeMat = tagAsciiMaterialFamily(new THREE.MeshStandardMaterial({ color: 0x728cad, roughness: 0.68, metalness: 0.18, transparent: true, opacity: 0.36, side: THREE.DoubleSide }), 'ARCANE');
  const poolMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uSeed: { value: new THREE.Vector2(3.1, 7.4) },
      uBaseColor: { value: new THREE.Color(0x0f1f2e) },
      uGlowColor: { value: new THREE.Color(0x3a6f8a) },
    },
    vertexShader: PORTAL_VERT,
    fragmentShader: LIQUID_POOL_FRAG,
    transparent: true,
    depthWrite: false,
  });
  tagAsciiMaterialFamily(poolMat, 'WATER', { roughnessOverride: 0.24 });
  poolMat.userData.asciiIncludeAux = true;
  poolMat.userData.asciiAuxFragmentShader = LIQUID_POOL_AUX_FRAG;

  // Main arena slab (unit cube scaled dynamically to w3 x 2.2 x d3 so top surface is exact y = 0.0)
  const deckGeo = new THREE.BoxGeometry(1, 1, 1);
  const deckMesh = new THREE.Mesh(deckGeo, floorMat);
  deckMesh.receiveShadow = true;
  scene.add(deckMesh);

  // 3-Tier Weathered Stepped Xianxia Meditation Dais: rugged perturbed stonework + broken inlaid bronze trim blocks
  // (breaks continuous geometric octagonal yellow lines into carved ancient sanctuary masonry!)
  const sanctuaryPlinth = new THREE.Group();
  const daisTier1 = new THREE.Mesh(
    perturbGeometryOrganic(new THREE.CylinderGeometry(3.45, 3.74, 0.052, 24, 2), 0.048, 0.012, 0.048, 2.8, 1.3),
    floorMat
  );
  daisTier1.position.y = 0.022;
  daisTier1.receiveShadow = true;
  sanctuaryPlinth.add(daisTier1);

  const daisTier2 = new THREE.Mesh(
    perturbGeometryOrganic(new THREE.CylinderGeometry(2.65, 2.88, 0.058, 24, 2), 0.040, 0.012, 0.040, 3.1, 4.7),
    tileMat
  );
  daisTier2.position.y = 0.072;
  daisTier2.receiveShadow = true;
  sanctuaryPlinth.add(daisTier2);

  const daisTier3 = new THREE.Mesh(
    perturbGeometryOrganic(new THREE.CylinderGeometry(1.88, 2.04, 0.052, 20, 2), 0.032, 0.010, 0.032, 3.4, 8.9),
    wallMat
  );
  daisTier3.position.y = 0.124;
  daisTier3.receiveShadow = true;
  sanctuaryPlinth.add(daisTier3);

  // Segmented weathered stone + partial tarnished bronze coping blocks around each dais tier
  const tierRingSpecs = [
    { r: 3.46, y: 0.046, count: 18, w: 0.88, h: 0.056, d: 0.18 },
    { r: 2.66, y: 0.100, count: 16, w: 0.78, h: 0.048, d: 0.15 },
    { r: 1.89, y: 0.148, count: 12, w: 0.68, h: 0.040, d: 0.12 },
  ];
  for (let ti = 0; ti < tierRingSpecs.length; ti++) {
    const tr = tierRingSpecs[ti];
    for (let si = 0; si < tr.count; si++) {
      const h = hash2(si, ti, 107);
      if ((si + ti) % 4 === 2 && h < 0.45) continue; // natural weathered gap
      const a = (si / tr.count) * Math.PI * 2 + (h - 0.5) * 0.04;
      const isBronze = (si + ti) % 3 !== 0;
      const segGeo = perturbGeometryOrganic(
        new THREE.BoxGeometry(tr.w * (0.72 + h * 0.28), tr.h, tr.d * (0.85 + h * 0.25), 2, 1, 1),
        0.016, 0.008, 0.016, 4.1, si * 3 + ti
      );
      const seg = new THREE.Mesh(segGeo, isBronze ? trimMat : wallMat);
      seg.position.set(Math.cos(a) * tr.r, tr.y + (h - 0.5) * 0.01, Math.sin(a) * tr.r);
      seg.rotation.y = -a + Math.PI * 0.5 + (h - 0.5) * 0.06;
      seg.receiveShadow = true;
      sanctuaryPlinth.add(seg);
    }
  }
  // Inlaid Eight-Trigram (Bagua 八卦) weathered bronze cardinal plates around the meditation terrace
  const trigramBarGeo = perturbGeometryOrganic(new THREE.BoxGeometry(0.42, 0.016, 0.078, 2, 1, 1), 0.012, 0.004, 0.01, 4.0, 2.7);
  for (let bi = 0; bi < 8; bi++) {
    if (bi === 2 || bi === 6) continue; // subtle worn break
    const ba = (bi / 8) * Math.PI * 2;
    const bar = new THREE.Mesh(trigramBarGeo, trimMat);
    bar.position.set(Math.cos(ba) * 2.26, 0.106, Math.sin(ba) * 2.26);
    bar.rotation.y = -ba + Math.PI * 0.5;
    sanctuaryPlinth.add(bar);
  }
  scene.add(sanctuaryPlinth);

  // Hide mechanical box-grid tile overlay so Nano Banana + organic flagstones shine organically!
  const flagGeo = new THREE.BoxGeometry(1.93, 0.024, 1.71);
  const flagMesh = new THREE.InstancedMesh(flagGeo, tileMat, MAX_FLAGSTONES);
  flagMesh.receiveShadow = true;
  flagMesh.castShadow = false;
  flagMesh.visible = false;
  scene.add(flagMesh);

  // Organic scattered courtyard flagstones, perimeter talus rubble & pool coping pebbles (chamfered beveled stone!)
  const MAX_ARENA_PAVERS = 96;
  const arenaPaverGeo = makeBeveledPolygonSlabGeo(1.15, 0.036, 0.92, 5.7);
  const arenaPaverMesh = new THREE.InstancedMesh(arenaPaverGeo, tileMat, MAX_ARENA_PAVERS);
  arenaPaverMesh.receiveShadow = true;
  scene.add(arenaPaverMesh);

  const MAX_ARENA_RUBBLE = 56;
  const arenaRubbleGeo = perturbGeometryOrganic(new THREE.DodecahedronGeometry(0.42, 1), 0.09, 0.06, 0.09, 3.0, 9.3);
  const arenaRubbleMesh = new THREE.InstancedMesh(arenaRubbleGeo, wallMat, MAX_ARENA_RUBBLE);
  arenaRubbleMesh.castShadow = true;
  arenaRubbleMesh.receiveShadow = true;
  scene.add(arenaRubbleMesh);

  const MAX_POOL_STONES = 42;
  const poolStoneGeo = perturbGeometryOrganic(new THREE.DodecahedronGeometry(0.24, 1), 0.05, 0.03, 0.05, 3.5, 14.1);
  const poolStoneMesh = new THREE.InstancedMesh(poolStoneGeo, wallMat, MAX_POOL_STONES);
  poolStoneMesh.receiveShadow = true;
  scene.add(poolStoneMesh);

  // Towering perimeter walls + gothic buttress ribs + coping trims with subdivided organic weathered relief
  const wallNorth = new THREE.Mesh(
    perturbGeometryOrganic(new THREE.BoxGeometry(1, 3.0, 0.95, 14, 4, 2), 0.012, 0.08, 0.09, 4.5, 1.1),
    wallMat
  );
  wallNorth.castShadow = true;
  wallNorth.receiveShadow = true;
  scene.add(wallNorth);

  const wallNorthTrim = new THREE.Mesh(
    perturbGeometryOrganic(new THREE.BoxGeometry(1, 0.24, 1.18, 16, 2, 2), 0.012, 0.035, 0.06, 5.0, 2.2),
    trimMat
  );
  wallNorthTrim.castShadow = true;
  scene.add(wallNorthTrim);

  const wallWest = new THREE.Mesh(
    perturbGeometryOrganic(new THREE.BoxGeometry(0.95, 2.35, 1, 2, 4, 12), 0.09, 0.07, 0.012, 4.2, 3.3),
    wallMat
  );
  wallWest.castShadow = true;
  wallWest.receiveShadow = true;
  scene.add(wallWest);

  const wallWestTrim = new THREE.Mesh(
    perturbGeometryOrganic(new THREE.BoxGeometry(1.16, 0.20, 1, 2, 2, 14), 0.06, 0.03, 0.012, 4.8, 4.4),
    trimMat
  );
  wallWestTrim.castShadow = true;
  scene.add(wallWestTrim);

  const wallEast = new THREE.Mesh(
    perturbGeometryOrganic(new THREE.BoxGeometry(0.95, 2.35, 1, 2, 4, 12), 0.09, 0.07, 0.012, 4.2, 5.5),
    wallMat
  );
  wallEast.castShadow = true;
  wallEast.receiveShadow = true;
  scene.add(wallEast);

  const wallEastTrim = new THREE.Mesh(
    perturbGeometryOrganic(new THREE.BoxGeometry(1.16, 0.20, 1, 2, 2, 14), 0.06, 0.03, 0.012, 4.8, 6.6),
    trimMat
  );
  wallEastTrim.castShadow = true;
  scene.add(wallEastTrim);

  const wallSouth = new THREE.Mesh(
    perturbGeometryOrganic(new THREE.BoxGeometry(1, 0.42, 0.56, 12, 2, 2), 0.01, 0.03, 0.045, 4.5, 7.7),
    wallMat
  );
  wallSouth.receiveShadow = true;
  scene.add(wallSouth);

  const southFenceRail = new THREE.Mesh(
    perturbGeometryOrganic(new THREE.BoxGeometry(1, 0.08, 0.09, 10, 1, 1), 0.008, 0.018, 0.02, 5.2, 8.8),
    ironSconceMat
  );
  scene.add(southFenceRail);
  const southPostMesh = new THREE.InstancedMesh(new THREE.ConeGeometry(0.08, 0.92, 4), ironSconceMat, MAX_SOUTH_FENCE_POSTS);
  southPostMesh.castShadow = true;
  scene.add(southPostMesh);

  // North gothic buttress piers + pointed blind arch ribs + wall sconces with beveled stonework
  const buttressGeo = makeBeveledStoneGeo(0.68, 3.65, 0.78, 0.055, 15.1, 0.024);
  const northArchGeo = new THREE.TorusGeometry(1.35, 0.14, 6, 12, Math.PI);
  const northButtresses = [];
  const northArches = [];
  const wallSconceFlames = [];
  for (let i = 0; i < 6; i++) {
    const bp = new THREE.Mesh(buttressGeo, wallMat);
    bp.castShadow = true;
    bp.receiveShadow = true;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.65, 4), trimMat);
    cap.position.y = 2.12;
    cap.rotation.y = Math.PI * 0.25;
    bp.add(cap);
    scene.add(bp);
    northButtresses.push(bp);
    if (i < 5) {
      const arch = new THREE.Mesh(northArchGeo, trimMat);
      arch.castShadow = true;
      scene.add(arch);
      northArches.push(arch);
    }
    if (i === 1 || i === 4) {
      const sf = buildFirePlumeCluster(0.75, 1.15, i * 3.1 + 1.2, 'torch');
      sf.group.position.set(0, 1.0, 0.65);
      bp.add(sf.group);
      wallSconceFlames.push(sf.material);
    }
  }

  // Side-wall gothic pilasters with beveled carved stonework (zero sharp 2005 boxes)
  const sidePilasterMesh = new THREE.InstancedMesh(makeBeveledStoneGeo(0.64, 2.95, 0.72, 0.052, 18.7, 0.022), wallMat, MAX_SIDE_PILASTERS);
  sidePilasterMesh.castShadow = true;
  sidePilasterMesh.receiveShadow = true;
  scene.add(sidePilasterMesh);

  // Corner fluted bastion pillars + flanking north Warlock guardian statues
  const cornerPillars = [];
  for (let i = 0; i < 4; i++) {
    const p = buildFlutedPillar(0.68, 4.4, 8, wallMat, trimMat);
    scene.add(p);
    cornerPillars.push(p);
  }
  const guardStatueW = buildWarlockStatue(wallMat, trimMat, null);
  guardStatueW.scale.setScalar(0.86);
  scene.add(guardStatueW);
  const guardStatueE = buildWarlockStatue(wallMat, trimMat, null);
  guardStatueE.scale.setScalar(0.86);
  scene.add(guardStatueE);

  // Deep abyssal spires + ruined chasm aqueducts + perimeter cliff crags beyond arena ledges
  const spireGeo = new THREE.ConeGeometry(1.2, 9.5, 5);
  const spireMesh = new THREE.InstancedMesh(spireGeo, abyssMat, MAX_ABYSS_SPIRES);
  scene.add(spireMesh);

  const cliffCragMesh = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1.35, 0), abyssMat, MAX_CLIFF_CRAGS);
  cliffCragMesh.receiveShadow = true;
  scene.add(cliffCragMesh);

  const chasmViaductW = buildRuinedAqueductSpan(3, 3.4, 7.6, abyssMat, trimMat);
  chasmViaductW.rotation.y = Math.PI * 0.42;
  scene.add(chasmViaductW);
  const chasmViaductE = buildRuinedAqueductSpan(3, 3.4, 7.6, abyssMat, trimMat);
  chasmViaductE.rotation.y = -Math.PI * 0.42;
  scene.add(chasmViaductE);
  const chasmViaductN = buildRuinedAqueductSpan(4, 3.8, 8.2, abyssMat, trimMat);
  scene.add(chasmViaductN);

  // Exterior gnarled gothic trees / briar crowns along outer rock ledges (never inside combat floor)
  const perimTrees = [];
  const perimTreeOffsets = [
    { side: 'W', frac: 0.24, seed: 1.4, sc: 0.92 },
    { side: 'W', frac: 0.72, seed: 2.8, sc: 1.04 },
    { side: 'E', frac: 0.28, seed: 4.1, sc: 0.98 },
    { side: 'E', frac: 0.76, seed: 5.5, sc: 0.90 },
    { side: 'N', frac: 0.18, seed: 6.7, sc: 0.95 },
    { side: 'N', frac: 0.82, seed: 7.9, sc: 0.95 },
  ];
  for (let ti = 0; ti < perimTreeOffsets.length; ti++) {
    const tr = buildGnarledTree(woodMat, foliageMat, perimTreeOffsets[ti].seed);
    tr.scale.setScalar(perimTreeOffsets[ti].sc);
    scene.add(tr);
    perimTrees.push(tr);
  }

  // Biome-Specific Historical & Xianxia Monumental North Landmarks (5 realms)
  const biomeLandmarks = buildBiomeArchitecturalLandmarks(wallMat, trimMat, ironSconceMat, woodMat, foliageMat);
  for (const lmKey of Object.keys(biomeLandmarks)) {
    biomeLandmarks[lmKey].visible = lmKey === 'obsidian_courtyard';
    scene.add(biomeLandmarks[lmKey]);
  }

  // 4 Xianxia Floating Sword Peaks (悬浮剑峰) hovering beyond outer chasm ledges
  const floatingPeaks = [];
  for (let fp = 0; fp < 4; fp++) {
    const peak = buildFloatingSwordPeak(abyssMat, trimMat, ironSconceMat, fp + 1);
    peak.scale.setScalar(0.88 + (fp % 2) * 0.24);
    scene.add(peak);
    floatingPeaks.push(peak);
  }

  // Drifting volumetric fBM Qi Cloud Sea planes framing the outer chasm ledges
  const arenaMistMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uTint: { value: new THREE.Color(0x526b91) },
    },
    vertexShader: PORTAL_VERT,
    fragmentShader: MIST_FRAG,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const arenaMistPlanes = [];
  for (let mp = 0; mp < 3; mp++) {
    const mPlane = new THREE.Mesh(new THREE.PlaneGeometry(24, 9.5), arenaMistMat);
    mPlane.rotation.x = -Math.PI * 0.5;
    scene.add(mPlane);
    arenaMistPlanes.push(mPlane);
  }

  // Rising golden arena embers (InstancedMesh, zero hot-loop allocations — matches Start Screen!)
  const arenaEmberGeo = new THREE.OctahedronGeometry(0.065, 0);
  const arenaEmberMat = new THREE.MeshBasicMaterial({ color: LIGHT_ARCHETYPES.fire_brazier.corePalette.core });
  const arenaEmberMesh = new THREE.InstancedMesh(arenaEmberGeo, arenaEmberMat, MAX_ARENA_EMBERS);
  scene.add(arenaEmberMesh);

  // Carved weathered bronze & stone boundary segments (replaces solid geometric octagon ring)
  const oathRingOuter = new THREE.Group();
  const oathSegGeo = perturbGeometryOrganic(new THREE.BoxGeometry(0.84, 0.024, 0.14, 2, 1, 1), 0.018, 0.008, 0.016, 3.8, 12.1);
  for (let oi = 0; oi < 14; oi++) {
    if (oi % 4 === 1) continue;
    const oa = (oi / 14) * Math.PI * 2;
    const seg = new THREE.Mesh(oathSegGeo, oi % 2 === 0 ? trimMat : wallMat);
    seg.position.set(Math.cos(oa) * 2.66, 0, Math.sin(oa) * 2.66);
    seg.rotation.y = -oa + Math.PI * 0.5;
    oathRingOuter.add(seg);
  }
  oathRingOuter.position.y = 0.108;
  scene.add(oathRingOuter);
  const oathRingInner = new THREE.Mesh(new THREE.RingGeometry(1.52, 1.62, 16), runeMat);
  oathRingInner.rotation.x = -Math.PI * 0.5;
  oathRingInner.position.y = 0.152;
  scene.add(oathRingInner);

  // Organic asymmetric liquid pool patches (unique shape, rotation, scale & uSeed per pool — zero repeated ovals!)
  const poolSpecs = [
    { w: 5.4, h: 2.9, rotZ: 0.38, seed: [3.1, 7.4] },
    { w: 3.1, h: 4.3, rotZ: -0.72, seed: [19.7, 2.3] },
    { w: 2.8, h: 2.1, rotZ: 1.18, seed: [-11.4, 14.9] },
  ];
  const pools = [];
  const poolMats = [];
  for (let i = 0; i < poolSpecs.length; i++) {
    const spec = poolSpecs[i];
    const pMat = i === 0 ? poolMat : poolMat.clone();
    pMat.uniforms.uSeed = { value: new THREE.Vector2(spec.seed[0], spec.seed[1]) };
    pMat.uniforms.uTime = poolMat.uniforms.uTime;
    pMat.uniforms.uBaseColor = poolMat.uniforms.uBaseColor;
    pMat.uniforms.uGlowColor = poolMat.uniforms.uGlowColor;
    tagAsciiMaterialFamily(pMat, 'WATER', { roughnessOverride: 0.24 });
    pMat.userData.asciiIncludeAux = true;
    pMat.userData.asciiAuxFragmentShader = LIQUID_POOL_AUX_FRAG;
    poolMats.push(pMat);
    const pm = new THREE.Mesh(new THREE.PlaneGeometry(spec.w, spec.h), pMat);
    pm.rotation.x = -Math.PI * 0.5;
    pm.rotation.z = spec.rotZ;
    pm.position.y = 0.052;
    scene.add(pm);
    pools.push(pm);
  }

  // Low, flat stone-seam moss / clover tufts hugging crevices (never upright cone spikes!)
  const bladeGeo = new THREE.DodecahedronGeometry(0.24, 0);
  const grassMesh = new THREE.InstancedMesh(bladeGeo, foliageMat, MAX_GRASS_BLADES);
  grassMesh.position.y = 0.025;
  scene.add(grassMesh);

  // Pooled dynamic arena obstacle pillars: Multi-Order Engineered Biome Pillars + GLSL Fire Plumes
  // Switches seamlessly across all 5 realms (Gothic, Xianxia Dougong, Inca Corbelled, Wuxia Lantern, Sci-Fi Conduit, Weathered Ruin)
  const obsPool = [];
  const obsOrderVariants = [];
  const obsFireMats = [];
  const obsPointLights = [];
  const brazierArch = LIGHT_ARCHETYPES.fire_brazier;
  const arenaKitMats = {
    stone: wallMat,
    trim: trimMat,
    iron: ironSconceMat,
    wood: woodMat,
    crystal: runeMat,
    foliage: foliageMat,
    blossom: runeMat,
  };
  const allArenaOrders = [
    'gothic_compound_pier',
    'xianxia_dougong_column',
    'inca_corbelled_monolith',
    'wuxia_pavilion_post',
    'scifi_conduit_pylon',
    'weathered_ruin_stump',
  ];
  for (let i = 0; i < MAX_OBS_PILLARS; i++) {
    const slotGrp = new THREE.Group();
    slotGrp.visible = false;
    const variantMap = {};
    for (let oi = 0; oi < allArenaOrders.length; oi++) {
      const ord = allArenaOrders[oi];
      const pMesh = buildEngineeredPillar(ord, {
        height: ord === 'weathered_ruin_stump' ? 2.6 : 3.25,
        radius: 0.44,
        lanternSide: i % 2 === 0 ? 1 : -1,
        materials: arenaKitMats,
      });
      pMesh.visible = ord === (i % 2 === 0 ? 'gothic_compound_pier' : 'xianxia_dougong_column');
      slotGrp.add(pMesh);
      variantMap[ord] = pMesh;
    }
    const flame = buildFirePlumeCluster(0.62, 1.05, i * 2.7 + 0.9, 'brazier');
    flame.group.position.set(0, 3.30, 0);
    slotGrp.add(flame.group);
    scene.add(slotGrp);
    obsPool.push(slotGrp);
    obsOrderVariants.push(variantMap);
    obsFireMats.push(flame.material);
    if (i < MAX_OBS_PILLARS) {
      const opl = new THREE.PointLight(brazierArch.bounceLight.hex, 0, 14, brazierArch.decay);
      scene.add(opl);
      obsPointLights.push(opl);
    }
  }

  // 4 sculpted 3D Citadel Hub Shrine Altars
  const hubShrineKinds = ['lore', 'stash', 'shop', 'descent'];
  const hubShrineColors = [
    LIGHT_ARCHETYPES.lantern_warm.bounceLight.hex,
    LIGHT_ARCHETYPES.magic_cryo.bounceLight.hex,
    LIGHT_ARCHETYPES.fire_brazier.bounceLight.hex,
    LIGHT_ARCHETYPES.portal_cyan.bounceLight.hex,
  ];
  const hubShrineMeshes = [];
  const hubShrineLights = [];
  for (let i = 0; i < hubShrineKinds.length; i++) {
    const altar = buildHubShrineAltar(hubShrineKinds[i], wallMat, trimMat, ironSconceMat, woodMat);
    altar.group.visible = false;
    scene.add(altar.group);
    hubShrineMeshes.push(altar);
    const sl = new THREE.PointLight(hubShrineColors[i], 0, 16, 1.45);
    scene.add(sl);
    hubShrineLights.push(sl);
  }

  // -------------------------------------------------------------------------
  // Lazy-Cached Live 3D PBR Entity Rigs (Hero, Boss, NPCs, Mobs)
  // -------------------------------------------------------------------------
  const entityGroup = new THREE.Group();
  scene.add(entityGroup);

  const heroRigCache = new Map();
  let activeHeroKey = '';
  let activeHeroRig = null;

  const bossRigCache = new Map();
  let activeBossKey = '';
  let activeBossRig = null;

  const npcRigCache = new Map();

  // Sculpted Anatomical 3D Mob Pool (4 distinct multi-part rigs with Dota 2 bottom-to-top value gradients,
  // grounded contact shadows, real weapons, and live zero-alloc stride/attack/flap animation!)
  const mobShadowGeo = new THREE.CircleGeometry(0.56, 14);
  mobShadowGeo.rotateX(-Math.PI * 0.5);
  const mobShadowMat = createContactShadowMaterial();
  const mobLegGeo = new THREE.CylinderGeometry(0.085, 0.072, 0.56, 7);
  const mobBootGeo = new THREE.BoxGeometry(0.16, 0.12, 0.24);
  const mobStalkerTorsoGeo = new THREE.CylinderGeometry(0.24, 0.18, 0.58, 8);
  const mobWaistFauldGeo = new THREE.CylinderGeometry(0.22, 0.34, 0.36, 7);
  const mobArmGeo = new THREE.CylinderGeometry(0.068, 0.056, 0.48, 6);
  const mobScimitarGeo = new THREE.ConeGeometry(0.065, 0.78, 4);
  const mobCloakGeo = new THREE.BoxGeometry(0.46, 0.72, 0.06);
  const mobHeadGeo = new THREE.SphereGeometry(0.18, 10, 8);
  const mobHelmCrestGeo = new THREE.ConeGeometry(0.075, 0.34, 4);
  const mobHornsGeo = new THREE.ConeGeometry(0.062, 0.34, 5);
  const mobEyeGeo = new THREE.BoxGeometry(0.085, 0.042, 0.06);

  const mobBruteLegGeo = new THREE.CylinderGeometry(0.14, 0.125, 0.54, 8);
  const mobBruteTorsoGeo = new THREE.CylinderGeometry(0.38, 0.28, 0.72, 9);
  const mobBruteShoulderGeo = new THREE.SphereGeometry(0.25, 10, 8);
  const mobBruteArmGeo = new THREE.CylinderGeometry(0.11, 0.092, 0.62, 7);
  const mobCleaverHandleGeo = new THREE.CylinderGeometry(0.042, 0.048, 1.18, 6);
  const mobCleaverBladeGeo = new THREE.BoxGeometry(0.075, 0.68, 0.28);

  const mobCasterSkirtGeo = new THREE.CylinderGeometry(0.19, 0.42, 0.74, 9);
  const mobCasterMantleGeo = new THREE.CylinderGeometry(0.26, 0.34, 0.34, 8);
  const mobCasterHoodGeo = new THREE.ConeGeometry(0.24, 0.48, 7);
  const mobStaffGeo = new THREE.CylinderGeometry(0.034, 0.044, 1.56, 6);
  const mobStaffRingGeo = new THREE.TorusGeometry(0.18, 0.032, 6, 14);
  const mobOrbGeo = new THREE.OctahedronGeometry(0.13, 0);

  const mobSwarmerThoraxGeo = new THREE.SphereGeometry(0.22, 10, 8);
  const mobSwarmerTailGeo = new THREE.ConeGeometry(0.15, 0.58, 6);
  const mobSwarmerWingGeo = new THREE.BoxGeometry(0.62, 0.025, 0.20);
  const mobMandibleGeo = new THREE.ConeGeometry(0.04, 0.22, 4);

  const mobPool = [];
  for (let i = 0; i < MAX_MOB_SLOTS; i++) {
    const g = new THREE.Group();
    const shadow = new THREE.Mesh(mobShadowGeo, mobShadowMat);
    shadow.position.y = 0.018;
    g.add(shadow);

    // Dota 2 Bottom-to-Top Value Gradient: dark legs/boots -> midtone armored torso -> bright focal helm/pauldrons/weapons
    const lowerMat = makePbrMaterial('cracked_basalt', {
      color: 0x2d2430,
      roughness: 0.76,
      metalness: 0.24,
    });
    const mat = makePbrMaterial('cracked_basalt', {
      color: 0x733846,
      roughness: 0.54,
      metalness: 0.30,
      emissive: 0x2e121a,
      emissiveIntensity: 0.28,
    });
    const accentMat = new THREE.MeshStandardMaterial({
      color: 0xd9ccb8,
      roughness: 0.36,
      metalness: 0.66,
      emissive: 0x3b2f24,
      emissiveIntensity: 0.24,
    });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffefc2 });
    const wingMat = new THREE.MeshStandardMaterial({
      color: 0x99f6e4,
      emissive: 0x2dd4bf,
      emissiveIntensity: 0.42,
      roughness: 0.25,
      metalness: 0.2,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
    });

    // Archetype 0: Stalker (Articulated Shadow-Blade Revenant with legs, tattered cloak, curved scimitars & horned helm)
    const stalkerGrp = new THREE.Group();
    const stLegLPiv = new THREE.Group();
    stLegLPiv.position.set(-0.13, 0.54, 0);
    const stLegL = new THREE.Mesh(mobLegGeo, lowerMat);
    stLegL.position.y = -0.26;
    stLegL.castShadow = true;
    const stBootL = new THREE.Mesh(mobBootGeo, lowerMat);
    stBootL.position.set(0, -0.50, 0.04);
    stLegLPiv.add(stLegL, stBootL);
    const stLegRPiv = new THREE.Group();
    stLegRPiv.position.set(0.13, 0.54, 0);
    const stLegR = new THREE.Mesh(mobLegGeo, lowerMat);
    stLegR.position.y = -0.26;
    stLegR.castShadow = true;
    const stBootR = new THREE.Mesh(mobBootGeo, lowerMat);
    stBootR.position.set(0, -0.50, 0.04);
    stLegRPiv.add(stLegR, stBootR);

    const stTorsoPiv = new THREE.Group();
    stTorsoPiv.position.y = 0.54;
    const stFauld = new THREE.Mesh(mobWaistFauldGeo, lowerMat);
    stFauld.position.y = 0.04;
    const stChest = new THREE.Mesh(mobStalkerTorsoGeo, mat);
    stChest.position.y = 0.36;
    stChest.castShadow = true;
    const stCloak = new THREE.Mesh(mobCloakGeo, lowerMat);
    stCloak.position.set(0, 0.28, -0.20);
    stCloak.rotation.x = 0.22;
    const stHead = new THREE.Mesh(mobHeadGeo, accentMat);
    stHead.position.set(0, 0.78, 0.03);
    stHead.castShadow = true;
    const stEyeL = new THREE.Mesh(mobEyeGeo, eyeMat);
    stEyeL.position.set(-0.07, 0.79, 0.17);
    const stEyeR = new THREE.Mesh(mobEyeGeo, eyeMat);
    stEyeR.position.set(0.07, 0.79, 0.17);
    const stHornL = new THREE.Mesh(mobHornsGeo, accentMat);
    stHornL.position.set(-0.16, 0.96, -0.02);
    stHornL.rotation.set(-0.22, 0, 0.48);
    const stHornR = new THREE.Mesh(mobHornsGeo, accentMat);
    stHornR.position.set(0.16, 0.96, -0.02);
    stHornR.rotation.set(-0.22, 0, -0.48);

    const stArmLPiv = new THREE.Group();
    stArmLPiv.position.set(-0.28, 0.58, 0);
    const stPaulL = new THREE.Mesh(mobHelmCrestGeo, accentMat);
    stPaulL.rotation.z = 1.1;
    stPaulL.position.set(-0.06, 0.04, 0);
    const stArmL = new THREE.Mesh(mobArmGeo, mat);
    stArmL.position.y = -0.22;
    const stBladeL = new THREE.Mesh(mobScimitarGeo, accentMat);
    stBladeL.position.set(0, -0.46, 0.28);
    stBladeL.rotation.x = Math.PI * 0.42;
    stArmLPiv.add(stPaulL, stArmL, stBladeL);

    const stArmRPiv = new THREE.Group();
    stArmRPiv.position.set(0.28, 0.58, 0);
    const stPaulR = new THREE.Mesh(mobHelmCrestGeo, accentMat);
    stPaulR.rotation.z = -1.1;
    stPaulR.position.set(0.06, 0.04, 0);
    const stArmR = new THREE.Mesh(mobArmGeo, mat);
    stArmR.position.y = -0.22;
    const stBladeR = new THREE.Mesh(mobScimitarGeo, accentMat);
    stBladeR.position.set(0, -0.46, 0.28);
    stBladeR.rotation.x = Math.PI * 0.42;
    stArmRPiv.add(stPaulR, stArmR, stBladeR);

    stTorsoPiv.add(stFauld, stChest, stCloak, stHead, stEyeL, stEyeR, stHornL, stHornR, stArmLPiv, stArmRPiv);
    stalkerGrp.add(stLegLPiv, stLegRPiv, stTorsoPiv);
    g.add(stalkerGrp);

    // Archetype 1: Brute (Hunched Armored Coricancha Juggernaut with curved layered pauldrons, heavy greaves & Obsidian Cleaver)
    const bruteGrp = new THREE.Group();
    const brLegLPiv = new THREE.Group();
    brLegLPiv.position.set(-0.20, 0.52, 0);
    const brLegL = new THREE.Mesh(mobBruteLegGeo, lowerMat);
    brLegL.position.y = -0.24;
    brLegL.castShadow = true;
    brLegLPiv.add(brLegL);
    const brLegRPiv = new THREE.Group();
    brLegRPiv.position.set(0.20, 0.52, 0);
    const brLegR = new THREE.Mesh(mobBruteLegGeo, lowerMat);
    brLegR.position.y = -0.24;
    brLegR.castShadow = true;
    brLegRPiv.add(brLegR);

    const brTorsoPiv = new THREE.Group();
    brTorsoPiv.position.y = 0.52;
    const brBelt = new THREE.Mesh(mobWaistFauldGeo, lowerMat);
    brBelt.scale.set(1.45, 0.85, 1.25);
    brBelt.position.y = 0.08;
    const brChest = new THREE.Mesh(mobBruteTorsoGeo, mat);
    brChest.position.set(0, 0.46, 0.04);
    brChest.scale.set(1.12, 1.0, 0.94);
    brChest.castShadow = true;
    const brHead = new THREE.Mesh(mobHeadGeo, accentMat);
    brHead.scale.set(1.1, 1.0, 1.05);
    brHead.position.set(0, 0.88, 0.14);
    const brHornL = new THREE.Mesh(mobHornsGeo, accentMat);
    brHornL.scale.setScalar(1.25);
    brHornL.position.set(-0.22, 1.04, 0.12);
    brHornL.rotation.z = 0.62;
    const brHornR = new THREE.Mesh(mobHornsGeo, accentMat);
    brHornR.scale.setScalar(1.25);
    brHornR.position.set(0.22, 1.04, 0.12);
    brHornR.rotation.z = -0.62;
    const brEye = new THREE.Mesh(mobEyeGeo, eyeMat);
    brEye.scale.set(2.1, 1.05, 1);
    brEye.position.set(0, 0.89, 0.31);

    const brArmLPiv = new THREE.Group();
    brArmLPiv.position.set(-0.46, 0.68, 0.04);
    const brPaulL = new THREE.Mesh(mobBruteShoulderGeo, accentMat);
    brPaulL.scale.set(1.18, 0.82, 1.06);
    brPaulL.castShadow = true;
    const brArmL = new THREE.Mesh(mobBruteArmGeo, mat);
    brArmL.position.y = -0.32;
    brArmLPiv.add(brPaulL, brArmL);

    const brArmRPiv = new THREE.Group();
    brArmRPiv.position.set(0.46, 0.68, 0.04);
    const brPaulR = new THREE.Mesh(mobBruteShoulderGeo, accentMat);
    brPaulR.scale.set(1.18, 0.82, 1.06);
    brPaulR.castShadow = true;
    const brArmR = new THREE.Mesh(mobBruteArmGeo, mat);
    brArmR.position.y = -0.32;
    const brWeaponGrp = new THREE.Group();
    brWeaponGrp.position.set(0.06, -0.52, 0.18);
    brWeaponGrp.rotation.x = 0.55;
    const brHandle = new THREE.Mesh(mobCleaverHandleGeo, lowerMat);
    const brBlade = new THREE.Mesh(mobCleaverBladeGeo, accentMat);
    brBlade.position.set(0, 0.44, 0.10);
    brWeaponGrp.add(brHandle, brBlade);
    brArmRPiv.add(brPaulR, brArmR, brWeaponGrp);

    brTorsoPiv.add(brBelt, brChest, brHead, brHornL, brHornR, brEye, brArmLPiv, brArmRPiv);
    bruteGrp.add(brLegLPiv, brLegRPiv, brTorsoPiv);
    bruteGrp.visible = false;
    g.add(bruteGrp);

    // Archetype 2: Caster (Layered Lalibela/Xianxia Hex Acolyte with embroidered skirt, mantle, hood & halo crozier staff)
    const casterGrp = new THREE.Group();
    const caTorsoPiv = new THREE.Group();
    const caSkirt = new THREE.Mesh(mobCasterSkirtGeo, lowerMat);
    caSkirt.position.y = 0.39;
    caSkirt.castShadow = true;
    const caRobe = new THREE.Mesh(mobStalkerTorsoGeo, mat);
    caRobe.position.y = 0.82;
    caRobe.castShadow = true;
    const caMantle = new THREE.Mesh(mobCasterMantleGeo, accentMat);
    caMantle.position.y = 1.02;
    const caHood = new THREE.Mesh(mobCasterHoodGeo, mat);
    caHood.position.set(0, 1.38, -0.02);
    caHood.rotation.x = -0.16;
    const caMask = new THREE.Mesh(mobHeadGeo, accentMat);
    caMask.scale.set(0.76, 0.86, 0.72);
    caMask.position.set(0, 1.26, 0.08);
    const caEyeL = new THREE.Mesh(mobEyeGeo, eyeMat);
    caEyeL.position.set(-0.055, 1.27, 0.21);
    const caEyeR = new THREE.Mesh(mobEyeGeo, eyeMat);
    caEyeR.position.set(0.055, 1.27, 0.21);
    const caArmLPiv = new THREE.Group();
    caArmLPiv.position.set(-0.28, 1.02, 0.04);
    const caArmL = new THREE.Mesh(mobArmGeo, mat);
    caArmL.position.y = -0.22;
    caArmLPiv.add(caArmL);
    const caArmRPiv = new THREE.Group();
    caArmRPiv.position.set(0.30, 1.02, 0.08);
    const caArmR = new THREE.Mesh(mobArmGeo, mat);
    caArmR.position.y = -0.22;
    const caStaff = new THREE.Mesh(mobStaffGeo, accentMat);
    caStaff.position.set(0.06, -0.10, 0.14);
    const caRing = new THREE.Mesh(mobStaffRingGeo, accentMat);
    caRing.position.set(0.06, 0.76, 0.14);
    const caOrb = new THREE.Mesh(mobOrbGeo, eyeMat);
    caOrb.position.set(0.06, 0.76, 0.14);
    caArmRPiv.add(caArmR, caStaff, caRing, caOrb);
    caTorsoPiv.add(caSkirt, caRobe, caMantle, caHood, caMask, caEyeL, caEyeR, caArmLPiv, caArmRPiv);
    casterGrp.add(caTorsoPiv);
    casterGrp.visible = false;
    g.add(casterGrp);

    // Archetype 3: Swarmer (Segmented Chitin Drake-Wasp with curved stinger abdomen, mandibles & 4 beating translucent wings)
    const swarmerGrp = new THREE.Group();
    const swBodyPiv = new THREE.Group();
    swBodyPiv.position.y = 0.86;
    const swThorax = new THREE.Mesh(mobSwarmerThoraxGeo, mat);
    swThorax.scale.set(0.95, 0.82, 1.38);
    swThorax.castShadow = true;
    const swTail = new THREE.Mesh(mobSwarmerTailGeo, lowerMat);
    swTail.position.set(0, -0.12, -0.38);
    swTail.rotation.x = -1.18;
    const swHead = new THREE.Mesh(mobHeadGeo, accentMat);
    swHead.scale.set(0.84, 0.76, 0.88);
    swHead.position.set(0, 0.06, 0.30);
    const swMandL = new THREE.Mesh(mobMandibleGeo, accentMat);
    swMandL.position.set(-0.08, -0.04, 0.44);
    swMandL.rotation.x = Math.PI * 0.5;
    const swMandR = new THREE.Mesh(mobMandibleGeo, accentMat);
    swMandR.position.set(0.08, -0.04, 0.44);
    swMandR.rotation.x = Math.PI * 0.5;
    const swEye = new THREE.Mesh(mobEyeGeo, eyeMat);
    swEye.scale.set(1.8, 1.1, 1);
    swEye.position.set(0, 0.09, 0.44);

    const swWingLPiv = new THREE.Group();
    swWingLPiv.position.set(-0.18, 0.12, 0.04);
    const swWingL1 = new THREE.Mesh(mobSwarmerWingGeo, wingMat);
    swWingL1.position.set(-0.30, 0, 0.04);
    const swWingL2 = new THREE.Mesh(mobSwarmerWingGeo, wingMat);
    swWingL2.scale.set(0.75, 1, 0.78);
    swWingL2.position.set(-0.22, -0.02, -0.16);
    swWingLPiv.add(swWingL1, swWingL2);

    const swWingRPiv = new THREE.Group();
    swWingRPiv.position.set(0.18, 0.12, 0.04);
    const swWingR1 = new THREE.Mesh(mobSwarmerWingGeo, wingMat);
    swWingR1.position.set(0.30, 0, 0.04);
    const swWingR2 = new THREE.Mesh(mobSwarmerWingGeo, wingMat);
    swWingR2.scale.set(0.75, 1, 0.78);
    swWingR2.position.set(0.22, -0.02, -0.16);
    swWingRPiv.add(swWingR1, swWingR2);

    swBodyPiv.add(swThorax, swTail, swHead, swMandL, swMandR, swEye, swWingLPiv, swWingRPiv);
    swarmerGrp.add(swBodyPiv);
    swarmerGrp.visible = false;
    g.add(swarmerGrp);

    g.visible = false;
    entityGroup.add(g);
    mobPool.push({
      group: g,
      lowerMat,
      mat,
      accentMat,
      eyeMat,
      variants: { stalker: stalkerGrp, brute: bruteGrp, caster: casterGrp, swarmer: swarmerGrp },
      anim: {
        stalker: { legL: stLegLPiv, legR: stLegRPiv, torso: stTorsoPiv, armL: stArmLPiv, armR: stArmRPiv, cloak: stCloak },
        brute: { legL: brLegLPiv, legR: brLegRPiv, torso: brTorsoPiv, armL: brArmLPiv, armR: brArmRPiv },
        caster: { torso: caTorsoPiv, armL: caArmLPiv, armR: caArmRPiv, ring: caRing, orb: caOrb },
        swarmer: { body: swBodyPiv, wingL: swWingLPiv, wingR: swWingRPiv, tail: swTail },
      },
    });
  }

  // Pooled 3D Sculpted Xianxia/Wuxia Weapon & Qi Projectiles (10 bespoke multi-part rigs!)
  const projPool = [];
  for (let i = 0; i < MAX_PROJ_MESHES; i++) {
    projPool.push(buildSculptedProjectileSlot(entityGroup));
  }

  // Pooled Curved 3D Melee Slash Arcs locked 1:1 to (wx, wy, wz)
  const slashGeo = new THREE.RingGeometry(0.85, 1.45, 18, 1, -Math.PI * 0.36, Math.PI * 0.72);
  slashGeo.rotateX(-Math.PI * 0.5);
  const slashPool = [];
  for (let i = 0; i < MAX_SLASH_ARCS; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color: 0xffe4b5,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const mesh = new THREE.Mesh(slashGeo, mat);
    mesh.visible = false;
    entityGroup.add(mesh);
    slashPool.push({ mesh, mat });
  }

  // Physically Grounded 3-Value Directional Lighting + Real 38° Top-Left Cast Shadows
  const hemi = new THREE.HemisphereLight(0x6e85ad, 0x242b3a, 1.15);
  scene.add(hemi);

  const moonDir = new THREE.DirectionalLight(0xfff2d6, 2.8);
  moonDir.position.set(-14, 24, -10);
  moonDir.castShadow = true;
  moonDir.shadow.mapSize.set(shadowSize, shadowSize);
  moonDir.shadow.camera.near = 2;
  moonDir.shadow.camera.far = 82;
  moonDir.shadow.camera.left = -26;
  moonDir.shadow.camera.right = 26;
  moonDir.shadow.camera.top = 26;
  moonDir.shadow.camera.bottom = -26;
  moonDir.shadow.bias = -0.0012;
  moonDir.shadow.normalBias = 0.04;
  scene.add(moonDir);
  scene.add(moonDir.target);

  const brazierNW = new THREE.PointLight(brazierArch.bounceLight.hex, 15.0, 22, 1.42);
  const brazierNE = new THREE.PointLight(brazierArch.bounceLight.hex, 16.0, 22, 1.42);
  scene.add(brazierNW, brazierNE);

  const heroLight = new THREE.PointLight(LIGHT_ARCHETYPES.lantern_warm.bounceLight.hex, 3.6, 20, 1.25);
  scene.add(heroLight);

  const bossLight = new THREE.PointLight(LIGHT_ARCHETYPES.magic_fire.bounceLight.hex, 0, 22, 1.25);
  scene.add(bossLight);

  const projLights = [];
  for (let i = 0; i < MAX_PROJ_LIGHTS; i++) {
    const pl = new THREE.PointLight(LIGHT_ARCHETYPES.magic_cryo.bounceLight.hex, 0, 12, 1.55);
    scene.add(pl);
    projLights.push(pl);
  }

  let layoutKey = '';
  let lastBiomeId = '';
  const grassSeedX = new Float32Array(MAX_GRASS_BLADES);
  const grassSeedZ = new Float32Array(MAX_GRASS_BLADES);
  let activeGrassCount = 0;

  function syncLayout(fx, fy, fw, fh, biomeId) {
    const key = `${fx | 0}:${fy | 0}:${fw | 0}:${fh | 0}:${biomeId}`;
    if (key === layoutKey) return;
    layoutKey = key;

    const pal = BIOME_3D_PALETTES[biomeId] || BIOME_3D_PALETTES.obsidian_courtyard;
    const bible = getBiomeArtBible(biomeId);
    const bArch = getLightArchetype(pal.brazierArchetype);
    const w3 = Math.max(4, fw * WORLD_SCALE);
    const d3 = Math.max(4, fh * WORLD_SCALE);
    const repX = Math.max(3, Math.round(w3 / 4.8));
    const repY = Math.max(3, Math.round(d3 / 4.8));

    if (lastBiomeId !== biomeId) {
      lastBiomeId = biomeId;
      scene.background.setHex(pal.fogHex);
      scene.fog.color.setHex(pal.fogHex);
      scene.fog.density = pal.fogDensity;
      const paintedFloorTex = getBiomePaintedAlbedoTexture(biomeId, ascii.renderer, repX, repY);
      if (paintedFloorTex && !_customPbrState.textureSet) {
        floorMat.map = paintedFloorTex;
        floorMat.color.setHex(bible.restTintHex || 0x7c8ea8);
        floorMat.color.multiplyScalar(0.84);
        floorMat.roughness = bible.floorRoughness ?? 0.88;
        floorMat.envMapIntensity = bible.floorEnvIntensity ?? 0.32;
        floorMat.needsUpdate = true;
      } else {
        floorMat.color.setHex(pal.stoneHex);
      }
      tileMat.color.setHex(pal.stoneHiHex);
      wallMat.color.setHex(pal.wallHex);
      trimMat.color.setHex(pal.trimHex);
      runeMat.color.setHex(pal.accentHex);
      moonDir.color.setHex(pal.moonHex);
      hemi.color.setHex(pal.hemiSkyHex);
      hemi.groundColor.setHex(pal.hemiGroundHex);
      brazierNW.color.setHex(bArch.bounceLight.hex);
      brazierNE.color.setHex(bArch.bounceLight.hex);
      foliageMat.color.setHex(pal.foliageHex);
      poolMat.uniforms.uBaseColor.value.setHex(pal.poolHex);
      poolMat.uniforms.uGlowColor.value.setHex(pal.poolEmissive);
      // Activate authentic engineered pillar orders for the current biome (zero per-frame allocs)
      const biomeOrders = BIOME_PILLAR_ORDER_MAP[biomeId] || BIOME_PILLAR_ORDER_MAP.obsidian_courtyard;
      for (let oi = 0; oi < obsOrderVariants.length; oi++) {
        const activeOrd = biomeOrders[oi % biomeOrders.length];
        const vMap = obsOrderVariants[oi];
        for (const k in vMap) {
          vMap[k].visible = (k === activeOrd);
        }
      }
    }

    const cx = (fx + fw * 0.5) * WORLD_SCALE;
    const cz = (fy + fh * 0.5) * WORLD_SCALE;

    deckMesh.scale.set(w3, 2.2, d3);
    deckMesh.position.set(cx, -1.1, cz);
    if (floorMat.map) floorMat.map.repeat.set(repX, repY);
    if (floorMat.normalMap) floorMat.normalMap.repeat.set(repX, repY);
    if (floorMat.roughnessMap) floorMat.roughnessMap.repeat.set(repX, repY);
    if (floorMat.aoMap) floorMat.aoMap.repeat.set(repX, repY);

    wallNorth.scale.set(w3 + 1.6, 1, 1);
    wallNorth.position.set(cx, 1.5, fy * WORLD_SCALE - 0.45);
    wallNorthTrim.scale.set(w3 + 1.9, 1, 1);
    wallNorthTrim.position.set(cx, 3.04, fy * WORLD_SCALE - 0.45);

    wallWest.scale.set(1, 1, d3 + 1.2);
    wallWest.position.set(fx * WORLD_SCALE - 0.45, 1.18, cz);
    wallWestTrim.scale.set(1, 1, d3 + 1.4);
    wallWestTrim.position.set(fx * WORLD_SCALE - 0.45, 2.40, cz);

    wallEast.scale.set(1, 1, d3 + 1.2);
    wallEast.position.set((fx + fw) * WORLD_SCALE + 0.45, 1.18, cz);
    wallEastTrim.scale.set(1, 1, d3 + 1.4);
    wallEastTrim.position.set((fx + fw) * WORLD_SCALE + 0.45, 2.40, cz);

    wallSouth.scale.set(w3 + 1.4, 1, 1);
    wallSouth.position.set(cx, 0.21, (fy + fh) * WORLD_SCALE + 0.30);
    southFenceRail.scale.set(w3 + 0.8, 1, 1);
    southFenceRail.position.set(cx, 0.92, (fy + fh) * WORLD_SCALE + 0.30);

    for (let pi = 0; pi < MAX_SOUTH_FENCE_POSTS; pi++) {
      const frac = (pi + 0.5) / MAX_SOUTH_FENCE_POSTS;
      _dummy.position.set(fx * WORLD_SCALE + frac * w3, 0.68, (fy + fh) * WORLD_SCALE + 0.30);
      _dummy.rotation.set(0, Math.PI * 0.25, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      southPostMesh.setMatrixAt(pi, _dummy.matrix);
    }
    southPostMesh.instanceMatrix.needsUpdate = true;

    for (let i = 0; i < northButtresses.length; i++) {
      const frac = (i + 0.5) / northButtresses.length;
      const bx = fx * WORLD_SCALE + frac * w3;
      northButtresses[i].position.set(bx, 1.82, fy * WORLD_SCALE - 0.12);
      if (i < northArches.length) {
        const nextFrac = (i + 1.5) / northButtresses.length;
        const ax = fx * WORLD_SCALE + ((frac + nextFrac) * 0.5) * w3;
        const archSpan = Math.max(1.2, (w3 / northButtresses.length) * 0.36);
        northArches[i].position.set(ax, 1.65, fy * WORLD_SCALE + 0.04);
        northArches[i].scale.set(archSpan, 1.0, 1.0);
      }
    }

    let sp = 0;
    const halfSide = MAX_SIDE_PILASTERS / 2;
    for (let s = 0; s < halfSide; s++) {
      const sz = fy * WORLD_SCALE + ((s + 0.5) / halfSide) * d3;
      _dummy.position.set(fx * WORLD_SCALE - 0.18, 1.38, sz);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      sidePilasterMesh.setMatrixAt(sp++, _dummy.matrix);

      _dummy.position.set((fx + fw) * WORLD_SCALE + 0.18, 1.38, sz);
      _dummy.updateMatrix();
      sidePilasterMesh.setMatrixAt(sp++, _dummy.matrix);
    }
    sidePilasterMesh.instanceMatrix.needsUpdate = true;

    cornerPillars[0].position.set(fx * WORLD_SCALE - 0.2, 0, fy * WORLD_SCALE - 0.2);
    cornerPillars[1].position.set((fx + fw) * WORLD_SCALE + 0.2, 0, fy * WORLD_SCALE - 0.2);
    cornerPillars[2].position.set(fx * WORLD_SCALE - 0.2, 0, (fy + fh) * WORLD_SCALE + 0.2);
    cornerPillars[3].position.set((fx + fw) * WORLD_SCALE + 0.2, 0, (fy + fh) * WORLD_SCALE + 0.2);

    guardStatueW.position.set(fx * WORLD_SCALE + 2.3, 0, fy * WORLD_SCALE + 0.55);
    guardStatueE.position.set((fx + fw) * WORLD_SCALE - 2.3, 0, fy * WORLD_SCALE + 0.55);

    // Position Biome-Specific Historical/Xianxia Monumental North Landmark
    const activeLandmarkKey = biomeLandmarks[biomeId] ? biomeId : 'obsidian_courtyard';
    for (const lmKey of Object.keys(biomeLandmarks)) {
      const lm = biomeLandmarks[lmKey];
      lm.visible = lmKey === activeLandmarkKey;
      lm.position.set(cx, 0.02, fy * WORLD_SCALE + 0.25);
    }

    // Position 4 Xianxia Floating Sword Peaks hovering beyond outer chasm ledges
    const peakOffsets = [
      { x: fx * WORLD_SCALE - 5.2, y: 1.6, z: fy * WORLD_SCALE + d3 * 0.26 },
      { x: (fx + fw) * WORLD_SCALE + 5.2, y: 2.1, z: fy * WORLD_SCALE + d3 * 0.24 },
      { x: cx - w3 * 0.34, y: 3.1, z: fy * WORLD_SCALE - 6.2 },
      { x: cx + w3 * 0.34, y: 2.8, z: fy * WORLD_SCALE - 5.8 },
    ];
    for (let fp = 0; fp < floatingPeaks.length; fp++) {
      floatingPeaks[fp].position.set(peakOffsets[fp].x, peakOffsets[fp].y, peakOffsets[fp].z);
    }

    // Position volumetric fBM Qi Cloud Sea mist planes framing chasm edges
    arenaMistMat.uniforms.uTint.value.setHex(pal.hemiSkyHex || 0x526b91);
    arenaMistPlanes[0].position.set(cx, -0.85, fy * WORLD_SCALE - 3.6);
    arenaMistPlanes[1].position.set(fx * WORLD_SCALE - 4.2, -0.95, cz);
    arenaMistPlanes[2].position.set((fx + fw) * WORLD_SCALE + 4.2, -0.95, cz);

    const ringScale = Math.max(0.82, Math.min(1.30, Math.min(w3, d3) * 0.058));
    sanctuaryPlinth.position.set(cx, 0.0, cz);
    sanctuaryPlinth.scale.set(ringScale, 1, ringScale);
    oathRingOuter.position.set(cx, 0.106, cz);
    oathRingOuter.scale.setScalar(ringScale);
    oathRingInner.position.set(cx, 0.152, cz);
    oathRingInner.scale.setScalar(ringScale);

    // Asymmetric recessed rain pools (unique shapes/seeds — never 3 identical ovals!)
    const showPools = pal.hasPools || biomeId === 'obsidian_courtyard' || biomeId === 'astral_sanctum';
    pools[0].visible = showPools;
    pools[1].visible = showPools && w3 > 10;
    pools[2].visible = false;
    pools[0].position.set(cx - w3 * 0.24, 0.052, cz - d3 * 0.22);
    pools[1].position.set(cx + w3 * 0.26, 0.052, cz + d3 * 0.16);
    pools[2].position.set(cx - w3 * 0.18, 0.052, cz + d3 * 0.26);

    let fi = 0;
    const cols = Math.max(4, Math.min(18, Math.round(w3 / 1.94)));
    const rows = Math.max(4, Math.min(14, Math.round(d3 / 1.72)));
    const tileScaleX = (w3 - 0.5) / (cols * 1.94);
    const tileScaleZ = (d3 - 0.5) / (rows * 1.72);
    for (let rz = 0; rz < rows && fi < MAX_FLAGSTONES; rz++) {
      for (let cxI = 0; cxI < cols && fi < MAX_FLAGSTONES; cxI++) {
        const h = hash2(cxI, rz, 41 + biomeId.length);
        const tx = fx * WORLD_SCALE + ((cxI + 0.5) / cols) * w3;
        const tz = fy * WORLD_SCALE + ((rz + 0.5) / rows) * d3;
        _dummy.position.set(tx, 0.008 + (h - 0.5) * 0.012, tz);
        _dummy.rotation.set(0, (h - 0.5) * 0.015, 0);
        _dummy.scale.set(tileScaleX * (0.97 + h * 0.03), 1, tileScaleZ * (0.97 + h * 0.03));
        _dummy.updateMatrix();
        flagMesh.setMatrixAt(fi, _dummy.matrix);
        const shade = 0.74 + h * 0.26;
        _tmpColor.setRGB(shade, shade, shade * 1.03);
        flagMesh.setColorAt(fi, _tmpColor);
        fi++;
      }
    }
    flagMesh.count = fi;
    flagMesh.instanceMatrix.needsUpdate = true;
    if (flagMesh.instanceColor) flagMesh.instanceColor.needsUpdate = true;

    // Scatter organic weathered flagstones naturally across arena courtyard & wall perimeter (breaks flat box plane!)
    let ap = 0;
    for (let pi = 0; pi < MAX_ARENA_PAVERS; pi++) {
      const h1 = hash2(pi, 11, 47 + biomeId.length);
      const h2 = hash2(pi, 23, 59 + biomeId.length);
      const h3 = hash2(pi, 31, 71);
      const px = fx * WORLD_SCALE + 0.8 + h1 * Math.max(2, w3 - 1.6);
      const pz = fy * WORLD_SCALE + 0.8 + h2 * Math.max(2, d3 - 1.6);
      if (Math.hypot(px - cx, pz - cz) < 4.1) continue;
      _dummy.position.set(px, 0.010 + (h3 - 0.5) * 0.014, pz);
      _dummy.rotation.set((h3 - 0.5) * 0.04, h1 * Math.PI * 2, (h2 - 0.5) * 0.04);
      _dummy.scale.set(0.75 + h3 * 0.85, 0.7 + (pi % 3) * 0.25, 0.70 + h2 * 0.82);
      _dummy.updateMatrix();
      arenaPaverMesh.setMatrixAt(ap++, _dummy.matrix);
    }
    arenaPaverMesh.count = ap;
    arenaPaverMesh.instanceMatrix.needsUpdate = true;

    // Weathered wall-base talus boulders & chipped masonry debris hugging North/West/East edges
    let ar = 0;
    for (let ri = 0; ri < MAX_ARENA_RUBBLE; ri++) {
      const h1 = hash2(ri, 5, 83);
      const h2 = hash2(ri, 17, 97);
      const side = ri % 3;
      let rx = cx;
      let rz = cz;
      if (side === 0) {
        rx = fx * WORLD_SCALE + 0.6 + h1 * Math.max(1.5, w3 - 1.2);
        rz = fy * WORLD_SCALE + 0.25 + h2 * 0.65;
      } else if (side === 1) {
        rx = fx * WORLD_SCALE + 0.22 + h2 * 0.60;
        rz = fy * WORLD_SCALE + 0.6 + h1 * Math.max(1.5, d3 - 1.2);
      } else {
        rx = (fx + fw) * WORLD_SCALE - 0.22 - h2 * 0.60;
        rz = fy * WORLD_SCALE + 0.6 + h1 * Math.max(1.5, d3 - 1.2);
      }
      _dummy.position.set(rx, 0.14 + h2 * 0.16, rz);
      _dummy.rotation.set(h1 * 1.4, h2 * Math.PI * 2, h1 * 0.8);
      const rs = 0.62 + h1 * 0.95;
      _dummy.scale.set(rs * 1.25, rs * 0.72, rs);
      _dummy.updateMatrix();
      arenaRubbleMesh.setMatrixAt(ar++, _dummy.matrix);
    }
    arenaRubbleMesh.count = ar;
    arenaRubbleMesh.instanceMatrix.needsUpdate = true;

    // Irregular stone coping pebbles rimming active liquid pools so pools nest organically into sanctuary floor
    let ps = 0;
    for (let pk = 0; pk < 2; pk++) {
      if (!pools[pk].visible) continue;
      const spec = poolSpecs[pk];
      const pPos = pools[pk].position;
      const countPerPool = 18;
      for (let si = 0; si < countPerPool && ps < MAX_POOL_STONES; si++) {
        const h = hash2(si, pk + 3, 131);
        const a = (si / countPerPool) * Math.PI * 2 + h * 0.18;
        const lx = Math.cos(a) * spec.w * 0.38;
        const lz = Math.sin(a) * spec.h * 0.38;
        const cosR = Math.cos(spec.rotZ);
        const sinR = Math.sin(spec.rotZ);
        _dummy.position.set(
          pPos.x + lx * cosR - lz * sinR,
          0.03 + h * 0.03,
          pPos.z + lx * sinR + lz * cosR
        );
        _dummy.rotation.set(h * 0.6, a, h * 0.4);
        _dummy.scale.set(0.75 + h * 0.7, 0.38 + h * 0.24, 0.7 + h * 0.6);
        _dummy.updateMatrix();
        poolStoneMesh.setMatrixAt(ps++, _dummy.matrix);
      }
    }
    poolStoneMesh.count = ps;
    poolStoneMesh.instanceMatrix.needsUpdate = true;

    let si = 0;
    for (let i = 0; i < MAX_ABYSS_SPIRES; i++) {
      const a = (i / MAX_ABYSS_SPIRES) * Math.PI * 2;
      const dist = Math.max(w3, d3) * 0.62 + hash2(i, 7, 13) * 6.5;
      _dummy.position.set(cx + Math.cos(a) * dist, -5.5 + hash2(i, 11, 29) * 3.8, cz + Math.sin(a) * dist);
      _dummy.rotation.set(0, a, 0);
      const sc = 0.75 + hash2(i, 3, 5) * 1.15;
      _dummy.scale.set(sc, sc * 1.25, sc);
      _dummy.updateMatrix();
      spireMesh.setMatrixAt(si++, _dummy.matrix);
    }
    spireMesh.instanceMatrix.needsUpdate = true;

    for (let ci = 0; ci < MAX_CLIFF_CRAGS; ci++) {
      const a = (ci / MAX_CLIFF_CRAGS) * Math.PI * 2;
      const rx = w3 * 0.54 + 1.6 + hash2(ci, 5, 19) * 2.4;
      const rz = d3 * 0.54 + 1.6 + hash2(ci, 9, 31) * 2.4;
      _dummy.position.set(cx + Math.cos(a) * rx, -1.35 + hash2(ci, 13, 41) * 1.1, cz + Math.sin(a) * rz);
      _dummy.rotation.set(hash2(ci, 1, 3) * 0.5, a, hash2(ci, 2, 7) * 0.5);
      const sc = 0.85 + hash2(ci, 7, 23) * 0.95;
      _dummy.scale.set(sc * 1.35, sc * 1.6, sc * 1.15);
      _dummy.updateMatrix();
      cliffCragMesh.setMatrixAt(ci, _dummy.matrix);
    }
    cliffCragMesh.instanceMatrix.needsUpdate = true;

    chasmViaductW.position.set(fx * WORLD_SCALE - 4.8, -5.2, cz);
    chasmViaductE.position.set((fx + fw) * WORLD_SCALE + 4.8, -5.2, cz);
    chasmViaductN.position.set(cx, -2.4, fy * WORLD_SCALE - 5.4);

    for (let ti = 0; ti < perimTrees.length; ti++) {
      const spec = perimTreeOffsets[ti];
      const tr = perimTrees[ti];
      if (spec.side === 'W') {
        tr.position.set(fx * WORLD_SCALE - 1.85, 0.05, fy * WORLD_SCALE + spec.frac * d3);
      } else if (spec.side === 'E') {
        tr.position.set((fx + fw) * WORLD_SCALE + 1.85, 0.05, fy * WORLD_SCALE + spec.frac * d3);
      } else {
        tr.position.set(fx * WORLD_SCALE + spec.frac * w3, 0.05, fy * WORLD_SCALE - 1.75);
      }
      tr.visible = Boolean(pal.hasFoliage);
    }

    activeGrassCount = 0;
    const showOvergrowth = biomeId === 'briar_abyss' || biomeId === 'obsidian_courtyard';
    if (showOvergrowth) {
      const maxClumps = biomeId === 'obsidian_courtyard' ? 24 : MAX_GRASS_BLADES;
      for (let gi = 0; gi < maxClumps; gi++) {
        const h1 = hash2(gi, 3, 89);
        const h2 = hash2(gi, 17, 97);
        // Perimeter-biased masonry crevice moss (keeps central combat lanes wide open per ECO-E2!)
        const edgeBand = biomeId === 'obsidian_courtyard' ? (gi % 2 === 0 ? 0.14 : 0.86) + (h1 - 0.5) * 0.12 : h1;
        const gx = fx * WORLD_SCALE + 0.65 + edgeBand * Math.max(2, w3 - 1.3);
        const gz = fy * WORLD_SCALE + 0.65 + h2 * Math.max(2, d3 - 1.3);
        if (Math.hypot(gx - cx, gz - cz) < 4.6) continue;
        grassSeedX[activeGrassCount] = gx;
        grassSeedZ[activeGrassCount] = gz;
        activeGrassCount++;
      }
    }
    grassMesh.visible = showOvergrowth;
    grassMesh.count = activeGrassCount;

    brazierNW.position.set(fx * WORLD_SCALE + 1.4, 3.85, fy * WORLD_SCALE + 1.4);
    brazierNE.position.set((fx + fw) * WORLD_SCALE - 1.4, 3.85, fy * WORLD_SCALE + 1.4);

    moonDir.target.position.set(cx, 0, cz);
    moonDir.position.set(cx - 8, 28, cz - 8);
  }

  function wrapRigAnchor(rig) {
    const anchor = new THREE.Group();
    anchor.add(rig.rootGroup);
    entityGroup.add(anchor);
    return { rig, anchor, loco: createGrounded3dLocoState() };
  }

  function getOrBuildHeroRig(heroElem, heroGender) {
    const key = `${heroGender || 'm'}:${heroElem || 'physical'}`;
    if (key === activeHeroKey && activeHeroRig) return activeHeroRig;
    if (activeHeroRig?.anchor) activeHeroRig.anchor.visible = false;
    let entry = heroRigCache.get(key);
    if (!entry) {
      const recipe = resolveHeroRecipe(heroElem, heroGender);
      if (recipe) {
        try {
          const rig = buildCharacterRigFromRecipe(recipe);
          if (rig?.rootGroup) {
            enforceSolidActorMeshOpacity(rig.rootGroup);
            enableRigShadows(rig);
            entry = wrapRigAnchor(rig);
          }
        } catch (_) {
          entry = null;
        }
      }
      if (entry) heroRigCache.set(key, entry);
    }
    activeHeroKey = key;
    activeHeroRig = entry || null;
    if (activeHeroRig?.anchor) activeHeroRig.anchor.visible = true;
    return activeHeroRig;
  }

  function getOrBuildBossRig(bossNameOrId) {
    const key = resolveBossRecipeId(bossNameOrId);
    if (!key) {
      if (activeBossRig?.anchor) activeBossRig.anchor.visible = false;
      activeBossKey = '';
      activeBossRig = null;
      return null;
    }
    if (key === activeBossKey && activeBossRig) return activeBossRig;
    if (activeBossRig?.anchor) activeBossRig.anchor.visible = false;
    let entry = bossRigCache.get(key);
    if (!entry) {
      const recipe = _forgeRecipeById.get(key);
      if (recipe) {
        try {
          const rig = buildCharacterRigFromRecipe(recipe);
          if (rig?.rootGroup) {
            enforceSolidActorMeshOpacity(rig.rootGroup);
            enableRigShadows(rig);
            entry = wrapRigAnchor(rig);
          }
        } catch (_) {
          entry = null;
        }
      }
      if (entry) bossRigCache.set(key, entry);
    }
    activeBossKey = key;
    activeBossRig = entry || null;
    if (activeBossRig?.anchor) activeBossRig.anchor.visible = true;
    return activeBossRig;
  }

  function getOrBuildNpcRig(npcId) {
    const recipeId = String(npcId).toLowerCase().includes('sahra')
      ? 'forge_starweaver_astral'
      : 'forge_librarian_sage';
    let entry = npcRigCache.get(recipeId);
    if (!entry) {
      const recipe = _forgeRecipeById.get(recipeId);
      if (recipe) {
        try {
          const rig = buildCharacterRigFromRecipe(recipe);
          if (rig?.rootGroup) {
            enforceSolidActorMeshOpacity(rig.rootGroup);
            enableRigShadows(rig);
            entry = wrapRigAnchor(rig);
          }
        } catch (_) {
          entry = null;
        }
      }
      if (entry) npcRigCache.set(recipeId, entry);
    }
    return entry || null;
  }

  const glbAnchors = {
    hero: new THREE.Group(),
    boss: new THREE.Group(),
    prop: new THREE.Group(),
  };
  const appliedGlbVersions = { hero: -1, boss: -1, prop: -1 };
  entityGroup.add(glbAnchors.hero, glbAnchors.boss, glbAnchors.prop);

  function syncCustomPbrOverrides(pal) {
    if (appliedPbrVersion === _customPbrState.version) return;
    appliedPbrVersion = _customPbrState.version;
    const tSet = _customPbrState.textureSet;
    const applyFloor = Boolean(tSet && (_customPbrState.target === 'floor' || _customPbrState.target === 'both'));
    const applyWall = Boolean(tSet && (_customPbrState.target === 'wall' || _customPbrState.target === 'both'));

    if (applyFloor) {
      floorMat.map = tSet.map || defaultMaterialMaps.floor.map;
      floorMat.normalMap = tSet.normalMap || defaultMaterialMaps.floor.normalMap;
      floorMat.roughnessMap = tSet.roughnessMap || defaultMaterialMaps.floor.roughnessMap;
      floorMat.aoMap = tSet.aoMap || defaultMaterialMaps.floor.aoMap;
      tileMat.map = tSet.map || defaultMaterialMaps.tile.map;
      tileMat.normalMap = tSet.normalMap || defaultMaterialMaps.tile.normalMap;
      tileMat.roughnessMap = tSet.roughnessMap || defaultMaterialMaps.tile.roughnessMap;
      tileMat.aoMap = tSet.aoMap || defaultMaterialMaps.tile.aoMap;
      floorMat.color.setHex(0x909eb4);
      tileMat.color.setHex(0xe2e8f0);
    } else {
      floorMat.map = defaultMaterialMaps.floor.map;
      floorMat.normalMap = defaultMaterialMaps.floor.normalMap;
      floorMat.roughnessMap = defaultMaterialMaps.floor.roughnessMap;
      floorMat.aoMap = defaultMaterialMaps.floor.aoMap;
      tileMat.map = defaultMaterialMaps.tile.map;
      tileMat.normalMap = defaultMaterialMaps.tile.normalMap;
      tileMat.roughnessMap = defaultMaterialMaps.tile.roughnessMap;
      tileMat.aoMap = defaultMaterialMaps.tile.aoMap;
      if (pal) {
        floorMat.color.setHex(pal.stoneHex);
        tileMat.color.setHex(pal.stoneHiHex);
      }
    }
    floorMat.needsUpdate = true;
    tileMat.needsUpdate = true;

    if (applyWall) {
      wallMat.map = tSet.map || defaultMaterialMaps.wall.map;
      wallMat.normalMap = tSet.normalMap || defaultMaterialMaps.wall.normalMap;
      wallMat.roughnessMap = tSet.roughnessMap || defaultMaterialMaps.wall.roughnessMap;
      wallMat.aoMap = tSet.aoMap || defaultMaterialMaps.wall.aoMap;
      wallMat.color.setHex(0xb8c4d4);
    } else {
      wallMat.map = defaultMaterialMaps.wall.map;
      wallMat.normalMap = defaultMaterialMaps.wall.normalMap;
      wallMat.roughnessMap = defaultMaterialMaps.wall.roughnessMap;
      wallMat.aoMap = defaultMaterialMaps.wall.aoMap;
      if (pal) {
        wallMat.color.setHex(pal.wallHex);
      }
    }
    wallMat.needsUpdate = true;
  }

  function syncGlbAnchorSlot(role) {
    const slot = _glbOverrideState[role];
    const anchor = glbAnchors[role];
    if (appliedGlbVersions[role] !== slot.version) {
      appliedGlbVersions[role] = slot.version;
      while (anchor.children.length > 0) {
        anchor.remove(anchor.children[0]);
      }
      if (slot.asset?.rootGroup) {
        anchor.add(slot.asset.rootGroup);
      }
    }
    return slot.asset ? { slot, anchor } : null;
  }

  function hideAllEntities() {
    if (activeHeroRig?.anchor) activeHeroRig.anchor.visible = false;
    if (activeBossRig?.anchor) activeBossRig.anchor.visible = false;
    glbAnchors.hero.visible = false;
    glbAnchors.boss.visible = false;
    glbAnchors.prop.visible = false;
    for (const entry of npcRigCache.values()) { if (entry?.anchor) entry.anchor.visible = false; }
    for (let i = 0; i < mobPool.length; i++) mobPool[i].group.visible = false;
    for (let i = 0; i < projPool.length; i++) projPool[i].group.visible = false;
    for (let i = 0; i < slashPool.length; i++) slashPool[i].mesh.visible = false;
  }

  function updateFrame(opts) {
    const viewW = Math.max(320, Number(opts.viewW) || 1280);
    const viewH = Math.max(240, Number(opts.viewH) || 760);
    const camX = Number(opts.camX) || 0;
    const camY = Number(opts.camY) || 0;
    const tick = Number(opts.tick) || 0;
    const t = tick / 60;
    const cueZoom = Math.max(0.6, Math.min(2.0, Number(opts.cueZoom) || 1));

    const biomeId = opts.biomeId || 'obsidian_courtyard';
    const pal = BIOME_3D_PALETTES[biomeId] || BIOME_3D_PALETTES.obsidian_courtyard;
    const fx = Number.isFinite(opts.fx) ? opts.fx : 0;
    const fy = Number.isFinite(opts.fy) ? opts.fy : 0;
    const fw = Math.max(400, Number(opts.fw) || viewW);
    const fh = Math.max(300, Number(opts.fh) || (viewH / FLOOR_SQUASH));

    syncLayout(fx, fy, fw, fh, biomeId);

    // Choose camera: Cinematic Perspective Cutscene Camera vs Exact 38° Orthographic Camera
    // Supports Kojima-style continuous glide (`cutsceneCam.blendToOrtho`: 0 -> 1) straight into
    // the exact 38° orthographic live gameplay camera pose with zero snap cut.
    const orthoTargetX = (camX + viewW * 0.5) * WORLD_SCALE;
    const orthoTargetZ = ((camY + viewH * 0.5) / FLOOR_SQUASH) * WORLD_SCALE;
    const orthoDist = 50;
    const orthoPosY = orthoDist * FLOOR_SQUASH;
    const orthoPosZ = orthoTargetZ + orthoDist * HEIGHT_SCALE;

    let activeCam = orthoCam;
    if (opts.cutsceneCam && opts.cutsceneCam.active) {
      const cc = opts.cutsceneCam;
      const handoffBlend = Math.max(0, Math.min(1, Number(cc.blendToOrtho) || 0));
      if (handoffBlend >= 0.995) {
        const halfW = (viewW * 0.5 * WORLD_SCALE) / cueZoom;
        const halfH = (viewH * 0.5 * WORLD_SCALE) / cueZoom;
        orthoCam.left = -halfW;
        orthoCam.right = halfW;
        orthoCam.top = halfH;
        orthoCam.bottom = -halfH;
        orthoCam.updateProjectionMatrix();
        orthoCam.position.set(orthoTargetX, orthoPosY, orthoPosZ);
        orthoCam.lookAt(orthoTargetX, 0, orthoTargetZ);
        activeCam = orthoCam;
      } else {
        const ease = handoffBlend * handoffBlend * (3 - 2 * handoffBlend);
        const startPosX = (Number(cc.posX) || (fx + fw * 0.5)) * WORLD_SCALE;
        const startPosY = Math.max(0.6, (Number(cc.posZ) || 140) * WORLD_SCALE);
        const startPosZ = (Number(cc.posY) || (fy + fh * 0.5 + 320)) * WORLD_SCALE;
        const startLookX = (Number(cc.lookX) || (fx + fw * 0.5)) * WORLD_SCALE;
        const startLookY = Math.max(0.2, (Number(cc.lookZ) || 75) * WORLD_SCALE);
        const startLookZ = (Number(cc.lookY) || (fy + fh * 0.5)) * WORLD_SCALE;
        const baseFov = Number(cc.fov) || 40;
        cineCam.aspect = viewW / Math.max(1, viewH);
        // Narrow FOV subtly as handoff approaches orthographic projection to eliminate jump on switch
        cineCam.fov = baseFov + (26 - baseFov) * ease;
        cineCam.updateProjectionMatrix();
        cineCam.position.set(
          startPosX + (orthoTargetX - startPosX) * ease,
          startPosY + (orthoPosY * 0.55 - startPosY) * ease,
          startPosZ + (orthoPosZ * 0.62 - startPosZ) * ease
        );
        cineCam.lookAt(
          startLookX + (orthoTargetX - startLookX) * ease,
          startLookY * (1 - ease),
          startLookZ + (orthoTargetZ - startLookZ) * ease
        );
        activeCam = cineCam;
      }
    } else {
      const halfW = (viewW * 0.5 * WORLD_SCALE) / cueZoom;
      const halfH = (viewH * 0.5 * WORLD_SCALE) / cueZoom;
      orthoCam.left = -halfW;
      orthoCam.right = halfW;
      orthoCam.top = halfH;
      orthoCam.bottom = -halfH;
      orthoCam.updateProjectionMatrix();

      orthoCam.position.set(orthoTargetX, orthoPosY, orthoPosZ);
      orthoCam.lookAt(orthoTargetX, 0, orthoTargetZ);
    }

    // Sync wall sconce GLSL flames
    for (let i = 0; i < wallSconceFlames.length; i++) {
      wallSconceFlames[i].uniforms.uTime.value = t;
    }

    // Sync pooled obstacle pillars + GLSL fire plumes (cap active point lights to 4 nearest to camera center)
    const obs = opts.obstacles || null;
    const _nearestObs = [];
    for (let i = 0; i < MAX_OBS_PILLARS; i++) {
      const ob = obs && i < obs.length ? obs[i] : null;
      const pGrp = obsPool[i];
      if (!ob) {
        pGrp.visible = false;
        if (i < obsPointLights.length) obsPointLights[i].intensity = 0;
        continue;
      }
      pGrp.visible = true;
      const ox = ob.x * WORLD_SCALE;
      const oz = ob.y * WORLD_SCALE;
      pGrp.position.set(ox, 0, oz);
      const rScale = resolveUnified3dEntityScale('pillar', '', ob.r || ob.radius || 26);
      pGrp.scale.set(rScale, 1, rScale);
      obsFireMats[i].uniforms.uTime.value = t;
      if (i < obsPointLights.length) {
        obsPointLights[i].intensity = 0;
        const ddx = ox - orthoTargetX;
        const ddz = oz - orthoTargetZ;
        _nearestObs.push({ i, ox, oz, distSq: ddx * ddx + ddz * ddz });
      }
    }
    if (_nearestObs.length > 1) _nearestObs.sort((a, b) => a.distSq - b.distSq);
    const maxActiveObsLights = Math.min(4, _nearestObs.length);
    for (let k = 0; k < maxActiveObsLights; k++) {
      const { i, ox, oz } = _nearestObs[k];
      const flk = 0.88 + brazierArch.flickerAmp * Math.sin(t * brazierArch.flickerHz * 0.8 + i * 2.1);
      obsPointLights[i].position.set(ox + Math.sin(t * 7.1 + i) * 0.06, 4.05, oz);
      obsPointLights[i].intensity = 12.5 * flk;
    }

    // Sync sculpted 3D Hub Shrine Altars
    const isHub = Boolean(opts.isHub);
    const shrines = opts.shrines || null;
    const hcx = (fx + fw * 0.5) * WORLD_SCALE;
    const hcz = (fy + fh * 0.5) * WORLD_SCALE;
    for (let i = 0; i < hubShrineMeshes.length; i++) {
      const altar = hubShrineMeshes[i];
      const sl = hubShrineLights[i];
      if (!isHub) {
        altar.group.visible = false;
        sl.intensity = 0;
        continue;
      }
      const sh = shrines && shrines[i] ? shrines[i] : null;
      const sx = sh && Number.isFinite(sh.x) ? sh.x * WORLD_SCALE : hcx + (i === 0 ? -5.8 : i === 2 ? 5.8 : 0);
      const sz = sh && Number.isFinite(sh.y) ? sh.y * WORLD_SCALE : hcz + (i === 1 ? -3.3 : i === 3 ? 3.3 : -1.5);
      altar.group.visible = true;
      altar.group.position.set(sx, 0, sz);
      if (altar.animObj) {
        altar.animObj.rotation.y = t * (i === 0 ? 0.65 : 1.1);
        if (i === 1) altar.animObj.position.y = 1.85 + Math.sin(t * 2.2) * 0.12;
      }
      if (altar.extraMat?.uniforms?.uTime) {
        altar.extraMat.uniforms.uTime.value = t;
      }
      sl.position.set(sx, 2.4, sz);
      sl.intensity = (i === 3 ? 22.0 : 16.5) * (0.9 + 0.12 * Math.sin(t * 3.1 + i * 1.4));
    }

    // Low, flat stone-seam moss / clover tufts (zero cone spikes, zero allocs)
    if (activeGrassCount > 0) {
      for (let gi = 0; gi < activeGrassCount; gi++) {
        const sx = grassSeedX[gi];
        const sz = grassSeedZ[gi];
        const gust = Math.sin(t * 1.4 + sx * 0.7 + sz * 0.5) * 0.08;
        _dummy.position.set(sx, 0.025, sz);
        _dummy.rotation.set(0, gi * 1.1 + gust, 0);
        const sc = 0.85 + (gi % 3) * 0.25;
        _dummy.scale.set(sc * 1.35, 0.14, sc);
        _dummy.updateMatrix();
        grassMesh.setMatrixAt(gi, _dummy.matrix);
      }
      grassMesh.instanceMatrix.needsUpdate = true;
    }

    poolMat.uniforms.uTime.value = t;
    arenaMistMat.uniforms.uTime.value = t;

    // Gentle hover on Xianxia Floating Sword Peaks + slow orbit on Astral Armillary Rings
    for (let fp = 0; fp < floatingPeaks.length; fp++) {
      floatingPeaks[fp].rotation.y = Math.sin(t * 0.22 + fp * 1.4) * 0.12;
    }
    const armPivot = biomeLandmarks.astral_sanctum?.userData?.armillaryPivot;
    if (armPivot && biomeLandmarks.astral_sanctum.visible) {
      armPivot.rotation.y = t * 0.35;
      armPivot.rotation.z = Math.sin(t * 0.28) * 0.18;
    }

    // Rising golden arena embers (zero hot-loop allocs)
    const arenaCx3 = (fx + fw * 0.5) * WORLD_SCALE;
    const arenaCz3 = (fy + fh * 0.5) * WORLD_SCALE;
    const arenaSpanX = Math.max(8, fw * WORLD_SCALE * 0.44);
    const arenaSpanZ = Math.max(8, fh * WORLD_SCALE * 0.44);
    for (let ei = 0; ei < MAX_ARENA_EMBERS; ei++) {
      const ph = ((t * (0.16 + (ei % 5) * 0.03) + ei * 0.193) % 1 + 1) % 1;
      const ex = arenaCx3 + (hash2(ei, 3, 61) - 0.5) * 2.0 * arenaSpanX + Math.sin(t * 1.5 + ei) * 0.35;
      const ez = arenaCz3 + (hash2(ei, 7, 73) - 0.5) * 2.0 * arenaSpanZ + Math.cos(t * 1.2 + ei) * 0.28;
      const ey = 0.28 + ph * 4.4;
      const es = Math.sin(ph * Math.PI) * (0.75 + (ei % 3) * 0.28);
      _dummy.position.set(ex, ey, ez);
      _dummy.rotation.set(t * 2.2 + ei, t * 1.6, 0);
      _dummy.scale.setScalar(Math.max(0.05, es));
      _dummy.updateMatrix();
      arenaEmberMesh.setMatrixAt(ei, _dummy.matrix);
    }
    arenaEmberMesh.instanceMatrix.needsUpdate = true;

    // Physically grounded LIGHT_ARCHETYPES + Strong 38° Key Lighting (bright key bevels, slate midtones, dark shadows)
    const calmSandbox = Boolean(opts.sandboxCalmBackdrop);
    const flkA = 0.88 + brazierArch.flickerAmp * Math.sin(t * brazierArch.flickerHz * 0.86 + 0.9);
    const flkB = 0.88 + brazierArch.flickerAmp * Math.cos(t * brazierArch.flickerHz * 0.80 + 2.4);
    const waveDepth = Math.max(1, Number(opts.waveDepth) || 1);
    const dimMult = (isHub ? 1.12 : Math.max(0.92, Math.min(1.06, 1.06 - (waveDepth - 1) * 0.012))) * (calmSandbox ? 0.46 : 1.0);
    oathRingOuter.visible = !calmSandbox;
    oathRingInner.visible = !calmSandbox;
    arenaEmberMesh.visible = !calmSandbox;
    for (let mp = 0; mp < arenaMistPlanes.length; mp++) arenaMistPlanes[mp].visible = !calmSandbox;
    hemi.intensity = 0.90 * dimMult;
    moonDir.intensity = 1.85 * dimMult;
    brazierNW.intensity = (calmSandbox ? 4.2 : 15.0) * flkA;
    brazierNE.intensity = (calmSandbox ? 4.6 : 16.0) * flkB;

    // Hero lantern light via LIGHT_ARCHETYPES (elevated above shoulder height so hero armor never blows out!)
    const lrStat = Math.max(0.7, Math.min(2.2, Number(opts.heroLightRadiusMult) || 1.0));
    const hElem = String(opts.heroElement || 'lantern_warm').toLowerCase();
    const hArch = getLightArchetype(hElem);
    heroLight.color.setHex(hArch.bounceLight.hex);
    const hx = Number.isFinite(opts.heroX) ? opts.heroX : (fx + fw * 0.5);
    const hy = Number.isFinite(opts.heroY) ? opts.heroY : (fy + fh * 0.5);
    const hz = Number.isFinite(opts.heroZ) ? opts.heroZ : 0;
    heroLight.position.set(hx * WORLD_SCALE, 3.05 + hz * WORLD_SCALE, hy * WORLD_SCALE);
    heroLight.distance = 24 * lrStat;
    heroLight.intensity = (calmSandbox ? 2.2 : 5.4) * lrStat;

    // Boss aura light via LIGHT_ARCHETYPES
    if (Number.isFinite(opts.bossX) && Number.isFinite(opts.bossY)) {
      const bElem = getLightArchetype(opts.bossElement || 'magic_fire');
      bossLight.color.setHex(bElem.bounceLight.hex);
      bossLight.position.set(opts.bossX * WORLD_SCALE, 2.8, opts.bossY * WORLD_SCALE);
      bossLight.intensity = calmSandbox ? 2.8 : 8.5;
    } else {
      bossLight.intensity = 0;
    }

    // Dynamic elemental projectile lights
    const projs = opts.projectiles || null;
    for (let i = 0; i < MAX_PROJ_LIGHTS; i++) {
      const pr = projs && i < projs.length ? projs[i] : null;
      const pl = projLights[i];
      if (!pr || !Number.isFinite(pr.x) || !Number.isFinite(pr.y)) {
        pl.intensity = 0;
        continue;
      }
      const pArch = getLightArchetype(pr.element || 'magic_cryo');
      pl.color.setHex(pArch.bounceLight.hex);
      pl.position.set(pr.x * WORLD_SCALE, 1.35 + (Number(pr.z) || 0) * WORLD_SCALE, pr.y * WORLD_SCALE);
      pl.intensity = 8.5;
    }

    if (opts.ambientTintHex) {
      _tmpColor.set(opts.ambientTintHex);
      hemi.color.lerp(_tmpColor, 0.35);
    }

    // -----------------------------------------------------------------------
    // Sync Custom PBR Textures & Drop-In .GLB Entities (Zero Hot-Loop Allocs)
    // -----------------------------------------------------------------------
    syncCustomPbrOverrides(pal);
    hideAllEntities();

    const glbProp = syncGlbAnchorSlot('prop');
    if (glbProp) {
      const cxArena = (fx + fw * 0.5) * WORLD_SCALE;
      const czArena = (fy + fh * 0.5) * WORLD_SCALE;
      glbProp.anchor.visible = true;
      glbProp.anchor.position.set(cxArena + glbProp.slot.offsetX, 0.08, czArena + glbProp.slot.offsetZ);
      glbProp.anchor.scale.setScalar(glbProp.slot.scale);
      glbProp.anchor.rotation.y = glbProp.slot.rotY;
      stepGlbAnimationMixer(glbProp.slot.asset.mixer, 1 / 60);
    }

    if (opts.render3dEntities || _glbOverrideState.hero.asset || _glbOverrideState.boss.asset) {
      // 1. Live 3D Player Hero Rig (or Drop-In Hero .GLB Override anchored at y = 0)
      if (Number.isFinite(opts.heroX) && Number.isFinite(opts.heroY)) {
        const glbHero = syncGlbAnchorSlot('hero');
        const hYaw = Number.isFinite(opts.heroFacing) ? opts.heroFacing : 0;
        if (glbHero) {
          glbHero.anchor.visible = true;
          glbHero.anchor.position.set(hx * WORLD_SCALE, 0.08 + hz * WORLD_SCALE, hy * WORLD_SCALE);
          glbHero.anchor.scale.setScalar(glbHero.slot.scale);
          glbHero.anchor.rotation.y = Math.PI * 0.5 - hYaw + glbHero.slot.rotY;
          stepGlbAnimationMixer(glbHero.slot.asset.mixer, 1 / 60);
        } else if (opts.render3dEntities) {
          const hEntry = getOrBuildHeroRig(hElem, opts.heroGender || 'm');
          if (hEntry?.anchor && hEntry?.rig?.rootGroup) {
            const wx = hx * WORLD_SCALE;
            const wy = 0.08 + hz * WORLD_SCALE;
            const wz = hy * WORLD_SCALE;
            hEntry.anchor.visible = true;
            hEntry.anchor.position.set(wx, wy, wz);
            hEntry.anchor.scale.setScalar(resolveUnified3dEntityScale('hero', hElem, opts.heroScale));
            const loco = stepGrounded3dLocomotion(hEntry.loco, {
              x: wx,
              z: wz,
              targetYaw: hYaw,
              timeSec: t,
              requestedPose: opts.heroPose || 'idle',
              strideLength: 1.65,
            });
            hEntry.anchor.rotation.y = Math.PI * 0.5 - loco.smoothYaw;
            hEntry.anchor.rotation.z = loco.bankRoll;
            try {
              applyForgePose(hEntry.rig, loco.poseId, loco.posePhase, loco.poseOpts);
              updateRigDynamicFx3D(hEntry.rig, t, loco.clothInput);
            } catch (_) {}
          }
        }
      }

      // 2. Live 3D Boss Rig (or Drop-In Boss .GLB Override anchored at y = 0)
      if (Number.isFinite(opts.bossX) && Number.isFinite(opts.bossY)) {
        const glbBoss = syncGlbAnchorSlot('boss');
        const bYaw = Number.isFinite(opts.bossFacing) ? opts.bossFacing : Math.PI * 0.5;
        if (glbBoss) {
          glbBoss.anchor.visible = true;
          glbBoss.anchor.position.set(opts.bossX * WORLD_SCALE, 0.08 + (Number(opts.bossZ) || 0) * WORLD_SCALE, opts.bossY * WORLD_SCALE);
          glbBoss.anchor.scale.setScalar(glbBoss.slot.scale);
          glbBoss.anchor.rotation.y = Math.PI * 0.5 - bYaw + glbBoss.slot.rotY;
          stepGlbAnimationMixer(glbBoss.slot.asset.mixer, 1 / 60);
        } else if (opts.render3dEntities && opts.render3dBosses !== false) {
          const bEntry = getOrBuildBossRig(opts.bossId || opts.bossName || '');
          if (bEntry?.anchor && bEntry?.rig?.rootGroup) {
            bEntry.anchor.visible = true;
            bEntry.anchor.position.set(opts.bossX * WORLD_SCALE, 0.08 + (Number(opts.bossZ) || 0) * WORLD_SCALE, opts.bossY * WORLD_SCALE);
            bEntry.anchor.scale.setScalar(resolveUnified3dEntityScale('boss', opts.bossId || opts.bossName || '', opts.bossScale));
            bEntry.anchor.rotation.y = Math.PI * 0.5 - bYaw;
            try {
              applyForgePose(bEntry.rig, opts.bossPose || 'idle', t * 2.4);
              updateRigDynamicFx3D(bEntry.rig, t);
            } catch (_) {}
          }
        }
      }

      if (opts.render3dEntities) {
      // 3. Optional 3D NPC Rigs (Dacer & Sahra in Hub / Cutscenes)
      const npcs = opts.npcs || null;
      if (Array.isArray(npcs)) {
        for (let i = 0; i < npcs.length; i++) {
          const npc = npcs[i];
          if (!npc || !Number.isFinite(npc.x) || !Number.isFinite(npc.y)) continue;
          const nEntry = getOrBuildNpcRig(npc.id || 'dacer');
          if (!nEntry?.anchor || !nEntry?.rig?.rootGroup) continue;
          nEntry.anchor.visible = true;
          nEntry.anchor.position.set(npc.x * WORLD_SCALE, 0.08 + (Number(npc.z) || 0) * WORLD_SCALE, npc.y * WORLD_SCALE);
          nEntry.anchor.scale.setScalar(resolveUnified3dEntityScale('npc', npc.id || 'dacer', npc.scale));
          nEntry.anchor.rotation.y = Number.isFinite(npc.facing) ? (Math.PI * 0.5 - npc.facing) : 0;
          try {
            applyForgePose(nEntry.rig, npc.pose || 'idle', t * 1.8 + i);
            updateRigDynamicFx3D(nEntry.rig, t);
          } catch (_) {}
        }
      }

      // 4. Pooled Anatomical 3D Arena Mobs (4 multi-part animated archetypes with stride, windup & lunge!)
      const mobs = opts.mobs || null;
      if (Array.isArray(mobs)) {
        const mc = Math.min(mobPool.length, mobs.length);
        for (let i = 0; i < mc; i++) {
          const m = mobs[i];
          if (!m || !Number.isFinite(m.x) || !Number.isFinite(m.y)) continue;
          const slot = mobPool[i];
          slot.group.visible = true;
          slot.group.position.set(m.x * WORLD_SCALE, (Number(m.z) || 0) * WORLD_SCALE, m.y * WORLD_SCALE);
          const arch = m.archetype === 'brute' || m.archetype === 'caster' || m.archetype === 'swarmer' ? m.archetype : 'stalker';
          slot.variants.stalker.visible = arch === 'stalker';
          slot.variants.brute.visible = arch === 'brute';
          slot.variants.caster.visible = arch === 'caster';
          slot.variants.swarmer.visible = arch === 'swarmer';
          const unifiedMobScale = resolveUnified3dEntityScale('mob', arch, m.scale);
          slot.group.scale.setScalar(unifiedMobScale);
          slot.group.rotation.y = Number.isFinite(m.facing) ? (Math.PI * 0.5 - m.facing) : Math.sin(t * 2 + i) * 0.3;

          _tmpColor.set(m.color || '#733846');
          slot.mat.color.copy(_tmpColor);
          slot.lowerMat.color.copy(_tmpColor).multiplyScalar(0.52);

          // Live zero-alloc anatomical animation (stride, windup telegraph, attack swing, wing flap!)
          const speed = Number(m.speed) || 0;
          const moving = speed > 8 ? 1.0 : 0.35;
          const windup = Number(m.windup) > 0 ? 1.0 : 0.0;
          const attacking = Number(m.attacking) > 0 ? 1.0 : 0.0;
          const phase = t * (arch === 'brute' ? 5.6 : 7.8) + i * 1.7;
          const stride = Math.sin(phase) * 0.52 * moving;
          const bob = Math.abs(Math.cos(phase)) * 0.045 * moving;

          if (arch === 'stalker') {
            const a = slot.anim.stalker;
            a.legL.rotation.x = stride;
            a.legR.rotation.x = -stride;
            a.torso.position.y = 0.54 + bob;
            a.torso.rotation.x = attacking ? 0.32 : (windup ? -0.22 : 0.12 * moving);
            a.armL.rotation.x = attacking ? -1.15 : (windup ? -0.65 : -stride * 0.7 - 0.25);
            a.armR.rotation.x = attacking ? -1.35 : (windup ? -1.10 : stride * 0.7 - 0.25);
            a.cloak.rotation.x = 0.24 + moving * 0.22 + Math.sin(phase * 0.7) * 0.08;
          } else if (arch === 'brute') {
            const a = slot.anim.brute;
            a.legL.rotation.x = stride * 0.85;
            a.legR.rotation.x = -stride * 0.85;
            a.torso.position.y = 0.52 + bob * 1.25;
            a.torso.rotation.x = attacking ? 0.36 : (windup ? -0.26 : 0.14);
            a.armL.rotation.x = -stride * 0.55 - 0.2;
            a.armR.rotation.x = attacking ? -1.45 : (windup ? -2.05 : stride * 0.45 - 0.35);
          } else if (arch === 'caster') {
            const a = slot.anim.caster;
            a.torso.position.y = Math.sin(t * 2.8 + i) * 0.05;
            a.armL.rotation.x = windup ? -1.15 : -0.35 + Math.sin(t * 3.1 + i) * 0.18;
            a.armR.rotation.x = windup ? -0.95 : -0.22 + Math.cos(t * 2.6 + i) * 0.12;
            a.ring.rotation.y = t * 3.4 + i;
            a.orb.rotation.y = -t * 4.2;
          } else {
            const a = slot.anim.swarmer;
            a.body.position.y = 0.88 + Math.sin(t * 6.5 + i * 2.1) * 0.11;
            const flap = Math.sin(t * 24.0 + i * 1.9) * 0.68;
            a.wingL.rotation.z = flap;
            a.wingR.rotation.z = -flap;
            a.tail.rotation.x = -1.18 + Math.sin(t * 6.5 + i) * 0.18;
          }
        }
      }

      // 5. Pooled 3D Sculpted Xianxia/Wuxia Projectiles (10 bespoke multi-part kinetic rigs!)
      if (Array.isArray(projs)) {
        const pc = Math.min(projPool.length, projs.length);
        for (let i = 0; i < pc; i++) {
          const pr = projs[i];
          if (!pr || !Number.isFinite(pr.x) || !Number.isFinite(pr.y)) continue;
          const slot = projPool[i];
          slot.group.visible = true;
          slot.group.position.set(pr.x * WORLD_SCALE, 1.08 + (Number(pr.z) || 0) * WORLD_SCALE, pr.y * WORLD_SCALE);
          const angle = Number.isFinite(pr.angle) && (pr.vx === 0 && pr.vy === 0)
            ? pr.angle
            : Math.atan2(Number(pr.vy) || 0, Number(pr.vx) || 1);
          slot.group.rotation.y = Math.PI * 0.5 - angle;
          const sc = Math.max(0.88, Math.min(2.6, (Number(pr.r) || 14) / 11.5));
          const pulse = 1.0 + Math.sin(t * 18 + i * 1.3) * 0.08;
          slot.group.scale.set(sc * pulse, sc * pulse, sc * 1.18);

          const shapeKey = resolveProjectileRigKey(pr);
          for (const k of Object.keys(slot.shapes)) {
            slot.shapes[k].visible = k === shapeKey;
          }
          slot.trail.visible = shapeKey === 'fist_qi' || shapeKey === 'fire_bolt' || shapeKey === 'spear_lance' || shapeKey === 'meteor_boulder' || shapeKey === 'sword_qi' || shapeKey === 'venom_dart' || shapeKey === 'lightning_arc' || shapeKey === 'frost_lotus';
          const activeRig = slot.shapes[shapeKey];
          if (shapeKey === 'talisman_card' || shapeKey === 'spirit_ring' || shapeKey === 'frost_lotus') {
            activeRig.rotation.set(0, t * 12 + i, 0);
          } else if (shapeKey === 'meteor_boulder') {
            activeRig.rotation.set(t * 5 + i, t * 7, 0);
          } else if (shapeKey === 'fire_bolt') {
            activeRig.rotation.set(0, 0, t * 10 + i);
          } else {
            activeRig.rotation.set(0, 0, 0);
          }

          // Expressive luminous martial/elemental tint (eliminates ALL flat white-grey blobs!)
          let hex = pr.colorHex || pr.color || '';
          const hLow = String(hex).toLowerCase();
          const isMutedGrey = !hex || hLow === '#ffffff' || hLow === '#fff' || hLow === '#f8fafc' || hLow === '#f1f5f9' || hLow === '#e5e7eb' || hLow === '#e2e8f0' || hLow === '#cbd5e1' || hLow === '#94a3b8' || hLow === '#d1d5db' || hLow === '#9ca3af';
          if (isMutedGrey) {
            if (shapeKey === 'fist_qi') hex = '#fbbf24';
            else if (shapeKey === 'sword_qi') hex = '#fde047';
            else if (shapeKey === 'frost_lotus') hex = '#67e8f9';
            else if (shapeKey === 'lightning_arc') hex = '#7dd3fc';
            else if (shapeKey === 'venom_dart') hex = '#4ade80';
            else if (shapeKey === 'spirit_ring') hex = '#c084fc';
            else if (shapeKey === 'talisman_card') hex = '#fb7185';
            else hex = '#fb923c';
          }
          _tmpColorB.set(hex);
          slot.coreMat.color.copy(_tmpColorB);
          slot.coreMat.emissive.copy(_tmpColorB);
          slot.trailMat.color.copy(_tmpColorB);
          slot.accentMat.color.copy(_tmpColorB).lerp(_tmpColor.setHex(0xfffbeb), 0.62);
          slot.accentMat.emissive.copy(slot.accentMat.color);
        }
      }

      // 6. Pooled Curved 3D Melee Slash Arcs
      const slashes = opts.slashes || null;
      if (Array.isArray(slashes)) {
        const sc = Math.min(slashPool.length, slashes.length);
        for (let i = 0; i < sc; i++) {
          const sl = slashes[i];
          if (!sl || !Number.isFinite(sl.x) || !Number.isFinite(sl.y)) continue;
          const slot = slashPool[i];
          slot.mesh.visible = true;
          slot.mesh.position.set(sl.x * WORLD_SCALE, 0.92 + (Number(sl.z) || 0) * WORLD_SCALE, sl.y * WORLD_SCALE);
          slot.mesh.rotation.y = -(Number(sl.angle) || 0);
          const sScale = Math.max(0.6, Math.min(2.6, (Number(sl.radius) || 64) / 55));
          slot.mesh.scale.setScalar(sScale);
          _tmpColorB.set(sl.color || '#ffe4b5');
          slot.mat.color.copy(_tmpColorB);
          slot.mat.opacity = Math.max(0.18, Math.min(0.88, Number(sl.alpha) || 0.72));
        }
      }
      }
    }

    return {
      pal,
      activeCam,
      frameInfo: {
        viewW, viewH, camX, camY,
        targetX: orthoCam.position.x,
        camPosY: orthoCam.position.y,
        camPosZ: orthoCam.position.z,
        heroX: opts.heroX, heroY: opts.heroY,
        heroRigBuilt: Boolean(activeHeroRig?.rig?.rootGroup),
        heroRigVisible: Boolean(activeHeroRig?.anchor?.visible),
        heroRigPos: activeHeroRig?.anchor?.position?.toArray?.() || null,
        bossRigBuilt: Boolean(activeBossRig?.rig?.rootGroup),
        bossRigVisible: Boolean(activeBossRig?.anchor?.visible),
        bossRigPos: activeBossRig?.anchor?.position?.toArray?.() || null,
        shrine0Pos: hubShrineMeshes[0]?.group?.position?.toArray?.() || null,
        shrine3Pos: hubShrineMeshes[3]?.group?.position?.toArray?.() || null,
      },
    };
  }

  return {
    scene,
    cam: orthoCam,
    cineCam,
    updateFrame,
    dispose() {
      for (const e of heroRigCache.values()) { try { disposeRigResources(e.rig || e); } catch (_) {} }
      for (const e of bossRigCache.values()) { try { disposeRigResources(e.rig || e); } catch (_) {} }
      for (const e of npcRigCache.values()) { try { disposeRigResources(e.rig || e); } catch (_) {} }
      heroRigCache.clear();
      bossRigCache.clear();
      npcRigCache.clear();
      scene.traverse((obj) => {
        if (obj.geometry?.dispose) obj.geometry.dispose();
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m?.dispose?.());
        else if (obj.material?.dispose) obj.material.dispose();
      });
    },
  };
}

/**
 * Renders the Real 3D 38° Orthographic Biome Arena (or Cinematic Cutscene Shot)
 * through the GPU GLSL ASCII Shader (or raw LIT_3D_PBR / NORMALS_AND_DEPTH when debugging).
 */
/**
 * Enforces opaque depth-writing material settings on all solid boss/player/mob body meshes.
 * Dedicated VFX, aura, glow, and additive meshes are explicitly excluded.
 */
export function enforceSolidActorMeshOpacity(root) {
  if (!root || typeof root.traverse !== 'function') return 0;
  let updated = 0;
  const openGarmentRe = /(cape|cloak|robe|skirt|dress|mantle|tunic|sash|ribbon|coat|cloth|peplum|wing|hair|sleeve|hem|banner)/;
  root.traverse((obj) => {
    if (!obj?.isMesh && !obj?.isSkinnedMesh && !obj?.isInstancedMesh) return;
    const tag = String(obj.name || '').toLowerCase();
    const objUd = obj.userData || {};
    const isOpenGarment =
      openGarmentRe.test(tag) ||
      objUd.bank === 'cloth' ||
      objUd.partLayer === 'DRESS_LEGS' ||
      objUd.partLayer === 'CAPE' ||
      objUd.partLayer === 'BACK';
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (let i = 0; i < mats.length; i++) {
      const m = mats[i];
      if (!m) continue;
      const ud = m.userData || {};
      if (
        ud.isVfx || ud.isAura || ud.isProceduralFire || ud.asciiExcludeAux ||
        m.blending === THREE.AdditiveBlending ||
        /(aura|glow|vfx|halo|mist|flame|spark|beam|trail|rune|shadow)/.test(tag)
      ) {
        continue;
      }
      let changed = false;
      if (m.transparent !== false || m.opacity !== 1.0 || m.depthWrite !== true || m.depthTest !== true) {
        m.transparent = false;
        m.opacity = 1.0;
        m.depthWrite = true;
        m.depthTest = true;
        changed = true;
      }
      if (isOpenGarment && m.side !== THREE.DoubleSide) {
        m.side = THREE.DoubleSide;
        changed = true;
      }
      if (changed) {
        m.needsUpdate = true;
        updated++;
      }
    }
  });
  return updated;
}

let _lastArenaShadowKey = '';
let _lastArenaAuxKey = '';
let _arenaShadowFrameCtr = 0;

export function renderArenaBiome3D(ctx, opts = {}) {
  if (!ctx || !isWebGlSupported()) return false;
  const viewW = Math.max(320, Math.round(Number(opts.viewW) || 1280));
  const viewH = Math.max(240, Math.round(Number(opts.viewH) || 760));
  const ascii = ensureArenaAscii(viewW, viewH);
  if (!ascii) return false;
  if (_threeWorldPerfProbeEnabled) ascii.setPerfProbeEnabled?.(true);
  if (!_arenaSceneBundle) {
    _arenaSceneBundle = createArenaBiomeScene3D(ascii);
  }
  const { pal, activeCam, frameInfo } = _arenaSceneBundle.updateFrame(opts);
  _lastArenaFrameInfo = frameInfo || null;
  const biomeKey = `${opts.biomeId || 'citadel_arena'}:${Math.round(Number(opts.fw) || viewW)}x${Math.round(Number(opts.fh) || viewH)}:${viewW}x${viewH}:${Boolean(opts.render3dEntities)}`;
  const hasDynamic3d = Boolean(opts.render3dEntities || opts.cinematicShot || opts.isHub);
  _arenaShadowFrameCtr++;
  const shadowDirty = biomeKey !== _lastArenaShadowKey || (hasDynamic3d && (_arenaShadowFrameCtr % 4 === 0));
  if (shadowDirty) _lastArenaShadowKey = biomeKey;
  const auxKey = `${biomeKey}:${Math.round((opts.camX || 0) * 2)}:${Math.round((opts.camY || 0) * 2)}:${Math.round(activeCam?.position?.x * 10 || 0)}:${Math.round(activeCam?.position?.z * 10 || 0)}`;
  const auxDirty = hasDynamic3d || auxKey !== _lastArenaAuxKey;
  if (auxDirty) _lastArenaAuxKey = auxKey;
  const calmSandbox = Boolean(opts.sandboxCalmBackdrop);
  const webglCanvas = ascii.render(_arenaSceneBundle.scene, activeCam, {
    ...UNIFIED_WORLD_ASCII_PROFILE,
    ...(calmSandbox ? {
      ambientFloor: 0.03,
      contrast: 1.05,
      saturation: 0.56,
      exposure: 0.72,
      shadowFloorHex: '#04060b',
    } : null),
    time: (Number(opts.tick) || 0) / 60,
    shadowFloorHex: calmSandbox ? '#04060b' : (pal?.shadowFloorHex || UNIFIED_WORLD_ASCII_PROFILE.shadowFloorHex),
    menuDimWidth: 0.0,
    passMode: opts.passMode,
    shadowDirty,
    auxDirty,
  });
  _lastActiveAsciiRenderer = ascii;
  if (!webglCanvas) return false;
  ctx.save();
  if ('imageSmoothingEnabled' in ctx) ctx.imageSmoothingEnabled = false;
  if (opts.alreadyTranslated) {
    ctx.drawImage(webglCanvas, Math.round(opts.camX || 0), Math.round(opts.camY || 0), viewW, viewH);
  } else {
    ctx.drawImage(webglCanvas, 0, 0, viewW, viewH);
  }
  if (calmSandbox) {
    // Soft figure-ground scrim keeps bosses (Frost, Lina, Moonhowl) and Happi crisp & unmistakable
    const ox = opts.alreadyTranslated ? Math.round(opts.camX || 0) : 0;
    const oy = opts.alreadyTranslated ? Math.round(opts.camY || 0) : 0;
    ctx.fillStyle = 'rgba(4, 6, 12, 0.42)';
    ctx.fillRect(ox, oy, viewW, viewH);
  }
  ctx.restore();
  return true;
}

// ---------------------------------------------------------------------------
// 3D Hero Portrait Renderer (Character Creation & Save Slot Portraits)
// ---------------------------------------------------------------------------
function ensurePortraitAscii(W, H) {
  if (_portraitAscii && !_portraitAscii.supported) return null;
  if (!_portraitAscii) {
    _portraitAscii = createWebglAsciiRenderer({
      rendererId: 'hero_portrait',
      width: W,
      height: H,
      dynamicGrid: false,
      cellW: 4,
      cellH: 6,
      edgeThreshold: 0.18,
      depthEdgeWeight: 16.0,
      ambientFloor: 0.14,
      contrast: 0.78,
      saturation: 1.18,
      shadowFloorHex: '#05070e',
      exposure: 1.18,
    });
    if (!_portraitAscii.supported) return null;
  }
  _portraitAscii.setSize(W, H);
  return _portraitAscii;
}

function ensurePortraitSceneBundle(ascii) {
  if (_portraitSceneBundle) return _portraitSceneBundle;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x070a14);
  if (ascii?.renderer) {
    applyUnifiedStudioEnvironment(ascii.renderer, scene, { intensity: 0.72 });
  }
  const cam = new THREE.PerspectiveCamera(36, 0.85, 0.2, 40);
  cam.position.set(0, 1.24, 4.25);
  cam.lookAt(0, 1.04, 0);

  const hemi = new THREE.HemisphereLight(0x6e85ad, 0x242b3a, 1.15);
  const key = new THREE.DirectionalLight(0xfff2d6, 2.8);
  key.position.set(-2.6, 4.2, 2.8);
  const rim = new THREE.DirectionalLight(0x88b4ef, 1.45);
  rim.position.set(2.4, 2.8, -2.5);
  const frontFill = new THREE.PointLight(0xffdfaa, 4.8, 12, 1.4);
  frontFill.position.set(-1.2, 1.85, 2.4);
  scene.add(hemi, key, rim, frontFill);

  // Carved stone plinth with unified Nano Banana painted obsidian stonework + gothic arch & twin torch pillars!
  const stoneMat = makePbrMaterial('stone_brick', { color: 0x9ab0cf, roughness: 0.86, aoIntensity: 0.8 });
  const portraitStoneTex = getBiomePaintedAlbedoTexture('obsidian_courtyard', ascii?.renderer, 2, 2);
  if (portraitStoneTex) {
    stoneMat.map = portraitStoneTex;
    stoneMat.needsUpdate = true;
  } else {
    stoneMat.color.setHex(0x29354a);
  }
  const trimMat = makePbrMaterial('weathered_iron', { color: 0xc29e58, roughness: 0.50, metalness: 0.64 });
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.96, 1.12, 0.24, 8), stoneMat);
  plinth.position.y = -0.12;
  scene.add(plinth);
  const plinthLip = new THREE.Mesh(new THREE.TorusGeometry(0.96, 0.036, 5, 8), trimMat);
  plinthLip.rotation.set(Math.PI * 0.5, 0, Math.PI / 8);
  plinthLip.position.y = 0.0;
  scene.add(plinthLip);
  const backArch = new THREE.Mesh(new THREE.TorusGeometry(1.22, 0.11, 6, 16, Math.PI), trimMat);
  backArch.position.set(0, 1.28, -1.05);
  scene.add(backArch);
  const flameMats = [];
  for (const sx of [-1.22, 1.22]) {
    const col = buildFlutedPillar(0.18, 2.55, 8, stoneMat, trimMat);
    col.position.set(sx, -0.12, -1.05);
    scene.add(col);
    const fl = buildFirePlumeCluster(0.32, 0.56, sx < 0 ? 1.4 : 4.7, 'fire_brazier');
    fl.group.position.set(sx * 0.86, 1.38, -0.82);
    scene.add(fl.group);
    if (fl.material) flameMats.push(fl.material);
  }

  const rigCache = new Map();
  _portraitSceneBundle = { scene, cam, rigCache, flameMats };
  return _portraitSceneBundle;
}

export function renderHeroPortrait3D(canvasEl, opts = {}) {
  if (!canvasEl || !isWebGlSupported()) return false;
  const ctx = canvasEl.getContext?.('2d');
  if (!ctx) return false;
  const W = Math.max(48, Math.round(canvasEl.width || 120));
  const H = Math.max(48, Math.round(canvasEl.height || 140));
  const ascii = ensurePortraitAscii(W, H);
  if (!ascii) return false;
  const bundle = ensurePortraitSceneBundle(ascii);
  const elem = String(opts.element || 'physical').toLowerCase();
  const gender = String(opts.gender || 'm').toLowerCase();
  const key = `${elem}:${gender}`;
  for (const e of bundle.rigCache.values()) {
    if (e?.anchor) e.anchor.visible = false;
  }
  let entry = bundle.rigCache.get(key);
  if (!entry) {
    try {
      const recipe = resolveHeroRecipe(elem, gender);
      const rig = buildCharacterRigFromRecipe(recipe);
      if (!rig?.rootGroup) return false;
      const anchor = new THREE.Group();
      // Normalize rig scale & ground feet onto y = 0.02 so full head-to-toe portrait fits cleanly
      rig.rootGroup.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(rig.rootGroup);
      const size = new THREE.Vector3();
      const center = new THREE.Vector3();
      box.getSize(size);
      box.getCenter(center);
      const targetH = 1.96;
      const s = targetH / Math.max(0.35, size.y || 1.8);
      rig.rootGroup.scale.multiplyScalar(s);
      rig.rootGroup.position.set(-center.x * s, -box.min.y * s + 0.02, -center.z * s);
      anchor.add(rig.rootGroup);
      bundle.scene.add(anchor);
      entry = { rig, anchor };
      bundle.rigCache.set(key, entry);
    } catch (_) {
      return false;
    }
  }
  const t = (Number(opts.tick) || 0) / 60;
  entry.anchor.visible = true;
  entry.anchor.rotation.y = Number.isFinite(opts.yaw) ? opts.yaw : Math.sin(t * 0.7) * 0.22;
  if (bundle.flameMats) {
    for (let i = 0; i < bundle.flameMats.length; i++) {
      bundle.flameMats[i].uniforms.uTime.value = t;
    }
  }
  try {
    applyForgePose(entry.rig, opts.pose || 'idle', t * 2.2);
    updateRigDynamicFx3D(entry.rig, t);
  } catch (_) {}
  bundle.cam.aspect = W / Math.max(1, H);
  bundle.cam.updateProjectionMatrix();
  const webglCanvas = ascii.render(bundle.scene, bundle.cam, {
    time: t,
    shadowFloorHex: '#05070e',
    exposure: 1.18,
    passMode: opts.passMode,
  });
  if (!webglCanvas) return false;
  ctx.clearRect(0, 0, W, H);
  if ('imageSmoothingEnabled' in ctx) ctx.imageSmoothingEnabled = false;
  ctx.drawImage(webglCanvas, 0, 0, W, H);
  return true;
}

// ---------------------------------------------------------------------------
// Unified 3D-to-ASCII Showcase Renderer for Item Forge & Part Catalog
// (Exact same Start-Screen RoomEnvironment + 38° Lighting + 1.15M Micro-ASCII!)
// ---------------------------------------------------------------------------
let _showcaseAscii = null;
let _showcaseBundle = null;

function ensureShowcaseAscii(W, H) {
  if (_showcaseAscii && !_showcaseAscii.supported) return null;
  if (!_showcaseAscii) {
    _showcaseAscii = createWebglAsciiRenderer({
      rendererId: 'item_showcase',
      width: W,
      height: H,
      dynamicGrid: true,
      targetCells: 1152000,
      edgeThreshold: 0.20,
      depthEdgeWeight: 16.0,
      ambientFloor: 0.14,
      contrast: 0.78,
      saturation: 1.18,
      shadowFloorHex: '#04060c',
      exposure: 1.15,
    });
    if (!_showcaseAscii.supported) return null;
  }
  _showcaseAscii.setSize(W, H);
  return _showcaseAscii;
}

function buildShowcaseArtifactMesh(spec = {}) {
  const grp = new THREE.Group();
  const kind = String(spec.kind || spec.weaponType || spec.category || spec.slot || 'sword').toLowerCase();
  const primaryHex = spec.primaryHex || spec.colorHex || '#cbd5e1';
  const accentHex = spec.accentHex || spec.trimHex || '#f59e0b';
  const glowHex = spec.glowHex || spec.elementColor || '#38bdf8';

  const metalMat = makePbrMaterial('weathered_iron', { color: primaryHex, roughness: 0.34, metalness: 0.78 });
  const trimMat = makePbrMaterial('weathered_iron', { color: accentHex, roughness: 0.38, metalness: 0.72 });
  const glowMat = new THREE.MeshStandardMaterial({
    color: glowHex,
    emissive: glowHex,
    emissiveIntensity: 1.15,
    roughness: 0.2,
    metalness: 0.25,
  });

  if (kind.includes('neck') || kind.includes('amulet') || kind.includes('ring') || kind.includes('orb') || kind.includes('chakram')) {
    const outer = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.11, 10, 24), trimMat);
    const inner = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.055, 8, 18), metalMat);
    inner.rotation.y = 0.55;
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), glowMat);
    grp.add(outer, inner, gem);
  } else if (kind.includes('helm') || kind.includes('head') || kind.includes('crown') || kind.includes('horn')) {
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.56, 12, 10), metalMat);
    dome.scale.set(0.95, 1.08, 1.02);
    const crest = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.62, 0.85), trimMat);
    crest.position.y = 0.42;
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.14, 0.34), glowMat);
    visor.position.set(0, 0.04, 0.44);
    for (const s of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.65, 6), trimMat);
      horn.position.set(s * 0.52, 0.45, 0);
      horn.rotation.z = s * -0.58;
      grp.add(horn);
    }
    grp.add(dome, crest, visor);
  } else if (kind.includes('armor') || kind.includes('chest') || kind.includes('torso') || kind.includes('pauldron') || kind.includes('cape')) {
    const cuirass = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.40, 1.08, 8), metalMat);
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.09, 6, 14), trimMat);
    collar.rotation.x = Math.PI * 0.5;
    collar.position.y = 0.52;
    const coreGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.20, 0), glowMat);
    coreGem.position.set(0, 0.16, 0.48);
    for (const s of [-1, 1]) {
      const paul = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), trimMat);
      paul.scale.set(1.2, 0.78, 1.0);
      paul.position.set(s * 0.66, 0.42, 0);
      grp.add(paul);
    }
    grp.add(cuirass, collar, coreGem);
  } else if (kind.includes('staff') || kind.includes('wand') || kind.includes('spear') || kind.includes('lance')) {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.075, 2.05, 8), metalMat);
    const cage = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.05, 6, 16), trimMat);
    cage.position.y = 1.05;
    const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), glowMat);
    crystal.position.y = 1.05;
    grp.add(shaft, cage, crystal);
    grp.rotation.z = -0.22;
  } else if (kind.includes('fist') || kind.includes('gauntlet') || kind.includes('claw')) {
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.30, 0.78, 8), metalMat);
    const knuckle = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.34, 0.52), trimMat);
    knuckle.position.y = 0.42;
    const qiOrb = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.055, 6, 18), glowMat);
    qiOrb.position.y = 0.42;
    qiOrb.rotation.x = 0.6;
    grp.add(cuff, knuckle, qiOrb);
  } else {
    // Forged Xianxia Spirit Sword / Blade default
    const blade = new THREE.Mesh(new THREE.ConeGeometry(0.16, 1.55, 4), metalMat);
    blade.position.y = 0.55;
    const fuller = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.15, 0.09), glowMat);
    fuller.position.y = 0.38;
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.12, 0.16), trimMat);
    guard.position.y = -0.24;
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.56, 6), trimMat);
    grip.position.y = -0.56;
    const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), glowMat);
    pommel.position.y = -0.88;
    grp.add(blade, fuller, guard, grip, pommel);
    grp.rotation.z = -0.28;
  }
  return grp;
}

function ensureShowcaseSceneBundle(ascii) {
  if (_showcaseBundle) return _showcaseBundle;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x050811);
  scene.fog = new THREE.FogExp2(0x070c18, 0.055);
  if (ascii?.renderer) {
    applyUnifiedStudioEnvironment(ascii.renderer, scene, { intensity: 0.76 });
  }
  const cam = new THREE.PerspectiveCamera(36, 16 / 10, 0.2, 50);
  cam.position.set(0, 1.55, 4.15);
  cam.lookAt(0, 0.78, 0);

  const hemi = new THREE.HemisphereLight(0x6e85ad, 0x242b3a, 1.15);
  const key = new THREE.DirectionalLight(0xfff2d6, 2.8);
  key.position.set(-3.2, 5.4, 3.6);
  const rim = new THREE.DirectionalLight(0x7dd3fc, 1.45);
  rim.position.set(3.4, 2.6, -3.2);
  const brazierL = new THREE.PointLight(LIGHT_ARCHETYPES.fire_brazier.bounceLight.hex, 14.0, 14, 1.45);
  brazierL.position.set(-2.2, 1.6, -1.2);
  const brazierR = new THREE.PointLight(LIGHT_ARCHETYPES.fire_brazier.bounceLight.hex, 14.0, 14, 1.45);
  brazierR.position.set(2.2, 1.6, -1.2);
  scene.add(hemi, key, rim, brazierL, brazierR);

  // Unified Start-Screen shrine dais with Nano Banana painted stonework + flanking fluted columns + fire plumes
  const stoneMat = makePbrMaterial('stone_brick', { color: 0x9ab0cf, roughness: 0.84, aoIntensity: 0.82 });
  const showcaseStoneTex = getBiomePaintedAlbedoTexture('obsidian_courtyard', ascii?.renderer, 2, 2);
  if (showcaseStoneTex) {
    stoneMat.map = showcaseStoneTex;
    stoneMat.needsUpdate = true;
  } else {
    stoneMat.color.setHex(0x3f4e6b);
  }
  const trimMat = makePbrMaterial('weathered_iron', { color: 0xc29e58, roughness: 0.48, metalness: 0.64 });
  const step1 = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 1.62, 0.24, 8), stoneMat);
  step1.position.y = -0.34;
  scene.add(step1);
  const step2 = new THREE.Mesh(new THREE.CylinderGeometry(1.06, 1.22, 0.20, 8), stoneMat);
  step2.position.y = -0.14;
  scene.add(step2);
  const rimRing = new THREE.Mesh(new THREE.TorusGeometry(1.06, 0.045, 6, 16), trimMat);
  rimRing.rotation.x = Math.PI * 0.5;
  rimRing.position.y = -0.02;
  scene.add(rimRing);

  const flameMats = [];
  for (const sx of [-2.15, 2.15]) {
    const col = buildFlutedPillar(0.28, 3.2, 8, stoneMat, trimMat);
    col.position.set(sx, -0.45, -1.65);
    scene.add(col);
    const fl = buildFirePlumeCluster(0.68, 1.05, sx * 2.1, 'fire_brazier');
    fl.group.position.set(sx * 0.82, 0.55, -1.15);
    scene.add(fl.group);
    flameMats.push(fl.material);
  }

  const stageAnchor = new THREE.Group();
  stageAnchor.position.set(0, 0.96, 0);
  scene.add(stageAnchor);

  _showcaseBundle = { scene, cam, stageAnchor, flameMats, currentKey: '', currentMesh: null };
  return _showcaseBundle;
}

export function renderItemArtifact3D(canvasEl, itemSpec = {}, opts = {}) {
  if (!canvasEl || !isWebGlSupported()) return false;
  const ctx = canvasEl.getContext?.('2d');
  if (!ctx) return false;
  const W = Math.max(120, Math.round(canvasEl.width || 480));
  const H = Math.max(100, Math.round(canvasEl.height || 300));
  const ascii = ensureShowcaseAscii(W, H);
  if (!ascii) return false;
  const bundle = ensureShowcaseSceneBundle(ascii);

  const specKey = JSON.stringify({
    k: itemSpec.kind || itemSpec.weaponType || itemSpec.slot || 'sword',
    p: itemSpec.primaryHex || itemSpec.colorHex || '#cbd5e1',
    a: itemSpec.accentHex || itemSpec.trimHex || '#f59e0b',
    g: itemSpec.glowHex || itemSpec.elementColor || '#38bdf8',
  });
  if (bundle.currentKey !== specKey) {
    if (bundle.currentMesh) {
      bundle.stageAnchor.remove(bundle.currentMesh);
      bundle.currentMesh.traverse((o) => {
        if (o.geometry?.dispose) o.geometry.dispose();
        if (o.material?.dispose) o.material.dispose();
      });
    }
    bundle.currentMesh = buildShowcaseArtifactMesh(itemSpec);
    bundle.stageAnchor.add(bundle.currentMesh);
    bundle.currentKey = specKey;
  }

  const t = (Number(opts.tick) || 0) / 60;
  bundle.stageAnchor.rotation.y = Number.isFinite(opts.yaw) ? opts.yaw : t * 0.85;
  bundle.stageAnchor.position.y = 0.96 + Math.sin(t * 2.1) * 0.08;
  for (let i = 0; i < bundle.flameMats.length; i++) {
    bundle.flameMats[i].uniforms.uTime.value = t;
  }
  bundle.cam.aspect = W / Math.max(1, H);
  bundle.cam.updateProjectionMatrix();
  const webglCanvas = ascii.render(bundle.scene, bundle.cam, {
    time: t,
    shadowFloorHex: '#04060c',
    exposure: 1.15,
    passMode: opts.passMode,
  });
  if (!webglCanvas) return false;
  ctx.clearRect(0, 0, W, H);
  if ('imageSmoothingEnabled' in ctx) ctx.imageSmoothingEnabled = false;
  ctx.drawImage(webglCanvas, 0, 0, W, H);
  return true;
}

export function renderPartPreview3D(canvasEl, partSpec = {}, opts = {}) {
  return renderItemArtifact3D(canvasEl, {
    kind: partSpec.category || partSpec.slot || partSpec.id || 'helm',
    primaryHex: partSpec.primaryHex || partSpec.colorHex || '#94a3b8',
    accentHex: partSpec.accentHex || '#e2b857',
    glowHex: partSpec.glowHex || '#38bdf8',
  }, opts);
}

export const DIAGNOSTIC_MATERIAL_LIST_9 = Object.freeze([
  'STONE',
  'METAL',
  'WOOD',
  'FABRIC',
  'FUR',
  'FIRE',
  'ICE',
  'WATER',
  'CRYSTAL',
]);

let _diagMaterialAscii = null;
let _diagMaterialBundle = null;

function _ensureDiagnosticMaterialScene(ascii) {
  if (_diagMaterialBundle) return _diagMaterialBundle;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x060912);
  applyUnifiedStudioEnvironment(ascii.renderer, scene, { intensity: 0.78 });

  // Identical lighting rig across all 9 diagnostic materials
  const hemi = new THREE.HemisphereLight(0xa8c4e8, 0x1a1e2e, 0.75);
  scene.add(hemi);
  const key = new THREE.DirectionalLight(0xfff1dc, 2.15);
  key.position.set(6, 9, 8);
  key.castShadow = true;
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x74b4f8, 0.95);
  rim.position.set(-7, 5, -5);
  scene.add(rim);

  const cam = new THREE.OrthographicCamera(-5.4, 5.4, 3.375, -3.375, 0.1, 40);
  cam.position.set(0, 1.35, 11.5);
  cam.lookAt(0, 0.1, 0);

  // Identical sculpted geometry per cell: faceted orb + beveled monolith + stepped plinth
  const orbGeo = new THREE.IcosahedronGeometry(0.66, 2);
  const monolithGeo = new THREE.CylinderGeometry(0.46, 0.56, 0.96, 8);
  const plinthGeo = new THREE.BoxGeometry(1.48, 0.18, 1.18);

  const specs = [
    { family: 'STONE',   color: 0x8b949e, roughness: 0.88, metalness: 0.04, pbr: 'stone_brick' },
    { family: 'METAL',   color: 0xb0bccb, roughness: 0.34, metalness: 0.84, pbr: 'weathered_iron' },
    { family: 'WOOD',    color: 0x8c5a38, roughness: 0.84, metalness: 0.04, pbr: 'wood' },
    { family: 'FABRIC',  color: 0xa63246, roughness: 0.90, metalness: 0.02, pbr: 'woven_tapestry' },
    { family: 'FUR',     color: 0x9b7e62, roughness: 0.95, metalness: 0.00, pbr: 'moss' },
    { family: 'FIRE',    color: 0xff8a2b, roughness: 0.28, metalness: 0.04, emissive: 0xe85a14, emissiveIntensity: 0.65, pbr: 'cracked_basalt' },
    { family: 'ICE',     color: 0x9ce2ff, roughness: 0.18, metalness: 0.12, emissive: 0x1e6088, emissiveIntensity: 0.20, pbr: 'stained_crystal' },
    { family: 'WATER',   color: 0x3ba6c9, roughness: 0.22, metalness: 0.10, emissive: 0x0e445e, emissiveIntensity: 0.18, pbr: 'carved_marble' },
    { family: 'CRYSTAL', color: 0xb78eff, roughness: 0.16, metalness: 0.22, emissive: 0x4f2c8c, emissiveIntensity: 0.34, pbr: 'stained_crystal' },
  ];

  const pedestals = [];
  const colStep = 3.25;
  const rowStep = 2.08;
  for (let i = 0; i < specs.length; i++) {
    const sp = specs[i];
    const col = i % 3;
    const row = Math.floor(i / 3);
    const gx = (col - 1) * colStep;
    const gy = (1 - row) * rowStep;

    const mat = makePbrMaterial(sp.pbr, {
      color: sp.color,
      roughness: sp.roughness,
      metalness: sp.metalness,
      materialFamily: sp.family,
      normalScale: 0.92,
      seed: 11 + i * 7,
    });
    if (sp.emissive) {
      mat.emissive = new THREE.Color(sp.emissive);
      mat.emissiveIntensity = sp.emissiveIntensity ?? 0.35;
    }

    const grp = new THREE.Group();
    grp.position.set(gx, gy - 0.15, 0);

    const plinth = new THREE.Mesh(plinthGeo, mat);
    plinth.position.set(0, -0.58, 0);
    grp.add(plinth);

    const mono = new THREE.Mesh(monolithGeo, mat);
    mono.position.set(-0.42, -0.02, -0.06);
    mono.rotation.y = 0.35;
    grp.add(mono);

    const orb = new THREE.Mesh(orbGeo, mat);
    orb.position.set(0.38, 0.16, 0.10);
    grp.add(orb);

    scene.add(grp);
    pedestals.push({ family: sp.family, group: grp, orb, mono, material: mat });
  }

  _diagMaterialBundle = { scene, cam, pedestals, specs };
  return _diagMaterialBundle;
}

/**
 * Renders the Wave-1 9-Material Diagnostic Scene (STONE, METAL, WOOD, FABRIC, FUR, FIRE, ICE, WATER, CRYSTAL)
 * with identical geometry, camera, and 3-point lighting, returning real GPU glyph-selection telemetry
 * and per-material glyph frequency tables.
 */
export function renderDiagnosticMaterialScene3D(canvasEl, opts = {}) {
  if (!canvasEl) return { ok: false, reason: 'no_canvas' };
  const W = Math.max(320, Math.round(Number(opts.width || canvasEl.width) || 960));
  const H = Math.max(240, Math.round(Number(opts.height || canvasEl.height) || 600));
  if (canvasEl.width !== W) canvasEl.width = W;
  if (canvasEl.height !== H) canvasEl.height = H;
  const ctx = canvasEl.getContext('2d');
  if (!ctx) return { ok: false, reason: 'no_2d_ctx' };

  if (!_diagMaterialAscii) {
    _diagMaterialAscii = createWebglAsciiRenderer({
      rendererId: 'diagnostic_9mat',
      width: W,
      height: H,
      atlasSize: opts.atlasSize ?? 128,
      legibleCellW: opts.legibleCellW ?? 6,
      legibleCellH: opts.legibleCellH ?? 8,
      shadowFloorHex: '#04060c',
      exposure: 1.15,
    });
  }
  if (!_diagMaterialAscii.supported) {
    return { ok: false, reason: 'no_webgl' };
  }
  _diagMaterialAscii.setSize(W, H);
  const desiredAtlas = opts.atlasSize ?? 128;
  if (_diagMaterialAscii.atlas?.count !== desiredAtlas) {
    _diagMaterialAscii.setAtlasSize(desiredAtlas);
  }
  const bundle = _ensureDiagnosticMaterialScene(_diagMaterialAscii);
  const t = Number(opts.time) || 0;
  for (let i = 0; i < bundle.pedestals.length; i++) {
    const p = bundle.pedestals[i];
    p.orb.rotation.y = 0.45 + t * 0.35;
    p.orb.rotation.x = 0.22;
    p.mono.rotation.y = 0.35 + t * 0.20;
  }

  const webglCanvas = _diagMaterialAscii.render(bundle.scene, bundle.cam, {
    time: t,
    shadowFloorHex: '#04060c',
    exposure: 1.15,
    passMode: opts.passMode || 'FINAL_ASCII',
  });
  if (!webglCanvas) return { ok: false, reason: 'render_failed' };

  ctx.clearRect(0, 0, W, H);
  if ('imageSmoothingEnabled' in ctx) ctx.imageSmoothingEnabled = false;
  ctx.drawImage(webglCanvas, 0, 0, W, H);

  // Subtle clean material label chips on top-left of each 3x3 cell for unambiguous visual review
  if (opts.drawLabels !== false) {
    const cw = W / 3;
    const ch = H / 3;
    ctx.save();
    ctx.font = 'bold 12px "JetBrains Mono", monospace';
    ctx.textBaseline = 'top';
    for (let i = 0; i < DIAGNOSTIC_MATERIAL_LIST_9.length; i++) {
      const fam = DIAGNOSTIC_MATERIAL_LIST_9[i];
      const col = i % 3;
      const row = Math.floor(i / 3);
      const x = Math.round(col * cw + 10);
      const y = Math.round(row * ch + 8);
      ctx.fillStyle = 'rgba(6, 10, 20, 0.82)';
      ctx.fillRect(x - 4, y - 2, 108, 18);
      ctx.strokeStyle = 'rgba(212, 175, 55, 0.55)';
      ctx.strokeRect(x - 4, y - 2, 108, 18);
      ctx.fillStyle = '#f5d67b';
      ctx.fillText(`${i + 1}. ${fam}`, x + 2, y + 1);
    }
    ctx.restore();
  }

  const telemetry = _diagMaterialAscii.sampleGlyphUsageTelemetry(2);
  const diagnostics = _diagMaterialAscii.getDiagnostics();
  return {
    ok: true,
    materials: DIAGNOSTIC_MATERIAL_LIST_9,
    telemetry,
    diagnostics,
  };
}

export const BIOME_ARCHITECTURE_GLB_URLS = Object.freeze({
  obsidian_courtyard: '/models/glb/props/obsidian_dougong_pillar.glb',
  amber_catacombs: '/models/glb/props/zimbabwe_chevron_monolith.glb',
  sunken_foundry: '/models/glb/props/coricancha_crucible_pylon.glb',
  briar_abyss: '/models/glb/props/taprohm_marajoara_root_pier.glb',
  astral_sanctum: '/models/glb/props/intihuatana_armillary_spire.glb',
});

let _lastArenaFrameInfo = null;
let _lastActiveAsciiRenderer = null;
let _threeWorldPerfProbeEnabled = false;

export function setThreeWorldPerfProbeEnabled(enabled) {
  _threeWorldPerfProbeEnabled = Boolean(enabled);
  const targets = [_titleAscii, _arenaAscii, _portraitAscii, _showcaseAscii, _diagMaterialAscii];
  for (let i = 0; i < targets.length; i++) {
    targets[i]?.setPerfProbeEnabled?.(_threeWorldPerfProbeEnabled);
  }
  return _threeWorldPerfProbeEnabled;
}

export function getLastRenderStats(target = 'active') {
  let r = _lastActiveAsciiRenderer;
  if (target === 'title' && _titleAscii) r = _titleAscii;
  else if (target === 'arena' && _arenaAscii) r = _arenaAscii;
  else if (target === 'portrait' && _portraitAscii) r = _portraitAscii;
  else if (target === 'showcase' && _showcaseAscii) r = _showcaseAscii;
  else if (target === 'diagnostic' && _diagMaterialAscii) r = _diagMaterialAscii;
  if (!r) return null;
  if (_threeWorldPerfProbeEnabled && typeof r.setPerfProbeEnabled === 'function') {
    r.setPerfProbeEnabled(true);
  }
  return typeof r.getLastRenderStats === 'function' ? r.getLastRenderStats() : null;
}

export function getGpuMemoryEstimate(target = 'active') {
  let r = _lastActiveAsciiRenderer;
  if (target === 'title' && _titleAscii) r = _titleAscii;
  else if (target === 'arena' && _arenaAscii) r = _arenaAscii;
  else if (target === 'portrait' && _portraitAscii) r = _portraitAscii;
  else if (target === 'showcase' && _showcaseAscii) r = _showcaseAscii;
  else if (target === 'diagnostic' && _diagMaterialAscii) r = _diagMaterialAscii;
  if (!r || typeof r.getGpuMemoryEstimate !== 'function') return null;
  return r.getGpuMemoryEstimate();
}

export function sampleActiveGlyphTelemetry(target = 'active', stride = 2) {
  let renderer = _lastActiveAsciiRenderer;
  if (target === 'title' && _titleAscii) renderer = _titleAscii;
  else if (target === 'arena' && _arenaAscii) renderer = _arenaAscii;
  else if (target === 'portrait' && _portraitAscii) renderer = _portraitAscii;
  else if (target === 'showcase' && _showcaseAscii) renderer = _showcaseAscii;
  else if (target === 'diagnostic' && _diagMaterialAscii) renderer = _diagMaterialAscii;
  if (!renderer || typeof renderer.sampleGlyphUsageTelemetry !== 'function') return null;
  return renderer.sampleGlyphUsageTelemetry(stride);
}

export function getThreeWorldDiagnostics() {
  return {
    bakePitchDeg: BAKE_PITCH_DEG,
    floorSquash: FLOOR_SQUASH,
    heightScale: HEIGHT_SCALE,
    webglSupported: isWebGlSupported(),
    shaderPassMode: getActiveShaderPassMode(),
    shaderDiagnostics: getGlobalShaderDiagnostics(),
    biomePropGlbs: BIOME_ARCHITECTURE_GLB_URLS,
    materialFamiliesCount: MATERIAL_FAMILIES_15.length,
    titleAscii: _titleAscii?.getDiagnostics?.() || null,
    arenaAscii: _arenaAscii?.getDiagnostics?.() || null,
    portraitAscii: _portraitAscii?.getDiagnostics?.() || null,
    showcaseAscii: _showcaseAscii?.getDiagnostics?.() || null,
    diagnosticAscii: _diagMaterialAscii?.getDiagnostics?.() || null,
    lastArenaFrame: _lastArenaFrameInfo,
    lastRenderStats: _lastActiveAsciiRenderer?.getLastRenderStats?.() || null,
  };
}

export function disposeThreeWorldScenes() {
  if (_titleSceneBundle) { _titleSceneBundle.dispose(); _titleSceneBundle = null; }
  if (_titleAscii) { _titleAscii.dispose(); _titleAscii = null; }
  _lastTitleRenderCanvas = null;
  _lastTitleRenderKey = '';
  _lastTitleRenderMs = -1e9;
  if (_arenaSceneBundle) { _arenaSceneBundle.dispose(); _arenaSceneBundle = null; }
  if (_arenaAscii) { _arenaAscii.dispose(); _arenaAscii = null; }
  if (_portraitSceneBundle) {
    for (const e of _portraitSceneBundle.rigCache.values()) { try { disposeRigResources(e.rig); } catch (_) {} }
    _portraitSceneBundle.rigCache.clear();
    _portraitSceneBundle = null;
  }
  if (_portraitAscii) { _portraitAscii.dispose(); _portraitAscii = null; }
  if (_showcaseBundle) {
    _showcaseBundle.scene.traverse((o) => {
      if (o.geometry?.dispose) o.geometry.dispose();
      if (o.material?.dispose) o.material.dispose();
    });
    _showcaseBundle = null;
  }
  if (_showcaseAscii) { _showcaseAscii.dispose(); _showcaseAscii = null; }
  if (_diagMaterialBundle) {
    _diagMaterialBundle.scene.traverse((o) => {
      if (o.geometry?.dispose) o.geometry.dispose();
      if (o.material?.dispose) o.material.dispose();
    });
    _diagMaterialBundle = null;
  }
  if (_diagMaterialAscii) { _diagMaterialAscii.dispose(); _diagMaterialAscii = null; }
  for (const tex of _biomeAlbedoCache.values()) {
    try { tex?.dispose?.(); } catch (_) {}
  }
  _biomeAlbedoCache.clear();
}
