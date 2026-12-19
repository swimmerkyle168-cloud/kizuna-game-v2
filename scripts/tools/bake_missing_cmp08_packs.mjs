/**
 * CMP-08 Deterministic Pack Baker:
 * Bakes missing KIZUNA_KPACK_RLE_V1 ASCII sprite packs for:
 * - models/pack/core_secrets.kpack.json (Signs, Feathers, Storm Stones, Hollow Warden Tristram Summoning Stones & Portals)
 * - models/pack/boss_gatekeeper.kpack.json (Sora Gateguard entity + projectiles)
 * - models/pack/boss_storm.kpack.json (Storm Sovereign entity + projectiles)
 * - models/pack/core_insects.kpack.json (adds Forged Insect projectile sprites while preserving existing entities)
 *
 * Updates models/pack/pack_manifest.json with exact byte sizes and counts.
 * NEVER touches any of the 6 protected benchmark boss packs.
 */

import fs from 'node:fs';
import path from 'node:path';

const PACK_DIR = path.resolve('models/pack');
const MANIFEST_PATH = path.join(PACK_DIR, 'pack_manifest.json');

const PROTECTED_BOSSES = new Set([
  'ronin', 'brinebeard', 'frost', 'lina_reverse', 'vespa', 'moonhowl',
]);

function makeAsciiSprite(patternRows, colorIdx = 0) {
  const r = patternRows.length;
  const c = Math.max(...patternRows.map((row) => row.length));
  const rows = [];
  for (let y = 0; y < r; y++) {
    const line = patternRows[y];
    const segs = [];
    let x = 0;
    while (x < line.length) {
      if (line[x] === ' ') { x++; continue; }
      const start = x;
      while (x < line.length && line[x] !== ' ') x++;
      const text = line.slice(start, x);
      const ci = (colorIdx + (y % 2)) % 6;
      segs.push(`${start}:${ci}:${text}`);
    }
    if (segs.length > 0) rows.push([y, segs.join('\t')]);
  }
  return { c, r, rows };
}

function buildRadialGlyph(charRing = 'o', charCore = '*', size = 9, colorIdx = 0) {
  const mid = (size - 1) * 0.5;
  const rows = [];
  for (let y = 0; y < size; y++) {
    let line = '';
    for (let x = 0; x < size; x++) {
      const d = Math.hypot(x - mid, y - mid);
      if (d <= 1.2) line += charCore;
      else if (d <= mid - 0.8) line += charRing;
      else if (d <= mid) line += '.';
      else line += ' ';
    }
    rows.push(line);
  }
  return makeAsciiSprite(rows, colorIdx);
}

function buildSpearGlyph(tip = '>', shaft = '=', colorIdx = 0) {
  return makeAsciiSprite([
    `    /\\      `,
    `===${shaft}${shaft}${shaft}${tip}>`,
    `    \\/      `,
  ], colorIdx);
}

