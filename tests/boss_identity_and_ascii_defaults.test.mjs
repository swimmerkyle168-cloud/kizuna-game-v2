import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import {
  BOSS_CATALOG_28,
  SECRET_BOSS_CATALOG,
  createBossEntity,
  createMobEntity,
} from '../src/game/boss_director.mjs';
import { createCombatState } from '../src/game/combat_engine.mjs';
import { resolveBossRecipeId } from '../src/shared/three_world_scenes.mjs';
import { BOSS_RELIC_PROVENANCE_WEB } from '../src/shared/universe_art_bible.mjs';
import {
  resolveBossVisualPackKey,
  getHeroBitmap,
  getMobBitmap,
  getBossBitmap,
  renderArenaFrame,
} from '../src/game/arena_renderer.mjs';

function makeMockBitmap(label = 'bmp') {
  return {
    label,
    canvas: { width: 128, height: 74 },
    fullW: 128,
    fullH: 74,
    offsetX: 0,
    offsetY: 0,
    drawW: 128,
    drawH: 74,
    trimW: 64,
    trimH: 52,
    trimX: 32,
    trimY: 16,
  };
}

function makeMockStreamer(opts = {}) {
  const rawPacks = new Map();
  rawPacks.set('core_heroes', {
    palette: {},
    entities: {
      hero_sev_base: {
        id: 'hero_sev_base',
        poses: { idle: { S: ['...'], N: ['...'] }, walk: { N: ['...'] } },
        dirs: { S: ['...'], N: ['...'] },
      },
    },
  });
  rawPacks.set('core_mobs', {
    palette: {},
    entities: {
      mob_snake: { id: 'mob_snake', poses: { idle: { S: ['...'] } }, dirs: { S: ['...'] } },
    },
  });
  rawPacks.set('boss_thorndjinn', {
    palette: {},
    neutral: { S: ['...'], N: ['...'] },
    attacks: { S: { A01: [['...']] } },
    projectiles: {},
  });
  rawPacks.set('boss_sora', {
    palette: {},
    neutral: { S: ['...'], N: ['...'] },
    attacks: { S: { A01: [['...']] } },
    projectiles: {},
  });
  rawPacks.set('core_secrets', {
    palette: {},
    entities: { sign_echo: { id: 'sign_echo', rle: ['...'] } },
  });
  if (opts.omitSora) rawPacks.delete('boss_sora');

  const syncCalls = [];
  return {
    rawPacks,
    syncCalls,
    inflight: new Set(),
    getRadialStamp: () => ({ canvas: { width: 16, height: 16 } }),
    getDerivedStamp: (bmp) => bmp,
    requestFrame: (_packKey, _cacheKey) => null,
    getFrameBitmap: (packKey, cacheKey) => {
      syncCalls.push(`${packKey}:${cacheKey}`);
      return makeMockBitmap(`${packKey}:${cacheKey}`);
    },
  };
}

function makeMockCanvasCtx() {
  const stats = {
    drawImage: 0,
    drawImageLabels: [],
    ellipse: 0,
    fillRect: 0,
    fillText: 0,
    arc: 0,
  };
  const noop = () => {};
  const ctx = {
    fillStyle: '#000',
    strokeStyle: '#000',
    lineWidth: 1,
    globalAlpha: 1,
    font: '12px monospace',
    textAlign: 'left',
    textBaseline: 'alphabetic',
    lineCap: 'butt',
    lineJoin: 'miter',
    save: noop,
    restore: noop,
    translate: noop,
    scale: noop,
    rotate: noop,
    beginPath: noop,
    closePath: noop,
    moveTo: noop,
    lineTo: noop,
    rect: noop,
    clearRect: noop,
    arcTo: noop,
    quadraticCurveTo: noop,
    bezierCurveTo: noop,
    clip: noop,
    fill: noop,
    stroke: noop,
    setLineDash: noop,
    roundRect: noop,
    createLinearGradient: () => ({ addColorStop: noop }),
    createRadialGradient: () => ({ addColorStop: noop }),
    measureText: (txt) => ({ width: String(txt || '').length * 7 }),
    ellipse: () => { stats.ellipse++; },
    arc: () => { stats.arc++; },
    fillRect: () => { stats.fillRect++; },
    strokeRect: noop,
    fillText: () => { stats.fillText++; },
    strokeText: noop,
    drawImage: (img) => {
      stats.drawImage++;
      if (img?.label) stats.drawImageLabels.push(img.label);
    },
  };
  return { ctx, stats };
}

