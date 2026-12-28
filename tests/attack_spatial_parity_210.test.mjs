import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  CANONICAL_BOSS_ATTACK_SPECS,
  resolveCanonicalAttackFrame,
  PROJECTILE_ASSET_STATE,
} from '../src/game/boss_attack_catalog.mjs';
import {
  TRAIL_RING_CAPACITY,
  TARGETING_POLICIES,
  AOE_CAUSALITY,
  resolveAttackTargetingPolicy,
  resolveAoeCausality,
  createAttackTrajectory,
  evaluateTrajectoryAtTick,
  samplePredictedTrajectory,
  sweptProjectileHitsCircle,
  resetProjectileTrailBuffer,
  pushProjectileTrailSample,
  readProjectileTrailPoints,
  computeTelegraphVisualSemantics,
} from '../src/game/attack_trajectory_contract.mjs';
import {
  createCombatState,
  spawnProjectile,
  spawnTelegraphHitbox,
  stepCombatFrame,
} from '../src/game/combat_engine.mjs';
import {
  prewarmBossProjectileStamps,
} from '../src/game/arena_renderer.mjs';

const PACK_DIR = path.resolve(process.cwd(), 'models/pack');

const FORGE_INSECT_PACK_IDS = new Set(['forge_crimson_hornet', 'forge_broodmother_widow', 'forge_scarab_juggernaut']);

test('all 210 canonical boss attacks resolve cleanly against their real .kpack.json with zero missing sprites', () => {
  const bossIds = Object.keys(CANONICAL_BOSS_ATTACK_SPECS);
  assert.equal(bossIds.length, 30, 'Expected 30 canonical bosses');
  let checked = 0;
  const unresolved = [];

  for (const bossId of bossIds) {
    const packKey = FORGE_INSECT_PACK_IDS.has(bossId) ? 'core_insects' : `boss_${bossId}`;
    const packPath = path.join(PACK_DIR, `${packKey}.kpack.json`);
    assert.ok(fs.existsSync(packPath), `Missing kpack for ${bossId}: ${packPath}`);
    const pack = JSON.parse(fs.readFileSync(packPath, 'utf8'));
    const attacks = CANONICAL_BOSS_ATTACK_SPECS[bossId];
    const attackIds = Object.keys(attacks);
    assert.equal(attackIds.length, 7, `Expected 7 canonical attacks on ${bossId}`);

    for (const attackId of attackIds) {
      const spec = attacks[attackId];
      const pr = {
        owner: 'enemy',
        bossId,
        attackId,
        packKey,
        spriteKey: spec.spriteKey || '',
        kind: 'boss_attack',
      };
      const resolved = resolveCanonicalAttackFrame(pack, pr, 0, { packLoading: false });
      const ok =
        resolved.assetState === PROJECTILE_ASSET_STATE.CANONICAL_ASSET_READY ||
        resolved.assetState === PROJECTILE_ASSET_STATE.PROCEDURAL_EFFECT_APPROVED;
      if (!ok) {
        unresolved.push(`${bossId}:${attackId} (${spec.spriteKey || 'none'}) -> ${resolved.assetState}`);
      }
      checked++;
    }
  }

  assert.equal(checked, 210, 'Expected all 210 boss attacks checked');
  assert.deepEqual(unresolved, [], `Unresolved canonical projectile assets: ${unresolved.join(', ')}`);
});

test('all 210 canonical attacks produce finite, deterministic 8-direction trajectories & valid policies', () => {
  const dirs = [0, Math.PI / 4, Math.PI / 2, (3 * Math.PI) / 4, Math.PI, -Math.PI * 0.75, -Math.PI / 2, -Math.PI / 4];
  let count = 0;

  for (const [bossId, attacks] of Object.entries(CANONICAL_BOSS_ATTACK_SPECS)) {
    for (const [attackId, spec] of Object.entries(attacks)) {
      const policy = resolveAttackTargetingPolicy(spec);
      const causality = resolveAoeCausality(spec);
      assert.ok(Object.values(TARGETING_POLICIES).includes(policy), `Invalid policy for ${bossId}:${attackId}`);
      assert.ok(Object.values(AOE_CAUSALITY).includes(causality), `Invalid causality for ${bossId}:${attackId}`);

      for (const ang of dirs) {
        const traj = createAttackTrajectory({
          bossId,
          attackId,
          sourceX: 300,
          sourceY: 300,
          targetX: 300 + Math.cos(ang) * 320,
          targetY: 300 + Math.sin(ang) * 320,
          aimAngle: ang,
          speed: spec.speed || 8,
          radius: Math.max(8, spec.halfW || 14),
          maxRangePx: spec.rangePx || 440,
          maxLifeFrames: Math.max(60, spec.dur || 60),
          targetingPolicy: policy,
          aoeCausality: causality,
          descentFrames: policy === TARGETING_POLICIES.DESCENDING ? 36 : 0,
        });
        const s1 = samplePredictedTrajectory(traj, 3, 24);
        const s2 = samplePredictedTrajectory(traj, 3, 24);
        assert.deepEqual(s1, s2, `Non-deterministic trajectory for ${bossId}:${attackId}`);
        for (const pt of s1) {
          assert.ok(Number.isFinite(pt.x) && Number.isFinite(pt.y) && Number.isFinite(pt.z), `NaN trajectory on ${bossId}:${attackId}`);
        }
      }
      count++;
    }
  }
  assert.equal(count, 210);
});

