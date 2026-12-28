#!/usr/bin/env python3
"""
create_backup_zip.py - Zero-RAM streaming GitHub-ready workspace archiver for KIZUNA / Anvil2D.
Supports:
  --summary        : Fast JSON scan of files/folders (respecting .gitignore and optional baseline diff).
  --stream         : Streams a 100% valid ZIP archive directly to stdout (zero /tmp disk/RAM usage!),
                     emitting JSON progress/result lines to stderr.
  --output P       : Writes ZIP archive to file path P (for CLI/unit tests).
  --changed-only   : Only package files that are new or SHA-256 modified compared to the saved
                     GITHUB_SYNC_BASELINE.json (or path-only fallback against BACKUP_MANIFEST.json).
  --baseline PATH  : Override baseline JSON path (default: <root>/GITHUB_SYNC_BASELINE.json).
  --save-baseline  : Write current workspace SHA-256 snapshot to baseline JSON atomically and exit.
"""

import os
import sys
import json
import time
import hashlib
import zipfile
import argparse

EXCLUDED_DIR_NAMES = {
    'node_modules',
    '.git',
    '.cache',
    '.vite',
    'dist',
    'dist_standalone',
    'build',
    'coverage',
    '__pycache__',
    '.pytest_cache',
    '.playwright-cli',
    '.aistudio',
    'tmp',
}

ALLOWLISTED_SENSITIVE_PATHS = {
    'models/pack/core_secrets.kpack.json',
    'pipeline/KIZUNA_SECRET_LEVEL_TRACE.json',
}

SENSITIVE_NAME_TOKENS = ('credentials', 'secret', 'token')
EXCLUDED_EXTENSIONS = {'.gz', '.zip', '.tmp', '.log', '.key', '.pem'}
EXCLUDED_BASENAMES = {'.DS_Store', 'Thumbs.db', '.env'}
BASELINE_DEFAULT_NAME = 'GITHUB_SYNC_BASELINE.json'
SELF_METADATA_FILES = {BASELINE_DEFAULT_NAME, 'BACKUP_MANIFEST.json'}

ALREADY_COMPRESSED_EXTS = {
    '.mp4', '.webm', '.mov', '.mkv', '.avi',
    '.png', '.jpg', '.jpeg', '.webp', '.gif',
    '.mp3', '.ogg', '.aac', '.woff2', '.br',
}


def is_excluded_file(rel_path, fname):
    norm_rel = rel_path.replace('\\', '/')
    if norm_rel in ALLOWLISTED_SENSITIVE_PATHS:
        return False

    lower_name = fname.lower()
    if fname in EXCLUDED_BASENAMES:
        return True
    if lower_name.startswith('.env.') or '.env.' in lower_name:
        return True

    ext = os.path.splitext(lower_name)[1]
    if ext in EXCLUDED_EXTENSIONS:
        return True

    for tok in SENSITIVE_NAME_TOKENS:
        if tok in lower_name:
            return True

    return False


def is_reference_media_path(rel_path):
    norm_rel = rel_path.replace('\\', '/')
    return norm_rel.startswith('public/assets/aistudio/')


def sha256_file(full_path):
    digest = hashlib.sha256()
    with open(full_path, 'rb') as fh:
        while True:
            chunk = fh.read(65536)
            if not chunk:
                break
            digest.update(chunk)
    return digest.hexdigest()


def load_baseline(root_dir, baseline_path=None):
    """
    Loads SHA-256 baseline from GITHUB_SYNC_BASELINE.json (preferred).
    If missing, falls back to path-only BACKUP_MANIFEST.json so brand-new files can still be flagged.
    """
    root_dir = os.path.abspath(root_dir)
    target = os.path.abspath(baseline_path) if baseline_path else os.path.join(root_dir, BASELINE_DEFAULT_NAME)

    if os.path.isfile(target):
        try:
            with open(target, 'r', encoding='utf-8') as fh:
                data = json.load(fh)
            files_map = data.get('files')
            if isinstance(files_map, dict):
                return {
                    'exists': True,
                    'source': 'sha256_baseline',
                    'path': target,
                    'savedAt': data.get('savedAt') or data.get('createdAt') or None,
                    'note': data.get('note') or '',
                    'hashes': files_map,
                    'paths': set(files_map.keys()),
                }
        except (OSError, ValueError, TypeError):
            pass

    manifest_path = os.path.join(root_dir, 'BACKUP_MANIFEST.json')
    if os.path.isfile(manifest_path):
        try:
            with open(manifest_path, 'r', encoding='utf-8') as fh:
                data = json.load(fh)
            raw_files = data.get('files')
            if isinstance(raw_files, list):
                return {
                    'exists': True,
                    'source': 'manifest_paths_only',
                    'path': manifest_path,
                    'savedAt': data.get('createdAt') or None,
                    'note': 'Path-only baseline (save a SHA-256 baseline after your next GitHub push to detect modified files too).',
                    'hashes': None,
                    'paths': {str(p).replace('\\', '/') for p in raw_files if p},
                }
        except (OSError, ValueError, TypeError):
            pass

    return {
        'exists': False,
        'source': 'none',
        'path': target,
        'savedAt': None,
        'note': '',
        'hashes': None,
        'paths': set(),
    }


