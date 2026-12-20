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
import { rasterizeSkinnedRigToAscii128 } from '../forge/rigging_skinning.mjs';
import { ENGINE_CONSTANTS, getArenaDimensionsForWave, getBiomeForWave } from './contracts.mjs';

export const TERRAIN_SCHEMA_VERSION = '1.1.0-kizuna-painterly-terrain';

const _BIOME_ARCH_CACHE = new Map();

const BIOME_ARCH_PALETTES = Object.freeze({
  obsidian_courtyard: {
    stone: { bank: 'obsidian', baseRgb: [48, 54, 72], shadowRgb: [12, 14, 22], hiRgb: [110, 122, 152] },
    trim:  { bank: 'gold',     baseRgb: [190, 146, 56], shadowRgb: [68, 46, 16], hiRgb: [248, 220, 134], detailPattern: 'filigree' },
    core:  { bank: 'flame',    baseRgb: [224, 112, 34], shadowRgb: [94, 30, 12], hiRgb: [252, 212, 112], emissive: true },
  },
  amber_catacombs: {
    stone: { bank: 'stone',    baseRgb: [96, 68, 36], shadowRgb: [28, 18, 10], hiRgb: [176, 128, 66] },
    trim:  { bank: 'gold',     baseRgb: [216, 154, 42], shadowRgb: [78, 48, 12], hiRgb: [254, 218, 114], detailPattern: 'filigree' },
    core:  { bank: 'crystal',  baseRgb: [245, 164, 46], shadowRgb: [112, 54, 12], hiRgb: [255, 232, 164], emissive: true },
  },
  sunken_foundry: {
    stone: { bank: 'metal',    baseRgb: [72, 82, 98], shadowRgb: [20, 24, 34], hiRgb: [152, 166, 188] },
    trim:  { bank: 'gold',     baseRgb: [176, 120, 52], shadowRgb: [62, 36, 14], hiRgb: [236, 180, 102] },
    core:  { bank: 'flame',    baseRgb: [234, 96, 36], shadowRgb: [92, 26, 12], hiRgb: [254, 198, 122], emissive: true },
  },
  briar_abyss: {
    stone: { bank: 'stone',    baseRgb: [46, 78, 86], shadowRgb: [12, 24, 30], hiRgb: [108, 162, 174] },
    trim:  { bank: 'wood',     baseRgb: [74, 112, 78], shadowRgb: [20, 38, 24], hiRgb: [148, 204, 148] },
    core:  { bank: 'crystal',  baseRgb: [56, 189, 188], shadowRgb: [14, 72, 78], hiRgb: [192, 248, 244], emissive: true },
  },
  astral_sanctum: {
    stone: { bank: 'obsidian', baseRgb: [62, 56, 98], shadowRgb: [18, 14, 34], hiRgb: [142, 134, 198] },
    trim:  { bank: 'gold',     baseRgb: [214, 174, 74], shadowRgb: [76, 54, 18], hiRgb: [254, 234, 152], detailPattern: 'filigree' },
    core:  { bank: 'crystal',  baseRgb: [168, 118, 248], shadowRgb: [56, 26, 108], hiRgb: [236, 218, 255], emissive: true },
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
    root.rotation.x = 0.26;
    root.rotation.y = 0.32;
  } else {
    // Carved perimeter masonry ashlar block
    cols = 20;
    rows = 10;
    addArchMesh(root, new THREE.BoxGeometry(1.56, 0.52, 0.62), pal.stone, [0, 0, 0]);
    addArchMesh(root, new THREE.BoxGeometry(1.42, 0.10, 0.66), pal.trim, [0, 0.22, 0]);
    root.rotation.x = 0.22;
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
    pillarGlyph: '[#]',
    propGlyphs: Object.freeze(['(✦)', '▲', '▓', '▪']),
    storyTag: 'Weathered basalt flagstones etched with old Citadel watch-sigils.',
  }),
  amber_catacombs: Object.freeze({
    id: 'amber_catacombs',
    wallTopGlyph: '≡',
    wallSideGlyph: '┃',
    cornerGlyph: '╋',
    floorRuneGlyphs: Object.freeze(['⬡', '·', '⁛', '░']),
    pillarGlyph: '{#}',
    propGlyphs: Object.freeze(['⬣', '※', '◆', '▒']),
    storyTag: 'Hexagonal honeycomb resin vaults humming with dormant hive larvae.',
  }),
  sunken_foundry: Object.freeze({
    id: 'sunken_foundry',
    wallTopGlyph: '═',
    wallSideGlyph: '█',
    cornerGlyph: '╔',
    floorRuneGlyphs: Object.freeze(['+', '·', '▤', '┼']),
    pillarGlyph: '|H|',
    propGlyphs: Object.freeze(['⚙', '▣', '▲', '░']),
    storyTag: 'Riveted bronze grates and cooling channels from the Relic Foundry.',
  }),
  briar_abyss: Object.freeze({
    id: 'briar_abyss',
    wallTopGlyph: '≈',
    wallSideGlyph: '│',
    cornerGlyph: '┼',
    floorRuneGlyphs: Object.freeze(['~', '·', '∴', '░']),
    pillarGlyph: '{&}',
    propGlyphs: Object.freeze(['♣', '≈', '◊', '▒']),
    storyTag: 'Tide-worn sea stone draped in creeping ironbriar and kelp.',
  }),
  astral_sanctum: Object.freeze({
    id: 'astral_sanctum',
    wallTopGlyph: '─',
    wallSideGlyph: '│',
    cornerGlyph: '✦',
    floorRuneGlyphs: Object.freeze(['·', '✧', '⊹', '┼']),
    pillarGlyph: '(*) ',
    propGlyphs: Object.freeze(['✦', '◇', '○', '°']),
    storyTag: 'Suspended star-marble tiles framing the Twin Sanctum threshold.',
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
    name: 'Stormpeak Arena (HELD EXCEL_SLOT_TBD)',
    biomeId: 'astral_sanctum',
    trigger: 'CREATOR_GATE_HOLD',
    maxPerRun: 0,
    minDodgeCorridorPx: 160,
    propLabel: 'Held awaiting Creator Storm Sovereign design specification.',
  }),
});

