import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js';

const SCOPES = [
  'https://www.googleapis.com/auth/drive.readonly',
  'https://www.googleapis.com/auth/drive.file',
];
const BATCH_SIZE = 100;
const PROTECTED_PATHS = new Set([
  'server.js',
  'server.ts',
  'package.json',
  'package-lock.json',
  'firebase-applet-config.json',
  '.gitignore',
]);

let auth = null;
let provider = null;
let isSigningIn = false;
let cachedAccessToken = null;
let scannedMissingFiles = [];
let activeFolderId = null;

function el(id) {
  return document.getElementById(id);
}

function setStatus(msg, level = 'info') {
  const statusEl = el('driveSyncStatus');
  if (!statusEl) return;
  statusEl.textContent = msg;
  statusEl.style.color =
    level === 'error'
      ? '#fca5a5'
      : level === 'ok'
        ? '#6ee7b7'
        : '#93c5fd';
}

function setAuthUi(signedIn, userEmail = '') {
  const signInBtn = el('btnDriveGoogleSignIn');
  const signOutBtn = el('btnDriveGoogleSignOut');
  const userLabel = el('driveAuthUser');
  const controlsBox = el('driveSyncControls');
  if (signInBtn) signInBtn.style.display = signedIn ? 'none' : 'inline-flex';
  if (signOutBtn) signOutBtn.style.display = signedIn ? 'inline-block' : 'none';
  if (userLabel) userLabel.textContent = signedIn ? `Signed in: ${userEmail}` : 'Not signed in';
  if (controlsBox) controlsBox.style.display = signedIn ? 'flex' : 'none';
}

