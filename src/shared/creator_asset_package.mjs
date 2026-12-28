/**
 * ANVIL2D / KIZUNA — Unified Offline-First CreatorAssetPackage Schema (v1.0.0)
 *
 * Single consistent package envelope for all 10 asset types:
 *   BOSS | CHARACTER | MOB | ITEM | WEAPON | ARMOUR | SPRITE | SPELL | PROJECTILE | ENVIRONMENT_OBJECT
 *
 * Pure ES module safe in both Browser (offline / IndexedDB / Sandbox / Forge) and Node.js (CLI / tests).
 * Uses canonical sorted-key JSON + real FIPS 180-4 SHA-256 per section so checksums are
 * 100% deterministic across offline file://, http://127.0.0.1, HTTPS, and Node.js.
 */

import {
  BAKE_PITCH_DEG,
  BASE_BOSS_SCALE,
  FROST_VISIBLE_BODY_BENCHMARK,
  HERO_TARGET_FROST_RATIO,
} from './projection_38deg.mjs';
import { MASTER_233_ITEMS_CATALOG } from './kizuna_items_db_233.mjs';

export const CREATOR_ASSET_PACKAGE_SCHEMA_VERSION = '1.0.0';
export const CREATOR_ASSET_PACKAGE_FORMAT = 'ANVIL2D_CREATOR_ASSET_PACKAGE';
export const CREATOR_ASSET_PACKAGE_EXT = '.anvilpkg.json';

export const CREATOR_ASSET_TYPES = Object.freeze([
  'BOSS',
  'CHARACTER',
  'MOB',
  'ITEM',
  'WEAPON',
  'ARMOUR',
  'SPRITE',
  'SPELL',
  'PROJECTILE',
  'ENVIRONMENT_OBJECT',
]);

export const CREATOR_ASSET_TYPE_LABELS = Object.freeze({
  BOSS: 'Boss',
  CHARACTER: 'Character',
  MOB: 'Mob',
  ITEM: 'Item',
  WEAPON: 'Weapon',
  ARMOUR: 'Armour',
  SPRITE: 'Sprite',
  SPELL: 'Spell',
  PROJECTILE: 'Projectile',
  ENVIRONMENT_OBJECT: 'Environment Object',
});

export const HASHED_PACKAGE_SECTIONS = Object.freeze([
  'sourceRecipe',
  'components',
  'materials',
  'rig',
  'animations',
  'sockets',
  'attacks',
  'projectiles',
  'telegraphs',
  'creatorEdits',
  'reviewNotes',
  'dependencies',
]);

const CANONICAL_ITEM_ID_SET = new Set(MASTER_233_ITEMS_CATALOG.map((it) => it.id));

/* ============================================================================
 * 1. DETERMINISTIC CANONICAL JSON & PURE-JS FIPS 180-4 SHA-256 (ZERO DEPS)
 * ============================================================================ */

export function canonicalStringify(value) {
  if (value === null || value === undefined) return 'null';
  if (typeof value === 'boolean') return value ? 'true' : 'false';
  if (typeof value === 'number') return Number.isFinite(value) ? JSON.stringify(value) : 'null';
  if (typeof value === 'string') return JSON.stringify(value);
  if (Array.isArray(value)) {
    return `[${value.map((item) => canonicalStringify(item)).join(',')}]`;
  }
  if (typeof value === 'object') {
    const keys = Object.keys(value)
      .filter((k) => value[k] !== undefined)
      .sort();
    const parts = keys.map((k) => `${JSON.stringify(k)}:${canonicalStringify(value[k])}`);
    return `{${parts.join(',')}}`;
  }
  return 'null';
}

const SHA256_K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

function utf8Bytes(str) {
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(str);
  }
  const bytes = [];
  for (let i = 0; i < str.length; i++) {
    let code = str.charCodeAt(i);
    if (code < 0x80) bytes.push(code);
    else if (code < 0x800) {
      bytes.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f));
    } else if (code >= 0xd800 && code <= 0xdbff && i + 1 < str.length) {
      const next = str.charCodeAt(++i);
      code = 0x10000 + (((code & 0x3ff) << 10) | (next & 0x3ff));
      bytes.push(
        0xf0 | (code >> 18),
        0x80 | ((code >> 12) & 0x3f),
        0x80 | ((code >> 6) & 0x3f),
        0x80 | (code & 0x3f)
      );
    } else {
      bytes.push(0xe0 | (code >> 12), 0x80 | ((code >> 6) & 0x3f), 0x80 | (code & 0x3f));
    }
  }
  return new Uint8Array(bytes);
}

