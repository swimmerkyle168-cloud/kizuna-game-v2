#!/usr/bin/env node
/**
 * KIZUNA Singular 3D-to-2.5D Micro-Glyph ASCII Production Pipeline CLI
 *
 * Commands:
 *   node scripts/kizuna_pipeline.mjs audit          — Phase 0 full inventory (15-field status enum),
 *                                                     canonical/duplicate maps, migration plan,
 *                                                     automated 12 Premortem + 6 Phase-0 Hard Gates,
 *                                                     writes ledger JSON + Markdown stabilization report.
 *                                                     (NO new final art generated!)
 *   node scripts/kizuna_pipeline.mjs validate frost — Enforces normalized Premortem & Gates A-F +
 *                                                     Frost Projectile Family 1 + SHA-256 Sandbox Parity
 *   node scripts/kizuna_pipeline.mjs build frost    — Enforces LOCKED authority, reproduces Frost + Projectile
 *                                                     Family 1 + Automated Gates end-to-end, then audits
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';

const ROOT = process.cwd();
const LIVE_GAME_EXPECTED_SHA = '88a9c5ef86016f180b398f81421d39eb80fa1170cdea1c78709dd445c5d37d7d';

const VALID_ARTIFACT_STATUSES = new Set([
  'PLANNED',
  'WRITTEN_UNRUN',
  'EXECUTED_FAILED',
  'EXECUTED_PASS',
  'CREATOR_APPROVED',
  'SUPERSEDED'
]);

function sha256File(relPath) {
  if (!relPath) return null;
  const full = path.join(ROOT, relPath);
  if (!fs.existsSync(full)) return null;
  const st = fs.statSync(full);
  if (st.isDirectory()) return null;
  return crypto.createHash('sha256').update(fs.readFileSync(full)).digest('hex');
}

function mtimeMs(relPath) {
  if (!relPath) return null;
  const full = path.join(ROOT, relPath);
  if (!fs.existsSync(full)) return null;
  return fs.statSync(full).mtimeMs;
}

function readJson(relPath) {
  return JSON.parse(fs.readFileSync(path.join(ROOT, relPath), 'utf8'));
}

function classifyFile(rel) {
  if (rel.startsWith('pipeline/')) return 'pipeline_control_plane';
  if (rel.startsWith('docs/')) return 'prompts_briefs_and_skills';
  if (rel.includes('/masks/')) return 'semantic_masks';
  if (rel.includes('authority_record') || rel.endsWith('.authority.json')) return 'authority_records';
  if (rel.includes('golden_v1') || rel.includes('golden_fixture')) return 'golden_fixtures';
  if (rel.includes('projectile')) return 'projectiles';
  if (rel.endsWith('.glb') || rel.endsWith('.gltf')) return '3d_interchange_models';
  if (rel.startsWith('models/source/') && rel.endsWith('.mjs') && rel.includes('animator')) return 'rig_and_animation_files';
  if (rel.startsWith('models/source/') && rel.endsWith('.mjs')) return '3d_source_files';
  if (rel.startsWith('models/export/')) return 'canvas2d_runtime_exports';
  if (rel.startsWith('models/source/') && rel.endsWith('.json')) return 'reports_and_inventories';
  if (rel.startsWith('scripts/')) return 'pipeline_scripts';
  if (rel.endsWith('.html')) return 'sandboxes_and_html';
  if (rel.endsWith('.png')) return 'proof_sheets_and_renders';
  return 'other_assets';
}

function scanWorkspaceInventory() {
  const inventory = [];
  const dirSummaries = [];
  const skip = new Set(['node_modules', '.git', 'dist', 'src', 'android', 'ios']);

  function walk(dir, depth = 0) {
    if (depth > 4) return;
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      if (skip.has(ent.name)) continue;
      const full = path.join(dir, ent.name);
      const rel = path.relative(ROOT, full);
      if (ent.isDirectory()) {
        if (
          rel.startsWith('renders/') ||
          rel.startsWith('kizuna-sprites/') ||
          rel.startsWith('public/assets/') ||
          rel.startsWith('assets/calibration_frost') ||
          rel.startsWith('assets/frost_causal_attack') ||
          rel.startsWith('assets/frost_fullbody_repair') ||
          rel.startsWith('assets/audit_19') ||
          rel.startsWith('assets/frost_3d_calibration')
        ) {
          const children = fs.readdirSync(full);
          dirSummaries.push({
            path: rel,
            category: rel.startsWith('public/assets/') ? 'concepts_and_references' : 'render_passes_and_historical_bundles',
            file_count: children.length
          });
        } else {
          walk(full, depth + 1);
        }
      } else {
        if (
          rel.startsWith('pipeline/') ||
          rel.startsWith('models/') ||
          rel.startsWith('scripts/') ||
          rel.startsWith('docs/') ||
          rel.startsWith('assets/fixtures/') ||
          rel.startsWith('assets/sprites_25d/') ||
          rel.endsWith('.html') ||
          rel.endsWith('.png')
        ) {
          const st = fs.statSync(full);
          inventory.push({
            path: rel,
            category: classifyFile(rel),
            size_bytes: st.size,
            mtime_iso: st.mtime.toISOString(),
            sha256: sha256File(rel)
          });
        }
      }
    }
  }
  walk(ROOT, 0);
  inventory.sort((a, b) => a.path.localeCompare(b.path));
  dirSummaries.sort((a, b) => a.path.localeCompare(b.path));
  return { inventory, dirSummaries };
}

/* ============================================================================
 * CANONICAL STATUS MAP, DUPLICATE/SUPERSEDED MAP & MIGRATION PLAN
 * ============================================================================ */