function escapeDriveQuery(value) {
  return String(value).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

function normalizeRelativePath(relPath) {
  if (typeof relPath !== 'string') return null;
  const cleaned = relPath.replace(/\\/g, '/').replace(/^\/+/, '').trim();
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
  return normalized;
}

async function ensureFirebaseAuth() {
  if (auth && provider) return;
  const res = await fetch('/api/firebase-config', { cache: 'no-store' });
  if (!res.ok) {
    throw new Error('Failed to load authentication configuration');
  }
  const firebaseConfig = await res.json();
  const app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  provider = new GoogleAuthProvider();
  for (const scope of SCOPES) {
    provider.addScope(scope);
  }
  provider.setCustomParameters({
    prompt: 'consent',
    include_granted_scopes: 'true',
  });

  onAuthStateChanged(auth, (user) => {
    if (user && cachedAccessToken) {
      setAuthUi(true, user.email || user.displayName || 'Google User');
    } else if (!isSigningIn) {
      cachedAccessToken = null;
      setAuthUi(false);
    }
  });
}

async function driveFetchJson(url) {
  if (!cachedAccessToken) {
    setAuthUi(false);
    throw new Error('Please sign in with Google first.');
  }
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${cachedAccessToken}` },
  });
  if (res.status === 401) {
    cachedAccessToken = null;
    setAuthUi(false);
    throw new Error('Google Drive session expired. Please sign in with Google again.');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const apiMsg = data?.error?.message || `Google Drive request failed (${res.status})`;
    const isScopeErr = res.status === 403 && /insufficient|scope/i.test(apiMsg);
    if (isScopeErr) {
      cachedAccessToken = null;
      setAuthUi(false);
      throw new Error('Google Drive read permission was not granted. Click "Sign in with Google" again and allow Google Drive access.');
    }
    throw new Error(apiMsg);
  }
  return data;
}

async function handleGoogleSignIn() {
  try {
    await ensureFirebaseAuth();
    isSigningIn = true;
    setStatus('Signing in with Google...');
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('No Google Drive access token returned. Please try signing in again.');
    }
    cachedAccessToken = credential.accessToken;
    setAuthUi(true, result.user?.email || result.user?.displayName || 'Google User');
    if (isYoutubeOnlyMode()) {
      setStatus('Connected to Google Drive. Searching for your YouTube videos only...', 'ok');
      await scanYoutubeVideosOnly();
    } else {
      setStatus('Connected to Google Drive. Searching for your Kizuna folder...', 'ok');
      const found = await findKizunaFolder();
      if (found) {
        await scanSelectedFolder();
      }
    }
  } catch (err) {
    console.error('Google sign-in error:', err);
    setStatus(err?.message || 'Sign-in failed.', 'error');
  } finally {
    isSigningIn = false;
  }
}

async function handleGoogleSignOut() {
  try {
    if (auth) await signOut(auth);
  } finally {
    cachedAccessToken = null;
    scannedMissingFiles = [];
    activeFolderId = null;
    setAuthUi(false);
    const folderSel = el('selDriveFolder');
    if (folderSel) folderSel.innerHTML = '';
    const dlBtn = el('btnDriveDownloadMissing');
    if (dlBtn) dlBtn.disabled = true;
    setStatus('Signed out.');
  }
}

async function searchFoldersByName(query) {
  const q = `mimeType = 'application/vnd.google-apps.folder' and trashed = false and name contains '${escapeDriveQuery(query)}'`;
  const params = new URLSearchParams({
    q,
    fields: 'files(id,name,modifiedTime,driveId)',
    pageSize: '50',
    supportsAllDrives: 'true',
    includeItemsFromAllDrives: 'true',
    orderBy: 'modifiedTime desc',
  });
  const data = await driveFetchJson(`https://www.googleapis.com/drive/v3/files?${params.toString()}`);
  const folders = Array.isArray(data.files) ? data.files : [];
  const targetLower = query.toLowerCase();
  folders.sort((a, b) => {
    const aExact = (a.name || '').toLowerCase() === targetLower ? 1 : 0;
    const bExact = (b.name || '').toLowerCase() === targetLower ? 1 : 0;
    return bExact - aExact;
  });
  return folders;
}

async function findKizunaFolder(autoFallback = true) {
  const queryInput = el('txtDriveFolderQuery');
  const query = (queryInput?.value || 'kizuna 2').trim();
  setStatus(`Searching Google Drive for "${query}"...`);
  let folders = await searchFoldersByName(query);

  if (folders.length === 0 && autoFallback && query.toLowerCase() !== 'kizuna') {
    setStatus(`No "${query}" folder found; searching for "kizuna"...`);
    folders = await searchFoldersByName('kizuna');
    if (folders.length > 0 && queryInput) {
      queryInput.value = 'kizuna';
    }
  }

  const sel = el('selDriveFolder');
  if (!sel) return false;
  sel.innerHTML = '';

  if (folders.length === 0) {
    activeFolderId = null;
    setStatus(`No folders matching "${query}" found in Google Drive. Try typing the exact folder name.`, 'error');
    return false;
  }

  for (const f of folders) {
    const opt = document.createElement('option');
    opt.value = f.id;
    opt.textContent = `${f.name} (${f.id.slice(0, 8)}...)`;
    sel.appendChild(opt);
  }
  activeFolderId = folders[0].id;
  setStatus(`Found ${folders.length} matching folder(s). Scanning "${folders[0].name}"...`, 'ok');
  return true;
}

async function fetchLocalWorkspaceFileSet() {
  const res = await fetch('/api/workspace/files', { cache: 'no-store' });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Failed to read local workspace files (${res.status})`);
  }
  return new Set(Array.isArray(data.files) ? data.files : []);
}

const VIDEO_EXT_RE = /\.(mp4|webm|mov|mkv|m4v)$/i;
const YOUTUBE_NAME_RE = /(ytsave|youtube)/i;
const CHUNK_BYTES = 8 * 1024 * 1024;
const MAX_VIDEO_BYTES = 2 * 1024 * 1024 * 1024;

function isYoutubeOnlyMode() {
  const chk = el('chkDriveYoutubeOnly');
  return chk ? Boolean(chk.checked) : true;
}

function isVideoItem(item) {
  const mime = String(item?.mimeType || '').toLowerCase();
  const name = String(item?.name || '');
  if (mime.startsWith('application/vnd.google-apps.')) return false;
  return mime.startsWith('video/') || VIDEO_EXT_RE.test(name);
}

function isYoutubeVideoItem(item) {
  return isVideoItem(item) && YOUTUBE_NAME_RE.test(String(item?.name || ''));
}

function formatBytesMB(bytes) {
  const mb = (Number(bytes) || 0) / (1024 * 1024);
  return `${mb.toFixed(1)} MB`;
}

async function scanYoutubeVideosOnly() {
  scannedMissingFiles = [];
  const dlBtn = el('btnDriveDownloadMissing');
  if (dlBtn) dlBtn.disabled = true;

  setStatus('Searching Google Drive for YouTube video files only...');
  const localFiles = await fetchLocalWorkspaceFileSet();

  const q = "trashed = false and (name contains 'YTSave' or name contains 'YouTube' or mimeType contains 'video/')";
  const params = new URLSearchParams({
    q,
    fields: 'files(id,name,mimeType,size,modifiedTime)',
    pageSize: '100',
    supportsAllDrives: 'true',
    includeItemsFromAllDrives: 'true',
    orderBy: 'modifiedTime desc',
  });

  const data = await driveFetchJson(`https://www.googleapis.com/drive/v3/files?${params.toString()}`);
  const allItems = Array.isArray(data.files) ? data.files : [];

  // Prefer explicit YouTube/YTSave videos first; fall back to any video files if none match name pattern
  let candidates = allItems.filter(isYoutubeVideoItem);
  if (candidates.length === 0) {
    candidates = allItems.filter(isVideoItem);
  }

  // Deduplicate repeated uploads by normalized filename (newest modifiedTime kept)
  const seenNames = new Set();
  const missingFiles = [];
  let dupCount = 0;
  let existingCount = 0;
  let oversizeCount = 0;

  for (const item of candidates) {
    const rawName = typeof item.name === 'string' ? item.name.trim() : '';
    if (!rawName || rawName === '.' || rawName === '..' || rawName.includes('/') || rawName.includes('\\') || rawName.includes('\0')) {
      continue;
    }
    const key = rawName.toLowerCase();
    if (seenNames.has(key)) {
      dupCount++;
      continue;
    }
    seenNames.add(key);

    const relPath = normalizeRelativePath(`tmp_video_refs/${rawName}`);
    if (!relPath) continue;

    const size = Number(item.size || 0);
    if (localFiles.has(relPath)) {
      existingCount++;
      continue;
    }
    if (size > MAX_VIDEO_BYTES) {
      oversizeCount++;
      continue;
    }
    missingFiles.push({
      id: item.id,
      name: rawName,
      relativePath: relPath,
      mimeType: item.mimeType || 'video/mp4',
      size,
    });
  }

  scannedMissingFiles = missingFiles;
  const totalBytes = missingFiles.reduce((s, f) => s + f.size, 0);
  const summaryEl = el('driveScanSummary');
  if (summaryEl) {
    const namesPreview = missingFiles.slice(0, 4).map((f) => `${f.name} (${formatBytesMB(f.size)})`).join(' · ');
    const more = missingFiles.length > 4 ? ` · +${missingFiles.length - 4} more` : '';
    summaryEl.textContent =
      `YouTube videos: ${candidates.length} found (${dupCount} dup skipped, ${existingCount} local` +
      `${oversizeCount ? `, ${oversizeCount} >2GB` : ''}) · Ready: ${missingFiles.length} (${formatBytesMB(totalBytes)})` +
      (namesPreview ? ` — ${namesPreview}${more}` : '');
  }

  if (scannedMissingFiles.length === 0) {
    setStatus(
      oversizeCount > 0
        ? `No downloadable YouTube videos under 2 GB (${oversizeCount} skipped).`
        : 'All matching YouTube videos are already in tmp_video_refs/ (or none were found).',
      'ok',
    );
  } else {
    if (dlBtn) {
      dlBtn.disabled = false;
      dlBtn.textContent = `Download ${scannedMissingFiles.length} Video(s)`;
    }
    setStatus(`Found ${scannedMissingFiles.length} unique YouTube video(s) ready to save to tmp_video_refs/.`, 'ok');
  }
}

async function scanSelectedFolder() {
  const sel = el('selDriveFolder');
  const folderId = sel?.value || activeFolderId;
  if (!folderId) {
    setStatus('Select a folder first.', 'error');
    return;
  }
  const ytOnly = isYoutubeOnlyMode();
  activeFolderId = folderId;
  scannedMissingFiles = [];
  const dlBtn = el('btnDriveDownloadMissing');
  if (dlBtn) dlBtn.disabled = true;

  setStatus(
    ytOnly
      ? 'Scanning selected folder for YouTube video files only...'
      : 'Loading local workspace file list and scanning Google Drive folder...',
  );
  const localFiles = await fetchLocalWorkspaceFileSet();

  const queue = [{ id: folderId, prefix: '' }];
  const visitedFolders = new Set([folderId]);
  const seenNames = new Set();
  const missingFiles = [];
  let totalRemoteFiles = 0;
  let existingCount = 0;
  let oversizeCount = 0;

  while (queue.length > 0) {
    const current = queue.shift();
    let pageToken = '';

    do {
      const q = ytOnly
        ? `'${escapeDriveQuery(current.id)}' in parents and trashed = false and (mimeType = 'application/vnd.google-apps.folder' or mimeType contains 'video/' or name contains 'YTSave' or name contains 'YouTube')`
        : `'${escapeDriveQuery(current.id)}' in parents and trashed = false`;
      const params = new URLSearchParams({
        q,
        fields: 'nextPageToken,files(id,name,mimeType,size)',
        pageSize: '100',
        supportsAllDrives: 'true',
        includeItemsFromAllDrives: 'true',
      });
      if (pageToken) params.set('pageToken', pageToken);

      const data = await driveFetchJson(`https://www.googleapis.com/drive/v3/files?${params.toString()}`);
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
          continue;
        }

        if (ytOnly) {
          if (!isVideoItem(item)) continue;
          const dupKey = name.toLowerCase();
          if (seenNames.has(dupKey)) continue;
          seenNames.add(dupKey);
        }

        const relPath = normalizeRelativePath(
          ytOnly ? `tmp_video_refs/${name}` : (current.prefix ? `${current.prefix}/${name}` : name),
        );
        if (!relPath) continue;

        totalRemoteFiles++;
        const size = Number(item.size || 0);
        if (localFiles.has(relPath)) {
          existingCount++;
        } else if (ytOnly && size > MAX_VIDEO_BYTES) {
          oversizeCount++;
        } else {
          missingFiles.push({
            id: item.id,
            name,
            relativePath: relPath,
            mimeType: item.mimeType || 'application/octet-stream',
            size,
          });
        }
      }

      setStatus(
        ytOnly
          ? `Scanning for YouTube videos... (${totalRemoteFiles} matched, ${missingFiles.length} ready)`
          : `Scanning Google Drive... (${totalRemoteFiles} files checked, ${missingFiles.length} missing so far)`,
      );
      pageToken = data.nextPageToken || '';
    } while (pageToken);
  }

  scannedMissingFiles = missingFiles;
  const summaryEl = el('driveScanSummary');
  if (summaryEl) {
    summaryEl.textContent = ytOnly
      ? `Videos matched: ${totalRemoteFiles} · Already local: ${existingCount}${oversizeCount ? ` · >50MB skipped: ${oversizeCount}` : ''} · Ready: ${scannedMissingFiles.length}`
      : `Drive files: ${totalRemoteFiles} · Already local: ${existingCount} · Missing: ${scannedMissingFiles.length}`;
  }

  if (scannedMissingFiles.length === 0) {
    setStatus(
      ytOnly ? 'No missing video files found in this folder.' : 'All files from this Google Drive folder are already present locally!',
      'ok',
    );
  } else {
    if (dlBtn) {
      dlBtn.disabled = false;
      dlBtn.textContent = ytOnly ? `Download ${scannedMissingFiles.length} Video(s)` : 'Download Missing (100/batch)';
    }
    const batches = Math.ceil(scannedMissingFiles.length / BATCH_SIZE);
    setStatus(
      ytOnly
        ? `Ready to download ${scannedMissingFiles.length} video(s) into tmp_video_refs/.`
        : `Ready to download ${scannedMissingFiles.length} missing file(s) in ${batches} batch(es) of up to ${BATCH_SIZE}.`,
      'ok',
    );
  }
}

