import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import {
  KizunaAudioEngine,
  BANANA_MOTIF_ID,
  BOSS_MOTIFS_21,
  BOSS_MOTIFS_30,
  TERRAIN_MOTIFS_7,
  FOLEY_EVENT_CATALOG,
  AUDIO_EVENT_THROTTLES_MS,
  AUDIO_PRIORITY_EVENTS,
  AUDIO_EVENT_CAPTIONS,
  SECRET_PACK_AUDIO_FALLBACK_NOTE,
} from '../src/game/audio_engine.mjs';
import { CANONICAL_BOSS_PROJECTILE_KEYS } from '../src/game/boss_attack_catalog.mjs';

function makeMockAudioContext({ withReverb = true, withCompressor = true, throwStartOnCall = -1 } = {}) {
  const createdOscillators = [];
  let startCallCount = 0;
  const ctx = {
    state: 'running',
    currentTime: 10.0,
    sampleRate: 44100,
    destination: { kind: 'destination' },
    createGain() {
      const node = {
        kind: 'gain',
        connections: [],
        gain: {
          value: 1,
          setValueAtTime(v) { this.value = v; },
          linearRampToValueAtTime(v) { this.value = v; },
          exponentialRampToValueAtTime(v) { this.value = v; },
          setTargetAtTime(v) { this.value = v; },
          cancelScheduledValues() {},
        },
        connect(dest) { node.connections.push(dest); },
        disconnect() {},
      };
      return node;
    },
    createOscillator() {
      const osc = {
        type: 'sine',
        onended: null,
        started: false,
        stopped: false,
        disconnected: false,
        frequency: {
          value: 440,
          setValueAtTime(v) { this.value = v; },
          exponentialRampToValueAtTime(v) { this.value = v; },
        },
        connect() {},
        disconnect() { osc.disconnected = true; },
        start() {
          startCallCount++;
          if (throwStartOnCall > 0 && startCallCount === throwStartOnCall) {
            throw new Error('Mock oscillator start failure');
          }
          osc.started = true;
        },
        stop() { osc.stopped = true; },
      };
      createdOscillators.push(osc);
      return osc;
    },
    suspend: async () => { ctx.state = 'suspended'; },
    resume: async () => { ctx.state = 'running'; },
  };
  if (withCompressor) {
    ctx.createDynamicsCompressor = () => ({
      kind: 'compressor',
      threshold: { value: 0 },
      ratio: { value: 1 },
      attack: { value: 0 },
      release: { value: 0 },
      connect() {},
      disconnect() {},
    });
  }
  if (withReverb) {
    ctx.createBuffer = (_ch, len) => ({
      getChannelData: () => new Float32Array(len),
    });
    ctx.createConvolver = () => ({
      kind: 'convolver',
      buffer: null,
      connect() {},
      disconnect() {},
    });
  }
  return { ctx, createdOscillators };
}

function attachMockAudio(engine, opts = {}) {
  const mock = makeMockAudioContext(opts);
  engine.ctx = mock.ctx;
  engine._initBusGraph(mock.ctx);
  engine.applyVolumes();
  return mock;
}

test('CMP-06: All 30 canonical bosses map to distinct BOSS_MOTIFS_30 (preserving 21) with exclusive Pip & Pop banana motif', () => {
  assert.equal(Object.keys(BOSS_MOTIFS_21).length, 21);
  assert.equal(Object.keys(BOSS_MOTIFS_30).length, 30);
  assert.equal(TERRAIN_MOTIFS_7.length, 7);

  const catalogIds = Object.keys(CANONICAL_BOSS_PROJECTILE_KEYS);
  for (const id of catalogIds) {
    assert.ok(BOSS_MOTIFS_30[id], `Missing boss motif for canonical boss "${id}"`);
    assert.ok(Array.isArray(BOSS_MOTIFS_30[id].notes) && BOSS_MOTIFS_30[id].notes.length >= 4);
  }
  const motifIds = Object.values(BOSS_MOTIFS_30).map((m) => m.id);
  assert.equal(new Set(motifIds).size, 30, 'All 30 boss motif IDs must be unique');

  const audio = new KizunaAudioEngine();
  audio.setCurrentBossIds(['pip']);
  assert.equal(audio.getActiveBgmMotif().id, BANANA_MOTIF_ID);
  audio.setCurrentBossIds(['pop']);
  assert.equal(audio.getActiveBgmMotif().id, BANANA_MOTIF_ID);
  audio.setCurrentBossIds(['bananqueen']);
  assert.notEqual(audio.getActiveBgmMotif().id, BANANA_MOTIF_ID);
});

