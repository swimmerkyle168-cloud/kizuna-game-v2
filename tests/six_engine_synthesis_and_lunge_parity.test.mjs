import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import {
  MOD_STATE_FLAGS,
  createModifierPool,
  registerModifierDef,
  applyModifier,
  stepModifierPool,
  evaluateOwnerModifiers,
  hasModifierState,
  dispatchModifierTakeDamage,
  computeModifierPoolHash,
  ABILITY_TAGS,
  EFFECT_NODE_TYPES,
  buildTagMask,
  computeTaggedAbilityStats,
  createEffectRuntime,
  executeEffectNode,
  stepEffectRuntime,
} from '../src/engine/index.mjs';
import { createCombatState, applyCombatModifier, applyDamageToPlayer, stepCombatFrame } from '../src/game/combat_engine.mjs';
import { createSeededRng } from '../src/game/contracts.mjs';
import { computeLightRadiusStat, resolveTreasureClassDrop } from '../src/game/loot_economy.mjs';
import { createTriggerRuntimeState, stepKmapTriggers } from '../src/game/trigger_engine.mjs';
import { normalizeKmap, KMAP_TRIGGER_ACTIONS, KMAP_TRIGGER_EVENTS } from '../src/shared/kmap_schema.mjs';
import { buildAuthoritativeAttackEnvelope } from '../src/game/attack_spatial_contract.mjs';

