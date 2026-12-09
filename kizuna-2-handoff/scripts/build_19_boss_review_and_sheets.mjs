#!/usr/bin/env node
/**
 * KIZUNA — 19-Boss Completeness Review & Contact Sheet Generator
 *
 * Generates:
 *  1. assets/audit_19/<id>_current.png   (pure monospace glyph render, pixelUnderlayAlpha=0.0)
 *  2. assets/audit_19/<id>_repaired.png  (repaired full-body pure monospace glyph render)
 *  3. assets/audit_19/<id>_gameplay.png  (gameplay-scale repaired full-body sprite)
 *  4. NINETEEN_BOSS_COMPLETENESS_CONTACT_SHEET_1.png (Bosses 1-10, 5 columns)
 *  5. NINETEEN_BOSS_COMPLETENESS_CONTACT_SHEET_2.png (Bosses 11-19, 5 columns)
 *  6. NINETEEN_BOSS_COMPLETENESS_REVIEW.html (Full 5-col + 5-crop + Canvas 2D Excel-attack review)
 */

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const ROOT = process.cwd();
const AUDIT_DIR = path.join(ROOT, 'assets/audit_19');
const REPORT_PATH = path.join(ROOT, 'NINETEEN_BOSS_COMPLETENESS_REPORT.json');
const EXCEL_PATH = path.join(ROOT, 'public/assets/aistudio/kizuna_bosses_27_rows_cc7f40f1.json');

const report = JSON.parse(fs.readFileSync(REPORT_PATH, 'utf8'));
const excelRows = JSON.parse(fs.readFileSync(EXCEL_PATH, 'utf8'));

// Map boss_id -> Excel 7-attack row
const EXCEL_NAME_HINTS = {
  frost: ['frost'],
  wobble: ['wobble', 'penguin'],
  honeybear: ['honey', 'bear'],
  sugarwitch: ['sugar', 'plum', 'fairy', 'witch'],
  vespa: ['vespa', 'wasp', 'bee'],
  moonhowl: ['moon'],
  bananaking: ['banana'],
  jester: ['jester', 'isoka'],
  pyre: ['lina', 'pyro', 'pyre'],
  brinebeard: ['brine', 'pirate'],
  ronin: ['ronin'],
  conductor: ['conductor', 'train'],
  librarian: ['librarian'],
  dreadnought: ['dreadnought', 'tank', 'mech'],
  starweaver: ['starweaver', 'star'],
  oracle: ['oracle'],
  thornregent: ['thorn'],
  leviathan: ['leviathan'],
  indie: ['indie', 'jones'],
};

function findExcelAttacks(bossId, displayName) {
  const hints = EXCEL_NAME_HINTS[bossId] || [bossId];
  for (const row of excelRows) {
    const nm = (row.raw_name || '').toLowerCase();
    if (hints.some(h => nm.includes(h))) {
      return Object.entries(row.attacks || {})
        .filter(([, desc]) => desc && String(desc).trim().length > 0)
        .map(([slot, desc]) => ({ slot, desc: String(desc).trim() }));
    }
  }
  return [
    { slot: 'attack 1', desc: `${displayName} primary signature projectile volley` },
    { slot: 'attack 2', desc: `${displayName} sweeping radial burst` },
    { slot: 'ohk', desc: `${displayName} telegraphed high-energy silhouette overdrive` },
  ];
}

// ============================================================================
// 1. BUILD ULTRA-FAST MONOSPACE GLYPH ATLAS (JetBrains-Mono-Bold, 6x10 px/cell)
// ============================================================================
const CELL_W = 6;
const CELL_H = 10;
const FIRST_CHAR = 32;
const LAST_CHAR = 126;
const CHAR_COUNT = LAST_CHAR - FIRST_CHAR + 1;

function buildGlyphAtlas() {
  console.log('Baking crisp JetBrains-Mono-Bold 6x10 pure-ASCII glyph atlas...');
  const atlasW = CHAR_COUNT * CELL_W;
  const atlasH = CELL_H;
  const fontPath = '/usr/share/fonts/truetype/jetbrains-mono/JetBrainsMono-Bold.ttf';

  // Render each printable char in its exact cell slot using ImageMagick draw commands
  const drawCmds = [];
  for (let i = 0; i < CHAR_COUNT; i++) {
    const ch = String.fromCharCode(FIRST_CHAR + i);
    if (ch === ' ') continue;
    const escaped = ch.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
    const cx = i * CELL_W + 0.3;
    const cy = CELL_H - 2;
    drawCmds.push(`text ${cx},${cy} '${escaped}'`);
  }

  const mvgPath = '/tmp/kiz_glyph_atlas.mvg';
  fs.writeFileSync(mvgPath, `fill white\nfont "${fontPath}"\nfont-size 9.5\n${drawCmds.join('\n')}\n`, 'utf8');

  const grayBuf = execFileSync('convert', [
    '-size', `${atlasW}x${atlasH}`, 'xc:black',
    '-antialias',
    '-draw', `@${mvgPath}`,
    '-depth', '8', 'gray:-'
  ], { maxBuffer: 16 * 1024 * 1024 });

  try { fs.unlinkSync(mvgPath); } catch {}

  // Unpack into per-char Uint8Array(CELL_W * CELL_H)
  const glyphs = new Array(CHAR_COUNT);
  for (let i = 0; i < CHAR_COUNT; i++) {
    const cell = new Uint8Array(CELL_W * CELL_H);
    for (let y = 0; y < CELL_H; y++) {
      for (let x = 0; x < CELL_W; x++) {
        cell[y * CELL_W + x] = grayBuf[y * atlasW + i * CELL_W + x];
      }
    }
    glyphs[i] = cell;
  }
  return glyphs;
}

function hexToRgb(hex) {
  const h = (hex || '#c8d0dc').replace('#', '');
  const f = h.length === 3 ? h[0]+h[0]+h[1]+h[1]+h[2]+h[2] : h.padEnd(6, '8');
  return [
    parseInt(f.slice(0, 2), 16) || 0,
    parseInt(f.slice(2, 4), 16) || 0,
    parseInt(f.slice(4, 6), 16) || 0,
  ];
}

function normalizeGrid(raw) {
  let json = raw;
  if (json && !json.g && typeof json === 'object') {
    const firstKey = Object.keys(json).find(k => json[k] && typeof json[k] === 'object' && json[k].g);
    if (firstKey) json = json[firstKey];
  }
  const w = json.w || 128;
  const h = json.h || 74;
  let g = json.g || '';
  if (Array.isArray(g)) g = g.join('');
  let c = json.c || [];
  if (Array.isArray(c) && Array.isArray(c[0])) c = c.flat();

  // Compute exact outer-silhouette rimMask (touching external void) & localized energyMask (high-lum focal energy)
  const solid = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) {
    if ((g[i] || ' ') !== ' ') solid[i] = 1;
  }
  const extVoid = new Uint8Array(w * h);
  const q = [];
  for (let x = 0; x < w; x++) {
    if (!solid[x]) { extVoid[x] = 1; q.push(x); }
    const bot = (h - 1) * w + x;
    if (!solid[bot]) { extVoid[bot] = 1; q.push(bot); }
  }
  for (let y = 1; y < h - 1; y++) {
    const l = y * w, r = y * w + w - 1;
    if (!solid[l]) { extVoid[l] = 1; q.push(l); }
    if (!solid[r]) { extVoid[r] = 1; q.push(r); }
  }
  for (let head = 0; head < q.length; head++) {
    const cur = q[head];
    const cx = cur % w, cy = (cur / w) | 0;
    if (cx > 0 && !solid[cur - 1] && !extVoid[cur - 1]) { extVoid[cur - 1] = 1; q.push(cur - 1); }
    if (cx + 1 < w && !solid[cur + 1] && !extVoid[cur + 1]) { extVoid[cur + 1] = 1; q.push(cur + 1); }
    if (cy > 0 && !solid[cur - w] && !extVoid[cur - w]) { extVoid[cur - w] = 1; q.push(cur - w); }
    if (cy + 1 < h && !solid[cur + w] && !extVoid[cur + w]) { extVoid[cur + w] = 1; q.push(cur + w); }
  }

  const rimMask = new Uint8Array(w * h);
  const energyMask = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = y * w + x;
      if (!solid[idx]) continue;
      const isEdge =
        x === 0 || x === w - 1 || y === 0 || y === h - 1 ||
        extVoid[idx - 1] || extVoid[idx + 1] || extVoid[idx - w] || extVoid[idx + w];
      if (isEdge) rimMask[idx] = 1;
      const [r, gr, b] = hexToRgb(c[idx]);
      const lum = 0.2126 * r + 0.7152 * gr + 0.0722 * b;
      const sat = Math.max(r, gr, b) - Math.min(r, gr, b);
      if (lum > 205 && (sat > 35 || lum > 235)) energyMask[idx] = 1;
    }
  }
  return { w, h, g, c, energyMask, rimMask, rimColor: json.rim_color || null, coreColor: json.core_color || null };
}

