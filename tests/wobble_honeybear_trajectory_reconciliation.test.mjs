import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

import {
  buildAuthoritativeAttackEnvelope,
  computeSpatialAlignmentMetrics,
  evaluatePlayer25DContact,
  isPointInsideSpatialShape,
  sampleWobbleA01AllFrames,
  sampleHoneyBearA01AllFrames,
  getWobbleA01RunDisplacement,
  getHoneyBearA01LungeDisplacement,
} from '../src/game/attack_spatial_contract.mjs';
import { CANONICAL_BOSS_ATTACK_SPECS } from '../src/game/boss_attack_catalog.mjs';
import { STAGE2_RANGE_SPECS } from '../kizuna-2-handoff/scripts/lib/kizuna_stage2_combat_2d.mjs';
import { createCombatState, stepCombatFrame } from '../src/game/combat_engine.mjs';
import { createDirectorState, createBossEntity, stepBossDirector, triggerCalibrationBossAttack } from '../src/game/boss_director.mjs';

const ROOT = process.cwd();

function sha256File(relPath) {
  return crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, relPath))).digest('hex');
}

function readJson(relPath) {
  return JSON.parse(fs.readFileSync(path.join(ROOT, relPath), 'utf8'));
}

// Independent socket extractor directly from raw .kpack.json (does NOT call attack_spatial_contract!)
function extractRawSocketGroundOffsets(frameObj, socketName, bossDispFwdPx) {
  const ga = frameObj?.s?.GROUND_ANCHOR?.pixel || [464, 580];
  const sp = frameObj?.s?.[socketName]?.pixel;
  assert.ok(Array.isArray(sp) && sp.length === 2, `Missing raw socket ${socketName}`);
  // Sandbox 1.0x cell projection scale: 2.6/4 = 0.65 horizontally, 4.05/6 = 0.675 vertically
  const fwdLocalPx = (sp[0] - ga[0]) * 0.65;
  const airHeightPx = (ga[1] - sp[1]) * 0.675;
  return {
    fwdWorldPx: bossDispFwdPx + fwdLocalPx,
    airHeightPx,
    rawPixel: sp,
    groundAnchorPixel: ga,
  };
}

test('1. Protected 6 benchmark boss packs remain 100% byte-identical (SHA-256 lock)', () => {
  const PROTECTED_HASHES = {
    'models/pack/boss_ronin.kpack.json': '572cbdde79b740978973cc7104c028cdfd3aac5d34d34b8cebedfe0edc9ba907',
    'models/pack/boss_brinebeard.kpack.json': 'b98d1d5d8af1e99d99793b40d04b89b02b7381685ee610fcdb6eb559319079af',
    'models/pack/boss_frost.kpack.json': 'ae140520cd6dadde8137e5b139acba4fbe78af740d3d5b033446a23ea6f3d551',
    'models/pack/boss_lina_reverse.kpack.json': '65c834dbe8f993c841df58a7d338cfcf3297187d104b8840769f3529913d37ec',
    'models/pack/boss_vespa.kpack.json': 'e9cf16341eee6f505bbda651cec42c7770f778a90257017c2e90cca02db553cb',
    'models/pack/boss_moonhowl.kpack.json': 'b98b6347855e5f3a87922e5458e09fac05817a2a40456b0ee56c0c5bafa3d189',
  };
  for (const [rel, expected] of Object.entries(PROTECTED_HASHES)) {
    assert.equal(sha256File(rel), expected, `Protected benchmark boss modified: ${rel}`);
  }
});

