import test from 'node:test';
import assert from 'node:assert/strict';

import { ENGINE_CONSTANTS, KIRBY_8_DROP_SKILLS, getArenaDimensionsForWave } from '../src/game/contracts.mjs';
import { COMBAT_COLLISION_LAYERS } from '../src/game/attack_spatial_contract.mjs';
import { resolveHdProjectileDescriptor, drawHdAsciiProjectile, HD_ELEMENT_RAMPS } from '../src/game/hd_ascii_vfx_engine.mjs';
import {
  PLAYER_CUSTOMIZATION_OPTIONS,
  sanitizeCharacterProfile,
  randomizeCharacterProfile,
} from '../src/game/save_codex.mjs';
import { buildAppearanceCacheKey } from '../src/game/live_hero_ascii_baker.mjs';
import {
  generateBiomeObstacles,
  resolveCircleObstacleCollisions,
  projectileHitsObstacle,
} from '../src/game/terrain_arena_system.mjs';
import { createCombatState, stepCombatFrame, evaluateHitAndGraze } from '../src/game/combat_engine.mjs';
import { createDirectorState, spawnWaveEncounter } from '../src/game/boss_director.mjs';

test('Gate 0: Complete graze removal — strictly 0.85 inner hurtbox only', () => {
  assert.equal(COMBAT_COLLISION_LAYERS.GRAZE_REGION, undefined);
  assert.equal(ENGINE_CONSTANTS.HITBOX_FORGIVENESS_SCALE, 0.85);
  assert.equal(evaluateHitAndGraze(125, 100, 10, { kind: 'circle', x: 100, y: 100, radius: 20 }), 'hit');
  assert.equal(evaluateHitAndGraze(129.5, 100, 10, { kind: 'circle', x: 100, y: 100, radius: 20 }), 'miss');
});

test('Gate 2: HD-ASCII 3D projectile engine resolves distinct sculpted archetypes for all 8 Drop Skills and Kirby fusions', () => {
  const seenArchetypes = new Set();
  for (const sk of KIRBY_8_DROP_SKILLS) {
    const spec = resolveHdProjectileDescriptor({
      owner: 'player',
      isDropSkill: true,
      dropComboKey: sk.id,
      element: sk.element,
      radius: 14,
    });
    assert.ok(spec.archetype, `Drop skill ${sk.id} must resolve a 3D archetype`);
    assert.ok(HD_ELEMENT_RAMPS[spec.element], `Drop skill ${sk.id} must resolve a 5-stop color ramp`);
    seenArchetypes.add(spec.archetype);
  }
  assert.ok(seenArchetypes.size >= 7, `Expected >= 7 distinct 3D archetypes across 8 drop skills, got ${seenArchetypes.size}`);

  const fusionSpec = resolveHdProjectileDescriptor({
    owner: 'player',
    isDropSkill: true,
    dropComboKey: 'FIRE+ICE',
    element: 'fire',
    secondaryAura: 'ice',
    radius: 18,
  });
  assert.ok(fusionSpec.secondaryElement, 'Dual-element Kirby fusion must include secondary rim element');

  let drewOps = 0;
  const mockCtx = {
    save() {}, restore() {}, translate() {}, rotate() {}, beginPath() {}, ellipse() {}, fill() { drewOps++; },
    fillText() { drewOps++; }, fillRect() { drewOps++; },
    set fillStyle(_) {}, set globalAlpha(_) {}, set font(_) {}, set textAlign(_) {}, set textBaseline(_) {},
  };
  const ok = drawHdAsciiProjectile(mockCtx, {
    owner: 'player', isDropSkill: true, dropComboKey: 'FIRE+ICE', element: 'fire', secondaryAura: 'ice',
    x: 400, y: 300, vx: 7, vy: 0, radius: 16, angle: 0,
  }, 12);
  assert.equal(ok, true);
  assert.ok(drewOps > 0);
});