export function sha256HexSync(input) {
  const str = typeof input === 'string' ? input : canonicalStringify(input);
  const data = utf8Bytes(str);
  const bitLen = data.length * 8;
  const paddedLen = (((data.length + 9 + 63) >> 6) << 6);
  const buf = new Uint8Array(paddedLen);
  buf.set(data);
  buf[data.length] = 0x80;
  const view = new DataView(buf.buffer);
  const hiBits = Math.floor(bitLen / 0x100000000);
  const loBits = bitLen >>> 0;
  view.setUint32(paddedLen - 8, hiBits, false);
  view.setUint32(paddedLen - 4, loBits, false);

  let h0 = 0x6a09e667;
  let h1 = 0xbb67ae85;
  let h2 = 0x3c6ef372;
  let h3 = 0xa54ff53a;
  let h4 = 0x510e527f;
  let h5 = 0x9b05688c;
  let h6 = 0x1f83d9ab;
  let h7 = 0x5be0cd19;

  const w = new Uint32Array(64);
  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i++) {
      w[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i++) {
      const s0 = ((w[i - 15] >>> 7) | (w[i - 15] << 25)) ^ ((w[i - 15] >>> 18) | (w[i - 15] << 14)) ^ (w[i - 15] >>> 3);
      const s1 = ((w[i - 2] >>> 17) | (w[i - 2] << 15)) ^ ((w[i - 2] >>> 19) | (w[i - 2] << 13)) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }
    let a = h0;
    let b = h1;
    let c = h2;
    let d = h3;
    let e = h4;
    let f = h5;
    let g = h6;
    let h = h7;

    for (let i = 0; i < 64; i++) {
      const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + SHA256_K[i] + w[i]) >>> 0;
      const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    h0 = (h0 + a) >>> 0;
    h1 = (h1 + b) >>> 0;
    h2 = (h2 + c) >>> 0;
    h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0;
    h5 = (h5 + f) >>> 0;
    h6 = (h6 + g) >>> 0;
    h7 = (h7 + h) >>> 0;
  }

  return [h0, h1, h2, h3, h4, h5, h6, h7]
    .map((v) => v.toString(16).padStart(8, '0'))
    .join('');
}

export function deepClonePackageData(val) {
  if (val === null || val === undefined) return val;
  return JSON.parse(JSON.stringify(val));
}

export function sanitizeAssetId(rawId, assetType = 'BOSS') {
  const prefix = String(assetType || 'ASSET').toLowerCase().replace(/[^a-z0-9]+/g, '_');
  const cleaned = String(rawId || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 72);
  if (cleaned) return cleaned;
  return `custom_${prefix}_${Date.now().toString(36)}`;
}

export function normalizeAssetType(rawType) {
  const up = String(rawType || 'BOSS').trim().toUpperCase().replace(/[\s-]+/g, '_');
  if (up === 'ARMOR') return 'ARMOUR';
  if (up === 'ENV' || up === 'ENVIRONMENT' || up === 'PROP') return 'ENVIRONMENT_OBJECT';
  return CREATOR_ASSET_TYPES.includes(up) ? up : 'BOSS';
}

/* ============================================================================
 * 2. TYPE-SPECIFIC DEFAULTS (10 TYPES, FULL DEPTH FOR BOSS & ITEM/WEAPON)
 * ============================================================================ */

function defaultSocketsForType(assetType) {
  if (assetType === 'BOSS' || assetType === 'CHARACTER' || assetType === 'MOB') {
    return {
      GROUND_ANCHOR: { x: 0, y: 0, z: 0, bone: 'root', space: '38deg_world' },
      CHEST_CORE: { x: 0, y: 0.96, z: 0.08, bone: 'chest', space: '38deg_world' },
      HEAD_CROWN: { x: 0, y: 1.56, z: 0.04, bone: 'head', space: '38deg_world' },
      WEAPON_SOCKET_R: { x: 0.42, y: 0.88, z: 0.14, bone: 'weapon_R', space: '38deg_world' },
      WEAPON_TIP_R: { x: 0.68, y: 1.48, z: 0.24, bone: 'weapon_R', space: '38deg_world' },
      HAND_CAST_L: { x: -0.40, y: 0.90, z: 0.14, bone: 'weapon_L', space: '38deg_world' },
    };
  }
  if (assetType === 'WEAPON' || assetType === 'ITEM' || assetType === 'ARMOUR') {
    return {
      GRIP_ORIGIN: { x: 0, y: 0, z: 0, bone: 'weapon_R', space: '38deg_local' },
      GUARD_MOUNT: { x: 0, y: 0.26, z: 0, bone: 'weapon_R', space: '38deg_local' },
      BLADE_TIP: { x: 0, y: 1.58, z: 0, bone: 'weapon_R', space: '38deg_local' },
    };
  }
  return {
    GROUND_ANCHOR: { x: 0, y: 0, z: 0, bone: 'root', space: '38deg_world' },
    EMIT_ORIGIN: { x: 0, y: 0.55, z: 0.10, bone: 'root', space: '38deg_world' },
  };
}

function defaultRigForType(assetType) {
  const isHero = assetType === 'CHARACTER';
  const isBoss = assetType === 'BOSS';
  const isMob = assetType === 'MOB';
  const frostRatio = isBoss ? 1.05 : isHero ? HERO_TARGET_FROST_RATIO : isMob ? 0.68 : 0.75;
  const targetVisibleBodyPx = Math.round(FROST_VISIBLE_BODY_BENCHMARK.renderedBodyH * frostRatio);
  return {
    bodyPlan: isBoss || isHero || isMob ? 'biped' : 'prop_static',
    bakePitchDeg: BAKE_PITCH_DEG,
    scaleMultiplierVsFrost: Number(frostRatio.toFixed(2)),
    targetVisibleBodyPx,
    baseBossScaleRef: BASE_BOSS_SCALE,
    opaqueUnderlayHex: '#03060a',
    foregroundMinLuma: isHero ? 72 : 76,
    cellWidthPx: 2.6,
    cellHeightPx: 4.05,
    bones: isBoss || isHero || isMob
      ? ['root', 'pelvis', 'chest', 'head', 'clavicle_R', 'upper_arm_R', 'weapon_R', 'clavicle_L', 'upper_arm_L', 'weapon_L']
      : ['root'],
    skinningValid: true,
    symmetryEnabled: true,
  };
}

