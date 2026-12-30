/**
 * KIZUNA Playable Engine v2 — Canonical Contracts, Deterministic PRNG & Biomes
 * Strictly adheres to KIZUNA_PERFORMANCE_FIRST_POLICY (60 FPS, zero runtime cloud deps).
 */

export const ENGINE_CONSTANTS = Object.freeze({
  SIM_HZ: 60,
  SIM_DT_SEC: 1 / 60,
  SIM_STEP_MS: 1000 / 60,
  MAX_FRAME_DT_SEC: 0.05,
  HITBOX_FORGIVENESS_SCALE: 0.85, // Locked inner hurtbox grace (outer 15% passes harmlessly like coyote time; no graze bonus)
  DASH_MIN_FLOOR_FRAMES: 120,     // 2.0s hard minimum dash cooldown floor
  INPUT_BUFFER_FRAMES: 6,         // 100ms input buffer on Dash / Signature
  HITSTOP_CRIT_FRAMES: 2,
  HITSTOP_KILL_FRAMES: 4,
  POOL_PROJECTILES_MAX: 512,
  POOL_PROJECTILES_PLAYER_MAX: 256,
  POOL_PROJECTILES_ENEMY_RESERVE: 256,
  POOL_PARTICLES_MAX: 400,
  POOL_FLOAT_TEXT_MAX: 64,
  POOL_HITBOXES_MAX: 128,
  VIEWPORT_W: 1280,
  VIEWPORT_H: 760,
  ARENA_W: 2880,
  ARENA_H: 1920,
  ARENA_MARGIN_X: 72,
  ARENA_MARGIN_Y: 84,
  CELL_W: 2.6,
  CELL_H: 4.05,
});

/**
 * PSP-2000 / PSP-3000 Class Game-Managed Runtime Memory Contract (64 MiB hard cap).
 * Sub-buckets sum exactly to 64 MiB (67,108,864 bytes).
 * Preserves 1,152,000 ASCII cells, 128 authorized glyphs, 512 SoA projectiles,
 * and cached opaque silhouette underlays while preventing mid-fight LRU thrashing.
 */
export const PSP_MEMORY_BUDGET_BYTES = Object.freeze({
  TARGET_CLASS: 'PSP-2000/3000',
  TOTAL_GAME_MANAGED_BYTES: 64 * 1024 * 1024,      // 64 MiB exact ceiling
  KPACK_AND_UNDERLAY_LRU_BYTES: 24 * 1024 * 1024,  // 24 MiB: sprites, opaque underlays, derived stamps
  GEOMETRY_RIGS_ANIM_BYTES: 12 * 1024 * 1024,      // 12 MiB: 3D geometries, rigs, animations, packed frames
  AUDIO_SFX_BYTES: 10 * 1024 * 1024,               // 10 MiB: Web Audio IR, noise buffers, SFX/BGM patches
  SIM_SOA_STATE_BYTES: 6 * 1024 * 1024,            //  6 MiB: 512 SoA proj, 400 particles, 128 hitboxes, state
  UI_CATALOG_REGISTRY_BYTES: 4 * 1024 * 1024,      //  4 MiB: 233-item catalog, lore, glyph tile cache, UI state
  STREAMING_SCRATCH_BYTES: 8 * 1024 * 1024,        //  8 MiB: rasterQueue scratchpad & transition headroom
  KPACK_MAX_BITMAPS: 256,
  KPACK_MAX_BOSS_PACKS: 3,                         // active boss + next preload + twin/secret headroom
  KPACK_DEFAULT_MAX_BOSS_PACKS: 2,                 // strict constructor default (active + preload)
});

/**
 * Budgets tracked strictly SEPARATELY from the 64 MiB game-managed runtime target.
 */
export const SEPARATED_MEMORY_BUDGETS = Object.freeze({
  JS_HEAP: 'DIAGNOSTIC_ONLY_PERFORMANCE_MEMORY',
  GPU_VRAM_ESTIMATE: 'RENDERER_INFO_PLUS_TRACKED_TARGETS_BPP',
  EDITOR_FORGE_MEMORY: 'SEPARATE_DEV_ONLY_STRIPPED_FROM_STANDALONE',
  WORKSPACE_DISK_MB: 1200,
  DEV_REFERENCE_MEDIA_POLICY: 'SEPARATE_FROM_RUNTIME_EXCLUDED_FROM_DIST',
});

export function getArenaScaleForWave(wave = 1) {
  return Number(wave) > 15 ? 1.2 : 1.0;
}

