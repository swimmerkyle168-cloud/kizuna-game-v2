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
import { getCanonicalBossAttackSpec } from './boss_attack_catalog.mjs';
import {
  ATTACK_RESOLUTION,
  BODY_TARGET_SOCKETS,
  evaluateUniversal25DContact,
  resolveAttackContractDescriptor,
} from './attack_spatial_contract.mjs';
import {
  sweptProjectileHitsCircle,
  pushProjectileTrailSample,
} from './attack_trajectory_contract.mjs';
import {
  UNIVERSAL_ANIM_STATES,
  validateFiniteProjectile,
  stepEntityAnimController,
  triggerVisualHitstop,
  stepVisualHitstop,
} from './universal_animation_controller.mjs';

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

const FORBIDDEN_OBJECT_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function hasForbiddenKeys(obj, depth = 0) {
  if (!obj || typeof obj !== 'object' || depth > 4) return false;
  if (Array.isArray(obj)) {
    for (let i = 0; i < Math.min(obj.length, 32); i++) {
      if (hasForbiddenKeys(obj[i], depth + 1)) return true;
    }
    return false;
  }
  for (const key of Object.keys(obj)) {
    if (FORBIDDEN_OBJECT_KEYS.has(key)) return true;
    if (hasForbiddenKeys(obj[key], depth + 1)) return true;
  }
  return false;
}

function finiteNumber(v, fallback = 0) {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function clamp(v, lo, hi, fallback = lo) {
  const n = finiteNumber(v, fallback);
  return Math.max(lo, Math.min(hi, n));
}

function sanitizeHeroBase(raw) {
  return raw === 'sevf' ? 'sevf' : 'sev';
}

function sanitizeName(raw, fallback = 'Hunter') {
  if (typeof raw !== 'string') return fallback;
  const clean = raw.replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, 24);
  return clean || fallback;
}

const VALID_DROP_SKILLS = new Set(['FIRE', 'ICE', 'HOMING', 'PIERCE', 'TRI', 'SPLIT', 'RAPID', 'BOMB']);
function sanitizeDropSkillId(raw) {
  if (typeof raw !== 'string') return null;
  const up = raw.trim().toUpperCase();
  return VALID_DROP_SKILLS.has(up) ? up : null;
}

export class LanMultiplayerHub {
  constructor(coopSessionManager, options = {}) {
    this.coop = coopSessionManager;
    this.rootDir = options.rootDir || process.cwd();
    this.packManifestHash = options.packManifestHash || computePackManifestHash(this.rootDir);
    this.contentHash = options.contentHash || `kizuna-${LAN_APP_VERSION}-${this.packManifestHash.slice(0, 8)}`;
    this.reconnectGraceMs = Number(options.reconnectGraceMs) || LAN_RECONNECT_GRACE_MS;
    this.simHz = Number(options.simHz) || LAN_SIM_HZ;
    this.maxRooms = Math.max(4, Math.min(128, Number(options.maxRooms) || 32));
    this.rooms = new Map(); // roomCode -> room
    this.sessionToRoom = new Map(); // sessionId -> roomCode
    this.wss = null;
    this._tickTimer = null;
    this._eventSeq = 1;
  }