function defaultAnimationsForType(assetType) {
  if (assetType === 'BOSS' || assetType === 'CHARACTER' || assetType === 'MOB') {
    return [
      {
        id: 'clip_idle',
        label: 'Idle Stance (Breathing)',
        durationSec: 1.0,
        fps: 15,
        loopMode: 'loop',
        stages10: ['1. Formation'],
        keyframes: [
          { t: 0.0, chestBob: 0, armRRot: 0, weaponPitch: 0 },
          { t: 0.5, chestBob: 0.03, armRRot: 0.06, weaponPitch: 0.04 },
          { t: 1.0, chestBob: 0, armRRot: 0, weaponPitch: 0 },
        ],
      },
      {
        id: 'clip_a01_strike',
        label: 'A01 Signature Strike',
        durationSec: 1.1,
        fps: 15,
        loopMode: 'once',
        stages10: ['2. Anticipation', '3. Loading', '5. Release', '7. Contact', '10. Recovery'],
        keyframes: [
          { t: 0.0, chestBob: 0, armRRot: 0, weaponPitch: 0 },
          { t: 0.42, chestBob: -0.05, armRRot: -1.15, weaponPitch: -0.85 },
          { t: 0.65, chestBob: 0.08, armRRot: 1.35, weaponPitch: 1.1 },
          { t: 1.1, chestBob: 0, armRRot: 0, weaponPitch: 0 },
        ],
      },
    ];
  }
  return [
    {
      id: 'clip_ambient',
      label: 'Ambient Pulse',
      durationSec: 1.0,
      fps: 15,
      loopMode: 'loop',
      stages10: ['1. Formation', '6. Travel'],
      keyframes: [
        { t: 0.0, scalePulse: 1.0, glowIntensity: 0.8 },
        { t: 0.5, scalePulse: 1.06, glowIntensity: 1.15 },
        { t: 1.0, scalePulse: 1.0, glowIntensity: 0.8 },
      ],
    },
  ];
}

function defaultAttacksProjectilesTelegraphs(assetType, displayName) {
  if (assetType === 'BOSS' || assetType === 'MOB') {
    const attackA01 = {
      slotId: 'A01',
      name: `${displayName || 'Custom Boss'} Ember Lance`,
      attackClass: 'PROJECTILE',
      damage: 24,
      rangePx: 460,
      durFrames: 64,
      windupFrames: 24,
      lockFrames: 18,
      fireFrame: 26,
      recoveryFrames: 20,
      speedPxPerFrame: 8.5,
      halfW: 16,
      elevationZ: 28,
      sweptCapsule: true,
      originSocket: 'WEAPON_TIP_R',
      projectileId: 'proj_a01',
      clipId: 'clip_a01_strike',
    };
    const projA01 = {
      id: 'proj_a01',
      label: `${displayName || 'Custom'} Ember Bolt`,
      element: 'FIRE',
      style: 'dense_ascii_spear',
      speedPxPerFrame: 8.5,
      radiusPx: 14,
      halfW: 16,
      elevationZ: 28,
      sweptCapsule: true,
      colorHex: '#f97316',
      coreHex: '#fef08a',
      inkBackingHex: '#05080f',
      scale: 1.0,
    };
    const telA01 = {
      id: 'tel_a01',
      linkedAttackSlot: 'A01',
      shape: 'LINE_CORRIDOR',
      dangerTier: 'TIER_2_STANDARD',
      rangePx: 460,
      halfW: 16,
      clearOnRecovery: true,
      derivedFromHitbox: true,
    };
    return {
      attacks: { A01: attackA01 },
      projectiles: [projA01],
      telegraphs: [telA01],
    };
  }

  if (assetType === 'WEAPON' || assetType === 'ITEM' || assetType === 'SPELL' || assetType === 'PROJECTILE') {
    const proj = {
      id: 'proj_primary',
      label: `${displayName || 'Custom'} Arc Bolt`,
      element: assetType === 'SPELL' ? 'LIGHTNING' : 'FIRE',
      style: 'dense_ascii_bolt',
      speedPxPerFrame: 10.5,
      radiusPx: 12,
      halfW: 12,
      elevationZ: 26,
      sweptCapsule: true,
      colorHex: '#38bdf8',
      coreHex: '#f0f9ff',
      inkBackingHex: '#05080f',
      scale: 1.0,
    };
    return {
      attacks: {
        PRIMARY: {
          slotId: 'PRIMARY',
          name: `${displayName || 'Custom'} Strike`,
          attackClass: assetType === 'WEAPON' ? 'MELEE_PROJECTILE' : 'PROJECTILE',
          damage: 32,
          rangePx: 360,
          durFrames: 36,
          windupFrames: 10,
          lockFrames: 8,
          fireFrame: 12,
          recoveryFrames: 14,
          speedPxPerFrame: 10.5,
          halfW: 12,
          elevationZ: 26,
          sweptCapsule: true,
          originSocket: 'BLADE_TIP',
          projectileId: 'proj_primary',
        },
      },
      projectiles: [proj],
      telegraphs: [], // Law 2: zero player telegraphs
    };
  }

  return { attacks: {}, projectiles: [], telegraphs: [] };
}

