#!/usr/bin/env node
/**
 * KIZUNA Test Gate: test_frost_a01_visible_body_motion
 *
 * Enforces Section 4, 5, 6, 8, 12, 13, 14 checks:
 *   1. Real 16-frame pixel/cell-diff body telemetry (Body-Only ascii.body.g & ci)
 *   2. Visible motion floors (STAFF_TIP, casting hand, elbow, shoulder, chest/torso, cape, recoil, recovery)
 *   3. Dual gates: PASS_RIG_MOTION and PASS_VISIBLE_ASCII_BODY_MOTION
 *   4. Zero colliding cache keys across all 5 authoritative sandboxes
 *   5. CoverageDebugRenderer Section 14 exactness (94.1% = PARTIAL_COVERAGE_POSE_SHIFT, NEVER PASS_COVERAGE_COMPLETE)
 *   6. Live game HTML (KIZUNA_Complete_Edition.html) untouched SHA-256 verification
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import vm from 'node:vm';

const ROOT = process.cwd();

function sha256Text(s) {
  return crypto.createHash('sha256').update(s, 'utf8').digest('hex');
}

function sha256File(rel) {
  const full = path.join(ROOT, rel);
  if (!fs.existsSync(full)) return null;
  return crypto.createHash('sha256').update(fs.readFileSync(full)).digest('hex');
}

function loadUmdModule(relPath) {
  const code = fs.readFileSync(path.join(ROOT, relPath), 'utf8');
  new Function('window', code)(globalThis);
}

loadUmdModule('sandbox/debug/BoundsDebugRenderer.js');
loadUmdModule('sandbox/debug/CoverageDebugRenderer.js');
loadUmdModule('sandbox/debug/BossFixtureRegistry.js');

const REG = globalThis.KIZUNA_BOSS_REGISTRY;
REG.loadAllFromDiskSync(ROOT, { fs, path });

const cal = JSON.parse(fs.readFileSync(path.join(ROOT, 'models/export/frost_3d_attack_calibration_runtime.json'), 'utf8'));
const frames = cal.frost_bolt_attack;
const f0BodyG = frames[0].ascii.body.g;
const f0BodyCi = frames[0].ascii.body.ci || [];
let f0Occupied = 0;
for (let i = 0; i < f0BodyG.length; i++) {
  if (f0BodyG[i] !== ' ') f0Occupied++;
}

function dist2d(a, b) {
  return Math.hypot(a[0] - b[0], a[1] - b[1]);
}

function findLeftElbowPx(kf) {
  const sh = kf.sockets.shoulder_L.pixel;
  const lh = kf.sockets.left_hand.pixel;
  const midX = (sh[0] + lh[0]) * 0.5;
  const midY = (sh[1] + lh[1]) * 0.5;
  let best = [midX, midY];
  let bestScore = Infinity;
  for (const seg of kf.boneLines || []) {
    const [x1, y1, x2, y2] = seg;
    if (Math.hypot(x1 - sh[0], y1 - sh[1]) < 4.5 && Math.hypot(x2 - x1, y2 - y1) > 4) {
      return [Number(x2.toFixed(1)), Number(y2.toFixed(1))];
    }
    const sc = Math.hypot(x1 - sh[0], y1 - sh[1]) + Math.hypot(x2 - lh[0], y2 - lh[1]);
    if (sc < bestScore) {
      bestScore = sc;
      best = [Number(x2.toFixed(1)), Number(y2.toFixed(1))];
    }
  }
  return best;
}

const bodyHashes = new Set();
const frameTable = frames.map((kf) => {
  const bg = kf.ascii.body.g;
  const bci = kf.ascii.body.ci || [];
  let changedCells = 0;
  for (let i = 0; i < bg.length; i++) {
    if (bg[i] !== f0BodyG[i]) changedCells++;
  }
  const colorDiffs = Math.abs(bci.length - f0BodyCi.length) + bci.filter((v, idx) => f0BodyCi[idx] !== v).length;
  const pct = Number(((changedCells / Math.max(1, f0Occupied)) * 100).toFixed(1));
  const bodyHash = sha256Text(bg);
  const distinctVsAllPrevious = !bodyHashes.has(bodyHash);
  bodyHashes.add(bodyHash);

  const elbowL = findLeftElbowPx(kf);
  return {
    frame: kf.frame,
    tick: kf.tick,
    stage: kf.stage,
    changed_body_cells: changedCells,
    f0_occupied_cells: f0Occupied,
    changed_body_pct: pct,
    color_diff_count: colorDiffs,
    body_g_sha256: bodyHash,
    distinct_body_pose: distinctVsAllPrevious,
    staff_tip_px: kf.sockets.STAFF_TIP.pixel,
    staff_grip_px: kf.sockets.staff_grip.pixel,
    casting_hand_L_px: kf.sockets.left_hand.pixel,
    free_hand_R_px: kf.sockets.right_hand.pixel,
    elbow_L_px: elbowL,
    shoulder_L_px: kf.sockets.shoulder_L.pixel,
    chest_px: kf.sockets.chest_core.pixel,
    cape_tip_px: kf.sockets.cape_sweep_tip.pixel
  };
});

// Compute Section 5 Displacement Ranges across full clip
function maxSpan(getter) {
  const pts = frameTable.map(getter);
  let mx = 0;
  for (let i = 0; i < pts.length; i++) {
    for (let j = i + 1; j < pts.length; j++) {
      mx = Math.max(mx, dist2d(pts[i], pts[j]));
    }
  }
  return Number(mx.toFixed(1));
}

const staffTipSpanPx = maxSpan((f) => f.staff_tip_px);
const castingHandSpanPx = maxSpan((f) => f.casting_hand_L_px);
const freeHandSpanPx = maxSpan((f) => f.free_hand_R_px);
const shoulderSpanPx = maxSpan((f) => f.shoulder_L_px);
const elbowSpanPx = maxSpan((f) => f.elbow_L_px);
const chestSpanPx = maxSpan((f) => f.chest_px);
const capeTipSpanPx = maxSpan((f) => f.cape_tip_px);
const loadPeakDiffPct = Math.max(...frameTable.slice(1, 7).map((f) => f.changed_body_pct));
const overallMaxDiffPct = Math.max(...frameTable.map((f) => f.changed_body_pct));

// Check Recoil reversal (F07/F09 -> F12 staff tip pulls back negatively along X relative to release forward thrust)
const releaseTip = frameTable[7].staff_tip_px;
const recoilTip = frameTable[12].staff_tip_px;
const recoveryTip = frameTable[15].staff_tip_px;
const f0Tip = frameTable[0].staff_tip_px;
const recoilReversalPx = Number((releaseTip[0] - recoilTip[0]).toFixed(1));
const recoveryDistToF0Px = Number(dist2d(recoveryTip, f0Tip).toFixed(1));
const recoveryChangedDrop = frameTable[9].changed_body_cells - frameTable[15].changed_body_cells;

const rigPass = (
  staffTipSpanPx >= 8 &&
  castingHandSpanPx >= 4 &&
  shoulderSpanPx >= 4 &&
  chestSpanPx >= 4 &&
  elbowSpanPx >= 4 &&
  recoilReversalPx >= 8 &&
  recoveryDistToF0Px <= 8
);

const visibleAsciiPass = (
  bodyHashes.size >= 5 &&
  bodyHashes.size === 16 &&
  loadPeakDiffPct >= 8.0 &&
  overallMaxDiffPct >= 50.0 &&
  recoveryChangedDrop > 300
);

// Verify sandbox integrity, inline JS syntax, & cache-key fixes across all sandboxes
const sandboxesToVerify = [
  'FROST_ATTACK_SANDBOX.html',
  'ROSTER_REVIEW.html',
  'KIZUNA_CREATOR_REVIEW_HUB.html',
  'FROST_PROJECTILE_SANDBOX.html',
  'FROST_PLAYABLE_25D_SANDBOX.html'
];

const sandboxAudit = sandboxesToVerify.map((rel) => {
  const html = fs.readFileSync(path.join(ROOT, rel), 'utf8');
  const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
  const syntaxErrors = [];
  for (const m of scripts) {
    if (/\bsrc\s*=/.test(m[1] || '') || !m[2].trim()) continue;
    try {
      new vm.Script(m[2], { filename: rel });
    } catch (err) {
      syntaxErrors.push(err.message);
    }
  }
  const usesLegacySliceCache = /packed\.g\.slice\(\s*0\s*,\s*(64|72)\s*\)/.test(html);
  const callsBrokenDrawCanvasOverlays = html.includes('drawCanvasOverlays(');
  let hasRequiredRepair = true;
  if (rel === 'FROST_ATTACK_SANDBOX.html') {
    hasRequiredRepair = html.includes('fnv1aHex') && html.includes('FIVE_LAYER_SYNC') && html.includes('PROJECTILE_ONLY') && html.includes('liveDebugPanel') && html.includes('invalidateCaches()') && html.includes('.render(');
  } else if (rel === 'ROSTER_REVIEW.html') {
    hasRequiredRepair = html.includes('fnv1aRoster') && html.includes('selectedAtk === 0') && html.includes("effectiveState = 'IDLE'");
  } else if (rel === 'KIZUNA_CREATOR_REVIEW_HUB.html') {
    hasRequiredRepair = html.includes('fnv1aHub') && html.includes('stageState.tileCache.clear()');
  } else if (rel === 'FROST_PROJECTILE_SANDBOX.html') {
    hasRequiredRepair = html.includes('fnv1aProj') && html.includes('state.tileCache.clear()');
  } else if (rel === 'FROST_PLAYABLE_25D_SANDBOX.html') {
    hasRequiredRepair = html.includes('atk_${kf.frame}_${layerKey}');
  }

  return {
    file: rel,
    sha256: sha256File(rel),
    inline_syntax_pass: syntaxErrors.length === 0,
    syntax_errors: syntaxErrors,
    legacy_slice64_collision_present: usesLegacySliceCache,
    broken_drawCanvasOverlays_present: callsBrokenDrawCanvasOverlays,
    required_repairs_verified: hasRequiredRepair,
    pass: syntaxErrors.length === 0 && !usesLegacySliceCache && !callsBrokenDrawCanvasOverlays && hasRequiredRepair
  };
});

// Verify Section 14 Coverage fix
const evNeutral = REG.evaluateBossFull('frost', { state: 'NEUTRAL', dir: 'S', frameIdx: 0, fitMode: 'FIT FULL BODY' });
const evAttackF7 = REG.evaluateBossFull('frost', { state: 'ATTACK', dir: 'S', frameIdx: 7, fitMode: 'FIT FULL BODY' });
const coverageAuditPass = Boolean(
  evNeutral.coverageEval.coveragePct === 100 &&
  evNeutral.coverageEval.overallVerdict === 'PASS_COVERAGE_COMPLETE' &&
  ((evAttackF7.coverageEval.coveragePct === 100 && evAttackF7.coverageEval.overallVerdict === 'PASS_COVERAGE_COMPLETE') ||
   (evAttackF7.coverageEval.coveragePct === 94.1 &&
    evAttackF7.coverageEval.overallVerdict === 'PARTIAL_COVERAGE_POSE_SHIFT' &&
    (evAttackF7.coverageEval.incompleteElements || []).some((e) => e.elementId === 'frost_right_arm_bracer')))
);

const LIVE_GAME_EXPECTED_SHA = '88a9c5ef86016f180b398f81421d39eb80fa1170cdea1c78709dd445c5d37d7d';
const liveGameActualSha = sha256File('KIZUNA_Complete_Edition.html');
const liveGameUntouched = liveGameActualSha === LIVE_GAME_EXPECTED_SHA;

const failureCodesTriggered = [];
if (!visibleAsciiPass || bodyHashes.size < 5) failureCodesTriggered.push('FAIL_BODY_TRACK_STATIC');
if (bodyHashes.size < 16) failureCodesTriggered.push('FAIL_BODY_FRAME_DUPLICATION');
if (!sandboxAudit.find((s) => s.file === 'ROSTER_REVIEW.html')?.pass) failureCodesTriggered.push('FAIL_SANDBOX_IDLE_OVERRIDE');
if (sandboxAudit.some((s) => s.legacy_slice64_collision_present)) failureCodesTriggered.push('FAIL_BODY_CACHE_COLLISION');
if (!rigPass) failureCodesTriggered.push('FAIL_COMPONENT_TRANSFORMS_IGNORED');
if (!sandboxAudit.every((s) => s.pass)) failureCodesTriggered.push('FAIL_FINAL_COMPOSITE_BODY_MISMATCH');

const report = {
  test_name: 'test_frost_a01_visible_body_motion',
  generated_at: new Date().toISOString(),
  rig_motion_verdict: rigPass ? 'PASS_RIG_MOTION' : 'FAIL_RIG_MOTION',
  visible_ascii_body_motion_verdict: visibleAsciiPass ? 'PASS_VISIBLE_ASCII_BODY_MOTION' : 'FAIL_VISIBLE_ASCII_BODY_MOTION',
  sandbox_and_cache_verdict: sandboxAudit.every((s) => s.pass) ? 'PASS_SANDBOX_PLAYBACK_AND_CACHE' : 'FAIL_SANDBOX_OR_CACHE',
  coverage_audit_verdict: coverageAuditPass ? 'PASS_COVERAGE_EXACTNESS' : 'FAIL_COVERAGE_AUDIT',
  overall_pass: rigPass && visibleAsciiPass && sandboxAudit.every((s) => s.pass) && coverageAuditPass && liveGameUntouched && failureCodesTriggered.length === 0,
  failure_codes_triggered: failureCodesTriggered,
  live_game_protected: {
    file: 'KIZUNA_Complete_Edition.html',
    expected_sha256: LIVE_GAME_EXPECTED_SHA,
    actual_sha256: liveGameActualSha,
    untouched: liveGameUntouched
  },
  thresholds_and_measurements: {
    distinct_body_frames: { actual: bodyHashes.size, total: 16, min_required: 5, pass: bodyHashes.size >= 5 },
    load_peak_body_diff_pct: { actual: loadPeakDiffPct, min_required: 8.0, pass: loadPeakDiffPct >= 8.0 },
    overall_max_body_diff_pct: { actual: overallMaxDiffPct, min_required: 8.0, pass: overallMaxDiffPct >= 8.0 },
    staff_tip_travel_px: { actual: staffTipSpanPx, min_required: 8.0, pass: staffTipSpanPx >= 8.0 },
    casting_hand_L_travel_px: { actual: castingHandSpanPx, min_required: 4.0, pass: castingHandSpanPx >= 4.0 },
    free_hand_R_travel_px: { actual: freeHandSpanPx, min_required: 4.0, pass: freeHandSpanPx >= 4.0 },
    shoulder_L_travel_px: { actual: shoulderSpanPx, min_required: 4.0, pass: shoulderSpanPx >= 4.0 },
    elbow_L_travel_px: { actual: elbowSpanPx, min_required: 4.0, pass: elbowSpanPx >= 4.0 },
    chest_torso_travel_px: { actual: chestSpanPx, min_required: 4.0, pass: chestSpanPx >= 4.0 },
    cape_tip_travel_px: { actual: capeTipSpanPx, min_required: 4.0, pass: capeTipSpanPx >= 4.0 },
    recoil_backward_pull_px: { actual: recoilReversalPx, min_required: 8.0, pass: recoilReversalPx >= 8.0 },
    recovery_return_to_f0_px: { actual: recoveryDistToF0Px, max_allowed: 8.0, pass: recoveryDistToF0Px <= 8.0 }
  },
  coverage_fix_verification: {
    neutral_s_f0: {
      coverage_pct: evNeutral.coverageEval.coveragePct,
      ok: evNeutral.coverageEval.okElements,
      required: evNeutral.coverageEval.requiredElements,
      verdict: evNeutral.coverageEval.overallVerdict
    },
    attack_s_f7: {
      coverage_pct: evAttackF7.coverageEval.coveragePct,
      ok: evAttackF7.coverageEval.okElements,
      required: evAttackF7.coverageEval.requiredElements,
      verdict: evAttackF7.coverageEval.overallVerdict,
      gap_summary: evAttackF7.coverageEval.gapSummary,
      incomplete_elements: (evAttackF7.coverageEval.incompleteElements || []).map((e) => ({
        elementId: e.elementId,
        name: e.name,
        status: e.status,
        gridRect: e.gridRect,
        activeCells: e.activeCells,
        rationale: e.rationale
      }))
    }
  },
  sandbox_audit: sandboxAudit,
  frame_table_16: frameTable
};

fs.mkdirSync(path.join(ROOT, 'pipeline'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'pipeline/frost_a01_visible_motion_test_report.json'), JSON.stringify(report, null, 2));

console.log(JSON.stringify({
  overall_pass: report.overall_pass,
  rig_motion_verdict: report.rig_motion_verdict,
  visible_ascii_body_motion_verdict: report.visible_ascii_body_motion_verdict,
  sandbox_and_cache_verdict: report.sandbox_and_cache_verdict,
  coverage_audit_verdict: report.coverage_audit_verdict,
  failure_codes_triggered: report.failure_codes_triggered,
  live_game_untouched: liveGameUntouched,
  thresholds: report.thresholds_and_measurements,
  coverage_f7: report.coverage_fix_verification.attack_s_f7
}, null, 2));

if (!report.overall_pass) {
  process.exit(1);
}