test('1. Pure engine boundary: modifier_stack & tag_effect_tree stay 100% game-agnostic', () => {
  for (const file of ['src/engine/modifier_stack.mjs', 'src/engine/tag_effect_tree.mjs']) {
    const src = fs.readFileSync(file, 'utf8');
    assert.equal(/\/(game|shared|forge)\//.test(src), false, `${file} must not import game/shared/forge`);
    assert.equal(/kizuna/i.test(src), false, `${file} must contain zero KIZUNA identifiers`);
  }
});

test('2. Source 2 / Dota 2 Modifier Stack lifecycle, priority flags, and deterministic hash', () => {
  const pool = createModifierPool(64);
  const log = [];

  registerModifierDef(pool, {
    id: 'burn',
    intervalFrames: 10,
    durationFrames: 25,
    onCreated: () => log.push('created'),
    onIntervalThink: () => log.push('think'),
    onDestroy: () => log.push('destroy'),
  });
  registerModifierDef(pool, {
    id: 'aegis',
    stateMask: MOD_STATE_FLAGS.INVULNERABLE,
    durationFrames: 20,
    onTakeDamage: (_s, _o, dmg) => dmg * 0.5,
  });
  registerModifierDef(pool, { id: 'stun', stateMask: MOD_STATE_FLAGS.STUNNED, durationFrames: 30 });
  registerModifierDef(pool, { id: 'root', stateMask: MOD_STATE_FLAGS.ROOTED, durationFrames: 30 });
  registerModifierDef(pool, { id: 'unstoppable', stateMask: MOD_STATE_FLAGS.UNSTOPPABLE, durationFrames: 30 });

  applyModifier(pool, 7, 'burn');
  applyModifier(pool, 7, 'stun');
  applyModifier(pool, 7, 'root');
  assert.equal(hasModifierState(pool, 7, MOD_STATE_FLAGS.STUNNED), true);
  assert.equal(hasModifierState(pool, 7, MOD_STATE_FLAGS.ROOTED), true);

  // UNSTOPPABLE suppresses STUNNED and ROOTED
  applyModifier(pool, 7, 'unstoppable');
  assert.equal(hasModifierState(pool, 7, MOD_STATE_FLAGS.STUNNED), false);
  assert.equal(hasModifierState(pool, 7, MOD_STATE_FLAGS.ROOTED), false);

  // INVULNERABLE blocks all damage via dispatchModifierTakeDamage
  applyModifier(pool, 7, 'aegis');
  const dmgRes = dispatchModifierTakeDamage(pool, 7, 100);
  assert.equal(dmgRes.blocked, true);
  assert.equal(dmgRes.outDamage, 0);

  const hashA = computeModifierPoolHash(pool);
  assert.ok(hashA !== 0);
  assert.equal(computeModifierPoolHash(pool), hashA);

  // Step 25 frames -> two interval thinks (10, 20) + expire at 25
  for (let i = 0; i < 25; i++) stepModifierPool(pool, 1);
  assert.deepEqual(log, ['created', 'think', 'think', 'destroy']);
});

test('3. PoE 1 Tag Algebra & StarCraft II Effect-Tree / Actor separation', () => {
  const fireSlam = {
    tags: ['MELEE', 'AOE', 'FIRE', 'SLAM'],
    baseDamage: 100,
    radius: 100,
    durationFrames: 60,
  };
  const mods = [
    { requiredTags: ['FIRE'], incDamagePct: 50 },
    { requiredTags: ['AOE'], incAoePct: 44, moreDamagePct: 20 },
    { requiredTags: ['PROJECTILE'], incDamagePct: 999 }, // must NOT apply!
  ];
  const stats = computeTaggedAbilityStats(fireSlam, mods, {});
  assert.equal(stats.finalDamage, 180, '100 * (1+0.50) * 1.20 = 180');
  assert.equal(Math.round(stats.radius), 120, '100 * sqrt(1.44) = 120');
  assert.equal(stats.tagMask, buildTagMask(['MELEE', 'AOE', 'FIRE', 'SLAM']));

  // SC2 Effect-Tree: CreatePersistent -> SearchArea -> Damage + ApplyBehavior decoupled from Actor cue
  const rt = createEffectRuntime(16);
  const cues = [];
  const hits = [];
  const behaviors = [];
  const targets = [
    { id: 1, x: 100, y: 100, radius: 16, hp: 500, dead: false },
    { id: 2, x: 400, y: 400, radius: 16, hp: 500, dead: false },
  ];
  const hooks = {
    onActorCue: (c) => cues.push(c.cueId),
    onApplyDamage: (t, amt) => hits.push({ id: t.id, amt }),
    onApplyBehavior: (t, id) => behaviors.push({ id: t.id, mod: id }),
  };
  const tree = {
    type: EFFECT_NODE_TYPES.CREATE_PERSISTENT,
    pulseCount: 2,
    periodFrames: 5,
    actorCue: 'fx_quake_start',
    periodicEffect: {
      type: EFFECT_NODE_TYPES.SEARCH_AREA,
      radius: 80,
      effect: {
        type: EFFECT_NODE_TYPES.SET,
        effects: [
          { type: EFFECT_NODE_TYPES.DAMAGE, amount: 50, tagMask: ABILITY_TAGS.FIRE | ABILITY_TAGS.AOE, impactCue: 'fx_hit_ember' },
          { type: EFFECT_NODE_TYPES.APPLY_BEHAVIOR, behaviorId: 'burn', durationFrames: 60 },
        ],
      },
    },
  };
  executeEffectNode(rt, tree, 100, 100, 99, targets, hooks, mods);
  for (let i = 0; i < 10; i++) stepEffectRuntime(rt, targets, hooks, mods);
  assert.equal(hits.length, 2, 'Two periodic pulses must hit only target 1');
  assert.equal(hits[0].amt, 90, '50 * 1.5 * 1.2 = 90 scaled damage');
  assert.equal(behaviors.length, 2);
  assert.ok(cues.includes('fx_quake_start') && cues.includes('fx_hit_ember'));
});

test('4. Hammer Entity I/O & WC3 Campaign Cinematic Triggers', () => {
  assert.ok(KMAP_TRIGGER_EVENTS.includes('ON_DEFEATED'));
  for (const act of ['PLAY_ANIM', 'SET_LIGHT', 'OPEN_GATE', 'PLAY_CUTSCENE', 'SET_CAMERA_BOUNDS', 'APPLY_MODIFIER']) {
    assert.ok(KMAP_TRIGGER_ACTIONS.includes(act), `Schema must support ${act}`);
  }
  const kmap = normalizeKmap({
    id: 'hammer_wc3_test',
    triggers: [
      {
        id: 't_defeat_open',
        enabled: true,
        oneShot: true,
        event: { type: 'ON_DEFEATED', params: { unitFilter: 'boss' } },
        actions: [
          { type: 'OPEN_GATE', params: { gateId: 'sanctum_north' } },
          { type: 'SET_LIGHT', params: { lightId: 'portal', colorHex: '#38bdf8', lightIntensity: 1.5, lightRadius: 320 } },
          { type: 'PLAY_CUTSCENE', params: { cutsceneId: 'victory_beat', speakerName: 'Jamina', dialogueText: 'The seal opens.', durationSec: 2.0 } },
        ],
      },
    ],
  });
  const state = createCombatState({ kmap });
  state.enemies.push({ id: 42, isBoss: true, hp: 0, maxHp: 100, dead: true, x: 500, y: 500 });
  const fired = stepKmapTriggers(state, state.triggerRuntime, 1 / 60, {});
  assert.equal(fired, 1);
  assert.equal(state.openedGates.sanctum_north, true);
  assert.equal(state.lightingOverrides.portal.colorHex, '#38bdf8');
  assert.equal(state.cinematicMode.active, true);
  assert.equal(state.cinematicMode.letterbox, true);
  assert.equal(state.cinematicMode.speakerName, 'Jamina');
});

test('5. Diablo II Light Radius & deterministic Treasure Class drop cascade', () => {
  const shallow = computeLightRadiusStat({ weapon: { rarity: 'Mythic', element: 'fire', lightRadius: 40 } }, 1);
  const deep = computeLightRadiusStat({ weapon: { rarity: 'Mythic', element: 'fire', lightRadius: 40 } }, 12);
  assert.ok(shallow.effectiveRadiusPx > deep.effectiveRadiusPx, 'Deeper floors must dim light radius');
  assert.ok(deep.ambientDimFactor < shallow.ambientDimFactor);

  const r1 = createSeededRng(1337);
  const r2 = createSeededRng(1337);
  const d1 = resolveTreasureClassDrop('TC_BOSS_ACT1', 5, 50, r1);
  const d2 = resolveTreasureClassDrop('TC_BOSS_ACT1', 5, 50, r2);
  assert.equal(d1.dropped, true);
  assert.equal(d1.tier, d2.tier);
  assert.equal(d1.item?.id, d2.item?.id, 'Seeded Treasure Class drops must be deterministic');
});

test('6. Ronin A01 lunge corridor parity (zero dead gap, followCaster: true)', () => {
  const ox = 400;
  const oy = 360;
  const envWindup = buildAuthoritativeAttackEnvelope({ bossId: 'ronin', attackId: 'A01', originX: ox, originY: oy, aimAngle: 0, frameIdx: 3, totalFrames: 16, scale: 1.0 });
  assert.equal(envWindup.roninA01.corridor.followCaster, true);
  assert.equal(envWindup.roninA01.corridor.origin.x, ox, 'Windup corridor must start directly at Ronin origin with zero dead gap');
  assert.equal(envWindup.roninA01.corridor.origin.y, oy);

  const envActive = buildAuthoritativeAttackEnvelope({ bossId: 'ronin', attackId: 'A01', originX: ox, originY: oy, aimAngle: 0, frameIdx: 7, totalFrames: 16, scale: 1.0 });
  assert.equal(envActive.roninA01.corridor.origin.x, envActive.roninA01.bossRoot.x, 'Active lunge corridor must start directly at Ronin live body anchor');
  assert.equal(envActive.roninA01.corridor.origin.y, envActive.roninA01.bossRoot.y);
});

test('7. Combat Engine modifier integration blocks damage under invulnerable & ticks cleanly', () => {
  const state = createCombatState();
  const startHp = state.player.hp;
  applyCombatModifier(state, 0, 'invulnerable', 30);
  const blockedDmg = applyDamageToPlayer(state, 50, 100, 100);
  assert.equal(blockedDmg, 0);
  assert.equal(state.player.hp, startHp);
  stepCombatFrame(state, null, []);
  assert.equal(state.modifierPool.activeCount, 1);
});

test('8. Title scene moon removes binary GI_BLOCK cutout & preserves hygiene rules', () => {
  const titleSrc = fs.readFileSync('src/game/title_citadel_scene.mjs', 'utf8');
  assert.equal(titleSrc.includes('edgeGi = GI_BLOCK'), false, 'Moon must use smooth cratered density ramp, not solid GI_BLOCK');
  assert.equal(titleSrc.includes('floorSpill'), true);
  assert.equal(/\.shadowBlur\s*=/.test(titleSrc), false);
  assert.equal(/\.filter\s*=/.test(titleSrc), false);
});