function defaultComponentsForType(assetType, displayName) {
  if (assetType === 'WEAPON' || assetType === 'ITEM') {
    return {
      kind: assetType === 'WEAPON' ? 'modular_weapon' : 'item_gear',
      slot: assetType === 'WEAPON' ? 'weapon' : 'relic',
      rarity: 'EPIC',
      element: 'FIRE',
      stats: {
        atk: assetType === 'WEAPON' ? 42 : 18,
        critPct: 12,
        speedPct: 8,
        armor: assetType === 'ITEM' ? 14 : 0,
      },
      affixes: ['Ember Edge (+12% Fire Dmg)'],
      weaponSubComponents: {
        blade: 'blade_broad_greatsword',
        guard: 'guard_winged_dragon',
        grip: 'grip_wrapped_leather',
        pommel: 'pommel_crystal_hex',
      },
      nodes: [
        { id: 'node_blade', name: 'Blade Core', kind: 'WEAPON', partId: 'blade_broad_greatsword', x: 320, y: 120, rot: 0, scale: 1.0, layer: 2, symmetry: false, color: '#e2e8f0' },
        { id: 'node_guard', name: 'Crossguard', kind: 'ARMOR', partId: 'guard_winged_dragon', x: 320, y: 205, rot: 0, scale: 1.0, layer: 3, symmetry: true, color: '#d4a938' },
      ],
      contourPts: [
        { x: 295, y: 60 }, { x: 345, y: 60 }, { x: 355, y: 215 }, { x: 320, y: 270 }, { x: 285, y: 215 },
      ],
    };
  }

  if (assetType === 'ARMOUR') {
    return {
      kind: 'modular_armour',
      slot: 'chest',
      rarity: 'RARE',
      stats: { armor: 34, maxHp: 65, poise: 18 },
      partSlots: { shoulders: 'none', torso: 'none', waist: 'none' },
      nodes: [
        { id: 'node_cuirass', name: `${displayName} Cuirass`, kind: 'ARMOR', partId: 'part_pauldron_plate', x: 320, y: 165, rot: 0, scale: 1.1, layer: 2, symmetry: true, color: '#d4a938' },
      ],
      contourPts: [
        { x: 240, y: 95 }, { x: 400, y: 95 }, { x: 380, y: 245 }, { x: 260, y: 245 },
      ],
    };
  }

  if (assetType === 'ENVIRONMENT_OBJECT') {
    return {
      kind: 'environment_prop',
      biomeId: 'obsidian_courtyard',
      collidable: true,
      elevationHeightPx: 72,
      nodes: [
        { id: 'node_pillar', name: `${displayName} Monolith`, kind: 'TERRAIN', partId: 'part_stone_pillar', x: 320, y: 170, rot: 0, scale: 1.0, layer: 1, symmetry: false, color: '#64748b' },
      ],
      contourPts: [
        { x: 270, y: 80 }, { x: 370, y: 80 }, { x: 370, y: 250 }, { x: 270, y: 250 },
      ],
    };
  }

  // BOSS / CHARACTER / MOB / SPRITE / SPELL / PROJECTILE
  return {
    kind: assetType === 'BOSS' ? 'modular_boss' : 'modular_actor',
    partSlots: {
      head: 'none',
      torso: 'none',
      shoulders: 'none',
      weaponR: 'none',
      weaponL: 'none',
      backProp: 'none',
    },
    weaponSubComponents: {
      blade: 'blade_broad_greatsword',
      guard: 'guard_winged_dragon',
      grip: 'grip_wrapped_leather',
      pommel: 'pommel_crystal_hex',
    },
    nodes: [
      { id: 'node_core', name: `${displayName} Core`, kind: 'ACTOR', partId: 'anatomy_bare_shoulder_underlay', x: 320, y: 170, rot: 0, scale: 1.0, layer: 1, symmetry: false, color: '#38bdf8' },
    ],
    contourPts: [
      { x: 230, y: 85 }, { x: 320, y: 65 }, { x: 410, y: 105 },
      { x: 395, y: 215 }, { x: 320, y: 245 }, { x: 240, y: 210 },
    ],
  };
}

