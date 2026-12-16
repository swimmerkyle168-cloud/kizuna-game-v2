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
} from '../../kizuna-2-handoff/scripts/lib/kizuna_items_db_233.mjs';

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
  const item = rollItemStats(tpl, rng);
  const stars = wave >= 25 ? 2 : wave >= 10 ? 1 : (rng() < 0.35 ? 1 : 0);
  return applyStarUpgrade(item, stars);
}

export function createStarterEconomy(rng = Math.random) {
  const starterBlade = rollItemStats({
    id: 'starter_citadel_blade', name: 'Initiate Citadel Blade', rarity: 'Magic',
    type: 'Sword', slot: 'hand', element: 'physical', set: null,
    traits: ['edmg', 'fleet'], prefixes: ['edmg'], suffixes: ['fleet'], specialSpell: null,
    lore: 'Standard-issue blade issued at the Outer Courtyard gate.',
  }, rng);

  const starterBuckler = rollItemStats({
    id: 'starter_iron_ward', name: 'Sturdy Iron Shield', rarity: 'Magic',
    type: 'Shield', slot: 'hand', element: 'physical', set: null,
    traits: ['iron', 'sturdy'], prefixes: ['iron'], suffixes: ['sturdy'], specialSpell: null,
    lore: 'Battered steel shield etched with Citadel wards.',
  }, rng);

  return {
    gold: 180,
    equipped: { neck: null, leftArm: starterBlade, rightArm: starterBuckler },
    backpack: [],
    maxBackpack: 24,
    lootFilterMode: 'all',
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
    : (shields.length > 0 ? { type: 'Shield', dmgMin: 5, dmgMax: 8, baseFrames: 26 } : BASE_TYPES_TABLE.Sword);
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

  const stats = {
    baseDmgMin,
    baseDmgMax,
    baseFrames,
    weaponType: wBase.type,
    offhandWeaponType: offhandWeapon ? offhandWeapon.type : null,
    dualWield: Boolean(offhandWeapon),
    element: primaryWeapon?.element || 'physical',
    edmgPct: 0, flatDmg: 0, flatEle: 0, eleDmgPct: 0, fireRatePct: 0, projSpeedPct: 0,
    critChancePct: 8, critDmgPct: 100, deadlyChancePct: 0, cdrPct: 0, armorMitigationPct: 0,
    flatDr: 0, moveSpeedPct: 0, maxHpBonus: 0, pierce: 0, bounce: 0, multiShot: 1,
    lifeOnKill: 0, leechPct: 0, thorns: 0, magicFindPct: 0, goldFindPct: 0, sigDmgPct: 0, executePct: 0, dashChargeMax: 1,
    starMult: wStarMult,
    sigStarMult: calcSignatureStarMultiplier(primaryWeapon?.stars || 0),
  };

  const applyStatKey = (key, val, itemMult = 1) => {
    if (BANNED_EQUIPMENT_AFFIX_KEYS.includes(key)) return;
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
      case 'graze': stats.cdrPct += Math.round(n * 0.5); break;
      case 'knockback': case 'stun': case 'slowhit': stats.flatDmg += 1; break;
      default: break;
    }
  };

  const items = getAllEquippedList(equipped);
  const setCounts = {};
  const activeSpells = [];
  let maxSigStar = 0;

  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    const iMult = calcStarMultiplier(it.stars || 0);
    maxSigStar = Math.max(maxSigStar, calcSignatureStarMultiplier(it.stars || 0));
    if (it.rolledImplicit) applyStatKey(it.rolledImplicit.key, it.rolledImplicit.value, iMult);
    if (it.rolledTraits) for (const [k, v] of Object.entries(it.rolledTraits)) applyStatKey(k, v, iMult);
    if (it.set) setCounts[it.set] = (setCounts[it.set] || 0) + 1;
    if (it.specialSpell?.key) {
      const cdSec = parseInt(String(it.specialSpell.cooldown || '10'), 10) || 10;
      activeSpells.push({ key: it.specialSpell.key, name: it.specialSpell.name, pattern: it.specialSpell.pattern || 'single', cooldownFrames: cdSec * 60 });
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
  stats.deadlyChancePct = Math.min(100, stats.deadlyChancePct);
  stats.armorMitigationPct = Math.min(75, stats.armorMitigationPct);

  return { stats, heroForm, activeSets, activeSpells };
}

export function applyLoadoutToPlayer(player, economy) {
  if (!player || !economy) return null;
  const resolved = computeLoadoutStats(economy.equipped);
  const oldMax = player.maxHp || 200;
  const newMax = 200 + (resolved.stats.maxHpBonus || 0);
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

export function rollLootDropForWave(wave = 1, magicFindPct = 0, isBoss = false, rng = Math.random) {
  const mfMult = 1 + Math.max(0, magicFindPct) / 100;
  const waveBonus = Math.min(0.18, wave * 0.005);

  const mythicChance = (isBoss ? 0.08 : 0.015) * mfMult + waveBonus * 0.25;
  const setChance = (isBoss ? 0.16 : 0.04) * mfMult + waveBonus * 0.4;
  const uniqueChance = (isBoss ? 0.34 : 0.10) * mfMult + waveBonus * 0.5;
  const rareChance = isBoss ? 0.32 : 0.36;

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
      item = rollItemStats(tpl, rng);
    }
  }
  const starRoll = rng();
  const stars = isBoss && starRoll < 0.3 ? (wave >= 20 ? 2 : 1) : (starRoll < 0.08 ? 1 : 0);
  return applyStarUpgrade(item, stars);
}

