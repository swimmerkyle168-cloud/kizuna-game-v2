import express from 'express';
import http from 'node:http';
import { execFile, execFileSync, spawn } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import zlib from 'node:zlib';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { CoopPveSessionManager } from './src/game/coop_session_manager.mjs';
import { resolveBossPackInfo } from './src/forge/sandbox_kpack_adapter.mjs';
import {
  LanMultiplayerHub,
  LAN_PROTOCOL_VERSION,
  LAN_APP_VERSION,
  getLanAddresses,
} from './src/game/lan_multiplayer_server.mjs';
let _studioReviewNotesSyncPromise = null;
async function getStudioReviewNotesSyncModule() {
  if (!isDevelopmentToolsEnabled()) {
    const err = new Error('Developer tools are disabled in production.');
    err.statusCode = 403;
    err.code = 'DEV_TOOLS_DISABLED_IN_PRODUCTION';
    throw err;
  }
  if (!_studioReviewNotesSyncPromise) {
    const modPath = path.join(ROOT_DIR, 'src', 'forge', 'studio_review_notes_sync.mjs');
    if (!fs.existsSync(modPath)) {
      const err = new Error('Studio review notes sync module is stripped in standalone build.');
      err.statusCode = 503;
      err.code = 'FORGE_TOOLS_STRIPPED';
      throw err;
    }
    _studioReviewNotesSyncPromise = import('./src/forge/studio_review_notes_sync.mjs');
  }
  return _studioReviewNotesSyncPromise;
}
import {
  isPathInsideDir,
  enqueueAtomicFileWrite,
  enqueueAtomicChunkWrite,
} from './src/server/path_and_atomic_io.mjs';
let _driveBackupServicePromise = null;
async function getDriveBackupServiceModule() {
  if (!isDevelopmentToolsEnabled()) {
    const err = new Error('Developer tools are disabled in production.');
    err.statusCode = 403;
    err.code = 'DEV_TOOLS_DISABLED_IN_PRODUCTION';
    throw err;
  }
  if (!_driveBackupServicePromise) {
    const modPath = path.join(ROOT_DIR, 'src', 'server', 'drive_backup_service.mjs');
    if (!fs.existsSync(modPath)) {
      const err = new Error('Drive backup service module is stripped in standalone build.');
      err.statusCode = 503;
      err.code = 'DRIVE_BACKUP_STRIPPED';
      throw err;
    }
    _driveBackupServicePromise = import('./src/server/drive_backup_service.mjs');
  }
  return _driveBackupServicePromise;
}
let _glbAssetStorePromise = null;
async function getGlbAssetStoreModule() {
  if (!isDevelopmentToolsEnabled()) {
    const err = new Error('Developer tools are disabled in production.');
    err.statusCode = 403;
    err.code = 'DEV_TOOLS_DISABLED_IN_PRODUCTION';
    throw err;
  }
  if (!_glbAssetStorePromise) {
    const modPath = path.join(ROOT_DIR, 'src', 'server', 'glb_asset_store.mjs');
    if (!fs.existsSync(modPath)) {
      const err = new Error('GLB asset store module is stripped in standalone build.');
      err.statusCode = 503;
      err.code = 'GLB_STORE_STRIPPED';
      throw err;
    }
    _glbAssetStorePromise = import('./src/server/glb_asset_store.mjs');
  }
  return _glbAssetStorePromise;
}

let _videoAnalyzerModulePromise = null;
async function getVideoAnalyzerModule() {
  if (!isDevelopmentToolsEnabled()) {
    const err = new Error('Developer tools are disabled in production.');
    err.statusCode = 403;
    err.code = 'DEV_TOOLS_DISABLED_IN_PRODUCTION';
    throw err;
  }
  if (!_videoAnalyzerModulePromise) {
    const modPath = path.join(ROOT_DIR, 'src', 'server', 'gemini_video_analyzer.mjs');
    if (!fs.existsSync(modPath)) {
      const err = new Error('Video analyzer module is stripped in standalone build.');
      err.statusCode = 503;
      err.code = 'VIDEO_ANALYZER_STRIPPED';
      throw err;
    }
    _videoAnalyzerModulePromise = import('./src/server/gemini_video_analyzer.mjs');
  }
  return _videoAnalyzerModulePromise;
}

let _nanoBananaServicePromise = null;
let _nanoBananaServiceInstance = null;
async function getNanoBananaService() {
  if (!isDevelopmentToolsEnabled()) {
    const err = new Error('Developer tools are disabled in production.');
    err.statusCode = 403;
    err.code = 'DEV_TOOLS_DISABLED_IN_PRODUCTION';
    throw err;
  }
  if (!_nanoBananaServiceInstance) {
    const modPath = path.join(ROOT_DIR, 'src', 'server', 'nano_banana_service.mjs');
    if (!fs.existsSync(modPath)) {
      const err = new Error('Nano Banana authoring service is stripped in standalone build.');
      err.statusCode = 503;
      err.code = 'NANO_BANANA_STRIPPED';
      throw err;
    }
    if (!_nanoBananaServicePromise) {
      _nanoBananaServicePromise = import('./src/server/nano_banana_service.mjs');
    }
    const mod = await _nanoBananaServicePromise;
    _nanoBananaServiceInstance = new mod.NanoBananaService({
      rootDir: ROOT_DIR,
      glbModelsDir: GLB_MODELS_DIR,
    });
  }
  return _nanoBananaServiceInstance;
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname);

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

app.disable('x-powered-by');
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self' https://www.gstatic.com https://fonts.googleapis.com https://fonts.gstatic.com; " +
    "script-src 'self' 'unsafe-inline' https://www.gstatic.com https://apis.google.com; " +
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; " +
    "img-src 'self' data: blob: https:; " +
    "media-src 'self' data: blob:; " +
    "connect-src 'self' blob: data: ws: wss: https://*.googleapis.com https://*.firebaseio.com https://*.firebaseapp.com https://securetoken.googleapis.com https://identitytoolkit.googleapis.com; " +
    "frame-src 'self' https://*.firebaseapp.com https://accounts.google.com; " +
    "worker-src 'self' blob:; object-src 'none'; base-uri 'self'"
  );
  next();
});

const PROTECTED_PATHS = new Set([
  'server.js',
  'server.ts',
  'package.json',
  'package-lock.json',
  'firebase-applet-config.json',
  'firestore.rules',
  'pipeline/approved_boss_baselines.json',
  'pipeline/creator_decisions_record.json',
  '.gitignore',
]);