function defaultMaterialsForType(assetType) {
  const isFire = assetType === 'BOSS' || assetType === 'SPELL' || assetType === 'PROJECTILE';
  const isMetal = assetType === 'WEAPON' || assetType === 'ITEM' || assetType === 'ARMOUR';
  const rampId = isMetal ? 'METALLURGY' : isFire ? 'FIRE' : 'STONE_METAL';
  return {
    rampId,
    primaryHex: isMetal ? '#d4a938' : isFire ? '#ea580c' : '#64748b',
    secondaryHex: isMetal ? '#334155' : '#1e293b',
    accentHex: isFire ? '#facc15' : '#38bdf8',
    inkRimHex: '#03060a',
    metallic: isMetal ? 0.78 : 0.35,
    roughness: isMetal ? 0.28 : 0.56,
    emissiveIntensity: isFire ? 0.65 : 0.2,
    nineLayerPreset: isMetal ? 'forged_steel' : 'obsidian_carved',
  };
}

function defaultDependenciesForComponents(assetType, components) {
  const deps = [];
  const seen = new Set();
  const add = (id, kind = 'registry_asset', required = true) => {
    const clean = String(id || '').trim();
    if (!clean || clean === 'none') return;
    const key = `${kind}:${clean}`;
    if (seen.has(key)) return;
    seen.add(key);
    deps.push({ id: clean, kind, required });
  };
  if (components?.weaponSubComponents) {
    for (const subId of Object.values(components.weaponSubComponents)) {
      add(subId, 'weapon_subcomponent', true);
    }
  }
  if (components?.partSlots) {
    for (const partId of Object.values(components.partSlots)) {
      add(partId, 'part_slot', true);
    }
  }
  if (Array.isArray(components?.nodes)) {
    for (const n of components.nodes) {
      if (n?.partId) add(n.partId, 'kitbash_part', true);
    }
  }
  if (assetType === 'BOSS' || assetType === 'CHARACTER' || assetType === 'MOB') {
    add('projection_38deg', 'engine_contract', true);
    add('attack_spatial_contract', 'engine_contract', true);
  }
  return deps;
}

/* ============================================================================
 * 3. PACKAGE FACTORY, CHECKSUM COMPUTATION & EDIT LOGGING
 * ============================================================================ */

export function extractEditableSnapshot(pkg) {
  return deepClonePackageData({
    assetId: pkg.assetId,
    assetType: pkg.assetType,
    displayName: pkg.displayName,
    sourceRecipe: pkg.sourceRecipe,
    components: pkg.components,
    materials: pkg.materials,
    rig: pkg.rig,
    animations: pkg.animations,
    sockets: pkg.sockets,
    attacks: pkg.attacks,
    projectiles: pkg.projectiles,
    telegraphs: pkg.telegraphs,
    reviewNotes: pkg.reviewNotes,
    dependencies: pkg.dependencies,
  });
}

export function computePackageSectionHashes(pkg) {
  const sections = {};
  for (const key of HASHED_PACKAGE_SECTIONS) {
    sections[key] = sha256HexSync(pkg[key] ?? null);
  }
  const envelopePayload = {
    schemaVersion: pkg.schemaVersion || CREATOR_ASSET_PACKAGE_SCHEMA_VERSION,
    assetId: pkg.assetId,
    assetType: pkg.assetType,
    displayName: pkg.displayName,
    baseHash: pkg.baseHash ?? null,
    sections,
  };
  return {
    ...sections,
    packageSha256: sha256HexSync(envelopePayload),
  };
}

/**
 * Creates a fully structured, valid CreatorAssetPackage (`schemaVersion: "1.0.0"`).
 * When editing an existing production asset, pass `baseSnapshot` so `baseHash` and
 * `baseSnapshot` are preserved verbatim for deterministic 3-way merge.
 * For brand-new assets, `baseSnapshot` and `baseHash` are explicitly `null`.
 */