export function getArenaDimensionsForWave(wave = 1) {
  const scale = getArenaScaleForWave(wave);
  return {
    scale,
    width: Math.round(ENGINE_CONSTANTS.ARENA_W * scale),
    height: Math.round(ENGINE_CONSTANTS.ARENA_H * scale),
  };
}

export const DIR8_ORDER = Object.freeze(['S', 'SE', 'E', 'NE', 'N', 'NW', 'W', 'SW']);

export const DIR8_VECTORS = Object.freeze({
  S:  { ux: 0, uy: 1 },
  SE: { ux: Math.SQRT1_2, uy: Math.SQRT1_2 },
  E:  { ux: 1, uy: 0 },
  NE: { ux: Math.SQRT1_2, uy: -Math.SQRT1_2 },
  N:  { ux: 0, uy: -1 },
  NW: { ux: -Math.SQRT1_2, uy: -Math.SQRT1_2 },
  W:  { ux: -1, uy: 0 },
  SW: { ux: -Math.SQRT1_2, uy: Math.SQRT1_2 },
});

export function angleToDir8(dx, dy) {
  if (Math.hypot(dx, dy) < 1e-4) return 'S';
  const ang = Math.atan2(dy, dx);
  const idx = Math.round(((Math.PI / 2 - ang) / (Math.PI / 4) + 8) % 8);
  return DIR8_ORDER[idx] || 'S';
}

export const BOSS_PACK_FACING_DIR_OFFSET = Object.freeze({
  // Moonhowl's SHA-locked 38deg kpack rig faces +X instead of canonical +Z (-90deg / -2 octant steps).
  moonhowl: -2,
});

export function resolveBossPackFacingDir(bossId, facingDir = 'S') {
  const dir = DIR8_ORDER.includes(facingDir) ? facingDir : 'S';
  const stepOffset = BOSS_PACK_FACING_DIR_OFFSET[bossId] || 0;
  if (!stepOffset) return dir;
  const idx = DIR8_ORDER.indexOf(dir);
  return DIR8_ORDER[(idx + stepOffset + 8) % 8] || dir;
}

const _SIDE_EAST_DIRS = new Set(['E', 'NE', 'SE']);
const _SIDE_WEST_DIRS = new Set(['W', 'NW', 'SW']);

/**
 * Shared 3-tier boss directional attack-pose lookup with zero-snap horizontal mirror fallback:
 *  1. Prefer exact mapped 8-dir directional pose frame (`pack.attacks[mappedDir][attackClip]`).
 *  2. If the pose only exists in 1-2 side-facing frames (e.g. only `E` or `W`), mirror horizontally
 *     around the ground anchor (`mirrorX = true`) whenever striking toward the opposite side.
 *  3. If facing purely N/S or cannot mirror cleanly, fall back to `pack.neutral[mappedDir]`
 *     with `lungeLean = true` rather than snapping sideways to East.
 */
