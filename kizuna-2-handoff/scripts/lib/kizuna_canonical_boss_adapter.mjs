/**
 * KIZUNA CANONICAL BOSS ASSET ADAPTER (FORGE v5.0)
 *
 * Directly imports all 25 authoritative KIZUNA boss 3D builders into modular
 * Character Forge slots (`canon_<bossId>_<slot>`) with zero hand-approximated duplicates.
 * Lazy-caches extracted template geometry & bone-local metadata per boss on first use
 * and clones BufferGeometries + Materials on attach so live editing & disposal stay leak-free.
 *
 * Pure ES module (browser & Node compatible — zero fs/path imports).
 */
import * as THREE from 'three';
import { hexToRgb, mixRgb } from './kizuna_3d_skeletal_engine.mjs';
import {
  CAMERA_CONTRACT as FROST_CAM_CONTRACT,
  buildFrostIceMaidenNeutral
} from '../../models/source/frost/frost_ice_maiden_neutral.mjs';
import {
  CAMERA_CONTRACT as MOON_CAM_CONTRACT,
  createMoonhowlQuadrupedRig
} from '../../models/source/moonhowl/moonhowl_quadruped_neutral.mjs';
import {
  LINA_CAMERA_SPEC,
  createLinaSolarBladeRig
} from '../../models/source/lina/lina_solar_blade_3d.mjs';
import { BATCH1_3D_REGISTRY } from '../../models/source/batch1/batch1_five_bosses_3d.mjs';
import { STAGE2_3D_REGISTRY } from '../../models/source/stage2/stage2_registry_3d.mjs';

export const CANONICAL_SLOTS = [
  'head', 'hair', 'headgear', 'collar', 'torso', 'shoulders',
  'waist', 'legs', 'arms', 'backProp', 'weaponR', 'weaponL', 'aura'
];

