/**
 * KIZUNA — Shared Drop-In .GLB Model & Custom PBR Texture Studio Panel
 *
 * Powers the "📦 .GLB & PBR" inspector tab in KIZUNA_CREATOR_SANDBOX.html and
 * the enhanced .GLB / PBR drop-in workflow in KIZUNA_CHARACTER_FORGE.html.
 */

import { NANO_BANANA_PRO_PROMPTS } from '../shared/glb_ascii_loader.mjs';
import {
  setGlbPreviewOverride,
  updateGlbPreviewTransform,
  clearGlbPreviewOverride,
  setArenaCustomPbrTextures,
  clearArenaCustomPbrTextures,
  getGlbPipelineState,
  getShaderPassMode,
  setShaderPassMode,
} from '../shared/three_world_scenes.mjs';
import { EngineLiveSyncBridge } from './live_sync_bridge.mjs';
import { mountNanoBananaStudioWidget } from './nano_banana_client.mjs';

const _panelState = {
  role: 'boss',
  scale: 1.0,
  rotDeg: 0,
  soloStage: true,
  pbrTarget: 'floor',
  pbrRepeat: 6,
  diffuseFile: null,
  diffuseUrl: '',
  normalUrl: '',
  roughnessUrl: '',
  lastGlbFile: null,
  lastGlbName: '',
  manifest: null,
  statusText: 'Drop a .glb sculpt or PBR diffuse image to preview in 38° 3D + GLSL ASCII.',
  selectedPromptId: 'characterSculpt',
};

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[c]));
}

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read file bytes.'));
    reader.readAsDataURL(file);
  });
}

function sanitizeUploadFilename(name, fallbackExt) {
  const base = String(name || `asset${fallbackExt}`)
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '_')
    .replace(/^[^a-z0-9]+/, '');
  if (!base) return `asset_${Date.now()}${fallbackExt}`;
  return base.endsWith(fallbackExt) ? base : `${base}${fallbackExt}`;
}

export async function fetchGlbManifest() {
  try {
    const res = await fetch('/api/glb/manifest', { cache: 'no-store' });
    if (!res.ok) return null;
    const data = await res.json();
    _panelState.manifest = data;
    return data;
  } catch (_) {
    return null;
  }
}

async function uploadAssetToServer(category, filename, file) {
  const dataBase64 = await fileToBase64(file);
  const res = await fetch('/api/glb/upload', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ category, filename, dataBase64 }),
  });
  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(payload.error || `Upload failed (${res.status})`);
  }
  await fetchGlbManifest();
  return payload.asset;
}

