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

  onAuthStateChanged(auth, (user) => {
    if (user && cachedAccessToken) {
      setAuthUi(true, user.email || user.displayName || 'Google User');
    } else if (!isSigningIn) {
      cachedAccessToken = null;
      setAuthUi(false);
    }
  });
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
    setStatus('Connected to Google Drive. Searching for "kizuna 2" folder...', 'ok');
    await findKizunaFolder();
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

async function apiPost(url, body) {
  if (!cachedAccessToken) {
    setAuthUi(false);
    throw new Error('Please sign in with Google first.');
  }
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${cachedAccessToken}`,
    },
    body: JSON.stringify(body),
  });
  if (res.status === 401) {
    cachedAccessToken = null;
    setAuthUi(false);
    throw new Error('Google Drive session expired. Please sign in with Google again.');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

async function findKizunaFolder() {
  const queryInput = el('txtDriveFolderQuery');
  const query = (queryInput?.value || 'kizuna 2').trim();
  setStatus(`Searching Google Drive for "${query}"...`);
  const data = await apiPost('/api/drive/find-folder', { query });
  const folders = data.folders || [];
  const sel = el('selDriveFolder');
  if (!sel) return;
  sel.innerHTML = '';

  if (folders.length === 0) {
    activeFolderId = null;
    setStatus(`No folders matching "${query}" found in Google Drive.`, 'error');
    return;
  }

  for (const f of folders) {
    const opt = document.createElement('option');
    opt.value = f.id;
    opt.textContent = `${f.name} (${f.id.slice(0, 8)}...)`;
    sel.appendChild(opt);
  }
  activeFolderId = folders[0].id;
  setStatus(`Found ${folders.length} matching folder(s). Click "Scan Missing Files" to compare against workspace.`, 'ok');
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

  setStatus('Scanning folder recursively in Google Drive (100 entries/page)...');
  const data = await apiPost('/api/drive/scan-folder', { folderId });
  scannedMissingFiles = data.missingFiles || [];
  const total = data.totalRemoteFiles || 0;
  const existing = data.existingCount || 0;

  const summaryEl = el('driveScanSummary');
  if (summaryEl) {
    summaryEl.textContent = `Drive files: ${total} · Already local: ${existing} · Missing: ${scannedMissingFiles.length}`;
  }

  if (scannedMissingFiles.length === 0) {
    setStatus('All files from this Google Drive folder are already present locally!', 'ok');
  } else {
    if (dlBtn) dlBtn.disabled = false;
    const batches = Math.ceil(scannedMissingFiles.length / BATCH_SIZE);
    setStatus(`Ready to download ${scannedMissingFiles.length} missing file(s) in ${batches} batch(es) of up to ${BATCH_SIZE}.`, 'ok');
  }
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

  try {
    for (let i = 0; i < totalBatches; i++) {
      const batch = scannedMissingFiles.slice(i * BATCH_SIZE, (i + 1) * BATCH_SIZE);
      setStatus(`Downloading batch ${i + 1} of ${totalBatches} (${batch.length} files)...`);
      const res = await apiPost('/api/drive/download-batch', { files: batch });
      totalDownloaded += res.downloaded || 0;
      totalSkipped += res.skipped || 0;
      totalFailed += (res.failed || []).length;

      const processed = Math.min(total, (i + 1) * BATCH_SIZE);
      const pct = Math.round((processed / total) * 100);
      if (progressBar) progressBar.style.width = `${pct}%`;
      if (progressText) {
        progressText.textContent = `${processed}/${total} processed (${totalDownloaded} downloaded, ${totalSkipped} skipped, ${totalFailed} failed)`;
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
  if (closeBtn) closeBtn.addEventListener('click', closeDriveModal);
  if (modal) {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeDriveModal();
    });
  }
  if (signInBtn) signInBtn.addEventListener('click', handleGoogleSignIn);
  if (signOutBtn) signOutBtn.addEventListener('click', handleGoogleSignOut);
  if (searchBtn) searchBtn.addEventListener('click', () => findKizunaFolder().catch((e) => setStatus(e.message, 'error')));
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