def _folder_stats_from_items(items):
    folder_stats = {}
    for _, rel_path, fsize in items:
        top_folder = rel_path.split('/')[0] if '/' in rel_path else '(root files)'
        entry = folder_stats.get(top_folder)
        if entry is None:
            folder_stats[top_folder] = {'name': top_folder, 'files': 1, 'bytes': fsize}
        else:
            entry['files'] += 1
            entry['bytes'] += fsize
    return sorted(folder_stats.values(), key=lambda x: (-x['bytes'], x['name']))


def scan_workspace(
    root_dir,
    include_videos=False,
    output_zip_path=None,
    changed_only=False,
    baseline_path=None,
    compute_hashes=False,
):
    root_dir = os.path.abspath(root_dir)
    abs_output = os.path.abspath(output_zip_path) if output_zip_path else None
    abs_baseline = os.path.abspath(baseline_path) if baseline_path else os.path.join(root_dir, BASELINE_DEFAULT_NAME)

    baseline = load_baseline(root_dir, baseline_path=baseline_path)
    need_hashes = bool(compute_hashes or (changed_only and baseline['source'] == 'sha256_baseline'))

    all_candidates = []
    excluded_media_files = 0
    excluded_media_bytes = 0

    for dirpath, dirnames, filenames in os.walk(root_dir):
        dirnames[:] = sorted(d for d in dirnames if d not in EXCLUDED_DIR_NAMES)

        for fname in sorted(filenames):
            full_path = os.path.join(dirpath, fname)
            abs_full = os.path.abspath(full_path)
            if abs_output and abs_full == abs_output:
                continue
            if abs_full == abs_baseline:
                continue

            rel_path = os.path.relpath(full_path, root_dir).replace('\\', '/')
            if rel_path in SELF_METADATA_FILES and (changed_only or compute_hashes):
                continue

            if is_excluded_file(rel_path, fname):
                continue

            try:
                fsize = os.path.getsize(full_path)
            except (OSError, PermissionError):
                continue

            if not include_videos and is_reference_media_path(rel_path):
                excluded_media_files += 1
                excluded_media_bytes += fsize
                continue

            all_candidates.append((full_path, rel_path, fsize))

    new_files = []
    modified_files = []
    unchanged_files = []
    deleted_files = []
    file_hashes = {} if compute_hashes else None

    if baseline['exists']:
        seen_paths = {rel for _, rel, _ in all_candidates}
        for full_path, rel_path, fsize in all_candidates:
            if rel_path in SELF_METADATA_FILES:
                continue
            if baseline['source'] == 'sha256_baseline':
                prev = baseline['hashes'].get(rel_path)
                if prev is None:
                    new_files.append((full_path, rel_path, fsize))
                    if compute_hashes:
                        file_hashes[rel_path] = {'sha256': sha256_file(full_path), 'size': fsize}
                else:
                    prev_size = prev.get('size') if isinstance(prev, dict) else None
                    prev_hash = prev.get('sha256') if isinstance(prev, dict) else str(prev)
                    cur_hash = sha256_file(full_path) if (need_hashes or prev_size != fsize) else prev_hash
                    if compute_hashes:
                        file_hashes[rel_path] = {'sha256': cur_hash, 'size': fsize}
                    if prev_size != fsize or cur_hash != prev_hash:
                        modified_files.append((full_path, rel_path, fsize))
                    else:
                        unchanged_files.append((full_path, rel_path, fsize))
            else:
                # Path-only fallback (BACKUP_MANIFEST.json has no SHA-256 hashes yet)
                if compute_hashes:
                    file_hashes[rel_path] = {'sha256': sha256_file(full_path), 'size': fsize}
                if rel_path not in baseline['paths']:
                    new_files.append((full_path, rel_path, fsize))
                else:
                    unchanged_files.append((full_path, rel_path, fsize))

        deleted_files = sorted(
            p for p in baseline['paths']
            if p not in seen_paths
            and p not in SELF_METADATA_FILES
            and (include_videos or not is_reference_media_path(p))
        )
    else:
        new_files = list(all_candidates)
        if compute_hashes:
            for full_path, rel_path, fsize in all_candidates:
                file_hashes[rel_path] = {'sha256': sha256_file(full_path), 'size': fsize}

    if changed_only and baseline['exists']:
        files_to_add = sorted(new_files + modified_files, key=lambda x: x[1])
    else:
        files_to_add = all_candidates

    total_uncompressed_bytes = sum(fsize for _, _, fsize in files_to_add)
    folders_sorted = _folder_stats_from_items(files_to_add)

    changed_preview = (
        [{'path': rel, 'status': 'new', 'bytes': sz} for _, rel, sz in new_files[:60]] +
        [{'path': rel, 'status': 'modified', 'bytes': sz} for _, rel, sz in modified_files[:60]] +
        [{'path': rel, 'status': 'deleted', 'bytes': 0} for rel in deleted_files[:40]]
    )[:120]

    return {
        'rootDir': root_dir,
        'filesToAdd': files_to_add,
        'allCandidatesCount': len(all_candidates),
        'totalFiles': len(files_to_add),
        'totalUncompressedBytes': total_uncompressed_bytes,
        'excludedMediaFiles': excluded_media_files,
        'excludedMediaBytes': excluded_media_bytes,
        'folders': folders_sorted,
        'includeVideos': bool(include_videos),
        'mode': 'changed_only' if (changed_only and baseline['exists']) else 'full',
        'changedOnlyRequested': bool(changed_only),
        'baselineExists': baseline['exists'],
        'baselineSource': baseline['source'],
        'baselineSavedAt': baseline['savedAt'],
        'baselineNote': baseline['note'],
        'newFilesCount': len(new_files),
        'modifiedFilesCount': len(modified_files),
        'unchangedFilesCount': len(unchanged_files),
        'deletedFilesCount': len(deleted_files),
        'deletedFiles': deleted_files,
        'newFiles': [rel for _, rel, _ in new_files],
        'modifiedFiles': [rel for _, rel, _ in modified_files],
        'changedFilesPreview': changed_preview,
        'fileHashes': file_hashes,
    }