test('2. Independent raw .kpack.json vs archived Rejected comparison: 3D weapons lowered from sky to waist/torso height', () => {
  const wobblePack = readJson('models/pack/boss_wobble.kpack.json');
  const hbPack = readJson('models/pack/boss_honeybear.kpack.json');
  const rejected = readJson('models/export/a01_rejected_before_snapshots.json');

  assert.equal(wobblePack.attacks.E.A01.length, 16);
  assert.equal(hbPack.attacks.E.A01.length, 16);
  assert.equal(rejected.bosses.wobble.frames.length, 16);
  assert.equal(rejected.bosses.honeybear.frames.length, 16);

  // King Wobble A01 active F06-F09: rebaked mallet must sweep at waist/torso height (<= 118px) and MUCH lower than rejected sky-swing
  for (const fi of [6, 7, 8, 9]) {
    const rev = extractRawSocketGroundOffsets(wobblePack.attacks.E.A01[fi], 'WEAPON_TIP_R', getWobbleA01RunDisplacement(fi, 1));
    const rejFrame = rejected.bosses.wobble.frames[fi];
    const rejGa = rejFrame.s.GROUND_ANCHOR.pixel;
    const rejTip = rejFrame.s.WEAPON_TIP_R.pixel;
    const rejAirH = (rejGa[1] - rejTip[1]) * 0.675;
    assert.ok(rev.airHeightPx <= 118, `Wobble A01 F${fi} mallet still too high: ${rev.airHeightPx.toFixed(1)}px`);
    assert.ok(rev.airHeightPx < rejAirH - 40, `Wobble A01 F${fi} did not drop meaningfully vs rejected (${rev.airHeightPx.toFixed(1)}px vs ${rejAirH.toFixed(1)}px)`);
    assert.ok(rev.fwdWorldPx >= 170 && rev.fwdWorldPx <= 290, `Wobble A01 F${fi} forward reach out of expected arc: ${rev.fwdWorldPx.toFixed(1)}px`);
  }

  // Honey Bear A01 Beats 1 & 3 Mace (F04-F06, F10-F12): rebaked mace sweeps low (<= 65px) vs rejected sky-swing (> 140px)
  for (const fi of [4, 5, 6, 10, 11, 12]) {
    const rev = extractRawSocketGroundOffsets(hbPack.attacks.E.A01[fi], 'WEAPON_TIP_R', getHoneyBearA01LungeDisplacement(fi, 1));
    const rejFrame = rejected.bosses.honeybear.frames[fi];
    const rejGa = rejFrame.s.GROUND_ANCHOR.pixel;
    const rejTip = rejFrame.s.WEAPON_TIP_R.pixel;
    const rejAirH = (rejGa[1] - rejTip[1]) * 0.675;
    assert.ok(rev.airHeightPx <= 65, `Honey Bear A01 F${fi} mace still too high: ${rev.airHeightPx.toFixed(1)}px`);
    assert.ok(rev.airHeightPx < rejAirH - 80, `Honey Bear A01 F${fi} did not drop meaningfully vs rejected (${rev.airHeightPx.toFixed(1)}px vs ${rejAirH.toFixed(1)}px)`);
  }

  // Honey Bear A01 Beat 2 Left Claw (F07-F09): torso-level swipe (<= 156px on entry, <= 100px at peak F08-F09)
  for (const fi of [8, 9]) {
    const rev = extractRawSocketGroundOffsets(hbPack.attacks.E.A01[fi], 'HAND_CAST_L', getHoneyBearA01LungeDisplacement(fi, 1));
    assert.ok(rev.airHeightPx <= 100, `Honey Bear A01 Beat 2 Claw F${fi} too high: ${rev.airHeightPx.toFixed(1)}px`);
  }
});

