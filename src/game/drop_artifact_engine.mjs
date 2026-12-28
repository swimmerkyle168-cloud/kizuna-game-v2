/**
 * KIZUNA Painterly 3D-to-ASCII Drop Relic Engine
 *
 * Replaces flat geometric drop pickups with sculpted, multi-part 3D Citadel
 * vessels baked via rasterizeSkinnedRigToAscii128 (material BRDF + Z-buffer
 * crevice AO + tonal pigment glyphs) across all 8 base skills and 36 pairwise
 * fusions, animated across 6 deterministic lifecycle states and reused identically
 * across Ground Drop -> Pickup -> HUD Slot -> Fusion Preview -> Live Cast VFX.
 */

import * as THREE from 'three';
import { rasterizeSkinnedRigToAscii128 } from '../shared/ascii_rasterizer_128.mjs';
import { BASE_DROP_SKILLS_8, resolveFullDropSkillSpec } from './player_projectiles_and_skills.mjs';

export const RELIC_LIFECYCLE_STATES = Object.freeze({
  SPAWN: 'SPAWN',
  FORMATION: 'FORMATION',
  SETTLING: 'SETTLING',
  IDLE: 'IDLE',
  PICKUP: 'PICKUP',
  DISSOLUTION: 'DISSOLUTION',
});

const SKILL_MATERIAL_PALETTES = Object.freeze({
  FIRE: Object.freeze({
    bank: 'flame',
    baseRgb: [249, 115, 22],
    shadowRgb: [124, 34, 12],
    hiRgb: [254, 240, 138],
    accentRgb: [255, 250, 210],
    emissive: true,
    hex: '#fb923c',
    hiHex: '#fef08a',
  }),
  ICE: Object.freeze({
    bank: 'crystal',
    baseRgb: [56, 189, 248],
    shadowRgb: [14, 74, 118],
    hiRgb: [224, 242, 254],
    accentRgb: [240, 249, 255],
    detailPattern: 'crystal_facets',
    emissive: false,
    hex: '#38bdf8',
    hiHex: '#e0f2fe',
  }),
  HOMING: Object.freeze({
    bank: 'crystal',
    baseRgb: [168, 85, 247],
    shadowRgb: [59, 20, 98],
    hiRgb: [233, 213, 255],
    accentRgb: [250, 245, 255],
    detailPattern: 'crystal_facets',
    emissive: true,
    hex: '#c084fc',
    hiHex: '#f3e8ff',
  }),
  PIERCE: Object.freeze({
    bank: 'metal',
    baseRgb: [234, 179, 8],
    shadowRgb: [92, 62, 12],
    hiRgb: [254, 249, 195],
    accentRgb: [255, 255, 245],
    detailPattern: 'blade_runes',
    emissive: false,
    hex: '#facc15',
    hiHex: '#fef9c3',
  }),
  TRI: Object.freeze({
    bank: 'crystal',
    baseRgb: [74, 222, 128],
    shadowRgb: [16, 82, 42],
    hiRgb: [217, 249, 157],
    accentRgb: [236, 253, 245],
    detailPattern: 'crystal_facets',
    emissive: false,
    hex: '#4ade80',
    hiHex: '#d9f99d',
  }),
  SPLIT: Object.freeze({
    bank: 'crystal',
    baseRgb: [232, 121, 249],
    shadowRgb: [108, 30, 128],
    hiRgb: [253, 230, 255],
    accentRgb: [255, 255, 255],
    detailPattern: 'crystal_facets',
    emissive: false,
    hex: '#f0abfc',
    hiHex: '#ffffff',
  }),
  RAPID: Object.freeze({
    bank: 'metal',
    baseRgb: [52, 211, 153],
    shadowRgb: [14, 78, 56],
    hiRgb: [209, 250, 229],
    accentRgb: [236, 253, 245],
    detailPattern: 'blade_runes',
    emissive: false,
    hex: '#34d399',
    hiHex: '#ecfdf5',
  }),
  BOMB: Object.freeze({
    bank: 'flame',
    baseRgb: [244, 63, 94],
    shadowRgb: [110, 18, 38],
    hiRgb: [254, 205, 211],
    accentRgb: [254, 240, 138],
    emissive: false,
    hex: '#f43f5e',
    hiHex: '#fde047',
  }),
});

