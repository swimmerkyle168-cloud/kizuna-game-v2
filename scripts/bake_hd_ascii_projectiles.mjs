/**
 * KIZUNA — High-Density Multi-Row ASCII Projectile Bakery (All 30 Bosses × 7 Attacks = 210 Slots)
 *
 * Generates /models/pack/boss_projectiles_hd_ascii.kpack.json in the exact KIZUNA RLE schema
 * ({ c, r, rows, cellW, cellH, trail, archetype, displayLabel }) while keeping every original
 * boss_*.kpack.json pack 100% byte-untouched for BEFORE cold-test comparison and SHA-256 locks.
 */

import fs from 'node:fs';
import path from 'node:path';
import { CANONICAL_BOSS_ATTACK_SPECS } from '../src/game/boss_attack_catalog.mjs';

const OUT_PATH = path.resolve(process.cwd(), 'models/pack/boss_projectiles_hd_ascii.kpack.json');

// Shared palette builder so the companion pack stays compact & fast to decode
const palette = [];
const paletteMap = new Map();
function pal(hex) {
  const norm = String(hex || '#f8fafc').toLowerCase();
  if (paletteMap.has(norm)) return paletteMap.get(norm);
  const idx = palette.length;
  palette.push(norm);
  paletteMap.set(norm, idx);
  return idx;
}

class AsciiCanvas {
  constructor(c, r) {
    this.c = c;
    this.r = r;
    this.chars = new Array(c * r).fill(' ');
    this.colors = new Int16Array(c * r).fill(-1);
  }
  inBounds(x, y) {
    return x >= 0 && y >= 0 && x < this.c && y < this.r;
  }
  set(x, y, ch, hex) {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (!this.inBounds(ix, iy) || !ch || ch === ' ') return;
    const i = iy * this.c + ix;
    this.chars[i] = ch[0];
    this.colors[i] = pal(hex);
  }
  text(x, y, str, hex) {
    const iy = Math.round(y);
    for (let k = 0; k < str.length; k++) {
      const ch = str[k];
      if (ch !== ' ') this.set(Math.round(x) + k, iy, ch, hex);
    }
  }
  fillRect(x0, y0, x1, y1, ch, hex) {
    for (let y = Math.round(y0); y <= Math.round(y1); y++) {
      for (let x = Math.round(x0); x <= Math.round(x1); x++) {
        this.set(x, y, ch, hex);
      }
    }
  }
  strokeRect(x0, y0, x1, y1, edgeHex, innerCorner = null) {
    const ax = Math.round(x0), ay = Math.round(y0), bx = Math.round(x1), by = Math.round(y1);
    for (let x = ax + 1; x < bx; x++) {
      this.set(x, ay, '=', edgeHex);
      this.set(x, by, '=', edgeHex);
    }
    for (let y = ay + 1; y < by; y++) {
      this.set(ax, y, '|', edgeHex);
      this.set(bx, y, '|', edgeHex);
    }
    this.set(ax, ay, innerCorner ? innerCorner[0] : '+', edgeHex);
    this.set(bx, ay, innerCorner ? innerCorner[1] : '+', edgeHex);
    this.set(ax, by, innerCorner ? innerCorner[2] : '+', edgeHex);
    this.set(bx, by, innerCorner ? innerCorner[3] : '+', edgeHex);
  }
  line(x0, y0, x1, y1, ch, hex) {
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 1.5));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      this.set(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, ch, hex);
    }
  }
  fillEllipse(cx, cy, rx, ry, fn) {
    for (let y = 0; y < this.r; y++) {
      for (let x = 0; x < this.c; x++) {
        const dx = (x - cx) / Math.max(0.5, rx);
        const dy = (y - cy) / Math.max(0.5, ry);
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d <= 1.0) {
          const out = fn(d, dx, dy, x, y);
          if (out) this.set(x, y, out[0], out[1]);
        }
      }
    }
  }
  toRle() {
    const rows = [];
    for (let y = 0; y < this.r; y++) {
      const segs = [];
      let x = 0;
      while (x < this.c) {
        const i = y * this.c + x;
        const ch = this.chars[i];
        if (ch === ' ' || this.colors[i] < 0) { x++; continue; }
        const colIdx = this.colors[i];
        const startX = x;
        let run = '';
        while (x < this.c) {
          const j = y * this.c + x;
          if (this.chars[j] === ' ' || this.colors[j] !== colIdx) break;
          run += this.chars[j];
          x++;
        }
        segs.push(`${startX}:${colIdx}:${run}`);
      }
      if (segs.length) rows.push([y, segs.join('\t')]);
    }
    return { c: this.c, r: this.r, rows };
  }
}