export function resolveTargetEquipSlot(equipped, item, preferredSlot = 'auto') {
  if (!item) return null;
  if (item.type === 'Charm' || item.slot === 'neck') return 'neck';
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

export function equipItemFromEconomy(economy, item, targetSlot = 'auto') {
  if (!economy || !item) return { ok: false, displaced: null, slot: null };
  const eq = economy.equipped;
  if (!('neck' in eq) && ('weapon' in eq || 'shield' in eq || 'charms' in eq)) {
    eq.leftArm = eq.weapon || null;
    eq.rightArm = eq.shield || null;
    eq.neck = Array.isArray(eq.charms) ? (eq.charms[0] || null) : null;
    delete eq.weapon;
    delete eq.shield;
    delete eq.charms;
  }

  const slot = resolveTargetEquipSlot(eq, item, targetSlot);
  if (!slot) return { ok: false, displaced: null, slot: null };

  const displaced = eq[slot] || null;
  eq[slot] = item;

  const bpIdx = economy.backpack.findIndex((b) => b === item || (b.id === item.id && b.rolledAt === item.rolledAt));
  if (bpIdx >= 0) economy.backpack.splice(bpIdx, 1);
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

  let item = rollLootDropForWave(wave + 4, magicFindPct + 40, true, rng);
  if (kind === 'Shield' && item.type !== 'Shield') {
    const shields = MASTER_233_ITEMS_CATALOG.filter((it) => it.type === 'Shield');
    item = rng() < 0.45 && shields.length ? rollItemStats(shields[Math.floor(rng() * shields.length)], rng) : rollRandomD2Item(rng() < 0.65 ? 'Rare' : 'Magic', { type: 'Shield' }, rng);
  } else if (kind === 'Charm' && item.type !== 'Charm') {
    const charms = MASTER_233_ITEMS_CATALOG.filter((it) => it.type === 'Charm');
    item = rng() < 0.45 && charms.length ? rollItemStats(charms[Math.floor(rng() * charms.length)], rng) : rollRandomD2Item(rng() < 0.65 ? 'Rare' : 'Magic', { type: 'Charm' }, rng);
  } else if (kind === 'Weapon' && (item.type === 'Shield' || item.type === 'Charm')) {
    const weapons = ['Dagger', 'Sword', 'Spear', 'Crossbow', 'Javelin', 'Wand', 'Staff'];
    item = rollRandomD2Item('Rare', { type: weapons[Math.floor(rng() * weapons.length)] }, rng);
  }

  applyStarUpgrade(item, rng() < 0.25 ? 1 : 0);
  if (economy.backpack.length < economy.maxBackpack) economy.backpack.push(item);
  return { ok: true, item, cost };
}

export function rerollItemAffixValues(economy, item, rng = Math.random) {
  const cost = 350;
  if (!item || economy.gold < cost) return { ok: false, reason: 'Need 350 Gold' };
  economy.gold -= cost;
  const fresh = rollItemStats({
    id: item.id, name: item.name, rarity: item.rarity, type: item.type, slot: item.slot,
    element: item.element, set: item.set, baseStat: item.baseStat, traits: item.traits,
    prefixes: item.prefixes, suffixes: item.suffixes, specialSpell: item.specialSpell, lore: item.lore,
  }, rng);
  Object.assign(item, fresh);
  applyStarUpgrade(item, item.stars || 0);
  return { ok: true, item, cost };
}

export function compareCandidateWithEquipped(economy, candidate, preferredSlot = 'auto') {
  if (!economy || !candidate) return { current: null, targetSlot: null, deltas: [] };
  const baseEq = { ...economy.equipped };
  const targetSlot = resolveTargetEquipSlot(baseEq, candidate, preferredSlot);
  const current = targetSlot ? (baseEq[targetSlot] || null) : null;

  const curStats = computeLoadoutStats(baseEq).stats;
  const simEq = {
    neck: baseEq.neck || null,
    leftArm: baseEq.leftArm || null,
    rightArm: baseEq.rightArm || null,
  };
  if (targetSlot) simEq[targetSlot] = candidate;

  const nextStats = computeLoadoutStats(simEq).stats;
  const metrics = [
    ['Base Dmg', curStats.baseDmgMax, nextStats.baseDmgMax, ''],
    ['EDmg%', curStats.edmgPct, nextStats.edmgPct, '%'],
    ['Fire Rate', curStats.fireRatePct, nextStats.fireRatePct, '%'],
    ['Crit%', curStats.critChancePct, nextStats.critChancePct, '%'],
    ['Deadly%', curStats.deadlyChancePct, nextStats.deadlyChancePct, '%'],
    ['Armor%', curStats.armorMitigationPct, nextStats.armorMitigationPct, '%'],
    ['Max HP', curStats.maxHpBonus, nextStats.maxHpBonus, ''],
    ['CDR%', curStats.cdrPct, nextStats.cdrPct, '%'],
    ['MF', curStats.magicFindPct, nextStats.magicFindPct, ''],
  ];

  const deltas = [];
  for (let i = 0; i < metrics.length; i++) {
    const [label, a, b, unit] = metrics[i];
    const diff = Math.round((b - a) * 10) / 10;
    if (Math.abs(diff) > 0.01) deltas.push({ label, diff, unit, positive: diff > 0 });
  }
  return { current, targetSlot, deltas };
}
