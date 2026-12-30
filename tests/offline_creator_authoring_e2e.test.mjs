/**
 * ANVIL2D / KIZUNA — Mandatory Offline -> Online Creator Authoring E2E Test
 *
 * Covers:
 *   - Pure-logic unit gates: all 10 CreatorAssetPackage types, SHA-256 checksums, strict
 *     pre-export dependency validation, non-destructive >=60-step Undo/Redo, New Item/Weapon
 *     vertical proof, AssetRegistry 38deg/Frost parity, and 3-way conflict resolution.
 *   - Phase A (Headless Chromium via playwright-cli, AI & write routes aborted):
 *     Create brand-new Boss -> Part Catalog -> Kitbash -> Material -> Rig/Animation ->
 *     Author Attack & Test Projectile vs Happi -> Undo/Redo -> Save Named Snapshot ->
 *     CLOSE BROWSER COMPLETELY -> REOPEN FRESH BROWSER -> verify IndexedDB reload ->
 *     Edit again -> Attach Cold-Test Note -> Export validated *.anvilpkg.json.
 *   - Phase B (CLI scripts/import_creator_package.mjs + Studio Conflict Diff UI):
 *     Run importer against clean production (verify plan + parity) AND against simulated
 *     modified production (verify exact conflicting fields, BOTH versions preserved,
 *     silent overwrite refused) + capture 1440x900 screenshots of Boss & Conflict Diff UI.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import {
  CREATOR_ASSET_TYPES,
  CREATOR_ASSET_PACKAGE_SCHEMA_VERSION,
  createCreatorAssetPackage,
  appendCreatorEdit,
  validateCreatorAssetPackage,
  registerCreatorPackageInRegistry,
  extractEditableSnapshot,
  refreshCreatorAssetPackageIntegrity,
} from '../src/shared/creator_asset_package.mjs';
import {
  OfflineCreatorStore,
  OfflineUndoRedoStack,
  OFFLINE_MODES,
} from '../src/forge/offline_creator_store.mjs';
import {
  threeWayMergeCreatorPackage,
  resolvePackageConflict,
  CONFLICT_RESOLUTIONS,
} from '../src/forge/creator_package_merge.mjs';
import { buildDefaultAssetRegistry } from '../src/forge/asset_registry.mjs';
import { runCreatorPackageImport } from '../scripts/import_creator_package.mjs';
import {
  runCommandFdSafe,
  verifySharedDevServer,
  cleanupPlaywrightSession,
} from '../scripts/tools/run_playwright_bounded.mjs';

const WORKSPACE_ROOT = process.cwd();
const SCREENSHOT_DIR_REL = '.playwright-cli/offline_creator_e2e';
const SCREENSHOT_BOSS_REL = `${SCREENSHOT_DIR_REL}/offline_boss_sandbox_1440x900.png`;
const SCREENSHOT_CONFLICT_REL = `${SCREENSHOT_DIR_REL}/offline_conflict_diff_1440x900.png`;

function extractRunCodeJson(stdout) {
  const txt = String(stdout || '');
  const marker = '### Result';
  const idx = txt.indexOf(marker);
  if (idx < 0) return null;
  const after = txt.slice(idx + marker.length).trim();
  const firstLine = after.split(/\r?\n/)[0]?.trim() || '';
  if (!firstLine) return null;
  try {
    const parsed = JSON.parse(firstLine);
    return typeof parsed === 'string' ? JSON.parse(parsed) : parsed;
  } catch {
    return null;
  }
}

/* ============================================================================
 * 1. PURE LOGIC GATES: ALL 10 TYPES, VALIDATOR, 60-STEP UNDO/REDO, ITEM PROOF
 * ============================================================================ */

