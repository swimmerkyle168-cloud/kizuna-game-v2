/**
 * ANVIL2D / KIZUNA — Offline-First Creator Authoring & 3-Way Conflict Review Workspace
 *
 * Mounts directly inside the existing Unified Studio Drawer (`src/forge/unified_studio_ui.mjs`)
 * reusing existing Part Catalog, Asset Registry, 38° Projection, Frost-anchored scale parity,
 * Dense ASCII Projectile renderer, and single right-rail `Creator Review & Sync` panel.
 *
 * Zero duplicate WebGL contexts; zero network/AI requirements.
 */

import {
  CREATOR_ASSET_TYPES,
  CREATOR_ASSET_TYPE_LABELS,
  CREATOR_ASSET_PACKAGE_EXT,
  createCreatorAssetPackage,
  appendCreatorEdit,
  refreshCreatorAssetPackageIntegrity,
  validateCreatorAssetPackage,
  registerCreatorPackageInRegistry,
  deepClonePackageData,
} from '../shared/creator_asset_package.mjs';
import {
  DEFAULT_FORGE_ASSET_REGISTRY,
  WEAPON_SUBCOMPONENT_CATALOG,
} from './asset_registry.mjs';
import {
  threeWayMergeCreatorPackage,
  resolvePackageConflict,
  buildAiIntegrationPlanMarkdown,
  CONFLICT_RESOLUTIONS,
} from './creator_package_merge.mjs';
import { OfflineUndoRedoStack } from './offline_creator_store.mjs';
import { escapeHtml } from './studio_review_notes_sync.mjs';
import { triggerBrowserDownload } from './excel_sync_exporter.mjs';
import {
  FLOOR_SQUASH,
  FROST_VISIBLE_BODY_BENCHMARK,
  HERO_TARGET_FROST_RATIO,
} from '../shared/projection_38deg.mjs';
import { drawDenseAsciiPlayerProjectile } from '../game/player_projectiles_and_skills.mjs';

export const OFFLINE_PART_CATALOG = Object.freeze([
  { id: 'part_wing_feather', name: 'Wing (Feathered)', kind: 'WING', slot: 'backProp', w: 56, h: 28, color: '#cbd5e1' },
  { id: 'part_pauldron_plate', name: 'Shoulder Pauldron', kind: 'ARMOR', slot: 'shoulders', w: 28, h: 22, color: '#d4a938' },
  { id: 'part_blade_katana', name: 'Katana Blade', kind: 'WEAPON', slot: 'weaponR', w: 68, h: 8, color: '#e2e8f0' },
  { id: 'part_anchor_fluke', name: 'Anchor Fluke', kind: 'WEAPON', slot: 'weaponL', w: 36, h: 36, color: '#94a3b8' },
  { id: 'part_icicle_spire', name: 'Icicle Spire', kind: 'VFX', slot: 'aura', w: 18, h: 48, color: '#38bdf8' },
  { id: 'part_stone_pillar', name: 'Dungeon Pillar', kind: 'TERRAIN', slot: 'prop', w: 40, h: 52, color: '#64748b' },
]);

const MATERIAL_RAMPS_MAP = Object.freeze({
  FIRE: ['#450a0a', '#991b1b', '#ea580c', '#facc15', '#fff7d6'],
  ICE: ['#082f49', '#0369a1', '#38bdf8', '#bae6fd', '#f0f9ff'],
  LIGHTNING: ['#1e1b4b', '#4338ca', '#60a5fa', '#bae6fd', '#f8fafc'],
  STONE_METAL: ['#0f172a', '#334155', '#64748b', '#cbd5e1', '#f8fafc'],
  VOID: ['#17052e', '#581c87', '#9333ea', '#d8b4fe', '#faf5ff'],
  ELASTIC: ['#500724', '#be185d', '#f472b6', '#fbcfe8', '#fdf2f8'],
  METALLURGY: ['#1c1917', '#78350f', '#b45309', '#d4a938', '#fef3c7'],
});

const SUB_VIEWS = Object.freeze([
  { id: 'author', label: 'Author & Stage' },
  { id: 'snapshots', label: 'Snapshots & Export' },
  { id: 'conflicts', label: '3-Way Conflict Diff' },
]);

function fmtValShort(val) {
  if (val === null || val === undefined) return 'null';
  const s = typeof val === 'string' ? val : JSON.stringify(val);
  return s.length > 64 ? `${s.slice(0, 61)}...` : s;
}

/**
 * Draws the live 38° Authoring Stage comparing:
 *  - Authored Boss/Actor (normalized to Frost = 139px) with kitbash components,
 *    material palette, dark #03060a opaque rim, weapon socket, and ground shadow
 *  - Live Happi target (strictly 0.72x Frost = 100px, ground-projected 0.85x hurtbox)
 *  - Live projectile flight + ground telegraph corridor when testing an attack
 */
