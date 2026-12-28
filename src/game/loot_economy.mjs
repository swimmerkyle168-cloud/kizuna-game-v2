/**
 * KIZUNA Diablo 2 Loot, 59-Affix Aggregator, Paperdoll, Item Stars & Boss Signature Tables
 * Strictly enforces ZERO homing/multishot/splitshot in equipment and set bonuses.
 */

import {
  BASE_TYPES_TABLE,
  AFFIX_POOL_59,
  MASTER_233_ITEMS_CATALOG,
  SETS_DEFINITION,
  HARD_CAPS,
  FRAME_BREAKPOINTS_60FPS,
  RARITY_AFFIX_COUNTS,
  rollItemStats,
  rollRandomD2Item,
  filterLootItem,
  calcGoldValue,
} from '../shared/kizuna_items_db_233.mjs';

import {
  BANNED_EQUIPMENT_AFFIX_KEYS,
  BOSS_RELIC_DROP_RATES,
  calcStarMultiplier,
  calcSignatureStarMultiplier,
} from './contracts.mjs';

import {
  getCanonicalWeaponRangePx,
  getCanonicalSpellInfo,
  getBossOriginForItem,
} from './item_art_engine.mjs';

import {
  enforceItemTraitContract,
  resolveItemSpellExecutionSpec,
  DETERMINISTIC_EQUIP_ORDER,
} from '../shared/item_spell_contracts.mjs';

export {
  BASE_TYPES_TABLE,
  AFFIX_POOL_59,
  MASTER_233_ITEMS_CATALOG,
  SETS_DEFINITION,
  HARD_CAPS,
  FRAME_BREAKPOINTS_60FPS,
  RARITY_AFFIX_COUNTS,
  rollItemStats,
  rollRandomD2Item,
  filterLootItem,
  calcGoldValue,
  getCanonicalWeaponRangePx,
  getCanonicalSpellInfo,
  getBossOriginForItem,
};

export const RARITY_COLORS = Object.freeze({
  Magic: '#60a5fa',
  Rare: '#facc15',
  Unique: '#fb923c',
  Set: '#4ade80',
  Mythic: '#f43f5e',
});

export const LOOT_FILTER_PRESETS = Object.freeze({
  all:         { id: 'all',         label: 'All Loot',        rarities: [] },
  rare_plus:   { id: 'rare_plus',   label: 'Rare+ Only',      rarities: ['Rare', 'Unique', 'Set', 'Mythic'] },
  unique_plus: { id: 'unique_plus', label: 'Unique / Set+',   rarities: ['Unique', 'Set', 'Mythic'] },
});

export const CANONICAL_EQUIP_SLOTS = Object.freeze(['neck', 'leftArm', 'rightArm']);

export const EQUIP_SLOT_LABELS = Object.freeze({
  neck: 'Neck (Charm)',
  leftArm: 'Left Arm (Weapon / Shield)',
  rightArm: 'Right Arm (Weapon / Shield)',
});

let _itemInstanceSeq = 1;
export function ensureItemInstanceId(item) {
  if (!item || typeof item !== 'object') return item;
  if (!item.instanceId) {
    item.instanceId = `${item.id || 'item'}_s${(_itemInstanceSeq++).toString(36)}`;
  }
  return item;
}

export function getItemCompatibleSlots(item) {
  if (!item || typeof item !== 'object') return [];
  if (item.type === 'Charm' || item.slot === 'neck') return ['neck'];
  return ['leftArm', 'rightArm'];
}

export function isItemCompatibleWithSlot(item, slot) {
  if (!item || !CANONICAL_EQUIP_SLOTS.includes(slot)) return false;
  return getItemCompatibleSlots(item).includes(slot);
}

const SET_TO_HERO_FORM = Object.freeze({
  SUNFIRE: 'sunfire',
  FROSTBOUND: 'ice',
  VENOM: 'swarm',
  TEMPEST: 'tempest',
  VOID: 'void',
  MOONFANG: 'werewolf',
});

// 3 curated thematic Signature Drops per boss (using verified IDs in MASTER_233_ITEMS_CATALOG)
export const BOSS_SIGNATURE_LOOT_TABLES = Object.freeze({
  frost:                   ['glacierpendant', 'frostlance', 'frostshield'],
  ronin:                   ['roninscode', 'seppukublade', 'duelistrapier'],
  isoka:                   ['nightweave', 'assassinsblade', 'twinfangdagger'],
  moonhowl:                ['mooncollar', 'moonlance', 'moonshield'],
  lina_reverse:            ['emberheartpendant', 'pyrebrand', 'embershield'],
  wobble:                  ['wobbleflask', 'wobbleshield', 'squeakhammer'],
  forge_crimson_hornet:    ['stinger', 'emberjavelin', 'emberwand'],
  forge_broodmother_widow: ['toxinpendant', 'viperfang', 'carapace'],
  forge_scarab_juggernaut: ['colossusbelt', 'ironplating', 'portcullis'],
  honeybear:               ['honeycomb', 'bearclaw', 'honeywand'],
  vespa:                   ['honeydipper', 'honeyjavelin', 'honeystaff'],
  porkking:                ['porkcrown', 'mudflinger', 'hamhammer'],
  gargantua:               ['heartmountain', 'boulderfist', 'mountainshard'],
  conductor:               ['thunderheartpendant', 'baton', 'galvanicshield'],
  dreadnot:                ['furnacecore', 'siegecannon', 'doomstaff'],
  indie:                   ['fedora', 'bullwhip', 'quicksilverblade'],
  librarian:               ['inkwell', 'bookmark', 'ledger'],
  brinebeard:              ['captainscompass', 'brinecutlass', 'tidecaller'],
  leviathan:               ['abysspearl', 'leviathanscale', 'tidelance'],
  thorndjinn:              ['thorncrown', 'thornlance', 'thornshield'],
  bananqueen:              ['goldenpeel', 'royalpeelshield', 'gildedsceptre'],
  sugarplum:               ['gumball', 'candycane', 'sugarwand'],
  hollowwarden:            ['hollowkey', 'hollowblade', 'nullshield'],
  sora:                    ['prismcharm', 'skyjavelin', 'starwand'],
  starweaver:              ['prismcore', 'starshard', 'starfallwand'],
  timeoracle:              ['hourglasspendant', 'chronomancerswand', 'oraclegear'],
  pip:                     ['pipsgrin', 'embertreachery', 'sunfire_spear'],
  pop:                     ['betrayerswhisper', 'voidgrasp', 'nullwand'],
  gatekeeper:              ['keyward', 'brasskey', 'lockbreaker'],
  storm:                   ['stormeye', 'stormbrand', 'thunderbolt'],
});

export function applyStarUpgrade(item, stars = 0) {
  if (!item) return null;
  ensureItemInstanceId(item);
  const clamped = Math.max(0, Math.min(2, Math.floor(Number(stars) || 0)));
  item.stars = clamped;
  item.starMult = calcStarMultiplier(clamped);
  item.sigStarMult = calcSignatureStarMultiplier(clamped);
  return item;
}

