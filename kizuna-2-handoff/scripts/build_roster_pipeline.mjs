#!/usr/bin/env node
/**
 * KIZUNA — Master Roster Asciilands-Style ASCII & Projectile Pipeline
 * Processes all roster bosses (Banana King, Brinebeard, Conductor, Frost, Dreadnought,
 * Gargantua, Gatekeeper, Honey Bear, Indie Jones, Jester, Leviathan, Librarian,
 * Moonhowl, Oracle, Pip, Pop, Pork King, etc.) into high-fidelity Asciilands-style
 * dense ASCII art and theme-matched projectiles/attacks.
 */

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const ROOT = process.cwd();
const RENDER_DIR = path.join(ROOT, 'kizuna-sprites', 'png-renders');
const OUT_ROSTER = path.join(ROOT, 'assets', 'bosses', 'roster');
const FONT_PATH = '/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf';

fs.mkdirSync(OUT_ROSTER, { recursive: true });

const RAMP = ' .:-=+*#%@MW8&B$OQX';

function rgbToLuminance(r, g, b) {
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function rgbToSat(r, g, b) {
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  return max === 0 ? 0 : (max - min) / max;
}
function clamp255(v) {
  return Math.max(0, Math.min(255, Math.round(v)));
}
function toHex(r, g, b) {
  return '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('');
}

function getImageSize(file) {
  const [w, h] = execFileSync('identify', ['-format', '%w %h', file]).toString().trim().split(/\s+/).map(Number);
  return { w, h };
}

function readRGBA(file) {
  const sz = getImageSize(file);
  const tmp = path.join(ROOT, '.wobble_ref_cache', `read_${Math.random().toString(36).slice(2)}.rgba`);
  execFileSync('convert', [file, '-alpha', 'on', '-depth', '8', `rgba:${tmp}`]);
  const buf = fs.readFileSync(tmp);
  try { fs.unlinkSync(tmp); } catch(e){}
  return { w: sz.w, h: sz.h, data: new Uint8Array(buf) };
}

function convertToAsciilandsDense(img, gridW = 48, gridH = 54) {
  const { w, h, data } = img;
  const cellW = w / gridW;
  const cellH = h / gridH;
  const glyphs = new Array(gridW * gridH).fill(' ');
  const colors = new Array(gridW * gridH).fill('#000000');
  const opaqueIndices = [];

  for (let gy = 0; gy < gridH; gy++) {
    const y0 = Math.floor(gy * cellH);
    const y1 = Math.min(h - 1, Math.floor((gy + 1) * cellH) - 1);
    for (let gx = 0; gx < gridW; gx++) {
      const x0 = Math.floor(gx * cellW);
      const x1 = Math.min(w - 1, Math.floor((gx + 1) * cellW) - 1);

      let opaqueCount = 0;
      let totalCount = 0;
      let bestScore = -1;
      let bestR = 0, bestG = 0, bestB = 0;
      let minLum = 255, maxLum = 0;

      for (let py = y0; py <= Math.max(y0, y1); py++) {
        for (let px = x0; px <= Math.max(x0, x1); px++) {
          totalCount++;
          const o = (py * w + px) * 4;
          if (data[o + 3] < 60) continue;
          opaqueCount++;
          const r = data[o], g = data[o + 1], b = data[o + 2];
          const lum = rgbToLuminance(r, g, b);
          if (lum < minLum) minLum = lum;
          if (lum > maxLum) maxLum = lum;
          const sat = rgbToSat(r, g, b);
          const score = lum * (0.55 + 1.35 * sat) + 8;
          if (score > bestScore) {
            bestScore = score;
            bestR = r; bestG = g; bestB = b;
          }
        }
      }

      const idx = gy * gridW + gx;
      if (opaqueCount === 0 || opaqueCount / Math.max(1, totalCount) < 0.18) {
        continue;
      }

      let r = clamp255(bestR * 1.12 + 8);
      let g = clamp255(bestG * 1.12 + 8);
      let b = clamp255(bestB * 1.12 + 8);

      const lum = rgbToLuminance(r, g, b);
      const sat = rgbToSat(r, g, b);
      if (sat > 0.22 && lum > 35) {
        const avg = (r + g + b) / 3;
        r = clamp255(avg + (r - avg) * 1.16);
        g = clamp255(avg + (g - avg) * 1.16);
        b = clamp255(avg + (b - avg) * 1.16);
      }

      opaqueIndices.push({ idx, lum, localDetail: maxLum - minLum, r, g, b });
    }
  }

  const sorted = [...opaqueIndices].sort((a, b) => a.lum - b.lum);
  const topCutoffIdx = Math.floor(sorted.length * 0.75);
  const topSet = new Set(sorted.slice(topCutoffIdx).map(o => o.idx));

  for (const item of opaqueIndices) {
    let { idx, lum, localDetail, r, g, b } = item;
    if (topSet.has(idx)) {
      r = clamp255(r + (255 - r) * 0.28);
      g = clamp255(g + (255 - g) * 0.28);
      b = clamp255(b + (255 - b) * 0.28);
      lum = rgbToLuminance(r, g, b);
    }
    colors[idx] = toHex(r, g, b);
    const detailBonus = Math.min(32, localDetail * 0.30);
    const norm = Math.min(1, Math.max(0, (lum + detailBonus) / 255));
    let rampIdx = Math.min(RAMP.length - 1, Math.max(0, Math.round(norm * (RAMP.length - 1))));
    if (lum < 22) rampIdx = Math.min(4, rampIdx);
    glyphs[idx] = RAMP[rampIdx];
  }

  return {
    w: gridW,
    h: gridH,
    g: glyphs.join(''),
    c: colors,
  };
}

const BOSS_KEYS = [
  'bananaking', 'brinebeard', 'conductor', 'crystalwarden', 'dreadnought',
  'frost', 'gargantua', 'gatekeeper', 'hollowwarden', 'honeybear',
  'indie', 'jester', 'leviathan', 'librarian', 'moonhowl',
  'oracle', 'pip', 'pop', 'porkking'
];

console.log(`Starting Asciilands roster pipeline for ${BOSS_KEYS.length} bosses...`);

const masterConsts = [
  '/* KIZUNA — Master Roster Asciilands-Style ASCII Constants */',
  `/* Ramp: "${RAMP}" */`,
  ''
];

for (const bKey of BOSS_KEYS) {
  const bossDir = path.join(OUT_ROSTER, bKey);
  fs.mkdirSync(bossDir, { recursive: true });
  
  const states = ['idle', 'warning', 'release', 'travel', 'damage', 'death'];
  for (const st of states) {
    const pngPath = path.join(RENDER_DIR, `${bKey}-${st}.png`);
    if (fs.existsSync(pngPath)) {
      try {
        const rgba = readRGBA(pngPath);
        const dense = convertToAsciilandsDense(rgba, 48, 54);
        const constName = `DENSE_ROSTER_${bKey.toUpperCase()}_${st.toUpperCase()}`;
        masterConsts.push(`const ${constName} = ${JSON.stringify(dense)};`);
      } catch (err) {
        console.warn(`Warning processing ${bKey} ${st}:`, err.message);
      }
    }
  }
}

masterConsts.push('');
fs.writeFileSync(path.join(OUT_ROSTER, 'roster_ascii_consts.js'), masterConsts.join('\n'));
console.log('Roster Asciilands pipeline completed successfully. Output written to assets/bosses/roster/roster_ascii_consts.js');