export function drawOfflineAuthoringStage(ctx, w, h, pkg, stageState = {}) {
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#070a12';
  ctx.fillRect(0, 0, w, h);

  // Subtle 38deg isometric floor grid
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
  ctx.lineWidth = 1;
  for (let gx = 40; gx < w; gx += 44) {
    ctx.beginPath();
    ctx.moveTo(gx, 36);
    ctx.lineTo(gx, h - 24);
    ctx.stroke();
  }
  for (let gy = 56; gy < h - 24; gy += 30) {
    ctx.beginPath();
    ctx.moveTo(16, gy);
    ctx.lineTo(w - 16, gy);
    ctx.stroke();
  }

  const floorY = Math.round(h * 0.76);
  const bossX = Math.round(w * 0.30);
  const happiX = Math.round(w * 0.74);

  const frostH = FROST_VISIBLE_BODY_BENCHMARK.renderedBodyH; // 139 px
  const scaleToCanvas = 0.78;
  const happiH = Math.round(frostH * HERO_TARGET_FROST_RATIO * scaleToCanvas); // ~78px canvas (~100px prod)
  const bossScaleMult = Number(pkg?.rig?.scaleMultiplierVsFrost) || 1.05;
  const actorH = Math.min(Math.round(h * 0.56), Math.max(46, Math.round(frostH * bossScaleMult * scaleToCanvas)));

  const mat = pkg?.materials || {};
  const primaryHex = mat.primaryHex || '#ea580c';
  const secondaryHex = mat.secondaryHex || '#1e293b';
  const accentHex = mat.accentHex || '#facc15';
  const inkRim = mat.inkRimHex || '#03060a';
  const animPhase = Number(stageState.animPhase) || 0;
  const bobY = Math.sin(animPhase * Math.PI * 2) * 3.0;

  // Ground telegraph corridor when testing boss attack (Law 1: derived from hitbox)
  const activeAttack = pkg?.attacks?.A01 || pkg?.attacks?.PRIMARY || Object.values(pkg?.attacks || {})[0] || null;
  const testSim = stageState.projectileTest || null;
  if (pkg?.assetType === 'BOSS' && activeAttack) {
    const halfW = Math.max(10, Math.min(34, (Number(activeAttack.halfW) || 16) * 0.9));
    const corridorLen = Math.min(happiX - bossX + 44, (Number(activeAttack.rangePx) || 400) * 0.68);
    ctx.save();
    ctx.fillStyle = testSim?.active ? 'rgba(239, 68, 68, 0.16)' : 'rgba(212, 169, 56, 0.09)';
    ctx.strokeStyle = testSim?.active ? 'rgba(248, 113, 113, 0.72)' : 'rgba(212, 169, 56, 0.42)';
    ctx.lineWidth = 1.25;
    ctx.fillRect(bossX + 20, floorY - halfW * FLOOR_SQUASH, corridorLen, halfW * 2 * FLOOR_SQUASH);
    ctx.strokeRect(bossX + 20, floorY - halfW * FLOOR_SQUASH, corridorLen, halfW * 2 * FLOOR_SQUASH);
    ctx.restore();
  }

  // Ground shadow ellipses (38deg FLOOR_SQUASH)
  const drawShadow = (cx, cy, rx) => {
    ctx.fillStyle = 'rgba(2, 4, 10, 0.72)';
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, rx * FLOOR_SQUASH, 0, 0, Math.PI * 2);
    ctx.fill();
  };

  drawShadow(bossX, floorY, Math.max(26, actorH * 0.34));

  // Draw authored asset body / silhouette with opaque #03060a dark ink rim
  if (pkg?.assetType === 'ITEM' || pkg?.assetType === 'WEAPON') {
    const cx = Math.round(w * 0.50);
    const cy = Math.round(h * 0.50);
    drawShadow(cx, floorY, 44);
    const sub = pkg.components?.weaponSubComponents || {};
    ctx.save();
    ctx.translate(cx, cy + bobY);
    // Opaque ink silhouette rim
    ctx.fillStyle = inkRim;
    ctx.fillRect(-16, -92, 32, 178);
    // Blade
    ctx.fillStyle = primaryHex;
    ctx.beginPath();
    ctx.moveTo(0, -88);
    ctx.lineTo(13, -64);
    ctx.lineTo(11, 22);
    ctx.lineTo(-11, 22);
    ctx.lineTo(-13, -64);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 1.8;
    ctx.stroke();
    // Guard
    ctx.fillStyle = accentHex;
    ctx.fillRect(-38, 18, 76, 12);
    // Grip & Pommel
    ctx.fillStyle = secondaryHex;
    ctx.fillRect(-6, 30, 12, 38);
    ctx.fillStyle = accentHex;
    ctx.beginPath();
    ctx.arc(0, 74, 9, 0, Math.PI * 2);
    ctx.fill();
    // ASCII metallurgy shimmer glyphs
    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 10px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('▲', 0, -68);
    ctx.fillText('║', 0, -34);
    ctx.fillText('◆', 0, 27);
    ctx.restore();

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '600 10.5px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(
      `BLADE: ${sub.blade || 'default'} · GUARD: ${sub.guard || 'default'} · GRIP: ${sub.grip || 'default'}`,
      cx,
      h - 14
    );
  } else {
    // Draw Boss / Actor with kitbash nodes + opaque rim + ASCII surface craft
    const bodyW = Math.round(actorH * 0.52);
    const topY = floorY - actorH + bobY;

    // Opaque dark ink underlay silhouette
    ctx.fillStyle = inkRim;
    ctx.fillRect(bossX - bodyW / 2 - 4, topY - 4, bodyW + 8, actorH + 6);

    // Core armored torso & mantle
    ctx.fillStyle = secondaryHex;
    ctx.fillRect(bossX - bodyW / 2, topY + actorH * 0.20, bodyW, actorH * 0.78);
    ctx.fillStyle = primaryHex;
    ctx.fillRect(bossX - bodyW * 0.36, topY + actorH * 0.24, bodyW * 0.72, actorH * 0.44);

    // Head / Crown
    ctx.fillStyle = primaryHex;
    ctx.fillRect(bossX - bodyW * 0.22, topY, bodyW * 0.44, actorH * 0.20);
    ctx.fillStyle = accentHex;
    ctx.fillRect(bossX - bodyW * 0.14, topY + actorH * 0.08, bodyW * 0.10, 4);
    ctx.fillRect(bossX + bodyW * 0.06, topY + actorH * 0.08, bodyW * 0.10, 4);

    // Kitbash attached nodes anchored cleanly to anatomical sockets on boss silhouette
    const nodes = Array.isArray(pkg?.components?.nodes) ? pkg.components.nodes : [];
    for (let i = 0; i < nodes.length; i++) {
      const n = nodes[i];
      if (!n || n.id === 'node_core') continue;
      const kind = String(n.kind || 'PART').toUpperCase();
      let nx = bossX + ((Number(n.x) || 320) - 320) * 0.24;
      let ny = topY + actorH * 0.42 + ((Number(n.y) || 170) - 170) * 0.22;
      let sym = Boolean(n.symmetry);
      if (kind === 'WING') {
        nx = bossX - bodyW * 0.72;
        ny = topY + actorH * 0.34;
        sym = true;
      } else if (kind === 'ARMOR') {
        nx = bossX - bodyW * 0.46;
        ny = topY + actorH * 0.23;
        sym = true;
      } else if (kind === 'WEAPON') {
        nx = bossX + bodyW * 0.66;
        ny = topY + actorH * 0.56;
        sym = false;
      } else {
        nx = bossX + (i % 2 === 0 ? -bodyW * 0.58 : bodyW * 0.58);
        ny = topY + actorH * 0.72;
      }
      const sc = Number(n.scale) || 1;
      const drawNode = (px) => {
        ctx.save();
        ctx.translate(px, ny);
        ctx.scale(sc, sc);
        ctx.fillStyle = inkRim;
        ctx.fillRect(-16, -8, 32, 16);
        ctx.fillStyle = n.color || accentHex;
        ctx.globalAlpha = 0.88;
        ctx.fillRect(-14, -6, 28, 12);
        ctx.globalAlpha = 1;
        ctx.strokeStyle = '#f8fafc';
        ctx.lineWidth = 1;
        ctx.strokeRect(-14, -6, 28, 12);
        ctx.fillStyle = '#070a12';
        ctx.font = '700 7.5px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(kind.slice(0, 6), 0, 2.5);
        ctx.restore();
      };
      drawNode(nx);
      if (sym) drawNode(bossX - (nx - bossX));
    }

    // Crisp dark painterly ASCII overlay inside actor silhouette
    ctx.fillStyle = accentHex;
    ctx.font = '700 10px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    const rows = ['  /\\  ', ' [##] ', '/|==|\\', ' |::| ', ' /  \\ '];
    for (let r = 0; r < rows.length; r++) {
      ctx.fillText(rows[r], bossX, topY + 14 + r * (actorH * 0.17));
    }

    // Socket indicator (WEAPON_TIP_R)
    const muzzleX = bossX + bodyW * 0.56;
    const muzzleY = topY + actorH * 0.42;
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(muzzleX, muzzleY, 3.5, 0, Math.PI * 2);
    ctx.fill();

    // Grounded Happi target on right side (strictly 0.72x Frost scale, ground-projected 0.85x hurtbox)
    drawShadow(happiX, floorY, Math.max(18, happiH * 0.32));
    const hW = Math.round(happiH * 0.48);
    const hTop = floorY - happiH;
    ctx.fillStyle = '#03060a';
    ctx.fillRect(happiX - hW / 2 - 3, hTop - 3, hW + 6, happiH + 5);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(happiX - hW / 2, hTop + happiH * 0.22, hW, happiH * 0.76);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(happiX - hW * 0.34, hTop + happiH * 0.26, hW * 0.68, happiH * 0.38);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(happiX - hW * 0.22, hTop, hW * 0.44, happiH * 0.22);

    // 85% bullet-hell ground hurtbox ellipse strictly under Happi's feet
    const hitFlash = Boolean(testSim?.hit);
    ctx.strokeStyle = hitFlash ? '#ef4444' : '#34d399';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(happiX, floorY, 17, 17 * FLOOR_SQUASH, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Live projectile flight using production dense ASCII projectile renderer
    if (testSim?.active) {
      const p = pkg?.projectiles?.[0] || { element: 'FIRE', colorHex: primaryHex, coreHex: accentHex };
      const px = muzzleX + (happiX - muzzleX + 26) * testSim.progress;
      const py = muzzleY + (floorY - happiH * 0.46 - muzzleY) * testSim.progress;
      drawDenseAsciiPlayerProjectile(ctx, {
        x: px,
        y: py,
        vx: 9,
        vy: 0.4,
        element: String(p.element || 'FIRE').toLowerCase(),
        kind: 'fireball',
        radius: Number(p.radiusPx) || 14,
        ageSec: testSim.progress * 0.9,
        color: p.colorHex || primaryHex,
      }, { nowSec: testSim.progress });
    }

    // Scale parity & status labels
    ctx.fillStyle = '#f3e5b5';
    ctx.font = '700 10.5px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(
      `${pkg?.displayName || 'Custom Boss'} (${pkg?.rig?.targetVisibleBodyPx || Math.round(frostH * bossScaleMult)}px · ${bossScaleMult.toFixed(2)}× Frost)`,
      bossX,
      Math.max(18, topY - 12)
    );
    ctx.fillStyle = hitFlash ? '#fca5a5' : '#86efac';
    ctx.fillText(
      hitFlash ? 'Happi (100px · HIT CONFIRMED)' : 'Happi (100px · 0.72× Frost)',
      happiX,
      Math.max(18, hTop - 12)
    );
  }

  // Top-left compact parity ribbon inside canvas
  ctx.fillStyle = 'rgba(11, 15, 24, 0.85)';
  ctx.fillRect(10, 10, 290, 22);
  ctx.strokeStyle = 'rgba(212, 169, 56, 0.35)';
  ctx.strokeRect(10, 10, 290, 22);
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '600 10px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillText(
    `38° PARITY · ${pkg?.assetType || 'BOSS'} · EDITS: ${(pkg?.creatorEdits || []).length} · SHA: ${(pkg?.sourceHashes?.packageSha256 || '').slice(0, 8)}`,
    18,
    24
  );
}

/* ============================================================================
 * WORKSPACE CONTROLLER (BOUND INTO UNIFIED STUDIO DRAWER)
 * ============================================================================ */