export function rollBossSignatureDrop(bossId, wave = 1, rng = Math.random) {
  const rate = (bossId === 'gatekeeper' || bossId === 'hollowwarden')
    ? BOSS_RELIC_DROP_RATES.gatekeeper
    : BOSS_RELIC_DROP_RATES.default;
  if (rng() > rate) return null;
  const ids = BOSS_SIGNATURE_LOOT_TABLES[bossId];
  if (!ids || ids.length === 0) return null;
  const chosenId = ids[Math.floor(rng() * ids.length)];
  const tpl = MASTER_233_ITEMS_CATALOG.find((it) => it.id === chosenId);
  if (!tpl) return null;
  const item = enforceItemTraitContract(rollItemStats(tpl, rng));
  const stars = wave >= 25 ? 2 : wave >= 10 ? 1 : (rng() < 0.35 ? 1 : 0);
  return applyStarUpgrade(item, stars);
}


export function createStarterEconomy(_rng = Math.random) {
  return {
    gold: 180,
    equipped: { neck: null, leftArm: null, rightArm: null },
    backpack: [],
    maxBackpack: 24,
    lootFilterMode: 'all',
    vendorBuffs: createDefaultVendorBuffs(),
    gemVendorSeed: 1,
    gemVendorRestocks: 0,
    gemVendorOffers: [],
  };
}

export function createDefaultVendorBuffs() {
  return {
    edmgPct: 0,
    maxHpPct: 0,
    chillResistPct: 0,
    moveSpeedPct: 0,
    fireRatePct: 0,
    goldFindPct: 0,
    critChancePct: 0,
    critDmgPct: 0,
    cdrPct: 0,
    armorMitigationPct: 0,
    eleDmgPct: 0,
    sigDmgPct: 0,
    sigCdrPct: 0,
    sigBonusTier: 0,
    purchases: 0,
  };
}

export function applyPreRunStashLoadout(economy, withdrawnItems = []) {
  if (!economy || !Array.isArray(withdrawnItems)) return;
  for (let i = 0; i < withdrawnItems.length; i++) {
    const item = withdrawnItems[i];
    if (!item) continue;
    equipItemFromEconomy(economy, item);
  }
}

export function isHandItem(item) {
  return Boolean(item && item.type !== 'Charm' && item.slot !== 'neck');
}

export function isWeaponItem(item) {
  return Boolean(item && item.type !== 'Shield' && item.type !== 'Charm' && item.slot !== 'neck');
}

export function getAllEquippedList(equipped) {
  if (!equipped || typeof equipped !== 'object') return [];
  const list = [];
  if (equipped.neck) list.push(equipped.neck);
  if (equipped.leftArm) list.push(equipped.leftArm);
  if (equipped.rightArm) list.push(equipped.rightArm);
  // Legacy v2 fallback if called directly on unmigrated objects
  if (equipped.weapon && equipped.weapon !== equipped.leftArm) list.push(equipped.weapon);
  if (equipped.shield && equipped.shield !== equipped.rightArm) list.push(equipped.shield);
  if (Array.isArray(equipped.charms)) {
    for (let i = 0; i < equipped.charms.length; i++) {
      if (equipped.charms[i] && equipped.charms[i] !== equipped.neck) list.push(equipped.charms[i]);
    }
  }
  return list;
}

