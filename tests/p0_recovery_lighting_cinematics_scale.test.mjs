import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import {
  LIGHT_TYPES,
  LIGHT_MOBILITY,
  SHADOW_POLICIES,
  createLightSource,
  validateLightRegistry,
  evaluateLightModulation,
  bakeLightProbeGrid,
  sampleLightProbe,
  computeProjectedShadow25D,
  compute1DRadialVisibilityPolygon,
} from '../src/game/lighting_shadow_engine.mjs';
import {
  buildCitadelSceneLayout,
  getTitleSceneDiagnostics,
  renderCitadelSceneCanvas,
} from '../src/game/title_citadel_scene.mjs';
import {
  PROJECTILE_SCALE_PROFILES,
  resolveProjectileScaleProfile,
  getProjectileScaleAudit,
} from '../src/game/scale_projection_contract.mjs';
import {
  resolveHdProjectileDescriptor,
  inspectProjectileSilhouette,
  drawFireballImpactDissipation,
} from '../src/game/hd_ascii_vfx_engine.mjs';
import {
  CINEMATIC_STATES,
  createCinematicStateMachine,
  transitionCinematicState,
  createTriggerLedger,
  hasTriggerPlayed,
  markTriggerPlayed,
  OPENING_SHOT_LIST,
  refreshCinematicCast,
  createPresentationState,
  stepOpeningBeat,
  pauseOpeningCinematic,
  resumeOpeningCinematic,
  renderDirectedCinematicFrame,
} from '../src/game/cinematics_tutorial.mjs';

function makeMockCtx() {
  const ops = [];
  return {
    ops,
    fillStyle: '#000',
    strokeStyle: '#000',
    globalAlpha: 1,
    lineWidth: 1,
    font: '',
    textAlign: 'left',
    textBaseline: 'alphabetic',
    save() {},
    restore() {},
    translate() {},
    rotate() {},
    scale() {},
    beginPath() {},
    closePath() {},
    moveTo() {},
    lineTo() {},
    arc() {},
    ellipse() {},
    rect() {},
    clip() {},
    fill() { ops.push('fill'); },
    stroke() { ops.push('stroke'); },
    fillRect() { ops.push('fillRect'); },
    fillText(txt) { ops.push(`text:${txt}`); },
    drawImage() { ops.push('drawImage'); },
    createLinearGradient() { throw new Error('Per-frame gradient forbidden'); },
    createRadialGradient() { throw new Error('Per-frame gradient forbidden'); },
  };
}

test('T03: Lighting registry rejects orphan lights and invalid shadow policies', () => {
  const orphan = createLightSource({
    lightId: 'bad_orphan',
    sourceEntity: '',
    sourcePosition: { x: 100, y: 100 },
    lightType: LIGHT_TYPES.FIRE,
  });
  const res = validateLightRegistry([orphan]);
  assert.equal(res.ok, false);
  assert.ok(res.errors.some((e) => e.includes('orphan_light')));

  const badProj = createLightSource({
    lightId: 'bad_proj',
    sourceEntity: 'proj_1',
    sourcePosition: { x: 20, y: 20 },
    lightType: LIGHT_TYPES.PROJECTILE,
    mobility: LIGHT_MOBILITY.MOVABLE,
    shadowPolicy: SHADOW_POLICIES.RADIAL_1D,
  });
  const res2 = validateLightRegistry([badProj]);
  assert.equal(res2.ok, false);
  assert.ok(res2.errors.some((e) => e.includes('projectile_disallowed_shadow_policy')));
});

test('T03: Fire flicker differs from Rune harmonic pulse over time', () => {
  const fire = createLightSource({
    lightId: 'f1', sourceEntity: 'brazier', sourcePosition: { x: 0, y: 0 },
    lightType: LIGHT_TYPES.FIRE, flickerProfile: 'irregular_ember', phaseSeed: 1.2,
  });
  const rune = createLightSource({
    lightId: 'r1', sourceEntity: 'rune_dais', sourcePosition: { x: 0, y: 0 },
    lightType: LIGHT_TYPES.RUNE, flickerProfile: 'harmonic_rune', phaseSeed: 1.2,
  });
  const diffs = [];
  for (let t = 0; t < 180; t += 15) {
    const fm = evaluateLightModulation(fire, t);
    const rm = evaluateLightModulation(rune, t);
    diffs.push(Math.abs(fm - rm));
  }
  assert.ok(Math.max(...diffs) > 0.08, 'Fire and Rune must have distinct temporal modulation curves');
});

