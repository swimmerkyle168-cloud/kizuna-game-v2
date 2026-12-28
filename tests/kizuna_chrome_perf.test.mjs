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

test('1. Zero ctx.filter, shadowBlur, and per-frame createRadialGradient across render loops', async () => {
  const zeroAllFiles = [
    'src/game/arena_renderer.mjs',
    'KIZUNA_CREATOR_SANDBOX.html',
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

  // CMP-22 SHA-256 lock on canonical Creator Sandbox
  const { createHash } = await import('node:crypto');
  const locks = JSON.parse(fs.readFileSync(path.join(ROOT, 'pipeline/approved_protected_locks.json'), 'utf8'));
  const archiveRel = 'pipeline/archive/KIZUNA_CREATOR_SANDBOX.pre_upgrade.html';
  const rootBuf = fs.readFileSync(path.join(ROOT, archiveRel));
  const rootSha = createHash('sha256').update(rootBuf).digest('hex');
  assert.equal(rootSha, locks.files[archiveRel].sha256, 'Immutable pre-upgrade KIZUNA_CREATOR_SANDBOX archive must match CMP-22 SHA-256 lock');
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
  const shaderSrc = fs.readFileSync(path.join(ROOT, 'src/shared/webgl_ascii_shader.mjs'), 'utf8');
  assert.ok(
    forgeHtml.includes('pmrem.dispose()') || (forgeHtml.includes('applyUnifiedStudioEnvironment') && shaderSrc.includes('pmrem.dispose()')),
    'PMREM disposal intact'
  );
  assert.ok(forgeHtml.includes('disposeRigResources(appState.rig)'), 'rig geometry/material disposal intact');
  assert.ok(forgeHtml.includes('setTimeout(() => requestAnimationFrame(mainAnimLoop), 95)'), '95ms software-GL throttle intact');
  assert.ok(forgeHtml.includes('FORGE_ASCII_BODY_LRU'), 'bounded Forge ASCII body LRU cache present');
});

test('6. FL-02 KpackStreamer defaults to maxBossPacks=2 LRU cap, exposes getStreamingStats, and ships gzip + worker decode', async () => {
  const streamer = new KpackStreamer('/models/pack');
  assert.equal(streamer.maxBossPacks, 2);

  const prevFetch = globalThis.fetch;
  globalThis.fetch = async (url) => ({
    ok: true,
    status: 200,
    async json() {
      const m = /\/([^/]+)\.kpack\.json$/.exec(url);
      return { bossId: m ? m[1].replace(/^boss_/, '') : 'unknown', palette: [], neutral: {}, attacks: {}, projectiles: {} };
    },
  });

  try {
    await streamer.loadPack('boss_alpha', { skipAutoPrewarm: true });
    await streamer.loadPack('boss_beta', { skipAutoPrewarm: true });
    await streamer.loadPack('boss_gamma', { skipAutoPrewarm: true });
    const stats = streamer.getStreamingStats();
    assert.equal(stats.bossPacksLoaded, 2, 'non-pinned boss packs must stay capped at maxBossPacks=2');
    assert.equal(streamer.rawPacks.has('boss_alpha'), false, 'oldest boss pack must be evicted');
    assert.equal(streamer.rawPacks.has('boss_beta'), true);
    assert.equal(streamer.rawPacks.has('boss_gamma'), true);
    assert.ok(stats.mainThreadDecodes >= 3);
    assert.equal(typeof stats.lastDecodeMs, 'number');
  } finally {
    globalThis.fetch = prevFetch;
  }

  assert.ok(fs.existsSync(path.join(ROOT, 'src/game/kpack_decode_worker.mjs')), 'kpack_decode_worker.mjs must exist');
  const serverSrc = fs.readFileSync(path.join(ROOT, 'server.js'), 'utf8');
  assert.match(serverSrc, /createGzipJsonMiddleware/);
  assert.match(serverSrc, /\/models\/pack/);
});

test('7. PSP-2000/3000 64 MB game-managed memory contract sums cleanly & exposes getMemoryBreakdown', async () => {
  const { PSP_MEMORY_BUDGET_BYTES } = await import('../src/game/contracts.mjs');
  const sum =
    PSP_MEMORY_BUDGET_BYTES.KPACK_AND_UNDERLAY_LRU_BYTES +
    PSP_MEMORY_BUDGET_BYTES.GEOMETRY_RIGS_ANIM_BYTES +
    PSP_MEMORY_BUDGET_BYTES.AUDIO_SFX_BYTES +
    PSP_MEMORY_BUDGET_BYTES.SIM_SOA_STATE_BYTES +
    PSP_MEMORY_BUDGET_BYTES.UI_CATALOG_REGISTRY_BYTES +
    PSP_MEMORY_BUDGET_BYTES.STREAMING_SCRATCH_BYTES;
  assert.equal(PSP_MEMORY_BUDGET_BYTES.TARGET_CLASS, 'PSP-2000/3000');
  assert.equal(PSP_MEMORY_BUDGET_BYTES.TOTAL_GAME_MANAGED_BYTES, 64 * 1024 * 1024);
  assert.equal(sum, PSP_MEMORY_BUDGET_BYTES.TOTAL_GAME_MANAGED_BYTES);

  const streamer = new KpackStreamer('/models/pack');
  assert.equal(streamer.maxBitmaps, 256);
  assert.equal(streamer.maxBitmapBytes, 24 * 1024 * 1024);
  assert.equal(streamer.maxBossPacks, 2);
  const bd = streamer.getMemoryBreakdown();
  assert.equal(bd.maxBitmapBytes, 24 * 1024 * 1024);
  assert.equal(bd.maxBitmaps, 256);
  assert.ok(bd.bitmapLruBytes <= bd.maxBitmapBytes);
});
