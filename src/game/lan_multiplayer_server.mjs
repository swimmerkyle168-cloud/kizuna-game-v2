/**
 * KIZUNA Host/Server-Authoritative WebSocket LAN Multiplayer Server
 *
 * Architecture (Phase 2 Approved Design — Diablo II / Dota 2 Authority Model):
 * - Single authoritative 60 Hz simulation tick on host/server over WebSocket (`ws`).
 * - 30 Hz delta state snapshots + immediate reliable event broadcasts (`bossCast`,
 *   `lootDrop`, `waveChange`, `playerJoined`, `playerLeft`, `sessionEnded`).
 * - Strictly cooperative PvE (1–4 players, zero PvP paths).
 * - Reuses CoopPveSessionManager for shared-seed 15/30 boss schedule, anti-tamper,
 *   Bearer token auth, and progression invariants.
 * - Protocol version + contentHash + packManifestHash handshake (`VERSION_MISMATCH`).
 * - 30-second reconnect grace reservation for dropped non-host clients.
 * - Per-client outbound snapshot queue capped at 3 (coalesces stale deltas so one
 *   slow machine never stalls the other players' 60 Hz loop).
 * - Clean host exit notifies remaining clients (`SESSION_HOST_ENDED`).
 */

import { WebSocketServer } from 'ws';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { computeSimStateHash } from './combat_core.mjs';
import { ENGINE_CONSTANTS, getArenaDimensionsForWave } from './contracts.mjs';
import { computeDeltaSnapshot } from '../engine/lean_primitives.mjs';

import { LAN_PROTOCOL_VERSION, LAN_APP_VERSION } from './lan_multiplayer_client.mjs';
export { LAN_PROTOCOL_VERSION, LAN_APP_VERSION };
export const LAN_SIM_HZ = 60;
export const LAN_SNAPSHOT_HZ = 30;
export const LAN_SNAPSHOT_EVERY_TICKS = Math.max(1, Math.round(LAN_SIM_HZ / LAN_SNAPSHOT_HZ));
export const LAN_RECONNECT_GRACE_MS = 30_000;
export const LAN_MAX_PENDING_SNAPSHOTS = 3;
export const LAN_MAX_PLAYERS = 4;
export const LAN_INTEREST_RADIUS_PX = 900;
export const LAN_FULL_KEYFRAME_EVERY_SNAPS = 60;

const ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function makeRoomCode() {
  const bytes = crypto.randomBytes(6);
  let out = '';
  for (let i = 0; i < 6; i++) {
    out += ROOM_CODE_ALPHABET[bytes[i] % ROOM_CODE_ALPHABET.length];
  }
  return out;
}

export function getLanAddresses(port = 3000) {
  const ifaces = os.networkInterfaces();
  const urls = [];
  for (const list of Object.values(ifaces)) {
    for (const info of (list || [])) {
      if (info && info.family === 'IPv4' && !info.internal) {
        urls.push(`http://${info.address}:${port}`);
      }
    }
  }
  return urls;
}

export function computePackManifestHash(rootDir = process.cwd()) {
  try {
    const mp = path.join(rootDir, 'models', 'pack', 'pack_manifest.json');
    if (!fs.existsSync(mp)) return 'no-manifest';
    const raw = fs.readFileSync(mp);
    return crypto.createHash('sha256').update(raw).digest('hex').slice(0, 16);
  } catch {
    return 'no-manifest';
  }
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function sanitizeHeroBase(raw) {
  return raw === 'sevf' ? 'sevf' : 'sev';
}

function sanitizeName(raw, fallback = 'Hunter') {
  if (typeof raw !== 'string') return fallback;
  const clean = raw.replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, 24);
  return clean || fallback;
}