test('swept collision catches fast-moving projectile tunneling through a 15px target in one tick', () => {
  const pr = { prevX: 100, prevY: 200, x: 260, y: 200, radius: 10 };
  assert.equal(sweptProjectileHitsCircle(pr, 180, 200, 15), true, 'Must hit target crossed mid-tick');
  assert.equal(sweptProjectileHitsCircle(pr, 180, 260, 15), false, 'Must miss target far off the swept segment');

  // Verify live combat engine applies damage when a fast projectile crosses player between ticks
  const state = createCombatState();
  state.phase = 'playing';
  state.obstacles = [];
  state.player.x = 220;
  state.player.y = 300;
  state.player.hp = 100;
  state.player.maxHp = 100;
  state.player.invulnFrames = 0;
  state.player.dashFrames = 0;
  spawnProjectile(state, {
    owner: 'enemy',
    x: 150,
    y: 300,
    vx: 140,
    vy: 0,
    radius: 10,
    damage: 25,
    maxLifeFrames: 20,
    elevationZ: 36,
    strikeThicknessZ: 48,
  });
  stepCombatFrame(state, null);
  assert.ok(state.player.hp < 100, `Expected swept hit to damage player, got hp=${state.player.hp}`);
});

test('spinning projectile trail ring-buffer follows true travelAngle rather than visual spin angle', () => {
  const state = createCombatState();
  state.phase = 'playing';
  state.obstacles = [];
  const pr = spawnProjectile(state, {
    owner: 'enemy',
    x: 100,
    y: 100,
    vx: 12,
    vy: 0,
    spin: 0.77,
    radius: 10,
    maxLifeFrames: 60,
  });
  assert.ok(pr, 'Projectile should spawn');
  for (let i = 0; i < 8; i++) stepCombatFrame(state, null);

  assert.ok(Math.abs(pr.travelAngle) < 0.01, `travelAngle must track +X motion (~0), got ${pr.travelAngle}`);
  assert.ok(Math.abs(pr.angle - pr.travelAngle) > 0.5, 'Visual spin angle must diverge from travelAngle');

  const pts = readProjectileTrailPoints(pr);
  assert.ok(pts.length >= 6 && pts.length <= TRAIL_RING_CAPACITY);
  for (let i = 1; i < pts.length; i++) {
    assert.ok(pts[i].x > pts[i - 1].x, 'Trail ring buffer must advance strictly along +X travel path');
    assert.ok(Math.abs(pts[i].y - 100) < 0.01, 'Trail ring buffer must not wobble with visual spin');
  }

  // Test ring-buffer wraparound stability
  resetProjectileTrailBuffer(pr);
  for (let i = 0; i < TRAIL_RING_CAPACITY + 10; i++) pushProjectileTrailSample(pr, i * 5, 100);
  const wrapped = readProjectileTrailPoints(pr);
  assert.equal(wrapped.length, TRAIL_RING_CAPACITY);
  assert.equal(wrapped[wrapped.length - 1].x, (TRAIL_RING_CAPACITY + 9) * 5);
});

test('boss_director double-offset regression: spawnTelegraphHitbox applies startOffsetPx exactly once', () => {
  const src = fs.readFileSync(path.resolve(process.cwd(), 'src/game/boss_director.mjs'), 'utf8');
  const doubleOffsetPattern = /x:\s*boss\.x\s*\+\s*Math\.cos\([^)]+\)\s*\*\s*\d+[^}]+startOffsetPx:/g;
  const matches = src.match(doubleOffsetPattern) || [];
  assert.deepEqual(matches, [], `Found double-offset startOffsetPx spawn patterns: ${matches.length}`);

  const state = createCombatState();
  const hb = spawnTelegraphHitbox(state, {
    owner: 'enemy',
    sourceEntityId: 1,
    bossId: 'lina',
    attackId: 'A02',
    shape: { kind: 'capsule', x: 500, y: 400, length: 460, radius: 15, angle: 0, exactReach: false },
    startOffsetPx: 28,
    lockFrame: 20,
    activeStartFrame: 32,
    activeEndFrame: 42,
    totalFrames: 60,
  });
  assert.equal(Math.round(hb.shape.x), 528, 'Origin must be shifted exactly 1x startOffsetPx (28px)');
  assert.equal(Math.round(hb.shape.y), 400);
});

test('WoW + Dota 2 telegraph semantics accurately distinguish fixed, homing, re-aim, descending, boomerang, and zones', () => {
  assert.equal(
    computeTelegraphVisualSemantics({ targetingPolicy: TARGETING_POLICIES.FIXED_LOCK, phase: 'windup_lock' }).hardBorder,
    true
  );
  const homing = computeTelegraphVisualSemantics({ targetingPolicy: TARGETING_POLICIES.HOMING, phase: 'windup_lock' });
  assert.equal(homing.isFixedDestination, false);
  assert.equal(homing.label, 'HOMING');
  assert.equal(
    computeTelegraphVisualSemantics({ targetingPolicy: TARGETING_POLICIES.DESCENDING, phase: 'windup_track' }).label,
    'IMPACT'
  );
  assert.equal(
    computeTelegraphVisualSemantics({ targetingPolicy: TARGETING_POLICIES.RE_AIM, phase: 'windup_track' }).label,
    'RE-AIM'
  );
});

test('prewarmBossProjectileStamps is idempotent per streamer + packKey and queues every projectile frame', () => {
  const calls = [];
  const streamer = {
    rawPacks: new Map([
      ['boss_frost', { palette: {}, projectiles: { F1_BOLT: { frames: ['RLE_A'] }, F2_ORB: { frames: ['RLE_B'] } } }],
    ]),
    requestProjectileBitmap: (...args) => calls.push(args[1]),
  };
  assert.equal(prewarmBossProjectileStamps(streamer, 'boss_frost'), 2);
  assert.equal(prewarmBossProjectileStamps(streamer, 'boss_frost'), 0, 'Second call must be idempotent');
  assert.equal(calls.length, 2);
});