// Crisp high-density playing-card builder (true upright/angled card silhouette with large recognizable suit pips!)
function drawCard(opts = {}) {
  const {
    suit = 'SPADE', // SPADE | HEART | DIAMOND | CLUB
    rank = 'A',
    rimHex = '#e2e8f0',
    faceHex = '#f8fafc',
    shadeHex = '#cbd5e1',
    suitHex = suit === 'HEART' || suit === 'DIAMOND' ? '#dc2626' : '#0f172a',
    auraHex = null,
    blackflame = false,
    bungee = false,
    razorEdge = false,
  } = opts;
  const W = 28, H = 22;
  const cv = new AsciiCanvas(W, H);
  const cx = (W - 1) / 2;
  const cy = (H - 1) / 2;

  // Optional outer aura (Blackflame Red Ace / Bungee Gum / Razor wind glint)
  if (blackflame) {
    cv.fillEllipse(cx, cy, 13.8, 10.6, (d, dx, dy, x, y) => {
      if (d < 0.72) return null;
      const flicker = ((x * 7 + y * 13) % 5);
      if (flicker === 0) return ['^', '#09050f'];
      if (flicker === 1) return ['*', '#ef4444'];
      if (flicker === 2) return ['~', '#991b1b'];
      return ['#', '#581c87'];
    });
  } else if (bungee) {
    for (let y = 0; y < H; y++) {
      cv.set(1, y, y % 2 === 0 ? '~' : '(', '#f472b6');
      cv.set(W - 2, y, y % 2 === 0 ? ')' : '~', '#fbcfe8');
    }
    cv.text(0, 1, '~~', '#f472b6');
    cv.text(W - 2, H - 2, '~~', '#ec4899');
  } else if (auraHex) {
    cv.fillEllipse(cx, cy, 13.2, 10.2, (d, dx, dy, x, y) => {
      if (d < 0.84) return null;
      return [(x + y) % 2 === 0 ? '.' : '*', auraHex];
    });
  }

  // Card body rectangle (true playing card proportions)
  const x0 = 4, x1 = W - 5, y0 = 1, y1 = H - 2;
  // Subtle drop thickness rim
  for (let y = y0 + 1; y <= y1 + 1 && y < H; y++) cv.set(x1 + 1, y, '█', '#334155');
  for (let x = x0 + 1; x <= x1 + 1 && x < W; x++) cv.set(x, y1 + 1 < H ? y1 + 1 : y1, '▄', '#334155');

  // Ivory parchment face with soft inner gradient shading
  for (let y = y0 + 1; y < y1; y++) {
    for (let x = x0 + 1; x < x1; x++) {
      const nearEdge = x <= x0 + 2 || x >= x1 - 2 || y >= y1 - 2;
      cv.set(x, y, nearEdge ? ':' : '.', nearEdge ? shadeHex : faceHex);
    }
  }
  // Double-line crisp playing card border
  cv.strokeRect(x0, y0, x1, y1, blackflame ? '#facc15' : (bungee ? '#f472b6' : rimHex), ['╔', '╗', '╚', '╝']);
  for (let x = x0 + 1; x < x1; x++) { cv.set(x, y0, '═', blackflame ? '#fb7185' : rimHex); cv.set(x, y1, '═', blackflame ? '#fb7185' : rimHex); }
  for (let y = y0 + 1; y < y1; y++) { cv.set(x0, y, '║', blackflame ? '#fb7185' : rimHex); cv.set(x1, y, '║', blackflame ? '#fb7185' : rimHex); }
  // Inner hairline frame
  cv.strokeRect(x0 + 2, y0 + 1, x1 - 2, y1 - 1, shadeHex, ['.', '.', '.', '.']);

  // Corner rank + small suit pip
  const smallSuit = suit === 'HEART' ? '♥' : suit === 'DIAMOND' ? '♦' : suit === 'CLUB' ? '♣' : '♠';
  cv.text(x0 + 2, y0 + 2, rank, suitHex);
  cv.set(x0 + 2, y0 + 3, smallSuit, suitHex);
  cv.text(x1 - 2 - (rank.length - 1), y1 - 2, rank, suitHex);
  cv.set(x1 - 2, y1 - 3, smallSuit, suitHex);

  // Large iconic center suit emblem (unmistakable at combat distance!)
  const scx = Math.round(cx);
  const scy = Math.round(cy);
  const fillCore = (pts) => {
    for (const [dx, dy, ch, col] of pts) {
      cv.set(scx + dx, scy + dy, ch || '█', col || suitHex);
    }
  };
  const suitArt = [];
  if (suit === 'DIAMOND') {
    for (let dy = -5; dy <= 5; dy++) {
      const hw = 5 - Math.abs(dy);
      for (let dx = -hw; dx <= hw; dx++) {
        suitArt.push([dx, dy, Math.abs(dx) === hw ? (dx * dy < 0 ? '/' : '\\') : '#', Math.abs(dx) <= 1 && Math.abs(dy) <= 1 ? '#fda4af' : suitHex]);
      }
    }
  } else if (suit === 'HEART') {
    const mask = [
      ' .###. .###. ',
      '.#####.#####.',
      '#############',
      '#############',
      '.###########.',
      ' .#########. ',
      '  .#######.  ',
      '   .#####.   ',
      '    .###.    ',
      '     .#.     ',
    ];
    mask.forEach((row, ry) => {
      for (let rx = 0; rx < row.length; rx++) {
        if (row[rx] !== ' ') suitArt.push([rx - 6, ry - 5, row[rx] === '#' ? '♥' : '▒', rx >= 3 && rx <= 4 && ry <= 2 ? '#fecdd3' : suitHex]);
      }
    });
  } else if (suit === 'SPADE') {
    const mask = [
      '      ^      ',
      '     ###     ',
      '    #####    ',
      '   #######   ',
      '  #########  ',
      ' ########### ',
      ' ########### ',
      '  #### ####  ',
      '     ###     ',
      '    #####    ',
    ];
    mask.forEach((row, ry) => {
      for (let rx = 0; rx < row.length; rx++) {
        if (row[rx] !== ' ') suitArt.push([rx - 6, ry - 5, row[rx], ry <= 2 && rx === 6 ? '#64748b' : suitHex]);
      }
    });
  } else {
    const mask = [
      '    .###.    ',
      '   .#####.   ',
      '   .#####.   ',
      ' .##.###.##. ',
      '.###########.',
      '.###########.',
      ' .##.###.##. ',
      '     ###     ',
      '    #####    ',
      '   #######   ',
    ];
    mask.forEach((row, ry) => {
      for (let rx = 0; rx < row.length; rx++) {
        if (row[rx] !== ' ') suitArt.push([rx - 6, ry - 5, row[rx] === '#' ? '♣' : '.', suitHex]);
      }
    });
  }
  fillCore(suitArt);

  if (razorEdge) {
    cv.line(x1 + 1, y0, W - 1, y0 + 2, '/', '#f8fafc');
    cv.line(x1 + 1, y1, W - 1, y1 - 2, '\\', '#bae6fd');
  }
  return { rle: cv.toRle(), cellW: 1.55, cellH: 1.95 };
}

function drawAnchor(primary = '#cbd5e1', dark = '#475569', accent = '#38bdf8') {
  const cv = new AsciiCanvas(32, 24);
  const cx = 16;
  // Top shackle ring
  cv.fillEllipse(cx, 3, 3.2, 2.2, (d) => (d >= 0.55 ? ['O', accent] : null));
  // Heavy iron crossbar stock
  cv.fillRect(cx - 8, 6, cx + 8, 7, '=', primary);
  cv.set(cx - 9, 6, '[', dark); cv.set(cx + 9, 6, ']', dark);
  // Central iron shank
  cv.fillRect(cx - 1, 5, cx + 1, 19, '#', primary);
  cv.line(cx, 5, cx, 19, '|', '#f8fafc');
  // Curved anchor arms & barbed flukes
  for (let i = 0; i <= 10; i++) {
    const t = i / 10;
    const xL = cx - t * 11;
    const xR = cx + t * 11;
    const y = 20 - Math.pow(t, 1.8) * 8;
    cv.fillRect(xL - 1, y, xL + 1, y + 1, '#', i > 7 ? accent : primary);
    cv.fillRect(xR - 1, y, xR + 1, y + 1, '#', i > 7 ? accent : primary);
  }
  // Sharp barbed arrowheads on both flukes
  cv.text(2, 11, '/\\', '#f8fafc');
  cv.text(cx - 12, 12, '<##', accent);
  cv.text(28, 11, '/\\', '#f8fafc');
  cv.text(cx + 10, 12, '##>', accent);
  return { rle: cv.toRle(), cellW: 1.55, cellH: 1.85 };
}

