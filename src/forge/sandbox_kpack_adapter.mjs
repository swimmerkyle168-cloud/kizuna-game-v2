/**
 * Live .kpack.json → KIZUNA_CREATOR_SANDBOX.html frame adapter.
 * Converts RLE boss packs (27 individual boss_*.kpack.json + 3 core_insects.kpack.json entities)
 * and the companion boss_projectiles_hd_ascii.kpack.json into the exact { cols, rows, g, p, ci }
 * format consumed by bakeGlyphTile10Part in KIZUNA_CREATOR_SANDBOX.html.
 *
 * Pure ES module (zero Node imports) so it runs identically in browser and Node tests.
 */

export const DIR8 = ['S', 'SE', 'E', 'NE', 'N', 'NW', 'W', 'SW'];

export const DIR_COMPASS_MAP = {
  S: 'FRONT',
  SE: 'SOUTHEAST',
  E: 'LEFT_SIDE',
  NE: 'NORTHEAST',
  N: 'REAR',
  NW: 'NORTHWEST',
  W: 'RIGHT_SIDE',
  SW: 'SOUTHWEST',
};

export const INSECT_ENTITY_IDS = new Set([
  'forge_crimson_hornet',
  'forge_broodmother_widow',
  'forge_scarab_juggernaut',
]);

export const BOSS_PACK_ID_ALIASES = {
  lina: 'lina_reverse',
  infernal_lina: 'lina_reverse',
  lina_reverse: 'lina_reverse',
  moonhowl: 'moonhowl',
  moon: 'moonhowl',
  frost: 'frost',
  sora: 'sora',
  gateguard: 'gatekeeper',
  gatekeeper: 'gatekeeper',
  storm: 'storm',
};

/**
 * Resolves any Sandbox boss alias into its live pack key + canonical bossId.
 */
export function resolveBossPackInfo(rawBossId) {
  const clean = String(rawBossId || '').trim();
  if (!clean) return null;
  if (INSECT_ENTITY_IDS.has(clean)) {
    return {
      bossId: clean,
      canonicalId: clean,
      packKey: 'core_insects',
      entityId: clean,
      isInsectEntity: true,
    };
  }
  const canonical = BOSS_PACK_ID_ALIASES[clean] || clean;
  return {
    bossId: clean,
    canonicalId: canonical,
    packKey: `boss_${canonical}`,
    entityId: null,
    isInsectEntity: false,
  };
}

/**
 * Decodes an RLE frame ({ c, r, rows }) + palette string[] into the Sandbox's
 * packed format: { cols, rows, g, p, ci } where ci.length === non-space count in g.
 */
export function rleToSandboxPacked(rle, palette = [], fallbackSockets = null) {
  if (!rle || !Number.isFinite(Number(rle.c)) || !Number.isFinite(Number(rle.r)) || !Array.isArray(rle.rows)) {
    return null;
  }
  const cols = Math.max(1, Math.floor(Number(rle.c)));
  const rows = Math.max(1, Math.floor(Number(rle.r)));
  const total = cols * rows;
  const chars = new Array(total).fill(' ');
  const palIdxGrid = new Int32Array(total);
  palIdxGrid.fill(-1);

  const srcPalette = Array.isArray(palette) && palette.length > 0 ? palette : ['#f8fafc'];
  const fallbackIdx = 0;

  for (let ri = 0; ri < rle.rows.length; ri++) {
    const entry = rle.rows[ri];
    if (!Array.isArray(entry) || entry.length < 2) continue;
    const rowIdx = Math.floor(Number(entry[0]));
    const spec = entry[1];
    if (rowIdx < 0 || rowIdx >= rows || typeof spec !== 'string' || !spec) continue;
    const rowOffset = rowIdx * cols;

    const segs = spec.split('\t');
    for (let si = 0; si < segs.length; si++) {
      const seg = segs[si];
      const i1 = seg.indexOf(':');
      if (i1 === -1) continue;
      const i2 = seg.indexOf(':', i1 + 1);
      if (i2 === -1) continue;
      const colStart = Math.floor(Number(seg.slice(0, i1)));
      const rawPi = Number(seg.slice(i1 + 1, i2));
      const pIdx = Number.isFinite(rawPi) && rawPi >= 0 && rawPi < srcPalette.length ? Math.floor(rawPi) : fallbackIdx;
      const text = seg.slice(i2 + 1);
      for (let k = 0; k < text.length; k++) {
        const col = colStart + k;
        if (col < 0 || col >= cols) continue;
        const ch = text[k];
        if (ch === ' ') continue;
        const pos = rowOffset + col;
        chars[pos] = ch;
        palIdxGrid[pos] = pIdx;
      }
    }
  }

  // Build compacted palette + flat ci array strictly matching non-space chars in g
  const compactPalette = [];
  const remap = new Map();
  const ci = [];
  for (let i = 0; i < total; i++) {
    if (chars[i] === ' ') continue;
    const srcIdx = palIdxGrid[i] >= 0 ? palIdxGrid[i] : 0;
    let outIdx = remap.get(srcIdx);
    if (outIdx === undefined) {
      outIdx = compactPalette.length;
      remap.set(srcIdx, outIdx);
      compactPalette.push(srcPalette[srcIdx] || '#f8fafc');
    }
    ci.push(outIdx);
  }

  if (compactPalette.length === 0) compactPalette.push('#f8fafc');

  const sockets = rle.s || rle.sockets || fallbackSockets || null;
  return {
    cols,
    rows,
    g: chars.join(''),
    p: compactPalette,
    ci,
    occupied: ci.length,
    ...(sockets ? { sockets } : {}),
  };
}

