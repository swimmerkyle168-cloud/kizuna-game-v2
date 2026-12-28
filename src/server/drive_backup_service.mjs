import path from 'node:path';
import { spawn, execFile } from 'node:child_process';

const ROOT_DIR = process.cwd();
export const CHUNK_SIZE = 8 * 1024 * 1024; // 8MB per chunk (multiple of 256KB required by Google Drive API)

let currentBackupJob = {
  id: null,
  status: 'idle', // 'idle' | 'creating_folder' | 'uploading_zip' | 'uploading_manifest' | 'completed' | 'failed'
  stageText: '',
  percent: 0,
  folderId: null,
  folderName: null,
  folderUrl: null,
  zipFileName: null,
  zipFileId: null,
  filesCount: 0,
  mirroredGithubFiles: 0,
  uncompressedBytes: 0,
  compressedBytes: 0,
  bytesUploaded: 0,
  includeVideos: false,
  changedOnly: false,
  mode: 'full',
  newFilesCount: 0,
  modifiedFilesCount: 0,
  deletedFilesCount: 0,
  baselineSavedAt: null,
  startedAt: 0,
  finishedAt: 0,
  error: null,
  errorCode: null,
};

export function getBackupJobStatus() {
  return { ...currentBackupJob };
}

export function formatBytes(bytes) {
  const n = Number(bytes) || 0;
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  if (n < 1024 * 1024 * 1024) return `${(n / (1024 * 1024)).toFixed(1)} MB`;
  return `${(n / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

export function sanitizeFolderName(rawName, timestamp = '') {
  const ts = timestamp || new Date().toISOString().replace(/[:.]/g, '-').slice(0, 16);
  const cleaned = typeof rawName === 'string'
    ? rawName.trim().replace(/[<>:"/\\|?*\u0000-\u001f]/g, '_').slice(0, 120)
    : '';
  return cleaned || `KIZUNA_GITHUB_UPDATE_${ts}`;
}

export function buildGithubPushReadme({
  folderName,
  zipFileName,
  filesCount,
  mirroredGithubFiles,
  uncompressedBytes,
  compressedBytes,
  includeVideos,
  mode = 'full',
  baselineSavedAt = null,
  newFilesCount = 0,
  modifiedFilesCount = 0,
  deletedFiles = [],
  folders = [],
}) {
  const folderLines = folders
    .slice(0, 20)
    .map((f) => `- ${String(f.name).padEnd(22)} ${String(f.files).padStart(5)} files  (${formatBytes(f.bytes)})`)
    .join('\n');
  const isDelta = mode === 'changed_only';
  const modeLabel = isDelta
    ? `Incremental Changes Only (since ${baselineSavedAt || 'last saved baseline'}: ${newFilesCount} new, ${modifiedFilesCount} modified, ${deletedFiles.length} deleted)`
    : `Full Workspace Snapshot (${includeVideos ? 'Includes Reference Media' : 'Code & Assets — Large Reference Videos Excluded'})`;
  const deletedSection = (isDelta && deletedFiles.length > 0)
    ? `\n## Files Deleted Since Last Baseline (remove these in your local repo)\n${deletedFiles.slice(0, 80).map((p) => `- ${p}`).join('\n')}${deletedFiles.length > 80 ? `\n- ...and ${deletedFiles.length - 80} more (see BACKUP_MANIFEST.json)` : ''}\n`
    : '';

  return `# ${folderName}
Created: ${new Date().toUTCString()}
Package Type: ${modeLabel}
Total Files Packaged: ${Number(filesCount || 0).toLocaleString()}
Mirrored .github/ Copies in github-backup/: ${Number(mirroredGithubFiles || 0).toLocaleString()}
Uncompressed Size: ${formatBytes(uncompressedBytes)}
Zip Archive: ${zipFileName} (${formatBytes(compressedBytes)})

## Included Folders
${folderLines || '- All tracked workspace folders'}
${deletedSection}
## How to Push These Updates to GitHub
1. Download '${zipFileName}' from this Google Drive folder.
2. Extract it into your local GitHub repo clone folder (overwriting updated files):
   unzip -o ${zipFileName} -d /path/to/your/kizuna-repo
3. Review and commit all changes:
   cd /path/to/your/kizuna-repo
   git status
   git add .
   git commit -m "Sync KIZUNA workspace updates"
   git push
4. Note: All files from '.github/' are preserved in '.github/' AND also mirrored
   inside 'github-backup/' in case a web upload tool restricts '.github/' paths.
5. To run locally after extracting:
   npm install
   npm run dev
`;
}

