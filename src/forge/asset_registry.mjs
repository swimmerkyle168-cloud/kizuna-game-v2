/**
 * KIZUNA IN-HOUSE FORGE — CANONICAL ASSET REGISTRY, COMPONENT WEAPON ASSEMBLY & ANATOMICAL UNDERLAY
 *
 * Strictly forbids filename-similarity guessing or substring heuristics.
 * Every part, weapon sub-component (`blade` | `guard` | `grip` | `pommel`), armor module,
 * crystal preset, and external `.glb` attachment is addressed exclusively by immutable canonical ID.
 */
import * as THREE from 'three';
import {
  makePartMesh,
  createExtrudedGeo,
  hexToRgb
} from '../shared/kizuna_3d_skeletal_engine.mjs';
import {
  MODULAR_PART_CATALOG,
  DEFAULT_WEAPON_FORGE,
  SWORD_SMITH_OPTIONS
} from '../shared/kizuna_modular_part_kit.mjs';
import { CANONICAL_BOSS_META } from '../shared/kizuna_canonical_boss_adapter.mjs';
import { ECO_PRIORITY_ASSET_SPECS } from '../shared/ecosystem_art_and_animation.mjs';

export const ALL_BODY_PLANS = Object.freeze([
  'biped',
  'quadruped',
  'floating_biped',
  'giant',
  'winged',
  'mounted',
  'serpentine',
  'segmented',
  'amorphous'
]);

const HUMANOID_BODY_PLANS = Object.freeze([
  'biped',
  'floating_biped',
  'giant',
  'winged',
  'mounted'
]);

const SLOT_PARENT_BONE_MAP = Object.freeze({
  head: 'head',
  hair: 'head',
  headgear: 'head',
  collar: 'chest',
  torso: 'chest',
  shoulders: 'clavicle_R',
  waist: 'pelvis',
  legs: 'pelvis',
  arms: 'upper_arm_R',
  backProp: 'back_prop',
  weaponR: 'weapon_R',
  weaponL: 'weapon_L',
  aura: 'root',
  companions: 'root'
});

const SLOT_SEMANTICS_MAP = Object.freeze({
  head: ['head', 'face', 'portrait'],
  hair: ['hair', 'crown_silhouette'],
  headgear: ['crown', 'helm', 'headwear'],
  collar: ['neck_guard', 'collar'],
  torso: ['core_anatomy', 'chest', 'bodice'],
  shoulders: ['pauldrons', 'shoulder_armor'],
  waist: ['belt', 'tassets', 'waist_trim'],
  legs: ['lower_body', 'greaves', 'skirt'],
  arms: ['forearms', 'gauntlets', 'sleeves'],
  backProp: ['wings', 'cape', 'tail', 'back_silhouette'],
  weaponR: ['primary_weapon', 'right_hand_socket'],
  weaponL: ['offhand_weapon', 'left_hand_socket'],
  aura: ['ambient_vfx', 'pedestal'],
  companions: ['pet_companion', 'tether_source']
});

export function computeDeterministicContentHash(payload) {
  const json = typeof payload === 'string' ? payload : JSON.stringify(payload);
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < json.length; i++) {
    const ch = json.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193) >>> 0;
    h2 = (Math.imul(h2 ^ ch, 0x85ebca6b) + (i & 255)) >>> 0;
  }
  return `kzh_${h1.toString(16).padStart(8, '0')}${h2.toString(16).padStart(8, '0')}`;
}

function clampNum(v, lo, hi, fallback) {
  const n = Number(v);
  return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : fallback;
}

function resolveColorHex(hexStr, fallbackHex) {
  const s = String(hexStr || '').trim();
  return /^#[0-9a-fA-F]{6}$/.test(s) ? s : fallbackHex;
}

function shadeHex(hex, factor = 0.72) {
  const [r, g, b] = hexToRgb(resolveColorHex(hex, '#94a3b8'));
  const q = (x) => Math.max(0, Math.min(255, Math.round(x * factor))).toString(16).padStart(2, '0');
  return `#${q(r)}${q(g)}${q(b)}`;
}

function buildSubMat(baseMat, customHex, detailPattern, forceEmissive = false) {
  const fallback = baseMat || {
    baseHex: '#cbd5e1',
    shadowHex: '#475569',
    hiHex: '#f8fafc',
    accentHex: '#fde68a',
    bank: 'metal',
    detailPattern: null,
    emissive: false
  };
  const hex = resolveColorHex(customHex, fallback.baseHex);
  return {
    ...fallback,
    baseHex: hex,
    shadowHex: customHex ? shadeHex(hex, 0.56) : fallback.shadowHex,
    hiHex: customHex ? shadeHex(hex, 1.32) : fallback.hiHex,
    detailPattern: detailPattern === 'smooth' ? null : (detailPattern || fallback.detailPattern || null),
    emissive: forceEmissive || !!fallback.emissive
  };
}

/**
 * Canonical sub-component library for modular weapon assembly.
 * Allows replacing ONLY `blade`, `guard`, `grip`, or `pommel` without disturbing sibling nodes.
 */
export const WEAPON_SUBCOMPONENT_CATALOG = Object.freeze({
  blade: [
    ...SWORD_SMITH_OPTIONS.bladeShapes.map((b) => ({
      id: `blade_${b.id}`,
      shapeKey: b.id,
      label: b.label,
      boundsDim: [0.16, 1.38, 0.04],
      materialIds: ['metal', 'glow'],
      semanticIds: ['weapon_blade', 'cutting_edge', b.id]
    })),
    {
      id: 'blade_glacial_crystal',
      shapeKey: 'glacial_crystal',
      label: 'Glacial Crystal Spire Blade',
      boundsDim: [0.18, 1.42, 0.05],
      materialIds: ['armor', 'glow'],
      semanticIds: ['weapon_blade', 'crystal_edge', 'frost']
    }
  ],
  guard: [
    ...SWORD_SMITH_OPTIONS.guardStyles.map((g) => ({
      id: `guard_${g.id}`,
      styleKey: g.id,
      label: g.label,
      boundsDim: [0.44, 0.14, 0.06],
      materialIds: ['gold', 'glow'],
      semanticIds: ['weapon_guard', 'crossguard', g.id]
    })),
    {
      id: 'guard_none',
      styleKey: 'none',
      label: 'Guardless Collar',
      boundsDim: [0.06, 0.04, 0.04],
      materialIds: ['gold'],
      semanticIds: ['weapon_guard', 'minimal']
    }
  ],
  grip: [
    {
      id: 'grip_wrapped_leather',
      gripStyle: 'wrapped_leather',
      label: 'Wrapped Leather Hilt',
      gripLen: 1.0,
      boundsDim: [0.05, 0.28, 0.05],
      materialIds: ['darkCloth', 'gold'],
      semanticIds: ['weapon_grip', 'hand_hold']
    },
    {
      id: 'grip_long_twohand',
      gripStyle: 'long_twohand',
      label: 'Two-Handed Bastard Hilt',
      gripLen: 1.36,
      boundsDim: [0.05, 0.38, 0.05],
      materialIds: ['darkCloth', 'gold'],
      semanticIds: ['weapon_grip', 'two_handed']
    },
    {
      id: 'grip_filigree_ivory',
      gripStyle: 'filigree_ivory',
      label: 'Ivory Filigree Hilt',
      gripLen: 0.95,
      boundsDim: [0.05, 0.27, 0.05],
      materialIds: ['cloth', 'gold'],
      semanticIds: ['weapon_grip', 'royal_hilt']
    }
  ],
  pommel: SWORD_SMITH_OPTIONS.pommelStyles.map((p) => ({
    id: `pommel_${p.id}`,
    pommelKey: p.id,
    label: p.label,
    boundsDim: [0.09, 0.09, 0.06],
    materialIds: ['gold', 'glow'],
    semanticIds: ['weapon_pommel', p.id]
  }))
});