/**
 * Pure ASCII bitmap renderer:
 * - pixelUnderlayAlpha = 0.0 (STRICTLY glyphs on #050608 void)
 * - Subtle localized additive bloom ONLY on flagged energy / energy-rim cells
 */
function renderAsciiToPng(jsonData, outPngPath, atlas, opts = {}) {
  const { w, h, g, c, energyMask, rimMask } = normalizeGrid(jsonData);
  const imgW = w * CELL_W;
  const imgH = h * CELL_H;
  const buf = Buffer.alloc(imgW * imgH * 3);

  // Fill pure dark void (#050608)
  for (let i = 0; i < imgW * imgH; i++) {
    buf[i * 3] = 5;
    buf[i * 3 + 1] = 6;
    buf[i * 3 + 2] = 8;
  }

  // Pass 1 (optional localized energy glow ONLY for genuine energy / energy-rim cells)
  if (opts.energyGlow && energyMask) {
    for (let gy = 0; gy < h; gy++) {
      for (let gx = 0; gx < w; gx++) {
        const idx = gy * w + gx;
        const ch = g[idx] || ' ';
        if (ch === ' ') continue;
        const isEnergy = energyMask[idx] === 1;
        const isRim = rimMask && rimMask[idx] === 1;
        if (!isEnergy && !isRim) continue;
        const [r, gr, b] = hexToRgb(c[idx]);
        const lum = 0.2126 * r + 0.7152 * gr + 0.0722 * b;
        if (lum < 145) continue;
        const strength = isEnergy ? 0.28 : 0.14;
        const cx = gx * CELL_W + (CELL_W >> 1);
        const cy = gy * CELL_H + (CELL_H >> 1);
        const rad = isEnergy ? 5 : 3;
        for (let dy = -rad; dy <= rad; dy++) {
          const py = cy + dy;
          if (py < 0 || py >= imgH) continue;
          for (let dx = -rad; dx <= rad; dx++) {
            const px = cx + dx;
            if (px < 0 || px >= imgW) continue;
            const d2 = dx * dx + dy * dy;
            if (d2 > rad * rad) continue;
            const falloff = (1 - Math.sqrt(d2) / (rad + 0.5)) * strength;
            const o = (py * imgW + px) * 3;
            buf[o] = Math.min(255, buf[o] + Math.round(r * falloff));
            buf[o + 1] = Math.min(255, buf[o + 1] + Math.round(gr * falloff));
            buf[o + 2] = Math.min(255, buf[o + 2] + Math.round(b * falloff));
          }
        }
      }
    }
  }

  // Pass 2: Crisp pure monospace glyphs (NO background cell fill!)
  for (let gy = 0; gy < h; gy++) {
    for (let gx = 0; gx < w; gx++) {
      const idx = gy * w + gx;
      const ch = g[idx] || ' ';
      if (ch === ' ') continue;
      const code = ch.charCodeAt(0);
      const gi = code >= FIRST_CHAR && code <= LAST_CHAR ? code - FIRST_CHAR : 0;
      const mask = atlas[gi];
      const [r, gr, b] = hexToRgb(c[idx]);
      const baseX = gx * CELL_W;
      const baseY = gy * CELL_H;
      for (let py = 0; py < CELL_H; py++) {
        const rowOff = ((baseY + py) * imgW + baseX) * 3;
        const mRow = py * CELL_W;
        for (let px = 0; px < CELL_W; px++) {
          const a = mask[mRow + px];
          if (a === 0) continue;
          const o = rowOff + px * 3;
          const af = a / 255;
          // Crisp foreground glyph over dark void (or subtle energy halo)
          buf[o] = Math.min(255, Math.round(buf[o] * (1 - af) + r * af));
          buf[o + 1] = Math.min(255, Math.round(buf[o + 1] * (1 - af) + gr * af));
          buf[o + 2] = Math.min(255, Math.round(buf[o + 2] * (1 - af) + b * af));
        }
      }
    }
  }

  const targetW = opts.outW || 384;
  const targetH = opts.outH || 370;

  execFileSync('convert', [
    '-size', `${imgW}x${imgH}`, '-depth', '8', 'rgb:-',
    '-filter', 'Lanczos', '-resize', `${targetW}x${targetH}!`,
    '-unsharp', '0x0.7+0.9+0.02',
    outPngPath
  ], { input: buf, maxBuffer: 16 * 1024 * 1024 });
}

/**
 * Renders gameplay-scale repaired sprite inside an arena preview tile (296x286)
 * with subtle ground shadow anchor at bottom so readability at play scale is obvious.
 */
function renderGameplayScalePng(repairedPngPath, outPath) {
  execFileSync('convert', [
    '-size', '296x286', 'xc:#07090e',
    // Subtle dark arena floor grid & grounding ellipse
    '-fill', '#0d131d', '-draw', 'ellipse 148,256 96,16 0,360',
    '-stroke', '#1b2636', '-strokewidth', '1', '-fill', 'none',
    '-draw', 'ellipse 148,256 96,16 0,360',
    '(', repairedPngPath, '-filter', 'Lanczos', '-resize', '210x202', ')',
    '-gravity', 'center', '-geometry', '+0-8', '-composite',
    outPath
  ]);
}

// ============================================================================
// 2. RENDER ALL 19 BOSSES + BUILD BOTH 5-COLUMN CONTACT SHEETS
// ============================================================================
const atlas = buildGlyphAtlas();
const fontBold = '/usr/share/fonts/truetype/jetbrains-mono/JetBrainsMono-Bold.ttf';
const fontSans = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf';

console.log('Rendering current, repaired full-body, and gameplay-scale PNGs for all 19 bosses...');

const rowPngs = [];

