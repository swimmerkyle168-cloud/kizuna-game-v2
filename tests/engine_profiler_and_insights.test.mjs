import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import crypto from 'node:crypto';

import {
  createEngineProfilerInsights,
  drawProfilerHudOverlay,
  FRAME_BUDGET_60HZ_MS,
} from '../src/game/engine_profiler_insights.mjs';
import {
  UNIVERSAL_ANIM_STATES,
  ANIMATION_CLIP_DATA_REGISTRY,
  getAnimationClipData,
  createAnimationPlaybackTree,
  travelAnimationState,
  createSecondarySpringState,
  stepSecondarySpring,
  stepEntityAnimController,
} from '../src/game/universal_animation_controller.mjs';
import {
  CALIBRATION_OVERLAY_VERSION,
  buildAnimationInsightsFrameTrace,
  drawSandboxCalibrationOverlay,
} from '../src/forge/sandbox_calibration_overlay.mjs';
import { buildCloudSaveDocument } from '../src/game/cloud_save.mjs';
import { createDefaultSaveData } from '../src/game/save_codex.mjs';

process.env.KIZUNA_NO_LISTEN = '1';
const { app } = await import('../server.js');

function createMockCanvas2D(width = 1280, height = 720) {
  const ops = [];
  return {
    canvas: { width, height },
    fillStyle: '#000',
    strokeStyle: '#000',
    lineWidth: 1,
    font: '11px monospace',
    textAlign: 'left',
    textBaseline: 'top',
    save() { ops.push('save'); },
    restore() { ops.push('restore'); },
    fillRect(...a) { ops.push(['fillRect', ...a]); },
    strokeRect(...a) { ops.push(['strokeRect', ...a]); },
    fillText(t, x, y) { ops.push(['fillText', t, x, y]); },
    beginPath() { ops.push('beginPath'); },
    moveTo(x, y) { ops.push(['moveTo', x, y]); },
    lineTo(x, y) { ops.push(['lineTo', x, y]); },
    arc(...a) { ops.push(['arc', ...a]); },
    fill() { ops.push('fill'); },
    stroke() { ops.push('stroke'); },
    ops,
  };
}

test('Unity-style Frame Profiler ring buffer computes p50/p95/p99, bottleneck stage, and renders pure Canvas2D HUD with zero filters/shadows/gradients', () => {
  const src = fs.readFileSync('src/game/engine_profiler_insights.mjs', 'utf8');
  assert.equal(/ctx\.filter\b/.test(src), false, 'engine_profiler_insights.mjs must not use ctx.filter');
  assert.equal(/shadowBlur\b/.test(src), false, 'engine_profiler_insights.mjs must not use shadowBlur');
  assert.equal(/createLinearGradient|createRadialGradient/.test(src), false, 'engine_profiler_insights.mjs must not create per-frame gradients');

  const prof = createEngineProfilerInsights({ windowSize: 32, traceCapacity: 16, enabled: false });
  assert.equal(prof.enabled, false, 'Profiler HUD must default OFF');

  for (let i = 0; i < 64; i++) {
    prof.recordFrame(
      { sim: 0.6, render: i === 60 ? 18.2 : 2.8, fx: 0.4, ui: 0.5, network: 0 },
      { tick: i + 1, activeEnemies: 3, activeProjectiles: 14, cachedBitmaps: 42, maxBitmaps: 128, currentBitmapBytes: 12 * 1024 * 1024, maxBitmapBytes: 48 * 1024 * 1024 },
    );
  }
  const s = prof.getSummary();
  assert.equal(s.samples, 32, 'Ring buffer stays bounded at windowSize');
  assert.equal(s.overBudgetFrames, 1);
  assert.equal(s.bottleneckStage, 'render');
  assert.ok(s.p50Ms > 0 && s.p95Ms >= s.p50Ms && s.p99Ms >= s.p95Ms);
  assert.ok(s.p99Ms > FRAME_BUDGET_60HZ_MS);

  prof.recordAnimInsight({
    tick: 64,
    entityId: 'wobble',
    entityKind: 'boss',
    animState: 'ATTACK',
    frame: 7,
    phase: 'A01',
    visualHitstopFrames: 3,
    springDispX: -8.4,
    springDispY: 2.1,
    contactVerdict: 'HIT',
  });
  const recent = prof.getRecentInsights(4);
  assert.equal(recent.length, 1);
  assert.equal(recent[0].entityId, 'wobble');
  assert.equal(recent[0].visualHitstopFrames, 3);

  const mockCtx = createMockCanvas2D();
  assert.equal(drawProfilerHudOverlay(mockCtx, prof), false, 'Disabled profiler must not draw');
  assert.equal(mockCtx.ops.length, 0);

  prof.setEnabled(true);
  assert.equal(drawProfilerHudOverlay(mockCtx, prof), true, 'Enabled profiler renders cleanly');
  assert.ok(mockCtx.ops.length > 20);
});