export function resolveBossAttackFrameAndMirror(pack, bossId, facingDir = 'S', attackClip = null, frameIdx = 0, dxToTarget = 0, out = null) {
  const res = out || { rle: null, mappedDir: 'S', mirrorX: false, usedFallback: false, lungeLean: false, frameIndex: 0, sourceKey: 'neutral' };
  const mappedDir = resolveBossPackFacingDir(bossId, facingDir || 'S');
  res.mappedDir = mappedDir;
  res.mirrorX = false;
  res.usedFallback = false;
  res.lungeLean = false;
  res.frameIndex = Math.max(0, Number(frameIdx) || 0);
  res.sourceKey = 'neutral';
  res.rle = null;

  if (!pack || typeof pack !== 'object') return res;

  if (attackClip && pack.attacks && typeof pack.attacks === 'object') {
    const pickFrame = (frames) => {
      if (!Array.isArray(frames) || frames.length === 0) return null;
      const idx = Math.max(0, Math.min(frames.length - 1, res.frameIndex));
      res.frameIndex = idx;
      return frames[idx] || null;
    };

    // Tier 1: exact mapped 8-dir attack frame
    const exactFrames = pack.attacks[mappedDir]?.[attackClip];
    if (Array.isArray(exactFrames) && exactFrames.length > 0) {
      res.rle = pickFrame(exactFrames);
      res.sourceKey = `${attackClip}:${mappedDir}:${res.frameIndex}`;
      return res;
    }

    // Collect available directions for sparse/single-direction attack poses
    const availDirs = [];
    for (let i = 0; i < DIR8_ORDER.length; i++) {
      const d = DIR8_ORDER[i];
      const f = pack.attacks[d]?.[attackClip];
      if (Array.isArray(f) && f.length > 0) availDirs.push(d);
    }

    // Tier 2: sparse (1-2 dir) side-facing pose -> mirror horizontally toward target
    if (availDirs.length > 0 && availDirs.length <= 2) {
      const eastKey = availDirs.find((d) => _SIDE_EAST_DIRS.has(d));
      const westKey = availDirs.find((d) => _SIDE_WEST_DIRS.has(d));
      const wantWest = dxToTarget < -1 || _SIDE_WEST_DIRS.has(facingDir);
      const wantEast = dxToTarget > 1 || _SIDE_EAST_DIRS.has(facingDir);
      if (eastKey && wantWest) {
        res.rle = pickFrame(pack.attacks[eastKey][attackClip]);
        res.mirrorX = true;
        res.sourceKey = `${attackClip}:${eastKey}:${res.frameIndex}:flip`;
        return res;
      }
      if (westKey && wantEast) {
        res.rle = pickFrame(pack.attacks[westKey][attackClip]);
        res.mirrorX = true;
        res.sourceKey = `${attackClip}:${westKey}:${res.frameIndex}:flip`;
        return res;
      }
      // Tier 3: cannot mirror cleanly (e.g. facing pure N/S) -> fall back to neutral facingDir with lungeLean
      res.rle = pack.neutral?.[mappedDir] || pack.neutral?.S || null;
      res.usedFallback = true;
      res.lungeLean = true;
      res.sourceKey = `neutral:${mappedDir}`;
      return res;
    }

    if (availDirs.length > 0) {
      // Sparse non-trivial coverage -> prefer neutral facing dir rather than snapping sideways
      res.rle = pack.neutral?.[mappedDir] || pack.neutral?.S || null;
      res.usedFallback = true;
      res.lungeLean = true;
      res.sourceKey = `neutral:${mappedDir}`;
      return res;
    }
  }

  res.rle = pack.neutral?.[mappedDir] || pack.neutral?.S || null;
  res.sourceKey = `neutral:${mappedDir}`;
  return res;
}