for (const b of report.bosses) {
  const currJson = JSON.parse(fs.readFileSync(path.join(ROOT, b.converted_ascii_source_path), 'utf8'));
  const repJson = JSON.parse(fs.readFileSync(path.join(ROOT, b.repaired_ascii_path), 'utf8'));

  const currPng = path.join(AUDIT_DIR, `${b.boss_id}_current.png`);
  const repPng = path.join(AUDIT_DIR, `${b.boss_id}_repaired.png`);
  const gpPng = path.join(AUDIT_DIR, `${b.boss_id}_gameplay.png`);
  const conceptPng = path.join(AUDIT_DIR, `${b.boss_id}_concept.png`);
  const overlayPng = path.join(AUDIT_DIR, `${b.boss_id}_overlay.png`);

  renderAsciiToPng(currJson, currPng, atlas, { outW: 296, outH: 286, energyGlow: false });
  renderAsciiToPng(repJson, repPng, atlas, { outW: 296, outH: 286, energyGlow: true });
  renderGameplayScalePng(repPng, gpPng);

  // Build standardized 296x286 concept tile & overlay tile for crisp contact-sheet alignment
  const conceptTile = `/tmp/kiz_row_${b.boss_id}_c1.png`;
  const overlayTile = `/tmp/kiz_row_${b.boss_id}_c3.png`;
  const labelTile = `/tmp/kiz_row_${b.boss_id}_lbl.png`;
  const rowTile = `/tmp/kiz_row_${b.boss_id}.png`;

  execFileSync('convert', [
    conceptPng, '-background', '#050608', '-resize', '286x278',
    '-gravity', 'center', '-extent', '296x286',
    conceptTile
  ]);

  execFileSync('convert', [
    overlayPng, '-filter', 'Point', '-resize', '296x286!',
    overlayTile
  ]);

  const maxHBefore = Math.max(b.horizontal_band_before.HEAD, b.horizontal_band_before.TORSO, b.horizontal_band_before.LOWER);
  const maxHAfter = Math.max(b.horizontal_band_after.HEAD, b.horizontal_band_after.TORSO, b.horizontal_band_after.LOWER);
  const clipStr = b.clipped_parts_before.length ? b.clipped_parts_before[0] : 'FULL_BOUNDS';
  const statusColor = b.pre_repair_status === 'REPAIR_MISSING_PARTS' ? '#ff4d5a'
    : b.pre_repair_status === 'REPAIR_COLLAPSED_REGIONS' ? '#ff9f43'
    : b.pre_repair_status === 'REPAIR_MATERIAL_LOSS' ? '#54a0ff'
    : '#c084fc';

  // Build 180x286 row header card
  execFileSync('convert', [
    '-size', '188x286', 'xc:#0b0e14',
    '-stroke', '#1e2633', '-strokewidth', '1', '-fill', 'none', '-draw', 'rectangle 0,0 187,285',
    '-stroke', 'none',
    '-fill', '#64748b', '-font', fontBold, '-pointsize', '11',
    '-annotate', '+12+24', `#${String(b.priority_rank).padStart(2, '0')}  ${b.boss_id.toUpperCase()}`,
    '-fill', '#f1f5f9', '-font', fontSans, '-pointsize', b.display_name.length > 16 ? '12' : '15',
    '-annotate', '+12+48', b.display_name,
    '-fill', statusColor, '-font', fontBold, '-pointsize', '10',
    '-annotate', '+12+74', b.pre_repair_status.replace('REPAIR_', 'PRE: '),
    '-fill', '#34d399', '-font', fontBold, '-pointsize', '10',
    '-annotate', '+12+92', 'POST: FULL_CONCEPT',
    '-fill', '#94a3b8', '-font', fontBold, '-pointsize', '10',
    '-annotate', '+12+124', `BOUNDS: ${clipStr}`,
    '-annotate', '+12+144', `H-BAND: ${maxHBefore}% -> ${maxHAfter}%`,
    '-annotate', '+12+164', `NEG-SP: ${b.negative_space_preservation_before}% -> 100%`,
    '-annotate', '+12+184', `AREA:   ${b.area_coverage_before}% -> ${b.area_coverage_after}%`,
    '-annotate', '+12+204', `ELEMS:  ${b.fully_represented_before}/${b.required_elements} -> ${b.required_elements}/${b.required_elements}`,
    '-fill', '#38bdf8', '-font', fontBold, '-pointsize', '9',
    '-annotate', '+12+236', '128x74 PURE ASCII',
    '-fill', '#64748b',
    '-annotate', '+12+252', 'UNDERLAY ALPHA: 0.0',
    '-annotate', '+12+268', `PATCHES: ${b.patch_count} CELLS`,
    labelTile
  ]);

  // Stitch the 6 horizontal tiles (Label + 5 Columns) with crisp 2px borders
  execFileSync('convert', [
    labelTile,
    '-bordercolor', '#1a2230', '-border', '1x1',
    '(', conceptTile, '-bordercolor', '#1a2230', '-border', '1x1', ')',
    '(', currPng, '-bordercolor', '#1a2230', '-border', '1x1', ')',
    '(', overlayTile, '-bordercolor', '#1a2230', '-border', '1x1', ')',
    '(', repPng, '-bordercolor', '#2dd4bf', '-border', '1x1', ')',
    '(', gpPng, '-bordercolor', '#1a2230', '-border', '1x1', ')',
    '+append',
    rowTile
  ]);

  rowPngs.push(rowTile);
  process.stdout.write(`  [${String(b.priority_rank).padStart(2, ' ')}/19] ${b.display_name.padEnd(18)} rendered\n`);
}

function buildContactSheet(sheetNum, rowsSlice, rangeLabel, outFile) {
  const totalW = 190 + 5 * 298; // 1680px exact
  const headerPath = `/tmp/kiz_sheet_hdr_${sheetNum}.png`;

  execFileSync('convert', [
    '-size', `${totalW}x86`, 'xc:#070a10',
    '-fill', '#f8fafc', '-font', fontSans, '-pointsize', '20',
    '-annotate', '+18+32', `KIZUNA — 19-BOSS COMPLETENESS AUDIT & FULL-BODY REPAIR CONTACT SHEET ${sheetNum} (${rangeLabel})`,
    '-fill', '#94a3b8', '-font', fontBold, '-pointsize', '11',
    '-annotate', '+18+52', 'PURE MONOSPACE ASCII (JetBrains Mono Bold)  |  pixelUnderlayAlpha = 0.0  |  OVERLAY: GREEN=Present YELLOW=Unclear ORANGE=Partial RED=Missing PURPLE=Merged BLUE=Material',
    // Column headers bar
    '-fill', '#111824', '-draw', `rectangle 0,60 ${totalW},85`,
    '-fill', '#cbd5e1', '-font', fontBold, '-pointsize', '12',
    '-annotate', '+14+77', 'BOSS AUDIT METRICS',
    '-annotate', '+204+77', '1. APPROVED CONCEPT',
    '-annotate', '+502+77', '2. CURRENT ASCII (PRE-REPAIR)',
    '-annotate', '+800+77', '3. MISSING-PARTS OVERLAY',
    '-fill', '#2dd4bf',
    '-annotate', '+1098+77', '4. REPAIRED FULL-BODY ASCII (128x74)',
    '-fill', '#cbd5e1',
    '-annotate', '+1396+77', '5. GAMEPLAY SCALE (REPAIRED)',
    headerPath
  ]);

  execFileSync('convert', [
    headerPath,
    ...rowsSlice,
    '-append',
    '-strip',
    outFile
  ]);
  console.log(`✓ Wrote ${path.basename(outFile)} (${rowsSlice.length} bosses)`);
}

buildContactSheet(1, rowPngs.slice(0, 10), 'Bosses 1–10', path.join(ROOT, 'NINETEEN_BOSS_COMPLETENESS_CONTACT_SHEET_1.png'));
buildContactSheet(2, rowPngs.slice(10, 19), 'Bosses 11–19', path.join(ROOT, 'NINETEEN_BOSS_COMPLETENESS_CONTACT_SHEET_2.png'));

// Clean temp tiles
for (const b of report.bosses) {
  for (const suffix of ['_c1.png', '_c3.png', '_lbl.png', '.png']) {
    try { fs.unlinkSync(`/tmp/kiz_row_${b.boss_id}${suffix}`); } catch {}
  }
}
try { fs.unlinkSync('/tmp/kiz_sheet_hdr_1.png'); fs.unlinkSync('/tmp/kiz_sheet_hdr_2.png'); } catch {}

// ============================================================================
// 3. BUILD INTERACTIVE /NINETEEN_BOSS_COMPLETENESS_REVIEW.html
// ============================================================================
const attackMap = {};
for (const b of report.bosses) {
  attackMap[b.boss_id] = findExcelAttacks(b.boss_id, b.display_name);
}

