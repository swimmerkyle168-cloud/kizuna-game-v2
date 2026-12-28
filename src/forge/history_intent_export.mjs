/**
 * KIZUNA IN-HOUSE FORGE — NON-DESTRUCTIVE COMMAND HISTORY, INTENT CLASSIFIER,
 * REAL ASCII/RGB PIXEL-DIFF GATES & DETERMINISTIC 11-STAGE EXPORT PIPELINE
 */
import * as THREE from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import {
  COLS,
  ROWS,
  DIRS_8_SPEC,
  hexToRgb,
  createCameraForRig,
  assertRigFinite,
  listPartObjectsManifest,
  sampleRigSockets,
  resetRigPose
} from '../shared/kizuna_3d_skeletal_engine.mjs';
import {
  normalizeModularRecipe,
  buildCharacterRigFromRecipe,
  disposeRigResources
} from '../shared/kizuna_modular_part_kit.mjs';
import { applyAsciiStyleToPacked } from '../shared/kizuna_modular_fx_2d.mjs';
import {
  DEFAULT_FORGE_ASSET_REGISTRY,
  computeDeterministicContentHash,
  ensureAnatomicalUnderlay,
  swapWeaponSubComponent
} from './asset_registry.mjs';
import {
  attachSkeletonMirrors,
  syncRigBonesToSkeleton,
  rasterizeSkinnedRigToAscii128,
  validateSkinWeights
} from './rigging_skinning.mjs';
import {
  ForgeTimelinePlayer,
  compileForgeClipToThreeClip,
  DEFAULT_7_ATTACK_BOSS_CLIPS,
  normalizeForgeAnimationClip
} from './animation_timeline.mjs';
import {
  applyCrystalShellModifier,
  removeCrystalShellModifier,
  applyMaterialLayerSpec,
  createDefaultNineLayerSpec
} from './materials_vfx.mjs';

function deepClone(val) {
  if (typeof structuredClone === 'function') {
    try { return structuredClone(val); } catch { /* fallback below */ }
  }
  return JSON.parse(JSON.stringify(val));
}

/* ============================================================================
 * 1. NON-DESTRUCTIVE COMMAND HISTORY & CHECKPOINTS
 * ============================================================================ */

export class ForgeCommandHistory {
  constructor(initialState = {}, maxEntries = 80, opts = {}) {
    this._maxEntries = maxEntries;
    this._toolName = String(opts.toolName || 'KIZUNA_CHARACTER_FORGE');
    this._sessionStartedAt = new Date().toISOString();
    this._sessionStartMs = Date.now();
    this._provenanceEvents = [];
    this._maxProvenanceEvents = 250;
    this._stack = [{
      seq: 0,
      label: 'Initial State',
      intentClass: 'INIT',
      timestamp: Date.now(),
      snapshot: deepClone(initialState)
    }];
    this._cursor = 0;
    this._checkpoints = new Map();
  }

  get current() {
    return deepClone(this._stack[this._cursor].snapshot);
  }

  get cursor() {
    return this._cursor;
  }

  get length() {
    return this._stack.length;
  }

  canUndo() {
    return this._cursor > 0;
  }

  canRedo() {
    return this._cursor < this._stack.length - 1;
  }

  recordEditEvent({ intentClass = 'COMPONENT_SWAP', action = 'edit', target = '', before = null, after = null, inputSource = 'human_ui' } = {}) {
    const nowMs = Date.now();
    const safeVal = (v) => {
      if (v == null) return null;
      if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') return v;
      try {
        const s = JSON.stringify(v);
        return s.length <= 240 ? JSON.parse(s) : s.slice(0, 240);
      } catch {
        return String(v).slice(0, 240);
      }
    };
    const ev = {
      seq: this._provenanceEvents.length + 1,
      ts: new Date(nowMs).toISOString(),
      elapsedMs: Math.max(0, nowMs - this._sessionStartMs),
      intentClass: String(intentClass || 'COMPONENT_SWAP').slice(0, 48),
      action: String(action || 'edit').slice(0, 64),
      target: String(target || '').slice(0, 96),
      inputSource: String(inputSource || 'human_ui').slice(0, 32),
      before: safeVal(before),
      after: safeVal(after)
    };
    this._provenanceEvents.push(ev);
    if (this._provenanceEvents.length > this._maxProvenanceEvents) {
      this._provenanceEvents.shift();
    }
    return ev;
  }