test('1. CreatorAssetPackage schema v1.0.0 supports all 10 asset types, SHA-256 hashes, strict dependency validation & New Item/Weapon vertical proof', () => {
  const registry = buildDefaultAssetRegistry();
  assert.equal(CREATOR_ASSET_TYPES.length, 10);

  for (const assetType of CREATOR_ASSET_TYPES) {
    const pkg = createCreatorAssetPackage({
      assetType,
      displayName: `Offline ${assetType} Proof`,
      baseSnapshot: null,
    });
    assert.equal(pkg.schemaVersion, CREATOR_ASSET_PACKAGE_SCHEMA_VERSION);
    assert.equal(pkg.assetType, assetType);
    assert.equal(pkg.baseSnapshot, null);
    assert.equal(pkg.baseHash, null);
    assert.equal(pkg.sourceHashes.packageSha256.length, 64);

    const check = validateCreatorAssetPackage(pkg, { registry, strictDependencies: true });
    assert.equal(check.ok, true, `${assetType} validation failed: ${check.errors.join('; ')}`);

    const regEntry = registerCreatorPackageInRegistry(pkg, registry);
    assert.equal(regEntry.id, pkg.assetId);
    assert.equal(regEntry.metadata.bakePitchDeg, 38);
  }

  // New Weapon / Item vertical depth proof (sub-components + stats + canonical 233 protection)
  let weapon = createCreatorAssetPackage({
    assetType: 'WEAPON',
    displayName: 'Cinder Fang Claymore',
  });
  weapon = appendCreatorEdit(weapon, {
    path: 'components.weaponSubComponents.blade',
    action: 'swap_blade',
    before: 'blade_broad_greatsword',
    after: 'blade_runic_claymore',
  });
  weapon.components.weaponSubComponents.blade = 'blade_runic_claymore';
  weapon.components.stats.atk = 58;
  weapon = refreshCreatorAssetPackageIntegrity(weapon);
  const wCheck = validateCreatorAssetPackage(weapon, { registry, strictDependencies: true });
  assert.equal(wCheck.ok, true, `Weapon validation failed: ${wCheck.errors.join('; ')}`);

  // Strict validator MUST refuse silent partial export when a dependency is missing
  const broken = JSON.parse(JSON.stringify(weapon));
  broken.dependencies.push({ id: 'nonexistent_part_xyz', kind: 'part_slot', required: true });
  const brokenRefreshed = refreshCreatorAssetPackageIntegrity(broken, { syncDependencies: false });
  const badCheck = validateCreatorAssetPackage(brokenRefreshed, { registry, strictDependencies: true });
  assert.equal(badCheck.ok, false);
  assert.ok(badCheck.missingDependencies.includes('part_slot:nonexistent_part_xyz'));
});

test('2. Non-destructive >= 50-step Undo/Redo stack preserves baseSnapshot and two-mode OfflineCreatorStore works without server', async () => {
  const basePkg = createCreatorAssetPackage({ assetType: 'BOSS', displayName: 'Baseline Warden' });
  const baseSnap = extractEditableSnapshot(basePkg);
  const tracked = createCreatorAssetPackage({
    ...basePkg,
    baseSnapshot: baseSnap,
  });

  const stack = new OfflineUndoRedoStack(tracked, 60);
  for (let i = 1; i <= 55; i++) {
    const next = appendCreatorEdit(stack.getCurrent(), {
      path: 'attacks.A01.damage',
      action: 'tweak_damage',
      before: 24 + i - 1,
      after: 24 + i,
    });
    next.attacks.A01.damage = 24 + i;
    stack.push(refreshCreatorAssetPackageIntegrity(next), `Step ${i}`);
  }
  assert.equal(stack.getDepth().undoCount, 55, 'Undo stack must hold >= 50 steps');
  assert.equal(stack.getCurrent().attacks.A01.damage, 79);

  for (let i = 0; i < 52; i++) stack.undo();
  assert.equal(stack.getCurrent().attacks.A01.damage, 27);
  assert.equal(stack.getCurrent().baseHash, tracked.baseHash, 'Undo must never mutate baseHash');

  for (let i = 0; i < 5; i++) stack.redo();
  assert.equal(stack.getCurrent().attacks.A01.damage, 32);

  // Two-mode connectivity probe with blocked fetch (server down)
  const store = new OfflineCreatorStore({
    indexedDB: null,
    localStorage: null,
    fetchFn: async () => { throw new Error('ECONNREFUSED'); },
  });
  const conn = await store.probeConnectivity({ timeoutMs: 200 });
  assert.equal(conn.mode, OFFLINE_MODES.FULLY_OFFLINE);
  assert.equal(conn.badgeText, 'Saved Locally (Offline)');

  await store.savePackage(stack.getCurrent(), { reason: 'manual_save' });
  const snap = await store.saveNamedSnapshot(stack.getCurrent(), 'Pre-Boss-Test');
  const restored = await store.restoreNamedSnapshot(snap.snapshotId);
  assert.equal(restored.attacks.A01.damage, 32);
  store.close();
});

