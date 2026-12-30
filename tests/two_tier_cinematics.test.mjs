import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import {
  CINEMA_MANIFEST_SCHEMA,
  CINEMA_BRIDGE_TYPES,
  CINEMA_SLOT_STATUSES,
  CINEMA_PLAYER_STATES,
  validateCinemaManifest,
  resolveCinemaSlot,
  parseSubtitleTrack,
  resolveActiveSubtitleCue,
  getBridgeOutConfig,
  buildAsciiDissolveMask,
  createCinemaVideoPlayer,
} from '../src/engine/cinema_video_player.mjs';

import {
  OPENING_SHOT_LIST,
  OPENING_DIRECTOR_SCENE,
  TIER1_DIRECTOR_SCENES,
  evaluateTier1DirectorFrame,
  createTier1DirectorState,
  stepTier1Director,
  skipTier1Director,
  TWO_TIER_TRIGGER_REGISTRY,
  resolveTwoTierCinematicPlan,
  isCinematicUnlockedInGallery,
  listCinemaGalleryEntries,
} from '../src/game/cinematics_tutorial.mjs';

import {
  createDefaultSaveData,
  migrateAndSanitizeSave,
  recordCinematicSeen,
  hasCinematicBeenSeen,
  getSeenCinematicIds,
} from '../src/game/save_codex.mjs';

import { KizunaAudioEngine } from '../src/game/audio_engine.mjs';

const ROOT_DIR = process.cwd();
const MANIFEST_PATH = path.join(ROOT_DIR, 'assets/cinematics/cinematics_manifest.json');
const OPENING_SUBS_PATH = path.join(ROOT_DIR, 'assets/cinematics/subtitles/opening_myth.json');
const TRAILER_SUBS_PATH = path.join(ROOT_DIR, 'assets/cinematics/subtitles/launch_trailer.json');

const CANONICAL_SLOT_IDS = [
  'launch_trailer',
  'opening_myth',
  'act1_citadel_descent',
  'act2_turning_point',
  'act3_abyss_breach',
  'finale_twins_outro',
];

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

test('cinematics_manifest.json validates schema and registers all 6 canonical Tier 2 slots', () => {
  const raw = readJson(MANIFEST_PATH);
  const res = validateCinemaManifest(raw);

  assert.equal(res.ok, true, `Manifest validation errors: ${res.errors.join('; ')}`);
  assert.equal(res.manifest.schemaVersion, CINEMA_MANIFEST_SCHEMA);
  assert.equal(res.manifest.slots.length, CANONICAL_SLOT_IDS.length);

  for (const slotId of CANONICAL_SLOT_IDS) {
    const slot = resolveCinemaSlot(res.manifest, slotId);
    assert.ok(slot, `Missing canonical slot "${slotId}"`);
    assert.ok(slot.title.length > 0);
    assert.ok(slot.videoSrc.startsWith('/assets/cinematics/videos/'));
    assert.ok(slot.posterSrc.startsWith('/assets/cinematics/posters/'));
    assert.ok(slot.subtitlesTrack.startsWith('/assets/cinematics/subtitles/'));
    assert.ok(slot.durationSec > 0);
    assert.ok(Object.values(CINEMA_BRIDGE_TYPES).includes(slot.bridgeOutType));
    assert.ok(Object.values(CINEMA_SLOT_STATUSES).includes(slot.status));
    assert.ok(slot.fallbackTier1SceneId.length > 0);
  }

  // Verify subtitle tracks parse cleanly and resolve active cues
  const openingSubs = parseSubtitleTrack(readJson(OPENING_SUBS_PATH));
  const trailerSubs = parseSubtitleTrack(readJson(TRAILER_SUBS_PATH));
  assert.ok(openingSubs.length >= 2, 'opening_myth.json should contain parsed cues');
  assert.ok(trailerSubs.length >= 2, 'launch_trailer.json should contain parsed cues');

  const firstCue = openingSubs[0];
  const active = resolveActiveSubtitleCue(openingSubs, (firstCue.startSec + firstCue.endSec) * 0.5);
  assert.equal(active?.text, firstCue.text);
  assert.equal(resolveActiveSubtitleCue(openingSubs, 9999), null);
});