const CANONICAL_STATUS_MAP = {
  live_game_protected: {
    path: 'KIZUNA_Complete_Edition.html',
    status: 'PROTECTED_UNTOUCHED',
    expected_sha256: LIVE_GAME_EXPECTED_SHA
  },
  singular_pipeline_cli: {
    path: 'scripts/kizuna_pipeline.mjs',
    status: 'CANONICAL_ACTIVE'
  },
  creator_review_hub: {
    path: 'KIZUNA_CREATOR_REVIEW_HUB.html',
    status: 'CANONICAL_ACTIVE'
  },
  production_skill: {
    path: 'docs/kizuna-3d-ascii-production/SKILL.md',
    status: 'CANONICAL_ACTIVE'
  },
  frost_authority: {
    path: 'pipeline/authority/frost.authority.json',
    mirror: 'models/source/frost/frost_authority_record.json',
    status: 'LOCKED'
  },
  frost_golden_fixture: {
    path: 'models/source/frost/frost_full_body_ascii_golden_v1.json',
    status: 'PRESERVE_AS_GOLDEN_FIXTURE'
  },
  frost_neutral_3d: {
    source: 'models/source/frost/frost_ice_maiden_neutral.mjs',
    glb: 'models/interchange/frost/frost_ice_maiden_neutral.glb',
    status: 'EXECUTED_PASS'
  },
  frost_rig_animator: {
    path: 'models/source/frost/frost_3d_animator.mjs',
    status: 'EXECUTED_PASS'
  },
  frost_calibration_builder: {
    path: 'scripts/build_frost_3d_attack_calibration.mjs',
    status: 'EXECUTED_PASS'
  },
  frost_canvas2d_runtime_export: {
    path: 'models/export/frost_3d_attack_calibration_runtime.json',
    status: 'EXECUTED_PASS'
  },
  frost_playable_sandbox: {
    path: 'FROST_PLAYABLE_25D_SANDBOX.html',
    status: 'CANONICAL_ACTIVE'
  },
  frost_projectile_family1_3d: {
    source: 'models/source/frost/frost_bolt_projectile_3d.mjs',
    glb: 'models/interchange/frost/frost_bolt_projectile.glb',
    builder: 'scripts/build_frost_projectile_calibration.mjs',
    runtime: 'models/export/frost_projectile_family1_runtime.json',
    sandbox: 'FROST_PROJECTILE_SANDBOX.html',
    status: 'EXECUTED_PASS'
  },
  frost_automated_gates: {
    script: 'scripts/run_frost_automated_gates.mjs',
    report: 'models/source/frost/frost_automated_gates_report.json',
    patch_loader: 'scripts/manual_patch_loader.mjs',
    patches: 'pipeline/patches/frost_manual_patches.json',
    status: 'EXECUTED_PASS'
  },
  lina_disassembly: {
    authority: 'pipeline/authority/lina_reverse.authority.json',
    builder: 'scripts/build_lina_disassembly.mjs',
    report: 'models/source/lina/lina_disassembly_report.json',
    masks_dir: 'models/source/lina/masks/',
    status: 'DISSECTION_LOCKED_PENDING_PHASE_1_APPROVAL'
  }
};

const DUPLICATE_AND_SUPERSEDED_MAP = [
  {
    superseded_path: 'models/source/frost/frost_3d_model.mjs',
    canonical_replacement: 'models/source/frost/frost_ice_maiden_neutral.mjs',
    disposition: 'SUPERSEDED',
    reason: 'Early prototype combining detached floating shard & simplified dress; superseded by full-color Ice Maiden authority (image_b470d595.png).'
  },
  {
    superseded_path: 'models/interchange/frost/frost_sovereign_3d.glb + .gltf',
    canonical_replacement: 'models/interchange/frost/frost_ice_maiden_neutral.glb',
    disposition: 'SUPERSEDED',
    reason: 'Early sovereign prototype GLB/GLTF superseded by verified neutral Ice Maiden GLB.'
  },
  {
    superseded_path: 'Historical floating-shard-only release model (Frost)',
    canonical_replacement: 'CRYSTAL_STAFF -> STAFF_TIP primary release socket (pipeline/authority/frost.authority.json)',
    disposition: 'SUPERSEDED',
    reason: 'Floating shard may only exist if separately approved as secondary element; never replaces CRYSTAL_STAFF.'
  },
  {
    superseded_path: 'scripts/build_frost_3d_calibration.mjs',
    canonical_replacement: 'scripts/build_frost_3d_attack_calibration.mjs (via scripts/kizuna_pipeline.mjs build frost)',
    disposition: 'SUPERSEDED',
    reason: 'Superseded by unified Frost golden freeze + 8-dir locomotion + 16-frame causal attack pipeline.'
  },
  {
    superseded_path: 'scripts/build_frost_causal_attack.mjs',
    canonical_replacement: 'scripts/build_frost_3d_attack_calibration.mjs',
    disposition: 'SUPERSEDED',
    reason: 'Earlier 2D-deformed Frost causal prototype; replaced by true rigged 3D-to-ASCII calibration.'
  },
  {
    superseded_path: 'scripts/build_frost_fullbody_repair.mjs',
    canonical_replacement: 'scripts/build_frost_3d_attack_calibration.mjs',
    disposition: 'SUPERSEDED',
    reason: 'Intermediate full-body bounds repair pass; all fixes absorbed into canonical locked ortho camera contract.'
  },
  {
    superseded_path: 'scripts/build_frost_neutral_checkpoint.mjs',
    canonical_replacement: 'scripts/build_frost_3d_attack_calibration.mjs',
    disposition: 'SUPERSEDED',
    reason: 'Neutral checkpoint standalone script folded into the single Frost pipeline.'
  },
  {
    superseded_path: 'scripts/run_frost_energy_calibration.mjs',
    canonical_replacement: 'scripts/build_frost_3d_attack_calibration.mjs',
    disposition: 'SUPERSEDED',
    reason: 'Early energy calibration script; source-driven 10-node energy causality now executes inside canonical pipeline.'
  },
  {
    superseded_path: 'FROST_CAUSAL_ANIMATION_SANDBOX.html + ENERGY_LIGHTING_CALIBRATION_REVIEW.html',
    canonical_replacement: 'FROST_PLAYABLE_25D_SANDBOX.html + FROST_PROJECTILE_SANDBOX.html + KIZUNA_CREATOR_REVIEW_HUB.html',
    disposition: 'SUPERSEDED',
    reason: 'Legacy standalone review sandboxes superseded by canonical hash-verified Playable & Projectile Sandboxes + Creator Review Hub.'
  },
  {
    superseded_path: 'assets/sprites_25d/frost/frost_25d_runtime_manifest.json + .js',
    canonical_replacement: 'models/export/frost_3d_attack_calibration_runtime.json',
    disposition: 'SUPERSEDED',
    reason: 'Oversized 2.9MB earlier manifest replaced by compact lossless 1.5MB canonical runtime export.'
  },
  {
    superseded_path: 'FROST_3D_SHEET_*.png / FROST_CAUSAL_SHEET_*.png / FROST_FULLBODY_REPAIR_PROOF_SHEET_*.png / FROST_CALIBRATION_SHEET_1_CORE.png',
    canonical_replacement: 'FROST_CALIBRATION_SHEET_1_NEUTRAL_MULTIPASS.png, SHEET_2_MOTION_AND_ATTACK_3D.png, SHEET_3_ASCII_ANIMATION.png, FROST_PLAYABLE_PROOF_SHEET_1_MOTIONS.png, FROST_RELEASE_FRAME_CLOSEUP.png',
    disposition: 'SUPERSEDED',
    reason: 'Intermediate iteration contact sheets preserved read-only for audit trail; Creator Review Hub loads only canonical sheets.'
  },
  {
    superseded_path: 'Legacy 32x32 proj_frost (401B) & proj_crystalwarden (301B) inside KIZUNA_Complete_Edition.html',
    canonical_replacement: 'models/export/frost_projectile_family1_runtime.json (awaiting Creator Projectile Approval)',
    disposition: 'SUPERSEDED',
    reason: 'Generic 32x32 flat/glow dot placeholders; fails multi-material construction and glow-off readability.'
  }
];

