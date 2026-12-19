/**
 * Exports a lightweight runtime lookup module `src/shared/kizuna_item_lore_233.mjs`
 * from `pipeline/KIZUNA_233_ITEM_IDENTITY_RECORDS.json` so `artifact_inspector.mjs`
 * displays enriched Global Metallurgy × Xianxia/Wuxia × Sci-Fi provenance in-game
 * without touching locked `kizuna-2-handoff/scripts/lib/kizuna_items_db_233.mjs`.
 */
import fs from 'node:fs';
import path from 'node:path';

const RECORDS_PATH = path.resolve('pipeline/KIZUNA_233_ITEM_IDENTITY_RECORDS.json');
const OUT_PATH = path.resolve('src/shared/kizuna_item_lore_233.mjs');

function main() {
  const db = JSON.parse(fs.readFileSync(RECORDS_PATH, 'utf8'));
  const map = {};
  for (const r of (db.records || [])) {
    map[r.itemId] = {
      lore: r.lore || '',
      flavorText: r.flavorText || '',
      provenanceOrigin: r.provenanceOrigin || '',
      metallurgy: r.historicalMetallurgy
        ? { id: r.historicalMetallurgy.id, era: r.historicalMetallurgy.era }
        : null,
      spiritCraft: r.spiritCraftTradition
        ? { id: r.spiritCraftTradition.id, category: r.spiritCraftTradition.category }
        : null,
      scifiFusion: r.scifiMaterialFusion
        ? { id: r.scifiMaterialFusion.id, material: r.scifiMaterialFusion.material }
        : null,
      scroll: r.enhancementScroll
        ? { school: r.enhancementScroll.school, material: r.enhancementScroll.material }
        : null,
    };
  }
  const content = `/**
 * Auto-generated from pipeline/KIZUNA_233_ITEM_IDENTITY_RECORDS.json (schema v${db.schemaVersion}).
 * Read-only runtime lore & metallurgy overlay for SharedArtifactInspector.
 * NEVER edits locked kizuna-2-handoff/scripts/lib/kizuna_items_db_233.mjs.
 */
export const KIZUNA_ITEM_LORE_233 = ${JSON.stringify(map)};

export function getEnrichedItemLore(itemId) {
  if (!itemId) return null;
  return KIZUNA_ITEM_LORE_233[String(itemId)] || null;
}
`;
  fs.writeFileSync(OUT_PATH, content, 'utf8');
  console.log('ITEM_LORE_MODULE_OK', OUT_PATH, 'items:', Object.keys(map).length, 'bytes:', Buffer.byteLength(content));
}

main();