  getProvenanceLog(recipeOrPayload = null) {
    const nowMs = Date.now();
    const targetPayload = recipeOrPayload != null ? recipeOrPayload : this._stack[this._cursor]?.snapshot;
    let recipeSha256 = '';
    try {
      recipeSha256 = computeDeterministicContentHash(targetPayload || {});
    } catch {
      recipeSha256 = '';
    }
    return {
      schema: 'KIZUNA_PROVENANCE_V1',
      tool: this._toolName,
      sessionStartedAt: this._sessionStartedAt,
      updatedAt: new Date(nowMs).toISOString(),
      editCount: this._provenanceEvents.length,
      humanEditDurationMs: Math.max(0, nowMs - this._sessionStartMs),
      recipeSha256,
      events: this._provenanceEvents.slice()
    };
  }

  pushCommand(label, intentClass, nextState) {
    if (this._cursor < this._stack.length - 1) {
      this._stack.splice(this._cursor + 1);
    }
    const prev = this._stack[this._cursor];
    const entry = {
      seq: prev.seq + 1,
      label: String(label || 'Forge Edit'),
      intentClass: String(intentClass || 'COMPONENT_SWAP'),
      timestamp: Date.now(),
      snapshot: deepClone(nextState)
    };
    this._stack.push(entry);
    if (this._stack.length > this._maxEntries) {
      this._stack.shift();
    }
    this._cursor = this._stack.length - 1;
    this.recordEditEvent({
      intentClass: entry.intentClass,
      action: entry.label,
      target: nextState?.id || '',
      inputSource: 'human_ui'
    });
    return deepClone(entry.snapshot);
  }

  undo() {
    if (!this.canUndo()) return null;
    this._cursor--;
    this.recordEditEvent({ intentClass: 'VALIDATION', action: 'undo', target: this._stack[this._cursor]?.label || '', inputSource: 'human_ui' });
    return this.current;
  }

  redo() {
    if (!this.canRedo()) return null;
    this._cursor++;
    this.recordEditEvent({ intentClass: 'VALIDATION', action: 'redo', target: this._stack[this._cursor]?.label || '', inputSource: 'human_ui' });
    return this.current;
  }

  saveCheckpoint(name) {
    const key = String(name || `cp_${this._cursor}`).trim();
    this._checkpoints.set(key, {
      name: key,
      cursor: this._cursor,
      snapshot: this.current,
      savedAt: Date.now()
    });
    return key;
  }

  restoreCheckpoint(name) {
    const cp = this._checkpoints.get(String(name));
    if (!cp) return null;
    return this.pushCommand(`Restore Checkpoint: ${cp.name}`, 'VALIDATION', cp.snapshot);
  }

  listEntries() {
    return this._stack.map((e, i) => ({
      index: i,
      seq: e.seq,
      label: e.label,
      intentClass: e.intentClass,
      active: i === this._cursor,
      timestamp: e.timestamp
    }));
  }

  listCheckpoints() {
    return Array.from(this._checkpoints.keys());
  }
}

/* ============================================================================
 * 2. INTELLIGENT INTENT CLASSIFICATION & CONTEXTUAL ROUTER
 * ============================================================================ */

export const FORGE_INTENT_CLASSES = Object.freeze([
  'GEOMETRY_EDIT',
  'COMPONENT_SWAP',
  'MATERIAL_EDIT',
  'RIG_EDIT',
  'ANIMATION_EDIT',
  'EFFECT_EDIT',
  'EXPORT',
  'VALIDATION'
]);

/**
 * Classifies natural-language or tool instructions strictly into one of the 8 Forge intent classes,
 * binding to active Viewport/Inspector context and validating explicit asset IDs (never fuzzy-guessing).
 */