function writeJsonAtomic(filePath, data) {
  const tmp = `${filePath}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(data), 'utf8');
  fs.renameSync(tmp, filePath);
  return fs.statSync(filePath).size;
}

function buildCoreSecretsPack() {
  const palette = ['#f5d073', '#a855f7', '#38bdf8', '#f8fafc', '#94a3b8', '#ef4444'];
  const entities = {
    sign_echo: makeAsciiSprite(['  /\\  ', ' <**> ', '  \\/  ', '  ||  '], 0),
    sign_gate: makeAsciiSprite([' [==] ', ' |<>| ', ' |==| ', ' [||] '], 1),
    sign_petal: makeAsciiSprite(['  ()  ', ' (**) ', '  /\\  ', '  ||  '], 5),
    sign_quill: makeAsciiSprite(['   // ', '  //  ', ' /*/  ', ' ==   '], 3),
    sign_ribbon: makeAsciiSprite([' /\\/\\ ', ' \\**/ ', '  \\/  ', ' /  \\ '], 5),
    feather_jamina: makeAsciiSprite(['    /)', '   // ', '  /*  ', ' //   ', '/     '], 3),
    stone_storm: makeAsciiSprite(['  /\\  ', ' /# \\ ', '|*#* |', ' \\__/ '], 2),
    stone_hollow_warden: makeAsciiSprite(['  /\\  ', ' /@@\\ ', '|@<>@|', '|@@@@|', ' \\__/ '], 1),
    hollow_summoning_stone: makeAsciiSprite(['  /\\  ', ' /@@\\ ', '|@<>@|', '|@@@@|', ' \\__/ '], 1),
    portal_porkking: buildRadialGlyph('O', '@', 9, 0),
    portal_gatekeeper: buildRadialGlyph('#', '*', 11, 1),
    portal_storm: buildRadialGlyph('~', '+', 11, 2),
    portal_hollowwarden: buildRadialGlyph('@', 'O', 11, 1),
    sister_jamina: makeAsciiSprite([
      '       @@@@@@       ',
      '     @@******@@     ',
      '    @@**####**@@    ',
      '   @@@#**OO**#@@@   ',
      '  @@@##**@@**##@@@  ',
      '  @@@##******##@@@  ',
      '   @@@@##==##@@@@   ',
      '    @@=######=@@    ',
      '   @@==######==@@   ',
      '  @@==##@@@@##==@@  ',
      '  @@==##@@@@##==@@  ',
      '  @@=###@@@@###=@@  ',
      '   @=###@@@@###=@   ',
      '    ####@@@@####    ',
      '   #####@@@@#####   ',
      '   #####@@@@#####   ',
      '  ######@@@@######  ',
      '  ######@@@@######  ',
      '   =====@@@@=====   ',
      '      ==    ==      ',
    ], 3),
  };
  const projectiles = {
    SECRET_SIGN_PULSE: buildRadialGlyph('+', '*', 7, 0),
    SECRET_FEATHER_DART: buildSpearGlyph('>', '-', 3),
    SECRET_STONE_SPARK: buildRadialGlyph('*', '+', 7, 2),
    HOLLOW_STONE_RUNE: buildRadialGlyph('@', '*', 9, 1),
  };
  const pack = {
    schema: 'KIZUNA_KPACK_RLE_V1',
    packId: 'core_secrets',
    displayName: 'Core Secrets & Tristram Summoning Stones',
    authoredBy: 'CMP-08_BAKER',
    fallback: false,
    palette,
    entities,
    projectiles,
    attackAssetIndex: Object.keys(projectiles),
  };
  const bytes = writeJsonAtomic(path.join(PACK_DIR, 'core_secrets.kpack.json'), pack);
  return { bytes, count: Object.keys(entities).length + Object.keys(projectiles).length };
}

function buildBossPack({ bossId, displayName, rigArchetype, palette, projectiles, entityRows }) {
  if (PROTECTED_BOSSES.has(bossId)) {
    throw new Error(`Refusing to touch protected benchmark boss: ${bossId}`);
  }
  const idleFrame = makeAsciiSprite(entityRows, 0);
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const neutral = {};
  for (const d of dirs) neutral[d] = idleFrame;
  const pack = {
    schema: 'KIZUNA_KPACK_RLE_V1',
    packId: `boss_${bossId}`,
    bossId,
    displayName,
    rigArchetype,
    isOrbEntity: false,
    excelStatus: 'EXCEL_SLOT_TBD',
    fallback: false,
    neutralSockets: { GROUND_ANCHOR: { x: 0.5, y: 0.94 }, TORSO: { x: 0.5, y: 0.52 }, RIGHT_HAND: { x: 0.72, y: 0.52 } },
    palette,
    neutral,
    attacks: {},
    projectiles,
    projectileStages: Object.fromEntries(
      Object.entries(projectiles).map(([k, frame]) => [k, { travel: [frame], travelOff: [frame] }])
    ),
    attackAssetIndex: Object.keys(projectiles),
  };
  const bytes = writeJsonAtomic(path.join(PACK_DIR, `boss_${bossId}.kpack.json`), pack);
  return { bossId, bytes, dirs: 8, projCount: Object.keys(projectiles).length };
}

function updateCoreInsectsPack() {
  const filePath = path.join(PACK_DIR, 'core_insects.kpack.json');
  const existing = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  const projectiles = {
    ...(existing.projectiles || {}),
    HORNET_STINGER_BOLT: buildSpearGlyph('>', '=', 0),
    HORNET_VENOM_DART: buildSpearGlyph('>', '-', 5),
    WIDOW_SILK_ORB: buildRadialGlyph('o', '*', 9, 3),
    WIDOW_ACID_GLOB: buildRadialGlyph('#', '+', 7, 1),
    SCARAB_BOULDER_ROLL: buildRadialGlyph('O', '#', 11, 0),
    SCARAB_SHOCK_RING: buildRadialGlyph('=', '*', 9, 2),
  };
  const updated = {
    ...existing,
    schema: existing.schema || 'KIZUNA_KPACK_RLE_V1',
    packId: 'core_insects',
    projectiles,
    attackAssetIndex: Object.keys(projectiles),
  };
  const bytes = writeJsonAtomic(filePath, updated);
  return { bytes, count: Object.keys(existing.entities || {}).length, projCount: Object.keys(projectiles).length };
}

function main() {
  const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
  const secretsInfo = buildCoreSecretsPack();
  const gatekeeperInfo = buildBossPack({
    bossId: 'gatekeeper',
    displayName: 'Sora Gateguard',
    rigArchetype: 'humanoid_guardian',
    palette: ['#a855f7', '#d4a938', '#f8fafc', '#1e293b', '#7c3aed', '#e2e8f0'],
    entityRows: [
      '   /\\   ',
      '  [@@>  ',
      ' /|##|\\ ',
      '  |<>|  ',
      '  /  \\  ',
      ' _/  \\_ ',
    ],
    projectiles: {
      GATE_HALBERD_ARC: buildSpearGlyph('>', '=', 1),
      GATE_SEAL_ORB: buildRadialGlyph('O', '*', 9, 0),
      GATE_MIRROR_SHARD: buildSpearGlyph('>', '*', 2),
      GATE_SANCTUM_BOLT: buildSpearGlyph('>', '-', 4),
    },
  });
  const stormInfo = buildBossPack({
    bossId: 'storm',
    displayName: 'Storm Sovereign',
    rigArchetype: 'tempest_sovereign',
    palette: ['#38bdf8', '#e0f2fe', '#0284c7', '#fde047', '#64748b', '#93c5fd'],
    entityRows: [
      '  ~**~  ',
      ' /<++>\\ ',
      '<|~~~~|>',
      ' \\~**~/ ',
      '  //\\\\  ',
    ],
    projectiles: {
      STORM_LIGHTNING_BOLT: buildSpearGlyph('>', '~', 3),
      STORM_EYE_NOVA: buildRadialGlyph('~', '*', 11, 0),
      STORM_WISP_SQUALL: buildRadialGlyph('+', '.', 7, 1),
      STORM_SKYFALL_BEAM: buildSpearGlyph('>', '#', 3),
    },
  });
  const insectsInfo = updateCoreInsectsPack();

  manifest.generatedAt = new Date().toISOString();
  manifest.packs.core_secrets = secretsInfo;
  manifest.packs.boss_gatekeeper = gatekeeperInfo;
  manifest.packs.boss_storm = stormInfo;
  manifest.packs.core_insects = insectsInfo;

  let totalBytes = 0;
  for (const p of Object.values(manifest.packs)) {
    totalBytes += Number(p?.bytes || 0);
  }
  manifest.totalPackedBytes = totalBytes;
  manifest.totalPackedMB = Number((totalBytes / (1024 * 1024)).toFixed(1));
  writeJsonAtomic(MANIFEST_PATH, manifest);

  console.log('CMP08_BAKED_OK', JSON.stringify({
    core_secrets: secretsInfo,
    boss_gatekeeper: gatekeeperInfo,
    boss_storm: stormInfo,
    core_insects: insectsInfo,
    totalPackedMB: manifest.totalPackedMB,
  }));
}

main();
