import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';

import {
  CALIBRATION_OVERLAY_VERSION,
  buildTimelineEventInspector,
  recordAttackTrajectory,
  computeCalibrationAccuracyHeatmap,
  evaluateCalibrationSnapshot,
  drawSandboxCalibrationOverlay,
  createSandboxCalibrationController,
} from '../src/forge/sandbox_calibration_overlay.mjs';
import { WORLD_UNIT_PX, HERO_RENDER_SCALES } from '../src/game/scale_projection_contract.mjs';

function makeMockCanvas2D() {
  const ops = [];
  return {
    ops,
    strokeStyle: '',
    fillStyle: '',
    lineWidth: 1,
    font: '',
    save() { ops.push('save'); },
    restore() { ops.push('restore'); },
    beginPath() { ops.push('beginPath'); },
    moveTo(x, y) { ops.push(['moveTo', x, y]); },
    lineTo(x, y) { ops.push(['lineTo', x, y]); },
    arc(x, y, r) { ops.push(['arc', x, y, r]); },
    stroke() { ops.push('stroke'); },
    fillRect(x, y, w, h) { ops.push(['fillRect', x, y, w, h]); },
    strokeRect(x, y, w, h) { ops.push(['strokeRect', x, y, w, h]); },
    fill() { ops.push('fill'); },
    fillText(t) { ops.push(['fillText', t]); },
  };
}

test('CMP-22: Timeline Event Inspector & Trajectory Recorder run live production spatial math across 16 frames', () => {
  assert.equal(CALIBRATION_OVERLAY_VERSION, '1.0.0-cmp22');

  const inspector = buildTimelineEventInspector('ronin', 'A01', 16);
  assert.equal(inspector.totalFrames, 16);
  assert.equal(inspector.frames.length, 16);
  assert.equal(inspector.hasCalibratedProfile, true);
  assert.ok(inspector.activeFrameCount >= 1);
  assert.equal(inspector.unwarnedDamageFrames, 0);

  const trace = recordAttackTrajectory({
    bossId: 'wobble',
    attackId: 'A01',
    originX: 480,
    originY: 340,
    aimAngle: 0,
    scale: 1.0,
  });
  assert.equal(trace.worldUnitPx, WORLD_UNIT_PX);
  assert.equal(trace.samples.length, 16);
  assert.ok(trace.maxTipReachPx > 0);
  assert.ok(trace.maxTipReachWu > 0);
  assert.ok(trace.reachAudit && typeof trace.reachAudit.status === 'string');
});

test('CMP-22: Live Sev/SevF 1.0x snapshot & Accuracy Heatmap enforce 2.5D heightZ clearance and 85% inner hurtbox', () => {
  const groundedSnap = evaluateCalibrationSnapshot({
    bossId: 'ronin',
    attackId: 'A01',
    originX: 480,
    originY: 340,
    playerX: 560,
    playerY: 340,
    playerGender: 'female',
    playerForm: 'base',
    playerBaseZ: 0,
    frameIdx: 8,
    scale: 1.0,
  });
  assert.equal(groundedSnap.worldUnitPx, 64);
  assert.equal(groundedSnap.hero.label, 'SevF');
  assert.equal(groundedSnap.hero.renderScale, HERO_RENDER_SCALES.humanoidBaseline);
  assert.ok(groundedSnap.hero.sockets.GROUND_ANCHOR);
  assert.ok(groundedSnap.hero.sockets.NECK);
  assert.ok(groundedSnap.hero.sockets.LEFT_HAND);
  assert.ok(groundedSnap.hero.sockets.RIGHT_HAND);

  // Flying high above blade elevation must clear vertically via evaluateWorld25DWeaponContact
  const airborneSnap = evaluateCalibrationSnapshot({
    bossId: 'ronin',
    attackId: 'A01',
    originX: 480,
    originY: 340,
    playerX: 560,
    playerY: 340,
    playerBaseZ: 180,
    frameIdx: 8,
    scale: 1.0,
  });
  assert.equal(airborneSnap.contact.hit, false);
  assert.ok(airborneSnap.contact.elevationGapZ > 0);

  const heatmap = computeCalibrationAccuracyHeatmap({
    bossId: 'honeybear',
    attackId: 'A01',
    originX: 480,
    originY: 340,
    aimAngle: 0,
    frameIdx: 8,
    scale: 1.0,
    stepPx: 32,
  });
  assert.ok(heatmap.counts.total > 100);
  assert.ok(heatmap.precisionPct >= 0 && heatmap.precisionPct <= 100);
  assert.ok(heatmap.iouPct >= 0 && heatmap.iouPct <= 100);
});

test('CMP-22: Overlay renders cleanly on Canvas2D, toggles via controller & preserves byte-identical Sandbox mirror', () => {
  const ctx = makeMockCanvas2D();
  const ctrl = createSandboxCalibrationController({
    sandbox: {
      getState: () => ({ selectedBossId: 'ronin', selectedAttackId: 'A01', selectedFrame: 8, playerForm: 'werewolf', scaleMode: '1.0x' }),
      setScaleMode: () => {},
    },
  });
  assert.equal(ctrl.getState().enabled, false);
  assert.equal(ctrl.drawOnCanvas(ctx, { bossId: 'ronin', atkId: 'A01', fi: 8 }), null);

  ctrl.setEnabled(true);
  ctrl.setOptions({ showHeatmap: true, showTrajectory: true, showScaleRuler: true });
  const snap = ctrl.drawOnCanvas(ctx, {
    bossId: 'ronin',
    atkId: 'A01',
    fi: 8,
    groundOriginX: 480,
    groundOriginY: 340,
    playerX: 590,
    playerY: 340,
    playerGender: 'male',
    playerForm: 'werewolf',
    scaleMul: 1.0,
  });
  assert.ok(snap !== null);
  assert.equal(snap.hero.renderScale, HERO_RENDER_SCALES.werewolfBeast);
  assert.ok(ctx.ops.some((op) => Array.isArray(op) && op[0] === 'fillText' && op[1].includes('CMP-22 CALIBRATION')));

  // Verify drawSandboxCalibrationOverlay direct invocation
  const direct = drawSandboxCalibrationOverlay(ctx, { bossId: 'brinebeard', atkId: 'A01', fi: 7 }, { enabled: true });
  assert.ok(direct !== null);

  // Confirm CMP-22 SHA-256 lock on immutable pre-upgrade Sandbox archive
  const locks = JSON.parse(fs.readFileSync('pipeline/approved_protected_locks.json', 'utf8'));
  const archiveRel = 'pipeline/archive/KIZUNA_CREATOR_SANDBOX.pre_upgrade.html';
  const archiveBuf = fs.readFileSync(archiveRel);
  const archiveSha = crypto.createHash('sha256').update(archiveBuf).digest('hex');
  assert.equal(archiveSha, locks.files[archiveRel].sha256, 'Immutable pre-upgrade KIZUNA_CREATOR_SANDBOX archive must match CMP-22 SHA-256 lock');
  const rootBuf = fs.readFileSync('KIZUNA_CREATOR_SANDBOX.html');
  assert.ok(rootBuf.toString('utf8').includes('/src/forge/sandbox_calibration_overlay.mjs'));
  assert.ok(rootBuf.toString('utf8').includes('window.__KIZUNA_CALIBRATION_OVERLAY__'));
});