function wrapFrameAsSandboxCycleItem(packed, frameIndex = 0, attackId = 'A01') {
  return {
    frame_index: frameIndex,
    attack_id: attackId,
    ...(packed.sockets ? { sockets: packed.sockets } : {}),
    ascii: {
      cols: packed.cols,
      rows: packed.rows,
      g: packed.g,
      p: packed.p,
      ci: packed.ci,
      ...(packed.sockets ? { sockets: packed.sockets } : {}),
      body: {
        g: packed.g,
        p: packed.p,
        ci: packed.ci,
        ...(packed.sockets ? { sockets: packed.sockets } : {}),
      },
    },
  };
}

/**
 * Converts a raw boss .kpack.json (or core_insects.kpack.json entity) plus optional
 * HD-ASCII companion projectile pack into the complete data bundle expected by
 * KIZUNA_CREATOR_SANDBOX.html.
 */
export function convertBossKpackToSandboxBundle(rawBossId, rawPack, hdPack = null) {
  const info = resolveBossPackInfo(rawBossId);
  if (!info || !rawPack || typeof rawPack !== 'object') return null;

  const palette = Array.isArray(rawPack.palette) ? rawPack.palette : ['#f8fafc'];
  const directions = {};
  const dirCycles = {};

  if (info.isInsectEntity) {
    const entity = rawPack.entities?.[info.entityId];
    if (!entity) return null;

    // Neutral directions come from entity.dirs[dir] (fallback to poses.idle[dir])
    let fallbackPacked = null;
    for (const d of DIR8) {
      const rle = entity.dirs?.[d] || entity.poses?.idle?.[d] || null;
      const packed = rleToSandboxPacked(rle, palette);
      if (packed) {
        if (!fallbackPacked) fallbackPacked = packed;
        directions[d] = packed;
        const compassKey = DIR_COMPASS_MAP[d];
        if (compassKey) {
          directions[compassKey] = {
            ascii_108: packed,
            ascii_128: packed,
            cols: packed.cols,
            rows: packed.rows,
          };
        }
      }
    }
    if (fallbackPacked) {
      for (const d of DIR8) {
        if (!directions[d]) directions[d] = fallbackPacked;
        const compassKey = DIR_COMPASS_MAP[d];
        if (compassKey && !directions[compassKey]) {
          directions[compassKey] = {
            ascii_108: fallbackPacked,
            ascii_128: fallbackPacked,
            cols: fallbackPacked.cols,
            rows: fallbackPacked.rows,
          };
        }
      }
    }

    // Build 16-frame attack cycles from idle -> windup -> active -> idle poses
    const poseOrder = [
      'idle', 'windup', 'windup', 'windup', 'windup', 'windup',
      'active', 'active', 'active', 'active', 'active', 'active',
      'windup', 'idle', 'idle', 'idle',
    ];
    for (const d of DIR8) {
      const cycle = [];
      for (let fi = 0; fi < poseOrder.length; fi++) {
        const poseName = poseOrder[fi];
        const poseRle = entity.poses?.[poseName]?.[d] || entity.dirs?.[d] || null;
        const packed = rleToSandboxPacked(poseRle, palette) || fallbackPacked;
        if (packed) cycle.push(wrapFrameAsSandboxCycleItem(packed, fi, 'A01'));
      }
      const attack_body_cycles = {};
      for (let ai = 1; ai <= 7; ai++) {
        attack_body_cycles[`A0${ai}`] = cycle;
      }
      dirCycles[d] = { attack_body_cycles };
    }
  } else {
    // Standard single-boss pack: neutral[dir], attacks[dir][A01..A07] = RleFrame[]
    let fallbackPacked = null;
    for (const d of DIR8) {
      const rle = rawPack.neutral?.[d] || null;
      const neutralDirSockets = rawPack.neutralSockets?.[d] || rawPack.neutralSockets?.S || null;
      const packed = rleToSandboxPacked(rle, palette, neutralDirSockets);
      if (packed) {
        if (!fallbackPacked) fallbackPacked = packed;
        directions[d] = packed;
        const compassKey = DIR_COMPASS_MAP[d];
        if (compassKey) {
          directions[compassKey] = {
            ascii_108: packed,
            ascii_128: packed,
            cols: packed.cols,
            rows: packed.rows,
          };
        }
      }
    }
    if (fallbackPacked) {
      for (const d of DIR8) {
        if (!directions[d]) directions[d] = fallbackPacked;
        const compassKey = DIR_COMPASS_MAP[d];
        if (compassKey && !directions[compassKey]) {
          directions[compassKey] = {
            ascii_108: fallbackPacked,
            ascii_128: fallbackPacked,
            cols: fallbackPacked.cols,
            rows: fallbackPacked.rows,
          };
        }
      }
    }

    for (const d of DIR8) {
      const srcDirAttacks = rawPack.attacks?.[d] || rawPack.attacks?.S || null;
      const attack_body_cycles = {};
      let maxAtkCols = fallbackPacked?.cols || 128;
      let maxAtkRows = fallbackPacked?.rows || 74;
      if (srcDirAttacks && typeof srcDirAttacks === 'object') {
        for (const [atkId, frames] of Object.entries(srcDirAttacks)) {
          if (!Array.isArray(frames) || frames.length === 0) continue;
          const packedCycle = [];
          for (let fi = 0; fi < frames.length; fi++) {
            const p = rleToSandboxPacked(frames[fi], palette);
            if (p) {
              if (p.cols > maxAtkCols) maxAtkCols = p.cols;
              if (p.rows > maxAtkRows) maxAtkRows = p.rows;
              packedCycle.push(wrapFrameAsSandboxCycleItem(p, fi, atkId));
            }
          }
          if (packedCycle.length > 0) attack_body_cycles[atkId] = packedCycle;
        }
      }
      if (!attack_body_cycles.A01 && fallbackPacked) {
        attack_body_cycles.A01 = [wrapFrameAsSandboxCycleItem(fallbackPacked, 0, 'A01')];
      }
      dirCycles[d] = {
        attack_body_cycles,
        atk_render_size: [maxAtkCols * 4, maxAtkRows * 6],
        atk_grid_size: [maxAtkCols, maxAtkRows],
      };
    }
  }

  const baseDir = dirCycles.S || dirCycles.E || Object.values(dirCycles)[0] || {
    attack_body_cycles: {},
    atk_render_size: [512, 444],
    atk_grid_size: [128, 74],
  };
  const calRuntime = {
    attack_body_cycles: baseDir.attack_body_cycles || {},
    atk_render_size: baseDir.atk_render_size || [512, 444],
    atk_grid_size: baseDir.atk_grid_size || [128, 74],
    frost_bolt_attack: baseDir.attack_body_cycles?.A01 || [],
  };

  // Legacy projectiles from rawPack
  const legacyByKey = {};
  const legacyByAttack = {};
  if (rawPack.projectiles && typeof rawPack.projectiles === 'object') {
    for (const [sKey, rle] of Object.entries(rawPack.projectiles)) {
      const packed = rleToSandboxPacked(rle, palette);
      if (!packed) continue;
      legacyByKey[sKey] = packed;
      const m = /^A0([1-7])/.exec(sKey);
      if (m && !legacyByAttack[`A0${m[1]}`]) legacyByAttack[`A0${m[1]}`] = packed;
    }
  }

  // Companion HD-ASCII projectiles
  const hdByAttack = {};
  const hdBySpriteKey = {};
  if (hdPack && typeof hdPack === 'object') {
    const hdPal = Array.isArray(hdPack.palette) ? hdPack.palette : palette;
    const bossHd = hdPack.byBossAttack?.[info.canonicalId] || hdPack.byBossAttack?.[info.bossId] || null;
    if (bossHd && typeof bossHd === 'object') {
      for (const [atkId, entry] of Object.entries(bossHd)) {
        const packed = rleToSandboxPacked(entry, hdPal);
        if (!packed) continue;
        hdByAttack[atkId] = {
          ...packed,
          displayLabel: entry.displayLabel || atkId,
          archetype: entry.archetype || 'orb',
          spriteKey: entry.spriteKey || null,
          cellW: entry.cellW || 1.65,
          cellH: entry.cellH || 2.55,
        };
        if (entry.spriteKey) hdBySpriteKey[entry.spriteKey] = hdByAttack[atkId];
      }
    }
  }

  const sNeutral = directions.S || Object.values(directions)[0] || null;
  const sGaCell = rawPack.neutralSockets?.S?.GROUND_ANCHOR?.cell || sNeutral?.sockets?.GROUND_ANCHOR?.cell || null;
  const sCols = Math.max(1, Number(sNeutral?.cols) || 128);
  const sRows = Math.max(1, Number(sNeutral?.rows) || 74);
  const neutralVcl = Array.isArray(sGaCell)
    ? {
        norm_x: sGaCell[0] / sCols,
        norm_feet_y: sGaCell[1] / sRows,
        norm_core_y: Math.max(0.25, (sGaCell[1] / sRows) * 0.54),
      }
    : undefined;

  return {
    bossId: info.bossId,
    canonicalId: info.canonicalId,
    packKey: info.packKey,
    entityId: info.entityId,
    isInsectEntity: info.isInsectEntity,
    palette,
    neutral: {
      schema: 'kizuna_sandbox_live_kpack_v1',
      boss_id: info.canonicalId,
      pack_key: info.packKey,
      display_name: rawPack.displayName || rawPack.entities?.[info.entityId]?.displayName || info.canonicalId,
      body_authority_version: 'LIVE_KPACK_V1',
      ...(neutralVcl ? { visual_centerline: neutralVcl } : {}),
      directions,
    },
    calRuntime,
    dirCycles,
    projectiles: {
      schema: 'kizuna_sandbox_legacy_projectiles_v1',
      byKey: legacyByKey,
      byAttack: legacyByAttack,
      ...legacyByKey,
    },
    hdProjectiles: {
      schema: 'kizuna_sandbox_hd_projectiles_v1',
      byAttack: hdByAttack,
      bySpriteKey: hdBySpriteKey,
    },
    rawPack,
  };
}

