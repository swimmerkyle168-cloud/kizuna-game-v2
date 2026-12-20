#!/usr/bin/env node
/**
 * KIZUNA Clean-Room Release Bundler (CMP-20)
 * Produces ./dist containing ONLY runtime artifacts required to run KIZUNA:
 * - KIZUNA.html, server.js, package.json
 * - src/
 * - models/pack/ (including .gz sidecars & pack_manifest.json)
 * - public/ (if present)
 * Strictly excludes: kizuna-2-handoff/, models/export/, tests/, node_modules/, .git/
 * Verifies SHA-256 protected file locks before reporting success.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const ROOT = process.cwd();
const DIST = path.join(ROOT, 'dist');

function sha256(filePath) {
  return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
}

function copyTree(src, dest, stats) {
  if (!fs.existsSync(src)) return;
  const st = fs.statSync(src);
  if (st.isDirectory()) {
    fs.mkdirSync(dest, { recursive: true });
    for (const entry of fs.readdirSync(src)) {
      if (entry === '.DS_Store') continue;
      copyTree(path.join(src, entry), path.join(dest, entry), stats);
    }
    return;
  }
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);
  stats.files += 1;
  stats.bytes += st.size;
  if (src.endsWith('.gz')) stats.gzSidecars += 1;
}

function verifyProtectedLocks() {
  const results = [];
  const lockFiles = [
    path.join(ROOT, 'pipeline', 'approved_protected_locks.json'),
    path.join(ROOT, 'pipeline', 'approved_boss_baselines.json'),
  ];
  for (const lf of lockFiles) {
    if (!fs.existsSync(lf)) continue;
    const data = JSON.parse(fs.readFileSync(lf, 'utf8'));
    const entries = data.files || data.locks || data.bosses || data.baselines || data;
    if (Array.isArray(entries)) {
      for (const item of entries) {
        const rel = item.path || item.file || item.packPath;
        const expected = item.sha256 || item.expectedSha256 || item.hash;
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
  }
  return results;
}

function main() {
  if (fs.existsSync(DIST)) {
    fs.rmSync(DIST, { recursive: true, force: true });
  }
  fs.mkdirSync(DIST, { recursive: true });

  const stats = { files: 0, bytes: 0, gzSidecars: 0 };

  const rootFiles = ['KIZUNA.html', 'server.js', 'package.json'];
  for (const f of rootFiles) {
    const src = path.join(ROOT, f);
    if (fs.existsSync(src)) copyTree(src, path.join(DIST, f), stats);
  }

  for (const dir of ['src', 'public', path.join('models', 'pack')]) {
    const src = path.join(ROOT, dir);
    if (fs.existsSync(src)) copyTree(src, path.join(DIST, dir), stats);
  }

  // Enforce strict exclusions
  const forbidden = [
    path.join(DIST, 'kizuna-2-handoff'),
    path.join(DIST, 'models', 'export'),
    path.join(DIST, 'tests'),
  ];
  for (const f of forbidden) {
    if (fs.existsSync(f)) {
      throw new Error(`Clean-room release violation: forbidden path present in dist/: ${f}`);
    }
  }

  const lockResults = verifyProtectedLocks();
  const failedLocks = lockResults.filter((r) => !r.ok);

  const manifest = {
    builtAt: new Date().toISOString(),
    files: stats.files,
    totalBytes: stats.bytes,
    totalMB: Number((stats.bytes / (1024 * 1024)).toFixed(2)),
    gzSidecars: stats.gzSidecars,
    excluded: ['kizuna-2-handoff/', 'models/export/', 'tests/', 'node_modules/', '.git/'],
    protectedLocksChecked: lockResults.length,
    protectedLocksPassed: lockResults.length - failedLocks.length,
    protectedLocksFailed: failedLocks,
    cleanRoomOk: failedLocks.length === 0,
  };

  fs.writeFileSync(path.join(DIST, 'RELEASE_MANIFEST.json'), JSON.stringify(manifest, null, 2));
  console.log(JSON.stringify(manifest, null, 2));
  if (failedLocks.length > 0) {
    console.error('PROTECTED LOCK CHECK FAILED:', failedLocks);
    process.exit(1);
  }
}

main();
