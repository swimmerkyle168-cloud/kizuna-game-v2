import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';

import {
  BOSS_PROGRESSION_INVARIANTS,
  REGULAR_24_BOSS_IDS,
  SECRET_BOSS_IDS,
  createInitialAppearanceCounts,
  sanitizeAppearanceCounts,
  getEligibleRegularBosses,
  selectNextRegularBoss,
  commitRegularBossEncounter,
  createRunSchedule,
  createDirectorState,
  getAvailableBossAttacks,
  pickBossAttack,
  spawnMainLevelEncounter,
  spawnSecretPorkKingEncounter,
  spawnSecretGatekeeperEncounter,
  spawnSecretStormEncounter,
  recordLevelCompletion,
} from '../src/game/boss_director.mjs';
import { createCombatState } from '../src/game/combat_engine.mjs';
import { createSeededRng } from '../src/game/contracts.mjs';
import { KpackStreamer, encodePackedFrameToRle } from '../src/game/kpack_streamer.mjs';
import { loadSaveData, writeSaveData } from '../src/game/save_codex.mjs';
import { CoopPveSessionManager, CoopPveClientSync } from '../src/game/coop_session_manager.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

function countAttackRolls(bossId, mainLevel, ngPlusLevel, rolls = 120, extra = {}) {
  const rng = createSeededRng(987654321);
  const counts = { A01: 0, A02: 0, A03: 0, A04: 0, A05: 0, A06: 0, A07: 0 };
  const boss = { bossId, phase2: true, deckCooldowns: {} };
  const director = {
    mainLevelIndex: mainLevel,
    wave: mainLevel,
    ngPlusLevel,
    ngPlus: ngPlusLevel,
    globalOhkCooldownFrames: 0,
    isSecretEncounter: Boolean(extra.isSecretEncounter),
    activeSecretId: extra.activeSecretId || null,
  };
  for (let i = 0; i < rolls; i++) {
    const chosen = pickBossAttack({ rng }, boss, director, true);
    assert.ok(chosen && chosen.id, `pickBossAttack must return valid spec for ${bossId}`);
    counts[chosen.id] = (counts[chosen.id] || 0) + 1;
  }
  return counts;
}

test('1. Permanent Boss Progression Invariants match creator authority', () => {
  assert.deepEqual(BOSS_PROGRESSION_INVARIANTS, {
    regularBossPoolSize: 24,
    firstRotationEncounters: 15,
    secondRotationEncounters: 15,
    maxAppearancesPerBoss: 2,
    appearanceCountsPersistBetweenRotations: true,
    thirdAppearanceAllowed: false,
    PipAndPopFixedAtLevel31: true,
    secretBossesExcludedFromRegularPool: true,
    A06LockedBeforeLevel16: true,
    A07LockedBeforeNGPlus: true,
  });

  assert.equal(REGULAR_24_BOSS_IDS.length, 24);
  for (const excluded of [...SECRET_BOSS_IDS, 'pip', 'pop']) {
    assert.ok(!REGULAR_24_BOSS_IDS.includes(excluded), `Excluded boss "${excluded}" must not be in REGULAR_24_BOSS_IDS`);
  }
});

