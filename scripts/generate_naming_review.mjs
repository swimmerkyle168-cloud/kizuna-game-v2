/**
 * Track B Generator (Proposal-Only — Does NOT mutate kizuna_items_db_233.mjs)
 * Produces:
 *   - pipeline/kizuna_item_naming_review.json
 *   - pipeline/kizuna_item_naming_review.md
 */

import fs from 'node:fs';
import path from 'node:path';
import { MASTER_233_ITEMS_CATALOG } from '../kizuna-2-handoff/scripts/lib/kizuna_items_db_233.mjs';
import { BOSS_SIGNATURE_LOOT_TABLES } from '../src/game/loot_economy.mjs';
import { BOSS_CATALOG_28, SECRET_BOSS_CATALOG } from '../src/game/boss_director.mjs';
import { SECRET_SIGNS } from '../src/game/contracts.mjs';

const BOSS_META_ALL = { ...BOSS_CATALOG_28, ...SECRET_BOSS_CATALOG };

const WATCH_LIST_IDS = new Set([
  'doombringer', 'heartseeker', 'dragonlance', 'portcullis', 'aegisdawn',
  'stormbrand', 'worldbreakerjavelin', 'worldbreakerlance', 'worldbreakerstaff', 'worldsplitter',
  'worldstaff', 'godslayerbow', 'twinfangdagger', 'assassinsblade', 'chronomancerswand', 'duelistrapier',
]);

const GENERIC_REGEX = /^(Frost|Fire|Ember|Storm|Thunder|Void|Venom|Poison|Shadow|Ice|Glacier|Magma|Iron|Royal|Gilded|Thorn|Honey|Moon|Sun)\s+(Sword|Wand|Staff|Shield|Dagger|Crossbow|Hammer|Spear|Javelin|Charm|Pendant|Blade|Gear)$/i;

const CURATED_TRIADS = {
  doombringer: [
    "Citadel's Last Verdict",
    'Blood-Tempered Executioner',
    'The Quiet Reckoning',
  ],
  heartseeker: [
    "Isoka's Narrowing Glance",
    'Sinew-Spun Sightstring',
    'The Ribbon Needle',
  ],
  dragonlance: [
    'Spine of the Ashwyrm',
    'Piercing Vault Pike',
    'Heaven-Splitter Polearm',
  ],
  worldbreakerjavelin: [
    "Dreadnought's Faultline Bolt",
    'Crag-Boring Siege Dart',
    'Quake-Thrower',
  ],
  worldbreakerlance: [
    'Monolith Breacher',
    'Seismic Quarry Pike',
    'Faultline Lance',
  ],
  worldbreakerstaff: [
    "Oracle'sFracture Rod",
    'Obsidian Tectonic Cane',
    'Citadel Cleaver-Staff',
  ],
  worldsplitter: [
    'Astral Seam-Cleaver',
    'Cold-Forged Horizon Blade',
    'Twin-GateEdge',
  ],
  worldstaff: [
    'Leyline Pillar of Dacer',
    'Basalt Astral Crook',
    'World-Anchor Staff',
  ],
  godslayerbow: [
    'Seraph-Felling Arbalest',
    'Tungsten-Limb Siege Bow',
    'Heresy Bolter',
  ],
  portcullis: [
    'The Lower Gate Slab',
    'Counterweight Iron Bulwark',
    'Keep-Door Wall',
  ],
  aegisdawn: [
    "Sora's Unbroken Vow",
    'Sun-Riveted Mirror Ward',
    'Morningstar Bulwark',
  ],
  hamhammer: [
    "Pork King's Feast-Maul",
    'Brine-Cured Bonebreaker',
    'The Crowned Tenderizer',
  ],
  pipsgrin: [
    "Pip's Half-Painted Mask",
    'Laughing Ember Charm',
    'Curtain-Call Grin',
  ],
  betrayerswhisper: [
    "Pop's Backstage Confession",
    'Velvet-Strung Mute Cord',
    'Two-Faced Encore',
  ],
  embertreachery: [
    'Kindling of the Twin Pact',
    'Smoldering Oil-Blade',
    'The Stagehand Torch',
  ],
  betrayersflame: [
    'Stolen Hearthfire Edge',
    'Cinder-Veneer Sabre',
    'Judas Spark',
  ],
  stormbrand: [
    'Cloud-Anvil Broadsword',
    'Copper-Veined Gale Edge',
    'Tempest Crest',
  ],
  thunderbolt: [
    'Three-Stone Sky Lance',
    'Forked Fulgurite Javelin',
    'Cloud-Crack Spike',
  ],
  frostshield: [
    'Glacier-Slab Bulwark',
    'Rime-Locked Mirror Plate',
    'Frostbound Door',
  ],
  glacierpendant: [
    'Frostbound Locket of Silence',
    'Permafrost Tear Vial',
    'Winter Breath',
  ],
  frostlance: [
    "Titanspine Icicle Pike",
    'Cryo-Hardened Glaive',
    'Cold Shoulder',
  ],
  emberwand: [
    "Hornet's Searing Baton",
    'Cinder-Core Twig',
    'Little Arsonist',
  ],
  embershield: [
    'Hearth-Ash Heater',
    'Slag-Tempered Buckler',
    'Soot-Coat Ward',
  ],
};

