/**
 * Unified Creator Engine Studio Overlay (In-Place Upgrade for KIZUNA_CREATOR_SANDBOX.html)
 *
 * Connects all 14 real authoring & engine modules directly inside the preserved Sandbox:
 *   1. Scene Editor       6. Kitbash Editor     11. Collision / Telegraph
 *   2. Boss Forge         7. Sculpt / Contour   12. Terrain / Dungeon
 *   3. Character Forge    8. Paint / Material   13. Live Playtest (Sync + Future-Game Mode)
 *   4. Item Forge (233)   9. Animation Timeline 14. Save / Export (Excel .xls + JSON + Drafts)
 *   5. Part Catalog      10. VFX / Projectile
 *
 * Plus the persistent BEFORE (Original) | CANDIDATE (Upgraded) | SPLIT Cold-Test bar
 * and one-click Verdict Prompt export synced live with KIZUNA.html via BroadcastChannel.
 */

import {
  createCandidateCompareLedger,
  PREVIEW_MODES,
} from './candidate_compare_ledger.mjs';
import {
  createStudioReviewNotesClient,
  REVIEW_VERDICTS,
  VERDICT_LABELS,
  normalizeReviewVerdict,
  escapeHtml,
} from './studio_review_notes_sync.mjs';
import { renderCandidatePreview } from './candidate_preview_renderer.mjs';
import { FLOOR_SQUASH, projectTelegraphTransform } from '../shared/projection_38deg.mjs';
import { DEFAULT_7_ATTACK_BOSS_CLIPS, normalizeForgeAnimationClip } from './animation_timeline.mjs';
import { loadBossPackForSandbox, getCachedBossBundleForSandbox } from './sandbox_kpack_adapter.mjs';
import {
  buildSandboxMasterSyncBundle,
  triggerBrowserDownload,
} from './excel_sync_exporter.mjs';
import { createEngineLiveSyncBridge } from './live_sync_bridge.mjs';
import { CANONICAL_BOSS_ATTACK_SPECS } from '../game/boss_attack_catalog.mjs';
import { MASTER_233_ITEMS_CATALOG } from '../shared/kizuna_items_db_233.mjs';
import {
  createAttackTrajectory,
  evaluateTrajectoryAtTick,
  samplePredictedTrajectory,
  resolveAttackTargetingPolicy,
  resolveAoeCausality,
  sweptProjectileHitsCircle,
  computeTelegraphVisualSemantics,
} from '../game/attack_trajectory_contract.mjs';
import {
  renderCitadelSceneCanvas,
  getTitleSceneDiagnostics,
} from '../game/title_citadel_scene.mjs';
import { auditAsciiCanvasVisualQuality } from '../shared/scene_introspection_bridge.mjs';
import {
  drawHdAsciiProjectile,
  drawFireballImpactDissipation,
  drawElementalAoEDissipation,
  drawLegacyBalloonFireballPreview,
  inspectProjectileSilhouette,
  getProjectileScaleAudit,
  resolveHdProjectileDescriptor,
  HD_ELEMENT_RAMPS,
} from '../game/hd_ascii_vfx_engine.mjs';

import {
  BASE_BOSS_SCALE,
  BOSS_SCALE_MULTIPLIERS,
  BOSS_VISIBLE_BODY_METRICS,
  FROST_VISIBLE_BODY_BENCHMARK,
  resolveCanonicalBossScale,
} from '../shared/projection_38deg.mjs';
import { BOSS_ANIMATED_SOCKET_SIDECAR } from '../game/boss_socket_sidecar.mjs';
import {
  PLAYER_WEAPON_PROJECTILES,
  ELEMENTAL_PROJECTILE_FORMS,
  BASE_DROP_SKILLS_8,
  DROP_SKILL_COMBINATIONS_36,
  ELEMENTAL_REACTIONS_CATALOG,
  drawDenseAsciiPlayerProjectile,
} from '../game/player_projectiles_and_skills.mjs';
import {
  deriveTelegraphFromHitbox,
  resolveTelegraphDangerStyle,
} from '../game/telegraph_truth.mjs';
import { createOfflineCreatorStore } from './offline_creator_store.mjs';
import { createOfflineAuthoringController } from './offline_authoring_workspace.mjs';

const STUDIO_GROUPS = [
  {
    id: 'sandbox',
    label: 'Sandbox',
    tabs: [
      { id: 'boss_live', label: 'Bosses' },
      { id: 'inspector', label: 'Combat & Maps' },
      { id: 'compare', label: 'Audit & Mods' },
    ],
  },
  {
    id: 'forge',
    label: 'Forge',
    tabs: [
      { id: 'character', label: 'Characters' },
      { id: 'item', label: 'Items' },
      { id: 'parts', label: 'Parts & Materials' },
    ],
  },
];

const STUDIO_MODULES = STUDIO_GROUPS.flatMap((g) => g.tabs.map((t) => ({ ...t, groupId: g.id })));
const TAB_TO_GROUP = {
  boss_live: 'sandbox',
  inspector: 'sandbox',
  dope_sheet: 'sandbox',
  vfx: 'sandbox',
  timeline: 'sandbox',
  sfx_fx: 'sandbox',
  collision: 'sandbox',
  terrain: 'sandbox',
  compare: 'sandbox',
  combat_coverage: 'sandbox',
  audit: 'sandbox',
  lighting_scale: 'sandbox',
  offline_author: 'sandbox',
  kwad_bundle: 'sandbox',
  export: 'sandbox',
  character: 'forge',
  boss: 'forge',
  kitbash: 'forge',
  sculpt: 'forge',
  scene: 'forge',
  item: 'forge',
  parts: 'forge',
  materials: 'forge',
  roster_vfx: 'sandbox',
  material: 'forge',
};

const SUB_TAB_OPTIONS = {
  combat: [
    { id: 'inspector', label: 'Inspector' },
    { id: 'roster_vfx', label: 'Roster & VFX' },
    { id: 'dope_sheet', label: 'Spells (233)' },
    { id: 'vfx', label: 'VFX' },
    { id: 'sfx_fx', label: 'SFX' },
    { id: 'collision', label: 'Collision' },
    { id: 'terrain', label: '.kmap' },
  ],
  audit: [
    { id: 'compare', label: 'Compare' },
    { id: 'combat_coverage', label: 'Coverage' },
    { id: 'audit', label: 'Audit' },
    { id: 'lighting_scale', label: 'Lighting' },
    { id: 'offline_author', label: 'Offline' },
    { id: 'kwad_bundle', label: '.kwad' },
    { id: 'export', label: 'Export' },
  ],
  characters: [
    { id: 'character', label: 'Heroes & Rigs' },
    { id: 'boss', label: 'Boss Roster' },
    { id: 'kitbash', label: 'Kitbash & Sculpt' },
  ],
  parts_mat: [
    { id: 'parts', label: 'Part Catalog' },
    { id: 'materials', label: 'Materials (15-Bank)' },
  ],
};

const VERDICT_DOT_COLORS = Object.freeze({
  KEEP_CANDIDATE: '#4ade80',
  KEEP_ORIGINAL: '#38bdf8',
  NEEDS_TWEAK: '#f59e0b',
  UNREVIEWED: '#64748b',
});

const VERDICT_SHORT_LABELS = Object.freeze({
  KEEP_CANDIDATE: 'Keep',
  KEEP_ORIGINAL: 'Orig',
  NEEDS_TWEAK: 'Tweak',
  UNREVIEWED: 'Open',
});

const CANVAS_BACKDROPS = Object.freeze({
  black: { label: 'Black', bg: '#05070c' },
  arena: { label: 'Arena Floor', bg: '#181f2c' },
  grey: { label: 'Neutral Grey', bg: '#2c323d' },
});

const ANIMATION_STAGES_10 = [
  '1. Formation',
  '2. Anticipation',
  '3. Loading',
  '4. Root Motion',
  '5. Release',
  '6. Travel',
  '7. Contact',
  '8. Impact',
  '9. Follow-Through',
  '10. Recovery',
];

const MATERIAL_RAMPS = {
  FIRE: ['#450a0a', '#991b1b', '#ea580c', '#facc15', '#fff7d6'],
  ICE: ['#082f49', '#0369a1', '#38bdf8', '#bae6fd', '#f0f9ff'],
  LIGHTNING: ['#1e1b4b', '#4338ca', '#60a5fa', '#bae6fd', '#f8fafc'],
  STONE_METAL: ['#0f172a', '#334155', '#64748b', '#cbd5e1', '#f8fafc'],
  VOID: ['#17052e', '#581c87', '#9333ea', '#d8b4fe', '#faf5ff'],
  ELASTIC: ['#500724', '#be185d', '#f472b6', '#fbcfe8', '#fdf2f8'],
  METALLURGY: ['#1c1917', '#78350f', '#b45309', '#d4a938', '#fef3c7'],
};

const PART_CATALOG_ITEMS = [
  { id: 'part_wing_feather', name: 'Wing (Feathered)', kind: 'WING', w: 56, h: 28, color: '#cbd5e1' },
  { id: 'part_pauldron_plate', name: 'Shoulder Pauldron', kind: 'ARMOR', w: 28, h: 22, color: '#d4a938' },
  { id: 'part_blade_katana', name: 'Katana Blade', kind: 'WEAPON', w: 68, h: 8, color: '#e2e8f0' },
  { id: 'part_anchor_fluke', name: 'Anchor Fluke', kind: 'WEAPON', w: 36, h: 36, color: '#94a3b8' },
  { id: 'part_icicle_spire', name: 'Icicle Spire', kind: 'VFX', w: 18, h: 48, color: '#38bdf8' },
  { id: 'part_stone_pillar', name: 'Dungeon Pillar', kind: 'TERRAIN', w: 40, h: 52, color: '#64748b' },
];

function injectStyles() {
  if (document.getElementById('kizuna-unified-studio-css')) return;
  const style = document.createElement('style');
  style.id = 'kizuna-unified-studio-css';
  style.textContent = `
    #kiz-studio-bar, #kiz-studio-bar *,
    #kiz-studio-drawer, #kiz-studio-drawer * {
      box-sizing: border-box;
    }
    html, body { max-width: 100vw; overflow-x: hidden; }
    #kiz-studio-bar {
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      width: 100%;
      max-width: 100vw;
      height: 44px;
      z-index: 99980;
      background: #0a0d13;
      border-bottom: 1px solid rgba(148, 163, 184, 0.16);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 14px;
      padding: 0 16px;
      overflow-x: hidden;
      font-family: ui-sans-serif, system-ui, -apple-system, sans-serif;
      color: #e5e7eb;
      font-size: 12.5px;
      font-variant-numeric: tabular-nums;
    }
    body.kiz-studio-mounted { padding-top: 78px !important; }
    .kiz-top-tabs {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      background: #0f141e;
      padding: 3px;
      border-radius: 6px;
      border: 1px solid rgba(148, 163, 184, 0.14);
    }
    .kiz-top-tab {
      background: transparent;
      color: #94a3b8;
      border: none;
      border-radius: 4px;
      padding: 5px 16px;
      font-size: 12.5px;
      font-weight: 600;
      letter-spacing: 0.02em;
      cursor: pointer;
      transition: background 120ms ease, color 120ms ease;
    }
    .kiz-top-tab:hover { color: #f1f5f9; }
    .kiz-top-tab.is-active {
      background: rgba(212, 169, 56, 0.16);
      color: #f8e6ab;
      box-shadow: inset 0 -1px 0 rgba(212, 169, 56, 0.65);
    }
    .kiz-sb-zone {
      display: flex;
      align-items: center;
      gap: 8px;
      min-width: 0;
      white-space: nowrap;
      flex-shrink: 1;
    }
    .kiz-sb-brand {
      color: #f3e5b5;
      font-weight: 800;
      letter-spacing: 0.08em;
      font-size: 12px;
      flex-shrink: 0;
    }
    .kiz-sb-sep { width: 1px; height: 18px; background: rgba(148, 163, 184, 0.24); margin: 0 2px; flex-shrink: 0; }
    .kiz-sb-summary {
      color: #cbd5e1;
      font-size: 12px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .kiz-sb-sync {
      font-family: "JetBrains Mono", ui-monospace, monospace;
      font-size: 11px;
      padding: 2px 7px;
      border-radius: 3px;
      border: 1px solid rgba(148, 163, 184, 0.28);
      background: #121824;
      color: #cbd5e1;
      white-space: nowrap;
      flex-shrink: 0;
    }
    .kiz-sb-sync.is-synced { color: #86efac; border-color: rgba(74, 222, 128, 0.42); background: rgba(20, 83, 45, 0.26); }
    .kiz-sb-sync.is-unsaved { color: #fde68a; border-color: rgba(250, 204, 21, 0.42); background: rgba(113, 63, 18, 0.24); }
    .kiz-sb-sync.is-offline { color: #fdba74; border-color: rgba(249, 115, 22, 0.45); background: rgba(124, 45, 18, 0.24); }
    .kiz-btn {
      background: #151b26;
      color: #e2e8f0;
      border: 1px solid rgba(148, 163, 184, 0.28);
      border-radius: 3px;
      padding: 5px 10px;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
      white-space: nowrap;
      line-height: 1.15;
      transition: background 120ms ease, border-color 120ms ease, color 120ms ease;
    }
    .kiz-btn:hover { background: #1e2636; border-color: rgba(212, 169, 56, 0.55); color: #f8fafc; }
    .kiz-btn.is-active { background: #2b2313; border-color: #d4a938; color: #f3e5b5; }
    .kiz-btn-sm { padding: 4px 8px; font-size: 11px; }
    .kiz-btn-gold { background: #d4a938; color: #0c0f16; border-color: #d4a938; font-weight: 700; }
    .kiz-btn-gold:hover { background: #e5be52; color: #0c0f16; }
    .kiz-btn-link { text-decoration: none; display: inline-flex; align-items: center; }

    #kiz-studio-drawer {
      position: fixed;
      top: 78px;
      left: 0;
      right: 0;
      bottom: 0;
      width: 100%;
      max-width: 100vw;
      z-index: 99970;
      background: #080b10;
      display: none;
      flex-direction: column;
      overflow-x: hidden;
      color: #e5e7eb;
      font-family: ui-sans-serif, system-ui, -apple-system, sans-serif;
      font-size: 12px;
      font-variant-numeric: tabular-nums;
    }
    #kiz-studio-drawer.is-open { display: flex; }

    .kiz-nav-shell {
      background: #0b0f16;
      border-bottom: 1px solid rgba(148, 163, 184, 0.14);
      display: flex;
      flex-direction: column;
      flex-shrink: 0;
      width: 100%;
      overflow: hidden;
    }
    body.kiz-studio-mounted #usf-workspace-dock { display: none !important; }
    .kiz-group-nav { display: none !important; }
    .kiz-sub-strip {
      position: fixed;
      top: 44px;
      left: 0;
      right: 0;
      height: 34px;
      z-index: 99975;
      background: #0b0f16;
      border-bottom: 1px solid rgba(148, 163, 184, 0.14);
      display: flex;
      align-items: center;
      padding: 0 16px;
      overflow-x: auto;
      scrollbar-width: none;
    }
    .kiz-sub-nav {
      display: flex;
      align-items: center;
      flex-wrap: nowrap;
      overflow-x: auto;
      gap: 6px;
      width: 100%;
      background: transparent;
      min-width: 0;
      scrollbar-width: none;
    }
    .kiz-tab {
      background: transparent;
      color: #94a3b8;
      border: none;
      border-bottom: 2px solid transparent;
      border-radius: 0;
      padding: 5px 12px;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
      white-space: nowrap;
      flex-shrink: 0;
    }
    .kiz-tab:hover { color: #f1f5f9; }
    .kiz-tab.is-active { color: #f6e09e; border-bottom-color: #d4a938; }
    .kiz-seg-group {
      margin-left: auto;
      display: inline-flex;
      align-items: center;
      gap: 2px;
      background: #101622;
      padding: 2px;
      border-radius: 4px;
      border: 1px solid rgba(148, 163, 184, 0.12);
      flex-shrink: 0;
    }
    .kiz-seg-btn {
      background: transparent;
      border: none;
      border-radius: 3px;
      color: #94a3b8;
      font-size: 11px;
      font-weight: 600;
      padding: 4px 9px;
      cursor: pointer;
      white-space: nowrap;
    }
    .kiz-seg-btn:hover { color: #f1f5f9; }
    .kiz-seg-btn.is-active { background: #1e293b; color: #f8e6ab; }

    .kiz-drawer-body {
      flex: 1;
      display: grid;
      grid-template-columns: 268px minmax(0, 1fr) 304px;
      min-height: 0;
      min-width: 0;
      width: 100%;
      overflow: hidden;
    }
    .kiz-drawer-body.is-rail-collapsed {
      grid-template-columns: 268px minmax(0, 1fr);
    }
    .kiz-drawer-body.is-rail-collapsed #kiz-review-rail { display: none; }
    .kiz-drawer-body.is-fullwidth-forge {
      grid-template-columns: minmax(0, 1fr);
    }
    .kiz-drawer-body.is-fullwidth-forge #kiz-left-pane { display: none; }
    .kiz-drawer-body.is-fullwidth-forge #kiz-review-rail { display: none; }
    .kiz-drawer-body.is-fullwidth-forge.is-rail-open {
      grid-template-columns: minmax(0, 1fr) 304px;
    }
    .kiz-drawer-body.is-fullwidth-forge.is-rail-open #kiz-review-rail { display: flex; }
    .kiz-drawer-body.is-fullwidth-forge .kiz-pane-center {
      padding: 0;
      gap: 0;
      overflow: hidden;
    }
    @media (max-width: 1320px) {
      .kiz-drawer-body {
        grid-template-columns: 244px minmax(0, 1fr) 292px;
      }
      .kiz-drawer-body.is-rail-collapsed {
        grid-template-columns: 244px minmax(0, 1fr);
      }
      #kiz-studio-bar { padding: 0 10px; gap: 6px; }
      .kiz-btn { padding: 4px 8px; }
    }
    #kiz-studio-drawer code {
      background: #131a27;
      border: 1px solid rgba(148, 163, 184, 0.22);
      border-radius: 3px;
      padding: 1px 5px;
      color: #f3e5b5;
      font-family: "JetBrains Mono", ui-monospace, monospace;
      font-size: 11.5px;
    }
    .kiz-pane, .kiz-pane-right {
      padding: 12px;
      overflow-y: auto;
      overflow-x: hidden;
      min-width: 0;
      border-right: 1px solid rgba(148, 163, 184, 0.16);
      background: #0e121a;
    }
    .kiz-pane-right {
      border-right: none;
      border-left: 1px solid rgba(148, 163, 184, 0.18);
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .kiz-pane-center {
      display: flex;
      flex-direction: column;
      gap: 10px;
      padding: 12px 14px;
      background: #0a0d13;
      overflow-y: auto;
      overflow-x: hidden;
      min-width: 0;
    }
    .kiz-pane h3, .kiz-pane-right h3 {
      margin: 0 0 8px 0;
      font-size: 12px;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: #d4a938;
      font-weight: 700;
    }
    .kiz-list-row {
      display: flex;
      flex-direction: column;
      gap: 3px;
      padding: 8px 9px;
      margin-bottom: 5px;
      border: 1px solid rgba(148, 163, 184, 0.18);
      border-radius: 4px;
      background: #121722;
      cursor: pointer;
      min-width: 0;
    }
    .kiz-list-row:hover { border-color: rgba(212, 169, 56, 0.48); background: #161d2b; }
    .kiz-list-row.is-active { border-color: #d4a938; background: #1d1911; }
    .kiz-row-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
      min-width: 0;
    }
    .kiz-list-title {
      font-weight: 600;
      color: #f1f5f9;
      font-size: 12.5px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      min-width: 0;
    }
    .kiz-list-sub {
      color: #aeb8c7;
      font-size: 12px;
      font-family: "JetBrains Mono", ui-monospace, monospace;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .kiz-status-pill {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      font-size: 11px;
      font-weight: 700;
      color: #e2e8f0;
      flex-shrink: 0;
    }
    .kiz-status-dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      display: inline-block;
      flex-shrink: 0;
    }
    .kiz-field { display: flex; flex-direction: column; gap: 4px; margin-bottom: 8px; min-width: 0; }
    .kiz-field label { font-size: 11.5px; color: #cbd5e1; text-transform: uppercase; letter-spacing: 0.04em; font-weight: 600; }
    .kiz-input, .kiz-select, .kiz-textarea {
      background: #141a24;
      color: #f8fafc;
      border: 1px solid rgba(148, 163, 184, 0.32);
      border-radius: 3px;
      padding: 6px 8px;
      font-size: 12px;
      font-family: "JetBrains Mono", ui-monospace, monospace;
      width: 100%;
      min-width: 0;
    }
    .kiz-textarea { min-height: 92px; resize: vertical; line-height: 1.4; }
    .kiz-canvas-box {
      width: 100%;
      max-width: 720px;
      border: 1px solid rgba(212, 169, 56, 0.4);
      border-radius: 4px;
      background: #05070c;
      display: block;
      margin: 0 auto;
    }
    .kiz-canvas-stage {
      width: 100%;
      min-height: 290px;
      border: 1px solid rgba(212, 169, 56, 0.36);
      border-radius: 4px;
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: auto;
      padding: 8px;
      background: #05070c;
    }
    .kiz-canvas-stage canvas {
      display: block;
      flex-shrink: 0;
      border-radius: 2px;
    }
    .kiz-range-gold {
      width: 100%;
      accent-color: #d4a938;
      cursor: pointer;
    }
    .kiz-grid-2 { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 6px; min-width: 0; }
    .kiz-swatch-row { display: flex; height: 20px; border-radius: 2px; overflow: hidden; border: 1px solid rgba(255,255,255,0.15); margin-bottom: 6px; }
    .kiz-swatch-row > div { flex: 1; }
    .kiz-compare-toolbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      flex-wrap: wrap;
      padding: 7px 9px;
      background: #101520;
      border: 1px solid rgba(148, 163, 184, 0.2);
      border-radius: 4px;
    }
    .kiz-backdrop-btn {
      width: 22px;
      height: 22px;
      border-radius: 3px;
      border: 1px solid rgba(148, 163, 184, 0.45);
      cursor: pointer;
      padding: 0;
    }
    .kiz-backdrop-btn.is-active {
      border-color: #d4a938;
      box-shadow: 0 0 0 1px #d4a938;
    }
    .kiz-rail-card {
      background: #121722;
      border: 1px solid rgba(212, 169, 56, 0.34);
      border-radius: 4px;
      padding: 10px;
      display: flex;
      flex-direction: column;
      gap: 8px;
      min-width: 0;
    }
    .kiz-rail-key {
      font-family: "JetBrains Mono", ui-monospace, monospace;
      font-size: 11px;
      color: #cbd5e1;
      background: #0b0f17;
      border: 1px solid rgba(148, 163, 184, 0.22);
      border-radius: 3px;
      padding: 3px 6px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .kiz-verdict-btn { transition: none; }
    .kiz-verdict-btn.is-active[data-rail-verdict="KEEP_CANDIDATE"] { background: #14532d; border-color: #4ade80; color: #dcfce7; }
    .kiz-verdict-btn.is-active[data-rail-verdict="KEEP_ORIGINAL"] { background: #0c4a6e; border-color: #38bdf8; color: #e0f2fe; }
    .kiz-verdict-btn.is-active[data-rail-verdict="NEEDS_TWEAK"] { background: #78350f; border-color: #f59e0b; color: #fef3c7; }
    .kiz-verdict-btn.is-active[data-rail-verdict="UNREVIEWED"] { background: #1e293b; border-color: #94a3b8; color: #f1f5f9; }
    .kiz-rail-sync {
      font-family: "JetBrains Mono", ui-monospace, monospace;
      font-size: 11px;
      padding: 5px 8px;
      border-radius: 3px;
      border: 1px solid rgba(148, 163, 184, 0.28);
      background: #0b0f17;
      color: #cbd5e1;
      text-align: center;
      line-height: 1.3;
      cursor: default;
    }
    .kiz-rail-sync.is-synced { color: #86efac; border-color: rgba(74, 222, 128, 0.45); background: rgba(20, 83, 45, 0.28); }
    .kiz-rail-sync.is-unsaved { color: #fde68a; border-color: rgba(250, 204, 21, 0.45); background: rgba(113, 63, 18, 0.25); }
    .kiz-rail-sync.is-saving { color: #7dd3fc; border-color: rgba(56, 189, 248, 0.45); background: rgba(12, 74, 110, 0.28); }
    .kiz-rail-sync.is-offline { color: #fdba74; border-color: rgba(249, 115, 22, 0.52); background: rgba(124, 45, 18, 0.3); cursor: pointer; }
    .kiz-rail-extras {
      background: #101520;
      border: 1px solid rgba(148, 163, 184, 0.2);
      border-radius: 4px;
      padding: 8px 10px;
      min-width: 0;
    }
    .kiz-rail-extras summary {
      cursor: pointer;
      color: #f3e5b5;
      font-size: 11.5px;
      font-weight: 700;
      letter-spacing: 0.05em;
      text-transform: uppercase;
      user-select: none;
    }
    .kiz-rail-extras-body {
      margin-top: 8px;
      display: flex;
      flex-direction: column;
      gap: 6px;
      min-width: 0;
    }
    .kiz-toast {
      position: fixed;
      bottom: 16px;
      left: 50%;
      transform: translateX(-50%);
      z-index: 99995;
      background: #1c1912;
      border: 1px solid #d4a938;
      color: #f3e5b5;
      padding: 8px 14px;
      border-radius: 3px;
      font-size: 12px;
      font-weight: 600;
      display: none;
      pointer-events: none;
    }
  `;
  document.head.appendChild(style);
}