test('3. Independent trajectory verification: raw .kpack.json active weapon positions align with curved swept sectors & live combat_engine hitboxes', () => {
  const wobblePack = readJson('models/pack/boss_wobble.kpack.json');
  const hbPack = readJson('models/pack/boss_honeybear.kpack.json');

  // Verify King Wobble A01: every active raw WEAPON_TIP_R forward reach sits cleanly inside the curved swept sector radial band!
  const wbEnv7 = buildAuthoritativeAttackEnvelope({ bossId: 'wobble', attackId: 'A01', originX: 0, originY: 0, aimAngle: 0, frameIdx: 7, scale: 1 });
  const wbSec = wbEnv7.wobbleA01.sweptSector;
  assert.equal(wbSec.kind, 'sector');
  for (const fi of [6, 7, 8, 9]) {
    const raw = extractRawSocketGroundOffsets(wobblePack.attacks.E.A01[fi], 'WEAPON_TIP_R', getWobbleA01RunDisplacement(fi, 1));
    const rFromPivot = raw.fwdWorldPx - wbSec.cx;
    assert.ok(
      rFromPivot >= wbSec.rInner - 18 && rFromPivot <= wbSec.rOuter + 10,
      `Wobble F${fi} raw socket radius ${rFromPivot.toFixed(1)}px outside curved sector [${wbSec.rInner}..${wbSec.rOuter}]`
    );
  }

  // Verify Honey Bear A01: all 3 advancing beats align with their distinct curved beat sectors!
  const hbEnv5 = buildAuthoritativeAttackEnvelope({ bossId: 'honeybear', attackId: 'A01', originX: 0, originY: 0, aimAngle: 0, frameIdx: 5, scale: 1 });
  assert.equal(hbEnv5.honeybearA01.beatSectors.length, 3);
  const beatChecks = [
    { fi: 5, sock: 'WEAPON_TIP_R', beatIdx: 0 },
    { fi: 8, sock: 'HAND_CAST_L', beatIdx: 1 },
    { fi: 11, sock: 'WEAPON_TIP_R', beatIdx: 2 },
  ];
  for (const bc of beatChecks) {
    const raw = extractRawSocketGroundOffsets(hbPack.attacks.E.A01[bc.fi], bc.sock, getHoneyBearA01LungeDisplacement(bc.fi, 1));
    const bs = hbEnv5.honeybearA01.beatSectors[bc.beatIdx];
    assert.equal(bs.kind, 'sector');
    const rFromPivot = raw.fwdWorldPx - bs.cx;
    assert.ok(
      rFromPivot >= bs.rInner - 18 && rFromPivot <= bs.rOuter + 12,
      `Honey Bear Beat ${bc.beatIdx + 1} F${bc.fi} raw socket radius ${rFromPivot.toFixed(1)}px outside beat sector [${bs.rInner}..${bs.rOuter}]`
    );
  }

  // Verify exact 1.000 IoU, 0% uncovered active, 0% telegraphed-safe waste for BOTH bosses!
  for (const bossId of ['wobble', 'honeybear']) {
    const m = computeSpatialAlignmentMetrics({
      bossId,
      attackId: 'A01',
      spec: CANONICAL_BOSS_ATTACK_SPECS[bossId].A01,
    });
    assert.equal(m.telegraphVsCollisionIoU, 1, `${bossId} A01 IoU must be 1.000`);
    assert.equal(m.uncoveredActivePct, 0, `${bossId} A01 uncoveredActivePct must be 0`);
    assert.equal(m.telegraphedSafePct, 0, `${bossId} A01 telegraphedSafePct must be 0`);
    assert.equal(m.impactDisplacementPx, 0, `${bossId} A01 impactDisplacementPx must be 0`);
    assert.equal(m.timingOffsetFrames, 0, `${bossId} A01 timingOffsetFrames must be 0`);
    assert.equal(m.reachMatchRatio, 1, `${bossId} A01 reachMatchRatio must be 1`);
  }
});

test('4. Shared Catalog / Stage2 Spec Parity & Cleared Recovery for BOTH King Wobble A01 and Honey Bear A01', () => {
  assert.equal(CANONICAL_BOSS_ATTACK_SPECS.wobble.A01.rangePx, 290);
  assert.equal(STAGE2_RANGE_SPECS.wobble.A01.rangePx, 290);
  assert.equal(CANONICAL_BOSS_ATTACK_SPECS.honeybear.A01.rangePx, 350);
  assert.equal(STAGE2_RANGE_SPECS.honeybear.A01.rangePx, 350);

  // Wobble Recovery F10-F15: ZERO telegraph, ZERO active collision
  const wbRows = sampleWobbleA01AllFrames({ originX: 0, originY: 0, aimAngle: 0, scale: 1 });
  assert.equal(wbRows.length, 16);
  for (let fi = 10; fi <= 15; fi++) {
    assert.equal(wbRows[fi].phase, 'RECOVERY');
    assert.equal(wbRows[fi].telegraphCount, 0, `Wobble F${fi} must clear telegraph`);
    assert.equal(wbRows[fi].collisionCount, 0, `Wobble F${fi} must clear collision`);
  }

  // Honey Bear Recovery F13-F15: ZERO telegraph, ZERO active collision
  const hbRows = sampleHoneyBearA01AllFrames({ originX: 0, originY: 0, aimAngle: 0, scale: 1 });
  assert.equal(hbRows.length, 16);
  for (let fi = 13; fi <= 15; fi++) {
    assert.equal(hbRows[fi].phase, 'RECOVERY');
    assert.equal(hbRows[fi].telegraphCount, 0, `Honey Bear F${fi} must clear telegraph`);
    assert.equal(hbRows[fi].collisionCount, 0, `Honey Bear F${fi} must clear collision`);
  }
});

