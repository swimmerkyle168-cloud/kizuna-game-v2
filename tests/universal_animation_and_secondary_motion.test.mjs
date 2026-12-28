import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  UNIVERSAL_ANIM_STATES,
  WEAPON_CLASS_PHASE_CURVES,
  canTransitionAnimState,
  getWeaponClassPhaseCurve,
  evaluateWeaponPhaseMotion,
  computeWeaponTipReleaseOrigin,
  resolveImpactWeightSpec,
  stepEntityAnimController,
  createSecondarySpringState,
  stepSecondarySpring,
  BOSS_SECONDARY_MOTION_BINDINGS,
} from '../src/game/universal_animation_controller.mjs';

test('Universal 22-state FSM (16 combat + 6 acting) enforces legal transitions and DEFEAT interrupt', () => {
  assert.equal(Object.keys(UNIVERSAL_ANIM_STATES).length, 22);
  assert.equal(canTransitionAnimState('IDLE', 'WINDUP'), true);
  assert.equal(canTransitionAnimState('WINDUP', 'ATTACK'), true);
  assert.equal(canTransitionAnimState('ATTACK', 'CONTACT'), true);
  assert.equal(canTransitionAnimState('CONTACT', 'RECOVERY'), true);
  assert.equal(canTransitionAnimState('RECOVERY', 'DASH'), true);
  assert.equal(canTransitionAnimState('DEFEAT', 'ATTACK'), false);
  assert.equal(canTransitionAnimState('WINDUP', 'DEFEAT'), true);
  assert.equal(canTransitionAnimState('CAST', 'DEFEAT'), true);

  const ent = { animState: 'IDLE', animStateFrame: 0, animStateDuration: 10 };
  const s1 = stepEntityAnimController(ent, 'ATTACK', 12);
  assert.equal(s1.state, 'ATTACK');
  assert.equal(s1.frame, 0);
  const s2 = stepEntityAnimController(ent, 'ATTACK', 12);
  assert.equal(s2.frame, 1);
});

test('All 12 weapon classes expose distinct nonlinear coil-snap-hold-recovery curves', () => {
  const classes = ['Sword', 'Dagger', 'Spear', 'Javelin', 'Hammer', 'Claw', 'Shield', 'Bow', 'Crossbow', 'Wand', 'Staff', 'Charm'];
  const styles = new Set();
  for (const cls of classes) {
    const c = getWeaponClassPhaseCurve(cls);
    assert.equal(c.weaponClass, cls, `${cls} should resolve natively`);
    assert.ok(c.coilEnd > 0 && c.coilEnd < c.snapEnd && c.snapEnd < c.holdEnd && c.holdEnd < 1, `${cls} curve bounds`);
    assert.ok(c.cancelAt >= c.snapEnd && c.cancelAt < 1, `${cls} dash-cancel window inside recovery`);
    styles.add(c.style);

    const coil = evaluateWeaponPhaseMotion(cls, c.coilEnd * 0.5);
    const snap = evaluateWeaponPhaseMotion(cls, (c.coilEnd + c.snapEnd) * 0.5);
    const hold = evaluateWeaponPhaseMotion(cls, (c.snapEnd + c.holdEnd) * 0.5);
    const rec = evaluateWeaponPhaseMotion(cls, 0.92);
    assert.equal(coil.phase, 'coil');
    assert.equal(snap.phase, 'snap');
    assert.equal(hold.phase, 'hold');
    assert.equal(rec.phase, 'recovery');
    assert.equal(rec.isCancelOpen, true);
    assert.ok(snap.smearAlpha > 0, `${cls} smear must appear during snap`);
    assert.equal(coil.smearAlpha, 0, `${cls} smear must stay off during coil`);
  }
  assert.ok(styles.size >= 8, `Expected >=8 distinct smear/release styles across 12 classes, got ${styles.size}`);
  // Heavy Hammer coils longer & hits harder than fast Dagger
  assert.ok(WEAPON_CLASS_PHASE_CURVES.Hammer.coilEnd > WEAPON_CLASS_PHASE_CURVES.Dagger.coilEnd);
  assert.ok(WEAPON_CLASS_PHASE_CURVES.Hammer.hitstopFrames > WEAPON_CLASS_PHASE_CURVES.Dagger.hitstopFrames);
});

test('Weapon-tip / muzzle release origin tracks grip pivot and weapon reach', () => {
  const hero = { x: 400, y: 300, attackHand: 'right' };
  const spearTip = computeWeaponTipReleaseOrigin(hero, 'Spear', 0);
  const bowTip = computeWeaponTipReleaseOrigin(hero, 'Bow', 0);
  assert.ok(spearTip.x - hero.x > bowTip.x - hero.x, 'Spear tip releases further forward than Bow muzzle');
  assert.ok(bowTip.x > hero.x + 20, 'Bow arrow spawns cleanly past hero center');
  assert.notEqual(bowTip.y, hero.y, 'Grip lateral offset shifts muzzle off exact centerline');
});