export const CRYSTAL_SHELL_PRESETS = Object.freeze([
  {
    id: 'crystal_frost_glacier',
    label: 'Glacial Sapphire Cluster',
    crystalHex: '#7dd3fc',
    edgeHex: '#e0f2fe',
    shellThickness: 0.024,
    spireCount: 14,
    boundsDim: [0.35, 0.45, 0.35]
  },
  {
    id: 'crystal_void_amethyst',
    label: 'Void Amethyst Growth',
    crystalHex: '#a855f7',
    edgeHex: '#f3e8ff',
    shellThickness: 0.028,
    spireCount: 16,
    boundsDim: [0.38, 0.48, 0.38]
  },
  {
    id: 'crystal_pyre_ruby',
    label: 'Solar Ruby Encrustation',
    crystalHex: '#f43f5e',
    edgeHex: '#fef08a',
    shellThickness: 0.026,
    spireCount: 12,
    boundsDim: [0.34, 0.42, 0.34]
  }
]);

function inferBodyPlansForPart(slot, part) {
  const src = String(part?.source || '').toUpperCase();
  const id = String(part?.id || '').toLowerCase();
  if (src === 'MOON' || src === 'QUAD' || id.includes('quad_')) return ['quadruped'];
  if (src === 'FLY' || src === 'VESPA') return ['winged', 'segmented'];
  if (src === 'SPDR' || src === 'BUG') return ['segmented'];
  if (src === 'PIP' || src === 'POP' || id.includes('_orb_')) return ['floating_biped', 'amorphous'];
  if (src === 'LEVI') return ['serpentine', 'biped'];
  if (src === 'GARG' || src === 'DREAD') return ['giant', 'biped'];
  if (slot === 'aura' || slot === 'companions' || slot === 'weaponR' || slot === 'weaponL') {
    return [...ALL_BODY_PLANS];
  }
  return [...HUMANOID_BODY_PLANS];
}

export class AssetRegistry {
  constructor() {
    this._byId = new Map();
    this._ordered = [];
  }

  register(entry) {
    if (!entry || typeof entry.id !== 'string' || !entry.id.trim()) {
      throw new Error('AssetRegistry.register requires an immutable non-empty string id');
    }
    const id = entry.id.trim();
    const rawBounds = [...(entry.boundsDim || [0.3, 0.3, 0.3])];
    const normStatus = ['approved', 'calibrated', 'draft'].includes(String(entry.approvalStatus || '').toLowerCase())
      ? String(entry.approvalStatus).toLowerCase()
      : 'calibrated';
    const owner = String(entry.owner || entry.author || 'kizuna_forge').trim();
    const author = String(entry.author || entry.owner || 'KIZUNA Studio').trim();
    const dimensions = Object.freeze({
      widthWu: Number((entry.dimensions?.widthWu ?? rawBounds[0] ?? 0.3).toFixed(4)),
      heightWu: Number((entry.dimensions?.heightWu ?? rawBounds[1] ?? 0.3).toFixed(4)),
      depthWu: Number((entry.dimensions?.depthWu ?? rawBounds[2] ?? 0.3).toFixed(4)),
      unit: entry.dimensions?.unit || 'wu'
    });
    const normalized = Object.freeze({
      id,
      label: entry.label || id,
      version: String(entry.version || '1.0.0').trim(),
      owner,
      author,
      type: entry.type || 'character_part',
      slot: entry.slot || null,
      subRole: entry.subRole || null,
      source: entry.source || 'FORGE',
      sourceFile: entry.sourceFile || 'src/forge/asset_registry.mjs',
      compatibleBodyPlans: Object.freeze([...(entry.compatibleBodyPlans || ALL_BODY_PLANS)]),
      attachmentPoints: Object.freeze([...(entry.attachmentPoints || [])]),
      materialIds: Object.freeze([...(entry.materialIds || ['cloth'])]),
      semanticIds: Object.freeze([...(entry.semanticIds || [])]),
      localTransform: Object.freeze({
        pos: entry.localTransform?.pos || [0, 0, 0],
        rot: entry.localTransform?.rot || [0, 0, 0],
        scale: entry.localTransform?.scale || [1, 1, 1]
      }),
      boundsDim: Object.freeze(rawBounds),
      dimensions,
      defaultParentBone: entry.defaultParentBone || 'root',
      approvalStatus: normStatus,
      dependencies: Object.freeze([...(entry.dependencies || [])]),
      metadata: entry.metadata || null,
      contentHash: entry.contentHash || computeDeterministicContentHash({
        id,
        version: entry.version || '1.0.0',
        type: entry.type,
        slot: entry.slot,
        subRole: entry.subRole,
        sourceFile: entry.sourceFile,
        boundsDim: rawBounds,
        defaultParentBone: entry.defaultParentBone
      })
    });
    const existingIdx = this._ordered.findIndex((x) => x.id === id);
    this._byId.set(id, normalized);
    if (existingIdx >= 0) this._ordered[existingIdx] = normalized;
    else this._ordered.push(normalized);
    return normalized;
  }

  /**
   * Exact canonical ID lookup ONLY. Never performs filename or substring similarity fallback.
   */
  resolveById(id) {
    if (typeof id !== 'string') return null;
    return this._byId.get(id) || null;
  }

  assertExactAssetId(id, context = 'AssetRegistry') {
    const found = this.resolveById(id);
    if (!found) {
      throw new Error(`${context}: Unknown canonical asset id "${String(id)}" (similarity fallback forbidden)`);
    }
    return found;
  }

  has(id) {
    return this._byId.has(id);
  }

  setApprovalStatus(id, status) {
    const existing = this.assertExactAssetId(id, 'setApprovalStatus');
    const nextStatus = String(status || '').toLowerCase();
    if (!['approved', 'calibrated', 'draft'].includes(nextStatus)) {
      throw new Error(`setApprovalStatus: invalid approvalStatus "${String(status)}"`);
    }
    if (existing.approvalStatus === nextStatus) return existing;
    return this.register({
      ...existing,
      approvalStatus: nextStatus
    });
  }

  getDraftAssets() {
    return this._ordered.filter((item) => item.approvalStatus === 'draft');
  }

  validateAssetCatalogSchema() {
    const issues = [];
    const byApprovalStatus = { approved: 0, calibrated: 0, draft: 0 };
    let handoffPathCount = 0;
    const legacyHandoffDir = ['kizuna', '2', 'handoff'].join('-');
    for (const item of this._ordered) {
      if (item.approvalStatus in byApprovalStatus) {
        byApprovalStatus[item.approvalStatus]++;
      } else {
        issues.push({ id: item.id, field: 'approvalStatus', reason: `Invalid status "${item.approvalStatus}"` });
      }
      if (!item.version) issues.push({ id: item.id, field: 'version', reason: 'Missing version' });
      if (!item.owner) issues.push({ id: item.id, field: 'owner', reason: 'Missing owner' });
      if (!item.author) issues.push({ id: item.id, field: 'author', reason: 'Missing author' });
      if (!item.dimensions || !(item.dimensions.widthWu > 0) || !(item.dimensions.heightWu > 0) || !(item.dimensions.depthWu > 0)) {
        issues.push({ id: item.id, field: 'dimensions', reason: 'Missing or non-positive world-unit dimensions' });
      }
      if (!item.sourceFile || item.sourceFile.includes(legacyHandoffDir)) {
        if (item.sourceFile?.includes(legacyHandoffDir)) handoffPathCount++;
        issues.push({ id: item.id, field: 'sourceFile', reason: `Invalid sourceFile "${item.sourceFile || ''}"` });
      }
      if (!Array.isArray(item.dependencies)) {
        issues.push({ id: item.id, field: 'dependencies', reason: 'dependencies must be an array' });
      }
    }
    return {
      valid: issues.length === 0,
      total: this._ordered.length,
      byApprovalStatus,
      draftCount: byApprovalStatus.draft,
      handoffPathCount,
      issueCount: issues.length,
      issues: issues.slice(0, 50)
    };
  }