// ---------------------------------------------------------------------------
// Browser Runtime Loader & Cache
// ---------------------------------------------------------------------------
const _rawPackCache = new Map();
const _rawPackInflight = new Map();
const _neutralRawCache = new Map();
const _neutralInflight = new Map();
const _bundleCache = new Map();
const _neutralBundleCache = new Map();
let _hdPackCache = null;
let _hdPackInflight = null;
let _boss30NeutralsCache = null;
let _boss30NeutralsInflight = null;

async function fetchJsonSafe(url) {
  const res = await fetch(url, { credentials: 'same-origin' });
  if (!res.ok) return null;
  return res.json();
}

export async function loadHdAsciiProjectilePack() {
  if (_hdPackCache) return _hdPackCache;
  if (_hdPackInflight) return _hdPackInflight;
  _hdPackInflight = fetchJsonSafe('/models/pack/boss_projectiles_hd_ascii.kpack.json')
    .then((data) => {
      if (data && data.byBossAttack) _hdPackCache = data;
      return _hdPackCache;
    })
    .catch(() => null)
    .finally(() => {
      _hdPackInflight = null;
    });
  return _hdPackInflight;
}

export function getCachedHdAsciiProjectilePack() {
  return _hdPackCache;
}

export async function loadBoss30NeutralsPack() {
  if (_boss30NeutralsCache) return _boss30NeutralsCache;
  if (_boss30NeutralsInflight) return _boss30NeutralsInflight;
  _boss30NeutralsInflight = fetchJsonSafe('/models/pack/boss_30_neutrals.kpack.json')
    .then((data) => {
      if (data && typeof data === 'object') {
        _boss30NeutralsCache = data;
        for (const [k, v] of Object.entries(data)) {
          if (k === 'bakePitchDeg' || !v || typeof v !== 'object') continue;
          if (k === 'core_insects' && v.entities) {
            for (const eid of Object.keys(v.entities)) {
              _neutralRawCache.set(`core_insects:${eid}`, v);
            }
          } else {
            _neutralRawCache.set(`${k}:${k.replace(/^boss_/, '')}`, v);
          }
        }
      }
      return _boss30NeutralsCache;
    })
    .catch(() => null)
    .finally(() => {
      _boss30NeutralsInflight = null;
    });
  return _boss30NeutralsInflight;
}

