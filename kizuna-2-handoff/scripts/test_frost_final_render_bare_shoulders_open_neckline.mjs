import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import { buildFrostIceMaidenNeutral, SEMANTIC_REGISTRY } from '../models/source/frost/frost_ice_maiden_neutral.mjs';

const ROOT = process.cwd();
const sha256File = (relPath) =>
  crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, relPath))).digest('hex');
const sha256Str = (str) =>
  crypto.createHash('sha256').update(str).digest('hex');

const results = [];
function check(name, fn) {
  try {
    const detail = fn();
    results.push({ name, pass: true, detail });
    console.log(`[PASS] ${name}${detail ? ` — ${detail}` : ''}`);
  } catch (err) {
    results.push({ name, pass: false, detail: err.message });
    console.error(`[FAIL] ${name} — ${err.message}`);
  }
}

const runtime = JSON.parse(
  fs.readFileSync(path.join(ROOT, 'models/export/frost_revised_neutral_body_v2_runtime.json'), 'utf8')
);
const oldBaseline = JSON.parse(
  fs.readFileSync(path.join(ROOT, 'models/export/frost_old_neutral_baseline_snapshot.json'), 'utf8')
);
const sandboxHtml = fs.readFileSync(path.join(ROOT, 'KIZUNA_CREATOR_SANDBOX.html'), 'utf8');
const authorityJson = JSON.parse(
  fs.readFileSync(path.join(ROOT, 'pipeline/authority/frost.authority.json'), 'utf8')
);
const authorityRec = JSON.parse(
  fs.readFileSync(path.join(ROOT, 'models/source/frost/frost_authority_record.json'), 'utf8')
);
const ledgerJson = JSON.parse(
  fs.readFileSync(path.join(ROOT, 'pipeline/kizuna_complete_requirement_ledger.json'), 'utf8')
);

// 1. Live game untouched invariant
check('PROTECTED_LIVE_GAME_UNTOUCHED', () => {
  const actual = sha256File('KIZUNA_Complete_Edition.html');
  const expected = '88a9c5ef86016f180b398f81421d39eb80fa1170cdea1c78709dd445c5d37d7d';
  assert.equal(actual, expected, `KIZUNA_Complete_Edition.html hash mismatch: ${actual}`);
  return `sha256=${actual.slice(0, 16)}`;
});

// 2. Canonical 3D source model contains ZERO prohibited pauldron/shoulder-pad/choker meshes
check('SOURCE_3D_ZERO_PROHIBITED_SHOULDER_OR_NECK_STRUCTURES', () => {
  const built = buildFrostIceMaidenNeutral();
  const prohibitedPatterns = [
    /pauldron/i,
    /neck_collar/i,
    /collar_fur/i,
    /choker/i,
    /shoulder_spire/i,
    /shoulder_pad/i,
    /shoulder_armour/i,
    /high_chest_plate/i,
    /neck_guard/i
  ];
  const offending = [];
  const meshNames = [];
  built.rootGroup.traverse((obj) => {
    if (obj.isMesh) {
      meshNames.push(obj.name);
      if (prohibitedPatterns.some((re) => re.test(obj.name))) {
        offending.push(obj.name);
      }
    }
  });
  assert.equal(offending.length, 0, `Found prohibited meshes: ${offending.join(', ')}`);
  assert.equal(SEMANTIC_REGISTRY.pauldrons.deprecated, true, 'pauldrons must be marked deprecated');
  const requiredNames = [
    'frost_neck',
    'frost_collarbone_L',
    'frost_collarbone_R',
    'frost_shoulder_cap_L',
    'frost_shoulder_cap_R',
    'frost_upper_chest_exposed',
    'frost_bodice_top_edge_L',
    'frost_bodice_top_edge_R'
  ];
  for (const reqName of requiredNames) {
    assert.ok(meshNames.includes(reqName), `Missing required anatomy mesh: ${reqName}`);
  }
  return `${meshNames.length} meshes verified, 0 prohibited`;
});