  registerGlbAsset(att) {
    if (!att || !att.id) throw new Error('registerGlbAsset requires { id, targetSocket|targetBone }');
    return this.register({
      id: att.id,
      label: att.label || att.name || att.id,
      version: att.version || '1.0.0-glb',
      owner: att.owner || 'creator_import',
      author: att.author || 'Creator Import',
      type: 'glb_attachment',
      slot: 'glbAttachment',
      source: 'GLB',
      sourceFile: att.sourceFile || att.fileName || 'user://uploaded.glb',
      compatibleBodyPlans: [...ALL_BODY_PLANS],
      attachmentPoints: [att.targetSocket || att.targetBone || 'WEAPON_SOCKET_R'],
      materialIds: att.materialIds || ['glb_pbr'],
      semanticIds: ['external_glb', ...(att.semanticIds || [])],
      localTransform: {
        pos: att.pos || [0, 0, 0],
        rot: att.rot || [0, 0, 0],
        scale: typeof att.scale === 'number' ? [att.scale, att.scale, att.scale] : (att.scale || [1, 1, 1])
      },
      boundsDim: att.boundsDim || [0.5, 0.5, 0.5],
      defaultParentBone: att.targetBone || 'weapon_R',
      approvalStatus: att.approvalStatus || 'draft',
      dependencies: att.dependencies || [att.targetBone || 'weapon_R']
    });
  }

  query(filters = {}) {
    const qText = filters.text ? String(filters.text).trim().toLowerCase() : '';
    return this._ordered.filter((item) => {
      if (filters.type && item.type !== filters.type) return false;
      if (filters.slot && item.slot !== filters.slot) return false;
      if (filters.subRole && item.subRole !== filters.subRole) return false;
      if (filters.bodyPlan && !item.compatibleBodyPlans.includes(filters.bodyPlan)) return false;
      if (filters.approvalStatus && item.approvalStatus !== filters.approvalStatus) return false;
      if (qText) {
        const hay = `${item.id} ${item.label} ${item.source} ${item.owner} ${item.semanticIds.join(' ')}`.toLowerCase();
        if (!hay.includes(qText)) return false;
      }
      return true;
    });
  }

  listAll() {
    return this._ordered.slice();
  }

  getSummary() {
    const byType = {};
    const byApprovalStatus = { approved: 0, calibrated: 0, draft: 0 };
    for (const item of this._ordered) {
      byType[item.type] = (byType[item.type] || 0) + 1;
      if (item.approvalStatus in byApprovalStatus) {
        byApprovalStatus[item.approvalStatus]++;
      }
    }
    return {
      total: this._ordered.length,
      byType,
      byApprovalStatus
    };
  }
}

export function buildDefaultAssetRegistry() {
  const reg = new AssetRegistry();

  // 1. Register all modular character/boss/armor/weapon slots from MODULAR_PART_CATALOG
  for (const [slot, items] of Object.entries(MODULAR_PART_CATALOG)) {
    if (!Array.isArray(items)) continue;
    const isArmor = slot === 'shoulders' || slot === 'collar' || slot === 'waist' || slot === 'headgear';
    const isWeapon = slot === 'weaponR' || slot === 'weaponL';
    for (const item of items) {
      const id = slot === 'companions' ? `companion_${item.id}` : item.id;
      const isCanon = id.startsWith('canon_');
      const sourceFile = isCanon
        ? 'src/shared/kizuna_canonical_boss_adapter.mjs'
        : 'src/shared/kizuna_modular_part_kit.mjs';
      const parentBone = SLOT_PARENT_BONE_MAP[slot] || 'root';
      reg.register({
        id,
        label: item.label || id,
        version: isCanon ? '1.1.0' : '1.0.0',
        owner: isCanon ? 'boss_pipeline' : 'kizuna_forge',
        author: isCanon ? 'KIZUNA Canonical Adapter' : 'KIZUNA Forge Studio',
        type: isWeapon ? 'weapon_assembly' : isArmor ? 'armor_part' : 'character_part',
        slot,
        source: item.source || 'CORE',
        sourceFile,
        compatibleBodyPlans: inferBodyPlansForPart(slot, item),
        attachmentPoints: [parentBone],
        materialIds: isWeapon ? ['metal', 'gold', 'glow'] : isArmor ? ['armor', 'gold'] : ['cloth', 'skin'],
        semanticIds: [...(SLOT_SEMANTICS_MAP[slot] || []), ...(isCanon ? ['canonical_boss_part'] : [])],
        boundsDim: isWeapon ? [0.22, 1.35, 0.14] : [0.38, 0.44, 0.28],
        defaultParentBone: parentBone,
        approvalStatus: isCanon ? 'approved' : 'calibrated',
        dependencies: item.source && CANONICAL_BOSS_META[item.source.toLowerCase()]
          ? [`boss_${item.source.toLowerCase()}`, parentBone]
          : [parentBone],
        metadata: { tag: item.tag || '', rawId: item.id }
      });
    }
  }

  // 2. Register addressable weapon sub-components (`blade`, `guard`, `grip`, `pommel`)
  for (const [role, list] of Object.entries(WEAPON_SUBCOMPONENT_CATALOG)) {
    for (const sub of list) {
      reg.register({
        id: sub.id,
        label: sub.label,
        version: '1.0.0',
        owner: 'weapon_forge',
        author: 'KIZUNA Weapon Smith',
        type: 'weapon_subcomponent',
        slot: `weapon_${role}`,
        subRole: role,
        source: 'FORGE_SMITH',
        sourceFile: 'src/forge/asset_registry.mjs',
        compatibleBodyPlans: [...ALL_BODY_PLANS],
        attachmentPoints: [role === 'blade' ? 'GUARD_MOUNT' : role === 'guard' ? 'HILT_TOP' : 'WEAPON_SOCKET_R'],
        materialIds: sub.materialIds,
        semanticIds: sub.semanticIds,
        boundsDim: sub.boundsDim,
        defaultParentBone: 'weapon_R',
        approvalStatus: 'calibrated',
        dependencies: ['weapon_R', 'WEAPON_GRIP_R'],
        metadata: sub
      });
    }
  }

  // 3. Register physical Crystal Shell presets
  for (const cry of CRYSTAL_SHELL_PRESETS) {
    reg.register({
      id: cry.id,
      label: cry.label,
      version: '1.0.0',
      owner: 'vfx_materials',
      author: 'KIZUNA Materials Team',
      type: 'crystal_preset',
      slot: 'modifier_crystal',
      source: 'FORGE_MODIFIER',
      sourceFile: 'src/forge/materials_vfx.mjs',
      compatibleBodyPlans: [...ALL_BODY_PLANS],
      attachmentPoints: ['chest', 'upper_arm_R', 'upper_arm_L', 'clavicle_R', 'clavicle_L'],
      materialIds: ['crystal', 'glow'],
      semanticIds: ['crystal_shell_modifier', 'extruded_shards'],
      boundsDim: cry.boundsDim,
      defaultParentBone: 'chest',
      approvalStatus: 'calibrated',
      dependencies: ['chest', 'clavicle_R', 'clavicle_L'],
      metadata: cry
    });
  }

  // 4. Register canonical anatomical underlay kit
  reg.register({
    id: 'anatomy_bare_shoulder_underlay',
    label: 'Anatomical Bare Shoulder & Collarbone Underlay',
    version: '1.1.0',
    owner: 'rigging_core',
    author: 'KIZUNA Rigging Team',
    type: 'character_part',
    slot: 'anatomy_underlay',
    source: 'CORE_ANATOMY',
    sourceFile: 'src/forge/asset_registry.mjs',
    compatibleBodyPlans: [...HUMANOID_BODY_PLANS],
    attachmentPoints: ['clavicle_R', 'clavicle_L', 'chest'],
    materialIds: ['skin', 'skinBright'],
    semanticIds: ['bare_anatomy', 'deltoid', 'collarbone', 'trapezius'],
    boundsDim: [0.46, 0.22, 0.20],
    defaultParentBone: 'chest',
    approvalStatus: 'approved',
    dependencies: ['chest', 'clavicle_R', 'clavicle_L']
  });

  // 5. Register initial draft prototype asset so draft tracking & Catalog filters are exercised
  reg.register({
    id: 'draft_proto_valkyrie_mantle',
    label: 'Draft Valkyrie Wing-Shoulder Mantle',
    version: '0.9.0-draft',
    owner: 'kizuna_forge',
    author: 'KIZUNA Tech Art',
    type: 'armor_part',
    slot: 'shoulders',
    source: 'FORGE_DRAFT',
    sourceFile: 'src/forge/asset_registry.mjs',
    compatibleBodyPlans: [...HUMANOID_BODY_PLANS],
    attachmentPoints: ['clavicle_R', 'clavicle_L'],
    materialIds: ['armor', 'gold', 'glow'],
    semanticIds: ['pauldrons', 'shoulder_armor', 'draft_prototype'],
    boundsDim: [0.42, 0.26, 0.24],
    defaultParentBone: 'clavicle_R',
    approvalStatus: 'draft',
    dependencies: ['clavicle_R', 'clavicle_L', 'chest'],
    metadata: { tag: 'In-review shoulder mantle prototype', rawId: 'none' }
  });

  // 6. Register ECO-E4 priority flora, fungi & ambient fauna candidate assets (draft, TECHNICAL_BASELINE untouched)
  for (const eco of ECO_PRIORITY_ASSET_SPECS) {
    reg.register({
      id: eco.id,
      label: eco.label,
      version: '1.0.0-eco-e4',
      owner: 'ecosystem_pipeline',
      author: 'KIZUNA Art Dept',
      type: eco.type,
      slot: 'environment_eco',
      source: 'ECO_E4_CANDIDATE',
      sourceFile: 'src/shared/sanctuary_flora_and_terrain.mjs',
      compatibleBodyPlans: ['static_prop'],
      attachmentPoints: ['root'],
      materialIds: [eco.materialBank.toLowerCase()],
      semanticIds: [eco.speciesId, eco.markClass.toLowerCase(), 'eco_e4_candidate'],
      boundsDim: [...eco.boundsDim],
      defaultParentBone: 'root',
      approvalStatus: 'draft',
      dependencies: [],
      metadata: {
        bakePitchDeg: 38,
        materialBankId: eco.materialBankId,
        animProfile: eco.animProfile,
        builderFn: eco.builderFn,
        biomes: [...eco.biomes],
      },
    });
  }

  return reg;
}

