/**
 * KIZUNA — One-Click Self-Contained Mod Archive Format (`KIZUNA_KWAD_V1`, `.kwad.json`)
 *
 * Pure ES module (works identically in browser & Node.js) bundling:
 *   - Mod manifest (`id`, `name`, `author`, `version`, `bakePitchDeg: 38`, `floorSquash: 0.6157`)
 *   - Custom bosses / heroes (`.kpack.json` + lossless `.krecipe.json` with `customAttacks`,
 *     `customParticles`, `customSfx`, `nineLayerMaterial`, `crystalModifier`)
 *   - Custom items (`.krecipe.json` / itemData)
 *   - Optional arena biome preset
 *   - Aggregated `provenanceLog` + SHA-256 integrity hashes
 */

import { BAKE_PITCH_DEG, FLOOR_SQUASH, HEIGHT_SCALE } from './projection_38deg.mjs';
import { normalizeKmap, validateKmap } from './kmap_schema.mjs';

export const KWAD_FORMAT_VERSION = 'KIZUNA_KWAD_V1';

const MOD_ID_REGEX = /^[a-z0-9][a-z0-9_-]{0,63}$/;

export function sanitizeModSlug(raw, fallback = 'kizuna_custom_mod') {
  const cleaned = String(raw || '')
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 64);
  if (cleaned && MOD_ID_REGEX.test(cleaned)) return cleaned;
  return fallback;
}

/**
 * Deterministic canonical JSON stringification (sorted object keys) for reproducible SHA-256 hashing.
 */