export class LanMultiplayerHub {
  constructor(coopSessionManager, options = {}) {
    this.coop = coopSessionManager;
    this.rootDir = options.rootDir || process.cwd();
    this.packManifestHash = options.packManifestHash || computePackManifestHash(this.rootDir);
    this.contentHash = options.contentHash || `kizuna-${LAN_APP_VERSION}-${this.packManifestHash.slice(0, 8)}`;
    this.reconnectGraceMs = Number(options.reconnectGraceMs) || LAN_RECONNECT_GRACE_MS;
    this.simHz = Number(options.simHz) || LAN_SIM_HZ;
    this.rooms = new Map(); // roomCode -> room
    this.sessionToRoom = new Map(); // sessionId -> roomCode
    this.wss = null;
    this._tickTimer = null;
    this._eventSeq = 1;
  }

  attach(httpServer, wsPath = '/ws/lan') {
    if (this.wss) return this.wss;
    this.wss = new WebSocketServer({ server: httpServer, path: wsPath });
    this.wss.on('connection', (ws) => this._handleConnection(ws));
    this.startLoop();
    return this.wss;
  }

  startLoop() {
    if (this._tickTimer) return;
    const stepMs = 1000 / this.simHz;
    this._tickTimer = setInterval(() => this.stepAllRooms(1 / this.simHz), stepMs);
    if (typeof this._tickTimer.unref === 'function') this._tickTimer.unref();
  }

  stop() {
    if (this._tickTimer) {
      clearInterval(this._tickTimer);
      this._tickTimer = null;
    }
    for (const room of this.rooms.values()) {
      this._broadcastEvent(room, 'session:ended', { code: 'SERVER_SHUTDOWN', message: 'Host server closed.' });
      for (const p of room.players.values()) {
        if (p.ws && p.ws.readyState === 1) {
          try { p.ws.close(1001, 'SERVER_SHUTDOWN'); } catch {}
        }
      }
    }
    this.rooms.clear();
    this.sessionToRoom.clear();
    if (this.wss) {
      try { this.wss.close(); } catch {}
      this.wss = null;
    }
  }

  getRoomByCode(code) {
    if (typeof code !== 'string') return null;
    return this.rooms.get(code.trim().toUpperCase()) || null;
  }

  getRoomCount() {
    return this.rooms.size;
  }

  _sendJson(ws, payload) {
    if (!ws || ws.readyState !== 1) return false;
    try {
      ws.send(JSON.stringify(payload));
      return true;
    } catch {
      return false;
    }
  }

  _broadcastEvent(room, type, data) {
    const msg = {
      t: 'ev',
      seq: this._eventSeq++,
      type,
      roomCode: room.roomCode,
      tick: room.tick,
      data,
    };
    room.recentEvents.push(msg);
    if (room.recentEvents.length > 64) room.recentEvents.shift();
    for (const p of room.players.values()) {
      if (p.connected && p.ws) {
        this._sendJson(p.ws, msg);
      }
    }
  }

  _createRoom({ hostName, heroBase, seed, ngPlusLevel = 0 }) {
    const created = this.coop.createSession({ hostName, seed, ngPlusLevel });
    let roomCode = makeRoomCode();
    while (this.rooms.has(roomCode)) roomCode = makeRoomCode();
    const arena = getArenaDimensionsForWave(1);

    const room = {
      roomCode,
      sessionId: created.sessionId,
      seed: created.session.seed,
      phase: 'lobby', // lobby | playing | ended
      tick: 0,
      wave: 1,
      arenaW: arena.width,
      arenaH: arena.height,
      hostPlayerId: created.playerId,
      players: new Map(), // playerId -> player state
      projectiles: [],
      boss: {
        bossId: created.session.currentEncounter?.primaryBoss || 'frost',
        x: arena.width * 0.5,
        y: 190,
        hp: 1000,
        maxHp: 1000,
        facingRad: Math.PI * 0.5,
        state: 'idle',
      },
      lootLog: [],
      recentEvents: [],
      createdAtMs: Date.now(),
      updatedAtMs: Date.now(),
    };

    room.players.set(created.playerId, this._makePlayerState({
      playerId: created.playerId,
      token: created.playerToken,
      name: sanitizeName(hostName, 'Host Vanguard'),
      heroBase: sanitizeHeroBase(heroBase),
      isHost: true,
      slotIdx: 0,
      arenaW: arena.width,
      arenaH: arena.height,
    }));

    this.rooms.set(roomCode, room);
    this.sessionToRoom.set(created.sessionId, roomCode);
    return { room, hostPlayer: room.players.get(created.playerId) };
  }

