import express from 'express';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Serve KIZUNA_CREATOR_SANDBOX.html directly on / so the AI Studio preview opens the clean Creator Sandbox
  app.get('/', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.sendFile(path.join(process.cwd(), 'KIZUNA_CREATOR_SANDBOX.html'));
  });

  // Chunked browser downloader + Google Drive uploader for kizuna-game-github-export.zip
  app.get('/export', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Content-Type', 'text/html; charset=utf-8');

    let publicFirebaseConfig: Record<string, string> = {};
    try {
      const raw = JSON.parse(
        fs.readFileSync(path.join(process.cwd(), 'firebase-applet-config.json'), 'utf8')
      );
      publicFirebaseConfig = {
        apiKey: raw.apiKey || '',
        authDomain: raw.authDomain || '',
        projectId: raw.projectId || '',
        storageBucket: raw.storageBucket || '',
        messagingSenderId: raw.messagingSenderId || '',
        appId: raw.appId || '',
      };
    } catch {
      publicFirebaseConfig = {};
    }

    res.send(`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>Export Kizuna GitHub Zip &amp; Google Drive</title>
  <style>
    *{box-sizing:border-box}
    body{margin:0;min-height:100vh;display:grid;place-items:center;background:#090d16;color:#e2e8f0;font-family:system-ui,-apple-system,sans-serif;padding:20px}
    .card{width:min(520px,94vw);padding:28px;border-radius:14px;background:#111827;border:1px solid #1f2937;box-shadow:0 20px 50px rgba(0,0,0,.45);display:flex;flex-direction:column;gap:16px}
    .top{display:flex;justify-content:space-between;align-items:center;gap:12px}
    h1{margin:0;font-size:18px;font-weight:600;color:#f8fafc}
    .back{font-size:12px;color:#38bdf8;text-decoration:none}
    p{margin:0;font-size:13.5px;color:#94a3b8;line-height:1.5}
    .bar{height:10px;border-radius:999px;background:#1e293b;overflow:hidden}
    .fill{height:100%;width:0%;background:#38bdf8;transition:width .15s ease}
    .meta{display:flex;justify-content:space-between;font-size:12px;color:#cbd5e1}
    .actions{display:flex;flex-wrap:wrap;gap:10px;align-items:center}
    button.primary{padding:10px 16px;border-radius:8px;border:0;background:#0ea5e9;color:#fff;font-size:13px;font-weight:600;cursor:pointer}
    button.secondary{padding:10px 14px;border-radius:8px;border:1px solid #334155;background:#1e293b;color:#e2e8f0;font-size:13px;font-weight:600;cursor:pointer}
    button.ghost{padding:8px 10px;border-radius:8px;border:0;background:transparent;color:#94a3b8;font-size:12px;cursor:pointer;margin-left:auto}
    button:disabled{opacity:.5;cursor:default}
    .gsi-material-button{user-select:none;background-color:#fff;border:1px solid #747775;border-radius:8px;color:#1f1f1f;cursor:pointer;font-family:Roboto,arial,sans-serif;font-size:13px;font-weight:500;height:40px;padding:0 14px;display:inline-flex;align-items:center}
    .gsi-material-button:disabled{opacity:.5;cursor:default}
    .gsi-material-button-content-wrapper{display:flex;align-items:center;gap:10px}
    .gsi-material-button-icon{width:18px;height:18px}
    .ok-box{padding:12px 14px;border-radius:10px;background:rgba(16,185,129,.12);border:1px solid rgba(16,185,129,.35);display:none;justify-content:space-between;align-items:center;gap:10px;font-size:13px;color:#6ee7b7}
    .ok-box a{padding:7px 12px;border-radius:7px;background:#10b981;color:#052e16;font-weight:700;text-decoration:none;white-space:nowrap}
    .err-box{padding:10px 12px;border-radius:8px;background:rgba(239,68,68,.12);border:1px solid rgba(239,68,68,.35);color:#fca5a5;font-size:12.5px;display:none}
  </style>
</head>
<body>
  <div class="card">
    <div class="top">
      <h1>kizuna-game-github-export.zip</h1>
      <a class="back" href="/">Back to Sandbox</a>
    </div>
    <p id="status">Trimmed GitHub package (36.7 MB, 127 files). Sign in with Google to upload directly to Google Drive, or download locally in chunks.</p>
    <div class="bar"><div class="fill" id="fill"></div></div>
    <div class="meta">
      <span id="stageText">Idle</span>
      <span id="pct">0%</span>
    </div>
    <div class="err-box" id="errBox"></div>
    <div class="ok-box" id="okBox">
      <span id="okText">Uploaded to Google Drive</span>
      <a id="driveLink" href="#" target="_blank" rel="noreferrer">Open in Google Drive</a>
    </div>
    <div class="actions">
      <button id="btnSignIn" class="gsi-material-button" type="button">
        <div class="gsi-material-button-state"></div>
        <div class="gsi-material-button-content-wrapper">
          <div class="gsi-material-button-icon">
            <svg version="1.1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" style="display:block;">
              <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"></path>
              <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"></path>
              <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"></path>
              <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"></path>
            </svg>
          </div>
          <span class="gsi-material-button-contents">Sign in with Google</span>
        </div>
      </button>
      <button id="btnUploadDrive" class="primary" type="button" style="display:none;">Upload to Google Drive</button>
      <button id="btnDownload" class="secondary" type="button">Download Zip Locally</button>
      <button id="btnSignOut" class="ghost" type="button" style="display:none;">Sign out</button>
    </div>
  </div>

  <script type="module">
    import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js';
    import { getAuth, signInWithPopup, GoogleAuthProvider, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js';

    const SCOPES = ['https://www.googleapis.com/auth/drive.file'];
    const FIREBASE_CONFIG = ${JSON.stringify(publicFirebaseConfig)};
    const FILE = '/kizuna-game-github-export.zip';
    const FILE_NAME = 'kizuna-game-github-export.zip';

    const app = initializeApp(FIREBASE_CONFIG);
    const auth = getAuth(app);
    const provider = new GoogleAuthProvider();
    for (const s of SCOPES) provider.addScope(s);

    let isSigningIn = false;
    let cachedAccessToken = null;
    let busy = false;

    const btnSignIn = document.getElementById('btnSignIn');
    const btnUploadDrive = document.getElementById('btnUploadDrive');
    const btnDownload = document.getElementById('btnDownload');
    const btnSignOut = document.getElementById('btnSignOut');
    const fillEl = document.getElementById('fill');
    const pctEl = document.getElementById('pct');
    const stageEl = document.getElementById('stageText');
    const errBox = document.getElementById('errBox');
    const okBox = document.getElementById('okBox');
    const okText = document.getElementById('okText');
    const driveLink = document.getElementById('driveLink');

    const setProgress = (pct, label) => {
      fillEl.style.width = pct + '%';
      pctEl.textContent = pct + '%';
      if (label) stageEl.textContent = label;
    };

    const showErr = (msg) => {
      errBox.style.display = msg ? 'block' : 'none';
      errBox.textContent = msg || '';
    };

    const syncAuthUI = (authed, email) => {
      btnSignIn.style.display = authed ? 'none' : 'inline-flex';
      btnUploadDrive.style.display = authed ? 'inline-block' : 'none';
      btnSignOut.style.display = authed ? 'inline-block' : 'none';
      if (authed && email) btnSignOut.textContent = 'Sign out (' + email + ')';
    };

    onAuthStateChanged(auth, (user) => {
      if (user && cachedAccessToken) {
        syncAuthUI(true, user.email);
      } else {
        if (!isSigningIn) cachedAccessToken = null;
        syncAuthUI(false);
      }
    });

    async function fetchZipInChunks(onProg) {
      const CHUNK = 4 * 1024 * 1024;
      const first = await fetch(FILE, { headers: { Range: 'bytes=0-' + (CHUNK - 1) } });
      if (!first.ok) throw new Error('HTTP ' + first.status);
      const cr = first.headers.get('Content-Range') || '';
      const totalMatch = cr.match(/\\/(\\d+)$/);
      const total = totalMatch ? Number(totalMatch[1]) : Number(first.headers.get('Content-Length') || 0);
      const parts = [await first.arrayBuffer()];
      let loaded = parts[0].byteLength;
      onProg(total ? Math.min(100, Math.round((loaded / total) * 100)) : 100);
      while (total && loaded < total) {
        const end = Math.min(total - 1, loaded + CHUNK - 1);
        const res = await fetch(FILE, { headers: { Range: 'bytes=' + loaded + '-' + end } });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const buf = await res.arrayBuffer();
        parts.push(buf);
        loaded += buf.byteLength;
        onProg(Math.min(100, Math.round((loaded / total) * 100)));
      }
      return new Blob(parts, { type: 'application/zip' });
    }

    async function uploadToDrive(blob, token, onProg) {
      const initRes = await fetch(
        'https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=id,name,webViewLink',
        {
          method: 'POST',
          headers: {
            Authorization: 'Bearer ' + token,
            'Content-Type': 'application/json; charset=UTF-8',
            'X-Upload-Content-Type': 'application/zip',
            'X-Upload-Content-Length': String(blob.size),
          },
          body: JSON.stringify({
            name: FILE_NAME,
            mimeType: 'application/zip',
            description: 'Kizuna trimmed game and creator sandbox GitHub export',
          }),
        }
      );
      if (!initRes.ok) {
        throw new Error('Drive init failed (' + initRes.status + '): ' + (await initRes.text()));
      }
      const uploadUrl = initRes.headers.get('Location');
      if (!uploadUrl) throw new Error('Missing Drive resumable upload URL');

      const CHUNK = 8 * 1024 * 1024;
      let offset = 0;
      let uploaded = null;
      while (offset < blob.size) {
        const end = Math.min(blob.size, offset + CHUNK);
        const putRes = await fetch(uploadUrl, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/zip',
            'Content-Range': 'bytes ' + offset + '-' + (end - 1) + '/' + blob.size,
          },
          body: blob.slice(offset, end),
        });
        if (putRes.status === 308) {
          offset = end;
          onProg(Math.min(99, Math.round((offset / blob.size) * 100)));
          continue;
        }
        if (!putRes.ok) {
          throw new Error('Drive upload failed (' + putRes.status + '): ' + (await putRes.text()));
        }
        uploaded = await putRes.json();
        offset = blob.size;
        onProg(100);
      }
      return uploaded;
    }

    async function runDriveUpload() {
      if (busy) return;
      busy = true;
      showErr('');
      okBox.style.display = 'none';
      btnSignIn.disabled = btnUploadDrive.disabled = btnDownload.disabled = true;
      try {
        if (!cachedAccessToken) {
          isSigningIn = true;
          const res = await signInWithPopup(auth, provider);
          const cred = GoogleAuthProvider.credentialFromResult(res);
          if (!cred || !cred.accessToken) throw new Error('Could not obtain Google Drive token');
          cachedAccessToken = cred.accessToken;
          syncAuthUI(true, res.user && res.user.email);
        }
        setProgress(0, 'Preparing zip archive...');
        const blob = await fetchZipInChunks((p) => setProgress(Math.round(p * 0.4), 'Staging archive...'));
        setProgress(40, 'Uploading to Google Drive...');
        const file = await uploadToDrive(blob, cachedAccessToken, (p) => setProgress(40 + Math.round(p * 0.6), 'Uploading to Google Drive...'));
        setProgress(100, 'Uploaded to Google Drive');
        okText.textContent = 'Saved in Google Drive: ' + file.name;
        driveLink.href = file.webViewLink || ('https://drive.google.com/file/d/' + file.id + '/view');
        okBox.style.display = 'flex';
      } catch (err) {
        showErr(err && err.message ? err.message : String(err));
        setProgress(0, 'Error');
      } finally {
        isSigningIn = false;
        busy = false;
        btnSignIn.disabled = btnUploadDrive.disabled = btnDownload.disabled = false;
      }
    }

    btnSignIn.addEventListener('click', runDriveUpload);
    btnUploadDrive.addEventListener('click', runDriveUpload);

    btnDownload.addEventListener('click', async () => {
      if (busy) return;
      busy = true;
      showErr('');
      btnSignIn.disabled = btnUploadDrive.disabled = btnDownload.disabled = true;
      try {
        setProgress(0, 'Downloading package...');
        const blob = await fetchZipInChunks((p) => setProgress(p, 'Downloading package...'));
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = FILE_NAME;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 60000);
        setProgress(100, 'Downloaded locally');
      } catch (err) {
        showErr(err && err.message ? err.message : String(err));
      } finally {
        busy = false;
        btnSignIn.disabled = btnUploadDrive.disabled = btnDownload.disabled = false;
      }
    });

    btnSignOut.addEventListener('click', async () => {
      await auth.signOut();
      cachedAccessToken = null;
      syncAuthUI(false);
    });
  </script>
</body>
</html>`);
  });

  app.use(express.static(path.join(process.cwd(), 'public')));
  app.use(express.static(process.cwd()));

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Kizuna playable arena running on http://localhost:${PORT}`);
  });
}

startServer();