test('Tier 2 player gracefully falls back to Tier 1 on PENDING_RENDER, unknown slot, or media error with zero soft-lock', async () => {
  const rawManifest = readJson(MANIFEST_PATH);
  const duckCalls = [];
  const fallbacks = [];

  const player = createCinemaVideoPlayer({
    manifest: rawManifest,
    onAudioDuck: (ducked) => duckCalls.push(ducked),
    onFallbackTier1: (fb) => fallbacks.push(fb),
  });

  // 1. PENDING_RENDER slot falls back cleanly without throwing or ducking BGM permanently
  const pendingRes = await player.playSlot('opening_myth');
  assert.equal(pendingRes.played, false);
  assert.equal(pendingRes.outcome, 'fallback_tier1');
  assert.equal(pendingRes.fallbackTriggered, true);
  assert.ok(pendingRes.reason === 'pending_media' || pendingRes.reason === 'pending_render');
  assert.equal(pendingRes.fallbackTier1SceneId, 'opening_citadel_descent');
  assert.equal(player.getState(), CINEMA_PLAYER_STATES.IDLE);
  assert.equal(player.isActive(), false);

  // 2. Missing/unknown slotId falls back cleanly
  const unknownRes = await player.playSlot('nonexistent_slot_xyz', {
    fallbackTier1SceneId: 'opening_citadel_descent',
  });
  assert.equal(unknownRes.played, false);
  assert.equal(unknownRes.outcome, 'fallback_tier1');
  assert.equal(unknownRes.reason, 'slot_not_found');
  assert.equal(unknownRes.fallbackTier1SceneId, 'opening_citadel_descent');
  assert.equal(player.getState(), CINEMA_PLAYER_STATES.IDLE);

  // 3. Broken/missing media on a READY slot restores ducked BGM and triggers Tier 1 fallback
  const errorRes = await player.playSlot('opening_myth', {
    forceReady: true,
    mediaAdapter: {
      start(_slot, hooks) {
        queueMicrotask(() => hooks.onError('missing_mp4_404'));
        return { stop() {} };
      },
    },
  });
  assert.equal(errorRes.played, false);
  assert.equal(errorRes.outcome, 'fallback_tier1');
  assert.equal(errorRes.fallbackTriggered, true);
  assert.equal(errorRes.reason, 'missing_mp4_404');
  assert.equal(player.getState(), CINEMA_PLAYER_STATES.IDLE);
  assert.deepEqual(duckCalls, [true, false], 'BGM ducking must pair true -> false on error fallback');
  assert.equal(fallbacks.length, 3);
});

