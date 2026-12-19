#!/usr/bin/env node
/**
 * Shared FD-safe, bounded Playwright CLI execution wrapper for KIZUNA.
 *
 * Root cause prevented:
 *   `playwright-cli open --browser=chromium` spawns a detached Chromium daemon
 *   that can inherit the caller shell's stdout/stderr pipes. Even after GNU
 *   `timeout` kills the foreground shell, the daemon can retain those pipes and
 *   stall the outer tool runner until RPC::DEADLINE_EXCEEDED recycles the
 *   container.
 *
 * Guarantees:
 *   1. Redirects every child command's stdout/stderr to temporary files on disk
 *      (never inherited shell pipes).
 *   2. Spawns each command in its own detached process group and force-kills
 *      the entire process group (`-pid`) on timeout.
 *   3. Enforces single-browser concurrency via `.playwright-cli/runner.lock`.
 *   4. Verifies the single shared dev server (`http://127.0.0.1:3000`) instead
 *      of spawning duplicate server processes.
 *   5. Always runs bounded `close` (and `kill-all` fallback) in `finally` to
 *      leave zero orphaned Chromium processes.
 *
 * Usage (CLI):
 *   node scripts/tools/run_playwright_bounded.mjs --url http://127.0.0.1:3000 \
 *     --steps-json '[{"cmd":["resize","1440","900"]},{"cmd":["console"]}]'
 *
 * Usage (module):
 *   import { runBoundedPlaywrightSession } from './scripts/tools/run_playwright_bounded.mjs';
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const WORKSPACE_ROOT = process.cwd();
const CLI_DIR = path.join(WORKSPACE_ROOT, '.playwright-cli');
const LOCK_PATH = path.join(CLI_DIR, 'runner.lock');
const DEFAULT_BASE_URL = 'http://127.0.0.1:3000';
const DEFAULT_STEP_TIMEOUT_MS = 20000;
const DEFAULT_CLEANUP_TIMEOUT_MS = 6000;

function isPidAlive(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

function killProcessGroup(pid, signal = 'SIGKILL') {
  if (!Number.isInteger(pid) || pid <= 0) return;
  try {
    process.kill(-pid, signal);
  } catch {
    try {
      process.kill(pid, signal);
    } catch {
      // Already exited.
    }
  }
}

function acquireConcurrencyLock() {
  fs.mkdirSync(CLI_DIR, { recursive: true });
  if (fs.existsSync(LOCK_PATH)) {
    try {
      const existing = JSON.parse(fs.readFileSync(LOCK_PATH, 'utf8'));
      if (isPidAlive(existing.pid)) {
        throw new Error(
          `Playwright runner lock already held by live PID ${existing.pid} (single-browser policy).`
        );
      }
    } catch (err) {
      if (err.message.includes('already held')) throw err;
    }
    try { fs.unlinkSync(LOCK_PATH); } catch {}
  }
  const tmpLock = `${LOCK_PATH}.${process.pid}.tmp`;
  fs.writeFileSync(
    tmpLock,
    JSON.stringify({ pid: process.pid, startedAt: new Date().toISOString() })
  );
  fs.renameSync(tmpLock, LOCK_PATH);
}

function releaseConcurrencyLock() {
  try {
    if (fs.existsSync(LOCK_PATH)) {
      const existing = JSON.parse(fs.readFileSync(LOCK_PATH, 'utf8'));
      if (existing.pid === process.pid) {
        fs.unlinkSync(LOCK_PATH);
      }
    }
  } catch {
    try { fs.unlinkSync(LOCK_PATH); } catch {}
  }
}

/**
 * Runs a single command with stdout/stderr redirected strictly to temp files so
 * detached grandchildren can NEVER keep caller pipes open.
 */
export function runCommandFdSafe(bin, args = [], opts = {}) {
  const timeoutMs = Number(opts.timeoutMs) > 0 ? Number(opts.timeoutMs) : DEFAULT_STEP_TIMEOUT_MS;
  const cwd = opts.cwd || WORKSPACE_ROOT;
  const stamp = `${process.pid}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kizuna-pw-'));
  const outPath = path.join(tmpDir, `${stamp}.out`);
  const errPath = path.join(tmpDir, `${stamp}.err`);
  const outFd = fs.openSync(outPath, 'w');
  const errFd = fs.openSync(errPath, 'w');

  return new Promise((resolve) => {
    let settled = false;
    let timedOut = false;
    let child = null;

    const finish = (exitCode, signal, errorMessage = null) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      try { fs.closeSync(outFd); } catch {}
      try { fs.closeSync(errFd); } catch {}
      let stdout = '';
      let stderr = '';
      try { stdout = fs.readFileSync(outPath, 'utf8'); } catch {}
      try { stderr = fs.readFileSync(errPath, 'utf8'); } catch {}
      try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch {}
      resolve({
        ok: !timedOut && !errorMessage && exitCode === 0,
        timedOut,
        exitCode,
        signal,
        stdout,
        stderr,
        error: errorMessage,
      });
    };

    try {
      child = spawn(bin, args, {
        cwd,
        detached: true,
        stdio: ['ignore', outFd, errFd],
        env: { ...process.env, ...(opts.env || {}) },
      });
    } catch (err) {
      finish(1, null, err.message);
      return;
    }

    const timer = setTimeout(() => {
      timedOut = true;
      killProcessGroup(child.pid, 'SIGTERM');
      setTimeout(() => {
        killProcessGroup(child.pid, 'SIGKILL');
        finish(124, 'SIGKILL', `Command timed out after ${timeoutMs}ms: ${bin} ${args.join(' ')}`);
      }, 600).unref();
    }, timeoutMs);

    child.once('error', (err) => finish(1, null, err.message));
    child.once('exit', (code, signal) => finish(code, signal));
  });
}

export async function verifySharedDevServer(baseUrl = DEFAULT_BASE_URL, timeoutMs = 4000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${baseUrl.replace(/\/$/, '')}/api/studio/auth-status`, {
      signal: controller.signal,
      headers: { Connection: 'close' },
    });
    const ok = res.status === 200;
    const text = ok ? await res.text() : '';
    return { ok, status: res.status, body: text };
  } catch (err) {
    return { ok: false, status: 0, error: err.message };
  } finally {
    clearTimeout(timer);
  }
}

