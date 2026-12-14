/**
 * KIZUNA 28-Boss AI Director & 31-Wave Citadel Ascension (+ Secret Encounters & NG++ Maps)
 *
 * Reconciled against Boss Sandbox Authority:
 *  - All 25 canonical bosses map projKeys strictly to verified keys in models/pack/boss_*.kpack.json
 *  - Frost (A01–A07) through Queen Vespa (A01–A07) execute authentic sandbox choreography
 *  - Zero generic fallback projectiles on canonical bosses
 */

import {
  angleToDir8,
  getBiomeForWave,
  SECRET_SIGNS,
  EXCEL_TBD_BOSS_SLOTS,
  calcNgAutoWeaponScale,
} from './contracts.mjs';
import {
  CANONICAL_BOSS_PROJECTILE_KEYS,
  CANONICAL_BOSS_ATTACK_SPECS,
  getCanonicalBossAttackSpec,
} from './boss_attack_catalog.mjs';
import {
  spawnProjectile,
  spawnTelegraphHitbox,
  spawnFloatText,
  spawnAttackZone,
  applyDamageToPlayer,
} from './combat_engine.mjs';

export const BOSS_CATALOG_28 = Object.freeze({
  frost:        { id: 'frost',        pack: 'boss_frost',        name: 'Frost Titan',         title: 'Glacial Sovereign',       element: 'ice',       policy: 'turret',  accent: '#38bdf8', scale: 1.0, baseHp: 780,  adds: 'mob_wisp',       projKeys: CANONICAL_BOSS_PROJECTILE_KEYS.frost },
  ronin:        { id: 'ronin',        pack: 'boss_ronin',        name: 'Ronin',               title: 'Crimson Wanderer',        element: 'physical',  policy: 'charger', accent: '#f43f5e', scale: 1.0, baseHp: 880,  adds: 'mob_sprinter',   projKeys: CANONICAL_BOSS_PROJECTILE_KEYS.ronin },
  isoka:        { id: 'isoka',        pack: 'boss_isoka',        name: 'Isoka',               title: 'Shadow Kitsune',          element: 'void',      policy: 'kiter',   accent: '#c084fc', scale: 1.0, baseHp: 960,  adds: 'mob_ghost',      projKeys: CANONICAL_BOSS_PROJECTILE_KEYS.isoka },
  moonhowl:     { id: 'moonhowl',     pack: 'boss_moonhowl',     name: 'Moonhowl',            title: 'Lunar Lycan',             element: 'physical',  policy: 'charger', accent: '#94a3b8', scale: 1.0, baseHp: 1100, adds: 'mob_sprinter',   projKeys: CANONICAL_BOSS_PROJECTILE_KEYS.moonhowl },
  lina_reverse: { id: 'lina_reverse', pack: 'boss_lina_reverse', name: 'Lina Reverse',        title: 'Twin-Dragon Pyromancer',  element: 'fire',      policy: 'kiter',   accent: '#fb923c', scale: 1.0, baseHp: 1220, adds: 'mob_wisp',       projKeys: CANONICAL_BOSS_PROJECTILE_KEYS.lina_reverse },
  wobble:       { id: 'wobble',       pack: 'boss_wobble',       name: 'Wobble',              title: 'Gelatinous Calamity',     element: 'poison',    policy: 'bruiser', accent: '#4ade80', scale: 1.05,baseHp: 1380, adds: 'mob_shambler',   projKeys: CANONICAL_BOSS_PROJECTILE_KEYS.wobble },
  forge_crimson_hornet:    { id: 'forge_crimson_hornet',    pack: 'core_insects', isInsect: true, name: 'Crimson Hornet',    title: 'Stinger Vanguard',  element: 'fire',     policy: 'kiter',   accent: '#ef4444', scale: 1.1, baseHp: 1480, adds: 'mob_bee',    projKeys: CANONICAL_BOSS_PROJECTILE_KEYS.forge_crimson_hornet },
  forge_broodmother_widow: { id: 'forge_broodmother_widow', pack: 'core_insects', isInsect: true, name: 'Broodmother Widow', title: 'Silk Matriarch',    element: 'poison',   policy: 'orbiter', accent: '#a855f7', scale: 1.15,baseHp: 1620, adds: 'mob_scarab', projKeys: CANONICAL_BOSS_PROJECTILE_KEYS.forge_broodmother_widow },
  forge_scarab_juggernaut: { id: 'forge_scarab_juggernaut', pack: 'core_insects', isInsect: true, name: 'Scarab Juggernaut', title: 'Carapace Colossus', element: 'physical', policy: 'bruiser', accent: '#eab308', scale: 1.2, baseHp: 1850, adds: 'mob_scarab', projKeys: CANONICAL_BOSS_PROJECTILE_KEYS.forge_scarab_juggernaut },
  honeybear:    { id: 'honeybear',    pack: 'boss_honeybear',    name: 'Honeybear',           title: 'Amber Tyrant',            element: 'poison',    policy: 'bruiser', accent: '#f59e0b', scale: 1.05,baseHp: 2050, adds: 'mob_bee',        projKeys: CANONICAL_BOSS_PROJECTILE_KEYS.honeybear },
  vespa:        { id: 'vespa',        pack: 'boss_vespa',        name: 'Vespa',               title: 'Hive Empress',            element: 'poison',    policy: 'kiter',   accent: '#fbbf24', scale: 1.0, baseHp: 2220, adds: 'mob_bee',        projKeys: CANONICAL_BOSS_PROJECTILE_KEYS.vespa },
  porkking:     { id: 'porkking',     pack: 'boss_porkking',     name: 'Pork King',           title: 'Gilded Boar Sovereign',   element: 'physical',  policy: 'charger', accent: '#facc15', scale: 1.05,baseHp: 2450, adds: 'mob_pig',        projKeys: CANONICAL_BOSS_PROJECTILE_KEYS.porkking, excelStatus: 'EXCEL_SLOT_TBD' },
  gargantua:    { id: 'gargantua',    pack: 'boss_gargantua',    name: 'Gargantua',           title: 'Sentient Monolith Golem', element: 'physical',  policy: 'bruiser', accent: '#78716c', scale: 1.1, baseHp: 2780, adds: 'mob_shambler',   projKeys: CANONICAL_BOSS_PROJECTILE_KEYS.gargantua },
  conductor:    { id: 'conductor',    pack: 'boss_conductor',    name: 'The Conductor',       title: 'Voltaic Maestro',         element: 'lightning', policy: 'turret',  accent: '#eab308', scale: 1.0, baseHp: 2950, adds: 'mob_mech',       projKeys: CANONICAL_BOSS_PROJECTILE_KEYS.conductor },
  dreadnot:     { id: 'dreadnot',     pack: 'boss_dreadnot',     name: 'Dreadnought',         title: 'Tainted Relic Engine',    element: 'fire',      policy: 'turret',  accent: '#ef4444', scale: 1.1, baseHp: 3250, adds: 'mob_mech',       projKeys: CANONICAL_BOSS_PROJECTILE_KEYS.dreadnot },
  indie:        { id: 'indie',        pack: 'boss_indie',        name: 'Indie',               title: 'Arcane Artificer',        element: 'lightning', policy: 'kiter',   accent: '#2dd4bf', scale: 1.0, baseHp: 3450, adds: 'mob_mr_saturn',  projKeys: CANONICAL_BOSS_PROJECTILE_KEYS.indie },
  librarian:    { id: 'librarian',    pack: 'boss_librarian',    name: 'The Librarian',       title: 'Silent Archivist',        element: 'ice',       policy: 'turret',  accent: '#60a5fa', scale: 1.0, baseHp: 3720, adds: 'mob_ghost',      projKeys: CANONICAL_BOSS_PROJECTILE_KEYS.librarian },
  brinebeard:   { id: 'brinebeard',   pack: 'boss_brinebeard',   name: 'Captain Brinebeard',  title: 'Drowned Corsair',         element: 'ice',       policy: 'bruiser', accent: '#0ea5e9', scale: 1.05,baseHp: 3980, adds: 'mob_tank',       projKeys: CANONICAL_BOSS_PROJECTILE_KEYS.brinebeard },
  leviathan:    { id: 'leviathan',    pack: 'boss_leviathan',    name: 'Leviathan',           title: 'Trench Serpent',          element: 'ice',       policy: 'orbiter', accent: '#10b981', scale: 1.1, baseHp: 4250, adds: 'mob_snake',      projKeys: CANONICAL_BOSS_PROJECTILE_KEYS.leviathan },
  thorndjinn:   { id: 'thorndjinn',   pack: 'boss_thorndjinn',   name: 'Thorn Djinn',         title: 'Briar Genie',             element: 'poison',    policy: 'kiter',   accent: '#22c55e', scale: 1.05,baseHp: 4520, adds: 'mob_snake',      projKeys: CANONICAL_BOSS_PROJECTILE_KEYS.thorndjinn },
  bananqueen:   { id: 'bananqueen',   pack: 'boss_bananqueen',   name: 'Banan Queen',         title: 'Canopy Sovereign',        element: 'lightning', policy: 'kiter',   accent: '#fde047', scale: 1.0, baseHp: 4780, adds: 'mob_gold_mob',   projKeys: CANONICAL_BOSS_PROJECTILE_KEYS.bananqueen },
  sugarplum:    { id: 'sugarplum',    pack: 'boss_sugarplum',    name: 'Sugarplum',           title: 'Frostbound Enchantress',  element: 'ice',       policy: 'orbiter', accent: '#f472b6', scale: 1.0, baseHp: 5050, adds: 'mob_nutcracker', projKeys: CANONICAL_BOSS_PROJECTILE_KEYS.sugarplum },
  hollowwarden: { id: 'hollowwarden', pack: 'boss_hollowwarden', name: 'Hollow Warden',       title: 'Abyssal Sentinel',        element: 'void',      policy: 'bruiser', accent: '#6366f1', scale: 1.1, baseHp: 5400, adds: 'mob_tank',       projKeys: CANONICAL_BOSS_PROJECTILE_KEYS.hollowwarden, excelStatus: 'EXCEL_SLOT_TBD' },
  sora:         { id: 'sora',         pack: 'boss_sora',         name: 'Sora',                title: 'Skybound Seraph',         element: 'lightning', policy: 'orbiter', accent: '#38bdf8', scale: 1.05,baseHp: 5800, adds: 'mob_wisp',       projKeys: CANONICAL_BOSS_PROJECTILE_KEYS.sora },
  starweaver:   { id: 'starweaver',   pack: 'boss_starweaver',   name: 'Starweaver',          title: 'Constellation Architect', element: 'void',      policy: 'turret',  accent: '#a78bfa', scale: 1.05,baseHp: 6250, adds: 'mob_mirror',     projKeys: CANONICAL_BOSS_PROJECTILE_KEYS.starweaver },
  timeoracle:   { id: 'timeoracle',   pack: 'boss_timeoracle',   name: 'Time Oracle',         title: 'Chronos Arbiter',         element: 'void',      policy: 'turret',  accent: '#e879f9', scale: 1.1, baseHp: 6850, adds: 'mob_mirror',     projKeys: CANONICAL_BOSS_PROJECTILE_KEYS.timeoracle },
  pip:          { id: 'pip',          pack: 'boss_pip',          name: 'Pip (Solar Twin)',    title: 'Twin Finale I',           element: 'fire',      policy: 'kiter',   accent: '#fb923c', scale: 1.0, baseHp: 5200, adds: 'mob_wisp',       projKeys: CANONICAL_BOSS_PROJECTILE_KEYS.pip },
  pop:          { id: 'pop',          pack: 'boss_pop',          name: 'Pop (Lunar Twin)',    title: 'Twin Finale II',          element: 'void',      policy: 'charger', accent: '#818cf8', scale: 1.0, baseHp: 5200, adds: 'mob_mirror',     projKeys: CANONICAL_BOSS_PROJECTILE_KEYS.pop },
});

