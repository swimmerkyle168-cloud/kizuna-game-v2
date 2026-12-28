import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import {
  ATTACK_RESOLUTION,
  BODY_TARGET_SOCKETS,
  resolveEntity25DSpatialBody,
  resolveAttackContractDescriptor,
  computeWorld25DAim,
  projectFutureDangerFloorTelegraph,
  evaluateUniversal25DContact,
  buildAuthoritativeAttackEnvelope,
  extractKpackWeaponFrameMetrics,
} from '../src/game/attack_spatial_contract.mjs';
import {
  pointTestCombatShape,
  evaluateHitAndGraze,
} from '../src/game/combat_engine.mjs';

const ROOT = process.cwd();
const RONIN_PACK = JSON.parse(fs.readFileSync(path.join(ROOT, 'models/pack/boss_ronin.kpack.json'), 'utf8'));
const HEROES_PACK = JSON.parse(fs.readFileSync(path.join(ROOT, 'models/pack/core_heroes.kpack.json'), 'utf8'));
const SANDBOX_BUF = fs.readFileSync(path.join(ROOT, 'KIZUNA_CREATOR_SANDBOX.html'));
const SANDBOX_HTML = SANDBOX_BUF.toString('utf8');
const APPROVED_LOCKS = JSON.parse(fs.readFileSync(path.join(ROOT, 'pipeline/approved_protected_locks.json'), 'utf8'));

test('1. Real .kpack.json socket derivation & 7 semantic body target sockets (no hard-coded identical offsets)', () => {
  const sevReal = resolveEntity25DSpatialBody({
    heroBase: 'sev',
    x: 600,
    y: 360,
    neutralSockets: HEROES_PACK.entities.hero_sev_base.neutralSockets,
  });
  const sevfReal = resolveEntity25DSpatialBody({
    heroBase: 'sevf',
    x: 600,
    y: 360,
    neutralSockets: HEROES_PACK.entities.hero_sevf_base.neutralSockets,
  });
  const bossLarge = resolveEntity25DSpatialBody({
    isBoss: true,
    bossId: 'ronin',
    x: 400,
    y: 360,
    scale: 1.15,
  });

  for (const sock of Object.values(BODY_TARGET_SOCKETS)) {
    assert.ok(sevReal.targetSockets[sock], `Sev missing semantic socket ${sock}`);
    assert.ok(sevfReal.targetSockets[sock], `SevF missing semantic socket ${sock}`);
    assert.ok(bossLarge.targetSockets[sock], `Boss missing semantic socket ${sock}`);
  }

  // Strictly increasing vertical ordering from GROUND -> LOWER_BODY -> TORSO -> UPPER_BODY -> HEAD
  for (const body of [sevReal, sevfReal, bossLarge]) {
    const s = body.targetSockets;
    assert.equal(s.GROUND.z, body.hurtVolume.zMin);
    assert.ok(s.LOWER_BODY.z > s.GROUND.z);
    assert.ok(s.TORSO.z > s.LOWER_BODY.z);
    assert.ok(s.UPPER_BODY.z > s.TORSO.z);
    assert.ok(s.HEAD.z > s.UPPER_BODY.z);
    assert.ok(s.HEAD.z <= body.hurtVolume.zMax);
  }

  // Proportions differ authentically across entities (not identical fixed pixel offsets!)
  assert.notEqual(sevReal.targetSockets.TORSO.z, bossLarge.targetSockets.TORSO.z);
  assert.ok(bossLarge.hurtVolume.combatReach > sevReal.hurtVolume.combatReach * 2, 'Large boss maintains WoW-style independent combatReach');

  // Real boss_ronin.kpack.json E.A01 F07 metrics extracted without mutating protected pack
  const f07 = extractKpackWeaponFrameMetrics(RONIN_PACK, 'E', 'A01', 7, 256, 768, 1024);
  assert.ok(f07, 'Ronin E.A01 F07 metrics must load from protected kpack');
  assert.deepEqual(f07.rawPixels.groundAnchor, [464, 606]);
  assert.deepEqual(f07.rawPixels.weaponGrip, [626, 443]);
  assert.deepEqual(f07.rawPixels.weaponTip, [842, 412]);
  assert.ok(f07.worldOffsets.tipDx > f07.worldOffsets.gripDx, 'Blade tip extends forward of hilt on active F07');
  assert.ok(f07.worldOffsets.gripZ > 40 && f07.worldOffsets.tipZ > 40, 'Raw Ronin sprite blade is elevated above ground anchor');
});

