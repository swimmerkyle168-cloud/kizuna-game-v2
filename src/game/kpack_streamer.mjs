/**
 * KIZUNA Sparse RLE Sprite Pack (.kpack) Encoder / Decoder & Async Wave Streamer
 */

import { resolveBossPackFacingDir } from './contracts.mjs';

export const KPACK_SCHEMA = 'KIZUNA_KPACK_RLE_V1';

const _GLYPH_ATLAS_CACHE = new Map();
const _GLYPH_ATLAS_MAX = 4096;
const _UNDER_FILL_STYLE_CACHE = new Map();

export function deriveSculpturalUnderFillStyle(hex = '#e2e8f0', rowBand = 'm', alpha = 0.92) {
  const baseKey = typeof hex === 'string' && hex ? hex : '#e2e8f0';
  const band = rowBand === 't' || rowBand === 'b' ? rowBand : 'm';
  const safeAlpha = Number.isFinite(Number(alpha)) ? Math.max(0, Math.min(1, Number(alpha))) : 0.92;
  const alphaKey = Math.round(safeAlpha * 100);
  const key = `${baseKey}|${band}|${alphaKey}`;
  const cached = _UNDER_FILL_STYLE_CACHE.get(key);
  if (cached) return cached;
  let r = 180;
  let g = 188;
  let b = 204;
  if (baseKey[0] === '#' && (baseKey.length === 7 || baseKey.length === 4)) {
    if (baseKey.length === 7) {
      r = parseInt(baseKey.slice(1, 3), 16) || 0;
      g = parseInt(baseKey.slice(3, 5), 16) || 0;
      b = parseInt(baseKey.slice(5, 7), 16) || 0;
    } else {
      r = (parseInt(baseKey[1], 16) || 0) * 17;
      g = (parseInt(baseKey[2], 16) || 0) * 17;
      b = (parseInt(baseKey[3], 16) || 0) * 17;
    }
  }
  const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  // Preserve hue vibrancy instead of crushing bright golds/crimsons into muddy olive-brown bricks
  const lift = band === 't' ? 1.12 : (band === 'b' ? 0.88 : 1.0);
  const satScale = luma > 120 ? 0.42 : 0.52;
  const dr = Math.min(138, Math.max(12, Math.round((8 + r * satScale + luma * 0.12) * lift)));
  const dg = Math.min(138, Math.max(12, Math.round((8 + g * satScale + luma * 0.12) * lift)));
  const db = Math.min(148, Math.max(14, Math.round((10 + b * satScale + luma * 0.14) * lift)));
  const style = `rgba(${dr},${dg},${db},${safeAlpha})`;
  if (_UNDER_FILL_STYLE_CACHE.size > 1024) _UNDER_FILL_STYLE_CACHE.clear();
  _UNDER_FILL_STYLE_CACHE.set(key, style);
  return style;
}

export function clearGlyphAtlasCache() {
  _GLYPH_ATLAS_CACHE.clear();
}

function liftForegroundAsciiHex(hex = '#e2e8f0', minLuma = 72) {
  const s = typeof hex === 'string' && hex ? hex : '#e2e8f0';
  if (s[0] !== '#' || (s.length !== 7 && s.length !== 4)) return s;
  let r; let g; let b;
  if (s.length === 7) {
    r = parseInt(s.slice(1, 3), 16) || 0;
    g = parseInt(s.slice(3, 5), 16) || 0;
    b = parseInt(s.slice(5, 7), 16) || 0;
  } else {
    r = (parseInt(s[1], 16) || 0) * 17;
    g = (parseInt(s[2], 16) || 0) * 17;
    b = (parseInt(s[3], 16) || 0) * 17;
  }
  // Ensure fine dark tunic/iron strokes remain legible as glowing ASCII calligraphy over dark obsidian arenas (Rec.709)
  const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  if (luma >= minLuma) return s;
  const boost = minLuma / Math.max(18, luma);
  const nr = Math.min(255, Math.round(r * boost * 0.72 + 24));
  const ng = Math.min(255, Math.round(g * boost * 0.76 + 32));
  const nb = Math.min(255, Math.round(b * boost * 0.88 + 46));
  return `#${nr.toString(16).padStart(2, '0')}${ng.toString(16).padStart(2, '0')}${nb.toString(16).padStart(2, '0')}`;
}

/**
 * Pure silhouette-aware body occlusion classifier for KPACK character & boss frames.
 * Cell states in returned `mask` (Uint8Array of length cropCols * cropRows):
 *   0 = Exterior background OR multi-cell limb/cloak/weapon gap (strictly 100% transparent, alpha=0)
 *   1 = Solid interior body mass (occ=1 with >=2 orthogonal OR >=4 8-connected neighbors -> 100% opaque dark backing)
 *   2 = 1-cell interior pinhole seal (occ=0 surrounded on all 4 orthogonal sides or >=7/8 neighbors -> 100% opaque backing)
 *   3 = Thin silhouette perimeter / blade tip / hair wisp (occ=1 with <2 ortho & <4 8-neighbors -> tight opaque ink halo, zero boxy fill)
 */
export function buildSilhouetteOcclusionMask(decoded, minCol = 0, minRow = 0, cropCols = null, cropRows = null) {
  const cCols = Math.max(1, Number(cropCols) || Number(decoded?.cols) || 1);
  const cRows = Math.max(1, Number(cropRows) || Number(decoded?.rows) || 1);
  const total = cCols * cRows;
  const occ = new Uint8Array(total);
  const mask = new Uint8Array(total);
  const cellHex = new Array(total);
  const spans = decoded?.spans || [];

  for (let i = 0; i < spans.length; i++) {
    const sp = spans[i];
    const ly = sp.y - minRow;
    if (ly < 0 || ly >= cRows) continue;
    const rowOff = ly * cCols;
    const txt = sp.text;
    for (let k = 0; k < txt.length; k++) {
      if (txt[k] === ' ') continue;
      const lx = sp.x - minCol + k;
      if (lx < 0 || lx >= cCols) continue;
      const idx = rowOff + lx;
      occ[idx] = 1;
      cellHex[idx] = sp.hex || '#e2e8f0';
    }
  }

  let interiorBodyCells = 0;
  let pinholeSealCells = 0;
  let perimeterWispCells = 0;
  let transparentCells = 0;

  for (let y = 0; y < cRows; y++) {
    const rowOff = y * cCols;
    const hasU = y > 0;
    const hasD = y + 1 < cRows;
    for (let x = 0; x < cCols; x++) {
      const idx = rowOff + x;
      const hasL = x > 0;
      const hasR = x + 1 < cCols;
      const nU = hasU ? occ[idx - cCols] : 0;
      const nD = hasD ? occ[idx + cCols] : 0;
      const nL = hasL ? occ[idx - 1] : 0;
      const nR = hasR ? occ[idx + 1] : 0;
      const ortho = nU + nD + nL + nR;
      const diag =
        (hasU && hasL ? occ[idx - cCols - 1] : 0) +
        (hasU && hasR ? occ[idx - cCols + 1] : 0) +
        (hasD && hasL ? occ[idx + cCols - 1] : 0) +
        (hasD && hasR ? occ[idx + cCols + 1] : 0);
      const n8 = ortho + diag;

      if (occ[idx] === 1) {
        if (ortho >= 2 || n8 >= 4) {
          mask[idx] = 1;
          interiorBodyCells++;
        } else {
          mask[idx] = 3;
          perimeterWispCells++;
        }
      } else if (ortho === 4 || n8 >= 7) {
        mask[idx] = 2;
        cellHex[idx] =
          (hasU ? cellHex[idx - cCols] : null) ||
          (hasL ? cellHex[idx - 1] : null) ||
          (hasD ? cellHex[idx + cCols] : null) ||
          (hasR ? cellHex[idx + 1] : null) ||
          '#475569';
        pinholeSealCells++;
      } else {
        mask[idx] = 0;
        transparentCells++;
      }
    }
  }

  return {
    cropCols: cCols,
    cropRows: cRows,
    occ,
    mask,
    cellHex,
    stats: {
      interiorBodyCells,
      pinholeSealCells,
      perimeterWispCells,
      transparentCells,
      totalCells: total,
    },
  };
}

/**
 * Flood-fill exterior background detector (border-seeded BFS).
 * Any empty cell NOT reachable from the crop border is a guaranteed enclosed interior cavity
 * inside a torso, robe, or limb — NEVER a leg/armpit/weapon gap that opens to the exterior.
 * Also applies a safe 1-cell morphological interior bridge only between interior neighbors.
 */
export function computeEnclosedInteriorHoleMask(occ, cCols, cRows) {
  const total = cCols * cRows;
  const exterior = new Uint8Array(total);
  const enclosed = new Uint8Array(total);
  if (!occ || total <= 0) return { enclosed, enclosedCount: 0 };

  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const pushIfEmpty = (idx) => {
    if (occ[idx] === 0 && exterior[idx] === 0) {
      exterior[idx] = 1;
      queue[tail++] = idx;
    }
  };

  for (let x = 0; x < cCols; x++) {
    pushIfEmpty(x);
    pushIfEmpty((cRows - 1) * cCols + x);
  }
  for (let y = 1; y < cRows - 1; y++) {
    pushIfEmpty(y * cCols);
    pushIfEmpty(y * cCols + (cCols - 1));
  }

  while (head < tail) {
    const idx = queue[head++];
    const x = idx % cCols;
    const y = (idx - x) / cCols;
    if (x > 0) pushIfEmpty(idx - 1);
    if (x + 1 < cCols) pushIfEmpty(idx + 1);
    if (y > 0) pushIfEmpty(idx - cCols);
    if (y + 1 < cRows) pushIfEmpty(idx + cCols);
  }

  let enclosedCount = 0;
  for (let i = 0; i < total; i++) {
    if (occ[i] === 0 && exterior[i] === 0) {
      enclosed[i] = 1;
      enclosedCount++;
    }
  }
  return { enclosed, enclosedCount };
}

/**
 * Derive a deep opaque shadow-tinted backing color (#060a12 base, hue-harmonized to cell tone).
 * Alpha stays in [0.92..0.96] so floor ASCII glyphs never bleed through robes or crystalline torsos.
 */
export function deriveActorOpaqueUnderlayStyle(hex = '#94a3b8', alpha = 0.96) {
  const safeA = Math.max(0.94, Math.min(0.98, Number(alpha) || 0.96));
  const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || ''));
  if (!m) return `rgba(6, 10, 18, ${safeA.toFixed(2)})`;
  const v = parseInt(m[1], 16);
  const r = (v >> 16) & 255;
  const g = (v >> 8) & 255;
  const b = v & 255;
  // Blend 78% obsidian navy (#060a12) + 22% actor pigment so Frost stays cool-navy, Lina warm-ember, Ronin ink-iron
  const br = Math.round(6 * 0.78 + r * 0.22);
  const bg = Math.round(10 * 0.78 + g * 0.22);
  const bb = Math.round(18 * 0.78 + b * 0.22);
  return `rgba(${br}, ${bg}, ${bb}, ${safeA.toFixed(2)})`;
}

export function resolveDefaultBodyOcclusion(packKey, cacheKey = '', opts = null) {
  if (opts && typeof opts.bodyOcclusion === 'string' && opts.bodyOcclusion) {
    return opts.bodyOcclusion;
  }
  const ck = String(cacheKey || '');
  if (ck.startsWith('proj:') || ck.startsWith('bproj:') || ck.startsWith('bee:')) {
    return 'none';
  }
  const isCharacterOrActorPack =
    packKey === 'core_heroes' ||
    packKey === 'core_mobs' ||
    packKey === 'core_insects' ||
    packKey === 'core_secrets' ||
    (typeof packKey === 'string' && packKey.startsWith('boss_'));
  if (isCharacterOrActorPack) {
    if (opts && opts.underFill === false && opts.bodyOcclusion !== 'silhouette_opaque') {
      return 'legacy_translucent';
    }
    return 'silhouette_opaque';
  }
  return opts && opts.underFill === false ? 'none' : 'solid_fill';
}

