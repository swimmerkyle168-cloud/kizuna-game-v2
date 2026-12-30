/**
 * KIZUNA — WC3-Style `.kmap.json` Arena & Trigger Editor Panel (Pillar 2)
 *
 * Mounts inside KIZUNA_CHARACTER_FORGE.html as a compact scrollable bottom drawer.
 * Uses unified 38° projection (FLOOR_SQUASH = 0.6157) for top-down arena placement
 * with 0 ctx.filter, 0 shadowBlur, and 0 getImageData.
 */

import { FLOOR_SQUASH } from '../shared/projection_38deg.mjs';
import {
  KMAP_TRIGGER_EVENTS,
  KMAP_TRIGGER_CONDITIONS,
  KMAP_TRIGGER_ACTIONS,
  createDefaultKmap,
  normalizeKmap,
  validateKmap,
} from '../shared/kmap_schema.mjs';

const PLACE_TOOLS = Object.freeze([
  { id: 'select', label: 'Inspect' },
  { id: 'player', label: 'Player Spawn' },
  { id: 'boss', label: 'Boss Spawn' },
  { id: 'mob', label: 'Mob Spawn' },
  { id: 'obstacle', label: 'Obstacle' },
  { id: 'region', label: 'Region' },
]);

const BIOME_IDS = Object.freeze([
  'obsidian_courtyard',
  'amber_catacombs',
  'sunken_foundry',
  'briar_abyss',
  'astral_sanctum',
]);