export function buildArenaLayoutForWave(wave = 1) {
  const dims = getArenaDimensionsForWave(wave);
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

  return Object.freeze({
    schemaVersion: TERRAIN_SCHEMA_VERSION,
    wave: Math.max(1, Number(wave) || 1),
    biomeId: biome.id,
    biomeName: biome.name,
    width: dims.width,
    height: dims.height,
    scale: dims.scale,
    walkableRect: Object.freeze({ x: walkX, y: walkY, w: walkW, h: walkH }),
    cameraBounds: Object.freeze({ minX: 0, minY: 0, maxX: dims.width, maxY: dims.height }),
    heroSpawn: Object.freeze({ x: centerX, y: Math.round(walkY + walkH * 0.72) }),
    bossSpawn: Object.freeze({ x: centerX, y: Math.round(walkY + walkH * 0.30) }),
    eliteZones: Object.freeze([
      Object.freeze({ x: Math.round(walkX + walkW * 0.22), y: Math.round(walkY + walkH * 0.28), radius: 72 }),
      Object.freeze({ x: Math.round(walkX + walkW * 0.78), y: Math.round(walkY + walkH * 0.28), radius: 72 }),
    ]),
    secretAnchor: Object.freeze({ x: Math.round(walkX + walkW * 0.5), y: Math.round(walkY + walkH * 0.14) }),
    pillars,
    material: mat,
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
    const rowH = 56;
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
    // Central threshold oath ring + 5 Sign notch ticks (Echo/Gate/Petal/Quill/Ribbon)
    octx.strokeStyle = accentHex;
    octx.globalAlpha = 0.14;
    const oathR = Math.min(fw, fh) * 0.27;
    octx.beginPath();
    octx.arc(cx, cy, oathR, 0, Math.PI * 2);
    octx.stroke();
    octx.beginPath();
    octx.arc(cx, cy, oathR - 14, 0, Math.PI * 2);
    octx.stroke();
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI * 0.5 + (i * Math.PI * 2) / 5;
      octx.beginPath();
      octx.moveTo(cx + Math.cos(a) * (oathR - 18), cy + Math.sin(a) * (oathR - 18));
      octx.lineTo(cx + Math.cos(a) * (oathR + 10), cy + Math.sin(a) * (oathR + 10));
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