export function classifyAndRouteForgeIntent(instruction, context = {}) {
  const raw = String(instruction || '').trim();
  const lower = raw.toLowerCase();

  let intentClass = 'VALIDATION';
  let operation = 'inspect';
  let targetSlot = context.selectedSlot || null;
  let targetRole = context.selectedRole || null;
  let targetBone = context.selectedBone || null;
  let explicitAssetId = context.explicitAssetId || null;
  const warnings = [];

  if (/\b(export|glb|bake|pack|sandbox|runtime)\b/.test(lower)) {
    intentClass = 'EXPORT';
    operation = lower.includes('glb') ? 'export_glb' : 'run_11_stage_export';
  } else if (/\b(validate|diff|check|verify|audit|bounds|weight check|symmetry)\b/.test(lower)) {
    intentClass = 'VALIDATION';
    operation = lower.includes('diff') ? 'verify_visual_diff' : 'validate_rig_integrity';
  } else if (/\b(crystal|shell|aura|vfx|tether|ember|flame|impact|residue|spell)\b/.test(lower)) {
    intentClass = 'EFFECT_EDIT';
    if (lower.includes('crystal') || lower.includes('shell')) {
      operation = (lower.includes('remove') || lower.includes('off') || lower.includes('disable'))
        ? 'remove_crystal_shell'
        : 'apply_crystal_shell';
    } else if (lower.includes('aura')) {
      operation = 'set_aura_layer';
    } else {
      operation = 'update_vfx_layer';
    }
  } else if (/\b(keyframe|clip|timeline|windup|attack|cleave|thrust|pose|scrub|play|loop)\b/.test(lower)) {
    intentClass = 'ANIMATION_EDIT';
    if (lower.includes('windup') || lower.includes('clip') || lower.includes('attack')) operation = 'select_or_author_clip';
    else if (lower.includes('keyframe')) operation = 'insert_keyframe';
    else operation = 'scrub_timeline';
  } else if (/\b(rig|bone|weight|skin|ik|fk|socket|body plan|skeleton)\b/.test(lower)) {
    intentClass = 'RIG_EDIT';
    if (lower.includes('weight')) operation = 'edit_skin_weights';
    else if (lower.includes('ik')) operation = 'solve_ik';
    else if (lower.includes('socket')) operation = 'attach_to_socket';
    else operation = 'switch_body_plan';
  } else if (/\b(material|color|hex|metallic|roughness|emissive|glow|shader|obsidian|steel|gold|filigree)\b/.test(lower)) {
    intentClass = 'MATERIAL_EDIT';
    operation = 'update_nine_layer_material';
  } else if (/\b(swap|replace|equip|remove|unequip|toggle|blade|guard|grip|pommel|pauldron|shoulder|armor|weapon)\b/.test(lower)) {
    intentClass = 'COMPONENT_SWAP';
    if (lower.includes('blade') || lower.includes('guard') || lower.includes('grip') || lower.includes('pommel')) {
      operation = 'swap_weapon_subcomponent';
      if (lower.includes('blade')) targetRole = 'blade';
      else if (lower.includes('guard')) targetRole = 'guard';
      else if (lower.includes('grip')) targetRole = 'grip';
      else targetRole = 'pommel';
      targetSlot = targetSlot || 'weaponR';
    } else if (lower.includes('shoulder') || lower.includes('pauldron') || lower.includes('armor')) {
      operation = (lower.includes('remove') || lower.includes('off') || lower.includes('none'))
        ? 'remove_armor_expose_anatomy'
        : 'equip_slot_part';
      targetSlot = 'shoulders';
    } else {
      operation = 'equip_slot_part';
    }
  } else if (/\b(scale|stretch|thick|length|width|extrude|proportion|hunch|height)\b/.test(lower)) {
    intentClass = 'GEOMETRY_EDIT';
    operation = 'update_geometry_proportions';
  }

  if (explicitAssetId) {
    const entry = DEFAULT_FORGE_ASSET_REGISTRY.resolveById(explicitAssetId);
    if (!entry) {
      warnings.push(`Unknown canonical asset id "${explicitAssetId}" (similarity fallback disabled)`);
    }
  }

  return {
    instruction: raw,
    intentClass,
    operation,
    contextBound: {
      selectedSlot: targetSlot,
      selectedRole: targetRole,
      selectedBone: targetBone,
      activeClipId: context.activeClipId || null
    },
    explicitAssetId,
    warnings
  };
}

