/**
 * ANVIL2D / KIZUNA — Deterministic 3-Way Field-Path Conflict Resolver & AI Integration Plan Generator
 *
 * Compares:
 *   - BASE (`baseSnapshot`)
 *   - OFFLINE CREATOR (`creatorPackage`)
 *   - CURRENT PRODUCTION (`currentProduction`)
 *
 * Guarantees:
 *   1. Auto-merges ONLY non-overlapping changes.
 *   2. NEVER silently overwrites a creator-modified field with production/AI data.
 *   3. On any true conflict (both Creator and Production modified the same field differently),
 *      preserves BOTH versions, outputs a structured conflict manifest, and requires explicit
 *      Creator resolution (`KEEP_CREATOR` | `KEEP_PRODUCTION` | `SAVE_BOTH_VARIANT`).
 */

import {
  canonicalStringify,
  deepClonePackageData,
  extractEditableSnapshot,
  refreshCreatorAssetPackageIntegrity,
  sanitizeAssetId,
  sha256HexSync,
} from '../shared/creator_asset_package.mjs';

export const CONFLICT_RESOLUTIONS = Object.freeze({
  KEEP_CREATOR: 'KEEP_CREATOR',
  KEEP_PRODUCTION: 'KEEP_PRODUCTION',
  SAVE_BOTH_VARIANT: 'SAVE_BOTH_VARIANT',
});

const MERGE_SECTIONS = Object.freeze([
  'displayName',
  'sourceRecipe',
  'components',
  'materials',
  'rig',
  'animations',
  'sockets',
  'attacks',
  'projectiles',
  'telegraphs',
  'reviewNotes',
  'dependencies',
]);

const SENTINEL_ABSENT = '__ANVIL2D_ABSENT__';

function isPlainObject(val) {
  return Boolean(val) && typeof val === 'object' && !Array.isArray(val);
}

function valuesEqual(a, b) {
  if (a === b) return true;
  if (a === SENTINEL_ABSENT || b === SENTINEL_ABSENT) return a === b;
  return canonicalStringify(a) === canonicalStringify(b);
}

/**
 * Flattens a JSON value into deterministic dotted field paths for leaf-level 3-way comparison.
 * Arrays of objects with `.id` or `.assetKey` are keyed by `[id=...]` so independent additions
 * do not collide by numeric array index.
 */
export function flattenEditablePaths(obj, prefix = '', out = new Map()) {
  if (obj === null || obj === undefined || typeof obj !== 'object') {
    if (prefix) out.set(prefix, obj);
    return out;
  }
  if (Array.isArray(obj)) {
    if (obj.length === 0) {
      if (prefix) out.set(prefix, []);
      return out;
    }
    const keyedById = obj.every((el) => isPlainObject(el) && typeof (el.id || el.assetKey) === 'string' && (el.id || el.assetKey).trim());
    if (keyedById) {
      for (const el of obj) {
        const keyVal = el.id || el.assetKey;
        flattenEditablePaths(el, `${prefix}[id=${keyVal}]`, out);
      }
      return out;
    }
    // Primitive or unkeyed array (e.g. contourPts, affixes, bones): treat as atomic field
    if (prefix) out.set(prefix, deepClonePackageData(obj));
    return out;
  }
  const keys = Object.keys(obj).sort();
  if (keys.length === 0 && prefix) {
    out.set(prefix, {});
    return out;
  }
  for (const k of keys) {
    const nextPath = prefix ? `${prefix}.${k}` : k;
    flattenEditablePaths(obj[k], nextPath, out);
  }
  return out;
}

function parsePathTokens(fieldPath) {
  const tokens = [];
  const re = /([^.[\]]+)|\[id=([^\]]+)\]/g;
  let m;
  while ((m = re.exec(fieldPath)) !== null) {
    if (m[1] !== undefined) tokens.push({ kind: 'prop', key: m[1] });
    else if (m[2] !== undefined) tokens.push({ kind: 'id', key: m[2] });
  }
  return tokens;
}