export function createCreatorAssetPackage(input = {}) {
  const assetType = normalizeAssetType(input.assetType);
  const displayName = String(input.displayName || `New ${CREATOR_ASSET_TYPE_LABELS[assetType]}`).trim().slice(0, 120);
  const assetId = sanitizeAssetId(input.assetId || displayName, assetType);
  const nowIso = input.createdAt || new Date().toISOString();

  const components = input.components ? deepClonePackageData(input.components) : defaultComponentsForType(assetType, displayName);
  const materials = input.materials ? deepClonePackageData(input.materials) : defaultMaterialsForType(assetType);
  const rig = input.rig ? deepClonePackageData(input.rig) : defaultRigForType(assetType);
  const animations = Array.isArray(input.animations) ? deepClonePackageData(input.animations) : defaultAnimationsForType(assetType);
  const sockets = input.sockets ? deepClonePackageData(input.sockets) : defaultSocketsForType(assetType);
  const combatDefaults = defaultAttacksProjectilesTelegraphs(assetType, displayName);
  const attacks = input.attacks ? deepClonePackageData(input.attacks) : combatDefaults.attacks;
  const projectiles = Array.isArray(input.projectiles) ? deepClonePackageData(input.projectiles) : combatDefaults.projectiles;
  const telegraphs = Array.isArray(input.telegraphs) ? deepClonePackageData(input.telegraphs) : combatDefaults.telegraphs;
  const dependencies = Array.isArray(input.dependencies)
    ? deepClonePackageData(input.dependencies)
    : defaultDependenciesForComponents(assetType, components);

  const sourceRecipe = input.sourceRecipe
    ? deepClonePackageData(input.sourceRecipe)
    : {
        schema: 'KRECIPE_V1',
        id: assetId,
        name: displayName,
        entityClass: assetType === 'CHARACTER' ? 'HERO' : assetType,
        archetype: assetType === 'BOSS' ? 'humanoid_regal' : 'modular_custom',
        bodyPlan: rig.bodyPlan,
        parts: deepClonePackageData(components.partSlots || {}),
        weaponForge: deepClonePackageData(components.weaponSubComponents || {}),
        palette: {
          primaryHex: materials.primaryHex,
          secondaryHex: materials.secondaryHex,
          accentHex: materials.accentHex,
        },
        asciiStyle: {
          cellWidthPx: rig.cellWidthPx,
          cellHeightPx: rig.cellHeightPx,
          foregroundMinLuma: rig.foregroundMinLuma,
          inkRimHex: materials.inkRimHex,
        },
      };

  const baseSnapshot = input.baseSnapshot ? deepClonePackageData(input.baseSnapshot) : null;
  const baseHash = baseSnapshot
    ? (input.baseHash || sha256HexSync(baseSnapshot))
    : null;

  const pkg = {
    format: CREATOR_ASSET_PACKAGE_FORMAT,
    schemaVersion: CREATOR_ASSET_PACKAGE_SCHEMA_VERSION,
    assetId,
    assetType,
    displayName,
    createdAt: nowIso,
    updatedAt: input.updatedAt || nowIso,
    baseHash,
    baseSnapshot,
    sourceRecipe,
    components,
    materials,
    rig,
    animations,
    sockets,
    attacks,
    projectiles,
    telegraphs,
    creatorEdits: Array.isArray(input.creatorEdits) ? deepClonePackageData(input.creatorEdits) : [],
    reviewNotes: Array.isArray(input.reviewNotes) ? deepClonePackageData(input.reviewNotes) : [],
    dependencies,
    sourceHashes: {},
  };

  pkg.sourceHashes = computePackageSectionHashes(pkg);
  return pkg;
}

/**
 * Refreshes `dependencies`, `updatedAt`, and all SHA-256 `sourceHashes` on a package
 * without ever mutating `baseSnapshot` or `baseHash`.
 */
export function refreshCreatorAssetPackageIntegrity(pkg, { syncDependencies = true } = {}) {
  if (!pkg || typeof pkg !== 'object') throw new Error('refreshCreatorAssetPackageIntegrity requires an object');
  const next = deepClonePackageData(pkg);
  next.format = CREATOR_ASSET_PACKAGE_FORMAT;
  next.schemaVersion = CREATOR_ASSET_PACKAGE_SCHEMA_VERSION;
  next.assetType = normalizeAssetType(next.assetType);
  next.updatedAt = new Date().toISOString();

  if (syncDependencies) {
    const inferred = defaultDependenciesForComponents(next.assetType, next.components);
    const existingCustom = (Array.isArray(next.dependencies) ? next.dependencies : [])
      .filter((d) => d && d.kind === 'local_file' || d?.kind === 'external_glb');
    const merged = [...inferred];
    for (const ext of existingCustom) {
      if (!merged.some((m) => m.id === ext.id && m.kind === ext.kind)) merged.push(ext);
    }
    next.dependencies = merged;
  }

  // Keep sourceRecipe synchronized with editable fields
  if (next.sourceRecipe && typeof next.sourceRecipe === 'object') {
    next.sourceRecipe.id = next.assetId;
    next.sourceRecipe.name = next.displayName;
    if (next.components?.partSlots) next.sourceRecipe.parts = deepClonePackageData(next.components.partSlots);
    if (next.components?.weaponSubComponents) next.sourceRecipe.weaponForge = deepClonePackageData(next.components.weaponSubComponents);
    if (next.materials) {
      next.sourceRecipe.palette = {
        primaryHex: next.materials.primaryHex,
        secondaryHex: next.materials.secondaryHex,
        accentHex: next.materials.accentHex,
      };
    }
  }

  next.sourceHashes = computePackageSectionHashes(next);
  return next;
}

export function appendCreatorEdit(pkg, { path, action = 'edit', before = null, after = null, source = 'creator_offline' }) {
  const next = deepClonePackageData(pkg);
  if (!Array.isArray(next.creatorEdits)) next.creatorEdits = [];
  next.creatorEdits.push({
    seq: next.creatorEdits.length + 1,
    ts: new Date().toISOString(),
    path: String(path || 'root').slice(0, 160),
    action: String(action || 'edit').slice(0, 64),
    before: before === undefined ? null : deepClonePackageData(before),
    after: after === undefined ? null : deepClonePackageData(after),
    source: String(source || 'creator_offline').slice(0, 32),
  });
  return refreshCreatorAssetPackageIntegrity(next);
}

/* ============================================================================
 * 4. STRICT PRE-EXPORT / PRE-IMPORT VALIDATOR (REFUSES SILENT PARTIAL EXPORTS)
 * ============================================================================ */

export const KNOWN_ENGINE_CONTRACTS = Object.freeze(new Set([
  'projection_38deg',
  'attack_spatial_contract',
  'telegraph_truth',
  'frost_visible_body_benchmark',
  'part_wing_feather',
  'part_pauldron_plate',
  'part_blade_katana',
  'part_anchor_fluke',
  'part_icicle_spire',
  'part_stone_pillar',
]));

