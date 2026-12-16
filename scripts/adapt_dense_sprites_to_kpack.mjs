/**
 * Track C: Dense Frame Decoder, Authority Audit & core_secrets.kpack.json Builder
 * Strictly adheres to:
 *  - Verified t=0 literal and t=1 8x8 tile-atlas decoding (zero cell-count fabrication).
 *  - Preserves protected Frost Golden baseline (flags Frost/Crystal Warden as BLOCKED_AUTHORITY).
 *  - Normalizes pyre -> lina_reverse alias.
 */

import fs from 'node:fs';
import path from 'node:path';
import { encodePackedFrameToRle, KPACK_SCHEMA } from '../src/game/kpack_streamer.mjs';

const DENSE_DIR = path.resolve('kizuna-2-handoff/kizuna-sprites/dense-frames');
const PACK_DIR = path.resolve('models/pack');
const MANIFEST_PATH = path.join(PACK_DIR, 'pack_manifest.json');

export function decodeDenseFrame(raw) {
  const w = Number(raw.w || 0);
  const h = Number(raw.h || 0);
  const palette = Array.isArray(raw.c) ? raw.c : [];

  if (!raw.t || raw.t === 0) {
    const g = String(raw.g || '').padEnd(w * h, ' ');
    let nonSpace = 0;
    for (let i = 0; i < g.length; i++) if (g[i] !== ' ') nonSpace++;
    return {
      cols: w,
      rows: h,
      g,
      palette,
      t: 0,
      nonSfTokens: [],
      nonSpaceCount: nonSpace,
      colorArrayLen: palette.length,
      cellDelta: palette.length - nonSpace,
    };
  }

  // Schema t=1: 8x8 tile atlas ('SE' = empty 64 spaces, 'SF' = next 64 literal chars in gl, others = omitted TILE8 dict)
  const tw = Math.ceil(w / 8);
  const th = Math.ceil(h / 8);
  const grid = new Array(w * h).fill(' ');
  const mapStr = String(raw.g || '');
  const gl = String(raw.gl || '');
  let glPtr = 0;
  const nonSfTokens = [];

  for (let ty = 0; ty < th; ty++) {
    for (let tx = 0; tx < tw; tx++) {
      const idx = (ty * tw + tx) * 2;
      const tok = mapStr.slice(idx, idx + 2);
      if (tok === 'SE' || !tok) continue;
      if (tok === 'SF') {
        const block = gl.slice(glPtr, glPtr + 64);
        glPtr += 64;
        for (let py = 0; py < 8; py++) {
          const gy = ty * 8 + py;
          if (gy >= h) continue;
          for (let px = 0; px < 8; px++) {
            const gx = tx * 8 + px;
            if (gx >= w) continue;
            grid[gy * w + gx] = block[py * 8 + px] || ' ';
          }
        }
      } else {
        nonSfTokens.push(tok);
      }
    }
  }

  const g = grid.join('');
  let nonSpace = 0;
  for (let i = 0; i < g.length; i++) if (g[i] !== ' ') nonSpace++;

  return {
    cols: w,
    rows: h,
    g,
    palette,
    t: 1,
    nonSfTokens,
    nonSpaceCount: nonSpace,
    colorArrayLen: palette.length,
    cellDelta: palette.length - nonSpace,
  };
}

function encodeDenseJsonToRle(fileName, lookup, sharedPalette) {
  const raw = JSON.parse(fs.readFileSync(path.join(DENSE_DIR, fileName), 'utf8'));
  const dec = decodeDenseFrame(raw);
  // Build per-non-space ci mapped against scanline palette (truncating cleanly at decoded non-space length)
  const p = [];
  const pLocal = new Map();
  const ci = [];
  let ptr = 0;
  for (let i = 0; i < dec.g.length; i++) {
    if (dec.g[i] === ' ') continue;
    const hex = dec.palette[ptr++] || dec.palette[0] || '#e2e8f0';
    let idx = pLocal.get(hex);
    if (idx === undefined) {
      idx = p.length;
      p.push(hex);
      pLocal.set(hex, idx);
    }
    ci.push(idx);
  }
  const rle = encodePackedFrameToRle({ cols: dec.cols, rows: dec.rows, g: dec.g, p, ci }, lookup, sharedPalette);
  return { rle, dec };
}