  attach(httpServer, wsPath = '/ws/lan') {
    if (this.wss) return this.wss;
    this.wss = new WebSocketServer({
      server: httpServer,
      path: wsPath,
      maxPayload: 32 * 1024,
    });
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

  _createRoom({ hostName, heroBase, seed, ngPlusLevel = 0, sisterName = 'Sahra' }) {
    const created = this.coop.createSession({ hostName, seed, ngPlusLevel });
    let roomCode = makeRoomCode();
    while (this.rooms.has(roomCode)) roomCode = makeRoomCode();
    const arena = getArenaDimensionsForWave(1);

    const room = {
      roomCode,
      sessionId: created.sessionId,
      seed: created.session.seed,
      sisterName: sanitizeName(sisterName, 'Sahra'),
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
        phase2: false,
        defeated: false,
        aiCooldownFrames: 75,
        windupFrames: 0,
        pendingAttack: null,
      },
      waveCleared: false,
      lootDrops: [],
      lootLog: [],
      recentEvents: [],
      rejectedProjectiles: 0,
      _nextProjId: 1,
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
      attackCooldownFrames: 0,
      invulnFrames: 0,
      downed: false,
      readyNextWave: false,
      potionCharges: 3,
      dropSkillSlotA: null,
      dropSkillSlotB: null,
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
        downed: Boolean(p.downed),
        readyNextWave: Boolean(p.readyNextWave),
        dropSkillSlotA: p.dropSkillSlotA || null,
        dropSkillSlotB: p.dropSkillSlotB || null,
        pose: p.pose,
        animState: p.animState || UNIVERSAL_ANIM_STATES.IDLE,
        visualHitstop: (p.visualHitstopFrames || 0) > 0,
        lastInputSeq: p.lastInputSeq,
      });
    }
    const visibleLoot = room.lootDrops
      .filter((d) => !d.claimedBy)
      .map((d) => ({
        dropId: d.dropId,
        x: Math.round(d.x),
        y: Math.round(d.y),
        source: d.source,
        bossId: d.bossId,
      }));
    const projCompact = room.projectiles.slice(0, 32).map((pr) => ({
      id: pr.id,
      x: Math.round(pr.x),
      y: Math.round(pr.y),
      r: pr.radius,
    }));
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
      waveCleared: Boolean(room.waveCleared),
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
        animState: room.boss.animState || UNIVERSAL_ANIM_STATES.IDLE,
        visualHitstop: (room.boss.visualHitstopFrames || 0) > 0,
        phase2: Boolean(room.boss.phase2),
        defeated: Boolean(room.boss.defeated),
      },
      lootDrops: visibleLoot,
      projectiles: projCompact,
      projCount: room.projectiles.length,
      projVisibleCount: this._countProjectilesInInterest(room, targetPlayer),
      rejectedProjectiles: room.rejectedProjectiles || 0,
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
      const rawStr = typeof raw === 'string' ? raw : Buffer.isBuffer(raw) ? raw.toString('utf8') : String(raw);
      if (rawStr.length > 32768) {
        this._sendJson(ws, { t: 'err', code: 'PACKET_TOO_LARGE', message: 'Packet exceeds 32 KB limit.' });
        return;
      }
      let msg;
      try {
        msg = JSON.parse(rawStr);
      } catch {
        this._sendJson(ws, { t: 'err', code: 'BAD_JSON', message: 'Malformed JSON packet.' });
        return;
      }
      if (!msg || typeof msg !== 'object' || Array.isArray(msg) || hasForbiddenKeys(msg)) return;

      if (msg.t === 'host') {
        if (this.rooms.size >= this.maxRooms) {
          this._sendJson(ws, { t: 'err', code: 'SERVER_ROOMS_FULL', message: 'Maximum active LAN rooms reached.' });
          return;
        }
        const vCheck = this._validateVersion(msg);
        if (!vCheck.ok) {
          this._sendJson(ws, { t: 'err', code: vCheck.code, message: vCheck.message });
          return;
        }
        const safeSeed = Number.isFinite(Number(msg.seed)) ? Math.floor(Number(msg.seed)) : undefined;
        const safeNgPlus = Math.floor(clamp(msg.ngPlusLevel, 0, 99, 0));
        const { room, hostPlayer } = this._createRoom({
          hostName: msg.name,
          heroBase: msg.heroBase,
          seed: safeSeed,
          ngPlusLevel: safeNgPlus,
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
        const seq = Math.floor(finiteNumber(msg.seq, 0));
        if (seq > boundPlayer.lastInputSeq && seq <= Number.MAX_SAFE_INTEGER) {
          boundPlayer.lastInputSeq = seq;
          boundPlayer.input = {
            mx: clamp(msg.mx, -1, 1, 0),
            my: clamp(msg.my, -1, 1, 0),
            aimX: clamp(msg.aimX, -8192, 8192, 0),
            aimY: clamp(msg.aimY, -8192, 8192, 0),
            dash: Boolean(msg.dash),
            attack: Boolean(msg.attack),
          };
        }
        return;
      }

      if (msg.t === 'drop_skill') {
        if (!boundPlayer.downed && boundPlayer.connected) {
          boundPlayer.dropSkillSlotA = sanitizeDropSkillId(msg.slotA);
          boundPlayer.dropSkillSlotB = sanitizeDropSkillId(msg.slotB);
          this._broadcastEvent(boundRoom, 'player:drop_skill', {
            playerId: boundPlayer.playerId,
            slotA: boundPlayer.dropSkillSlotA,
            slotB: boundPlayer.dropSkillSlotB,
          });
        }
        return;
      }

      if (msg.t === 'ack') {
        boundPlayer.pendingSnapshots = Math.max(0, boundPlayer.pendingSnapshots - 1);
        return;
      }

      if (msg.t === 'boss_attack_req') {
        if (!boundPlayer.isHost) return;
        this._triggerBossAttack(boundRoom, boundPlayer.token, msg.fireImmediate === true);
        return;
      }

      if (msg.t === 'roll_loot') {
        if (!boundPlayer.isHost) {
          this._sendJson(ws, { t: 'err', code: 'HOST_ONLY', message: 'Only the authoritative host rolls boss loot.' });
          return;
        }
        const drop = this._spawnLootDrop(boundRoom, {
          isBoss: Boolean(msg.isBoss),
          bossId: msg.bossId || boundRoom.boss.bossId,
          x: Number.isFinite(msg.x) ? Number(msg.x) : boundRoom.boss.x,
          y: Number.isFinite(msg.y) ? Number(msg.y) : boundRoom.boss.y,
        });
        this._broadcastEvent(boundRoom, 'loot:dropped', drop);
        return;
      }

      if (msg.t === 'claim_loot') {
        if (boundPlayer.downed || !boundPlayer.connected) {
          this._sendJson(ws, { t: 'err', code: 'PLAYER_DOWNED', message: 'Downed players cannot pick up loot.' });
          return;
        }
        const dropId = String(msg.dropId || '').trim();
        const drop = boundRoom.lootDrops.find((d) => d.dropId === dropId);
        if (!drop) {
          this._sendJson(ws, { t: 'err', code: 'LOOT_NOT_FOUND', message: `Loot "${dropId}" does not exist.` });
          return;
        }
        if (drop.claimedBy) {
          this._sendJson(ws, { t: 'err', code: 'LOOT_ALREADY_CLAIMED', message: `Loot "${dropId}" was already claimed.` });
          return;
        }
        // Atomic single-winner claim inside single-threaded host authority tick
        drop.claimedBy = boundPlayer.playerId;
        drop.claimedAtTick = boundRoom.tick;
        this._broadcastEvent(boundRoom, 'loot:claimed', {
          dropId: drop.dropId,
          playerId: boundPlayer.playerId,
          playerName: boundPlayer.name,
          source: drop.source,
        });
        return;
      }

      if (msg.t === 'revive') {
        if (boundPlayer.downed || !boundPlayer.connected) {
          this._sendJson(ws, { t: 'err', code: 'PLAYER_DOWNED', message: 'You cannot revive while downed.' });
          return;
        }
        const target = boundRoom.players.get(String(msg.targetId || ''));
        if (!target || !target.downed || target.playerId === boundPlayer.playerId) {
          this._sendJson(ws, { t: 'err', code: 'REVIVE_INVALID', message: 'Target ally is not downed.' });
          return;
        }
        const dist = Math.hypot(target.x - boundPlayer.x, target.y - boundPlayer.y);
        if (dist > 110) {
          this._sendJson(ws, { t: 'err', code: 'REVIVE_OUT_OF_RANGE', message: 'Move closer to revive your ally.' });
          return;
        }
        target.downed = false;
        target.hp = Math.round(target.maxHp * 0.5);
        target.invulnFrames = 60;
        target.pose = 'idle';
        this._broadcastEvent(boundRoom, 'player:revived', {
          targetId: target.playerId,
          targetName: target.name,
          byPlayerId: boundPlayer.playerId,
          byName: boundPlayer.name,
          hp: target.hp,
        });
        return;
      }

      if (msg.t === 'ready_next') {
        boundPlayer.readyNextWave = msg.ready !== false;
        this._broadcastEvent(boundRoom, 'wave:ready', {
          playerId: boundPlayer.playerId,
          ready: boundPlayer.readyNextWave,
        });
        if (boundRoom.waveCleared) {
          let allReady = true;
          for (const pl of boundRoom.players.values()) {
            if (pl.connected && !pl.readyNextWave) { allReady = false; break; }
          }
          if (allReady) {
            this._advanceRoomWave(boundRoom);
          }
        }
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
        stepVisualHitstop(p);
        if (!p.connected) { p.pose = 'idle'; stepEntityAnimController(p, UNIVERSAL_ANIM_STATES.IDLE, 12); continue; }
        if (p.invulnFrames > 0) p.invulnFrames--;
        if (p.attackCooldownFrames > 0) p.attackCooldownFrames--;
        if (p.downed) { p.pose = 'dead'; stepEntityAnimController(p, UNIVERSAL_ANIM_STATES.DEFEAT, 12); continue; }
        if (p.dashCooldownFrames > 0) p.dashCooldownFrames--;
        if (p.dashActiveFrames > 0) p.dashActiveFrames--;

        const mx = p.input.mx || 0;
        const my = p.input.my || 0;
        const mag = Math.hypot(mx, my);
        if (p.input.dash && p.dashCooldownFrames <= 0) {
          p.dashActiveFrames = 12;
          p.dashCooldownFrames = ENGINE_CONSTANTS.DASH_MIN_FLOOR_FRAMES;
          p.invulnFrames = Math.max(p.invulnFrames, 14);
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
        stepEntityAnimController(
          p,
          p.dashActiveFrames > 0
            ? UNIVERSAL_ANIM_STATES.DASH
            : p.input.attack
              ? UNIVERSAL_ANIM_STATES.ATTACK
              : (mag > 0.05 ? UNIVERSAL_ANIM_STATES.WALK : UNIVERSAL_ANIM_STATES.IDLE),
          14
        );

        // Authoritative player attack -> boss damage validation via canonical 2.5D spatial contract
        if (p.input.attack && p.attackCooldownFrames <= 0 && !room.boss.defeated && !room.waveCleared) {
          p.attackCooldownFrames = 20;
          const playerReachPx = 420; // Matches canonical auto-weapon ceiling (250-450px)
          const contact = evaluateUniversal25DContact({
            resolution: ATTACK_RESOLUTION.TARGETED_MELEE,
            activePhase: true,
            damagePointReached: true,
            attacker: { kind: p.heroBase || 'sev', x: p.x, y: p.y, baseZ: 0 },
            target: { kind: 'boss', x: room.boss.x, y: room.boss.y, baseZ: 0, hurtboxRadius: 44 },
            aimAngle: Math.atan2(room.boss.y - p.y, room.boss.x - p.x),
            facingConeRad: Math.PI * 2,
            combatReachPx: playerReachPx,
            weaponElevationZ: 48,
            weaponStrikeThicknessZ: 64,
          });
          if (contact.hit) {
            const dmg = 45;
            room.boss.hp = Math.max(0, room.boss.hp - dmg);
            triggerVisualHitstop(p, 2);
            triggerVisualHitstop(room.boss, 2);
            this._broadcastEvent(room, 'boss:damaged', {
              byPlayerId: p.playerId,
              damage: dmg,
              hp: room.boss.hp,
              maxHp: room.boss.maxHp,
              visualHitstopFrames: 2,
              targetSocket: BODY_TARGET_SOCKETS.TORSO,
            });
            if (!room.boss.phase2 && room.boss.hp > 0 && room.boss.hp <= room.boss.maxHp * 0.5) {
              room.boss.phase2 = true;
              this._broadcastEvent(room, 'boss:phase', { phase: 2, bossId: room.boss.bossId });
            }
            if (room.boss.hp <= 0) {
              room.boss.defeated = true;
              room.boss.state = 'defeat';
              stepEntityAnimController(room.boss, UNIVERSAL_ANIM_STATES.DEFEAT, 18);
              room.waveCleared = true;
              room.projectiles.length = 0;
              const drop = this._spawnLootDrop(room, {
                isBoss: true,
                bossId: room.boss.bossId,
                x: room.boss.x,
                y: room.boss.y,
              });
              this._broadcastEvent(room, 'boss:defeated', {
                bossId: room.boss.bossId,
                wave: room.wave,
                killerPlayerId: p.playerId,
              });
              this._broadcastEvent(room, 'loot:dropped', drop);
              this._broadcastEvent(room, 'wave:cleared', { wave: room.wave, nextWave: Math.min(31, room.wave + 1) });
            }
          }
        }
      }

      // Authoritative Boss AI scheduler + windup -> canonical attack spec projectile volley
      stepVisualHitstop(room.boss);
      if (!room.boss.defeated && !room.waveCleared) {
        if (room.boss.windupFrames > 0) {
          room.boss.windupFrames--;
          stepEntityAnimController(room.boss, UNIVERSAL_ANIM_STATES.WINDUP, 14);
          if (room.boss.windupFrames === 0 && room.boss.pendingAttack) {
            this._fireBossProjectiles(room, room.boss.pendingAttack);
            room.boss.pendingAttack = null;
          }
        } else {
          stepEntityAnimController(room.boss, UNIVERSAL_ANIM_STATES.IDLE, 16);
          room.boss.aiCooldownFrames--;
          if (room.boss.aiCooldownFrames <= 0) {
            const hostP = room.players.get(room.hostPlayerId);
            if (hostP) {
              this._triggerBossAttack(room, hostP.token, false);
            }
            room.boss.aiCooldownFrames = room.boss.phase2 ? 75 : 105;
          }
        }
      }

      // Advance server-owned projectiles with finite-number boundary guard & simultaneous damage across all live players
      for (let pi = room.projectiles.length - 1; pi >= 0; pi--) {
        const pr = room.projectiles[pi];
        // Preserve synthetic static interest-culling fixtures (no owner field, no velocity) without corrupting coords
        if (!pr.owner && pr.vx === undefined && pr.vy === undefined) {
          if (!Number.isFinite(pr.x) || !Number.isFinite(pr.y)) {
            room.projectiles.splice(pi, 1);
            room.rejectedProjectiles = (room.rejectedProjectiles || 0) + 1;
          }
          continue;
        }
        if (!Number.isFinite(pr.x) || !Number.isFinite(pr.y) || !Number.isFinite(pr.vx) || !Number.isFinite(pr.vy)) {
          room.projectiles.splice(pi, 1);
          room.rejectedProjectiles = (room.rejectedProjectiles || 0) + 1;
          continue;
        }
        pr.lifeFrames = (pr.lifeFrames || 0) + 1;
        pr.prevX = pr.x;
        pr.prevY = pr.y;
        pr.x += pr.vx * dtSec;
        pr.y += pr.vy * dtSec;
        const stepDx = pr.x - pr.prevX;
        const stepDy = pr.y - pr.prevY;
        if (stepDx * stepDx + stepDy * stepDy > 1e-6) {
          pr.travelAngle = Math.atan2(stepDy, stepDx);
        }
        pushProjectileTrailSample(pr, pr.x, pr.y);
        if (pr.lifeFrames > (pr.maxLifeFrames || 240) || pr.x < 0 || pr.x > room.arenaW || pr.y < 0 || pr.y > room.arenaH) {
          room.projectiles.splice(pi, 1);
          continue;
        }
        let consumed = false;
        for (const p of room.players.values()) {
          if (!p.connected || p.downed || p.dashActiveFrames > 0 || p.invulnFrames > 0) continue;
          const sweptHitXY = sweptProjectileHitsCircle(pr, p.x, p.y, 15);
          const contact = evaluateUniversal25DContact({
            resolution: ATTACK_RESOLUTION.PROJECTILE,
            activePhase: true,
            shape: { kind: 'capsule', x: pr.prevX, y: pr.prevY, x2: pr.x, y2: pr.y, radius: pr.radius || 14 },
            target: { kind: p.heroBase || 'sev', x: p.x, y: p.y, baseZ: 0, hurtboxRadius: 15 },
            weaponElevationZ: pr.elevationZ ?? 42,
            weaponStrikeThicknessZ: pr.strikeThicknessZ ?? 34,
          });
          if (sweptHitXY && contact.hit) {
            const dmg = pr.damage || 28;
            p.hp = Math.max(0, p.hp - dmg);
            p.invulnFrames = 24;
            triggerVisualHitstop(p, 2);
            this._broadcastEvent(room, 'player:damaged', {
              playerId: p.playerId,
              damage: dmg,
              hp: p.hp,
              projId: pr.id,
              visualHitstopFrames: 2,
            });
            if (p.hp <= 0) {
              p.downed = true;
              p.pose = 'dead';
              stepEntityAnimController(p, UNIVERSAL_ANIM_STATES.DEFEAT, 12);
              this._broadcastEvent(room, 'player:downed', {
                playerId: p.playerId,
                name: p.name,
                x: Math.round(p.x),
                y: Math.round(p.y),
              });
            }
            if (!pr.pierce) consumed = true;
          }
        }
        if (consumed) room.projectiles.splice(pi, 1);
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

  _spawnLootDrop(room, { isBoss = false, bossId = null, x = 0, y = 0 } = {}) {
    const drop = {
      dropId: `drop_${room.seed}_${room.tick}_${room.lootLog.length + 1}`,
      source: isBoss ? 'boss_equipment' : 'mob_drop_skill_only',
      bossId: bossId || room.boss.bossId,
      x: Math.round(x),
      y: Math.round(y),
      seed: room.seed,
      tick: room.tick,
      claimedBy: null,
      claimedAtTick: null,
    };
    room.lootLog.push(drop);
    room.lootDrops.push(drop);
    return drop;
  }

  _triggerBossAttack(room, hostToken, fireImmediate = false) {
    let ev;
    try {
      ev = this.coop.selectAuthoritativeBossAttack(room.sessionId, hostToken, {
        tick: room.tick,
        phase2: room.boss.phase2,
      });
    } catch {
      ev = { seq: this._eventSeq++, bossId: room.boss.bossId, attackId: 'A01', attackName: 'Volley', ohk: false, activationTick: room.tick + 12 };
    }
    room.boss.state = ev.attackId;
    this._broadcastEvent(room, 'boss:attack', ev);
    if (fireImmediate) {
      this._fireBossProjectiles(room, ev);
    } else {
      room.boss.pendingAttack = ev;
      room.boss.windupFrames = 14;
    }
    return ev;
  }

  _fireBossProjectiles(room, ev) {
    const alive = [];
    for (const pl of room.players.values()) {
      if (pl.connected && !pl.downed) alive.push(pl);
    }
    if (alive.length === 0) return;
    const attackId = ev?.attackId || 'A01';
    const spec = getCanonicalBossAttackSpec(room.boss.bossId, attackId);
    const contract = resolveAttackContractDescriptor(room.boss.bossId, attackId, spec);
    const dmgBase = 16 + Math.round((room.wave || 1) * 1.1);
    const dmg = spec
      ? Math.max(8, Math.round(dmgBase * (spec.dmgMult || 1.0)))
      : (ev?.ohk ? 75 : 28);
    const baseSpeed = spec && Number.isFinite(spec.speed)
      ? Math.max(180, Math.min(540, spec.speed * 42))
      : (ev?.ohk ? 340 : 280);
    const projRadius = spec && Number.isFinite(spec.halfW)
      ? Math.max(10, Math.min(28, Math.round(spec.halfW * 0.55)))
      : (ev?.ohk ? 18 : 14);
    const elevZ = Number.isFinite(contract?.strikeElevationZ) ? contract.strikeElevationZ : 42;
    const thickZ = Number.isFinite(contract?.strikeThicknessZ) ? contract.strikeThicknessZ : 34;

    stepEntityAnimController(room.boss, UNIVERSAL_ANIM_STATES.CAST, 16);
    const spawned = [];
    for (const target of alive) {
      const ang = Math.atan2(target.y - room.boss.y, target.x - room.boss.x);
      room.boss.facingRad = ang;
      const pr = {
        id: room._nextProjId++,
        owner: 'boss',
        bossId: room.boss.bossId,
        attackId,
        x: room.boss.x + Math.cos(ang) * 24,
        y: room.boss.y + Math.sin(ang) * 24,
        vx: Math.cos(ang) * baseSpeed,
        vy: Math.sin(ang) * baseSpeed,
        radius: projRadius,
        damage: dmg,
        elevationZ: elevZ,
        strikeThicknessZ: thickZ,
        pierce: Boolean(spec?.ohk || ev?.ohk),
        lifeFrames: 0,
        maxLifeFrames: 210,
      };
      const vCheck = validateFiniteProjectile(pr, { requireVelocity: true });
      if (!vCheck.ok) {
        room.rejectedProjectiles = (room.rejectedProjectiles || 0) + 1;
        continue;
      }
      room.projectiles.push(pr);
      spawned.push({ id: pr.id, x: Math.round(pr.x), y: Math.round(pr.y), vx: Math.round(pr.vx), vy: Math.round(pr.vy), r: pr.radius });
    }
    this._broadcastEvent(room, 'boss:projectiles', {
      attackId,
      bossId: room.boss.bossId,
      canonicalSpecUsed: Boolean(spec),
      count: spawned.length,
      projectiles: spawned,
    });
  }

  _advanceRoomWave(room) {
    room.wave = Math.min(31, room.wave + 1);
    room.waveCleared = false;
    room.projectiles.length = 0;
    room.lootDrops.length = 0;
    const arena = getArenaDimensionsForWave(room.wave);
    room.arenaW = arena.width;
    room.arenaH = arena.height;
    const playerCount = Math.max(1, room.players.size);
    const scale = 1 + (playerCount - 1) * 0.65;
    room.boss.hp = Math.round((1000 + (room.wave - 1) * 180) * scale);
    room.boss.maxHp = room.boss.hp;
    room.boss.x = arena.width * 0.5;
    room.boss.y = 190;
    room.boss.phase2 = false;
    room.boss.defeated = false;
    room.boss.state = 'idle';
    room.boss.aiCooldownFrames = 55;
    room.boss.windupFrames = 0;
    room.boss.pendingAttack = null;
    for (const pl of room.players.values()) {
      pl.readyNextWave = false;
      if (pl.downed) {
        pl.downed = false;
        pl.hp = Math.round(pl.maxHp * 0.65);
      } else {
        pl.hp = Math.min(pl.maxHp, pl.hp + Math.round(pl.maxHp * 0.25));
      }
      pl.lastSnapSent = null;
    }
    this._broadcastEvent(room, 'wave:advance', {
      wave: room.wave,
      bossId: room.boss.bossId,
      bossMaxHp: room.boss.maxHp,
    });
  }
}