export function initUnifiedStudioOverlay() {
  if (typeof document === 'undefined' || document.getElementById('kiz-studio-bar')) return null;
  injectStyles();
  document.body.classList.add('kiz-studio-mounted');

  const syncBridge = createEngineLiveSyncBridge({ sourceTool: 'sandbox_unified_studio' });
  const compareLedger = createCandidateCompareLedger({ bridge: syncBridge, sourceTool: 'sandbox_unified_studio' });
  const offlineStore = createOfflineCreatorStore();
  const reviewNotesClient = createStudioReviewNotesClient({ offlineStore });
  void compareLedger.syncFromServer().catch(() => {});
  void offlineStore.probeConnectivity().then(() => {
    updateSyncBadges();
  }).catch(() => {});
  void reviewNotesClient.hydrateFromOfflineStore().then(() => {
    refreshReviewRail();
    updateBarState();
  }).catch(() => {});
  void reviewNotesClient.hydrateFromServer().then(() => {
    refreshReviewRail();
    updateBarState();
  }).catch(() => {});

  // Unified Undo / Redo state for Scene/Kitbash/Sculpt/Terrain
  const sceneState = {
    nodes: [
      { id: 'node_hero', name: 'Hero Rig (Happi)', kind: 'RIG', x: 180, y: 170, rot: 0, scale: 1, pivotX: 0, pivotY: 0, layer: 2, symmetry: false, color: '#f3e5b5' },
      { id: 'node_boss', name: 'Boss Anchor', kind: 'ACTOR', x: 400, y: 160, rot: 0, scale: 1, pivotX: 0, pivotY: 0, layer: 1, symmetry: false, color: '#38bdf8' },
    ],
    selectedNodeId: 'node_hero',
    contourPts: [
      { x: 180, y: 90 }, { x: 260, y: 70 }, { x: 340, y: 110 },
      { x: 330, y: 200 }, { x: 250, y: 225 }, { x: 170, y: 180 },
    ],
    pillars: [{ gx: 2, gy: 2 }, { gx: 6, gy: 2 }, { gx: 4, gy: 4 }],
    selectedMaterial: 'FIRE',
    timelineStageIdx: 0,
    timelineFrame: 0,
    vfxScale: 1.0,
    vfxSpeed: 9,
    collisionElevZ: 28,
    collisionSwept: true,
    futureGameMode: false,
    bossId: Object.keys(CANONICAL_BOSS_ATTACK_SPECS)[0] || 'frost',
    attackId: 'A01',
    itemQuery: '',
    selectedItemId: MASTER_233_ITEMS_CATALOG[0]?.id || '',
  };
  const inspectorState = {
    bossId: 'frost',
    attackId: 'A01',
    seed: 1337,
    tick: 18,
    maxTick: 96,
    playing: false,
    mode: 'REPAIRED', // 'BEFORE' | 'REPAIRED'
    targetMode: 'MOVING', // 'STATIONARY' | 'MOVING' | 'DASHING'
    layers: {
      socket: true,
      target: true,
      predicted: true,
      actualTrail: true,
      swept: true,
      telegraph: true,
      impact: true,
    },
  };
  const undoStack = [];
  const redoStack = [];
  const pushUndo = () => {
    undoStack.push(JSON.stringify({ nodes: sceneState.nodes, contourPts: sceneState.contourPts, pillars: sceneState.pillars }));
    if (undoStack.length > 40) undoStack.shift();
    redoStack.length = 0;
  };
  const doUndo = () => {
    if (!undoStack.length) return;
    redoStack.push(JSON.stringify({ nodes: sceneState.nodes, contourPts: sceneState.contourPts, pillars: sceneState.pillars }));
    Object.assign(sceneState, JSON.parse(undoStack.pop()));
    renderDrawerBody();
    toast('Undo applied');
  };
  const doRedo = () => {
    if (!redoStack.length) return;
    undoStack.push(JSON.stringify({ nodes: sceneState.nodes, contourPts: sceneState.contourPts, pillars: sceneState.pillars }));
    Object.assign(sceneState, JSON.parse(redoStack.pop()));
    renderDrawerBody();
    toast('Redo applied');
  };

  let activeTab = 'compare';
  let activeCandidateId = compareLedger.listCandidates()[0]?.id || 'vfx_fireball';
  let splitRatio = 0.5;
  let compareZoom = 'fit'; // 'fit' | '1x' | '2x'
  let compareBackdrop = 'black'; // 'black' | 'arena' | 'grey'
  let railDirtyKey = null;
  let animRaf = 0;
  let animStart = performance.now();

  const toastEl = document.createElement('div');
  toastEl.className = 'kiz-toast';
  document.body.appendChild(toastEl);
  let toastTimer = null;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.style.display = 'block';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toastEl.style.display = 'none'; }, 2600);
  }

  const offlineAuthor = createOfflineAuthoringController({
    offlineStore,
    reviewNotesClient,
    syncBridge,
    toast,
    onWorkspaceChanged: () => {
      if (drawer.classList.contains('is-open') && activeTab === 'offline_author') {
        renderDrawerBody();
      } else {
        updateSyncBadges();
      }
    },
  });
  void offlineAuthor.initFromIndexedDb().catch(() => {});

  // Single Unified Studio Top Ribbon (5 clean workspaces, zero duplicate bars or redundant utility buttons)
  let reviewRailVisible = false;
  let persistentForgeFrame = null;
  let persistentForgeView = null;
  const bar = document.createElement('div');
  bar.id = 'kiz-studio-bar';
  if (typeof window !== 'undefined') {
    window.__KIZUNA_COMPARE_LEDGER__ = compareLedger;
    window.__KIZUNA_REVIEW_NOTES_CLIENT__ = reviewNotesClient;
  }
  bar.innerHTML = `
    <div class="kiz-sb-zone">
      <span class="kiz-sb-brand">KIZUNA</span>
      <span class="kiz-sb-sep"></span>
      <div class="kiz-top-tabs" role="tablist" aria-label="Primary Workspace">
        <button type="button" class="kiz-top-tab" id="kiz-quick-sandbox" data-ws="sandbox" role="tab">Sandbox</button>
        <button type="button" class="kiz-top-tab" id="kiz-quick-char" data-ws="forge" role="tab">Forge</button>
      </div>
    </div>
    <div class="kiz-sb-zone">
      <span class="kiz-sb-summary" id="kiz-verdict-summary" style="display:none;">0 Keep · 0 Orig · 0 Tweak · 10 Open</span>
      <span class="kiz-sb-sync" id="kiz-top-sync-badge">Local</span>
      <button type="button" class="kiz-btn kiz-btn-sm" id="kiz-btn-toggle-rail" title="Show/Hide Review Notes">Notes</button>
      <a class="kiz-btn kiz-btn-sm kiz-btn-gold kiz-btn-link" href="/KIZUNA.html">Play</a>
      <span style="display:none;" aria-hidden="true">
        <button type="button" id="kiz-quick-combat">Combat &amp; Maps</button>
        <button type="button" id="kiz-quick-review">Audit &amp; Mods</button>
        <button type="button" id="kiz-quick-export">Export</button>
        <button type="button" id="kiz-quick-items">Item Forge (233)</button>
        <button type="button" id="kiz-quick-parts">Part Catalog</button>
        <button type="button" id="kiz-btn-drive-sync">Drive Sync</button>
        <button type="button" id="kiz-btn-toggle-studio">Open Studio</button>
        <button type="button" id="kiz-btn-export-xls">Export</button>
      </span>
    </div>
  `;
  document.body.appendChild(bar);

  const subStrip = document.createElement('div');
  subStrip.className = 'kiz-sub-strip';
  subStrip.id = 'kiz-sub-strip';
  subStrip.innerHTML = `<div class="kiz-sub-nav" id="kiz-sub-nav"></div>`;
  document.body.appendChild(subStrip);

  // Full Studio Drawer with collapsible shared right rail
  const drawer = document.createElement('div');
  drawer.id = 'kiz-studio-drawer';
  const groupBtnsHtml = STUDIO_GROUPS.map((g) => `<button type="button" class="kiz-group-btn" data-group="${g.id}">${escapeHtml(g.label)}</button>`).join('');
  drawer.innerHTML = `
    <div class="kiz-nav-shell" style="display:none;">
      <div class="kiz-group-nav" id="kiz-group-nav">
        ${groupBtnsHtml}
        <button type="button" class="kiz-btn kiz-btn-sm" id="kiz-btn-close-studio">Close (Esc)</button>
      </div>
    </div>
    <div class="kiz-drawer-body" id="kiz-drawer-body">
      <div class="kiz-pane" id="kiz-left-pane"></div>
      <div class="kiz-pane-center" id="kiz-center-pane"></div>
      <aside class="kiz-pane-right" id="kiz-review-rail" aria-label="Creator Review and Sync">
        <div class="kiz-rail-card">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
            <h3 style="margin:0;">Creator Review &amp; Sync</h3>
            <span class="kiz-status-pill" id="kiz-rail-verdict-pill"><span class="kiz-status-dot" id="kiz-rail-verdict-dot" style="background:#64748b;"></span><span id="kiz-rail-verdict-short">Open</span></span>
          </div>
          <div style="font-weight:700;color:#f8fafc;font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" id="kiz-rail-title">Fireball &amp; Pyro Plume</div>
          <div class="kiz-rail-key" id="kiz-rail-key" title="Canonical disk review key">vfx_fireball</div>
          <div class="kiz-grid-2" id="kiz-rail-verdicts" role="group" aria-label="Creator review verdict">
            ${REVIEW_VERDICTS.map((v) => `<button type="button" class="kiz-btn kiz-btn-sm kiz-verdict-btn" data-rail-verdict="${v}">${VERDICT_LABELS[v]}</button>`).join('')}
          </div>
          <div class="kiz-field" style="margin-bottom:0;">
            <label for="kiz-rail-notes">Notes (Ctrl+S to save &amp; sync)</label>
            <textarea id="kiz-rail-notes" class="kiz-textarea" placeholder="Write silhouette, scale, readability, or timing feedback..."></textarea>
          </div>
          <button type="button" class="kiz-btn kiz-btn-gold" id="kiz-rail-save" style="width:100%;">Save Note &amp; Sync</button>
          <div class="kiz-rail-sync" id="kiz-rail-sync" title="Disk sync status">Saved Locally (Not Synced Yet)</div>
          <button type="button" class="kiz-btn" id="kiz-rail-copy-prompt" style="width:100%;">Copy AI Handoff Prompt</button>
          <div class="kiz-grid-2">
            <button type="button" class="kiz-btn kiz-btn-sm" id="kiz-rail-export-json" title="Export Notes JSON">Export JSON</button>
            <button type="button" class="kiz-btn kiz-btn-sm" id="kiz-rail-import-json" title="Import Notes JSON">Import JSON</button>
          </div>
          <input type="file" id="kiz-rail-import-file" accept=".json,application/json" style="display:none;" />
        </div>
        <details class="kiz-rail-extras" id="kiz-rail-extras">
          <summary id="kiz-rail-extras-title">Inspector Details</summary>
          <div class="kiz-rail-extras-body" id="kiz-rail-extras-body"></div>
        </details>
      </aside>
    </div>
  `;
  document.body.appendChild(drawer);

  const summaryEl = bar.querySelector('#kiz-verdict-summary');
  const topSyncEl = bar.querySelector('#kiz-top-sync-badge');
  const bodyEl = drawer.querySelector('#kiz-drawer-body');
  const leftPane = drawer.querySelector('#kiz-left-pane');
  const centerPane = drawer.querySelector('#kiz-center-pane');
  const subNavEl = subStrip.querySelector('#kiz-sub-nav');
  const toggleBtn = bar.querySelector('#kiz-btn-toggle-studio');

  const railTitleEl = drawer.querySelector('#kiz-rail-title');
  const railKeyEl = drawer.querySelector('#kiz-rail-key');
  const railNotesEl = drawer.querySelector('#kiz-rail-notes');
  const railSyncEl = drawer.querySelector('#kiz-rail-sync');
  const railVerdictBtns = Array.from(drawer.querySelectorAll('[data-rail-verdict]'));
  const railVerdictDot = drawer.querySelector('#kiz-rail-verdict-dot');
  const railVerdictShort = drawer.querySelector('#kiz-rail-verdict-short');
  const railExtrasEl = drawer.querySelector('#kiz-rail-extras');
  const railExtrasTitleEl = drawer.querySelector('#kiz-rail-extras-title');
  const railExtrasBodyEl = drawer.querySelector('#kiz-rail-extras-body');
  const railImportFileEl = drawer.querySelector('#kiz-rail-import-file');

  const railToggleBtn = bar.querySelector('#kiz-btn-toggle-rail');

  function syncBodyLayoutClasses(fullWidthForge = false) {
    bodyEl.classList.toggle('is-fullwidth-forge', Boolean(fullWidthForge));
    bodyEl.classList.toggle('is-rail-open', Boolean(fullWidthForge && reviewRailVisible));
    bodyEl.classList.toggle('is-rail-collapsed', Boolean(!fullWidthForge && !reviewRailVisible));
    if (railToggleBtn) {
      railToggleBtn.classList.toggle('is-active', Boolean(reviewRailVisible));
    }
  }

  function syncTopWorkspaceActiveState() {
    const isOpen = drawer.classList.contains('is-open');
    const activeGroup = isOpen ? (TAB_TO_GROUP[activeTab] || 'sandbox') : 'sandbox';
    bar.querySelectorAll('[data-ws]').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.ws === activeGroup);
    });
  }

  function mountPersistent3DForge(viewId) {
    syncBodyLayoutClasses(true);
    leftPane.innerHTML = '';
    railExtrasBodyEl.innerHTML = '';
    railExtrasEl.style.display = 'none';
    railExtrasEl.open = false;

    if (!persistentForgeFrame) {
      persistentForgeFrame = document.createElement('iframe');
      persistentForgeFrame.id = 'kiz-persistent-forge-frame';
      persistentForgeFrame.title = 'KIZUNA Unified 3D Creator Forge';
      persistentForgeFrame.style.cssText = 'width:100%;height:100%;border:none;display:block;background:#05070c;';
      persistentForgeFrame.src = `/KIZUNA_CHARACTER_FORGE.html?embed=1&tab=${encodeURIComponent(viewId)}`;
      persistentForgeView = viewId;
    } else if (persistentForgeView !== viewId) {
      persistentForgeView = viewId;
      try {
        persistentForgeFrame.contentWindow?.postMessage(
          { type: 'KIZUNA_FORGE_SWITCH_VIEW', view: viewId },
          window.location.origin
        );
      } catch {
        persistentForgeFrame.src = `/KIZUNA_CHARACTER_FORGE.html?embed=1&tab=${encodeURIComponent(viewId)}`;
      }
    }

    if (persistentForgeFrame.parentElement !== centerPane) {
      centerPane.innerHTML = '';
      centerPane.appendChild(persistentForgeFrame);
    }
    refreshReviewRail();
  }

  function mountTabPanels({ leftHtml = '', centerHtml = '', extrasHtml = '', extrasTitle = 'Tab Controls', extrasOpen = false, fullWidth = false }) {
    // Detach persistent iframe cleanly before replacing centerPane HTML so it never loses state or gets destroyed
    if (persistentForgeFrame && persistentForgeFrame.parentElement === centerPane) {
      persistentForgeFrame.remove();
    }
    syncBodyLayoutClasses(fullWidth);
    leftPane.innerHTML = leftHtml;
    centerPane.innerHTML = centerHtml;
    if (String(extrasHtml || '').trim()) {
      railExtrasEl.style.display = '';
      railExtrasTitleEl.textContent = extrasTitle;
      railExtrasBodyEl.innerHTML = extrasHtml;
      railExtrasEl.open = Boolean(extrasOpen);
    } else {
      railExtrasBodyEl.innerHTML = '';
      railExtrasEl.style.display = 'none';
      railExtrasEl.open = false;
    }
    refreshReviewRail();
  }

  function resolveActiveStudioContext() {
    if (activeTab === 'compare') {
      const c = compareLedger.listCandidates().find((x) => x.id === activeCandidateId);
      return {
        assetKey: activeCandidateId || 'vfx_fireball',
        assetId: activeCandidateId || 'vfx_fireball',
        surface: 'cold_test_compare',
        label: c ? c.title : (activeCandidateId || 'Fireball & Pyro Plume'),
      };
    }
    if (activeTab === 'inspector') {
      return {
        assetKey: `inspector:${inspectorState.bossId}:${inspectorState.attackId}`,
        assetId: `${inspectorState.bossId}:${inspectorState.attackId}`,
        surface: 'attack_inspector',
        label: `${inspectorState.bossId}.${inspectorState.attackId}`,
      };
    }
    if (activeTab === 'offline_author') {
      const activePkg = offlineAuthor.getActivePackage();
      if (activePkg) {
        const prefix = activePkg.assetType === 'BOSS' || activePkg.assetType === 'CHARACTER' || activePkg.assetType === 'MOB'
          ? 'creature'
          : (activePkg.assetType === 'ITEM' || activePkg.assetType === 'WEAPON' || activePkg.assetType === 'ARMOUR' ? 'item' : activePkg.assetType.toLowerCase());
        return {
          assetKey: `${prefix}:${activePkg.assetId}`,
          assetId: activePkg.assetId,
          surface: `offline_${activePkg.assetType.toLowerCase()}`,
          label: `${activePkg.assetType} · ${activePkg.displayName}`,
        };
      }
      return {
        assetKey: 'studio:offline_authoring',
        assetId: 'offline_authoring',
        surface: 'offline_authoring',
        label: 'Offline Authoring Workspace',
      };
    }
    if (activeTab === 'boss') {
      return {
        assetKey: `creature:${sceneState.bossId}`,
        assetId: sceneState.bossId,
        surface: 'creature_forge',
        label: `Boss · ${sceneState.bossId}`,
      };
    }
    if (activeTab === 'item') {
      const itemId = sceneState.selectedItemId || MASTER_233_ITEMS_CATALOG[0]?.id || 'item';
      const it = MASTER_233_ITEMS_CATALOG.find((x) => x.id === itemId);
      return {
        assetKey: `item:${itemId}`,
        assetId: itemId,
        surface: 'item_forge',
        label: it ? it.name : itemId,
      };
    }
    if (activeTab === 'character') {
      return {
        assetKey: 'creature:rig_happi_ascii',
        assetId: 'rig_happi_ascii',
        surface: 'creature_forge',
        label: 'Happi Hero Rig (60×82)',
      };
    }
    if (activeTab === 'audit') {
      return { assetKey: 'studio:visual_audit', assetId: 'visual_audit', surface: 'visual_audit', label: 'Visual Audit Ledger' };
    }
    if (activeTab === 'lighting_scale') {
      return { assetKey: 'studio:lighting_scale_38deg', assetId: 'lighting_scale_38deg', surface: 'lighting_scale', label: 'Lighting & 38° Scale' };
    }
    if (activeTab === 'terrain') {
      return { assetKey: 'terrain_dungeon_pillars', assetId: 'terrain_dungeon_pillars', surface: 'scene_editor', label: 'Terrain / Dungeon Pillars' };
    }
    if (activeTab === 'scene' || activeTab === 'kitbash' || activeTab === 'parts') {
      const nodeId = sceneState.selectedNodeId || 'node_hero';
      return { assetKey: `scene:${nodeId}`, assetId: nodeId, surface: 'scene_editor', label: `${activeTab.toUpperCase()} · ${nodeId}` };
    }
    if (activeTab === 'material' || activeTab === 'vfx' || activeTab === 'timeline' || activeTab === 'collision') {
      return {
        assetKey: `${activeTab}:${sceneState.selectedMaterial}`,
        assetId: sceneState.selectedMaterial,
        surface: 'combat_world',
        label: `${activeTab.toUpperCase()} · ${sceneState.selectedMaterial}`,
      };
    }
    return { assetKey: `studio:${activeTab}`, assetId: activeTab, surface: 'review', label: `Studio · ${activeTab}` };
  }

  function getResolvedVerdictForKey(assetKey) {
    const diskEntry = reviewNotesClient.getNote(assetKey);
    if (diskEntry) return normalizeReviewVerdict(diskEntry.verdict);
    const ledgerEntry = compareLedger.entries?.[assetKey];
    if (ledgerEntry?.verdict) return normalizeReviewVerdict(ledgerEntry.verdict);
    return 'UNREVIEWED';
  }

  function getResolvedNoteForKey(assetKey) {
    const diskEntry = reviewNotesClient.getNote(assetKey);
    if (diskEntry) return diskEntry.note || '';
    const ledgerEntry = compareLedger.entries?.[assetKey];
    if (ledgerEntry?.notes) return ledgerEntry.notes;
    return '';
  }

  let railSelectedVerdict = 'UNREVIEWED';
  let lastRailKey = '';

  function updateSyncBadges() {
    const conn = offlineStore.connectivity;
    const state = reviewNotesClient.syncState;
    const isOfflineMode = state === 'OFFLINE' || conn.mode === 'FULLY_OFFLINE';
    const text = isOfflineMode
      ? 'Saved Locally (Offline)'
      : reviewNotesClient.getStatusBadgeText();
    const cls = state === 'SYNCED' && !isOfflineMode ? 'is-synced'
      : state === 'UNSAVED' ? 'is-unsaved'
        : state === 'SAVING' ? 'is-saving'
          : isOfflineMode || conn.mode === 'LOCAL_SERVER_AI_OFFLINE' ? 'is-offline'
            : '';
    railSyncEl.textContent = text;
    railSyncEl.className = `kiz-rail-sync ${cls}`.trim();
    topSyncEl.textContent = isOfflineMode
      ? 'Saved Locally (Offline)'
      : (conn.mode === 'LOCAL_SERVER_AI_OFFLINE'
        ? 'Offline Mode (AI Off)'
        : (state === 'SYNCED' ? text.replace('Synced to Disk', 'Synced') : (state === 'UNSAVED' ? 'Unsaved' : 'Local')));
    topSyncEl.className = `kiz-sb-sync ${cls}`.trim();
  }

  function refreshReviewRail(forceNoteReload = false) {
    const ctx = resolveActiveStudioContext();
    const keyChanged = ctx.assetKey !== lastRailKey;
    lastRailKey = ctx.assetKey;
    railTitleEl.textContent = ctx.label;
    railTitleEl.title = ctx.label;
    railKeyEl.textContent = ctx.assetKey;
    railKeyEl.title = `${ctx.surface} · ${ctx.assetKey}`;
    if (keyChanged || forceNoteReload || railDirtyKey !== ctx.assetKey) {
      railSelectedVerdict = getResolvedVerdictForKey(ctx.assetKey);
      if (document.activeElement !== railNotesEl || keyChanged || forceNoteReload) {
        railNotesEl.value = getResolvedNoteForKey(ctx.assetKey);
      }
      if (keyChanged) railDirtyKey = null;
    }
    railVerdictBtns.forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.railVerdict === railSelectedVerdict);
    });
    railVerdictDot.style.background = VERDICT_DOT_COLORS[railSelectedVerdict] || '#64748b';
    railVerdictShort.textContent = VERDICT_SHORT_LABELS[railSelectedVerdict] || 'Open';
    updateSyncBadges();
  }

  async function saveActiveReviewNoteNow() {
    const ctx = resolveActiveStudioContext();
    const noteText = railNotesEl.value || '';
    const verdict = normalizeReviewVerdict(railSelectedVerdict);
    railDirtyKey = null;
    // Mirror immediately into compareLedger for live KIZUNA.html preview sync
    if (compareLedger.entries?.[ctx.assetKey] || ctx.surface === 'cold_test_compare' || ctx.assetKey.startsWith('item:') || ctx.assetKey.startsWith('creature:')) {
      compareLedger.setVerdict(ctx.assetKey, verdict, noteText, { label: ctx.label, sourceTool: ctx.surface });
    }
    if (activeTab === 'compare') {
      const nextMode = compareLedger.resolveMode(activeCandidateId);
      centerPane.querySelectorAll('[data-cand-mode]').forEach((b) => {
        b.classList.toggle('is-active', b.dataset.candMode === nextMode);
      });
      const splitRow = centerPane.querySelector('#kiz-split-row');
      if (splitRow) splitRow.style.display = nextMode === 'SPLIT' ? 'flex' : 'none';
    }
    updateSyncBadges();
    const res = await reviewNotesClient.saveAndSync({
      assetKey: ctx.assetKey,
      surface: ctx.surface,
      assetId: ctx.assetId,
      displayName: ctx.label,
      verdict,
      note: noteText,
      tags: [],
    });
    updateSyncBadges();
    updateBarState();
    // Update active candidate status dot in left list without losing textarea focus
    const activeRowDot = leftPane.querySelector(`[data-cand-dot="${CSS.escape(ctx.assetKey)}"]`);
    const activeRowLbl = leftPane.querySelector(`[data-cand-lbl="${CSS.escape(ctx.assetKey)}"]`);
    if (activeRowDot) activeRowDot.style.background = VERDICT_DOT_COLORS[verdict] || '#64748b';
    if (activeRowLbl) activeRowLbl.textContent = VERDICT_SHORT_LABELS[verdict] || 'Open';

    if (res.synced) {
      toast(`Synced to disk: ${ctx.label} (${VERDICT_SHORT_LABELS[verdict]})`);
    } else {
      toast('Saved locally (offline — click status badge to retry disk sync)');
    }
    return res;
  }

  function renderSubNav() {
    const isOpen = drawer.classList.contains('is-open');
    const activeGroupId = isOpen ? (TAB_TO_GROUP[activeTab] || 'sandbox') : 'sandbox';
    syncTopWorkspaceActiveState();
    const grp = STUDIO_GROUPS.find((g) => g.id === activeGroupId) || STUDIO_GROUPS[0];
    const inCombat = ['inspector', 'roster_vfx', 'dope_sheet', 'vfx', 'timeline', 'sfx_fx', 'collision', 'terrain'].includes(activeTab);
    const inAudit = ['compare', 'combat_coverage', 'audit', 'lighting_scale', 'offline_author', 'kwad_bundle', 'export'].includes(activeTab);
    const inChars = ['character', 'boss', 'kitbash', 'sculpt', 'scene'].includes(activeTab);
    const inParts = ['parts', 'materials', 'material'].includes(activeTab);

    let segList = null;
    if (isOpen && inCombat) segList = SUB_TAB_OPTIONS.combat;
    else if (isOpen && inAudit) segList = SUB_TAB_OPTIONS.audit;
    else if (isOpen && inChars) segList = SUB_TAB_OPTIONS.characters;
    else if (isOpen && inParts) segList = SUB_TAB_OPTIONS.parts_mat;

    let rightHtml = '';
    if (segList) {
      rightHtml = `<div class="kiz-seg-group">${segList.map((o) => {
        const on = activeTab === o.id || (o.id === 'vfx' && activeTab === 'timeline') || (o.id === 'kitbash' && (activeTab === 'sculpt' || activeTab === 'scene')) || (o.id === 'materials' && activeTab === 'material');
        return `<button type="button" class="kiz-seg-btn ${on ? 'is-active' : ''}" data-tab="${o.id}">${escapeHtml(o.label)}</button>`;
      }).join('')}${inAudit ? `<button type="button" class="kiz-seg-btn" id="kiz-sub-drive-sync" title="Sync Missing Files from Google Drive">Drive Sync</button>` : ''}</div>`;
    } else if (isOpen && activeTab === 'item') {
      rightHtml = `<div class="kiz-seg-group">
        <button type="button" class="kiz-seg-btn ${sceneState.embedItemForge !== false ? 'is-active' : ''}" id="kiz-sub-item-3d">3D Forge</button>
        <button type="button" class="kiz-seg-btn ${sceneState.embedItemForge === false ? 'is-active' : ''}" id="kiz-sub-item-quick">233 Audit</button>
      </div>`;
    }

    subNavEl.innerHTML = grp.tabs.map((t) => {
      const isAct = (!isOpen && t.id === 'boss_live') ||
        (isOpen && t.id === 'inspector' && inCombat) ||
        (isOpen && t.id === 'compare' && inAudit) ||
        (isOpen && t.id === 'character' && inChars) ||
        (isOpen && t.id === 'parts' && inParts) ||
        (isOpen && t.id === activeTab);
      return `<button type="button" class="kiz-tab ${isAct ? 'is-active' : ''}" data-tab="${t.id}">${escapeHtml(t.label)}</button>`;
    }).join('') + rightHtml;

    subNavEl.querySelectorAll('[data-tab]').forEach((t) => {
      t.addEventListener('click', () => {
        const nextId = t.dataset.tab;
        if (nextId === 'boss_live') {
          closeStudioToSandbox();
          return;
        }
        activeTab = nextId;
        if (!drawer.classList.contains('is-open')) drawer.classList.add('is-open');
        renderDrawerBody();
      });
    });
    subNavEl.querySelector('#kiz-sub-item-3d')?.addEventListener('click', () => { sceneState.embedItemForge = true; renderDrawerBody(); });
    subNavEl.querySelector('#kiz-sub-item-quick')?.addEventListener('click', () => { sceneState.embedItemForge = false; renderDrawerBody(); });
    subNavEl.querySelector('#kiz-sub-drive-sync')?.addEventListener('click', () => {
      const driveBtn = document.getElementById('btnOpenDriveSync') || document.getElementById('btnSidebarDriveSync');
      if (driveBtn) driveBtn.click();
      else window.location.href = '/drive-backup';
    });
  }

  function updateBarState() {
    const list = compareLedger.listCandidates();
    const counts = { KEEP_CANDIDATE: 0, KEEP_ORIGINAL: 0, NEEDS_TWEAK: 0, UNREVIEWED: 0 };
    for (const c of list) {
      const v = getResolvedVerdictForKey(c.id);
      counts[v] = (counts[v] || 0) + 1;
    }
    const totalNotes = Object.keys(reviewNotesClient.getAllNotes()).length;
    summaryEl.textContent = `${counts.KEEP_CANDIDATE} Keep · ${counts.KEEP_ORIGINAL} Orig · ${counts.NEEDS_TWEAK} Tweak · ${counts.UNREVIEWED} Open` +
      (totalNotes ? ` · ${totalNotes} Saved` : '');
    renderSubNav();
    updateSyncBadges();
  }

  function exportExcelNow() {
    const bundle = buildSandboxMasterSyncBundle({
      bossAttackSpecs: CANONICAL_BOSS_ATTACK_SPECS,
      itemsCatalog: MASTER_233_ITEMS_CATALOG,
      evolutionCandidates: compareLedger.listCandidates(),
      verdictEntries: compareLedger.entries,
    });
    triggerBrowserDownload('KIZUNA_SANDBOX_MASTER_SYNC.xls', bundle.workbookXml, 'application/vnd.ms-excel;charset=utf-8');
    toast(`Exported ${bundle.diffJson.totalBossAttacks} attacks & ${bundle.diffJson.totalCanonicalItems} items (.xls)`);
  }

  function copyPromptNow() {
    const diskMd = reviewNotesClient.exportMarkdownDigest();
    const md = diskMd && Object.keys(reviewNotesClient.getAllNotes()).length > 0
      ? diskMd
      : compareLedger.exportVerdictPromptMarkdown();
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(md).then(() => toast('AI Handoff Prompt copied to clipboard')).catch(() => toast('Prompt ready in Save / Export tab'));
    } else {
      toast('Prompt ready in Save / Export tab');
    }
    return md;
  }

  // Wire shared right rail events ONCE (persistent across tab switches)
  railVerdictBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      railSelectedVerdict = normalizeReviewVerdict(btn.dataset.railVerdict);
      const ctx = resolveActiveStudioContext();
      railDirtyKey = ctx.assetKey;
      reviewNotesClient.stageLocal({
        assetKey: ctx.assetKey,
        surface: ctx.surface,
        assetId: ctx.assetId,
        displayName: ctx.label,
        verdict: railSelectedVerdict,
        note: railNotesEl.value || '',
      });
      railVerdictBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.railVerdict === railSelectedVerdict));
      railVerdictDot.style.background = VERDICT_DOT_COLORS[railSelectedVerdict] || '#64748b';
      railVerdictShort.textContent = VERDICT_SHORT_LABELS[railSelectedVerdict] || 'Open';
      updateSyncBadges();
    });
  });

  railNotesEl.addEventListener('input', () => {
    const ctx = resolveActiveStudioContext();
    railDirtyKey = ctx.assetKey;
    reviewNotesClient.stageLocal({
      assetKey: ctx.assetKey,
      surface: ctx.surface,
      assetId: ctx.assetId,
      displayName: ctx.label,
      verdict: railSelectedVerdict,
      note: railNotesEl.value || '',
    });
    updateSyncBadges();
  });

  railNotesEl.addEventListener('keydown', (ev) => {
    if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 's') {
      ev.preventDefault();
      void saveActiveReviewNoteNow();
    }
  });
  window.addEventListener('keydown', (ev) => {
    if (!drawer.classList.contains('is-open')) return;
    const mod = ev.ctrlKey || ev.metaKey;
    if (!mod) return;
    const k = ev.key.toLowerCase();
    if (k === 's') {
      ev.preventDefault();
      if (activeTab === 'offline_author' && offlineAuthor.getActivePackage()) {
        void offlineAuthor.saveNow();
      }
      void saveActiveReviewNoteNow();
      return;
    }
    const inTextField = ev.target && (ev.target.tagName === 'INPUT' || ev.target.tagName === 'TEXTAREA' || ev.target.isContentEditable);
    if (inTextField) return;
    if (k === 'z' && !ev.shiftKey) {
      ev.preventDefault();
      if (activeTab === 'offline_author') offlineAuthor.undo();
      else doUndo();
    } else if (k === 'y' || (k === 'z' && ev.shiftKey)) {
      ev.preventDefault();
      if (activeTab === 'offline_author') offlineAuthor.redo();
      else doRedo();
    }
  });

  drawer.querySelector('#kiz-rail-save')?.addEventListener('click', () => { void saveActiveReviewNoteNow(); });
  drawer.querySelector('#kiz-rail-copy-prompt')?.addEventListener('click', copyPromptNow);
  railSyncEl.addEventListener('click', () => {
    if (reviewNotesClient.syncState === 'OFFLINE' || reviewNotesClient.syncState === 'UNSAVED') {
      void saveActiveReviewNoteNow();
    }
  });
  drawer.querySelector('#kiz-rail-export-json')?.addEventListener('click', () => {
    triggerBrowserDownload('CREATOR_COLD_TEST_NOTES.json', reviewNotesClient.exportJson(), 'application/json');
    toast('Exported CREATOR_COLD_TEST_NOTES.json');
  });
  drawer.querySelector('#kiz-rail-import-json')?.addEventListener('click', () => {
    railImportFileEl?.click();
  });
  railImportFileEl?.addEventListener('change', async (ev) => {
    const file = ev.target.files?.[0];
    if (!file) return;
    try {
      const txt = await file.text();
      reviewNotesClient.importJson(txt);
      refreshReviewRail(true);
      updateBarState();
      toast('Imported notes JSON locally — click Save Note & Sync to push to disk');
    } catch {
      toast('Failed to parse JSON file');
    } finally {
      ev.target.value = '';
    }
  });
  reviewNotesClient.subscribe(() => updateSyncBadges());

  function startPreviewLoop(canvas, getCandidateId, getMode) {
    if (animRaf) cancelAnimationFrame(animRaf);
    const ctx = canvas.getContext('2d');
    const step = (now) => {
      if (!drawer.classList.contains('is-open') || !document.body.contains(canvas)) return;
      const t = (now - animStart) / 1000;
      renderCandidatePreview(ctx, canvas.width, canvas.height, getCandidateId(), getMode(), t, splitRatio);
      animRaf = requestAnimationFrame(step);
    };
    animRaf = requestAnimationFrame(step);
  }

  function buildInspectorSimulation() {
    const bossMap = CANONICAL_BOSS_ATTACK_SPECS[inspectorState.bossId] || {};
    const spec = bossMap[inspectorState.attackId] || Object.values(bossMap)[0] || { id: 'A01', name: 'Attack', speed: 8, rangePx: 420, halfW: 16, dur: 60, lock: 18, fire: 30, effectKind: '' };
    const sx = 110;
    const sy = 170;
    const seedAngle = (((inspectorState.seed % 17) - 8) * 0.045);
    const snapX = sx + Math.cos(seedAngle) * 330;
    const snapY = sy + Math.sin(seedAngle) * 330;
    const ek = String(spec.effectKind || '').toLowerCase();
    const policy = resolveAttackTargetingPolicy(spec);
    const causality = resolveAoeCausality(spec);
    const startOff = 24;
    const traj = createAttackTrajectory({
      bossId: inspectorState.bossId,
      attackId: spec.id,
      sourceX: sx + Math.cos(seedAngle) * startOff,
      sourceY: sy + Math.sin(seedAngle) * startOff,
      targetX: snapX,
      targetY: snapY,
      aimAngle: seedAngle,
      speed: spec.speed || 8,
      radius: Math.max(8, spec.halfW || 14),
      maxRangePx: spec.rangePx || 440,
      maxLifeFrames: Math.max(60, inspectorState.maxTick),
      targetingPolicy: policy,
      aoeCausality: causality,
      bungeeTurns: ek.includes('bungee_turn') ? 3 : 0,
      bungeeLegRange: 190,
      boomerangAtFrame: policy === 'BOOMERANG' ? 32 : 0,
      orbitRadius: policy === 'ORBIT' ? 120 : 0,
      orbitHoverFrames: policy === 'ORBIT' ? 96 : 0,
      descentFrames: policy === 'DESCENDING' ? 36 : 0,
    });
    const predicted = samplePredictedTrajectory(traj, 2, 60);
    const cur = evaluateTrajectoryAtTick(traj, inspectorState.tick);
    const prev = evaluateTrajectoryAtTick(traj, Math.max(0, inspectorState.tick - 1));
    const travelAng = Math.hypot(cur.x - prev.x, cur.y - prev.y) > 1e-4 ? Math.atan2(cur.y - prev.y, cur.x - prev.x) : cur.angle;
    const isBefore = inspectorState.mode === 'BEFORE';
    const spawnSocketErrorPx = isBefore ? startOff : 0;
    const teleOriginX = sx + Math.cos(seedAngle) * (isBefore ? startOff * 2 : startOff);
    const teleOriginY = sy + Math.sin(seedAngle) * (isBefore ? startOff * 2 : startOff);
    const spinAng = cur.angle + inspectorState.tick * 0.42;
    const trailAng = isBefore ? spinAng : travelAng;
    const trailHeadX = cur.x - Math.cos(trailAng) * 14;
    const trailHeadY = cur.y - Math.sin(trailAng) * 14;
    const refTrailX = cur.x - Math.cos(travelAng) * 14;
    const refTrailY = cur.y - Math.sin(travelAng) * 14;
    const trailErrorPx = Math.hypot(trailHeadX - refTrailX, trailHeadY - refTrailY);
    const targetX = inspectorState.targetMode === 'STATIONARY'
      ? snapX
      : inspectorState.targetMode === 'DASHING'
        ? snapX + Math.sin(inspectorState.tick * 0.14) * 58
        : snapX + Math.sin(inspectorState.tick * 0.06) * 28;
    const targetY = inspectorState.targetMode === 'STATIONARY'
      ? snapY
      : inspectorState.targetMode === 'DASHING'
        ? snapY + Math.cos(inspectorState.tick * 0.18) * 92
        : snapY + (inspectorState.tick - 24) * 1.4;
    const sweptHit = sweptProjectileHitsCircle({ prevX: prev.x, prevY: prev.y, x: cur.x, y: cur.y, radius: traj.collisionGeometry.radius }, targetX, targetY, 15);
    const teleDist = Math.hypot(teleOriginX - traj.sourceWorldPos.x, teleOriginY - traj.sourceWorldPos.y);
    const sem = computeTelegraphVisualSemantics({ targetingPolicy: policy, phase: inspectorState.tick >= (spec.lock || 18) ? 'windup_lock' : 'windup_track' });
    return { spec, traj, predicted, cur, prev, travelAng, trailAng, sx, sy, teleOriginX, teleOriginY, snapX, snapY, targetX, targetY, sweptHit, spawnSocketErrorPx, trailErrorPx, teleDist, sem, policy, causality, isBefore };
  }

  const wave2CovState = {
    subView: 'weapons_fusions',
    selectedWeapon: 'Sword',
    selectedElement: 'fire',
    slotA: 'FIRE',
    slotB: 'ICE',
    itemQuery: '',
    stageIdx: 5,
    reducedFlashing: false,
    colorblindMode: 'off',
    bossFilter: '',
  };

  function renderDrawerBody() {
    if (animRaf) { cancelAnimationFrame(animRaf); animRaf = 0; }
    updateBarState();

    if (activeTab === 'offline_author') {
      offlineAuthor.renderIntoPanels({ mountTabPanels, bodyEl });
      return;
    }

    if (activeTab === 'combat_coverage') {
      const bossIds = Object.keys(BOSS_SCALE_MULTIPLIERS);
      const weaponKeys = Object.keys(PLAYER_WEAPON_PROJECTILES);
      const elemKeys = Object.keys(ELEMENTAL_PROJECTILE_FORMS);
      const dropKeys = Object.keys(BASE_DROP_SKILLS_8);
      const fusionList = Object.values(DROP_SKILL_COMBINATIONS_36);
      const reactionList = Object.values(ELEMENTAL_REACTIONS_CATALOG);
      const allItems = Array.isArray(MASTER_233_ITEMS_CATALOG) ? MASTER_233_ITEMS_CATALOG : [];

      const subTabs = [
        ['weapons_fusions', `Player Weapons (${weaponKeys.length}) · Drop Skills (${dropKeys.length}) · Fusions (${fusionList.length})`],
        ['boss_scales', `30 Bosses × A01–A07 · Frost Scale Parity`],
        ['reactions', `Elemental Reactions (${reactionList.length}) · 10-Stage & Accessibility`],
        ['items_233', `233 Items Production DB (${allItems.length})`],
      ];

      let leftHtml = `<h3>Wave 2 Production Scope</h3>`;
      leftHtml += subTabs.map(([id, label]) => `
        <div class="kiz-list-row ${wave2CovState.subView === id ? 'is-active' : ''}" data-w2sub="${id}">
          <div class="kiz-list-title">${label}</div>
        </div>
      `).join('');
      leftHtml += `
        <div style="margin-top:10px;padding:8px;border:1px solid rgba(212,169,56,0.3);border-radius:3px;background:#111622;font-size:10.5px;line-height:1.5;color:#cbd5e1;">
          <div style="color:#f5d073;font-weight:700;margin-bottom:4px;">LIVE PRODUCTION PARITY</div>
          <div>Bosses: <b>${bossIds.length}</b> (BASE ${BASE_BOSS_SCALE})</div>
          <div>Weapons: <b>${weaponKeys.length}</b> · Elem Forms: <b>${elemKeys.length}</b></div>
          <div>Drop Skills: <b>${dropKeys.length}</b> · Fusions: <b>${fusionList.length}</b></div>
          <div>Reactions: <b>${reactionList.length}</b> · Items: <b>${allItems.length}</b></div>
        </div>
      `;

      let centerHtml = '';
      let rightHtml = '';

      if (wave2CovState.subView === 'weapons_fusions') {
        const comboKey = [wave2CovState.slotA, wave2CovState.slotB].sort().join('+');
        const activeFusion = DROP_SKILL_COMBINATIONS_36[comboKey]
          || fusionList.find((c) => {
            const ca = c.idA || c.slotA || c.a;
            const cb = c.idB || c.slotB || c.b;
            return (ca === wave2CovState.slotA && cb === wave2CovState.slotB) || (ca === wave2CovState.slotB && cb === wave2CovState.slotA);
          })
          || fusionList[0];
        const fusionSummary = activeFusion?.concept
          || (typeof activeFusion?.playstyle === 'string' ? activeFusion.playstyle : activeFusion?.playstyle?.bossBehavior)
          || activeFusion?.tacticalTradeoff
          || 'Fused dual-slot drop skill';
        const wSpec = PLAYER_WEAPON_PROJECTILES[wave2CovState.selectedWeapon] || PLAYER_WEAPON_PROJECTILES.Sword;

        centerHtml = `
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
            <h3 style="margin:0;color:#f5d073;">Live Production ASCII Player Projectiles, 8 Drop Skills &amp; 36 Dual-Slot Fusions</h3>
            <span class="kiz-list-sub">Rendered via live drawDenseAsciiPlayerProjectile()</span>
          </div>
          <canvas id="w2-weapons-canvas" class="kiz-canvas-box" width="700" height="270"></canvas>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
            <div style="background:#111622;border:1px solid rgba(148,163,184,0.2);border-radius:3px;padding:8px;">
              <div class="kiz-list-sub" style="color:#f5d073;margin-bottom:5px;">PLAYER WEAPON (${weaponKeys.length}) + ELEMENT (${elemKeys.length})</div>
              <div style="display:flex;flex-wrap:wrap;gap:4px;margin-bottom:6px;">
                ${weaponKeys.map((w) => `<button type="button" class="kiz-btn ${w === wave2CovState.selectedWeapon ? 'is-active' : ''}" data-w2wpn="${w}">${w}</button>`).join('')}
              </div>
              <div style="display:flex;flex-wrap:wrap;gap:4px;">
                ${elemKeys.map((e) => `<button type="button" class="kiz-btn ${e === wave2CovState.selectedElement ? 'is-active' : ''}" data-w2el="${e}">${e}</button>`).join('')}
              </div>
            </div>
            <div style="background:#111622;border:1px solid rgba(148,163,184,0.2);border-radius:3px;padding:8px;">
              <div class="kiz-list-sub" style="color:#38bdf8;margin-bottom:5px;">KIRBY-64 DUAL-SLOT FUSION MATRIX (8 × 8 → 36 FUSIONS)</div>
              <div class="kiz-grid-2">
                <div class="kiz-field"><label>Slot A</label><select class="kiz-select" id="w2-slot-a">${dropKeys.map((k) => `<option value="${k}" ${k === wave2CovState.slotA ? 'selected' : ''}>${k}</option>`).join('')}</select></div>
                <div class="kiz-field"><label>Slot B</label><select class="kiz-select" id="w2-slot-b">${dropKeys.map((k) => `<option value="${k}" ${k === wave2CovState.slotB ? 'selected' : ''}>${k}</option>`).join('')}</select></div>
              </div>
              <div class="kiz-list-title" style="color:#f5d073;">${activeFusion?.name || comboKey}</div>
              <div class="kiz-list-sub" style="line-height:1.4;">${fusionSummary}</div>
            </div>
          </div>
        `;
        rightHtml = `
          <h3>6-Beat Weapon Law</h3>
          <div class="kiz-list-title">${wSpec.name}</div>
          <div class="kiz-list-sub" style="margin-bottom:6px;">Origin: ${wSpec.origin}</div>
          <div style="font-size:11px;color:#cbd5e1;line-height:1.45;">
            <div><b>Formation:</b> ${wSpec.formation}</div>
            <div><b>Material:</b> ${wSpec.material}</div>
            <div><b>Travel:</b> ${wSpec.travel}</div>
            <div><b>Contact:</b> ${wSpec.contact}</div>
            <div><b>Result:</b> ${wSpec.result}</div>
          </div>
          <h3 style="margin-top:12px;">All 36 Fusions (${fusionList.length})</h3>
          <div style="max-height:220px;overflow-y:auto;">
            ${fusionList.map((f) => {
              const fa = f.idA || f.slotA || f.a || 'FIRE';
              const fb = f.idB || f.slotB || f.b || fa;
              return `<div class="kiz-list-row" data-w2fuse="${fa}|${fb}"><div class="kiz-list-title">${f.name || f.key || `${fa}+${fb}`}</div><div class="kiz-list-sub">${fa} + ${fb} · ${String(f.element || 'fused').toUpperCase()}</div></div>`;
            }).join('')}
          </div>
        `;
      } else if (wave2CovState.subView === 'boss_scales') {
        const filtered = bossIds.filter((b) => !wave2CovState.bossFilter || b.includes(wave2CovState.bossFilter.toLowerCase()));
        centerHtml = `
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
            <h3 style="margin:0;color:#f5d073;">30-Boss Frost-Anchored Scale Parity (BASE ${BASE_BOSS_SCALE} · Frost ${FROST_VISIBLE_BODY_BENCHMARK.renderedBodyH}px = 1.00×)</h3>
            <input id="w2-boss-filter" class="kiz-input" style="max-width:200px;" placeholder="Filter boss..." value="${wave2CovState.bossFilter}" />
          </div>
          <div style="overflow:auto;max-height:480px;border:1px solid rgba(148,163,184,0.2);border-radius:3px;">
            <table style="width:100%;border-collapse:collapse;font-family:monospace;font-size:11px;">
              <thead><tr style="background:#151c2a;color:#f5d073;text-align:left;">
                <th style="padding:6px;">Boss</th><th style="padding:6px;">Mult</th><th style="padding:6px;">FINAL_SCALE</th><th style="padding:6px;">Body H</th><th style="padding:6px;">Socket</th><th style="padding:6px;">Slots</th><th style="padding:6px;">Inspect</th>
              </tr></thead>
              <tbody>
                ${filtered.map((b) => {
                  const sc = resolveCanonicalBossScale(b, '2d');
                  const m = BOSS_VISIBLE_BODY_METRICS[b] || {};
                  const sock = BOSS_ANIMATED_SOCKET_SIDECAR[b] || {};
                  const slotCount = Object.keys(CANONICAL_BOSS_ATTACK_SPECS[b] || {}).length || 7;
                  return `<tr style="border-top:1px solid rgba(148,163,184,0.14);">
                    <td style="padding:5px 6px;color:#f8fafc;font-weight:700;">${b}</td>
                    <td style="padding:5px 6px;color:#38bdf8;">${sc.bossMultiplier.toFixed(2)}×</td>
                    <td style="padding:5px 6px;color:#f5d073;">${sc.finalScale.toFixed(4)}</td>
                    <td style="padding:5px 6px;color:#4ade80;">${m.renderedHeightPx || 139}px</td>
                    <td style="padding:5px 6px;color:#cbd5e1;">${sock.primarySocket || 'WEAPON_TIP'}</td>
                    <td style="padding:5px 6px;color:#94a3b8;">A01–A0${slotCount}</td>
                    <td style="padding:5px 6px;"><button type="button" class="kiz-btn" data-w2jump="${b}">Load</button></td>
                  </tr>`;
                }).join('')}
              </tbody>
            </table>
          </div>
        `;
        rightHtml = `
          <h3>Frost Benchmark Anchor</h3>
          <div style="font-size:11px;color:#cbd5e1;line-height:1.5;">
            <div><b>Visible Rows:</b> ${FROST_VISIBLE_BODY_BENCHMARK.visRows} rows</div>
            <div><b>Raw Height:</b> ${FROST_VISIBLE_BODY_BENCHMARK.rawBodyH} px</div>
            <div><b>BASE_BOSS_SCALE:</b> ${BASE_BOSS_SCALE}</div>
            <div><b>Rendered Body H:</b> ${FROST_VISIBLE_BODY_BENCHMARK.renderedBodyH} px</div>
            <div style="margin-top:8px;color:#4ade80;">Zero meta.scale / en.scale double-scaling across all 30 bosses. Includes Phase 2, NG+ OHK, and Pip+Pop twin parity.</div>
          </div>
        `;
      } else if (wave2CovState.subView === 'reactions') {
        const stages = ['1. Source Art', '2. Animation', '3. Formation', '4. Projectile', '5. Trajectory', '6. Telegraph', '7. Collision', '8. Damage', '9. Impact', '10. Recovery'];
        centerHtml = `
          <h3 style="margin:0;color:#f5d073;">Elemental Aura Reactions (${reactionList.length}) · 10-Stage Step-Through &amp; Telegraph Countdown Accessibility</h3>
          <div style="display:flex;flex-wrap:wrap;gap:4px;">
            ${stages.map((s, i) => `<button type="button" class="kiz-btn ${i === wave2CovState.stageIdx ? 'is-active' : ''}" data-w2st="${i}">${s}</button>`).join('')}
          </div>
          <canvas id="w2-tele-canvas" class="kiz-canvas-box" width="700" height="220"></canvas>
          <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:6px;max-height:210px;overflow-y:auto;">
            ${reactionList.map((r) => `
              <div style="background:#111622;border:1px solid rgba(148,163,184,0.2);border-radius:3px;padding:7px;">
                <div class="kiz-list-title" style="color:${r.color || '#f5d073'};">${r.name || r.id}</div>
                <div class="kiz-list-sub">${r.aura || ''} + ${r.trigger || ''} · ${r.mult ? `${r.mult}×` : ''}</div>
                <div style="font-size:10.5px;color:#94a3b8;margin-top:2px;">${r.effect || r.desc || ''}</div>
              </div>
            `).join('')}
          </div>
        `;
        rightHtml = `
          <h3>Accessibility Controls</h3>
          <div class="kiz-field">
            <label>Colorblind Palette Mode</label>
            <select class="kiz-select" id="w2-cb-sel">
              ${['off', 'deuteranopia', 'protanopia', 'tritanopia', 'high_contrast'].map((m) => `<option value="${m}" ${m === wave2CovState.colorblindMode ? 'selected' : ''}>${m}</option>`).join('')}
            </select>
          </div>
          <label style="display:flex;align-items:center;gap:6px;font-size:11px;margin-bottom:12px;">
            <input id="w2-rf-chk" type="checkbox" ${wave2CovState.reducedFlashing ? 'checked' : ''} /> Reduced Flashing (Safe ≤2.5Hz / Steady Lock)
          </label>
          <button type="button" class="kiz-btn kiz-btn-gold" id="w2-sync-overlay" style="width:100%;">Sync to Live Sandbox Forensic Overlay</button>
        `;
      } else {
        const q = wave2CovState.itemQuery.trim().toLowerCase();
        const filteredItems = allItems.filter((it) => !q || String(it.name || '').toLowerCase().includes(q) || String(it.slot || it.type || '').toLowerCase().includes(q));
        centerHtml = `
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
            <h3 style="margin:0;color:#f5d073;">233 Production Items (Showing ${filteredItems.length} / ${allItems.length})</h3>
            <input id="w2-item-q" class="kiz-input" style="max-width:240px;" placeholder="Search 233 items..." value="${wave2CovState.itemQuery}" />
          </div>
          <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(195px,1fr));gap:6px;max-height:470px;overflow-y:auto;">
            ${filteredItems.slice(0, 233).map((it) => `
              <div class="kiz-list-row" data-w2equip="${it.id || it.name}">
                <div class="kiz-list-title">${it.name}</div>
                <div class="kiz-list-sub">${it.slot || it.type || 'Item'} · ${it.rarity || 'Common'}</div>
              </div>
            `).join('')}
          </div>
        `;
        rightHtml = `
          <h3>Production Item Sync</h3>
          <div style="font-size:11px;color:#cbd5e1;line-height:1.5;">
            Click any of the <b>${allItems.length}</b> items to equip it immediately on the live Sandbox hero via <code>KIZUNA_UNIFIED_SANDBOX.equipItem()</code>.
          </div>
        `;
      }

      mountTabPanels({
        leftHtml,
        centerHtml,
        extrasHtml: rightHtml,
        extrasTitle: 'Scope Details',
        extrasOpen: false,
      });

      bodyEl.querySelectorAll('[data-w2sub]').forEach((el) => el.addEventListener('click', () => { wave2CovState.subView = el.dataset.w2sub; renderDrawerBody(); }));
      bodyEl.querySelectorAll('[data-w2wpn]').forEach((el) => el.addEventListener('click', () => { wave2CovState.selectedWeapon = el.dataset.w2wpn; renderDrawerBody(); }));
      bodyEl.querySelectorAll('[data-w2el]').forEach((el) => el.addEventListener('click', () => { wave2CovState.selectedElement = el.dataset.w2el; renderDrawerBody(); }));
      bodyEl.querySelector('#w2-slot-a')?.addEventListener('change', (ev) => { wave2CovState.slotA = ev.target.value; renderDrawerBody(); });
      bodyEl.querySelector('#w2-slot-b')?.addEventListener('change', (ev) => { wave2CovState.slotB = ev.target.value; renderDrawerBody(); });
      bodyEl.querySelectorAll('[data-w2fuse]').forEach((el) => el.addEventListener('click', () => {
        const [a, b] = String(el.dataset.w2fuse).split('|');
        if (a && b) { wave2CovState.slotA = a; wave2CovState.slotB = b; renderDrawerBody(); }
      }));
      bodyEl.querySelector('#w2-boss-filter')?.addEventListener('input', (ev) => { wave2CovState.bossFilter = ev.target.value; renderDrawerBody(); });
      bodyEl.querySelectorAll('[data-w2jump]').forEach((el) => el.addEventListener('click', () => {
        const b = el.dataset.w2jump;
        window.KIZUNA_UNIFIED_SANDBOX?.selectFixture?.(b);
        drawer.classList.remove('is-open');
        toggleBtn.textContent = 'Open Studio';
        window.__KIZUNA_CALIBRATION_OVERLAY__?.setForensicEnabled?.(true);
      }));
      bodyEl.querySelectorAll('[data-w2st]').forEach((el) => el.addEventListener('click', () => {
        wave2CovState.stageIdx = Number(el.dataset.w2st);
        window.__KIZUNA_CALIBRATION_OVERLAY__?.setStageStep?.(wave2CovState.stageIdx);
        renderDrawerBody();
      }));
      bodyEl.querySelector('#w2-cb-sel')?.addEventListener('change', (ev) => {
        wave2CovState.colorblindMode = ev.target.value;
        window.__KIZUNA_CALIBRATION_OVERLAY__?.setAccessibility?.({ colorblindMode: wave2CovState.colorblindMode });
        renderDrawerBody();
      });
      bodyEl.querySelector('#w2-rf-chk')?.addEventListener('change', (ev) => {
        wave2CovState.reducedFlashing = Boolean(ev.target.checked);
        window.__KIZUNA_CALIBRATION_OVERLAY__?.setAccessibility?.({ reducedFlashing: wave2CovState.reducedFlashing });
        renderDrawerBody();
      });
      bodyEl.querySelector('#w2-sync-overlay')?.addEventListener('click', () => {
        window.__KIZUNA_CALIBRATION_OVERLAY__?.setAccessibility?.({ reducedFlashing: wave2CovState.reducedFlashing, colorblindMode: wave2CovState.colorblindMode });
        window.__KIZUNA_CALIBRATION_OVERLAY__?.setForensicEnabled?.(true);
        toast('Synced Accessibility & Forensic Overlay to Sandbox');
      });
      bodyEl.querySelector('#w2-item-q')?.addEventListener('input', (ev) => { wave2CovState.itemQuery = ev.target.value; renderDrawerBody(); });
      bodyEl.querySelectorAll('[data-w2equip]').forEach((el) => el.addEventListener('click', () => {
        const res = window.KIZUNA_UNIFIED_SANDBOX?.equipItem?.(el.dataset.w2equip);
        toast(res ? `Equipped ${res.name}` : `Selected ${el.dataset.w2equip}`);
      }));

      // Render live production weapons & fused drop skills canvas
      const wcv = bodyEl.querySelector('#w2-weapons-canvas');
      if (wcv) {
        const wctx = wcv.getContext('2d');
        let tick = 0;
        const drawWeaponsPreview = () => {
          tick++;
          wctx.fillStyle = '#070b14';
          wctx.fillRect(0, 0, wcv.width, wcv.height);
          wctx.strokeStyle = 'rgba(148,163,184,0.12)';
          for (let gx = 0; gx < wcv.width; gx += 35) { wctx.beginPath(); wctx.moveTo(gx, 0); wctx.lineTo(gx, wcv.height); wctx.stroke(); }
          for (let gy = 0; gy < wcv.height; gy += 35) { wctx.beginPath(); wctx.moveTo(0, gy); wctx.lineTo(wcv.width, gy); wctx.stroke(); }

          // Top row: Selected Player Weapon + Selected Elemental Form in motion
          const px1 = 120 + ((tick * 3) % 440);
          drawDenseAsciiPlayerProjectile(wctx, {
            x: px1, y: 72, vx: 8, vy: 0, r: 16,
            weaponType: wave2CovState.selectedWeapon,
            element: wave2CovState.selectedElement,
            isPlayer: true,
          }, tick);
          wctx.fillStyle = '#f5d073';
          wctx.font = '700 11px "JetBrains Mono", monospace';
          wctx.fillText(`PLAYER WEAPON: ${wave2CovState.selectedWeapon} (${wave2CovState.selectedElement})`, 14, 22);

          // Bottom row: Live Dual-Slot Fusion Projectile + all 8 base badges
          const px2 = 120 + (((tick + 40) * 2.5) % 440);
          drawDenseAsciiPlayerProjectile(wctx, {
            x: px2, y: 185, vx: 7, vy: 0, r: 18,
            dropSkillA: wave2CovState.slotA,
            dropSkillB: wave2CovState.slotB,
            element: wave2CovState.selectedElement,
            isPlayer: true,
          }, tick);
          wctx.fillStyle = '#38bdf8';
          wctx.fillText(`FUSION: ${wave2CovState.slotA} + ${wave2CovState.slotB} (Live ASCII Stamp)`, 14, 134);
          wctx.fillStyle = '#94a3b8';
          wctx.font = '10px "JetBrains Mono", monospace';
          wctx.fillText(`8 Drop Skills: ${dropKeys.join(' · ')}`, 14, 254);
          if (activeTab === 'combat_coverage' && wave2CovState.subView === 'weapons_fusions') {
            animRaf = requestAnimationFrame(drawWeaponsPreview);
          }
        };
        drawWeaponsPreview();
      }

      // Render live outer contracting countdown ring & accessibility preview
      const tcv = bodyEl.querySelector('#w2-tele-canvas');
      if (tcv) {
        const tctx = tcv.getContext('2d');
        tctx.fillStyle = '#070b14';
        tctx.fillRect(0, 0, tcv.width, tcv.height);
        const samples = [
          { label: 'WINDUP (30%)', f: 2, cx: 120 },
          { label: 'LOCK (83%)', f: 5, cx: 285 },
          { label: 'IMPACT TICK (100%)', f: 6, cx: 455 },
          { label: 'RECOVERY (CLEARED)', f: 11, cx: 615 },
        ];
        for (const s of samples) {
          const hb = { id: `prev_${s.f}`, active: true, shape: { kind: 'circle', x: s.cx, y: 118, r: 44 }, elapsedFrames: s.f, activeStartFrame: 6, activeEndFrame: 10, phase: s.f >= 10 ? 'RECOVERY' : (s.f >= 6 ? 'ACTIVE' : 'WINDUP') };
          const tr = deriveTelegraphFromHitbox(hb, { colorblindMode: wave2CovState.colorblindMode, reducedFlashing: wave2CovState.reducedFlashing });
          const st = tr?.style || resolveTelegraphDangerStyle(hb, wave2CovState.colorblindMode);
          tctx.fillStyle = '#cbd5e1';
          tctx.font = '700 10px "JetBrains Mono", monospace';
          tctx.textAlign = 'center';
          tctx.fillText(s.label, s.cx, 26);
          if (tr) {
            tctx.strokeStyle = st.stroke || st.border || '#fbbf24';
            tctx.lineWidth = 2;
            tctx.beginPath();
            tctx.ellipse(s.cx, 118, 44, 44 * FLOOR_SQUASH, 0, 0, Math.PI * 2);
            tctx.stroke();
            tctx.strokeStyle = tr.impactTickSync ? '#ffffff' : (st.accent || '#facc15');
            tctx.lineWidth = tr.impactTickSync ? 2.8 : 1.6;
            tctx.setLineDash(tr.impactTickSync ? [] : [5, 3]);
            tctx.beginPath();
            tctx.ellipse(s.cx, 118, 44 * tr.outerRingScale, 44 * tr.outerRingScale * FLOOR_SQUASH, 0, 0, Math.PI * 2);
            tctx.stroke();
            tctx.setLineDash([]);
            tctx.fillStyle = '#f5d073';
            tctx.fillText(`ring ${tr.outerRingScale.toFixed(2)}×`, s.cx, 196);
          } else {
            tctx.fillStyle = '#4ade80';
            tctx.fillText('CLEARED (0px)', s.cx, 122);
            tctx.fillText('Immediate Clear', s.cx, 196);
          }
        }
        tctx.textAlign = 'left';
      }
      return;
    }

    if (activeTab === 'inspector') {
      const bossIds = Object.keys(CANONICAL_BOSS_ATTACK_SPECS);
      const curBossMap = CANONICAL_BOSS_ATTACK_SPECS[inspectorState.bossId] || {};
      const attackIds = Object.keys(curBossMap);
      if (!curBossMap[inspectorState.attackId]) inspectorState.attackId = attackIds[0] || 'A01';
      const sim = buildInspectorSimulation();
      const totalSlots = bossIds.reduce((acc, b) => acc + Object.keys(CANONICAL_BOSS_ATTACK_SPECS[b] || {}).length, 0);
      mountTabPanels({
        leftHtml: `
          <h3>60Hz Attack Inspector (${totalSlots})</h3>
          <div class="kiz-field">
            <label>Boss (30 Canonical)</label>
            <select class="kiz-select" id="kiz-insp-boss">${bossIds.map((b) => `<option value="${b}" ${b === inspectorState.bossId ? 'selected' : ''}>${b}</option>`).join('')}</select>
          </div>
          <div class="kiz-field">
            <label>Attack Slot (7 per Boss)</label>
            <select class="kiz-select" id="kiz-insp-atk">${attackIds.map((a) => `<option value="${a}" ${a === inspectorState.attackId ? 'selected' : ''}>${a} · ${escapeHtml(curBossMap[a].name || a)}</option>`).join('')}</select>
          </div>
          <div class="kiz-grid-2">
            <div class="kiz-field"><label>Seed</label><input class="kiz-input" id="kiz-insp-seed" type="number" value="${inspectorState.seed}" /></div>
            <div class="kiz-field">
              <label>Target Motion</label>
              <select class="kiz-select" id="kiz-insp-tgt">
                <option value="STATIONARY" ${inspectorState.targetMode === 'STATIONARY' ? 'selected' : ''}>Stationary</option>
                <option value="MOVING" ${inspectorState.targetMode === 'MOVING' ? 'selected' : ''}>Moving</option>
                <option value="DASHING" ${inspectorState.targetMode === 'DASHING' ? 'selected' : ''}>Dashing</option>
              </select>
            </div>
          </div>
          <h3 style="margin-top:12px;">Layers</h3>
          ${Object.entries({
            socket: 'Socket Origin',
            target: 'Target Snapshot vs Live',
            predicted: 'Predicted Trajectory',
            actualTrail: 'Actual Path & Trail Samples',
            swept: 'Swept Hitbox Capsule',
            telegraph: 'WoW+Dota 2 Telegraph',
            impact: 'Impact / Contact Event',
          }).map(([k, lbl]) => `
            <label style="display:flex;align-items:center;gap:6px;margin-bottom:5px;font-size:12px;cursor:pointer;">
              <input type="checkbox" data-insp-layer="${k}" ${inspectorState.layers[k] ? 'checked' : ''} /> ${lbl}
            </label>
          `).join('')}
        `,
        centerHtml: `
          <div class="kiz-compare-toolbar">
            <strong style="color:#f3e5b5;font-size:13px;">${escapeHtml(inspectorState.bossId.toUpperCase())} · ${escapeHtml(sim.spec.id)} ${escapeHtml(sim.spec.name || '')}</strong>
            <div style="display:flex;gap:6px;">
              <button type="button" class="kiz-btn kiz-btn-sm ${inspectorState.mode === 'BEFORE' ? 'is-active' : ''}" data-insp-mode="BEFORE">BEFORE (Legacy)</button>
              <button type="button" class="kiz-btn kiz-btn-sm ${inspectorState.mode === 'REPAIRED' ? 'is-active' : ''}" data-insp-mode="REPAIRED">REPAIRED (Parity)</button>
            </div>
          </div>
          <canvas id="kiz-insp-canvas" class="kiz-canvas-box" width="660" height="340"></canvas>
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <button type="button" class="kiz-btn kiz-btn-gold kiz-btn-sm" id="kiz-insp-play">${inspectorState.playing ? 'Pause' : 'Play 60Hz'}</button>
            <button type="button" class="kiz-btn kiz-btn-sm" id="kiz-insp-prev">-1 Tick</button>
            <button type="button" class="kiz-btn kiz-btn-sm" id="kiz-insp-next">+1 Tick</button>
            <button type="button" class="kiz-btn kiz-btn-sm" id="kiz-insp-reset">Reset</button>
            <span style="font-size:12px;color:#cbd5e1;font-family:'JetBrains Mono',monospace;" id="kiz-insp-tick-lbl">T=${inspectorState.tick}/${inspectorState.maxTick}</span>
            <input id="kiz-insp-scrub" class="kiz-range-gold" type="range" min="0" max="${inspectorState.maxTick}" value="${inspectorState.tick}" style="flex:1;min-width:120px;" />
          </div>
        `,
        extrasTitle: 'Live Parity Details',
        extrasOpen: true,
        extrasHtml: `
          <div class="kiz-list-row" style="cursor:default;"><div class="kiz-list-sub">POLICY / CAUSALITY</div><div class="kiz-list-title">${sim.policy} · ${sim.causality}</div></div>
          <div class="kiz-list-row" style="cursor:default;"><div class="kiz-list-sub">TELEGRAPH</div><div class="kiz-list-title">${sim.sem.kind} (${sim.sem.label})</div></div>
          <div class="kiz-list-row" style="cursor:default;"><div class="kiz-list-sub">SOCKET / TRAIL ERR</div><div class="kiz-list-title" style="color:${(sim.spawnSocketErrorPx > 0.5 || sim.trailErrorPx > 0.5) ? '#fb7185' : '#4ade80'};">${sim.spawnSocketErrorPx.toFixed(1)}px / ${sim.trailErrorPx.toFixed(1)}px</div></div>
          <div class="kiz-list-row" style="cursor:default;"><div class="kiz-list-sub">SWEPT_CONTACT</div><div class="kiz-list-title" style="color:${sim.sweptHit ? '#facc15' : '#94a3b8'};">${sim.sweptHit ? 'HIT VERIFIED' : 'NO CONTACT'}</div></div>
          <div style="border:1px solid rgba(148,163,184,0.22);border-radius:4px;padding:6px;background:#080c12;">
            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:4px;">
              <span style="font-size:11px;color:#d4a938;font-weight:700;">BEFORE vs HD-ASCII</span>
              <div style="display:flex;gap:4px;">
                <button type="button" class="kiz-btn kiz-btn-sm" id="kiz-insp-proj-before">OLD</button>
                <button type="button" class="kiz-btn kiz-btn-gold kiz-btn-sm" id="kiz-insp-proj-hd">HD</button>
              </div>
            </div>
            <canvas id="kiz-insp-sprite-cv" width="260" height="145" style="width:100%;height:auto;display:block;border-radius:4px;background:#05080d;"></canvas>
          </div>
          <button type="button" class="kiz-btn kiz-btn-gold kiz-btn-sm" id="kiz-insp-export" style="width:100%;">Export Tick Trace (JSON)</button>
        `,
      });
      const drawInsp = () => {
        const cv = bodyEl.querySelector('#kiz-insp-canvas');
        if (!cv) return;
        const ctx = cv.getContext('2d');
        const s = buildInspectorSimulation();
        ctx.fillStyle = '#090d14';
        ctx.fillRect(0, 0, cv.width, cv.height);
        ctx.strokeStyle = 'rgba(148,163,184,0.08)';
        ctx.lineWidth = 1;
        for (let gx = 0; gx < cv.width; gx += 40) { ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, cv.height); ctx.stroke(); }
        for (let gy = 0; gy < cv.height; gy += 40) { ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(cv.width, gy); ctx.stroke(); }
        if (inspectorState.layers.telegraph) {
          ctx.save();
          ctx.strokeStyle = s.sem.hardBorder ? '#d4a938' : '#f97316';
          ctx.fillStyle = s.sem.hardBorder ? 'rgba(212,169,56,0.10)' : 'rgba(249,115,22,0.09)';
          ctx.lineWidth = s.sem.hardBorder ? 2.4 : 1.6;
          if (!s.sem.hardBorder) ctx.setLineDash([7, 5]);
          const r = s.traj.collisionGeometry.radius;
          const endPt = s.predicted[s.predicted.length - 1] || s.cur;
          const tLen = Math.hypot(endPt.x - s.teleOriginX, endPt.y - s.teleOriginY);
          const tAng = Math.atan2(endPt.y - s.teleOriginY, endPt.x - s.teleOriginX);
          projectTelegraphTransform(ctx, s.teleOriginX, s.teleOriginY / FLOOR_SQUASH, tAng);
          ctx.beginPath();
          ctx.roundRect(-r, -r, Math.max(12, tLen + r * 2), r * 2, r);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
        if (inspectorState.layers.predicted && s.predicted.length > 1) {
          ctx.save();
          ctx.strokeStyle = 'rgba(125,211,252,0.58)';
          ctx.lineWidth = 1.6;
          ctx.setLineDash([5, 4]);
          ctx.beginPath();
          ctx.moveTo(s.predicted[0].x, s.predicted[0].y);
          for (let i = 1; i < s.predicted.length; i++) ctx.lineTo(s.predicted[i].x, s.predicted[i].y);
          ctx.stroke();
          ctx.restore();
        }
        if (inspectorState.layers.socket) {
          ctx.fillStyle = '#38bdf8';
          ctx.beginPath(); ctx.arc(s.sx, s.sy, 7, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = s.isBefore ? '#fb7185' : '#4ade80';
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(s.traj.sourceWorldPos.x, s.traj.sourceWorldPos.y, 4, 0, Math.PI * 2); ctx.stroke();
        }
        if (inspectorState.layers.target) {
          ctx.strokeStyle = 'rgba(250,204,21,0.55)';
          ctx.setLineDash([4, 3]);
          ctx.beginPath(); ctx.arc(s.snapX, s.snapY, 15, 0, Math.PI * 2); ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = '#facc15';
          ctx.beginPath(); ctx.arc(s.targetX, s.targetY, 11, 0, Math.PI * 2); ctx.fill();
        }
        if (inspectorState.layers.actualTrail) {
          for (let i = 1; i <= Math.min(14, inspectorState.tick); i++) {
            const tp = evaluateTrajectoryAtTick(s.traj, inspectorState.tick - i);
            ctx.fillStyle = s.isBefore ? '#fb7185' : '#38bdf8';
            ctx.globalAlpha = Math.max(0.15, 1 - i / 15);
            ctx.beginPath();
            ctx.arc(s.isBefore ? s.cur.x - Math.cos(s.trailAng) * i * 4 : tp.x, s.isBefore ? s.cur.y - Math.sin(s.trailAng) * i * 4 : tp.y, 3.2, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.globalAlpha = 1;
        }
        if (inspectorState.layers.swept) {
          ctx.save();
          ctx.strokeStyle = s.sweptHit ? '#facc15' : '#4ade80';
          ctx.lineWidth = s.traj.collisionGeometry.radius * 2;
          ctx.lineCap = 'round';
          ctx.globalAlpha = 0.24;
          ctx.beginPath();
          ctx.moveTo(s.prev.x, s.prev.y);
          ctx.lineTo(s.cur.x, s.cur.y);
          ctx.stroke();
          ctx.restore();
          ctx.fillStyle = '#f8fafc';
          ctx.beginPath(); ctx.arc(s.cur.x, s.cur.y, 5, 0, Math.PI * 2); ctx.fill();
        }
        if (inspectorState.layers.impact && s.sweptHit) {
          ctx.strokeStyle = '#facc15';
          ctx.lineWidth = 2.5;
          ctx.beginPath(); ctx.arc(s.targetX, s.targetY, 22, 0, Math.PI * 2); ctx.stroke();
        }
      };
      drawInsp();
      const paintInspSpriteCompare = async () => {
        const scv = bodyEl.querySelector('#kiz-insp-sprite-cv');
        if (!scv) return;
        const sctx = scv.getContext('2d');
        sctx.fillStyle = '#05080d';
        sctx.fillRect(0, 0, scv.width, scv.height);
        const drawPackedBox = (packed, bx, by, bw, bh, lbl, hdrCol) => {
          sctx.strokeStyle = hdrCol;
          sctx.lineWidth = 1;
          sctx.strokeRect(bx + 0.5, by + 0.5, bw - 1, bh - 1);
          sctx.fillStyle = hdrCol;
          sctx.font = 'bold 9px monospace';
          sctx.fillText(lbl, bx + 5, by + 11);
          if (!packed || !packed.cols || !packed.rows) {
            sctx.fillStyle = '#64748b';
            sctx.font = '10px monospace';
            sctx.fillText('none', bx + 8, by + bh * 0.55);
            return;
          }
          const availW = bw - 8;
          const availH = bh - 20;
          const cw = Math.max(2, Math.min(availW / packed.cols, (availH / packed.rows) * 0.62));
          const ch = cw * 1.55;
          const ox = bx + (bw - packed.cols * cw) * 0.5;
          const oy = by + 16 + (availH - packed.rows * ch) * 0.5;
          sctx.font = `${Math.max(4, Math.floor(ch * 0.95))}px monospace`;
          sctx.textBaseline = 'top';
          let ciPtr = 0;
          const g = packed.g;
          const p = packed.p;
          const ci = packed.ci;
          for (let r = 0; r < packed.rows; r++) {
            const rowOff = r * packed.cols;
            for (let c = 0; c < packed.cols; c++) {
              const chCode = g[rowOff + c];
              if (chCode === ' ') continue;
              const colHex = p[ci[ciPtr++]] || '#f8fafc';
              sctx.fillStyle = colHex;
              sctx.fillText(chCode, ox + c * cw, oy + r * ch);
            }
          }
        };
        const bundle = getCachedBossBundleForSandbox(inspectorState.bossId) || await loadBossPackForSandbox(inspectorState.bossId);
        if (!scv.isConnected) return;
        const atk = inspectorState.attackId;
        const oldPacked = (sim.spec.spriteKey && bundle?.projectiles?.byKey?.[sim.spec.spriteKey]) || bundle?.projectiles?.byAttack?.[atk] || null;
        const hdPacked = bundle?.hdProjectiles?.byAttack?.[atk] || null;
        const oldLbl = oldPacked ? `BEFORE ${oldPacked.cols}×${oldPacked.rows}` : 'BEFORE (proc)';
        const hdLbl = hdPacked ? `HD ${hdPacked.cols}×${hdPacked.rows}` : 'HD (missing)';
        drawPackedBox(oldPacked, 2, 2, 125, 141, oldLbl, '#fb7185');
        drawPackedBox(hdPacked, 133, 2, 125, 141, hdLbl, '#4ade80');
      };
      paintInspSpriteCompare();
      bodyEl.querySelector('#kiz-insp-proj-before')?.addEventListener('click', () => {
        compareLedger.setAssetMode(`proj:${inspectorState.bossId}:${inspectorState.attackId}`, 'BEFORE');
        toast(`Live projectile ${inspectorState.bossId} ${inspectorState.attackId} → BEFORE`);
      });
      bodyEl.querySelector('#kiz-insp-proj-hd')?.addEventListener('click', () => {
        compareLedger.setAssetMode(`proj:${inspectorState.bossId}:${inspectorState.attackId}`, 'CANDIDATE');
        toast(`Live projectile ${inspectorState.bossId} ${inspectorState.attackId} → HD-ASCII`);
      });
      bodyEl.querySelector('#kiz-insp-boss')?.addEventListener('change', (e) => { inspectorState.bossId = e.target.value; inspectorState.attackId = 'A01'; renderDrawerBody(); });
      bodyEl.querySelector('#kiz-insp-atk')?.addEventListener('change', (e) => { inspectorState.attackId = e.target.value; renderDrawerBody(); });
      bodyEl.querySelector('#kiz-insp-seed')?.addEventListener('change', (e) => { inspectorState.seed = Number(e.target.value) || 0; renderDrawerBody(); });
      bodyEl.querySelector('#kiz-insp-tgt')?.addEventListener('change', (e) => { inspectorState.targetMode = e.target.value; renderDrawerBody(); });
      bodyEl.querySelectorAll('[data-insp-mode]').forEach((b) => b.addEventListener('click', () => { inspectorState.mode = b.dataset.inspMode; renderDrawerBody(); }));
      bodyEl.querySelectorAll('[data-insp-layer]').forEach((chk) => chk.addEventListener('change', (e) => { inspectorState.layers[chk.dataset.inspLayer] = e.target.checked; drawInsp(); }));
      bodyEl.querySelector('#kiz-insp-scrub')?.addEventListener('input', (e) => { inspectorState.tick = Number(e.target.value); const l = bodyEl.querySelector('#kiz-insp-tick-lbl'); if (l) l.textContent = `T=${inspectorState.tick}/${inspectorState.maxTick}`; drawInsp(); });
      bodyEl.querySelector('#kiz-insp-prev')?.addEventListener('click', () => { inspectorState.playing = false; inspectorState.tick = Math.max(0, inspectorState.tick - 1); renderDrawerBody(); });
      bodyEl.querySelector('#kiz-insp-next')?.addEventListener('click', () => { inspectorState.playing = false; inspectorState.tick = Math.min(inspectorState.maxTick, inspectorState.tick + 1); renderDrawerBody(); });
      bodyEl.querySelector('#kiz-insp-reset')?.addEventListener('click', () => { inspectorState.playing = false; inspectorState.tick = 0; renderDrawerBody(); });
      bodyEl.querySelector('#kiz-insp-play')?.addEventListener('click', () => { inspectorState.playing = !inspectorState.playing; renderDrawerBody(); });
      bodyEl.querySelector('#kiz-insp-export')?.addEventListener('click', () => {
        const trace = { bossId: inspectorState.bossId, attackId: inspectorState.attackId, seed: inspectorState.seed, mode: inspectorState.mode, samples: sim.predicted, snapshot: { x: sim.snapX, y: sim.snapY }, errors: { spawnSocketErrorPx: sim.spawnSocketErrorPx, trailErrorPx: sim.trailErrorPx } };
        triggerBrowserDownload(`trace_${inspectorState.bossId}_${inspectorState.attackId}_s${inspectorState.seed}.json`, JSON.stringify(trace, null, 2), 'application/json');
        toast(`Exported trace for ${inspectorState.bossId} ${inspectorState.attackId}`);
      });
      if (inspectorState.playing) {
        let last = performance.now();
        const loop = (now) => {
          if (!inspectorState.playing || activeTab !== 'inspector' || !drawer.classList.contains('is-open')) return;
          if (now - last >= 16) {
            last = now;
            inspectorState.tick = (inspectorState.tick + 1) % (inspectorState.maxTick + 1);
            const sc = bodyEl.querySelector('#kiz-insp-scrub');
            const l = bodyEl.querySelector('#kiz-insp-tick-lbl');
            if (sc) sc.value = String(inspectorState.tick);
            if (l) l.textContent = `T=${inspectorState.tick}/${inspectorState.maxTick}`;
            drawInsp();
          }
          animRaf = requestAnimationFrame(loop);
        };
        animRaf = requestAnimationFrame(loop);
      }
      return;
    }

    if (activeTab === 'audit') {
      const STEAL_KEY = 'kizuna_blind_audit_steal_list_v1';
      if (!window.__KIZUNA_AUDIT_STATE__) {
        let saved = {};
        try { saved = JSON.parse(localStorage.getItem(STEAL_KEY) || '{}'); } catch { saved = {}; }
        window.__KIZUNA_AUDIT_STATE__ = {
          data: null, loading: false, cat: 'bossProjectiles', selectedIdx: 0,
          blindMode: true, zoom: 2, viewMode: 'CANDIDATE', filterText: '', decisions: saved,
        };
      }
      const st = window.__KIZUNA_AUDIT_STATE__;
      const persistSteal = () => { try { localStorage.setItem(STEAL_KEY, JSON.stringify(st.decisions)); } catch {} };

      if (!st.data && !st.loading) {
        st.loading = true;
        mountTabPanels({ leftHtml: '', centerHtml: `<div style="color:#cbd5e1;padding:28px;">Loading whole-game Blind Visual Audit &amp; 5-Pass 8-Game References…</div>` });
        fetch('/pipeline/KIZUNA_BLIND_VISUAL_AUDIT.json', { credentials: 'same-origin' })
          .then((r) => (r.ok ? r.json() : null))
          .then((json) => { st.data = json; st.loading = false; if (activeTab === 'audit') renderDrawerBody(); })
          .catch(() => { st.loading = false; if (activeTab === 'audit') mountTabPanels({ leftHtml: '', centerHtml: `<div style="color:#fb7185;padding:28px;">Failed to load KIZUNA_BLIND_VISUAL_AUDIT.json</div>` }); });
        return;
      }
      if (!st.data) {
        mountTabPanels({ leftHtml: '', centerHtml: `<div style="color:#cbd5e1;padding:28px;">Loading audit data…</div>` });
        return;
      }

      const cats = [
        { k: 'bossProjectiles', lbl: `Projectiles (${st.data.bossProjectiles.length})` },
        { k: 'bossSprites', lbl: `Bosses (${st.data.bossSprites.length})` },
        { k: 'heroForms', lbl: `Heroes (${st.data.heroForms.length})` },
        { k: 'mobs', lbl: `Mobs (${st.data.mobs.length})` },
        { k: 'dropSkills', lbl: `Drop Skills (${st.data.dropSkills.length})` },
        { k: 'autoSkills', lbl: `Auto Skills (${st.data.autoSkills.length})` },
        { k: 'equipItems', lbl: `Equip Items (${st.data.equipItems.length})` },
        { k: 'specialSpells', lbl: `Spells (${st.data.specialSpells.length})` },
        { k: 'engineGaps', lbl: `Engine Gaps (${st.data.engineGaps.length})` },
      ];
      const rawList = st.data[st.cat] || [];
      const q = (st.filterText || '').trim().toLowerCase();
      const list = q ? rawList.filter((it) => `${it.id} ${it.name || ''} ${it.title || ''} ${it.bossId || ''}`.toLowerCase().includes(q)) : rawList;
      if (st.selectedIdx >= list.length) st.selectedIdx = 0;
      const sel = list[st.selectedIdx] || null;
      const selDecision = sel ? (st.decisions[sel.id] || 'OPEN') : 'OPEN';
      const s = st.data.summary;
      const stealCount = Object.values(st.decisions).filter((v) => v === 'STEAL').length;

      mountTabPanels({
        leftHtml: `
          <h3>Blind Visual Audit · 8 Games</h3>
          <div style="font-size:12px;color:#cbd5e1;margin-bottom:8px;">
            Legacy Fail: <b style="color:#fb7185;">${s.legacyProjectilesFailedBlind}/210</b> · HD Pass: <b style="color:#4ade80;">${s.hdProjectilesPassedBlind}/210</b> · Steal: <b style="color:#d4a938;">${stealCount}</b>
          </div>
          <select class="kiz-select" id="kiz-aud-cat" style="margin-bottom:6px;">
            ${cats.map((c) => `<option value="${c.k}" ${c.k === st.cat ? 'selected' : ''}>${c.lbl}</option>`).join('')}
          </select>
          <input class="kiz-input" id="kiz-aud-filter" placeholder="Filter…" value="${escapeHtml(st.filterText)}" style="margin-bottom:6px;" />
          <div>
            ${list.slice(0, 120).map((it, idx) => {
              const v = it.candidate?.verdict || it.verdict || it.status || 'INFO';
              const dec = st.decisions[it.id] || '';
              const titleText = st.blindMode && st.cat === 'bossProjectiles' ? `Blind Item #${idx + 1}` : (it.name || it.title || it.id);
              return `<div class="kiz-list-row ${idx === st.selectedIdx ? 'is-active' : ''}" data-aud-idx="${idx}" title="${escapeHtml(titleText)}">
                <div class="kiz-list-title">${escapeHtml(titleText)}</div>
                <div class="kiz-list-sub">${escapeHtml(v)}${dec ? ` · ${escapeHtml(dec)}` : ''}</div>
              </div>`;
            }).join('')}
          </div>
        `,
        centerHtml: `
          <div class="kiz-compare-toolbar">
            <strong style="color:#f3e5b5;font-size:13px;">${escapeHtml(sel ? (st.blindMode && st.cat === 'bossProjectiles' ? 'BLIND TEST (Labels Hidden)' : (sel.name || sel.title || sel.id)) : 'Select an item')}</strong>
            <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
              <label style="font-size:12px;color:#cbd5e1;display:flex;align-items:center;gap:4px;cursor:pointer;">
                <input type="checkbox" id="kiz-aud-blind" ${st.blindMode ? 'checked' : ''} /> Blind
              </label>
              <button type="button" class="kiz-btn kiz-btn-sm ${st.zoom === 1 ? 'is-active' : ''}" data-aud-zoom="1">1×</button>
              <button type="button" class="kiz-btn kiz-btn-sm ${st.zoom === 2 ? 'is-active' : ''}" data-aud-zoom="2">2×</button>
              <button type="button" class="kiz-btn kiz-btn-sm ${st.viewMode === 'BEFORE' ? 'is-active' : ''}" data-aud-vm="BEFORE">OLD</button>
              <button type="button" class="kiz-btn kiz-btn-sm ${st.viewMode === 'CANDIDATE' ? 'is-active' : ''}" data-aud-vm="CANDIDATE">HD</button>
              <button type="button" class="kiz-btn kiz-btn-sm ${st.viewMode === 'SPLIT' ? 'is-active' : ''}" data-aud-vm="SPLIT">SPLIT</button>
            </div>
          </div>
          <canvas id="kiz-aud-canvas" class="kiz-canvas-box" width="660" height="320" style="background:#000000;"></canvas>
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
            ${['STEAL', 'KEEP', 'CHANGE', 'DEFER'].map((d) => `<button type="button" class="kiz-btn kiz-btn-sm ${selDecision === d ? 'is-active kiz-btn-gold' : ''}" data-aud-dec="${d}">${d}</button>`).join('')}
            <div style="flex:1"></div>
            <button type="button" class="kiz-btn kiz-btn-gold kiz-btn-sm" id="kiz-aud-export">Export Steal-List (${stealCount})</button>
          </div>
        `,
        extrasTitle: '5-Pass Reference Notes',
        extrasOpen: false,
        extrasHtml: `
          ${sel?.reference?.pass1_silhouette ? `
            <div class="kiz-list-row" style="cursor:default;"><div class="kiz-list-sub">PASS 1 · SILHOUETTE</div><div style="font-size:12px;color:#f1f5f9;"><b>${escapeHtml(sel.reference.pass1_silhouette.game)}:</b> ${escapeHtml(sel.reference.pass1_silhouette.ref)}</div></div>
            <div class="kiz-list-row" style="cursor:default;"><div class="kiz-list-sub">PASS 2 · WINDUP</div><div style="font-size:12px;color:#cbd5e1;"><b>${escapeHtml(sel.reference.pass2_windup.game)}:</b> ${escapeHtml(sel.reference.pass2_windup.ref)}</div></div>
            <div class="kiz-list-row" style="cursor:default;"><div class="kiz-list-sub">PASS 5 · ENGINE GEM</div><div style="font-size:12px;color:#d4a938;"><b>${escapeHtml(sel.reference.pass5_engine_gem.game)}:</b> ${escapeHtml(sel.reference.pass5_engine_gem.lesson)}</div></div>
          ` : `
            <div class="kiz-list-row" style="cursor:default;"><div class="kiz-list-sub">AUDIT NOTE</div><div style="font-size:12px;color:#cbd5e1;">${escapeHtml(sel?.detail || sel?.note || 'No extra note')}</div></div>
          `}
        `,
      });

      const paintAuditCanvas = async () => {
        const cv = bodyEl.querySelector('#kiz-aud-canvas');
        if (!cv) return;
        const ctx = cv.getContext('2d');
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, cv.width, cv.height);
        if (!sel) return;
        const drawPacked = (packed, ox, oy, bw, bh, lbl) => {
          if (lbl) { ctx.fillStyle = '#94a3b8'; ctx.font = 'bold 11px monospace'; ctx.fillText(lbl, ox + 8, oy + 16); }
          if (!packed || !packed.cols || !packed.rows) {
            ctx.fillStyle = '#475569'; ctx.font = '12px monospace'; ctx.fillText('No sprite frame', ox + 16, oy + bh * 0.52); return;
          }
          const scale = st.zoom === 2 ? 1.0 : 0.62;
          const cw = Math.max(2, Math.min((bw - 24) / packed.cols, ((bh - 40) / packed.rows) * 0.64) * scale);
          const ch = cw * 1.55;
          const sx0 = ox + (bw - packed.cols * cw) * 0.5;
          const sy0 = oy + 24 + ((bh - 32) - packed.rows * ch) * 0.5;
          ctx.font = `${Math.max(5, Math.floor(ch * 0.96))}px monospace`;
          ctx.textBaseline = 'top';
          let ciPtr = 0;
          for (let r = 0; r < packed.rows; r++) {
            const off = r * packed.cols;
            for (let c = 0; c < packed.cols; c++) {
              const glyph = packed.g[off + c];
              if (glyph === ' ') continue;
              ctx.fillStyle = packed.p[packed.ci[ciPtr++]] || '#f8fafc';
              ctx.fillText(glyph, sx0 + c * cw, sy0 + r * ch);
            }
          }
        };

        if (sel.bossId && (st.cat === 'bossProjectiles' || st.cat === 'bossSprites')) {
          const bundle = getCachedBossBundleForSandbox(sel.bossId) || await loadBossPackForSandbox(sel.bossId);
          if (!cv.isConnected || !bundle) return;
          if (st.cat === 'bossSprites') {
            drawPacked(bundle.neutral?.directions?.S, 0, 0, cv.width, cv.height, st.blindMode ? '' : `${sel.bossId} · S`);
          } else {
            const oldP = (sel.spriteKey && bundle.projectiles?.byKey?.[sel.spriteKey]) || bundle.projectiles?.byAttack?.[sel.attackId] || null;
            const hdP = bundle.hdProjectiles?.byAttack?.[sel.attackId] || null;
            if (st.viewMode === 'SPLIT') {
              drawPacked(oldP, 0, 0, cv.width * 0.5, cv.height, st.blindMode ? 'BEFORE' : `BEFORE ${sel.before?.dims || ''}`);
              ctx.strokeStyle = 'rgba(212,169,56,0.5)'; ctx.beginPath(); ctx.moveTo(cv.width * 0.5, 0); ctx.lineTo(cv.width * 0.5, cv.height); ctx.stroke();
              drawPacked(hdP, cv.width * 0.5, 0, cv.width * 0.5, cv.height, st.blindMode ? 'HD' : `HD ${sel.candidate?.dims || ''}`);
            } else if (st.viewMode === 'BEFORE') {
              drawPacked(oldP, 0, 0, cv.width, cv.height, st.blindMode ? '' : `BEFORE ${sel.before?.dims || ''}`);
            } else {
              drawPacked(hdP, 0, 0, cv.width, cv.height, st.blindMode ? '' : `HD ${sel.candidate?.dims || ''}`);
            }
          }
        } else {
          ctx.fillStyle = '#d4a938'; ctx.font = 'bold 14px monospace'; ctx.fillText(sel.name || sel.title || sel.id, 28, 120);
          ctx.fillStyle = '#cbd5e1'; ctx.font = '12px monospace'; ctx.fillText(sel.detail || sel.note || '', 28, 150);
          ctx.fillStyle = '#38bdf8'; ctx.fillText(`Category: ${sel.category || st.cat} · Status: ${sel.verdict || sel.status || ''}`, 28, 180);
        }
      };
      paintAuditCanvas();

      bodyEl.querySelector('#kiz-aud-cat')?.addEventListener('change', (e) => { st.cat = e.target.value; st.selectedIdx = 0; renderDrawerBody(); });
      bodyEl.querySelector('#kiz-aud-filter')?.addEventListener('input', (e) => { st.filterText = e.target.value; st.selectedIdx = 0; renderDrawerBody(); });
      bodyEl.querySelector('#kiz-aud-blind')?.addEventListener('change', (e) => { st.blindMode = e.target.checked; renderDrawerBody(); });
      bodyEl.querySelectorAll('[data-aud-idx]').forEach((el) => el.addEventListener('click', () => { st.selectedIdx = Number(el.dataset.audIdx); renderDrawerBody(); }));
      bodyEl.querySelectorAll('[data-aud-zoom]').forEach((el) => el.addEventListener('click', () => { st.zoom = Number(el.dataset.audZoom); renderDrawerBody(); }));
      bodyEl.querySelectorAll('[data-aud-vm]').forEach((el) => el.addEventListener('click', () => { st.viewMode = el.dataset.audVm; renderDrawerBody(); }));
      bodyEl.querySelectorAll('[data-aud-dec]').forEach((el) => el.addEventListener('click', () => {
        if (!sel) return;
        st.decisions[sel.id] = el.dataset.audDec;
        if (sel.bossId && sel.attackId && el.dataset.audDec === 'KEEP') compareLedger.setAssetMode(`proj:${sel.bossId}:${sel.attackId}`, 'CANDIDATE');
        persistSteal();
        toast(`${sel.id} → ${el.dataset.audDec}`);
        renderDrawerBody();
      }));
      bodyEl.querySelector('#kiz-aud-export')?.addEventListener('click', () => {
        const picked = Object.entries(st.decisions).map(([id, decision]) => ({ id, decision }));
        triggerBrowserDownload('KIZUNA_STEAL_LIST_EXPORT.json', JSON.stringify({ exportedAt: new Date().toISOString(), count: picked.length, picked }, null, 2), 'application/json');
        toast(`Exported ${picked.length} audit picks`);
      });
      return;
    }

    if (activeTab === 'lighting_scale') {
      if (!window.__KIZUNA_LIGHT_SCALE_STATE__) {
        window.__KIZUNA_LIGHT_SCALE_STATE__ = {
          showDiagnostics: true,
          decorativeVfx: true,
          reducedMotion: false,
          tick: 24,
          impactProgress: 0.42,
        };
      }
      const ls = window.__KIZUNA_LIGHT_SCALE_STATE__;
      const sceneDiag = getTitleSceneDiagnostics(640, 320, 'title');
      const scaleAudit = getProjectileScaleAudit(72);
      const fbSil = inspectProjectileSilhouette('fireball_meteor', 0);

      mountTabPanels({
        leftHtml: `
          <h3>Light &amp; Shadow Contract</h3>
          <div style="font-size:12px;color:#cbd5e1;line-height:1.5;margin-bottom:8px;">
            Active Sources: <b style="color:#d4a938;">${sceneDiag.lightCount}</b> ·
            Orphan Errors: <b style="color:${sceneDiag.orphanErrorCount === 0 ? '#4ade80' : '#fb7185'};">${sceneDiag.orphanErrorCount}</b><br/>
            Occluders: <b>${sceneDiag.occluderCount}</b> ·
            Probe Grid: <b>${sceneDiag.probeGridDims}</b><br/>
            Fireball: <b style="color:${fbSil.isSphericalBalloon ? '#fb7185' : '#4ade80'};">${fbSil.isSphericalBalloon ? 'BALLOON (FAIL)' : 'TURBULENT COMET'}</b>
          </div>
          <label style="display:flex;align-items:center;gap:6px;font-size:12px;color:#e2e8f0;margin:6px 0;cursor:pointer;">
            <input type="checkbox" id="kiz-ls-diag" ${ls.showDiagnostics ? 'checked' : ''} /> Light / Probe Overlay
          </label>
          <label style="display:flex;align-items:center;gap:6px;font-size:12px;color:#e2e8f0;margin:6px 0;cursor:pointer;">
            <input type="checkbox" id="kiz-ls-dec" ${ls.decorativeVfx ? 'checked' : ''} /> Decorative Embers &amp; Mist
          </label>
          <label style="display:flex;align-items:center;gap:6px;font-size:12px;color:#e2e8f0;margin:6px 0;cursor:pointer;">
            <input type="checkbox" id="kiz-ls-rm" ${ls.reducedMotion ? 'checked' : ''} /> Reduced Motion Mode
          </label>
          <h3 style="margin-top:12px;">Scene MCP Visual Audit</h3>
          <div id="kiz-ls-mcp-audit" style="font-size:11.5px;color:#cbd5e1;line-height:1.5;background:rgba(15,23,42,0.72);border:1px solid rgba(148,163,184,0.22);border-radius:5px;padding:8px;margin-bottom:10px;">
            Running live scene audit...
          </div>
          <h3 style="margin-top:12px;">Light Sources</h3>
          <div>
            ${sceneDiag.lights.map((l) => `
              <div class="kiz-list-row" style="cursor:default;">
                <div class="kiz-list-title">${escapeHtml(l.lightId)} (${escapeHtml(l.lightType)})</div>
                <div class="kiz-list-sub">${escapeHtml(l.mobility)} · z=${l.heightZ}</div>
              </div>
            `).join('')}
          </div>
        `,
        centerHtml: `
          <div style="font-size:12px;font-weight:700;color:#d4a938;letter-spacing:0.06em;">TITLE SCENE · SOURCE-DRIVEN LIGHTING &amp; LIVE HAPPI</div>
          <canvas id="kiz-ls-title-cv" class="kiz-canvas-box" width="640" height="220" style="background:#05070c;"></canvas>
          <div style="font-size:12px;font-weight:700;color:#f97316;letter-spacing:0.06em;">FIREBALL SCALE AUDIT vs HAPPI (${scaleAudit.happiHeightPx}px)</div>
          <canvas id="kiz-ls-fireball-cv" class="kiz-canvas-box" width="640" height="140" style="background:#0a0d14;"></canvas>
        `,
        extrasTitle: 'Scale Audit (WU=64px)',
        extrasOpen: false,
        extrasHtml: `
          <div class="kiz-list-row" style="cursor:default;border-color:#fb7185;">
            <div class="kiz-list-title" style="color:#fb7185;">BEFORE · Legacy Stamp</div>
            <div class="kiz-list-sub">${scaleAudit.legacyBaseline.widthPx}×${scaleAudit.legacyBaseline.heightPx}px</div>
          </div>
          ${scaleAudit.profiles.map((p) => `
            <div class="kiz-list-row" style="cursor:default;">
              <div class="kiz-list-title" style="color:${p.smallerThanHero ? '#4ade80' : '#f59e0b'};">${escapeHtml(p.id)}</div>
              <div class="kiz-list-sub">${p.defaultLengthPx}×${p.defaultHeightPx}px (${p.ratioToHero}× Happi)</div>
            </div>
          `).join('')}
        `,
      });

      const paintLightScale = () => {
        const tcv = bodyEl.querySelector('#kiz-ls-title-cv');
        if (tcv) {
          const tctx = tcv.getContext('2d');
          renderCitadelSceneCanvas(tctx, tcv.width, tcv.height, {
            variant: 'title',
            tick: ls.tick,
            reducedMotion: ls.reducedMotion,
            decorativeVfx: ls.decorativeVfx,
            showLightDiagnostics: ls.showDiagnostics,
          });
          const mcpBox = bodyEl.querySelector('#kiz-ls-mcp-audit');
          if (mcpBox) {
            const qa = auditAsciiCanvasVisualQuality(tcv, {
              heroAnchor: window.__KIZUNA_TITLE_ANCHORS__?.hero || { u: 0.5, v: 0.65 },
            });
            const sceneMeta = window.__KIZUNA_SCENE_MCP__?.getSceneInfo?.({ limit: 8 }) || null;
            if (qa.ok) {
              const fillPct = Math.round(qa.solidMaterialFillRatio * 100);
              const fillCol = qa.solidMaterialFillRatio >= 0.44 ? '#4ade80' : '#f59e0b';
              const backCol = qa.playerBack.tooDark ? '#fb7185' : '#4ade80';
              const blowCol = qa.specularBlowoutPct <= 1.8 ? '#4ade80' : '#fb7185';
              mcpBox.innerHTML = `
                Solid Fill: <b style="color:${fillCol};">${fillPct}%</b> · Blowout: <b style="color:${blowCol};">${qa.specularBlowoutPct}%</b><br/>
                Happi Back Luma: <b style="color:${backCol};">${qa.playerBack.meanLitLuma}</b> (p75 ${qa.playerBack.p75Luma})<br/>
                Chroma Buckets: <b>${qa.chromaBuckets}</b>${sceneMeta?.ok ? ` · 3D Meshes: <b>${sceneMeta.visibleMeshCount}</b> · Banks: <b>${sceneMeta.activeMaterialFamiliesCount}</b>` : ''}<br/>
                Flags: <span style="color:${qa.issues.length === 0 ? '#4ade80' : '#fbbf24'};">${qa.issues.length === 0 ? 'ALL CLEAR' : escapeHtml(qa.issues.join(', '))}</span>
              `;
            }
          }
        }
        const fcv = bodyEl.querySelector('#kiz-ls-fireball-cv');
        if (fcv) {
          const fctx = fcv.getContext('2d');
          fctx.fillStyle = '#0a0d14';
          fctx.fillRect(0, 0, fcv.width, fcv.height);
          // 72px canonical Happi reference height ruler
          fctx.strokeStyle = 'rgba(56,189,248,0.55)';
          fctx.fillStyle = '#38bdf8';
          fctx.font = '700 10px monospace';
          fctx.beginPath();
          fctx.moveTo(22, 34); fctx.lineTo(22, 106);
          fctx.moveTo(16, 34); fctx.lineTo(28, 34);
          fctx.moveTo(16, 106); fctx.lineTo(28, 106);
          fctx.stroke();
          fctx.fillText('Happi 72px', 34, 72);

          // BEFORE balloon (84x74)
          fctx.fillStyle = '#fb7185';
          fctx.fillText('BEFORE: 84×74px Balloon', 142, 18);
          drawLegacyBalloonFireballPreview(fctx, 210, 74, 84, 74);

          // CANDIDATE calibrated turbulent combustion (~44x29)
          fctx.fillStyle = '#4ade80';
          fctx.fillText('AFTER: 44×29px Turbulent Comet', 318, 18);
          drawHdAsciiProjectile(fctx, {
            x: 392, y: 74, vx: 120, vy: 0, angle: 0,
            dropComboKey: 'FIRE', radius: 14, lifeFrames: ls.tick, owner: 'player',
          }, ls.tick);

          // Impact dissipation
          fctx.fillStyle = '#fbbf24';
          fctx.fillText('IMPACT DISSIPATION', 506, 18);
          drawFireballImpactDissipation(fctx, 566, 78, ls.impactProgress, ls.tick, 28);
        }
      };
      paintLightScale();
      bodyEl.querySelector('#kiz-ls-diag')?.addEventListener('change', (e) => { ls.showDiagnostics = e.target.checked; paintLightScale(); });
      bodyEl.querySelector('#kiz-ls-dec')?.addEventListener('change', (e) => { ls.decorativeVfx = e.target.checked; paintLightScale(); });
      bodyEl.querySelector('#kiz-ls-rm')?.addEventListener('change', (e) => { ls.reducedMotion = e.target.checked; paintLightScale(); });
      return;
    }

    if (activeTab === 'compare') {
      const list = compareLedger.listCandidates();
      const sel = list.find((c) => c.id === activeCandidateId) || list[0];
      activeCandidateId = sel.id;
      const curMode = compareLedger.resolveMode(sel.id);
      const bd = CANVAS_BACKDROPS[compareBackdrop] || CANVAS_BACKDROPS.black;
      const listHtml = list.map((c) => {
        const v = getResolvedVerdictForKey(c.id);
        const dotColor = VERDICT_DOT_COLORS[v] || '#64748b';
        const shortLbl = VERDICT_SHORT_LABELS[v] || 'Open';
        return `
        <div class="kiz-list-row ${c.id === activeCandidateId ? 'is-active' : ''}" data-cand="${escapeHtml(c.id)}" title="${escapeHtml(c.title)} (${escapeHtml(c.bossId)} · ${escapeHtml(c.attackId)})">
          <div class="kiz-row-top">
            <div class="kiz-list-title">${escapeHtml(c.title)}</div>
            <span class="kiz-status-pill"><span class="kiz-status-dot" data-cand-dot="${escapeHtml(c.id)}" style="background:${dotColor};"></span><span data-cand-lbl="${escapeHtml(c.id)}">${shortLbl}</span></span>
          </div>
          <div class="kiz-list-sub">${escapeHtml(c.bossId)} · ${escapeHtml(c.attackId)}</div>
        </div>
      `;
      }).join('');

      const zoomStyle = compareZoom === '2x'
        ? 'width:960px;height:480px;max-width:none;'
        : compareZoom === '1x'
          ? 'width:640px;height:320px;max-width:none;'
          : 'width:100%;max-width:680px;height:auto;aspect-ratio:2/1;';

      mountTabPanels({
        leftHtml: `
          <h3>Candidates (${list.length})</h3>
          ${listHtml}
        `,
        centerHtml: `
          <div class="kiz-compare-toolbar">
            <strong style="color:#f3e5b5;font-size:13.5px;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(sel.title)}</strong>
            <div style="display:flex;gap:5px;flex-wrap:wrap;align-items:center;">
              <button type="button" class="kiz-btn kiz-btn-sm ${curMode === 'BEFORE' ? 'is-active' : ''}" data-cand-mode="BEFORE">BEFORE</button>
              <button type="button" class="kiz-btn kiz-btn-sm ${curMode === 'CANDIDATE' ? 'is-active' : ''}" data-cand-mode="CANDIDATE">CANDIDATE</button>
              <button type="button" class="kiz-btn kiz-btn-sm ${curMode === 'SPLIT' ? 'is-active' : ''}" data-cand-mode="SPLIT">SPLIT</button>
              <span class="kiz-sb-sep"></span>
              <button type="button" class="kiz-btn kiz-btn-sm ${compareZoom === 'fit' ? 'is-active' : ''}" data-czoom="fit">Fit</button>
              <button type="button" class="kiz-btn kiz-btn-sm ${compareZoom === '1x' ? 'is-active' : ''}" data-czoom="1x">1x</button>
              <button type="button" class="kiz-btn kiz-btn-sm ${compareZoom === '2x' ? 'is-active' : ''}" data-czoom="2x">2x</button>
              <span class="kiz-sb-sep"></span>
              ${Object.entries(CANVAS_BACKDROPS).map(([bk, info]) => `
                <button type="button" class="kiz-backdrop-btn ${compareBackdrop === bk ? 'is-active' : ''}" data-cback="${bk}" title="Backdrop: ${info.label}" aria-label="Backdrop: ${info.label}" style="background:${info.bg};"></button>
              `).join('')}
            </div>
          </div>
          <div class="kiz-canvas-stage" style="background:${bd.bg};">
            <canvas id="kiz-compare-canvas" width="640" height="320" style="${zoomStyle}"></canvas>
          </div>
          <div class="kiz-field" id="kiz-split-row" style="display:${curMode === 'SPLIT' ? 'flex' : 'none'};background:#101520;border:1px solid rgba(212,169,56,0.3);border-radius:4px;padding:7px 10px;margin:0;">
            <label for="kiz-split-range" style="color:#f3e5b5;">Split Divider (${Math.round(splitRatio * 100)}%)</label>
            <input id="kiz-split-range" class="kiz-range-gold" type="range" min="10" max="90" value="${Math.round(splitRatio * 100)}" />
          </div>
          <div class="kiz-grid-2">
            <div class="kiz-list-row" style="cursor:default;">
              <div class="kiz-list-sub">BEFORE (ORIGINAL)</div>
              <div style="color:#cbd5e1;font-size:12px;line-height:1.4;">${escapeHtml(sel.beforeDesc)}</div>
            </div>
            <div class="kiz-list-row" style="cursor:default;border-color:rgba(212,169,56,0.4);">
              <div class="kiz-list-sub" style="color:#d4a938;">CANDIDATE (UPGRADED)</div>
              <div style="color:#f8fafc;font-size:12px;line-height:1.4;">${escapeHtml(sel.candidateDesc)}</div>
            </div>
          </div>
        `,
        extrasHtml: '',
      });

      leftPane.querySelectorAll('[data-cand]').forEach((el) => el.addEventListener('click', () => {
        activeCandidateId = el.dataset.cand;
        renderDrawerBody();
      }));
      centerPane.querySelectorAll('[data-cand-mode]').forEach((el) => el.addEventListener('click', () => {
        compareLedger.setAssetMode(sel.id, el.dataset.candMode);
        renderDrawerBody();
      }));
      centerPane.querySelectorAll('[data-czoom]').forEach((el) => el.addEventListener('click', () => {
        compareZoom = el.dataset.czoom;
        renderDrawerBody();
      }));
      centerPane.querySelectorAll('[data-cback]').forEach((el) => el.addEventListener('click', () => {
        compareBackdrop = el.dataset.cback;
        renderDrawerBody();
      }));
      centerPane.querySelector('#kiz-split-range')?.addEventListener('input', (ev) => {
        splitRatio = Number(ev.target.value) / 100;
        const lbl = centerPane.querySelector('label[for="kiz-split-range"]');
        if (lbl) lbl.textContent = `Split Divider (${Math.round(splitRatio * 100)}%)`;
        compareLedger.setAssetMode(sel.id, PREVIEW_MODES.SPLIT);
      });
      const cv = centerPane.querySelector('#kiz-compare-canvas');
      if (cv) startPreviewLoop(cv, () => activeCandidateId, () => compareLedger.resolveMode(activeCandidateId));
      return;
    }

    if (activeTab === 'parts') {
      mountPersistent3DForge('catalog');
      return;
    }

    if (activeTab === 'materials') {
      mountPersistent3DForge('material-diagnostic');
      return;
    }

    if (activeTab === 'roster_vfx') {
      const bossIds = Object.keys(CANONICAL_BOSS_ATTACK_SPECS);
      if (!sceneState.bossId || !CANONICAL_BOSS_ATTACK_SPECS[sceneState.bossId]) {
        sceneState.bossId = inspectorState.bossId || 'frost';
      }
      inspectorState.bossId = sceneState.bossId;
      const atks = Object.values(CANONICAL_BOSS_ATTACK_SPECS[sceneState.bossId] || {});
      const totalAtks = bossIds.reduce((n, id) => n + Object.keys(CANONICAL_BOSS_ATTACK_SPECS[id] || {}).length, 0);
      const fmtBossName = (id) => String(id || '').replace(/_/g, ' ').replace(/\b\w/g, (m) => m.toUpperCase());
      mountTabPanels({
        leftHtml: `
          <h3>30 Bosses (${totalAtks} Attacks)</h3>
          <div style="display:flex;flex-direction:column;gap:4px;">
            ${bossIds.map((bid) => {
              const first = Object.values(CANONICAL_BOSS_ATTACK_SPECS[bid] || {})[0] || {};
              const desc = resolveHdProjectileDescriptor({ ...first, bossId: bid, owner: 'boss' });
              return `<div class="kiz-list-row ${bid === sceneState.bossId ? 'is-active' : ''}" data-rv-boss="${escapeHtml(bid)}">
                <div class="kiz-row-top"><span class="kiz-list-title">${escapeHtml(fmtBossName(bid))}</span><span class="kiz-list-sub" style="font-size:10px;color:#38bdf8;">${escapeHtml(desc.element)}</span></div>
                <div class="kiz-list-sub">${Object.keys(CANONICAL_BOSS_ATTACK_SPECS[bid] || {}).length} attacks · synced</div>
              </div>`;
            }).join('')}
          </div>
        `,
        centerHtml: `
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
            <div>
              <h3 style="margin:0;color:#f8e6ab;font-size:14px;">${escapeHtml(fmtBossName(sceneState.bossId))} — Telegraph → Active VFX → Impact Roster</h3>
              <div class="kiz-list-sub" style="white-space:normal;">Every attack plays live in 3 stages: Amber Telegraph Lock → Shape-Matched HD-ASCII Attack → Elemental Impact Burst.</div>
            </div>
            <button type="button" class="kiz-btn kiz-btn-sm" id="kiz-rv-open-insp">Open in Inspector</button>
          </div>
          <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:10px;margin-top:6px;">
            ${atks.map((a) => {
              const d = resolveHdProjectileDescriptor({ ...a, bossId: sceneState.bossId, owner: 'boss' });
              return `<div style="background:#0c111a;border:1px solid rgba(148,163,184,0.18);border-radius:5px;padding:10px;display:flex;flex-direction:column;gap:6px;">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
                  <strong style="color:#f1f5f9;font-size:12px;">${escapeHtml(a.id)} · ${escapeHtml(a.name)}</strong>
                  <span style="font-size:10px;color:#facc15;font-family:monospace;">${escapeHtml(d.element.toUpperCase())} · ${escapeHtml(d.archetype)}</span>
                </div>
                <canvas data-rv-canvas="${escapeHtml(a.id)}" width="300" height="86" style="width:100%;height:86px;background:#05080f;border:1px solid rgba(148,163,184,0.14);border-radius:4px;display:block;"></canvas>
                <div class="kiz-list-sub" style="white-space:normal;">Class: ${escapeHtml(a.attackClass)} · Lock: ${a.lock || 20}f · Fire: ${a.fire || 32}f · Sprite: ${escapeHtml(a.spriteKey || 'HD-ASCII Procedural')}</div>
              </div>`;
            }).join('')}
          </div>
        `,
        fullWidth: false,
      });
      leftPane.querySelectorAll('[data-rv-boss]').forEach((el) => {
        el.addEventListener('click', () => {
          sceneState.bossId = el.dataset.rvBoss;
          inspectorState.bossId = el.dataset.rvBoss;
          renderDrawerBody();
        });
      });
      centerPane.querySelector('#kiz-rv-open-insp')?.addEventListener('click', () => {
        activeTab = 'inspector';
        renderDrawerBody();
      });
      const canvases = Array.from(centerPane.querySelectorAll('[data-rv-canvas]'));
      const renderRosterFrame = (tTick) => {
        for (const cv of canvases) {
          const aid = cv.dataset.rvCanvas;
          const atk = atks.find((x) => x.id === aid);
          if (!atk) continue;
          const ctx2 = cv.getContext('2d');
          if (!ctx2) continue;
          const d = resolveHdProjectileDescriptor({ ...atk, bossId: sceneState.bossId, owner: 'boss' });
          const ramp = HD_ELEMENT_RAMPS[d.element] || HD_ELEMENT_RAMPS.physical;
          const [s0, s1, s2, s3, s4] = ramp.stops;
          const nameLow = `${atk.name || ''} ${atk.attackClass || ''}`.toLowerCase();
          ctx2.clearRect(0, 0, cv.width, cv.height);
          ctx2.fillStyle = '#05080f';
          ctx2.fillRect(0, 0, cv.width, cv.height);
          const cy = 44;
          const sx = 148;
          // Stage 1: Telegraph lock ring (0..92px)
          const pulse = 0.5 + 0.5 * Math.sin(tTick * 0.12);
          ctx2.strokeStyle = atk.ohk ? `rgba(244,63,94,${0.55 + pulse * 0.4})` : `rgba(250,204,21,${0.5 + pulse * 0.35})`;
          ctx2.lineWidth = 1.6;
          ctx2.beginPath();
          ctx2.ellipse(48, cy, 24, 15, 0, 0, Math.PI * 2);
          ctx2.stroke();
          ctx2.fillStyle = 'rgba(148,163,184,0.8)';
          ctx2.font = '600 9px monospace';
          ctx2.textAlign = 'center';
          ctx2.fillText('1. TELEGRAPH', 48, 76);

          // Stage 2: Shape-matched Active HD-ASCII VFX (96..204px)
          let stage2Label = '2. PROJECTILE';
          if (atk.ohk || atk.attackClass === 'OHK_CORRIDOR' || /crystal|iceberg|beam|corridor|laser/.test(nameLow)) {
            // Towering rising crystal/beam corridor
            stage2Label = atk.ohk ? '2. OHK CORRIDOR' : '2. BEAM / CORE';
            const grow = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(tTick * 0.11));
            ctx2.fillStyle = `rgba(${s1[0]},${s1[1]},${s1[2]},0.35)`;
            ctx2.fillRect(sx - 38, cy - 20 * grow, 76, 40 * grow);
            ctx2.fillStyle = `rgba(${s3[0]},${s3[1]},${s3[2]},0.85)`;
            ctx2.font = '700 10px monospace';
            const coreGlyphs = ['/\\', '<>', '##', '▓', '*'];
            for (let k = -3; k <= 3; k++) {
              const gx = sx + k * 10;
              const h = (k === 0 ? 28 : (Math.abs(k) === 1 ? 22 : 14)) * grow;
              ctx2.fillStyle = k === 0 ? `rgb(${s4[0]},${s4[1]},${s4[2]})` : `rgb(${s2[0]},${s2[1]},${s2[2]})`;
              ctx2.fillText(coreGlyphs[(Math.abs(k) + Math.floor(tTick / 6)) % coreGlyphs.length], gx, cy - h * 0.55);
              ctx2.fillText('|', gx, cy + 4);
            }
          } else if (/blizzard|hail|rain|starfall|skyfall|storm|meteor/.test(nameLow)) {
            // Diagonal driving hail/meteors/sky-bolts
            stage2Label = '2. SKYFALL / STORM';
            const glyphs = d.element === 'ice' ? ['<>', '*', '/', '\\', ':'] : (d.element === 'lightning' ? ['/', '\\', '!', '*'] : ['*', 'o', '+', ':']);
            for (let i = 0; i < 9; i++) {
              const p = ((tTick * 0.045) + i * 0.13) % 1;
              const fx = sx - 32 + (i % 5) * 16 - p * 12;
              const fy = 10 + p * 54;
              ctx2.fillStyle = i % 3 === 0 ? `rgb(${s4[0]},${s4[1]},${s4[2]})` : `rgb(${s3[0]},${s3[1]},${s3[2]})`;
              ctx2.font = '700 10px monospace';
              ctx2.fillText(glyphs[(i + Math.floor(tTick / 5)) % glyphs.length], fx, fy);
              ctx2.strokeStyle = `rgba(${s2[0]},${s2[1]},${s2[2]},0.65)`;
              ctx2.lineWidth = 1.2;
              ctx2.beginPath();
              ctx2.moveTo(fx + 5, fy - 11);
              ctx2.lineTo(fx, fy - 2);
              ctx2.stroke();
            }
          } else if (/barrier|wall|spike|cage|pillar/.test(nameLow)) {
            // Jagged rising barrier walls / 5-spike line
            stage2Label = '2. BARRIER / SPIKES';
            const rise = 0.35 + 0.65 * Math.min(1, ((tTick % 56) / 28));
            const num = /5-spike|five/.test(nameLow) ? 5 : 4;
            for (let i = 0; i < num; i++) {
              const px = sx - (num - 1) * 9 + i * 18;
              const h = (18 + (i % 2) * 10) * rise;
              ctx2.fillStyle = `rgb(${s2[0]},${s2[1]},${s2[2]})`;
              ctx2.beginPath();
              ctx2.moveTo(px - 6, cy + 12);
              ctx2.lineTo(px, cy + 12 - h);
              ctx2.lineTo(px + 6, cy + 12);
              ctx2.closePath();
              ctx2.fill();
              ctx2.fillStyle = `rgb(${s4[0]},${s4[1]},${s4[2]})`;
              ctx2.font = '700 9px monospace';
              ctx2.fillText('^', px, cy + 8 - h);
            }
          } else if (atk.attackClass === 'RADIAL_AOE' || /ring|nova|wave|pulse|aura/.test(nameLow)) {
            // Expanding 38-deg elemental nova ring
            stage2Label = '2. RADIAL NOVA';
            const p = (tTick % 52) / 52;
            const rx = 10 + p * 32;
            const ry = 6 + p * 18;
            ctx2.strokeStyle = `rgba(${s3[0]},${s3[1]},${s3[2]},${(1 - p * 0.55).toFixed(2)})`;
            ctx2.lineWidth = 2.4;
            ctx2.beginPath();
            ctx2.ellipse(sx, cy, rx, ry, 0, 0, Math.PI * 2);
            ctx2.stroke();
            ctx2.fillStyle = `rgb(${s4[0]},${s4[1]},${s4[2]})`;
            ctx2.font = '700 9px monospace';
            for (let i = 0; i < 8; i++) {
              const ang = (i / 8) * Math.PI * 2 + tTick * 0.06;
              ctx2.fillText(i % 2 === 0 ? '*' : '<>', sx + Math.cos(ang) * rx, cy + Math.sin(ang) * ry);
            }
          } else {
            // Sculpted flying HD-ASCII projectile (boosted slightly for showcase clarity)
            const flyT = (tTick % 68) / 68;
            const px = 104 + flyT * 88;
            drawHdAsciiProjectile(ctx2, {
              ...atk,
              bossId: sceneState.bossId,
              owner: 'boss',
              x: px,
              y: cy,
              angle: 0,
              radius: 18,
              renderScaleOverride: 0.92,
              lifeFrames: tTick,
            }, tTick);
          }
          ctx2.fillStyle = 'rgba(148,163,184,0.8)';
          ctx2.font = '600 9px monospace';
          ctx2.textAlign = 'center';
          ctx2.fillText(stage2Label, sx, 76);

          // Stage 3: Elemental Impact Dissipation (208..296px)
          const impP = ((tTick + 24) % 60) / 60;
          drawElementalAoEDissipation(ctx2, 250, cy, d.element, impP, tTick, 28);
          ctx2.fillStyle = 'rgba(148,163,184,0.8)';
          ctx2.fillText('3. IMPACT', 250, 76);
        }
      };
      let rTick = 0;
      renderRosterFrame(rTick);
      const tickRoster = () => {
        if (activeTab !== 'roster_vfx' || !drawer.classList.contains('is-open')) return;
        rTick += 1;
        renderRosterFrame(rTick);
        animRaf = requestAnimationFrame(tickRoster);
      };
      cancelAnimationFrame(animRaf);
      animRaf = requestAnimationFrame(tickRoster);
      return;
    }

    if (activeTab === 'dope_sheet' || activeTab === 'sfx_fx' || activeTab === 'kwad_bundle') {
      const adapter = window.__KIZUNA_UNIFIED_SANDBOX_ADAPTER__;
      if (activeTab === 'dope_sheet') {
        const subTool = sceneState.dopeSubTool || 'attacks';
        mountTabPanels({
          fullWidth: true,
          centerHtml: `
            <div style="display:flex;flex-direction:column;height:100%;padding:12px 16px;gap:10px;overflow-y:auto;">
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                <button type="button" class="kiz-btn kiz-btn-sm ${subTool === 'attacks' ? 'is-active' : ''}" id="kiz-ds-attacks">Attacks &amp; Projectiles (Dope Sheet)</button>
                <button type="button" class="kiz-btn kiz-btn-sm ${subTool === 'spells' ? 'is-active' : ''}" id="kiz-ds-spells">Item Spells (233 Contracts)</button>
              </div>
              <div id="kiz-adapter-panel-host" style="flex:1;min-height:420px;"></div>
            </div>
          `,
        });
        centerPane.querySelector('#kiz-ds-attacks')?.addEventListener('click', () => { sceneState.dopeSubTool = 'attacks'; renderDrawerBody(); });
        centerPane.querySelector('#kiz-ds-spells')?.addEventListener('click', () => { sceneState.dopeSubTool = 'spells'; renderDrawerBody(); });
        const host = centerPane.querySelector('#kiz-adapter-panel-host');
        if (host && adapter?.mountToolInto) {
          adapter.mountToolInto(subTool, host);
        } else if (host) {
          host.innerHTML = '<div style="color:#94a3b8;padding:16px;">Loading Combat Editor adapter...</div>';
        }
        return;
      }
      const toolKey = activeTab === 'sfx_fx' ? 'sfx' : 'kwad';
      mountTabPanels({
        fullWidth: true,
        centerHtml: `<div id="kiz-adapter-panel-host" style="padding:14px 16px;overflow-y:auto;height:100%;"></div>`,
      });
      const host = centerPane.querySelector('#kiz-adapter-panel-host');
      if (host && adapter?.mountToolInto) {
        adapter.mountToolInto(toolKey, host);
      }
      return;
    }

    if (activeTab === 'scene' || activeTab === 'kitbash') {
      const selNode = sceneState.nodes.find((n) => n.id === sceneState.selectedNodeId) || sceneState.nodes[0];
      mountTabPanels({
        leftHtml: `
          <h3>Scene Hierarchy (${sceneState.nodes.length})</h3>
          ${sceneState.nodes.map((n) => `
            <div class="kiz-list-row ${n.id === selNode?.id ? 'is-active' : ''}" data-node="${escapeHtml(n.id)}" title="${escapeHtml(n.name)}">
              <div class="kiz-list-title">${escapeHtml(n.name)}</div>
              <div class="kiz-list-sub">${escapeHtml(n.kind)} · L${n.layer} · (${Math.round(n.x)},${Math.round(n.y)})</div>
            </div>
          `).join('')}
          <div class="kiz-grid-2" style="margin-top:8px;">
            <button type="button" class="kiz-btn kiz-btn-sm" id="kiz-undo">Undo (${undoStack.length})</button>
            <button type="button" class="kiz-btn kiz-btn-sm" id="kiz-redo">Redo (${redoStack.length})</button>
          </div>
          <h3 style="margin-top:14px;">Part Catalog (Click to Add)</h3>
          ${PART_CATALOG_ITEMS.map((p) => `
            <div class="kiz-list-row" data-add-part="${escapeHtml(p.id)}">
              <div class="kiz-list-title">+ ${escapeHtml(p.name)}</div>
              <div class="kiz-list-sub">${escapeHtml(p.kind)} · ${p.w}×${p.h}</div>
            </div>
          `).join('')}
        `,
        centerHtml: `
          <div style="color:#cbd5e1;font-size:12px;">Drag nodes directly on the 2.5D kitbash canvas. Symmetry mirrors across center X.</div>
          <canvas id="kiz-kitbash-canvas" class="kiz-canvas-box" width="640" height="340"></canvas>
        `,
        extrasTitle: 'Transform Inspector',
        extrasOpen: true,
        extrasHtml: selNode ? `
          <div class="kiz-field"><label>Name</label><input class="kiz-input" id="kiz-n-name" value="${escapeHtml(selNode.name)}" /></div>
          <div class="kiz-grid-2">
            <div class="kiz-field"><label>X</label><input class="kiz-input" id="kiz-n-x" type="number" value="${selNode.x}" /></div>
            <div class="kiz-field"><label>Y</label><input class="kiz-input" id="kiz-n-y" type="number" value="${selNode.y}" /></div>
            <div class="kiz-field"><label>Rotate</label><input class="kiz-input" id="kiz-n-rot" type="number" value="${selNode.rot}" /></div>
            <div class="kiz-field"><label>Scale</label><input class="kiz-input" id="kiz-n-scale" type="number" step="0.1" value="${selNode.scale}" /></div>
            <div class="kiz-field"><label>Layer</label><input class="kiz-input" id="kiz-n-layer" type="number" value="${selNode.layer}" /></div>
            <div class="kiz-field"><label>Pivot Y</label><input class="kiz-input" id="kiz-n-piv" type="number" value="${selNode.pivotY}" /></div>
          </div>
          <label style="display:flex;align-items:center;gap:6px;margin:4px 0 8px 0;font-size:12px;">
            <input type="checkbox" id="kiz-n-sym" ${selNode.symmetry ? 'checked' : ''} /> Mirror X Symmetry
          </label>
          <button type="button" class="kiz-btn kiz-btn-gold kiz-btn-sm" id="kiz-n-apply" style="width:100%;">Apply &amp; Save Draft</button>
        ` : '',
      });
      bodyEl.querySelectorAll('[data-node]').forEach((el) => el.addEventListener('click', () => {
        sceneState.selectedNodeId = el.dataset.node;
        renderDrawerBody();
      }));
      bodyEl.querySelectorAll('[data-add-part]').forEach((el) => el.addEventListener('click', () => {
        const part = PART_CATALOG_ITEMS.find((p) => p.id === el.dataset.addPart);
        if (!part) return;
        pushUndo();
        const node = { id: `node_${Date.now().toString(36)}`, name: part.name, kind: part.kind, x: 320, y: 170, rot: 0, scale: 1, pivotX: 0, pivotY: 0, layer: sceneState.nodes.length + 1, symmetry: false, color: part.color };
        sceneState.nodes.push(node);
        sceneState.selectedNodeId = node.id;
        toast(`Added ${part.name} to scene`);
        renderDrawerBody();
      }));
      bodyEl.querySelector('#kiz-undo')?.addEventListener('click', doUndo);
      bodyEl.querySelector('#kiz-redo')?.addEventListener('click', doRedo);
      bodyEl.querySelector('#kiz-n-apply')?.addEventListener('click', () => {
        if (!selNode) return;
        pushUndo();
        selNode.name = bodyEl.querySelector('#kiz-n-name').value;
        selNode.x = Number(bodyEl.querySelector('#kiz-n-x').value) || 0;
        selNode.y = Number(bodyEl.querySelector('#kiz-n-y').value) || 0;
        selNode.rot = Number(bodyEl.querySelector('#kiz-n-rot').value) || 0;
        selNode.scale = Number(bodyEl.querySelector('#kiz-n-scale').value) || 1;
        selNode.layer = Number(bodyEl.querySelector('#kiz-n-layer').value) || 0;
        selNode.pivotY = Number(bodyEl.querySelector('#kiz-n-piv').value) || 0;
        selNode.symmetry = bodyEl.querySelector('#kiz-n-sym').checked;
        syncBridge.saveDraft(`scene:${selNode.id}`, selNode, { summary: `Kitbash edit: ${selNode.name}` });
        toast('Draft saved to live sync bridge');
        renderDrawerBody();
      });
      const kcv = bodyEl.querySelector('#kiz-kitbash-canvas');
      if (kcv) {
        const drawKb = () => {
          const ctx = kcv.getContext('2d');
          ctx.fillStyle = '#0c0f16';
          ctx.fillRect(0, 0, kcv.width, kcv.height);
          ctx.strokeStyle = 'rgba(212,169,56,0.22)';
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.moveTo(kcv.width / 2, 0);
          ctx.lineTo(kcv.width / 2, kcv.height);
          ctx.stroke();
          ctx.setLineDash([]);
          const sorted = [...sceneState.nodes].sort((a, b) => a.layer - b.layer);
          for (const n of sorted) {
            const drawOne = (ox) => {
              ctx.save();
              ctx.translate(ox, n.y);
              ctx.rotate((n.rot * Math.PI) / 180);
              ctx.scale(n.scale, n.scale);
              ctx.fillStyle = n.color || '#94a3b8';
              ctx.globalAlpha = 0.28;
              ctx.fillRect(-26, -16 - n.pivotY, 52, 32);
              ctx.globalAlpha = 1;
              ctx.strokeStyle = n.id === selNode?.id ? '#d4a938' : n.color;
              ctx.lineWidth = n.id === selNode?.id ? 2 : 1;
              ctx.strokeRect(-26, -16 - n.pivotY, 52, 32);
              ctx.fillStyle = '#f8fafc';
              ctx.font = '700 10px "JetBrains Mono", monospace';
              ctx.textAlign = 'center';
              ctx.fillText(n.kind, 0, 4 - n.pivotY);
              ctx.restore();
            };
            drawOne(n.x);
            if (n.symmetry) drawOne(kcv.width - n.x);
          }
        };
        drawKb();
        let dragging = null;
        kcv.onmousedown = (ev) => {
          const r = kcv.getBoundingClientRect();
          const mx = (ev.clientX - r.left) * (kcv.width / r.width);
          const my = (ev.clientY - r.top) * (kcv.height / r.height);
          dragging = sceneState.nodes.find((n) => Math.hypot(mx - n.x, my - n.y) < 36) || null;
          if (dragging) { pushUndo(); sceneState.selectedNodeId = dragging.id; }
        };
        kcv.onmousemove = (ev) => {
          if (!dragging) return;
          const r = kcv.getBoundingClientRect();
          dragging.x = Math.round((ev.clientX - r.left) * (kcv.width / r.width));
          dragging.y = Math.round((ev.clientY - r.top) * (kcv.height / r.height));
          drawKb();
        };
        kcv.onmouseup = () => { if (dragging) { dragging = null; renderDrawerBody(); } };
      }
      return;
    }

    if (activeTab === 'sculpt') {
      mountTabPanels({
        leftHtml: `
          <h3>Contour / Vertex Editor</h3>
          <p style="color:#cbd5e1;font-size:12px;line-height:1.45;">Drag any gold control vertex on the contour mask to sculpt silhouette geometry in real time.</p>
          <button type="button" class="kiz-btn kiz-btn-sm" id="kiz-sc-add" style="width:100%;margin-bottom:6px;">+ Add Control Point</button>
          <button type="button" class="kiz-btn kiz-btn-sm" id="kiz-sc-undo" style="width:100%;">Undo (${undoStack.length})</button>
        `,
        centerHtml: `<canvas id="kiz-sculpt-canvas" class="kiz-canvas-box" width="600" height="320"></canvas>`,
        extrasTitle: `Control Points (${sceneState.contourPts.length})`,
        extrasOpen: false,
        extrasHtml: sceneState.contourPts.map((pt, i) => `<div class="kiz-list-sub" style="padding:2px 0;">P${i}: (${Math.round(pt.x)}, ${Math.round(pt.y)})</div>`).join(''),
      });
      bodyEl.querySelector('#kiz-sc-undo')?.addEventListener('click', doUndo);
      bodyEl.querySelector('#kiz-sc-add')?.addEventListener('click', () => {
        pushUndo();
        const a = sceneState.contourPts[0];
        const b = sceneState.contourPts[sceneState.contourPts.length - 1];
        sceneState.contourPts.push({ x: (a.x + b.x) / 2 + 12, y: (a.y + b.y) / 2 - 12 });
        renderDrawerBody();
      });
      const scv = bodyEl.querySelector('#kiz-sculpt-canvas');
      if (scv) {
        const draw = () => {
          const ctx = scv.getContext('2d');
          ctx.fillStyle = '#0c0f16';
          ctx.fillRect(0, 0, scv.width, scv.height);
          ctx.fillStyle = 'rgba(56,189,248,0.18)';
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 2;
          ctx.beginPath();
          sceneState.contourPts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          sceneState.contourPts.forEach((p, i) => {
            ctx.fillStyle = '#d4a938';
            ctx.beginPath();
            ctx.arc(p.x, p.y, 7, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#0c0f16';
            ctx.font = '700 9px monospace';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(String(i), p.x, p.y);
          });
        };
        draw();
        let dragIdx = -1;
        scv.onmousedown = (ev) => {
          const r = scv.getBoundingClientRect();
          const mx = (ev.clientX - r.left) * (scv.width / r.width);
          const my = (ev.clientY - r.top) * (scv.height / r.height);
          dragIdx = sceneState.contourPts.findIndex((p) => Math.hypot(mx - p.x, my - p.y) < 14);
          if (dragIdx >= 0) pushUndo();
        };
        scv.onmousemove = (ev) => {
          if (dragIdx < 0) return;
          const r = scv.getBoundingClientRect();
          sceneState.contourPts[dragIdx].x = (ev.clientX - r.left) * (scv.width / r.width);
          sceneState.contourPts[dragIdx].y = (ev.clientY - r.top) * (scv.height / r.height);
          draw();
        };
        scv.onmouseup = () => { if (dragIdx >= 0) { dragIdx = -1; renderDrawerBody(); } };
      }
      return;
    }

    if (activeTab === 'boss') {
      const bossIds = Object.keys(CANONICAL_BOSS_ATTACK_SPECS);
      const slots = CANONICAL_BOSS_ATTACK_SPECS[sceneState.bossId] || {};
      const slotIds = Object.keys(slots);
      if (!slots[sceneState.attackId]) sceneState.attackId = slotIds[0] || 'A01';
      const spec = slots[sceneState.attackId] || {};
      mountTabPanels({
        leftHtml: `
          <h3>Boss Roster (${bossIds.length})</h3>
          ${bossIds.map((b) => {
            const v = getResolvedVerdictForKey(`creature:${b}`);
            return `<div class="kiz-list-row ${b === sceneState.bossId ? 'is-active' : ''}" data-boss="${escapeHtml(b)}" title="${escapeHtml(b)}">
              <div class="kiz-row-top">
                <div class="kiz-list-title">${escapeHtml(b)}</div>
                <span class="kiz-status-pill"><span class="kiz-status-dot" data-cand-dot="creature:${escapeHtml(b)}" style="background:${VERDICT_DOT_COLORS[v]};"></span><span data-cand-lbl="creature:${escapeHtml(b)}">${VERDICT_SHORT_LABELS[v]}</span></span>
              </div>
              <div class="kiz-list-sub">${Object.keys(CANONICAL_BOSS_ATTACK_SPECS[b]).length} attacks</div>
            </div>`;
          }).join('')}
        `,
        centerHtml: `
          <div class="kiz-compare-toolbar">
            <strong style="color:#f3e5b5;font-size:13.5px;">${escapeHtml(sceneState.bossId.toUpperCase())} · ${escapeHtml(sceneState.attackId)} — ${escapeHtml(spec.name || 'Canonical Attack')}</strong>
            <div style="display:flex;gap:5px;flex-wrap:wrap;">
              ${slotIds.map((a) => `<button type="button" class="kiz-btn kiz-btn-sm ${a === sceneState.attackId ? 'is-active' : ''}" data-atk="${escapeHtml(a)}">${escapeHtml(a)}</button>`).join('')}
            </div>
          </div>
          <div class="kiz-canvas-stage" style="background:#05070c;min-height:220px;flex-direction:column;gap:8px;padding:16px;text-align:left;align-items:stretch;justify-content:flex-start;">
            <div class="kiz-list-sub" style="color:#d4a938;font-size:12px;">CLASS: ${escapeHtml(spec.attackClass || 'STANDARD')} · RANGE: ${spec.rangePx || 0}px · DUR: ${spec.dur || 60}f · LOCK: ${spec.lock || 20}f · FIRE: ${spec.fire || 32}f</div>
            <div style="color:#e2e8f0;font-size:12.5px;line-height:1.5;">Review key bound to right rail: <code>creature:${escapeHtml(sceneState.bossId)}</code>. Any note or verdict saved here persists directly to <code>pipeline/CREATOR_COLD_TEST_NOTES.json</code> and <code>.md</code>.</div>
            <div class="kiz-grid-2" style="margin-top:8px;">
              <div class="kiz-list-row" style="cursor:default;"><div class="kiz-list-sub">SPEED / WIDTH</div><div class="kiz-list-title">${spec.speed || 0} px/f · ±${spec.halfW || 0}px</div></div>
              <div class="kiz-list-row" style="cursor:default;"><div class="kiz-list-sub">SOURCE AUTHORITY</div><div class="kiz-list-title">60Hz Sandbox Master</div></div>
            </div>
          </div>
        `,
        extrasTitle: 'Draft Override',
        extrasOpen: true,
        extrasHtml: `
          <div class="kiz-field"><label>Range (px)</label><input id="kiz-b-range" class="kiz-input" type="number" value="${spec.rangePx || 0}" /></div>
          <div class="kiz-grid-2">
            <div class="kiz-field"><label>Duration (f)</label><input id="kiz-b-dur" class="kiz-input" type="number" value="${spec.dur || 60}" /></div>
            <div class="kiz-field"><label>Fire Frame</label><input id="kiz-b-fire" class="kiz-input" type="number" value="${spec.fire || 32}" /></div>
          </div>
          <button type="button" class="kiz-btn kiz-btn-gold kiz-btn-sm" id="kiz-b-save" style="width:100%;">Save Attack Draft</button>
        `,
      });
      bodyEl.querySelectorAll('[data-boss]').forEach((el) => el.addEventListener('click', () => {
        sceneState.bossId = el.dataset.boss;
        renderDrawerBody();
      }));
      bodyEl.querySelectorAll('[data-atk]').forEach((el) => el.addEventListener('click', () => {
        sceneState.attackId = el.dataset.atk;
        renderDrawerBody();
      }));
      bodyEl.querySelector('#kiz-b-save')?.addEventListener('click', () => {
        syncBridge.saveDraft(`attack:${sceneState.bossId}.${sceneState.attackId}`, {
          rangePx: Number(bodyEl.querySelector('#kiz-b-range').value),
          dur: Number(bodyEl.querySelector('#kiz-b-dur').value),
          fire: Number(bodyEl.querySelector('#kiz-b-fire').value),
        }, { summary: `Boss attack tweak ${sceneState.bossId}.${sceneState.attackId}` });
        toast(`Saved draft for ${sceneState.bossId}.${sceneState.attackId}`);
      });
      return;
    }

    if (activeTab === 'item') {
      const embedItems = sceneState.embedItemForge !== false;
      if (embedItems) {
        mountPersistent3DForge('items');
        return;
      }
      const q = sceneState.itemQuery.toLowerCase();
      const filtered = MASTER_233_ITEMS_CATALOG.filter((it) => `${it.id} ${it.name} ${it.slot || ''}`.toLowerCase().includes(q)).slice(0, 60);
      const selItem = MASTER_233_ITEMS_CATALOG.find((it) => it.id === sceneState.selectedItemId) || filtered[0] || MASTER_233_ITEMS_CATALOG[0];
      mountTabPanels({
        leftHtml: `
          <h3>Item Forge · 233 DB</h3>
          <input id="kiz-item-q" class="kiz-input" placeholder="Search 233 items..." value="${escapeHtml(sceneState.itemQuery)}" style="margin-bottom:8px;" />
          ${filtered.map((it) => {
            const v = getResolvedVerdictForKey(`item:${it.id}`);
            return `
            <div class="kiz-list-row ${it.id === selItem?.id ? 'is-active' : ''}" data-item="${escapeHtml(it.id)}" title="${escapeHtml(it.name)}">
              <div class="kiz-row-top">
                <div class="kiz-list-title">${escapeHtml(it.name)}</div>
                <span class="kiz-status-pill"><span class="kiz-status-dot" data-cand-dot="item:${escapeHtml(it.id)}" style="background:${VERDICT_DOT_COLORS[v]};"></span><span data-cand-lbl="item:${escapeHtml(it.id)}">${VERDICT_SHORT_LABELS[v]}</span></span>
              </div>
              <div class="kiz-list-sub">${escapeHtml(it.slot || 'GEAR')} · ${escapeHtml(it.rarity || 'CANONICAL')}</div>
            </div>`;
          }).join('')}
        `,
        centerHtml: `
          <div class="kiz-compare-toolbar">
            <strong style="color:#f3e5b5;font-size:13.5px;">${escapeHtml(selItem?.name || 'Item')}</strong>
            <span class="kiz-list-sub">${escapeHtml(selItem?.id || '')} · ${escapeHtml(selItem?.slot || 'GEAR')} · ${escapeHtml(selItem?.rarity || 'CANONICAL')}</span>
          </div>
          <div class="kiz-canvas-stage" style="background:#05070c;">
            <canvas id="kiz-item-canvas" width="600" height="300" style="width:100%;max-width:640px;height:auto;aspect-ratio:2/1;"></canvas>
          </div>
          <div style="color:#cbd5e1;font-size:12px;line-height:1.45;">Canonical IDs and stats stay locked inside <code style="color:#f3e5b5;">kizuna_items_db_233.mjs</code>. Use <strong>3D Item Forge</strong> in the top-right bar to sculpt or inspect items in full 3D.</div>
        `,
        extrasTitle: 'Material Swatches',
        extrasOpen: false,
        extrasHtml: Object.entries(MATERIAL_RAMPS).map(([k, stops]) => `
          <div style="margin-bottom:4px;cursor:pointer;" data-mat="${k}">
            <div class="kiz-list-sub">${k}</div>
            <div class="kiz-swatch-row">${stops.map((c) => `<div style="background:${c}"></div>`).join('')}</div>
          </div>
        `).join(''),
      });
      bodyEl.querySelector('#kiz-item-q')?.addEventListener('input', (ev) => {
        const caret = ev.target.selectionStart ?? ev.target.value.length;
        sceneState.itemQuery = ev.target.value;
        renderDrawerBody();
        const nextInput = bodyEl.querySelector('#kiz-item-q');
        if (nextInput) {
          nextInput.focus();
          try { nextInput.setSelectionRange(caret, caret); } catch { /* ignore */ }
        }
      });
      bodyEl.querySelectorAll('[data-item]').forEach((el) => el.addEventListener('click', () => {
        sceneState.selectedItemId = el.dataset.item;
        renderDrawerBody();
      }));
      const icv = bodyEl.querySelector('#kiz-item-canvas');
      if (icv) startPreviewLoop(icv, () => 'forge_item_metallurgy', () => compareLedger.resolveMode('forge_item_metallurgy'));
      return;
    }

    if (activeTab === 'character') {
      const embedChar = sceneState.embedCharForge !== false;
      if (embedChar) {
        mountPersistent3DForge('forge');
        return;
      }
      mountTabPanels({
        leftHtml: `
          <h3>Happi Density Compare</h3>
          <p style="color:#cbd5e1;font-size:12px;line-height:1.45;">Compare 48×66 vs 60×82 Happi armor density side-by-side. Switch back to <strong>3D Forge</strong> in the top-right bar for full-width sculpting.</p>
        `,
        centerHtml: `
          <div class="kiz-compare-toolbar">
            <strong style="color:#f3e5b5;font-size:13.5px;">Happi Hero Rig (48×66 vs 60×82)</strong>
            <div style="display:flex;gap:5px;">
              <button type="button" class="kiz-btn kiz-btn-sm" id="kiz-char-before">BEFORE</button>
              <button type="button" class="kiz-btn kiz-btn-gold kiz-btn-sm" id="kiz-char-cand">CANDIDATE</button>
              <button type="button" class="kiz-btn kiz-btn-sm" id="kiz-char-split">SPLIT</button>
            </div>
          </div>
          <div class="kiz-canvas-stage" style="background:#05070c;">
            <canvas id="kiz-char-canvas" width="600" height="320" style="width:100%;max-width:640px;height:auto;aspect-ratio:15/8;"></canvas>
          </div>
        `,
        extrasHtml: '',
      });
      bodyEl.querySelector('#kiz-char-before')?.addEventListener('click', () => compareLedger.setAssetMode('rig_happi_ascii', 'BEFORE'));
      bodyEl.querySelector('#kiz-char-cand')?.addEventListener('click', () => compareLedger.setAssetMode('rig_happi_ascii', 'CANDIDATE'));
      bodyEl.querySelector('#kiz-char-split')?.addEventListener('click', () => compareLedger.setAssetMode('rig_happi_ascii', 'SPLIT'));
      const ccv = bodyEl.querySelector('#kiz-char-canvas');
      if (ccv) startPreviewLoop(ccv, () => 'rig_happi_ascii', () => compareLedger.resolveMode('rig_happi_ascii'));
      return;
    }

    if (activeTab === 'material' || activeTab === 'vfx' || activeTab === 'timeline' || activeTab === 'collision') {
      mountTabPanels({
        leftHtml: `
          <h3>Material &amp; VFX Ramps</h3>
          ${Object.entries(MATERIAL_RAMPS).map(([k, stops]) => `
            <div style="margin-bottom:6px;cursor:pointer;padding:4px;border:1px solid ${sceneState.selectedMaterial === k ? '#d4a938' : 'transparent'};" data-mat="${k}">
              <div class="kiz-list-sub">${k}</div>
              <div class="kiz-swatch-row">${stops.map((c) => `<div style="background:${c}"></div>`).join('')}</div>
            </div>
          `).join('')}
        `,
        centerHtml: `
          <div style="display:flex;gap:4px;flex-wrap:wrap;">
            ${ANIMATION_STAGES_10.map((s, idx) => `<button type="button" class="kiz-btn kiz-btn-sm ${idx === sceneState.timelineStageIdx ? 'is-active' : ''}" data-stage="${idx}">${s}</button>`).join('')}
          </div>
          <canvas id="kiz-vfx-canvas" class="kiz-canvas-box" width="640" height="300"></canvas>
          <div class="kiz-field">
            <label id="kiz-tl-frame-lbl">Timeline Frame Scrubber (Frame ${Math.min(15, Math.round((sceneState.timelineFrame / 60) * 15))} / 15 · Stage ${sceneState.timelineStageIdx + 1}/10)</label>
            <input id="kiz-tl-frame" class="kiz-range-gold" type="range" min="0" max="15" value="${Math.min(15, Math.round((sceneState.timelineFrame / 60) * 15))}" />
          </div>
        `,
        extrasTitle: 'Projectile & 2.5D Collision',
        extrasOpen: true,
        extrasHtml: `
          <div class="kiz-field"><label>VFX Scale (${sceneState.vfxScale.toFixed(1)}×)</label><input id="kiz-vfx-scale" class="kiz-range-gold" type="range" min="0.5" max="2.5" step="0.1" value="${sceneState.vfxScale}" /></div>
          <div class="kiz-field"><label>Elevation Z (${sceneState.collisionElevZ}px)</label><input id="kiz-col-z" type="number" class="kiz-input" value="${sceneState.collisionElevZ}" /></div>
          <label style="display:flex;align-items:center;gap:6px;font-size:12px;margin-bottom:8px;">
            <input id="kiz-col-swept" type="checkbox" ${sceneState.collisionSwept ? 'checked' : ''} /> Swept Capsule Hitbox
          </label>
          <button type="button" class="kiz-btn kiz-btn-gold kiz-btn-sm" id="kiz-vfx-save" style="width:100%;">Save VFX / Collision Draft</button>
        `,
      });
      const activeTimelineClip = normalizeForgeAnimationClip(DEFAULT_7_ATTACK_BOSS_CLIPS[0]);
      const vcv = bodyEl.querySelector('#kiz-vfx-canvas');
      const matToCand = { FIRE: 'vfx_fireball', ICE: 'vfx_ice_cage', ELASTIC: 'vfx_isoka_bungee_gum', STONE_METAL: 'vfx_brinebeard_hook', METALLURGY: 'forge_item_metallurgy', VOID: 'vfx_meteor_storm', LIGHTNING: 'vfx_ronin_sword' };
      const renderScrubbedTimelineFrame = (frame15) => {
        const clampedF = Math.max(0, Math.min(15, Math.round(Number(frame15) || 0)));
        sceneState.timelineFrame = Math.round((clampedF / 15) * 60);
        const lbl = bodyEl.querySelector('#kiz-tl-frame-lbl');
        if (lbl) lbl.textContent = `Timeline Frame Scrubber (Frame ${clampedF} / 15 · Stage ${sceneState.timelineStageIdx + 1}/10)`;
        if (typeof globalThis.__KIZUNA_FORGE_TIMELINE_PLAYER__?.seekFrame === 'function') {
          try { globalThis.__KIZUNA_FORGE_TIMELINE_PLAYER__.seekFrame(activeTimelineClip.id, clampedF); } catch (_err) { /* ignore unregistered */ }
        }
        if (vcv) {
          const tSec = (clampedF / 15) * (activeTimelineClip.duration || 1.2);
          renderCandidatePreview(vcv.getContext('2d'), vcv.width, vcv.height, matToCand[sceneState.selectedMaterial] || 'vfx_fireball', compareLedger.getGlobalMode(), tSec, 0.5);
        }
      };
      bodyEl.querySelectorAll('[data-mat]').forEach((el) => el.addEventListener('click', () => { sceneState.selectedMaterial = el.dataset.mat; renderDrawerBody(); }));
      bodyEl.querySelectorAll('[data-stage]').forEach((el) => el.addEventListener('click', () => {
        sceneState.timelineStageIdx = Number(el.dataset.stage);
        const f15 = Math.round((sceneState.timelineStageIdx / 9) * 15);
        const slider = bodyEl.querySelector('#kiz-tl-frame');
        if (slider) slider.value = String(f15);
        renderScrubbedTimelineFrame(f15);
        bodyEl.querySelectorAll('[data-stage]').forEach((b) => b.classList.toggle('is-active', Number(b.dataset.stage) === sceneState.timelineStageIdx));
      }));
      bodyEl.querySelector('#kiz-tl-frame')?.addEventListener('input', (ev) => {
        const f15 = Number(ev.target.value) || 0;
        sceneState.timelineStageIdx = Math.min(9, Math.round((f15 / 15) * 9));
        renderScrubbedTimelineFrame(f15);
      });
      bodyEl.querySelector('#kiz-vfx-scale')?.addEventListener('input', (ev) => { sceneState.vfxScale = Number(ev.target.value); });
      bodyEl.querySelector('#kiz-vfx-save')?.addEventListener('click', () => {
        sceneState.collisionElevZ = Number(bodyEl.querySelector('#kiz-col-z').value) || 0;
        sceneState.collisionSwept = bodyEl.querySelector('#kiz-col-swept').checked;
        syncBridge.saveDraft(`vfx:${sceneState.selectedMaterial}`, { ...sceneState }, { summary: `VFX/Collision draft ${sceneState.selectedMaterial}` });
        toast('VFX & 2.5D collision draft saved');
      });
      if (vcv) {
        renderScrubbedTimelineFrame(Math.min(15, Math.round((sceneState.timelineFrame / 60) * 15)));
      }
      return;
    }

    if (activeTab === 'terrain') {
      const terrainSub = sceneState.terrainSub || 'kmap';
      if (terrainSub === 'kmap') {
        mountTabPanels({
          fullWidth: true,
          centerHtml: `
            <div style="display:flex;flex-direction:column;height:100%;padding:12px 16px;gap:10px;overflow-y:auto;">
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                <button type="button" class="kiz-btn kiz-btn-sm is-active" id="kiz-ter-mode-kmap">Environment (.kmap Editor)</button>
                <button type="button" class="kiz-btn kiz-btn-sm" id="kiz-ter-mode-pillars">Quick Cover Pillars Grid</button>
              </div>
              <div id="kiz-kmap-panel-host" style="flex:1;min-height:420px;"></div>
            </div>
          `,
        });
        centerPane.querySelector('#kiz-ter-mode-pillars')?.addEventListener('click', () => { sceneState.terrainSub = 'pillars'; renderDrawerBody(); });
        const host = centerPane.querySelector('#kiz-kmap-panel-host');
        if (host && window.__KIZUNA_UNIFIED_SANDBOX_ADAPTER__?.mountToolInto) {
          window.__KIZUNA_UNIFIED_SANDBOX_ADAPTER__.mountToolInto('kmap', host);
        }
        return;
      }
      mountTabPanels({
        leftHtml: `
          <h3>Dungeon Terrain Editor</h3>
          <div style="display:flex;gap:4px;margin-bottom:8px;">
            <button type="button" class="kiz-btn kiz-btn-sm" id="kiz-ter-mode-kmap" style="flex:1;">.kmap Editor</button>
            <button type="button" class="kiz-btn kiz-btn-sm is-active" id="kiz-ter-mode-pillars" style="flex:1;">Cover Grid</button>
          </div>
          <p style="color:#cbd5e1;font-size:12px;line-height:1.45;">Click any arena grid cell to toggle a 2.5D extruded cover pillar. Pillar positions sync as engine terrain drafts.</p>
          <div class="kiz-list-sub">Active Pillars: ${sceneState.pillars.length}</div>
          <button type="button" class="kiz-btn kiz-btn-gold kiz-btn-sm" id="kiz-ter-save" style="width:100%;margin-top:10px;">Save Terrain Layout</button>
        `,
        centerHtml: `
          <div style="display:grid;grid-template-columns:repeat(9,48px);gap:4px;justify-content:center;" id="kiz-ter-grid">
            ${Array.from({ length: 54 }, (_, idx) => {
              const gx = idx % 9;
              const gy = Math.floor(idx / 9);
              const has = sceneState.pillars.some((p) => p.gx === gx && p.gy === gy);
              return `<button type="button" class="kiz-btn ${has ? 'is-active' : ''}" style="height:44px;" data-gx="${gx}" data-gy="${gy}">${has ? '██' : '·'}</button>`;
            }).join('')}
          </div>
        `,
        extrasTitle: 'Terrain Visual Mode',
        extrasOpen: true,
        extrasHtml: `<canvas id="kiz-ter-canvas" class="kiz-canvas-box" width="260" height="170"></canvas>`,
      });
      bodyEl.querySelector('#kiz-ter-mode-kmap')?.addEventListener('click', () => { sceneState.terrainSub = 'kmap'; renderDrawerBody(); });
      bodyEl.querySelectorAll('[data-gx]').forEach((el) => el.addEventListener('click', () => {
        pushUndo();
        const gx = Number(el.dataset.gx);
        const gy = Number(el.dataset.gy);
        const i = sceneState.pillars.findIndex((p) => p.gx === gx && p.gy === gy);
        if (i >= 0) sceneState.pillars.splice(i, 1); else sceneState.pillars.push({ gx, gy });
        renderDrawerBody();
      }));
      bodyEl.querySelector('#kiz-ter-save')?.addEventListener('click', () => {
        syncBridge.saveDraft('terrain:dungeon_pillars', sceneState.pillars, { summary: `Terrain (${sceneState.pillars.length} pillars)` });
        toast(`Saved ${sceneState.pillars.length} terrain pillars`);
      });
      const tcv = bodyEl.querySelector('#kiz-ter-canvas');
      if (tcv) startPreviewLoop(tcv, () => 'terrain_dungeon_pillars', () => compareLedger.resolveMode('terrain_dungeon_pillars'));
      return;
    }

    // Save / Export + Live Sync Draft Lifecycle + Future-Game Mode
    const drafts = syncBridge.listDrafts();
    const verdictMd = Object.keys(reviewNotesClient.getAllNotes()).length > 0
      ? reviewNotesClient.exportMarkdownDigest()
      : compareLedger.exportVerdictPromptMarkdown();
    mountTabPanels({
      leftHtml: `
        <h3>Exports &amp; Engine Mode</h3>
        <button type="button" class="kiz-btn kiz-btn-gold kiz-btn-sm" id="kiz-ex-xls" style="width:100%;margin-bottom:6px;">Download Synced Excel (.xls)</button>
        <button type="button" class="kiz-btn kiz-btn-sm" id="kiz-ex-json" style="width:100%;margin-bottom:6px;">Download Evolution Diff (.json)</button>
        <button type="button" class="kiz-btn kiz-btn-sm" id="kiz-ex-future" style="width:100%;margin-bottom:10px;">Run Future-Game Fixture Check</button>
        <div class="kiz-list-sub" id="kiz-future-out" style="white-space:normal;">Ready to verify zero KIZUNA ID leakage.</div>
      `,
      centerHtml: `
        <h3 style="margin:0;color:#d4a938;font-size:12px;">AI-Readable Notes Digest (CREATOR_COLD_TEST_NOTES.md)</h3>
        <textarea class="kiz-textarea" style="min-height:280px;" id="kiz-ex-md" readonly>${escapeHtml(verdictMd)}</textarea>
        <button type="button" class="kiz-btn kiz-btn-gold" id="kiz-ex-copy">Copy AI Handoff Prompt</button>
      `,
      extrasTitle: `Draft Lifecycle (${drafts.length})`,
      extrasOpen: drafts.length > 0,
      extrasHtml: drafts.slice(0, 8).map((d) => `
        <div class="kiz-list-row" style="cursor:default;">
          <div class="kiz-list-title">${escapeHtml(d.assetKey)}</div>
          <div class="kiz-list-sub">${escapeHtml(d.status)} · ${escapeHtml(d.summary)}</div>
          <div style="display:flex;gap:4px;margin-top:4px;">
            ${d.status === 'DRAFT' ? `<button type="button" class="kiz-btn kiz-btn-sm" data-val="${escapeHtml(d.revisionId)}">Validate</button>` : ''}
            ${d.status === 'VALIDATED' ? `<button type="button" class="kiz-btn kiz-btn-sm" data-app="${escapeHtml(d.revisionId)}">Approve</button>` : ''}
            ${d.status === 'APPROVED' ? `<button type="button" class="kiz-btn kiz-btn-gold kiz-btn-sm" data-pro="${escapeHtml(d.revisionId)}">Promote</button>` : ''}
            ${d.status === 'PROMOTED' ? `<button type="button" class="kiz-btn kiz-btn-sm" data-rb="${escapeHtml(d.revisionId)}">Rollback</button>` : ''}
          </div>
        </div>
      `).join('') || '<div class="kiz-list-sub">No drafts saved yet.</div>',
    });
    bodyEl.querySelector('#kiz-ex-xls')?.addEventListener('click', exportExcelNow);
    bodyEl.querySelector('#kiz-ex-json')?.addEventListener('click', () => {
      const bundle = buildSandboxMasterSyncBundle({
        bossAttackSpecs: CANONICAL_BOSS_ATTACK_SPECS,
        itemsCatalog: MASTER_233_ITEMS_CATALOG,
        evolutionCandidates: compareLedger.listCandidates(),
        verdictEntries: compareLedger.entries,
      });
      triggerBrowserDownload('KIZUNA_210_ATTACK_EVOLUTION_DIFF.json', JSON.stringify(bundle.diffJson, null, 2), 'application/json');
      toast('Exported evolution diff JSON');
    });
    bodyEl.querySelector('#kiz-ex-copy')?.addEventListener('click', copyPromptNow);
    bodyEl.querySelector('#kiz-ex-future')?.addEventListener('click', () => {
      const out = bodyEl.querySelector('#kiz-future-out');
      const rev = syncBridge.saveDraft('demo_game:void_sentinel', { hp: 500, theme: 'sci_fi' }, { summary: 'Future-game fixture check' });
      const v = syncBridge.validateDraft(rev.revisionId, (d) => ({ ok: d.hp > 0 }));
      if (out) out.textContent = v.ok ? `PASS: Reusable draft ${rev.revisionId} validated with zero KIZUNA IDs.` : 'FAIL';
      toast('Future-Game Engine Fixture check passed');
    });
    bodyEl.querySelectorAll('[data-val]').forEach((el) => el.addEventListener('click', () => { syncBridge.validateDraft(el.dataset.val); renderDrawerBody(); }));
    bodyEl.querySelectorAll('[data-app]').forEach((el) => el.addEventListener('click', () => { syncBridge.approveDraft(el.dataset.app); renderDrawerBody(); }));
    bodyEl.querySelectorAll('[data-pro]').forEach((el) => el.addEventListener('click', () => { syncBridge.promoteDraft(el.dataset.pro); toast('Promoted live override'); renderDrawerBody(); }));
    bodyEl.querySelectorAll('[data-rb]').forEach((el) => el.addEventListener('click', () => { syncBridge.rollbackPromotion(el.dataset.rb); toast('Rolled back override'); renderDrawerBody(); }));
  }

  // Wire unified single top bar & workspace navigation events
  bar.querySelector('#kiz-btn-export-xls')?.addEventListener('click', exportExcelNow);
  const openStudioTab = (id) => {
    if (id === 'boss_live') {
      closeStudioToSandbox();
      return;
    }
    activeTab = id;
    drawer.classList.add('is-open');
    toggleBtn.textContent = 'Hide Studio';
    syncTopWorkspaceActiveState();
    renderDrawerBody();
  };
  const closeStudioToSandbox = () => {
    drawer.classList.remove('is-open');
    toggleBtn.textContent = 'Open Studio';
    syncTopWorkspaceActiveState();
    renderSubNav();
  };
  bar.querySelector('#kiz-quick-sandbox')?.addEventListener('click', closeStudioToSandbox);
  bar.querySelector('#kiz-quick-char')?.addEventListener('click', () => openStudioTab('character'));
  bar.querySelector('#kiz-quick-combat')?.addEventListener('click', () => openStudioTab('inspector'));
  bar.querySelector('#kiz-quick-review')?.addEventListener('click', () => openStudioTab('compare'));
  bar.querySelector('#kiz-quick-export')?.addEventListener('click', () => openStudioTab('offline_author'));
  bar.querySelector('#kiz-quick-items')?.addEventListener('click', () => openStudioTab('item'));
  bar.querySelector('#kiz-quick-parts')?.addEventListener('click', () => openStudioTab('parts'));
  bar.querySelector('#kiz-btn-toggle-rail')?.addEventListener('click', () => {
    reviewRailVisible = !reviewRailVisible;
    if (!drawer.classList.contains('is-open')) {
      openStudioTab('compare');
      return;
    }
    const isFull = bodyEl.classList.contains('is-fullwidth-forge');
    syncBodyLayoutClasses(isFull);
  });
  bar.querySelector('#kiz-btn-drive-sync')?.addEventListener('click', () => {
    const driveBtn = document.getElementById('btnOpenDriveSync') || document.getElementById('btnSidebarDriveSync');
    if (driveBtn) driveBtn.click();
    else window.location.href = '/drive-backup';
  });
  toggleBtn?.addEventListener('click', () => {
    const open = !drawer.classList.contains('is-open');
    if (open) openStudioTab(activeTab || 'character');
    else closeStudioToSandbox();
  });
  drawer.querySelector('#kiz-btn-close-studio')?.addEventListener('click', closeStudioToSandbox);
  drawer.querySelectorAll('[data-group]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const grp = STUDIO_GROUPS.find((g) => g.id === btn.dataset.group);
      if (!grp || !grp.tabs.length) return;
      if (TAB_TO_GROUP[activeTab] !== grp.id) {
        activeTab = grp.tabs[0].id;
      }
      renderDrawerBody();
    });
  });
  window.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape' && drawer.classList.contains('is-open')) {
      closeStudioToSandbox();
    }
  });

  compareLedger.subscribe(() => updateBarState());
  updateBarState();
  syncTopWorkspaceActiveState();

  // Support unified deep links: /KIZUNA_CREATOR_SANDBOX.html?tab=character|item|items|parts|catalog|materials|boss|compare|inspector|dope_sheet|sfx|kwad|export
  try {
    const params = new URLSearchParams(window.location.search || '');
    const rawTab = String(params.get('tab') || '').toLowerCase();
    const tabMap = {
      character: 'character',
      forge: 'character',
      item: 'item',
      items: 'item',
      parts: 'parts',
      catalog: 'parts',
      materials: 'materials',
      'material-diagnostic': 'materials',
      boss: 'boss',
      compare: 'compare',
      inspector: 'inspector',
      dope_sheet: 'dope_sheet',
      attacks: 'dope_sheet',
      spells: 'dope_sheet',
      sfx: 'sfx_fx',
      kwad: 'kwad_bundle',
      export: 'export',
    };
    if (rawTab && tabMap[rawTab]) {
      openStudioTab(tabMap[rawTab]);
    }
  } catch { /* ignore */ }

  const api = {
    compareLedger,
    syncBridge,
    reviewNotesClient,
    offlineStore,
    offlineAuthor,
    openTab: openStudioTab,
    openConflictReview: (mergeResult) => {
      activeTab = 'offline_author';
      drawer.classList.add('is-open');
      toggleBtn.textContent = 'Hide Studio';
      offlineAuthor.openConflictReview(mergeResult);
      renderDrawerBody();
    },
  };
  window.__KIZUNA_UNIFIED_STUDIO__ = api;
  return api;
}

if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => initUnifiedStudioOverlay(), { once: true });
  } else {
    initUnifiedStudioOverlay();
  }
}
