/**
 * Anvil2D / KIZUNA — Unified Sandbox Workspace Adapter (ESM)
 *
 * Exposes existing Forge tools directly inside KIZUNA_CREATOR_SANDBOX.html via
 * lightweight ESM adapters with ZERO duplicated editors and ZERO inline script bloat:
 *   - Cold Review / Verdict Sync (candidate_compare_ledger.mjs -> single shared ledger)
 *   - Attacks & Projectiles (attack_dope_sheet.mjs)
 *   - SFX & Particles (sfx_particle_designer.mjs)
 *   - Environments / .kmap.json (kmap_editor.mjs + localStorage + /api/kmap)
 *   - Spells (item_spell_contracts.mjs inspector + persistent local draft overrides)
 *   - Cinematics (cinema_video_player.mjs manifest draft editor + /api/cinematics)
 *   - Mod Bundles / .kwad.json (kwad_composer_ui.mjs)
 *
 * Authority Guardrail: Never reports VERIFIED when #unifiedCanvas is blank or shader health fails.
 */

import { createCandidateCompareLedger, mountGlobalColdVerdictBar } from './candidate_compare_ledger.mjs';
import { mountAttackDopeSheet, createDefaultCustomAttacks } from './attack_dope_sheet.mjs';
import { mountSfxParticleDesigner, createDefaultCustomParticles, createDefaultCustomSfx } from './sfx_particle_designer.mjs';
import { mountKmapEditor } from './kmap_editor.mjs';
import { mountKwadComposer } from './kwad_composer_ui.mjs';
import { resolveSandboxParityBadgeState } from './sandbox_runtime_loader.mjs';
import { ITEM_SPECIAL_SPELL_PROFILES_233, resolveItemSpellExecutionSpec } from '../shared/item_spell_contracts.mjs';
import { MASTER_233_ITEMS_CATALOG } from '../shared/kizuna_items_db_233.mjs';
import {
  validateCinemaManifest,
  createCinemaVideoPlayer,
  CINEMA_BRIDGE_TYPES,
} from '../engine/cinema_video_player.mjs';
import { mountUnifiedLayeredForgeDrawer, UNIFIED_FORGE_MODES } from './unified_layered_forge.mjs';
import { BODY_PLANS, JOINT_LIMITS } from './rigging_skinning.mjs';
import { POSE_LIBRARY } from './animation_timeline.mjs';
import { createOfflineCreatorStore } from './offline_creator_store.mjs';
import { createOfflineAuthoringController } from './offline_authoring_workspace.mjs';
import { createCreatorAssetPackage } from '../shared/creator_asset_package.mjs';
import {
  threeWayMergeCreatorPackage,
  resolvePackageConflict,
  buildAiIntegrationPlanMarkdown,
  CONFLICT_RESOLUTIONS,
} from './creator_package_merge.mjs';

export const SANDBOX_ADAPTER_SCHEMA = 'ANVIL2D_SANDBOX_ADAPTER_V1';
const SPELL_DRAFT_LS_KEY = 'kizuna_sandbox_spell_drafts_v1';
const KMAP_DRAFT_LS_KEY = 'kizuna_sandbox_kmap_draft_v1';
const CINEMA_DRAFT_LS_KEY = 'kizuna_sandbox_cinematics_draft_v1';
const ATTACK_DRAFT_LS_KEY = 'kizuna_sandbox_attack_drafts_v1';
const SFX_DRAFT_LS_KEY = 'kizuna_sandbox_sfx_drafts_v1';

export const WORKSPACE_TABS = Object.freeze([
  { id: 'review', label: 'Cold Review' },
  { id: 'forge', label: 'Kitbash & Rig' },
  { id: 'attacks', label: 'Attacks & Projectiles' },
  { id: 'spells', label: 'Spells (233)' },
  { id: 'sfx', label: 'SFX & Particles' },
  { id: 'kmap', label: 'Environment (.kmap)' },
  { id: 'cinematics', label: 'Cinematics' },
  { id: 'kwad', label: 'Mod Bundle (.kwad)' },
  { id: 'offline', label: 'Offline & Sync' },
]);

