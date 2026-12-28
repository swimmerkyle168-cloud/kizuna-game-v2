#!/usr/bin/env node
/**
 * KIZUNA & Anvil2D Dual-Product Release Builder (Wave 6)
 *
 * Produces TWO cleanly separated, reproducible release directories:
 *   - Product A: dist/kizuna_game/     (KIZUNA Complete Edition — authoring/editor tools STRIPPED)
 *   - Product B: dist/creator_engine/  (Reusable Creator Engine / Forge Suite — zero KIZUNA leakage in core)
 *
 * Each product receives its own pinned version manifest, dependency list, security check,
 * and SHA-256 protected baseline lock verification.
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const ROOT = process.cwd();
const OUT_GAME = path.join(ROOT, 'dist', 'kizuna_game');
const OUT_ENGINE = path.join(ROOT, 'dist', 'creator_engine');
const ENGINE_VERSION = '1.0.0';
const GAME_VERSION = '1.0.0-rc1';

function sha256(filePath) {
  return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
}

function copyTree(src, dest, stats, skipFn = null) {
  if (!fs.existsSync(src)) return;
  const rel = path.relative(ROOT, src).replace(/\\/g, '/');
  if (skipFn && skipFn(rel)) return;
  const st = fs.statSync(src);
  if (st.isDirectory()) {
    fs.mkdirSync(dest, { recursive: true });
    for (const entry of fs.readdirSync(src)) {
      if (entry === '.DS_Store') continue;
      copyTree(path.join(src, entry), path.join(dest, entry), stats, skipFn);
    }
    return;
  }
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);
  stats.files += 1;
  stats.bytes += st.size;
}

function verifyProtectedLocks() {
  const results = [];
  const lockFile = path.join(ROOT, 'pipeline', 'approved_protected_locks.json');
  if (!fs.existsSync(lockFile)) return results;
  const data = JSON.parse(fs.readFileSync(lockFile, 'utf8'));
  const entries = data.files || data.locks || data;
  if (Array.isArray(entries)) {
    for (const item of entries) {
      const rel = item?.path || item?.file || item?.packPath;
      const expected = item?.sha256 || item?.expectedSha256 || item?.hash;
      if (!rel || !expected) continue;
      const abs = path.join(ROOT, rel);
      const actual = fs.existsSync(abs) ? sha256(abs) : 'MISSING';
      results.push({ path: rel, ok: actual === expected, expected, actual });
    }
  } else if (entries && typeof entries === 'object') {
    for (const [k, v] of Object.entries(entries)) {
      if (!v || typeof v !== 'object') continue;
      const rel = v.path || v.file || v.packPath || (k.endsWith('.json') || k.endsWith('.html') || k.endsWith('.mjs') ? k : null);
      const expected = v.sha256 || v.expectedSha256 || v.hash;
      if (!rel || !expected) continue;
      const abs = path.join(ROOT, rel);
      const actual = fs.existsSync(abs) ? sha256(abs) : 'MISSING';
      results.push({ path: rel, ok: actual === expected, expected, actual });
    }
  }
  return results;
}

function scanDirectoryForPattern(dir, re) {
  const hits = [];
  if (!fs.existsSync(dir)) return hits;
  const walk = (d) => {
    for (const e of fs.readdirSync(d)) {
      const full = path.join(d, e);
      const st = fs.statSync(full);
      if (st.isDirectory()) walk(full);
      else if (/\.(mjs|js|html|css|json)$/.test(e)) {
        const text = fs.readFileSync(full, 'utf8');
        if (re.test(text)) hits.push(path.relative(dir, full).replace(/\\/g, '/'));
      }
    }
  };
  walk(dir);
  return hits;
}

function buildProductAGame() {
  if (fs.existsSync(OUT_GAME)) fs.rmSync(OUT_GAME, { recursive: true, force: true });
  fs.mkdirSync(OUT_GAME, { recursive: true });
  const stats = { files: 0, bytes: 0 };

  const gameSkip = (rel) =>
    rel.startsWith('src/forge') ||
    rel.startsWith('src/server/gemini_video_analyzer') ||
    rel.endsWith('KIZUNA_CREATOR_SANDBOX.html') ||
    rel.endsWith('KIZUNA_CHARACTER_FORGE.html') ||
    rel.endsWith('KIZUNA_COLD_REVIEW.html') ||
    rel.endsWith('.pre_upgrade.html');

  for (const f of ['KIZUNA.html', 'server.js', 'package.json']) {
    copyTree(path.join(ROOT, f), path.join(OUT_GAME, f), stats, gameSkip);
  }
  for (const d of ['src', 'public', path.join('models', 'pack')]) {
    copyTree(path.join(ROOT, d), path.join(OUT_GAME, d), stats, gameSkip);
  }

  const strippedToolsAbsent =
    !fs.existsSync(path.join(OUT_GAME, 'src', 'forge')) &&
    !fs.existsSync(path.join(OUT_GAME, 'KIZUNA_CREATOR_SANDBOX.html')) &&
    !fs.existsSync(path.join(OUT_GAME, 'KIZUNA_CHARACTER_FORGE.html')) &&
    !fs.existsSync(path.join(OUT_GAME, 'KIZUNA_COLD_REVIEW.html'));

  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  const secretHits = scanDirectoryForPattern(OUT_GAME, /AIzaSy[0-9A-Za-z_-]{20,}|sk-[0-9A-Za-z]{20,}/);
  const manifest = {
    product: 'KIZUNA Complete Edition (Product A)',
    productId: 'kizuna_game',
    version: GAME_VERSION,
    engineDependency: `anvil2d@${ENGINE_VERSION}`,
    builtAt: new Date().toISOString(),
    files: stats.files,
    totalMB: Number((stats.bytes / (1024 * 1024)).toFixed(2)),
    dependencies: pkg.dependencies || {},
    strippedEditorTools: ['src/forge/', 'KIZUNA_CREATOR_SANDBOX.html', 'KIZUNA_CHARACTER_FORGE.html', 'KIZUNA_COLD_REVIEW.html', 'src/server/gemini_video_analyzer.mjs'],
    strippedToolsAbsent,
    hardcodedSecretHits: secretHits,
    securityAuditOk: secretHits.length === 0 && strippedToolsAbsent,
  };
  fs.writeFileSync(path.join(OUT_GAME, 'RELEASE_MANIFEST.json'), JSON.stringify(manifest, null, 2));
  return manifest;
}

function buildProductBEngine() {
  if (fs.existsSync(OUT_ENGINE)) fs.rmSync(OUT_ENGINE, { recursive: true, force: true });
  fs.mkdirSync(OUT_ENGINE, { recursive: true });
  const stats = { files: 0, bytes: 0 };

  const engineFiles = [
    'src/engine',
    'src/forge',
    'src/game/attack_trajectory_contract.mjs',
    'src/game/attack_execution_record.mjs',
    'src/game/scale_projection_contract.mjs',
    'src/game/lighting_shadow_engine.mjs',
    'src/game/hd_ascii_vfx_engine.mjs',
    'src/game/material_ascii_vfx.mjs',
    'examples/non_kizuna_engine_demo',
  ];
  for (const rel of engineFiles) {
    copyTree(path.join(ROOT, rel), path.join(OUT_ENGINE, rel), stats);
  }

  // Verify zero KIZUNA-specific leakage inside core src/engine and standalone demo
  const coreLeakage = [
    ...scanDirectoryForPattern(path.join(OUT_ENGINE, 'src', 'engine'), /KIZUNA|isoka|brinebeard|honeybear|Sahra/i),
    ...scanDirectoryForPattern(path.join(OUT_ENGINE, 'examples', 'non_kizuna_engine_demo'), /from\s+['"][^'"]*(?:game\/|shared\/|forge\/)|isoka|brinebeard|honeybear|Sahra/i),
  ];
  const secretHits = scanDirectoryForPattern(OUT_ENGINE, /AIzaSy[0-9A-Za-z_-]{20,}|sk-[0-9A-Za-z]{20,}/);

  const manifest = {
    product: 'Anvil2D Creator Engine / Forge Suite (Product B)',
    productId: 'creator_engine',
    version: ENGINE_VERSION,
    builtAt: new Date().toISOString(),
    files: stats.files,
    totalMB: Number((stats.bytes / (1024 * 1024)).toFixed(2)),
    dependencies: {},
    standaloneDemo: 'examples/non_kizuna_engine_demo/demo.mjs',
    coreLeakageHits: coreLeakage,
    hardcodedSecretHits: secretHits,
    securityAuditOk: secretHits.length === 0 && coreLeakage.length === 0,
  };
  fs.writeFileSync(path.join(OUT_ENGINE, 'RELEASE_MANIFEST.json'), JSON.stringify(manifest, null, 2));
  return manifest;
}

function main() {
  const lockResults = verifyProtectedLocks();
  const failedLocks = lockResults.filter((r) => !r.ok);
  const prodA = buildProductAGame();
  const prodB = buildProductBEngine();

  const summary = {
    builtAt: new Date().toISOString(),
    protectedLocksChecked: lockResults.length,
    protectedLocksPassed: lockResults.length - failedLocks.length,
    protectedLocksFailed: failedLocks,
    productA: prodA,
    productB: prodB,
    dualReleaseOk: prodA.securityAuditOk && prodB.securityAuditOk && failedLocks.length === 0,
  };
  fs.mkdirSync(path.join(ROOT, 'pipeline', 'releases'), { recursive: true });
  fs.writeFileSync(path.join(ROOT, 'pipeline', 'releases', 'dual_release_manifest.json'), JSON.stringify(summary, null, 2));
  console.log(JSON.stringify(summary, null, 2));
  if (!summary.dualReleaseOk) process.exitCode = 1;
}

main();