/* ============================================================================
 * 3. REAL RENDERED ASCII / RGB PIXEL-DIFF VERIFICATION GATES
 * ============================================================================ */

export function decodePackedAsciiGrid(packed) {
  const cols = packed?.cols || COLS;
  const rows = packed?.rows || ROWS;
  const g = String(packed?.g || '').padEnd(cols * rows, ' ');
  const p = Array.isArray(packed?.p) ? packed.p : [];
  const ci = Array.isArray(packed?.ci) ? packed.ci : [];
  const hexes = new Array(cols * rows).fill('');
  let ciPtr = 0;
  let minRow = rows - 1;
  let maxRow = 0;
  let minCol = cols - 1;
  let maxCol = 0;
  let occupied = 0;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const idx = r * cols + c;
      const ch = g[idx];
      if (ch !== ' ') {
        occupied++;
        const paletteIdx = ci[ciPtr++];
        hexes[idx] = p[paletteIdx] || '#ffffff';
        if (r < minRow) minRow = r;
        if (r > maxRow) maxRow = r;
        if (c < minCol) minCol = c;
        if (c > maxCol) maxCol = c;
      }
    }
  }

  return {
    cols,
    rows,
    glyphs: g,
    hexes,
    occupied,
    bounds: occupied > 0
      ? { minRow, maxRow, minCol, maxCol, width: maxCol - minCol + 1, height: maxRow - minRow + 1 }
      : { minRow: 0, maxRow: 0, minCol: 0, maxCol: 0, width: 0, height: 0 }
  };
}

/**
 * Compares two 128x74 packed ASCII renders cell-by-cell (occupancy, glyph, RGB distance, bounds delta).
 */
export function comparePackedAsciiFrames(packedA, packedB) {
  const a = decodePackedAsciiGrid(packedA);
  const b = decodePackedAsciiGrid(packedB);
  const totalCells = Math.min(a.cols * a.rows, b.cols * b.rows);

  let changedCells = 0;
  let changedGlyphCells = 0;
  let changedColorCells = 0;
  let activeUnionCells = 0;
  let rgbDeltaSum = 0;
  let rgbSamples = 0;

  for (let i = 0; i < totalCells; i++) {
    const occA = a.glyphs[i] !== ' ';
    const occB = b.glyphs[i] !== ' ';
    if (occA || occB) activeUnionCells++;

    const glyphDiff = a.glyphs[i] !== b.glyphs[i];
    const hexDiff = a.hexes[i] !== b.hexes[i];
    if (glyphDiff) changedGlyphCells++;
    if (hexDiff) changedColorCells++;
    if (glyphDiff || hexDiff) changedCells++;

    if ((occA || occB) && (glyphDiff || hexDiff)) {
      const rgbA = occA ? hexToRgb(a.hexes[i] || '#000000') : [0, 0, 0];
      const rgbB = occB ? hexToRgb(b.hexes[i] || '#000000') : [0, 0, 0];
      const dist = Math.hypot(rgbA[0] - rgbB[0], rgbA[1] - rgbB[1], rgbA[2] - rgbB[2]);
      rgbDeltaSum += dist;
      rgbSamples++;
    }
  }

  const activeCellDeltaRatio = activeUnionCells > 0 ? changedCells / activeUnionCells : 0;
  const silhouetteDeltaPct = Number((activeCellDeltaRatio * 100).toFixed(2));
  const occupancyDiff = b.occupied - a.occupied;

  return {
    totalCells,
    occupiedA: a.occupied,
    occupiedB: b.occupied,
    occupancyDiff,
    activeUnionCells,
    changedCells,
    changedGlyphCells,
    changedColorCells,
    activeCellDeltaRatio,
    silhouetteDeltaPct,
    rgbDeltaAvg: rgbSamples > 0 ? Number((rgbDeltaSum / rgbSamples).toFixed(2)) : 0,
    boundsA: a.bounds,
    boundsB: b.bounds,
    boundsDelta: {
      dMinRow: b.bounds.minRow - a.bounds.minRow,
      dMaxRow: b.bounds.maxRow - a.bounds.maxRow,
      dMinCol: b.bounds.minCol - a.bounds.minCol,
      dMaxCol: b.bounds.maxCol - a.bounds.maxCol,
      dWidth: b.bounds.width - a.bounds.width,
      dHeight: b.bounds.height - a.bounds.height
    }
  };
}