// 3. Independent direct recomputation of final-render 108x60 ASCII hashes & upper-body cell diff
check('DIRECT_ASCII_HASH_AND_UPPER_BODY_DIFF', () => {
  const revisedGrid = runtime.directions?.FRONT?.ascii_108;
  const oldGrid = runtime.old_baseline_108 || oldBaseline.old_108;
  assert.ok(revisedGrid && revisedGrid.g && revisedGrid.cols === 108 && revisedGrid.rows === 60, 'Revised 108x60 grid missing');
  assert.ok(oldGrid && oldGrid.g && oldGrid.cols === 108 && oldGrid.rows === 60, 'Old baseline 108x60 grid missing');

  const recomputedRevisedHash = sha256Str(revisedGrid.g);
  const recomputedOldHash = sha256Str(oldGrid.g);
  assert.notEqual(recomputedRevisedHash, recomputedOldHash, 'Revised front grid is identical to old baseline!');
  assert.equal(recomputedRevisedHash, runtime.verification_metrics.revised_body_108_hash, 'Revised hash mismatch vs runtime manifest');
  assert.equal(recomputedOldHash, runtime.verification_metrics.old_body_108_hash, 'Old baseline hash mismatch vs runtime manifest');

  // Recompute upper-body diff directly on rows 10..26 (head/neck/shoulders/upper chest/bodice band)
  let upperUnion = 0;
  let upperChanged = 0;
  for (let r = 10; r <= 26; r++) {
    for (let c = 0; c < 108; c++) {
      const idx = r * 108 + c;
      const gNew = revisedGrid.g[idx] || ' ';
      const gOld = oldGrid.g[idx] || ' ';
      const cNew = revisedGrid.ci ? revisedGrid.ci[idx] : 0;
      const cOld = oldGrid.ci ? oldGrid.ci[idx] : 0;
      if (gNew !== ' ' || gOld !== ' ') {
        upperUnion++;
        if (gNew !== gOld || cNew !== cOld) upperChanged++;
      }
    }
  }
  const directPct = Number(((upperChanged / Math.max(1, upperUnion)) * 100).toFixed(2));
  assert.ok(directPct >= 20, `Upper-body cell change too small: ${directPct}% (< 20%)`);
  assert.ok(runtime.verification_metrics.upper_body_cell_change_pct_108 >= 20, 'Manifest upper-body change < 20%');
  return `directUpperDiff=${directPct}% (manifest=${runtime.verification_metrics.upper_body_cell_change_pct_108}%), hash=${recomputedRevisedHash.slice(0, 12)} != ${recomputedOldHash.slice(0, 12)}`;
});

// 4. Final-render prohibited structure counts = 0 & narrower shoulder silhouette
check('FINAL_RENDER_ZERO_PAULDRONS_AND_NARROWER_SHOULDERS', () => {
  const vm = runtime.verification_metrics;
  assert.equal(vm.pauldron_cells_visible, 0, 'pauldron_cells_visible must be 0');
  assert.equal(vm.shoulder_pad_components_visible, 0, 'shoulder_pad_components_visible must be 0');
  assert.equal(vm.high_chest_plate_cells, 0, 'high_chest_plate_cells must be 0');
  assert.equal(vm.neck_guard_cells, 0, 'neck_guard_cells must be 0');
  assert.ok(
    vm.revised_shoulder_width_cells_108 < vm.old_shoulder_width_cells_108,
    `Shoulder width did not narrow: ${vm.revised_shoulder_width_cells_108} vs ${vm.old_shoulder_width_cells_108}`
  );
  return `pauldrons=0, shoulderWidth=${vm.old_shoulder_width_cells_108}c -> ${vm.revised_shoulder_width_cells_108}c`;
});

// 5. All 8 required exposed anatomy & open-neckline semantic regions > 0 in final ASCII render
check('FINAL_RENDER_ALL_8_EXPOSED_ANATOMY_REGIONS_PRESENT', () => {
  const vm = runtime.verification_metrics;
  const frontSem = runtime.directions.FRONT.semantic_counts_108 || {};
  const requiredChecks = [
    ['exposed_neck_cells', vm.exposed_neck_cells, frontSem.FROST_NECK],
    ['left_collarbone_cells', vm.left_collarbone_cells, frontSem.FROST_COLLARBONE_LEFT],
    ['right_collarbone_cells', vm.right_collarbone_cells, frontSem.FROST_COLLARBONE_RIGHT],
    ['left_shoulder_cap_cells', vm.left_shoulder_cap_cells, frontSem.FROST_SHOULDER_CAP_LEFT],
    ['right_shoulder_cap_cells', vm.right_shoulder_cap_cells, frontSem.FROST_SHOULDER_CAP_RIGHT],
    ['upper_chest_cells', vm.upper_chest_cells, frontSem.FROST_UPPER_CHEST],
    ['open_neckline_cells', vm.open_neckline_cells, frontSem.FROST_OPEN_NECKLINE],
    ['bodice_top_edge_cells', vm.bodice_top_edge_cells, frontSem.FROST_BODICE_TOP_EDGE]
  ];
  for (const [label, vMetric, vFront] of requiredChecks) {
    assert.ok((vMetric || 0) > 0, `${label} must be > 0 (got ${vMetric})`);
    assert.ok((vFront || 0) > 0, `FRONT semantic count for ${label} must be > 0 (got ${vFront})`);
  }
  assert.ok((vm.skin_material_cells || 0) > 0, 'skin_material_cells must be > 0');
  return `neck=${vm.exposed_neck_cells}, clavL/R=${vm.left_collarbone_cells}/${vm.right_collarbone_cells}, capL/R=${vm.left_shoulder_cap_cells}/${vm.right_shoulder_cap_cells}, chest=${vm.upper_chest_cells}, openNeck=${vm.open_neckline_cells}, bodiceRim=${vm.bodice_top_edge_cells}`;
});