export const SECRET_BOSS_CATALOG = Object.freeze({
  gatekeeper: {
    id: 'gatekeeper',
    pack: 'core_secrets',
    name: 'Sora Gateguard',
    title: 'Keeper of the Five Signs',
    element: 'void',
    policy: 'orbiter',
    accent: '#c9a227',
    scale: 1.15,
    baseHp: 6400,
    adds: 'mob_mirror',
    projKeys: [],
    isSecretBoss: true,
    secretKind: 'gatekeeper',
  },
  storm: {
    id: 'storm',
    pack: 'boss_conductor',
    name: 'Storm Sovereign',
    title: 'Tempest of Three Stones',
    element: 'lightning',
    policy: 'kiter',
    accent: '#38bdf8',
    scale: 1.12,
    baseHp: 5900,
    adds: 'mob_mech',
    projKeys: CANONICAL_BOSS_PROJECTILE_KEYS.conductor,
    isSecretBoss: true,
    secretKind: 'storm',
    excelStatus: 'EXCEL_SLOT_TBD',
  },
});

export function isExcelSlotTbd(bossId, attackId = null) {
  if (bossId === 'indie' && attackId === 'A06') return true;
  return Boolean(EXCEL_TBD_BOSS_SLOTS[bossId]);
}

export const CITADEL_31_WAVES = Object.freeze([
  { wave: 1,  kind: 'swarm',  title: 'Courtyard Vanguard',      mobs: ['mob_shambler', 'mob_shambler', 'mob_sprinter', 'mob_sprinter', 'mob_tank', 'mob_pig_elite'] },
  { wave: 2,  kind: 'boss',   bosses: ['frost'],                adds: ['mob_wisp', 'mob_wisp'] },
  { wave: 3,  kind: 'boss',   bosses: ['ronin'],                adds: ['mob_sprinter', 'mob_shambler'] },
  { wave: 4,  kind: 'boss',   bosses: ['isoka'],                adds: ['mob_ghost', 'mob_sprinter'] },
  { wave: 5,  kind: 'boss',   bosses: ['moonhowl'],             adds: ['mob_sprinter', 'mob_tank'] },
  { wave: 6,  kind: 'boss',   bosses: ['lina_reverse'],         adds: ['mob_wisp', 'mob_wisp'] },
  { wave: 7,  kind: 'boss',   bosses: ['wobble'],               adds: ['mob_shambler', 'mob_tank'] },
  { wave: 8,  kind: 'swarm',  title: 'Catacomb Hive Swarm',     mobs: ['mob_scarab', 'mob_scarab', 'mob_bee', 'mob_bee', 'mob_snake', 'mob_gold_mob'] },
  { wave: 9,  kind: 'boss',   bosses: ['forge_crimson_hornet'], adds: ['mob_bee', 'mob_bee'] },
  { wave: 10, kind: 'boss',   bosses: ['forge_broodmother_widow'], adds: ['mob_scarab', 'mob_scarab'] },
  { wave: 11, kind: 'boss',   bosses: ['forge_scarab_juggernaut'], adds: ['mob_scarab', 'mob_tank'] },
  { wave: 12, kind: 'boss',   bosses: ['honeybear'],            adds: ['mob_bee', 'mob_bee'] },
  { wave: 13, kind: 'boss',   bosses: ['vespa'],                adds: ['mob_bee', 'mob_scarab'] },
  { wave: 14, kind: 'swarm',  title: 'Relic Foundry Patrol',    mobs: ['mob_mech', 'mob_mech', 'mob_mr_saturn', 'mob_tank', 'mob_gold_mob', 'mob_pig_elite'] },
  { wave: 15, kind: 'boss',   bosses: ['porkking'],             adds: ['mob_pig', 'mob_pig_elite'] },
  { wave: 16, kind: 'boss',   bosses: ['gargantua'],            adds: ['mob_shambler', 'mob_tank'] },
  { wave: 17, kind: 'boss',   bosses: ['conductor'],            adds: ['mob_mech', 'mob_wisp'] },
  { wave: 18, kind: 'boss',   bosses: ['dreadnot'],             adds: ['mob_mech', 'mob_tank'] },
  { wave: 19, kind: 'boss',   bosses: ['indie'],                adds: ['mob_mr_saturn', 'mob_sprinter'] },
  { wave: 20, kind: 'boss',   bosses: ['librarian'],            adds: ['mob_ghost', 'mob_mirror'] },
  { wave: 21, kind: 'swarm',  title: 'Briar Trench Ambush',     mobs: ['mob_ghost', 'mob_wisp', 'mob_nutcracker', 'mob_mirror', 'mob_snake', 'mob_gold_mob'] },
  { wave: 22, kind: 'boss',   bosses: ['brinebeard'],           adds: ['mob_tank', 'mob_sprinter'] },
  { wave: 23, kind: 'boss',   bosses: ['leviathan'],            adds: ['mob_snake', 'mob_snake'] },
  { wave: 24, kind: 'boss',   bosses: ['thorndjinn'],           adds: ['mob_snake', 'mob_wisp'] },
  { wave: 25, kind: 'boss',   bosses: ['bananqueen'],           adds: ['mob_gold_mob', 'mob_sprinter'] },
  { wave: 26, kind: 'boss',   bosses: ['sugarplum'],            adds: ['mob_nutcracker', 'mob_wisp'] },
  { wave: 27, kind: 'boss',   bosses: ['hollowwarden'],         adds: ['mob_tank', 'mob_ghost'] },
  { wave: 28, kind: 'boss',   bosses: ['sora'],                 adds: ['mob_wisp', 'mob_mirror'] },
  { wave: 29, kind: 'boss',   bosses: ['starweaver'],           adds: ['mob_mirror', 'mob_wisp'] },
  { wave: 30, kind: 'boss',   bosses: ['timeoracle'],           adds: ['mob_mirror', 'mob_ghost'] },
  { wave: 31, kind: 'twin',   bosses: ['pip', 'pop'],           adds: ['mob_wisp', 'mob_mirror'] },
]);

export function getWaveDefinition(waveNumber = 1) {
  const w = Math.max(1, Number(waveNumber) || 1);
  if (w <= 31) {
    return {
      ...CITADEL_31_WAVES[w - 1],
      ngPlus: 0,
      mapTier: 'citadel_arena',
      mapLabel: 'Citadel Arena',
      ngAutoScale: 1,
    };
  }
  const ngPlus = Math.floor((w - 1) / 31);
  const subIdx = (w - 1) % 31;
  const base = CITADEL_31_WAVES[subIdx];
  let mapTier = 'open_field';
  let mapLabel = `NG+${ngPlus} · Open Field`;
  if (ngPlus >= 2) {
    const isStormpeak = subIdx % 2 === 1;
    mapTier = isStormpeak ? 'stormpeak_maze' : 'tristram_dungeon';
    mapLabel = isStormpeak ? `NG+${ngPlus} · Stormpeak → Maze` : `NG+${ngPlus} · Tristram → Dungeon`;
  }
  return {
    ...base,
    wave: w,
    ngPlus,
    mapTier,
    mapLabel,
    ngAutoScale: calcNgAutoWeaponScale(ngPlus),
  };
}

export function getRequiredPacksForWave(waveNumber = 1) {
  const def = getWaveDefinition(waveNumber);
  const nextDef = getWaveDefinition(waveNumber + 1);
  const keys = new Set(['core_secrets']);
  for (const id of [...(def.bosses || []), ...(nextDef.bosses || [])]) {
    const meta = BOSS_CATALOG_28[id];
    if (meta?.pack) keys.add(meta.pack);
  }
  return Array.from(keys);
}

let nextEnemyUid = 100;

export function createDirectorState() {
  return {
    wave: 1,
    ngPlus: 0,
    mapTier: 'citadel_arena',
    mapLabel: 'Citadel Arena',
    globalOhkCooldownFrames: 0,
    twinActiveTokenOwner: 'pip',
    twinTokenSwitchFrames: 180,
    waveClearDelayFrames: 0,
    biome: getBiomeForWave(1),
  };
}

function createMobEntity(state, mobId, x, y, waveScale = 1, opts = {}) {
  const isSwat = Boolean(opts.isSwattableMinion);
  const isElite = mobId === 'mob_pig_elite' || mobId === 'mob_tank' || mobId === 'mob_gold_mob';
  const hpBase = isSwat ? 1 : mobId === 'mob_tank' ? 140 : mobId === 'mob_pig_elite' ? 185 : mobId === 'mob_gold_mob' ? 115 : 68;
  const speed = isSwat ? 3.1 : mobId === 'mob_sprinter' || mobId === 'mob_bee' ? 2.75 : mobId === 'mob_tank' ? 1.2 : 1.85;
  const ranged = !isSwat && (mobId === 'mob_wisp' || mobId === 'mob_ghost' || mobId === 'mob_mirror' || mobId === 'mob_mech' || mobId === 'mob_mr_saturn');

  return {
    id: nextEnemyUid++,
    isBoss: false, isInsect: false, isMob: true,
    isSwattableMinion: isSwat,
    entityId: mobId, packKey: 'core_mobs',
    bossPackKey: opts.bossPackKey || null,
    spriteKey: opts.spriteKey || null,
    displayName: isSwat ? 'SWARM BEE' : mobId.replace('mob_', '').replace(/_/g, ' ').toUpperCase(),
    x, y, vx: 0, vy: 0, facingDir: 'S', pose: 'idle',
    attackId: null, attackFrame: 0,
    hp: isSwat ? 1 : Math.round(hpBase * waveScale),
    maxHp: isSwat ? 1 : Math.round(hpBase * waveScale),
    hurtboxRadius: isSwat ? 15 : isElite ? 28 : 21,
    scale: isSwat ? 0.9 : isElite ? 1.05 : 0.86,
    speed, ranged, aiCooldown: Math.floor(40 + state.rng() * 70),
    hitFlashFrames: 0, dead: false, isGoldGoblin: mobId === 'mob_gold_mob',
    accentHex: isSwat ? '#fbbf24' : mobId === 'mob_gold_mob' ? '#facc15' : '#fb7185',
    phase2: false,
  };
}

function createBossEntity(state, bossId, x, y, waveScale = 1) {
  const meta = BOSS_CATALOG_28[bossId] || SECRET_BOSS_CATALOG[bossId] || BOSS_CATALOG_28.frost;
  const hp = Math.round(meta.baseHp * waveScale);
  return {
    id: nextEnemyUid++,
    isBoss: true, isInsect: Boolean(meta.isInsect), isMob: false,
    isSecretBoss: Boolean(meta.isSecretBoss), secretKind: meta.secretKind || null,
    bossId: meta.id, entityId: meta.id, packKey: meta.pack,
    displayName: meta.name, title: meta.title, policy: meta.policy,
    element: meta.element || 'physical',
    excelStatus: meta.excelStatus || 'COMPLETE',
    accentHex: meta.accent, addsMobId: meta.adds || 'mob_shambler',
    projKeys: meta.projKeys || [],
    x, y, vx: 0, vy: 0, facingDir: 'S', pose: 'neutral',
    attackState: 'idle', attackId: 'A01', attackFrame: 0,
    castTick: 0, castDuration: 60, castLockTick: 22, castFireTick: 36, castAngle: Math.PI / 2,
    castTargetX: x, castTargetY: y + 180, castFiredSubSteps: 0,
    hasteFrames: 0,
    chargeActive: false, hp, maxHp: hp,
    hurtboxRadius: Math.round(44 * meta.scale), scale: meta.scale, aiCooldown: 55,
    deckCooldowns: { A01: 0, A02: 0, A03: 0, A04: 0, A05: 0, A06: 0, A07: 180 },
    hitFlashFrames: 0, dead: false, phase2: false,
  };
}

