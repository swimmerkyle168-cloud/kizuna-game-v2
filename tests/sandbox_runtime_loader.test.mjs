import test from 'node:test';
import assert from 'node:assert/strict';

import {
  resolveSandboxParityBadgeState,
  drawSandboxRenderErrorBox,
  applyBossBundleToData,
  mountSandboxRuntimeBridge,
} from '../src/forge/sandbox_runtime_loader.mjs';

test('resolveSandboxParityBadgeState rejects VERIFIED when shader unhealthy or viewport blank or hash mismatched', () => {
  const healthy = resolveSandboxParityBadgeState({
    manifestHashes: { sandboxHash: 'aaa', runtimeHash: 'aaa', ledgerHash: 'aaa' },
    shaderDiag: { healthy: true },
    canvasWidth: 960,
    canvasHeight: 540,
    renderError: null,
  });
  assert.equal(healthy.ok, true);
  assert.equal(healthy.text, 'PARITY: VERIFIED');
  assert.equal(healthy.badgeClass, 'badge approved');

  const shaderFail = resolveSandboxParityBadgeState({
    manifestHashes: { sandboxHash: 'aaa', runtimeHash: 'aaa', ledgerHash: 'aaa' },
    shaderDiag: { healthy: false },
    canvasWidth: 960,
    canvasHeight: 540,
  });
  assert.equal(shaderFail.ok, false);
  assert.equal(shaderFail.text, 'SHADER DIAGNOSTIC');
  assert.equal(shaderFail.badgeClass, 'badge fail');

  const blankViewport = resolveSandboxParityBadgeState({
    manifestHashes: { sandboxHash: 'aaa', runtimeHash: 'aaa', ledgerHash: 'aaa' },
    shaderDiag: { healthy: true },
    canvasWidth: 0,
    canvasHeight: 0,
    renderError: 'boom',
  });
  assert.equal(blankViewport.ok, false);
  assert.equal(blankViewport.text, 'VIEWPORT RENDER ERROR');

  const hashFail = resolveSandboxParityBadgeState({
    manifestHashes: { sandboxHash: 'aaa', runtimeHash: 'bbb', ledgerHash: 'aaa' },
    shaderDiag: { healthy: true },
    canvasWidth: 960,
    canvasHeight: 540,
  });
  assert.equal(hashFail.ok, false);
  assert.equal(hashFail.text, 'FAIL_SANDBOX_FIXTURE_PARITY');
});

test('drawSandboxRenderErrorBox paints non-blank diagnostic panel and applyBossBundleToData maps frost/batch1/stage2 cleanly', () => {
  const rects = [];
  const texts = [];
  const mockCtx = {
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    font: '',
    save() {},
    restore() {},
    fillRect(x, y, w, h) { rects.push({ x, y, w, h }); },
    strokeRect() {},
    fillText(t) { texts.push(t); },
  };
  assert.equal(drawSandboxRenderErrorBox(mockCtx, 640, 360, 'Simulated GLSL failure'), true);
  assert.equal(rects.length, 1);
  assert.ok(texts.some((t) => t.includes('SANDBOX VIEWPORT DIAGNOSTIC')));
  assert.ok(texts.some((t) => t.includes('Simulated GLSL failure')));

  const DATA = { manifestHashes: {}, stage2: {} };
  const fakeBundle = {
    neutral: { body_authority_version: 'TEST_V1' },
    calRuntime: { ok: true },
    dirCycles: { S: {} },
    projectiles: { byKey: {} },
    hdProjectiles: { byAttack: {} },
  };
  const frostRes = applyBossBundleToData(DATA, 'frost', fakeBundle, { attacks: [] }, {
    selectedBossId: 'frost',
    proj2: { frozen_visual_candidate: { orb_ascii_frame_hash: '1234567890abcdef_extra' } },
  });
  assert.equal(frostRes.shouldRender, true);
  assert.equal(DATA.frostRevisedNeutral, fakeBundle.neutral);
  assert.equal(DATA.manifestHashes.sandboxHash, '1234567890abcdef');

  const roninRes = applyBossBundleToData(DATA, 'ronin', fakeBundle, null, {
    isBatch1: true,
    canonicalSelectedKey: 'ronin',
  });
  assert.equal(roninRes.shouldRender, true);
  assert.equal(DATA.roninNeutral, fakeBundle.neutral);

  const gkRes = applyBossBundleToData(DATA, 'gatekeeper', fakeBundle, null, { selectedBossId: 'gatekeeper' });
  assert.equal(gkRes.shouldRender, true);
  assert.equal(DATA.stage2.gatekeeper.neutral, fakeBundle.neutral);

  const mockWin = {};
  const mounted = mountSandboxRuntimeBridge(mockWin);
  assert.equal(mounted.resolveSandboxParityBadgeState, resolveSandboxParityBadgeState);
  assert.equal(mockWin.__KIZUNA_SANDBOX_RUNTIME__, mounted);
});