export function verifyVisualDiffGate(beforeFrame, afterFrame, opts = {}) {
  const minChangedCells = opts.minChangedCells ?? 8;
  const minDeltaPct = opts.minDeltaPct ?? 1.5;
  const diff = comparePackedAsciiFrames(beforeFrame, afterFrame);
  const passed = diff.changedCells >= minChangedCells && diff.silhouetteDeltaPct >= minDeltaPct;
  return {
    passed,
    ...diff,
    reason: passed
      ? 'Visual pixel/ASCII delta verified'
      : `Visual diff below threshold (changedCells=${diff.changedCells} < ${minChangedCells} or delta=${diff.silhouetteDeltaPct}% < ${minDeltaPct}%)`
  };
}

export function verifyClipDistinctnessGate(frameClipA, frameClipB, minDeltaPct = 15.0) {
  const diff = comparePackedAsciiFrames(frameClipA, frameClipB);
  const passed = diff.silhouetteDeltaPct >= minDeltaPct;
  return {
    passed,
    ...diff,
    reason: passed
      ? `Distinct clip silhouette verified (${diff.silhouetteDeltaPct}% >= ${minDeltaPct}%)`
      : `Clip frames too similar (${diff.silhouetteDeltaPct}% < ${minDeltaPct}%)`
  };
}

/* ============================================================================
 * 4. DETERMINISTIC 11-STAGE EXPORT PIPELINE (GLB + 8-DIR RUNTIME PACK)
 * ============================================================================ */

function ensureNodeFileReaderGlobal() {
  if (typeof globalThis.FileReader !== 'undefined') return;
  globalThis.FileReader = class NodeFileReaderPolyfill {
    readAsArrayBuffer(blob) {
      blob.arrayBuffer().then((buf) => {
        this.result = buf;
        if (typeof this.onload === 'function') this.onload({ target: this });
        if (typeof this.onloadend === 'function') this.onloadend({ target: this });
      }).catch((err) => {
        this.error = err;
        if (typeof this.onerror === 'function') this.onerror(err);
      });
    }
    readAsDataURL(blob) {
      blob.arrayBuffer().then((buf) => {
        const b64 = Buffer.from(buf).toString('base64');
        this.result = `data:${blob.type || 'application/octet-stream'};base64,${b64}`;
        if (typeof this.onload === 'function') this.onload({ target: this });
        if (typeof this.onloadend === 'function') this.onloadend({ target: this });
      }).catch((err) => {
        this.error = err;
        if (typeof this.onerror === 'function') this.onerror(err);
      });
    }
  };
}

async function exportRigToGlbBuffer(rig, compiledThreeClips = []) {
  ensureNodeFileReaderGlobal();
  const exporter = new GLTFExporter();
  rig.rootGroup.updateMatrixWorld(true);
  if (rig.skeleton) rig.skeleton.update();

  const glb = await exporter.parseAsync(rig.rootGroup, {
    binary: true,
    animations: compiledThreeClips,
    onlyVisible: true
  });
  return glb instanceof ArrayBuffer ? new Uint8Array(glb) : new Uint8Array(0);
}

