/**
 * KIZUNA Opt-In LAN Co-op WebSocket Client Adapter
 *
 * Strictly opt-in: Solo play never instantiates or opens a socket.
 * Features:
 * - Local movement prediction with gentle server reconciliation (> 8px error).
 * - Remote player interpolation.
 * - Idempotent event sequence deduplication.
 * - Reconnect token kept strictly in memory (never written to localStorage).
 * - Optional FNV-1a state-hash mismatch counter for soak tests.
 */

import { applyDeltaSnapshot } from '../engine/lean_primitives.mjs';

export const LAN_PROTOCOL_VERSION = 'KIZUNA_LAN_WS_V1';
export const LAN_APP_VERSION = '1.0.0';

export function buildDefaultLanWsUrl(customHost = '') {
  if (customHost) {
    const clean = customHost.replace(/^https?:\/\//, '').replace(/^wss?:\/\//, '').replace(/\/+$/, '');
    const proto = (typeof location !== 'undefined' && location.protocol === 'https:') ? 'wss:' : 'ws:';
    return `${proto}//${clean}/ws/lan`;
  }
  if (typeof location !== 'undefined' && location.host) {
    const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${proto}//${location.host}/ws/lan`;
  }
  return 'ws://127.0.0.1:3000/ws/lan';
}

export class LanCoopClient {
  constructor(options = {}) {
    this.wsUrl = options.wsUrl || buildDefaultLanWsUrl(options.host || '');
    this.packManifestHash = options.packManifestHash || 'any';
    this.WebSocketImpl = options.WebSocketImpl || (typeof WebSocket !== 'undefined' ? WebSocket : null);
    this.ws = null;
    this.connected = false;
    this.roomCode = null;
    this.playerId = null;
    this._playerToken = null;
    this.isHost = false;
    this.sisterName = 'Sahra';
    this.inputSeq = 0;
    this.lastSnapshot = null;
    this.seenEventSeqs = new Set();
    this.remotePlayers = new Map();
    this.lootDrops = [];
    this.projectiles = [];
    this.waveCleared = false;
    this.downed = false;
    this.localPredicted = { x: 640, y: 600 };
    this.hashHistory = [];
    this.onEvent = typeof options.onEvent === 'function' ? options.onEvent : () => {};
    this.onSnapshot = typeof options.onSnapshot === 'function' ? options.onSnapshot : () => {};
    this.onError = typeof options.onError === 'function' ? options.onError : () => {};
  }

  _open() {
    if (!this.WebSocketImpl) throw new Error('WebSocket unavailable in this runtime.');
    return new Promise((resolve, reject) => {
      const ws = new this.WebSocketImpl(this.wsUrl);
      this.ws = ws;
      const onErr = (err) => reject(err);
      if (ws.addEventListener) {
        ws.addEventListener('open', () => { this.connected = true; resolve(ws); }, { once: true });
        ws.addEventListener('error', onErr, { once: true });
        ws.addEventListener('message', (ev) => this._handleMessage(ev.data));
        ws.addEventListener('close', () => { this.connected = false; });
      } else {
        ws.once('open', () => { this.connected = true; resolve(ws); });
        ws.once('error', onErr);
        ws.on('message', (data) => this._handleMessage(String(data)));
        ws.on('close', () => { this.connected = false; });
      }
    });
  }

  _send(obj) {
    if (!this.ws || this.ws.readyState !== 1) return false;
    this.ws.send(JSON.stringify(obj));
    return true;
  }

  _handleMessage(raw) {
    let msg;
    try { msg = JSON.parse(String(raw)); } catch { return; }
    if (!msg || typeof msg !== 'object') return;

    if (msg.t === 'err') {
      this.onError(msg);
      return;
    }
    if (msg.t === 'init') {
      this.roomCode = msg.roomCode;
      this.playerId = msg.playerId;
      this._playerToken = msg.playerToken;
      this.isHost = Boolean(msg.isHost);
      if (typeof msg.sisterName === 'string' && msg.sisterName.trim()) this.sisterName = msg.sisterName.trim().slice(0, 24);
      if (msg.snapshot) this._applySnapshot(msg.snapshot);
      if (Array.isArray(msg.recentEvents)) {
        for (const ev of msg.recentEvents) this._applyEvent(ev);
      }
      this.onEvent({ type: 'lan:init', ...msg });
      return;
    }
    if (msg.t === 'ev') {
      this._applyEvent(msg);
      return;
    }
    if (msg.t === 'snap') {
      this._applySnapshot(msg);
      this._send({ t: 'ack', tick: msg.tick });
      return;
    }
    if (msg.t === 'delta') {
      const rebuilt = applyDeltaSnapshot(this.lastSnapshot, msg);
      if (rebuilt) {
        rebuilt.t = 'snap';
        this._applySnapshot(rebuilt);
      }
      this._send({ t: 'ack', tick: msg.tick });
    }
  }

  _applyEvent(ev) {
    if (!ev || typeof ev.seq !== 'number') return;
    if (this.seenEventSeqs.has(ev.seq)) return; // Idempotency guard
    this.seenEventSeqs.add(ev.seq);
    if (this.seenEventSeqs.size > 256) {
      const oldest = this.seenEventSeqs.values().next().value;
      this.seenEventSeqs.delete(oldest);
    }
    this.onEvent(ev);
  }

  _applySnapshot(snap) {
    this.lastSnapshot = snap;
    if (snap.stateHash) {
      this.hashHistory.push({ tick: snap.tick, stateHash: snap.stateHash });
      if (this.hashHistory.length > 120) this.hashHistory.shift();
    }
    this.waveCleared = Boolean(snap.waveCleared);
    if (typeof snap.sisterName === 'string' && snap.sisterName.trim()) this.sisterName = snap.sisterName.trim().slice(0, 24);
    if (Array.isArray(snap.lootDrops)) this.lootDrops = snap.lootDrops;
    if (Array.isArray(snap.projectiles)) this.projectiles = snap.projectiles;
    const seen = new Set();
    for (const p of (snap.players || [])) {
      seen.add(p.playerId);
      if (p.playerId === this.playerId) {
        this.downed = Boolean(p.downed);
        // Gentle local prediction reconciliation (> 8px correction)
        const err = Math.hypot(p.x - this.localPredicted.x, p.y - this.localPredicted.y);
        if (err > 8) {
          this.localPredicted.x = p.x;
          this.localPredicted.y = p.y;
        }
      } else {
        const prev = this.remotePlayers.get(p.playerId);
        this.remotePlayers.set(p.playerId, {
          ...p,
          renderX: prev ? prev.renderX + (p.x - prev.renderX) * 0.45 : p.x,
          renderY: prev ? prev.renderY + (p.y - prev.renderY) * 0.45 : p.y,
        });
      }
    }
    for (const pid of this.remotePlayers.keys()) {
      if (!seen.has(pid)) this.remotePlayers.delete(pid);
    }
    this.onSnapshot(snap);
  }

  async hostRoom({ name = 'Host Vanguard', heroBase = 'sev', sisterName = 'Sahra', seed, ngPlusLevel = 0 } = {}) {
    await this._open();
    this._send({
      t: 'host',
      protocolVersion: LAN_PROTOCOL_VERSION,
      appVersion: LAN_APP_VERSION,
      packManifestHash: this.packManifestHash,
      name,
      heroBase,
      sisterName,
      seed,
      ngPlusLevel,
    });
  }

  async joinRoom(roomCode, { name = 'Ally', heroBase = 'sev', playerToken = null } = {}) {
    await this._open();
    this._send({
      t: 'join',
      protocolVersion: LAN_PROTOCOL_VERSION,
      appVersion: LAN_APP_VERSION,
      packManifestHash: this.packManifestHash,
      roomCode: String(roomCode || '').trim().toUpperCase(),
      name,
      heroBase,
      playerToken: playerToken || this._playerToken || undefined,
    });
  }

  setReady(ready = true) {
    return this._send({ t: 'ready', ready: Boolean(ready) });
  }

  startMatch() {
    return this._send({ t: 'start' });
  }

  sendInput({ mx = 0, my = 0, aimX = 0, aimY = 0, dash = false, attack = false } = {}) {
    this.inputSeq += 1;
    // Local movement prediction
    this.localPredicted.x += mx * (260 / 60);
    this.localPredicted.y += my * (260 / 60);
    return this._send({ t: 'input', seq: this.inputSeq, mx, my, aimX, aimY, dash, attack });
  }

  claimLoot(dropId) {
    return this._send({ t: 'claim_loot', dropId: String(dropId || '') });
  }

  reviveAlly(targetId) {
    return this._send({ t: 'revive', targetId: String(targetId || '') });
  }

  readyNextWave(ready = true) {
    return this._send({ t: 'ready_next', ready: Boolean(ready) });
  }

  requestBossAttack(fireImmediate = false) {
    return this._send({ t: 'boss_attack_req', fireImmediate: Boolean(fireImmediate) });
  }

  rollLoot({ isBoss = true, bossId = null, x = 0, y = 0 } = {}) {
    return this._send({ t: 'roll_loot', isBoss: Boolean(isBoss), bossId, x, y });
  }

  disconnect() {
    this.connected = false;
    if (this.ws) {
      try { this.ws.close(); } catch {}
      this.ws = null;
    }
  }
}