test('5. Live Production Engine (boss_director + combat_engine) 2.5D fairness for BOTH Sev and SevF on King Wobble A01 & Honey Bear A01', () => {
  function runProdCast(bossId, heroBase, relX, relY) {
    const sim = createCombatState({ arenaW: 1100, arenaH: 620 });
    const director = createDirectorState({ seed: 2026 });
    const ox = 320;
    const oy = 310;
    const boss = createBossEntity(sim, bossId, ox, oy, 1);
    const s = boss.scale || 1.0;
    sim.player.heroBase = heroBase;
    sim.player.x = ox + 200;
    sim.player.y = oy;
    sim.player.hp = 5000;
    sim.player.maxHp = 5000;
    sim.enemies.push(boss);
    triggerCalibrationBossAttack(sim, boss, director, 'A01');

    let hits = 0;
    let recoveryHits = 0;
    let sawSectorHitbox = false;
    let maxRootDx = 0;
    let activeOnRecovery = 0;
    const recoveryStartFi = bossId === 'wobble' ? 10 : 13;

    for (let t = 0; t < 80; t++) {
      const isTracking = boss.castTick < boss.castLockTick;
      sim.player.x = isTracking ? (ox + 200) : (ox + relX * s);
      sim.player.y = isTracking ? oy : (oy + relY * s);
      sim.player.vx = 0;
      sim.player.vy = 0;
      sim.player.invulnTicks = 0;
      const hpBefore = sim.player.hp;
      stepBossDirector(sim, director);
      stepCombatFrame(sim);
      const hb = sim.pools.hitboxes.find((h) => h.active && (h.isWobbleA01 || h.isHoneyBearA01));
      if (hb && hb.shape?.kind === 'sector') sawSectorHitbox = true;
      maxRootDx = Math.max(maxRootDx, boss.x - ox);
      if (boss.attackState === 'casting' && boss.attackFrame >= recoveryStartFi && hb) {
        activeOnRecovery++;
      }
      if (!isTracking && sim.player.hp < hpBefore) {
        hits++;
        if (boss.attackFrame >= recoveryStartFi) recoveryHits++;
      }
    }
    return { hits, recoveryHits, sawSectorHitbox, maxRootDx, activeOnRecovery };
  }

  for (const heroBase of ['sev', 'sevf']) {
    // King Wobble A01: hits inside curved mallet arc, safe outside outer rim / behind / flank
    const wbHit = runProdCast('wobble', heroBase, 196, 0);
    assert.ok(wbHit.sawSectorHitbox, `Wobble A01 (${heroBase}) must emit kind:'sector' active hitboxes`);
    assert.ok(wbHit.hits >= 1, `Wobble A01 (${heroBase}) must hit inside mallet arc`);
    assert.equal(wbHit.recoveryHits, 0, `Wobble A01 (${heroBase}) must deal 0 hits on Recovery`);
    assert.equal(wbHit.activeOnRecovery, 0, `Wobble A01 (${heroBase}) must clear hitbox on Recovery`);
    assert.ok(wbHit.maxRootDx >= 50, `Wobble A01 (${heroBase}) must physically stride forward`);

    for (const [label, rx, ry] of [['outside_rim', 330, 0], ['behind', -80, 0], ['flank', 140, -190]]) {
      const wbSafe = runProdCast('wobble', heroBase, rx, ry);
      assert.equal(wbSafe.hits, 0, `Wobble A01 (${heroBase}) must NOT hit at ${label}`);
    }

    // Honey Bear A01: hits across all 3 advancing crescent beats, safe outside max reach / behind / flank
    for (const [label, rx, ry] of [['beat1', 158, 0], ['beat2', 188, 0], ['beat3', 278, 0]]) {
      const hbHit = runProdCast('honeybear', heroBase, rx, ry);
      assert.ok(hbHit.sawSectorHitbox, `Honey Bear A01 (${heroBase}) must emit kind:'sector' hitboxes`);
      assert.ok(hbHit.hits >= 1, `Honey Bear A01 (${heroBase}) must hit at ${label}`);
      assert.equal(hbHit.recoveryHits, 0, `Honey Bear A01 (${heroBase}) must deal 0 hits on Recovery`);
      assert.equal(hbHit.activeOnRecovery, 0, `Honey Bear A01 (${heroBase}) must clear hitbox on Recovery`);
      assert.ok(hbHit.maxRootDx >= 100, `Honey Bear A01 (${heroBase}) must advance across 3 lunges`);
    }
    for (const [label, rx, ry] of [['outside_max', 390, 0], ['behind', -76, 0], ['flank', 180, -195]]) {
      const hbSafe = runProdCast('honeybear', heroBase, rx, ry);
      assert.equal(hbSafe.hits, 0, `Honey Bear A01 (${heroBase}) must NOT hit at ${label}`);
    }
  }

  // Direct 2.5D body contact check for both Sev and SevF
  const wbActive = buildAuthoritativeAttackEnvelope({ bossId: 'wobble', attackId: 'A01', originX: 0, originY: 0, aimAngle: 0, frameIdx: 7, scale: 1 });
  for (const heroBase of ['sev', 'sevf']) {
    assert.equal(
      evaluatePlayer25DContact({ playerX: 196, playerY: 0, heroBase, scale: 1, collisionShapes: wbActive.collisionShapes, weaponHeightWorld: 0.75 }).hit,
      true
    );
    assert.equal(
      evaluatePlayer25DContact({ playerX: 330, playerY: 0, heroBase, scale: 1, collisionShapes: wbActive.collisionShapes, weaponHeightWorld: 0.75 }).hit,
      false
    );
  }
});

