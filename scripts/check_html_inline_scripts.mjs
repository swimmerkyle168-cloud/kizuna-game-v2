#!/usr/bin/env node
/**
 * Syntax-checks every inline classic and type="module" <script> block across the
 * main HTML entry points so broken inline code never reaches runtime.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const HTML_FILES = [
  'KIZUNA.html',
  'KIZUNA_CHARACTER_FORGE.html',
  'KIZUNA_CREATOR_SANDBOX.html',
  'KIZUNA_COLD_REVIEW.html',
  'examples/non_kizuna_engine_demo/index.html',
];

const SCRIPT_RE = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
let checkedCount = 0;

for (const relPath of HTML_FILES) {
  const absPath = path.resolve(process.cwd(), relPath);
  if (!fs.existsSync(absPath)) continue;
  const html = fs.readFileSync(absPath, 'utf8');
  let match;
  let blockIdx = 0;
  while ((match = SCRIPT_RE.exec(html)) !== null) {
    const attrs = match[1] || '';
    const body = match[2] || '';
    if (/\bsrc\s*=/i.test(attrs) || !body.trim()) continue;
    const typeMatch = /\btype\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i.exec(attrs);
    const scriptType = (typeMatch ? (typeMatch[1] ?? typeMatch[2] ?? typeMatch[3] ?? '') : '').trim().toLowerCase();
    if (scriptType === 'importmap' || scriptType === 'speculationrules' || scriptType.endsWith('json')) {
      try {
        JSON.parse(body);
      } catch (err) {
        console.error(`Invalid JSON in ${relPath} <script type="${scriptType}">:\n${err.message}`);
        process.exit(1);
      }
      continue;
    }
    blockIdx += 1;
    const isModule = scriptType === 'module';
    const ext = isModule ? '.mjs' : '.cjs';
    const tmpFile = path.join(
      os.tmpdir(),
      `kizuna_inline_${path.basename(relPath).replace(/[^a-z0-9]/gi, '_')}_${blockIdx}_${process.pid}${ext}`
    );
    try {
      fs.writeFileSync(tmpFile, body, 'utf8');
      execFileSync(process.execPath, ['--check', tmpFile], { stdio: 'pipe' });
      checkedCount += 1;
    } catch (err) {
      const stderr = err?.stderr ? String(err.stderr) : (err?.message || String(err));
      console.error(`Syntax error in ${relPath} inline <script> #${blockIdx}:\n${stderr}`);
      process.exit(1);
    } finally {
      try {
        fs.unlinkSync(tmpFile);
      } catch (_) {}
    }
  }
}

console.log(`check_html_inline_scripts: OK (${checkedCount} inline <script> blocks verified).`);