export function maybeSpawnWaveSecretProp(state, director) {
  if (!state || !director) return;
  state.secretObjects = [];
  const wave = director.wave;
  const signSpec = SECRET_SIGNS.find((s) => s.waveHint === wave);
  if (signSpec && !state.secrets.signsCollected.includes(signSpec.id)) {
    state.secretObjects.push({
      kind: 'sign',
      signId: signSpec.id,
      label: signSpec.name,
      spriteKey: signSpec.spriteKey,
      x: 220,
      y: state.arenaH * 0.44,
      radius: 30,
    });
  }
  if (wave >= 5 && wave % 5 === 0 && state.secrets.feathers < 5) {
    state.secretObjects.push({
      kind: 'feather',
      label: 'Jamina Feather',
      spriteKey: 'DENSE_FEATHER',
      x: state.arenaW - 220,
      y: state.arenaH * 0.44,
      radius: 30,
    });
  }
  if ([10, 18, 25].includes(wave) && state.secrets.stones < 3) {
    state.secretObjects.push({
      kind: 'stone',
      label: 'Tempest Summoning Stone',
      spriteKey: 'stone_storm',
      x: state.arenaW * 0.5,
      y: 155,
      radius: 30,
    });
  }
}

function resetEncounterTransientState(state) {
  state.enemies.length = 0;
  if (state.zones) state.zones.length = 0;
  if (state.missingCanonicalAssets) state.missingCanonicalAssets.length = 0;
  for (let i = 0; i < state.pools.projectiles.length; i++) state.pools.projectiles[i].active = false;
  for (let i = 0; i < state.pools.hitboxes.length; i++) state.pools.hitboxes[i].active = false;
  const p = state.player;
  p.chillFrames = 0;
  p.slowFrames = 0;
  p.slowMult = 1;
  p.rootFrames = 0;
  p.burnFrames = 0;
  p.burnTickDmg = 0;
  p.burnTickCd = 0;
}

export function spawnWaveEncounter(state, director, waveNumber = 1) {
  resetEncounterTransientState(state);

  const def = getWaveDefinition(waveNumber);
  director.wave = waveNumber;
  director.ngPlus = def.ngPlus || 0;
  director.mapTier = def.mapTier || 'citadel_arena';
  director.mapLabel = def.mapLabel || 'Citadel Arena';
  state.ngPlus = director.ngPlus;
  director.biome = getBiomeForWave(waveNumber);
  director.globalOhkCooldownFrames = 240;
  director.twinActiveTokenOwner = 'pip';
  director.twinTokenSwitchFrames = 210;

  const ngMult = Math.pow(1.28, director.ngPlus);
  const waveScale = (1 + (waveNumber - 1) * 0.045) * ngMult;
  const cx = state.arenaW * 0.5;

  if (def.kind === 'swarm') {
    const mobs = def.mobs || [];
    for (let i = 0; i < mobs.length; i++) {
      const a = (Math.PI * 2 * i) / Math.max(1, mobs.length);
      state.enemies.push(createMobEntity(state, mobs[i], cx + Math.cos(a) * 290, 230 + Math.sin(a) * 90, waveScale));
    }
  } else if (def.kind === 'twin') {
    state.enemies.push(createBossEntity(state, 'pip', cx - 220, 210, waveScale));
    state.enemies.push(createBossEntity(state, 'pop', cx + 220, 210, waveScale));
    for (let i = 0; i < (def.adds || []).length; i++) {
      state.enemies.push(createMobEntity(state, def.adds[i], cx + (i === 0 ? -360 : 360), 270, waveScale));
    }
  } else {
    const bossId = def.bosses?.[0] || 'frost';
    state.enemies.push(createBossEntity(state, bossId, cx, 210, waveScale));
    for (let i = 0; i < (def.adds || []).length; i++) {
      const side = i % 2 === 0 ? -240 : 240;
      state.enemies.push(createMobEntity(state, def.adds[i], cx + side, 250 + i * 25, waveScale));
    }
  }

  state.player.x = cx;
  state.player.y = state.arenaH * 0.74;
  state.player.facingDir = 'N';
  maybeSpawnWaveSecretProp(state, director);
  return def;
}

export function spawnSecretGatekeeperEncounter(state, director) {
  resetEncounterTransientState(state);
  state.secrets.gatekeeperSpawned = true;
  const cx = state.arenaW * 0.5;
  state.enemies.push(createBossEntity(state, 'gatekeeper', cx, 210, 1 + director.ngPlus * 0.3));
  state.player.x = cx;
  state.player.y = state.arenaH * 0.74;
  spawnFloatText(state, cx, 130, 'GATEKEEPER PORTAL BREACHED!', '#c9a227', 1.35, 60);
}

export function spawnSecretStormEncounter(state, director) {
  resetEncounterTransientState(state);
  state.secrets.stormTriggered = true;
  const cx = state.arenaW * 0.5;
  state.enemies.push(createBossEntity(state, 'storm', cx, 210, 1 + director.ngPlus * 0.3));
  state.player.x = cx;
  state.player.y = state.arenaH * 0.74;
  spawnFloatText(state, cx, 130, 'OPTIONAL ENCOUNTER: STORM SOVEREIGN!', '#38bdf8', 1.35, 60);
}

const GENERIC_ATTACK_DECK = [
  { id: 'A01', weight: 30, cd: 95,  dur: 52, lock: 18, fire: 28, kind: 'fan',    ohk: false },
  { id: 'A02', weight: 25, cd: 130, dur: 56, lock: 20, fire: 32, kind: 'aimed',  ohk: false },
  { id: 'A03', weight: 20, cd: 165, dur: 60, lock: 22, fire: 35, kind: 'cone',   ohk: false },
  { id: 'A04', weight: 18, cd: 190, dur: 62, lock: 22, fire: 36, kind: 'lunge',  ohk: false },
  { id: 'A05', weight: 16, cd: 220, dur: 64, lock: 24, fire: 38, kind: 'ring',   ohk: false },
  { id: 'A06', weight: 14, cd: 260, dur: 68, lock: 24, fire: 40, kind: 'summon', ohk: false },
  { id: 'A07', weight: 12, cd: 420, dur: 84, lock: 32, fire: 54, kind: 'beam',   ohk: true  },
];

function getAttackDeckForBoss(bossId) {
  const canonical = CANONICAL_BOSS_ATTACK_SPECS[bossId];
  if (canonical) {
    return ['A01', 'A02', 'A03', 'A04', 'A05', 'A06', 'A07']
      .map((id) => canonical[id])
      .filter(Boolean);
  }
  return GENERIC_ATTACK_DECK;
}

function pickBossAttack(state, boss, director, allowOhk) {
  const deck = getAttackDeckForBoss(boss.bossId);
  let totalW = 0;
  const cands = [];
  for (let i = 0; i < deck.length; i++) {
    const spec = deck[i];
    if (isExcelSlotTbd(boss.bossId, spec.id)) {
      if (spec.id !== 'A01') continue;
    }
    if ((boss.deckCooldowns[spec.id] || 0) > 0) continue;
    if (spec.ohk && (!allowOhk || director.globalOhkCooldownFrames > 0)) continue;
    cands.push(spec);
    totalW += spec.weight;
  }
  if (cands.length === 0) return deck[0];
  let r = state.rng() * totalW;
  for (let i = 0; i < cands.length; i++) {
    r -= cands[i].weight;
    if (r <= 0) return cands[i];
  }
  return cands[0];
}

function getBossProjPackAndKey(boss, atkId, fallbackIdx = 0) {
  if (boss.isInsect || boss.isSecretBoss) {
    if (boss.secretKind === 'storm' && boss.projKeys?.length) {
      return {
        packKey: boss.packKey,
        spriteKey: boss.projKeys[fallbackIdx % boss.projKeys.length],
      };
    }
    return { packKey: null, spriteKey: null };
  }
  const keys = boss.projKeys || [];
  if (keys.length === 0) return { packKey: boss.packKey, spriteKey: null };
  const exact = keys.find((k) => k.startsWith(`${atkId}_`));
  if (exact) return { packKey: boss.packKey, spriteKey: exact };
  return {
    packKey: boss.packKey,
    spriteKey: keys[fallbackIdx % keys.length],
  };
}