test('T03: 2.5D shadow flips direction when dominant light moves across actor', () => {
  const leftLight = createLightSource({
    lightId: 'l', sourceEntity: 'torch_w', sourcePosition: { x: 100, y: 200 },
    heightZ: 60, lightType: LIGHT_TYPES.FIRE, radius: 400,
  });
  const rightLight = createLightSource({
    lightId: 'r', sourceEntity: 'torch_e', sourcePosition: { x: 500, y: 200 },
    heightZ: 60, lightType: LIGHT_TYPES.FIRE, radius: 400,
  });
  const sFromLeft = computeProjectedShadow25D({ x: 300, y: 200, radius: 18, heightPx: 72 }, [leftLight]);
  const sFromRight = computeProjectedShadow25D({ x: 300, y: 200, radius: 18, heightPx: 72 }, [rightLight]);
  assert.ok(sFromLeft.shadowDir.x > 0.5, 'Light on left must cast shadow right (+X)');
  assert.ok(sFromRight.shadowDir.x < -0.5, 'Light on right must cast shadow left (-X)');
  assert.ok(sFromLeft.penumbraPx > 0 && sFromLeft.contactRx > 0);
});

test('T03: Light probe grid bakes & bilinearly samples local illumination + 1D visibility polygon', () => {
  const fire = createLightSource({
    lightId: 'brazier', sourceEntity: 'prop_brazier', sourcePosition: { x: 200, y: 200 },
    lightType: LIGHT_TYPES.FIRE, color: '#f97316', intensity: 1.5, radius: 220,
  });
  const grid = bakeLightProbeGrid(640, 360, [fire], 16, 9, [10, 12, 18]);
  const near = sampleLightProbe(grid, 200, 200);
  const far = sampleLightProbe(grid, 620, 340);
  assert.ok(near.r > far.r + 30, `Probe near fire (${near.r.toFixed(1)}) must exceed far corner (${far.r.toFixed(1)})`);
  const poly = compute1DRadialVisibilityPolygon(fire, [{ x: 260, y: 180, w: 30, h: 40 }], 36);
  assert.ok(poly.length >= 36);
});

test('T05: Title Citadel scene validates zero orphan lights & honors accessibility toggles', () => {
  const diag = getTitleSceneDiagnostics(1280, 720, 'title');
  assert.equal(diag.orphanErrorCount, 0);
  assert.ok(diag.lightCount >= 5);
  assert.ok(diag.occluderCount >= 2);
  const ctxOn = makeMockCtx();
  const ctxOff = makeMockCtx();
  renderCitadelSceneCanvas(ctxOn, 960, 540, { variant: 'title', tick: 32, decorativeVfx: true, reducedMotion: false });
  renderCitadelSceneCanvas(ctxOff, 960, 540, { variant: 'title', tick: 32, decorativeVfx: false, reducedMotion: true });
  assert.ok(ctxOn.ops.length > ctxOff.ops.length, 'Decorative VFX ON must render more ambient motion primitives than OFF');
});

test('T06: Projectile scale calibrated strictly below Happi 72px & Fireball is NOT a spherical balloon', () => {
  const audit = getProjectileScaleAudit(72);
  assert.equal(audit.happiHeightPx, 72);
  assert.equal(audit.legacyBaseline.exceedsHero, true);
  assert.ok(PROJECTILE_SCALE_PROFILES.fireball_core.maxLengthPx < 72);
  assert.ok(PROJECTILE_SCALE_PROFILES.bolt_standard.maxLengthPx < 40);
  assert.ok(PROJECTILE_SCALE_PROFILES.bolt_small.maxLengthPx <= 26);

  const fbDesc = resolveHdProjectileDescriptorSafe({ dropComboKey: 'FIRE', radius: 14 });
  assert.ok(fbDesc.targetWidthPx >= 36 && fbDesc.targetWidthPx <= 46, `Expected fireball core 36-46px, got ${fbDesc.targetWidthPx}`);
  assert.ok(fbDesc.targetWidthPx < 72, 'Standard fireball must be smaller than 72px Happi');

  const sil = inspectProjectileSilhouette('fireball_meteor', 0);
  assert.equal(sil.isSphericalBalloon, false, 'Rebuilt fireball_meteor must not be a spherical balloon');
  assert.ok(sil.sootCells > 0, 'Fireball must include dark soot contrast cells');
  assert.ok(sil.hotCells > 0, 'Fireball must include incandescent throat cells');
  assert.ok(sil.aspectRatio > 1.25, 'Fireball must read as elongated comet with flame tongues');

  const ctx = makeMockCtx();
  assert.equal(drawFireballImpactDissipation(ctx, 200, 200, 0.45, 12, 26), true);
  assert.ok(ctx.ops.length > 0);
});

