/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  CheckCircle2,
  Download,
  ExternalLink,
  FolderArchive,
  LogOut,
  UploadCloud,
} from 'lucide-react';
import {
  fetchZipInChunks,
  getAccessToken,
  googleSignIn,
  initAuth,
  logout,
  uploadZipToDrive,
} from './lib/driveAuth';

const ZIP_PATH = '/kizuna-game-github-export.zip';
const ZIP_NAME = 'kizuna-game-github-export.zip';

export default function App() {
  const [needsAuth, setNeedsAuth] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusText, setStatusText] = useState('Ready to download or upload to Google Drive.');
  const [driveFile, setDriveFile] = useState<{
    id: string;
    name: string;
    webViewLink?: string;
  } | null>(null);
  const [errorText, setErrorText] = useState<string | null>(null);

  useEffect(() => {
    return initAuth(
      (authedUser) => {
        setUser(authedUser);
        setNeedsAuth(false);
      },
      () => {
        setUser(null);
        setNeedsAuth(true);
      }
    );
  }, []);

  const handleLogin = async () => {
    setIsLoggingIn(true);
    setErrorText(null);
    try {
      const res = await googleSignIn();
      setUser(res.user);
      setNeedsAuth(false);
    } catch (err) {
      setErrorText(err instanceof Error ? err.message : 'Google sign-in failed');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleUploadDrive = async () => {
    setBusy(true);
    setErrorText(null);
    setDriveFile(null);
    setProgress(0);
    try {
      let token = await getAccessToken();
      if (!token) {
        const res = await googleSignIn();
        setUser(res.user);
        setNeedsAuth(false);
        token = res.accessToken;
      }

      setStatusText('Preparing archive from workspace...');
      const blob = await fetchZipInChunks(ZIP_PATH, (pct) => {
        setProgress(Math.round(pct * 0.4));
      });

      setStatusText('Uploading kizuna-game-github-export.zip to Google Drive...');
      const uploaded = await uploadZipToDrive(blob, ZIP_NAME, token, (pct) => {
        setProgress(40 + Math.round(pct * 0.6));
      });

      setDriveFile(uploaded);
      setStatusText('Uploaded to your Google Drive.');
      setProgress(100);
    } catch (err) {
      setErrorText(err instanceof Error ? err.message : 'Upload failed');
      setStatusText('Upload failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleDownloadLocal = async () => {
    setBusy(true);
    setErrorText(null);
    setProgress(0);
    try {
      setStatusText('Downloading package in chunks...');
      const blob = await fetchZipInChunks(ZIP_PATH, (pct) => setProgress(pct));
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = ZIP_NAME;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      setStatusText('Download saved.');
      setProgress(100);
    } catch (err) {
      setErrorText(err instanceof Error ? err.message : 'Download failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6">
      <div className="w-full max-w-lg rounded-2xl border border-slate-800 bg-slate-900 p-7 shadow-2xl space-y-5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-sky-500/10 border border-sky-500/30 flex items-center justify-center text-sky-400">
            <FolderArchive className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg font-semibold text-white">{ZIP_NAME}</h1>
            <p className="text-xs text-slate-400">Trimmed GitHub export package (36.7 MB, 127 files)</p>
          </div>
        </div>

        <div className="space-y-2">
          <div className="h-2.5 rounded-full bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-sky-400 transition-all duration-150"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>{statusText}</span>
            <span className="font-mono">{progress}%</span>
          </div>
        </div>

        {errorText && (
          <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-300">
            {errorText}
          </div>
        )}

        {driveFile && (
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-emerald-300">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>Saved to Drive: {driveFile.name}</span>
            </div>
            <a
              href={driveFile.webViewLink || `https://drive.google.com/file/d/${driveFile.id}/view`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shrink-0"
            >
              Open in Drive
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3 pt-1">
          {needsAuth ? (
            <button
              type="button"
              onClick={handleLogin}
              disabled={isLoggingIn || busy}
              className="inline-flex items-center gap-2.5 px-4 py-2 rounded-lg bg-white hover:bg-slate-100 text-slate-900 text-sm font-medium border border-slate-300 cursor-pointer disabled:opacity-50"
            >
              <svg className="w-4 h-4" viewBox="0 0 48 48" aria-hidden="true">
                <path
                  fill="#EA4335"
                  d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                />
                <path
                  fill="#4285F4"
                  d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                />
                <path
                  fill="#FBBC05"
                  d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                />
                <path
                  fill="#34A853"
                  d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                />
              </svg>
              <span>{isLoggingIn ? 'Signing in...' : 'Sign in with Google'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleUploadDrive}
              disabled={busy}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-sm font-semibold cursor-pointer disabled:opacity-50"
            >
              <UploadCloud className="w-4 h-4" />
              <span>Upload to Google Drive</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleDownloadLocal}
            disabled={busy}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-sm font-medium border border-slate-700 cursor-pointer disabled:opacity-50"
          >
            <Download className="w-4 h-4" />
            <span>Download Zip</span>
          </button>

          {!needsAuth && (
            <button
              type="button"
              onClick={() => logout()}
              disabled={busy}
              className="ml-auto inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs text-slate-400 hover:text-slate-200 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{user?.email || 'Sign out'}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
