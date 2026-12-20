/**
 * KIZUNA Canonical 233-Item Trait Contracts & 171-Unique Special Spell Matrix
 *
 * Non-destructive overlay over the SHA-256 locked catalog (`kizuna_items_db_233.mjs`):
 *  - Enforces immutable trait & special-spell contracts across all 233 items
 *    (171 Unique + 39 Set + 23 Mythic) without erasing rolled magnitude variance.
 *  - Provides distinct deterministic execution specs for every special spell pattern
 *    and item identity.
 *  - Enforces deterministic equipment evaluation order (`neck -> leftArm -> rightArm`)
 *    and an explicit anti-infinite-loop circuit breaker (`MAX_SPELL_CHAIN_DEPTH = 2`).
 */

import {
  MASTER_233_ITEMS_CATALOG,
  SETS_DEFINITION,
} from './kizuna_items_db_233.mjs';

export const DETERMINISTIC_EQUIP_ORDER = Object.freeze(['neck', 'leftArm', 'rightArm']);
export const MAX_SPELL_CHAIN_DEPTH = 2;
export const MAX_ITEM_SPELLS_PER_TICK = 4;
export const MIN_ITEM_SPELL_COOLDOWN_FRAMES = 90;

const ELEMENT_COLORS = Object.freeze({
  physical: '#f8fafc',
  fire: '#f97316',
  ice: '#38bdf8',
  lightning: '#facc15',
  poison: '#4ade80',
  void: '#c084fc',
});

const ELEMENT_STATUS = Object.freeze({
  fire: 'burn',
  ice: 'chill',
  lightning: 'shock',
  poison: 'poison',
  void: 'void_pull',
  physical: 'bleed',
});

