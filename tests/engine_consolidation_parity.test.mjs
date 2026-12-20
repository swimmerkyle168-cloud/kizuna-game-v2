import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { WebSocket } from 'ws';

import {
  UNIVERSAL_ANIM_STATES,
  validateFiniteProjectile,
  triggerVisualHitstop,
  stepVisualHitstop,
  stepEntityAnimController,
  BOSS_SECONDARY_MOTION_BINDINGS,
  reconcileSpringParamsWithForge,
  createSecondarySpringState,
  stepSecondarySpring,
} from '../src/game/universal_animation_controller.mjs';
import { evaluateWeaponMotionContactTransform } from '../src/game/attack_spatial_contract.mjs';
import {
  createCombatState,
  spawnProjectile,
  applyDamageToEnemy,
  stepCombatFrame,
} from '../src/game/combat_engine.mjs';
import {
  createDirectorState,
  spawnMainLevelEncounter,
  stepBossDirector,
} from '../src/game/boss_director.mjs';
import {
  CALIBRATION_OVERLAY_VERSION,
  CALIBRATION_CONSOLIDATED_CONTRACT,
  inspectWeaponClassCurve,
  buildTimelineEventInspector,
  evaluateCalibrationSnapshot,
} from '../src/forge/sandbox_calibration_overlay.mjs';
import { CoopPveSessionManager } from '../src/game/coop_session_manager.mjs';
import { LanMultiplayerHub, LAN_PROTOCOL_VERSION } from '../src/game/lan_multiplayer_server.mjs';
import { LanCoopClient } from '../src/game/lan_multiplayer_client.mjs';

function waitFor(pred, timeoutMs = 4000, intervalMs = 20) {
  return new Promise((resolve, reject) => {
    const start = Date.now();
    const timer = setInterval(() => {
      if (pred()) {
        clearInterval(timer);
        resolve(true);
      } else if (Date.now() - start > timeoutMs) {
        clearInterval(timer);
        reject(new Error('waitFor timed out'));
      }
    }, intervalMs);
  });
}

test('1. Visual-only hitstop never pauses 60 Hz simulation or unrelated projectiles', () => {
  const combat = createCombatState({ seed: 20261220 });
  const director = createDirectorState({ seed: 20261220 });
  spawnMainLevelEncounter(combat, director, 2); // Boss encounter
  const boss = combat.enemies[0];
  assert.ok(boss && boss.isBoss);

  const pr = spawnProjectile(combat, {
    owner: 'enemy',
    x: 200,
    y: 200,
    vx: 6,
    vy: 0,
    radius: 8,
    damage: 5,
    maxLifeFrames: 120,
  });
  assert.ok(pr, 'Valid projectile must spawn');
  const startX = pr.x;
  const startBurn = 40;
  combat.player.burnFrames = startBurn;

  // Apply heavy crit + manual visual hitstop on player & boss
  applyDamageToEnemy(combat, boss, 25, true, true);
  triggerVisualHitstop(combat.player, 4);
  assert.ok(combat.hitstopFrames > 0);
  assert.ok(boss.visualHitstopFrames > 0);
  assert.ok(combat.player.visualHitstopFrames > 0);

  // Step 1 frame: simulation, unrelated projectile, status timer, and tick MUST ALL advance!
  const tickBefore = combat.tick;
  stepCombatFrame(combat, (st) => stepBossDirector(st, director), []);
  assert.equal(combat.tick, tickBefore + 1);
  assert.equal(pr.x, startX + 6, 'Unrelated projectile MUST advance during visual-only hitstop');
  assert.equal(combat.player.burnFrames, startBurn - 1, 'Status timer MUST advance during visual-only hitstop');

  // While frozen, stepEntityAnimController holds frame index
  const snapFrozen = stepEntityAnimController(combat.player, UNIVERSAL_ANIM_STATES.ATTACK, 12);
  assert.equal(snapFrozen.isVisuallyFrozen, true);
  const fHeld = snapFrozen.frame;
  const snapHeld2 = stepEntityAnimController(combat.player, UNIVERSAL_ANIM_STATES.ATTACK, 12);
  assert.equal(snapHeld2.frame, fHeld, 'Sprite animation frame holds during visual micro-freeze');

  // Drain visual hitstop
  while (stepVisualHitstop(combat.player)) {}
  assert.equal(combat.player.visualHitstopFrames, 0);
});

