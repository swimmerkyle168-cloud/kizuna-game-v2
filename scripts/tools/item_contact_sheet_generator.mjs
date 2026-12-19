#!/usr/bin/env node
/**
 * KIZUNA CLI Tool: Batch Item Aura-OFF Contact Sheet & IoU Matrix Generator
 * Usage:
 *   node scripts/tools/item_contact_sheet_generator.mjs [--threshold=0.72] [--out=dist/item_contact_sheet.html] [--json]
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MASTER_233_ITEMS_CATALOG } from '../../src/shared/kizuna_items_db_233.mjs';
import {
  auditItemSilhouetteIoU,
  resolveItemArtRecipe,
  renderItemBinarySilhouetteMask,
} from '../../src/game/item_art_engine.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..', '..');

function printHelp() {
  console.log(`Usage: node scripts/tools/item_contact_sheet_generator.mjs [options]
  --threshold=0.72   Same-class IoU warning threshold (default: 0.72)
  --out=<file>       Write HTML (.html) or JSON (.json) contact sheet to path
  --json             Print full JSON audit report to stdout
  --help             Show this help message`);
}

function maskToSvgRects(mask, size = 32) {
  const rects = [];
  for (let y = 0; y < size; y++) {
    let runStart = -1;
    for (let x = 0; x <= size; x++) {
      const on = x < size && mask[y * size + x] > 0;
      if (on && runStart < 0) runStart = x;
      else if (!on && runStart >= 0) {
        rects.push(`<rect x="${runStart}" y="${y}" width="${x - runStart}" height="1"/>`);
        runStart = -1;
      }
    }
  }
  return `<svg viewBox="0 0 ${size} ${size}" width="48" height="48" fill="#e2e8f0" xmlns="http://www.w3.org/2000/svg">${rects.join('')}</svg>`;
}

export function generateItemContactSheet({ threshold = 0.72 } = {}) {
  const iouAudit = auditItemSilhouetteIoU(threshold);
  const grouped = new Map();
  for (const it of MASTER_233_ITEMS_CATALOG) {
    const cls = it.type || 'Sword';
    if (!grouped.has(cls)) grouped.set(cls, []);
    const recipe = resolveItemArtRecipe(it, 0);
    grouped.get(cls).push({
      id: it.id,
      name: it.name,
      type: cls,
      rarity: it.rarity,
      primaryShape: recipe.primaryShape,
      craftTradition: recipe.craftTradition,
      svg48: maskToSvgRects(renderItemBinarySilhouetteMask(it, 32), 32),
    });
  }
  const classes = Array.from(grouped.entries()).map(([type, items]) => ({
    type,
    count: items.length,
    maxIoU: iouAudit.perClassMaxIoU[type] ?? 0,
    items,
  }));
  return {
    generatedAt: new Date().toISOString(),
    totalItems: MASTER_233_ITEMS_CATALOG.length,
    threshold,
    maxSameClassIoU: iouAudit.maxSameClassIoU,
    maxPair: iouAudit.maxPair,
    iouPairsOverThresholdCount: iouAudit.iouPairsOverThresholdCount,
    iouPairsOverThreshold: iouAudit.iouPairsOverThreshold,
    perClassMaxIoU: iouAudit.perClassMaxIoU,
    classes,
  };
}

function buildHtmlSheet(report) {
  const pairHtml = report.iouPairsOverThreshold.length
    ? report.iouPairsOverThreshold.map((p) => `<li><code>${p.type}</code>: ${p.a} vs ${p.b} — <strong>IoU ${p.iou}</strong></li>`).join('')
    : '<li style="color:#4ade80;">PASS: Zero pairs exceed threshold.</li>';
  const sections = report.classes.map((cls) => `
    <section style="margin-bottom:24px;">
      <h2 style="font-size:14px;color:#7dd3fc;margin:0 0 8px;">${cls.type} (${cls.count} items · Max IoU ${cls.maxIoU})</h2>
      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:8px;">
        ${cls.items.map((it) => `
          <div style="background:#0f172a;border:1px solid #1e293b;border-radius:6px;padding:6px;text-align:center;">
            ${it.svg48}
            <div style="font-size:10px;color:#e2e8f0;margin-top:4px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" title="${it.name}">${it.name}</div>
            <div style="font-size:9px;color:#94a3b8;">${it.primaryShape}</div>
          </div>`).join('')}
      </div>
    </section>`).join('');
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>KIZUNA 233 Item Aura-OFF Contact Sheet</title></head>
<body style="margin:0;padding:20px;background:#020617;color:#e2e8f0;font-family:system-ui,sans-serif;">
  <h1 style="margin:0 0 6px;font-size:18px;">KIZUNA 233-Item Aura-OFF Silhouette Contact Sheet</h1>
  <p style="margin:0 0 12px;color:#94a3b8;font-size:12px;">Total: ${report.totalItems} · Max Same-Class IoU: <strong>${report.maxSameClassIoU}</strong> (Threshold &lt;= ${report.threshold}) · Over-Threshold Pairs: <strong>${report.iouPairsOverThresholdCount}</strong></p>
  <ul style="font-size:12px;margin:0 0 20px;padding-left:18px;">${pairHtml}</ul>
  ${sections}
</body></html>`;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  if (args.includes('--help') || args.includes('-h')) {
    printHelp();
    process.exit(0);
  }
  const threshArg = args.find((a) => a.startsWith('--threshold='));
  const threshold = threshArg ? Number(threshArg.split('=')[1]) : 0.72;
  const outArg = args.find((a) => a.startsWith('--out='));
  const outPath = outArg ? path.resolve(ROOT, outArg.split('=')[1]) : null;
  const wantJson = args.includes('--json') || !outPath;

  const report = generateItemContactSheet({ threshold });
  if (outPath) {
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    if (outPath.endsWith('.json')) {
      const compact = { ...report, classes: report.classes.map((c) => ({ ...c, items: c.items.map(({ svg48, ...rest }) => rest) })) };
      fs.writeFileSync(outPath, JSON.stringify(compact, null, 2));
    } else {
      fs.writeFileSync(outPath, buildHtmlSheet(report));
    }
  }
  if (wantJson) {
    const compact = { ...report, classes: report.classes.map((c) => ({ ...c, items: c.items.map(({ svg48, ...rest }) => rest) })) };
    console.log(JSON.stringify(compact, null, 2));
  } else {
    console.log(`Wrote 233-item Aura-OFF contact sheet to ${path.relative(ROOT, outPath)} (maxIoU=${report.maxSameClassIoU})`);
  }
}
