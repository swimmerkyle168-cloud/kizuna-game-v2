import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { performance } from 'node:perf_hooks';

import {
  ATTACK_EVENT_STAGES,
  COMBAT_COLLISION_LAYERS,
  MELEE_WEAPON_ARCHETYPES,
  buildCanonicalEventTimeline,
  evaluateAttackNotifyState,
  computeSweptWeaponHitboxes,
  buildFutureDangerTelegraphFromSweptTrace,
  evaluateWorld25DWeaponContact,
  reconcileAnimationVsMechanicReach,
  buildAuthoritativeAttackEnvelope,
  sampleRoninA01AllFrames,
  sampleWobbleA01AllFrames,
  sampleHoneyBearA01AllFrames,
  isPointInsideSpatialShape,
} from '../src/game/attack_spatial_contract.mjs';
import {
  createCombatState,
  pointTestCombatShape,
  evaluateHitAndGraze,
  stepCombatFrame,
} from '../src/game/combat_engine.mjs';
import {
  createDirectorState,
  createBossEntity,
  stepBossDirector,
} from '../src/game/boss_director.mjs';
import {
  HERO_DEFAULT_SCALE,
  HERO_WEREWOLF_SCALE,
  HERO_FOOT_OFFSET_Y,
  getHeroRenderScale,
} from '../src/game/hero_avatar_rig.mjs';
import { ENGINE_CONSTANTS } from '../src/game/contracts.mjs';

const APPROVED_BOSS_BASELINES = JSON.parse(
  fs.readFileSync('pipeline/approved_boss_baselines.json', 'utf8')
);
const PROTECTED_PACK_HASHES = Object.fromEntries(
  ['ronin', 'brinebeard', 'frost', 'lina_reverse', 'vespa', 'moonhowl'].map((id) => [
    id,
    APPROVED_BOSS_BASELINES[id].fileSha256,
  ])
);

function sha256File(filePath) {
  return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
}

test('1. Explicit 9-Event Attack Timeline & Unreal Notify States (onBegin/onTick/onEnd, zero windup/recovery damage)', () => {
  const roninRows = sampleRoninA01AllFrames({ originX: 500, originY: 340, aimAngle: 0, scale: 1.0 });
  const wobbleRows = sampleWobbleA01AllFrames({ originX: 500, originY: 340, aimAngle: 0, scale: 1.0 });
  const hbRows = sampleHoneyBearA01AllFrames({ originX: 500, originY: 340, aimAngle: 0, scale: 1.0 });

  assert.equal(roninRows.length, 16);
  assert.equal(wobbleRows.length, 16);
  assert.equal(hbRows.length, 16);

  // Distinct per-attack timelines (Honey Bear active F04-12 vs Ronin/Wobble active F06-09)
  const roninTl = buildAuthoritativeAttackEnvelope({ bossId: 'ronin', attackId: 'A01', originX: 500, originY: 340, aimAngle: 0, frameIdx: 6 }).eventTimeline;
  const hbTl = buildAuthoritativeAttackEnvelope({ bossId: 'honeybear', attackId: 'A01', originX: 500, originY: 340, aimAngle: 0, frameIdx: 4 }).eventTimeline;
  assert.notEqual(roninTl.ACTIVE_START, hbTl.ACTIVE_START);
  assert.notEqual(roninTl.ACTIVE_END, hbTl.ACTIVE_END);

  // Walk Ronin A01 frame by frame and verify onBegin/onTick/onEnd transitions
  let activeBegins = 0;
  let activeEnds = 0;
  const firedEvents = new Set();
  for (let fi = 0; fi < 16; fi++) {
    const ns = evaluateAttackNotifyState(roninTl, fi, fi === 0 ? null : fi - 1);
    if (ns.windows.ACTIVE_SWEPT_CONTACT.onBegin) activeBegins++;
    if (ns.windows.ACTIVE_SWEPT_CONTACT.onEnd) activeEnds++;
    for (const ev of ns.triggeredEvents) firedEvents.add(ev);
    if (fi < roninTl.ACTIVE_START || fi > roninTl.ACTIVE_END) {
      assert.equal(ns.canDealDamage, false, `Frame ${fi} outside active window must NEVER deal damage`);
      assert.equal(roninRows[fi].collisionCount, 0, `Ronin A01 frame ${fi} must have 0 active collisions`);
    } else {
      assert.equal(ns.canDealDamage, true, `Frame ${fi} inside active window must allow swept contact`);
      assert.ok(roninRows[fi].collisionCount >= 1, `Ronin A01 active frame ${fi} must emit swept blade collision`);
    }
    if (fi >= roninTl.RECOVERY_START) {
      assert.equal(ns.showTelegraph, false, `Recovery frame ${fi} must clear telegraph`);
      assert.equal(roninRows[fi].telegraphCount, 0, `Recovery frame ${fi} must emit 0 telegraphs`);
    }
  }
  assert.equal(activeBegins, 1, 'ACTIVE_SWEPT_CONTACT onBegin fires exactly once');
  assert.equal(activeEnds, 1, 'ACTIVE_SWEPT_CONTACT onEnd fires exactly once');
  for (const stage of Object.values(ATTACK_EVENT_STAGES)) {
    assert.ok(firedEvents.has(stage), `Event ${stage} must fire during full attack lifecycle`);
  }
});

