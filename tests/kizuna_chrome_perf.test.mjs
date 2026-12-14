import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { KpackStreamer, encodePackedFrameToRle } from '../src/game/kpack_streamer.mjs';
import { renderArenaFrame } from '../src/game/arena_renderer.mjs';
import { createCombatState } from '../src/game/combat_engine.mjs';
import { createDirectorState, spawnWaveEncounter } from '../src/game/boss_director.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

function countMatches(filePath, regex) {
  const txt = fs.readFileSync(path.join(ROOT, filePath), 'utf8');
  return (txt.match(regex) || []).length;
}

test('1. Zero ctx.filter, shadowBlur, and per-frame createRadialGradient across render loops', () => {
  const zeroAllFiles = [
    'src/game/arena_renderer.mjs',
    'KIZUNA_CREATOR_SANDBOX.html',
    'kizuna-2-handoff/KIZUNA_CREATOR_SANDBOX.html',
    'kizuna-2-handoff/scripts/lib/kizuna_modular_fx_2d.mjs',
    'kizuna-2-handoff/scripts/lib/kizuna_stage2_combat_2d.mjs',
  ];
  for (const rel of zeroAllFiles) {
    assert.equal(countMatches(rel, /ctx\.filter/g), 0, `${rel} must have 0 ctx.filter`);
    assert.equal(countMatches(rel, /shadowBlur/g), 0, `${rel} must have 0 shadowBlur`);
    assert.equal(countMatches(rel, /createRadialGradient/g), 0, `${rel} must have 0 createRadialGradient`);
  }

  // Forge: 0 ctx.filter, 0 shadowBlur, and only 1 boot-time contactShadowTex createRadialGradient outside mainAnimLoop
  assert.equal(countMatches('KIZUNA_CHARACTER_FORGE.html', /ctx\.filter/g), 0);
  assert.equal(countMatches('KIZUNA_CHARACTER_FORGE.html', /shadowBlur/g), 0);
  assert.equal(countMatches('KIZUNA_CHARACTER_FORGE.html', /createRadialGradient/g), 1);

  // Parity lock between root and handoff sandbox
  const rootBuf = fs.readFileSync(path.join(ROOT, 'KIZUNA_CREATOR_SANDBOX.html'));
  const handoffBuf = fs.readFileSync(path.join(ROOT, 'kizuna-2-handoff/KIZUNA_CREATOR_SANDBOX.html'));
  assert.ok(rootBuf.equals(handoffBuf), 'Root and handoff KIZUNA_CREATOR_SANDBOX.html must remain byte-identical');
});

test('2. Pre-baked flash, corpse, and radial stamps obey KpackStreamer LRU cap & zero evicted canvases', () => {
  const createdCanvases = [];
  const prevDoc = globalThis.document;
  globalThis.document = {
    createElement(tag) {
      if (tag === 'canvas') {
        const c = {
          width: 0,
          height: 0,
          getContext() {
            return {
              save() {}, restore() {}, scale() {}, drawImage() {}, fillRect() {}, beginPath() {}, arc() {}, fill() {},
              fillText() {},
              createRadialGradient() { return { addColorStop() {} }; },
              getImageData(_x, _y, w, h) {
                const d = new Uint8ClampedArray(Math.max(4, w * h * 4));
                d[0] = 80; d[1] = 100; d[2] = 140; d[3] = 255;
                return { width: w, height: h, data: d };
              },
              putImageData() {},
            };
          },
        };
        createdCanvases.push(c);
        return c;
      }
      return {};
    },
  };

  try {
    const streamer = new KpackStreamer('/models/pack', 16, 3);
    const palette = [];
    const lookup = new Map();
    const rle = encodePackedFrameToRle({ cols: 8, rows: 6, g: '  ####  '.repeat(6), p: ['#38bdf8'], ci: new Array(24).fill(0) }, lookup, palette);

    const baseBmp = streamer.getFrameBitmap('boss_frost', 'frost:neutral:S', rle, palette);
    const flashBmp = streamer.getDerivedStamp(baseBmp, 'flash');
    const corpseBmp = streamer.getDerivedStamp(baseBmp, 'corpse');
    assert.ok(flashBmp && flashBmp._effectKind === 'flash');
    assert.ok(corpseBmp && corpseBmp._effectKind === 'corpse');
    assert.equal(streamer.getDerivedStamp(baseBmp, 'flash'), flashBmp, 'flash stamp must be LRU cache hit on repeat');

    const rad1 = streamer.getRadialStamp('hero_light:270', 64, 64, 32, 32, 4, 32, 32, 32, [[0, '#fff'], [1, 'rgba(0,0,0,0)']]);
    assert.equal(streamer.getRadialStamp('hero_light:270', 64, 64, 32, 32, 4, 32, 32, 32, []), rad1);

    // Fill past maxBitmaps (16) and verify LRU cap & canvas zeroing
    for (let i = 0; i < 24; i++) {
      streamer.getFrameBitmap('boss_frost', `extra:${i}`, rle, palette);
    }
    assert.equal(streamer.getCacheStats().cachedBitmaps, 16);
    assert.ok(createdCanvases.some((c) => c.width === 0 && c.height === 0), 'evicted canvases must be reset to 0x0');
  } finally {
    globalThis.document = prevDoc;
  }
});

