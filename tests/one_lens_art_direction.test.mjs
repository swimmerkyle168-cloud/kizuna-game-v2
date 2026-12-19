import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  ONE_LENS_VALUE_LADDER,
  MASTER_MATERIAL_SWATCHES,
  BIOME_LENS_GRADES,
  resolveOneLensBiomeGrade,
  computeUnifiedShadowEllipse,
  computeHeroMotionCue,
} from '../src/game/one_lens_direction.mjs';

test('One-Lens Art Direction tokens enforce strict value hierarchy, material swatches, biome grades, 2.5D shadows & hero motion cues', () => {
  // Value hierarchy increases monotonically: floor < entities/telegraphs < projectiles
  assert.ok(ONE_LENS_VALUE_LADDER.floor.maxValuePct < ONE_LENS_VALUE_LADDER.entities.maxValuePct);
  assert.ok(ONE_LENS_VALUE_LADDER.entities.maxValuePct <= ONE_LENS_VALUE_LADDER.projectiles.maxValuePct);
  assert.ok(ONE_LENS_VALUE_LADDER.floor.maxSatPct <= 25);

  // Shared material swatches link bosses, weapons & 233 items
  assert.ok(Object.keys(MASTER_MATERIAL_SWATCHES).length >= 9);
  for (const sw of Object.values(MASTER_MATERIAL_SWATCHES)) {
    assert.ok(sw.base && sw.highlight && sw.shadow && sw.rim);
  }

  // Deterministic biome lens washes
  assert.equal(resolveOneLensBiomeGrade({ name: 'Rime Sanctuary' }).id, BIOME_LENS_GRADES.rime.id);
  assert.equal(resolveOneLensBiomeGrade('Ash-Kiln Foundry').id, BIOME_LENS_GRADES.ash.id);
  assert.equal(resolveOneLensBiomeGrade('Sunken Cloister').id, BIOME_LENS_GRADES.sunken.id);
  assert.equal(resolveOneLensBiomeGrade('Gilded Orchard').id, BIOME_LENS_GRADES.orchard.id);
  assert.equal(resolveOneLensBiomeGrade('Stormpeak Spire').id, BIOME_LENS_GRADES.storm.id);
  assert.equal(resolveOneLensBiomeGrade('Unknown').id, BIOME_LENS_GRADES.default.id);

  // 2.5D shadow ellipse shrinks & lowers smoothly with elevation
  const groundSh = computeUnifiedShadowEllipse(100, 100, 16, 0);
  const airSh = computeUnifiedShadowEllipse(100, 100, 16, 48);
  assert.ok(airSh.rx < groundSh.rx);
  assert.ok(airSh.alpha < groundSh.alpha);
  assert.ok(airSh.cy > groundSh.cy);

  // Hero motion cues distinguish idle vs moving vs dashing vs hit-flash
  const idle = computeHeroMotionCue({ vx: 0, vy: 0 }, 4);
  const dash = computeHeroMotionCue({ vx: 10, vy: 0, dashActive: true }, 4);
  const hurt = computeHeroMotionCue({ vx: 0, vy: 0, hitFlashFrames: 3 }, 4);
  assert.equal(idle.isMoving, false);
  assert.equal(dash.isDashing, true);
  assert.ok(dash.shadowScale < idle.shadowScale);
  assert.equal(hurt.hitFlash, true);

  // Confirm raw >>> debug text removed from arena_renderer capsule telegraphs
  const rendererSrc = fs.readFileSync(path.resolve('src/game/arena_renderer.mjs'), 'utf8');
  assert.equal(rendererSrc.includes("fillText('>>>'"), false, 'Legacy >>> debug text should be replaced by geometric chevrons');
  assert.ok(rendererSrc.includes('resolveOneLensBiomeGrade'));
  assert.ok(rendererSrc.includes('computeUnifiedShadowEllipse'));
  assert.ok(rendererSrc.includes('imageSmoothingEnabled = false'));
  assert.ok(fs.existsSync(path.resolve('pipeline/KIZUNA_ONE_LENS_ART_DIRECTION.md')));
});