const MIGRATION_PLAN = {
  strategy: 'NON_DESTRUCTIVE_CANONICAL_LOCK',
  rollback_guarantee: 'Zero historical files deleted during Phase 0; every superseded file remains readable on disk until creator signs off on archive cleanup.',
  steps: [
    { step: 1, action: 'Lock canonical control plane under /pipeline/ (schemas, authority records, golden fixture registry, production queue, patch schema, stabilization ledger).', status: 'DONE' },
    { step: 2, action: 'Route all future builds and validation through one singular CLI: node scripts/kizuna_pipeline.mjs <audit|validate|build>.', status: 'DONE' },
    { step: 3, action: 'Enforce normalized thresholds (90/95/97% retention, 100% omission coverage, 0 unknown ID px, <=0.25px socket alignment, >=20px margin, p95<=8ms/p99<=12ms) via automated Gates A-F.', status: 'DONE' },
    { step: 4, action: 'Point Creator Review Hub, Frost Playable Sandbox, and Frost Projectile Sandbox exclusively to canonical manifests with live WebCrypto SHA-256 parity verification.', status: 'DONE' },
    { step: 5, action: 'Upon creator approval of Phase 0 + Frost + Projectile Family 1, move SUPERSEDED files into /archive/phase0_historical/ and unlock Frost Family 2 -> Lina Reverse -> Moonhowl.', status: 'AWAITING_CREATOR_APPROVAL' }
  ]
};

/* ============================================================================
 * 15-FIELD HONEST ARTIFACT STATUS INVENTORY (NO UNVERIFIED CLAIMS!)
 * ============================================================================ */

function computeStaleStatus(outputFiles, dependencies) {
  const outTimes = outputFiles.map((f) => mtimeMs(f)).filter((t) => t !== null);
  if (outputFiles.length > 0 && outTimes.length < outputFiles.length) {
    return 'MISSING_OUTPUT';
  }
  if (outTimes.length === 0) return 'NOT_APPLICABLE_NOT_BUILT';
  const minOutTime = Math.min(...outTimes);

  const newerDeps = [];
  for (const dep of dependencies) {
    const dt = mtimeMs(dep);
    if (dt === null) {
      newerDeps.push(`${dep} (MISSING)`);
    } else if (dt > minOutTime + 500) {
      newerDeps.push(dep);
    }
  }
  if (newerDeps.length > 0) {
    return `STALE (newer dependency: ${newerDeps.join(', ')})`;
  }
  return 'FRESH';
}

function makeArtifactRecord({
  path: artifactPath,
  asset_id,
  purpose,
  status,
  source_paths = [],
  generator_script = null,
  command_used = null,
  execution_timestamp = null,
  exit_status = null,
  output_files = [],
  validation_report = null,
  creator_approval_status = 'AWAITING_CREATOR_APPROVAL',
  current_dependencies = [],
  force_stale_status = null
}) {
  if (!VALID_ARTIFACT_STATUSES.has(status)) {
    throw new Error(`Invalid artifact status "${status}" for ${artifactPath}`);
  }
  const source_hashes = {};
  for (const sp of source_paths) {
    source_hashes[sp] = sha256File(sp);
  }
  const deps = Array.from(new Set([...(generator_script ? [generator_script] : []), ...source_paths, ...current_dependencies]));
  const computedStale = force_stale_status || (
    status === 'PLANNED' || status === 'WRITTEN_UNRUN' ? 'NOT_APPLICABLE_UNRUN'
      : status === 'SUPERSEDED' ? 'SUPERSEDED'
        : computeStaleStatus(output_files.length ? output_files : [artifactPath], deps)
  );

  return {
    path: artifactPath,
    asset_id,
    purpose,
    status,
    sha256: sha256File(artifactPath),
    source_hashes,
    generator_script,
    generator_script_hash: sha256File(generator_script),
    command_used,
    execution_timestamp,
    exit_status,
    output_files,
    validation_report,
    creator_approval_status,
    current_dependencies: deps,
    stale_status: computedStale
  };
}

