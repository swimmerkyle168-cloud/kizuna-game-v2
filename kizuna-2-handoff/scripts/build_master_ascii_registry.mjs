#!/usr/bin/env node
/**
 * scripts/build_master_ascii_registry.mjs
 * Builds /assets/bosses/roster/master_ascii_registry.js:
 * 1. window.ROSTER_ASCII_MAP for all 20 bosses (19 roster + Wobble) across all 6 states:
 *    [idle, warning, release, travel, damage, death]
 * 2. window.ROSTER_PROJECTILE_MAP containing all dense ASCII projectiles from kizuna-sprites/dense-frames/
 * 3. window.drawAsciilandsDense(ctx, dense, cx, cy, targetH, flipX) high-performance renderer with caching.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const DENSE_DIR = path.join(ROOT, 'kizuna-sprites', 'dense-frames');
const WOBBLE_CONSTS = path.join(ROOT, 'assets', 'bosses', 'wobble', '07_runtime_data', 'wobble_consts.js');
const ROSTER_CONSTS = path.join(ROOT, 'assets', 'bosses', 'roster', 'roster_ascii_consts.js');
const OUT_FILE = path.join(ROOT, 'assets', 'bosses', 'roster', 'master_ascii_registry.js');

const BOSS_KEYS = [
  'bananaking', 'brinebeard', 'conductor', 'crystalwarden', 'dreadnought',
  'frost', 'gargantua', 'gatekeeper', 'hollowwarden', 'honeybear',
  'indie', 'jester', 'leviathan', 'librarian', 'moonhowl',
  'oracle', 'pip', 'pop', 'porkking', 'wobble'
];

console.log('Extracting dense roster frames from', ROSTER_CONSTS);
const rConsts = fs.readFileSync(ROSTER_CONSTS, 'utf8');
const rosterAsciiMap = {};
for (const b of BOSS_KEYS) {
  rosterAsciiMap[b] = {};
}

const matches = rConsts.matchAll(/const (DENSE_ROSTER_([A-Z0-9]+)_([A-Z0-9]+)) = (\{[\s\S]*?\});/g);
let rosterCount = 0;
for (const m of matches) {
  const bKey = m[2].toLowerCase();
  const st = m[3].toLowerCase();
  try {
    const obj = JSON.parse(m[4]);
    if (rosterAsciiMap[bKey]) {
      rosterAsciiMap[bKey][st] = obj;
      rosterCount++;
    }
  } catch(e) {}
}
console.log(`Loaded ${rosterCount} roster state frames.`);

// Add Wobble special states from wobble_consts.js
if (fs.existsSync(WOBBLE_CONSTS)) {
  const wSrc = fs.readFileSync(WOBBLE_CONSTS, 'utf8');
  function extractConst(name) {
    const m = wSrc.match(new RegExp(`const ${name} = (\\{[\\s\\S]*?\\});`));
    return m ? JSON.parse(m[1]) : null;
  }
  const wobbleIdle = extractConst('DENSE_WOBBLE_IDENTITY');
  rosterAsciiMap.wobble = {
    idle: wobbleIdle,
    warning: extractConst('DENSE_WOBBLE_A03_01_INTENT') || wobbleIdle,
    release: extractConst('DENSE_WOBBLE_A03_03_RELEASE_THROW') || wobbleIdle,
    travel: extractConst('DENSE_WOBBLE_A03_04_UNARMED_RUN_A') || wobbleIdle,
    damage: extractConst('DENSE_WOBBLE_A06_CONTACT') || wobbleIdle,
    death: extractConst('DENSE_WOBBLE_A07_10_RECOVERY') || wobbleIdle
  };
  console.log('Loaded 6 King Wobble frames.');
}

console.log('Reading dense projectile frames from', DENSE_DIR);
const allFiles = fs.readdirSync(DENSE_DIR);
const projFiles = allFiles.filter(f => f.endsWith('.json') && (
  f.startsWith('DENSE_ATKPROJ_') || 
  f.startsWith('DENSE_BOSSPROJ_') || 
  f.startsWith('DENSE_SIGPROJ_') || 
  f === 'DENSE_TOMATO.json' ||
  f.startsWith('DENSE_ATKWINDUP_')
));

const projectileMap = {};
for (const b of BOSS_KEYS) {
  projectileMap[b] = {};
}

for (const pf of projFiles) {
  const fullPath = path.join(DENSE_DIR, pf);
  try {
    const data = JSON.parse(fs.readFileSync(fullPath, 'utf8'));
    const lower = pf.toLowerCase();
    for (const b of BOSS_KEYS) {
      if (lower.includes(b)) {
        const cleanKey = pf.replace('.json', '').replace('DENSE_', '');
        projectileMap[b][cleanKey] = data;
      }
    }
  } catch (err) {
    console.warn('Error reading', pf, err.message);
  }
}

// Add Wobble special projectiles from wobble_consts.js
if (fs.existsSync(WOBBLE_CONSTS)) {
  const wSrc = fs.readFileSync(WOBBLE_CONSTS, 'utf8');
  const projMatches = wSrc.matchAll(/const (DENSE_WOBBLE_A0[37]_[A-Z0-9_]+) = (\{[\s\S]*?\});/g);
  for (const match of projMatches) {
    try {
      const pKey = match[1].replace('DENSE_WOBBLE_', '');
      projectileMap.wobble[pKey] = JSON.parse(match[2]);
    } catch(e){}
  }
}

console.log('Writing Master ASCII Registry to', OUT_FILE);

const header = `/* KIZUNA — Master ASCII Registry (19 Roster Bosses + King Wobble & Dense Projectiles) */
(function() {
  const root = typeof window !== 'undefined' ? window : globalThis;

  root.ROSTER_ASCII_MAP = ${JSON.stringify(rosterAsciiMap)};
  root.ROSTER_PROJECTILE_MAP = ${JSON.stringify(projectileMap)};

  // Expose global constants for backwards compatibility
  for (const [bKey, states] of Object.entries(root.ROSTER_ASCII_MAP)) {
    for (const [st, obj] of Object.entries(states)) {
      root['DENSE_ROSTER_' + bKey.toUpperCase() + '_' + st.toUpperCase()] = obj;
    }
  }

  // High-performance Asciilands Dense Renderer with hardware caching
  const denseCanvasCache = new Map();

  root.drawAsciilandsDense = function(ctx, dense, cx, cy, targetH, flipX, opts = {}) {
    if (!dense || !dense.w || !dense.h || !dense.g) return false;
    const cacheKey = (dense.id || dense.g.slice(0, 48)) + '_' + dense.w + 'x' + dense.h;
    let off = denseCanvasCache.get(cacheKey);

    if (!off) {
      const cellPx = 7;
      off = document.createElement('canvas');
      off.width = dense.w * cellPx;
      off.height = dense.h * cellPx;
      const octx = off.getContext('2d');
      octx.imageSmoothingEnabled = false;
      octx.font = 'bold ' + (cellPx - 1) + 'px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';
      octx.textAlign = 'center';
      octx.textBaseline = 'middle';

      let colorPtr = 0;
      const isDenseFullColor = dense.c && dense.c.length === dense.g.length;

      for (let gy = 0; gy < dense.h; gy++) {
        for (let gx = 0; gx < dense.w; gx++) {
          const idx = gy * dense.w + gx;
          const ch = dense.g[idx] || ' ';
          if (ch === ' ') continue;

          let hex = '#ffffff';
          if (dense.c) {
            if (isDenseFullColor) {
              hex = dense.c[idx] || '#ffffff';
            } else {
              hex = dense.c[colorPtr++] || '#ffffff';
            }
          }

          const r = parseInt(hex.slice(1, 3), 16) || 200;
          const g = parseInt(hex.slice(3, 5), 16) || 200;
          const b = parseInt(hex.slice(5, 7), 16) || 200;

          // Asciilands dark cell backing for AAA readability
          octx.fillStyle = 'rgb(' + Math.round(r * 0.35) + ',' + Math.round(g * 0.35) + ',' + Math.round(b * 0.35) + ')';
          octx.fillRect(gx * cellPx, gy * cellPx, cellPx, cellPx);

          // Full color glyph
          octx.fillStyle = hex;
          octx.fillText(ch, gx * cellPx + cellPx * 0.5, gy * cellPx + cellPx * 0.54);
        }
      }
      denseCanvasCache.set(cacheKey, off);
    }

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    const scale = targetH / off.height;
    const dw = Math.round(off.width * scale);
    const dh = Math.round(targetH);

    ctx.translate(Math.round(cx), Math.round(cy));
    if (flipX) ctx.scale(-1, 1);
    ctx.drawImage(off, -Math.round(dw / 2), -Math.round(dh / 2), dw, dh);
    ctx.restore();
    return true;
  };
})();
`;

fs.writeFileSync(OUT_FILE, header);
console.log('Successfully generated master_ascii_registry.js, size:', (fs.statSync(OUT_FILE).size / 1024 / 1024).toFixed(2), 'MB');
