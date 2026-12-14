/**
 * KIZUNA Sparse RLE Sprite Pack (.kpack) Encoder / Decoder & Async Wave Streamer
 */

export const KPACK_SCHEMA = 'KIZUNA_KPACK_RLE_V1';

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
      sockets: decoded.sockets,
      decoded,
    };
  }

  const dpr = opts.dpr || 1.5;
  const pxW = Math.max(4, Math.ceil(width * dpr));
  const pxH = Math.max(4, Math.ceil(height * dpr));
  const canvas = document.createElement('canvas');
  canvas.width = pxW;
  canvas.height = pxH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return { canvas, cols: decoded.cols, rows: decoded.rows, fullW, fullH, offsetX, offsetY, width, height, sockets: decoded.sockets };
  }

  ctx.save();
  ctx.scale(dpr, dpr);
  const fontPx = Math.max(3.6, cellH * 1.04);
  ctx.font = `700 ${fontPx.toFixed(2)}px "JetBrains Mono", Consolas, monospace`;
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';

  let lastHex = '';
  for (let i = 0; i < decoded.spans.length; i++) {
    const sp = decoded.spans[i];
    if (sp.hex !== lastHex) {
      ctx.fillStyle = sp.hex;
      lastHex = sp.hex;
    }
    const baseY = (sp.y - minRow) * cellH;
    const txt = sp.text;
    for (let k = 0; k < txt.length; k++) {
      ctx.fillText(txt[k], (sp.x - minCol + k) * cellW, baseY);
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
    sockets: decoded.sockets,
  };
}

export class KpackStreamer {
  constructor(baseUrl = '/models/pack', maxBitmaps = 128, maxBossPacks = 3) {
    this.baseUrl = baseUrl.replace(/\/$/, '');
    this.maxBitmaps = Math.max(16, Number(maxBitmaps) || 128);
    this.maxBossPacks = Math.max(2, Number(maxBossPacks) || 3);
    this.manifest = null;
    this.rawPacks = new Map();
    this.bitmapCache = new Map();
    this.inflight = new Map();
    this.pinnedKeys = new Set(['core_heroes', 'core_mobs', 'core_items', 'core_insects', 'core_secrets']);
  }

  _purgeBitmapsForPack(packKey) {
    const prefix = `${packKey}:`;
    for (const fullKey of Array.from(this.bitmapCache.keys())) {
      if (fullKey.startsWith(prefix)) {
        const entry = this.bitmapCache.get(fullKey);
        if (entry?.canvas) {
          entry.canvas.width = 0;
          entry.canvas.height = 0;
        }
        this.bitmapCache.delete(fullKey);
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

  async loadManifest() {
    if (this.manifest) return this.manifest;
    const res = await fetch(`${this.baseUrl}/pack_manifest.json`);
    if (!res.ok) throw new Error(`Failed to load kpack manifest (${res.status})`);
    this.manifest = await res.json();
    return this.manifest;
  }

  async loadPack(packKey) {
    if (this.rawPacks.has(packKey)) {
      const existing = this.rawPacks.get(packKey);
      this.rawPacks.delete(packKey);
      this.rawPacks.set(packKey, existing);
      return existing;
    }
    if (this.inflight.has(packKey)) return this.inflight.get(packKey);

    const p = (async () => {
      const res = await fetch(`${this.baseUrl}/${packKey}.kpack.json`);
      if (!res.ok) throw new Error(`Failed to load pack ${packKey} (${res.status})`);
      const data = await res.json();
      this._evictOldestNonPinnedPackIfNeeded(packKey);
      this.rawPacks.set(packKey, data);
      this.inflight.delete(packKey);
      return data;
    })().catch((err) => {
      this.inflight.delete(packKey);
      throw err;
    });

    this.inflight.set(packKey, p);
    return p;
  }

  getFrameBitmap(packKey, cacheKey, rleFrame, palette, cellW = 2.6, cellH = 4.05) {
    const fullKey = `${packKey}:${cacheKey}`;
    if (this.bitmapCache.has(fullKey)) {
      const existing = this.bitmapCache.get(fullKey);
      this.bitmapCache.delete(fullKey);
      this.bitmapCache.set(fullKey, existing);
      return existing;
    }
    if (!rleFrame) return null;

    if (this.bitmapCache.size >= this.maxBitmaps) {
      const oldestKey = this.bitmapCache.keys().next().value;
      if (oldestKey !== undefined) {
        const old = this.bitmapCache.get(oldestKey);
        if (old?.canvas) {
          old.canvas.width = 0;
          old.canvas.height = 0;
        }
        this.bitmapCache.delete(oldestKey);
      }
    }

    const raster = rasterizeRleFrameToCanvas(rleFrame, palette, cellW, cellH);
    this.bitmapCache.set(fullKey, raster);
    return raster;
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
      cachedBitmaps: this.bitmapCache.size,
      maxBitmaps: this.maxBitmaps,
    };
  }
}