test('End-to-end Tier 2 mock media stub -> subtitles -> bridgeOut -> Tier 1 -> live control & save-ledger persistence', async () => {
  const rawManifest = readJson(MANIFEST_PATH);
  const openingSubs = readJson(OPENING_SUBS_PATH);
  const duckEvents = [];
  const stateTransitions = [];
  const seenSubtitles = [];

  const player = createCinemaVideoPlayer({
    manifest: rawManifest,
    onAudioDuck: (ducked) => duckEvents.push(ducked),
    onStateChange: (ev) => stateTransitions.push(ev.state),
  });

  // Step A: Play Tier 2 opening_myth via verified mock media adapter through completion
  const completeResult = await player.playSlot('opening_myth', {
    subtitlesData: openingSubs,
    instantBridge: true,
    onSubtitleChange: (cue) => {
      if (cue) seenSubtitles.push(cue.text);
    },
    mediaAdapter: {
      start(_slot, hooks) {
        const firstMid = (openingSubs.cues[0].startSec + openingSubs.cues[0].endSec) * 0.5;
        const secondMid = (openingSubs.cues[1].startSec + openingSubs.cues[1].endSec) * 0.5;
        queueMicrotask(() => {
          hooks.onTimeUpdate(firstMid);
          hooks.onTimeUpdate(secondMid);
          hooks.onEnded();
        });
        return { stop() {} };
      },
    },
  });

  assert.equal(completeResult.played, true);
  assert.equal(completeResult.outcome, 'completed');
  assert.equal(completeResult.fallbackTriggered, false);
  assert.equal(completeResult.bridgeOut.bridgeOutType, CINEMA_BRIDGE_TYPES.ASCII_DISSOLVE);
  assert.equal(completeResult.fallbackTier1SceneId, 'opening_citadel_descent');
  assert.ok(seenSubtitles.length >= 2, 'Subtitles should synchronize during Tier 2 playback');
  assert.deepEqual(duckEvents, [true, false]);
  assert.ok(stateTransitions.includes(CINEMA_PLAYER_STATES.PLAYING));
  assert.ok(stateTransitions.includes(CINEMA_PLAYER_STATES.BRIDGING_OUT));
  assert.ok(stateTransitions.includes(CINEMA_PLAYER_STATES.COMPLETED));
  assert.equal(player.getState(), CINEMA_PLAYER_STATES.IDLE);

  // Step B: Verify skip safety during active Tier 2 playback (simulating [Enter]/[Esc] skip)
  let stoppedAdapter = false;
  let capturedHooks = null;
  const skipPromise = player.playSlot('act1_citadel_descent', {
    instantBridge: true,
    mediaAdapter: {
      start(_slot, hooks) {
        capturedHooks = hooks;
        return { stop() { stoppedAdapter = true; } };
      },
    },
  });
  // Yield one tick so async manifest/subtitle loading settles into PLAYING state
  await new Promise((r) => setTimeout(r, 15));
  assert.equal(player.isActive(), true);
  assert.ok(capturedHooks);
  assert.equal(player.skip('key_Escape'), true);

  const skipResult = await skipPromise;
  assert.equal(skipResult.played, true);
  assert.equal(skipResult.outcome, 'skipped');
  assert.equal(skipResult.bridgeOut.bridgeOutType, CINEMA_BRIDGE_TYPES.FLASH_CUT);
  assert.equal(stoppedAdapter, true, 'Media adapter stop() must run on skip');
  assert.equal(player.isActive(), false);
  assert.equal(player.getState(), CINEMA_PLAYER_STATES.IDLE);

  // Step C: Bridge directly into Tier 1 Director and hand off to live gameplay control
  const dirState = createTier1DirectorState(completeResult.fallbackTier1SceneId);
  const finalSample = skipTier1Director(dirState, {
    viewW: 1440,
    viewH: 900,
    liveCamTargetX: 720,
    liveCamTargetY: 450,
  });
  assert.equal(dirState.active, false);
  assert.equal(dirState.completed, true);
  assert.equal(dirState.skipped, true);
  assert.equal(finalSample.camera.controlsReady, true);
  assert.equal(finalSample.camera.zoom, 1.0);
  assert.equal(finalSample.dialogue.letterboxRatio, 0);

  // Step D: Persist both Tier 1 & Tier 2 cinematicIds in save_codex.mjs and verify reload round-trip
  const save = createDefaultSaveData();
  assert.equal(recordCinematicSeen(save, completeResult.cinematicId), true);
  assert.equal(recordCinematicSeen(save, dirState.cinematicId), true);
  assert.equal(recordCinematicSeen(save, dirState.cinematicId), false, 'Duplicate record returns false');

  const reloaded = migrateAndSanitizeSave(JSON.parse(JSON.stringify(save)));
  assert.equal(hasCinematicBeenSeen(reloaded, 'tier2_opening_myth'), true);
  assert.equal(hasCinematicBeenSeen(reloaded, 'opening_citadel_descent'), true);

  const seenIds = getSeenCinematicIds(reloaded);
  const planOnReload = resolveTwoTierCinematicPlan('opening_citadel_descent', {
    manifest: rawManifest,
    seenCinematics: seenIds,
  });
  assert.equal(planOnReload.shouldPlay, false, 'Reload must NOT re-trigger already seen story opening');
  assert.equal(planOnReload.mode, 'skip_already_seen');

  const replayPlan = resolveTwoTierCinematicPlan('opening_citadel_descent', {
    manifest: rawManifest,
    seenCinematics: seenIds,
    forceReplay: true,
  });
  assert.equal(replayPlan.shouldPlay, true, 'Gallery/Sandbox forceReplay must allow replay');
});

