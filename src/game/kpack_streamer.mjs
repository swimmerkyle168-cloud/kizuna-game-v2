/**
 * KIZUNA Sparse RLE Sprite Pack (.kpack) Encoder / Decoder & Async Wave Streamer
 */

export const KPACK_SCHEMA = 'KIZUNA_KPACK_RLE_V1';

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

  const dpr = opts.dpr || 1.5;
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
  ctx.scale(dpr, dpr);
  const fontPx = Math.max(opts.minFontPx || 2.2, cellH * 1.04);
  ctx.font = `700 ${fontPx.toFixed(2)}px "JetBrains Mono", Consolas, monospace`;
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  if (opts.contrastOutline) {
    ctx.shadowColor = 'rgba(4, 6, 12, 0.9)';
    ctx.shadowBlur = 0;
  }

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
      const ch = txt[k];
      const cx = (sp.x - minCol + k) * cellW;
      ctx.fillText(ch, cx, baseY);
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

export function computeRleFrameDefinitionHash(rleFrame, palette = [], cellW = 2.6, cellH = 4.05, dpr = 1.5) {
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
  feed(`${rleFrame.c || 0}x${rleFrame.r || 0}@${Number(cellW).toFixed(2)},${Number(cellH).toFixed(2)},${Number(dpr).toFixed(2)}`);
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
  const dpr = opts.dpr || 1.5;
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
    defHash: opts.defHash || computeRleFrameDefinitionHash(rleFrame, palette, cellW, cellH, dpr),
    initialized: false,
    decoded: null,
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
    job.rawMaxRow = maxRow;
    const gaCell = decoded.sockets?.GROUND_ANCHOR?.cell;
    job.feetCol = Array.isArray(gaCell) ? Number(gaCell[0]) : decoded.cols * 0.5;
    job.feetRow = Array.isArray(gaCell) ? Number(gaCell[1]) : maxRow;
    job.offsetX = job.minCol * job.cellW;
    job.offsetY = job.minRow * job.cellH;
    job.width = Math.max(1, maxC - job.minCol + 1) * job.cellW;
    job.height = Math.max(1, maxR - job.minRow + 1) * job.cellH;

    const pxW = Math.max(4, Math.ceil(job.width * job.dpr));
    const pxH = Math.max(4, Math.ceil(job.height * job.dpr));
    job.canvas = document.createElement('canvas');
    job.canvas.width = pxW;
    job.canvas.height = pxH;
    job.ctx = job.canvas.getContext('2d');
    if (job.ctx) {
      job.ctx.save();
      job.ctx.scale(job.dpr, job.dpr);
      const fontPx = Math.max(3, Math.round(job.cellH * 1.04));
      job.ctx.font = `700 ${fontPx}px "JetBrains Mono", Consolas, monospace`;
      job.ctx.textBaseline = 'top';
      job.ctx.textAlign = 'left';
    }
    if (decoded.spans.length > 8 && typeof performance !== 'undefined' && performance.now() >= deadlineMs) {
      return { done: false, result: null };
    }
  }

  const spans = job.decoded.spans;
  const ctx = job.ctx;
  if (ctx) {
    // Glyph-bounded micro-slices guarantee every step stays well inside <= 2.0ms bake budget
    const MAX_GLYPHS_PER_CHECK = 8;
    let glyphsDrawn = 0;
    while (job.spanIndex < spans.length) {
      const sp = spans[job.spanIndex];
      if (sp.hex !== job.lastHex) {
        ctx.fillStyle = sp.hex;
        job.lastHex = sp.hex;
      }
      const baseY = (sp.y - job.minRow) * job.cellH;
      const txt = sp.text;
      for (let k = 0; k < txt.length; k++) {
        ctx.fillText(txt[k], (sp.x - job.minCol + k) * job.cellW, baseY);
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
      _packKey: job.packKey,
      _cacheKey: job.cacheKey,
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
  constructor(baseUrl = '/models/pack', maxBitmaps = 128, maxBossPacks = 3, maxBitmapBytes = 48 * 1024 * 1024) {
    this.baseUrl = baseUrl.replace(/\/$/, '');
    this.maxBitmaps = Math.max(16, Number(maxBitmaps) || 128);
    this.maxBossPacks = Math.max(2, Number(maxBossPacks) || 3);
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
    };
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
    const fullKey = `${packKey}:${cacheKey}`;
    const dpr = opts.dpr || 1.5;
    const defHash = computeRleFrameDefinitionHash(rleFrame, palette, cellW, cellH, dpr);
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
    const job = createIncrementalRasterJob(packKey, cacheKey, fullKey, rleFrame, palette, cellW, cellH, priority, { dpr, defHash });
    this.rasterQueue.set(fullKey, job);
    // Attempt serialized non-blocking IDB restore first if indexedDB exists
    if (typeof indexedDB !== 'undefined') {
      this._enqueuePersistentHydration(fullKey, defHash, 'frame');
    }
    this._scheduleIdleDrain();
  }

  flushRasterQueue(budgetMs = 2.0) {
    if (this.rasterQueue.size === 0) return 0;
    const capMs = Math.max(0.25, Math.min(this.maxFrameBudgetMs, Number(budgetMs) || this.defaultFrameBudgetMs));
    const t0 = typeof performance !== 'undefined' ? performance.now() : 0;
    const deadlineMs = t0 + capMs;
    let completedCount = 0;

    while (this.rasterQueue.size > 0 && (typeof performance === 'undefined' || performance.now() < deadlineMs)) {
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

  requestFrameBitmap(packKey, cacheKey, rleFrame, palette, cellW = 2.6, cellH = 4.05, fallbackCacheKeys = [], priority = 2) {
    const fullKey = `${packKey}:${cacheKey}`;
    const existing = this._getCachedEntry(fullKey);
    if (existing) {
      this.telemetry.cacheHits++;
      return existing;
    }
    this.telemetry.cacheMisses++;
    if (!rleFrame) return null;

    this.enqueueFrameRaster(packKey, cacheKey, rleFrame, palette, cellW, cellH, priority);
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
        contrastOutline: false,
        minFontPx: 3.0,
      });
      const dt = typeof performance !== 'undefined' ? (performance.now() - t0) : 0;
      this._frameSyncRasterCount++;
      this._frameSyncRasterMs += dt;
      if (dt > this.telemetry.maxObservedSyncRasterMs) this.telemetry.maxObservedSyncRasterMs = Number(dt.toFixed(2));
      raster._packKey = packKey;
      raster._cacheKey = cacheKey;
      raster._defHash = computeRleFrameDefinitionHash(rleFrame, palette, cellW, cellH, dpr);
      const inserted = this._insertBitmapLru(fullKey, raster, 'frame');
      this._persistBakedStampAsync(fullKey, inserted);
      return inserted;
    }

    this.enqueueFrameRaster(packKey, cacheKey, rleFrame, palette, cellW, cellH, priority, { dpr: 2.0 });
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

  prewarmHeroPackForLoadout(data, heroBase = 'sev', heroForm = 'base', cellW = 2.6, cellH = 4.05) {
    if (!data?.entities) return 0;
    const pal = data.palette || [];
    const baseKey = heroBase === 'sevf' ? 'hero_sevf' : 'hero_sev';
    const entity = data.entities[`${baseKey}_${heroForm}`] || data.entities[`${baseKey}_base`];
    if (!entity) return 0;
    let queued = 0;
    for (const pose of ['idle', 'walk', 'windup', 'active', 'dash', 'dead']) {
      for (const dir of ['S', 'E', 'W', 'N']) {
        const rle = entity.poses?.[pose]?.[dir] || (pose === 'idle' ? entity.dirs?.[dir] : null);
        if (!rle || !rle.rows) continue;
        this.enqueueFrameRaster('core_heroes', `${entity.id}:${pose}:${dir}`, rle, pal, cellW, cellH, pose === 'idle' ? 3 : 1);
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

    // 1. Neutral poses (S, E, W, N)
    for (const dir of ['S', 'E', 'W', 'N']) {
      if (queued >= MAX_PREWARM_PER_BOSS) break;
      const rle = data.neutral?.[dir];
      if (rle) {
        this.enqueueFrameRaster(packKey, `${bossId}:neutral:${dir}`, rle, pal, 2.6, 4.05, 1);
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
          this.enqueueFrameRaster(packKey, `${bossId}:${atkId}:${dir}:0`, frames[0], pal, 2.6, 4.05, 1);
          queued++;
        }
        if (queued < MAX_PREWARM_PER_BOSS && Array.isArray(frames) && frames[8]) {
          this.enqueueFrameRaster(packKey, `${bossId}:${atkId}:${dir}:8`, frames[8], pal, 2.6, 4.05, 0);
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
      const res = await fetch(`${this.baseUrl}/${packKey}.kpack.json`);
      if (!res.ok) throw new Error(`Failed to load pack ${packKey} (${res.status})`);
      const data = await res.json();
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

  getFrameBitmap(packKey, cacheKey, rleFrame, palette, cellW = 2.6, cellH = 4.05) {
    const fullKey = `${packKey}:${cacheKey}`;
    const existing = this._getCachedEntry(fullKey);
    if (existing) {
      this.telemetry.cacheHits++;
      return existing;
    }
    this.telemetry.cacheMisses++;
    if (!rleFrame) return null;

    const raster = rasterizeRleFrameToCanvas(rleFrame, palette, cellW, cellH);
    raster._packKey = packKey;
    raster._cacheKey = cacheKey;
    raster._defHash = computeRleFrameDefinitionHash(rleFrame, palette, cellW, cellH, 1.5);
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
  const frames = packData?.attacks?.[dir]?.[attackId] || packData?.attacks?.S?.[attackId];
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

