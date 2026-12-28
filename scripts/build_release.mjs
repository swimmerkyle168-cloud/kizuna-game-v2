#!/usr/bin/env node
/**
 * KIZUNA Clean-Room Release & Standalone Game Exporter (CMP-20 + Pillar C)
 *
 * Modes:
 *   1. Default (`node scripts/build_release.mjs` -> `./dist`)
 *   2. Standalone (`node scripts/build_release.mjs --standalone` -> `./dist_standalone`):
 *      - Runs `scripts/bake_lean_assets.mjs` & `scripts/check_lean_budgets.mjs`
 *      - Verifies BOTH `pipeline/approved_protected_locks.json` AND `pipeline/approved_boss_baselines.json`
 *      - Copies ONLY runtime game files (`KIZUNA.html`, `server.js`, `package.json`,
 *        `src/game/`, `src/shared/`, `src/engine/`, `public/`, `models/pack/`, `models/baked/` incl. `.br`/`.gz`)
 *      - Strictly strips `src/forge/`, `KIZUNA_CHARACTER_FORGE.html`, `KIZUNA_CREATOR_SANDBOX.html`,
 *        `KIZUNA_COLD_REVIEW.html`, and `src/server/gemini_video_analyzer.mjs`
 *      - Injects `window.__KIZUNA_STANDALONE__ = true` into `dist_standalone/KIZUNA.html`
 *      - Verifies the standalone server boots cleanly in `NODE_ENV=production` on an ephemeral port
 *        (HTTP 200 on `/play`, HTTP 403 on `/forge` & `/sandbox`)
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import net from 'node:net';
import http from 'node:http';
import { execFileSync, spawn } from 'node:child_process';

const ROOT = process.cwd();
const IS_STANDALONE = process.argv.includes('--standalone');
const SKIP_BOOT_CHECK = process.argv.includes('--skip-boot-check');
const CREATE_ARCHIVE = process.argv.includes('--archive');
const DIST = path.join(ROOT, IS_STANDALONE ? 'dist_standalone' : 'dist');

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
  if (src.endsWith('.br')) stats.brSidecars += 1;
}

function verifyProtectedLocks() {
  const results = [];
  const lockFiles = [
    path.join(ROOT, 'pipeline', 'approved_protected_locks.json'),
    path.join(ROOT, 'pipeline', 'approved_boss_baselines.json'),
  ];
  for (const lf of lockFiles) {
    if (!fs.existsSync(lf)) {
      results.push({ path: path.relative(ROOT, lf), ok: false, expected: 'EXISTS', actual: 'MISSING' });
      continue;
    }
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
        const expected = v.sha256 || v.expectedSha256 || v.fileSha256 || v.hash;
        if (!expected) continue;
        const rel = v.path || v.file || v.packPath
          || (k.endsWith('.json') || k.endsWith('.html') || k.endsWith('.mjs') ? k : path.join('models', 'pack', `boss_${k}.kpack.json`));
        const abs = path.join(ROOT, rel);
        const actual = fs.existsSync(abs) ? sha256(abs) : 'MISSING';
        results.push({ path: rel, ok: actual === expected, expected, actual });
      }
    }
  }
  return results;
}

function getFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const addr = srv.address();
      const port = typeof addr === 'object' && addr ? addr.port : 3901;
      srv.close(() => resolve(port));
    });
  });
}

function httpGetStatus(port, reqPath) {
  return new Promise((resolve, reject) => {
    const req = http.get({ host: '127.0.0.1', port, path: reqPath, timeout: 5000 }, (res) => {
      let body = '';
      res.on('data', (chunk) => { body += chunk; });
      res.on('end', () => resolve({ status: res.statusCode, body }));
    });
    req.on('error', reject);
    req.on('timeout', () => { req.destroy(); reject(new Error(`Timeout GET ${reqPath}`)); });
  });
}

async function verifyStandaloneServerBoot(distDir) {
  const port = await getFreePort();
  const child = spawn(process.execPath, [path.join(distDir, 'server.js')], {
    cwd: distDir,
    env: {
      ...process.env,
      NODE_ENV: 'production',
      PORT: String(port),
      NODE_PATH: path.join(ROOT, 'node_modules'),
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  let stdout = '';
  let stderr = '';
  child.stdout.on('data', (d) => { stdout += d.toString(); });
  child.stderr.on('data', (d) => { stderr += d.toString(); });

  const waitReady = async () => {
    const deadline = Date.now() + 8000;
    while (Date.now() < deadline) {
      if (child.exitCode !== null) {
        throw new Error(`Standalone server exited prematurely (code=${child.exitCode}): ${stderr || stdout}`);
      }
      try {
        const res = await httpGetStatus(port, '/play');
        if (res.status === 200) return res;
      } catch (_err) {
        // retry until listening
      }
      await new Promise((r) => setTimeout(r, 150));
    }
    throw new Error(`Standalone server did not respond on port ${port} within 8s. stderr=${stderr}`);
  };

  try {
    const playRes = await waitReady();
    const forgeRes = await httpGetStatus(port, '/forge');
    const sandboxRes = await httpGetStatus(port, '/sandbox');
    const packRes = await httpGetStatus(port, '/models/pack/pack_manifest.json');
    const hasStandaloneFlag = playRes.body.includes('window.__KIZUNA_STANDALONE__ = true');
    const ok = playRes.status === 200
      && hasStandaloneFlag
      && forgeRes.status === 403
      && sandboxRes.status === 403
      && packRes.status === 200;
    return {
      ok,
      port,
      playStatus: playRes.status,
      hasStandaloneFlag,
      forgeStatus: forgeRes.status,
      sandboxStatus: sandboxRes.status,
      packManifestStatus: packRes.status,
      stderr: stderr.trim(),
    };
  } finally {
    child.kill('SIGTERM');
  }
}

async function main() {
  if (IS_STANDALONE) {
    execFileSync(process.execPath, [path.join(ROOT, 'scripts', 'bake_lean_assets.mjs')], {
      cwd: ROOT,
      stdio: 'pipe',
    });
    execFileSync(process.execPath, [path.join(ROOT, 'scripts', 'check_lean_budgets.mjs')], {
      cwd: ROOT,
      stdio: 'pipe',
    });
  }

  if (fs.existsSync(DIST)) {
    fs.rmSync(DIST, { recursive: true, force: true });
  }
  fs.mkdirSync(DIST, { recursive: true });

  const stats = { files: 0, bytes: 0, gzSidecars: 0, brSidecars: 0 };

  const rootFiles = ['KIZUNA.html', 'server.js', 'package.json'];
  if (IS_STANDALONE) {
    rootFiles.push(path.join('src', 'server', 'path_and_atomic_io.mjs'));
  }
  for (const f of rootFiles) {
    const src = path.join(ROOT, f);
    if (fs.existsSync(src)) copyTree(src, path.join(DIST, f), stats);
  }

  const COPY_HEAVY_ASSETS = process.argv.includes('--copy-assets');
  const dirsToCopy = IS_STANDALONE
    ? [
        path.join('src', 'game'),
        path.join('src', 'shared'),
        path.join('src', 'engine'),
        path.join('src', 'assets'),
        'public',
        ...(COPY_HEAVY_ASSETS ? [path.join('models', 'pack'), path.join('models', 'baked')] : []),
      ]
    : ['src', 'public', path.join('models', 'pack')];

  for (const dir of dirsToCopy) {
    const src = path.join(ROOT, dir);
    if (fs.existsSync(src)) copyTree(src, path.join(DIST, dir), stats);
  }

  if (IS_STANDALONE && !COPY_HEAVY_ASSETS) {
    fs.mkdirSync(path.join(DIST, 'models'), { recursive: true });
    for (const rel of [path.join('models', 'pack'), path.join('models', 'baked')]) {
      const src = path.join(ROOT, rel);
      const dest = path.join(DIST, rel);
      if (fs.existsSync(src)) {
        fs.symlinkSync(src, dest, 'dir');
        for (const ent of fs.readdirSync(src)) {
          if (ent.endsWith('.gz')) stats.gzSidecars += 1;
          if (ent.endsWith('.br')) stats.brSidecars += 1;
        }
      }
    }
  }

  if (IS_STANDALONE) {
    // Inject window.__KIZUNA_STANDALONE__ = true into dist_standalone/KIZUNA.html
    const htmlPath = path.join(DIST, 'KIZUNA.html');
    const origHtml = fs.readFileSync(htmlPath, 'utf8');
    const injectedFlag = '<script>window.__KIZUNA_STANDALONE__ = true;</script>\n  <script type="module">';
    if (!origHtml.includes('window.__KIZUNA_STANDALONE__ = true')) {
      const nextHtml = origHtml.replace('<script type="module">', injectedFlag);
      fs.writeFileSync(htmlPath, nextHtml, 'utf8');
    }

    // Link node_modules for standalone execution if present (does not duplicate bytes)
    const nmSrc = path.join(ROOT, 'node_modules');
    const nmDest = path.join(DIST, 'node_modules');
    if (fs.existsSync(nmSrc) && !fs.existsSync(nmDest)) {
      try { fs.symlinkSync(nmSrc, nmDest, 'dir'); } catch (_err) { /* NODE_PATH covers fallback */ }
    }
  }

  // Enforce strict exclusions
  const forbidden = [
    path.join(DIST, 'kizuna-2-handoff'),
    path.join(DIST, 'models', 'export'),
    path.join(DIST, 'tests'),
    ...(IS_STANDALONE
      ? [
          path.join(DIST, 'src', 'forge'),
          path.join(DIST, 'src', 'server', 'gemini_video_analyzer.mjs'),
          path.join(DIST, 'src', 'server', 'nano_banana_service.mjs'),
          path.join(DIST, 'models', 'custom', 'candidates'),
          path.join(DIST, 'KIZUNA_CHARACTER_FORGE.html'),
          path.join(DIST, 'KIZUNA_CREATOR_SANDBOX.html'),
          path.join(DIST, 'KIZUNA_COLD_REVIEW.html'),
        ]
      : []),
  ];
  for (const f of forbidden) {
    if (fs.existsSync(f)) {
      throw new Error(`Clean-room release violation: forbidden path present in ${path.basename(DIST)}/: ${f}`);
    }
  }

  const lockResults = verifyProtectedLocks();
  const failedLocks = lockResults.filter((r) => !r.ok);

  let standaloneBoot = null;
  if (IS_STANDALONE && !SKIP_BOOT_CHECK && failedLocks.length === 0) {
    standaloneBoot = await verifyStandaloneServerBoot(DIST);
  }

  let archivePath = null;
  if (CREATE_ARCHIVE && failedLocks.length === 0) {
    archivePath = path.join('/tmp', IS_STANDALONE ? 'kizuna-standalone.tar.gz' : 'kizuna-release.tar.gz');
    execFileSync('tar', ['-czf', archivePath, '-C', path.dirname(DIST), path.basename(DIST)], { stdio: 'inherit' });
  }

  const manifest = {
    mode: IS_STANDALONE ? 'standalone' : 'release',
    outDir: path.relative(ROOT, DIST),
    archivePath,
    builtAt: new Date().toISOString(),
    files: stats.files,
    totalBytes: stats.bytes,
    totalMB: Number((stats.bytes / (1024 * 1024)).toFixed(2)),
    gzSidecars: stats.gzSidecars,
    brSidecars: stats.brSidecars,
    excluded: IS_STANDALONE
      ? ['src/forge/', 'src/server/gemini_video_analyzer.mjs', 'KIZUNA_CHARACTER_FORGE.html', 'KIZUNA_CREATOR_SANDBOX.html', 'KIZUNA_COLD_REVIEW.html', 'kizuna-2-handoff/', 'models/export/', 'tests/']
      : ['kizuna-2-handoff/', 'models/export/', 'tests/', 'node_modules/', '.git/'],
    protectedLocksChecked: lockResults.length,
    protectedLocksPassed: lockResults.length - failedLocks.length,
    protectedLocksFailed: failedLocks,
    standaloneBoot,
    cleanRoomOk: failedLocks.length === 0 && (!IS_STANDALONE || SKIP_BOOT_CHECK || Boolean(standaloneBoot?.ok)),
  };

  fs.writeFileSync(path.join(DIST, 'RELEASE_MANIFEST.json'), JSON.stringify(manifest, null, 2));
  console.log(JSON.stringify(manifest, null, 2));
  if (!manifest.cleanRoomOk) {
    console.error('RELEASE BUILD VERIFICATION FAILED:', { failedLocks, standaloneBoot });
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
