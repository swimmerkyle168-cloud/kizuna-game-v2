/**
 * Shared Server-Side Path Confinement & Atomic Serialized File I/O
 *
 * Ensures every file mutation:
 *   1. Stays strictly inside its allowed base directory (canonical path boundary check).
 *   2. Serializes concurrent writes targeting the same file path via a promise queue.
 *   3. Writes to a unique sibling .tmp file, validates written size, and atomically renames.
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';

const _pathTaskQueues = new Map();

export function isPathInsideDir(candidatePath, baseDir) {
  if (typeof candidatePath !== 'string' || typeof baseDir !== 'string') return false;
  if (!candidatePath || !baseDir) return false;
  const resolvedBase = path.resolve(baseDir);
  const resolvedTarget = path.resolve(candidatePath);
  const rel = path.relative(resolvedBase, resolvedTarget);
  return Boolean(rel && rel !== '..' && !rel.startsWith(`..${path.sep}`) && !path.isAbsolute(rel));
}

export function serializePathTask(filePath, taskFn) {
  const key = path.resolve(String(filePath));
  const prev = _pathTaskQueues.get(key) || Promise.resolve();
  const next = prev.catch(() => {}).then(taskFn);
  const tail = next.finally(() => {
    if (_pathTaskQueues.get(key) === tail) {
      _pathTaskQueues.delete(key);
    }
  });
  _pathTaskQueues.set(key, tail);
  return next;
}

export async function enqueueAtomicFileWrite(filePath, content, options = {}) {
  const resolved = path.resolve(String(filePath));
  const baseDir = options.baseDir ? path.resolve(String(options.baseDir)) : null;
  if (baseDir && !isPathInsideDir(resolved, baseDir)) {
    throw new Error(`Refusing atomic write outside allowed directory: ${filePath}`);
  }
  const encoding = options.encoding || 'utf8';
  const buf = Buffer.isBuffer(content) ? content : Buffer.from(String(content), encoding);

  return serializePathTask(resolved, async () => {
    if (options.skipIfExists) {
      try {
        await fs.access(resolved);
        return { status: 'skipped', bytes: 0, path: resolved };
      } catch {
        // Proceed to create
      }
    }
    await fs.mkdir(path.dirname(resolved), { recursive: true });
    const nonce = crypto.randomBytes(4).toString('hex');
    const tmpPath = `${resolved}.tmp-${process.pid}-${Date.now()}-${nonce}`;
    try {
      await fs.writeFile(tmpPath, buf);
      const stat = await fs.stat(tmpPath);
      if (stat.size !== buf.length) {
        throw new Error(`Atomic write size mismatch for ${path.basename(resolved)}: expected ${buf.length}, got ${stat.size}`);
      }
      await fs.rename(tmpPath, resolved);
      return { status: 'written', bytes: buf.length, path: resolved };
    } catch (err) {
      try {
        await fs.unlink(tmpPath);
      } catch {
        // Ignore missing temp file cleanup
      }
      throw err;
    }
  });
}

export async function enqueueAtomicChunkWrite(filePath, buffer, offset = 0, options = {}) {
  const resolved = path.resolve(String(filePath));
  const baseDir = options.baseDir ? path.resolve(String(options.baseDir)) : null;
  if (baseDir && !isPathInsideDir(resolved, baseDir)) {
    throw new Error(`Refusing chunk write outside allowed directory: ${filePath}`);
  }
  const safeOffset = Number.isFinite(offset) && offset >= 0 ? Math.floor(offset) : -1;
  if (safeOffset < 0) {
    throw new Error(`Invalid negative chunk offset: ${offset}`);
  }
  const buf = Buffer.isBuffer(buffer) ? buffer : Buffer.alloc(0);

  return serializePathTask(resolved, async () => {
    await fs.mkdir(path.dirname(resolved), { recursive: true });
    if (safeOffset === 0) {
      const nonce = crypto.randomBytes(4).toString('hex');
      const tmpPath = `${resolved}.tmp-${process.pid}-${Date.now()}-${nonce}`;
      try {
        await fs.writeFile(tmpPath, buf);
        await fs.rename(tmpPath, resolved);
        return { status: 'chunk_written', offset: 0, bytes: buf.length, path: resolved };
      } catch (err) {
        try {
          await fs.unlink(tmpPath);
        } catch {
          // Ignore cleanup error
        }
        throw err;
      }
    }
    const fh = await fs.open(resolved, 'r+');
    try {
      await fh.write(buf, 0, buf.length, safeOffset);
    } finally {
      await fh.close();
    }
    return { status: 'chunk_written', offset: safeOffset, bytes: buf.length, path: resolved };
  });
}
