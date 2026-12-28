/**
 * @module nano_banana_service
 * @ownership Layer 5 (Dev-Only) — Non-Destructive Nano Banana Art Assistant Service.
 * @inputs Generation/import parameters, optional reference images, review/promote/rollback actions.
 * @outputs Versioned UNAPPROVED candidate assets under `models/custom/candidates/` + SHA-256 audit history.
 * @invariants
 *   - NEVER imported or bundled into standalone KIZUNA gameplay runtime (`dist_standalone/`).
 *   - Reads `process.env.GEMINI_API_KEY` server-side only (never exposed to browser).
 *   - All candidate metadata/binary writes route through `enqueueAtomicFileWrite` for crash-safe persistence.
 *   - DO NOT promote candidates automatically or bypass magic-byte & size checks on imported PNGs.
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { GoogleGenAI } from '@google/genai';
import { UNIVERSE_BIOME_BIBLE, getBiomeArtBible } from '../shared/universe_art_bible.mjs';
import { MATERIAL_SURFACE_PRESETS } from '../forge/materials_vfx.mjs';
import { saveGlbAssetFromBase64, verifyAssetMagicBytes } from './glb_asset_store.mjs';
import { enqueueAtomicFileWrite } from './path_and_atomic_io.mjs';

export const NANO_BANANA_MODELS = Object.freeze({
  FLASH_LITE: 'gemini-3.1-flash-lite-image',
  PRO_STUDIO: 'gemini-nano-banana-3',
  LEGACY_PRO: 'gemini-3-pro-image',
});

export const ALLOWED_NANO_BANANA_MODELS = Object.freeze([
  NANO_BANANA_MODELS.FLASH_LITE,
  NANO_BANANA_MODELS.PRO_STUDIO,
  NANO_BANANA_MODELS.LEGACY_PRO,
]);

export const NANO_BANANA_OPERATIONS = Object.freeze([
  'material_variation',
  'surface_refine',
  'component_reference',
  'item_component',
  'environment_concept',
  'projectile_study',
  'upscale',
  'layer_decompose',
]);

export const CANDIDATE_ID_RE = /^[a-z0-9][a-z0-9_-]{1,95}$/;
export const MAX_PROMPT_LENGTH = 1500;
export const MAX_REFERENCE_IMAGES = 4;
export const MAX_IMAGE_BYTES = 12 * 1024 * 1024;
export const EXPORT_SCHEMA_VERSION = '1.0.0';

const ALLOWED_ASPECT_RATIOS = new Set([
  '1:1', '3:2', '2:3', '4:3', '3:4', '4:5', '5:4', '16:9', '9:16', '21:9',
  '1:4', '4:1', '1:8', '8:1',
]);
const FLASH_LITE_ASPECT_RATIOS = new Set([
  '1:1', '3:2', '2:3', '4:3', '3:4', '4:5', '5:4', '16:9', '9:16', '21:9',
]);
const ALLOWED_IMAGE_SIZES = new Set(['1K', '2K', '4K', '8K']);
const ALLOWED_THINKING_LEVELS = new Set(['minimal', 'medium', 'high']);

function sha256Hex(input) {
  return crypto.createHash('sha256').update(input).digest('hex');
}

function sanitizeSlug(raw, fallback = 'candidate') {
  const cleaned = String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '_')
    .replace(/^[_-]+|[_-]+$/g, '');
  const out = cleaned || fallback;
  return out.slice(0, 64);
}

function makeCandidateId(prefix = 'cand') {
  const safePrefix = sanitizeSlug(prefix, 'cand').slice(0, 44);
  const rand = crypto.randomBytes(3).toString('hex');
  return `${safePrefix}_${Date.now().toString(36)}_${rand}`;
}

function resolveCandidateFile(baseDir, candidateId, suffix) {
  const id = String(candidateId || '').trim().toLowerCase();
  if (!CANDIDATE_ID_RE.test(id)) return null;
  const resolved = path.resolve(baseDir, `${id}${suffix}`);
  if (!resolved.startsWith(path.resolve(baseDir) + path.sep)) return null;
  return { id, resolved };
}

function decodeBase64Payload(rawBase64) {
  const trimmed = String(rawBase64 || '').trim();
  const stripped = trimmed.replace(/^data:[^;]+;base64,/i, '');
  if (!stripped) return Buffer.alloc(0);
  return Buffer.from(stripped, 'base64');
}

function detectImageMime(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 12) return null;
  if (verifyAssetMagicBytes(buf, '.png').ok) return 'image/png';
  if (verifyAssetMagicBytes(buf, '.jpg').ok) return 'image/jpeg';
  if (verifyAssetMagicBytes(buf, '.webp').ok) return 'image/webp';
  return null;
}

async function atomicWriteFile(filePath, content) {
  return enqueueAtomicFileWrite(filePath, content);
}

/**
 * Domain-grounded prompt composer tying Nano Banana strictly to UNIVERSE_BIOME_BIBLE,
 * MATERIAL_SURFACE_PRESETS, and read-only canonical Item Forge metallurgy/lore constraints.
 */