function beginBossAttack(state, boss, director, spec) {
  const p = state.player;
  const hasteMult = boss.hasteFrames > 0 ? 0.75 : 1.0;
  const cadence = (boss.phase2 ? 0.78 : 1.0) * hasteMult;

  boss.attackState = 'casting';
  boss.attackId = spec.id;
  boss.castTick = 0;
  boss.castFiredSubSteps = 0;
  boss.castDuration = Math.max(38, Math.round(spec.dur * cadence));
  boss.castLockTick = Math.round(spec.lock * cadence);
  boss.castFireTick = Math.round(spec.fire * cadence);
  boss.castAngle = Math.atan2(p.y - boss.y, p.x - boss.x);
  boss.castTargetX = p.x;
  boss.castTargetY = p.y;
  boss.facingDir = angleToDir8(Math.cos(boss.castAngle), Math.sin(boss.castAngle));
  boss.deckCooldowns[spec.id] = Math.round(spec.cd * cadence);
  boss.chargeActive = false;

  if (spec.ohk) director.globalOhkCooldownFrames = 600;
  const dmgBase = 16 + Math.round(director.wave * 1.1) + director.ngPlus * 12;
  const dmg = Math.round(dmgBase * (spec.dmgMult || 1.0));

  if (spec.effectKind) {
    const label = `${boss.displayName}: ${spec.name}`;
    const ek = spec.effectKind;
    if (ek === 'frost_lance' || ek === 'moonhowl_sonic_beam' || ek === 'ronin_yumi_ohk' || ek === 'isoka_red_ace_ohk' || ek === 'wobble_tomato_ohk' || ek === 'honeybear_letter_ohk' || ek === 'vespa_royal_stinger_ohk' || ek === 'vespa_stinger_shot' || ek === 'lina_magma_line') {
      spawnTelegraphHitbox(state, {
        owner: 'enemy', sourceEntityId: boss.id, bossId: boss.bossId, attackId: spec.id,
        shape: { kind: 'capsule', x: boss.x, y: boss.y, length: spec.rangePx || 520, radius: Math.max(20, spec.halfW || 28), angle: boss.castAngle },
        lockFrame: boss.castLockTick, activeStartFrame: boss.castFireTick, activeEndFrame: boss.castFireTick + 10,
        totalFrames: boss.castDuration,
        damage: ek.includes('ohk') ? Math.round(dmgBase * 2.2) : dmg,
        isOhk: Boolean(spec.ohk), statusEffect: spec.status || null, label,
        trackPlayer: true,
      });
    } else if (ek === 'frost_orb_shatter') {
      const tx = boss.x + Math.cos(boss.castAngle) * Math.min(spec.rangePx || 420, Math.hypot(p.x - boss.x, p.y - boss.y));
      const ty = boss.y + Math.sin(boss.castAngle) * Math.min(spec.rangePx || 420, Math.hypot(p.x - boss.x, p.y - boss.y));
      spawnTelegraphHitbox(state, {
        owner: 'enemy', sourceEntityId: boss.id, bossId: boss.bossId, attackId: spec.id,
        shape: { kind: 'circle', x: tx, y: ty, radius: spec.aoeR || 180 },
        lockFrame: boss.castLockTick, activeStartFrame: boss.castFireTick, activeEndFrame: boss.castFireTick + 4,
        totalFrames: boss.castFireTick + 8, damage: 0, label, trackPlayer: false,
      });
    } else if (ek === 'frost_ring' || ek === 'wobble_barrel_spin' || ek === 'wobble_seismic_slam' || ek === 'honeybear_nova_bees' || ek === 'lina_phoenix_ohk' || ek === 'lina_sunburst_ring' || ek === 'isoka_blessed_hammer') {
      spawnTelegraphHitbox(state, {
        owner: 'enemy', sourceEntityId: boss.id, bossId: boss.bossId, attackId: spec.id,
        shape: { kind: 'ring_arc', x: boss.x, y: boss.y, innerRadius: ek === 'frost_ring' ? 92 : 16, outerRadius: Math.min(260, spec.aoeR || 190), angle: 0, halfAngle: Math.PI },
        lockFrame: boss.castLockTick, activeStartFrame: boss.castFireTick, activeEndFrame: boss.castFireTick + 10,
        totalFrames: boss.castDuration, damage: ek === 'frost_ring' || ek === 'wobble_seismic_slam' || ek === 'wobble_barrel_spin' || ek === 'honeybear_nova_bees' ? dmg : 0,
        isOhk: Boolean(spec.ohk), statusEffect: spec.status || null, label, trackPlayer: false,
      });
    } else if (ek === 'frost_barrier_cage' || ek === 'frost_blizzard' || ek === 'lina_meteor_shower' || ek === 'lina_light_strike' || ek === 'wobble_tomato_drop' || ek === 'honeybear_thrown_pot' || ek === 'honeybear_drum_rings') {
      spawnTelegraphHitbox(state, {
        owner: 'enemy', sourceEntityId: boss.id, bossId: boss.bossId, attackId: spec.id,
        shape: { kind: 'circle', x: p.x, y: p.y, radius: spec.aoeR || 140 },
        lockFrame: boss.castLockTick, activeStartFrame: boss.castFireTick, activeEndFrame: boss.castFireTick + 8,
        totalFrames: boss.castDuration, damage: ek === 'lina_light_strike' ? dmg : 0,
        statusEffect: spec.status || null, label, trackPlayer: true,
      });
    } else if (ek === 'frost_central_crystal') {
      const cx = state.arenaW * 0.5;
      const cy = state.arenaH * 0.48;
      boss.castTargetX = cx;
      boss.castTargetY = cy;
      spawnTelegraphHitbox(state, {
        owner: 'enemy', sourceEntityId: boss.id, bossId: boss.bossId, attackId: spec.id,
        shape: { kind: 'circle', x: cx, y: cy, radius: spec.aoeR || 165 },
        lockFrame: boss.castLockTick, activeStartFrame: boss.castFireTick, activeEndFrame: boss.castFireTick + 14,
        totalFrames: boss.castDuration, damage: Math.round(dmgBase * 2.2), isOhk: true, statusEffect: 'CHILL', label, trackPlayer: false,
      });
    } else if (ek === 'ronin_iaijutsu' || ek === 'ronin_omnislash' || ek === 'isoka_crimson_lunge' || ek === 'moonhowl_pounce' || ek === 'moonhowl_double_claw' || ek === 'moonhowl_bloodmoon_ohk' || ek === 'wobble_mallet_swipe' || ek === 'honeybear_fury_swipes' || ek === 'honeybear_honeypot_uppercut' || ek === 'vespa_stinger_lunge' || ek === 'vespa_triple_dash') {
      spawnTelegraphHitbox(state, {
        owner: 'enemy', sourceEntityId: boss.id, bossId: boss.bossId, attackId: spec.id,
        shape: { kind: 'capsule', x: boss.x, y: boss.y, length: Math.min(440, spec.rangePx || 280), radius: Math.max(24, spec.halfW || 38), angle: boss.castAngle },
        lockFrame: boss.castLockTick, activeStartFrame: boss.castFireTick, activeEndFrame: boss.castFireTick + 12,
        totalFrames: boss.castDuration, damage: dmg, isOhk: Boolean(spec.ohk), statusEffect: spec.status || null, label, trackPlayer: true,
      });
    }
    return;
  }

  // Remaining bosses (Waves 14-31)
  if (spec.kind === 'cone') {
    spawnTelegraphHitbox(state, {
      owner: 'enemy', sourceEntityId: boss.id, bossId: boss.bossId, attackId: spec.id,
      shape: { kind: 'ring_arc', x: boss.x, y: boss.y, innerRadius: 24, outerRadius: 215, angle: boss.castAngle, halfAngle: 0.56 },
      lockFrame: boss.castLockTick, activeStartFrame: boss.castFireTick, activeEndFrame: boss.castFireTick + 10,
      totalFrames: boss.castDuration, damage: Math.round(dmgBase * 1.25), label: `${boss.displayName} Cleave`, trackPlayer: true,
    });
  } else if (spec.kind === 'lunge') {
    spawnTelegraphHitbox(state, {
      owner: 'enemy', sourceEntityId: boss.id, bossId: boss.bossId, attackId: spec.id,
      shape: { kind: 'capsule', x: boss.x, y: boss.y, length: 260, radius: 42, angle: boss.castAngle },
      lockFrame: boss.castLockTick, activeStartFrame: boss.castFireTick, activeEndFrame: boss.castFireTick + 12,
      totalFrames: boss.castDuration, damage: Math.round(dmgBase * 1.3), label: `${boss.displayName} Lunge`, trackPlayer: true,
    });
  } else if (spec.kind === 'ring') {
    spawnTelegraphHitbox(state, {
      owner: 'enemy', sourceEntityId: boss.id, bossId: boss.bossId, attackId: spec.id,
      shape: { kind: 'ring_arc', x: boss.x, y: boss.y, innerRadius: 85, outerRadius: 230, angle: 0, halfAngle: Math.PI },
      lockFrame: boss.castLockTick, activeStartFrame: boss.castFireTick, activeEndFrame: boss.castFireTick + 10,
      totalFrames: boss.castDuration, damage: Math.round(dmgBase * 1.15), label: `${boss.displayName} Nova`, trackPlayer: false,
    });
  } else if (spec.kind === 'beam') {
    spawnTelegraphHitbox(state, {
      owner: 'enemy', sourceEntityId: boss.id, bossId: boss.bossId, attackId: spec.id,
      shape: { kind: 'capsule', x: boss.x, y: boss.y, length: 560, radius: 36, angle: boss.castAngle },
      lockFrame: boss.castLockTick, activeStartFrame: boss.castFireTick, activeEndFrame: boss.castFireTick + 14,
      totalFrames: boss.castDuration, damage: Math.round(dmgBase * 2.1), isOhk: true, label: `${boss.displayName} Beam`, trackPlayer: true,
    });
  }
}

function spawnCanonicalBossProj(state, boss, spec, opts) {
  return spawnProjectile(state, {
    owner: 'enemy',
    kind: opts.kind || 'boss_attack',
    packKey: boss.packKey,
    spriteKey: opts.spriteKey ?? spec.spriteKey,
    bossId: boss.bossId,
    attackId: spec.id,
    element: boss.element || 'physical',
    colorHex: opts.colorHex || boss.accentHex,
    statusEffect: opts.statusEffect ?? spec.status ?? null,
    statusFrames: opts.statusFrames || 120,
    cellW: opts.cellW ?? spec.cellW ?? 0.95,
    cellH: opts.cellH ?? spec.cellH ?? 1.4,
    isOhk: Boolean(spec.ohk || opts.isOhk),
    ...opts,
  });
}