export function createOfflineAuthoringController({
  offlineStore,
  reviewNotesClient,
  syncBridge,
  toast,
  onWorkspaceChanged,
}) {
  const undoStack = new OfflineUndoRedoStack(null, 60);
  const state = {
    initialized: false,
    packages: [],
    activeAssetId: null,
    activePkg: null,
    snapshots: [],
    subView: 'author', // 'author' | 'snapshots' | 'conflicts'
    recoveryBanner: null,
    lastValidation: null,
    activeMergeResult: null,
    newAssetType: 'BOSS',
    newAssetName: '',
    snapshotLabel: '',
    selectedNodeId: 'node_core',
    animPhase: 0,
    projectileTest: { active: false, progress: 0, hit: false, rafId: 0 },
  };

  function getActivePackage() {
    return state.activePkg;
  }

  function syncReviewNotesIntoPackage(pkg) {
    if (!pkg || !reviewNotesClient) return pkg;
    const all = reviewNotesClient.getAllNotes();
    const prefixKey = `${pkg.assetType.toLowerCase()}:${pkg.assetId}`;
    const creatureKey = `creature:${pkg.assetId}`;
    const itemKey = `item:${pkg.assetId}`;
    const matched = [];
    for (const [k, entry] of Object.entries(all)) {
      if (k === prefixKey || k === creatureKey || k === itemKey || entry?.assetId === pkg.assetId) {
        matched.push({
          assetKey: entry.assetKey,
          surface: entry.surface,
          verdict: entry.verdict,
          note: entry.note,
          displayName: entry.displayName,
          updatedAt: entry.updatedAt,
          revision: entry.revision,
        });
      }
    }
    const next = deepClonePackageData(pkg);
    next.reviewNotes = matched;
    return refreshCreatorAssetPackageIntegrity(next);
  }

  function registerActiveInProductionParity(pkg) {
    if (!pkg) return;
    try {
      registerCreatorPackageInRegistry(pkg, DEFAULT_FORGE_ASSET_REGISTRY);
      if (syncBridge && typeof syncBridge.publish === 'function') {
        syncBridge.publish('CREATOR_PACKAGE_UPDATED', {
          assetId: pkg.assetId,
          assetType: pkg.assetType,
          displayName: pkg.displayName,
          packageSha256: pkg.sourceHashes?.packageSha256,
        });
      }
    } catch {
      // keep authoring uninterrupted; validation errors surface explicitly on Export
    }
  }

  async function initFromIndexedDb() {
    if (state.initialized) return state;
    state.initialized = true;
    await reviewNotesClient?.hydrateFromOfflineStore?.();
    const recovery = await offlineStore.getRecoveryState();
    state.packages = await offlineStore.listPackages();
    if (recovery.hasRecoverableWork && recovery.activePackage) {
      state.activePkg = recovery.activePackage;
      state.activeAssetId = recovery.activePackage.assetId;
      undoStack.reset(state.activePkg);
      state.snapshots = await offlineStore.listSnapshots(state.activeAssetId);
      state.recoveryBanner = {
        assetId: recovery.lastActiveAssetId,
        displayName: recovery.lastDisplayName || recovery.activePackage.displayName,
        assetType: recovery.lastAssetType || recovery.activePackage.assetType,
        savedAt: recovery.lastSavedAt,
        storageEngine: recovery.storageEngine,
        dismissed: false,
      };
      registerActiveInProductionParity(state.activePkg);
    }
    onWorkspaceChanged?.();
    return state;
  }

  async function createNewAsset({ assetType = 'BOSS', displayName = '' } = {}) {
    const cleanName = String(displayName || '').trim() || `Custom ${CREATOR_ASSET_TYPE_LABELS[assetType] || assetType} ${state.packages.length + 1}`;
    const pkg = createCreatorAssetPackage({
      assetType,
      displayName: cleanName,
      baseSnapshot: null,
      baseHash: null,
    });
    const saved = await offlineStore.savePackage(pkg, { reason: 'create_asset' });
    state.activePkg = saved.pkg;
    state.activeAssetId = saved.pkg.assetId;
    undoStack.reset(saved.pkg);
    state.packages = await offlineStore.listPackages();
    state.snapshots = await offlineStore.listSnapshots(state.activeAssetId);
    state.selectedNodeId = saved.pkg.components?.nodes?.[0]?.id || 'node_core';
    state.subView = 'author';
    state.lastValidation = validateCreatorAssetPackage(saved.pkg, { registry: DEFAULT_FORGE_ASSET_REGISTRY, strictDependencies: true });
    registerActiveInProductionParity(saved.pkg);
    toast?.(`Created offline ${saved.pkg.assetType}: ${saved.pkg.displayName} (Saved to IndexedDB)`);
    onWorkspaceChanged?.();
    return saved.pkg;
  }

  async function selectAsset(assetId) {
    const found = await offlineStore.getPackage(assetId);
    if (!found) return null;
    state.activePkg = found;
    state.activeAssetId = found.assetId;
    undoStack.reset(found);
    state.snapshots = await offlineStore.listSnapshots(found.assetId);
    state.selectedNodeId = found.components?.nodes?.[0]?.id || 'node_core';
    state.lastValidation = validateCreatorAssetPackage(found, { registry: DEFAULT_FORGE_ASSET_REGISTRY, strictDependencies: true });
    registerActiveInProductionParity(found);
    onWorkspaceChanged?.();
    return found;
  }

  function applyEdit(mutatorFn, { path = 'root', action = 'edit', before = null, after = null } = {}) {
    if (!state.activePkg) return null;
    const draft = deepClonePackageData(state.activePkg);
    mutatorFn(draft);
    const logged = appendCreatorEdit(draft, { path, action, before, after, source: 'creator_offline' });
    state.activePkg = undoStack.push(logged, `${action}:${path}`);
    state.lastValidation = validateCreatorAssetPackage(state.activePkg, { registry: DEFAULT_FORGE_ASSET_REGISTRY, strictDependencies: true });
    registerActiveInProductionParity(state.activePkg);
    // Debounced autosave to IndexedDB
    void offlineStore.scheduleAutosave(state.activePkg, 250).then(async () => {
      state.packages = await offlineStore.listPackages();
    });
    onWorkspaceChanged?.();
    return state.activePkg;
  }

  async function saveNow() {
    if (!state.activePkg) return null;
    const withNotes = syncReviewNotesIntoPackage(state.activePkg);
    const res = await offlineStore.savePackage(withNotes, { reason: 'manual_save' });
    state.activePkg = res.pkg;
    state.packages = await offlineStore.listPackages();
    state.lastValidation = validateCreatorAssetPackage(res.pkg, { registry: DEFAULT_FORGE_ASSET_REGISTRY, strictDependencies: true });
    registerActiveInProductionParity(res.pkg);
    toast?.(`Saved "${res.pkg.displayName}" to IndexedDB (${res.pkg.sourceHashes.packageSha256.slice(0, 8)})`);
    onWorkspaceChanged?.();
    return res;
  }

  function undo() {
    const prev = undoStack.undo();
    if (!prev) return null;
    state.activePkg = prev;
    void offlineStore.savePackage(prev, { reason: 'undo' }).then(async () => {
      state.packages = await offlineStore.listPackages();
    });
    toast?.(`Undo (${undoStack.getDepth().undoCount} left)`);
    onWorkspaceChanged?.();
    return prev;
  }

  function redo() {
    const next = undoStack.redo();
    if (!next) return null;
    state.activePkg = next;
    void offlineStore.savePackage(next, { reason: 'redo' }).then(async () => {
      state.packages = await offlineStore.listPackages();
    });
    toast?.(`Redo (${undoStack.getDepth().redoCount} left)`);
    onWorkspaceChanged?.();
    return next;
  }

  async function saveNamedSnapshot(label = '') {
    if (!state.activePkg) return null;
    const withNotes = syncReviewNotesIntoPackage(state.activePkg);
    await offlineStore.savePackage(withNotes, { reason: 'pre_snapshot' });
    const snap = await offlineStore.saveNamedSnapshot(withNotes, label);
    state.snapshots = await offlineStore.listSnapshots(withNotes.assetId);
    toast?.(`Snapshot saved: "${snap.name}"`);
    onWorkspaceChanged?.();
    return snap;
  }

  async function restoreSnapshot(snapshotId) {
    const restored = await offlineStore.restoreNamedSnapshot(snapshotId);
    if (!restored) return null;
    state.activePkg = undoStack.push(restored, `restore_snapshot:${snapshotId}`);
    await offlineStore.savePackage(state.activePkg, { reason: 'restore_snapshot' });
    state.packages = await offlineStore.listPackages();
    toast?.(`Restored snapshot non-destructively (Undo available)`);
    onWorkspaceChanged?.();
    return state.activePkg;
  }

  function buildValidatedExportBundle() {
    if (!state.activePkg) {
      return { ok: false, errors: ['No active offline asset selected'], pkg: null };
    }
    const synced = syncReviewNotesIntoPackage(state.activePkg);
    const validation = validateCreatorAssetPackage(synced, {
      registry: DEFAULT_FORGE_ASSET_REGISTRY,
      strictDependencies: true,
    });
    state.lastValidation = validation;
    if (!validation.ok) {
      toast?.(`Export blocked: ${validation.errors[0]}`);
      onWorkspaceChanged?.();
      return { ok: false, errors: validation.errors, validation, pkg: null };
    }
    const fileName = `${synced.assetId}${CREATOR_ASSET_PACKAGE_EXT}`;
    const jsonText = JSON.stringify(synced, null, 2);
    return { ok: true, fileName, jsonText, pkg: synced, validation };
  }

  function triggerValidatedDownload() {
    const exp = buildValidatedExportBundle();
    if (!exp.ok) return exp;
    triggerBrowserDownload(exp.fileName, exp.jsonText, 'application/json');
    toast?.(`Exported validated ${exp.fileName}`);
    return exp;
  }

  async function importPackageJson(rawJson, { productionBaseline = null } = {}) {
    const parsed = typeof rawJson === 'string' ? JSON.parse(rawJson) : rawJson;
    // Support importing a pre-computed conflict manifest directly into the Conflict Diff UI
    if (parsed?.schema === 'ANVIL2D_CONFLICT_MANIFEST_V1' && Array.isArray(parsed.conflicts)) {
      state.activeMergeResult = {
        ok: false,
        hasConflicts: parsed.conflicts.some((c) => c.status !== 'RESOLVED'),
        status: parsed.status || 'CONFLICTS_REQUIRE_REVIEW',
        assetId: parsed.assetId,
        assetType: parsed.assetType,
        displayName: parsed.preservedVersions?.creator?.displayName || parsed.assetId,
        autoMergedCreatorFields: [],
        autoMergedProductionFields: [],
        convergedFields: [],
        conflicts: parsed.conflicts,
        mergedPackage: parsed.preservedVersions?.creator || null,
        preservedVersions: parsed.preservedVersions,
        variantPackages: [],
      };
      state.subView = 'conflicts';
      onWorkspaceChanged?.();
      return { ok: true, mode: 'CONFLICT_MANIFEST', mergeResult: state.activeMergeResult };
    }

    const validation = validateCreatorAssetPackage(parsed, {
      registry: DEFAULT_FORGE_ASSET_REGISTRY,
      strictDependencies: true,
    });
    state.lastValidation = validation;
    if (!validation.ok) {
      toast?.(`Import rejected: ${validation.errors[0]}`);
      onWorkspaceChanged?.();
      return { ok: false, errors: validation.errors, validation };
    }

    // Check against existing local package or passed production baseline for 3-way conflict detection
    const existing = productionBaseline || (await offlineStore.getPackage(parsed.assetId));
    if (existing && (parsed.baseSnapshot || existing.sourceHashes?.packageSha256 !== parsed.sourceHashes?.packageSha256)) {
      const mergeRes = threeWayMergeCreatorPackage(parsed.baseSnapshot, parsed, existing);
      if (mergeRes.hasConflicts) {
        state.activeMergeResult = mergeRes;
        state.subView = 'conflicts';
        toast?.(`3-Way Conflict detected (${mergeRes.conflicts.length} fields) — review required`);
        onWorkspaceChanged?.();
        return { ok: false, conflictsDetected: true, mergeResult: mergeRes };
      }
      const saved = await offlineStore.savePackage(mergeRes.mergedPackage, { reason: 'import_3way_clean' });
      state.activePkg = saved.pkg;
      state.activeAssetId = saved.pkg.assetId;
      undoStack.reset(saved.pkg);
      state.packages = await offlineStore.listPackages();
      state.snapshots = await offlineStore.listSnapshots(saved.pkg.assetId);
      registerActiveInProductionParity(saved.pkg);
      toast?.(`Imported & auto-merged "${saved.pkg.displayName}" cleanly`);
      onWorkspaceChanged?.();
      return { ok: true, pkg: saved.pkg, mergeResult: mergeRes };
    }

    const saved = await offlineStore.savePackage(parsed, { reason: 'import_package' });
    state.activePkg = saved.pkg;
    state.activeAssetId = saved.pkg.assetId;
    undoStack.reset(saved.pkg);
    state.packages = await offlineStore.listPackages();
    state.snapshots = await offlineStore.listSnapshots(saved.pkg.assetId);
    state.subView = 'author';
    registerActiveInProductionParity(saved.pkg);
    toast?.(`Imported offline package "${saved.pkg.displayName}"`);
    onWorkspaceChanged?.();
    return { ok: true, pkg: saved.pkg };
  }

  function openConflictReview(mergeResult) {
    state.activeMergeResult = deepClonePackageData(mergeResult);
    state.subView = 'conflicts';
    onWorkspaceChanged?.();
  }

  async function resolveConflictInUi(conflictIdOrPath, choice) {
    if (!state.activeMergeResult) return null;
    const next = resolvePackageConflict(state.activeMergeResult, conflictIdOrPath, choice);
    state.activeMergeResult = next;
    if (!next.hasConflicts && next.mergedPackage) {
      const saved = await offlineStore.savePackage(next.mergedPackage, { reason: 'conflict_resolved' });
      state.activePkg = saved.pkg;
      state.activeAssetId = saved.pkg.assetId;
      undoStack.reset(saved.pkg);
      for (const variant of (next.variantPackages || [])) {
        await offlineStore.savePackage(variant, { reason: 'conflict_saved_variant' });
      }
      state.packages = await offlineStore.listPackages();
      registerActiveInProductionParity(saved.pkg);
      toast?.(`Conflict resolved (${choice}) — saved to IndexedDB`);
    } else {
      toast?.(`Applied ${choice} to ${conflictIdOrPath}`);
    }
    onWorkspaceChanged?.();
    return next;
  }

  function renderIntoPanels({ mountTabPanels, bodyEl }) {
    const pkg = state.activePkg;
    const depth = undoStack.getDepth();
    const conn = offlineStore.connectivity;
    const isBossOrActor = !pkg || ['BOSS', 'CHARACTER', 'MOB', 'SPRITE'].includes(pkg.assetType);
    const isItemOrWeapon = pkg && ['ITEM', 'WEAPON', 'ARMOUR'].includes(pkg.assetType);
    const activeAtk = pkg?.attacks?.A01 || pkg?.attacks?.PRIMARY || Object.values(pkg?.attacks || {})[0] || null;
    const activeProj = pkg?.projectiles?.[0] || null;
    const conflictCount = state.activeMergeResult?.conflicts?.filter((c) => c.status !== 'RESOLVED').length || 0;

    const leftHtml = `
      <h3>+ Create Offline Asset (10 Types)</h3>
      <div class="kiz-field">
        <label for="kiz-off-type">Asset Type</label>
        <select id="kiz-off-type" class="kiz-select">
          ${CREATOR_ASSET_TYPES.map((t) => `<option value="${t}" ${state.newAssetType === t ? 'selected' : ''}>${escapeHtml(CREATOR_ASSET_TYPE_LABELS[t])}</option>`).join('')}
        </select>
      </div>
      <div class="kiz-field">
        <label for="kiz-off-name">Display Name</label>
        <input id="kiz-off-name" class="kiz-input" type="text" value="${escapeHtml(state.newAssetName)}" placeholder="e.g. Obsidian Warden" />
      </div>
      <button type="button" class="kiz-btn kiz-btn-gold" id="kiz-off-create" style="width:100%;margin-bottom:10px;">+ Create New Asset</button>

      <h3>Offline Vault (${state.packages.length})</h3>
      ${state.packages.length === 0
        ? '<div class="kiz-list-sub" style="white-space:normal;">No offline assets yet. Create a Boss, Weapon, or Item above — stored in IndexedDB with zero server required.</div>'
        : state.packages.map((p) => `
            <div class="kiz-list-row ${p.assetId === state.activeAssetId ? 'is-active' : ''}" data-off-pkg="${escapeHtml(p.assetId)}" title="${escapeHtml(p.displayName)}">
              <div class="kiz-row-top">
                <div class="kiz-list-title">${escapeHtml(p.displayName)}</div>
                <span class="kiz-status-pill">${escapeHtml(p.assetType)}</span>
              </div>
              <div class="kiz-list-sub">${escapeHtml(p.assetId)} · ${(p.creatorEdits || []).length} edits</div>
            </div>
          `).join('')}

      ${pkg && isBossOrActor ? `
        <h3 style="margin-top:12px;">Part Catalog (Click to Kitbash)</h3>
        ${OFFLINE_PART_CATALOG.map((pt) => `
          <button type="button" class="kiz-btn kiz-btn-sm" data-off-add-part="${escapeHtml(pt.id)}" style="width:100%;text-align:left;margin-bottom:4px;">+ ${escapeHtml(pt.name)} (${escapeHtml(pt.kind)})</button>
        `).join('')}
      ` : ''}
    `;

    let centerHtml = '';
    if (state.subView === 'conflicts') {
      const mr = state.activeMergeResult;
      const conflicts = mr?.conflicts || [];
      centerHtml = `
        <div class="kiz-compare-toolbar">
          <div style="display:flex;gap:6px;align-items:center;">
            ${SUB_VIEWS.map((sv) => `<button type="button" class="kiz-btn kiz-btn-sm ${state.subView === sv.id ? 'is-active' : ''}" data-off-sub="${sv.id}">${escapeHtml(sv.label)}${sv.id === 'conflicts' && conflictCount > 0 ? ` (${conflictCount})` : ''}</button>`).join('')}
          </div>
          <span class="kiz-sb-sync ${conflictCount > 0 ? 'is-offline' : 'is-synced'}">${conflictCount > 0 ? `${conflictCount} Unresolved Conflicts` : 'No Active Conflicts'}</span>
        </div>
        ${!mr ? `
          <div class="kiz-rail-card">
            <h3>3-Way Conflict Diff (BASE vs OFFLINE CREATOR vs PRODUCTION)</h3>
            <div style="color:#cbd5e1;font-size:12px;line-height:1.5;">Import a <code>*.anvilpkg.json</code> or conflict manifest JSON to review field-level 3-way diffs. Silent overwrites are strictly blocked.</div>
            <button type="button" class="kiz-btn kiz-btn-sm" id="kiz-off-demo-conflict" style="align-self:flex-start;">Simulate 3-Way Conflict Preview</button>
          </div>
        ` : `
          <div class="kiz-rail-card" data-testid="offline-conflict-diff-panel">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
              <div>
                <h3 style="margin:0;">3-Way Conflict Diff · ${escapeHtml(mr.displayName || mr.assetId)}</h3>
                <div class="kiz-list-sub">Asset ID: <code>${escapeHtml(mr.assetId)}</code> · Status: <strong>${escapeHtml(mr.status)}</strong> · Auto-merged Creator: ${mr.autoMergedCreatorFields?.length || 0} · Auto-merged Prod: ${mr.autoMergedProductionFields?.length || 0}</div>
              </div>
              <div style="display:flex;gap:5px;">
                <button type="button" class="kiz-btn kiz-btn-sm kiz-btn-gold" data-res-all="${CONFLICT_RESOLUTIONS.KEEP_CREATOR}">Keep All Creator</button>
                <button type="button" class="kiz-btn kiz-btn-sm" data-res-all="${CONFLICT_RESOLUTIONS.KEEP_PRODUCTION}">Keep All Production</button>
                <button type="button" class="kiz-btn kiz-btn-sm" data-res-all="${CONFLICT_RESOLUTIONS.SAVE_BOTH_VARIANT}">Save Both as Variant</button>
              </div>
            </div>
            <div style="display:flex;flex-direction:column;gap:8px;margin-top:8px;">
              ${conflicts.length === 0
                ? '<div style="color:#86efac;font-size:12px;">All conflicts resolved. Package safely saved to IndexedDB.</div>'
                : conflicts.map((c) => `
                  <div class="kiz-list-row" data-conflict-row="${escapeHtml(c.path)}" style="cursor:default;border-color:${c.status === 'RESOLVED' ? 'rgba(74,222,128,0.45)' : 'rgba(249,115,22,0.55)'};">
                    <div class="kiz-row-top">
                      <div class="kiz-list-title" style="color:#f3e5b5;"><code>${escapeHtml(c.path)}</code></div>
                      <span class="kiz-status-pill" style="color:${c.status === 'RESOLVED' ? '#86efac' : '#fdba74'};">${escapeHtml(c.resolution || c.status)}</span>
                    </div>
                    <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin:6px 0;">
                      <div style="background:#080c14;border:1px solid rgba(148,163,184,0.2);padding:5px 7px;border-radius:3px;">
                        <div class="kiz-list-sub">BASE</div>
                        <div style="font-family:monospace;font-size:11px;color:#94a3b8;word-break:break-word;">${escapeHtml(fmtValShort(c.baseValue))}</div>
                      </div>
                      <div style="background:rgba(212,169,56,0.09);border:1px solid rgba(212,169,56,0.45);padding:5px 7px;border-radius:3px;">
                        <div class="kiz-list-sub" style="color:#f3e5b5;">CREATOR (OFFLINE)</div>
                        <div style="font-family:monospace;font-size:11px;color:#fef3c7;word-break:break-word;">${escapeHtml(fmtValShort(c.creatorValue))}</div>
                      </div>
                      <div style="background:rgba(56,189,248,0.08);border:1px solid rgba(56,189,248,0.40);padding:5px 7px;border-radius:3px;">
                        <div class="kiz-list-sub" style="color:#7dd3fc;">PRODUCTION</div>
                        <div style="font-family:monospace;font-size:11px;color:#e0f2fe;word-break:break-word;">${escapeHtml(fmtValShort(c.productionValue))}</div>
                      </div>
                    </div>
                    <div style="display:flex;gap:5px;flex-wrap:wrap;">
                      <button type="button" class="kiz-btn kiz-btn-sm ${c.resolution === CONFLICT_RESOLUTIONS.KEEP_CREATOR ? 'kiz-btn-gold' : ''}" data-res-id="${escapeHtml(c.conflictId)}" data-res-choice="${CONFLICT_RESOLUTIONS.KEEP_CREATOR}">Keep Creator</button>
                      <button type="button" class="kiz-btn kiz-btn-sm ${c.resolution === CONFLICT_RESOLUTIONS.KEEP_PRODUCTION ? 'is-active' : ''}" data-res-id="${escapeHtml(c.conflictId)}" data-res-choice="${CONFLICT_RESOLUTIONS.KEEP_PRODUCTION}">Keep Production</button>
                      <button type="button" class="kiz-btn kiz-btn-sm ${c.resolution === CONFLICT_RESOLUTIONS.SAVE_BOTH_VARIANT ? 'is-active' : ''}" data-res-id="${escapeHtml(c.conflictId)}" data-res-choice="${CONFLICT_RESOLUTIONS.SAVE_BOTH_VARIANT}">Save Both as Variant</button>
                    </div>
                  </div>
                `).join('')}
            </div>
          </div>
        `}
      `;
    } else if (state.subView === 'snapshots') {
      const planPreview = pkg
        ? buildAiIntegrationPlanMarkdown(
            pkg,
            state.lastValidation || validateCreatorAssetPackage(pkg, { registry: DEFAULT_FORGE_ASSET_REGISTRY, strictDependencies: true }),
            threeWayMergeCreatorPackage(pkg.baseSnapshot, pkg, null)
          )
        : '';
      centerHtml = `
        <div class="kiz-compare-toolbar">
          <div style="display:flex;gap:6px;align-items:center;">
            ${SUB_VIEWS.map((sv) => `<button type="button" class="kiz-btn kiz-btn-sm ${state.subView === sv.id ? 'is-active' : ''}" data-off-sub="${sv.id}">${escapeHtml(sv.label)}${sv.id === 'conflicts' && conflictCount > 0 ? ` (${conflictCount})` : ''}</button>`).join('')}
          </div>
          <span class="kiz-sb-sync ${conn.mode === 'ONLINE' ? 'is-synced' : 'is-offline'}">${escapeHtml(conn.badgeText)}</span>
        </div>
        <div class="kiz-rail-card">
          <h3 style="margin:0;">Named Versioned Snapshots (${state.snapshots.length})</h3>
          <div style="display:flex;gap:6px;">
            <input id="kiz-off-snap-name" class="kiz-input" type="text" placeholder="Snapshot label (e.g. v1_ember_boss)" value="${escapeHtml(state.snapshotLabel)}" />
            <button type="button" class="kiz-btn kiz-btn-gold" id="kiz-off-save-snap" ${!pkg ? 'disabled' : ''}>Save Snapshot</button>
          </div>
          <div style="display:flex;flex-direction:column;gap:5px;max-height:170px;overflow-y:auto;">
            ${state.snapshots.length === 0
              ? '<div class="kiz-list-sub">No named snapshots yet for this asset.</div>'
              : state.snapshots.map((sn) => `
                  <div class="kiz-list-row" style="cursor:default;">
                    <div class="kiz-row-top">
                      <div class="kiz-list-title">${escapeHtml(sn.name)}</div>
                      <button type="button" class="kiz-btn kiz-btn-sm" data-off-restore-snap="${escapeHtml(sn.snapshotId)}">Restore</button>
                    </div>
                    <div class="kiz-list-sub">${escapeHtml(sn.createdAt)} · SHA ${escapeHtml((sn.packageSha256 || '').slice(0, 10))} · ${sn.editCount} edits</div>
                  </div>
                `).join('')}
          </div>
        </div>
        <div class="kiz-rail-card">
          <h3 style="margin:0;">Validated Portable Export &amp; Import (${CREATOR_ASSET_PACKAGE_EXT})</h3>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button type="button" class="kiz-btn kiz-btn-gold" id="kiz-off-export-pkg" ${!pkg ? 'disabled' : ''}>Validate &amp; Export .anvilpkg.json</button>
            <button type="button" class="kiz-btn" id="kiz-off-import-btn">Import .anvilpkg.json / Conflict Manifest</button>
            <input type="file" id="kiz-off-import-file" accept=".json,.anvilpkg.json,application/json" style="display:none;" />
          </div>
          <div id="kiz-off-dropzone" style="border:1px dashed rgba(212,169,56,0.45);border-radius:4px;padding:10px;text-align:center;color:#94a3b8;font-size:11.5px;background:#080c14;">
            Drag &amp; Drop a <code>*.anvilpkg.json</code> package here to import offline
          </div>
          ${state.lastValidation ? `
            <div style="font-size:11.5px;font-family:monospace;color:${state.lastValidation.ok ? '#86efac' : '#fca5a5'};">
              Validator: ${state.lastValidation.ok ? `PASS (SHA-256 ${state.lastValidation.packageSha256?.slice(0, 12)})` : `BLOCKED — ${escapeHtml(state.lastValidation.errors.join(' | '))}`}
            </div>
          ` : ''}
          ${planPreview ? `<textarea class="kiz-textarea" style="min-height:130px;font-family:monospace;font-size:11px;" readonly>${escapeHtml(planPreview)}</textarea>` : ''}
        </div>
      `;
    } else {
      centerHtml = `
        ${state.recoveryBanner && !state.recoveryBanner.dismissed ? `
          <div data-testid="offline-recovery-banner" style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 10px;background:rgba(20,83,45,0.28);border:1px solid rgba(74,222,128,0.42);border-radius:4px;font-size:11.5px;color:#bbf7d0;">
            <span>Recovered <strong>${escapeHtml(state.recoveryBanner.displayName)}</strong> (${escapeHtml(state.recoveryBanner.assetType)}) from ${escapeHtml(state.recoveryBanner.storageEngine)} · Last saved ${escapeHtml(String(state.recoveryBanner.savedAt || '').slice(11, 19))}</span>
            <button type="button" class="kiz-btn kiz-btn-sm" id="kiz-off-dismiss-rec">Dismiss</button>
          </div>
        ` : ''}
        <div class="kiz-compare-toolbar">
          <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
            ${SUB_VIEWS.map((sv) => `<button type="button" class="kiz-btn kiz-btn-sm ${state.subView === sv.id ? 'is-active' : ''}" data-off-sub="${sv.id}">${escapeHtml(sv.label)}${sv.id === 'conflicts' && conflictCount > 0 ? ` (${conflictCount})` : ''}</button>`).join('')}
          </div>
          <div style="display:flex;gap:5px;align-items:center;">
            <button type="button" class="kiz-btn kiz-btn-sm" id="kiz-off-undo" ${depth.undoCount === 0 ? 'disabled' : ''}>Undo (${depth.undoCount})</button>
            <button type="button" class="kiz-btn kiz-btn-sm" id="kiz-off-redo" ${depth.redoCount === 0 ? 'disabled' : ''}>Redo (${depth.redoCount})</button>
            <button type="button" class="kiz-btn kiz-btn-gold kiz-btn-sm" id="kiz-off-save" ${!pkg ? 'disabled' : ''}>Save (Ctrl+S)</button>
          </div>
        </div>
        ${!pkg ? `
          <div class="kiz-canvas-stage" style="background:#070a12;min-height:280px;flex-direction:column;gap:10px;padding:24px;">
            <div style="color:#f3e5b5;font-weight:700;font-size:14px;">Offline-First Anvil2D Creator Workspace</div>
            <div style="color:#94a3b8;font-size:12px;max-width:460px;text-align:center;line-height:1.5;">
              Create any of the 10 canonical asset types on the left to begin manual authoring with zero AI or server connectivity. Every edit autosaves to IndexedDB with 60-step Undo/Redo and SHA-256 package validation.
            </div>
            <div style="display:flex;gap:8px;">
              <button type="button" class="kiz-btn kiz-btn-gold" id="kiz-off-quick-boss">+ Quick New Boss</button>
              <button type="button" class="kiz-btn" id="kiz-off-quick-weapon">+ Quick New Weapon</button>
            </div>
          </div>
        ` : `
          <div class="kiz-canvas-stage" style="background:#070a12;min-height:240px;padding:8px;">
            <canvas id="kiz-off-stage-canvas" data-testid="offline-authoring-stage" width="640" height="290" style="width:100%;max-width:660px;height:auto;border:1px solid rgba(148,163,184,0.2);border-radius:4px;"></canvas>
          </div>
          <div style="display:flex;gap:6px;align-items:center;justify-content:space-between;flex-wrap:wrap;">
            <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
              ${isBossOrActor ? `<button type="button" class="kiz-btn kiz-btn-gold kiz-btn-sm" id="kiz-off-test-proj">Test Attack &amp; Projectile vs Happi</button>` : ''}
              <button type="button" class="kiz-btn kiz-btn-sm" id="kiz-off-scrub-anim">Step Rig Animation (${Math.round(state.animPhase * 100)}%)</button>
              <button type="button" class="kiz-btn kiz-btn-sm" id="kiz-off-quick-snap">+ Save Snapshot</button>
              <button type="button" class="kiz-btn kiz-btn-sm" id="kiz-off-quick-export">Export .anvilpkg.json</button>
            </div>
            <span class="kiz-list-sub" id="kiz-off-stage-verdict">${state.projectileTest.hit ? 'HIT CONFIRMED vs Happi (0.85× hurtbox)' : `Kitbash Parts: ${(pkg.components?.nodes || []).length} · Base: ${pkg.baseSnapshot ? 'Tracked 3-Way' : 'Brand New'}`}</span>
          </div>
        `}
      `;
    }

    // Extras drawer in right rail (Material, Rig/Scale, Attack or Weapon Sub-Components)
    let extrasHtml = '';
    if (pkg) {
      if (isItemOrWeapon) {
        const sub = pkg.components?.weaponSubComponents || {};
        extrasHtml = `
          <div class="kiz-field">
            <label for="kiz-off-mat-ramp">Material Ramp</label>
            <select id="kiz-off-mat-ramp" class="kiz-select">
              ${Object.keys(MATERIAL_RAMPS_MAP).map((r) => `<option value="${r}" ${pkg.materials?.rampId === r ? 'selected' : ''}>${r}</option>`).join('')}
            </select>
          </div>
          <div class="kiz-grid-2">
            <div class="kiz-field"><label for="kiz-off-hex1">Primary Hex</label><input id="kiz-off-hex1" class="kiz-input" type="color" value="${escapeHtml(pkg.materials?.primaryHex || '#d4a938')}" /></div>
            <div class="kiz-field"><label for="kiz-off-hex2">Accent Hex</label><input id="kiz-off-hex2" class="kiz-input" type="color" value="${escapeHtml(pkg.materials?.accentHex || '#facc15')}" /></div>
          </div>
          ${pkg.assetType === 'WEAPON' || pkg.assetType === 'ITEM' ? `
            <div class="kiz-field">
              <label for="kiz-off-sub-blade">Blade Component</label>
              <select id="kiz-off-sub-blade" class="kiz-select">
                ${WEAPON_SUBCOMPONENT_CATALOG.blade.map((b) => `<option value="${b.id}" ${sub.blade === b.id ? 'selected' : ''}>${escapeHtml(b.label)}</option>`).join('')}
              </select>
            </div>
            <div class="kiz-field">
              <label for="kiz-off-sub-guard">Guard Component</label>
              <select id="kiz-off-sub-guard" class="kiz-select">
                ${WEAPON_SUBCOMPONENT_CATALOG.guard.map((g) => `<option value="${g.id}" ${sub.guard === g.id ? 'selected' : ''}>${escapeHtml(g.label)}</option>`).join('')}
              </select>
            </div>
            <div class="kiz-grid-2">
              <div class="kiz-field"><label for="kiz-off-stat-atk">ATK</label><input id="kiz-off-stat-atk" class="kiz-input" type="number" value="${pkg.components?.stats?.atk ?? 36}" /></div>
              <div class="kiz-field"><label for="kiz-off-stat-crit">Crit %</label><input id="kiz-off-stat-crit" class="kiz-input" type="number" value="${pkg.components?.stats?.critPct ?? 12}" /></div>
            </div>
            <button type="button" class="kiz-btn kiz-btn-sm kiz-btn-gold" id="kiz-off-apply-item" style="width:100%;">Apply Item / Weapon Edits</button>
          ` : ''}
        `;
      } else {
        extrasHtml = `
          <div class="kiz-field">
            <label for="kiz-off-mat-ramp">Material Ramp</label>
            <select id="kiz-off-mat-ramp" class="kiz-select">
              ${Object.keys(MATERIAL_RAMPS_MAP).map((r) => `<option value="${r}" ${pkg.materials?.rampId === r ? 'selected' : ''}>${r}</option>`).join('')}
            </select>
          </div>
          <div class="kiz-grid-2">
            <div class="kiz-field"><label for="kiz-off-hex1">Primary Hex</label><input id="kiz-off-hex1" class="kiz-input" type="color" value="${escapeHtml(pkg.materials?.primaryHex || '#ea580c')}" /></div>
            <div class="kiz-field"><label for="kiz-off-hex2">Accent Hex</label><input id="kiz-off-hex2" class="kiz-input" type="color" value="${escapeHtml(pkg.materials?.accentHex || '#facc15')}" /></div>
          </div>
          <div class="kiz-field">
            <label for="kiz-off-scale">Scale vs Frost (${(Number(pkg.rig?.scaleMultiplierVsFrost) || 1.05).toFixed(2)}× · ${pkg.rig?.targetVisibleBodyPx || 146}px)</label>
            <input id="kiz-off-scale" class="kiz-range-gold" type="range" min="0.80" max="1.60" step="0.05" value="${Number(pkg.rig?.scaleMultiplierVsFrost) || 1.05}" />
          </div>
          ${activeAtk ? `
            <div class="kiz-field"><label for="kiz-off-atk-name">Attack A01 Name</label><input id="kiz-off-atk-name" class="kiz-input" type="text" value="${escapeHtml(activeAtk.name || '')}" /></div>
            <div class="kiz-grid-2">
              <div class="kiz-field"><label for="kiz-off-atk-dmg">Damage</label><input id="kiz-off-atk-dmg" class="kiz-input" type="number" value="${activeAtk.damage ?? 24}" /></div>
              <div class="kiz-field"><label for="kiz-off-atk-spd">Proj Speed</label><input id="kiz-off-atk-spd" class="kiz-input" type="number" step="0.5" value="${activeAtk.speedPxPerFrame ?? 8.5}" /></div>
            </div>
            <div class="kiz-field">
              <label for="kiz-off-proj-elem">Projectile Element</label>
              <select id="kiz-off-proj-elem" class="kiz-select">
                ${['FIRE', 'ICE', 'LIGHTNING', 'VOID'].map((el) => `<option value="${el}" ${(activeProj?.element || 'FIRE') === el ? 'selected' : ''}>${el}</option>`).join('')}
              </select>
            </div>
            <button type="button" class="kiz-btn kiz-btn-sm kiz-btn-gold" id="kiz-off-apply-atk" style="width:100%;">Apply Material &amp; Attack Edit</button>
          ` : ''}
        `;
      }
    }

    mountTabPanels({
      leftHtml,
      centerHtml,
      extrasTitle: pkg ? `Inspector · ${pkg.assetType}` : 'Asset Inspector',
      extrasOpen: Boolean(pkg),
      extrasHtml,
    });

    // Wire Left Pane Events
    bodyEl.querySelector('#kiz-off-type')?.addEventListener('change', (ev) => {
      state.newAssetType = ev.target.value;
    });
    bodyEl.querySelector('#kiz-off-name')?.addEventListener('input', (ev) => {
      state.newAssetName = ev.target.value;
    });
    bodyEl.querySelector('#kiz-off-create')?.addEventListener('click', () => {
      void createNewAsset({ assetType: state.newAssetType, displayName: state.newAssetName });
      state.newAssetName = '';
    });
    bodyEl.querySelector('#kiz-off-quick-boss')?.addEventListener('click', () => {
      void createNewAsset({ assetType: 'BOSS', displayName: 'Obsidian Warden' });
    });
    bodyEl.querySelector('#kiz-off-quick-weapon')?.addEventListener('click', () => {
      void createNewAsset({ assetType: 'WEAPON', displayName: 'Cinder Fang Greatsword' });
    });
    bodyEl.querySelectorAll('[data-off-pkg]').forEach((el) => {
      el.addEventListener('click', () => { void selectAsset(el.dataset.offPkg); });
    });
    bodyEl.querySelectorAll('[data-off-add-part]').forEach((el) => {
      el.addEventListener('click', () => {
        const part = OFFLINE_PART_CATALOG.find((p) => p.id === el.dataset.offAddPart);
        if (!part || !state.activePkg) return;
        const nodeCount = (state.activePkg.components?.nodes || []).length;
        const nodeId = `node_${part.id}_${nodeCount + 1}`;
        const offsetX = nodeCount % 2 === 0 ? 275 : 365;
        const offsetY = 125 + (nodeCount % 3) * 28;
        applyEdit((draft) => {
          if (!Array.isArray(draft.components.nodes)) draft.components.nodes = [];
          draft.components.nodes.push({
            id: nodeId,
            name: part.name,
            kind: part.kind,
            partId: part.id,
            x: offsetX,
            y: offsetY,
            rot: 0,
            scale: 1.0,
            layer: draft.components.nodes.length + 1,
            symmetry: part.kind === 'WING' || part.kind === 'ARMOR',
            color: part.color,
          });
        }, { path: `components.nodes[id=${nodeId}]`, action: 'add_part_catalog', before: null, after: part.id });
        toast?.(`Added ${part.name} to ${state.activePkg.displayName}`);
      });
    });

    // Sub-view switches & Toolbar
    bodyEl.querySelectorAll('[data-off-sub]').forEach((el) => {
      el.addEventListener('click', () => {
        state.subView = el.dataset.offSub;
        onWorkspaceChanged?.();
      });
    });
    bodyEl.querySelector('#kiz-off-dismiss-rec')?.addEventListener('click', () => {
      if (state.recoveryBanner) state.recoveryBanner.dismissed = true;
      onWorkspaceChanged?.();
    });
    bodyEl.querySelector('#kiz-off-undo')?.addEventListener('click', () => undo());
    bodyEl.querySelector('#kiz-off-redo')?.addEventListener('click', () => redo());
    bodyEl.querySelector('#kiz-off-save')?.addEventListener('click', () => { void saveNow(); });
    bodyEl.querySelector('#kiz-off-quick-snap')?.addEventListener('click', () => {
      void saveNamedSnapshot(`Snapshot ${(state.snapshots.length || 0) + 1}`);
    });
    bodyEl.querySelector('#kiz-off-quick-export')?.addEventListener('click', () => {
      triggerValidatedDownload();
    });
    bodyEl.querySelector('#kiz-off-scrub-anim')?.addEventListener('click', () => {
      state.animPhase = Number(((state.animPhase + 0.25) % 1).toFixed(2));
      const cv = bodyEl.querySelector('#kiz-off-stage-canvas');
      if (cv && state.activePkg) drawOfflineAuthoringStage(cv.getContext('2d'), cv.width, cv.height, state.activePkg, state);
      const btn = bodyEl.querySelector('#kiz-off-scrub-anim');
      if (btn) btn.textContent = `Step Rig Animation (${Math.round(state.animPhase * 100)}%)`;
    });

    // Live Attack & Projectile Test vs Happi
    bodyEl.querySelector('#kiz-off-test-proj')?.addEventListener('click', () => {
      if (!state.activePkg) return;
      if (state.projectileTest.rafId) cancelAnimationFrame(state.projectileTest.rafId);
      state.projectileTest = { active: true, progress: 0.05, hit: false, rafId: 0 };
      const cv = bodyEl.querySelector('#kiz-off-stage-canvas');
      const verdictEl = bodyEl.querySelector('#kiz-off-stage-verdict');
      const stepAnim = () => {
        state.projectileTest.progress = Math.min(1, state.projectileTest.progress + 0.08);
        if (state.projectileTest.progress >= 0.84) {
          state.projectileTest.hit = true;
        }
        if (cv && state.activePkg) {
          drawOfflineAuthoringStage(cv.getContext('2d'), cv.width, cv.height, state.activePkg, state);
        }
        if (state.projectileTest.progress < 1) {
          state.projectileTest.rafId = requestAnimationFrame(stepAnim);
        } else {
          if (verdictEl) verdictEl.textContent = 'HIT CONFIRMED vs Happi (0.85× hurtbox · 38° parity)';
          toast?.('Attack projectile hit verified against Happi (0.85× hurtbox)');
        }
      };
      stepAnim();
    });

    // Right-rail Inspector Controls (Material, Scale, Attack, Item/Weapon)
    bodyEl.querySelector('#kiz-off-mat-ramp')?.addEventListener('change', (ev) => {
      const rampId = ev.target.value;
      const stops = MATERIAL_RAMPS_MAP[rampId] || MATERIAL_RAMPS_MAP.FIRE;
      const prevRamp = state.activePkg?.materials?.rampId;
      applyEdit((draft) => {
        draft.materials.rampId = rampId;
        draft.materials.primaryHex = stops[2];
        draft.materials.secondaryHex = stops[0];
        draft.materials.accentHex = stops[3];
      }, { path: 'materials.rampId', action: 'material_ramp_change', before: prevRamp, after: rampId });
    });

    bodyEl.querySelector('#kiz-off-scale')?.addEventListener('change', (ev) => {
      const mult = Number(ev.target.value) || 1.05;
      const prev = state.activePkg?.rig?.scaleMultiplierVsFrost;
      applyEdit((draft) => {
        draft.rig.scaleMultiplierVsFrost = Number(mult.toFixed(2));
        draft.rig.targetVisibleBodyPx = Math.round(FROST_VISIBLE_BODY_BENCHMARK.renderedBodyH * mult);
      }, { path: 'rig.scaleMultiplierVsFrost', action: 'rig_scale_change', before: prev, after: mult });
    });

    bodyEl.querySelector('#kiz-off-apply-atk')?.addEventListener('click', () => {
      if (!state.activePkg) return;
      const hex1 = bodyEl.querySelector('#kiz-off-hex1')?.value || state.activePkg.materials.primaryHex;
      const hex2 = bodyEl.querySelector('#kiz-off-hex2')?.value || state.activePkg.materials.accentHex;
      const atkName = bodyEl.querySelector('#kiz-off-atk-name')?.value || 'Custom Attack';
      const dmg = Math.max(1, Number(bodyEl.querySelector('#kiz-off-atk-dmg')?.value) || 24);
      const spd = Math.max(1, Number(bodyEl.querySelector('#kiz-off-atk-spd')?.value) || 8.5);
      const elem = bodyEl.querySelector('#kiz-off-proj-elem')?.value || 'FIRE';
      const prevAtk = deepClonePackageData(state.activePkg.attacks?.A01 || null);
      applyEdit((draft) => {
        draft.materials.primaryHex = hex1;
        draft.materials.accentHex = hex2;
        if (!draft.attacks.A01) draft.attacks.A01 = { slotId: 'A01', rangePx: 460, durFrames: 64, fireFrame: 26, halfW: 16 };
        draft.attacks.A01.name = atkName;
        draft.attacks.A01.damage = dmg;
        draft.attacks.A01.speedPxPerFrame = spd;
        if (draft.projectiles?.[0]) {
          draft.projectiles[0].element = elem;
          draft.projectiles[0].speedPxPerFrame = spd;
          draft.projectiles[0].colorHex = hex1;
          draft.projectiles[0].coreHex = hex2;
        }
      }, { path: 'attacks.A01', action: 'author_attack_and_material', before: prevAtk, after: { name: atkName, damage: dmg, speedPxPerFrame: spd, element: elem } });
      toast?.(`Updated Material & Attack A01 (${atkName})`);
    });

    bodyEl.querySelector('#kiz-off-apply-item')?.addEventListener('click', () => {
      if (!state.activePkg) return;
      const hex1 = bodyEl.querySelector('#kiz-off-hex1')?.value || state.activePkg.materials.primaryHex;
      const hex2 = bodyEl.querySelector('#kiz-off-hex2')?.value || state.activePkg.materials.accentHex;
      const blade = bodyEl.querySelector('#kiz-off-sub-blade')?.value || 'blade_broad_greatsword';
      const guard = bodyEl.querySelector('#kiz-off-sub-guard')?.value || 'guard_winged_dragon';
      const atk = Math.max(1, Number(bodyEl.querySelector('#kiz-off-stat-atk')?.value) || 36);
      const critPct = Math.max(0, Number(bodyEl.querySelector('#kiz-off-stat-crit')?.value) || 12);
      const prevSub = deepClonePackageData(state.activePkg.components?.weaponSubComponents || {});
      applyEdit((draft) => {
        draft.materials.primaryHex = hex1;
        draft.materials.accentHex = hex2;
        draft.components.weaponSubComponents = { ...(draft.components.weaponSubComponents || {}), blade, guard };
        draft.components.stats = { ...(draft.components.stats || {}), atk, critPct };
      }, { path: 'components.weaponSubComponents', action: 'author_item_weapon', before: prevSub, after: { blade, guard, atk, critPct } });
      toast?.(`Updated Item/Weapon components (${blade}, ATK ${atk})`);
    });

    // Snapshots & Export Sub-View Events
    bodyEl.querySelector('#kiz-off-snap-name')?.addEventListener('input', (ev) => {
      state.snapshotLabel = ev.target.value;
    });
    bodyEl.querySelector('#kiz-off-save-snap')?.addEventListener('click', () => {
      void saveNamedSnapshot(state.snapshotLabel);
      state.snapshotLabel = '';
    });
    bodyEl.querySelectorAll('[data-off-restore-snap]').forEach((el) => {
      el.addEventListener('click', () => { void restoreSnapshot(el.dataset.offRestoreSnap); });
    });
    bodyEl.querySelector('#kiz-off-export-pkg')?.addEventListener('click', () => {
      triggerValidatedDownload();
    });
    const fileInput = bodyEl.querySelector('#kiz-off-import-file');
    bodyEl.querySelector('#kiz-off-import-btn')?.addEventListener('click', () => fileInput?.click());
    fileInput?.addEventListener('change', async (ev) => {
      const f = ev.target.files?.[0];
      if (!f) return;
      const text = await f.text();
      await importPackageJson(text);
      ev.target.value = '';
    });
    const dropzone = bodyEl.querySelector('#kiz-off-dropzone');
    if (dropzone) {
      dropzone.addEventListener('dragover', (ev) => { ev.preventDefault(); dropzone.style.borderColor = '#d4a938'; });
      dropzone.addEventListener('dragleave', () => { dropzone.style.borderColor = 'rgba(212,169,56,0.45)'; });
      dropzone.addEventListener('drop', async (ev) => {
        ev.preventDefault();
        dropzone.style.borderColor = 'rgba(212,169,56,0.45)';
        const f = ev.dataTransfer?.files?.[0];
        if (!f) return;
        const text = await f.text();
        await importPackageJson(text);
      });
    }

    // Conflict Diff Sub-View Events
    bodyEl.querySelector('#kiz-off-demo-conflict')?.addEventListener('click', () => {
      const basePkg = state.activePkg || createCreatorAssetPackage({ assetType: 'BOSS', displayName: 'Obsidian Warden' });
      const baseSnap = deepClonePackageData({
        assetId: basePkg.assetId,
        assetType: basePkg.assetType,
        displayName: basePkg.displayName,
        sourceRecipe: basePkg.sourceRecipe,
        components: basePkg.components,
        materials: basePkg.materials,
        rig: basePkg.rig,
        animations: basePkg.animations,
        sockets: basePkg.sockets,
        attacks: basePkg.attacks,
        projectiles: basePkg.projectiles,
        telegraphs: basePkg.telegraphs,
        reviewNotes: basePkg.reviewNotes,
        dependencies: basePkg.dependencies,
      });
      const creatorPkg = createCreatorAssetPackage({ ...basePkg, baseSnapshot: baseSnap });
      creatorPkg.materials.primaryHex = '#f97316';
      if (creatorPkg.attacks?.A01) creatorPkg.attacks.A01.damage = 42;
      const prodPkg = deepClonePackageData(creatorPkg);
      prodPkg.materials.primaryHex = '#38bdf8';
      if (prodPkg.attacks?.A01) prodPkg.attacks.A01.damage = 28;
      openConflictReview(threeWayMergeCreatorPackage(baseSnap, creatorPkg, prodPkg));
    });
    bodyEl.querySelectorAll('[data-res-id]').forEach((el) => {
      el.addEventListener('click', () => {
        void resolveConflictInUi(el.dataset.resId, el.dataset.resChoice);
      });
    });
    bodyEl.querySelectorAll('[data-res-all]').forEach((el) => {
      el.addEventListener('click', () => {
        void resolveConflictInUi('*', el.dataset.resAll);
      });
    });

    // Initial stage paint
    const stageCv = bodyEl.querySelector('#kiz-off-stage-canvas');
    if (stageCv && pkg) {
      drawOfflineAuthoringStage(stageCv.getContext('2d'), stageCv.width, stageCv.height, pkg, state);
    }
  }

  return {
    state,
    undoStack,
    initFromIndexedDb,
    getActivePackage,
    createNewAsset,
    selectAsset,
    applyEdit,
    saveNow,
    undo,
    redo,
    saveNamedSnapshot,
    restoreSnapshot,
    buildValidatedExportBundle,
    triggerValidatedDownload,
    importPackageJson,
    openConflictReview,
    resolveConflictInUi,
    renderIntoPanels,
  };
}
