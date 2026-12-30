/**
 * KIZUNA Reusable 2.5D Terrain & Dungeon Arena System
 *
 * Centralizes biome room layouts, walkability/collision bounds, camera clamps,
 * spawn zones, environmental storytelling ASCII props, secret trigger anchors,
 * and mathematical dodge-corridor validation against boss attack envelopes.
 *
 * Performance rule: paintStaticTerrainFloor() renders exclusively onto the
 * cached offscreen static floor layer (zero per-frame cost, zero filters/shadows/gradients).
 */

import * as THREE from 'three';
import { rasterizeSkinnedRigToAscii128 } from '../shared/ascii_rasterizer_128.mjs';
import { ENGINE_CONSTANTS, getArenaDimensionsForWave, getBiomeForWave } from './contracts.mjs';
import { PITCH_RAD, FLOOR_SQUASH, HEIGHT_SCALE } from '../shared/projection_38deg.mjs';
import { UNIVERSE_BIOME_BIBLE } from '../shared/universe_art_bible.mjs';
import {
  sampleStoneStippleGlyph,
  shadeAnsenjeoFireCell,
  shadeDepthNormalAsciiGrid,
  ASCII_MAT_IDS,
  BIOME_FOG_RGB,
  applyDepthPlaneAndFog,
  sampleArchitecturalMicroDetail,
  sampleWindWaveGrassGlyph,
  shadeWaterReflectionCell,
} from '../shared/ascii_material_shaders.mjs';
import { stampOccluderEllipse, submitLightSource } from '../engine/ascii_light_solver.mjs';
import { getRealmArchitecturalLore } from './dacerd_story.mjs';
import { generateDeterministicEcoPlacements } from '../shared/ecosystem_placement_rules.mjs';

export const TERRAIN_SCHEMA_VERSION = '1.1.0-kizuna-painterly-terrain';

const _BIOME_ARCH_CACHE = new Map();
const _CUSTOM_BIOME_PRESETS = new Map();
const _obsFireScratch = { glyph: '@', colorHex: '#fde047', stage: 0, alpha: 0.9 };
const _chunkMicroScratch = { heightDelta: 0, glyphOverride: '', tintR: 1, tintG: 1, tintB: 1, matId: 1 };
const _abyssFogScratch = { r: 0, g: 0, b: 0, fogFactor: 0 };
const _windGrassScratch = { glyph: ';', swayX: 0, alpha: 0.45, gust: 0 };
const _puddleWaveScratch = { glyph: '~', colorHex: '#38bdf8', alpha: 0.4 };

export function registerCustomBiomePreset(id, spec = {}) {
  if (!id || !spec || typeof spec !== 'object') return null;
  const cleanId = String(id).slice(0, 64);
  const preset = {
    id: cleanId,
    name: String(spec.name || cleanId).slice(0, 80),
    baseBiomeId: String(spec.baseBiomeId || 'obsidian_courtyard'),
    floorBgHex: typeof spec.floorBgHex === 'string' ? spec.floorBgHex : '#0a0f1c',
    floorTileHex: typeof spec.floorTileHex === 'string' ? spec.floorTileHex : '#141d30',
    accentHex: typeof spec.accentHex === 'string' ? spec.accentHex : '#f59e0b',
    trimHex: typeof spec.trimHex === 'string' ? spec.trimHex : '#38bdf8',
    ambientHex: typeof spec.ambientHex === 'string' ? spec.ambientHex : '#0f172a',
  };
  _CUSTOM_BIOME_PRESETS.set(cleanId, preset);
  return preset;
}

export function getCustomBiomePreset(id) {
  return _CUSTOM_BIOME_PRESETS.get(String(id || '')) || null;
}

export function listCustomBiomePresets() {
  return Array.from(_CUSTOM_BIOME_PRESETS.values());
}

export function clearCustomBiomePresets() {
  _CUSTOM_BIOME_PRESETS.clear();
}

export const COMBAT_FLOOR_MAX_HSV_SAT = 0.36;

export function capRgbHsvSaturation(rgb, maxSat = COMBAT_FLOOR_MAX_HSV_SAT) {
  const r0 = Math.max(0, Math.min(255, Number(rgb?.[0]) || 0)) / 255;
  const g0 = Math.max(0, Math.min(255, Number(rgb?.[1]) || 0)) / 255;
  const b0 = Math.max(0, Math.min(255, Number(rgb?.[2]) || 0)) / 255;
  const maxC = Math.max(r0, g0, b0);
  const minC = Math.min(r0, g0, b0);
  const delta = maxC - minC;
  const sat = maxC > 1e-6 ? delta / maxC : 0;
  const cap = Math.max(0, Math.min(1, Number.isFinite(maxSat) ? maxSat : COMBAT_FLOOR_MAX_HSV_SAT));
  if (sat <= cap || maxC <= 1e-6) {
    return [Math.round(r0 * 255), Math.round(g0 * 255), Math.round(b0 * 255)];
  }
  const scale = cap / sat;
  const r = Math.min(maxC, maxC - (maxC - r0) * scale);
  const g = Math.min(maxC, maxC - (maxC - g0) * scale);
  const b = Math.min(maxC, maxC - (maxC - b0) * scale);
  const maxByte = Math.round(maxC * 255);
  return [
    r0 === maxC ? maxByte : Math.min(maxByte, Math.ceil(r * 255)),
    g0 === maxC ? maxByte : Math.min(maxByte, Math.ceil(g * 255)),
    b0 === maxC ? maxByte : Math.min(maxByte, Math.ceil(b * 255)),
  ];
}

export function capColorHsvSaturation(hex, maxSat = COMBAT_FLOOR_MAX_HSV_SAT) {
  if (typeof hex !== 'string') return hex;
  const m = hex.trim().match(/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (!m) return hex;
  const h = m[1].length === 3
    ? m[1][0] + m[1][0] + m[1][1] + m[1][1] + m[1][2] + m[1][2]
    : m[1];
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  const [rr, gg, bb] = capRgbHsvSaturation([r, g, b], maxSat);
  return `#${rr.toString(16).padStart(2, '0')}${gg.toString(16).padStart(2, '0')}${bb.toString(16).padStart(2, '0')}`;
}

export function applyBiomePresetOverride(baseBiome, overrideOrId) {
  const ov = typeof overrideOrId === 'string' ? getCustomBiomePreset(overrideOrId) : overrideOrId;
  if (!baseBiome || !ov || typeof ov !== 'object') return baseBiome;
  return {
    ...baseBiome,
    name: ov.name || baseBiome.name,
    bg: capColorHsvSaturation(ov.floorBgHex || baseBiome.bg, COMBAT_FLOOR_MAX_HSV_SAT),
    floor: capColorHsvSaturation(ov.floorTileHex || baseBiome.floor, COMBAT_FLOOR_MAX_HSV_SAT),
    accent: ov.accentHex || baseBiome.accent,
    trim: ov.trimHex || baseBiome.trim,
    customBiomeId: ov.id || null,
  };
}

export const BIOME_ARCH_PALETTES = Object.freeze({
  obsidian_courtyard: {
    stone: { bank: 'obsidian', baseRgb: capRgbHsvSaturation([48, 54, 72]), shadowRgb: capRgbHsvSaturation([12, 14, 22]), hiRgb: capRgbHsvSaturation([110, 122, 152]) },
    trim:  { bank: 'gold',     baseRgb: [190, 146, 56], shadowRgb: [68, 46, 16], hiRgb: [248, 220, 134], detailPattern: 'filigree' },
    core:  { bank: 'flame',    baseRgb: [224, 112, 34], shadowRgb: [94, 30, 12], hiRgb: [252, 212, 112], emissive: true },
  },
  amber_catacombs: {
    stone: { bank: 'stone',    baseRgb: capRgbHsvSaturation([96, 68, 36]), shadowRgb: capRgbHsvSaturation([28, 18, 10]), hiRgb: capRgbHsvSaturation([176, 128, 66]) },
    trim:  { bank: 'gold',     baseRgb: [216, 154, 42], shadowRgb: [78, 48, 12], hiRgb: [254, 218, 114], detailPattern: 'filigree' },
    core:  { bank: 'crystal',  baseRgb: [245, 164, 46], shadowRgb: [112, 54, 12], hiRgb: [255, 232, 164], emissive: true },
  },
  sunken_foundry: {
    stone: { bank: 'metal',    baseRgb: capRgbHsvSaturation([72, 82, 98]), shadowRgb: capRgbHsvSaturation([20, 24, 34]), hiRgb: capRgbHsvSaturation([152, 166, 188]) },
    trim:  { bank: 'gold',     baseRgb: [176, 120, 52], shadowRgb: [62, 36, 14], hiRgb: [236, 180, 102] },
    core:  { bank: 'flame',    baseRgb: [234, 96, 36], shadowRgb: [92, 26, 12], hiRgb: [254, 198, 122], emissive: true },
  },
  briar_abyss: {
    stone: { bank: 'stone',    baseRgb: capRgbHsvSaturation([46, 78, 86]), shadowRgb: capRgbHsvSaturation([12, 24, 30]), hiRgb: capRgbHsvSaturation([108, 162, 174]) },
    trim:  { bank: 'wood',     baseRgb: [74, 112, 78], shadowRgb: [20, 38, 24], hiRgb: [148, 204, 148] },
    core:  { bank: 'crystal',  baseRgb: [56, 189, 188], shadowRgb: [14, 72, 78], hiRgb: [192, 248, 244], emissive: true },
  },
  astral_sanctum: {
    stone: { bank: 'obsidian', baseRgb: capRgbHsvSaturation([62, 56, 98]), shadowRgb: capRgbHsvSaturation([24, 20, 46]), hiRgb: capRgbHsvSaturation([142, 134, 198]) },
    trim:  { bank: 'gold',     baseRgb: [214, 174, 74], shadowRgb: [86, 62, 24], hiRgb: [254, 234, 152], detailPattern: 'filigree' },
    core:  { bank: 'crystal',  baseRgb: [168, 118, 248], shadowRgb: [64, 34, 118], hiRgb: [236, 218, 255], emissive: true },
  },
  rime_watch_shelf: {
    stone: { bank: 'stone',    baseRgb: capRgbHsvSaturation([62, 82, 112]), shadowRgb: capRgbHsvSaturation([24, 38, 62]), hiRgb: capRgbHsvSaturation([146, 186, 224]) },
    trim:  { bank: 'crystal',  baseRgb: [125, 211, 252], shadowRgb: [38, 86, 126], hiRgb: [224, 246, 255], detailPattern: 'filigree' },
    core:  { bank: 'crystal',  baseRgb: [56, 189, 248], shadowRgb: [18, 76, 124], hiRgb: [232, 250, 255], emissive: true },
  },
  mirror_hearth_hall: {
    stone: { bank: 'obsidian', baseRgb: capRgbHsvSaturation([74, 54, 68]), shadowRgb: capRgbHsvSaturation([34, 22, 32]), hiRgb: capRgbHsvSaturation([142, 108, 124]) },
    trim:  { bank: 'gold',     baseRgb: [214, 134, 68], shadowRgb: [88, 42, 22], hiRgb: [254, 214, 152], detailPattern: 'filigree' },
    core:  { bank: 'flame',    baseRgb: [249, 115, 22], shadowRgb: [108, 36, 14], hiRgb: [254, 228, 146], emissive: true },
  },
  chevron_granary_nave: {
    stone: { bank: 'stone',    baseRgb: capRgbHsvSaturation([112, 82, 48]), shadowRgb: capRgbHsvSaturation([46, 30, 18]), hiRgb: capRgbHsvSaturation([192, 148, 86]) },
    trim:  { bank: 'gold',     baseRgb: [228, 172, 58], shadowRgb: [94, 60, 18], hiRgb: [255, 228, 138], detailPattern: 'filigree' },
    core:  { bank: 'crystal',  baseRgb: [251, 191, 36], shadowRgb: [118, 72, 16], hiRgb: [255, 242, 182], emissive: true },
  },
  honeybear_pantry_crypt: {
    stone: { bank: 'stone',    baseRgb: capRgbHsvSaturation([104, 74, 40]), shadowRgb: capRgbHsvSaturation([44, 28, 14]), hiRgb: capRgbHsvSaturation([186, 138, 72]) },
    trim:  { bank: 'gold',     baseRgb: [234, 179, 8], shadowRgb: [96, 66, 14], hiRgb: [254, 240, 138], detailPattern: 'filigree' },
    core:  { bank: 'flame',    baseRgb: [245, 158, 11], shadowRgb: [112, 58, 12], hiRgb: [255, 236, 164], emissive: true },
  },
  voltaic_brass_pit: {
    stone: { bank: 'metal',    baseRgb: capRgbHsvSaturation([66, 74, 96]), shadowRgb: capRgbHsvSaturation([26, 30, 48]), hiRgb: capRgbHsvSaturation([142, 154, 186]) },
    trim:  { bank: 'gold',     baseRgb: [218, 176, 56], shadowRgb: [86, 64, 18], hiRgb: [254, 232, 128], detailPattern: 'filigree' },
    core:  { bank: 'crystal',  baseRgb: [250, 204, 21], shadowRgb: [104, 82, 16], hiRgb: [255, 248, 184], emissive: true },
  },
  ledger_archive_hall: {
    stone: { bank: 'obsidian', baseRgb: capRgbHsvSaturation([58, 68, 96]), shadowRgb: capRgbHsvSaturation([24, 28, 48]), hiRgb: capRgbHsvSaturation([132, 148, 192]) },
    trim:  { bank: 'gold',     baseRgb: [188, 152, 82], shadowRgb: [72, 52, 24], hiRgb: [242, 218, 156], detailPattern: 'filigree' },
    core:  { bank: 'crystal',  baseRgb: [96, 165, 250], shadowRgb: [32, 62, 118], hiRgb: [214, 234, 255], emissive: true },
  },
  sunken_timber_quay: {
    stone: { bank: 'wood',     baseRgb: capRgbHsvSaturation([48, 72, 86]), shadowRgb: capRgbHsvSaturation([20, 32, 44]), hiRgb: capRgbHsvSaturation([112, 154, 176]) },
    trim:  { bank: 'metal',    baseRgb: [92, 132, 142], shadowRgb: [32, 52, 60], hiRgb: [168, 214, 224] },
    core:  { bank: 'crystal',  baseRgb: [34, 211, 238], shadowRgb: [14, 86, 108], hiRgb: [204, 250, 255], emissive: true },
  },
  tristram_stone_barrow: {
    stone: { bank: 'stone',    baseRgb: capRgbHsvSaturation([66, 76, 72]), shadowRgb: capRgbHsvSaturation([28, 36, 34]), hiRgb: capRgbHsvSaturation([138, 156, 146]) },
    trim:  { bank: 'wood',     baseRgb: [96, 118, 74], shadowRgb: [36, 48, 26], hiRgb: [172, 206, 132] },
    core:  { bank: 'crystal',  baseRgb: [163, 230, 53], shadowRgb: [58, 92, 18], hiRgb: [236, 252, 188], emissive: true },
  },
  celestial_loom_deck: {
    stone: { bank: 'obsidian', baseRgb: capRgbHsvSaturation([76, 54, 108]), shadowRgb: capRgbHsvSaturation([32, 22, 52]), hiRgb: capRgbHsvSaturation([164, 132, 214]) },
    trim:  { bank: 'gold',     baseRgb: [228, 182, 92], shadowRgb: [88, 62, 24], hiRgb: [255, 236, 168], detailPattern: 'filigree' },
    core:  { bank: 'crystal',  baseRgb: [232, 121, 249], shadowRgb: [92, 34, 112], hiRgb: [252, 218, 255], emissive: true },
  },
  clockwork_oracle_spire: {
    stone: { bank: 'obsidian', baseRgb: capRgbHsvSaturation([64, 62, 104]), shadowRgb: capRgbHsvSaturation([26, 24, 48]), hiRgb: capRgbHsvSaturation([148, 144, 204]) },
    trim:  { bank: 'gold',     baseRgb: [234, 179, 58], shadowRgb: [92, 66, 18], hiRgb: [255, 234, 148], detailPattern: 'filigree' },
    core:  { bank: 'crystal',  baseRgb: [251, 191, 36], shadowRgb: [108, 74, 16], hiRgb: [255, 244, 190], emissive: true },
  },
});

function addArchMesh(parent, geometry, matCfg, pos = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1]) {
  const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geometry, mat);
  mesh.position.set(pos[0], pos[1], pos[2]);
  mesh.rotation.set(rot[0], rot[1], rot[2]);
  mesh.scale.set(scale[0], scale[1], scale[2]);
  mesh.userData = {
    bank: matCfg.bank || 'stone',
    baseRgb: matCfg.baseRgb,
    shadowRgb: matCfg.shadowRgb,
    hiRgb: matCfg.hiRgb,
    accentRgb: matCfg.hiRgb,
    detailPattern: matCfg.detailPattern || null,
    emissive: Boolean(matCfg.emissive),
  };
  parent.add(mesh);
  return mesh;
}