async function fetchRawPack(packKey) {
  if (_rawPackCache.has(packKey)) return _rawPackCache.get(packKey);
  if (_rawPackInflight.has(packKey)) return _rawPackInflight.get(packKey);
  const p = fetchJsonSafe(`/models/pack/${packKey}.kpack.json`)
    .then((data) => {
      if (data) _rawPackCache.set(packKey, data);
      return data;
    })
    .catch(() => null)
    .finally(() => {
      _rawPackInflight.delete(packKey);
    });
  _rawPackInflight.set(packKey, p);
  return p;
}

export async function fetchNeutralBossPack(rawBossId) {
  const info = resolveBossPackInfo(rawBossId);
  if (!info) return null;
  if (_rawPackCache.has(info.packKey)) return _rawPackCache.get(info.packKey);

  const nKey = `${info.packKey}:${info.canonicalId}`;
  if (_neutralRawCache.has(nKey)) return _neutralRawCache.get(nKey);
  if (_neutralInflight.has(nKey)) return _neutralInflight.get(nKey);

  const p = fetchJsonSafe(`/api/sandbox/boss-neutral/${encodeURIComponent(info.bossId)}`)
    .then((data) => {
      if (data && (data.neutral || data.entities)) {
        _neutralRawCache.set(nKey, data);
        return data;
      }
      return null;
    })
    .catch(() => null)
    .then((data) => data || fetchRawPack(info.packKey))
    .finally(() => {
      _neutralInflight.delete(nKey);
    });
  _neutralInflight.set(nKey, p);
  return p;
}