function drawGalleon() {
  const cv = new AsciiCanvas(40, 24);
  // Rear/mid/front masts
  for (const mx of [12, 21, 30]) cv.line(mx, 2, mx, 14, '|', '#78350f');
  // Pennant flags
  cv.text(12, 1, '>==', '#dc2626');
  cv.text(21, 0, '>===', '#facc15');
  cv.text(30, 2, '>==', '#dc2626');
  // Full billowing sails
  for (let y = 4; y <= 11; y++) {
    const bulge = Math.round(Math.sin(((y - 4) / 7) * Math.PI) * 2.5);
    cv.fillRect(8, y, 13 + bulge, y, '▒', y % 2 === 0 ? '#f8fafc' : '#cbd5e1');
    cv.fillRect(17, y - 1, 23 + bulge, y - 1, '▓', y % 2 === 0 ? '#f8fafc' : '#e2e8f0');
    cv.fillRect(26, y, 31 + bulge, y, '▒', '#cbd5e1');
  }
  // Skull mark on center main sail
  cv.text(20, 7, '(@)', '#0f172a');
  cv.text(20, 8, ' X ', '#dc2626');
  // Curved wooden hull + bowsprit + gunports
  cv.fillRect(5, 14, 33, 16, '#', '#92400e');
  cv.fillRect(7, 17, 31, 19, '=', '#78350f');
  cv.fillRect(9, 20, 28, 20, '_', '#451a03');
  for (const px of [10, 14, 18, 22, 26, 30]) cv.set(px, 16, 'o', '#0f172a');
  cv.line(33, 14, 39, 10, '/', '#d97706');
  // Seafoam crest under hull
  cv.text(6, 21, '~^~^~^~^~^~^~^~^~^~^~^~^~^~', '#38bdf8');
  return { rle: cv.toRle(), cellW: 1.5, cellH: 1.8 };
}

function drawShuriken(metal = '#cbd5e1', gleam = '#f8fafc', rim = '#334155') {
  const cv = new AsciiCanvas(26, 22);
  const cx = 12.5, cy = 10.5;
  for (let y = 0; y < 22; y++) {
    for (let x = 0; x < 26; x++) {
      const dx = (x - cx) * 0.92;
      const dy = (y - cy) * 1.1;
      const r = Math.hypot(dx, dy);
      if (r < 2.2) continue; // Center eyelet hole
      const a = Math.atan2(dy, dx);
      // 4 crisp razor points
      const starR = 3.2 + 8.6 * Math.pow(Math.abs(Math.cos(a * 2)), 2.2);
      if (r <= starR) {
        const isEdge = r >= starR - 1.3;
        cv.set(x, y, isEdge ? '*' : (r < 4.4 ? 'O' : '#'), isEdge ? gleam : (r < 4.4 ? rim : metal));
      }
    }
  }
  return { rle: cv.toRle(), cellW: 1.5, cellH: 1.65 };
}

function drawArrowOrSpear(tipHex = '#f8fafc', shaftHex = '#d97706', fletchHex = '#dc2626', glowHex = '#38bdf8', thick = false) {
  const cv = new AsciiCanvas(40, 18);
  const cy = 9;
  // Energy wake aura
  cv.fillEllipse(24, cy, 15, thick ? 5.5 : 3.5, (d, dx, dy, x, y) => (d > 0.65 && (x + y) % 2 === 0 ? ['~', glowHex] : null));
  // Feathered fletching on tail
  for (let i = 0; i < 6; i++) {
    cv.set(3 + i, cy - 3 + Math.min(2, Math.floor(i / 2)), '\\', fletchHex);
    cv.set(3 + i, cy + 3 - Math.min(2, Math.floor(i / 2)), '/', fletchHex);
    cv.set(3 + i, cy - 2, '=', fletchHex);
    cv.set(3 + i, cy + 2, '=', fletchHex);
  }
  // Sturdy shaft
  cv.fillRect(4, cy - (thick ? 1 : 0), 30, cy + (thick ? 1 : 0), '=', shaftHex);
  cv.line(4, cy, 30, cy, '-', '#fef3c7');
  // Razor barbed arrowhead / lance tip
  for (let k = 0; k < 9; k++) {
    const hw = Math.max(0, Math.round((1 - k / 9) * (thick ? 5 : 4)));
    for (let dy = -hw; dy <= hw; dy++) {
      cv.set(29 + k, cy + dy, k > 6 ? '>' : (Math.abs(dy) === hw ? (dy < 0 ? '\\' : '/') : '#'), k > 5 || Math.abs(dy) === hw ? '#ffffff' : tipHex);
    }
  }
  return { rle: cv.toRle(), cellW: 1.55, cellH: 1.7 };
}

function drawBee(stripeA = '#facc15', stripeB = '#0f172a', wingHex = '#e0f2fe', crimson = false) {
  const cv = new AsciiCanvas(30, 20);
  const sA = crimson ? '#ef4444' : stripeA;
  // Translucent veined wings above thorax
  cv.fillEllipse(15, 5, 6, 4.2, (d, dx, dy) => (d > 0.72 ? [':', '#bae6fd'] : [dy < 0 ? '.' : '-', wingHex]));
  cv.fillEllipse(10, 6, 4.5, 3.2, (d) => (d > 0.72 ? [':', '#7dd3fc'] : ['~', wingHex]));
  // Striped plump abdomen + thorax
  cv.fillEllipse(12, 12, 8.2, 4.5, (d, dx, dy, x) => {
    const isStripe = Math.floor(x / 2) % 2 === 0;
    return [d > 0.8 ? '#' : (isStripe ? '█' : '='), isStripe ? sA : stripeB];
  });
  // Head + bright eye + antennae
  cv.fillEllipse(21, 11, 3.5, 3.2, (d) => ['#', d < 0.5 ? '#1e293b' : stripeB]);
  cv.set(22, 10, 'O', crimson ? '#fef08a' : '#f8fafc');
  cv.line(23, 8, 26, 4, '/', '#94a3b8');
  cv.line(22, 8, 24, 3, '|', '#94a3b8');
  // Razor barbed stinger on tail
  cv.text(0, 12, '<===', '#f8fafc');
  cv.set(0, 12, '<', crimson ? '#fef08a' : '#ffffff');
  return { rle: cv.toRle(), cellW: 1.55, cellH: 1.75 };
}