function generateElementDescriptors(element) {
  switch (element) {
    case 'fire': return { lore: 'Cinder-Vow', mat: 'Slag-Tempered', playful: 'Little Pyre' };
    case 'ice': return { lore: 'Rime-Silent', mat: 'Glacial-Riveted', playful: 'Frostbite' };
    case 'lightning': return { lore: 'Stormpeak', mat: 'Copper-Coiled', playful: 'Spark-Kiss' };
    case 'poison': return { lore: 'Hive-Sealed', mat: 'Resin-Cured', playful: 'Sting-Jar' };
    case 'void': return { lore: 'Mirror-Torn', mat: 'Obsidian-Inlaid', playful: 'Null Wink' };
    default: return { lore: 'Citadel-Sworn', mat: 'Cold-Riveted', playful: 'Old Reliable' };
  }
}

function buildOptionsForItem(it, ownerBossMeta) {
  if (CURATED_TRIADS[it.id]) {
    const [a, b, c] = CURATED_TRIADS[it.id];
    return {
      option_a_lore: a,
      option_b_material: b,
      option_c_playful: c,
    };
  }
  const d = generateElementDescriptors(it.element);
  const bossTitle = ownerBossMeta ? ownerBossMeta.name.split(' ')[0] : 'Dacer';
  const spellHint = it.specialSpell?.name ? ` of ${it.specialSpell.name}` : '';
  return {
    option_a_lore: `${bossTitle}'s ${it.name.includes(bossTitle) ? `Oath-${it.type}` : it.name}${spellHint ? '' : ' Relic'}`,
    option_b_material: `${d.mat} ${it.type}`,
    option_c_playful: `${d.playful} ${it.type === 'Charm' ? 'Trinket' : it.type}`,
  };
}

// Map item -> owner boss(es)
const ownerMap = new Map();
for (const [bossId, itemIds] of Object.entries(BOSS_SIGNATURE_LOOT_TABLES)) {
  for (const id of itemIds) {
    if (!ownerMap.has(id)) ownerMap.set(id, []);
    ownerMap.get(id).push(bossId);
  }
}

const entries = [];
for (const it of MASTER_233_ITEMS_CATALOG) {
  const owners = ownerMap.get(it.id) || [];
  const categories = [];
  if (owners.length > 0) categories.push('BOSS_RELIC');
  if (it.rarity === 'Mythic') categories.push('MYTHIC');
  if (WATCH_LIST_IDS.has(it.id)) categories.push('WATCH_LIST');
  if (GENERIC_REGEX.test(it.name)) categories.push('GENERIC');

  if (categories.length === 0) continue;
  const primaryOwner = owners[0] ? BOSS_META_ALL[owners[0]] : null;
  const opts = buildOptionsForItem(it, primaryOwner);

  const reasons = [];
  if (owners.length > 0) reasons.push(`Signature Relic (3%/6% drop) of ${owners.map((b) => BOSS_META_ALL[b]?.name || b).join(', ')}`);
  if (it.rarity === 'Mythic') reasons.push('Tier-top Mythic relic deserving unmistakable Citadel identity');
  if (WATCH_LIST_IDS.has(it.id)) reasons.push('Watch-list overlap / repeated naming stem ("Worldbreaker*" or D2-adjacent phrasing)');
  if (GENERIC_REGEX.test(it.name)) reasons.push('Two-word elemental base phrasing can read as generic');

  entries.push({
    current_id: it.id,
    current_name: it.name,
    rarity: it.rarity,
    type: it.type,
    element: it.element,
    categories,
    owner_boss: owners,
    lore_reason: reasons.join('; '),
    options: opts,
    creator_approval: 'PENDING',
  });
}

