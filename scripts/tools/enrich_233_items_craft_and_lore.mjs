/**
 * Enrich all 233 item identity records in pipeline/KIZUNA_233_ITEM_IDENTITY_RECORDS.json
 * with real global historical metallurgy (across eras & civilizations),
 * Xianxia/Wuxia spirit-essence/talisman/scroll/array craft, and Sci-Fi aerospace materials,
 * giving every single Unique/Set/Mythic item individualized provenance, alloy formula,
 * enhancement method, rich lore, and bespoke flavor text.
 *
 * NEVER touches locked kizuna-2-handoff/scripts/lib/kizuna_items_db_233.mjs.
 */

import fs from 'node:fs';
import path from 'node:path';

const CODEX_PATH = path.resolve('pipeline/KIZUNA_GLOBAL_METALLURGY_XIANXIA_SCIFI_CODEX.json');
const RECORDS_PATH = path.resolve('pipeline/KIZUNA_233_ITEM_IDENTITY_RECORDS.json');

function stableHash(str) {
  let h = 2166136261;
  const s = String(str || '');
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

const BIOME_ORIGINS = [
  'Rime Sanctuary',
  'Sunken Cloister',
  'Ash-Kiln Foundry',
  'Amber Gallery',
  'Starlight Observatory',
  'Banished Ledger Vault',
  'Stormpeak Spire',
  'Gilded Orchard',
  'Obsidian Causeway',
  'Tristram Ossuary',
];

function inferPrimaryTradition(rec, codex, idx) {
  const n = `${rec.itemId} ${rec.itemName} ${rec.itemType} ${rec.craftInspiration}`.toLowerCase();
  const m = codex.historicalMetallurgyByEra;
  if (/katana|blade|ronin|seppuku|tsuba|samurai|edge/.test(n)) return m.find((x) => x.id === 'japanese_tamahagane_mokume_shakudo');
  if (/wootz|scimitar|saber|sabre|crescent|desert|djinn|thorn/.test(n)) return m.find((x) => x.id === 'wootz_crucible_steel');
  if (/axe|hammer|greatsword|iron|viking|frost|wolf|bear|shield/.test(n)) return m.find((x) => x.id === 'ulfberht_pattern_welding');
  if (/sun|solar|banana|gold|crown|bow|crossbow|royal|gilded/.test(n)) return m.find((x) => x.id === 'tumbaga_depletion_gilding');
  if (/pearl|necklace|amulet|charm|pendant|hourglass|ring|brooch/.test(n)) return m.find((x) => x.id === 'etruscan_eutectic_granulation');
  if (/lotus|ruby|opal|gem|myth|void|queen|emper/.test(n)) return m.find((x) => x.id === 'mughal_kundan_meenakari');
  if (/scept|scepter|seal|sign|throne|titan|monarch|gargant/.test(n)) return m.find((x) => x.id === 'akan_asante_lost_wax_gold');
  if (/book|tome|scroll|lantern|ward|star|oracle|glass|mirror/.test(n)) return m.find((x) => x.id === 'byzantine_ming_cloisonne');
  return m[idx % m.length];
}

function inferSpiritCraft(rec, codex, idx) {
  const n = `${rec.itemId} ${rec.itemName} ${rec.rarity}`.toLowerCase();
  const s = codex.xianxiaWuxiaSpiritCraft;
  if (rec.rarity === 'Mythic') return s.find((x) => x.id === 'flying_sword_spirit_tempering');
  if (rec.rarity === 'Set' || rec.setName) return s.find((x) => x.id === 'jade_slips_and_formation_arrays');
  if (/scroll|seal|ward|rune|talisman|banish|curse|glyph/.test(n)) return s.find((x) => x.id === 'daoist_fu_talismans');
  if (/pill|elixir|flame|ash|burn|phoenix|furnace|brew/.test(n)) return s.find((x) => x.id === 'alchemy_pill_quenching');
  return s[idx % s.length];
}

function inferSciFiMaterial(rec, codex, idx) {
  const n = `${rec.itemId} ${rec.itemName} ${rec.itemType}`.toLowerCase();
  const a = codex.scifiAerospaceMaterials;
  if (/void|storm|lightning|core|staff|orb|conduct|pulse/.test(n)) return a.find((x) => x.id === 'hts_superconductor_core');
  if (/time|clock|gear|oracle|caliper|mechanical|crossbow/.test(n)) return a.find((x) => x.id === 'shape_memory_alloy');
  if (/fire|ember|magma|ash|dragon|heat|sun/.test(n)) return a.find((x) => x.id === 'ceramic_matrix_composite');
  if (/shield|aegis|ward|mirror|plate|portcullis/.test(n)) return a.find((x) => x.id === 'auxetic_em_metamaterial');
  return a[idx % a.length];
}

function buildIndividualLore(rec, hist, spirit, scifi, scroll, biome, h) {
  const eraShort = hist.era.split('(')[0].trim();
  const makerPhrase = rec.bossOrigin
    ? `reclaimed from the arsenal of ${rec.bossOrigin}`
    : `recovered from the ${biome}`;
  const spellNote = rec.specialSpell?.name
    ? ` When its seal awakens, it discharges ${rec.specialSpell.name}.`
    : '';
  const rarityLead = rec.rarity === 'Mythic'
    ? `A sovereign ${rec.itemType.toLowerCase()} whose awakened weapon-spirit hums beneath the surface:`
    : rec.rarity === 'Set'
      ? `One linked piece of the ${rec.setName || 'Lineage'} array:`
      : `An individually forged ${rec.itemType.toLowerCase()} ${makerPhrase}:`;
  const histTitle = hist.id.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  return `${rarityLead} wrought in the ${histTitle} tradition (${eraShort}), fused with ${scifi.material}, quenched via ${spirit.category.split('(')[0].trim()} and bound with a ${scroll.school} (${scroll.material}).${spellNote}`;
}

function buildFlavorText(rec, hist, spirit, scifi, h) {
  const verbs = ['hums', 'sings', 'shivers', 'burns cold', 'rings true', 'remembers', 'coils', 'steadies'];
  const v = verbs[h % verbs.length];
  const visualClean = hist.visualGrammar.split(';')[0].trim().replace(/\.$/, '').toLowerCase();
  const scifiShort = scifi.material.split('(')[0].trim().toLowerCase();
  const spiritShort = spirit.category.split('(')[0].trim().toLowerCase();
  const traits = [
    `“Even stripped of aura, you can read the craft: ${visualClean}.”`,
    `“Quenched past mortal temper with spirit essence, its ${scifiShort} core ${v} when danger nears.”`,
    `“No two seals dry alike — this one carries the scar of ${rec.bossOrigin ? rec.bossOrigin : 'the Citadel ascent'} in every grain.”`,
    `“Hold it against lantern-light: ${spiritShort} veins answer your pulse before your fingers move.”`,
  ];
  return traits[h % traits.length];
}

function main() {
  const codex = JSON.parse(fs.readFileSync(CODEX_PATH, 'utf8'));
  const db = JSON.parse(fs.readFileSync(RECORDS_PATH, 'utf8'));
  const records = db.records || [];
  let enrichedCount = 0;

  for (let i = 0; i < records.length; i++) {
    const rec = records[i];
    const h = stableHash(`${rec.itemId}:${rec.itemName}:${i}`);
    const hist = inferPrimaryTradition(rec, codex, i);
    const spirit = inferSpiritCraft(rec, codex, i);
    const scifi = inferSciFiMaterial(rec, codex, i);
    const scroll = codex.enhancementScrollTaxonomy[h % codex.enhancementScrollTaxonomy.length];
    const biome = BIOME_ORIGINS[h % BIOME_ORIGINS.length];

    rec.historicalMetallurgy = {
      id: hist.id,
      era: hist.era,
      civilizations: hist.civilizations,
      technique: hist.technique,
      visualGrammar: hist.visualGrammar,
    };
    rec.spiritCraftTradition = {
      id: spirit.id,
      category: spirit.category,
      enhancementTier: spirit.enhancementTier,
    };
    rec.scifiMaterialFusion = {
      id: scifi.id,
      material: scifi.material,
      property: scifi.property,
      visualGrammar: scifi.visualGrammar,
    };
    rec.enhancementScroll = scroll;
    rec.provenanceOrigin = rec.bossOrigin ? `Boss Relic — ${rec.bossOrigin}` : biome;
    rec.lore = buildIndividualLore(rec, hist, spirit, scifi, scroll, biome, h);
    rec.flavorText = buildFlavorText(rec, hist, spirit, scifi, h);
    rec.metallurgyCodexVersion = '2.0.0';
    enrichedCount++;
  }

  db.schemaVersion = '2.0.0';
  db.codexReference = 'pipeline/KIZUNA_GLOBAL_METALLURGY_XIANXIA_SCIFI_CODEX.json';
  db.enrichedAt = new Date().toISOString();
  db.summary = {
    ...(db.summary || {}),
    totalEnriched: enrichedCount,
    uniqueLoreCount: new Set(records.map((r) => r.lore)).size,
    nonEmptyFlavorCount: records.filter((r) => r.flavorText && r.flavorText.length > 10).length,
    historicalTraditionsUsed: new Set(records.map((r) => r.historicalMetallurgy?.id)).size,
    spiritTraditionsUsed: new Set(records.map((r) => r.spiritCraftTradition?.id)).size,
    scifiMaterialsUsed: new Set(records.map((r) => r.scifiMaterialFusion?.id)).size,
  };

  fs.writeFileSync(`${RECORDS_PATH}.tmp`, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(`${RECORDS_PATH}.tmp`, RECORDS_PATH);
  console.log('ITEMS_233_ENRICHED_OK', JSON.stringify(db.summary));
}

main();