test('CMP-06: Voice-counter release accounting has zero leaks across legacy SFX paths, playFree(), throw rollback & reaping', () => {
  const audio = new KizunaAudioEngine();
  const { ctx, createdOscillators } = attachMockAudio(audio, { withReverb: true, withCompressor: true });

  const legacyEvents = [
    'clink', 'jump', 'dodge', 'uiHover', 'uiMove', 'uiError',
    'bossBark', 'bossIdle', 'jaminaLine', 'porkKingOink', 'shieldReact',
  ];
  for (const ev of legacyEvents) {
    assert.ok(FOLEY_EVENT_CATALOG.includes(ev), `Expected ${ev} in FOLEY_EVENT_CATALOG`);
    assert.equal(audio.playEvent(ev), true, `Expected playEvent(${ev}) to schedule`);
  }
  assert.ok(audio.activeVoices > 0);
  assert.equal(audio.activeVoices, audio.scheduledVoices.size);

  // Trigger all onended hooks -> zero active voices retained
  for (const osc of createdOscillators) {
    if (typeof osc.onended === 'function') osc.onended();
  }
  assert.equal(audio.activeVoices, 0);
  assert.equal(audio.scheduledVoices.size, 0);
  assert.equal(audio.voicesReleased, createdOscillators.length);

  // Leak-safe playFree(): synchronous, throwing, and async endVoice paths
  // (throttleMs: 0 because playEvent above just triggered these same tags within their throttle window)
  assert.equal(audio.playFree('uiHover', () => {}, { throttleMs: 0 }), true);
  assert.equal(audio.activeVoices, 0, 'Sync playFree must release voice immediately');

  assert.equal(audio.playFree('uiError', () => { throw new Error('boom'); }, { throttleMs: 0 }), false);
  assert.equal(audio.activeVoices, 0, 'Throwing playFree must release voice immediately');

  let asyncRelease = null;
  assert.equal(audio.playFree('clink', (end) => { asyncRelease = end; return 'ASYNC_END'; }, { throttleMs: 0 }), true);
  assert.equal(audio.activeVoices, 1);
  asyncRelease();
  asyncRelease(); // idempotent double release must not go negative
  assert.equal(audio.activeVoices, 0);

  // Expired voice reaping when browser drops onended
  const beforeReap = audio.voicesLeakedPrevented;
  audio._scheduleTone(0, 440, 'sine', 0.1, 0.2);
  assert.equal(audio.activeVoices, 1);
  ctx.currentTime += 2.0; // past stopAt + grace
  assert.equal(audio._reapExpiredVoices(ctx.currentTime), 1);
  assert.equal(audio.activeVoices, 0);
  assert.equal(audio.voicesLeakedPrevented, beforeReap + 1);

  // Synchronous osc.start() throw rollback
  const failAudio = new KizunaAudioEngine();
  attachMockAudio(failAudio, { throwStartOnCall: 1 });
  const failVoice = failAudio._scheduleTone(0, 440, 'sine', 0.1, 0.2);
  assert.equal(failVoice, null);
  assert.equal(failAudio.activeVoices, 0);
  assert.equal(failAudio.scheduledVoices.size, 0);
  assert.equal(failAudio.voicesLeakedPrevented, 1);
});