const ENGRAVED_GOLD = Object.freeze({
  bank: 'gold',
  baseRgb: [202, 152, 52],
  shadowRgb: [72, 48, 14],
  hiRgb: [250, 224, 136],
  accentRgb: [255, 245, 190],
  detailPattern: 'filigree',
});

const FORGED_OBSIDIAN = Object.freeze({
  bank: 'obsidian',
  baseRgb: [46, 52, 68],
  shadowRgb: [12, 14, 22],
  hiRgb: [108, 118, 144],
});

const IRON_HOOP = Object.freeze({
  bank: 'metal',
  baseRgb: [94, 102, 120],
  shadowRgb: [24, 28, 38],
  hiRgb: [188, 198, 220],
});

function addRelicMesh(parent, geometry, matCfg, pos = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1]) {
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
    accentRgb: matCfg.accentRgb || matCfg.hiRgb,
    detailPattern: matCfg.detailPattern || null,
    emissive: Boolean(matCfg.emissive),
  };
  parent.add(mesh);
  return mesh;
}

function disposeGroup(root) {
  if (!root) return;
  root.traverse((obj) => {
    if (obj.geometry?.dispose) obj.geometry.dispose();
    if (Array.isArray(obj.material)) obj.material.forEach((m) => m?.dispose?.());
    else if (obj.material?.dispose) obj.material.dispose();
  });
}