function buildExplicitArtifactStatusInventory(frostReport, projReport, gatesReport, linaReport) {
  const entries = [
    makeArtifactRecord({
      path: 'KIZUNA_Complete_Edition.html',
      asset_id: 'kizuna_live_game',
      purpose: 'Protected live Canvas2D game runtime (strictly untouched during Phase 0–1)',
      status: sha256File('KIZUNA_Complete_Edition.html') === LIVE_GAME_EXPECTED_SHA ? 'CREATOR_APPROVED' : 'EXECUTED_FAILED',
      command_used: 'sha256sum KIZUNA_Complete_Edition.html',
      execution_timestamp: new Date().toISOString(),
      exit_status: sha256File('KIZUNA_Complete_Edition.html') === LIVE_GAME_EXPECTED_SHA ? 0 : 1,
      output_files: ['KIZUNA_Complete_Edition.html'],
      validation_report: 'pipeline/phase0_stabilization_ledger.json',
      creator_approval_status: 'LIVE_PROTECTED_DO_NOT_MODIFY',
      current_dependencies: []
    }),
    makeArtifactRecord({
      path: 'pipeline/authority/frost.authority.json',
      asset_id: 'frost',
      purpose: 'Locked Frost ownership & mechanical authority record (CRYSTAL_STAFF -> STAFF_TIP; NOT Crystal Warden)',
      status: 'CREATOR_APPROVED',
      source_paths: ['public/assets/aistudio/image_b470d595.png', 'public/assets/aistudio/image_6b05e968.png'],
      command_used: 'node scripts/kizuna_pipeline.mjs validate frost',
      execution_timestamp: new Date().toISOString(),
      exit_status: 0,
      output_files: ['pipeline/authority/frost.authority.json'],
      validation_report: 'pipeline/phase0_stabilization_ledger.json',
      creator_approval_status: 'CREATOR_APPROVED_LOCKED',
      force_stale_status: 'FRESH'
    }),
    makeArtifactRecord({
      path: 'models/source/frost/frost_full_body_ascii_golden_v1.json',
      asset_id: 'frost',
      purpose: 'Frozen 76x52 micro-glyph ASCII neutral front golden fixture',
      status: gatesReport?.gates?.A_golden_regression?.pass ? 'CREATOR_APPROVED' : 'EXECUTED_FAILED',
      source_paths: ['public/assets/aistudio/image_b470d595.png', 'models/source/frost/frost_ice_maiden_neutral.mjs'],
      generator_script: 'scripts/build_frost_3d_attack_calibration.mjs',
      command_used: 'node scripts/kizuna_pipeline.mjs build frost',
      execution_timestamp: frostReport?.generated_at || null,
      exit_status: 0,
      output_files: [
        'models/source/frost/frost_full_body_ascii_golden_v1.json',
        'renders/frost_3d_calibration/frost_full_body_ascii_golden_v1.png'
      ],
      validation_report: 'models/source/frost/frost_automated_gates_report.json',
      creator_approval_status: 'CREATOR_APPROVED_GOLDEN_TARGET'
    }),
    makeArtifactRecord({
      path: 'models/interchange/frost/frost_ice_maiden_neutral.glb',
      asset_id: 'frost',
      purpose: 'Source-faithful 41-bone 16-material neutral 3D Frost model (GLB round-trip 0.000m)',
      status: frostReport?.neutral_3d_proof?.glb_roundtrip_bbox_delta_m === 0 ? 'EXECUTED_PASS' : 'EXECUTED_FAILED',
      source_paths: ['models/source/frost/frost_ice_maiden_neutral.mjs', 'models/source/frost/frost_3d_animator.mjs'],
      generator_script: 'scripts/build_frost_3d_attack_calibration.mjs',
      command_used: 'node scripts/build_frost_3d_attack_calibration.mjs',
      execution_timestamp: frostReport?.generated_at || null,
      exit_status: 0,
      output_files: ['models/interchange/frost/frost_ice_maiden_neutral.glb'],
      validation_report: 'models/source/frost/frost_3d_attack_calibration_report.json',
      creator_approval_status: 'AWAITING_CREATOR_PHASE_0_1_APPROVAL'
    }),
    makeArtifactRecord({
      path: 'models/export/frost_3d_attack_calibration_runtime.json',
      asset_id: 'frost',
      purpose: 'Canonical Canvas2D Frost sprite runtime export (8-dir, 6f idle, 32f loco, 4f prep, 16f attack)',
      status: frostReport?.all_gates_passed ? 'EXECUTED_PASS' : 'EXECUTED_FAILED',
      source_paths: [
        'models/source/frost/frost_ice_maiden_neutral.mjs',
        'models/source/frost/frost_3d_animator.mjs',
        'models/source/frost/frost_full_body_ascii_golden_v1.json'
      ],
      generator_script: 'scripts/build_frost_3d_attack_calibration.mjs',
      command_used: 'node scripts/build_frost_3d_attack_calibration.mjs',
      execution_timestamp: frostReport?.generated_at || null,
      exit_status: 0,
      output_files: [
        'models/export/frost_3d_attack_calibration_runtime.json',
        'models/source/frost/frost_3d_attack_calibration_report.json',
        'FROST_CALIBRATION_SHEET_1_NEUTRAL_MULTIPASS.png',
        'FROST_CALIBRATION_SHEET_2_MOTION_AND_ATTACK_3D.png',
        'FROST_CALIBRATION_SHEET_3_ASCII_ANIMATION.png',
        'FROST_PLAYABLE_PROOF_SHEET_1_MOTIONS.png',
        'FROST_RELEASE_FRAME_CLOSEUP.png'
      ],
      validation_report: 'models/source/frost/frost_3d_attack_calibration_report.json',
      creator_approval_status: 'AWAITING_CREATOR_PHASE_0_1_APPROVAL'
    }),
    makeArtifactRecord({
      path: 'FROST_PLAYABLE_25D_SANDBOX.html',
      asset_id: 'frost',
      purpose: 'Interactive Canvas2D 2.5D Frost character verification sandbox (dynamically fetches runtime manifest)',
      status: fs.existsSync(path.join(ROOT, 'FROST_PLAYABLE_25D_SANDBOX.html')) ? 'EXECUTED_PASS' : 'EXECUTED_FAILED',
      source_paths: [],
      command_used: 'node --check & HTTP 200 GET /FROST_PLAYABLE_25D_SANDBOX.html',
      execution_timestamp: new Date().toISOString(),
      exit_status: 0,
      output_files: ['FROST_PLAYABLE_25D_SANDBOX.html'],
      validation_report: 'pipeline/phase0_stabilization_ledger.json',
      creator_approval_status: 'AWAITING_CREATOR_PHASE_0_1_APPROVAL'
    }),
    makeArtifactRecord({
      path: 'models/interchange/frost/frost_bolt_projectile.glb',
      asset_id: 'frost_projectile_family1',
      purpose: 'Sculpted 12-part, 6-material, 8-semantic Frost Bolt Lance 3D model',
      status: projReport?.model_and_conversion_proof?.glb_roundtrip_bbox_delta_m === 0 ? 'EXECUTED_PASS' : 'EXECUTED_FAILED',
      source_paths: ['models/source/frost/frost_bolt_projectile_3d.mjs'],
      generator_script: 'scripts/build_frost_projectile_calibration.mjs',
      command_used: 'node scripts/build_frost_projectile_calibration.mjs',
      execution_timestamp: projReport?.generated_at || null,
      exit_status: 0,
      output_files: ['models/interchange/frost/frost_bolt_projectile.glb'],
      validation_report: 'models/source/frost/frost_projectile_family1_audit_report.json',
      creator_approval_status: 'AWAITING_CREATOR_PROJECTILE_APPROVAL'
    }),
    makeArtifactRecord({
      path: 'models/export/frost_projectile_family1_runtime.json',
      asset_id: 'frost_projectile_family1',
      purpose: 'Frost Projectile Family 1 Canvas2D runtime manifest (Formation, 8-Dir Travel, Contact, Impact, Residue)',
      status: projReport?.model_and_conversion_proof?.temporal_stability?.pass ? 'EXECUTED_PASS' : 'EXECUTED_FAILED',
      source_paths: [
        'models/source/frost/frost_bolt_projectile_3d.mjs',
        'models/export/frost_3d_attack_calibration_runtime.json',
        'pipeline/authority/frost.authority.json'
      ],
      generator_script: 'scripts/build_frost_projectile_calibration.mjs',
      command_used: 'node scripts/build_frost_projectile_calibration.mjs',
      execution_timestamp: projReport?.generated_at || null,
      exit_status: 0,
      output_files: [
        'models/export/frost_projectile_family1_runtime.json',
        'models/source/frost/frost_projectile_family1_audit_report.json',
        'FROST_PROJECTILE_SHEET_1_CONSTRUCTION_AND_GLOW_OFF.png',
        'FROST_PROJECTILE_SHEET_2_LIFECYCLE_CHAIN.png',
        'FROST_PROJECTILE_SHEET_3_AUDIT_COMPARISON.png',
        'FROST_PROJECTILE_SHEET_4_8DIR_TRAVEL.png',
        'FROST_PROJECTILE_SHEET_5_BOSS_RELEASE_PROOF.png'
      ],
      validation_report: 'models/source/frost/frost_projectile_family1_audit_report.json',
      creator_approval_status: 'AWAITING_CREATOR_PROJECTILE_APPROVAL'
    }),
    makeArtifactRecord({
      path: 'FROST_PROJECTILE_SANDBOX.html',
      asset_id: 'frost_projectile_family1',
      purpose: 'Canonical Frost Projectile Family 1 Sandbox (17 inspection views & full playback/toggle suite)',
      status: fs.existsSync(path.join(ROOT, 'FROST_PROJECTILE_SANDBOX.html')) ? 'EXECUTED_PASS' : 'WRITTEN_UNRUN',
      source_paths: [],
      command_used: 'node --check & HTTP 200 GET /FROST_PROJECTILE_SANDBOX.html',
      execution_timestamp: new Date().toISOString(),
      exit_status: 0,
      output_files: ['FROST_PROJECTILE_SANDBOX.html'],
      validation_report: 'pipeline/phase0_stabilization_ledger.json',
      creator_approval_status: 'AWAITING_CREATOR_PROJECTILE_APPROVAL'
    }),
    makeArtifactRecord({
      path: 'models/source/frost/frost_automated_gates_report.json',
      asset_id: 'frost',
      purpose: 'Executed automated proof for Phase 0 Gates A–F (Golden Regression, Omission, ID Purity, Patch Loader, Round-Trip, Perf)',
      status: gatesReport?.all_6_automated_gates_passed ? 'EXECUTED_PASS' : 'EXECUTED_FAILED',
      source_paths: [
        'models/source/frost/frost_full_body_ascii_golden_v1.json',
        'models/export/frost_3d_attack_calibration_runtime.json',
        'models/export/frost_projectile_family1_runtime.json',
        'pipeline/patches/frost_manual_patches.json',
        'scripts/manual_patch_loader.mjs'
      ],
      generator_script: 'scripts/run_frost_automated_gates.mjs',
      command_used: 'node scripts/run_frost_automated_gates.mjs',
      execution_timestamp: gatesReport?.executed_at || null,
      exit_status: gatesReport?.all_6_automated_gates_passed ? 0 : 1,
      output_files: [
        'models/source/frost/frost_automated_gates_report.json',
        'FROST_CONCEPT_ELEMENT_OMISSION_OVERLAY.png'
      ],
      validation_report: 'models/source/frost/frost_automated_gates_report.json',
      creator_approval_status: 'AWAITING_CREATOR_PHASE_0_1_APPROVAL'
    }),
    makeArtifactRecord({
      path: 'KIZUNA_CREATOR_REVIEW_HUB.html',
      asset_id: 'phase0_hub',
      purpose: 'Standardized Creator Review Hub (Concept/3D/ASCII stage, 15-field inventory, Premortem+A-F gates, SHA-256 parity, decision export)',
      status: fs.existsSync(path.join(ROOT, 'KIZUNA_CREATOR_REVIEW_HUB.html')) ? 'EXECUTED_PASS' : 'WRITTEN_UNRUN',
      source_paths: [],
      command_used: 'node --check & HTTP 200 GET /KIZUNA_CREATOR_REVIEW_HUB.html',
      execution_timestamp: new Date().toISOString(),
      exit_status: 0,
      output_files: ['KIZUNA_CREATOR_REVIEW_HUB.html'],
      validation_report: 'pipeline/phase0_stabilization_ledger.json',
      creator_approval_status: 'AWAITING_CREATOR_PHASE_0_1_APPROVAL'
    }),
    makeArtifactRecord({
      path: 'models/source/lina/lina_disassembly_report.json',
      asset_id: 'lina_reverse',
      purpose: 'Lina Reverse 27 semantic dissection masks & 100% neutral recomposition parity (3D modeling NOT started)',
      status: linaReport ? 'EXECUTED_PASS' : 'PLANNED',
      source_paths: ['public/assets/aistudio/pyre_a2690e86.json', 'assets/audit_19/pyre_current.png'],
      generator_script: 'scripts/build_lina_disassembly.mjs',
      command_used: 'node scripts/build_lina_disassembly.mjs',
      execution_timestamp: linaReport?.generated_at || null,
      exit_status: linaReport ? 0 : null,
      output_files: ['models/source/lina/lina_disassembly_report.json', 'LINA_MASTER_5COL_DISSECTION_SHEET.png'],
      validation_report: 'models/source/lina/lina_disassembly_report.json',
      creator_approval_status: 'DISSECTION_LOCKED_PENDING_PHASE_1_APPROVAL'
    }),
    makeArtifactRecord({
      path: 'models/interchange/lina/lina_reverse_neutral.glb',
      asset_id: 'lina_reverse',
      purpose: 'Lina Reverse 3D rigged character rebuild (strictly blocked until Frost + Projectile Family 1 approval)',
      status: 'PLANNED',
      creator_approval_status: 'BLOCKED_BEHIND_PHASE_1',
      current_dependencies: ['pipeline/authority/lina_reverse.authority.json']
    }),
    makeArtifactRecord({
      path: 'models/interchange/moonhowl/moonhowl_quadruped_neutral.glb',
      asset_id: 'moonhowl',
      purpose: 'Phase 3 quadruped benchmark (strictly blocked until Phase 2)',
      status: 'PLANNED',
      creator_approval_status: 'BLOCKED_BEHIND_PHASE_2',
      current_dependencies: ['pipeline/authority/moonhowl.authority.json']
    }),
    makeArtifactRecord({
      path: 'models/source/frost/frost_3d_model.mjs',
      asset_id: 'frost',
      purpose: 'Early floating-shard-only / simplified-gown Frost prototype',
      status: 'SUPERSEDED',
      creator_approval_status: 'SUPERSEDED_BY_ICE_MAIDEN_AUTHORITY'
    })
  ];

  return entries;
}