export const CANONICAL_BOSS_META = {
  frost: {
    id: 'frost',
    displayName: 'Frost, Sovereign of Ice',
    sourceLabel: 'FROST NEUTRAL 3D',
    archetype: 'humanoid_regal',
    stanceId: 'regal_frost_floating',
    paletteId: 'frost',
    isFrost: true,
    isQuadruped: false,
    camSpec: {
      target: FROST_CAM_CONTRACT.target,
      halfHeight: FROST_CAM_CONTRACT.ortho_half_height,
      elevationDeg: FROST_CAM_CONTRACT.elevation_deg
    },
    rigCfg: {
      pelvisY: 1.20, spineH: 0.26, chestH: 0.14, neckY: 0.09, headY: 0.13,
      shoulderX: 0.182, shoulderY: 0.016, upperArmL: 0.27, forearmL: 0.24,
      hipX: 0.096, thighL: 0.39, calfL: 0.37, isFrost: true
    }
  },
  moonhowl: {
    id: 'moonhowl',
    displayName: 'Moonhowl, Astral Carver',
    sourceLabel: 'MOONHOWL QUADRUPED 3D',
    archetype: 'quadruped_beast',
    stanceId: 'quadruped_prowl',
    paletteId: 'moonhowl',
    isQuadruped: true,
    camSpec: {
      target: MOON_CAM_CONTRACT.target,
      halfHeight: MOON_CAM_CONTRACT.ortho_half_height,
      elevationDeg: MOON_CAM_CONTRACT.elevation_deg
    }
  },
  lina: {
    id: 'lina',
    displayName: 'Lina, Pyre Sovereign',
    sourceLabel: 'LINA SOLAR BLADE 3D',
    archetype: 'humanoid_regal',
    stanceId: 'regal_sovereign',
    paletteId: 'lina',
    camSpec: LINA_CAMERA_SPEC
  },
  isoka: {
    id: 'isoka',
    displayName: 'Isoka, Crimson Joker',
    sourceLabel: 'ISOKA BATCH-1 3D',
    archetype: 'humanoid_athletic',
    stanceId: 'acrobat_duelist',
    paletteId: 'isoka',
    camSpec: BATCH1_3D_REGISTRY.isoka.camSpec
  },
  ronin: {
    id: 'ronin',
    displayName: 'Ronin, Blade of the East',
    sourceLabel: 'RONIN BATCH-1 3D',
    archetype: 'humanoid_athletic',
    stanceId: 'samurai_ready',
    paletteId: 'ronin',
    camSpec: BATCH1_3D_REGISTRY.ronin.camSpec
  },
  brinebeard: {
    id: 'brinebeard',
    displayName: 'Captain Brinebeard',
    sourceLabel: 'BRINEBEARD BATCH-1 3D',
    archetype: 'humanoid_heavy',
    stanceId: 'heavy_corsair',
    paletteId: 'brinebeard',
    camSpec: BATCH1_3D_REGISTRY.brinebeard.camSpec
  },
  conductor: {
    id: 'conductor',
    displayName: 'The Grand Conductor',
    sourceLabel: 'CONDUCTOR BATCH-1 3D',
    archetype: 'humanoid_regal',
    stanceId: 'regal_sovereign',
    paletteId: 'conductor',
    camSpec: BATCH1_3D_REGISTRY.conductor.camSpec
  },
  vespa: {
    id: 'vespa',
    displayName: 'Queen Vespa, Hive Monarch',
    sourceLabel: 'VESPA BATCH-1 3D',
    archetype: 'hovering_insectoid',
    stanceId: 'hover_monarch',
    paletteId: 'vespa',
    camSpec: BATCH1_3D_REGISTRY.vespa.camSpec
  },
  hollowwarden: {
    id: 'hollowwarden',
    displayName: 'Hollow Warden',
    sourceLabel: 'STAGE-2 CANON 3D',
    archetype: 'humanoid_heavy',
    stanceId: 'heavy_corsair',
    paletteId: 'shadow_dread',
    camSpec: STAGE2_3D_REGISTRY.hollowwarden.camSpec
  },
  honeybear: {
    id: 'honeybear',
    displayName: 'Honey Bear, Ursa Marauder',
    sourceLabel: 'STAGE-2 CANON 3D',
    archetype: 'humanoid_heavy',
    stanceId: 'heavy_corsair',
    paletteId: 'crimson_amber',
    camSpec: STAGE2_3D_REGISTRY.honeybear.camSpec
  },
  wobble: {
    id: 'wobble',
    displayName: 'Wobble, Frost-Beak Emperor',
    sourceLabel: 'STAGE-2 CANON 3D',
    archetype: 'humanoid_heavy',
    stanceId: 'heavy_corsair',
    paletteId: 'wobble_emperor',
    camSpec: STAGE2_3D_REGISTRY.wobble.camSpec
  },
  librarian: {
    id: 'librarian',
    displayName: 'The Librarian',
    sourceLabel: 'STAGE-2 CANON 3D',
    archetype: 'humanoid_regal',
    stanceId: 'regal_sovereign',
    paletteId: 'librarian_emerald',
    camSpec: STAGE2_3D_REGISTRY.librarian.camSpec
  },
  gargantua: {
    id: 'gargantua',
    displayName: 'Gargantua, Sandstone Colossus',
    sourceLabel: 'STAGE-2 CANON 3D',
    archetype: 'humanoid_heavy',
    stanceId: 'heavy_corsair',
    paletteId: 'sandstone_titan',
    camSpec: STAGE2_3D_REGISTRY.gargantua.camSpec
  },
  dreadnot: {
    id: 'dreadnot',
    displayName: 'Dreadnought, Ironclad Siege-Relic',
    sourceLabel: 'STAGE-2 CANON 3D',
    archetype: 'humanoid_heavy',
    stanceId: 'heavy_corsair',
    paletteId: 'dreadnought_steel',
    camSpec: STAGE2_3D_REGISTRY.dreadnot.camSpec
  },
  starweaver: {
    id: 'starweaver',
    displayName: 'Starweaver, Void-Loomer',
    sourceLabel: 'STAGE-2 CANON 3D',
    archetype: 'humanoid_regal',
    stanceId: 'regal_sovereign',
    paletteId: 'starweaver_cosmos',
    camSpec: STAGE2_3D_REGISTRY.starweaver.camSpec
  },
  bananqueen: {
    id: 'bananqueen',
    displayName: 'Banana Queen, Tropic Sovereign',
    sourceLabel: 'STAGE-2 CANON 3D',
    archetype: 'humanoid_regal',
    stanceId: 'regal_sovereign',
    paletteId: 'banana_sun',
    camSpec: STAGE2_3D_REGISTRY.bananqueen.camSpec
  },
  timeoracle: {
    id: 'timeoracle',
    displayName: 'Time Oracle, Astral Seer',
    sourceLabel: 'STAGE-2 CANON 3D',
    archetype: 'humanoid_regal',
    stanceId: 'regal_sovereign',
    paletteId: 'time_oracle',
    camSpec: STAGE2_3D_REGISTRY.timeoracle.camSpec
  },
  sugarplum: {
    id: 'sugarplum',
    displayName: 'Sugar Plum Witch, Candy Hexer',
    sourceLabel: 'STAGE-2 CANON 3D',
    archetype: 'humanoid_regal',
    stanceId: 'regal_sovereign',
    paletteId: 'sugarplum_candy',
    camSpec: STAGE2_3D_REGISTRY.sugarplum.camSpec
  },
  thorndjinn: {
    id: 'thorndjinn',
    displayName: 'Thorn Elemental Djinn, Briar-Heart',
    sourceLabel: 'STAGE-2 CANON 3D',
    archetype: 'humanoid_heavy',
    stanceId: 'heavy_corsair',
    paletteId: 'briar_bark',
    camSpec: STAGE2_3D_REGISTRY.thorndjinn.camSpec
  },
  leviathan: {
    id: 'leviathan',
    displayName: 'Leviathan, Abyssal Maw',
    sourceLabel: 'STAGE-2 CANON 3D',
    archetype: 'humanoid_heavy',
    stanceId: 'heavy_corsair',
    paletteId: 'leviathan_abyss',
    camSpec: STAGE2_3D_REGISTRY.leviathan.camSpec
  },
  indie: {
    id: 'indie',
    displayName: 'Indie, Relic-Whip Adventurer',
    sourceLabel: 'STAGE-2 CANON 3D',
    archetype: 'humanoid_athletic',
    stanceId: 'acrobat_duelist',
    paletteId: 'indie_explorer',
    camSpec: STAGE2_3D_REGISTRY.indie.camSpec
  },
  sora: {
    id: 'sora',
    displayName: 'Sora, Blade of Dawn',
    sourceLabel: 'STAGE-2 CANON 3D',
    archetype: 'humanoid_athletic',
    stanceId: 'acrobat_duelist',
    paletteId: 'sora_key',
    camSpec: STAGE2_3D_REGISTRY.sora.camSpec
  },
  pip: {
    id: 'pip',
    displayName: 'Pip, Radiant Arch-Orb',
    sourceLabel: 'STAGE-2 CANON 3D',
    archetype: 'floating_orb',
    stanceId: 'celestial_float',
    paletteId: 'pip_celestial',
    camSpec: STAGE2_3D_REGISTRY.pip.camSpec
  },
  pop: {
    id: 'pop',
    displayName: 'Pop, Shadow Void-Orb',
    sourceLabel: 'STAGE-2 CANON 3D',
    archetype: 'floating_orb',
    stanceId: 'celestial_float',
    paletteId: 'pop_shadow',
    camSpec: STAGE2_3D_REGISTRY.pop.camSpec
  },
  porkking: {
    id: 'porkking',
    displayName: 'Pork King, Royal Boar',
    sourceLabel: 'STAGE-2 CANON 3D',
    archetype: 'humanoid_heavy',
    stanceId: 'heavy_corsair',
    paletteId: 'imperial_crimson',
    camSpec: STAGE2_3D_REGISTRY.porkking.camSpec
  }
};

