/**
 * KIZUNA Authoritative Cooperative PvE Session Manager & Deterministic Client Sync
 *
 * Design Authority:
 *  - Strictly cooperative PvE (no PvP state or damage paths).
 *  - Server owns seed, ngPlusLevel, mainLevel, bossAppearanceCount, eligible attack
 *    decks, selected boss attack, and deterministic activation tick.
 *  - Clients cannot unlock A07 or alter progression thresholds.
 */

import crypto from 'node:crypto';
import { createSeededRng } from './contracts.mjs';
import {
  BOSS_CATALOG_28,
  SECRET_BOSS_CATALOG,
  REGULAR_24_BOSS_IDS,
  createInitialAppearanceCounts,
  createRunSchedule,
  getAvailableBossAttacks,
  pickBossAttack,
  commitRegularBossEncounter,
  BOSS_PROGRESSION_INVARIANTS,
} from './boss_director.mjs';

export const COOP_MAX_SESSIONS = 64;
export const COOP_MAX_PLAYERS_PER_SESSION = 4;
export const COOP_SESSION_IDLE_TTL_MS = 30 * 60 * 1000;
export const COOP_EVENT_RING_CAPACITY = 64;
const VALID_SESSION_ID_RE = /^[a-f0-9]{12,32}$/;
const VALID_ATTACK_ID_RE = /^A0[1-7]$/;

