import { initializeApp } from 'firebase/app';
import {
  getAuth,
  signInWithPopup,
  GoogleAuthProvider,
  onAuthStateChanged,
  type User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

export const SCOPES = ['https://www.googleapis.com/auth/drive.file'];

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

const provider = new GoogleAuthProvider();
for (const scope of SCOPES) {
  provider.addScope(scope);
}

let isSigningIn = false;
let cachedAccessToken: string | null = null;

export const initAuth = (
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: () => void
) => {
  return onAuthStateChanged(auth, async (user: User | null) => {
    if (user) {
      if (cachedAccessToken) {
        if (onAuthSuccess) onAuthSuccess(user, cachedAccessToken);
      } else if (!isSigningIn) {
        cachedAccessToken = null;
        if (onAuthFailure) onAuthFailure();
      }
    } else {
      cachedAccessToken = null;
      if (onAuthFailure) onAuthFailure();
    }
  });
};

export const googleSignIn = async (): Promise<{ user: User; accessToken: string }> => {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Failed to obtain Google Drive access token');
    }
    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } finally {
    isSigningIn = false;
  }
};

export const getAccessToken = async (): Promise<string | null> => {
  return cachedAccessToken;
};

export const logout = async () => {
  await auth.signOut();
  cachedAccessToken = null;
};

export const fetchZipInChunks = async (
  url: string,
  onProgress?: (pct: number, loaded: number, total: number) => void
): Promise<Blob> => {
  const CHUNK = 4 * 1024 * 1024;
  const first = await fetch(url, { headers: { Range: `bytes=0-${CHUNK - 1}` } });
  if (!first.ok) throw new Error(`HTTP ${first.status}`);
  const cr = first.headers.get('Content-Range') || '';
  const m = cr.match(/\/(\d+)$/);
  const total = m ? Number(m[1]) : Number(first.headers.get('Content-Length') || 0);
  const parts: ArrayBuffer[] = [await first.arrayBuffer()];
  let loaded = parts[0].byteLength;
  onProgress?.(total ? Math.min(100, Math.round((loaded / total) * 100)) : 100, loaded, total);

  while (total && loaded < total) {
    const end = Math.min(total - 1, loaded + CHUNK - 1);
    const res = await fetch(url, { headers: { Range: `bytes=${loaded}-${end}` } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const buf = await res.arrayBuffer();
    parts.push(buf);
    loaded += buf.byteLength;
    onProgress?.(Math.min(100, Math.round((loaded / total) * 100)), loaded, total);
  }

  return new Blob(parts, { type: 'application/zip' });
};

export const uploadZipToDrive = async (
  blob: Blob,
  fileName: string,
  accessToken: string,
  onProgress?: (pct: number) => void
): Promise<{ id: string; name: string; webViewLink?: string }> => {
  const initRes = await fetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=id,name,webViewLink',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json; charset=UTF-8',
        'X-Upload-Content-Type': 'application/zip',
        'X-Upload-Content-Length': String(blob.size),
      },
      body: JSON.stringify({
        name: fileName,
        mimeType: 'application/zip',
        description: 'Kizuna trimmed game and creator sandbox GitHub export',
      }),
    }
  );
  if (!initRes.ok) {
    const errText = await initRes.text();
    throw new Error(`Drive upload init failed (${initRes.status}): ${errText}`);
  }
  const uploadUrl = initRes.headers.get('Location');
  if (!uploadUrl) {
    throw new Error('Missing resumable upload Location header from Google Drive');
  }

  const CHUNK = 8 * 1024 * 1024;
  let offset = 0;
  let finalData: { id: string; name: string; webViewLink?: string } | null = null;

  while (offset < blob.size) {
    const end = Math.min(blob.size, offset + CHUNK);
    const slice = blob.slice(offset, end);
    const putRes = await fetch(uploadUrl, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/zip',
        'Content-Range': `bytes ${offset}-${end - 1}/${blob.size}`,
      },
      body: slice,
    });

    if (putRes.status === 308) {
      offset = end;
      onProgress?.(Math.min(99, Math.round((offset / blob.size) * 100)));
      continue;
    }
    if (!putRes.ok) {
      const errText = await putRes.text();
      throw new Error(`Drive chunk upload failed (${putRes.status}): ${errText}`);
    }
    finalData = await putRes.json();
    offset = blob.size;
    onProgress?.(100);
  }

  if (!finalData) {
    throw new Error('Drive upload finished without file metadata');
  }
  return finalData;
};
