import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createSeededRngStreams,
  createEngineClock,
  createFrameProfiler,
  createReplayRecorder,
  createReplayPlayer,
  createEntityWorld,
  createSpatialHashGrid,
  beginAbilityCast,
  interruptAbilityCast,
  stepAbilityCaster,
  createAbilityCaster,
  validateProjectile6Beat,
  validateWeaponMetadata7Pt,
  validateItemDefinition,
  KIZUNA_ENGINE_16_SYSTEMS_MAP,
} from '../src/game/engine_core.mjs';

test('16-system registry complete & multi-stream deterministic RNG isolates streams', () => {
  assert.equal(KIZUNA_ENGINE_16_SYSTEMS_MAP.length, 16);
  const a = createSeededRngStreams(777);
  const b = createSeededRngStreams(777);

  // Advance FX & shop heavily on A — combat & drops MUST remain identical to B!
  for (let i = 0; i < 50; i++) { a.fx.next(); a.shop.next(); }
  assert.equal(a.combat.next(), b.combat.next());
  assert.equal(a.drops.next(), b.drops.next());
  assert.equal(a.bossDraw.next(), b.bossDraw.next());
});

test('Fixed-timestep clock supports pause, single-step, slow-mo, fast-forward & profiler budget', () => {
  const clock = createEngineClock(1 / 60);
  let ticks = 0;
  clock.setTimeScale(2.0);
  clock.advance(1 / 30, () => { ticks++; });
  assert.equal(ticks, 4);

  clock.setPaused(true);
  clock.advance(0.1, () => { ticks++; });
  assert.equal(ticks, 4);
  clock.requestSingleStep(2);
  clock.advance(0.016, () => { ticks++; });
  assert.equal(ticks, 6);

  const prof = createFrameProfiler(32);
  prof.record({ sim: 1.2, render: 4.1, fx: 0.8, ui: 0.6, network: 0.2 });
  const sum = prof.summary();
  assert.equal(sum.withinBudget60Fps, true);
  assert.ok(sum.headroomAvgMs > 9);
});

test('Replay recorder/player, ECS ordered systems & SpatialHashGrid broadphase work cleanly', () => {
  const rec = createReplayRecorder(999, { mode: 'solo' });
  rec.recordFrame(1, { mx: 1, my: 0 });
  rec.recordHash(1, 'deadbeef');
  const player = createReplayPlayer(rec.exportReplay());
  assert.deepEqual(player.getInputForTick(1), { mx: 1, my: 0 });
  assert.equal(player.verifyCheckpoint(1, 'deadbeef').ok, true);
  assert.equal(player.verifyCheckpoint(1, 'bad00000').ok, false);

  const world = createEntityWorld();
  const order = [];
  world.registerSystem('render', () => order.push('render'), 30);
  world.registerSystem('physics', () => order.push('physics'), 10);
  const e = world.createEntity('hero', { position: { x: 100, y: 120 }, velocity: { x: 5, y: 0 } });
  world.registerSystem('move', (w) => {
    for (const ent of w.query('position', 'velocity')) {
      ent.components.position.x += ent.components.velocity.x;
    }
  }, 5);
  world.stepSystems(1 / 60);
  assert.deepEqual(order, ['physics', 'render']);
  assert.equal(e.components.position.x, 105);

  const grid = createSpatialHashGrid(64);
  grid.insert('p1', 10, 10, 8);
  grid.insert('p2', 400, 400, 8);
  const hits = grid.queryAabb(0, 0, 50, 50);
  assert.deepEqual(hits, ['p1']);
});

test('Ability cast-point/backswing/interrupt rules & strict content safety reject generic projectiles', () => {
  const caster = createAbilityCaster('hero_1');
  const ab = {
    id: 'crescent_slash',
    castPointFrames: 3,
    backswingFrames: 2,
    interruptible: true,
    primitives: [{ type: 'windup' }, { type: 'telegraph' }, { type: 'commitFrame' }],
  };
  assert.equal(beginAbilityCast(caster, ab).ok, true);
  assert.equal(stepAbilityCaster(caster).event, 'telegraph');
  assert.equal(interruptAbilityCast(caster), true, 'Windup must be interruptible');

  let committed = 0;
  assert.equal(beginAbilityCast(caster, ab).ok, true);
  stepAbilityCaster(caster);
  stepAbilityCaster(caster);
  stepAbilityCaster(caster, { onCommit: () => { committed++; } });
  assert.equal(committed, 1);
  assert.equal(interruptAbilityCast(caster), false, 'Commit frame cannot be interrupted');

  assert.equal(validateProjectile6Beat('orb', null).ok, false);
  assert.equal(validateProjectile6Beat('frost_lance_shard', {
    origin: 'Raised staff tip crystal',
    formation: '3-shard horizontal fan',
    material: 'Hollow glacial quartz',
    travel: 'High-speed linear dart',
    contact: 'Shatters with piercing crunch',
    result: 'Applies chill & frost splinters',
  }).ok, true);
  assert.equal(validateWeaponMetadata7Pt({ grip: [0, 0] }).ok, false);
  assert.equal(validateItemDefinition({ id: 'bad', name: 'Bad', rarity: 'Unique', traits: ['bloodbath'] }).ok, false);
});