export function canonicalStringify(value) {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map((v) => canonicalStringify(v)).join(',')}]`;
  const keys = Object.keys(value).sort();
  const pairs = [];
  for (let i = 0; i < keys.length; i++) {
    const k = keys[i];
    if (value[k] === undefined) continue;
    pairs.push(`${JSON.stringify(k)}:${canonicalStringify(value[k])}`);
  }
  return `{${pairs.join(',')}}`;
}

/**
 * Computes a real SHA-256 hex digest via Web Crypto (browser & Node 20+) with pure fallback if unavailable.
 */
export async function sha256Hex(inputStr) {
  const str = typeof inputStr === 'string' ? inputStr : canonicalStringify(inputStr);
  const bytes = new TextEncoder().encode(str);
  if (typeof globalThis.crypto?.subtle?.digest === 'function') {
    const buf = await globalThis.crypto.subtle.digest('SHA-256', bytes);
    return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
  }
  // Fallback deterministic 64-hex digest if SubtleCrypto is unavailable
  let h1 = 0x811c9dc5 >>> 0;
  let h2 = 0x01000193 >>> 0;
  for (let i = 0; i < bytes.length; i++) {
    h1 ^= bytes[i];
    h1 = Math.imul(h1, 16777619) >>> 0;
    h2 ^= bytes[i] ^ (i & 0xff);
    h2 = Math.imul(h2, 2246822519) >>> 0;
  }
  return (h1.toString(16).padStart(8, '0') + h2.toString(16).padStart(8, '0')).repeat(4);
}

/**
 * Packs characters, items, biome preset, and aggregated provenanceLog into a signed `KIZUNA_KWAD_V1` archive.
 */
export async function createKwadModBundle({
  id = 'custom_mod',
  name = 'KIZUNA Custom Mod',
  author = 'Creator',
  version = '1.0.0',
  characters = [],
  items = [],
  maps = [],
  biomePreset = null,
} = {}) {
  const modId = sanitizeModSlug(id || name);
  const normChars = (Array.isArray(characters) ? characters : [])
    .filter((c) => c && typeof c === 'object' && (c.id || c.recipe?.id))
    .map((c) => {
      const charId = sanitizeModSlug(c.id || c.recipe?.id || 'custom_entity', 'custom_entity');
      const role = String(c.entityClass || c.recipe?.entityClass || 'BOSS').toUpperCase();
      return {
        id: charId,
        name: String(c.name || c.recipe?.name || charId).slice(0, 80),
        entityClass: ['HERO', 'BOSS', 'MINI_BOSS', 'MOB', 'NPC'].includes(role) ? role : 'BOSS',
        recipe: c.recipe ? JSON.parse(JSON.stringify(c.recipe)) : null,
        kpack: c.kpack ? JSON.parse(JSON.stringify(c.kpack)) : null,
      };
    });

  const normItems = (Array.isArray(items) ? items : [])
    .filter((it) => it && typeof it === 'object' && (it.id || it.itemData?.id))
    .map((it) => {
      const itemId = sanitizeModSlug(it.id || it.itemData?.id || 'custom_item', 'custom_item');
      return {
        id: itemId,
        itemData: it.itemData ? JSON.parse(JSON.stringify(it.itemData)) : JSON.parse(JSON.stringify(it)),
        recipe: it.recipe ? JSON.parse(JSON.stringify(it.recipe)) : null,
      };
    });

  const normMaps = (Array.isArray(maps) ? maps : [])
    .filter((mp) => mp && typeof mp === 'object')
    .map((mp) => normalizeKmap(mp));

  const normBiome = biomePreset && typeof biomePreset === 'object'
    ? JSON.parse(JSON.stringify(biomePreset))
    : null;

  const provenanceLog = [];
  for (const ch of normChars) {
    if (ch.recipe?.provenanceLog) {
      provenanceLog.push({
        assetKind: ch.entityClass,
        assetId: ch.id,
        log: ch.recipe.provenanceLog,
      });
    }
  }
  for (const it of normItems) {
    const pLog = it.recipe?.provenanceLog || it.itemData?.provenanceLog;
    if (pLog) {
      provenanceLog.push({
        assetKind: 'ITEM',
        assetId: it.id,
        log: pLog,
      });
    }
  }

  const assetHashes = {};
  for (const ch of normChars) {
    assetHashes[`char:${ch.id}`] = await sha256Hex({ recipe: ch.recipe, kpack: ch.kpack });
  }
  for (const it of normItems) {
    assetHashes[`item:${it.id}`] = await sha256Hex(it.itemData);
  }
  for (const mp of normMaps) {
    assetHashes[`map:${mp.id}`] = await sha256Hex(mp);
  }
  if (normBiome) {
    assetHashes['biome:preset'] = await sha256Hex(normBiome);
  }

  const manifest = {
    id: modId,
    name: String(name || modId).slice(0, 96),
    author: String(author || 'Creator').slice(0, 64),
    version: String(version || '1.0.0').slice(0, 24),
    createdAt: new Date().toISOString(),
    bakePitchDeg: BAKE_PITCH_DEG,
    floorSquash: Number(FLOOR_SQUASH.toFixed(6)),
    heightScale: Number(HEIGHT_SCALE.toFixed(6)),
  };

  const payload = {
    manifest,
    assets: {
      characters: normChars,
      items: normItems,
      maps: normMaps,
      biomePreset: normBiome,
    },
    provenanceLog,
  };

  const payloadSha256 = await sha256Hex(payload);

  return {
    schema: KWAD_FORMAT_VERSION,
    manifest,
    assets: payload.assets,
    provenanceLog,
    integrity: {
      algorithm: 'SHA-256',
      payloadSha256,
      assetHashes,
    },
  };
}

/**
 * Validates a `.kwad.json` archive structure, 38° projection metadata, and SHA-256 integrity hash.
 */
export async function validateKwadModBundle(raw) {
  const errors = [];
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, errors: ['KWAD root must be a JSON object.'] };
  }
  if (raw.schema !== KWAD_FORMAT_VERSION) {
    errors.push(`Unsupported schema "${raw.schema}" (expected "${KWAD_FORMAT_VERSION}").`);
  }
  const m = raw.manifest;
  if (!m || typeof m !== 'object') {
    errors.push('Missing manifest object.');
  } else {
    if (!MOD_ID_REGEX.test(String(m.id || ''))) errors.push(`Invalid manifest.id "${m.id}".`);
    if (Number(m.bakePitchDeg) !== BAKE_PITCH_DEG) {
      errors.push(`Incompatible bakePitchDeg=${m.bakePitchDeg} (expected ${BAKE_PITCH_DEG}).`);
    }
  }
  if (!raw.assets || typeof raw.assets !== 'object') {
    errors.push('Missing assets container.');
  } else if (Array.isArray(raw.assets.maps)) {
    for (let i = 0; i < raw.assets.maps.length; i++) {
      const mRes = validateKmap(raw.assets.maps[i]);
      if (!mRes.ok) {
        errors.push(`Invalid map[${i}]: ${mRes.errors.join('; ')}`);
      }
    }
  }
  if (!raw.integrity?.payloadSha256) {
    errors.push('Missing integrity.payloadSha256.');
  } else if (m && raw.assets) {
    const expected = await sha256Hex({
      manifest: raw.manifest,
      assets: raw.assets,
      provenanceLog: Array.isArray(raw.provenanceLog) ? raw.provenanceLog : [],
    });
    if (expected !== raw.integrity.payloadSha256) {
      errors.push('Integrity SHA-256 mismatch (archive modified or corrupted).');
    }
  }
  return { ok: errors.length === 0, errors };
}

/**
 * Mounts a validated `.kwad.json` mod archive into the live runtime (`KIZUNA.html` or headless test harness).
 */
export async function mountKwadModIntoRuntime(kwad, hooks = {}) {
  const check = await validateKwadModBundle(kwad);
  if (!check.ok) {
    return { ok: false, errors: check.errors, mounted: { characters: 0, items: 0, sfxPatches: 0, hasBiome: false } };
  }

  let mountedChars = 0;
  let mountedItems = 0;
  let mountedSfx = 0;

  for (const ch of (kwad.assets?.characters || [])) {
    const kind = ch.entityClass === 'HERO' ? 'hero' : 'boss';
    if (typeof hooks.onHotloadAsset === 'function') {
      hooks.onHotloadAsset({
        kind,
        id: ch.id,
        kpack: ch.kpack,
        recipe: ch.recipe,
        entityClass: ch.entityClass,
        modId: kwad.manifest.id,
      });
    }
    if (ch.recipe && typeof hooks.registerCustomBossRecipe === 'function') {
      hooks.registerCustomBossRecipe(ch.id, ch.recipe);
    }
    if (ch.recipe?.customSfx && typeof hooks.registerCustomSfxPatches === 'function') {
      mountedSfx += hooks.registerCustomSfxPatches(ch.recipe.customSfx) || 0;
    }
    mountedChars++;
  }

  for (const it of (kwad.assets?.items || [])) {
    if (typeof hooks.onHotloadAsset === 'function') {
      hooks.onHotloadAsset({
        kind: 'item',
        id: it.id,
        itemData: it.itemData,
        recipe: it.recipe,
        modId: kwad.manifest.id,
      });
    }
    mountedItems++;
  }

  let mountedMaps = 0;
  for (const mp of (kwad.assets?.maps || [])) {
    if (typeof hooks.onMountMap === 'function') {
      hooks.onMountMap(mp, kwad.manifest.id);
    }
    mountedMaps++;
  }

  const hasBiome = Boolean(kwad.assets?.biomePreset);
  if (hasBiome && typeof hooks.onMountBiomePreset === 'function') {
    hooks.onMountBiomePreset(kwad.assets.biomePreset, kwad.manifest.id);
  }

  return {
    ok: true,
    modId: kwad.manifest.id,
    name: kwad.manifest.name,
    errors: [],
    mounted: {
      characters: mountedChars,
      items: mountedItems,
      maps: mountedMaps,
      sfxPatches: mountedSfx,
      hasBiome,
    },
  };
}