export function computeLoadoutStats(equipped) {
  const eq = equipped || {};
  const armItems = [eq.leftArm, eq.rightArm, eq.weapon, eq.shield].filter(Boolean);
  const weapons = armItems.filter((it) => isWeaponItem(it));
  const primaryWeapon = weapons[0] || null;
  const offhandWeapon = weapons[1] || null;
  const shields = armItems.filter((it) => it.type === 'Shield');

  const wBase = primaryWeapon
    ? (BASE_TYPES_TABLE[primaryWeapon.type] || BASE_TYPES_TABLE.Sword)
    : (shields.length > 0
      ? { type: 'Shield', dmgMin: 5, dmgMax: 8, baseFrames: 26 }
      : { type: 'Fist', dmgMin: 9, dmgMax: 15, baseFrames: 24 });
  const wStarMult = calcStarMultiplier(primaryWeapon?.stars || 0);

  let baseDmgMin = primaryWeapon?.rolledBaseDmg?.value
    ? Math.round(Math.max(wBase.dmgMin, primaryWeapon.rolledBaseDmg.value - 2) * wStarMult)
    : wBase.dmgMin;
  let baseDmgMax = primaryWeapon?.rolledBaseDmg?.value
    ? Math.round(Math.max(wBase.dmgMax, primaryWeapon.rolledBaseDmg.value + 3) * wStarMult)
    : wBase.dmgMax;
  let baseFrames = wBase.baseFrames || 24;

  if (offhandWeapon) {
    const offBase = BASE_TYPES_TABLE[offhandWeapon.type] || BASE_TYPES_TABLE.Sword;
    const offStarMult = calcStarMultiplier(offhandWeapon.stars || 0);
    const offVal = offhandWeapon.rolledBaseDmg?.value
      ? Math.round(offhandWeapon.rolledBaseDmg.value * offStarMult)
      : Math.round(((offBase.dmgMin + offBase.dmgMax) * 0.5) * offStarMult);
    baseDmgMin += Math.round(offVal * 0.30);
    baseDmgMax += Math.round(offVal * 0.35);
    baseFrames = Math.max(14, Math.round(((wBase.baseFrames || 24) + (offBase.baseFrames || 24)) * 0.45));
  }

  const armWeapons = weapons.slice(0, 2).map((w, idx) => {
    const wb = BASE_TYPES_TABLE[w.type] || BASE_TYPES_TABLE.Sword;
    const ws = calcStarMultiplier(w.stars || 0);
    const wMin = w.rolledBaseDmg?.value
      ? Math.round(Math.max(wb.dmgMin, w.rolledBaseDmg.value - 2) * ws)
      : Math.round(wb.dmgMin * ws);
    const wMax = w.rolledBaseDmg?.value
      ? Math.round(Math.max(wb.dmgMax, w.rolledBaseDmg.value + 3) * ws)
      : Math.round(wb.dmgMax * ws);
    const slotName = (w === eq.leftArm || w === eq.weapon)
      ? 'leftArm'
      : (w === eq.rightArm || w === eq.shield)
        ? 'rightArm'
        : (idx === 0 ? 'leftArm' : 'rightArm');
    return {
      slot: slotName,
      slotIndex: slotName === 'rightArm' ? 1 : 0,
      itemId: w.id,
      itemName: w.name,
      weaponType: wb.type,
      element: w.element || 'physical',
      stars: Number(w.stars) || 0,
      starMult: ws,
      baseDmgMin: wMin,
      baseDmgMax: wMax,
      baseFrames: wb.baseFrames || 24,
    };
  });

  const stats = {
    baseDmgMin,
    baseDmgMax,
    baseFrames,
    weaponType: wBase.type,
    offhandWeaponType: offhandWeapon ? offhandWeapon.type : null,
    dualWield: Boolean(offhandWeapon),
    armWeapons,
    element: primaryWeapon?.element || 'physical',
    edmgPct: 0, flatDmg: 0, flatEle: 0, eleDmgPct: 0, fireRatePct: 0, projSpeedPct: 0,
    critChancePct: 8, critDmgPct: 0, deadlyChancePct: 0, cdrPct: 0, armorMitigationPct: 0,
    flatDr: 0, moveSpeedPct: 0, maxHpBonus: 0, pierce: 0, bounce: 0, multiShot: 1,
    lifeOnKill: 0, leechPct: 0, thorns: 0, magicFindPct: 0, goldFindPct: 0,
    sigDmgPct: 0, sigCdrPct: 0, sigBonusTier: 0, executePct: 0, dashChargeMax: 1,
    starMult: wStarMult,
    sigStarMult: calcSignatureStarMultiplier(primaryWeapon?.stars || 0),
  };

  const applyStatKey = (key, val, itemMult = 1) => {
    if (BANNED_EQUIPMENT_AFFIX_KEYS.includes(key) || key === 'graze' || key === 'bloodbath') return;
    const rawN = Number(val) || 0;
    const n = itemMult > 1 ? Math.round(rawN * itemMult) : rawN;
    switch (key) {
      case 'edmg': stats.edmgPct += n; break;
      case 'flatdmg': case 'crush': stats.flatDmg += n; break;
      case 'flatele': case 'fireA': case 'frostA': case 'shock': case 'voidt': case 'venom': stats.flatEle += n; break;
      case 'eledmg': case 'fireB': case 'frostB': case 'ailment': case 'pen': stats.eleDmgPct += n; break;
      case 'precise': stats.critChancePct += n; break;
      case 'critdmg': case 'wounds': stats.critDmgPct += n; break;
      case 'deadly': stats.deadlyChancePct += n; break;
      case 'swift': case 'streak': case 'berserk': stats.fireRatePct += n; break;
      case 'pierce': stats.pierce += n; break;
      case 'bounce': stats.bounce += n; break;
      case 'heavy': case 'projsize': stats.edmgPct += Math.round(n * 0.5); break;
      case 'quick': case 'projrange': stats.projSpeedPct += n; break;
      case 'skilllvl': case 'droplvl': case 'sigdmg': case 'bossdmg': case 'opener': case 'pristine': stats.sigDmgPct += n; break;
      case 'sigcdr': case 'spellcdr': case 'sigcd': stats.sigCdrPct += n; break;
      case 'sigtier': case 'siglevel': case 'sigrank': stats.sigBonusTier += Math.max(1, Math.floor(n)); break;
      case 'execute': stats.executePct += n; break;
      case 'iron': stats.armorMitigationPct += n; break;
      case 'flatred': stats.flatDr += n; break;
      case 'sturdy': case 'res': case 'barrier': case 'mend': stats.maxHpBonus += n * 18; break;
      case 'vamp': case 'loh': stats.leechPct += n; break;
      case 'lok': stats.lifeOnKill += n * 8; break;
      case 'fleet': stats.moveSpeedPct += n; break;
      case 'cdr': case 'dashcdr': case 'iframe': case 'dodgeproc': stats.cdrPct += n; break;
      case 'dashcharge': stats.dashChargeMax = Math.min(3, stats.dashChargeMax + 1); break;
      case 'greedy': stats.magicFindPct += n; break;
      case 'goldfind': case 'pickup': case 'xp': stats.goldFindPct += n; break;
      case 'thorns': case 'aura': stats.thorns += n; break;
      case 'knockback': case 'stun': case 'slowhit': stats.flatDmg += 1; break;
      default: break;
    }
  };

  const SLOT_ORDER = ['neck', 'leftArm', 'rightArm'];
  const items = getAllEquippedList(equipped);
  const setCounts = {};
  const activeSpells = [];
  let maxSigStar = 0;

  for (let i = 0; i < items.length; i++) {
    const it = enforceItemTraitContract(items[i]);
    const iMult = calcStarMultiplier(it.stars || 0);
    const iSigStar = calcSignatureStarMultiplier(it.stars || 0);
    maxSigStar = Math.max(maxSigStar, iSigStar);
    if (it.rolledImplicit) applyStatKey(it.rolledImplicit.key, it.rolledImplicit.value, iMult);
    if (it.rolledTraits) for (const [k, v] of Object.entries(it.rolledTraits)) applyStatKey(k, v, iMult);
    if (it.set) setCounts[it.set] = (setCounts[it.set] || 0) + 1;
    if (it.specialSpell?.key) {
      const spSpec = resolveItemSpellExecutionSpec(it.specialSpell.key);
      const cdSec = parseInt(String(it.specialSpell.cooldown || '10'), 10) || 10;
      const exactSlot = (it === eq.neck || items[i] === eq.neck)
        ? 'neck'
        : (it === eq.leftArm || items[i] === eq.leftArm || items[i] === eq.weapon)
          ? 'leftArm'
          : (it === eq.rightArm || items[i] === eq.rightArm || items[i] === eq.shield)
            ? 'rightArm'
            : (DETERMINISTIC_EQUIP_ORDER[i] || it.slot || 'arm');
      const exactSlotIndex = SLOT_ORDER.indexOf(exactSlot) >= 0 ? SLOT_ORDER.indexOf(exactSlot) : Math.min(2, activeSpells.length);
      activeSpells.push({
        key: it.specialSpell.key,
        name: it.specialSpell.name,
        pattern: it.specialSpell.pattern || 'single',
        archetype: spSpec?.archetype || 'single',
        cooldownFrames: spSpec?.cooldownFrames || (cdSec * 60),
        itemId: it.id,
        itemName: it.name,
        element: spSpec?.element || it.element || 'physical',
        stars: Number(it.stars) || 0,
        sigStarMult: iSigStar,
        slot: exactSlot,
        slotIndex: exactSlotIndex,
      });
    }
  }
  stats.sigStarMult = maxSigStar;

  let heroForm = 'base';
  const activeSets = [];
  for (const [setKey, count] of Object.entries(setCounts)) {
    if (count < 2) continue;
    activeSets.push({ key: setKey, count, def: SETS_DEFINITION[setKey] });
    if (count >= 2) {
      if (setKey === 'MOONFANG' || setKey === 'TEMPEST' || setKey === 'STARWEAVER' || setKey === 'THUNDERBOLT') stats.projSpeedPct += 15;
      if (setKey === 'SUNFIRE' || setKey === 'FROSTBOUND') stats.eleDmgPct += 25;
      if (setKey === 'VENOM' || setKey === 'DRAGONLANCE') stats.pierce += 1;
      if (setKey === 'VOID') stats.maxHpBonus += 40;
      if (setKey === 'DEADEYE') stats.critChancePct += 15;
      if (setKey === 'AEGIS') stats.armorMitigationPct += 15;
      if (setKey === 'CROWN') { stats.magicFindPct += 10; stats.goldFindPct += 25; }
    }
    if (count >= 3) {
      if (SET_TO_HERO_FORM[setKey]) heroForm = SET_TO_HERO_FORM[setKey];
      if (setKey === 'MOONFANG') { stats.armorMitigationPct += 30; stats.projSpeedPct += 25; stats.pierce += 2; }
      if (setKey === 'SUNFIRE') { stats.eleDmgPct += 35; stats.sigDmgPct += 25; }
      if (setKey === 'FROSTBOUND') { stats.maxHpBonus += 45; stats.armorMitigationPct += 15; }
      // Strict Rule: Zero multishot on VENOM set — replaced with poison/pierce amplification
      if (setKey === 'VENOM') { stats.moveSpeedPct += 25; stats.eleDmgPct += 30; stats.pierce += 2; }
      if (setKey === 'TEMPEST') { stats.projSpeedPct += 20; stats.fireRatePct += 20; }
      if (setKey === 'VOID') { stats.armorMitigationPct += 10; stats.lifeOnKill += 14; }
      if (setKey === 'STARWEAVER') { stats.bounce += 1; stats.projSpeedPct += 25; stats.critDmgPct += 25; }
      if (setKey === 'STORMCALLER') { stats.eleDmgPct += 35; stats.sigDmgPct += 30; }
      if (setKey === 'DRAGONLANCE') { stats.pierce += 2; }
      if (setKey === 'THUNDERBOLT') { stats.projSpeedPct += 30; stats.fireRatePct += 15; }
      if (setKey === 'DEADEYE') { stats.pierce += 2; stats.critDmgPct += 35; stats.projSpeedPct += 20; }
      if (setKey === 'AEGIS') { stats.armorMitigationPct += 40; stats.maxHpBonus += 50; }
      if (setKey === 'CROWN') { stats.magicFindPct += 25; stats.goldFindPct += 50; stats.maxHpBonus += 40; }
    }
  }

  stats.multiShot = 1; // Strict guarantee: zero multishot outside active Kirby Drop Skills
  stats.critChancePct = Math.min(75, stats.critChancePct);
  stats.cdrPct = Math.min(50, stats.cdrPct);
  stats.sigCdrPct = Math.min(40, Math.max(0, stats.sigCdrPct));
  stats.sigBonusTier = Math.min(3, Math.max(0, Math.floor(stats.sigBonusTier)));
  stats.deadlyChancePct = Math.min(100, stats.deadlyChancePct);
  stats.armorMitigationPct = Math.min(75, stats.armorMitigationPct);

  return { stats, heroForm, activeSets, activeSpells };
}