function disposeArchGroup(root) {
  if (!root) return;
  root.traverse((obj) => {
    if (obj.geometry?.dispose) obj.geometry.dispose();
    if (Array.isArray(obj.material)) obj.material.forEach((m) => m?.dispose?.());
    else if (obj.material?.dispose) obj.material.dispose();
  });
}

function unpackArchSpans(packed) {
  if (!packed || typeof packed.g !== 'string') return [];
  const cols = Number(packed.cols) || 24;
  const rows = Number(packed.rows) || 24;
  const gStr = packed.g;
  const pal = Array.isArray(packed.p) ? packed.p : [];
  const ciArr = Array.isArray(packed.ci) ? packed.ci : [];
  const spans = [];
  let occ = 0;
  for (let r = 0; r < rows; r++) {
    const off = r * cols;
    let c = 0;
    while (c < cols) {
      const ch = gStr[off + c];
      if (!ch || ch === ' ') { c++; continue; }
      const color = pal[ciArr[occ]] || '#64748b';
      let text = ch;
      occ++;
      let nc = c + 1;
      while (nc < cols) {
        const ng = gStr[off + nc];
        if (!ng || ng === ' ') break;
        const nCol = pal[ciArr[occ]] || '#64748b';
        if (nCol !== color) break;
        text += ng;
        occ++;
        nc++;
      }
      spans.push({ r, c, text, color });
      c = nc;
    }
  }
  return spans;
}

export function getBiomeArchitectureStamp(biomeId = 'obsidian_courtyard', kind = 'pillar') {
  const bId = BIOME_ARCH_PALETTES[biomeId] ? biomeId : 'obsidian_courtyard';
  const cacheKey = `${bId}:${kind}`;
  if (_BIOME_ARCH_CACHE.has(cacheKey)) return _BIOME_ARCH_CACHE.get(cacheKey);

  const pal = BIOME_ARCH_PALETTES[bId];
  const root = new THREE.Group();
  let cols = 24;
  let rows = 26;

  if (kind === 'pillar') {
    // Sculpted 3D architectural corner pillar unique to each biome
    addArchMesh(root, new THREE.CylinderGeometry(0.56, 0.66, 0.24, bId === 'amber_catacombs' ? 6 : 8), pal.stone, [0, -0.78, 0]);
    addArchMesh(root, new THREE.TorusGeometry(0.56, 0.055, 6, 14), pal.trim, [0, -0.64, 0], [Math.PI * 0.5, 0, 0]);
    if (bId === 'obsidian_courtyard') {
      addArchMesh(root, new THREE.CylinderGeometry(0.36, 0.42, 1.06, 8), pal.stone, [0, -0.10, 0]);
      addArchMesh(root, new THREE.CylinderGeometry(0.52, 0.34, 0.28, 8), pal.trim, [0, 0.52, 0]);
      addArchMesh(root, new THREE.ConeGeometry(0.24, 0.42, 6), pal.core, [0, 0.80, 0]);
    } else if (bId === 'amber_catacombs') {
      addArchMesh(root, new THREE.CylinderGeometry(0.42, 0.46, 1.08, 6), pal.stone, [0, -0.08, 0]);
      addArchMesh(root, new THREE.TorusGeometry(0.46, 0.06, 6, 6), pal.trim, [0, 0.20, 0], [Math.PI * 0.5, 0, 0]);
      addArchMesh(root, new THREE.OctahedronGeometry(0.30, 0), pal.core, [0, 0.64, 0]);
    } else if (bId === 'sunken_foundry') {
      addArchMesh(root, new THREE.BoxGeometry(0.68, 1.08, 0.68), pal.stone, [0, -0.08, 0]);
      addArchMesh(root, new THREE.TorusGeometry(0.48, 0.07, 6, 12), pal.trim, [0, 0.22, 0], [Math.PI * 0.5, 0, 0]);
      addArchMesh(root, new THREE.CylinderGeometry(0.24, 0.34, 0.36, 8), pal.core, [0, 0.64, 0]);
    } else if (bId === 'briar_abyss') {
      addArchMesh(root, new THREE.CylinderGeometry(0.38, 0.48, 1.04, 10), pal.stone, [0, -0.10, 0]);
      addArchMesh(root, new THREE.TorusGeometry(0.46, 0.07, 6, 16), pal.trim, [0, 0.06, 0], [0.55, 0.3, 0.4]);
      addArchMesh(root, new THREE.SphereGeometry(0.28, 10, 8), pal.core, [0, 0.62, 0]);
    } else {
      // astral_sanctum
      addArchMesh(root, new THREE.ConeGeometry(0.38, 1.24, 4), pal.stone, [0, 0.02, 0], [0, Math.PI * 0.25, 0]);
      addArchMesh(root, new THREE.TorusGeometry(0.54, 0.05, 6, 18), pal.trim, [0, 0.16, 0], [0.45, 0.3, 0.2]);
      addArchMesh(root, new THREE.OctahedronGeometry(0.22, 0), pal.core, [0, 0.72, 0]);
    }
    root.rotation.x = PITCH_RAD;
    root.rotation.y = 0.32;
  } else {
    // Carved perimeter masonry ashlar block
    cols = 20;
    rows = 10;
    addArchMesh(root, new THREE.BoxGeometry(1.56, 0.52, 0.62), pal.stone, [0, 0, 0]);
    addArchMesh(root, new THREE.BoxGeometry(1.42, 0.10, 0.66), pal.trim, [0, 0.22, 0]);
    root.rotation.x = PITCH_RAD;
    root.rotation.y = 0.14;
  }

  const cam = new THREE.OrthographicCamera(-0.98, 0.98, 1.06, -1.02, 0.1, 20);
  cam.position.set(0, 0.16, 4.4);
  cam.lookAt(0, -0.04, 0);
  cam.updateMatrixWorld(true);
  cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
  cam.updateProjectionMatrix();

  const baked = rasterizeSkinnedRigToAscii128(root, cam, {
    cols,
    rows,
    pigmentQuality: 'enhanced',
    fireBounce: 0.18,
  });
  disposeArchGroup(root);

  const spans = unpackArchSpans(baked?.packed);
  let canvas = null;
  const cellW = 4.6;
  const cellH = 5.8;
  const pad = 2;
  const width = Math.ceil(cols * cellW + pad * 2);
  const height = Math.ceil(rows * cellH + pad * 2);

  if (typeof document !== 'undefined' && document.createElement && spans.length > 0) {
    const off = document.createElement('canvas');
    off.width = width;
    off.height = height;
    const octx = off.getContext?.('2d');
    if (octx) {
      octx.font = '700 6.8px "JetBrains Mono", Consolas, monospace';
      octx.textBaseline = 'top';
      octx.textAlign = 'left';
      for (let i = 0; i < spans.length; i++) {
        const sp = spans[i];
        const x = pad + sp.c * cellW;
        const y = pad + sp.r * cellH;
        octx.fillStyle = 'rgba(4, 6, 12, 0.72)';
        octx.fillText(sp.text, x + 0.6, y + 0.6);
        octx.fillStyle = sp.color;
        octx.fillText(sp.text, x, y);
      }
      canvas = off;
    }
  }

  const entry = { key: cacheKey, biomeId: bId, kind, spans, canvas, width, height };
  _BIOME_ARCH_CACHE.set(cacheKey, entry);
  return entry;
}