function resolveHdProjectileDescriptorSafe(pr) {
  const sp = resolveProjectileScaleProfile('fireball_meteor', pr);
  return {
    targetWidthPx: sp.defaultLengthPx,
    profile: sp,
  };
}

test('T08: Directed cinematics use zero BEAT labels, support FSM/pause/one-shot ledger & live Happi cast', () => {
  assert.equal(OPENING_SHOT_LIST.length, 4);
  for (const shot of OPENING_SHOT_LIST) {
    assert.ok(!/\bBEAT\b/i.test(shot.title), `Shot title must not use BEAT wording: ${shot.title}`);
  }
  const fsm = createCinematicStateMachine();
  assert.equal(fsm.state, CINEMATIC_STATES.IDLE);
  assert.equal(transitionCinematicState(fsm, CINEMATIC_STATES.PREWARM_BAKE).ok, true);
  assert.equal(transitionCinematicState(fsm, CINEMATIC_STATES.START).ok, true);
  assert.equal(transitionCinematicState(fsm, CINEMATIC_STATES.PLAY).ok, true);
  assert.equal(transitionCinematicState(fsm, CINEMATIC_STATES.PAUSE).ok, true);
  assert.equal(transitionCinematicState(fsm, CINEMATIC_STATES.PLAY).ok, true);
  assert.equal(transitionCinematicState(fsm, CINEMATIC_STATES.COMPLETE).ok, true);
  assert.equal(transitionCinematicState(fsm, CINEMATIC_STATES.HANDOFF).ok, true);

  const ledger = createTriggerLedger();
  assert.equal(hasTriggerPlayed(ledger, 'opening_citadel_descent'), false);
  assert.equal(markTriggerPlayed(ledger, 'opening_citadel_descent'), true);
  assert.equal(markTriggerPlayed(ledger, 'opening_citadel_descent'), false);
  assert.equal(hasTriggerPlayed(ledger, 'opening_citadel_descent'), true);

  const castA = refreshCinematicCast({
    heroState: { name: 'Happi', heroBase: 'sev', appearance: { outfitPalette: 'obsidian_gold', hairStyle: 'spiky' } },
    bossId: 'frost',
    mainLevelIndex: 2,
  });
  const castB = refreshCinematicCast({
    heroState: { name: 'Happi', heroBase: 'sevf', appearance: { outfitPalette: 'crimson_oath', hairStyle: 'long' } },
    bossId: 'porkking',
    mainLevelIndex: 5,
  });
  assert.notEqual(castA.castKey, castB.castKey, 'refreshCinematicCast must reflect live player & boss state');

  const pres = createPresentationState({ skipOpening: false, cast: castA });
  assert.equal(pauseOpeningCinematic(pres), true);
  const fBefore = pres.opening.frame;
  stepOpeningBeat(pres, 5);
  assert.equal(pres.opening.frame, fBefore, 'Paused cinematic must not advance frames');
  assert.equal(resumeOpeningCinematic(pres), true);
  stepOpeningBeat(pres, 5);
  assert.ok(pres.opening.frame > fBefore);

  for (const shot of OPENING_SHOT_LIST) {
    const ctx = makeMockCtx();
    ctx.quadraticCurveTo = () => {};
    ctx.createLinearGradient = () => ({ addColorStop() {} });
    ctx.createRadialGradient = () => ({ addColorStop() {} });
    assert.equal(renderDirectedCinematicFrame(ctx, 800, 450, castA, shot, 0.5, 30, {}), true);
    assert.ok(ctx.ops.length > 0);
  }
});

test('T01/T04/T08: KIZUNA.html wires 3-5s clickable load/bake screen & zero BEAT UI labels; server.js aliases /boss-sandbox and ?sandbox=1', () => {
  const html = fs.readFileSync(path.resolve('KIZUNA.html'), 'utf8');
  assert.ok(!html.includes('BEAT I · SAHRA MISSING'), 'Opening UI must remove BEAT I label');
  assert.ok(!html.includes('Next Beat →'), 'Opening UI must remove Next Beat button');
  assert.ok(html.includes('id="btn-descent-continue"'), 'Load/bake screen must expose clickable Continue button');
  assert.ok(html.includes('minBakeMs = 3000'), 'Load/bake screen must enforce 3.0s minimum baking window');
  assert.ok(html.includes('renderDirectedCinematicFrame'), 'KIZUNA.html must call renderDirectedCinematicFrame');

  const srv = fs.readFileSync(path.resolve('server.js'), 'utf8');
  assert.ok(srv.includes('/boss-sandbox'), 'server.js must support /boss-sandbox alias');
  assert.ok(srv.includes('sandbox'), 'server.js must support ?sandbox=1 shortcut');
});