async function downloadAndSaveSingleFile(file) {
  if (!cachedAccessToken) {
    const err = new Error('Google Drive session expired. Please sign in with Google again.');
    err.authExpired = true;
    throw err;
  }

  const isChunkedVideo = file.relativePath.startsWith('tmp_video_refs/') && file.size > CHUNK_BYTES;
  if (isChunkedVideo) {
    let offset = 0;
    const total = file.size;
    while (offset < total) {
      const end = Math.min(total - 1, offset + CHUNK_BYTES - 1);
      const dlRes = await fetch(
        `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(file.id)}?alt=media&supportsAllDrives=true`,
        {
          headers: {
            Authorization: `Bearer ${cachedAccessToken}`,
            Range: `bytes=${offset}-${end}`,
          },
        },
      );
      if (dlRes.status === 401) {
        const err = new Error('Google Drive session expired. Please sign in with Google again.');
        err.authExpired = true;
        throw err;
      }
      if (!dlRes.ok && dlRes.status !== 206) {
        throw new Error(`Drive chunk download failed (${dlRes.status})`);
      }
      const chunkBuf = await dlRes.arrayBuffer();
      if (!chunkBuf.byteLength) break;
      const writeRes = await fetch(
        `/api/workspace/write-chunk?path=${encodeURIComponent(file.relativePath)}&offset=${offset}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/octet-stream' },
          body: chunkBuf,
        },
      );
      const writeData = await writeRes.json().catch(() => ({}));
      if (!writeRes.ok) {
        throw new Error(writeData.error || `Chunk save failed (${writeRes.status})`);
      }
      offset += chunkBuf.byteLength;
      setStatus(`Streaming ${file.name} — ${formatBytesMB(offset)} / ${formatBytesMB(total)}...`);
    }
    return 'written';
  }

  const dlRes = await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(file.id)}?alt=media&supportsAllDrives=true`,
    { headers: { Authorization: `Bearer ${cachedAccessToken}` } },
  );

  if (dlRes.status === 401) {
    const err = new Error('Google Drive session expired. Please sign in with Google again.');
    err.authExpired = true;
    throw err;
  }

  if (!dlRes.ok) {
    throw new Error(`Drive download failed (${dlRes.status})`);
  }

  const blobBuffer = await dlRes.arrayBuffer();
  const writeRes = await fetch(`/api/workspace/write-file?path=${encodeURIComponent(file.relativePath)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/octet-stream' },
    body: blobBuffer,
  });

  const writeData = await writeRes.json().catch(() => ({}));
  if (!writeRes.ok) {
    throw new Error(writeData.error || `Save failed (${writeRes.status})`);
  }
  return writeData.status;
}

async function downloadMissingInBatches() {
  if (!scannedMissingFiles.length) return;
  const dlBtn = el('btnDriveDownloadMissing');
  const scanBtn = el('btnDriveScanFolder');
  const reloadBtn = el('btnDriveReloadSandbox');
  const progressBar = el('driveProgressFill');
  const progressText = el('driveProgressText');

  if (dlBtn) dlBtn.disabled = true;
  if (scanBtn) scanBtn.disabled = true;

  const total = scannedMissingFiles.length;
  const totalBatches = Math.ceil(total / BATCH_SIZE);
  let totalDownloaded = 0;
  let totalSkipped = 0;
  let totalFailed = 0;
  let processed = 0;

  try {
    const isVideoPull = scannedMissingFiles.every((f) => f.relativePath.startsWith('tmp_video_refs/'));
    if (isVideoPull) {
      if (!cachedAccessToken) {
        setAuthUi(false);
        throw new Error('Google Drive session expired. Please sign in again.');
      }
      setStatus(`Starting background pull for ${total} YouTube video(s) onto the VM...`);
      if (progressBar) progressBar.style.width = '8%';
      if (progressText) progressText.textContent = `Queued ${total} video(s) on VM server...`;

      const startRes = await fetch('/api/drive/pull-videos', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${cachedAccessToken}`,
        },
        body: JSON.stringify({
          files: scannedMissingFiles.map((f) => ({ id: f.id, name: f.name, size: f.size })),
        }),
      });
      if (startRes.status === 401) {
        cachedAccessToken = null;
        setAuthUi(false);
        throw new Error('Google Drive session expired. Please sign in again.');
      }
      const startData = await startRes.json().catch(() => ({}));
      if (!startRes.ok && startRes.status !== 202) {
        throw new Error(startData.error || `Server video pull failed (${startRes.status})`);
      }

      // Poll live progress every 1.5s until background job completes (never hits proxy timeout!)
      let job = startData.job || { running: true, total };
      while (job.running) {
        await new Promise((r) => setTimeout(r, 1500));
        const stRes = await fetch('/api/drive/pull-status', { cache: 'no-store' });
        if (!stRes.ok) continue;
        job = await stRes.json().catch(() => job);
        const done = (job.downloaded || 0) + (job.skipped || 0) + (job.failed || 0);
        const curFrac = job.currentTotalBytes > 0 ? Math.min(1, (job.currentBytes || 0) / job.currentTotalBytes) : 0;
        const pct = Math.min(99, Math.round(((done + curFrac) / Math.max(1, job.total || total)) * 100));
        if (progressBar) progressBar.style.width = `${Math.max(5, pct)}%`;
        if (progressText) {
          progressText.textContent = `${done}/${job.total || total} done (${job.downloaded || 0} saved, ${job.failed || 0} failed, ${job.totalFrames || 0} frames)`;
        }
        if (job.currentFile) {
          setStatus(
            `Pulling ${job.currentFile} — ${formatBytesMB(job.currentBytes || 0)} / ${formatBytesMB(job.currentTotalBytes || 0)}...`,
          );
        }
      }

      totalDownloaded = job.downloaded || 0;
      totalSkipped = job.skipped || 0;
      totalFailed = job.failed || 0;
      const totalFrames = job.totalFrames || 0;
      const firstErr = job.lastError || (Array.isArray(job.results) ? job.results.find((r) => r.status === 'failed')?.error : '') || '';

      if (progressBar) progressBar.style.width = '100%';
      if (progressText) {
        progressText.textContent = `${totalDownloaded + totalSkipped + totalFailed}/${job.total || total} processed (${totalDownloaded} downloaded, ${totalSkipped} skipped, ${totalFailed} failed, ${totalFrames} frames extracted)`;
      }
      if (totalFailed === 0) scannedMissingFiles = [];
      setStatus(
        totalFailed > 0
          ? `Pull finished with ${totalFailed} error(s): ${firstErr || 'Unknown error'}`
          : `Saved ${totalDownloaded + totalSkipped} YouTube video(s) to VM (/tmp/kizuna_video_refs/) and extracted ${totalFrames} keyframe(s) to tmp_video_refs/frames/!`,
        totalFailed > 0 ? 'error' : 'ok',
      );
      if (reloadBtn && totalFailed === 0) reloadBtn.style.display = 'inline-block';
      return;
    }

    for (let i = 0; i < totalBatches; i++) {
      const batch = scannedMissingFiles.slice(i * BATCH_SIZE, (i + 1) * BATCH_SIZE);
      setStatus(`Downloading batch ${i + 1} of ${totalBatches} (${batch.length} files)...`);

      let cursor = 0;
      let authExpiredErr = null;
      const CONCURRENCY = 6;

      async function worker() {
        while (cursor < batch.length && !authExpiredErr) {
          const item = batch[cursor++];
          try {
            const status = await downloadAndSaveSingleFile(item);
            if (status === 'skipped') totalSkipped++;
            else totalDownloaded++;
          } catch (err) {
            if (err?.authExpired) {
              authExpiredErr = err;
              return;
            }
            console.warn('Failed to sync file:', item.relativePath, err);
            totalFailed++;
          } finally {
            processed++;
            const pct = Math.round((processed / total) * 100);
            if (progressBar) progressBar.style.width = `${pct}%`;
            if (progressText) {
              progressText.textContent = `${processed}/${total} processed (${totalDownloaded} downloaded, ${totalSkipped} skipped, ${totalFailed} failed)`;
            }
          }
        }
      }

      const workers = Array.from({ length: Math.min(CONCURRENCY, batch.length) }, () => worker());
      await Promise.all(workers);

      if (authExpiredErr) {
        cachedAccessToken = null;
        setAuthUi(false);
        throw authExpiredErr;
      }
    }

    scannedMissingFiles = [];
    setStatus(
      `Sync complete! Downloaded ${totalDownloaded} file(s), skipped ${totalSkipped}, failed ${totalFailed}.`,
      totalFailed > 0 ? 'error' : 'ok',
    );
    if (reloadBtn) reloadBtn.style.display = 'inline-block';
  } catch (err) {
    console.error('Batch download error:', err);
    setStatus(err?.message || 'Batch download failed.', 'error');
    if (dlBtn && scannedMissingFiles.length > 0) dlBtn.disabled = false;
  } finally {
    if (scanBtn) scanBtn.disabled = false;
  }
}