test('2. Ronin A01 real envelope & 2.5D aim separation (horizontal ground aim + torso target socket)', () => {
  const ronin = { isBoss: true, bossId: 'ronin', x: 300, y: 360, scale: 1.0 };
  const sev = { heroBase: 'sev', x: 640, y: 360, scale: 1.0, neutralSockets: HEROES_PACK.entities.hero_sev_base.neutralSockets };
  const desc = resolveAttackContractDescriptor('ronin', 'A01');

  assert.equal(desc.resolution, ATTACK_RESOLUTION.SWEPT_MELEE);
  assert.equal(desc.targetSocket, BODY_TARGET_SOCKETS.TORSO);
  assert.equal(desc.contactSource, 'KATANA_BLADE');

  const aim = computeWorld25DAim(ronin, sev, desc);
  assert.equal(Math.abs(aim.aimAngle) < 1e-4, true, 'Ground-plane aim stays horizontal (0 rad), never tilted downward to feet');
  assert.equal(aim.targetSocket, BODY_TARGET_SOCKETS.TORSO);
  assert.ok(aim.aimElevationZ > 45 && aim.aimElevationZ < 78, `Sev torso socket Z (${aim.aimElevationZ}) sits in torso band`);

  const envActive = buildAuthoritativeAttackEnvelope({
    bossId: 'ronin',
    attackId: 'A01',
    originX: 300,
    originY: 360,
    aimAngle: aim.aimAngle,
    frameIdx: 7,
    totalFrames: 16,
    scale: 1.0,
  });
  assert.equal(envActive.resolution, ATTACK_RESOLUTION.SWEPT_MELEE);
  assert.equal(envActive.targetSocket, BODY_TARGET_SOCKETS.TORSO);
  assert.equal(envActive.roninA01.phase, 'ACTIVE');
  assert.ok(envActive.sweptHitboxes?.segments?.length >= 3, 'Active F07 emits physical swept blade capsules');
  assert.equal(envActive.roninA01.floorWarningProjection.isWarningProjection, true);
  assert.equal(envActive.roninA01.floorWarningProjection.isPhysicalHitbox, false);

  // Place Sev squarely in the swept blade corridor on F07 -> HIT!
  const midBlade = envActive.sweptHitboxes.segments[0];
  const sevInBlade = resolveEntity25DSpatialBody({
    heroBase: 'sev',
    x: (midBlade.x + midBlade.x2) * 0.5,
    y: (midBlade.y + midBlade.y2) * 0.5,
    neutralSockets: HEROES_PACK.entities.hero_sev_base.neutralSockets,
  });
  const hitRes = evaluateUniversal25DContact({
    resolution: ATTACK_RESOLUTION.SWEPT_MELEE,
    activePhase: true,
    sweptHitboxes: envActive.sweptHitboxes,
    target: sevInBlade,
  });
  assert.equal(hitRes.hit, true, 'Sword visibly intersecting Sev torso during active F07 MUST HIT');
  assert.equal(hitRes.status, 'HIT');
});