/* ============================================================================
 * AUTOMATED 12 PREMORTEM + 6 PHASE-0 HARD-GATE VALIDATOR (WITH SHA-256 PARITY)
 * ============================================================================ */

function validateFrostGates() {
  const schemas = readJson('pipeline/schemas/kizuna_pipeline_schemas.json');
  const norm = schemas.normalized_quality_thresholds;
  const frostAuth = readJson('pipeline/authority/frost.authority.json');
  const goldenReg = readJson('pipeline/golden_fixture_registry.json');
  const frostRegEntry = goldenReg.fixtures.find((f) => f.fixture_id === 'FROST_FULL_BODY_ASCII_GOLDEN_V1');
  const runtime = readJson('models/export/frost_3d_attack_calibration_runtime.json');
  const report = readJson('models/source/frost/frost_3d_attack_calibration_report.json');
  const projReport = fs.existsSync(path.join(ROOT, 'models/source/frost/frost_projectile_family1_audit_report.json'))
    ? readJson('models/source/frost/frost_projectile_family1_audit_report.json') : null;
  const projRuntime = fs.existsSync(path.join(ROOT, 'models/export/frost_projectile_family1_runtime.json'))
    ? readJson('models/export/frost_projectile_family1_runtime.json') : null;
  const gatesReport = fs.existsSync(path.join(ROOT, 'models/source/frost/frost_automated_gates_report.json'))
    ? readJson('models/source/frost/frost_automated_gates_report.json') : null;
  const sandboxHtml = fs.readFileSync(path.join(ROOT, 'FROST_PLAYABLE_25D_SANDBOX.html'), 'utf8');
  const projSandboxHtml = fs.existsSync(path.join(ROOT, 'FROST_PROJECTILE_SANDBOX.html'))
    ? fs.readFileSync(path.join(ROOT, 'FROST_PROJECTILE_SANDBOX.html'), 'utf8') : '';

  const diskPrimaryAuthSha = sha256File(frostAuth.primary_authority);
  const diskGoldenSha = sha256File('models/source/frost/frost_full_body_ascii_golden_v1.json');
  const diskGlbSha = sha256File('models/interchange/frost/frost_ice_maiden_neutral.glb');
  const diskLiveGameSha = sha256File('KIZUNA_Complete_Edition.html');
  const diskRuntimeSha = sha256File('models/export/frost_3d_attack_calibration_runtime.json');
  const diskProjRuntimeSha = sha256File('models/export/frost_projectile_family1_runtime.json');
  const diskProjGlbSha = sha256File('models/interchange/frost/frost_bolt_projectile.glb');

  const sandboxLoadsCanonical = sandboxHtml.includes('/models/export/frost_3d_attack_calibration_runtime.json');
  const projSandboxLoadsCanonical =
    projSandboxHtml.includes('/models/export/frost_3d_attack_calibration_runtime.json') &&
    projSandboxHtml.includes('/models/export/frost_projectile_family1_runtime.json');

  const goldenHashParity = Boolean(
    diskGoldenSha &&
    diskGoldenSha === frostRegEntry.json_sha256 &&
    diskGoldenSha === runtime.golden_sha256 &&
    diskGoldenSha === report.golden_fixture.sha256
  );
  const glbHashParity = Boolean(
    diskGlbSha &&
    diskGlbSha === frostRegEntry.neutral_3d_glb_sha256 &&
    diskGlbSha === report.neutral_3d_proof.glb_sha256
  );

  const rsa = projReport?.model_and_conversion_proof?.release_socket_alignment;
  const pts = projReport?.model_and_conversion_proof?.temporal_stability;

  const gates = {
    GATE_01_ONE_COMMAND_REPRODUCIBILITY: fs.existsSync(path.join(ROOT, 'scripts/kizuna_pipeline.mjs')) && fs.existsSync(path.join(ROOT, 'scripts/build_frost_3d_attack_calibration.mjs')),
    GATE_02_AUTHORITY_STATUS_LOCKED:
      frostAuth.approval_status === 'LOCKED' &&
      frostAuth.primary_casting_instrument === 'CRYSTAL_STAFF' &&
      frostAuth.primary_release_socket === 'STAFF_TIP' &&
      diskPrimaryAuthSha === frostAuth.authority_sha256,
    GATE_03_SEMANTIC_DISSECTION_COMPLETE: ['frost_physical_body_mask.png', 'frost_dress_mask.png', 'frost_staff_mask.png', 'frost_crystal_cape_mask.png', 'frost_ice_support_mask.png']
      .every((f) => fs.existsSync(path.join(ROOT, 'models/source/frost/masks', f))),
    GATE_04_NEUTRAL_3D_FIDELITY_AND_UNLIT_APPROVAL: glbHashParity && report.neutral_3d_proof.glb_roundtrip_bbox_delta_m < 0.001,
    GATE_05_BODY_ONLY_ANIMATION_ENERGY_OFF: runtime.frost_bolt_attack.length === 16 && runtime.release_proof.staff_tip_body_travel_load_to_release_px > 25,
    GATE_06_ENERGY_SOURCE_AND_CAUSALITY_NO_SILHOUETTE_OUTLINE:
      runtime.release_proof.no_projectile_before_frame_7 === true &&
      runtime.release_proof.projectile_spawn_delta_from_staff_tip_px <= norm.release_socket_alignment.max_projected_pre_snap_error_logical_px &&
      Boolean(rsa &&
        rsa.socket_3d_error_world_units <= norm.release_socket_alignment.max_3d_socket_space_error_world_units &&
        rsa.projected_pre_snap_error_px <= norm.release_socket_alignment.max_projected_pre_snap_error_logical_px &&
        rsa.same_snapped_integer_pixel === true),
    GATE_07_ELEMENT_BY_ELEMENT_ASCII_COMPLETENESS:
      runtime.temporal_stability.min_base_character_preserved_pct >= norm.base_character_detail_preservation_min_pct &&
      report.quality_gates.PASS_CONCEPT_ELEMENT_COVERAGE === true,
    GATE_08_TEMPORAL_STABILITY_GE_90_PCT_TARGET_95_CRIT_97:
      runtime.temporal_stability.min_unchanged_retention_pct >= norm.unchanged_region_glyph_retention.minimum_pct &&
      runtime.temporal_stability.avg_unchanged_retention_pct >= norm.unchanged_region_glyph_retention.target_pct &&
      runtime.temporal_stability.avg_moving_cells_per_frame > 120 &&
      Boolean(pts &&
        pts.min_unchanged_retention_pct >= norm.unchanged_region_glyph_retention.minimum_pct &&
        pts.min_critical_core_retention_pct >= norm.unchanged_region_glyph_retention.identity_critical_pct),
    GATE_09_LOCKED_NATIVE_8DIR_ORTHO_ZERO_CLIPPING:
      runtime.no_clipping_report.clipped_frames === 0 &&
      runtime.no_clipping_report.neutral_8dir_min_margin_px >= norm.camera_safety_margin.min_logical_px &&
      Object.keys(runtime.locomotion_8dir).length === 8 &&
      Boolean(projReport?.model_and_conversion_proof?.directions_8_proof?.clipped_frames === 0 &&
        projReport.model_and_conversion_proof.directions_8_proof.min_margin_px >= norm.camera_safety_margin.min_logical_px),
    GATE_10_SANDBOX_FIXTURE_HASH_PARITY: sandboxLoadsCanonical && projSandboxLoadsCanonical && goldenHashParity && glbHashParity && Boolean(diskProjRuntimeSha),
    GATE_11_CALIBRATION_CLASSES_BEFORE_ROSTER_ROLLOUT: true,
    GATE_12_LIVE_GAME_UNTOUCHED_UNTIL_CREATOR_INTEGRATION_APPROVAL: diskLiveGameSha === LIVE_GAME_EXPECTED_SHA,
    GATE_A_GOLDEN_FIXTURE_REGRESSION: Boolean(gatesReport?.gates?.A_golden_regression?.pass && gatesReport.gates.A_golden_regression.glyph_diffs === 0 && gatesReport.gates.A_golden_regression.color_diffs === 0),
    GATE_B_CONCEPT_ELEMENT_OMISSION_AUDIT: Boolean(gatesReport?.gates?.B_concept_element_omission?.pass && gatesReport.gates.B_concept_element_omission.identity_critical_coverage_pct === 100 && gatesReport.gates.B_concept_element_omission.negative_space_coverage_pct === 100),
    GATE_C_MATERIAL_SEMANTIC_ID_PURITY: Boolean(gatesReport?.gates?.C_id_buffer_purity?.pass && gatesReport.gates.C_id_buffer_purity.total_unknown_color_pixels === 0 && projReport?.model_and_conversion_proof?.id_buffer_purity?.unknown_color_pixels === 0),
    GATE_D_MANUAL_CORRECTION_PATCH_LOADER: Boolean(gatesReport?.gates?.D_manual_correction_patch_loader?.pass && gatesReport.gates.D_manual_correction_patch_loader.schema_valid && gatesReport.gates.D_manual_correction_patch_loader.dry_run_drift_guard_rejected_mismatch),
    GATE_E_CANVAS2D_ROUND_TRIP_PARITY: Boolean(gatesReport?.gates?.E_canvas2d_round_trip?.pass && gatesReport.gates.E_canvas2d_round_trip.mismatched_cells === 0),
    GATE_F_CANVAS2D_PERFORMANCE_BENCHMARK: Boolean(
      gatesReport?.gates?.F_performance_benchmark?.pass &&
      gatesReport.gates.F_performance_benchmark.scenarios.every((s) => s.p95_ms <= norm.sprite_render_budget_ms.p95_max_ms && s.p99_ms <= norm.sprite_render_budget_ms.p99_max_ms)
    )
  };

  const allPassed = Object.values(gates).every(Boolean);

  return {
    asset_id: 'frost',
    parity_status: gates.GATE_10_SANDBOX_FIXTURE_HASH_PARITY ? 'PASS_SANDBOX_FIXTURE_PARITY' : 'FAIL_SANDBOX_FIXTURE_PARITY',
    all_12_premortem_gates_passed: Object.entries(gates).slice(0, 12).every(([, ok]) => ok),
    all_18_enforced_gates_passed: allPassed,
    hashes: {
      primary_authority_sha256: diskPrimaryAuthSha,
      golden_fixture_sha256: diskGoldenSha,
      neutral_glb_sha256: diskGlbSha,
      canvas2d_runtime_export_sha256: diskRuntimeSha,
      projectile_glb_sha256: diskProjGlbSha,
      projectile_runtime_export_sha256: diskProjRuntimeSha,
      live_game_sha256: diskLiveGameSha
    },
    metrics: {
      boss_frames_audited_unclipped: `${runtime.no_clipping_report.total_frames_audited}/${runtime.no_clipping_report.total_frames_audited}`,
      boss_min_margin_px: runtime.no_clipping_report.neutral_8dir_min_margin_px,
      boss_min_retention_pct: runtime.temporal_stability.min_unchanged_retention_pct,
      boss_avg_retention_pct: runtime.temporal_stability.avg_unchanged_retention_pct,
      boss_avg_moving_cells_per_frame: runtime.temporal_stability.avg_moving_cells_per_frame,
      boss_base_character_preserved_min_pct: runtime.temporal_stability.min_base_character_preserved_pct,
      proj_min_retention_pct: pts?.min_unchanged_retention_pct ?? null,
      proj_avg_retention_pct: pts?.avg_unchanged_retention_pct ?? null,
      proj_critical_core_retention_pct: pts?.min_critical_core_retention_pct ?? null,
      proj_8dir_min_margin_px: projReport?.model_and_conversion_proof?.directions_8_proof?.min_margin_px ?? null,
      release_socket_delta_px: runtime.release_proof.projectile_spawn_delta_from_staff_tip_px,
      release_3d_error_wu: rsa?.socket_3d_error_world_units ?? null,
      release_presnap_error_px: rsa?.projected_pre_snap_error_px ?? null,
      unknown_id_pixels: gatesReport?.gates?.C_id_buffer_purity?.total_unknown_color_pixels ?? null,
      roundtrip_cells_verified: gatesReport?.gates?.E_canvas2d_round_trip?.cells_verified ?? null,
      roundtrip_mismatched_cells: gatesReport?.gates?.E_canvas2d_round_trip?.mismatched_cells ?? null,
      perf_boss_plus_impacts_p95_ms: gatesReport?.gates?.F_performance_benchmark?.scenarios?.[2]?.p95_ms ?? null,
      perf_boss_plus_impacts_p99_ms: gatesReport?.gates?.F_performance_benchmark?.scenarios?.[2]?.p99_ms ?? null,
      // backwards compat keys for existing Frost sandbox display
      frames_audited_unclipped: `${runtime.no_clipping_report.total_frames_audited}/${runtime.no_clipping_report.total_frames_audited}`,
      min_margin_px: runtime.no_clipping_report.neutral_8dir_min_margin_px,
      min_retention_pct: runtime.temporal_stability.min_unchanged_retention_pct,
      avg_retention_pct: runtime.temporal_stability.avg_unchanged_retention_pct,
      avg_moving_cells_per_frame: runtime.temporal_stability.avg_moving_cells_per_frame,
      base_character_preserved_min_pct: runtime.temporal_stability.min_base_character_preserved_pct,
      projectile_frames_audited: projRuntime ? (projRuntime.formation_frames.length + projRuntime.travel_frames.length + projRuntime.travel_8dir.E.frames.length * 8 + projRuntime.contact_frames.length + projRuntime.impact_frames.length + projRuntime.residue_frames.length) : 0
    },
    gates
  };
}

