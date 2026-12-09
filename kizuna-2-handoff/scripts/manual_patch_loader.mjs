#!/usr/bin/env node
/**
 * KIZUNA Deterministic Manual Correction Patch Loader & Verifier (Gate D)
 *
 * Schema-enforced loader for reproducible cell-level ASCII glyph/color repairs.
 * Every patch MUST specify:
 *   patch_id, asset, frame, direction, cell ([col, row]), semantic_element,
 *   before_glyph, after_glyph, before_color, after_color, source_evidence, reason
 *
 * Guarantees:
 *   1. Strict schema validation on every patch entry
 *   2. Exact before_glyph + before_color precondition verification (fails loudly on drift!)
 *   3. Deterministic, idempotent application onto unpacked or packed Canvas2D grids
 *   4. Lossless reversibility back to original grid
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

export const REQUIRED_PATCH_FIELDS = [
  'patch_id',
  'asset',
  'frame',
  'direction',
  'cell',
  'semantic_element',
  'before_glyph',
  'after_glyph',
  'before_color',
  'after_color',
  'source_evidence',
  'reason'
];

const HEX_RE = /^#[0-9a-fA-F]{6}$/;

export function validatePatchEntry(patch, idx = 0) {
  const errors = [];
  if (!patch || typeof patch !== 'object') {
    return [`Patch[${idx}] must be an object`];
  }
  for (const field of REQUIRED_PATCH_FIELDS) {
    if (patch[field] === undefined || patch[field] === null || patch[field] === '') {
      errors.push(`Patch[${idx}] missing required field "${field}"`);
    }
  }
  if (!Array.isArray(patch.cell) || patch.cell.length !== 2 || !Number.isInteger(patch.cell[0]) || !Number.isInteger(patch.cell[1]) || patch.cell[0] < 0 || patch.cell[1] < 0) {
    errors.push(`Patch[${idx}].cell must be [nonNegIntCol, nonNegIntRow]`);
  }
  if (typeof patch.before_glyph !== 'string' || patch.before_glyph.length !== 1) {
    errors.push(`Patch[${idx}].before_glyph must be a single ASCII character`);
  }
  if (typeof patch.after_glyph !== 'string' || patch.after_glyph.length !== 1) {
    errors.push(`Patch[${idx}].after_glyph must be a single ASCII character`);
  }
  if (patch.before_glyph !== ' ' && !HEX_RE.test(patch.before_color)) {
    errors.push(`Patch[${idx}].before_color must be #rrggbb for non-space glyph`);
  }
  if (patch.after_glyph !== ' ' && !HEX_RE.test(patch.after_color)) {
    errors.push(`Patch[${idx}].after_color must be #rrggbb for non-space glyph`);
  }
  return errors;
}

export function loadPatchFile(filePath) {
  const raw = fs.readFileSync(filePath, 'utf8');
  const doc = JSON.parse(raw);
  const sha256 = crypto.createHash('sha256').update(raw).digest('hex');
  const errors = [];
  if (!Array.isArray(doc.patches)) {
    errors.push('Patch file must contain a "patches" array');
  } else {
    const seenIds = new Set();
    doc.patches.forEach((p, idx) => {
      errors.push(...validatePatchEntry(p, idx));
      if (p && p.patch_id) {
        if (seenIds.has(p.patch_id)) errors.push(`Duplicate patch_id "${p.patch_id}"`);
        seenIds.add(p.patch_id);
      }
    });
  }
  return { doc, sha256, valid: errors.length === 0, errors };
}

export function unpackAsciiLayer(packed, cols, rows) {
  const total = cols * rows;
  const glyphs = packed.g.split('');
  const colors = new Array(total).fill('');
  let ciPtr = 0;
  for (let i = 0; i < total; i++) {
    if (glyphs[i] !== ' ') {
      colors[i] = packed.p[packed.ci[ciPtr++]] || '#ffffff';
    }
  }
  return { cols, rows, glyphs, colors };
}

export function packAsciiLayerFromCells(glyphs, colors) {
  const p = [];
  const pMap = new Map();
  const ci = [];
  for (let i = 0; i < glyphs.length; i++) {
    if (glyphs[i] === ' ') continue;
    const hex = colors[i] || '#ffffff';
    let idx = pMap.get(hex);
    if (idx === undefined) {
      idx = p.length;
      pMap.set(hex, idx);
      p.push(hex);
    }
    ci.push(idx);
  }
  return { g: glyphs.join(''), p, ci };
}

/**
 * Deterministically apply matching patches onto an unpacked grid without mutating input.
 */
export function applyManualPatches(grid, patches, { asset, frame, direction }) {
  const glyphs = grid.glyphs.slice();
  const colors = grid.colors.slice();
  const applied = [];
  const failures = [];

  for (const patch of patches) {
    if (patch.asset !== asset || String(patch.frame) !== String(frame) || patch.direction !== direction) {
      continue;
    }
    const valErrors = validatePatchEntry(patch);
    if (valErrors.length > 0) {
      failures.push({ patch_id: patch.patch_id || 'UNKNOWN', errors: valErrors });
      continue;
    }
    const [col, row] = patch.cell;
    if (col >= grid.cols || row >= grid.rows) {
      failures.push({ patch_id: patch.patch_id, errors: [`Cell [${col},${row}] out of grid bounds ${grid.cols}x${grid.rows}`] });
      continue;
    }
    const idx = row * grid.cols + col;
    const curGlyph = glyphs[idx];
    const curColor = (colors[idx] || '').toLowerCase();
    const expColor = (patch.before_color || '').toLowerCase();
    if (curGlyph !== patch.before_glyph || (curGlyph !== ' ' && curColor !== expColor)) {
      failures.push({
        patch_id: patch.patch_id,
        errors: [`Precondition drift at [${col},${row}]: expected ("${patch.before_glyph}", ${expColor}), found ("${curGlyph}", ${curColor})`]
      });
      continue;
    }
    glyphs[idx] = patch.after_glyph;
    colors[idx] = patch.after_glyph === ' ' ? '' : patch.after_color.toLowerCase();
    applied.push(patch.patch_id);
  }

  return {
    cols: grid.cols,
    rows: grid.rows,
    glyphs,
    colors,
    applied,
    failures,
    ok: failures.length === 0
  };
}

export function revertManualPatches(grid, patches, filter) {
  const inverted = patches.slice().reverse().map((p) => ({
    ...p,
    before_glyph: p.after_glyph,
    after_glyph: p.before_glyph,
    before_color: p.after_color,
    after_color: p.before_color
  }));
  return applyManualPatches(grid, inverted, filter);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const target = process.argv[2] || path.join(process.cwd(), 'pipeline/patches/frost_manual_patches.json');
  const res = loadPatchFile(target);
  console.log(JSON.stringify({ file: target, sha256: res.sha256, valid: res.valid, patchCount: res.doc.patches?.length || 0, errors: res.errors }, null, 2));
  if (!res.valid) process.exit(1);
}