export function setValueAtFieldPath(rootObj, fieldPath, value) {
  const tokens = parsePathTokens(fieldPath);
  if (!tokens.length) return;
  let cursor = rootObj;
  for (let i = 0; i < tokens.length - 1; i++) {
    const tok = tokens[i];
    const nextTok = tokens[i + 1];
    if (tok.kind === 'prop') {
      if (cursor[tok.key] === undefined || cursor[tok.key] === null) {
        cursor[tok.key] = nextTok.kind === 'id' ? [] : {};
      }
      cursor = cursor[tok.key];
    } else if (tok.kind === 'id') {
      if (!Array.isArray(cursor)) return;
      let hit = cursor.find((el) => isPlainObject(el) && (el.id === tok.key || el.assetKey === tok.key));
      if (!hit) {
        hit = { id: tok.key };
        cursor.push(hit);
      }
      cursor = hit;
    }
  }
  const last = tokens[tokens.length - 1];
  if (last.kind === 'prop' && isPlainObject(cursor)) {
    if (value === SENTINEL_ABSENT) {
      delete cursor[last.key];
    } else {
      cursor[last.key] = deepClonePackageData(value);
    }
  } else if (last.kind === 'id' && Array.isArray(cursor)) {
    const idx = cursor.findIndex((el) => isPlainObject(el) && (el.id === last.key || el.assetKey === last.key));
    if (value === SENTINEL_ABSENT) {
      if (idx >= 0) cursor.splice(idx, 1);
    } else if (idx >= 0) {
      cursor[idx] = deepClonePackageData(value);
    } else {
      cursor.push(deepClonePackageData(value));
    }
  }
}

function projectToMergeableObject(input) {
  if (!input || typeof input !== 'object') return null;
  const out = {};
  for (const sec of MERGE_SECTIONS) {
    if (input[sec] !== undefined) {
      out[sec] = deepClonePackageData(input[sec]);
    }
  }
  return out;
}

/**
 * Deterministic 3-Way Field-Path Merger:
 *   BASE (`baseSnapshot`) vs OFFLINE CREATOR (`creatorPackage`) vs CURRENT PRODUCTION (`currentProduction`).
 */
