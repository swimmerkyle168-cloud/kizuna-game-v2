import test from 'node:test';
import assert from 'node:assert/strict';

import {
  RADIAL_WAVEFRONT_PHASES,
  RADIAL_MATERIAL_PROFILES,
  resolveRadialMaterialProfile,
  evaluateRadialWavefrontState,
  spawnRadialWavefront,
  renderActiveRadialWavefronts,
} from '../src/game/radial_wavefront_grammar.mjs';
import { BOUNDARY_VALIDATORS } from '../src/shared/boundary_schemas.mjs';
import { BOSS_SECONDARY_MOTION_BINDINGS } from '../src/game/universal_animation_controller.mjs';
import { BOSS_ENHANCEMENT_PROFILES } from '../src/game/boss_enhancement_layer.mjs';

test('Radial wavefront grammar defines 6 canonical phases and 6 materially distinct profiles', () => {
  assert.deepEqual(RADIAL_WAVEFRONT_PHASES, [
    'FORMATION', 'COMPRESSION', 'RELEASE', 'EXPANDING_WAVEFRONT', 'CONTACT', 'DISSIPATION',
  ]);
  const elements = ['lightning', 'ice', 'fire', 'void', 'poison', 'physical'];
  const sigs = new Set();
  for (const el of elements) {
    const p = resolveRadialMaterialProfile(el);
    assert.equal(p.element, el);
    assert.ok(p.glyphs.length >= 4);
    sigs.add(`${p.primaryHex}|${p.easing}|${p.glyphs.join('')}`);
  }
  assert.equal(sigs.size, 6, 'Every Nova material must have distinct glyphs, easing, and color');
});

test('Radial wavefront progresses cleanly through all 6 phases without NaN and validates at boundary', () => {
  const state = { tick: 10, radialWavefronts: [] };
  const evt = spawnRadialWavefront(state, {
    owner: 'player', element: 'frost', x: 240, y: 180, maxRadius: 210, durationFrames: 42, label: 'spell_nova_ring',
  });
  assert.equal(evt.element, 'ice');
  const v = BOUNDARY_VALIDATORS.radialWavefront(evt);
  assert.equal(v.ok, true);

  const seenPhases = new Set();
  for (let age = 0; age <= 42; age++) {
    const res = evaluateRadialWavefrontState(evt, age);
    assert.ok(Number.isFinite(res.radius) && res.radius >= 0);
    assert.ok(Number.isFinite(res.alpha) && res.alpha >= 0 && res.alpha <= 1);
    seenPhases.add(res.phase);
  }
  for (const phase of RADIAL_WAVEFRONT_PHASES) {
    assert.ok(seenPhases.has(phase), `Expected phase ${phase} to appear over lifecycle`);
  }

  // Reject malformed payloads
  assert.equal(BOUNDARY_VALIDATORS.radialWavefront({ ...evt, maxRadius: Number.NaN }).ok, false);
  assert.equal(BOUNDARY_VALIDATORS.radialWavefront({ ...evt, element: 'unknown_goo' }).ok, false);
  assert.equal(BOUNDARY_VALIDATORS.radialWavefront({ ...evt, maxRadius: 5000 }).ok, false);
});

test('Radial wavefront renderer draws with zero ctx.filter/shadowBlur/gradients and prunes expired events', () => {
  const state = { tick: 0, radialWavefronts: [] };
  spawnRadialWavefront(state, { owner: 'player', element: 'lightning', x: 100, y: 100, maxRadius: 180, durationFrames: 24 });
  const calls = [];
  const mockCtx = {
    save() {}, restore() {}, translate() {}, beginPath() {}, closePath() {},
    moveTo() {}, lineTo() {}, arc() {}, stroke() { calls.push('stroke'); },
    setLineDash() {}, fillText(g) { calls.push(`glyph:${g}`); },
    globalAlpha: 1, strokeStyle: '', fillStyle: '', lineWidth: 1, font: '', textAlign: '', textBaseline: '',
  };
  const drawnMid = renderActiveRadialWavefronts(mockCtx, { ...state, tick: 10 }, 0);
  assert.equal(drawnMid, 1);
  assert.ok(calls.some((c) => c.startsWith('glyph:')));
  const drawnEnd = renderActiveRadialWavefronts(mockCtx, { ...state, tick: 30 }, 0);
  assert.equal(drawnEnd, 0);
  assert.equal(state.radialWavefronts.length, 0);
});

test('Secondary motion bindings in universal_animation_controller match boss_enhancement_layer', () => {
  for (const [bossId, enh] of Object.entries(BOSS_ENHANCEMENT_PROFILES)) {
    const binding = BOSS_SECONDARY_MOTION_BINDINGS[bossId];
    if (!binding) continue;
    assert.equal(
      binding.material,
      enh.secondarySpringProfile,
      `Spring mismatch for ${bossId}: controller=${binding.material} vs enhancement=${enh.secondarySpringProfile}`,
    );
  }
});