function drawCrescentSlash(mainHex = '#38bdf8', edgeHex = '#ffffff', coreHex = '#0284c7') {
  const cv = new AsciiCanvas(30, 26);
  const cx = 10, cy = 13;
  for (let y = 0; y < 26; y++) {
    for (let x = 0; x < 30; x++) {
      const rOut = Math.hypot((x - cx) * 0.9, (y - cy) * 0.95);
      const rIn = Math.hypot((x - (cx - 4.5)) * 0.9, (y - cy) * 0.98);
      if (rOut <= 13.5 && rIn >= 9.2 && x >= cx + 1) {
        const edge = rOut >= 12.1;
        cv.set(x, y, edge ? ')' : (rOut >= 10.6 ? '#' : '='), edge ? edgeHex : (rOut >= 10.6 ? mainHex : coreHex));
      }
    }
  }
  return { rle: cv.toRle(), cellW: 1.5, cellH: 1.7 };
}

function drawMeteor(coreHex = '#fef08a', midHex = '#ea580c', crustHex = '#7f1d1d', smokeHex = '#475569') {
  const cv = new AsciiCanvas(32, 24);
  // Diagonal flaming tail upper-left -> lower-right
  for (let i = 0; i < 16; i++) {
    const tx = 4 + i * 1.1;
    const ty = 4 + i * 0.85;
    const rad = Math.max(1.2, 4.5 - i * 0.14);
    cv.fillEllipse(tx, ty, rad, rad * 0.78, (d, dx, dy, x, y) => {
      if (i < 4) return ['~', smokeHex];
      return [(x + y) % 2 === 0 ? '*' : '#', d < 0.45 ? coreHex : midHex];
    });
  }
  // Craggy rocky core
  cv.fillEllipse(21, 16, 8.2, 6.2, (d, dx, dy, x, y) => {
    const crack = (x * 5 + y * 7) % 9 === 0;
    if (d > 0.82) return ['@', '#facc15'];
    if (crack) return ['%', coreHex];
    return [d < 0.42 ? '#' : '▓', d < 0.42 ? '#57534e' : crustHex];
  });
  return { rle: cv.toRle(), cellW: 1.55, cellH: 1.8 };
}

function drawOrb(coreHex = '#f8fafc', midHex = '#38bdf8', rimHex = '#0284c7', glyphRing = '*') {
  const cv = new AsciiCanvas(28, 22);
  cv.fillEllipse(13.5, 10.5, 11.2, 9.2, (d, dx, dy, x, y) => {
    if (d > 0.88) return [(x + y) % 2 === 0 ? glyphRing : '.', rimHex];
    if (d > 0.62) return ['#', midHex];
    if (d > 0.34) return ['%', coreHex];
    return ['@', '#ffffff'];
  });
  // Crisp highlight glint
  cv.text(9, 6, '++', '#ffffff');
  return { rle: cv.toRle(), cellW: 1.5, cellH: 1.7 };
}

function drawBook(coverHex = '#7c2d12', pageHex = '#fef9c3', runeHex = '#38bdf8') {
  const cv = new AsciiCanvas(30, 20);
  // Spine + covers
  cv.strokeRect(2, 2, 27, 17, coverHex, ['╔', '╗', '╚', '╝']);
  cv.fillRect(3, 3, 26, 16, '▒', pageHex);
  // Center gutter fold
  cv.line(14, 2, 14, 17, '║', coverHex);
  cv.line(15, 2, 15, 17, '║', '#92400e');
  // Rune text lines on left & right pages
  for (let y = 5; y <= 14; y += 2) {
    cv.text(5, y, '~~~~~~', y === 9 ? runeHex : '#475569');
    cv.text(17, y, '~~~~~~', y === 7 ? runeHex : '#475569');
  }
  return { rle: cv.toRle(), cellW: 1.5, cellH: 1.75 };
}

function drawLetter() {
  const cv = new AsciiCanvas(30, 18);
  cv.fillRect(2, 2, 27, 15, '.', '#fef3c7');
  cv.strokeRect(2, 2, 27, 15, '#b45309', ['╔', '╗', '╚', '╝']);
  cv.line(2, 2, 14, 9, '\\', '#d97706');
  cv.line(27, 2, 15, 9, '/', '#d97706');
  // Red wax seal in center
  cv.fillEllipse(14.5, 9.5, 3.0, 2.2, (d) => [d < 0.5 ? '♥' : '#', '#dc2626']);
  return { rle: cv.toRle(), cellW: 1.55, cellH: 1.75 };
}

function drawNote(hex = '#a855f7', doubleNote = false) {
  const cv = new AsciiCanvas(26, 22);
  cv.fillEllipse(8, 16, 4.2, 2.8, () => ['█', hex]);
  cv.fillRect(11, 4, 12, 16, '║', '#f8fafc');
  if (doubleNote) {
    cv.fillEllipse(19, 15, 4.0, 2.6, () => ['█', hex]);
    cv.fillRect(22, 3, 23, 15, '║', '#f8fafc');
    cv.fillRect(11, 3, 23, 5, '═', '#facc15');
  } else {
    cv.fillRect(12, 4, 19, 5, '═', '#facc15');
    cv.line(19, 5, 22, 10, '\\', hex);
  }
  return { rle: cv.toRle(), cellW: 1.45, cellH: 1.65 };
}

