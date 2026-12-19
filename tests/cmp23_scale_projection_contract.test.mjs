import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import {
  WORLD_UNIT_PX,
  HERO_RENDER_SCALES,
  ELEVATION_Z_BANDS,
  ENTITY_SCALE_PROFILES,
  wuToPx,
  pxToWu,
  getEntityDimensionsPx,
  evaluateElevationContact,
  assertScaleContractIntegrity,
} from '../src/game/scale_projection_contract.mjs';
import {
  HERO_DEFAULT_SCALE,
  HERO_WEREWOLF_SCALE,
  getHeroRenderScale,
} from '../src/game/hero_avatar_rig.mjs';

test('CMP-23: Canonical 1 WU = 64px spec and hero scales (0.52/0.58) stay synced across rig & audit JSON', () => {
  assert.equal(WORLD_UNIT_PX, 64);
  assert.equal(wuToPx(1), 64);
  assert.equal(pxToWu(128), 2);
  assert.equal(HERO_RENDER_SCALES.humanoidBaseline, 0.52);
  assert.equal(HERO_RENDER_SCALES.werewolfBeast, 0.58);
  assert.equal(HERO_DEFAULT_SCALE, HERO_RENDER_SCALES.humanoidBaseline);
  assert.equal(HERO_WEREWOLF_SCALE, HERO_RENDER_SCALES.werewolfBeast);
  assert.equal(getHeroRenderScale({ heroForm: 'base' }), 0.52);
  assert.equal(getHeroRenderScale({ heroForm: 'werewolf' }), 0.58);

  const audit = JSON.parse(fs.readFileSync('pipeline/KIZUNA_AVATAR_AUDIT_AND_CALIBRATION.json', 'utf8'));
  assert.equal(audit.canonicalRigContract.worldUnitPx, 64);
  assert.equal(audit.canonicalRigContract.renderScales.humanoidBaseline, 0.52);
  assert.equal(audit.canonicalRigContract.renderScales.werewolfBeast, 0.58);
  assert.equal(audit.status, 'CREATOR_APPROVED_CG01_WAVE1');
});

test('CMP-23: Visual silhouette stays decoupled from collision hurtbox, reach & telegraph dimensions', () => {
  assert.equal(assertScaleContractIntegrity(), true);

  const hero = getEntityDimensionsPx('hero_humanoid');
  const guardian = getEntityDimensionsPx('boss_guardian');

  // Bullet-hell 85% inner hurtbox rule preserved for hero
  assert.ok(Math.abs(hero.hurtboxRadiusPx - hero.collisionRadiusPx * 0.85) < 0.001);
  // Oversized guardian silhouette (153.6px tall) must not inflate collision radius beyond ~40px
  assert.ok(guardian.visualHeightPx > 140);
  assert.ok(guardian.collisionRadiusPx <= 42);
  assert.ok(guardian.meleeReachPx > guardian.collisionRadiusPx * 2);
  assert.ok(ENTITY_SCALE_PROFILES.boss_heavy.visualHeightWu > ENTITY_SCALE_PROFILES.boss_standard.visualHeightWu);
});

test('CMP-23: 2.5D elevation contact gate accurately separates ground, torso & overhead heightZ bands', () => {
  assert.ok(ELEVATION_Z_BANDS.torso.minZ < ELEVATION_Z_BANDS.torso.maxZ);

  // Grounded hero hit by torso blade sweep at center mass
  const torsoHit = evaluateElevationContact({
    attackBand: 'torso',
    targetBaseZ: 0,
    targetHeightZ: 57.6,
  });
  assert.equal(torsoHit.hit, true);
  assert.ok(torsoHit.overlapPx > 25);

  // Airborne hero jumping above ground slam misses ground band
  const airborneDodge = evaluateElevationContact({
    attackBand: 'ground',
    targetBaseZ: 34,
    targetHeightZ: 57.6,
  });
  assert.equal(airborneDodge.hit, false);

  // Grounded hero ducks under overhead arc? (57.6px height overlaps minZ 52) vs crouched hero (42px) misses overhead
  const crouchDodge = evaluateElevationContact({
    attackBand: 'overhead',
    targetBaseZ: 0,
    targetHeightZ: 42,
  });
  assert.equal(crouchDodge.hit, false);

  // Full-height pillar connects against airborne target
  const pillarHit = evaluateElevationContact({
    attackBand: 'fullBody',
    targetBaseZ: 34,
    targetHeightZ: 57.6,
  });
  assert.equal(pillarHit.hit, true);
});