test('1. resolveBossRecipeId maps all 30 canonical bosses and NEVER falls back to Lina on empty/numeric/unknown IDs', () => {
  const expected = {
    frost: 'forge_frost_ice_sovereign',
    ronin: 'forge_ronin_blade_east',
    isoka: 'forge_isoka_phantom_duelist',
    moonhowl: 'forge_moonhowl_astral_carver',
    lina_reverse: 'forge_lina_pyre_sovereign',
    wobble: 'forge_wobble_emperor',
    forge_crimson_hornet: 'forge_crimson_hornet',
    forge_broodmother_widow: 'forge_broodmother_widow',
    forge_scarab_juggernaut: 'forge_scarab_juggernaut',
    honeybear: 'forge_honeybear_brawler',
    vespa: 'forge_queen_vespa',
    porkking: 'forge_porkking_emperor',
    gargantua: 'forge_gargantua_colossus',
    conductor: 'forge_grand_conductor',
    dreadnot: 'forge_dreadnought_mech',
    indie: 'forge_indie_adventurer',
    librarian: 'forge_librarian_sage',
    brinebeard: 'forge_captain_brinebeard',
    leviathan: 'forge_leviathan_abyss',
    thorndjinn: 'forge_thorndjinn_briar',
    bananqueen: 'forge_bananqueen_sovereign',
    sugarplum: 'forge_sugarplum_witch',
    hollowwarden: 'forge_hollowwarden_revenant',
    sora: 'forge_sora_gateguard',
    starweaver: 'forge_starweaver_astral',
    timeoracle: 'forge_timeoracle_chronomancer',
    pip: 'forge_pip_celestial_orb',
    pop: 'forge_pop_shadow_orb',
    gatekeeper: 'forge_sora_gateguard',
    storm: 'forge_storm_sovereign',
  };

  const allBosses = { ...BOSS_CATALOG_28, ...SECRET_BOSS_CATALOG };
  assert.equal(Object.keys(allBosses).length, 30);

  for (const [bossId, meta] of Object.entries(allBosses)) {
    const exp = expected[bossId];
    assert.ok(exp, `Missing expected recipe assertion for ${bossId}`);
    assert.equal(resolveBossRecipeId(bossId), exp, `Expected ${bossId} -> ${exp}`);
    assert.equal(resolveBossRecipeId(meta.name), exp, `Expected name "${meta.name}" -> ${exp}`);
  }

  for (const bad of ['', '   ', '0', '1', '42', 'unknown_boss_xyz', 'king_something', null, undefined]) {
    assert.equal(resolveBossRecipeId(bad), null, `Bad boss key ${JSON.stringify(bad)} must return null, never Lina`);
  }
});

test('2. BOSS_RELIC_PROVENANCE_WEB only references canonical boss IDs present in BOSS_CATALOG_28 or SECRET_BOSS_CATALOG', () => {
  const allBosses = { ...BOSS_CATALOG_28, ...SECRET_BOSS_CATALOG };
  for (const entry of BOSS_RELIC_PROVENANCE_WEB) {
    assert.ok(allBosses[entry.bossId], `Provenance entry bossId "${entry.bossId}" missing from canonical boss catalogs`);
  }
});

