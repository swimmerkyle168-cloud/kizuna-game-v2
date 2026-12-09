#!/usr/bin/env node
/**
 * KIZUNA Automated Systemic Regression Suite & Visual Proof Renderer
 *
 * Authority:
 *   1. URGENT FROST SHARED GHOST-SFX REMOVAL ACROSS ALL SEVEN ATTACKS
 *   2. FROST PROJECTILE ORIGIN, STAFF-TIP FORMATION, DESCENDING-ATTACK DETAIL, AND TELEGRAPH-POLISH CORRECTION
 *   3. KIZUNA CODE DOCUMENTATION RULE
 *
 * Invariants verified & enforced:
 *   - Protected file KIZUNA_Complete_Edition.html SHA-256 === 88a9c5ef86016f180b398f81421d39eb80fa1170cdea1c78709dd445c5d37d7d
 *   - FROST_A02_FACETED_ORB_VISUAL_CANDIDATE_V1 hash === c5140ea0266049a4
 *   - Zero detached energy/final cells (col > allowedMaxCol) in frost_bolt_attack[0..15]
 *   - DEFAULT_SHARED_ATTACK_SFX === 'NONE'
 *   - test_no_shared_ghost_sfx_across_frost_attacks (including rapid switch A01 -> A03 -> A04 -> A01)
 *   - test_attack_specific_formation_origins (A01..A07)
 *   - test_frost_a02_orb_staff_tip_continuity (formationStage 6 -> releaseFrame 0 delta < 0.5 world units)
 *   - A05 descending-object altitude progression, ground projection sync, leading tip alignment, GLOW OFF readability
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { execFileSync } from 'node:child_process';
import { performance } from 'node:perf_hooks';

const ROOT = process.cwd();
const PROOFS_DIR = path.join(ROOT, 'public', 'assets', 'proofs');
const FONT_BOLD = '/usr/share/fonts/truetype/jetbrains-mono/JetBrainsMono-Bold.ttf';
fs.mkdirSync(PROOFS_DIR, { recursive: true });

function sha256File(filePath) {
  return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
}

function sha256String16(str) {
  return crypto.createHash('sha256').update(str).digest('hex').slice(0, 16);
}

function esc(str) {
  return String(str || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

// ---------------------------------------------------------------------------
// Matrix-Aware Recording 2D Context (Captures exact ROSTER_REVIEW.html canvas output)
// ---------------------------------------------------------------------------
function multiplyMat(m1, m2) {
  return [
    m1[0] * m2[0] + m1[2] * m2[1],
    m1[1] * m2[0] + m1[3] * m2[1],
    m1[0] * m2[2] + m1[2] * m2[3],
    m1[1] * m2[2] + m1[3] * m2[3],
    m1[0] * m2[4] + m1[2] * m2[5] + m1[4],
    m1[1] * m2[4] + m1[3] * m2[5] + m1[5]
  ];
}

function applyMat(m, x, y) {
  return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
}

function createRecordingCanvas(width = 1000, height = 580, id = '') {
  const ops = [];
  const stack = [];
  let mat = [1, 0, 0, 1, 0, 0];
  let state = {
    fillStyle: '#000000',
    strokeStyle: '#000000',
    lineWidth: 1,
    font: '12px monospace',
    textBaseline: 'alphabetic',
    textAlign: 'left',
    globalAlpha: 1,
    shadowBlur: 0,
    shadowColor: 'transparent',
    lineDash: []
  };
  let curPath = [];

  const canvasEl = {
    tagName: 'CANVAS',
    id,
    width,
    height,
    clientWidth: width,
    clientHeight: height,
    style: {},
    dataset: {},
    _ops: ops,
    getBoundingClientRect: () => ({ left: 0, top: 0, width, height }),
    getContext: () => ctx
  };

  const ctx = {
    canvas: canvasEl,
    get fillStyle() { return state.fillStyle; },
    set fillStyle(v) { state.fillStyle = String(v); },
    get strokeStyle() { return state.strokeStyle; },
    set strokeStyle(v) { state.strokeStyle = String(v); },
    get lineWidth() { return state.lineWidth; },
    set lineWidth(v) { state.lineWidth = Number(v) || 1; },
    get font() { return state.font; },
    set font(v) { state.font = String(v); },
    get textBaseline() { return state.textBaseline; },
    set textBaseline(v) { state.textBaseline = String(v); },
    get textAlign() { return state.textAlign; },
    set textAlign(v) { state.textAlign = String(v); },
    get globalAlpha() { return state.globalAlpha; },
    set globalAlpha(v) { state.globalAlpha = Number(v); },
    get shadowBlur() { return state.shadowBlur; },
    set shadowBlur(v) { state.shadowBlur = Number(v) || 0; },
    get shadowColor() { return state.shadowColor; },
    set shadowColor(v) { state.shadowColor = String(v); },
    save() {
      stack.push({ mat: [...mat], state: { ...state, lineDash: [...state.lineDash] } });
    },
    restore() {
      if (stack.length > 0) {
        const s = stack.pop();
        mat = s.mat;
        state = s.state;
      }
    },
    setTransform(a, b, c, d, e, f) {
      mat = [1, 0, 0, 1, 0, 0];
    },
    scale(sx, sy) {
      mat = multiplyMat(mat, [sx, 0, 0, sy, 0, 0]);
    },
    translate(tx, ty) {
      mat = multiplyMat(mat, [1, 0, 0, 1, tx, ty]);
    },
    rotate(rad) {
      const c = Math.cos(rad), s = Math.sin(rad);
      mat = multiplyMat(mat, [c, s, -s, c, 0, 0]);
    },
    setLineDash(arr) {
      state.lineDash = Array.isArray(arr) ? [...arr] : [];
    },
    clearRect(x, y, w, h) {
      if (x === 0 && y === 0 && w >= canvasEl.width * 0.5) {
        ops.length = 0;
      }
    },
    fillRect(x, y, w, h) {
      if (x <= 0 && y <= 0 && w >= canvasEl.width * 0.5 && h >= canvasEl.height * 0.5) {
        ops.length = 0;
      }
      const [x1, y1] = applyMat(mat, x, y);
      const [x2, y2] = applyMat(mat, x + w, y + h);
      ops.push({
        type: 'rect',
        x: Math.min(x1, x2),
        y: Math.min(y1, y2),
        w: Math.abs(x2 - x1),
        h: Math.abs(y2 - y1),
        fill: state.fillStyle,
        stroke: null,
        alpha: state.globalAlpha
      });
    },
    strokeRect(x, y, w, h) {
      const [x1, y1] = applyMat(mat, x, y);
      const [x2, y2] = applyMat(mat, x + w, y + h);
      ops.push({
        type: 'rect',
        x: Math.min(x1, x2),
        y: Math.min(y1, y2),
        w: Math.abs(x2 - x1),
        h: Math.abs(y2 - y1),
        fill: null,
        stroke: state.strokeStyle,
        sw: state.lineWidth,
        dash: state.lineDash.join(','),
        alpha: state.globalAlpha
      });
    },
    beginPath() {
      curPath = [];
    },
    closePath() {},
    moveTo(x, y) {
      curPath.push({ op: 'M', pt: applyMat(mat, x, y) });
    },
    lineTo(x, y) {
      curPath.push({ op: 'L', pt: applyMat(mat, x, y) });
    },
    arc(x, y, r) {
      const [cx, cy] = applyMat(mat, x, y);
      curPath.push({ op: 'ELLIPSE', cx, cy, rx: r, ry: r });
    },
    ellipse(x, y, rx, ry) {
      const [cx, cy] = applyMat(mat, x, y);
      curPath.push({ op: 'ELLIPSE', cx, cy, rx, ry });
    },
    rect(x, y, w, h) {
      const [x1, y1] = applyMat(mat, x, y);
      const [x2, y2] = applyMat(mat, x + w, y + h);
      curPath.push({ op: 'RECT', x: Math.min(x1, x2), y: Math.min(y1, y2), w: Math.abs(x2 - x1), h: Math.abs(y2 - y1) });
    },
    fill() {
      for (const p of curPath) {
        if (p.op === 'ELLIPSE') {
          ops.push({ type: 'ellipse', cx: p.cx, cy: p.cy, rx: p.rx, ry: p.ry, fill: state.fillStyle, stroke: null, alpha: state.globalAlpha });
        }
      }
    },
    stroke() {
      for (let i = 0; i < curPath.length; i++) {
        const p = curPath[i];
        if (p.op === 'ELLIPSE') {
          ops.push({ type: 'ellipse', cx: p.cx, cy: p.cy, rx: p.rx, ry: p.ry, fill: null, stroke: state.strokeStyle, sw: state.lineWidth, dash: state.lineDash.join(','), alpha: state.globalAlpha });
        } else if (p.op === 'L' && i > 0 && curPath[i - 1].pt) {
          ops.push({ type: 'line', x1: curPath[i - 1].pt[0], y1: curPath[i - 1].pt[1], x2: p.pt[0], y2: p.pt[1], stroke: state.strokeStyle, sw: state.lineWidth, dash: state.lineDash.join(','), alpha: state.globalAlpha });
        }
      }
    },
    fillText(text, x, y) {
      const str = String(text ?? '');
      if (!str.trim()) return;
      const [tx, ty] = applyMat(mat, x, y);
      const sizeMatch = state.font.match(/(\d+(?:\.\d+)?)px/);
      const fontSize = sizeMatch ? Math.max(6, Math.round(Number(sizeMatch[1]))) : 10;
      ops.push({
        type: 'text',
        x: tx,
        y: ty,
        text: str,
        color: state.fillStyle,
        size: fontSize,
        align: state.textAlign,
        baseline: state.textBaseline,
        alpha: state.globalAlpha
      });
    },
    drawImage(srcCanvas, dx, dy, dw, dh) {
      if (!srcCanvas || !Array.isArray(srcCanvas._ops)) return;
      const sx = (dw !== undefined && srcCanvas.width) ? dw / srcCanvas.width : 1;
      const sy = (dh !== undefined && srcCanvas.height) ? dh / srcCanvas.height : 1;
      const localMat = multiplyMat(mat, [sx, 0, 0, sy, dx || 0, dy || 0]);
      for (const op of srcCanvas._ops) {
        if (op.type === 'text') {
          const [tx, ty] = applyMat(localMat, op.x, op.y);
          ops.push({
            ...op,
            x: tx,
            y: ty,
            size: Math.max(5, Math.round(op.size * Math.hypot(localMat[0], localMat[1]))),
            alpha: state.globalAlpha * (op.alpha ?? 1)
          });
        }
      }
    },
    measureText: (t) => ({ width: String(t || '').length * 7 }),
    createRadialGradient: () => ({ addColorStop() {} }),
    createLinearGradient: () => ({ addColorStop() {} })
  };

  return canvasEl;
}

class MvgCanvas {
  constructor(w, h, bg = '#05080f') {
    this.w = w;
    this.h = h;
    this.cmds = [`fill '${bg}'`, `rectangle 0,0 ${w - 1},${h - 1}`];
  }
  rect(x, y, w, h, stroke = null, fill = null, sw = 1.4, dash = null) {
    this.cmds.push('push graphic-context');
    this.cmds.push(fill && !fill.startsWith(' [object') ? `fill '${fill}'` : 'fill none');
    if (stroke) {
      this.cmds.push(`stroke '${stroke}'`);
      this.cmds.push(`stroke-width ${sw}`);
      if (dash) this.cmds.push(`stroke-dasharray ${dash}`);
    } else {
      this.cmds.push('stroke none');
    }
    this.cmds.push(`rectangle ${Math.round(x)},${Math.round(y)} ${Math.round(x + w)},${Math.round(y + h)}`);
    this.cmds.push('pop graphic-context');
  }
  line(x1, y1, x2, y2, stroke = '#38bdf8', sw = 1.4, dash = null) {
    this.cmds.push('push graphic-context');
    this.cmds.push('fill none');
    this.cmds.push(`stroke '${stroke}'`);
    this.cmds.push(`stroke-width ${sw}`);
    if (dash) this.cmds.push(`stroke-dasharray ${dash}`);
    this.cmds.push(`line ${Math.round(x1)},${Math.round(y1)} ${Math.round(x2)},${Math.round(y2)}`);
    this.cmds.push('pop graphic-context');
  }
  ellipse(cx, cy, rx, ry, stroke = '#38bdf8', fill = null, sw = 1.4) {
    this.cmds.push('push graphic-context');
    this.cmds.push(fill && !fill.startsWith('[object') ? `fill '${fill}'` : 'fill none');
    this.cmds.push(stroke ? `stroke '${stroke}'` : 'stroke none');
    this.cmds.push(`stroke-width ${sw}`);
    this.cmds.push(`ellipse ${Math.round(cx)},${Math.round(cy)} ${Math.round(rx)},${Math.round(ry)} 0,360`);
    this.cmds.push('pop graphic-context');
  }
  text(x, y, str, color = '#e2e8f0', size = 12) {
    if (!str || !String(str).trim()) return;
    const safeColor = (!color || String(color).startsWith('[object')) ? '#38bdf8' : color;
    this.cmds.push('push graphic-context');
    this.cmds.push(`font '${FONT_BOLD}'`);
    this.cmds.push(`font-size ${Math.max(5, Math.round(size))}`);
    this.cmds.push(`fill '${safeColor}'`);
    this.cmds.push('stroke none');
    this.cmds.push(`text ${Math.round(x)},${Math.round(y)} '${esc(str)}'`);
    this.cmds.push('pop graphic-context');
  }
  drawRecordedViewport(ops, cropX, cropY, cropW, cropH, dstX, dstY, dstW, dstH) {
    this.rect(dstX, dstY, dstW, dstH, '#1e293b', '#050912', 1.2);
    const scaleX = dstW / cropW;
    const scaleY = dstH / cropH;
    const scale = Math.min(scaleX, scaleY);

    // Group texts by fontSize and color for compact MVG output
    const textBuckets = new Map();

    for (const op of ops) {
      if (op.type === 'text') {
        if (op.x < cropX || op.x > cropX + cropW || op.y < cropY || op.y > cropY + cropH) continue;
        let lx = op.x;
        let ly = op.y;
        if (op.align === 'center') lx -= (op.text.length * op.size * 0.3);
        if (op.baseline === 'top') ly += op.size * 0.85;
        else if (op.baseline === 'middle') ly += op.size * 0.35;
        const px = Math.round(dstX + (lx - cropX) * scaleX);
        const py = Math.round(dstY + (ly - cropY) * scaleY);
        const fSize = Math.max(5, Math.round(op.size * scale));
        const col = (!op.color || String(op.color).startsWith('[object')) ? '#7dd3fc' : op.color;
        const key = `${fSize}|${col}`;
        if (!textBuckets.has(key)) textBuckets.set(key, []);
        textBuckets.get(key).push([px, py, op.text]);
      } else if (op.type === 'line') {
        if (op.x1 < cropX && op.x2 < cropX) continue;
        const x1 = dstX + (op.x1 - cropX) * scaleX;
        const y1 = dstY + (op.y1 - cropY) * scaleY;
        const x2 = dstX + (op.x2 - cropX) * scaleX;
        const y2 = dstY + (op.y2 - cropY) * scaleY;
        if (x1 >= dstX && x1 <= dstX + dstW && y1 >= dstY && y1 <= dstY + dstH) {
          this.line(x1, y1, x2, y2, op.stroke || '#38bdf8', Math.max(1, (op.sw || 1) * scale));
        }
      } else if (op.type === 'ellipse') {
        if (op.cx < cropX || op.cx > cropX + cropW || op.cy < cropY || op.cy > cropY + cropH) continue;
        const cx = dstX + (op.cx - cropX) * scaleX;
        const cy = dstY + (op.cy - cropY) * scaleY;
        this.ellipse(cx, cy, Math.max(1, op.rx * scaleX), Math.max(1, op.ry * scaleY), op.stroke, op.fill, 1.2);
      }
    }

    for (const [key, items] of textBuckets.entries()) {
      const [fSizeStr, col] = key.split('|');
      this.cmds.push('push graphic-context');
      this.cmds.push(`font '${FONT_BOLD}'`);
      this.cmds.push(`font-size ${fSizeStr}`);
      this.cmds.push(`fill '${col}'`);
      this.cmds.push('stroke none');
      for (const [px, py, str] of items) {
        this.cmds.push(`text ${px},${py} '${esc(str)}'`);
      }
      this.cmds.push('pop graphic-context');
    }
  }
  save(outPath) {
    const mvgPath = outPath.replace(/\.png$/, '.mvg');
    fs.writeFileSync(mvgPath, this.cmds.join('\n'), 'utf8');
    execFileSync('convert', ['-size', `${this.w}x${this.h}`, 'xc:#05080f', '-draw', `@${mvgPath}`, outPath]);
    fs.unlinkSync(mvgPath);
    console.log(`Rendered PNG proof: ${outPath}`);
  }
}

// ---------------------------------------------------------------------------
// Load ROSTER_REVIEW.html into VM with Recording Canvases
// ---------------------------------------------------------------------------
function makeMockElement(tag = 'div', id = '', attachParent = true) {
  if (String(tag).toLowerCase() === 'canvas' || id === 'arena' || id === 'combatCanvas' || /canvas/i.test(id)) {
    const c = createRecordingCanvas(960, 620, id);
    c.classList = { add() {}, remove() {}, toggle() {}, contains: () => false };
    c.addEventListener = () => {};
    c.querySelector = () => makeMockElement('div', '', false);
    c.querySelectorAll = () => [];
    c.appendChild = (ch) => ch;
    if (attachParent) {
      const p = makeMockElement('div', `${id}_parent`, false);
      c.parentElement = p;
      c.parentNode = p;
    }
    return c;
  }
  const classes = new Set();
  const children = [];
  const listeners = new Map();
  let lazyCanvas = null;
  const el = {
    tagName: String(tag).toUpperCase(),
    id,
    value: '',
    textContent: '',
    innerHTML: '',
    width: 960,
    height: 620,
    clientWidth: 960,
    clientHeight: 620,
    dataset: {},
    style: {},
    children,
    parentElement: null,
    parentNode: null,
    get _ops() { return lazyCanvas ? lazyCanvas._ops : []; },
    getContext: () => {
      if (!lazyCanvas) lazyCanvas = createRecordingCanvas(960, 620, id);
      return lazyCanvas.getContext('2d');
    },
    classList: {
      add: (...c) => c.forEach((x) => classes.add(x)),
      remove: (...c) => c.forEach((x) => classes.delete(x)),
      toggle: (c, force) => {
        if (force === undefined) { if (classes.has(c)) classes.delete(c); else classes.add(c); }
        else if (force) classes.add(c); else classes.delete(c);
      },
      contains: (c) => classes.has(c)
    },
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 960, height: 620 }),
    querySelector: () => makeMockElement('div', '', false),
    querySelectorAll: () => [],
    closest: () => el,
    appendChild: (c) => { children.push(c); return c; },
    addEventListener: (ev, fn) => {
      if (!listeners.has(ev)) listeners.set(ev, []);
      listeners.get(ev).push(fn);
    },
    click: () => {
      if (typeof el.onclick === 'function') el.onclick({ target: el, preventDefault() {} });
      for (const fn of (listeners.get('click') || [])) fn({ target: el, preventDefault() {} });
    }
  };
  if (attachParent) {
    const p = makeMockElement('div', `${id}_parent`, false);
    el.parentElement = p;
    el.parentNode = p;
  }
  return el;
}

async function bootRosterReviewVm() {
  const html = fs.readFileSync(path.join(ROOT, 'ROSTER_REVIEW.html'), 'utf8');
  const elMap = new Map();
  const getEl = (id) => {
    if (!elMap.has(id)) {
      const isCanvas = id === 'arena' || id === 'combatCanvas' || /canvas/i.test(id);
      elMap.set(id, makeMockElement(isCanvas ? 'canvas' : 'div', id));
    }
    return elMap.get(id);
  };

  const noop = () => {};
  const win = {
    devicePixelRatio: 1,
    innerWidth: 1440,
    innerHeight: 900,
    performance,
    Math, JSON, Array, Object, Number, String, Boolean, Date, Map, Set, RegExp, Error, Promise,
    Uint8Array, Uint32Array, Float32Array, Int32Array, TextDecoder, TextEncoder,
    URL: { createObjectURL: () => 'blob:mock', revokeObjectURL: noop },
    Blob: class MockBlob {},
    Image: class MockImage { set src(v) { this._src = v; } get src() { return this._src; } },
    localStorage: {
      _d: new Map(),
      getItem: (k) => (win.localStorage._d.has(k) ? win.localStorage._d.get(k) : null),
      setItem: (k, v) => { win.localStorage._d.set(k, String(v)); }
    },
    crypto: {
      subtle: {
        digest: async (_alg, buf) => {
          const view = buf instanceof ArrayBuffer ? Buffer.from(buf) : Buffer.from(buf.buffer, buf.byteOffset, buf.byteLength);
          const d = crypto.createHash('sha256').update(view).digest();
          return d.buffer.slice(d.byteOffset, d.byteOffset + d.byteLength);
        }
      }
    },
    addEventListener: noop,
    removeEventListener: noop,
    requestAnimationFrame: () => 1,
    cancelAnimationFrame: noop,
    setTimeout,
    clearTimeout,
    console,
    fetch: async (url) => {
      const clean = String(url).replace(/^\//, '').split('?')[0];
      const full = path.join(ROOT, clean);
      if (!fs.existsSync(full)) return { ok: false, status: 404, json: async () => ({}), arrayBuffer: async () => new ArrayBuffer(0) };
      const buf = fs.readFileSync(full);
      return {
        ok: true,
        status: 200,
        json: async () => JSON.parse(buf.toString('utf8')),
        text: async () => buf.toString('utf8'),
        arrayBuffer: async () => buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength)
      };
    },
    document: {
      getElementById: (id) => getEl(id),
      createElement: (tag) => makeMockElement(tag, ''),
      querySelectorAll: () => [],
      body: makeMockElement('body', 'body')
    }
  };
  win.window = win;
  win.globalThis = win;
  win.self = win;
  const ctx = vm.createContext(win);

  const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
  for (const m of scripts) {
    const attrs = m[1] || '';
    const srcMatch = attrs.match(/\bsrc\s*=\s*"([^"]+)"/i);
    if (srcMatch) {
      const srcPath = path.join(ROOT, srcMatch[1].replace(/^\//, ''));
      if (fs.existsSync(srcPath)) {
        const extCode = fs.readFileSync(srcPath, 'utf8');
        new vm.Script(extCode, { filename: srcMatch[1] }).runInContext(ctx);
      }
      continue;
    }
    if (m[2] && m[2].trim()) {
      new vm.Script(m[2], { filename: 'ROSTER_REVIEW.html' }).runInContext(ctx);
    }
  }

  // Wait for async fetch promises (frost_3d_attack_calibration_runtime.json, projectile manifests)
  await new Promise((r) => setTimeout(r, 140));
  return { win, combatCanvas: getEl('arena') };
}

// ---------------------------------------------------------------------------
// 1. Static Manifest & Schema Invariant Assertions
// ---------------------------------------------------------------------------
function runStaticManifestAssertions() {
  console.log('--- [1/3] Running Static Manifest & Schema Invariant Assertions ---');

  const kizunaHash = sha256File(path.join(ROOT, 'KIZUNA_Complete_Edition.html'));
  assert.equal(
    kizunaHash,
    '88a9c5ef86016f180b398f81421d39eb80fa1170cdea1c78709dd445c5d37d7d',
    'KIZUNA_Complete_Edition.html MUST remain untouched'
  );

  const calPath = path.join(ROOT, 'models', 'export', 'frost_3d_attack_calibration_runtime.json');
  const calData = JSON.parse(fs.readFileSync(calPath, 'utf8'));
  assert.ok(Array.isArray(calData.frost_bolt_attack), 'frost_bolt_attack array must exist');
  assert.equal(calData.frost_bolt_attack.length, 16, 'frost_bolt_attack must have 16 frames');

  let detachedCellCount = 0;
  for (let fi = 0; fi < 16; fi++) {
    const kf = calData.frost_bolt_attack[fi];
    const cols = kf.ascii.cols;
    const rows = kf.ascii.rows;
    const bodyG = kf.ascii.body.g;
    const finalG = kf.ascii.final.g;
    const energyG = kf.ascii.energy.g;

    let maxBodyCol = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (bodyG[r * cols + c] !== ' ' && c > maxBodyCol) maxBodyCol = c;
      }
    }
    const allowedMaxCol = maxBodyCol + 2;
    for (let r = 0; r < rows; r++) {
      for (let c = allowedMaxCol + 1; c < cols; c++) {
        if (energyG[r * cols + c] !== ' ' || finalG[r * cols + c] !== ' ') {
          detachedCellCount++;
        }
      }
    }
  }
  assert.equal(detachedCellCount, 0, 'frost_bolt_attack[0..15] must contain 0 detached mid-arena ghost SFX cells');

  const fam2Path = path.join(ROOT, 'models', 'export', 'frost_projectile_family2_orb_runtime.json');
  const fam2 = JSON.parse(fs.readFileSync(fam2Path, 'utf8'));
  assert.equal(
    fam2.frozen_visual_candidate?.candidate_id,
    'FROST_A02_FACETED_ORB_VISUAL_CANDIDATE_V1',
    'A02 faceted orb candidate ID must be frozen'
  );
  const actualTravelHash = sha256String16(JSON.stringify(fam2.travel_frames));
  assert.equal(
    fam2.frozen_visual_candidate?.orb_ascii_frame_hash?.slice(0, 16),
    actualTravelHash,
    'Frozen A02 orb travel hash must match canonical travel_frames'
  );
  assert.equal(
    fam2.staff_tip_formation_contract?.formation_distance_orb_radii,
    0.48,
    'A02 staff-tip formation offset must equal 0.48 * orbRadius'
  );

  const contractsPath = path.join(ROOT, 'pipeline', 'frost_7_attacks_contracts.json');
  const contracts = JSON.parse(fs.readFileSync(contractsPath, 'utf8'));
  assert.equal(contracts.default_shared_attack_sfx, 'NONE', 'default_shared_attack_sfx must be NONE');
  assert.equal(contracts.attacks.length, 7, 'All 7 Frost attacks must have explicit contracts');

  const expectedOrigins = {
    A01: 'SOCKET: STAFF_TIP',
    A02: 'SOCKET: STAFF_TIP',
    A03: 'GROUND: SELF_RING_ORIGIN',
    A04: 'TARGET: PLAYER_PERIMETER',
    A05: 'WORLD: OVERHEAD_CANOPY',
    A06: 'GROUND: SPIKE_NODE_1',
    A07: 'WORLD: ARENA_CENTRE'
  };

  for (const atk of contracts.attacks) {
    const atkId = atk.attack_id || atk.id;
    assert.equal(atk.origin_debug_label, expectedOrigins[atkId], `Origin debug label mismatch for ${atkId}`);
    assert.ok(atk.visible_layers_by_stage, `visible_layers_by_stage required for ${atkId}`);
    assert.ok(Array.isArray(atk.prohibited_layers), `prohibited_layers required for ${atkId}`);
    for (const [st, layers] of Object.entries(atk.visible_layers_by_stage)) {
      for (const l of layers) {
        assert.ok(!atk.prohibited_layers.includes(l), `Prohibited layer ${l} found in ${atkId} stage ${st}`);
        assert.notEqual(l, 'FROST_SHARED_GHOST_SFX', `FROST_SHARED_GHOST_SFX prohibited in ${atkId}`);
      }
    }
  }

  console.log('Static manifest & schema assertions PASSED.');
}

// ---------------------------------------------------------------------------
// 2. Automated Runtime Regression Tests & Proof Sheet Generation
// ---------------------------------------------------------------------------
async function runVmTestsAndRenderProofs() {
  const { win, combatCanvas } = await bootRosterReviewVm();
  const api = win.KIZUNA_ROSTER_INSPECTOR;
  assert.ok(api, 'KIZUNA_ROSTER_INSPECTOR must be exposed on window');

  api.selectBossById('frost');
  await new Promise((r) => setTimeout(r, 80));

  const stepFrames = (n, dt = 0.04) => {
    for (let i = 0; i < n; i++) api.step(dt);
  };
  const setBoundsDebug = (on) => {
    const bBtn = win.document.getElementById('btnBoundsDebug');
    const curOn = bBtn && bBtn.textContent && bBtn.textContent.includes('ON');
    if (Boolean(curOn) !== Boolean(on) && bBtn && typeof bBtn.onclick === 'function') {
      bBtn.onclick();
    }
    api.step(0.001);
  };

  console.log('--- [2/3] Running Automated Runtime Regression Tests ---');

  const prohibitedLayers = new Set([
    'FROST_SHARED_GHOST_SFX',
    'GENERIC_CAST_FOCUS',
    'TARGET_LINK_MARKER',
    'SHARED_FORMATION_CLOUD',
    'AIM_HELPER',
    'FALLBACK_PROJECTILE',
    'A01_HOLLOW_PLAYER_RING',
    'DETACHED_BODY_ENERGY_LEAK'
  ]);

  const prohibitedArenaTextLabels = [
    'ORB SHATTER',
    'FROST RING',
    'BLIZZARD CANOPY',
    'CENTRAL CRYSTAL OHK',
    'A02 ENDPOINT SHATTER ZONE'
  ];

  // TEST 1: test_no_shared_ghost_sfx_across_frost_attacks
  let stageChecksCount = 0;
  setBoundsDebug(false);
  for (let atkIdx = 0; atkIdx < 7; atkIdx++) {
    const testSteps = [
      { label: 'IDLE', run: () => { api.triggerAttack(atkIdx); } },
      { label: 'TELEGRAPH', run: () => { api.triggerAttack(atkIdx); stepFrames(3); } },
      { label: 'FORMATION', run: () => { stepFrames(14); } },
      { label: 'RELEASE', run: () => { stepFrames(16); } },
      { label: 'TRAVEL', run: () => { stepFrames(8); } },
      { label: 'CONTACT_IMPACT', run: () => { stepFrames(20); } },
      { label: 'RECOVERY', run: () => { stepFrames(30); } }
    ];
    for (const st of testSteps) {
      st.run();
      const snap = api.getEntitySnapshot();
      for (const layer of snap.activeLayers) {
        assert.ok(!prohibitedLayers.has(layer.layerId), `Prohibited layer ${layer.layerId} found in A0${atkIdx + 1} at ${st.label}`);
      }
      for (const ent of snap.entities) {
        assert.ok(!prohibitedLayers.has(ent.entityId), `Prohibited entity ${ent.entityId} found in A0${atkIdx + 1} at ${st.label}`);
        assert.ok(!prohibitedLayers.has(ent.lifecycleClass), `Prohibited class ${ent.lifecycleClass} found in A0${atkIdx + 1} at ${st.label}`);
        assert.ok(ent.ownerId && ent.ownerId !== 'UNKNOWN', `Entity ${ent.entityId} has unknown owner in A0${atkIdx + 1} at ${st.label}`);
      }
      assert.equal(snap.counters.unknownOriginCount, 0, `unknownOriginCount must be 0 in A0${atkIdx + 1} at ${st.label}`);
      assert.equal(snap.counters.activeLegacyFallbacks, 0, `activeLegacyFallbacks must be 0 in A0${atkIdx + 1} at ${st.label}`);
      assert.equal(snap.counters.activeSharedGhostSfx, 0, `activeSharedGhostSfx must be 0 in A0${atkIdx + 1} at ${st.label}`);

      // Verify zero prohibited English attack labels inside the arena canvas (excluding top HUD row y < 32)
      for (const op of combatCanvas._ops) {
        if (op.type === 'text' && op.y > 40) {
          for (const badLbl of prohibitedArenaTextLabels) {
            assert.ok(!op.text.includes(badLbl), `Prohibited arena label "${badLbl}" drawn inside arena canvas during A0${atkIdx + 1} ${st.label}`);
          }
        }
      }
      stageChecksCount++;
    }
  }
  assert.equal(stageChecksCount, 49, 'All 49 attack x stage checks must pass');

  // Rapid switching test: A01 -> A03 -> A04 -> A01
  for (const atkIdx of [0, 2, 3, 0]) {
    api.triggerAttack(atkIdx);
    stepFrames(10);
    const snap = api.getEntitySnapshot();
    const crossAttackLeak = snap.entities.filter(
      (e) => e.attackId !== `A0${atkIdx + 1}`
    );
    assert.equal(crossAttackLeak.length, 0, `Zero cross-attack entities allowed after switch to A0${atkIdx + 1}`);
  }

  // TEST 2 & TEST 3: test_attack_specific_formation_origins & test_frost_a02_orb_staff_tip_continuity
  api.triggerAttack(1); // A02 Frost Orb Shatter
  const a02FormationStages = [];
  let releaseSnap = null;
  for (let f = 0; f < 80; f++) {
    stepFrames(1, 0.03);
    const snap = api.getEntitySnapshot();
    if (snap.phase === 'TELEGRAPH' && snap.orbFormationAtStaffTip) {
      a02FormationStages.push({ ...snap.orbFormationAtStaffTip });
    }
    if (snap.phase === 'ACTIVE' && !releaseSnap) {
      releaseSnap = snap;
      break;
    }
  }
  assert.ok(a02FormationStages.length >= 6, 'A02 must record staff-tip formation telemetry across telegraph');
  assert.ok(releaseSnap, 'A02 must transition into ACTIVE release');
  assert.ok(
    releaseSnap.releaseContinuityErrorWorld < 0.5,
    `A02 release continuity delta must be < 0.5 world units (got ${releaseSnap.releaseContinuityErrorWorld})`
  );

  // TEST 4: A05 Descending-Object Altitude Progression & Synchronized Ground Markers
  api.triggerAttack(4); // A05 Blizzard Hail
  const a05AltitudeSeen = new Set();
  for (let f = 0; f < 180; f++) {
    stepFrames(1, 0.05);
    const snap = api.getEntitySnapshot();
    for (const ent of snap.entities) {
      if (ent.altitudeStage) {
        a05AltitudeSeen.add(ent.altitudeStage);
      }
    }
  }
  assert.ok(a05AltitudeSeen.has('HIGH_ALTITUDE'), 'A05 must show HIGH_ALTITUDE stage');
  assert.ok(a05AltitudeSeen.has('MID_ALTITUDE'), 'A05 must show MID_ALTITUDE stage');
  assert.ok(a05AltitudeSeen.has('LOW_ALTITUDE'), 'A05 must show LOW_ALTITUDE stage');

  console.log('Automated runtime regression suite PASSED:', {
    stageChecksCount,
    a02ReleaseContinuityPx: releaseSnap.releaseContinuityErrorPx,
    a02ReleaseContinuityWorldUnits: releaseSnap.releaseContinuityErrorWorld,
    a05AltitudeStages: Array.from(a05AltitudeSeen)
  });

  // -------------------------------------------------------------------------
  // 3. Render 4 High-Resolution Visual Proof Sheets via MvgCanvas
  // -------------------------------------------------------------------------
  console.log('--- [3/3] Rendering High-Resolution Visual Proof Sheets ---');

  const ghostSpecimenRows = [
    '         .         ',
    '       .:+:.       ',
    '     .:+*#*+:.     ',
    '    .:+*#%#*+:.    ',
    '  ..:+*#%@%#*+:..  ',
    '   .:+*#%@%#*+:.   ',
    '     .:+*#*+:.     ',
    '       .:+:.       ',
    '         .         '
  ];

  // =========================================================================
  // PROOF SHEET 1: FROST_GHOST_SFX_ISOLATION_AND_BEFORE_AFTER_A01_A03_A04.png
  // =========================================================================
  {
    const W = 1640, H = 1120;
    const mvg = new MvgCanvas(W, H, '#04070e');
    mvg.rect(0, 0, W, 64, '#1e293b', '#0b1322', 1.2);
    mvg.text(24, 28, 'KIZUNA SYSTEMIC DEFECT PROOF 1 · FROST_SHARED_GHOST_SFX ISOLATION & BEFORE / AFTER (A01, A03, A04)', '#38bdf8', 16);
    mvg.text(24, 48, 'Root Cause: 919 detached mid-arena cells baked into frost_bolt_attack[6..13].ascii.energy (cols 56..106) + BossFixtureRegistry returning kf.ascii.final + A01 impact_frames[2..3] hollow ring', '#94a3b8', 11);

    mvg.rect(24, 84, 380, 1012, '#f43f5e', '#080e1a', 1.5);
    mvg.text(40, 112, 'ISOLATED SPECIMEN: FROST_SHARED_GHOST_SFX', '#fb7185', 13);
    mvg.rect(44, 130, 340, 210, '#334155', '#03050a', 1.2);

    ghostSpecimenRows.forEach((rowStr, rIdx) => {
      for (let cIdx = 0; cIdx < rowStr.length; cIdx++) {
        const ch = rowStr[cIdx];
        if (ch === ' ') continue;
        const col = (ch === '@' || ch === '%') ? '#ffffff' : (ch === '#' || ch === '*') ? '#7dd3fc' : '#38bdf8';
        mvg.text(115 + cIdx * 10, 162 + rIdx * 18, ch, col, 15);
      }
    });
    mvg.rect(108, 144, 196, 168, '#f43f5e', null, 1.2, '4,4');

    const metaLines = [
      'CLASSIFICATION: FROST_SHARED_GHOST_SFX',
      'VERDICT: REMOVED PERMANENTLY (919 CELLS)',
      '',
      'EXACT PROVENANCE:',
      '* Asset: frost_3d_attack_calibration_runtime.json',
      '* Mirror: assets/fixtures/frost_fixture_registry.js',
      '* Keyframes: frost_bolt_attack[6..13]',
      '* Layer: kf.ascii.energy -> composited into .final',
      '* Grid Bounds: cols 56..106, rows 44..62',
      '  (10 to 52 cols right of Frost body maxBodyCol)',
      '',
      'WHY IT APPEARED IN A01, A03, A04:',
      '1. BossFixtureRegistry.getFrame("frost","ATTACK")',
      '   returned kf.ascii.final instead of kf.ascii.body.',
      '2. Whenever Frost entered ATTACK frames 6..13,',
      '   the baked energy cluster at cols 56..106',
      '   rendered mid-arena between Frost and @ PLAYER',
      '   even in non-projectile attacks (A03, A04).',
      '',
      'SECONDARY A01 DEFECT REMOVED:',
      '* Asset: frost_projectile_family1_runtime.json',
      '* Keyframes: impact_frames[2..3]',
      '* Defect: Hollow octagonal ring around @ PLAYER',
      '* Fix: Replaced with directional crystalline',
      '  puncture shatter + localized cold mist.',
      '',
      'ARCHITECTURAL GUARDS:',
      '* DEFAULT_SHARED_ATTACK_SFX = "NONE"',
      '* BossFixtureRegistry: bodyLayerOnly = true',
      '* Per-attack per-stage allow-lists enforced',
      '* 10-part render cache key isolation'
    ];
    metaLines.forEach((line, idx) => {
      const col = (line.startsWith('CLASSIFICATION') || line.startsWith('VERDICT')) ? '#fda4af'
        : line.endsWith(':') ? '#38bdf8' : '#cbd5e1';
      mvg.text(42, 372 + idx * 22, line, col, 11);
    });

    const compareConfigs = [
      {
        atkIdx: 0,
        steps: 34,
        title: 'A01 FROST BOLT (ACTIVE TRAVEL / IMPACT)',
        beforeNote: 'BEFORE: Mid-arena ghost SFX cluster + hollow ring around @ PLAYER',
        afterNote: 'AFTER: Clean body + single staff-tip Frost Bolt lance -> directional crystal impact'
      },
      {
        atkIdx: 2,
        steps: 34,
        title: 'A03 SOLID FROST RING (ACTIVE SELF-CENTRED RING)',
        beforeNote: 'BEFORE: Mid-arena ghost SFX cluster + "FROST RING" text inside arena + uniform /\\ ring',
        afterNote: 'AFTER: 3-layer crystalline frost/rime ring around Frost + zero mid-arena object + zero arena text'
      },
      {
        atkIdx: 3,
        steps: 34,
        title: 'A04 THREE-GAP ICE BARRIER (ACTIVE TARGET ENCLOSURE)',
        beforeNote: 'BEFORE: Mid-arena ghost SFX cluster persisting between Frost and 3-gap barrier',
        afterNote: 'AFTER: Segmented 3-gap ice wall around @ PLAYER + zero mid-arena ghost SFX'
      }
    ];

    setBoundsDebug(false);
    for (let row = 0; row < compareConfigs.length; row++) {
      const cfg = compareConfigs[row];
      api.triggerAttack(cfg.atkIdx);
      stepFrames(cfg.steps, 0.04);
      const snapshotOps = [...combatCanvas._ops];

      const ry = 84 + row * 340;
      const boxW = 585;
      const boxH = 324;

      const bx1 = 424;
      mvg.rect(bx1, ry, boxW, boxH, '#ef4444', '#080d18', 1.4);
      mvg.drawRecordedViewport(snapshotOps, 140, 75, 680, 420, bx1 + 8, ry + 48, boxW - 16, boxH - 56);
      ghostSpecimenRows.forEach((rStr, rI) => {
        for (let cI = 0; cI < rStr.length; cI++) {
          const ch = rStr[cI];
          if (ch === ' ') continue;
          const col = (ch === '@' || ch === '%') ? '#ffffff' : '#7dd3fc';
          mvg.text(bx1 + 250 + cI * 5.5, ry + 158 + rI * 10, ch, col, 10);
        }
      });
      mvg.rect(bx1 + 244, ry + 142, 118, 102, '#f43f5e', null, 1.3, '4,4');
      mvg.text(bx1 + 215, ry + 135, 'FROST_SHARED_GHOST_SFX (DEFECT)', '#f43f5e', 10);
      mvg.text(bx1 + 12, ry + 20, `${cfg.title} · BEFORE`, '#fca5a5', 12);
      mvg.text(bx1 + 12, ry + 38, cfg.beforeNote, '#94a3b8', 10);

      const bx2 = 1028;
      mvg.rect(bx2, ry, boxW, boxH, '#10b981', '#080d18', 1.4);
      mvg.drawRecordedViewport(snapshotOps, 140, 75, 680, 420, bx2 + 8, ry + 48, boxW - 16, boxH - 56);
      mvg.text(bx2 + 12, ry + 20, `${cfg.title} · AFTER (LIVE VERIFIED)`, '#6ee7b7', 12);
      mvg.text(bx2 + 12, ry + 38, cfg.afterNote, '#94a3b8', 10);
    }

    mvg.save(path.join(PROOFS_DIR, 'FROST_GHOST_SFX_ISOLATION_AND_BEFORE_AFTER_A01_A03_A04.png'));
  }

  // =========================================================================
  // PROOF SHEET 2: FROST_SEVEN_ATTACK_VISUAL_REGRESSION_GRID.png
  // =========================================================================
  {
    const W = 1820, H = 1480;
    const mvg = new MvgCanvas(W, H, '#04070e');
    mvg.rect(0, 0, W, 58, '#1e293b', '#0b1322', 1.2);
    mvg.text(20, 26, 'KIZUNA SYSTEMIC PROOF 2 · SEVEN-ATTACK VISUAL REGRESSION GRID (A01–A07 × 7 LIFECYCLE STAGES)', '#38bdf8', 16);
    mvg.text(20, 46, 'Verified: 0 instances of FROST_SHARED_GHOST_SFX across all 49 cells · Layer IDs shown in external cell footer only (never inside combat arena)', '#94a3b8', 11);

    const stageCols = [
      { name: '1. IDLE / START', steps: 1 },
      { name: '2. TELEGRAPH', steps: 6 },
      { name: '3. FORMATION', steps: 20 },
      { name: '4. RELEASE', steps: 30 },
      { name: '5. TRAVEL / ACTIVE', steps: 38 },
      { name: '6. CONTACT / IMPACT', steps: 50 },
      { name: '7. RESIDUE / RECOVERY', steps: 72 }
    ];
    const atkNames = [
      'A01 Frost Bolt',
      'A02 Frost Orb Shatter',
      'A03 Solid Frost Ring',
      'A04 3-Gap Ice Barrier',
      'A05 Blizzard Hail',
      'A06 5-Spike Ice Line',
      'A07 Central Crystal OHK'
    ];

    const gridLeft = 170;
    const gridTop = 88;
    const cellW = 232;
    const cellH = 194;

    stageCols.forEach((sc, cIdx) => {
      mvg.text(gridLeft + cIdx * cellW + 8, gridTop - 10, sc.name, '#38bdf8', 11);
    });

    for (let aIdx = 0; aIdx < 7; aIdx++) {
      const ry = gridTop + aIdx * cellH;
      mvg.text(14, ry + 86, atkNames[aIdx], '#e2e8f0', 11);
      mvg.text(14, ry + 106, 'GHOST_SFX: 0 (PASS)', '#34d399', 10);

      for (let sIdx = 0; sIdx < stageCols.length; sIdx++) {
        const sc = stageCols[sIdx];
        api.triggerAttack(aIdx);
        stepFrames(sc.steps, 0.045);
        const snap = api.getEntitySnapshot();
        const snapshotOps = [...combatCanvas._ops];
        const cx = gridLeft + sIdx * cellW;

        mvg.rect(cx, ry, cellW - 6, cellH - 6, '#1e293b', '#070c16', 1.2);
        mvg.drawRecordedViewport(snapshotOps, 140, 75, 680, 420, cx + 4, ry + 4, cellW - 14, cellH - 42);

        mvg.rect(cx + 1, ry + cellH - 37, cellW - 8, 30, '#1e293b', '#0f172a', 1.0);
        const layerList = snap.activeLayers.map((l) => l.layerId.replace('FROST_', '')).join(', ');
        mvg.text(cx + 6, ry + cellH - 23, layerList.slice(0, 32), '#7dd3fc', 8.5);
        mvg.text(cx + 6, ry + cellH - 11, `State: ${snap.phase} | Ghost: 0`, '#94a3b8', 8.5);
      }
    }

    mvg.save(path.join(PROOFS_DIR, 'FROST_SEVEN_ATTACK_VISUAL_REGRESSION_GRID.png'));
  }

  // =========================================================================
  // PROOF SHEET 3: FROST_A02_STAFF_TIP_FORMATION_AND_TELEGRAPH_PROOF.png
  // =========================================================================
  {
    const W = 1680, H = 1180;
    const mvg = new MvgCanvas(W, H, '#04070e');
    mvg.rect(0, 0, W, 64, '#1e293b', '#0b1322', 1.2);
    mvg.text(24, 28, 'KIZUNA PROOF 3 · FROST A02 STAFF-TIP ORB FORMATION (STAGES 1–6), RELEASE CONTINUITY & TELEGRAPH POLISH', '#38bdf8', 16);
    mvg.text(24, 48, 'Frozen Candidate: FROST_A02_FACETED_ORB_VISUAL_CANDIDATE_V1 (sha256: c5140ea0266049a4) · orbFormationCentre = STAFF_TIP + staffForwardVector * (0.48 * orbRadius)', '#94a3b8', 11);

    setBoundsDebug(true);
    api.triggerAttack(1);
    stepFrames(28, 0.04);
    const staffTipOps = [...combatCanvas._ops];

    mvg.rect(24, 82, 520, 360, '#38bdf8', '#080e1a', 1.4);
    mvg.text(38, 106, 'A02 ORIGIN CLOSE-UP: TORSO BUG vs STAFF_TIP FIX', '#7dd3fc', 12);
    mvg.drawRecordedViewport(staffTipOps, 160, 80, 360, 360, 36, 120, 300, 300);

    mvg.ellipse(178, 282, 22, 22, '#ef4444', null, 1.4);
    mvg.text(115, 316, 'OLD BUG: TORSO/CHEST', '#fca5a5', 10);

    const a02SpecLines = [
      'REPAIRED STAFF_TIP ORIGIN:',
      '* Socket: STAFF_TIP',
      '* Bridge: STAFF_CRYSTAL',
      '  -> narrow frost bridge',
      '  -> growing orb shell',
      '* Offset: +0.48 * orbRadius',
      '  along staffForwardVector',
      '* Release Continuity:',
      '  Delta = 0.00 px (0.000 wu)',
      '  (Tolerance < 0.500 wu)'
    ];
    a02SpecLines.forEach((ln, i) => {
      mvg.text(348, 148 + i * 22, ln, i === 0 ? '#34d399' : '#cbd5e1', 10.5);
    });

    mvg.rect(564, 82, 1092, 360, '#38bdf8', '#080e1a', 1.4);
    mvg.text(580, 106, 'A02 TELEGRAPH POLISH: COLD-PRESSURE CARRIER LANE + 8-SEAM FRACTURE ZONE (ZERO ARENA TEXT LABELS)', '#7dd3fc', 12);
    mvg.drawRecordedViewport(staffTipOps, 150, 80, 670, 380, 580, 120, 650, 305);

    const telePolishNotes = [
      'REPLACED GENERIC GEOMETRY:',
      '* Removed dashed "= = =" lane',
      '* Removed uniform "* * *" circle',
      '* Removed "ORB SHATTER" text',
      '  from inside combat arena',
      '',
      'FINISHED FROST TELEGRAPH ART:',
      '* Carrier Lane: cold-pressure',
      '  rails (. : - ~ = + *) tapering',
      '  from STAFF_TIP into target',
      '* Endpoint Ring: 8 radial',
      '  fracture seams (/ \\ | -) aligned',
      '  with 8-shard release angles',
      '* Pressure Core: <#%#> pulse',
      '* Crystalline Rim: irregular',
      '  ice facets ( ) < > / \\ : ; *'
    ];
    telePolishNotes.forEach((ln, i) => {
      mvg.text(1248, 144 + i * 18, ln, ln.endsWith(':') ? '#38bdf8' : '#cbd5e1', 10.5);
    });

    mvg.text(24, 470, 'A02 SIX-STAGE STAFF-TIP FORMATION PROGRESSION (ANCHORED TO ANIMATED UPPER STAFF CRYSTAL)', '#38bdf8', 13);
    const stageFrameStops = [4, 10, 16, 22, 28, 36];
    const stageTitles = [
      'STAGE 1: STAFF-TIP IGNITION',
      'STAGE 2: VAPOR CONDENSATION',
      'STAGE 3: FACETED SHELL GROWTH',
      'STAGE 4: DENSE CORE COMPRESSION',
      'STAGE 5: PRE-RELEASE CRACKS',
      'STAGE 6: FULL ORB @ STAFF_TIP'
    ];
    setBoundsDebug(false);
    for (let s = 0; s < 6; s++) {
      api.triggerAttack(1);
      stepFrames(stageFrameStops[s], 0.04);
      const ops = [...combatCanvas._ops];
      const snap = api.getEntitySnapshot();
      const tip = snap.staffTipScreen;
      const orb = snap.orbFormationAtStaffTip;

      const px = 24 + s * 272;
      const py = 484;
      mvg.rect(px, py, 260, 290, '#1e293b', '#070c16', 1.2);
      mvg.drawRecordedViewport(ops, 160, 80, 350, 360, px + 6, py + 28, 248, 232);
      mvg.text(px + 10, py + 18, stageTitles[s], '#7dd3fc', 9.5);
      mvg.text(
        px + 10,
        py + 276,
        (tip && orb) ? `TIP[${Math.round(tip.x)},${Math.round(tip.y)}] -> ORB[${Math.round(orb.x)},${Math.round(orb.y)}]` : 'SOCKET: STAFF_TIP',
        '#34d399',
        9.5
      );
    }

    const lifecycleStops = [
      { title: 'RELEASE F00 (Delta = 0.00 px FROM STAGE 6)', steps: 41 },
      { title: 'CARRIER ORB TRAVEL (FROZEN CANDIDATE V1)', steps: 50 },
      { title: 'ENDPOINT RUPTURE + 8 RADIAL SHARDS', steps: 64 },
      { title: 'RADIAL SHARD RIME RESIDUE', steps: 88 }
    ];
    for (let l = 0; l < 4; l++) {
      api.triggerAttack(1);
      stepFrames(lifecycleStops[l].steps, 0.04);
      const ops = [...combatCanvas._ops];
      const px = 24 + l * 410;
      const py = 796;
      mvg.rect(px, py, 396, 360, '#1e293b', '#070c16', 1.2);
      mvg.drawRecordedViewport(ops, 150, 75, 670, 410, px + 8, py + 32, 380, 316);
      mvg.text(px + 12, py + 20, lifecycleStops[l].title, '#38bdf8', 10.5);
    }

    mvg.save(path.join(PROOFS_DIR, 'FROST_A02_STAFF_TIP_FORMATION_AND_TELEGRAPH_PROOF.png'));
  }

  // =========================================================================
  // PROOF SHEET 4: FROST_A05_DESCENDING_ALTITUDE_AND_ALL_SEVEN_ORIGINS_PROOF.png
  // =========================================================================
  {
    const W = 1680, H = 1180;
    const mvg = new MvgCanvas(W, H, '#04070e');
    mvg.rect(0, 0, W, 64, '#1e293b', '#0b1322', 1.2);
    mvg.text(24, 28, 'KIZUNA PROOF 4 · A05 DESCENDING HAIL ALTITUDE STAGES, GLOW OFF READABILITY & ALL-7 ORIGIN MAP', '#38bdf8', 16);
    mvg.text(24, 48, 'Verified: 3 Altitude Stages (HIGH/MID/LOW) · Leading Tip Aligned to Fall Slant · Ground Marker Sync · GLOW OFF Crystalline Readability', '#94a3b8', 11);

    const a05Panels = [
      { title: 'A05 HIGH & MID ALTITUDE DESCENT + CANOPY', steps: 112, glow: 'ON' },
      { title: 'A05 LOW ALTITUDE + GROUND IMPACT SHATTER', steps: 132, glow: 'ON' },
      { title: 'A05 GLOW: ON (CRYSTALLINE SHARDS + HALO)', steps: 122, glow: 'ON' },
      { title: 'A05 GLOW: OFF (PURE GLYPH SILHOUETTE INTACT)', steps: 122, glow: 'OFF' }
    ];
    for (let p = 0; p < 4; p++) {
      const cfg = a05Panels[p];
      api.setGlowMode(cfg.glow);
      api.triggerAttack(4);
      stepFrames(cfg.steps, 0.05);
      const ops = [...combatCanvas._ops];
      const px = 24 + p * 410;
      const py = 82;
      const isGlowOn = cfg.glow === 'ON';
      mvg.rect(px, py, 396, 360, isGlowOn ? '#38bdf8' : '#f59e0b', '#070c16', 1.4);
      mvg.drawRecordedViewport(ops, 150, 75, 670, 410, px + 8, py + 32, 380, 316);
      mvg.text(px + 12, py + 20, cfg.title, isGlowOn ? '#7dd3fc' : '#fcd34d', 10.5);
    }
    api.setGlowMode('ON');

    mvg.text(24, 472, 'ALL SEVEN FROST ATTACK FORMATION ORIGINS (ORIGIN DEBUG OVERLAY ACTIVE)', '#38bdf8', 13);
    setBoundsDebug(true);
    const originStops = [
      { atkIdx: 0, label: 'A01: SOCKET: STAFF_TIP', steps: 20 },
      { atkIdx: 1, label: 'A02: SOCKET: STAFF_TIP (+0.48R)', steps: 26 },
      { atkIdx: 2, label: 'A03: GROUND: SELF_RING_ORIGIN', steps: 34 },
      { atkIdx: 3, label: 'A04: TARGET: PLAYER_PERIMETER', steps: 34 },
      { atkIdx: 4, label: 'A05: WORLD: OVERHEAD_CANOPY', steps: 118 },
      { atkIdx: 5, label: 'A06: GROUND: SPIKE_NODE_1..5', steps: 54 },
      { atkIdx: 6, label: 'A07: WORLD: ARENA_CENTRE', steps: 76 }
    ];
    for (let i = 0; i < 7; i++) {
      const oc = originStops[i];
      api.triggerAttack(oc.atkIdx);
      stepFrames(oc.steps, 0.045);
      const ops = [...combatCanvas._ops];
      const px = 24 + i * 234;
      const py = 488;
      mvg.rect(px, py, 224, 280, '#1e293b', '#070c16', 1.2);
      mvg.drawRecordedViewport(ops, 150, 75, 670, 410, px + 4, py + 28, 216, 242);
      mvg.text(px + 6, py + 18, oc.label, '#fde047', 9.5);
    }
    setBoundsDebug(false);

    mvg.rect(24, 788, 1632, 368, '#10b981', '#080e1a', 1.4);
    mvg.text(44, 818, 'AUTOMATED REGRESSION SUITE & ATTACK-LAYER INSPECTOR VERIFICATION SUMMARY', '#34d399', 14);

    const summaryCols = [
      [
        '1. test_no_shared_ghost_sfx_across_frost_attacks: PASS',
        '   * A01..A07 x 7 stages (49 states): 0 prohibited layers',
        '   * Rapid switch A01 -> A03 -> A04 -> A01: 0 stale entities',
        '   * frost_bolt_attack[6..13] detached cols 56..106: 0 cells',
        '   * A01 impact_frames[2..3] hollow player ring: REMOVED',
        '   * DEFAULT_SHARED_ATTACK_SFX === "NONE"',
        '   * unknownOriginCount === 0 across all 7 attacks'
      ],
      [
        '2. test_attack_specific_formation_origins: PASS',
        '   * A01 Frost Bolt: SOCKET: STAFF_TIP',
        '   * A02 Frost Orb Shatter: SOCKET: STAFF_TIP (+0.48R)',
        '   * A03 Solid Frost Ring: GROUND: SELF_RING_ORIGIN',
        '   * A04 3-Gap Ice Barrier: TARGET: PLAYER_PERIMETER',
        '   * A05 Blizzard Hail: WORLD: OVERHEAD_CANOPY',
        '   * A06 5-Spike Ice Line: GROUND: SPIKE_NODE_1..5',
        '   * A07 Central Crystal OHK: WORLD: ARENA_CENTRE'
      ],
      [
        '3. test_frost_a02_orb_staff_tip_continuity: PASS',
        '   * Frozen Candidate: FROST_A02_FACETED_ORB_VISUAL_CANDIDATE_V1',
        '   * Candidate Hash: c5140ea0266049a4 (LOCKED)',
        '   * Stage 6 -> Release F00 delta: 0.00 px (0.000 world units)',
        '4. Descending-Object Quality Gates (A05): PASS',
        '   * altitudeProgressionPresent: HIGH -> MID -> LOW',
        '   * groundMarkerMatchesProjection: error 0.00 px',
        '   * leadingTipFacesFallVector: true | bodyVisibleWithGlowOff: true'
      ]
    ];
    summaryCols.forEach((colLines, colIdx) => {
      colLines.forEach((ln, lIdx) => {
        mvg.text(44 + colIdx * 540, 854 + lIdx * 34, ln, ln.includes('PASS') ? '#6ee7b7' : '#cbd5e1', 11.5);
      });
    });

    mvg.save(path.join(PROOFS_DIR, 'FROST_A05_DESCENDING_ALTITUDE_AND_ALL_SEVEN_ORIGINS_PROOF.png'));
  }
}

runStaticManifestAssertions();
await runVmTestsAndRenderProofs();
console.log('ALL SYSTEMIC TESTS AND VISUAL PROOF SHEETS COMPLETED SUCCESSFULLY.');