export const CANONICAL_BOSS_IDS = Object.keys(CANONICAL_BOSS_META);

const _TEMPLATE_CACHE = new Map();

function buildSourceRig(bossId) {
  if (bossId === 'frost') return buildFrostIceMaidenNeutral();
  if (bossId === 'moonhowl') return createMoonhowlQuadrupedRig();
  if (bossId === 'lina') return createLinaSolarBladeRig();
  if (BATCH1_3D_REGISTRY[bossId]) return BATCH1_3D_REGISTRY[bossId].createRig();
  if (STAGE2_3D_REGISTRY[bossId]) return STAGE2_3D_REGISTRY[bossId].createRig();
  return null;
}

function inferBankFromMatId(matId = '', partObjId = '', hex = '') {
  const s = `${matId} ${partObjId}`.toLowerCase();
  if (s.includes('eye') || s.includes('orb_core') || s.includes('crystal') || s.includes('crescent_astral') || s.includes('paw_crimson') || s.includes('claw_crimson') || s.includes('flame')) {
    return 'glow';
  }
  if (s.includes('skin') || s.includes('face') || s.includes('lip')) return 'skin';
  if (s.includes('hair') || s.includes('fur') || s.includes('tail_plume')) return 'hair';
  if (s.includes('gold')) return 'gold';
  if (s.includes('armour') || s.includes('armor') || s.includes('claw_steel') || s.includes('staff_grip')) return 'armor';
  if (s.includes('ice_cape') || s.includes('wing')) return 'wing';
  if (s.includes('cloth') || s.includes('ribbon')) return 'cloth';
  return 'armor';
}

function inferDetailPattern(matId = '', partObjId = '', slot = 'torso') {
  const s = `${matId} ${partObjId}`.toLowerCase();
  if (s.includes('hair')) return 'hair_waves';
  if (s.includes('fur') || s.includes('tail') || s.includes('mane') || s.includes('ruff')) return 'fur_tufts';
  if (s.includes('feather') || s.includes('wing') || s.includes('ice_cape')) return 'feathers';
  if (s.includes('armour') || s.includes('armor') || s.includes('pauldron') || s.includes('plate')) return 'plate_ribs';
  if (s.includes('dress') || s.includes('skirt') || s.includes('cape') || s.includes('cloak')) return 'pleats';
  if (s.includes('gold') || s.includes('crown') || s.includes('bodice') || s.includes('trim')) return 'filigree';
  if (slot === 'weaponR' || slot === 'weaponL') return 'blade_runes';
  return null;
}

function hydrateCanonicalUserData(mesh, bossId, slot, idx) {
  const ud = mesh.userData || {};
  const partObjId = ud.partObjId || mesh.name || `CANON_${bossId.toUpperCase()}_${slot.toUpperCase()}_${idx}`;
  let baseRgb = ud.baseRgb ? ud.baseRgb.slice() : null;
  let shadowRgb = ud.shadowRgb ? ud.shadowRgb.slice() : null;
  let hiRgb = ud.hiRgb ? ud.hiRgb.slice() : null;

  if (!baseRgb) {
    const hex = ud.baseColorHex || (mesh.material?.color ? `#${mesh.material.color.getHexString()}` : '#94a3b8');
    baseRgb = hexToRgb(hex);
    shadowRgb = ud.shadowColorHex ? hexToRgb(ud.shadowColorHex) : mixRgb([12, 16, 28], baseRgb, 0.45);
    hiRgb = ud.hiColorHex ? hexToRgb(ud.hiColorHex) : mixRgb(baseRgb, [255, 255, 255], 0.42);
  }
  const bank = ud.bank || inferBankFromMatId(ud.materialId, partObjId);
  const emissive = ud.emissive !== undefined
    ? Boolean(ud.emissive)
    : (bank === 'glow' || String(ud.materialId || '').includes('eye') || String(ud.materialId || '').includes('astral'));
  const detailPattern = ud.detailPattern !== undefined
    ? ud.detailPattern
    : inferDetailPattern(ud.materialId, partObjId, slot);
  const accentRgb = ud.accentRgb ? ud.accentRgb.slice() : hiRgb.slice();

  const partLayer = ud.partLayer || (
    slot === 'hair' ? 'HAIR' :
    slot === 'backProp' ? 'BACK' :
    (slot === 'weaponR' || slot === 'weaponL') ? 'WEAPON' :
    (slot === 'headgear' || slot === 'aura') ? 'ACCENT' : 'BODY'
  );

  const hydrated = {
    ...ud,
    partObjId,
    partLayer,
    bank,
    baseRgb,
    shadowRgb,
    hiRgb,
    accentRgb,
    emissive,
    detailPattern,
    canonicalBossId: bossId,
    canonicalSlot: slot,
    origBaseRgb: baseRgb.slice(),
    origShadowRgb: shadowRgb.slice(),
    origHiRgb: hiRgb.slice(),
    origAccentRgb: accentRgb.slice(),
    origDetailPattern: detailPattern
  };
  return hydrated;
}

function classifyFrostMeshSlot(mesh, parentName) {
  const name = String(mesh.name || '').toLowerCase();
  const sem = String(mesh.userData?.semanticId || '').toLowerCase();
  if (sem === 'pauldrons' || name.includes('pauldron')) return null; // Deprecated in normal Frost
  if (sem === 'ice_pedestal' || parentName === 'pedestal_ctrl') return 'aura';
  if (sem === 'crown' || parentName === 'crown_ctrl' || name.includes('forehead_gem')) return 'headgear';
  if (sem === 'hair' || parentName === 'hair_L' || parentName === 'hair_R' || parentName === 'hair_01' || parentName === 'hair_02') return 'hair';
  if (sem === 'head_face' || sem === 'frost_neck' || parentName === 'head' || parentName === 'neck') return 'head';
  if (sem === 'ice_cape' || parentName.startsWith('cape_') || parentName.startsWith('wing_')) return 'backProp';
  if (parentName === 'staff_ctrl' || sem.startsWith('staff_')) return 'weaponL';
  if (sem === 'right_arm' || sem === 'right_hand' || sem === 'left_arm' || sem === 'left_hand' ||
      parentName.includes('upper_arm') || parentName.includes('forearm') || parentName.includes('hand')) {
    return 'arms';
  }
  if (name === 'frost_hip_silver_belt') return 'waist';
  if (sem === 'visible_legs' || sem === 'floating_feet' || sem === 'high_slit_dress' || sem === 'dress_trim' ||
      parentName.includes('thigh') || parentName.includes('calf') || parentName.includes('foot') ||
      parentName.includes('toe') || parentName.startsWith('skirt_')) {
    if (name.includes('bodice')) return 'torso';
    return 'legs';
  }
  return 'torso';
}