export function getCachedGlyphAtlasTile(ch, hex, tilePxW, tilePxH, underFill = true, rowBand = 'm', underFillAlpha = 0.92, foregroundMinLuma = 0) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const tw = Math.max(2, Math.round(tilePxW));
  const th = Math.max(2, Math.round(tilePxH));
  const band = rowBand === 't' || rowBand === 'b' ? rowBand : 'm';
  const safeUnderAlpha = Number.isFinite(Number(underFillAlpha)) ? Math.max(0, Math.min(1, Number(underFillAlpha))) : 1.0;
  const alphaKey = Math.round(safeUnderAlpha * 100);
  const fgMin = Math.round(Number(foregroundMinLuma) || 0);
  const key = `${ch}|${hex}|${tw}x${th}|${underFill ? 1 : 0}|${band}|${alphaKey}|${fgMin}`;
  const hit = _GLYPH_ATLAS_CACHE.get(key);
  if (hit) return hit;

  const tile = document.createElement('canvas');
  tile.width = tw;
  tile.height = th;
  const tctx = tile.getContext?.('2d');
  if (!tctx) return null;
  if ('imageSmoothingEnabled' in tctx) tctx.imageSmoothingEnabled = false;
  if (underFill && typeof tctx.fillRect === 'function') {
    // Solid opaque backing per interior body cell eliminates terrain bleed-through completely
    tctx.fillStyle = deriveSculpturalUnderFillStyle(hex, band, safeUnderAlpha);
    tctx.fillRect(0, 0, tw, th);
  }
  if (typeof tctx.fillText === 'function') {
    const fontPx = Math.max(2.5, th * (underFill ? 1.00 : 1.12));
    tctx.font = `900 ${fontPx.toFixed(2)}px "JetBrains Mono", Consolas, monospace`;
    tctx.textBaseline = 'top';
    tctx.textAlign = 'left';
    const rawHex = hex || '#e2e8f0';
    const drawHex = !underFill
      ? liftForegroundAsciiHex(rawHex, fgMin || 92)
      : (fgMin > 0 ? liftForegroundAsciiHex(rawHex, fgMin) : rawHex);
    // Tight glyph-hugging stroke halo (zero rectangular brick box on thin tips) preserves crisp readability
    if (typeof tctx.strokeText === 'function') {
      tctx.lineJoin = 'round';
      tctx.lineWidth = Math.max(0.85, Math.min(3.0, tw * (underFill ? 0.22 : 0.44)));
      tctx.strokeStyle = deriveSculpturalUnderFillStyle(rawHex, band, underFill ? 0.68 : 0.96);
      tctx.strokeText(ch, 0, 0);
    }
    tctx.fillStyle = drawHex;
    tctx.fillText(ch, 0, 0);
  }

  if (_GLYPH_ATLAS_CACHE.size >= _GLYPH_ATLAS_MAX) {
    const oldest = _GLYPH_ATLAS_CACHE.keys().next().value;
    if (oldest !== undefined) _GLYPH_ATLAS_CACHE.delete(oldest);
  }
  _GLYPH_ATLAS_CACHE.set(key, tile);
  return tile;
}

/**
 * Authoritative Sandbox-parity projectile cell sizing.
 * Ensures creator-built ASCII projectiles (e.g. 20x10 cards/blades up to 80x40 galleons)
 * render with crisp, proportional monospace glyphs matching KIZUNA_CREATOR_SANDBOX.html
 * without crushing multi-line silhouettes into unreadable sub-pixel blobs.
 */
export function resolveCanonicalProjectileCellMetrics(rle, pr = null) {
  const MIN_CELL_W = 1.95;
  const MIN_CELL_H = 3.0;
  const cols = Number(rle?.c) || 32;
  const rows = Number(rle?.r) || 18;
  const maxDim = Math.max(cols, rows * 1.65);
  let cellW;
  let cellH;
  if (maxDim <= 28) {
    // Sandbox-parity >= 6px font height for compact weapons/shurikens/slashes/tomatoes
    cellW = 3.8;
    cellH = 6.0;
  } else if (maxDim <= 42) {
    cellW = 3.1;
    cellH = 4.85;
  } else if (maxDim <= 54) {
    cellW = 2.45;
    cellH = 3.85;
  } else {
    cellW = MIN_CELL_W;
    cellH = MIN_CELL_H;
  }

  const explicitW = Number(pr?.cellW);
  const explicitH = Number(pr?.cellH);
  if (Number.isFinite(explicitW) && explicitW >= MIN_CELL_W && Number.isFinite(explicitH) && explicitH >= MIN_CELL_H) {
    return {
      cellW: Math.max(cellW, explicitW),
      cellH: Math.max(cellH, explicitH),
    };
  }

  const targetDiameter = Number(pr?.radius) > 0 ? Math.max(28, Number(pr.radius) * 2.6) : 0;
  if (targetDiameter > 0 && cols > 0 && rows > 0) {
    const curSpan = Math.max(cols * cellW, rows * cellH);
    if (curSpan > 0 && curSpan < targetDiameter * 0.78) {
      const boost = Math.min(1.85, (targetDiameter * 0.92) / curSpan);
      cellW = Math.round(cellW * boost * 100) / 100;
      cellH = Math.round(cellH * boost * 100) / 100;
    }
  }
  return {
    cellW: Math.max(MIN_CELL_W, cellW),
    cellH: Math.max(MIN_CELL_H, cellH),
  };
}

export function encodePackedFrameToRle(raw, paletteLookup = null, sharedPalette = null) {
  if (!raw || !raw.cols || !raw.rows) return null;
  const cols = Number(raw.cols);
  const rows = Number(raw.rows);
  const g = raw.g;
  const p = Array.isArray(raw.p) ? raw.p : [];
  const ci = Array.isArray(raw.ci) ? raw.ci : [];
  const rowEntries = [];
  let ciPtr = 0;

  const paletteIdxFor = (hexRaw) => {
    const hex = typeof hexRaw === 'string' && hexRaw ? hexRaw : '#e2e8f0';
    if (!paletteLookup || !sharedPalette) return hex;
    let idx = paletteLookup.get(hex);
    if (idx === undefined) {
      idx = sharedPalette.length;
      sharedPalette.push(hex);
      paletteLookup.set(hex, idx);
    }
    return idx;
  };

  for (let y = 0; y < rows; y++) {
    const segments = [];
    let curStart = -1;
    let curColor = null;
    let curChars = '';

    for (let x = 0; x < cols; x++) {
      const k = y * cols + x;
      const ch = typeof g === 'string' ? g[k] : (g ? g[k] : ' ');
      if (!ch || ch === ' ') {
        if (curChars.length > 0) {
          segments.push(`${curStart}:${curColor}:${escapeRleText(curChars)}`);
          curChars = '';
          curStart = -1;
          curColor = null;
        }
        continue;
      }
      const hex = p[ci[ciPtr++] ?? 0] || '#e2e8f0';
      const cToken = paletteIdxFor(hex);
      if (curStart >= 0 && curColor === cToken) {
        curChars += ch;
      } else {
        if (curChars.length > 0) {
          segments.push(`${curStart}:${curColor}:${escapeRleText(curChars)}`);
        }
        curStart = x;
        curColor = cToken;
        curChars = ch;
      }
    }
    if (curChars.length > 0) {
      segments.push(`${curStart}:${curColor}:${escapeRleText(curChars)}`);
    }
    if (segments.length > 0) {
      rowEntries.push([y, segments.join('\t')]);
    }
  }

  return {
    c: cols,
    r: rows,
    rows: rowEntries,
    ...(raw.sockets ? { s: raw.sockets } : {}),
  };
}

function escapeRleText(str) {
  return str.replace(/\\/g, '\\\\').replace(/\t/g, '\\t').replace(/\n/g, '\\n');
}

function unescapeRleText(str) {
  let out = '';
  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    if (ch === '\\' && i + 1 < str.length) {
      const n = str[i + 1];
      if (n === 't') { out += '\t'; i++; continue; }
      if (n === 'n') { out += '\n'; i++; continue; }
      if (n === '\\') { out += '\\'; i++; continue; }
    }
    out += ch;
  }
  return out;
}

export function decodeRleFrameToSpans(rleFrame, sharedPalette = []) {
  if (!rleFrame) return { cols: 0, rows: 0, spans: [], sockets: rleFrame?.s || null };
  const spans = [];
  const rowList = rleFrame.rows || [];
  for (let i = 0; i < rowList.length; i++) {
    const [y, line] = rowList[i];
    if (!line) continue;
    const parts = line.split('\t');
    for (let j = 0; j < parts.length; j++) {
      const seg = parts[j];
      const c1 = seg.indexOf(':');
      const c2 = seg.indexOf(':', c1 + 1);
      if (c1 < 0 || c2 < 0) continue;
      const x = Number(seg.slice(0, c1));
      const colTok = seg.slice(c1 + 1, c2);
      const hex = colTok.startsWith('#') ? colTok : (sharedPalette[Number(colTok)] || '#e2e8f0');
      const text = unescapeRleText(seg.slice(c2 + 1));
      spans.push({ y, x, hex, text });
    }
  }
  return {
    cols: Number(rleFrame.c || 128),
    rows: Number(rleFrame.r || 74),
    spans,
    sockets: rleFrame.s || null,
  };
}

