import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Readable } from 'node:stream';
import { execFileSync } from 'node:child_process';
import {
  formatBytes,
  sanitizeFolderName,
  buildGithubPushReadme,
  getBackupPreview,
  uploadResumableStream,
} from '../src/server/drive_backup_service.mjs';

test('formatBytes formats byte magnitudes cleanly', () => {
  assert.equal(formatBytes(512), '512 B');
  assert.equal(formatBytes(2048), '2.0 KB');
  assert.equal(formatBytes(5 * 1024 * 1024), '5.0 MB');
  assert.equal(formatBytes(1.5 * 1024 * 1024 * 1024), '1.50 GB');
});

test('sanitizeFolderName removes forbidden path characters and falls back cleanly', () => {
  assert.equal(sanitizeFolderName('My:Folder/Name?*', '2026-12-28'), 'My_Folder_Name__');
  assert.equal(sanitizeFolderName('   ', '2026-12-28'), 'KIZUNA_GITHUB_UPDATE_2026-12-28');
});

test('buildGithubPushReadme includes unzip and git push instructions', () => {
  const txt = buildGithubPushReadme({
    folderName: 'KIZUNA_GITHUB_UPDATE_TEST',
    zipFileName: 'KIZUNA_GITHUB_UPDATE_TEST.zip',
    filesCount: 1444,
    mirroredGithubFiles: 17,
    uncompressedBytes: 685 * 1024 * 1024,
    compressedBytes: 180 * 1024 * 1024,
    includeVideos: false,
    folders: [{ name: 'src', files: 194, bytes: 20 * 1024 * 1024 }],
  });
  assert.match(txt, /KIZUNA_GITHUB_UPDATE_TEST/);
  assert.match(txt, /unzip -o KIZUNA_GITHUB_UPDATE_TEST\.zip/);
  assert.match(txt, /git push/);
  assert.match(txt, /github-backup\//);
});

test('uploadResumableStream handles arbitrary and exact-multiple chunk sizes safely', async () => {
  for (const totalLen of [10, 16, 23, 32]) {
    const payload = Buffer.alloc(totalLen, 0x41);
    const pieces = [];
    for (let i = 0; i < totalLen; i += 5) {
      pieces.push(payload.subarray(i, Math.min(totalLen, i + 5)));
    }
    const calls = [];
    const received = [];
    const result = await uploadResumableStream({
      sessionUri: 'https://example.test/upload',
      readableStream: Readable.from(pieces),
      mimeType: 'application/zip',
      chunkSize: 8,
      putChunkFn: async (_uri, buf, range) => {
        calls.push({ len: buf.length, range });
        received.push(Buffer.from(buf));
        const isFinal = !range.endsWith('/*');
        return { status: isFinal ? 200 : 308, data: isFinal ? { id: 'drive_file_123' } : null };
      },
    });

    assert.equal(result.uploadedBytes, totalLen);
    assert.equal(result.file.id, 'drive_file_123');
    assert.equal(Buffer.concat(received).equals(payload), true);
    assert.equal(calls.at(-1).range.endsWith(`/${totalLen}`), true, `last chunk must finalize /${totalLen}`);
    assert.ok(calls.at(-1).len >= 1 && calls.at(-1).len <= 8);
    for (let i = 0; i < calls.length - 1; i++) {
      assert.equal(calls[i].len, 8, 'intermediate chunks must be exact chunkSize multiple');
      assert.equal(calls[i].range.endsWith('/*'), true);
    }
  }
});

test('getBackupPreview scans workspace and respects .gitignore exclusions', async () => {
  const withoutMedia = await getBackupPreview(false);
  assert.equal(withoutMedia.status, 'OK');
  assert.ok(withoutMedia.totalFiles > 500, 'should find tracked workspace files');
  assert.ok(withoutMedia.excludedMediaFiles > 0, 'should report excluded reference media when toggle is off');

  const folderNames = new Set(withoutMedia.folders.map((f) => f.name));
  assert.ok(folderNames.has('src'), 'should include src/');
  assert.ok(folderNames.has('.github'), 'should include .github/');
  assert.ok(!folderNames.has('node_modules'), 'must exclude node_modules/');
  assert.ok(!folderNames.has('.aistudio'), 'must exclude .aistudio/');
  assert.ok(!folderNames.has('dist_standalone'), 'must exclude dist_standalone/');

  const withMedia = await getBackupPreview(true);
  assert.ok(withMedia.totalFiles > withoutMedia.totalFiles, 'including videos should increase file count');
  assert.equal(withMedia.excludedMediaFiles, 0);
});

test('create_backup_zip.py --stream produces valid unzippable ZIP with .gitignore filter & .github mirror', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kizuna-zip-stream-'));
  try {
    fs.mkdirSync(path.join(tmpDir, '.github'), { recursive: true });
    fs.mkdirSync(path.join(tmpDir, 'src'), { recursive: true });
    fs.mkdirSync(path.join(tmpDir, 'node_modules', 'pkg'), { recursive: true });
    fs.mkdirSync(path.join(tmpDir, '.aistudio'), { recursive: true });
    fs.mkdirSync(path.join(tmpDir, 'public', 'assets', 'aistudio'), { recursive: true });
    fs.mkdirSync(path.join(tmpDir, 'models', 'pack'), { recursive: true });

    fs.writeFileSync(path.join(tmpDir, '.github', 'copilot-instructions.md'), '# test');
    fs.writeFileSync(path.join(tmpDir, 'src', 'index.js'), 'export const ok = true;\n');
    fs.writeFileSync(path.join(tmpDir, 'node_modules', 'pkg', 'index.js'), 'ignored');
    fs.writeFileSync(path.join(tmpDir, '.aistudio', 'state.json'), 'ignored');
    fs.writeFileSync(path.join(tmpDir, 'public', 'assets', 'aistudio', 'clip.mp4'), 'video');
    fs.writeFileSync(path.join(tmpDir, 'models', 'pack', 'core_secrets.kpack.json'), '{}');
    fs.writeFileSync(path.join(tmpDir, 'models', 'pack', 'core_secrets.kpack.json.gz'), 'gz');
    fs.writeFileSync(path.join(tmpDir, '.env'), 'SECRET=1');

    const scriptPath = path.resolve(process.cwd(), 'scripts', 'tools', 'create_backup_zip.py');
    const zipBytes = execFileSync('python3', [scriptPath, '--root', tmpDir, '--stream'], {
      maxBuffer: 10 * 1024 * 1024,
    });
    assert.ok(zipBytes.length > 100, 'streamed zip bytes should be non-empty');
    assert.equal(zipBytes[0], 0x50); // 'P'
    assert.equal(zipBytes[1], 0x4b); // 'K'

    const verifyScript = `
import sys, io, zipfile, json
data = sys.stdin.buffer.read()
with zipfile.ZipFile(io.BytesIO(data), 'r') as zf:
    assert zf.testzip() is None
    print(json.dumps(zf.namelist()))
`;
    const listed = execFileSync('python3', ['-c', verifyScript], {
      input: zipBytes,
      encoding: 'utf8',
    });
    const names = new Set(JSON.parse(listed));
    assert.ok(names.has('.github/copilot-instructions.md'));
    assert.ok(names.has('github-backup/copilot-instructions.md'));
    assert.ok(names.has('src/index.js'));
    assert.ok(names.has('models/pack/core_secrets.kpack.json'));
    assert.ok(names.has('BACKUP_MANIFEST.json'));
    assert.ok(!names.has('node_modules/pkg/index.js'));
    assert.ok(!names.has('.aistudio/state.json'));
    assert.ok(!names.has('public/assets/aistudio/clip.mp4'));
    assert.ok(!names.has('models/pack/core_secrets.kpack.json.gz'));
    assert.ok(!names.has('.env'));
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('create_backup_zip.py --save-baseline and --changed-only package only new and modified files', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kizuna-zip-delta-'));
  try {
    fs.mkdirSync(path.join(tmpDir, 'src'), { recursive: true });
    fs.writeFileSync(path.join(tmpDir, 'src', 'keep.js'), 'export const keep = 1;\n');
    fs.writeFileSync(path.join(tmpDir, 'src', 'edit.js'), 'export const v = 1;\n');
    fs.writeFileSync(path.join(tmpDir, 'src', 'remove.js'), 'export const gone = true;\n');

    const scriptPath = path.resolve(process.cwd(), 'scripts', 'tools', 'create_backup_zip.py');
    const saved = JSON.parse(
      execFileSync('python3', [scriptPath, '--root', tmpDir, '--save-baseline', '--note', 'unit-test'], {
        encoding: 'utf8',
      }),
    );
    assert.equal(saved.status, 'OK');
    assert.equal(saved.fileCount, 3);

    // Mutate workspace: keep one unchanged, edit one, delete one, add one
    fs.writeFileSync(path.join(tmpDir, 'src', 'edit.js'), 'export const v = 2;\n');
    fs.writeFileSync(path.join(tmpDir, 'src', 'added.js'), 'export const fresh = true;\n');
    fs.rmSync(path.join(tmpDir, 'src', 'remove.js'));

    const summary = JSON.parse(
      execFileSync('python3', [scriptPath, '--root', tmpDir, '--summary', '--changed-only'], {
        encoding: 'utf8',
      }),
    );
    assert.equal(summary.mode, 'changed_only');
    assert.equal(summary.baselineSource, 'sha256_baseline');
    assert.equal(summary.newFilesCount, 1);
    assert.equal(summary.modifiedFilesCount, 1);
    assert.equal(summary.unchangedFilesCount, 1);
    assert.equal(summary.deletedFilesCount, 1);
    assert.equal(summary.totalFiles, 2);

    const zipBytes = execFileSync('python3', [scriptPath, '--root', tmpDir, '--stream', '--changed-only'], {
      maxBuffer: 10 * 1024 * 1024,
    });
    const inspectPy = `
import sys, io, zipfile, json
with zipfile.ZipFile(io.BytesIO(sys.stdin.buffer.read()), 'r') as zf:
    assert zf.testzip() is None
    manifest = json.loads(zf.read('BACKUP_MANIFEST.json').decode('utf-8'))
    print(json.dumps({'names': zf.namelist(), 'deleted': manifest['deletedFiles'], 'mode': manifest['mode']}))
`;
    const parsed = JSON.parse(execFileSync('python3', ['-c', inspectPy], { input: zipBytes, encoding: 'utf8' }));
    const names = new Set(parsed.names);
    assert.equal(parsed.mode, 'changed_only');
    assert.ok(names.has('src/edit.js'));
    assert.ok(names.has('src/added.js'));
    assert.ok(!names.has('src/keep.js'));
    assert.deepEqual(parsed.deleted, ['src/remove.js']);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