export const DEFAULT_FORGE_ASSET_REGISTRY = buildDefaultAssetRegistry();

function buildBladeSubNode(bladeNode, wf, mats, prefix) {
  const bLen = clampNum(wf?.bladeLen, 0.65, 1.55, 1.0);
  const bWid = clampNum(wf?.bladeWidth, 0.60, 1.65, 1.0);
  const bThk = clampNum(wf?.bladeThickness, 0.65, 1.60, 1.0);
  const grLen = clampNum(wf?.gripLen, 0.70, 1.50, 1.0);
  const shape = wf?.bladeShape || 'broad_greatsword';
  const edge = wf?.edgeDetail || 'fullered';
  const pat = wf?.detailPattern || 'blade_runes';

  const isCrystal = shape === 'glacial_crystal';
  const bladeMat = buildSubMat(
    isCrystal ? (mats.glow || mats.metal) : mats.metal,
    wf?.bladeHex || (isCrystal ? '#7dd3fc' : ''),
    pat,
    isCrystal
  );
  const trimMat = buildSubMat(mats.gold, wf?.guardHex, pat === 'smooth' ? null : 'filigree', false);
  const edgeMat = buildSubMat(mats.glow, wf?.edgeHex, pat, true);

  const guardY = (0.28 * grLen) * 0.46;
  const bladeStartY = guardY + 0.03;
  const bladeTotalH = 1.32 * bLen;
  let tipX = 0;
  let tipY = bladeStartY + bladeTotalH;
  const hw = 0.048 * bWid;
  const depth = 0.020 * bThk;
  const bevel = 0.0055 * Math.sqrt(bThk);

  if (shape === 'curved_katana') {
    const curveOffset = 0.115 * bLen;
    tipX = curveOffset;
    const pts = [];
    for (let i = 0; i <= 6; i++) {
      const u = i / 6;
      const sway = Math.pow(u, 1.85) * curveOffset;
      const w = hw * 0.62 * (1 - u * 0.42);
      pts.push([sway - w, bladeStartY + u * bladeTotalH]);
    }
    pts.push([curveOffset + hw * 0.25, tipY + 0.05]);
    for (let i = 6; i >= 0; i--) {
      const u = i / 6;
      const sway = Math.pow(u, 1.85) * curveOffset;
      const w = hw * 0.68 * (1 - u * 0.36);
      pts.push([sway + w, bladeStartY + u * bladeTotalH]);
    }
    bladeNode.add(makePartMesh(createExtrudedGeo(pts, depth * 0.85, bevel * 0.85), bladeMat, `${prefix}_BLADE`, { partLayer: 'SWORD' }));
  } else if (shape === 'wavy_flamberge') {
    const leftPts = [];
    const rightPts = [];
    for (let i = 0; i <= 14; i++) {
      const u = i / 14;
      const y = bladeStartY + u * bladeTotalH * 0.94;
      const taper = 1 - u * 0.46;
      const wave = Math.sin(u * Math.PI * 5.0) * hw * 0.34 * taper;
      const baseW = hw * taper;
      leftPts.push([-(baseW + wave), y]);
      rightPts.push([baseW - wave, y]);
    }
    const pts = [...leftPts, [0, tipY], ...rightPts.reverse()];
    bladeNode.add(makePartMesh(createExtrudedGeo(pts, depth, bevel), bladeMat, `${prefix}_BLADE`, { partLayer: 'SWORD' }));
  } else if (shape === 'twin_fang') {
    for (const sgn of [-1, 1]) {
      const tineGeo = createExtrudedGeo([
        [sgn * 0.012 * bWid, bladeStartY],
        [sgn * hw * 1.15, bladeStartY + bladeTotalH * 0.12],
        [sgn * hw * 1.05, bladeStartY + bladeTotalH * 0.72],
        [sgn * hw * 0.58, tipY + 0.02],
        [sgn * hw * 0.26, bladeStartY + bladeTotalH * 0.68],
        [sgn * 0.018 * bWid, bladeStartY + bladeTotalH * 0.14]
      ], depth, bevel);
      bladeNode.add(makePartMesh(tineGeo, bladeMat, `${prefix}_FANG_${sgn > 0 ? 'L' : 'R'}`, { partLayer: 'SWORD' }));
    }
    const core = makePartMesh(
      createExtrudedGeo([[-0.014 * bWid, bladeStartY + 0.04], [0.014 * bWid, bladeStartY + 0.04], [0.008 * bWid, bladeStartY + bladeTotalH * 0.78], [-0.008 * bWid, bladeStartY + bladeTotalH * 0.78]], depth * 0.55, 0.002),
      edgeMat, `${prefix}_RUNE_CORE`, { partLayer: 'SWORD' }
    );
    bladeNode.add(core);
  } else if (shape === 'serrated_cleaver') {
    tipX = hw * 0.95;
    const pts = [
      [-hw * 0.75, bladeStartY],
      [-hw * 0.85, bladeStartY + bladeTotalH * 0.62],
      [-hw * 0.45, bladeStartY + bladeTotalH * 0.88],
      [hw * 0.95, tipY],
      [hw * 1.55, bladeStartY + bladeTotalH * 0.84],
      [hw * 1.10, bladeStartY + bladeTotalH * 0.64],
      [hw * 1.38, bladeStartY + bladeTotalH * 0.52],
      [hw * 0.98, bladeStartY + bladeTotalH * 0.40],
      [hw * 1.28, bladeStartY + bladeTotalH * 0.28],
      [hw * 0.82, bladeStartY + bladeTotalH * 0.16],
      [hw * 0.95, bladeStartY]
    ];
    bladeNode.add(makePartMesh(createExtrudedGeo(pts, depth * 1.25, bevel), bladeMat, `${prefix}_BLADE`, { partLayer: 'SWORD' }));
  } else if (shape === 'needle_rapier') {
    tipY += 0.08;
    const pts = [
      [-hw * 0.55, bladeStartY], [hw * 0.55, bladeStartY],
      [hw * 0.42, bladeStartY + bladeTotalH * 0.16], [hw * 0.24, bladeStartY + bladeTotalH * 0.68],
      [0, tipY],
      [-hw * 0.24, bladeStartY + bladeTotalH * 0.68], [-hw * 0.42, bladeStartY + bladeTotalH * 0.16]
    ];
    bladeNode.add(makePartMesh(createExtrudedGeo(pts, depth * 0.75, bevel * 0.75), bladeMat, `${prefix}_BLADE`, { partLayer: 'SWORD' }));
  } else if (shape === 'crescent_scimitar') {
    tipX = 0.22 * bLen;
    const pts = [
      [-hw * 0.55, bladeStartY],
      [0.01 * bLen, bladeStartY + bladeTotalH * 0.38],
      [0.08 * bLen, bladeStartY + bladeTotalH * 0.70],
      [tipX, tipY],
      [tipX + hw * 0.95, bladeStartY + bladeTotalH * 0.80],
      [0.18 * bLen + hw * 1.15, bladeStartY + bladeTotalH * 0.55],
      [0.07 * bLen + hw * 0.85, bladeStartY + bladeTotalH * 0.28],
      [hw * 0.72, bladeStartY]
    ];
    bladeNode.add(makePartMesh(createExtrudedGeo(pts, depth * 0.95, bevel), bladeMat, `${prefix}_BLADE`, { partLayer: 'SWORD' }));
  } else if (shape === 'runic_claymore') {
    const pts = [
      [-hw * 0.82, bladeStartY], [hw * 0.82, bladeStartY],
      [hw * 1.05, bladeStartY + bladeTotalH * 0.15], [hw * 0.78, bladeStartY + bladeTotalH * 0.24],
      [hw * 0.94, bladeStartY + bladeTotalH * 0.78], [0, tipY],
      [-hw * 0.94, bladeStartY + bladeTotalH * 0.78], [-hw * 0.78, bladeStartY + bladeTotalH * 0.24],
      [-hw * 1.05, bladeStartY + bladeTotalH * 0.15]
    ];
    bladeNode.add(makePartMesh(createExtrudedGeo(pts, depth * 1.1, bevel), bladeMat, `${prefix}_BLADE`, { partLayer: 'SWORD' }));
  } else if (shape === 'glacial_crystal') {
    tipY += 0.06;
    const shard = new THREE.Mesh(
      new THREE.CylinderGeometry(0.004, hw * 1.25, bladeTotalH + 0.06, 6),
      new THREE.MeshBasicMaterial({ color: bladeMat.baseHex, side: THREE.DoubleSide })
    );
    shard.name = `${prefix}_BLADE_CRYSTAL`;
    shard.userData = {
      partObjId: `${prefix}_BLADE_CRYSTAL`,
      partLayer: 'SWORD',
      bank: 'glow',
      baseRgb: hexToRgb(bladeMat.baseHex),
      shadowRgb: hexToRgb(bladeMat.shadowHex),
      hiRgb: hexToRgb(bladeMat.hiHex),
      accentRgb: hexToRgb('#e0f2fe'),
      detailPattern: 'blade_runes',
      emissive: true
    };
    shard.scale.set(1.0, 1.0, 0.42);
    shard.position.y = bladeStartY + (bladeTotalH + 0.06) * 0.5;
    bladeNode.add(shard);
  } else {
    // broad_greatsword
    const pts = [
      [-hw * 0.92, bladeStartY], [hw * 0.92, bladeStartY],
      [hw * 1.24, bladeStartY + bladeTotalH * 0.12], [hw * 0.95, bladeStartY + bladeTotalH * 0.22],
      [hw * 1.12, bladeStartY + bladeTotalH * 0.42], [hw * 0.86, bladeStartY + bladeTotalH * 0.76],
      [0, tipY],
      [-hw * 0.86, bladeStartY + bladeTotalH * 0.76], [-hw * 1.12, bladeStartY + bladeTotalH * 0.42],
      [-hw * 0.95, bladeStartY + bladeTotalH * 0.22], [-hw * 1.24, bladeStartY + bladeTotalH * 0.12]
    ];
    bladeNode.add(makePartMesh(createExtrudedGeo(pts, depth, bevel), bladeMat, `${prefix}_BLADE`, { partLayer: 'SWORD' }));
  }

  if (edge === 'fullered' && shape !== 'twin_fang' && shape !== 'glacial_crystal') {
    const fullerGeo = createExtrudedGeo([
      [-hw * 0.34, bladeStartY + 0.06], [hw * 0.34, bladeStartY + 0.06],
      [tipX * 0.72 + hw * 0.18, bladeStartY + bladeTotalH * 0.74],
      [tipX * 0.72 - hw * 0.18, bladeStartY + bladeTotalH * 0.74]
    ], depth * 1.32, 0.002);
    bladeNode.add(makePartMesh(fullerGeo, trimMat, `${prefix}_FULLER`, { partLayer: 'SWORD' }));
  } else if (edge === 'runic_core' && shape !== 'twin_fang') {
    const coreGeo = createExtrudedGeo([
      [-hw * 0.24, bladeStartY + 0.06], [hw * 0.24, bladeStartY + 0.06],
      [tipX * 0.85, bladeStartY + bladeTotalH * 0.88]
    ], depth * 1.48, 0.002);
    bladeNode.add(makePartMesh(coreGeo, edgeMat, `${prefix}_RUNE_CORE`, { partLayer: 'SWORD' }));
  } else if (edge === 'serrated') {
    for (let t = 0; t < 6; t++) {
      const u = 0.16 + (t / 6) * 0.64;
      const tooth = makePartMesh(new THREE.ConeGeometry(0.020 * bWid, 0.048 * bWid, 4), edgeMat, `${prefix}_TOOTH_${t}`, { partLayer: 'SWORD' });
      tooth.rotation.z = -Math.PI * 0.45;
      tooth.position.set(tipX * Math.pow(u, 1.5) + hw * 0.92, bladeStartY + u * bladeTotalH, 0);
      bladeNode.add(tooth);
    }
  }

  bladeNode.userData = {
    componentRole: 'blade',
    subComponentId: `blade_${shape}`,
    partLayer: 'SWORD',
    tipLocal: [tipX, tipY, 0],
    materialIds: ['metal', 'glow']
  };
  return [tipX, tipY, 0];
}

