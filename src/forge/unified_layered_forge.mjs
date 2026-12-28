/**
 * KIZUNA Unified Non-Destructive Layered Forge & Studio Workspace
 *
 * Extends KIZUNA_CREATOR_SANDBOX.html non-destructively (preserving its SHA-256 lock)
 * into a 10-mode, 5-zone asset creation environment:
 *   Boss · Character · Item · Weapon · Environment/Prop · Material · Elemental VFX ·
 *   Animation · Collision/Telegraph · Playtest
 *
 * Zero bare 'three' imports in browser context; delegates real 3D-to-ASCII baking
 * to /api/forge/layers/bake while maintaining full undo/redo, autosave recovery,
 * VFX 8-phase curve preview, CMP-22 collision parity, and playable mini-arena harness.
 */
import { drawRadialWavefront, resolveRadialMaterialProfile } from '../game/radial_wavefront_grammar.mjs';

export const UNIFIED_FORGE_MODES = Object.freeze([
  { id: 'boss', label: 'Boss' },
  { id: 'character', label: 'Character' },
  { id: 'item', label: 'Item' },
  { id: 'weapon', label: 'Weapon' },
  { id: 'environment', label: 'Environment' },
  { id: 'material', label: 'Material' },
  { id: 'vfx', label: 'Elemental VFX' },
  { id: 'animation', label: 'Animation' },
  { id: 'collision', label: 'Collision' },
  { id: 'playtest', label: 'Playtest' },
]);

export const FORGE_14_MATERIALS = Object.freeze([
  { id: 'metal', label: 'Steel', hex: '#94a3b8' },
  { id: 'gold', label: 'Gold', hex: '#eab308' },
  { id: 'cloth', label: 'Cloth', hex: '#dc2626' },
  { id: 'skin', label: 'Skin', hex: '#f3c6b2' },
  { id: 'armor', label: 'Armor', hex: '#64748b' },
  { id: 'chitin', label: 'Chitin', hex: '#6d28d9' },
  { id: 'flame', label: 'Flame', hex: '#f97316' },
  { id: 'ice', label: 'Ice', hex: '#38bdf8' },
  { id: 'void', label: 'Void', hex: '#a855f7' },
  { id: 'poison', label: 'Poison', hex: '#4ade80' },
  { id: 'stone', label: 'Stone', hex: '#647082' },
  { id: 'crystal', label: 'Crystal', hex: '#22d3ee' },
  { id: 'obsidian', label: 'Obsidian', hex: '#333b4d' },
  { id: 'wood', label: 'Wood', hex: '#855836' },
]);

export const VFX_8_PHASES = Object.freeze([
  'FORMATION',
  'COMPRESSION',
  'RELEASE',
  'EXPANDING_WAVEFRONT',
  'CONTACT',
  'RESIDUE',
  'RECOVERY',
  'DISSIPATION',
]);

export const BLADE_SHAPES = Object.freeze([
  'curved_katana',
  'broad_greatsword',
  'wavy_flamberge',
  'twin_fang',
  'serrated_cleaver',
  'needle_rapier',
  'crescent_scimitar',
  'runic_claymore',
  'glacial_crystal',
]);

export const GUARD_STYLES = Object.freeze([
  'horned_barbed',
  'winged_dragon',
  'cruciform',
  'ring_tsuba',
  'basket_cage',
  'split_fang',
  'none',
]);

export const POMMEL_STYLES = Object.freeze([
  'crystal_hex',
  'weighted_disk',
  'spiked_crown',
  'claw_fang',
]);

const AUTOSAVE_KEY = 'kizuna_layered_forge_autosave_v1';

function deepClone(v) {
  return JSON.parse(JSON.stringify(v));
}

export function createLayeredForgeDocument(assetId = 'ronin', mode = 'boss') {
  return {
    schema: 'KIZUNA_LAYERED_FORGE_V1',
    assetId: String(assetId || 'ronin').toLowerCase(),
    displayName: `${String(assetId || 'ronin').toUpperCase()} [Layered Forge]`,
    mode: UNIFIED_FORGE_MODES.some((m) => m.id === mode) ? mode : 'boss',
    attackId: 'A01',
    frameIdx: 7,
    poseBucket: 'idle', // 'idle' | 'windup' | 'active'
    pigmentQuality: 'enhanced', // 'raw' | 'enhanced'
    abCompare: false,
    targetRole: 'guard', // 'blade' | 'guard' | 'grip' | 'pommel' | 'all'
    layers: [
      { id: 'layer_base', type: 'base', label: 'Base Canonical Asset', locked: true, visible: true },
      { id: 'layer_kitbash', type: 'kitbash', label: 'Kitbash & Sub-Components', locked: false, visible: true },
      { id: 'layer_sculpt', type: 'sculpt', label: 'Vertex/Contour Sculpt Deltas', locked: false, visible: true },
      { id: 'layer_paint', type: 'paint', label: '14-Material Surface Paint', locked: false, visible: true },
      { id: 'layer_vfx', type: 'vfx', label: '8-Phase Elemental VFX', locked: false, visible: true },
    ],
    kitbash: {
      bladeShape: 'curved_katana',
      guardStyle: 'horned_barbed',
      gripStyle: 'wrapped_leather',
      pommelStyle: 'crystal_hex',
      bladeLen: 1.15,
      bladeWidth: 1.08,
      guardWidth: 1.12,
      gripLen: 1.08,
      offset: [0, 0, 0],
      rotation: [0, 0, 0],
      scale: [1, 1, 1],
    },
    sculpt: {
      guardFlare: 0,
      tipTaper: 0,
      spineBow: 0,
      brushRadius: 0.25,
      strokes: [],
    },
    surfacePaint: [],
    activeBrush: {
      tool: 'material', // 'material' | 'sculpt'
      materialId: 'gold',
      hex: '#eab308',
    },
    vfx: {
      element: 'flame',
      phaseIndex: 3,
      spokeCount: 14,
      jaggedness: 0.09,
      durationFrames: 42,
      maxRadius: 150,
    },
  };
}