function timingSafeTokenEquals(supplied, expected) {
  if (!supplied || !expected) return false;
  const a = Buffer.from(supplied, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function isLoopbackAddress(addr) {
  const ip = String(addr || '').trim();
  return ip === '127.0.0.1' || ip === '::1' || ip === '::ffff:127.0.0.1';
}

function extractStudioWriteToken(req) {
  const direct = req.headers?.['x-kizuna-studio-token'];
  if (typeof direct === 'string' && direct.trim()) {
    return direct.trim();
  }
  const auth = String(req.headers?.authorization || '');
  if (auth.startsWith('Bearer ')) {
    return auth.slice(7).trim();
  }
  return '';
}

function requireDevStudioWriteAccess(req, res, next) {
  const isProd = String(process.env.NODE_ENV || '').toLowerCase() === 'production';
  const writesDisabled = String(process.env.KIZUNA_DISABLE_DEV_WRITES || '') === '1';
  const expectedToken = String(process.env.KIZUNA_STUDIO_WRITE_TOKEN || '').trim();
  const suppliedToken = extractStudioWriteToken(req);

  if (writesDisabled) {
    res.setHeader('Cache-Control', 'no-store');
    return res.status(403).json({ error: 'Studio write endpoints are disabled.' });
  }

  if (isProd) {
    const allowProd = String(process.env.KIZUNA_ALLOW_PROD_STUDIO_WRITES || '') === '1';
    if (!allowProd || !expectedToken || !timingSafeTokenEquals(suppliedToken, expectedToken)) {
      res.setHeader('Cache-Control', 'no-store');
      return res.status(403).json({ error: 'Studio write endpoints are disabled in production.' });
    }
    return next();
  }

  if (expectedToken) {
    if (!timingSafeTokenEquals(suppliedToken, expectedToken)) {
      res.setHeader('Cache-Control', 'no-store');
      return res.status(403).json({ error: 'Missing or invalid studio write token.' });
    }
    return next();
  }

  if (!isLoopbackAddress(req.socket?.remoteAddress) && !isLoopbackAddress(req.ip)) {
    res.setHeader('Cache-Control', 'no-store');
    return res.status(403).json({ error: 'Studio write token required for non-local write access.' });
  }

  return next();
}

function isDevelopmentToolsEnabled() {
  const isProd = String(process.env.NODE_ENV || '').toLowerCase() === 'production';
  if (!isProd) return true;
  return String(process.env.KIZUNA_ALLOW_DEV_TOOLS || '') === '1';
}

function requireDevToolsAccess(_req, res, next) {
  if (!isDevelopmentToolsEnabled()) {
    res.setHeader('Cache-Control', 'no-store');
    return res.status(403).json({
      error: 'Developer tools are disabled in production.',
      code: 'DEV_TOOLS_DISABLED_IN_PRODUCTION',
    });
  }
  return next();
}

function safeResolveWorkspacePath(relativePath) {
  if (typeof relativePath !== 'string') return null;
  const cleaned = relativePath.replace(/\\/g, '/').replace(/^\/+/, '').trim();
  if (!cleaned || cleaned.includes('\0')) return null;

  const segments = cleaned.split('/').filter(Boolean);
  if (segments.length === 0) return null;
  for (const seg of segments) {
    if (seg === '.' || seg === '..') return null;
  }

  const normalized = segments.join('/');
  const lower = normalized.toLowerCase();
  if (
    PROTECTED_PATHS.has(lower) ||
    lower.startsWith('.env') ||
    lower.startsWith('.git/') ||
    lower === '.git' ||
    lower.startsWith('node_modules/') ||
    lower === 'node_modules'
  ) {
    return null;
  }

  const resolved = path.resolve(ROOT_DIR, normalized);
  if (!isPathInsideDir(resolved, ROOT_DIR)) {
    return null;
  }
  return { normalized, resolved };
}

app.use('/vendor/three', express.static(path.join(ROOT_DIR, 'node_modules', 'three'), {
  index: false,
  maxAge: '1h',
}));

app.get(['/', '/index.html'], (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const view = String(req.query?.view || '').toLowerCase();
  const sandboxShortcut = String(req.query?.sandbox || '') === '1';
  const backupShortcut = String(req.query?.backup || '') === '1';
  const fixture = String(req.query?.fixture || '').trim();

  if (view === 'backup' || view === 'drive-backup' || backupShortcut) {
    return res.sendFile(path.join(ROOT_DIR, 'DRIVE_BACKUP.html'));
  }

  const wantsDevView = sandboxShortcut || view === 'sandbox' || view === 'forge' || view === 'review' || Boolean(fixture);
  if (wantsDevView && !isDevelopmentToolsEnabled()) {
    return res.status(403).json({
      error: 'Developer tools are disabled in production. Set KIZUNA_ALLOW_DEV_TOOLS=1 to enable Creator Sandbox.',
      code: 'DEV_TOOLS_DISABLED_IN_PRODUCTION',
    });
  }
  if (sandboxShortcut || view === 'sandbox' || fixture) {
    return res.sendFile(path.join(ROOT_DIR, 'KIZUNA_CREATOR_SANDBOX.html'));
  }
  if (view === 'forge') {
    return res.sendFile(path.join(ROOT_DIR, 'KIZUNA_CHARACTER_FORGE.html'));
  }
  if (view === 'review') {
    return res.sendFile(path.join(ROOT_DIR, 'KIZUNA_COLD_REVIEW.html'));
  }
  return res.sendFile(path.join(ROOT_DIR, 'KIZUNA.html'));
});

app.get(['/kizuna', '/sandbox', '/boss-sandbox', '/KIZUNA_CREATOR_SANDBOX.html'], requireDevToolsAccess, (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.sendFile(path.join(ROOT_DIR, 'KIZUNA_CREATOR_SANDBOX.html'));
});

app.get(['/forge', '/KIZUNA_CHARACTER_FORGE.html'], requireDevToolsAccess, (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.sendFile(path.join(ROOT_DIR, 'KIZUNA_CHARACTER_FORGE.html'));
});

app.get(['/play', '/KIZUNA.html'], (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.sendFile(path.join(ROOT_DIR, 'KIZUNA.html'));
});

app.get(['/review', '/KIZUNA_COLD_REVIEW.html'], requireDevToolsAccess, (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.sendFile(path.join(ROOT_DIR, 'KIZUNA_COLD_REVIEW.html'));
});

app.get(['/backup', '/drive-backup', '/DRIVE_BACKUP.html'], (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.sendFile(path.join(ROOT_DIR, 'DRIVE_BACKUP.html'));
});

function ensureCoreSecretsPackOnDisk() {
  const onDisk = path.join(ROOT_DIR, 'models', 'pack', 'core_secrets.kpack.json');
  if (fs.existsSync(onDisk)) return onDisk;
  try {
    const baker = path.join(ROOT_DIR, 'scripts', 'tools', 'bake_missing_cmp08_packs.mjs');
    if (fs.existsSync(baker)) {
      execFileSync(process.execPath, [baker], { cwd: ROOT_DIR, stdio: 'pipe', timeout: 10000 });
    }
  } catch (err) {
    console.warn('[KIZUNA] core_secrets auto-restore warning:', err?.message || err);
  }
  return fs.existsSync(onDisk) ? onDisk : null;
}

ensureCoreSecretsPackOnDisk();

app.get('/models/pack/core_secrets.kpack.json', (_req, res) => {
  const onDisk = ensureCoreSecretsPackOnDisk();
  if (onDisk) {
    res.setHeader('Cache-Control', 'no-store');
    return res.sendFile(onDisk);
  }
  res.setHeader('Cache-Control', 'no-store');
  return res.status(503).json({
    error: 'core_secrets_unavailable',
    packId: 'core_secrets',
    fallback: true,
  });
});

let cachedAuditPayload = null;
let cachedAuditAt = 0;

app.get('/api/pipeline/audit-status', requireDevToolsAccess, (req, res) => {
  const force = req.query?.refresh === '1';
  if (!force && cachedAuditPayload && Date.now() - cachedAuditAt < 15000) {
    res.setHeader('Cache-Control', 'no-store');
    return res.json(cachedAuditPayload);
  }

  const scriptPath = path.join(ROOT_DIR, 'kizuna-2-handoff', 'scripts', 'kizuna_pipeline.mjs');
  execFile(process.execPath, [scriptPath, 'audit'], { cwd: ROOT_DIR, timeout: 25000, maxBuffer: 4 * 1024 * 1024 }, (err, stdout, stderr) => {
    res.setHeader('Cache-Control', 'no-store');
    try {
      const jsonStart = stdout.indexOf('{');
      const parsed = jsonStart >= 0 ? JSON.parse(stdout.slice(jsonStart)) : null;
      if (parsed) {
        cachedAuditPayload = parsed;
        cachedAuditAt = Date.now();
        return res.json(parsed);
      }
    } catch (_parseErr) {
      // Fall through to error response
    }
    res.status(500).json({
      pipeline: 'KIZUNA_V4',
      passed: 0,
      failed: 1,
      checks: [],
      failures: [err?.message || stderr || 'Pipeline v4 audit execution failed.']
    });
  });
});

// ---------------------------------------------------------------------------
// Universal Creator Cold-Test Verdict + Note Disk Sync (/api/cold-verdicts)
// ---------------------------------------------------------------------------
const COLD_VERDICTS_FILE_PATH = path.join(ROOT_DIR, 'pipeline', 'creator_cold_verdicts.json');
const coldVerdictJsonParser = express.json({ limit: '512kb' });
const VALID_VISUAL_MODES = new Set(['BEFORE', 'CANDIDATE', 'SPLIT']);
const VALID_COLD_VERDICTS = new Set(['UNREVIEWED', 'KEEP_CANDIDATE', 'KEEP_ORIGINAL', 'NEEDS_TWEAK']);

function normalizeColdVerdictEntry(assetId, raw = {}) {
  const id = String(assetId || raw?.assetId || '').trim().slice(0, 160);
  if (!id) return null;
  const vRaw = String(raw?.verdict || 'UNREVIEWED').toUpperCase();
  const verdict = VALID_COLD_VERDICTS.has(vRaw) ? vRaw : 'UNREVIEWED';
  const notes = typeof raw?.notes === 'string' ? raw.notes.slice(0, 4000) : '';
  const modeRaw = raw?.modeOverride ? String(raw.modeOverride).toUpperCase() : null;
  const modeOverride = modeRaw && VALID_VISUAL_MODES.has(modeRaw) ? modeRaw : null;
  const label = typeof raw?.label === 'string' ? raw.label.slice(0, 200) : '';
  const sourceTool = typeof raw?.sourceTool === 'string' ? raw.sourceTool.slice(0, 80) : '';
  const updatedAt = typeof raw?.updatedAt === 'string' && raw.updatedAt ? raw.updatedAt : new Date().toISOString();
  return { assetId: id, verdict, notes, modeOverride, label, sourceTool, updatedAt };
}

async function readColdVerdictsStore() {
  try {
    const raw = await fs.promises.readFile(COLD_VERDICTS_FILE_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    const gm = String(parsed?.globalMode || 'CANDIDATE').toUpperCase();
    const entries = {};
    if (parsed?.entries && typeof parsed.entries === 'object') {
      for (const [k, v] of Object.entries(parsed.entries)) {
        const clean = normalizeColdVerdictEntry(k, v);
        if (clean) entries[clean.assetId] = clean;
      }
    }
    return {
      schemaVersion: 'KIZUNA_COLD_VERDICTS_V1',
      globalMode: VALID_VISUAL_MODES.has(gm) ? gm : 'CANDIDATE',
      entries,
      updatedAt: parsed?.updatedAt || null,
    };
  } catch {
    return {
      schemaVersion: 'KIZUNA_COLD_VERDICTS_V1',
      globalMode: 'CANDIDATE',
      entries: {},
      updatedAt: null,
    };
  }
}

async function writeColdVerdictsStoreAtomic(data) {
  await fs.promises.mkdir(path.dirname(COLD_VERDICTS_FILE_PATH), { recursive: true });
  const tmpPath = `${COLD_VERDICTS_FILE_PATH}.tmp-${process.pid}-${Date.now()}`;
  await fs.promises.writeFile(tmpPath, JSON.stringify(data, null, 2) + '\n', 'utf8');
  await fs.promises.rename(tmpPath, COLD_VERDICTS_FILE_PATH);
}

function requireColdVerdictWriteAccess(req, res, next) {
  const isProd = String(process.env.NODE_ENV || '').toLowerCase() === 'production';
  const writesDisabled = String(process.env.KIZUNA_DISABLE_DEV_WRITES || '') === '1';
  const expectedToken = String(process.env.KIZUNA_STUDIO_WRITE_TOKEN || '').trim();
  const suppliedToken = extractStudioWriteToken(req);

  if (writesDisabled) {
    res.setHeader('Cache-Control', 'no-store');
    return res.status(403).json({ error: 'Studio write endpoints are disabled.' });
  }
  if (isProd) {
    const allowProd = String(process.env.KIZUNA_ALLOW_PROD_STUDIO_WRITES || '') === '1';
    if (!allowProd || !expectedToken || !timingSafeTokenEquals(suppliedToken, expectedToken)) {
      res.setHeader('Cache-Control', 'no-store');
      return res.status(403).json({ error: 'Studio write endpoints are disabled in production.' });
    }
    return next();
  }
  if (expectedToken && timingSafeTokenEquals(suppliedToken, expectedToken)) {
    return next();
  }
  if (isLoopbackAddress(req.socket?.remoteAddress) || isLoopbackAddress(req.ip)) {
    return next();
  }
  res.setHeader('Cache-Control', 'no-store');
  return res.status(403).json({ error: 'Studio write token required for non-local write access.' });
}

app.get('/api/cold-verdicts', requireDevToolsAccess, async (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const data = await readColdVerdictsStore();
  return res.json({ ok: true, data });
});

app.post('/api/cold-verdicts', requireColdVerdictWriteAccess, coldVerdictJsonParser, async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    const existing = await readColdVerdictsStore();
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const nextGlobalRaw = body.globalMode ? String(body.globalMode).toUpperCase() : existing.globalMode;
    const globalMode = VALID_VISUAL_MODES.has(nextGlobalRaw) ? nextGlobalRaw : existing.globalMode;

    const mergedEntries = { ...existing.entries };
    if (body.entries && typeof body.entries === 'object') {
      for (const [k, rawEntry] of Object.entries(body.entries)) {
        const clean = normalizeColdVerdictEntry(k, rawEntry);
        if (!clean) continue;
        const prev = mergedEntries[clean.assetId];
        const prevTs = prev?.updatedAt ? Date.parse(prev.updatedAt) || 0 : 0;
        const nextTs = clean.updatedAt ? Date.parse(clean.updatedAt) || 0 : 0;
        const isTargeted = body.patchAssetId && body.patchAssetId === clean.assetId;
        if (!prev || isTargeted || nextTs >= prevTs) {
          mergedEntries[clean.assetId] = clean;
        }
      }
    }
    if (body.entry && typeof body.entry === 'object') {
      const cleanSingle = normalizeColdVerdictEntry(body.entry.assetId, body.entry);
      if (cleanSingle) {
        mergedEntries[cleanSingle.assetId] = cleanSingle;
      }
    }

    const nextStore = {
      schemaVersion: 'KIZUNA_COLD_VERDICTS_V1',
      globalMode,
      entries: mergedEntries,
      updatedAt: new Date().toISOString(),
    };
    await writeColdVerdictsStoreAtomic(nextStore);
    return res.json({ ok: true, data: nextStore });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err?.message || 'Failed to persist cold verdicts.' });
  }
});

// ---------------------------------------------------------------------------
// Anvil2D Studio AI-Readable Creator Review Notes Sync (/api/studio/review-notes)
// Per-path async write queue + atomic .tmp -> rename strictly inside pipeline/
// ---------------------------------------------------------------------------
const PIPELINE_DIR = path.resolve(ROOT_DIR, 'pipeline');
const STUDIO_REVIEW_NOTES_JSON_PATH = path.resolve(PIPELINE_DIR, 'CREATOR_COLD_TEST_NOTES.json');
const STUDIO_REVIEW_NOTES_MD_PATH = path.resolve(PIPELINE_DIR, 'CREATOR_COLD_TEST_NOTES.md');
const STUDIO_REVIEW_QUEUE_MD_PATH = path.resolve(PIPELINE_DIR, 'CREATOR_ART_REVIEW_QUEUE.md');
const studioReviewNotesJsonParser = express.json({ limit: '512kb' });

function assertPipelineFilePath(filePath) {
  const resolved = path.resolve(filePath);
  if (!isPathInsideDir(resolved, PIPELINE_DIR)) {
    throw new Error(`Refusing write outside pipeline/: ${filePath}`);
  }
  return resolved;
}

function enqueueAtomicWrite(filePath, content) {
  const safePath = assertPipelineFilePath(filePath);
  return enqueueAtomicFileWrite(safePath, content, { baseDir: PIPELINE_DIR });
}

async function readStudioReviewNotesStore() {
  const { createEmptyReviewNotesStore, mergeReviewNotesStores } = await getStudioReviewNotesSyncModule();
  try {
    const raw = await fs.promises.readFile(STUDIO_REVIEW_NOTES_JSON_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    return mergeReviewNotesStores(createEmptyReviewNotesStore(), parsed);
  } catch {
    return createEmptyReviewNotesStore();
  }
}

app.get('/api/studio/review-notes', requireDevToolsAccess, async (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    const data = await readStudioReviewNotesStore();
    return res.json({
      ok: true,
      data,
      paths: {
        json: 'pipeline/CREATOR_COLD_TEST_NOTES.json',
        markdown: 'pipeline/CREATOR_COLD_TEST_NOTES.md',
        verdicts: 'pipeline/creator_cold_verdicts.json',
        queue: 'pipeline/CREATOR_ART_REVIEW_QUEUE.md',
      },
    });
  } catch (err) {
    return res.status(err?.statusCode || 500).json({ ok: false, error: err?.message || 'Failed to read studio review notes.' });
  }
});