export async function cleanupPlaywrightSession(sessionName = null) {
  const sessionArgs = sessionName ? [`-s=${sessionName}`] : [];
  const closeRes = await runCommandFdSafe('playwright-cli', [...sessionArgs, 'close'], {
    timeoutMs: DEFAULT_CLEANUP_TIMEOUT_MS,
  });
  if (!closeRes.ok) {
    await runCommandFdSafe('playwright-cli', ['kill-all'], {
      timeoutMs: DEFAULT_CLEANUP_TIMEOUT_MS,
    });
  }
  return closeRes;
}

/**
 * Executes a bounded sequence of `playwright-cli` steps against the single
 * shared dev server with guaranteed cleanup and FD isolation.
 */
export async function runBoundedPlaywrightSession({
  url = DEFAULT_BASE_URL,
  baseUrl = DEFAULT_BASE_URL,
  sessionName = null,
  steps = [],
  stepTimeoutMs = DEFAULT_STEP_TIMEOUT_MS,
  skipServerCheck = false,
} = {}) {
  acquireConcurrencyLock();
  const results = [];
  const sessionArgs = sessionName ? [`-s=${sessionName}`] : [];
  let opened = false;

  try {
    if (!skipServerCheck) {
      const serverCheck = await verifySharedDevServer(baseUrl);
      if (!serverCheck.ok) {
        return {
          ok: false,
          error: `Shared dev server unavailable at ${baseUrl} (status ${serverCheck.status}: ${serverCheck.error || 'not ready'})`,
          results,
        };
      }
    }

    const openRes = await runCommandFdSafe(
      'playwright-cli',
      [...sessionArgs, 'open', '--browser=chromium', url],
      { timeoutMs: stepTimeoutMs }
    );
    opened = openRes.ok;
    results.push({ step: 'open', ...openRes });
    if (!openRes.ok) {
      return { ok: false, error: openRes.error || openRes.stderr || 'open failed', results };
    }

    for (const s of steps) {
      const cmd = Array.isArray(s.cmd) ? s.cmd : [];
      if (!cmd.length) continue;
      const res = await runCommandFdSafe('playwright-cli', [...sessionArgs, ...cmd], {
        timeoutMs: s.timeoutMs || stepTimeoutMs,
      });
      results.push({ step: cmd.join(' '), ...res });
      if (!res.ok && !s.optional) {
        return { ok: false, error: res.error || res.stderr || `${cmd[0]} failed`, results };
      }
    }

    return { ok: true, results };
  } finally {
    if (opened || results.length > 0) {
      await cleanupPlaywrightSession(sessionName);
    }
    releaseConcurrencyLock();
  }
}

function parseArgs(argv) {
  const opts = {
    url: DEFAULT_BASE_URL,
    baseUrl: DEFAULT_BASE_URL,
    sessionName: null,
    steps: [],
    stepTimeoutMs: DEFAULT_STEP_TIMEOUT_MS,
    skipServerCheck: false,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--url' && argv[i + 1]) {
      opts.url = argv[++i];
    } else if (a === '--base-url' && argv[i + 1]) {
      opts.baseUrl = argv[++i];
    } else if (a === '--session' && argv[i + 1]) {
      opts.sessionName = argv[++i];
    } else if (a === '--timeout-ms' && argv[i + 1]) {
      opts.stepTimeoutMs = Number(argv[++i]) || DEFAULT_STEP_TIMEOUT_MS;
    } else if (a === '--steps-json' && argv[i + 1]) {
      opts.steps = JSON.parse(argv[++i]);
    } else if (a === '--skip-server-check') {
      opts.skipServerCheck = true;
    }
  }
  return opts;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const opts = parseArgs(process.argv.slice(2));
  runBoundedPlaywrightSession(opts)
    .then((summary) => {
      process.stdout.write(`${JSON.stringify(summary, null, 2)}\n`);
      process.exit(summary.ok ? 0 : 1);
    })
    .catch((err) => {
      process.stderr.write(`${err?.stack || err?.message || String(err)}\n`);
      process.exit(1);
    });
}