/**
 * Executes the complete deterministic 11-stage Forge export pipeline:
 * 1. SOURCE_ASSET -> 2. COMPONENT_ASSEMBLY -> 3. RIG_AND_WEIGHTS -> 4. ANIMATION_CLIPS
 * -> 5. NINE_LAYER_MATERIALS -> 6. MODIFIERS_AND_VFX -> 7. INTEGRITY_VALIDATION
 * -> 8. GLB_EXPORT -> 9. ORTHO_8_DIR_CAPTURE -> 10. CPU_SKINNED_ASCII_CONVERSION -> 11. RUNTIME_MANIFEST
 */
export async function runDeterministicExportPipeline(rawRecipe, opts = {}) {
  const stageLog = [];
  const recipe = normalizeModularRecipe(rawRecipe || {});

  // Stage 1: SOURCE_ASSET (canonical registry validation)
  const missingIds = [];
  for (const [slot, partId] of Object.entries(recipe.parts || {})) {
    if (!partId || partId === 'none') continue;
    const regId = slot === 'companions' ? `companion_${partId}` : partId;
    if (!DEFAULT_FORGE_ASSET_REGISTRY.resolveById(regId)) {
      missingIds.push(`${slot}:${regId}`);
    }
  }
  if (missingIds.length > 0 && opts.strictRegistry !== false) {
    throw new Error(`Stage 1 SOURCE_ASSET failed: unknown canonical part IDs [${missingIds.join(', ')}]`);
  }
  stageLog.push({ stage: 1, name: 'SOURCE_ASSET', ok: true, missingIds });

  // Stage 2: COMPONENT_ASSEMBLY (build modular rig + anatomical underlay + sub-component weapon splits)
  const rig = buildCharacterRigFromRecipe(recipe, opts.glbAttachments || []);
  if (opts.weaponSubOverrides?.weaponR) {
    for (const [role, val] of Object.entries(opts.weaponSubOverrides.weaponR)) {
      swapWeaponSubComponent(rig, 'weaponR', role, val, rig.materials);
    }
  }
  const anatomyRes = ensureAnatomicalUnderlay(rig, recipe, rig.materials);
  stageLog.push({ stage: 2, name: 'COMPONENT_ASSEMBLY', ok: true, anatomyRes });

  // Stage 3: RIG_AND_WEIGHTS (skeleton mirrors + validate any SkinnedMesh)
  attachSkeletonMirrors(rig);
  syncRigBonesToSkeleton(rig, 'groups_to_skeleton');
  const skinnedReports = [];
  rig.rootGroup.traverse((obj) => {
    if (obj.isSkinnedMesh) {
      skinnedReports.push({ name: obj.name, ...validateSkinWeights(obj) });
    }
  });
  if (skinnedReports.some((r) => !r.valid)) {
    throw new Error(`Stage 3 RIG_AND_WEIGHTS failed: invalid skin weights on ${JSON.stringify(skinnedReports)}`);
  }
  stageLog.push({ stage: 3, name: 'RIG_AND_WEIGHTS', ok: true, boneCount: rig.orderedThreeBones?.length || 0, skinnedMeshes: skinnedReports.length });

  // Stage 4: ANIMATION_CLIPS (compile custom clips + 7-attack library)
  const customClips = Array.isArray(opts.clips) && opts.clips.length > 0
    ? opts.clips.map((c) => normalizeForgeAnimationClip(c))
    : DEFAULT_7_ATTACK_BOSS_CLIPS.map((c) => normalizeForgeAnimationClip(c));
  const player = new ForgeTimelinePlayer(rig);
  const compiledThreeClips = [];
  for (const clip of customClips) {
    player.registerClip(clip);
    compiledThreeClips.push(compileForgeClipToThreeClip(clip, rig));
  }
  stageLog.push({ stage: 4, name: 'ANIMATION_CLIPS', ok: true, clipCount: customClips.length });

  // Stage 5: NINE_LAYER_MATERIALS
  const nineLayer = createDefaultNineLayerSpec(opts.nineLayerMaterial || {});
  if (opts.nineLayerMaterial) {
    applyMaterialLayerSpec(rig.rootGroup, nineLayer);
  }
  stageLog.push({ stage: 5, name: 'NINE_LAYER_MATERIALS', ok: true, nineLayerPreset: nineLayer.physical.presetId });

  // Stage 6: MODIFIERS_AND_VFX
  let modifierReport = { applied: false };
  if (opts.crystalShellModifier?.enabled) {
    modifierReport = applyCrystalShellModifier(rig, opts.crystalShellModifier);
  } else {
    removeCrystalShellModifier(rig);
  }
  stageLog.push({ stage: 6, name: 'MODIFIERS_AND_VFX', ok: true, modifierReport });

  // Stage 7: INTEGRITY_VALIDATION
  assertRigFinite(rig, 'export_pipeline_stage_7');
  const partManifest = listPartObjectsManifest(rig.rootGroup);
  stageLog.push({ stage: 7, name: 'INTEGRITY_VALIDATION', ok: true, partCount: partManifest.length });

  // Stage 8: GLB_EXPORT
  let glbBytes = new Uint8Array(0);
  if (opts.skipGlb !== true) {
    glbBytes = await exportRigToGlbBuffer(rig, compiledThreeClips);
  }
  stageLog.push({ stage: 8, name: 'GLB_EXPORT', ok: true, glbByteLength: glbBytes.byteLength });

  // Stage 9 & 10: ORTHO_8_DIR_CAPTURE + CPU_SKINNED_ASCII_CONVERSION
  const cam = createCameraForRig(rig.camSpec || rig.archetype?.camSpec || {});
  if (rig.dynamicFxGroup) rig.dynamicFxGroup.visible = false;

  const directions = {};
  const directionSockets = {};
  const poseDirections = { idle: {}, windup: {}, active: {} };
  const clipFrames = {};
  let neutralSocketsS = null;
  let sBounds = null;

  // Neutral idle 8-dir turnaround
  resetRigPose(rig);
  syncRigBonesToSkeleton(rig, 'groups_to_skeleton');
  for (const dirSpec of DIRS_8_SPEC) {
    rig.rootGroup.rotation.y = dirSpec.yaw;
    const { packed: rawPacked, bounds } = rasterizeSkinnedRigToAscii128(rig.rootGroup, cam, { rig, cols: COLS, rows: ROWS });
    const packed = applyAsciiStyleToPacked(rawPacked, recipe.asciiStyle);
    directions[dirSpec.code] = packed;
    poseDirections.idle[dirSpec.code] = packed;
    directionSockets[dirSpec.code] = sampleRigSockets(rig, cam, { cols: COLS, rows: ROWS });
    if (dirSpec.code === 'S') {
      neutralSocketsS = directionSockets.S;
      sBounds = bounds;
    }
  }

  // Export peak windup + strike frames from clips across all 8 directions
  const primaryAttack = customClips[0];
  const windupTime = primaryAttack?.events?.find((e) => e.stage === 'telegraph_peak')?.time ?? (primaryAttack ? primaryAttack.duration * 0.42 : 0.4);
  const activeTime = primaryAttack?.events?.find((e) => e.stage === 'active_strike')?.time ?? (primaryAttack ? primaryAttack.duration * 0.65 : 0.65);

  for (const [bucket, tSec] of [['windup', windupTime], ['active', activeTime]]) {
    for (const dirSpec of DIRS_8_SPEC) {
      if (primaryAttack) player.seek(primaryAttack.id, tSec);
      rig.rootGroup.rotation.y = dirSpec.yaw;
      const { packed: rawPacked } = rasterizeSkinnedRigToAscii128(rig.rootGroup, cam, { rig, cols: COLS, rows: ROWS });
      poseDirections[bucket][dirSpec.code] = applyAsciiStyleToPacked(rawPacked, recipe.asciiStyle);
    }
  }

  // Capture S-view signature frame per authored clip (for Sandbox playback & parity verification)
  for (const clip of customClips) {
    const peakT = clip.events?.find((e) => e.stage === 'telegraph_peak')?.time ?? clip.duration * 0.42;
    const hitT = clip.events?.find((e) => e.stage === 'active_strike')?.time ?? clip.duration * 0.65;
    player.seek(clip.id, peakT);
    rig.rootGroup.rotation.y = 0;
    const windupS = applyAsciiStyleToPacked(rasterizeSkinnedRigToAscii128(rig.rootGroup, cam, { rig }).packed, recipe.asciiStyle);
    player.seek(clip.id, hitT);
    rig.rootGroup.rotation.y = 0;
    const strikeS = applyAsciiStyleToPacked(rasterizeSkinnedRigToAscii128(rig.rootGroup, cam, { rig }).packed, recipe.asciiStyle);
    clipFrames[clip.id] = {
      id: clip.id,
      label: clip.label,
      duration: clip.duration,
      loopMode: clip.loopMode,
      events: clip.events,
      windupS,
      strikeS
    };
  }

  if (rig.dynamicFxGroup) rig.dynamicFxGroup.visible = true;
  stageLog.push({ stage: 9, name: 'ORTHO_8_DIR_CAPTURE', ok: true, directions: Object.keys(directions).length });
  stageLog.push({ stage: 10, name: 'CPU_SKINNED_ASCII_CONVERSION', ok: true, clipCount: Object.keys(clipFrames).length });

  // Stage 11: RUNTIME_MANIFEST
  const safeId = String(recipe.id || `forge_${Date.now()}`).replace(/[^a-zA-Z0-9_-]/g, '_');
  const gAnchorCell = neutralSocketsS?.GROUND_ANCHOR?.cell || [64, 68];
  const chestCell = neutralSocketsS?.CHEST_CORE?.cell || [64, 30];
  const topRow = sBounds ? sBounds.minRow : 4;
  const botRow = Math.max(sBounds ? sBounds.maxRow : 68, gAnchorCell[1]);

  const pack = {
    schema_version: 'kizuna_modular_forge_pack_v5',
    bakePitchDeg: 38,
    id: safeId,
    display_name: recipe.name || safeId,
    entity_class: recipe.entityClass || 'BOSS',
    archetype: recipe.archetype || 'humanoid_regal',
    body_plan: rig.bodyPlan || 'biped',
    baked_at: new Date().toISOString(),
    provenanceSummary: recipe.provenanceLog
      ? {
          schema: recipe.provenanceLog.schema || 'KIZUNA_PROVENANCE_V1',
          editCount: recipe.provenanceLog.editCount || 0,
          humanEditDurationMs: recipe.provenanceLog.humanEditDurationMs || 0,
          recipeSha256: recipe.provenanceLog.recipeSha256 || computeDeterministicContentHash(recipe)
        }
      : { schema: 'KIZUNA_PROVENANCE_V1', editCount: 0, humanEditDurationMs: 0, recipeSha256: computeDeterministicContentHash(recipe) },
    recipe,
    nine_layer_material: nineLayer,
    modifiers: rig.modifiers || [],
    grid_dimensions: [COLS, ROWS],
    visual_centerline: {
      spine_col: gAnchorCell[0],
      core_row: chestCell[1],
      feet_row: gAnchorCell[1],
      cols: COLS,
      rows: ROWS,
      visible_top_row: topRow,
      visible_bottom_row: botRow,
      visible_height_rows: Math.max(38, botRow - topRow + 1),
      norm_x: Number((gAnchorCell[0] / COLS).toFixed(6)),
      norm_core_y: Number((chestCell[1] / ROWS).toFixed(6)),
      norm_feet_y: Number((gAnchorCell[1] / ROWS).toFixed(6))
    },
    neutral_sockets: neutralSocketsS,
    direction_sockets: directionSockets,
    part_objects_count: partManifest.length,
    part_objects: partManifest,
    directions,
    pose_directions: poseDirections,
    animation_clips: clipFrames
  };

  pack.content_hash = computeDeterministicContentHash({
    id: pack.id,
    directions: pack.directions,
    sockets: pack.neutral_sockets,
    clips: Object.keys(clipFrames)
  });

  stageLog.push({ stage: 11, name: 'RUNTIME_MANIFEST', ok: true, contentHash: pack.content_hash });

  player.dispose();
  disposeRigResources(rig);

  return {
    pack,
    glbBytes,
    stageLog
  };
}