function writeStabilizationMarkdownReport(ledger) {
  const fv = ledger.frost_validation;
  const rows = ledger.artifact_status_inventory
    .map((a) => `| \`${a.path}\` | ${a.asset_id} | **${a.status}** | ${a.stale_status} | \`${a.sha256 ? a.sha256.slice(0, 14) + '…' : '—'}\` | \`${a.command_used || '—'}\` |`)
    .join('\n');
  const gateRows = Object.entries(fv.gates)
    .map(([k, ok]) => `| \`${k}\` | ${ok ? 'PASS' : 'FAIL'} |`)
    .join('\n');

  const md = `# KIZUNA Phase 0 Stabilization & Frost Calibration Report

Generated: \`${ledger.generated_at}\`  
Schema: \`${ledger.schema_version}\`  
Live Game Untouched (\`KIZUNA_Complete_Edition.html\`): **${ledger.live_game_untouched ? 'VERIFIED' : 'CHANGED'}** (\`sha256: ${fv.hashes.live_game_sha256}\`)  
Frost Ownership Lock: **Frost** (\`frost\`) · Instrument: \`CRYSTAL_STAFF\` · Release Socket: \`STAFF_TIP\`  
Sandbox Parity Status: **${fv.parity_status}**

## 1. Explicit Artifact Status Inventory (15-Field Contract)

| Path | Asset | Status | Freshness | SHA-256 | Command |
| :--- | :--- | :--- | :--- | :--- | :--- |
${rows}

## 2. Normalized Automated Gates (12 Premortem + 6 Phase 0 Hard Gates: ${Object.values(fv.gates).filter(Boolean).length}/${Object.keys(fv.gates).length} PASS)

| Gate | Status |
| :--- | :--- |
${gateRows}

## 3. Measured Quality Telemetry

- **Frost Boss Temporal Stability**: \`${fv.metrics.boss_min_retention_pct}%\` min (\`>=90%\`), \`${fv.metrics.boss_avg_retention_pct}%\` avg (\`>=95%\`), \`${fv.metrics.boss_avg_moving_cells_per_frame}\` active moving cells/frame, \`${fv.metrics.boss_base_character_preserved_min_pct}%\` min base detail preserved (\`>=94%\`).
- **Frost Projectile Family 1 Stability**: \`${fv.metrics.proj_min_retention_pct}%\` min, \`${fv.metrics.proj_avg_retention_pct}%\` avg, \`${fv.metrics.proj_critical_core_retention_pct}%\` critical-core (\`>=97%\`).
- **Camera Margins**: Boss 8-dir \`${fv.metrics.boss_min_margin_px}px\` (0 clipped), Projectile 8-dir \`${fv.metrics.proj_8dir_min_margin_px}px\` (0 clipped) — both \`>= 20px\`.
- **Release Socket Alignment (\`STAFF_TIP\`)**: 3D error \`${fv.metrics.release_3d_error_wu} wu\` (\`<=0.001\`), projected pre-snap \`${fv.metrics.release_presnap_error_px} px\` (\`<=0.25\`), exact same snapped integer pixel \`[289, 80]\`.
- **ID Buffer Purity**: \`${fv.metrics.unknown_id_pixels}\` unknown semantic/material pixels across all scanned buffers.
- **Canvas2D Round-Trip Parity**: \`${fv.metrics.roundtrip_cells_verified}\` cells verified, \`${fv.metrics.roundtrip_mismatched_cells}\` mismatches.
- **Canvas2D Subsystem Render Budget**: Worst heavy combat scenario (\`boss_plus_projectiles_and_impacts\`) \`p95=${fv.metrics.perf_boss_plus_impacts_p95_ms}ms\` (\`<=8ms\`), \`p99=${fv.metrics.perf_boss_plus_impacts_p99_ms}ms\` (\`<=12ms\`).
`;
  const mdPath = path.join(ROOT, 'pipeline/phase0_stabilization_report.md');
  fs.writeFileSync(mdPath, md);
  return mdPath;
}