function classifyDriveError(status, errText, fallbackPrefix) {
  const snippet = String(errText || '').slice(0, 260);
  if (status === 401) {
    const err = new Error('Your Google Drive session expired. Click "Sign in with Google & Upload to Drive" again.');
    err.code = 'DRIVE_AUTH_EXPIRED';
    return err;
  }
  if (status === 403 && /insufficient|scope|permission/i.test(snippet)) {
    const err = new Error('Google Drive write permission was not checked. Sign out, sign in again, and make sure the Google Drive checkbox is checked.');
    err.code = 'DRIVE_SCOPE_MISSING';
    return err;
  }
  const err = new Error(`${fallbackPrefix} (HTTP ${status}): ${snippet || 'Unexpected Drive API error'}`);
  err.code = 'DRIVE_API_ERROR';
  return err;
}

/**
 * Returns live workspace file counts, baseline diff stats & folder breakdown using create_backup_zip.py --summary.
 */
export function getBackupPreview(includeVideos = false, opts = {}) {
  const changedOnly = Boolean(opts?.changedOnly);
  return new Promise((resolve, reject) => {
    const scriptPath = path.resolve(ROOT_DIR, 'scripts', 'tools', 'create_backup_zip.py');
    const args = [scriptPath, '--root', ROOT_DIR, '--summary'];
    if (includeVideos) args.push('--include-videos');
    if (changedOnly) args.push('--changed-only');

    execFile('python3', args, { cwd: ROOT_DIR, maxBuffer: 8 * 1024 * 1024 }, (err, stdout, stderr) => {
      if (err) {
        return reject(new Error(`Workspace scan failed: ${stderr || err.message}`));
      }
      try {
        const parsed = JSON.parse(String(stdout || '').trim());
        resolve(parsed);
      } catch (parseErr) {
        reject(new Error(`Invalid scan response: ${parseErr.message}`));
      }
    });
  });
}

/**
 * Atomically saves the current workspace SHA-256 snapshot to GITHUB_SYNC_BASELINE.json
 * so future "Only New & Changed Files" exports include only modified/new files.
 */
export function saveSyncBaseline({ includeVideos = false, note = '' } = {}) {
  return new Promise((resolve, reject) => {
    const scriptPath = path.resolve(ROOT_DIR, 'scripts', 'tools', 'create_backup_zip.py');
    const args = [scriptPath, '--root', ROOT_DIR, '--save-baseline'];
    if (includeVideos) args.push('--include-videos');
    if (note) args.push('--note', String(note).slice(0, 140));

    execFile('python3', args, { cwd: ROOT_DIR, maxBuffer: 4 * 1024 * 1024 }, (err, stdout, stderr) => {
      if (err) {
        return reject(new Error(`Baseline save failed: ${stderr || err.message}`));
      }
      try {
        resolve(JSON.parse(String(stdout || '').trim()));
      } catch (parseErr) {
        reject(new Error(`Invalid baseline response: ${parseErr.message}`));
      }
    });
  });
}

/**
 * Creates a dedicated folder in Google Drive ("My Drive" root).
 */
export async function createDriveFolder(authHeader, folderName) {
  const url = 'https://www.googleapis.com/drive/v3/files?supportsAllDrives=true&fields=id,name,webViewLink';
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: authHeader,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      name: folderName,
      mimeType: 'application/vnd.google-apps.folder',
      description: 'KIZUNA / Anvil2D GitHub-ready workspace update backup',
    }),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw classifyDriveError(response.status, errText, 'Google Drive folder creation failed');
  }

  const folderData = await response.json();
  return {
    id: folderData.id,
    name: folderData.name,
    folderUrl: folderData.webViewLink || `https://drive.google.com/drive/folders/${folderData.id}`,
  };
}

/**
 * Uploads a small text or JSON file using Google Drive multipart upload.
 */
