import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import WebSocket from 'ws';
import { CoopPveSessionManager } from '../src/game/coop_session_manager.mjs';
import { LanMultiplayerHub, LAN_PROTOCOL_VERSION } from '../src/game/lan_multiplayer_server.mjs';
import { LanCoopClient } from '../src/game/lan_multiplayer_client.mjs';

function waitFor(pred, timeoutMs = 2000) {
  return new Promise((resolve, reject) => {
    const start = Date.now();
    const timer = setInterval(() => {
      if (pred()) { clearInterval(timer); resolve(); }
      else if (Date.now() - start > timeoutMs) { clearInterval(timer); reject(new Error('TIMEOUT')); }
    }, 15);
  });
}

test('LAN WebSocket Hub: 2-player join, version mismatch rejection, shared-seed start, reconnect, state hash & clean host end', async () => {
  const server = http.createServer();
  const coop = new CoopPveSessionManager();
  const hub = new LanMultiplayerHub(coop, { packManifestHash: 'test_hash_1234', simHz: 60 });
  hub.attach(server, '/ws/lan');

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const wsUrl = `ws://127.0.0.1:${port}/ws/lan`;

  const hostEvents = [];
  const allyEvents = [];
  const hostErrors = [];
  const badErrors = [];

  const host = new LanCoopClient({
    wsUrl,
    packManifestHash: 'test_hash_1234',
    WebSocketImpl: WebSocket,
    onEvent: (ev) => hostEvents.push(ev),
    onError: (er) => hostErrors.push(er),
  });
  const ally = new LanCoopClient({
    wsUrl,
    packManifestHash: 'test_hash_1234',
    WebSocketImpl: WebSocket,
    onEvent: (ev) => allyEvents.push(ev),
  });
  const mismatch = new LanCoopClient({
    wsUrl,
    packManifestHash: 'WRONG_MANIFEST_99',
    WebSocketImpl: WebSocket,
    onError: (er) => badErrors.push(er),
  });

  try {
    // 1. Host creates room
    await host.hostRoom({ name: 'SevHost', heroBase: 'sev', seed: 424242 });
    await waitFor(() => Boolean(host.roomCode));
    assert.equal(host.isHost, true);
    assert.equal(host.roomCode.length, 6);

    // 2. Version mismatch cleanly rejected
    await mismatch.joinRoom(host.roomCode, { name: 'StaleClient' });
    await waitFor(() => badErrors.length > 0);
    assert.equal(badErrors[0].code, 'VERSION_MISMATCH');

    // 3. Valid ally joins room
    await ally.joinRoom(host.roomCode, { name: 'SevFAlly', heroBase: 'sevf' });
    await waitFor(() => Boolean(ally.playerId));
    assert.equal(ally.isHost, false);
    const savedAllyToken = ally._playerToken;

    // 4. Host starts match; verify shared seed & co-op HP scale (1.65x for 2 players)
    host.startMatch();
    await waitFor(() => allyEvents.some((e) => e.type === 'match:started'));
    const hStart = hostEvents.find((e) => e.type === 'match:started');
    const aStart = allyEvents.find((e) => e.type === 'match:started');
    assert.equal(hStart.data.seed, 424242);
    assert.equal(aStart.data.seed, 424242);
    assert.equal(aStart.data.coopHpScale, 1.65);

    // 5. Drive movement inputs & verify FNV-1a stateHash arrives on both clients identically
    host.sendInput({ mx: 1, my: 0, dash: true });
    ally.sendInput({ mx: -1, my: 0 });
    await waitFor(() => host.hashHistory.length >= 2 && ally.hashHistory.length >= 2);
    const sharedTick = host.hashHistory.find((h) => ally.hashHistory.some((a) => a.tick === h.tick));
    assert.ok(sharedTick, 'Expected overlapping tick snapshot between host and ally');
    const allyAtTick = ally.hashHistory.find((a) => a.tick === sharedTick.tick);
    assert.equal(sharedTick.stateHash, allyAtTick.stateHash);

    // 6. Reconnect test (non-host drop & resume with Bearer token)
    ally.disconnect();
    await waitFor(() => hostEvents.some((e) => e.type === 'player:disconnected'));
    const allyRe = new LanCoopClient({
      wsUrl,
      packManifestHash: 'test_hash_1234',
      WebSocketImpl: WebSocket,
      onEvent: (ev) => allyEvents.push(ev),
    });
    await allyRe.joinRoom(host.roomCode, { name: 'SevFAlly', heroBase: 'sevf', playerToken: savedAllyToken });
    await waitFor(() => allyEvents.some((e) => e.type === 'lan:init' && e.reconnected === true));
    assert.equal(hostErrors.length, 0);

    // 7. Clean host end
    host.disconnect();
    await waitFor(() => allyEvents.some((e) => e.type === 'session:ended'));
    const endEv = allyEvents.find((e) => e.type === 'session:ended');
    assert.equal(endEv.data.code, 'SESSION_HOST_ENDED');
    allyRe.disconnect();
    mismatch.disconnect();
    assert.equal(LAN_PROTOCOL_VERSION, 'KIZUNA_LAN_WS_V1');
  } finally {
    host.disconnect();
    ally.disconnect();
    mismatch.disconnect();
    hub.stop();
    await new Promise((resolve) => server.close(resolve));
  }
});