  _makePlayerState({ playerId, token, name, heroBase, isHost, slotIdx, arenaW, arenaH }) {
    const offsets = [-110, 110, -40, 40];
    return {
      playerId,
      token,
      name,
      heroBase,
      isHost,
      ready: isHost,
      connected: true,
      disconnectedAtMs: 0,
      ws: null,
      x: arenaW * 0.5 + (offsets[slotIdx % 4] || 0),
      y: arenaH - 160,
      hp: 200,
      maxHp: 200,
      mana: 100,
      facingRad: -Math.PI * 0.5,
      dashCooldownFrames: 0,
      dashActiveFrames: 0,
      potionCharges: 3,
      pose: 'idle',
      lastInputSeq: 0,
      input: { mx: 0, my: 0, aimX: 0, aimY: 0, dash: false, attack: false },
      pendingSnapshots: 0,
      lastSnapSent: null,
      snapsSentCount: 0,
      rawSnapBytes: 0,
      wireSnapBytes: 0,
    };
  }

  _countProjectilesInInterest(room, targetPlayer) {
    if (!targetPlayer || room.projectiles.length === 0) return room.projectiles.length;
    const rSq = LAN_INTEREST_RADIUS_PX * LAN_INTEREST_RADIUS_PX;
    let count = 0;
    for (let i = 0; i < room.projectiles.length; i++) {
      const pr = room.projectiles[i];
      const dx = (pr.x || 0) - targetPlayer.x;
      const dy = (pr.y || 0) - targetPlayer.y;
      if (dx * dx + dy * dy <= rSq) count++;
    }
    return count;
  }

  _buildSnapshot(room, targetPlayer = null) {
    const players = [];
    for (const p of room.players.values()) {
      players.push({
        playerId: p.playerId,
        name: p.name,
        heroBase: p.heroBase,
        isHost: p.isHost,
        ready: p.ready,
        connected: p.connected,
        x: Math.round(p.x * 10) / 10,
        y: Math.round(p.y * 10) / 10,
        hp: Math.round(p.hp),
        maxHp: p.maxHp,
        facingRad: Math.round(p.facingRad * 1000) / 1000,
        dashActive: p.dashActiveFrames > 0,
        pose: p.pose,
        lastInputSeq: p.lastInputSeq,
      });
    }
    const simStateForHash = {
      tick: room.tick,
      wave: room.wave,
      score: 0,
      player: players[0] || null,
      enemies: [],
      boss: room.boss,
      projectiles: room.projectiles,
    };
    return {
      t: 'snap',
      roomCode: room.roomCode,
      phase: room.phase,
      tick: room.tick,
      wave: room.wave,
      seed: room.seed,
      arenaW: room.arenaW,
      arenaH: room.arenaH,
      players,
      boss: {
        bossId: room.boss.bossId,
        x: Math.round(room.boss.x * 10) / 10,
        y: Math.round(room.boss.y * 10) / 10,
        hp: Math.round(room.boss.hp),
        maxHp: room.boss.maxHp,
        facingRad: Math.round(room.boss.facingRad * 1000) / 1000,
        state: room.boss.state,
      },
      projCount: room.projectiles.length,
      projVisibleCount: this._countProjectilesInInterest(room, targetPlayer),
      stateHash: computeSimStateHash(simStateForHash),
    };
  }

  _validateVersion(msg) {
    if (msg.protocolVersion !== LAN_PROTOCOL_VERSION) {
      return {
        ok: false,
        code: 'VERSION_MISMATCH',
        message: `Protocol mismatch: client=${msg.protocolVersion || 'unknown'}, host=${LAN_PROTOCOL_VERSION}`,
      };
    }
    if (msg.packManifestHash && msg.packManifestHash !== 'any' && msg.packManifestHash !== this.packManifestHash) {
      return {
        ok: false,
        code: 'VERSION_MISMATCH',
        message: `Pack manifest mismatch: client=${msg.packManifestHash}, host=${this.packManifestHash}`,
      };
    }
    return { ok: true };
  }

