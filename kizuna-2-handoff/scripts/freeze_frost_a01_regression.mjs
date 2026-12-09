#!/usr/bin/env node
/**
 * Section 1: Freeze Current Broken Result as FROST_A01_STATIC_BODY_REGRESSION
 * Captures SHA-256 hashes, colliding cache keys, 16-frame body-grid hashes,
 * last-known-good moving version provenance, and reclassified audit status
 * BEFORE applying the cache-key & sandbox playback repairs.
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, 'pipeline', 'regressions');
fs.mkdirSync(OUT_DIR, { recursive: true });

function sha256Text(str) {
  return crypto.createHash('sha256').update(str, 'utf8').digest('hex');
}

function sha256File(rel) {
  const full = path.join(ROOT, rel);
  if (!fs.existsSync(full)) return null;
  return crypto.createHash('sha256').update(fs.readFileSync(full)).digest('hex');
}

const cal = JSON.parse(fs.readFileSync(path.join(ROOT, 'models/export/frost_3d_attack_calibration_runtime.json'), 'utf8'));
const a01Rt = JSON.parse(fs.readFileSync(path.join(ROOT, 'models/export/frost_a01_frost_bolt_runtime.json'), 'utf8'));
const proj1 = JSON.parse(fs.readFileSync(path.join(ROOT, 'models/export/frost_projectile_family1_runtime.json'), 'utf8'));

// Freeze immutable copies of the broken sandboxes before patching them (never overwrite already-frozen snapshots)
const attackSnapPath = path.join(OUT_DIR, 'FROST_ATTACK_SANDBOX.static_regression.html');
if (!fs.existsSync(attackSnapPath)) {
  fs.copyFileSync(path.join(ROOT, 'FROST_ATTACK_SANDBOX.html'), attackSnapPath);
}
const rosterSnapPath = path.join(OUT_DIR, 'ROSTER_REVIEW.static_regression.html');
if (!fs.existsSync(rosterSnapPath)) {
  fs.copyFileSync(path.join(ROOT, 'ROSTER_REVIEW.html'), rosterSnapPath);
}

const collidingKeysSeen = [];
const idleBrokenKeys = (cal.idle_6f || []).map((f) => `${f.ascii.cols}x${f.ascii.rows}|${f.ascii.g.slice(0, 64)}`);
const prepBrokenKeys = (cal.casting_prep_4f || []).map((f) => `${f.ascii.cols}x${f.ascii.rows}|${f.ascii.g.slice(0, 64)}`);
const projTravelBrokenKeys = (proj1.travel_frames || []).map((f) => `${f.ascii.cols}x${f.ascii.rows}|${f.ascii.glowFinal.g.slice(0, 64)}|${(f.ascii.glowFinal.p || []).join(',')}`);

const frameHashes = cal.frost_bolt_attack.map((kf) => {
  const cols = kf.ascii.cols;
  const rows = kf.ascii.rows;
  const cellW = 4.6;
  const packed = kf.ascii.final;
  // Exact broken key formula from FROST_ATTACK_SANDBOX.html line 516:
  const brokenAttackSandboxKey = `${cols}x${rows}|${cellW}|${packed.g.slice(0, 72)}|${(packed.p || []).join(',')}`;
  // Exact broken key formula from KIZUNA_CREATOR_REVIEW_HUB.html line 827:
  const brokenHubKey = `${packed.g.slice(0, 64)}|${(packed.p || []).join(',')}|${cols}x${rows}`;
  // Exact working key formula from FROST_PLAYABLE_25D_SANDBOX.html line 1137:
  const workingPlayableKey = `atk_${kf.frame}_final`;

  collidingKeysSeen.push(brokenAttackSandboxKey);
  return {
    frame: kf.frame,
    tick: kf.tick,
    stage: kf.stage,
    body_g_sha256: sha256Text(kf.ascii.body.g),
    energy_g_sha256: sha256Text(kf.ascii.energy.g),
    final_g_sha256: sha256Text(kf.ascii.final.g),
    first_non_space_body_idx: kf.ascii.body.g.search(/\S/),
    first_non_space_final_idx: kf.ascii.final.g.search(/\S/),
    broken_attack_sandbox_cache_key: brokenAttackSandboxKey,
    broken_hub_cache_key: brokenHubKey,
    working_playable_sandbox_cache_key: workingPlayableKey
  };
});

const frozenPayload = {
  regression_id: 'FROST_A01_STATIC_BODY_REGRESSION',
  frozen_at: new Date().toISOString(),
  reclassification: {
    audit_status: 'EXECUTED_TECHNICALLY',
    visual_status: 'CREATOR_VISUAL_FAIL_STATIC_BODY',
    disposition: 'REPAIR_REQUIRED',
    failure_codes: [
      'FAIL_STATIC_BILLBOARD',
      'FAIL_BODY_TRACK_NOT_VISIBLE',
      'FAIL_STAFF_MOTION_NOT_VISIBLE',
      'FAIL_HAND_MOTION_NOT_VISIBLE',
      'FAIL_REVIEW_OUTPUT_CONTRADICTS_REPORT',
      'FAIL_SANDBOX_IDLE_OVERRIDE',
      'FAIL_BODY_CACHE_COLLISION'
    ]
  },
  frozen_broken_hashes: {
    body_runtime_manifest_path: 'models/export/frost_3d_attack_calibration_runtime.json',
    body_runtime_manifest_sha256: sha256File('models/export/frost_3d_attack_calibration_runtime.json'),
    a01_package_runtime_path: 'models/export/frost_a01_frost_bolt_runtime.json',
    a01_package_runtime_sha256: sha256File('models/export/frost_a01_frost_bolt_runtime.json'),
    projectile_runtime_manifest_path: 'models/export/frost_projectile_family1_runtime.json',
    projectile_runtime_manifest_sha256: sha256File('models/export/frost_projectile_family1_runtime.json'),
    broken_attack_sandbox_path: 'FROST_ATTACK_SANDBOX.html',
    broken_attack_sandbox_sha256: sha256File('pipeline/regressions/FROST_ATTACK_SANDBOX.static_regression.html'),
    broken_attack_sandbox_snapshot: 'pipeline/regressions/FROST_ATTACK_SANDBOX.static_regression.html',
    broken_roster_sandbox_path: 'ROSTER_REVIEW.html',
    broken_roster_sandbox_sha256: sha256File('pipeline/regressions/ROSTER_REVIEW.static_regression.html'),
    broken_roster_sandbox_snapshot: 'pipeline/regressions/ROSTER_REVIEW.static_regression.html',
    broken_hub_path: 'KIZUNA_CREATOR_REVIEW_HUB.html',
    broken_hub_sha256: sha256File('KIZUNA_CREATOR_REVIEW_HUB.html'),
    broken_proj_sandbox_path: 'FROST_PROJECTILE_SANDBOX.html',
    broken_proj_sandbox_sha256: sha256File('FROST_PROJECTILE_SANDBOX.html'),
    live_game_sha256_untouched: sha256File('KIZUNA_Complete_Edition.html')
  },
  last_known_good_moving_version: {
    id: 'LAST_KNOWN_GOOD_MOVING_VERSION',
    sandbox_renderer_path: 'FROST_PLAYABLE_25D_SANDBOX.html',
    sandbox_renderer_sha256: sha256File('FROST_PLAYABLE_25D_SANDBOX.html'),
    generator_script: 'scripts/build_frost_3d_attack_calibration.mjs',
    generator_script_sha256: sha256File('scripts/build_frost_3d_attack_calibration.mjs'),
    rig_animator_script: 'models/source/frost/frost_3d_animator.mjs',
    rig_animator_script_sha256: sha256File('models/source/frost/frost_3d_animator.mjs'),
    build_command: 'node scripts/build_frost_3d_attack_calibration.mjs',
    body_frame_count: cal.frost_bolt_attack.length,
    staff_tip_path_range_px: {
      start_f00: cal.frost_bolt_attack[0].sockets.STAFF_TIP.pixel,
      load_peak_f05: cal.frost_bolt_attack[5].sockets.STAFF_TIP.pixel,
      release_f07: cal.frost_bolt_attack[7].sockets.STAFF_TIP.pixel,
      recoil_f12: cal.frost_bolt_attack[12].sockets.STAFF_TIP.pixel,
      recovery_f15: cal.frost_bolt_attack[15].sockets.STAFF_TIP.pixel
    },
    why_visible_motion_worked: 'FROST_PLAYABLE_25D_SANDBOX.html compileAsciiSprite() keys state.spriteCache with explicit `atk_${kf.frame}_${layerKey}` (Arena line 1137 & Inspector line 1383), ensuring every frame index resolves to its own offscreen canvas.'
  },
  broken_sandbox_state: {
    selected_attack_id: 'A01',
    selected_direction: 'FRONT / S',
    selected_render_mode: 'FINAL_COMPOSITE & ROSTER_REVIEW attack loop',
    initial_frame_idx: 7,
    animation_timeline: a01Rt.frames.map((f) => ({ frame: f.frame, tick: f.tick, stage: f.stage })),
    unique_body_g_hashes_in_manifest: new Set(frameHashes.map((h) => h.body_g_sha256)).size,
    shared_palette_collision_counts: {
      frost_idle_6f: `${new Set(idleBrokenKeys).size}/${idleBrokenKeys.length} unique slice64 keys`,
      frost_casting_prep_4f: `${new Set(prepBrokenKeys).size}/${prepBrokenKeys.length} unique slice64 keys`,
      proj_travel_6f: `${new Set(projTravelBrokenKeys).size}/${projTravelBrokenKeys.length} unique slice64 keys`
    },
    root_cause_breakdown: [
      '1. ROSTER_REVIEW.html drawBossSprite() (lines 2181-2189): during TELEGRAPH (0.9s), universalState.frameIdx remained pinned at 0 (casting_prep_4f[0] static pose); during RECOVERY (0.7s) and IDLE, effectiveState forced NEUTRAL F00 static pose. Only ACTIVE incremented anim.t while A01 projectiles already flew, leaving Frost visually frozen for ~70% of every attack cycle.',
      '2. FROST_ATTACK_SANDBOX.html bakeAsciiTile() (line 516), KIZUNA_CREATOR_REVIEW_HUB.html bakeTile() (line 827), and FROST_PROJECTILE_SANDBOX.html bakeAsciiTile() (line 524) keyed tileCache using only packed.g.slice(0, 64/72) + palette. Leading space padding in all sprites causes every frame sharing a palette (idle_6f, casting_prep_4f, locomotion_8dir, proj1 travel/contact/impact/residue) to collide to 1 cached canvas.',
      '3. FROST_ATTACK_SANDBOX.html lines 1332/1335 called non-existent KIZUNA_BOUNDS_DEBUG.drawCanvasOverlays / KIZUNA_COVERAGE_DEBUG.drawCanvasOverlays instead of .render(), throwing TypeError and halting requestAnimationFrame playback whenever Bounds Debug or Coverage Debug was enabled.',
      '4. FROST_ATTACK_SANDBOX.html BODY_COMPARISON left STATE.showSockets = true enabled, leaking staff trajectory & sockets on top of the Body-Only view, lacked live Inspector updates during playback, lacked a Compact Live Debug Panel and PROJECTILE_ONLY tab, and CoverageDebugRenderer.js line 668 stamped PASS_COVERAGE_COMPLETE even when coveragePct = 94.1% (16/17 due to frost_right_arm_bracer pose shift).'
    ]
  },
  body_atlas_frame_hashes: frameHashes
};

fs.writeFileSync(path.join(OUT_DIR, 'FROST_A01_STATIC_BODY_REGRESSION.json'), JSON.stringify(frozenPayload, null, 2));
console.log('Froze FROST_A01_STATIC_BODY_REGRESSION cleanly.');
console.log('Unique body frames in manifest:', frozenPayload.broken_sandbox_state.unique_body_g_hashes_in_manifest);
console.log('Shared-palette slice64 collisions:', JSON.stringify(frozenPayload.broken_sandbox_state.shared_palette_collision_counts));