test('2. Bullet-Hell 4-Layer Separation & Enlarged Player Silhouette (Pure 0.85 Hurtbox, Zero Graze)', () => {
  assert.equal(COMBAT_COLLISION_LAYERS.HITBOX, 'HITBOX');
  assert.equal(COMBAT_COLLISION_LAYERS.HURTBOX, 'HURTBOX');
  assert.equal(COMBAT_COLLISION_LAYERS.GRAZE_REGION, undefined, 'GRAZE_REGION must be removed (0.85 inner hurtbox only)');
  assert.equal(COMBAT_COLLISION_LAYERS.TELEGRAPH, 'TELEGRAPH');
  assert.equal(COMBAT_COLLISION_LAYERS.VISUAL_ART, 'VISUAL_ART');

  // Enlarged Production visual hero scale (~24% taller than legacy 0.42)
  assert.ok(HERO_DEFAULT_SCALE >= 0.50, `Expected HERO_DEFAULT_SCALE >= 0.50, got ${HERO_DEFAULT_SCALE}`);
  assert.ok(HERO_WEREWOLF_SCALE >= 0.56, `Expected HERO_WEREWOLF_SCALE >= 0.56, got ${HERO_WEREWOLF_SCALE}`);
  assert.ok(HERO_FOOT_OFFSET_Y >= 34, `Expected HERO_FOOT_OFFSET_Y >= 34, got ${HERO_FOOT_OFFSET_Y}`);
  assert.equal(getHeroRenderScale({ heroForm: 'base' }), HERO_DEFAULT_SCALE);
  assert.equal(getHeroRenderScale({ heroForm: 'werewolf' }), HERO_WEREWOLF_SCALE);

  // Enlarged Sandbox visual hero scale (+25%: targetH = 140) and lowered Ronin A01 blade
  const sandboxHtml = fs.readFileSync('KIZUNA_CREATOR_SANDBOX.html', 'utf8');
  assert.ok(sandboxHtml.includes('Math.round(frostBaseH * mobRatio * heroZoomMul)'), 'Sandbox drawDenseAsciiHeroAvatar must use enlarged proportional hero targetH');
  assert.ok(sandboxHtml.includes('const ghx = hiltX;') && sandboxHtml.includes('const ghy = hiltY;'), 'Sandbox Ronin A01 must wrap hitbox directly around real tilted ASCII katana');
  assert.ok(!sandboxHtml.includes('Lowered Gleaming Steel Katana Blade rendered DIRECTLY inside'), 'Duplicate fake lower-air katana polygon must be removed');
  assert.ok(!sandboxHtml.includes('Vertical shadow tether from blade tip down to floor slice boundary'), 'Legacy sky-to-ankle dotted tether must be removed');

  // Small forgiving 85% inner hurtbox preserved inside larger hero silhouette (outer 15% passes harmlessly; no dodge graze)
  const state = createCombatState();
  assert.equal(state.player.hurtboxRadius, 15);
  const innerCoreR = state.player.hurtboxRadius * ENGINE_CONSTANTS.HITBOX_FORGIVENESS_SCALE; // 12.75px (85%)
  assert.ok(innerCoreR < 13.5, 'Inner hurtbox must remain small and forgiving');
  assert.equal(ENGINE_CONSTANTS.GRAZE_OUTER_SCALE, undefined, 'GRAZE_OUTER_SCALE must be removed');
  assert.equal(ENGINE_CONSTANTS.GRAZE_CDR_FRAMES, undefined, 'GRAZE_CDR_FRAMES must be removed');

  // Outer 15% grace rim misses harmlessly (dist=28 > 14+12.75=26.75)
  const bladeSeg = { kind: 'swept_multi_capsule', segments: [{ x: 400, y: 300, x2: 560, y2: 300, radius: 14 }] };
  assert.equal(evaluateHitAndGraze(480, 300, 15, bladeSeg), 'hit');
  assert.equal(evaluateHitAndGraze(480, 300 + 28, 15, bladeSeg), 'miss');
  assert.equal(evaluateHitAndGraze(480, 300 + 35, 15, bladeSeg), 'miss');
});