function executeCanonicalBossRelease(state, boss, director, spec) {
  const p = state.player;
  const dmgBase = 14 + Math.round(director.wave * 0.9) + director.ngPlus * 10;
  const dmg = Math.round(dmgBase * (spec.dmgMult || 1.0));
  const ang = boss.castAngle;
  const ek = spec.effectKind;

  // --- FROST (A01 - A07) ---
  if (ek === 'frost_lance') {
    const count = boss.phase2 ? 3 : 1;
    for (let i = 0; i < count; i++) {
      const a = ang + (count === 3 ? (i - 1) * 0.2 : 0);
      spawnCanonicalBossProj(state, boss, spec, {
        x: boss.x + Math.cos(a) * 32, y: boss.y + Math.sin(a) * 32,
        vx: Math.cos(a) * spec.speed, vy: Math.sin(a) * spec.speed,
        radius: 13, damage: dmg, maxRangePx: spec.rangePx, maxLifeFrames: 120,
      });
    }
    return;
  }
  if (ek === 'frost_orb_shatter') {
    spawnCanonicalBossProj(state, boss, spec, {
      x: boss.x + Math.cos(ang) * 28, y: boss.y + Math.sin(ang) * 28,
      vx: Math.cos(ang) * spec.speed, vy: Math.sin(ang) * spec.speed,
      radius: 18, damage: dmg, maxRangePx: spec.rangePx, maxLifeFrames: 95,
      shatterOnEnd: true, shatterRadius: spec.aoeR, shatterDamage: Math.round(dmg * 1.15),
    });
    return;
  }
  if (ek === 'frost_ring') {
    spawnAttackZone(state, {
      kind: 'frost_ring_fx', bossId: 'frost', attackId: 'A03',
      x: boss.x, y: boss.y, radius: spec.aoeR, damage: 0, maxLifeFrames: 34, visualOnly: true, colorHex: '#7dd3fc',
    });
    return;
  }
  if (ek === 'frost_barrier_cage') {
    spawnAttackZone(state, {
      kind: 'frost_barrier_cage', bossId: 'frost', attackId: 'A04',
      x: boss.castTargetX, y: boss.castTargetY, radius: 170, damage: Math.round(dmg * 0.7),
      rotSpeed: 0.015, maxLifeFrames: 360, warmupFrames: 10, colorHex: '#38bdf8',
    });
    return;
  }
  if (ek === 'frost_blizzard') {
    spawnAttackZone(state, {
      kind: 'frost_blizzard', bossId: 'frost', attackId: 'A05',
      x: boss.castTargetX, y: boss.castTargetY, radius: spec.aoeR, damage: Math.round(dmg * 0.65),
      tickInterval: 28, maxLifeFrames: 600, warmupFrames: 12, statusEffect: 'CHILL', statusFrames: 120, colorHex: '#bae6fd',
    });
    return;
  }
  if (ek === 'frost_ice_spikes') {
    for (let s = 1; s <= 5; s++) {
      const dist = s * 86;
      spawnAttackZone(state, {
        kind: 'frost_ice_spire', bossId: 'frost', attackId: 'A06',
        x: Math.max(state.marginX + 36, Math.min(state.arenaW - state.marginX - 36, boss.x + Math.cos(ang) * dist)),
        y: Math.max(state.marginY + 36, Math.min(state.arenaH - 64, boss.y + Math.sin(ang) * dist)),
        radius: 32, damage: Math.round(dmg * 0.8), tickInterval: 34, maxLifeFrames: 600,
        warmupFrames: s * 6, statusEffect: 'CHILL', statusFrames: 120, colorHex: '#7dd3fc',
      });
    }
    return;
  }
  if (ek === 'frost_central_crystal') {
    const cx = boss.castTargetX || state.arenaW * 0.5;
    const cy = boss.castTargetY || state.arenaH * 0.48;
    spawnAttackZone(state, {
      kind: 'frost_crystal_ohk', bossId: 'frost', attackId: 'A07',
      x: cx, y: cy, radius: spec.aoeR, damage: dmg, hitOnce: true, maxLifeFrames: 48, visualOnly: true, colorHex: '#e0f2fe',
    });
    for (let k = 0; k < 8; k++) {
      const a = (Math.PI * 2 * k) / 8;
      spawnCanonicalBossProj(state, boss, spec, {
        isFragment: true, fragmentIndex: k,
        x: cx, y: cy, vx: Math.cos(a) * 5.2, vy: Math.sin(a) * 5.2,
        radius: 13, damage: Math.round(dmg * 0.9), maxRangePx: 360, maxLifeFrames: 80,
        cellW: 1.55, cellH: 2.3, isOhk: true,
      });
    }
    return;
  }

  // --- RONIN (A01 - A07) ---
  if (ek === 'ronin_iaijutsu') {
    boss.chargeActive = true;
    boss.vx = Math.cos(ang) * 14.5;
    boss.vy = Math.sin(ang) * 14.5;
    spawnCanonicalBossProj(state, boss, spec, {
      x: boss.x + Math.cos(ang) * 24, y: boss.y + Math.sin(ang) * 24,
      vx: Math.cos(ang) * 7.5, vy: Math.sin(ang) * 7.5, radius: 14, damage: dmg, maxRangePx: 320, maxLifeFrames: 50,
    });
    return;
  }
  if (ek === 'ronin_windslash') {
    boss.chargeActive = true;
    boss.vx = Math.cos(ang) * 7.5;
    boss.vy = Math.sin(ang) * 7.5;
    spawnCanonicalBossProj(state, boss, spec, {
      x: boss.x + Math.cos(ang) * 26, y: boss.y + Math.sin(ang) * 26,
      vx: Math.cos(ang) * spec.speed, vy: Math.sin(ang) * spec.speed, radius: 14, damage: dmg, maxRangePx: spec.rangePx, maxLifeFrames: 85,
    });
    return;
  }
  if (ek === 'ronin_triple_windslash') {
    const stepA = Math.atan2(p.y - boss.y, p.x - boss.x);
    spawnCanonicalBossProj(state, boss, spec, {
      x: boss.x + Math.cos(stepA) * 26, y: boss.y + Math.sin(stepA) * 26,
      vx: Math.cos(stepA) * spec.speed, vy: Math.sin(stepA) * spec.speed, radius: 14, damage: dmg, maxRangePx: spec.rangePx, maxLifeFrames: 85,
    });
    return;
  }
  if (ek === 'ronin_shuriken_cone') {
    for (let i = 0; i < 6; i++) {
      const a = ang + ((i - 2.5) / 2.5) * (Math.PI * 0.45);
      spawnCanonicalBossProj(state, boss, spec, {
        x: boss.x + Math.cos(a) * 22, y: boss.y + Math.sin(a) * 22,
        vx: Math.cos(a) * spec.speed, vy: Math.sin(a) * spec.speed,
        radius: 10, spin: 0.25, damage: dmg, maxRangePx: spec.rangePx, maxLifeFrames: 75,
      });
    }
    return;
  }
  if (ek === 'ronin_omnislash') {
    const da = Math.atan2(p.y - boss.y, p.x - boss.x);
    boss.chargeActive = true;
    boss.vx = Math.cos(da) * 13.0;
    boss.vy = Math.sin(da) * 13.0;
    spawnCanonicalBossProj(state, boss, spec, {
      x: boss.x + Math.cos(da) * 20, y: boss.y + Math.sin(da) * 20,
      vx: Math.cos(da) * 6.5, vy: Math.sin(da) * 6.5, radius: 14, damage: dmg, maxRangePx: 220, maxLifeFrames: 40,
    });
    return;
  }
  if (ek === 'ronin_caltrops') {
    for (let i = 0; i < 6; i++) {
      const a = ang + (i - 2.5) * 0.26;
      spawnCanonicalBossProj(state, boss, spec, {
        x: boss.x, y: boss.y, vx: Math.cos(a) * spec.speed, vy: Math.sin(a) * spec.speed,
        radius: 9, damage: dmg, maxRangePx: 180 + (i % 3) * 85, maxLifeFrames: 55,
        spawnZoneOnEnd: {
          kind: 'ronin_caltrops', bossId: 'ronin', attackId: 'A06', packKey: boss.packKey, spriteKey: 'A06_FLOOR_CALTROP_SPIKE',
          radius: 46, damage: Math.round(dmg * 0.55), tickInterval: 34, maxLifeFrames: 600, statusEffect: 'SLOW', colorHex: '#f43f5e',
        },
      });
    }
    return;
  }
  if (ek === 'ronin_yumi_ohk') {
    spawnCanonicalBossProj(state, boss, spec, {
      x: boss.x + Math.cos(ang) * 28, y: boss.y + Math.sin(ang) * 28,
      vx: Math.cos(ang) * spec.speed, vy: Math.sin(ang) * spec.speed,
      radius: 15, damage: dmg, maxRangePx: spec.rangePx, maxLifeFrames: 65, pierceLeft: 3, isOhk: true,
    });
    return;
  }

  // --- ISOKA (A01 - A07) ---
  if (ek === 'isoka_razor_card') {
    boss.plantedThrowCount = (boss.plantedThrowCount || 0) + 1;
    const planted = (state.zones || []).filter((z) => z.kind === 'isoka_planted_card');
    if (planted.length >= 5) {
      // Recall all 5 planted cards back toward Isoka
      for (let idx = state.zones.length - 1; idx >= 0; idx--) {
        const z = state.zones[idx];
        if (z.kind !== 'isoka_planted_card') continue;
        const aBack = Math.atan2(boss.y - z.y, boss.x - z.x);
        spawnCanonicalBossProj(state, boss, spec, {
          x: z.x, y: z.y, vx: Math.cos(aBack) * 10.2, vy: Math.sin(aBack) * 10.2,
          radius: 10, damage: dmg, maxRangePx: 640, maxLifeFrames: 85, spin: 0.2,
        });
        state.zones.splice(idx, 1);
      }
    }
    spawnCanonicalBossProj(state, boss, spec, {
      x: boss.x + Math.cos(ang) * 24, y: boss.y + Math.sin(ang) * 24,
      vx: Math.cos(ang) * spec.speed, vy: Math.sin(ang) * spec.speed,
      radius: 10, damage: dmg, maxRangePx: spec.rangePx, maxLifeFrames: 65, plantOnEnd: true,
    });
    return;
  }
  if (ek === 'isoka_fan_cards') {
    for (let i = 0; i < 5; i++) {
      const a = ang + (i - 2) * 0.21;
      spawnCanonicalBossProj(state, boss, spec, {
        x: boss.x + Math.cos(a) * 24, y: boss.y + Math.sin(a) * 24,
        vx: Math.cos(a) * spec.speed, vy: Math.sin(a) * spec.speed,
        radius: 10, damage: dmg, maxRangePx: spec.rangePx, maxLifeFrames: 95,
      });
    }
    return;
  }
  if (ek === 'isoka_blessed_hammer') {
    for (let i = 0; i < 9; i++) {
      const a = (Math.PI * 2 * i) / 9;
      spawnCanonicalBossProj(state, boss, spec, {
        x: boss.x, y: boss.y, vx: Math.cos(a) * spec.speed, vy: Math.sin(a) * spec.speed,
        radius: 11, spin: 0.28, damage: dmg, maxRangePx: spec.aoeR, maxLifeFrames: 90,
      });
    }
    return;
  }
  if (ek === 'isoka_crimson_lunge') {
    boss.chargeActive = true;
    boss.vx = Math.cos(ang) * 13.5;
    boss.vy = Math.sin(ang) * 13.5;
    spawnCanonicalBossProj(state, boss, spec, {
      x: boss.x + Math.cos(ang) * 22, y: boss.y + Math.sin(ang) * 22,
      vx: Math.cos(ang) * 7.8, vy: Math.sin(ang) * 7.8, radius: 13, damage: dmg, maxRangePx: spec.rangePx, maxLifeFrames: 50,
    });
    return;
  }
  if (ek === 'isoka_bungee_turn') {
    spawnCanonicalBossProj(state, boss, spec, {
      x: boss.x + Math.cos(ang) * 24, y: boss.y + Math.sin(ang) * 24,
      vx: Math.cos(ang) * spec.speed, vy: Math.sin(ang) * spec.speed,
      radius: 11, damage: dmg, bungeeTurnsLeft: 4, bungeeLegRange: 260, maxLifeFrames: 165, spin: 0.22,
    });
    return;
  }
  if (ek === 'isoka_bungee_wall') {
    const perp = ang + Math.PI * 0.5;
    const cx = boss.castTargetX;
    const cy = boss.castTargetY;
    const x1 = cx + Math.cos(perp) * 115;
    const y1 = cy + Math.sin(perp) * 115;
    const x2 = cx - Math.cos(perp) * 115;
    const y2 = cy - Math.sin(perp) * 115;
    spawnAttackZone(state, {
      kind: 'isoka_bungee_wall', bossId: 'isoka', attackId: 'A06', packKey: boss.packKey, spriteKey: spec.spriteKey,
      x: x1, y: y1, x2, y2, radius: 14, damage: Math.round(dmg * 0.8), maxLifeFrames: 900, warmupFrames: 12,
      statusEffect: 'ROOT', statusFrames: 60, colorHex: '#f472b6',
    });
    return;
  }
  if (ek === 'isoka_red_ace_ohk') {
    spawnCanonicalBossProj(state, boss, spec, {
      x: boss.x + Math.cos(ang) * 28, y: boss.y + Math.sin(ang) * 28,
      vx: Math.cos(ang) * spec.speed, vy: Math.sin(ang) * spec.speed,
      radius: 14, damage: dmg, maxRangePx: spec.rangePx, maxLifeFrames: 65, isOhk: true,
    });
    return;
  }

  // --- MOONHOWL (A01 - A07) ---
  if (ek === 'moonhowl_chakram') {
    for (const off of [-0.24, 0, 0.24]) {
      const a = ang + off;
      spawnCanonicalBossProj(state, boss, spec, {
        x: boss.x + Math.cos(a) * 24, y: boss.y + Math.sin(a) * 24,
        vx: Math.cos(a) * spec.speed, vy: Math.sin(a) * spec.speed,
        radius: 12, damage: dmg, boomerangAtFrame: 36, casterEntityId: boss.id, maxLifeFrames: 82, spin: 0.25,
      });
    }
    return;
  }
  if (ek === 'moonhowl_sonic_beam') {
    for (let i = 0; i < 3; i++) {
      const a = ang + (i - 1) * 0.08;
      spawnCanonicalBossProj(state, boss, spec, {
        x: boss.x + Math.cos(a) * 28, y: boss.y + Math.sin(a) * 28,
        vx: Math.cos(a) * spec.speed, vy: Math.sin(a) * spec.speed,
        radius: 15, damage: dmg, maxRangePx: spec.rangePx, maxLifeFrames: 75,
      });
    }
    return;
  }
  if (ek === 'moonhowl_pounce') {
    boss.chargeActive = true;
    boss.vx = Math.cos(ang) * 14.0;
    boss.vy = Math.sin(ang) * 14.0;
    spawnCanonicalBossProj(state, boss, spec, {
      x: boss.x + Math.cos(ang) * 24, y: boss.y + Math.sin(ang) * 24,
      vx: Math.cos(ang) * 7.2, vy: Math.sin(ang) * 7.2, radius: 15, damage: dmg, maxRangePx: 260, maxLifeFrames: 42,
    });
    return;
  }
  if (ek === 'moonhowl_double_claw') {
    boss.chargeActive = true;
    boss.vx = Math.cos(ang) * 10.5;
    boss.vy = Math.sin(ang) * 10.5;
    for (const off of [-0.18, 0.18]) {
      const a = ang + off;
      spawnCanonicalBossProj(state, boss, spec, {
        x: boss.x + Math.cos(a) * 24, y: boss.y + Math.sin(a) * 24,
        vx: Math.cos(a) * spec.speed, vy: Math.sin(a) * spec.speed,
        radius: 14, damage: dmg, maxRangePx: 340, maxLifeFrames: 52,
      });
    }
    return;
  }
  if (ek === 'moonhowl_haste_aura') {
    boss.hasteFrames = 600;
    spawnFloatText(state, boss.x, boss.y - 46, 'ECLIPSE HASTE!', '#c084fc', 1.2, 48);
    spawnAttackZone(state, {
      kind: 'moonhowl_eclipse_aura', bossId: 'moonhowl', attackId: 'A05', packKey: boss.packKey, spriteKey: spec.spriteKey,
      x: boss.x, y: boss.y, radius: 130, damage: dmg, hitOnce: true, maxLifeFrames: 42, colorHex: '#94a3b8',
    });
    return;
  }
  if (ek === 'moonhowl_starfall') {
    for (let i = 0; i < 7; i++) {
      const a = (Math.PI * 2 * i) / 7;
      const sx = Math.max(state.marginX + 60, Math.min(state.arenaW - state.marginX - 60, boss.castTargetX + Math.cos(a) * (i === 0 ? 0 : 120)));
      const sy = Math.max(state.marginY + 60, Math.min(state.arenaH - 80, boss.castTargetY + Math.sin(a) * (i === 0 ? 0 : 120)));
      spawnAttackZone(state, {
        kind: 'astral_starfall', bossId: 'moonhowl', attackId: 'A06', packKey: boss.packKey, spriteKey: spec.spriteKey,
        x: sx, y: sy, radius: 74, damage: dmg, hitOnce: true, warmupFrames: 24 + i * 5, maxLifeFrames: 64 + i * 5, colorHex: '#cbd5e1',
      });
    }
    return;
  }
  if (ek === 'moonhowl_bloodmoon_ohk') {
    boss.chargeActive = true;
    boss.vx = Math.cos(ang) * 16.5;
    boss.vy = Math.sin(ang) * 16.5;
    spawnCanonicalBossProj(state, boss, spec, {
      x: boss.x + Math.cos(ang) * 26, y: boss.y + Math.sin(ang) * 26,
      vx: Math.cos(ang) * spec.speed, vy: Math.sin(ang) * spec.speed,
      radius: 16, damage: dmg, maxRangePx: spec.rangePx, maxLifeFrames: 50, isOhk: true,
    });
    return;
  }

  // --- LINA REVERSE (A01 - A07 per lina_7_attacks_contracts.json + Sandbox) ---
  if (ek === 'lina_greatwave') {
    spawnCanonicalBossProj(state, boss, spec, {
      x: boss.x + Math.cos(ang) * 28, y: boss.y + Math.sin(ang) * 28,
      vx: Math.cos(ang) * spec.speed, vy: Math.sin(ang) * spec.speed,
      radius: 18, damage: dmg, maxRangePx: spec.rangePx, maxLifeFrames: 75,
    });
    return;
  }
  if (ek === 'lina_sunburst_ring') {
    for (let i = 0; i < 10; i++) {
      const a = (Math.PI * 2 * i) / 10;
      spawnCanonicalBossProj(state, boss, spec, {
        x: boss.x, y: boss.y, vx: Math.cos(a) * spec.speed, vy: Math.sin(a) * spec.speed,
        radius: 13, damage: dmg, maxRangePx: spec.aoeR, maxLifeFrames: 100,
      });
    }
    return;
  }
  if (ek === 'lina_magma_line') {
    for (let i = 1; i <= 8; i++) {
      const dist = i * 62;
      spawnAttackZone(state, {
        kind: 'lina_magma_crater', bossId: 'lina_reverse', attackId: 'A03',
        x: Math.max(state.marginX + 36, Math.min(state.arenaW - state.marginX - 36, boss.x + Math.cos(ang) * dist)),
        y: Math.max(state.marginY + 36, Math.min(state.arenaH - 64, boss.y + Math.sin(ang) * dist)),
        radius: 52, damage: Math.round(dmg * 0.75), tickInterval: 30, maxLifeFrames: 180, warmupFrames: i * 4,
        statusEffect: 'BURN', colorHex: '#fb923c',
      });
    }
    return;
  }
  if (ek === 'lina_meteor_shower') {
    spawnAttackZone(state, {
      kind: 'lina_meteor_zone', bossId: 'lina_reverse', attackId: 'A04', packKey: boss.packKey, spriteKey: spec.spriteKey,
      x: boss.castTargetX, y: boss.castTargetY, radius: spec.aoeR, damage: Math.round(dmg * 0.7), tickInterval: 34,
      maxLifeFrames: 600, warmupFrames: 14, statusEffect: 'BURN', colorHex: '#f97316',
    });
    for (let m = 0; m < 4; m++) {
      const a = (Math.PI * 2 * m) / 4;
      spawnCanonicalBossProj(state, boss, spec, {
        x: boss.castTargetX + Math.cos(a) * 90, y: Math.max(state.marginY + 12, boss.castTargetY - 220),
        vx: 0, vy: 5.5, radius: 14, damage: dmg, maxRangePx: 230, maxLifeFrames: 45,
      });
    }
    return;
  }
  if (ek === 'lina_light_strike') {
    spawnAttackZone(state, {
      kind: 'lina_light_strike', bossId: 'lina_reverse', attackId: 'A05', packKey: boss.packKey, spriteKey: spec.spriteKey,
      x: boss.castTargetX, y: boss.castTargetY, radius: spec.aoeR, damage: dmg, hitOnce: true,
      maxLifeFrames: 120, warmupFrames: 10, statusEffect: 'BURN', colorHex: '#facc15',
    });
    return;
  }
  if (ek === 'lina_sunlance_5way') {
    for (let i = -2; i <= 2; i++) {
      const a = ang + i * 0.14;
      spawnCanonicalBossProj(state, boss, spec, {
        x: boss.x + Math.cos(a) * 28, y: boss.y + Math.sin(a) * 28,
        vx: Math.cos(a) * spec.speed, vy: Math.sin(a) * spec.speed,
        radius: 13, damage: dmg, maxRangePx: spec.rangePx, maxLifeFrames: 100,
      });
    }
    return;
  }
  if (ek === 'lina_phoenix_ohk') {
    spawnAttackZone(state, {
      kind: 'lina_phoenix_ohk', bossId: 'lina_reverse', attackId: 'A07', packKey: boss.packKey, spriteKey: spec.spriteKey,
      x: boss.x, y: boss.y, radius: spec.aoeR, damage: dmg, hitOnce: true, maxLifeFrames: 48, statusEffect: 'BURN', colorHex: '#fb923c',
    });
    for (let k = 0; k < 12; k++) {
      const a = (Math.PI * 2 * k) / 12;
      spawnCanonicalBossProj(state, boss, spec, {
        x: boss.x, y: boss.y, vx: Math.cos(a) * 6.2, vy: Math.sin(a) * 6.2,
        radius: 14, damage: Math.round(dmg * 0.75), maxRangePx: 440, maxLifeFrames: 80, isOhk: true,
      });
    }
    return;
  }

  // --- WOBBLE (A01 - A07) ---
  if (ek === 'wobble_mallet_swipe') {
    boss.chargeActive = true;
    boss.vx = Math.cos(ang) * 9.5;
    boss.vy = Math.sin(ang) * 9.5;
    spawnCanonicalBossProj(state, boss, spec, {
      x: boss.x + Math.cos(ang) * 20, y: boss.y + Math.sin(ang) * 20,
      vx: Math.cos(ang) * 5.2, vy: Math.sin(ang) * 5.2, radius: 14, damage: dmg, maxRangePx: spec.rangePx, maxLifeFrames: 38,
    });
    return;
  }
  if (ek === 'wobble_barrel_spin') {
    for (let k = 0; k < 6; k++) {
      const a = (Math.PI * 2 * k) / 6;
      spawnCanonicalBossProj(state, boss, spec, {
        x: boss.x, y: boss.y, vx: Math.cos(a) * 5.0, vy: Math.sin(a) * 5.0,
        radius: 13, spin: 0.3, damage: dmg, maxRangePx: spec.aoeR + 40, maxLifeFrames: 42,
      });
    }
    return;
  }
  if (ek === 'wobble_mallet_throw') {
    spawnCanonicalBossProj(state, boss, spec, {
      x: boss.x + Math.cos(ang) * 24, y: boss.y + Math.sin(ang) * 24,
      vx: Math.cos(ang) * spec.speed, vy: Math.sin(ang) * spec.speed,
      radius: 15, spin: 0.3, damage: dmg, boomerangAtFrame: 34, casterEntityId: boss.id, maxLifeFrames: 78,
    });
    return;
  }
  if (ek === 'wobble_seismic_slam') {
    const distP = Math.hypot(p.x - boss.x, p.y - boss.y);
    if (distP < 220) {
      const pa = Math.atan2(p.y - boss.y, p.x - boss.x);
      p.x = Math.max(state.marginX + 24, Math.min(state.arenaW - state.marginX - 24, p.x + Math.cos(pa) * 48));
      p.y = Math.max(state.marginY + 24, Math.min(state.arenaH - 60, p.y + Math.sin(pa) * 48));
    }
    for (let k = 0; k < 8; k++) {
      const a = (Math.PI * 2 * k) / 8;
      spawnCanonicalBossProj(state, boss, spec, {
        x: boss.x, y: boss.y, vx: Math.cos(a) * 5.8, vy: Math.sin(a) * 5.8,
        radius: 13, damage: dmg, maxRangePx: spec.aoeR + 20, maxLifeFrames: 44,
      });
    }
    return;
  }
  if (ek === 'wobble_tomato_drop') {
    spawnCanonicalBossProj(state, boss, spec, {
      x: boss.x + Math.cos(ang) * 24, y: boss.y + Math.sin(ang) * 24,
      vx: Math.cos(ang) * spec.speed, vy: Math.sin(ang) * spec.speed,
      radius: 14, damage: dmg, maxRangePx: Math.min(spec.rangePx, Math.hypot(boss.castTargetX - boss.x, boss.castTargetY - boss.y) + 24),
      maxLifeFrames: 60,
      spawnZoneOnEnd: {
        kind: 'wobble_tomato_puddle', bossId: 'wobble', attackId: 'A05', packKey: boss.packKey, spriteKey: spec.spriteKey,
        radius: spec.aoeR, damage: Math.round(dmg * 0.55), tickInterval: 36, maxLifeFrames: 360, statusEffect: 'SLOW', colorHex: '#a855f7',
      },
    });
    return;
  }
  if (ek === 'wobble_triple_slam') {
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI * 2 * i) / 6;
      const sx = Math.max(state.marginX + 50, Math.min(state.arenaW - state.marginX - 50, boss.x + Math.cos(a) * 165));
      const sy = Math.max(state.marginY + 50, Math.min(state.arenaH - 70, boss.y + Math.sin(a) * 165));
      spawnAttackZone(state, {
        kind: 'wobble_slam_ring', bossId: 'wobble', attackId: 'A06', packKey: boss.packKey, spriteKey: spec.spriteKey,
        x: sx, y: sy, radius: spec.aoeR, damage: dmg, tickInterval: 30, maxLifeFrames: 90, warmupFrames: (i % 3) * 8,
        statusEffect: 'SLOW', colorHex: '#4ade80',
      });
    }
    return;
  }
  if (ek === 'wobble_tomato_ohk') {
    spawnCanonicalBossProj(state, boss, spec, {
      x: boss.x + Math.cos(ang) * 26, y: boss.y + Math.sin(ang) * 26,
      vx: Math.cos(ang) * spec.speed, vy: Math.sin(ang) * spec.speed,
      radius: 17, spin: 0.35, damage: dmg, maxRangePx: spec.rangePx, maxLifeFrames: 55, isOhk: true,
    });
    return;
  }

  // --- HONEYBEAR (A01 - A07) ---
  if (ek === 'honeybear_fury_swipes') {
    const stepA = Math.atan2(p.y - boss.y, p.x - boss.x);
    boss.chargeActive = true;
    boss.vx = Math.cos(stepA) * 9.0;
    boss.vy = Math.sin(stepA) * 9.0;
    spawnCanonicalBossProj(state, boss, spec, {
      x: boss.x + Math.cos(stepA) * 24, y: boss.y + Math.sin(stepA) * 24,
      vx: Math.cos(stepA) * 6.0, vy: Math.sin(stepA) * 6.0, radius: 14, damage: dmg, maxRangePx: 185, maxLifeFrames: 34,
    });
    return;
  }
  if (ek === 'honeybear_rolling_jar') {
    spawnCanonicalBossProj(state, boss, spec, {
      x: boss.x + Math.cos(ang) * 24, y: boss.y + Math.sin(ang) * 24,
      vx: Math.cos(ang) * spec.speed, vy: Math.sin(ang) * spec.speed,
      radius: 15, spin: 0.25, damage: dmg, maxRangePx: spec.rangePx, maxLifeFrames: 85,
    });
    return;
  }
  if (ek === 'honeybear_honeypot_uppercut') {
    boss.chargeActive = true;
    boss.vx = Math.cos(ang) * 11.5;
    boss.vy = Math.sin(ang) * 11.5;
    spawnCanonicalBossProj(state, boss, spec, {
      x: boss.x + Math.cos(ang) * 22, y: boss.y + Math.sin(ang) * 22,
      vx: Math.cos(ang) * 6.5, vy: Math.sin(ang) * 6.5, radius: 15, damage: dmg, maxRangePx: 210, maxLifeFrames: 38,
    });
    return;
  }
  if (ek === 'honeybear_nova_bees') {
    spawnAttackZone(state, {
      kind: 'honeybear_puddle', bossId: 'honeybear', attackId: 'A04', packKey: boss.packKey, spriteKey: spec.spriteKey,
      x: boss.x, y: boss.y, radius: spec.aoeR, damage: Math.round(dmg * 0.55), tickInterval: 34, maxLifeFrames: 360, statusEffect: 'HONEYED', colorHex: '#f59e0b',
    });
    const liveSwat = state.enemies.filter((e) => !e.dead && e.isSwattableMinion).length;
    for (let b = 0; b < Math.min(3, Math.max(0, 6 - liveSwat)); b++) {
      const a = (Math.PI * 2 * b) / 3;
      state.enemies.push(createMobEntity(state, 'mob_bee', boss.x + Math.cos(a) * 65, boss.y + Math.sin(a) * 65, 1, {
        isSwattableMinion: true, bossPackKey: boss.packKey, spriteKey: spec.minionSpriteKey,
      }));
    }
    return;
  }
  if (ek === 'honeybear_thrown_pot') {
    spawnCanonicalBossProj(state, boss, spec, {
      x: boss.x + Math.cos(ang) * 24, y: boss.y + Math.sin(ang) * 24,
      vx: Math.cos(ang) * spec.speed, vy: Math.sin(ang) * spec.speed,
      radius: 15, spin: 0.2, damage: dmg, maxRangePx: Math.min(spec.rangePx, Math.hypot(boss.castTargetX - boss.x, boss.castTargetY - boss.y) + 24),
      maxLifeFrames: 60,
      spawnZoneOnEnd: {
        kind: 'honeybear_puddle', bossId: 'honeybear', attackId: 'A05', packKey: boss.packKey, spriteKey: 'A05_SPLASH_RING',
        radius: spec.aoeR, damage: Math.round(dmg * 0.55), tickInterval: 34, maxLifeFrames: 360, statusEffect: 'HONEYED', colorHex: '#fbbf24',
      },
    });
    const liveSwat = state.enemies.filter((e) => !e.dead && e.isSwattableMinion).length;
    for (let b = 0; b < Math.min(3, Math.max(0, 6 - liveSwat)); b++) {
      const a = (Math.PI * 2 * b) / 3 + 0.5;
      state.enemies.push(createMobEntity(state, 'mob_bee', boss.x + Math.cos(a) * 70, boss.y + Math.sin(a) * 70, 1, {
        isSwattableMinion: true, bossPackKey: boss.packKey, spriteKey: spec.minionSpriteKey,
      }));
    }
    return;
  }
  if (ek === 'honeybear_drum_rings') {
    for (let r = 0; r < 3; r++) {
      const a = (Math.PI * 2 * r) / 3;
      const rx = r === 0 ? boss.x : Math.max(state.marginX + 60, Math.min(state.arenaW - state.marginX - 60, p.x + Math.cos(a) * 90));
      const ry = r === 0 ? boss.y : Math.max(state.marginY + 60, Math.min(state.arenaH - 80, p.y + Math.sin(a) * 90));
      spawnAttackZone(state, {
        kind: 'honeybear_drum_ring', bossId: 'honeybear', attackId: 'A06', packKey: boss.packKey, spriteKey: spec.spriteKey,
        x: rx, y: ry, radius: spec.aoeR, damage: dmg, tickInterval: 32, maxLifeFrames: 120, warmupFrames: r * 8, statusEffect: 'SLOW', colorHex: '#f59e0b',
      });
    }
    return;
  }
  if (ek === 'honeybear_letter_ohk') {
    spawnCanonicalBossProj(state, boss, spec, {
      x: boss.x + Math.cos(ang) * 26, y: boss.y + Math.sin(ang) * 26,
      vx: Math.cos(ang) * spec.speed, vy: Math.sin(ang) * spec.speed,
      radius: 15, damage: dmg, maxRangePx: spec.rangePx, maxLifeFrames: 60, isOhk: true,
    });
    return;
  }

  // --- QUEEN VESPA (A01 - A07) ---
  if (ek === 'vespa_slinky_bees') {
    for (let i = 0; i < 3; i++) {
      const a = ang + (i - 1) * 0.18;
      spawnCanonicalBossProj(state, boss, spec, {
        x: boss.x + Math.cos(a) * 26, y: boss.y + Math.sin(a) * 26,
        vx: Math.cos(a) * spec.speed, vy: Math.sin(a) * spec.speed,
        radius: 11, damage: dmg, maxRangePx: spec.rangePx, maxLifeFrames: 110,
        loopAmp: 3.4, loopFreq: 0.24, loopPhase: (i * Math.PI * 2) / 3,
      });
    }
    return;
  }
  if (ek === 'vespa_stinger_lunge') {
    boss.chargeActive = true;
    boss.vx = Math.cos(ang) * 14.0;
    boss.vy = Math.sin(ang) * 14.0;
    spawnCanonicalBossProj(state, boss, spec, {
      x: boss.x + Math.cos(ang) * 24, y: boss.y + Math.sin(ang) * 24,
      vx: Math.cos(ang) * 7.8, vy: Math.sin(ang) * 7.8, radius: 13, damage: dmg, maxRangePx: spec.rangePx, maxLifeFrames: 46,
    });
    return;
  }
  if (ek === 'vespa_stinger_shot') {
    spawnCanonicalBossProj(state, boss, spec, {
      x: boss.x + Math.cos(ang) * 28, y: boss.y + Math.sin(ang) * 28,
      vx: Math.cos(ang) * spec.speed, vy: Math.sin(ang) * spec.speed,
      radius: 11, damage: dmg, maxRangePx: spec.rangePx, maxLifeFrames: 75,
    });
    return;
  }
  if (ek === 'vespa_turret_bees') {
    const perp = ang + Math.PI * 0.5;
    for (const side of [-1, 0, 1]) {
      const ox = boss.x + Math.cos(perp) * side * 75;
      const oy = boss.y + Math.sin(perp) * side * 75;
      const aToP = Math.atan2(p.y - oy, p.x - ox);
      spawnCanonicalBossProj(state, boss, spec, {
        x: ox, y: oy, vx: Math.cos(aToP) * spec.speed, vy: Math.sin(aToP) * spec.speed,
        radius: 12, damage: dmg, maxRangePx: spec.rangePx, maxLifeFrames: 85,
      });
    }
    return;
  }
  if (ek === 'vespa_1hp_swarm') {
    const liveSwat = state.enemies.filter((e) => !e.dead && e.isSwattableMinion).length;
    const count = Math.min(5, Math.max(0, 7 - liveSwat));
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / Math.max(1, count);
      state.enemies.push(createMobEntity(state, 'mob_bee', boss.x + Math.cos(a) * 68, boss.y + Math.sin(a) * 68, 1, {
        isSwattableMinion: true, bossPackKey: boss.packKey, spriteKey: spec.minionSpriteKey,
      }));
    }
    if (count === 0) {
      spawnCanonicalBossProj(state, boss, spec, {
        x: boss.x, y: boss.y, vx: Math.cos(ang) * 7.2, vy: Math.sin(ang) * 7.2,
        radius: 11, damage: dmg, maxRangePx: 460, maxLifeFrames: 75,
      });
    }
    return;
  }
  if (ek === 'vespa_triple_dash') {
    const da = Math.atan2(p.y - boss.y, p.x - boss.x);
    boss.chargeActive = true;
    boss.vx = Math.cos(da) * 13.5;
    boss.vy = Math.sin(da) * 13.5;
    spawnCanonicalBossProj(state, boss, spec, {
      x: boss.x + Math.cos(da) * 24, y: boss.y + Math.sin(da) * 24,
      vx: Math.cos(da) * 8.4, vy: Math.sin(da) * 8.4, radius: 12, damage: dmg, maxRangePx: spec.rangePx, maxLifeFrames: 40,
    });
    return;
  }
  if (ek === 'vespa_royal_stinger_ohk') {
    boss.chargeActive = true;
    boss.vx = Math.cos(ang) * 15.0;
    boss.vy = Math.sin(ang) * 15.0;
    spawnCanonicalBossProj(state, boss, spec, {
      x: boss.x + Math.cos(ang) * 30, y: boss.y + Math.sin(ang) * 30,
      vx: Math.cos(ang) * spec.speed, vy: Math.sin(ang) * spec.speed,
      radius: 15, damage: dmg, maxRangePx: spec.rangePx, maxLifeFrames: 55, isOhk: true,
    });
  }
}