export function composeKizunaArtPrompt(params = {}) {
  const operation = NANO_BANANA_OPERATIONS.includes(params.operation)
    ? params.operation
    : 'material_variation';
  const biome = getBiomeArtBible(params.biomeId || 'obsidian_courtyard');
  const matPreset = MATERIAL_SURFACE_PRESETS[params.materialId] || MATERIAL_SURFACE_PRESETS.obsidian || MATERIAL_SURFACE_PRESETS.steel;
  const userSubject = String(params.prompt || '').trim().slice(0, 800);
  const itemCtx = params.itemContext && typeof params.itemContext === 'object' ? params.itemContext : null;
  const layerCount = Math.max(3, Math.min(6, Math.floor(Number(params.layerCount) || 4)));

  if (operation === 'upscale') {
    return '';
  }

  const matClause = `Surface material target: ${matPreset.label} (bank ${matPreset.bank}, roughness ${matPreset.roughness}, metalness ${matPreset.metalness}).`;
  const biomeClause = `Biome architectural lineage (${biome.id}): ${biome.architecturalLineage}. Key materials: ${biome.relicMaterials.join(', ')}. Lighting ceiling stays controlled with dark rest values (luminance 0.14-0.36) and clean specular highlights.`;

  if (operation === 'item_component') {
    const itName = String(itemCtx?.name || 'Citadel Relic').slice(0, 80);
    const itType = String(itemCtx?.type || 'Sword').slice(0, 32);
    const itElem = String(itemCtx?.element || 'physical').slice(0, 24);
    const craft = String(itemCtx?.craftLibraryName || itemCtx?.craftTradition || 'Historical Forged Steel').slice(0, 120);
    const stone = String(itemCtx?.stoneSetting || 'bezel').slice(0, 40);
    const lore = String(itemCtx?.lore || '').slice(0, 240);
    return [
      `Single isolated RPG equipment crafting study for "${itName}" (${itType}, ${itElem} affinity).`,
      `Craft & metallurgy tradition: ${craft}. Gemstone socket style: ${stone}. ${matClause}`,
      lore ? `Canonical item lore context (visual ornamentation only): ${lore}.` : '',
      userSubject ? `Creator study direction: ${userSubject}.` : '',
      'Strict framing: crisp orthographic front product study, clean silhouette, zero stat numbers, zero UI frame, zero text labels, flat neutral/transparent backdrop so silhouette reads cleanly at 96px, 64px, and 48px.',
    ].filter(Boolean).join(' ');
  }

  if (operation === 'projectile_study') {
    return [
      `2.5D isometric directional projectile sprite & material core study for KIZUNA combat VFX.`,
      `${matClause} ${biomeClause}`,
      userSubject ? `VFX study focus: ${userSubject}.` : 'Focused incandescent/crystalline core with clean outer soot or dark contrast rim.',
      'Strict rules: pure visual material/silhouette plate ONLY, zero floor telegraph rings, zero hitboxes, zero text, centered isolated sprite.',
    ].join(' ');
  }

  if (operation === 'component_reference') {
    return [
      `Isolated orthographic sculpted game prop / armor component sheet ready for Three.js extrusion and Sobel normal synthesis.`,
      `${biomeClause} ${matClause}`,
      userSubject ? `Component subject: ${userSubject}.` : 'Ornate dark-fantasy bronze/obsidian architectural weapon guard or crown crest.',
      'Strict rules: orthographic front view, centered silhouette, flat uniform background or transparent alpha, zero cast ground shadows, zero text.',
    ].join(' ');
  }

  if (operation === 'layer_decompose') {
    return [
      `Decompose the supplied artwork into ${layerCount} complete full-canvas RGBA layers stacked cleanly back-to-front:`,
      `Layer 0: base architectural ground/sky plate;`,
      `Layer 1: primary stone/metal structure or mid-ground pillars;`,
      `Layer 2: hero focal relief, trim, and ornamental engravings;`,
      layerCount >= 4 ? 'Layer 3: localized luminous ember/rune accents (subdued luminance).' : '',
      userSubject ? `Scene emphasis: ${userSubject}.` : '',
    ].filter(Boolean).join(' ');
  }

  if (operation === 'environment_concept') {
    return [
      `High-craft 38-degree overhead isometric dark-fantasy dungeon environment concept plate.`,
      biomeClause,
      matClause,
      userSubject ? `Architectural focus: ${userSubject}.` : 'Grounded stone flags with clear navigable combat floor contrast and motivated warm sconce pools.',
      'No UI overlays, no text, no modern clutter.',
    ].join(' ');
  }

  // Default: material_variation | surface_refine (seamless PBR diffuse plate for Sobel Normal/Roughness synthesis)
  const seamlessHint = operation === 'surface_refine' && params.hasMask
    ? 'Edit ONLY the masked region while preserving surrounding stonework silhouette, mortar lines, and lighting direction.'
    : 'Seamless tileable orthogonal top-down PBR diffuse albedo texture with evenly balanced diffuse lighting, baked ambient crevice depth, no hard directional cast shadows, zero bloom, ready for automatic Sobel normal and roughness map synthesis.';

  return [
    `${seamlessHint}`,
    matClause,
    biomeClause,
    userSubject ? `Creator surface variation: ${userSubject}.` : `Refined chiselwork, subtle surface patina, hairline cracks, and oxidized metallic inlay.`,
  ].join(' ');
}

/**
 * Pure request validator & Interactions API payload builder enforcing official SDK rules:
 * - No legacy `response_modalities`, `max_output_tokens`, or unsupported thinking levels
 * - Upscale passes image blocks ONLY (no text block, no aspect_ratio)
 * - Transparent PNG forces `image/png` on `gemini-nano-banana-3`
 * - Hard masks bind `image_metadata` (`base_image` + `mask`)
 */