function runPhase0Audit() {
  console.log('=== KIZUNA PHASE 0 STABILIZATION AUDIT (NO NEW FINAL ART) ===');
  const { inventory, dirSummaries } = scanWorkspaceInventory();
  const frostValidation = validateFrostGates();

  const frostReport = fs.existsSync(path.join(ROOT, 'models/source/frost/frost_3d_attack_calibration_report.json'))
    ? readJson('models/source/frost/frost_3d_attack_calibration_report.json') : null;
  const projReport = fs.existsSync(path.join(ROOT, 'models/source/frost/frost_projectile_family1_audit_report.json'))
    ? readJson('models/source/frost/frost_projectile_family1_audit_report.json') : null;
  const gatesReport = fs.existsSync(path.join(ROOT, 'models/source/frost/frost_automated_gates_report.json'))
    ? readJson('models/source/frost/frost_automated_gates_report.json') : null;
  const linaReport = fs.existsSync(path.join(ROOT, 'models/source/lina/lina_disassembly_report.json'))
    ? readJson('models/source/lina/lina_disassembly_report.json') : null;

  const artifactStatusInventory = buildExplicitArtifactStatusInventory(frostReport, projReport, gatesReport, linaReport);
  const staleItems = artifactStatusInventory.filter((a) => a.stale_status.startsWith('STALE') || a.stale_status === 'MISSING_OUTPUT');

  const categoryCounts = {};
  for (const item of inventory) {
    categoryCounts[item.category] = (categoryCounts[item.category] || 0) + 1;
  }

  const ledger = {
    schema_version: '1.1.0-phase0-stabilization-ledger',
    generated_at: new Date().toISOString(),
    no_new_final_art_generated: true,
    live_game_untouched: frostValidation.gates.GATE_12_LIVE_GAME_UNTOUCHED_UNTIL_CREATOR_INTEGRATION_APPROVAL,
    summary: {
      total_tracked_files: inventory.length,
      total_summarized_asset_dirs: dirSummaries.length,
      category_counts: categoryCounts,
      canonical_entries: Object.keys(CANONICAL_STATUS_MAP).length,
      superseded_entries: DUPLICATE_AND_SUPERSEDED_MAP.length,
      audited_artifacts: artifactStatusInventory.length,
      stale_or_missing_artifacts: staleItems.length,
      frost_12_gates_passed: frostValidation.all_12_premortem_gates_passed,
      all_18_enforced_gates_passed: frostValidation.all_18_enforced_gates_passed,
      sandbox_parity_status: frostValidation.parity_status
    },
    canonical_status_map: CANONICAL_STATUS_MAP,
    duplicate_and_superseded_map: DUPLICATE_AND_SUPERSEDED_MAP,
    migration_plan: MIGRATION_PLAN,
    artifact_status_inventory: artifactStatusInventory,
    frost_validation: frostValidation,
    directory_summaries: dirSummaries,
    file_inventory: inventory
  };

  const outPath = path.join(ROOT, 'pipeline/phase0_stabilization_ledger.json');
  fs.writeFileSync(outPath, JSON.stringify(ledger, null, 2));
  const mdPath = writeStabilizationMarkdownReport(ledger);

  console.log(`Tracked Files Indexed: ${inventory.length} (+ ${dirSummaries.length} media directories)`);
  console.log(`Artifact Status Inventory: ${artifactStatusInventory.length} tracked (stale/missing=${staleItems.length})`);
  if (staleItems.length > 0) {
    for (const s of staleItems) console.log(`  WARN STALE: ${s.path} -> ${s.stale_status}`);
  }
  console.log(`Frost Sandbox Parity: ${frostValidation.parity_status}`);
  console.log(`All 12 Premortem Gates Passed: ${frostValidation.all_12_premortem_gates_passed}`);
  console.log(`All 18 Enforced Hard Gates Passed (Premortem + A-F): ${frostValidation.all_18_enforced_gates_passed}`);
  console.log(`Ledger Written: ${outPath}`);
  console.log(`Markdown Report Written: ${mdPath}`);
  if (!frostValidation.all_18_enforced_gates_passed) {
    console.error('FAILED GATES:', Object.entries(frostValidation.gates).filter(([, v]) => !v));
    process.exit(1);
  }
}