test('6. Sandbox mirror byte-identity & Cold Review preserved failure-history governance', () => {
  const locks = JSON.parse(fs.readFileSync(path.join(ROOT, 'pipeline/approved_protected_locks.json'), 'utf8'));
  assert.equal(
    sha256File('KIZUNA_CREATOR_SANDBOX.html'),
    locks.files['KIZUNA_CREATOR_SANDBOX.html'].sha256,
    'KIZUNA_CREATOR_SANDBOX.html MUST match CMP-22 SHA-256 lock'
  );
  const coldReviewHtml = fs.readFileSync(path.join(ROOT, 'KIZUNA_COLD_REVIEW.html'), 'utf8');
  assert.ok(coldReviewHtml.includes('CREATOR_VISUAL_FAIL'), 'Cold review must preserve prior KING_WOBBLE_A01 CREATOR_VISUAL_FAIL history');
  assert.ok(coldReviewHtml.includes('CREATOR_VISUAL_FAIL_PARTIALLY_IMPROVED'), 'Cold review must preserve prior HONEY_BEAR_A01 CREATOR_VISUAL_FAIL_PARTIALLY_IMPROVED history');
  assert.ok(coldReviewHtml.includes('REOPENED_FIX_EXECUTED_PENDING_CREATOR_COLD_REVIEW'), 'Cold review must mark current build pending Creator cold review');
  assert.ok(coldReviewHtml.includes('BODY_WEAPON_ONLY') && coldReviewHtml.includes('TELEGRAPH_ONLY') && coldReviewHtml.includes('FINAL_NO_DEBUG'), 'Cold review must include all 3 Creator acceptance views');
});