app.post('/api/studio/review-notes', requireColdVerdictWriteAccess, studioReviewNotesJsonParser, async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    const {
      STUDIO_REVIEW_NOTES_SCHEMA,
      mergeReviewNotesStores,
      normalizeReviewNoteEntry,
      generateReviewNotesMarkdownDigest,
      buildQueueDigestSection,
      injectQueueDigestIntoMarkdown,
    } = await getStudioReviewNotesSyncModule();
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const existing = await readStudioReviewNotesStore();
    const incomingMap = {};

    if (body.notesByAssetKey && typeof body.notesByAssetKey === 'object') {
      const keys = Object.keys(body.notesByAssetKey);
      if (keys.length > 1000) {
        return res.status(400).json({ ok: false, error: 'Too many review note entries in a single sync payload.' });
      }
      for (const k of keys) {
        const clean = normalizeReviewNoteEntry(k, body.notesByAssetKey[k]);
        if (clean) incomingMap[clean.assetKey] = clean;
      }
    }

    let patchKey = null;
    if (body.entry && typeof body.entry === 'object') {
      const cleanSingle = normalizeReviewNoteEntry(body.entry.assetKey, body.entry);
      if (!cleanSingle) {
        return res.status(400).json({ ok: false, error: 'Invalid review note entry: missing assetKey.' });
      }
      incomingMap[cleanSingle.assetKey] = cleanSingle;
      patchKey = typeof body.patchAssetKey === 'string' && body.patchAssetKey.trim()
        ? body.patchAssetKey.trim().slice(0, 160)
        : cleanSingle.assetKey;
    } else if (typeof body.patchAssetKey === 'string' && body.patchAssetKey.trim()) {
      patchKey = body.patchAssetKey.trim().slice(0, 160);
    }

    const nextStore = mergeReviewNotesStores(
      existing,
      { schemaVersion: STUDIO_REVIEW_NOTES_SCHEMA, notesByAssetKey: incomingMap },
      patchKey
    );

    const mdDigest = generateReviewNotesMarkdownDigest(nextStore);

    // Mirror into legacy creator_cold_verdicts.json for backward compatibility
    const legacyStore = await readColdVerdictsStore();
    const legacyEntries = { ...legacyStore.entries };
    for (const entry of Object.values(nextStore.notesByAssetKey)) {
      const mapped = normalizeColdVerdictEntry(entry.assetKey, {
        assetId: entry.assetKey,
        verdict: entry.verdict,
        notes: entry.note,
        label: entry.displayName,
        sourceTool: entry.surface,
        updatedAt: entry.updatedAt,
      });
      if (mapped) {
        const prev = legacyEntries[mapped.assetId];
        const prevTs = prev?.updatedAt ? Date.parse(prev.updatedAt) || 0 : 0;
        const nextTs = mapped.updatedAt ? Date.parse(mapped.updatedAt) || 0 : 0;
        if (!prev || patchKey === mapped.assetId || nextTs >= prevTs) {
          legacyEntries[mapped.assetId] = mapped;
        }
      }
    }
    const nextLegacyStore = {
      schemaVersion: 'KIZUNA_COLD_VERDICTS_V1',
      globalMode: legacyStore.globalMode,
      entries: legacyEntries,
      updatedAt: nextStore.updatedAt,
    };

    // Inject managed digest block into CREATOR_ART_REVIEW_QUEUE.md preserving Queues A/B/C
    let existingQueueMd = '# KIZUNA / Anvil2D — Creator Art Review Queue\n';
    try {
      existingQueueMd = await fs.promises.readFile(STUDIO_REVIEW_QUEUE_MD_PATH, 'utf8');
    } catch {
      // Create file with header if absent
    }
    const nextQueueMd = injectQueueDigestIntoMarkdown(existingQueueMd, buildQueueDigestSection(nextStore));

    await Promise.all([
      enqueueAtomicWrite(STUDIO_REVIEW_NOTES_JSON_PATH, JSON.stringify(nextStore, null, 2) + '\n'),
      enqueueAtomicWrite(STUDIO_REVIEW_NOTES_MD_PATH, mdDigest + '\n'),
      enqueueAtomicWrite(COLD_VERDICTS_FILE_PATH, JSON.stringify(nextLegacyStore, null, 2) + '\n'),
      enqueueAtomicWrite(STUDIO_REVIEW_QUEUE_MD_PATH, nextQueueMd),
    ]);

    return res.json({
      ok: true,
      data: nextStore,
      syncedAt: nextStore.updatedAt,
      filesUpdated: [
        'pipeline/CREATOR_COLD_TEST_NOTES.json',
        'pipeline/CREATOR_COLD_TEST_NOTES.md',
        'pipeline/creator_cold_verdicts.json',
        'pipeline/CREATOR_ART_REVIEW_QUEUE.md',
      ],
    });
  } catch (err) {
    return res.status(err?.statusCode || 500).json({ ok: false, error: err?.message || 'Failed to sync studio review notes.' });
  }
});

// ---------------------------------------------------------------------------
// KIZUNA Video Lab — Server-Side YouTube Reference Analyzer (@google/genai)
// Strictly server-side; API key is never exposed to clients or requested in UI.
// ---------------------------------------------------------------------------
const videoLabJsonParser = express.json({ limit: '64kb' });

app.get('/api/video-lab/references', requireDevToolsAccess, async (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    const { listReferenceVideosWithStatus } = await getVideoAnalyzerModule();
    return res.json(listReferenceVideosWithStatus(ROOT_DIR));
  } catch (err) {
    const status = Number(err?.statusCode) || 500;
    return res.status(status).json({
      ok: false,
      error: err?.message || 'Video analyzer unavailable.',
      code: err?.code || 'VIDEO_ANALYZER_UNAVAILABLE',
    });
  }
});

app.post('/api/video-lab/analyze-youtube', requireDevStudioWriteAccess, videoLabJsonParser, async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const videoId = typeof req.body?.videoId === 'string' ? req.body.videoId.trim() : '';
  const analyzeAll = req.body?.all === true;
  try {
    const {
      listReferenceVideosWithStatus,
      analyzeSingleReferenceVideo,
      analyzeAllReferenceVideos,
    } = await getVideoAnalyzerModule();
    if (analyzeAll) {
      const results = await analyzeAllReferenceVideos(ROOT_DIR);
      return res.json({ ok: results.every((r) => r.ok), results, catalog: listReferenceVideosWithStatus(ROOT_DIR) });
    }
    if (!videoId) {
      return res.status(400).json({ error: 'Provide videoId or set all: true.', code: 'MISSING_VIDEO_ID' });
    }
    const result = await analyzeSingleReferenceVideo(ROOT_DIR, videoId);
    return res.json({ ok: true, result, catalog: listReferenceVideosWithStatus(ROOT_DIR) });
  } catch (err) {
    const status = Number(err?.statusCode) || 500;
    return res.status(status).json({
      ok: false,
      error: err?.message || 'YouTube video analysis failed.',
      code: err?.code || 'VIDEO_ANALYSIS_ERROR',
    });
  }
});

// ---------------------------------------------------------------------------
// KIZUNA Character Forge v3 — Project-File Character Library & 25-Boss Queue
// Strictly confined inside models/custom/ with allowlist slug validation.
// ---------------------------------------------------------------------------
const CUSTOM_MODELS_DIR = path.resolve(ROOT_DIR, 'models', 'custom');
const CUSTOM_ITEMS_DIR = path.resolve(CUSTOM_MODELS_DIR, 'items');
const FORGE_SLUG_RE = /^[a-z0-9][a-z0-9_-]{1,63}$/;
const ALLOWED_ENTITY_CLASSES = new Set(['HERO', 'BOSS', 'MINI_BOSS', 'MOB', 'NPC']);
const forgeJsonParser = express.json({ limit: '12mb' });

function resolveCustomModelPath(slug, suffix) {
  if (typeof slug !== 'string' || !FORGE_SLUG_RE.test(slug)) return null;
  if (
    suffix !== '.krecipe.json' &&
    suffix !== '.kpack.json' &&
    suffix !== '.recipe.json' &&
    suffix !== '.pack.json'
  ) return null;
  const resolved = path.resolve(CUSTOM_MODELS_DIR, `${slug}${suffix}`);
  if (!isPathInsideDir(resolved, CUSTOM_MODELS_DIR)) return null;
  return resolved;
}

function resolveCustomItemPath(slug, suffix = '.krecipe.json') {
  if (typeof slug !== 'string' || !FORGE_SLUG_RE.test(slug)) return null;
  if (suffix !== '.krecipe.json') return null;
  const resolved = path.resolve(CUSTOM_ITEMS_DIR, `${slug}${suffix}`);
  if (!isPathInsideDir(resolved, CUSTOM_ITEMS_DIR)) return null;
  return resolved;
}

function sanitizeCharacterName(raw) {
  if (typeof raw !== 'string') return '';
  return raw.replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 72);
}

app.get('/api/pipeline/queue', requireDevToolsAccess, async (_req, res) => {
  try {
    const queuePath = path.resolve(ROOT_DIR, 'pipeline', 'roster_body_production_queue.json');
    const raw = await fs.promises.readFile(queuePath, 'utf8');
    const parsed = JSON.parse(raw);
    res.setHeader('Cache-Control', 'no-store');
    res.json(parsed);
  } catch (_err) {
    res.status(500).json({ error: 'Unable to load the 25-boss roster production queue.' });
  }
});

const PACK_MODELS_DIR = path.resolve(ROOT_DIR, 'models', 'pack');
const _bossNeutralCache = new Map();

app.get('/api/sandbox/boss-neutral/:bossId', async (req, res) => {
  const rawBossId = String(req.params.bossId || '').trim().toLowerCase();
  if (!FORGE_SLUG_RE.test(rawBossId)) {
    return res.status(400).json({ error: 'Invalid boss identifier.' });
  }
  const info = resolveBossPackInfo(rawBossId);
  if (!info || !FORGE_SLUG_RE.test(info.packKey)) {
    return res.status(404).json({ error: 'Unknown boss pack.' });
  }
  const cacheKey = `${info.packKey}:${info.canonicalId}`;
  if (_bossNeutralCache.has(cacheKey)) {
    res.setHeader('Cache-Control', 'public, max-age=300');
    return res.json(_bossNeutralCache.get(cacheKey));
  }

  // Fast path: read single boss neutral slice from consolidated boss_30_neutrals.kpack.json if present
  try {
    const consolidatedPath = path.resolve(PACK_MODELS_DIR, 'boss_30_neutrals.kpack.json');
    if (isPathInsideDir(consolidatedPath, PACK_MODELS_DIR) && fs.existsSync(consolidatedPath)) {
      const consolidated = JSON.parse(await fs.promises.readFile(consolidatedPath, 'utf8'));
      const slice = consolidated?.[info.packKey];
      if (slice && typeof slice === 'object') {
        const payload = info.isInsectEntity
          ? {
              schema: slice.schema || 'kizuna_core_insects_kpack_v1',
              packId: 'core_insects',
              bossId: info.bossId,
              canonicalId: info.canonicalId,
              packKey: info.packKey,
              palette: Array.isArray(slice.palette) ? slice.palette : ['#f8fafc'],
              entities: slice.entities?.[info.entityId]
                ? { [info.entityId]: slice.entities[info.entityId] }
                : (slice.entities || {}),
            }
          : {
              schema: slice.schema || 'kizuna_boss_kpack_v1',
              packId: slice.packId || info.packKey,
              bossId: info.bossId,
              canonicalId: info.canonicalId,
              packKey: info.packKey,
              displayName: slice.displayName || info.canonicalId,
              rigArchetype: slice.rigArchetype || null,
              isOrbEntity: Boolean(slice.isOrbEntity),
              palette: Array.isArray(slice.palette) ? slice.palette : ['#f8fafc'],
              neutral: slice.neutral || null,
              neutralSockets: slice.neutralSockets || null,
            };
        _bossNeutralCache.set(cacheKey, payload);
        res.setHeader('Cache-Control', 'public, max-age=300');
        return res.json(payload);
      }
    }
  } catch {
    // Fall through to individual pack extraction
  }

  const packPath = path.resolve(PACK_MODELS_DIR, `${info.packKey}.kpack.json`);
  if (!isPathInsideDir(packPath, PACK_MODELS_DIR)) {
    return res.status(400).json({ error: 'Invalid pack path.' });
  }
  try {
    const rawPack = JSON.parse(await fs.promises.readFile(packPath, 'utf8'));
    let payload;
    if (info.isInsectEntity) {
      const entity = rawPack?.entities?.[info.entityId];
      if (!entity) return res.status(404).json({ error: 'Insect entity not found in pack.' });
      payload = {
        schema: rawPack.schema || 'kizuna_core_insects_kpack_v1',
        packId: rawPack.packId || 'core_insects',
        bossId: info.bossId,
        canonicalId: info.canonicalId,
        packKey: info.packKey,
        palette: Array.isArray(rawPack.palette) ? rawPack.palette : ['#f8fafc'],
        entities: {
          [info.entityId]: {
            id: entity.id || info.entityId,
            displayName: entity.displayName || info.entityId,
            entityClass: entity.entityClass || 'BOSS',
            archetype: entity.archetype || 'custom_3d',
            accentHex: entity.accentHex || '#38bdf8',
            glowHex: entity.glowHex || entity.accentHex || '#38bdf8',
            projectileKey: entity.projectileKey || null,
            neutralSockets: entity.neutralSockets || null,
            dirs: entity.dirs || null,
            poses: entity.poses?.idle ? { idle: entity.poses.idle } : undefined,
          },
        },
      };
    } else {
      payload = {
        schema: rawPack.schema || 'kizuna_boss_kpack_v1',
        packId: rawPack.packId || info.packKey,
        bossId: info.bossId,
        canonicalId: info.canonicalId,
        packKey: info.packKey,
        displayName: rawPack.displayName || info.canonicalId,
        rigArchetype: rawPack.rigArchetype || null,
        isOrbEntity: Boolean(rawPack.isOrbEntity),
        palette: Array.isArray(rawPack.palette) ? rawPack.palette : ['#f8fafc'],
        neutral: rawPack.neutral || null,
        neutralSockets: rawPack.neutralSockets || null,
      };
    }
    _bossNeutralCache.set(cacheKey, payload);
    res.setHeader('Cache-Control', 'public, max-age=300');
    return res.json(payload);
  } catch (err) {
    if (err?.code === 'ENOENT') {
      return res.status(404).json({ error: `Pack ${info.packKey} not found.` });
    }
    return res.status(500).json({ error: 'Failed to load boss neutral sprite.' });
  }
});