def save_baseline(root_dir, include_videos=False, baseline_path=None, note=''):
    root_dir = os.path.abspath(root_dir)
    target = os.path.abspath(baseline_path) if baseline_path else os.path.join(root_dir, BASELINE_DEFAULT_NAME)
    scan = scan_workspace(
        root_dir,
        include_videos=include_videos,
        baseline_path=target,
        changed_only=False,
        compute_hashes=True,
    )
    payload = {
        'version': 1,
        'savedAt': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()),
        'includeVideos': bool(include_videos),
        'fileCount': len(scan['fileHashes']),
        'totalBytes': sum(v['size'] for v in scan['fileHashes'].values()),
        'note': str(note or '').strip(),
        'files': scan['fileHashes'],
    }
    os.makedirs(os.path.dirname(target), exist_ok=True)
    tmp_path = f'{target}.tmp.{os.getpid()}'
    with open(tmp_path, 'w', encoding='utf-8') as fh:
        json.dump(payload, fh, indent=2)
    os.replace(tmp_path, target)

    return {
        'status': 'OK',
        'path': target,
        'savedAt': payload['savedAt'],
        'fileCount': payload['fileCount'],
        'totalBytes': payload['totalBytes'],
        'includeVideos': payload['includeVideos'],
        'note': payload['note'],
    }