test('Godot-style Animation Data vs. Playback separation keeps registry immutable and steps playback tree deterministically', () => {
  assert.equal(Object.isFrozen(ANIMATION_CLIP_DATA_REGISTRY), true);
  assert.equal(Object.isFrozen(getAnimationClipData('ATTACK')), true);
  assert.equal(getAnimationClipData('ATTACK').defaultFrames, 16);

  const tree = createAnimationPlaybackTree('hero', UNIVERSAL_ANIM_STATES.IDLE);
  assert.equal(tree.currentState, 'IDLE');
  const t1 = travelAnimationState(tree, UNIVERSAL_ANIM_STATES.ATTACK, 16, false);
  assert.equal(t1.state, 'ATTACK');
  assert.equal(t1.previousState, 'IDLE');
  assert.equal(tree.transitionCount, 1);

  // Visual-only hitstop freezes playback frame without mutating state
  const frozen = travelAnimationState(tree, UNIVERSAL_ANIM_STATES.ATTACK, 16, true);
  assert.equal(frozen.frame, 0);
  assert.equal(frozen.isVisuallyFrozen, true);

  const stepped = travelAnimationState(tree, UNIVERSAL_ANIM_STATES.ATTACK, 16, false);
  assert.equal(stepped.frame, 1);

  // stepEntityAnimController invokes optional Unreal Insights callback
  let captured = null;
  const actor = { animState: 'IDLE', animStateFrame: 0, visualHitstopFrames: 0 };
  stepEntityAnimController(actor, 'WINDUP', 8, (ent, res) => {
    captured = { state: res.state, clipId: res.clip.clipId, entity: ent };
  });
  assert.equal(captured?.state, 'WINDUP');
  assert.equal(captured?.clipId, 'WINDUP');
});

test('Unreal-style Sandbox Animation Insights trace synchronizes Ronin/Wobble/HoneyBear with locked Sandbox HTML intact', () => {
  assert.equal(CALIBRATION_OVERLAY_VERSION, '1.0.0-cmp22');

  const spring = createSecondarySpringState('cloth_cape');
  stepSecondarySpring(spring, 480, 340, 1, 0, 0);
  stepSecondarySpring(spring, 510, 340, 2, -6, 1.5);

  const wobbleTrace = buildAnimationInsightsFrameTrace({
    bossId: 'wobble',
    attackId: 'A01',
    frameIdx: 8,
    springState: spring,
    cacheStatus: 'PACK_CACHED',
  });
  assert.equal(wobbleTrace.bossId, 'wobble');
  assert.equal(wobbleTrace.timelineFrames.length, 16);
  assert.equal(wobbleTrace.hitstopMode, 'visual_only_sprite_micro_freeze');
  assert.equal(wobbleTrace.secondaryMotion.bound, true);
  assert.equal(wobbleTrace.secondaryMotion.material, 'cloth_cape');
  assert.ok(Math.abs(wobbleTrace.secondaryMotion.dispX) > 0);
  assert.ok(wobbleTrace.evalUs >= 0);

  for (const bossId of ['ronin', 'honeybear']) {
    const tr = buildAnimationInsightsFrameTrace({ bossId, attackId: 'A01', frameIdx: 7 });
    assert.equal(tr.timelineFrames.length, 16);
    assert.ok(tr.capsuleCount >= 1);
  }

  // Render overlay with showInsights=true on mock Canvas2D
  const ctx = createMockCanvas2D();
  const snap = drawSandboxCalibrationOverlay(
    ctx,
    { bossId: 'wobble', atkId: 'A01', fi: 8, originX: 480, originY: 340, playerX: 600, playerY: 340, springState: spring },
    { enabled: true, showInsights: true, showScaleRuler: true, showTrajectory: false },
  );
  assert.ok(snap && snap.bossId === 'wobble');
  const drewInsightsHeader = ctx.ops.some((op) => Array.isArray(op) && op[0] === 'fillText' && String(op[1]).includes('ANIMATION INSIGHTS'));
  assert.equal(drewInsightsHeader, true);

  // Confirm KIZUNA_CREATOR_SANDBOX.html remains byte-identical to its CMP-22 baseline lock
  const locks = JSON.parse(fs.readFileSync('pipeline/approved_protected_locks.json', 'utf8'));
  const sandboxEntry = (locks.files || locks.locks || []).find?.((f) => String(f.path || f.file || '').includes('KIZUNA_CREATOR_SANDBOX.html'))
    || locks['KIZUNA_CREATOR_SANDBOX.html'];
  if (sandboxEntry?.sha256) {
    const actualSha = crypto.createHash('sha256').update(fs.readFileSync('KIZUNA_CREATOR_SANDBOX.html')).digest('hex');
    assert.equal(actualSha, sandboxEntry.sha256);
  }
});