app.get('/api/forge/characters', requireDevToolsAccess, async (_req, res) => {
  try {
    await fs.promises.mkdir(CUSTOM_MODELS_DIR, { recursive: true });
    const entries = await fs.promises.readdir(CUSTOM_MODELS_DIR, { withFileTypes: true });
    const seen = new Map();

    // Prefer .krecipe.json over legacy .recipe.json when both exist
    for (const entry of entries) {
      if (!entry.isFile()) continue;
      let slug = null;
      let isNew = false;
      if (entry.name.endsWith('.krecipe.json')) {
        slug = entry.name.slice(0, -'.krecipe.json'.length);
        isNew = true;
      } else if (entry.name.endsWith('.recipe.json')) {
        slug = entry.name.slice(0, -'.recipe.json'.length);
      }
      if (!slug || !FORGE_SLUG_RE.test(slug)) continue;
      if (!seen.has(slug) || isNew) {
        seen.set(slug, isNew ? '.krecipe.json' : '.recipe.json');
      }
    }

    const characters = [];
    for (const [slug, recipeSuffix] of seen.entries()) {
      const recipePath = resolveCustomModelPath(slug, recipeSuffix);
      if (!recipePath) continue;
      try {
        const raw = await fs.promises.readFile(recipePath, 'utf8');
        const parsed = JSON.parse(raw);
        const kpackPath = resolveCustomModelPath(slug, '.kpack.json');
        const legacyPackPath = resolveCustomModelPath(slug, '.pack.json');
        const hasPack = Boolean((kpackPath && fs.existsSync(kpackPath)) || (legacyPackPath && fs.existsSync(legacyPackPath)));
        const stat = await fs.promises.stat(recipePath);
        const recObj = parsed.recipe && typeof parsed.recipe === 'object' ? parsed.recipe : parsed;
        characters.push({
          id: slug,
          name: sanitizeCharacterName(parsed.name || slug),
          entityClass: ALLOWED_ENTITY_CLASSES.has(parsed.entityClass) ? parsed.entityClass : 'BOSS',
          archetype: typeof parsed.archetype === 'string' ? parsed.archetype : 'athletic_humanoid',
          palette: typeof parsed.palette === 'string' ? parsed.palette : 'crimson_pyre',
          stance: typeof parsed.stance === 'string' ? parsed.stance : 'neutral',
          hasPack,
          recipeFile: `models/custom/${slug}${recipeSuffix}`,
          updatedAt: parsed.updatedAt || stat.mtime.toISOString(),
          provenanceSummary: parsed.provenanceSummary || recObj.provenanceLog || null,
          recipe: recObj,
        });
      } catch (_readErr) {
        // Skip malformed file without failing the list response
      }
    }

    characters.sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
    res.setHeader('Cache-Control', 'no-store');
    res.json({ directory: 'models/custom', count: characters.length, characters });
  } catch (_err) {
    res.status(500).json({ error: 'Failed to list saved custom characters.' });
  }
});

app.get('/api/forge/characters/:id', requireDevToolsAccess, async (req, res) => {
  const slug = String(req.params.id || '').trim().toLowerCase();
  const krecipePath = resolveCustomModelPath(slug, '.krecipe.json');
  const legacyRecipePath = resolveCustomModelPath(slug, '.recipe.json');
  if (!krecipePath || !legacyRecipePath) {
    return res.status(400).json({ error: 'Invalid character ID format.' });
  }
  const recipePath = fs.existsSync(krecipePath) ? krecipePath : legacyRecipePath;
  try {
    if (!fs.existsSync(recipePath)) {
      return res.status(404).json({ error: 'Character not found.' });
    }
    const recipeData = JSON.parse(await fs.promises.readFile(recipePath, 'utf8'));
    const kpackPath = resolveCustomModelPath(slug, '.kpack.json');
    const legacyPackPath = resolveCustomModelPath(slug, '.pack.json');
    const packPath = (kpackPath && fs.existsSync(kpackPath)) ? kpackPath : legacyPackPath;
    let pack = null;
    if (packPath && fs.existsSync(packPath)) {
      try {
        pack = JSON.parse(await fs.promises.readFile(packPath, 'utf8'));
      } catch (_packErr) {
        pack = null;
      }
    }
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      id: slug,
      name: sanitizeCharacterName(recipeData.name || slug),
      entityClass: ALLOWED_ENTITY_CLASSES.has(recipeData.entityClass) ? recipeData.entityClass : 'BOSS',
      updatedAt: recipeData.updatedAt || null,
      recipe: recipeData.recipe && typeof recipeData.recipe === 'object' ? recipeData.recipe : recipeData,
      provenanceLog: recipeData.provenanceLog || recipeData.recipe?.provenanceLog || null,
      pack,
    });
  } catch (_err) {
    res.status(500).json({ error: 'Failed to read custom character.' });
  }
});

app.get('/api/studio/auth-status', (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const devToolsEnabled = isDevelopmentToolsEnabled();
  res.json({
    writeTokenConfigured: Boolean(String(process.env.KIZUNA_STUDIO_WRITE_TOKEN || '').trim()),
    devWritesDisabled: String(process.env.KIZUNA_DISABLE_DEV_WRITES || '') === '1',
    productionMode: String(process.env.NODE_ENV || '').toLowerCase() === 'production',
    devToolsEnabled,
    routes: devToolsEnabled
      ? {
          bossSandbox: '/KIZUNA_CREATOR_SANDBOX.html',
          characterForge: '/KIZUNA_CHARACTER_FORGE.html',
          itemForge: '/KIZUNA_CHARACTER_FORGE.html?tab=items',
          coldReview: '/KIZUNA_COLD_REVIEW.html',
          combatCalibration: '/KIZUNA_COLD_REVIEW.html#combat-calibration',
        }
      : null,
  });
});

// ---------------------------------------------------------------------------
// KIZUNA Drop-In .GLB Models & Custom PBR Textures API
// ---------------------------------------------------------------------------
const GLB_MODELS_DIR = path.resolve(ROOT_DIR, 'models', 'glb');
const glbUploadJsonParser = express.json({ limit: '25mb' });

app.get('/api/glb/manifest', requireDevToolsAccess, async (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    const { listGlbManifest } = await getGlbAssetStoreModule();
    const manifest = await listGlbManifest(GLB_MODELS_DIR);
    return res.json(manifest);
  } catch (err) {
    return res.status(err?.statusCode || 500).json({ error: err?.message || 'Failed to scan models/glb manifest.' });
  }
});

app.post('/api/glb/upload', requireDevStudioWriteAccess, glbUploadJsonParser, async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const body = req.body && typeof req.body === 'object' ? req.body : null;
  if (!body) {
    return res.status(400).json({ error: 'Expected JSON payload { category, filename, dataBase64 }.' });
  }
  try {
    const { ensureGlbDirectories, saveGlbAssetFromBase64 } = await getGlbAssetStoreModule();
    await ensureGlbDirectories(GLB_MODELS_DIR);
    const result = await saveGlbAssetFromBase64(GLB_MODELS_DIR, {
      category: body.category,
      filename: body.filename,
      dataBase64: body.dataBase64,
    });
    if (!result.ok) {
      return res.status(result.status || 400).json({ error: result.error });
    }
    return res.json({ ok: true, asset: result.asset });
  } catch (err) {
    return res.status(err?.statusCode || 500).json({ error: err?.message || 'Failed to persist uploaded .glb or PBR texture asset.' });
  }
});

// ---------------------------------------------------------------------------
// KIZUNA / ANVIL2D — Non-Destructive Nano Banana Art Assistant API (Dev Only)
// Never bundled into standalone gameplay; never exposes GEMINI_API_KEY to UI.
// ---------------------------------------------------------------------------
const nanoBananaJsonParser = express.json({ limit: '16mb' });

function sendNanoBananaError(res, err) {
  const status = Number(err?.statusCode) || 500;
  res.setHeader('Cache-Control', 'no-store');
  return res.status(status).json({
    ok: false,
    error: err?.message || 'Nano Banana operation failed.',
    code: err?.code || 'NANO_BANANA_ERROR',
  });
}

app.get('/api/nano-banana/status', requireDevToolsAccess, async (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    const svc = await getNanoBananaService();
    return res.json(svc.getStatus());
  } catch (err) {
    return sendNanoBananaError(res, err);
  }
});

app.get('/api/nano-banana/candidates', requireDevToolsAccess, async (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    const svc = await getNanoBananaService();
    const candidates = await svc.listCandidates();
    return res.json({ ok: true, count: candidates.length, candidates });
  } catch (err) {
    return sendNanoBananaError(res, err);
  }
});

app.post('/api/nano-banana/generate', requireDevStudioWriteAccess, nanoBananaJsonParser, async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    const svc = await getNanoBananaService();
    const out = await svc.generateCandidate(req.body || {});
    return res.status(201).json(out);
  } catch (err) {
    return sendNanoBananaError(res, err);
  }
});

app.post('/api/nano-banana/cancel/:jobId', requireDevStudioWriteAccess, async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    const svc = await getNanoBananaService();
    return res.json(svc.cancelJob(req.params.jobId));
  } catch (err) {
    return sendNanoBananaError(res, err);
  }
});

app.post('/api/nano-banana/candidates/import', requireDevStudioWriteAccess, nanoBananaJsonParser, async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    const svc = await getNanoBananaService();
    const out = await svc.importLocalCandidate(req.body || {});
    return res.status(201).json(out);
  } catch (err) {
    return sendNanoBananaError(res, err);
  }
});

app.post('/api/nano-banana/candidates/:id/review', requireDevStudioWriteAccess, nanoBananaJsonParser, async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    const svc = await getNanoBananaService();
    const candidate = await svc.updateCandidateReview(req.params.id, req.body || {});
    return res.json({ ok: true, candidate });
  } catch (err) {
    return sendNanoBananaError(res, err);
  }
});

app.post('/api/nano-banana/candidates/:id/promote', requireDevStudioWriteAccess, nanoBananaJsonParser, async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    const svc = await getNanoBananaService();
    const out = await svc.promoteCandidate(req.params.id, req.body || {});
    return res.json(out);
  } catch (err) {
    return sendNanoBananaError(res, err);
  }
});

app.post('/api/nano-banana/candidates/:id/rollback', requireDevStudioWriteAccess, async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    const svc = await getNanoBananaService();
    const out = await svc.rollbackCandidate(req.params.id);
    return res.json(out);
  } catch (err) {
    return sendNanoBananaError(res, err);
  }
});

app.delete('/api/nano-banana/candidates/:id', requireDevStudioWriteAccess, async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    const svc = await getNanoBananaService();
    const out = await svc.deleteCandidate(req.params.id);
    return res.json(out);
  } catch (err) {
    return sendNanoBananaError(res, err);
  }
});

app.post('/api/forge/characters', requireDevStudioWriteAccess, forgeJsonParser, async (req, res) => {
  const body = req.body && typeof req.body === 'object' ? req.body : null;
  if (!body) {
    return res.status(400).json({ error: 'Expected a JSON request body.' });
  }

  const rawId = typeof body.id === 'string' ? body.id.trim().toLowerCase() : '';
  const recipePath = resolveCustomModelPath(rawId, '.krecipe.json');
  const packPath = resolveCustomModelPath(rawId, '.kpack.json');
  if (!recipePath || !packPath) {
    return res.status(400).json({ error: 'Character id must match ^[a-z0-9][a-z0-9_-]{1,63}$.' });
  }

  const name = sanitizeCharacterName(body.name || rawId);
  if (!name) {
    return res.status(400).json({ error: 'Character name is required.' });
  }

  const entityClass = ALLOWED_ENTITY_CLASSES.has(body.entityClass) ? body.entityClass : 'BOSS';
  const recipe = body.recipe && typeof body.recipe === 'object' && !Array.isArray(body.recipe) ? body.recipe : null;
  if (!recipe || !recipe.parts || typeof recipe.parts !== 'object') {
    return res.status(400).json({ error: 'A valid modular recipe object with parts is required.' });
  }

  const nowIso = new Date().toISOString();
  const provenanceLog = recipe.provenanceLog && typeof recipe.provenanceLog === 'object'
    ? recipe.provenanceLog
    : (body.provenanceLog && typeof body.provenanceLog === 'object' ? body.provenanceLog : null);
  const storedRecipeRecord = {
    schema: 'KIZUNA_FORGE_CUSTOM_V4',
    bakePitchDeg: 38,
    id: rawId,
    name,
    entityClass,
    archetype: typeof recipe.archetype === 'string' ? recipe.archetype : 'athletic_humanoid',
    palette: typeof recipe.palette === 'string' ? recipe.palette : (typeof recipe.paletteId === 'string' ? recipe.paletteId : 'crimson_pyre'),
    stance: typeof recipe.stance === 'string' ? recipe.stance : (typeof recipe.stanceId === 'string' ? recipe.stanceId : 'neutral'),
    updatedAt: nowIso,
    provenanceSummary: provenanceLog
      ? {
          schema: provenanceLog.schema || 'KIZUNA_PROVENANCE_V1',
          editCount: Number(provenanceLog.editCount) || 0,
          humanEditDurationMs: Number(provenanceLog.humanEditDurationMs) || 0,
          recipeSha256: String(provenanceLog.recipeSha256 || '').slice(0, 64),
        }
      : null,
    recipe: {
      ...recipe,
      id: rawId,
      name,
      entityClass,
      ...(provenanceLog ? { provenanceLog } : {}),
    },
  };

  try {
    await fs.promises.mkdir(CUSTOM_MODELS_DIR, { recursive: true });
    const tmpRecipePath = `${recipePath}.${process.pid}.${Date.now()}.tmp`;
    await fs.promises.writeFile(tmpRecipePath, JSON.stringify(storedRecipeRecord, null, 2), 'utf8');
    await fs.promises.rename(tmpRecipePath, recipePath);

    let hasPack = false;
    if (body.pack && typeof body.pack === 'object' && !Array.isArray(body.pack)) {
      const packToWrite = {
        ...body.pack,
        bakePitchDeg: 38,
        provenanceSummary: storedRecipeRecord.provenanceSummary,
      };
      const tmpPackPath = `${packPath}.${process.pid}.${Date.now()}.tmp`;
      await fs.promises.writeFile(tmpPackPath, JSON.stringify(packToWrite), 'utf8');
      await fs.promises.rename(tmpPackPath, packPath);
      hasPack = true;
    }

    res.setHeader('Cache-Control', 'no-store');
    res.json({
      status: 'saved',
      id: rawId,
      name,
      entityClass,
      hasPack,
      updatedAt: nowIso,
      recipeFile: `models/custom/${rawId}.krecipe.json`,
      packFile: hasPack ? `models/custom/${rawId}.kpack.json` : null,
    });
  } catch (_err) {
    res.status(500).json({ error: 'Failed to save custom character to project files.' });
  }
});