export function rasterizeRleFrameToCanvas(rleFrame, sharedPalette = [], cellW = 2.6, cellH = 4.05, opts = {}) {
  const decoded = decodeRleFrameToSpans(rleFrame, sharedPalette);
  const fullW = decoded.cols * cellW;
  const fullH = decoded.rows * cellH;

  if (decoded.spans.length === 0) {
    return {
      canvas: null,
      cols: decoded.cols,
      rows: decoded.rows,
      fullW,
      fullH,
      offsetX: 0,
      offsetY: 0,
      width: 0,
      height: 0,
      sockets: decoded.sockets,
    };
  }

  let minCol = decoded.cols;
  let maxCol = 0;
  let minRow = decoded.rows;
  let maxRow = 0;
  for (let i = 0; i < decoded.spans.length; i++) {
    const sp = decoded.spans[i];
    if (sp.y < minRow) minRow = sp.y;
    if (sp.y > maxRow) maxRow = sp.y;
    if (sp.x < minCol) minCol = sp.x;
    const endCol = sp.x + sp.text.length - 1;
    if (endCol > maxCol) maxCol = endCol;
  }

  const rawMaxRow = maxRow;
  minCol = Math.max(0, minCol - 1);
  minRow = Math.max(0, minRow - 1);
  maxCol = Math.min(decoded.cols - 1, maxCol + 1);
  maxRow = Math.min(decoded.rows - 1, maxRow + 1);

  const cropCols = Math.max(1, maxCol - minCol + 1);
  const cropRows = Math.max(1, maxRow - minRow + 1);
  const offsetX = minCol * cellW;
  const offsetY = minRow * cellH;
  const width = cropCols * cellW;
  const height = cropRows * cellH;
  const gaCell = decoded.sockets?.GROUND_ANCHOR?.cell;
  const feetCol = Array.isArray(gaCell) ? Number(gaCell[0]) : decoded.cols * 0.5;
  const feetRow = Array.isArray(gaCell) ? Number(gaCell[1]) : rawMaxRow;

  if (typeof document === 'undefined') {
    return {
      canvas: null,
      cols: decoded.cols,
      rows: decoded.rows,
      fullW,
      fullH,
      offsetX,
      offsetY,
      width,
      height,
      feetCol,
      feetRow,
      rawMaxRow,
      sockets: decoded.sockets,
      decoded,
    };
  }

  const dpr = Math.max(1, Math.min(2, Number(opts.dpr) || 1.5));
  const pxW = Math.max(4, Math.ceil(width * dpr));
  const pxH = Math.max(4, Math.ceil(height * dpr));
  const canvas = document.createElement('canvas');
  canvas.width = pxW;
  canvas.height = pxH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return { canvas, cols: decoded.cols, rows: decoded.rows, fullW, fullH, offsetX, offsetY, width, height, feetCol, feetRow, rawMaxRow, sockets: decoded.sockets };
  }

  ctx.save();
  if ('imageSmoothingEnabled' in ctx) ctx.imageSmoothingEnabled = false;
  const bodyOcclusion = typeof opts.bodyOcclusion === 'string'
    ? opts.bodyOcclusion
    : (opts.underFill === false ? 'none' : 'solid_fill');
  const useSilhouetteOpaque = bodyOcclusion === 'silhouette_opaque';
  const useUnderFill = useSilhouetteOpaque ? true : (opts.underFill !== false);
  const underFillAlpha = useSilhouetteOpaque
    ? 1.0
    : (Number.isFinite(Number(opts.underFillAlpha)) ? Number(opts.underFillAlpha) : 1.0);
  const foregroundMinLuma = Number.isFinite(Number(opts.foregroundMinLuma)) ? Number(opts.foregroundMinLuma) : 0;
  const tilePxW = Math.max(2, Math.round(cellW * dpr));
  const tilePxH = Math.max(2, Math.round(cellH * dpr));
  const canBlitAtlas = typeof ctx.drawImage === 'function';
  if (!canBlitAtlas) {
    if (typeof ctx.scale === 'function') ctx.scale(dpr, dpr);
    const fontPx = Math.max(opts.minFontPx || 2.2, cellH * 1.04);
    ctx.font = `700 ${fontPx.toFixed(2)}px "JetBrains Mono", Consolas, monospace`;
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';
  }

  const silhouette = useSilhouetteOpaque
    ? buildSilhouetteOcclusionMask(decoded, minCol, minRow, cropCols, cropRows)
    : null;
  const rowDenom = Math.max(1, cropRows - 1);

  // Pass 1 (Universal Actor Opaque Underlay + 1-Cell Morphological Interior Close + Enclosed-Hole Seal):
  // Uses border flood-fill + safe 1-cell interior bridge so ALL enclosed interior cavities and 1-cell
  // interior fabric pinholes receive a deep hue-harmonized opaque shadow underlay (#060a12 @ 0.97),
  // while exterior gaps between limbs, robes, staves, and weapons remain 100% transparent (alpha = 0).
  if (silhouette && typeof ctx.fillRect === 'function') {
    const { occ, mask, cellHex } = silhouette;
    const { enclosed } = computeEnclosedInteriorHoleMask(occ, cropCols, cropRows);
    // 1-cell morphological interior close: seal narrow 1-cell gaps pinched between occupied body cells
    // (opposing vertical+horizontal neighbors or >=3 orthogonal neighbors) without bloating exterior limbs.
    const solidMask = new Uint8Array(cropCols * cropRows);
    for (let ly = 0; ly < cropRows; ly++) {
      const rowOff = ly * cropCols;
      for (let lx = 0; lx < cropCols; lx++) {
        const idx = rowOff + lx;
        const m = mask[idx];
        if (m === 1 || m === 2 || enclosed[idx] === 1) {
          solidMask[idx] = 1;
          continue;
        }
        const nU = ly > 0 ? occ[idx - cropCols] : 0;
        const nD = ly + 1 < cropRows ? occ[idx + cropCols] : 0;
        const nL = lx > 0 ? occ[idx - 1] : 0;
        const nR = lx + 1 < cropCols ? occ[idx + 1] : 0;
        const orthoCount = nU + nD + nL + nR;
        if (m === 3) {
          if (orthoCount > 0) solidMask[idx] = 1;
        } else if (orthoCount >= 3 || (nU && nD && (nL || nR)) || (nL && nR && (nU || nD))) {
          solidMask[idx] = 1;
        }
      }
    }
    const fillW = canBlitAtlas ? (Math.ceil(cellW * dpr) + 1) : (cellW + 0.65);
    const fillH = canBlitAtlas ? (Math.ceil(cellH * dpr) + 1) : (cellH + 0.65);
    const rimPx = Math.max(1, Math.min(2, Math.round(dpr)));
    // Subpass 1A: Crisp 1-2px dark exterior ink contour (#03060a) baked once into the cached sprite
    ctx.fillStyle = '#03060a';
    for (let ly = 0; ly < cropRows; ly++) {
      const drawY = canBlitAtlas ? Math.floor(ly * cellH * dpr) : (ly * cellH);
      const rowOff = ly * cropCols;
      for (let lx = 0; lx < cropCols; lx++) {
        if (solidMask[rowOff + lx] !== 1) continue;
        const drawX = canBlitAtlas ? Math.floor(lx * cellW * dpr) : (lx * cellW);
        ctx.fillRect(drawX - rimPx, drawY - rimPx, fillW + rimPx * 2, fillH + rimPx * 2);
      }
    }
    // Subpass 1B: Opaque hue-harmonized obsidian backing (#060a12 @ 0.97) blocking floor bleed-through
    for (let ly = 0; ly < cropRows; ly++) {
      const drawY = canBlitAtlas ? Math.floor(ly * cellH * dpr) : (ly * cellH);
      const rowOff = ly * cropCols;
      for (let lx = 0; lx < cropCols; lx++) {
        const idx = rowOff + lx;
        if (solidMask[idx] !== 1) continue;
        const sampleHex = cellHex[idx]
          || (ly > 0 ? cellHex[idx - cropCols] : null)
          || (lx > 0 ? cellHex[idx - 1] : null)
          || (ly + 1 < cropRows ? cellHex[idx + cropCols] : null)
          || (lx + 1 < cropCols ? cellHex[idx + 1] : null)
          || '#475569';
        ctx.fillStyle = deriveActorOpaqueUnderlayStyle(sampleHex, 0.97);
        const drawX = canBlitAtlas ? Math.floor(lx * cellW * dpr) : (lx * cellW);
        ctx.fillRect(drawX, drawY, fillW, fillH);
      }
    }
  }

  let lastHex = '';
  for (let i = 0; i < decoded.spans.length; i++) {
    const sp = decoded.spans[i];
    const ly = sp.y - minRow;
    const relRow = ly / rowDenom;
    const rowBand = relRow < 0.34 ? 't' : (relRow > 0.68 ? 'b' : 'm');
    const baseY = ly * cellH;
    const drawY = Math.round(baseY * dpr);
    const txt = sp.text;
    if (canBlitAtlas) {
      for (let k = 0; k < txt.length; k++) {
        const ch = txt[k];
        if (ch === ' ') continue;
        const lx = sp.x - minCol + k;
        const cellUseUnderFill = silhouette
          ? (silhouette.mask[ly * cropCols + lx] === 1)
          : useUnderFill;
        const tile = getCachedGlyphAtlasTile(ch, sp.hex, tilePxW, tilePxH, cellUseUnderFill, rowBand, underFillAlpha, foregroundMinLuma);
        const drawX = Math.round(lx * cellW * dpr);
        if (tile) ctx.drawImage(tile, drawX, drawY);
      }
    } else {
      if (sp.hex !== lastHex) {
        ctx.fillStyle = sp.hex;
        lastHex = sp.hex;
      }
      for (let k = 0; k < txt.length; k++) {
        const cx = (sp.x - minCol + k) * cellW;
        ctx.fillText(txt[k], cx, baseY);
      }
    }
  }
  ctx.restore();

  return {
    canvas,
    cols: decoded.cols,
    rows: decoded.rows,
    fullW,
    fullH,
    offsetX,
    offsetY,
    width,
    height,
    feetCol,
    feetRow,
    rawMaxRow,
    sockets: decoded.sockets,
    bodyOcclusion,
  };
}

export function computeDefinitionHash(input) {
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  const feedStr = (s) => {
    for (let i = 0; i < s.length; i++) {
      const ch = s.charCodeAt(i);
      h1 ^= ch;
      h1 = Math.imul(h1, 0x01000193) >>> 0;
      h2 ^= (ch + i) & 0xff;
      h2 = Math.imul(h2, 0x85ebca6b) >>> 0;
    }
  };
  if (typeof input === 'string') {
    feedStr(input);
  } else if (input && typeof input === 'object') {
    feedStr(JSON.stringify(input));
  } else {
    feedStr(String(input ?? ''));
  }
  return `${h1.toString(16).padStart(8, '0')}${h2.toString(16).padStart(8, '0')}`;
}

export function computeRleFrameDefinitionHash(rleFrame, palette = [], cellW = 2.6, cellH = 4.05, dpr = 1.5, occlusionMode = 'silhouette_opaque') {
  if (!rleFrame) return 'empty';
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  const feed = (str) => {
    for (let i = 0; i < str.length; i++) {
      const ch = str.charCodeAt(i);
      h1 ^= ch;
      h1 = Math.imul(h1, 0x01000193) >>> 0;
      h2 ^= (ch + i) & 0xff;
      h2 = Math.imul(h2, 0x85ebca6b) >>> 0;
    }
  };
  feed(`occV2:${occlusionMode}:${rleFrame.c || 0}x${rleFrame.r || 0}@${Number(cellW).toFixed(2)},${Number(cellH).toFixed(2)},${Number(dpr).toFixed(2)}`);
  const rows = rleFrame.rows || [];
  for (let i = 0; i < rows.length; i++) {
    const [y, line] = rows[i];
    feed(`|${y}:${line || ''}`);
  }
  if (Array.isArray(palette) && palette.length > 0) {
    feed(`|P:${palette.slice(0, 64).join(',')}`);
  }
  return `${h1.toString(16).padStart(8, '0')}${h2.toString(16).padStart(8, '0')}`;
}

export function bakeDerivedEffectStamp(sourceBmp, effectKind) {
  if (!sourceBmp || !sourceBmp.canvas || typeof document === 'undefined') return sourceBmp;
  const srcCanvas = sourceBmp.canvas;
  const w = srcCanvas.width;
  const h = srcCanvas.height;
  if (!w || !h) return sourceBmp;

  const outCanvas = document.createElement('canvas');
  outCanvas.width = w;
  outCanvas.height = h;
  // Pure GPU Canvas2D compositing (zero getImageData/putImageData readback stalls)
  const octx = outCanvas.getContext('2d');
  if (!octx) return sourceBmp;

  octx.save();
  if (effectKind === 'flash') {
    octx.drawImage(srcCanvas, 0, 0);
    octx.globalCompositeOperation = 'lighter';
    octx.globalAlpha = 0.72;
    octx.drawImage(srcCanvas, 0, 0);
    octx.globalCompositeOperation = 'source-atop';
    octx.globalAlpha = 0.78;
    octx.fillStyle = '#ffffff';
    octx.fillRect(0, 0, w, h);
  } else if (effectKind === 'corpse') {
    octx.globalAlpha = 0.72;
    octx.drawImage(srcCanvas, 0, 0);
    octx.globalCompositeOperation = 'source-atop';
    octx.globalAlpha = 0.54;
    octx.fillStyle = '#64748b';
    octx.fillRect(0, 0, w, h);
  } else {
    octx.drawImage(srcCanvas, 0, 0);
  }
  octx.restore();

  return {
    ...sourceBmp,
    canvas: outCanvas,
    _effectKind: effectKind,
    _defHash: computeDefinitionHash(`${sourceBmp._defHash || sourceBmp._cacheKey || 'src'}:${effectKind}`),
  };
}

export function bakeRadialGradientStamp(width, height, x0, y0, r0, x1, y1, r1, stops = [], clipCircle = null) {
  if (typeof document === 'undefined' || width <= 0 || height <= 0) return null;
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(2, Math.ceil(width));
  canvas.height = Math.max(2, Math.ceil(height));
  const octx = canvas.getContext('2d');
  if (!octx) return null;

  // Bake-time only (never called per frame inside render loops); cached in KpackStreamer LRU
  const grad = octx.createRadialGradient(x0, y0, r0, x1, y1, r1);
  for (let i = 0; i < stops.length; i++) {
    grad.addColorStop(stops[i][0], stops[i][1]);
  }
  octx.fillStyle = grad;
  if (clipCircle) {
    octx.beginPath();
    octx.arc(clipCircle.cx, clipCircle.cy, clipCircle.r, 0, Math.PI * 2);
    octx.fill();
  } else {
    octx.fillRect(0, 0, canvas.width, canvas.height);
  }
  return {
    canvas,
    width: canvas.width,
    height: canvas.height,
    _packKey: 'ui_stamps',
  };
}

function createIncrementalRasterJob(packKey, cacheKey, fullKey, rleFrame, palette, cellW, cellH, priority = 1, opts = {}) {
  const isHeroPack = packKey === 'core_heroes';
  const isBossPack = typeof packKey === 'string' && packKey.startsWith('boss_');
  const dpr = opts.dpr || ((isHeroPack || isBossPack) ? 2 : 1.5);
  const bodyOcclusion = resolveDefaultBodyOcclusion(packKey, cacheKey, opts);
  const useSilhouetteOpaque = bodyOcclusion === 'silhouette_opaque';
  const underFill = useSilhouetteOpaque ? true : (typeof opts.underFill === 'boolean' ? opts.underFill : !(isHeroPack || isBossPack));
  const underFillAlpha = useSilhouetteOpaque
    ? 1.0
    : (Number.isFinite(Number(opts.underFillAlpha)) ? Number(opts.underFillAlpha) : 1.0);
  const foregroundMinLuma = Number.isFinite(Number(opts.foregroundMinLuma)) ? Number(opts.foregroundMinLuma) : (isHeroPack ? 114 : (isBossPack ? 76 : 0));
  return {
    packKey,
    cacheKey,
    fullKey,
    rleFrame,
    palette,
    cellW,
    cellH,
    priority,
    dpr,
    bodyOcclusion,
    underFill,
    underFillAlpha,
    foregroundMinLuma,
    defHash: opts.defHash || computeRleFrameDefinitionHash(rleFrame, palette, cellW, cellH, dpr, bodyOcclusion),
    initialized: false,
    decoded: null,
    silhouette: null,
    cropCols: 0,
    cropRows: 0,
    minCol: 0,
    minRow: 0,
    offsetX: 0,
    offsetY: 0,
    width: 0,
    height: 0,
    fullW: 0,
    fullH: 0,
    canvas: null,
    ctx: null,
    spanIndex: 0,
    lastHex: '',
  };
}

