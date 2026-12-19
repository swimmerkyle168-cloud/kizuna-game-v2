import fs from 'node:fs';
import path from 'node:path';
import { MASTER_233_ITEMS_CATALOG, SETS_DEFINITION } from '../../src/game/loot_economy.mjs';
import { getEnrichedItemLore } from '../../src/shared/kizuna_item_lore_233.mjs';
import {
  resolveItemIdentityRecord,
} from '../../src/game/item_art_engine.mjs';
import { deriveUniqueItem5TruthSpec } from '../../src/game/item_5truth_specs.mjs';

const root = process.cwd();
const rarityOrder = { Mythic: 0, Set: 1, Unique: 2 };
const items = MASTER_233_ITEMS_CATALOG.slice().sort((a, b) => {
  const ra = rarityOrder[a.rarity] ?? 9;
  const rb = rarityOrder[b.rarity] ?? 9;
  if (ra !== rb) return ra - rb;
  if (a.rarity === 'Set' && b.rarity === 'Set') {
    const sa = String(a.set || '');
    const sb = String(b.set || '');
    if (sa !== sb) return sa.localeCompare(sb);
  }
  return String(a.id).localeCompare(String(b.id));
});

const shapeCount = new Map();
const records = [];
const counts = { total: items.length, Mythic: 0, Set: 0, Unique: 0, pass: 0, fix: 0, rebuild: 0, missingLore: 0, bannedLoreRefs: 0 };

for (const it of items) {
  counts[it.rarity] = (counts[it.rarity] || 0) + 1;
  const lore = getEnrichedItemLore(it.id);
  const rec = resolveItemIdentityRecord(it);
  const spec5 = deriveUniqueItem5TruthSpec(it, lore);
  const hasLore = Boolean(lore && lore.lore && lore.lore.length > 20);
  if (!hasLore) counts.missingLore++;

  const fullText = JSON.stringify(lore || {}) + ' ' + String(it.lore || '');
  const hasBloodbathLore = /bloodbath/i.test(fullText);
  if (hasBloodbathLore) counts.bannedLoreRefs++;

  const silhouetteKey = spec5.silhouetteKey;
  shapeCount.set(silhouetteKey, (shapeCount.get(silhouetteKey) || 0) + 1);

  const materialOk = Boolean(spec5.materialTruth && (rec?.primaryMaterial || lore?.metallurgy?.id));
  const traditionOk = Boolean(spec5.traditionTruth && (rec?.craftName || lore?.spiritCraft?.id || lore?.scifiFusion?.id));
  const historyOk = Boolean(hasLore && spec5.historyTruth && (rec?.flavorText || lore?.flavorText || rec?.lore));
  const affixOk = Boolean(spec5.affixTruth && it.element && Array.isArray(it.traits) && it.traits.length >= 1);
  const visualSigOk = Boolean(rec?.visualAsset && spec5.distinctiveComponents.length >= 4 && spec5.auraOffReadable);

  const truthsPassed = [materialOk, traditionOk, historyOk, affixOk, visualSigOk].filter(Boolean).length;
  let grade = 'PASS';
  if (hasBloodbathLore || truthsPassed <= 2) grade = 'REBUILD';
  else if (truthsPassed < 5) grade = 'FIX';

  counts[grade.toLowerCase()] = (counts[grade.toLowerCase()] || 0) + 1;
  records.push({
    id: it.id,
    name: it.name,
    rarity: it.rarity,
    set: it.set || null,
    setEmblem: spec5.setEmblem,
    slot: it.slot,
    type: it.type,
    element: it.element,
    lorePresent: hasLore,
    material: spec5.materialTruth,
    spiritCraft: lore?.spiritCraft?.name || null,
    scifiFusion: lore?.scifiFusion?.name || null,
    tradition: spec5.traditionTruth,
    historyMark: spec5.historyTruth,
    affixCue: spec5.affixTruth,
    distinctiveComponents: spec5.distinctiveComponents,
    proportionBias: spec5.proportionBias,
    asymmetryAngleDeg: spec5.asymmetryAngleDeg,
    truths: { materialOk, traditionOk, historyOk, affixOk, visualSigOk },
    hasBloodbathLore,
    silhouetteKey,
    grade,
  });
}

// Flag exact silhouette collisions across non-identical items
let paletteSwapTwins = 0;
for (const r of records) {
  if ((shapeCount.get(r.silhouetteKey) || 0) > 1) {
    paletteSwapTwins++;
    r.silhouetteCollision = true;
    if (r.grade === 'PASS') { r.grade = 'FIX'; counts.pass--; counts.fix++; }
  }
}

const outDir = path.join(root, 'pipeline/fidelity');
fs.mkdirSync(outDir, { recursive: true });
const payload = {
  auditedAt: new Date().toISOString(),
  counts: { ...counts, paletteSwapTwins, completeSets: Object.keys(SETS_DEFINITION).length },
  records,
};
fs.writeFileSync(path.join(outDir, 'ITEM_SPRITE_5TRUTH_AUDIT.json'), JSON.stringify(payload, null, 2));

