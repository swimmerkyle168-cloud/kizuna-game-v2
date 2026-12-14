import test from 'node:test';
import assert from 'node:assert/strict';

import { createSeededRng } from '../src/game/contracts.mjs';
import { createCombatState, triggerBufferedAction, stepCombatFrame } from '../src/game/combat_engine.mjs';
import { createDirectorState, spawnWaveEncounter, stepBossDirector } from '../src/game/boss_director.mjs';
import {
  OPENING_3_BEATS,
  OPENING_TOTAL_FRAMES,
  createPresentationState,
  getActiveOpeningBeat,
  stepOpeningBeat,
  skipCitadelOpening,
  startFrostEntranceCue,
  startFrostShatterCue,
  skipBossCue,
  stepBossCueFrame,
  resetTutorialForRun,
  stepActionTutorial,
} from '../src/game/cinematics_tutorial.mjs';

test('1. 3-Beat Citadel Opening advances deterministically, skips safely & supports reduced motion', () => {
  assert.equal(OPENING_3_BEATS.length, 3);
  const pres = createPresentationState({ skipOpening: false, skipTutorial: false, reducedMotion: false });
  assert.equal(pres.opening.active, true);
  assert.equal(getActiveOpeningBeat(pres).id, 'beat_1_threshold');

  for (let i = 0; i < 200; i++) stepOpeningBeat(pres, 1);
  assert.equal(getActiveOpeningBeat(pres).id, 'beat_2_ribbon');

  // Immediate skip preserves state cleanly
  const didSkip = skipCitadelOpening(pres);
  assert.equal(didSkip, true);
  assert.equal(pres.opening.active, false);
  assert.equal(pres.opening.completed, true);
  assert.equal(pres.opening.skipped, true);
  assert.equal(pres.opening.frame, OPENING_TOTAL_FRAMES);

  // Reduced motion compresses beat frame pacing
  const rmPres = createPresentationState({ skipOpening: false, reducedMotion: true });
  for (let i = 0; i < OPENING_TOTAL_FRAMES / 2; i++) stepOpeningBeat(rmPres, 1);
  assert.equal(rmPres.opening.completed, true);
});

test('2. Wave 1 Play-Through-Action Tutorial progresses organically from Move -> Dash/Graze -> Strike & Loot', () => {
  const combat = createCombatState({ rng: createSeededRng(101) });
  const director = createDirectorState();
  spawnWaveEncounter(combat, director, 1);

  const pres = createPresentationState({ skipOpening: true, skipTutorial: false });
  resetTutorialForRun(pres, combat, 1);

  // Step 1: Move
  let step = stepActionTutorial(pres, combat, director, 0);
  assert.equal(step.id, 'move');
  combat.player.x += 120;
  step = stepActionTutorial(pres, combat, director, 0);
  assert.equal(step.id, 'dash_graze');

  // Step 2: Dash or Graze
  triggerBufferedAction(combat.inputBuffer, 'dash');
  stepCombatFrame(combat, (st) => stepBossDirector(st, director));
  step = stepActionTutorial(pres, combat, director, 0);
  assert.equal(step.id, 'attack_loot');

  // Step 3: Kill or Loot completes tutorial
  combat.player.kills += 1;
  step = stepActionTutorial(pres, combat, director, 1);
  assert.equal(step, null);
  assert.equal(pres.tutorial.completed, true);
});

test('3. Wave 2 Frost Titan kinetic entrance locks boss AI briefly with skip support & triggers crystal shatter exit', () => {
  const combat = createCombatState({ rng: createSeededRng(202) });
  const director = createDirectorState();
  spawnWaveEncounter(combat, director, 2);
  const frost = combat.enemies.find((e) => e.isBoss && e.bossId === 'frost');
  assert.ok(frost);

  const pres = createPresentationState({ skipOpening: true });
  startFrostEntranceCue(pres, frost);
  assert.equal(pres.bossCue.active, true);
  assert.equal(pres.bossCue.controlsLocked, true);
  assert.equal(frost.y, -32);

  // Mid-descent frame updates frost position & remaining countdown
  let cue = stepBossCueFrame(pres, combat.enemies);
  assert.equal(cue.active, true);
  assert.ok(frost.y > -32);
  assert.ok(cue.remainingSec > 0);

  // Skip finishes descent cleanly to resting coordinate (210)
  assert.equal(skipBossCue(pres, combat.enemies), true);
  assert.equal(pres.bossCue.active, false);
  assert.equal(pres.bossCue.controlsLocked, false);
  assert.equal(frost.y, 210);

  // Defeat shatter sequence triggers cleanly
  startFrostShatterCue(pres, frost.x, frost.y);
  assert.equal(pres.bossCue.active, true);
  assert.equal(pres.bossCue.kind, 'frost_shatter');
  assert.equal(pres.bossCue.controlsLocked, false);
});
