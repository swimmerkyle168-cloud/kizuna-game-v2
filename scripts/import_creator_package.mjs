#!/usr/bin/env node
/**
 * ANVIL2D / KIZUNA — Offline Creator Package Importer & 3-Way Conflict CLI
 *
 * Usage:
 *   node scripts/import_creator_package.mjs --package <path.anvilpkg.json> \
 *     [--production <existing_prod.json>] \
 *     [--plan-out pipeline/CREATOR_PACKAGE_IMPORT_PLAN.md] \
 *     [--conflict-out <conflict_manifest.json>] \
 *     [--register-out <merged_package.json>] \
 *     [--resolve <fieldPath=KEEP_CREATOR|KEEP_PRODUCTION|SAVE_BOTH_VARIANT>]
 *
 * Exit codes:
 *   0 = Valid package + clean merge (or all conflicts explicitly resolved)
 *   1 = Schema / SHA-256 / missing dependency validation error
 *   2 = Unresolved 3-way conflicts detected (BOTH versions preserved; silent overwrite refused)
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  validateCreatorAssetPackage,
  registerCreatorPackageInRegistry,
  createCreatorAssetPackage,
} from '../src/shared/creator_asset_package.mjs';
import {
  threeWayMergeCreatorPackage,
  resolvePackageConflict,
  buildAiIntegrationPlanMarkdown,
} from '../src/forge/creator_package_merge.mjs';
import { buildDefaultAssetRegistry } from '../src/forge/asset_registry.mjs';
import { CANONICAL_BOSS_ATTACK_SPECS } from '../src/game/boss_attack_catalog.mjs';
import { MASTER_233_ITEMS_CATALOG } from '../src/shared/kizuna_items_db_233.mjs';

function parseArgs(argv) {
  const opts = {
    packagePath: '',
    productionPath: '',
    planOut: path.resolve(process.cwd(), 'pipeline', 'CREATOR_PACKAGE_IMPORT_PLAN.md'),
    conflictOut: '',
    registerOut: '',
    resolutions: [],
    noPlanWrite: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--package' && argv[i + 1]) opts.packagePath = argv[++i];
    else if (a === '--production' && argv[i + 1]) opts.productionPath = argv[++i];
    else if (a === '--plan-out' && argv[i + 1]) opts.planOut = path.resolve(process.cwd(), argv[++i]);
    else if (a === '--conflict-out' && argv[i + 1]) opts.conflictOut = path.resolve(process.cwd(), argv[++i]);
    else if (a === '--register-out' && argv[i + 1]) opts.registerOut = path.resolve(process.cwd(), argv[++i]);
    else if (a === '--resolve' && argv[i + 1]) opts.resolutions.push(argv[++i]);
    else if (a === '--no-plan-write') opts.noPlanWrite = true;
  }
  return opts;
}

function writeAtomic(filePath, content) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const tmp = `${filePath}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, content, 'utf8');
  fs.renameSync(tmp, filePath);
}

function resolveDefaultProductionBaseline(pkg) {
  if (!pkg) return null;
  if (pkg.assetType === 'BOSS' && CANONICAL_BOSS_ATTACK_SPECS[pkg.assetId]) {
    return createCreatorAssetPackage({
      assetType: 'BOSS',
      assetId: pkg.assetId,
      displayName: pkg.assetId,
      attacks: CANONICAL_BOSS_ATTACK_SPECS[pkg.assetId],
    });
  }
  if (pkg.assetType === 'ITEM' || pkg.assetType === 'WEAPON' || pkg.assetType === 'ARMOUR') {
    const canonItem = MASTER_233_ITEMS_CATALOG.find((it) => it.id === pkg.assetId);
    if (canonItem) {
      return createCreatorAssetPackage({
        assetType: pkg.assetType,
        assetId: canonItem.id,
        displayName: canonItem.name,
      });
    }
  }
  return null;
}

export function runCreatorPackageImport(opts = {}) {
  if (!opts.packagePath) {
    throw new Error('Missing required --package <file.anvilpkg.json>');
  }
  const absPkgPath = path.resolve(process.cwd(), opts.packagePath);
  const rawPkg = JSON.parse(fs.readFileSync(absPkgPath, 'utf8'));

  const registry = buildDefaultAssetRegistry();
  const validation = validateCreatorAssetPackage(rawPkg, { registry, strictDependencies: true });
  if (!validation.ok) {
    const planMd = buildAiIntegrationPlanMarkdown(rawPkg, validation, {
      status: 'VALIDATION_FAILED',
      conflicts: [],
      autoMergedCreatorFields: [],
    });
    if (!opts.noPlanWrite && opts.planOut) writeAtomic(opts.planOut, planMd);
    return {
      exitCode: 1,
      ok: false,
      stage: 'VALIDATION',
      validation,
      mergeResult: null,
      registeredAsset: null,
      planPath: opts.noPlanWrite ? null : opts.planOut,
    };
  }

  let prodBaseline = null;
  if (opts.productionPath) {
    const absProdPath = path.resolve(process.cwd(), opts.productionPath);
    prodBaseline = JSON.parse(fs.readFileSync(absProdPath, 'utf8'));
  } else {
    prodBaseline = resolveDefaultProductionBaseline(rawPkg);
  }

  let mergeResult = threeWayMergeCreatorPackage(rawPkg.baseSnapshot, rawPkg, prodBaseline);

  // Apply explicit --resolve flags if provided
  for (const spec of (opts.resolutions || [])) {
    const eqIdx = spec.indexOf('=');
    if (eqIdx <= 0) continue;
    const fieldOrId = spec.slice(0, eqIdx).trim();
    const choice = spec.slice(eqIdx + 1).trim().toUpperCase();
    mergeResult = resolvePackageConflict(mergeResult, fieldOrId, choice);
  }

  const planMd = buildAiIntegrationPlanMarkdown(rawPkg, validation, mergeResult);
  if (!opts.noPlanWrite && opts.planOut) {
    writeAtomic(opts.planOut, planMd);
  }

  if (mergeResult.hasConflicts) {
    if (opts.conflictOut) {
      writeAtomic(opts.conflictOut, JSON.stringify({
        schema: 'ANVIL2D_CONFLICT_MANIFEST_V1',
        generatedAt: new Date().toISOString(),
        assetId: mergeResult.assetId,
        assetType: mergeResult.assetType,
        status: mergeResult.status,
        conflicts: mergeResult.conflicts,
        preservedVersions: mergeResult.preservedVersions,
      }, null, 2));
    }
    return {
      exitCode: 2,
      ok: false,
      stage: 'CONFLICT_REVIEW_REQUIRED',
      validation,
      mergeResult,
      registeredAsset: null,
      planPath: opts.noPlanWrite ? null : opts.planOut,
      conflictPath: opts.conflictOut || null,
    };
  }

  const registeredAsset = registerCreatorPackageInRegistry(mergeResult.mergedPackage, registry);
  if (opts.registerOut) {
    writeAtomic(opts.registerOut, JSON.stringify(mergeResult.mergedPackage, null, 2));
  }

  return {
    exitCode: 0,
    ok: true,
    stage: 'READY_FOR_PRODUCTION',
    validation,
    mergeResult,
    registeredAsset,
    planPath: opts.noPlanWrite ? null : opts.planOut,
    registerOut: opts.registerOut || null,
  };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  try {
    const opts = parseArgs(process.argv.slice(2));
    const result = runCreatorPackageImport(opts);
    process.stdout.write(`${JSON.stringify({
      ok: result.ok,
      exitCode: result.exitCode,
      stage: result.stage,
      assetId: result.mergeResult?.assetId || null,
      mergeStatus: result.mergeResult?.status || null,
      conflictCount: result.mergeResult?.conflicts?.length || 0,
      conflicts: result.mergeResult?.conflicts || [],
      registeredId: result.registeredAsset?.id || null,
      planPath: result.planPath,
      conflictPath: result.conflictPath || null,
      validationErrors: result.validation?.errors || [],
    }, null, 2)}\n`);
    process.exit(result.exitCode);
  } catch (err) {
    process.stderr.write(`${err?.stack || err?.message || String(err)}\n`);
    process.exit(1);
  }
}