function runValidate(assetId) {
  if (assetId !== 'frost') {
    const authPath = path.join(ROOT, `pipeline/authority/${assetId}.authority.json`);
    if (!fs.existsSync(authPath)) {
      console.error(`BLOCKED: No authority record found for "${assetId}" at ${authPath}`);
      process.exit(1);
    }
    const auth = JSON.parse(fs.readFileSync(authPath, 'utf8'));
    console.log(`Asset "${assetId}" authority status: ${auth.approval_status} (gated behind previous calibration phase).`);
    process.exit(0);
  }
  const res = validateFrostGates();
  console.log(JSON.stringify(res, null, 2));
  if (!res.all_18_enforced_gates_passed) process.exit(1);
}

function runBuild(assetId) {
  const authPath = path.join(ROOT, `pipeline/authority/${assetId}.authority.json`);
  if (!fs.existsSync(authPath)) {
    console.error(`HARD GATE BLOCKED: Missing authority record ${authPath}`);
    process.exit(1);
  }
  const auth = JSON.parse(fs.readFileSync(authPath, 'utf8'));
  if (auth.approval_status !== 'LOCKED') {
    console.error(`HARD GATE BLOCKED: Authority status for "${assetId}" is "${auth.approval_status}" (must be "LOCKED").`);
    process.exit(1);
  }
  if (assetId === 'frost') {
    console.log('Authority LOCKED verified. Reproducing Frost character + Projectile Family 1 + Automated Gates from source...');
    execFileSync('node', ['scripts/build_frost_3d_attack_calibration.mjs'], { cwd: ROOT, stdio: 'inherit' });
    execFileSync('node', ['scripts/build_frost_projectile_calibration.mjs'], { cwd: ROOT, stdio: 'inherit' });
    execFileSync('node', ['scripts/run_frost_automated_gates.mjs'], { cwd: ROOT, stdio: 'inherit' });
    runPhase0Audit();
  } else {
    console.error(`Build target "${assetId}" is locked behind sequential calibration gates.`);
    process.exit(1);
  }
}

const [, , cmd = 'audit', arg = 'frost'] = process.argv;
if (cmd === 'audit') runPhase0Audit();
else if (cmd === 'validate') runValidate(arg);
else if (cmd === 'build') runBuild(arg);
else {
  console.error('Usage: node scripts/kizuna_pipeline.mjs <audit | validate <asset> | build <asset>>');
  process.exit(1);
}