export async function loadBossPackForSandbox(rawBossId, options = {}) {
  const info = resolveBossPackInfo(rawBossId);
  if (!info) return null;

  const cacheKey = `${info.packKey}:${info.canonicalId}`;
  if (_bundleCache.has(cacheKey)) return _bundleCache.get(cacheKey);

  if (options && options.neutralOnly) {
    if (_neutralBundleCache.has(cacheKey)) return _neutralBundleCache.get(cacheKey);
    const neutralRaw = await fetchNeutralBossPack(rawBossId);
    if (!neutralRaw) return null;
    const bundle = convertBossKpackToSandboxBundle(rawBossId, neutralRaw, null);
    if (bundle) {
      bundle.isNeutralOnly = true;
      _neutralBundleCache.set(cacheKey, bundle);
    }
    return bundle;
  }

  const [rawPack, hdPack] = await Promise.all([
    fetchRawPack(info.packKey),
    loadHdAsciiProjectilePack(),
  ]);
  if (!rawPack) return null;

  const bundle = convertBossKpackToSandboxBundle(rawBossId, rawPack, hdPack);
  if (bundle) _bundleCache.set(cacheKey, bundle);
  return bundle;
}

export function convertEntityPackToSandboxFixtures(rawPack, options = {}) {
  if (!rawPack || typeof rawPack !== 'object' || !rawPack.entities || typeof rawPack.entities !== 'object') {
    return [];
  }
  const palette = Array.isArray(rawPack.palette) && rawPack.palette.length > 0 ? rawPack.palette : ['#f8fafc'];
  const entityClass = options.entityClass || null;
  const flagKey = options.flagKey || null;
  const out = [];

  for (const [entryKey, entity] of Object.entries(rawPack.entities)) {
    if (!entity || typeof entity !== 'object') continue;
    const id = String(entity.id || entryKey);
    const directions = {};
    let fallbackPacked = null;

    for (const d of DIR8) {
      const dirSocket = entity.neutralSockets?.[d] || entity.neutralSockets?.S || null;
      const rle = entity.dirs?.[d] || entity.poses?.idle?.[d] || null;
      const packed = rleToSandboxPacked(rle, palette, dirSocket);
      if (packed) {
        if (!fallbackPacked) fallbackPacked = packed;
        directions[d] = packed;
        const compassKey = DIR_COMPASS_MAP[d];
        if (compassKey) {
          directions[compassKey] = {
            ascii_108: packed,
            ascii_128: packed,
            cols: packed.cols,
            rows: packed.rows,
          };
        }
      }
    }

    if (!fallbackPacked) continue;
    for (const d of DIR8) {
      if (!directions[d]) directions[d] = fallbackPacked;
      const compassKey = DIR_COMPASS_MAP[d];
      if (compassKey && !directions[compassKey]) {
        directions[compassKey] = {
          ascii_108: fallbackPacked,
          ascii_128: fallbackPacked,
          cols: fallbackPacked.cols,
          rows: fallbackPacked.rows,
        };
      }
    }

    const pose_directions = {};
    if (entity.poses && typeof entity.poses === 'object') {
      for (const [poseName, poseDirs] of Object.entries(entity.poses)) {
        if (!poseDirs || typeof poseDirs !== 'object') continue;
        const mappedPose = {};
        let poseFallback = null;
        for (const d of DIR8) {
          const packed = rleToSandboxPacked(poseDirs[d], palette);
          if (packed) {
            if (!poseFallback) poseFallback = packed;
            mappedPose[d] = packed;
          }
        }
        if (poseFallback) {
          for (const d of DIR8) {
            if (!mappedPose[d]) mappedPose[d] = poseFallback;
          }
          pose_directions[poseName] = mappedPose;
        }
      }
    }

    const sPacked = directions.S || fallbackPacked;
    const sCols = Math.max(1, Number(sPacked.cols) || 128);
    const sRows = Math.max(1, Number(sPacked.rows) || 74);
    const gaCell = entity.neutralSockets?.S?.GROUND_ANCHOR?.cell || sPacked.sockets?.GROUND_ANCHOR?.cell || null;
    const spineCol = Array.isArray(gaCell) && Number.isFinite(Number(gaCell[0]))
      ? Number(gaCell[0])
      : Math.round(sCols * 0.5);
    const feetRow = Array.isArray(gaCell) && Number.isFinite(Number(gaCell[1]))
      ? Number(gaCell[1])
      : Math.round(sRows * 0.88);

    const fixture = {
      id,
      name: entity.displayName || id,
      display_name: entity.displayName || id,
      entity_class: entity.entityClass || entityClass || 'BOSS',
      archetype: entity.archetype || 'custom_3d',
      accent_hex: entity.accentHex || '#38bdf8',
      glow_hex: entity.glowHex || entity.accentHex || '#38bdf8',
      mob_key: id.replace(/^mob_/, ''),
      projectile_key: entity.projectileKey || null,
      visual_centerline: {
        spine_col: spineCol,
        feet_row: feetRow,
        norm_x: spineCol / sCols,
        norm_feet_y: feetRow / sRows,
        norm_core_y: Math.max(0.25, (feetRow / sRows) * 0.54),
      },
      directions,
      pose_directions,
    };
    if (flagKey) fixture[flagKey] = true;
    out.push(fixture);
  }
  return out;
}