export function createForgeHistoryController(initialDoc = createLayeredForgeDocument()) {
  const stack = [{ label: 'Initial Base', snapshot: deepClone(initialDoc) }];
  let cursor = 0;

  return {
    getCurrent: () => deepClone(stack[cursor].snapshot),
    getCursor: () => cursor,
    getLength: () => stack.length,
    canUndo: () => cursor > 0,
    canRedo: () => cursor < stack.length - 1,
    list: () => stack.map((item, idx) => ({ idx, label: item.label, active: idx === cursor })),
    commit(label, mutatorFn) {
      const next = deepClone(stack[cursor].snapshot);
      mutatorFn(next);
      if (cursor < stack.length - 1) {
        stack.splice(cursor + 1);
      }
      stack.push({ label: String(label || 'Layer Edit'), snapshot: next });
      if (stack.length > 60) {
        stack.shift();
      }
      cursor = stack.length - 1;
      return deepClone(next);
    },
    undo() {
      if (cursor <= 0) return null;
      cursor--;
      return deepClone(stack[cursor].snapshot);
    },
    redo() {
      if (cursor >= stack.length - 1) return null;
      cursor++;
      return deepClone(stack[cursor].snapshot);
    },
  };
}

function drawPackedToForgeCanvas(ctx, packed, x, y, w, h, label = '') {
  if (!ctx || !packed?.g) return;
  const cols = packed.cols || 128;
  const rows = packed.rows || 74;
  const cw = w / cols;
  const ch = h / rows;
  const fontPx = Math.max(4.5, ch * 1.1);
  ctx.save();
  ctx.font = `700 ${fontPx.toFixed(1)}px "JetBrains Mono", Consolas, monospace`;
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';

  const gStr = packed.g;
  const pal = packed.p || [];
  const ci = packed.ci || [];
  let occ = 0;
  for (let r = 0; r < rows; r++) {
    const rowOff = r * cols;
    const py = y + r * ch;
    for (let c = 0; c < cols; c++) {
      const chGlyph = gStr[rowOff + c];
      if (!chGlyph || chGlyph === ' ') continue;
      ctx.fillStyle = pal[ci[occ++]] || '#cbd5e1';
      ctx.fillText(chGlyph, x + c * cw, py);
    }
  }
  if (label) {
    ctx.fillStyle = 'rgba(7, 10, 18, 0.85)';
    ctx.fillRect(x + 8, y + 8, Math.min(w - 16, label.length * 7.2 + 16), 20);
    ctx.fillStyle = '#f5d073';
    ctx.font = 'bold 11px monospace';
    ctx.fillText(label, x + 16, y + 13);
  }
  ctx.restore();
}