test('Impact Weight Trio triggers micro-hitstop ONLY on clean hit (0 frames on whiff)', () => {
  const whiff = resolveImpactWeightSpec({ weaponType: 'Hammer', didHit: false, isMelee: true });
  assert.equal(whiff.hitstopFrames, 0);
  assert.equal(whiff.sparkCount, 0);
  assert.equal(whiff.knockbackPx, 0);

  const swordHit = resolveImpactWeightSpec({ weaponType: 'Sword', didHit: true, isMelee: true });
  assert.equal(swordHit.hitstopFrames, 2);
  assert.ok(swordHit.sparkCount >= 6);
  assert.ok(swordHit.knockbackPx > 0);

  const hammerKill = resolveImpactWeightSpec({ weaponType: 'Hammer', didHit: true, isMelee: true, isKill: true });
  assert.ok(hammerKill.hitstopFrames >= 4);
  assert.equal(hammerKill.heavy, true);

  const bossHit = resolveImpactWeightSpec({ weaponType: 'Hammer', didHit: true, isMelee: true, isBoss: true });
  assert.equal(bossHit.knockbackPx, 0, 'Bosses must not receive non-boss knockback displacement');
});

test('CMP-09 secondary motion spring (King Wobble cape) exhibits lag, whip, and settle without mutating hurtbox', () => {
  assert.ok(BOSS_SECONDARY_MOTION_BINDINGS.wobble);
  assert.equal(BOSS_SECONDARY_MOTION_BINDINGS.wobble.material, 'cloth_cape');

  const wobble = { x: 300, y: 200, hurtboxRadius: 42 };
  const spr = createSecondarySpringState('cloth_cape');
  stepSecondarySpring(spr, wobble.x, wobble.y, 0, 0, 0);

  // Move King Wobble briskly right -> cape trails left (negative dispX)
  let maxLagLeft = 0;
  for (let t = 1; t <= 12; t++) {
    wobble.x += 12;
    stepSecondarySpring(spr, wobble.x, wobble.y, t, 0, 0);
    if (spr.dispX < maxLagLeft) maxLagLeft = spr.dispX;
  }
  assert.ok(maxLagLeft < -6, `Expected visible cape lag behind movement, got ${maxLagLeft}`);

  // Attack-release impulse whips cape outward, then settles near 0 when stopped
  stepSecondarySpring(spr, wobble.x, wobble.y, 13, 8.5, -2.0);
  const afterWhip = Math.abs(spr.velX);
  assert.ok(afterWhip > 3, `Expected strong whip velocity on swing impulse, got ${afterWhip}`);

  for (let t = 14; t <= 90; t++) {
    stepSecondarySpring(spr, wobble.x, wobble.y, t, 0, 0);
  }
  assert.ok(Math.abs(spr.dispX) < 5, `Expected cape to settle near rest, got ${spr.dispX}`);
  assert.equal(wobble.hurtboxRadius, 42, 'Secondary motion must NEVER mutate hurtboxRadius');
});

test('CMP-10 Wave 2 hero forms (swarm, tempest, void) have full 8 directions and 8 poses', () => {
  const pack = JSON.parse(fs.readFileSync('models/pack/core_heroes.kpack.json', 'utf8'));
  const expectedDirs = ['S', 'SE', 'E', 'NE', 'N', 'NW', 'W', 'SW'];
  const expectedPoses = ['idle', 'windup', 'active', 'walk', 'dash', 'hit_react', 'dead', 'transform'];

  for (const base of ['hero_sev', 'hero_sevf']) {
    for (const form of ['swarm', 'tempest', 'void']) {
      const id = `${base}_${form}`;
      const ent = pack.entities?.[id];
      assert.ok(ent, `Missing entity ${id}`);
      for (const d of expectedDirs) {
        assert.ok(ent.dirs?.[d], `${id} missing direction ${d}`);
      }
      for (const p of expectedPoses) {
        assert.ok(ent.poses?.[p], `${id} missing pose ${p}`);
      }
    }
  }
});

test('FL-08: Zero-alloc 3-beat anticipation coil, peak glint, active stretch, and recovery settle cues', async () => {
  const { resolveActingPose, evaluateThreeBeatPose } = await import('../src/game/universal_animation_controller.mjs');
  const out = {};
  const wind = evaluateThreeBeatPose('WINDUP', 0.9, 0, out);
  assert.equal(wind, out, 'must reuse caller-provided out object');
  assert.equal(wind.beatPhase, 'ANTICIPATION');
  assert.ok(wind.coilOffsetX < -5, 'windup must coil backward along aim axis');
  assert.ok(wind.scaleX > 1 && wind.scaleY < 1, 'windup must squash horizontally');
  assert.ok(wind.glintAlpha > 0.5, 'late windup must raise warning glint');

  const act = evaluateThreeBeatPose('ACTIVE', 0.1, 0, out);
  assert.equal(act.beatPhase, 'ACTIVE');
  assert.ok(act.coilOffsetX > 5, 'active beat must snap forward');
  assert.ok(act.scaleY > 1, 'active beat must stretch along impact');

  const rec = evaluateThreeBeatPose('RECOVERY', 0.2, 0, out);
  assert.equal(rec.beatPhase, 'RECOVERY');
  assert.ok(rec.recoveryCueAlpha > 0.4, 'recovery beat must expose punish-window cue');
  assert.equal(rec.glintAlpha, 0);

  const poseOut = {};
  resolveActingPose('IDLE', 'hero', 0.5, 10, poseOut);
  assert.equal(typeof poseOut.coilOffsetX, 'number');
  assert.equal(typeof poseOut.glintAlpha, 'number');
  assert.equal(typeof poseOut.recoveryCueAlpha, 'number');
});