export function convertItemsKpackToSandboxPack(rawItemsPack) {
  if (!rawItemsPack || typeof rawItemsPack !== 'object' || !rawItemsPack.items) return null;
  const palette = Array.isArray(rawItemsPack.palette) && rawItemsPack.palette.length > 0
    ? rawItemsPack.palette
    : ['#f8fafc'];

  const items = {};
  for (const [itemType, angles] of Object.entries(rawItemsPack.items || {})) {
    if (!angles || typeof angles !== 'object') continue;
    const angleOut = {};
    for (const [angleKey, rle] of Object.entries(angles)) {
      const packed = rleToSandboxPacked(rle, palette);
      if (packed) angleOut[angleKey] = packed;
    }
    if (Object.keys(angleOut).length > 0) items[itemType] = angleOut;
  }

  const weapon_projectiles = {};
  for (const [wpType, rle] of Object.entries(rawItemsPack.weaponProjectiles || {})) {
    const packed = rleToSandboxPacked(rle, palette);
    if (packed) weapon_projectiles[wpType] = packed;
  }

  const special_spells = {};
  for (const [spellKey, frames] of Object.entries(rawItemsPack.specialSpells || {})) {
    if (!frames || typeof frames !== 'object') continue;
    const f0 = rleToSandboxPacked(frames.f0, palette);
    const f1 = rleToSandboxPacked(frames.f1 || frames.f0, palette);
    if (f0) {
      special_spells[spellKey] = { f0, f1: f1 || f0 };
    }
  }

  return {
    schema: rawItemsPack.schema || 'kizuna_core_items_kpack_v1',
    packId: rawItemsPack.packId || 'core_items',
    items,
    weapon_projectiles,
    special_spells,
  };
}