function esc(v) {
  return String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function readLsJson(key, fallback = null) {
  try {
    const raw = globalThis.localStorage?.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function writeLsJson(key, value) {
  try {
    globalThis.localStorage?.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

function downloadJsonFile(filename, data) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Checks live canvas non-blankness and shader health without throwing.
 */
export function evaluateSandboxViewportTruth() {
  const cv = typeof document !== 'undefined' ? document.getElementById('unifiedCanvas') : null;
  const shaderDiag = typeof globalThis.__KIZUNA_SHADER_DIAG_SUMMARY__ === 'function'
    ? globalThis.__KIZUNA_SHADER_DIAG_SUMMARY__()
    : null;
  const canvasWidth = Number(cv?.width) || 0;
  const canvasHeight = Number(cv?.height) || 0;
  const st = globalThis.KIZUNA_UNIFIED_SANDBOX?.getState?.() || null;
  const manifestHashes = st?.manifestHashes || globalThis.__KIZUNA_SANDBOX_MANIFEST_HASHES__ || null;

  let hasDrawnPixels = false;
  if (cv && canvasWidth > 0 && canvasHeight > 0) {
    try {
      if (typeof document !== 'undefined' && typeof document.createElement === 'function') {
        const scratch = evaluateSandboxViewportTruth._scratch || (evaluateSandboxViewportTruth._scratch = document.createElement('canvas'));
        scratch.width = 16;
        scratch.height = 16;
        const sctx = scratch.getContext('2d', { willReadFrequently: true });
        if (sctx) {
          sctx.clearRect(0, 0, 16, 16);
          sctx.drawImage(cv, 0, 0, 16, 16);
          const sample = sctx.getImageData(0, 0, 16, 16).data;
          for (let i = 0; i < sample.length; i += 16) {
            if (sample[i] > 6 || sample[i + 1] > 6 || sample[i + 2] > 6) {
              hasDrawnPixels = true;
              break;
            }
          }
        } else {
          hasDrawnPixels = true;
        }
      } else {
        hasDrawnPixels = true;
      }
    } catch {
      hasDrawnPixels = true; // Tainted canvas fallback
    }
  }

  const badge = resolveSandboxParityBadgeState({
    manifestHashes,
    shaderDiag,
    canvasWidth,
    canvasHeight,
    renderError: hasDrawnPixels ? null : 'Canvas blank or unrendered',
  });
  return { hasDrawnPixels, shaderDiag, badge };
}

function resolveSandboxReviewContext() {
  const st = globalThis.KIZUNA_UNIFIED_SANDBOX?.getState?.() || {};
  const assetId = String(st.activeBossId || st.selectedFixture?.id || st.activeFixtureId || 'sandbox_viewport');
  const attackId = String(st.activeAttackId || st.selectedAttack || 'A01');
  return {
    assetKey: `${assetId}:${attackId}`,
    assetId,
    attackId,
    surface: 'sandbox',
    label: `${assetId} · ${attackId}`,
  };
}

function mountSpellsWorkspace(containerEl, statusFn) {
  const catalogList = Array.isArray(MASTER_233_ITEMS_CATALOG)
    ? MASTER_233_ITEMS_CATALOG
    : Object.values(MASTER_233_ITEMS_CATALOG || {});
  const spellKeys = Object.keys(ITEM_SPECIAL_SPELL_PROFILES_233 || {});
  let drafts = readLsJson(SPELL_DRAFT_LS_KEY, {}) || {};
  let activeKey = spellKeys[0] || '';
  let filter = '';

  function render() {
    const filtered = spellKeys.filter((k) => !filter || k.toLowerCase().includes(filter.toLowerCase()));
    if (!filtered.includes(activeKey) && filtered.length) activeKey = filtered[0];
    const baseSpec = activeKey ? (resolveItemSpellExecutionSpec(activeKey) || ITEM_SPECIAL_SPELL_PROFILES_233[activeKey] || {}) : {};
    const draft = drafts[activeKey] || {};
    const linkedItems = catalogList.filter((it) => it?.specialSpellKey === activeKey || it?.spellKey === activeKey).slice(0, 6);

    containerEl.innerHTML = `
      <div style="display:grid;grid-template-columns:220px 1fr;gap:10px;min-height:190px;color:#e2e8f0;font-size:11px;">
        <div style="display:flex;flex-direction:column;gap:6px;border-right:1px solid #1e293b;padding-right:8px;">
          <input id="usfSpellSearch" type="text" value="${esc(filter)}" placeholder="Filter spell key..." style="background:#0f172a;border:1px solid #334155;color:#f8fafc;border-radius:3px;padding:4px 6px;font-size:11px;" />
          <div style="max-height:175px;overflow-y:auto;display:flex;flex-direction:column;gap:2px;">
            ${filtered.map((k) => `<button type="button" data-spell-key="${esc(k)}" style="text-align:left;padding:4px 6px;border:1px solid ${k === activeKey ? '#d4a938' : 'transparent'};background:${k === activeKey ? '#261f12' : '#0b1220'};color:${drafts[k] ? '#7dd3fc' : '#cbd5e1'};border-radius:3px;cursor:pointer;font-family:monospace;font-size:10px;">${esc(k)}${drafts[k] ? ' *' : ''}</button>`).join('')}
          </div>
        </div>
        <div style="display:flex;flex-direction:column;gap:8px;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
            <strong style="color:#f6e08e;font-family:monospace;">${esc(activeKey || 'No spell selected')}</strong>
            <div style="display:flex;gap:6px;">
              <button type="button" id="usfSpellSave" style="padding:3px 9px;background:#1e3a5f;border:1px solid #38bdf8;color:#e0f2fe;border-radius:3px;cursor:pointer;font-size:10.5px;">Save Draft</button>
              <button type="button" id="usfSpellExport" style="padding:3px 9px;background:#1c2536;border:1px solid #94a3b8;color:#e2e8f0;border-radius:3px;cursor:pointer;font-size:10.5px;">Export Drafts</button>
              <button type="button" id="usfSpellReset" style="padding:3px 9px;background:#2a1719;border:1px solid #f87171;color:#fecaca;border-radius:3px;cursor:pointer;font-size:10.5px;">Reset Draft</button>
            </div>
          </div>
          <div style="display:grid;grid-template-columns:repeat(3, minmax(0,1fr));gap:6px;background:#090e19;border:1px solid #1e293b;border-radius:4px;padding:8px;">
            <label style="display:flex;flex-direction:column;gap:3px;">Display Label
              <input id="usfSpellLabel" type="text" value="${esc(draft.label ?? baseSpec.name ?? activeKey)}" style="background:#0f172a;border:1px solid #334155;color:#f8fafc;border-radius:3px;padding:3px 6px;font-size:10.5px;" />
            </label>
            <label style="display:flex;flex-direction:column;gap:3px;">Cooldown Frames (&gt;=90)
              <input id="usfSpellCd" type="number" min="90" max="1200" value="${esc(draft.cooldownFrames ?? baseSpec.cooldownFrames ?? 120)}" style="background:#0f172a;border:1px solid #334155;color:#f8fafc;border-radius:3px;padding:3px 6px;font-size:10.5px;" />
            </label>
            <label style="display:flex;flex-direction:column;gap:3px;">Element Tint
              <input id="usfSpellElem" type="text" value="${esc(draft.element ?? baseSpec.element ?? 'arcane')}" style="background:#0f172a;border:1px solid #334155;color:#f8fafc;border-radius:3px;padding:3px 6px;font-size:10.5px;" />
            </label>
          </div>
          <label style="display:flex;flex-direction:column;gap:3px;">Creator Draft Notes (non-destructive; canon contract untouched)
            <textarea id="usfSpellNotes" rows="2" style="background:#0f172a;border:1px solid #334155;color:#f8fafc;border-radius:3px;padding:5px 7px;font-size:10.5px;resize:vertical;">${esc(draft.notes ?? '')}</textarea>
          </label>
          <div style="font-size:10px;color:#94a3b8;font-family:monospace;">
            Linked catalog items: ${linkedItems.length ? linkedItems.map((it) => esc(it.name || it.id)).join(', ') : 'none direct'} | Canon contract keys: ${esc(Object.keys(baseSpec).slice(0, 8).join(', ') || 'default')}
          </div>
        </div>
      </div>
    `;

    containerEl.querySelector('#usfSpellSearch')?.addEventListener('input', (e) => {
      filter = e.target.value;
      render();
    });
    containerEl.querySelectorAll('[data-spell-key]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeKey = btn.dataset.spellKey || activeKey;
        render();
      });
    });
    containerEl.querySelector('#usfSpellSave')?.addEventListener('click', () => {
      if (!activeKey) return;
      const cd = Math.max(90, Math.min(1200, Number(containerEl.querySelector('#usfSpellCd')?.value) || 120));
      drafts[activeKey] = {
        label: containerEl.querySelector('#usfSpellLabel')?.value.trim() || activeKey,
        cooldownFrames: cd,
        element: containerEl.querySelector('#usfSpellElem')?.value.trim() || 'arcane',
        notes: containerEl.querySelector('#usfSpellNotes')?.value.trim() || '',
        updatedAt: new Date().toISOString(),
      };
      writeLsJson(SPELL_DRAFT_LS_KEY, drafts);
      statusFn(`Saved spell draft "${activeKey}" locally (canon contract untouched).`);
      render();
    });
    containerEl.querySelector('#usfSpellReset')?.addEventListener('click', () => {
      if (!activeKey || !drafts[activeKey]) return;
      delete drafts[activeKey];
      writeLsJson(SPELL_DRAFT_LS_KEY, drafts);
      statusFn(`Cleared local draft for "${activeKey}".`);
      render();
    });
    containerEl.querySelector('#usfSpellExport')?.addEventListener('click', () => {
      downloadJsonFile('kizuna_spell_drafts.json', {
        schema: 'ANVIL2D_SPELL_DRAFTS_V1',
        exportedAt: new Date().toISOString(),
        drafts,
      });
      statusFn('Exported kizuna_spell_drafts.json.');
    });
  }

  render();
  return { render };
}

function mountCinematicsWorkspace(containerEl, statusFn) {
  let manifest = readLsJson(CINEMA_DRAFT_LS_KEY, null);
  let activeSlotId = '';
  let loadState = manifest ? 'Loaded local draft' : 'Loading /api/cinematics...';
  let previewPlayer = null;

  async function ensureLoaded() {
    if (!manifest) {
      try {
        const res = await fetch('/api/cinematics', { cache: 'no-store' });
        if (res.ok) {
          const payload = await res.json();
          manifest = payload.draft || payload.canonical || null;
          loadState = payload.draft ? 'Loaded server draft override' : 'Loaded canonical manifest';
        }
      } catch {}
    }
    if (!manifest) {
      try {
        const res = await fetch('/assets/cinematics/cinematics_manifest.json', { cache: 'no-store' });
        if (res.ok) {
          manifest = await res.json();
          loadState = 'Loaded static cinematics_manifest.json';
        }
      } catch {
        loadState = 'Offline — no manifest cached yet';
      }
    }
    if (manifest?.slots?.length && !activeSlotId) {
      activeSlotId = manifest.slots[0].slotId || manifest.slots[0].id || '';
    }
    render();
  }

  function getSlots() {
    return Array.isArray(manifest?.slots) ? manifest.slots : [];
  }

  function render() {
    const slots = getSlots();
    const slot = slots.find((s) => (s.slotId || s.id) === activeSlotId) || slots[0] || null;
    if (slot) activeSlotId = slot.slotId || slot.id || '';
    const validation = manifest ? validateCinemaManifest(manifest) : { ok: false, errors: ['No manifest loaded'] };
    const bridgeValues = Object.values(CINEMA_BRIDGE_TYPES || { CUT: 'cut', BLACK_FADE: 'black_fade', FLASH_CUT: 'flash_cut', ASCII_DISSOLVE: 'ascii_dissolve' });

    containerEl.innerHTML = `
      <div style="display:flex;flex-direction:column;gap:8px;color:#e2e8f0;font-size:11px;">
        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
          <strong style="color:#f6e08e;">CINEMATICS MANIFEST DRAFTS</strong>
          <span style="font-size:10px;color:${validation.ok ? '#6ee7b7' : '#fca5a5'};font-family:monospace;">${validation.ok ? 'SCHEMA OK' : 'CHECK: ' + esc((validation.errors || []).slice(0, 1).join('; '))}</span>
          <span style="font-size:10px;color:#94a3b8;font-family:monospace;">(${esc(loadState)})</span>
          <div style="margin-left:auto;display:flex;gap:5px;">
            <button type="button" id="usfCinPreview" style="padding:3px 8px;background:#261f12;border:1px solid #d4a938;color:#f6e08e;border-radius:3px;cursor:pointer;font-size:10.5px;">Preview Slot</button>
            <button type="button" id="usfCinSave" style="padding:3px 8px;background:#1e3a5f;border:1px solid #38bdf8;color:#e0f2fe;border-radius:3px;cursor:pointer;font-size:10.5px;">Save Draft</button>
            <button type="button" id="usfCinExport" style="padding:3px 8px;background:#1c2536;border:1px solid #94a3b8;color:#e2e8f0;border-radius:3px;cursor:pointer;font-size:10.5px;">Export JSON</button>
          </div>
        </div>
        <div style="display:grid;grid-template-columns:200px 1fr;gap:10px;">
          <div style="display:flex;flex-direction:column;gap:2px;max-height:175px;overflow-y:auto;border-right:1px solid #1e293b;padding-right:8px;">
            ${slots.map((s) => {
              const sid = s.slotId || s.id || '';
              return `<button type="button" data-cin-slot="${esc(sid)}" style="text-align:left;padding:4px 6px;border:1px solid ${sid === activeSlotId ? '#d4a938' : 'transparent'};background:${sid === activeSlotId ? '#261f12' : '#0b1220'};color:#cbd5e1;border-radius:3px;cursor:pointer;font-family:monospace;font-size:10px;">${esc(sid)} <span style="color:#64748b;">[${esc(s.status || 'TBD')}]</span></button>`;
            }).join('') || '<span style="color:#64748b;">No slots loaded</span>'}
          </div>
          ${slot ? `
            <div style="display:flex;flex-direction:column;gap:6px;">
              <div style="display:grid;grid-template-columns:repeat(3, minmax(0,1fr));gap:6px;">
                <label style="display:flex;flex-direction:column;gap:2px;">Title
                  <input id="usfCinTitle" type="text" value="${esc(slot.title || '')}" style="background:#0f172a;border:1px solid #334155;color:#f8fafc;border-radius:3px;padding:3px 6px;font-size:10.5px;" />
                </label>
                <label style="display:flex;flex-direction:column;gap:2px;">Bridge Out
                  <select id="usfCinBridge" style="background:#0f172a;border:1px solid #334155;color:#f8fafc;border-radius:3px;padding:3px 6px;font-size:10.5px;">
                    ${bridgeValues.map((b) => `<option value="${esc(b)}" ${(slot.bridgeOutType || slot.bridgeOut || 'black_fade') === b ? 'selected' : ''}>${esc(b)}</option>`).join('')}
                  </select>
                </label>
                <label style="display:flex;flex-direction:column;gap:2px;">Duration (sec)
                  <input id="usfCinDur" type="number" min="1" max="300" value="${esc(slot.durationSec || 12)}" style="background:#0f172a;border:1px solid #334155;color:#f8fafc;border-radius:3px;padding:3px 6px;font-size:10.5px;" />
                </label>
              </div>
              <label style="display:flex;flex-direction:column;gap:2px;">Director Notes / Shot Summary (draft only; canonical manifest untouched)
                <textarea id="usfCinNotes" rows="2" style="background:#0f172a;border:1px solid #334155;color:#f8fafc;border-radius:3px;padding:5px 7px;font-size:10.5px;resize:vertical;">${esc(slot.description || slot.summary || '')}</textarea>
              </label>
              <div style="font-size:10px;color:#94a3b8;font-family:monospace;">Plates: ${Array.isArray(slot.plates) ? slot.plates.length : (Array.isArray(slot.storyboardPlates) ? slot.storyboardPlates.length : 0)} | Subtitles: ${Array.isArray(slot.subtitles) ? slot.subtitles.length : 0} | Playback: ${esc(slot.playbackType || 'storyboard_plates')}</div>
            </div>
          ` : '<div style="color:#94a3b8;">Select a slot to inspect or edit draft metadata.</div>'}
        </div>
      </div>
    `;

    containerEl.querySelectorAll('[data-cin-slot]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeSlotId = btn.dataset.cinSlot || '';
        render();
      });
    });

    const syncSlotFromInputs = () => {
      if (!slot) return;
      slot.title = containerEl.querySelector('#usfCinTitle')?.value ?? slot.title;
      slot.bridgeOutType = containerEl.querySelector('#usfCinBridge')?.value ?? slot.bridgeOutType ?? slot.bridgeOut;
      slot.durationSec = Math.max(1, Math.min(300, Number(containerEl.querySelector('#usfCinDur')?.value) || 12));
      slot.description = containerEl.querySelector('#usfCinNotes')?.value ?? slot.description;
    };

    containerEl.querySelector('#usfCinSave')?.addEventListener('click', async () => {
      if (!manifest) return;
      syncSlotFromInputs();
      writeLsJson(CINEMA_DRAFT_LS_KEY, manifest);
      let serverMsg = 'local only';
      try {
        const res = await fetch('/api/cinematics', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ manifest }),
        });
        if (res.ok) serverMsg = 'synced to pipeline/cinematics_draft.json';
        else serverMsg = `local saved (server HTTP ${res.status})`;
      } catch {
        serverMsg = 'local saved (offline)';
      }
      loadState = serverMsg;
      statusFn(`Cinematics draft saved: ${serverMsg}.`);
      render();
    });

    containerEl.querySelector('#usfCinExport')?.addEventListener('click', () => {
      if (!manifest) return;
      syncSlotFromInputs();
      downloadJsonFile('cinematics_manifest.draft.json', manifest);
      statusFn('Exported cinematics_manifest.draft.json.');
    });

    containerEl.querySelector('#usfCinPreview')?.addEventListener('click', async () => {
      if (!manifest || !activeSlotId) return;
      syncSlotFromInputs();
      try {
        if (!previewPlayer) {
          previewPlayer = createCinemaVideoPlayer({ manifestUrl: '/assets/cinematics/cinematics_manifest.json' });
        }
        if (typeof previewPlayer.playSlot === 'function') {
          const result = await previewPlayer.playSlot(activeSlotId, { manifest });
          if (result?.fallbackTriggered) {
            statusFn(`Slot "${activeSlotId}" validated (fallback: ${result.reason || 'pending_media'}).`);
          } else {
            statusFn(`Previewed cinematic slot "${activeSlotId}" (${result?.outcome || 'ok'}).`);
          }
        } else {
          statusFn(`Slot "${activeSlotId}" ready (use Sandbox Tier-2 Cinema player).`);
        }
      } catch (err) {
        statusFn(`Preview unavailable: ${err?.message || err}`);
      }
    });
  }

  render();
  ensureLoaded();
  return { render };
}