export function applyVendorBuffsToStats(stats, vendorBuffs) {
  if (!stats || !vendorBuffs) return stats;
  stats.edmgPct = (stats.edmgPct || 0) + (Number(vendorBuffs.edmgPct) || 0);
  stats.eleDmgPct = (stats.eleDmgPct || 0) + (Number(vendorBuffs.eleDmgPct) || 0);
  stats.moveSpeedPct = (stats.moveSpeedPct || 0) + (Number(vendorBuffs.moveSpeedPct) || 0);
  stats.fireRatePct = (stats.fireRatePct || 0) + (Number(vendorBuffs.fireRatePct) || 0);
  stats.goldFindPct = (stats.goldFindPct || 0) + (Number(vendorBuffs.goldFindPct) || 0);
  stats.critChancePct = Math.min(75, (stats.critChancePct || 0) + (Number(vendorBuffs.critChancePct) || 0));
  stats.critDmgPct = (stats.critDmgPct || 0) + (Number(vendorBuffs.critDmgPct) || 0);
  stats.cdrPct = Math.min(50, (stats.cdrPct || 0) + (Number(vendorBuffs.cdrPct) || 0));
  stats.armorMitigationPct = Math.min(75, (stats.armorMitigationPct || 0) + (Number(vendorBuffs.armorMitigationPct) || 0));
  stats.chillResistPct = Math.min(75, (stats.chillResistPct || 0) + (Number(vendorBuffs.chillResistPct) || 0));
  // Dedicated Signature Spell vendor scaling with explicit diminishing returns & hard caps
  const rawVendorSigDmg = Math.max(0, Number(vendorBuffs.sigDmgPct) || 0);
  const effVendorSigDmg = rawVendorSigDmg <= 120
    ? rawVendorSigDmg
    : Math.min(200, Math.round(120 + (rawVendorSigDmg - 120) * 0.5));
  stats.sigDmgPct = (stats.sigDmgPct || 0) + effVendorSigDmg;
  stats.sigCdrPct = Math.min(40, (stats.sigCdrPct || 0) + Math.max(0, Number(vendorBuffs.sigCdrPct) || 0));
  stats.sigBonusTier = Math.min(3, (stats.sigBonusTier || 0) + Math.max(0, Math.floor(Number(vendorBuffs.sigBonusTier) || 0)));
  return stats;
}

export function applyLoadoutToPlayer(player, economy) {
  if (!player || !economy) return null;
  const resolved = computeLoadoutStats(economy.equipped);
  if (economy.vendorBuffs) {
    applyVendorBuffsToStats(resolved.stats, economy.vendorBuffs);
  }
  const oldMax = player.maxHp || 200;
  const hpBase = 200 + (resolved.stats.maxHpBonus || 0);
  const hpMult = 1 + Math.max(0, Number(economy.vendorBuffs?.maxHpPct) || 0) / 100;
  const newMax = Math.round(hpBase * hpMult);
  const ratio = oldMax > 0 ? player.hp / oldMax : 1;

  player.stats = resolved.stats;
  player.heroForm = resolved.heroForm;
  player.equipment = {
    leftHand: economy.equipped?.leftArm || economy.equipped?.weapon || null,
    rightHand: economy.equipped?.rightArm || economy.equipped?.shield || null,
    neck: economy.equipped?.neck || null,
  };
  player.maxHp = newMax;
  player.hp = Math.max(1, Math.min(newMax, Math.round(newMax * ratio)));
  return resolved;
}

export function getLootDropRatesForWave(wave = 1, magicFindPct = 0, isBoss = false) {
  const w = Math.max(1, Math.min(60, Number(wave) || 1));
  // Smooth Diablo-style progression from Wave 1 (low early Unique/Set/Mythic) to Wave 30+
  const prog = Math.min(1, Math.max(0, (w - 1) / 29));
  const mfMult = 1 + Math.max(0, Math.min(200, Number(magicFindPct) || 0)) / 100;

  const mythicChance = Math.min(isBoss ? 0.12 : 0.025, ((isBoss ? 0.005 : 0.001) + prog * (isBoss ? 0.025 : 0.005)) * mfMult);
  const setChance = Math.min(isBoss ? 0.22 : 0.05, ((isBoss ? 0.02 : 0.004) + prog * (isBoss ? 0.055 : 0.012)) * mfMult);
  const uniqueChance = Math.min(isBoss ? 0.35 : 0.10, ((isBoss ? 0.06 : 0.012) + prog * (isBoss ? 0.13 : 0.028)) * mfMult);
  const rareChance = isBoss ? Math.max(0.25, 0.42 - prog * 0.04) : Math.min(0.32, 0.18 + prog * 0.10);
  const magicChance = Math.max(0, 1 - (mythicChance + setChance + uniqueChance + rareChance));
  return { mythicChance, setChance, uniqueChance, rareChance, magicChance };
}

const _REGISTERED_MOD_ITEMS = new Map();

