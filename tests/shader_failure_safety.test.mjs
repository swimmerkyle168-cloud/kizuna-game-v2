import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import {
  ASCII_POST_VERTEX_SHADER,
  ASCII_POST_FRAGMENT_SHADER,
  validateGlslProgram,
  formatShaderErrorReport,
  reportShaderFailure,
  clearShaderFailure,
  getGlobalShaderDiagnostics,
  subscribeShaderDiagnostics,
  syncShaderDiagnosticBanner,
  createWebglAsciiRenderer,
} from '../src/shared/webgl_ascii_shader.mjs';

function makeMockGl({ failVert = false, failFrag = false, failLink = false } = {}) {
  const deleted = [];
  let seq = 1;
  return {
    VERTEX_SHADER: 0x8b31,
    FRAGMENT_SHADER: 0x8b30,
    COMPILE_STATUS: 0x8b81,
    LINK_STATUS: 0x8b82,
    deleted,
    createShader(type) {
      return { id: seq++, type, src: '' };
    },
    shaderSource(sh, src) {
      sh.src = src;
    },
    compileShader(sh) {
      sh.compiled = true;
    },
    getShaderParameter(sh) {
      if (sh.type === 0x8b31 && failVert) return false;
      if (sh.type === 0x8b30 && failFrag) return false;
      return true;
    },
    getShaderInfoLog(sh) {
      if (sh.type === 0x8b31 && failVert) return 'ERROR: 0:3: vertex syntax error';
      if (sh.type === 0x8b30 && failFrag) return 'ERROR: 0:42: undefined symbol foo';
      return '';
    },
    createProgram() {
      return { id: seq++ };
    },
    attachShader() {},
    linkProgram(p) {
      p.linked = !failLink;
    },
    getProgramParameter(p) {
      return Boolean(p.linked);
    },
    getProgramInfoLog(p) {
      return p.linked ? '' : 'ERROR: varying vUv mismatch';
    },
    deleteShader(sh) { deleted.push(`shader:${sh.id}`); },
    deleteProgram(p) { deleted.push(`program:${p.id}`); },
  };
}

function makeMinimalDom() {
  const nodes = new Map();
  function makeEl(tag) {
    const el = {
      tagName: String(tag).toUpperCase(),
      id: '',
      children: [],
      parentNode: null,
      style: {},
      dataset: {},
      attrs: {},
      listeners: {},
      _text: '',
      setAttribute(k, v) { this.attrs[k] = String(v); },
      getAttribute(k) { return this.attrs[k] ?? null; },
      addEventListener(evt, fn) {
        if (!this.listeners[evt]) this.listeners[evt] = [];
        this.listeners[evt].push(fn);
      },
      appendChild(child) {
        child.parentNode = this;
        this.children.push(child);
        if (child.id) nodes.set(child.id, child);
        return child;
      },
      removeChild(child) {
        const idx = this.children.indexOf(child);
        if (idx >= 0) this.children.splice(idx, 1);
        child.parentNode = null;
        if (child.id) nodes.delete(child.id);
      },
      set textContent(v) {
        this._text = String(v);
        if (v === '') {
          for (const ch of this.children) ch.parentNode = null;
          this.children = [];
        }
      },
      get textContent() {
        return this.children.length > 0 ? this.children.map((c) => c.textContent).join(' | ') : this._text;
      },
    };
    return el;
  }
  const body = makeEl('body');
  const doc = {
    body,
    createElement: (tag) => makeEl(tag),
    getElementById: (id) => nodes.get(id) || null,
  };
  return doc;
}

test('validateGlslProgram detects vertex, fragment, link errors and cleans up handles', () => {
  const badVert = makeMockGl({ failVert: true });
  const rVert = validateGlslProgram(badVert, 'broken', 'ok', 'vert_test');
  assert.equal(rVert.ok, false);
  assert.equal(rVert.stage, 'vertex_compile');
  assert.match(rVert.message, /vertex syntax error/);
  assert.ok(badVert.deleted.includes('shader:1'));

  const badFrag = makeMockGl({ failFrag: true });
  const rFrag = validateGlslProgram(badFrag, 'ok', 'broken', 'frag_test');
  assert.equal(rFrag.ok, false);
  assert.equal(rFrag.stage, 'fragment_compile');
  assert.match(rFrag.message, /undefined symbol foo/);
  assert.equal(badFrag.deleted.length, 2);

  const badLink = makeMockGl({ failLink: true });
  const rLink = validateGlslProgram(badLink, 'ok', 'ok', 'link_test');
  assert.equal(rLink.ok, false);
  assert.equal(rLink.stage, 'program_link');
  assert.match(rLink.message, /vUv mismatch/);
  assert.equal(badLink.deleted.length, 3);

  const goodGl = makeMockGl();
  const rOk = validateGlslProgram(goodGl, ASCII_POST_VERTEX_SHADER, ASCII_POST_FRAGMENT_SHADER, 'post_ok');
  assert.equal(rOk.ok, true);
  assert.equal(goodGl.deleted.length, 3);
});