function classifyMoonhowlMeshSlot(mesh, parentName) {
  const name = String(mesh.name || '').toLowerCase();
  const sem = String(mesh.userData?.semanticId || '').toLowerCase();
  if (parentName === 'crescentPlatePivot' || sem === 'crescent_crest' || name.includes('crescent')) return 'headgear';
  if (parentName === 'crestPivot' || sem === 'shoulder_armor' || name.includes('mantle') || name.includes('spike')) {
    return name.includes('mane') ? 'hair' : 'shoulders';
  }
  if (parentName === 'tailBase' || parentName === 'tailMid' || parentName === 'tailTip' || sem === 'tail_bush') return 'backProp';
  if (parentName === 'headPivot' || parentName === 'jawPivot' || sem === 'head_muzzle' || sem === 'jaw_fangs' || sem === 'eye_astral') {
    if (name.includes('mane') || name.includes('tuft')) return 'hair';
    return 'head';
  }
  if (parentName === 'neckPivot' || sem === 'neck_mane') {
    return (name.includes('ruff') || name.includes('tuft') || name.includes('mane') || name.includes('hackle')) ? 'collar' : 'torso';
  }
  if (parentName === 'pawFR') return 'weaponR';
  if (parentName === 'pawFL') return 'weaponL';
  if (parentName === 'shoulderFR' || parentName === 'elbowFR' || parentName === 'shoulderFL' || parentName === 'elbowFL') return 'arms';
  if (parentName.startsWith('hip') || parentName.startsWith('hock') || parentName.startsWith('pawH')) return 'legs';
  return 'torso';
}

function classifyGenericHumanoidSlot(mesh, parentName, boneAncestry) {
  const ud = mesh.userData || {};
  const id = `${mesh.name || ''} ${ud.partObjId || ''}`.toLowerCase();
  const layer = String(ud.partLayer || '').toUpperCase();
  const anc = boneAncestry.map((b) => String(b || '').toLowerCase());
  const p = anc.find((b) => b && !b.startsWith('anon_')) || String(parentName || 'root').toLowerCase();

  // Weapons first so wand halos / keyblade charms / lantern flames stay attached to their weapon slot
  if (p === 'weapon_r' || anc.includes('weapon_r') ||
      (layer === 'WEAPON' && (anc.includes('hand_r') || anc.includes('forearm_r')))) {
    return 'weaponR';
  }
  if (p === 'weapon_l' || anc.includes('weapon_l') ||
      (layer === 'WEAPON' && (anc.includes('hand_l') || anc.includes('forearm_l')))) {
    return 'weaponL';
  }
  if (p === 'root' || p === 'aura_orbit' || id.includes('orbit') || id.includes('aura') ||
      id.includes('pedestal') || id.includes('shadow_ring') ||
      (id.includes('halo') && p !== 'head' && !anc.includes('head'))) {
    return 'aura';
  }
  if (id.includes('crown') || id.includes('tiara') || id.includes('diadem') || id.includes('kasa') ||
      id.includes('fedora') || id.includes('tricorn') || id.includes('helm') || id.includes('headband') ||
      id.includes('halo') || id.includes('witch_hat') || id.includes('wizard_hat') || id.includes('hat_') ||
      id.includes('hood_outer') || id.includes('crest_hat') || id.includes('antler') ||
      id.includes('banana_peel_crown') || id.includes('beak_visor') || id.includes('visor')) {
    return 'headgear';
  }
  if (layer === 'HAIR' || p.startsWith('hair_') || id.includes('hair') || id.includes('bang') ||
      id.includes('ponytail') || id.includes('pigtail') || id.includes('bun') || id.includes('mane') ||
      id.includes('beard') || id.includes('mustache') || id.includes('braid') || id.includes('tuft_head') ||
      id.includes('curl')) {
    return 'hair';
  }
  if (p === 'head' || anc.includes('head')) {
    return 'head';
  }
  if (p === 'neck' || id.includes('collar') || id.includes('choker') || id.includes('gorget') ||
      id.includes('scarf') || id.includes('cravat') || id.includes('ruff') || id.includes('bowtie')) {
    return 'collar';
  }
  if (p === 'clavicle_r' || p === 'clavicle_l' || id.includes('pauldron') || id.includes('epaulet') ||
      id.includes('shoulder') || id.includes('mantle') || id.includes('kataginu') || id.includes('spike_sh') ||
      id.includes('time_gear')) {
    return 'shoulders';
  }
  if (layer === 'BACK' || p === 'back_prop' || p.startsWith('cloak_') || p.startsWith('wing_') ||
      p.startsWith('cape_') || p === 'abdomen' || p === 'stinger' ||
      id.includes('cape') || id.includes('cloak') || id.includes('wing') || id.includes('tail') ||
      id.includes('scabbard') || id.includes('backpack') || id.includes('scroll') || id.includes('jetpack')) {
    return 'backProp';
  }
  if (p.includes('upper_arm') || p.includes('forearm') || p.includes('hand') ||
      anc.some((b) => b.includes('upper_arm') || b.includes('forearm') || b.includes('hand'))) {
    return 'arms';
  }
  if (id.includes('belt') || id.includes('sash') || id.includes('obi') || id.includes('cummerbund') ||
      id.includes('waist') || id.includes('buckle') || id.includes('astrolabe') || id.includes('loincloth') ||
      id.includes('tasset')) {
    return 'waist';
  }
  if (p.includes('thigh') || p.includes('calf') || p.includes('foot') || p.includes('wheel_') ||
      p.startsWith('skirt_') || anc.some((b) => b.includes('thigh') || b.includes('calf') || b.includes('foot') || b.includes('wheel_')) ||
      id.includes('skirt') || id.includes('dress') || id.includes('gown') || id.includes('robe') || id.includes('boot') ||
      id.includes('wheel') || id.includes('pant') || id.includes('greave') ||
      id.includes('_leg_') || id.includes('spiral') || id.includes('tendril') || id.includes('root_core')) {
    if (id.includes('bodice')) return 'torso';
    return 'legs';
  }
  return 'torso';
}

