import express from 'express';
import http from 'node:http';
import { execFile, execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import zlib from 'node:zlib';
import { CoopPveSessionManager } from './src/game/coop_session_manager.mjs';
import {
  LanMultiplayerHub,
  LAN_PROTOCOL_VERSION,
  LAN_APP_VERSION,
  getLanAddresses,
} from './src/game/lan_multiplayer_server.mjs';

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
    "connect-src 'self' ws: wss: https://*.googleapis.com https://*.firebaseio.com https://*.firebaseapp.com https://securetoken.googleapis.com https://identitytoolkit.googleapis.com; " +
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
  if (!resolved.startsWith(ROOT_DIR + path.sep)) {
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
  const fixture = String(req.query?.fixture || '').trim();
  const wantsDevView = view === 'sandbox' || view === 'forge' || view === 'review' || Boolean(fixture);
  if (wantsDevView && !isDevelopmentToolsEnabled()) {
    return res.status(403).json({
      error: 'Developer tools are disabled in production.',
      code: 'DEV_TOOLS_DISABLED_IN_PRODUCTION',
    });
  }
  if (view === 'sandbox' || fixture) {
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

app.get(['/kizuna', '/sandbox', '/KIZUNA_CREATOR_SANDBOX.html'], requireDevToolsAccess, (_req, res) => {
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
// KIZUNA Character Forge v3 — Project-File Character Library & 25-Boss Queue
// Strictly confined inside models/custom/ with allowlist slug validation.
// ---------------------------------------------------------------------------
const CUSTOM_MODELS_DIR = path.resolve(ROOT_DIR, 'models', 'custom');
const FORGE_SLUG_RE = /^[a-z0-9][a-z0-9_-]{1,63}$/;
const ALLOWED_ENTITY_CLASSES = new Set(['BOSS', 'MINI_BOSS', 'MOB', 'NPC']);
const forgeJsonParser = express.json({ limit: '12mb' });

function resolveCustomModelPath(slug, suffix) {
  if (typeof slug !== 'string' || !FORGE_SLUG_RE.test(slug)) return null;
  if (suffix !== '.recipe.json' && suffix !== '.pack.json') return null;
  const resolved = path.resolve(CUSTOM_MODELS_DIR, `${slug}${suffix}`);
  if (!resolved.startsWith(CUSTOM_MODELS_DIR + path.sep)) return null;
  return resolved;
}

function sanitizeCharacterName(raw) {
  if (typeof raw !== 'string') return '';
  return raw.replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 72);
}

app.get('/api/pipeline/queue', requireDevToolsAccess, async (_req, res) => {
  try {
    const queuePath = path.resolve(ROOT_DIR, 'kizuna-2-handoff', 'pipeline', 'roster_body_production_queue.json');
    const raw = await fs.promises.readFile(queuePath, 'utf8');
    const parsed = JSON.parse(raw);
    res.setHeader('Cache-Control', 'no-store');
    res.json(parsed);
  } catch (_err) {
    res.status(500).json({ error: 'Unable to load the 25-boss roster production queue.' });
  }
});

app.get('/api/forge/characters', requireDevToolsAccess, async (_req, res) => {
  try {
    await fs.promises.mkdir(CUSTOM_MODELS_DIR, { recursive: true });
    const entries = await fs.promises.readdir(CUSTOM_MODELS_DIR, { withFileTypes: true });
    const characters = [];

    for (const entry of entries) {
      if (!entry.isFile() || !entry.name.endsWith('.recipe.json')) continue;
      const slug = entry.name.slice(0, -'.recipe.json'.length);
      const recipePath = resolveCustomModelPath(slug, '.recipe.json');
      if (!recipePath) continue;
      try {
        const raw = await fs.promises.readFile(recipePath, 'utf8');
        const parsed = JSON.parse(raw);
        const packPath = resolveCustomModelPath(slug, '.pack.json');
        const hasPack = Boolean(packPath && fs.existsSync(packPath));
        const stat = await fs.promises.stat(recipePath);
        characters.push({
          id: slug,
          name: sanitizeCharacterName(parsed.name || slug),
          entityClass: ALLOWED_ENTITY_CLASSES.has(parsed.entityClass) ? parsed.entityClass : 'BOSS',
          archetype: typeof parsed.archetype === 'string' ? parsed.archetype : 'athletic_humanoid',
          palette: typeof parsed.palette === 'string' ? parsed.palette : 'crimson_pyre',
          stance: typeof parsed.stance === 'string' ? parsed.stance : 'neutral',
          hasPack,
          updatedAt: parsed.updatedAt || stat.mtime.toISOString(),
          recipe: parsed.recipe && typeof parsed.recipe === 'object' ? parsed.recipe : parsed,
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
  const recipePath = resolveCustomModelPath(slug, '.recipe.json');
  if (!recipePath) {
    return res.status(400).json({ error: 'Invalid character ID format.' });
  }
  try {
    if (!fs.existsSync(recipePath)) {
      return res.status(404).json({ error: 'Character not found.' });
    }
    const recipeData = JSON.parse(await fs.promises.readFile(recipePath, 'utf8'));
    const packPath = resolveCustomModelPath(slug, '.pack.json');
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

app.post('/api/forge/characters', requireDevStudioWriteAccess, forgeJsonParser, async (req, res) => {
  const body = req.body && typeof req.body === 'object' ? req.body : null;
  if (!body) {
    return res.status(400).json({ error: 'Expected a JSON request body.' });
  }

  const rawId = typeof body.id === 'string' ? body.id.trim().toLowerCase() : '';
  const recipePath = resolveCustomModelPath(rawId, '.recipe.json');
  const packPath = resolveCustomModelPath(rawId, '.pack.json');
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
  const storedRecipeRecord = {
    schema: 'KIZUNA_FORGE_CUSTOM_V3',
    id: rawId,
    name,
    entityClass,
    archetype: typeof recipe.archetype === 'string' ? recipe.archetype : 'athletic_humanoid',
    palette: typeof recipe.palette === 'string' ? recipe.palette : 'crimson_pyre',
    stance: typeof recipe.stance === 'string' ? recipe.stance : 'neutral',
    updatedAt: nowIso,
    recipe: {
      ...recipe,
      id: rawId,
      name,
      entityClass,
    },
  };

  try {
    await fs.promises.mkdir(CUSTOM_MODELS_DIR, { recursive: true });
    const tmpRecipePath = `${recipePath}.${process.pid}.${Date.now()}.tmp`;
    await fs.promises.writeFile(tmpRecipePath, JSON.stringify(storedRecipeRecord, null, 2), 'utf8');
    await fs.promises.rename(tmpRecipePath, recipePath);

    let hasPack = false;
    if (body.pack && typeof body.pack === 'object' && !Array.isArray(body.pack)) {
      const tmpPackPath = `${packPath}.${process.pid}.${Date.now()}.tmp`;
      await fs.promises.writeFile(tmpPackPath, JSON.stringify(body.pack), 'utf8');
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
      recipeFile: `models/custom/${rawId}.recipe.json`,
      packFile: hasPack ? `models/custom/${rawId}.pack.json` : null,
    });
  } catch (_err) {
    res.status(500).json({ error: 'Failed to save custom character to project files.' });
  }
});

app.delete('/api/forge/characters/:id', requireDevStudioWriteAccess, async (req, res) => {
  const slug = String(req.params.id || '').trim().toLowerCase();
  const recipePath = resolveCustomModelPath(slug, '.recipe.json');
  const packPath = resolveCustomModelPath(slug, '.pack.json');
  if (!recipePath || !packPath) {
    return res.status(400).json({ error: 'Invalid character ID format.' });
  }

  try {
    let deleted = false;
    if (fs.existsSync(recipePath)) {
      await fs.promises.unlink(recipePath);
      deleted = true;
    }
    if (fs.existsSync(packPath)) {
      await fs.promises.unlink(packPath);
      deleted = true;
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
    const updated = coopSessionManager.commitNextEncounter(req.params.id, extractBearerToken(req), req.body || {});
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
    const updated = coopSessionManager.startNewNgPlusCycle(req.params.id, extractBearerToken(req), req.body || {});
    return res.json(updated);
  } catch (err) {
    return sendCoopError(res, err);
  }
});

app.get('/api/coop/sessions/:id/events', (req, res) => {
  try {
    const token = extractBearerToken(req);
    const initial = coopSessionManager.getSessionState(req.params.id, token);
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

    if (fs.existsSync(safeTarget.resolved)) {
      return res.json({ status: 'skipped', relativePath: safeTarget.normalized });
    }

    try {
      const buffer = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
      await fs.promises.mkdir(path.dirname(safeTarget.resolved), { recursive: true });
      await fs.promises.writeFile(safeTarget.resolved, buffer);
      res.json({ status: 'written', relativePath: safeTarget.normalized, bytes: buffer.length });
    } catch (err) {
      res.status(500).json({ error: err?.message || 'Failed to write file.' });
    }
  },
);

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
      if (candidate.startsWith(dir + path.sep) && fs.existsSync(candidate)) {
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

app.get('/kizuna-2-handoff/scripts/lib/kizuna_items_db_233.mjs', requireDevToolsAccess, (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  return res.sendFile(path.join(ROOT_DIR, 'src', 'shared', 'kizuna_items_db_233.mjs'));
});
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
app.use(express.static(path.join(ROOT_DIR, 'public'), noStoreStaticOpts));
app.use(express.static(ROOT_DIR, noStoreStaticOpts));

const server = http.createServer(app);
lanHub.attach(server, '/ws/lan');

if (process.env.KIZUNA_NO_LISTEN !== '1') {
  server.listen(PORT, HOST, () => {
    console.log(`Kizuna server running on http://${HOST}:${PORT} (LAN WS: /ws/lan)`);
  });
}

export { app, server, lanHub };