export function registerModItems(items = [], modId = 'custom_mod') {
  if (!Array.isArray(items)) return 0;
  let count = 0;
  for (let i = 0; i < items.length; i++) {
    const raw = items[i];
    if (!raw || typeof raw !== 'object') continue;
    const id = String(raw.id || `mod_item_${modId}_${i}`);
    _REGISTERED_MOD_ITEMS.set(id, {
      ...JSON.parse(JSON.stringify(raw)),
      id,
      modId: String(modId || 'custom_mod'),
      name: String(raw.name || id),
      rarity: ['Magic', 'Rare', 'Unique', 'Set', 'Mythic'].includes(raw.rarity) ? raw.rarity : 'Unique',
      type: String(raw.type || 'Sword'),
      slot: raw.slot || (raw.type === 'Charm' ? 'neck' : 'weapon'),
      isModItem: true,
    });
    count++;
  }
  return count;
}

export function clearModItems(modId = null) {
  if (!modId) {
    _REGISTERED_MOD_ITEMS.clear();
    return;
  }
  for (const [k, v] of _REGISTERED_MOD_ITEMS.entries()) {
    if (v.modId === modId) _REGISTERED_MOD_ITEMS.delete(k);
  }
}

export function getRegisteredModItems() {
  return Array.from(_REGISTERED_MOD_ITEMS.values());
}

export function rollLootDropForWave(wave = 1, magicFindPct = 0, isBoss = false, rng = Math.random) {
  // W07: When custom mod items are mounted, blend them into wave & boss loot tables cleanly
  if (_REGISTERED_MOD_ITEMS.size > 0 && rng() < (isBoss ? 0.28 : 0.14)) {
    const modPool = Array.from(_REGISTERED_MOD_ITEMS.values());
    const tpl = modPool[Math.floor(rng() * modPool.length)];
    const rolledMod = enforceItemTraitContract(rollItemStats(tpl, rng));
    const starRoll = rng();
    const stars = isBoss && starRoll < 0.25 ? 1 : 0;
    return applyStarUpgrade({ ...rolledMod, isModItem: true, modId: tpl.modId }, stars);
  }

  const { mythicChance, setChance, uniqueChance, rareChance } = getLootDropRatesForWave(wave, magicFindPct, isBoss);

  const r = rng();
  let targetRarity = 'Magic';
  if (r < mythicChance) targetRarity = 'Mythic';
  else if (r < mythicChance + setChance) targetRarity = 'Set';
  else if (r < mythicChance + setChance + uniqueChance) targetRarity = 'Unique';
  else if (r < mythicChance + setChance + uniqueChance + rareChance) targetRarity = 'Rare';

  let item;
  if (targetRarity === 'Magic' || targetRarity === 'Rare') {
    item = rollRandomD2Item(targetRarity, {}, rng);
  } else {
    const pool = MASTER_233_ITEMS_CATALOG.filter((it) => it.rarity === targetRarity);
    if (pool.length === 0) item = rollRandomD2Item('Rare', {}, rng);
    else {
      const tpl = pool[Math.floor(rng() * pool.length)];
      item = enforceItemTraitContract(rollItemStats(tpl, rng));
    }
  }
  const starRoll = rng();
  const stars = isBoss && starRoll < 0.22 ? (wave >= 20 ? 2 : 1) : (starRoll < 0.05 ? 1 : 0);
  return applyStarUpgrade(item, stars);
}

export function resolveTargetEquipSlot(equipped, item, preferredSlot = 'auto') {
  if (!item) return null;
  if (item.type === 'Charm' || item.slot === 'neck') {
    return (preferredSlot === 'leftArm' || preferredSlot === 'rightArm') ? null : 'neck';
  }
  if (preferredSlot === 'neck') return null;
  if (preferredSlot === 'leftArm' || preferredSlot === 'rightArm') return preferredSlot;
  if (preferredSlot === 0) return 'leftArm';
  if (preferredSlot === 1) return 'rightArm';

  const eq = equipped || {};
  if (item.type === 'Shield') {
    if (eq.rightArm?.type === 'Shield') return 'rightArm';
    if (eq.leftArm?.type === 'Shield') return 'leftArm';
    if (!eq.rightArm) return 'rightArm';
    if (!eq.leftArm) return 'leftArm';
    return 'rightArm';
  }
  if (!eq.leftArm) return 'leftArm';
  if (!eq.rightArm) return 'rightArm';
  if (isWeaponItem(eq.leftArm)) return 'leftArm';
  if (isWeaponItem(eq.rightArm)) return 'rightArm';
  return 'leftArm';
}

function readEconomyEquippedSlots(economy) {
  const eq = economy?.equipped;
  if (!eq) return null;
  if ('neck' in eq || 'leftArm' in eq || 'rightArm' in eq) return eq;
  return {
    neck: Array.isArray(eq.charms) ? (eq.charms[0] || null) : null,
    leftArm: eq.weapon || null,
    rightArm: eq.shield || null,
  };
}

function normalizeEconomyEquippedSlots(economy) {
  const eq = economy?.equipped;
  if (!eq) return null;
  if (!('neck' in eq) && ('weapon' in eq || 'shield' in eq || 'charms' in eq)) {
    eq.leftArm = eq.weapon || null;
    eq.rightArm = eq.shield || null;
    eq.neck = Array.isArray(eq.charms) ? (eq.charms[0] || null) : null;
    delete eq.weapon;
    delete eq.shield;
    delete eq.charms;
  }
  return eq;
}

/**
 * Atomic drag-and-drop inventory transaction across Backpack and Canonical Equipment Slots
 * (`neck`, `leftArm`, `rightArm`). Guarantees zero partial mutation, zero duplication,
 * zero item deletion, and full preservation of instanceId, stars, rolledAffixes, and set data.
 */