export function mountUnifiedLayeredForgeDrawer({ sandbox = null, documentRef = null, calibrationHelpers = null } = {}) {
  const doc = documentRef || (typeof document !== 'undefined' ? document : null);
  if (!doc || !doc.body || doc.getElementById('kizunaLayeredForgeModal')) return null;

  const evalSnap = calibrationHelpers?.evaluateCalibrationSnapshot || (() => ({ contact: {}, capsules: [], hero: { dimensionsPx: { hurtboxRadiusPx: 14 }, x: 400, y: 260 } }));
  const buildInsp = calibrationHelpers?.buildTimelineEventInspector || (() => ({ frames: [] }));
  const recTraj = calibrationHelpers?.recordAttackTrajectory || (() => ({ samples: [], maxTipReachWu: 0, reachAudit: { verdict: 'PASS' } }));

  const history = createForgeHistoryController(createLayeredForgeDocument('ronin', 'boss'));
  let docState = history.getCurrent();
  let bakeResult = { raw: null, enhanced: null };
  let isBaking = false;
  let lastStatus = 'Ready — non-destructive layer stack active.';
  let lastCandidateId = null;

  // Mini playable arena harness state for Playtest Mode
  const playtest = {
    hx: 310,
    hy: 300,
    bx: 195,
    by: 240,
    dashCooldown: 0,
    frame: 0,
    playing: true,
    hits: 0,
    dodges: 0,
    keys: new Set(),
  };

  function writeAutosave() {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(AUTOSAVE_KEY, JSON.stringify({ savedAt: Date.now(), doc: docState }));
      }
    } catch {
      // Ignore storage quota issues
    }
  }

  function readAutosave() {
    try {
      if (typeof localStorage === 'undefined') return null;
      const raw = localStorage.getItem(AUTOSAVE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  // Create Workspace DOM Overlay (inside KIZUNA_CREATOR_SANDBOX without touching HTML source)
  const overlay = doc.createElement('div');
  overlay.id = 'kizunaLayeredForgeModal';
  overlay.style.cssText = [
    'position:fixed', 'inset:0', 'z-index:10050', 'display:none',
    'background:rgba(4,6,12,0.96)', 'color:#e2e8f0', 'font-family:"JetBrains Mono",Consolas,monospace',
    'grid-template-rows:46px minmax(0,1fr) 82px', 'grid-template-columns:240px minmax(0,1fr) 330px',
    'grid-template-areas:"top top top" "left center right" "left bottom right"',
  ].join(';');

  // --- ZONE 1: TOP STUDIO BAR ---
  const topBar = doc.createElement('div');
  topBar.id = 'forgeTopBar';
  topBar.style.cssText = 'grid-area:top;display:flex;align-items:center;gap:5px;padding:5px 10px;background:#0a0e1a;border-bottom:1px solid rgba(212,169,56,0.45);overflow:hidden;';

  const titleBadge = doc.createElement('span');
  titleBadge.textContent = 'LAYERED FORGE';
  titleBadge.style.cssText = 'font-weight:700;color:#f5d073;font-size:11px;margin-right:4px;white-space:nowrap;';
  topBar.appendChild(titleBadge);

  const assetSel = doc.createElement('select');
  assetSel.id = 'forgeAssetSelect';
  for (const id of ['ronin', 'frost', 'lina', 'moonhowl', 'widow', 'leviathan', 'ironclad', 'sev', 'sacred_brazier']) {
    const o = doc.createElement('option');
    o.value = id;
    o.textContent = id.toUpperCase();
    assetSel.appendChild(o);
  }
  assetSel.style.cssText = 'background:#111827;color:#e2e8f0;border:1px solid #334155;padding:3px 5px;font-size:10.5px;';
  topBar.appendChild(assetSel);

  let studioTokenMemory = '';
  const btnUndo = doc.createElement('button');
  btnUndo.id = 'forgeUndoBtn';
  btnUndo.type = 'button';
  btnUndo.textContent = 'Undo';
  const btnRedo = doc.createElement('button');
  btnRedo.id = 'forgeRedoBtn';
  btnRedo.type = 'button';
  btnRedo.textContent = 'Redo';
  const btnAB = doc.createElement('button');
  btnAB.id = 'forgeABCompareBtn';
  btnAB.type = 'button';
  btnAB.textContent = 'A/B Raw vs Enhanced: OFF';
  const tokenInput = doc.createElement('input');
  tokenInput.id = 'forgeStudioTokenInput';
  tokenInput.type = 'password';
  tokenInput.placeholder = 'Studio Token';
  tokenInput.title = 'Optional Studio Write Token (held in memory only)';
  tokenInput.style.cssText = 'width:94px;background:#0f172a;color:#e2e8f0;border:1px solid #334155;padding:3px 6px;font-size:10px;';
  tokenInput.addEventListener('input', () => {
    studioTokenMemory = tokenInput.value.trim();
  });
  const btnSave = doc.createElement('button');
  btnSave.id = 'forgeSaveLayersBtn';
  btnSave.type = 'button';
  btnSave.textContent = 'Save & Export';
  const btnRestoreDraft = doc.createElement('button');
  btnRestoreDraft.id = 'forgeRestoreAutosaveBtn';
  btnRestoreDraft.type = 'button';
  btnRestoreDraft.textContent = 'Recover Draft';
  const statusEl = doc.createElement('span');
  statusEl.id = 'forgeStatusText';
  statusEl.style.cssText = 'margin-left:auto;font-size:10px;color:#38bdf8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:290px;';
  statusEl.textContent = lastStatus;
  const btnClose = doc.createElement('button');
  btnClose.id = 'forgeCloseBtn';
  btnClose.type = 'button';
  btnClose.textContent = 'Close';

  for (const b of [btnUndo, btnRedo, btnAB, btnRestoreDraft, btnSave, btnClose]) {
    b.style.cssText = 'background:#161e2e;color:#e2e8f0;border:1px solid rgba(212,169,56,0.45);padding:3px 7px;font-size:10px;cursor:pointer;white-space:nowrap;';
  }
  btnSave.style.background = '#3b2c0c';
  btnSave.style.color = '#fef08a';
  topBar.append(btnUndo, btnRedo, btnAB, btnRestoreDraft, tokenInput, btnSave, statusEl, btnClose);

  // --- ZONE 2: LEFT 10-MODE SWITCHER + COMPONENT TARGETS ---
  const leftPanel = doc.createElement('div');
  leftPanel.id = 'forgeLeftPanel';
  leftPanel.style.cssText = 'grid-area:left;background:#070b14;border-right:1px solid #1e293b;padding:10px;display:flex;flex-direction:column;gap:8px;overflow-y:auto;';

  const modeHdr = doc.createElement('div');
  modeHdr.textContent = '10 WORKSPACE MODES';
  modeHdr.style.cssText = 'font-size:10px;font-weight:700;color:#94a3b8;letter-spacing:0.6px;';
  leftPanel.appendChild(modeHdr);

  const modeBtnMap = new Map();
  const modeGrid = doc.createElement('div');
  modeGrid.style.cssText = 'display:grid;grid-template-columns:1fr 1fr;gap:4px;';
  for (const m of UNIFIED_FORGE_MODES) {
    const btn = doc.createElement('button');
    btn.type = 'button';
    btn.dataset.forgeMode = m.id;
    btn.textContent = m.label;
    btn.style.cssText = 'background:#111827;color:#cbd5e1;border:1px solid #263348;padding:6px 4px;font-size:10.5px;cursor:pointer;text-align:center;';
    btn.addEventListener('click', () => {
      docState = history.commit(`Switch Mode -> ${m.label}`, (d) => { d.mode = m.id; });
      syncUi();
      triggerBake();
    });
    modeBtnMap.set(m.id, btn);
    modeGrid.appendChild(btn);
  }
  leftPanel.appendChild(modeGrid);

  const layerHdr = doc.createElement('div');
  layerHdr.textContent = 'NON-DESTRUCTIVE LAYERS';
  layerHdr.style.cssText = 'font-size:10px;font-weight:700;color:#94a3b8;letter-spacing:0.6px;margin-top:8px;';
  leftPanel.appendChild(layerHdr);

  const layerListEl = doc.createElement('div');
  layerListEl.id = 'forgeLayerStackList';
  layerListEl.style.cssText = 'display:flex;flex-direction:column;gap:4px;';
  leftPanel.appendChild(layerListEl);

  const targetRoleSel = doc.createElement('select');
  targetRoleSel.id = 'forgeTargetRole';
  for (const r of ['blade', 'guard', 'grip', 'pommel', 'all']) {
    const o = doc.createElement('option');
    o.value = r;
    o.textContent = `Target Socket: ${r.toUpperCase()}`;
    targetRoleSel.appendChild(o);
  }
  targetRoleSel.style.cssText = 'background:#111827;color:#f5d073;border:1px solid #334155;padding:5px;font-size:11px;margin-top:6px;';
  leftPanel.appendChild(targetRoleSel);

  // --- ZONE 3: CENTER INTERACTIVE VIEWPORT ---
  const centerPanel = doc.createElement('div');
  centerPanel.id = 'forgeCenterPanel';
  centerPanel.style.cssText = 'grid-area:center;background:#04060c;display:flex;flex-direction:column;align-items:center;justify-content:center;position:relative;padding:8px;overflow:hidden;';

  const forgeCanvas = doc.createElement('canvas');
  forgeCanvas.id = 'forgeStudioCanvas';
  forgeCanvas.width = 768;
  forgeCanvas.height = 444;
  forgeCanvas.style.cssText = 'max-width:100%;max-height:100%;border:1px solid rgba(212,169,56,0.45);background:#050810;cursor:crosshair;';
  centerPanel.appendChild(forgeCanvas);

  const canvasCaption = doc.createElement('div');
  canvasCaption.id = 'forgeCanvasCaption';
  canvasCaption.style.cssText = 'font-size:10.5px;color:#94a3b8;margin-top:6px;';
  canvasCaption.textContent = 'Click & drag on canvas to apply vertex sculpt / surface paint / playtest aim.';
  centerPanel.appendChild(canvasCaption);

  // --- ZONE 4: RIGHT PARAMETER & 14-MATERIAL / VFX INSPECTOR ---
  const rightPanel = doc.createElement('div');
  rightPanel.id = 'forgeRightPanel';
  rightPanel.style.cssText = 'grid-area:right;background:#070b14;border-left:1px solid #1e293b;padding:10px;display:flex;flex-direction:column;gap:8px;overflow-y:auto;';

  rightPanel.innerHTML = `
    <div style="font-size:10.5px;font-weight:700;color:#f5d073;border-bottom:1px solid #1e293b;padding-bottom:4px;">KITBASH & WEAPON SUB-COMPONENTS</div>
    <label style="font-size:10px;color:#94a3b8;">Blade Shape <select id="fgBladeShape" style="width:100%;background:#111827;color:#e2e8f0;border:1px solid #334155;padding:3px;"></select></label>
    <label style="font-size:10px;color:#94a3b8;">Guard Style <select id="fgGuardStyle" style="width:100%;background:#111827;color:#e2e8f0;border:1px solid #334155;padding:3px;"></select></label>
    <label style="font-size:10px;color:#94a3b8;">Pommel Style <select id="fgPommelStyle" style="width:100%;background:#111827;color:#e2e8f0;border:1px solid #334155;padding:3px;"></select></label>
    <label style="font-size:10px;color:#94a3b8;">Blade Length <input id="fgBladeLen" type="range" min="0.65" max="1.55" step="0.05" style="width:100%"></label>
    <label style="font-size:10px;color:#94a3b8;">Guard Width <input id="fgGuardWidth" type="range" min="0.60" max="1.65" step="0.05" style="width:100%"></label>
    <label style="font-size:10px;color:#94a3b8;">Kitbash Offset X <input id="fgOffsetX" type="range" min="-0.60" max="0.60" step="0.04" style="width:100%"></label>
    <div style="font-size:10.5px;font-weight:700;color:#38bdf8;border-bottom:1px solid #1e293b;padding:4px 0;">VERTEX / CONTOUR SCULPT DELTAS</div>
    <label style="font-size:10px;color:#94a3b8;">Guard Wing Flare <input id="fgGuardFlare" type="range" min="-0.40" max="1.00" step="0.05" style="width:100%"></label>
    <label style="font-size:10px;color:#94a3b8;">Blade Tip Taper <input id="fgTipTaper" type="range" min="-0.40" max="0.75" step="0.05" style="width:100%"></label>
    <label style="font-size:10px;color:#94a3b8;">Spine Sori Curvature <input id="fgSpineBow" type="range" min="-0.35" max="0.55" step="0.05" style="width:100%"></label>
    <div style="display:flex;gap:4px;">
      <button type="button" id="fgBrushPaintBtn" style="flex:1;background:#16243a;color:#f5d073;border:1px solid #38bdf8;padding:4px;font-size:10px;">Brush: Material</button>
      <button type="button" id="fgBrushSculptBtn" style="flex:1;background:#111827;color:#cbd5e1;border:1px solid #334155;padding:4px;font-size:10px;">Brush: Sculpt</button>
    </div>
    <div style="font-size:10.5px;font-weight:700;color:#f5d073;border-bottom:1px solid #1e293b;padding:4px 0;">14-MATERIAL SURFACE PALETTE</div>
    <div id="fgMaterialGrid" style="display:grid;grid-template-columns:repeat(4,1fr);gap:3px;"></div>
    <button type="button" id="fgClearPaintSculptBtn" style="background:#1e1b2e;color:#fca5a5;border:1px solid #7f1d1d;padding:4px;font-size:10px;">Clear Paint / Sculpt Deltas</button>
    <div style="font-size:10.5px;font-weight:700;color:#c084fc;border-bottom:1px solid #1e293b;padding:4px 0;">8-PHASE ELEMENTAL VFX CURVE</div>
    <label style="font-size:10px;color:#94a3b8;">Element <select id="fgVfxElement" style="width:100%;background:#111827;color:#e2e8f0;border:1px solid #334155;padding:3px;">
      <option value="flame">Flame / Solar</option>
      <option value="ice">Ice / Glacial</option>
      <option value="lightning">Lightning / Shock</option>
      <option value="void">Void Resonance</option>
      <option value="poison">Venom / Blight</option>
      <option value="physical">Steel Shockwave</option>
    </select></label>
    <label style="font-size:10px;color:#94a3b8;">Phase <input id="fgVfxPhase" type="range" min="0" max="7" step="1" style="width:100%"></label>
    <div id="fgVfxPhaseLabel" style="font-size:10px;color:#e2e8f0;">Stage: EXPANDING_WAVEFRONT</div>
  `;

  // --- ZONE 5: BOTTOM 16-FRAME ANIMATION & POSE / COLLISION STRIP ---
  const bottomPanel = doc.createElement('div');
  bottomPanel.id = 'forgeBottomPanel';
  bottomPanel.style.cssText = 'grid-area:bottom;background:#090d18;border-top:1px solid #1e293b;padding:6px 10px;display:flex;align-items:center;gap:8px;overflow-x:auto;';

  const poseBtns = [];
  for (const [bucket, lbl] of [['idle', 'Idle (S)'], ['windup', 'A01 Windup'], ['active', 'A01 Strike']]) {
    const b = doc.createElement('button');
    b.type = 'button';
    b.dataset.forgePose = bucket;
    b.textContent = lbl;
    b.style.cssText = 'background:#161e2e;color:#cbd5e1;border:1px solid #334155;padding:4px 8px;font-size:10.5px;cursor:pointer;white-space:nowrap;';
    b.addEventListener('click', () => {
      docState = history.commit(`Preview Pose: ${lbl}`, (d) => {
        d.poseBucket = bucket;
        d.frameIdx = bucket === 'windup' ? 4 : (bucket === 'active' ? 8 : 0);
      });
      syncUi();
      renderForgeCanvas();
    });
    poseBtns.push(b);
    bottomPanel.appendChild(b);
  }

  const timelineTrack = doc.createElement('div');
  timelineTrack.id = 'forgeTimelineTrack';
  timelineTrack.style.cssText = 'display:flex;gap:3px;align-items:center;margin-left:8px;';
  bottomPanel.appendChild(timelineTrack);

  overlay.append(topBar, leftPanel, centerPanel, rightPanel, bottomPanel);
  doc.body.appendChild(overlay);

  // Populate select controls in Right Panel
  const elBlade = rightPanel.querySelector('#fgBladeShape');
  const elGuard = rightPanel.querySelector('#fgGuardStyle');
  const elPommel = rightPanel.querySelector('#fgPommelStyle');
  for (const s of BLADE_SHAPES) {
    const o = doc.createElement('option');
    o.value = s;
    o.textContent = s.replace(/_/g, ' ');
    elBlade.appendChild(o);
  }
  for (const g of GUARD_STYLES) {
    const o = doc.createElement('option');
    o.value = g;
    o.textContent = g.replace(/_/g, ' ');
    elGuard.appendChild(o);
  }
  for (const p of POMMEL_STYLES) {
    const o = doc.createElement('option');
    o.value = p;
    o.textContent = p.replace(/_/g, ' ');
    elPommel.appendChild(o);
  }

  const matGrid = rightPanel.querySelector('#fgMaterialGrid');
  const matBtnMap = new Map();
  for (const mat of FORGE_14_MATERIALS) {
    const b = doc.createElement('button');
    b.type = 'button';
    b.dataset.forgeMat = mat.id;
    b.textContent = mat.label;
    b.style.cssText = `background:#111827;color:${mat.hex};border:1px solid #334155;padding:4px 2px;font-size:9.5px;cursor:pointer;`;
    b.addEventListener('click', () => {
      docState = history.commit(`Paint ${docState.targetRole} with ${mat.label}`, (d) => {
        d.activeBrush.materialId = mat.id;
        d.activeBrush.hex = mat.hex;
        const nextPaint = d.surfacePaint.filter((p) => p.targetRole !== d.targetRole);
        nextPaint.push({ materialId: mat.id, hex: mat.hex, targetRole: d.targetRole });
        d.surfacePaint = nextPaint;
      });
      syncUi();
      triggerBake();
    });
    matBtnMap.set(mat.id, b);
    matGrid.appendChild(b);
  }

  async function requestBakeForQuality(quality) {
    const res = await fetch('/api/forge/layers/bake', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        assetId: docState.assetId,
        mode: docState.mode,
        pigmentQuality: quality,
        kitbash: docState.kitbash,
        sculpt: docState.sculpt,
        surfacePaint: docState.surfacePaint,
      }),
    });
    if (!res.ok) throw new Error(`Bake HTTP ${res.status}`);
    return await res.json();
  }

  async function triggerBake() {
    if (isBaking) return;
    isBaking = true;
    statusEl.textContent = 'Baking 3D-to-ASCII...';
    writeAutosave();
    try {
      const enh = await requestBakeForQuality('enhanced');
      bakeResult.enhanced = enh;
      if (docState.abCompare) {
        bakeResult.raw = await requestBakeForQuality('raw');
      }
      lastStatus = `Baked ${docState.assetId} (${docState.surfacePaint.length} paint layers, ${docState.sculpt.strokes.length} sculpt strokes)`;
      statusEl.textContent = lastStatus;
    } catch (err) {
      statusEl.textContent = `Bake warning: ${err?.message || 'offline preview'}`;
    } finally {
      isBaking = false;
      renderForgeCanvas();
    }
  }

  function renderForgeCanvas() {
    const ctx = forgeCanvas.getContext('2d');
    if (!ctx) return;
    const W = forgeCanvas.width;
    const H = forgeCanvas.height;
    ctx.fillStyle = '#050810';
    ctx.fillRect(0, 0, W, H);

    if (docState.mode === 'vfx') {
      const phaseIdx = Math.max(0, Math.min(7, Number(docState.vfx.phaseIndex) || 0));
      const prof = resolveRadialMaterialProfile(docState.vfx.element);
      const age = Math.round(((phaseIdx + 0.5) / 8) * (docState.vfx.durationFrames || 42));
      drawRadialWavefront(ctx, {
        owner: 'player',
        element: docState.vfx.element,
        x: W * 0.5,
        y: H * 0.5,
        maxRadius: docState.vfx.maxRadius || 150,
        startTick: 0,
        durationFrames: docState.vfx.durationFrames || 42,
      }, age, 0);
      ctx.fillStyle = prof.primaryHex;
      ctx.font = 'bold 12px monospace';
      ctx.fillText(`8-PHASE VFX · ${VFX_8_PHASES[phaseIdx]} · Element: ${docState.vfx.element.toUpperCase()}`, 18, 22);
      return;
    }

    if (docState.mode === 'playtest') {
      // Live mini playtest arena
      ctx.strokeStyle = '#334155';
      ctx.strokeRect(40, 40, W - 80, H - 80);
      const snap = evalSnap({
        bossId: docState.assetId === 'ronin' ? 'ronin' : 'frost',
        attackId: docState.attackId,
        originX: playtest.bx,
        originY: playtest.by,
        playerX: playtest.hx,
        playerY: playtest.hy,
        frameIdx: playtest.frame,
        aimAngle: Math.atan2(playtest.hy - playtest.by, playtest.hx - playtest.bx),
      });
      const pack = bakeResult.enhanced?.packed;
      if (pack) drawPackedToForgeCanvas(ctx, pack, playtest.bx - 90, playtest.by - 88, 180, 120);
      ctx.strokeStyle = snap.contact.hit ? '#ef4444' : '#38bdf8';
      ctx.lineWidth = 2;
      for (const c of snap.capsules) {
        ctx.beginPath();
        ctx.moveTo(c.x, c.y);
        ctx.lineTo(c.x2, c.y2);
        ctx.stroke();
      }
      ctx.fillStyle = snap.contact.hit ? '#ef4444' : '#34d399';
      ctx.beginPath();
      ctx.arc(playtest.hx, playtest.hy, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f5d073';
      ctx.font = 'bold 11px monospace';
      ctx.fillText(`PLAYTEST HARNESS · WASD Move · F0${playtest.frame} [${snap.contact.hit ? 'HIT' : 'CLEAR'}] · Hits:${playtest.hits} Dodges:${playtest.dodges}`, 48, 24);
      return;
    }

    // Standard 3D-to-ASCII Render + A/B Raw vs Enhanced split
    const activeBake = bakeResult.enhanced;
    const selectPacked = (res) => {
      if (!res) return null;
      if (docState.poseBucket === 'windup') return res.a01WindupPacked || res.packed;
      if (docState.poseBucket === 'active') return res.a01StrikePacked || res.packed;
      return res.packed;
    };
    const pEnh = selectPacked(activeBake);
    const pRaw = selectPacked(bakeResult.raw);

    if (docState.abCompare && pRaw && pEnh) {
      drawPackedToForgeCanvas(ctx, pRaw, 8, 16, W * 0.48, H - 32, 'RAW BASELINE');
      drawPackedToForgeCanvas(ctx, pEnh, W * 0.51, 16, W * 0.48, H - 32, 'ENHANCED PIGMENT');
      ctx.strokeStyle = 'rgba(212, 169, 56, 0.55)';
      ctx.beginPath();
      ctx.moveTo(W * 0.5, 10);
      ctx.lineTo(W * 0.5, H - 10);
      ctx.stroke();
    } else if (pEnh) {
      drawPackedToForgeCanvas(
        ctx,
        pEnh,
        40,
        12,
        W - 80,
        H - 24,
        `${docState.assetId.toUpperCase()} · ${docState.mode.toUpperCase()} · ${docState.poseBucket.toUpperCase()} · BLADE:${docState.kitbash.bladeShape}`
      );
    } else {
      ctx.fillStyle = '#94a3b8';
      ctx.font = '12px monospace';
      ctx.fillText('Initializing 3D-to-ASCII Layer Baker...', W * 0.34, H * 0.48);
    }

    // Draw Sculpt brush stroke gizmo pins
    for (const st of docState.sculpt.strokes) {
      const sx = W * 0.5 + st.x * 160;
      const sy = H * 0.5 - st.y * 140;
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.75)';
      ctx.beginPath();
      ctx.arc(sx, sy, 6, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Overlay CMP-22 Collision capsules & trajectory in Collision mode
    if (docState.mode === 'collision') {
      const traj = recTraj({
        bossId: docState.assetId === 'ronin' ? 'ronin' : 'frost',
        attackId: docState.attackId,
        originX: W * 0.42,
        originY: H * 0.62,
      });
      ctx.strokeStyle = 'rgba(192, 132, 252, 0.88)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      let started = false;
      for (const sm of traj.samples) {
        if (!sm.weaponTip) continue;
        if (!started) { ctx.moveTo(sm.weaponTip.x, sm.weaponTip.y); started = true; }
        else ctx.lineTo(sm.weaponTip.x, sm.weaponTip.y);
      }
      ctx.stroke();
      const snap = evalSnap({
        bossId: docState.assetId === 'ronin' ? 'ronin' : 'frost',
        attackId: docState.attackId,
        originX: W * 0.42,
        originY: H * 0.62,
        playerX: W * 0.64,
        playerY: H * 0.62,
        frameIdx: docState.frameIdx,
      });
      ctx.strokeStyle = '#38bdf8';
      for (const cap of snap.capsules) {
        ctx.beginPath();
        ctx.moveTo(cap.x, cap.y);
        ctx.lineTo(cap.x2, cap.y2);
        ctx.stroke();
      }
      ctx.fillStyle = '#34d399';
      ctx.beginPath();
      ctx.arc(snap.hero.x, snap.hero.y, snap.hero.dimensionsPx.hurtboxRadiusPx, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#f5d073';
      ctx.font = 'bold 11px monospace';
      ctx.fillText(`COLLISION PARITY · Max Reach ${traj.maxTipReachWu} WU (${traj.reachAudit?.verdict || 'PASS'})`, 18, H - 16);
    }
  }

  function syncUi() {
    assetSel.value = docState.assetId;
    targetRoleSel.value = docState.targetRole;
    btnUndo.disabled = !history.canUndo();
    btnRedo.disabled = !history.canRedo();
    btnAB.textContent = docState.abCompare ? 'A/B Raw vs Enhanced: ON' : 'A/B Raw vs Enhanced: OFF';
    btnAB.style.background = docState.abCompare ? '#0f2940' : '#161e2e';

    for (const [mId, btn] of modeBtnMap.entries()) {
      const act = docState.mode === mId;
      btn.style.background = act ? '#133150' : '#111827';
      btn.style.borderColor = act ? '#38bdf8' : '#263348';
      btn.style.color = act ? '#f8fafc' : '#cbd5e1';
    }

    // Layer stack
    layerListEl.innerHTML = '';
    for (const l of docState.layers) {
      const row = doc.createElement('div');
      row.style.cssText = 'display:flex;justify-content:space-between;align-items:center;padding:4px 6px;background:#0e1524;border:1px solid #1e293b;font-size:10px;';
      const lbl = doc.createElement('span');
      lbl.textContent = l.label;
      lbl.style.color = l.locked ? '#94a3b8' : '#e2e8f0';
      const tag = doc.createElement('span');
      tag.textContent = l.locked ? 'LOCKED' : 'LIVE';
      tag.style.color = l.locked ? '#f59e0b' : '#34d399';
      row.append(lbl, tag);
      layerListEl.appendChild(row);
    }

    elBlade.value = docState.kitbash.bladeShape;
    elGuard.value = docState.kitbash.guardStyle;
    elPommel.value = docState.kitbash.pommelStyle;
    rightPanel.querySelector('#fgBladeLen').value = docState.kitbash.bladeLen;
    rightPanel.querySelector('#fgGuardWidth').value = docState.kitbash.guardWidth;
    rightPanel.querySelector('#fgOffsetX').value = docState.kitbash.offset[0];
    rightPanel.querySelector('#fgGuardFlare').value = docState.sculpt.guardFlare;
    rightPanel.querySelector('#fgTipTaper').value = docState.sculpt.tipTaper;
    rightPanel.querySelector('#fgSpineBow').value = docState.sculpt.spineBow;
    rightPanel.querySelector('#fgVfxElement').value = docState.vfx.element;
    rightPanel.querySelector('#fgVfxPhase').value = docState.vfx.phaseIndex;
    rightPanel.querySelector('#fgVfxPhaseLabel').textContent = `Stage: ${VFX_8_PHASES[docState.vfx.phaseIndex] || 'FORMATION'}`;

    for (const [matId, b] of matBtnMap.entries()) {
      const active = docState.activeBrush.materialId === matId;
      b.style.borderColor = active ? '#f5d073' : '#334155';
      b.style.background = active ? '#1e293b' : '#111827';
    }

    for (const b of poseBtns) {
      const active = docState.poseBucket === b.dataset.forgePose;
      b.style.borderColor = active ? '#f5d073' : '#334155';
      b.style.background = active ? '#2b2009' : '#161e2e';
    }

    // 16-Frame Timeline cells
    timelineTrack.innerHTML = '';
    const insp = buildInsp(docState.assetId === 'ronin' ? 'ronin' : 'frost', docState.attackId, 16);
    for (let f = 0; f < 16; f++) {
      const fr = insp.frames[f];
      const cell = doc.createElement('button');
      cell.type = 'button';
      cell.textContent = String(f).padStart(2, '0');
      const act = docState.frameIdx === f;
      cell.style.cssText = `padding:3px 5px;font-size:9.5px;border:1px solid ${act ? '#f5d073' : '#334155'};background:${fr?.isActive ? '#451218' : '#111827'};color:#e2e8f0;cursor:pointer;`;
      cell.addEventListener('click', () => {
        docState = history.commit(`Scrub Frame F${f}`, (d) => {
          d.frameIdx = f;
          d.poseBucket = fr?.isActive ? 'active' : (f > 0 && f < 6 ? 'windup' : 'idle');
        });
        syncUi();
        renderForgeCanvas();
      });
      timelineTrack.appendChild(cell);
    }
  }

  // Wire interactions
  assetSel.addEventListener('change', () => {
    docState = history.commit(`Select Asset ${assetSel.value}`, (d) => { d.assetId = assetSel.value; });
    syncUi();
    triggerBake();
  });
  targetRoleSel.addEventListener('change', () => {
    docState = history.commit(`Target Socket ${targetRoleSel.value}`, (d) => { d.targetRole = targetRoleSel.value; });
    syncUi();
  });
  btnUndo.addEventListener('click', () => {
    const prev = history.undo();
    if (prev) { docState = prev; syncUi(); triggerBake(); }
  });
  btnRedo.addEventListener('click', () => {
    const next = history.redo();
    if (next) { docState = next; syncUi(); triggerBake(); }
  });
  btnAB.addEventListener('click', () => {
    docState = history.commit('Toggle A/B Pigment View', (d) => { d.abCompare = !d.abCompare; });
    syncUi();
    triggerBake();
  });
  btnRestoreDraft.addEventListener('click', () => {
    const saved = readAutosave();
    if (saved?.doc) {
      docState = history.commit('Restore Autosave Draft', () => {});
      docState = saved.doc;
      statusEl.textContent = 'Recovered unsaved draft from autosave.';
      syncUi();
      triggerBake();
    } else {
      statusEl.textContent = 'No autosave draft stored.';
    }
  });
  btnSave.addEventListener('click', async () => {
    statusEl.textContent = 'Saving layers & candidate KPACK...';
    writeAutosave();
    try {
      const headers = { 'Content-Type': 'application/json' };
      if (studioTokenMemory) headers['x-kizuna-studio-token'] = studioTokenMemory;
      const res = await fetch(`/api/forge/layers/${encodeURIComponent(docState.assetId)}/save`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ ...docState, exportCandidate: true }),
      });
      if (res.status === 403) {
        const localCandId = `${docState.assetId}_layered`;
        lastCandidateId = localCandId;
        try {
          if (typeof localStorage !== 'undefined') {
            localStorage.setItem(`kizuna_layered_candidate_${localCandId}`, JSON.stringify({
              id: localCandId,
              savedAt: new Date().toISOString(),
              doc: docState,
              bake: bakeResult.enhanced || null,
            }));
          }
        } catch {
          // Ignore storage errors
        }
        statusEl.textContent = `Saved locally as "${localCandId}" (enter Studio Token for disk write).`;
        return;
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
      lastCandidateId = data.candidatePackId;
      statusEl.textContent = `Saved to disk! Candidate "${data.candidatePackId}" ready.`;
      if (sandbox?.reloadCustomForgeFixtures) {
        sandbox.reloadCustomForgeFixtures(data.candidatePackId);
      }
    } catch (err) {
      statusEl.textContent = `Save error: ${err?.message || 'failed'}`;
    }
  });
  btnClose.addEventListener('click', () => {
    overlay.style.display = 'none';
  });

  // Kitbash & Sculpt sliders
  const bindVal = (sel, label, fn) => {
    rightPanel.querySelector(sel).addEventListener('change', (e) => {
      docState = history.commit(label, (d) => fn(d, e.target.value));
      syncUi();
      triggerBake();
    });
  };
  bindVal('#fgBladeShape', 'Change Blade Shape', (d, v) => { d.kitbash.bladeShape = v; });
  bindVal('#fgGuardStyle', 'Change Guard Style', (d, v) => { d.kitbash.guardStyle = v; });
  bindVal('#fgPommelStyle', 'Change Pommel Style', (d, v) => { d.kitbash.pommelStyle = v; });
  bindVal('#fgBladeLen', 'Adjust Blade Length', (d, v) => { d.kitbash.bladeLen = Number(v); });
  bindVal('#fgGuardWidth', 'Adjust Guard Width', (d, v) => { d.kitbash.guardWidth = Number(v); });
  bindVal('#fgOffsetX', 'Kitbash Offset X', (d, v) => { d.kitbash.offset[0] = Number(v); });
  bindVal('#fgGuardFlare', 'Sculpt Guard Flare', (d, v) => { d.sculpt.guardFlare = Number(v); });
  bindVal('#fgTipTaper', 'Sculpt Blade Tip Taper', (d, v) => { d.sculpt.tipTaper = Number(v); });
  bindVal('#fgSpineBow', 'Sculpt Spine Bow', (d, v) => { d.sculpt.spineBow = Number(v); });
  bindVal('#fgVfxElement', 'Select VFX Element', (d, v) => { d.vfx.element = v; });
  bindVal('#fgVfxPhase', 'Scrub 8-Phase VFX', (d, v) => { d.vfx.phaseIndex = Number(v); renderForgeCanvas(); });

  rightPanel.querySelector('#fgBrushPaintBtn').addEventListener('click', () => {
    docState.activeBrush.tool = 'material';
    statusEl.textContent = 'Canvas Brush: 14-Material Painter';
  });
  rightPanel.querySelector('#fgBrushSculptBtn').addEventListener('click', () => {
    docState.activeBrush.tool = 'sculpt';
    statusEl.textContent = 'Canvas Brush: Vertex Sculpt Delta';
  });
  rightPanel.querySelector('#fgClearPaintSculptBtn').addEventListener('click', () => {
    docState = history.commit('Reset Paint & Sculpt', (d) => {
      d.surfacePaint = [];
      d.sculpt.strokes = [];
      d.sculpt.guardFlare = 0;
      d.sculpt.tipTaper = 0;
      d.sculpt.spineBow = 0;
    });
    syncUi();
    triggerBake();
  });

  // Canvas click for Playtest movement or Sculpt/Paint stroke
  forgeCanvas.addEventListener('click', (ev) => {
    const rect = forgeCanvas.getBoundingClientRect();
    const cx = ((ev.clientX - rect.left) / rect.width) * forgeCanvas.width;
    const cy = ((ev.clientY - rect.top) / rect.height) * forgeCanvas.height;
    if (docState.mode === 'playtest') {
      playtest.hx = cx;
      playtest.hy = cy;
      playtest.frame = (playtest.frame + 1) % 16;
      const snap = evalSnap({
        bossId: docState.assetId === 'ronin' ? 'ronin' : 'frost',
        attackId: docState.attackId,
        originX: playtest.bx,
        originY: playtest.by,
        playerX: playtest.hx,
        playerY: playtest.hy,
        frameIdx: playtest.frame,
      });
      if (snap.contact.hit) playtest.hits++;
      else playtest.dodges++;
      renderForgeCanvas();
      return;
    }

    const nx = (cx - forgeCanvas.width * 0.5) / 160;
    const ny = (forgeCanvas.height * 0.5 - cy) / 140;
    if (docState.activeBrush.tool === 'sculpt') {
      docState = history.commit('Sculpt Vertex Delta', (d) => {
        d.sculpt.strokes.push({ x: Number(nx.toFixed(3)), y: Number(ny.toFixed(3)), dx: 0.05, dy: 0.06, dz: 0, radius: 0.30 });
      });
    } else {
      const m = FORGE_14_MATERIALS.find((x) => x.id === docState.activeBrush.materialId) || FORGE_14_MATERIALS[1];
      docState = history.commit(`Paint Stroke (${m.label})`, (d) => {
        const nextPaint = d.surfacePaint.filter((p) => p.targetRole !== d.targetRole);
        nextPaint.push({ materialId: m.id, hex: m.hex, targetRole: d.targetRole });
        d.surfacePaint = nextPaint;
      });
    }
    syncUi();
    triggerBake();
  });

  // Add Launch Button onto #cmp22CalibrationDock
  const dock = doc.getElementById('cmp22CalibrationDock');
  const openBtn = doc.createElement('button');
  openBtn.id = 'btnOpenLayeredForge';
  openBtn.type = 'button';
  openBtn.textContent = 'Forge Studio (10 Modes)';
  openBtn.style.cssText = 'background:#3b2c0c;color:#fef08a;border:1px solid rgba(212,169,56,0.78);padding:4px 8px;border-radius:3px;cursor:pointer;font-family:inherit;font-size:11px;white-space:nowrap;';
  openBtn.addEventListener('click', () => {
    const st = sandbox?.getState?.();
    if (st?.selectedBossId) {
      const bLower = String(st.selectedBossId).toLowerCase();
      if ([...assetSel.options].some((o) => o.value === bLower)) {
        docState.assetId = bLower;
      }
    }
    overlay.style.display = 'grid';
    syncUi();
    triggerBake();
  });
  if (dock) {
    dock.prepend(openBtn);
  } else {
    openBtn.style.position = 'fixed';
    openBtn.style.right = '14px';
    openBtn.style.bottom = '54px';
    openBtn.style.zIndex = '9999';
    doc.body.appendChild(openBtn);
  }

  return {
    open: () => openBtn.click(),
    close: () => btnClose.click(),
    getDocument: () => deepClone(docState),
    getHistory: () => history.list(),
    undo: () => { btnUndo.click(); return history.getCurrent(); },
    redo: () => { btnRedo.click(); return history.getCurrent(); },
    triggerBake,
    saveCandidate: () => btnSave.click(),
    getLastCandidateId: () => lastCandidateId,
    setMode: (modeId) => {
      const btn = modeBtnMap.get(modeId);
      if (btn) btn.click();
    },
  };
}