export function createSeededRng(seed = 0x4b495a55) {
  let state = (Number(seed) >>> 0) || 0x4b495a55;
  return function next() {
    state |= 0;
    state = (state + 0x6D2B79F5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const CITADEL_BIOMES = Object.freeze([
  // Act I — Watch-Gate Courtyard (W1–7)
  {
    id: 'obsidian_courtyard',
    parentBiomeId: 'obsidian_courtyard',
    name: 'Outer Obsidian Courtyard',
    waves: [1, 2],
    bgHex: '#0d1322', floorHex: '#131d33', gridLineHex: '#1e2c48', borderHex: '#2f4162', accentHex: '#38bdf8',
  },
  {
    id: 'rime_watch_shelf',
    parentBiomeId: 'obsidian_courtyard',
    name: 'Rime-Carved Watch Shelf',
    waves: [3, 4],
    bgHex: '#0e1726', floorHex: '#16253b', gridLineHex: '#243a59', borderHex: '#3a5980', accentHex: '#7dd3fc',
  },
  {
    id: 'mirror_hearth_hall',
    parentBiomeId: 'obsidian_courtyard',
    name: 'Cracked Hearth & Mirror Hall',
    waves: [5, 7],
    bgHex: '#18121a', floorHex: '#241a24', gridLineHex: '#382735', borderHex: '#593b44', accentHex: '#fb923c',
  },
  // Act II — Amber Hive & Catacombs (W8–13)
  {
    id: 'amber_catacombs',
    parentBiomeId: 'amber_catacombs',
    name: 'Amber Hive Catacombs',
    waves: [8, 9],
    bgHex: '#1a130b', floorHex: '#261b10', gridLineHex: '#3d2c19', borderHex: '#634625', accentHex: '#f59e0b',
  },
  {
    id: 'chevron_granary_nave',
    parentBiomeId: 'amber_catacombs',
    name: 'Chevron Granary Nave',
    waves: [10, 11],
    bgHex: '#1c1510', floorHex: '#2b2017', gridLineHex: '#453322', borderHex: '#6e5233', accentHex: '#fbbf24',
  },
  {
    id: 'honeybear_pantry_crypt',
    parentBiomeId: 'amber_catacombs',
    name: 'Sealed Pantry & Resin Vault',
    waves: [12, 13],
    bgHex: '#19140d', floorHex: '#271e12', gridLineHex: '#3f301d', borderHex: '#6b4f2a', accentHex: '#eab308',
  },
  // Act III — Sunken Quarry & Relic Foundry (W14–20)
  {
    id: 'sunken_foundry',
    parentBiomeId: 'sunken_foundry',
    name: 'Coricancha Relic Foundry',
    waves: [14, 15],
    bgHex: '#0d171c', floorHex: '#132229', gridLineHex: '#1f3740', borderHex: '#31545f', accentHex: '#2dd4bf',
  },
  {
    id: 'voltaic_brass_pit',
    parentBiomeId: 'sunken_foundry',
    name: 'Voltaic Brass Crescendo Pit',
    waves: [16, 17],
    bgHex: '#141720', floorHex: '#1d2230', gridLineHex: '#2e364c', borderHex: '#4d526e', accentHex: '#facc15',
  },
  {
    id: 'ledger_archive_hall',
    parentBiomeId: 'sunken_foundry',
    name: 'Banned Ledger Archive',
    waves: [18, 20],
    bgHex: '#12151f', floorHex: '#1c202e', gridLineHex: '#2b3246', borderHex: '#454e6b', accentHex: '#60a5fa',
  },
  // Act IV — Briar Trench & Sunken Sea (W21–27)
  {
    id: 'briar_abyss',
    parentBiomeId: 'briar_abyss',
    name: 'Briar Ravine & Mist Gorge',
    waves: [21, 22],
    bgHex: '#0d1a16', floorHex: '#132620', gridLineHex: '#1f3d33', borderHex: '#315e4f', accentHex: '#34d399',
  },
  {
    id: 'sunken_timber_quay',
    parentBiomeId: 'briar_abyss',
    name: 'Barnacled Timber Quay',
    waves: [23, 24],
    bgHex: '#0c181e', floorHex: '#12242c', gridLineHex: '#1d3844', borderHex: '#2f5869', accentHex: '#22d3ee',
  },
  {
    id: 'tristram_stone_barrow',
    parentBiomeId: 'briar_abyss',
    name: 'Summoning Barrow & Briar Sanctum',
    waves: [25, 27],
    bgHex: '#131618', floorHex: '#1e2226', gridLineHex: '#30363d', borderHex: '#4c545c', accentHex: '#a3e635',
  },
  // Act V — Astral Gate & Twin Sanctum (W28–31+)
  {
    id: 'astral_sanctum',
    parentBiomeId: 'astral_sanctum',
    name: 'Solstice Mirror Gate',
    waves: [28, 28],
    bgHex: '#111022', floorHex: '#191732', gridLineHex: '#29254f', borderHex: '#423b7a', accentHex: '#c084fc',
  },
  {
    id: 'celestial_loom_deck',
    parentBiomeId: 'astral_sanctum',
    name: 'Nine-Heavens Celestial Loom',
    waves: [29, 29],
    bgHex: '#161124', floorHex: '#211a36', gridLineHex: '#362a57', borderHex: '#574382', accentHex: '#e879f9',
  },
  {
    id: 'clockwork_oracle_spire',
    parentBiomeId: 'astral_sanctum',
    name: 'Sandless Clockwork Sanctum',
    waves: [30, 999],
    bgHex: '#121324', floorHex: '#1b1d36', gridLineHex: '#2d3054', borderHex: '#4d4d7c', accentHex: '#fbbf24',
  },
]);

export function getBiomeForWave(wave = 1) {
  const w = Math.max(1, Number(wave) || 1);
  return CITADEL_BIOMES.find((b) => w >= b.waves[0] && w <= b.waves[1]) || CITADEL_BIOMES[0];
}

export const COLORBLIND_MODES = Object.freeze({
  off: {
    id: 'off',
    label: 'Standard',
    telegraphTrack: '#f59e0b',
    telegraphLock: '#f43f5e',
    enemyProjRim: '#fb7185',
    playerSafe: '#38bdf8',
    setGreen: '#4ade80',
  },
  deuteranopia: {
    id: 'deuteranopia',
    label: 'Deuteranopia (Blue / Gold)',
    telegraphTrack: '#facc15',
    telegraphLock: '#fb923c',
    enemyProjRim: '#fde047',
    playerSafe: '#38bdf8',
    setGreen: '#2dd4bf',
  },
  tritanopia: {
    id: 'tritanopia',
    label: 'Tritanopia (Crimson / Cyan)',
    telegraphTrack: '#f97316',
    telegraphLock: '#ef4444',
    enemyProjRim: '#fb7185',
    playerSafe: '#22d3ee',
    setGreen: '#a3e635',
  },
  high_contrast: {
    id: 'high_contrast',
    label: 'High Contrast Instrument',
    telegraphTrack: '#fde047',
    telegraphLock: '#ff2a55',
    enemyProjRim: '#ffffff',
    playerSafe: '#00e5ff',
    setGreen: '#00ff88',
  },
});

export function getSemanticPalette(colorblindMode = 'off') {
  return COLORBLIND_MODES[colorblindMode] || COLORBLIND_MODES.off;
}

export function createInputBufferState() {
  return {
    dashFrames: 0,
    signatureFrames: 0,
    potionFrames: 0,
  };
}

export function triggerBufferedAction(buf, action, ttlFrames = ENGINE_CONSTANTS.INPUT_BUFFER_FRAMES) {
  if (!buf) return;
  if (action === 'dash') buf.dashFrames = ttlFrames;
  else if (action === 'signature') buf.signatureFrames = ttlFrames;
  else if (action === 'potion') buf.potionFrames = ttlFrames;
}

export function tickInputBuffer(buf) {
  if (!buf) return;
  if (buf.dashFrames > 0) buf.dashFrames--;
  if (buf.signatureFrames > 0) buf.signatureFrames--;
  if (buf.potionFrames > 0) buf.potionFrames--;
}

export function consumeBufferedAction(buf, action) {
  if (!buf) return false;
  if (action === 'dash' && buf.dashFrames > 0) { buf.dashFrames = 0; return true; }
  if (action === 'signature' && buf.signatureFrames > 0) { buf.signatureFrames = 0; return true; }
  if (action === 'potion' && buf.potionFrames > 0) { buf.potionFrames = 0; return true; }
  return false;
}

// ---------------------------------------------------------------------------
// Locked Cartridge Gameplay Contracts (Kirby 8 Drop Skills, D2 Breakpoints,
// Star Scaling, Banned Affixes, Secret Systems, NG+ Tiers, Excel TBD Guards)
// ---------------------------------------------------------------------------

export const D2_CHROME_PALETTE = Object.freeze({
  antiqueGold: '#c9a227',
  bronze: '#a67c2e',
  abyssalDark: '#0b0b0d',
  panelDark: '#121216',
  borderBronze: '#4a3819',
  parchment: '#e7d9b4',
});

export const KIRBY_8_DROP_SKILLS = Object.freeze([
  { id: 'FIRE',   icon: '🔥', label: 'FIRE',   spriteKey: 'dropskill_fire',   color: '#fb923c', pal: 'fire',       shape: 'fireballOrb',    element: 'fire' },
  { id: 'ICE',    icon: '❄',  label: 'ICE',    spriteKey: 'dropskill_ice',    color: '#38bdf8', pal: 'frost',      shape: 'cryoSnowflake',  element: 'ice' },
  { id: 'HOMING', icon: '◎',  label: 'HOMING', spriteKey: 'dropskill_homing', color: '#c084fc', pal: 'void',       shape: 'starNode',       element: 'void' },
  { id: 'PIERCE', icon: '⚡', label: 'PIERCE', spriteKey: 'dropskill_pierce', color: '#facc15', pal: 'lightning',  shape: 'solarSpear',     element: 'lightning' },
  { id: 'TRI',    icon: '✦',  label: 'TRI',    spriteKey: 'dropskill_tri',    color: '#4ade80', pal: 'nature',     shape: 'cinderCrescent', element: 'poison' },
  { id: 'SPLIT',  icon: '❖',  label: 'SPLIT',  spriteKey: 'dropskill_split',  color: '#f472b6', pal: 'sugarwitch', shape: 'prismDiamond',   element: 'physical' },
  { id: 'RAPID',  icon: '»',  label: 'RAPID',  spriteKey: 'dropskill_rapid',  color: '#2dd4bf', pal: 'brine',      shape: 'emberDart',      element: 'physical' },
  { id: 'BOMB',   icon: '💣', label: 'BOMB',   spriteKey: 'dropskill_bomb',   color: '#f87171', pal: 'pyre',       shape: 'mortarShell',    element: 'fire' },
]);

export const KIRBY_COMBO_NAMES = Object.freeze({
  'FIRE+FIRE':     { name: 'INFERNO METEOR CATACLYSM',  desc: 'Auto-fires a Colossal Solar Fireball + 10-Fireball Ring!' },
  'ICE+ICE':       { name: 'ABSOLUTE ZERO MONOLITH',    desc: 'Auto-fires Twin Shattering Blizzard Orbs!' },
  'HOMING+HOMING': { name: 'SEEKER CONSTELLATION SWARM', desc: 'Auto-launches 7 Relentless Astral Seeker Stars!' },
  'PIERCE+PIERCE': { name: 'RAILGUN SOVEREIGN SPEAR',   desc: 'Auto-fires 3 Hyper-Velocity Armor-Piercing Rail Lances!' },
  'TRI+TRI':       { name: 'SUPERNOVA 9-BLADE FAN',     desc: 'Auto-unleashes a Wide 9-Arc Crescent Blade Wall!' },
  'SPLIT+SPLIT':   { name: 'FRACTAL PRISM CASCADE',     desc: '3 Prisms Pause & Refract into 9 Diamond Beams!' },
  'RAPID+RAPID':   { name: 'GATLING HYPER-BARRAGE',     desc: '10-Bolt High-Frequency Dagger Stream!' },
  'BOMB+BOMB':     { name: 'CARPET-BOMB SIEGE SALVO',   desc: 'Lobs 3 Heavy Demolition Shells -> 18 Shrapnel!' },
  'FIRE+ICE':      { name: 'THERMAL SHOCK STEAM NOVA',  desc: 'Alternating Molten Fireballs + Cryo Shards in 10-Ring!' },
  'FIRE+HOMING':   { name: 'HELLFIRE SEEKER PHOENIX',   desc: '5 Homing Blazing Firebirds Pursuing the Boss!' },
  'FIRE+PIERCE':   { name: 'MAGMA DRILL JAVELIN',       desc: '3 Blazing Solar Spears Leaving Flame Pillars!' },
  'FIRE+TRI':      { name: 'TRIPLE SOLAR GREATSWORD',   desc: '3-Way Sweeping Pyre Crescent Waves!' },
  'FIRE+SPLIT':    { name: 'SHATTERING MAGMA GEODE',    desc: 'Molten Core Bursts into 8 Fireballs Mid-Flight!' },
  'FIRE+RAPID':    { name: 'FLAMETHROWER EMBER HOSE',   desc: '7-Bolt Sweeping Cinder Stream!' },
  'FIRE+BOMB':     { name: 'VOLCANIC ERUPTION MORTAR',  desc: 'Giant Lava Bomb -> Erupts 8 Flame Pillars!' },
  'ICE+HOMING':    { name: 'BLIZZARD WISP TRACKERS',    desc: '5 Homing Hoarfrost Snowflakes!' },
  'ICE+PIERCE':    { name: 'GLACIAL ICICLE RAIL-LANCE', desc: '3 High-Speed Cryo Lances + Frost Spikes!' },
  'ICE+TRI':       { name: 'TRIPLE FROZEN ORB FAN',    desc: '3 Spreading Cryo Monoliths!' },
  'ICE+SPLIT':     { name: 'CRYO-PRISM SHARD BURST',    desc: 'Ice Mirrors Refracting 3-Way Glacial Beams!' },
  'ICE+RAPID':     { name: 'HAILSTORM NEEDLE GATLING',  desc: '8-Icicle Rapid Blizzard Stream!' },
  'ICE+BOMB':      { name: 'CRYO-NOVA SHATTER BOMB',    desc: 'Lobbed Permafrost Cask -> 8-Shard Ice Ring!' },
  'HOMING+PIERCE': { name: 'YONDU WHISTLING ARROW',     desc: '4 High-Speed Seeking Astral Spears!' },
  'HOMING+TRI':    { name: 'TRIPLE SEEKER CRESCENTS',   desc: '3 Curving Homing Moon-Blades!' },
  'HOMING+SPLIT':  { name: 'MIRV SWARM CLUSTER',        desc: 'Splits Mid-Air into 6 Homing Star Nodes!' },
  'HOMING+RAPID':  { name: 'SWARMING HORNET STREAM',    desc: '7 Rapid-Fire Tracking Arcane Bolts!' },
  'HOMING+BOMB':   { name: 'STALKING MAGNETIC MINE',    desc: 'Homing Bomb Chases Boss -> 8-Way Detonation!' },
  'PIERCE+TRI':    { name: 'TRIDENT OF POSEIDON',       desc: '3 Parallel Heavy Piercing Sovereign Lances!' },
  'PIERCE+SPLIT':  { name: 'REFRACTING LASER LANCE',    desc: 'Piercing Diamond Spear Splits into 3 Beams!' },
  'PIERCE+RAPID':  { name: 'NEEDLE-STORM BALLISTA',     desc: '7 High-Velocity Armor-Piercing Bolts!' },
  'PIERCE+BOMB':   { name: 'BUNKER-BUSTER WARHEAD',     desc: 'High-Speed Shell Explodes into 8 Piercing Spears!' },
  'TRI+SPLIT':     { name: 'KALEIDOSCOPE 3x3 FAN',      desc: '3 Prisms Each Refracting 3 Diamond Beams!' },
  'TRI+RAPID':     { name: 'TRIPLE-BARREL VULCAN',      desc: '2 Waves of 3-Way Rapid Daggers (6 Bolts)!' },
  'TRI+BOMB':      { name: 'TRI-MORTAR ARTILLERY FAN',  desc: 'Lobs 3 Spread Mortar Bombs Across Arena!' },
  'SPLIT+RAPID':   { name: 'RICOCHET SHARD GATLING',    desc: '6 Wall-Bouncing Prismatic Darts!' },
  'SPLIT+BOMB':    { name: 'CLUSTER-BOMB DAISY CHAIN',  desc: 'Main Bomb Splits into 8 Bouncing Sub-Bombs!' },
  'RAPID+BOMB':    { name: 'GRENADE LAUNCHER SALVO',    desc: '4 Rapid-Fire Explosive Micro-Shells!' },
});

export function resolveDropComboSpec(slotA, slotB) {
  if (!slotA && !slotB) return null;
  const a = slotA || slotB;
  const b = slotB || a;
  const key1 = `${a}+${b}`;
  const key2 = `${b}+${a}`;
  const resolvedKey = b === a ? `${a}+${a}` : (KIRBY_COMBO_NAMES[key1] ? key1 : key2);
  const entry = KIRBY_COMBO_NAMES[resolvedKey] || {
    name: `${a} × ${b} FUSION`,
    desc: 'Dual-Skill Auto-Synergy Burst!',
  };
  const skA = KIRBY_8_DROP_SKILLS.find((s) => s.id === a) || KIRBY_8_DROP_SKILLS[0];
  const skB = KIRBY_8_DROP_SKILLS.find((s) => s.id === b) || skA;
  return {
    key: resolvedKey,
    label: `${skA.icon} ${a} + ${skB.icon} ${b}`,
    slotA: a,
    slotB: b,
    isCombo: Boolean(slotA && slotB),
    name: entry.name,
    desc: entry.desc,
    palA: skA.pal,
    palB: skB.pal,
    colorA: skA.color,
    colorB: skB.color,
    shapeA: skA.shape,
    shapeB: skB.shape,
  };
}

export const DROP_SKILL_RADIUS_RULES = Object.freeze({
  BASE_ORB_RADIUS: 300,
  COMBO_RADIUS: 475,
  AUTO_WEAPON_MIN_RADIUS: 250,
  AUTO_WEAPON_MAX_RADIUS: 450,
  ORBIT_COUNT_MAX: 3,
  PICKUP_SPAWN_CHANCE: 0.40,
});

export const D2_IAS_BREAKPOINTS_PCT = Object.freeze([0, 15, 30, 45, 60]);
export const D2_IAS_NEGATIVE_BREAKPOINTS_PCT = Object.freeze([-50, -35, -20, -10]);
export const D2_IAS_FULL_LADDER_PCT = Object.freeze([-50, -35, -20, -10, 0, 15, 30, 45, 60]);

export function calcD2BreakpointTierPct(fireRatePct = 0) {
  const pct = Number(fireRatePct) || 0;
  // Fair negative slows: chill/slow debuffs actually slow attack cadence down to -50% floor
  if (pct < 0) {
    return Math.max(-50, pct);
  }
  let tier = 0;
  for (let i = 0; i < D2_IAS_BREAKPOINTS_PCT.length; i++) {
    if (pct >= D2_IAS_BREAKPOINTS_PCT[i]) tier = D2_IAS_BREAKPOINTS_PCT[i];
  }
  return tier;
}

export const ITEM_STAR_MAX = 2;

export function calcStarMultiplier(stars = 0) {
  const clamped = Math.max(0, Math.min(ITEM_STAR_MAX, Math.floor(Number(stars) || 0)));
  return Math.min(1.5, 1 + 0.25 * clamped);
}

export function calcSignatureStarMultiplier(stars = 0) {
  const clamped = Math.max(0, Math.min(ITEM_STAR_MAX, Math.floor(Number(stars) || 0)));
  // Strictly monotonic star bonus: 0★ = 0.00 (+0%), 1★ = 0.30 (+30%), 2★ = 0.60 (+60% hard cap).
  return Number(Math.min(0.6, 0.3 * clamped).toFixed(2));
}

export const SIGNATURE_BONUS_TIER_MAX = 3;
export const SIGNATURE_BONUS_TIER_TABLE = Object.freeze([0, 0.20, 0.35, 0.45]);

export function calcSignatureBonusTierMult(tier = 0) {
  const clamped = Math.max(0, Math.min(SIGNATURE_BONUS_TIER_MAX, Math.floor(Number(tier) || 0)));
  return SIGNATURE_BONUS_TIER_TABLE[clamped] || 0;
}

export const BANNED_EQUIPMENT_AFFIX_KEYS = Object.freeze(['homing', 'multishot', 'splitshot', 'split']);

/**
 * Canonical 5 Signs for unlocking the Sanctum Gatekeeper.
 * Note: `waveHint` is retained solely as a legacy static fallback; runtime runs assign all 5 Signs
 * to distinct randomized waves in `2..30` per run via `assignSignWavesForSchedule` (`boss_director.mjs`).
 */
export const SECRET_SIGNS = Object.freeze([
  { id: 'ECHO',   name: 'Sign of Echo',   waveHint: 4,  spriteKey: 'DENSE_SIGN_ECHO',   note: 'A drifting mirror-carved sign tied to Sahra’s passage.' },
  { id: 'GATE',   name: 'Sign of Gate',   waveHint: 11, spriteKey: 'DENSE_SIGN_GATE',   note: 'Etched into whatever threshold answers the climb.' },
  { id: 'PETAL',  name: 'Sign of Petal',  waveHint: 16, spriteKey: 'DENSE_SIGN_PETAL',  note: 'A dried blossom sigil left beside fallen stone.' },
  { id: 'QUILL',  name: 'Sign of Quill',  waveHint: 20, spriteKey: 'DENSE_SIGN_QUILL',  note: 'Inked between silenced ledger pages.' },
  { id: 'RIBBON', name: 'Sign of Ribbon', waveHint: 26, spriteKey: 'DENSE_SIGN_RIBBON', note: 'A crimson knot left deliberately as a farewell.' },
]);

export const SECRET_FEATHER_TARGET = 5;
export const SUMMONING_STONE_TARGET = 3;
export const LOCKED_SACRED_VICTORY_LINE = 'You wanted to bring her home... at least you found her.';
export const BITTERSWEET_TRUE_ENDING_LINE = 'Five feathers warm your palm as the ash lifts—she waits beyond the mirror, free, and finally knows you came.';

export function resolveEndingDialogue({ feathers = 0, jaminaFound = false } = {}) {
  const f = Math.max(0, Math.floor(Number(feathers) || 0));
  const isTrueEnding = Boolean(jaminaFound) || f >= SECRET_FEATHER_TARGET;
  if (isTrueEnding) {
    return Object.freeze({
      endingType: 'bittersweet_true',
      speaker: 'Sahra',
      title: 'BEYOND THE MIRROR',
      line: BITTERSWEET_TRUE_ENDING_LINE,
    });
  }
  return Object.freeze({
    endingType: 'sad_standard',
    speaker: 'Dacer',
    title: 'CITADEL DAWN',
    line: LOCKED_SACRED_VICTORY_LINE,
  });
}

export const NG_TIERS = Object.freeze([
  { ngPlus: 0, name: 'Citadel Arena',      waveRange: [1, 31],  mapStyle: 'arena',      autoWeaponMult: 1 },
  { ngPlus: 1, name: 'Open Field',         waveRange: [32, 62], mapStyle: 'open_field', autoWeaponMult: 1.3 },
  { ngPlus: 2, name: 'Tristram & Stormpeak', waveRange: [63, 999], mapStyle: 'tristram_stormpeak', autoWeaponMult: 1.69 },
]);

export function calcNgAutoWeaponScale(ngPlus = 0) {
  const ng = Math.max(0, Math.floor(Number(ngPlus) || 0));
  return Math.pow(1.3, ng);
}

export const EXCEL_TBD_BOSS_SLOTS = Object.freeze({
  crystalwarden: { bossId: 'crystalwarden', excelCompleted: 0, excelTotal: 7, status: 'EXCEL_SLOT_TBD' },
  porkking:      { bossId: 'porkking',      excelCompleted: 0, excelTotal: 7, status: 'EXCEL_SLOT_TBD' },
  hollowwarden:  { bossId: 'hollowwarden',  excelCompleted: 0, excelTotal: 7, status: 'EXCEL_SLOT_TBD' },
  storm:         { bossId: 'storm',         excelCompleted: 0, excelTotal: 7, status: 'EXCEL_SLOT_TBD' },
  indie_a06:     { bossId: 'indie', slot: 'A06', excelCompleted: 6, excelTotal: 7, status: 'EXCEL_SLOT_TBD' },
});

export const BOSS_RELIC_DROP_RATES = Object.freeze({
  default: 0.03,
  gatekeeper: 0.06,
  hollowwarden: 0.06,
});