function executeBossCastRelease(state, boss, director) {
  const spec = getCanonicalBossAttackSpec(boss.bossId, boss.attackId);
  if (spec) {
    executeCanonicalBossRelease(state, boss, director, spec);
    return;
  }

  // Generic verified-pack executor for canonical bosses 14-31 & insect/secret encounters
  const dmgBase = 14 + Math.round(director.wave * 0.9) + director.ngPlus * 10;
  const ang = boss.castAngle;
  const extra = boss.phase2 ? 1 : 0;

  if (boss.attackId === 'A01') {
    const pk = getBossProjPackAndKey(boss, 'A01', 0);
    const count = 5 + extra;
    for (let i = 0; i < count; i++) {
      const a = ang + (i - (count - 1) / 2) * 0.22;
      spawnProjectile(state, {
        owner: 'enemy', kind: 'boss_attack', packKey: pk.packKey, spriteKey: pk.spriteKey,
        bossId: boss.bossId, attackId: 'A01',
        x: boss.x + Math.cos(a) * 28, y: boss.y + Math.sin(a) * 28,
        vx: Math.cos(a) * 4.6, vy: Math.sin(a) * 4.6, radius: 11, damage: dmgBase, colorHex: boss.accentHex, maxLifeFrames: 210,
      });
    }
  } else if (boss.attackId === 'A02') {
    const pk = getBossProjPackAndKey(boss, 'A02', 1);
    const count = 3 + extra;
    for (let i = 0; i < count; i++) {
      const spd = 5.0 + i * 0.75;
      spawnProjectile(state, {
        owner: 'enemy', kind: 'boss_attack', packKey: pk.packKey, spriteKey: pk.spriteKey,
        bossId: boss.bossId, attackId: 'A02',
        x: boss.x + Math.cos(ang) * 26, y: boss.y + Math.sin(ang) * 26,
        vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, radius: 12, damage: Math.round(dmgBase * 1.15), colorHex: boss.accentHex, maxLifeFrames: 200,
      });
    }
  } else if (boss.attackId === 'A04') {
    boss.chargeActive = true;
    boss.vx = Math.cos(ang) * 11.5;
    boss.vy = Math.sin(ang) * 11.5;
  } else if (boss.attackId === 'A05') {
    const pk = getBossProjPackAndKey(boss, 'A05', 2);
    const ringCount = 12 + extra * 4;
    for (let i = 0; i < ringCount; i++) {
      const a = (Math.PI * 2 * i) / ringCount + (boss.phase2 ? 0.12 : 0);
      spawnProjectile(state, {
        owner: 'enemy', kind: 'boss_attack', packKey: pk.packKey, spriteKey: pk.spriteKey,
        bossId: boss.bossId, attackId: 'A05',
        x: boss.x, y: boss.y, vx: Math.cos(a) * 4.0, vy: Math.sin(a) * 4.0,
        radius: 10, damage: dmgBase, colorHex: boss.accentHex, maxLifeFrames: 220,
      });
    }
  } else if (boss.attackId === 'A06') {
    const liveMobs = state.enemies.filter((e) => !e.dead && !e.isBoss).length;
    if (liveMobs < 4) {
      const sx = Math.max(120, Math.min(state.arenaW - 120, boss.x + (state.rng() > 0.5 ? 110 : -110)));
      const sy = Math.max(140, Math.min(state.arenaH - 140, boss.y + 40));
      state.enemies.push(createMobEntity(state, boss.addsMobId, sx, sy, 1 + director.wave * 0.04));
      spawnFloatText(state, sx, sy - 20, 'SUMMON', boss.accentHex, 0.95, 34);
    } else {
      const pk = getBossProjPackAndKey(boss, 'A06', 3);
      for (let i = 0; i < 8; i++) {
        const a = (Math.PI * 2 * i) / 8;
        spawnProjectile(state, {
          owner: 'enemy', kind: 'boss_attack', packKey: pk.packKey, spriteKey: pk.spriteKey,
          bossId: boss.bossId, attackId: 'A06',
          x: boss.x, y: boss.y, vx: Math.cos(a) * 4.3, vy: Math.sin(a) * 4.3,
          radius: 10, damage: dmgBase, colorHex: boss.accentHex, maxLifeFrames: 190,
        });
      }
    }
  } else if (boss.attackId === 'A07') {
    const pk = getBossProjPackAndKey(boss, 'A07', 4);
    for (let i = -2; i <= 2; i++) {
      if (i === 0) continue;
      const a = ang + i * 0.28;
      spawnProjectile(state, {
        owner: 'enemy', kind: 'boss_attack', packKey: pk.packKey, spriteKey: pk.spriteKey,
        bossId: boss.bossId, attackId: 'A07',
        x: boss.x, y: boss.y, vx: Math.cos(a) * 5.4, vy: Math.sin(a) * 5.4,
        radius: 12, damage: dmgBase, colorHex: '#f43f5e', maxLifeFrames: 180, isOhk: true,
      });
    }
  }
}