test('Tier 1 Timeline Director is deterministic, preserves canonical story order, and converges Kojima camera handoff', () => {
  // Canonical 4-shot order preserved: SAHRA MISSING -> HAPPI SEARCHES -> FALL -> CITADEL ARRIVAL
  assert.deepEqual(
    OPENING_SHOT_LIST.map((s) => s.id),
    ['shot_1_sahra_missing', 'shot_2_happi_searches', 'shot_3_fall_into_hole', 'shot_4_citadel_arrival'],
  );

  // Deterministic evaluation across identical calls
  const sampleA = evaluateTier1DirectorFrame(OPENING_DIRECTOR_SCENE, 540, {
    viewW: 1440,
    viewH: 900,
    liveCamTargetX: 720,
    liveCamTargetY: 450,
  });
  const sampleB = evaluateTier1DirectorFrame(OPENING_DIRECTOR_SCENE, 540, {
    viewW: 1440,
    viewH: 900,
    liveCamTargetX: 720,
    liveCamTargetY: 450,
  });
  assert.deepEqual(sampleA, sampleB, 'Timeline Director must be 100% deterministic');

  // Sunlit-to-shadow progression from Shot 1 -> Shot 4
  const shot1 = evaluateTier1DirectorFrame(OPENING_DIRECTOR_SCENE, 45);
  const shot2 = evaluateTier1DirectorFrame(OPENING_DIRECTOR_SCENE, 310);
  const shot3 = evaluateTier1DirectorFrame(OPENING_DIRECTOR_SCENE, 520);
  const shot4Mid = evaluateTier1DirectorFrame(OPENING_DIRECTOR_SCENE, 700);
  assert.ok(shot1.lighting.sunLuminance > shot2.lighting.sunLuminance);
  assert.ok(shot2.lighting.sunLuminance > shot3.lighting.sunLuminance);
  assert.ok(shot4Mid.lighting.cyanBrazierCharge > 0.5, 'Shot 4 Citadel threshold must drive charging cyan braziers');

  // Every Tier 1 scene enforces 0.35–0.55s brazier anticipation and clean Kojima end-of-scene handoff
  for (const [sceneId, scene] of Object.entries(TIER1_DIRECTOR_SCENES)) {
    const dir = createTier1DirectorState(sceneId);
    const startSample = evaluateTier1DirectorFrame(scene, 0, {
      viewW: 1440,
      viewH: 900,
      liveCamTargetX: 812,
      liveCamTargetY: 492,
    });
    assert.ok(
      startSample.lighting.brazierAnticipationSec >= 0.35 && startSample.lighting.brazierAnticipationSec <= 0.55,
      `${sceneId} brazierAnticipationSec must stay in 0.35..0.55s`,
    );
    assert.ok(startSample.actors.happi, `${sceneId} must animate live Happi actorTrack`);

    let safety = 0;
    let lastStep = null;
    while (dir.active && safety < 2000) {
      lastStep = stepTier1Director(dir, 8, {
        viewW: 1440,
        viewH: 900,
        liveCamTargetX: 812,
        liveCamTargetY: 492,
      });
      safety++;
    }
    assert.equal(dir.active, false, `${sceneId} must terminate cleanly`);
    assert.equal(lastStep.justCompleted, true);
    assert.equal(lastStep.sample.camera.controlsReady, true);
    assert.ok(Math.abs(lastStep.sample.camera.zoom - 1.0) < 1e-6);
    assert.ok(Math.abs(lastStep.sample.camera.x - 812) < 1e-6);
    assert.ok(Math.abs(lastStep.sample.camera.y - 492) < 1e-6);
    assert.ok(Math.abs(lastStep.sample.dialogue.letterboxRatio) < 1e-6);
  }
});