function getBoneAncestry(obj, rootGroup) {
  const chain = [];
  let cur = obj.parent;
  while (cur && cur !== rootGroup) {
    chain.push(cur.name || '');
    cur = cur.parent;
  }
  return chain;
}

function getCanonicalTemplate(bossId) {
  if (_TEMPLATE_CACHE.has(bossId)) return _TEMPLATE_CACHE.get(bossId);
  const meta = CANONICAL_BOSS_META[bossId];
  if (!meta) return null;
  const sourceRig = buildSourceRig(bossId);
  if (!sourceRig || !sourceRig.rootGroup) return null;

  // Ensure all bone objects in sourceRig.bones carry their canonical key name (Moonhowl pivots lack .name)
  if (sourceRig.bones && typeof sourceRig.bones === 'object') {
    for (const [bKey, bObj] of Object.entries(sourceRig.bones)) {
      if (bObj && bObj !== sourceRig.rootGroup && !bObj.name) {
        bObj.name = bKey;
      }
    }
  }

  // Assign deterministic names to unnamed intermediate THREE.Groups (weapons, hats, gears, wheel flares)
  // so their relative local transforms & parent bones are preserved 1:1 on attachment
  let anonIdx = 0;
  sourceRig.rootGroup.traverse((obj) => {
    if (obj !== sourceRig.rootGroup && !obj.isMesh && !obj.name) {
      obj.name = `anon_${bossId}_${++anonIdx}`;
    }
  });

  // Record original bone metadata in the source rig so child chains stay articulated
  const boneMeta = {};
  const collectBoneMeta = (obj, parentBoneName) => {
    if (!obj || obj.isMesh) return;
    if (obj !== sourceRig.rootGroup && obj.name) {
      boneMeta[obj.name] = {
        name: obj.name,
        parentName: parentBoneName || 'root',
        pos: obj.position.toArray(),
        rot: [obj.rotation.x, obj.rotation.y, obj.rotation.z],
        scale: obj.scale.toArray()
      };
    }
    for (const child of obj.children) {
      collectBoneMeta(child, obj === sourceRig.rootGroup ? 'root' : (obj.name || parentBoneName));
    }
  };
  collectBoneMeta(sourceRig.rootGroup, 'root');

  const bySlot = Object.fromEntries(CANONICAL_SLOTS.map((s) => [s, []]));
  let meshIdx = 0;

  sourceRig.rootGroup.traverse((child) => {
    if (!child.isMesh || !child.geometry) return;
    meshIdx++;
    const parentName = child.parent?.name || 'root';
    const ancestry = getBoneAncestry(child, sourceRig.rootGroup);

    let slot = null;
    if (bossId === 'frost') slot = classifyFrostMeshSlot(child, parentName);
    else if (bossId === 'moonhowl') slot = classifyMoonhowlMeshSlot(child, parentName);
    else slot = classifyGenericHumanoidSlot(child, parentName, ancestry);

    if (!slot || !bySlot[slot]) return;

    const ud = hydrateCanonicalUserData(child, bossId, slot, meshIdx);
    const clonedGeo = child.geometry.clone();
    const mat = child.material;
    const matDesc = {
      colorHex: mat?.color ? `#${mat.color.getHexString()}` : '#94a3b8',
      roughness: mat?.roughness ?? 0.55,
      metalness: mat?.metalness ?? 0.12,
      emissive: Boolean(ud.emissive),
      emissiveIntensity: mat?.emissiveIntensity ?? (ud.emissive ? 0.55 : 0.0)
    };

    // Determine side symmetry hint (-1 R, +1 L, 0 center) for Spread slider support
    const nm = `${parentName} ${ud.partObjId}`.toLowerCase();
    let sgn = 0;
    if (nm.endsWith('_r') || nm.includes('_r_') || nm.includes('right') || nm.includes('fr') || nm.includes('hr')) sgn = -1;
    else if (nm.endsWith('_l') || nm.includes('_l_') || nm.includes('left') || nm.includes('fl') || nm.includes('hl')) sgn = 1;

    bySlot[slot].push({
      bossId,
      slot,
      parentName,
      ancestry,
      sgn,
      geometry: clonedGeo,
      matDesc,
      userData: ud,
      pos: child.position.toArray(),
      rot: [child.rotation.x, child.rotation.y, child.rotation.z],
      scale: child.scale.toArray()
    });
  });

  const tpl = {
    bossId,
    meta,
    boneMeta,
    bySlot,
    availableSlots: CANONICAL_SLOTS.filter((s) => bySlot[s].length > 0)
  };
  _TEMPLATE_CACHE.set(bossId, tpl);
  return tpl;
}

// Catalog entries for all canonical slots across the 25 bosses
const FROST_AVAILABLE = new Set(['head', 'hair', 'headgear', 'torso', 'waist', 'legs', 'arms', 'backProp', 'weaponL', 'aura']);
const MOON_AVAILABLE = new Set(['head', 'hair', 'headgear', 'collar', 'torso', 'shoulders', 'legs', 'arms', 'backProp', 'weaponR', 'weaponL']);