export function buildNanoBananaInteractionRequest(params = {}) {
  const operation = NANO_BANANA_OPERATIONS.includes(params.operation)
    ? params.operation
    : 'material_variation';

  let model = String(params.model || NANO_BANANA_MODELS.FLASH_LITE).trim();
  if (!ALLOWED_NANO_BANANA_MODELS.includes(model)) {
    const err = new Error(`Unsupported Nano Banana model "${model}". Allowed: ${ALLOWED_NANO_BANANA_MODELS.join(', ')}`);
    err.statusCode = 400;
    err.code = 'INVALID_MODEL';
    throw err;
  }

  const transparent = Boolean(params.transparent);
  const aspectRatio = String(params.aspectRatio || '1:1').trim();
  const imageSize = params.imageSize ? String(params.imageSize).trim().toUpperCase() : '';
  const references = Array.isArray(params.references) ? params.references : [];

  if (references.length > MAX_REFERENCE_IMAGES) {
    const err = new Error(`Too many reference images (${references.length} > ${MAX_REFERENCE_IMAGES}).`);
    err.statusCode = 400;
    err.code = 'TOO_MANY_REFERENCES';
    throw err;
  }

  if (!ALLOWED_ASPECT_RATIOS.has(aspectRatio)) {
    const err = new Error(`Invalid aspectRatio "${aspectRatio}".`);
    err.statusCode = 400;
    err.code = 'INVALID_ASPECT_RATIO';
    throw err;
  }

  if (imageSize && !ALLOWED_IMAGE_SIZES.has(imageSize)) {
    const err = new Error(`Invalid imageSize "${imageSize}". Allowed: 1K, 2K, 4K, 8K.`);
    err.statusCode = 400;
    err.code = 'INVALID_IMAGE_SIZE';
    throw err;
  }

  const hasMask = references.some((r) => r?.role === 'mask');
  const requiresProV1Beta =
    operation === 'upscale' ||
    operation === 'layer_decompose' ||
    transparent ||
    hasMask ||
    imageSize === '2K' ||
    imageSize === '4K' ||
    imageSize === '8K' ||
    !FLASH_LITE_ASPECT_RATIOS.has(aspectRatio);

  if (requiresProV1Beta && model === NANO_BANANA_MODELS.FLASH_LITE) {
    const err = new Error(
      `Operation "${operation}" (transparent=${transparent}, mask=${hasMask}, size=${imageSize || 'default'}, ratio=${aspectRatio}) requires "${NANO_BANANA_MODELS.PRO_STUDIO}" (v1beta).`,
    );
    err.statusCode = 400;
    err.code = 'MODEL_CAPABILITY_MISMATCH';
    throw err;
  }

  const prompt = composeKizunaArtPrompt({ ...params, operation, hasMask });
  if (prompt.length > MAX_PROMPT_LENGTH) {
    const err = new Error(`Prompt exceeds ${MAX_PROMPT_LENGTH} character limit.`);
    err.statusCode = 400;
    err.code = 'PROMPT_TOO_LONG';
    throw err;
  }

  // Validate reference image buffers & annotations
  const imageInputBlocks = [];
  for (const ref of references) {
    if (!ref || !ref.buffer) continue;
    if (ref.buffer.length > MAX_IMAGE_BYTES) {
      const err = new Error(`Reference image exceeds ${MAX_IMAGE_BYTES} bytes.`);
      err.statusCode = 400;
      err.code = 'IMAGE_TOO_LARGE';
      throw err;
    }
    const mime = detectImageMime(ref.buffer);
    if (!mime) {
      const err = new Error('Reference image failed magic-byte verification (PNG/JPEG/WebP required).');
      err.statusCode = 400;
      err.code = 'INVALID_REFERENCE_IMAGE';
      throw err;
    }
    if (ref.role === 'mask' && mime !== 'image/png') {
      const err = new Error('Binary editing masks must be lossless PNG.');
      err.statusCode = 400;
      err.code = 'INVALID_MASK_FORMAT';
      throw err;
    }
    const block = {
      type: 'image',
      data: ref.buffer.toString('base64'),
      mime_type: mime,
    };
    if (hasMask && (ref.role === 'base_image' || ref.role === 'mask')) {
      block.annotations = [{ type: 'image_metadata', reference_type: ref.role }];
    }
    imageInputBlocks.push(block);
  }

  if (operation === 'upscale') {
    if (imageInputBlocks.length === 0) {
      const err = new Error('Upscale operation requires at least one reference PNG/JPEG/WebP image.');
      err.statusCode = 400;
      err.code = 'UPSCALE_REQUIRES_IMAGE';
      throw err;
    }
    const upscaleTarget = imageSize || '2K';
    if (!['2K', '4K', '8K'].includes(upscaleTarget)) {
      const err = new Error('Upscale target size must be 2K, 4K, or 8K.');
      err.statusCode = 400;
      err.code = 'INVALID_UPSCALE_SIZE';
      throw err;
    }
    // Upscale strictly sends image blocks ONLY (no text block, no aspect_ratio)
    return {
      model: NANO_BANANA_MODELS.PRO_STUDIO,
      operation,
      prompt: '[upscale task: image-only input per Nano Banana 3 spec]',
      payload: {
        model: NANO_BANANA_MODELS.PRO_STUDIO,
        input: imageInputBlocks,
        generation_config: { image_config: { task: 'upscale' } },
        response_format: {
          type: 'image',
          image_size: upscaleTarget,
        },
        store: false,
      },
      timeoutMs: 300_000,
    };
  }

  const input = [...imageInputBlocks, { type: 'text', text: prompt }];
  const responseFormat = {
    type: 'image',
    aspect_ratio: aspectRatio,
  };

  if (transparent && operation !== 'layer_decompose') {
    responseFormat.background = 'transparent';
    responseFormat.mime_type = 'image/png';
  } else if (operation === 'layer_decompose') {
    responseFormat.mime_type = 'image/png';
  }

  if (imageSize && model !== NANO_BANANA_MODELS.FLASH_LITE) {
    responseFormat.image_size = imageSize;
  }

  const payload = {
    model,
    input: input.length === 1 && !imageInputBlocks.length ? prompt : input,
    response_format: responseFormat,
    store: false,
  };

  const thinkingLevel = params.thinkingLevel && ALLOWED_THINKING_LEVELS.has(params.thinkingLevel)
    ? params.thinkingLevel
    : (operation === 'layer_decompose' ? 'high' : null);

  if (thinkingLevel && model === NANO_BANANA_MODELS.PRO_STUDIO) {
    payload.generation_config = { thinking_level: thinkingLevel };
  }

  return {
    model,
    operation,
    prompt,
    payload,
    timeoutMs: model === NANO_BANANA_MODELS.FLASH_LITE ? 60_000 : 300_000,
  };
}

