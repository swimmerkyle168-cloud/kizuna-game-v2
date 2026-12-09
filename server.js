import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname);

const app = express();
const PORT = 3000;
const HOST = '0.0.0.0';

const PROTECTED_PATHS = new Set([
  'server.js',
  'server.ts',
  'package.json',
  'package-lock.json',
  'firebase-applet-config.json',
  '.gitignore',
]);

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

app.get(['/', '/index.html', '/KIZUNA_CREATOR_SANDBOX.html'], (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.sendFile(path.join(ROOT_DIR, 'KIZUNA_CREATOR_SANDBOX.html'));
});

app.get(['/game', '/KIZUNA_Complete_Edition.html'], (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.sendFile(path.join(ROOT_DIR, 'KIZUNA_Complete_Edition.html'));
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
    if (name === 'node_modules' || name === '.git') continue;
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

app.get('/api/workspace/files', async (_req, res) => {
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

app.use(express.static(path.join(ROOT_DIR, 'public'), { index: false }));
app.use(express.static(ROOT_DIR, { index: false }));
app.use(express.static(path.join(ROOT_DIR, 'kizuna-2-handoff'), { index: false }));

app.listen(PORT, HOST, () => {
  console.log(`Kizuna server running on http://${HOST}:${PORT}`);
});