export function threeWayMergeCreatorPackage(baseSnapshot, creatorPackage, currentProduction = null) {
  if (!creatorPackage || typeof creatorPackage !== 'object') {
    throw new Error('threeWayMergeCreatorPackage requires a creatorPackage object');
  }

  const creatorEditable = projectToMergeableObject(creatorPackage);
  const baseEditable = baseSnapshot
    ? projectToMergeableObject(baseSnapshot)
    : (creatorPackage.baseSnapshot ? projectToMergeableObject(creatorPackage.baseSnapshot) : null);
  const prodEditable = currentProduction ? projectToMergeableObject(currentProduction) : null;

  // Case 1: Brand-new asset and no existing production asset with the same ID
  if (!baseEditable && !prodEditable) {
    const creatorMap = flattenEditablePaths(creatorEditable);
    const mergedPkg = refreshCreatorAssetPackageIntegrity(deepClonePackageData(creatorPackage));
    return {
      ok: true,
      hasConflicts: false,
      status: 'CLEAN_NEW_ASSET',
      assetId: creatorPackage.assetId,
      assetType: creatorPackage.assetType,
      displayName: creatorPackage.displayName,
      autoMergedCreatorFields: Array.from(creatorMap.keys()).sort(),
      autoMergedProductionFields: [],
      convergedFields: [],
      conflicts: [],
      mergedPackage: mergedPkg,
      preservedVersions: {
        base: null,
        creator: deepClonePackageData(creatorPackage),
        production: null,
      },
      variantPackages: [],
    };
  }

  // Case 2: 3-Way diff (or 2-way collision if baseEditable is null while currentProduction exists)
  const baseMap = baseEditable ? flattenEditablePaths(baseEditable) : new Map();
  const creatorMap = flattenEditablePaths(creatorEditable);
  const prodMap = prodEditable ? flattenEditablePaths(prodEditable) : new Map();

  const allPaths = Array.from(new Set([...baseMap.keys(), ...creatorMap.keys(), ...prodMap.keys()])).sort();
  const mergedEditable = deepClonePackageData(prodEditable || creatorEditable);

  const autoMergedCreatorFields = [];
  const autoMergedProductionFields = [];
  const convergedFields = [];
  const conflicts = [];

  for (const fieldPath of allPaths) {
    const bVal = baseMap.has(fieldPath) ? baseMap.get(fieldPath) : SENTINEL_ABSENT;
    const cVal = creatorMap.has(fieldPath) ? creatorMap.get(fieldPath) : SENTINEL_ABSENT;
    const pVal = prodMap.has(fieldPath) ? prodMap.get(fieldPath) : SENTINEL_ABSENT;

    // Identical in Creator and Production -> no conflict
    if (valuesEqual(cVal, pVal)) {
      if (!valuesEqual(bVal, cVal)) convergedFields.push(fieldPath);
      continue;
    }

    const creatorChanged = !valuesEqual(bVal, cVal);
    const prodChanged = !valuesEqual(bVal, pVal);

    if (creatorChanged && !prodChanged) {
      // Only Creator modified -> safe auto-merge Creator
      setValueAtFieldPath(mergedEditable, fieldPath, cVal);
      autoMergedCreatorFields.push(fieldPath);
    } else if (!creatorChanged && prodChanged) {
      // Only Production modified -> preserve Production (already in mergedEditable)
      autoMergedProductionFields.push(fieldPath);
    } else {
      // Both Creator and Production modified the same path differently -> TRUE CONFLICT!
      // NEVER silently overwrite Creator's value; preserve BOTH in conflict manifest and hold Creator safe.
      const section = fieldPath.split(/[.[]/)[0] || 'root';
      conflicts.push({
        conflictId: `conf_${sha256HexSync(`${creatorPackage.assetId}:${fieldPath}`).slice(0, 12)}`,
        path: fieldPath,
        section,
        baseValue: bVal === SENTINEL_ABSENT ? null : deepClonePackageData(bVal),
        creatorValue: cVal === SENTINEL_ABSENT ? null : deepClonePackageData(cVal),
        productionValue: pVal === SENTINEL_ABSENT ? null : deepClonePackageData(pVal),
        baseAbsent: bVal === SENTINEL_ABSENT,
        creatorAbsent: cVal === SENTINEL_ABSENT,
        productionAbsent: pVal === SENTINEL_ABSENT,
        status: 'UNRESOLVED',
        resolution: null,
      });
    }
  }

  const baseEnvelope = deepClonePackageData(creatorPackage);
  for (const sec of MERGE_SECTIONS) {
    if (mergedEditable[sec] !== undefined) {
      baseEnvelope[sec] = deepClonePackageData(mergedEditable[sec]);
    }
  }
  const mergedPkg = refreshCreatorAssetPackageIntegrity(baseEnvelope, { syncDependencies: false });
  const hasConflicts = conflicts.length > 0;

  return {
    ok: !hasConflicts,
    hasConflicts,
    status: hasConflicts ? 'CONFLICTS_REQUIRE_REVIEW' : 'CLEAN_3WAY_MERGE',
    assetId: creatorPackage.assetId,
    assetType: creatorPackage.assetType,
    displayName: creatorPackage.displayName,
    autoMergedCreatorFields,
    autoMergedProductionFields,
    convergedFields,
    conflicts,
    mergedPackage: mergedPkg,
    preservedVersions: {
      base: baseEditable ? deepClonePackageData(baseEditable) : null,
      creator: deepClonePackageData(creatorPackage),
      production: prodEditable ? deepClonePackageData(prodEditable) : null,
    },
    variantPackages: [],
  };
}

/**
 * Applies an explicit Creator decision to a single conflict (or all conflicts if conflictIdOrPath === '*'):
 *   - KEEP_CREATOR: apply creatorValue to mergedPackage
 *   - KEEP_PRODUCTION: apply productionValue to mergedPackage
 *   - SAVE_BOTH_VARIANT: keep productionValue on primary package AND emit a separate preserved Creator variant package
 */
export function resolvePackageConflict(mergeResult, conflictIdOrPath, choice) {
  const validChoices = Object.values(CONFLICT_RESOLUTIONS);
  if (!validChoices.includes(choice)) {
    throw new Error(`Invalid conflict resolution choice "${String(choice)}" (expected ${validChoices.join(' | ')})`);
  }
  const next = deepClonePackageData(mergeResult);
  const targets = conflictIdOrPath === '*'
    ? next.conflicts
    : next.conflicts.filter((c) => c.conflictId === conflictIdOrPath || c.path === conflictIdOrPath);

  if (targets.length === 0) {
    throw new Error(`Conflict "${String(conflictIdOrPath)}" not found in mergeResult`);
  }

  let wantsVariant = false;
  for (const conf of targets) {
    conf.resolution = choice;
    conf.status = 'RESOLVED';
    if (choice === CONFLICT_RESOLUTIONS.KEEP_CREATOR) {
      setValueAtFieldPath(next.mergedPackage, conf.path, conf.creatorAbsent ? SENTINEL_ABSENT : conf.creatorValue);
    } else if (choice === CONFLICT_RESOLUTIONS.KEEP_PRODUCTION) {
      setValueAtFieldPath(next.mergedPackage, conf.path, conf.productionAbsent ? SENTINEL_ABSENT : conf.productionValue);
    } else if (choice === CONFLICT_RESOLUTIONS.SAVE_BOTH_VARIANT) {
      setValueAtFieldPath(next.mergedPackage, conf.path, conf.productionAbsent ? SENTINEL_ABSENT : conf.productionValue);
      wantsVariant = true;
    }
  }

  if (wantsVariant) {
    const variantId = sanitizeAssetId(`${next.assetId}_creator_variant`, next.assetType);
    const alreadyExists = next.variantPackages.some((v) => v.assetId === variantId);
    if (!alreadyExists) {
      const creatorFull = deepClonePackageData(next.preservedVersions.creator);
      creatorFull.assetId = variantId;
      creatorFull.displayName = `${creatorFull.displayName} (Creator Variant)`;
      creatorFull.baseSnapshot = null;
      creatorFull.baseHash = null;
      next.variantPackages.push(refreshCreatorAssetPackageIntegrity(creatorFull));
    }
  }

  next.mergedPackage = refreshCreatorAssetPackageIntegrity(next.mergedPackage, { syncDependencies: false });
  const unresolvedCount = next.conflicts.filter((c) => c.status !== 'RESOLVED').length;
  next.hasConflicts = unresolvedCount > 0;
  next.ok = !next.hasConflicts;
  next.status = unresolvedCount === 0 ? 'RESOLVED_BY_CREATOR' : 'CONFLICTS_REQUIRE_REVIEW';
  return next;
}

/* ============================================================================
 * AI INTEGRATION PLAN MARKDOWN GENERATOR (`pipeline/CREATOR_PACKAGE_IMPORT_PLAN.md`)
 * ============================================================================ */

function fmtVal(v) {
  if (v === null || v === undefined) return '`null`';
  const s = typeof v === 'string' ? JSON.stringify(v) : canonicalStringify(v);
  return `\`${s.length > 96 ? `${s.slice(0, 93)}...` : s}\``;
}

export function buildAiIntegrationPlanMarkdown(pkg, validation, mergeResult, opts = {}) {
  const nowIso = opts.generatedAt || new Date().toISOString();
  const lines = [
    '# ANVIL2D / KIZUNA — Creator Package AI Integration Plan',
    '',
    `> **Generated:** \`${nowIso}\` · **Schema:** \`${pkg?.schemaVersion || '1.0.0'}\` · **Package SHA-256:** \`${pkg?.sourceHashes?.packageSha256 || 'N/A'}\``,
    '',
    '## 1. Validated Asset Summary',
    '',
    `- **Asset ID:** \`${pkg?.assetId || 'unknown'}\``,
    `- **Asset Type:** \`${pkg?.assetType || 'unknown'}\``,
    `- **Display Name:** ${pkg?.displayName || 'Unnamed Asset'}`,
    `- **Validation Status:** ${validation?.ok ? '**PASS**' : '**FAILED**'}`,
    `- **3-Way Merge Status:** \`${mergeResult?.status || 'UNKNOWN'}\``,
    `- **38° Projection & Scale Parity:** \`bakePitchDeg=${pkg?.rig?.bakePitchDeg ?? 38}\`, \`scaleMultiplierVsFrost=${pkg?.rig?.scaleMultiplierVsFrost ?? 1.0}\` (\`${pkg?.rig?.targetVisibleBodyPx ?? 139}px\`)`,
    '',
    '## 2. Creator Edits Preserved',
    '',
  ];

  const edits = Array.isArray(pkg?.creatorEdits) ? pkg.creatorEdits : [];
  if (edits.length === 0 && (mergeResult?.autoMergedCreatorFields?.length || 0) === 0) {
    lines.push('_No explicit creator edits recorded._');
  } else {
    lines.push(`- **Explicit Edit Log Entries:** ${edits.length}`);
    for (const e of edits.slice(-20)) {
      lines.push(`  - \`#${e.seq}\` \`${e.path}\` (${e.action}): ${fmtVal(e.before)} -> ${fmtVal(e.after)}`);
    }
    if (mergeResult?.autoMergedCreatorFields?.length > 0) {
      lines.push(`- **Auto-Merged Creator Field Paths (${mergeResult.autoMergedCreatorFields.length}):** ${mergeResult.autoMergedCreatorFields.slice(0, 20).map((p) => `\`${p}\``).join(', ')}${mergeResult.autoMergedCreatorFields.length > 20 ? ', ...' : ''}`);
    }
  }

  lines.push('', '## 3. Dependencies & Missing Items', '');
  const missing = validation?.missingDependencies || [];
  if (missing.length === 0) {
    lines.push(`- **Missing Dependencies:** None (${(pkg?.dependencies || []).length} declared dependencies verified).`);
  } else {
    lines.push(`- **Missing Dependencies (${missing.length}):**`);
    for (const m of missing) lines.push(`  - \`${m}\``);
  }

  lines.push('', '## 4. 3-Way Conflict Manifest', '');
  const conflicts = mergeResult?.conflicts || [];
  if (conflicts.length === 0) {
    lines.push('- **Conflicts:** `0` — safe for clean registration without overwriting any creator or production work.');
  } else {
    lines.push(`- **Conflicts Detected:** **${conflicts.length}** (Silent overwrite BLOCKED; both versions preserved)`);
    lines.push('');
    lines.push('| Conflict ID | Field Path | Base | Creator (Offline) | Production | Status |');
    lines.push('|---|---|---|---|---|---|');
    for (const c of conflicts) {
      lines.push(`| \`${c.conflictId}\` | \`${c.path}\` | ${fmtVal(c.baseValue)} | ${fmtVal(c.creatorValue)} | ${fmtVal(c.productionValue)} | \`${c.resolution || c.status}\` |`);
    }
  }

  if (Array.isArray(pkg?.reviewNotes) && pkg.reviewNotes.length > 0) {
    lines.push('', '## 5. Linked Creator Cold-Test Notes', '');
    for (const n of pkg.reviewNotes) {
      lines.push(`- **${n.displayName || n.assetKey}** (\`${n.verdict || 'UNREVIEWED'}\`): ${String(n.note || '').replace(/\r?\n/g, ' ')}`);
    }
  }

  lines.push(
    '',
    '## 6. Exact Production Registration Steps',
    '',
    '1. Verify `validateCreatorAssetPackage(pkg, { registry: DEFAULT_FORGE_ASSET_REGISTRY })` returns `ok: true` with zero missing dependencies.',
    conflicts.length > 0
      ? '2. **Resolve all listed 3-way conflicts** in Studio Conflict Diff UI or via `--resolve <path>=KEEP_CREATOR|KEEP_PRODUCTION|SAVE_BOTH_VARIANT` before promoting.'
      : '2. Register asset via `registerCreatorPackageInRegistry(mergedPackage, DEFAULT_FORGE_ASSET_REGISTRY)` preserving 38° projection and Frost-anchored scale.',
    pkg?.assetType === 'BOSS'
      ? '3. Sync boss attack slots (`attacks`) & projectiles (`projectiles`) with `attack_spatial_contract.mjs` and `telegraph_truth.mjs`, then run `node scripts/verify_38deg_projection_unity.mjs`.'
      : '3. Register custom non-colliding item/asset entry without mutating canonical 233 item IDs (`src/shared/kizuna_items_db_233.mjs`) or locked `.kpack.json` SHA-256 files.',
    '4. Merge linked `reviewNotes` into `pipeline/CREATOR_COLD_TEST_NOTES.json` + `.md` and run `npm run lint` + targeted verification tests.',
    ''
  );

  return lines.join('\n');
}

export function extractSnapshotForProductionBaseline(pkg) {
  return extractEditableSnapshot(pkg);
}