function appendPrimaryArchetypeGeometry(group, skillId, pal, variantPhase = 0) {
  const rotBias = variantPhase === 1 ? 0.28 : 0;
  switch (skillId) {
    case 'FIRE': {
      // Sculpted Citadel Ember Chalice with stepped flame tongues
      addRelicMesh(group, new THREE.CylinderGeometry(0.46, 0.26, 0.42, 8), FORGED_OBSIDIAN, [0, -0.34, 0]);
      addRelicMesh(group, new THREE.TorusGeometry(0.48, 0.08, 8, 16), ENGRAVED_GOLD, [0, -0.14, 0], [Math.PI * 0.5, 0, 0]);
      addRelicMesh(group, new THREE.ConeGeometry(0.36, 0.92, 7), pal, [0, 0.34, 0], [0, rotBias, 0]);
      addRelicMesh(group, new THREE.ConeGeometry(0.20, 0.62, 6), pal, [-0.22, 0.22, 0.06], [0, 0, 0.32]);
      addRelicMesh(group, new THREE.ConeGeometry(0.20, 0.62, 6), pal, [0.22, 0.22, -0.06], [0, 0, -0.32]);
      break;
    }
    case 'ICE': {
      // Hexagonal Glacial Monolith nestled in silver-gold basal prongs
      addRelicMesh(group, new THREE.CylinderGeometry(0.42, 0.52, 0.28, 6), FORGED_OBSIDIAN, [0, -0.44, 0]);
      addRelicMesh(group, new THREE.ConeGeometry(0.34, 1.15, 6), pal, [0, 0.22, 0], [0, rotBias, 0]);
      addRelicMesh(group, new THREE.ConeGeometry(0.18, 0.72, 5), pal, [-0.28, -0.05, 0.08], [0.12, 0, 0.45]);
      addRelicMesh(group, new THREE.ConeGeometry(0.18, 0.72, 5), pal, [0.28, -0.05, -0.08], [-0.12, 0, -0.45]);
      addRelicMesh(group, new THREE.TorusGeometry(0.44, 0.05, 6, 12), ENGRAVED_GOLD, [0, -0.28, 0], [Math.PI * 0.5, 0, 0]);
      break;
    }
    case 'HOMING': {
      // Abyssal Ocular Sphere inside crossed bronze astrolabe gimbal rings
      addRelicMesh(group, new THREE.SphereGeometry(0.38, 14, 12), pal, [0, 0.06, 0]);
      addRelicMesh(group, new THREE.SphereGeometry(0.16, 10, 8), FORGED_OBSIDIAN, [0, 0.06, 0.32]);
      addRelicMesh(group, new THREE.TorusGeometry(0.58, 0.07, 8, 20), ENGRAVED_GOLD, [0, 0.06, 0], [0.42, rotBias, 0.25]);
      addRelicMesh(group, new THREE.TorusGeometry(0.68, 0.06, 8, 20), IRON_HOOP, [0, 0.06, 0], [-0.55, -rotBias, 0.85]);
      addRelicMesh(group, new THREE.OctahedronGeometry(0.14, 0), ENGRAVED_GOLD, [0, -0.58, 0]);
      break;
    }
    case 'PIERCE': {
      // Twin-Conductor Lightning Rail Spearhead & Voltaic Coil Rings
      addRelicMesh(group, new THREE.ConeGeometry(0.28, 1.18, 4), pal, [0, 0.26, 0], [0, Math.PI * 0.25 + rotBias, 0]);
      addRelicMesh(group, new THREE.BoxGeometry(0.68, 0.14, 0.22), ENGRAVED_GOLD, [0, -0.24, 0]);
      addRelicMesh(group, new THREE.CylinderGeometry(0.11, 0.14, 0.56, 8), FORGED_OBSIDIAN, [0, -0.52, 0]);
      addRelicMesh(group, new THREE.TorusGeometry(0.36, 0.055, 6, 16), pal, [0, -0.02, 0], [Math.PI * 0.45, 0.2, 0]);
      addRelicMesh(group, new THREE.TorusGeometry(0.28, 0.05, 6, 16), pal, [0, 0.24, 0], [Math.PI * 0.45, -0.2, 0]);
      break;
    }
    case 'TRI': {
      // Hydra Venom Three-Tine Trident Crown
      addRelicMesh(group, new THREE.BoxGeometry(0.84, 0.16, 0.24), ENGRAVED_GOLD, [0, -0.26, 0]);
      addRelicMesh(group, new THREE.ConeGeometry(0.18, 0.98, 5), pal, [0, 0.30, 0], [0, rotBias, 0]);
      addRelicMesh(group, new THREE.ConeGeometry(0.14, 0.78, 5), pal, [-0.34, 0.18, 0], [0, 0, 0.24]);
      addRelicMesh(group, new THREE.ConeGeometry(0.14, 0.78, 5), pal, [0.34, 0.18, 0], [0, 0, -0.24]);
      addRelicMesh(group, new THREE.CylinderGeometry(0.12, 0.16, 0.44, 6), FORGED_OBSIDIAN, [0, -0.52, 0]);
      break;
    }
    case 'SPLIT': {
      // Faceted Kaleidoscope Mirror Prism with orbiting glass shards
      addRelicMesh(group, new THREE.OctahedronGeometry(0.48, 0), pal, [0, 0.04, 0], [0.22, rotBias, 0.35]);
      addRelicMesh(group, new THREE.OctahedronGeometry(0.22, 0), ENGRAVED_GOLD, [-0.52, 0.18, 0.1], [0.4, 0.6, 0]);
      addRelicMesh(group, new THREE.OctahedronGeometry(0.22, 0), ENGRAVED_GOLD, [0.52, -0.10, -0.1], [-0.4, 0.6, 0]);
      addRelicMesh(group, new THREE.TorusGeometry(0.58, 0.05, 6, 16), IRON_HOOP, [0, 0.04, 0], [0.65, -0.35, 0]);
      break;
    }
    case 'RAPID': {
      // Winged Zephyr Gale Pinion Vane
      addRelicMesh(group, new THREE.ConeGeometry(0.20, 0.98, 6), pal, [0, 0.16, 0], [0, rotBias, 0]);
      addRelicMesh(group, new THREE.BoxGeometry(0.54, 0.22, 0.10), pal, [-0.36, 0.14, 0], [0.2, 0.1, 0.46]);
      addRelicMesh(group, new THREE.BoxGeometry(0.54, 0.22, 0.10), pal, [0.36, 0.14, 0], [0.2, -0.1, -0.46]);
      addRelicMesh(group, new THREE.BoxGeometry(0.40, 0.16, 0.10), ENGRAVED_GOLD, [-0.30, -0.14, 0], [0.2, 0.1, 0.32]);
      addRelicMesh(group, new THREE.BoxGeometry(0.40, 0.16, 0.10), ENGRAVED_GOLD, [0.30, -0.14, 0], [0.2, -0.1, -0.32]);
      addRelicMesh(group, new THREE.CylinderGeometry(0.11, 0.14, 0.42, 8), ENGRAVED_GOLD, [0, -0.44, 0]);
      break;
    }
    case 'BOMB':
    default: {
      // Iron-Hooped Siege Keg with engraved brass collar & ember fuse
      addRelicMesh(group, new THREE.CylinderGeometry(0.44, 0.44, 0.78, 12), FORGED_OBSIDIAN, [0, -0.08, 0]);
      addRelicMesh(group, new THREE.TorusGeometry(0.46, 0.06, 8, 16), IRON_HOOP, [0, 0.14, 0], [Math.PI * 0.5, 0, 0]);
      addRelicMesh(group, new THREE.TorusGeometry(0.46, 0.06, 8, 16), IRON_HOOP, [0, -0.30, 0], [Math.PI * 0.5, 0, 0]);
      addRelicMesh(group, new THREE.CylinderGeometry(0.12, 0.14, 0.22, 8), ENGRAVED_GOLD, [0, 0.36, 0]);
      addRelicMesh(group, new THREE.OctahedronGeometry(0.18, 0), pal, [0.12 + rotBias * 0.15, 0.56, 0.08]);
      break;
    }
  }
}