const GARG_AVAILABLE = new Set(['head', 'torso', 'shoulders', 'waist', 'legs', 'arms']);
const DREAD_AVAILABLE = new Set(['head', 'headgear', 'collar', 'torso', 'shoulders', 'waist', 'legs', 'arms', 'backProp', 'weaponL']);
const THORN_AVAILABLE = new Set(['head', 'headgear', 'torso', 'shoulders', 'waist', 'legs', 'arms']);

function inferCatalogPresence(bossId, slot) {
  if (bossId === 'frost') return FROST_AVAILABLE.has(slot);
  if (bossId === 'moonhowl') return MOON_AVAILABLE.has(slot);
  if (bossId === 'gargantua') return GARG_AVAILABLE.has(slot);
  if (bossId === 'dreadnot') return DREAD_AVAILABLE.has(slot);
  if (bossId === 'thorndjinn') return THORN_AVAILABLE.has(slot);
  if (bossId === 'isoka' && slot === 'backProp') return false; // Isoka is explicitly capeless
  if (bossId === 'sugarplum' && (slot === 'backProp' || slot === 'weaponR')) return false; // Wingless gothic witch with raised left-arm starburst wand
  if (bossId === 'timeoracle' && (slot === 'weaponR' || slot === 'weaponL')) return false; // Open bell-sleeves in neutral
  if ((bossId === 'pip' || bossId === 'pop') && (slot === 'legs' || slot === 'waist')) return false;
  if (slot === 'aura') return bossId === 'lina' || bossId === 'frost' || bossId === 'starweaver' || bossId === 'timeoracle' || bossId === 'pip' || bossId === 'pop' || bossId === 'hollowwarden';
  return true;
}

export const CANONICAL_SLOT_PARTS = Object.fromEntries(
  CANONICAL_SLOTS.map((slot) => {
    const entries = [];
    for (const bossId of CANONICAL_BOSS_IDS) {
      if (!inferCatalogPresence(bossId, slot)) continue;
      const meta = CANONICAL_BOSS_META[bossId];
      entries.push({
        id: `canon_${bossId}_${slot}`,
        label: `${meta.displayName.split(',')[0]} (3D Canon)`,
        source: bossId.toUpperCase(),
        canonicalBossId: bossId,
        canonicalSlot: slot
      });
    }
    return [slot, entries];
  })
);

export function isCanonicalPartId(partId) {
  return typeof partId === 'string' && partId.startsWith('canon_');
}

export function parseCanonicalPartId(partId) {
  if (!isCanonicalPartId(partId)) return null;
  const rest = partId.slice(6); // strip 'canon_'
  const lastUnderscore = rest.lastIndexOf('_');
  if (lastUnderscore <= 0) return null;
  const bossId = rest.slice(0, lastUnderscore);
  const slot = rest.slice(lastUnderscore + 1);
  if (!CANONICAL_BOSS_META[bossId] || !CANONICAL_SLOTS.includes(slot)) return null;
  return { bossId, slot };
}

function mapQuadrupedBoneToHumanoid(boneName) {
  switch (boneName) {
    case 'pelvisPivot': return 'pelvis';
    case 'chestPivot': return 'chest';
    case 'neckPivot': return 'neck';
    case 'headPivot':
    case 'jawPivot': return 'head';
    case 'crestPivot':
    case 'crescentPlatePivot': return 'back_prop';
    case 'tailBase':
    case 'tailMid':
    case 'tailTip': return 'skirt_back';
    case 'shoulderFR': return 'upper_arm_R';
    case 'elbowFR': return 'forearm_R';
    case 'pawFR': return 'weapon_R';
    case 'shoulderFL': return 'upper_arm_L';
    case 'elbowFL': return 'forearm_L';
    case 'pawFL': return 'weapon_L';
    case 'hipHR': return 'thigh_R';
    case 'hockHR': return 'calf_R';
    case 'pawHR': return 'foot_R';
    case 'hipHL': return 'thigh_L';
    case 'hockHL': return 'calf_L';
    case 'pawHL': return 'foot_L';
    default: return 'chest';
  }
}

function mapHumanoidBoneToQuadruped(boneName) {
  switch (boneName) {
    case 'pelvis':
    case 'skirt_back':
    case 'skirt_front':
    case 'skirt_R':
    case 'skirt_L': return 'pelvisPivot';
    case 'spine':
    case 'chest': return 'chestPivot';
    case 'neck': return 'neckPivot';
    case 'head':
    case 'hair_root':
    case 'hair_mid':
    case 'hair_tip':
    case 'crown_ctrl': return 'headPivot';
    case 'clavicle_R':
    case 'clavicle_L':
    case 'back_prop': return 'crestPivot';
    case 'upper_arm_R': return 'shoulderFR';
    case 'forearm_R': return 'elbowFR';
    case 'hand_R':
    case 'weapon_R': return 'pawFR';
    case 'upper_arm_L': return 'shoulderFL';
    case 'forearm_L': return 'elbowFL';
    case 'hand_L':
    case 'weapon_L':
    case 'staff_ctrl': return 'pawFL';
    case 'thigh_R': return 'hipHR';
    case 'calf_R': return 'hockHR';
    case 'foot_R':
    case 'toe_R': return 'pawHR';
    case 'thigh_L': return 'hipHL';
    case 'calf_L': return 'hockHL';
    case 'foot_L':
    case 'toe_L': return 'pawHL';
    default: return 'chestPivot';
  }
}

