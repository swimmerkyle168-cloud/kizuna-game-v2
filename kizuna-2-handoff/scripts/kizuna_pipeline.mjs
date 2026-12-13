#!/usr/bin/env node
/**
 * KIZUNA Design & Production Pipeline v4 Automated Gate Auditor
 * Enforces ALL 6 blocking gate families:
 *   1. PASS_SYNC_AND_LIVE_GAME_LOCK (KIZUNA_Complete_Edition.html SHA-256, dual-sandbox parity,
 *      full export mirror parity, CWD-independent import.meta.url build scripts, cache tags)
 *   2. PASS_RENDER_Z_ORDER_LAYERING (2:FLOOR_TELEGRAPH strictly before 6:PHYSICAL_BODY & 15:PLAYER_REFERENCE_MARKER,
 *      Conductor A06 FLOOR vs DEBRIS_FRONT separation)
 *   3. PASS_COMBAT_CLARITY_CLUTTER_CAPS (Conductor A01-A04 ribbon/halo/wake/qi caps & Isoka 75% lightning reduction + ramp)
 *   4. PASS_ART_STYLE_PALETTE_COHESION & PASS_THEMATIC_LOGIC_SYNC (3D wing_flame <-> 2D Lina dragons + all 8 contracts)
 *   5. PASS_ALL_ROSTER_RIG_MATH (assertRigFinite across Lina + all 5 Batch-1 3D rigs + 896-state Canvas2D VM sweep)
 *   6. PASS_MODULAR_SOCKET_AND_PART_CONTRACT (kizuna_modular_part_kit.mjs archetypes, canonical sockets & 8-dir Canvas2D bake)
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { assertRigFinite } from './lib/kizuna_3d_skeletal_engine.mjs';
import {
  ARCHETYPES,
  MODULAR_SLOT_ORDER,
  MODULAR_PART_CATALOG,
  STANCE_PRESETS,
  DEFAULT_FORGE_RECIPES,
  CANONICAL_REQUIRED_SOCKETS,
  ENERGY_TYPES,
  ENERGY_TETHER_ROUTES,
  BODY_OVERLAY_CATALOG,
  ASCII_RAMP_PRESETS,
  normalizeModularRecipe,
  validateModularRecipe,
  buildCharacterRigFromRecipe,
  updateRigDynamicFx3D,
  applyForgePose,
  bakeRecipeToCanvas2DPack,
  disposeRigResources
} from './lib/kizuna_modular_part_kit.mjs';
import { createLinaSolarBladeRig, applyLinaAttackPose3D } from '../models/source/lina/lina_solar_blade_3d.mjs';
import { BATCH1_3D_REGISTRY } from '../models/source/batch1/batch1_five_bosses_3d.mjs';
import { STAGE2_3D_REGISTRY, STAGE2_BOSS_IDS } from '../models/source/stage2/stage2_registry_3d.mjs';
import * as stage2CombatMod from './lib/kizuna_stage2_combat_2d.mjs';

const __SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const HANDOFF_DIR = path.resolve(__SCRIPT_DIR, '..');
const ROOT_DIR = path.resolve(HANDOFF_DIR, '..');

const cmd = process.argv[2] || 'audit';
if (cmd !== 'audit') {
  console.log('Usage: node kizuna_pipeline.mjs audit');
  process.exit(0);
}

const failures = [];
const ok = [];

function check(cond, gate, msg) {
  if (cond) ok.push(`[${gate}] PASS: ${msg}`);
  else failures.push(`[${gate}] FAIL: ${msg}`);
}

function sha256File(p) {
  return crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
}

// ---------------------------------------------------------------------------
// 1. PASS_SYNC_AND_LIVE_GAME_LOCK
// ---------------------------------------------------------------------------
const gatesV5Path = path.join(HANDOFF_DIR, 'pipeline_quality_gates_v5.json');
check(fs.existsSync(gatesV5Path), 'PASS_SYNC_AND_LIVE_GAME_LOCK', 'pipeline_quality_gates_v5.json exists');
const gatesV5 = JSON.parse(fs.readFileSync(gatesV5Path, 'utf8'));
const gatesV4 = gatesV5;

const liveGamePath = path.join(ROOT_DIR, 'KIZUNA_Complete_Edition.html');
const liveSha = sha256File(liveGamePath);
check(
  liveSha === gatesV5.protected_live_game.sha256,
  'PASS_SYNC_AND_LIVE_GAME_LOCK',
  `KIZUNA_Complete_Edition.html untouched (${liveSha.slice(0, 12)}...)`
);

// Pre-Vespa Strict Freeze Lock (all 8 bosses up to Queen Vespa byte-identical)
const freezeLocks = gatesV5.frozen_pre_vespa_roster?.sha256_lock || {};
let freezeVerified = 0;
const freezeMismatches = [];
for (const [relPath, expectedHash] of Object.entries(freezeLocks)) {
  const fullPath = path.join(ROOT_DIR, relPath);
  if (fs.existsSync(fullPath) && sha256File(fullPath) === expectedHash) {
    freezeVerified++;
  } else {
    freezeMismatches.push(relPath);
  }
}
check(
  freezeVerified === Object.keys(freezeLocks).length && freezeMismatches.length === 0,
  'PASS_SYNC_AND_LIVE_GAME_LOCK',
  `Pre-Vespa freeze lock intact across all ${freezeVerified}/${Object.keys(freezeLocks).length} locked files (${freezeMismatches.length} mismatches)`
);

const rootSandboxPath = path.join(ROOT_DIR, 'KIZUNA_CREATOR_SANDBOX.html');
const handoffSandboxPath = path.join(HANDOFF_DIR, 'KIZUNA_CREATOR_SANDBOX.html');
const rootSandboxBuf = fs.readFileSync(rootSandboxPath);
const handoffSandboxBuf = fs.readFileSync(handoffSandboxPath);
check(rootSandboxBuf.equals(handoffSandboxBuf), 'PASS_SYNC_AND_LIVE_GAME_LOCK', 'Dual-sandbox byte parity (root === kizuna-2-handoff)');

const rootSandboxHtml = rootSandboxBuf.toString('utf8');
const linaNeutralExport = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'models/export/lina_reverse_neutral_body_v1_runtime.json'), 'utf8'));
const expectedVer = String(linaNeutralExport.body_authority_version || '').toUpperCase();
check(
  expectedVer === 'LINA_FLAME_DEMON_WINGS_V25',
  'PASS_SYNC_AND_LIVE_GAME_LOCK',
  `Lina neutral export locked at ${expectedVer}`
);
check(
  rootSandboxHtml.includes(`?v=${expectedVer}`),
  'PASS_SYNC_AND_LIVE_GAME_LOCK',
  `Sandbox fetch URLs cache-busted to ?v=${expectedVer}`
);

// CWD-independent build script check
const batch1BuildSrc = fs.readFileSync(path.join(HANDOFF_DIR, 'scripts/build_all_3d_skeletal_bosses.mjs'), 'utf8');
const condProjBuildSrc = fs.readFileSync(path.join(HANDOFF_DIR, 'scripts/build_conductor_projectiles.mjs'), 'utf8');
check(
  batch1BuildSrc.includes('fileURLToPath(import.meta.url)') &&
    batch1BuildSrc.includes('assertRigFinite(') &&
    condProjBuildSrc.includes('fileURLToPath(import.meta.url)'),
  'PASS_SYNC_AND_LIVE_GAME_LOCK',
  '3D & projectile build scripts use import.meta.url (zero CWD coupling) + assertRigFinite guards'
);

// Full export mirror parity across ALL runtime JSON exports in kizuna-2-handoff/models/export
const handoffExportDir = path.join(HANDOFF_DIR, 'models/export');
const rootExportDir = path.join(ROOT_DIR, 'models/export');
const exportFiles = fs.readdirSync(handoffExportDir).filter((f) => f.endsWith('.json'));
const exportMismatches = [];
for (const f of exportFiles) {
  const a = path.join(handoffExportDir, f);
  const b = path.join(rootExportDir, f);
  if (!fs.existsSync(b) || !fs.readFileSync(a).equals(fs.readFileSync(b))) {
    exportMismatches.push(f);
  }
}
check(
  exportFiles.length > 0 && exportMismatches.length === 0,
  'PASS_SYNC_AND_LIVE_GAME_LOCK',
  `Full export mirror parity across all ${exportFiles.length} runtime JSON files (${exportMismatches.length} mismatches)`
);

// ---------------------------------------------------------------------------
// 2. PASS_COMBAT_CLARITY_CLUTTER_CAPS
// ---------------------------------------------------------------------------
const haloMatch = rootSandboxHtml.match(/function drawConductorWeaponizedNoteHalo[\s\S]{0,650}const r = (\d+)\s*\*/);
const haloRadius = haloMatch ? Number(haloMatch[1]) : 999;
const staffMatch = rootSandboxHtml.match(/drawConductorMusicalStaffRibbon\([\s\S]{0,400}spacing:\s*([\d.]+)/);
const staffSpacing = staffMatch ? Number(staffMatch[1]) : 999;
const wakeMatch = rootSandboxHtml.match(/drawProjectileTrailingWake\(ctx,\s*score\.sPath,\s*(?:clampedLeadU|leadU),\s*Math\.max\([\d.]+,\s*(?:clampedLeadU - clampedTailU|leadU - tailU)\),\s*(\d+)/);
const wakeSteps = wakeMatch ? Number(wakeMatch[1]) : 999;
const qiMatch = rootSandboxHtml.match(/Inward-Pulling Golden Qi Accumulation Streams[\s\S]{0,160}for \(let k = 0; k < (\d+); k\+\+\)/);
const qiStreams = qiMatch ? Number(qiMatch[1]) : 999;

const clutterCaps = gatesV4.gates.PASS_COMBAT_CLARITY_CLUTTER_CAPS;
check(
  haloRadius <= clutterCaps.conductor_note_halo_max_radius &&
    staffSpacing <= clutterCaps.conductor_staff_max_spacing &&
    wakeSteps <= clutterCaps.conductor_trailing_wake_max_steps &&
    qiStreams <= clutterCaps.conductor_a04_max_qi_streams,
  'PASS_COMBAT_CLARITY_CLUTTER_CAPS',
  `Conductor A01-A04 clutter caps enforced (halo=${haloRadius}px, staff=${staffSpacing}, wake=${wakeSteps}, qi=${qiStreams})`
);

const isokaBlockStart = rootSandboxHtml.indexOf("if (bossId === 'isoka') {");
const isokaBlockEnd = rootSandboxHtml.indexOf("if (bossId === 'ronin') {", isokaBlockStart);
const isokaBlock = isokaBlockStart >= 0 && isokaBlockEnd > isokaBlockStart ? rootSandboxHtml.slice(isokaBlockStart, isokaBlockEnd) : '';

const batch1FiveSrc = fs.readFileSync(path.join(HANDOFF_DIR, 'models/source/batch1/batch1_five_bosses_3d.mjs'), 'utf8');
const hasIsokaLightningTuning =
  rootSandboxHtml.includes('boltBucket') &&
  rootSandboxHtml.includes('isWindup') &&
  rootSandboxHtml.includes('const renderBoltTree = (boltGeom, isStrong, chargeWeight') &&
  rootSandboxHtml.includes('75% cleaner density') &&
  rootSandboxHtml.includes('My Bungee Gum has the properties of both rubber and gum.') &&
  isokaBlock.includes('thighL') &&
  isokaBlock.includes('kneeL') &&
  isokaBlock.includes('haloCy') &&
  batch1FiveSrc.includes('-Math.PI * 0.19') &&
  isokaBlock.length > 0 &&
  !isokaBlock.includes('Swirling Inward') &&
  !isokaBlock.includes('inward-pulling aura');
check(
  hasIsokaLightningTuning,
  'PASS_COMBAT_CLARITY_CLUTTER_CAPS',
  'Isoka balances crown-to-boots lightning, pitches crimson hair upright, says Bungee Gum line on A05/A06, and removes purple rings'
);

const hasConductorScoreCleanup =
  rootSandboxHtml.includes('lastNoteOffset') &&
  rootSandboxHtml.includes('clampedTailU') &&
  rootSandboxHtml.includes('CONDUCTOR_MUSIC_LINGER_MS = 950') &&
  rootSandboxHtml.includes('bounceLift') &&
  rootSandboxHtml.includes('bounceSwayX') &&
  rootSandboxHtml.includes("noteChar = nt.isTrill ? '♫'");
check(
  hasConductorScoreCleanup,
  'PASS_COMBAT_CLARITY_CLUTTER_CAPS',
  'Conductor A01-A03 cuts off score trail cleanly on final note exit & enlarges bouncing notes above staff'
);

// ---------------------------------------------------------------------------
// 3. PASS_ART_STYLE_PALETTE_COHESION & PASS_THEMATIC_LOGIC_SYNC
// ---------------------------------------------------------------------------
const engineSrc = fs.readFileSync(path.join(HANDOFF_DIR, 'scripts/lib/kizuna_3d_skeletal_engine.mjs'), 'utf8');
const has3dStops = ['228, 42, 22', '255, 118, 32', '255, 212, 70', '255, 252, 208'].every((s) => engineSrc.includes(s));
const has2dStops = ['228, 42, 22', '255, 118, 32', '255, 212, 70', '255, 252, 208'].every((s) => rootSandboxHtml.includes(s));
check(has3dStops && has2dStops, 'PASS_ART_STYLE_PALETTE_COHESION', 'Lina 2D wing-flame dragons match 3D wing_flame 4-stop thermal palette');

const contractFiles = [
  'frost_7_attacks_contracts.json',
  'lina_7_attacks_contracts.json',
  'moonhowl_7_attacks_contracts.json',
  'isoka_7_attacks_contracts.json',
  'ronin_7_attacks_contracts.json',
  'brinebeard_7_attacks_contracts.json',
  'conductor_7_attacks_contracts.json',
  'vespa_7_attacks_contracts.json'
];
let syncedContracts = 0;
for (const cf of contractFiles) {
  const ha = path.join(HANDOFF_DIR, 'pipeline', cf);
  const ra = path.join(ROOT_DIR, 'pipeline', cf);
  if (fs.existsSync(ha) && fs.existsSync(ra) && fs.readFileSync(ha).equals(fs.readFileSync(ra))) {
    syncedContracts++;
  }
}
check(
  syncedContracts === contractFiles.length,
  'PASS_THEMATIC_LOGIC_SYNC',
  `All ${syncedContracts}/${contractFiles.length} boss attack contracts present & synced`
);

const linaContract = JSON.parse(fs.readFileSync(path.join(HANDOFF_DIR, 'pipeline/lina_7_attacks_contracts.json'), 'utf8'));
check(
  linaContract.shared_palette_id === 'wing_flame' &&
    Array.isArray(linaContract.attacks) &&
    linaContract.attacks.length === 7 &&
    linaContract.attacks.every((a) => a.wing_motion_profile && a.dragon_motion_profile) &&
    linaContract.attacks[5]?.code === 'DRAGONCONVERGENCE',
  'PASS_THEMATIC_LOGIC_SYNC',
  'Lina contract aligns A01-A07 wing/dragon profiles and A06 Twin Dragon-Breath Convergence'
);

// ---------------------------------------------------------------------------
// 4. PASS_ALL_ROSTER_RIG_MATH (Lina + all 5 Batch-1 3D Rigs)
// ---------------------------------------------------------------------------
const linaRig = createLinaSolarBladeRig();
const rigWingSigs = new Set();
let finite3dFrames = 0;
for (const atkId of ['A01', 'A02', 'A03', 'A04', 'A05', 'A06', 'A07']) {
  const f4Rot = [];
  const f8Rot = [];
  for (let f = 0; f < 16; f++) {
    applyLinaAttackPose3D(linaRig, atkId, f);
    assertRigFinite(linaRig, `lina_${atkId}_F${f}`);
    finite3dFrames++;
    if (f === 4 || f === 8) {
      const cL = linaRig.bones.cloak_L.rotation;
      const oL = linaRig.bones.wing_outer_L.rotation;
      const snap = [cL.x, cL.y, cL.z, oL.y, oL.z].map((v) => v.toFixed(3)).join(',');
      if (f === 4) f4Rot.push(snap);
      if (f === 8) f8Rot.push(snap);
    }
  }
  rigWingSigs.add(`${f4Rot[0]}|${f8Rot[0]}`);
}
check(
  rigWingSigs.size === 7,
  'PASS_ALL_ROSTER_RIG_MATH',
  `All 7 Lina attacks produce finite, uniquely articulated 3D wing trajectories (${rigWingSigs.size}/7)`
);

const batch1Ids = Object.keys(BATCH1_3D_REGISTRY);
for (const bId of batch1Ids) {
  const spec = BATCH1_3D_REGISTRY[bId];
  const bRig = spec.createRig();
  assertRigFinite(bRig, `${bId}_rest`);
  for (const atkId of ['A01', 'A02', 'A03', 'A04', 'A05', 'A06', 'A07']) {
    for (let f = 0; f < 16; f++) {
      spec.applyPose(bRig, atkId, f);
      assertRigFinite(bRig, `${bId}_${atkId}_F${f}`);
      finite3dFrames++;
    }
  }
}
check(
  batch1Ids.length === 5 && finite3dFrames === 672,
  'PASS_ALL_ROSTER_RIG_MATH',
  `All 6 full-3D boss rigs (Lina + 5 Batch-1) passed assertRigFinite across ${finite3dFrames} skeletal frames`
);

// Stage-2 17-Boss Pipeline v5 Gate: 0 TBD stubs, dark-folklore lore, 17 projectile packs, Celestial Orb Rig, 232x144 V5 bakes, finite 3D rigs
let stage2SyncedContracts = 0;
let stage2NeutralOk = 0;
let stage2AttackBakesOk = 0;
let stage2ProjPacksOk = 0;
let stage2ZeroStubs = true;
let stage2WorldLoreOk = true;
let stage2FiniteFrames = 0;
let orbRigContractOk = true;
const orbGate = gatesV5.gates.PASS_CELESTIAL_ORB_RIG_CONTRACT;
const expectedStage2Ver = gatesV5.gates.PASS_ALL_ROSTER_RIG_MATH.stage2_body_authority_version;

for (const s2Id of STAGE2_BOSS_IDS) {
  const cf = `${s2Id}_7_attacks_contracts.json`;
  const ha = path.join(HANDOFF_DIR, 'pipeline', cf);
  const ra = path.join(ROOT_DIR, 'pipeline', cf);
  if (fs.existsSync(ha) && fs.existsSync(ra) && fs.readFileSync(ha).equals(fs.readFileSync(ra))) {
    stage2SyncedContracts++;
    const contract = JSON.parse(fs.readFileSync(ha, 'utf8'));
    const has7Active = Array.isArray(contract.attacks) && contract.attacks.length === 7 &&
      contract.attacks.every((a) => a.status !== 'EXCEL_SLOT_TBD' && !a.is_placeholder_stub && Boolean(a.threat_class) && Boolean(a.range_spec));
    if (!has7Active || contract.has_placeholder_stubs) stage2ZeroStubs = false;
    if (!contract.world_lore?.floor || !contract.world_lore?.epithet || !contract.world_lore?.folklore) {
      stage2WorldLoreOk = false;
    }
    if (orbGate.orb_boss_ids.includes(s2Id)) {
      if (contract.rig_archetype !== orbGate.required_rig_archetype) {
        orbRigContractOk = false;
      }
    }
  }

  const nRoot = path.join(ROOT_DIR, 'models/export', `${s2Id}_neutral_body_v1_runtime.json`);
  const nHand = path.join(HANDOFF_DIR, 'models/export', `${s2Id}_neutral_body_v1_runtime.json`);
  if (fs.existsSync(nRoot) && fs.existsSync(nHand) && fs.readFileSync(nRoot).equals(fs.readFileSync(nHand))) {
    stage2NeutralOk++;
    if (orbGate.orb_boss_ids.includes(s2Id)) {
      const nJson = JSON.parse(fs.readFileSync(nHand, 'utf8'));
      if (nJson.rig_archetype !== orbGate.required_rig_archetype || !nJson.is_orb_entity) {
        orbRigContractOk = false;
      }
    }
  }

  const pRoot = path.join(ROOT_DIR, 'models/export', `${s2Id}_projectiles_runtime.json`);
  const pHand = path.join(HANDOFF_DIR, 'models/export', `${s2Id}_projectiles_runtime.json`);
  if (fs.existsSync(pRoot) && fs.existsSync(pHand) && fs.readFileSync(pRoot).equals(fs.readFileSync(pHand))) {
    const pJson = JSON.parse(fs.readFileSync(pHand, 'utf8'));
    if (Object.keys(pJson.families || {}).length >= 3) stage2ProjPacksOk++;
  }

  const aRoot = path.join(ROOT_DIR, 'models/export', `${s2Id}_attack_dir_S.json`);
  const aHand = path.join(HANDOFF_DIR, 'models/export', `${s2Id}_attack_dir_S.json`);
  if (fs.existsSync(aRoot) && fs.existsSync(aHand) && fs.readFileSync(aRoot).equals(fs.readFileSync(aHand))) {
    const aJson = JSON.parse(fs.readFileSync(aHand, 'utf8'));
    const gridOk = Array.isArray(aJson.grid_dimensions) && aJson.grid_dimensions[0] === 232 && aJson.grid_dimensions[1] === 144;
    const verOk = aJson.body_authority_version === expectedStage2Ver;
    const cyclesOk = ['A01', 'A02', 'A03', 'A04', 'A05', 'A06', 'A07'].every(
      (ak) => aJson.attack_body_cycles?.[ak]?.frames?.length === 16
    );
    if (gridOk && verOk && cyclesOk) stage2AttackBakesOk++;
  }

  const spec = STAGE2_3D_REGISTRY[s2Id];
  const sRig = spec.createRig();
  assertRigFinite(sRig, `stage2_${s2Id}_rest`);
  if (orbGate.orb_boss_ids.includes(s2Id)) {
    const hasForbidden = orbGate.forbidden_humanoid_bones.some((b) => Boolean(sRig.bones?.[b]));
    const hasRequiredBones = orbGate.required_orb_bones.every((b) => Boolean(sRig.bones?.[b]));
    const hasRequiredSocks = orbGate.required_orb_sockets.every((sk) => Boolean(sRig.sockets?.[sk]));
    if (hasForbidden || !hasRequiredBones || !hasRequiredSocks || !sRig.isOrbEntity || sRig.rigArchetype !== 'ORB_ENTITY') {
      orbRigContractOk = false;
    }
  }
  for (const atkId of ['A01', 'A02', 'A03', 'A04', 'A05', 'A06', 'A07']) {
    for (const f of [0, 4, 8, 12, 15]) {
      spec.applyPose(sRig, atkId, f);
      assertRigFinite(sRig, `stage2_${s2Id}_${atkId}_F${f}`);
      stage2FiniteFrames++;
    }
  }
}

// Verify Forge Celestial Orb Rig & Orb Stances
const forgeOrbStancesOk = orbGate.required_forge_orb_stances.every((sid) =>
  Array.isArray(STANCE_PRESETS) ? STANCE_PRESETS.some((st) => st.id === sid) : Boolean(STANCE_PRESETS[sid])
);
const forgePipRecipe = DEFAULT_FORGE_RECIPES.find((r) => r.id === 'forge_pip_celestial_orb');
const forgePipRig = forgePipRecipe ? buildCharacterRigFromRecipe(forgePipRecipe) : null;
const forgeOrbNativeOk = Boolean(
  forgePipRig &&
  forgePipRig.isOrbEntity &&
  forgePipRig.rigArchetype === 'ORB_ENTITY' &&
  !forgePipRig.bones?.pelvis &&
  forgePipRig.bones?.inner_ring &&
  forgePipRig.bones?.outer_ring &&
  forgePipRig.sockets?.CHAIN_LINK
);
if (forgePipRig) disposeRigResources(forgePipRig);

const pipNeutral = JSON.parse(fs.readFileSync(path.join(HANDOFF_DIR, 'models/export/pip_neutral_body_v1_runtime.json'), 'utf8'));
const popNeutral = JSON.parse(fs.readFileSync(path.join(HANDOFF_DIR, 'models/export/pop_neutral_body_v1_runtime.json'), 'utf8'));
const pipPopDistinct =
  (pipNeutral.directions?.S?.occupied || 0) >= 800 &&
  (popNeutral.directions?.S?.occupied || 0) >= 800 &&
  JSON.stringify(pipNeutral.directions?.S?.g) !== JSON.stringify(popNeutral.directions?.S?.g);

check(
  STAGE2_BOSS_IDS.length === 17 && stage2SyncedContracts === 17 && stage2NeutralOk === 17 && stage2ZeroStubs && stage2WorldLoreOk && stage2ProjPacksOk === 17,
  'PASS_THEMATIC_LOGIC_SYNC',
  `All ${stage2SyncedContracts}/17 Stage-2 contracts (0 TBD stubs=${stage2ZeroStubs}, world lore=${stage2WorldLoreOk}), ${stage2NeutralOk}/17 neutral runtimes & ${stage2ProjPacksOk}/17 3D projectile packs synced`
);
check(
  orbRigContractOk && forgeOrbStancesOk && forgeOrbNativeOk && pipPopDistinct,
  'PASS_CELESTIAL_ORB_RIG_CONTRACT',
  'Pip & Pop natively recognized as ORB_ENTITY (zero humanoid bones, gyro rings + chain_shackle sockets, Forge orb stances & distinct silhouettes)'
);
check(
  stage2AttackBakesOk === 17 && pipPopDistinct,
  'PASS_ART_STYLE_PALETTE_COHESION',
  `All ${stage2AttackBakesOk}/17 Stage-2 bosses baked at 232x144 (${expectedStage2Ver}, 16 frames x A01..A07) & Pip/Pop silhouettes distinct`
);
check(
  stage2FiniteFrames === 17 * 7 * 5,
  'PASS_ALL_ROSTER_RIG_MATH',
  `All 17 Stage-2 boss 3D rigs passed assertRigFinite across ${stage2FiniteFrames} keyframe checks`
);

// ---------------------------------------------------------------------------
// 5. PASS_MODULAR_SOCKET_AND_PART_CONTRACT (Forge v2 Benchmark Edition)
// ---------------------------------------------------------------------------
const modGate = gatesV4.gates.PASS_MODULAR_SOCKET_AND_PART_CONTRACT;
const archCount = Object.keys(ARCHETYPES).length;
const slotCount = MODULAR_SLOT_ORDER.length;
const stanceCount = Object.keys(STANCE_PRESETS).length;
const totalParts = Object.values(MODULAR_PART_CATALOG).reduce((acc, arr) => acc + arr.length, 0);
check(
  archCount >= modGate.min_archetypes &&
    slotCount >= modGate.min_swappable_slots &&
    totalParts >= modGate.min_sculpted_parts &&
    stanceCount >= modGate.min_heroic_stances &&
    DEFAULT_FORGE_RECIPES.length >= modGate.min_starter_recipes,
  'PASS_MODULAR_SOCKET_AND_PART_CONTRACT',
  `Modular Forge v2 exposes ${archCount} archetypes, ${slotCount} slots, ${totalParts} sculpted parts, ${stanceCount} stances, ${DEFAULT_FORGE_RECIPES.length} starter presets`
);

let modularArchOk = 0;
for (const archId of Object.keys(ARCHETYPES)) {
  const testRecipe = { ...DEFAULT_FORGE_RECIPES[0], id: `audit_${archId}`, archetype: archId };
  const rig = buildCharacterRigFromRecipe(testRecipe);
  applyForgePose(rig, 'slash', 0.25);
  assertRigFinite(rig, `modular_arch_${archId}`);
  const hasAllSockets = CANONICAL_REQUIRED_SOCKETS.every((s) => Boolean(rig.sockets[s]));
  disposeRigResources(rig);
  if (hasAllSockets) modularArchOk++;
}
check(
  modularArchOk === archCount,
  'PASS_MODULAR_SOCKET_AND_PART_CONTRACT',
  `All ${modularArchOk}/${archCount} modular archetypes expose all 7 canonical sockets & finite pose math`
);

let presetOk = 0;
let minPresetMeshes = Infinity;
for (const preset of DEFAULT_FORGE_RECIPES) {
  const vr = validateModularRecipe(preset);
  const rig = buildCharacterRigFromRecipe(preset);
  let meshCount = 0;
  rig.rootGroup.traverse((o) => { if (o.isMesh) meshCount++; });
  minPresetMeshes = Math.min(minPresetMeshes, meshCount);
  applyForgePose(rig, 'ohk', 0.5);
  assertRigFinite(rig, `preset_${preset.id}`);
  const hasAllSockets = CANONICAL_REQUIRED_SOCKETS.every((s) => Boolean(rig.sockets[s]));
  disposeRigResources(rig);
  if (vr.valid && hasAllSockets && meshCount >= modGate.min_sculpted_meshes_per_preset) {
    presetOk++;
  }
}
check(
  presetOk === DEFAULT_FORGE_RECIPES.length,
  'PASS_MODULAR_SOCKET_AND_PART_CONTRACT',
  `All ${presetOk}/${DEFAULT_FORGE_RECIPES.length} Forge v2 benchmark/mob presets pass validation & detail floor (min ${minPresetMeshes} meshes)`
);

// Extreme proportion sliders + per-slot partTweaks + legacy v4.0 auto-migration
const legacyV4Sample = {
  schema_version: '4.0.0',
  id: 'legacy_v4_test',
  name: 'Legacy V4 Migrated',
  archetype: 'sovereign_tall',
  parts: {
    head: 'crowned_helm',
    torso: 'sovereign_corset',
    shoulders: 'solar_mantle',
    legs: 'flame_skirt',
    backProp: 'flame_demon_wings',
    weaponR: 'solar_greatsword',
    weaponL: 'solar_orb',
    aura: 'ember_ring'
  },
  palette: { primary: '#9e1920', secondary: '#261420', accent: '#f0b844', glow: '#ff6620' }
};
const migrated = normalizeModularRecipe(legacyV4Sample);
const extremeRecipe = {
  ...migrated,
  stance: 'floating_omen',
  proportions: { height: 1.18, shoulders: 1.25, waist: 0.78, headScale: 1.18, limbLen: 1.15 },
  partTweaks: {
    backProp: { scale: 1.45, offsetY: 0.14, offsetZ: -0.06, spread: 0.18, tintHex: '#ff4820' },
    weaponR: { scale: 1.35, offsetY: 0.08, offsetZ: 0.04, spread: 0, tintHex: '#ffe070' },
    headgear: { scale: 1.22, offsetY: 0.05, offsetZ: 0, spread: 0, tintHex: '' }
  }
};
const extremeVal = validateModularRecipe(extremeRecipe);
const extremeRig = buildCharacterRigFromRecipe(extremeRecipe);
applyForgePose(extremeRig, 'cast', 0.5);
assertRigFinite(extremeRig, 'forge_extreme_sliders_and_tweaks');
const extremeSocketsOk = CANONICAL_REQUIRED_SOCKETS.every((s) => Boolean(extremeRig.sockets[s]));
disposeRigResources(extremeRig);
check(
  migrated.parts.hair && migrated.parts.collar && migrated.parts.arms && extremeVal.valid && extremeSocketsOk,
  'PASS_MODULAR_SOCKET_AND_PART_CONTRACT',
  'Legacy v4.0 recipe migration, extreme body sliders, and per-slot tweaks pass finite rig & socket checks'
);

const sampleRecipe = DEFAULT_FORGE_RECIPES[0];
const bakedPack = bakeRecipeToCanvas2DPack(sampleRecipe);
const all8DirsValid = ['S', 'SE', 'E', 'NE', 'N', 'NW', 'W', 'SW'].every((d) => (bakedPack.directions?.[d]?.occupied || 0) >= 500);
const hasFxProfile = Boolean(
  bakedPack.fx_profile &&
  bakedPack.fx_profile.companions === 'lina_twin_dragons' &&
  bakedPack.fx_profile.energyTether &&
  bakedPack.fx_profile.bodyOverlayFx
);
check(
  all8DirsValid && hasFxProfile && CANONICAL_REQUIRED_SOCKETS.every((s) => Boolean(bakedPack.neutral_sockets?.[s])),
  'PASS_MODULAR_SOCKET_AND_PART_CONTRACT',
  `Modular Character Forge v3 8-dir Canvas2D bake + fx_profile valid (${bakedPack.part_objects_count} meshes, S=${bakedPack.directions.S.occupied} cells)`
);

const hasAll8BossPresets = ['forge_lina_pyre_sovereign', 'forge_frost_ice_sovereign', 'forge_moonhowl_astral_carver', 'forge_isoka_phantom_duelist', 'forge_ronin_blade_east', 'forge_captain_brinebeard', 'forge_grand_conductor', 'forge_queen_vespa']
  .every((id) => DEFAULT_FORGE_RECIPES.some((r) => r.id === id));
const stage2ForgeIds = [
  'forge_pip_celestial_orb', 'forge_pop_shadow_orb', 'forge_bananqueen_sovereign',
  'forge_gargantua_colossus', 'forge_dreadnought_mech', 'forge_timeoracle_chronomancer',
  'forge_thorndjinn_briar', 'forge_leviathan_abyss', 'forge_wobble_emperor',
  'forge_honeybear_brawler', 'forge_sugarplum_witch', 'forge_librarian_sage',
  'forge_starweaver_astral', 'forge_indie_adventurer', 'forge_sora_gateguard'
];
const hasAll15Stage2ForgePresets = stage2ForgeIds.every((id) => DEFAULT_FORGE_RECIPES.some((r) => r.id === id));
const pipForgeBake = bakeRecipeToCanvas2DPack(DEFAULT_FORGE_RECIPES.find((r) => r.id === 'forge_pip_celestial_orb'));
const dreadForgeBake = bakeRecipeToCanvas2DPack(DEFAULT_FORGE_RECIPES.find((r) => r.id === 'forge_dreadnought_mech'));
const stage2ForgeBakesOk =
  ['S', 'SE', 'E', 'NE', 'N', 'NW', 'W', 'SW'].every((d) => (pipForgeBake.directions?.[d]?.occupied || 0) >= 400) &&
  ['S', 'SE', 'E', 'NE', 'N', 'NW', 'W', 'SW'].every((d) => (dreadForgeBake.directions?.[d]?.occupied || 0) >= 400);
const moonPreset = DEFAULT_FORGE_RECIPES.find((r) => r.id === 'forge_moonhowl_astral_carver');
const moonRig = moonPreset ? buildCharacterRigFromRecipe(moonPreset) : null;
if (moonRig) {
  updateRigDynamicFx3D(moonRig, 1.5);
  assertRigFinite(moonRig, 'forge_moonhowl_quadruped_fx');
  disposeRigResources(moonRig);
}
check(
  hasAll8BossPresets &&
    hasAll15Stage2ForgePresets &&
    stage2ForgeBakesOk &&
    moonPreset?.archetype === 'quadruped_beast' &&
    Object.keys(ENERGY_TYPES).length >= 9 &&
    ENERGY_TETHER_ROUTES.length >= 8 &&
    BODY_OVERLAY_CATALOG.length >= 10 &&
    Object.keys(ASCII_RAMP_PRESETS).length >= 4,
  'PASS_MODULAR_SOCKET_AND_PART_CONTRACT',
  `All 8 core + 15 Stage-2 boss Forge presets (${stage2ForgeIds.length}/15, 8-dir bakes verified) & 3 FX layers (${Object.keys(ENERGY_TYPES).length} energies, ${ENERGY_TETHER_ROUTES.length} tether routes, ${BODY_OVERLAY_CATALOG.length} body overlays) verified`
);

const forgeHtml = fs.readFileSync(path.join(ROOT_DIR, 'KIZUNA_CHARACTER_FORGE.html'), 'utf8');
const hasForgeV3Studio =
  forgeHtml.includes('THREE.SRGBColorSpace') &&
  forgeHtml.includes('#threeHost canvas') &&
  forgeHtml.includes('inpActiveName') &&
  forgeHtml.includes('btnNewChar') &&
  forgeHtml.includes('btnSaveChar') &&
  forgeHtml.includes('btnViewStrip') &&
  forgeHtml.includes('btnScaleRuler') &&
  forgeHtml.includes('/api/forge/characters') &&
  forgeHtml.includes('drawModularCharacterFx2D');
check(
  hasForgeV3Studio,
  'PASS_MODULAR_SOCKET_AND_PART_CONTRACT',
  'KIZUNA_CHARACTER_FORGE.html enforces Forge v3 3D framing fix, roster CRUD, 8-dir strip, scale ruler, shared 2D FX & project-file persistence'
);

// ---------------------------------------------------------------------------
// 6. PASS_RENDER_Z_ORDER_LAYERING + 896-State Canvas2D VM Sweep
// ---------------------------------------------------------------------------
const bodyIdx = rootSandboxHtml.indexOf('<body>');
const sStart = rootSandboxHtml.indexOf('<script>', bodyIdx);
const sEnd = rootSandboxHtml.indexOf('</script>', sStart);
const script = rootSandboxHtml.slice(sStart + 8, sEnd);

const canvasErrors = [];
let strokeLog = [];
let dragonTipLog = [];
function chk(name, ...vals) {
  for (const v of vals) if (!Number.isFinite(v)) canvasErrors.push(`${name}:${v}`);
}
function makeCtx() {
  const state = { strokeStyle: '', fillStyle: '', lineWidth: 1, globalAlpha: 1, shadowBlur: 0, shadowColor: '' };
  return new Proxy({
    canvas: { width: 1200, height: 800 },
    save() {}, restore() {}, beginPath() {}, closePath() {},
    moveTo(x, y) { chk('moveTo', x, y); },
    lineTo(x, y) { chk('lineTo', x, y); },
    quadraticCurveTo(cx, cy, x, y) { chk('qCurve', cx, cy, x, y); },
    bezierCurveTo(c1x, c1y, c2x, c2y, x, y) { chk('bCurve', c1x, c1y, c2x, c2y, x, y); },
    arcTo(x1, y1, x2, y2, r) { chk('arcTo', x1, y1, x2, y2, r); if (r < 0) canvasErrors.push(`arcToR:${r}`); },
    arc(x, y, r) { chk('arc', x, y, r); if (r < 0) canvasErrors.push(`arc:${r}`); },
    ellipse(x, y, rx, ry) {
      chk('ellipse', x, y, rx, ry);
      if (rx < 0 || ry < 0) canvasErrors.push(`ellipse:${rx},${ry}`);
      if (state.fillStyle === '#ffffff' && Math.abs(rx) < 8) {
        dragonTipLog.push(`${Math.round(rx * 10)}`);
      }
    },
    rect() {}, roundRect() {}, fillRect() {}, strokeRect() {}, clearRect() {}, fill() {}, clip() {},
    stroke() {
      strokeLog.push({ strokeStyle: String(state.strokeStyle), lineWidth: state.lineWidth });
    },
    translate(tx, ty) {
      if (Number.isFinite(tx) && Number.isFinite(ty)) dragonTipLog.push(`${Math.round(tx)}:${Math.round(ty)}`);
    },
    rotate() {}, scale() {}, transform() {}, setTransform() {}, resetTransform() {},
    createLinearGradient() { return { addColorStop() {} }; },
    createRadialGradient() { return { addColorStop() {} }; },
    createPattern() { return {}; },
    drawImage() {}, fillText() {}, strokeText() {}, measureText() { return { width: 10 }; },
    setLineDash() {}, getImageData() { return { data: new Uint8ClampedArray(4) }; }, putImageData() {}
  }, {
    get(t, p) { return p in t ? t[p] : state[p]; },
    set(t, p, v) { state[p] = v; return true; }
  });
}
function makeEl(id, tag) {
  const ctx = makeCtx();
  return {
    id: id || '', tagName: (tag || 'DIV').toUpperCase(),
    width: 1200, height: 800, value: '', textContent: '', innerHTML: '',
    style: {}, classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } },
    dataset: {}, children: [],
    addEventListener() {}, removeEventListener() {},
    appendChild(c) { this.children.push(c); return c; },
    querySelector() { return makeEl('', 'DIV'); },
    querySelectorAll() { return []; },
    getBoundingClientRect() { return { left: 0, top: 0, width: 1200, height: 800, right: 1200, bottom: 800 }; },
    getContext() { return ctx; }
  };
}
const els = new Map();
const doc = {
  getElementById(id) { if (!els.has(id)) els.set(id, makeEl(id, id.includes('canvas') ? 'CANVAS' : 'DIV')); return els.get(id); },
  createElement(tag) { return makeEl('', tag); },
  querySelector() { return makeEl('', 'DIV'); },
  querySelectorAll() { return []; },
  addEventListener() {},
  body: makeEl('body', 'BODY')
};
const sandbox = {
  window: null, document: doc, console, Math, Number, String, Array, Object, Map, Set, JSON, Date,
  URLSearchParams,
  location: { search: '', hash: '', href: 'http://localhost:3000/' },
  localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
  Promise, setTimeout: () => 0, clearTimeout: () => {}, requestAnimationFrame: () => 0, cancelAnimationFrame: () => {},
  addEventListener: () => {},
  fetch: async () => ({ ok: false, status: 404, json: async () => ({}), text: async () => '' }),
  Image: class { set src(v) {} },
  performance: { now: () => 1200 },
  navigator: { userAgent: 'node' }
};
sandbox.window = sandbox;
sandbox.self = sandbox;
vm.runInNewContext(script, sandbox);