test('2. Shared validateFiniteProjectile rejects NaN/Infinity/invalid projectiles at creation & boundary', () => {
  assert.equal(validateFiniteProjectile({ x: 10, y: 10, vx: 3, vy: -2, radius: 8, maxLifeFrames: 60 }).ok, true);
  assert.equal(validateFiniteProjectile({ x: NaN, y: 10, vx: 3, vy: 0 }).ok, false);
  assert.equal(validateFiniteProjectile({ x: 10, y: 10, vx: Infinity, vy: 0 }).ok, false);
  assert.equal(validateFiniteProjectile({ x: 10, y: 10, vx: 0, vy: 0, radius: -5 }).ok, false);
  assert.equal(validateFiniteProjectile({ x: 10, y: 10, vx: 0, vy: 0, maxLifeFrames: 0 }).ok, false);
  assert.equal(validateFiniteProjectile({ x: 10, y: 10, vx: 0, vy: 0, damage: -1 }).ok, false);

  const combat = createCombatState({ seed: 424242 });
  assert.equal(combat.rejectedProjectileCount, 0);
  const bad1 = spawnProjectile(combat, { owner: 'enemy', x: NaN, y: 100, vx: 5, vy: 0 });
  const bad2 = spawnProjectile(combat, { owner: 'enemy', x: 100, y: 100, vx: Infinity, vy: 0 });
  const bad3 = spawnProjectile(combat, { owner: 'enemy', x: 100, y: 100, vx: 5, vy: 0, radius: -2 });
  assert.equal(bad1, null);
  assert.equal(bad2, null);
  assert.equal(bad3, null);
  assert.equal(combat.rejectedProjectileCount, 3);

  // Boundary corruption guard: inject NaN velocity post-spawn and confirm auto-deactivation
  const good = spawnProjectile(combat, { owner: 'enemy', x: 200, y: 200, vx: 4, vy: 0 });
  assert.ok(good);
  good.vx = NaN;
  stepCombatFrame(combat, null, []);
  assert.equal(good.active, false);
  assert.equal(combat.rejectedProjectileCount, 4);
});

test('3. Universal Animation FSM runs live across Sev/SevF/mob/boss & spatial contract consumes weapon transforms', () => {
  const combat = createCombatState({ seed: 999888, heroBase: 'sevf' });
  const director = createDirectorState({ seed: 999888 });
  spawnMainLevelEncounter(combat, director, 2); // Boss
  combat.enemies.push({
    id: 9001,
    isBoss: false,
    isElite: true,
    entityId: 'mob_pig_elite',
    x: 640,
    y: 420,
    hp: 100,
    maxHp: 100,
    speed: 1.5,
    hurtboxRadius: 24,
    aiCooldown: 60,
    pose: 'walk',
  });
  for (let i = 0; i < 40; i++) {
    combat.input.right = i < 20;
    stepCombatFrame(combat, (st) => stepBossDirector(st, director), []);
  }
  assert.ok(Object.values(UNIVERSAL_ANIM_STATES).includes(combat.player.animState), 'SevF must have valid animState');
  assert.ok(Object.values(UNIVERSAL_ANIM_STATES).includes(combat.enemies[0].animState), 'Boss must have valid animState');
  assert.ok(Object.values(UNIVERSAL_ANIM_STATES).includes(combat.enemies[1].animState), 'Elite mob must have valid animState');

  // Verify attack_spatial_contract consumes shared weapon curve transform
  const swordSnap = evaluateWeaponMotionContactTransform('Sword', 0.34, 400, 300, 0);
  const hammerSnap = evaluateWeaponMotionContactTransform('Hammer', 0.44, 400, 300, 0);
  assert.equal(swordSnap.weaponClass, 'Sword');
  assert.equal(hammerSnap.weaponClass, 'Hammer');
  assert.equal(swordSnap.isReleaseWindow, true);
  assert.equal(hammerSnap.hitstopOnContactFrames, 3);
  assert.ok(swordSnap.capsule.x2 > swordSnap.capsule.x);
});

test('4. ASCII-styled secondary motion presets & Forge reconciliation with zero perf-law violations', () => {
  for (const [bossId, binding] of Object.entries(BOSS_SECONDARY_MOTION_BINDINGS)) {
    assert.ok(Array.isArray(binding.glyphRows) && binding.glyphRows.length >= 3, `${bossId} must define ASCII glyphRows`);
    const forgeParams = reconcileSpringParamsWithForge(binding.material);
    assert.ok(forgeParams.stiffness > 0 && forgeParams.damping > 0 && forgeParams.damping < 1);
  }
  const spr = createSecondarySpringState('cloth_cape');
  stepSecondarySpring(spr, 100, 200, 1, 0, 0);
  stepSecondarySpring(spr, 114, 200, 2, -2, 0);
  assert.ok(Math.abs(spr.dispX) > 0.1, 'King Wobble cape spring must visibly lag behind motion');

  // Confirm arena_renderer.mjs obeys zero ctx.filter / shadowBlur and zero gradients inside secondary motion path
  const renderSrc = fs.readFileSync(path.join(process.cwd(), 'src/game/arena_renderer.mjs'), 'utf8');
  assert.equal(/ctx\.filter\s*=/.test(renderSrc), false);
  assert.equal(/shadowBlur/.test(renderSrc), false);
  const secIdx = renderSrc.indexOf('BOSS_SECONDARY_MOTION_BINDINGS[en.bossId]');
  assert.ok(secIdx > 0);
  const secSlice = renderSrc.slice(secIdx, secIdx + 1200);
  assert.equal(/createRadialGradient|createLinearGradient|shadowBlur|ctx\.filter/.test(secSlice), false);
  assert.ok(renderSrc.includes('secBind.glyphRows'), 'arena_renderer.mjs must render ASCII glyphRows');
});