export function buildDropRelic3DGroup(skillIdA = 'FIRE', skillIdB = null, frameIdx = 0) {
  const idA = BASE_DROP_SKILLS_8[skillIdA] ? skillIdA : 'FIRE';
  const idB = skillIdB && BASE_DROP_SKILLS_8[skillIdB] ? skillIdB : null;
  const palA = SKILL_MATERIAL_PALETTES[idA] || SKILL_MATERIAL_PALETTES.FIRE;
  const palB = idB ? (SKILL_MATERIAL_PALETTES[idB] || palA) : null;

  const root = new THREE.Group();
  // Engraved Citadel Relic Plinth Ring
  addRelicMesh(root, new THREE.CylinderGeometry(0.60, 0.68, 0.14, 10), FORGED_OBSIDIAN, [0, -0.68, 0]);
  addRelicMesh(root, new THREE.TorusGeometry(0.62, 0.05, 6, 16), ENGRAVED_GOLD, [0, -0.60, 0], [Math.PI * 0.5, 0, 0]);

  appendPrimaryArchetypeGeometry(root, idA, palA, frameIdx % 2);

  if (idB && palB) {
    // Dual-elemental fusion crown & flanking twin resonance satellites
    const tilt = frameIdx % 2 === 1 ? 0.35 : 0.0;
    addRelicMesh(root, new THREE.TorusGeometry(0.76, 0.055, 8, 18), ENGRAVED_GOLD, [0, 0.05, 0], [0.52, tilt, 0.25]);
    addRelicMesh(root, new THREE.OctahedronGeometry(0.24, 0), palB, [-0.62, 0.26, 0.16], [0.3, tilt, 0.5]);
    addRelicMesh(root, new THREE.OctahedronGeometry(0.24, 0), palB, [0.62, -0.14, -0.16], [-0.3, -tilt, 0.5]);
    if (idB === 'PIERCE' || idB === 'ICE' || idB === 'FIRE') {
      addRelicMesh(root, new THREE.ConeGeometry(0.16, 0.56, 5), palB, [0, 0.68, 0], [0, tilt, 0]);
    }
  }

  root.rotation.x = 0.24;
  root.rotation.y = frameIdx % 2 === 1 ? 0.36 : 0.14;
  return root;
}

const _RELIC_BAKE_CACHE = new Map();
const _MAX_RELIC_CACHE = 140;

function makeRelicKey(skillIdA, skillIdB, frameIdx) {
  const f = frameIdx % 2 === 1 ? 1 : 0;
  const a = BASE_DROP_SKILLS_8[skillIdA] ? skillIdA : 'FIRE';
  const b = skillIdB && BASE_DROP_SKILLS_8[skillIdB] ? skillIdB : '';
  if (!b) return `${a}::${f}`;
  const sorted = [a, b].sort();
  return `${sorted[0]}+${sorted[1]}::${f}`;
}

