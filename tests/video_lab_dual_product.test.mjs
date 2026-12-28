import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import {
  CANONICAL_REFERENCE_VIDEOS,
  listReferenceVideosWithStatus,
  analyzeSingleReferenceVideo,
} from '../src/server/gemini_video_analyzer.mjs';
import { CANONICAL_BOSS_ATTACK_SPECS } from '../src/game/boss_attack_catalog.mjs';
import {
  MATERIAL_GRAMMARS,
  createAttackExecutionRecord,
  simulateAttackExecutionTrace,
  exportTraceJson,
  createExecutionTraceRecorder,
} from '../src/game/attack_execution_record.mjs';
import {
  drawMaterialTetherArc,
  drawMaterialAnticipationCue,
  drawMaterialImpactBurst,
  renderVideoLabTraceFrame,
} from '../src/game/material_ascii_vfx.mjs';
import { runNonKizunaDemo } from '../examples/non_kizuna_engine_demo/demo.mjs';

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
    setLineDash() {},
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
    fillText(t) { ops.push(`text:${t}`); },
    drawImage() { ops.push('drawImage'); },
    createLinearGradient() { throw new Error('Per-frame gradient forbidden'); },
    createRadialGradient() { throw new Error('Per-frame gradient forbidden'); },
  };
}

test('Wave 0: 7 canonical YouTube reference videos & honest API_KEY_REQUIRED failure when key unset', async () => {
  assert.equal(CANONICAL_REFERENCE_VIDEOS.length, 7);
  const status = listReferenceVideosWithStatus(process.cwd());
  assert.equal(status.videos.length, 7);
  if (!process.env.GEMINI_API_KEY) {
    assert.equal(status.apiKeyConfigured, false);
    assert.equal(status.videos[0].status, 'API_KEY_REQUIRED');
    await assert.rejects(
      () => analyzeSingleReferenceVideo(process.cwd(), 'midway_of_madness_full'),
      (err) => err && err.code === 'API_KEY_REQUIRED' && err.statusCode === 503
    );
  }
  // Creator Directive: Video Lab UI removed from Sandbox while internal analysis modules remain intact
  assert.equal(fs.existsSync(path.resolve('src/forge/video_lab_panel.mjs')), false, 'Video Lab panel UI must remain removed from Sandbox');
  const studioUiSrc = fs.readFileSync(path.resolve('src/forge/unified_studio_ui.mjs'), 'utf8');
  assert.ok(!studioUiSrc.includes("id: 'video_lab'"), 'Sandbox navigation must not expose Video Lab tab');
  assert.ok(!studioUiSrc.includes('video_lab_panel.mjs'), 'Sandbox UI must not import video_lab_panel.mjs');

  const clientFiles = ['src/forge/unified_studio_ui.mjs', 'src/game/title_citadel_scene.mjs', 'src/game/arena_renderer.mjs'];
  for (const rel of clientFiles) {
    const src = fs.readFileSync(path.resolve(rel), 'utf8');
    assert.ok(!src.includes('@google/genai'), `Client file must never import @google/genai: ${rel}`);
  }

  // Verify title breathing cadence & grounded light pools + zero neon pink mob circle fallback in arena_renderer.mjs
  const titleSrc = fs.readFileSync(path.resolve('src/game/title_citadel_scene.mjs'), 'utf8');
  assert.ok(!titleSrc.includes("ctx.fillText('✦'"), 'Title scene must not draw phantom floating ✦ crystals on empty stone');
  assert.ok(!titleSrc.includes('Math.floor(tick) & 1'), 'Portal animation must not alternate-frame strobe at 30Hz');
  assert.ok(titleSrc.includes('floorSpill'), 'Title braziers & portal must project grounded cobblestone floor spill');

  const arenaSrc = fs.readFileSync(path.resolve('src/game/arena_renderer.mjs'), 'utf8');
  assert.ok(arenaSrc.includes('pillar_brazier_light:190:q'), 'Gameplay arena must include physical pillar brazier light pools');
  assert.ok(arenaSrc.includes('lina_light_strike'), 'Arena renderer must author descending meteor & flame burst for lina_light_strike');
  assert.ok(!arenaSrc.includes("ctx.fillStyle = en.accentHex || '#fb7185';\n        ctx.beginPath();\n        ctx.arc(en.x, en.y, en.hurtboxRadius"), 'Arena renderer must not draw solid pink circle fallback for mobs');
});

