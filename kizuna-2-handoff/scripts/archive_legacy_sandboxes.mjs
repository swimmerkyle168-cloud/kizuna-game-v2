/**
 * @file archive_legacy_sandboxes.mjs
 *
 * Directive 2 Section 9 — Legacy Sandbox Retirement:
 * Safely marks all five legacy sandboxes as ARCHIVED_REGRESSION_ONLY
 * with an authoritative redirect banner to KIZUNA_CREATOR_SANDBOX.html
 * and machine-verifiable window.KIZUNA_ARCHIVED_SANDBOX metadata.
 *
 * Invariant:
 * - Does not remove existing regression test hooks (window.FROST_ATTACK_SANDBOX,
 *   window.ROSTER_REVIEW_API, etc.) so existing automated test suites continue to run.
 * - Never touches KIZUNA_Complete_Edition.html.
 */

import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();

const LEGACY_SANDBOXES = [
  'KIZUNA_CREATOR_REVIEW_HUB.html',
  'ROSTER_REVIEW.html',
  'FROST_ATTACK_SANDBOX.html',
  'FROST_PROJECTILE_SANDBOX.html',
  'FROST_PLAYABLE_25D_SANDBOX.html'
];

const ARCHIVE_MARKER = '<!-- KIZUNA_ARCHIVED_REGRESSION_ONLY_BANNER -->';

for (const filename of LEGACY_SANDBOXES) {
  const fullPath = path.join(ROOT, filename);
  if (!fs.existsSync(fullPath)) {
    console.warn(`Skipping missing legacy file: ${filename}`);
    continue;
  }
  let html = fs.readFileSync(fullPath, 'utf8');
  if (html.includes(ARCHIVE_MARKER)) {
    console.log(`Already archived: ${filename}`);
    continue;
  }

  const bannerSnippet = `${ARCHIVE_MARKER}
<div id="kizuna-archived-sandbox-banner" data-archived="true" data-authoritative="false" style="position:fixed;bottom:0;left:0;right:0;z-index:99999;background:rgba(127,29,29,0.94);border-top:1px solid #f87171;color:#fecaca;font:700 11px/1.4 ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace;padding:4px 12px;display:flex;align-items:center;justify-content:space-between;pointer-events:auto;">
  <span>ARCHIVED_REGRESSION_ONLY — NON-AUTHORITATIVE (${filename}) — DO NOT USE FOR CREATOR APPROVAL</span>
  <a href="/KIZUNA_CREATOR_SANDBOX.html" style="color:#38bdf8;text-decoration:underline;font-weight:800;">OPEN AUTHORITATIVE KIZUNA_CREATOR_SANDBOX.html →</a>
</div>
<script>
  window.KIZUNA_ARCHIVED_SANDBOX = Object.freeze({
    sandboxId: ${JSON.stringify(filename)},
    status: 'ARCHIVED_REGRESSION_ONLY',
    archived: true,
    isAuthoritative: false,
    authoritativeTarget: 'KIZUNA_CREATOR_SANDBOX.html',
    approvalExportEnabled: false
  });
</script>`;

  if (html.includes('</body>')) {
    html = html.replace('</body>', `${bannerSnippet}\n</body>`);
  } else {
    html += `\n${bannerSnippet}\n`;
  }

  fs.writeFileSync(fullPath, html, 'utf8');
  console.log(`Archived legacy sandbox: ${filename}`);
}