function ensureFrostOrCustomBone(rig, tpl, parentName, slot) {
  const b = rig.bones;
  if (b[parentName]) return { bone: b[parentName], offset: [0, 0, 0], rotOffset: [0, 0, 0], crossBridge: null };

  // Handle Frost's custom bone naming onto humanoid skeleton
  if (tpl.bossId === 'frost') {
    const isFrostRig = Boolean(rig.isFrostRig);
    switch (parentName) {
      case 'root':
      case 'pedestal_ctrl':
        return { bone: rig.rootGroup, offset: [0, 0, 0], rotOffset: [0, 0, 0], crossBridge: null };
      case 'spine_01':
        return { bone: b.pelvis, offset: [0, 0.12, 0], rotOffset: [0, 0, 0], crossBridge: null };
      case 'spine_02':
        return { bone: b.spine, offset: [0, 0, 0], rotOffset: [0, 0, 0], crossBridge: null };
      case 'crown_ctrl':
        return {
          bone: b.head,
          offset: isFrostRig ? [0, 0.105, -0.006] : [0, 0.22, -0.01],
          rotOffset: [0, 0, 0],
          crossBridge: null
        };
      case 'hair_L':
        return {
          bone: b.head,
          offset: isFrostRig ? [0.088, 0.032, -0.014] : [0.095, 0.13, -0.014],
          rotOffset: [0.06, 0.08, 0.08],
          crossBridge: null
        };
      case 'hair_R':
        return {
          bone: b.head,
          offset: isFrostRig ? [-0.088, 0.032, -0.014] : [-0.095, 0.13, -0.014],
          rotOffset: [0.06, -0.08, -0.08],
          crossBridge: null
        };
      case 'hair_01':
        return { bone: b.hair_root || b.head, offset: [0, isFrostRig ? -0.13 : -0.02, 0.01], rotOffset: [0.16, 0, 0], crossBridge: null };
      case 'hair_02':
        return { bone: b.hair_mid || b.hair_root || b.head, offset: [0, -0.14, -0.03], rotOffset: [0.10, 0, 0], crossBridge: null };
      case 'staff_ctrl': {
        const scBone = b.staff_ctrl || rig.addBone('staff_ctrl', b.weapon_L || b.hand_L, 0, -0.01, -0.01);
        if (isFrostRig) scBone.rotation.set(0.04, 0.0, -1.16);
        return { bone: scBone, offset: [0, 0, 0], rotOffset: [0, 0, 0], crossBridge: null };
      }
      case 'toe_R':
        return { bone: b.foot_R, offset: [0, -0.034, 0.102], rotOffset: [0.16, 0, 0], crossBridge: null };
      case 'toe_L':
        return { bone: b.foot_L, offset: [0, -0.034, 0.102], rotOffset: [0.14, 0, 0], crossBridge: null };
      case 'skirt_center_tab':
        return { bone: b.skirt_front || b.pelvis, offset: [0, 0.01, 0.01], rotOffset: [-0.04, 0.02, -0.02], crossBridge: null };
      case 'skirt_slit_L':
        return { bone: b.skirt_L || b.pelvis, offset: [0.02, 0.01, 0.07], rotOffset: [-0.05, 0.42, 0.24], crossBridge: null };
      case 'skirt_slit_R':
        return { bone: b.skirt_R || b.pelvis, offset: [-0.02, 0.01, 0.07], rotOffset: [-0.05, -0.42, -0.24], crossBridge: null };
      case 'skirt_side_L':
        return { bone: b.skirt_L || b.pelvis, offset: [0.04, 0, -0.03], rotOffset: [0.06, 1.15, 0.24], crossBridge: null };
      case 'skirt_side_R':
        return { bone: b.skirt_R || b.pelvis, offset: [-0.04, 0, -0.03], rotOffset: [0.06, -1.15, -0.24], crossBridge: null };
      case 'skirt_back':
        return { bone: b.skirt_back || b.pelvis, offset: [0, 0.02, 0], rotOffset: [0.14, Math.PI, 0], crossBridge: null };
      case 'cape_L': {
        const bp = b.cloak_L || rig.addBone('cloak_L', b.back_prop || b.chest, 0.095, -0.02, 0.03);
        bp.rotation.set(0.06, -0.18, 0.08);
        return { bone: bp, offset: [0, 0, 0], rotOffset: [0, 0, 0], crossBridge: null };
      }
      case 'cape_R': {
        const bp = b.cloak_R || rig.addBone('cloak_R', b.back_prop || b.chest, -0.095, -0.02, 0.03);
        bp.rotation.set(0.06, 0.18, -0.08);
        return { bone: bp, offset: [0, 0, 0], rotOffset: [0, 0, 0], crossBridge: null };
      }
      case 'cape_C':
        return { bone: b.back_prop || b.chest, offset: [0, -0.06, 0.02], rotOffset: [0.10, 0, 0], crossBridge: null };
      case 'wing_outer_L': {
        const parentWing = b.cloak_L || ensureFrostOrCustomBone(rig, tpl, 'cape_L', slot).bone;
        const wl = b.wing_outer_L || rig.addBone('wing_outer_L', parentWing, 0.46, 0.24, -0.08);
        wl.rotation.set(0.02, -0.14, 0.06);
        return { bone: wl, offset: [0, 0, 0], rotOffset: [0, 0, 0], crossBridge: null };
      }
      case 'cape_outer_sweep': {
        const parentWing = b.cloak_R || ensureFrostOrCustomBone(rig, tpl, 'cape_R', slot).bone;
        const wr = b.wing_outer_R || rig.addBone('wing_outer_R', parentWing, -0.46, 0.24, -0.08);
        wr.rotation.set(0.02, 0.14, -0.06);
        return { bone: wr, offset: [0, 0, 0], rotOffset: [0, 0, 0], crossBridge: null };
      }
    }
  }

  // Re-create articulated custom bones from Lina / Batch-1 / Stage-2 (e.g. cape_upper, cape_mid, wheel_R, abdomen, stinger, aura_orbit)
  const bm = tpl.boneMeta[parentName];
  if (bm && bm.parentName !== 'root') {
    const parentTarget = ensureFrostOrCustomBone(rig, tpl, bm.parentName, slot);
    if (!b[parentName]) {
      const nb = rig.addBone(parentName, parentTarget.bone, bm.pos[0], bm.pos[1], bm.pos[2]);
      nb.rotation.set(bm.rot[0], bm.rot[1], bm.rot[2]);
      nb.scale.set(bm.scale[0], bm.scale[1], bm.scale[2]);
    }
    return { bone: b[parentName], offset: [0, 0, 0], rotOffset: [0, 0, 0], crossBridge: parentTarget.crossBridge };
  }

  // Cross-rig bridge: Quadruped part -> Biped rig OR Biped part -> Quadruped rig
  if (tpl.meta.isQuadruped && !rig.isQuadruped) {
    const mapped = mapQuadrupedBoneToHumanoid(parentName);
    return {
      bone: b[mapped] || b.chest || rig.rootGroup,
      offset: mapped === 'head' ? [0, 0.12, 0.12] : [0, 0, 0],
      rotOffset: [0, 0, 0],
      crossBridge: 'quad_to_biped'
    };
  }
  if (!tpl.meta.isQuadruped && rig.isQuadruped) {
    const mapped = mapHumanoidBoneToQuadruped(parentName);
    const isHeadish = mapped === 'headPivot';
    return {
      bone: b[mapped] || b.chestPivot || rig.rootGroup,
      offset: isHeadish ? [0.16, 0.04, 0] : [0, 0, 0],
      rotOffset: [0, 0, 0],
      crossBridge: 'biped_to_quad'
    };
  }

  return { bone: b.chest || rig.rootGroup, offset: [0, 0, 0], rotOffset: [0, 0, 0], crossBridge: null };
}