const mdLines = [
  '# KIZUNA — Unique, Mythic & Set Item 5-Truth Sprite Audit',
  '',
  `- **Total Unique+ Items:** ${counts.total} (**${counts.Mythic}** Mythic, **${counts.Set}** Set across **${Object.keys(SETS_DEFINITION).length}** 3pc sets, **${counts.Unique}** Unique)`,
  `- **Lore Coverage:** ${counts.total - counts.missingLore} / ${counts.total}`,
  `- **Grades:** ${counts.pass} PASS · ${counts.fix} FIX · ${counts.rebuild} REBUILD`,
  `- **Palette-Swap Collisions:** ${paletteSwapTwins}`,
  `- **Bloodbath Lore Hits:** ${counts.bannedLoreRefs}`,
  '',
  '## Mythic Items (23)',
  '| ID | Name | Slot | Type | Element | Material | Grade |',
  '|---|---|---|---|---|---|---|',
  ...records.filter((r) => r.rarity === 'Mythic').map((r) => `| \`${r.id}\` | ${r.name} | ${r.slot} | ${r.type} | ${r.element} | ${r.material} | ${r.grade} |`),
  '',
  '## Set Items (39 · 13 Sets)',
  '| Set | ID | Name | Type | Element | Material | Grade |',
  '|---|---|---|---|---|---|---|',
  ...records.filter((r) => r.rarity === 'Set').map((r) => `| ${r.set} | \`${r.id}\` | ${r.name} | ${r.type} | ${r.element} | ${r.material} | ${r.grade} |`),
];
fs.writeFileSync(path.join(outDir, 'ITEM_SPRITE_5TRUTH_AUDIT.md'), mdLines.join('\n') + '\n');

// Generate 2x black-BG effects-OFF cold-test proof HTML (Mythic + Set + sampled Unique showcase)
fs.mkdirSync(path.join(outDir, 'proofs'), { recursive: true });
const proofHtml = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8"/>
<title>KIZUNA — 233 Item 5-Truth Cold-Test Proof (2x, Black BG, Aura OFF)</title>
<style>
  body { background:#000; color:#e2e8f0; font-family:ui-monospace,Consolas,monospace; margin:0; padding:20px; }
  h1,h2 { color:#facc15; }
  .grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(220px,1fr)); gap:12px; }
  .card { background:#050507; border:1px solid #27272a; border-radius:6px; padding:10px; }
  .mythic { border-color:#f97316; } .set { border-color:#22c55e; } .unique { border-color:#c9a227; }
  canvas { display:block; margin:0 auto 8px; image-rendering:pixelated; background:#000; }
  .meta { font-size:11px; color:#94a3b8; line-height:1.4; }
  .grade { font-weight:700; color:#4ade80; }
</style>
</head>
<body>
<h1>KIZUNA — Unique / Mythic / Set Cold-Test Sheet (Aura OFF · 2× Zoom on Black)</h1>
<p>Total: ${counts.total} (Mythic: ${counts.Mythic} · Set: ${counts.Set} · Unique: ${counts.Unique}) · PASS: ${counts.pass} · FIX: ${counts.fix} · REBUILD: ${counts.rebuild} · Twins: ${paletteSwapTwins}</p>
<div id="mount"></div>
<script type="module">
  import { MASTER_233_ITEMS_CATALOG } from '/src/game/loot_economy.mjs';
  import { sharedItemIconAtlas } from '/src/game/item_art_engine.mjs';
  import { getEnrichedItemLore } from '/src/shared/kizuna_item_lore_233.mjs';
  const order = { Mythic: 0, Set: 1, Unique: 2 };
  const sorted = MASTER_233_ITEMS_CATALOG.slice().sort((a,b) => (order[a.rarity]??9)-(order[b.rarity]??9) || String(a.set||'').localeCompare(String(b.set||'')) || a.id.localeCompare(b.id));
  const mount = document.getElementById('mount');
  for (const rarity of ['Mythic','Set','Unique']) {
    const h = document.createElement('h2'); h.textContent = rarity + ' Batch'; mount.appendChild(h);
    const grid = document.createElement('div'); grid.className = 'grid'; mount.appendChild(grid);
    for (const it of sorted.filter(x => x.rarity === rarity)) {
      const card = document.createElement('div'); card.className = 'card ' + rarity.toLowerCase();
      const cvs = document.createElement('canvas'); cvs.width = 96; cvs.height = 96;
      const ctx = cvs.getContext('2d'); ctx.imageSmoothingEnabled = false;
      const icon = sharedItemIconAtlas.getCanvas(it, { size: 48, auraOn: false });
      if (icon) ctx.drawImage(icon, 0, 0, 96, 96);
      card.appendChild(cvs);
      const lore = getEnrichedItemLore(it.id) || {};
      const m = document.createElement('div'); m.className = 'meta';
      m.innerHTML = '<b>' + it.name + '</b>' + (it.set ? ' [' + it.set + ']' : '') + '<br/>' +
        it.type + ' · ' + it.element + '<br/>' + (lore.metallurgy?.name || 'Base Alloy') +
        (lore.spiritCraft ? ' × ' + lore.spiritCraft.name : '') +
        (lore.scifiFusion ? ' × ' + lore.scifiFusion.name : '');
      card.appendChild(m);
      grid.appendChild(card);
    }
  }
</script>
</body>
</html>`;
fs.writeFileSync(path.join(outDir, 'proofs/items_5truth_cold_test.html'), proofHtml);
console.log('ITEM_5TRUTH_AUDIT_OK', JSON.stringify(payload.counts));