test('2. Attack escalation gates (Rot 1 A01-A05, Rot 2 A01-A06, NG+ A01-A07) hold across 120 live AI rolls', () => {
  // Levels 1..15 in NG: A01-A05 strictly, zero A06/A07 even if repeated or phase2
  for (const lvl of [1, 5, 15]) {
    const avail = getAvailableBossAttacks('frost', lvl, 0);
    assert.deepEqual(avail.unlockedIds, ['A01', 'A02', 'A03', 'A04', 'A05']);
    assert.ok(avail.lockedIds.includes('A06') && avail.lockedIds.includes('A07'));

    const counts = countAttackRolls('frost', lvl, 0, 120);
    assert.equal(counts.A06, 0, `A06 must not fire at Main Level ${lvl}`);
    assert.equal(counts.A07, 0, `A07 must not fire at Main Level ${lvl}`);
  }

  // Levels 16..30 in NG: A01-A06 (A06 unlocked at L16; A07 still strictly locked)
  for (const lvl of [16, 20, 30]) {
    const avail = getAvailableBossAttacks('frost', lvl, 0);
    assert.deepEqual(avail.unlockedIds, ['A01', 'A02', 'A03', 'A04', 'A05', 'A06']);
    assert.deepEqual(avail.lockedIds, ['A07']);

    const counts = countAttackRolls('frost', lvl, 0, 120);
    assert.ok(counts.A06 > 0, `A06 must be eligible and fire in 120 rolls at Level ${lvl}`);
    assert.equal(counts.A07, 0, `A07 must not fire in NG at Level ${lvl}`);
  }

  // Level 31 Pip & Pop in initial NG: A01-A06 (A07 locked until NG+)
  for (const twinId of ['pip', 'pop']) {
    const ngTwinAvail = getAvailableBossAttacks(twinId, 31, 0);
    assert.deepEqual(ngTwinAvail.unlockedIds, ['A01', 'A02', 'A03', 'A04', 'A05', 'A06']);
    const ngTwinCounts = countAttackRolls(twinId, 31, 0, 120);
    assert.equal(ngTwinCounts.A07, 0, `${twinId} A07 must remain locked on initial NG Level 31`);

    const ngPlusTwinAvail = getAvailableBossAttacks(twinId, 31, 1);
    assert.deepEqual(ngPlusTwinAvail.unlockedIds, ['A01', 'A02', 'A03', 'A04', 'A05', 'A06', 'A07']);
    const ngPlusTwinCounts = countAttackRolls(twinId, 31, 1, 120);
    assert.ok(ngPlusTwinCounts.A07 > 0, `${twinId} A07 must fire in NG+`);
  }

  // NG+1 Level 1 & NG+2 Level 10 unlock full A01-A07 including signature OHK A07
  for (const [lvl, ng] of [[1, 1], [10, 2]]) {
    const avail = getAvailableBossAttacks('ronin', lvl, ng);
    assert.deepEqual(avail.unlockedIds, ['A01', 'A02', 'A03', 'A04', 'A05', 'A06', 'A07']);
    const counts = countAttackRolls('ronin', lvl, ng, 120);
    assert.ok(counts.A06 > 0 && counts.A07 > 0, `Ronin must use A06 and A07 in NG+${ng} Level ${lvl}`);
  }
});

test('3. Secret levels follow current mainLevel threshold (never totalLevelsCompleted) and protect appearance cap', () => {
  const combat = createCombatState({ rng: createSeededRng(42) });
  const director = createDirectorState({ seed: 10101, ngPlusLevel: 0 });
  const beforeCounts = { ...director.bossAppearanceCount };

  // Pretend player did 15 main levels + 2 secrets and checks secret encounter while mainLevel = 15 (still < 16!)
  director.mainLevelIndex = 15;
  director.bossRotationIndex = 1;
  director.totalLevelsCompleted = 33; // intentionally > 31 to verify secret/total count does NOT unlock A07!

  spawnSecretGatekeeperEncounter(combat, director);
  assert.equal(director.isSecretEncounter, true);
  assert.deepEqual(director.bossAppearanceCount, beforeCounts, 'Secret spawn must never mutate regular appearance counts');

  const gkAvail = getAvailableBossAttacks('gatekeeper', director.mainLevelIndex, director.ngPlusLevel, {
    isSecretEncounter: true,
    activeSecretId: 'gatekeeper',
  });
  assert.ok(!gkAvail.unlockedIds.includes('A06'), 'Secret level at mainLevel 15 must keep A06 locked');
  assert.ok(!gkAvail.unlockedIds.includes('A07'), 'Secret level in initial NG must keep A07 locked even when totalLevelsCompleted=33');

  // Verify Pork King & Storm at mainLevel 18 (A06 allowed when non-TBD; A07 strictly locked in NG)
  director.mainLevelIndex = 18;
  spawnSecretPorkKingEncounter(combat, director);
  recordLevelCompletion(director);
  spawnSecretStormEncounter(combat, director);
  recordLevelCompletion(director);

  const pkAvailNg = getAvailableBossAttacks('porkking', 18, 0, { isSecretEncounter: true, activeSecretId: 'porkking' });
  assert.ok(!pkAvailNg.unlockedIds.includes('A07'), 'Pork King A07 stays locked in NG');

  const stormAvailNg = getAvailableBossAttacks('storm', 18, 0, { isSecretEncounter: true, activeSecretId: 'storm' });
  assert.ok(!stormAvailNg.unlockedIds.includes('A07'), 'Storm A07 stays locked in NG');
  assert.deepEqual(director.bossAppearanceCount, beforeCounts, 'Secret completion must not modify regular bossAppearanceCount');
});