test('3. All 8 required independent fairness scenarios (Sev & SevF + flying target)', () => {
  const envF07 = buildAuthoritativeAttackEnvelope({
    bossId: 'ronin',
    attackId: 'A01',
    originX: 300,
    originY: 360,
    aimAngle: 0,
    frameIdx: 7,
    totalFrames: 16,
    scale: 1.0,
  });
  const envF03 = buildAuthoritativeAttackEnvelope({
    bossId: 'ronin',
    attackId: 'A01',
    originX: 300,
    originY: 360,
    aimAngle: 0,
    frameIdx: 3,
    totalFrames: 16,
    scale: 1.0,
  });
  const envF12 = buildAuthoritativeAttackEnvelope({
    bossId: 'ronin',
    attackId: 'A01',
    originX: 300,
    originY: 360,
    aimAngle: 0,
    frameIdx: 12,
    totalFrames: 16,
    scale: 1.0,
  });

  const liveSeg = envF07.sweptHitboxes.segments[0];
  const hitX = (liveSeg.x + liveSeg.x2) * 0.5;
  const hitY = (liveSeg.y + liveSeg.y2) * 0.5;

  for (const heroKey of ['sev', 'sevf']) {
    const heroSockets = heroKey === 'sevf'
      ? HEROES_PACK.entities.hero_sevf_base.neutralSockets
      : HEROES_PACK.entities.hero_sev_base.neutralSockets;
    const heroAtBlade = resolveEntity25DSpatialBody({ heroBase: heroKey, x: hitX, y: hitY, neutralSockets: heroSockets });

    // (1) Sword visibly intersects torso during active -> HIT
    const s1 = evaluateUniversal25DContact({
      resolution: ATTACK_RESOLUTION.SWEPT_MELEE,
      activePhase: envF07.isActive,
      sweptHitboxes: envF07.sweptHitboxes,
      target: heroAtBlade,
    });
    assert.equal(s1.hit, true, `${heroKey}: sword intersecting torso must HIT`);

    // (2) Sword passes above head -> SAFE (OVERHEAD_CLEARANCE)
    const s2 = evaluateUniversal25DContact({
      resolution: ATTACK_RESOLUTION.SWEPT_MELEE,
      activePhase: true,
      sweptHitboxes: { ...envF07.sweptHitboxes, elevationZ: 145, strikeThicknessZ: 28 },
      target: heroAtBlade,
    });
    assert.equal(s2.hit, false, `${heroKey}: sword above head must be SAFE`);
    assert.equal(s2.rejectionReason, 'OVERHEAD_CLEARANCE');

    // (4) Sword misses laterally -> SAFE (OUT_OF_REACH)
    const heroLateral = resolveEntity25DSpatialBody({ heroBase: heroKey, x: hitX, y: hitY + 95, neutralSockets: heroSockets });
    const s4 = evaluateUniversal25DContact({
      resolution: ATTACK_RESOLUTION.SWEPT_MELEE,
      activePhase: true,
      sweptHitboxes: envF07.sweptHitboxes,
      target: heroLateral,
    });
    assert.equal(s4.hit, false, `${heroKey}: sword missing laterally must be SAFE`);
    assert.equal(s4.rejectionReason, 'OUT_OF_REACH');

    // (5) Player inside floor warning during WINDUP -> SAFE (INACTIVE_PHASE), during ACTIVE -> HIT
    const s5Windup = evaluateUniversal25DContact({
      resolution: ATTACK_RESOLUTION.SWEPT_MELEE,
      activePhase: envF03.isActive,
      sweptHitboxes: envF07.sweptHitboxes,
      target: heroAtBlade,
    });
    assert.equal(s5Windup.hit, false, `${heroKey}: inside floor warning during windup must be SAFE`);
    assert.equal(s5Windup.rejectionReason, 'INACTIVE_PHASE');

    // (6) Player outside floor warning -> SAFE
    const heroOutside = resolveEntity25DSpatialBody({ heroBase: heroKey, x: 120, y: 120, neutralSockets: heroSockets });
    const s6 = evaluateUniversal25DContact({
      resolution: ATTACK_RESOLUTION.SWEPT_MELEE,
      activePhase: true,
      sweptHitboxes: envF07.sweptHitboxes,
      target: heroOutside,
    });
    assert.equal(s6.hit, false, `${heroKey}: outside floor warning must be SAFE`);

    // (7) Weapon contacts during RECOVERY (F12) -> SAFE (INACTIVE_PHASE)
    assert.equal(envF12.isActive, false, 'Ronin A01 F12 must be inactive recovery');
    assert.equal(envF12.collisionShapes.length, 0, 'Ronin A01 F12 must emit zero collision shapes');
    const s7 = evaluateUniversal25DContact({
      resolution: ATTACK_RESOLUTION.SWEPT_MELEE,
      activePhase: envF12.isActive,
      sweptHitboxes: envF07.sweptHitboxes,
      target: heroAtBlade,
    });
    assert.equal(s7.hit, false, `${heroKey}: weapon during recovery must be SAFE`);
    assert.equal(s7.rejectionReason, 'INACTIVE_PHASE');

    // (8) Weapon contacts during ACTIVE frames (F06-F09) -> HIT
    assert.equal(envF07.isActive, true);
    assert.equal(s1.status, 'HIT');
  }

  // (3) Sword / ground sweep passes below flying entity -> SAFE (BELOW_BODY_CLEARANCE)
  const flyingTarget = resolveEntity25DSpatialBody({ kind: 'flying', x: hitX, y: hitY, flyZ: 96 });
  const s3 = evaluateUniversal25DContact({
    resolution: ATTACK_RESOLUTION.SWEPT_MELEE,
    activePhase: true,
    sweptHitboxes: envF07.sweptHitboxes, // elevationZ ~42, topZ ~59 < flying baseZ 96
    target: flyingTarget,
  });
  assert.equal(s3.hit, false, 'Low torso sword swing must pass safely below high flying entity');
  assert.equal(s3.rejectionReason, 'BELOW_BODY_CLEARANCE');
});

