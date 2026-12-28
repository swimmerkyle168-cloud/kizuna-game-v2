#!/usr/bin/env python3
"""
create_backup_zip.py - Zero-RAM streaming GitHub-ready workspace archiver for KIZUNA / Anvil2D.
Supports:
  --summary  : Fast JSON scan of files/folders (respecting .gitignore).
  --stream   : Streams a 100% valid ZIP archive directly to stdout (zero /tmp disk/RAM usage!),
               emitting JSON progress/result lines to stderr.
  --output P : Writes ZIP archive to file path P (for CLI/unit tests).
"""

import os
import sys
import json
import time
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


def scan_workspace(root_dir, include_videos=False, output_zip_path=None):
    root_dir = os.path.abspath(root_dir)
    abs_output = os.path.abspath(output_zip_path) if output_zip_path else None

    files_to_add = []
    total_uncompressed_bytes = 0
    excluded_media_files = 0
    excluded_media_bytes = 0
    folder_stats = {}

    for dirpath, dirnames, filenames in os.walk(root_dir):
        dirnames[:] = sorted(d for d in dirnames if d not in EXCLUDED_DIR_NAMES)

        for fname in sorted(filenames):
            full_path = os.path.join(dirpath, fname)
            if abs_output and os.path.abspath(full_path) == abs_output:
                continue

            rel_path = os.path.relpath(full_path, root_dir).replace('\\', '/')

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

            files_to_add.append((full_path, rel_path, fsize))
            total_uncompressed_bytes += fsize

            top_folder = rel_path.split('/')[0] if '/' in rel_path else '(root files)'
            entry = folder_stats.get(top_folder)
            if entry is None:
                folder_stats[top_folder] = {'name': top_folder, 'files': 1, 'bytes': fsize}
            else:
                entry['files'] += 1
                entry['bytes'] += fsize

    folders_sorted = sorted(folder_stats.values(), key=lambda x: (-x['bytes'], x['name']))

    return {
        'rootDir': root_dir,
        'filesToAdd': files_to_add,
        'totalFiles': len(files_to_add),
        'totalUncompressedBytes': total_uncompressed_bytes,
        'excludedMediaFiles': excluded_media_files,
        'excludedMediaBytes': excluded_media_bytes,
        'folders': folders_sorted,
        'includeVideos': bool(include_videos),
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
            'createdAt': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()),
            'elapsedSeconds': round(elapsed, 2),
            'fileCount': total_files,
            'mirroredGithubFiles': mirrored_github_count,
            'uncompressedBytes': total_uncompressed_bytes,
            'includedVideos': scan['includeVideos'],
            'excludedMediaFiles': scan['excludedMediaFiles'],
            'excludedMediaBytes': scan['excludedMediaBytes'],
            'folders': scan['folders'],
            'files': [rel for _, rel, _ in files_to_add],
        }
        zf.writestr('BACKUP_MANIFEST.json', json.dumps(summary_data, indent=2), compress_type=zipfile.ZIP_DEFLATED)

    return {
        'files': total_files,
        'mirroredGithubFiles': mirrored_github_count,
        'uncompressedBytes': total_uncompressed_bytes,
        'excludedMediaFiles': scan['excludedMediaFiles'],
        'excludedMediaBytes': scan['excludedMediaBytes'],
        'folders': scan['folders'],
        'elapsedSeconds': round(time.time() - start_time, 2),
    }


def create_archive(root_dir, output_zip_path, include_videos=False, mirror_github=True):
    output_zip_path = os.path.abspath(output_zip_path)
    os.makedirs(os.path.dirname(output_zip_path), exist_ok=True)
    scan = scan_workspace(root_dir, include_videos=include_videos, output_zip_path=output_zip_path)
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


def stream_archive_to_stdout(root_dir, include_videos=False, mirror_github=True):
    scan = scan_workspace(root_dir, include_videos=include_videos)
    print(json.dumps({
        'type': 'SCAN',
        'totalFiles': scan['totalFiles'],
        'totalUncompressedBytes': scan['totalUncompressedBytes'],
        'excludedMediaFiles': scan['excludedMediaFiles'],
        'excludedMediaBytes': scan['excludedMediaBytes'],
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
    parser.add_argument('--summary', action='store_true', help='Print JSON preview summary without writing zip')
    args = parser.parse_args()

    if args.summary:
        scan = scan_workspace(args.root, include_videos=args.include_videos)
        payload = {
            'status': 'OK',
            'totalFiles': scan['totalFiles'],
            'totalUncompressedBytes': scan['totalUncompressedBytes'],
            'excludedMediaFiles': scan['excludedMediaFiles'],
            'excludedMediaBytes': scan['excludedMediaBytes'],
            'includeVideos': scan['includeVideos'],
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
            )
        except BrokenPipeError:
            sys.exit(0)
        return

    if not args.output:
        parser.error('--output is required unless --summary or --stream is set')

    create_archive(
        args.root,
        args.output,
        include_videos=args.include_videos,
        mirror_github=not args.no_mirror_github,
    )


if __name__ == '__main__':
    main()