test('4. Two-appearance cap persists across rotations, rejects 3rd appearance, and survives save/reload', () => {
  const sched = createRunSchedule(778899, 0);
  assert.equal(sched.levels.length, 31);
  assert.deepEqual(sched.levels[30].bosses, ['pip', 'pop']);

  let sumCounts = 0;
  for (const bossId of REGULAR_24_BOSS_IDS) {
    const c = sched.bossAppearanceCount[bossId];
    assert.ok(c >= 0 && c <= 2, `Boss ${bossId} count ${c} must stay in 0..2`);
    sumCounts += c;
  }
  assert.equal(sumCounts, 30, 'Total regular encounters across Rot 1 + Rot 2 must equal 30');

  // Intra-rotation repeat mode still obeys max 2 globally
  const schedIntra = createRunSchedule(445566, 0, { allowIntraRotationRepeat: true });
  for (const bossId of REGULAR_24_BOSS_IDS) {
    assert.ok(schedIntra.bossAppearanceCount[bossId] <= 2);
  }

  // Selector non-mutation & 3rd-appearance error + pool exhaustion error
  const counts = createInitialAppearanceCounts();
  const pick1 = selectNextRegularBoss(counts, 123);
  assert.equal(counts[pick1], 0, 'selectNextRegularBoss must never mutate count on candidate pick');
  assert.equal(commitRegularBossEncounter(counts, 'frost'), 1);
  assert.equal(commitRegularBossEncounter(counts, 'frost'), 2);
  assert.throws(() => commitRegularBossEncounter(counts, 'frost'), /BOSS_MAX_APPEARANCES_EXCEEDED/);
  assert.equal(counts.frost, 2);

  // Max out all 24 bosses to 2
  const fullCounts = createInitialAppearanceCounts();
  for (const id of REGULAR_24_BOSS_IDS) fullCounts[id] = 2;
  assert.equal(getEligibleRegularBosses(fullCounts).length, 0);
  assert.throws(() => selectNextRegularBoss(fullCounts, 123), /BOSS_SELECTION_POOL_EXHAUSTED/);

  // Save/reload persistence
  const memStore = {
    data: new Map(),
    getItem(k) { return this.data.has(k) ? this.data.get(k) : null; },
    setItem(k, v) { this.data.set(k, String(v)); },
    removeItem(k) { this.data.delete(k); },
  };
  const save = loadSaveData(memStore);
  save.activeRun = {
    wave: 16,
    mainLevelIndex: 16,
    ngPlus: 0,
    runSeed: sched.seed,
    heroBase: 'sev',
    gold: 250,
    equipped: {},
    backpack: [],
    schedule: sched,
    bossAppearanceCount: sched.bossAppearanceCount,
  };
  writeSaveData(save, memStore);
  const reloaded = loadSaveData(memStore);
  assert.equal(reloaded.activeRun.runSeed, sched.seed);
  assert.deepEqual(reloaded.activeRun.bossAppearanceCount, sanitizeAppearanceCounts(sched.bossAppearanceCount));

  // New NG+ cycle starts with fresh zeroed appearance counts before scheduling
  const ngPlusSched = createRunSchedule(990011, 1);
  assert.equal(Object.values(ngPlusSched.bossAppearanceCount).reduce((a, b) => a + b, 0), 30);
});

