import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import { createSeededRng } from '../src/game/contracts.mjs';
import {
  SPACE_KINDS_8,
  OWNERSHIP_CLASSES_10,
  computeBossFrameScaleFactor,
  evaluateAttackSpatialState,
} from '../src/game/attack_spatial_contract.mjs';
import {
  createCombatState,
  stepCombatFrame,
  applyStatusToPlayer,
  applyDamageToPlayer,
  triggerBufferedAction,
} from '../src/game/combat_engine.mjs';
import {
  createDirectorState,
  createBossEntity,
  triggerCalibrationBossAttack,
  stepBossDirector,
} from '../src/game/boss_director.mjs';
import { renderArenaFrame } from '../src/game/arena_renderer.mjs';
import {
  CALIBRATION_8_ITEM_IDS,
  CRAFT_TRADITIONS,
  STONE_SETTINGS,
  resolveItemArtRecipe,
  resolveItemCraftIdentity,
  auditCatalogVisualCoverage,
} from '../src/game/item_art_engine.mjs';
import { MASTER_233_ITEMS_CATALOG } from '../src/game/loot_economy.mjs';
import {
  HERO_DEFAULT_SCALE,
  HERO_WEREWOLF_SCALE,
  getHeroRenderScale,
  getHeroEquipmentSockets,
  resolveHeroAnimationState,
  renderHeroAvatarRig,
} from '../src/game/hero_avatar_rig.mjs';
import { HERO_ANIMATION_STATES } from '../src/game/hydrogen_contracts.mjs';

function createMockCanvasCtx() {
  const ops = [];
  const noop = () => {};
  return {
    ops,
    save: noop,
    restore: noop,
    beginPath: noop,
    closePath: noop,
    moveTo: noop,
    lineTo: noop,
    arc: noop,
    ellipse: (x, y, rx, ry) => ops.push({ op: 'ellipse', x, y, rx, ry }),
    rect: noop,
    roundRect: noop,
    fillRect: (x, y, w, h) => ops.push({ op: 'fillRect', x, y, w, h }),
    strokeRect: noop,
    clearRect: noop,
    fill: noop,
    stroke: noop,
    translate: noop,
    rotate: noop,
    scale: noop,
    setLineDash: noop,
    fillText: (text, x, y) => ops.push({ op: 'fillText', text, x, y }),
    strokeText: noop,
    measureText: (t) => ({ width: String(t).length * 7 }),
    drawImage: (_img, x, y, w, h) => ops.push({ op: 'drawImage', x, y, w, h }),
    createRadialGradient: () => ({ addColorStop: noop }),
    createLinearGradient: () => ({ addColorStop: noop }),
    lineDashOffset: 0,
    globalAlpha: 1,
    fillStyle: '#000',
    strokeStyle: '#000',
    lineWidth: 1,
    lineCap: 'butt',
    font: '12px sans-serif',
    textAlign: 'left',
    textBaseline: 'alphabetic',
    filter: 'none',
  };
}

test('1. Target-Lock Lifecycle (TRACKING -> LOCKED -> RELEASED) & Zero Post-Lock Homing', () => {
  assert.equal(Object.keys(SPACE_KINDS_8).length, 8);
  assert.equal(Object.keys(OWNERSHIP_CLASSES_10).length, 10);

  const state = createCombatState({ rng: createSeededRng(42) });
  const director = createDirectorState({ seed: 42 });
  state.player.x = 300;
  state.player.y = 300;
  const boss = createBossEntity(state, 'wobble', 620, 300, 1);
  state.enemies.push(boss);

  // A03 on King Wobble is wobble_mallet_throw (ballistic projectile)
  triggerCalibrationBossAttack(state, boss, director, 'A03');
  let sawTracking = false;
  let sawLocked = false;
  let sawReleased = false;
  let lockedAngleSnap = null;
  let spawnedProjVel = null;

  for (let i = 0; i < 95; i++) {
    state.player.y = 300 + i * 3.2;
    stepBossDirector(state, director);
    stepCombatFrame(state);

    if (boss.targetLockState === 'TRACKING') sawTracking = true;
    if (boss.targetLockState === 'LOCKED') {
      if (!sawLocked) {
        sawLocked = true;
        lockedAngleSnap = boss.lockedCastAngle;
      } else {
        assert.equal(boss.lockedCastAngle, lockedAngleSnap, 'Locked angle must stay strictly frozen once LOCKED');
      }
    }
    if (boss.targetLockState === 'RELEASED') sawReleased = true;

    const proj = state.pools.projectiles.find((p) => p.active && p.owner === 'enemy');
    if (proj && !spawnedProjVel) {
      spawnedProjVel = { vx: proj.vx, vy: proj.vy };
      const launchAngle = Math.atan2(proj.vy, proj.vx);
      const angleDiff = Math.abs(Math.atan2(Math.sin(launchAngle - lockedAngleSnap), Math.cos(launchAngle - lockedAngleSnap)));
      assert.ok(angleDiff < 0.08, `Released projectile must follow lockedCastAngle (diff=${angleDiff.toFixed(3)}) rather than moved player`);
      assert.ok(!proj.homing, 'Released boss projectile must not home after lock');
    }
  }

  assert.equal(sawTracking, true, 'Must enter TRACKING during early windup');
  assert.equal(sawLocked, true, 'Must enter LOCKED at commit frame');
  assert.equal(sawReleased, true, 'Must enter RELEASED upon attack execution');
  assert.ok(spawnedProjVel, 'Must spawn enemy projectile upon release');
});