function unpackPackedToSpans(packed) {
  if (!packed || typeof packed.g !== 'string') return [];
  if (Array.isArray(packed.spans)) return packed.spans;
  const cols = Number(packed.cols) || 28;
  const rows = Number(packed.rows) || 24;
  const gStr = packed.g;
  const pal = Array.isArray(packed.p) ? packed.p : [];
  const ciArr = Array.isArray(packed.ci) ? packed.ci : [];
  const spans = [];
  let occIdx = 0;

  for (let r = 0; r < rows; r++) {
    const rowOff = r * cols;
    let c = 0;
    while (c < cols) {
      const ch = gStr[rowOff + c];
      if (!ch || ch === ' ') {
        c++;
        continue;
      }
      const hex = pal[ciArr[occIdx]] || '#e2e8f0';
      let text = ch;
      occIdx++;
      let nextC = c + 1;
      while (nextC < cols) {
        const ng = gStr[rowOff + nextC];
        if (!ng || ng === ' ') break;
        const nHex = pal[ciArr[occIdx]] || '#e2e8f0';
        if (nHex !== hex) break;
        text += ng;
        occIdx++;
        nextC++;
      }
      spans.push({ r, c, text, color: hex });
      c = nextC;
    }
  }
  return spans;
}

export function getDropRelicStamp(skillIdA = 'FIRE', skillIdB = null, frameIdx = 0) {
  const key = makeRelicKey(skillIdA, skillIdB, frameIdx);
  if (_RELIC_BAKE_CACHE.has(key)) return _RELIC_BAKE_CACHE.get(key);

  const cols = 28;
  const rows = 24;
  const root = buildDropRelic3DGroup(skillIdA, skillIdB, frameIdx);
  const cam = new THREE.OrthographicCamera(-0.98, 0.98, 0.94, -0.90, 0.1, 20);
  cam.position.set(0, 0.14, 4.5);
  cam.lookAt(0, -0.04, 0);
  cam.updateMatrixWorld(true);
  cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
  cam.updateProjectionMatrix();

  const baked = rasterizeSkinnedRigToAscii128(root, cam, {
    cols,
    rows,
    pigmentQuality: 'enhanced',
    fireBounce: 0.28,
  });
  disposeGroup(root);

  const spans = unpackPackedToSpans(baked?.packed);
  let canvas = null;
  let width = cols * 5.2;
  let height = rows * 6.8;

  if (typeof document !== 'undefined' && document.createElement && spans.length > 0) {
    const cellW = 5.0;
    const cellH = 6.6;
    const pad = 4;
    const dpr = 2;
    width = Math.ceil(cols * cellW + pad * 2);
    height = Math.ceil(rows * cellH + pad * 2);
    const off = document.createElement('canvas');
    off.width = width * dpr;
    off.height = height * dpr;
    const octx = off.getContext?.('2d');
    if (octx) {
      octx.save();
      octx.scale(dpr, dpr);
      octx.font = '800 7.8px "JetBrains Mono", Consolas, monospace';
      octx.textBaseline = 'top';
      octx.textAlign = 'left';

      for (let i = 0; i < spans.length; i++) {
        const sp = spans[i];
        const x = pad + sp.c * cellW;
        const y = pad + sp.r * cellH;
        octx.fillStyle = 'rgba(4, 6, 12, 0.94)';
        octx.fillText(sp.text, x + 0.75, y + 0.75);
        octx.fillStyle = sp.color || '#fef08a';
        octx.fillText(sp.text, x, y);
      }
      octx.restore();
      canvas = off;
    }
  }

  if (_RELIC_BAKE_CACHE.size >= _MAX_RELIC_CACHE) {
    const oldest = _RELIC_BAKE_CACHE.keys().next().value;
    _RELIC_BAKE_CACHE.delete(oldest);
  }
  const packedWithSpans = baked?.packed ? { ...baked.packed, spans } : null;
  const entry = { key, packed: packedWithSpans, spans, bounds: baked.bounds, canvas, width, height };
  _RELIC_BAKE_CACHE.set(key, entry);
  return entry;
}