export function attachCanonicalPartToRig(rig, partId, mats, tracker, opts = {}) {
  const parsed = parseCanonicalPartId(partId);
  if (!parsed) return false;
  const tpl = getCanonicalTemplate(parsed.bossId);
  if (!tpl) return false;
  const items = tpl.bySlot[parsed.slot] || [];
  if (items.length === 0) return true;

  const isCrossQuadToBiped = Boolean(tpl.meta.isQuadruped && !rig.isQuadruped);
  const isCrossBipedToQuad = Boolean(!tpl.meta.isQuadruped && rig.isQuadruped);

  // Group extracted meshes by target bone + local offset so partTweaks & spread sliders behave predictably
  const bucketMap = new Map();

  for (const item of items) {
    let resolvedBoneName = item.parentName;
    if (isCrossQuadToBiped) resolvedBoneName = mapQuadrupedBoneToHumanoid(item.parentName);
    else if (isCrossBipedToQuad) resolvedBoneName = mapHumanoidBoneToQuadruped(item.parentName);

    const forceFrostCustom = tpl.bossId === 'frost' && item.parentName === 'skirt_back';
    const target = (!forceFrostCustom && rig.bones[resolvedBoneName])
      ? { bone: rig.bones[resolvedBoneName], offset: [0, 0, 0], rotOffset: [0, 0, 0], crossBridge: isCrossQuadToBiped ? 'quad_to_biped' : (isCrossBipedToQuad ? 'biped_to_quad' : null) }
      : ensureFrostOrCustomBone(rig, tpl, item.parentName, parsed.slot);

    const key = `${target.bone.uuid}__${item.sgn}`;
    let slotGrp = bucketMap.get(key);
    if (!slotGrp) {
      slotGrp = new THREE.Group();
      slotGrp.name = `slot_canon_${parsed.bossId}_${parsed.slot}_${item.sgn}`;
      if (target.crossBridge === 'quad_to_biped') {
        slotGrp.rotation.y = -Math.PI * 0.5;
      } else if (target.crossBridge === 'biped_to_quad') {
        slotGrp.rotation.y = Math.PI * 0.5;
      }
      target.bone.add(slotGrp);
      if (tracker) tracker.push({ node: slotGrp, sgn: item.sgn });
      bucketMap.set(key, slotGrp);
    }

    const mat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(item.matDesc.colorHex),
      roughness: item.matDesc.roughness,
      metalness: item.matDesc.metalness,
      emissive: item.matDesc.emissive ? new THREE.Color(item.matDesc.colorHex) : new THREE.Color(0x000000),
      emissiveIntensity: item.matDesc.emissiveIntensity
    });

    const mesh = new THREE.Mesh(item.geometry.clone(), mat);
    mesh.name = item.userData.partObjId;
    mesh.userData = {
      ...item.userData,
      baseRgb: item.userData.baseRgb.slice(),
      shadowRgb: item.userData.shadowRgb.slice(),
      hiRgb: item.userData.hiRgb.slice(),
      accentRgb: item.userData.accentRgb.slice()
    };

    // Apply Frost non-Frost-rig Y adjustment if kitbashed onto taller Lina/Conductor frame
    let adjX = item.pos[0] + target.offset[0];
    let adjY = item.pos[1] + target.offset[1];
    let adjZ = item.pos[2] + target.offset[2];
    if (tpl.bossId === 'frost' && !rig.isFrostRig && item.parentName === 'head') {
      adjY += 0.11;
    }

    if (target.rotOffset[0] || target.rotOffset[1] || target.rotOffset[2]) {
      const subPivot = new THREE.Group();
      subPivot.position.set(target.offset[0], target.offset[1], target.offset[2]);
      subPivot.rotation.set(target.rotOffset[0], target.rotOffset[1], target.rotOffset[2]);
      mesh.position.set(item.pos[0], item.pos[1], item.pos[2]);
      mesh.rotation.set(item.rot[0], item.rot[1], item.rot[2]);
      mesh.scale.set(item.scale[0], item.scale[1], item.scale[2]);
      subPivot.add(mesh);
      slotGrp.add(subPivot);
    } else {
      mesh.position.set(adjX, adjY, adjZ);
      mesh.rotation.set(item.rot[0], item.rot[1], item.rot[2]);
      mesh.scale.set(item.scale[0], item.scale[1], item.scale[2]);
      slotGrp.add(mesh);
    }
  }

  return true;
}

export function getCanonicalTemplateForBoss(bossId) {
  return getCanonicalTemplate(bossId);
}