export async function uploadSimpleFile(authHeader, folderId, fileName, mimeType, content) {
  const boundary = '-------KizunaDriveMultipartBoundary' + Date.now();
  const metadata = JSON.stringify({
    name: fileName,
    parents: [folderId],
  });

  const head = Buffer.from(
    `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${metadata}\r\n` +
      `--${boundary}\r\nContent-Type: ${mimeType}\r\n\r\n`,
    'utf8',
  );
  const bodyContent = typeof content === 'string' ? Buffer.from(content, 'utf8') : content;
  const tail = Buffer.from(`\r\n--${boundary}--`, 'utf8');
  const bodyBuffer = Buffer.concat([head, bodyContent, tail]);

  const url = 'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&supportsAllDrives=true&fields=id,name';
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: authHeader,
      'Content-Type': `multipart/related; boundary=${boundary}`,
      'Content-Length': String(bodyBuffer.length),
    },
    body: bodyBuffer,
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw classifyDriveError(response.status, errText, `Upload of ${fileName} failed`);
  }

  return response.json();
}

/**
 * Initiates a Google Drive resumable upload session without needing total size upfront.
 */
export async function initiateDriveResumableSession(authHeader, folderId, fileName, mimeType) {
  const initUrl = 'https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&supportsAllDrives=true&fields=id,name,webViewLink';
  const initResponse = await fetch(initUrl, {
    method: 'POST',
    headers: {
      Authorization: authHeader,
      'Content-Type': 'application/json; charset=UTF-8',
      'X-Upload-Content-Type': mimeType,
    },
    body: JSON.stringify({
      name: fileName,
      parents: [folderId],
      description: 'KIZUNA / Anvil2D GitHub-ready workspace archive',
    }),
  });

  if (!initResponse.ok) {
    const errText = await initResponse.text().catch(() => '');
    throw classifyDriveError(initResponse.status, errText, 'Failed to initiate Google Drive resumable upload');
  }

  const sessionUri = initResponse.headers.get('Location');
  if (!sessionUri) {
    throw new Error('Google Drive did not return a resumable upload session URL.');
  }
  return sessionUri;
}

async function defaultPutChunk(sessionUri, chunkBuf, contentRange, mimeType) {
  let retries = 0;
  while (retries < 4) {
    try {
      const resp = await fetch(sessionUri, {
        method: 'PUT',
        headers: {
          'Content-Length': String(chunkBuf.length),
          'Content-Range': contentRange,
          'Content-Type': mimeType,
        },
        body: chunkBuf,
      });

      if (resp.status === 308 || resp.status === 200 || resp.status === 201) {
        const json = resp.status === 308 ? null : await resp.json().catch(() => ({}));
        return { status: resp.status, data: json };
      }
      if (resp.status >= 500 || resp.status === 429) {
        retries++;
        await new Promise((r) => setTimeout(r, 1000 * Math.pow(2, retries)));
        continue;
      }
      const errText = await resp.text().catch(() => '');
      throw classifyDriveError(resp.status, errText, 'Google Drive chunk upload error');
    } catch (err) {
      if (err?.code === 'DRIVE_AUTH_EXPIRED' || err?.code === 'DRIVE_SCOPE_MISSING' || err?.code === 'DRIVE_API_ERROR') {
        throw err;
      }
      retries++;
      if (retries >= 4) throw err;
      await new Promise((r) => setTimeout(r, 1000 * Math.pow(2, retries)));
    }
  }
  throw new Error('Google Drive chunk upload failed after retries.');
}

/**
 * Zero-disk streaming uploader for Google Drive Resumable Upload.
 * Holds strictly > chunkSize before flushing intermediate chunks with `/*`,
 * guaranteeing every intermediate chunk is a multiple of chunkSize (256KB+)
 * and the final chunk is always non-empty with exact `/${totalBytes}`.
 */