function buildGuardSubNode(guardNode, wf, mats, prefix) {
  const bWid = clampNum(wf?.bladeWidth, 0.60, 1.65, 1.0);
  const bThk = clampNum(wf?.bladeThickness, 0.65, 1.60, 1.0);
  const gWid = clampNum(wf?.guardWidth, 0.60, 1.65, 1.0);
  const grLen = clampNum(wf?.gripLen, 0.70, 1.50, 1.0);
  const gStyle = wf?.guardStyle || 'winged_dragon';
  const pat = wf?.detailPattern || 'blade_runes';

  const guardMat = buildSubMat(mats.gold, wf?.guardHex, pat === 'smooth' ? null : 'filigree', false);
  const edgeMat = buildSubMat(mats.glow, wf?.edgeHex, pat, true);
  const gripSpan = 0.28 * grLen;
  const guardY = gripSpan * 0.46;

  if (gStyle === 'none') {
    const collar = makePartMesh(new THREE.CylinderGeometry(0.036, 0.036, 0.025, 8), guardMat, `${prefix}_GUARD_COLLAR`, { partLayer: 'SWORD' });
    collar.position.y = guardY;
    guardNode.add(collar);
  } else if (gStyle === 'cruciform') {
    const gw = 0.22 * gWid;
    const barGeo = createExtrudedGeo([
      [-gw, 0.018], [-gw * 0.72, 0.032], [0, 0.042], [gw * 0.72, 0.032], [gw, 0.018],
      [gw * 0.85, -0.024], [0, -0.030], [-gw * 0.85, -0.024]
    ], 0.028 * bThk, 0.006);
    const bar = makePartMesh(barGeo, guardMat, `${prefix}_GUARD`, { partLayer: 'SWORD' });
    bar.position.y = guardY;
    guardNode.add(bar);
  } else if (gStyle === 'ring_tsuba') {
    const tsuba = makePartMesh(new THREE.CylinderGeometry(0.075 * gWid, 0.075 * gWid, 0.022, 12), guardMat, `${prefix}_GUARD`, { partLayer: 'SWORD' });
    tsuba.position.y = guardY;
    guardNode.add(tsuba);
    const habaki = makePartMesh(new THREE.BoxGeometry(0.056 * bWid, 0.052, 0.030 * bThk), guardMat, `${prefix}_HABAKI`, { partLayer: 'SWORD' });
    habaki.position.y = guardY + 0.032;
    guardNode.add(habaki);
  } else if (gStyle === 'horned_barbed') {
    const gw = 0.21 * gWid;
    const gGeo = createExtrudedGeo([
      [-gw, -0.06], [-gw * 0.88, 0.09], [-gw * 0.48, 0.025], [0, 0.058],
      [gw * 0.48, 0.025], [gw * 0.88, 0.09], [gw, -0.06],
      [gw * 0.66, -0.018], [0, -0.042], [-gw * 0.66, -0.018]
    ], 0.028 * bThk, 0.006);
    const guard = makePartMesh(gGeo, guardMat, `${prefix}_GUARD`, { partLayer: 'SWORD' });
    guard.position.y = guardY;
    guardNode.add(guard);
  } else if (gStyle === 'basket_cage') {
    const tsuba = makePartMesh(new THREE.CylinderGeometry(0.062 * gWid, 0.056 * gWid, 0.020, 10), guardMat, `${prefix}_GUARD`, { partLayer: 'SWORD' });
    tsuba.position.y = guardY;
    guardNode.add(tsuba);
    const hoop = makePartMesh(new THREE.TorusGeometry(gripSpan * 0.48, 0.011, 6, 12, Math.PI), guardMat, `${prefix}_BASKET_BOW`, { partLayer: 'SWORD' });
    hoop.rotation.z = -Math.PI * 0.5;
    hoop.position.set(0.034 * gWid, guardY - gripSpan * 0.48, 0);
    guardNode.add(hoop);
  } else if (gStyle === 'split_fang') {
    for (const sgn of [-1, 1]) {
      const fang = makePartMesh(new THREE.ConeGeometry(0.026 * gWid, 0.16 * gWid, 5), guardMat, `${prefix}_GUARD_FANG_${sgn > 0 ? 'L' : 'R'}`, { partLayer: 'SWORD' });
      fang.rotation.z = -sgn * 1.15;
      fang.position.set(sgn * 0.095 * gWid, guardY + 0.025, 0);
      guardNode.add(fang);
    }
    const gGem = makePartMesh(new THREE.OctahedronGeometry(0.028, 0), edgeMat, `${prefix}_GUARD_GEM`, { partLayer: 'SWORD' });
    gGem.position.set(0, guardY + 0.018, 0.018);
    guardNode.add(gGem);
  } else {
    const gw = 0.205 * gWid;
    const guardGeo = createExtrudedGeo([
      [-gw, 0.11], [-gw * 0.58, 0.038], [-0.045, 0.068], [0, 0.105],
      [0.045, 0.068], [gw * 0.58, 0.038], [gw, 0.11],
      [gw * 0.70, 0.008], [0.055, -0.024], [0, -0.032], [-0.055, -0.024], [-gw * 0.70, 0.008]
    ], 0.026 * bThk, 0.006);
    const guard = makePartMesh(guardGeo, guardMat, `${prefix}_GUARD`, { partLayer: 'SWORD' });
    guard.position.y = guardY;
    guardNode.add(guard);
    const gem = makePartMesh(new THREE.OctahedronGeometry(0.026, 0), edgeMat, `${prefix}_GUARD_GEM`, { partLayer: 'SWORD' });
    gem.position.set(0, guardY + 0.026, 0.018);
    guardNode.add(gem);
  }

  guardNode.userData = {
    componentRole: 'guard',
    subComponentId: `guard_${gStyle}`,
    partLayer: 'SWORD',
    materialIds: ['gold', 'glow']
  };
}

