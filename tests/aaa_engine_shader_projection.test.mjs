import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import {
  TIMELINE_STATES,
  createTimelineRunner,
  loadTimelineClip,
  seekTimeline,
  stepTimeline,
  skipTimelineToHandoff,
  ECA_EVENTS,
  ECA_CONDITIONS,
  ECA_ACTIONS,
  createEcaTriggerVm,
  registerEcaTrigger,
  registerInteractZone,
  stepEcaZones,
  dispatchEcaEvent,
  exportEcaBlackboard,
  importEcaBlackboard,
  STREAM_PRIORITY,
  createStreamingScheduler,
  enqueueStreamTask,
  getPendingStreamCount,
  stepStreamingBudget,
} from '../src/engine/index.mjs';

import {
  STONE_STIPPLE_RAMP,
  sampleStoneStippleGlyph,
  scrubStoneGlyph,
  sampleWindField2D,
  shadeFoliageAsciiCell,
  shadeMetalSpecularGlyph,
  shadeWaterReflectionCell,
  shadeAnsenjeoFireCell,
  samplePortalVortexRune,
  evaluateRadialLightAtCell,
} from '../src/shared/ascii_material_shaders.mjs';

import { createCombatState, stepCombatFrame, triggerEntityHitstop } from '../src/game/combat_engine.mjs';
import { computeSimStateHash } from '../src/game/combat_core.mjs';
import { createDirectorState, stepBossDirector } from '../src/game/boss_director.mjs';
import { createSeededRng } from '../src/game/contracts.mjs';
import { migrateAndSanitizeSave } from '../src/game/save_codex.mjs';
import { createEngineLiveSyncBridge } from '../src/forge/live_sync_bridge.mjs';