export function mountGlbPbrInspectorPanel(container, opts = {}) {
  if (!container) return;
  const onRender = typeof opts.onRender === 'function' ? opts.onRender : () => {};
  const onSoloStageChange = typeof opts.onSoloStageChange === 'function' ? opts.onSoloStageChange : () => {};
  const getSoloStage = typeof opts.getSoloStage === 'function' ? opts.getSoloStage : () => _panelState.soloStage;

  async function refreshAndRender() {
    if (!_panelState.manifest) {
      await fetchGlbManifest();
    }
    draw();
  }

  function draw() {
    const pipeline = getGlbPipelineState();
    const activePass = getShaderPassMode();
    const roleInfo = pipeline.glbOverrides[_panelState.role];
    const soloOn = Boolean(getSoloStage());
    const manifestCats = _panelState.manifest?.categories || {};
    const savedModels = [
      ...(manifestCats.bosses || []),
      ...(manifestCats.characters || []),
      ...(manifestCats.props || []),
    ];
    const savedTextures = manifestCats.textures || [];
    const promptObj = NANO_BANANA_PRO_PROMPTS[_panelState.selectedPromptId] || NANO_BANANA_PRO_PROMPTS.characterSculpt;

    container.innerHTML = `
      <div class="insp-section">
        <div class="insp-sec-title">
          <span>📦 DROP-IN .GLB 3D MODEL</span>
          <span class="badge ${roleInfo ? 'approved' : 'pending'}">${roleInfo ? `LOADED (${roleInfo.meshCount}m)` : 'READY'}</span>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:6px;">
          <label style="font-size:10px;color:var(--text-muted);">Target Role
            <select id="glbRoleSelect" style="width:100%;margin-top:2px;">
              <option value="boss" ${_panelState.role === 'boss' ? 'selected' : ''}>Boss Override</option>
              <option value="hero" ${_panelState.role === 'hero' ? 'selected' : ''}>Hero Override</option>
              <option value="prop" ${_panelState.role === 'prop' ? 'selected' : ''}>Arena Prop / Altar</option>
            </select>
          </label>
          <label style="font-size:10px;color:var(--text-muted);">Shader Pass
            <select id="glbPassSelect" style="width:100%;margin-top:2px;">
              <option value="FINAL_ASCII" ${activePass === 'FINAL_ASCII' ? 'selected' : ''}>FINAL_ASCII (GLSL)</option>
              <option value="LIT_3D_PBR" ${activePass === 'LIT_3D_PBR' ? 'selected' : ''}>LIT_3D_PBR (Raw 3D)</option>
              <option value="NORMALS_AND_DEPTH" ${activePass === 'NORMALS_AND_DEPTH' ? 'selected' : ''}>NORMALS &amp; DEPTH</option>
            </select>
          </label>
        </div>

        <div id="glbDropZone" style="border:1.5px dashed #38bdf8;background:#071120;border-radius:6px;padding:10px;text-align:center;cursor:pointer;margin-bottom:6px;">
          <div style="font-size:11px;font-weight:700;color:#bae6fd;">Drop .GLB Here or Click to Pick</div>
          <div style="font-size:9.5px;color:#94a3b8;margin-top:2px;">Auto-snaps min.y = 0 (38° GROUND_ANCHOR), casts shadows, ACES PBR + ASCII</div>
          <input id="inpSandboxGlbFile" type="file" accept=".glb,.gltf" style="display:none;" />
        </div>

        <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:6px;">
          <label style="font-size:10px;color:var(--text-muted);">Scale (<span id="glbScaleVal">${_panelState.scale.toFixed(2)}×</span>)
            <input id="rngSandboxGlbScale" type="range" min="0.4" max="2.2" step="0.05" value="${_panelState.scale}" style="width:100%;" />
          </label>
          <label style="font-size:10px;color:var(--text-muted);">Rotation (<span id="glbRotVal">${_panelState.rotDeg}°</span>)
            <input id="rngSandboxGlbRot" type="range" min="-180" max="180" step="5" value="${_panelState.rotDeg}" style="width:100%;" />
          </label>
        </div>

        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:6px;">
          <button id="btnGlbToggleSolo" class="${soloOn ? 'active' : ''}" type="button" style="flex:1;font-size:10px;">Solo 3D Stage: ${soloOn ? 'ON' : 'OFF'}</button>
          <button id="btnGlbSaveLibrary" type="button" style="flex:1;font-size:10px;" ${_panelState.lastGlbFile ? '' : 'disabled'}>Save to models/glb</button>
          <button id="btnGlbClearRole" type="button" style="font-size:10px;">Clear</button>
        </div>

        ${roleInfo ? `
          <div class="kv-row"><span class="kv-key">Loaded Asset</span><span class="kv-val">${esc(roleInfo.name)}</span></div>
          <div class="kv-row"><span class="kv-key">Ground Anchor min.y</span><span class="kv-val" style="color:#4ade80;">${Number(roleInfo.bounds?.min?.[1] || 0).toFixed(4)} (H: ${Number(roleInfo.bounds?.size?.[1] || 0).toFixed(2)}u)</span></div>
          <div class="kv-row"><span class="kv-key">Animation Clips</span><span class="kv-val">${roleInfo.animations?.length ? esc(roleInfo.animations.join(', ')) : 'Static Mesh'}</span></div>
        ` : ''}

        ${savedModels.length ? `
          <label style="font-size:10px;color:var(--text-muted);margin-top:4px;display:block;">Library (models/glb/):
            <select id="selGlbLibrary" style="width:100%;margin-top:2px;">
              <option value="">Load saved .glb from library...</option>
              ${savedModels.map((m) => `<option value="${esc(m.url)}">[${esc(m.category)}] ${esc(m.filename)}</option>`).join('')}
            </select>
          </label>
        ` : `<div style="font-size:9.5px;color:var(--text-muted);">Library folders ready: models/glb/{characters,bosses,props}</div>`}
      </div>

      <div class="insp-section">
        <div class="insp-sec-title">
          <span>🧱 CUSTOM PBR ARENA TEXTURES</span>
          <span class="badge ${pipeline.customPbr.active ? 'approved' : 'pending'}">${pipeline.customPbr.active ? 'ACTIVE' : 'DEFAULT'}</span>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:6px;">
          <label style="font-size:10px;color:var(--text-muted);">Surface Target
            <select id="selPbrTarget" style="width:100%;margin-top:2px;">
              <option value="floor" ${_panelState.pbrTarget === 'floor' ? 'selected' : ''}>Arena Floor &amp; Tiles</option>
              <option value="wall" ${_panelState.pbrTarget === 'wall' ? 'selected' : ''}>Gothic Perimeter Walls</option>
              <option value="both" ${_panelState.pbrTarget === 'both' ? 'selected' : ''}>Floor + Walls</option>
            </select>
          </label>
          <label style="font-size:10px;color:var(--text-muted);">Tile Repeat (<span id="pbrRepVal">${_panelState.pbrRepeat}×</span>)
            <input id="rngPbrRepeat" type="range" min="1" max="12" step="1" value="${_panelState.pbrRepeat}" style="width:100%;" />
          </label>
        </div>

        <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:4px;margin-bottom:6px;">
          <button id="btnPickPbrDiffuse" type="button" style="font-size:10px;${_panelState.diffuseUrl ? 'border-color:#38bdf8;color:#bae6fd;' : ''}">1. Diffuse</button>
          <button id="btnPickPbrNormal" type="button" style="font-size:10px;${_panelState.normalUrl ? 'border-color:#4ade80;' : ''}">2. Normal</button>
          <button id="btnPickPbrRoughness" type="button" style="font-size:10px;${_panelState.roughnessUrl ? 'border-color:#f59e0b;' : ''}">3. Roughness</button>
        </div>
        <input id="inpPbrDiffuse" type="file" accept="image/png,image/jpeg,image/webp" style="display:none;" />
        <input id="inpPbrNormal" type="file" accept="image/png,image/jpeg,image/webp" style="display:none;" />
        <input id="inpPbrRoughness" type="file" accept="image/png,image/jpeg,image/webp" style="display:none;" />

        <div style="font-size:9.5px;color:#94a3b8;margin-bottom:6px;">
          Diffuse-only drops automatically synthesize seamless Sobel Normal &amp; Roughness maps.
        </div>

        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button id="btnApplyPbrTextures" class="active" type="button" style="flex:1;font-size:10px;" ${_panelState.diffuseUrl ? '' : 'disabled'}>Apply PBR Maps</button>
          <button id="btnSavePbrTexture" type="button" style="font-size:10px;" ${_panelState.diffuseFile ? '' : 'disabled'}>Save Diffuse</button>
          <button id="btnClearPbrTextures" type="button" style="font-size:10px;">Reset Stone</button>
        </div>

        ${savedTextures.length ? `
          <label style="font-size:10px;color:var(--text-muted);margin-top:6px;display:block;">Saved PBR Textures (models/glb/textures/):
            <select id="selSavedTexture" style="width:100%;margin-top:2px;">
              <option value="">Apply saved texture as Diffuse...</option>
              ${savedTextures.map((t) => `<option value="${esc(t.url)}">${esc(t.filename)}</option>`).join('')}
            </select>
          </label>
        ` : ''}
      </div>

      <div class="insp-section">
        <div class="insp-sec-title"><span>✨ NANO BANANA PRO PROMPTS &amp; LIVE SYNC</span></div>
        <select id="selNanoPrompt" style="width:100%;margin-bottom:6px;">
          ${Object.values(NANO_BANANA_PRO_PROMPTS).map((p) => `<option value="${esc(p.id)}" ${_panelState.selectedPromptId === p.id ? 'selected' : ''}>${esc(p.label)}</option>`).join('')}
        </select>
        <textarea id="txtNanoPrompt" readonly rows="4" style="width:100%;background:#060b14;color:#cbd5e1;border:1px solid #1e293b;border-radius:4px;padding:6px;font-size:9.5px;resize:vertical;">${esc(promptObj.prompt)}</textarea>
        <div style="display:flex;gap:6px;margin-top:6px;">
          <button id="btnCopyNanoPrompt" type="button" style="flex:1;font-size:10px;">📋 Copy Prompt</button>
          <button id="btnPushGlbToPlay" type="button" style="flex:1;font-size:10px;background:#0369a1;color:#f0f9ff;border-color:#38bdf8;">⚡ Push Saved Assets → /play</button>
        </div>
        <div id="glbPanelStatus" style="margin-top:6px;font-size:9.5px;color:#38bdf8;font-family:var(--font-mono);">${esc(_panelState.statusText)}</div>
        <div id="glbNanoStudioHost" style="border-top:1px solid rgba(148,163,184,0.18);margin-top:8px;padding-top:6px;"></div>
      </div>
    `;

    const setStatus = (msg) => {
      _panelState.statusText = msg;
      const el = document.getElementById('glbPanelStatus');
      if (el) el.textContent = msg;
    };

    const handleGlbFileOrUrl = async (fileOrUrl, nameHint) => {
      try {
        setStatus(`Loading ${nameHint}...`);
        const isFile = typeof File !== 'undefined' && fileOrUrl instanceof File;
        const source = isFile ? await fileOrUrl.arrayBuffer() : fileOrUrl;
        const info = await setGlbPreviewOverride({
          role: _panelState.role,
          source,
          url: isFile ? '' : String(fileOrUrl),
          name: nameHint,
          scale: _panelState.scale,
          rotY: (_panelState.rotDeg * Math.PI) / 180,
        });
        if (isFile) _panelState.lastGlbFile = fileOrUrl;
        _panelState.lastGlbName = nameHint;
        onSoloStageChange(true);
        _panelState.soloStage = true;
        _panelState.statusText = `Mounted "${info.name}" as ${_panelState.role} (${info.meshCount} meshes, min.y=${Number(info.bounds?.min?.[1] || 0).toFixed(3)})`;
        draw();
        onRender();
      } catch (err) {
        setStatus(`Error: ${err?.message || err}`);
      }
    };

    document.getElementById('glbRoleSelect')?.addEventListener('change', (e) => {
      _panelState.role = e.target.value;
      draw();
    });

    document.getElementById('glbPassSelect')?.addEventListener('change', (e) => {
      setShaderPassMode(e.target.value);
      setStatus(`Shader Pass -> ${e.target.value}`);
      onRender();
      draw();
    });

    const dz = document.getElementById('glbDropZone');
    const inpGlb = document.getElementById('inpSandboxGlbFile');
    dz?.addEventListener('click', () => inpGlb?.click());
    dz?.addEventListener('dragover', (e) => {
      e.preventDefault();
      dz.style.background = '#0c233f';
    });
    dz?.addEventListener('dragleave', () => {
      dz.style.background = '#071120';
    });
    dz?.addEventListener('drop', (e) => {
      e.preventDefault();
      dz.style.background = '#071120';
      const file = e.dataTransfer?.files?.[0];
      if (file) handleGlbFileOrUrl(file, file.name);
    });
    inpGlb?.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (file) handleGlbFileOrUrl(file, file.name);
      e.target.value = '';
    });

    document.getElementById('rngSandboxGlbScale')?.addEventListener('input', (e) => {
      _panelState.scale = Number(e.target.value) || 1;
      const lbl = document.getElementById('glbScaleVal');
      if (lbl) lbl.textContent = `${_panelState.scale.toFixed(2)}×`;
      updateGlbPreviewTransform(_panelState.role, { scale: _panelState.scale });
      onRender();
    });

    document.getElementById('rngSandboxGlbRot')?.addEventListener('input', (e) => {
      _panelState.rotDeg = Number(e.target.value) || 0;
      const lbl = document.getElementById('glbRotVal');
      if (lbl) lbl.textContent = `${_panelState.rotDeg}°`;
      updateGlbPreviewTransform(_panelState.role, { rotY: (_panelState.rotDeg * Math.PI) / 180 });
      onRender();
    });

    document.getElementById('btnGlbToggleSolo')?.addEventListener('click', () => {
      const next = !Boolean(getSoloStage());
      _panelState.soloStage = next;
      onSoloStageChange(next);
      onRender();
      draw();
    });

    document.getElementById('btnGlbClearRole')?.addEventListener('click', () => {
      clearGlbPreviewOverride(_panelState.role);
      const anyLeft = Object.values(getGlbPipelineState().glbOverrides).some(Boolean);
      if (!anyLeft) {
        _panelState.soloStage = false;
        onSoloStageChange(false);
      }
      _panelState.statusText = `Cleared ${_panelState.role} .GLB override.`;
      onRender();
      draw();
    });

    document.getElementById('btnGlbSaveLibrary')?.addEventListener('click', async () => {
      if (!_panelState.lastGlbFile) return;
      try {
        const cat = _panelState.role === 'hero' ? 'characters' : (_panelState.role === 'prop' ? 'props' : 'bosses');
        const fname = sanitizeUploadFilename(_panelState.lastGlbFile.name, '.glb');
        setStatus(`Uploading ${fname} -> models/glb/${cat}/...`);
        const saved = await uploadAssetToServer(cat, fname, _panelState.lastGlbFile);
        const slot = getGlbPipelineState().glbOverrides[_panelState.role];
        if (slot) {
          await setGlbPreviewOverride({
            role: _panelState.role,
            url: saved.url,
            name: saved.filename,
            scale: _panelState.scale,
            rotY: (_panelState.rotDeg * Math.PI) / 180,
          });
        }
        _panelState.statusText = `Saved ${saved.url} (${Math.round(saved.sizeBytes / 1024)} KB)`;
        draw();
      } catch (err) {
        setStatus(`Upload error: ${err?.message || err}`);
      }
    });

    document.getElementById('selGlbLibrary')?.addEventListener('change', (e) => {
      const url = e.target.value;
      if (!url) return;
      const filename = url.split('/').pop() || 'library.glb';
      handleGlbFileOrUrl(url, filename);
    });

    document.getElementById('selPbrTarget')?.addEventListener('change', (e) => {
      _panelState.pbrTarget = e.target.value;
    });

    document.getElementById('rngPbrRepeat')?.addEventListener('input', (e) => {
      _panelState.pbrRepeat = Number(e.target.value) || 6;
      const lbl = document.getElementById('pbrRepVal');
      if (lbl) lbl.textContent = `${_panelState.pbrRepeat}×`;
    });

    const wireTextureButton = (btnId, inpId, slotKey, fileKey) => {
      const btn = document.getElementById(btnId);
      const inp = document.getElementById(inpId);
      btn?.addEventListener('click', () => inp?.click());
      inp?.addEventListener('change', (e) => {
        const f = e.target.files?.[0];
        if (!f) return;
        const prev = _panelState[slotKey];
        if (prev && prev.startsWith('blob:')) URL.revokeObjectURL(prev);
        _panelState[slotKey] = URL.createObjectURL(f);
        if (fileKey) _panelState[fileKey] = f;
        _panelState.statusText = `Staged ${f.name}. Click "Apply PBR Maps".`;
        draw();
      });
    };
    wireTextureButton('btnPickPbrDiffuse', 'inpPbrDiffuse', 'diffuseUrl', 'diffuseFile');
    wireTextureButton('btnPickPbrNormal', 'inpPbrNormal', 'normalUrl', null);
    wireTextureButton('btnPickPbrRoughness', 'inpPbrRoughness', 'roughnessUrl', null);

    document.getElementById('btnApplyPbrTextures')?.addEventListener('click', async () => {
      if (!_panelState.diffuseUrl) return;
      try {
        setStatus('Building PBR textures + Sobel normal/roughness...');
        const res = await setArenaCustomPbrTextures({
          target: _panelState.pbrTarget,
          diffuseUrl: _panelState.diffuseUrl,
          normalUrl: _panelState.normalUrl || undefined,
          roughnessUrl: _panelState.roughnessUrl || undefined,
          repeatX: _panelState.pbrRepeat,
          repeatY: _panelState.pbrRepeat,
        });
        _panelState.statusText = `Applied PBR (${res.target}, Sobel/Norm=${res.hasNormal}, Rough=${res.hasRoughness})`;
        onRender();
        draw();
      } catch (err) {
        setStatus(`PBR Error: ${err?.message || err}`);
      }
    });

    document.getElementById('btnSavePbrTexture')?.addEventListener('click', async () => {
      if (!_panelState.diffuseFile) return;
      try {
        const extMatch = _panelState.diffuseFile.name.toLowerCase().match(/\.(png|jpg|jpeg|webp)$/);
        const ext = extMatch ? extMatch[0] : '.png';
        const fname = sanitizeUploadFilename(_panelState.diffuseFile.name, ext);
        const saved = await uploadAssetToServer('textures', fname, _panelState.diffuseFile);
        _panelState.diffuseUrl = saved.url;
        _panelState.statusText = `Saved ${saved.url}`;
        draw();
      } catch (err) {
        setStatus(`Upload error: ${err?.message || err}`);
      }
    });

    document.getElementById('btnClearPbrTextures')?.addEventListener('click', () => {
      clearArenaCustomPbrTextures();
      _panelState.diffuseUrl = '';
      _panelState.normalUrl = '';
      _panelState.roughnessUrl = '';
      _panelState.diffuseFile = null;
      _panelState.statusText = 'Restored default procedural dark-slate PBR stone.';
      onRender();
      draw();
    });

    document.getElementById('selSavedTexture')?.addEventListener('change', async (e) => {
      const url = e.target.value;
      if (!url) return;
      _panelState.diffuseUrl = url;
      _panelState.normalUrl = '';
      _panelState.roughnessUrl = '';
      const res = await setArenaCustomPbrTextures({
        target: _panelState.pbrTarget,
        diffuseUrl: url,
        repeatX: _panelState.pbrRepeat,
        repeatY: _panelState.pbrRepeat,
      });
      _panelState.statusText = `Applied library PBR texture (${res.target})`;
      onRender();
      draw();
    });

    document.getElementById('selNanoPrompt')?.addEventListener('change', (e) => {
      _panelState.selectedPromptId = e.target.value;
      draw();
    });

    document.getElementById('btnCopyNanoPrompt')?.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(promptObj.prompt);
        setStatus(`Copied "${promptObj.label}" prompt to clipboard!`);
      } catch (_) {
        const ta = document.getElementById('txtNanoPrompt');
        ta?.select?.();
        setStatus('Prompt selected for copy.');
      }
    });

    document.getElementById('btnPushGlbToPlay')?.addEventListener('click', () => {
      const st = getGlbPipelineState();
      const bridge = new EngineLiveSyncBridge({ sourceTool: 'sandbox_glb_pbr' });
      const payload = {
        slot: 'boss_intro',
        bossId: st.glbOverrides.boss ? 'lina_reverse' : 'ronin',
        glbUrls: {
          hero: st.glbOverrides.hero?.url ? { url: st.glbOverrides.hero.url, scale: st.glbOverrides.hero.scale, rotY: st.glbOverrides.hero.rotY } : null,
          boss: st.glbOverrides.boss?.url ? { url: st.glbOverrides.boss.url, scale: st.glbOverrides.boss.scale, rotY: st.glbOverrides.boss.rotY } : null,
          prop: st.glbOverrides.prop?.url ? { url: st.glbOverrides.prop.url, scale: st.glbOverrides.prop.scale, rotY: st.glbOverrides.prop.rotY } : null,
        },
        customPbr: (_panelState.diffuseUrl && !_panelState.diffuseUrl.startsWith('blob:'))
          ? { diffuseUrl: _panelState.diffuseUrl, target: _panelState.pbrTarget, repeatX: _panelState.pbrRepeat, repeatY: _panelState.pbrRepeat }
          : null,
      };
      bridge.publishHotInjectScenario(payload);
      setStatus('Broadcasted HOT_INJECT_SCENARIO (.GLB + PBR) to /play.');
    });

    const nbHost = document.getElementById('glbNanoStudioHost');
    if (nbHost) {
      mountNanoBananaStudioWidget(nbHost, {
        instanceId: 'sandbox_pbr',
        defaultOperation: 'material_variation',
        onPreviewCandidate: async (cand) => {
          _panelState.diffuseUrl = cand.imageUrl;
          _panelState.normalUrl = '';
          _panelState.roughnessUrl = '';
          const res = await setArenaCustomPbrTextures({
            target: _panelState.pbrTarget,
            diffuseUrl: cand.imageUrl,
            repeatX: _panelState.pbrRepeat,
            repeatY: _panelState.pbrRepeat,
          });
          setStatus(`Previewing candidate "${cand.id}" (${res.target}, Sobel Normal=${res.hasNormal})`);
          onRender();
        },
        onPromoted: async (_cand, asset) => {
          _panelState.diffuseUrl = asset.url;
          await fetchGlbManifest();
          await setArenaCustomPbrTextures({
            target: _panelState.pbrTarget,
            diffuseUrl: asset.url,
            repeatX: _panelState.pbrRepeat,
            repeatY: _panelState.pbrRepeat,
          });
          onRender();
          draw();
        },
        onRolledBack: async () => {
          clearArenaCustomPbrTextures();
          _panelState.diffuseUrl = '';
          await fetchGlbManifest();
          onRender();
          draw();
        },
      });
    }
  }

  refreshAndRender();
}