function buildGripSubNode(gripNode, wf, mats, prefix) {
  const bThk = clampNum(wf?.bladeThickness, 0.65, 1.60, 1.0);
  const grLen = clampNum(wf?.gripLen, 0.70, 1.50, 1.0);
  const pat = wf?.detailPattern || 'blade_runes';
  const guardMat = buildSubMat(mats.gold, wf?.guardHex, pat === 'smooth' ? null : 'filigree', false);
  const gripBase = wf?.gripStyle === 'filigree_ivory' ? mats.cloth : mats.darkCloth;
  const gripMat = buildSubMat(gripBase, wf?.guardHex && wf?.gripStyle !== 'filigree_ivory' ? shadeHex(wf.guardHex, 0.35) : '', null, false);

  const gripSpan = 0.28 * grLen;
  const guardY = gripSpan * 0.46;

  const grip = makePartMesh(
    new THREE.CylinderGeometry(0.017 * Math.sqrt(bThk), 0.021 * Math.sqrt(bThk), gripSpan, 8),
    gripMat,
    `${prefix}_GRIP`,
    { partLayer: 'SWORD' }
  );
  grip.position.y = guardY - gripSpan * 0.52;
  gripNode.add(grip);

  const wrapCount = grLen > 1.15 ? 4 : 3;
  for (let i = 0; i < wrapCount; i++) {
    const ring = makePartMesh(new THREE.TorusGeometry(0.022 * Math.sqrt(bThk), 0.0055, 5, 10), guardMat, `${prefix}_GRIP_RING_${i}`, { partLayer: 'SWORD' });
    ring.rotation.x = Math.PI * 0.5;
    ring.position.y = (guardY - gripSpan * 0.85) + (i / Math.max(1, wrapCount - 1)) * (gripSpan * 0.68);
    gripNode.add(ring);
  }

  gripNode.userData = {
    componentRole: 'grip',
    subComponentId: wf?.gripId || (grLen > 1.2 ? 'grip_long_twohand' : 'grip_wrapped_leather'),
    partLayer: 'SWORD',
    materialIds: ['darkCloth', 'gold']
  };
}

function buildPommelSubNode(pommelNode, wf, mats, prefix) {
  const grLen = clampNum(wf?.gripLen, 0.70, 1.50, 1.0);
  const pStyle = wf?.pommelStyle || 'crystal_hex';
  const pat = wf?.detailPattern || 'blade_runes';
  const bladeMat = buildSubMat(mats.metal, wf?.bladeHex, pat, false);
  const guardMat = buildSubMat(mats.gold, wf?.guardHex, pat === 'smooth' ? null : 'filigree', false);
  const edgeMat = buildSubMat(mats.glow, wf?.edgeHex, pat, true);

  const gripSpan = 0.28 * grLen;
  const guardY = gripSpan * 0.46;
  const pommelY = guardY - gripSpan - 0.025;

  if (pStyle === 'weighted_disk') {
    const disk = makePartMesh(new THREE.CylinderGeometry(0.044, 0.036, 0.034, 10), guardMat, `${prefix}_POMMEL`, { partLayer: 'SWORD' });
    disk.rotation.x = Math.PI * 0.5;
    disk.position.y = pommelY;
    pommelNode.add(disk);
  } else if (pStyle === 'spiked_crown') {
    for (const sgn of [-1, 0, 1]) {
      const spk = makePartMesh(new THREE.ConeGeometry(0.016, 0.075, 5), guardMat, `${prefix}_POMMEL_SPK_${sgn + 1}`, { partLayer: 'SWORD' });
      spk.rotation.x = Math.PI;
      spk.rotation.z = sgn * 0.48;
      spk.position.set(sgn * 0.026, pommelY - 0.01, 0);
      pommelNode.add(spk);
    }
  } else if (pStyle === 'claw_fang') {
    const claw = makePartMesh(new THREE.ConeGeometry(0.028, 0.11, 5), bladeMat, `${prefix}_POMMEL`, { partLayer: 'SWORD' });
    claw.rotation.x = Math.PI;
    claw.rotation.z = 0.24;
    claw.position.set(0.01, pommelY - 0.02, 0);
    pommelNode.add(claw);
  } else {
    const gem = makePartMesh(new THREE.OctahedronGeometry(0.036, 0), edgeMat, `${prefix}_POMMEL`, { partLayer: 'SWORD' });
    gem.scale.set(0.95, 1.25, 0.85);
    gem.position.y = pommelY;
    pommelNode.add(gem);
  }

  pommelNode.userData = {
    componentRole: 'pommel',
    subComponentId: `pommel_${pStyle}`,
    partLayer: 'SWORD',
    materialIds: ['gold', 'glow']
  };
}