export function resolveDropRelicLifecycle(pk, tick = 0) {
  const life = Math.max(0, Number(pk?.life) || 0);
  const maxLife = Math.max(120, Number(pk?.maxLife) || 900);
  const rem = Math.max(0, maxLife - life);

  if (pk?.pickupAnim > 0 || pk?.pickedUp) {
    const dur = Math.max(1, Number(pk?.pickupDuration) || 18);
    const p = Math.min(1, Math.max(0, (Number(pk?.pickupAnim) || 1) / dur));
    return {
      state: RELIC_LIFECYCLE_STATES.PICKUP,
      progress: p,
      scale: 1.08 - p * 0.55,
      alpha: Math.max(0.15, 1 - p * 0.7),
      liftPx: Math.sin(p * Math.PI) * 22,
      ringRadius: 16 * (1 - p * 0.6),
    };
  }
  if (life < 10) {
    const p = life / 10;
    return {
      state: RELIC_LIFECYCLE_STATES.SPAWN,
      progress: p,
      scale: 0.42 + p * 0.72,
      alpha: 0.55 + p * 0.45,
      liftPx: p * 18,
      ringRadius: 8 + p * 20,
    };
  }
  if (life < 26) {
    const p = (life - 10) / 16;
    return {
      state: RELIC_LIFECYCLE_STATES.FORMATION,
      progress: p,
      scale: 1.14 - p * 0.14,
      alpha: 0.96,
      liftPx: 18 - p * 6,
      ringRadius: 28 - p * 12,
    };
  }
  if (life < 44) {
    const p = (life - 26) / 18;
    const bounce = Math.abs(Math.sin(p * Math.PI * 1.5)) * (1 - p) * 10;
    return {
      state: RELIC_LIFECYCLE_STATES.SETTLING,
      progress: p,
      scale: 1.0,
      alpha: 1.0,
      liftPx: bounce,
      ringRadius: 16,
    };
  }
  if (rem <= 45) {
    const p = 1 - rem / 45;
    return {
      state: RELIC_LIFECYCLE_STATES.DISSOLUTION,
      progress: p,
      scale: 1.0 - p * 0.35,
      alpha: Math.max(0.08, 1 - p * 0.92),
      liftPx: p * 22,
      ringRadius: 16 + p * 14,
    };
  }
  return {
    state: RELIC_LIFECYCLE_STATES.IDLE,
    progress: ((life - 44 + tick) % 60) / 60,
    scale: 1.0,
    alpha: 1.0,
    liftPx: Math.sin((tick + life) * 0.09) * 3.5,
    ringRadius: 16,
  };
}

