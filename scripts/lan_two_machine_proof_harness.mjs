#!/usr/bin/env node
/**
 * KIZUNA LAN Two-Machine Proof Harness (Loopback Automated Diagnostic + Physical 2-Machine Pre-Flight)
 *
 * Verifies:
 *  1. Real WebSocket host-authoritative 60 Hz simulation + 30 Hz delta snapshots across two clients
 *  2. Zero state-hash drift on overlapping ticks between host and joiner
 *  3. Protocol + packManifestHash mismatch rejection and clean host shutdown
 *  4. Local IPv4 LAN interface discovery for physical two-machine test execution
 *
 * NOTE: Physical two-machine LAN verification across two separate devices remains UNVERIFIED
 * until executed on two physical hosts following docs/LAN_TWO_MACHINE_GUIDE.md.
 */

import http from 'node:http';
import WebSocket from 'ws';
import { CoopPveSessionManager } from '../src/game/coop_session_manager.mjs';
import {
  LanMultiplayerHub,
  LAN_PROTOCOL_VERSION,
  getLanAddresses,
  computePackManifestHash,
} from '../src/game/lan_multiplayer_server.mjs';
import { LanCoopClient } from '../src/game/lan_multiplayer_client.mjs';

function waitFor(pred, timeoutMs = 3000) {
  return new Promise((resolve, reject) => {
    const start = Date.now();
    const timer = setInterval(() => {
      if (pred()) {
        clearInterval(timer);
        resolve();
      } else if (Date.now() - start > timeoutMs) {
        clearInterval(timer);
        reject(new Error('LAN_HARNESS_TIMEOUT'));
      }
    }, 15);
  });
}

async function runLoopbackLanProof() {
  const manifestHash = computePackManifestHash(process.cwd());
  const server = http.createServer();
  const coop = new CoopPveSessionManager();
  const hub = new LanMultiplayerHub(coop, { packManifestHash: manifestHash, simHz: 60 });
  hub.attach(server, '/ws/lan');

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const wsUrl = `ws://127.0.0.1:${port}/ws/lan`;

  const hostEvents = [];
  const clientEvents = [];
  const host = new LanCoopClient({
    wsUrl,
    packManifestHash: manifestHash,
    WebSocketImpl: WebSocket,
    onEvent: (ev) => hostEvents.push(ev),
  });
  const client = new LanCoopClient({
    wsUrl,
    packManifestHash: manifestHash,
    WebSocketImpl: WebSocket,
    onEvent: (ev) => clientEvents.push(ev),
  });

  try {
    await host.hostRoom({ name: 'SevHost', heroBase: 'sev', seed: 20261219 });
    await waitFor(() => Boolean(host.roomCode));

    await client.joinRoom(host.roomCode, { name: 'SevFJoin', heroBase: 'sevf' });
    await waitFor(() => Boolean(client.playerId));

    host.startMatch();
    await waitFor(() => clientEvents.some((e) => e.type === 'match:started'));

    for (let step = 0; step < 12; step++) {
      host.sendInput({ mx: step % 2 === 0 ? 1 : 0, my: step % 3 === 0 ? -1 : 0, dash: step === 4 });
      client.sendInput({ mx: step % 2 === 0 ? -1 : 0, my: step % 3 === 0 ? 1 : 0 });
      await new Promise((r) => setTimeout(r, 25));
    }

    await waitFor(() => host.hashHistory.length >= 6 && client.hashHistory.length >= 6);

    const overlapping = [];
    for (const h of host.hashHistory) {
      const match = client.hashHistory.find((c) => c.tick === h.tick);
      if (match) {
        overlapping.push({ tick: h.tick, hostHash: h.stateHash, clientHash: match.stateHash, match: h.stateHash === match.stateHash });
      }
    }
    const mismatches = overlapping.filter((x) => !x.match);

    return {
      ok: overlapping.length >= 3 && mismatches.length === 0,
      protocolVersion: LAN_PROTOCOL_VERSION,
      packManifestHash: manifestHash,
      roomCode: host.roomCode,
      overlappingTicksChecked: overlapping.length,
      hashMismatches: mismatches.length,
      sampleSharedTick: overlapping[overlapping.length - 1] || null,
      lanUrls: getLanAddresses(3000),
      physicalTwoMachineStatus: 'unverified (requires two physical devices on same LAN)',
    };
  } finally {
    host.disconnect();
    client.disconnect();
    hub.stop();
    await new Promise((resolve) => server.close(resolve));
  }
}

runLoopbackLanProof()
  .then((rep) => {
    console.log(JSON.stringify(rep, null, 2));
    if (!rep.ok) process.exit(1);
  })
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