export function extractImagesFromInteraction(interaction) {
  const images = [];
  if (interaction?.output_image?.data) {
    images.push({
      data: interaction.output_image.data,
      mimeType: interaction.output_image.mime_type || 'image/png',
    });
  }
  if (Array.isArray(interaction?.steps)) {
    for (const step of interaction.steps) {
      if (step?.type === 'model_output' && Array.isArray(step.content)) {
        for (const block of step.content) {
          if (block?.type === 'image' && block.data) {
            // Avoid duplicating output_image if identical first block
            if (images.length === 1 && images[0].data === block.data) continue;
            images.push({
              data: block.data,
              mimeType: block.mime_type || 'image/png',
            });
          }
        }
      }
    }
  }
  return images;
}

export function parseUpstreamGeminiError(err) {
  const msg = String(err?.message || err || 'Nano Banana request failed.');
  if (err?.name === 'AbortError' || /abort|cancel/i.test(msg)) {
    return { statusCode: 499, code: 'NANO_BANANA_CANCELLED', message: 'Generation cancelled by creator.' };
  }
  const statusFromErr = Number(err?.status || err?.statusCode || 0);
  if (statusFromErr === 402 || /402|prepayment credits|depleted/i.test(msg)) {
    return {
      statusCode: 402,
      code: 'GEMINI_CREDITS_DEPLETED',
      message: 'Upstream Gemini API returned HTTP 402 (prepayment credits depleted). Use Local PNG Candidate Import to test the pipeline offline, or top up billing in Google AI Studio.',
    };
  }
  if (statusFromErr === 401 || statusFromErr === 403 || /401|403|api key not valid|permission/i.test(msg)) {
    return {
      statusCode: 403,
      code: 'GEMINI_AUTH_REJECTED',
      message: `Upstream Gemini API rejected credentials (${msg.slice(0, 180)}).`,
    };
  }
  if (statusFromErr === 429 || /429|quota|rate limit/i.test(msg)) {
    return {
      statusCode: 429,
      code: 'GEMINI_RATE_LIMITED',
      message: `Upstream Gemini API rate limit reached: ${msg.slice(0, 180)}`,
    };
  }
  if (statusFromErr >= 400 && statusFromErr < 500) {
    return { statusCode: statusFromErr, code: 'GEMINI_CLIENT_ERROR', message: msg.slice(0, 260) };
  }
  return { statusCode: 502, code: 'GEMINI_UPSTREAM_ERROR', message: msg.slice(0, 260) };
}

export class NanoBananaService {
  constructor(opts = {}) {
    this.rootDir = path.resolve(opts.rootDir || process.cwd());
    this.candidatesDir = path.resolve(opts.candidatesDir || path.join(this.rootDir, 'models', 'custom', 'candidates'));
    this.backupsDir = path.join(this.candidatesDir, 'backups');
    this.auditLogPath = path.join(this.candidatesDir, 'audit.log.jsonl');
    this.glbModelsDir = path.resolve(opts.glbModelsDir || path.join(this.rootDir, 'models', 'glb'));
    this.maxCallsPerMinute = Math.max(1, Number(opts.maxCallsPerMinute || 12));
    this.maxCallsPerSession = Math.max(1, Number(opts.maxCallsPerSession || process.env.KIZUNA_NANO_BANANA_MAX_CALLS || 40));
    this.getApiKey = typeof opts.getApiKey === 'function'
      ? opts.getApiKey
      : () => String(process.env.GEMINI_API_KEY || '').trim();
    this.interactionsCreateOverride = typeof opts.interactionsCreate === 'function' ? opts.interactionsCreate : null;
    this._recentTimestamps = [];
    this._sessionCalls = 0;
    this._activeJobs = new Map();
  }

  async ensureDirectories() {
    await fs.promises.mkdir(this.candidatesDir, { recursive: true });
    await fs.promises.mkdir(this.backupsDir, { recursive: true });
  }

  async appendAuditLog(entry) {
    await this.ensureDirectories();
    const safeLine = JSON.stringify({
      at: new Date().toISOString(),
      ...entry,
    });
    await fs.promises.appendFile(this.auditLogPath, `${safeLine}\n`, 'utf8');
  }