// 6. All 8 directions, 7 inspection layers, and 2 deformation poses exist with valid grids
check('DIRECTIONS_INSPECTION_LAYERS_AND_DEFORMATION_POSES_COMPLETE', () => {
  const reqDirs = ['FRONT', 'SOUTHWEST', 'SOUTHEAST', 'LEFT_SIDE', 'RIGHT_SIDE', 'REAR', 'NORTHEAST', 'NORTHWEST'];
  for (const d of reqDirs) {
    const entry = runtime.directions[d];
    assert.ok(entry?.ascii_108?.g?.length === 108 * 60, `Direction ${d} missing 108x60 ASCII grid`);
  }
  const reqLayers = [
    'BODY_ONLY',
    'BODY_PLUS_BODICE',
    'BODY_PLUS_HAIR',
    'FINAL_NORMAL_BODY',
    'SEMANTIC_IDS',
    'MATERIAL_IDS',
    'DESATURATED_SILHOUETTE'
  ];
  for (const l of reqLayers) {
    const entry = runtime.inspection_layers[l];
    assert.ok(entry?.ascii_108?.g?.length === 108 * 60, `Layer ${l} missing 108x60 ASCII grid`);
  }
  for (const p of ['STAFF_RAISED', 'ARMS_OPEN']) {
    const entry = runtime.deformation_poses[p];
    assert.ok(entry?.ascii_108?.g?.length === 108 * 60, `Pose ${p} missing 108x60 ASCII grid`);
  }
  return `8 directions, 7 inspection layers, 2 shoulder-deformation poses verified`;
});

// 7. Clean blue KIZUNA_CREATOR_SANDBOX.html wiring & cache invalidation checks
check('SANDBOX_WIRING_CACHE_BUSTING_AND_NO_A03_DIAGNOSTIC_STUB', () => {
  assert.ok(
    sandboxHtml.includes("models/export/frost_revised_neutral_body_v2_runtime.json?v=BARE_SHOULDERS_OPEN_NECKLINE_V2"),
    'Sandbox does not load frost_revised_neutral_body_v2_runtime.json with version query'
  );
  assert.ok(sandboxHtml.includes("cache: 'no-store'"), 'Sandbox fetchJsonSafe must use cache: no-store');
  assert.ok(sandboxHtml.includes('FROST_BODY_AUTHORITY'), 'Sandbox missing FROST_BODY_AUTHORITY default review mode');
  assert.ok(sandboxHtml.includes('DATA.bodyAuthorityVersion'), 'Sandbox glyph tile cache key missing bodyAuthorityVersion');
  assert.ok(!sandboxHtml.includes('frostA03Diagnostic'), 'Temporary frostA03Diagnostic stub still present in sandbox!');
  assert.ok(!sandboxHtml.includes('A03 BODY BANK MISSING'), 'Temporary A03 BODY BANK MISSING stub still present in sandbox!');
  assert.ok(sandboxHtml.includes('DATA.frostRevisedNeutral?.directions'), 'Sandbox must read runtime.directions');
  return 'v2 manifest loaded with no-store, FROST_BODY_AUTHORITY active, 0 diagnostic stubs';
});