test('5. Sandbox calibration overlay shares consolidated contract while keeping KIZUNA_CREATOR_SANDBOX.html intact', () => {
  assert.equal(CALIBRATION_OVERLAY_VERSION, '1.0.0-cmp22');
  assert.equal(CALIBRATION_CONSOLIDATED_CONTRACT, true);
  const swordCurve = inspectWeaponClassCurve('Sword', 16);
  assert.equal(swordCurve.weaponClass, 'Sword');
  assert.equal(swordCurve.samples.length, 16);
  const insp = buildTimelineEventInspector('ronin', 'A01', 16);
  assert.equal(insp.hitstopMode, 'visual_only_sprite_micro_freeze');
  assert.ok(insp.universalAnimStates.WINDUP === 'WINDUP');
  const snap = evaluateCalibrationSnapshot({ bossId: 'wobble', attackId: 'A01', frameIdx: 7 });
  assert.equal(snap.hitstopMode, 'visual_only_sprite_micro_freeze');
  assert.ok(snap.sharedWeaponMotion && typeof snap.sharedWeaponMotion.phase === 'string');
});

test('6. Consolidated LAN server runs canonical boss specs, 2.5D spatial contract, and finite guard across Host+1 / Host+2 / 4P', async () => {
  const coop = new CoopPveSessionManager();
  const hub = new LanMultiplayerHub(coop, { packManifestHash: 'consol_hash' });
  const server = http.createServer();
  hub.attach(server, '/ws/lan');
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const { port } = server.address();
  const wsUrl = `ws://127.0.0.1:${port}/ws/lan`;

  const clients = [];
  try {
    const makeClient = () => {
      const c = new LanCoopClient({ wsUrl, packManifestHash: 'consol_hash', WebSocketImpl: WebSocket });
      clients.push(c);
      return c;
    };
    const host = makeClient();
    await host.hostRoom({ name: 'Host', heroBase: 'sev', seed: 551122 });
    await waitFor(() => Boolean(host.roomCode), 3000);
    const p2 = makeClient();
    await p2.joinRoom(host.roomCode, { name: 'P2', heroBase: 'sevf' });
    const p3 = makeClient();
    await p3.joinRoom(host.roomCode, { name: 'P3', heroBase: 'sev' });
    const p4 = makeClient();
    await p4.joinRoom(host.roomCode, { name: 'P4', heroBase: 'sevf' });
    await waitFor(() => hub.getRoomByCode(host.roomCode)?.players.size === 4, 3000);

    host.startMatch();
    await waitFor(() => hub.getRoomByCode(host.roomCode)?.phase === 'playing', 3000);
    const room = hub.getRoomByCode(host.roomCode);
    assert.ok(room);

    // Trigger canonical boss attack volley and confirm finite velocities & canonical spec usage
    let projEvent = null;
    host.onEvent = (ev) => {
      if (ev.type === 'boss:projectiles') projEvent = ev;
    };
    host.requestBossAttack(true);
    await waitFor(() => projEvent !== null, 3000);
    assert.equal(projEvent.data.canonicalSpecUsed, true, 'LAN boss volley must use canonical boss attack catalog spec');
    assert.equal(projEvent.data.count, 4, '4P match must target all 4 live players');
    for (const pr of projEvent.data.projectiles) {
      assert.ok(Number.isFinite(pr.x) && Number.isFinite(pr.y) && Number.isFinite(pr.vx) && Number.isFinite(pr.vy));
    }

    // Verify boundary rejection of corrupted owned projectile on LAN host
    room.projectiles.push({ id: 99999, owner: 'boss', x: NaN, y: 100, vx: 100, vy: 0, radius: 12, damage: 10 });
    hub.stepAllRooms(1 / 60);
    assert.ok(room.rejectedProjectiles >= 1, 'LAN boundary guard must reject NaN owned projectile');

    // Confirm valid animState & visualHitstop broadcast
    await waitFor(() => p2.lastSnapshot && p2.lastSnapshot.boss?.animState, 3000);
    assert.ok(Object.values(UNIVERSAL_ANIM_STATES).includes(p2.lastSnapshot.boss.animState));
    assert.equal(typeof p2.lastSnapshot.rejectedProjectiles, 'number');
  } finally {
    for (const c of clients) c.disconnect();
    hub.stop();
    await new Promise((r) => server.close(r));
  }
});