  getStatus() {
    const apiKey = this.getApiKey();
    const now = Date.now();
    this._recentTimestamps = this._recentTimestamps.filter((ts) => now - ts < 60_000);
    return {
      ok: true,
      apiKeyConfigured: Boolean(apiKey || this.interactionsCreateOverride),
      defaultModel: NANO_BANANA_MODELS.FLASH_LITE,
      supportedModels: [...ALLOWED_NANO_BANANA_MODELS],
      supportedOperations: [...NANO_BANANA_OPERATIONS],
      rateLimit: {
        windowSec: 60,
        used: this._recentTimestamps.length,
        limit: this.maxCallsPerMinute,
      },
      budget: {
        used: this._sessionCalls,
        limit: this.maxCallsPerSession,
        remaining: Math.max(0, this.maxCallsPerSession - this._sessionCalls),
      },
      activeJobs: [...this._activeJobs.keys()],
      offlineCandidateImportReady: true,
    };
  }

  _checkAndReserveBudget() {
    const now = Date.now();
    this._recentTimestamps = this._recentTimestamps.filter((ts) => now - ts < 60_000);
    if (this._recentTimestamps.length >= this.maxCallsPerMinute) {
      const err = new Error(`Rate limit exceeded (${this.maxCallsPerMinute} Nano Banana calls/minute). Wait briefly before retrying.`);
      err.statusCode = 429;
      err.code = 'RATE_LIMIT_EXCEEDED';
      throw err;
    }
    if (this._sessionCalls >= this.maxCallsPerSession) {
      const err = new Error(`Session cost budget reached (${this.maxCallsPerSession} calls max). Increase KIZUNA_NANO_BANANA_MAX_CALLS or use Local PNG Candidate Import.`);
      err.statusCode = 429;
      err.code = 'BUDGET_EXCEEDED';
      throw err;
    }
    this._recentTimestamps.push(now);
    this._sessionCalls += 1;
  }

  cancelJob(jobId) {
    const id = String(jobId || '').trim();
    const job = this._activeJobs.get(id);
    if (!job) return { cancelled: false, jobId: id };
    job.controller.abort();
    this._activeJobs.delete(id);
    return { cancelled: true, jobId: id };
  }