let _coreFixturesBundlePromise = null;
let _coreFixturesBundleCache = null;

export async function loadCoreFixturesBundleForSandbox() {
  if (_coreFixturesBundleCache) return _coreFixturesBundleCache;
  if (_coreFixturesBundlePromise) return _coreFixturesBundlePromise;
  _coreFixturesBundlePromise = Promise.all([
    fetchRawPack('core_insects'),
    fetchRawPack('core_heroes'),
    fetchRawPack('core_mobs'),
    fetchRawPack('core_items'),
  ])
    .then(([insectsRaw, heroesRaw, mobsRaw, itemsRaw]) => {
      const bundle = {
        creatures: insectsRaw
          ? convertEntityPackToSandboxFixtures(insectsRaw, { entityClass: 'BOSS', flagKey: '_builtinCreatureBoss' })
          : [],
        heroes: heroesRaw
          ? convertEntityPackToSandboxFixtures(heroesRaw, { entityClass: 'HERO', flagKey: '_builtinHeroAvatar' })
          : [],
        mobs: mobsRaw
          ? convertEntityPackToSandboxFixtures(mobsRaw, { entityClass: 'MOB', flagKey: '_builtinDungeonMob' })
          : [],
        d2ItemsAsciiPack: itemsRaw ? convertItemsKpackToSandboxPack(itemsRaw) : null,
      };
      if (bundle.creatures.length || bundle.heroes.length || bundle.mobs.length || bundle.d2ItemsAsciiPack) {
        _coreFixturesBundleCache = bundle;
      }
      return bundle;
    })
    .catch(() => ({ creatures: [], heroes: [], mobs: [], d2ItemsAsciiPack: null }))
    .finally(() => {
      _coreFixturesBundlePromise = null;
    });
  return _coreFixturesBundlePromise;
}

export function getCachedBossBundleForSandbox(rawBossId) {
  const info = resolveBossPackInfo(rawBossId);
  if (!info) return null;
  return _bundleCache.get(`${info.packKey}:${info.canonicalId}`) || null;
}

export function getCachedRawPack(packKey) {
  return _rawPackCache.get(packKey) || null;
}

if (typeof window !== 'undefined') {
  window.__KIZUNA_SANDBOX_KPACK__ = {
    DIR8,
    DIR_COMPASS_MAP,
    resolveBossPackInfo,
    rleToSandboxPacked,
    convertBossKpackToSandboxBundle,
    convertEntityPackToSandboxFixtures,
    convertItemsKpackToSandboxPack,
    loadBossPackForSandbox,
    loadBoss30NeutralsPack,
    fetchNeutralBossPack,
    loadCoreFixturesBundleForSandbox,
    loadHdAsciiProjectilePack,
    getCachedHdAsciiProjectilePack,
    getCachedBossBundleForSandbox,
    getCachedRawPack,
    fetchRawPack,
  };
  // Warm HD-ASCII companion pack immediately in the background
  loadHdAsciiProjectilePack().catch(() => {});
}