function fnv1aHash(str) {
  let h = 2166136261 >>> 0;
  const s = String(str || '');
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

function parsePatternSpec(rawPattern = 'single', desc = '', element = 'physical', hash = 0) {
  const pat = String(rawPattern || 'single').trim();
  const low = pat.toLowerCase();
  const countMatch = low.match(/x(\d+)/);
  const explicitCount = countMatch ? Math.max(1, parseInt(countMatch[1], 10)) : 0;
  const rangeMatch = String(desc || '').match(/range\s*(\d+)\s*px/i);
  const rangePx = rangeMatch ? Math.max(120, parseInt(rangeMatch[1], 10)) : 340;

  let archetype = 'single';
  let count = explicitCount || 1;
  let spreadRad = 0.22;
  let speed = 9.4;
  let radius = 12;
  let maxLifeFrames = Math.max(48, Math.min(130, Math.round((rangePx / 9.2) + 18)));
  let pierceLeft = 0;
  let bounceLeft = 0;
  let homing = false;
  let boomerangAtFrame = 0;
  let loopAmp = 0;
  let loopFreq = 0.22;
  let explodeRadius = 0;
  let shatterOnEnd = false;
  let splitOnImpact = false;
  let telegraphRadius = 0;
  let telegraphDelay = 12;
  let shieldGainPct = 0;
  let auraRadius = 0;
  let summonDuration = 0;
  let waves = 1;
  let dmgMult = 1.45;

  if (low.startsWith('ring8')) {
    archetype = 'ring';
    count = explicitCount || 8;
    waves = 2;
    speed = 7.4;
    pierceLeft = 1;
    dmgMult = 1.15;
  } else if (low === 'ring') {
    archetype = 'ring';
    count = 10 + (hash % 3);
    speed = 7.6 + ((hash >> 3) % 3) * 0.5;
    pierceLeft = 1;
    dmgMult = 1.25;
  } else if (low === 'arc') {
    archetype = 'fan';
    count = 5;
    spreadRad = 1.25;
    speed = 9.2;
    pierceLeft = 2;
    dmgMult = 1.35;
  } else if (low.startsWith('sinefan')) {
    archetype = 'sinefan';
    count = explicitCount || 5;
    spreadRad = 0.92;
    speed = 8.4;
    loopAmp = 3.2;
    loopFreq = 0.26;
    dmgMult = 1.3;
  } else if (low.startsWith('fan')) {
    archetype = 'fan';
    count = explicitCount || (3 + (hash % 3));
    spreadRad = Math.min(1.6, 0.42 + count * 0.14);
    speed = 9.0 + (hash % 4) * 0.4;
    pierceLeft = 1;
    dmgMult = count >= 5 ? 1.15 : 1.35;
  } else if (low === 'piercing') {
    archetype = 'piercing';
    count = 1 + (hash % 2 === 0 ? 0 : 1);
    spreadRad = 0.12;
    speed = 14.2 + (hash % 3) * 0.8;
    radius = 15;
    pierceLeft = 6;
    dmgMult = 1.78;
  } else if (low === 'boomerang') {
    archetype = 'boomerang';
    count = 1 + (hash % 3 === 0 ? 1 : 0);
    spreadRad = 0.34;
    speed = 9.8;
    radius = 15;
    pierceLeft = 4;
    boomerangAtFrame = 28 + (hash % 8);
    maxLifeFrames = 78;
    dmgMult = 1.48;
  } else if (low.startsWith('bounce')) {
    archetype = 'bounce';
    count = explicitCount || 2;
    spreadRad = 0.32;
    speed = 10.2;
    bounceLeft = 3 + (hash % 2);
    pierceLeft = 1;
    dmgMult = 1.38;
  } else if (low === 'spiral') {
    archetype = 'spiral';
    count = 6 + (hash % 3);
    speed = 7.4;
    loopAmp = 2.6;
    loopFreq = 0.18;
    pierceLeft = 2;
    dmgMult = 1.24;
  } else if (low === 'zigzag') {
    archetype = 'zigzag';
    count = 3;
    spreadRad = 0.36;
    speed = 11.0;
    loopAmp = 4.6;
    loopFreq = 0.42;
    pierceLeft = 2;
    dmgMult = 1.42;
  } else if (low.startsWith('rain')) {
    archetype = 'rain';
    count = explicitCount || 5;
    telegraphRadius = 64 + (hash % 24);
    telegraphDelay = 10;
    explodeRadius = telegraphRadius;
    dmgMult = 1.32;
  } else if (low.startsWith('burst2')) {
    archetype = 'burst';
    count = explicitCount || 12;
    waves = 2;
    speed = 8.4;
    explodeRadius = 44;
    shatterOnEnd = true;
    dmgMult = 1.15;
  } else if (low === 'burst') {
    archetype = 'burst';
    count = 8;
    speed = 8.2;
    explodeRadius = 56;
    shatterOnEnd = true;
    dmgMult = 1.38;
  } else if (low.startsWith('prison')) {
    archetype = 'prison';
    count = explicitCount || 8;
    telegraphRadius = 96;
    telegraphDelay = 8;
    dmgMult = 1.55;
  } else if (low.startsWith('wolves') || low.startsWith('summon') || low === 'roamer') {
    archetype = low.startsWith('wolves') ? 'wolves' : (low.startsWith('summon') ? 'summon' : 'roamer');
    count = explicitCount || (archetype === 'wolves' ? 3 : 2);
    speed = 7.8 + (hash % 3) * 0.6;
    radius = 15;
    homing = true;
    pierceLeft = 3;
    bounceLeft = 2;
    maxLifeFrames = 135;
    summonDuration = 120;
    dmgMult = 1.42;
  } else if (low === 'aoeattacker') {
    archetype = 'aoeAttacker';
    count = 1;
    auraRadius = rangePx || 210;
    shieldGainPct = 0.08;
    dmgMult = 1.65;
  } else if (low === 'passive') {
    archetype = 'passive';
    count = 4;
    auraRadius = 175 + (hash % 60);
    shieldGainPct = element === 'ice' || element === 'physical' ? 0.12 : 0.06;
    dmgMult = 1.3;
  } else {
    // 'single': still heavily differentiated by element, item traits & hash!
    archetype = 'single';
    count = 1;
    speed = 11.4 + (hash % 5) * 0.6;
    radius = 14 + (hash % 4);
    pierceLeft = 1 + (hash % 3);
    explodeRadius = (element === 'fire' || element === 'void') ? 54 : 0;
    shatterOnEnd = element === 'ice';
    splitOnImpact = element === 'lightning' || element === 'poison';
    dmgMult = 1.85;
  }

  return {
    patternRaw: pat,
    archetype,
    count,
    waves,
    spreadRad,
    speed,
    radius,
    maxLifeFrames,
    pierceLeft,
    bounceLeft,
    homing,
    boomerangAtFrame,
    loopAmp,
    loopFreq,
    explodeRadius,
    shatterOnEnd,
    splitOnImpact,
    telegraphRadius,
    telegraphDelay,
    shieldGainPct,
    auraRadius,
    summonDuration,
    dmgMult,
    rangePx,
  };
}

function parseCooldownFrames(rawCooldown = '10s', rarity = 'Unique') {
  const txt = String(rawCooldown || '');
  const fMatch = txt.match(/(\d+)\s*f\b/i);
  if (fMatch) return Math.max(MIN_ITEM_SPELL_COOLDOWN_FRAMES, parseInt(fMatch[1], 10));
  const sMatch = txt.match(/([\d.]+)\s*s\b/i);
  if (sMatch) return Math.max(MIN_ITEM_SPELL_COOLDOWN_FRAMES, Math.round(parseFloat(sMatch[1]) * 60));
  return rarity === 'Mythic' ? 450 : 600;
}

const _contractsById = {};
const _contractsByName = {};
const _spellsByKey = {};

for (let i = 0; i < MASTER_233_ITEMS_CATALOG.length; i++) {
  const item = MASTER_233_ITEMS_CATALOG[i];
  const sp = item.specialSpell || {};
  const seedHash = fnv1aHash(`${item.id}|${item.name}|${item.element}|${item.type}|${(item.traits || []).join(',')}|${sp.key || ''}`);
  const parsed = parsePatternSpec(sp.pattern, sp.desc, item.element, seedHash);
  const cooldownFrames = parseCooldownFrames(sp.cooldown, item.rarity);
  const ele = item.element || 'physical';

  // Per-item unique mechanical accent derived deterministically so every Unique item feels distinct
  const variantMod = seedHash % 5;
  const secondaryAilment = ELEMENT_STATUS[ele] || 'bleed';
  const statusFrames = 90 + (seedHash % 60);
  const traitSet = Object.freeze([...(item.traits || [])]);

  const spellProfile = Object.freeze({
    spellKey: sp.key || item.id,
    itemId: item.id,
    itemName: item.name,
    rarity: item.rarity,
    type: item.type,
    slot: item.slot,
    element: ele,
    colorHex: ELEMENT_COLORS[ele] || '#facc15',
    cooldownFrames,
    name: sp.name || item.name.toUpperCase(),
    desc: sp.desc || '',
    ...parsed,
    statusEffect: secondaryAilment,
    statusFrames,
    chainArcCount: ele === 'lightning' || parsed.archetype === 'bounce' ? (1 + (seedHash % 3)) : (variantMod === 1 ? 1 : 0),
    voidPullRadius: ele === 'void' ? (86 + (seedHash % 36)) : 0,
    healOnCast: item.traits?.includes('mend') || item.traits?.includes('loh') || item.traits?.includes('vamp') ? 4 + (seedHash % 5) : 0,
    orbitPulse: variantMod === 0 || item.type === 'Shield' || item.type === 'Charm',
    deterministicSig: `u233_${item.id}_${parsed.archetype}_${ele}_${seedHash.toString(16)}`,
  });

  const contract = Object.freeze({
    id: item.id,
    name: item.name,
    rarity: item.rarity,
    type: item.type,
    slot: item.slot,
    element: ele,
    set: item.set || null,
    traits: traitSet,
    prefixes: Object.freeze([...(item.prefixes || [])]),
    suffixes: Object.freeze([...(item.suffixes || [])]),
    specialSpellKey: spellProfile.spellKey,
    specialSpell: Object.freeze({ ...sp }),
    lore: item.lore || '',
    spellProfile,
  });

  _contractsById[item.id] = contract;
  _contractsByName[String(item.name || '').trim().toLowerCase()] = contract;
  _spellsByKey[spellProfile.spellKey] = spellProfile;
  _spellsByKey[`spell_${spellProfile.spellKey}`] = spellProfile;
}

// Core non-233 signature spells preserved faithfully
const CORE_SIGNATURE_SPELLS = Object.freeze({
  spell_nova_ring: Object.freeze({
    spellKey: 'spell_nova_ring', name: 'NOVA RING', archetype: 'ring', count: 12,
    speed: 7.6, radius: 14, pierceLeft: 1, dmgMult: 1.5, cooldownFrames: 300, isCoreSignature: true,
  }),
  spell_aegis_nova: Object.freeze({
    spellKey: 'spell_aegis_nova', name: 'AEGIS NOVA', archetype: 'ring', count: 12,
    speed: 7.6, radius: 14, pierceLeft: 1, shieldGainPct: 0.15, dmgMult: 1.5, cooldownFrames: 300, isCoreSignature: true,
  }),
  spell_piercing_lance: Object.freeze({
    spellKey: 'spell_piercing_lance', name: 'PIERCING LANCE', archetype: 'piercing', count: 1,
    speed: 14.5, radius: 16, pierceLeft: 6, dmgMult: 2.15, cooldownFrames: 300, isCoreSignature: true,
  }),
  spell_meteor: Object.freeze({
    spellKey: 'spell_meteor', name: 'CITADEL METEOR', archetype: 'rain', count: 1,
    telegraphRadius: 92, telegraphDelay: 4, explodeRadius: 92, dmgMult: 2.5, cooldownFrames: 300, isCoreSignature: true,
  }),
  spell_rain_barrage: Object.freeze({
    spellKey: 'spell_rain_barrage', name: 'RAIN BARRAGE', archetype: 'rain', count: 1,
    telegraphRadius: 92, telegraphDelay: 4, explodeRadius: 92, dmgMult: 2.5, cooldownFrames: 300, isCoreSignature: true,
  }),
  spell_venom_cloud: Object.freeze({
    spellKey: 'spell_venom_cloud', name: 'VENOM CLOUD', archetype: 'rain', count: 1,
    telegraphRadius: 92, telegraphDelay: 4, explodeRadius: 92, statusEffect: 'poison', dmgMult: 2.5, cooldownFrames: 300, isCoreSignature: true,
  }),
  spell_boomerang_glaive: Object.freeze({
    spellKey: 'spell_boomerang_glaive', name: 'BOOMERANG GLAIVE', archetype: 'fan', count: 5,
    spreadRad: 0.64, speed: 9.5, radius: 13, pierceLeft: 2, bounceLeft: 2, dmgMult: 1.5, cooldownFrames: 300, isCoreSignature: true,
  }),
  spell_chain_lightning: Object.freeze({
    spellKey: 'spell_chain_lightning', name: 'CHAIN LIGHTNING', archetype: 'fan', count: 5,
    spreadRad: 0.64, speed: 9.5, radius: 13, pierceLeft: 2, bounceLeft: 2, statusEffect: 'shock', chainArcCount: 2, dmgMult: 1.5, cooldownFrames: 300, isCoreSignature: true,
  }),
  spell_fan_volley: Object.freeze({
    spellKey: 'spell_fan_volley', name: 'FAN VOLLEY', archetype: 'fan', count: 5,
    spreadRad: 0.64, speed: 9.5, radius: 13, pierceLeft: 2, dmgMult: 1.5, cooldownFrames: 300, isCoreSignature: true,
  }),
});

export const ITEM_TRAIT_CONTRACTS_233 = Object.freeze(_contractsById);
export const ITEM_SPECIAL_SPELL_PROFILES_233 = Object.freeze(
  Object.fromEntries(Object.values(_contractsById).map((c) => [c.specialSpellKey, c.spellProfile]))
);

export function getItemContract(idOrName) {
  if (!idOrName) return null;
  if (_contractsById[idOrName]) return _contractsById[idOrName];
  return _contractsByName[String(idOrName).trim().toLowerCase()] || null;
}

export function resolveItemSpellExecutionSpec(spellKey) {
  if (!spellKey) return CORE_SIGNATURE_SPELLS.spell_fan_volley;
  if (CORE_SIGNATURE_SPELLS[spellKey]) return CORE_SIGNATURE_SPELLS[spellKey];
  if (_spellsByKey[spellKey]) return _spellsByKey[spellKey];
  const stripped = String(spellKey).replace(/^spell_/, '');
  if (_spellsByKey[stripped]) return _spellsByKey[stripped];
  return CORE_SIGNATURE_SPELLS.spell_fan_volley;
}

/**
 * Enforces an item's immutable 233-catalog contract while leaving valid rolled
 * numeric magnitudes (`rolledBaseDmg`, `rolledImplicit`, `rolledTraits` values) intact.
 */
export function enforceItemTraitContract(item) {
  if (!item || typeof item !== 'object') return item;
  const contract = getItemContract(item.id) || getItemContract(item.name);
  if (!contract) return item;

  item.id = contract.id;
  item.name = contract.name;
  item.rarity = contract.rarity;
  item.type = contract.type;
  item.slot = contract.slot;
  item.element = contract.element;
  item.set = contract.set;
  item.traits = [...contract.traits];
  item.prefixes = [...contract.prefixes];
  item.suffixes = [...contract.suffixes];
  if (!item.lore) item.lore = contract.lore;
  item.specialSpell = { ...contract.specialSpell };
  item.contractEnforced = true;

  if (!item.rolledTraits || typeof item.rolledTraits !== 'object') {
    item.rolledTraits = {};
  }
  // Ensure every canonical contract trait key exists on the item without erasing rolled values
  for (let i = 0; i < contract.traits.length; i++) {
    const tk = contract.traits[i];
    if (item.rolledTraits[tk] === undefined) {
      item.rolledTraits[tk] = 10;
    }
  }
  return item;
}

/**
 * Anti-infinite-loop circuit breaker + deterministic spell tick gate.
 */
export function guardSpellTrigger(state, spellKey, depth = 0) {
  if (!state || !spellKey) return { allowed: false, reason: 'invalid_state' };
  const safeDepth = Math.max(0, Math.floor(Number(depth) || 0));
  if (safeDepth >= MAX_SPELL_CHAIN_DEPTH) {
    state.blockedSpellLoops = (state.blockedSpellLoops || 0) + 1;
    return { allowed: false, reason: 'max_chain_depth', depth: safeDepth };
  }
  const tick = state.tick || 0;
  if (state._spellTickFrame !== tick) {
    state._spellTickFrame = tick;
    state._spellTickCount = 0;
    state._spellKeysThisTick = Object.create(null);
  }
  if (state._spellTickCount >= MAX_ITEM_SPELLS_PER_TICK) {
    state.blockedSpellLoops = (state.blockedSpellLoops || 0) + 1;
    return { allowed: false, reason: 'tick_cap', depth: safeDepth };
  }
  if (state._spellKeysThisTick[spellKey] && safeDepth > 0) {
    state.blockedSpellLoops = (state.blockedSpellLoops || 0) + 1;
    return { allowed: false, reason: 'reentrant_same_spell', depth: safeDepth };
  }
  state._spellTickCount++;
  state._spellKeysThisTick[spellKey] = true;
  return { allowed: true, depth: safeDepth, tickCount: state._spellTickCount };
}

/**
 * Returns deterministic loadout slots ordered strictly by DETERMINISTIC_EQUIP_ORDER.
 */
export function getDeterministicEquippedOrder(equipped) {
  if (!equipped || typeof equipped !== 'object') return [];
  const out = [];
  for (let i = 0; i < DETERMINISTIC_EQUIP_ORDER.length; i++) {
    const slotKey = DETERMINISTIC_EQUIP_ORDER[i];
    if (equipped[slotKey]) out.push({ slotKey, item: equipped[slotKey] });
  }
  return out;
}

export function build233ItemsExcelExportRows() {
  return MASTER_233_ITEMS_CATALOG.map((it, idx) => {
    const c = _contractsById[it.id];
    const setMeta = it.set ? SETS_DEFINITION[it.set] : null;
    return {
      index: idx + 1,
      id: it.id,
      name: it.name,
      rarity: it.rarity,
      type: it.type,
      slot: it.slot,
      element: it.element,
      set: it.set || '',
      setName: setMeta?.name || '',
      baseStat: it.baseStat || '',
      traits: (c?.traits || it.traits || []).join('|'),
      specialSpellKey: c?.specialSpellKey || it.specialSpell?.key || '',
      specialSpellName: c?.spellProfile?.name || it.specialSpell?.name || '',
      specialSpellPattern: c?.spellProfile?.patternRaw || it.specialSpell?.pattern || '',
      executionArchetype: c?.spellProfile?.archetype || 'single',
      cooldownFrames: c?.spellProfile?.cooldownFrames || 600,
      dmgMult: c?.spellProfile?.dmgMult || 1.45,
      statusEffect: c?.spellProfile?.statusEffect || 'bleed',
      deterministicSig: c?.spellProfile?.deterministicSig || '',
      lore: it.lore || '',
    };
  });
}
