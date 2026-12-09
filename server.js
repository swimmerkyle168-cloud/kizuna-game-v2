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
const MAX_BATCH_SIZE = 100;

const PROTECTED_PATHS = new Set([
  'server.js',
  'server.ts',
  'package.json',
  'package-lock.json',
  'firebase-applet-config.json',
  '.gitignore',
]);

app.use(express.json({ limit: '5mb' }));

function extractBearerToken(req) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return null;
  const token = header.slice('Bearer '.length).trim();
  return token.length > 0 ? token : null;
}

function escapeDriveQuery(value) {
  return String(value).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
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

async function driveJsonFetch(url, token) {
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (res.status === 401) {
    const err = new Error('Google Drive authorization expired or invalid.');
    err.status = 401;
    throw err;
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data?.error?.message || `Google Drive API error (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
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

app.post('/api/drive/find-folder', async (req, res) => {
  const token = extractBearerToken(req);
  if (!token) {
    return res.status(401).json({ error: 'Missing Google Drive authorization token.' });
  }

  const query = typeof req.body?.query === 'string' && req.body.query.trim()
    ? req.body.query.trim().slice(0, 120)
    : 'kizuna 2';

  try {
    const q = `mimeType = 'application/vnd.google-apps.folder' and trashed = false and name contains '${escapeDriveQuery(query)}'`;
    const params = new URLSearchParams({
      q,
      fields: 'files(id,name,modifiedTime,driveId)',
      pageSize: '50',
      supportsAllDrives: 'true',
      includeItemsFromAllDrives: 'true',
      orderBy: 'modifiedTime desc',
    });
    const data = await driveJsonFetch(`https://www.googleapis.com/drive/v3/files?${params.toString()}`, token);
    const folders = Array.isArray(data.files) ? data.files : [];
    const targetLower = query.toLowerCase();
    folders.sort((a, b) => {
      const aExact = (a.name || '').toLowerCase() === targetLower ? 1 : 0;
      const bExact = (b.name || '').toLowerCase() === targetLower ? 1 : 0;
      return bExact - aExact;
    });
    res.json({ folders });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message || 'Failed to search Google Drive folders.' });
  }
});

app.post('/api/drive/scan-folder', async (req, res) => {
  const token = extractBearerToken(req);
  if (!token) {
    return res.status(401).json({ error: 'Missing Google Drive authorization token.' });
  }

  const folderId = typeof req.body?.folderId === 'string' ? req.body.folderId.trim() : '';
  if (!/^[A-Za-z0-9_-]+$/.test(folderId)) {
    return res.status(400).json({ error: 'Invalid folderId.' });
  }

  try {
    const queue = [{ id: folderId, prefix: '' }];
    const visitedFolders = new Set([folderId]);
    const missingFiles = [];
    let totalRemoteFiles = 0;
    let existingCount = 0;
    let skippedNativeCount = 0;

    while (queue.length > 0) {
      const current = queue.shift();
      let pageToken = '';

      do {
        const params = new URLSearchParams({
          q: `'${escapeDriveQuery(current.id)}' in parents and trashed = false`,
          fields: 'nextPageToken,files(id,name,mimeType,size)',
          pageSize: '100',
          supportsAllDrives: 'true',
          includeItemsFromAllDrives: 'true',
        });
        if (pageToken) params.set('pageToken', pageToken);

        const data = await driveJsonFetch(`https://www.googleapis.com/drive/v3/files?${params.toString()}`, token);
        const items = Array.isArray(data.files) ? data.files : [];

        for (const item of items) {
          const name = typeof item.name === 'string' ? item.name.trim() : '';
          if (!name || name === '.' || name === '..' || name.includes('/') || name.includes('\\') || name.includes('\0')) {
            continue;
          }

          if (item.mimeType === 'application/vnd.google-apps.folder') {
            if (!visitedFolders.has(item.id)) {
              visitedFolders.add(item.id);
              const nextPrefix = current.prefix ? `${current.prefix}/${name}` : name;
              queue.push({ id: item.id, prefix: nextPrefix });
            }
            continue;
          }

          if (typeof item.mimeType === 'string' && item.mimeType.startsWith('application/vnd.google-apps.')) {
            skippedNativeCount++;
            continue;
          }

          const relPath = current.prefix ? `${current.prefix}/${name}` : name;
          const safeTarget = safeResolveWorkspacePath(relPath);
          if (!safeTarget) continue;

          totalRemoteFiles++;
          if (fs.existsSync(safeTarget.resolved)) {
            existingCount++;
          } else {
            missingFiles.push({
              id: item.id,
              name,
              relativePath: safeTarget.normalized,
              mimeType: item.mimeType || 'application/octet-stream',
              size: Number(item.size || 0),
            });
          }
        }

        pageToken = data.nextPageToken || '';
      } while (pageToken);
    }

    res.json({
      totalRemoteFiles,
      existingCount,
      skippedNativeCount,
      missingFiles,
    });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message || 'Failed to scan Google Drive folder.' });
  }
});