  async _invokeInteraction(built, signal) {
    if (this.interactionsCreateOverride) {
      return await this.interactionsCreateOverride(built.payload, { signal, timeoutMs: built.timeoutMs });
    }
    const apiKey = this.getApiKey();
    if (!apiKey) {
      const err = new Error('GEMINI_API_KEY is not configured on the server. Use Local PNG Candidate Import or configure GEMINI_API_KEY in server environment.');
      err.statusCode = 503;
      err.code = 'GEMINI_API_KEY_MISSING';
      throw err;
    }
    const ai = new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: {
        timeout: built.timeoutMs,
        headers: { 'User-Agent': 'aistudio-build' },
      },
    });

    // Bounded single transient retry on 5xx only (never on 400/402/403/429/abort)
    let lastErr = null;
    for (let attempt = 0; attempt < 2; attempt++) {
      if (signal?.aborted) {
        const abortErr = new Error('Aborted');
        abortErr.name = 'AbortError';
        throw abortErr;
      }
      try {
        const callPromise = ai.interactions.create(built.payload);
        if (!signal) return await callPromise;
        return await Promise.race([
          callPromise,
          new Promise((_, reject) => {
            signal.addEventListener('abort', () => {
              const e = new Error('Aborted');
              e.name = 'AbortError';
              reject(e);
            }, { once: true });
          }),
        ]);
      } catch (err) {
        lastErr = err;
        const parsed = parseUpstreamGeminiError(err);
        if (parsed.statusCode < 500 || attempt === 1) {
          throw err;
        }
        await new Promise((r) => setTimeout(r, 400));
      }
    }
    throw lastErr;
  }

  async _persistCandidate({
    candidateId,
    title,
    operation,
    modelId,
    prompt,
    generationParameters,
    inputReferences,
    sourceHash,
    primaryBuffer,
    primaryExt,
    extraBuffers = [],
    biomeId = '',
    materialId = '',
    itemId = '',
  }) {
    await this.ensureDirectories();
    const imgTarget = resolveCandidateFile(this.candidatesDir, candidateId, primaryExt);
    const metaTarget = resolveCandidateFile(this.candidatesDir, candidateId, '.candidate.json');
    if (!imgTarget || !metaTarget) {
      const err = new Error('Invalid candidate ID.');
      err.statusCode = 400;
      throw err;
    }

    await atomicWriteFile(imgTarget.resolved, primaryBuffer);
    const extraLayerUrls = [];
    for (let i = 0; i < extraBuffers.length; i++) {
      const suffix = `_layer_${String(i + 1).padStart(2, '0')}.png`;
      const layerTarget = resolveCandidateFile(this.candidatesDir, candidateId, suffix);
      if (layerTarget) {
        await atomicWriteFile(layerTarget.resolved, extraBuffers[i]);
        extraLayerUrls.push(`/models/custom/candidates/${candidateId}${suffix}`);
      }
    }

    const nowIso = new Date().toISOString();
    const outputHash = sha256Hex(primaryBuffer);
    const imageUrl = `/models/custom/candidates/${candidateId}${primaryExt}`;
    const record = {
      schema: 'KIZUNA_NANO_BANANA_CANDIDATE_V1',
      id: candidateId,
      title: String(title || candidateId).slice(0, 120),
      operation,
      biomeId: biomeId || null,
      materialId: materialId || null,
      itemId: itemId || null,
      imageUrl,
      extraLayerUrls,
      createdAt: nowIso,
      updatedAt: nowIso,
      ledgerVerdict: 'UNREVIEWED',
      promotedAssetUrl: null,
      promotedCategory: null,
      promotedFilename: null,
      previousBackupRel: null,
      hadExistingTargetBeforePromote: false,
      // Strict required provenance schema
      ASSET_ID: candidateId,
      SOURCE_HASH: sourceHash,
      INPUT_REFERENCES: inputReferences,
      MODEL_ID: modelId,
      PROMPT: prompt,
      GENERATION_PARAMETERS: generationParameters,
      OUTPUT_HASH: outputHash,
      CREATOR_EDIT_HISTORY: [
        {
          at: nowIso,
          action: modelId === 'local-png-import' ? 'IMPORT_CANDIDATE' : 'GENERATE_CANDIDATE',
          verdict: 'UNREVIEWED',
          note: `Staged non-destructive candidate via ${modelId}`,
          targetUrl: imageUrl,
        },
      ],
      APPROVAL_STATUS: 'UNREVIEWED',
      EXPORT_VERSION: 0,
    };

    await atomicWriteFile(metaTarget.resolved, JSON.stringify(record, null, 2));
    return record;
  }

  async generateCandidate(body = {}) {
    const references = [];
    if (Array.isArray(body.references)) {
      for (const r of body.references) {
        if (!r?.dataBase64) continue;
        const buf = decodeBase64Payload(r.dataBase64);
        if (buf.length > 0) {
          references.push({
            role: String(r.role || 'reference'),
            label: String(r.label || r.role || 'ref').slice(0, 80),
            buffer: buf,
          });
        }
      }
    }

    const built = buildNanoBananaInteractionRequest({
      ...body,
      references,
    });

    const jobId = sanitizeSlug(body.jobId || `job_${Date.now().toString(36)}`, 'job');
    const controller = new AbortController();
    this._activeJobs.set(jobId, { controller, startedAt: Date.now() });

    const inputRefsMeta = references.map((r) => ({
      role: r.role,
      label: r.label,
      sha256: sha256Hex(r.buffer),
      bytes: r.buffer.length,
    }));
    const genParams = {
      operation: built.operation,
      aspectRatio: built.payload.response_format?.aspect_ratio || null,
      imageSize: built.payload.response_format?.image_size || null,
      transparent: Boolean(body.transparent),
      thinkingLevel: built.payload.generation_config?.thinking_level || null,
      task: built.payload.generation_config?.image_config?.task || null,
      biomeId: body.biomeId || null,
      materialId: body.materialId || null,
      itemId: body.itemContext?.id || body.itemId || null,
    };
    const sourceHash = sha256Hex(JSON.stringify({
      model: built.model,
      prompt: built.prompt,
      params: genParams,
      refs: inputRefsMeta.map((r) => r.sha256),
    }));

    this._checkAndReserveBudget();

    try {
      const interaction = await this._invokeInteraction(built, controller.signal);
      const imgs = extractImagesFromInteraction(interaction);
      if (!imgs.length) {
        const err = new Error(`Nano Banana (${built.model}) returned no generated image.`);
        err.statusCode = 502;
        err.code = 'EMPTY_GENERATION_OUTPUT';
        throw err;
      }

      const decoded = imgs.map((im) => Buffer.from(im.data, 'base64'));
      const mime = detectImageMime(decoded[0]);
      if (!mime) {
        const err = new Error('Generated output bytes failed image magic-byte check.');
        err.statusCode = 502;
        err.code = 'INVALID_OUTPUT_BYTES';
        throw err;
      }
      const ext = mime === 'image/jpeg' ? '.jpg' : (mime === 'image/webp' ? '.webp' : '.png');
      const candidateId = makeCandidateId(body.namePrefix || built.operation);
      const record = await this._persistCandidate({
        candidateId,
        title: body.title || `${built.operation} (${body.materialId || body.biomeId || 'study'})`,
        operation: built.operation,
        modelId: built.model,
        prompt: built.prompt,
        generationParameters: genParams,
        inputReferences: inputRefsMeta,
        sourceHash,
        primaryBuffer: decoded[0],
        primaryExt: ext,
        extraBuffers: decoded.slice(1),
        biomeId: body.biomeId,
        materialId: body.materialId,
        itemId: body.itemContext?.id || body.itemId,
      });

      await this.appendAuditLog({
        event: 'GENERATE_CANDIDATE',
        status: 'ok',
        candidateId: record.id,
        modelId: built.model,
        operation: built.operation,
        outputHash: record.OUTPUT_HASH,
      });

      return { ok: true, jobId, candidate: record };
    } catch (err) {
      const parsed = parseUpstreamGeminiError(err);
      await this.appendAuditLog({
        event: 'GENERATE_CANDIDATE',
        status: 'error',
        code: parsed.code,
        statusCode: parsed.statusCode,
        modelId: built.model,
        operation: built.operation,
      }).catch(() => {});
      const outErr = new Error(parsed.message);
      outErr.statusCode = parsed.statusCode;
      outErr.code = parsed.code;
      throw outErr;
    } finally {
      this._activeJobs.delete(jobId);
    }
  }

  async importLocalCandidate(body = {}) {
    const buf = decodeBase64Payload(body.dataBase64);
    const mime = detectImageMime(buf);
    if (!mime) {
      const err = new Error('Expected a valid PNG/JPEG/WebP image for offline candidate staging.');
      err.statusCode = 400;
      err.code = 'INVALID_IMAGE_FILE';
      throw err;
    }
    if (buf.length > MAX_IMAGE_BYTES) {
      const err = new Error(`Image exceeds ${MAX_IMAGE_BYTES} bytes.`);
      err.statusCode = 400;
      err.code = 'IMAGE_TOO_LARGE';
      throw err;
    }
    const ext = mime === 'image/jpeg' ? '.jpg' : (mime === 'image/webp' ? '.webp' : '.png');
    const operation = NANO_BANANA_OPERATIONS.includes(body.operation) ? body.operation : 'surface_refine';
    const prompt = String(body.prompt || composeKizunaArtPrompt({ ...body, operation })).slice(0, MAX_PROMPT_LENGTH);
    const genParams = {
      operation,
      biomeId: body.biomeId || null,
      materialId: body.materialId || null,
      itemId: body.itemId || body.itemContext?.id || null,
      originalFilename: String(body.filename || 'local_import.png').slice(0, 80),
    };
    const bufHash = sha256Hex(buf);
    const candidateId = makeCandidateId(body.namePrefix || sanitizeSlug(body.filename?.replace(/\.[^.]+$/, ''), operation));
    const record = await this._persistCandidate({
      candidateId,
      title: body.title || body.filename || `${operation} local candidate`,
      operation,
      modelId: 'local-png-import',
      prompt,
      generationParameters: genParams,
      inputReferences: [{ role: 'local_file', label: genParams.originalFilename, sha256: bufHash, bytes: buf.length }],
      sourceHash: bufHash,
      primaryBuffer: buf,
      primaryExt: ext,
      biomeId: body.biomeId,
      materialId: body.materialId,
      itemId: body.itemId || body.itemContext?.id,
    });

    await this.appendAuditLog({
      event: 'IMPORT_CANDIDATE',
      status: 'ok',
      candidateId: record.id,
      outputHash: record.OUTPUT_HASH,
    });

    return { ok: true, candidate: record };
  }

  async listCandidates() {
    await this.ensureDirectories();
    const files = (await fs.promises.readdir(this.candidatesDir)).filter((f) => f.endsWith('.candidate.json'));
    const list = [];
    for (const f of files) {
      const full = path.resolve(this.candidatesDir, f);
      if (!full.startsWith(this.candidatesDir + path.sep)) continue;
      try {
        const parsed = JSON.parse(await fs.promises.readFile(full, 'utf8'));
        if (parsed?.id) list.push(parsed);
      } catch {
        // Ignore malformed metadata file
      }
    }
    list.sort((a, b) => String(b.updatedAt || b.createdAt || '').localeCompare(String(a.updatedAt || a.createdAt || '')));
    return list;
  }

  async getCandidate(candidateId) {
    const target = resolveCandidateFile(this.candidatesDir, candidateId, '.candidate.json');
    if (!target || !fs.existsSync(target.resolved)) return null;
    return JSON.parse(await fs.promises.readFile(target.resolved, 'utf8'));
  }

  async updateCandidateReview(candidateId, { verdict, note } = {}) {
    const record = await this.getCandidate(candidateId);
    if (!record) {
      const err = new Error('Candidate not found.');
      err.statusCode = 404;
      throw err;
    }
    const allowedVerdicts = new Set(['UNREVIEWED', 'KEEP_CANDIDATE', 'KEEP_ORIGINAL', 'NEEDS_TWEAK']);
    const nextVerdict = allowedVerdicts.has(verdict) ? verdict : record.ledgerVerdict;
    const nowIso = new Date().toISOString();
    record.ledgerVerdict = nextVerdict;
    if (nextVerdict === 'KEEP_ORIGINAL' && record.APPROVAL_STATUS === 'UNREVIEWED') {
      record.APPROVAL_STATUS = 'REJECTED';
    } else if (nextVerdict === 'KEEP_CANDIDATE' && record.APPROVAL_STATUS === 'UNREVIEWED') {
      record.APPROVAL_STATUS = 'APPROVED';
    }
    record.updatedAt = nowIso;
    record.CREATOR_EDIT_HISTORY.push({
      at: nowIso,
      action: 'REVIEW_VERDICT',
      verdict: nextVerdict,
      note: String(note || '').slice(0, 240),
      targetUrl: record.imageUrl,
    });
    const metaTarget = resolveCandidateFile(this.candidatesDir, candidateId, '.candidate.json');
    await atomicWriteFile(metaTarget.resolved, JSON.stringify(record, null, 2));
    return record;
  }

  async promoteCandidate(candidateId, opts = {}) {
    const record = await this.getCandidate(candidateId);
    if (!record) {
      const err = new Error('Candidate not found.');
      err.statusCode = 404;
      throw err;
    }
    const relImg = String(record.imageUrl || '').replace(/^\/models\/custom\/candidates\//, '');
    const imgPath = path.resolve(this.candidatesDir, relImg);
    if (!imgPath.startsWith(this.candidatesDir + path.sep) || !fs.existsSync(imgPath)) {
      const err = new Error('Candidate image file is missing on disk.');
      err.statusCode = 404;
      throw err;
    }
    const imgBuf = await fs.promises.readFile(imgPath);
    const ext = path.extname(imgPath) || '.png';
    const rawBase = String(opts.targetFilename || `${record.id}_approved`).replace(/\.(png|jpe?g|webp)$/i, '');
    const baseSlug = sanitizeSlug(rawBase, record.id);
    const finalFilename = `${baseSlug}${ext}`;
    const destTexturePath = path.resolve(this.glbModelsDir, 'textures', finalFilename);
    if (!destTexturePath.startsWith(path.resolve(this.glbModelsDir, 'textures') + path.sep)) {
      const err = new Error('Invalid promotion filename.');
      err.statusCode = 400;
      throw err;
    }

    await this.ensureDirectories();
    let backupRel = null;
    let existedBefore = false;
    if (fs.existsSync(destTexturePath)) {
      existedBefore = true;
      const backupName = `${record.id}_prev_${Date.now()}${ext}`;
      const backupAbs = path.resolve(this.backupsDir, backupName);
      if (backupAbs.startsWith(this.backupsDir + path.sep)) {
        await atomicWriteFile(backupAbs, await fs.promises.readFile(destTexturePath));
        backupRel = backupName;
      }
    }

    const saved = await saveGlbAssetFromBase64(this.glbModelsDir, {
      category: 'textures',
      filename: finalFilename,
      dataBase64: imgBuf.toString('base64'),
    });
    if (!saved.ok) {
      const err = new Error(saved.error || 'Promotion failed texture validation.');
      err.statusCode = saved.status || 400;
      throw err;
    }

    const nowIso = new Date().toISOString();
    record.APPROVAL_STATUS = 'PROMOTED';
    record.ledgerVerdict = 'KEEP_CANDIDATE';
    record.EXPORT_VERSION = (Number(record.EXPORT_VERSION) || 0) + 1;
    record.promotedAssetUrl = saved.asset.url;
    record.promotedCategory = 'textures';
    record.promotedFilename = saved.asset.filename;
    record.hadExistingTargetBeforePromote = existedBefore;
    record.previousBackupRel = backupRel;
    record.updatedAt = nowIso;
    record.CREATOR_EDIT_HISTORY.push({
      at: nowIso,
      action: 'PROMOTE_TO_TEXTURE_LIBRARY',
      verdict: 'KEEP_CANDIDATE',
      note: String(opts.note || `Promoted to ${saved.asset.url}`).slice(0, 240),
      targetUrl: saved.asset.url,
    });

    const metaTarget = resolveCandidateFile(this.candidatesDir, candidateId, '.candidate.json');
    await atomicWriteFile(metaTarget.resolved, JSON.stringify(record, null, 2));

    await this.appendAuditLog({
      event: 'PROMOTE_CANDIDATE',
      status: 'ok',
      candidateId: record.id,
      targetUrl: saved.asset.url,
      exportVersion: record.EXPORT_VERSION,
    });

    return { ok: true, candidate: record, asset: saved.asset };
  }

  async rollbackCandidate(candidateId) {
    const record = await this.getCandidate(candidateId);
    if (!record) {
      const err = new Error('Candidate not found.');
      err.statusCode = 404;
      throw err;
    }
    if (!record.promotedFilename) {
      const err = new Error('Candidate has not been promoted yet.');
      err.statusCode = 400;
      throw err;
    }

    const destTexturePath = path.resolve(this.glbModelsDir, 'textures', record.promotedFilename);
    if (destTexturePath.startsWith(path.resolve(this.glbModelsDir, 'textures') + path.sep)) {
      if (record.hadExistingTargetBeforePromote && record.previousBackupRel) {
        const backupAbs = path.resolve(this.backupsDir, record.previousBackupRel);
        if (backupAbs.startsWith(this.backupsDir + path.sep) && fs.existsSync(backupAbs)) {
          await atomicWriteFile(destTexturePath, await fs.promises.readFile(backupAbs));
        }
      } else if (fs.existsSync(destTexturePath)) {
        await fs.promises.unlink(destTexturePath);
      }
    }

    const prevUrl = record.promotedAssetUrl;
    const nowIso = new Date().toISOString();
    record.APPROVAL_STATUS = 'ROLLED_BACK';
    record.ledgerVerdict = 'KEEP_ORIGINAL';
    record.promotedAssetUrl = null;
    record.updatedAt = nowIso;
    record.CREATOR_EDIT_HISTORY.push({
      at: nowIso,
      action: 'ROLLBACK_PROMOTION',
      verdict: 'KEEP_ORIGINAL',
      note: `Rolled back promotion from ${prevUrl || 'textures'}`,
      targetUrl: record.imageUrl,
    });

    const metaTarget = resolveCandidateFile(this.candidatesDir, candidateId, '.candidate.json');
    await atomicWriteFile(metaTarget.resolved, JSON.stringify(record, null, 2));

    await this.appendAuditLog({
      event: 'ROLLBACK_CANDIDATE',
      status: 'ok',
      candidateId: record.id,
      rolledBackFrom: prevUrl,
    });

    return { ok: true, candidate: record };
  }

  async deleteCandidate(candidateId) {
    const record = await this.getCandidate(candidateId);
    if (!record) {
      const err = new Error('Candidate not found.');
      err.statusCode = 404;
      throw err;
    }
    const metaTarget = resolveCandidateFile(this.candidatesDir, candidateId, '.candidate.json');
    const relImg = String(record.imageUrl || '').replace(/^\/models\/custom\/candidates\//, '');
    const imgPath = path.resolve(this.candidatesDir, relImg);
    if (imgPath.startsWith(this.candidatesDir + path.sep) && fs.existsSync(imgPath)) {
      await fs.promises.unlink(imgPath);
    }
    for (const extraUrl of record.extraLayerUrls || []) {
      const relExtra = String(extraUrl || '').replace(/^\/models\/custom\/candidates\//, '');
      const extraPath = path.resolve(this.candidatesDir, relExtra);
      if (extraPath.startsWith(this.candidatesDir + path.sep) && fs.existsSync(extraPath)) {
        await fs.promises.unlink(extraPath);
      }
    }
    if (metaTarget && fs.existsSync(metaTarget.resolved)) {
      await fs.promises.unlink(metaTarget.resolved);
    }
    await this.appendAuditLog({ event: 'DELETE_CANDIDATE', status: 'ok', candidateId: record.id });
    return { ok: true, deletedId: record.id };
  }
}

export { UNIVERSE_BIOME_BIBLE };