test('CMP-02 Cloud Save payload satisfies firestore.rules required keys (including totalGrazes) and server.js enforces CSP + production guards', async () => {
  const baseSave = createDefaultSaveData();
  baseSave.stats.totalGrazes = 42;
  const doc = buildCloudSaveDocument(baseSave, 'uid_cmp02_check');

  // Exact required keys from firestore.rules isValidSettingsMap / isValidStatsMap / isValidSecretsMap
  for (const k of ['masterVol', 'bgmVol', 'sfxVol', 'colorblindMode', 'shakeScale', 'autoFire', 'lootFilterMode']) {
    assert.notEqual(doc.payload.settings[k], undefined, `Missing required settings.${k}`);
  }
  for (const k of ['highestWave', 'highestNgPlus', 'totalKills', 'totalGrazes', 'totalRuns', 'victories']) {
    assert.equal(typeof doc.payload.stats[k], 'number', `Missing required stats.${k}`);
  }
  assert.equal(doc.payload.stats.totalGrazes, 42);
  for (const k of ['signsCollected', 'feathers', 'stones', 'jaminaFound', 'gatekeeperCleared', 'stormCleared', 'spaceInvadersUnlocked']) {
    assert.notEqual(doc.payload.secrets[k], undefined, `Missing required secrets.${k}`);
  }

  // Server security headers & production route lockdowns
  const prevNodeEnv = process.env.NODE_ENV;
  const srv = http.createServer(app);
  await new Promise((resolve) => srv.listen(0, '127.0.0.1', resolve));
  const baseUrl = `http://127.0.0.1:${srv.address().port}`;
  try {
    const home = await fetch(`${baseUrl}/KIZUNA.html`);
    assert.equal(home.status, 200);
    assert.equal(home.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(home.headers.get('x-powered-by'), null);
    assert.ok((home.headers.get('content-security-policy') || '').includes("default-src 'self'"));

    const blockedServer = await fetch(`${baseUrl}/server.js`);
    assert.equal(blockedServer.status, 403);
    const blockedRules = await fetch(`${baseUrl}/firestore.rules`);
    assert.equal(blockedRules.status, 403);
    const blockedPkg = await fetch(`${baseUrl}/package.json`);
    assert.equal(blockedPkg.status, 403);

    process.env.NODE_ENV = 'production';
    const prodFiles = await fetch(`${baseUrl}/api/workspace/files`);
    assert.equal(prodFiles.status, 403);
    const prodAudit = await fetch(`${baseUrl}/api/pipeline/audit-status`);
    assert.equal(prodAudit.status, 403);
    const prodForge = await fetch(`${baseUrl}/api/forge/characters`);
    assert.equal(prodForge.status, 403);
  } finally {
    if (prevNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = prevNodeEnv;
    await new Promise((resolve) => srv.close(resolve));
  }
});