function drawMallet(headHex = '#b45309', bandHex = '#facc15', handleHex = '#78350f') {
  const cv = new AsciiCanvas(30, 22);
  cv.fillRect(4, 10, 20, 11, '=', handleHex);
  cv.fillRect(17, 3, 27, 18, '▓', headHex);
  cv.strokeRect(17, 3, 27, 18, bandHex, ['╔', '╗', '╚', '╝']);
  cv.line(19, 5, 19, 16, '|', '#fef3c7');
  cv.line(25, 5, 25, 16, '|', bandHex);
  return { rle: cv.toRle(), cellW: 1.5, cellH: 1.75 };
}

function drawCrown() {
  const cv = new AsciiCanvas(30, 18);
  cv.fillRect(3, 11, 26, 15, '█', '#facc15');
  for (const [px, py] of [[4, 4], [10, 6], [15, 2], [20, 6], [25, 4]]) {
    for (let y = py; y <= 11; y++) {
      const hw = Math.floor((y - py) * 0.45);
      for (let x = px - hw; x <= px + hw; x++) cv.set(x, y, '#', '#eab308');
    }
    cv.set(px, py, 'o', '#fef08a');
  }
  cv.set(8, 13, '♦', '#dc2626');
  cv.set(15, 13, '♦', '#38bdf8');
  cv.set(22, 13, '♦', '#dc2626');
  return { rle: cv.toRle(), cellW: 1.55, cellH: 1.75 };
}

function drawGear(hex = '#cbd5e1', coreHex = '#facc15') {
  const cv = new AsciiCanvas(26, 22);
  const cx = 12.5, cy = 10.5;
  for (let y = 0; y < 22; y++) {
    for (let x = 0; x < 26; x++) {
      const dx = (x - cx) * 0.9;
      const dy = (y - cy) * 1.05;
      const r = Math.hypot(dx, dy);
      const a = Math.atan2(dy, dx);
      const tooth = Math.cos(a * 8) > 0.35 ? 10.6 : 8.4;
      if (r <= tooth && r >= 3.0) cv.set(x, y, r > 7.8 ? '#' : '=', r < 5.0 ? coreHex : hex);
    }
  }
  return { rle: cv.toRle(), cellW: 1.5, cellH: 1.65 };
}

function drawBanana(peel = false) {
  const cv = new AsciiCanvas(28, 20);
  if (peel) {
    cv.fillEllipse(14, 14, 10, 4, () => ['=', '#eab308']);
    cv.line(14, 3, 6, 13, '/', '#facc15');
    cv.line(14, 3, 14, 14, '|', '#fef08a');
    cv.line(14, 3, 22, 13, '\\', '#facc15');
    cv.text(13, 2, '##', '#78350f');
  } else {
    for (let i = 0; i <= 18; i++) {
      const t = i / 18;
      const x = 6 + t * 17;
      const y = 14 - Math.sin(t * Math.PI) * 9;
      cv.fillEllipse(x, y, 2.5, 2.0, () => ['#', t > 0.9 || t < 0.08 ? '#78350f' : (y < 9 ? '#fef08a' : '#facc15')]);
    }
  }
  return { rle: cv.toRle(), cellW: 1.5, cellH: 1.7 };
}

function drawWave(mainHex = '#38bdf8', foamHex = '#f8fafc', deepHex = '#0369a1') {
  const cv = new AsciiCanvas(34, 20);
  for (let x = 2; x < 32; x++) {
    const h = Math.round(6 + Math.sin(x * 0.25) * 3.5);
    for (let y = 18 - h; y < 19; y++) {
      cv.set(x, y, y === 18 - h ? '^' : (y < 18 - h + 3 ? '~' : '#'), y === 18 - h ? foamHex : (y < 18 - h + 3 ? mainHex : deepHex));
    }
  }
  cv.text(18, 5, '~~~@>', foamHex);
  return { rle: cv.toRle(), cellW: 1.55, cellH: 1.7 };
}

function drawCleaver(bladeHex = '#cbd5e1', bloodHex = '#dc2626') {
  const cv = new AsciiCanvas(30, 20);
  cv.fillRect(2, 10, 9, 12, '=', '#78350f');
  cv.fillRect(10, 3, 27, 14, '▓', bladeHex);
  cv.line(10, 14, 27, 14, '=', '#ffffff');
  cv.fillEllipse(24, 5, 2.0, 1.5, () => [' ', '#000']);
  cv.text(20, 11, '~~~', bloodHex);
  cv.line(10, 15, 27, 15, '#', bloodHex);
  return { rle: cv.toRle(), cellW: 1.55, cellH: 1.75 };
}

function drawRocket(bodyHex = '#94a3b8', noseHex = '#ef4444') {
  const cv = new AsciiCanvas(34, 18);
  cv.fillEllipse(6, 9, 5, 3.5, (d) => [d < 0.5 ? '@' : '*', d < 0.5 ? '#fef08a' : '#f97316']);
  cv.fillRect(10, 5, 24, 13, '▓', bodyHex);
  cv.text(10, 3, '///', noseHex);
  cv.text(10, 15, '\\\\\\', noseHex);
  for (let k = 0; k < 8; k++) {
    const hw = Math.max(0, Math.round((1 - k / 8) * 4));
    for (let dy = -hw; dy <= hw; dy++) cv.set(24 + k, 9 + dy, '>', noseHex);
  }
  return { rle: cv.toRle(), cellW: 1.55, cellH: 1.75 };
}

function drawKeyblade(goldHex = '#facc15', steelHex = '#cbd5e1') {
  const cv = new AsciiCanvas(36, 18);
  cv.strokeRect(2, 5, 9, 13, goldHex, ['╔', '╗', '╚', '╝']);
  cv.fillRect(10, 8, 32, 10, '=', steelHex);
  cv.fillRect(25, 11, 27, 15, '#', goldHex);
  cv.fillRect(29, 11, 31, 16, '#', goldHex);
  cv.set(33, 9, '>', '#ffffff');
  return { rle: cv.toRle(), cellW: 1.5, cellH: 1.7 };
}

function drawSharkFin() {
  const cv = new AsciiCanvas(28, 20);
  for (let y = 2; y <= 14; y++) {
    const xL = Math.round(16 - (y - 2) * 0.9);
    const xR = Math.round(18 - Math.pow((y - 2) / 12, 1.5) * 2);
    for (let x = xL; x <= xR; x++) cv.set(x, y, x === xL ? '/' : '#', x === xL ? '#e0f2fe' : '#334155');
  }
  cv.text(2, 15, '~~^~~~^~~~^~~~^~~~^~~', '#38bdf8');
  cv.text(3, 16, '::::::::::::::::::::', '#0284c7');
  return { rle: cv.toRle(), cellW: 1.5, cellH: 1.75 };
}