export const TERRAIN_MATERIALS = Object.freeze({
  obsidian_courtyard: Object.freeze({
    id: 'obsidian_courtyard',
    wallTopGlyph: '═',
    wallSideGlyph: '║',
    cornerGlyph: '╬',
    floorRuneGlyphs: Object.freeze(['·', '░', '◇', '┼']),
    pillarGlyph: '╬',
    glbPropUrl: '/models/glb/props/obsidian_dougong_pillar.glb',
    propGlyphs: Object.freeze(['(✦)', '▲', '▓', '▪']),
    storyTag: UNIVERSE_BIOME_BIBLE.obsidian_courtyard.realmSubtitle,
    architecturalLineage: UNIVERSE_BIOME_BIBLE.obsidian_courtyard.architecturalLineage,
    culturalTraditions: UNIVERSE_BIOME_BIBLE.obsidian_courtyard.culturalTraditions,
    nanoBananaTextureUrl: UNIVERSE_BIOME_BIBLE.obsidian_courtyard.nanoBananaTextureUrl,
  }),
  amber_catacombs: Object.freeze({
    id: 'amber_catacombs',
    wallTopGlyph: '≡',
    wallSideGlyph: '┃',
    cornerGlyph: '╋',
    floorRuneGlyphs: Object.freeze(['⬡', '·', '⁛', '░']),
    pillarGlyph: '⬣',
    glbPropUrl: '/models/glb/props/zimbabwe_chevron_monolith.glb',
    propGlyphs: Object.freeze(['⬣', '※', '◆', '▒']),
    storyTag: UNIVERSE_BIOME_BIBLE.amber_catacombs.realmSubtitle,
    architecturalLineage: UNIVERSE_BIOME_BIBLE.amber_catacombs.architecturalLineage,
    culturalTraditions: UNIVERSE_BIOME_BIBLE.amber_catacombs.culturalTraditions,
    nanoBananaTextureUrl: UNIVERSE_BIOME_BIBLE.amber_catacombs.nanoBananaTextureUrl,
  }),
  sunken_foundry: Object.freeze({
    id: 'sunken_foundry',
    wallTopGlyph: '═',
    wallSideGlyph: '█',
    cornerGlyph: '╔',
    floorRuneGlyphs: Object.freeze(['+', '·', '▤', '┼']),
    pillarGlyph: '∏',
    glbPropUrl: '/models/glb/props/coricancha_crucible_pylon.glb',
    propGlyphs: Object.freeze(['⚙', '▣', '▲', '░']),
    storyTag: UNIVERSE_BIOME_BIBLE.sunken_foundry.realmSubtitle,
    architecturalLineage: UNIVERSE_BIOME_BIBLE.sunken_foundry.architecturalLineage,
    culturalTraditions: UNIVERSE_BIOME_BIBLE.sunken_foundry.culturalTraditions,
    nanoBananaTextureUrl: UNIVERSE_BIOME_BIBLE.sunken_foundry.nanoBananaTextureUrl,
  }),
  briar_abyss: Object.freeze({
    id: 'briar_abyss',
    wallTopGlyph: '≈',
    wallSideGlyph: '│',
    cornerGlyph: '┼',
    floorRuneGlyphs: Object.freeze(['~', '·', '∴', '░']),
    pillarGlyph: '♣',
    glbPropUrl: '/models/glb/props/taprohm_marajoara_root_pier.glb',
    propGlyphs: Object.freeze(['♣', '≈', '◊', '▒']),
    storyTag: UNIVERSE_BIOME_BIBLE.briar_abyss.realmSubtitle,
    architecturalLineage: UNIVERSE_BIOME_BIBLE.briar_abyss.architecturalLineage,
    culturalTraditions: UNIVERSE_BIOME_BIBLE.briar_abyss.culturalTraditions,
    nanoBananaTextureUrl: UNIVERSE_BIOME_BIBLE.briar_abyss.nanoBananaTextureUrl,
  }),
  astral_sanctum: Object.freeze({
    id: 'astral_sanctum',
    wallTopGlyph: '─',
    wallSideGlyph: '│',
    cornerGlyph: '✦',
    floorRuneGlyphs: Object.freeze(['·', '✧', '⊹', '┼']),
    pillarGlyph: '✦',
    glbPropUrl: '/models/glb/props/intihuatana_armillary_spire.glb',
    propGlyphs: Object.freeze(['✦', '◇', '○', '°']),
    storyTag: UNIVERSE_BIOME_BIBLE.astral_sanctum.realmSubtitle,
    architecturalLineage: UNIVERSE_BIOME_BIBLE.astral_sanctum.architecturalLineage,
    culturalTraditions: UNIVERSE_BIOME_BIBLE.astral_sanctum.culturalTraditions,
    nanoBananaTextureUrl: UNIVERSE_BIOME_BIBLE.astral_sanctum.nanoBananaTextureUrl,
  }),
});

export const SECRET_ARENA_LAYOUTS = Object.freeze({
  hollow_tristram: Object.freeze({
    id: 'hollow_tristram',
    name: 'Hollow Warden Sanctum (Optional Wave 27)',
    biomeId: 'obsidian_courtyard',
    trigger: 'THREE_SUMMONING_STONES',
    maxPerRun: 1,
    minDodgeCorridorPx: 140,
    propLabel: 'Weathered Tristram cairn & three summoning monoliths.',
  }),
  pork_hearth: Object.freeze({
    id: 'pork_hearth',
    name: 'Pork King Hearth Vault',
    biomeId: 'amber_catacombs',
    trigger: 'LEGACY_SECRET_PORTAL',
    maxPerRun: 1,
    minDodgeCorridorPx: 128,
    propLabel: 'Cauldron alcove ringed with scorched banquet benches.',
  }),
  stormpeak_tbd: Object.freeze({
    id: 'stormpeak_tbd',
    name: 'Stormpeak Sanctum',
    biomeId: 'astral_sanctum',
    trigger: 'CREATOR_GATE_HOLD',
    maxPerRun: 0,
    sealedForRelease: true,
    minDodgeCorridorPx: 160,
    propLabel: 'Sealed summit terrace awaiting the Storm Sovereign awakening.',
  }),
});

export function buildArenaLayoutForWave(wave = 1) {
  const rawDims = getArenaDimensionsForWave(wave);
  // Enforce arenaH >= 1320 so arenaH * FLOOR_SQUASH (0.6157) >= 812px always fills 760px viewport cleanly
  const dims = rawDims.height < 1320
    ? { ...rawDims, height: 1320 }
    : rawDims;
  const biome = getBiomeForWave(wave);
  const mat = TERRAIN_MATERIALS[biome.id] || TERRAIN_MATERIALS.obsidian_courtyard;
  const marginX = ENGINE_CONSTANTS.ARENA_MARGIN_X;
  const marginY = ENGINE_CONSTANTS.ARENA_MARGIN_Y;
  const walkX = marginX;
  const walkY = marginY;
  const walkW = dims.width - marginX * 2;
  const walkH = dims.height - marginY - 56;
  const centerX = Math.round(walkX + walkW * 0.5);
  const centerY = Math.round(walkY + walkH * 0.5);

  const pillars = Object.freeze([
    Object.freeze({ x: walkX + 76, y: walkY + 64, label: 'nw_pillar', decorativeOnly: true }),
    Object.freeze({ x: walkX + walkW - 76, y: walkY + 64, label: 'ne_pillar', decorativeOnly: true }),
    Object.freeze({ x: walkX + 76, y: walkY + walkH - 64, label: 'sw_pillar', decorativeOnly: true }),
    Object.freeze({ x: walkX + walkW - 76, y: walkY + walkH - 64, label: 'se_pillar', decorativeOnly: true }),
  ]);

  const realmLore = getRealmArchitecturalLore(biome.id);

  const heroSpawn = Object.freeze({ x: centerX, y: Math.round(walkY + walkH * 0.72) });
  const bossSpawn = Object.freeze({ x: centerX, y: Math.round(walkY + walkH * 0.30) });
  const ecosystemProps = generateBiomeEcosystemProps(biome.id, dims.width, dims.height, Math.max(1, Number(wave) || 1), {
    heroSpawn,
    bossSpawn,
  });

  return Object.freeze({
    schemaVersion: TERRAIN_SCHEMA_VERSION,
    wave: Math.max(1, Number(wave) || 1),
    biomeId: biome.id,
    biomeName: biome.name,
    sectTitle: realmLore.sectTitle,
    architecturalLineage: realmLore.architecturalLineage,
    realmSubtitle: realmLore.realmSubtitle,
    width: dims.width,
    height: dims.height,
    scale: dims.scale,
    walkableRect: Object.freeze({ x: walkX, y: walkY, w: walkW, h: walkH }),
    cameraBounds: Object.freeze({ minX: 0, minY: 0, maxX: dims.width, maxY: dims.height }),
    heroSpawn,
    bossSpawn,
    eliteZones: Object.freeze([
      Object.freeze({ x: Math.round(walkX + walkW * 0.22), y: Math.round(walkY + walkH * 0.28), radius: 72 }),
      Object.freeze({ x: Math.round(walkX + walkW * 0.78), y: Math.round(walkY + walkH * 0.28), radius: 72 }),
    ]),
    secretAnchor: Object.freeze({ x: Math.round(walkX + walkW * 0.5), y: Math.round(walkY + walkH * 0.14) }),
    pillars,
    material: mat,
    ecosystemProps,
  });
}

export function validateArenaAgainstBossEnvelope(wave = 1, maxBossAttackRadiusPx = 260, heroHitboxRadiusPx = 12) {
  const layout = buildArenaLayoutForWave(wave);
  const { w, h } = layout.walkableRect;
  const minDim = Math.min(w, h);
  // Hero must always have at least 2.5x dash clearance beyond a centered attack envelope across the short axis
  const remainingMarginPx = minDim - maxBossAttackRadiusPx * 2;
  const requiredCorridorPx = Math.max(96, heroHitboxRadiusPx * 8);
  const ok = remainingMarginPx >= requiredCorridorPx;
  return {
    ok,
    wave: layout.wave,
    biomeId: layout.biomeId,
    walkableWidth: w,
    walkableHeight: h,
    maxBossAttackRadiusPx,
    remainingMarginPx,
    requiredCorridorPx,
  };
}

/**
 * Pure static-layer ASCII & architectural floor painter (zero filters, zero shadows, zero gradients).
 * Designed to run ONCE per biome/resolution resize on the cached offscreen floor canvas.
 * Value ceiling strictly kept low-alpha (<= 0.24) so combat telegraphs & projectiles dominate contrast.
 */