test('5. Deck-aware LRU prewarming skips locked A06/A07 sprites in Rotation 1 and unlocks them cleanly in Rot 2 / NG+', async () => {
  const prevDoc = globalThis.document;
  globalThis.document = {
    createElement() {
      return {
        width: 0,
        height: 0,
        getContext() {
          return {
            save() {}, restore() {}, scale() {}, drawImage() {}, fillRect() {}, beginPath() {}, arc() {}, fill() {}, fillText() {},
            getImageData(_x, _y, w, h) { return { width: w, height: h, data: new Uint8ClampedArray(Math.max(4, w * h * 4)) }; },
            putImageData() {},
          };
        },
      };
    },
  };

  try {
    const palette = [];
    const lookup = new Map();
    const rle = encodePackedFrameToRle({ cols: 6, rows: 6, g: '  ##  '.repeat(6), p: ['#38bdf8'], ci: new Array(12).fill(0) }, lookup, palette);
    const makeBossPackData = () => ({
      bossId: 'frost',
      palette,
      neutral: { S: rle },
      attacks: {
        S: {
          A01: [rle],
          A02: [rle],
          A06: [rle],
          A07: [rle],
        },
      },
      projectiles: {
        A01_bolt: rle,
        A06_spire: rle,
        A07_shatter: rle,
      },
    });

    // Rotation 1: only A01..A05 allowed
    const s1 = new KpackStreamer('/models/pack', 128, 3);
    s1.prewarmBossPack('boss_frost', makeBossPackData(), { allowedAttackIds: ['A01', 'A02', 'A03', 'A04', 'A05'] });
    const q1 = Array.from(s1.rasterQueue.keys());
    assert.ok(q1.some((k) => k.includes(':A01:')), 'A01 should prewarm in Rot 1');
    assert.ok(!q1.some((k) => k.includes('A06')), 'A06 must NOT prewarm in Rot 1');
    assert.ok(!q1.some((k) => k.includes('A07')), 'A07 must NOT prewarm in Rot 1');

    // Rotation 2: A01..A06 allowed
    const s2 = new KpackStreamer('/models/pack', 128, 3);
    s2.prewarmBossPack('boss_frost', makeBossPackData(), { allowedAttackIds: ['A01', 'A02', 'A03', 'A04', 'A05', 'A06'] });
    const q2 = Array.from(s2.rasterQueue.keys());
    assert.ok(q2.some((k) => k.includes(':A06:')), 'A06 must prewarm in Rot 2');
    assert.ok(!q2.some((k) => k.includes('A07')), 'A07 must NOT prewarm in Rot 2');

    // NG+: full A01..A07 allowed, 128-bitmap cap & 48 MB budget preserved
    const s3 = new KpackStreamer('/models/pack', 128, 3);
    s3.prewarmBossPack('boss_frost', makeBossPackData(), { allowedAttackIds: ['A01', 'A02', 'A03', 'A04', 'A05', 'A06', 'A07'] });
    const q3 = Array.from(s3.rasterQueue.keys());
    assert.ok(q3.some((k) => k.includes(':A06:')) && q3.some((k) => k.includes(':A07:')), 'Both A06 & A07 prewarm in NG+');
    assert.equal(s3.maxBitmaps, 128);
    assert.equal(s3.maxBitmapBytes, 48 * 1024 * 1024);
  } finally {
    globalThis.document = prevDoc;
  }
});