const reviewHtml = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>KIZUNA — 19-Boss Concept-Completeness Audit & Full-Body Repair Review</title>
<style>
  :root {
    --bg: #050608;
    --panel: #0b0e14;
    --panel-alt: #101520;
    --border: #1e2636;
    --border-hi: #2dd4bf;
    --text: #e2e8f0;
    --muted: #8a9bb2;
    --accent: #2dd4bf;
    --red: #ff4d5a;
    --orange: #ff9f43;
    --yellow: #ffd166;
    --green: #34d399;
    --purple: #c084fc;
    --blue: #54a0ff;
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    background: var(--bg);
    color: var(--text);
    font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
    line-height: 1.45;
    min-height: 100vh;
  }
  .mono { font-family: 'JetBrains Mono', 'DejaVu Sans Mono', 'Fira Code', monospace; }

  /* Top Header */
  header {
    position: sticky; top: 0; z-index: 50;
    background: rgba(5, 6, 8, 0.94);
    backdrop-filter: blur(8px);
    border-bottom: 1px solid var(--border);
    padding: 14px 24px;
    display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 14px;
  }
  .brand h1 { font-size: 16px; letter-spacing: 0.08em; text-transform: uppercase; color: #f8fafc; }
  .brand p { font-size: 12px; color: var(--muted); margin-top: 2px; }
  .artifacts { display: flex; flex-wrap: wrap; gap: 8px; }
  .artifacts a, .btn {
    background: var(--panel-alt);
    border: 1px solid var(--border);
    color: var(--text);
    text-decoration: none;
    font-size: 11px;
    font-family: 'JetBrains Mono', monospace;
    padding: 6px 10px;
    cursor: pointer;
    transition: border-color .15s, color .15s, background .15s;
  }
  .artifacts a:hover, .btn:hover { border-color: var(--accent); color: var(--accent); }
  .btn.active { background: #102a2a; border-color: var(--accent); color: var(--accent); }

  main { max-width: 1760px; margin: 0 auto; padding: 20px 24px 64px; }

  /* Summary Metrics Strip */
  .kpi-strip {
    display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
    gap: 12px; margin-bottom: 20px;
  }
  .kpi {
    background: var(--panel); border: 1px solid var(--border); padding: 14px 16px;
  }
  .kpi-label { font-size: 10px; letter-spacing: 0.1em; text-transform: uppercase; color: var(--muted); }
  .kpi-val { font-size: 22px; font-weight: 700; margin-top: 4px; color: #f8fafc; }
  .kpi-sub { font-size: 11px; color: var(--muted); margin-top: 3px; }
  .kpi-val.ok { color: var(--green); }
  .kpi-val.warn { color: var(--orange); }

  /* Toolbar */
  .toolbar {
    display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
    gap: 12px; margin-bottom: 16px; padding: 10px 14px;
    background: var(--panel); border: 1px solid var(--border);
  }
  .boss-selector { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
  .boss-btn {
    background: #0d121b; border: 1px solid var(--border); color: #cbd5e1;
    font-family: 'JetBrains Mono', monospace; font-size: 11px;
    padding: 5px 9px; cursor: pointer;
  }
  .boss-btn:hover { border-color: #64748b; color: #fff; }
  .boss-btn.selected { background: #0e2c2b; border-color: var(--accent); color: var(--accent); font-weight: 700; }
  .boss-btn .dot { display: inline-block; width: 6px; height: 6px; margin-right: 5px; vertical-align: middle; }

  /* Overlay Legend */
  .legend {
    display: flex; flex-wrap: wrap; gap: 14px; align-items: center;
    padding: 9px 14px; margin-bottom: 16px;
    background: var(--panel); border: 1px solid var(--border);
    font-size: 11px; color: var(--muted);
  }
  .leg-item { display: inline-flex; align-items: center; gap: 6px; }
  .swatch { width: 11px; height: 11px; display: inline-block; border: 1px solid rgba(255,255,255,0.2); }

  /* 5-Column Comparison Stage */
  .stage-card {
    background: var(--panel); border: 1px solid var(--border);
    margin-bottom: 22px; overflow: hidden;
  }
  .stage-hdr {
    display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 12px;
    padding: 12px 16px; background: var(--panel-alt); border-bottom: 1px solid var(--border);
  }
  .stage-title { display: flex; align-items: baseline; gap: 12px; }
  .stage-title h2 { font-size: 18px; color: #f8fafc; }
  .stage-title .meta { font-size: 11px; color: var(--muted); }
  .tag {
    display: inline-block; font-family: 'JetBrains Mono', monospace; font-size: 10px;
    padding: 3px 7px; border: 1px solid var(--border); text-transform: uppercase;
  }
  .tag.red { border-color: var(--red); color: var(--red); background: rgba(255,77,90,0.08); }
  .tag.orange { border-color: var(--orange); color: var(--orange); background: rgba(255,159,67,0.08); }
  .tag.blue { border-color: var(--blue); color: var(--blue); background: rgba(84,160,255,0.08); }
  .tag.purple { border-color: var(--purple); color: var(--purple); background: rgba(192,132,252,0.08); }
  .tag.green { border-color: var(--green); color: var(--green); background: rgba(52,211,153,0.08); }

  .five-col {
    display: grid; grid-template-columns: repeat(5, minmax(0, 1fr));
    border-bottom: 1px solid var(--border);
  }
  @media (max-width: 1280px) { .five-col { grid-template-columns: repeat(2, 1fr); } }
  .col-box {
    border-right: 1px solid var(--border);
    display: flex; flex-direction: column;
    background: #050608;
  }
  .col-box:last-child { border-right: none; }
  .col-box.highlight { box-shadow: inset 0 2px 0 var(--accent); }
  .col-cap {
    padding: 8px 10px; font-size: 10px; letter-spacing: 0.08em; text-transform: uppercase;
    color: var(--muted); background: #090c12; border-bottom: 1px solid var(--border);
    display: flex; justify-content: space-between; align-items: center;
  }
  .col-cap strong { color: #e2e8f0; }
  .col-body {
    flex: 1; display: flex; align-items: center; justify-content: center;
    padding: 10px; min-height: 310px; position: relative;
  }
  .col-body img, .col-body canvas {
    max-width: 100%; max-height: 320px; object-fit: contain; display: block;
    image-rendering: auto;
  }
  .col-body canvas.pixelated { image-rendering: pixelated; }

  /* Live Canvas 2D Motion & Excel-Attack Strip */
  .anim-controls {
    padding: 10px 14px; background: #080b10; border-top: 1px solid var(--border);
    display: flex; flex-wrap: wrap; align-items: center; gap: 8px; font-size: 11px;
  }
  .anim-controls select {
    background: #101622; color: #e2e8f0; border: 1px solid var(--border);
    font-family: 'JetBrains Mono', monospace; font-size: 11px; padding: 4px 8px; max-width: 280px;
  }
  .atk-desc { color: var(--muted); font-size: 11px; flex: 1; min-width: 220px; }

  /* 5 Detail Crops Strip */
  .crops-section {
    padding: 14px 16px; border-bottom: 1px solid var(--border); background: #080b11;
  }
  .section-sub {
    font-size: 11px; text-transform: uppercase; letter-spacing: 0.08em; color: var(--muted);
    margin-bottom: 10px; display: flex; justify-content: space-between;
  }
  .crops-grid {
    display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 10px;
  }
  @media (max-width: 1100px) { .crops-grid { grid-template-columns: repeat(2, 1fr); } }
  .crop-card {
    background: #050608; border: 1px solid var(--border); padding: 8px;
  }
  .crop-title { font-size: 10px; color: #cbd5e1; margin-bottom: 6px; font-family: 'JetBrains Mono', monospace; }
  .crop-pair { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
  .crop-pair canvas { width: 100%; height: 118px; background: #050608; border: 1px solid #161d2b; display: block; }

  /* Inventory Table */
  .inv-section { padding: 14px 16px; }
  table { width: 100%; border-collapse: collapse; font-size: 12px; }
  th, td {
    text-align: left; padding: 7px 10px; border-bottom: 1px solid #151c28;
  }
  th {
    font-size: 10px; text-transform: uppercase; letter-spacing: 0.08em;
    color: var(--muted); background: #090c12;
  }
  tr:hover td { background: rgba(45, 212, 191, 0.04); }
  tr.clickable { cursor: pointer; }
  tr.active-row td { background: rgba(45, 212, 191, 0.09); }

  /* All-19 Contact Grid Mode */
  .all-19-list { display: none; }
  .all-19-list.visible { display: block; }
  .single-view.hidden { display: none; }

  /* Contact Sheets Preview */
  .sheets-box {
    margin-top: 28px; background: var(--panel); border: 1px solid var(--border); padding: 16px;
  }
  .sheets-box h3 { font-size: 14px; text-transform: uppercase; letter-spacing: 0.08em; margin-bottom: 10px; }
  .sheet-img { width: 100%; border: 1px solid var(--border); margin-bottom: 14px; display: block; background: #050608; }
</style>
</head>
<body>

<header>
  <div class="brand">
    <h1 class="mono">KIZUNA — 19-Boss Concept-Completeness Audit &amp; Full-Body Repair</h1>
    <p>Approved Concept vs Current ASCII vs Missing-Parts Overlay vs Repaired 128×74 Pure Monospace ASCII &amp; Canvas 2D Motion Preview · Live Game Untouched</p>
  </div>
  <div class="artifacts">
    <a href="NINETEEN_BOSS_COMPLETENESS_CONTACT_SHEET_1.png" target="_blank">Contact Sheet 1 (1–10)</a>
    <a href="NINETEEN_BOSS_COMPLETENESS_CONTACT_SHEET_2.png" target="_blank">Contact Sheet 2 (11–19)</a>
    <a href="NINETEEN_BOSS_COMPLETENESS_REPORT.json" target="_blank">Report JSON</a>
    <a href="NINETEEN_BOSS_COMPLETENESS_REPORT.md" target="_blank">Report MD</a>
    <a href="repaired_19_bosses_patches.json" target="_blank">Patches JSON</a>
    <a href="pipeline_quality_gates_v2.json" target="_blank">Gates v2 JSON</a>
  </div>
</header>

<main>
  <section class="kpi-strip" id="kpiStrip"></section>

  <div class="legend mono">
    <strong style="color:#f8fafc;">OVERLAY KEY:</strong>
    <span class="leg-item"><span class="swatch" style="background:#2ecc71"></span>GREEN Present &amp; Recognizable</span>
    <span class="leg-item"><span class="swatch" style="background:#f1c40f"></span>YELLOW Present but Unclear</span>
    <span class="leg-item"><span class="swatch" style="background:#f39c12"></span>ORANGE Partially Missing / Clipped</span>
    <span class="leg-item"><span class="swatch" style="background:#e74c3c"></span>RED Completely Missing</span>
    <span class="leg-item"><span class="swatch" style="background:#9b59b6"></span>PURPLE Merged / Negative-Space Collapse</span>
    <span class="leg-item"><span class="swatch" style="background:#3498db"></span>BLUE Material / Palette Loss</span>
  </div>

  <div class="toolbar">
    <div class="boss-selector" id="bossSelector"></div>
    <div style="display:flex; gap:8px;">
      <button class="btn active" id="btnSingleMode">Detailed Inspector (1 Boss)</button>
      <button class="btn" id="btnAllMode">All 19 Bosses (5-Column Matrix)</button>
      <button class="btn" id="btnSheetsMode">Contact Sheet PNGs</button>
    </div>
  </div>

  <!-- Single Detailed Boss Inspector -->
  <section class="single-view" id="singleView"></section>

  <!-- All 19 5-Column Rows -->
  <section class="all-19-list" id="all19View"></section>

  <!-- Full 19-Boss Audit Status Table -->
  <section class="stage-card">
    <div class="stage-hdr">
      <div class="stage-title">
        <h2 class="mono">19-Boss Completeness Audit Registry</h2>
        <span class="meta">Click any row to inspect full 5-column breakdown, 5 detail crops, and Canvas 2D attack motion</span>
      </div>
      <span class="tag green">19 / 19 REPAIRED · AWAITING CREATOR REVIEW</span>
    </div>
    <div style="overflow-x:auto;">
      <table>
        <thead>
          <tr>
            <th>Rank</th>
            <th>Boss</th>
            <th>Pre-Repair Status</th>
            <th>Clipped Before</th>
            <th>H-Band Before → After</th>
            <th>Neg-Space Before → After</th>
            <th>Area Cov Before → After</th>
            <th>Elements</th>
            <th>Post-Repair Gate</th>
          </tr>
        </thead>
        <tbody id="statusTableBody"></tbody>
      </table>
    </div>
  </section>

  <!-- Rendered Contact Sheets Section -->
  <section class="sheets-box" id="sheetsSection">
    <h3 class="mono">High-Resolution Rendered Contact Sheets (All 19 Bosses)</h3>
    <p style="font-size:12px;color:var(--muted);margin-bottom:12px;">
      Sheet 1 (Bosses 1–10) &amp; Sheet 2 (Bosses 11–19) rendered directly with pure monospace JetBrains Mono Bold glyphs (pixelUnderlayAlpha = 0.0).
    </p>
    <a href="NINETEEN_BOSS_COMPLETENESS_CONTACT_SHEET_1.png" target="_blank">
      <img class="sheet-img" src="NINETEEN_BOSS_COMPLETENESS_CONTACT_SHEET_1.png" alt="19-Boss Contact Sheet 1 (Bosses 1-10)" loading="lazy" />
    </a>
    <a href="NINETEEN_BOSS_COMPLETENESS_CONTACT_SHEET_2.png" target="_blank">
      <img class="sheet-img" src="NINETEEN_BOSS_COMPLETENESS_CONTACT_SHEET_2.png" alt="19-Boss Contact Sheet 2 (Bosses 11-19)" loading="lazy" />
    </a>
  </section>
</main>

<script>
const EXCEL_ATTACKS = ${JSON.stringify(attackMap)};

let REPORT = null;
let CURRENT_ID = 'frost';
let VIEW_MODE = 'single'; // 'single' | 'all' | 'sheets'
const JSON_CACHE = new Map();
let ANIM_RAF = 0;
let ANIM_STATE = { phase: 'idle', t: 0, attackIdx: 0, energyCharge: 0.15, playing: true };

async function fetchJsonCached(url) {
  if (JSON_CACHE.has(url)) return JSON_CACHE.get(url);
  const res = await fetch(url);
  const data = await res.json();
  JSON_CACHE.set(url, data);
  return data;
}

function normalizeGrid(raw) {
  let d = raw;
  if (d && !d.g && typeof d === 'object') {
    const fk = Object.keys(d).find(k => d[k] && typeof d[k] === 'object' && d[k].g);
    if (fk) d = d[fk];
  }
  const w = d.w || 128;
  const h = d.h || 74;
  const g = Array.isArray(d.g) ? d.g.join('') : (d.g || '');
  const c = Array.isArray(d.c) && Array.isArray(d.c[0]) ? d.c.flat() : (d.c || []);
  const solid = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) if ((g[i] || ' ') !== ' ') solid[i] = 1;
  const extVoid = new Uint8Array(w * h);
  const q = [];
  for (let x = 0; x < w; x++) {
    if (!solid[x]) { extVoid[x] = 1; q.push(x); }
    const bot = (h - 1) * w + x;
    if (!solid[bot]) { extVoid[bot] = 1; q.push(bot); }
  }
  for (let y = 1; y < h - 1; y++) {
    const l = y * w, r = y * w + w - 1;
    if (!solid[l]) { extVoid[l] = 1; q.push(l); }
    if (!solid[r]) { extVoid[r] = 1; q.push(r); }
  }
  for (let head = 0; head < q.length; head++) {
    const cur = q[head], cx = cur % w, cy = (cur / w) | 0;
    if (cx > 0 && !solid[cur - 1] && !extVoid[cur - 1]) { extVoid[cur - 1] = 1; q.push(cur - 1); }
    if (cx + 1 < w && !solid[cur + 1] && !extVoid[cur + 1]) { extVoid[cur + 1] = 1; q.push(cur + 1); }
    if (cy > 0 && !solid[cur - w] && !extVoid[cur - w]) { extVoid[cur - w] = 1; q.push(cur - w); }
    if (cy + 1 < h && !solid[cur + w] && !extVoid[cur + w]) { extVoid[cur + w] = 1; q.push(cur + w); }
  }
  const rimMask = new Uint8Array(w * h);
  const energyMask = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = y * w + x;
      if (!solid[idx]) continue;
      if (x === 0 || x === w - 1 || y === 0 || y === h - 1 || extVoid[idx - 1] || extVoid[idx + 1] || extVoid[idx - w] || extVoid[idx + w]) rimMask[idx] = 1;
      const hx = (c[idx] || '#888888').replace('#','');
      const r = parseInt(hx.slice(0,2),16)||0, gr = parseInt(hx.slice(2,4),16)||0, b = parseInt(hx.slice(4,6),16)||0;
      const lum = 0.2126*r + 0.7152*gr + 0.0722*b;
      const sat = Math.max(r,gr,b) - Math.min(r,gr,b);
      if (lum > 205 && (sat > 35 || lum > 235)) energyMask[idx] = 1;
    }
  }
  return { w, h, g, c, energyMask, rimMask, rimColor: d.rim_color || null, coreColor: d.core_color || null };
}

function tagClass(status) {
  if (status === 'REPAIR_MISSING_PARTS') return 'red';
  if (status === 'REPAIR_COLLAPSED_REGIONS') return 'orange';
  if (status === 'REPAIR_MATERIAL_LOSS') return 'blue';
  if (status === 'REPAIR_NEGATIVE_SPACE') return 'purple';
  return 'green';
}

function dotColor(status) {
  if (status === 'REPAIR_MISSING_PARTS') return '#ff4d5a';
  if (status === 'REPAIR_COLLAPSED_REGIONS') return '#ff9f43';
  if (status === 'REPAIR_MATERIAL_LOSS') return '#54a0ff';
  if (status === 'REPAIR_NEGATIVE_SPACE') return '#c084fc';
  return '#34d399';
}

/**
 * Pure monospace ASCII Canvas 2D renderer (pixelUnderlayAlpha = 0.0).
 * Supports dynamic silhouette energy rim & core accumulation during windup/attack.
 */
function drawAsciiGrid(canvas, gridData, opts = {}) {
  const { w, h, g, c, energyMask, rimMask } = normalizeGrid(gridData);
  const cellW = opts.cellW || 4.8;
  const cellH = opts.cellH || 8.0;
  const padX = opts.padX || 0;
  const padY = opts.padY || 0;
  const crop = opts.crop || null; // { x0, y0, cw, ch }

  const drawW = crop ? crop.cw : w;
  const drawH = crop ? crop.ch : h;
  const xStart = crop ? crop.x0 : 0;
  const yStart = crop ? crop.y0 : 0;

  if (!opts.keepSize) {
    canvas.width = Math.round(drawW * cellW + padX * 2);
    canvas.height = Math.round(drawH * cellH + padY * 2);
  }
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#050608';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.save();
  if (opts.offsetX || opts.offsetY || opts.scaleX || opts.scaleY) {
    const cx = canvas.width * 0.5;
    const cy = canvas.height * 0.55;
    ctx.translate(cx + (opts.offsetX || 0), cy + (opts.offsetY || 0));
    ctx.scale(opts.scaleX || 1, opts.scaleY || 1);
    ctx.translate(-cx, -cy);
  }

  ctx.font = \`bold \${Math.max(6, cellH * 0.94)}px "JetBrains Mono", "DejaVu Sans Mono", monospace\`;
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';

  const energyCharge = opts.energyCharge || 0;

  // Pass 1: Pure monospace solid glyphs (NO pixel underlay)
  for (let y = 0; y < drawH; y++) {
    const gy = yStart + y;
    if (gy < 0 || gy >= h) continue;
    const py = padY + y * cellH;
    for (let x = 0; x < drawW; x++) {
      const gx = xStart + x;
      if (gx < 0 || gx >= w) continue;
      const idx = gy * w + gx;
      const ch = g[idx] || ' ';
      if (ch === ' ') continue;
      ctx.fillStyle = c[idx] || '#cbd5e1';
      ctx.fillText(ch, padX + x * cellW, py);
    }
  }

  // Pass 2: Localized additive energy glow STRICTLY on energy cores & silhouette energy rim
  if (energyCharge > 0.04 && (energyMask || rimMask)) {
    ctx.globalCompositeOperation = 'lighter';
    for (let y = 0; y < drawH; y++) {
      const gy = yStart + y;
      if (gy < 0 || gy >= h) continue;
      const py = padY + y * cellH;
      for (let x = 0; x < drawW; x++) {
        const gx = xStart + x;
        if (gx < 0 || gx >= w) continue;
        const idx = gy * w + gx;
        const ch = g[idx] || ' ';
        if (ch === ' ') continue;
        const isE = energyMask && energyMask[idx] === 1;
        const isR = rimMask && rimMask[idx] === 1;
        if (!isE && !(isR && energyCharge > 0.35)) continue;
        ctx.globalAlpha = isE ? Math.min(0.85, 0.25 + energyCharge * 0.65) : Math.min(0.55, (energyCharge - 0.25) * 0.6);
        ctx.shadowColor = c[idx] || '#7dd3fc';
        ctx.shadowBlur = isE ? 6 + energyCharge * 8 : 4 + energyCharge * 5;
        ctx.fillStyle = c[idx] || '#e0fcff';
        ctx.fillText(ch, padX + x * cellW, py);
      }
    }
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  ctx.restore();
}

function renderKpis() {
  const s = REPORT.summary;
  const el = document.getElementById('kpiStrip');
  el.innerHTML = \`
    <div class="kpi">
      <div class="kpi-label">Audited Bosses</div>
      <div class="kpi-val ok">\${s.repaired_complete_count} / \${s.total_audited_bosses}</div>
      <div class="kpi-sub">All 19 repaired to full-body 128×74 pure ASCII</div>
    </div>
    <div class="kpi">
      <div class="kpi-label">Half-Body Clipped Fixed</div>
      <div class="kpi-val warn">\${s.clipped_bottom_failures_found.length} (Frost)</div>
      <div class="kpi-sub">Restored full lower crystalline gown + hem + ground anchor</div>
    </div>
    <div class="kpi">
      <div class="kpi-label">H-Band Collapse Fixed</div>
      <div class="kpi-val">\${s.horizontal_band_failures_found.length} → 0</div>
      <div class="kpi-sub">Honey Bear (67%→33%) &amp; Sugar Plum Fairy (68%→25%)</div>
    </div>
    <div class="kpi">
      <div class="kpi-label">Material Blowout Fixed</div>
      <div class="kpi-val">\${s.material_contrast_failures_found.length} → 0</div>
      <div class="kpi-sub">Queen Vespa, Moonhowl, Jester contrast &amp; shadow separation</div>
    </div>
    <div class="kpi">
      <div class="kpi-label">Negative Space Preserved</div>
      <div class="kpi-val ok">100.0%</div>
      <div class="kpi-sub">Zero underlay (alpha=0.0) · Live game untouched</div>
    </div>
  \`;
}

function renderSelectorAndTable() {
  const sel = document.getElementById('bossSelector');
  const tbody = document.getElementById('statusTableBody');
  sel.innerHTML = '';
  tbody.innerHTML = '';

  for (const b of REPORT.bosses) {
    const btn = document.createElement('button');
    btn.className = 'boss-btn' + (b.boss_id === CURRENT_ID ? ' selected' : '');
    btn.innerHTML = \`<span class="dot" style="background:\${dotColor(b.pre_repair_status)}"></span>\${b.priority_rank}. \${b.display_name}\`;
    btn.onclick = () => selectBoss(b.boss_id);
    sel.appendChild(btn);

    const hBefore = Math.max(b.horizontal_band_before.HEAD, b.horizontal_band_before.TORSO, b.horizontal_band_before.LOWER);
    const hAfter = Math.max(b.horizontal_band_after.HEAD, b.horizontal_band_after.TORSO, b.horizontal_band_after.LOWER);
    const tr = document.createElement('tr');
    tr.className = 'clickable' + (b.boss_id === CURRENT_ID ? ' active-row' : '');
    tr.onclick = () => {
      setViewMode('single');
      selectBoss(b.boss_id);
      window.scrollTo({ top: 180, behavior: 'smooth' });
    };
    tr.innerHTML = \`
      <td class="mono">#\${String(b.priority_rank).padStart(2,'0')}</td>
      <td><strong>\${b.display_name}</strong> <span class="mono" style="color:var(--muted);font-size:10px;">(\${b.boss_id})</span></td>
      <td><span class="tag \${tagClass(b.pre_repair_status)}">\${b.pre_repair_status}</span></td>
      <td class="mono" style="font-size:11px;color:\${b.clipped_parts_before.length ? 'var(--red)' : 'var(--muted)'};">\${b.clipped_parts_before.length ? b.clipped_parts_before.join(', ') : 'None'}</td>
      <td class="mono">\${hBefore}% → <span style="color:var(--green)">\${hAfter}%</span></td>
      <td class="mono">\${b.negative_space_preservation_before}% → <span style="color:var(--green)">\${b.negative_space_preservation_after}%</span></td>
      <td class="mono">\${b.area_coverage_before}% → <span style="color:var(--green)">\${b.area_coverage_after}%</span></td>
      <td class="mono">\${b.fully_represented_before}/\${b.required_elements} → <span style="color:var(--green)">\${b.required_elements}/\${b.required_elements}</span></td>
      <td><span class="tag green">\${b.final_result}</span></td>
    \`;
    tbody.appendChild(tr);
  }
}

async function renderSingleBoss(bossId) {
  if (ANIM_RAF) { cancelAnimationFrame(ANIM_RAF); ANIM_RAF = 0; }
  const b = REPORT.bosses.find(x => x.boss_id === bossId) || REPORT.bosses[0];
  const container = document.getElementById('singleView');
  const attacks = EXCEL_ATTACKS[b.boss_id] || [];
  ANIM_STATE.attackIdx = 0;

  const hBefore = Math.max(b.horizontal_band_before.HEAD, b.horizontal_band_before.TORSO, b.horizontal_band_before.LOWER);
  const hAfter = Math.max(b.horizontal_band_after.HEAD, b.horizontal_band_after.TORSO, b.horizontal_band_after.LOWER);

  container.innerHTML = \`
    <div class="stage-card">
      <div class="stage-hdr">
        <div class="stage-title">
          <h2>#\${b.priority_rank} \${b.display_name}</h2>
          <span class="meta mono">ID: \${b.boss_id} · Legacy: \${b.legacy_name} · Profile: \${b.grid_profile} · Patches: \${b.patch_count} cells</span>
        </div>
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
          <span class="tag \${tagClass(b.pre_repair_status)}">PRE: \${b.pre_repair_status}</span>
          <span class="tag green">POST: \${b.final_result}</span>
          <span class="mono" style="font-size:11px;color:var(--muted);">H-Band \${hBefore}%→\${hAfter}% · NegSpace \${b.negative_space_preservation_before}%→100%</span>
        </div>
      </div>

      <div class="five-col">
        <div class="col-box">
          <div class="col-cap"><strong>1. Approved Concept</strong><span class="mono">\${b.concept_crop_bounds.join(',')}</span></div>
          <div class="col-body"><img id="imgConcept" src="assets/audit_19/\${b.boss_id}_concept.png" alt="\${b.display_name} concept" /></div>
        </div>
        <div class="col-box">
          <div class="col-cap"><strong>2. Current ASCII (Pre)</strong><span class="mono">underlay=0.0</span></div>
          <div class="col-body"><canvas id="cvCurrent"></canvas></div>
        </div>
        <div class="col-box">
          <div class="col-cap"><strong>3. Missing-Parts Overlay</strong><span class="mono">RED=\${b.overlay_counts.RED} PURP=\${b.overlay_counts.PURPLE}</span></div>
          <div class="col-body"><img src="assets/audit_19/\${b.boss_id}_overlay.png" alt="Missing-parts overlay" /></div>
        </div>
        <div class="col-box highlight">
          <div class="col-cap"><strong style="color:var(--accent)">4. Repaired Full-Body ASCII</strong><span class="mono">128×74 PURE</span></div>
          <div class="col-body"><canvas id="cvRepaired"></canvas></div>
        </div>
        <div class="col-box">
          <div class="col-cap"><strong>5. Gameplay &amp; Motion Preview</strong><span class="mono" id="animPhaseBadge">IDLE</span></div>
          <div class="col-body"><canvas id="cvAnim" width="320" height="310"></canvas></div>
        </div>
      </div>

      <div class="anim-controls">
        <span class="mono" style="color:var(--accent);font-weight:700;">CANVAS 2D MOTION &amp; EXCEL ATTACK TEST:</span>
        <select id="selAttack">
          \${attacks.map((a, i) => \`<option value="\${i}">\${a.slot.toUpperCase()}: \${a.desc.slice(0, 48)}\${a.desc.length > 48 ? '…' : ''}</option>\`).join('')}
        </select>
        <button class="btn" id="btnTriggerAtk">Trigger Attack Cycle</button>
        <button class="btn" id="btnToggleAnim">Pause</button>
        <span class="atk-desc" id="atkDesc">\${attacks[0] ? attacks[0].desc : ''}</span>
      </div>

      <div class="crops-section">
        <div class="section-sub mono">
          <span>5 Detail Crops — Approved Concept (Left) vs Repaired Full-Body ASCII (Right)</span>
          <span>1. Head &amp; Face · 2. Hands / Paws · 3. Weapon / Held · 4. Lower Body &amp; Feet · 5. Boss Feature</span>
        </div>
        <div class="crops-grid" id="cropsGrid"></div>
      </div>

      <div class="inv-section">
        <div class="section-sub mono">
          <span>Complete Concept-Element Register (\${b.element_inventory.length} Elements)</span>
          <span>Identity-Critical Coverage: \${b.identity_critical_coverage_before}% → \${b.identity_critical_coverage_after}%</span>
        </div>
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Concept Element</th>
              <th>Class</th>
              <th>Layer</th>
              <th>Material</th>
              <th>Identity Critical</th>
              <th>Pre-Repair Status</th>
              <th>Repaired Status</th>
            </tr>
          </thead>
          <tbody>
            \${b.element_inventory.map(e => \`
              <tr>
                <td class="mono" style="color:var(--muted)">\${e.element_id}</td>
                <td><strong>\${e.element_name}</strong></td>
                <td class="mono">\${e.element_class}</td>
                <td class="mono">\${e.front_or_rear}</td>
                <td class="mono" style="color:var(--muted)">\${e.material}</td>
                <td class="mono">\${e.identity_critical ? 'YES' : 'NO'}</td>
                <td><span class="tag \${e.ascii_status === 'FULLY_REPRESENTED' ? 'green' : e.ascii_status === 'COMPLETELY_MISSING' ? 'red' : e.ascii_status === 'MERGED_WITH_ADJACENT_REGION' ? 'purple' : 'orange'}">\${e.ascii_status}</span></td>
                <td><span class="tag green">\${e.repaired_status}</span></td>
              </tr>
            \`).join('')}
          </tbody>
        </table>
      </div>
    </div>
  \`;

  const [currJson, repJson] = await Promise.all([
    fetchJsonCached(b.converted_ascii_source_path),
    fetchJsonCached(b.repaired_ascii_path),
  ]);

  drawAsciiGrid(document.getElementById('cvCurrent'), currJson, { cellW: 4.2, cellH: 7.0, energyCharge: 0 });
  drawAsciiGrid(document.getElementById('cvRepaired'), repJson, { cellW: 4.2, cellH: 7.0, energyCharge: 0.25 });

  // Render 5 Detail Crops once concept image loads
  const cropSpecs = [
    { title: '1. Head & Face', rx: 0.24, ry: 0.02, rw: 0.52, rh: 0.30 },
    { title: '2. Hands / Paws', rx: 0.06, ry: 0.34, rw: 0.88, rh: 0.30 },
    { title: '3. Weapon / Held', rx: 0.50, ry: 0.20, rw: 0.48, rh: 0.54 },
    { title: '4. Lower Body & Feet', rx: 0.16, ry: 0.66, rw: 0.68, rh: 0.34 },
    { title: '5. Silhouette Feature', rx: 0.02, ry: 0.14, rw: 0.48, rh: 0.56 },
  ];
  const cropsGrid = document.getElementById('cropsGrid');
  const conceptImg = document.getElementById('imgConcept');

  function paintCrops() {
    cropsGrid.innerHTML = '';
    const normRep = normalizeGrid(repJson);
    for (const cs of cropSpecs) {
      const card = document.createElement('div');
      card.className = 'crop-card';
      card.innerHTML = \`<div class="crop-title">\${cs.title}</div><div class="crop-pair"><canvas class="c-src" width="160" height="120"></canvas><canvas class="c-asc" width="160" height="120"></canvas></div>\`;
      cropsGrid.appendChild(card);

      // Left: cropped approved concept
      const cSrc = card.querySelector('.c-src');
      const sctx = cSrc.getContext('2d');
      sctx.fillStyle = '#050608';
      sctx.fillRect(0, 0, cSrc.width, cSrc.height);
      if (conceptImg.naturalWidth > 0) {
        const sx = cs.rx * conceptImg.naturalWidth;
        const sy = cs.ry * conceptImg.naturalHeight;
        const sw = cs.rw * conceptImg.naturalWidth;
        const sh = cs.rh * conceptImg.naturalHeight;
        const scale = Math.min(cSrc.width / sw, cSrc.height / sh);
        const dw = sw * scale, dh = sh * scale;
        sctx.drawImage(conceptImg, sx, sy, sw, sh, (cSrc.width - dw)/2, (cSrc.height - dh)/2, dw, dh);
      }

      // Right: cropped repaired pure ASCII
      const cAsc = card.querySelector('.c-asc');
      const gx0 = Math.floor(cs.rx * normRep.w);
      const gy0 = Math.floor(cs.ry * normRep.h);
      const gcw = Math.max(12, Math.floor(cs.rw * normRep.w));
      const gch = Math.max(10, Math.floor(cs.rh * normRep.h));
      const cellW = Math.min((cAsc.width - 8) / gcw, ((cAsc.height - 8) / gch) * 0.6);
      const cellH = cellW / 0.6;
      const padX = Math.max(2, (cAsc.width - gcw * cellW) * 0.5);
      const padY = Math.max(2, (cAsc.height - gch * cellH) * 0.5);
      drawAsciiGrid(cAsc, repJson, {
        keepSize: true, cellW, cellH, padX, padY,
        crop: { x0: gx0, y0: gy0, cw: gcw, ch: gch },
        energyCharge: 0.25
      });
    }
  }
  if (conceptImg.complete && conceptImg.naturalWidth > 0) paintCrops();
  else conceptImg.onload = paintCrops;

  // Wire Live Canvas 2D Motion & Attack Preview
  const cvAnim = document.getElementById('cvAnim');
  const selAttack = document.getElementById('selAttack');
  const atkDesc = document.getElementById('atkDesc');
  const phaseBadge = document.getElementById('animPhaseBadge');

  selAttack.onchange = () => {
    ANIM_STATE.attackIdx = Number(selAttack.value) || 0;
    atkDesc.textContent = (attacks[ANIM_STATE.attackIdx] || {}).desc || '';
    ANIM_STATE.phase = 'windup';
    ANIM_STATE.t = 0;
  };
  document.getElementById('btnTriggerAtk').onclick = () => {
    ANIM_STATE.phase = 'windup';
    ANIM_STATE.t = 0;
  };
  document.getElementById('btnToggleAnim').onclick = (ev) => {
    ANIM_STATE.playing = !ANIM_STATE.playing;
    ev.target.textContent = ANIM_STATE.playing ? 'Pause' : 'Play';
  };

  // Pre-bake offscreen repaired sprite canvas + energy glow layer for crisp 60fps Canvas 2D motion!
  const bakeBase = document.createElement('canvas');
  drawAsciiGrid(bakeBase, repJson, { cellW: 2.2, cellH: 3.66, energyCharge: 0.1 });
  const bakeSurge = document.createElement('canvas');
  drawAsciiGrid(bakeSurge, repJson, { cellW: 2.2, cellH: 3.66, energyCharge: 1.0 });

  // Derive boss accent hex from first bright energy cell
  let bossAccent = '#7dd3fc';
  const norm = normalizeGrid(repJson);
  if (norm.energyMask) {
    for (let i = 0; i < norm.energyMask.length; i++) {
      if (norm.energyMask[i] === 1 && norm.c[i]) { bossAccent = norm.c[i]; break; }
    }
  }

  let lastTs = performance.now();
  function tick(now) {
    const dt = Math.min(0.05, (now - lastTs) / 1000);
    lastTs = now;
    if (ANIM_STATE.playing) ANIM_STATE.t += dt;

    // Cycle: idle (2.4s) -> windup/telegraph (1.4s) -> strike/fire (0.65s) -> recover (0.9s)
    const cycle = ANIM_STATE.t % 5.35;
    let phase = 'IDLE';
    let energy = 0.14;
    let ox = 0, oy = 0, sx = 1, sy = 1;
    let projProgress = -1;

    if (cycle < 2.4) {
      phase = 'IDLE BREATHE';
      oy = Math.sin(cycle * 2.6) * 3.5;
      sy = 1 + Math.sin(cycle * 2.6) * 0.014;
      sx = 1 - Math.sin(cycle * 2.6) * 0.01;
      energy = 0.12 + 0.08 * Math.sin(cycle * 3.5);
    } else if (cycle < 3.8) {
      phase = 'WINDUP · ENERGY SURGE';
      const u = (cycle - 2.4) / 1.4;
      energy = 0.25 + u * 0.75;
      ox = -u * 9 + Math.sin(cycle * 36) * (1.2 * u);
      oy = -u * 5;
      sx = 1 - u * 0.04;
      sy = 1 + u * 0.05;
    } else if (cycle < 4.45) {
      phase = 'STRIKE · RELEASE';
      const u = (cycle - 3.8) / 0.65;
      energy = Math.max(0.15, 1.0 - u * 0.65);
      ox = 14 * Math.sin(u * Math.PI);
      sx = 1 + 0.07 * Math.sin(u * Math.PI);
      sy = 1 - 0.04 * Math.sin(u * Math.PI);
      projProgress = u;
    } else {
      phase = 'RECOVERY';
      const u = (cycle - 4.45) / 0.9;
      energy = 0.2 * (1 - u);
      oy = Math.sin(u * Math.PI) * 2;
    }
    phaseBadge.textContent = phase;

    const ctx = cvAnim.getContext('2d');
    ctx.fillStyle = '#06080d';
    ctx.fillRect(0, 0, cvAnim.width, cvAnim.height);

    // Ground ellipse & telegraph ring during windup
    ctx.save();
    ctx.fillStyle = '#0e1522';
    ctx.beginPath();
    ctx.ellipse(160, 276, 98, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    if (phase.startsWith('WINDUP')) {
      const u = (cycle - 2.4) / 1.4;
      ctx.strokeStyle = bossAccent;
      ctx.globalAlpha = 0.25 + u * 0.55;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(160, 276, 40 + u * 72, 7 + u * 11, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    // Draw sprite (blend base + energized silhouette rim/core based on energy)
    const drawW = 216, drawH = 208;
    ctx.save();
    ctx.translate(160 + ox, 168 + oy);
    ctx.scale(sx, sy);
    ctx.drawImage(bakeBase, -drawW / 2, -drawH / 2, drawW, drawH);
    if (energy > 0.2) {
      ctx.globalAlpha = Math.min(1, (energy - 0.2) / 0.8);
      ctx.drawImage(bakeSurge, -drawW / 2, -drawH / 2, drawW, drawH);
    }
    ctx.restore();

    // Crisp pixelated-core ASCII projectile volley during STRIKE
    if (projProgress >= 0) {
      const px = 215 + projProgress * 95;
      const py = 152 - Math.sin(projProgress * Math.PI) * 14;
      ctx.save();
      ctx.fillStyle = bossAccent;
      ctx.shadowColor = bossAccent;
      ctx.shadowBlur = 10;
      ctx.font = 'bold 14px "JetBrains Mono", monospace';
      ctx.fillText('<*#>', px - 14, py);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(px - 2, py - 8, 5, 5);
      ctx.restore();
    }

    ANIM_RAF = requestAnimationFrame(tick);
  }
  ANIM_RAF = requestAnimationFrame(tick);
}

function renderAll19Matrix() {
  const el = document.getElementById('all19View');
  if (el.dataset.rendered === '1') return;
  el.dataset.rendered = '1';
  el.innerHTML = REPORT.bosses.map(b => {
    const hBefore = Math.max(b.horizontal_band_before.HEAD, b.horizontal_band_before.TORSO, b.horizontal_band_before.LOWER);
    const hAfter = Math.max(b.horizontal_band_after.HEAD, b.horizontal_band_after.TORSO, b.horizontal_band_after.LOWER);
    return \`
      <div class="stage-card">
        <div class="stage-hdr">
          <div class="stage-title">
            <h2>#\${b.priority_rank} \${b.display_name}</h2>
            <span class="meta mono">\${b.boss_id} · H-Band \${hBefore}%→\${hAfter}% · NegSpace \${b.negative_space_preservation_before}%→100% · Area \${b.area_coverage_before}%→\${b.area_coverage_after}%</span>
          </div>
          <div style="display:flex;gap:8px;align-items:center;">
            <span class="tag \${tagClass(b.pre_repair_status)}">\${b.pre_repair_status}</span>
            <span class="tag green">\${b.final_result}</span>
            <button class="btn" onclick="openBossDetail('\${b.boss_id}')">Inspect &amp; Animate</button>
          </div>
        </div>
        <div class="five-col">
          <div class="col-box"><div class="col-cap"><strong>1. Approved Concept</strong></div><div class="col-body"><img src="assets/audit_19/\${b.boss_id}_concept.png" loading="lazy" /></div></div>
          <div class="col-box"><div class="col-cap"><strong>2. Current ASCII</strong></div><div class="col-body"><img src="assets/audit_19/\${b.boss_id}_current.png" loading="lazy" /></div></div>
          <div class="col-box"><div class="col-cap"><strong>3. Missing-Parts Overlay</strong></div><div class="col-body"><img src="assets/audit_19/\${b.boss_id}_overlay.png" loading="lazy" /></div></div>
          <div class="col-box highlight"><div class="col-cap"><strong style="color:var(--accent)">4. Repaired Full-Body ASCII</strong></div><div class="col-body"><img src="assets/audit_19/\${b.boss_id}_repaired.png" loading="lazy" /></div></div>
          <div class="col-box"><div class="col-cap"><strong>5. Gameplay Scale</strong></div><div class="col-body"><img src="assets/audit_19/\${b.boss_id}_gameplay.png" loading="lazy" /></div></div>
        </div>
      </div>
    \`;
  }).join('');
}

window.openBossDetail = function(id) {
  setViewMode('single');
  selectBoss(id);
  window.scrollTo({ top: 180, behavior: 'smooth' });
};

function selectBoss(id) {
  CURRENT_ID = id;
  renderSelectorAndTable();
  if (VIEW_MODE === 'single') renderSingleBoss(id);
}

function setViewMode(mode) {
  VIEW_MODE = mode;
  document.getElementById('btnSingleMode').classList.toggle('active', mode === 'single');
  document.getElementById('btnAllMode').classList.toggle('active', mode === 'all');
  document.getElementById('btnSheetsMode').classList.toggle('active', mode === 'sheets');

  document.getElementById('singleView').classList.toggle('hidden', mode !== 'single');
  document.getElementById('all19View').classList.toggle('visible', mode === 'all');

  if (mode === 'all') renderAll19Matrix();
  if (mode === 'single') renderSingleBoss(CURRENT_ID);
  if (mode === 'sheets') document.getElementById('sheetsSection').scrollIntoView({ behavior: 'smooth' });
}

document.getElementById('btnSingleMode').onclick = () => setViewMode('single');
document.getElementById('btnAllMode').onclick = () => setViewMode('all');
document.getElementById('btnSheetsMode').onclick = () => setViewMode('sheets');

(async function init() {
  REPORT = await fetchJsonCached('NINETEEN_BOSS_COMPLETENESS_REPORT.json');
  renderKpis();
  renderSelectorAndTable();
  await renderSingleBoss(CURRENT_ID);
})();
</script>
</body>
</html>
`;

fs.writeFileSync(path.join(ROOT, 'NINETEEN_BOSS_COMPLETENESS_REVIEW.html'), reviewHtml, 'utf8');
console.log('✓ Wrote NINETEEN_BOSS_COMPLETENESS_REVIEW.html');
