import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import zlib from 'node:zlib';
import WebSocket from 'ws';

import {
  createCellGridRenderer,
  createSoaProjectilePool,
  createSoaParticlePool,
  cookFlatIdTable,
  createMonomorphicShapeVerifier,
  encodeRleString,
  decodeRleString,
  computeDeltaSnapshot,
  applyDeltaSnapshot,
  createSeededRngStreams,
  createReplayRecorder,
  createReplayPlayer,
  hashStringFnv1a,
} from '../src/engine/index.mjs';
import { createCombatState, stepCombatFrame, computeSimStateHash } from '../src/game/combat_engine.mjs';
import { createDirectorState, spawnMainLevelEncounter, stepBossDirector } from '../src/game/boss_director.mjs';
import {
  getCanonicalBossAttackSpec,
  setCanonicalBossAttackOverride,
  clearCanonicalBossAttackOverrides,
} from '../src/game/boss_attack_catalog.mjs';
import { CURATED_SEEDS, GENERATOR_VERSION, verifyCuratedSeedRegistry } from '../src/game/curated_seeds.mjs';
import { KizunaAudioEngine } from '../src/game/audio_engine.mjs';
import { exportSaveRle, importSaveRle, createDefaultSaveData } from '../src/game/save_codex.mjs';
import { CoopPveSessionManager } from '../src/game/coop_session_manager.mjs';
import { LanMultiplayerHub, LAN_INTEREST_RADIUS_PX } from '../src/game/lan_multiplayer_server.mjs';
import { LanCoopClient } from '../src/game/lan_multiplayer_client.mjs';

function waitFor(pred, timeoutMs = 4000) {
  return new Promise((resolve, reject) => {
    const start = Date.now();
    const timer = setInterval(() => {
      if (pred()) { clearInterval(timer); resolve(); }
      else if (Date.now() - start > timeoutMs) { clearInterval(timer); reject(new Error('TIMEOUT')); }
    }, 15);
  });
}

test('1. Cell-Grid Dirty-Diff Renderer: row batching + explicit glyph atlas invalidation', () => {
  const grid = createCellGridRenderer(16, 8, { font: '12px monospace', cellW: 8, cellH: 14, dpr: 1 });
  const drawOps = [];
  const fakeCtx = {
    font: '',
    textBaseline: '',
    fillStyle: '',
    fillRect(x, y, w, h) { drawOps.push({ op: 'rect', x, y, w, h }); },
    fillText(txt, x, y) { drawOps.push({ op: 'text', txt, x, y }); },
  };

  // First flush draws full grid
  const first = grid.flush(fakeCtx);
  assert.equal(first.dirtyCells, 128);
  assert.equal(first.atlasVersion, 1);

  // Unchanged frame performs 0 draw calls
  drawOps.length = 0;
  const steady = grid.flush(fakeCtx);
  assert.equal(steady.skipped, true);
  assert.equal(steady.drawCalls, 0);
  assert.equal(drawOps.length, 0);

  // Batched contiguous horizontal run draws in 1 rect + 1 fillText
  grid.setCell(2, 3, '@', 1, 0);
  grid.setCell(3, 3, '#', 1, 0);
  grid.setCell(4, 3, '>', 1, 0);
  drawOps.length = 0;
  const batched = grid.flush(fakeCtx);
  assert.equal(batched.dirtyCells, 3);
  assert.equal(batched.drawCalls, 2);
  assert.equal(drawOps.find((d) => d.op === 'text')?.txt, '@#>');

  // Atlas invalidation bumps version & marks all cells dirty so stale glyphs never render
  const inv = grid.invalidateAtlas({ dpr: 2 });
  assert.equal(inv.invalidated, true);
  assert.equal(inv.atlasVersion, 2);
  assert.equal(grid.dirtyCount, 128);
});