def write_zip_entries(target, scan, mirror_github=True, progress_stream=None):
    start_time = time.time()
    files_to_add = scan['filesToAdd']
    total_files = scan['totalFiles']
    total_uncompressed_bytes = scan['totalUncompressedBytes']

    bytes_processed = 0
    mirrored_github_count = 0

    with zipfile.ZipFile(target, 'w', compression=zipfile.ZIP_DEFLATED, compresslevel=1) as zf:
        for idx, (full_path, rel_path, fsize) in enumerate(files_to_add):
            try:
                ext = os.path.splitext(rel_path)[1].lower()
                comp = zipfile.ZIP_STORED if ext in ALREADY_COMPRESSED_EXTS else zipfile.ZIP_DEFLATED
                zf.write(full_path, rel_path, compress_type=comp)
                bytes_processed += fsize

                if mirror_github and rel_path.startswith('.github/'):
                    mirror_rel = 'github-backup/' + rel_path[len('.github/'):]
                    zf.write(full_path, mirror_rel, compress_type=comp)
                    mirrored_github_count += 1
            except BrokenPipeError:
                raise
            except Exception as e:
                print(json.dumps({'type': 'WARN', 'message': f'Skipped {rel_path}: {e}'}), file=sys.stderr, flush=True)

            if progress_stream and total_files > 0 and ((idx + 1) % 60 == 0 or idx == total_files - 1):
                pct = ((idx + 1) / total_files) * 100.0
                print(json.dumps({
                    'type': 'PROGRESS',
                    'filesProcessed': idx + 1,
                    'totalFiles': total_files,
                    'bytesProcessed': bytes_processed,
                    'totalBytes': total_uncompressed_bytes,
                    'percent': round(pct, 1),
                }), file=progress_stream, flush=True)

        elapsed = time.time() - start_time
        summary_data = {
            'title': 'KIZUNA / Anvil2D GitHub-Ready Workspace Update',
            'mode': scan['mode'],
            'baselineSource': scan['baselineSource'],
            'baselineSavedAt': scan['baselineSavedAt'],
            'createdAt': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()),
            'elapsedSeconds': round(elapsed, 2),
            'fileCount': total_files,
            'mirroredGithubFiles': mirrored_github_count,
            'uncompressedBytes': total_uncompressed_bytes,
            'includedVideos': scan['includeVideos'],
            'excludedMediaFiles': scan['excludedMediaFiles'],
            'excludedMediaBytes': scan['excludedMediaBytes'],
            'newFilesCount': scan['newFilesCount'],
            'modifiedFilesCount': scan['modifiedFilesCount'],
            'unchangedFilesCount': scan['unchangedFilesCount'],
            'deletedFilesCount': scan['deletedFilesCount'],
            'deletedFiles': scan['deletedFiles'],
            'folders': scan['folders'],
            'files': [rel for _, rel, _ in files_to_add],
        }
        zf.writestr('BACKUP_MANIFEST.json', json.dumps(summary_data, indent=2), compress_type=zipfile.ZIP_DEFLATED)

    return {
        'mode': scan['mode'],
        'baselineSource': scan['baselineSource'],
        'baselineSavedAt': scan['baselineSavedAt'],
        'files': total_files,
        'mirroredGithubFiles': mirrored_github_count,
        'uncompressedBytes': total_uncompressed_bytes,
        'excludedMediaFiles': scan['excludedMediaFiles'],
        'excludedMediaBytes': scan['excludedMediaBytes'],
        'newFilesCount': scan['newFilesCount'],
        'modifiedFilesCount': scan['modifiedFilesCount'],
        'unchangedFilesCount': scan['unchangedFilesCount'],
        'deletedFilesCount': scan['deletedFilesCount'],
        'deletedFiles': scan['deletedFiles'],
        'folders': scan['folders'],
        'elapsedSeconds': round(time.time() - start_time, 2),
    }


def create_archive(root_dir, output_zip_path, include_videos=False, mirror_github=True, changed_only=False, baseline_path=None):
    output_zip_path = os.path.abspath(output_zip_path)
    os.makedirs(os.path.dirname(output_zip_path), exist_ok=True)
    scan = scan_workspace(
        root_dir,
        include_videos=include_videos,
        output_zip_path=output_zip_path,
        changed_only=changed_only,
        baseline_path=baseline_path,
    )
    stats = write_zip_entries(output_zip_path, scan, mirror_github=mirror_github, progress_stream=sys.stdout)
    compressed_size = os.path.getsize(output_zip_path)
    result = {
        'status': 'SUCCESS',
        'output': output_zip_path,
        'compressedBytes': compressed_size,
        **stats,
    }
    print(json.dumps(result), flush=True)
    return result