test('3. Non-blocking requestFrameBitmap queues work, returns nearest cached fallback, and drains in <= 4ms slices', () => {
  const prevDoc = globalThis.document;
  let fillTextCount = 0;
  globalThis.document = {
    createElement() {
      return {
        width: 0,
        height: 0,
        getContext() {
          return {
            save() {}, restore() {}, scale() {}, drawImage() {}, fillRect() {}, beginPath() {}, arc() {}, fill() {},
            fillText() { fillTextCount++; },
            createRadialGradient() { return { addColorStop() {} }; },
            getImageData(_x, _y, w, h) { return { width: w, height: h, data: new Uint8ClampedArray(Math.max(4, w * h * 4)) }; },
            putImageData() {},
          };
        },
      };
    },
  };

  try {
    const streamer = new KpackStreamer('/models/pack', 64, 3);
    const palette = [];
    const lookup = new Map();
    const rleNeutral = encodePackedFrameToRle({ cols: 10, rows: 6, g: '  ####    '.repeat(6), p: ['#7dd3fc'], ci: new Array(24).fill(0) }, lookup, palette);
    const rleAtk0 = encodePackedFrameToRle({ cols: 10, rows: 6, g: '  @@@@    '.repeat(6), p: ['#38bdf8'], ci: new Array(24).fill(0) }, lookup, palette);

    // Pre-warm boss pack and drain
    const queued = streamer.prewarmBossPack('boss_frost', {
      bossId: 'frost',
      palette,
      neutral: { S: rleNeutral },
      attacks: { S: { A01: [rleAtk0] } },
      projectiles: {},
    });
    assert.equal(queued, 2);
    assert.equal(streamer.rasterQueue.size, 2);

    const drained = streamer.flushRasterQueue(4.0);
    assert.equal(drained, 2);
    assert.equal(streamer.rasterQueue.size, 0);

    // Request uncached frame A01:S:1 -> must NOT rasterize synchronously, must return fallback A01:S:0!
    const beforeFillText = fillTextCount;
    const fb = streamer.requestFrameBitmap('boss_frost', 'frost:A01:S:1', rleAtk0, palette, 2.6, 4.05, ['frost:A01:S:0', 'frost:neutral:S'], 3);
    assert.equal(fillTextCount, beforeFillText, 'requestFrameBitmap must not rasterize synchronously on render path');
    assert.ok(fb && fb._cacheKey === 'frost:A01:S:0', 'must return nearest already-cached frame immediately');
    assert.equal(streamer.rasterQueue.size, 1);

    streamer.flushRasterQueue(4.0);
    const exact = streamer.requestFrameBitmap('boss_frost', 'frost:A01:S:1', rleAtk0, palette, 2.6, 4.05, ['frost:A01:S:0'], 3);
    assert.ok(exact && exact._cacheKey === 'frost:A01:S:1');
  } finally {
    globalThis.document = prevDoc;
  }
});