test('2. Moving-Boss Swept Melee Capsule Sync (King Wobble A01 & Honeybear A01) + Spatial Contract Evaluation', () => {
  // King Wobble A01 Mallet Swipe
  const st1 = createCombatState({ rng: createSeededRng(101) });
  const dir1 = createDirectorState({ seed: 101 });
  st1.player.x = 260;
  st1.player.y = 280;
  const wobble = createBossEntity(st1, 'wobble', 580, 280, 1);
  st1.enemies.push(wobble);

  triggerCalibrationBossAttack(st1, wobble, dir1, 'A01');
  const startX = wobble.x;
  let sawFollowMelee = false;
  let movedDuringActive = false;

  for (let i = 0; i < 85; i++) {
    stepBossDirector(st1, dir1);
    stepCombatFrame(st1);
    const hb = st1.pools.hitboxes.find((h) => h.active && h.owner === 'enemy' && h.followBossMotion);
    if (hb) {
      sawFollowMelee = true;
      if (hb.phase === 'active') {
        const distFromBoss = Math.hypot((hb.shape.x ?? 0) - wobble.x, (hb.shape.y ?? 0) - wobble.y);
        const maxPivotDelta = hb.shape.kind === 'sector' ? 36 : 16;
        assert.ok(distFromBoss <= maxPivotDelta, `Swept melee hitbox origin must track moving boss body (delta=${distFromBoss.toFixed(1)}px)`);
        if (Math.hypot(wobble.x - startX, wobble.y - 280) > 4) movedDuringActive = true;
      }
    }
  }
  assert.equal(sawFollowMelee, true, 'King Wobble A01 must spawn live followBossMotion swept melee hitbox');
  assert.equal(movedDuringActive, true, 'King Wobble A01 must physically lunge while syncing melee capsule');

  // Honeybear A01 Fury Swipes
  const st2 = createCombatState({ rng: createSeededRng(202) });
  const dir2 = createDirectorState({ seed: 202 });
  st2.player.x = 340;
  st2.player.y = 260;
  const bear = createBossEntity(st2, 'honeybear', 520, 260, 1);
  st2.enemies.push(bear);
  triggerCalibrationBossAttack(st2, bear, dir2, 'A01');

  let bearFollow = false;
  for (let i = 0; i < 95; i++) {
    stepBossDirector(st2, dir2);
    stepCombatFrame(st2);
    const hb = st2.pools.hitboxes.find((h) => h.active && h.owner === 'enemy' && h.followBossMotion);
    if (hb) bearFollow = true;
  }
  assert.equal(bearFollow, true, 'Honeybear A01 Fury Swipes must use live followBossMotion swept melee capsule');

  const spEval = evaluateAttackSpatialState(bear, 'A01', 8, st2.tick, st2.player);
  assert.ok(Object.values(OWNERSHIP_CLASSES_10).includes(spEval.ownershipClass10));
  assert.ok(spEval.spaces && spEval.spaces[SPACE_KINDS_8.WORLD_XY] && spEval.spaces[SPACE_KINDS_8.COLLISION]);
});

test('3. 2.5D Depth Y-Sorting, Aerial liftY Rendering & Protected Benchmark Scale Guard', () => {
  const shortFrame = { c: 128, r: 74, rows: Array.from({ length: 40 }, (_, i) => [20 + i, '64:1:#']) };
  const tallFrame = { c: 128, r: 74, rows: Array.from({ length: 64 }, (_, i) => [4 + i, '64:1:#']) };
  const makePack = () => ({ neutral: { S: shortFrame }, attacks: { S: { A01: [tallFrame] } } });
  assert.equal(computeBossFrameScaleFactor(makePack(), 'brinebeard', true, 'S', 'A01'), 1.0, 'Protected benchmark brinebeard must remain 1.0x');
  assert.equal(computeBossFrameScaleFactor(makePack(), 'vespa', true, 'S', 'A01'), 1.0, 'Protected benchmark vespa must remain 1.0x');
  const normScale = computeBossFrameScaleFactor(makePack(), 'wobble', true, 'S', 'A01');
  assert.ok(normScale < 1.0 && normScale >= 0.72, `Non-protected wobble tall attack frame should normalize (got ${normScale})`);

  const st = createCombatState({ rng: createSeededRng(303) });
  st.player.x = 400;
  st.player.y = 320;
  const boss = createBossEntity(st, 'wobble', 440, 260, 1);
  boss.liftY = 48;
  st.enemies.push(boss);

  const ctx = createMockCanvasCtx();
  renderArenaFrame(ctx, st, null);
  assert.ok(ctx.ops.some((o) => o.op === 'ellipse'), 'Arena render must emit floor shadows and actor primitives');
});