export function validateCreatorAssetPackage(pkg, opts = {}) {
  const errors = [];
  const warnings = [];
  const missingDependencies = [];

  if (!pkg || typeof pkg !== 'object') {
    return { ok: false, errors: ['Package must be a JSON object'], warnings, missingDependencies };
  }

  if (pkg.schemaVersion !== CREATOR_ASSET_PACKAGE_SCHEMA_VERSION) {
    errors.push(`Unsupported schemaVersion "${String(pkg.schemaVersion)}" (expected "${CREATOR_ASSET_PACKAGE_SCHEMA_VERSION}")`);
  }
  if (typeof pkg.assetId !== 'string' || !/^[a-z0-9][a-z0-9_-]{1,71}$/i.test(pkg.assetId.trim())) {
    errors.push(`Invalid assetId "${String(pkg.assetId || '')}" (must be 2-72 alphanumeric/_/- characters)`);
  }
  if (!CREATOR_ASSET_TYPES.includes(pkg.assetType)) {
    errors.push(`Invalid assetType "${String(pkg.assetType)}" (expected one of ${CREATOR_ASSET_TYPES.join(', ')})`);
  }
  if (typeof pkg.displayName !== 'string' || !pkg.displayName.trim()) {
    errors.push('Missing non-empty displayName');
  }
  if (!pkg.createdAt || Number.isNaN(Date.parse(pkg.createdAt))) {
    errors.push('Missing or invalid ISO timestamp createdAt');
  }
  if (!pkg.updatedAt || Number.isNaN(Date.parse(pkg.updatedAt))) {
    errors.push('Missing or invalid ISO timestamp updatedAt');
  }

  // Canonical 233 Item ID protection: never allow brand-new custom packages to hijack locked canonical IDs
  if ((pkg.assetType === 'ITEM' || pkg.assetType === 'WEAPON' || pkg.assetType === 'ARMOUR') && !pkg.baseSnapshot && CANONICAL_ITEM_ID_SET.has(pkg.assetId)) {
    errors.push(`assetId "${pkg.assetId}" collides with a locked canonical 233-item ID; choose a new custom ID or attach baseSnapshot for a tracked edit`);
  }

  // Check baseSnapshot / baseHash coherence
  if (pkg.baseSnapshot === null) {
    if (pkg.baseHash !== null && pkg.baseHash !== undefined) {
      errors.push('baseHash must be null when baseSnapshot is null (brand-new asset)');
    }
  } else if (typeof pkg.baseSnapshot === 'object') {
    const expectedBase = sha256HexSync(pkg.baseSnapshot);
    if (!pkg.baseHash || pkg.baseHash !== expectedBase) {
      errors.push(`baseHash mismatch (stored=${String(pkg.baseHash)}, expected=${expectedBase})`);
    }
  } else {
    errors.push('baseSnapshot must be null or an object');
  }

  // Required sections
  const requiredObjects = ['sourceRecipe', 'components', 'materials', 'rig', 'sockets', 'attacks', 'sourceHashes'];
  for (const field of requiredObjects) {
    if (!pkg[field] || typeof pkg[field] !== 'object' || Array.isArray(pkg[field])) {
      errors.push(`Missing or malformed object field "${field}"`);
    }
  }
  const requiredArrays = ['animations', 'projectiles', 'telegraphs', 'creatorEdits', 'reviewNotes', 'dependencies'];
  for (const field of requiredArrays) {
    if (!Array.isArray(pkg[field])) {
      errors.push(`Missing or malformed array field "${field}"`);
    }
  }

  // Verify SHA-256 checksums for every section
  if (pkg.sourceHashes && typeof pkg.sourceHashes === 'object') {
    const computed = computePackageSectionHashes(pkg);
    for (const sec of HASHED_PACKAGE_SECTIONS) {
      if (pkg.sourceHashes[sec] !== computed[sec]) {
        errors.push(`SHA-256 checksum mismatch for section "${sec}"`);
      }
    }
    if (pkg.sourceHashes.packageSha256 !== computed.packageSha256) {
      errors.push('SHA-256 packageSha256 envelope mismatch');
    }
  }

  // 38° projection & Frost scale parity checks
  if (pkg.rig && typeof pkg.rig === 'object') {
    if (Number(pkg.rig.bakePitchDeg) !== BAKE_PITCH_DEG) {
      errors.push(`rig.bakePitchDeg must be ${BAKE_PITCH_DEG} (found ${String(pkg.rig.bakePitchDeg)})`);
    }
    if (pkg.assetType === 'BOSS' && Number(pkg.rig.scaleMultiplierVsFrost) < HERO_TARGET_FROST_RATIO) {
      warnings.push(`Boss scaleMultiplierVsFrost (${pkg.rig.scaleMultiplierVsFrost}) is smaller than Happi (${HERO_TARGET_FROST_RATIO})`);
    }
  }

  // Dependency validation (refuses silent partial exports when a referenced part/attachment is unresolved)
  const registry = opts.registry || null;
  const knownLocalAttachments = new Set(Array.isArray(opts.localAttachmentIds) ? opts.localAttachmentIds : []);
  if (Array.isArray(pkg.dependencies)) {
    for (const dep of pkg.dependencies) {
      if (!dep || typeof dep.id !== 'string' || !dep.id.trim()) {
        errors.push('Malformed dependency entry (missing id)');
        continue;
      }
      if (dep.required === false) continue;
      if (dep.kind === 'local_file' || dep.kind === 'external_glb') {
        const hasInline = Boolean(dep.inlineDataBase64 || dep.sha256 || knownLocalAttachments.has(dep.id));
        if (!hasInline) {
          missingDependencies.push(`${dep.kind}:${dep.id}`);
        }
        continue;
      }
      if (KNOWN_ENGINE_CONTRACTS.has(dep.id)) continue;
      if (registry && typeof registry.resolveById === 'function') {
        const found = registry.resolveById(dep.id) || registry.resolveById(`companion_${dep.id}`);
        if (!found) {
          missingDependencies.push(`${dep.kind || 'asset'}:${dep.id}`);
        }
      }
    }
  }

  if (missingDependencies.length > 0 && opts.strictDependencies !== false) {
    errors.push(`Missing required dependencies: ${missingDependencies.join(', ')}`);
  }

  // Boss/Attack consistency checks
  if (pkg.assetType === 'BOSS' && pkg.attacks && typeof pkg.attacks === 'object') {
    const projIds = new Set((pkg.projectiles || []).map((p) => p?.id));
    for (const [slotId, atk] of Object.entries(pkg.attacks)) {
      if (atk?.projectileId && !projIds.has(atk.projectileId)) {
        errors.push(`Attack ${slotId} references missing projectileId "${atk.projectileId}"`);
      }
      if (atk && (!Number.isFinite(Number(atk.rangePx)) || Number(atk.rangePx) <= 0)) {
        errors.push(`Attack ${slotId} must have positive numeric rangePx`);
      }
    }
  }

  return {
    ok: errors.length === 0,
    errors,
    warnings,
    missingDependencies,
    packageSha256: pkg.sourceHashes?.packageSha256 || null,
  };
}