export async function uploadResumableStream({
  sessionUri,
  readableStream,
  mimeType = 'application/zip',
  chunkSize = CHUNK_SIZE,
  putChunkFn = defaultPutChunk,
  onProgress,
}) {
  let pendingChunks = [];
  let pendingLen = 0;
  let offset = 0;
  let finalResult = null;

  function takeBytes(count) {
    const merged = pendingChunks.length === 1 ? pendingChunks[0] : Buffer.concat(pendingChunks, pendingLen);
    const out = merged.subarray(0, count);
    const rest = merged.subarray(count);
    pendingChunks = rest.length > 0 ? [rest] : [];
    pendingLen = rest.length;
    return out;
  }

  for await (const rawPiece of readableStream) {
    const piece = Buffer.isBuffer(rawPiece) ? rawPiece : Buffer.from(rawPiece);
    if (piece.length === 0) continue;
    pendingChunks.push(piece);
    pendingLen += piece.length;

    // Strictly `>` guarantees at least 1 byte remains for the final chunk
    while (pendingLen > chunkSize) {
      const chunk = takeBytes(chunkSize);
      const start = offset;
      const end = offset + chunk.length - 1;
      await putChunkFn(sessionUri, chunk, `bytes ${start}-${end}/*`, mimeType);
      offset += chunk.length;
      if (typeof onProgress === 'function') {
        onProgress({ uploadedBytes: offset });
      }
    }
  }

  // Stream reached EOF: flush remaining bytes, sending exact total on the last chunk
  const totalBytes = offset + pendingLen;
  if (totalBytes === 0) {
    throw new Error('Archive stream produced 0 bytes.');
  }

  while (pendingLen > chunkSize) {
    const chunk = takeBytes(chunkSize);
    const start = offset;
    const end = offset + chunk.length - 1;
    await putChunkFn(sessionUri, chunk, `bytes ${start}-${end}/${totalBytes}`, mimeType);
    offset += chunk.length;
    if (typeof onProgress === 'function') {
      onProgress({ uploadedBytes: offset });
    }
  }

  if (pendingLen > 0) {
    const finalChunk = takeBytes(pendingLen);
    const start = offset;
    const end = offset + finalChunk.length - 1;
    const res = await putChunkFn(sessionUri, finalChunk, `bytes ${start}-${end}/${totalBytes}`, mimeType);
    offset += finalChunk.length;
    finalResult = res?.data || { id: null };
    if (typeof onProgress === 'function') {
      onProgress({ uploadedBytes: offset, totalBytes });
    }
  }

  return { uploadedBytes: totalBytes, file: finalResult };
}

/**
 * Initiates zero-RAM streaming workspace backup into a single Google Drive folder.
 */