app.delete('/api/forge/characters/:id', requireDevStudioWriteAccess, async (req, res) => {
  const slug = String(req.params.id || '').trim().toLowerCase();
  const candidates = [
    resolveCustomModelPath(slug, '.krecipe.json'),
    resolveCustomModelPath(slug, '.kpack.json'),
    resolveCustomModelPath(slug, '.recipe.json'),
    resolveCustomModelPath(slug, '.pack.json'),
  ];
  if (candidates.some((p) => !p)) {
    return res.status(400).json({ error: 'Invalid character ID format.' });
  }

  try {
    let deleted = false;
    for (const filePath of candidates) {
      if (fs.existsSync(filePath)) {
        await fs.promises.unlink(filePath);
        deleted = true;
      }
    }
    if (!deleted) {
      return res.status(404).json({ error: 'Character not found.' });
    }
    res.setHeader('Cache-Control', 'no-store');
    res.json({ status: 'deleted', id: slug });
  } catch (_err) {
    res.status(500).json({ error: 'Failed to delete custom character.' });
  }
});

// ---------------------------------------------------------------------------
// KIZUNA ItemForge — Lossless .krecipe.json Persistence (models/custom/items/)
// ---------------------------------------------------------------------------
app.get('/api/forge/items', requireDevToolsAccess, async (_req, res) => {
  try {
    await fs.promises.mkdir(CUSTOM_ITEMS_DIR, { recursive: true });
    const entries = await fs.promises.readdir(CUSTOM_ITEMS_DIR, { withFileTypes: true });
    const items = [];
    for (const entry of entries) {
      if (!entry.isFile() || !entry.name.endsWith('.krecipe.json')) continue;
      const slug = entry.name.slice(0, -'.krecipe.json'.length);
      const itemPath = resolveCustomItemPath(slug, '.krecipe.json');
      if (!itemPath) continue;
      try {
        const parsed = JSON.parse(await fs.promises.readFile(itemPath, 'utf8'));
        const stat = await fs.promises.stat(itemPath);
        items.push({
          id: slug,
          name: sanitizeCharacterName(parsed.name || slug),
          updatedAt: parsed.updatedAt || stat.mtime.toISOString(),
          itemData: parsed.itemData || null,
          artRecipe: parsed.artRecipe || null,
          provenanceLog: parsed.provenanceLog || null,
          recipeFile: `models/custom/items/${slug}.krecipe.json`,
        });
      } catch (_readErr) {
        // Skip malformed item file
      }
    }
    items.sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
    res.setHeader('Cache-Control', 'no-store');
    res.json({ directory: 'models/custom/items', count: items.length, items });
  } catch (_err) {
    res.status(500).json({ error: 'Failed to list saved custom items.' });
  }
});

app.get('/api/forge/items/:id', requireDevToolsAccess, async (req, res) => {
  const slug = String(req.params.id || '').trim().toLowerCase();
  const itemPath = resolveCustomItemPath(slug, '.krecipe.json');
  if (!itemPath) {
    return res.status(400).json({ error: 'Invalid item ID format.' });
  }
  try {
    if (!fs.existsSync(itemPath)) {
      return res.status(404).json({ error: 'Item recipe not found.' });
    }
    const parsed = JSON.parse(await fs.promises.readFile(itemPath, 'utf8'));
    res.setHeader('Cache-Control', 'no-store');
    res.json(parsed);
  } catch (_err) {
    res.status(500).json({ error: 'Failed to read custom item recipe.' });
  }
});

app.post('/api/forge/items', requireDevStudioWriteAccess, forgeJsonParser, async (req, res) => {
  const body = req.body && typeof req.body === 'object' ? req.body : null;
  if (!body) {
    return res.status(400).json({ error: 'Expected a JSON request body.' });
  }
  const rawId = typeof body.id === 'string' ? body.id.trim().toLowerCase() : '';
  const itemPath = resolveCustomItemPath(rawId, '.krecipe.json');
  if (!itemPath) {
    return res.status(400).json({ error: 'Item id must match ^[a-z0-9][a-z0-9_-]{1,63}$.' });
  }
  const itemData = body.itemData && typeof body.itemData === 'object' && !Array.isArray(body.itemData) ? body.itemData : null;
  if (!itemData) {
    return res.status(400).json({ error: 'A valid itemData object is required.' });
  }
  const name = sanitizeCharacterName(body.name || itemData.name || rawId);
  if (!name) {
    return res.status(400).json({ error: 'Item name is required.' });
  }
  const nowIso = new Date().toISOString();
  const record = {
    schema: 'KIZUNA_ITEM_RECIPE_V1',
    bakePitchDeg: 38,
    id: rawId,
    name,
    updatedAt: nowIso,
    itemData: { ...itemData, id: itemData.id || rawId, name },
    artRecipe: body.artRecipe && typeof body.artRecipe === 'object' ? body.artRecipe : (itemData.artRecipe || null),
    provenanceLog: body.provenanceLog && typeof body.provenanceLog === 'object' ? body.provenanceLog : null,
  };
  try {
    await fs.promises.mkdir(CUSTOM_ITEMS_DIR, { recursive: true });
    const tmpPath = `${itemPath}.${process.pid}.${Date.now()}.tmp`;
    await fs.promises.writeFile(tmpPath, JSON.stringify(record, null, 2), 'utf8');
    await fs.promises.rename(tmpPath, itemPath);
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      status: 'saved',
      id: rawId,
      name,
      updatedAt: nowIso,
      recipeFile: `models/custom/items/${rawId}.krecipe.json`,
    });
  } catch (_err) {
    res.status(500).json({ error: 'Failed to save custom item recipe.' });
  }
});

app.delete('/api/forge/items/:id', requireDevStudioWriteAccess, async (req, res) => {
  const slug = String(req.params.id || '').trim().toLowerCase();
  const itemPath = resolveCustomItemPath(slug, '.krecipe.json');
  if (!itemPath) {
    return res.status(400).json({ error: 'Invalid item ID format.' });
  }
  try {
    if (!fs.existsSync(itemPath)) {
      return res.status(404).json({ error: 'Item recipe not found.' });
    }
    await fs.promises.unlink(itemPath);
    res.setHeader('Cache-Control', 'no-store');
    res.json({ status: 'deleted', id: slug });
  } catch (_err) {
    res.status(500).json({ error: 'Failed to delete custom item recipe.' });
  }
});

// ---------------------------------------------------------------------------
// Unified Sandbox Draft Persistence: /api/kmap and /api/cinematics
// Strictly confined inside pipeline/ with slug validation & atomic writes.
// ---------------------------------------------------------------------------
const KMAP_DRAFTS_DIR = path.resolve(ROOT_DIR, 'pipeline', 'kmap_drafts');
const KMAP_SLUG_RE = /^[a-z0-9][a-z0-9_-]{0,63}$/;
const CINEMATICS_DRAFT_PATH = path.resolve(ROOT_DIR, 'pipeline', 'cinematics_draft.json');
const CINEMATICS_CANON_PATH = path.resolve(ROOT_DIR, 'public', 'assets', 'cinematics', 'cinematics_manifest.json');
const draftJsonParser = express.json({ limit: '2mb' });

app.get('/api/kmap', requireDevToolsAccess, async (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    if (!fs.existsSync(KMAP_DRAFTS_DIR)) return res.json({ kmaps: [] });
    const files = (await fs.promises.readdir(KMAP_DRAFTS_DIR)).filter((f) => f.endsWith('.kmap.json'));
    const kmaps = files.map((f) => f.replace(/\.kmap\.json$/, '')).sort();
    return res.json({ kmaps });
  } catch {
    return res.status(500).json({ error: 'Failed to list .kmap drafts.' });
  }
});

app.get('/api/kmap/:id', requireDevToolsAccess, async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const slug = String(req.params.id || '').trim().toLowerCase();
  if (!KMAP_SLUG_RE.test(slug)) return res.status(400).json({ error: 'Invalid .kmap ID format.' });
  const target = path.resolve(KMAP_DRAFTS_DIR, `${slug}.kmap.json`);
  if (!isPathInsideDir(target, KMAP_DRAFTS_DIR)) return res.status(400).json({ error: 'Invalid .kmap path.' });
  try {
    if (!fs.existsSync(target)) return res.status(404).json({ error: '.kmap draft not found.' });
    const raw = await fs.promises.readFile(target, 'utf8');
    return res.json({ id: slug, kmap: JSON.parse(raw) });
  } catch {
    return res.status(500).json({ error: 'Failed to read .kmap draft.' });
  }
});

app.post('/api/kmap', requireDevStudioWriteAccess, draftJsonParser, async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const slug = String(req.body?.id || '').trim().toLowerCase();
  const kmap = req.body?.kmap;
  if (!KMAP_SLUG_RE.test(slug) || !kmap || typeof kmap !== 'object') {
    return res.status(400).json({ error: 'Valid id and kmap object required.' });
  }
  const target = path.resolve(KMAP_DRAFTS_DIR, `${slug}.kmap.json`);
  if (!isPathInsideDir(target, KMAP_DRAFTS_DIR)) return res.status(400).json({ error: 'Invalid .kmap path.' });
  try {
    await fs.promises.mkdir(KMAP_DRAFTS_DIR, { recursive: true });
    await enqueueAtomicFileWrite(target, JSON.stringify({ ...kmap, id: slug, savedAt: new Date().toISOString() }, null, 2));
    return res.json({ status: 'saved', id: slug });
  } catch {
    return res.status(500).json({ error: 'Failed to persist .kmap draft.' });
  }
});

app.get('/api/cinematics', requireDevToolsAccess, async (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    const canonical = fs.existsSync(CINEMATICS_CANON_PATH)
      ? JSON.parse(await fs.promises.readFile(CINEMATICS_CANON_PATH, 'utf8'))
      : null;
    const draft = fs.existsSync(CINEMATICS_DRAFT_PATH)
      ? JSON.parse(await fs.promises.readFile(CINEMATICS_DRAFT_PATH, 'utf8'))
      : null;
    return res.json({ canonical, draft });
  } catch {
    return res.status(500).json({ error: 'Failed to load cinematics manifest.' });
  }
});

app.post('/api/cinematics', requireDevStudioWriteAccess, draftJsonParser, async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const manifest = req.body?.manifest;
  if (!manifest || typeof manifest !== 'object' || !Array.isArray(manifest.slots)) {
    return res.status(400).json({ error: 'Valid cinematics manifest object with slots[] required.' });
  }
  try {
    await fs.promises.mkdir(path.dirname(CINEMATICS_DRAFT_PATH), { recursive: true });
    await enqueueAtomicFileWrite(
      CINEMATICS_DRAFT_PATH,
      JSON.stringify({ ...manifest, draftSavedAt: new Date().toISOString() }, null, 2)
    );
    return res.json({ status: 'saved_draft', path: 'pipeline/cinematics_draft.json' });
  } catch {
    return res.status(500).json({ error: 'Failed to save cinematics draft.' });
  }
});

// ---------------------------------------------------------------------------
// KIZUNA Mod Archive Persistence — models/custom/mods/<modId>.kwad.json
// Strictly confined inside models/custom/mods/ with allowlist slug validation.
// ---------------------------------------------------------------------------
const CUSTOM_MODS_DIR = path.resolve(ROOT_DIR, 'models', 'custom', 'mods');
const MOD_SLUG_RE = /^[a-z0-9][a-z0-9_-]{0,63}$/;

function resolveCustomModPath(modId) {
  const slug = String(modId || '').trim().toLowerCase();
  if (!MOD_SLUG_RE.test(slug)) return null;
  const resolved = path.resolve(CUSTOM_MODS_DIR, `${slug}.kwad.json`);
  if (!isPathInsideDir(resolved, CUSTOM_MODS_DIR)) return null;
  return { slug, resolved };
}