function drawBell() {
  const cv = new AsciiCanvas(28, 22);
  cv.text(12, 2, '(_) ', '#facc15');
  for (let y = 4; y <= 16; y++) {
    const hw = Math.round(3 + Math.pow((y - 4) / 12, 1.35) * 8);
    for (let x = 14 - hw; x <= 14 + hw; x++) {
      cv.set(x, y, y === 16 ? '=' : '#', Math.abs(x - 14) === hw ? '#fef08a' : '#ca8a04');
    }
  }
  cv.fillEllipse(14, 18, 2.5, 1.8, () => ['O', '#94a3b8']);
  return { rle: cv.toRle(), cellW: 1.5, cellH: 1.75 };
}

function drawStar(coreHex = '#fef08a', rayHex = '#60a5fa') {
  const cv = new AsciiCanvas(26, 22);
  const cx = 12.5, cy = 10.5;
  for (let y = 0; y < 22; y++) {
    for (let x = 0; x < 26; x++) {
      const dx = (x - cx) * 0.9;
      const dy = (y - cy) * 1.1;
      const r = Math.hypot(dx, dy);
      const a = Math.atan2(dy, dx);
      const starR = 2.8 + 8.8 * Math.pow(Math.abs(Math.cos(a * 2.5)), 2.0);
      if (r <= starR) cv.set(x, y, r < 3.5 ? '@' : '*', r < 3.5 ? '#ffffff' : (r < 6.5 ? coreHex : rayHex));
    }
  }
  return { rle: cv.toRle(), cellW: 1.5, cellH: 1.7 };
}

function drawSimpleWake(hex = '#7dd3fc') {
  const cv = new AsciiCanvas(20, 16);
  cv.text(2, 5, '~~~:::..', hex);
  cv.text(0, 7, '===~~~:::.', '#f8fafc');
  cv.text(2, 9, '~~~:::..', hex);
  return cv.toRle();
}