app.post('/api/drive/download-batch', async (req, res) => {
  const token = extractBearerToken(req);
  if (!token) {
    return res.status(401).json({ error: 'Missing Google Drive authorization token.' });
  }

  const files = req.body?.files;
  if (!Array.isArray(files) || files.length === 0) {
    return res.status(400).json({ error: 'Request must include a non-empty files array.' });
  }
  if (files.length > MAX_BATCH_SIZE) {
    return res.status(400).json({ error: `Batch size exceeds maximum of ${MAX_BATCH_SIZE} files.` });
  }

  let downloaded = 0;
  let skipped = 0;
  const failed = [];
  let authExpired = false;

  const CONCURRENCY = 8;
  let index = 0;

  async function worker() {
    while (index < files.length && !authExpired) {
      const currentIndex = index++;
      const item = files[currentIndex];
      const fileId = typeof item?.id === 'string' ? item.id.trim() : '';
      const safeTarget = safeResolveWorkspacePath(item?.relativePath);

      if (!/^[A-Za-z0-9_-]+$/.test(fileId) || !safeTarget) {
        failed.push({ relativePath: String(item?.relativePath || ''), error: 'Invalid file reference' });
        continue;
      }

      if (fs.existsSync(safeTarget.resolved)) {
        skipped++;
        continue;
      }

      try {
        const dlRes = await fetch(
          `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media&supportsAllDrives=true`,
          { headers: { Authorization: `Bearer ${token}` } },
        );

        if (dlRes.status === 401) {
          authExpired = true;
          return;
        }

        if (!dlRes.ok) {
          failed.push({ relativePath: safeTarget.normalized, status: dlRes.status });
          continue;
        }

        const buffer = Buffer.from(await dlRes.arrayBuffer());
        await fs.promises.mkdir(path.dirname(safeTarget.resolved), { recursive: true });
        await fs.promises.writeFile(safeTarget.resolved, buffer);
        downloaded++;
      } catch (err) {
        failed.push({ relativePath: safeTarget.normalized, error: err?.message || 'Download failed' });
      }
    }
  }

  const workers = Array.from({ length: Math.min(CONCURRENCY, files.length) }, () => worker());
  await Promise.all(workers);

  if (authExpired) {
    return res.status(401).json({ error: 'Google Drive authorization expired during download.' });
  }

  res.json({ downloaded, skipped, failed });
});

app.use(express.static(path.join(ROOT_DIR, 'public'), { index: false }));
app.use(express.static(ROOT_DIR, { index: false }));
app.use(express.static(path.join(ROOT_DIR, 'kizuna-2-handoff'), { index: false }));

app.listen(PORT, HOST, () => {
  console.log(`Kizuna server running on http://${HOST}:${PORT}`);
});