export function moveOrSwapInventoryItem(economy, from, to) {
  if (!economy || !from || !to) return { ok: false, reason: 'INVALID_ARGS', action: 'none' };
  const readEq = readEconomyEquippedSlots(economy);
  const bp = Array.isArray(economy.backpack) ? economy.backpack : [];
  const maxBp = Number(economy.maxBackpack) || 24;
  if (!readEq) return { ok: false, reason: 'INVALID_EQUIPPED', action: 'none' };

  // 1. Backpack -> Equipped
  if (from.zone === 'backpack' && to.zone === 'equipped') {
    const idx = Number(from.index);
    if (!Number.isInteger(idx) || idx < 0 || idx >= bp.length) {
      return { ok: false, reason: 'INVALID_SOURCE', action: 'none' };
    }
    const item = bp[idx];
    const slot = to.slot;
    if (!item || !CANONICAL_EQUIP_SLOTS.includes(slot)) {
      return { ok: false, reason: 'INVALID_TARGET', action: 'none' };
    }
    if (!isItemCompatibleWithSlot(item, slot)) {
      return { ok: false, reason: 'INCOMPATIBLE_SLOT', action: 'none', slot };
    }
    const eq = normalizeEconomyEquippedSlots(economy);
    ensureItemInstanceId(item);
    const displaced = eq[slot] || null;
    if (displaced) {
      ensureItemInstanceId(displaced);
      eq[slot] = item;
      bp[idx] = displaced;
      return { ok: true, action: 'swap_backpack_equipped', slot, item, displaced };
    }
    eq[slot] = item;
    bp.splice(idx, 1);
    return { ok: true, action: 'equip', slot, item, displaced: null };
  }

  // 2. Equipped -> Equipped (e.g. Left Arm <-> Right Arm)
  if (from.zone === 'equipped' && to.zone === 'equipped') {
    const srcSlot = from.slot;
    const dstSlot = to.slot;
    if (!CANONICAL_EQUIP_SLOTS.includes(srcSlot) || !CANONICAL_EQUIP_SLOTS.includes(dstSlot)) {
      return { ok: false, reason: 'INVALID_SLOT', action: 'none' };
    }
    if (srcSlot === dstSlot) return { ok: true, action: 'noop', slot: dstSlot };
    const srcItem = readEq[srcSlot] || null;
    const dstItem = readEq[dstSlot] || null;
    if (!srcItem) return { ok: false, reason: 'EMPTY_SOURCE', action: 'none' };
    if (!isItemCompatibleWithSlot(srcItem, dstSlot)) {
      return { ok: false, reason: 'INCOMPATIBLE_SLOT', action: 'none', slot: dstSlot };
    }
    if (dstItem && !isItemCompatibleWithSlot(dstItem, srcSlot)) {
      return { ok: false, reason: 'INCOMPATIBLE_SLOT', action: 'none', slot: srcSlot };
    }
    const eq = normalizeEconomyEquippedSlots(economy);
    ensureItemInstanceId(srcItem);
    if (dstItem) ensureItemInstanceId(dstItem);
    eq[dstSlot] = srcItem;
    eq[srcSlot] = dstItem;
    return { ok: true, action: dstItem ? 'swap_equipped' : 'move_equipped', fromSlot: srcSlot, toSlot: dstSlot, item: srcItem, displaced: dstItem };
  }

  // 3. Equipped -> Backpack (unequip to free slot OR direct swap with compatible backpack tile)
  if (from.zone === 'equipped' && to.zone === 'backpack') {
    const srcSlot = from.slot;
    if (!CANONICAL_EQUIP_SLOTS.includes(srcSlot)) {
      return { ok: false, reason: 'INVALID_SLOT', action: 'none' };
    }
    const srcItem = readEq[srcSlot] || null;
    if (!srcItem) return { ok: false, reason: 'EMPTY_SOURCE', action: 'none' };

    if (Number.isInteger(to.index) && to.index >= 0 && to.index < bp.length) {
      const targetBpItem = bp[to.index];
      if (targetBpItem && !isItemCompatibleWithSlot(targetBpItem, srcSlot)) {
        return { ok: false, reason: 'INCOMPATIBLE_SLOT', action: 'none', slot: srcSlot };
      }
      if (targetBpItem) {
        const eq = normalizeEconomyEquippedSlots(economy);
        ensureItemInstanceId(srcItem);
        ensureItemInstanceId(targetBpItem);
        eq[srcSlot] = targetBpItem;
        bp[to.index] = srcItem;
        return { ok: true, action: 'swap_equipped_backpack', slot: srcSlot, item: targetBpItem, displaced: srcItem };
      }
    }

    if (bp.length >= maxBp) {
      return { ok: false, reason: 'BACKPACK_FULL', action: 'none', slot: srcSlot };
    }
    const eq = normalizeEconomyEquippedSlots(economy);
    ensureItemInstanceId(srcItem);
    eq[srcSlot] = null;
    bp.push(srcItem);
    return { ok: true, action: 'unequip', slot: srcSlot, item: srcItem, displaced: null };
  }

  // 4. Backpack -> Backpack reorder/swap
  if (from.zone === 'backpack' && to.zone === 'backpack') {
    const srcIdx = Number(from.index);
    const dstIdx = Number(to.index);
    if (!Number.isInteger(srcIdx) || !Number.isInteger(dstIdx) || srcIdx < 0 || dstIdx < 0 || srcIdx >= bp.length || dstIdx >= bp.length) {
      return { ok: false, reason: 'INVALID_INDEX', action: 'none' };
    }
    if (srcIdx === dstIdx) return { ok: true, action: 'noop' };
    const tmp = bp[srcIdx];
    bp[srcIdx] = bp[dstIdx];
    bp[dstIdx] = tmp;
    return { ok: true, action: 'reorder_backpack', fromIndex: srcIdx, toIndex: dstIdx };
  }

  return { ok: false, reason: 'UNSUPPORTED_TRANSFER', action: 'none' };
}

export function equipItemFromEconomy(economy, item, targetSlot = 'auto') {
  if (!economy || !item) return { ok: false, displaced: null, slot: null };
  const eq = normalizeEconomyEquippedSlots(economy);
  ensureItemInstanceId(item);

  const slot = resolveTargetEquipSlot(eq, item, targetSlot);
  if (!slot) return { ok: false, displaced: null, slot: null, reason: 'INCOMPATIBLE_SLOT' };

  const bpIdx = economy.backpack.findIndex((b) => b === item || (b.instanceId && b.instanceId === item.instanceId) || (b.id === item.id && b.rolledAt === item.rolledAt));
  if (bpIdx >= 0) {
    const res = moveOrSwapInventoryItem(economy, { zone: 'backpack', index: bpIdx }, { zone: 'equipped', slot });
    return { ok: res.ok, displaced: res.displaced || null, slot };
  }

  const displaced = eq[slot] || null;
  eq[slot] = item;
  if (displaced && economy.backpack.length < economy.maxBackpack) economy.backpack.push(displaced);
  return { ok: true, displaced, slot };
}

export function sellItemForGold(economy, item) {
  if (!economy || !item) return 0;
  const gold = item.goldValue || calcGoldValue(item.rarity || 'Magic', item.rollQualityPct || 50, item.rolledAffixes?.length || 2);
  economy.gold += gold;
  const bpIdx = economy.backpack.findIndex((b) => b === item || (b.id === item.id && b.rolledAt === item.rolledAt));
  if (bpIdx >= 0) economy.backpack.splice(bpIdx, 1);
  return gold;
}

export function sellFilteredBackpackItems(economy, keepRarities = ['Unique', 'Set', 'Mythic']) {
  let earned = 0;
  let soldCount = 0;
  const kept = [];
  for (let i = 0; i < economy.backpack.length; i++) {
    const it = economy.backpack[i];
    if (keepRarities.includes(it.rarity)) kept.push(it);
    else { earned += it.goldValue || 65; soldCount++; }
  }
  economy.backpack = kept;
  economy.gold += earned;
  return { soldCount, earned };
}