test('Pure Engine Isolation: src/engine/ has zero game/shared/forge imports or game identifiers', () => {
  const engineDir = path.resolve(process.cwd(), 'src/engine');
  const files = fs.readdirSync(engineDir).filter((f) => f.endsWith('.mjs'));
  assert.ok(files.length >= 6, 'Expected at least 6 engine modules');
  for (const file of files) {
    const src = fs.readFileSync(path.join(engineDir, file), 'utf8');
    assert.equal(/from\s+['"][^'"]*\/(game|shared|forge)\//.test(src), false, `Forbidden import in ${file}`);
    assert.equal(/\b(kizuna|jamina|ronin|brinebeard|honeybear)\b/i.test(src), false, `Game identifier leak in ${file}`);
  }
});

test('TimelineSequencer: deterministic scrub, PLAYING -> HANDOFF -> RECOVERY -> COMPLETE', () => {
  const runner = createTimelineRunner();
  loadTimelineClip(runner, {
    id: 'test_clip',
    totalFrames: 40,
    handoffFrames: 10,
    controlsLocked: true,
    tracks: {
      cameraZoom: [
        { frame: 0, value: 1.0 },
        { frame: 10, value: 1.2 },
        { frame: 40, value: 1.0 },
      ],
      letterbox: [
        { frame: 0, value: 0 },
        { frame: 10, value: 0.1 },
        { frame: 40, value: 0 },
      ],
    },
  });

  const out = {};
  seekTimeline(runner, 10, out);
  assert.ok(Math.abs(out.cameraZoom - 1.2) < 1e-6);
  assert.ok(Math.abs(out.letterbox - 0.1) < 1e-6);
  assert.equal(out.controlsLocked, true);

  skipTimelineToHandoff(runner);
  assert.equal(runner.controlsLocked, false);
  assert.equal(runner.state, TIMELINE_STATES.RECOVERY);

  let completed = false;
  for (let i = 0; i < 15; i++) {
    stepTimeline(runner, 1, out);
    if (out.justCompleted) completed = true;
  }
  assert.equal(completed, true);
  assert.equal(runner.state, TIMELINE_STATES.COMPLETE);
});

test('ECA Trigger VM: zones, conditions, once-per-run, and blackboard serialization', () => {
  const vm = createEcaTriggerVm({ storyFlags: { metGuide: false } });
  registerInteractZone(vm, { id: 'zone_camp', label: 'Camp Shrine', station: 'lore', x: 100, y: 100, radius: 60 });
  registerEcaTrigger(vm, {
    id: 'trig_lore_once',
    event: ECA_EVENTS.ON_INTERACT,
    zoneId: 'zone_camp',
    once: true,
    conditions: [{ type: ECA_CONDITIONS.FLAG_UNSET, key: 'metGuide' }],
    actions: [
      { type: ECA_ACTIONS.SET_FLAG, key: 'metGuide', value: true },
      { type: ECA_ACTIONS.OPEN_HUB_STATION, station: 'lore' },
    ],
  });

  const actionsFired = [];
  const near = stepEcaZones(vm, 110, 105, true, (act) => actionsFired.push(act.type));
  assert.equal(near?.id, 'zone_camp');
  assert.deepEqual(actionsFired, [ECA_ACTIONS.SET_FLAG, ECA_ACTIONS.OPEN_HUB_STATION]);
  assert.equal(vm.storyFlags.metGuide, true);

  // Second interact should NOT re-fire once-per-run trigger
  actionsFired.length = 0;
  stepEcaZones(vm, 110, 105, true, (act) => actionsFired.push(act.type));
  assert.equal(actionsFired.length, 0);

  const snap = exportEcaBlackboard(vm);
  const vm2 = createEcaTriggerVm();
  importEcaBlackboard(vm2, snap);
  assert.equal(vm2.storyFlags.metGuide, true);
});

test('StreamingScheduler: enforces strict <= 2.0 ms frame budget and priority order', () => {
  const sched = createStreamingScheduler({ maxFrameBudgetMs: 2.0 });
  const order = [];
  let fakeNow = 0;
  const nowFn = () => fakeNow;

  enqueueStreamTask(sched, { key: 'low_1', priority: STREAM_PRIORITY.LOW, estMs: 1.2, run: () => { order.push('low_1'); fakeNow += 1.2; } });
  enqueueStreamTask(sched, { key: 'high_1', priority: STREAM_PRIORITY.HIGH, estMs: 1.5, run: () => { order.push('high_1'); fakeNow += 1.5; } });
  enqueueStreamTask(sched, { key: 'norm_1', priority: STREAM_PRIORITY.NORMAL, estMs: 1.2, run: () => { order.push('norm_1'); fakeNow += 1.2; } });

  assert.equal(getPendingStreamCount(sched), 3);
  const s1 = stepStreamingBudget(sched, nowFn);
  assert.equal(order[0], 'high_1');
  assert.ok(s1.elapsedMs <= 2.0 + 1e-6 || s1.ran === 1, 'Stops once budget exceeded');

  stepStreamingBudget(sched, nowFn);
  stepStreamingBudget(sched, nowFn);
  assert.deepEqual(order, ['high_1', 'norm_1', 'low_1']);
  assert.equal(getPendingStreamCount(sched), 0);
});

test('Ansenjeo ASCII Material Shaders: stone noise scrub, wind, metal specular, water, fire, radial light', () => {
  for (const noisy of ['Q', 'W', 'R', 'b', 'd', '7', '9', 'x']) {
    const scrubbed = scrubStoneGlyph(noisy, 0.55, 0, 0, 3, 4);
    assert.equal(/[A-Za-z0-9]/.test(scrubbed), false, `Noisy char ${noisy} should be scrubbed -> ${scrubbed}`);
    assert.ok(STONE_STIPPLE_RAMP.includes(scrubbed));
  }
  // Strong gradient selects directional architectural edge
  assert.equal(sampleStoneStippleGlyph(0.6, 0.8, 0.0, 2, 2), '|');
  assert.equal(sampleStoneStippleGlyph(0.6, 0.0, 0.8, 2, 2), '_');
  assert.equal(sampleStoneStippleGlyph(0.6, 0.0, -0.8, 2, 2), '-');

  const wind = sampleWindField2D(120, 80, 45);
  assert.ok(Number.isFinite(wind.vx) && Number.isFinite(wind.vy));

  const fol = shadeFoliageAsciiCell(120, 80, 45, 0.7);
  assert.ok(['v', 'w', '/', '\\', '|', "'", ','].includes(fol.glyph));

  const spec = shadeMetalSpecularGlyph(0.3, -0.9, 0.3, -0.9, 'void_obsidian');
  assert.ok(['*', '+', '/', '\\', '|'].includes(spec.glyph));

  const wat = shadeWaterReflectionCell(10, 6, 30, 120, 140, 220, 0.6);
  assert.ok(['~', '≈', '-', '='].includes(wat.glyph));

  const coreFire = shadeAnsenjeoFireCell(0.05, 0, 15, 1, {});
  const tipFire = shadeAnsenjeoFireCell(0.92, 0.1, 15, 1, {});
  assert.equal(coreFire.stage, 0);
  assert.equal(tipFire.stage, 2);

  const rune = samplePortalVortexRune(1.2, 0.5, 42);
  assert.equal(typeof rune, 'string');
  assert.equal(rune.length, 1);

  const light = evaluateRadialLightAtCell(110, 100, [{ x: 100, y: 100, radius: 100, r: 251, g: 146, b: 60, intensity: 1, flicker: false }], 0);
  assert.ok(light.boost > 0.7 && light.addR > 180);
});

test('True Per-Entity Simulation Hitstop: freezes struck entity deterministically and hashes into FNV-1a state hash', () => {
  const stA = createCombatState({ heroBase: 'sev', rng: createSeededRng(77) });
  const stB = createCombatState({ heroBase: 'sev', rng: createSeededRng(77) });
  const dirA = createDirectorState();
  const dirB = createDirectorState();

  stA.input.right = true;
  stB.input.right = true;
  const startX = stA.player.x;

  triggerEntityHitstop(stA.player, 3);
  triggerEntityHitstop(stB.player, 3);

  stepCombatFrame(stA, (s) => stepBossDirector(s, dirA), []);
  stepCombatFrame(stB, (s) => stepBossDirector(s, dirB), []);

  // Frozen during hitstop while tick still advances deterministically
  assert.equal(stA.tick, 1);
  assert.equal(stA.player.x, startX);
  assert.equal(stA.player.entityHitstopFrames, 2);
  assert.equal(computeSimStateHash(stA), computeSimStateHash(stB));

  // After remaining 2 hitstop frames drain, movement resumes cleanly on frame 4
  for (let i = 0; i < 3; i++) stepCombatFrame(stA, (s) => stepBossDirector(s, dirA), []);
  assert.ok(stA.player.x > startX, 'Player resumes moving immediately after entityHitstopFrames reaches 0');
});

test('Save persistence: storyBeatsSeen, bossLoreSeen, storyFlags, and hubVisited survive migrateAndSanitizeSave', () => {
  const clean = migrateAndSanitizeSave({
    activeRun: {
      wave: 4,
      storyBeatsSeen: ['beat_floor_1', 'beat_dacer_camp'],
      bossLoreSeen: ['ronin', 'frost'],
      storyFlags: { spokeToDacer: true, sealsBroken: 2, oath: 'mirror' },
      hubVisited: true,
    },
  });
  assert.deepEqual(clean.activeRun.storyBeatsSeen, ['beat_floor_1', 'beat_dacer_camp']);
  assert.deepEqual(clean.activeRun.bossLoreSeen, ['ronin', 'frost']);
  assert.deepEqual(clean.activeRun.storyFlags, { spokeToDacer: true, sealsBroken: 2, oath: 'mirror' });
  assert.equal(clean.activeRun.hubVisited, true);
});

test('HOT_INJECT_SCENARIO bridge packet publishes cleanly with scenario payload', () => {
  const bridge = createEngineLiveSyncBridge({ sourceTool: 'creator_sandbox', useBroadcastChannel: false });
  const pkt = bridge.publishHotInjectScenario({ slot: 'boss_intro', bossId: 'ronin', cameraZoom: 1.18 });
  assert.equal(pkt.type, 'HOT_INJECT_SCENARIO');
  assert.equal(pkt.payload.scenario.bossId, 'ronin');
  assert.equal(pkt.payload.scenario.slot, 'boss_intro');
  bridge.dispose();
});

test('Stage-2 & Hero Baker 38° parity invariants: zero hardcoded 0.56 squash and GROUND_ANCHOR socket exported', () => {
  const stage2Src = fs.readFileSync(path.resolve(process.cwd(), 'src/shared/kizuna_stage2_combat_2d.mjs'), 'utf8');
  assert.equal(/\*\s*0\.56\b/.test(stage2Src), false, 'Stage-2 must not use hardcoded * 0.56 floor squash');

  const bakerSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/game/live_hero_ascii_baker.mjs'), 'utf8');
  assert.ok(bakerSrc.includes('GROUND_ANCHOR'), 'live_hero_ascii_baker must expose GROUND_ANCHOR socket');

  const cinSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/game/cinematics_tutorial.mjs'), 'utf8');
  assert.ok(cinSrc.includes('isLiveBakedHero ? 98'), 'drawLiveHeroActor must avoid 61% double-shrink on live baked hero');
});
