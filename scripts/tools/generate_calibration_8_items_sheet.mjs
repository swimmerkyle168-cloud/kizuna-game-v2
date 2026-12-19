/**
 * Generates the Blind Aura-Off 8-Item Craft & Lore Calibration Sheet
 * (pipeline/fidelity/proofs/calibration_8_items_lore_sheet.html)
 * plus a compact JSON companion summary, pairing:
 *  - pipeline/KIZUNA_GLOBAL_CRAFT_REFERENCE_LIBRARY.json (8 calibration items)
 *  - pipeline/KIZUNA_233_ITEM_IDENTITY_RECORDS.json (metallurgy × Xianxia/Wuxia × Sci-Fi lore)
 *  - pipeline/KIZUNA_AVATAR_AUDIT_AND_CALIBRATION.json (Wave 1 avatar & Valkyrie wing lock status)
 */

import fs from 'node:fs';
import path from 'node:path';

const LIB_PATH = path.resolve('pipeline/KIZUNA_GLOBAL_CRAFT_REFERENCE_LIBRARY.json');
const RECORDS_PATH = path.resolve('pipeline/KIZUNA_233_ITEM_IDENTITY_RECORDS.json');
const AVATAR_PATH = path.resolve('pipeline/KIZUNA_AVATAR_AUDIT_AND_CALIBRATION.json');
const OUT_HTML = path.resolve('pipeline/fidelity/proofs/calibration_8_items_lore_sheet.html');

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function main() {
  const lib = JSON.parse(fs.readFileSync(LIB_PATH, 'utf8'));
  const db = JSON.parse(fs.readFileSync(RECORDS_PATH, 'utf8'));
  const avatar = JSON.parse(fs.readFileSync(AVATAR_PATH, 'utf8'));

  const recordsById = new Map((db.records || []).map((r) => [r.itemId, r]));
  const traditionsById = new Map((lib.craftTraditions || []).map((t) => [t.id, t]));

  const cards = (lib.blindCalibration8 || []).map((entry) => {
    const rec = recordsById.get(entry.itemId);
    const trad = traditionsById.get(entry.tradition);
    if (!rec) throw new Error(`Calibration item missing from 233 records: ${entry.itemId}`);

    return `
      <article class="card">
        <header>
          <div>
            <span class="slot">${esc(entry.slot)} · ${esc(rec.rarity)}</span>
            <h2>${esc(rec.itemName)} <small>(${esc(rec.itemId)})</small></h2>
          </div>
          <span class="setting">Setting: ${esc(entry.stoneSetting)}</span>
        </header>
        <div class="meta-grid">
          <div><strong>Craft Tradition:</strong> ${esc(trad?.name || entry.tradition)}</div>
          <div><strong>Historical Metallurgy:</strong> ${esc(rec.historicalMetallurgy?.id?.replace(/_/g, ' '))} (${esc(rec.historicalMetallurgy?.era)})</div>
          <div><strong>Spirit Craft (Xianxia/Wuxia):</strong> ${esc(rec.spiritCraftTradition?.category)} — ${esc(rec.spiritCraftTradition?.enhancementTier)}</div>
          <div><strong>Sci-Fi Fusion:</strong> ${esc(rec.scifiMaterialFusion?.material)}</div>
          <div><strong>Enhancement Scroll:</strong> ${esc(rec.enhancementScroll?.school)} (${esc(rec.enhancementScroll?.material)})</div>
          <div><strong>Provenance:</strong> ${esc(rec.provenanceOrigin)}</div>
        </div>
        <p class="lore">${esc(rec.lore)}</p>
        <blockquote class="flavor">${esc(rec.flavorText)}</blockquote>
        <footer>
          <span>Visual Grammar: ${esc(rec.historicalMetallurgy?.visualGrammar)}</span>
          <span>Silhouette Rule (Aura OFF): ${esc(trad?.silhouetteRule || 'n/a')}</span>
        </footer>
      </article>`;
  });

  const avatarRows = (avatar.formsAudit14 || []).map((f) => `
    <tr>
      <td><code>${esc(f.id)}</code></td>
      <td>${esc(f.archetype)}</td>
      <td><strong>${esc(f.action)}</strong></td>
      <td>${f.wingsPreserved ? 'LOCKED BYTE-INTACT' : '—'}</td>
      <td>${esc(f.notes)}</td>
    </tr>`).join('');

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>KIZUNA 8-Item Blind Aura-Off Craft &amp; Lore Calibration Sheet</title>
  <style>
    * { box-sizing: border-box; }
    body { background: #070709; color: #f4f4f5; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; margin: 0; padding: 28px; line-height: 1.5; }
    h1 { color: #facc15; margin: 0 0 6px; font-size: 20px; }
    .sub { color: #a1a1aa; font-size: 12px; margin-bottom: 24px; }
    .summary-bar { display: flex; flex-wrap: wrap; gap: 16px; border: 1px solid #27272a; padding: 12px 16px; margin-bottom: 24px; background: #0f0f12; font-size: 12px; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(460px, 1fr)); gap: 16px; margin-bottom: 36px; }
    .card { border: 1px solid #27272a; background: #0b0b0e; padding: 16px; display: flex; flex-direction: column; gap: 10px; }
    .card header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 1px solid #27272a; padding-bottom: 8px; }
    .card h2 { margin: 2px 0 0; font-size: 16px; color: #fde047; }
    .card h2 small { color: #71717a; font-size: 12px; font-weight: normal; }
    .slot { font-size: 11px; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.06em; }
    .setting { font-size: 11px; color: #38bdf8; border: 1px solid #0c4a6e; padding: 2px 8px; }
    .meta-grid { display: grid; grid-template-columns: 1fr; gap: 4px; font-size: 12px; color: #d4d4d8; }
    .meta-grid strong { color: #f8fafc; }
    .lore { margin: 4px 0 0; font-size: 12px; color: #e2e8f0; border-left: 2px solid #facc15; padding-left: 10px; }
    .flavor { margin: 0; font-size: 12px; color: #cbd5e1; font-style: italic; }
    .card footer { display: flex; flex-direction: column; gap: 2px; border-top: 1px solid #18181b; padding-top: 8px; font-size: 11px; color: #94a3b8; }
    table { width: 100%; border-collapse: collapse; font-size: 12px; border: 1px solid #27272a; }
    th, td { border: 1px solid #27272a; padding: 8px 10px; text-align: left; vertical-align: top; }
    th { background: #111116; color: #facc15; }
    h3 { color: #facc15; font-size: 15px; margin: 24px 0 8px; }
  </style>
</head>
<body>
  <h1>KIZUNA Blind Aura-Off Craft &amp; Lore Calibration Sheet (8 Reference Items)</h1>
  <div class="sub">Schema v${esc(db.schemaVersion)} · Global Historical Metallurgy × Xianxia/Wuxia Spirit Craft × Sci-Fi Aerospace Materials · Strict Boss-Only Equipment Drops</div>
  <div class="summary-bar">
    <span><strong>Total Enriched Items:</strong> ${esc(db.summary?.totalEnriched)}/233</span>
    <span><strong>Unique Lore Entries:</strong> ${esc(db.summary?.uniqueLoreCount)}</span>
    <span><strong>Historical Traditions:</strong> ${esc(db.summary?.historicalTraditionsUsed)}</span>
    <span><strong>Spirit Craft Traditions:</strong> ${esc(db.summary?.spiritTraditionsUsed)}</span>
    <span><strong>Sci-Fi Materials:</strong> ${esc(db.summary?.scifiMaterialsUsed)}</span>
    <span><strong>Avatar Wave 1 Status:</strong> ${esc(avatar.status)}</span>
  </div>
  <section class="grid">${cards.join('\n')}</section>

  <h3>Avatar Audit &amp; Calibration Status (14 Forms — Wave 1)</h3>
  <div class="sub">Locked Werewolf Plan: ${esc(avatar.lockedWerewolfBodyPlan)} · Silhouette Divergence Sev vs SevF IoU: ${esc(avatar.silhouetteDivergence?.hero_sev_base_vs_hero_sevf_base_S_IoU)} (max ${esc(avatar.silhouetteDivergence?.thresholdMaxIoU)})</div>
  <table>
    <thead><tr><th>Form ID</th><th>Archetype</th><th>Wave 1 Action</th><th>Valkyrie Wings</th><th>Notes</th></tr></thead>
    <tbody>${avatarRows}</tbody>
  </table>
</body>
</html>`;

  fs.mkdirSync(path.dirname(OUT_HTML), { recursive: true });
  fs.writeFileSync(OUT_HTML, html, 'utf8');
  console.log('CALIBRATION_SHEET_OK', OUT_HTML, 'items:', lib.blindCalibration8.length, 'avatarForms:', avatar.formsAudit14.length);
}

main();