function stepBossMovement(state, boss) {
  if (boss.chargeActive) {
    boss.x += boss.vx; boss.y += boss.vy;
    boss.vx *= 0.88; boss.vy *= 0.88;
    if (Math.hypot(boss.vx, boss.vy) < 0.8) boss.chargeActive = false;
  } else {
    const p = state.player;
    const dx = p.x - boss.x;
    const dy = p.y - boss.y;
    const dist = Math.hypot(dx, dy) || 1;
    const ux = dx / dist;
    const uy = dy / dist;

    let moveX = 0;
    let moveY = 0;
    const pol = boss.policy;
    if (pol === 'bruiser') {
      if (dist > 135) { moveX = ux * 1.45; moveY = uy * 1.45; }
    } else if (pol === 'kiter') {
      if (dist < 230) { moveX = -ux * 1.5; moveY = -uy * 1.5; }
      else if (dist > 360) { moveX = ux * 1.1; moveY = uy * 1.1; }
      moveX += -uy * 0.9; moveY += ux * 0.9;
    } else if (pol === 'orbiter') {
      const radial = dist > 250 ? 0.6 : dist < 170 ? -0.6 : 0;
      moveX = ux * radial - uy * 1.45; moveY = uy * radial + ux * 1.45;
    } else if (pol === 'charger') {
      const radial = dist > 260 ? 1.1 : 0.2;
      moveX = ux * radial - uy * 1.1; moveY = uy * radial + ux * 1.1;
    } else {
      moveX = (state.arenaW * 0.5 - boss.x) * 0.015;
      moveY = (205 - boss.y) * 0.015;
    }

    const mult = (boss.phase2 ? 1.25 : 1.0) * (boss.hasteFrames > 0 ? 1.28 : 1.0);
    boss.x += moveX * mult;
    boss.y += moveY * mult;
  }

  boss.x = Math.max(state.marginX + 48, Math.min(state.arenaW - state.marginX - 48, boss.x));
  boss.y = Math.max(state.marginY + 52, Math.min(state.arenaH - 96, boss.y));
}

