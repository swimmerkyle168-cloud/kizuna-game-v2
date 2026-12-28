#!/usr/bin/env node
/**
 * scripts/tools/capture_gameplay_qa.mjs
 *
 * Standardized 30-60s headless KIZUNA gameplay + deterministic trace capture CLI.
 * Produces rolling artifacts in tmp/qa_capture/ (preventing disk bloat) and ALWAYS
 * cleans up any browser process in finally().
 *
 * Usage:
 *   npm run qa:capture -- --boss frost --duration 30 --seed 20260401 --mode normal
 *   npm run qa:capture -- --boss timeoracle --duration 5 --dry-run
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createAttackExecutionRecord, simulateAttackExecutionTrace, measureTraceParityMetrics, exportTraceJson } from '../../src/game/attack_execution_record.mjs';
import { BOSS_CATALOG_28, SECRET_BOSS_CATALOG } from '../../src/game/boss_director.mjs';
import { resolveAttackContractDescriptor } from '../../src/game/attack_spatial_contract.mjs';

function parseArgs(argv) {
  const opts = {
    boss: 'frost',
    attack: 'A01',
    duration: 30,
    seed: 20260401,
    mode: 'normal',
    outDir: 'tmp/qa_capture',
    dryRun: false,
    url: 'http://127.0.0.1:3000/KIZUNA.html',
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--boss' && argv[i + 1]) opts.boss = String(argv[++i]);
    else if (a === '--attack' && argv[i + 1]) opts.attack = String(argv[++i]).toUpperCase();
    else if (a === '--duration' && argv[i + 1]) opts.duration = Math.max(1, Math.min(60, Number(argv[++i]) || 30));
    else if (a === '--seed' && argv[i + 1]) opts.seed = Number(argv[++i]) || 20260401;
    else if (a === '--mode' && argv[i + 1]) opts.mode = argv[++i] === 'diagnostic' ? 'diagnostic' : 'normal';
    else if (a === '--out-dir' && argv[i + 1]) opts.outDir = String(argv[++i]);
    else if (a === '--url' && argv[i + 1]) opts.url = String(argv[++i]);
    else if (a === '--dry-run') opts.dryRun = true;
  }
  return opts;
}

function getBuildHash() {
  try {
    return execFileSync('git', ['rev-parse', '--short', 'HEAD'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return 'unknown';
  }
}

function runDeterministicTrace(opts, buildHash) {
  const spec = BOSS_CATALOG_28[opts.boss] || SECRET_BOSS_CATALOG?.[opts.boss] || BOSS_CATALOG_28.frost;
  const descriptor = resolveAttackContractDescriptor(spec.id, opts.attack, { element: spec.element || 'ice' });
  const record = createAttackExecutionRecord({
    bossId: spec.id,
    attackId: opts.attack,
    attackName: descriptor?.label || `${spec.name} ${opts.attack}`,
    element: spec.element || 'physical',
    seed: opts.seed,
    originX: 640,
    originY: 220,
    targetX: 640,
    targetY: 520,
  });
  const trace = simulateAttackExecutionTrace(record, { seed: opts.seed, totalTicks: Math.min(180, opts.duration * 60) });
  const metrics = measureTraceParityMetrics(trace);
  return {
    schema: 'KIZUNA_QA_CAPTURE_TRACE_V1',
    capturedAt: new Date().toISOString(),
    buildHash,
    mode: opts.mode,
    boss: spec.id,
    bossName: spec.name,
    attack: opts.attack,
    seed: opts.seed,
    durationSec: opts.duration,
    targetFps: 60,
    metrics,
    traceJson: JSON.parse(exportTraceJson(trace)),
  };
}

function hasFfmpeg() {
  try {
    execFileSync('which', ['ffmpeg'], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const outDir = path.resolve(opts.outDir);
  fs.mkdirSync(outDir, { recursive: true });
  const buildHash = getBuildHash();

  const bundle = runDeterministicTrace(opts, buildHash);
  const tracePath = path.join(outDir, 'trace.json');
  fs.writeFileSync(tracePath, JSON.stringify(bundle, null, 2));

  console.log(`[qa:capture] boss=${bundle.boss} attack=${bundle.attack} mode=${bundle.mode} build=${buildHash} trace=${tracePath}`);
  console.log(`[qa:capture] parityMetrics=${JSON.stringify(bundle.metrics)}`);

  if (opts.dryRun) {
    console.log(`[qa:capture] dry-run complete (ffmpegAvailable=${hasFfmpeg()}).`);
    return;
  }

  let playwrightPkg = null;
  try {
    playwrightPkg = await import('playwright');
  } catch {
    console.log('[qa:capture] Playwright package unavailable in node_modules; deterministic trace saved cleanly. Use playwright-cli skill for live Chromium video recording.');
    return;
  }

  let browser = null;
  let context = null;
  const videoPath = path.join(outDir, 'latest.webm');
  const sheetPath = path.join(outDir, 'sheet.png');
  try {
    browser = await playwrightPkg.chromium.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader'],
    });
    context = await browser.newContext({
      viewport: { width: 1280, height: 720 },
      recordVideo: { dir: outDir, size: { width: 1280, height: 720 } },
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.goto(opts.url, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForTimeout(Math.max(2000, opts.duration * 1000));
    const vid = page.video();
    await context.close();
    context = null;
    if (vid) {
      const saved = await vid.path();
      if (saved && fs.existsSync(saved)) {
        fs.copyFileSync(saved, videoPath);
        if (saved !== videoPath) fs.unlinkSync(saved);
      }
    }
    if (hasFfmpeg() && fs.existsSync(videoPath)) {
      execFileSync('ffmpeg', [
        '-y', '-i', videoPath,
        '-vf', `fps=6/${Math.max(1, opts.duration)},scale=426:240,tile=3x2`,
        '-frames:v', '1',
        sheetPath,
      ], { stdio: 'ignore' });
    }
    console.log(`[qa:capture] recorded=${fs.existsSync(videoPath)} sheet=${fs.existsSync(sheetPath)} pageErrors=${errors.length}`);
  } finally {
    if (context) await context.close().catch(() => {});
    if (browser) await browser.close().catch(() => {});
  }
}

main().catch((err) => {
  console.error('[qa:capture] failed:', err?.message || err);
  process.exit(1);
});