test('Gate 3: Expanded live Character Creation options (0-stat outfits) generate unique live ASCII cache keys', () => {
  assert.ok(PLAYER_CUSTOMIZATION_OPTIONS.bodyType.length >= 6);
  assert.ok(PLAYER_CUSTOMIZATION_OPTIONS.skinTone.length >= 10);
  assert.ok(PLAYER_CUSTOMIZATION_OPTIONS.torso.length >= 8);
  assert.ok(PLAYER_CUSTOMIZATION_OPTIONS.headgear.length >= 6);
  assert.ok(PLAYER_CUSTOMIZATION_OPTIONS.hair.length >= 15);
  assert.ok(PLAYER_CUSTOMIZATION_OPTIONS.hairColor.length >= 10);

  // Confirm all cosmetic starter outfits carry zero combat stats
  for (const outfit of PLAYER_CUSTOMIZATION_OPTIONS.torso) {
    assert.equal(outfit.stats, undefined);
    assert.equal(outfit.armor, undefined);
    assert.equal(outfit.damage, undefined);
  }

  const a = sanitizeCharacterProfile({ appearance: { bodyType: 'broad', skinTone: 'deep_umber', torso: 'obsidian_plate', headgear: 'iron_browguard', hairColor: 'crimson_ember' } }, 'sev');
  const b = sanitizeCharacterProfile({ appearance: { bodyType: 'lithe', skinTone: 'porcelain', torso: 'ash_monk_robes', headgear: 'gold_circlet', hairColor: 'ash_silver' } }, 'sev');
  const keyA = buildAppearanceCacheKey('sev', a.appearance, 'S');
  const keyB = buildAppearanceCacheKey('sev', b.appearance, 'S');
  assert.notEqual(keyA, keyB, 'Distinct customization options must invalidate & bake separate live ASCII hero sprites');

  const rand = randomizeCharacterProfile({ heroBase: 'sev' }, () => 0.42);
  assert.ok(PLAYER_CUSTOMIZATION_OPTIONS.bodyType.some((t) => t.id === rand.appearance.bodyType));
  assert.ok(PLAYER_CUSTOMIZATION_OPTIONS.torso.some((o) => o.id === rand.appearance.torso));
});

test('Gate 4: 4-5x scrolling dungeon scale (2880x1920), sculpted kiting pillars, obstacle sliding, and camera tracking', () => {
  const oldArea = 1280 * 760;
  const newArea = ENGINE_CONSTANTS.ARENA_W * ENGINE_CONSTANTS.ARENA_H;
  assert.equal(ENGINE_CONSTANTS.VIEWPORT_W, 1280);
  assert.equal(ENGINE_CONSTANTS.VIEWPORT_H, 760);
  assert.equal(ENGINE_CONSTANTS.ARENA_W, 2880);
  assert.equal(ENGINE_CONSTANTS.ARENA_H, 1920);
  assert.ok(newArea / oldArea >= 4.5, `Expected >= 4.5x arena area expansion, got ${(newArea / oldArea).toFixed(2)}x`);

  const rot2 = getArenaDimensionsForWave(16);
  assert.ok(rot2.width > ENGINE_CONSTANTS.ARENA_W && rot2.height > ENGINE_CONSTANTS.ARENA_H);

  const obstacles = generateBiomeObstacles('obsidian_courtyard', ENGINE_CONSTANTS.ARENA_W, ENGINE_CONSTANTS.ARENA_H, 1);
  assert.equal(obstacles.length, 12);

  // Verify central courtyard around (1440, 960) is completely clear (>= 360px) for clean spawns
  const cx = ENGINE_CONSTANTS.ARENA_W * 0.5;
  const cy = ENGINE_CONSTANTS.ARENA_H * 0.5;
  for (const ob of obstacles) {
    assert.ok(Math.hypot(ob.x - cx, ob.y - cy) >= 360, `Obstacle ${ob.id} too close to center spawn`);
  }

  // Verify smooth circle-vs-obstacle collision pushout
  const ent = { x: obstacles[0].x + 5, y: obstacles[0].y };
  const pushed = resolveCircleObstacleCollisions(ent, obstacles, 16);
  assert.equal(pushed, true);
  assert.ok(Math.hypot(ent.x - obstacles[0].x, ent.y - obstacles[0].y) >= obstacles[0].radius + 15.9);

  // Verify solid projectile blocked while high-pierce beam passes through
  assert.ok(projectileHitsObstacle({ x: obstacles[0].x, y: obstacles[0].y, radius: 10, pierceLeft: 0 }, obstacles));
  assert.equal(projectileHitsObstacle({ x: obstacles[0].x, y: obstacles[0].y, radius: 10, pierceLeft: 4 }, obstacles), null);

  // Verify wave spawn + camera smoothly follows player movement across the 4-5x dungeon
  const state = createCombatState({ seed: 7 });
  const director = createDirectorState({ seed: 7 });
  spawnWaveEncounter(state, director, 1);
  assert.equal(state.obstacles.length, 12);
  const camStartX = state.camera.x;
  state.input.right = true;
  state.input.useCursorAim = false;
  for (let i = 0; i < 45; i++) stepCombatFrame(state);
  assert.ok(state.camera.x > camStartX + 40, 'Camera must smoothly track Happi moving right across scrolling dungeon');
  assert.ok(state.camera.x >= 0 && state.camera.x <= state.arenaW - state.viewW, 'Camera X must stay clamped in world bounds');
  assert.ok(state.camera.y >= 0 && state.camera.y <= state.arenaH - state.viewH, 'Camera Y must stay clamped in world bounds');
});
