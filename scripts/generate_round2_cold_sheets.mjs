#!/usr/bin/env node
/**
 * KIZUNA Round Two Cold-Test Proof Sheets Generator (Pure Node, Zero External Dependencies)
 *
 * Generates 5 pure-black (#000000), effects-off cold-test visual proof PNGs into pipeline/cold_test_round2/:
 *  1. player_projectiles_2x.png   — 9 weapon classes + 5 elemental forms at 2x AND 1x gameplay scale
 *  2. mob_to_skill_map_2x.png     — All 8 skill-bearing mobs (from core_mobs.kpack.json) beside their exact drop skill
 *  3. drop_skills_and_combos_2x.png — All 8 base skills + 12 representative fused Kirby-64 combos at 2x
 *  4. equipped_loadouts_3x.png    — Hero in 3 distinct loadouts: Naked Start vs Rare Sword+Shield+Charm vs 3pc SUNFIRE
 *  5. item_animations_2x.png      — 4 distinct named items across idle / windup / commit / recovery animation phases
 */

import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

import {
  PLAYER_WEAPON_PROJECTILES,
  ELEMENTAL_PROJECTILE_FORMS,
  ELEMENT_ASCII_PALETTES,
  BASE_DROP_SKILLS_8,
  MOB_TO_DROP_SKILL_MAP,
  DROP_SKILL_COMBINATIONS_36,
  resolveFullDropSkillSpec,
} from '../src/game/player_projectiles_and_skills.mjs';
import {
  getItemAnimationSpec,
  evaluateItemAnimationPose,
  auditAll233ItemAnimations,
} from '../src/game/item_animation_catalog.mjs';
import { MASTER_233_ITEMS_CATALOG } from '../src/shared/kizuna_items_db_233.mjs';

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, 'pipeline', 'cold_test_round2');

// Minimal pure-Node PNG encoder
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const t = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([t, data])), 0);
  return Buffer.concat([len, t, data, crcBuf]);
}