def stream_archive_to_stdout(root_dir, include_videos=False, mirror_github=True, changed_only=False, baseline_path=None):
    scan = scan_workspace(
        root_dir,
        include_videos=include_videos,
        changed_only=changed_only,
        baseline_path=baseline_path,
    )
    print(json.dumps({
        'type': 'SCAN',
        'mode': scan['mode'],
        'baselineSource': scan['baselineSource'],
        'baselineSavedAt': scan['baselineSavedAt'],
        'totalFiles': scan['totalFiles'],
        'totalUncompressedBytes': scan['totalUncompressedBytes'],
        'excludedMediaFiles': scan['excludedMediaFiles'],
        'excludedMediaBytes': scan['excludedMediaBytes'],
        'newFilesCount': scan['newFilesCount'],
        'modifiedFilesCount': scan['modifiedFilesCount'],
        'unchangedFilesCount': scan['unchangedFilesCount'],
        'deletedFilesCount': scan['deletedFilesCount'],
        'folders': scan['folders'],
    }), file=sys.stderr, flush=True)

    stats = write_zip_entries(sys.stdout.buffer, scan, mirror_github=mirror_github, progress_stream=sys.stderr)
    sys.stdout.buffer.flush()
    print(json.dumps({
        'type': 'COMPLETE',
        'status': 'SUCCESS',
        **stats,
    }), file=sys.stderr, flush=True)


def main():
    parser = argparse.ArgumentParser(description='Create or stream GitHub-ready KIZUNA backup zip')
    parser.add_argument('--root', default='.', help='Root directory of workspace')
    parser.add_argument('--output', default='', help='Destination zip path')
    parser.add_argument('--stream', action='store_true', help='Stream ZIP bytes directly to stdout (zero /tmp usage)')
    parser.add_argument('--include-videos', action='store_true', help='Include public/assets/aistudio/ reference media')
    parser.add_argument('--no-mirror-github', action='store_true', help='Do not duplicate .github/ into github-backup/')
    parser.add_argument('--changed-only', action='store_true', help='Package only new and SHA-256 modified files since last baseline')
    parser.add_argument('--baseline', default='', help='Path to baseline JSON (default: <root>/GITHUB_SYNC_BASELINE.json)')
    parser.add_argument('--save-baseline', action='store_true', help='Atomically save current workspace SHA-256 baseline JSON')
    parser.add_argument('--note', default='', help='Optional label stored when saving baseline')
    parser.add_argument('--summary', action='store_true', help='Print JSON preview summary without writing zip')
    args = parser.parse_args()

    baseline_arg = args.baseline or None

    if args.save_baseline:
        res = save_baseline(
            args.root,
            include_videos=args.include_videos,
            baseline_path=baseline_arg,
            note=args.note,
        )
        print(json.dumps(res))
        return

    if args.summary:
        scan = scan_workspace(
            args.root,
            include_videos=args.include_videos,
            changed_only=args.changed_only,
            baseline_path=baseline_arg,
        )
        payload = {
            'status': 'OK',
            'mode': scan['mode'],
            'changedOnlyRequested': scan['changedOnlyRequested'],
            'totalFiles': scan['totalFiles'],
            'allCandidatesCount': scan['allCandidatesCount'],
            'totalUncompressedBytes': scan['totalUncompressedBytes'],
            'excludedMediaFiles': scan['excludedMediaFiles'],
            'excludedMediaBytes': scan['excludedMediaBytes'],
            'includeVideos': scan['includeVideos'],
            'baselineExists': scan['baselineExists'],
            'baselineSource': scan['baselineSource'],
            'baselineSavedAt': scan['baselineSavedAt'],
            'baselineNote': scan['baselineNote'],
            'newFilesCount': scan['newFilesCount'],
            'modifiedFilesCount': scan['modifiedFilesCount'],
            'unchangedFilesCount': scan['unchangedFilesCount'],
            'deletedFilesCount': scan['deletedFilesCount'],
            'deletedFiles': scan['deletedFiles'][:40],
            'changedFilesPreview': scan['changedFilesPreview'],
            'folders': scan['folders'],
        }
        print(json.dumps(payload))
        return

    if args.stream:
        try:
            stream_archive_to_stdout(
                args.root,
                include_videos=args.include_videos,
                mirror_github=not args.no_mirror_github,
                changed_only=args.changed_only,
                baseline_path=baseline_arg,
            )
        except BrokenPipeError:
            sys.exit(0)
        return

    if not args.output:
        parser.error('--output is required unless --summary, --stream, or --save-baseline is set')

    create_archive(
        args.root,
        args.output,
        include_videos=args.include_videos,
        mirror_github=not args.no_mirror_github,
        changed_only=args.changed_only,
        baseline_path=baseline_arg,
    )


if __name__ == '__main__':
    main()
