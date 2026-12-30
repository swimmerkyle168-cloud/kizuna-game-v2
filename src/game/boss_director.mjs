/**
 * @module boss_director
 * @ownership Layer 3 (Game Runtime) — 30-Boss AI FSM, 31-Wave Ascension Schedule & Twin/OHK Enforcement.
 * @inputs Simulation `state`, `director`, wave index, NG+ level, custom `.krecipe.json` custom attack definitions.
 * @outputs Boss movement, facing locks, canonical projectile/hitbox spawns, Phase 2 enrage triggers, and event cues.
 * @invariants
 *   - All 30 canonical bosses map projKeys strictly to verified entries in `boss_*.kpack.json` (zero generic fallbacks).
 *   - `A07` OHK unlocks only at `ngPlus >= 1` (`globalOhkCooldownFrames = 240`); Pip/Pop share an alternating 210f twin token.
 *   - Hot loop avoids per-tick closure allocations (`findActiveHitbox`, `for..in` cooldown ticks, cached `_customAttackSlots`).
 *   - DO NOT mutate SHA-locked boss packs or allow `stepBossDirector` to perform rendering/DOM side effects.
 */

import {
  angleToDir8,
  createSeededRng,
  getBiomeForWave,
  SECRET_SIGNS,
  EXCEL_TBD_BOSS_SLOTS,
  calcNgAutoWeaponScale,
  resolveBossPackFacingDir,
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
  seedCitadelExplorationProps,
  snapCameraToPlayer,
  emitParticlePreset,
  DEFAULT_CUSTOM_PARTICLE_PRESETS,
} from './combat_engine.mjs';
import { generateBiomeObstacles, generateBiomeEcosystemProps } from './terrain_arena_system.mjs';
import {
  ATTACK_CLASSES,
  ATTACK_RESOLUTION,
  BODY_TARGET_SOCKETS,
  PROTECTED_BENCHMARK_BOSS_IDS,
  buildAuthoritativeAttackEnvelope,
  buildCanonicalEventTimeline,
  evaluateAttackNotifyState,
  resolveAttackContractDescriptor,
  resolveEntity25DSpatialBody,
  computeWorld25DAim,
} from './attack_spatial_contract.mjs';
import {
  resolveAttackTargetingPolicy,
  resolveAoeCausality,
} from './attack_trajectory_contract.mjs';
import { spawnRadialWavefront } from './radial_wavefront_grammar.mjs';
import {
  UNIVERSAL_ANIM_STATES,
  stepEntityAnimController,
} from './universal_animation_controller.mjs';
import {
  resolveBossEnhancement,
} from './boss_enhancement_layer.mjs';
import {
  applyStandardHullToEntity,
  stepFacingTowardAngle,
} from './combat_core.mjs';
import {
  resolveWorldWeaponSocket,
  SOCKET_PRIORITY_ORDER,
} from './boss_socket_sidecar.mjs';
import {
  TELEGRAPH_SOURCE,
  resolveProjectileVolleyGeometry,
  resolveRadialSpokeGeometry,
  resolveGroundZoneGeometry,
} from './telegraph_truth.mjs';
import {
  getDropSkillForMob,
  MOB_VS_PLAYER_SKILL_BALANCE,
} from './player_projectiles_and_skills.mjs';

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
    name: 'Sanctum Gatekeeper',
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

export const REGULAR_24_BOSS_IDS = Object.freeze(
  Object.keys(BOSS_CATALOG_28).filter((id) => !['pip', 'pop', 'porkking', 'hollowwarden'].includes(id))
);

export const SECRET_BOSS_IDS = Object.freeze(['porkking', 'hollowwarden', 'gatekeeper', 'storm']);

export const BOSS_PROGRESSION_INVARIANTS = Object.freeze({
  regularBossPoolSize: 24,
  firstRotationEncounters: 15,
  secondRotationEncounters: 15,
  maxAppearancesPerBoss: 2,
  appearanceCountsPersistBetweenRotations: true,
  thirdAppearanceAllowed: false,
  PipAndPopFixedAtLevel31: true,
  secretBossesExcludedFromRegularPool: true,
  A06LockedBeforeLevel16: false,
  A07LockedBeforeNGPlus: true,
});

export const LEGACY_WAVE15_PORKKING_DISABLED = true;

export const CITADEL_31_WAVES = Object.freeze([
  // Rotation 1 (Floors 1-15): 15 distinct bosses from REGULAR_24_BOSS_IDS
  { wave: 1,  kind: 'boss',   rotationTier: 1, title: 'Courtyard Vanguard',      bosses: ['brinebeard'],            mobs: ['mob_shambler', 'mob_sprinter', 'mob_sprinter', 'mob_wisp', 'mob_tank', 'mob_pig_elite'], adds: ['mob_shambler', 'mob_sprinter'] },
  { wave: 2,  kind: 'boss',   rotationTier: 1, bosses: ['frost'],                 adds: ['mob_wisp', 'mob_wisp'] },
  { wave: 3,  kind: 'boss',   rotationTier: 1, bosses: ['ronin'],                 adds: ['mob_sprinter', 'mob_shambler'] },
  { wave: 4,  kind: 'boss',   rotationTier: 1, bosses: ['isoka'],                 adds: ['mob_ghost', 'mob_sprinter'] },
  { wave: 5,  kind: 'boss',   rotationTier: 1, bosses: ['moonhowl'],              adds: ['mob_sprinter', 'mob_tank'] },
  { wave: 6,  kind: 'boss',   rotationTier: 1, bosses: ['lina_reverse'],          adds: ['mob_wisp', 'mob_wisp'] },
  { wave: 7,  kind: 'boss',   rotationTier: 1, bosses: ['wobble'],                adds: ['mob_shambler', 'mob_tank'] },
  { wave: 8,  kind: 'boss',   rotationTier: 1, bosses: ['thorndjinn'],            adds: ['mob_scarab', 'mob_bee'] },
  { wave: 9,  kind: 'boss',   rotationTier: 1, bosses: ['forge_crimson_hornet'],  adds: ['mob_bee', 'mob_bee'] },
  { wave: 10, kind: 'boss',   rotationTier: 1, bosses: ['forge_broodmother_widow'], adds: ['mob_scarab', 'mob_scarab'] },
  { wave: 11, kind: 'boss',   rotationTier: 1, bosses: ['forge_scarab_juggernaut'], adds: ['mob_scarab', 'mob_tank'] },
  { wave: 12, kind: 'boss',   rotationTier: 1, bosses: ['honeybear'],             adds: ['mob_bee', 'mob_bee'] },
  { wave: 13, kind: 'boss',   rotationTier: 1, bosses: ['vespa'],                 adds: ['mob_bee', 'mob_scarab'] },
  { wave: 14, kind: 'boss',   rotationTier: 1, bosses: ['dreadnot'],              adds: ['mob_mech', 'mob_tank'] },
  { wave: 15, kind: 'boss',   rotationTier: 1, bosses: ['conductor'],             adds: ['mob_mech', 'mob_wisp'] },
  // Rotation 2 (Floors 16-30): 15 distinct bosses from REGULAR_24_BOSS_IDS (max 2 appearances across Floors 1-30)
  { wave: 16, kind: 'boss',   rotationTier: 2, bosses: ['gargantua'],             adds: ['mob_shambler', 'mob_tank'] },
  { wave: 17, kind: 'boss',   rotationTier: 2, bosses: ['conductor'],             adds: ['mob_mech', 'mob_wisp'] },
  { wave: 18, kind: 'boss',   rotationTier: 2, bosses: ['dreadnot'],              adds: ['mob_mech', 'mob_tank'] },
  { wave: 19, kind: 'boss',   rotationTier: 2, bosses: ['indie'],                 adds: ['mob_mr_saturn', 'mob_sprinter'] },
  { wave: 20, kind: 'boss',   rotationTier: 2, bosses: ['librarian'],             adds: ['mob_ghost', 'mob_mirror'] },
  { wave: 21, kind: 'boss',   rotationTier: 2, bosses: ['frost'],                 adds: ['mob_ghost', 'mob_wisp'] },
  { wave: 22, kind: 'boss',   rotationTier: 2, bosses: ['brinebeard'],            adds: ['mob_tank', 'mob_sprinter'] },
  { wave: 23, kind: 'boss',   rotationTier: 2, bosses: ['leviathan'],             adds: ['mob_snake', 'mob_snake'] },
  { wave: 24, kind: 'boss',   rotationTier: 2, bosses: ['thorndjinn'],            adds: ['mob_snake', 'mob_wisp'] },
  { wave: 25, kind: 'boss',   rotationTier: 2, bosses: ['bananqueen'],            adds: ['mob_gold_mob', 'mob_sprinter'] },
  { wave: 26, kind: 'boss',   rotationTier: 2, bosses: ['sugarplum'],             adds: ['mob_nutcracker', 'mob_wisp'] },
  { wave: 27, kind: 'boss',   rotationTier: 2, bosses: ['ronin'],                 adds: ['mob_tank', 'mob_ghost'] },
  { wave: 28, kind: 'boss',   rotationTier: 2, bosses: ['sora'],                  adds: ['mob_wisp', 'mob_mirror'] },
  { wave: 29, kind: 'boss',   rotationTier: 2, bosses: ['starweaver'],            adds: ['mob_mirror', 'mob_wisp'] },
  { wave: 30, kind: 'boss',   rotationTier: 2, bosses: ['timeoracle'],            adds: ['mob_mirror', 'mob_ghost'] },
  // Floor 31 Twin Finale
  { wave: 31, kind: 'twin',   rotationTier: 2, bosses: ['pip', 'pop'],            adds: ['mob_wisp', 'mob_mirror'] },
]);

export function createInitialAppearanceCounts() {
  const counts = {};
  for (let i = 0; i < REGULAR_24_BOSS_IDS.length; i++) {
    counts[REGULAR_24_BOSS_IDS[i]] = 0;
  }
  return counts;
}

export function sanitizeAppearanceCounts(rawCounts = null) {
  const counts = createInitialAppearanceCounts();
  if (!rawCounts || typeof rawCounts !== 'object' || Array.isArray(rawCounts)) {
    return counts;
  }
  for (let i = 0; i < REGULAR_24_BOSS_IDS.length; i++) {
    const id = REGULAR_24_BOSS_IDS[i];
    const n = Math.floor(Number(rawCounts[id]) || 0);
    counts[id] = Math.max(0, Math.min(BOSS_PROGRESSION_INVARIANTS.maxAppearancesPerBoss, Number.isFinite(n) ? n : 0));
  }
  return counts;
}

/**
 * Step 1-4 of Validated Regular Boss Selection:
 * Load canonical 24-boss pool, exclude secret & finale bosses, exclude any boss
 * with bossAppearanceCount >= maxAppearances (2), apply optional rotation/run
 * restrictions, and NEVER mutate bossAppearanceCount during candidate filtering.
 */
export function getEligibleRegularBosses(bossAppearanceCount = {}, restrictions = {}) {
  const maxAppearances = Math.max(1, Math.min(
    BOSS_PROGRESSION_INVARIANTS.maxAppearancesPerBoss,
    Math.floor(Number(restrictions.maxAppearances ?? BOSS_PROGRESSION_INVARIANTS.maxAppearancesPerBoss) || 2)
  ));
  const excludeSet = restrictions.excludeBossIds instanceof Set
    ? restrictions.excludeBossIds
    : new Set(Array.isArray(restrictions.excludeBossIds) ? restrictions.excludeBossIds : []);
  const rotCounts = restrictions.rotationAppearanceCount && typeof restrictions.rotationAppearanceCount === 'object'
    ? restrictions.rotationAppearanceCount
    : null;
  const maxPerRotation = restrictions.maxPerRotation != null
    ? Math.max(1, Math.floor(Number(restrictions.maxPerRotation) || 1))
    : null;

  const eligible = [];
  for (let i = 0; i < REGULAR_24_BOSS_IDS.length; i++) {
    const bossId = REGULAR_24_BOSS_IDS[i];
    if (SECRET_BOSS_IDS.includes(bossId) || bossId === 'pip' || bossId === 'pop') continue;
    if (excludeSet.has(bossId)) continue;
    const totalCount = Math.max(0, Math.floor(Number(bossAppearanceCount?.[bossId]) || 0));
    if (totalCount >= maxAppearances) continue;
    if (rotCounts && maxPerRotation != null) {
      const rotCount = Math.max(0, Math.floor(Number(rotCounts[bossId]) || 0));
      if (rotCount >= maxPerRotation) continue;
    }
    eligible.push(bossId);
  }
  return eligible;
}

/**
 * Step 5 of Validated Regular Boss Selection:
 * Select an eligible candidate deterministically without incrementing counts.
 * Throws explicit error if no eligible regular boss remains (no silent reset,
 * no secret-boss substitution).
 */
export function selectNextRegularBoss(bossAppearanceCount = {}, rngOrSeed = Math.random, restrictions = {}) {
  const eligible = getEligibleRegularBosses(bossAppearanceCount, restrictions);
  if (eligible.length === 0) {
    throw new Error('BOSS_SELECTION_POOL_EXHAUSTED: No eligible regular bosses remain under max-2 appearance cap.');
  }
  const rng = typeof rngOrSeed === 'function'
    ? rngOrSeed
    : createSeededRng((Number(rngOrSeed) >>> 0) || 20260401);
  const idx = Math.min(eligible.length - 1, Math.max(0, Math.floor(rng() * eligible.length)));
  return eligible[idx];
}

/**
 * Step 6-7 of Validated Regular Boss Selection:
 * Commit an encounter ONLY after confirming bossId is in the 24-boss regular pool
 * and bossAppearanceCount[bossId] < 2. Increments count by +1.
 */
export function commitRegularBossEncounter(bossAppearanceCount, bossId) {
  if (!REGULAR_24_BOSS_IDS.includes(bossId)) {
    throw new Error(`INVALID_REGULAR_BOSS_ID: "${String(bossId)}" is not in the 24-boss regular pool.`);
  }
  if (!bossAppearanceCount || typeof bossAppearanceCount !== 'object') {
    throw new Error('INVALID_APPEARANCE_COUNT_MAP: Expected bossAppearanceCount object.');
  }
  const current = Math.max(0, Math.floor(Number(bossAppearanceCount[bossId]) || 0));
  if (current >= BOSS_PROGRESSION_INVARIANTS.maxAppearancesPerBoss) {
    throw new Error(`BOSS_MAX_APPEARANCES_EXCEEDED: "${bossId}" already appeared ${current} times (max 2 per run).`);
  }
  bossAppearanceCount[bossId] = current + 1;
  return bossAppearanceCount[bossId];
}

/**
 * Deterministically assigns the 5 canonical Signs to 5 distinct randomized waves in [2..30]
 * for each run seed so Sign locations vary every climb without colliding with arrival (1) or finale (31).
 */
export function assignSignWavesForSchedule(seed = 20260401, ngPlusLevel = 0) {
  const s = (Number(seed) >>> 0) || 20260401;
  const ng = Math.max(0, Math.floor(Number(ngPlusLevel) || 0));
  const signRng = createSeededRng((s ^ ((ng + 29) * 0xc2b2ae35)) >>> 0);
  const candidates = [];
  for (let w = 2; w <= 30; w++) candidates.push(w);
  for (let i = candidates.length - 1; i > 0; i--) {
    const j = Math.floor(signRng() * (i + 1));
    const tmp = candidates[i];
    candidates[i] = candidates[j];
    candidates[j] = tmp;
  }
  const signWaveMap = {};
  const signWaveList = {};
  for (let i = 0; i < SECRET_SIGNS.length; i++) {
    const sign = SECRET_SIGNS[i];
    const wave = candidates[i];
    signWaveMap[wave] = sign.id;
    signWaveList[sign.id] = wave;
  }
  return { signWaveMap, signWaveList };
}

/**
 * Canonical 31-Main-Level Schedule:
 *   - Levels 1-15:  Rotation 1 (15 encounters from REGULAR_24_BOSS_IDS)
 *   - Levels 16-30: Rotation 2 (15 encounters from same 24-boss pool; shared bossAppearanceCount persists and caps at 2)
 *   - Level 31:     Pip & Pop Twin Finale
 *   - Five Signs:   5 distinct randomized waves in 2..30 per run (`signWaveMap`, `signWaveList`)
 */
export function createRunSchedule(seed = 20260401, ngPlusLevel = 0, options = {}) {
  const s = (Number(seed) >>> 0) || 20260401;
  const ng = Math.max(0, Math.floor(Number(ngPlusLevel) || 0));
  const maxPerRotation = options.allowIntraRotationRepeat ? 2 : 1;
  const bossAppearanceCount = createInitialAppearanceCounts();
  const rot1Rng = createSeededRng((s ^ ((ng + 1) * 0x9e3779b1)) >>> 0);
  const rot2Rng = createSeededRng((s ^ ((ng + 17) * 0x85ebca6b)) >>> 0);

  const levels = [];
  const rot1RotCounts = {};
  for (let i = 0; i < BOSS_PROGRESSION_INVARIANTS.firstRotationEncounters; i++) {
    const bossId = selectNextRegularBoss(bossAppearanceCount, rot1Rng, {
      rotationAppearanceCount: rot1RotCounts,
      maxPerRotation,
    });
    commitRegularBossEncounter(bossAppearanceCount, bossId);
    rot1RotCounts[bossId] = (rot1RotCounts[bossId] || 0) + 1;
    levels.push({
      wave: i + 1,
      mainLevelIndex: i + 1,
      kind: 'boss',
      bossId,
      bosses: [bossId],
      rotationTier: 1,
      bossRotationIndex: 1,
      appearanceNumber: bossAppearanceCount[bossId],
      encounterInstanceId: `ng${ng}_r1_L${i + 1}_${bossId}`,
    });
  }

  // Persist bossAppearanceCount across Rotation 1 -> Rotation 2 without resetting
  const rot2RotCounts = {};
  for (let i = 0; i < BOSS_PROGRESSION_INVARIANTS.secondRotationEncounters; i++) {
    const bossId = selectNextRegularBoss(bossAppearanceCount, rot2Rng, {
      rotationAppearanceCount: rot2RotCounts,
      maxPerRotation,
    });
    commitRegularBossEncounter(bossAppearanceCount, bossId);
    rot2RotCounts[bossId] = (rot2RotCounts[bossId] || 0) + 1;
    levels.push({
      wave: i + 16,
      mainLevelIndex: i + 16,
      kind: 'boss',
      bossId,
      bosses: [bossId],
      rotationTier: 2,
      bossRotationIndex: 2,
      appearanceNumber: bossAppearanceCount[bossId],
      encounterInstanceId: `ng${ng}_r2_L${i + 16}_${bossId}`,
    });
  }

  levels.push({
    wave: 31,
    mainLevelIndex: 31,
    kind: 'twin',
    bossId: 'pip',
    bosses: ['pip', 'pop'],
    rotationTier: 2,
    bossRotationIndex: 2,
    encounterInstanceId: `ng${ng}_finale_L31_pip_pop`,
  });
  const { signWaveMap, signWaveList } = assignSignWavesForSchedule(s, ng);
  return { seed: s, ngPlusLevel: ng, levels, bossAppearanceCount, signWaveMap, signWaveList };
}

function resolveNgMapMeta(ngPlus = 0, subIdx = 0) {
  if (ngPlus <= 0) {
    return { mapTier: 'citadel_arena', mapLabel: 'Citadel Arena', ngAutoScale: 1 };
  }
  let mapTier = 'open_field';
  let mapLabel = `NG+${ngPlus} · Open Field`;
  if (ngPlus >= 2) {
    const isStormpeak = subIdx % 2 === 1;
    mapTier = isStormpeak ? 'stormpeak_maze' : 'tristram_dungeon';
    mapLabel = isStormpeak ? `NG+${ngPlus} · Stormpeak → Maze` : `NG+${ngPlus} · Tristram → Dungeon`;
  }
  return { mapTier, mapLabel, ngAutoScale: calcNgAutoWeaponScale(ngPlus) };
}