test('CMP-06: Per-type throttles, priority bypass at maxVoices, mute/duck/reverb guards, suspend/resume & captions', () => {
  const audio = new KizunaAudioEngine();
  const { ctx } = attachMockAudio(audio, { withReverb: false, withCompressor: true });

  // Guarded reverb falls back cleanly when createConvolver is unavailable
  assert.equal(audio.reverbAvailable, false);
  assert.equal(audio.setReverbEnabled(true), false);
  assert.ok(audio.compressorNode !== null);

  // Per-type throttle drops duplicate immediate uiHover
  assert.ok(AUDIO_EVENT_THROTTLES_MS.uiHover >= 50);
  assert.equal(audio.playEvent('uiHover'), true);
  assert.equal(audio.playEvent('uiHover'), false);
  assert.ok(audio.throttledEvents >= 1);

  // Priority bypass succeeds even when activeVoices === maxVoices
  audio.stopAllSfx();
  audio.maxVoices = 2;
  assert.ok(audio._scheduleTone(0, 300, 'sine', 0.5, 0.1, null, null, { priority: false }));
  assert.ok(audio._scheduleTone(0, 320, 'sine', 0.5, 0.1, null, null, { priority: false }));
  assert.equal(audio._scheduleTone(0, 340, 'sine', 0.5, 0.1, null, null, { priority: false }), null);
  assert.ok(AUDIO_PRIORITY_EVENTS.has('ohkWarning'));
  const bypassVoice = audio._scheduleTone(0, 620, 'sawtooth', 0.2, 0.2, null, null, { priority: true });
  assert.ok(bypassVoice !== null);
  assert.ok(audio.priorityBypasses >= 1);

  // Ducking + restore + muteAll immediate cleanup
  assert.equal(audio.duckBgm(0.25, 0.5), 0.25);
  assert.equal(audio.duckGain.gain.value, 0.25);
  assert.equal(audio.restoreDuckNow(), 1.0);
  assert.equal(audio.duckGain.gain.value, 1.0);

  audio.duckBgm(0.2, 1.0);
  assert.equal(audio.muteAll(true), true);
  assert.equal(audio.activeVoices, 0);
  assert.equal(audio.duckLevel, 1.0);
  assert.equal(audio.masterGain.gain.value, 0);
  assert.equal(audio.playEvent('ohkWarning'), false);
  audio.muteAll(false);

  // visibilitychange suspend/resume preserves muted invariant
  audio.suspend();
  assert.equal(audio.suspended, true);
  assert.equal(audio.playEvent('playerHit'), false);
  audio.resume();
  assert.equal(audio.suspended, false);

  // Captions & truthful core_secrets fallback telemetry
  const seen = [];
  audio.setCaptionsEnabled(true);
  audio.setCaptionListener((entry) => seen.push(entry));
  audio.playEvent('porkKingOink');
  audio.playEvent('jaminaLine');
  assert.equal(seen.length, 2);
  assert.equal(seen[0].text, AUDIO_EVENT_CAPTIONS.porkKingOink);
  assert.equal(seen[1].text, AUDIO_EVENT_CAPTIONS.jaminaLine);
  assert.equal(audio.getRecentCaptions().length, 2);

  const snap = audio.getSnapshot();
  assert.equal(snap.motifCount, 30);
  assert.equal(snap.terrainMotifCount, 7);
  assert.equal(snap.fallbackPackNote, SECRET_PACK_AUDIO_FALLBACK_NOTE);
  assert.ok(snap.fallbackPackNote.includes('core_secrets.kpack.json'));
  assert.ok(ctx.state === 'running');
});

test('CMP-06: KIZUNA.html wires visibilitychange suspend/resume & Cold Review exposes CMP-06 status cleanly', () => {
  const gameHtml = fs.readFileSync('KIZUNA.html', 'utf8');
  assert.ok(gameHtml.includes('audio.suspend()'));
  assert.ok(gameHtml.includes('audio.resume()'));

  const reviewHtml = fs.readFileSync('KIZUNA_COLD_REVIEW.html', 'utf8');
  assert.ok(reviewHtml.includes('id="cdAudioStatusPanel"'));
  assert.ok(reviewHtml.includes('id="cdAudioStatusGrid"'));
  assert.ok(reviewHtml.includes('CMP-06'));
  assert.ok(reviewHtml.includes('SECRET_PACK_AUDIO_FALLBACK_NOTE'));
  assert.ok(reviewHtml.includes('EXECUTED_PASS_PENDING_CREATOR_REVIEW'));
  assert.equal(fs.existsSync('pipeline/CREATOR_DECISIONS_RECORD.json'), true);
  const decisions = JSON.parse(fs.readFileSync('pipeline/CREATOR_DECISIONS_RECORD.json', 'utf8'));
  assert.equal(decisions.creator_approved, true);
  assert.ok(Array.isArray(decisions.approved_completed_tasks) && decisions.approved_completed_tasks.includes('CMP-06'));
});