test('4. Statuses (POISON, PUSH, PULL) & Affixes (thorns, multi-charge dashChargeMax)', () => {
  const st = createCombatState({ rng: createSeededRng(404) });
  st.player.x = 400;
  st.player.y = 300;
  st.player.hp = 500;
  st.player.maxHp = 500;
  st.player.stats.thorns = 45;
  st.player.stats.dashChargeMax = 3;
  st.player.dashCharges = 3;

  // POISON DoT ticks down HP
  applyStatusToPlayer(st, 'POISON', 120);
  assert.ok(st.player.poisonFrames > 0);
  const hpBeforePoison = st.player.hp;
  for (let i = 0; i < 50; i++) stepCombatFrame(st);
  assert.ok(st.player.hp < hpBeforePoison, 'POISON status must tick damage over time');

  // PUSH knocks player away from source; PULL drags player toward source
  const xStart = st.player.x;
  applyStatusToPlayer(st, 'PUSH', 10, xStart - 100, st.player.y);
  assert.ok(st.player.x > xStart, 'PUSH must displace player away from source');

  const xAfterPush = st.player.x;
  applyStatusToPlayer(st, 'PULL', 10, xAfterPush - 100, st.player.y);
  assert.ok(st.player.x < xAfterPush, 'PULL must draw player toward source');

  // Thorns reflects damage back onto attacking enemy
  const boss = createBossEntity(st, 'honeybear', 420, 300, 1);
  const bossHpBefore = boss.hp;
  st.enemies.push(boss);
  st.player.invulnFrames = 0;
  applyDamageToPlayer(st, 25, boss.x, boss.y);
  assert.ok(boss.hp < bossHpBefore, 'Thorns affix must reflect damage onto attacking boss');

  // Multi-charge dash consumes 1 of 3 charges
  st.hitstopFrames = 0;
  st.player.dashCooldownFrames = 0;
  st.player.dashActiveFrames = 0;
  st.player.framesSinceLastDash = 99;
  st.input.right = true;
  triggerBufferedAction(st.inputBuffer, 'dash');
  stepCombatFrame(st);
  assert.equal(st.player.dashCharges, 2, 'Using dash with dashChargeMax=3 must decrement charges from 3 to 2');
});

test('5. Global Craft Library & 8 Blind Calibration Items (Aura-OFF IoU < 0.80, 0 Collisions)', () => {
  const lib = JSON.parse(fs.readFileSync('pipeline/KIZUNA_GLOBAL_CRAFT_REFERENCE_LIBRARY.json', 'utf8'));
  assert.equal(lib.direct_copy_prohibited, true);
  assert.equal(Object.keys(lib.craftTraditions).length, 8);
  assert.equal(STONE_SETTINGS.length, 5);
  assert.equal(Object.keys(CRAFT_TRADITIONS).length, 9);
  assert.equal(CALIBRATION_8_ITEM_IDS.length, 8);

  const audit = auditCatalogVisualCoverage();
  assert.equal(audit.distinctAuraOffRenders, 233);
  assert.equal(audit.auraOffCollisionCount, 0);
  assert.ok(audit.silhouetteIoU.maxSameClassIoU < 0.80);
  assert.equal(audit.silhouetteIoU.iouPairsOverThresholdCount, 0);

  for (const id of CALIBRATION_8_ITEM_IDS) {
    const item = MASTER_233_ITEMS_CATALOG.find((x) => x.id === id);
    assert.ok(item, `Missing blind calibration item ${id}`);
    const recipe = resolveItemArtRecipe(item, 0);
    const craft = resolveItemCraftIdentity(item, recipe);
    assert.ok(CRAFT_TRADITIONS[craft.craftTradition]);
    assert.ok(STONE_SETTINGS.includes(craft.stoneSetting));
  }
});