export function drawDropRelicOnCanvas(ctx, pk, player = null, tick = 0, idx = 0) {
  if (!ctx || !pk) return false;
  const spec = resolveFullDropSkillSpec(pk.skillId, pk.skillIdB || null);
  const lc = resolveDropRelicLifecycle(pk, tick);
  const pal = SKILL_MATERIAL_PALETTES[pk.skillId] || SKILL_MATERIAL_PALETTES.FIRE;
  const frameIdx = Math.floor((tick + idx * 7) / 14) % 2;
  const stamp = getDropRelicStamp(pk.skillId, pk.skillIdB || null, frameIdx);

  let drawX = pk.x;
  let drawY = pk.y;
  if (lc.state === RELIC_LIFECYCLE_STATES.PICKUP && player) {
    const ease = lc.progress * lc.progress;
    drawX = pk.x + (player.x - pk.x) * ease;
    drawY = pk.y + (player.y - 8 - pk.y) * ease - Math.sin(lc.progress * Math.PI) * 24;
  }

  ctx.save();
  ctx.globalAlpha = lc.alpha;

  // Grounded stone/obsidian contact disc (replaces flat ellipse halo)
  if (lc.state !== RELIC_LIFECYCLE_STATES.PICKUP) {
    ctx.fillStyle = 'rgba(4, 6, 12, 0.72)';
    ctx.beginPath();
    ctx.ellipse(drawX, drawY + 13, 15, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Etched ASCII rune ticks along ground plinth
    ctx.font = '700 8px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = pal.hiHex;
    const runeAngle = (tick + idx * 11) * 0.04;
    const glyphs = lc.state === RELIC_LIFECYCLE_STATES.DISSOLUTION ? [':', '.', '^', '*'] : ['·', '*', '✦', '·'];
    for (let k = 0; k < 4; k++) {
      const a = runeAngle + (k * Math.PI) / 2;
      ctx.fillText(glyphs[k], drawX + Math.cos(a) * lc.ringRadius, drawY + 12 + Math.sin(a) * (lc.ringRadius * 0.42));
    }
  }

  // Lifecycle burst glyphs for SPAWN / FORMATION / DISSOLUTION / PICKUP
  if (lc.state === RELIC_LIFECYCLE_STATES.SPAWN || lc.state === RELIC_LIFECYCLE_STATES.FORMATION) {
    ctx.font = '800 9px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = pal.hex;
    const r = lc.state === RELIC_LIFECYCLE_STATES.SPAWN ? (8 + lc.progress * 20) : (26 - lc.progress * 14);
    for (let s = 0; s < 6; s++) {
      const a = (Math.PI * 2 * s) / 6 + tick * 0.14;
      ctx.fillText(s % 2 === 0 ? '*' : '+', drawX + Math.cos(a) * r, drawY - lc.liftPx + Math.sin(a) * r * 0.68);
    }
  } else if (lc.state === RELIC_LIFECYCLE_STATES.DISSOLUTION) {
    ctx.font = '700 9px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = pal.hiHex;
    for (let s = 0; s < 5; s++) {
      const a = (Math.PI * 2 * s) / 5 + lc.progress * 2.2;
      const spread = 8 + lc.progress * 18;
      ctx.fillText(s % 2 === 0 ? '.' : '^', drawX + Math.cos(a) * spread, drawY - 8 - lc.progress * 22 + Math.sin(a) * 6);
    }
  }

  const drawW = 48 * lc.scale;
  const drawH = 48 * lc.scale;
  const cy = drawY - 8 - lc.liftPx;

  if (stamp?.canvas) {
    ctx.drawImage(stamp.canvas, drawX - drawW * 0.5, cy - drawH * 0.5, drawW, drawH);
  } else if (stamp?.spans) {
    ctx.font = '700 7px monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    for (let i = 0; i < stamp.spans.length; i++) {
      const sp = stamp.spans[i];
      ctx.fillStyle = sp.color || pal.hex;
      ctx.fillText(sp.text, drawX - 20 + sp.c * 1.4, cy - 16 + sp.r * 1.4);
    }
  }

  if (lc.state === RELIC_LIFECYCLE_STATES.IDLE || lc.state === RELIC_LIFECYCLE_STATES.SETTLING) {
    ctx.font = '800 9.5px "JetBrains Mono", Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const label = `${spec?.name || pk.skillId} [${pk.skillId}]`;
    const tw = Math.max(54, ctx.measureText(label).width + 10);
    ctx.fillStyle = 'rgba(7, 8, 12, 0.86)';
    ctx.fillRect(drawX - tw * 0.5, cy - 29, tw, 13);
    ctx.strokeStyle = pal.hex;
    ctx.lineWidth = 1;
    ctx.strokeRect(drawX - tw * 0.5, cy - 29, tw, 13);
    ctx.fillStyle = pal.hiHex;
    ctx.fillText(label, drawX, cy - 22.5);
  }

  ctx.restore();
  return true;
}

export function renderDropRelicPortrait(canvasEl, skillIdA = null, skillIdB = null, tick = 0) {
  if (!canvasEl) return false;
  const ctx = canvasEl.getContext?.('2d');
  if (!ctx) return false;
  const w = canvasEl.width || 40;
  const h = canvasEl.height || 40;
  ctx.clearRect(0, 0, w, h);

  if (!skillIdA && !skillIdB) {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '700 9px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('ORB', w * 0.5, h * 0.5);
    return true;
  }

  const a = skillIdA || skillIdB;
  const b = skillIdA && skillIdB ? skillIdB : null;
  const frameIdx = Math.floor(tick / 16) % 2;
  const stamp = getDropRelicStamp(a, b, frameIdx);
  const pal = SKILL_MATERIAL_PALETTES[a] || SKILL_MATERIAL_PALETTES.FIRE;

  ctx.fillStyle = '#07090f';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = b ? '#d4a938' : pal.hex;
  ctx.lineWidth = 1;
  ctx.strokeRect(0.5, 0.5, w - 1, h - 1);

  if (stamp?.canvas) {
    ctx.drawImage(stamp.canvas, 2, 2, w - 4, h - 4);
    return true;
  }
  return false;
}

export { SKILL_MATERIAL_PALETTES };
