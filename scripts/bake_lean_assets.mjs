/**
 * KIZUNA Build-Time Lean Baker & Brotli Sidecar Generator (Lean Items #7 & #9)
 *
 * Bakes once at build time so runtime reads flat precomputed answers:
 * - Monospace glyph metrics table (deterministic cell advance/ascent/descent)
 * - Hero Radial Light LUT (replaces runtime wall-shadowcast FOV — rejected for open arena)
 * - Arena margin/pillar flow-field vector grid (Uint8/Int8 quantized)
 * - All 30 canonical bosses x 7 attacks (210) telegraph geometry envelopes
 * - Content-hashed manifest + Brotli (.br) sidecars for models/pack/*.kpack.json
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import zlib from 'node:zlib';

import { CANONICAL_BOSS_ATTACK_SPECS } from '../src/game/boss_attack_catalog.mjs';
import { cookFlatIdTable } from '../src/engine/lean_primitives.mjs';
import { GENERATOR_VERSION, CURATED_SEEDS, LOCKED_CURATED_SIGNATURES } from '../src/game/curated_seeds.mjs';

const ROOT = process.cwd();
const PACK_DIR = path.join(ROOT, 'models', 'pack');
const OUT_DIR = path.join(ROOT, 'models', 'baked');
const MANIFEST_PATH = path.join(OUT_DIR, 'lean_bake_manifest.json');

function sha256Hex(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function bakeGlyphMetrics() {
  const sizes = [10, 12, 14, 16, 18, 24];
  const table = {};
  for (const px of sizes) {
    table[`mono_${px}`] = {
      font: `${px}px ui-monospace, SFMono-Regular, Menlo, monospace`,
      cellW: Number((px * 0.62).toFixed(2)),
      cellH: Number((px * 1.18).toFixed(2)),
      ascent: Number((px * 0.88).toFixed(2)),
      descent: Number((px * 0.22).toFixed(2)),
    };
  }
  return table;
}

function bakeHeroRadialLightLut(bins = 64) {
  // Quantized radial light radius attenuation curve (0 = hero center, bins-1 = dark edge).
  const lut = new Array(bins);
  for (let i = 0; i < bins; i++) {
    const t = i / (bins - 1);
    // Warm inner visibility tapering into obsidian void for Diablo-style sightlines.
    const intensity = Math.max(0, Math.min(1, Math.pow(1 - t, 1.65)));
    lut[i] = Number(intensity.toFixed(4));
  }
  return {
    bins,
    fovNote: 'Classic tile-shadowcast FOV intentionally rejected for KIZUNA open arena; baked radial light LUT used instead.',
    curve: lut,
  };
}

function bakeArenaFlowField(cols = 32, rows = 18) {
  // Points entities smoothly toward arena center (16, 9) while pushing clear of outer margins.
  const cx = (cols - 1) * 0.5;
  const cy = (rows - 1) * 0.5;
  const vx = new Array(cols * rows);
  const vy = new Array(cols * rows);
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const dx = cx - x;
      const dy = cy - y;
      const len = Math.hypot(dx, dy) || 1;
      const edgeBias = (x === 0 || x === cols - 1 || y === 0 || y === rows - 1) ? 1.0 : 0.0;
      const scale = edgeBias ? 127 : 100;
      vx[y * cols + x] = Math.round((dx / len) * scale);
      vy[y * cols + x] = Math.round((dy / len) * scale);
    }
  }
  return { cols, rows, encoding: 'Int8Scaled100', vx, vy };
}

function bakeTelegraphShapes() {
  const entries = [];
  for (const [bossId, slots] of Object.entries(CANONICAL_BOSS_ATTACK_SPECS)) {
    for (const [attackId, spec] of Object.entries(slots)) {
      const shape = spec.aoeR > 0
        ? { kind: 'circle', radius: Number(spec.aoeR) }
        : { kind: 'capsule', length: Number(spec.rangePx || 320), halfW: Number(spec.halfW || 24) };
      entries.push({
        id: `${bossId}.${attackId}`,
        bossId,
        attackId,
        attackClass: spec.attackClass || 'LINEAR_PROJECTILE',
        rangePx: Number(spec.rangePx || 0),
        halfW: Number(spec.halfW || 0),
        aoeR: Number(spec.aoeR || 0),
        dur: Number(spec.dur || 60),
        lock: Number(spec.lock || 20),
        fire: Number(spec.fire || 32),
        ohk: Boolean(spec.ohk),
        shape,
      });
    }
  }
  const cooked = cookFlatIdTable(entries, {
    idField: 'id',
    requiredFields: ['bossId', 'attackId', 'attackClass'],
    numericFields: ['rangePx', 'halfW', 'aoeR', 'dur', 'lock', 'fire'],
    schemaName: 'BAKED_TELEGRAPH_SHAPES',
  });
  if (!cooked.ok) {
    throw new Error(`Telegraph bake schema failed: ${cooked.errors.join('; ')}`);
  }
  return {
    count: entries.length,
    bossCount: Object.keys(CANONICAL_BOSS_ATTACK_SPECS).length,
    roundTripOk: cooked.table.roundTripCheck(),
    digest: sha256Hex(Buffer.from(JSON.stringify(entries), 'utf8')),
    entries,
  };
}

function bakeBrotliSidecarsAndHashes() {
  const files = fs.readdirSync(PACK_DIR)
    .filter((f) => f.endsWith('.kpack.json'))
    .sort();
  let totalRawBytes = 0;
  let totalGzBytes = 0;
  let totalBrBytes = 0;
  const manifest = {};

  for (const name of files) {
    const full = path.join(PACK_DIR, name);
    const raw = fs.readFileSync(full);
    const hash = sha256Hex(raw);
    const shortHash = hash.slice(0, 12);

    const gzPath = `${full}.gz`;
    let gzSize = 0;
    if (fs.existsSync(gzPath)) {
      gzSize = fs.statSync(gzPath).size;
    } else {
      const gz = zlib.gzipSync(raw, { level: 6 });
      fs.writeFileSync(gzPath, gz);
      gzSize = gz.length;
    }

    const brPath = `${full}.br`;
    let brSize = 0;
    if (fs.existsSync(brPath) && fs.statSync(brPath).mtimeMs >= fs.statSync(full).mtimeMs) {
      brSize = fs.statSync(brPath).size;
    } else {
      const br = zlib.brotliCompressSync(raw, {
        params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 5 },
      });
      fs.writeFileSync(brPath, br);
      brSize = br.length;
    }

    totalRawBytes += raw.length;
    totalGzBytes += gzSize;
    totalBrBytes += brSize;

    manifest[name] = {
      sha256: hash,
      contentHashedName: `${name.replace('.kpack.json', '')}.${shortHash}.kpack.json`,
      rawBytes: raw.length,
      gzBytes: gzSize,
      brBytes: brSize,
    };
  }
  return {
    packCount: files.length,
    totalRawBytes,
    totalGzBytes,
    totalBrBytes,
    brSavingsVsRawPct: Number(((1 - totalBrBytes / Math.max(1, totalRawBytes)) * 100).toFixed(1)),
    brSavingsVsGzPct: Number(((1 - totalBrBytes / Math.max(1, totalGzBytes)) * 100).toFixed(1)),
    packs: manifest,
  };
}

function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const glyphMetrics = bakeGlyphMetrics();
  const radialLightLut = bakeHeroRadialLightLut(64);
  const arenaFlowField = bakeArenaFlowField(32, 18);
  const telegraphs = bakeTelegraphShapes();
  const assetCompression = bakeBrotliSidecarsAndHashes();

  const payload = {
    schema: 'KIZUNA_LEAN_BAKE_MANIFEST_V1',
    generatorVersion: GENERATOR_VERSION,
    curatedSeedsCount: CURATED_SEEDS.length,
    curatedSignatures: LOCKED_CURATED_SIGNATURES,
    glyphMetrics,
    radialLightLut,
    arenaFlowField,
    telegraphs: {
      count: telegraphs.count,
      bossCount: telegraphs.bossCount,
      roundTripOk: telegraphs.roundTripOk,
      digest: telegraphs.digest,
      shapes: telegraphs.entries,
    },
    assetCompression,
  };
  const body = JSON.stringify(payload);
  payload.manifestHash = sha256Hex(Buffer.from(body, 'utf8'));

  fs.writeFileSync(MANIFEST_PATH, JSON.stringify(payload, null, 2));
  console.log(JSON.stringify({
    ok: true,
    manifestPath: 'models/baked/lean_bake_manifest.json',
    manifestHash: payload.manifestHash,
    telegraphCount: telegraphs.count,
    packCount: assetCompression.packCount,
    rawMB: Number((assetCompression.totalRawBytes / (1024 * 1024)).toFixed(2)),
    gzMB: Number((assetCompression.totalGzBytes / (1024 * 1024)).toFixed(2)),
    brMB: Number((assetCompression.totalBrBytes / (1024 * 1024)).toFixed(2)),
    brSavingsVsRawPct: assetCompression.brSavingsVsRawPct,
    brSavingsVsGzPct: assetCompression.brSavingsVsGzPct,
  }, null, 2));
}

main();