function openDriveModal() {
  const modal = el('driveSyncModal');
  if (!modal) return;
  modal.style.display = 'flex';
  ensureFirebaseAuth().catch((err) => {
    setStatus(err?.message || 'Could not initialize Google sign-in.', 'error');
  });
}

function closeDriveModal() {
  const modal = el('driveSyncModal');
  if (modal) modal.style.display = 'none';
}

async function handleDriveBackupEverything() {
  if (!cachedAccessToken) {
    setStatus('Please sign in with Google first.', 'error');
    return;
  }
  const folderInput = el('txtDriveBackupFolderName');
  const folderName = folderInput ? folderInput.value.trim() : '';
  const progressBox = el('driveBackupModalProgress');
  const backupBtn = el('btnDriveBackupEverything');

  if (backupBtn) {
    backupBtn.disabled = true;
    backupBtn.style.opacity = '0.5';
  }
  if (progressBox) {
    progressBox.style.display = 'block';
    progressBox.textContent = 'Initiating workspace backup to Google Drive...';
    progressBox.style.color = 'var(--accent-amber)';
  }

  try {
    const res = await fetch('/api/drive/backup-everything', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${cachedAccessToken}`,
      },
      body: JSON.stringify({ folderName, includeVideos: false }),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || `HTTP ${res.status}`);
    }

    const pollInterval = setInterval(async () => {
      try {
        const sRes = await fetch('/api/drive/backup-status', { cache: 'no-store' });
        if (!sRes.ok) return;
        const job = await sRes.json();
        if (progressBox) {
          progressBox.textContent = `[${job.percent || 0}%] ${job.stageText || 'Processing...'}`;
        }
        if (job.status === 'completed') {
          clearInterval(pollInterval);
          if (backupBtn) {
            backupBtn.disabled = false;
            backupBtn.style.opacity = '1';
          }
          if (progressBox) {
            progressBox.innerHTML = `✓ Backup complete! <a href="${job.folderUrl || 'https://drive.google.com'}" target="_blank" style="color:var(--accent-cyan);text-decoration:underline;font-weight:bold;">Open in Google Drive ↗</a>`;
          }
          setStatus(`Backup complete! All files saved to "${job.folderName}".`, 'ok');
        } else if (job.status === 'failed') {
          clearInterval(pollInterval);
          if (backupBtn) {
            backupBtn.disabled = false;
            backupBtn.style.opacity = '1';
          }
          if (progressBox) {
            progressBox.textContent = `Error: ${job.error || 'Backup failed'}`;
            progressBox.style.color = '#fca5a5';
          }
          setStatus(`Backup failed: ${job.error || 'Unknown error'}`, 'error');
        }
      } catch (_) {}
    }, 1000);
  } catch (err) {
    if (backupBtn) {
      backupBtn.disabled = false;
      backupBtn.style.opacity = '1';
    }
    if (progressBox) {
      progressBox.textContent = `Error: ${err.message}`;
      progressBox.style.color = '#fca5a5';
    }
    setStatus(err.message, 'error');
  }
}

function initDriveSyncUi() {
  const openBtn = el('btnOpenDriveSync');
  const sidebarOpenBtn = el('btnSidebarDriveSync');
  const closeBtn = el('btnCloseDriveSync');
  const backupBtn = el('btnDriveBackupEverything');
  const signInBtn = el('btnDriveGoogleSignIn');
  const signOutBtn = el('btnDriveGoogleSignOut');
  const searchBtn = el('btnDriveFindFolder');
  const findYtBtn = el('btnDriveFindYoutube');
  const scanBtn = el('btnDriveScanFolder');
  const dlBtn = el('btnDriveDownloadMissing');
  const reloadBtn = el('btnDriveReloadSandbox');
  const selFolder = el('selDriveFolder');
  const modal = el('driveSyncModal');

  if (openBtn) openBtn.addEventListener('click', openDriveModal);
  if (sidebarOpenBtn) sidebarOpenBtn.addEventListener('click', openDriveModal);
  if (closeBtn) closeBtn.addEventListener('click', closeDriveModal);
  if (modal) {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeDriveModal();
    });
  }
  if (signInBtn) signInBtn.addEventListener('click', handleGoogleSignIn);
  if (signOutBtn) signOutBtn.addEventListener('click', handleGoogleSignOut);
  if (backupBtn) backupBtn.addEventListener('click', handleDriveBackupEverything);
  if (findYtBtn) {
    findYtBtn.addEventListener('click', () => scanYoutubeVideosOnly().catch((e) => setStatus(e.message, 'error')));
  }
  if (searchBtn) {
    searchBtn.addEventListener('click', () =>
      findKizunaFolder(false)
        .then((found) => (found ? scanSelectedFolder() : null))
        .catch((e) => setStatus(e.message, 'error')),
    );
  }
  if (scanBtn) scanBtn.addEventListener('click', () => scanSelectedFolder().catch((e) => setStatus(e.message, 'error')));
  if (dlBtn) dlBtn.addEventListener('click', downloadMissingInBatches);
  if (reloadBtn) reloadBtn.addEventListener('click', () => window.location.reload());
  if (selFolder) {
    selFolder.addEventListener('change', () => {
      activeFolderId = selFolder.value || null;
    });
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initDriveSyncUi);
} else {
  initDriveSyncUi();
}