function buildArchetypeForSpec(bossId, attackId, spec) {
  const ek = String(spec.effectKind || '').toLowerCase();
  const nm = String(spec.name || '').toLowerCase();
  const sk = String(spec.spriteKey || '').toLowerCase();

  // --- ISOKA: 7 UNMISTAKABLE PLAYING CARDS ---
  if (bossId === 'isoka') {
    const cardMap = {
      A01: { suit: 'SPADE', rank: 'A', razorEdge: true, auraHex: '#38bdf8' },
      A02: { suit: 'HEART', rank: 'Q', auraHex: '#f43f5e' },
      A03: { suit: 'DIAMOND', rank: '9', auraHex: '#facc15' },
      A04: { suit: 'CLUB', rank: 'K', razorEdge: true, auraHex: '#dc2626' },
      A05: { suit: 'HEART', rank: 'J', bungee: true },
      A06: { suit: 'DIAMOND', rank: '7', bungee: true },
      A07: { suit: 'SPADE', rank: 'A', blackflame: true },
    };
    return { archetype: 'card', ...drawCard(cardMap[attackId] || cardMap.A01), wakeHex: attackId === 'A07' ? '#ef4444' : (attackId === 'A05' || attackId === 'A06' ? '#f472b6' : '#f8fafc') };
  }

  // --- BRINEBEARD ---
  if (bossId === 'brinebeard') {
    if (attackId === 'A05') return { archetype: 'galleon', ...drawGalleon(), wakeHex: '#38bdf8' };
    if (attackId === 'A06') return { archetype: 'wave', ...drawWave('#38bdf8', '#f8fafc', '#0369a1'), wakeHex: '#38bdf8' };
    if (attackId === 'A07') return { archetype: 'orb', ...drawOrb('#7dd3fc', '#0284c7', '#1e3a8a', '~'), wakeHex: '#0ea5e9' };
    if (attackId === 'A03') return { archetype: 'wave', ...drawWave('#22d3ee', '#e0f2fe', '#0e7490'), wakeHex: '#22d3ee' };
    return { archetype: 'anchor', ...drawAnchor('#cbd5e1', '#475569', '#38bdf8'), wakeHex: '#94a3b8' };
  }

  // --- RONIN ---
  if (bossId === 'ronin') {
    if (attackId === 'A04') return { archetype: 'shuriken', ...drawShuriken('#e2e8f0', '#ffffff', '#334155'), wakeHex: '#cbd5e1' };
    if (attackId === 'A07') return { archetype: 'arrow', ...drawArrowOrSpear('#f8fafc', '#d97706', '#dc2626', '#facc15', false), wakeHex: '#facc15' };
    if (attackId === 'A06') return { archetype: 'caltrop', ...drawShuriken('#94a3b8', '#f8fafc', '#7f1d1d'), wakeHex: '#94a3b8' };
    return { archetype: 'slash', ...drawCrescentSlash('#e0f2fe', '#ffffff', '#38bdf8'), wakeHex: '#7dd3fc' };
  }

  // --- QUEEN VESPA ---
  if (bossId === 'vespa') {
    if (attackId === 'A07') return { archetype: 'stinger', ...drawArrowOrSpear('#ef4444', '#facc15', '#dc2626', '#fca5a5', true), wakeHex: '#ef4444' };
    if (attackId === 'A02' || attackId === 'A03' || attackId === 'A06') return { archetype: 'stinger', ...drawArrowOrSpear('#facc15', '#0f172a', '#fde047', '#f59e0b', false), wakeHex: '#facc15' };
    return { archetype: 'bee', ...drawBee('#facc15', '#0f172a', '#e0f2fe', attackId === 'A04'), wakeHex: '#facc15' };
  }

  // --- FROST ---
  if (bossId === 'frost') {
    if (ek.includes('orb') || ek.includes('crystal') || ek.includes('ring')) return { archetype: 'orb', ...drawOrb('#e0f2fe', '#38bdf8', '#0284c7', '*'), wakeHex: '#7dd3fc' };
    return { archetype: 'icicle_lance', ...drawArrowOrSpear('#f0f9ff', '#38bdf8', '#0284c7', '#bae6fd', true), wakeHex: '#7dd3fc' };
  }

  // --- LINA REVERSE ---
  if (bossId === 'lina_reverse') {
    if (ek.includes('meteor')) return { archetype: 'meteor', ...drawMeteor('#fef08a', '#f97316', '#991b1b', '#475569'), wakeHex: '#f97316' };
    if (ek.includes('sunlance')) return { archetype: 'spear', ...drawArrowOrSpear('#fef08a', '#f97316', '#dc2626', '#fbbf24', true), wakeHex: '#facc15' };
    if (ek.includes('greatwave')) return { archetype: 'wave', ...drawWave('#f97316', '#fef08a', '#991b1b'), wakeHex: '#fb923c' };
    return { archetype: 'orb', ...drawOrb('#fef08a', '#f97316', '#991b1b', '*'), wakeHex: '#fb923c' };
  }

  // --- MOONHOWL ---
  if (bossId === 'moonhowl') {
    if (ek.includes('chakram')) return { archetype: 'shuriken', ...drawShuriken('#a5b4fc', '#e0e7ff', '#312e81'), wakeHex: '#818cf8' };
    if (ek.includes('sonic') || ek.includes('beam')) return { archetype: 'spear', ...drawArrowOrSpear('#e0e7ff', '#6366f1', '#a855f7', '#818cf8', true), wakeHex: '#818cf8' };
    if (ek.includes('starfall')) return { archetype: 'star', ...drawStar('#f8fafc', '#818cf8'), wakeHex: '#a5b4fc' };
    return { archetype: 'slash', ...drawCrescentSlash(attackId === 'A07' ? '#dc2626' : '#818cf8', '#f8fafc', '#312e81'), wakeHex: attackId === 'A07' ? '#ef4444' : '#818cf8' };
  }

  // --- CONDUCTOR ---
  if (bossId === 'conductor') {
    if (attackId === 'A07') return { archetype: 'baton', ...drawArrowOrSpear('#fef08a', '#facc15', '#a855f7', '#fde047', false), wakeHex: '#facc15' };
    return { archetype: 'note', ...drawNote(attackId === 'A05' ? '#f59e0b' : '#a855f7', attackId === 'A03' || attackId === 'A04'), wakeHex: '#c084fc' };
  }

  // --- WOBBLE ---
  if (bossId === 'wobble') {
    if (nm.includes('tomato')) return { archetype: 'tomato', ...drawOrb('#e879f9', '#9333ea', '#581c87', '+'), wakeHex: '#a855f7' };
    return { archetype: 'mallet', ...drawMallet('#b45309', '#facc15', '#78350f'), wakeHex: '#fbbf24' };
  }

  // --- HONEYBEAR ---
  if (bossId === 'honeybear') {
    if (attackId === 'A07') return { archetype: 'letter', ...drawLetter(), wakeHex: '#fef08a' };
    if (nm.includes('bee')) return { archetype: 'bee', ...drawBee('#facc15', '#0f172a', '#e0f2fe', false), wakeHex: '#facc15' };
    return { archetype: 'mallet', ...drawMallet('#f59e0b', '#fef08a', '#92400e'), wakeHex: '#fbbf24' };
  }

  // --- LIBRARIAN ---
  if (bossId === 'librarian') {
    if (attackId === 'A07') return { archetype: 'card', ...drawCard({ suit: 'SPADE', rank: 'A', rimHex: '#facc15', suitHex: '#dc2626', auraHex: '#fbbf24' }), wakeHex: '#facc15' };
    return { archetype: 'book', ...drawBook(attackId === 'A03' ? '#0284c7' : '#7c2d12', '#fef9c3', attackId === 'A03' ? '#38bdf8' : '#d97706'), wakeHex: '#fef3c7' };
  }

  // --- PORKKING ---
  if (bossId === 'porkking') {
    if (nm.includes('cleaver') || nm.includes('haunch') || nm.includes('guillotine')) return { archetype: 'cleaver', ...drawCleaver('#e2e8f0', '#dc2626'), wakeHex: '#ef4444' };
    if (nm.includes('hook')) return { archetype: 'anchor', ...drawAnchor('#cbd5e1', '#7f1d1d', '#ef4444'), wakeHex: '#ef4444' };
    return { archetype: 'orb', ...drawOrb('#fca5a5', '#ea580c', '#7c2d12', '*'), wakeHex: '#f97316' };
  }

  // --- DREADNOT ---
  if (bossId === 'dreadnot') {
    if (nm.includes('rocket') || nm.includes('missile')) return { archetype: 'rocket', ...drawRocket('#94a3b8', '#ef4444'), wakeHex: '#f97316' };
    if (nm.includes('beam') || nm.includes('laser')) return { archetype: 'spear', ...drawArrowOrSpear('#fee2e2', '#ef4444', '#facc15', '#f87171', true), wakeHex: '#ef4444' };
    return { archetype: 'orb', ...drawOrb('#a5f3fc', '#06b6d4', '#164e63', '+'), wakeHex: '#22d3ee' };
  }

  // --- SORA ---
  if (bossId === 'sora') {
    if (nm.includes('key')) return { archetype: 'keyblade', ...drawKeyblade('#facc15', '#cbd5e1'), wakeHex: '#facc15' };
    if (nm.includes('meteor')) return { archetype: 'meteor', ...drawMeteor('#fef08a', '#dc2626', '#450a0a', '#334155'), wakeHex: '#ef4444' };
    if (nm.includes('heart')) return { archetype: 'card', ...drawCard({ suit: 'HEART', rank: 'A', blackflame: true }), wakeHex: '#9333ea' };
    return { archetype: 'orb', ...drawOrb('#e0f2fe', '#38bdf8', '#1d4ed8', '*'), wakeHex: '#60a5fa' };
  }

  // --- BANANQUEEN ---
  if (bossId === 'bananqueen') {
    if (attackId === 'A07') return { archetype: 'crown', ...drawCrown(), wakeHex: '#facc15' };
    return { archetype: 'banana', ...drawBanana(nm.includes('peel')), wakeHex: '#facc15' };
  }

  // --- LEVIATHAN ---
  if (bossId === 'leviathan') {
    if (nm.includes('shark') || nm.includes('jaws')) return { archetype: 'shark_fin', ...drawSharkFin(), wakeHex: '#38bdf8' };
    if (nm.includes('anchor')) return { archetype: 'anchor', ...drawAnchor('#94a3b8', '#1e3a8a', '#38bdf8'), wakeHex: '#38bdf8' };
    return { archetype: 'wave', ...drawWave('#0ea5e9', '#e0f2fe', '#0c4a6e'), wakeHex: '#38bdf8' };
  }

  // --- TIMEORACLE ---
  if (bossId === 'timeoracle') {
    if (nm.includes('gear') || nm.includes('shield')) return { archetype: 'gear', ...drawGear('#cbd5e1', '#facc15'), wakeHex: '#facc15' };
    return { archetype: 'spear', ...drawArrowOrSpear('#fef08a', '#eab308', '#a855f7', '#fbbf24', false), wakeHex: '#facc15' };
  }

  // --- STARWEAVER ---
  if (bossId === 'starweaver') {
    return { archetype: 'star', ...drawStar('#fef08a', '#60a5fa'), wakeHex: '#93c5fd' };
  }

  // --- HOLLOWWARDEN ---
  if (bossId === 'hollowwarden') {
    if (attackId === 'A07' || nm.includes('bell')) return { archetype: 'bell', ...drawBell(), wakeHex: '#facc15' };
    if (nm.includes('cleave') || nm.includes('sweep')) return { archetype: 'cleaver', ...drawCleaver('#94a3b8', '#a855f7'), wakeHex: '#a855f7' };
    return { archetype: 'orb', ...drawOrb('#e9d5ff', '#9333ea', '#3b0764', '~'), wakeHex: '#a855f7' };
  }

  // --- FORGE INSECT TRIO ---
  if (bossId === 'forge_crimson_hornet') {
    if (nm.includes('cleave')) return { archetype: 'slash', ...drawCrescentSlash('#ef4444', '#fef08a', '#7f1d1d'), wakeHex: '#ef4444' };
    if (nm.includes('dart') || nm.includes('needle') || nm.includes('lance')) return { archetype: 'stinger', ...drawArrowOrSpear('#fef08a', '#ef4444', '#dc2626', '#fca5a5', true), wakeHex: '#ef4444' };
    return { archetype: 'bee', ...drawBee('#ef4444', '#0f172a', '#fecaca', true), wakeHex: '#ef4444' };
  }
  if (bossId === 'forge_broodmother_widow') {
    if (nm.includes('scythe')) return { archetype: 'slash', ...drawCrescentSlash('#22c55e', '#d9f99d', '#14532d'), wakeHex: '#22c55e' };
    return { archetype: 'orb', ...drawOrb('#d9f99d', '#22c55e', '#14532d', '*'), wakeHex: '#4ade80' };
  }
  if (bossId === 'forge_scarab_juggernaut') {
    if (nm.includes('solar') || nm.includes('beam')) return { archetype: 'spear', ...drawArrowOrSpear('#fef08a', '#eab308', '#ca8a04', '#fde047', true), wakeHex: '#facc15' };
    return { archetype: 'meteor', ...drawMeteor('#fde047', '#ca8a04', '#422006', '#334155'), wakeHex: '#eab308' };
  }

  // --- Remaining semantic fallback by object keywords (ZERO generic 3-row bars!) ---
  if (nm.includes('boulder') || nm.includes('stone') || nm.includes('slab') || sk.includes('boulder')) return { archetype: 'boulder', ...drawMeteor('#e2e8f0', '#94a3b8', '#334155', '#1e293b'), wakeHex: '#94a3b8' };
  if (nm.includes('arrow') || nm.includes('lance') || nm.includes('spear') || nm.includes('bolt') || nm.includes('slug') || nm.includes('revolver') || nm.includes('beam')) return { archetype: 'spear', ...drawArrowOrSpear('#e0f2fe', '#38bdf8', '#facc15', '#7dd3fc', true), wakeHex: '#7dd3fc' };
  if (nm.includes('slash') || nm.includes('swipe') || nm.includes('cleave') || nm.includes('whip') || nm.includes('rend')) return { archetype: 'slash', ...drawCrescentSlash('#facc15', '#ffffff', '#b45309'), wakeHex: '#facc15' };
  if (nm.includes('crown') || nm.includes('nut') || nm.includes('candy') || nm.includes('cane') || nm.includes('wand')) return { archetype: 'star', ...drawStar('#fbcfe8', '#f472b6'), wakeHex: '#f472b6' };
  if (nm.includes('seed') || nm.includes('thorn') || nm.includes('vine') || nm.includes('briar')) return { archetype: 'spear', ...drawArrowOrSpear('#bbf7d0', '#16a34a', '#14532d', '#4ade80', false), wakeHex: '#22c55e' };
  return { archetype: 'orb', ...drawOrb(bossId === 'pop' ? '#c084fc' : '#fef08a', bossId === 'pop' ? '#7e22ce' : '#f59e0b', '#1e293b', '*'), wakeHex: bossId === 'pop' ? '#c084fc' : '#facc15' };
}