app.get('/api/forge/mods', requireDevToolsAccess, async (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    if (!fs.existsSync(CUSTOM_MODS_DIR)) return res.json({ mods: [] });
    const files = (await fs.promises.readdir(CUSTOM_MODS_DIR)).filter((f) => f.endsWith('.kwad.json'));
    const mods = [];
    for (const f of files) {
      const full = path.resolve(CUSTOM_MODS_DIR, f);
      if (!isPathInsideDir(full, CUSTOM_MODS_DIR)) continue;
      try {
        const parsed = JSON.parse(await fs.promises.readFile(full, 'utf8'));
        mods.push({
          id: parsed?.manifest?.id || f.replace(/\.kwad\.json$/, ''),
          name: parsed?.manifest?.name || f,
          author: parsed?.manifest?.author || 'Creator',
          version: parsed?.manifest?.version || '1.0.0',
          bakePitchDeg: parsed?.manifest?.bakePitchDeg || 38,
          payloadSha256: parsed?.integrity?.payloadSha256 || '',
          file: `models/custom/mods/${f}`,
        });
      } catch (_err) { /* ignore malformed file */ }
    }
    return res.json({ mods });
  } catch (_err) {
    return res.status(500).json({ error: 'Failed to list custom mod archives.' });
  }
});

app.get('/api/forge/mods/:id', requireDevToolsAccess, async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const target = resolveCustomModPath(req.params.id);
  if (!target) return res.status(400).json({ error: 'Invalid mod ID format.' });
  if (!fs.existsSync(target.resolved)) return res.status(404).json({ error: 'Mod archive not found.' });
  try {
    const raw = await fs.promises.readFile(target.resolved, 'utf8');
    return res.json(JSON.parse(raw));
  } catch (_err) {
    return res.status(500).json({ error: 'Failed to read custom mod archive.' });
  }
});

app.post('/api/forge/mods', requireDevStudioWriteAccess, forgeJsonParser, async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : null;
  if (!body || body.schema !== 'KIZUNA_KWAD_V1' || !body.manifest?.id) {
    return res.status(400).json({ error: 'Expected a valid KIZUNA_KWAD_V1 mod archive.' });
  }
  const target = resolveCustomModPath(body.manifest.id);
  if (!target) {
    return res.status(400).json({ error: 'Mod manifest.id must match ^[a-z0-9][a-z0-9_-]{0,63}$.' });
  }
  try {
    await fs.promises.mkdir(CUSTOM_MODS_DIR, { recursive: true });
    const tmpPath = `${target.resolved}.${process.pid}.${Date.now()}.tmp`;
    await fs.promises.writeFile(tmpPath, JSON.stringify(body, null, 2), 'utf8');
    await fs.promises.rename(tmpPath, target.resolved);
    return res.json({
      status: 'saved',
      id: target.slug,
      file: `models/custom/mods/${target.slug}.kwad.json`,
      payloadSha256: body.integrity?.payloadSha256 || '',
    });
  } catch (_err) {
    return res.status(500).json({ error: 'Failed to save custom mod archive.' });
  }
});

app.delete('/api/forge/mods/:id', requireDevStudioWriteAccess, async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const target = resolveCustomModPath(req.params.id);
  if (!target) return res.status(400).json({ error: 'Invalid mod ID format.' });
  if (!fs.existsSync(target.resolved)) return res.status(404).json({ error: 'Mod archive not found.' });
  try {
    await fs.promises.unlink(target.resolved);
    return res.json({ status: 'deleted', id: target.slug });
  } catch (_err) {
    return res.status(500).json({ error: 'Failed to delete custom mod archive.' });
  }
});

// ---------------------------------------------------------------------------
// KIZUNA Authoritative Cooperative PvE Session API
// Strictly PvE; server enforces progression attack unlocks & 2-appearance cap.
// ---------------------------------------------------------------------------
const coopSessionManager = new CoopPveSessionManager();
const lanHub = new LanMultiplayerHub(coopSessionManager, { rootDir: ROOT_DIR });
const coopJsonParser = express.json({ limit: '64kb' });

app.get('/api/lan/info', (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  return res.json({
    protocolVersion: LAN_PROTOCOL_VERSION,
    appVersion: LAN_APP_VERSION,
    packManifestHash: lanHub.packManifestHash,
    wsPath: '/ws/lan',
    lanUrls: getLanAddresses(PORT),
    activeRooms: lanHub.getRoomCount(),
  });
});

function extractBearerToken(req) {
  const auth = String(req.headers?.authorization || '');
  if (!auth.startsWith('Bearer ')) return '';
  return auth.slice(7).trim();
}

function extractCoopHostSecret(req) {
  const headerSecret = String(req.headers?.['x-host-secret'] || '').trim();
  if (headerSecret) return headerSecret;
  const bodySecret = String(req.body?.hostSecret || '').trim();
  if (bodySecret) return bodySecret;
  return extractBearerToken(req);
}

function sendCoopError(res, err) {
  const status = Number(err?.statusCode) || 400;
  res.setHeader('Cache-Control', 'no-store');
  return res.status(status).json({
    error: err?.message || 'Co-op PvE request rejected.',
    code: err?.code || 'COOP_ERROR',
  });
}

app.post('/api/coop/sessions', coopJsonParser, (req, res) => {
  try {
    res.setHeader('Cache-Control', 'no-store');
    const created = coopSessionManager.createSession(req.body || {});
    return res.status(201).json(created);
  } catch (err) {
    return sendCoopError(res, err);
  }
});

app.post('/api/coop/sessions/:id/join', coopJsonParser, (req, res) => {
  try {
    res.setHeader('Cache-Control', 'no-store');
    const joined = coopSessionManager.joinSession(req.params.id, req.body || {});
    return res.json(joined);
  } catch (err) {
    return sendCoopError(res, err);
  }
});

app.get('/api/coop/sessions/:id', (req, res) => {
  try {
    res.setHeader('Cache-Control', 'no-store');
    const state = coopSessionManager.getSessionState(req.params.id, extractBearerToken(req));
    return res.json(state);
  } catch (err) {
    return sendCoopError(res, err);
  }
});

app.post('/api/coop/sessions/:id/encounter', coopJsonParser, (req, res) => {
  try {
    res.setHeader('Cache-Control', 'no-store');
    const updated = coopSessionManager.commitNextEncounter(
      req.params.id,
      extractCoopHostSecret(req),
      req.body || {},
      { requireExplicitHostSecret: true },
    );
    return res.json(updated);
  } catch (err) {
    return sendCoopError(res, err);
  }
});

app.post('/api/coop/sessions/:id/attack', coopJsonParser, (req, res) => {
  try {
    res.setHeader('Cache-Control', 'no-store');
    const event = coopSessionManager.selectAuthoritativeBossAttack(req.params.id, extractBearerToken(req), req.body || {});
    return res.json(event);
  } catch (err) {
    return sendCoopError(res, err);
  }
});

app.post('/api/coop/sessions/:id/ngplus', coopJsonParser, (req, res) => {
  try {
    res.setHeader('Cache-Control', 'no-store');
    const updated = coopSessionManager.startNewNgPlusCycle(
      req.params.id,
      extractCoopHostSecret(req),
      req.body || {},
      { requireExplicitHostSecret: true },
    );
    return res.json(updated);
  } catch (err) {
    return sendCoopError(res, err);
  }
});

app.get('/api/coop/sessions/:id/events', (req, res) => {
  try {
    const token = extractBearerToken(req);
    const initial = coopSessionManager.getSessionState(req.params.id, token);
    if (String(req.query?.mode || '').toLowerCase() === 'poll') {
      res.setHeader('Cache-Control', 'no-store');
      const since = Number(req.query?.since) || 0;
      const poll = coopSessionManager.getRecentEvents(req.params.id, token, since);
      return res.json({ ok: true, ...poll, session: initial });
    }
    res.setHeader('Content-Type', 'text/event-stream; charset=UTF-8');
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();
    res.write(`event: snapshot\ndata: ${JSON.stringify(initial)}\n\n`);

    const unsubscribe = coopSessionManager.subscribe(req.params.id, token, (ev) => {
      res.write(`event: ${ev.type}\ndata: ${JSON.stringify(ev.payload)}\n\n`);
    });
    const ping = setInterval(() => {
      res.write(': ping\n\n');
    }, 20000);
    req.on('close', () => {
      clearInterval(ping);
      unsubscribe();
    });
  } catch (err) {
    return sendCoopError(res, err);
  }
});

app.get('/api/firebase-config', async (_req, res) => {
  try {
    const raw = await fs.promises.readFile(path.join(ROOT_DIR, 'firebase-applet-config.json'), 'utf8');
    const cfg = JSON.parse(raw);
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      projectId: cfg.projectId,
      appId: cfg.appId,
      apiKey: cfg.apiKey,
      authDomain: cfg.authDomain,
      firestoreDatabaseId: cfg.firestoreDatabaseId || '',
      storageBucket: cfg.storageBucket,
      messagingSenderId: cfg.messagingSenderId,
      measurementId: cfg.measurementId || '',
      oAuthClientId: cfg.oAuthClientId || '',
    });
  } catch (_err) {
    res.status(500).json({ error: 'Firebase configuration is unavailable.' });
  }
});

async function walkWorkspaceFiles(dir, acc = []) {
  const entries = await fs.promises.readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    const name = entry.name;
    if (name === 'node_modules' || name === '.git' || name.startsWith('.env')) continue;
    const full = path.join(dir, name);
    if (entry.isDirectory()) {
      await walkWorkspaceFiles(full, acc);
    } else if (entry.isFile()) {
      const rel = path.relative(ROOT_DIR, full).replace(/\\/g, '/');
      acc.push(rel);
    }
  }
  return acc;
}

app.get('/api/workspace/files', requireDevToolsAccess, async (_req, res) => {
  try {
    const files = await walkWorkspaceFiles(ROOT_DIR);
    res.setHeader('Cache-Control', 'no-store');
    res.json({ files });
  } catch (err) {
    res.status(500).json({ error: err?.message || 'Failed to list workspace files.' });
  }
});

app.post(
  '/api/workspace/write-file',
  requireDevStudioWriteAccess,
  express.raw({ type: 'application/octet-stream', limit: '50mb' }),
  async (req, res) => {
    const relPath = typeof req.query?.path === 'string' ? req.query.path : '';
    const safeTarget = safeResolveWorkspacePath(relPath);
    if (!safeTarget) {
      return res.status(400).json({ error: 'Invalid or protected target path.' });
    }

    try {
      const buffer = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
      const writeResult = await enqueueAtomicFileWrite(safeTarget.resolved, buffer, {
        baseDir: ROOT_DIR,
        skipIfExists: true,
      });
      if (writeResult.status === 'skipped') {
        return res.json({ status: 'skipped', relativePath: safeTarget.normalized });
      }
      res.json({ status: 'written', relativePath: safeTarget.normalized, bytes: writeResult.bytes });
    } catch (err) {
      res.status(500).json({ error: err?.message || 'Failed to write file.' });
    }
  },
);

app.post(
  '/api/workspace/write-chunk',
  requireDevStudioWriteAccess,
  express.raw({ type: 'application/octet-stream', limit: '16mb' }),
  async (req, res) => {
    const relPath = typeof req.query?.path === 'string' ? req.query.path : '';
    const offsetRaw = Number(req.query?.offset ?? 0);
    const offset = Number.isFinite(offsetRaw) && offsetRaw >= 0 ? Math.floor(offsetRaw) : -1;
    const safeTarget = safeResolveWorkspacePath(relPath);
    if (!safeTarget || !safeTarget.normalized.startsWith('tmp_video_refs/') || offset < 0) {
      return res.status(400).json({ error: 'Invalid chunk target path (restricted to tmp_video_refs/).' });
    }
    try {
      const buffer = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
      await enqueueAtomicChunkWrite(safeTarget.resolved, buffer, offset, { baseDir: ROOT_DIR });
      res.json({ status: 'chunk_written', relativePath: safeTarget.normalized, offset, bytes: buffer.length });
    } catch (err) {
      res.status(500).json({ error: err?.message || 'Failed to write file chunk.' });
    }
  },
);

const VIDEO_PULL_DIR = '/tmp/kizuna_video_refs';
const VIDEO_FRAMES_DIR = path.join(ROOT_DIR, 'tmp_video_refs', 'frames');
const DRIVE_ID_RE = /^[a-zA-Z0-9_-]{10,120}$/;
const VIDEO_PULL_EXT_RE = /\.(mp4|webm|mov|mkv|m4v)$/i;

function sanitizeVideoFilename(rawName) {
  const base = path.basename(String(rawName || '').trim());
  const cleaned = base.replace(/[^a-zA-Z0-9._-]/g, '_').replace(/_+/g, '_');
  if (!cleaned || cleaned.startsWith('.') || !VIDEO_PULL_EXT_RE.test(cleaned)) return null;
  return cleaned.slice(0, 140);
}