function timingSafeSecretEquals(supplied, expected) {
  if (typeof supplied !== 'string' || typeof expected !== 'string') return false;
  if (!supplied || !expected) return false;
  const a = Buffer.from(supplied, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function sanitizePlayerName(raw, fallback = 'Hunter') {
  if (typeof raw !== 'string') return fallback;
  const clean = raw.replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, 32);
  return clean || fallback;
}

function makeError(code, message, statusCode = 400) {
  const err = new Error(`${code}: ${message}`);
  err.code = code;
  err.statusCode = statusCode;
  return err;
}

function rejectTamperFlags(payload) {
  if (!payload || typeof payload !== 'object') return;
  const forbidden = ['unlockA07', 'forceA07', 'bypassProgression', 'overrideNgPlus', 'pvpMode', 'isAdmin', 'role'];
  for (const key of forbidden) {
    if (key in payload && payload[key]) {
      throw makeError('CLIENT_PROGRESSION_TAMPER_REJECTED', `Clients cannot set authoritative progression flag "${key}".`, 403);
    }
  }
}

export class CoopPveSessionManager {
  constructor(options = {}) {
    this.maxSessions = Math.max(4, Math.min(256, Number(options.maxSessions) || COOP_MAX_SESSIONS));
    this.idleTtlMs = Math.max(10_000, Number(options.idleTtlMs) || COOP_SESSION_IDLE_TTL_MS);
    this.sessions = new Map();
    this.subscribers = new Map();
    const reapIntervalMs = Math.max(15_000, Number(options.reapIntervalMs) || 60_000);
    this._reaperTimer = options.enableReaper === false
      ? null
      : setInterval(() => this.reapExpiredSessions(Date.now()), reapIntervalMs);
    this._reaperTimer?.unref?.();
  }

  stopReaper() {
    if (this._reaperTimer) {
      clearInterval(this._reaperTimer);
      this._reaperTimer = null;
    }
  }

  reapExpiredSessions(nowMs = Date.now()) {
    let reaped = 0;
    for (const [sid, session] of this.sessions.entries()) {
      if (nowMs - session.updatedAtMs > this.idleTtlMs) {
        this.sessions.delete(sid);
        this.subscribers.delete(sid);
        reaped++;
      }
    }
    return reaped;
  }

  _pruneExpiredSessions(nowMs = Date.now()) {
    this.reapExpiredSessions(nowMs);
    while (this.sessions.size >= this.maxSessions) {
      const oldestId = this.sessions.keys().next().value;
      if (!oldestId) break;
      this.sessions.delete(oldestId);
      this.subscribers.delete(oldestId);
    }
  }

  _requireSession(sessionId) {
    if (typeof sessionId !== 'string' || !VALID_SESSION_ID_RE.test(sessionId)) {
      throw makeError('INVALID_SESSION_ID', 'Malformed co-op session ID.', 400);
    }
    const session = this.sessions.get(sessionId);
    if (!session) {
      throw makeError('SESSION_NOT_FOUND', 'Co-op PvE session not found or expired.', 404);
    }
    return session;
  }

  _requirePlayer(session, playerToken) {
    if (typeof playerToken !== 'string' || playerToken.length < 16) {
      throw makeError('UNAUTHORIZED', 'Missing or malformed session Bearer token.', 401);
    }
    const player = session.players.find((p) => timingSafeSecretEquals(playerToken, p.token));
    if (!player) {
      throw makeError('UNAUTHORIZED', 'Invalid session player token.', 401);
    }
    return player;
  }

  _requireHost(session, hostCredential, opts = null) {
    const cred = typeof hostCredential === 'string' ? hostCredential.trim() : '';
    const requireExplicit = Boolean(opts?.requireExplicitHostSecret);
    if (!cred || cred.length < 16) {
      throw makeError('HOST_SECRET_REQUIRED', 'Host secret is required for this session mutation.', 403);
    }
    if (timingSafeSecretEquals(cred, session.hostSecret)) {
      return session.players.find((p) => p.isHost) || { isHost: true };
    }
    if (requireExplicit) {
      throw makeError('HOST_SECRET_REQUIRED', 'Valid host secret is required for this session mutation.', 403);
    }
    const player = session.players.find((p) => timingSafeSecretEquals(cred, p.token));
    if (player && player.isHost) return player;
    throw makeError('HOST_ONLY', 'Only the session host can perform this mutation.', 403);
  }

  _buildCurrentEncounter(session, mainLevel, secretId = null) {
    const entry = session.schedule.levels[Math.max(0, Math.min(30, mainLevel - 1))];
    const isSecret = Boolean(secretId && SECRET_BOSS_CATALOG[secretId] || secretId === 'porkking');
    const bossIds = isSecret ? [secretId] : (entry?.bosses || [entry?.bossId || 'frost']);
    const primaryBoss = bossIds[0];
    const deckInfo = getAvailableBossAttacks(primaryBoss, mainLevel, session.ngPlusLevel, {
      isSecretEncounter: isSecret,
      activeSecretId: isSecret ? secretId : null,
    });
    return {
      mainLevel,
      ngPlusLevel: session.ngPlusLevel,
      rotationTier: mainLevel <= 15 ? 1 : 2,
      isSecretEncounter: isSecret,
      activeSecretId: isSecret ? secretId : null,
      bossIds,
      primaryBoss,
      availableAttacks: deckInfo.unlockedIds.slice(),
      lockedAttacks: deckInfo.lockedIds.slice(),
      escalationTier: deckInfo.escalationTier,
      encounterInstanceId: isSecret ? `coop_secret_${secretId}` : entry.encounterInstanceId,
    };
  }

  _serializePublicState(session) {
    return {
      sessionId: session.sessionId,
      mode: session.mode,
      pvpEnabled: false,
      seed: session.seed,
      ngPlusLevel: session.ngPlusLevel,
      mainLevel: session.mainLevel,
      rotationTier: session.rotationTier,
      mainLevelsCompleted: session.mainLevelsCompleted,
      secretLevelsCompleted: session.secretLevelsCompleted,
      totalLevelsCompleted: session.totalLevelsCompleted,
      finaleCleared: session.finaleCleared,
      bossAppearanceCount: { ...session.bossAppearanceCount },
      scheduleSummary: session.schedule.levels.map((l) => ({
        mainLevelIndex: l.mainLevelIndex,
        kind: l.kind,
        bosses: l.bosses.slice(),
        rotationTier: l.rotationTier,
      })),
      currentEncounter: session.currentEncounter,
      activeAttackEvent: session.activeAttackEvent,
      attackSeq: session.attackSeq,
      players: session.players.map((p) => ({
        playerId: p.playerId,
        name: p.name,
        isHost: p.isHost,
        joinedAtMs: p.joinedAtMs,
      })),
      updatedAtMs: session.updatedAtMs,
    };
  }

  _broadcast(sessionId, eventType, payload) {
    const session = this.sessions.get(sessionId);
    if (session) {
      if (!Array.isArray(session.eventRing)) session.eventRing = [];
      session.eventSeq = (session.eventSeq || 0) + 1;
      session.eventRing.push({
        seq: session.eventSeq,
        type: eventType,
        payload,
        tsMs: Date.now(),
      });
      if (session.eventRing.length > COOP_EVENT_RING_CAPACITY) {
        session.eventRing.splice(0, session.eventRing.length - COOP_EVENT_RING_CAPACITY);
      }
    }
    const subs = this.subscribers.get(sessionId);
    if (!subs || subs.size === 0) return;
    for (const cb of subs) {
      try {
        cb({ type: eventType, payload, seq: session?.eventSeq || 0 });
      } catch {
        // Ignore broken listener
      }
    }
  }

  getRecentEvents(sessionId, playerToken, sinceSeq = 0) {
    const session = this._requireSession(sessionId);
    this._requirePlayer(session, playerToken);
    const minSeq = Math.max(0, Math.floor(Number(sinceSeq) || 0));
    const ring = Array.isArray(session.eventRing) ? session.eventRing : [];
    const events = ring.filter((ev) => ev.seq > minSeq);
    return {
      events,
      lastSeq: session.eventSeq || 0,
      capacity: COOP_EVENT_RING_CAPACITY,
    };
  }

  subscribe(sessionId, playerToken, listener) {
    const session = this._requireSession(sessionId);
    this._requirePlayer(session, playerToken);
    if (!this.subscribers.has(sessionId)) this.subscribers.set(sessionId, new Set());
    const set = this.subscribers.get(sessionId);
    set.add(listener);
    return () => {
      set.delete(listener);
    };
  }

  createSession(rawParams = {}) {
    rejectTamperFlags(rawParams);
    this._pruneExpiredSessions();

    const ngPlusLevel = Math.max(0, Math.min(99, Math.floor(Number(rawParams.ngPlusLevel) || 0)));
    const seed = (Number(rawParams.seed) >>> 0) || ((Date.now() ^ 0x5f3759df) >>> 0) || 20260401;
    const schedule = createRunSchedule(seed, ngPlusLevel);
    const bossAppearanceCount = { ...schedule.bossAppearanceCount };

    const sessionId = crypto.randomBytes(10).toString('hex');
    const playerId = `p_${crypto.randomBytes(6).toString('hex')}`;
    const playerToken = crypto.randomBytes(24).toString('hex');
    const hostSecret = crypto.randomBytes(24).toString('hex');
    const nowMs = Date.now();

    const session = {
      sessionId,
      mode: 'coop_pve',
      hostSecret,
      seed,
      ngPlusLevel,
      mainLevel: 1,
      rotationTier: 1,
      mainLevelsCompleted: 0,
      secretLevelsCompleted: 0,
      totalLevelsCompleted: 0,
      finaleCleared: false,
      schedule,
      bossAppearanceCount,
      globalOhkCooldownFrames: 0,
      attackSeq: 0,
      eventSeq: 0,
      eventRing: [],
      activeAttackEvent: null,
      rngStateSeed: (seed ^ 0xa5a55a5a) >>> 0,
      players: [{
        playerId,
        token: playerToken,
        name: sanitizePlayerName(rawParams.hostName, 'Host Vanguard'),
        isHost: true,
        joinedAtMs: nowMs,
      }],
      updatedAtMs: nowMs,
    };
    session.currentEncounter = this._buildCurrentEncounter(session, 1, null);
    this.sessions.set(sessionId, session);

    return {
      sessionId,
      playerId,
      playerToken,
      hostSecret,
      session: this._serializePublicState(session),
    };
  }

  joinSession(sessionId, rawParams = {}) {
    rejectTamperFlags(rawParams);
    const session = this._requireSession(sessionId);
    if (session.players.length >= COOP_MAX_PLAYERS_PER_SESSION) {
      throw makeError('SESSION_FULL', `Maximum ${COOP_MAX_PLAYERS_PER_SESSION} players per PvE co-op session.`, 409);
    }

    const playerId = `p_${crypto.randomBytes(6).toString('hex')}`;
    const playerToken = crypto.randomBytes(24).toString('hex');
    const nowMs = Date.now();
    const player = {
      playerId,
      token: playerToken,
      name: sanitizePlayerName(rawParams.playerName, `Ally ${session.players.length + 1}`),
      isHost: false,
      joinedAtMs: nowMs,
    };
    session.players.push(player);
    session.updatedAtMs = nowMs;

    const snapshot = this._serializePublicState(session);
    this._broadcast(sessionId, 'player_joined', {
      playerId,
      name: player.name,
      session: snapshot,
    });

    return {
      sessionId,
      playerId,
      playerToken,
      session: snapshot,
    };
  }

  getSessionState(sessionId, playerToken) {
    const session = this._requireSession(sessionId);
    this._requirePlayer(session, playerToken);
    return this._serializePublicState(session);
  }

  /**
   * Authoritatively commit the next encounter (main level 1..31 or optional secret).
   * Secret encounters never consume bossAppearanceCount or raise NG+ unlock thresholds.
   */
  commitNextEncounter(sessionId, hostCredential, rawParams = {}, opts = null) {
    rejectTamperFlags(rawParams);
    const session = this._requireSession(sessionId);
    this._requireHost(session, hostCredential, opts);

    const secretId = typeof rawParams.secretId === 'string' ? rawParams.secretId.trim().toLowerCase() : null;
    if (secretId) {
      if (secretId !== 'porkking' && secretId !== 'gatekeeper' && secretId !== 'storm') {
        throw makeError('INVALID_SECRET_ID', `Unknown secret encounter "${secretId}".`, 400);
      }
      session.totalLevelsCompleted += 1;
      session.secretLevelsCompleted = Math.min(3, session.secretLevelsCompleted + 1);
      session.currentEncounter = this._buildCurrentEncounter(session, session.mainLevel, secretId);
      session.updatedAtMs = Date.now();
      const snapshot = this._serializePublicState(session);
      this._broadcast(sessionId, 'encounter_changed', { encounter: session.currentEncounter, session: snapshot });
      return snapshot;
    }

    if (session.mainLevel >= 31) {
      session.finaleCleared = true;
      session.mainLevelsCompleted = 31;
      session.totalLevelsCompleted = Math.max(session.totalLevelsCompleted, 31 + session.secretLevelsCompleted);
      session.updatedAtMs = Date.now();
      const snapshot = this._serializePublicState(session);
      this._broadcast(sessionId, 'run_finale_cleared', { session: snapshot });
      return snapshot;
    }

    const nextLevel = session.mainLevel + 1;
    session.mainLevel = nextLevel;
    session.rotationTier = nextLevel <= 15 ? 1 : 2;
    session.mainLevelsCompleted = Math.max(session.mainLevelsCompleted, nextLevel - 1);
    session.totalLevelsCompleted = session.mainLevelsCompleted + session.secretLevelsCompleted;
    session.currentEncounter = this._buildCurrentEncounter(session, nextLevel, null);
    session.updatedAtMs = Date.now();

    const snapshot = this._serializePublicState(session);
    this._broadcast(sessionId, 'encounter_changed', { encounter: session.currentEncounter, session: snapshot });
    return snapshot;
  }

  /**
   * Start a new 31-main-level NG+ cycle (requires host token and resets bossAppearanceCount).
   */
  startNewNgPlusCycle(sessionId, hostCredential, rawParams = {}, opts = null) {
    rejectTamperFlags(rawParams);
    const session = this._requireSession(sessionId);
    this._requireHost(session, hostCredential, opts);

    const nextNg = Math.min(99, session.ngPlusLevel + 1);
    const nextSeed = (Number(rawParams.seed) >>> 0) || ((session.seed ^ (nextNg * 0x9e3779b1)) >>> 0) || 20260401;
    const nextSchedule = createRunSchedule(nextSeed, nextNg);

    session.ngPlusLevel = nextNg;
    session.seed = nextSeed;
    session.mainLevel = 1;
    session.rotationTier = 1;
    session.mainLevelsCompleted = 0;
    session.secretLevelsCompleted = 0;
    session.totalLevelsCompleted = 0;
    session.finaleCleared = false;
    session.schedule = nextSchedule;
    session.bossAppearanceCount = { ...nextSchedule.bossAppearanceCount };
    session.activeAttackEvent = null;
    session.currentEncounter = this._buildCurrentEncounter(session, 1, null);
    session.updatedAtMs = Date.now();

    const snapshot = this._serializePublicState(session);
    this._broadcast(sessionId, 'ngplus_started', { session: snapshot });
    return snapshot;
  }

  /**
   * Explicitly validates & commits an ad-hoc regular boss encounter within an active session
   * using the permanent max-2-appearances rule (throws on attempted 3rd appearance).
   */
  commitDynamicRegularEncounter(sessionId, playerToken, bossId) {
    const session = this._requireSession(sessionId);
    this._requirePlayer(session, playerToken);
    if (!REGULAR_24_BOSS_IDS.includes(bossId)) {
      throw makeError('INVALID_REGULAR_BOSS_ID', `Boss "${bossId}" is not in the 24-boss regular pool.`, 400);
    }
    const nextCount = commitRegularBossEncounter(session.bossAppearanceCount, bossId);
    if (nextCount > BOSS_PROGRESSION_INVARIANTS.maxAppearancesPerBoss) {
      throw makeError('BOSS_MAX_APPEARANCES_EXCEEDED', `Boss "${bossId}" exceeded max 2 appearances.`, 409);
    }
    session.updatedAtMs = Date.now();
    return {
      bossId,
      appearanceCount: nextCount,
      bossAppearanceCount: { ...session.bossAppearanceCount },
    };
  }

  /**
   * Authoritatively compute boss attack availability & pick the next attack and activation tick.
   * All connected co-op clients receive the exact same event. Locked attacks (such as A07
   * during NG) cannot be requested or unlocked by any client.
   */
  selectAuthoritativeBossAttack(sessionId, playerToken, rawParams = {}) {
    rejectTamperFlags(rawParams);
    const session = this._requireSession(sessionId);
    this._requirePlayer(session, playerToken);

    const encBosses = session.currentEncounter?.bossIds || ['frost'];
    const requestedBoss = typeof rawParams.bossId === 'string' && (BOSS_CATALOG_28[rawParams.bossId] || SECRET_BOSS_CATALOG[rawParams.bossId])
      ? rawParams.bossId
      : encBosses[0];

    const availability = getAvailableBossAttacks(
      requestedBoss,
      session.mainLevel,
      session.ngPlusLevel,
      {
        isSecretEncounter: Boolean(session.currentEncounter?.isSecretEncounter),
        activeSecretId: session.currentEncounter?.activeSecretId || null,
        phase2: Boolean(rawParams.phase2),
      }
    );

    if (typeof rawParams.requestedAttackId === 'string' && rawParams.requestedAttackId.length > 0) {
      const reqAtk = rawParams.requestedAttackId.trim().toUpperCase();
      if (!VALID_ATTACK_ID_RE.test(reqAtk)) {
        throw makeError('INVALID_ATTACK_ID', `Malformed attack ID "${reqAtk}".`, 400);
      }
      if (!availability.unlockedIds.includes(reqAtk)) {
        throw makeError(
          'ATTACK_LOCKED_BY_PROGRESSION',
          `Attack ${reqAtk} is locked at Main Level ${session.mainLevel} / NG+${session.ngPlusLevel} (${availability.reasons[reqAtk] || 'LOCKED'}).`,
          403
        );
      }
    }

    const clientTick = Math.max(0, Math.min(10_000_000, Math.floor(Number(rawParams.tick) || 0)));
    const deckCooldowns = {};
    if (rawParams.deckCooldowns && typeof rawParams.deckCooldowns === 'object') {
      for (const slot of ['A01', 'A02', 'A03', 'A04', 'A05', 'A06', 'A07']) {
        deckCooldowns[slot] = Math.max(0, Math.min(10_000, Math.floor(Number(rawParams.deckCooldowns[slot]) || 0)));
      }
    }

    session.attackSeq += 1;
    const rng = createSeededRng((session.rngStateSeed ^ (session.attackSeq * 2654435761)) >>> 0);
    const simState = { rng };
    const simBoss = { bossId: requestedBoss, phase2: Boolean(rawParams.phase2), deckCooldowns };
    const simDirector = {
      mainLevelIndex: session.mainLevel,
      wave: session.mainLevel,
      ngPlusLevel: session.ngPlusLevel,
      ngPlus: session.ngPlusLevel,
      isSecretEncounter: Boolean(session.currentEncounter?.isSecretEncounter),
      activeSecretId: session.currentEncounter?.activeSecretId || null,
      globalOhkCooldownFrames: Math.max(0, Math.floor(Number(rawParams.globalOhkCooldownFrames) || session.globalOhkCooldownFrames || 0)),
    };

    const chosen = pickBossAttack(simState, simBoss, simDirector, rawParams.allowOhk !== false);
    const event = {
      seq: session.attackSeq,
      bossId: requestedBoss,
      attackId: chosen.id,
      attackName: chosen.name || chosen.id,
      ohk: Boolean(chosen.ohk),
      activationTick: clientTick + 6,
      mainLevel: session.mainLevel,
      ngPlusLevel: session.ngPlusLevel,
      rotationTier: session.rotationTier,
      availableAttacks: availability.unlockedIds.slice(),
      lockedAttacks: availability.lockedIds.slice(),
    };
    session.activeAttackEvent = event;
    session.updatedAtMs = Date.now();

    this._broadcast(sessionId, 'boss_attack_selected', { event });
    return event;
  }
}

/**
 * Browser / Client Sync Adapter for Cooperative PvE Sessions.
 * Stores session credentials strictly in memory (never browser storage) and
 * sends Bearer tokens in Authorization headers only.
 */
export class CoopPveClientSync {
  constructor(baseUrl = '', fetchImpl = typeof fetch === 'function' ? fetch.bind(globalThis) : null) {
    this.baseUrl = String(baseUrl || '').replace(/\/$/, '');
    this.fetchImpl = fetchImpl;
    this.sessionId = null;
    this.playerId = null;
    this._playerToken = null;
    this.lastSnapshot = null;
    this.attackEvents = [];
  }

  _authHeaders() {
    if (!this._playerToken) throw makeError('NOT_AUTHENTICATED', 'Not joined to a co-op PvE session.', 401);
    return {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${this._playerToken}`,
    };
  }

  async createSession({ hostName, seed, ngPlusLevel = 0 } = {}) {
    const res = await this.fetchImpl(`${this.baseUrl}/api/coop/sessions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ hostName, seed, ngPlusLevel }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || `Failed to create co-op session (${res.status})`);
    this.sessionId = data.sessionId;
    this.playerId = data.playerId;
    this._playerToken = data.playerToken;
    this.lastSnapshot = data.session;
    return data.session;
  }

  async joinSession(sessionId, { playerName } = {}) {
    const res = await this.fetchImpl(`${this.baseUrl}/api/coop/sessions/${encodeURIComponent(sessionId)}/join`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ playerName }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || `Failed to join co-op session (${res.status})`);
    this.sessionId = data.sessionId;
    this.playerId = data.playerId;
    this._playerToken = data.playerToken;
    this.lastSnapshot = data.session;
    return data.session;
  }

  async syncState() {
    const res = await this.fetchImpl(`${this.baseUrl}/api/coop/sessions/${encodeURIComponent(this.sessionId)}`, {
      headers: this._authHeaders(),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || `Co-op sync failed (${res.status})`);
    this.lastSnapshot = data;
    if (data.activeAttackEvent) {
      this.reconcileAttackEvent(data.activeAttackEvent);
    }
    return data;
  }

  async commitNextEncounter(opts = {}) {
    const res = await this.fetchImpl(`${this.baseUrl}/api/coop/sessions/${encodeURIComponent(this.sessionId)}/encounter`, {
      method: 'POST',
      headers: this._authHeaders(),
      body: JSON.stringify(opts),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || `Encounter advance failed (${res.status})`);
    this.lastSnapshot = data;
    return data;
  }

  async requestBossAttack(params = {}) {
    const res = await this.fetchImpl(`${this.baseUrl}/api/coop/sessions/${encodeURIComponent(this.sessionId)}/attack`, {
      method: 'POST',
      headers: this._authHeaders(),
      body: JSON.stringify(params),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || `Attack selection failed (${res.status})`);
    this.reconcileAttackEvent(data);
    return data;
  }

  reconcileAttackEvent(event) {
    if (!event || typeof event.seq !== 'number') return false;
    if (this.attackEvents.some((ev) => ev.seq === event.seq)) return false;
    this.attackEvents.push(event);
    if (this.attackEvents.length > 64) this.attackEvents.shift();
    return true;
  }
}