function mountForgeKitbashWorkspace(containerEl, statusFn) {
  let layeredForgeApi = null;
  let selectedPlanId = 'biped';
  let selectedPoseId = 'neutral_guard';
  let selectedModeId = 'boss';
  const planList = Object.values(BODY_PLANS || {});
  const poseList = Object.values(POSE_LIBRARY || {});

  function ensureLayeredDrawer() {
    if (!layeredForgeApi) {
      layeredForgeApi = mountUnifiedLayeredForgeDrawer({
        sandbox: globalThis.KIZUNA_UNIFIED_SANDBOX || null,
        documentRef: typeof document !== 'undefined' ? document : null,
      });
    }
    return layeredForgeApi;
  }

  function render() {
    const plan = BODY_PLANS[selectedPlanId] || planList[0] || { id: 'biped', label: 'Biped Hero', rigCfg: {} };
    const pose = POSE_LIBRARY[selectedPoseId] || poseList[0] || { id: 'neutral_guard', label: 'Neutral Guard', bones: {} };
    const boneCount = Object.keys(pose.bones || {}).length;
    const jointLimitCount = Object.keys(JOINT_LIMITS || {}).length;

    containerEl.innerHTML = `
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;color:#e2e8f0;font-size:11px;">
        <div style="display:flex;flex-direction:column;gap:6px;background:#090e19;border:1px solid #1e293b;border-radius:4px;padding:8px;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
            <strong style="color:#f6e08e;">10-MODE LAYERED KITBASH FORGE</strong>
            <button type="button" id="usfOpenLayeredModal" style="padding:4px 10px;background:#3b2c0c;border:1px solid #d4a938;color:#fef08a;border-radius:3px;cursor:pointer;font-size:10.5px;font-weight:700;">Launch Full Layered Forge</button>
          </div>
          <label style="display:flex;flex-direction:column;gap:3px;">Initial Forge Mode
            <select id="usfForgeModeSel" style="background:#0f172a;border:1px solid #334155;color:#f8fafc;border-radius:3px;padding:3px 6px;font-size:10.5px;">
              ${(UNIFIED_FORGE_MODES || []).map((m) => `<option value="${esc(m.id)}" ${m.id === selectedModeId ? 'selected' : ''}>${esc(m.label)}</option>`).join('')}
            </select>
          </label>
          <div style="font-size:10px;color:#94a3b8;line-height:1.45;">
            Non-destructive kitbash, vertex sculpt deltas, 14-material painting, 8-phase VFX curves, and socket parity mounted via unified_layered_forge.mjs (SHA-256 locked KPACKs stay untouched).
          </div>
        </div>
        <div style="display:flex;flex-direction:column;gap:6px;background:#090e19;border:1px solid #1e293b;border-radius:4px;padding:8px;">
          <strong style="color:#7dd3fc;">9-BODY-PLAN RIGGING &amp; POSE LIBRARY</strong>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">
            <label style="display:flex;flex-direction:column;gap:3px;">Body Plan (${planList.length})
              <select id="usfRigPlanSel" style="background:#0f172a;border:1px solid #334155;color:#f8fafc;border-radius:3px;padding:3px 6px;font-size:10.5px;">
                ${planList.map((p) => `<option value="${esc(p.id)}" ${p.id === selectedPlanId ? 'selected' : ''}>${esc(p.label || p.id)}</option>`).join('')}
              </select>
            </label>
            <label style="display:flex;flex-direction:column;gap:3px;">Pose Preset (${poseList.length})
              <select id="usfRigPoseSel" style="background:#0f172a;border:1px solid #334155;color:#f8fafc;border-radius:3px;padding:3px 6px;font-size:10.5px;">
                ${poseList.map((p) => `<option value="${esc(p.id)}" ${p.id === selectedPoseId ? 'selected' : ''}>${esc(p.label || p.id)}</option>`).join('')}
              </select>
            </label>
          </div>
          <div style="font-size:10px;color:#cbd5e1;font-family:monospace;">
            Plan: ${esc(plan.id)} | Rig Keys: ${esc(Object.keys(plan.rigCfg || {}).join(', ') || 'standard')} | Clamped Joints: ${jointLimitCount} | Active Pose Bones: ${boneCount}
          </div>
        </div>
      </div>
    `;

    containerEl.querySelector('#usfForgeModeSel')?.addEventListener('change', (e) => {
      selectedModeId = e.target.value;
    });
    containerEl.querySelector('#usfRigPlanSel')?.addEventListener('change', (e) => {
      selectedPlanId = e.target.value;
      statusFn(`Selected Body Plan: ${selectedPlanId}`);
      render();
    });
    containerEl.querySelector('#usfRigPoseSel')?.addEventListener('change', (e) => {
      selectedPoseId = e.target.value;
      statusFn(`Selected Pose Preset: ${selectedPoseId}`);
      render();
    });
    containerEl.querySelector('#usfOpenLayeredModal')?.addEventListener('click', () => {
      const api = ensureLayeredDrawer();
      if (api) {
        api.open();
        api.setMode?.(selectedModeId);
        statusFn(`Opened 10-Mode Layered Forge (${selectedModeId}).`);
      } else {
        statusFn('Layered Forge already active.');
      }
    });
  }

  render();
  return { render, openLayeredForge: () => ensureLayeredDrawer()?.open?.() };
}

