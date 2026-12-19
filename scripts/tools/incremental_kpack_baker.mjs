#!/usr/bin/env node
/**
 * KIZUNA CLI Tool: Incremental .kpack Smart Baker & Dirty Hash Manifest
 * Tracks SHA-256 content hashes for all packs and strictly aborts if any
 * protected benchmark baseline is targeted for mutation or has drifted.
 *
 * Usage:
 *   node scripts/tools/incremental_kpack_baker.mjs [--check] [--target=<packId>] [--out=dist/kpack_hash_manifest.json] [--json]
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..', '..');
const PACK_DIR = path.join(ROOT, 'models', 'pack');
const BASELINES_PATH = path.join(ROOT, 'pipeline', 'approved_boss_baselines.json');

function printHelp() {
  console.log(`Usage: node scripts/tools/incremental_kpack_baker.mjs [options]
  --check           Verify all protected baselines & compute dirty-hash manifest
  --target=<pack>   Check whether pack is eligible for incremental rebake (aborts on protected packs)
  --manifest=<file> Compare against an existing manifest JSON for dirty detection
  --out=<file>      Write updated manifest JSON to path
  --json            Print JSON output to stdout
  --help            Show this help message`);
}

function sha256File(filePath) {
  return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
}

export function evaluateIncrementalBakePlan({ targetPack = null, previousManifestPath = null } = {}) {
  const rawBaselines = fs.existsSync(BASELINES_PATH)
    ? JSON.parse(fs.readFileSync(BASELINES_PATH, 'utf8'))
    : {};
  const protectedPacks = rawBaselines.protectedBossPacks || rawBaselines;

  let prevHashes = {};
  if (previousManifestPath && fs.existsSync(previousManifestPath)) {
    const prev = JSON.parse(fs.readFileSync(previousManifestPath, 'utf8'));
    prevHashes = prev.hashes || {};
  }

  const resolveProtectedPath = (bossId, rec) => rec?.path || `models/pack/boss_${bossId}.kpack.json`;

  if (targetPack) {
    const normTarget = targetPack.endsWith('.kpack.json') ? `models/pack/${targetPack}` : `models/pack/${targetPack}.kpack.json`;
    const bareTarget = targetPack.replace(/\.kpack\.json$/, '');
    const isProtected = Object.entries(protectedPacks).some(
      ([bossId, rec]) => resolveProtectedPath(bossId, rec) === normTarget || bossId === bareTarget || `boss_${bossId}` === bareTarget
    );
    if (isProtected) {
      return {
        ok: false,
        error: `PROTECTED_BASELINE_MUTATION_BLOCKED: Refusing rebake of protected baseline "${targetPack}"`,
        protectedDrift: [],
        hashes: {},
        dirtyPacks: [],
        skippedProtectedPacks: [targetPack],
      };
    }
  }

  const protectedDrift = [];
  for (const [bossId, rec] of Object.entries(protectedPacks)) {
    const relPath = resolveProtectedPath(bossId, rec);
    const expectedSha = rec?.fileSha256 || rec?.sha256;
    const abs = path.join(ROOT, relPath);
    if (!fs.existsSync(abs)) {
      protectedDrift.push({ bossId, path: relPath, reason: 'missing' });
      continue;
    }
    const actualSha = sha256File(abs);
    if (expectedSha && actualSha !== expectedSha) {
      protectedDrift.push({ bossId, path: relPath, expectedSha256: expectedSha, actualSha256: actualSha });
    }
  }

  const files = fs.existsSync(PACK_DIR)
    ? fs.readdirSync(PACK_DIR).filter((f) => f.endsWith('.kpack.json')).sort()
    : [];

  const hashes = {};
  const dirtyPacks = [];
  const skippedProtectedPacks = [];
  const cleanPacks = [];

  for (const file of files) {
    const rel = `models/pack/${file}`;
    const sha = sha256File(path.join(PACK_DIR, file));
    hashes[rel] = sha;
    const isProtected = Object.entries(protectedPacks).some(([bossId, rec]) => resolveProtectedPath(bossId, rec) === rel);
    if (isProtected) {
      skippedProtectedPacks.push(rel);
      continue;
    }
    if (!prevHashes[rel] || prevHashes[rel] !== sha) {
      dirtyPacks.push(rel);
    } else {
      cleanPacks.push(rel);
    }
  }

  return {
    ok: protectedDrift.length === 0,
    error: protectedDrift.length ? 'PROTECTED_BASELINE_DRIFT_DETECTED' : null,
    checkedAt: new Date().toISOString(),
    totalPacks: files.length,
    protectedCount: skippedProtectedPacks.length,
    protectedDrift,
    dirtyPacks,
    cleanPacks,
    skippedProtectedPacks,
    hashes,
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  if (args.includes('--help') || args.includes('-h')) {
    printHelp();
    process.exit(0);
  }
  const targetArg = args.find((a) => a.startsWith('--target='));
  const targetPack = targetArg ? targetArg.split('=')[1] : null;
  const manifestArg = args.find((a) => a.startsWith('--manifest='));
  const previousManifestPath = manifestArg ? path.resolve(ROOT, manifestArg.split('=')[1]) : null;
  const outArg = args.find((a) => a.startsWith('--out='));
  const outPath = outArg ? path.resolve(ROOT, outArg.split('=')[1]) : null;
  const wantJson = args.includes('--json') || !outPath;

  const plan = evaluateIncrementalBakePlan({ targetPack, previousManifestPath });
  if (!plan.ok) {
    if (wantJson) console.error(JSON.stringify(plan, null, 2));
    else console.error(plan.error);
    process.exit(2);
  }
  if (outPath) {
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, JSON.stringify(plan, null, 2));
  }
  if (wantJson) {
    console.log(JSON.stringify(plan, null, 2));
  } else {
    console.log(`Incremental bake manifest ready: ${plan.totalPacks} packs (${plan.skippedProtectedPacks.length} protected locked, ${plan.dirtyPacks.length} dirty)`);
  }
}