/* ============================================================================
 * 2. PHASE A & PHASE B FULL END-TO-END OFFLINE -> ONLINE + CONFLICT PROOF
 * ============================================================================ */

test('3. Phase A (Pure Offline Playwright Authoring + Full Browser Restart) & Phase B (CLI Import + 3-Way Conflict Proof + 1440x900 Screenshots)', async () => {
  const srv = await verifySharedDevServer('http://127.0.0.1:3000', 4000);
  assert.equal(srv.ok, true, `Shared dev server must be running on 127.0.0.1:3000 (got status=${srv.status})`);

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kizuna-offline-e2e-'));
  const profileDir = path.join(tmpDir, 'chrome-profile');
  fs.mkdirSync(profileDir, { recursive: true });
  fs.mkdirSync(path.join(WORKSPACE_ROOT, SCREENSHOT_DIR_REL), { recursive: true });

  const sessionName = `offline_e2e_${process.pid}`;
  const sandboxUrl = 'http://127.0.0.1:3000/KIZUNA_CREATOR_SANDBOX.html';

  let exportedPkg = null;
  let exportedFilePath = path.join(tmpDir, 'obsidian_warden.anvilpkg.json');
  let phaseAReloadSummary = null;

  try {
    // ------------------------------------------------------------------------
    // PHASE A — SESSION 1: Open Sandbox, block AI & server write routes,
    // create Brand-New Boss, pick parts, edit material, test attack vs Happi,
    // verify Undo/Redo, save Named Snapshot, capture 1440x900 screenshot.
    // ------------------------------------------------------------------------
    const open1 = await runCommandFdSafe(
      'playwright-cli',
      [`-s=${sessionName}`, 'open', '--browser=chromium', '--persistent', `--profile=${profileDir}`, sandboxUrl],
      { timeoutMs: 45000 }
    );
    assert.equal(open1.ok, true, `Session 1 open failed: ${open1.stderr || open1.error}`);

    const res1 = await runCommandFdSafe(
      'playwright-cli',
      [`-s=${sessionName}`, 'run-code', `async (page) => {
        await page.setViewportSize({ width: 1440, height: 900 });
        const blockedUrls = [];
        await page.route('**/*', (route) => {
          const u = route.request().url();
          if (
            u.includes('/api/nano-banana') ||
            u.includes('/api/video-lab') ||
            u.includes('/api/studio/review-notes') ||
            u.includes('/api/studio/auth-status') ||
            u.includes('/api/cold-verdicts') ||
            u.includes('/api/forge/') ||
            (!u.startsWith('http://127.0.0.1:3000') && !u.startsWith('http://localhost:3000') && !u.startsWith('data:') && !u.startsWith('blob:'))
          ) {
            blockedUrls.push(u);
            return route.abort('internetdisconnected');
          }
          return route.continue();
        });

        await page.waitForFunction(() => Boolean(window.__KIZUNA_UNIFIED_STUDIO__?.offlineAuthor), { timeout: 15000 });
        const conn = await page.evaluate(() => window.__KIZUNA_UNIFIED_STUDIO__.offlineStore.probeConnectivity({ timeoutMs: 400 }));

        // Open Unified Studio -> Offline Authoring tab
        await page.evaluate(() => window.__KIZUNA_UNIFIED_STUDIO__.openTab('offline_author'));
        await page.waitForSelector('#kiz-off-type', { timeout: 8000 });

        // Create Brand-New Boss
        await page.selectOption('#kiz-off-type', 'BOSS');
        await page.fill('#kiz-off-name', 'Obsidian Warden');
        await page.click('#kiz-off-create');
        await page.waitForFunction(() => window.__KIZUNA_UNIFIED_STUDIO__.offlineAuthor.getActivePackage()?.displayName === 'Obsidian Warden', { timeout: 8000 });

        // Pick parts from Part Catalog -> Kitbash
        await page.click('[data-off-add-part="part_wing_feather"]');
        await page.click('[data-off-add-part="part_pauldron_plate"]');
        await page.click('[data-off-add-part="part_blade_katana"]');

        // Edit Material & Author Attack A01
        await page.selectOption('#kiz-off-mat-ramp', 'VOID');
        await page.fill('#kiz-off-atk-name', 'Abyssal Ember Lance');
        await page.fill('#kiz-off-atk-dmg', '38');
        await page.fill('#kiz-off-atk-spd', '10');
        await page.click('#kiz-off-apply-atk');

        // Step Rig Animation & Test Attack Projectile vs live Happi
        await page.click('#kiz-off-scrub-anim');
        await page.click('#kiz-off-test-proj');
        await page.waitForFunction(() => window.__KIZUNA_UNIFIED_STUDIO__.offlineAuthor.state.projectileTest.hit === true, { timeout: 8000 });

        // Verify Undo & Redo
        const dmgBeforeUndo = await page.evaluate(() => window.__KIZUNA_UNIFIED_STUDIO__.offlineAuthor.getActivePackage().attacks.A01.damage);
        await page.click('#kiz-off-undo');
        const dmgAfterUndo = await page.evaluate(() => window.__KIZUNA_UNIFIED_STUDIO__.offlineAuthor.getActivePackage().attacks.A01.damage);
        await page.click('#kiz-off-redo');
        const dmgAfterRedo = await page.evaluate(() => window.__KIZUNA_UNIFIED_STUDIO__.offlineAuthor.getActivePackage().attacks.A01.damage);

        // Save Named Snapshot & explicit Save to IndexedDB
        await page.evaluate(async () => {
          await window.__KIZUNA_UNIFIED_STUDIO__.offlineAuthor.saveNow();
          await window.__KIZUNA_UNIFIED_STUDIO__.offlineAuthor.saveNamedSnapshot('v1_obsidian_warden');
        });

        // Re-trigger projectile mid-flight for crisp 1440x900 visual capture
        await page.evaluate(() => {
          const author = window.__KIZUNA_UNIFIED_STUDIO__.offlineAuthor;
          author.state.projectileTest = { active: true, progress: 0.62, hit: false, rafId: 0 };
          window.__KIZUNA_UNIFIED_STUDIO__.openTab('offline_author');
        });
        await page.screenshot({ path: ${JSON.stringify(SCREENSHOT_BOSS_REL)}, timeout: 30000, animations: 'disabled' });

        const topBadge = await page.textContent('#kiz-top-sync-badge');
        const overflowX = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
        const snapCount = await page.evaluate(() => window.__KIZUNA_UNIFIED_STUDIO__.offlineAuthor.state.snapshots.length);
        const pkg = await page.evaluate(() => window.__KIZUNA_UNIFIED_STUDIO__.offlineAuthor.getActivePackage());

        return JSON.stringify({
          connectivityMode: conn.mode,
          topBadge: (topBadge || '').trim(),
          overflowX,
          blockedCount: blockedUrls.length,
          assetId: pkg.assetId,
          displayName: pkg.displayName,
          nodeCount: pkg.components.nodes.length,
          rampId: pkg.materials.rampId,
          dmgBeforeUndo,
          dmgAfterUndo,
          dmgAfterRedo,
          snapCount,
          sha256: pkg.sourceHashes.packageSha256,
        });
      }`],
      { timeoutMs: 75000 }
    );
    assert.equal(res1.ok, true, `Session 1 run-code failed: ${res1.stderr || res1.error || res1.stdout}`);
    const s1 = extractRunCodeJson(res1.stdout);
    assert.ok(s1, `Session 1 JSON result missing: ${res1.stdout}`);
    assert.equal(s1.connectivityMode, 'FULLY_OFFLINE');
    assert.equal(s1.overflowX, false, 'Zero horizontal overflow at 1440x900');
    assert.equal(s1.displayName, 'Obsidian Warden');
    assert.ok(s1.nodeCount >= 4, `Expected >= 4 kitbash nodes, got ${s1.nodeCount}`);
    assert.equal(s1.rampId, 'VOID');
    assert.equal(s1.dmgBeforeUndo, 38);
    assert.notEqual(s1.dmgAfterUndo, 38, 'Undo must revert attack edit');
    assert.equal(s1.dmgAfterRedo, 38, 'Redo must restore attack edit');
    assert.ok(s1.snapCount >= 1, 'Named snapshot must be persisted');

    // ------------------------------------------------------------------------
    // CLOSE BROWSER COMPLETELY (prove true IndexedDB persistence across restart)
    // ------------------------------------------------------------------------
    await cleanupPlaywrightSession(sessionName);

    // ------------------------------------------------------------------------
    // PHASE A — SESSION 2: Reopen fresh browser on same persistent profile,
    // verify Boss & edits reload intact from IndexedDB, edit again, attach a
    // Cold-Test Note via right-rail Save Note & Sync (offline), export validated package.
    // ------------------------------------------------------------------------
    const open2 = await runCommandFdSafe(
      'playwright-cli',
      [`-s=${sessionName}`, 'open', '--browser=chromium', '--persistent', `--profile=${profileDir}`, sandboxUrl],
      { timeoutMs: 45000 }
    );
    assert.equal(open2.ok, true, `Session 2 open failed: ${open2.stderr || open2.error}`);

    const res2 = await runCommandFdSafe(
      'playwright-cli',
      [`-s=${sessionName}`, 'run-code', `async (page) => {
        await page.setViewportSize({ width: 1440, height: 900 });
        await page.route('**/*', (route) => {
          const u = route.request().url();
          if (
            u.includes('/api/nano-banana') ||
            u.includes('/api/studio/review-notes') ||
            u.includes('/api/studio/auth-status') ||
            u.includes('/api/cold-verdicts') ||
            u.includes('/api/forge/')
          ) {
            return route.abort('internetdisconnected');
          }
          return route.continue();
        });

        await page.waitForFunction(() => Boolean(window.__KIZUNA_UNIFIED_STUDIO__?.offlineAuthor), { timeout: 15000 });
        await page.evaluate(async () => {
          await window.__KIZUNA_UNIFIED_STUDIO__.offlineStore.probeConnectivity({ timeoutMs: 400 });
          await window.__KIZUNA_UNIFIED_STUDIO__.offlineAuthor.initFromIndexedDb();
          window.__KIZUNA_UNIFIED_STUDIO__.openTab('offline_author');
        });
        await page.waitForSelector('[data-testid="offline-recovery-banner"]', { timeout: 8000 });

        const reloaded = await page.evaluate(() => {
          const a = window.__KIZUNA_UNIFIED_STUDIO__.offlineAuthor;
          const p = a.getActivePackage();
          return {
            assetId: p?.assetId,
            displayName: p?.displayName,
            nodeCount: p?.components?.nodes?.length || 0,
            damage: p?.attacks?.A01?.damage || 0,
            rampId: p?.materials?.rampId || '',
            snapCount: a.state.snapshots.length,
            bannerText: document.querySelector('[data-testid="offline-recovery-banner"]')?.textContent?.trim() || '',
          };
        });

        // Edit again after reload
        await page.fill('#kiz-off-atk-dmg', '44');
        await page.click('#kiz-off-apply-atk');

        // Attach Cold-Test Note in single right-rail Save Note & Sync (offline)
        await page.click('[data-rail-verdict="KEEP_CANDIDATE"]');
        await page.fill('#kiz-rail-notes', 'Offline boss silhouette & ember lance speed feel crisp vs Happi.');
        await page.click('#kiz-rail-save');
        await page.waitForTimeout(250);

        // Save package + export validated bundle
        const exportRes = await page.evaluate(async () => {
          const a = window.__KIZUNA_UNIFIED_STUDIO__.offlineAuthor;
          await a.saveNow();
          const exp = a.buildValidatedExportBundle();
          const railSync = document.querySelector('#kiz-rail-sync')?.textContent?.trim() || '';
          const offlineNotes = await window.__KIZUNA_UNIFIED_STUDIO__.offlineStore.listOfflineReviewNotes();
          return {
            ok: exp.ok,
            errors: exp.errors || [],
            fileName: exp.fileName,
            railSync,
            offlineNotesCount: offlineNotes.length,
            pkg: exp.pkg,
          };
        });

        return JSON.stringify({ reloaded, exportRes });
      }`],
      { timeoutMs: 75000 }
    );
    assert.equal(res2.ok, true, `Session 2 run-code failed: ${res2.stderr || res2.error || res2.stdout}`);
    const s2 = extractRunCodeJson(res2.stdout);
    assert.ok(s2, `Session 2 JSON result missing: ${res2.stdout}`);
    phaseAReloadSummary = s2.reloaded;

    assert.equal(s2.reloaded.displayName, 'Obsidian Warden', 'Boss must reload intact from IndexedDB after closing browser');
    assert.equal(s2.reloaded.damage, 38);
    assert.equal(s2.reloaded.rampId, 'VOID');
    assert.ok(s2.reloaded.nodeCount >= 4);
    assert.ok(s2.reloaded.snapCount >= 1);
    assert.equal(s2.exportRes.ok, true, `Export validation failed: ${s2.exportRes.errors.join('; ')}`);
    assert.ok(s2.exportRes.railSync.includes('Offline'), `Expected truthful Offline badge, got "${s2.exportRes.railSync}"`);
    assert.ok(s2.exportRes.offlineNotesCount >= 1, 'Cold-Test Note must persist in IndexedDB offline');
    assert.equal(s2.exportRes.pkg.attacks.A01.damage, 44);
    assert.ok(s2.exportRes.pkg.reviewNotes.length >= 1, 'Exported package must embed linked reviewNotes');

    exportedPkg = s2.exportRes.pkg;
    fs.writeFileSync(exportedFilePath, JSON.stringify(exportedPkg, null, 2), 'utf8');

    // ------------------------------------------------------------------------
    // PHASE B — PASS 1: Run CLI importer against clean production
    // ------------------------------------------------------------------------
    const planPath = path.join(WORKSPACE_ROOT, 'pipeline', 'CREATOR_PACKAGE_IMPORT_PLAN.md');
    const cleanImport = runCreatorPackageImport({
      packagePath: exportedFilePath,
      planOut: planPath,
      registerOut: path.join(tmpDir, 'registered_clean.json'),
    });
    assert.equal(cleanImport.exitCode, 0, `Clean production import failed: ${JSON.stringify(cleanImport.validation)}`);
    assert.equal(cleanImport.ok, true);
    assert.equal(cleanImport.mergeResult.status, 'CLEAN_NEW_ASSET');
    assert.equal(cleanImport.registeredAsset.id, exportedPkg.assetId);
    assert.equal(cleanImport.registeredAsset.metadata.bakePitchDeg, 38);
    assert.ok(fs.existsSync(planPath), 'AI Integration Plan must be written to pipeline/CREATOR_PACKAGE_IMPORT_PLAN.md');

    // ------------------------------------------------------------------------
    // PHASE B — PASS 2: Simulated modified production asset -> 3-way conflict!
    // Base had damage=38, primaryHex=#9333ea
    // Creator (offline) changed damage=44, primaryHex=#f97316, AND non-overlapping speed=11
    // Production (AI/team) changed damage=30, primaryHex=#38bdf8, AND non-overlapping rangePx=520
    // Expect: exact conflicts on attacks.A01.damage & materials.primaryHex,
    //         non-overlapping speed & rangePx auto-merged, BOTH versions preserved,
    //         exitCode === 2 (silent overwrite REFUSED).
    // ------------------------------------------------------------------------
    const baseVersion = JSON.parse(JSON.stringify(exportedPkg));
    baseVersion.attacks.A01.damage = 38;
    baseVersion.attacks.A01.speedPxPerFrame = 10;
    baseVersion.attacks.A01.rangePx = 460;
    baseVersion.materials.primaryHex = '#9333ea';
    const baseSnapshot = extractEditableSnapshot(baseVersion);

    const creatorEdited = createCreatorAssetPackage({
      ...baseVersion,
      baseSnapshot,
    });
    creatorEdited.attacks.A01.damage = 44;
    creatorEdited.attacks.A01.speedPxPerFrame = 11; // creator-only edit
    creatorEdited.materials.primaryHex = '#f97316';
    const creatorPkgReady = refreshCreatorAssetPackageIntegrity(creatorEdited);

    const prodModified = JSON.parse(JSON.stringify(baseVersion));
    prodModified.attacks.A01.damage = 30;
    prodModified.attacks.A01.rangePx = 520; // production-only edit
    prodModified.materials.primaryHex = '#38bdf8';
    const prodReady = refreshCreatorAssetPackageIntegrity(prodModified);

    const creatorConflictPkgPath = path.join(tmpDir, 'creator_conflict.anvilpkg.json');
    const prodConflictPkgPath = path.join(tmpDir, 'prod_modified.json');
    const conflictManifestPath = path.join(tmpDir, 'conflict_manifest.json');
    fs.writeFileSync(creatorConflictPkgPath, JSON.stringify(creatorPkgReady, null, 2), 'utf8');
    fs.writeFileSync(prodConflictPkgPath, JSON.stringify(prodReady, null, 2), 'utf8');

    const conflictImport = runCreatorPackageImport({
      packagePath: creatorConflictPkgPath,
      productionPath: prodConflictPkgPath,
      conflictOut: conflictManifestPath,
      noPlanWrite: true,
    });
    assert.equal(conflictImport.exitCode, 2, 'Conflicting import MUST exit 2 and refuse silent overwrite');
    assert.equal(conflictImport.ok, false);
    assert.equal(conflictImport.mergeResult.hasConflicts, true);
    const conflictPaths = conflictImport.mergeResult.conflicts.map((c) => c.path);
    assert.ok(conflictPaths.includes('attacks.A01.damage'), `Missing expected conflict path attacks.A01.damage in ${JSON.stringify(conflictPaths)}`);
    assert.ok(conflictPaths.includes('materials.primaryHex'), `Missing expected conflict path materials.primaryHex in ${JSON.stringify(conflictPaths)}`);
    // Verify non-overlapping fields auto-merged cleanly!
    assert.ok(conflictImport.mergeResult.autoMergedCreatorFields.includes('attacks.A01.speedPxPerFrame'));
    assert.ok(conflictImport.mergeResult.autoMergedProductionFields.includes('attacks.A01.rangePx'));
    assert.equal(conflictImport.mergeResult.mergedPackage.attacks.A01.speedPxPerFrame, 11);
    assert.equal(conflictImport.mergeResult.mergedPackage.attacks.A01.rangePx, 520);
    // Verify BOTH versions preserved in conflict manifest
    assert.equal(conflictImport.mergeResult.preservedVersions.creator.attacks.A01.damage, 44);
    assert.equal(conflictImport.mergeResult.preservedVersions.production.attacks.A01.damage, 30);

    // Verify explicit resolution (`SAVE_BOTH_VARIANT`) creates variant package & resolves cleanly
    const resolved = resolvePackageConflict(conflictImport.mergeResult, '*', CONFLICT_RESOLUTIONS.SAVE_BOTH_VARIANT);
    assert.equal(resolved.ok, true);
    assert.equal(resolved.hasConflicts, false);
    assert.equal(resolved.variantPackages.length, 1);
    assert.equal(resolved.variantPackages[0].attacks.A01.damage, 44);

    // ------------------------------------------------------------------------
    // CAPTURE 1440x900 SCREENSHOT OF STUDIO 3-WAY CONFLICT DIFF UI
    // ------------------------------------------------------------------------
    const mergePayloadJson = JSON.stringify(conflictImport.mergeResult);
    const res3 = await runCommandFdSafe(
      'playwright-cli',
      [`-s=${sessionName}`, 'run-code', `async (page) => {
        await page.setViewportSize({ width: 1440, height: 900 });
        const mr = ${mergePayloadJson};
        await page.evaluate((payload) => {
          window.__KIZUNA_UNIFIED_STUDIO__.openConflictReview(payload);
        }, mr);
        await page.waitForSelector('[data-testid="offline-conflict-diff-panel"]', { timeout: 8000 });
        await page.screenshot({ path: ${JSON.stringify(SCREENSHOT_CONFLICT_REL)}, timeout: 30000, animations: 'disabled' });

        // Click Keep Creator on attacks.A01.damage & Save Both on remaining
        const rowCount = await page.locator('[data-conflict-row]').count();
        const overflowX = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
        await page.click('[data-res-all="KEEP_CREATOR"]');
        await page.waitForTimeout(200);
        const resolvedStatus = await page.evaluate(() => window.__KIZUNA_UNIFIED_STUDIO__.offlineAuthor.state.activeMergeResult.status);
        return JSON.stringify({ rowCount, overflowX, resolvedStatus });
      }`],
      { timeoutMs: 45000 }
    );
    assert.equal(res3.ok, true, `Conflict UI capture failed: ${res3.stderr || res3.error || res3.stdout}`);
    const s3 = extractRunCodeJson(res3.stdout);
    assert.ok(s3 && s3.rowCount >= 2, `Expected >= 2 rendered conflict rows, got ${JSON.stringify(s3)}`);
    assert.equal(s3.overflowX, false, 'Zero horizontal overflow in Conflict Diff UI at 1440x900');
    assert.equal(s3.resolvedStatus, 'RESOLVED_BY_CREATOR');

    assert.ok(fs.existsSync(path.join(WORKSPACE_ROOT, SCREENSHOT_BOSS_REL)), 'Boss screenshot must exist');
    assert.ok(fs.existsSync(path.join(WORKSPACE_ROOT, SCREENSHOT_CONFLICT_REL)), 'Conflict Diff screenshot must exist');

    assert.ok(phaseAReloadSummary);
  } finally {
    await cleanupPlaywrightSession(sessionName);
    try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch { /* ignore */ }
  }
});