function stepIncrementalRasterJob(job, deadlineMs) {
  if (!job.initialized) {
    const decoded = decodeRleFrameToSpans(job.rleFrame, job.palette);
    job.decoded = decoded;
    job.fullW = decoded.cols * job.cellW;
    job.fullH = decoded.rows * job.cellH;
    job.initialized = true;
    job._pendingCanvasSetup = true;
    if (decoded.spans.length > 0 && typeof document !== 'undefined' && typeof performance !== 'undefined' && performance.now() >= deadlineMs) {
      // Canvas/font setup deferred to next frame slice so we never exceed <= 2ms budget
      return { done: false, result: null };
    }
  }
  if (job._pendingCanvasSetup) {
    job._pendingCanvasSetup = false;
    const decoded = job.decoded;

    if (decoded.spans.length === 0 || typeof document === 'undefined') {
      let minCol = decoded.cols;
      let maxCol = 0;
      let minRow = decoded.rows;
      let maxRow = 0;
      for (let i = 0; i < decoded.spans.length; i++) {
        const sp = decoded.spans[i];
        if (sp.y < minRow) minRow = sp.y;
        if (sp.y > maxRow) maxRow = sp.y;
        if (sp.x < minCol) minCol = sp.x;
        const endCol = sp.x + sp.text.length - 1;
        if (endCol > maxCol) maxCol = endCol;
      }
      if (decoded.spans.length > 0) {
        minCol = Math.max(0, minCol - 1);
        minRow = Math.max(0, minRow - 1);
        maxCol = Math.min(decoded.cols - 1, maxCol + 1);
        maxRow = Math.min(decoded.rows - 1, maxRow + 1);
        job.offsetX = minCol * job.cellW;
        job.offsetY = minRow * job.cellH;
        job.width = Math.max(1, maxCol - minCol + 1) * job.cellW;
        job.height = Math.max(1, maxRow - minRow + 1) * job.cellH;
      }
      return {
        done: true,
        result: {
          canvas: null,
          cols: decoded.cols,
          rows: decoded.rows,
          fullW: job.fullW,
          fullH: job.fullH,
          offsetX: job.offsetX,
          offsetY: job.offsetY,
          width: job.width,
          height: job.height,
          sockets: decoded.sockets,
          _packKey: job.packKey,
          _cacheKey: job.cacheKey,
          bodyOcclusion: job.bodyOcclusion,
        },
      };
    }

    let minCol = decoded.cols;
    let maxCol = 0;
    let minRow = decoded.rows;
    let maxRow = 0;
    for (let i = 0; i < decoded.spans.length; i++) {
      const sp = decoded.spans[i];
      if (sp.y < minRow) minRow = sp.y;
      if (sp.y > maxRow) maxRow = sp.y;
      if (sp.x < minCol) minCol = sp.x;
      const endCol = sp.x + sp.text.length - 1;
      if (endCol > maxCol) maxCol = endCol;
    }
    job.minCol = Math.max(0, minCol - 1);
    job.minRow = Math.max(0, minRow - 1);
    const maxC = Math.min(decoded.cols - 1, maxCol + 1);
    const maxR = Math.min(decoded.rows - 1, maxRow + 1);
    job.cropCols = Math.max(1, maxC - job.minCol + 1);
    job.cropRows = Math.max(1, maxR - job.minRow + 1);
    job.rawMaxRow = maxRow;
    const gaCell = decoded.sockets?.GROUND_ANCHOR?.cell;
    job.feetCol = Array.isArray(gaCell) ? Number(gaCell[0]) : decoded.cols * 0.5;
    job.feetRow = Array.isArray(gaCell) ? Number(gaCell[1]) : maxRow;
    job.offsetX = job.minCol * job.cellW;
    job.offsetY = job.minRow * job.cellH;
    job.width = job.cropCols * job.cellW;
    job.height = job.cropRows * job.cellH;

    const pxW = Math.max(4, Math.ceil(job.width * job.dpr));
    const pxH = Math.max(4, Math.ceil(job.height * job.dpr));
    job.canvas = document.createElement('canvas');
    job.canvas.width = pxW;
    job.canvas.height = pxH;
    job.ctx = job.canvas.getContext('2d');
    if (job.ctx) {
      job.ctx.save();
      if ('imageSmoothingEnabled' in job.ctx) job.ctx.imageSmoothingEnabled = false;
      job._canBlitAtlas = typeof job.ctx.drawImage === 'function';
      job._tilePxW = Math.max(2, Math.round(job.cellW * job.dpr));
      job._tilePxH = Math.max(2, Math.round(job.cellH * job.dpr));
      if (!job._canBlitAtlas) {
        if (typeof job.ctx.scale === 'function') job.ctx.scale(job.dpr, job.dpr);
        const fontPx = Math.max(3, Math.round(job.cellH * 1.04));
        job.ctx.font = `700 ${fontPx}px "JetBrains Mono", Consolas, monospace`;
        job.ctx.textBaseline = 'top';
        job.ctx.textAlign = 'left';
      }
      if (job.bodyOcclusion === 'silhouette_opaque') {
        job.silhouette = buildSilhouetteOcclusionMask(decoded, job.minCol, job.minRow, job.cropCols, job.cropRows);
        if (typeof job.ctx.fillRect === 'function') {
          job._silEnclosed = computeEnclosedInteriorHoleMask(job.silhouette.occ, job.cropCols, job.cropRows).enclosed;
          job._silFillW = job._canBlitAtlas ? (job._tilePxW + 1) : (job.cellW + 0.5);
          job._silFillH = job._canBlitAtlas ? (job._tilePxH + 1) : (job.cellH + 0.5);
          job._silRow = 0;
          job._pendingSilhouette = true;
        }
      }
    }
    if (decoded.spans.length > 8 && typeof performance !== 'undefined' && performance.now() >= deadlineMs) {
      return { done: false, result: null };
    }
  }

  if (job._pendingSilhouette && job.silhouette && job.ctx && typeof job.ctx.fillRect === 'function') {
    const { occ, mask, cellHex } = job.silhouette;
    const enclosed = job._silEnclosed;
    const fillW = job._silFillW;
    const fillH = job._silFillH;
    const startRow = job._silRow || 0;
    const inkW = fillW + 2;
    const inkH = fillH + 2;
    const inkOff = job._canBlitAtlas ? 1 : 1;
    for (let ly = startRow; ly < job.cropRows; ly++) {
      if (ly > startRow && (ly & 3) === 0 && typeof performance !== 'undefined' && performance.now() >= deadlineMs) {
        job._silRow = ly;
        return { done: false, result: null };
      }
      const drawY = job._canBlitAtlas ? Math.round(ly * job.cellH * job.dpr) : (ly * job.cellH);
      const rowOff = ly * job.cropCols;
      for (let lx = 0; lx < job.cropCols; lx++) {
        const idx = rowOff + lx;
        const m = mask[idx];
        const isEnclosedHole = enclosed[idx] === 1;
        if (m !== 1 && m !== 2 && m !== 3 && !isEnclosedHole) continue;
        if (m === 3) {
          const orthoCount =
            (ly > 0 ? occ[idx - job.cropCols] : 0) +
            (ly + 1 < job.cropRows ? occ[idx + job.cropCols] : 0) +
            (lx > 0 ? occ[idx - 1] : 0) +
            (lx + 1 < job.cropCols ? occ[idx + 1] : 0);
          if (orthoCount === 0) continue;
        }
        const drawX = job._canBlitAtlas ? Math.round(lx * job.cellW * job.dpr) : (lx * job.cellW);
        // Subpass 1A: Crisp 1-2px dark exterior ink rim (#03060a) on boundary cells only
        const isBoundary =
          ly === 0 || ly + 1 >= job.cropRows || lx === 0 || lx + 1 >= job.cropCols ||
          occ[idx - job.cropCols] === 0 || occ[idx + job.cropCols] === 0 ||
          occ[idx - 1] === 0 || occ[idx + 1] === 0;
        if (isBoundary) {
          job.ctx.fillStyle = '#03060a';
          job.ctx.fillRect(drawX - inkOff, drawY - inkOff, inkW, inkH);
        }
        const sampleHex = cellHex[idx]
          || (ly > 0 ? cellHex[idx - job.cropCols] : null)
          || (lx > 0 ? cellHex[idx - 1] : null)
          || (ly + 1 < job.cropRows ? cellHex[idx + job.cropCols] : null)
          || (lx + 1 < job.cropCols ? cellHex[idx + 1] : null)
          || '#475569';
        // Subpass 1B: Opaque shadow-tinted backing (#060a12, alpha 0.94..0.98)
        job.ctx.fillStyle = deriveActorOpaqueUnderlayStyle(sampleHex, 0.96);
        job.ctx.fillRect(drawX, drawY, fillW, fillH);
      }
    }
    job._pendingSilhouette = false;
  }

  const spans = job.decoded.spans;
  const ctx = job.ctx;
  if (ctx) {
    // Glyph-bounded micro-slices guarantee every step stays well inside <= 2.0ms bake budget
    const MAX_GLYPHS_PER_CHECK = 8;
    let glyphsDrawn = 0;
    const rowDenom = Math.max(1, (job.cropRows || job.decoded.rows || 1) - 1);
    while (job.spanIndex < spans.length) {
      const sp = spans[job.spanIndex];
      const ly = sp.y - job.minRow;
      const baseY = ly * job.cellH;
      const drawY = Math.round(baseY * job.dpr);
      const txt = sp.text;
      const relRow = Math.max(0, Math.min(1, ly / rowDenom));
      const rowBand = relRow < 0.34 ? 't' : (relRow > 0.68 ? 'b' : 'm');
      if (job._canBlitAtlas) {
        const defaultUnderFill = job.underFill !== false;
        const silMask = job.silhouette?.mask || null;
        const silCols = job.cropCols || 1;
        for (let k = 0; k < txt.length; k++) {
          const ch = txt[k];
          if (ch === ' ') continue;
          const lx = sp.x - job.minCol + k;
          const cellUseUnderFill = silMask ? (silMask[ly * silCols + lx] === 1) : defaultUnderFill;
          const tile = getCachedGlyphAtlasTile(ch, sp.hex, job._tilePxW, job._tilePxH, cellUseUnderFill, rowBand, job.underFillAlpha ?? 1.0, job.foregroundMinLuma ?? 0);
          const drawX = Math.round(lx * job.cellW * job.dpr);
          if (tile) ctx.drawImage(tile, drawX, drawY);
        }
      } else {
        if (sp.hex !== job.lastHex) {
          ctx.fillStyle = job.underFill === false ? liftForegroundAsciiHex(sp.hex, job.foregroundMinLuma || 72) : sp.hex;
          job.lastHex = sp.hex;
        }
        for (let k = 0; k < txt.length; k++) {
          ctx.fillText(txt[k], (sp.x - job.minCol + k) * job.cellW, baseY);
        }
      }
      glyphsDrawn += txt.length;
      job.spanIndex++;
      if (glyphsDrawn >= MAX_GLYPHS_PER_CHECK) {
        glyphsDrawn = 0;
        if (job.spanIndex < spans.length && typeof performance !== 'undefined' && performance.now() >= deadlineMs) {
          return { done: false, result: null };
        }
      }
    }
    ctx.restore();
  }

  return {
    done: true,
    result: {
      canvas: job.canvas,
      cols: job.decoded.cols,
      rows: job.decoded.rows,
      fullW: job.fullW,
      fullH: job.fullH,
      offsetX: job.offsetX,
      offsetY: job.offsetY,
      width: job.width,
      height: job.height,
      feetCol: job.feetCol,
      feetRow: job.feetRow,
      rawMaxRow: job.rawMaxRow,
      sockets: job.decoded.sockets,
      bodyOcclusion: job.bodyOcclusion,
      _packKey: job.packKey,
      _cacheKey: job.cacheKey,
      _cellW: job.cellW,
      _cellH: job.cellH,
      _defHash: job.defHash,
    },
  };
}

class PersistentStampStore {
  constructor(dbName = 'KIZUNA_STAMP_CACHE_V1', storeName = 'stamps') {
    this.dbName = dbName;
    this.storeName = storeName;
    this.memIndex = new Map();
    this._dbPromise = null;
    this.stats = { persistentHits: 0, persistentWrites: 0, persistentInvalidations: 0 };
  }