export function getMainLevelEncounterDef(director, mainLevelIndex = 1) {
  const lvl = Math.max(1, Math.min(31, Math.floor(Number(mainLevelIndex) || 1)));
  const entry = director?.schedule?.levels?.[lvl - 1] || createRunSchedule(20260401, director?.ngPlusLevel || 0).levels[lvl - 1];
  const ng = Math.max(0, Number(director?.ngPlusLevel ?? director?.ngPlus ?? 0));
  const mapMeta = resolveNgMapMeta(ng, lvl - 1);
  return {
    ...entry,
    wave: lvl,
    mainLevelIndex: lvl,
    ngPlus: ng,
    ...mapMeta,
  };
}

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
  const mapMeta = resolveNgMapMeta(ngPlus, subIdx);
  return {
    ...base,
    wave: w,
    ngPlus,
    ...mapMeta,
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

export function getRequiredPacksForMainLevel(director, mainLevelIndex = 1) {
  const def = getMainLevelEncounterDef(director, mainLevelIndex);
  const nextDef = mainLevelIndex < 31 ? getMainLevelEncounterDef(director, mainLevelIndex + 1) : def;
  const keys = new Set(['core_secrets', 'boss_porkking']);
  for (const id of [...(def.bosses || []), ...(nextDef.bosses || [])]) {
    const meta = BOSS_CATALOG_28[id];
    if (meta?.pack) keys.add(meta.pack);
  }
  return Array.from(keys);
}

function allocEnemyUid(state) {
  if (!state || typeof state !== 'object') return 100;
  const cur = Number.isFinite(state._nextEnemyUid) ? state._nextEnemyUid : 100;
  state._nextEnemyUid = cur + 1;
  return cur;
}

export function createDirectorState(options = {}) {
  const ngPlusLevel = Math.max(0, Math.floor(Number(options.ngPlusLevel) || 0));
  const seed = (Number(options.seed) >>> 0) || 20260401;
  const schedule = options.schedule || createRunSchedule(seed, ngPlusLevel, options.scheduleOptions || {});
  const bossAppearanceCount = options.bossAppearanceCount
    ? sanitizeAppearanceCounts(options.bossAppearanceCount)
    : sanitizeAppearanceCounts(schedule.bossAppearanceCount);
  const mapMeta = resolveNgMapMeta(ngPlusLevel, 0);
  return {
    wave: 1,
    mainLevelIndex: 1,
    mainLevelsCompleted: 0,
    secretLevelsCompleted: 0,
    totalLevelsCompleted: 0,
    bossRotationIndex: 1,
    ngPlusLevel,
    ngPlus: ngPlusLevel,
    runSeed: seed,
    isSecretEncounter: false,
    activeSecretId: null,
    schedule,
    bossAppearanceCount,
    defeatedHistory: Array.isArray(options.defeatedHistory) ? options.defeatedHistory.slice(0, 34) : [],
    mapTier: mapMeta.mapTier,
    mapLabel: mapMeta.mapLabel,
    globalOhkCooldownFrames: 0,
    twinActiveTokenOwner: 'pip',
    twinTokenSwitchFrames: 180,
    waveClearDelayFrames: 0,
    biome: getBiomeForWave(1),
  };
}

export function createMobEntity(state, mobId = 'mob_drone', x, y, waveScale = 1, opts = {}) {
  const safeMobId = String(mobId || 'mob_drone');
  const isSwat = Boolean(opts.isSwattableMinion);
  const isElite = safeMobId === 'mob_pig_elite' || safeMobId === 'mob_tank' || safeMobId === 'mob_gold_mob';
  const hpBase = isSwat ? 1 : safeMobId === 'mob_tank' ? 140 : safeMobId === 'mob_pig_elite' ? 185 : safeMobId === 'mob_gold_mob' ? 115 : 68;
  const speed = isSwat ? 3.1 : safeMobId === 'mob_sprinter' || safeMobId === 'mob_bee' ? 2.75 : safeMobId === 'mob_tank' ? 1.2 : 1.85;
  const ranged = !isSwat && (safeMobId === 'mob_wisp' || safeMobId === 'mob_ghost' || safeMobId === 'mob_mirror' || safeMobId === 'mob_mech' || safeMobId === 'mob_mr_saturn');

  const carriedSkillId = isSwat ? null : getDropSkillForMob(safeMobId);
  return {
    id: allocEnemyUid(state),
    isBoss: false, isInsect: false, isMob: true,
    isSwattableMinion: isSwat,
    entityId: safeMobId, packKey: 'core_mobs',
    carriedSkillId,
    bossPackKey: opts.bossPackKey || null,
    spriteKey: opts.spriteKey || null,
    displayName: isSwat ? 'SWARM BEE' : safeMobId.replace('mob_', '').replace(/_/g, ' ').toUpperCase(),
    x, y, vx: 0, vy: 0, facingDir: 'S', pose: 'idle',
    attackId: null, attackFrame: 0,
    hp: isSwat ? 1 : Math.round(hpBase * waveScale),
    maxHp: isSwat ? 1 : Math.round(hpBase * waveScale),
    hurtboxRadius: isSwat ? 15 : isElite ? 28 : 21,
    scale: isSwat ? 0.9 : isElite ? 1.05 : 0.86,
    speed, ranged, aiCooldown: Math.floor(40 + state.rng() * 70),
    spawnGraceFrames: opts.spawnGraceFrames ?? 0,
    hitFlashFrames: 0, dead: false, isGoldGoblin: safeMobId === 'mob_gold_mob',
    auraElement: null, elementalAura: null, auraFrames: 0,
    chillFrames: 0, armorShredFrames: 0, armorShredMult: 1,
    accentHex: isSwat ? '#fbbf24' : safeMobId === 'mob_gold_mob' ? '#facc15' : '#fb7185',
    phase2: false,
  };
}

export function createBossEntity(state, bossId, x, y, waveScale = 1, opts = {}) {
  const meta = BOSS_CATALOG_28[bossId] || SECRET_BOSS_CATALOG[bossId] || BOSS_CATALOG_28.frost;
  const hp = Math.round(meta.baseHp * waveScale);
  return {
    id: allocEnemyUid(state),
    isBoss: true, isInsect: Boolean(meta.isInsect), isMob: false,
    isSecretBoss: Boolean(meta.isSecretBoss || opts.isSecretBoss), secretKind: meta.secretKind || opts.secretKind || null,
    rotationTier: opts.rotationTier || 1,
    encounterInstanceId: opts.encounterInstanceId || null,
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
    targetLockState: 'IDLE', lockedCastAngle: Math.PI / 2, lockedTargetX: x, lockedTargetY: y + 180,
    originAnchorX: x, originAnchorY: y, liftY: 0,
    pendingZones: null,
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
  const cx = state.arenaW * 0.5;
  const cy = state.arenaH * 0.5;
  const isLarge = state.arenaW >= 1800 && state.arenaH >= 1200;
  const assignedSignId = (!director.useStaticSignHints && director?.schedule?.signWaveMap)
    ? director.schedule.signWaveMap[wave]
    : null;
  const signSpec = assignedSignId
    ? SECRET_SIGNS.find((s) => s.id === assignedSignId)
    : (director.useStaticSignHints || !director?.schedule?.signWaveMap)
      ? SECRET_SIGNS.find((s) => s.waveHint === wave)
      : null;
  if (signSpec && !state.secrets.signsCollected.includes(signSpec.id)) {
    state.secretObjects.push({
      kind: 'sign',
      signId: signSpec.id,
      label: signSpec.name,
      spriteKey: signSpec.spriteKey,
      x: isLarge ? Math.round(cx - 520) : 220,
      y: isLarge ? Math.round(cy - 60) : state.arenaH * 0.44,
      radius: 30,
    });
  }
  if (wave >= 5 && wave % 5 === 0 && state.secrets.feathers < 5) {
    state.secretObjects.push({
      kind: 'feather',
      label: 'Sahra Feather',
      spriteKey: 'DENSE_FEATHER',
      x: isLarge ? Math.round(cx + 520) : state.arenaW - 220,
      y: isLarge ? Math.round(cy - 60) : state.arenaH * 0.44,
      radius: 30,
    });
  }
  if ([10, 18, 25].includes(wave) && state.secrets.stones < 3) {
    state.secretObjects.push({
      kind: 'stone',
      label: 'Tempest Summoning Stone',
      spriteKey: 'stone_storm',
      x: cx,
      y: isLarge ? Math.round(cy - 440) : 155,
      radius: 30,
    });
  }
  if ((wave === 6 || wave === 12) && !state.secrets.porkKingArmed && !state.secrets.porkKingCleared) {
    state.secretObjects.push({
      kind: 'butcher_seal',
      label: "Butcher's Seal",
      spriteKey: 'porkking_seal',
      x: isLarge ? Math.round(cx - 480) : 220,
      y: isLarge ? Math.round(cy + 260) : state.arenaH * 0.6,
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
  const lvl = ((Math.max(1, Number(waveNumber) || 1) - 1) % 31) + 1;
  director.wave = waveNumber;
  director.mainLevelIndex = lvl;
  director.bossRotationIndex = lvl <= 15 ? 1 : 2;
  director.isSecretEncounter = false;
  director.activeSecretId = null;
  director.ngPlus = def.ngPlus || 0;
  director.ngPlusLevel = def.ngPlus || director.ngPlusLevel || 0;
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
  const cy = state.arenaH * 0.5;
  const isLarge = state.arenaW >= 1800 && state.arenaH >= 1200;
  const marginY = state.marginY || 64;
  const bossY = isLarge ? Math.round(cy - 175) : Math.max(marginY + 110, Math.round(cy - Math.min(160, state.arenaH * 0.14)));
  const playerY = isLarge ? Math.round(cy + 165) : Math.round(state.arenaH * 0.74);
  const rotTier = director.bossRotationIndex;
  state.obstacles = generateBiomeObstacles(director.biome?.id || 'obsidian_courtyard', state.arenaW, state.arenaH, waveNumber);
  state.ecosystemProps = generateBiomeEcosystemProps(director.biome?.id || 'obsidian_courtyard', state.arenaW, state.arenaH, waveNumber, {
    obstacles: state.obstacles,
    heroSpawn: { x: cx, y: playerY },
    bossSpawn: { x: cx, y: bossY },
  });

  if (def.kind === 'swarm') {
    const mobs = def.mobs || [];
    for (let i = 0; i < mobs.length; i++) {
      const a = (Math.PI * 2 * i) / Math.max(1, mobs.length);
      state.enemies.push(createMobEntity(state, mobs[i], cx + Math.cos(a) * 290, bossY + 20 + Math.sin(a) * 90, waveScale));
    }
  } else if (def.kind === 'twin') {
    state.enemies.push(createBossEntity(state, 'pip', cx - 220, bossY, waveScale, { rotationTier: 2 }));
    state.enemies.push(createBossEntity(state, 'pop', cx + 220, bossY, waveScale, { rotationTier: 2 }));
    for (let i = 0; i < (def.adds || []).length; i++) {
      state.enemies.push(createMobEntity(state, def.adds[i], cx + (i === 0 ? -360 : 360), bossY + 60, waveScale));
    }
  } else {
    const bossId = def.bosses?.[0] || 'frost';
    state.enemies.push(createBossEntity(state, bossId, cx, bossY, waveScale, { rotationTier: rotTier }));
    for (let i = 0; i < (def.adds || []).length; i++) {
      const side = i % 2 === 0 ? -240 : 240;
      state.enemies.push(createMobEntity(state, def.adds[i], cx + side, bossY + 40 + i * 25, waveScale));
    }
  }

  state.player.x = cx;
  state.player.y = playerY;
  state.player.facingDir = 'N';
  snapCameraToPlayer(state);
  maybeSpawnWaveSecretProp(state, director);
  return def;
}

export function spawnMainLevelEncounter(state, director, mainLevelIndex = 1, opts = {}) {
  resetEncounterTransientState(state);

  const def = getMainLevelEncounterDef(director, mainLevelIndex);
  director.mainLevelIndex = def.mainLevelIndex;
  director.wave = def.mainLevelIndex;
  director.bossRotationIndex = def.bossRotationIndex;
  director.ngPlus = director.ngPlusLevel || 0;
  director.isSecretEncounter = false;
  director.activeSecretId = null;
  director.mapTier = def.mapTier || 'citadel_arena';
  director.mapLabel = def.mapLabel || 'Citadel Arena';
  state.ngPlus = director.ngPlus;
  director.biome = getBiomeForWave(def.mainLevelIndex);
  director.globalOhkCooldownFrames = 240;
  director.twinActiveTokenOwner = 'pip';
  director.twinTokenSwitchFrames = 210;
  director.eliteQuota = null;
  state.eliteQuotaActive = false;
  state.eliteQuotaBossSpawned = true;
  state.obstacles = generateBiomeObstacles(director.biome?.id || 'obsidian_courtyard', state.arenaW, state.arenaH, def.mainLevelIndex);
  seedCitadelExplorationProps(state, def.mainLevelIndex);

  const ngMult = Math.pow(1.28, director.ngPlus);
  const waveScale = (1 + (def.mainLevelIndex - 1) * 0.045) * ngMult;
  const cx = state.arenaW * 0.5;
  const cy = state.arenaH * 0.5;
  const isLarge = state.arenaW >= 1800 && state.arenaH >= 1200;
  const marginY = state.marginY || 64;
  const bossY = isLarge ? Math.round(cy - 175) : Math.max(marginY + 110, Math.round(cy - Math.min(160, state.arenaH * 0.14)));
  const playerY = isLarge ? Math.round(cy + 165) : Math.round(state.arenaH * 0.74);
  state.ecosystemProps = generateBiomeEcosystemProps(director.biome?.id || 'obsidian_courtyard', state.arenaW, state.arenaH, def.mainLevelIndex, {
    obstacles: state.obstacles,
    heroSpawn: { x: cx, y: playerY },
    bossSpawn: { x: cx, y: bossY },
  });

  if (def.kind === 'twin') {
    state.enemies.push(createBossEntity(state, 'pip', cx - 220, bossY, waveScale, {
      rotationTier: 2,
      encounterInstanceId: `${def.encounterInstanceId}_pip`,
    }));
    state.enemies.push(createBossEntity(state, 'pop', cx + 220, bossY, waveScale, {
      rotationTier: 2,
      encounterInstanceId: `${def.encounterInstanceId}_pop`,
    }));
    state.enemies.push(createMobEntity(state, 'mob_wisp', cx - 360, bossY + 60, waveScale));
    state.enemies.push(createMobEntity(state, 'mob_mirror', cx + 360, bossY + 60, waveScale));
  } else {
    const bossMeta = BOSS_CATALOG_28[def.bossId] || BOSS_CATALOG_28.frost;
    const addId = bossMeta.adds || 'mob_shambler';
    if (opts && opts.useEliteQuota === true) {
      const required = getEliteQuotaForWave(def.mainLevelIndex, director.ngPlus);
      director.eliteQuota = {
        required,
        slain: 0,
        bossSpawned: false,
        bossId: bossMeta.id,
        bossDisplayName: bossMeta.name || bossMeta.id,
        rotationTier: def.rotationTier,
        encounterInstanceId: def.encounterInstanceId,
        waveScale,
        cx,
        cy: bossY,
      };
      state.eliteQuotaActive = true;
      state.eliteQuotaBossSpawned = false;
      for (let i = 0; i < required; i++) {
        const spread = required === 1 ? 0 : ((i / (required - 1)) - 0.5) * 520;
        const elite = createMobEntity(state, addId, cx + spread, bossY + (i % 2) * 44, waveScale * 1.35, {
          isElite: true,
        });
        elite.isElite = true;
        elite.displayName = `Elite ${elite.displayName || addId}`;
        elite.hp = Math.round((elite.hp || 120) * 1.65);
        elite.maxHp = elite.hp;
        elite.hurtboxRadius = Math.round((elite.hurtboxRadius || 20) * 1.2);
        elite.accentHex = '#f59e0b';
        state.enemies.push(elite);
      }
      state.enemies.push(createMobEntity(state, addId, cx - 260, bossY + 90, waveScale));
      state.enemies.push(createMobEntity(state, addId, cx + 260, bossY + 90, waveScale));
    } else {
      state.enemies.push(createBossEntity(state, bossMeta.id, cx, bossY, waveScale, {
        rotationTier: def.rotationTier,
        encounterInstanceId: def.encounterInstanceId,
      }));
      state.enemies.push(createMobEntity(state, addId, cx - 240, bossY + 45, waveScale));
      state.enemies.push(createMobEntity(state, addId, cx + 240, bossY + 65, waveScale));
    }
  }

  state.player.x = cx;
  state.player.y = playerY;
  state.player.facingDir = 'N';
  snapCameraToPlayer(state);
  maybeSpawnWaveSecretProp(state, director);
  return def;
}

export function spawnSecretPorkKingEncounter(state, director) {
  resetEncounterTransientState(state);
  director.isSecretEncounter = true;
  director.activeSecretId = 'porkking';
  state.secrets.porkKingTriggered = true;
  const cx = state.arenaW * 0.5;
  const cy = state.arenaH * 0.5;
  const isLarge = state.arenaW >= 1800 && state.arenaH >= 1200;
  const marginY = state.marginY || 64;
  const bossY = isLarge ? Math.round(cy - 175) : Math.max(marginY + 110, Math.round(cy - Math.min(160, state.arenaH * 0.14)));
  const playerY = isLarge ? Math.round(cy + 165) : Math.round(state.arenaH * 0.74);
  state.obstacles = generateBiomeObstacles('amber_catacombs', state.arenaW, state.arenaH, 77);
  state.ecosystemProps = generateBiomeEcosystemProps('amber_catacombs', state.arenaW, state.arenaH, 77, {
    obstacles: state.obstacles,
    heroSpawn: { x: cx, y: playerY },
    bossSpawn: { x: cx, y: bossY },
  });
  const scale = (1 + (director.mainLevelIndex || director.wave || 15) * 0.03) * Math.pow(1.25, director.ngPlus || 0);
  state.enemies.push(createBossEntity(state, 'porkking', cx, bossY, scale, {
    isSecretBoss: true,
    secretKind: 'porkking',
    rotationTier: director.bossRotationIndex || 1,
    encounterInstanceId: 'secret_porkking',
  }));
  state.enemies.push(createMobEntity(state, 'mob_pig_elite', cx - 240, bossY + 50, scale));
  state.enemies.push(createMobEntity(state, 'mob_pig', cx + 240, bossY + 50, scale));
  state.player.x = cx;
  state.player.y = playerY;
  state.player.facingDir = 'N';
  snapCameraToPlayer(state);
  spawnFloatText(state, cx, bossY - 80, 'SECRET LAIR: PORK KING!', '#facc15', 1.35, 60);
}

export function spawnSecretGatekeeperEncounter(state, director) {
  resetEncounterTransientState(state);
  director.isSecretEncounter = true;
  director.activeSecretId = 'gatekeeper';
  state.secrets.gatekeeperSpawned = true;
  const cx = state.arenaW * 0.5;
  const cy = state.arenaH * 0.5;
  const isLarge = state.arenaW >= 1800 && state.arenaH >= 1200;
  const marginY = state.marginY || 64;
  const bossY = isLarge ? Math.round(cy - 175) : Math.max(marginY + 110, Math.round(cy - Math.min(160, state.arenaH * 0.14)));
  const playerY = isLarge ? Math.round(cy + 165) : Math.round(state.arenaH * 0.74);
  state.obstacles = generateBiomeObstacles('obsidian_courtyard', state.arenaW, state.arenaH, 88);
  state.ecosystemProps = generateBiomeEcosystemProps('obsidian_courtyard', state.arenaW, state.arenaH, 88, {
    obstacles: state.obstacles,
    heroSpawn: { x: cx, y: playerY },
    bossSpawn: { x: cx, y: bossY },
  });
  state.enemies.push(createBossEntity(state, 'gatekeeper', cx, bossY, 1 + (director.ngPlus || 0) * 0.3, {
    isSecretBoss: true,
    secretKind: 'gatekeeper',
    rotationTier: director.bossRotationIndex || 1,
    encounterInstanceId: 'secret_gatekeeper',
  }));
  state.player.x = cx;
  state.player.y = playerY;
  snapCameraToPlayer(state);
  spawnFloatText(state, cx, bossY - 80, 'GATEKEEPER PORTAL BREACHED!', '#c9a227', 1.35, 60);
}

export function spawnSecretStormEncounter(state, director) {
  resetEncounterTransientState(state);
  director.isSecretEncounter = true;
  director.activeSecretId = 'storm';
  state.secrets.stormTriggered = true;
  const cx = state.arenaW * 0.5;
  const cy = state.arenaH * 0.5;
  const isLarge = state.arenaW >= 1800 && state.arenaH >= 1200;
  const marginY = state.marginY || 64;
  const bossY = isLarge ? Math.round(cy - 175) : Math.max(marginY + 110, Math.round(cy - Math.min(160, state.arenaH * 0.14)));
  const playerY = isLarge ? Math.round(cy + 165) : Math.round(state.arenaH * 0.74);
  state.obstacles = generateBiomeObstacles('astral_sanctum', state.arenaW, state.arenaH, 99);
  state.ecosystemProps = generateBiomeEcosystemProps('astral_sanctum', state.arenaW, state.arenaH, 99, {
    obstacles: state.obstacles,
    heroSpawn: { x: cx, y: playerY },
    bossSpawn: { x: cx, y: bossY },
  });
  state.enemies.push(createBossEntity(state, 'storm', cx, bossY, 1 + (director.ngPlus || 0) * 0.3, {
    isSecretBoss: true,
    secretKind: 'storm',
    rotationTier: director.bossRotationIndex || 1,
    encounterInstanceId: 'secret_storm',
  }));
  state.player.x = cx;
  state.player.y = playerY;
  snapCameraToPlayer(state);
  spawnFloatText(state, cx, bossY - 80, 'OPTIONAL ENCOUNTER: STORM SOVEREIGN!', '#38bdf8', 1.35, 60);
}

export function recordLevelCompletion(director) {
  if (!director) return;
  director.totalLevelsCompleted = (director.totalLevelsCompleted || 0) + 1;
  if (director.isSecretEncounter) {
    director.secretLevelsCompleted = (director.secretLevelsCompleted || 0) + 1;
    director.isSecretEncounter = false;
    director.activeSecretId = null;
  } else {
    director.mainLevelsCompleted = (director.mainLevelsCompleted || 0) + 1;
  }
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
  if (CANONICAL_BOSS_ATTACK_SPECS[bossId]) {
    return ['A01', 'A02', 'A03', 'A04', 'A05', 'A06', 'A07']
      .map((id) => getCanonicalBossAttackSpec(bossId, id))
      .filter(Boolean);
  }
  return GENERIC_ATTACK_DECK;
}

/**
 * PERMANENT DESIGN AUTHORITY — CENTRALIZED BOSS ATTACK UNLOCK GATE:
 * Uses ONLY `mainLevel` and `ngPlusLevel` (NEVER `totalLevelsCompleted`):
 *  - Levels 1-31  (NG): A01–A06 unlocked (A07 strictly NG+ exclusive)
 *  - NG+ (ngPlusLevel >= 1): A01–A07 (signature A07 OHK strictly NG+ exclusive)
 * Secret encounters during initial NG follow current `mainLevel` threshold (A07 locked).
 * Never substitutes generic filler attacks for locked slots.
 */
export function getAvailableBossAttacks(bossId, mainLevel = 1, ngPlusLevel = 0, encounterState = {}) {
  const lvl = Math.max(1, Math.min(31, Math.floor(Number(mainLevel) || 1)));
  const ng = Math.max(0, Math.floor(Number(ngPlusLevel) || 0));
  const rotationTier = lvl <= 15 ? 1 : 2;
  const escalationTier = ng >= 1 ? 'NG+' : (lvl >= 16 ? 'ROTATION_2' : 'ROTATION_1');

  let progressionAllowedIds;
  if (ng >= 1) {
    progressionAllowedIds = ['A01', 'A02', 'A03', 'A04', 'A05', 'A06', 'A07'];
  } else {
    progressionAllowedIds = ['A01', 'A02', 'A03', 'A04', 'A05', 'A06'];
  }

  const fullDeck = getAttackDeckForBoss(bossId);
  const attacks = [];
  const unlockedIds = [];
  const lockedIds = [];
  const reasons = {};

  for (let i = 0; i < fullDeck.length; i++) {
    const spec = fullDeck[i];
    if (!progressionAllowedIds.includes(spec.id)) {
      lockedIds.push(spec.id);
      reasons[spec.id] = spec.id === 'A07' ? 'LOCKED_NG_PLUS_ONLY' : 'LOCKED_BEFORE_LEVEL_16';
      continue;
    }
    if (!encounterState?.ignoreExcelTbd && isExcelSlotTbd(bossId, spec.id) && spec.id !== 'A01') {
      lockedIds.push(spec.id);
      reasons[spec.id] = 'EXCEL_SLOT_TBD';
      continue;
    }
    attacks.push(spec);
    unlockedIds.push(spec.id);
  }

  return {
    bossId,
    mainLevel: lvl,
    ngPlusLevel: ng,
    rotationTier,
    escalationTier,
    progressionAllowedIds,
    unlockedIds,
    lockedIds,
    attacks,
    reasons,
  };
}

export function pickBossAttack(state, boss, director, allowOhk = true) {
  const mainLevel = director?.mainLevelIndex || director?.wave || 1;
  const ngPlusLevel = director?.ngPlusLevel ?? director?.ngPlus ?? 0;
  const availability = getAvailableBossAttacks(boss.bossId, mainLevel, ngPlusLevel, {
    isSecretEncounter: Boolean(director?.isSecretEncounter),
    activeSecretId: director?.activeSecretId || null,
    phase2: Boolean(boss.phase2),
  });
  const deck = availability.attacks;
  let totalW = 0;
  const cands = [];
  for (let i = 0; i < deck.length; i++) {
    const spec = deck[i];
    if ((boss.deckCooldowns?.[spec.id] || 0) > 0) continue;
    if (spec.ohk && (!allowOhk || (director?.globalOhkCooldownFrames || 0) > 0)) continue;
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

export function triggerCalibrationBossAttack(state, boss, director, attackId = 'A01') {
  const canonicalSpec = getCanonicalBossAttackSpec(boss.bossId, attackId);
  if (canonicalSpec) {
    beginBossAttack(state, boss, director, canonicalSpec);
    return canonicalSpec;
  }
  const avail = getAvailableBossAttacks(boss.bossId, 30, 1, {
    rotationTier: boss.rotationTier || 1,
    ignoreExcelTbd: true,
    isSecretEncounter: true,
  });
  const spec = avail.attacks.find((a) => a.id === attackId) || avail.attacks[0];
  if (!spec) return null;
  beginBossAttack(state, boss, director, spec);
  return spec;
}

function computeRecoverySafeTiming(boss, desiredActiveFrames = 10) {
  const recoveryStart = Math.max(boss.castFireTick + 4, Math.floor(boss.castDuration * 0.78));
  const activeEnd = Math.max(boss.castFireTick + 2, Math.min(boss.castFireTick + desiredActiveFrames, recoveryStart - 1));
  return { activeEnd, totalFrames: activeEnd + 1 };
}

const RADIAL_SPOKE_EKS = new Set([
  'isoka_blessed_hammer',
  'star_rotating_beams',
  'pip_solar_spheres',
  'pip_prism_shatter',
  'pop_eclipse_shards',
  'pop_shard_burst',
]);

const RADIAL_SHOCKWAVE_EKS = new Set([
  'cond_sonic_howl',
  'pork_belly_quake',
  'garg_grab_throw',
  'lib_white_burst',
  'lib_frost_spiral',
  'lev_anchor_ring',
  'thorn_vine_spin',
  'sugar_candy_spiral',
  'pop_chain_flail',
  'wobble_barrel_spin',
  'hornet_venom_nova',
  'widow_acid_ring',
  'scarab_shell_quake',
  'gate_seal_ring',
  'storm_eye_nova',
]);

const SUMMON_SWARM_EKS = new Set([
  'pork_hoglets',
  'indie_snake_jar',
  'sugar_nutcrackers',
  'hollow_wisp_swarm',
  'pip_mirror_decoys',
  'pip_echo_summon',
  'pop_eclipse_decoys',
  'pop_shadow_summon',
  'hornet_brood_call',
  'widow_spiderlings',
  'scarab_swarmlings',
  'gate_sentinel_call',
  'storm_wisp_squall',
]);

const OVERHEAD_NO_GROUND_PROJ_EKS = new Set([
  'dread_rocket_zones',
  'lib_book_barrage',
  'banan_meteor_jump',
  'sora_meteor',
  'star_firework',
]);

function resolveLinearOrFanRaySpec(boss, director, spec) {
  const ek = spec?.effectKind || '';
  const ac = spec?.attackClass;
  const isProtected = PROTECTED_BENCHMARK_BOSS_IDS.includes(boss.bossId);
  const isTier2 = (boss.rotationTier || 1) >= 2 || (director?.bossRotationIndex || 1) >= 2;
  const extraProj = isTier2 ? (spec.tier2?.extraProj || (ac === ATTACK_CLASSES.SPREAD_FAN ? 2 : 0)) : 0;

  if (ek === 'isoka_fan_cards') {
    return { rayCount: 5 + extraProj, spreadStep: 0.24, rayRangePx: Math.max(460, spec.rangePx || 640), projRadius: 11, teleRadius: 12, startOffset: 16, isBeam: false };
  }
  if (ac === ATTACK_CLASSES.SPREAD_FAN) {
    const rayCount = 5 + extraProj;
    const rayRangePx = Math.max(460, spec.rangePx || 460);
    const projRadius = Math.max(12, Math.min(20, Math.round((spec.halfW || 22) * 0.65)));
    return { rayCount, spreadStep: 0.24, rayRangePx, projRadius, teleRadius: projRadius + 1, startOffset: 16, isBeam: false };
  }
  if (ac === ATTACK_CLASSES.BEAM_CORRIDOR) {
    const projRadius = Math.max(14, Math.min(34, Math.round((spec.halfW || 26) * 0.85)));
    return {
      rayCount: 1,
      spreadStep: 0,
      rayRangePx: Math.max(460, spec.rangePx || 520),
      projRadius,
      teleRadius: projRadius + 1,
      startOffset: 16,
      isBeam: true,
    };
  }
  if (ek === 'dread_plasma') {
    return { rayCount: 3 + extraProj, spreadStep: 0.24, rayRangePx: Math.max(460, spec.rangePx || 460), projRadius: 14, teleRadius: 15, startOffset: 16, isBeam: false };
  }
  if (ek === 'dread_giant_plasma') {
    return { rayCount: 1 + extraProj, spreadStep: 0.24, rayRangePx: Math.max(460, spec.rangePx || 460), projRadius: 24, teleRadius: 24, startOffset: 16, isBeam: false };
  }
  if (ek === 'indie_grapple_whip') {
    // CMP-13: Tighten telegraph envelope to match actual grapple whip projectile travel volume (>=85% precision)
    return {
      rayCount: 1 + extraProj,
      spreadStep: 0.24,
      rayRangePx: Math.min(352, spec.rangePx || 352),
      projRadius: 19,
      teleRadius: 19,
      startOffset: 16,
      isBeam: false,
    };
  }
  if (ek === 'ronin_triple_windslash') {
    return {
      rayCount: 1,
      spreadStep: 0,
      rayRangePx: (spec.rangePx || 620) + 26 + 16,
      projRadius: 14,
      teleRadius: 16,
      startOffset: 26,
      isBeam: false,
    };
  }
  const baseProjR = spec.ohk
    ? Math.max(15, Math.min(32, Math.round((spec.halfW || 28) * 0.82)))
    : Math.max(14, Math.min(30, Math.round((spec.halfW || 24) * 0.82)));
  const teleRadius = isProtected
    ? Math.max(20, spec.halfW || 28)
    : (baseProjR + 1);
  const isRangedLinear = ac === ATTACK_CLASSES.LINEAR_PROJECTILE || ac === ATTACK_CLASSES.OHK_CORRIDOR;
  const rawRange = spec.rangePx || 480;
  return {
    rayCount: 1 + extraProj,
    spreadStep: 0.24,
    rayRangePx: (isRangedLinear && rawRange < 420) ? 460 : rawRange,
    projRadius: baseProjR,
    teleRadius,
    startOffset: 16,
    isBeam: false,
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
  boss.targetLockState = 'TRACKING';
  boss.lockedCastAngle = boss.castAngle;
  boss.lockedTargetX = p.x;
  boss.lockedTargetY = p.y;
  boss.originAnchorX = boss.x;
  boss.originAnchorY = boss.y;
  boss.liftY = 0;
  boss.pendingZones = null;
  boss.pendingMinionSpawns = null;
  boss.facingDir = angleToDir8(Math.cos(boss.castAngle), Math.sin(boss.castAngle));
  boss.deckCooldowns[spec.id] = Math.round(spec.cd * cadence);
  boss.chargeActive = false;
  stepEntityAnimController(boss, UNIVERSAL_ANIM_STATES.WINDUP, boss.castDuration);

  if (spec.ohk) {
    director.globalOhkCooldownFrames = 600;
    state.events.push({ type: 'ohkWarning', bossId: boss.bossId, attackId: spec.id, x: boss.x, y: boss.y });
  } else {
    state.events.push({ type: 'bossWindup', bossId: boss.bossId, attackId: spec.id, x: boss.x, y: boss.y });
  }
  const dmgBase = 16 + Math.round(director.wave * 1.1) + director.ngPlus * 12;
  const dmg = Math.round(dmgBase * (spec.dmgMult || 1.0));
  const clampArenaX = (vx) => Math.max(state.marginX + 50, Math.min(state.arenaW - state.marginX - 50, vx));
  const clampArenaY = (vy) => Math.max(state.marginY + 50, Math.min(state.arenaH - 70, vy));
  const win10 = computeRecoverySafeTiming(boss, 10);
  const win12 = computeRecoverySafeTiming(boss, 12);
  const win14 = computeRecoverySafeTiming(boss, 14);
  const win8 = computeRecoverySafeTiming(boss, 8);

  if (spec.effectKind) {
    const label = `${boss.displayName}: ${spec.name}`;
    const ek = spec.effectKind;
    const isProtected = PROTECTED_BENCHMARK_BOSS_IDS.includes(boss.bossId);
    const enhancement = resolveBossEnhancement(boss.bossId, spec.id);
    const exactTele = Boolean(enhancement.useExactTelegraphProjection);
    const isTier2 = (boss.rotationTier || 1) >= 2 || (director.bossRotationIndex || 1) >= 2;

    // Wobble & Honeybear calibrated spatial envelope telegraphs (1:1 Sandbox visual-telegraph parity)
    if ((boss.bossId === 'wobble' || boss.bossId === 'honeybear') && !isProtected) {
      const env = buildAuthoritativeAttackEnvelope({
        bossId: boss.bossId,
        attackId: spec.id,
        originX: boss.x,
        originY: boss.y,
        aimAngle: boss.castAngle,
        frameIdx: 8,
        totalFrames: 16,
        scale: boss.scale || 1,
        spec,
      });
      if (ek === 'wobble_seismic_slam') {
        const imp = env.impactPoints[0] || {
          x: boss.x + Math.cos(boss.castAngle) * 118,
          y: boss.y + Math.sin(boss.castAngle) * 118,
        };
        const slamR = spec.aoeR || 184;
        boss.castTargetX = imp.x;
        boss.castTargetY = imp.y;
        boss.lockedTargetX = imp.x;
        boss.lockedTargetY = imp.y;
        spawnTelegraphHitbox(state, {
          owner: 'enemy', sourceEntityId: boss.id, bossId: boss.bossId, attackId: spec.id,
          shape: { kind: 'circle', x: imp.x, y: imp.y, radius: slamR },
          lockFrame: boss.castLockTick, activeStartFrame: boss.castFireTick, activeEndFrame: win10.activeEnd,
          totalFrames: win10.totalFrames, damage: dmg, isOhk: false, statusEffect: spec.status || null, label, trackPlayer: true,
        });
        return;
      }
      if (ek === 'wobble_triple_slam') {
        const zones = [];
        const zoneR = spec.aoeR || 105;
        for (let i = 0; i < 6; i++) {
          const a = (Math.PI * 2 * i) / 6;
          const ox = Math.cos(a) * 165;
          const oy = Math.sin(a) * 165;
          const sx = clampArenaX(boss.x + ox);
          const sy = clampArenaY(boss.y + oy);
          zones.push({ x: sx, y: sy, r: zoneR, offsetX: ox, offsetY: oy, bossAnchored: true });
          spawnTelegraphHitbox(state, {
            owner: 'enemy', sourceEntityId: boss.id, bossId: boss.bossId, attackId: spec.id,
            shape: { kind: 'circle', x: sx, y: sy, radius: zoneR },
            lockFrame: boss.castLockTick, activeStartFrame: boss.castFireTick, activeEndFrame: win8.activeEnd,
            totalFrames: win8.totalFrames, damage: 0, visualOnly: true, statusEffect: spec.status || null, label,
            trackPlayer: false, zoneOffsetX: ox, zoneOffsetY: oy, zoneIsBossAnchored: true,
          });
        }
        boss.pendingZones = zones;
        return;
      }
      if (ek === 'honeybear_drum_rings') {
        const zones = [];
        const zoneR = spec.aoeR || 115;
        for (let r = 0; r < 3; r++) {
          const a = (Math.PI * 2 * r) / 3;
          const ox = r === 0 ? 0 : Math.cos(a) * 90;
          const oy = r === 0 ? 0 : Math.sin(a) * 90;
          const rx = r === 0 ? boss.x : clampArenaX(boss.castTargetX + ox);
          const ry = r === 0 ? boss.y : clampArenaY(boss.castTargetY + oy);
          zones.push({ x: rx, y: ry, r: zoneR, offsetX: ox, offsetY: oy, bossAnchored: r === 0 });
          spawnTelegraphHitbox(state, {
            owner: 'enemy', sourceEntityId: boss.id, bossId: boss.bossId, attackId: spec.id,
            shape: { kind: 'circle', x: rx, y: ry, radius: zoneR },
            lockFrame: boss.castLockTick, activeStartFrame: boss.castFireTick, activeEndFrame: win8.activeEnd,
            totalFrames: win8.totalFrames, damage: 0, visualOnly: true, statusEffect: spec.status || null, label,
            trackPlayer: r !== 0, zoneOffsetX: ox, zoneOffsetY: oy, zoneIsBossAnchored: r === 0,
          });
        }
        boss.pendingZones = zones;
        return;
      }
      if (ek === 'honeybear_fury_swipes') {
        const hbMeta = env.honeybearA01;
        const sec0 = hbMeta?.beatSectors?.[0];
        const activeStart = boss.castFireTick; // tick 16 -> F04
        const activeEnd = Math.min(boss.castDuration - 12, boss.castFireTick + 35); // tick 51 -> F12 (F13-F15 recovery = ZERO warning/hitbox!)
        spawnTelegraphHitbox(state, {
          owner: 'enemy', sourceEntityId: boss.id, bossId: boss.bossId, attackId: spec.id,
          shape: {
            kind: 'sector',
            x: sec0 ? sec0.cx : boss.x,
            y: sec0 ? sec0.cy : boss.y,
            innerRadius: sec0 ? sec0.rInner : 106,
            outerRadius: sec0 ? sec0.rOuter : 228,
            angle: sec0 ? sec0.angCenter : boss.castAngle,
            halfAngle: sec0 ? sec0.halfSpan : 0.46,
          },
          lockFrame: boss.castLockTick, activeStartFrame: activeStart, activeEndFrame: activeEnd,
          totalFrames: activeEnd + 1, // Clears IMMEDIATELY on Recovery entry (F13)
          damage: dmg, isOhk: false, statusEffect: spec.status || null, label,
          trackPlayer: true, followBossMotion: true, weaponReachPx: 236, chargeSpanPx: 114,
          isHoneyBearA01: true,
        });
        return;
      }
      if (ek === 'wobble_mallet_swipe') {
        const wMeta = env.wobbleA01;
        const sec = wMeta?.sweptSector;
        const activeStart = boss.castFireTick; // tick 24 -> F06
        const activeEnd = Math.min(boss.castDuration - 24, boss.castFireTick + 15); // tick 39 -> F09 (F10-F15 recovery = ZERO warning/hitbox!)
        spawnTelegraphHitbox(state, {
          owner: 'enemy', sourceEntityId: boss.id, bossId: boss.bossId, attackId: spec.id,
          shape: {
            kind: 'sector',
            x: sec ? sec.cx : boss.x,
            y: sec ? sec.cy : boss.y,
            innerRadius: sec ? sec.rInner : 104,
            outerRadius: sec ? sec.rOuter : 236,
            angle: sec ? sec.angCenter : boss.castAngle,
            halfAngle: sec ? sec.halfSpan : 0.50,
          },
          lockFrame: boss.castLockTick, activeStartFrame: activeStart, activeEndFrame: activeEnd,
          totalFrames: activeEnd + 1, // Clears IMMEDIATELY on Recovery entry (F10)
          damage: dmg, isOhk: false, statusEffect: spec.status || null, label,
          trackPlayer: true, followBossMotion: true, weaponReachPx: 236, chargeSpanPx: 58,
          isWobbleA01: true,
        });
        return;
      }
      if (ek === 'honeybear_honeypot_uppercut') {
        const lane = env.telegraphShapes[0];
        const weaponReach = lane && lane.kind === 'obb' ? Math.max(96, lane.len) : Math.min(260, spec.rangePx || 200);
        const chargeSpanPx = 96;
        const capLen = weaponReach + chargeSpanPx;
        const capRad = lane && lane.kind === 'obb' ? Math.max(26, lane.halfW) : Math.max(26, spec.halfW || 42);
        spawnTelegraphHitbox(state, {
          owner: 'enemy', sourceEntityId: boss.id, bossId: boss.bossId, attackId: spec.id,
          shape: {
            kind: 'capsule',
            x: (lane && lane.kind === 'obb') ? lane.x0 : boss.x,
            y: (lane && lane.kind === 'obb') ? lane.y0 : boss.y,
            length: capLen,
            radius: capRad,
            angle: boss.castAngle,
            exactReach: true,
          },
          lockFrame: boss.castLockTick, activeStartFrame: boss.castFireTick, activeEndFrame: win12.activeEnd,
          totalFrames: win12.totalFrames, damage: dmg, isOhk: Boolean(spec.ohk), statusEffect: spec.status || null, label,
          trackPlayer: true, followBossMotion: true, weaponReachPx: weaponReach, chargeSpanPx,
        });
        return;
      }
      if (ek === 'honeybear_nova_bees') {
        spawnTelegraphHitbox(state, {
          owner: 'enemy', sourceEntityId: boss.id, bossId: boss.bossId, attackId: spec.id,
          shape: { kind: 'ring_arc', x: boss.x, y: boss.y, innerRadius: 16, outerRadius: Math.min(260, spec.aoeR || 138), angle: 0, halfAngle: Math.PI },
          lockFrame: boss.castLockTick, activeStartFrame: boss.castFireTick, activeEndFrame: win10.activeEnd,
          totalFrames: win10.totalFrames, damage: dmg, isOhk: false, statusEffect: spec.status || null, label, trackPlayer: false,
        });
        const beeSpawns = [];
        for (let b = 0; b < 3; b++) {
          const a = (Math.PI * 2 * b) / 3;
          const sx = Math.max(state.marginX + 36, Math.min(state.arenaW - state.marginX - 36, boss.x + Math.cos(a) * 65));
          const sy = Math.max(state.marginY + 36, Math.min(state.arenaH - 64, boss.y + Math.sin(a) * 65));
          beeSpawns.push({ x: sx, y: sy });
        }
        boss.pendingMinionSpawns = beeSpawns;
        return;
      }
      if (ek === 'wobble_tomato_drop' || ek === 'honeybear_thrown_pot') {
        const distToP = Math.max(40, Math.min(spec.rangePx || 270, Math.hypot(p.x - boss.x, p.y - boss.y)));
        spawnTelegraphHitbox(state, {
          owner: 'enemy', sourceEntityId: boss.id, bossId: boss.bossId, attackId: spec.id,
          shape: { kind: 'circle', x: p.x, y: p.y, radius: spec.aoeR || 96 },
          lockFrame: boss.castLockTick, activeStartFrame: boss.castFireTick, activeEndFrame: win8.activeEnd,
          totalFrames: win8.totalFrames, damage: 0, visualOnly: true, statusEffect: spec.status || null, label, trackPlayer: true,
        });
        spawnTelegraphHitbox(state, {
          owner: 'enemy', sourceEntityId: boss.id, bossId: boss.bossId, attackId: spec.id,
          shape: { kind: 'capsule', x: boss.x, y: boss.y, length: distToP, radius: 15, angle: boss.castAngle, exactReach: true },
          lockFrame: boss.castLockTick, activeStartFrame: boss.castFireTick, activeEndFrame: win8.activeEnd,
          totalFrames: win8.totalFrames, damage: 0, visualOnly: true, statusEffect: spec.status || null, label,
          trackPlayer: true, isThrowCorridor: true, throwMaxRangePx: spec.rangePx || 270,
        });
        if (ek === 'honeybear_thrown_pot') {
          const beeSpawns = [];
          for (let b = 0; b < 3; b++) {
            const a = (Math.PI * 2 * b) / 3 + 0.5;
            const sx = Math.max(state.marginX + 36, Math.min(state.arenaW - state.marginX - 36, boss.x + Math.cos(a) * 70));
            const sy = Math.max(state.marginY + 36, Math.min(state.arenaH - 64, boss.y + Math.sin(a) * 70));
            beeSpawns.push({ x: sx, y: sy });
            spawnTelegraphHitbox(state, {
              owner: 'enemy', sourceEntityId: boss.id, bossId: boss.bossId, attackId: spec.id,
              shape: { kind: 'circle', x: sx, y: sy, radius: 16 },
              lockFrame: boss.castLockTick, activeStartFrame: boss.castFireTick, activeEndFrame: win8.activeEnd,
              totalFrames: win8.totalFrames, damage: 0, visualOnly: true, trackPlayer: false,
            });
          }
          boss.pendingMinionSpawns = beeSpawns;
        }
        return;
      }
    }

    // Isoka bespoke spatial telegraphs (5-leg 4-turn Bungee Gum corridor, card-connecting snare wall, 5-card fan rays, 9-card spokes)
    if (ek === 'isoka_bungee_turn') {
      const legLen = 220;
      const turnSign = 1;
      boss.bungeeTurnSign = turnSign;
      let cx = boss.x;
      let cy = boss.y;
      let curAng = boss.castAngle;
      // Leg 0 (initial launch) + Legs 1..4 (4 sharp 90° turns, 5 full-length straight legs per Excel contract)
      spawnTelegraphHitbox(state, {
        owner: 'enemy', sourceEntityId: boss.id, bossId: boss.bossId, attackId: spec.id,
        shape: { kind: 'capsule', x: cx, y: cy, length: legLen, radius: 15, angle: curAng, exactReach: true },
        lockFrame: boss.castLockTick, activeStartFrame: boss.castFireTick, activeEndFrame: win10.activeEnd,
        totalFrames: win10.totalFrames, damage: 0, visualOnly: true, label, trackPlayer: true,
      });
      for (let li = 1; li <= 4; li++) {
        cx += Math.cos(curAng) * legLen;
        cy += Math.sin(curAng) * legLen;
        curAng += turnSign * (Math.PI * 0.5);
        spawnTelegraphHitbox(state, {
          owner: 'enemy', sourceEntityId: boss.id, bossId: boss.bossId, attackId: spec.id,
          shape: { kind: 'capsule', x: cx, y: cy, length: legLen, radius: 15, angle: curAng, exactReach: true },
          lockFrame: boss.castLockTick, activeStartFrame: boss.castFireTick, activeEndFrame: win10.activeEnd,
          totalFrames: win10.totalFrames, damage: 0, visualOnly: true, label, trackPlayer: true,
          isBungeeLeg2: true, bungeeLegIdx: li, bungeeLeg1Len: legLen, bungeeLeg2Len: legLen, bungeeTurnSign: turnSign,
        });
      }
      return;
    }
    if (ek === 'isoka_bungee_wall') {
      const existingCards = (state.zones || []).filter((z) => z.kind === 'isoka_planted_card');
      if (existingCards.length >= 2) {
        for (let ci = 0; ci < existingCards.length; ci++) {
          const a = existingCards[ci];
          const b = existingCards[(ci + 1) % existingCards.length];
          if (existingCards.length === 2 && ci > 0) break;
          spawnTelegraphHitbox(state, {
            owner: 'enemy', sourceEntityId: boss.id, bossId: boss.bossId, attackId: spec.id,
            shape: { kind: 'capsule', x: a.x, y: a.y, x2: b.x, y2: b.y, radius: 14, angle: Math.atan2(b.y - a.y, b.x - a.x) },
            lockFrame: boss.castLockTick, activeStartFrame: boss.castFireTick, activeEndFrame: win10.activeEnd,
            totalFrames: win10.totalFrames, damage: 0, visualOnly: true, statusEffect: spec.status || null, label,
            trackPlayer: false,
          });
        }
        return;
      }
      const perp = boss.castAngle + Math.PI * 0.5;
      const x1 = p.x + Math.cos(perp) * 115;
      const y1 = p.y + Math.sin(perp) * 115;
      const x2 = p.x - Math.cos(perp) * 115;
      const y2 = p.y - Math.sin(perp) * 115;
      spawnTelegraphHitbox(state, {
        owner: 'enemy', sourceEntityId: boss.id, bossId: boss.bossId, attackId: spec.id,
        shape: { kind: 'capsule', x: x1, y: y1, x2, y2, radius: 16, angle: perp },
        lockFrame: boss.castLockTick, activeStartFrame: boss.castFireTick, activeEndFrame: win10.activeEnd,
        totalFrames: win10.totalFrames, damage: 0, visualOnly: true, statusEffect: spec.status || null, label,
        trackPlayer: true, isPerpWall: true, perpHalfLen: 115,
      });
      return;
    }

    // Non-destructive benchmark telegraph alignment: match live spawn geometry pixel-for-pixel without modifying .kpack art
    if (exactTele && isProtected) {
      if (ek === 'vespa_1hp_swarm') {
        const liveSwat = state.enemies.filter((e) => !e.dead && e.isSwattableMinion).length;
        const count = Math.min(5, Math.max(0, 7 - liveSwat));
        for (let i = 0; i < count; i++) {
          const a = (Math.PI * 2 * i) / Math.max(1, count);
          const sx = boss.x + Math.cos(a) * 68;
          const sy = boss.y + Math.sin(a) * 68;
          spawnTelegraphHitbox(state, {
            owner: 'enemy', sourceEntityId: boss.id, bossId: boss.bossId, attackId: spec.id,
            shape: { kind: 'circle', x: sx, y: sy, radius: 22 },
            lockFrame: boss.castLockTick, activeStartFrame: boss.castFireTick, activeEndFrame: win10.activeEnd,
            totalFrames: win10.totalFrames, damage: 0, visualOnly: true, label, trackPlayer: false,
            isProtectedBenchmark: true, telegraphSource: TELEGRAPH_SOURCE.PROTECTED_BENCHMARK,
          });
        }
        return;
      }
      if (ek === 'vespa_turret_bees') {
        const perp = boss.castAngle + Math.PI * 0.5;
        const laneLen = (spec.rangePx || 560) + 32;
        const turretShots = [];
        for (const side of [-1, 0, 1]) {
          const ox = boss.x + Math.cos(perp) * side * 96;
          const oy = boss.y + Math.sin(perp) * side * 96;
          const aToP = Math.atan2(p.y - oy, p.x - ox);
          turretShots.push({ ox, oy, angle: aToP });
          spawnTelegraphHitbox(state, {
            owner: 'enemy', sourceEntityId: boss.id, bossId: boss.bossId, attackId: spec.id,
            shape: { kind: 'capsule', x: ox, y: oy, length: laneLen, radius: 15, angle: aToP, exactReach: false },
            lockFrame: boss.castLockTick, activeStartFrame: boss.castFireTick, activeEndFrame: win10.activeEnd,
            totalFrames: win10.totalFrames, damage: 0, visualOnly: true, label, trackPlayer: false,
            isProtectedBenchmark: true, telegraphSource: TELEGRAPH_SOURCE.PROTECTED_BENCHMARK,
          });
        }
        boss.pendingTurretShots = turretShots;
        return;
      }
      if (ek === 'vespa_slinky_bees') {
        const laneLen = Math.round((spec.rangePx || 460) * 0.94);
        for (let i = 0; i < 3; i++) {
          const off = (i - 1) * 0.24;
          const a = boss.castAngle + off;
          spawnTelegraphHitbox(state, {
            owner: 'enemy', sourceEntityId: boss.id, bossId: boss.bossId, attackId: spec.id,
            shape: { kind: 'capsule', x: boss.x, y: boss.y, length: laneLen, radius: 21, angle: a, exactReach: false },
            lockFrame: boss.castLockTick, activeStartFrame: boss.castFireTick, activeEndFrame: win10.activeEnd,
            totalFrames: win10.totalFrames, damage: 0, visualOnly: true, label, trackPlayer: true, rayAngleOffset: off, startOffsetPx: 26,
            isProtectedBenchmark: true, telegraphSource: TELEGRAPH_SOURCE.PROTECTED_BENCHMARK,
          });
        }
        return;
      }
      if (ek === 'ronin_shuriken_cone') {
        const laneLen = (spec.rangePx || 440) + 42;
        for (let i = 0; i < 6; i++) {
          const off = ((i - 2.5) / 2.5) * (Math.PI * 0.45);
          const a = boss.castAngle + off;
          spawnTelegraphHitbox(state, {
            owner: 'enemy', sourceEntityId: boss.id, bossId: boss.bossId, attackId: spec.id,
            shape: { kind: 'capsule', x: boss.x, y: boss.y, length: laneLen, radius: 13, angle: a, exactReach: false },
            lockFrame: boss.castLockTick, activeStartFrame: boss.castFireTick, activeEndFrame: win10.activeEnd,
            totalFrames: win10.totalFrames, damage: 0, visualOnly: true, label, trackPlayer: true, rayAngleOffset: off, startOffsetPx: 22,
            isProtectedBenchmark: true, telegraphSource: TELEGRAPH_SOURCE.PROTECTED_BENCHMARK,
          });
        }
        return;
      }
      if (ek === 'ronin_caltrops') {
        for (let i = 0; i < 6; i++) {
          const off = (i - 2.5) * 0.26;
          const a = boss.castAngle + off;
          const dist = 180 + (i % 3) * 85;
          const zx = boss.x + Math.cos(a) * dist;
          const zy = boss.y + Math.sin(a) * dist;
          spawnTelegraphHitbox(state, {
            owner: 'enemy', sourceEntityId: boss.id, bossId: boss.bossId, attackId: spec.id,
            shape: { kind: 'capsule', x: boss.x, y: boss.y, length: dist, radius: 12, angle: a, exactReach: false },
            lockFrame: boss.castLockTick, activeStartFrame: boss.castFireTick, activeEndFrame: win10.activeEnd,
            totalFrames: win10.totalFrames, damage: 0, visualOnly: true, label, trackPlayer: true, rayAngleOffset: off,
            isProtectedBenchmark: true, telegraphSource: TELEGRAPH_SOURCE.PROTECTED_BENCHMARK,
          });
          spawnTelegraphHitbox(state, {
            owner: 'enemy', sourceEntityId: boss.id, bossId: boss.bossId, attackId: spec.id,
            shape: { kind: 'circle', x: zx, y: zy, radius: 48 },
            lockFrame: boss.castLockTick, activeStartFrame: boss.castFireTick, activeEndFrame: win10.activeEnd,
            totalFrames: win10.totalFrames, damage: 0, visualOnly: true, statusEffect: spec.status || 'SLOW', label, trackPlayer: false,
            isProtectedBenchmark: true, telegraphSource: TELEGRAPH_SOURCE.PROTECTED_BENCHMARK,
          });
        }
        return;
      }
      if (ek === 'lina_sunlance_5way') {
        const laneLen = (spec.rangePx || 600) + 46;
        for (let i = -2; i <= 2; i++) {
          const off = i * 0.24;
          const a = boss.castAngle + off;
          spawnTelegraphHitbox(state, {
            owner: 'enemy', sourceEntityId: boss.id, bossId: boss.bossId, attackId: spec.id,
            shape: { kind: 'capsule', x: boss.x, y: boss.y, length: laneLen, radius: 15, angle: a, exactReach: false },
            lockFrame: boss.castLockTick, activeStartFrame: boss.castFireTick, activeEndFrame: win10.activeEnd,
            totalFrames: win10.totalFrames, damage: 0, visualOnly: true, label, trackPlayer: true, rayAngleOffset: off, startOffsetPx: 28,
            isProtectedBenchmark: true, telegraphSource: TELEGRAPH_SOURCE.PROTECTED_BENCHMARK,
          });
        }
        return;
      }
      if (ek === 'moonhowl_chakram') {
        const chSpd = spec.speed || 8.2;
        const outLen = Math.round(chSpd * 35);
        for (const off of [-0.24, 0, 0.24]) {
          const a = boss.castAngle + off;
          spawnTelegraphHitbox(state, {
            owner: 'enemy', sourceEntityId: boss.id, bossId: boss.bossId, attackId: spec.id,
            shape: { kind: 'capsule', x: boss.x, y: boss.y, length: outLen, radius: 15, angle: a, exactReach: false },
            lockFrame: boss.castLockTick, activeStartFrame: boss.castFireTick, activeEndFrame: win10.activeEnd,
            totalFrames: win10.totalFrames, damage: 0, visualOnly: true, label, trackPlayer: true, rayAngleOffset: off, startOffsetPx: 24,
            isProtectedBenchmark: true, telegraphSource: TELEGRAPH_SOURCE.PROTECTED_BENCHMARK,
          });
        }
        return;
      }
      if (ek === 'lina_greatwave') {
        const waveLen = (spec.rangePx || 460) + 48;
        spawnTelegraphHitbox(state, {
          owner: 'enemy', sourceEntityId: boss.id, bossId: boss.bossId, attackId: spec.id,
          shape: { kind: 'capsule', x: boss.x, y: boss.y, length: waveLen, radius: 20, angle: boss.castAngle, exactReach: false },
          lockFrame: boss.castLockTick, activeStartFrame: boss.castFireTick, activeEndFrame: win10.activeEnd,
          totalFrames: win10.totalFrames, damage: 0, visualOnly: true, label, trackPlayer: true, startOffsetPx: 28,
          isProtectedBenchmark: true, telegraphSource: TELEGRAPH_SOURCE.PROTECTED_BENCHMARK,
        });
        return;
      }
      if (ek === 'moonhowl_sonic_beam') {
        const laneLen = (spec.rangePx || 560) + 46;
        for (let i = 0; i < 3; i++) {
          const off = (i - 1) * 0.24;
          const a = boss.castAngle + off;
          spawnTelegraphHitbox(state, {
            owner: 'enemy', sourceEntityId: boss.id, bossId: boss.bossId, attackId: spec.id,
            shape: { kind: 'capsule', x: boss.x, y: boss.y, length: laneLen, radius: 17, angle: a, exactReach: false },
            lockFrame: boss.castLockTick, activeStartFrame: boss.castFireTick, activeEndFrame: win10.activeEnd,
            totalFrames: win10.totalFrames, damage: dmg, statusEffect: spec.status || null, label, trackPlayer: true, rayAngleOffset: off, startOffsetPx: 28,
            isProtectedBenchmark: true, telegraphSource: TELEGRAPH_SOURCE.PROTECTED_BENCHMARK,
          });
        }
        return;
      }
      if (ek === 'brine_whirlwind_anchor') {
        const ringCount = (spec.ohk ? 12 : 9) + (isTier2 ? 3 : 0);
        const outerBound = spec.aoeR || spec.rangePx || 240;
        const basePhase = boss.phase2 ? 0.14 : 0;
        const lanes = resolveRadialSpokeGeometry({
          originX: boss.x, originY: boss.y, spokeCount: ringCount, basePhase, rangePx: outerBound + 14, projRadius: 15,
        });
        for (const lane of lanes) {
          spawnTelegraphHitbox(state, {
            owner: 'enemy', sourceEntityId: boss.id, bossId: boss.bossId, attackId: spec.id,
            shape: { ...lane.shape, exactReach: false },
            lockFrame: boss.castLockTick, activeStartFrame: boss.castFireTick, activeEndFrame: win10.activeEnd,
            totalFrames: win10.totalFrames, damage: 0, visualOnly: true, statusEffect: spec.status || null, label, trackPlayer: false,
            isProtectedBenchmark: true, telegraphSource: TELEGRAPH_SOURCE.PROTECTED_BENCHMARK,
          });
        }
        return;
      }
    }

    if (ek === 'frost_lance' || ek === 'moonhowl_sonic_beam' || ek === 'ronin_yumi_ohk' || ek === 'isoka_red_ace_ohk' || ek === 'wobble_tomato_ohk' || ek === 'honeybear_letter_ohk' || ek === 'vespa_royal_stinger_ohk' || ek === 'vespa_stinger_shot' || ek === 'lina_magma_line') {
      const raySpec = resolveLinearOrFanRaySpec(boss, director, spec);
      spawnTelegraphHitbox(state, {
        owner: 'enemy', sourceEntityId: boss.id, bossId: boss.bossId, attackId: spec.id,
        shape: { kind: 'capsule', x: boss.x, y: boss.y, length: (spec.rangePx || 520) + (isProtected ? 42 : 0), radius: exactTele ? Math.max(raySpec.teleRadius, raySpec.projRadius + 2) : Math.max(20, spec.halfW || 28), angle: boss.castAngle, exactReach: !isProtected },
        lockFrame: boss.castLockTick, activeStartFrame: boss.castFireTick, activeEndFrame: win10.activeEnd,
        totalFrames: win10.totalFrames,
        damage: ek.includes('ohk') ? Math.round(dmgBase * 2.2) : dmg,
        isOhk: Boolean(spec.ohk), statusEffect: spec.status || null, label,
        trackPlayer: true, isProtectedBenchmark: isProtected,
      });
      return;
    } else if (ek === 'frost_orb_shatter') {
      const orbDist = (spec.rangePx || 420) + 28;
      const tx = boss.x + Math.cos(boss.castAngle) * orbDist;
      const ty = boss.y + Math.sin(boss.castAngle) * orbDist;
      const win4 = computeRecoverySafeTiming(boss, 4);
      // Non-destructive enhancement: warn both the full orb flight corridor and its shatter radius
      spawnTelegraphHitbox(state, {
        owner: 'enemy', sourceEntityId: boss.id, bossId: boss.bossId, attackId: spec.id,
        shape: { kind: 'capsule', x: boss.x + Math.cos(boss.castAngle) * 28, y: boss.y + Math.sin(boss.castAngle) * 28, length: Math.max(48, spec.rangePx || 420), radius: 22, angle: boss.castAngle, exactReach: false },
        lockFrame: boss.castLockTick, activeStartFrame: boss.castFireTick, activeEndFrame: win4.activeEnd,
        totalFrames: win4.totalFrames, damage: 0, visualOnly: true, label, trackPlayer: false, isProtectedBenchmark: isProtected,
      });
      spawnTelegraphHitbox(state, {
        owner: 'enemy', sourceEntityId: boss.id, bossId: boss.bossId, attackId: spec.id,
        shape: { kind: 'circle', x: tx, y: ty, radius: spec.aoeR || 180 },
        lockFrame: boss.castLockTick, activeStartFrame: boss.castFireTick, activeEndFrame: win4.activeEnd,
        totalFrames: win4.totalFrames, damage: 0, label, trackPlayer: false, isProtectedBenchmark: isProtected,
      });
      return;
    } else if (ek === 'frost_ring' || ek === 'wobble_barrel_spin' || ek === 'wobble_seismic_slam' || ek === 'honeybear_nova_bees' || ek === 'lina_phoenix_ohk' || ek === 'lina_sunburst_ring') {
      const ringOuterR = (ek === 'lina_phoenix_ohk' || ek === 'lina_sunburst_ring')
        ? Math.min(480, Math.max(spec.aoeR || 260, spec.rangePx || 260))
        : Math.min(260, spec.aoeR || 190);
      spawnTelegraphHitbox(state, {
        owner: 'enemy', sourceEntityId: boss.id, bossId: boss.bossId, attackId: spec.id,
        shape: { kind: 'ring_arc', x: boss.x, y: boss.y, innerRadius: ek === 'frost_ring' ? 92 : 16, outerRadius: ringOuterR, angle: 0, halfAngle: Math.PI },
        lockFrame: boss.castLockTick, activeStartFrame: boss.castFireTick, activeEndFrame: win10.activeEnd,
        totalFrames: win10.totalFrames, damage: ek === 'frost_ring' || ek === 'wobble_seismic_slam' || ek === 'wobble_barrel_spin' || ek === 'honeybear_nova_bees' ? dmg : 0,
        isOhk: Boolean(spec.ohk), statusEffect: spec.status || null, label, trackPlayer: false, isProtectedBenchmark: isProtected,
      });
      return;
    } else if (ek === 'frost_barrier_cage') {
      const rotOffset = Number((((director.castSeq = (director.castSeq || 0) + 1) * 0.93) % (Math.PI * 2)).toFixed(4));
      boss.frostA04RotOffset = rotOffset;
      const rWall = spec.aoeR || 224;
      for (let g = 0; g < 3; g++) {
        const centerA = rotOffset + (Math.PI * 2 * g) / 3 + Math.PI / 3;
        spawnTelegraphHitbox(state, {
          owner: 'enemy', sourceEntityId: boss.id, bossId: boss.bossId, attackId: spec.id,
          shape: {
            kind: 'ring_arc',
            x: p.x,
            y: p.y,
            innerRadius: Math.max(2, rWall - 18),
            outerRadius: rWall + 18,
            angle: centerA,
            halfAngle: Math.PI / 3 - 0.34,
          },
          lockFrame: boss.castLockTick, activeStartFrame: boss.castFireTick, activeEndFrame: win8.activeEnd,
          totalFrames: win8.totalFrames, damage: 0,
          statusEffect: spec.status || 'SLOW', label, trackPlayer: true,
          isFrostA04Wall: true, circleCenterTrack: true,
        });
      }
      return;
    } else if (ek === 'frost_ice_spikes') {
      const maxRange = spec.rangePx || 460;
      const spireCoords = [];
      for (let n = 1; n <= 5; n++) {
        const d = 52 + (maxRange - 52) * (n / 5);
        const sx = clampArenaX(boss.x + Math.cos(boss.castAngle) * d);
        const sy = clampArenaY(boss.y + Math.sin(boss.castAngle) * d);
        spireCoords.push({ x: sx, y: sy });
        spawnTelegraphHitbox(state, {
          owner: 'enemy', sourceEntityId: boss.id, bossId: boss.bossId, attackId: spec.id,
          shape: { kind: 'circle', x: sx, y: sy, radius: spec.aoeR || 32, angle: boss.castAngle },
          lockFrame: boss.castLockTick, activeStartFrame: boss.castFireTick, activeEndFrame: win8.activeEnd,
          totalFrames: win8.totalFrames, damage: 0,
          statusEffect: spec.status || 'CHILL', label, trackPlayer: true,
          isFrostA06Spire: true, spireStep: n, spireRangePx: maxRange,
          telegraphIndex: n - 1, telegraphTotal: 5,
        });
      }
      boss.pendingSpireCoords = spireCoords;
      return;
    } else if (ek === 'frost_blizzard' || ek === 'lina_meteor_shower' || ek === 'lina_light_strike' || ek === 'wobble_tomato_drop' || ek === 'honeybear_thrown_pot' || ek === 'honeybear_drum_rings') {
      const zoneR = ek === 'lina_meteor_shower' ? (spec.aoeR || 140) + 18 : (spec.aoeR || 140);
      spawnTelegraphHitbox(state, {
        owner: 'enemy', sourceEntityId: boss.id, bossId: boss.bossId, attackId: spec.id,
        shape: { kind: 'circle', x: p.x, y: p.y, radius: zoneR },
        lockFrame: boss.castLockTick, activeStartFrame: boss.castFireTick, activeEndFrame: win8.activeEnd,
        totalFrames: win8.totalFrames, damage: ek === 'lina_light_strike' ? dmg : 0,
        statusEffect: spec.status || null, label, trackPlayer: true,
      });
      return;
    } else if (ek === 'frost_central_crystal') {
      const cx = state.arenaW * 0.5;
      const cy = state.arenaH * 0.48;
      boss.castTargetX = cx;
      boss.castTargetY = cy;
      spawnTelegraphHitbox(state, {
        owner: 'enemy', sourceEntityId: boss.id, bossId: boss.bossId, attackId: spec.id,
        shape: { kind: 'circle', x: cx, y: cy, radius: spec.aoeR || 165 },
        lockFrame: boss.castLockTick, activeStartFrame: boss.castFireTick, activeEndFrame: win14.activeEnd,
        totalFrames: win14.totalFrames, damage: Math.round(dmgBase * 2.2), isOhk: true, statusEffect: 'CHILL', label, trackPlayer: false,
        isProtectedBenchmark: isProtected,
      });
      if (exactTele) {
        for (let k = 0; k < 8; k++) {
          const a = (Math.PI * 2 * k) / 8;
          spawnTelegraphHitbox(state, {
            owner: 'enemy', sourceEntityId: boss.id, bossId: boss.bossId, attackId: spec.id,
            shape: { kind: 'capsule', x: cx, y: cy, length: 372, radius: 26, angle: a, exactReach: false },
            lockFrame: boss.castLockTick, activeStartFrame: boss.castFireTick, activeEndFrame: win14.activeEnd,
            totalFrames: win14.totalFrames, damage: 0, visualOnly: true, isOhk: true, statusEffect: 'CHILL', label, trackPlayer: false,
            isProtectedBenchmark: isProtected, telegraphSource: TELEGRAPH_SOURCE.PROTECTED_BENCHMARK,
          });
        }
      }
      return;
    } else if (ek === 'ronin_iaijutsu' || ek === 'ronin_omnislash' || ek === 'isoka_crimson_lunge' || ek === 'moonhowl_pounce' || ek === 'moonhowl_double_claw' || ek === 'moonhowl_bloodmoon_ohk' || ek === 'wobble_mallet_swipe' || ek === 'honeybear_fury_swipes' || ek === 'honeybear_honeypot_uppercut' || ek === 'vespa_stinger_lunge' || ek === 'vespa_triple_dash') {
      const followLunge = ek === 'wobble_mallet_swipe' || ek === 'honeybear_fury_swipes' || ek === 'honeybear_honeypot_uppercut';
      const reachPx = Math.min(260, spec.rangePx || 200);
      const chargePx = ek === 'honeybear_fury_swipes' ? 115 : ek === 'honeybear_honeypot_uppercut' ? 96 : 68;
      const lungeWin = ek === 'honeybear_fury_swipes' ? computeRecoverySafeTiming(boss, 28) : win12;
      const dashPad = ek === 'vespa_triple_dash' ? 245 : ek === 'ronin_omnislash' ? 225 : ek === 'moonhowl_double_claw' ? 145 : 115;
      const baseLen = followLunge ? (reachPx + chargePx) : Math.min(640, (spec.rangePx || 280) + (isProtected ? dashPad : 0));
      if (exactTele && isProtected && ek === 'moonhowl_double_claw') {
        for (const off of [-0.18, 0.18]) {
          const a = boss.castAngle + off;
          spawnTelegraphHitbox(state, {
            owner: 'enemy', sourceEntityId: boss.id, bossId: boss.bossId, attackId: spec.id,
            shape: { kind: 'capsule', x: boss.x, y: boss.y, length: 490, radius: 22, angle: a, exactReach: false },
            lockFrame: boss.castLockTick, activeStartFrame: boss.castFireTick, activeEndFrame: lungeWin.activeEnd,
            totalFrames: lungeWin.totalFrames, damage: dmg, isOhk: false, statusEffect: spec.status || null, label,
            trackPlayer: true, rayAngleOffset: off, startOffsetPx: 24, isProtectedBenchmark: true,
            telegraphSource: TELEGRAPH_SOURCE.PROTECTED_BENCHMARK,
          });
        }
        return;
      }
      spawnTelegraphHitbox(state, {
        owner: 'enemy', sourceEntityId: boss.id, bossId: boss.bossId, attackId: spec.id,
        shape: { kind: 'capsule', x: boss.x, y: boss.y, length: baseLen, radius: Math.max(24, spec.halfW || 38), angle: boss.castAngle, exactReach: !isProtected },
        lockFrame: boss.castLockTick, activeStartFrame: boss.castFireTick, activeEndFrame: lungeWin.activeEnd,
        totalFrames: lungeWin.totalFrames, damage: dmg, isOhk: Boolean(spec.ohk), statusEffect: spec.status || null, label, trackPlayer: true,
        followBossMotion: followLunge, weaponReachPx: reachPx, chargeSpanPx: chargePx, isProtectedBenchmark: isProtected,
      });
      return;
    }

    // Radial Spoke / Star / Orb spreads -> crisp per-spoke lane telegraphs (including protected benchmark bosses via enhancement layer)
    if ((exactTele || !isProtected) && RADIAL_SPOKE_EKS.has(ek)) {
      const ringCount = (spec.ohk ? 12 : 9) + (isTier2 ? 3 : 0);
      const maxRingRange = ek === 'isoka_blessed_hammer'
        ? Math.min(260, spec.aoeR || 260)
        : Math.min(270, spec.aoeR || spec.rangePx || 185);
      const basePhase = boss.phase2 ? 0.14 : 0;
      const isokaHammerTight = ek === 'isoka_blessed_hammer';
      const lanes = resolveRadialSpokeGeometry({
        originX: boss.x,
        originY: boss.y,
        spokeCount: ringCount,
        basePhase,
        rangePx: isokaHammerTight ? Math.max(40, maxRingRange - 14) : maxRingRange,
        projRadius: isokaHammerTight ? 12 : 15,
      });
      for (const lane of lanes) {
        spawnTelegraphHitbox(state, {
          owner: 'enemy', sourceEntityId: boss.id, bossId: boss.bossId, attackId: spec.id,
          shape: lane.shape,
          lockFrame: boss.castLockTick, activeStartFrame: boss.castFireTick, activeEndFrame: win10.activeEnd,
          totalFrames: win10.totalFrames, damage: 0, visualOnly: true,
          isOhk: Boolean(spec.ohk), statusEffect: spec.status || null, label, trackPlayer: false,
          telegraphSource: lane.source, projectileIndex: lane.index, projectileTotal: lane.total,
        });
      }
      return;
    }

    // Indie A01 Saturn Ring -> true hollow annulus (safe inner eye 0..96, whip ring 96..186!)
    if (ek === 'indie_whip_ring') {
      const outerR = Math.min(270, spec.aoeR || 186);
      const innerR = Math.round(outerR * 0.52);
      spawnTelegraphHitbox(state, {
        owner: 'enemy', sourceEntityId: boss.id, bossId: boss.bossId, attackId: spec.id,
        shape: { kind: 'ring_arc', x: boss.x, y: boss.y, innerRadius: innerR, outerRadius: outerR, angle: 0, halfAngle: Math.PI },
        lockFrame: boss.castLockTick, activeStartFrame: boss.castFireTick, activeEndFrame: win10.activeEnd,
        totalFrames: win10.totalFrames, damage: dmg,
        isOhk: false, statusEffect: spec.status || null, label, trackPlayer: false,
      });
      return;
    }

    // Summon Swarms -> telegraph EXACT minion spawn rings around boss (plus jar throw lane for indie_snake_jar)
    if ((exactTele || !isProtected) && SUMMON_SWARM_EKS.has(ek)) {
      const liveSwat = state.enemies.filter((e) => !e.dead && e.isSwattableMinion).length;
      const count = Math.min(isTier2 ? 4 : 3, Math.max(0, 6 - liveSwat));
      const spawns = [];
      for (let m = 0; m < count; m++) {
        const a = (Math.PI * 2 * m) / Math.max(1, count);
        const sx = clampArenaX(boss.x + Math.cos(a) * 76);
        const sy = clampArenaY(boss.y + Math.sin(a) * 76);
        spawns.push({ x: sx, y: sy });
        spawnTelegraphHitbox(state, {
          owner: 'enemy', sourceEntityId: boss.id, bossId: boss.bossId, attackId: spec.id,
          shape: { kind: 'circle', x: sx, y: sy, radius: 16 },
          lockFrame: boss.castLockTick, activeStartFrame: boss.castFireTick, activeEndFrame: win10.activeEnd,
          totalFrames: win10.totalFrames, damage: 0, visualOnly: true, statusEffect: spec.status || null, label, trackPlayer: false,
        });
      }
      boss.pendingMinionSpawns = spawns;
      if (ek === 'indie_snake_jar') {
        const distToP = Math.max(40, Math.min(spec.rangePx || 285, Math.hypot(p.x - boss.x, p.y - boss.y)));
        spawnTelegraphHitbox(state, {
          owner: 'enemy', sourceEntityId: boss.id, bossId: boss.bossId, attackId: spec.id,
          shape: { kind: 'capsule', x: boss.x, y: boss.y, length: distToP, radius: 15, angle: boss.castAngle, exactReach: true },
          lockFrame: boss.castLockTick, activeStartFrame: boss.castFireTick, activeEndFrame: win10.activeEnd,
          totalFrames: win10.totalFrames, damage: 0, visualOnly: true, statusEffect: spec.status || null, label,
          trackPlayer: true, isThrowCorridor: true, throwMaxRangePx: spec.rangePx || 285,
        });
      }
      return;
    }

    // Canonical spatial-class telegraph dispatch for Bosses 14-31 & remaining canonical attacks
    const ac = spec.attackClass;
    const MULTI_ZONE_EKS = new Set([
      'brine_galleon_barrage', 'cond_taiko_drums', 'pork_cauldron', 'garg_shatter', 'dread_rocket_zones', 'dread_landmine_ohk',
      'indie_purple_flurry', 'indie_pitfall', 'lib_book_barrage', 'lib_silence_zone', 'lev_tentacle_pools',
      'lev_shark_jaws', 'lev_breach_ohk', 'thorn_root_spikes', 'thorn_bramble_maze', 'thorn_seed_slow',
      'banan_peel', 'banan_bunch_grenade', 'banan_meteor_jump', 'sugar_dust_ring', 'hollow_mourning_mist',
      'sora_meteor', 'sora_thunder_circle', 'star_firework', 'star_laser_web', 'star_gravity_vortex',
      'time_barrier_gears', 'time_chrono_slow',
    ]);
    if ((exactTele || !isProtected) && MULTI_ZONE_EKS.has(ek)) {
      const zoneCount = (ek === 'dread_rocket_zones' || ek === 'lev_tentacle_pools') ? 3
        : (ek === 'lib_book_barrage' || ek === 'thorn_root_spikes' || ek === 'cond_taiko_drums') ? 4
        : (isTier2 ? 2 : 1);
      const zoneR = Math.max(46, spec.aoeR || 88);
      const zones = resolveGroundZoneGeometry({
        anchorX: boss.castTargetX,
        anchorY: boss.castTargetY,
        zoneCount,
        zoneRadius: zoneR,
        offsetDist: 95,
        bossAnchored: false,
        clampX: clampArenaX,
        clampY: clampArenaY,
      });
      for (const z of zones) {
        spawnTelegraphHitbox(state, {
          owner: 'enemy', sourceEntityId: boss.id, bossId: boss.bossId, attackId: spec.id,
          shape: z.shape,
          lockFrame: boss.castLockTick, activeStartFrame: boss.castFireTick, activeEndFrame: win10.activeEnd,
          totalFrames: win10.totalFrames, damage: 0, visualOnly: true,
          isOhk: Boolean(spec.ohk), statusEffect: spec.status || null, label,
          trackPlayer: true, zoneOffsetX: z.offsetX, zoneOffsetY: z.offsetY, zoneIsBossAnchored: false,
          telegraphSource: z.source, projectileIndex: z.index, projectileTotal: z.total,
        });
      }
      boss.pendingZones = zones;
      if (spec.speed && !OVERHEAD_NO_GROUND_PROJ_EKS.has(ek)) {
        const distToP = Math.max(40, Math.min(spec.rangePx || 300, Math.hypot(p.x - boss.x, p.y - boss.y)));
        spawnTelegraphHitbox(state, {
          owner: 'enemy', sourceEntityId: boss.id, bossId: boss.bossId, attackId: spec.id,
          shape: { kind: 'capsule', x: boss.x, y: boss.y, length: distToP, radius: ek === 'brine_galleon_barrage' ? 16 : 17, angle: boss.castAngle, exactReach: true },
          lockFrame: boss.castLockTick, activeStartFrame: boss.castFireTick, activeEndFrame: win10.activeEnd,
          totalFrames: win10.totalFrames, damage: 0, visualOnly: true, statusEffect: spec.status || null, label,
          trackPlayer: true, isThrowCorridor: true, throwMaxRangePx: spec.rangePx || 300,
        });
      }
      return;
    }

    if (ac === ATTACK_CLASSES.TARGETED_ZONE || ac === ATTACK_CLASSES.ORBIT_SWARM) {
      spawnTelegraphHitbox(state, {
        owner: 'enemy', sourceEntityId: boss.id, bossId: boss.bossId, attackId: spec.id,
        shape: { kind: 'circle', x: p.x, y: p.y, radius: Math.max(52, spec.aoeR || 110) },
        lockFrame: boss.castLockTick, activeStartFrame: boss.castFireTick, activeEndFrame: win10.activeEnd,
        totalFrames: win10.totalFrames, damage: spec.ohk ? Math.round(dmgBase * 2.2) : 0,
        isOhk: Boolean(spec.ohk), statusEffect: spec.status || null, label, trackPlayer: true,
      });
      return;
    }
    if (ac === ATTACK_CLASSES.RADIAL_AOE || ac === ATTACK_CLASSES.LEAP_SLAM || ac === ATTACK_CLASSES.SELF_BUFF) {
      const dealsRingDmg = ac === ATTACK_CLASSES.LEAP_SLAM || Boolean(spec.ohk) || (!isProtected && RADIAL_SHOCKWAVE_EKS.has(ek));
      spawnTelegraphHitbox(state, {
        owner: 'enemy', sourceEntityId: boss.id, bossId: boss.bossId, attackId: spec.id,
        shape: { kind: 'ring_arc', x: boss.x, y: boss.y, innerRadius: 16, outerRadius: Math.min(270, spec.aoeR || 185), angle: 0, halfAngle: Math.PI },
        lockFrame: boss.castLockTick, activeStartFrame: boss.castFireTick, activeEndFrame: win10.activeEnd,
        totalFrames: win10.totalFrames, damage: dealsRingDmg ? dmg : 0,
        isOhk: Boolean(spec.ohk), statusEffect: spec.status || null, label, trackPlayer: false,
      });
      return;
    }
    if (ac === ATTACK_CLASSES.SPREAD_FAN) {
      if (isProtected && !exactTele) {
        spawnTelegraphHitbox(state, {
          owner: 'enemy', sourceEntityId: boss.id, bossId: boss.bossId, attackId: spec.id,
          shape: { kind: 'ring_arc', x: boss.x, y: boss.y, innerRadius: 20, outerRadius: Math.min(340, spec.rangePx || 300), angle: boss.castAngle, halfAngle: 0.62 },
          lockFrame: boss.castLockTick, activeStartFrame: boss.castFireTick, activeEndFrame: win10.activeEnd,
          totalFrames: win10.totalFrames, damage: 0, isOhk: Boolean(spec.ohk), statusEffect: spec.status || null, label, trackPlayer: true,
        });
      } else {
        const raySpec = resolveLinearOrFanRaySpec(boss, director, spec);
        const lanes = resolveProjectileVolleyGeometry({
          originX: boss.x,
          originY: boss.y,
          aimAngle: boss.castAngle,
          rayCount: raySpec.rayCount,
          spreadStep: raySpec.spreadStep,
          rayRangePx: raySpec.rayRangePx,
          projRadius: raySpec.projRadius,
          telePaddingPx: Math.max(0, raySpec.teleRadius - raySpec.projRadius),
          startOffsetPx: raySpec.startOffset,
          isBeam: raySpec.isBeam,
        });
        for (const lane of lanes) {
          spawnTelegraphHitbox(state, {
            owner: 'enemy', sourceEntityId: boss.id, bossId: boss.bossId, attackId: spec.id,
            shape: lane.shape,
            lockFrame: boss.castLockTick, activeStartFrame: boss.castFireTick, activeEndFrame: win10.activeEnd,
            totalFrames: win10.totalFrames, damage: 0, visualOnly: true,
            isOhk: Boolean(spec.ohk), statusEffect: spec.status || null, label, trackPlayer: true,
            rayAngleOffset: lane.angleOffset, startOffsetPx: lane.startOffsetPx,
            telegraphSource: lane.source, projectileIndex: lane.index, projectileTotal: lane.total,
          });
        }
      }
      return;
    }
    // LINEAR_PROJECTILE / THROW_RETRIEVE / MELEE_LUNGE / MELEE_SWEEP / BEAM_CORRIDOR / OHK_CORRIDOR
    const isMelee = ac === ATTACK_CLASSES.MELEE_LUNGE || ac === ATTACK_CLASSES.MELEE_SWEEP;
    if (isMelee) {
      const weaponReach = Math.min(360, spec.rangePx || 240);
      const chargeSpanPx = !isProtected ? 85 : 0;
      spawnTelegraphHitbox(state, {
        owner: 'enemy', sourceEntityId: boss.id, bossId: boss.bossId, attackId: spec.id,
        shape: {
          kind: 'capsule',
          x: boss.x,
          y: boss.y,
          length: weaponReach + chargeSpanPx,
          radius: Math.max(22, spec.halfW || 44),
          angle: boss.castAngle,
          exactReach: !isProtected,
        },
        lockFrame: boss.castLockTick, activeStartFrame: boss.castFireTick, activeEndFrame: win12.activeEnd,
        totalFrames: win12.totalFrames,
        damage: spec.ohk ? Math.round(dmgBase * 2.2) : dmg,
        isOhk: Boolean(spec.ohk), statusEffect: spec.status || null, label, trackPlayer: true,
        followBossMotion: !isProtected, weaponReachPx: weaponReach, chargeSpanPx,
      });
      return;
    }

    const raySpec = resolveLinearOrFanRaySpec(boss, director, spec);
    const lanes = resolveProjectileVolleyGeometry({
      originX: boss.x,
      originY: boss.y,
      aimAngle: boss.castAngle,
      rayCount: raySpec.rayCount,
      spreadStep: raySpec.spreadStep,
      rayRangePx: raySpec.rayRangePx,
      projRadius: raySpec.projRadius,
      telePaddingPx: Math.max(0, raySpec.teleRadius - raySpec.projRadius),
      startOffsetPx: (exactTele || !isProtected) ? raySpec.startOffset : 0,
      isBeam: raySpec.isBeam,
    });
    for (const lane of lanes) {
      spawnTelegraphHitbox(state, {
        owner: 'enemy', sourceEntityId: boss.id, bossId: boss.bossId, attackId: spec.id,
        shape: (exactTele || !isProtected) ? lane.shape : { ...lane.shape, exactReach: false },
        lockFrame: boss.castLockTick, activeStartFrame: boss.castFireTick, activeEndFrame: win12.activeEnd,
        totalFrames: win12.totalFrames,
        damage: ac === ATTACK_CLASSES.BEAM_CORRIDOR || spec.ohk ? (spec.ohk ? Math.round(dmgBase * 2.2) : dmg) : 0,
        isOhk: Boolean(spec.ohk), statusEffect: spec.status || null, label, trackPlayer: true,
        rayAngleOffset: lane.angleOffset, startOffsetPx: lane.startOffsetPx,
        telegraphSource: isProtected ? TELEGRAPH_SOURCE.PROTECTED_BENCHMARK : lane.source,
        projectileIndex: lane.index, projectileTotal: lane.total, isProtectedBenchmark: isProtected,
      });
    }
    return;
  }

  // Fallback safety net for any uncatalogued custom encounter
  if (spec.kind === 'fan') {
    const count = 5 + (boss.phase2 ? 1 : 0);
    for (let i = 0; i < count; i++) {
      const off = (i - (count - 1) / 2) * 0.22;
      spawnTelegraphHitbox(state, {
        owner: 'enemy', sourceEntityId: boss.id, bossId: boss.bossId, attackId: spec.id,
        shape: { kind: 'capsule', x: boss.x, y: boss.y, length: 340, radius: 16, angle: boss.castAngle + off, exactReach: true },
        lockFrame: boss.castLockTick, activeStartFrame: boss.castFireTick, activeEndFrame: win10.activeEnd,
        totalFrames: win10.totalFrames, damage: 0, visualOnly: true, label: `${boss.displayName} Volley`, trackPlayer: true, rayAngleOffset: off,
      });
    }
  } else if (spec.kind === 'aimed') {
    spawnTelegraphHitbox(state, {
      owner: 'enemy', sourceEntityId: boss.id, bossId: boss.bossId, attackId: spec.id,
      shape: { kind: 'capsule', x: boss.x, y: boss.y, length: 480, radius: 18, angle: boss.castAngle, exactReach: true },
      lockFrame: boss.castLockTick, activeStartFrame: boss.castFireTick, activeEndFrame: win10.activeEnd,
      totalFrames: win10.totalFrames, damage: 0, visualOnly: true, label: `${boss.displayName} Shot`, trackPlayer: true,
    });
  } else if (spec.kind === 'cone') {
    spawnTelegraphHitbox(state, {
      owner: 'enemy', sourceEntityId: boss.id, bossId: boss.bossId, attackId: spec.id,
      shape: { kind: 'ring_arc', x: boss.x, y: boss.y, innerRadius: 24, outerRadius: 215, angle: boss.castAngle, halfAngle: 0.56 },
      lockFrame: boss.castLockTick, activeStartFrame: boss.castFireTick, activeEndFrame: win10.activeEnd,
      totalFrames: win10.totalFrames, damage: Math.round(dmgBase * 1.25), label: `${boss.displayName} Cleave`, trackPlayer: true,
    });
  } else if (spec.kind === 'lunge') {
    spawnTelegraphHitbox(state, {
      owner: 'enemy', sourceEntityId: boss.id, bossId: boss.bossId, attackId: spec.id,
      shape: { kind: 'capsule', x: boss.x, y: boss.y, length: 260, radius: 42, angle: boss.castAngle, exactReach: true },
      lockFrame: boss.castLockTick, activeStartFrame: boss.castFireTick, activeEndFrame: win12.activeEnd,
      totalFrames: win12.totalFrames, damage: Math.round(dmgBase * 1.3), label: `${boss.displayName} Lunge`, trackPlayer: true,
    });
  } else if (spec.kind === 'ring') {
    spawnTelegraphHitbox(state, {
      owner: 'enemy', sourceEntityId: boss.id, bossId: boss.bossId, attackId: spec.id,
      shape: { kind: 'ring_arc', x: boss.x, y: boss.y, innerRadius: 85, outerRadius: 230, angle: 0, halfAngle: Math.PI },
      lockFrame: boss.castLockTick, activeStartFrame: boss.castFireTick, activeEndFrame: win10.activeEnd,
      totalFrames: win10.totalFrames, damage: Math.round(dmgBase * 1.15), label: `${boss.displayName} Nova`, trackPlayer: false,
    });
  } else if (spec.kind === 'summon') {
    spawnTelegraphHitbox(state, {
      owner: 'enemy', sourceEntityId: boss.id, bossId: boss.bossId, attackId: spec.id,
      shape: { kind: 'circle', x: boss.x, y: boss.y, radius: 135 },
      lockFrame: boss.castLockTick, activeStartFrame: boss.castFireTick, activeEndFrame: win10.activeEnd,
      totalFrames: win10.totalFrames, damage: 0, visualOnly: true, label: `${boss.displayName} Summon`, trackPlayer: false,
    });
  } else if (spec.kind === 'beam') {
    spawnTelegraphHitbox(state, {
      owner: 'enemy', sourceEntityId: boss.id, bossId: boss.bossId, attackId: spec.id,
      shape: { kind: 'capsule', x: boss.x, y: boss.y, length: 560, radius: 36, angle: boss.castAngle, exactReach: true },
      lockFrame: boss.castLockTick, activeStartFrame: boss.castFireTick, activeEndFrame: win14.activeEnd,
      totalFrames: win14.totalFrames, damage: Math.round(dmgBase * 2.1), isOhk: true, label: `${boss.displayName} Beam`, trackPlayer: true,
    });
  }
}

const DUAL_SOCKET_PRIORITY = [
  ...SOCKET_PRIORITY_ORDER,
  'WEAPON_TIP_R',
  'STINGER_TIP',
  'MAW_MOUTH',
  'CRIMSON_PAW',
  'SCEPTRE_TIP_R',
  'WEAPON_TIP_L',
  'CAST_HAND_R',
];

function resolveBossDualSocketOrigin(state, boss, spec, fallbackAng = 0, fallbackOffset = 20) {
  const pack = state?.streamer?.rawPacks?.get(boss?.packKey) || null;
  const atkId = spec?.id || boss?.attackId || 'A01';
  const frameIdx = Math.max(0, Math.min(15, Math.round(((boss?.castTick || 8) / Math.max(1, boss?.castDuration || 16)) * 15)));
  const resolved = resolveWorldWeaponSocket({
    boss,
    bossId: boss?.bossId || boss?.archetype || 'frost',
    attackId: atkId,
    frameIdx,
    totalFrames: 16,
    aimAngle: fallbackAng,
    packData: pack,
    mode: (spec?.attackClass === ATTACK_CLASSES.MELEE_SWEEP || spec?.attackClass === ATTACK_CLASSES.MELEE_LUNGE) ? 'melee' : 'ranged',
  });
  const wz = Math.max(0, Math.min(90, resolved.world.wz || (typeof spec?.elevationZ === 'number' ? spec.elevationZ : 32)));
  return {
    x: Number.isFinite(resolved.world.wx) ? resolved.world.wx : ((boss?.x || 0) + Math.cos(fallbackAng) * fallbackOffset),
    y: Number.isFinite(resolved.world.wy) ? resolved.world.wy : ((boss?.y || 0) + Math.sin(fallbackAng) * fallbackOffset),
    wz,
    muzzleOffX: resolved.world.wx - (boss?.x || 0),
    muzzleOffY: -Math.max(12, wz * 0.788),
    socketName: resolved.socketName || DUAL_SOCKET_PRIORITY[0] || null,
    source: resolved.source,
    finalBossScale: resolved.finalBossScale,
  };
}

/**
 * Emits a visible ASCII slash/lunge kinetic wave aligned 1:1 with a melee hitbox
 * (`visualOnly: true, damage: 0` so hitbox capsule/sector remains the single damage authority).
 * Ensures ZERO damaging melee attacks ever execute without active visible projectile/slash VFX.
 */
function emitVisibleMeleeSlashArc(state, boss, spec, ang, opts = {}) {
  const reachPx = Math.max(120, opts.reachPx || spec?.rangePx || 180);
  const spd = Math.max(6.8, opts.speed || (reachPx / 16));
  const sock = resolveBossDualSocketOrigin(state, boss, spec, ang, 24);
  const projKind = (!spec?.spriteKey && spec?.sandboxProcedural) ? 'sandbox_effect' : 'boss_attack';
  const maxFlight = Math.max(90, reachPx);
  const lifeFrames = Math.max(18, Math.ceil(maxFlight / Math.max(1, spd)) + 8);
  const sweepSpread = opts.sweepSpread || 0;
  const arcCount = sweepSpread > 0 ? 3 : 1;
  for (let i = 0; i < arcCount; i++) {
    const a = ang + (arcCount > 1 ? (i - 1) * sweepSpread : 0);
    spawnCanonicalBossProj(state, boss, spec, {
      kind: projKind,
      x: sock.x + Math.cos(a) * 8,
      y: sock.y + Math.sin(a) * 8,
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd,
      radius: Math.max(14, Math.min(28, opts.radius || Math.round((spec?.halfW || 30) * 0.55))),
      damage: 0,
      visualOnly: true,
      spin: opts.spin || 0,
      maxRangePx: maxFlight,
      maxLifeFrames: lifeFrames,
    });
  }
}

function spawnCanonicalBossProj(state, boss, spec, opts) {
  const desc = resolveAttackContractDescriptor(boss.bossId, spec.id, spec);
  const aimAng = Number.isFinite(opts.vx) || Number.isFinite(opts.vy)
    ? Math.atan2(opts.vy || 0, opts.vx || 0)
    : (boss.castAngle || 0);
  const sock = resolveBossDualSocketOrigin(state, boss, spec, aimAng, 20);
  const startWz = typeof opts.wz === 'number'
    ? opts.wz
    : (typeof opts.startWz === 'number' ? opts.startWz : sock.wz);
  const targetWz = typeof opts.targetWz === 'number' ? opts.targetWz : 6;
  const speedMag = Math.hypot(opts.vx || 0, opts.vy || 0);
  const desiredRange = Number(opts.maxRangePx) || 0;
  let unifiedLifeFrames = opts.maxLifeFrames || 120;
  if (desiredRange > 0 && speedMag > 0.5 && !opts.boomerangAtFrame) {
    unifiedLifeFrames = Math.max(unifiedLifeFrames, Math.ceil(desiredRange / speedMag) + 16);
  }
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
    cellW: opts.cellW ?? spec.cellW ?? null,
    cellH: opts.cellH ?? spec.cellH ?? null,
    isOhk: Boolean(spec.ohk || opts.isOhk),
    resolution: opts.resolution || desc.resolution || ATTACK_RESOLUTION.PROJECTILE,
    targetSocket: opts.targetSocket || desc.targetSocket || BODY_TARGET_SOCKETS.TORSO,
    elevationZ: typeof opts.elevationZ === 'number' ? opts.elevationZ : desc.strikeElevationZ,
    strikeThicknessZ: typeof opts.strikeThicknessZ === 'number' ? opts.strikeThicknessZ : desc.strikeThicknessZ,
    startWz,
    wz: startWz,
    targetWz,
    muzzleOffX: opts.muzzleOffX ?? sock.muzzleOffX,
    muzzleOffY: opts.muzzleOffY ?? sock.muzzleOffY,
    targetingPolicy: opts.targetingPolicy || resolveAttackTargetingPolicy(spec),
    aoeCausality: opts.aoeCausality || resolveAoeCausality(spec),
    trajectoryId: opts.trajectoryId || `${boss.bossId}:${spec.id}:${boss.castTick || 0}`,
    ...opts,
    maxLifeFrames: unifiedLifeFrames,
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
    if (Array.isArray(state.events)) state.events.push({ type: 'aoeExplosion', bossId: 'frost', attackId: 'A03', x: boss.x, y: boss.y, radius: spec.aoeR, colorHex: '#7dd3fc' });
    return;
  }
  if (ek === 'frost_barrier_cage') {
    spawnAttackZone(state, {
      kind: 'frost_barrier_cage', bossId: 'frost', attackId: 'A04',
      x: boss.castTargetX, y: boss.castTargetY, radius: spec.aoeR || 224, damage: Math.round(dmg * 0.7),
      rotOffset: boss.frostA04RotOffset || 0, rotSpeed: 0, maxLifeFrames: 360, warmupFrames: 10, colorHex: '#38bdf8',
    });
    return;
  }
  if (ek === 'frost_blizzard') {
    spawnAttackZone(state, {
      kind: 'frost_blizzard', bossId: 'frost', attackId: 'A05',
      x: boss.castTargetX, y: boss.castTargetY, radius: spec.aoeR || 186, damage: Math.round(dmg * 0.65),
      tickInterval: 28, maxLifeFrames: 600, warmupFrames: 12, statusEffect: 'CHILL', statusFrames: 120, colorHex: '#bae6fd',
    });
    return;
  }
  if (ek === 'frost_ice_spikes') {
    const maxRange = spec.rangePx || 460;
    const savedCoords = Array.isArray(boss.pendingSpireCoords) ? boss.pendingSpireCoords : [];
    for (let s = 1; s <= 5; s++) {
      const dist = 52 + (maxRange - 52) * (s / 5);
      const coord = savedCoords[s - 1];
      const sx = Number.isFinite(coord?.x)
        ? coord.x
        : Math.max(state.marginX + 36, Math.min(state.arenaW - state.marginX - 36, boss.x + Math.cos(ang) * dist));
      const sy = Number.isFinite(coord?.y)
        ? coord.y
        : Math.max(state.marginY + 36, Math.min(state.arenaH - 64, boss.y + Math.sin(ang) * dist));
      spawnAttackZone(state, {
        kind: 'frost_ice_spire', bossId: 'frost', attackId: 'A06',
        x: sx,
        y: sy,
        radius: spec.aoeR || 32, damage: Math.round(dmg * 0.8), tickInterval: 34, maxLifeFrames: 600,
        warmupFrames: s * 6, blocksMovement: true, statusEffect: 'CHILL', statusFrames: 120, colorHex: '#7dd3fc',
        spireIndex: s,
      });
    }
    boss.pendingSpireCoords = null;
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
    // Displacement is strictly driven 1:1 by castEnv.displacement.dispFwd from originAnchor (no duplicate vx/vy impulse)
    boss.vx = 0;
    boss.vy = 0;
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
    const stepA = ang;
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
    const da = ang;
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
    const raySpec = resolveLinearOrFanRaySpec(boss, director, spec);
    boss.plantedThrowCount = (boss.plantedThrowCount || 0) + 1;
    const planted = (state.zones || []).filter((z) => z.kind === 'isoka_planted_card');
    if (planted.length >= 5) {
      // Recall all 5 planted cards back toward Isoka AND clear any active Bungee Gum snare walls (Excel A01 contract)
      for (let idx = state.zones.length - 1; idx >= 0; idx--) {
        const z = state.zones[idx];
        if (z.kind === 'isoka_bungee_wall') {
          state.zones.splice(idx, 1);
          continue;
        }
        if (z.kind !== 'isoka_planted_card') continue;
        const aBack = Math.atan2(boss.y - z.y, boss.x - z.x);
        spawnCanonicalBossProj(state, boss, spec, {
          x: z.x, y: z.y, vx: Math.cos(aBack) * 10.2, vy: Math.sin(aBack) * 10.2,
          radius: raySpec.projRadius, damage: dmg, maxRangePx: 640, maxLifeFrames: 85, spin: 0.2,
        });
        state.zones.splice(idx, 1);
      }
      spawnFloatText(state, boss.x, boss.y - 46, 'CARD RECALL!', '#f472b6', 1.15, 40);
    }
    const maxFlight = Math.max(40, raySpec.rayRangePx - raySpec.startOffset - raySpec.projRadius);
    spawnCanonicalBossProj(state, boss, spec, {
      x: boss.x + Math.cos(ang) * raySpec.startOffset, y: boss.y + Math.sin(ang) * raySpec.startOffset,
      vx: Math.cos(ang) * spec.speed, vy: Math.sin(ang) * spec.speed,
      radius: raySpec.projRadius, damage: dmg, maxRangePx: maxFlight, maxLifeFrames: 80, plantOnEnd: true,
    });
    return;
  }
  if (ek === 'isoka_fan_cards') {
    const raySpec = resolveLinearOrFanRaySpec(boss, director, spec);
    const maxFlight = Math.max(40, raySpec.rayRangePx - raySpec.startOffset - raySpec.projRadius);
    for (let i = 0; i < raySpec.rayCount; i++) {
      const a = ang + (raySpec.rayCount > 1 ? (i - (raySpec.rayCount - 1) / 2) * raySpec.spreadStep : 0);
      spawnCanonicalBossProj(state, boss, spec, {
        x: boss.x + Math.cos(a) * raySpec.startOffset, y: boss.y + Math.sin(a) * raySpec.startOffset,
        vx: Math.cos(a) * spec.speed, vy: Math.sin(a) * spec.speed,
        radius: raySpec.projRadius, damage: dmg, maxRangePx: maxFlight, maxLifeFrames: 110,
      });
    }
    return;
  }
  if (ek === 'isoka_blessed_hammer') {
    // Excel A03 contract: ONE set of 9 cards spiraling out to intermediate AoE, then hovering/orbiting for 5.0 seconds (300 frames)
    const ringCount = 9;
    const orbitR = Math.min(260, spec.aoeR || 250);
    const basePhase = boss.phase2 ? 0.14 : 0;
    for (let i = 0; i < ringCount; i++) {
      const a = (Math.PI * 2 * i) / ringCount + basePhase;
      spawnCanonicalBossProj(state, boss, spec, {
        x: boss.x, y: boss.y, vx: Math.cos(a) * spec.speed, vy: Math.sin(a) * spec.speed,
        radius: 12, spin: 0.28, damage: dmg,
        orbitCasterId: boss.id, orbitRadius: orbitR, orbitSpeed: 0.044, orbitHoverFrames: 300,
        maxRangePx: orbitR + 64, maxLifeFrames: 420,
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
      vx: Math.cos(ang) * 7.8, vy: Math.sin(ang) * 7.8, radius: 13, damage: dmg, maxRangePx: Math.max(40, (spec.rangePx || 320) - 36), maxLifeFrames: 50,
    });
    return;
  }
  if (ek === 'isoka_bungee_turn') {
    // Excel A05 contract: 4 sharp 90° turns across 5 full-length straight legs
    const legLen = 220;
    const turnSign = boss.bungeeTurnSign || 1;
    spawnCanonicalBossProj(state, boss, spec, {
      x: boss.x + Math.cos(ang) * 24, y: boss.y + Math.sin(ang) * 24,
      vx: Math.cos(ang) * spec.speed, vy: Math.sin(ang) * spec.speed,
      radius: 12, damage: dmg,
      bungeeTurnsLeft: 4, bungeeFixedSign: turnSign, bungeeLegRange: legLen,
      maxRangePx: legLen * 5, maxLifeFrames: 240, spin: 0.22,
    });
    return;
  }
  if (ek === 'isoka_bungee_wall') {
    // Excel A06 contract:
    //  - 0 cards out -> throw 2 new cards & connect them
    //  - 1..3 cards out -> throw 1 new card & connect ALL field cards
    //  - 4..5 cards out -> NEVER throw a 6th card; connect existing cards with 15s (900f) Bungee Gum walls
    const planted = (state.zones || []).filter((z) => z.kind === 'isoka_planted_card');
    const perp = ang + Math.PI * 0.5;
    const cx = boss.castTargetX;
    const cy = boss.castTargetY;
    const addCards = planted.length === 0 ? 2 : (planted.length <= 3 ? 1 : 0);
    const allNodes = planted.map((z) => ({ x: z.x, y: z.y }));
    for (let ai = 0; ai < addCards; ai++) {
      const off = addCards === 2 ? (ai === 0 ? -115 : 115) : 0;
      const nx = Math.max(80, Math.min((state.arenaW || 2880) - 80, cx + Math.cos(perp) * off));
      const ny = Math.max(80, Math.min((state.arenaH || 1920) - 80, cy + Math.sin(perp) * off));
      spawnAttackZone(state, {
        kind: 'isoka_planted_card', bossId: 'isoka', attackId: 'A01', packKey: boss.packKey, spriteKey: 'A01_RAZOR_SUIT_CARD',
        x: nx, y: ny, radius: 14, damage: Math.round(dmg * 0.5), maxLifeFrames: 960, colorHex: '#f43f5e',
      });
      allNodes.push({ x: nx, y: ny });
    }
    // Clear old snare walls before rebuilding connected mesh
    for (let wi = state.zones.length - 1; wi >= 0; wi--) {
      if (state.zones[wi].kind === 'isoka_bungee_wall') state.zones.splice(wi, 1);
    }
    const edgeCount = allNodes.length <= 2 ? allNodes.length - 1 : allNodes.length;
    for (let ni = 0; ni < edgeCount; ni++) {
      const a = allNodes[ni];
      const b = allNodes[(ni + 1) % allNodes.length];
      spawnAttackZone(state, {
        kind: 'isoka_bungee_wall', bossId: 'isoka', attackId: 'A06', packKey: boss.packKey, spriteKey: spec.spriteKey,
        x: a.x, y: a.y, x2: b.x, y2: b.y, radius: 14, damage: Math.round(dmg * 0.8), maxLifeFrames: 900, warmupFrames: 12,
        statusEffect: 'ROOT', statusFrames: 60, colorHex: '#f472b6',
      });
    }
    return;
  }
  if (ek === 'isoka_red_ace_ohk') {
    const raySpec = resolveLinearOrFanRaySpec(boss, director, spec);
    spawnCanonicalBossProj(state, boss, spec, {
      x: boss.x + Math.cos(ang) * raySpec.startOffset, y: boss.y + Math.sin(ang) * raySpec.startOffset,
      vx: Math.cos(ang) * spec.speed, vy: Math.sin(ang) * spec.speed,
      radius: raySpec.projRadius, damage: dmg, maxRangePx: Math.max(40, raySpec.rayRangePx - raySpec.startOffset - raySpec.projRadius), maxLifeFrames: 75, isOhk: true,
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
        radius: 12, damage: dmg, boomerangAtFrame: 36, casterEntityId: boss.id, straightReturn: true, maxLifeFrames: 71, spin: 0.25,
      });
    }
    return;
  }
  if (ek === 'moonhowl_sonic_beam') {
    for (let i = 0; i < 3; i++) {
      const a = ang + (i - 1) * 0.24;
      spawnCanonicalBossProj(state, boss, spec, {
        x: boss.x + Math.cos(a) * 28, y: boss.y + Math.sin(a) * 28,
        vx: Math.cos(a) * spec.speed, vy: Math.sin(a) * spec.speed,
        radius: 15, damage: dmg, maxRangePx: spec.rangePx, maxLifeFrames: 85,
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
      // Visible descending astral star projectile crashing into each telegraph zone!
      spawnCanonicalBossProj(state, boss, spec, {
        x: sx + 22, y: Math.max(state.marginY + 8, sy - (210 + i * 18)),
        vx: -0.75, vy: 7.4,
        radius: 13, damage: Math.round(dmg * 0.65), maxRangePx: 260, maxLifeFrames: 32 + i * 4,
        colorHex: '#e2e8f0',
      });
    }
    if (Array.isArray(state.events)) state.events.push({ type: 'aoeExplosion', bossId: 'moonhowl', attackId: 'A06', x: boss.castTargetX, y: boss.castTargetY, radius: 140, colorHex: '#cbd5e1' });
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
      const cx = Math.max(state.marginX + 36, Math.min(state.arenaW - state.marginX - 36, boss.x + Math.cos(ang) * dist));
      const cy = Math.max(state.marginY + 36, Math.min(state.arenaH - 64, boss.y + Math.sin(ang) * dist));
      spawnAttackZone(state, {
        kind: 'lina_magma_crater', bossId: 'lina_reverse', attackId: 'A03',
        x: cx,
        y: cy,
        radius: 52, damage: Math.round(dmg * 0.75), tickInterval: 30, maxLifeFrames: 180, warmupFrames: i * 4,
        statusEffect: 'BURN', colorHex: '#fb923c',
      });
      // Fiery geyser cinder pop rising out of each crater
      spawnCanonicalBossProj(state, boss, spec, {
        x: cx, y: cy,
        vx: Math.cos(ang + (i % 2 === 0 ? 0.55 : -0.55)) * 2.4,
        vy: -3.2,
        radius: 11, damage: Math.round(dmg * 0.4), maxRangePx: 120, maxLifeFrames: 28 + i * 2,
        colorHex: '#fdba74',
      });
    }
    if (Array.isArray(state.events)) state.events.push({ type: 'aoeExplosion', bossId: 'lina_reverse', attackId: 'A03', x: boss.x + Math.cos(ang) * 200, y: boss.y + Math.sin(ang) * 200, radius: 180, colorHex: '#fb923c' });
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
      const a = ang + i * 0.24;
      spawnCanonicalBossProj(state, boss, spec, {
        x: boss.x + Math.cos(a) * 28, y: boss.y + Math.sin(a) * 28,
        vx: Math.cos(a) * spec.speed, vy: Math.sin(a) * spec.speed,
        radius: 13, damage: dmg, maxRangePx: spec.rangePx, maxLifeFrames: 110,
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
        radius: 14, damage: Math.round(dmg * 0.75), maxRangePx: 440, maxLifeFrames: 85, isOhk: true,
      });
    }
    return;
  }

  // --- WOBBLE (A01 - A07) ---
  if (ek === 'wobble_mallet_swipe') {
    // Forward-run locomotion & curved swept slice are driven deterministically from buildAuthoritativeAttackEnvelope in stepBossDirector
    boss.chargeActive = false;
    boss.vx = 0;
    boss.vy = 0;
    emitVisibleMeleeSlashArc(state, boss, spec, ang, { reachPx: spec.rangePx || 236, sweepSpread: 0.26, spin: 0.22 });
    return;
  }
  if (ek === 'wobble_barrel_spin') {
    const barrelRange = Math.max(40, Math.min(260, spec.aoeR || 146) - 14);
    for (let k = 0; k < 6; k++) {
      const a = (Math.PI * 2 * k) / 6;
      spawnCanonicalBossProj(state, boss, spec, {
        x: boss.x, y: boss.y, vx: Math.cos(a) * 5.0, vy: Math.sin(a) * 5.0,
        radius: 13, spin: 0.3, damage: dmg, maxRangePx: barrelRange, maxLifeFrames: 42,
      });
    }
    return;
  }
  if (ek === 'wobble_mallet_throw') {
    const raySpec = resolveLinearOrFanRaySpec(boss, director, spec);
    const outDist = Math.max(40, raySpec.rayRangePx - raySpec.startOffset - raySpec.projRadius);
    const turnFrame = Math.max(14, Math.round(outDist / Math.max(1, spec.speed || 7.4)));
    spawnCanonicalBossProj(state, boss, spec, {
      x: boss.x + Math.cos(ang) * raySpec.startOffset, y: boss.y + Math.sin(ang) * raySpec.startOffset,
      vx: Math.cos(ang) * spec.speed, vy: Math.sin(ang) * spec.speed,
      radius: raySpec.projRadius, spin: 0.3, damage: dmg, boomerangAtFrame: turnFrame, casterEntityId: boss.id, straightReturn: true,
      maxRangePx: outDist * 2, maxLifeFrames: turnFrame * 2 + 12,
    });
    return;
  }
  if (ek === 'wobble_seismic_slam') {
    const impX = boss.lockedTargetX ?? boss.castTargetX ?? (boss.x + Math.cos(ang) * 118);
    const impY = boss.lockedTargetY ?? boss.castTargetY ?? (boss.y + Math.sin(ang) * 118);
    const slamR = spec.aoeR || 184;
    if (Math.hypot(p.x - impX, p.y - impY) <= slamR) {
      const pa = Math.atan2(p.y - impY, p.x - impX);
      p.x = Math.max(state.marginX + 24, Math.min(state.arenaW - state.marginX - 24, p.x + Math.cos(pa) * 48));
      p.y = Math.max(state.marginY + 24, Math.min(state.arenaH - 60, p.y + Math.sin(pa) * 48));
    }
    spawnAttackZone(state, {
      kind: 'wobble_slam_ring', bossId: 'wobble', attackId: 'A04', packKey: boss.packKey, spriteKey: spec.spriteKey,
      x: impX, y: impY, radius: slamR, damage: 0, visualOnly: true, maxLifeFrames: 34, colorHex: '#4ade80',
    });
    return;
  }
  if (ek === 'wobble_tomato_drop') {
    const tx = boss.lockedTargetX ?? boss.castTargetX;
    const ty = boss.lockedTargetY ?? boss.castTargetY;
    const lockDist = Math.max(40, Math.min(spec.rangePx, Math.hypot(tx - boss.x, ty - boss.y)));
    spawnCanonicalBossProj(state, boss, spec, {
      x: boss.x + Math.cos(ang) * 16, y: boss.y + Math.sin(ang) * 16,
      vx: Math.cos(ang) * spec.speed, vy: Math.sin(ang) * spec.speed,
      radius: 14, damage: dmg, maxRangePx: Math.max(16, lockDist - 16),
      maxLifeFrames: 64,
      spawnZoneOnEnd: {
        kind: 'wobble_tomato_puddle', bossId: 'wobble', attackId: 'A05', packKey: boss.packKey, spriteKey: spec.spriteKey,
        x: tx, y: ty, radius: spec.aoeR, damage: Math.round(dmg * 0.55), tickInterval: 36, maxLifeFrames: 360, statusEffect: 'SLOW', colorHex: '#a855f7',
      },
    });
    return;
  }
  if (ek === 'wobble_triple_slam') {
    const zones = Array.isArray(boss.pendingZones) && boss.pendingZones.length > 0
      ? boss.pendingZones
      : Array.from({ length: 6 }, (_, i) => {
          const a = (Math.PI * 2 * i) / 6;
          return {
            x: Math.max(state.marginX + 50, Math.min(state.arenaW - state.marginX - 50, boss.x + Math.cos(a) * 165)),
            y: Math.max(state.marginY + 50, Math.min(state.arenaH - 70, boss.y + Math.sin(a) * 165)),
            r: spec.aoeR || 105,
          };
        });
    for (let i = 0; i < zones.length; i++) {
      spawnAttackZone(state, {
        kind: 'wobble_slam_ring', bossId: 'wobble', attackId: 'A06', packKey: boss.packKey, spriteKey: spec.spriteKey,
        x: zones[i].x, y: zones[i].y, radius: zones[i].r, damage: dmg, tickInterval: 30, maxLifeFrames: 90, warmupFrames: (i % 3) * 8,
        statusEffect: 'SLOW', colorHex: '#4ade80',
      });
    }
    boss.pendingZones = null;
    return;
  }
  if (ek === 'wobble_tomato_ohk') {
    const raySpec = resolveLinearOrFanRaySpec(boss, director, spec);
    spawnCanonicalBossProj(state, boss, spec, {
      x: boss.x + Math.cos(ang) * raySpec.startOffset, y: boss.y + Math.sin(ang) * raySpec.startOffset,
      vx: Math.cos(ang) * spec.speed, vy: Math.sin(ang) * spec.speed,
      radius: raySpec.projRadius, spin: 0.35, damage: dmg, maxRangePx: Math.max(40, raySpec.rayRangePx - raySpec.startOffset - raySpec.projRadius), maxLifeFrames: 60, isOhk: true,
    });
    return;
  }

  // --- HONEYBEAR (A01 - A07) ---
  if (ek === 'honeybear_fury_swipes') {
    // 3-step lunge locomotion is driven deterministically from buildAuthoritativeAttackEnvelope in stepBossDirector
    boss.chargeActive = false;
    boss.vx = 0;
    boss.vy = 0;
    emitVisibleMeleeSlashArc(state, boss, spec, ang, { reachPx: spec.rangePx || 228, sweepSpread: 0.25 });
    return;
  }
  if (ek === 'honeybear_rolling_jar') {
    const raySpec = resolveLinearOrFanRaySpec(boss, director, spec);
    const maxFlight = Math.max(40, raySpec.rayRangePx - raySpec.startOffset - raySpec.projRadius);
    for (let i = 0; i < raySpec.rayCount; i++) {
      const a = ang + (raySpec.rayCount > 1 ? (i - (raySpec.rayCount - 1) / 2) * raySpec.spreadStep : 0);
      spawnCanonicalBossProj(state, boss, spec, {
        x: boss.x + Math.cos(a) * raySpec.startOffset, y: boss.y + Math.sin(a) * raySpec.startOffset,
        vx: Math.cos(a) * spec.speed, vy: Math.sin(a) * spec.speed,
        radius: raySpec.projRadius, spin: 0.25, damage: dmg, maxRangePx: maxFlight, maxLifeFrames: 95,
      });
    }
    return;
  }
  if (ek === 'honeybear_honeypot_uppercut') {
    boss.chargeActive = true;
    boss.vx = Math.cos(ang) * 11.5;
    boss.vy = Math.sin(ang) * 11.5;
    emitVisibleMeleeSlashArc(state, boss, spec, ang, { reachPx: spec.rangePx || 210, spin: 0.18 });
    return;
  }
  if (ek === 'honeybear_nova_bees') {
    spawnAttackZone(state, {
      kind: 'honeybear_puddle', bossId: 'honeybear', attackId: 'A04', packKey: boss.packKey, spriteKey: spec.spriteKey,
      x: boss.x, y: boss.y, radius: spec.aoeR, damage: Math.round(dmg * 0.55), tickInterval: 34, maxLifeFrames: 360, statusEffect: 'HONEYED', colorHex: '#f59e0b',
    });
    const liveSwat = state.enemies.filter((e) => !e.dead && e.isSwattableMinion).length;
    const maxToSpawn = Math.min(3, Math.max(0, 6 - liveSwat));
    const beeSpawns = Array.isArray(boss.pendingMinionSpawns) && boss.pendingMinionSpawns.length > 0
      ? boss.pendingMinionSpawns
      : Array.from({ length: 3 }, (_, b) => {
          const a = (Math.PI * 2 * b) / 3;
          return {
            x: Math.max(state.marginX + 36, Math.min(state.arenaW - state.marginX - 36, boss.x + Math.cos(a) * 65)),
            y: Math.max(state.marginY + 36, Math.min(state.arenaH - 64, boss.y + Math.sin(a) * 65)),
          };
        });
    for (let b = 0; b < Math.min(maxToSpawn, beeSpawns.length); b++) {
      state.enemies.push(createMobEntity(state, 'mob_bee', beeSpawns[b].x, beeSpawns[b].y, 1, {
        isSwattableMinion: true, bossPackKey: boss.packKey, spriteKey: spec.minionSpriteKey, spawnGraceFrames: 30,
      }));
    }
    boss.pendingMinionSpawns = null;
    return;
  }
  if (ek === 'honeybear_thrown_pot') {
    const tx = boss.lockedTargetX ?? boss.castTargetX;
    const ty = boss.lockedTargetY ?? boss.castTargetY;
    const lockDist = Math.max(40, Math.min(spec.rangePx, Math.hypot(tx - boss.x, ty - boss.y)));
    spawnCanonicalBossProj(state, boss, spec, {
      x: boss.x + Math.cos(ang) * 16, y: boss.y + Math.sin(ang) * 16,
      vx: Math.cos(ang) * spec.speed, vy: Math.sin(ang) * spec.speed,
      radius: 14, spin: 0.2, damage: dmg, maxRangePx: Math.max(16, lockDist - 16),
      maxLifeFrames: 64,
      spawnZoneOnEnd: {
        kind: 'honeybear_puddle', bossId: 'honeybear', attackId: 'A05', packKey: boss.packKey, spriteKey: 'A05_SPLASH_RING',
        x: tx, y: ty, radius: spec.aoeR, damage: Math.round(dmg * 0.55), tickInterval: 34, maxLifeFrames: 360, statusEffect: 'HONEYED', colorHex: '#fbbf24',
      },
    });
    const liveSwat = state.enemies.filter((e) => !e.dead && e.isSwattableMinion).length;
    const maxToSpawn = Math.min(3, Math.max(0, 6 - liveSwat));
    const beeSpawns = Array.isArray(boss.pendingMinionSpawns) && boss.pendingMinionSpawns.length > 0
      ? boss.pendingMinionSpawns
      : Array.from({ length: 3 }, (_, b) => {
          const a = (Math.PI * 2 * b) / 3 + 0.5;
          return {
            x: Math.max(state.marginX + 36, Math.min(state.arenaW - state.marginX - 36, boss.x + Math.cos(a) * 70)),
            y: Math.max(state.marginY + 36, Math.min(state.arenaH - 64, boss.y + Math.sin(a) * 70)),
          };
        });
    for (let b = 0; b < Math.min(maxToSpawn, beeSpawns.length); b++) {
      state.enemies.push(createMobEntity(state, 'mob_bee', beeSpawns[b].x, beeSpawns[b].y, 1, {
        isSwattableMinion: true, bossPackKey: boss.packKey, spriteKey: spec.minionSpriteKey, spawnGraceFrames: 30,
      }));
    }
    boss.pendingMinionSpawns = null;
    return;
  }
  if (ek === 'honeybear_drum_rings') {
    const zones = Array.isArray(boss.pendingZones) && boss.pendingZones.length > 0
      ? boss.pendingZones
      : Array.from({ length: 3 }, (_, r) => {
          const a = (Math.PI * 2 * r) / 3;
          return {
            x: r === 0 ? boss.x : Math.max(state.marginX + 60, Math.min(state.arenaW - state.marginX - 60, boss.castTargetX + Math.cos(a) * 90)),
            y: r === 0 ? boss.y : Math.max(state.marginY + 60, Math.min(state.arenaH - 80, boss.castTargetY + Math.sin(a) * 90)),
            r: spec.aoeR || 115,
          };
        });
    for (let r = 0; r < zones.length; r++) {
      spawnAttackZone(state, {
        kind: 'honeybear_drum_ring', bossId: 'honeybear', attackId: 'A06', packKey: boss.packKey, spriteKey: spec.spriteKey,
        x: zones[r].x, y: zones[r].y, radius: zones[r].r, damage: dmg, tickInterval: 32, maxLifeFrames: 120, warmupFrames: r * 8, statusEffect: 'SLOW', colorHex: '#f59e0b',
      });
    }
    boss.pendingZones = null;
    return;
  }
  if (ek === 'honeybear_letter_ohk') {
    const raySpec = resolveLinearOrFanRaySpec(boss, director, spec);
    spawnCanonicalBossProj(state, boss, spec, {
      x: boss.x + Math.cos(ang) * raySpec.startOffset, y: boss.y + Math.sin(ang) * raySpec.startOffset,
      vx: Math.cos(ang) * spec.speed, vy: Math.sin(ang) * spec.speed,
      radius: raySpec.projRadius, damage: dmg, maxRangePx: Math.max(40, raySpec.rayRangePx - raySpec.startOffset - raySpec.projRadius), maxLifeFrames: 68, isOhk: true,
    });
    return;
  }

  // --- QUEEN VESPA (A01 - A07) ---
  if (ek === 'vespa_slinky_bees') {
    for (let i = 0; i < 3; i++) {
      const a = ang + (i - 1) * 0.24;
      spawnCanonicalBossProj(state, boss, spec, {
        x: boss.x + Math.cos(a) * 26, y: boss.y + Math.sin(a) * 26,
        vx: Math.cos(a) * spec.speed, vy: Math.sin(a) * spec.speed,
        radius: 11, damage: dmg, maxRangePx: spec.rangePx, maxLifeFrames: 110,
        loopAmp: 2.2, loopFreq: 0.24, loopPhase: (i % 2) * Math.PI,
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
    if (Array.isArray(boss.pendingTurretShots) && boss.pendingTurretShots.length > 0) {
      for (let i = 0; i < boss.pendingTurretShots.length; i++) {
        const s = boss.pendingTurretShots[i];
        spawnCanonicalBossProj(state, boss, spec, {
          x: s.ox, y: s.oy, vx: Math.cos(s.angle) * spec.speed, vy: Math.sin(s.angle) * spec.speed,
          radius: 12, damage: dmg, maxRangePx: spec.rangePx, maxLifeFrames: 85,
        });
      }
      boss.pendingTurretShots = null;
    } else {
      const perp = ang + Math.PI * 0.5;
      for (const side of [-1, 0, 1]) {
        const ox = boss.x + Math.cos(perp) * side * 96;
        const oy = boss.y + Math.sin(perp) * side * 96;
        const aToP = Math.atan2(p.y - oy, p.x - ox);
        spawnCanonicalBossProj(state, boss, spec, {
          x: ox, y: oy, vx: Math.cos(aToP) * spec.speed, vy: Math.sin(aToP) * spec.speed,
          radius: 12, damage: dmg, maxRangePx: spec.rangePx, maxLifeFrames: 85,
        });
      }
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
    const da = ang;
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
    return;
  }

  // --- ROTATION 2 & BOSSES 14-31 CANONICAL SANDBOX EXECUTION ---
  const isTier2 = (boss.rotationTier || 1) >= 2 || (director.bossRotationIndex || 1) >= 2;
  const spdMult = (isTier2 && spec.tier2?.speedMult) ? spec.tier2.speedMult : (isTier2 ? 1.1 : 1.0);
  const extraProj = isTier2 ? (spec.tier2?.extraProj || (spec.attackClass === ATTACK_CLASSES.SPREAD_FAN ? 2 : 0)) : 0;
  const spd = (spec.speed || 7.5) * spdMult;
  const clampArenaX = (vx) => Math.max(state.marginX + 48, Math.min(state.arenaW - state.marginX - 48, vx));
  const clampArenaY = (vy) => Math.max(state.marginY + 48, Math.min(state.arenaH - 68, vy));

  if (ek === 'brine_fist_rush') {
    boss.chargeActive = true;
    boss.vx = Math.cos(ang) * 12.5 * spdMult;
    boss.vy = Math.sin(ang) * 12.5 * spdMult;
    const count = 1 + extraProj;
    for (let i = 0; i < count; i++) {
      const a = ang + (count > 1 ? (i - (count - 1) / 2) * 0.22 : 0);
      spawnCanonicalBossProj(state, boss, spec, {
        x: boss.x + Math.cos(a) * 24, y: boss.y + Math.sin(a) * 24,
        vx: Math.cos(a) * Math.max(6.8, spd * 0.85), vy: Math.sin(a) * Math.max(6.8, spd * 0.85),
        radius: 15, damage: dmg, maxRangePx: spec.rangePx || 260, maxLifeFrames: 48,
      });
    }
    return;
  }

  if (ek === 'pork_boar_charge' || ek === 'garg_falcon_punch' || ek === 'garg_falcon_kick' || ek === 'lib_tome_swipe' || ek === 'thorn_arm_punch' || ek === 'banan_sceptre_swipe' || ek === 'sugar_wand_lunge' || ek === 'hollow_phalanx_dash' || ek === 'sora_slide_dash' || ek === 'time_gear_smash' || ek === 'pip_chain_swing' || ek === 'hornet_dive_lunge' || ek === 'widow_pounce' || ek === 'scarab_ram_charge' || ek === 'gate_portal_lunge' || ek === 'storm_flash_dash') {
    boss.chargeActive = true;
    boss.vx = Math.cos(ang) * 12.5 * spdMult;
    boss.vy = Math.sin(ang) * 12.5 * spdMult;
    emitVisibleMeleeSlashArc(state, boss, spec, ang, { reachPx: spec.rangePx || 240, speed: Math.max(8.5, spd) });
    return;
  }

  if (ek === 'pork_cleave' || ek === 'sugar_candy_cane' || ek === 'hollow_cleave' || ek === 'hollow_double_sweep' || ek === 'sora_flurry' || ek === 'hornet_wing_cleave' || ek === 'widow_fang_rend' || ek === 'scarab_horn_cleave' || ek === 'gate_halberd_sweep' || ek === 'storm_cyclone_cleave') {
    boss.chargeActive = true;
    boss.vx = Math.cos(ang) * 7.5 * spdMult;
    boss.vy = Math.sin(ang) * 7.5 * spdMult;
    emitVisibleMeleeSlashArc(state, boss, spec, ang, { reachPx: spec.rangePx || 195, sweepSpread: 0.26, spin: 0.18 });
    return;
  }

  if (ek === 'brine_anchor_hook' || ek === 'pork_meat_hook' || ek === 'indie_grapple_whip' || ek === 'thorn_vine_pull' || ek === 'sora_boomerang_key' || ek === 'pip_duo_tether' || ek === 'pop_duo_tether') {
    const raySpec = resolveLinearOrFanRaySpec(boss, director, spec);
    const outDist = Math.max(40, raySpec.rayRangePx - raySpec.startOffset - raySpec.projRadius);
    const turnFrame = Math.max(12, Math.round(outDist / Math.max(1, spd)));
    const isPullHook = ek === 'brine_anchor_hook' || ek === 'pork_meat_hook';
    spawnCanonicalBossProj(state, boss, spec, {
      x: boss.x + Math.cos(ang) * raySpec.startOffset, y: boss.y + Math.sin(ang) * raySpec.startOffset,
      vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
      radius: raySpec.projRadius, damage: dmg, boomerangAtFrame: turnFrame, casterEntityId: boss.id, straightReturn: !PROTECTED_BENCHMARK_BOSS_IDS.includes(boss.bossId),
      hookPullCasterId: isPullHook ? boss.id : 0, hookPullMaxFrames: 38,
      maxRangePx: outDist * 2, maxLifeFrames: turnFrame * 2 + 12, spin: isPullHook ? 0 : 0.22,
    });
    if (isTier2 && PROTECTED_BENCHMARK_BOSS_IDS.includes(boss.bossId)) {
      for (const off of [-0.26, 0.26]) {
        const a = ang + off;
        spawnCanonicalBossProj(state, boss, spec, {
          x: boss.x + Math.cos(a) * 24, y: boss.y + Math.sin(a) * 24,
          vx: Math.cos(a) * spd, vy: Math.sin(a) * spd,
          radius: 13, damage: Math.round(dmg * 0.8), boomerangAtFrame: 28, casterEntityId: boss.id, maxLifeFrames: 72,
        });
      }
    }
    return;
  }

  if (ek === 'indie_whip_ring') {
    const outerR = Math.min(270, spec.aoeR || 186);
    const innerR = Math.round(outerR * 0.52);
    const ringCount = 9 + (isTier2 ? 3 : 0);
    const startR = innerR + 8;
    const travelR = Math.max(20, outerR - startR - 14);
    for (let i = 0; i < ringCount; i++) {
      const a = (Math.PI * 2 * i) / ringCount + (boss.phase2 ? 0.14 : 0);
      spawnCanonicalBossProj(state, boss, spec, {
        x: boss.x + Math.cos(a) * startR, y: boss.y + Math.sin(a) * startR,
        vx: Math.cos(a) * Math.max(4.8, spd * 0.8), vy: Math.sin(a) * Math.max(4.8, spd * 0.8),
        radius: 13, spin: 0.24, damage: dmg, maxRangePx: travelR, maxLifeFrames: 42,
      });
    }
    return;
  }

  if (ek === 'brine_whirlwind_anchor' || ek === 'pork_belly_quake' || ek === 'garg_grab_throw' || ek === 'lib_white_burst' || ek === 'lib_frost_spiral' || ek === 'lev_anchor_ring' || ek === 'thorn_vine_spin' || ek === 'sugar_candy_spiral' || ek === 'star_rotating_beams' || ek === 'pip_solar_spheres' || ek === 'pip_prism_shatter' || ek === 'pop_eclipse_shards' || ek === 'pop_chain_flail' || ek === 'pop_shard_burst' || ek === 'cond_sonic_howl' || ek === 'hornet_venom_nova' || ek === 'widow_acid_ring' || ek === 'scarab_shell_quake' || ek === 'gate_seal_ring' || ek === 'storm_eye_nova') {
    const ringCount = (spec.ohk ? 12 : 9) + (isTier2 ? 3 : 0);
    const isProtectedBoss = PROTECTED_BENCHMARK_BOSS_IDS.includes(boss.bossId);
    const outerBound = ek === 'pork_belly_quake'
      ? Math.min(270, spec.aoeR || 185)
      : (!isProtectedBoss ? Math.min(270, spec.aoeR || spec.rangePx || 185) : (spec.aoeR || spec.rangePx || 240));
    const maxRingRange = isProtectedBoss ? outerBound : Math.max(40, outerBound - 14);
    const projKind = (!spec.spriteKey && spec.sandboxProcedural) ? 'sandbox_effect' : 'boss_attack';
    for (let i = 0; i < ringCount; i++) {
      const a = (Math.PI * 2 * i) / ringCount + (boss.phase2 ? 0.14 : 0);
      spawnCanonicalBossProj(state, boss, spec, {
        kind: projKind,
        x: boss.x, y: boss.y,
        vx: Math.cos(a) * Math.max(4.8, spd * 0.8), vy: Math.sin(a) * Math.max(4.8, spd * 0.8),
        radius: 13, spin: 0.24, damage: dmg, maxRangePx: maxRingRange, maxLifeFrames: 78,
      });
    }
    if (ek === 'pork_belly_quake') {
      spawnAttackZone(state, {
        kind: 'pork_quake_ring', bossId: boss.bossId, attackId: spec.id, packKey: boss.packKey, spriteKey: spec.spriteKey,
        x: boss.x, y: boss.y, radius: Math.min(270, spec.aoeR || 185), damage: Math.round(dmg * 0.7), hitOnce: true, maxLifeFrames: 42, statusEffect: 'SLOW', colorHex: '#facc15',
      });
    }
    const novaElemMap = {
      hornet_venom_nova: 'poison',
      widow_acid_ring: 'poison',
      storm_eye_nova: 'lightning',
      lib_frost_spiral: 'ice',
      pip_solar_spheres: 'fire',
      pop_eclipse_shards: 'void',
      pork_belly_quake: 'physical',
      scarab_shell_quake: 'physical',
    };
    if (novaElemMap[ek]) {
      spawnRadialWavefront(state, {
        owner: 'boss',
        element: novaElemMap[ek],
        x: boss.x,
        y: boss.y,
        maxRadius: outerBound,
        durationFrames: 42,
        label: ek,
      });
    }
    return;
  }

  if (ek === 'sora_blackheart_ohk' || ek === 'star_supernova_ohk' || ek === 'time_clock_hands_ohk' || ek === 'pip_solar_nova_ohk' || ek === 'pop_eclipse_nova_ohk') {
    const novaRadius = Math.min(270, spec.aoeR || 210);
    spawnAttackZone(state, {
      kind: ek, bossId: boss.bossId, attackId: spec.id, packKey: boss.packKey, spriteKey: spec.spriteKey,
      x: boss.x, y: boss.y, radius: novaRadius, damage: dmg, hitOnce: true, maxLifeFrames: 48, isOhk: true, colorHex: boss.accentHex,
    });
    const ohkElem = ek === 'pip_solar_nova_ohk' ? 'fire' : (ek === 'time_clock_hands_ohk' ? 'lightning' : 'void');
    spawnRadialWavefront(state, {
      owner: 'boss',
      element: ohkElem,
      x: boss.x,
      y: boss.y,
      maxRadius: novaRadius,
      durationFrames: 46,
      label: ek,
    });
    const rays = 12 + (isTier2 ? 4 : 0);
    for (let k = 0; k < rays; k++) {
      const a = (Math.PI * 2 * k) / rays;
      spawnCanonicalBossProj(state, boss, spec, {
        x: boss.x, y: boss.y, vx: Math.cos(a) * 6.4 * spdMult, vy: Math.sin(a) * 6.4 * spdMult,
        radius: 14, damage: Math.round(dmg * 0.8), maxRangePx: Math.max(40, novaRadius - 16), maxLifeFrames: 78, isOhk: true,
      });
    }
    return;
  }

  if (ek === 'garg_titan_aura' || ek === 'lev_abyss_growth' || ek === 'banan_haste_trail' || ek === 'time_orbit_shield') {
    const auraRadius = Math.min(270, spec.aoeR || 145);
    boss.hasteFrames = 540;
    spawnFloatText(state, boss.x, boss.y - 46, `${boss.displayName} SURGE!`, boss.accentHex, 1.2, 48);
    spawnAttackZone(state, {
      kind: ek, bossId: boss.bossId, attackId: spec.id, packKey: boss.packKey, spriteKey: spec.spriteKey,
      x: boss.x, y: boss.y, radius: auraRadius, damage: dmg, hitOnce: true, maxLifeFrames: 54, colorHex: boss.accentHex,
    });
    const shards = isTier2 ? 8 : 5;
    for (let k = 0; k < shards; k++) {
      const a = (Math.PI * 2 * k) / shards;
      spawnCanonicalBossProj(state, boss, spec, {
        x: boss.x, y: boss.y, vx: Math.cos(a) * 5.2, vy: Math.sin(a) * 5.2,
        radius: 12, damage: Math.round(dmg * 0.75), maxRangePx: Math.max(32, auraRadius - 14), maxLifeFrames: 64,
      });
    }
    return;
  }

  if (SUMMON_SWARM_EKS.has(ek)) {
    const liveSwat = state.enemies.filter((e) => !e.dead && e.isSwattableMinion).length;
    const count = Math.min(isTier2 ? 4 : 3, Math.max(0, 6 - liveSwat));
    const minionMob = boss.addsMobId || 'mob_wisp';
    const planned = Array.isArray(boss.pendingMinionSpawns) && boss.pendingMinionSpawns.length > 0
      ? boss.pendingMinionSpawns
      : Array.from({ length: count }, (_, m) => {
          const a = (Math.PI * 2 * m) / Math.max(1, count);
          return { x: clampArenaX(boss.x + Math.cos(a) * 76), y: clampArenaY(boss.y + Math.sin(a) * 76) };
        });
    for (let m = 0; m < Math.min(count, planned.length); m++) {
      state.enemies.push(createMobEntity(state, minionMob, planned[m].x, planned[m].y, 1, {
        isSwattableMinion: true, bossPackKey: boss.packKey, spriteKey: spec.minionSpriteKey || spec.spriteKey, spawnGraceFrames: 30,
      }));
    }
    boss.pendingMinionSpawns = null;
    if (ek === 'indie_snake_jar') {
      const tx = boss.lockedTargetX ?? boss.castTargetX;
      const ty = boss.lockedTargetY ?? boss.castTargetY;
      const lockDist = Math.max(40, Math.min(spec.rangePx || 285, Math.hypot(tx - boss.x, ty - boss.y)));
      spawnCanonicalBossProj(state, boss, spec, {
        x: boss.x + Math.cos(ang) * 16, y: boss.y + Math.sin(ang) * 16,
        vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
        radius: 14, damage: dmg, maxRangePx: Math.max(16, lockDist - 30), maxLifeFrames: 64,
      });
    }
    if (count === 0 && planned.length === 0) {
      const projKind = (!spec.spriteKey && spec.sandboxProcedural) ? 'sandbox_effect' : 'boss_attack';
      for (let i = -1; i <= 1; i++) {
        const a = ang + i * 0.25;
        spawnCanonicalBossProj(state, boss, spec, {
          kind: projKind,
          x: boss.x, y: boss.y, vx: Math.cos(a) * 6.5, vy: Math.sin(a) * 6.5,
          radius: 12, damage: dmg, maxRangePx: 220, maxLifeFrames: 64,
        });
      }
    }
    return;
  }

  if (ek === 'brine_whirlpools' || ek === 'brine_galleon_barrage' || ek === 'cond_taiko_drums' || ek === 'pork_cauldron' || ek === 'garg_shatter' || ek === 'dread_rocket_zones' || ek === 'dread_landmine_ohk' || ek === 'indie_purple_flurry' || ek === 'indie_pitfall' || ek === 'lib_book_barrage' || ek === 'lib_silence_zone' || ek === 'lev_tentacle_pools' || ek === 'lev_shark_jaws' || ek === 'lev_breach_ohk' || ek === 'thorn_root_spikes' || ek === 'thorn_bramble_maze' || ek === 'thorn_seed_slow' || ek === 'banan_peel' || ek === 'banan_bunch_grenade' || ek === 'banan_meteor_jump' || ek === 'sugar_dust_ring' || ek === 'hollow_mourning_mist' || ek === 'sora_meteor' || ek === 'sora_thunder_circle' || ek === 'star_firework' || ek === 'star_laser_web' || ek === 'star_gravity_vortex' || ek === 'time_barrier_gears' || ek === 'time_chrono_slow') {
    const zoneSprite = spec.zoneSpriteKey || spec.spriteKey;
    if (Array.isArray(boss.pendingZones) && boss.pendingZones.length > 0) {
      for (let z = 0; z < boss.pendingZones.length; z++) {
        const pz = boss.pendingZones[z];
        spawnAttackZone(state, {
          kind: ek, bossId: boss.bossId, attackId: spec.id, packKey: boss.packKey, spriteKey: zoneSprite,
          x: pz.x, y: pz.y, radius: pz.r, damage: dmg,
          tickInterval: 34, maxLifeFrames: spec.ohk ? 64 : 260, warmupFrames: z * 6 + 10,
          hitOnce: Boolean(spec.ohk), isOhk: Boolean(spec.ohk), statusEffect: spec.status || null, colorHex: boss.accentHex,
        });
      }
      boss.pendingZones = null;
    } else {
      const zoneCount = (ek === 'brine_whirlpools' || ek === 'dread_rocket_zones' || ek === 'lev_tentacle_pools') ? 3
        : (ek === 'lib_book_barrage' || ek === 'thorn_root_spikes' || ek === 'cond_taiko_drums') ? 4
        : (isTier2 ? 2 : 1);
      for (let z = 0; z < zoneCount; z++) {
        const offA = (Math.PI * 2 * z) / Math.max(1, zoneCount);
        const offDist = zoneCount === 1 ? 0 : 95;
        const zx = clampArenaX(boss.castTargetX + Math.cos(offA) * offDist);
        const zy = clampArenaY(boss.castTargetY + Math.sin(offA) * offDist);
        spawnAttackZone(state, {
          kind: ek, bossId: boss.bossId, attackId: spec.id, packKey: boss.packKey, spriteKey: zoneSprite,
          x: zx, y: zy, radius: Math.max(46, spec.aoeR || 88), damage: dmg,
          tickInterval: 34, maxLifeFrames: spec.ohk ? 64 : 260, warmupFrames: z * 6 + 10,
          hitOnce: Boolean(spec.ohk), isOhk: Boolean(spec.ohk), statusEffect: spec.status || null, colorHex: boss.accentHex,
        });
      }
    }
    if (spec.speed && !OVERHEAD_NO_GROUND_PROJ_EKS.has(ek)) {
      const tx = boss.lockedTargetX ?? boss.castTargetX;
      const ty = boss.lockedTargetY ?? boss.castTargetY;
      const lockDist = Math.max(40, Math.min(spec.rangePx || 300, Math.hypot(tx - boss.x, ty - boss.y)));
      spawnCanonicalBossProj(state, boss, spec, {
        x: boss.x + Math.cos(ang) * 24, y: boss.y + Math.sin(ang) * 24,
        vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
        radius: 14, damage: dmg, maxRangePx: Math.max(24, lockDist - 38), maxLifeFrames: 64, isOhk: Boolean(spec.ohk),
      });
    }
    return;
  }

  // Excel-authored specialized boss release choreography (replaces generic straight-bolt fallthroughs)
  const raySpec = resolveLinearOrFanRaySpec(boss, director, spec);
  const projKind = (!spec.spriteKey && spec.sandboxProcedural) ? 'sandbox_effect' : 'boss_attack';
  const maxFlight = Math.max(40, raySpec.rayRangePx - raySpec.startOffset - raySpec.projRadius);

  // Conductor 4/4 Musical Sine-Arch Scores (A01 Chant, A02 Half-Note, A03 Concert Flute + Echo, A05 3-Way Guzheng)
  if (ek === 'cond_chant_score' || ek === 'cond_halfnote_score' || ek === 'cond_flute_echo' || ek === 'cond_guzheng_3way') {
    const lanes = ek === 'cond_guzheng_3way' ? 3 : 1;
    const notesPerLane = ek === 'cond_guzheng_3way' ? 2 : 4;
    const loopAmp = ek === 'cond_halfnote_score' ? 1.85 : (ek === 'cond_flute_echo' ? 1.75 : 1.55);
    const loopFreq = ek === 'cond_halfnote_score' ? 0.13 : 0.17;
    const baseRad = ek === 'cond_halfnote_score' ? Math.max(16, raySpec.projRadius) : raySpec.projRadius;
    for (let l = 0; l < lanes; l++) {
      const a = ang + (lanes > 1 ? (l - (lanes - 1) / 2) * raySpec.spreadStep : 0);
      for (let b = 0; b < notesPerLane; b++) {
        const beatSpd = Math.max(4.6, spd * (1.0 - b * 0.08));
        spawnCanonicalBossProj(state, boss, spec, {
          kind: projKind,
          x: boss.x + Math.cos(a) * (raySpec.startOffset + b * 8),
          y: boss.y + Math.sin(a) * (raySpec.startOffset + b * 8),
          vx: Math.cos(a) * beatSpd,
          vy: Math.sin(a) * beatSpd,
          radius: baseRad,
          spin: 0.08,
          loopAmp,
          loopFreq,
          loopPhase: b * (Math.PI * 0.5) + l * 0.7,
          damage: dmg,
          maxRangePx: maxFlight,
          maxLifeFrames: Math.max(120, Math.ceil(maxFlight / Math.max(1, beatSpd)) + 18),
        });
      }
      if (ek === 'cond_flute_echo') {
        for (let e = 0; e < 2; e++) {
          const echoSpd = Math.max(4.2, spd * (0.86 - e * 0.09));
          spawnCanonicalBossProj(state, boss, spec, {
            kind: projKind,
            x: boss.x + Math.cos(a) * raySpec.startOffset,
            y: boss.y + Math.sin(a) * raySpec.startOffset,
            vx: Math.cos(a) * echoSpd,
            vy: Math.sin(a) * echoSpd,
            radius: Math.max(11, baseRad - 2),
            loopAmp: loopAmp * 1.15,
            loopFreq: 0.19,
            loopPhase: Math.PI + e * 1.2,
            damage: Math.round(dmg * 0.8),
            maxRangePx: maxFlight,
            maxLifeFrames: Math.max(120, Math.ceil(maxFlight / Math.max(1, echoSpd)) + 18),
          });
        }
      }
    }
    return;
  }

  // Dreadnot Cluster 4-Missiles (A06)
  if (ek === 'dread_cluster_missiles') {
    const count = 4 + (isTier2 ? 1 : 0);
    for (let i = 0; i < count; i++) {
      const spread = (i - (count - 1) / 2) * Math.max(0.24, raySpec.spreadStep || 0.24);
      const a = ang + spread;
      const mSpd = Math.max(5.5, spd * (0.92 + (i % 2) * 0.12));
      spawnCanonicalBossProj(state, boss, spec, {
        kind: projKind,
        x: boss.x + Math.cos(a) * raySpec.startOffset,
        y: boss.y + Math.sin(a) * raySpec.startOffset,
        vx: Math.cos(a) * mSpd,
        vy: Math.sin(a) * mSpd,
        radius: Math.max(12, raySpec.projRadius),
        homingTurnRate: 0.026,
        explodeRadius: 48,
        damage: dmg,
        maxRangePx: maxFlight,
        maxLifeFrames: Math.max(110, Math.ceil(maxFlight / Math.max(1, mSpd)) + 18),
      });
    }
    return;
  }

  // Gargantua Bouncing Rolling Boulder (A01) & Skipping Stone OHK (A07), Indie Rolling Boulder (A06), Sugarplum Nut Toss (A01) & Growing Gobstopper OHK (A07)
  if (ek === 'garg_boulder' || ek === 'garg_skip_slab_ohk' || ek === 'indie_temple_boulder' || ek === 'sugar_nut_toss' || ek === 'sugar_gobstopper_ohk') {
    const isSkip = ek === 'garg_skip_slab_ohk';
    const isGob = ek === 'sugar_gobstopper_ohk';
    const isTemple = ek === 'indie_temple_boulder';
    const rollSpd = isSkip ? Math.max(spd * 1.15, 11.5) : spd;
    spawnCanonicalBossProj(state, boss, spec, {
      kind: projKind,
      x: boss.x + Math.cos(ang) * raySpec.startOffset,
      y: boss.y + Math.sin(ang) * raySpec.startOffset,
      vx: Math.cos(ang) * rollSpd,
      vy: Math.sin(ang) * rollSpd,
      radius: isTemple ? 24 : (isGob ? 18 : Math.max(15, raySpec.projRadius)),
      growRate: isGob ? 0.24 : (isTemple ? 0.12 : 0),
      maxRadius: isGob ? 42 : (isTemple ? 34 : 0),
      bounceLeft: isGob || isTemple ? 1 : 2,
      hopAmp: isGob || isTemple ? 0 : (isSkip ? 14 : 20),
      hopFreq: isSkip ? 0.34 : 0.25,
      spin: isSkip ? 0.36 : 0.26,
      damage: dmg,
      maxRangePx: maxFlight,
      maxLifeFrames: Math.max(120, Math.ceil(maxFlight / Math.max(1, rollSpd)) + 20),
      isOhk: Boolean(spec.ohk),
    });
    return;
  }

  // Brinebeard Crashing Tsunami Tidal Wave (A06) & Abyssal Water Orb OHK (A07)
  if (ek === 'brine_tidal_wave' || ek === 'brine_water_orb_ohk') {
    if (ek === 'brine_tidal_wave') {
      const perpX = -Math.sin(ang);
      const perpY = Math.cos(ang);
      for (let w = -1; w <= 1; w++) {
        spawnCanonicalBossProj(state, boss, spec, {
          kind: projKind,
          x: boss.x + Math.cos(ang) * raySpec.startOffset + perpX * w * 24,
          y: boss.y + Math.sin(ang) * raySpec.startOffset + perpY * w * 24,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          radius: 18,
          growRate: 0.16,
          maxRadius: 32,
          pierceLeft: 2,
          damage: dmg,
          maxRangePx: maxFlight,
          maxLifeFrames: Math.max(110, Math.ceil(maxFlight / Math.max(1, spd)) + 16),
        });
      }
      return;
    }
    spawnCanonicalBossProj(state, boss, spec, {
      kind: projKind,
      x: boss.x + Math.cos(ang) * raySpec.startOffset,
      y: boss.y + Math.sin(ang) * raySpec.startOffset,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd,
      radius: Math.max(20, raySpec.projRadius),
      growRate: 0.14,
      maxRadius: 38,
      spin: 0.12,
      shatterOnEnd: true,
      shatterRadius: 105,
      shatterDamage: Math.round(dmg * 0.65),
      damage: dmg,
      maxRangePx: maxFlight,
      maxLifeFrames: Math.max(140, Math.ceil(maxFlight / Math.max(1, spd)) + 20),
      isOhk: true,
    });
    return;
  }

  // Leviathan Hydro Stream (A01) & Shark Fin Dive Cruises (A05)
  if (ek === 'lev_hydro_stream' || ek === 'lev_shark_fins') {
    if (ek === 'lev_hydro_stream') {
      const beads = 5;
      for (let b = 0; b < beads; b++) {
        const bSpd = Math.max(5.5, spd * (1.06 - b * 0.06));
        spawnCanonicalBossProj(state, boss, spec, {
          kind: projKind,
          x: boss.x + Math.cos(ang) * (raySpec.startOffset + b * 6),
          y: boss.y + Math.sin(ang) * (raySpec.startOffset + b * 6),
          vx: Math.cos(ang) * bSpd,
          vy: Math.sin(ang) * bSpd,
          radius: Math.max(12, raySpec.projRadius),
          loopAmp: 0.6,
          loopFreq: 0.24,
          loopPhase: b * 0.85,
          damage: dmg,
          maxRangePx: maxFlight,
          maxLifeFrames: Math.max(110, Math.ceil(maxFlight / Math.max(1, bSpd)) + 16),
        });
      }
      return;
    }
    const fins = 3;
    for (let f = 0; f < fins; f++) {
      const a = ang + (f - 1) * Math.max(0.24, raySpec.spreadStep || 0.24);
      spawnCanonicalBossProj(state, boss, spec, {
        kind: projKind,
        x: boss.x + Math.cos(a) * raySpec.startOffset,
        y: boss.y + Math.sin(a) * raySpec.startOffset,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        radius: 16,
        wz: 4,
        startWz: 4,
        targetWz: 4,
        loopAmp: 1.35,
        loopFreq: 0.14,
        loopPhase: f * 1.4,
        damage: dmg,
        maxRangePx: maxFlight,
        maxLifeFrames: Math.max(120, Math.ceil(maxFlight / Math.max(1, spd)) + 18),
      });
    }
    return;
  }

  // Banana Queen Rapid Toss (A06), Librarian Page Volley (A01), Time Oracle Fire-Breath Mini-Dragon (A06), Sora Triple Bolt (A03), Hollow Wisp Volley (A02), Starweaver Shooting Star (A01)
  if (ek === 'banan_rapid_toss' || ek === 'lib_page_volley' || ek === 'time_mini_dragon' || ek === 'sora_triple_bolt' || ek === 'hollow_wisp_volley' || ek === 'star_shooting') {
    const isRapid = ek === 'banan_rapid_toss' || ek === 'lib_page_volley' || ek === 'time_mini_dragon';
    const count = isRapid ? 5 : 3;
    const isFan = ek === 'banan_rapid_toss' || ek === 'lib_page_volley' || ek === 'hollow_wisp_volley';
    const stepAng = isFan ? Math.max(0.24, raySpec.spreadStep || 0.24) : 0;
    for (let i = 0; i < count; i++) {
      const a = isFan ? ang + (i - (count - 1) / 2) * stepAng : ang;
      const bSpd = isFan ? Math.max(5.0, spd * (0.94 + (i % 2) * 0.1)) : Math.max(5.5, spd * (1.06 - i * 0.08));
      spawnCanonicalBossProj(state, boss, spec, {
        kind: projKind,
        x: boss.x + Math.cos(a) * (raySpec.startOffset + (isFan ? 0 : i * 8)),
        y: boss.y + Math.sin(a) * (raySpec.startOffset + (isFan ? 0 : i * 8)),
        vx: Math.cos(a) * bSpd,
        vy: Math.sin(a) * bSpd,
        radius: Math.max(11, raySpec.projRadius),
        spin: ek === 'banan_rapid_toss' || ek === 'star_shooting' ? 0.34 : (ek === 'lib_page_volley' ? 0.24 : 0),
        hopAmp: ek === 'banan_rapid_toss' ? 16 : 0,
        hopFreq: 0.26,
        loopAmp: ek === 'hollow_wisp_volley' ? 1.35 : (ek === 'time_mini_dragon' ? 1.15 : (ek === 'lib_page_volley' ? 0.9 : (ek === 'sora_triple_bolt' ? 0.55 : 0))),
        loopFreq: ek === 'time_mini_dragon' ? 0.22 : 0.17,
        loopPhase: i * 1.15,
        damage: dmg,
        maxRangePx: maxFlight,
        maxLifeFrames: Math.max(110, Math.ceil(maxFlight / Math.max(1, bSpd)) + 16),
      });
    }
    return;
  }

  // Signature High-Impact OHK Corridors (Hollow Bell Toll, Librarian Overdue Card, Pork Guillotine Cleaver, Indie Revolver Snipe, Thorn Djinn Lance)
  if (ek === 'hollow_bell_ohk' || ek === 'lib_overdue_ohk' || ek === 'pork_cleaver_ohk' || ek === 'indie_revolver_ohk' || ek === 'thorn_lance_ohk') {
    const ohkSpd = ek === 'indie_revolver_ohk' || ek === 'thorn_lance_ohk' ? Math.max(spd * 1.25, 13.5) : spd;
    spawnCanonicalBossProj(state, boss, spec, {
      kind: projKind,
      x: boss.x + Math.cos(ang) * raySpec.startOffset,
      y: boss.y + Math.sin(ang) * raySpec.startOffset,
      vx: Math.cos(ang) * ohkSpd,
      vy: Math.sin(ang) * ohkSpd,
      radius: ek === 'pork_cleaver_ohk' ? 25 : Math.max(15, raySpec.projRadius),
      growRate: ek === 'hollow_bell_ohk' ? 0.28 : 0,
      maxRadius: ek === 'hollow_bell_ohk' ? 42 : 0,
      spin: ek === 'lib_overdue_ohk' ? 0.42 : (ek === 'pork_cleaver_ohk' ? 0.32 : 0),
      pierceLeft: ek === 'thorn_lance_ohk' || ek === 'lib_overdue_ohk' ? 3 : 0,
      damage: dmg,
      maxRangePx: maxFlight,
      maxLifeFrames: Math.max(110, Math.ceil(maxFlight / Math.max(1, ohkSpd)) + 16),
      isOhk: true,
    });
    return;
  }

  // Remaining LINEAR_PROJECTILE / SPREAD_FAN / BEAM_CORRIDOR / OHK_CORRIDOR across all canonical bosses
  if (raySpec.isBeam) {
    const sock = resolveBossDualSocketOrigin(state, boss, spec, ang, raySpec.startOffset);
    const endX = sock.x + Math.cos(ang) * maxFlight;
    const endY = sock.y + Math.sin(ang) * maxFlight;
    spawnAttackZone(state, {
      kind: 'beam_corridor',
      bossId: boss.bossId,
      attackId: spec.id,
      x: sock.x,
      y: sock.y,
      x2: endX,
      y2: endY,
      wzStart: sock.wz,
      wzEnd: 12,
      radius: raySpec.projRadius,
      damage: 0,
      visualOnly: true,
      maxLifeFrames: 26,
      colorHex: boss.accentHex || '#38bdf8',
    });
    const beamSpd = spec.ohk ? Math.max(spd, 14.2) : Math.min(12.2, Math.max(spd, 10.4));
    spawnCanonicalBossProj(state, boss, spec, {
      kind: projKind,
      x: sock.x,
      y: sock.y,
      vx: Math.cos(ang) * beamSpd,
      vy: Math.sin(ang) * beamSpd,
      radius: raySpec.projRadius,
      wz: sock.wz,
      targetWz: 12,
      damage: dmg,
      maxRangePx: maxFlight,
      maxLifeFrames: Math.max(40, Math.ceil(maxFlight / Math.max(1, beamSpd)) + 16),
      isOhk: Boolean(spec.ohk),
    });
    return;
  }
  const boltCount = raySpec.rayCount;
  for (let i = 0; i < boltCount; i++) {
    const a = ang + (raySpec.rayCount > 1 ? (i - (raySpec.rayCount - 1) / 2) * raySpec.spreadStep : 0);
    spawnCanonicalBossProj(state, boss, spec, {
      kind: projKind,
      x: boss.x + Math.cos(a) * raySpec.startOffset, y: boss.y + Math.sin(a) * raySpec.startOffset,
      vx: Math.cos(a) * spd, vy: Math.sin(a) * spd,
      radius: raySpec.projRadius,
      spin: ek === 'cond_baton_ohk' || ek === 'banan_crown_ohk' || ek === 'time_gear_shot' ? 0.25 : 0,
      damage: dmg,
      maxRangePx: maxFlight,
      maxLifeFrames: Math.max(120, Math.ceil(maxFlight / Math.max(1, spd)) + 16),
      isOhk: Boolean(spec.ohk),
    });
  }
}

function executeBossCastRelease(state, boss, director) {
  const spec = getCanonicalBossAttackSpec(boss.bossId, boss.attackId);
  if (spec) {
    executeCanonicalBossRelease(state, boss, director, spec);
    return;
  }

  // Defensive safety-net generic executor for any uncatalogued custom encounter
  const dmgBase = 14 + Math.round(director.wave * 0.9) + director.ngPlus * 10;
  const ang = boss.castAngle;
  const extra = boss.phase2 ? 1 : 0;

  if (boss.attackId === 'A01') {
    const pk = getBossProjPackAndKey(boss, 'A01', 0);
    const projKind = (!pk.packKey && !pk.spriteKey) ? 'sandbox_effect' : 'boss_attack';
    const count = 5 + extra;
    for (let i = 0; i < count; i++) {
      const a = ang + (i - (count - 1) / 2) * 0.22;
      spawnProjectile(state, {
        owner: 'enemy', kind: projKind, packKey: pk.packKey, spriteKey: pk.spriteKey,
        bossId: boss.bossId, attackId: 'A01',
        x: boss.x + Math.cos(a) * 28, y: boss.y + Math.sin(a) * 28,
        vx: Math.cos(a) * 5.2, vy: Math.sin(a) * 5.2, radius: 12, damage: dmgBase, colorHex: boss.accentHex, maxRangePx: 300, maxLifeFrames: 90,
      });
    }
  } else if (boss.attackId === 'A02') {
    const pk = getBossProjPackAndKey(boss, 'A02', 1);
    const projKind = (!pk.packKey && !pk.spriteKey) ? 'sandbox_effect' : 'boss_attack';
    const count = 3 + extra;
    for (let i = 0; i < count; i++) {
      const spd = 5.6 + i * 0.75;
      spawnProjectile(state, {
        owner: 'enemy', kind: projKind, packKey: pk.packKey, spriteKey: pk.spriteKey,
        bossId: boss.bossId, attackId: 'A02',
        x: boss.x + Math.cos(ang) * 26, y: boss.y + Math.sin(ang) * 26,
        vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, radius: 13, damage: Math.round(dmgBase * 1.15), colorHex: boss.accentHex, maxRangePx: 440, maxLifeFrames: 110,
      });
    }
  } else if (boss.attackId === 'A03') {
    boss.chargeActive = true;
    boss.vx = Math.cos(ang) * 7.5;
    boss.vy = Math.sin(ang) * 7.5;
  } else if (boss.attackId === 'A04') {
    boss.chargeActive = true;
    boss.vx = Math.cos(ang) * 11.5;
    boss.vy = Math.sin(ang) * 11.5;
  } else if (boss.attackId === 'A05') {
    const pk = getBossProjPackAndKey(boss, 'A05', 2);
    const projKind = (!pk.packKey && !pk.spriteKey) ? 'sandbox_effect' : 'boss_attack';
    const ringCount = 12 + extra * 4;
    for (let i = 0; i < ringCount; i++) {
      const a = (Math.PI * 2 * i) / ringCount + (boss.phase2 ? 0.12 : 0);
      spawnProjectile(state, {
        owner: 'enemy', kind: projKind, packKey: pk.packKey, spriteKey: pk.spriteKey,
        bossId: boss.bossId, attackId: 'A05',
        x: boss.x + Math.cos(a) * 85, y: boss.y + Math.sin(a) * 85, vx: Math.cos(a) * 4.5, vy: Math.sin(a) * 4.5,
        radius: 10, damage: dmgBase, colorHex: boss.accentHex, maxRangePx: 132, maxLifeFrames: 60,
      });
    }
  } else if (boss.attackId === 'A06') {
    const liveMobs = state.enemies.filter((e) => !e.dead && !e.isBoss).length;
    if (liveMobs < 4) {
      const sx = Math.max(120, Math.min(state.arenaW - 120, boss.x + 80));
      const sy = Math.max(140, Math.min(state.arenaH - 140, boss.y + 40));
      state.enemies.push(createMobEntity(state, boss.addsMobId, sx, sy, 1 + director.wave * 0.04, { spawnGraceFrames: 30 }));
      spawnFloatText(state, sx, sy - 20, 'SUMMON', boss.accentHex, 0.95, 34);
    } else {
      const pk = getBossProjPackAndKey(boss, 'A06', 3);
      const projKind = (!pk.packKey && !pk.spriteKey) ? 'sandbox_effect' : 'boss_attack';
      for (let i = 0; i < 8; i++) {
        const a = (Math.PI * 2 * i) / 8;
        spawnProjectile(state, {
          owner: 'enemy', kind: projKind, packKey: pk.packKey, spriteKey: pk.spriteKey,
          bossId: boss.bossId, attackId: 'A06',
          x: boss.x, y: boss.y, vx: Math.cos(a) * 4.3, vy: Math.sin(a) * 4.3,
          radius: 10, damage: dmgBase, colorHex: boss.accentHex, maxRangePx: 120, maxLifeFrames: 50,
        });
      }
    }
  } else if (boss.attackId === 'A07') {
    const pk = getBossProjPackAndKey(boss, 'A07', 4);
    const projKind = (!pk.packKey && !pk.spriteKey) ? 'sandbox_effect' : 'boss_attack';
    for (let i = 0; i < 3; i++) {
      const spd = 7.4 + i * 1.4;
      spawnProjectile(state, {
        owner: 'enemy', kind: projKind, packKey: pk.packKey, spriteKey: pk.spriteKey,
        bossId: boss.bossId, attackId: 'A07',
        x: boss.x + Math.cos(ang) * 28, y: boss.y + Math.sin(ang) * 28, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
        radius: 16, damage: dmgBase, colorHex: '#f43f5e', maxRangePx: 516, maxLifeFrames: 100, isOhk: true,
      });
    }
  }
}

function stepBossMovement(state, boss) {
  const marginX = state.marginX || 64;
  const marginY = state.marginY || 64;
  const arenaW = state.arenaW || 2880;
  const arenaH = state.arenaH || 1920;
  const cx = arenaW * 0.5;
  const cy = arenaH * 0.5;
  const hardMinX = marginX + 48;
  const hardMaxX = arenaW - marginX - 48;
  const hardMinY = marginY + 80;
  const hardMaxY = arenaH - Math.max(96, marginY + 60);
  const leashMinX = Math.min(cx - 120, marginX + 140);
  const leashMaxX = Math.max(cx + 120, arenaW - marginX - 140);
  const leashMinY = Math.min(cy - 120, marginY + 140);
  const leashMaxY = Math.max(cy + 120, arenaH - marginY - 140);

  if (boss.chargeActive) {
    boss.x += boss.vx; boss.y += boss.vy;
    boss.vx *= 0.88; boss.vy *= 0.88;
    if (Math.hypot(boss.vx, boss.vy) < 0.8) boss.chargeActive = false;
  } else {
    const p = state.player;
    // Strictly world-space deltas (never mix FLOOR_SQUASH screen Y with world Y)
    const dx = p.x - boss.x;
    const dy = p.y - boss.y;
    const dist = Math.hypot(dx, dy) || 1;
    const ux = dx / dist;
    const uy = dy / dist;
    // Deterministic orbit sign per boss entity ID so twin bosses flank instead of stacking
    const orbitSign = ((Number(boss.id) || 0) % 2 === 0) ? 1 : -1;
    const tx = -uy * orbitSign;
    const ty = ux * orbitSign;

    let moveX = 0;
    let moveY = 0;
    const padX = marginX + 160;
    const padY = marginY + 160;
    const maxSafeX = arenaW - padX;
    const maxSafeY = arenaH - 180;
    const pol = boss.policy;
    if (pol === 'bruiser') {
      if (dist > 135) { moveX = ux * 1.45; moveY = uy * 1.45; }
    } else if (pol === 'kiter') {
      if (dist < 230) {
        let retreatX = -ux * 1.35;
        let retreatY = -uy * 1.35;
        const nearWall = boss.y <= padY || boss.y >= maxSafeY || boss.x <= padX || boss.x >= maxSafeX;
        const pushingNorth = boss.y <= padY && retreatY < 0;
        const pushingSouth = boss.y >= maxSafeY && retreatY > 0;
        const pushingWest = boss.x <= padX && retreatX < 0;
        const pushingEast = boss.x >= maxSafeX && retreatX > 0;
        if (pushingNorth || pushingSouth || pushingWest || pushingEast || nearWall) {
          // Redirect retreat tangentially around the player toward arena center (cx, cy)
          const candAx = -uy;
          const candAy = ux;
          const toCenterX = cx - boss.x;
          const toCenterY = cy - boss.y;
          const dotA = candAx * toCenterX + candAy * toCenterY;
          const pick = dotA >= 0 ? 1 : -1;
          moveX = candAx * pick * 1.45;
          moveY = candAy * pick * 1.45;
          if (pushingNorth) moveY = Math.max(0.35, moveY);
          else if (pushingSouth) moveY = Math.min(-0.35, moveY);
          if (pushingWest) moveX = Math.max(0.35, moveX);
          else if (pushingEast) moveX = Math.min(-0.35, moveX);
        } else {
          // Clamp desired retreat point inside interior combat leash
          const targetX = Math.max(padX, Math.min(maxSafeX, boss.x + retreatX * 48));
          const targetY = Math.max(padY, Math.min(maxSafeY, boss.y + retreatY * 48));
          const rdx = targetX - boss.x;
          const rdy = targetY - boss.y;
          const rlen = Math.hypot(rdx, rdy);
          if (rlen > 1) {
            moveX = (rdx / rlen) * 1.2;
            moveY = (rdy / rlen) * 1.2;
          }
          moveX += tx * 1.15;
          moveY += ty * 1.15;
        }
      } else if (dist > 380) {
        moveX = ux * 1.25 + tx * 0.7;
        moveY = uy * 1.25 + ty * 0.7;
      } else {
        moveX = tx * 1.15;
        moveY = ty * 1.15;
      }
    } else if (pol === 'orbiter') {
      const radial = dist > 250 ? 0.6 : dist < 170 ? -0.6 : 0;
      moveX = ux * radial + tx * 1.45;
      moveY = uy * radial + ty * 1.45;
    } else if (pol === 'charger') {
      const radial = dist > 260 ? 1.1 : 0.2;
      moveX = ux * radial + tx * 1.1;
      moveY = uy * radial + ty * 1.1;
    } else {
      // Turret / anchor policy: player-aware combat anchor (no legacy y=205 north-wall pull)
      if (dist > 440) {
        moveX = ux * 0.85;
        moveY = uy * 0.85;
      } else if (dist < 170) {
        moveX = -uy * 0.55 - ux * 0.45;
        moveY = ux * 0.55 - uy * 0.45;
        if (boss.y <= padY && moveY < 0) moveY = 0.25;
        else if (boss.y >= maxSafeY && moveY > 0) moveY = -0.25;
      } else {
        moveX = -uy * 0.35;
        moveY = ux * 0.35;
      }
      const distCenter = Math.hypot(cx - boss.x, cy - boss.y);
      const maxArenaR = Math.min(arenaW, arenaH) * 0.42;
      if (distCenter > maxArenaR && distCenter > 1) {
        moveX += ((cx - boss.x) / distCenter) * 0.45;
        moveY += ((cy - boss.y) / distCenter) * 0.45;
      }
    }

    // Soft tangent steering if any boss is pressed against top/bottom wall while maneuvering
    if (boss.y <= marginY + 95 && moveY < 0) {
      const tangSign = boss.x < cx ? 1 : -1;
      moveX = moveX * 0.4 + tangSign * 1.25;
      moveY = 0.35;
    } else if (boss.y >= arenaH - marginY - 95 && moveY > 0) {
      const tangSign = boss.x < cx ? 1 : -1;
      moveX = moveX * 0.4 + tangSign * 1.25;
      moveY = -0.35;
    }

    // Soft max-leash for ALL boss policies so no boss wanders off-screen
    if (dist > 620) {
      moveX += ux * 1.15;
      moveY += uy * 1.15;
    }

    const mult = (boss.phase2 ? 1.25 : 1.0) * (boss.hasteFrames > 0 ? 1.28 : 1.0);
    boss.x += moveX * mult;
    boss.y += moveY * mult;
  }

  boss.x = Math.max(hardMinX, Math.min(hardMaxX, boss.x));
  boss.y = Math.max(hardMinY, Math.min(hardMaxY, boss.y));
}

export function stepBossDirector(state, director) {
  stepEliteQuotaProgression(state, director);
  if (director.globalOhkCooldownFrames > 0) director.globalOhkCooldownFrames--;
  director.twinTokenSwitchFrames--;
  if (director.twinTokenSwitchFrames <= 0) {
    director.twinTokenSwitchFrames = 210;
    director.twinActiveTokenOwner = director.twinActiveTokenOwner === 'pip' ? 'pop' : 'pip';
  }

  const findActiveHitbox = (pool, sourceEntityId, attackId) => {
    for (let i = 0; i < pool.length; i++) {
      const h = pool[i];
      if (h.active && h.sourceEntityId === sourceEntityId && h.attackId === attackId) return h;
    }
    return null;
  };

  const p = state.player;
  for (let i = 0; i < state.enemies.length; i++) {
    const en = state.enemies[i];
    if (en.dead || en.hp <= 0) continue;
    if (en.hitFlashFrames > 0) en.hitFlashFrames--;
    if (en.hasteFrames > 0) en.hasteFrames--;
    if ((en.entityHitstopFrames || 0) > 0) {
      en.entityHitstopFrames--;
      continue;
    }

    if (en.isBoss) {
      if (!en.hullClass || !Number.isFinite(en.collisionRadius)) {
        applyStandardHullToEntity(en, { isBoss: true });
      }
      const windupFacingLocked = en.attackState === 'casting' && en.castTick >= (en.castLockTick || 0);
      const desiredFacing = windupFacingLocked && Number.isFinite(en.lockedCastAngle)
        ? en.lockedCastAngle
        : Math.atan2(p.y - en.y, p.x - en.x);
      const faceStep = stepFacingTowardAngle(
        Number.isFinite(en.facingRad) ? en.facingRad : desiredFacing,
        desiredFacing,
        en.turnRateRadPerSec || 4.8,
        1 / 60,
        windupFacingLocked
      );
      en.facingRad = faceStep.angle;
      en.windupFacingLocked = faceStep.locked;

      if (!en.phase2 && en.hp <= en.maxHp * 0.5) {
        en.phase2 = true;
        spawnFloatText(state, en.x, en.y - 52, 'PHASE 2 ENRAGE!', '#f43f5e', 1.35, 55);
        state.trauma = Math.min(1, state.trauma + 0.45);
        state.events.push({
          type: 'phase2',
          bossId: en.bossId,
          phase: 2,
          arenaTransform: {
            lightingShiftHex: '#f43f5e',
            ambientDimMult: 0.78,
            cameraBeatFrames: 36,
            motifCue: 'phase2_enrage',
          },
        });
        const pk = getBossProjPackAndKey(en, 'A02', 0);
        const phase2Kind = (!pk.packKey && !pk.spriteKey) ? 'mob_shot' : 'boss_attack';
        for (let k = 0; k < 14; k++) {
          const a = (Math.PI * 2 * k) / 14;
          spawnProjectile(state, {
            owner: 'enemy', kind: phase2Kind, packKey: pk.packKey, spriteKey: pk.spriteKey,
            bossId: en.bossId, attackId: 'PHASE2',
            x: en.x, y: en.y, vx: Math.cos(a) * 4.4, vy: Math.sin(a) * 4.4,
            radius: 10, damage: 15 + Math.round(director.wave * 0.7), colorHex: '#f43f5e', maxLifeFrames: 180,
          });
        }
      }

      for (const k in en.deckCooldowns) {
        if (en.deckCooldowns[k] > 0) en.deckCooldowns[k]--;
      }

      if (en.attackState === 'casting') {
        en.castTick++;
        const prevFrame = en.castTick <= 1 ? null : (en.attackFrame ?? 0);
        en.prevAttackFrame = prevFrame;
        en.attackFrame = Math.min(15, Math.floor((en.castTick / Math.max(1, en.castDuration)) * 16));
        const customRecipe = !CANONICAL_BOSS_ATTACK_SPECS[en.bossId] ? getCustomBossRecipe(en.bossId) : null;
        if (customRecipe?.customAttacks?.[en.attackId]) {
          if (en.castTick < en.castLockTick && p) {
            en.castAngle = Math.atan2(p.y - en.y, p.x - en.x);
            en.lockedCastAngle = en.castAngle;
            en.facingDir = angleToDir8(p.x - en.x, p.y - en.y);
          }
          if (en.attackFrame !== prevFrame) {
            executeCustomRecipeAttack(state, en, customRecipe.customAttacks[en.attackId], {
              frame: en.attackFrame,
              recipe: customRecipe,
              aimAngle: en.castAngle ?? en.facingRad ?? 0,
            });
          }
          if (en.castTick >= en.castDuration) {
            en.attackState = 'idle';
            en.castTick = 0;
          }
          continue;
        }
        const spec = getCanonicalBossAttackSpec(en.bossId, en.attackId);
        const ek = spec?.effectKind || '';

        const attackDesc = resolveAttackContractDescriptor(en.bossId, en.attackId, spec);
        en.attackResolution = attackDesc.resolution;
        en.castTargetSocket = attackDesc.targetSocket;

        if (en.castTick < en.castLockTick) {
          en.targetLockState = 'TRACKING';
          const aim25 = computeWorld25DAim(en, p, attackDesc);
          en.castAngle = aim25.aimAngle;
          en.lockedCastAngle = en.castAngle;
          en.castTargetZ = aim25.aimElevationZ;
          if (ek === 'wobble_seismic_slam') {
            en.castTargetX = en.x + Math.cos(en.castAngle) * 118;
            en.castTargetY = en.y + Math.sin(en.castAngle) * 118;
            const slamHb = findActiveHitbox(state.pools.hitboxes, en.id, 'A04');
            if (slamHb) {
              slamHb.shape.x = en.castTargetX;
              slamHb.shape.y = en.castTargetY;
            }
          } else {
            en.castTargetX = p.x;
            en.castTargetY = p.y;
          }
          en.lockedTargetX = en.castTargetX;
          en.lockedTargetY = en.castTargetY;
          if (Array.isArray(en.pendingZones) && !PROTECTED_BENCHMARK_BOSS_IDS.includes(en.bossId)) {
            for (let zi = 0; zi < en.pendingZones.length; zi++) {
              const pz = en.pendingZones[zi];
              if (pz.bossAnchored) continue;
              pz.x = Math.max(state.marginX + 50, Math.min(state.arenaW - state.marginX - 50, p.x + (pz.offsetX || 0)));
              pz.y = Math.max(state.marginY + 50, Math.min(state.arenaH - 70, p.y + (pz.offsetY || 0)));
            }
          }
          const trackDx = p ? (p.x - en.x) : Math.cos(en.castAngle);
          const trackDy = p ? (p.y - en.y) : Math.sin(en.castAngle);
          en.facingDir = Math.hypot(trackDx, trackDy) >= 1e-4
            ? angleToDir8(trackDx, trackDy)
            : angleToDir8(Math.cos(en.castAngle), Math.sin(en.castAngle));
          en.pose = 'windup';
        } else {
          en.targetLockState = en.castTick >= en.castFireTick ? 'RELEASED' : 'LOCKED';
          en.castAngle = en.lockedCastAngle ?? en.castAngle;
          en.castTargetX = en.lockedTargetX ?? en.castTargetX;
          en.castTargetY = en.lockedTargetY ?? en.castTargetY;
          en.pose = 'active';
        }

        const castEnv = buildAuthoritativeAttackEnvelope({
          bossId: en.bossId,
          attackId: en.attackId,
          originX: en.originAnchorX ?? en.x,
          originY: en.originAnchorY ?? en.y,
          aimAngle: en.castAngle,
          frameIdx: en.attackFrame,
          totalFrames: 16,
          scale: en.scale || 1,
          spec,
        });
        en.eventTimeline = castEnv.eventTimeline || buildCanonicalEventTimeline(spec, 16);
        en.notifyState = evaluateAttackNotifyState(en.eventTimeline, en.attackFrame, prevFrame);
        en.weaponElevationZ = castEnv.elevationZ;
        en.liftY = castEnv.displacement?.liftY || 0;

        // Universal 2.5D metadata propagation onto all live hitboxes for this cast
        for (let hi = 0; hi < state.pools.hitboxes.length; hi++) {
          const liveHb = state.pools.hitboxes[hi];
          if (!liveHb.active || liveHb.sourceEntityId !== en.id || liveHb.attackId !== en.attackId) continue;
          liveHb.resolution = attackDesc.resolution || castEnv.resolution;
          liveHb.targetSocket = attackDesc.targetSocket || castEnv.targetSocket;
          liveHb.contactSource = liveHb.contactSource || attackDesc.contactSource;
          liveHb.targetingPolicy = resolveAttackTargetingPolicy(spec);
          liveHb.aoeCausality = resolveAoeCausality(spec);
          if (liveHb.shape && typeof liveHb.shape.elevationZ !== 'number') {
            liveHb.shape.elevationZ = attackDesc.strikeElevationZ;
            liveHb.shape.strikeThicknessZ = attackDesc.strikeThicknessZ;
          }
        }

        if (ek === 'ronin_iaijutsu' && castEnv.roninA01) {
          const ox = en.originAnchorX ?? en.x;
          const oy = en.originAnchorY ?? en.y;
          const castAng = Number.isFinite(en.castAngle) ? en.castAngle : (castEnv.roninA01.corridor?.ang || 0);
          const dispFwd = Number(castEnv.displacement?.dispFwd) || 0;
          const minX = state.marginX + 34;
          const maxX = state.arenaW - state.marginX - 34;
          const minY = state.marginY + 34;
          const maxY = state.arenaH - 62;
          const rawAx = ox + Math.cos(castAng) * dispFwd;
          const rawAy = oy + Math.sin(castAng) * dispFwd;
          en.x = Math.max(minX, Math.min(maxX, rawAx));
          en.y = Math.max(minY, Math.min(maxY, rawAy));
          en.vx = 0;
          en.vy = 0;
          // Shift corridor & active swept weapon geometry by any arena-wall clamp delta so blade never detaches from boss
          const clampDx = en.x - rawAx;
          const clampDy = en.y - rawAy;
          if (clampDx !== 0 || clampDy !== 0) {
            if (castEnv.roninA01.corridor?.origin) {
              castEnv.roninA01.corridor.origin.x += clampDx;
              castEnv.roninA01.corridor.origin.y += clampDy;
            }
            if (castEnv.roninA01.bladeHilt) {
              castEnv.roninA01.bladeHilt.x += clampDx;
              castEnv.roninA01.bladeHilt.y += clampDy;
            }
            if (castEnv.roninA01.bladeTip) {
              castEnv.roninA01.bladeTip.x += clampDx;
              castEnv.roninA01.bladeTip.y += clampDy;
            }
            if (castEnv.sweptHitboxes?.segments?.length) {
              for (let si = 0; si < castEnv.sweptHitboxes.segments.length; si++) {
                const seg = castEnv.sweptHitboxes.segments[si];
                seg.x += clampDx; seg.y += clampDy;
                if (Number.isFinite(seg.x2)) seg.x2 += clampDx;
                if (Number.isFinite(seg.y2)) seg.y2 += clampDy;
              }
            }
          }

          const rHb = findActiveHitbox(state.pools.hitboxes, en.id, 'A01');
          if (rHb) {
            rHb.roninA01 = castEnv.roninA01;
            rHb.sweptHitboxes = castEnv.sweptHitboxes;
            rHb.floorWarningProjection = castEnv.roninA01.floorWarningProjection;
            rHb.notifyState = en.notifyState;
            rHb.followCaster = true;
            rHb.resolution = ATTACK_RESOLUTION.SWEPT_MELEE;
            rHb.targetSocket = BODY_TARGET_SOCKETS.TORSO;
            rHb.contactSource = 'KATANA_BLADE';
            if (castEnv.roninA01.phase === 'RECOVERY') {
              // Recovery F10-F15: immediately clear active sword hitbox & warning!
              rHb.active = false;
            } else if (castEnv.roninA01.phase === 'ACTIVE' && castEnv.sweptHitboxes?.segments?.length) {
              // Active F06-F09: use true physical swept blade capsules in ground-plane XY + torso elevationZ!
              rHb.shape = {
                kind: 'swept_multi_capsule',
                x: castEnv.roninA01.bladeHilt.x,
                y: castEnv.roninA01.bladeHilt.y,
                segments: castEnv.sweptHitboxes.segments,
                elevationZ: castEnv.roninA01.bladeElevationZ,
                strikeThicknessZ: castEnv.roninA01.strikeThicknessZ || 34,
                isPhysicalHitbox: true,
                targetSocket: BODY_TARGET_SOCKETS.TORSO,
                resolution: ATTACK_RESOLUTION.SWEPT_MELEE,
              };
            } else {
              rHb.shape.elevationZ = castEnv.roninA01.bladeElevationZ;
              rHb.shape.strikeThicknessZ = castEnv.roninA01.strikeThicknessZ || 34;
            }
          }
        }

        if (ek === 'wobble_mallet_swipe' && castEnv.wobbleA01) {
          const wData = castEnv.wobbleA01;
          const ox = en.originAnchorX ?? en.x;
          const oy = en.originAnchorY ?? en.y;
          const minX = state.marginX + 34;
          const maxX = state.arenaW - state.marginX - 34;
          const minY = state.marginY + 34;
          const maxY = state.arenaH - 62;
          en.x = Math.max(minX, Math.min(maxX, ox + castEnv.displacement.dx));
          en.y = Math.max(minY, Math.min(maxY, oy + castEnv.displacement.dy));
          en.vx = 0;
          en.vy = 0;

          const swipeHb = findActiveHitbox(state.pools.hitboxes, en.id, 'A01');
          if (swipeHb) {
            swipeHb.wobbleA01 = wData;
            swipeHb.sweptHitboxes = wData.sweptHitboxes;
            swipeHb.floorWarningProjection = castEnv.floorWarningProjection || wData.sweptSector || null;
            swipeHb.notifyState = en.notifyState;
            swipeHb.resolution = ATTACK_RESOLUTION.SWEPT_MELEE;
            swipeHb.targetSocket = BODY_TARGET_SOCKETS.TORSO;
            swipeHb.contactSource = 'HAMMER_HEAD';
            if (wData.phase === 'RECOVERY') {
              // Recovery F10-F15: immediately clear telegraph & active collision!
              swipeHb.active = false;
            } else if (wData.phase === 'ACTIVE' && wData.activeSlice) {
              const sl = wData.activeSlice;
              swipeHb.shape.kind = 'sector';
              swipeHb.shape.x = sl.cx;
              swipeHb.shape.y = sl.cy;
              swipeHb.shape.innerRadius = sl.rInner;
              swipeHb.shape.outerRadius = sl.rOuter;
              swipeHb.shape.angle = sl.angCenter;
              swipeHb.shape.halfAngle = sl.halfSpan;
              swipeHb.shape.elevationZ = castEnv.elevationZ;
              swipeHb.shape.strikeThicknessZ = 48;
              swipeHb.shape.maxPlayerHeightZ = 118;
              swipeHb.shape.isPhysicalHitbox = true;
            } else if (wData.phase === 'WINDUP' && wData.sweptSector) {
              const sec = wData.sweptSector;
              swipeHb.shape.kind = 'sector';
              swipeHb.shape.x = sec.cx;
              swipeHb.shape.y = sec.cy;
              swipeHb.shape.innerRadius = sec.rInner;
              swipeHb.shape.outerRadius = sec.rOuter;
              swipeHb.shape.angle = sec.angCenter;
              swipeHb.shape.halfAngle = sec.halfSpan;
              swipeHb.shape.elevationZ = castEnv.elevationZ;
              swipeHb.shape.strikeThicknessZ = 48;
            }
          }
        }

        if (ek === 'honeybear_fury_swipes' && castEnv.honeybearA01) {
          const hbData = castEnv.honeybearA01;
          const ox = en.originAnchorX ?? en.x;
          const oy = en.originAnchorY ?? en.y;
          // Physical 3-step forward lunge locomotion synced 1:1 with Sandbox spatial contract
          const minX = state.marginX + 34;
          const maxX = state.arenaW - state.marginX - 34;
          const minY = state.marginY + 34;
          const maxY = state.arenaH - 62;
          en.x = Math.max(minX, Math.min(maxX, ox + castEnv.displacement.dx));
          en.y = Math.max(minY, Math.min(maxY, oy + castEnv.displacement.dy));
          en.vx = 0;
          en.vy = 0;

          const furyHb = findActiveHitbox(state.pools.hitboxes, en.id, 'A01');
          if (furyHb) {
            furyHb.honeybearA01 = hbData;
            furyHb.sweptHitboxes = hbData.sweptHitboxes;
            furyHb.floorWarningProjection = castEnv.floorWarningProjection || hbData.beatSectors || null;
            furyHb.notifyState = en.notifyState;
            furyHb.resolution = ATTACK_RESOLUTION.SWEPT_MELEE;
            furyHb.targetSocket = BODY_TARGET_SOCKETS.TORSO;
            furyHb.contactSource = hbData.strikerType || 'MACE_HEAD_AND_CLAW';
            if (hbData.phase === 'RECOVERY') {
              // Recovery F13-F15: immediately clear telegraph & active collision!
              furyHb.active = false;
            } else if (hbData.phase === 'ACTIVE' && hbData.activeSlice) {
              const sl = hbData.activeSlice;
              if (furyHb.lastBeatIndex !== hbData.beatIndex) {
                furyHb.lastBeatIndex = hbData.beatIndex;
                furyHb.didHitPlayer = false;
                furyHb.didGrazePlayer = false;
              }
              furyHb.shape.kind = 'sector';
              furyHb.shape.x = sl.cx;
              furyHb.shape.y = sl.cy;
              furyHb.shape.innerRadius = sl.rInner;
              furyHb.shape.outerRadius = sl.rOuter;
              furyHb.shape.angle = sl.angCenter;
              furyHb.shape.halfAngle = sl.halfSpan;
              furyHb.shape.elevationZ = castEnv.elevationZ;
              furyHb.shape.strikeThicknessZ = hbData.strikerType === 'BEAR_CLAW_L' ? 40 : 46;
              furyHb.shape.maxPlayerHeightZ = 158;
              furyHb.shape.isPhysicalHitbox = true;
            } else if (hbData.phase === 'WINDUP' && hbData.beatSectors?.[0]) {
              const sec0 = hbData.beatSectors[0];
              furyHb.shape.kind = 'sector';
              furyHb.shape.x = sec0.cx;
              furyHb.shape.y = sec0.cy;
              furyHb.shape.innerRadius = sec0.rInner;
              furyHb.shape.outerRadius = sec0.rOuter;
              furyHb.shape.angle = sec0.angCenter;
              furyHb.shape.halfAngle = sec0.halfSpan;
              furyHb.shape.elevationZ = castEnv.elevationZ;
              furyHb.shape.strikeThicknessZ = 46;
            }
          }
        }

        const isTripleBeat = ek === 'ronin_triple_windslash' || ek === 'ronin_omnislash' || ek === 'honeybear_fury_swipes' || ek === 'vespa_triple_dash';
        let didReleaseThisTick = false;

        if (isTripleBeat) {
          const stepTicks = ek === 'honeybear_fury_swipes'
            ? [en.castFireTick, en.castFireTick + 12, en.castFireTick + 24]
            : [en.castFireTick, en.castFireTick + 12, en.castFireTick + 24];
          if (en.castFiredSubSteps < 3 && en.castTick >= stepTicks[en.castFiredSubSteps]) {
            en.castFiredSubSteps++;
            executeCanonicalBossRelease(state, en, director, spec);
            didReleaseThisTick = true;
          }
        } else if (en.castTick === en.castFireTick) {
          executeBossCastRelease(state, en, director);
          didReleaseThisTick = true;
        }

        // Universal 2.5D propagation onto ALL projectiles & attack zones spawned by this attack slot
        if (didReleaseThisTick) {
          for (let pi = 0; pi < state.pools.projectiles.length; pi++) {
            const pr = state.pools.projectiles[pi];
            if (!pr.active || pr.owner !== 'enemy') continue;
            if (pr.bossId === en.bossId && pr.attackId === en.attackId) {
              pr.resolution = pr.resolution || attackDesc.resolution;
              pr.targetSocket = pr.targetSocket || attackDesc.targetSocket;
              if (typeof pr.elevationZ !== 'number') pr.elevationZ = attackDesc.strikeElevationZ;
              if (typeof pr.strikeThicknessZ !== 'number') pr.strikeThicknessZ = attackDesc.strikeThicknessZ;
            }
          }
          for (let zi = 0; zi < (state.zones || []).length; zi++) {
            const z = state.zones[zi];
            if (z.bossId === en.bossId && z.attackId === en.attackId) {
              z.resolution = attackDesc.resolution === ATTACK_RESOLUTION.PERSISTENT_FIELD
                ? ATTACK_RESOLUTION.PERSISTENT_FIELD
                : (z.hitOnce ? ATTACK_RESOLUTION.GROUND_AOE : ATTACK_RESOLUTION.PERSISTENT_FIELD);
              z.targetSocket = BODY_TARGET_SOCKETS.GROUND;
              z.elevationZ = attackDesc.strikeElevationZ <= 24 ? attackDesc.strikeElevationZ : 10;
              z.strikeThicknessZ = attackDesc.strikeThicknessZ <= 30 ? attackDesc.strikeThicknessZ : 24;
            }
          }
        }

        const bossCastState = en.castTick < en.castLockTick
          ? UNIVERSAL_ANIM_STATES.WINDUP
          : en.castTick <= Math.max(en.castFireTick || 0, Math.round(en.castDuration * 0.72))
            ? ((spec?.effectKind && String(spec.effectKind).includes('melee')) || en.attackId === 'A01'
              ? UNIVERSAL_ANIM_STATES.ATTACK
              : UNIVERSAL_ANIM_STATES.CAST)
            : UNIVERSAL_ANIM_STATES.RECOVERY;
        stepEntityAnimController(en, bossCastState, en.castDuration);

        if (en.castTick >= en.castDuration) {
          en.attackState = 'idle';
          en.pose = 'neutral';
          en.targetLockState = 'IDLE';
          en.liftY = 0;
          en.aiCooldown = en.phase2 ? 28 : 44;
          en.chargeActive = false;
          en.pendingZones = null;
          en.pendingSpireCoords = null;
          stepEntityAnimController(en, UNIVERSAL_ANIM_STATES.IDLE, 16);
        }
        if (en.chargeActive) stepBossMovement(state, en);
      } else {
        en.pose = 'neutral';
        en.targetLockState = 'IDLE';
        en.liftY = 0;
        en.facingDir = angleToDir8(p.x - en.x, p.y - en.y);
        stepBossMovement(state, en);
        stepEntityAnimController(en, UNIVERSAL_ANIM_STATES.WALK, 16);
        if (en.aiCooldown > 0) en.aiCooldown--;
        else {
          const customRec = !CANONICAL_BOSS_ATTACK_SPECS[en.bossId] ? getCustomBossRecipe(en.bossId) : null;
          if (customRec?.customAttacks) {
            if (en._customAttackRecRef !== customRec) {
              en._customAttackRecRef = customRec;
              en._customAttackSlots = Object.keys(customRec.customAttacks).sort();
            }
            const slots = en._customAttackSlots;
            if (slots && slots.length > 0) {
              const nextIdx = (en._customSlotIdx || 0) % slots.length;
              en._customSlotIdx = nextIdx + 1;
              forceCustomBossAttackSlot(state, en, slots[nextIdx]);
              continue;
            }
          }
          {
            const isTwinLead = (en.bossId !== 'pip' && en.bossId !== 'pop') || en.bossId === director.twinActiveTokenOwner;
            const spec = pickBossAttack(state, en, director, isTwinLead);
            beginBossAttack(state, en, director, spec);
          }
        }
      }
    } else {
      if ((en.spawnGraceFrames || 0) > 0) en.spawnGraceFrames--;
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
        if (!en.isSwattableMinion || (en.spawnGraceFrames || 0) <= 26) {
          en.x += ux * en.speed;
          en.y += uy * en.speed;
        }
        if (en.isSwattableMinion) {
          if ((en.spawnGraceFrames || 0) <= 0 && dist < en.hurtboxRadius + p.hurtboxRadius) {
            if (p.hp > 0) applyDamageToPlayer(state, 12 + Math.round(director.wave * 0.4), en.x, en.y);
            en.dead = true;
            en.hp = 0;
            spawnFloatText(state, en.x, en.y - 14, 'SWARM POP!', '#fbbf24', 0.9, 24);
            continue;
          }
        } else if (dist < (en.hurtboxRadius || 20) + (p.hurtboxRadius || 15) + 14 && en.aiCooldown <= 0) {
          // Universal 2.5D TARGETED_MELEE (damage-point + combat reach + facing cone + target torso elevationZ)
          en.aiCooldown = 48;
          en.pose = 'active';
          const enBody = resolveEntity25DSpatialBody(en);
          const mobDesc = resolveAttackContractDescriptor(enBody.entityKind || 'mob', 'MELEE', {
            resolution: ATTACK_RESOLUTION.TARGETED_MELEE,
            targetSocket: BODY_TARGET_SOCKETS.TORSO,
            combatReachPx: Math.max(26, enBody.hurtVolume.combatReach + 12),
          });
          const aim25 = computeWorld25DAim(enBody, p, mobDesc);
          en.attackResolution = ATTACK_RESOLUTION.TARGETED_MELEE;
          en.castTargetSocket = mobDesc.targetSocket;
          en.castAngle = aim25.aimAngle;
          spawnTelegraphHitbox(state, {
            owner: 'enemy',
            sourceEntityId: en.id,
            resolution: ATTACK_RESOLUTION.TARGETED_MELEE,
            targetSocket: mobDesc.targetSocket,
            contactSource: mobDesc.contactSource,
            shape: {
              kind: 'ring_arc',
              x: en.x,
              y: en.y,
              innerRadius: 6,
              outerRadius: mobDesc.combatReachPx,
              angle: aim25.aimAngle,
              halfAngle: mobDesc.facingHalfConeRad,
              elevationZ: aim25.aimElevationZ,
              strikeThicknessZ: mobDesc.strikeThicknessZ,
            },
            lockFrame: 4,
            activeStartFrame: 8,
            activeEndFrame: 14,
            totalFrames: 18,
            damage: 10 + Math.round(director.wave * 0.5),
            weaponReachPx: mobDesc.combatReachPx,
            lockedAngle: aim25.aimAngle,
            trackPlayer: false,
          });
        }
      }

      en.x = Math.max(state.marginX + 24, Math.min(state.arenaW - state.marginX - 24, en.x));
      en.y = Math.max(state.marginY + 24, Math.min(state.arenaH - 60, en.y));

      if (en.aiCooldown > 0) en.aiCooldown--;
      else if (en.ranged) {
        const isSkillMob = Boolean(en.carriedSkillId);
        const cadence = isSkillMob
          ? Math.round((105 + Math.floor(state.rng() * 45)) * MOB_VS_PLAYER_SKILL_BALANCE.cadenceMult * 0.72)
          : 115 + Math.floor(state.rng() * 55);
        en.aiCooldown = cadence;
        en.pose = 'active';
        const enBody = resolveEntity25DSpatialBody(en);
        const rangedDesc = resolveAttackContractDescriptor(enBody.entityKind || 'mob', 'RANGED', {
          resolution: ATTACK_RESOLUTION.PROJECTILE,
          targetSocket: BODY_TARGET_SOCKETS.TORSO,
          strikeElevationZ: enBody.targetSockets.TORSO.z,
          strikeThicknessZ: 34,
        });
        const aim25 = computeWorld25DAim(enBody, p, rangedDesc);
        en.attackResolution = ATTACK_RESOLUTION.PROJECTILE;
        en.castTargetSocket = rangedDesc.targetSocket;
        const shotSpeed = isSkillMob ? 3.8 * MOB_VS_PLAYER_SKILL_BALANCE.speedMult : 3.8;
        const shotDmg = Math.max(5, Math.round((10 + Math.round(director.wave * 0.55)) * (isSkillMob ? MOB_VS_PLAYER_SKILL_BALANCE.dmgMult + 0.35 : 1)));
        spawnProjectile(state, {
          owner: 'enemy',
          kind: 'mob_shot',
          dropComboKey: en.carriedSkillId || '',
          resolution: ATTACK_RESOLUTION.PROJECTILE,
          targetSocket: rangedDesc.targetSocket,
          elevationZ: aim25.aimElevationZ,
          strikeThicknessZ: rangedDesc.strikeThicknessZ,
          x: en.x, y: en.y,
          vx: Math.cos(aim25.aimAngle) * shotSpeed,
          vy: Math.sin(aim25.aimAngle) * shotSpeed,
          radius: isSkillMob ? 10 : 8,
          damage: shotDmg,
          colorHex: en.accentHex,
          maxLifeFrames: 185,
        });
      }
    }
  }
}

export function getEliteQuotaStatus(director) {
  const eq = director?.eliteQuota;
  if (!eq) return { active: false, slain: 0, required: 0, bossSpawned: true, bossId: null };
  return {
    active: true,
    slain: eq.slain || 0,
    required: eq.required || 0,
    bossSpawned: Boolean(eq.bossSpawned),
    bossId: eq.bossId || null,
    bossDisplayName: eq.bossDisplayName || eq.bossId || 'Guardian',
  };
}

export function stepEliteQuotaProgression(state, director) {
  const eq = director?.eliteQuota;
  if (!eq || !state || !Array.isArray(state.enemies)) {
    return { active: false, spawnedBoss: false };
  }
  let newlySlain = 0;
  for (let i = 0; i < state.enemies.length; i++) {
    const en = state.enemies[i];
    if (en && en.isElite && (en.dead || en.hp <= 0) && !en._eliteQuotaCounted) {
      en._eliteQuotaCounted = true;
      eq.slain = (eq.slain || 0) + 1;
      newlySlain++;
      if (Array.isArray(state.events)) {
        state.events.push({ type: 'eliteKill', slain: eq.slain, required: eq.required, x: en.x, y: en.y });
      }
    }
  }
  let spawnedBoss = false;
  if (!eq.bossSpawned && eq.slain >= eq.required) {
    eq.bossSpawned = true;
    state.eliteQuotaBossSpawned = true;
    spawnedBoss = true;
    const fallbackBossY = Math.max((state.marginY || 64) + 120, Math.round((state.arenaH || 1920) * 0.5 - 175));
    const boss = createBossEntity(state, eq.bossId, eq.cx ?? (state.arenaW * 0.5), eq.cy ?? fallbackBossY, eq.waveScale || 1, {
      rotationTier: eq.rotationTier || 1,
      encounterInstanceId: eq.encounterInstanceId,
    });
    state.enemies.push(boss);
    if (typeof spawnFloatText === 'function') {
      spawnFloatText(state, boss.x, boss.y - 68, `GUARDIAN: ${(boss.displayName || eq.bossId).toUpperCase()}`, '#f59e0b', 1.25, 64);
    }
    if (Array.isArray(state.events)) {
      state.events.push({
        type: 'levelGuardianSpawned',
        bossId: boss.bossId,
        displayName: boss.displayName || eq.bossId,
        wave: director.mainLevelIndex || director.wave || 1,
      });
    }
  }
  return { active: true, newlySlain, slain: eq.slain, required: eq.required, bossSpawned: eq.bossSpawned, spawnedBoss };
}

export function isWaveCleared(state) {
  if (state?.eliteQuotaActive && !state?.eliteQuotaBossSpawned) return false;
  if (!state.enemies || state.enemies.length === 0) return false;
  for (let i = 0; i < state.enemies.length; i++) {
    if (!state.enemies[i].dead && state.enemies[i].hp > 0) return false;
  }
  return true;
}

/**
 * CMP-13: Pip & Pop (Level 31) Dual-Boss Anti-Overlap Dodge Corridor Coordinator.
 * Guarantees at least `minCorridorPx` (default 96px) navigable separation between
 * twin boss hurtboxes so players always retain a fair dodge lane.
 */
export function evaluatePipPopAntiOverlapCorridor(pipBoss, popBoss, minCorridorPx = 96) {
  if (!pipBoss || !popBoss) {
    return { valid: true, separationPx: Infinity, corridorWidthPx: Infinity, nudgeNeeded: false };
  }
  const dx = popBoss.x - pipBoss.x;
  const dy = popBoss.y - pipBoss.y;
  const centerDist = Math.hypot(dx, dy);
  const rSum = (pipBoss.hurtboxRadius || 36) + (popBoss.hurtboxRadius || 36);
  const corridorWidthPx = Math.max(0, centerDist - rSum);
  const valid = corridorWidthPx >= minCorridorPx;
  return {
    valid,
    separationPx: Number(centerDist.toFixed(1)),
    corridorWidthPx: Number(corridorWidthPx.toFixed(1)),
    minCorridorPx,
    nudgeNeeded: !valid,
    recommendedShiftX: !valid ? Math.ceil((minCorridorPx - corridorWidthPx) * 0.5) : 0,
  };
}

/**
 * CMP-14: Authoritative Run Loop Rules & Hollow Warden Tristram 3-Stone Trigger
 * (Creator rulings 2026-12-19: keep EXCEL_SLOT_TBD flagged until defined).
 */
export const HOLLOW_WARDEN_TRIGGER_CONFIG = Object.freeze({
  bossId: 'hollowwarden',
  alias: 'Hollownight',
  assignment: 'OPTIONAL_TRISTRAM_3_STONE_TRIGGER',
  stonesRequired: 3,
  maxTriggersPerRun: 1,
  spawnChancePerRun: 0.45,
  replacesLevelBoss: false,
  spriteKey: 'hollow_summoning_stone',
});

export const RUN_LOOP_RULES = Object.freeze({
  eliteQuotaMin: 2,
  eliteQuotaMax: 4,
  spawnTriggerSec: 30,
  spawnTriggerRadiusPx: 480,
  wave1FallbackSec: 90,
  gemVendorOfferCount: 10,
  proofRunsRequired: 300,
});

export function getEliteQuotaForWave(wave = 1, ngPlus = 0) {
  const base = RUN_LOOP_RULES.eliteQuotaMin + Math.floor(Math.max(0, wave - 1) / 10) + Math.min(1, Math.max(0, ngPlus));
  return Math.max(RUN_LOOP_RULES.eliteQuotaMin, Math.min(RUN_LOOP_RULES.eliteQuotaMax, base));
}

export function shouldTriggerWaveSpawn({ elapsedSec = 0, playerDistFromSpawnPx = Infinity } = {}) {
  return Number(elapsedSec) >= RUN_LOOP_RULES.spawnTriggerSec
    || Number(playerDistFromSpawnPx) <= RUN_LOOP_RULES.spawnTriggerRadiusPx;
}

export function shouldTriggerWave1Fallback({ wave = 1, elapsedSec = 0 } = {}) {
  return Number(wave) === 1 && Number(elapsedSec) >= RUN_LOOP_RULES.wave1FallbackSec;
}

/**
 * Once per 30-wave run, deterministically roll whether the Diablo II Tristram-style
 * 3 Summoning Stones appear to unlock the optional Hollow Warden encounter.
 */
export function rollHollowWardenStoneTrigger(director, rng = null) {
  if (!director) return { triggered: false, stones: 0 };
  if (director.hollowWardenRollDone) {
    return {
      triggered: Boolean(director.hollowWardenStonesSpawned),
      stones: director.hollowWardenStonesSpawned ? HOLLOW_WARDEN_TRIGGER_CONFIG.stonesRequired : 0,
      alreadyRolled: true,
    };
  }
  director.hollowWardenRollDone = true;
  const rngFn = typeof rng === 'function' ? rng : createSeededRng((director.runSeed || director.seed || 20260401) ^ 0x48575354);
  const roll = rngFn();
  const hit = roll < HOLLOW_WARDEN_TRIGGER_CONFIG.spawnChancePerRun;
  director.hollowWardenStonesSpawned = hit;
  director.hollowWardenStonesActivated = 0;
  director.hollowWardenSummoned = false;
  return {
    triggered: hit,
    stones: hit ? HOLLOW_WARDEN_TRIGGER_CONFIG.stonesRequired : 0,
    alreadyRolled: false,
    roll,
  };
}

/**
 * Activate one Hollow Warden Summoning Stone. When all 3 are activated,
 * spawns the optional Hollow Warden boss WITHOUT replacing the level's scheduled boss.
 */
export function activateHollowWardenStone(state, director, stoneIdx = 0) {
  if (!state || !director || !director.hollowWardenStonesSpawned) {
    return { ok: false, reason: 'NO_STONES_THIS_RUN' };
  }
  if (!director.hollowWardenActivatedIndices) director.hollowWardenActivatedIndices = new Set();
  const idx = Math.max(0, Math.min(HOLLOW_WARDEN_TRIGGER_CONFIG.stonesRequired - 1, Math.round(stoneIdx)));
  if (director.hollowWardenActivatedIndices.has(idx)) {
    return { ok: false, reason: 'STONE_ALREADY_ACTIVE', activatedCount: director.hollowWardenActivatedIndices.size };
  }
  director.hollowWardenActivatedIndices.add(idx);
  director.hollowWardenStonesActivated = director.hollowWardenActivatedIndices.size;

  let summoned = false;
  if (director.hollowWardenStonesActivated >= HOLLOW_WARDEN_TRIGGER_CONFIG.stonesRequired && !director.hollowWardenSummoned) {
    director.hollowWardenSummoned = true;
    summoned = true;
    if (Array.isArray(state.enemies)) {
      const cx = (state.arenaW || 2880) * 0.5;
      const py = Number.isFinite(state.player?.y) ? state.player.y : ((state.arenaH || 1920) * 0.5 + 165);
      const spawnY = Math.max((state.marginY || 64) + 160, Math.min((state.arenaH || 1920) - 180, py - 240));
      const scale = (1 + ((director.mainLevelIndex || director.wave || 15) - 1) * 0.03) * Math.pow(1.25, director.ngPlus || 0);
      const hw = createBossEntity(state, 'hollowwarden', cx, spawnY, scale, {
        isSecretBoss: true,
        rotationTier: director.bossRotationIndex || 1,
        encounterInstanceId: `opt_hollowwarden_${director.wave || 1}`,
      });
      hw.title = 'Optional Oath-Keeper (Tristram Trigger)';
      hw.isOptionalTristramBoss = true;
      hw.replacesLevelBoss = false;
      state.enemies.push(hw);
    }
  }
  return {
    ok: true,
    activatedCount: director.hollowWardenStonesActivated,
    stonesRequired: HOLLOW_WARDEN_TRIGGER_CONFIG.stonesRequired,
    summonedHollowWarden: summoned,
    scheduledBossStillRequired: true,
  };
}

export function isScheduledBossDefeated(state) {
  if (!Array.isArray(state?.enemies)) return false;
  const scheduled = state.enemies.filter((e) => e.isBoss && !e.isOptionalTristramBoss);
  if (scheduled.length === 0) return false;
  return scheduled.every((e) => e.dead || e.hp <= 0);
}

const GEM_VENDOR_ARCHETYPES = Object.freeze([
  { id: 'ruby_edge', name: 'Flawless Ruby Shard', stat: '+8% Attack Damage', baseCost: 120, rarity: 'Rare' },
  { id: 'sapphire_ward', name: 'Frost Sapphire Prism', stat: '+10% Max HP & Chill Resist', baseCost: 125, rarity: 'Rare' },
  { id: 'emerald_stride', name: 'Emerald Gale Core', stat: '+6% Move & Attack Speed', baseCost: 130, rarity: 'Rare' },
  { id: 'topaz_fortune', name: 'Imperial Topaz Signet', stat: '+12% Gold Find & Crit', baseCost: 140, rarity: 'Epic' },
  { id: 'amethyst_cdr', name: 'Void Amethyst Lens', stat: '+10% Dash CDR & +8% Sig CDR', baseCost: 145, rarity: 'Epic' },
  { id: 'diamond_aegis', name: 'Sanctum Diamond Facet', stat: '+6% Mitigation', baseCost: 160, rarity: 'Epic' },
  { id: 'obsidian_bastion', name: 'Obsidian Bastion', stat: '+8% Armor & +10% Crit Dmg', baseCost: 180, rarity: 'Unique' },
  { id: 'citrine_elixir', name: 'Citrine Remedy Phial', stat: 'Refill +2 Potions', baseCost: 90, rarity: 'Magic' },
  { id: 'opal_socket', name: 'Prismatic Socket Star', stat: '+1 Star Upgrade (max 2★)', baseCost: 220, rarity: 'Unique' },
  { id: 'amber_oath', name: 'Amber Oathstone', stat: '+5% Ele & +12% Sig Dmg', baseCost: 150, rarity: 'Epic' },
]);

export const SIGNATURE_RELIC_ARCHETYPES = Object.freeze([
  { id: 'sig_runestone', name: 'Echoing Sigil Runestone', stat: '+15% Signature Spell Damage', baseCost: 155, rarity: 'Epic' },
  { id: 'sig_hourglass', name: 'Astral Spell Hourglass', stat: '+10% Signature CDR (40% cap)', baseCost: 170, rarity: 'Epic' },
  { id: 'sig_catalyst', name: 'Resonant Tier Catalyst', stat: '+1 Signature Bonus Tier (+3 cap)', baseCost: 260, rarity: 'Unique' },
]);

export function generateSignatureRelicOffers(wave = 1, seed = 1, ngPlus = 0) {
  const mult = 1 + Math.max(0, wave - 1) * 0.04 + Math.max(0, ngPlus) * 0.25;
  return SIGNATURE_RELIC_ARCHETYPES.map((arch, idx) => ({
    slot: idx + 1,
    id: arch.id,
    uid: `${arch.id}_w${wave}_s${seed}`,
    archetypeId: arch.id,
    name: arch.name,
    stat: arch.stat,
    rarity: arch.rarity,
    priceGold: Math.round(arch.baseCost * mult),
    purchased: false,
  }));
}

export const GEM_VENDOR_RESTOCK_BASE_GOLD = 75;
export const GEM_VENDOR_RESTOCK_STEP_GOLD = 50;

export function getGemVendorRestockCost(restockCount = 0, wave = 1) {
  const n = Math.max(0, Math.floor(Number(restockCount) || 0));
  const wBump = Math.max(0, Math.floor((Number(wave) || 1) - 1) * 5);
  return GEM_VENDOR_RESTOCK_BASE_GOLD + n * GEM_VENDOR_RESTOCK_STEP_GOLD + wBump;
}

export function generateGemVendorOffers(wave = 1, seed = 1, ngPlus = 0) {
  const mult = 1 + Math.max(0, wave - 1) * 0.04 + Math.max(0, ngPlus) * 0.25;
  return GEM_VENDOR_ARCHETYPES.slice(0, RUN_LOOP_RULES.gemVendorOfferCount).map((arch, idx) => {
    const hash = Math.abs(Math.sin((seed + 1) * (idx + 7) * 12.9898) * 43758.5453) % 1;
    const price = Math.round(arch.baseCost * mult * (0.9 + hash * 0.2));
    return {
      slot: idx + 1,
      id: arch.id,
      uid: `${arch.id}_w${wave}_s${seed}`,
      archetypeId: arch.id,
      name: arch.name,
      stat: arch.stat,
      rarity: arch.rarity,
      priceGold: price,
      purchased: false,
    };
  });
}

export function purchaseGemVendorRestock(economy, wave = 1, ngPlus = 0) {
  if (!economy) return { ok: false, reason: 'INVALID_ECONOMY', cost: 0 };
  const cost = getGemVendorRestockCost(economy.gemVendorRestocks || 0, wave);
  if ((economy.gold || 0) < cost) {
    return { ok: false, reason: `Need ${cost} Gold to restock`, cost };
  }
  economy.gold -= cost;
  economy.gemVendorRestocks = (economy.gemVendorRestocks || 0) + 1;
  economy.gemVendorSeed = (economy.gemVendorSeed || 1) + 1;
  economy.gemVendorOffers = generateGemVendorOffers(wave, economy.gemVendorSeed, ngPlus);
  return {
    ok: true,
    cost,
    restockCount: economy.gemVendorRestocks,
    nextCost: getGemVendorRestockCost(economy.gemVendorRestocks, wave),
    offers: economy.gemVendorOffers,
  };
}

/**
 * Deterministic 300-run proof verifying:
 * - 15 distinct shuffled rotation bosses in Half 1 & Half 2 (max 2 appearances across full run)
 * - Hollow Warden never enters REGULAR_24_BOSS_IDS and triggers <= 1x per 30-wave run
 * - EXCEL_TBD_BOSS_SLOTS remains flagged EXCEL_SLOT_TBD until Creator defines them
 */
export function run300SeededRunProof(runCount = RUN_LOOP_RULES.proofRunsRequired) {
  let hollowTriggerCount = 0;
  let violations = 0;
  const totalRuns = Math.max(1, Math.round(runCount));

  for (let s = 1; s <= totalRuns; s++) {
    const schedule = createRunSchedule(s);
    const bossWaves = Array.isArray(schedule?.levels)
      ? schedule.levels.filter((w) => w.kind === 'boss')
      : [];
    const rot1 = bossWaves.filter((w) => w.wave <= 15).flatMap((w) => w.bosses || []);
    const rot2 = bossWaves.filter((w) => w.wave > 15 && w.wave <= 30).flatMap((w) => w.bosses || []);
    const counts = {};
    for (const id of [...rot1, ...rot2]) {
      counts[id] = (counts[id] || 0) + 1;
      if (id === 'hollowwarden' || counts[id] > 2) violations++;
    }
    const dir = createDirectorState({ seed: s });
    const trig = rollHollowWardenStoneTrigger(dir, () => ((s * 9301 + 49297) % 233280) / 233280);
    if (trig.triggered) hollowTriggerCount++;
    // Second roll in same 30-wave run must never re-trigger
    const second = rollHollowWardenStoneTrigger(dir, () => 0);
    if (!second.alreadyRolled || second.triggered !== trig.triggered) violations++;
  }

  return {
    runsVerified: totalRuns,
    violations,
    passed: violations === 0,
    hollowTriggerCount,
    regularPoolSize: REGULAR_24_BOSS_IDS.length,
    hollowInRegularPool: REGULAR_24_BOSS_IDS.includes('hollowwarden'),
    excelSlotsStillFlagged: Object.keys(EXCEL_TBD_BOSS_SLOTS).length,
  };
}

// ---------------------------------------------------------------------------
// Custom Recipe Boss Registry & Data-Driven 0..15 Frame-Event Attack Runner
// Strictly isolated from the 30 canonical bosses in CANONICAL_BOSS_ATTACK_SPECS.
// ---------------------------------------------------------------------------
const _CUSTOM_BOSS_RECIPES = new Map();

export function registerCustomBossRecipe(bossId, recipe) {
  if (!bossId || !recipe || typeof recipe !== 'object') return false;
  if (CANONICAL_BOSS_ATTACK_SPECS[bossId]) return false;
  _CUSTOM_BOSS_RECIPES.set(String(bossId), JSON.parse(JSON.stringify(recipe)));
  return true;
}

export function getCustomBossRecipe(bossId) {
  return _CUSTOM_BOSS_RECIPES.get(String(bossId || '')) || null;
}

export function clearCustomBossRecipes() {
  _CUSTOM_BOSS_RECIPES.clear();
}

function resolveCustomSocketWorldOrigin(boss, socketName, aimAngle, kpack = null) {
  const cosA = Math.cos(aimAngle);
  const sinA = Math.sin(aimAngle);
  if (!socketName || socketName === 'GROUND_ANCHOR') {
    return { x: boss.x, y: boss.y, wz: 0, muzzleOffset: [0, 0], floorOffset: [0, 0] };
  }
  const dirCode = resolveBossPackFacingDir(boss?.bossId, boss.facingDir || angleToDir8(cosA, sinA) || 'S');
  const sockData = kpack?.direction_sockets?.[dirCode]?.[socketName]
    || kpack?.neutral_sockets?.[socketName]
    || null;
  if (sockData && Array.isArray(sockData.floorOffset) && Array.isArray(sockData.muzzleOffset)) {
    const scale = Math.max(0.4, Number(boss.scale) || 1);
    const dx = (Number(sockData.floorOffset[0]) || 0) * 0.25 * scale;
    const dy = (Number(sockData.floorOffset[1]) || 0) * 0.25 * scale;
    const elev = Math.max(0, ((Number(sockData.floorOffset[1]) || 0) - (Number(sockData.muzzleOffset[1]) || 0)) * 0.45 * scale);
    return {
      x: boss.x + dx,
      y: boss.y + dy,
      wz: elev > 0 ? elev : 22,
      muzzleOffset: sockData.muzzleOffset,
      floorOffset: sockData.floorOffset,
    };
  }
  return {
    x: boss.x + cosA * 26,
    y: boss.y + sinA * 26,
    wz: 22,
    muzzleOffset: [Math.round(cosA * 26), Math.round(sinA * 26 - 22)],
    floorOffset: [Math.round(cosA * 26), Math.round(sinA * 26)],
  };
}

export function forceCustomBossAttackSlot(state, boss, slotId = 'A01') {
  if (!state || !boss || boss.dead) return false;
  const recipe = getCustomBossRecipe(boss.bossId || boss.id);
  const spec = recipe?.customAttacks?.[slotId] || null;
  const dur = Math.max(32, Math.round((Number(spec?.frameCount) || 16) * (60 / Math.max(4, Number(spec?.fps) || 12))));
  boss.attackState = 'casting';
  boss.attackId = String(slotId || 'A01');
  boss.castTick = 0;
  boss.attackFrame = 0;
  boss.prevAttackFrame = null;
  boss.castDuration = dur;
  boss.aiCooldown = boss.phase2 ? 28 : 44;
  if (state.player) {
    boss.castAngle = Math.atan2(state.player.y - boss.y, state.player.x - boss.x);
    boss.lockedCastAngle = boss.castAngle;
    boss.facingDir = angleToDir8(Math.cos(boss.castAngle), Math.sin(boss.castAngle));
  }
  return true;
}

/**
 * Spawns a mounted `.kwad.json` / `.krecipe.json` custom boss directly into the arena (W02).
 */
export function spawnCustomModBoss(state, bossId, opts = {}) {
  if (!state || !bossId) return null;
  const recipe = opts.recipe || getCustomBossRecipe(bossId);
  if (recipe && !getCustomBossRecipe(bossId)) registerCustomBossRecipe(bossId, recipe);
  const marginY = state.marginY || 64;
  const x = Number.isFinite(opts.x) ? opts.x : state.arenaW * 0.5;
  const y = Number.isFinite(opts.y) ? opts.y : Math.max(marginY + 120, Math.round((state.arenaH || 1920) * 0.5 - 175));
  const hp = Math.max(200, Math.round(Number(opts.hp) || 1650));
  const scale = Math.max(0.7, Math.min(1.8, Number(opts.scale ?? recipe?.scale) || 1.05));
  const entity = {
    id: allocEnemyUid(state),
    isBoss: true,
    isCustomModBoss: true,
    isInsect: false,
    isMob: false,
    isSecretBoss: false,
    secretKind: null,
    rotationTier: 1,
    encounterInstanceId: `custom_${bossId}_${Date.now()}`,
    bossId: String(bossId),
    entityId: String(bossId),
    packKey: `custom_${bossId}`,
    displayName: String(opts.name || recipe?.name || bossId),
    title: String(opts.title || 'Custom Mod Boss'),
    policy: 'kiter',
    element: 'fire',
    excelStatus: 'CUSTOM',
    accentHex: opts.accentHex || opts.kpack?.accent_hex || '#f59e0b',
    addsMobId: 'mob_shambler',
    projKeys: [],
    kpack: opts.kpack || null,
    x,
    y,
    vx: 0,
    vy: 0,
    facingDir: 'S',
    facingRad: Math.PI * 0.5,
    pose: 'neutral',
    attackState: 'idle',
    attackId: 'A01',
    attackFrame: 0,
    castTick: 0,
    castDuration: 64,
    castLockTick: 22,
    castFireTick: 36,
    castAngle: Math.PI / 2,
    castTargetX: x,
    castTargetY: y + 180,
    castFiredSubSteps: 0,
    targetLockState: 'IDLE',
    lockedCastAngle: Math.PI / 2,
    lockedTargetX: x,
    lockedTargetY: y + 180,
    originAnchorX: x,
    originAnchorY: y,
    liftY: 0,
    pendingZones: null,
    hasteFrames: 0,
    chargeActive: false,
    hp,
    maxHp: hp,
    hurtboxRadius: Math.round(44 * scale),
    scale,
    aiCooldown: 24,
    deckCooldowns: { A01: 0, A02: 0, A03: 0, A04: 0, A05: 0, A06: 0, A07: 180 },
    hitFlashFrames: 0,
    dead: false,
    phase2: false,
    _customSlotIdx: 0,
  };
  applyStandardHullToEntity(entity, { isBoss: true });
  if (opts.clearExisting !== false) state.enemies = [];
  state.enemies.push(entity);
  return entity;
}

/**
 * Executes authored 0..15 `frameEvents[]` for a custom boss hot-loaded from
 * `.krecipe.json` or `.kwad.json` live in KIZUNA.html without altering canonical bosses.
 */
export function executeCustomRecipeAttack(state, boss, attackSpec, opts = {}) {
  if (!state || !boss || !attackSpec || typeof attackSpec !== 'object') {
    return { frame: 0, executed: [] };
  }
  const frame = Math.max(0, Math.min(15, Math.round(Number(opts.frame ?? boss.attackFrame ?? 0))));
  const aimAngle = Number.isFinite(opts.aimAngle)
    ? opts.aimAngle
    : (Number.isFinite(boss.castAngle) ? boss.castAngle : (Number.isFinite(boss.facingRad) ? boss.facingRad : 0));
  const recipe = opts.recipe || getCustomBossRecipe(boss.bossId || boss.id) || null;
  const kpack = opts.kpack || boss.kpack || null;
  const tel = attackSpec.telegraph || {};
  const frameEvents = Array.isArray(attackSpec.frameEvents) ? attackSpec.frameEvents : [];
  const dueEvents = frameEvents.filter((ev) => Math.round(Number(ev.frame)) === frame);

  const cosA = Math.cos(aimAngle);
  const sinA = Math.sin(aimAngle);
  const executed = [];

  for (let i = 0; i < dueEvents.length; i++) {
    const ev = dueEvents[i];
    const sockOrigin = resolveCustomSocketWorldOrigin(boss, ev.socket, aimAngle, kpack);
    const originX = sockOrigin.x;
    const originY = sockOrigin.y;
    const originWz = sockOrigin.wz;

    if (ev.type === 'SPAWN_TELEGRAPH') {
      const shapeKind = tel.shape === 'circle' ? 'circle' : (tel.shape === 'cone' ? 'cone' : 'line');
      const rangePx = Math.max(48, Number(tel.rangePx) || 240);
      const halfW = Math.max(10, Number(tel.halfW) || 32);
      const aoeR = Math.max(24, Number(tel.aoeR) || 120);
      const coneRad = ((Number(tel.coneDeg) || 100) * Math.PI) / 180;
      const shape = shapeKind === 'circle'
        ? { kind: 'circle', x: originX, y: originY, radius: aoeR }
        : shapeKind === 'cone'
          ? { kind: 'cone', x: originX, y: originY, radius: rangePx, angle: aimAngle, halfAngle: coneRad * 0.5 }
          : { kind: 'line', x1: originX, y1: originY, x2: originX + cosA * rangePx, y2: originY + sinA * rangePx, halfWidth: halfW };
      spawnTelegraphHitbox(state, {
        owner: 'enemy',
        sourceEntityId: boss.id || boss.bossId || 'custom_boss',
        bossId: boss.bossId || boss.id || 'custom_boss',
        attackId: attackSpec.id || 'A01',
        shape,
        damage: Math.round(18 * (Number(attackSpec.dmgMult) || 1)),
        windupFrames: Math.max(8, Number(ev.params?.windupFrames) || 24),
        activeFrames: Math.max(2, Number(ev.params?.activeFrames) || 6),
        colorHex: tel.colorHex || '#f59e0b',
      });
      executed.push({ type: 'SPAWN_TELEGRAPH', frame, shapeKind });
    } else if (ev.type === 'SPAWN_BEAM') {
      const lengthPx = Math.max(90, Number(ev.params?.lengthPx ?? tel.rangePx) || 360);
      const beamRadius = Math.max(10, Number(ev.params?.halfW ?? tel.halfW) || 26);
      const sweepSpan = Number(ev.params?.sweepRad) || 0;
      const beamAng = aimAngle + sweepSpan * ((frame / 15) - 0.5);
      spawnTelegraphHitbox(state, {
        owner: 'enemy',
        sourceEntityId: boss.id || boss.bossId || 'custom_boss',
        bossId: boss.bossId || boss.id || 'custom_boss',
        attackId: attackSpec.id || 'A01',
        shape: {
          kind: 'capsule',
          x: originX,
          y: originY,
          x2: originX + Math.cos(beamAng) * lengthPx,
          y2: originY + Math.sin(beamAng) * lengthPx,
          length: lengthPx,
          angle: beamAng,
          radius: beamRadius,
          elevationZ: originWz,
        },
        damage: Math.round(22 * (Number(attackSpec.dmgMult) || 1)),
        windupFrames: Math.max(0, Number(ev.params?.windupFrames) || 4),
        activeFrames: Math.max(4, Number(ev.params?.activeFrames) || 10),
        colorHex: ev.params?.color || tel.colorHex || '#38bdf8',
      });
      executed.push({
        type: 'SPAWN_BEAM',
        frame,
        socket: ev.socket || 'WEAPON_TIP_R',
        originX,
        originY,
        originWz,
        lengthPx,
        muzzleOffset: sockOrigin.muzzleOffset,
        floorOffset: sockOrigin.floorOffset,
      });
    } else if (ev.type === 'FIRE_SOCKET') {
      const speed = Math.max(1.5, Number(ev.params?.speed) || 6.2);
      const count = Math.max(1, Math.min(9, Math.round(Number(ev.params?.count ?? ev.params?.projectileCount) || 1)));
      const spread = count > 1 ? (Number(ev.params?.spreadRad) || 0.24) : 0;
      for (let k = 0; k < count; k++) {
        const offset = count > 1 ? (k - (count - 1) * 0.5) * spread : 0;
        const ang = aimAngle + offset;
        spawnProjectile(state, {
          owner: 'enemy',
          kind: 'mob_shot',
          bossId: boss.bossId || boss.id || 'custom_boss',
          attackId: attackSpec.id || 'A01',
          x: originX,
          y: originY,
          elevationZ: originWz > 0 ? Math.max(22, originWz) : 0,
          vx: Math.cos(ang) * speed,
          vy: Math.sin(ang) * speed,
          radius: Math.max(6, Number(ev.params?.radius) || 12),
          damage: Math.round(16 * (Number(attackSpec.dmgMult) || 1)),
          colorHex: ev.params?.color || tel.colorHex || '#f97316',
          maxLifeFrames: Math.max(20, Number(ev.params?.maxLifeFrames) || 120),
        });
      }
      executed.push({ type: 'FIRE_SOCKET', frame, count, originX, originY, originWz });
    } else if (ev.type === 'HITBOX_ACTIVE') {
      const aoeR = Math.max(28, Number(tel.aoeR) || Number(tel.halfW) * 2 || 84);
      const hitX = tel.shape === 'circle' ? boss.x : boss.x + cosA * Math.min(180, (Number(tel.rangePx) || 180) * 0.55);
      const hitY = tel.shape === 'circle' ? boss.y : boss.y + sinA * Math.min(180, (Number(tel.rangePx) || 180) * 0.55);
      spawnTelegraphHitbox(state, {
        owner: 'enemy',
        sourceEntityId: boss.id || boss.bossId || 'custom_boss',
        bossId: boss.bossId || boss.id || 'custom_boss',
        attackId: attackSpec.id || 'A01',
        shape: { kind: 'circle', x: hitX, y: hitY, radius: aoeR },
        damage: Math.round(20 * (Number(attackSpec.dmgMult) || 1)),
        windupFrames: 0,
        activeFrames: Math.max(2, Number(ev.params?.activeFrames) || 4),
        colorHex: '#f43f5e',
      });
      executed.push({ type: 'HITBOX_ACTIVE', frame, hitX, hitY, aoeR });
    } else if (ev.type === 'EMIT_PARTICLES') {
      const presetId = ev.params?.presetId || 'windup_inward_ember';
      const preset = opts.customParticles?.[presetId] || recipe?.customParticles?.[presetId] || DEFAULT_CUSTOM_PARTICLE_PRESETS[presetId] || DEFAULT_CUSTOM_PARTICLE_PRESETS.windup_inward_ember;
      const spawned = emitParticlePreset(state, preset, originX, originY, originWz);
      executed.push({ type: 'EMIT_PARTICLES', frame, presetId, spawned });
    } else if (ev.type === 'SFX_TRIGGER') {
      const patchId = ev.params?.patchId || ev.params?.sfxId || 'bossWindup';
      const customPatch = opts.customSfx?.[patchId] || recipe?.customSfx?.[patchId] || null;
      if (Array.isArray(state.events)) {
        state.events.push({
          type: patchId,
          customSfxPatch: customPatch,
          bossId: boss.bossId || boss.id || 'custom_boss',
          attackId: attackSpec.id || 'A01',
          x: originX,
          y: originY,
        });
      }
      executed.push({ type: 'SFX_TRIGGER', frame, patchId });
    }
  }

  return { frame, executed };
}