test('6. Authoritative Co-op PvE server API & client sync enforce server-owned escalation and parity', async () => {
  const manager = new CoopPveSessionManager();
  const app = express();
  app.use(express.json());

  const sendErr = (res, err) => res.status(err?.statusCode || 400).json({ error: err?.message || 'Error', code: err?.code || 'ERROR' });
  const bearer = (req) => {
    const raw = req.headers.authorization || '';
    return raw.startsWith('Bearer ') ? raw.slice(7).trim() : '';
  };

  app.post('/api/coop/sessions', (req, res) => {
    try { res.status(201).json(manager.createSession(req.body || {})); } catch (err) { sendErr(res, err); }
  });
  app.post('/api/coop/sessions/:id/join', (req, res) => {
    try { res.json(manager.joinSession(req.params.id, req.body || {})); } catch (err) { sendErr(res, err); }
  });
  app.get('/api/coop/sessions/:id', (req, res) => {
    try { res.json(manager.getSessionState(req.params.id, bearer(req))); } catch (err) { sendErr(res, err); }
  });
  app.post('/api/coop/sessions/:id/encounter', (req, res) => {
    try { res.json(manager.commitNextEncounter(req.params.id, bearer(req), req.body || {})); } catch (err) { sendErr(res, err); }
  });
  app.post('/api/coop/sessions/:id/attack', (req, res) => {
    try { res.json(manager.selectAuthoritativeBossAttack(req.params.id, bearer(req), req.body || {})); } catch (err) { sendErr(res, err); }
  });
  app.post('/api/coop/sessions/:id/ngplus', (req, res) => {
    try { res.json(manager.startNewNgPlusCycle(req.params.id, bearer(req), req.body || {})); } catch (err) { sendErr(res, err); }
  });

  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    const hostClient = new CoopPveClientSync(baseUrl);
    const peerClient = new CoopPveClientSync(baseUrl);

    const hostSnap = await hostClient.createSession({ hostName: 'Sev', seed: 20260401, ngPlusLevel: 0 });
    assert.equal(hostSnap.mode, 'coop_pve');
    assert.equal(hostSnap.pvpEnabled, false);
    assert.equal(hostSnap.mainLevel, 1);

    const peerSnap = await peerClient.joinSession(hostClient.sessionId, { playerName: 'SevF' });
    assert.deepEqual(peerSnap.scheduleSummary, hostSnap.scheduleSummary, 'Connected allies share identical 31-level schedule');
    assert.deepEqual(peerSnap.currentEncounter.availableAttacks, ['A01', 'A02', 'A03', 'A04', 'A05']);

    // Client tampering attempt to unlock A07 in NG must fail 403
    await assert.rejects(
      () => peerClient.requestBossAttack({ unlockA07: true }),
      /CLIENT_PROGRESSION_TAMPER_REJECTED/,
    );
    await assert.rejects(
      () => peerClient.requestBossAttack({ requestedAttackId: 'A07' }),
      /ATTACK_LOCKED_BY_PROGRESSION/,
    );

    // Server authoritative attack selection & sync to peer
    const ev1 = await hostClient.requestBossAttack({ tick: 120 });
    const syncedPeer = await peerClient.syncState();
    assert.equal(syncedPeer.activeAttackEvent.seq, ev1.seq);
    assert.equal(syncedPeer.activeAttackEvent.attackId, ev1.attackId);
    assert.equal(syncedPeer.activeAttackEvent.activationTick, ev1.activationTick);

    // Advance to NG+ via host endpoint and confirm A07 unlock + 3rd appearance cap enforcement
    const ngRes = await fetch(`${baseUrl}/api/coop/sessions/${hostClient.sessionId}/ngplus`, {
      method: 'POST',
      headers: hostClient._authHeaders(),
      body: JSON.stringify({ seed: 556677 }),
    });
    assert.equal(ngRes.status, 200);
    const ngSnap = await ngRes.json();
    assert.equal(ngSnap.ngPlusLevel, 1);
    assert.ok(ngSnap.currentEncounter.availableAttacks.includes('A07'), 'NG+ unlocks A07 authoritatively');

    // Dynamic 3rd appearance guard on manager
    assert.throws(
      () => manager.commitDynamicRegularEncounter(hostClient.sessionId, hostClient._playerToken, ngSnap.scheduleSummary[0].bosses[0]),
      /BOSS_MAX_APPEARANCES_EXCEEDED/,
    );
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('7. Playable Review Drawer and Sandbox 3-Tier Comparator UI controls exist cleanly', () => {
  const kizunaHtml = fs.readFileSync(path.join(ROOT, 'KIZUNA.html'), 'utf8');
  const sandboxHtml = fs.readFileSync(path.join(ROOT, 'KIZUNA_CREATOR_SANDBOX.html'), 'utf8');

  assert.ok(kizunaHtml.includes('id="tab-pause-review"'));
  assert.ok(kizunaHtml.includes('id="btn-review-roll-100"'));
  assert.ok(kizunaHtml.includes('bossAppearanceCount'));

  assert.ok(sandboxHtml.includes('id="escalationTierBar"'));
  assert.ok(sandboxHtml.includes('id="btnVerify100AiRolls"'));
  assert.ok(sandboxHtml.includes('setEscalationReviewTier'));
});