// Add Secret Objects / Artifacts
for (const s of SECRET_SIGNS) {
  entries.push({
    current_id: `secret_sign_${s.id.toLowerCase()}`,
    current_name: s.name,
    rarity: 'Secret',
    type: 'Sign',
    element: 'void',
    categories: ['SECRET'],
    owner_boss: ['gatekeeper'],
    lore_reason: `Sora Gateguard unlock key (${s.note})`,
    options: {
      option_a_lore: `${s.name} of Jamina's Passage`,
      option_b_material: `Carved Obsidian ${s.name}`,
      option_c_playful: `Sora's ${s.id} Seal`,
    },
    creator_approval: 'PENDING',
  });
}
entries.push({
  current_id: 'secret_jamina_feather',
  current_name: "Jamina's Feather",
  rarity: 'Secret',
  type: 'Feather',
  element: 'lightning',
  categories: ['SECRET'],
  owner_boss: ['sora'],
  lore_reason: 'Collect 5 to unlock Jamina secret ending ("You wanted to bring her home... at least you found her.")',
  options: {
    option_a_lore: "Jamina's Fallen Quill",
    option_b_material: 'Amber-Stained Wing Feather',
    option_c_playful: 'Ribbon-Tied Pinion',
  },
  creator_approval: 'PENDING',
});
entries.push({
  current_id: 'secret_storm_stone',
  current_name: 'Tempest Summoning Stone',
  rarity: 'Secret',
  type: 'Stone',
  element: 'lightning',
  categories: ['SECRET'],
  owner_boss: ['storm'],
  lore_reason: 'Collect 3 to awaken optional Storm Sovereign altar (EXCEL_SLOT_TBD guard active)',
  options: {
    option_a_lore: 'Stormpeak Calling Stone',
    option_b_material: 'Fulgurite Shard of Three',
    option_c_playful: 'Thunder-Key',
  },
  creator_approval: 'PENDING',
});

const counts = {
  total_reviewed_entries: entries.length,
  boss_relics: entries.filter((e) => e.categories.includes('BOSS_RELIC')).length,
  mythics: entries.filter((e) => e.categories.includes('MYTHIC')).length,
  watch_list: entries.filter((e) => e.categories.includes('WATCH_LIST')).length,
  generic: entries.filter((e) => e.categories.includes('GENERIC')).length,
  secrets: entries.filter((e) => e.categories.includes('SECRET')).length,
};

const jsonDoc = {
  schema: 'KIZUNA_TRACK_B_NAMING_REVIEW_V1',
  creator_approval: 'PENDING',
  note: 'Proposal-only audit. kizuna_items_db_233.mjs remains untouched until Creator sign-off at Checkpoint 2.',
  counts,
  entries,
};

fs.writeFileSync(path.resolve('pipeline/kizuna_item_naming_review.json'), JSON.stringify(jsonDoc, null, 2));

const mdLines = [
  '# KIZUNA Track B — Item Naming & Boss Relic Review (Proposal Only)',
  '',
  '- **Status:** `PENDING CREATOR APPROVAL (Checkpoint 2)`',
  '- **Source Database:** `kizuna-2-handoff/scripts/lib/kizuna_items_db_233.mjs` (**unmodified**)',
  `- **Total Proposals:** ${counts.total_reviewed_entries} (Boss Relics: ${counts.boss_relics}, Mythics: ${counts.mythics}, Similarity Watch-List: ${counts.watch_list}, Generic Names: ${counts.generic}, Secrets: ${counts.secrets})`,
  '',
  '| Internal ID | Current Name | Rarity / Type | Categories | Owner Boss | Option A (Lore) | Option B (Material) | Option C (Playful) | Reason |',
  '|---|---|---|---|---|---|---|---|---|',
];

for (const e of entries) {
  mdLines.push(
    `| \`${e.current_id}\` | ${e.current_name} | ${e.rarity} ${e.type} | ${e.categories.join(', ')} | ${e.owner_boss.join(', ') || '—'} | ${e.options.option_a_lore} | ${e.options.option_b_material} | ${e.options.option_c_playful} | ${e.lore_reason} |`
  );
}

fs.writeFileSync(path.resolve('pipeline/kizuna_item_naming_review.md'), `${mdLines.join('\n')}\n`);
console.log('Generated Track B review:', counts);