function mountOfflineSyncWorkspace(containerEl, statusFn) {
  const offlineStore = createOfflineCreatorStore({
    fetchFn: typeof fetch === 'function' ? fetch.bind(globalThis) : null,
  });
  let latestMerge = null;
  let connectivity = offlineStore.connectivity || { badgeText: 'Checking offline storage...', mode: 'FULLY_OFFLINE' };

  const controller = createOfflineAuthoringController({
    offlineStore,
    toast: (msg) => statusFn(msg),
    onWorkspaceChanged: () => render(),
  });

  function render() {
    const st = controller.state;
    const pkg = st.activePkg;
    const snaps = st.snapshots || [];
    const unresolved = (latestMerge?.conflicts || []).filter((c) => c.status !== 'RESOLVED');

    containerEl.innerHTML = `
      <div style="display:grid;grid-template-columns:240px 1fr;gap:10px;color:#e2e8f0;font-size:11px;">
        <div style="display:flex;flex-direction:column;gap:6px;border-right:1px solid #1e293b;padding-right:8px;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
            <strong style="color:#f6e08e;">OFFLINE VAULT (${st.packages.length})</strong>
            <span style="font-size:9.5px;color:#6ee7b7;font-family:monospace;">${esc(connectivity.badgeText || 'Offline Ready')}</span>
          </div>
          <div style="display:flex;gap:4px;">
            <input id="usfOffNewName" type="text" placeholder="New package name..." style="flex:1;min-width:0;background:#0f172a;border:1px solid #334155;color:#f8fafc;border-radius:3px;padding:3px 6px;font-size:10.5px;" />
            <button type="button" id="usfOffCreateBtn" style="padding:3px 8px;background:#261f12;border:1px solid #d4a938;color:#f6e08e;border-radius:3px;cursor:pointer;font-size:10.5px;">+ New</button>
          </div>
          <div style="max-height:140px;overflow-y:auto;display:flex;flex-direction:column;gap:2px;">
            ${st.packages.map((p) => `<button type="button" data-off-sel="${esc(p.assetId)}" style="text-align:left;padding:4px 6px;border:1px solid ${p.assetId === st.activeAssetId ? '#d4a938' : '#1e293b'};background:${p.assetId === st.activeAssetId ? '#261f12' : '#0b1220'};color:#cbd5e1;border-radius:3px;cursor:pointer;font-size:10px;font-family:monospace;">${esc(p.displayName)} [${esc(p.assetType)}]</button>`).join('') || '<span style="color:#64748b;font-size:10px;">No local IndexedDB packages yet.</span>'}
          </div>
        </div>
        <div style="display:flex;flex-direction:column;gap:6px;">
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
            <strong style="color:#7dd3fc;">${pkg ? esc(`${pkg.displayName} (${pkg.sourceHashes?.packageSha256?.slice(0, 8) || 'unsaved'})`) : 'Select or Create Offline Package'}</strong>
            <div style="margin-left:auto;display:flex;gap:4px;flex-wrap:wrap;">
              <button type="button" id="usfOffSnapBtn" style="padding:3px 8px;background:#1e3a5f;border:1px solid #38bdf8;color:#e0f2fe;border-radius:3px;cursor:pointer;font-size:10px;">Snapshot</button>
              <button type="button" id="usfOffUndoBtn" style="padding:3px 7px;background:#111827;border:1px solid #475569;color:#e2e8f0;border-radius:3px;cursor:pointer;font-size:10px;">Undo</button>
              <button type="button" id="usfOffRedoBtn" style="padding:3px 7px;background:#111827;border:1px solid #475569;color:#e2e8f0;border-radius:3px;cursor:pointer;font-size:10px;">Redo</button>
              <button type="button" id="usfOffMergeTestBtn" style="padding:3px 8px;background:#2a1719;border:1px solid #f59e0b;color:#fde68a;border-radius:3px;cursor:pointer;font-size:10px;">3-Way Merge Check</button>
              <button type="button" id="usfOffExportBtn" style="padding:3px 8px;background:#1c2536;border:1px solid #94a3b8;color:#e2e8f0;border-radius:3px;cursor:pointer;font-size:10px;">Export .anvilpkg</button>
            </div>
          </div>
          <div style="font-size:10px;color:#94a3b8;font-family:monospace;">
            Snapshots: ${snaps.length} | Edits: ${(pkg?.creatorEdits || []).length} | Store: anvil2d_offline_creator_v1 (IndexedDB + localStorage fallback)
          </div>
          ${unresolved.length > 0 ? `
            <div style="background:#17121b;border:1px solid #f59e0b;border-radius:4px;padding:6px;display:flex;flex-direction:column;gap:4px;">
              <div style="display:flex;align-items:center;justify-content:space-between;">
                <span style="color:#fde68a;font-weight:700;">3-Way Conflict Diff (${unresolved.length} fields preserved — no silent overwrite)</span>
                <div style="display:flex;gap:4px;">
                  <button type="button" data-off-res-all="${CONFLICT_RESOLUTIONS.KEEP_CREATOR}" style="padding:2px 6px;background:#1e3a5f;border:1px solid #38bdf8;color:#e0f2fe;border-radius:2px;cursor:pointer;font-size:9.5px;">Keep Creator</button>
                  <button type="button" data-off-res-all="${CONFLICT_RESOLUTIONS.KEEP_PRODUCTION}" style="padding:2px 6px;background:#261f12;border:1px solid #d4a938;color:#fef08a;border-radius:2px;cursor:pointer;font-size:9.5px;">Keep Production</button>
                  <button type="button" data-off-res-all="${CONFLICT_RESOLUTIONS.SAVE_BOTH_VARIANT}" style="padding:2px 6px;background:#14532d;border:1px solid #22c55e;color:#dcfce7;border-radius:2px;cursor:pointer;font-size:9.5px;">Save Both Variant</button>
                </div>
              </div>
              <div style="font-size:9.5px;color:#cbd5e1;font-family:monospace;">${unresolved.slice(0, 3).map((c) => `${esc(c.fieldPath)}: Creator=${esc(JSON.stringify(c.creatorValue))} vs Prod=${esc(JSON.stringify(c.productionValue))}`).join(' | ')}</div>
            </div>
          ` : `<div style="font-size:10px;color:#64748b;background:#090e19;border:1px solid #1e293b;border-radius:4px;padding:6px;">${latestMerge ? esc(buildAiIntegrationPlanMarkdown(latestMerge).split('\n').slice(0, 3).join(' · ')) : 'Offline authoring & 3-way conflict resolver ready (Ctrl+S / snapshots stay non-destructive).'}</div>`}
        </div>
      </div>
    `;

    containerEl.querySelector('#usfOffCreateBtn')?.addEventListener('click', async () => {
      const name = containerEl.querySelector('#usfOffNewName')?.value?.trim() || 'Sanctum Custom Warden';
      await controller.createNewAsset({ assetType: 'BOSS', displayName: name });
    });
    containerEl.querySelectorAll('[data-off-sel]').forEach((b) => {
      b.addEventListener('click', () => { void controller.selectAsset(b.dataset.offSel); });
    });
    containerEl.querySelector('#usfOffSnapBtn')?.addEventListener('click', () => {
      void controller.saveNamedSnapshot(`Sandbox ${new Date().toISOString().slice(11, 19)}`);
    });
    containerEl.querySelector('#usfOffUndoBtn')?.addEventListener('click', () => { controller.undo(); });
    containerEl.querySelector('#usfOffRedoBtn')?.addEventListener('click', () => { controller.redo(); });
    containerEl.querySelector('#usfOffExportBtn')?.addEventListener('click', () => { controller.triggerValidatedDownload(); });
    containerEl.querySelector('#usfOffMergeTestBtn')?.addEventListener('click', () => {
      const base = pkg || createCreatorAssetPackage({ assetType: 'BOSS', displayName: 'Sandbox Warden' });
      const creatorPkg = createCreatorAssetPackage({ ...base, baseSnapshot: base });
      creatorPkg.materials.primaryHex = '#f97316';
      const prodPkg = createCreatorAssetPackage({ ...base, baseSnapshot: base });
      prodPkg.materials.primaryHex = '#38bdf8';
      latestMerge = threeWayMergeCreatorPackage(base, creatorPkg, prodPkg);
      statusFn(`3-way merge check: ${latestMerge.conflicts.length} conflict(s) flagged cleanly.`);
      render();
    });
    containerEl.querySelectorAll('[data-off-res-all]').forEach((b) => {
      b.addEventListener('click', async () => {
        if (!latestMerge) return;
        latestMerge = resolvePackageConflict(latestMerge, '*', b.dataset.offResAll);
        if (latestMerge.mergedPackage) {
          await offlineStore.savePackage(latestMerge.mergedPackage, { reason: 'sandbox_conflict_resolved' });
          st.activePkg = latestMerge.mergedPackage;
          st.packages = await offlineStore.listPackages();
        }
        statusFn(`Resolved conflicts with ${b.dataset.offResAll}.`);
        render();
      });
    });
  }

  void controller.initFromIndexedDb().then(async () => {
    connectivity = await offlineStore.probeConnectivity({ timeoutMs: 1200 });
    render();
  });

  render();
  return { render, controller, offlineStore };
}