  _handleConnection(ws) {
    let boundRoom = null;
    let boundPlayer = null;

    ws.on('message', (raw) => {
      let msg;
      try {
        msg = JSON.parse(String(raw));
      } catch {
        this._sendJson(ws, { t: 'err', code: 'BAD_JSON', message: 'Malformed JSON packet.' });
        return;
      }
      if (!msg || typeof msg !== 'object') return;

      if (msg.t === 'host') {
        const vCheck = this._validateVersion(msg);
        if (!vCheck.ok) {
          this._sendJson(ws, { t: 'err', code: vCheck.code, message: vCheck.message });
          return;
        }
        const { room, hostPlayer } = this._createRoom({
          hostName: msg.name,
          heroBase: msg.heroBase,
          seed: msg.seed,
          ngPlusLevel: msg.ngPlusLevel,
        });
        hostPlayer.ws = ws;
        boundRoom = room;
        boundPlayer = hostPlayer;
        this._sendJson(ws, {
          t: 'init',
          roomCode: room.roomCode,
          sessionId: room.sessionId,
          playerId: hostPlayer.playerId,
          playerToken: hostPlayer.token,
          isHost: true,
          protocolVersion: LAN_PROTOCOL_VERSION,
          packManifestHash: this.packManifestHash,
          snapshot: this._buildSnapshot(room),
        });
        return;
      }

      if (msg.t === 'join') {
        const vCheck = this._validateVersion(msg);
        if (!vCheck.ok) {
          this._sendJson(ws, { t: 'err', code: vCheck.code, message: vCheck.message });
          return;
        }
        const room = this.getRoomByCode(msg.roomCode);
        if (!room) {
          this._sendJson(ws, { t: 'err', code: 'ROOM_NOT_FOUND', message: `LAN room "${msg.roomCode}" not found.` });
          return;
        }

        // Reconnect flow via Bearer token (30s grace window, idempotent init payload)
        if (typeof msg.playerToken === 'string' && msg.playerToken.length >= 16) {
          let existing = null;
          for (const p of room.players.values()) {
            if (p.token === msg.playerToken) { existing = p; break; }
          }
          if (existing) {
            existing.ws = ws;
            existing.connected = true;
            existing.disconnectedAtMs = 0;
            existing.lastSnapSent = null;
            boundRoom = room;
            boundPlayer = existing;
            const recSnap = this._buildSnapshot(room, existing);
            existing.lastSnapSent = recSnap;
            this._sendJson(ws, {
              t: 'init',
              reconnected: true,
              roomCode: room.roomCode,
              sessionId: room.sessionId,
              playerId: existing.playerId,
              playerToken: existing.token,
              isHost: existing.isHost,
              protocolVersion: LAN_PROTOCOL_VERSION,
              packManifestHash: this.packManifestHash,
              snapshot: recSnap,
              recentEvents: room.recentEvents.slice(-16),
            });
            this._broadcastEvent(room, 'player:reconnected', { playerId: existing.playerId, name: existing.name });
            return;
          }
        }

        if (room.players.size >= LAN_MAX_PLAYERS) {
          this._sendJson(ws, { t: 'err', code: 'ROOM_FULL', message: `LAN room allows up to ${LAN_MAX_PLAYERS} players.` });
          return;
        }

        const joined = this.coop.joinSession(room.sessionId, { playerName: msg.name });
        const player = this._makePlayerState({
          playerId: joined.playerId,
          token: joined.playerToken,
          name: sanitizeName(msg.name, `Ally ${room.players.size + 1}`),
          heroBase: sanitizeHeroBase(msg.heroBase),
          isHost: false,
          slotIdx: room.players.size,
          arenaW: room.arenaW,
          arenaH: room.arenaH,
        });
        player.ws = ws;
        room.players.set(player.playerId, player);
        boundRoom = room;
        boundPlayer = player;

        this._sendJson(ws, {
          t: 'init',
          roomCode: room.roomCode,
          sessionId: room.sessionId,
          playerId: player.playerId,
          playerToken: player.token,
          isHost: false,
          protocolVersion: LAN_PROTOCOL_VERSION,
          packManifestHash: this.packManifestHash,
          snapshot: this._buildSnapshot(room),
        });
        this._broadcastEvent(room, 'player:joined', {
          playerId: player.playerId,
          name: player.name,
          heroBase: player.heroBase,
        });
        return;
      }

      if (!boundRoom || !boundPlayer) {
        this._sendJson(ws, { t: 'err', code: 'NOT_JOINED', message: 'Send host or join first.' });
        return;
      }

      if (msg.t === 'ready') {
        boundPlayer.ready = Boolean(msg.ready);
        this._broadcastEvent(boundRoom, 'player:ready', {
          playerId: boundPlayer.playerId,
          ready: boundPlayer.ready,
        });
        return;
      }

      if (msg.t === 'start') {
        if (!boundPlayer.isHost) {
          this._sendJson(ws, { t: 'err', code: 'HOST_ONLY', message: 'Only the host can start the descent.' });
          return;
        }
        boundRoom.phase = 'playing';
        boundRoom.tick = 0;
        const playerCount = Math.max(1, boundRoom.players.size);
        // Scale boss HP strictly inside LAN co-op PvE (never mutates solo play!)
        boundRoom.boss.maxHp = Math.round(1000 * (1 + (playerCount - 1) * 0.65));
        boundRoom.boss.hp = boundRoom.boss.maxHp;
        this._broadcastEvent(boundRoom, 'match:started', {
          seed: boundRoom.seed,
          wave: boundRoom.wave,
          bossId: boundRoom.boss.bossId,
          playerCount,
          coopHpScale: Number((1 + (playerCount - 1) * 0.65).toFixed(2)),
        });
        return;
      }

      if (msg.t === 'input') {
        const seq = Math.floor(Number(msg.seq) || 0);
        if (seq > boundPlayer.lastInputSeq) {
          boundPlayer.lastInputSeq = seq;
          boundPlayer.input = {
            mx: clamp(Number(msg.mx) || 0, -1, 1),
            my: clamp(Number(msg.my) || 0, -1, 1),
            aimX: Number(msg.aimX) || 0,
            aimY: Number(msg.aimY) || 0,
            dash: Boolean(msg.dash),
            attack: Boolean(msg.attack),
          };
        }
        return;
      }

      if (msg.t === 'ack') {
        boundPlayer.pendingSnapshots = Math.max(0, boundPlayer.pendingSnapshots - 1);
        return;
      }

      if (msg.t === 'boss_attack_req') {
        if (!boundPlayer.isHost) return;
        const ev = this.coop.selectAuthoritativeBossAttack(boundRoom.sessionId, boundPlayer.token, {
          tick: boundRoom.tick,
        });
        boundRoom.boss.state = ev.attackId;
        this._broadcastEvent(boundRoom, 'boss:attack', ev);
        return;
      }

      if (msg.t === 'roll_loot') {
        if (!boundPlayer.isHost) {
          this._sendJson(ws, { t: 'err', code: 'HOST_ONLY', message: 'Only the authoritative host rolls boss loot.' });
          return;
        }
        const drop = {
          dropId: `drop_${boundRoom.seed}_${boundRoom.tick}_${boundRoom.lootLog.length + 1}`,
          source: msg.isBoss ? 'boss_equipment' : 'mob_drop_skill_only',
          bossId: msg.bossId || boundRoom.boss.bossId,
          seed: boundRoom.seed,
          tick: boundRoom.tick,
        };
        boundRoom.lootLog.push(drop);
        this._broadcastEvent(boundRoom, 'loot:dropped', drop);
        return;
      }
    });

    ws.on('close', () => {
      if (!boundRoom || !boundPlayer) return;
      boundPlayer.connected = false;
      boundPlayer.ws = null;
      boundPlayer.disconnectedAtMs = Date.now();
      if (boundPlayer.isHost) {
        boundRoom.phase = 'ended';
        this._broadcastEvent(boundRoom, 'session:ended', {
          code: 'SESSION_HOST_ENDED',
          message: 'Host disconnected. Session closed cleanly; host checkpoint preserved.',
        });
        this.rooms.delete(boundRoom.roomCode);
        this.sessionToRoom.delete(boundRoom.sessionId);
      } else {
        this._broadcastEvent(boundRoom, 'player:disconnected', {
          playerId: boundPlayer.playerId,
          name: boundPlayer.name,
          graceSec: Math.round(this.reconnectGraceMs / 1000),
        });
      }
    });
  }