test('reportShaderFailure & clearShaderFailure notify subscribers and manage banner lifecycle cleanly', () => {
  const events = [];
  const unsub = subscribeShaderDiagnostics((snap) => events.push(snap));
  try {
    const snapErr = reportShaderFailure({
      rendererId: 'test_renderer',
      stage: 'fragment_compile',
      label: 'post_override',
      fragmentLog: 'ERROR: 0:12: bad glsl',
      preservedLastGood: true,
      fallbackMode: 'preserved_last_shader',
    });
    assert.equal(snapErr.healthy, false);
    assert.equal(snapErr.errorCount, 1);
    assert.equal(snapErr.lastError.preservedLastGood, true);
    assert.equal(globalThis.__KIZUNA_SHADER_DIAG__.healthy, false);

    const doc = makeMinimalDom();
    const banner = syncShaderDiagnosticBanner(doc);
    assert.ok(banner);
    assert.equal(banner.id, 'kizuna-shader-diag-banner');
    assert.equal(banner.getAttribute('role'), 'alert');
    assert.equal(banner.dataset.shaderError, 'true');
    assert.match(banner.textContent, /LAST WORKING SHADER PRESERVED/);
    assert.match(banner.textContent, /bad glsl/);

    const snapCleared = clearShaderFailure('test_renderer');
    assert.equal(snapCleared.healthy, true);
    assert.equal(snapCleared.errorCount, 0);
    const removed = syncShaderDiagnosticBanner(doc);
    assert.equal(removed, null);
    assert.equal(doc.getElementById('kizuna-shader-diag-banner'), null);
    assert.ok(events.length >= 2);
  } finally {
    clearShaderFailure('test_renderer');
    unsub();
  }
});

test('Node non-WebGL fallback renderer exposes shaderHealth and diagnostics without throwing', () => {
  const r = createWebglAsciiRenderer({ rendererId: 'node_unit', width: 640, height: 360 });
  assert.equal(r.supported, false);
  const health = r.getShaderHealth();
  assert.equal(health.ok, false);
  assert.equal(health.fallbackMode, 'fallback_2d');
  assert.equal(r.getDiagnostics().shaderHealth.fallbackMode, 'fallback_2d');
  const upd = r.updatePostShader('void main(){}');
  assert.equal(upd.ok, false);
  r.dispose();
});

test('play, sandbox, forge and three_world_scenes integrate shader failure diagnostics and badge gating', () => {
  const root = process.cwd();
  const playHtml = fs.readFileSync(path.join(root, 'KIZUNA.html'), 'utf8');
  const sandboxHtml = fs.readFileSync(path.join(root, 'KIZUNA_CREATOR_SANDBOX.html'), 'utf8');
  const forgeHtml = fs.readFileSync(path.join(root, 'KIZUNA_CHARACTER_FORGE.html'), 'utf8');
  const threeWorld = fs.readFileSync(path.join(root, 'src/shared/three_world_scenes.mjs'), 'utf8');

  assert.match(playHtml, /subscribeShaderDiagnostics/);
  assert.match(playHtml, /SHADER ERROR/);

  assert.match(sandboxHtml, /subscribeShaderDiagnostics/);
  assert.match(sandboxHtml, /DATA\.renderError/);
  assert.match(sandboxHtml, /SHADER DIAGNOSTIC/);

  assert.match(forgeHtml, /rendererId:\s*'character_forge'/);
  assert.match(forgeHtml, /forge-viewport-fallback/);
  assert.match(forgeHtml, /SHADER DIAGNOSTIC/);

  assert.match(threeWorld, /rendererId:\s*'title_cathedral'/);
  assert.match(threeWorld, /rendererId:\s*'arena_biome'/);
  assert.match(threeWorld, /shaderDiagnostics:\s*getGlobalShaderDiagnostics\(\)/);
});