function encodeRgbPng(width, height, rgb) {
  const raw = Buffer.alloc((width * 3 + 1) * height);
  for (let y = 0; y < height; y++) {
    const rowOff = y * (width * 3 + 1);
    raw[rowOff] = 0;
    rgb.copy(raw, rowOff + 1, y * width * 3, (y + 1) * width * 3);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  const idat = zlib.deflateSync(raw, { level: 6 });
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', idat),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function hexToRgb(hex) {
  const h = String(hex || '#e2e8f0').replace('#', '');
  if (h.length !== 6) return [226, 232, 240];
  return [
    parseInt(h.slice(0, 2), 16) || 0,
    parseInt(h.slice(2, 4), 16) || 0,
    parseInt(h.slice(4, 6), 16) || 0,
  ];
}

function setPixel(buf, w, h, x, y, rgb) {
  const ix = Math.round(x);
  const iy = Math.round(y);
  if (ix < 0 || ix >= w || iy < 0 || iy >= h) return;
  const off = (iy * w + ix) * 3;
  buf[off] = rgb[0];
  buf[off + 1] = rgb[1];
  buf[off + 2] = rgb[2];
}

function fillRect(buf, w, h, x0, y0, rw, rh, rgb) {
  for (let y = y0; y < y0 + rh; y++) {
    for (let x = x0; x < x0 + rw; x++) {
      setPixel(buf, w, h, x, y, rgb);
    }
  }
}

function drawRectOutline(buf, w, h, x0, y0, rw, rh, rgb) {
  const x1 = x0 + rw;
  const y1 = y0 + rh;
  for (let x = x0; x <= x1; x++) {
    setPixel(buf, w, h, x, y0, rgb);
    setPixel(buf, w, h, x, y1, rgb);
  }
  for (let y = y0; y <= y1; y++) {
    setPixel(buf, w, h, x0, y, rgb);
    setPixel(buf, w, h, x1, y, rgb);
  }
}

// Crisp 5x7 ASCII bitmap font covering letters, digits, and all dense-ASCII shading glyphs
const FONT_5X7 = {
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
  '.': ['00000', '00000', '00000', '00000', '00000', '01100', '01100'],
  ',': ['00000', '00000', '00000', '00000', '00110', '00100', '01000'],
  ':': ['00000', '00100', '00100', '00000', '00100', '00100', '00000'],
  ';': ['00000', '00100', '00100', '00000', '00100', '00100', '01000'],
  '\'': ['00100', '00100', '01000', '00000', '00000', '00000', '00000'],
  '`': ['01000', '00100', '00000', '00000', '00000', '00000', '00000'],
  '"': ['01010', '01010', '00000', '00000', '00000', '00000', '00000'],
  '-': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'],
  '_': ['00000', '00000', '00000', '00000', '00000', '00000', '11111'],
  '=': ['00000', '00000', '11111', '00000', '11111', '00000', '00000'],
  '~': ['00000', '00000', '01101', '10010', '00000', '00000', '00000'],
  '+': ['00000', '00100', '00100', '11111', '00100', '00100', '00000'],
  '*': ['00000', '10101', '01110', '11111', '01110', '10101', '00000'],
  '/': ['00001', '00010', '00100', '00100', '01000', '10000', '00000'],
  '\\': ['10000', '01000', '00100', '00100', '00010', '00001', '00000'],
  '|': ['00100', '00100', '00100', '00100', '00100', '00100', '00100'],
  '<': ['00010', '00100', '01000', '10000', '01000', '00100', '00010'],
  '>': ['01000', '00100', '00010', '00001', '00010', '00100', '01000'],
  '(': ['00010', '00100', '01000', '01000', '01000', '00100', '00010'],
  ')': ['01000', '00100', '00010', '00010', '00010', '00100', '01000'],
  '[': ['01110', '01000', '01000', '01000', '01000', '01000', '01110'],
  ']': ['01110', '00010', '00010', '00010', '00010', '00010', '01110'],
  '{': ['00011', '00100', '00100', '11000', '00100', '00100', '00011'],
  '}': ['11000', '00100', '00100', '00011', '00100', '00100', '11000'],
  '^': ['00100', '01010', '10001', '00000', '00000', '00000', '00000'],
  '!': ['00100', '00100', '00100', '00100', '00100', '00000', '00100'],
  '?': ['01110', '10001', '00010', '00100', '00100', '00000', '00100'],
  '#': ['01010', '11111', '01010', '01010', '11111', '01010', '00000'],
  '@': ['01110', '10001', '10111', '10101', '10110', '10000', '01110'],
  '%': ['11001', '11010', '00100', '00100', '01011', '10011', '00000'],
  '$': ['00100', '01111', '10100', '01110', '00101', '11110', '00100'],
  '&': ['01100', '10010', '10100', '01000', '10101', '10010', '01101'],
  '0': ['01110', '10011', '10101', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  '6': ['01110', '10000', '11110', '10001', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01110', '10001', '10000', '10000', '10000', '10001', '01110'],
  D: ['11100', '10010', '10001', '10001', '10001', '10010', '11100'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01110', '10001', '10000', '10111', '10001', '10001', '01110'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['01110', '00100', '00100', '00100', '00100', '00100', '01110'],
  J: ['00111', '00010', '00010', '00010', '10010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  o: ['00000', '00000', '01110', '10001', '10001', '10001', '01110'],
  x: ['00000', '00000', '10001', '01010', '00100', '01010', '10001'],
  v: ['00000', '00000', '10001', '10001', '01010', '00100', '00000'],
  z: ['00000', '00000', '11111', '00010', '00100', '01000', '11111'],
};

function drawGlyph(buf, w, h, ch, x, y, rgb, scale = 1) {
  const glyph = FONT_5X7[ch] || FONT_5X7[String(ch).toUpperCase()] || FONT_5X7['#'];
  if (!glyph) return;
  for (let row = 0; row < 7; row++) {
    const bits = glyph[row];
    for (let col = 0; col < 5; col++) {
      if (bits[col] !== '1') continue;
      for (let dy = 0; dy < scale; dy++) {
        for (let dx = 0; dx < scale; dx++) {
          setPixel(buf, w, h, x + col * scale + dx, y + row * scale + dy, rgb);
        }
      }
    }
  }
}

function drawText(buf, w, h, text, x, y, rgb, scale = 1) {
  const s = String(text || '');
  const stepX = 6 * scale;
  for (let i = 0; i < s.length; i++) {
    drawGlyph(buf, w, h, s[i], x + i * stepX, y, rgb, scale);
  }
}

function pickDenseAsciiColor(ch, palette) {
  const core = hexToRgb(palette.core || palette.coreHex || '#f8fafc');
  const mid = hexToRgb(palette.mid || palette.midHex || '#94a3b8');
  const edge = hexToRgb(palette.edge || palette.edgeHex || '#475569');
  if ('@#%&$WMBQ0O'.includes(ch)) return core;
  if ('=+*<>()/\\|[]{}^vxZ'.includes(ch)) return mid;
  return edge;
}

function drawDenseAsciiRows(buf, w, h, rows, centerX, centerY, palette, scale = 2) {
  if (!Array.isArray(rows) || rows.length === 0) return;
  const maxCols = Math.max(...rows.map((r) => String(r).length));
  const charW = 6 * scale;
  const charH = 8 * scale;
  const startX = Math.round(centerX - (maxCols * charW) * 0.5);
  const startY = Math.round(centerY - (rows.length * charH) * 0.5);

  for (let r = 0; r < rows.length; r++) {
    const line = String(rows[r]);
    for (let c = 0; c < line.length; c++) {
      const ch = line[c];
      if (ch === ' ') continue;
      const rgb = pickDenseAsciiColor(ch, palette);
      drawGlyph(buf, w, h, ch, startX + c * charW, startY + r * charH, rgb, scale);
    }
  }
}

function decodeRleIntoBuffer(buf, w, h, frameRle, palette, dstCenterX, dstCenterY, scale = 2) {
  if (!frameRle || !Array.isArray(frameRle.rows)) return false;
  const cols = Number(frameRle.c) || 32;
  const rows = Number(frameRle.r) || 32;
  const offX = Math.round(dstCenterX - (cols * scale) * 0.5);
  const offY = Math.round(dstCenterY - (rows * scale) * 0.5);
  const pal = Array.isArray(palette) && palette.length > 0 ? palette : ['#e2e8f0'];

  for (const rowEntry of frameRle.rows) {
    if (!Array.isArray(rowEntry) || rowEntry.length < 2) continue;
    const ry = Number(rowEntry[0]) || 0;
    const segs = String(rowEntry[1]).split('\t');
    for (const seg of segs) {
      const parts = seg.split(':');
      if (parts.length < 3) continue;
      const x0 = Number(parts[0]) || 0;
      const ci = Number(parts[1]) || 0;
      const text = parts.slice(2).join(':');
      const rgb = hexToRgb(pal[ci % pal.length]);
      for (let k = 0; k < text.length; k++) {
        if (text[k] === ' ') continue;
        const px = offX + (x0 + k) * scale;
        const py = offY + ry * scale;
        for (let dy = 0; dy < scale; dy++) {
          for (let dx = 0; dx < scale; dx++) {
            setPixel(buf, w, h, px + dx, py + dy, rgb);
          }
        }
      }
    }
  }
  return true;
}

// ---------------------------------------------------------------------------
// Sheet 1: Player Projectiles (9 Weapons + 5 Elements at 2x AND 1x gameplay scale)
// ---------------------------------------------------------------------------
function buildPlayerProjectilesSheet() {
  const weapons = Object.values(PLAYER_WEAPON_PROJECTILES);
  const elements = Object.entries(ELEMENTAL_PROJECTILE_FORMS).filter(([k]) => k !== 'physical');
  const entries = [
    ...weapons.map((w) => ({
      title: `WPN: ${w.weaponType.toUpperCase()}`,
      sub: w.name,
      rows: w.rowsA,
      palette: ELEMENT_ASCII_PALETTES[w.defaultElement || 'physical'],
    })),
    ...elements.map(([eleKey, e]) => ({
      title: `ELE: ${eleKey.toUpperCase()}`,
      sub: e.name || eleKey,
      rows: e.rowsA,
      palette: ELEMENT_ASCII_PALETTES[eleKey] || ELEMENT_ASCII_PALETTES.physical,
    })),
  ];

  const COLS = 4;
  const ROWS = Math.ceil(entries.length / COLS);
  const CELL_W = 340;
  const CELL_H = 210;
  const HEADER_H = 44;
  const W = COLS * CELL_W;
  const H = HEADER_H + ROWS * CELL_H;
  const rgb = Buffer.alloc(W * H * 3, 0);

  drawText(rgb, W, H, 'KIZUNA ROUND 2 COLD TEST: PLAYER PROJECTILES (2X CLOSEUP + 1X GAMEPLAY SCALE, ZERO TELEGRAPH)', 16, 15, [245, 208, 115], 2);

  entries.forEach((ent, idx) => {
    const c = idx % COLS;
    const r = Math.floor(idx / COLS);
    const ox = c * CELL_W;
    const oy = HEADER_H + r * CELL_H;
    drawRectOutline(rgb, W, H, ox + 3, oy + 3, CELL_W - 6, CELL_H - 6, [38, 42, 54]);
    drawText(rgb, W, H, ent.title, ox + 12, oy + 10, [248, 250, 252], 1);
    drawText(rgb, W, H, ent.sub.slice(0, 42), ox + 12, oy + 22, [148, 163, 184], 1);
    // 2x Cold-Test Closeup
    drawDenseAsciiRows(rgb, W, H, ent.rows, ox + Math.round(CELL_W * 0.44), oy + 108, ent.palette, 2);
    // 1x Gameplay Scale Inset
    drawRectOutline(rgb, W, H, ox + CELL_W - 118, oy + CELL_H - 76, 108, 66, [55, 65, 81]);
    drawText(rgb, W, H, '1X LIVE', ox + CELL_W - 110, oy + CELL_H - 70, [148, 163, 184], 1);
    drawDenseAsciiRows(rgb, W, H, ent.rows, ox + CELL_W - 64, oy + CELL_H - 36, ent.palette, 1);
  });

  const outPath = path.join(OUT_DIR, 'player_projectiles_2x.png');
  fs.writeFileSync(outPath, encodeRgbPng(W, H, rgb));
  return { file: 'pipeline/cold_test_round2/player_projectiles_2x.png', width: W, height: H, count: entries.length };
}

// ---------------------------------------------------------------------------
// Sheet 2: Mob -> Specific Drop Skill Map (8 skill-bearing mobs)
// ---------------------------------------------------------------------------
function buildMobToSkillSheet() {
  const mobsPack = JSON.parse(fs.readFileSync(path.join(ROOT, 'models', 'pack', 'core_mobs.kpack.json'), 'utf8'));
  const pairs = Object.entries(MOB_TO_DROP_SKILL_MAP);

  const COLS = 2;
  const ROWS = 4;
  const CELL_W = 620;
  const CELL_H = 190;
  const HEADER_H = 44;
  const W = COLS * CELL_W;
  const H = HEADER_H + ROWS * CELL_H;
  const rgb = Buffer.alloc(W * H * 3, 0);

  drawText(rgb, W, H, 'KIZUNA COLD TEST: SPECIFIC MOB -> SPECIFIC DROP SKILL (8 SKILL MOBS, 2X ON PURE BLACK)', 16, 15, [245, 208, 115], 2);

  pairs.forEach(([mobId, skillId], idx) => {
    const skill = BASE_DROP_SKILLS_8[skillId];
    const c = idx % COLS;
    const r = Math.floor(idx / COLS);
    const ox = c * CELL_W;
    const oy = HEADER_H + r * CELL_H;
    drawRectOutline(rgb, W, H, ox + 4, oy + 4, CELL_W - 8, CELL_H - 8, [38, 42, 54]);
    drawText(rgb, W, H, `${mobId.toUpperCase()}  ==>  ${skillId}: ${skill.name.toUpperCase()}`, ox + 14, oy + 12, [248, 250, 252], 1);
    const pSum = `RNG:${String(skill.playstyle?.preferredRange || 'mid').toUpperCase()} RHYTHM:${String(skill.playstyle?.fireRhythm || '').toUpperCase()} MOVE:${Math.round((skill.mechanics?.moveSpeedMult || 1) * 100)}%`;
    drawText(rgb, W, H, `ELE:${skill.element.toUpperCase()} | ${pSum}`.slice(0, 80), ox + 14, oy + 25, [148, 163, 184], 1);

    // Mob sprite from core_mobs.kpack.json at 2x
    const ent = mobsPack.entities?.[mobId];
    const mobFrame = ent?.dirs?.S || ent?.poses?.idle?.S || null;
    decodeRleIntoBuffer(rgb, W, H, mobFrame, mobsPack.palette, ox + 115, oy + 112, 2);

    // Arrow
    drawText(rgb, W, H, '===>', ox + 225, oy + 104, [245, 208, 115], 2);

    // Exact Dense-ASCII Drop Skill Projectile at 2x
    const pal = ELEMENT_ASCII_PALETTES[skill.element] || ELEMENT_ASCII_PALETTES.physical;
    drawDenseAsciiRows(rgb, W, H, skill.rowsA, ox + 430, oy + 112, pal, 2);
  });

  const outPath = path.join(OUT_DIR, 'mob_to_skill_map_2x.png');
  fs.writeFileSync(outPath, encodeRgbPng(W, H, rgb));
  return { file: 'pipeline/cold_test_round2/mob_to_skill_map_2x.png', width: W, height: H, mobPairs: pairs.length };
}

// ---------------------------------------------------------------------------
// Sheet 3: 8 Base Drop Skills + 12 Representative Fused Kirby-64 Combos
// ---------------------------------------------------------------------------
function buildDropSkillsAndCombosSheet() {
  const baseList = Object.values(BASE_DROP_SKILLS_8).map((s) => ({
    tag: `BASE: ${s.id}`,
    name: s.name,
    element: s.element,
    rows: s.rowsA,
    note: `CNT:${s.mechanics?.count ?? 1} SPD:${s.mechanics?.speed ?? 8}`,
  }));

  const repComboPairs = [
    ['FIRE', 'FIRE'], ['FIRE', 'ICE'], ['FIRE', 'PIERCE'], ['FIRE', 'BOMB'],
    ['ICE', 'PIERCE'], ['ICE', 'TRI'], ['ICE', 'SPLIT'], ['HOMING', 'PIERCE'],
    ['HOMING', 'BOMB'], ['TRI', 'RAPID'], ['SPLIT', 'BOMB'], ['RAPID', 'RAPID'],
  ];
  const comboList = repComboPairs.map(([a, b]) => {
    const c = resolveFullDropSkillSpec(a, b);
    return {
      tag: `FUSE: ${c.comboKey}`,
      name: c.name,
      element: c.element,
      rows: c.rowsA,
      note: `CNT:${c.mechanics?.count ?? 1} SPD:${c.mechanics?.speed ?? 8}`,
    };
  });

  const all = [...baseList, ...comboList];
  const COLS = 4;
  const ROWS = Math.ceil(all.length / COLS);
  const CELL_W = 340;
  const CELL_H = 185;
  const HEADER_H = 44;
  const W = COLS * CELL_W;
  const H = HEADER_H + ROWS * CELL_H;
  const rgb = Buffer.alloc(W * H * 3, 0);

  drawText(rgb, W, H, 'KIZUNA COLD TEST: 8 BASE DROP SKILLS + 12 REPRESENTATIVE KIRBY-64 FUSED COMBOS (36 TOTAL IN CODE)', 16, 15, [245, 208, 115], 2);

  all.forEach((item, idx) => {
    const c = idx % COLS;
    const r = Math.floor(idx / COLS);
    const ox = c * CELL_W;
    const oy = HEADER_H + r * CELL_H;
    drawRectOutline(rgb, W, H, ox + 3, oy + 3, CELL_W - 6, CELL_H - 6, idx < 8 ? [56, 70, 96] : [88, 56, 98]);
    drawText(rgb, W, H, `${item.tag}  [${item.element.toUpperCase()}]`, ox + 12, oy + 10, [248, 250, 252], 1);
    drawText(rgb, W, H, `${item.name.slice(0, 32)} (${item.note})`, ox + 12, oy + 22, [148, 163, 184], 1);
    const pal = ELEMENT_ASCII_PALETTES[item.element] || ELEMENT_ASCII_PALETTES.physical;
    drawDenseAsciiRows(rgb, W, H, item.rows, ox + Math.round(CELL_W * 0.5), oy + 108, pal, 2);
  });

  const outPath = path.join(OUT_DIR, 'drop_skills_and_combos_2x.png');
  fs.writeFileSync(outPath, encodeRgbPng(W, H, rgb));
  return { file: 'pipeline/cold_test_round2/drop_skills_and_combos_2x.png', width: W, height: H, shown: all.length, totalCombosInCatalog: Object.keys(DROP_SKILL_COMBINATIONS_36).length };
}

// ---------------------------------------------------------------------------
// Sheet 4: Hero in 3 Distinct Visible Equipment Loadouts
// ---------------------------------------------------------------------------
function buildEquippedLoadoutsSheet() {
  const heroesPack = JSON.parse(fs.readFileSync(path.join(ROOT, 'models', 'pack', 'core_heroes.kpack.json'), 'utf8'));
  const sevBase = heroesPack.entities?.hero_sev_base?.dirs?.S;
  const sevSunfire = heroesPack.entities?.hero_sev_sunfire?.dirs?.S || sevBase;

  const swordItem = MASTER_233_ITEMS_CATALOG.find((i) => i.type === 'Sword' && i.rarity === 'Rare') || MASTER_233_ITEMS_CATALOG.find((i) => i.type === 'Sword');
  const shieldItem = MASTER_233_ITEMS_CATALOG.find((i) => i.type === 'Shield') || MASTER_233_ITEMS_CATALOG[0];
  const charmItem = MASTER_233_ITEMS_CATALOG.find((i) => i.type === 'Charm') || MASTER_233_ITEMS_CATALOG[0];
  const sunfireItems = MASTER_233_ITEMS_CATALOG.filter((i) => i.setId === 'SUNFIRE' || String(i.name || '').toLowerCase().includes('sunfire')).slice(0, 3);

  const loadouts = [
    {
      title: '1. NAKED START (WAVE 1)',
      sub: 'BARE HANDS | ZERO STARTING GEAR',
      heroFrame: sevBase,
      leftItem: null,
      rightItem: null,
      neckItem: null,
    },
    {
      title: '2. ARMED LOADOUT (3 SLOTS)',
      sub: `${swordItem?.name || 'SWORD'} + ${shieldItem?.name || 'SHIELD'} + CHARM`,
      heroFrame: sevBase,
      leftItem: shieldItem,
      rightItem: swordItem,
      neckItem: charmItem,
    },
    {
      title: '3. 3PC SUNFIRE SET AVATAR',
      sub: 'SOLAR AVATAR FORM + ANIMATED SET GEAR',
      heroFrame: sevSunfire,
      leftItem: sunfireItems[1] || shieldItem,
      rightItem: sunfireItems[0] || swordItem,
      neckItem: sunfireItems[2] || charmItem,
    },
  ];

  const CELL_W = 420;
  const CELL_H = 380;
  const HEADER_H = 44;
  const W = CELL_W * 3;
  const H = HEADER_H + CELL_H;
  const rgb = Buffer.alloc(W * H * 3, 0);

  drawText(rgb, W, H, 'KIZUNA COLD TEST: VISIBLE EQUIPPED ITEMS ON HERO (3 LOADOUTS, PURE BLACK)', 16, 15, [245, 208, 115], 2);

  loadouts.forEach((ld, idx) => {
    const ox = idx * CELL_W;
    const oy = HEADER_H;
    drawRectOutline(rgb, W, H, ox + 4, oy + 4, CELL_W - 8, CELL_H - 8, [44, 50, 66]);
    drawText(rgb, W, H, ld.title, ox + 16, oy + 14, [248, 250, 252], 1);
    drawText(rgb, W, H, ld.sub.slice(0, 56), ox + 16, oy + 28, [148, 163, 184], 1);

    const cx = ox + Math.round(CELL_W * 0.5);
    const cy = oy + 210;
    decodeRleIntoBuffer(rgb, W, H, ld.heroFrame, heroesPack.palette, cx, cy, 3);

    if (ld.leftItem) {
      const spec = getItemAnimationSpec(ld.leftItem);
      drawDenseAsciiRows(rgb, W, H, spec.asciiRowsA, cx - 105, cy + 12, spec, 2);
      drawText(rgb, W, H, `L: ${ld.leftItem.type.toUpperCase()}`, ox + 20, oy + CELL_H - 36, [125, 211, 252], 1);
    } else {
      drawText(rgb, W, H, 'L: EMPTY (BARE HAND)', ox + 20, oy + CELL_H - 36, [100, 116, 139], 1);
    }

    if (ld.rightItem) {
      const spec = getItemAnimationSpec(ld.rightItem);
      drawDenseAsciiRows(rgb, W, H, spec.asciiRowsA, cx + 108, cy + 8, spec, 2);
      drawText(rgb, W, H, `R: ${ld.rightItem.type.toUpperCase()}`, ox + 165, oy + CELL_H - 36, [251, 191, 36], 1);
    } else {
      drawText(rgb, W, H, 'R: EMPTY (BARE FIST)', ox + 165, oy + CELL_H - 36, [100, 116, 139], 1);
    }

    if (ld.neckItem) {
      const spec = getItemAnimationSpec(ld.neckItem);
      drawDenseAsciiRows(rgb, W, H, spec.asciiRowsA, cx, cy - 102, spec, 1);
      drawText(rgb, W, H, `N: ${ld.neckItem.type.toUpperCase()}`, ox + 305, oy + CELL_H - 36, [192, 132, 252], 1);
    } else {
      drawText(rgb, W, H, 'N: EMPTY', ox + 305, oy + CELL_H - 36, [100, 116, 139], 1);
    }
  });

  const outPath = path.join(OUT_DIR, 'equipped_loadouts_3x.png');
  fs.writeFileSync(outPath, encodeRgbPng(W, H, rgb));
  return { file: 'pipeline/cold_test_round2/equipped_loadouts_3x.png', width: W, height: H, loadouts: loadouts.length };
}

// ---------------------------------------------------------------------------
// Sheet 5: Per-Item Animation Phases (4 Named Items x 4 Combat Phases)
// ---------------------------------------------------------------------------
function buildItemAnimationsSheet() {
  const sampleTypes = ['Sword', 'Staff', 'Bow', 'Shield'];
  const sampleItems = sampleTypes.map(
    (t) => MASTER_233_ITEMS_CATALOG.find((i) => i.type === t && (i.rarity === 'Unique' || i.rarity === 'Set' || i.rarity === 'Rare')) ||
      MASTER_233_ITEMS_CATALOG.find((i) => i.type === t) ||
      MASTER_233_ITEMS_CATALOG[0]
  );

  const phases = [
    { name: 'idle', label: 'IDLE', tick: 12, progress: 0 },
    { name: 'windup', label: 'WINDUP', tick: 24, progress: 0.25 },
    { name: 'commit', label: 'COMMIT (ACTIVE)', tick: 30, progress: 0.58 },
    { name: 'recovery', label: 'RECOVERY', tick: 40, progress: 0.9 },
  ];

  const CELL_W = 280;
  const CELL_H = 185;
  const HEADER_H = 44;
  const W = CELL_W * 4;
  const H = HEADER_H + CELL_H * sampleItems.length;
  const rgb = Buffer.alloc(W * H * 3, 0);

  const audit = auditAll233ItemAnimations();
  drawText(rgb, W, H, `KIZUNA COLD TEST: PER-ITEM ANIMATIONS (${audit.covered}/${audit.total} ITEMS COVERED) - IDLE / WINDUP / COMMIT / RECOVERY`, 16, 15, [245, 208, 115], 2);

  sampleItems.forEach((item, r) => {
    const spec = getItemAnimationSpec(item);
    phases.forEach((ph, c) => {
      const ox = c * CELL_W;
      const oy = HEADER_H + r * CELL_H;
      const pose = evaluateItemAnimationPose(spec, ph.name, ph.tick, ph.progress, 'base');
      drawRectOutline(rgb, W, H, ox + 3, oy + 3, CELL_W - 6, CELL_H - 6, ph.name === 'commit' ? [234, 88, 12] : [40, 46, 60]);
      drawText(rgb, W, H, `${item.name.slice(0, 24)}`, ox + 10, oy + 10, [248, 250, 252], 1);
      drawText(rgb, W, H, `${ph.label} | ${spec.craftTradition.toUpperCase()}`, ox + 10, oy + 22, [148, 163, 184], 1);
      drawText(
        rgb,
        W,
        H,
        `DX:${pose.dx.toFixed(1)} DY:${pose.dy.toFixed(1)} ROT:${pose.rot.toFixed(2)}`,
        ox + 10,
        oy + CELL_H - 18,
        [125, 211, 252],
        1
      );

      const cx = ox + Math.round(CELL_W * 0.5 + pose.dx * 2.2);
      const cy = oy + Math.round(104 + pose.dy * 2.2);
      drawDenseAsciiRows(rgb, W, H, ph.name === 'commit' ? spec.asciiRowsB : spec.asciiRowsA, cx, cy, spec, 2);

      // Draw material micro-glyph particles around active/commit poses
      if (pose.fxGlyph) {
        const microRgb = hexToRgb(spec.coreHex || '#fef08a');
        drawGlyph(rgb, W, H, pose.fxGlyph, cx + 52, cy - 26, microRgb, 2);
        drawGlyph(rgb, W, H, pose.fxGlyph, cx - 58, cy + 16, microRgb, 1);
      }
    });
  });

  const outPath = path.join(OUT_DIR, 'item_animations_2x.png');
  fs.writeFileSync(outPath, encodeRgbPng(W, H, rgb));
  return { file: 'pipeline/cold_test_round2/item_animations_2x.png', width: W, height: H, itemAudit: audit };
}

function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const manifest = {
    schema: 'KIZUNA_ROUND2_COLD_TEST_SHEETS_V1',
    backgroundHex: '#000000',
    effectsEnabled: false,
    sheets: {
      playerProjectiles: buildPlayerProjectilesSheet(),
      mobToSkillMap: buildMobToSkillSheet(),
      dropSkillsAndCombos: buildDropSkillsAndCombosSheet(),
      equippedLoadouts: buildEquippedLoadoutsSheet(),
      itemAnimations: buildItemAnimationsSheet(),
    },
  };
  fs.writeFileSync(path.join(OUT_DIR, 'round2_sheets_manifest.json'), JSON.stringify(manifest, null, 2));
  console.log(JSON.stringify(manifest, null, 2));
}

main();