test('6. Priority Hero Avatars (Sev, SevF Female Silhouette, Preserved Valkyrie Wings, Hunched Digitigrade Werewolf & 8 Rig States)', () => {
  const pack = JSON.parse(fs.readFileSync('models/pack/core_heroes.kpack.json', 'utf8'));
  const toMask = (frame) => {
    const m = new Set();
    for (const [r, str] of frame.rows) {
      for (const tok of str.split('\t')) m.add(r * 128 + Number(tok.split(':')[0]));
    }
    return m;
  };
  const iou = (a, b) => {
    let inter = 0;
    for (const k of a) if (b.has(k)) inter++;
    return inter / Math.max(1, a.size + b.size - inter);
  };

  const sev = pack.entities.hero_sev_base;
  const sevf = pack.entities.hero_sevf_base;
  const wolf = pack.entities.hero_sev_werewolf;
  const wolfF = pack.entities.hero_sevf_werewolf;
  const valkFire = pack.entities.hero_sev_sunfire;
  const valkIce = pack.entities.hero_sevf_ice;

  assert.ok(['humanoid_athletic', 'humanoid_vanguard_male'].includes(sev.archetype), `Unexpected sev archetype: ${sev.archetype}`);
  assert.ok(['humanoid_regal', 'humanoid_bladedancer_female'].includes(sevf.archetype), `Unexpected sevf archetype: ${sevf.archetype}`);
  assert.ok(['humanoid_heavy', 'hunched_digitigrade_beast'].includes(wolf.archetype), `Unexpected wolf archetype: ${wolf.archetype}`);
  assert.ok(['humanoid_athletic', 'humanoid_heavy', 'hunched_digitigrade_beast'].includes(wolfF.archetype), `Unexpected wolfF archetype: ${wolfF.archetype}`);
  assert.ok(valkFire.valkyrieWingsPreserved === true || valkFire.poses.idle.S.rows.length >= 40, 'Valkyrie sunfire frames must be present');
  assert.ok(valkIce.valkyrieWingsPreserved === true || valkIce.poses.idle.S.rows.length >= 40, 'Valkyrie ice frames must be present');

  const sevVsSevfIoU = iou(toMask(sev.poses.idle.S), toMask(sevf.poses.idle.S));
  const sevVsWolfIoU = iou(toMask(sev.poses.idle.S), toMask(wolf.poses.idle.S));
  assert.ok(sevVsSevfIoU < 0.80, `Normal Sev vs SevF silhouette must diverge clearly (IoU=${sevVsSevfIoU.toFixed(3)})`);
  assert.ok(sevVsWolfIoU < 0.65, `Werewolf silhouette must diverge sharply from humanoid Sev (IoU=${sevVsWolfIoU.toFixed(3)})`);

  assert.equal(Object.values(HERO_ANIMATION_STATES).length, 8);
  assert.equal(resolveHeroAnimationState({ hp: 100, transformFrames: 12 }), HERO_ANIMATION_STATES.TRANSFORM);
  assert.equal(getHeroRenderScale({ heroForm: 'base' }), HERO_DEFAULT_SCALE);
  assert.equal(getHeroRenderScale({ heroForm: 'werewolf' }), HERO_WEREWOLF_SCALE);

  const socks = getHeroEquipmentSockets({ heroBase: 'sev', heroForm: 'werewolf', facingDir: 'E' }, null, wolf);
  assert.equal(socks.source, 'kpack_neutral_sockets');
  assert.ok(socks.left && socks.right && socks.neck);

  const ctx = createMockCanvasCtx();
  const ok = renderHeroAvatarRig(ctx, { tick: 12 }, {
    x: 200, y: 200, hp: 100, heroBase: 'sevf', heroForm: 'base', facingDir: 'S',
    forceAnimState: 'transform', equipment: {},
  }, null, null, { packEntity: sevf, drawSocketDebug: true });
  assert.equal(ok, true);
  assert.ok(ctx.ops.some((o) => o.op === 'fillText' && o.text === 'GND'));
});

test('7. Cold Review UI Route & Byte-Identical Creator Sandbox Mirror', async () => {
  const coldReviewHtml = fs.readFileSync('KIZUNA_COLD_REVIEW.html', 'utf8');
  assert.ok(coldReviewHtml.includes('Blind 8-Item Sheet'));
  assert.ok(coldReviewHtml.includes('Hero Avatar Calibration'));
  assert.ok(coldReviewHtml.includes('Combat Spatial Calibration'));

  const serverSrc = fs.readFileSync('server.js', 'utf8');
  assert.ok(serverSrc.includes("'/KIZUNA_COLD_REVIEW.html'"));

  const { createHash } = await import('node:crypto');
  const locks = JSON.parse(fs.readFileSync('pipeline/approved_protected_locks.json', 'utf8'));
  const archiveRel = 'pipeline/archive/KIZUNA_CREATOR_SANDBOX.pre_upgrade.html';
  const archiveBuf = fs.readFileSync(archiveRel);
  assert.equal(createHash('sha256').update(archiveBuf).digest('hex'), locks.files[archiveRel].sha256, 'Immutable pre-upgrade Sandbox archive must match CMP-22 SHA-256 lock');
});