test('3. resolveBossVisualPackKey resolves gatekeeper -> boss_sora when core_secrets omits gatekeeper sprite, and bitmap getters provide sync frame-1 fallback', () => {
  const streamer = makeMockStreamer();
  const gkBoss = createBossEntity({ nextEnemyUid: 1 }, 'gatekeeper', 600, 400);
  assert.equal(resolveBossVisualPackKey(streamer, gkBoss), 'boss_sora');
  const gkBmp = getBossBitmap(streamer, gkBoss);
  assert.ok(gkBmp && gkBmp.canvas, 'Gatekeeper must synchronously resolve authored boss_sora ASCII bitmap');

  const noSoraStreamer = makeMockStreamer({ omitSora: true });
  assert.equal(resolveBossVisualPackKey(noSoraStreamer, gkBoss), 'core_secrets');

  const state = createCombatState();
  const heroBmp = getHeroBitmap(streamer, state.player);
  const thornBoss = createBossEntity(state, 'thorndjinn', 700, 320);
  const thornBmp = getBossBitmap(streamer, thornBoss);
  const snakeMob = createMobEntity(state, 'mob_snake', 540, 360);
  const mobBmp = getMobBitmap(streamer, snakeMob);

  assert.ok(heroBmp && heroBmp.canvas, 'Hero bitmap must resolve on frame 1');
  assert.ok(thornBmp && thornBmp.canvas, 'Thorn Djinn bitmap must resolve on frame 1');
  assert.ok(mobBmp && mobBmp.canvas, 'Mob bitmap must resolve on frame 1');
});

test('4. renderArenaFrame defaults to Canvas2D .kpack ASCII actors (render3dEntities=false, render3dBosses=false) and passes string bossId + displayName', () => {
  const state = createCombatState();
  state.enemies.length = 0;
  const thorn = createBossEntity(state, 'thorndjinn', state.player.x, state.player.y - 260);
  const snake = createMobEntity(state, 'mob_snake', state.player.x - 180, state.player.y - 160);
  state.enemies.push(thorn, snake);

  let captured3dOpts = null;
  const streamer = makeMockStreamer();
  const { ctx, stats } = makeMockCanvasCtx();
  renderArenaFrame(ctx, state, { mainLevelIndex: 20, wave: 20, biome: { id: 'briar_abyss', accentHex: '#22c55e' } }, streamer, {
    logicalW: 1280,
    logicalH: 760,
    renderArenaBiome3D: (_ctx, opts) => {
      captured3dOpts = { ...opts };
      return true;
    },
  });

  assert.ok(captured3dOpts, 'Expected renderArenaBiome3D hook to be invoked');
  assert.equal(captured3dOpts.render3dEntities, false, 'Default arena must keep 3D entities OFF so Canvas2D ASCII .kpack actors render');
  assert.equal(captured3dOpts.render3dBosses, false, 'Default arena must keep 3D bosses OFF');
  assert.equal(captured3dOpts.bossId, 'thorndjinn', 'bossId must be canonical string bossId, never numeric UID');
  assert.equal(captured3dOpts.bossName, 'Thorn Djinn', 'bossName must reflect boss.displayName');
  assert.ok(stats.drawImage >= 3, `Expected authored .kpack bitmaps (hero + thorndjinn + mob) via drawImage, got ${stats.drawImage}`);
  assert.ok(stats.ellipse >= 3, 'Expected ground-anchored contact shadows for hero, boss, and mob');
});

test('5. KIZUNA.html wires SECRET_BOSS_CATALOG, gatekeeper boss_sora loading, bossEnt.displayName, and ?boss= autostart', () => {
  const html = fs.readFileSync('KIZUNA.html', 'utf8');
  assert.match(html, /SECRET_BOSS_CATALOG/);
  assert.match(html, /resolveBossCatalogMeta/);
  assert.match(html, /streamer\.loadPack\('boss_sora'/);
  assert.match(html, /bossEnt\?\.displayName\s*\|\|\s*bossEnt\?\.name/);
  assert.match(html, /urlParams\.get\('boss'\)/);
});
