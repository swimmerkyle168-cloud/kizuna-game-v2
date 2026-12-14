/**
 * Build-time KIZUNA .kpack Asset Compressor
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { encodePackedFrameToRle, decodeRleFrameToSpans, KPACK_SCHEMA } from '../src/game/kpack_streamer.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const EXPORT_DIR = path.join(ROOT, 'models', 'export');
const PACK_DIR = path.join(ROOT, 'models', 'pack');

const DIRS_8 = ['S', 'SE', 'E', 'NE', 'N', 'NW', 'W', 'SW'];
const FROST_DIR_MAP = {
  S: 'FRONT', SE: 'SOUTHEAST', E: 'LEFT_SIDE', NE: 'NORTHEAST',
  N: 'REAR', NW: 'NORTHWEST', W: 'RIGHT_SIDE', SW: 'SOUTHWEST',
};

function readJsonSafe(filePath) {
  if (!fs.existsSync(filePath)) return null;
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function extractRawPacked(node, fallbackDims = null) {
  if (!node || typeof node !== 'object') return null;
  if (node.cols && node.rows && node.g && node.p) {
    return { cols: node.cols, rows: node.rows, g: node.g, p: node.p, ci: node.ci || [], sockets: node.sockets };
  }
  if (node.ascii_108 && node.ascii_108.g) return { ...node.ascii_108, sockets: node.sockets };
  if (node.ascii_128 && node.ascii_128.g) return { ...node.ascii_128, sockets: node.sockets };
  if (node.ascii?.body?.g) return { cols: node.ascii.cols, rows: node.ascii.rows, ...node.ascii.body, sockets: node.sockets };
  if (node.ascii?.glowFinal?.g) {
    return {
      cols: node.ascii.glowFinal.cols || node.ascii.cols || fallbackDims?.cols,
      rows: node.ascii.glowFinal.rows || node.ascii.rows || fallbackDims?.rows,
      ...node.ascii.glowFinal,
      sockets: node.sockets,
    };
  }
  if (node.ascii?.glowOff?.g) {
    return {
      cols: node.ascii.glowOff.cols || node.ascii.cols || fallbackDims?.cols,
      rows: node.ascii.glowOff.rows || node.ascii.rows || fallbackDims?.rows,
      ...node.ascii.glowOff,
      sockets: node.sockets,
    };
  }
  if (node.glowFinal?.g && (node.glowFinal.cols || fallbackDims?.cols)) {
    return {
      cols: node.glowFinal.cols || fallbackDims.cols,
      rows: node.glowFinal.rows || fallbackDims.rows,
      ...node.glowFinal,
      sockets: node.sockets,
    };
  }
  if (node.g && node.p && (node.cols || fallbackDims?.cols) && (node.rows || fallbackDims?.rows)) {
    return {
      cols: node.cols || fallbackDims.cols,
      rows: node.rows || fallbackDims.rows,
      g: node.g,
      p: node.p,
      ci: node.ci || [],
      sockets: node.sockets,
    };
  }
  return null;
}

function encodeAsciiVariant(asciiNode, variantKey, lookup, palette) {
  if (!asciiNode || !asciiNode[variantKey]?.g) return null;
  const raw = {
    cols: asciiNode[variantKey].cols || asciiNode.cols,
    rows: asciiNode[variantKey].rows || asciiNode.rows,
    ...asciiNode[variantKey],
  };
  if (!raw.cols || !raw.rows) return null;
  return encodePackedFrameToRle(raw, lookup, palette);
}

function encodeFrameList(list, variantKey, lookup, palette) {
  if (!Array.isArray(list)) return [];
  return list
    .map((fr) => encodeAsciiVariant(fr?.ascii || fr, variantKey, lookup, palette))
    .filter(Boolean);
}

function packCoreBundle(name, fixturesList) {
  const palette = [];
  const lookup = new Map();
  const entities = {};

  for (const fx of fixturesList) {
    if (!fx || !fx.id) continue;
    const dirs = {};
    for (const dir of DIRS_8) {
      const raw = extractRawPacked(fx.directions?.[dir]);
      if (raw) dirs[dir] = encodePackedFrameToRle(raw, lookup, palette);
    }
    const poses = {};
    if (fx.pose_directions) {
      for (const [poseKey, dirMap] of Object.entries(fx.pose_directions)) {
        poses[poseKey] = {};
        for (const dir of DIRS_8) {
          const raw = extractRawPacked(dirMap?.[dir]);
          if (raw) poses[poseKey][dir] = encodePackedFrameToRle(raw, lookup, palette);
        }
      }
    }
    entities[fx.id] = {
      id: fx.id,
      displayName: fx.display_name || fx.name || fx.id,
      entityClass: fx.entity_class || 'HERO',
      archetype: fx.archetype || 'athletic_humanoid',
      accentHex: fx.accent_hex || '#facc15',
      glowHex: fx.glow_hex || '#38bdf8',
      fxProfile: fx.fx_profile || null,
      neutralSockets: fx.neutral_sockets || {},
      dirs,
      poses,
    };
  }

  return { schema: KPACK_SCHEMA, packId: name, palette, entities };
}

function buildItemsPack() {
  const rawItems = readJsonSafe(path.join(EXPORT_DIR, 'kizuna_items_ascii_runtime.json'));
  const palette = [];
  const lookup = new Map();
  const items = {};
  const weaponProjectiles = {};
  const specialSpells = {};

  if (rawItems?.items) {
    for (const [id, entry] of Object.entries(rawItems.items)) {
      const heroRaw = extractRawPacked(entry.hero);
      const spinARaw = extractRawPacked(entry.spinA);
      const spinBRaw = extractRawPacked(entry.spinB);
      items[id] = {
        hero: heroRaw ? encodePackedFrameToRle(heroRaw, lookup, palette) : null,
        spinA: spinARaw ? encodePackedFrameToRle(spinARaw, lookup, palette) : null,
        spinB: spinBRaw ? encodePackedFrameToRle(spinBRaw, lookup, palette) : null,
      };
    }
  }
  if (rawItems?.weapon_projectiles) {
    for (const [id, entry] of Object.entries(rawItems.weapon_projectiles)) {
      const r = extractRawPacked(entry);
      if (r) weaponProjectiles[id] = encodePackedFrameToRle(r, lookup, palette);
    }
  }
  if (rawItems?.special_spells) {
    for (const [id, entry] of Object.entries(rawItems.special_spells)) {
      const f0 = extractRawPacked(entry.f0 || entry);
      const f1 = extractRawPacked(entry.f1);
      specialSpells[id] = {
        f0: f0 ? encodePackedFrameToRle(f0, lookup, palette) : null,
        f1: f1 ? encodePackedFrameToRle(f1, lookup, palette) : null,
      };
    }
  }

  return { schema: KPACK_SCHEMA, packId: 'core_items', palette, items, weaponProjectiles, specialSpells };
}

function buildCanonicalBossPack(bossId) {
  const palette = [];
  const lookup = new Map();
  const neutPath = bossId === 'frost'
    ? path.join(EXPORT_DIR, 'frost_revised_neutral_body_v2_runtime.json')
    : path.join(EXPORT_DIR, `${bossId}_neutral_body_v1_runtime.json`);
  const neutJson = readJsonSafe(neutPath);
  const neutral = {};
  if (neutJson?.directions) {
    for (const dir of DIRS_8) {
      const cand = neutJson.directions[dir] || neutJson.directions[FROST_DIR_MAP[dir]];
      const raw = extractRawPacked(cand);
      if (raw) {
        neutral[dir] = encodePackedFrameToRle(raw, lookup, palette);
        if (cand.sockets && !neutral[dir].s) neutral[dir].s = cand.sockets;
      }
    }
  }

  const attacks = {};
  for (const dir of DIRS_8) {
    const atkJson = readJsonSafe(path.join(EXPORT_DIR, `${bossId}_attack_dir_${dir}.json`));
    if (!atkJson?.attack_body_cycles) continue;
    attacks[dir] = {};
    for (const [atkId, cyc] of Object.entries(atkJson.attack_body_cycles)) {
      const frameList = Array.isArray(cyc.frames) ? cyc.frames : Object.values(cyc);
      attacks[dir][atkId] = frameList.map((fr) => {
        const raw = extractRawPacked(fr);
        return raw ? encodePackedFrameToRle(raw, lookup, palette) : null;
      });
    }
  }

  const projectiles = {};
  const projectileStages = {};
  const attackAssetIndex = {};
  if (bossId === 'frost') {
    const f1 = readJsonSafe(path.join(EXPORT_DIR, 'frost_projectile_family1_runtime.json'));
    if (f1) {
      const travel = encodeFrameList(f1.travel_frames, 'glowFinal', lookup, palette);
      const travelOff = encodeFrameList(f1.travel_frames, 'glowOff', lookup, palette);
      const trailOnly = encodeFrameList(f1.travel_frames, 'trailOnly', lookup, palette);
      const formation = encodeFrameList(f1.formation_frames, 'glowFinal', lookup, palette);
      const contact = encodeFrameList(f1.contact_frames, 'glowFinal', lookup, palette);
      const impact = encodeFrameList(f1.impact_frames, 'glowFinal', lookup, palette);
      const residue = encodeFrameList(f1.residue_frames, 'glowFinal', lookup, palette);
      const travel8dir = {};
      if (f1.travel_8dir && typeof f1.travel_8dir === 'object') {
        for (const [dKey, dObj] of Object.entries(f1.travel_8dir)) {
          const frames8 = encodeFrameList(dObj?.frames || [], 'glowFinal', lookup, palette);
          if (frames8.length > 0) travel8dir[dKey] = frames8;
        }
      }
      if (travel[0]) projectiles.F1_BOLT = travel[0];
      projectileStages.F1_BOLT = { formation, travel, travelOff, trailOnly, travel8dir, contact, impact, residue };
      attackAssetIndex.A01 = ['F1_BOLT'];
    }
    const f2 = readJsonSafe(path.join(EXPORT_DIR, 'frost_projectile_family2_orb_runtime.json'));
    if (f2) {
      const travel = encodeFrameList(f2.travel_frames, 'glowFinal', lookup, palette);
      const travelOff = encodeFrameList(f2.travel_frames, 'glowOff', lookup, palette);
      const formation = encodeFrameList(f2.formation_frames, 'glowFinal', lookup, palette);
      const contact = encodeFrameList(f2.contact_frames, 'glowFinal', lookup, palette);
      const shatterPrep = encodeFrameList(f2.shatter_aoe_contract?.shatter_preparation_frames || [], 'glowFinal', lookup, palette);
      const impact = encodeFrameList(f2.impact_frames, 'glowFinal', lookup, palette);
      const shards = encodeFrameList(f2.shard_frames, 'glowFinal', lookup, palette);
      const eightBlueFragments = encodeFrameList(f2.shatter_aoe_contract?.eight_blue_fragments || [], 'glowFinal', lookup, palette);
      const residue = encodeFrameList(f2.residue_frames, 'glowFinal', lookup, palette);
      if (travel[0]) projectiles.F2_ORB = travel[0];
      projectileStages.F2_ORB = {
        formation,
        travel,
        travelOff,
        contact,
        shatterPrep,
        impact,
        shards,
        eightBlueFragments,
        residue,
      };
      attackAssetIndex.A02 = ['F2_ORB'];
    }
  } else {
    const pj = readJsonSafe(path.join(EXPORT_DIR, `${bossId}_projectiles_runtime.json`));
    if (pj?.families) {
      for (const [famKey, fam] of Object.entries(pj.families)) {
        const raw = extractRawPacked(fam, { cols: fam.ascii?.cols, rows: fam.ascii?.rows });
        if (raw) {
          projectiles[famKey] = encodePackedFrameToRle(raw, lookup, palette);
          const atkId = fam.attack_id || famKey.slice(0, 3);
          if (!attackAssetIndex[atkId]) attackAssetIndex[atkId] = [];
          attackAssetIndex[atkId].push(famKey);
          const glowOff = encodeAsciiVariant(fam.ascii, 'glowOff', lookup, palette);
          if (glowOff) {
            projectileStages[famKey] = { travel: [projectiles[famKey]], travelOff: [glowOff] };
          }
        }
      }
    }
  }

  return {
    schema: KPACK_SCHEMA,
    packId: `boss_${bossId}`,
    bossId,
    displayName: neutJson?.display_name || bossId,
    rigArchetype: neutJson?.rig_archetype || 'HUMANOID',
    isOrbEntity: Boolean(neutJson?.is_orb_entity),
    neutralSockets: neutJson?.neutral_sockets || {},
    palette,
    neutral,
    attacks,
    projectiles,
    projectileStages,
    attackAssetIndex,
  };
}

function writePack(fileName, data) {
  const outPath = path.join(PACK_DIR, fileName);
  const json = JSON.stringify(data);
  fs.writeFileSync(outPath, json, 'utf8');
  return Buffer.byteLength(json);
}

function main() {
  fs.mkdirSync(PACK_DIR, { recursive: true });
  const manifest = { schema: KPACK_SCHEMA, generatedAt: new Date().toISOString(), packs: {} };
  let totalPackedBytes = 0;

  const avJson = readJsonSafe(path.join(EXPORT_DIR, 'kizuna_avatars_runtime.json'));
  const heroesPack = packCoreBundle('core_heroes', avJson?.fixtures || []);
  const hBytes = writePack('core_heroes.kpack.json', heroesPack);
  totalPackedBytes += hBytes;
  manifest.packs.core_heroes = { bytes: hBytes, count: Object.keys(heroesPack.entities).length };

  const mobJson = readJsonSafe(path.join(EXPORT_DIR, 'kizuna_mobs_runtime.json'));
  const mobsPack = packCoreBundle('core_mobs', mobJson?.fixtures || []);
  const mBytes = writePack('core_mobs.kpack.json', mobsPack);
  totalPackedBytes += mBytes;
  manifest.packs.core_mobs = { bytes: mBytes, count: Object.keys(mobsPack.entities).length };

  const itemsPack = buildItemsPack();
  const iBytes = writePack('core_items.kpack.json', itemsPack);
  totalPackedBytes += iBytes;
  manifest.packs.core_items = { bytes: iBytes, count: Object.keys(itemsPack.items).length };

  const insJson = readJsonSafe(path.join(EXPORT_DIR, 'forge_insect_bosses_runtime.json'));
  const insPack = packCoreBundle('core_insects', insJson?.fixtures || []);
  const insBytes = writePack('core_insects.kpack.json', insPack);
  totalPackedBytes += insBytes;
  manifest.packs.core_insects = { bytes: insBytes, count: Object.keys(insPack.entities).length };

  const CANONICAL_25 = [
    'frost', 'lina_reverse', 'moonhowl', 'isoka', 'ronin', 'brinebeard', 'conductor', 'vespa',
    'bananqueen', 'dreadnot', 'gargantua', 'hollowwarden', 'honeybear', 'indie', 'leviathan',
    'librarian', 'pip', 'pop', 'porkking', 'sora', 'starweaver', 'sugarplum', 'thorndjinn',
    'timeoracle', 'wobble',
  ];

  for (const bossId of CANONICAL_25) {
    const pack = buildCanonicalBossPack(bossId);
    const bytes = writePack(`boss_${bossId}.kpack.json`, pack);
    totalPackedBytes += bytes;
    manifest.packs[`boss_${bossId}`] = {
      bossId,
      bytes,
      dirs: Object.keys(pack.attacks).length,
      projCount: Object.keys(pack.projectiles).length,
    };
  }

  const gPack = readJsonSafe(path.join(PACK_DIR, 'boss_gargantua.kpack.json'));
  const dec = decodeRleFrameToSpans(gPack.attacks.S.A01[0], gPack.palette);
  if (!dec || dec.spans.length === 0) throw new Error('Round-trip verification failed');

  manifest.totalPackedBytes = totalPackedBytes;
  manifest.totalPackedMB = Number((totalPackedBytes / (1024 * 1024)).toFixed(2));
  fs.writeFileSync(path.join(PACK_DIR, 'pack_manifest.json'), JSON.stringify(manifest, null, 2), 'utf8');
  console.log(`Built ${Object.keys(manifest.packs).length} .kpack files (${manifest.totalPackedMB} MB)`);
}

main();
