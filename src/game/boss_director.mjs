/**
 * KIZUNA 28-Boss AI Director & 31-Wave Citadel Ascension (+ Secret Encounters & NG++ Maps)
 */

import {
  angleToDir8,
  getBiomeForWave,
  SECRET_SIGNS,
  EXCEL_TBD_BOSS_SLOTS,
  calcNgAutoWeaponScale,
} from './contracts.mjs';
import { spawnProjectile, spawnTelegraphHitbox, spawnFloatText } from './combat_engine.mjs';

export const BOSS_CATALOG_28 = Object.freeze({
  frost:        { id: 'frost',        pack: 'boss_frost',        name: 'Frost Titan',         title: 'Glacial Sovereign',       element: 'ice',       policy: 'turret',  accent: '#38bdf8', scale: 1.0, baseHp: 780,  adds: 'mob_wisp',       projKeys: ['F1_BOLT', 'F2_ORB'] },
  ronin:        { id: 'ronin',        pack: 'boss_ronin',        name: 'Ronin',               title: 'Crimson Wanderer',        element: 'physical',  policy: 'charger', accent: '#f43f5e', scale: 1.0, baseHp: 880,  adds: 'mob_sprinter',   projKeys: ['A01_SLASH', 'A02_WAVE'] },
  isoka:        { id: 'isoka',        pack: 'boss_isoka',        name: 'Isoka',               title: 'Shadow Kitsune',          element: 'void',      policy: 'kiter',   accent: '#c084fc', scale: 1.0, baseHp: 960,  adds: 'mob_ghost',      projKeys: ['A01_KUNAI', 'A02_FAN'] },
  moonhowl:     { id: 'moonhowl',     pack: 'boss_moonhowl',     name: 'Moonhowl',            title: 'Lunar Lycan',             element: 'physical',  policy: 'charger', accent: '#94a3b8', scale: 1.0, baseHp: 1100, adds: 'mob_sprinter',   projKeys: ['A01_CLAW', 'A02_HOWL'] },
  lina_reverse: { id: 'lina_reverse', pack: 'boss_lina_reverse', name: 'Lina Reverse',        title: 'Twin-Dragon Pyromancer',  element: 'fire',      policy: 'kiter',   accent: '#fb923c', scale: 1.0, baseHp: 1220, adds: 'mob_wisp',       projKeys: ['A01_FIRE', 'A02_ORB'] },
  wobble:       { id: 'wobble',       pack: 'boss_wobble',       name: 'Wobble',              title: 'Gelatinous Calamity',     element: 'poison',    policy: 'bruiser', accent: '#4ade80', scale: 1.05,baseHp: 1380, adds: 'mob_shambler',   projKeys: ['A01_GLOB', 'A02_SPLIT'] },
  forge_crimson_hornet:    { id: 'forge_crimson_hornet',    pack: 'core_insects', isInsect: true, name: 'Crimson Hornet',    title: 'Stinger Vanguard',  element: 'fire',     policy: 'kiter',   accent: '#ef4444', scale: 1.1, baseHp: 1480, adds: 'mob_bee',    projKeys: [] },
  forge_broodmother_widow: { id: 'forge_broodmother_widow', pack: 'core_insects', isInsect: true, name: 'Broodmother Widow', title: 'Silk Matriarch',    element: 'poison',   policy: 'orbiter', accent: '#a855f7', scale: 1.15,baseHp: 1620, adds: 'mob_scarab', projKeys: [] },
  forge_scarab_juggernaut: { id: 'forge_scarab_juggernaut', pack: 'core_insects', isInsect: true, name: 'Scarab Juggernaut', title: 'Carapace Colossus', element: 'physical', policy: 'bruiser', accent: '#eab308', scale: 1.2, baseHp: 1850, adds: 'mob_scarab', projKeys: [] },
  honeybear:    { id: 'honeybear',    pack: 'boss_honeybear',    name: 'Honeybear',           title: 'Amber Tyrant',            element: 'poison',    policy: 'bruiser', accent: '#f59e0b', scale: 1.05,baseHp: 2050, adds: 'mob_bee',        projKeys: ['A01_HONEY'] },
  vespa:        { id: 'vespa',        pack: 'boss_vespa',        name: 'Vespa',               title: 'Hive Empress',            element: 'poison',    policy: 'kiter',   accent: '#fbbf24', scale: 1.0, baseHp: 2220, adds: 'mob_bee',        projKeys: ['A01_STING'] },
  porkking:     { id: 'porkking',     pack: 'boss_porkking',     name: 'Pork King',           title: 'Gilded Boar Sovereign',   element: 'physical',  policy: 'charger', accent: '#facc15', scale: 1.05,baseHp: 2450, adds: 'mob_pig',        projKeys: ['A01_TUSK'], excelStatus: 'EXCEL_SLOT_TBD' },
  gargantua:    { id: 'gargantua',    pack: 'boss_gargantua',    name: 'Gargantua',           title: 'Sentient Monolith Golem', element: 'physical',  policy: 'bruiser', accent: '#78716c', scale: 1.1, baseHp: 2780, adds: 'mob_shambler',   projKeys: ['A01_BOULDER_0', 'A02_SHARD', 'A07_SKIP_SLAB'] },
  conductor:    { id: 'conductor',    pack: 'boss_conductor',    name: 'The Conductor',       title: 'Voltaic Maestro',         element: 'lightning', policy: 'turret',  accent: '#eab308', scale: 1.0, baseHp: 2950, adds: 'mob_mech',       projKeys: ['A01_BOLT'] },
  dreadnot:     { id: 'dreadnot',     pack: 'boss_dreadnot',     name: 'Dreadnought',         title: 'Tainted Relic Engine',    element: 'fire',      policy: 'turret',  accent: '#ef4444', scale: 1.1, baseHp: 3250, adds: 'mob_mech',       projKeys: ['A01_BEAM'] },
  indie:        { id: 'indie',        pack: 'boss_indie',        name: 'Indie',               title: 'Arcane Artificer',        element: 'lightning', policy: 'kiter',   accent: '#2dd4bf', scale: 1.0, baseHp: 3450, adds: 'mob_mr_saturn',  projKeys: ['A01_SPARK'] },
  librarian:    { id: 'librarian',    pack: 'boss_librarian',    name: 'The Librarian',       title: 'Silent Archivist',        element: 'ice',       policy: 'turret',  accent: '#60a5fa', scale: 1.0, baseHp: 3720, adds: 'mob_ghost',      projKeys: ['A01_TOME'] },
  brinebeard:   { id: 'brinebeard',   pack: 'boss_brinebeard',   name: 'Captain Brinebeard',  title: 'Drowned Corsair',         element: 'ice',       policy: 'bruiser', accent: '#0ea5e9', scale: 1.05,baseHp: 3980, adds: 'mob_tank',       projKeys: ['A01_CANNON'] },
  leviathan:    { id: 'leviathan',    pack: 'boss_leviathan',    name: 'Leviathan',           title: 'Trench Serpent',          element: 'ice',       policy: 'orbiter', accent: '#10b981', scale: 1.1, baseHp: 4250, adds: 'mob_snake',      projKeys: ['A01_TIDAL'] },
  thorndjinn:   { id: 'thorndjinn',   pack: 'boss_thorndjinn',   name: 'Thorn Djinn',         title: 'Briar Genie',             element: 'poison',    policy: 'kiter',   accent: '#22c55e', scale: 1.05,baseHp: 4520, adds: 'mob_snake',      projKeys: ['A01_THORN'] },
  bananqueen:   { id: 'bananqueen',   pack: 'boss_bananqueen',   name: 'Banan Queen',         title: 'Canopy Sovereign',        element: 'lightning', policy: 'kiter',   accent: '#fde047', scale: 1.0, baseHp: 4780, adds: 'mob_gold_mob',   projKeys: ['A01_CRESCENT'] },
  sugarplum:    { id: 'sugarplum',    pack: 'boss_sugarplum',    name: 'Sugarplum',           title: 'Frostbound Enchantress',  element: 'ice',       policy: 'orbiter', accent: '#f472b6', scale: 1.0, baseHp: 5050, adds: 'mob_nutcracker', projKeys: ['A01_STAR'] },
  hollowwarden: { id: 'hollowwarden', pack: 'boss_hollowwarden', name: 'Hollow Warden',       title: 'Abyssal Sentinel',        element: 'void',      policy: 'bruiser', accent: '#6366f1', scale: 1.1, baseHp: 5400, adds: 'mob_tank',       projKeys: ['A01_LANTERN'], excelStatus: 'EXCEL_SLOT_TBD' },
  sora:         { id: 'sora',         pack: 'boss_sora',         name: 'Sora',                title: 'Skybound Seraph',         element: 'lightning', policy: 'orbiter', accent: '#38bdf8', scale: 1.05,baseHp: 5800, adds: 'mob_wisp',       projKeys: ['A01_FEATHER'] },
  starweaver:   { id: 'starweaver',   pack: 'boss_starweaver',   name: 'Starweaver',          title: 'Constellation Architect', element: 'void',      policy: 'turret',  accent: '#a78bfa', scale: 1.05,baseHp: 6250, adds: 'mob_mirror',     projKeys: ['A01_NOVA'] },
  timeoracle:   { id: 'timeoracle',   pack: 'boss_timeoracle',   name: 'Time Oracle',         title: 'Chronos Arbiter',         element: 'void',      policy: 'turret',  accent: '#e879f9', scale: 1.1, baseHp: 6850, adds: 'mob_mirror',     projKeys: ['A01_CLOCK'] },
  pip:          { id: 'pip',          pack: 'boss_pip',          name: 'Pip (Solar Twin)',    title: 'Twin Finale I',           element: 'fire',      policy: 'kiter',   accent: '#fb923c', scale: 1.0, baseHp: 5200, adds: 'mob_wisp',       projKeys: ['A01_SOLAR'] },
  pop:          { id: 'pop',          pack: 'boss_pop',          name: 'Pop (Lunar Twin)',    title: 'Twin Finale II',          element: 'void',      policy: 'charger', accent: '#818cf8', scale: 1.0, baseHp: 5200, adds: 'mob_mirror',     projKeys: ['A01_LUNAR'] },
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
    projKeys: [],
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

function createMobEntity(state, mobId, x, y, waveScale = 1) {
  const isElite = mobId === 'mob_pig_elite' || mobId === 'mob_tank' || mobId === 'mob_gold_mob';
  const hpBase = mobId === 'mob_tank' ? 140 : mobId === 'mob_pig_elite' ? 185 : mobId === 'mob_gold_mob' ? 115 : 68;
  const speed = mobId === 'mob_sprinter' || mobId === 'mob_bee' ? 2.75 : mobId === 'mob_tank' ? 1.2 : 1.85;
  const ranged = mobId === 'mob_wisp' || mobId === 'mob_ghost' || mobId === 'mob_mirror' || mobId === 'mob_mech' || mobId === 'mob_mr_saturn';

  return {
    id: nextEnemyUid++,
    isBoss: false, isInsect: false, isMob: true,
    entityId: mobId, packKey: 'core_mobs',
    displayName: mobId.replace('mob_', '').replace(/_/g, ' ').toUpperCase(),
    x, y, vx: 0, vy: 0, facingDir: 'S', pose: 'idle',
    attackId: null, attackFrame: 0,
    hp: Math.round(hpBase * waveScale), maxHp: Math.round(hpBase * waveScale),
    hurtboxRadius: isElite ? 28 : 21, scale: isElite ? 1.05 : 0.86,
    speed, ranged, aiCooldown: Math.floor(40 + state.rng() * 70),
    hitFlashFrames: 0, dead: false, isGoldGoblin: mobId === 'mob_gold_mob',
    accentHex: mobId === 'mob_gold_mob' ? '#facc15' : '#fb7185', phase2: false,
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
  // Feathers appear on odd waves >= 5 until 5 collected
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
  // 3 Summoning Stones appear across waves 10, 18, 25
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

export function spawnWaveEncounter(state, director, waveNumber = 1) {
  state.enemies.length = 0;
  for (let i = 0; i < state.pools.projectiles.length; i++) state.pools.projectiles[i].active = false;
  for (let i = 0; i < state.pools.hitboxes.length; i++) state.pools.hitboxes[i].active = false;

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
  state.enemies.length = 0;
  for (let i = 0; i < state.pools.projectiles.length; i++) state.pools.projectiles[i].active = false;
  for (let i = 0; i < state.pools.hitboxes.length; i++) state.pools.hitboxes[i].active = false;
  state.secrets.gatekeeperSpawned = true;
  const cx = state.arenaW * 0.5;
  state.enemies.push(createBossEntity(state, 'gatekeeper', cx, 210, 1 + director.ngPlus * 0.3));
  state.player.x = cx;
  state.player.y = state.arenaH * 0.74;
  spawnFloatText(state, cx, 130, 'GATEKEEPER PORTAL BREACHED!', '#c9a227', 1.35, 60);
}

export function spawnSecretStormEncounter(state, director) {
  state.enemies.length = 0;
  for (let i = 0; i < state.pools.projectiles.length; i++) state.pools.projectiles[i].active = false;
  for (let i = 0; i < state.pools.hitboxes.length; i++) state.pools.hitboxes[i].active = false;
  state.secrets.stormTriggered = true;
  const cx = state.arenaW * 0.5;
  state.enemies.push(createBossEntity(state, 'storm', cx, 210, 1 + director.ngPlus * 0.3));
  state.player.x = cx;
  state.player.y = state.arenaH * 0.74;
  spawnFloatText(state, cx, 130, 'OPTIONAL ENCOUNTER: STORM SOVEREIGN!', '#38bdf8', 1.35, 60);
}

const ATTACK_DECK = [
  { id: 'A01', weight: 30, cd: 95,  dur: 52, lock: 18, fire: 28, kind: 'fan',    ohk: false },
  { id: 'A02', weight: 25, cd: 130, dur: 56, lock: 20, fire: 32, kind: 'aimed',  ohk: false },
  { id: 'A03', weight: 20, cd: 165, dur: 60, lock: 22, fire: 35, kind: 'cone',   ohk: false },
  { id: 'A04', weight: 18, cd: 190, dur: 62, lock: 22, fire: 36, kind: 'lunge',  ohk: false },
  { id: 'A05', weight: 16, cd: 220, dur: 64, lock: 24, fire: 38, kind: 'ring',   ohk: false },
  { id: 'A06', weight: 14, cd: 260, dur: 68, lock: 24, fire: 40, kind: 'summon', ohk: false },
  { id: 'A07', weight: 12, cd: 420, dur: 84, lock: 32, fire: 54, kind: 'beam',   ohk: true  },
];

function pickBossAttack(state, boss, director, allowOhk) {
  let totalW = 0;
  const cands = [];
  for (let i = 0; i < ATTACK_DECK.length; i++) {
    const spec = ATTACK_DECK[i];
    if (isExcelSlotTbd(boss.bossId, spec.id)) {
      // Do not fabricate missing Excel attacks; allow clean neutral melee/cast fallback (A01) only.
      if (spec.id !== 'A01') continue;
    }
    if ((boss.deckCooldowns[spec.id] || 0) > 0) continue;
    if (spec.ohk && (!allowOhk || director.globalOhkCooldownFrames > 0)) continue;
    cands.push(spec);
    totalW += spec.weight;
  }
  if (cands.length === 0) return ATTACK_DECK[0];
  let r = state.rng() * totalW;
  for (let i = 0; i < cands.length; i++) {
    r -= cands[i].weight;
    if (r <= 0) return cands[i];
  }
  return cands[0];
}

function beginBossAttack(state, boss, director, spec) {
  const p = state.player;
  const cadence = boss.phase2 ? 0.78 : 1.0;
  boss.attackState = 'casting';
  boss.attackId = spec.id;
  boss.castTick = 0;
  boss.castDuration = Math.max(40, Math.round(spec.dur * cadence));
  boss.castLockTick = Math.round(spec.lock * cadence);
  boss.castFireTick = Math.round(spec.fire * cadence);
  boss.castAngle = Math.atan2(p.y - boss.y, p.x - boss.x);
  boss.facingDir = angleToDir8(Math.cos(boss.castAngle), Math.sin(boss.castAngle));
  boss.deckCooldowns[spec.id] = Math.round(spec.cd * cadence);
  boss.chargeActive = false;

  if (spec.ohk) director.globalOhkCooldownFrames = 600;
  const dmgBase = 16 + Math.round(director.wave * 1.1) + director.ngPlus * 12;

  if (spec.kind === 'cone') {
    spawnTelegraphHitbox(state, {
      owner: 'enemy', sourceEntityId: boss.id,
      shape: { kind: 'ring_arc', x: boss.x, y: boss.y, innerRadius: 24, outerRadius: 215, angle: boss.castAngle, halfAngle: 0.56 },
      lockFrame: boss.castLockTick, activeStartFrame: boss.castFireTick, activeEndFrame: boss.castFireTick + 10,
      totalFrames: boss.castDuration, damage: Math.round(dmgBase * 1.25), label: `${boss.displayName} Cleave`, trackPlayer: true,
    });
  } else if (spec.kind === 'lunge') {
    spawnTelegraphHitbox(state, {
      owner: 'enemy', sourceEntityId: boss.id,
      shape: { kind: 'capsule', x: boss.x, y: boss.y, length: 260, radius: 42, angle: boss.castAngle },
      lockFrame: boss.castLockTick, activeStartFrame: boss.castFireTick, activeEndFrame: boss.castFireTick + 12,
      totalFrames: boss.castDuration, damage: Math.round(dmgBase * 1.3), label: `${boss.displayName} Lunge`, trackPlayer: true,
    });
  } else if (spec.kind === 'ring') {
    spawnTelegraphHitbox(state, {
      owner: 'enemy', sourceEntityId: boss.id,
      shape: { kind: 'ring_arc', x: boss.x, y: boss.y, innerRadius: 85, outerRadius: 230, angle: 0, halfAngle: Math.PI },
      lockFrame: boss.castLockTick, activeStartFrame: boss.castFireTick, activeEndFrame: boss.castFireTick + 10,
      totalFrames: boss.castDuration, damage: Math.round(dmgBase * 1.15), label: `${boss.displayName} Nova`, trackPlayer: false,
    });
  } else if (spec.kind === 'beam') {
    spawnTelegraphHitbox(state, {
      owner: 'enemy', sourceEntityId: boss.id,
      shape: { kind: 'capsule', x: boss.x, y: boss.y, length: 560, radius: 36, angle: boss.castAngle },
      lockFrame: boss.castLockTick, activeStartFrame: boss.castFireTick, activeEndFrame: boss.castFireTick + 14,
      totalFrames: boss.castDuration, damage: Math.round(dmgBase * 2.1), isOhk: true, label: `${boss.displayName} Beam`, trackPlayer: true,
    });
  }
}

function executeBossCastRelease(state, boss, director) {
  const dmgBase = 14 + Math.round(director.wave * 0.9) + director.ngPlus * 10;
  const ang = boss.castAngle;
  const projKey = boss.projKeys?.[0] || null;
  const extra = boss.phase2 ? 1 : 0;

  if (boss.attackId === 'A01') {
    const count = 5 + extra;
    for (let i = 0; i < count; i++) {
      const a = ang + (i - (count - 1) / 2) * 0.22;
      spawnProjectile(state, {
        owner: 'enemy', packKey: boss.isInsect || boss.isSecretBoss ? null : boss.packKey, spriteKey: projKey,
        x: boss.x + Math.cos(a) * 28, y: boss.y + Math.sin(a) * 28,
        vx: Math.cos(a) * 4.4, vy: Math.sin(a) * 4.4, radius: 10, damage: dmgBase, colorHex: boss.accentHex, maxLifeFrames: 210,
      });
    }
  } else if (boss.attackId === 'A02') {
    const count = 3 + extra;
    for (let i = 0; i < count; i++) {
      const spd = 5.0 + i * 0.75;
      spawnProjectile(state, {
        owner: 'enemy', packKey: boss.isInsect ? null : boss.packKey, spriteKey: boss.projKeys?.[1] || projKey,
        x: boss.x + Math.cos(ang) * 26, y: boss.y + Math.sin(ang) * 26,
        vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, radius: 11, damage: Math.round(dmgBase * 1.15), colorHex: boss.accentHex, maxLifeFrames: 200,
      });
    }
  } else if (boss.attackId === 'A04') {
    boss.chargeActive = true;
    boss.vx = Math.cos(ang) * 11.5;
    boss.vy = Math.sin(ang) * 11.5;
  } else if (boss.attackId === 'A05') {
    const ringCount = 12 + extra * 4;
    for (let i = 0; i < ringCount; i++) {
      const a = (Math.PI * 2 * i) / ringCount + (boss.phase2 ? 0.12 : 0);
      spawnProjectile(state, {
        owner: 'enemy', packKey: boss.isInsect ? null : boss.packKey, spriteKey: projKey,
        x: boss.x, y: boss.y, vx: Math.cos(a) * 3.9, vy: Math.sin(a) * 3.9,
        radius: 9, damage: dmgBase, colorHex: boss.accentHex, maxLifeFrames: 220,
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
      for (let i = 0; i < 8; i++) {
        const a = (Math.PI * 2 * i) / 8;
        spawnProjectile(state, {
          owner: 'enemy', x: boss.x, y: boss.y, vx: Math.cos(a) * 4.2, vy: Math.sin(a) * 4.2,
          radius: 9, damage: dmgBase, colorHex: boss.accentHex, maxLifeFrames: 190,
        });
      }
    }
  } else if (boss.attackId === 'A07') {
    for (let i = -2; i <= 2; i++) {
      if (i === 0) continue;
      const a = ang + i * 0.28;
      spawnProjectile(state, {
        owner: 'enemy', packKey: boss.isInsect ? null : boss.packKey, spriteKey: projKey,
        x: boss.x, y: boss.y, vx: Math.cos(a) * 5.2, vy: Math.sin(a) * 5.2,
        radius: 11, damage: dmgBase, colorHex: '#f43f5e', maxLifeFrames: 180,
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

    const mult = boss.phase2 ? 1.25 : 1.0;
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

    if (en.isBoss) {
      if (!en.phase2 && en.hp <= en.maxHp * 0.5) {
        en.phase2 = true;
        spawnFloatText(state, en.x, en.y - 52, 'PHASE 2 ENRAGE!', '#f43f5e', 1.35, 55);
        state.trauma = Math.min(1, state.trauma + 0.45);
        state.events.push({ type: 'phase2', bossId: en.bossId });
        for (let k = 0; k < 14; k++) {
          const a = (Math.PI * 2 * k) / 14;
          spawnProjectile(state, {
            owner: 'enemy', x: en.x, y: en.y, vx: Math.cos(a) * 4.4, vy: Math.sin(a) * 4.4,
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
        if (en.castTick === en.castFireTick) executeBossCastRelease(state, en, director);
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
        if (dist < en.hurtboxRadius + p.hurtboxRadius - 2 && en.aiCooldown <= 0) {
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
          owner: 'enemy', x: en.x, y: en.y, vx: ux * 3.8, vy: uy * 3.8,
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