test('Wave 1: 1:1 dense ASCII Citadel master plate exists with semantic animation groups', () => {
  const platePath = path.resolve('src/assets/ascii_plates/title_citadel.plate.json');
  assert.ok(fs.existsSync(platePath));
  const plate = JSON.parse(fs.readFileSync(platePath, 'utf8'));
  assert.equal(plate.cols, 230);
  assert.equal(plate.rows, 96);
  assert.ok(Array.isArray(plate.animCells) && plate.animCells.length > 3000);
  assert.ok(plate.anchors?.fireL && plate.anchors?.fireR && plate.anchors?.portal);
});

test('Wave 2 & 5: All 210 canonical boss attacks pass AttackExecutionRecord parity gates', () => {
  const bossIds = Object.keys(CANONICAL_BOSS_ATTACK_SPECS);
  assert.equal(bossIds.length, 30);
  let total = 0;
  const recorder = createExecutionTraceRecorder(16);
  for (const bid of bossIds) {
    for (const [aid, spec] of Object.entries(CANONICAL_BOSS_ATTACK_SPECS[bid] || {})) {
      total++;
      const rec = createAttackExecutionRecord({ bossId: bid, attackId: aid, spec, seed: 1337, sourceX: 200, sourceY: 320, targetX: 460, targetY: 320 });
      const trace = simulateAttackExecutionTrace(rec, { targetMode: 'intercept' });
      assert.equal(trace.metrics.gatesPassed, true, `${bid}:${aid} failed parity: ${JSON.stringify(trace.metrics)} / ${rec.ROOT_CAUSES}`);
      assert.equal(trace.metrics.hasNaN, false);
      assert.equal(trace.metrics.falseSafeDamageCount, 0);
      assert.equal(trace.metrics.duplicateDamageCount, 0);
      assert.ok(MATERIAL_GRAMMARS[rec.MATERIAL_GRAMMAR]);
      if (total <= 16) recorder.push(trace);
    }
  }
  assert.equal(total, 210);
  assert.equal(recorder.list().length, 16);
  const exported = JSON.parse(exportTraceJson(recorder.list()[0]));
  assert.ok(exported.record?.ATTACK_ID && Array.isArray(exported.frames));
});

test('Wave 3: Material ASCII VFX renders tethers, anticipation cues, impacts & Video Lab frames with zero gradients', () => {
  const ctx = makeMockCtx();
  assert.equal(drawMaterialTetherArc(ctx, 100, 100, 300, 140, 'ELASTIC', 12), true);
  assert.equal(drawMaterialTetherArc(ctx, 100, 100, 300, 140, 'METAL', 12), true);
  assert.equal(drawMaterialTetherArc(ctx, 100, 100, 300, 140, 'LIGHTNING', 12), true);
  assert.equal(drawMaterialAnticipationCue(ctx, 100, 100, 'METAL', 0.5, 8, 24), true);
  assert.equal(drawMaterialImpactBurst(ctx, 200, 200, 'ICE', 0.4, 15, 28), true);
  assert.equal(drawMaterialImpactBurst(ctx, 200, 200, 'FIRE', 0.4, 15, 28), true);
  const rec = createAttackExecutionRecord({ bossId: 'isoka', attackId: 'A05', spec: CANONICAL_BOSS_ATTACK_SPECS.isoka.A05 });
  const trace = simulateAttackExecutionTrace(rec, { targetMode: 'intercept' });
  assert.equal(renderVideoLabTraceFrame(ctx, 680, 320, trace, 6, { showTrajectory: true, showTelegraph: true, showHitboxes: true, showDamage: true, compareLegacy: true }), true);
  assert.ok(ctx.ops.length > 20);
});

test('Wave 6: Standalone non-KIZUNA demo runs cleanly and dual release manifest reports zero leakage', () => {
  const demo = runNonKizunaDemo(4242);
  assert.equal(demo.ok, true);
  assert.equal(demo.exportReloadOk, true);
  assert.equal(demo.spawnedCount, 1);
  assert.ok(demo.hitTick !== null);

  const demoSrc = fs.readFileSync(path.resolve('examples/non_kizuna_engine_demo/demo.mjs'), 'utf8');
  assert.ok(!/from\s+['"][^'"]*(?:game\/|shared\/|forge\/)/.test(demoSrc), 'Non-KIZUNA demo must only import src/engine/index.mjs');

  const dualManifestPath = path.resolve('pipeline/releases/dual_release_manifest.json');
  if (fs.existsSync(dualManifestPath)) {
    const dual = JSON.parse(fs.readFileSync(dualManifestPath, 'utf8'));
    assert.equal(dual.dualReleaseOk, true);
    assert.equal(dual.productA.strippedToolsAbsent, true);
    assert.equal(dual.productB.coreLeakageHits.length, 0);
  }
});