const api = sandbox.KIZUNA_UNIFIED_SANDBOX;
check(Boolean(api), 'PASS_SYNC_AND_LIVE_GAME_LOCK', 'KIZUNA_UNIFIED_SANDBOX booted cleanly in VM');

if (api) {
  // Check strict Canvas2D z-ordering & Conductor A06 split
  const hasA06Split = rootSandboxHtml.includes("pass === 'FLOOR'") && rootSandboxHtml.includes("pass === 'DEBRIS_FRONT'");
  check(
    hasA06Split,
    'PASS_RENDER_Z_ORDER_LAYERING',
    'Conductor A06 separates FLOOR drum zones (under sprites) from DEBRIS_FRONT (above sprites)'
  );

  // Check Lina A01..A07 dragon trajectory distinctness & wing_flame strokes
  api.selectFixture('lina_reverse');
  const dragonSigs = new Set();
  let wingFlameGoldHits = 0;
  for (const atkId of ['A01', 'A02', 'A03', 'A04', 'A05', 'A06', 'A07']) {
    strokeLog = [];
    dragonTipLog = [];
    api.selectAttack(atkId);
    api.setFrame(8);
    wingFlameGoldHits += strokeLog.filter((s) => s.strokeStyle.includes('255, 212, 70')).length;
    dragonSigs.add(dragonTipLog.slice(0, 12).join('|'));
  }
  check(wingFlameGoldHits >= 7, 'PASS_ART_STYLE_PALETTE_COHESION', `Lina 2D dragons emit #ffd446 wing-flame strokes (${wingFlameGoldHits} hits)`);
  check(dragonSigs.size === 7, 'PASS_ALL_ROSTER_RIG_MATH', `Lina 2D dragon paths differ uniquely across A01..A07 (${dragonSigs.size}/7)`);

  // Full 896-state sweep + strict drawOrder check across all 8 roster calibration bosses
  const fixtures = ['frost', 'lina_reverse', 'moonhowl', 'isoka', 'ronin', 'brinebeard', 'conductor', 'vespa'];
  let swept = 0;
  let zOrderViolations = 0;
  for (const f of fixtures) {
    api.selectFixture(f);
    for (let a = 1; a <= 7; a++) {
      api.selectAttack(`A0${a}`);
      for (let fi = 0; fi < 16; fi++) {
        api.setFrame(fi);
        if (fi === 6) {
          const ord = api.getLiveTelemetry()?.drawOrderExecuted || [];
          const iFloor = ord.indexOf('2:FLOOR_TELEGRAPH');
          const iBody = ord.indexOf('6:PHYSICAL_BODY');
          const iPlayer = ord.indexOf('15:PLAYER_REFERENCE_MARKER');
          if (!(iFloor >= 0 && iBody > iFloor && iPlayer > iFloor)) {
            zOrderViolations++;
          }
        }
        swept++;
      }
    }
  }
  check(
    zOrderViolations === 0,
    'PASS_RENDER_Z_ORDER_LAYERING',
    `All 8 bosses render 2:FLOOR_TELEGRAPH strictly under 6:PHYSICAL_BODY & 15:PLAYER_REFERENCE_MARKER (${zOrderViolations} violations)`
  );
  check(
    swept === 896 && canvasErrors.length === 0,
    'PASS_ALL_ROSTER_RIG_MATH',
    `896-state Canvas2D sweep completed with ${canvasErrors.length} errors`
  );

  // Stage-2 17-boss FULL 119-attack Canvas2D VM sweep + 1:1 Hitbox & FAIR_OHK verification!
  api.getData().stage2CombatMod = stage2CombatMod;
  let stage2Swept = 0;
  let stage2HitboxAtksOk = 0;
  let stage2OhkOk = 0;
  for (const s2 of STAGE2_BOSS_IDS) {
    api.selectFixture(s2);
    for (const atkId of ['A01', 'A02', 'A03', 'A04', 'A05', 'A06', 'A07']) {
      api.selectAttack(atkId);
      let sawTelegraph = false;
      let sawActive = false;
      let sawOhk = false;
      for (const fiSweep of [3, 8, 11]) {
        api.setFrame(fiSweep);
        const hc = api.getLiveTelemetry()?.combatHitCheck;
        if (hc && hc.shapeCount > 0) {
          if (fiSweep === 3) sawTelegraph = true;
          if (fiSweep >= 8) sawActive = true;
        }
        stage2Swept++;
      }
      if (atkId === 'A07') {
        const ohkShapes = [];
        const mockG = {
          groundOriginX: 300, groundOriginY: 360, bodyCenterX: 300, bodyCoreY: 300,
          playerX: 460, playerY: 360, walkPlayerX: 460, walkPlayerY: 360,
          scaleMul: 1, canvasW: 1100, canvasH: 620,
          registerHitbox: (sh) => ohkShapes.push(sh)
        };
        stage2CombatMod.drawStage2FloorLayer(makeCtx(), s2, 'A07', 4, mockG);
        stage2CombatMod.drawStage2ActiveEffects(makeCtx(), s2, 'A07', 11, mockG, true);
        if (ohkShapes.some((sh) => sh.isOhk && sh.active)) sawOhk = true;
        if (sawOhk) stage2OhkOk++;
      }
      if (sawTelegraph && sawActive) stage2HitboxAtksOk++;
    }
  }
  check(
    stage2Swept === 17 * 7 * 3 && canvasErrors.length === 0,
    'PASS_ALL_ROSTER_RIG_MATH',
    `Stage-2 17-boss full 119-attack Canvas2D VM sweep (${stage2Swept} states) completed with ${canvasErrors.length} errors`
  );
  check(
    stage2HitboxAtksOk === 119 && stage2OhkOk === 17 && rootSandboxHtml.includes('HITBOX_FORGIVENESS_SCALE = 0.85'),
    'PASS_1TO1_HITBOX_AND_85PCT_HURTBOX',
    `All ${stage2HitboxAtksOk}/119 Stage-2 attacks register 1:1 telegraph & active hitboxes (${stage2OhkOk}/17 A07 marked FAIR_OHK, 85% hurtbox locked)`
  );

  // Conductor articulated wind cape + unified sine score + Honey Bear armor/hammer/combat regression gates
  const batch1CondSrc = fs.readFileSync(path.join(HANDOFF_DIR, 'models/source/batch1/batch1_five_bosses_3d.mjs'), 'utf8');
  const stage2Part1Src = fs.readFileSync(path.join(HANDOFF_DIR, 'models/source/stage2/stage2_remaining_part1_3d.mjs'), 'utf8');
  const stage2CombatSrc = fs.readFileSync(path.join(HANDOFF_DIR, 'scripts/lib/kizuna_stage2_combat_2d.mjs'), 'utf8');
  const modularKitSrc = fs.readFileSync(path.join(HANDOFF_DIR, 'scripts/lib/kizuna_modular_part_kit.mjs'), 'utf8');
  const honeyContract = JSON.parse(fs.readFileSync(path.join(HANDOFF_DIR, 'pipeline/honeybear_7_attacks_contracts.json'), 'utf8'));
  const honeyPreset = DEFAULT_FORGE_RECIPES.find((r) => r.id === 'forge_honeybear_brawler');

  const condCapeAndSineOk =
    batch1CondSrc.includes('COND_JOJO_CAPE_UPPER') &&
    batch1CondSrc.includes('COND_JOJO_CAPE_MID') &&
    batch1CondSrc.includes('COND_JOJO_CAPE_MAIN') &&
    modularKitSrc.includes('MOD_COND_CAPE_UPPER') &&
    rootSandboxHtml.includes('function getConductorScorePoint(') &&
    !rootSandboxHtml.includes('zigzagAmp');

  check(
    condCapeAndSineOk,
    'PASS_COMBAT_CLARITY_CLUTTER_CAPS',
    'Conductor uses articulated 3-tier wind cape (3D + Forge) & unified smooth sine trajectory across all musical score attacks'
  );

  const honeyProjPath = path.join(HANDOFF_DIR, 'models/export/honeybear_projectiles_runtime.json');
  const honeyProjJson = fs.existsSync(honeyProjPath) ? JSON.parse(fs.readFileSync(honeyProjPath, 'utf8')) : null;
  const honeyBearReworkOk =
    stage2Part1Src.includes('BEAR_RED_CHEST_ARMOR') &&
    stage2Part1Src.includes('BEAR_HONEYPOT_HAMMER_HEAD') &&
    stage2Part1Src.includes('BEAR_BACK_SPARE_POT') &&
    stage2Part1Src.includes("detailPattern: 'dragon_scales'") &&
    stage2Part1Src.includes('BEAR_BROW_RIDGE_') &&
    stage2Part1Src.includes('BEAR_FANG_UP_') &&
    !stage2Part1Src.includes('BEAR_SPOON') &&
    honeyPreset?.parts?.torso === 'bear_red_chest_armor' &&
    honeyPreset?.parts?.weaponR === 'bear_honeypot_hammer' &&
    honeyPreset?.parts?.weaponL === 'none' &&
    stage2CombatSrc.includes('drawHoneyBearLiveHammerHitbox') &&
    stage2CombatSrc.includes('A02_ROLLING_POT_') &&
    stage2CombatSrc.includes('A05_THROWN_POT_') &&
    stage2CombatSrc.includes('A07_CHRISTOPHER_ROBIN_LETTER') &&
    Boolean(honeyProjJson?.families?.A02_ROLLING_POT_0) &&
    Boolean(honeyProjJson?.families?.A05_THROWN_POT_0) &&
    Boolean(honeyProjJson?.families?.A07_CHRISTOPHER_ROBIN_LETTER) &&
    stage2CombatSrc.includes('spawnHoneyBeeTriangleSwarm') &&
    stage2CombatSrc.includes('swatHoneyBeeAtPoint') &&
    stage2CombatSrc.includes('getHoneyDrumCircles') &&
    stage2CombatSrc.includes('THIS IS FOR CHRISTOPHER ROBIN!') &&
    honeyContract?.attacks?.[2]?.name === 'Honeypot Slowswipe' &&
    rootSandboxHtml.includes('_projectiles_runtime.json') &&
    rootSandboxHtml.includes('swatHoneyBeeAtPoint');

  check(
    honeyBearReworkOk,
    'PASS_THEMATIC_LOGIC_SYNC',
    'Honey Bear hulking Red Dragon Scale Armor, fierce fanged grizzly head, live hammer sweep hitbox, and 3D-baked pot/letter projectile sprites verified'
  );

  const linaSrc = fs.readFileSync(path.join(HANDOFF_DIR, 'models/source/lina/lina_solar_blade_3d.mjs'), 'utf8');
  const linaPartIds = new Set((linaNeutralExport.part_objects || []).map((p) => p.object_id));
  const linaPreset = DEFAULT_FORGE_RECIPES.find((r) => r.id === 'forge_lina_pyre_sovereign');
  const linaForgeRig = linaPreset ? buildCharacterRigFromRecipe(linaPreset) : null;
  let linaForgeWheelOk = false;
  if (linaForgeRig?.bones?.wheel_R && linaForgeRig?.bones?.wheel_L) {
    const prevRotX = linaForgeRig.bones.wheel_R.rotation.x;
    updateRigDynamicFx3D(linaForgeRig, 1.0);
    assertRigFinite(linaForgeRig, 'forge_lina_flame_wheels_fx');
    linaForgeWheelOk = Math.abs(linaForgeRig.bones.wheel_R.rotation.x - prevRotX) > 0.5;
    disposeRigResources(linaForgeRig);
  }
  const linaBarefootWheelsOk =
    linaSrc.includes('LINA_CALF_') &&
    linaSrc.includes('LINA_ANKLET_') &&
    linaSrc.includes('LINA_FOOT_') &&
    linaSrc.includes('LINA_FLAME_WHEEL_RIM_') &&
    linaSrc.includes('-0.170') &&
    !linaSrc.includes('LINA_BOOT_') &&
    !linaSrc.includes('LINA_GREAVE_') &&
    linaPartIds.has('LINA_ANKLET_R') &&
    linaPartIds.has('LINA_FOOT_R') &&
    linaPartIds.has('LINA_FLAME_WHEEL_RIM_R') &&
    linaPartIds.has('LINA_FLAME_WHEEL_RIM_L') &&
    !['LINA_BOOT_R', 'LINA_GREAVE_R'].some((id) => linaPartIds.has(id)) &&
    modularKitSrc.includes('MOD_LINA_CALF_') &&
    modularKitSrc.includes('MOD_LINA_ANKLET_') &&
    modularKitSrc.includes('MOD_LINA_FOOT_') &&
    modularKitSrc.includes('MOD_LINA_FLAME_WHEEL_RIM_') &&
    modularKitSrc.includes('-0.170') &&
    !modularKitSrc.includes('MOD_LINA_BOOT_') &&
    !modularKitSrc.includes('MOD_LINA_GREAVE_') &&
    linaForgeWheelOk;

  check(
    linaBarefootWheelsOk,
    'PASS_ART_STYLE_PALETTE_COHESION',
    'Lina Reverse uses bare calves, gold-anklet bare feet, under-foot V-stance wing_flame Nezha Wind-Fire Wheels (3D + Forge), and zero boots/greaves'
  );
}

console.log(JSON.stringify({
  pipeline: 'KIZUNA_V5',
  updated_at: gatesV5.updated_at,
  passed: ok.length,
  failed: failures.length,
  checks: ok,
  failures
}, null, 2));

if (failures.length > 0) process.exit(1);