function runFfmpegExtractFrames(videoPath, safeSlug, outDir) {
  return new Promise((resolve) => {
    const outPattern = path.join(outDir, `${safeSlug}_%02d.jpg`);
    // Extract ~6 evenly-spaced reference frames across the first 4 minutes (fast, small ~80KB JPEGs)
    execFile(
      'ffmpeg',
      ['-y', '-hide_banner', '-loglevel', 'error', '-i', videoPath, '-vf', 'fps=1/30,scale=960:-1', '-frames:v', '8', '-q:v', '4', outPattern],
      { timeout: 60000 },
      (err) => {
        if (err) return resolve({ ok: false, error: err.message });
        try {
          const files = fs.readdirSync(outDir).filter((f) => f.startsWith(`${safeSlug}_`) && f.endsWith('.jpg')).sort();
          resolve({ ok: true, frames: files.map((f) => `tmp_video_refs/frames/${f}`) });
        } catch (e) {
          resolve({ ok: false, error: e.message });
        }
      },
    );
  });
}

let _videoPullJob = {
  running: false,
  startedAt: 0,
  finishedAt: 0,
  total: 0,
  downloaded: 0,
  skipped: 0,
  failed: 0,
  totalFrames: 0,
  currentFile: '',
  currentBytes: 0,
  currentTotalBytes: 0,
  results: [],
  lastError: '',
};