const byBossAttack = {};
const bySpriteKey = {};
let total = 0;

for (const [bossId, attacks] of Object.entries(CANONICAL_BOSS_ATTACK_SPECS)) {
  byBossAttack[bossId] = {};
  for (const [attackId, spec] of Object.entries(attacks)) {
    const built = buildArchetypeForSpec(bossId, attackId, spec);
    const entry = {
      bossId,
      attackId,
      displayLabel: spec.name || attackId,
      archetype: built.archetype,
      spriteKey: spec.spriteKey || `${bossId.toUpperCase()}_${attackId}`,
      cellW: built.cellW,
      cellH: built.cellH,
      ...built.rle,
      trail: drawSimpleWake(built.wakeHex),
    };
    byBossAttack[bossId][attackId] = entry;
    if (spec.spriteKey && !bySpriteKey[spec.spriteKey]) {
      bySpriteKey[spec.spriteKey] = entry;
    }
    total++;
  }
}

const pack = {
  schema: 'kizuna_hd_ascii_projectiles_v1',
  packId: 'boss_projectiles_hd_ascii',
  generatedAt: new Date().toISOString(),
  totalEntries: total,
  palette,
  byBossAttack,
  bySpriteKey,
};

fs.writeFileSync(OUT_PATH, JSON.stringify(pack));
const bytes = fs.statSync(OUT_PATH).size;
console.log(`Baked ${OUT_PATH}: ${total} attacks, palette=${palette.length}, size=${(bytes / 1024).toFixed(1)} KB`);