/* ============================================================================
 * 5. SHARED ASSET REGISTRY REGISTRATION (SANDBOX / KIZUNA.HTML PARITY)
 * ============================================================================ */

export function registerCreatorPackageInRegistry(pkg, registry) {
  if (!registry || typeof registry.register !== 'function') {
    throw new Error('registerCreatorPackageInRegistry requires a valid AssetRegistry instance');
  }
  const check = validateCreatorAssetPackage(pkg, { registry, strictDependencies: false });
  if (!check.ok) {
    throw new Error(`Cannot register invalid CreatorAssetPackage "${pkg?.assetId}": ${check.errors.join('; ')}`);
  }

  const typeToRegistryKind = {
    BOSS: 'custom_boss',
    CHARACTER: 'character_part',
    MOB: 'custom_mob',
    ITEM: 'custom_item',
    WEAPON: 'weapon_assembly',
    ARMOUR: 'armor_part',
    SPRITE: 'custom_sprite',
    SPELL: 'custom_spell',
    PROJECTILE: 'custom_projectile',
    ENVIRONMENT_OBJECT: 'environment_object',
  };

  const scaleMult = Number(pkg.rig?.scaleMultiplierVsFrost) || 1.0;
  const boundsH = Number((1.4 * scaleMult).toFixed(4));

  return registry.register({
    id: pkg.assetId,
    label: pkg.displayName,
    version: pkg.schemaVersion,
    owner: 'creator_offline_studio',
    author: 'Creator (Offline Authoring)',
    type: typeToRegistryKind[pkg.assetType] || 'character_part',
    slot: pkg.components?.slot || pkg.assetType.toLowerCase(),
    source: 'CREATOR_PACKAGE',
    sourceFile: `offline://packages/${pkg.assetId}${CREATOR_ASSET_PACKAGE_EXT}`,
    compatibleBodyPlans: [pkg.rig?.bodyPlan || 'biped'],
    attachmentPoints: Object.keys(pkg.sockets || {}),
    materialIds: [pkg.materials?.rampId || 'STONE_METAL'],
    semanticIds: ['creator_offline_asset', pkg.assetType.toLowerCase()],
    boundsDim: [0.65, Math.max(0.25, boundsH), 0.55],
    defaultParentBone: 'root',
    approvalStatus: 'draft',
    dependencies: (pkg.dependencies || []).map((d) => d.id),
    contentHash: pkg.sourceHashes?.packageSha256,
    metadata: {
      assetType: pkg.assetType,
      bakePitchDeg: BAKE_PITCH_DEG,
      scaleMultiplierVsFrost: scaleMult,
      targetVisibleBodyPx: pkg.rig?.targetVisibleBodyPx || Math.round(FROST_VISIBLE_BODY_BENCHMARK.renderedBodyH * scaleMult),
      opaqueUnderlayHex: pkg.rig?.opaqueUnderlayHex || '#03060a',
      attackCount: Object.keys(pkg.attacks || {}).length,
      projectileCount: (pkg.projectiles || []).length,
    },
  });
}