test('4. Arena renderer executes zero ctx.filter and zero createRadialGradient during live boss frame', () => {
  const prevDoc = globalThis.document;
  let mainFilterDraws = 0;
  let mainRadialGradients = 0;
  let mainShadowBlurs = 0;
  globalThis.document = {
    createElement() {
      return {
        width: 0,
        height: 0,
        getContext() {
          return {
            save() {}, restore() {}, scale() {}, drawImage() {}, fillRect() {}, strokeRect() {}, beginPath() {},
            moveTo() {}, lineTo() {}, arc() {}, ellipse() {}, rect() {}, roundRect() {}, fill() {}, stroke() {},
            clip() {}, translate() {}, rotate() {}, setLineDash() {}, fillText() {}, strokeText() {},
            measureText() { return { width: 20 }; },
            createLinearGradient() { return { addColorStop() {} }; },
            createRadialGradient() { return { addColorStop() {} }; },
            getImageData(_x, _y, w, h) { return { width: w, height: h, data: new Uint8ClampedArray(Math.max(4, w * h * 4)) }; },
            putImageData() {},
          };
        },
      };
    },
  };

  try {
    const streamer = new KpackStreamer('/models/pack', 128, 3);
    const director = createDirectorState();
    const state = createCombatState();
    spawnWaveEncounter(state, director, 2);
    state.player.hp = 10;
    state.player.maxHp = 100;
    state.zones.push({ kind: 'frost_blizzard', x: 600, y: 340, radius: 160, lifeFrames: 5, maxLifeFrames: 120 });

    let _filter = 'none';
    let _sb = 0;
    const mainCtx = {
      set filter(v) { _filter = v; },
      get filter() { return _filter; },
      set shadowBlur(v) { _sb = v; if (v > 0) mainShadowBlurs++; },
      get shadowBlur() { return _sb; },
      save() {}, restore() {}, scale() {}, translate() {}, rotate() {}, clip() {}, setLineDash() {},
      beginPath() {}, closePath() {}, moveTo() {}, lineTo() {}, quadraticCurveTo() {}, arc() {}, ellipse() {}, rect() {}, roundRect() {},
      fill() {}, stroke() {}, fillRect() {}, strokeRect() {}, fillText() {}, strokeText() {},
      measureText() { return { width: 20 }; },
      createLinearGradient() { return { addColorStop() {} }; },
      createRadialGradient() { mainRadialGradients++; return { addColorStop() {} }; },
      drawImage() { if (_filter && _filter !== 'none') mainFilterDraws++; },
    };

    for (let t = 0; t < 20; t++) {
      state.tick = t;
      renderArenaFrame(mainCtx, state, director, streamer, { colorblindMode: 'off' });
    }
    assert.equal(mainFilterDraws, 0);
    assert.equal(mainRadialGradients, 0);
    assert.equal(mainShadowBlurs, 0);
  } finally {
    globalThis.document = prevDoc;
  }
});

test('5. 3D Forge preserves all software-GL crash mitigations and bounded ASCII body LRU', () => {
  const forgeHtml = fs.readFileSync(path.join(ROOT, 'KIZUNA_CHARACTER_FORGE.html'), 'utf8');
  assert.ok(forgeHtml.includes('const isSoftwareGl ='), 'software-GL detection intact');
  assert.ok(forgeHtml.includes('antialias: !isSoftwareGl'), 'antialias false on software-GL intact');
  assert.ok(forgeHtml.includes('renderer.setPixelRatio(isSoftwareGl ? 1'), 'pixelRatio 1 on software-GL intact');
  assert.ok(forgeHtml.includes('pmrem.dispose()'), 'PMREM disposal intact');
  assert.ok(forgeHtml.includes('disposeRigResources(appState.rig)'), 'rig geometry/material disposal intact');
  assert.ok(forgeHtml.includes('setTimeout(() => requestAnimationFrame(mainAnimLoop), 95)'), '95ms software-GL throttle intact');
  assert.ok(forgeHtml.includes('FORGE_ASCII_BODY_LRU'), 'bounded Forge ASCII body LRU cache present');
});