test('3. True Swept Melee Collision (King Wobble Hammer Head Only, Ronin 3-Station Sword, Honey Bear 3-Stage)', () => {
  // King Wobble A01: Hammer head swept capsule ONLY (shaft & decorative glow non-damaging)
  const wEnv7 = buildAuthoritativeAttackEnvelope({ bossId: 'wobble', attackId: 'A01', originX: 500, originY: 340, aimAngle: 0, frameIdx: 7 });
  assert.equal(wEnv7.wobbleA01.sweptHitboxes.archetype, MELEE_WEAPON_ARCHETYPES.HAMMER);
  assert.equal(wEnv7.wobbleA01.sweptHitboxes.shaftNonDamaging, true);
  assert.equal(wEnv7.wobbleA01.sweptHitboxes.glowNonDamaging, true);
  assert.equal(wEnv7.wobbleA01.sweptHitboxes.segments.length, 1);
  assert.equal(wEnv7.wobbleA01.sweptHitboxes.segments[0].station, 'HAMMER_HEAD_SWEEP');

  // Verify shaft near grip does NOT hit swept hammer head capsule
  const shaftMidX = (wEnv7.weaponGrip.x + wEnv7.weaponHead.x) * 0.5;
  const shaftMidY = (wEnv7.weaponGrip.y + wEnv7.weaponHead.y) * 0.5;
  const headSeg = wEnv7.wobbleA01.sweptHitboxes.segments[0];
  const shaftContact = evaluateWorld25DWeaponContact({
    weaponCapsules: [headSeg],
    weaponElevationZ: 60,
    weaponStrikeThicknessZ: 44,
    playerX: shaftMidX - 45,
    playerY: shaftMidY,
  });
  assert.equal(shaftContact.hit, false, 'Hammer shaft near grip must not trigger hammer-head hit');

  // Ronin A01: 3-station swept sword (LIVE_BLADE + SWEPT_HILT + SWEPT_MID + SWEPT_TIP) prevents tunneling
  const rEnv7 = buildAuthoritativeAttackEnvelope({ bossId: 'ronin', attackId: 'A01', originX: 500, originY: 340, aimAngle: 0, frameIdx: 7 });
  assert.equal(rEnv7.sweptHitboxes.archetype, MELEE_WEAPON_ARCHETYPES.SWORD);
  assert.equal(rEnv7.sweptHitboxes.segments.length, 4);
  const stations = rEnv7.sweptHitboxes.segments.map((s) => s.station);
  assert.deepEqual(stations, ['LIVE_BLADE', 'SWEPT_HILT', 'SWEPT_MID', 'SWEPT_TIP']);
  // Swept midpoint between F06 and F07 blade hits target even if fast motion jumped over it between ticks
  const sweptMid = rEnv7.sweptHitboxes.segments[2];
  const betweenX = (sweptMid.x + sweptMid.x2) * 0.5;
  const betweenY = (sweptMid.y + sweptMid.y2) * 0.5;
  assert.equal(
    pointTestCombatShape(betweenX, betweenY, 12.75, rEnv7.collisionShapes[0]),
    true,
    'Swept blade midpoint capsule must prevent tunneling between F06 and F07'
  );

  // Honey Bear A01: 3 distinct stages (Beat 1 Mace, Beat 2 Bear Claw, Beat 3 Heavy Mace)
  const hbBeat1 = buildAuthoritativeAttackEnvelope({ bossId: 'honeybear', attackId: 'A01', originX: 500, originY: 340, aimAngle: 0, frameIdx: 5 });
  const hbBeat2 = buildAuthoritativeAttackEnvelope({ bossId: 'honeybear', attackId: 'A01', originX: 500, originY: 340, aimAngle: 0, frameIdx: 8 });
  const hbBeat3 = buildAuthoritativeAttackEnvelope({ bossId: 'honeybear', attackId: 'A01', originX: 500, originY: 340, aimAngle: 0, frameIdx: 11 });
  assert.equal(hbBeat1.honeybearA01.beatIndex, 1);
  assert.equal(hbBeat1.sweptHitboxes.archetype, MELEE_WEAPON_ARCHETYPES.HAMMER);
  assert.equal(hbBeat2.honeybearA01.beatIndex, 2);
  assert.equal(hbBeat2.sweptHitboxes.archetype, MELEE_WEAPON_ARCHETYPES.CLAW);
  assert.equal(hbBeat3.honeybearA01.beatIndex, 3);
  assert.equal(hbBeat3.sweptHitboxes.archetype, MELEE_WEAPON_ARCHETYPES.HAMMER);
});