export async function startBackupJob({ authHeader, folderName, includeVideos = false, changedOnly = false }) {
  if (
    currentBackupJob.status !== 'idle' &&
    currentBackupJob.status !== 'completed' &&
    currentBackupJob.status !== 'failed'
  ) {
    return { alreadyRunning: true, job: { ...currentBackupJob } };
  }

  const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 16);
  const safeFolderName = sanitizeFolderName(folderName, timestamp);
  const zipPrefix = changedOnly ? 'KIZUNA_GITHUB_CHANGES' : 'KIZUNA_GITHUB_UPDATE';
  const zipFileName = `${zipPrefix}_${timestamp}.zip`;

  currentBackupJob = {
    id: `backup_${Date.now()}`,
    status: 'creating_folder',
    stageText: `Connecting to Google Drive and creating folder "${safeFolderName}"...`,
    percent: 4,
    folderId: null,
    folderName: safeFolderName,
    folderUrl: null,
    zipFileName,
    zipFileId: null,
    filesCount: 0,
    mirroredGithubFiles: 0,
    uncompressedBytes: 0,
    compressedBytes: 0,
    bytesUploaded: 0,
    includeVideos: Boolean(includeVideos),
    changedOnly: Boolean(changedOnly),
    mode: changedOnly ? 'changed_only' : 'full',
    newFilesCount: 0,
    modifiedFilesCount: 0,
    deletedFilesCount: 0,
    baselineSavedAt: null,
    startedAt: Date.now(),
    finishedAt: 0,
    error: null,
    errorCode: null,
  };

  (async () => {
    let pyProc = null;
    try {
      // Pre-check incremental diff so we fail fast instead of creating an empty Drive folder
      if (changedOnly) {
        const preview = await getBackupPreview(Boolean(includeVideos), { changedOnly: true });
        if (preview.totalFiles === 0 && (preview.deletedFilesCount || 0) === 0) {
          throw Object.assign(new Error('No new or modified files since the last saved GitHub sync baseline.'), { code: 'NO_CHANGES' });
        }
        currentBackupJob.mode = preview.mode || 'changed_only';
        currentBackupJob.newFilesCount = preview.newFilesCount || 0;
        currentBackupJob.modifiedFilesCount = preview.modifiedFilesCount || 0;
        currentBackupJob.deletedFilesCount = preview.deletedFilesCount || 0;
      }

      // Step 1: Verify Google Drive token & create folder first (fast fail on auth issues)
      const folderInfo = await createDriveFolder(authHeader, safeFolderName);
      currentBackupJob.folderId = folderInfo.id;
      currentBackupJob.folderUrl = folderInfo.folderUrl;

      // Step 2: Initiate Google Drive Resumable Upload session
      currentBackupJob.status = 'uploading_zip';
      currentBackupJob.percent = 8;
      currentBackupJob.stageText = `Opening direct stream to Google Drive for ${zipFileName}...`;

      const sessionUri = await initiateDriveResumableSession(
        authHeader,
        folderInfo.id,
        zipFileName,
        'application/zip',
      );

      // Step 3: Spawn zero-RAM Python ZIP streamer (stdout = ZIP bytes, stderr = JSON progress)
      const scriptPath = path.resolve(ROOT_DIR, 'scripts', 'tools', 'create_backup_zip.py');
      const args = [scriptPath, '--root', ROOT_DIR, '--stream'];
      if (includeVideos) args.push('--include-videos');
      if (changedOnly) args.push('--changed-only');

      pyProc = spawn('python3', args, { cwd: ROOT_DIR, stdio: ['ignore', 'pipe', 'pipe'] });

      let scanInfo = { totalFiles: 0, totalUncompressedBytes: 0, folders: [] };
      let completeStats = null;
      let stderrBuf = '';
      let rawStderrErr = '';

      pyProc.stderr.on('data', (chunk) => {
        stderrBuf += chunk.toString('utf8');
        const lines = stderrBuf.split('\n');
        stderrBuf = lines.pop() || '';
        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed) continue;
          if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
            try {
              const evt = JSON.parse(trimmed);
              if (evt.type === 'SCAN') {
                scanInfo = evt;
                currentBackupJob.filesCount = evt.totalFiles || 0;
                currentBackupJob.uncompressedBytes = evt.totalUncompressedBytes || 0;
              } else if (evt.type === 'PROGRESS') {
                const packPct = Number(evt.percent) || 0;
                currentBackupJob.percent = Math.min(92, Math.max(10, 10 + Math.round(packPct * 0.82)));
                currentBackupJob.stageText = `Streaming to Drive: ${evt.filesProcessed}/${evt.totalFiles} files · ${formatBytes(currentBackupJob.bytesUploaded)} uploaded...`;
              } else if (evt.type === 'COMPLETE') {
                completeStats = evt;
              }
            } catch (_) {}
          } else {
            rawStderrErr += trimmed + '\n';
          }
        }
      });

      const pyExitPromise = new Promise((resolve, reject) => {
        pyProc.on('error', (err) => reject(new Error(`Archive process failed: ${err.message}`)));
        pyProc.on('close', (code) => {
          if (stderrBuf.trim().startsWith('{') && stderrBuf.trim().endsWith('}')) {
            try {
              const evt = JSON.parse(stderrBuf.trim());
              if (evt.type === 'COMPLETE') completeStats = evt;
            } catch (_) {}
          }
          if (code === 0) resolve();
          else reject(new Error(`Archive stream exited with code ${code}: ${rawStderrErr.slice(0, 240)}`));
        });
      });

      const streamResult = await uploadResumableStream({
        sessionUri,
        readableStream: pyProc.stdout,
        mimeType: 'application/zip',
        chunkSize: CHUNK_SIZE,
        onProgress: ({ uploadedBytes }) => {
          currentBackupJob.bytesUploaded = uploadedBytes;
          currentBackupJob.compressedBytes = uploadedBytes;
        },
      });

      await pyExitPromise;

      currentBackupJob.zipFileId = streamResult?.file?.id || null;
      currentBackupJob.compressedBytes = streamResult.uploadedBytes;
      currentBackupJob.bytesUploaded = streamResult.uploadedBytes;
      currentBackupJob.filesCount = completeStats?.files || scanInfo.totalFiles || 0;
      currentBackupJob.mirroredGithubFiles = completeStats?.mirroredGithubFiles || 0;
      currentBackupJob.uncompressedBytes = completeStats?.uncompressedBytes || scanInfo.totalUncompressedBytes || 0;

      // Step 4: Upload README & Manifest into the same Google Drive folder
      currentBackupJob.status = 'uploading_manifest';
      currentBackupJob.percent = 95;
      currentBackupJob.stageText = 'Uploading GitHub sync instructions & file manifest...';

      const foldersList = completeStats?.folders || scanInfo.folders || [];
      const resolvedMode = completeStats?.mode || scanInfo.mode || currentBackupJob.mode;
      const newCount = completeStats?.newFilesCount ?? scanInfo.newFilesCount ?? 0;
      const modCount = completeStats?.modifiedFilesCount ?? scanInfo.modifiedFilesCount ?? 0;
      const deletedList = Array.isArray(completeStats?.deletedFiles) ? completeStats.deletedFiles : [];
      currentBackupJob.mode = resolvedMode;
      currentBackupJob.newFilesCount = newCount;
      currentBackupJob.modifiedFilesCount = modCount;
      currentBackupJob.deletedFilesCount = deletedList.length;

      const readmeContent = buildGithubPushReadme({
        folderName: safeFolderName,
        zipFileName,
        filesCount: currentBackupJob.filesCount,
        mirroredGithubFiles: currentBackupJob.mirroredGithubFiles,
        uncompressedBytes: currentBackupJob.uncompressedBytes,
        compressedBytes: currentBackupJob.compressedBytes,
        includeVideos: Boolean(includeVideos),
        mode: resolvedMode,
        baselineSavedAt: completeStats?.baselineSavedAt || scanInfo.baselineSavedAt || null,
        newFilesCount: newCount,
        modifiedFilesCount: modCount,
        deletedFiles: deletedList,
        folders: foldersList,
      });

      await uploadSimpleFile(
        authHeader,
        folderInfo.id,
        'README_HOW_TO_PUSH_TO_GITHUB.txt',
        'text/plain',
        readmeContent,
      );

      const manifestContent = JSON.stringify(
        {
          backupId: currentBackupJob.id,
          createdAt: new Date().toISOString(),
          mode: resolvedMode,
          baselineSource: completeStats?.baselineSource || scanInfo.baselineSource || 'none',
          baselineSavedAt: completeStats?.baselineSavedAt || scanInfo.baselineSavedAt || null,
          folderName: safeFolderName,
          folderId: folderInfo.id,
          archiveFileName: zipFileName,
          filesArchived: currentBackupJob.filesCount,
          mirroredGithubFiles: currentBackupJob.mirroredGithubFiles,
          newFilesCount: newCount,
          modifiedFilesCount: modCount,
          deletedFilesCount: deletedList.length,
          deletedFiles: deletedList,
          uncompressedBytes: currentBackupJob.uncompressedBytes,
          compressedBytes: currentBackupJob.compressedBytes,
          includedVideos: Boolean(includeVideos),
          folders: foldersList,
        },
        null,
        2,
      );

      await uploadSimpleFile(
        authHeader,
        folderInfo.id,
        'BACKUP_MANIFEST.json',
        'application/json',
        manifestContent,
      );

      // Update local SHA-256 sync baseline after a successful Drive upload
      try {
        const saved = await saveSyncBaseline({
          includeVideos: Boolean(includeVideos),
          note: `Uploaded to Drive folder ${safeFolderName}`,
        });
        currentBackupJob.baselineSavedAt = saved.savedAt || null;
      } catch (_) {}

      currentBackupJob.status = 'completed';
      currentBackupJob.percent = 100;
      currentBackupJob.finishedAt = Date.now();
      currentBackupJob.stageText = `Complete! Saved ${currentBackupJob.filesCount.toLocaleString()} ${resolvedMode === 'changed_only' ? 'changed' : 'GitHub update'} files (${formatBytes(currentBackupJob.compressedBytes)}) into "${safeFolderName}".`;
    } catch (err) {
      if (pyProc && !pyProc.killed) {
        try { pyProc.kill('SIGTERM'); } catch (_) {}
      }
      currentBackupJob.status = 'failed';
      currentBackupJob.error = err?.message || 'Unknown backup error occurred.';
      currentBackupJob.errorCode = err?.code || 'BACKUP_ERROR';
      currentBackupJob.stageText = `Backup failed: ${currentBackupJob.error}`;
      currentBackupJob.finishedAt = Date.now();
    }
  })();

  return { accepted: true, job: { ...currentBackupJob } };
}