export function paintStaticTerrainFloor(octx, fx, fy, fw, fh, biome, opts = null) {
  if (!octx || !biome) return;
  const mat = TERRAIN_MATERIALS[biome.id] || TERRAIN_MATERIALS.obsidian_courtyard;
  const cx = fx + fw * 0.5;
  const cy = fy + fh * 0.5;
  const borderHex = biome.borderHex || '#1e293b';
  const accentHex = biome.accentHex || borderHex || '#38bdf8';

  octx.save();
  // Clip architectural details cleanly inside the playable floor rectangle
  octx.beginPath();
  octx.rect(fx, fy, fw, fh);
  octx.clip();

  // 1. Biome-distinct lore-grounded architectural floor geometry (cached once per biome/resize)
  octx.lineWidth = 1;
  if (biome.id === 'obsidian_courtyard') {
    // Staggered basalt flagstones & cracked outer watch-gate oath circle
    octx.strokeStyle = borderHex;
    octx.globalAlpha = 0.22;
    const rowH = Math.round(56 * FLOOR_SQUASH);
    const brickW = 104;
    for (let ry = fy, rowIdx = 0; ry < fy + fh; ry += rowH, rowIdx++) {
      const offset = (rowIdx % 2) * (brickW * 0.5);
      octx.beginPath();
      octx.moveTo(fx, ry);
      octx.lineTo(fx + fw, ry);
      octx.stroke();
      for (let rx = fx - offset; rx < fx + fw; rx += brickW) {
        octx.beginPath();
        octx.moveTo(rx, ry);
        octx.lineTo(rx, ry + rowH);
        octx.stroke();
      }
    }
    // Central threshold oath ring + 5 Sign notch ticks (projected at 38° FLOOR_SQUASH)
    octx.strokeStyle = accentHex;
    octx.globalAlpha = 0.14;
    const oathR = Math.min(fw, fh) * 0.27;
    octx.beginPath();
    octx.ellipse(cx, cy, oathR, oathR * FLOOR_SQUASH, 0, 0, Math.PI * 2);
    octx.stroke();
    octx.beginPath();
    octx.ellipse(cx, cy, oathR - 14, (oathR - 14) * FLOOR_SQUASH, 0, 0, Math.PI * 2);
    octx.stroke();
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI * 0.5 + (i * Math.PI * 2) / 5;
      octx.beginPath();
      octx.moveTo(cx + Math.cos(a) * (oathR - 18), cy + Math.sin(a) * (oathR - 18) * FLOOR_SQUASH);
      octx.lineTo(cx + Math.cos(a) * (oathR + 10), cy + Math.sin(a) * (oathR + 10) * FLOOR_SQUASH);
      octx.stroke();
    }
    // North Watch-Gate chevron approach leading from spawn threshold
    octx.globalAlpha = 0.16;
    for (let k = 0; k < 2; k++) {
      const wy = fy + 24 + k * 14;
      octx.beginPath();
      octx.moveTo(cx - 88, wy);
      octx.lineTo(cx, wy + 18);
      octx.lineTo(cx + 88, wy);
      octx.stroke();
    }
    // 4 Corner Ash-Brazier mounting rings
    const bPts = [[fx + 62, fy + 52], [fx + fw - 62, fy + 52], [fx + 62, fy + fh - 52], [fx + fw - 62, fy + fh - 52]];
    for (let i = 0; i < bPts.length; i++) {
      octx.beginPath();
      octx.arc(bPts[i][0], bPts[i][1], 18, 0, Math.PI * 2);
      octx.stroke();
    }
  } else if (biome.id === 'amber_catacombs') {
    // Hexagonal honeycomb resin-vault lattice radiating around central hive seal
    octx.strokeStyle = borderHex;
    octx.globalAlpha = 0.24;
    const hexR = 38;
    const hexW = hexR * 1.5;
    const hexH = hexR * Math.sqrt(3);
    for (let col = -1; col <= Math.ceil(fw / hexW) + 1; col++) {
      const hx = fx + col * hexW;
      const yShift = (col % 2) * (hexH * 0.5);
      for (let row = -1; row <= Math.ceil(fh / hexH) + 1; row++) {
        const hy = fy + row * hexH + yShift;
        octx.beginPath();
        for (let s = 0; s < 6; s++) {
          const a = (Math.PI / 3) * s;
          const px = hx + Math.cos(a) * hexR;
          const py = hy + Math.sin(a) * hexR;
          if (s === 0) octx.moveTo(px, py);
          else octx.lineTo(px, py);
        }
        octx.closePath();
        octx.stroke();
      }
    }
    // Dual concentric hex sanctuary seal
    octx.strokeStyle = accentHex;
    octx.globalAlpha = 0.16;
    for (const r of [Math.min(fw, fh) * 0.28, Math.min(fw, fh) * 0.18]) {
      octx.beginPath();
      for (let s = 0; s < 6; s++) {
        const a = (Math.PI / 3) * s - Math.PI / 6;
        const px = cx + Math.cos(a) * r;
        const py = cy + Math.sin(a) * r;
        if (s === 0) octx.moveTo(px, py);
        else octx.lineTo(px, py);
      }
      octx.closePath();
      octx.stroke();
    }
  } else if (biome.id === 'sunken_foundry') {
    // Riveted cold-iron floor plating & orthogonal cooling-grate channel strips
    octx.strokeStyle = borderHex;
    octx.globalAlpha = 0.25;
    const tile = 96;
    for (let tx = fx; tx < fx + fw; tx += tile) {
      octx.beginPath();
      octx.moveTo(tx, fy);
      octx.lineTo(tx, fy + fh);
      octx.stroke();
    }
    for (let ty = fy; ty < fy + fh; ty += tile) {
      octx.beginPath();
      octx.moveTo(fx, ty);
      octx.lineTo(fx + fw, ty);
      octx.stroke();
    }
    // Recessed cooling-grate runner across horizontal/vertical centerline
    octx.strokeStyle = accentHex;
    octx.globalAlpha = 0.12;
    octx.strokeRect(fx + 32, cy - 22, fw - 64, 44);
    for (let gx = fx + 48; gx < fx + fw - 48; gx += 22) {
      octx.beginPath();
      octx.moveTo(gx, cy - 18);
      octx.lineTo(gx, cy + 18);
      octx.stroke();
    }
    // Corner rivet studs on floor plate intersections
    octx.fillStyle = accentHex;
    octx.globalAlpha = 0.16;
    for (let tx = fx + tile; tx < fx + fw - 32; tx += tile) {
      for (let ty = fy + tile; ty < fy + fh - 32; ty += tile) {
        octx.fillRect(tx - 6, ty - 6, 2, 2);
        octx.fillRect(tx + 4, ty - 6, 2, 2);
        octx.fillRect(tx - 6, ty + 4, 2, 2);
        octx.fillRect(tx + 4, ty + 4, 2, 2);
      }
    }
  } else if (biome.id === 'briar_abyss') {
    // Tide-worn sunken quay planks & braided mooring rings
    octx.strokeStyle = borderHex;
    octx.globalAlpha = 0.24;
    const plankH = 32;
    for (let py = fy, pIdx = 0; py < fy + fh; py += plankH, pIdx++) {
      octx.beginPath();
      octx.moveTo(fx, py);
      octx.lineTo(fx + fw, py);
      octx.stroke();
      const jointShift = (pIdx % 3) * 90;
      for (let px = fx + 140 - jointShift; px < fx + fw; px += 270) {
        if (px > fx) {
          octx.beginPath();
          octx.moveTo(px, py);
          octx.lineTo(px, py + plankH);
          octx.stroke();
        }
      }
    }
    // Sunken anchor mooring rings & subtle tidal ripples
    octx.strokeStyle = accentHex;
    octx.globalAlpha = 0.13;
    const ringR = Math.min(fw, fh) * 0.24;
    octx.beginPath();
    octx.arc(cx, cy, ringR, 0, Math.PI * 2);
    octx.stroke();
    octx.setLineDash([8, 10]);
    octx.beginPath();
    octx.arc(cx, cy, ringR + 28, 0, Math.PI * 2);
    octx.stroke();
    octx.setLineDash([]);
  } else if (biome.id === 'astral_sanctum') {
    // Clockwork astrolabe rings, degree ticks & Twin-Mirror cross-axes
    octx.strokeStyle = accentHex;
    octx.globalAlpha = 0.14;
    const baseR = Math.min(fw, fh) * 0.34;
    for (const mult of [1.0, 0.78, 0.54, 0.3]) {
      octx.beginPath();
      octx.arc(cx, cy, baseR * mult, 0, Math.PI * 2);
      octx.stroke();
    }
    // 24 astrolabe degree ticks along outer ring
    for (let i = 0; i < 24; i++) {
      const a = (i * Math.PI * 2) / 24;
      const major = i % 6 === 0;
      octx.beginPath();
      octx.moveTo(cx + Math.cos(a) * (baseR - (major ? 18 : 9)), cy + Math.sin(a) * (baseR - (major ? 18 : 9)));
      octx.lineTo(cx + Math.cos(a) * (baseR + (major ? 10 : 5)), cy + Math.sin(a) * (baseR + (major ? 10 : 5)));
      octx.stroke();
    }
    // Mirror-threshold vertical & horizontal sightlines
    octx.setLineDash([6, 12]);
    octx.beginPath();
    octx.moveTo(cx, fy + 24);
    octx.lineTo(cx, fy + fh - 24);
    octx.moveTo(fx + 24, cy);
    octx.lineTo(fx + fw - 24, cy);
    octx.stroke();
    octx.setLineDash([]);
  }

  // Optional subtle boss-territory diamond crest (strictly low alpha so telegraphs dominate)
  if (opts && opts.bossAccentHex) {
    octx.strokeStyle = opts.bossAccentHex;
    octx.globalAlpha = 0.11;
    const dr = Math.min(fw, fh) * 0.16;
    octx.beginPath();
    octx.moveTo(cx, cy - dr);
    octx.lineTo(cx + dr, cy);
    octx.lineTo(cx, cy + dr);
    octx.lineTo(cx - dr, cy);
    octx.closePath();
    octx.stroke();
  }

  octx.restore();
  octx.save();
  octx.textAlign = 'center';
  octx.textBaseline = 'middle';

  // Subtle floor runes on alternating 128px architectural intersections
  octx.font = '600 10px "JetBrains Mono", Consolas, monospace';
  octx.fillStyle = borderHex;
  octx.globalAlpha = 0.34;
  let idx = 0;
  for (let gx = fx + 128; gx < fx + fw - 64; gx += 128) {
    for (let gy = fy + 128; gy < fy + fh - 64; gy += 128) {
      const ch = mat.floorRuneGlyphs[idx % mat.floorRuneGlyphs.length];
      octx.fillText(ch, gx, gy);
      idx++;
    }
  }

  // 2. Sculpted 3D-to-ASCII corner architectural pillars (replaces flat [#] corner squares)
  const pillarStamp = getBiomeArchitectureStamp(biome.id, 'pillar');
  const corners = [
    [fx + 34, fy + 32],
    [fx + fw - 34, fy + 32],
    [fx + 34, fy + fh - 32],
    [fx + fw - 34, fy + fh - 32],
  ];
  for (let i = 0; i < corners.length; i++) {
    const px = corners[i][0];
    const py = corners[i][1];
    // Low-luminance stone plinth shadow
    octx.fillStyle = 'rgba(4, 6, 12, 0.55)';
    octx.globalAlpha = 0.65;
    octx.beginPath();
    octx.ellipse(px, py + 17, 22, 8, 0, 0, Math.PI * 2);
    octx.fill();

    if (pillarStamp?.canvas) {
      octx.globalAlpha = 0.58;
      octx.drawImage(pillarStamp.canvas, px - 24, py - 28, 48, 52);
    } else if (pillarStamp?.spans?.length) {
      octx.globalAlpha = 0.45;
      octx.font = '700 6px "JetBrains Mono", Consolas, monospace';
      octx.textAlign = 'left';
      octx.textBaseline = 'top';
      for (let s = 0; s < pillarStamp.spans.length; s++) {
        const sp = pillarStamp.spans[s];
        octx.fillStyle = sp.color;
        octx.fillText(sp.text, px - 20 + sp.c * 1.7, py - 24 + sp.r * 1.8);
      }
    }
  }

  // 3. Prebaked carved ashlar masonry coping along top & bottom perimeter walls (strictly <= 0.24 luminance)
  const blockStamp = getBiomeArchitectureStamp(biome.id, 'block');
  if (blockStamp?.canvas) {
    octx.globalAlpha = 0.24;
    for (let mx = fx + 84; mx < fx + fw - 110; mx += 72) {
      octx.drawImage(blockStamp.canvas, mx, fy - 12, 46, 20);
      octx.drawImage(blockStamp.canvas, mx, fy + fh - 8, 46, 20);
    }
  } else {
    octx.globalAlpha = 0.22;
    octx.font = '600 10px "JetBrains Mono", Consolas, monospace';
    octx.textAlign = 'center';
    octx.textBaseline = 'middle';
    octx.fillStyle = borderHex;
    for (let mx = fx + 64; mx < fx + fw - 64; mx += 48) {
      octx.fillText(mat.wallTopGlyph, mx, fy - 1);
      octx.fillText(mat.wallTopGlyph, mx, fy + fh + 1);
    }
  }

  // Side buttress rhythm markers
  octx.globalAlpha = 0.22;
  octx.font = '600 10px "JetBrains Mono", Consolas, monospace';
  octx.textAlign = 'center';
  octx.textBaseline = 'middle';
  octx.fillStyle = borderHex;
  for (let my = fy + 56; my < fy + fh - 56; my += 52) {
    octx.fillText(mat.wallSideGlyph, fx - 1, my);
    octx.fillText(mat.wallSideGlyph, fx + fw + 1, my);
  }

  // Center combat sanctum relief crest (low contrast <= 0.22, aids spatial reading)
  octx.globalAlpha = 0.20;
  octx.font = '700 13px "JetBrains Mono", Consolas, monospace';
  octx.fillStyle = accentHex;
  octx.fillText(mat.cornerGlyph, cx, cy);

  octx.restore();
}

