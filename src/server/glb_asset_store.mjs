/**
 * @module glb_asset_store
 * @ownership Layer 5 — Validated Binary GLB & PBR Texture Repository (`models/glb/<category>/`).
 * @inputs Base64 upload payloads, target category (`characters|bosses|props|textures`), filename slugs.
 * @outputs Category manifests and atomically persisted validated `.glb` / image binaries.
 * @invariants
 *   - Every upload passes canonical category/filename containment, 18 MB limit, and binary magic-byte checks.
 *   - Disk writes serialize through `enqueueAtomicFileWrite(..., { baseDir })` to prevent partial reads.
 *   - DO NOT weaken `GLB_FILENAME_RE`, magic-byte header checks, or directory containment boundaries.
 */
import fs from 'node:fs';
import path from 'node:path';
import { enqueueAtomicFileWrite } from './path_and_atomic_io.mjs';

export const GLB_ALLOWED_CATEGORIES = Object.freeze([
  'characters',
  'bosses',
  'props',
  'textures',
]);

const GLB_CATEGORY_SET = new Set(GLB_ALLOWED_CATEGORIES);
const GLB_FILENAME_RE = /^[a-z0-9][a-z0-9._-]{0,80}$/;
const MODEL_EXT_SET = new Set(['.glb']);
const TEXTURE_EXT_SET = new Set(['.png', '.jpg', '.jpeg', '.webp']);
export const MAX_GLB_UPLOAD_BYTES = 18 * 1024 * 1024; // 18 MB max binary

export function sanitizeGlbCategory(rawCategory) {
  const cat = String(rawCategory || '').trim().toLowerCase();
  return GLB_CATEGORY_SET.has(cat) ? cat : null;
}

export function sanitizeGlbFilename(rawFilename, category) {
  if (typeof rawFilename !== 'string') return null;
  const trimmed = rawFilename.trim().toLowerCase();
  if (!trimmed || trimmed.includes('/') || trimmed.includes('\\') || trimmed.includes('..') || trimmed.includes('\0')) {
    return null;
  }
  const cleaned = path.posix.basename(trimmed);
  if (!GLB_FILENAME_RE.test(cleaned)) {
    return null;
  }
  const ext = path.posix.extname(cleaned);
  if (category === 'textures') {
    if (!TEXTURE_EXT_SET.has(ext)) return null;
  } else {
    if (!MODEL_EXT_SET.has(ext)) return null;
  }
  return cleaned;
}

export function verifyAssetMagicBytes(buffer, ext) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) {
    return { ok: false, error: 'Asset payload is empty or truncated.' };
  }
  if (buffer.length > MAX_GLB_UPLOAD_BYTES) {
    return { ok: false, error: `Asset exceeds ${Math.round(MAX_GLB_UPLOAD_BYTES / (1024 * 1024))} MB limit.` };
  }
  if (ext === '.glb') {
    // Binary glTF header starts with ASCII 'glTF' (0x67 0x6C 0x54 0x46)
    const isGlb = buffer[0] === 0x67 && buffer[1] === 0x6c && buffer[2] === 0x54 && buffer[3] === 0x46;
    return isGlb ? { ok: true } : { ok: false, error: 'Invalid .glb binary header (missing glTF magic).' };
  }
  if (ext === '.png') {
    const isPng = buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47;
    return isPng ? { ok: true } : { ok: false, error: 'Invalid .png header.' };
  }
  if (ext === '.jpg' || ext === '.jpeg') {
    const isJpg = buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    return isJpg ? { ok: true } : { ok: false, error: 'Invalid JPEG header.' };
  }
  if (ext === '.webp') {
    const isRiff = buffer[0] === 0x52 && buffer[1] === 0x49 && buffer[2] === 0x46 && buffer[3] === 0x46;
    const isWebp = buffer[8] === 0x57 && buffer[9] === 0x45 && buffer[10] === 0x42 && buffer[11] === 0x50;
    return isRiff && isWebp ? { ok: true } : { ok: false, error: 'Invalid WebP header.' };
  }
  return { ok: false, error: 'Unsupported asset extension.' };
}

export function resolveGlbTargetPath(glbRootDir, category, filename) {
  const safeCat = sanitizeGlbCategory(category);
  if (!safeCat) return null;
  const safeName = sanitizeGlbFilename(filename, safeCat);
  if (!safeName) return null;
  const rootAbs = path.resolve(glbRootDir);
  const catDir = path.resolve(rootAbs, safeCat);
  if (!catDir.startsWith(rootAbs + path.sep)) return null;
  const target = path.resolve(catDir, safeName);
  if (!target.startsWith(catDir + path.sep)) return null;
  return { category: safeCat, filename: safeName, ext: path.posix.extname(safeName), catDir, target };
}

export async function ensureGlbDirectories(glbRootDir) {
  const rootAbs = path.resolve(glbRootDir);
  for (const cat of GLB_ALLOWED_CATEGORIES) {
    await fs.promises.mkdir(path.join(rootAbs, cat), { recursive: true });
  }
}

export async function listGlbManifest(glbRootDir) {
  await ensureGlbDirectories(glbRootDir);
  const rootAbs = path.resolve(glbRootDir);
  const manifest = {
    directory: 'models/glb',
    categories: {
      characters: [],
      bosses: [],
      props: [],
      textures: [],
    },
  };

  for (const cat of GLB_ALLOWED_CATEGORIES) {
    const catDir = path.join(rootAbs, cat);
    const entries = await fs.promises.readdir(catDir, { withFileTypes: true });
    for (const ent of entries) {
      if (!ent.isFile()) continue;
      if (ent.name === '.gitkeep' || ent.name.startsWith('.')) continue;
      const safeName = sanitizeGlbFilename(ent.name, cat);
      if (!safeName) continue;
      const stat = await fs.promises.stat(path.join(catDir, ent.name));
      manifest.categories[cat].push({
        category: cat,
        filename: ent.name,
        url: `/models/glb/${cat}/${ent.name}`,
        sizeBytes: stat.size,
        updatedAt: stat.mtime.toISOString(),
      });
    }
    manifest.categories[cat].sort((a, b) => a.filename.localeCompare(b.filename));
  }

  return manifest;
}

export async function saveGlbAssetFromBase64(glbRootDir, { category, filename, dataBase64 }) {
  const resolved = resolveGlbTargetPath(glbRootDir, category, filename);
  if (!resolved) {
    return { ok: false, status: 400, error: 'Invalid category or filename (allowed: lowercase alphanumerics, ., _, -).' };
  }
  if (typeof dataBase64 !== 'string' || !dataBase64.trim()) {
    return { ok: false, status: 400, error: 'Missing dataBase64 payload.' };
  }

  const stripped = dataBase64.includes(',') ? dataBase64.split(',').pop() : dataBase64;
  const buf = Buffer.from(String(stripped).trim(), 'base64');
  const magic = verifyAssetMagicBytes(buf, resolved.ext);
  if (!magic.ok) {
    return { ok: false, status: 400, error: magic.error };
  }

  await enqueueAtomicFileWrite(resolved.target, buf, { baseDir: resolved.catDir });

  return {
    ok: true,
    status: 200,
    asset: {
      category: resolved.category,
      filename: resolved.filename,
      url: `/models/glb/${resolved.category}/${resolved.filename}`,
      sizeBytes: buf.length,
    },
  };
}
