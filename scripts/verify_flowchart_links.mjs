#!/usr/bin/env node
/**
 * Fast (<1s) drift verifier for docs/SYSTEM_FLOWCHART.md.
 * Verifies:
 *  1. Every cited repository file path in docs/SYSTEM_FLOWCHART.md exists on disk.
 *  2. Every function/symbol listed in the Ownership & Loop Contract Table exists as an export in its owning file.
 *  3. All 6 required Mermaid charts are present.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const FLOWCHART_PATH = path.join(ROOT, 'docs', 'SYSTEM_FLOWCHART.md');

if (!fs.existsSync(FLOWCHART_PATH)) {
  console.error('FAIL: docs/SYSTEM_FLOWCHART.md does not exist.');
  process.exit(1);
}

const md = fs.readFileSync(FLOWCHART_PATH, 'utf8');
const errors = [];

// 1. Verify all 6 Mermaid charts exist
const mermaidBlocks = md.match(/```mermaid[\s\S]*?```/g) || [];
if (mermaidBlocks.length < 6) {
  errors.push(`Expected at least 6 Mermaid flowchart blocks, found ${mermaidBlocks.length}`);
}

// 2. Collect every cited repo file path across the entire document
const fileRegex = /(?<![A-Za-z0-9_/-])((?:src|assets|public|scripts|docs)\/[A-Za-z0-9_./-]+\.(?:mjs|js|json|css|md|html)|(?:KIZUNA(?:_[A-Z_]+)?|DRIVE_BACKUP|index)\.html|server\.js)\b/g;
const citedFiles = new Set();
for (const m of md.matchAll(fileRegex)) {
  const rel = m[1];
  if (rel.includes('*')) continue;
  citedFiles.add(rel);
}

let missingFiles = 0;
for (const rel of [...citedFiles].sort()) {
  const full = path.join(ROOT, rel);
  if (!fs.existsSync(full)) {
    missingFiles++;
    errors.push(`Missing cited file on disk: ${rel}`);
  }
}

// 3. Parse the Ownership & Loop Contract Table and verify every backticked exported symbol
const tableLines = md
  .split(/\r?\n/)
  .filter((line) => line.startsWith('| `') && line.includes('|'));

let checkedSymbols = 0;
let missingSymbols = 0;

for (const line of tableLines) {
  const cols = line.split('|').map((c) => c.trim());
  // cols[0] is '', cols[1] is FILE, cols[2] is PRIMARY_FUNCTIONS
  const fileMatch = cols[1]?.match(/^`([^`]+)`$/);
  if (!fileMatch) continue;
  const relFile = fileMatch[1];
  const fullFile = path.join(ROOT, relFile);
  if (!fs.existsSync(fullFile)) continue; // already reported above

  // server.js is an entrypoint script, not an ESM export module
  if (relFile === 'server.js') continue;

  const src = fs.readFileSync(fullFile, 'utf8');
  const exportSet = new Set();
  for (const m of src.matchAll(/export\s+(?:async\s+)?(?:function|class|const|let|var)\s+([A-Za-z0-9_]+)/g)) {
    exportSet.add(m[1]);
  }
  for (const m of src.matchAll(/export\s*\{([^}]+)\}/g)) {
    for (const part of m[1].split(',')) {
      const cleaned = part.trim().split(/\s+as\s+/i).pop()?.trim();
      if (cleaned) exportSet.add(cleaned);
    }
  }

  const fnCell = cols[2] || '';
  for (const fm of fnCell.matchAll(/`([A-Za-z0-9_]+)`/g)) {
    const sym = fm[1];
    checkedSymbols++;
    if (!exportSet.has(sym)) {
      missingSymbols++;
      errors.push(`Missing export '${sym}' in ${relFile}`);
    }
  }
}

console.log(`FLOWCHART CHECK: ${mermaidBlocks.length} Mermaid charts, ${citedFiles.size} cited files (${missingFiles} missing), ${checkedSymbols} exported symbols (${missingSymbols} missing)`);

if (errors.length > 0) {
  for (const err of errors) console.error(`  FAIL: ${err}`);
  process.exit(1);
}

console.log('PASS: docs/SYSTEM_FLOWCHART.md is 100% synchronized with live repository files and exports.');