export function gambleMysteryItem(economy, kind = 'Weapon', wave = 1, magicFindPct = 0, rng = Math.random) {
  const cost = kind === 'Charm' ? 220 : 280;
  if (economy.gold < cost) return { ok: false, reason: 'Insufficient Gold' };
  economy.gold -= cost;

  const { mythicChance, setChance, uniqueChance, rareChance } = getLootDropRatesForWave(wave, magicFindPct, false);
  const r = rng();
  let targetRarity = 'Magic';
  if (r < mythicChance) targetRarity = 'Mythic';
  else if (r < mythicChance + setChance) targetRarity = 'Set';
  else if (r < mythicChance + setChance + uniqueChance) targetRarity = 'Unique';
  else if (r < mythicChance + setChance + uniqueChance + rareChance) targetRarity = 'Rare';

  const weaponTypes = ['Dagger', 'Sword', 'Axe', 'Mace', 'Spear', 'Bow', 'Crossbow', 'Javelin', 'Wand', 'Staff'];
  const pickRandomType = () => (kind === 'Shield' ? 'Shield' : kind === 'Charm' ? 'Charm' : weaponTypes[Math.floor(rng() * weaponTypes.length) % weaponTypes.length]);
  const matchesKind = (it) => (kind === 'Shield' ? it.type === 'Shield' : kind === 'Charm' ? it.type === 'Charm' : isWeaponItem(it));

  let item;
  if (targetRarity === 'Magic' || targetRarity === 'Rare') {
    item = rollRandomD2Item(targetRarity, { type: pickRandomType() }, rng);
  } else {
    const pool = MASTER_233_ITEMS_CATALOG.filter((it) => it.rarity === targetRarity && matchesKind(it));
    if (pool.length > 0) {
      item = rollItemStats(pool[Math.floor(rng() * pool.length) % pool.length], rng);
    } else {
      item = rollRandomD2Item('Rare', { type: pickRandomType() }, rng);
    }
  }

  applyStarUpgrade(item, rng() < 0.05 ? 1 : 0);
  if (economy.backpack.length < economy.maxBackpack) economy.backpack.push(item);
  return { ok: true, item, cost };
}

export function applyGemVendorPurchase(economy, offer, context = {}) {
  if (!economy || !offer) return { ok: false, reason: 'INVALID_ARGS' };
  const cost = Number(offer.priceGold) || 0;
  if (offer.purchased) return { ok: false, reason: 'ALREADY_OWNED' };
  if (economy.gold < cost) return { ok: false, reason: `Need ${cost} Gold` };
  economy.gold -= cost;
  offer.purchased = true;
  if (!economy.vendorBuffs) economy.vendorBuffs = createDefaultVendorBuffs();
  const b = economy.vendorBuffs;
  b.purchases = (b.purchases || 0) + 1;

  const aid = offer.archetypeId || offer.id;
  let message = `${offer.name} applied.`;
  switch (aid) {
    case 'ruby_edge':
      b.edmgPct += 8;
      message = 'Applied +8% Attack Damage for this run.';
      break;
    case 'sapphire_ward':
      b.maxHpPct += 10;
      b.chillResistPct += 20;
      message = 'Applied +10% Max HP & +20% Chill Resist.';
      break;
    case 'emerald_stride':
      b.moveSpeedPct += 6;
      b.fireRatePct += 6;
      message = 'Applied +6% Move & Attack Speed.';
      break;
    case 'topaz_fortune':
      b.goldFindPct += 12;
      b.critChancePct += 12;
      message = 'Applied +12% Gold Find & +12% Crit Chance.';
      break;
    case 'amethyst_cdr':
      b.cdrPct += 10;
      b.sigCdrPct = Math.min(40, (b.sigCdrPct || 0) + 8);
      message = 'Applied +10% Dash CDR & +8% Signature CDR (Cap 40%).';
      break;
    case 'diamond_aegis':
      b.armorMitigationPct += 6;
      message = 'Applied +6% Armor Mitigation.';
      break;
    case 'obsidian_bastion':
      b.armorMitigationPct += 8;
      b.critDmgPct = (b.critDmgPct || 0) + 10;
      message = 'Applied +8% Armor Mitigation & +10% Crit Damage.';
      break;
    case 'citrine_elixir': {
      const p = context.player;
      if (p) {
        const maxC = p.maxPotionCharges || 3;
        const before = p.potionCharges || 0;
        p.potionCharges = Math.min(maxC, before + 2);
        if (before >= maxC) {
          p.maxPotionCharges = Math.min(6, maxC + 1);
          p.potionCharges = p.maxPotionCharges;
          message = `Potions full — expanded capacity to ${p.maxPotionCharges}!`;
        } else {
          message = `Refilled potions (${before} → ${p.potionCharges}/${maxC}).`;
        }
      } else {
        b.maxHpPct += 5;
        message = 'Applied +5% Vitality Potion Reserve.';
      }
      break;
    }
    case 'opal_socket': {
      const target = context.upgradeTarget || economy.equipped?.leftArm || economy.equipped?.rightArm || economy.equipped?.neck || economy.backpack?.[0] || null;
      if (target) {
        const nextStars = Math.min(2, (target.stars || 0) + 1);
        applyStarUpgrade(target, nextStars);
        message = `Upgraded ${target.name} to ★${nextStars}!`;
      } else {
        b.edmgPct += 6;
        message = 'No item found — granted +6% Attack Damage instead.';
      }
      break;
    }
    case 'amber_oath':
      b.eleDmgPct += 5;
      b.sigDmgPct = Math.min(240, (b.sigDmgPct || 0) + 12);
      message = 'Applied +5% Elemental & +12% Signature Spell Damage.';
      break;
    case 'sig_runestone':
      b.sigDmgPct = Math.min(240, (b.sigDmgPct || 0) + 15);
      message = 'Applied +15% Signature Spell Damage (diminishing returns above +120%).';
      break;
    case 'sig_hourglass':
      b.sigCdrPct = Math.min(40, (b.sigCdrPct || 0) + 10);
      message = `Applied +10% Signature CDR (now ${b.sigCdrPct}% / 40% cap).`;
      break;
    case 'sig_catalyst':
      b.sigBonusTier = Math.min(3, (b.sigBonusTier || 0) + 1);
      message = `Applied +1 Signature Bonus Tier (now Tier +${b.sigBonusTier} / +3 cap).`;
      break;
    default:
      break;
  }
  return { ok: true, cost, message, offer };
}

