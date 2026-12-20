import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import WebSocket from 'ws';
import { CoopPveSessionManager } from '../src/game/coop_session_manager.mjs';
import { LanMultiplayerHub, computePackManifestHash } from '../src/game/lan_multiplayer_server.mjs';
import { LanCoopClient } from '../src/game/lan_multiplayer_client.mjs';

function waitFor(pred, timeoutMs = 4000, label = 'condition') {
  const start = Date.now();
  return new Promise((resolve, reject) => {
    const iv = setInterval(() => {
      try {
        const res = pred();
        if (res) { clearInterval(iv); resolve(res); return; }
      } catch {}
      if (Date.now() - start > timeoutMs) {
        clearInterval(iv);
        reject(new Error(`Timed out waiting for ${label}`));
      }
    }, 12);
  });
}

test('CMP-17 full host-authoritative LAN co-op PvE sync (Host + 2 Clients)', async () => {
  const coop = new CoopPveSessionManager();
  const hub = new LanMultiplayerHub(coop, { simHz: 60 });
  const server = http.createServer();
  hub.attach(server, '/ws/lan');

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;
  const wsUrl = `ws://127.0.0.1:${port}/ws/lan`;
  const packHash = computePackManifestHash(process.cwd());

  const makeEvents = () => [];
  const makeErrors = () => [];
  const evH = makeEvents(), evA = makeEvents(), evB = makeEvents();
  const erH = makeErrors(), erA = makeErrors(), erB = makeErrors();

  const host = new LanCoopClient({ wsUrl, packManifestHash: packHash, WebSocketImpl: WebSocket, onEvent: (e) => evH.push(e), onError: (e) => erH.push(e) });
  const allyA = new LanCoopClient({ wsUrl, packManifestHash: packHash, WebSocketImpl: WebSocket, onEvent: (e) => evA.push(e), onError: (e) => erA.push(e) });
  const allyB = new LanCoopClient({ wsUrl, packManifestHash: packHash, WebSocketImpl: WebSocket, onEvent: (e) => evB.push(e), onError: (e) => erB.push(e) });

  try {
    // 1. Host creates room & 2 allies join (3 live WebSockets)
    await host.hostRoom({ name: 'Host', heroBase: 'sev', seed: 4242 });
    await waitFor(() => host.roomCode, 3000, 'host roomCode');

    await allyA.joinRoom(host.roomCode, { name: 'AllyA', heroBase: 'sevf' });
    await allyB.joinRoom(host.roomCode, { name: 'AllyB', heroBase: 'sev' });
    await waitFor(() => allyA.playerId && allyB.playerId, 3000, 'ally joins');

    allyA.setReady(true);
    allyB.setReady(true);
    host.startMatch();
    await waitFor(() => evH.some((e) => e.type === 'match:started') && evA.some((e) => e.type === 'match:started') && evB.some((e) => e.type === 'match:started'), 3000, 'match start');

    const room = hub.getRoomByCode(host.roomCode);
    assert.equal(room.players.size, 3);
    assert.equal(room.boss.maxHp, Math.round(1000 * (1 + 2 * 0.65)));

    // 2. Authoritative boss attack spawns server-owned projectiles & hits players
    host.requestBossAttack(true);
    await waitFor(() => evA.some((e) => e.type === 'boss:projectiles') && evB.some((e) => e.type === 'boss:projectiles'), 3000, 'boss projectiles');
    assert.ok(room.projectiles.length >= 2, 'Boss should emit projectiles toward live players');

    // Position AllyA & AllyB right on top of a spawned projectile path to verify simultaneous damage & downed state
    const pA = room.players.get(allyA.playerId);
    const pB = room.players.get(allyB.playerId);
    pA.x = room.boss.x; pA.y = 260; pA.invulnFrames = 0; pA.hp = 20;
    pB.x = room.boss.x + 12; pB.y = 260; pB.invulnFrames = 0; pB.hp = 120;
    room.projectiles.push({
      id: 99991, owner: 'boss', attackId: 'A01',
      x: room.boss.x + 6, y: 260, vx: 0, vy: 0, radius: 22, damage: 30, pierce: true, lifeFrames: 0, maxLifeFrames: 60,
    });
    hub.stepAllRooms(1 / 60);
    await waitFor(() => evH.some((e) => e.type === 'player:downed' && e.data?.playerId === allyA.playerId), 3000, 'allyA downed');
    await waitFor(() => evH.some((e) => e.type === 'player:damaged' && e.data?.playerId === allyB.playerId), 3000, 'allyB damaged');
    assert.equal(pA.downed, true);
    assert.equal(pB.hp, 90);

    // 3. Co-op revive by nearby AllyB brings AllyA back to 50% HP
    allyB.reviveAlly(allyA.playerId);
    await waitFor(() => evA.some((e) => e.type === 'player:revived' && e.data?.targetId === allyA.playerId), 3000, 'allyA revived');
    assert.equal(pA.downed, false);
    assert.equal(pA.hp, Math.round(pA.maxHp * 0.5));

    // 4. Player attacks defeat authoritative boss, drop ground loot, and trigger wave:cleared
    const pH = room.players.get(host.playerId);
    pH.x = room.boss.x; pH.y = room.boss.y + 80;
    room.boss.hp = 35;
    pH.attackCooldownFrames = 0;
    pH.input.attack = true;
    hub.stepAllRooms(1 / 60);
    pH.input.attack = false;
    await waitFor(() => evH.some((e) => e.type === 'boss:defeated') && evA.some((e) => e.type === 'wave:cleared'), 3000, 'boss defeated + wave cleared');
    const dropEv = evH.find((e) => e.type === 'loot:dropped');
    assert.ok(dropEv?.data?.dropId, 'Boss defeat must spawn authoritative loot drop');

    // 5. Atomic single-winner loot pickup contention (AllyA and AllyB race for same dropId)
    allyA.claimLoot(dropEv.data.dropId);
    allyB.claimLoot(dropEv.data.dropId);
    await waitFor(() => evH.filter((e) => e.type === 'loot:claimed' && e.data?.dropId === dropEv.data.dropId).length === 1, 3000, 'single loot winner');
    await waitFor(() => erA.some((e) => e.code === 'LOOT_ALREADY_CLAIMED') || erB.some((e) => e.code === 'LOOT_ALREADY_CLAIMED'), 3000, 'loser rejected');
    assert.equal(evH.filter((e) => e.type === 'loot:claimed' && e.data?.dropId === dropEv.data.dropId).length, 1);

    // 6. Synchronized wave transition when all connected players ready up
    host.readyNextWave(true);
    allyA.readyNextWave(true);
    allyB.readyNextWave(true);
    await waitFor(() => evH.some((e) => e.type === 'wave:advance' && e.data?.wave === 2), 3000, 'wave advance to 2');
    assert.equal(room.wave, 2);
    assert.equal(room.boss.defeated, false);

    // 7. Reconnect within 30s grace window using Bearer token
    const savedToken = allyA._playerToken;
    allyA.disconnect();
    await waitFor(() => evH.some((e) => e.type === 'player:disconnected' && e.data?.playerId === allyA.playerId), 3000, 'allyA disconnected');

    const evA2 = [];
    const allyAReconnect = new LanCoopClient({ wsUrl, packManifestHash: packHash, WebSocketImpl: WebSocket, onEvent: (e) => evA2.push(e) });
    await allyAReconnect.joinRoom(host.roomCode, { name: 'AllyA', heroBase: 'sevf', playerToken: savedToken });
    await waitFor(() => evA2.some((e) => e.type === 'lan:init' && e.reconnected === true), 3000, 'allyA reconnected');
    allyAReconnect.disconnect();

    // 8. Verify zero state-hash divergence on shared ticks & delta bandwidth compression
    for (let i = 0; i < 40; i++) hub.stepAllRooms(1 / 60);
    await waitFor(() => host.hashHistory.length >= 2 && allyB.hashHistory.length >= 2, 3000, 'hash history');
    const sharedTick = host.hashHistory.find((h) => allyB.hashHistory.some((b) => b.tick === h.tick));
    if (sharedTick) {
      const bMatch = allyB.hashHistory.find((b) => b.tick === sharedTick.tick);
      assert.equal(sharedTick.stateHash, bMatch.stateHash, 'Host & client must agree on stateHash');
    }
    assert.ok(pB.wireSnapBytes < pB.rawSnapBytes, `Delta compression must shrink wire bytes (${pB.wireSnapBytes} < ${pB.rawSnapBytes})`);

    // 9. Clean host shutdown ends session and informs remaining clients
    host.disconnect();
    await waitFor(() => evB.some((e) => e.type === 'session:ended' && e.data?.code === 'SESSION_HOST_ENDED'), 3000, 'SESSION_HOST_ENDED');
    assert.equal(hub.getRoomCount(), 0);
  } finally {
    host.disconnect();
    allyA.disconnect();
    allyB.disconnect();
    hub.stop();
    await new Promise((resolve) => server.close(resolve));
  }
});