function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function mountKmapEditor(containerEl, opts = {}) {
  if (!containerEl) return null;

  const storageKey = typeof opts.storageKey === 'string' && opts.storageKey.trim() ? opts.storageKey.trim() : null;
  let initialRaw = opts.initialKmap;
  if (!initialRaw && storageKey) {
    try {
      const saved = globalThis.localStorage?.getItem(storageKey);
      if (saved) initialRaw = JSON.parse(saved);
    } catch {}
  }
  let kmap = normalizeKmap(initialRaw || createDefaultKmap());
  let activeTool = 'region';
  let selectedTriggerId = kmap.triggers[0]?.id || null;

  const persistDraft = () => {
    if (!storageKey) return false;
    try {
      globalThis.localStorage?.setItem(storageKey, JSON.stringify(kmap));
      return true;
    } catch {
      return false;
    }
  };

  const emitChange = (action, detail) => {
    persistDraft();
    if (typeof opts.onChange === 'function') {
      opts.onChange(structuredClone(kmap), { action, detail });
    }
  };

  function drawArenaCanvas() {
    const cv = containerEl.querySelector('#kmapArenaCanvas');
    if (!cv) return;
    const ctx = cv.getContext('2d');
    const W = cv.width;
    const H = cv.height;
    ctx.fillStyle = '#070b14';
    ctx.fillRect(0, 0, W, H);

    const sx = W / kmap.arenaW;
    const sy = H / (kmap.arenaH * FLOOR_SQUASH);
    const scale = Math.min(sx, sy) * 0.94;
    const mapW = kmap.arenaW * scale;
    const mapH = kmap.arenaH * FLOOR_SQUASH * scale;
    const offX = (W - mapW) * 0.5;
    const offY = (H - mapH) * 0.5;

    const toCvX = (wx) => offX + wx * scale;
    const toCvY = (wy) => offY + wy * FLOOR_SQUASH * scale;

    // Arena floor rect
    ctx.fillStyle = '#0d1526';
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.5;
    ctx.fillRect(offX, offY, mapW, mapH);
    ctx.strokeRect(offX, offY, mapW, mapH);

    // Subtle 38° grid
    ctx.strokeStyle = 'rgba(148,163,184,0.09)';
    ctx.lineWidth = 1;
    for (let x = 200; x < kmap.arenaW; x += 200) {
      const cx = toCvX(x);
      ctx.beginPath(); ctx.moveTo(cx, offY); ctx.lineTo(cx, offY + mapH); ctx.stroke();
    }
    for (let y = 200; y < kmap.arenaH; y += 200) {
      const cy = toCvY(y);
      ctx.beginPath(); ctx.moveTo(offX, cy); ctx.lineTo(offX + mapW, cy); ctx.stroke();
    }

    // Named Regions (squashed by FLOOR_SQUASH)
    for (const reg of kmap.regions) {
      const rx = toCvX(reg.x);
      const ry = toCvY(reg.y);
      ctx.fillStyle = reg.hazardActive ? 'rgba(239,68,68,0.22)' : 'rgba(56,189,248,0.16)';
      ctx.strokeStyle = reg.hazardActive ? '#f87171' : '#38bdf8';
      ctx.lineWidth = 1.4;
      if (reg.shape === 'rect') {
        const hw = (reg.halfW || 120) * scale;
        const hh = (reg.halfH || 100) * FLOOR_SQUASH * scale;
        ctx.fillRect(rx - hw, ry - hh, hw * 2, hh * 2);
        ctx.strokeRect(rx - hw, ry - hh, hw * 2, hh * 2);
      } else {
        const rr = (reg.radius || 140) * scale;
        ctx.beginPath();
        ctx.ellipse(rx, ry, rr, rr * FLOOR_SQUASH, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.fillStyle = '#bae6fd';
      ctx.font = '600 9px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(reg.name || reg.id, rx, ry + 3);
    }

    // Obstacles
    for (const ob of kmap.obstacles) {
      const ox = toCvX(ob.x);
      const oy = toCvY(ob.y);
      const rr = Math.max(4, (ob.radius || 38) * scale);
      ctx.fillStyle = '#334155';
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(ox, oy, rr, rr * FLOOR_SQUASH, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Spawns
    for (const sp of kmap.spawns) {
      const px = toCvX(sp.x);
      const py = toCvY(sp.y);
      ctx.fillStyle = sp.kind === 'player' ? '#22c55e' : (sp.kind === 'boss' ? '#f43f5e' : '#f59e0b');
      ctx.beginPath();
      ctx.arc(px, py, sp.kind === 'boss' ? 6 : 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f8fafc';
      ctx.font = '700 8.5px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(sp.kind === 'player' ? 'P' : (sp.kind === 'boss' ? 'B' : 'M'), px, py - 7);
    }

    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 9px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`38deg MAP ${kmap.arenaW}x${kmap.arenaH} | Tool: ${activeTool.toUpperCase()} | Click to place`, 6, 11);
  }

  function render() {
    const selTrig = kmap.triggers.find((t) => t.id === selectedTriggerId) || kmap.triggers[0] || null;
    if (selTrig) selectedTriggerId = selTrig.id;

    containerEl.innerHTML = `
      <div style="display:flex;flex-direction:column;gap:6px;margin-top:6px;border-top:1px solid rgba(148,163,184,0.18);padding-top:6px;">
        <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;">
          <span style="font-size:10px;font-weight:700;color:#22d3ee;letter-spacing:0.05em;">WC3 ARENA &amp; TRIGGER EDITOR (.kmap.json)</span>
          <input id="kmapNameInp" type="text" value="${esc(kmap.name)}" aria-label="Map Name" style="width:140px;background:#0f172a;border:1px solid #334155;color:#f8fafc;border-radius:3px;padding:2px 5px;font-size:10.5px;" />
          <select id="kmapBiomeSel" aria-label="Map Biome" style="background:#0f172a;border:1px solid #334155;color:#e2e8f0;border-radius:3px;padding:2px 5px;font-size:10.5px;">
            ${BIOME_IDS.map((b) => `<option value="${b}" ${b === kmap.biomePreset ? 'selected' : ''}>${b}</option>`).join('')}
          </select>
          ${PLACE_TOOLS.map((t) => `
            <button type="button" data-kmap-tool="${t.id}" class="cam-btn ${activeTool === t.id ? 'active' : ''}" style="padding:2px 6px;font-size:10px;">${t.label}</button>
          `).join('')}
          <button type="button" id="btnKmapExport" class="cam-btn" style="margin-left:auto;padding:2px 7px;font-size:10px;">Export .kmap</button>
          <button type="button" id="btnKmapImport" class="cam-btn" style="padding:2px 7px;font-size:10px;">Import</button>
          <input id="kmapImportFile" type="file" accept=".json,.kmap.json" style="display:none;" />
          <button type="button" id="btnKmapTestArena" class="cam-btn" style="padding:2px 8px;font-size:10px;border-color:#22c55e;color:#86efac;">Test Map (Ctrl+F9)</button>
        </div>

        <div style="display:grid;grid-template-columns:280px 1fr;gap:8px;align-items:start;">
          <div style="background:#070b14;border:1px solid #1e293b;border-radius:5px;padding:4px;">
            <canvas id="kmapArenaCanvas" data-testid="kmap-arena-canvas" width="272" height="164" style="width:100%;height:auto;display:block;cursor:crosshair;border-radius:3px;"></canvas>
            <div style="display:flex;justify-content:space-between;font-size:9.5px;color:#94a3b8;margin-top:3px;font-family:monospace;">
              <span>Spawns: ${kmap.spawns.length}</span>
              <span>Obs: ${kmap.obstacles.length}</span>
              <span>Regions: ${kmap.regions.length}</span>
              <button type="button" id="btnKmapReset" style="background:none;border:none;color:#f87171;font-size:9.5px;cursor:pointer;padding:0;">Reset</button>
            </div>
          </div>

          <div style="background:#090d16;border:1px solid #1e293b;border-radius:5px;padding:6px;display:flex;flex-direction:column;gap:5px;">
            <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;">
              <span style="font-size:10px;font-weight:700;color:#fbbf24;">ECA TRIGGERS (${kmap.triggers.length})</span>
              <select id="kmapTrigSel" aria-label="Select Trigger" style="background:#0f172a;border:1px solid #334155;color:#f8fafc;border-radius:3px;padding:2px 5px;font-size:10.5px;">
                ${kmap.triggers.map((t) => `<option value="${esc(t.id)}" ${t.id === selectedTriggerId ? 'selected' : ''}>${esc(t.name)} (${t.event.type})</option>`).join('')}
              </select>
              <button type="button" id="btnKmapAddTrig" class="cam-btn" style="padding:2px 7px;font-size:10px;">+ Add Trigger</button>
              ${selTrig ? `<button type="button" id="btnKmapDelTrig" style="margin-left:auto;background:rgba(239,68,68,0.16);border:1px solid #ef4444;color:#fca5a5;border-radius:3px;padding:1px 7px;font-size:10px;cursor:pointer;">Delete</button>` : ''}
            </div>

            ${selTrig ? `
              <div style="display:grid;grid-template-columns:repeat(3, minmax(0,1fr));gap:5px;font-size:10px;color:#94a3b8;">
                <label>EVENT (When)
                  <select id="kmapEvTypeSel" style="width:100%;background:#0f172a;border:1px solid #334155;color:#f8fafc;border-radius:3px;padding:2px;font-size:10px;">
                    ${KMAP_TRIGGER_EVENTS.map((ev) => `<option value="${ev}" ${ev === selTrig.event.type ? 'selected' : ''}>${ev}</option>`).join('')}
                  </select>
                </label>
                <label>CONDITION (If)
                  <select id="kmapCondTypeSel" style="width:100%;background:#0f172a;border:1px solid #334155;color:#f8fafc;border-radius:3px;padding:2px;font-size:10px;">
                    <option value="">(Always True)</option>
                    ${KMAP_TRIGGER_CONDITIONS.map((c) => `<option value="${c}" ${c === selTrig.conditions?.[0]?.type ? 'selected' : ''}>${c}</option>`).join('')}
                  </select>
                </label>
                <label>ACTION (Then)
                  <select id="kmapActTypeSel" style="width:100%;background:#0f172a;border:1px solid #334155;color:#f8fafc;border-radius:3px;padding:2px;font-size:10px;">
                    ${KMAP_TRIGGER_ACTIONS.map((a) => `<option value="${a}" ${a === selTrig.actions?.[0]?.type ? 'selected' : ''}>${a}</option>`).join('')}
                  </select>
                </label>
                <label>Event Param (HP% / Sec / Region)
                  <input id="kmapEvParamInp" type="text" value="${esc(selTrig.event.type === 'BOSS_HP_BELOW' ? (selTrig.event.params?.percent ?? 50) : selTrig.event.type === 'TIMER_PERIODIC' ? (selTrig.event.params?.intervalSec ?? 8) : (selTrig.event.params?.regionId ?? kmap.regions[0]?.id ?? 'reg_center'))}" style="width:100%;background:#0f172a;border:1px solid #334155;color:#f8fafc;border-radius:3px;padding:2px;font-size:10px;" />
                </label>
                <label>Action Value (Text / Slot / Region)
                  <input id="kmapActParamInp" type="text" value="${esc(selTrig.actions?.[0]?.type === 'SHOW_BANNER_TEXT' ? (selTrig.actions[0].params?.text || 'EVENT!') : selTrig.actions?.[0]?.type === 'FORCE_BOSS_ATTACK' ? (selTrig.actions[0].params?.attackSlot || 'A03') : selTrig.actions?.[0]?.type === 'PLAY_SFX_PATCH' ? (selTrig.actions[0].params?.patchId || 'sfx_riser_flame') : (selTrig.actions?.[0]?.params?.regionId || kmap.regions[0]?.id || 'reg_center'))}" style="width:100%;background:#0f172a;border:1px solid #334155;color:#f8fafc;border-radius:3px;padding:2px;font-size:10px;" />
                </label>
                <label style="display:flex;align-items:center;gap:6px;padding-top:14px;">
                  <input id="kmapOneShotChk" type="checkbox" ${selTrig.oneShot ? 'checked' : ''} />
                  One-Shot Trigger
                </label>
              </div>
            ` : `<div style="font-size:10.5px;color:#64748b;">No triggers yet. Click "+ Add Trigger" to script boss phases or region traps.</div>`}
          </div>
        </div>
      </div>
    `;

    bindEvents();
    drawArenaCanvas();
  }

  function bindEvents() {
    containerEl.querySelector('#kmapNameInp')?.addEventListener('change', (e) => {
      kmap.name = e.target.value.trim() || 'Custom Arena';
      emitChange('kmap_rename', { name: kmap.name });
    });
    containerEl.querySelector('#kmapBiomeSel')?.addEventListener('change', (e) => {
      kmap.biomePreset = e.target.value;
      emitChange('kmap_biome', { biomePreset: kmap.biomePreset });
    });
    containerEl.querySelectorAll('[data-kmap-tool]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeTool = btn.dataset.kmapTool;
        render();
      });
    });

    const cv = containerEl.querySelector('#kmapArenaCanvas');
    cv?.addEventListener('click', (ev) => {
      if (activeTool === 'select') return;
      const rect = cv.getBoundingClientRect();
      const cx = ((ev.clientX - rect.left) / Math.max(1, rect.width)) * cv.width;
      const cy = ((ev.clientY - rect.top) / Math.max(1, rect.height)) * cv.height;
      const sx = cv.width / kmap.arenaW;
      const sy = cv.height / (kmap.arenaH * FLOOR_SQUASH);
      const scale = Math.min(sx, sy) * 0.94;
      const offX = (cv.width - kmap.arenaW * scale) * 0.5;
      const offY = (cv.height - kmap.arenaH * FLOOR_SQUASH * scale) * 0.5;
      const wx = Math.round(Math.max(80, Math.min(kmap.arenaW - 80, (cx - offX) / scale)));
      const wy = Math.round(Math.max(80, Math.min(kmap.arenaH - 80, (cy - offY) / (scale * FLOOR_SQUASH))));

      if (activeTool === 'player' || activeTool === 'boss') {
        const existing = kmap.spawns.find((s) => s.kind === activeTool);
        if (existing) { existing.x = wx; existing.y = wy; }
        else kmap.spawns.push({ id: `spawn_${activeTool}`, kind: activeTool, entityId: activeTool === 'player' ? 'hero' : 'custom_boss', x: wx, y: wy });
      } else if (activeTool === 'mob') {
        kmap.spawns.push({ id: `spawn_mob_${kmap.spawns.length + 1}`, kind: 'mob', entityId: 'mob_shambler', x: wx, y: wy });
      } else if (activeTool === 'obstacle') {
        kmap.obstacles.push({ id: `obs_${kmap.obstacles.length + 1}`, kind: 'pillar', x: wx, y: wy, radius: 42, blocksMovement: true, blocksProjectiles: true });
      } else if (activeTool === 'region') {
        const id = `reg_${kmap.regions.length + 1}`;
        kmap.regions.push({ id, name: `Zone ${kmap.regions.length + 1}`, shape: 'circle', x: wx, y: wy, radius: 135, halfW: 135, halfH: 100, hazardActive: false, hazardDps: 18 });
      }
      emitChange('kmap_place', { tool: activeTool, x: wx, y: wy });
      render();
    });

    containerEl.querySelector('#btnKmapReset')?.addEventListener('click', () => {
      kmap = createDefaultKmap();
      selectedTriggerId = kmap.triggers[0]?.id || null;
      emitChange('kmap_reset', {});
      render();
    });

    containerEl.querySelector('#btnKmapExport')?.addEventListener('click', () => {
      const clean = normalizeKmap(kmap);
      const blob = new Blob([JSON.stringify(clean, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${clean.id}.kmap.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    });

    const fileInp = containerEl.querySelector('#kmapImportFile');
    containerEl.querySelector('#btnKmapImport')?.addEventListener('click', () => fileInp?.click());
    fileInp?.addEventListener('change', async (e) => {
      const f = e.target.files?.[0];
      if (!f) return;
      try {
        const parsed = JSON.parse(await f.text());
        const check = validateKmap(parsed);
        if (check.ok) {
          kmap = normalizeKmap(parsed);
          selectedTriggerId = kmap.triggers[0]?.id || null;
          emitChange('kmap_import', { id: kmap.id });
          render();
        }
      } catch { /* ignore invalid json */ }
    });

    containerEl.querySelector('#btnKmapTestArena')?.addEventListener('click', () => {
      if (typeof opts.onTestInArena === 'function') opts.onTestInArena(structuredClone(kmap));
    });

    containerEl.querySelector('#kmapTrigSel')?.addEventListener('change', (e) => {
      selectedTriggerId = e.target.value;
      render();
    });

    containerEl.querySelector('#btnKmapAddTrig')?.addEventListener('click', () => {
      const id = `trig_${Date.now().toString(36).slice(-4)}`;
      kmap.triggers.push({
        id,
        name: `Trigger ${kmap.triggers.length + 1}`,
        enabled: true,
        oneShot: true,
        event: { type: 'UNIT_ENTERS_REGION', params: { regionId: kmap.regions[0]?.id || 'reg_center' } },
        conditions: [],
        actions: [{ type: 'SHOW_BANNER_TEXT', params: { text: 'TRAP TRIGGERED!', durationSec: 2.5 } }],
      });
      selectedTriggerId = id;
      emitChange('kmap_trigger_add', { id });
      render();
    });

    containerEl.querySelector('#btnKmapDelTrig')?.addEventListener('click', () => {
      kmap.triggers = kmap.triggers.filter((t) => t.id !== selectedTriggerId);
      selectedTriggerId = kmap.triggers[0]?.id || null;
      emitChange('kmap_trigger_del', {});
      render();
    });

    const selTrig = kmap.triggers.find((t) => t.id === selectedTriggerId);
    if (selTrig) {
      containerEl.querySelector('#kmapEvTypeSel')?.addEventListener('change', (e) => {
        selTrig.event.type = e.target.value;
        emitChange('kmap_trigger_edit', { id: selTrig.id });
        render();
      });
      containerEl.querySelector('#kmapCondTypeSel')?.addEventListener('change', (e) => {
        selTrig.conditions = e.target.value ? [{ type: e.target.value, params: { phase: 1, percent: 50, regionId: kmap.regions[0]?.id || 'reg_center', maxRuns: 1 } }] : [];
        emitChange('kmap_trigger_edit', { id: selTrig.id });
      });
      containerEl.querySelector('#kmapActTypeSel')?.addEventListener('change', (e) => {
        const type = e.target.value;
        const params = type === 'SHOW_BANNER_TEXT'
          ? { text: 'EVENT TRIGGERED!', durationSec: 3 }
          : type === 'FORCE_BOSS_ATTACK'
            ? { attackSlot: 'A03' }
            : type === 'PLAY_SFX_PATCH'
              ? { patchId: 'sfx_riser_flame' }
              : { regionId: kmap.regions[0]?.id || 'reg_center', active: true, unitId: 'mob_shambler', count: 2, phase: 2 };
        selTrig.actions = [{ type, params }];
        emitChange('kmap_trigger_edit', { id: selTrig.id });
        render();
      });
      containerEl.querySelector('#kmapEvParamInp')?.addEventListener('change', (e) => {
        const val = e.target.value.trim();
        if (selTrig.event.type === 'BOSS_HP_BELOW') selTrig.event.params = { percent: Number(val) || 50 };
        else if (selTrig.event.type === 'TIMER_PERIODIC') selTrig.event.params = { intervalSec: Number(val) || 8 };
        else selTrig.event.params = { regionId: val || 'reg_center' };
        emitChange('kmap_trigger_edit', { id: selTrig.id });
      });
      containerEl.querySelector('#kmapActParamInp')?.addEventListener('change', (e) => {
        const val = e.target.value.trim();
        const act = selTrig.actions?.[0];
        if (!act) return;
        if (act.type === 'SHOW_BANNER_TEXT') act.params = { text: val || 'EVENT!', durationSec: 3 };
        else if (act.type === 'FORCE_BOSS_ATTACK') act.params = { attackSlot: val || 'A03' };
        else if (act.type === 'PLAY_SFX_PATCH') act.params = { patchId: val || 'sfx_riser_flame' };
        else act.params = { ...(act.params || {}), regionId: val || 'reg_center' };
        emitChange('kmap_trigger_edit', { id: selTrig.id });
      });
      containerEl.querySelector('#kmapOneShotChk')?.addEventListener('change', (e) => {
        selTrig.oneShot = e.target.checked;
        emitChange('kmap_trigger_edit', { id: selTrig.id });
      });
    }
  }

  render();

  return {
    getKmap() { return structuredClone(kmap); },
    setKmap(next) {
      kmap = normalizeKmap(next || createDefaultKmap());
      selectedTriggerId = kmap.triggers[0]?.id || null;
      persistDraft();
      render();
    },
    saveDraft: persistDraft,
    loadDraft() {
      if (!storageKey) return null;
      try {
        const saved = globalThis.localStorage?.getItem(storageKey);
        if (!saved) return null;
        kmap = normalizeKmap(JSON.parse(saved));
        selectedTriggerId = kmap.triggers[0]?.id || null;
        render();
        return structuredClone(kmap);
      } catch {
        return null;
      }
    },
    render,
  };
}