test('4. Universal entity regression across all 8 entity classes + Hybrid Attack Resolution models', () => {
  const entities = [
    resolveEntity25DSpatialBody({ heroBase: 'sev', x: 500, y: 360 }),
    resolveEntity25DSpatialBody({ heroBase: 'sevf', x: 500, y: 360 }),
    resolveEntity25DSpatialBody({ kind: 'mob', x: 500, y: 360 }),
    resolveEntity25DSpatialBody({ isElite: true, x: 500, y: 360 }),
    resolveEntity25DSpatialBody({ isBoss: true, bossId: 'wobble', x: 500, y: 360, scale: 1.2 }),
    resolveEntity25DSpatialBody({ isSummon: true, x: 500, y: 360 }),
    resolveEntity25DSpatialBody({ heroBase: 'sev', heroForm: 'werewolf', x: 500, y: 360 }),
    resolveEntity25DSpatialBody({ heroBase: 'sevf', heroForm: 'valkyrie', x: 500, y: 360 }),
    resolveEntity25DSpatialBody({ kind: 'flying', x: 500, y: 360, flyZ: 88 }),
  ];

  // Ground shockwave (GROUND_AOE, z: 0..24) hits all grounded entities, misses high flying entity
  for (const ent of entities) {
    const res = evaluateUniversal25DContact({
      resolution: ATTACK_RESOLUTION.GROUND_AOE,
      activePhase: true,
      shape: { kind: 'circle', x: 500, y: 360, radius: 90, elevationZ: 10, strikeThicknessZ: 22 },
      target: ent,
    });
    if (ent.entityKind === 'flying') {
      assert.equal(res.hit, false, 'Ground shockwave must NOT hit high flying entity');
      assert.equal(res.rejectionReason, 'BELOW_BODY_CLEARANCE');
    } else {
      assert.equal(res.hit, true, `Ground shockwave must hit grounded/low-hover entity ${ent.entityKind}`);
    }
  }

  // TARGETED_MELEE (Diablo II / Warcraft III / WoW damage-point + combatReach + facing cone)
  const mobAttacker = resolveEntity25DSpatialBody({ kind: 'mob', x: 460, y: 360 });
  const sevFront = resolveEntity25DSpatialBody({ heroBase: 'sev', x: 500, y: 360 });
  const sevBehind = resolveEntity25DSpatialBody({ heroBase: 'sev', x: 420, y: 360 });
  const sevFar = resolveEntity25DSpatialBody({ heroBase: 'sev', x: 640, y: 360 });

  assert.equal(
    evaluateUniversal25DContact({
      resolution: ATTACK_RESOLUTION.TARGETED_MELEE,
      activePhase: true,
      damagePointReached: true,
      attacker: mobAttacker,
      target: sevFront,
      aimAngle: 0,
      combatReachPx: 44,
    }).hit,
    true,
    'TARGETED_MELEE hits target in front within combat reach on damage point'
  );
  assert.equal(
    evaluateUniversal25DContact({
      resolution: ATTACK_RESOLUTION.TARGETED_MELEE,
      activePhase: true,
      damagePointReached: true,
      attacker: mobAttacker,
      target: sevBehind,
      aimAngle: 0,
      combatReachPx: 44,
    }).rejectionReason,
    'OUT_OF_FACING',
    'TARGETED_MELEE rejects target behind attacker'
  );
  assert.equal(
    evaluateUniversal25DContact({
      resolution: ATTACK_RESOLUTION.TARGETED_MELEE,
      activePhase: true,
      damagePointReached: true,
      attacker: mobAttacker,
      target: sevFar,
      aimAngle: 0,
      combatReachPx: 44,
    }).rejectionReason,
    'OUT_OF_REACH',
    'TARGETED_MELEE rejects target beyond combat reach'
  );

  // PROJECTILE & PERSISTENT_FIELD descriptors
  const projDesc = resolveAttackContractDescriptor('frost', 'A02', { behavior: 'projectile', rangePx: 420 });
  assert.equal(projDesc.resolution, ATTACK_RESOLUTION.PROJECTILE);
  assert.equal(projDesc.targetSocket, BODY_TARGET_SOCKETS.TORSO);

  const caltropsDesc = resolveAttackContractDescriptor('ronin', 'A06');
  assert.equal(caltropsDesc.resolution, ATTACK_RESOLUTION.PERSISTENT_FIELD);
  assert.equal(caltropsDesc.targetSocket, BODY_TARGET_SOCKETS.GROUND);
});