async function runBackgroundVideoPull(authHeader, items) {
  await fs.promises.mkdir(VIDEO_PULL_DIR, { recursive: true });
  await fs.promises.mkdir(VIDEO_FRAMES_DIR, { recursive: true });

  for (const item of items) {
    const id = String(item?.id || '').trim();
    const safeName = sanitizeVideoFilename(item?.name);
    const expectedSize = Number(item?.size || 0);
    if (!DRIVE_ID_RE.test(id) || !safeName) {
      _videoPullJob.results.push({ name: String(item?.name || ''), status: 'failed', error: 'Invalid Drive ID or video filename.' });
      _videoPullJob.failed++;
      continue;
    }

    const destPath = path.join(VIDEO_PULL_DIR, safeName);
    const slug = safeName.replace(VIDEO_PULL_EXT_RE, '').slice(0, 64);
    _videoPullJob.currentFile = safeName;
    _videoPullJob.currentBytes = 0;
    _videoPullJob.currentTotalBytes = expectedSize;

    try {
      let alreadyHave = false;
      try {
        const st = await fs.promises.stat(destPath);
        if (st.size > 1024 * 1024 && (expectedSize <= 0 || Math.abs(st.size - expectedSize) < 4096)) {
          alreadyHave = true;
        }
      } catch (_) {}

      let bytes = 0;
      if (!alreadyHave) {
        const driveUrl = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(id)}?alt=media&supportsAllDrives=true`;
        const driveRes = await fetch(driveUrl, { headers: { Authorization: authHeader } });
        if (!driveRes.ok || !driveRes.body) {
          const errText = await driveRes.text().catch(() => '');
          throw new Error(`Drive HTTP ${driveRes.status}: ${errText.slice(0, 140)}`);
        }
        const ws = fs.createWriteStream(destPath);
        const nodeStream = Readable.fromWeb(driveRes.body);
        nodeStream.on('data', (chunk) => {
          _videoPullJob.currentBytes += chunk.length;
        });
        await pipeline(nodeStream, ws);
        const st = await fs.promises.stat(destPath);
        bytes = st.size;
      } else {
        const st = await fs.promises.stat(destPath);
        bytes = st.size;
      }

      const frameRes = await runFfmpegExtractFrames(destPath, slug, VIDEO_FRAMES_DIR);
      const frames = frameRes.ok ? frameRes.frames : [];
      _videoPullJob.totalFrames += frames.length;
      if (alreadyHave) _videoPullJob.skipped++;
      else _videoPullJob.downloaded++;
      _videoPullJob.results.push({
        name: safeName,
        status: alreadyHave ? 'skipped' : 'downloaded',
        bytes,
        vmPath: destPath,
        frames,
        frameError: frameRes.ok ? '' : (frameRes.error || ''),
      });
    } catch (err) {
      try { await fs.promises.unlink(destPath); } catch (_) {}
      const msg = err?.message || 'Download failed.';
      _videoPullJob.failed++;
      _videoPullJob.lastError = msg;
      _videoPullJob.results.push({ name: safeName, status: 'failed', error: msg });
    }
  }

  _videoPullJob.currentFile = '';
  _videoPullJob.running = false;
  _videoPullJob.finishedAt = Date.now();
}

app.get('/api/drive/pull-status', requireDevToolsAccess, (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.json(_videoPullJob);
});

app.post(
  '/api/drive/pull-videos',
  requireDevToolsAccess,
  express.json({ limit: '1mb' }),
  async (req, res) => {
    const authHeader = String(req.headers?.authorization || '');
    if (!authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Missing Google Drive access token.' });
    }
    const items = Array.isArray(req.body?.files) ? req.body.files.slice(0, 12) : [];
    if (items.length === 0) {
      return res.status(400).json({ error: 'No video files provided.' });
    }
    if (_videoPullJob.running) {
      return res.status(202).json({ accepted: true, alreadyRunning: true, job: _videoPullJob });
    }

    _videoPullJob = {
      running: true,
      startedAt: Date.now(),
      finishedAt: 0,
      total: items.length,
      downloaded: 0,
      skipped: 0,
      failed: 0,
      totalFrames: 0,
      currentFile: items[0]?.name || '',
      currentBytes: 0,
      currentTotalBytes: Number(items[0]?.size || 0),
      results: [],
      lastError: '',
    };

    // Run async in background so reverse proxy returns 202 immediately (zero 503 timeouts!)
    runBackgroundVideoPull(authHeader, items).catch((err) => {
      _videoPullJob.running = false;
      _videoPullJob.finishedAt = Date.now();
      _videoPullJob.lastError = err?.message || 'Background pull crashed.';
    });

    res.status(202).json({ accepted: true, job: _videoPullJob });
  },
);

app.get('/api/drive/backup-preview', requireDevToolsAccess, async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const includeVideos = String(req.query?.includeVideos || '') === '1' || String(req.query?.includeVideos || '').toLowerCase() === 'true';
  const changedOnly = String(req.query?.changedOnly || '') === '1' || String(req.query?.changedOnly || '').toLowerCase() === 'true';
  try {
    const { getBackupPreview } = await getDriveBackupServiceModule();
    const preview = await getBackupPreview(includeVideos, { changedOnly });
    res.json(preview);
  } catch (err) {
    res.status(err?.statusCode || 500).json({ error: err?.message || 'Failed to scan workspace files.' });
  }
});

app.post(
  '/api/drive/backup-save-baseline',
  requireDevToolsAccess,
  express.json({ limit: '64kb' }),
  async (req, res) => {
    const includeVideos = Boolean(req.body?.includeVideos);
    const note = typeof req.body?.note === 'string' ? req.body.note.slice(0, 140) : 'Saved from /drive-backup';
    try {
      const { saveSyncBaseline } = await getDriveBackupServiceModule();
      const result = await saveSyncBaseline({ includeVideos, note });
      res.json(result);
    } catch (err) {
      res.status(err?.statusCode || 500).json({ error: err?.message || 'Failed to save sync baseline.' });
    }
  },
);

app.get('/api/drive/backup-status', requireDevToolsAccess, async (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    const { getBackupJobStatus } = await getDriveBackupServiceModule();
    res.json(getBackupJobStatus());
  } catch (err) {
    res.status(err?.statusCode || 500).json({ error: err?.message || 'Failed to load backup status.' });
  }
});

app.post(
  '/api/drive/backup-everything',
  requireDevToolsAccess,
  express.json({ limit: '1mb' }),
  async (req, res) => {
    const authHeader = String(req.headers?.authorization || '');
    if (!authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Missing Google Drive access token.' });
    }
    const folderName = req.body?.folderName;
    const includeVideos = Boolean(req.body?.includeVideos);
    const changedOnly = Boolean(req.body?.changedOnly);

    try {
      const { startBackupJob } = await getDriveBackupServiceModule();
      const result = await startBackupJob({ authHeader, folderName, includeVideos, changedOnly });
      res.status(202).json(result);
    } catch (err) {
      res.status(err?.statusCode || 500).json({ error: err?.message || 'Failed to start backup job.' });
    }
  },
);

app.get('/api/download-backup-zip', requireDevToolsAccess, (req, res) => {
  const includeVideos = String(req.query?.includeVideos || '') === '1' || String(req.query?.includeVideos || '').toLowerCase() === 'true';
  const changedOnly = String(req.query?.changedOnly || '') === '1' || String(req.query?.changedOnly || '').toLowerCase() === 'true';
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 16);
  const fileName = `${changedOnly ? 'KIZUNA_GITHUB_CHANGES' : 'KIZUNA_GITHUB_UPDATE'}_${timestamp}.zip`;
  const scriptPath = path.resolve(ROOT_DIR, 'scripts', 'tools', 'create_backup_zip.py');
  const args = [scriptPath, '--root', ROOT_DIR, '--stream'];
  if (includeVideos) args.push('--include-videos');
  if (changedOnly) args.push('--changed-only');

  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Type', 'application/zip');
  res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);

  const pyProc = spawn('python3', args, { cwd: ROOT_DIR, stdio: ['ignore', 'pipe', 'pipe'] });
  pyProc.stdout.pipe(res);

  pyProc.on('error', () => {
    if (!res.headersSent) {
      res.status(500).json({ error: 'Failed to start zip stream.' });
    } else {
      res.end();
    }
  });

  req.on('close', () => {
    if (!pyProc.killed) {
      try { pyProc.kill('SIGTERM'); } catch (_) {}
    }
  });
});

const exportCacheStaticOpts = {
  index: false,
  etag: true,
  lastModified: true,
  maxAge: '1h',
};

const noStoreStaticOpts = {
  index: false,
  etag: false,
  lastModified: false,
  setHeaders(res) {
    res.setHeader('Cache-Control', 'no-store');
  },
};

// Fast native Brotli/Gzip streaming for large ASCII JSON exports & pipeline manifests
function createGzipJsonMiddleware(dirs, cacheControl) {
  return (req, res, next) => {
    if (req.method !== 'GET') return next();
    const ae = String(req.headers['accept-encoding'] || '');
    const acceptsBr = ae.includes('br');
    const acceptsGz = ae.includes('gzip');
    if (!acceptsBr && !acceptsGz) return next();
    const rel = String(req.path || '').replace(/^\/+/, '');
    if (!rel.endsWith('.json') || rel.includes('..') || rel.includes('\0')) return next();

    let foundPath = null;
    for (const dir of dirs) {
      const candidate = path.resolve(dir, rel);
      if (isPathInsideDir(candidate, dir) && fs.existsSync(candidate)) {
        foundPath = candidate;
        break;
      }
    }
    if (!foundPath) return next();

    try {
      const stat = fs.statSync(foundPath);
      if (!stat.isFile()) return next();
      res.setHeader('Vary', 'Accept-Encoding');
      res.setHeader('Cache-Control', cacheControl);
      const brSidecar = `${foundPath}.br`;
      if (acceptsBr && fs.existsSync(brSidecar)) {
        const brStat = fs.statSync(brSidecar);
        if (brStat.isFile() && brStat.mtimeMs >= stat.mtimeMs) {
          const etag = `W/"${stat.size.toString(16)}-${Math.floor(stat.mtimeMs).toString(16)}-br"`;
          res.setHeader('ETag', etag);
          if (req.headers['if-none-match'] === etag && cacheControl !== 'no-store') {
            return res.status(304).end();
          }
          res.setHeader('Content-Type', 'application/json; charset=UTF-8');
          res.setHeader('Content-Encoding', 'br');
          res.setHeader('Content-Length', String(brStat.size));
          const brStream = fs.createReadStream(brSidecar);
          brStream.on('error', () => { if (!res.headersSent) res.status(500).end(); else res.end(); });
          return brStream.pipe(res);
        }
      }
      if (!acceptsGz) return next();
      const etag = `W/"${stat.size.toString(16)}-${Math.floor(stat.mtimeMs).toString(16)}-gz"`;
      res.setHeader('ETag', etag);
      if (req.headers['if-none-match'] === etag && cacheControl !== 'no-store') {
        return res.status(304).end();
      }
      res.setHeader('Content-Type', 'application/json; charset=UTF-8');
      res.setHeader('Content-Encoding', 'gzip');
      const gzSidecar = `${foundPath}.gz`;
      if (fs.existsSync(gzSidecar)) {
        const gzStat = fs.statSync(gzSidecar);
        if (gzStat.isFile() && gzStat.mtimeMs >= stat.mtimeMs) {
          res.setHeader('Content-Length', String(gzStat.size));
          const gzStream = fs.createReadStream(gzSidecar);
          gzStream.on('error', () => { if (!res.headersSent) res.status(500).end(); else res.end(); });
          return gzStream.pipe(res);
        }
      }
      const rs = fs.createReadStream(foundPath);
      const gz = zlib.createGzip({ level: 5 });
      rs.on('error', () => { if (!res.headersSent) res.status(500).end(); else res.end(); });
      gz.on('error', () => { if (!res.headersSent) res.status(500).end(); else res.end(); });
      rs.pipe(gz).pipe(res);
    } catch (_err) {
      return next();
    }
  };
}

app.use('/models/pack', createGzipJsonMiddleware(
  [path.join(ROOT_DIR, 'models', 'pack')],
  'public, max-age=3600'
));
app.use('/models/export', createGzipJsonMiddleware(
  [path.join(ROOT_DIR, 'models', 'export'), path.join(ROOT_DIR, 'kizuna-2-handoff', 'models', 'export')],
  'public, max-age=3600'
));
app.use('/pipeline', createGzipJsonMiddleware(
  [path.join(ROOT_DIR, 'pipeline'), path.join(ROOT_DIR, 'kizuna-2-handoff', 'pipeline')],
  'no-store'
));

app.use('/models/pack', express.static(path.join(ROOT_DIR, 'models', 'pack'), exportCacheStaticOpts));
app.use('/models/baked', express.static(path.join(ROOT_DIR, 'models', 'baked'), exportCacheStaticOpts));
app.use('/models/glb', express.static(GLB_MODELS_DIR, noStoreStaticOpts));
app.use('/models/custom/candidates', requireDevToolsAccess, express.static(path.join(ROOT_DIR, 'models', 'custom', 'candidates'), noStoreStaticOpts));
app.use('/models/export', express.static(path.join(ROOT_DIR, 'models', 'export'), exportCacheStaticOpts));
app.use('/models/export', express.static(path.join(ROOT_DIR, 'kizuna-2-handoff', 'models', 'export'), exportCacheStaticOpts));
app.get(/^\/models\/export\/(.+\.json)$/, requireDevToolsAccess, (req, res) => {
  const rel = String(req.params[0] || '');
  if (!rel || rel.includes('..') || rel.includes('\\') || rel.includes('\0')) {
    return res.status(400).json({ error: 'Invalid legacy export path.' });
  }
  res.setHeader('Cache-Control', 'no-store');
  return res.status(200).json({
    compat: true,
    deprecated: true,
    legacyPath: `/models/export/${rel}`,
    activeRuntimeSource: 'models/pack/*.kpack.json',
    notice: 'Legacy models/export JSON pruned post-kpack migration; active runtime uses models/pack/*.kpack.json.',
  });
});

const RETIRED_YELLOW_PREVIEW_ROUTES = new Set([
  '/ROSTER_REVIEW.html',
  '/FROST_ATTACK_SANDBOX.html',
  '/FROST_PROJECTILE_SANDBOX.html',
  '/FROST_PLAYABLE_25D_SANDBOX.html',
  '/FROST_CAUSAL_ANIMATION_SANDBOX.html',
  '/KIZUNA_CREATOR_REVIEW_HUB.html',
  '/ENERGY_LIGHTING_CALIBRATION_REVIEW.html',
  '/NINETEEN_BOSS_COMPLETENESS_REVIEW.html',
]);

const BLOCKED_STATIC_FILES = new Set([
  '/server.js',
  '/server.ts',
  '/package.json',
  '/package-lock.json',
  '/firestore.rules',
  '/firestore.rules.test.ts',
  '/.gitignore',
]);

app.use((req, res, next) => {
  const reqPath = String(req.path || '');
  const lowerPath = reqPath.toLowerCase();
  if (
    BLOCKED_STATIC_FILES.has(lowerPath) ||
    lowerPath.startsWith('/.env') ||
    lowerPath.startsWith('/.git') ||
    lowerPath.startsWith('/.aistudio') ||
    lowerPath.startsWith('/tests/') ||
    lowerPath.startsWith('/scripts/')
  ) {
    return res.status(403).json({ error: 'Access to restricted server file is forbidden.' });
  }
  const baseName = `/${path.posix.basename(reqPath)}`;
  if (RETIRED_YELLOW_PREVIEW_ROUTES.has(baseName)) {
    return res.status(410).json({
      error: 'Legacy preview page retired. Use /kizuna (blue Creator Sandbox) or /play (KIZUNA Game).',
    });
  }
  if (reqPath.startsWith('/kizuna-2-handoff/') && reqPath.endsWith('.html') && reqPath !== '/kizuna-2-handoff/KIZUNA_CREATOR_SANDBOX.html') {
    return res.status(404).json({ error: 'Legacy handoff HTML route is disabled.' });
  }
  next();
});

// Fast mtime-validated in-memory gzip middleware for large JS/MJS/HTML/CSS assets (cuts ~9.7MB Start Screen transfer by >70%)
const _GZIP_STATIC_CACHE = new Map();
const _GZIP_STATIC_MAX_ENTRIES = 96;
const _GZIP_TEXT_MIME = Object.freeze({
  '.js': 'text/javascript; charset=UTF-8',
  '.mjs': 'text/javascript; charset=UTF-8',
  '.html': 'text/html; charset=UTF-8',
  '.css': 'text/css; charset=UTF-8',
  '.svg': 'image/svg+xml; charset=UTF-8',
  '.json': 'application/json; charset=UTF-8',
});

function createGzipTextMiddleware(baseDir, cacheControl = 'no-store') {
  return (req, res, next) => {
    if (req.method !== 'GET') return next();
    const ae = String(req.headers['accept-encoding'] || '');
    if (!ae.includes('gzip')) return next();
    const rel = String(req.path || '').replace(/^\/+/, '');
    if (!rel || rel.includes('..') || rel.includes('\0')) return next();
    const ext = path.extname(rel).toLowerCase();
    const mime = _GZIP_TEXT_MIME[ext];
    if (!mime) return next();
    const fullPath = path.resolve(baseDir, rel);
    if (!isPathInsideDir(fullPath, baseDir)) return next();
    try {
      const stat = fs.statSync(fullPath);
      if (!stat.isFile() || stat.size < 1024 || stat.size > 4 * 1024 * 1024) return next();
      const cacheKey = `${fullPath}:${stat.size}:${Math.floor(stat.mtimeMs)}`;
      let gzBuf = _GZIP_STATIC_CACHE.get(cacheKey);
      if (!gzBuf) {
        const raw = fs.readFileSync(fullPath);
        gzBuf = zlib.gzipSync(raw, { level: 5 });
        if (_GZIP_STATIC_CACHE.size >= _GZIP_STATIC_MAX_ENTRIES) {
          _GZIP_STATIC_CACHE.delete(_GZIP_STATIC_CACHE.keys().next().value);
        }
        _GZIP_STATIC_CACHE.set(cacheKey, gzBuf);
      }
      const etag = `W/"${stat.size.toString(16)}-${Math.floor(stat.mtimeMs).toString(16)}-gz"`;
      res.setHeader('Vary', 'Accept-Encoding');
      res.setHeader('Cache-Control', cacheControl);
      res.setHeader('ETag', etag);
      if (cacheControl !== 'no-store' && req.headers['if-none-match'] === etag) {
        return res.status(304).end();
      }
      res.setHeader('Content-Type', mime);
      res.setHeader('Content-Encoding', 'gzip');
      res.setHeader('Content-Length', String(gzBuf.length));
      return res.end(gzBuf);
    } catch (_err) {
      return next();
    }
  };
}

const immutableVendorStaticOpts = {
  index: false,
  etag: true,
  lastModified: true,
  maxAge: '1d',
};

app.get('/kizuna-2-handoff/scripts/lib/kizuna_items_db_233.mjs', requireDevToolsAccess, (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  return res.sendFile(path.join(ROOT_DIR, 'src', 'shared', 'kizuna_items_db_233.mjs'));
});
app.use('/vendor', createGzipTextMiddleware(path.join(ROOT_DIR, 'vendor'), 'public, max-age=86400'));
app.use('/vendor', express.static(path.join(ROOT_DIR, 'vendor'), immutableVendorStaticOpts));
app.use('/src/assets/images', express.static(path.join(ROOT_DIR, 'src', 'assets', 'images'), immutableVendorStaticOpts));
app.use('/src', createGzipTextMiddleware(path.join(ROOT_DIR, 'src'), 'no-store'));
app.use('/src', express.static(path.join(ROOT_DIR, 'src'), noStoreStaticOpts));
app.use('/kizuna-2-handoff/scripts/lib', express.static(path.join(ROOT_DIR, 'kizuna-2-handoff', 'scripts', 'lib'), noStoreStaticOpts));
app.use('/kizuna-2-handoff/models/source', express.static(path.join(ROOT_DIR, 'kizuna-2-handoff', 'models', 'source'), noStoreStaticOpts));
app.use('/kizuna-2-handoff/models/export', express.static(path.join(ROOT_DIR, 'kizuna-2-handoff', 'models', 'export'), exportCacheStaticOpts));
app.get(/^\/kizuna-2-handoff\/models\/export\/(.+\.json)$/, requireDevToolsAccess, (req, res) => {
  const rel = String(req.params[0] || '');
  if (!rel || rel.includes('..') || rel.includes('\\') || rel.includes('\0')) {
    return res.status(400).json({ error: 'Invalid legacy export path.' });
  }
  res.setHeader('Cache-Control', 'no-store');
  return res.status(200).json({
    compat: true,
    deprecated: true,
    legacyPath: `/kizuna-2-handoff/models/export/${rel}`,
    activeRuntimeSource: 'models/pack/*.kpack.json',
    notice: 'Legacy models/export JSON pruned post-kpack migration; active runtime uses models/pack/*.kpack.json.',
  });
});
app.use('/kizuna-2-handoff/public', express.static(path.join(ROOT_DIR, 'kizuna-2-handoff', 'public'), noStoreStaticOpts));
app.use('/kizuna-2-handoff/assets', express.static(path.join(ROOT_DIR, 'kizuna-2-handoff', 'assets'), noStoreStaticOpts));
app.use('/kizuna-2-handoff/pipeline', express.static(path.join(ROOT_DIR, 'kizuna-2-handoff', 'pipeline'), noStoreStaticOpts));
const BACKEND_AUDIT_MD_PATH = path.join(ROOT_DIR, 'docs', 'CODEBASE_BACKEND_AUDIT_REPORT.md');
function escapeHtmlForReader(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

app.get(['/CODEBASE_BACKEND_AUDIT_REPORT.md', '/backend-audit.md'], (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
  return res.sendFile(BACKEND_AUDIT_MD_PATH);
});

app.get('/backend-audit', (_req, res) => {
  try {
    const rawMd = fs.readFileSync(BACKEND_AUDIT_MD_PATH, 'utf8');
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    return res.send(`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>KIZUNA — Codebase &amp; Backend Audit Report</title>
<style>
  body { margin: 0; background: #0c111d; color: #e8e2d4; font: 14px/1.6 "JetBrains Mono", Consolas, monospace; }
  header { position: sticky; top: 0; display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 14px 24px; background: #121a2b; border-bottom: 1px solid #d4a938; }
  header h1 { margin: 0; font-size: 15px; letter-spacing: 0.08em; color: #f3d27a; }
  .actions { display: flex; gap: 10px; }
  .btn { padding: 7px 14px; border: 1px solid #d4a938; background: #1c273d; color: #f5e6be; text-decoration: none; font-size: 12px; font-weight: 700; letter-spacing: 0.04em; }
  .btn:hover { background: #293855; }
  main { max-width: 1080px; margin: 0 auto; padding: 28px 24px 64px; }
  pre { margin: 0; white-space: pre-wrap; word-break: break-word; background: #0f1625; border: 1px solid rgba(212,169,56,0.28); padding: 24px; font: 13px/1.58 "JetBrains Mono", Consolas, monospace; color: #ebe6da; }
</style>
</head>
<body>
  <header>
    <h1>KIZUNA — CODEBASE &amp; BACKEND AUDIT REPORT (.MD)</h1>
    <div class="actions">
      <a class="btn" href="/CODEBASE_BACKEND_AUDIT_REPORT.md" target="_blank" rel="noopener">Open Raw .md</a>
      <a class="btn" href="/CODEBASE_BACKEND_AUDIT_REPORT.md" download="CODEBASE_BACKEND_AUDIT_REPORT.md">Download .md</a>
    </div>
  </header>
  <main><pre>${escapeHtmlForReader(rawMd)}</pre></main>
</body>
</html>`);
  } catch {
    return res.status(404).type('text/plain').send('CODEBASE_BACKEND_AUDIT_REPORT.md not found.');
  }
});

app.use('/vendor', createGzipTextMiddleware(path.join(ROOT_DIR, 'public', 'vendor'), 'public, max-age=86400'));
app.use('/vendor', express.static(path.join(ROOT_DIR, 'public', 'vendor'), immutableVendorStaticOpts));
app.use(createGzipTextMiddleware(path.join(ROOT_DIR, 'public'), 'no-store'));
app.use(express.static(path.join(ROOT_DIR, 'public'), noStoreStaticOpts));
app.use(createGzipTextMiddleware(ROOT_DIR, 'no-store'));
app.use(express.static(ROOT_DIR, noStoreStaticOpts));

const server = http.createServer(app);
lanHub.attach(server, '/ws/lan');

if (process.env.KIZUNA_NO_LISTEN !== '1') {
  server.listen(PORT, HOST, () => {
    console.log(`Kizuna server running on http://${HOST}:${PORT} (LAN WS: /ws/lan)`);
  });
}

export { app, server, lanHub };