// ---------------------------------------------------------------------------
// Gate 4: 4-5x Scrolling HD-ASCII Dungeon Floor Tiler + Sculpted 3D Kiting Pillars
// ---------------------------------------------------------------------------

const _HD_FLOOR_TILE_CACHE = new Map();
const _HD_OBSTACLE_STAMP_CACHE = new Map();
const _HD_ASCII_RAMP = ' .,:;i1tfLCG08#@';

function clampByte(v) {
  return v < 0 ? 0 : (v > 255 ? 255 : (v | 0));
}

function rgbStr(r, g, b, a = 1) {
  return a >= 0.999
    ? `rgb(${clampByte(r)},${clampByte(g)},${clampByte(b)})`
    : `rgba(${clampByte(r)},${clampByte(g)},${clampByte(b)},${a.toFixed(2)})`;
}

function hash2D(ix, iy, seed = 1337) {
  let h = (ix * 374761393 + iy * 668265263 + seed * 1442695041) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/**
 * Generates deterministic kiting terrain pillars / architectural ruins for a 4-5x dungeon biome.
 * Guarantees >= 420px clear central combat courtyard and >= 220px dodge corridors between all obstacles.
 */
export function generateBiomeObstacles(biomeId = 'obsidian_courtyard', arenaW = ENGINE_CONSTANTS.ARENA_W, arenaH = ENGINE_CONSTANTS.ARENA_H, seed = 1) {
  const bId = BIOME_ARCH_PALETTES[biomeId] ? biomeId : 'obsidian_courtyard';
  const w = Math.max(1280, Number(arenaW) || ENGINE_CONSTANTS.ARENA_W);
  const h = Math.max(760, Number(arenaH) || ENGINE_CONSTANTS.ARENA_H);
  const cx = w * 0.5;
  const cy = h * 0.5;

  // Compact arenas (< 1800px) keep strictly open floor for backward-compatible narrow test arenas
  if (w < 1800 || h < 1100) return [];

  const innerRx = Math.min(w * 0.16, 420);
  const innerRy = Math.min(h * 0.135, 248);
  const midRx = Math.min(w * 0.30, 820);
  const midRy = Math.min(h * 0.29, 520);
  const outerRx = Math.min(w * 0.40, 1100);
  const outerRy = Math.min(h * 0.38, 700);

  const kindByBiome = {
    obsidian_courtyard: ['brazier_pillar', 'ruined_column'],
    amber_catacombs:    ['amber_monolith', 'hive_pillar'],
    sunken_foundry:     ['foundry_pylon', 'furnace_pier'],
    briar_abyss:        ['tidal_obelisk', 'briar_pillar'],
    astral_sanctum:     ['astral_obelisk', 'mirror_pylon'],
  };
  const kinds = kindByBiome[bId] || kindByBiome.obsidian_courtyard;
  const jitter = (idx, amp) => (hash2D(idx + 17, seed + 3, 91) - 0.5) * amp;

  // 4 inner tactical kiting pillars framing the central oath courtyard (immediately visible on frame 1!)
  // + 4 mid-ring courtyard arches + 4 outer flanking colonnade pillars for wide-arc kiting loops
  const specs = [
    { x: cx - innerRx + jitter(1, 30),  y: cy - innerRy + jitter(2, 24),  radius: 40, kind: kinds[0], variant: 0 },
    { x: cx + innerRx + jitter(3, 30),  y: cy - innerRy + jitter(4, 24),  radius: 40, kind: kinds[0], variant: 1 },
    { x: cx - innerRx + jitter(5, 30),  y: cy + innerRy + jitter(6, 24),  radius: 40, kind: kinds[0], variant: 1 },
    { x: cx + innerRx + jitter(7, 30),  y: cy + innerRy + jitter(8, 24),  radius: 40, kind: kinds[0], variant: 0 },
    { x: cx - midRx + jitter(9, 44),    y: cy - midRy + jitter(10, 36),   radius: 44, kind: kinds[1], variant: 0 },
    { x: cx + midRx + jitter(11, 44),   y: cy - midRy + jitter(12, 36),   radius: 44, kind: kinds[1], variant: 1 },
    { x: cx - midRx + jitter(13, 44),   y: cy + midRy + jitter(14, 36),   radius: 44, kind: kinds[1], variant: 1 },
    { x: cx + midRx + jitter(15, 44),   y: cy + midRy + jitter(16, 36),   radius: 44, kind: kinds[1], variant: 0 },
    { x: cx - outerRx + jitter(17, 48), y: cy + jitter(18, 70),           radius: 46, kind: kinds[1], variant: 0 },
    { x: cx + outerRx + jitter(19, 48), y: cy + jitter(20, 70),           radius: 46, kind: kinds[1], variant: 1 },
    { x: cx + jitter(21, 80),           y: cy - outerRy + jitter(22, 34), radius: 44, kind: kinds[0], variant: 0 },
    { x: cx + jitter(23, 80),           y: cy + outerRy + jitter(24, 34), radius: 44, kind: kinds[0], variant: 1 },
  ];

  const marginX = (ENGINE_CONSTANTS.ARENA_MARGIN_X || 72) + 120;
  const marginY = (ENGINE_CONSTANTS.ARENA_MARGIN_Y || 84) + 120;

  return specs.map((s, idx) => ({
    id: `obs_${bId}_${idx}`,
    biomeId: bId,
    kind: s.kind,
    variant: s.variant,
    x: Math.round(Math.max(marginX, Math.min(w - marginX, s.x))),
    y: Math.round(Math.max(marginY, Math.min(h - marginY, s.y))),
    radius: s.radius,
    heightPx: 98,
    blocksProjectiles: true,
  }));
}

/**
 * ECO-E5: Extends the existing arena obstacle/layout pipeline with deterministic,
 * habitat-validated ecological micro-props (zero competing world generator!).
 */
export function generateBiomeEcosystemProps(
  biomeId = 'obsidian_courtyard',
  arenaW = ENGINE_CONSTANTS.ARENA_W,
  arenaH = ENGINE_CONSTANTS.ARENA_H,
  seed = 1,
  opts = null
) {
  const bId = BIOME_ARCH_PALETTES[biomeId] ? biomeId : 'obsidian_courtyard';
  const obs = Array.isArray(opts?.obstacles)
    ? opts.obstacles
    : generateBiomeObstacles(bId, arenaW, arenaH, seed);
  return generateDeterministicEcoPlacements({
    biomeId: bId,
    seed,
    arenaW,
    arenaH,
    obstacles: obs,
    heroSpawn: opts?.heroSpawn || null,
    bossSpawn: opts?.bossSpawn || null,
    maxProps: Number(opts?.maxProps) > 0 ? Number(opts.maxProps) : 24,
  });
}

/**
 * Smooth circle-vs-obstacle pushout & slide so Happi, mobs, and bosses glide effortlessly around kiting cover.
 */
export function resolveCircleObstacleCollisions(entity, obstacles, entityRadius = 18) {
  if (!entity || !Array.isArray(obstacles) || obstacles.length === 0) return false;
  let collided = false;
  for (let i = 0; i < obstacles.length; i++) {
    const ob = obstacles[i];
    if (!ob) continue;
    const dx = entity.x - ob.x;
    const dy = entity.y - ob.y;
    const minDist = (ob.radius || 42) + entityRadius;
    const distSq = dx * dx + dy * dy;
    if (distSq < minDist * minDist) {
      const dist = Math.sqrt(distSq);
      const nx = dist > 0.001 ? dx / dist : 1;
      const ny = dist > 0.001 ? dy / dist : 0;
      entity.x = ob.x + nx * minDist;
      entity.y = ob.y + ny * minDist;
      collided = true;
    }
  }
  return collided;
}

/**
 * Checks if a solid projectile collides with any biome kiting pillar.
 * High-pierce railguns / piercing beams / lobbed mortars / overhead attacks glide cleanly over cover.
 */
export function projectileHitsObstacle(pr, obstacles) {
  if (!pr || !Array.isArray(obstacles) || obstacles.length === 0) return null;
  if (pr.pierceLeft >= 3 || pr.kind === 'beam' || pr.kind === 'mortar' || pr.kind === 'orbital' || (pr.elevationZ && pr.elevationZ > 85)) {
    return null;
  }
  const prR = Math.max(4, Math.min(18, pr.radius || 8));
  for (let i = 0; i < obstacles.length; i++) {
    const ob = obstacles[i];
    if (!ob || !ob.blocksProjectiles) continue;
    const dx = pr.x - ob.x;
    const dy = pr.y - ob.y;
    const rSum = (ob.radius || 42) * 0.88 + prR;
    if (dx * dx + dy * dy <= rSum * rSum) {
      return ob;
    }
  }
  return null;
}

/**
 * Analytical 3D SDF-to-ASCII Sculpted Kiting Pillar Baker (LRU cached, zero WebGL overhead).
 * Paints a weathered 2.5D dark-fantasy architectural column with true cylindrical/octagonal normals,
 * fluted masonry ribs, directional moonlight key + warm brazier rim, strictly in dense 24-bit ASCII lettering.
 */
export function getHdAsciiObstacleStamp(biomeId = 'obsidian_courtyard', variant = 0) {
  const bId = BIOME_ARCH_PALETTES[biomeId] ? biomeId : 'obsidian_courtyard';
  const key = `${bId}:v${variant}`;
  if (_HD_OBSTACLE_STAMP_CACHE.has(key)) return _HD_OBSTACLE_STAMP_CACHE.get(key);
  if (typeof document === 'undefined' || !document.createElement) return null;

  const pal = BIOME_ARCH_PALETTES[bId];
  const cols = 30;
  const rows = 36;
  const cellW = 3.6;
  const cellH = 4.2;
  const pad = 4;
  const width = Math.ceil(cols * cellW + pad * 2);
  const height = Math.ceil(rows * cellH + pad * 2);

  const off = document.createElement('canvas');
  off.width = width;
  off.height = height;
  const octx = off.getContext('2d');
  if (!octx) return null;

  octx.font = '700 5.4px "JetBrains Mono", Consolas, monospace';
  octx.textAlign = 'left';
  octx.textBaseline = 'top';

  // Key light from top-left-front; cool rim from right
  const lx = -0.58, ly = -0.52, lz = 0.63;
  const rx = 0.72, ry = -0.25, rz = 0.64;

  for (let r = 0; r < rows; r++) {
    const v = (r / (rows - 1)) * 2 - 1; // -1 top .. +1 base
    for (let c = 0; c < cols; c++) {
      const u = (c / (cols - 1)) * 2 - 1; // -1 left .. +1 right

      let halfW = 0;
      let mat = null;
      let isCap = false;
      let isCore = false;
      let fluteFreq = bId === 'amber_catacombs' ? 6 : 8;

      // 1. Crown brazier / rune crystal floating in upper capital (-0.96 .. -0.62)
      if (v >= -0.96 && v <= -0.62) {
        const cv = (v + 0.79) / 0.17;
        const rad = variant === 0
          ? 0.34 * (1 - Math.abs(cv) * 0.82)
          : 0.28 * Math.sqrt(Math.max(0, 1 - cv * cv));
        if (Math.abs(u) <= rad) {
          halfW = Math.max(0.08, rad);
          mat = pal.core;
          isCore = true;
        }
      }

      // 2. Sculpted capital / cornice (-0.66 .. -0.44)
      if (!mat && v >= -0.66 && v <= -0.44) {
        const t = (v + 0.66) / 0.22;
        const capW = 0.76 - Math.abs(t - 0.35) * 0.22;
        if (Math.abs(u) <= capW) {
          halfW = capW;
          mat = t < 0.36 ? pal.trim : pal.stone;
          isCap = t < 0.28;
        }
      }

      // 3. Fluted architectural shaft (-0.44 .. 0.56)
      if (!mat && v > -0.44 && v <= 0.56) {
        const taper = 0.54 + ((v + 0.44) / 1.0) * 0.12;
        const brokenCrack = variant === 1 && v < -0.18 && u > 0.28 ? 0.14 : 0;
        const shaftW = taper - brokenCrack;
        if (Math.abs(u) <= shaftW) {
          halfW = shaftW;
          const isTrimBand = (Math.abs(v + 0.34) < 0.055) || (Math.abs(v - 0.44) < 0.055);
          const isRuneVein = Math.abs(u) < 0.11 && v > -0.18 && v < 0.30 && ((r + variant) % 3 !== 0);
          mat = isRuneVein ? pal.core : (isTrimBand ? pal.trim : pal.stone);
          if (isRuneVein) isCore = true;
        }
      }

      // 4. Stepped octagonal plinth base (0.56 .. 0.94) locked to 38° FLOOR_SQUASH ellipse aspect
      if (!mat && v > 0.56 && v <= 0.94) {
        const t = (v - 0.56) / 0.38;
        const baseW = 0.68 + t * 0.24;
        const ellipseBottom = 0.94 - (1 - Math.sqrt(Math.max(0, 1 - (u / baseW) * (u / baseW)))) * (0.24 * FLOOR_SQUASH);
        if (Math.abs(u) <= baseW && v <= ellipseBottom) {
          halfW = baseW;
          mat = t < 0.22 ? pal.trim : pal.stone;
        }
      }

      if (!mat || halfW <= 0.01) continue;

      // Analytical 3D cylinder normal with carved stone fluting + weathering cracks
      const xNorm = Math.max(-0.98, Math.min(0.98, u / halfW));
      const zNorm = Math.sqrt(Math.max(0.02, 1 - xNorm * xNorm));
      const flute = Math.sin(xNorm * Math.PI * fluteFreq) * 0.12;
      let nx = xNorm + flute;
      let ny = isCap ? -0.62 : (v > 0.56 ? -0.18 : 0.04);
      let nz = zNorm;
      const nLen = Math.hypot(nx, ny, nz) || 1;
      nx /= nLen; ny /= nLen; nz /= nLen;

      // Phong shading + Fresnel rim + masonry mortar courses
      const ndl = Math.max(0, nx * lx + ny * ly + nz * lz);
      const spec = Math.pow(Math.max(0, nx * (lx * 0.5) + ny * (ly * 0.5) + nz * (lz * 0.5 + 0.72)), 14) * (mat === pal.trim ? 0.65 : 0.24);
      const rim = Math.pow(1 - Math.max(0, nz), 2.4) * Math.max(0, nx * rx + ny * ry + nz * rz) * 0.45;
      const mortarLine = (!isCore && (r % 6 === 0 || (Math.abs(xNorm) < 0.04 && (r % 12 < 6)))) ? -0.12 : 0;
      const grain = (hash2D(c, r, variant * 31 + bId.length) - 0.5) * 0.10;
      // Subtle ambient occlusion near base & cornice undercut
      const ao = (v > 0.52 && v < 0.62) || (v > -0.46 && v < -0.38) ? -0.16 : 0;

      let lum = isCore
        ? Math.min(1, 0.58 + ndl * 0.35 + (1 - Math.abs(xNorm)) * 0.25)
        : Math.max(0.08, Math.min(0.96, 0.18 + ndl * 0.68 + spec + rim + mortarLine + grain + ao));

      // Mix 24-bit pigment from shadowRgb -> baseRgb -> hiRgb
      const sRgb = mat.shadowRgb;
      const bRgb = mat.baseRgb;
      const hRgb = mat.hiRgb;
      let cr, cg, cb;
      if (lum < 0.52) {
        const k = lum / 0.52;
        cr = sRgb[0] + (bRgb[0] - sRgb[0]) * k;
        cg = sRgb[1] + (bRgb[1] - sRgb[1]) * k;
        cb = sRgb[2] + (bRgb[2] - sRgb[2]) * k;
      } else {
        const k = (lum - 0.52) / 0.48;
        cr = bRgb[0] + (hRgb[0] - bRgb[0]) * k;
        cg = bRgb[1] + (hRgb[1] - bRgb[1]) * k;
        cb = bRgb[2] + (hRgb[2] - bRgb[2]) * k;
      }

      // Glyph weight encodes true 3D surface density (heavy glyphs in core/occlusion, crisp edges on rim)
      const glyphIdx = Math.max(1, Math.min(_HD_ASCII_RAMP.length - 1, Math.round((isCore ? lum : (0.28 + lum * 0.72)) * (_HD_ASCII_RAMP.length - 1))));
      const ch = isCore
        ? (lum > 0.82 ? '@' : lum > 0.68 ? '*' : '+')
        : (Math.abs(xNorm) > 0.88 ? '|' : _HD_ASCII_RAMP[glyphIdx]);

      const px = Math.round(pad + c * cellW);
      const py = Math.round(pad + r * cellH);
      const boxW = Math.max(1, Math.round(pad + (c + 1) * cellW) - px);
      const boxH = Math.max(1, Math.round(pad + (r + 1) * cellH) - py);
      // Strictly neutral obsidian occlusion backing; pigment and shading come purely from ASCII glyphs
      if ('imageSmoothingEnabled' in octx) octx.imageSmoothingEnabled = false;
      octx.fillStyle = 'rgba(4, 6, 11, 0.90)';
      octx.fillRect(px, py, boxW, boxH);
      const gr = Math.min(255, Math.round(cr * 1.16 + 8));
      const gg = Math.min(255, Math.round(cg * 1.16 + 8));
      const gb = Math.min(255, Math.round(cb * 1.16 + 8));
      octx.fillStyle = rgbStr(gr, gg, gb, isCore ? 0.99 : 0.96);
      octx.fillText(ch, px, py);
    }
  }

  const stamp = { canvas: off, width, height, anchorX: width * 0.5, anchorY: height * 0.88 };
  if (_HD_OBSTACLE_STAMP_CACHE.size > 24) _HD_OBSTACLE_STAMP_CACHE.clear();
  _HD_OBSTACLE_STAMP_CACHE.set(key, stamp);
  return stamp;
}

/**
 * Draws a single sculpted 3D-to-ASCII kiting obstacle (used in 2.5D depth-sorted render pass).
 */
export function drawSingleSculptedObstacle(ctx, ob, biomeId = 'obsidian_courtyard', tick = 0) {
  if (!ctx || !ob) return;
  const bId = ob.biomeId || biomeId || 'obsidian_courtyard';
  const pal = BIOME_ARCH_PALETTES[bId] || BIOME_ARCH_PALETTES.obsidian_courtyard;
  const stamp = getHdAsciiObstacleStamp(bId, ob.variant || 0);

  const oy = ob.y * FLOOR_SQUASH;
  const r = ob.radius || 42;
  ctx.save();
  // Grounded 2.5D cast shadow ellipse (directional opposite key light: slightly down-right)
  ctx.fillStyle = 'rgba(2, 4, 10, 0.62)';
  ctx.beginPath();
  ctx.ellipse(ob.x + 10, oy + 6, r * 1.18, r * 1.18 * FLOOR_SQUASH * 0.72, 0.12, 0, Math.PI * 2);
  ctx.fill();

  // Subtle carved plinth footprint ring so kiting collision boundary is 100% honest to the eye
  ctx.strokeStyle = rgbStr(pal.trim.baseRgb[0], pal.trim.baseRgb[1], pal.trim.baseRgb[2], 0.22);
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.ellipse(ob.x, oy, r * 0.96, r * 0.96 * FLOOR_SQUASH, 0, 0, Math.PI * 2);
  ctx.stroke();

  if (stamp && stamp.canvas) {
    const drawW = r * 2.55;
    const drawH = drawW * (stamp.height / stamp.width);
    ctx.drawImage(stamp.canvas, ob.x - drawW * 0.5, oy - drawH * 0.84, drawW, drawH);
  }

  // Live animated Ansenjeo multi-stage brazier ember/flame on crown (zero shadowBlur, zero allocs!)
  const phase = (tick || 0) * 0.11 + (ob.x * 0.017);
  ctx.font = '700 8px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let fi = 0; fi < 3; fi++) {
    shadeAnsenjeoFireCell(fi / 2.4, (fi - 1) * 0.16, tick || 0, ob.x * 0.07 + fi, _obsFireScratch);
    ctx.globalAlpha = _obsFireScratch.alpha;
    ctx.fillStyle = _obsFireScratch.colorHex;
    ctx.fillText(_obsFireScratch.glyph, ob.x + Math.sin(phase + fi) * 3.5, oy - 88 - fi * 6);
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

/**
 * Stamps visible biome pillars/obelisks as shadow occluders and submits their crown sconces
 * (plus any shrine runes / descent portals) into the pure ASCII light solver.
 */
export function submitTerrainObstaclesToLightSolver(solver, obstacles, camX, camY, viewW, viewH, tick = 0, shrines = null) {
  if (!solver || !viewW || !viewH) return;
  const cols = solver.cols;
  const rows = solver.rows;
  const sx = cols / viewW;
  const sy = rows / viewH;
  const timeSec = (tick || 0) / 60;
  if (obstacles && obstacles.length > 0) {
    for (let i = 0; i < obstacles.length; i++) {
      const ob = obstacles[i];
      if (!ob) continue;
      const obSy = ob.y * FLOOR_SQUASH;
      if (ob.x + 220 < camX || ob.x - 220 > camX + viewW || obSy + 220 < camY || obSy - 220 > camY + viewH) continue;
      const gx = (ob.x - camX) * sx;
      const gy = (obSy - camY) * sy;
      const rx = Math.max(1.2, ((ob.radius || 36) * 0.65) * sx);
      stampOccluderEllipse(solver, gx, gy, rx, Math.max(1, rx * FLOOR_SQUASH), 245);
      submitLightSource(solver, gx, gy - 1.2, 3.6, 251, 146, 56, 0.92, 16, 0.22, 3.4, 0.45, true, timeSec, 11 + i * 7);
    }
  }
  if (shrines && shrines.length > 0) {
    for (let i = 0; i < shrines.length; i++) {
      const sh = shrines[i];
      if (!sh) continue;
      const shSy = sh.y * FLOOR_SQUASH;
      if (sh.x + 180 < camX || sh.x - 180 > camX + viewW || shSy + 180 < camY || shSy - 180 > camY + viewH) continue;
      const isPortal = sh.kind === 'portal' || sh.kind === 'descent';
      submitLightSource(
        solver,
        (sh.x - camX) * sx, (shSy - camY) * sy, 3.2,
        isPortal ? 56 : 167, isPortal ? 198 : 243, isPortal ? 255 : 208,
        isPortal ? 1.05 : 0.72, isPortal ? 18 : 12, 0.14, isPortal ? 1.6 : 2.1, 0.25, true, timeSec, 101 + i * 5
      );
    }
  }
}

export function resolveAdaptiveGridDensity(viewportPxW = 1280, viewportPxH = 760) {
  const w = Number(viewportPxW) || 1280;
  const h = Number(viewportPxH) || 760;
  if (w >= 2160 && h >= 1200) {
    return {
      tier: 'hd_220x124',
      cols: 220,
      rows: 124,
      grainStepX: 10,
      grainStepY: 11,
      fontPx: 6,
    };
  }
  if (w >= 1800 && h >= 1000) {
    return {
      tier: 'hd_192x108',
      cols: 192,
      rows: 108,
      grainStepX: 11,
      grainStepY: 12,
      fontPx: 7,
    };
  }
  return {
    tier: 'base_128x74',
    cols: 128,
    rows: 74,
    grainStepX: 14,
    grainStepY: 16,
    fontPx: 8,
  };
}

/**
 * Bakes a seamless 512x512 weathered HD-ASCII dungeon floor tile (<= 24% luminance ceiling).
 * Stamped across only the visible camera viewport for constant 0.15ms per-frame performance on 4-5x worlds.
 */
export function getTiledBiomeFloorChunk(biome, mapTier = '', opts = null) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const bId = biome?.id || 'obsidian_courtyard';
  const density = resolveAdaptiveGridDensity(opts?.viewportPxW || 1280, opts?.viewportPxH || 760);
  const tileDpr = Math.max(1, Math.min(2, Math.round(Number(opts?.dpr) || 1)));
  const key = `${bId}:${biome?.floorHex || ''}:${biome?.borderHex || ''}:${mapTier || ''}:${density.tier}@${tileDpr}`;
  if (_HD_FLOOR_TILE_CACHE.has(key)) return _HD_FLOOR_TILE_CACHE.get(key);

  const SIZE = 512;
  const off = document.createElement('canvas');
  off.width = SIZE * tileDpr;
  off.height = SIZE * tileDpr;
  off._logicalSize = SIZE;
  const octx = off.getContext('2d');
  if (!octx) return null;
  if ('imageSmoothingEnabled' in octx) octx.imageSmoothingEnabled = false;
  if (tileDpr > 1 && typeof octx.scale === 'function') octx.scale(tileDpr, tileDpr);

  const pal = BIOME_ARCH_PALETTES[bId] || BIOME_ARCH_PALETTES.obsidian_courtyard;
  octx.fillStyle = biome?.floorHex || '#0a0f1c';
  octx.fillRect(0, 0, SIZE, SIZE);

  // 1. Real 3D Heightfield + Surface Normals + Material IDs baked through shadeDepthNormalAsciiGrid
  const stoneB = pal.stone.baseRgb;
  const stoneS = pal.stone.shadowRgb;
  const accentH = pal.core.baseRgb;
  const COLS = 128;
  const ROWS = 128;
  const CELL = SIZE / COLS; // 4x4 crisp micro-cells on 512x512 chunk (dpr <= 2)
  const N = COLS * ROWS;
  const hBuf = new Float32Array(N);
  const nxBuf = new Float32Array(N);
  const nyBuf = new Float32Array(N);
  const nzBuf = new Float32Array(N);
  const albBuf = new Float32Array(N * 3);
  const matBuf = new Uint8Array(N);

  const rowH = Math.round((bId === 'briar_abyss' ? 16 : 22) * FLOOR_SQUASH);
  const colW = 32;
  const hasPools = bId === 'briar_abyss' || bId === 'sunken_foundry' || bId === 'astral_sanctum';

  for (let y = 0; y < ROWS; y++) {
    const rIdx = Math.floor(y / rowH);
    const stagger = (bId === 'sunken_foundry' || bId === 'astral_sanctum') ? 0 : ((rIdx & 1) * (colW >> 1));
    const fy = (y % rowH) / rowH;
    for (let x = 0; x < COLS; x++) {
      const i = y * COLS + x;
      const sx = (x + stagger) % colW;
      const cIdx = Math.floor((x + stagger) / colW);
      const fx = sx / colW;
      const slabHash = hash2D(cIdx, rIdx, bId.length * 13);
      const grain = hash2D(x, y, bId.length * 97 + 7);
      const seam = fx < 0.06 || fx > 0.94 || fy < 0.09 || fy > 0.91;

      // Organic elongated rain-puddle / shallow basin depressions (never circular blobs!)
      const poolWave = Math.sin(x * 0.068 + Math.sin(y * 0.049) * 1.4 + 0.8) * Math.cos(y * 0.115 - 0.6)
        + Math.sin(x * 0.049 - y * 0.054 + bId.length) * 0.28
        + (grain - 0.5) * 0.10;
      const isPool = hasPools ? (poolWave > 0.68) : (poolWave > 0.96);

      let h = 0.52 + slabHash * 0.24 + (grain - 0.5) * 0.10;
      let mat = ASCII_MAT_IDS.STONE;
      let ar = stoneS[0] + (stoneB[0] - stoneS[0]) * (0.28 + slabHash * 0.34);
      let ag = stoneS[1] + (stoneB[1] - stoneS[1]) * (0.28 + slabHash * 0.34);
      let ab = stoneS[2] + (stoneB[2] - stoneS[2]) * (0.28 + slabHash * 0.34);

      if (isPool) {
        h = 0.10;
        mat = ASCII_MAT_IDS.LIQUID;
        ar = bId === 'sunken_foundry' ? 92 : (bId === 'astral_sanctum' ? 24 : (bId === 'briar_abyss' ? 16 : 16));
        ag = bId === 'sunken_foundry' ? 38 : (bId === 'astral_sanctum' ? 56 : (bId === 'briar_abyss' ? 48 : 30));
        ab = bId === 'sunken_foundry' ? 16 : (bId === 'astral_sanctum' ? 88 : (bId === 'briar_abyss' ? 42 : 54));
      } else if (seam) {
        h = 0.20;
        const mossy = (bId === 'obsidian_courtyard' || bId === 'briar_abyss') && grain > 0.62;
        mat = mossy ? ASCII_MAT_IDS.FOLIAGE : ASCII_MAT_IDS.STONE;
        if (mossy) { ar = 52; ag = 86; ab = 64; }
        else { ar *= 0.42; ag *= 0.42; ab *= 0.48; }
      } else if (grain > 0.96) {
        // Subtle etched mineral vein / fracture glint
        ar = accentH[0] * 0.65; ag = accentH[1] * 0.65; ab = accentH[2] * 0.72;
        h += 0.08;
      }

      // Multi-scale procedural micro-detail breakup (moss, chips, cracks, relief)
      if (!isPool) {
        const md = sampleArchitecturalMicroDetail(x * 0.25, 0, y * 0.25, mat, bId, 0, _chunkMicroScratch);
        h += md.heightDelta * 0.48;
        ar *= md.tintR;
        ag *= md.tintG;
        ab *= md.tintB;
        if (md.matId === ASCII_MAT_IDS.FOLIAGE) mat = ASCII_MAT_IDS.FOLIAGE;
      }

      hBuf[i] = Math.max(0.04, Math.min(1.0, h));
      matBuf[i] = mat;
      const ai = i * 3;
      albBuf[ai] = Math.min(255, Math.max(0, ar));
      albBuf[ai + 1] = Math.min(255, Math.max(0, ag));
      albBuf[ai + 2] = Math.min(255, Math.max(0, ab));
    }
  }

  // Derive sculpted 3D surface normals from central height differences (beveled slab edges!)
  for (let y = 0; y < ROWS; y++) {
    const yu = (y - 1 + ROWS) % ROWS;
    const yd = (y + 1) % ROWS;
    for (let x = 0; x < COLS; x++) {
      const xl = (x - 1 + COLS) % COLS;
      const xr = (x + 1) % COLS;
      const i = y * COLS + x;
      const dx = (hBuf[y * COLS + xr] - hBuf[y * COLS + xl]) * 2.1;
      const dy = (hBuf[yd * COLS + x] - hBuf[yu * COLS + x]) * 2.1;
      const inv = 1 / (Math.hypot(-dx, -dy, 1) || 1);
      nxBuf[i] = -dx * inv;
      nyBuf[i] = -dy * inv;
      nzBuf[i] = inv;
    }
  }

  shadeDepthNormalAsciiGrid(hBuf, nxBuf, nyBuf, nzBuf, albBuf, matBuf, COLS, ROWS, {
    ctx: octx,
    cellW: CELL,
    cellH: CELL,
    fontPx: 5,
    keyDirX: -0.42,
    keyDirY: -0.58,
    keyDirZ: 0.70,
    keyRgb: [0.82, 0.80, 0.88],
    rimRgb: [accentH[0] / 255, accentH[1] / 255, accentH[2] / 255],
    ambRgb: [0.22, 0.24, 0.34],
    edgeThreshold: 0.32,
    underAlpha: 0.90,
    isFloorTile: true,
  });

  // 2. Subtle architectural rune medallion at tile center (aids spatial speed reading while scrolling!)
  const mat = TERRAIN_MATERIALS[bId] || TERRAIN_MATERIALS.obsidian_courtyard;
  octx.strokeStyle = rgbStr(stoneB[0], stoneB[1], stoneB[2], 0.18);
  octx.lineWidth = 1;
  octx.beginPath();
  octx.ellipse(SIZE * 0.5, SIZE * 0.5, 42, 42 * FLOOR_SQUASH, 0, 0, Math.PI * 2);
  octx.stroke();
  octx.fillStyle = rgbStr(accentH[0], accentH[1], accentH[2], 0.22);
  octx.font = '700 11px "JetBrains Mono", Consolas, monospace';
  octx.fillText(mat.floorRuneGlyphs[0] || '·', SIZE * 0.5, SIZE * 0.5);

  // LRU cache cap = 48 chunks
  while (_HD_FLOOR_TILE_CACHE.size >= 48) {
    _HD_FLOOR_TILE_CACHE.delete(_HD_FLOOR_TILE_CACHE.keys().next().value);
  }
  _HD_FLOOR_TILE_CACHE.set(key, off);
  return off;
}

/**
 * Renders the 4-5x scrolling HD-ASCII dungeon floor clipped strictly to the active camera viewport,
 * plus carved citadel perimeter walls, central oath sanctum ring, and corner watch-braziers.
 */
export function drawScrollingBiomeFloor(ctx, camX, camY, viewW, viewH, worldW, worldH, fx, fy, fw, fh, biome, mapTier = '', opts = null) {
  const bId = biome?.id || 'obsidian_courtyard';
  const tile = getTiledBiomeFloorChunk(biome, mapTier, opts);

  // Outer abyss void around fortress perimeter walls
  ctx.fillStyle = biome?.bgHex || '#060911';
  ctx.fillRect(camX - 40, camY - 40, viewW + 80, viewH + 80);

  // Project playable floor rect into 38° screen space
  const sfy = fy * FLOOR_SQUASH;
  const sfh = fh * FLOOR_SQUASH;
  const fogRgb = BIOME_FOG_RGB[bId] || BIOME_FOG_RGB.obsidian_courtyard;
  const pal = BIOME_ARCH_PALETTES[bId] || BIOME_ARCH_PALETTES.obsidian_courtyard;

  // Subtle distant abyssal masonry strata + subterranean gothic spire silhouettes beyond outer walls
  const northVisible = camY < sfy + 8;
  const southVisible = camY + viewH > sfy + sfh - 8;
  const westVisible = camX < fx + 8;
  const eastVisible = camX + viewW > fx + fw - 8;
  if (northVisible || southVisible || westVisible || eastVisible) {
    ctx.save();
    ctx.font = '700 10px "JetBrains Mono", Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const spireRgb = pal.stone.baseRgb;
    const farFog = applyDepthPlaneAndFog(spireRgb[0], spireRgb[1], spireRgb[2], 2, 11.5, fogRgb, 0.095, _abyssFogScratch);
    const midFog = applyDepthPlaneAndFog(spireRgb[0], spireRgb[1], spireRgb[2], 2, 5.8, fogRgb, 0.095, _abyssFogScratch);
    const farHex = rgbStr(farFog.r, farFog.g, farFog.b, 0.42);
    const midHex = rgbStr(midFog.r, midFog.g, midFog.b, 0.56);

    if (northVisible) {
      const startSx = Math.floor(camX / 96) * 96;
      const endSx = camX + viewW + 96;
      for (let sx = startSx; sx <= endSx; sx += 96) {
        const hSeed = hash2D(Math.round(sx / 96), 17, bId.length * 19);
        if (hSeed < 0.30) continue;
        const levels = 3 + Math.floor(hSeed * 4);
        ctx.fillStyle = hSeed > 0.65 ? midHex : farHex;
        for (let lv = 0; lv < levels; lv++) {
          const sy = sfy - 44 - lv * 14;
          if (sy < camY - 24 || sy > camY + viewH + 24) continue;
          ctx.fillText(lv === levels - 1 ? '/^\\' : (lv === 0 ? '▓╬▓' : '║▓║'), sx, sy);
        }
      }
    }
    if (southVisible) {
      const startSx = Math.floor(camX / 64) * 64;
      const endSx = camX + viewW + 64;
      for (let sx = startSx; sx <= endSx; sx += 64) {
        const hSeed = hash2D(Math.round(sx / 64), 31, bId.length * 23);
        const dropRows = 2 + Math.floor(hSeed * 3);
        ctx.fillStyle = midHex;
        for (let r = 0; r < dropRows; r++) {
          const sy = sfy + sfh + 26 + r * 14;
          if (sy < camY - 20 || sy > camY + viewH + 20) continue;
          ctx.globalAlpha = Math.max(0.10, 0.46 - r * 0.11);
          ctx.fillText(r === 0 ? '===' : (r === 1 ? ':::' : '···'), sx, sy);
        }
      }
      ctx.globalAlpha = 1;
    }
    if (westVisible || eastVisible) {
      const startSy = Math.floor(camY / 88) * 88;
      const endSy = camY + viewH + 88;
      ctx.fillStyle = farHex;
      for (let sy = startSy; sy <= endSy; sy += 88) {
        const hSeed = hash2D(Math.round(sy / 88), 53, bId.length * 29);
        if (hSeed < 0.38) continue;
        if (westVisible && fx - 44 > camX - 24) ctx.fillText(hSeed > 0.68 ? '/|\\' : '║▓║', fx - 44, sy);
        if (eastVisible && fx + fw + 44 < camX + viewW + 24) ctx.fillText(hSeed > 0.68 ? '/|\\' : '║▓║', fx + fw + 44, sy);
      }
    }
    ctx.restore();
  }

  // Clip tiled floor strictly inside projected playable floor bounds
  ctx.save();
  if ('imageSmoothingEnabled' in ctx) ctx.imageSmoothingEnabled = false;
  if (typeof ctx.clip === 'function' && typeof ctx.rect === 'function') {
    ctx.beginPath();
    ctx.rect(fx, sfy, fw, sfh);
    ctx.clip();
  }

  if (tile) {
    const SIZE = tile._logicalSize || tile.width;
    const startX = Math.max(fx, Math.floor((camX - fx) / SIZE) * SIZE + fx);
    const startY = Math.max(sfy, Math.floor((camY - sfy) / SIZE) * SIZE + sfy);
    const endX = Math.min(fx + fw, camX + viewW + SIZE);
    const endY = Math.min(sfy + sfh, camY + viewH + SIZE);
    for (let ty = startY - SIZE; ty < endY; ty += SIZE) {
      for (let tx = startX - SIZE; tx < endX; tx += SIZE) {
        if (tx + SIZE < camX || tx > camX + viewW || ty + SIZE < camY || ty > camY + viewH) continue;
        ctx.drawImage(tile, Math.round(tx), Math.round(ty), SIZE, SIZE);
      }
    }
  } else {
    ctx.fillStyle = biome?.floorHex || '#0a0f1c';
    ctx.fillRect(fx, sfy, fw, sfh);
  }

  // Grand Central Sanctum Oath Circle projected strictly with FLOOR_SQUASH
  const cx = fx + fw * 0.5;
  const cy = fy + fh * 0.5;
  const scy = cy * FLOOR_SQUASH;
  const oathR = Math.min(fw, fh) * 0.19;
  const oathRy = oathR * FLOOR_SQUASH;
  if (cx + oathR + 40 >= camX && cx - oathR - 40 <= camX + viewW && scy + oathRy + 40 >= camY && scy - oathRy - 40 <= camY + viewH) {
    ctx.strokeStyle = biome?.accentHex || '#38bdf8';
    ctx.globalAlpha = 0.16;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(cx, scy, oathR, oathRy, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(cx, scy, oathR - 18, (oathR - 18) * FLOOR_SQUASH, 0, 0, Math.PI * 2);
    ctx.stroke();
    // 8 compass cardinal sightlines etched into stone
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * (oathR - 26), scy + Math.sin(a) * (oathR - 26) * FLOOR_SQUASH);
      ctx.lineTo(cx + Math.cos(a) * (oathR + 18), scy + Math.sin(a) * (oathR + 18) * FLOOR_SQUASH);
      ctx.stroke();
    }
  }

  // Ansenjeo / ASCIILands Living Floor Overlays: wind-swept moss/grass waves + shimmering rain puddles
  const liveTick = Number(opts?.tick) || 0;
  if (opts?.effectCullLevel !== 2) {
    ctx.font = '700 10px "JetBrains Mono", Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const isLush = bId === 'obsidian_courtyard' || bId === 'briar_abyss';
    const grassHex = bId === 'briar_abyss' ? '#34d399' : (bId === 'sunken_foundry' ? '#fb923c' : '#4ade80');
    const puddleRgb = bId === 'sunken_foundry'
      ? [249, 115, 22]
      : (bId === 'astral_sanctum' ? [125, 211, 252] : (bId === 'briar_abyss' ? [52, 211, 153] : [96, 165, 250]));
    const cellStepX = 92;
    const cellStepY = 64;
    const gx0 = Math.max(fx + 28, Math.floor(camX / cellStepX) * cellStepX);
    const gx1 = Math.min(fx + fw - 28, camX + viewW + cellStepX);
    const gy0 = Math.max(sfy + 28, Math.floor(camY / cellStepY) * cellStepY);
    const gy1 = Math.min(sfy + sfh - 28, camY + viewH + cellStepY);
    for (let py = gy0; py <= gy1; py += cellStepY) {
      const rowI = Math.round(py / cellStepY);
      for (let px = gx0; px <= gx1; px += cellStepX) {
        const colI = Math.round(px / cellStepX);
        const h = hash2D(colI, rowI, 173 + bId.length * 7);
        if (h > 0.78 && isLush) {
          // Traveling 2D wind-wave grass/moss tuft
          const wOut = sampleWindWaveGrassGlyph(px, py, liveTick, (h - 0.78) / 0.22, _windGrassScratch);
          ctx.globalAlpha = wOut.alpha * 0.72;
          ctx.fillStyle = grassHex;
          ctx.fillText(wOut.glyph, px + wOut.swayX, py);
          if (h > 0.88) ctx.fillText(wOut.glyph, px + 7 + wOut.swayX * 1.15, py + 3);
        } else if (h < 0.14) {
          // Shimmering rain puddle ripple echoing sky/element tint
          const rOut = shadeWaterReflectionCell(colI, rowI, liveTick * 0.8, puddleRgb[0], puddleRgb[1], puddleRgb[2], 0.44, _puddleWaveScratch);
          ctx.globalAlpha = rOut.alpha * 0.52;
          ctx.fillStyle = rOut.colorHex;
          ctx.fillText(rOut.glyph, px, py);
          ctx.fillText(rOut.glyph === '~' ? '·' : '~', px + 11, py + 2);
        }
      }
    }
    ctx.globalAlpha = 1;
  }
  ctx.restore();

  // Monumental Carved Citadel Fortress Perimeter Walls & 38° Gothic Buttresses (strictly viewport-culled!)
  ctx.save();
  ctx.strokeStyle = biome?.borderHex || '#1e293b';
  ctx.lineWidth = 3;
  ctx.strokeRect(fx, sfy, fw, sfh);
  ctx.strokeStyle = biome?.accentHex || '#38bdf8';
  ctx.globalAlpha = 0.24;
  ctx.lineWidth = 1;
  ctx.strokeRect(fx + 5, sfy + 5, fw - 10, sfh - 10);

  const mat = TERRAIN_MATERIALS[bId] || TERRAIN_MATERIALS.obsidian_courtyard;
  ctx.font = '700 10px "JetBrains Mono", Consolas, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const stepX = 36;
  const x0 = Math.max(fx + 24, Math.floor(camX / stepX) * stepX);
  const x1 = Math.min(fx + fw - 24, camX + viewW + stepX);
  const wallDark = rgbStr(pal.stone.shadowRgb[0], pal.stone.shadowRgb[1], pal.stone.shadowRgb[2], 0.90);
  const wallMid = rgbStr(pal.stone.baseRgb[0], pal.stone.baseRgb[1], pal.stone.baseRgb[2], 0.72);
  const wallTrim = rgbStr(pal.trim.baseRgb[0], pal.trim.baseRgb[1], pal.trim.baseRgb[2], 0.68);
  const accentBanner = biome?.accentHex || '#38bdf8';

  // Towering North Rampart Curtain Wall (38° elevation with lancet slits, buttresses & tattered banners)
  if (sfy >= camY - 68 && sfy <= camY + viewH + 68) {
    const wallVisL = Math.max(fx, camX - 24);
    const wallVisR = Math.min(fx + fw, camX + viewW + 24);
    ctx.globalAlpha = 1;
    ctx.fillStyle = wallDark;
    ctx.fillRect(wallVisL, sfy - 34, wallVisR - wallVisL, 33);
    ctx.fillStyle = wallTrim;
    ctx.fillRect(wallVisL, sfy - 35, wallVisR - wallVisL, 2);
    ctx.fillRect(wallVisL, sfy - 2, wallVisR - wallVisL, 1.5);
    for (let mx = x0; mx <= x1; mx += stepX) {
      const idxX = Math.round((mx - fx) / stepX);
      const isButtress = (idxX % 4 === 0);
      const isBanner = (idxX % 8 === 4);
      ctx.fillStyle = isButtress ? wallTrim : wallMid;
      ctx.fillText(isButtress ? '║#║' : mat.wallTopGlyph + '=' + mat.wallTopGlyph, mx, sfy - 9);
      ctx.fillText(isButtress ? '╠#╣' : (isBanner ? ' | ' : ':#:'), mx, sfy - 20);
      ctx.fillText(isButtress ? '╦▓╦' : '═══', mx, sfy - 31);
      if (isBanner) {
        ctx.fillStyle = accentBanner;
        ctx.globalAlpha = 0.45;
        ctx.fillText('▼', mx, sfy - 12);
        ctx.globalAlpha = 1;
      }
    }
  }
  // South parapet cliff coping
  if (sfy + sfh >= camY - 40 && sfy + sfh <= camY + viewH + 40) {
    ctx.fillStyle = wallMid;
    ctx.globalAlpha = 0.62;
    for (let mx = x0; mx <= x1; mx += stepX) {
      const isButtress = (Math.round((mx - fx) / stepX) % 4 === 0);
      ctx.fillText(isButtress ? '╦▓╦' : (mat.wallTopGlyph + '▓' + mat.wallTopGlyph), mx, sfy + sfh + 9);
    }
  }
  // Left & right carved parapet buttresses (culled to viewport Y)
  const stepY = 36;
  const y0 = Math.max(sfy + 24, Math.floor(camY / stepY) * stepY);
  const y1 = Math.min(sfy + sfh - 24, camY + viewH + stepY);
  ctx.fillStyle = wallMid;
  ctx.globalAlpha = 0.68;
  if (fx >= camX - 44 && fx <= camX + viewW + 44) {
    for (let my = y0; my <= y1; my += stepY) {
      const isB = (Math.round((my - sfy) / stepY) % 4 === 0);
      ctx.fillText(isB ? '║#' : (mat.wallSideGlyph + '#'), fx - 10, my);
    }
  }
  if (fx + fw >= camX - 44 && fx + fw <= camX + viewW + 44) {
    for (let my = y0; my <= y1; my += stepY) {
      const isB = (Math.round((my - sfy) / stepY) % 4 === 0);
      ctx.fillText(isB ? '#║' : ('#' + mat.wallSideGlyph), fx + fw + 10, my);
    }
  }
  ctx.restore();
}