function run() {
  const files = fs.readdirSync(DENSE_DIR).filter((f) => f.endsWith('.json')).sort();
  let t0Count = 0;
  let t1Count = 0;
  let t1CleanCount = 0;
  let t1OmittedTileFiles = 0;

  for (const f of files) {
    const raw = JSON.parse(fs.readFileSync(path.join(DENSE_DIR, f), 'utf8'));
    const dec = decodeDenseFrame(raw);
    if (dec.t === 0) t0Count++;
    else {
      t1Count++;
      if (dec.nonSfTokens.length === 0) t1CleanCount++;
      else t1OmittedTileFiles++;
    }
  }

  const TARGET_MAP = [
    { id: 'gatekeeper',       file: 'DENSE_GATEKEEPER.json',       role: 'Secret Boss — Sora Gateguard' },
    { id: 'gatekeeper_proj',  file: 'DENSE_BOSSPROJ_GATEKEEPER.json', role: 'Secret Boss Signature Projectile' },
    { id: 'jamina',           file: 'DENSE_JAMINA.json',           role: 'Secret NPC — Jamina' },
    { id: 'feather',          file: 'DENSE_FEATHER.json',          role: 'Secret Collectible — Feather (x5)' },
    { id: 'sign_echo',        file: 'DENSE_SIGN_ECHO.json',        role: 'Secret Sign 1/5' },
    { id: 'sign_gate',        file: 'DENSE_SIGN_GATE.json',        role: 'Secret Sign 2/5' },
    { id: 'sign_petal',       file: 'DENSE_SIGN_PETAL.json',       role: 'Secret Sign 3/5' },
    { id: 'sign_quill',       file: 'DENSE_SIGN_QUILL.json',       role: 'Secret Sign 4/5' },
    { id: 'sign_ribbon',      file: 'DENSE_SIGN_RIBBON.json',      role: 'Secret Sign 5/5' },
    { id: 'stone_storm',      file: 'DENSE_TRIGGER_RUNE.json',     role: 'Secret Collectible — Tempest Summoning Stone (x3)' },
    { id: 'porkking_seal',    file: 'DENSE_PORKKING_MUDBLOB.json', role: 'Secret Trigger — Butcher Seal' },
    { id: 'door',             file: 'DENSE_DOOR.json',             role: 'Arena Portal Door' },
    { id: 'dropskill_orb',    file: 'DENSE_PICKUP_ORB.json',       role: 'Kirby Drop Skill — Base Astral Orb' },
    { id: 'dropskill_fire',   file: 'DENSE_DROPSKILL_FIRE.json',   role: 'Kirby Drop Skill — FIRE' },
    { id: 'dropskill_ice',    file: 'DENSE_DROPSKILL_ICE.json',    role: 'Kirby Drop Skill — ICE' },
    { id: 'dropskill_homing', file: 'DENSE_DROPSKILL_HOMING.json', role: 'Kirby Drop Skill — HOMING' },
    { id: 'dropskill_pierce', file: 'DENSE_DROPSKILL_PIERCE.json', role: 'Kirby Drop Skill — PIERCE' },
    { id: 'dropskill_tri',    file: 'DENSE_DROPSKILL_TRI.json',    role: 'Kirby Drop Skill — TRI' },
    { id: 'dropskill_split',  file: 'DENSE_DROPSKILL_SPLIT.json',  role: 'Kirby Drop Skill — SPLIT' },
    { id: 'dropskill_rapid',  file: 'DENSE_DROPSKILL_RAPID.json',  role: 'Kirby Drop Skill — RAPID' },
    { id: 'dropskill_bomb',   file: 'DENSE_DROPSKILL_BOMB.json',   role: 'Kirby Drop Skill — BOMB' },
    { id: 'pickup_gold',      file: 'DENSE_PICKUP_GOLD.json',      role: 'Pickup — Gold Coin' },
    { id: 'pickup_gem',       file: 'DENSE_PICKUP_GEM.json',       role: 'Pickup — Gem' },
    { id: 'pickup_gift',      file: 'DENSE_PICKUP_GIFT.json',      role: 'Pickup — Mystery Gift' },
    { id: 'pickup_heart',     file: 'DENSE_PICKUP_HEART.json',     role: 'Pickup — Vial' },
    { id: 'hero_sevf_ref',    file: 'DENSE_SEVF.json',             role: 'SevF Dense Frame Reference' },
    { id: 'hero_sevice_ref',  file: 'DENSE_SEVICE.json',           role: 'Sev Frostbound Dense Ref' },
    { id: 'hero_sevsun_ref',  file: 'DENSE_SEVSUN.json',           role: 'Sev Sunfire Dense Ref' },
    { id: 'hero_sevswarm_ref',file: 'DENSE_SEVSWARM.json',         role: 'Sev Venom Dense Ref' },
    { id: 'hero_sevtempest_ref', file: 'DENSE_SEVTEMPEST.json',    role: 'Sev Tempest Dense Ref' },
    { id: 'hero_sevwolf_ref', file: 'DENSE_SEVWOLF.json',          role: 'Sev Moonfang Dense Ref' },
    { id: 'hero_sevvoid_ref', file: 'DENSE_SEVVOID.json',          role: 'Sev Void Dense Ref' },
  ];

  const sharedPalette = [];
  const paletteLookup = new Map();
  const entities = {};
  const adaptedRecords = [];

  for (const spec of TARGET_MAP) {
    if (!fs.existsSync(path.join(DENSE_DIR, spec.file))) {
      adaptedRecords.push({ ...spec, status: 'MISSING_SOURCE' });
      continue;
    }
    const { rle, dec } = encodeDenseJsonToRle(spec.file, paletteLookup, sharedPalette);
    entities[spec.id] = {
      id: spec.id,
      role: spec.role,
      sourceFile: spec.file,
      rle,
      dirs: { S: rle },
      poses: { idle: { S: rle } },
    };
    adaptedRecords.push({
      ...spec,
      status: dec.nonSfTokens.length === 0 ? 'ADAPTED_EXACT' : 'ADAPTED_WITH_OMITTED_TILE8_GAPS',
      dimensions: `${dec.cols}x${dec.rows}`,
      encodingType: dec.t,
      nonSpaceCellsDecoded: dec.nonSpaceCount,
      paletteColorCount: dec.colorArrayLen,
      omittedTileTokens: Array.from(new Set(dec.nonSfTokens)),
      cellDelta: dec.cellDelta,
    });
  }

  const secretPack = {
    schema: KPACK_SCHEMA,
    packId: 'core_secrets',
    generatedAt: new Date().toISOString(),
    palette: sharedPalette,
    entities,
  };
  const outPackPath = path.join(PACK_DIR, 'core_secrets.kpack.json');
  const packJson = JSON.stringify(secretPack);
  fs.writeFileSync(outPackPath, packJson);

  // Update pack_manifest.json with core_secrets without modifying existing entries
  const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
  manifest.packs.core_secrets = {
    bytes: Buffer.byteLength(packJson, 'utf8'),
    count: Object.keys(entities).length,
  };
  manifest.totalPackedBytes = Object.values(manifest.packs).reduce((s, p) => s + (Number(p.bytes) || 0), 0);
  manifest.totalPackedMB = Number((manifest.totalPackedBytes / (1024 * 1024)).toFixed(2));
  fs.writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2));

  const audit = {
    schema: 'KIZUNA_TRACK_C_SPRITE_AUDIT_V1',
    generatedAt: new Date().toISOString(),
    denseFramesTotal: files.length,
    encodingBreakdown: {
      type0_literal: t0Count,
      type1_tile8_atlas: t1Count,
      type1_exact_sf_only: t1CleanCount,
      type1_with_omitted_tile8_dict: t1OmittedTileFiles,
    },
    authorityBlocks: [
      {
        target: 'Crystal Warden / Frost Maiden Swap',
        status: 'BLOCKED_AUTHORITY',
        reason: 'Protected Frost golden baseline (frost_full_body_ascii_golden_v1.json) and boss_frost.kpack.json must not be modified without explicit Creator approval at Checkpoint 2.',
        blockedFiles: ['DENSE_FROST.json', 'DENSE_ATKWINDUP_FROSTWARDEN_*.json', 'DENSE_FX_FROSTWARDEN_IMPACT.json'],
      },
    ],
    aliasNormalizations: [
      { alias: 'pyre', canonicalBossId: 'lina_reverse', packKey: 'boss_lina_reverse' },
    ],
    adaptedPack: {
      packKey: 'core_secrets',
      entityCount: Object.keys(entities).length,
      bytes: Buffer.byteLength(packJson, 'utf8'),
    },
    adaptedRecords,
  };

  fs.writeFileSync(path.resolve('pipeline/sprite_integration_audit.json'), JSON.stringify(audit, null, 2));

  const md = [
    '# KIZUNA Track C — Dense Sprite Integration & Authority Audit',
    '',
    `- **Total Inspected \`DENSE_*.json\` Files:** ${files.length} (\`t=0\` literal: ${t0Count}, \`t=1\` 8x8 tile-atlas: ${t1Count} [${t1CleanCount} exact, ${t1OmittedTileFiles} with omitted TILE8 tokens])`,
    `- **Adapted Runtime Pack:** \`models/pack/core_secrets.kpack.json\` (${Object.keys(entities).length} entities, ${Math.round(Buffer.byteLength(packJson, 'utf8') / 1024)} KB)`,
    '- **Alias Normalization:** `pyre` → `lina_reverse` (`boss_lina_reverse`)',
    '- **Authority Gate (`BLOCKED_AUTHORITY`):** Frost Maiden / Crystal Warden swap skipped; `boss_frost.kpack.json` and `frost_full_body_ascii_golden_v1.json` untouched.',
    '',
    '| Entity ID | Source Dense File | Status | Dims | Decoded Cells / Color Array | Omitted TILE8 Tokens |',
    '|---|---|---|---|---|---|',
    ...adaptedRecords.map((r) => `| \`${r.id}\` | \`${r.file}\` | ${r.status} | ${r.dimensions || '—'} | ${r.nonSpaceCellsDecoded ?? 0} / ${r.paletteColorCount ?? 0} | ${(r.omittedTileTokens || []).join(', ') || 'None'} |`),
  ];
  fs.writeFileSync(path.resolve('pipeline/sprite_integration_audit.md'), `${md.join('\n')}\n`);
  console.log('Track C complete:', audit.adaptedPack, audit.encodingBreakdown);
}

run();