export function compareCandidateWithEquipped(economy, candidate, preferredSlot = 'auto') {
  if (!economy || !candidate) {
    return {
      current: null,
      targetSlot: null,
      compatible: false,
      compatibleSlots: [],
      deltas: [],
      setChanges: [],
      spellChange: null,
      traitChanges: { gained: [], lost: [] },
    };
  }
  const baseEq = {
    neck: economy.equipped?.neck || null,
    leftArm: economy.equipped?.leftArm || economy.equipped?.weapon || null,
    rightArm: economy.equipped?.rightArm || economy.equipped?.shield || null,
  };
  const compatibleSlots = getItemCompatibleSlots(candidate);
  const targetSlot = resolveTargetEquipSlot(baseEq, candidate, preferredSlot);
  const compatible = Boolean(targetSlot && isItemCompatibleWithSlot(candidate, targetSlot));
  const current = targetSlot ? (baseEq[targetSlot] || null) : null;

  const curResolved = computeLoadoutStats(baseEq);
  const simEq = { ...baseEq };
  if (compatible && targetSlot) simEq[targetSlot] = candidate;
  const nextResolved = computeLoadoutStats(simEq);

  const curStats = curResolved.stats;
  const nextStats = nextResolved.stats;
  const metrics = [
    ['Base Dmg Max', curStats.baseDmgMax, nextStats.baseDmgMax, ''],
    ['Base Dmg Min', curStats.baseDmgMin, nextStats.baseDmgMin, ''],
    ['EDmg%', curStats.edmgPct, nextStats.edmgPct, '%'],
    ['Fire Rate', curStats.fireRatePct, nextStats.fireRatePct, '%'],
    ['Crit%', curStats.critChancePct, nextStats.critChancePct, '%'],
    ['Crit Dmg%', curStats.critDmgPct, nextStats.critDmgPct, '%'],
    ['Deadly%', curStats.deadlyChancePct, nextStats.deadlyChancePct, '%'],
    ['Armor%', curStats.armorMitigationPct, nextStats.armorMitigationPct, '%'],
    ['Max HP', curStats.maxHpBonus, nextStats.maxHpBonus, ''],
    ['CDR%', curStats.cdrPct, nextStats.cdrPct, '%'],
    ['Sig Dmg%', curStats.sigDmgPct || 0, nextStats.sigDmgPct || 0, '%'],
    ['Sig CDR%', curStats.sigCdrPct || 0, nextStats.sigCdrPct || 0, '%'],
    ['Sig Tier', curStats.sigBonusTier || 0, nextStats.sigBonusTier || 0, ''],
    ['Move Spd%', curStats.moveSpeedPct, nextStats.moveSpeedPct, '%'],
    ['Life Leech%', curStats.leechPct, nextStats.leechPct, '%'],
    ['Fire Res%', curStats.res?.fire || 0, nextStats.res?.fire || 0, '%'],
    ['Ice Res%', curStats.res?.ice || 0, nextStats.res?.ice || 0, '%'],
    ['Lit Res%', curStats.res?.lightning || 0, nextStats.res?.lightning || 0, '%'],
    ['Psn Res%', curStats.res?.poison || 0, nextStats.res?.poison || 0, '%'],
    ['Void Res%', curStats.res?.void || 0, nextStats.res?.void || 0, '%'],
    ['Magic Find', curStats.magicFindPct, nextStats.magicFindPct, ''],
    ['Gold Find%', curStats.goldFindPct, nextStats.goldFindPct, '%'],
  ];

  const deltas = [];
  for (let i = 0; i < metrics.length; i++) {
    const [label, a, b, unit] = metrics[i];
    const diff = Math.round(((Number(b) || 0) - (Number(a) || 0)) * 10) / 10;
    if (Math.abs(diff) > 0.01) {
      deltas.push({ label, from: Number(a) || 0, to: Number(b) || 0, diff, unit, positive: diff > 0 });
    }
  }

  // Real set piece count & threshold transitions
  const countSets = (eqObj) => {
    const m = {};
    for (const s of CANONICAL_EQUIP_SLOTS) {
      const k = eqObj[s]?.set;
      if (k) m[k] = (m[k] || 0) + 1;
    }
    return m;
  };
  const beforeSets = countSets(baseEq);
  const afterSets = countSets(simEq);
  const allSetKeys = new Set([...Object.keys(beforeSets), ...Object.keys(afterSets)]);
  const setChanges = [];
  for (const sk of allSetKeys) {
    const fromCount = beforeSets[sk] || 0;
    const toCount = afterSets[sk] || 0;
    if (fromCount !== toCount) {
      const sDef = SETS_DEFINITION[sk] || null;
      const activated = [];
      const deactivated = [];
      if (fromCount < 2 && toCount >= 2) activated.push('2pc');
      if (fromCount < 3 && toCount >= 3) activated.push('3pc');
      if (fromCount >= 2 && toCount < 2) deactivated.push('2pc');
      if (fromCount >= 3 && toCount < 3) deactivated.push('3pc');
      setChanges.push({
        setKey: sk,
        setName: sDef?.name || sk,
        fromCount,
        toCount,
        activated,
        deactivated,
      });
    }
  }

  const curSpell = current ? getCanonicalSpellInfo(current) : null;
  const nextSpell = getCanonicalSpellInfo(candidate);
  const spellChange = (curSpell?.name !== nextSpell?.name)
    ? { from: curSpell?.present ? curSpell.name : null, to: nextSpell?.present ? nextSpell.name : null }
    : null;

  const curTraits = new Set((current?.traits || []).map((t) => (typeof t === 'string' ? t : t?.label || t?.name || '')).filter(Boolean));
  const nextTraits = new Set((candidate?.traits || []).map((t) => (typeof t === 'string' ? t : t?.label || t?.name || '')).filter(Boolean));
  const traitChanges = {
    gained: [...nextTraits].filter((t) => !curTraits.has(t)),
    lost: [...curTraits].filter((t) => !nextTraits.has(t)),
  };

  return {
    current,
    targetSlot,
    slotLabel: targetSlot ? EQUIP_SLOT_LABELS[targetSlot] : null,
    compatible,
    compatibleSlots,
    deltas,
    setChanges,
    spellChange,
    traitChanges,
  };
}

/**
 * Diablo II-style Light Radius stat computation.
 * Base hero radius scales with equipped torches/helmets/weapons/charms,
 * tying directly into `ascii_light_solver.mjs` visibility on deeper floors.
 */
export function computeLightRadiusStat(equipped = null, floorDepth = 1) {
  let bonus = 0;
  const list = equipped ? getAllEquippedList(equipped) : [];
  for (let i = 0; i < list.length; i++) {
    const it = list[i];
    if (!it) continue;
    if (Number.isFinite(Number(it.lightRadius))) bonus += Number(it.lightRadius);
    if (it.rarity === 'Mythic') bonus += 24;
    else if (it.rarity === 'Unique' || it.rarity === 'Set') bonus += 14;
    else if (it.rarity === 'Rare') bonus += 6;
    if (it.element && it.element !== 'physical') bonus += 8;
  }
  const depthDimPct = Math.min(0.45, Math.max(0, (floorDepth - 1) * 0.035));
  const baseRadius = 215 + Math.min(180, bonus);
  return {
    rawBonus: bonus,
    ambientDimFactor: Number((1 - depthDimPct).toFixed(3)),
    effectiveRadiusPx: Math.round(baseRadius * (1 - depthDimPct * 0.35)),
  };
}

/**
 * Deterministic Diablo II-style Treasure Class drop cascade.
 * Walks weighted sub-TC tiers using a caller-supplied seeded RNG (`rng()`) so
 * loot outcomes remain 100% reproducible for replays and lockstep tests.
 */
export function resolveTreasureClassDrop(tcName = 'TC_BOSS_ACT1', wave = 1, magicFindPct = 0, rng = Math.random) {
  const isBoss = tcName.includes('BOSS') || tcName.includes('UBER');
  const roll = rng();
  const nodropChance = isBoss ? 0 : Math.max(0.05, 0.35 - Math.min(0.25, wave * 0.01));
  if (roll < nodropChance) return { tcName, dropped: false, tier: 'NoDrop', item: null };
  const tierRoll = rng();
  const tier = isBoss
    ? (tierRoll < 0.30 ? 'TC_MYTHIC_SIG' : tierRoll < 0.72 ? 'TC_SET_UNIQUE' : 'TC_RARE_CRAFT')
    : (tierRoll < 0.08 ? 'TC_SET_UNIQUE' : tierRoll < 0.42 ? 'TC_RARE_CRAFT' : 'TC_MAGIC_BASE');
  const item = rollLootDropForWave(wave, magicFindPct, isBoss, rng);
  return { tcName, dropped: Boolean(item), tier, item };
}