test('Cinema Gallery unlocking, bridge configs, ASCII dissolve mask, and Audio BGM ducking work cleanly', () => {
  const { manifest } = validateCinemaManifest(readJson(MANIFEST_PATH));

  // Fresh save: only Launch Trailer is unlocked by default
  const freshEntries = listCinemaGalleryEntries(manifest, []);
  const trailer = freshEntries.find((e) => e.slotId === 'launch_trailer');
  const opening = freshEntries.find((e) => e.slotId === 'opening_myth');
  assert.equal(trailer.unlocked, true, 'Launch Trailer must always be unlocked in Cinema Gallery');
  assert.equal(opening.unlocked, false, 'Story movies start locked until viewed');

  // After viewing opening_citadel_descent (Tier 1) or tier2_opening_myth (Tier 2), opening_myth unlocks
  const afterOpening = listCinemaGalleryEntries(manifest, ['opening_citadel_descent']);
  assert.equal(afterOpening.find((e) => e.slotId === 'opening_myth').unlocked, true);
  assert.equal(isCinematicUnlockedInGallery(resolveCinemaSlot(manifest, 'act2_turning_point'), ['tier2_act2_turning_point']), true);

  // Bridge configs & ASCII dissolve mask
  const flash = getBridgeOutConfig(CINEMA_BRIDGE_TYPES.FLASH_CUT, false);
  const dissolve = getBridgeOutConfig(CINEMA_BRIDGE_TYPES.ASCII_DISSOLVE, false);
  const reduced = getBridgeOutConfig(CINEMA_BRIDGE_TYPES.FLASH_CUT, true);
  assert.equal(flash.flashFrames, 2);
  assert.ok(dissolve.durationMs >= 200);
  assert.equal(reduced.type, CINEMA_BRIDGE_TYPES.BLACK_FADE);
  assert.equal(reduced.flashFrames, 0);

  const mask = buildAsciiDissolveMask(32, 8, 0.5);
  assert.equal(mask.split('\n').length, 8);
  assert.equal(mask.split('\n')[0].length, 32);

  // Audio sustained cinema BGM ducking (headless safe without AudioContext)
  const audio = new KizunaAudioEngine();
  assert.equal(audio.duckLevel, 1.0);
  audio.setCinemaBgmDuck(true, 0.06);
  assert.equal(audio.duckLevel, 0.06);
  audio.setCinemaBgmDuck(false);
  assert.equal(audio.duckLevel, 1.0);

  // Master Art Skill reference & SKILL.md index presence check
  const refPath = path.join(
    ROOT_DIR,
    '.github/skills/anvil2d-master-art-department/references/two_tier_cinematics_and_direction.md',
  );
  const skillIndexPath = path.join(ROOT_DIR, '.github/skills/anvil2d-master-art-department/SKILL.md');
  assert.equal(fs.existsSync(refPath), true);
  assert.equal(fs.existsSync(skillIndexPath), true);
  const skillText = fs.readFileSync(skillIndexPath, 'utf8');
  assert.ok(skillText.includes('two_tier_cinematics_and_direction.md'));
  assert.ok(TWO_TIER_TRIGGER_REGISTRY.opening_citadel_descent);
});