  _openDb() {
    if (this._dbPromise) return this._dbPromise;
    if (typeof indexedDB === 'undefined') {
      this._dbPromise = Promise.resolve(null);
      return this._dbPromise;
    }
    this._dbPromise = new Promise((resolve) => {
      try {
        const req = indexedDB.open(this.dbName, 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(this.storeName)) {
            db.createObjectStore(this.storeName, { keyPath: 'key' });
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
    return this._dbPromise;
  }

  async getRecord(key, expectedHash) {
    const mem = this.memIndex.get(key);
    if (mem) {
      if (mem.hash === expectedHash) {
        this.stats.persistentHits++;
        return mem;
      }
      this.memIndex.delete(key);
      this.stats.persistentInvalidations++;
    }
    const db = await this._openDb();
    if (!db) return null;
    const rec = await new Promise((resolve) => {
      try {
        const tx = db.transaction(this.storeName, 'readonly');
        const req = tx.objectStore(this.storeName).get(key);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
    if (!rec) return null;
    if (rec.hash !== expectedHash) {
      this.stats.persistentInvalidations++;
      this.deleteRecord(key);
      return null;
    }
    this.stats.persistentHits++;
    this.memIndex.set(key, rec);
    return rec;
  }

  async putRecord(key, hash, entry) {
    if (!entry) return false;
    const payload = {
      key,
      hash,
      cols: entry.cols,
      rows: entry.rows,
      fullW: entry.fullW,
      fullH: entry.fullH,
      offsetX: entry.offsetX,
      offsetY: entry.offsetY,
      width: entry.width,
      height: entry.height,
      feetCol: entry.feetCol,
      feetRow: entry.feetRow,
      rawMaxRow: entry.rawMaxRow,
      sockets: entry.sockets || null,
      _packKey: entry._packKey,
      _cacheKey: entry._cacheKey,
      _effectKind: entry._effectKind || null,
      blob: null,
    };
    if (entry.canvas && typeof entry.canvas.toBlob === 'function') {
      payload.blob = await new Promise((resolve) => {
        try {
          entry.canvas.toBlob((b) => resolve(b || null), 'image/png');
        } catch {
          resolve(null);
        }
      });
    }
    this.memIndex.set(key, payload);
    this.stats.persistentWrites++;
    if (!payload.blob) return true;
    const db = await this._openDb();
    if (!db) return true;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(this.storeName, 'readwrite');
        tx.objectStore(this.storeName).put(payload);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch {
        resolve(false);
      }
    });
  }

  async deleteRecord(key) {
    this.memIndex.delete(key);
    const db = await this._openDb();
    if (!db) return;
    try {
      const tx = db.transaction(this.storeName, 'readwrite');
      tx.objectStore(this.storeName).delete(key);
    } catch {}
  }
}

export class KpackStreamer {
  constructor(baseUrl = '/models/pack', maxBitmaps = 128, maxBossPacks = 2, maxBitmapBytes = 48 * 1024 * 1024) {
    this.baseUrl = baseUrl.replace(/\/$/, '');
    this.maxBitmaps = Math.max(16, Number(maxBitmaps) || 128);
    this.maxBossPacks = Math.max(2, Number(maxBossPacks) || 2);
    this.maxBitmapBytes = Math.max(4 * 1024 * 1024, Number(maxBitmapBytes) || (48 * 1024 * 1024));
    this.currentBitmapBytes = 0;
    this.telemetry = {
      cacheHits: 0,
      cacheMisses: 0,
      evictions: 0,
      fallbackHits: 0,
      maxObservedFlushMs: 0,
      maxObservedSyncRasterMs: 0,
      hydrationsFromPersistent: 0,
      workerDecodes: 0,
      mainThreadDecodes: 0,
      lastDecodeMs: 0,
    };
    this._decodeWorker = null;
    this._decodeWorkerDisabled = false;
    this._decodeReqSeq = 0;
    this._decodePending = new Map();
    this.manifest = null;
    this.rawPacks = new Map();
    // Split caches: base RLE frames, derived effect stamps (flash/corpse), and UI/FX stamps
    this.frameCache = new Map();
    this.effectCache = new Map();
    this.stampCache = new Map();
    this._lruCategory = new Map();
    this.inflight = new Map();
    this.pinnedKeys = new Set(['core_heroes', 'core_mobs', 'core_items', 'core_insects', 'core_secrets']);
    this.persistentStore = new PersistentStampStore();
    this._hydratingKeys = new Set();
    this._hydrateQueue = [];
    this._hydratingActive = false;
    // Bounded priority queue for time-sliced idle RLE rasterization (hard <= 2.0ms bake budget)
    this.rasterQueue = new Map();
    this.maxRasterQueue = 64;
    this.defaultFrameBudgetMs = 1.8;
    this.maxFrameBudgetMs = 2.0;
    this.maxSyncRasterMsPerFrame = 1.5;
    this.maxSyncRastersPerFrame = 1;
    this._frameSyncRasterCount = 0;
    this._frameSyncRasterMs = 0;
    this._idleScheduled = false;
    this.backgroundPersistenceAllowed = true;
    this._pendingPersistQueue = [];
    this._persistDrainScheduled = false;
    this.displayDpr = 1.5;
  }

  setDisplayDpr(nextDpr) {
    const clamped = Math.max(1, Math.min(2, Number(nextDpr) || 1));
    if (Math.abs(clamped - this.displayDpr) < 0.08) return false;
    this.displayDpr = clamped;
    for (const fullKey of Array.from(this._lruCategory.keys())) {
      const cat = this._lruCategory.get(fullKey);
      if (cat === 'frame' || cat === 'effect') {
        this._deleteCachedEntry(fullKey, true);
      }
    }
    for (const job of this.rasterQueue.values()) {
      if (job?.canvas) {
        job.canvas.width = 0;
        job.canvas.height = 0;
      }
    }
    this.rasterQueue.clear();
    return true;
  }

  get bitmapCache() {
    // Compatibility read-only combined size helper if inspected externally
    return this._lruCategory;
  }

  setBackgroundPersistenceAllowed(allowed) {
    this.backgroundPersistenceAllowed = Boolean(allowed);
    if (this.backgroundPersistenceAllowed) {
      if (this._pendingPersistQueue.length > 0) this._schedulePersistDrain();
      if (this.rasterQueue.size > 0) this._scheduleIdleDrain();
    }
  }

  beginFrame() {
    this._frameSyncRasterCount = 0;
    this._frameSyncRasterMs = 0;
  }

  _cacheForCategory(category) {
    if (category === 'effect') return this.effectCache;
    if (category === 'stamp') return this.stampCache;
    return this.frameCache;
  }

  _getCachedEntry(fullKey) {
    const cat = this._lruCategory.get(fullKey);
    if (!cat) return null;
    const map = this._cacheForCategory(cat);
    const entry = map.get(fullKey);
    if (!entry) {
      this._lruCategory.delete(fullKey);
      return null;
    }
    this._lruCategory.delete(fullKey);
    this._lruCategory.set(fullKey, cat);
    map.delete(fullKey);
    map.set(fullKey, entry);
    return entry;
  }

  _hasCachedEntry(fullKey) {
    return this._lruCategory.has(fullKey);
  }

  _deleteCachedEntry(fullKey, zeroCanvas = true) {
    const cat = this._lruCategory.get(fullKey);
    if (!cat) return false;
    const map = this._cacheForCategory(cat);
    const entry = map.get(fullKey);
    if (entry) {
      this.currentBitmapBytes = Math.max(0, this.currentBitmapBytes - this._estimateBitmapBytes(entry));
      if (zeroCanvas && entry.canvas) {
        entry.canvas.width = 0;
        entry.canvas.height = 0;
      }
      map.delete(fullKey);
    }
    this._lruCategory.delete(fullKey);
    return true;
  }

  _estimateBitmapBytes(entry) {
    if (!entry) return 0;
    if (typeof entry._byteSize === 'number' && entry._byteSize >= 0) return entry._byteSize;
    const w = entry.canvas?.width || 0;
    const h = entry.canvas?.height || 0;
    const bytes = w > 0 && h > 0 ? w * h * 4 : 0;
    entry._byteSize = bytes;
    return bytes;
  }

  _insertBitmapLru(fullKey, entry, category = null) {
    const cat = category || (entry?._effectKind ? 'effect' : (entry?._packKey === 'ui_stamps' ? 'stamp' : 'frame'));
    const entryBytes = this._estimateBitmapBytes(entry);
    if (this._lruCategory.has(fullKey)) {
      this._deleteCachedEntry(fullKey, false);
    }
    while (
      this._lruCategory.size >= this.maxBitmaps ||
      (this.currentBitmapBytes + entryBytes > this.maxBitmapBytes && this._lruCategory.size > 0)
    ) {
      const oldestKey = this._lruCategory.keys().next().value;
      if (oldestKey === undefined) break;
      this._deleteCachedEntry(oldestKey, true);
      this.telemetry.evictions++;
    }
    this._cacheForCategory(cat).set(fullKey, entry);
    this._lruCategory.set(fullKey, cat);
    this.currentBitmapBytes += entryBytes;
    return entry;
  }

  _purgeBitmapsForPack(packKey) {
    const prefix = `${packKey}:`;
    for (const fullKey of Array.from(this._lruCategory.keys())) {
      if (fullKey.startsWith(prefix)) {
        this._deleteCachedEntry(fullKey, true);
      }
    }
    for (const fullKey of Array.from(this.rasterQueue.keys())) {
      if (fullKey.startsWith(prefix)) {
        const job = this.rasterQueue.get(fullKey);
        if (job?.canvas) {
          job.canvas.width = 0;
          job.canvas.height = 0;
        }
        this.rasterQueue.delete(fullKey);
      }
    }
  }

  _evictOldestNonPinnedPackIfNeeded(incomingKey) {
    if (this.pinnedKeys.has(incomingKey)) return;
    const nonPinned = [];
    for (const key of this.rawPacks.keys()) {
      if (!this.pinnedKeys.has(key) && key !== incomingKey) nonPinned.push(key);
    }
    while (nonPinned.length >= this.maxBossPacks) {
      const oldest = nonPinned.shift();
      if (!oldest) break;
      this.rawPacks.delete(oldest);
      this._purgeBitmapsForPack(oldest);
    }
  }

  _scheduleIdleDrain() {
    if (!this.backgroundPersistenceAllowed || this._idleScheduled || this.rasterQueue.size === 0) return;
    if (typeof window === 'undefined') return;
    this._idleScheduled = true;
    const runSlice = (deadline) => {
      this._idleScheduled = false;
      if (!this.backgroundPersistenceAllowed) return;
      const avail = deadline && typeof deadline.timeRemaining === 'function'
        ? Math.min(this.maxFrameBudgetMs, Math.max(0.5, deadline.timeRemaining() - 2.0))
        : this.defaultFrameBudgetMs;
      this.flushRasterQueue(avail);
      if (this.rasterQueue.size > 0 && this.backgroundPersistenceAllowed) this._scheduleIdleDrain();
    };
    if (typeof window.requestIdleCallback === 'function') {
      window.requestIdleCallback(runSlice, { timeout: 60 });
    } else {
      setTimeout(() => runSlice(null), 16);
    }
  }

  _schedulePersistDrain() {
    if (this._persistDrainScheduled || !this.backgroundPersistenceAllowed || this._pendingPersistQueue.length === 0) return;
    if (typeof window === 'undefined') return;
    this._persistDrainScheduled = true;
    setTimeout(() => {
      this._persistDrainScheduled = false;
      if (!this.backgroundPersistenceAllowed || this._pendingPersistQueue.length === 0) return;
      const next = this._pendingPersistQueue.shift();
      if (next && next.entry && next.entry._defHash && next.entry.canvas) {
        this.persistentStore.putRecord(next.fullKey, next.entry._defHash, next.entry).catch(() => {});
      }
      if (this._pendingPersistQueue.length > 0 && this.backgroundPersistenceAllowed) {
        this._schedulePersistDrain();
      }
    }, 110);
  }

  _persistBakedStampAsync(fullKey, entry) {
    if (!entry || !entry._defHash || !entry.canvas || typeof window === 'undefined') return;
    if (this._pendingPersistQueue.length >= 64) this._pendingPersistQueue.shift();
    this._pendingPersistQueue.push({ fullKey, entry });
    if (this.backgroundPersistenceAllowed) this._schedulePersistDrain();
  }

  _enqueuePersistentHydration(fullKey, defHash, category = 'frame') {
    if (this._hasCachedEntry(fullKey) || this._hydratingKeys.has(fullKey)) return;
    this._hydratingKeys.add(fullKey);
    if (this._hydrateQueue.length >= 64) {
      const dropped = this._hydrateQueue.shift();
      if (dropped) this._hydratingKeys.delete(dropped.fullKey);
    }
    this._hydrateQueue.push({ fullKey, defHash, category });
    this._drainNextHydration();
  }

  async _drainNextHydration() {
    if (this._hydratingActive || this._hydrateQueue.length === 0) return;
    this._hydratingActive = true;
    try {
      while (this._hydrateQueue.length > 0) {
        const next = this._hydrateQueue.shift();
        if (!next) continue;
        await this._tryHydrateFromPersistentStore(next.fullKey, next.defHash, next.category);
      }
    } finally {
      this._hydratingActive = false;
    }
  }

  async _tryHydrateFromPersistentStore(fullKey, defHash, category = 'frame') {
    if (this._hasCachedEntry(fullKey)) {
      this._hydratingKeys.delete(fullKey);
      return false;
    }
    try {
      const rec = await this.persistentStore.getRecord(fullKey, defHash);
      if (!rec || !rec.blob || typeof document === 'undefined' || typeof createImageBitmap !== 'function') return false;
      const imgBmp = await createImageBitmap(rec.blob);
      const c = document.createElement('canvas');
      c.width = imgBmp.width;
      c.height = imgBmp.height;
      const octx = c.getContext('2d');
      if (octx) octx.drawImage(imgBmp, 0, 0);
      imgBmp.close?.();
      const hydrated = {
        canvas: c,
        cols: rec.cols,
        rows: rec.rows,
        fullW: rec.fullW,
        fullH: rec.fullH,
        offsetX: rec.offsetX,
        offsetY: rec.offsetY,
        width: rec.width,
        height: rec.height,
        feetCol: rec.feetCol,
        feetRow: rec.feetRow,
        rawMaxRow: rec.rawMaxRow,
        sockets: rec.sockets,
        _packKey: rec._packKey,
        _cacheKey: rec._cacheKey,
        _effectKind: rec._effectKind || undefined,
        _defHash: rec.hash,
      };
      this.rasterQueue.delete(fullKey);
      this._insertBitmapLru(fullKey, hydrated, category);
      this.telemetry.hydrationsFromPersistent++;
      return true;
    } catch {
      return false;
    } finally {
      this._hydratingKeys.delete(fullKey);
    }
  }

  enqueueFrameRaster(packKey, cacheKey, rleFrame, palette, cellW = 2.6, cellH = 4.05, priority = 1, opts = {}) {
    if (!rleFrame) return;
    const isHeroPack = packKey === 'core_heroes';
    const isBossPack = typeof packKey === 'string' && packKey.startsWith('boss_');
    const fullKey = `${packKey}:${cacheKey}`;
    const dpr = Math.max(1, Math.min(2, Number(opts.dpr) || ((isHeroPack || isBossPack) ? 2 : (this.displayDpr || 1.5))));
    const bodyOcclusion = resolveDefaultBodyOcclusion(packKey, cacheKey, opts);
    const useSilhouetteOpaque = bodyOcclusion === 'silhouette_opaque';
    const underFill = useSilhouetteOpaque ? true : (typeof opts.underFill === 'boolean' ? opts.underFill : !(isHeroPack || isBossPack));
    const underFillAlpha = useSilhouetteOpaque
      ? 1.0
      : (Number.isFinite(Number(opts.underFillAlpha)) ? Number(opts.underFillAlpha) : 1.0);
    const foregroundMinLuma = Number.isFinite(Number(opts.foregroundMinLuma)) ? Number(opts.foregroundMinLuma) : (isHeroPack ? 114 : (isBossPack ? 76 : 0));
    const defHash = computeRleFrameDefinitionHash(rleFrame, palette, cellW, cellH, dpr, bodyOcclusion);
    const cached = this._getCachedEntry(fullKey);
    if (cached && cached._defHash === defHash) return;
    if (cached && cached._defHash !== defHash) {
      this._deleteCachedEntry(fullKey, true);
    }
    const existing = this.rasterQueue.get(fullKey);
    if (existing) {
      if (existing.defHash !== defHash) {
        if (existing.canvas) { existing.canvas.width = 0; existing.canvas.height = 0; }
        this.rasterQueue.delete(fullKey);
      } else {
        if (priority > existing.priority) existing.priority = priority;
        return;
      }
    }
    if (this.rasterQueue.size >= this.maxRasterQueue) {
      let dropKey = null;
      let lowestPri = Infinity;
      for (const [k, j] of this.rasterQueue.entries()) {
        if (j.priority < lowestPri) {
          lowestPri = j.priority;
          dropKey = k;
        }
      }
      if (dropKey !== null && lowestPri <= priority) {
        const dropped = this.rasterQueue.get(dropKey);
        if (dropped?.canvas) { dropped.canvas.width = 0; dropped.canvas.height = 0; }
        this.rasterQueue.delete(dropKey);
      } else {
        return;
      }
    }
    const job = createIncrementalRasterJob(packKey, cacheKey, fullKey, rleFrame, palette, cellW, cellH, priority, { dpr, bodyOcclusion, underFill, underFillAlpha, foregroundMinLuma, defHash });
    this.rasterQueue.set(fullKey, job);
    // Attempt serialized non-blocking IDB restore first if indexedDB exists
    if (typeof indexedDB !== 'undefined') {
      this._enqueuePersistentHydration(fullKey, defHash, 'frame');
    }
    this._scheduleIdleDrain();
  }

  flushRasterQueue(budgetMs = 2.0, maxUploadsPerFrame = 2) {
    if (this.rasterQueue.size === 0) return 0;
    const capMs = Math.max(0.25, Math.min(this.maxFrameBudgetMs, Number(budgetMs) || this.defaultFrameBudgetMs));
    const maxJobs = Math.max(1, Math.min(4, Math.floor(Number(maxUploadsPerFrame) || 2)));
    const t0 = typeof performance !== 'undefined' ? performance.now() : 0;
    const deadlineMs = t0 + capMs;
    let completedCount = 0;

    while (
      this.rasterQueue.size > 0 &&
      completedCount < maxJobs &&
      (typeof performance === 'undefined' || performance.now() < deadlineMs)
    ) {
      let bestKey = null;
      let bestJob = null;
      for (const [k, job] of this.rasterQueue.entries()) {
        if (!bestJob) {
          bestKey = k;
          bestJob = job;
          continue;
        }
        if (job.priority > bestJob.priority) {
          bestKey = k;
          bestJob = job;
        } else if (job.priority === bestJob.priority && job.initialized && !bestJob.initialized) {
          bestKey = k;
          bestJob = job;
        }
      }
      if (!bestJob) break;
      if (!bestJob.initialized && typeof performance !== 'undefined' && performance.now() > deadlineMs - 0.5) {
        break;
      }

      const existing = this._getCachedEntry(bestKey);
      if (existing && existing._defHash === bestJob.defHash) {
        this.rasterQueue.delete(bestKey);
        continue;
      }

      const step = stepIncrementalRasterJob(bestJob, deadlineMs);
      if (step.done) {
        this.rasterQueue.delete(bestKey);
        if (step.result) {
          this._insertBitmapLru(bestKey, step.result, 'frame');
          this._persistBakedStampAsync(bestKey, step.result);
          completedCount++;
          if (typeof performance !== 'undefined' && (performance.now() - t0) >= capMs * 0.65) {
            break;
          }
        }
      } else {
        break;
      }
    }
    if (typeof performance !== 'undefined') {
      const elapsed = performance.now() - t0;
      if (elapsed > this.telemetry.maxObservedFlushMs) this.telemetry.maxObservedFlushMs = Number(elapsed.toFixed(2));
    }
    return completedCount;
  }

  _findNearestCachedFallback(packKey, cacheKey, fallbackCacheKeys = []) {
    const parts = String(cacheKey || '').split(':');
    const entityId = parts[0] || '';
    const attackOrPose = parts[1] || '';
    const dir = parts[2] || '';
    const entityPrefix = entityId ? `${packKey}:${entityId}:` : `${packKey}:`;

    for (let i = 0; i < fallbackCacheKeys.length; i++) {
      const rawFk = String(fallbackCacheKeys[i] || '');
      if (!rawFk) continue;
      const fk = `${packKey}:${rawFk}`;
      if (entityId && !fk.startsWith(entityPrefix)) continue;
      const hit = this.frameCache.get(fk);
      if (hit && hit.canvas && !hit._effectKind) return hit;
    }

    const candidatePrefixes = [];
    if (entityId && attackOrPose && dir) {
      candidatePrefixes.push(`${packKey}:${entityId}:${attackOrPose}:${dir}:`);
    }
    if (entityId && attackOrPose) {
      candidatePrefixes.push(`${packKey}:${entityId}:${attackOrPose}:`);
    }
    if (entityId && entityId !== 'bproj' && dir) {
      candidatePrefixes.push(`${packKey}:${entityId}:neutral:${dir}`);
    }
    if (entityId && entityId !== 'bproj') {
      candidatePrefixes.push(`${packKey}:${entityId}:neutral:`);
    }

    for (let p = 0; p < candidatePrefixes.length; p++) {
      const pref = candidatePrefixes[p];
      let latestMatch = null;
      for (const [k, val] of this.frameCache.entries()) {
        if (k.startsWith(pref) && val?.canvas && !val._effectKind) {
          latestMatch = val;
        }
      }
      if (latestMatch) return latestMatch;
    }
    return null;
  }

  requestFrameBitmap(packKey, cacheKey, rleFrame, palette, cellW = 2.6, cellH = 4.05, fallbackCacheKeys = [], priority = 2, opts = {}) {
    const fullKey = `${packKey}:${cacheKey}`;
    const existing = this._getCachedEntry(fullKey);
    if (existing) {
      this.telemetry.cacheHits++;
      return existing;
    }
    this.telemetry.cacheMisses++;
    if (!rleFrame) return null;

    this.enqueueFrameRaster(packKey, cacheKey, rleFrame, palette, cellW, cellH, priority, opts || {});
    const fb = this._findNearestCachedFallback(packKey, cacheKey, fallbackCacheKeys);
    if (fb) this.telemetry.fallbackHits++;
    return fb;
  }

  requestProjectileBitmap(packKey, cacheKey, rleFrame, palette, cellW = 1.65, cellH = 2.55, fallbackCacheKeys = [], priority = 3, opts = {}) {
    const fullKey = `${packKey}:${cacheKey}`;
    const existing = this._getCachedEntry(fullKey);
    if (existing) {
      this.telemetry.cacheHits++;
      return existing;
    }
    this.telemetry.cacheMisses++;
    if (!rleFrame) return null;

    const cols = Number(rleFrame.c) || 0;
    const rows = Number(rleFrame.r) || 0;
    const rowEntries = Array.isArray(rleFrame.rows) ? rleFrame.rows.length : 0;
    const allowSync = opts?.allowSync !== false;
    // Strict <= 1.5ms sync budget guard: only ultra-tiny sprites rasterize inline if prewarm missed them
    const canSyncNow = (
      allowSync &&
      cols > 0 && rows > 0 && rowEntries > 0 && rowEntries <= 20 && rows <= 40 && cols <= 64 &&
      this._frameSyncRasterCount < this.maxSyncRastersPerFrame &&
      this._frameSyncRasterMs < this.maxSyncRasterMsPerFrame
    );
    if (canSyncNow) {
      const t0 = typeof performance !== 'undefined' ? performance.now() : 0;
      const dpr = 2.0;
      const raster = rasterizeRleFrameToCanvas(rleFrame, palette, cellW, cellH, {
        dpr,
        bodyOcclusion: 'none',
        underFill: false,
        foregroundMinLuma: 84,
        contrastOutline: false,
        minFontPx: 3.0,
      });
      const dt = typeof performance !== 'undefined' ? (performance.now() - t0) : 0;
      this._frameSyncRasterCount++;
      this._frameSyncRasterMs += dt;
      if (dt > this.telemetry.maxObservedSyncRasterMs) this.telemetry.maxObservedSyncRasterMs = Number(dt.toFixed(2));
      raster._packKey = packKey;
      raster._cacheKey = cacheKey;
      raster._defHash = computeRleFrameDefinitionHash(rleFrame, palette, cellW, cellH, dpr, 'none');
      const inserted = this._insertBitmapLru(fullKey, raster, 'frame');
      this._persistBakedStampAsync(fullKey, inserted);
      return inserted;
    }

    this.enqueueFrameRaster(packKey, cacheKey, rleFrame, palette, cellW, cellH, priority, { dpr: 2.0, bodyOcclusion: 'none', underFill: false });
    const fb = this._findNearestCachedFallback(packKey, cacheKey, fallbackCacheKeys);
    if (fb) this.telemetry.fallbackHits++;
    return fb;
  }

  prewarmCoreItemsPack(data, opts = {}) {
    if (!data) return 0;
    const pal = data.palette || [];
    let queued = 0;
    const onlyWeaponKeys = Array.isArray(opts?.weaponKeys) && opts.weaponKeys.length > 0 ? new Set(opts.weaponKeys) : null;
    const onlySpellKeys = Array.isArray(opts?.spellKeys) && opts.spellKeys.length > 0 ? new Set(opts.spellKeys) : null;
    const MAX_PREWARM_ITEMS = 16;
    if (data.weaponProjectiles && typeof data.weaponProjectiles === 'object') {
      for (const [k, rle] of Object.entries(data.weaponProjectiles)) {
        if (queued >= MAX_PREWARM_ITEMS) break;
        if (onlyWeaponKeys && !onlyWeaponKeys.has(k)) continue;
        if (!rle || !rle.rows) continue;
        const { cellW, cellH } = resolveCanonicalProjectileCellMetrics(rle);
        this.enqueueFrameRaster('core_items', `proj:${k}`, rle, pal, cellW, cellH, 1, { dpr: 2.0 });
        queued++;
      }
    }
    if (data.specialSpells && typeof data.specialSpells === 'object') {
      for (const [k, sp] of Object.entries(data.specialSpells)) {
        if (queued >= MAX_PREWARM_ITEMS) break;
        if (onlySpellKeys && !onlySpellKeys.has(k)) continue;
        const rle = sp?.f0;
        if (!rle || !rle.rows) continue;
        const { cellW, cellH } = resolveCanonicalProjectileCellMetrics(rle);
        this.enqueueFrameRaster('core_items', `proj:${k}`, rle, pal, cellW, cellH, 1, { dpr: 2.0 });
        queued++;
      }
    }
    return queued;
  }

  prewarmHeroPackForLoadout(data, heroBase = 'sev', heroForm = 'base', cellW = 3.9, cellH = 6.0) {
    if (!data?.entities) return 0;
    const pal = data.palette || [];
    const baseKey = heroBase === 'sevf' ? 'hero_sevf' : 'hero_sev';
    const entity = data.entities[`${baseKey}_${heroForm}`] || data.entities[`${baseKey}_base`];
    if (!entity) return 0;
    let queued = 0;
    for (const pose of ['idle', 'walk', 'windup', 'active', 'dash', 'dead']) {
      for (const dir of ['S', 'SE', 'E', 'NE', 'N', 'NW', 'W', 'SW']) {
        const rle = entity.poses?.[pose]?.[dir] || (pose === 'idle' ? entity.dirs?.[dir] : null);
        if (!rle || !rle.rows) continue;
        this.enqueueFrameRaster('core_heroes', `${entity.id}:${pose}:${dir}`, rle, pal, cellW, cellH, pose === 'idle' ? 3 : 1, { bodyOcclusion: 'silhouette_opaque', foregroundMinLuma: 148, dpr: 2 });
        queued++;
      }
    }
    return queued;
  }

  prewarmMobsForWave(data, mobEntityIds = [], cellW = 2.6, cellH = 4.05) {
    if (!data?.entities || !Array.isArray(mobEntityIds)) return 0;
    const pal = data.palette || [];
    let queued = 0;
    const seen = new Set();
    for (const mobId of mobEntityIds) {
      if (!mobId || seen.has(mobId)) continue;
      seen.add(mobId);
      const ent = data.entities[mobId];
      if (!ent) continue;
      for (const dir of ['S', 'E', 'W', 'N']) {
        const rle = ent.poses?.idle?.[dir] || ent.dirs?.[dir];
        if (rle && rle.rows) {
          this.enqueueFrameRaster('core_mobs', `${ent.id}:idle:${dir}`, rle, pal, cellW, cellH, 2);
          queued++;
        }
      }
    }
    return queued;
  }

  prewarmBossPack(packKey, data, opts = {}) {
    if (!data || this.pinnedKeys.has(packKey)) return 0;
    const bossId = data.bossId || packKey.replace(/^boss_/, '');
    const pal = data.palette || [];
    const allowedSet = Array.isArray(opts?.allowedAttackIds) && opts.allowedAttackIds.length > 0
      ? new Set(opts.allowedAttackIds)
      : null;
    let queued = 0;
    const MAX_PREWARM_PER_BOSS = 28;

    // 1. Neutral poses (all available 8-direction / 4-direction facings)
    for (const dir of ['S', 'SE', 'E', 'NE', 'N', 'NW', 'W', 'SW']) {
      if (queued >= MAX_PREWARM_PER_BOSS) break;
      const rle = data.neutral?.[dir];
      if (rle) {
        this.enqueueFrameRaster(packKey, `${bossId}:neutral:${dir}`, rle, pal, 2.6, 4.05, 1, { bodyOcclusion: 'silhouette_opaque', foregroundMinLuma: 76, dpr: 2 });
        queued++;
      }
    }

    // 2. Deck-aware attack windup & peak release frames
    const attackSlotsToWarm = allowedSet
      ? ['A01', 'A02', 'A03', 'A04', 'A05', 'A06', 'A07'].filter((id) => allowedSet.has(id))
      : ['A01', 'A02'];
    for (const atkId of attackSlotsToWarm) {
      for (const dir of ['S', 'E']) {
        if (queued >= MAX_PREWARM_PER_BOSS) break;
        const frames = data.attacks?.[dir]?.[atkId];
        if (Array.isArray(frames) && frames[0]) {
          this.enqueueFrameRaster(packKey, `${bossId}:${atkId}:${dir}:0`, frames[0], pal, 2.6, 4.05, 1, { bodyOcclusion: 'silhouette_opaque', foregroundMinLuma: 76, dpr: 2 });
          queued++;
        }
        if (queued < MAX_PREWARM_PER_BOSS && Array.isArray(frames) && frames[8]) {
          this.enqueueFrameRaster(packKey, `${bossId}:${atkId}:${dir}:8`, frames[8], pal, 2.6, 4.05, 0, { bodyOcclusion: 'silhouette_opaque', foregroundMinLuma: 76, dpr: 2 });
          queued++;
        }
      }
    }

    // 3. Canonical projectile frames at Sandbox-parity cell metrics
    if (data.projectiles && typeof data.projectiles === 'object') {
      const pKeys = Object.keys(data.projectiles);
      for (let i = 0; i < pKeys.length && queued < MAX_PREWARM_PER_BOSS; i++) {
        const pk = pKeys[i];
        if (allowedSet) {
          const slotMatch = /^A0[1-7]_/.exec(pk);
          if (slotMatch && !allowedSet.has(slotMatch[0].slice(0, 3))) continue;
        }
        const rle = data.projectiles[pk];
        if (rle && rle.rows) {
          const { cellW, cellH } = resolveCanonicalProjectileCellMetrics(rle);
          this.enqueueFrameRaster(packKey, `bproj:${pk}`, rle, pal, cellW, cellH, 2, { dpr: 2.0 });
          queued++;
        }
      }
    }

    // 4. Projectile lifecycle stages (e.g. Frost F1_BOLT / F2_ORB formation, travel8dir, impact)
    if (data.projectileStages && typeof data.projectileStages === 'object') {
      for (const [pk, stages] of Object.entries(data.projectileStages)) {
        if (queued >= MAX_PREWARM_PER_BOSS) break;
        const samples = [
          { key: `bproj:${pk}:form:0`, rle: stages?.formation?.[0] },
          { key: `bproj:${pk}:8dir:E:0`, rle: stages?.travel8dir?.E?.[0] },
          { key: `bproj:${pk}:8dir:S:0`, rle: stages?.travel8dir?.S?.[0] },
          { key: `bproj:${pk}:travel:0`, rle: stages?.travel?.[0] },
          { key: `bproj:${pk}:frag:0`, rle: stages?.eightBlueFragments?.[0] },
        ];
        for (const s of samples) {
          if (queued >= MAX_PREWARM_PER_BOSS) break;
          if (!s.rle || !s.rle.rows) continue;
          const { cellW, cellH } = resolveCanonicalProjectileCellMetrics(s.rle);
          this.enqueueFrameRaster(packKey, s.key, s.rle, pal, cellW, cellH, 2, { dpr: 2.0 });
          queued++;
        }
      }
    }
    return queued;
  }

  async loadManifest() {
    if (this.manifest) return this.manifest;
    const res = await fetch(`${this.baseUrl}/pack_manifest.json`);
    if (!res.ok) throw new Error(`Failed to load kpack manifest (${res.status})`);
    this.manifest = await res.json();
    return this.manifest;
  }

  _ensureDecodeWorker() {
    if (this._decodeWorkerDisabled) return null;
    if (this._decodeWorker) return this._decodeWorker;
    if (typeof Worker !== 'function' || typeof window === 'undefined') return null;
    try {
      const worker = new Worker(new URL('./kpack_decode_worker.mjs', import.meta.url), { type: 'module' });
      worker.addEventListener('message', (event) => {
        const msg = event?.data;
        if (!msg || !this._decodePending.has(msg.id)) return;
        const entry = this._decodePending.get(msg.id);
        this._decodePending.delete(msg.id);
        if (msg.ok) {
          this.telemetry.workerDecodes++;
          this.telemetry.lastDecodeMs = Number(msg.elapsedMs) || 0;
          entry.resolve(msg.data);
        } else {
          entry.reject(new Error(msg.error || 'Worker decode failed'));
        }
      });
      worker.addEventListener('error', () => {
        this._decodeWorkerDisabled = true;
        for (const [, entry] of this._decodePending) {
          entry.reject(new Error('kpack decode worker errored'));
        }
        this._decodePending.clear();
        try { worker.terminate(); } catch {}
        this._decodeWorker = null;
      });
      this._decodeWorker = worker;
      return worker;
    } catch {
      this._decodeWorkerDisabled = true;
      return null;
    }
  }

  async _fetchAndParsePackJson(url) {
    const absUrl = (typeof location !== 'undefined' && url.startsWith('/'))
      ? `${location.origin}${url}`
      : url;
    const worker = this._ensureDecodeWorker();
    if (worker) {
      try {
        return await new Promise((resolve, reject) => {
          const id = ++this._decodeReqSeq;
          this._decodePending.set(id, { resolve, reject });
          worker.postMessage({ id, url: absUrl });
        });
      } catch {
        // Safe fallback to main-thread fetch+JSON parse when worker fails or is blocked
      }
    }
    const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Failed to load pack (${res.status}): ${url}`);
    const data = await res.json();
    this.telemetry.mainThreadDecodes++;
    this.telemetry.lastDecodeMs = (typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0;
    return data;
  }

  async loadPack(packKey, opts = {}) {
    if (this.rawPacks.has(packKey)) {
      const existing = this.rawPacks.get(packKey);
      this.rawPacks.delete(packKey);
      this.rawPacks.set(packKey, existing);
      if (Array.isArray(opts?.allowedAttackIds) && !this.pinnedKeys.has(packKey)) {
        this.prewarmBossPack(packKey, existing, opts);
      }
      return existing;
    }
    if (this.inflight.has(packKey)) return this.inflight.get(packKey);

    const p = (async () => {
      const data = await this._fetchAndParsePackJson(`${this.baseUrl}/${packKey}.kpack.json`);
      this._evictOldestNonPinnedPackIfNeeded(packKey);
      this.rawPacks.set(packKey, data);
      this.inflight.delete(packKey);
      if (packKey === 'core_items' && !opts?.skipAutoPrewarm) {
        this.prewarmCoreItemsPack(data, opts);
      } else if (!this.pinnedKeys.has(packKey) && !opts?.skipAutoPrewarm) {
        this.prewarmBossPack(packKey, data, opts);
      }
      return data;
    })().catch((err) => {
      this.inflight.delete(packKey);
      throw err;
    });

    this.inflight.set(packKey, p);
    return p;
  }

  getFrameBitmap(packKey, cacheKey, rleFrame, palette, cellW = 2.6, cellH = 4.05, opts = null) {
    const fullKey = `${packKey}:${cacheKey}`;
    const existing = this._getCachedEntry(fullKey);
    if (existing) {
      this.telemetry.cacheHits++;
      return existing;
    }
    this.telemetry.cacheMisses++;
    if (!rleFrame) return null;

    const isHeroPack = packKey === 'core_heroes';
    const isBossPack = typeof packKey === 'string' && packKey.startsWith('boss_');
    const dpr = Number(opts?.dpr) || ((isHeroPack || isBossPack) ? 2 : (this.displayDpr || 1.5));
    const bodyOcclusion = resolveDefaultBodyOcclusion(packKey, cacheKey, opts);
    const useSilhouetteOpaque = bodyOcclusion === 'silhouette_opaque';
    const underFill = useSilhouetteOpaque ? true : (opts && typeof opts.underFill === 'boolean' ? opts.underFill : !(isHeroPack || isBossPack));
    const underFillAlpha = useSilhouetteOpaque
      ? 1.0
      : (Number.isFinite(Number(opts?.underFillAlpha)) ? Number(opts.underFillAlpha) : 1.0);
    const foregroundMinLuma = Number.isFinite(Number(opts?.foregroundMinLuma)) ? Number(opts.foregroundMinLuma) : (isHeroPack ? 114 : (isBossPack ? 76 : 0));
    const raster = rasterizeRleFrameToCanvas(rleFrame, palette, cellW, cellH, { dpr, bodyOcclusion, underFill, underFillAlpha, foregroundMinLuma });
    raster._packKey = packKey;
    raster._cacheKey = cacheKey;
    raster._cellW = cellW;
    raster._cellH = cellH;
    raster._defHash = computeRleFrameDefinitionHash(rleFrame, palette, cellW, cellH, dpr, bodyOcclusion);
    const inserted = this._insertBitmapLru(fullKey, raster, 'frame');
    this._persistBakedStampAsync(fullKey, inserted);
    return inserted;
  }

  getDerivedStamp(sourceBmp, effectKind) {
    if (!sourceBmp || !sourceBmp.canvas) return sourceBmp;
    const packKey = sourceBmp._packKey || 'ui_stamps';
    const baseKey = sourceBmp._cacheKey || 'anon';
    const derivedCacheKey = `${baseKey}:${effectKind}`;
    const fullKey = `${packKey}:${derivedCacheKey}`;
    const expectedHash = computeDefinitionHash(`${sourceBmp._defHash || baseKey}:${effectKind}`);
    const existing = this._getCachedEntry(fullKey);
    if (existing && (!existing._defHash || existing._defHash === expectedHash)) {
      this.telemetry.cacheHits++;
      return existing;
    }
    if (existing && existing._defHash !== expectedHash) {
      this._deleteCachedEntry(fullKey, true);
    }
    this.telemetry.cacheMisses++;
    const baked = bakeDerivedEffectStamp(sourceBmp, effectKind);
    baked._packKey = packKey;
    baked._cacheKey = derivedCacheKey;
    baked._defHash = expectedHash;
    return this._insertBitmapLru(fullKey, baked, 'effect');
  }

  getRadialStamp(stampKey, width, height, x0, y0, r0, x1, y1, r1, stops = [], clipCircle = null) {
    const fullKey = `ui_stamps:${stampKey}`;
    const existing = this._getCachedEntry(fullKey);
    if (existing) {
      this.telemetry.cacheHits++;
      return existing;
    }
    this.telemetry.cacheMisses++;
    const baked = bakeRadialGradientStamp(width, height, x0, y0, r0, x1, y1, r1, stops, clipCircle);
    if (!baked) return null;
    baked._packKey = 'ui_stamps';
    baked._cacheKey = stampKey;
    baked._defHash = computeDefinitionHash({ stampKey, width, height, stops, clipCircle });
    return this._insertBitmapLru(fullKey, baked, 'stamp');
  }

  evictExcept(keepKeys = []) {
    const keep = new Set([...this.pinnedKeys, ...keepKeys]);
    for (const key of Array.from(this.rawPacks.keys())) {
      if (!keep.has(key)) {
        this.rawPacks.delete(key);
        this._purgeBitmapsForPack(key);
      }
    }
  }

  getCacheStats() {
    let bossPacksLoaded = 0;
    for (const k of this.rawPacks.keys()) {
      if (!this.pinnedKeys.has(k)) bossPacksLoaded++;
    }
    return {
      loadedPacks: Array.from(this.rawPacks.keys()),
      bossPacksLoaded,
      maxBossPacks: this.maxBossPacks,
      cachedBitmaps: this._lruCategory.size,
      splitCacheCounts: {
        frames: this.frameCache.size,
        effects: this.effectCache.size,
        stamps: this.stampCache.size,
      },
      maxBitmaps: this.maxBitmaps,
      currentBitmapBytes: this.currentBitmapBytes,
      maxBitmapBytes: this.maxBitmapBytes,
      pendingRasterJobs: this.rasterQueue.size,
      bakeBudgetMs: this.maxFrameBudgetMs,
      ...this.persistentStore.stats,
      ...this.telemetry,
    };
  }

  getStreamingStats() {
    let bossPacksLoaded = 0;
    for (const k of this.rawPacks.keys()) {
      if (!this.pinnedKeys.has(k)) bossPacksLoaded++;
    }
    return {
      loadedPackCount: this.rawPacks.size,
      bossPacksLoaded,
      maxBossPacks: this.maxBossPacks,
      inflightCount: this.inflight.size,
      workerActive: Boolean(this._decodeWorker && !this._decodeWorkerDisabled),
      workerDecodes: this.telemetry.workerDecodes,
      mainThreadDecodes: this.telemetry.mainThreadDecodes,
      lastDecodeMs: this.telemetry.lastDecodeMs,
      cachedBitmaps: this._lruCategory.size,
      currentBitmapBytes: this.currentBitmapBytes,
      maxBitmapBytes: this.maxBitmapBytes,
      pendingRasterJobs: this.rasterQueue.size,
    };
  }
}

const WEAPON_TIP_SOCKET_PRIORITY = [
  'WEAPON_TIP_R',
  'KATANA_TIP',
  'ANCHOR_HEAD',
  'STINGER_TIP',
  'BRAWLER_FIST',
  'HARPOON_HAND',
  'HAND_CAST_L',
];

const WEAPON_GRIP_SOCKET_PRIORITY = [
  'WEAPON_GRIP_R',
  'KATANA_HILT',
  'BOW_GRIP',
  'THROW_HAND',
  'CHEST_CORE',
];

function pickSocketCell(sockets, keys) {
  if (!sockets || typeof sockets !== 'object') return null;
  for (let i = 0; i < keys.length; i++) {
    const entry = sockets[keys[i]];
    if (Array.isArray(entry?.cell)) return entry.cell;
  }
  return null;
}

/**
 * Extracts per-frame world-space socket trajectory & peak active window directly
 * from a loaded `.kpack.json` clip (`pack.attacks[dir][attackId]`).
 */
export function extractKpackAttackEnvelope(packData, dir = 'E', attackId = 'A01', targetScale = 0.62) {
  const packDir = resolveBossPackFacingDir(packData?.bossId, dir);
  const frames = packData?.attacks?.[packDir]?.[attackId] || packData?.attacks?.S?.[attackId];
  if (!Array.isArray(frames) || frames.length === 0) return null;

  const cellW = 2.6 * targetScale;
  const cellH = 4.05 * targetScale;
  const sampled = [];
  let maxTipReachPx = 0;
  let peakFrameIdx = Math.floor(frames.length * 0.5);

  for (let fi = 0; fi < frames.length; fi++) {
    const f = frames[fi];
    const s = f?.s;
    const ga = s?.GROUND_ANCHOR?.cell || [Number(f?.c || 232) * 0.5, Number(f?.r || 144) * 0.68];
    const grip = pickSocketCell(s, WEAPON_GRIP_SOCKET_PRIORITY) || ga;
    const tip = pickSocketCell(s, WEAPON_TIP_SOCKET_PRIORITY) || grip;

    const gripDx = (grip[0] - ga[0]) * cellW;
    const gripDy = (grip[1] - ga[1]) * cellH;
    const tipDx = (tip[0] - ga[0]) * cellW;
    const tipDy = (tip[1] - ga[1]) * cellH;
    const reachPx = Math.hypot(tipDx, tipDy);

    if (reachPx > maxTipReachPx) {
      maxTipReachPx = reachPx;
      peakFrameIdx = fi;
    }
    sampled.push({
      frameIdx: fi,
      gaCell: ga,
      gripDx,
      gripDy,
      tipDx,
      tipDy,
      reachPx,
    });
  }

  const threshold = maxTipReachPx * 0.72;
  let activeStartFrame = peakFrameIdx;
  let activeEndFrame = peakFrameIdx;
  for (let fi = 0; fi < sampled.length; fi++) {
    if (sampled[fi].reachPx >= threshold) {
      activeStartFrame = Math.min(activeStartFrame, fi);
      activeEndFrame = Math.max(activeEndFrame, fi);
    }
  }

  const neutralBottomRow = packData?.neutral?.S?.rows?.length
    ? packData.neutral.S.rows[packData.neutral.S.rows.length - 1][0]
    : null;
  const f0BottomRow = frames[0]?.rows?.length
    ? frames[0].rows[frames[0].rows.length - 1][0]
    : null;
  const f0GaRow = frames[0]?.s?.GROUND_ANCHOR?.cell?.[1] ?? null;

  return {
    dir,
    attackId,
    frameCount: frames.length,
    maxTipReachPx: Math.round(maxTipReachPx * 10) / 10,
    peakFrameIdx,
    activeStartFrame,
    activeEndFrame,
    neutralToeOffsetRows: (f0BottomRow != null && f0GaRow != null) ? (f0BottomRow - f0GaRow) : 0,
    neutralBottomRow,
    frames: sampled,
  };
}

/**
 * Converts a Character Forge v4/v5 pack (grid-encoded `directions` / `pose_directions`)
 * into a runtime `.kpack.json` RLE packet ready for `injectRuntimeKpack()`.
 */
export function convertForgePackToRuntimeKpack(forgePack) {
  if (!forgePack || typeof forgePack !== 'object') return null;
  if (forgePack.neutral && Array.isArray(forgePack.palette)) {
    return forgePack;
  }
  const sharedPalette = [];
  const paletteLookup = new Map();
  const neutral = {};
  const srcDirs = forgePack.directions || forgePack.pose_directions?.idle || {};
  for (const [dir, rawFrame] of Object.entries(srcDirs)) {
    const rle = encodePackedFrameToRle(rawFrame, paletteLookup, sharedPalette);
    if (!rle) continue;
    const sockets = forgePack.direction_sockets?.[dir] || forgePack.neutral_sockets || null;
    if (sockets) rle.s = sockets;
    neutral[dir] = rle;
  }

  const attacks = {};
  const poseBuckets = forgePack.pose_directions || {};
  for (const [dir, idleRaw] of Object.entries(srcDirs)) {
    const windupRle = encodePackedFrameToRle(poseBuckets.windup?.[dir] || idleRaw, paletteLookup, sharedPalette);
    const activeRle = encodePackedFrameToRle(poseBuckets.active?.[dir] || idleRaw, paletteLookup, sharedPalette);
    const sockets = forgePack.direction_sockets?.[dir] || forgePack.neutral_sockets || null;
    if (windupRle && sockets) windupRle.s = sockets;
    if (activeRle && sockets) activeRle.s = sockets;
    const frames = [windupRle, activeRle].filter(Boolean);
    if (frames.length > 0) {
      attacks[dir] = { A01: frames };
    }
  }

  return {
    schema: 'KIZUNA_RUNTIME_KPACK_HOTLOAD_V1',
    id: forgePack.id || 'custom_forge_unit',
    display_name: forgePack.display_name || forgePack.id || 'Custom Unit',
    entity_class: forgePack.entity_class || 'BOSS',
    bakePitchDeg: Number(forgePack.bakePitchDeg) || 38,
    palette: sharedPalette.length > 0 ? sharedPalette : ['#e2e8f0'],
    neutral,
    attacks,
    provenanceSummary: forgePack.provenanceSummary || null,
    recipe: forgePack.recipe || null,
  };
}

/**
 * Hot-injects or replaces a runtime `.kpack.json` packet directly inside a live
 * `KpackStreamer` instance and purges stale cached bitmaps for immediate redraw.
 */
export function injectRuntimeKpack(streamer, packId, rlePackData) {
  if (!streamer || !packId || !rlePackData) return false;
  const runtimePack = (rlePackData.neutral && Array.isArray(rlePackData.palette))
    ? rlePackData
    : convertForgePackToRuntimeKpack(rlePackData);
  if (!runtimePack) return false;
  streamer.rawPacks.set(packId, runtimePack);
  if (typeof streamer._purgeBitmapsForPack === 'function') {
    streamer._purgeBitmapsForPack(packId);
  }
  if (typeof streamer.pinnedKeys?.add === 'function') {
    streamer.pinnedKeys.add(packId);
  }
  return true;
}