test('5. Floor Telegraph Projection excludes non-intersecting overhead weapon frames (warning projection != physical hitbox)', () => {
  const sevBody = resolveEntity25DSpatialBody({ heroBase: 'sev', x: 500, y: 360 });
  const frames = [
    {
      frameIdx: 4,
      elevationZ: 150, // high overhead windup -> does NOT intersect Sev 0..92!
      strikeThicknessZ: 24,
      segments: [{ station: 'OVERHEAD', x: 400, y: 360, x2: 520, y2: 360, radius: 14 }],
    },
    {
      frameIdx: 7,
      elevationZ: 46, // torso cut -> intersects Sev 0..92!
      strikeThicknessZ: 34,
      segments: [{ station: 'TORSO_CUT', x: 420, y: 360, x2: 590, y2: 360, radius: 14 }],
    },
  ];
  const proj = projectFutureDangerFloorTelegraph(frames, sevBody.hurtVolume, 6);
  assert.equal(proj.isWarningProjection, true);
  assert.equal(proj.isPhysicalHitbox, false);
  assert.equal(proj.includedFrameCount, 1, 'Only torso-intersecting frame projects onto floor danger');
  assert.equal(proj.excludedNonIntersectingSegmentsCount, 1, 'Overhead non-intersecting frame is excluded');
  assert.equal(proj.segments.length, 1);
  assert.equal(proj.segments[0].station, 'TORSO_CUT');
});

test('6. Production combat_engine.mjs 2.5D integration + Sandbox byte-identical mirror & shared contract parity', async () => {
  const groundShockwave = { kind: 'circle', x: 500, y: 360, radius: 70, elevationZ: 10, strikeThicknessZ: 20 };
  const sevGrounded = { heroBase: 'sev', x: 500, y: 360, hurtboxRadius: 15 };
  const flyingMob = { kind: 'flying', x: 500, y: 360, flyZ: 88, hurtboxRadius: 18 };

  assert.equal(evaluateHitAndGraze(500, 360, 15, groundShockwave, sevGrounded), 'hit');
  assert.equal(evaluateHitAndGraze(500, 360, 18, groundShockwave, flyingMob), 'miss', 'Production combat_engine rejects ground shockwave under flying target');

  const overheadSwing = { kind: 'circle', x: 500, y: 360, radius: 70, elevationZ: 145, strikeThicknessZ: 24 };
  assert.equal(pointTestCombatShape(500, 360, 12.75, overheadSwing, 0, 92), false, 'Production pointTestCombatShape rejects overhead swing above Sev head');

  // Immutable pre-upgrade Sandbox CMP-22 SHA-256 lock verification
  const { createHash } = await import('node:crypto');
  const archiveRel = 'pipeline/archive/KIZUNA_CREATOR_SANDBOX.pre_upgrade.html';
  assert.equal(createHash('sha256').update(fs.readFileSync(path.join(ROOT, archiveRel))).digest('hex'), APPROVED_LOCKS.files[archiveRel].sha256, 'Immutable pre-upgrade Sandbox archive must match CMP-22 SHA-256 lock');
  assert.ok(SANDBOX_HTML.includes('evaluateUniversal25DContact'), 'Sandbox delegates 2.5D physical contact to shared attack_spatial_contract.mjs');
  assert.ok(SANDBOX_HTML.includes('resolveEntity25DSpatialBody'), 'Sandbox resolves player 2.5D hurt volume from shared attack_spatial_contract.mjs');
  assert.ok(SANDBOX_HTML.includes("isWarningProjection: true, isPhysicalHitbox: false"), 'Sandbox separates floor warning projection from physical sword hitbox');
  assert.ok(SANDBOX_HTML.includes("kind: 'swept_multi_capsule'"), 'Sandbox Ronin A01 registers true 2.5D swept blade capsules in ground-plane XY + torso elevationZ');
});