export function stepBossDirector(state, director) {
  if (director.globalOhkCooldownFrames > 0) director.globalOhkCooldownFrames--;
  director.twinTokenSwitchFrames--;
  if (director.twinTokenSwitchFrames <= 0) {
    director.twinTokenSwitchFrames = 210;
    director.twinActiveTokenOwner = director.twinActiveTokenOwner === 'pip' ? 'pop' : 'pip';
  }

  const p = state.player;
  for (let i = 0; i < state.enemies.length; i++) {
    const en = state.enemies[i];
    if (en.dead || en.hp <= 0) continue;
    if (en.hitFlashFrames > 0) en.hitFlashFrames--;
    if (en.hasteFrames > 0) en.hasteFrames--;

    if (en.isBoss) {
      if (!en.phase2 && en.hp <= en.maxHp * 0.5) {
        en.phase2 = true;
        spawnFloatText(state, en.x, en.y - 52, 'PHASE 2 ENRAGE!', '#f43f5e', 1.35, 55);
        state.trauma = Math.min(1, state.trauma + 0.45);
        state.events.push({ type: 'phase2', bossId: en.bossId });
        const pk = getBossProjPackAndKey(en, 'A02', 0);
        for (let k = 0; k < 14; k++) {
          const a = (Math.PI * 2 * k) / 14;
          spawnProjectile(state, {
            owner: 'enemy', kind: 'boss_attack', packKey: pk.packKey, spriteKey: pk.spriteKey,
            bossId: en.bossId, attackId: 'PHASE2',
            x: en.x, y: en.y, vx: Math.cos(a) * 4.4, vy: Math.sin(a) * 4.4,
            radius: 10, damage: 15 + Math.round(director.wave * 0.7), colorHex: '#f43f5e', maxLifeFrames: 180,
          });
        }
      }

      for (const k of Object.keys(en.deckCooldowns)) {
        if (en.deckCooldowns[k] > 0) en.deckCooldowns[k]--;
      }

      if (en.attackState === 'casting') {
        en.castTick++;
        en.attackFrame = Math.min(15, Math.floor((en.castTick / Math.max(1, en.castDuration)) * 16));
        if (en.castTick < en.castLockTick) {
          en.castAngle = Math.atan2(p.y - en.y, p.x - en.x);
          en.facingDir = angleToDir8(Math.cos(en.castAngle), Math.sin(en.castAngle));
          en.pose = 'windup';
        } else {
          en.pose = 'active';
        }

        const spec = getCanonicalBossAttackSpec(en.bossId, en.attackId);
        const ek = spec?.effectKind || '';
        const isTripleBeat = ek === 'ronin_triple_windslash' || ek === 'ronin_omnislash' || ek === 'honeybear_fury_swipes' || ek === 'vespa_triple_dash';

        if (isTripleBeat) {
          const stepTicks = [en.castFireTick, en.castFireTick + 12, en.castFireTick + 24];
          if (en.castFiredSubSteps < 3 && en.castTick >= stepTicks[en.castFiredSubSteps]) {
            en.castFiredSubSteps++;
            executeCanonicalBossRelease(state, en, director, spec);
          }
        } else if (en.castTick === en.castFireTick) {
          executeBossCastRelease(state, en, director);
        }

        if (en.castTick >= en.castDuration) {
          en.attackState = 'idle';
          en.pose = 'neutral';
          en.aiCooldown = en.phase2 ? 28 : 44;
          en.chargeActive = false;
        }
        if (en.chargeActive) stepBossMovement(state, en);
      } else {
        en.pose = 'neutral';
        en.facingDir = angleToDir8(p.x - en.x, p.y - en.y);
        stepBossMovement(state, en);
        if (en.aiCooldown > 0) en.aiCooldown--;
        else {
          const isTwinLead = (en.bossId !== 'pip' && en.bossId !== 'pop') || en.bossId === director.twinActiveTokenOwner;
          const spec = pickBossAttack(state, en, director, isTwinLead);
          beginBossAttack(state, en, director, spec);
        }
      }
    } else {
      const dx = p.x - en.x;
      const dy = p.y - en.y;
      const dist = Math.hypot(dx, dy) || 1;
      const ux = dx / dist;
      const uy = dy / dist;
      en.facingDir = angleToDir8(ux, uy);

      if (en.ranged) {
        if (dist > 260) { en.x += ux * en.speed; en.y += uy * en.speed; }
        else if (dist < 150) { en.x -= ux * en.speed * 0.8; en.y -= uy * en.speed * 0.8; }
      } else {
        en.x += ux * en.speed;
        en.y += uy * en.speed;
        if (en.isSwattableMinion) {
          if (dist < en.hurtboxRadius + p.hurtboxRadius) {
            if (p.hp > 0) applyDamageToPlayer(state, 12 + Math.round(director.wave * 0.4), en.x, en.y);
            en.dead = true;
            en.hp = 0;
            spawnFloatText(state, en.x, en.y - 14, 'SWARM POP!', '#fbbf24', 0.9, 24);
            continue;
          }
        } else if (dist < en.hurtboxRadius + p.hurtboxRadius - 2 && en.aiCooldown <= 0) {
          en.aiCooldown = 48;
          spawnTelegraphHitbox(state, {
            owner: 'enemy', sourceEntityId: en.id,
            shape: { kind: 'circle', x: en.x, y: en.y, radius: en.hurtboxRadius + 14 },
            lockFrame: 4, activeStartFrame: 8, activeEndFrame: 14, totalFrames: 18,
            damage: 10 + Math.round(director.wave * 0.5), trackPlayer: false,
          });
        }
      }

      en.x = Math.max(state.marginX + 24, Math.min(state.arenaW - state.marginX - 24, en.x));
      en.y = Math.max(state.marginY + 24, Math.min(state.arenaH - 60, en.y));

      if (en.aiCooldown > 0) en.aiCooldown--;
      else if (en.ranged) {
        en.aiCooldown = 115 + Math.floor(state.rng() * 55);
        en.pose = 'active';
        spawnProjectile(state, {
          owner: 'enemy', kind: 'mob_shot', x: en.x, y: en.y, vx: ux * 3.8, vy: uy * 3.8,
          radius: 8, damage: 10 + Math.round(director.wave * 0.55), colorHex: en.accentHex, maxLifeFrames: 170,
        });
      }
    }
  }
}

export function isWaveCleared(state) {
  if (!state.enemies || state.enemies.length === 0) return false;
  for (let i = 0; i < state.enemies.length; i++) {
    if (!state.enemies[i].dead && state.enemies[i].hp > 0) return false;
  }
  return true;
}