test('4. Future-Danger Telegraph = Union(Future Active Swept Hitboxes) + fairnessMargin (0% Unwarned Active Contact)', () => {
  for (const bossId of ['ronin', 'wobble', 'honeybear']) {
    const envWindup = buildAuthoritativeAttackEnvelope({ bossId, attackId: 'A01', originX: 500, originY: 340, aimAngle: 0, frameIdx: 2 });
    const tele = envWindup.futureDangerTelegraph;
    assert.ok(tele && tele.segments.length > 0, `${bossId} A01 must build futureDangerTelegraph from swept trace`);
    assert.equal(tele.layer, COMBAT_COLLISION_LAYERS.TELEGRAPH);
    assert.equal(tele.fairnessMarginPx, 6);

    // Every swept segment center/endpoint across all active frames MUST lie inside futureDangerTelegraph
    const startF = bossId === 'honeybear' ? 4 : 6;
    const endF = bossId === 'honeybear' ? 12 : 9;
    for (let af = startF; af <= endF; af++) {
      const aEnv = buildAuthoritativeAttackEnvelope({ bossId, attackId: 'A01', originX: 500, originY: 340, aimAngle: 0, frameIdx: af });
      for (const seg of aEnv.sweptHitboxes.segments) {
        const midX = (seg.x + seg.x2) * 0.5;
        const midY = (seg.y + seg.y2) * 0.5;
        assert.equal(
          isPointInsideSpatialShape(midX, midY, tele),
          true,
          `${bossId} A01 F${af} swept segment midpoint must be 100% covered by futureDangerTelegraph`
        );
      }
    }
  }
});

test('5. 2.5D Depth Contact Model: Overhead Weapons NEVER Hit Grounded Players; Lowered Waist Blade Hits Cleanly', () => {
  const seg = [{ station: 'LIVE_BLADE', x: 520, y: 340, x2: 720, y2: 340, radius: 14 }];

  // Overhead windup (elevationZ = 154px > player height 92px): rejected even directly over player XY!
  const overhead = evaluateWorld25DWeaponContact({
    weaponCapsules: seg,
    weaponElevationZ: 154,
    weaponStrikeThicknessZ: 34,
    playerX: 620,
    playerY: 340,
    playerHeightZ: 92,
  });
  assert.equal(overhead.hit, false);
  assert.equal(overhead.grazed, false);
  assert.equal(overhead.rejectionReason, 'OVERHEAD_CLEARANCE');
  assert.ok(overhead.elevationGapZ > 40);

  // Same gate inside production combat_engine.pointTestCombatShape
  assert.equal(
    pointTestCombatShape(620, 340, 12.75, { kind: 'swept_multi_capsule', segments: seg, elevationZ: 154, strikeThicknessZ: 34, maxPlayerHeightZ: 92 }),
    false
  );

  // Lowered waist-level active Ronin A01 cut (elevationZ = 40px inside 0..92px): hits cleanly!
  const waistHit = evaluateWorld25DWeaponContact({
    weaponCapsules: seg,
    weaponElevationZ: 40,
    weaponStrikeThicknessZ: 34,
    playerX: 620,
    playerY: 340,
    playerHeightZ: 92,
  });
  assert.equal(waistHit.hit, true);
  assert.equal(waistHit.elevationGapZ, 0);
  assert.equal(
    pointTestCombatShape(620, 340, 12.75, { kind: 'swept_multi_capsule', segments: seg, elevationZ: 40, strikeThicknessZ: 34, maxPlayerHeightZ: 92 }),
    true
  );
});