function disposeObjectTree(node) {
  if (!node) return;
  node.traverse((ch) => {
    if (!ch.isMesh) return;
    ch.geometry?.dispose?.();
    if (Array.isArray(ch.material)) ch.material.forEach((m) => m?.dispose?.());
    else ch.material?.dispose?.();
  });
}

/**
 * Builds a structured weapon hierarchy with 4 independent sub-component groups:
 * WEAPON_NODE_GRIP, WEAPON_NODE_POMMEL, WEAPON_NODE_GUARD, WEAPON_NODE_BLADE.
 */
export function assembleModularWeapon(parentGroup, weaponSpec = {}, mats = {}, opts = {}) {
  const wf = { ...DEFAULT_WEAPON_FORGE, ...(weaponSpec || {}) };
  const prefix = opts.prefix || 'FORGE_SWD';
  const forgeSlot = opts.forgeSlot || 'weaponR';

  while (parentGroup.children.length) {
    const old = parentGroup.children[0];
    parentGroup.remove(old);
    disposeObjectTree(old);
  }

  const gripNode = new THREE.Group();
  gripNode.name = 'WEAPON_NODE_GRIP';
  const pommelNode = new THREE.Group();
  pommelNode.name = 'WEAPON_NODE_POMMEL';
  const guardNode = new THREE.Group();
  guardNode.name = 'WEAPON_NODE_GUARD';
  const bladeNode = new THREE.Group();
  bladeNode.name = 'WEAPON_NODE_BLADE';

  buildGripSubNode(gripNode, wf, mats, prefix);
  buildPommelSubNode(pommelNode, wf, mats, prefix);
  buildGuardSubNode(guardNode, wf, mats, prefix);
  const tipLocal = buildBladeSubNode(bladeNode, wf, mats, prefix);

  for (const n of [gripNode, pommelNode, guardNode, bladeNode]) {
    n.userData.forgeSlot = forgeSlot;
    n.traverse((ch) => {
      if (ch.isMesh) {
        ch.userData = { ...(ch.userData || {}), forgeSlot, componentRole: n.userData.componentRole };
      }
    });
    parentGroup.add(n);
  }

  parentGroup.userData = {
    ...(parentGroup.userData || {}),
    modularWeaponAssembly: true,
    weaponSpec: { ...wf },
    tipLocal
  };

  return {
    root: parentGroup,
    nodes: {
      grip: gripNode,
      pommel: pommelNode,
      guard: guardNode,
      blade: bladeNode
    },
    tipLocal,
    spec: wf
  };
}

/**
 * Replaces ONLY the targeted weapon sub-component (`blade` | `guard` | `grip` | `pommel`)
 * inside `slot_weaponR` or `slot_weaponL`, preserving sibling sub-node object instances,
 * geometries, material IDs, and hand socket alignment.
 */
export function swapWeaponSubComponent(rig, slotName = 'weaponR', role = 'blade', replacement = {}, mats = null) {
  const VALID_ROLES = ['blade', 'guard', 'grip', 'pommel'];
  if (!VALID_ROLES.includes(role)) {
    throw new Error(`swapWeaponSubComponent: invalid role "${role}"`);
  }
  const isLeft = slotName === 'weaponL';
  const bone = isLeft ? rig.bones.weapon_L : rig.bones.weapon_R;
  if (!bone) throw new Error(`swapWeaponSubComponent: missing weapon bone for ${slotName}`);

  const slotGroupName = isLeft ? 'slot_weaponL' : 'slot_weaponR';
  let slotGroup = bone.children.find((c) => c.name === slotGroupName);
  if (!slotGroup) {
    // Clear legacy/canonical weapon nodes on weapon bone when upgrading to modular sub-component weapon
    for (const oldChild of bone.children.slice()) {
      if (oldChild.name !== slotGroupName && !oldChild.name.startsWith('socket_') && oldChild.name !== 'FORGE_MODIFIER_CRYSTAL_SHELL') {
        bone.remove(oldChild);
        disposeObjectTree(oldChild);
      }
    }
    slotGroup = new THREE.Group();
    slotGroup.name = slotGroupName;
    slotGroup.userData = { forgeSlot: slotName };
    bone.add(slotGroup);
  }

  const resolvedMats = mats || rig.materials || {};
  const baseSpec = { ...DEFAULT_WEAPON_FORGE, ...(slotGroup.userData?.weaponSpec || rig.recipe?.weaponForge || {}) };

  // Upgrade non-structured flat weapon group cleanly before sub-component swap
  const roleNodeNameMap = {
    grip: 'WEAPON_NODE_GRIP',
    pommel: 'WEAPON_NODE_POMMEL',
    guard: 'WEAPON_NODE_GUARD',
    blade: 'WEAPON_NODE_BLADE'
  };
  const hasStructuredNodes = Object.values(roleNodeNameMap).every((n) => slotGroup.children.some((c) => c.name === n));
  if (!hasStructuredNodes) {
    assembleModularWeapon(slotGroup, baseSpec, resolvedMats, {
      prefix: isLeft ? 'MOD_CUSTOM_SWD_L' : 'MOD_CUSTOM_SWD_R',
      forgeSlot: slotName
    });
  }

  const patch = typeof replacement === 'string'
    ? (() => {
        const entry = DEFAULT_FORGE_ASSET_REGISTRY.assertExactAssetId(replacement, 'swapWeaponSubComponent');
        if (entry.subRole && entry.subRole !== role) {
          throw new Error(`swapWeaponSubComponent: asset "${replacement}" belongs to role "${entry.subRole}", not "${role}"`);
        }
        const meta = entry.metadata || {};
        if (role === 'blade') return { bladeShape: meta.shapeKey || 'broad_greatsword' };
        if (role === 'guard') return { guardStyle: meta.styleKey || 'winged_dragon' };
        if (role === 'grip') return { gripLen: meta.gripLen || 1.0, gripStyle: meta.gripStyle || 'wrapped_leather', gripId: entry.id };
        return { pommelStyle: meta.pommelKey || 'crystal_hex' };
      })()
    : (replacement || {});

  const nextSpec = { ...baseSpec, ...patch };
  const targetNodeName = roleNodeNameMap[role];
  const oldNode = slotGroup.children.find((c) => c.name === targetNodeName);
  const previousId = oldNode?.userData?.subComponentId || null;

  // Capture preserved sibling object references so tests can prove zero sibling rebuild
  const preservedNodes = {};
  for (const r of VALID_ROLES) {
    if (r !== role) preservedNodes[r] = slotGroup.children.find((c) => c.name === roleNodeNameMap[r]);
  }

  const replacementNode = new THREE.Group();
  replacementNode.name = targetNodeName;
  const prefix = isLeft ? 'MOD_CUSTOM_SWD_L' : 'MOD_CUSTOM_SWD_R';
  let tipLocal = slotGroup.userData?.tipLocal || [0, 1.45, 0];

  if (role === 'blade') {
    tipLocal = buildBladeSubNode(replacementNode, nextSpec, resolvedMats, prefix);
  } else if (role === 'guard') {
    buildGuardSubNode(replacementNode, nextSpec, resolvedMats, prefix);
  } else if (role === 'grip') {
    buildGripSubNode(replacementNode, nextSpec, resolvedMats, prefix);
  } else {
    buildPommelSubNode(replacementNode, nextSpec, resolvedMats, prefix);
  }

  replacementNode.userData.forgeSlot = slotName;
  replacementNode.traverse((ch) => {
    if (ch.isMesh) {
      ch.userData = { ...(ch.userData || {}), forgeSlot: slotName, componentRole: role };
    }
  });

  if (oldNode) {
    const idx = slotGroup.children.indexOf(oldNode);
    slotGroup.remove(oldNode);
    disposeObjectTree(oldNode);
    slotGroup.children.splice(Math.max(0, idx), 0, replacementNode);
    replacementNode.parent = slotGroup;
  } else {
    slotGroup.add(replacementNode);
  }

  slotGroup.userData.weaponSpec = nextSpec;
  slotGroup.userData.tipLocal = tipLocal;

  const tipSocketName = isLeft ? 'HAND_CAST_L' : 'WEAPON_TIP_R';
  if (role === 'blade' && rig.sockets?.[tipSocketName]) {
    rig.sockets[tipSocketName].position.set(tipLocal[0], tipLocal[1], tipLocal[2]);
  }

  return {
    changedRole: role,
    previousId,
    nextId: replacementNode.userData.subComponentId,
    preservedRoles: VALID_ROLES.filter((r) => r !== role),
    preservedNodes,
    replacedNode: replacementNode,
    tipLocal,
    spec: nextSpec
  };
}