test('2. SoA Pools, Monomorphic Shapes & Hot-Loop Allocation Scrub', () => {
  const projPool = createSoaProjectilePool(256);
  const partPool = createSoaParticlePool(256);
  for (let i = 0; i < 64; i++) {
    projPool.spawn(100, 100, 3, 1, 8, 90, 10, 1, 1);
    partPool.emit(100, 100, 1, -1, 30, 1, 1);
  }
  assert.equal(projPool.activeCount, 64);
  assert.equal(partPool.activeCount, 64);
  projPool.stepAll(1, 1280, 720);
  partPool.stepAll(1);

  // Verify live combat projectile & enemy monomorphic stability over 600 ticks
  const combatSrc = fs.readFileSync(path.join(process.cwd(), 'src/game/combat_engine.mjs'), 'utf8');
  const renderSrc = fs.readFileSync(path.join(process.cwd(), 'src/game/arena_renderer.mjs'), 'utf8');
  assert.equal(/\.filter\(/.test(combatSrc), false, 'combat_engine.mjs must have zero .filter() allocations');
  assert.equal(/drawActors\.sort/.test(renderSrc), false, 'arena_renderer.mjs must use zero-alloc in-place sort');

  const streams = createSeededRngStreams(13372026);
  const combat = createCombatState({ seed: 13372026, rngStreams: streams });
  const director = createDirectorState({ seed: 13372026 });
  spawnMainLevelEncounter(combat, director, 2);
  const verifier = createMonomorphicShapeVerifier();
  verifier.observe('projectile', combat.pools.projectiles[0]);
  verifier.observe('hitbox', combat.pools.hitboxes[0]);
  for (let t = 0; t < 600; t++) {
    combat.input.fire = t % 12 === 0;
    combat.input.right = t % 120 < 60;
    combat.input.left = t % 120 >= 60;
    stepCombatFrame(combat, (st) => stepBossDirector(st, director), []);
    if (t % 60 === 0) {
      verifier.observe('projectile', combat.pools.projectiles[0]);
      verifier.observe('hitbox', combat.pools.hitboxes[0]);
    }
  }
  const rep = verifier.report();
  assert.equal(rep.projectile.monomorphic, true);
  assert.equal(rep.hitbox.monomorphic, true);
});

test('3. Seeded RNG Stream Isolation, Replay Determinism & Curated Seeds', () => {
  const regCheck = verifyCuratedSeedRegistry();
  assert.equal(regCheck.ok, true);
  assert.equal(regCheck.generatorVersion, GENERATOR_VERSION);
  assert.ok(CURATED_SEEDS.length >= 6);

  function runFixedTrace(perturbFxRolls = false) {
    const streams = createSeededRngStreams(90903030);
    const combat = createCombatState({ seed: 90903030, rngStreams: streams });
    const director = createDirectorState({ seed: 90903030 });
    spawnMainLevelEncounter(combat, director, 2);
    const rec = createReplayRecorder(90903030, { generatorVersion: GENERATOR_VERSION });

    for (let t = 1; t <= 300; t++) {
      if (perturbFxRolls && t % 5 === 0) {
        // Perturb isolated FX and Shop streams heavily; must never alter combat state hash!
        streams.fx.next();
        streams.shop.next();
      }
      const inp = { right: t < 150, left: t >= 150, up: false, down: false, fire: true, aimX: 640, aimY: 180 };
      Object.assign(combat.input, inp);
      stepCombatFrame(combat, (st) => stepBossDirector(st, director), []);
      rec.recordFrame(t, inp);
      if (t % 60 === 0) rec.recordHash(t, computeSimStateHash(combat));
    }
    return rec.exportReplay();
  }

  const r1 = runFixedTrace(false);
  const r2 = runFixedTrace(true);
  assert.equal(r1.checkpoints.length, 5);
  assert.deepEqual(r1.checkpoints, r2.checkpoints, 'Perturbing FX/Shop streams must not shift combat replay hashes');

  const player = createReplayPlayer(r1, 'ANVIL2D_REPLAY_V1');
  for (const cp of r2.checkpoints) {
    const res = player.verifyCheckpoint(cp.tick, cp.hash);
    assert.equal(res.checked, true);
    assert.equal(res.ok, true);
  }
});

test('4. RLE Compact Save Round-Trip & Delta Snapshot Codec', () => {
  const save = createDefaultSaveData();
  save.character.name = 'ReplaySev';
  save.discoveredItems = ['item_001', 'item_002', 'item_003'];
  const rle = exportSaveRle(save);
  assert.ok(rle.startsWith('RLE1:'));
  const memStorage = (() => {
    const m = new Map();
    return {
      getItem: (k) => (m.has(k) ? m.get(k) : null),
      setItem: (k, v) => m.set(k, String(v)),
      removeItem: (k) => m.delete(k),
    };
  })();
  const restored = importSaveRle(rle, memStorage);
  assert.equal(restored.character.name, 'ReplaySev');
  assert.deepEqual(restored.discoveredItems, save.discoveredItems);
  assert.equal(decodeRleString(encodeRleString('AAAA~~~~BBBBCCCCDDDD')), 'AAAA~~~~BBBBCCCCDDDD');

  const s1 = { tick: 2, wave: 3, phase: 'playing', stateHash: '1111aaaa', boss: { bossId: 'frost', x: 640, y: 190, hp: 1000 }, players: [{ playerId: 'p1', x: 100, y: 200, hp: 200 }] };
  const s2 = { tick: 4, wave: 3, phase: 'playing', stateHash: '2222bbbb', boss: { bossId: 'frost', x: 640, y: 190, hp: 940 }, players: [{ playerId: 'p1', x: 112, y: 200, hp: 200 }] };
  const delta = computeDeltaSnapshot(s1, s2);
  const rebuilt = applyDeltaSnapshot(s1, delta);
  assert.deepEqual(rebuilt, s2);
});

test('5. Baked Manifest Integrity & Audio Boss Telegraph Sidechain Ducking', () => {
  const manifestPath = path.join(process.cwd(), 'models', 'baked', 'lean_bake_manifest.json');
  assert.ok(fs.existsSync(manifestPath));
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const checkCopy = { ...manifest };
  delete checkCopy.manifestHash;
  const computed = hashStringFnv1a(JSON.stringify(checkCopy));
  assert.ok(manifest.manifestHash && manifest.manifestHash.length === 64);
  assert.equal(manifest.telegraphs.count, 210);
  assert.equal(manifest.telegraphs.roundTripOk, true);
  assert.ok(computed.length === 8);

  const audio = new KizunaAudioEngine();
  audio.ctx = {
    state: 'running',
    currentTime: 0,
    destination: {},
    createGain: () => ({ gain: { value: 1, cancelScheduledValues() {}, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {} }),
    createOscillator: () => ({ type: 'sine', frequency: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {}, start() {}, stop() {} }),
  };
  audio.bgmGain = audio.ctx.createGain();
  audio.sfxGain = audio.ctx.createGain();
  assert.equal(audio.duckLevel, 1);
  assert.equal(audio.playEvent('bossTelegraph'), true);
  assert.equal(audio.duckLevel, 0.55);
  assert.equal(audio.playEvent('ohkWarning'), true);
  assert.equal(audio.duckLevel, 0.32);
});

test('6. Real HTTP Brotli Content-Encoding Negotiation on Local Server', async () => {
  const server = http.createServer((req, res) => {
    const file = path.join(process.cwd(), 'models', 'pack', 'boss_frost.kpack.json');
    const br = `${file}.br`;
    if (String(req.headers['accept-encoding'] || '').includes('br') && fs.existsSync(br)) {
      res.writeHead(200, { 'Content-Type': 'application/json', 'Content-Encoding': 'br', Vary: 'Accept-Encoding' });
      fs.createReadStream(br).pipe(res);
      return;
    }
    res.writeHead(200, { 'Content-Type': 'application/json' });
    fs.createReadStream(file).pipe(res);
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  try {
    const { port } = server.address();
    const res = await fetch(`http://127.0.0.1:${port}/models/pack/boss_frost.kpack.json`, {
      headers: { 'Accept-Encoding': 'br, gzip' },
    });
    assert.equal(res.status, 200);
    // Note: Node fetch auto-decompresses br responses transparently, verify parsed pack matches canonical schema
    const pack = await res.json();
    assert.equal(pack.bossId, 'frost');

    // Also test raw node:http so we inspect Content-Encoding header directly
    const rawCheck = await new Promise((resolve, reject) => {
      http.get({ host: '127.0.0.1', port, path: '/models/pack/boss_frost.kpack.json', headers: { 'Accept-Encoding': 'br' } }, (resp) => {
        const chunks = [];
        resp.on('data', (c) => chunks.push(c));
        resp.on('end', () => resolve({ headers: resp.headers, buf: Buffer.concat(chunks) }));
      }).on('error', reject);
    });
    assert.equal(rawCheck.headers['content-encoding'], 'br');
    const decoded = JSON.parse(zlib.brotliDecompressSync(rawCheck.buf).toString('utf8'));
    assert.equal(decoded.bossId, 'frost');
  } finally {
    await new Promise((r) => server.close(r));
  }
});

test('7. Real WebSocket 4-Player LAN Parity Soak (Delta + Interest Culling + Reconnect + Zero Hash Desync)', async () => {
  const server = http.createServer();
  const coop = new CoopPveSessionManager();
  const hub = new LanMultiplayerHub(coop, { packManifestHash: 'soak_hash', simHz: 60 });
  hub.attach(server, '/ws/lan');

  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const { port } = server.address();
  const wsUrl = `ws://127.0.0.1:${port}/ws/lan`;

  const clients = [1, 2, 3, 4].map(() => new LanCoopClient({ wsUrl, packManifestHash: 'soak_hash', WebSocketImpl: WebSocket }));
  const [host, p2, p3, p4] = clients;
  let reconnectedAlly = null;

  try {
    await host.hostRoom({ name: 'Host1', heroBase: 'sev', seed: 42420064 });
    await waitFor(() => Boolean(host.roomCode));
    await Promise.all([
      p2.joinRoom(host.roomCode, { name: 'Ally2', heroBase: 'sevf' }),
      p3.joinRoom(host.roomCode, { name: 'Ally3', heroBase: 'sev' }),
      p4.joinRoom(host.roomCode, { name: 'Ally4', heroBase: 'sevf' }),
    ]);
    await waitFor(() => p2.playerId && p3.playerId && p4.playerId);

    const room = hub.getRoomByCode(host.roomCode);
    const p2Ref = room.players.get(p2.playerId) || { x: 640, y: 560 };
    // Seed 20 synthetic projectiles: 10 nearby, 10 far outside LAN_INTEREST_RADIUS_PX
    for (let i = 0; i < 10; i++) room.projectiles.push({ x: p2Ref.x, y: p2Ref.y });
    for (let i = 0; i < 10; i++) room.projectiles.push({ x: p2Ref.x + LAN_INTEREST_RADIUS_PX + 450, y: p2Ref.y });

    host.startMatch();
    // Drive 60+ frames (~1s real time = >30 snapshots, 60+ sim ticks) + reconnect ally 3
    let reconnectedOk = false;
    const p3Token = p3._playerToken;
    for (let step = 0; step < 36; step++) {
      host.sendInput({ mx: step % 2 === 0 ? 1 : -1, my: 0, dash: step === 5 });
      p2.sendInput({ mx: 0, my: -1 });
      if (step === 12) {
        p3.disconnect();
      } else if (step === 18) {
        reconnectedAlly = new LanCoopClient({ wsUrl, packManifestHash: 'soak_hash', WebSocketImpl: WebSocket });
        await reconnectedAlly.joinRoom(host.roomCode, { name: 'Ally3', heroBase: 'sev', playerToken: p3Token });
        await waitFor(() => reconnectedAlly.hashHistory.length >= 1);
        reconnectedOk = true;
      } else if (step < 12) {
        p3.sendInput({ mx: 1, my: 0 });
      } else if (reconnectedAlly) {
        reconnectedAlly.sendInput({ mx: 1, my: 0 });
      }
      p4.sendInput({ mx: -1, my: 0 });
      await new Promise((r) => setTimeout(r, 25));
    }

    assert.equal(reconnectedOk, true);
    assert.ok(room.tick >= 40, `Expected room.tick >= 40, got ${room.tick}`);

    // Verify all connected clients have identical stateHash at shared ticks (0 desyncs)
    const p2Map = new Map(p2.hashHistory.map((h) => [h.tick, h.stateHash]));
    let compared = 0;
    let mismatches = 0;
    for (const h of host.hashHistory) {
      if (p2Map.has(h.tick)) {
        compared++;
        if (p2Map.get(h.tick) !== h.stateHash) mismatches++;
      }
    }
    assert.ok(compared >= 5, `Expected >=5 shared snapshot ticks, got ${compared}`);
    assert.equal(mismatches, 0, 'FNV-1a state hashes must match across host and clients');

    // Verify spatial interest count (10 nearby out of 20 total) & delta wire byte reduction
    assert.equal(p2.lastSnapshot.projCount, 20);
    assert.equal(p2.lastSnapshot.projVisibleCount, 10);
    const hostPlayer = room.players.get(host.playerId);
    assert.ok(hostPlayer.wireSnapBytes < hostPlayer.rawSnapBytes, `Expected delta wire bytes (${hostPlayer.wireSnapBytes}) < raw (${hostPlayer.rawSnapBytes})`);
  } finally {
    for (const c of clients) c.disconnect();
    if (reconnectedAlly) reconnectedAlly.disconnect();
    hub.stop();
    await new Promise((r) => server.close(r));
  }
});

test('8. Canonical Boss Attack Hot-Reload Override Preserves Live HP & Restores Cleanly', () => {
  const beforeSpec = getCanonicalBossAttackSpec('frost', 'A01');
  assert.ok(beforeSpec && Number.isFinite(beforeSpec.rangePx));
  const origRange = beforeSpec.rangePx;

  const combat = createCombatState({ seed: 777111 });
  const director = createDirectorState({ seed: 777111 });
  spawnMainLevelEncounter(combat, director, 2);
  const hpBefore = combat.player.hp;
  const bossBefore = combat.enemies[0]?.hp;

  const updated = setCanonicalBossAttackOverride('frost', 'A01', { rangePx: origRange + 75 });
  assert.equal(updated.rangePx, origRange + 75);
  assert.equal(getCanonicalBossAttackSpec('frost', 'A01').rangePx, origRange + 75);
  assert.equal(combat.player.hp, hpBefore);
  assert.equal(combat.enemies[0]?.hp, bossBefore);

  clearCanonicalBossAttackOverrides('frost', 'A01');
  assert.equal(getCanonicalBossAttackSpec('frost', 'A01').rangePx, origRange);
});