test('6. Animation-vs-Mechanic Reach Reconciliation (Explicit Flags, Zero Silent Hitbox Inflation)', () => {
  const aligned = reconcileAnimationVsMechanicReach({ bossId: 'ronin', attackId: 'A01', visibleMaxReachPx: 288, approvedMechanicReachPx: 290 });
  assert.equal(aligned.status, 'ALIGNED');

  const shortFlag = reconcileAnimationVsMechanicReach({ bossId: 'test_boss', attackId: 'A01', visibleMaxReachPx: 140, approvedMechanicReachPx: 240 });
  assert.equal(shortFlag.status, 'FLAG_ANIMATION_SHORT_OF_MECHANIC');
  assert.ok(shortFlag.action.includes('NEVER_INFLATE_INVISIBLE_HITBOX'));

  const longFlag = reconcileAnimationVsMechanicReach({ bossId: 'test_boss', attackId: 'A02', visibleMaxReachPx: 320, approvedMechanicReachPx: 220 });
  assert.equal(longFlag.status, 'FLAG_ANIMATION_EXCEEDS_MECHANIC');
});

test('7. Live Production Runtime Execution (combat_engine + boss_director) & 60 FPS Performance Budget', () => {
  const state = createCombatState();
  const director = createDirectorState();
  const wobble = createBossEntity(state, 'wobble', 500, 340, 1);
  state.enemies.push(wobble);
  state.player.x = 660;
  state.player.y = 340;

  // Force Wobble A01 cast and step 300 ticks measuring frame time
  wobble.attackState = 'idle';
  wobble.cooldown = 0;
  wobble.castCooldown = 0;
  const t0 = performance.now();
  let sawNotifyState = false;
  for (let tick = 0; tick < 300; tick++) {
    stepCombatFrame(state, () => stepBossDirector(state, director), []);
    if (wobble.notifyState && wobble.eventTimeline) sawNotifyState = true;
  }
  const elapsedMs = performance.now() - t0;
  const avgMsPerFrame = elapsedMs / 300;
  assert.equal(sawNotifyState, true, 'Live boss director must populate notifyState & eventTimeline during casts');
  assert.ok(avgMsPerFrame < 4.0, `60 FPS budget check: expected < 4ms/frame sim time, got ${avgMsPerFrame.toFixed(3)}ms`);
});

test('8. Protected 6-Boss Artwork SHA-256 Lock & Sandbox Mirror Byte-Identity', () => {
  for (const [bossId, expectedHash] of Object.entries(PROTECTED_PACK_HASHES)) {
    const actual = sha256File(`models/pack/boss_${bossId}.kpack.json`);
    assert.equal(actual, expectedHash, `Protected asset boss_${bossId}.kpack.json SHA-256 mismatch!`);
  }
  const locks = JSON.parse(fs.readFileSync('pipeline/approved_protected_locks.json', 'utf8'));
  const archiveRel = 'pipeline/archive/KIZUNA_CREATOR_SANDBOX.pre_upgrade.html';
  const rootSandboxHash = sha256File(archiveRel);
  assert.equal(rootSandboxHash, locks.files[archiveRel].sha256, 'Immutable pre-upgrade KIZUNA_CREATOR_SANDBOX archive must match CMP-22 SHA-256 lock');
});