function rigHasExposedShoulderAnatomy(rig) {
  let hasLeftCap = false;
  let hasRightCap = false;
  rig.rootGroup?.traverse((obj) => {
    if (!obj.isMesh || !obj.visible) return;
    const nm = String(obj.name || '').toLowerCase();
    const sem = String(obj.userData?.semanticId || '').toLowerCase();
    if (sem === 'bare_anatomy' || nm.includes('shoulder_cap') || nm.includes('bare_shoulder') || nm.includes('anatomy_shoulder')) {
      if (nm.endsWith('_l') || nm.includes('left')) hasLeftCap = true;
      else if (nm.endsWith('_r') || nm.includes('right')) hasRightCap = true;
      else { hasLeftCap = true; hasRightCap = true; }
    }
  });
  return hasLeftCap && hasRightCap;
}

/**
 * Guarantees hole-free bare shoulder deltoids, clavicles, and upper trapezius anatomy
 * whenever armor (`shoulders === 'none'` or removed) is absent, ensuring Armor Removal
 * exposes real anatomical topology across Frost and generic humanoid rigs.
 */
export function ensureAnatomicalUnderlay(rig, recipe = null, mats = null, opts = {}) {
  if (!rig?.bones?.chest || rig.isQuadruped || rig.isOrbEntity || rig.isCreatureRig) {
    return { applied: false, reason: 'non_humanoid_rig', meshesAdded: 0 };
  }
  const activeRecipe = recipe || rig.recipe || {};
  const parts = activeRecipe.parts || {};
  const shouldersEquipped = parts.shoulders && parts.shoulders !== 'none';
  const forceVisible = opts.forceVisible ?? !shouldersEquipped;
  const resolvedMats = mats || rig.materials || {};
  const skinMat = resolvedMats.skin || { baseHex: '#f1c6b1', shadowHex: '#b47864', hiHex: '#ffe3d4', bank: 'skin' };
  const skinBrightMat = resolvedMats.skinBright || skinMat;

  // Remove existing fallback underlay group before rebuilding cleanly if requested
  const existingUnderlay = rig.bones.chest.children.find((c) => c.name === 'slot_anatomy_underlay');
  if (existingUnderlay && opts.rebuild) {
    rig.bones.chest.remove(existingUnderlay);
    disposeObjectTree(existingUnderlay);
  }

  // Toggle shoulder armor slots safely when `forceRemoveArmor` or `shoulders === 'none'`
  if (forceVisible) {
    const shoulderSlotNames = ['slot_shoulders_chest', 'slot_shoulders_R', 'slot_shoulders_L'];
    for (const b of [rig.bones.chest, rig.bones.clavicle_R, rig.bones.clavicle_L].filter(Boolean)) {
      for (const ch of b.children.slice()) {
        const isShoulderArmor = shoulderSlotNames.includes(ch.name) ||
          ch.userData?.forgeSlot === 'shoulders' ||
          String(ch.userData?.semanticId || '').toLowerCase() === 'pauldrons';
        if (isShoulderArmor) {
          ch.visible = false;
        }
      }
    }
  }

  if (rigHasExposedShoulderAnatomy(rig) && !opts.forceInject) {
    return { applied: true, reason: 'native_anatomy_present', meshesAdded: 0 };
  }

  const sx = Number(rig.archetype?.torsoScale?.[0] ?? 1.0) * Number(activeRecipe.proportions?.shoulders ?? 1.0);
  const sy = Number(rig.archetype?.torsoScale?.[1] ?? 1.0) * Number(activeRecipe.proportions?.height ?? 1.0);
  const sz = Number(rig.archetype?.torsoScale?.[2] ?? 1.0);

  const underlayGrp = new THREE.Group();
  underlayGrp.name = 'slot_anatomy_underlay';
  underlayGrp.userData = { forgeSlot: 'anatomy_underlay', semanticId: 'bare_anatomy' };
  rig.bones.chest.add(underlayGrp);

  let meshesAdded = 0;

  // Sculpted upper trapezius / shoulder yoke closing any seam between neck & torso
  const yokeGeo = new THREE.SphereGeometry(0.145 * sx, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.62);
  yokeGeo.scale(1.42, 0.56, 0.78);
  const yoke = makePartMesh(yokeGeo, skinMat, 'ANATOMY_TRAPEZIUS_BRIDGE', { partLayer: 'BODY' });
  yoke.position.set(0, 0.225 * sy, 0.004 * sz);
  yoke.userData.semanticId = 'bare_anatomy';
  underlayGrp.add(yoke);
  meshesAdded++;

  // Bilateral bare deltoid shoulder caps + collarbones attached cleanly on clavicle bones
  for (const [sgn, side, clavBone] of [[-1, 'R', rig.bones.clavicle_R], [1, 'L', rig.bones.clavicle_L]]) {
    const clavCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sgn * 0.018 * sx, 0.228 * sy, 0.086 * sz),
      new THREE.Vector3(sgn * 0.092 * sx, 0.238 * sy, 0.072 * sz),
      new THREE.Vector3(sgn * 0.168 * sx, 0.224 * sy, 0.024 * sz)
    ]);
    const clavMesh = makePartMesh(
      new THREE.TubeGeometry(clavCurve, 8, 0.021, 6, false),
      skinBrightMat,
      `ANATOMY_COLLARBONE_${side}`
    );
    clavMesh.userData.semanticId = 'bare_anatomy';
    underlayGrp.add(clavMesh);
    meshesAdded++;

    const capGeo = new THREE.SphereGeometry(0.068 * sx, 10, 8);
    capGeo.scale(1.16, 0.96, 0.98);
    const cap = makePartMesh(capGeo, skinMat, `ANATOMY_SHOULDER_CAP_${side}`, { partLayer: 'BODY' });
    cap.userData.semanticId = 'bare_anatomy';
    if (clavBone) {
      let clavHolder = clavBone.children.find((c) => c.name === `slot_anatomy_clav_${side}`);
      if (!clavHolder) {
        clavHolder = new THREE.Group();
        clavHolder.name = `slot_anatomy_clav_${side}`;
        clavHolder.userData = { forgeSlot: 'anatomy_underlay', semanticId: 'bare_anatomy' };
        clavBone.add(clavHolder);
      }
      cap.position.set(sgn * 0.118 * sx, 0.010, 0.004);
      clavHolder.add(cap);
    } else {
      cap.position.set(sgn * 0.215 * sx, 0.23 * sy, 0.006);
      underlayGrp.add(cap);
    }
    meshesAdded++;
  }

  return {
    applied: true,
    reason: 'underlay_injected',
    meshesAdded
  };
}