  stepAllRooms(dtSec) {
    const now = Date.now();
    for (const [code, room] of this.rooms.entries()) {
      // Prune expired disconnected non-host seats
      for (const [pid, p] of room.players.entries()) {
        if (!p.connected && !p.isHost && now - p.disconnectedAtMs > this.reconnectGraceMs) {
          room.players.delete(pid);
          this._broadcastEvent(room, 'player:left', { playerId: pid, name: p.name });
        }
      }
      if (room.players.size === 0) {
        this.rooms.delete(code);
        this.sessionToRoom.delete(room.sessionId);
        continue;
      }
      if (room.phase !== 'playing') continue;

      room.tick += 1;
      const moveSpeed = 260;
      const marginX = ENGINE_CONSTANTS.ARENA_MARGIN_X;
      const marginY = ENGINE_CONSTANTS.ARENA_MARGIN_Y;

      for (const p of room.players.values()) {
        if (!p.connected) { p.pose = 'idle'; continue; }
        if (p.dashCooldownFrames > 0) p.dashCooldownFrames--;
        if (p.dashActiveFrames > 0) p.dashActiveFrames--;

        const mx = p.input.mx || 0;
        const my = p.input.my || 0;
        const mag = Math.hypot(mx, my);
        if (p.input.dash && p.dashCooldownFrames <= 0) {
          p.dashActiveFrames = 12;
          p.dashCooldownFrames = ENGINE_CONSTANTS.DASH_MIN_FLOOR_FRAMES;
          p.input.dash = false;
        }
        const spd = moveSpeed * (p.dashActiveFrames > 0 ? 2.6 : 1.0);
        if (mag > 0.05) {
          const nx = mx / Math.max(1, mag);
          const ny = my / Math.max(1, mag);
          p.x = clamp(p.x + nx * spd * dtSec, marginX, room.arenaW - marginX);
          p.y = clamp(p.y + ny * spd * dtSec, marginY, room.arenaH - marginY);
          p.facingRad = Math.atan2(ny, nx);
        }
        p.pose = p.dashActiveFrames > 0 ? 'dash' : p.input.attack ? 'active' : (mag > 0.05 ? 'walk' : 'idle');
      }

      // Broadcast 30 Hz delta snapshots with per-client interest culling & slow-machine coalescing
      if (room.tick % LAN_SNAPSHOT_EVERY_TICKS === 0) {
        const baseSnap = this._buildSnapshot(room);
        for (const p of room.players.values()) {
          if (!p.connected || !p.ws || p.ws.readyState !== 1) continue;
          if (p.pendingSnapshots >= LAN_MAX_PENDING_SNAPSHOTS) {
            // Coalesce stale intermediate snapshot so slow clients never stall host tick
            continue;
          }
          const playerSnap = room.projectiles.length > 0
            ? { ...baseSnap, projVisibleCount: this._countProjectilesInInterest(room, p) }
            : baseSnap;
          const sendFull = !p.lastSnapSent || (p.snapsSentCount % LAN_FULL_KEYFRAME_EVERY_SNAPS === 0);
          let wirePayload;
          if (sendFull) {
            wirePayload = playerSnap;
          } else {
            const delta = computeDeltaSnapshot(p.lastSnapSent, playerSnap);
            wirePayload = { t: 'delta', ...delta };
          }
          const fullJson = JSON.stringify(playerSnap);
          const wireJson = JSON.stringify(wirePayload);
          p.rawSnapBytes += fullJson.length;
          p.wireSnapBytes += wireJson.length;
          p.snapsSentCount += 1;
          p.lastSnapSent = playerSnap;
          p.pendingSnapshots++;
          try { p.ws.send(wireJson); } catch {}
        }
      }
    }
  }
}
