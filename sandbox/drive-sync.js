import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js';

const SCOPES = ['https://www.googleapis.com/auth/drive.readonly'];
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
  provider.setCustomParameters({ prompt: 'consent' });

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
    setStatus('Connected to Google Drive. Searching for your Kizuna folder...', 'ok');
    const found = await findKizunaFolder();
    if (found) {
      await scanSelectedFolder();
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

async function scanSelectedFolder() {
  const sel = el('selDriveFolder');
  const folderId = sel?.value || activeFolderId;
  if (!folderId) {
    setStatus('Select a folder first.', 'error');
    return;
  }
  activeFolderId = folderId;
  scannedMissingFiles = [];
  const dlBtn = el('btnDriveDownloadMissing');
  if (dlBtn) dlBtn.disabled = true;

  setStatus('Loading local workspace file list and scanning Google Drive folder...');
  const localFiles = await fetchLocalWorkspaceFileSet();

  const queue = [{ id: folderId, prefix: '' }];
  const visitedFolders = new Set([folderId]);
  const missingFiles = [];
  let totalRemoteFiles = 0;
  let existingCount = 0;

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

        const relPath = normalizeRelativePath(current.prefix ? `${current.prefix}/${name}` : name);
        if (!relPath) continue;

        totalRemoteFiles++;
        if (localFiles.has(relPath)) {
          existingCount++;
        } else {
          missingFiles.push({
            id: item.id,
            name,
            relativePath: relPath,
            mimeType: item.mimeType || 'application/octet-stream',
            size: Number(item.size || 0),
          });
        }
      }

      setStatus(`Scanning Google Drive... (${totalRemoteFiles} files checked, ${missingFiles.length} missing so far)`);
      pageToken = data.nextPageToken || '';
    } while (pageToken);
  }

  scannedMissingFiles = missingFiles;
  const summaryEl = el('driveScanSummary');
  if (summaryEl) {
    summaryEl.textContent = `Drive files: ${totalRemoteFiles} · Already local: ${existingCount} · Missing: ${scannedMissingFiles.length}`;
  }

  if (scannedMissingFiles.length === 0) {
    setStatus('All files from this Google Drive folder are already present locally!', 'ok');
  } else {
    if (dlBtn) dlBtn.disabled = false;
    const batches = Math.ceil(scannedMissingFiles.length / BATCH_SIZE);
    setStatus(`Ready to download ${scannedMissingFiles.length} missing file(s) in ${batches} batch(es) of up to ${BATCH_SIZE}.`, 'ok');
  }
}

async function downloadAndSaveSingleFile(file) {
  if (!cachedAccessToken) {
    const err = new Error('Google Drive session expired. Please sign in with Google again.');
    err.authExpired = true;
    throw err;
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

function initDriveSyncUi() {
  const openBtn = el('btnOpenDriveSync');
  const sidebarOpenBtn = el('btnSidebarDriveSync');
  const closeBtn = el('btnCloseDriveSync');
  const signInBtn = el('btnDriveGoogleSignIn');
  const signOutBtn = el('btnDriveGoogleSignOut');
  const searchBtn = el('btnDriveFindFolder');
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