export function initUnifiedSandboxWorkspaceAdapter() {
  if (typeof document === 'undefined' || document.getElementById('usf-workspace-dock')) return null;

  const dock = document.createElement('section');
  dock.id = 'usf-workspace-dock';
  dock.setAttribute('aria-label', 'Unified Sandbox Forge');
  const hasUnifiedStudioBar = Boolean(document.getElementById('kiz-studio-bar') || document.body.classList.contains('kiz-studio-mounted'));
  dock.style.cssText = [
    'position:fixed',
    'left:0',
    'right:0',
    'bottom:0',
    'z-index:4200',
    'background:rgba(8,12,21,0.96)',
    'border-top:1px solid rgba(212,169,56,0.52)',
    'color:#e2e8f0',
    'font-family:ui-sans-serif,system-ui,-apple-system,sans-serif',
    'box-shadow:0 -8px 28px rgba(0,0,0,0.55)',
    hasUnifiedStudioBar ? 'display:none' : 'display:block',
  ].join(';');

  dock.innerHTML = `
    <div id="usf-dock-bar" style="display:flex;align-items:center;gap:6px;padding:5px 10px;overflow-x:auto;scrollbar-width:thin;">
      <button type="button" id="usf-toggle-btn" style="padding:4px 9px;background:#261f12;border:1px solid #d4a938;color:#f6e08e;border-radius:3px;font-weight:700;font-size:10.5px;cursor:pointer;white-space:nowrap;">▲ UNIFIED FORGE</button>
      <div id="usf-tab-strip" style="display:flex;align-items:center;gap:4px;">
        ${WORKSPACE_TABS.map((t) => `<button type="button" data-usf-tab="${esc(t.id)}" style="padding:4px 8px;background:#111827;border:1px solid #334155;color:#cbd5e1;border-radius:3px;font-size:10.5px;font-weight:600;cursor:pointer;white-space:nowrap;">${esc(t.label)}</button>`).join('')}
      </div>
      <span id="usf-truth-badge" style="margin-left:auto;padding:2px 7px;border-radius:3px;font-family:monospace;font-size:9.5px;white-space:nowrap;background:#1f2937;border:1px solid #475569;color:#e2e8f0;">VIEWPORT: CHECKING</span>
      <span id="usf-status-msg" style="font-family:monospace;font-size:10px;color:#94a3b8;white-space:nowrap;max-width:280px;overflow:hidden;text-overflow:ellipsis;">Ready (ESM adapters active)</span>
    </div>
    <div id="usf-drawer-body" style="display:none;max-height:310px;overflow-y:auto;padding:10px 12px;border-top:1px solid rgba(148,163,184,0.22);background:#070b14;"></div>
  `;
  document.body.appendChild(dock);

  const drawer = dock.querySelector('#usf-drawer-body');
  const toggleBtn = dock.querySelector('#usf-toggle-btn');
  const statusEl = dock.querySelector('#usf-status-msg');
  const truthBadgeEl = dock.querySelector('#usf-truth-badge');
  let isOpen = false;
  let activeTab = 'review';
  const mountedApis = {};
  const tabContainers = {};

  function setStatus(msg) {
    if (statusEl) statusEl.textContent = String(msg || '');
  }

  function refreshTruthBadge() {
    if (!truthBadgeEl) return;
    const truth = evaluateSandboxViewportTruth();
    const { hasDrawnPixels, badge } = truth;
    const ok = Boolean(hasDrawnPixels && badge?.ok);
    const shaderBad = badge?.shaderHealthy === false;
    if (shaderBad) {
      truthBadgeEl.textContent = 'SHADER DIAGNOSTIC';
      truthBadgeEl.style.borderColor = '#ef4444';
      truthBadgeEl.style.color = '#fca5a5';
    } else if (!hasDrawnPixels) {
      truthBadgeEl.textContent = 'VIEWPORT: BLANK / UNVERIFIED';
      truthBadgeEl.style.borderColor = '#ef4444';
      truthBadgeEl.style.color = '#fca5a5';
    } else if (ok) {
      truthBadgeEl.textContent = 'CANVAS: LIVE · PARITY OK';
      truthBadgeEl.style.borderColor = '#10b981';
      truthBadgeEl.style.color = '#6ee7b7';
    } else {
      truthBadgeEl.textContent = 'CANVAS: LIVE · REVIEW PENDING';
      truthBadgeEl.style.borderColor = '#d4a938';
      truthBadgeEl.style.color = '#f6e08e';
    }
  }

  const sharedLedger = createCandidateCompareLedger({ sourceTool: 'sandbox' });
  let cachedKmap = readLsJson(KMAP_DRAFT_LS_KEY, null);

  function ensureTabMounted(tabId) {
    if (tabContainers[tabId]) return tabContainers[tabId];
    const host = document.createElement('div');
    host.dataset.usfPanel = tabId;
    host.style.display = 'none';
    drawer.appendChild(host);
    tabContainers[tabId] = host;

    if (tabId === 'review') {
      mountedApis.review = mountGlobalColdVerdictBar(host, sharedLedger, resolveSandboxReviewContext, {
        title: 'Sandbox Cold Review',
      });
    } else if (tabId === 'forge') {
      mountedApis.forge = mountForgeKitbashWorkspace(host, setStatus);
    } else if (tabId === 'attacks') {
      const saved = readLsJson(ATTACK_DRAFT_LS_KEY, null);
      mountedApis.attacks = mountAttackDopeSheet(host, {
        initialAttacks: saved || createDefaultCustomAttacks(),
        onChange(nextAttacks, meta) {
          writeLsJson(ATTACK_DRAFT_LS_KEY, nextAttacks);
          setStatus(`Attack draft saved (${meta?.slot || 'A01'}: ${meta?.action || 'edit'}).`);
        },
      });
    } else if (tabId === 'sfx') {
      const saved = readLsJson(SFX_DRAFT_LS_KEY, null) || {};
      mountedApis.sfx = mountSfxParticleDesigner(host, {
        initialParticles: saved.customParticles || createDefaultCustomParticles(),
        initialSfx: saved.customSfx || createDefaultCustomSfx(),
        initialBgmMotif: saved.customBgmMotif || null,
        onChange(payload) {
          writeLsJson(SFX_DRAFT_LS_KEY, {
            customParticles: payload.customParticles,
            customSfx: payload.customSfx,
            customBgmMotif: payload.customBgmMotif,
          });
          setStatus(`SFX/Particle draft saved (${payload.kind || 'fx'}).`);
        },
      });
    } else if (tabId === 'kmap') {
      mountedApis.kmap = mountKmapEditor(host, {
        storageKey: KMAP_DRAFT_LS_KEY,
        initialKmap: cachedKmap || undefined,
        onChange(nextKmap, meta) {
          cachedKmap = nextKmap;
          writeLsJson(KMAP_DRAFT_LS_KEY, nextKmap);
          setStatus(`.kmap draft saved locally (${meta?.action || 'edit'}).`);
        },
      });
      const syncRow = document.createElement('div');
      syncRow.style.cssText = 'display:flex;gap:6px;margin-top:6px;justify-content:flex-end;';
      syncRow.innerHTML = `
        <button type="button" id="usfKmapSyncServer" style="padding:3px 9px;background:#1e3a5f;border:1px solid #38bdf8;color:#e0f2fe;border-radius:3px;cursor:pointer;font-size:10.5px;">Save .kmap Draft to Server</button>
        <button type="button" id="usfKmapExportJson" style="padding:3px 9px;background:#1c2536;border:1px solid #94a3b8;color:#e2e8f0;border-radius:3px;cursor:pointer;font-size:10.5px;">Export .kmap.json</button>
      `;
      host.appendChild(syncRow);
      syncRow.querySelector('#usfKmapSyncServer')?.addEventListener('click', async () => {
        const km = mountedApis.kmap?.getKmap?.() || cachedKmap;
        if (!km) return;
        const id = String(km.id || km.name || 'sandbox_arena').toLowerCase().replace(/[^a-z0-9_-]+/g, '_').slice(0, 48) || 'sandbox_arena';
        try {
          const res = await fetch('/api/kmap', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id, kmap: km }),
          });
          if (res.ok) setStatus(`Saved .kmap "${id}" to server.`);
          else setStatus(`Local draft kept (server HTTP ${res.status}).`);
        } catch {
          setStatus('Offline — .kmap draft saved in localStorage.');
        }
      });
      syncRow.querySelector('#usfKmapExportJson')?.addEventListener('click', () => {
        const km = mountedApis.kmap?.getKmap?.() || cachedKmap;
        if (km) downloadJsonFile(`${km.id || 'sandbox_arena'}.kmap.json`, km);
      });
    } else if (tabId === 'spells') {
      mountedApis.spells = mountSpellsWorkspace(host, setStatus);
    } else if (tabId === 'cinematics') {
      mountedApis.cinematics = mountCinematicsWorkspace(host, setStatus);
    } else if (tabId === 'kwad') {
      mountedApis.kwad = mountKwadComposer(host, {
        getActiveCharacter: () => globalThis.KIZUNA_UNIFIED_SANDBOX?.getState?.() || null,
        getActiveKmap: () => mountedApis.kmap?.getKmap?.() || cachedKmap || null,
      });
    } else if (tabId === 'offline') {
      mountedApis.offline = mountOfflineSyncWorkspace(host, setStatus);
    }
    return host;
  }

  function showTab(tabId) {
    activeTab = tabId;
    if (!isOpen) {
      isOpen = true;
      drawer.style.display = 'block';
      toggleBtn.textContent = '▼ UNIFIED FORGE';
    }
    ensureTabMounted(tabId);
    for (const [id, el] of Object.entries(tabContainers)) {
      el.style.display = id === tabId ? 'block' : 'none';
    }
    dock.querySelectorAll('[data-usf-tab]').forEach((btn) => {
      const on = btn.dataset.usfTab === tabId;
      btn.style.borderColor = on ? '#d4a938' : '#334155';
      btn.style.background = on ? '#261f12' : '#111827';
      btn.style.color = on ? '#f6e08e' : '#cbd5e1';
    });
    refreshTruthBadge();
  }

  toggleBtn?.addEventListener('click', () => {
    isOpen = !isOpen;
    drawer.style.display = isOpen ? 'block' : 'none';
    toggleBtn.textContent = isOpen ? '▼ UNIFIED FORGE' : '▲ UNIFIED FORGE';
    if (isOpen) showTab(activeTab);
    refreshTruthBadge();
  });

  dock.querySelectorAll('[data-usf-tab]').forEach((btn) => {
    btn.addEventListener('click', () => showTab(btn.dataset.usfTab));
  });

  globalThis.addEventListener?.('kizuna-shader-diag', refreshTruthBadge);
  setTimeout(refreshTruthBadge, 1800);

  function mountToolInto(tabId, targetEl) {
    if (!targetEl) return null;
    const panel = ensureTabMounted(tabId);
    if (!panel) return null;
    panel.style.display = 'block';
    targetEl.innerHTML = '';
    targetEl.appendChild(panel);
    return mountedApis[tabId] || null;
  }

  const api = {
    schema: SANDBOX_ADAPTER_SCHEMA,
    openTab(tabId) {
      dock.style.display = 'block';
      showTab(tabId);
    },
    close() {
      isOpen = false;
      drawer.style.display = 'none';
      toggleBtn.textContent = '▲ UNIFIED FORGE';
      if (document.getElementById('kiz-studio-bar')) dock.style.display = 'none';
    },
    mountToolInto,
    evaluateSandboxViewportTruth,
    getSharedLedger: () => sharedLedger,
    getMountedTabs: () => Object.keys(mountedApis),
  };
  globalThis.__KIZUNA_UNIFIED_SANDBOX_ADAPTER__ = api;
  return api;
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => initUnifiedSandboxWorkspaceAdapter());
  } else {
    initUnifiedSandboxWorkspaceAdapter();
  }
}