// 8. Proof sheets, GLB, and truthful status records
check('PROOF_SHEETS_AND_TRUTHFUL_REVIEW_STATUS', () => {
  const requiredFiles = [
    'models/interchange/frost/frost_ice_maiden_neutral.glb',
    'public/assets/proofs/FROST_NEUTRAL_BODY_REVISION_OLD_VS_NEW_PROOF.png',
    'public/assets/proofs/FROST_NEUTRAL_BODY_ANATOMY_LAYERS_AND_POSES_PROOF.png'
  ];
  for (const f of requiredFiles) {
    assert.ok(fs.existsSync(path.join(ROOT, f)), `Missing required artifact: ${f}`);
  }
  assert.equal(authorityJson.body_authority_version, 'BARE_SHOULDERS_OPEN_NECKLINE_V2');
  const validAuthorityStatuses = new Set([
    'EXECUTED_PASS_PENDING_CREATOR_REVIEW',
    'BODY_APPROVED_ATTACKS_PENDING_CREATOR_COLD_REVIEW'
  ]);
  const validBodyStatuses = new Set([
    'EXECUTED_PASS_PENDING_CREATOR_REVIEW',
    'CREATOR_APPROVED'
  ]);
  assert.ok(validAuthorityStatuses.has(authorityJson.approval_status), `Unexpected approval_status: ${authorityJson.approval_status}`);
  assert.ok(validBodyStatuses.has(authorityJson.status_tracking.FROST_BARE_SHOULDERS_OPEN_NECKLINE));
  assert.ok(validBodyStatuses.has(authorityRec.status_tracking.FROST_BARE_SHOULDERS_OPEN_NECKLINE));
  const req003 = ledgerJson.requirements.find((r) => r.requirement_id === 'REQ-003');
  assert.ok(validBodyStatuses.has(req003?.current_status), `Unexpected REQ-003 status: ${req003?.current_status}`);
  return `all proof PNGs/GLB present; status truthfully ${authorityJson.approval_status}`;
});

// 9. Original closed-baseline mound + 5 flanking shards with middle white spike removed, slender crown, and ice cape
check('ORIGINAL_MOUND_NO_CENTER_SPIKE_SLENDER_CROWN_AND_CAPE', () => {
  const built = buildFrostIceMaidenNeutral();
  const flankingShards = [];
  const toeMeshes = [];
  const capeMeshes = [];
  let hasSlab = false;
  let hasTop = false;
  let hasCenterSpike = false;
  built.rootGroup.traverse((obj) => {
    if (obj.isMesh) {
      if (obj.name === 'frost_pedestal_slab') hasSlab = true;
      if (obj.name === 'frost_pedestal_top_frost') hasTop = true;
      if (obj.name === 'frost_pedestal_center_spire') hasCenterSpike = true;
      if (/^frost_pedestal_shard_\d$/.test(obj.name)) flankingShards.push(obj.name);
      if (/^frost_toe_(L|R)_\d$/.test(obj.name)) toeMeshes.push(obj.name);
      if (/^frost_cape_/.test(obj.name)) capeMeshes.push(obj.name);
    }
  });
  assert.ok(hasSlab && hasTop, 'Missing original pedestal mound slab/top');
  assert.equal(hasCenterSpike, false, 'Middle white spike frost_pedestal_center_spire must be removed');
  assert.equal(flankingShards.length, 5, `Expected 5 original flanking shards, found ${flankingShards.length}`);
  assert.equal(toeMeshes.length, 10, `Expected 10 individual toe meshes, found ${toeMeshes.length}`);
  assert.ok(capeMeshes.length >= 4, `Expected preserved snowflake ice cape meshes, found ${capeMeshes.length}`);

  const frontSem = runtime.directions.FRONT.semantic_counts_108 || {};
  assert.ok((frontSem.ice_pedestal || 0) >= 240, `Original mound cells too low: ${frontSem.ice_pedestal}`);
  assert.ok((frontSem.floating_feet || 0) > 0, `floating_feet cells must be > 0 (got ${frontSem.floating_feet})`);
  assert.ok((frontSem.ice_cape || 0) >= 60, `Snowflake ice cape must be preserved (got ${frontSem.ice_cape})`);
  assert.ok((frontSem.crown || 0) >= 12 && (frontSem.crown || 0) <= 26, `Slender +100% crown out of range (got ${frontSem.crown} cells)`);
  return `origMound=${frontSem.ice_pedestal}c (centerSpike=false, 5 shards), crown=${frontSem.crown}c, cape=${frontSem.ice_cape}c, feet=${frontSem.floating_feet}c`;
});

const failed = results.filter((r) => !r.pass);
console.log(`\nSummary: ${results.length - failed.length}/${results.length} checks passed.`);
if (failed.length > 0) {
  console.error('SENTINEL: FROST_REVISED_NEUTRAL_BODY_STILL_BROKEN');
  process.exit(1);
}
console.log('SENTINEL: FROST_REVISED_NEUTRAL_BODY_VISIBLE_PENDING_CREATOR_APPROVAL');
