/**
 * KIZUNA / ANVIL2D — Shared Nano Banana Art Assistant Client & Widget
 *
 * Reusable across existing Forge panels:
 *   - Combat Sandbox `📦 .GLB & PBR` Inspector (`src/forge/glb_pbr_studio_panel.mjs`)
 *   - Character Forge `Material` Tab & `Item Forge (233)` (`KIZUNA_CHARACTER_FORGE.html`)
 *
 * Strictly non-destructive:
 *   - Zero browser API keys or API key inputs
 *   - Generates / imports into `CANDIDATE / UNREVIEWED` vault (`models/custom/candidates/`)
 *   - Supports Sobel PBR / 3D-to-ASCII preview, 1-click Promote, 1-click Rollback, & Cancel
 */

export const NANO_BANANA_CLIENT_OPS = Object.freeze([
  { id: 'material_variation', label: 'Material / Surface Variation' },
  { id: 'surface_refine', label: 'Surface Refine / Masked Repaint' },
  { id: 'component_reference', label: 'Component / Relief Study (Alpha)' },
  { id: 'item_component', label: 'Item Forge Metallurgy / Gem Study' },
  { id: 'environment_concept', label: 'Environment / Arena Concept' },
  { id: 'projectile_study', label: 'Projectile / VFX Core Study' },
  { id: 'upscale', label: 'Upscale Reference (2K)' },
  { id: 'layer_decompose', label: 'Decompose into RGBA Layers' },
]);

export const NANO_BANANA_CLIENT_MATERIALS = Object.freeze([
  { id: 'obsidian', label: 'Obsidian Monolith' },
  { id: 'basalt', label: 'Carved Basalt Stone' },
  { id: 'steel', label: 'Forged Dark Steel' },
  { id: 'tarnished_brass', label: 'Gilded / Oxidized Bronze' },
  { id: 'ancient_ivory', label: 'Ancient Carved Bone' },
  { id: 'crimson_lacquer', label: 'Wuxia Lacquer & Jade' },
  { id: 'crystal', label: 'Crystalline Quartz / Amber' },
  { id: 'ember_forge', label: 'Incandescent Ember / Magma' },
]);

export const NANO_BANANA_CLIENT_BIOMES = Object.freeze([
  { id: 'obsidian_courtyard', label: 'Obsidian Courtyard (Tang-Gothic)' },
  { id: 'amber_catacombs', label: 'Amber Catacombs (Zimbabwe-Lalibela)' },
  { id: 'sunken_foundry', label: 'Sunken Foundry (Andean Solar)' },
  { id: 'briar_abyss', label: 'Briar Abyss (Khmer-Wuxia)' },
  { id: 'astral_sanctum', label: 'Astral Sanctum (Observatory-Xianxia)' },
]);

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[c]));
}

function buildHeaders(studioToken, withJson = true) {
  const h = {};
  if (withJson) h['Content-Type'] = 'application/json';
  if (studioToken) h['x-kizuna-studio-token'] = studioToken;
  return h;
}

async function readJsonResponse(res) {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `HTTP ${res.status}`);
    err.status = res.status;
    err.code = data.code || 'HTTP_ERROR';
    throw err;
  }
  return data;
}

export async function fetchNanoBananaStatus() {
  const res = await fetch('/api/nano-banana/status', { cache: 'no-store' });
  return await readJsonResponse(res);
}

export async function fetchNanoBananaCandidates() {
  const res = await fetch('/api/nano-banana/candidates', { cache: 'no-store' });
  return await readJsonResponse(res);
}

export async function fetchStudioAuthStatus() {
  const res = await fetch('/api/studio/auth-status', { cache: 'no-store' });
  return await readJsonResponse(res);
}

export async function generateNanoBananaCandidate(payload, studioToken = '') {
  const res = await fetch('/api/nano-banana/generate', {
    method: 'POST',
    headers: buildHeaders(studioToken, true),
    body: JSON.stringify(payload || {}),
  });
  return await readJsonResponse(res);
}

export async function cancelNanoBananaJob(jobId, studioToken = '') {
  const res = await fetch(`/api/nano-banana/cancel/${encodeURIComponent(jobId)}`, {
    method: 'POST',
    headers: buildHeaders(studioToken, false),
  });
  return await readJsonResponse(res);
}

export async function importNanoBananaCandidate(payload, studioToken = '') {
  const res = await fetch('/api/nano-banana/candidates/import', {
    method: 'POST',
    headers: buildHeaders(studioToken, true),
    body: JSON.stringify(payload || {}),
  });
  return await readJsonResponse(res);
}

export async function promoteNanoBananaCandidate(candidateId, payload = {}, studioToken = '') {
  const res = await fetch(`/api/nano-banana/candidates/${encodeURIComponent(candidateId)}/promote`, {
    method: 'POST',
    headers: buildHeaders(studioToken, true),
    body: JSON.stringify(payload),
  });
  return await readJsonResponse(res);
}

export async function rollbackNanoBananaCandidate(candidateId, studioToken = '') {
  const res = await fetch(`/api/nano-banana/candidates/${encodeURIComponent(candidateId)}/rollback`, {
    method: 'POST',
    headers: buildHeaders(studioToken, false),
  });
  return await readJsonResponse(res);
}

export async function deleteNanoBananaCandidate(candidateId, studioToken = '') {
  const res = await fetch(`/api/nano-banana/candidates/${encodeURIComponent(candidateId)}`, {
    method: 'DELETE',
    headers: buildHeaders(studioToken, false),
  });
  return await readJsonResponse(res);
}

export function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });
}

/**
 * Mounts a compact, accessible Nano Banana Art Assistant widget into any existing Forge container.
 */
export function mountNanoBananaStudioWidget(host, opts = {}) {
  if (!host) return { refresh: async () => {} };

  const uid = String(opts.instanceId || `nb_${Math.random().toString(36).slice(2, 7)}`).replace(/[^a-zA-Z0-9_-]/g, '');
  const getContext = typeof opts.getContext === 'function' ? opts.getContext : () => ({});
  const onPreviewCandidate = typeof opts.onPreviewCandidate === 'function' ? opts.onPreviewCandidate : () => {};
  const onPromoted = typeof opts.onPromoted === 'function' ? opts.onPromoted : () => {};
  const onRolledBack = typeof opts.onRolledBack === 'function' ? opts.onRolledBack : () => {};
  const getStudioToken = typeof opts.getStudioToken === 'function' ? opts.getStudioToken : () => '';

  let studioTokenMemory = '';

  const state = {
    operation: opts.defaultOperation || 'material_variation',
    model: opts.defaultModel || 'gemini-3.1-flash-lite-image',
    biomeId: opts.defaultBiomeId || 'obsidian_courtyard',
    materialId: opts.defaultMaterialId || 'obsidian',
    aspectRatio: opts.defaultAspectRatio || '1:1',
    transparent: Boolean(opts.defaultTransparent),
    prompt: opts.defaultPrompt || '',
    baseImageB64: '',
    baseImageName: '',
    maskImageB64: '',
    maskImageName: '',
    activeJobId: '',
    busy: false,
    needsStudioToken: false,
    statusTone: 'info',
    statusText: 'Stage a Nano Banana or Local PNG candidate (non-destructive; never edits combat/stats).',
    offlineAi: false,
    serverStatus: null,
    authStatus: null,
    candidates: [],
  };

  function resolveStudioToken() {
    return studioTokenMemory || String(getStudioToken() || '').trim();
  }

  function effectiveModelForSelection() {
    const needsPro =
      state.transparent ||
      Boolean(state.maskImageB64) ||
      state.operation === 'upscale' ||
      state.operation === 'layer_decompose';
    return needsPro && state.model === 'gemini-3.1-flash-lite-image'
      ? 'gemini-nano-banana-3'
      : state.model;
  }

  async function refreshData() {
    try {
      const [st, auth, list] = await Promise.all([
        fetchNanoBananaStatus().catch(() => null),
        fetchStudioAuthStatus().catch(() => null),
        fetchNanoBananaCandidates().catch(() => ({ candidates: [] })),
      ]);
      state.serverStatus = st;
      state.authStatus = auth;
      state.offlineAi = !st || st.configured === false || (typeof navigator !== 'undefined' && navigator.onLine === false);
      if (state.offlineAi) {
        state.statusTone = 'info';
        state.statusText = 'Offline Mode — AI generation disabled; manual authoring & Local PNG import remain active.';
      }
      if (auth?.writeTokenConfigured) state.needsStudioToken = true;
      state.candidates = Array.isArray(list?.candidates) ? list.candidates : [];
    } catch {
      state.offlineAi = true;
      state.statusTone = 'info';
      state.statusText = 'Offline Mode — AI generation disabled; manual authoring & Local PNG import remain active.';
    }
    render();
  }

  function render() {
    const ctx = getContext() || {};
    const activeItem = ctx.itemContext || null;
    const activeBiome = ctx.biomeId || state.biomeId;
    const activeMat = ctx.materialId || state.materialId;
    const resolvedModel = effectiveModelForSelection();
    const budgetText = state.offlineAi
      ? 'Offline Mode'
      : (state.serverStatus?.budget
        ? `${state.serverStatus.budget.remaining}/${state.serverStatus.budget.limit} calls`
        : 'Dev API');
    const statusColor = state.statusTone === 'error'
      ? '#fca5a5'
      : state.statusTone === 'ok'
        ? '#6ee7b7'
        : '#7dd3fc';

    const candListHtml = state.candidates.slice(0, 6).map((c) => {
      const st = c.APPROVAL_STATUS || 'UNREVIEWED';
      const stColor = st === 'PROMOTED' ? '#4ade80' : st === 'ROLLED_BACK' ? '#fbbf24' : '#7dd3fc';
      return `
        <div style="display:flex;gap:6px;align-items:center;padding:5px;border:1px solid rgba(148,163,184,0.2);border-radius:5px;background:#060c18;">
          <img src="${esc(c.imageUrl)}" alt="${esc(c.title || c.id)}" width="40" height="40" style="width:40px;height:40px;object-fit:cover;border-radius:4px;border:1px solid rgba(255,255,255,0.12);background:#020617;" />
          <div style="min-width:0;flex:1;">
            <div style="font-size:10px;font-weight:700;color:#e2e8f0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(c.title || c.id)}</div>
            <div style="font-size:9px;color:${stColor};font-family:var(--font-mono);">
              ${esc(st)} · ${esc(c.MODEL_ID || '')} · v${Number(c.EXPORT_VERSION) || 0}
            </div>
            <div style="display:flex;gap:4px;margin-top:3px;flex-wrap:wrap;">
              <button type="button" data-nb-act="preview" data-nb-id="${esc(c.id)}" aria-label="Preview candidate ${esc(c.id)} on PBR stage" style="font-size:9.5px;padding:2px 6px;">Preview PBR</button>
              <button type="button" data-nb-act="promote" data-nb-id="${esc(c.id)}" aria-label="Promote candidate ${esc(c.id)}" style="font-size:9.5px;padding:2px 6px;border-color:#10b981;color:#6ee7b7;">Promote</button>
              ${c.promotedFilename ? `<button type="button" data-nb-act="rollback" data-nb-id="${esc(c.id)}" aria-label="Rollback candidate ${esc(c.id)}" style="font-size:9.5px;padding:2px 6px;border-color:#f59e0b;color:#fcd34d;">Rollback</button>` : ''}
              <button type="button" data-nb-act="delete" data-nb-id="${esc(c.id)}" aria-label="Delete candidate ${esc(c.id)}" style="font-size:9.5px;padding:2px 6px;color:#fca5a5;">×</button>
            </div>
          </div>
        </div>
      `;
    }).join('');

    host.innerHTML = `
      <div data-testid="nano-banana-studio-${uid}" style="display:flex;flex-direction:column;gap:6px;margin-top:6px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
          <strong style="font-size:10.5px;color:#fde047;">NANO BANANA ART ASSISTANT (CANDIDATE VAULT)</strong>
          <span data-nb-offline-badge style="font-size:9px;font-family:var(--font-mono);color:${state.offlineAi ? '#fdba74' : '#94a3b8'};">${esc(budgetText)}</span>
        </div>

        ${activeItem ? `
          <div style="font-size:9.5px;color:#cbd5e1;background:rgba(15,23,42,0.75);border:1px solid rgba(56,189,248,0.28);border-radius:4px;padding:4px 6px;">
            Locked Item Context: <strong style="color:#7dd3fc;">${esc(activeItem.name)}</strong> (${esc(activeItem.type)} · ${esc(activeItem.element)} · Stats/Affixes Read-Only)
          </div>
        ` : ''}

        <div style="display:grid;grid-template-columns:1fr 1fr;gap:5px;">
          <label for="${uid}_op" style="font-size:9.5px;color:#94a3b8;">Study Operation
            <select id="${uid}_op" style="width:100%;margin-top:2px;">
              ${NANO_BANANA_CLIENT_OPS.map((op) => `<option value="${esc(op.id)}" ${state.operation === op.id ? 'selected' : ''}>${esc(op.label)}</option>`).join('')}
            </select>
          </label>
          <label for="${uid}_model" style="font-size:9.5px;color:#94a3b8;">Model
            <select id="${uid}_model" style="width:100%;margin-top:2px;">
              <option value="gemini-3.1-flash-lite-image" ${resolvedModel === 'gemini-3.1-flash-lite-image' ? 'selected' : ''}>Flash-Lite (Fast Explore)</option>
              <option value="gemini-nano-banana-3" ${resolvedModel === 'gemini-nano-banana-3' ? 'selected' : ''}>Nano Banana 3 (v1beta)</option>
              <option value="gemini-3-pro-image" ${resolvedModel === 'gemini-3-pro-image' ? 'selected' : ''}>Gemini 3 Pro Image</option>
            </select>
          </label>
          <label for="${uid}_mat" style="font-size:9.5px;color:#94a3b8;">Material Target
            <select id="${uid}_mat" style="width:100%;margin-top:2px;">
              ${NANO_BANANA_CLIENT_MATERIALS.map((m) => `<option value="${esc(m.id)}" ${activeMat === m.id ? 'selected' : ''}>${esc(m.label)}</option>`).join('')}
            </select>
          </label>
          <label for="${uid}_biome" style="font-size:9.5px;color:#94a3b8;">Biome Lineage
            <select id="${uid}_biome" style="width:100%;margin-top:2px;">
              ${NANO_BANANA_CLIENT_BIOMES.map((b) => `<option value="${esc(b.id)}" ${activeBiome === b.id ? 'selected' : ''}>${esc(b.label)}</option>`).join('')}
            </select>
          </label>
        </div>

        <label for="${uid}_prompt" style="font-size:9.5px;color:#94a3b8;">Direction Note (grounded in Art Bible &amp; Craft rules)
          <input id="${uid}_prompt" type="text" value="${esc(state.prompt)}" placeholder="e.g. carved basalt with oxidized bronze seam inlays..." style="width:100%;margin-top:2px;background:#060b14;border:1px solid #1e293b;color:#e2e8f0;padding:5px 7px;border-radius:4px;font-size:10.5px;" />
        </label>

        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:10px;color:#cbd5e1;">
          <label style="display:inline-flex;align-items:center;gap:4px;cursor:pointer;">
            <input id="${uid}_trans" type="checkbox" ${state.transparent ? 'checked' : ''} />
            <span>Transparent PNG</span>
          </label>
          <button id="${uid}_btnPickRef" type="button" style="font-size:9.5px;padding:3px 7px;">${state.baseImageName ? `Ref: ${esc(state.baseImageName.slice(0, 14))}` : '+ Ref Image'}</button>
          <button id="${uid}_btnPickMask" type="button" style="font-size:9.5px;padding:3px 7px;">${state.maskImageName ? `Mask: ${esc(state.maskImageName.slice(0, 14))}` : '+ Hard Mask'}</button>
          <input id="${uid}_inpRef" type="file" accept="image/png,image/jpeg,image/webp" style="display:none;" />
          <input id="${uid}_inpMask" type="file" accept="image/png" style="display:none;" />
        </div>

        <div style="display:flex;gap:5px;flex-wrap:wrap;">
          <button id="${uid}_btnGen" type="button" ${state.busy || state.offlineAi ? 'disabled' : ''} title="${state.offlineAi ? 'AI endpoints unreachable — Offline Mode active' : 'Generate Nano Banana candidate'}" style="flex:1;font-size:10px;background:${state.offlineAi ? '#1e293b' : '#0369a1'};color:${state.offlineAi ? '#94a3b8' : '#f0f9ff'};border-color:${state.offlineAi ? '#334155' : '#38bdf8'};">${state.busy ? 'Generating...' : (state.offlineAi ? 'AI Offline (Manual Mode)' : 'Generate Candidate')}</button>
          ${state.busy && state.activeJobId ? `<button id="${uid}_btnCancel" type="button" style="font-size:10px;color:#fca5a5;">Cancel</button>` : ''}
          <button id="${uid}_btnImport" type="button" ${state.busy ? 'disabled' : ''} style="font-size:10px;">Import Local PNG</button>
          <input id="${uid}_inpImport" type="file" accept="image/png,image/jpeg,image/webp" style="display:none;" />
        </div>

        ${(state.needsStudioToken || state.authStatus?.writeTokenConfigured) && !getStudioToken() ? `
          <label for="${uid}_token" style="font-size:9px;color:#94a3b8;display:flex;align-items:center;gap:6px;">
            <span style="white-space:nowrap;">Studio Token:</span>
            <input id="${uid}_token" type="password" autocomplete="off" placeholder="Optional x-kizuna-studio-token (in-memory only)" style="flex:1;min-width:0;background:#060b14;border:1px solid #334155;color:#e2e8f0;padding:3px 6px;border-radius:4px;font-size:9.5px;" />
          </label>
        ` : ''}

        <div id="${uid}_status" style="font-size:9.5px;font-family:var(--font-mono);color:${statusColor};line-height:1.35;">${esc(state.statusText)}</div>

        <div style="display:flex;flex-direction:column;gap:4px;">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <span style="font-size:9.5px;color:#94a3b8;font-weight:700;">CANDIDATE VAULT (${state.candidates.length})</span>
            <button id="${uid}_btnRefresh" type="button" style="font-size:9px;padding:2px 6px;">Refresh</button>
          </div>
          ${candListHtml || '<div style="font-size:9.5px;color:#64748b;">No candidates staged yet. Generate via API or Import Local PNG.</div>'}
        </div>
      </div>
    `;

    host.querySelector(`#${uid}_op`)?.addEventListener('change', (e) => {
      state.operation = e.target.value;
      render();
    });
    host.querySelector(`#${uid}_model`)?.addEventListener('change', (e) => {
      state.model = e.target.value;
      render();
    });
    host.querySelector(`#${uid}_mat`)?.addEventListener('change', (e) => {
      state.materialId = e.target.value;
    });
    host.querySelector(`#${uid}_biome`)?.addEventListener('change', (e) => {
      state.biomeId = e.target.value;
    });
    host.querySelector(`#${uid}_prompt`)?.addEventListener('input', (e) => {
      state.prompt = e.target.value;
    });
    const tokEl = host.querySelector(`#${uid}_token`);
    if (tokEl) {
      tokEl.value = studioTokenMemory;
      tokEl.addEventListener('input', (e) => {
        studioTokenMemory = e.target.value.trim();
      });
    }
    host.querySelector(`#${uid}_trans`)?.addEventListener('change', (e) => {
      state.transparent = e.target.checked;
      render();
    });

    host.querySelector(`#${uid}_btnPickRef`)?.addEventListener('click', () => host.querySelector(`#${uid}_inpRef`)?.click());
    host.querySelector(`#${uid}_btnPickMask`)?.addEventListener('click', () => host.querySelector(`#${uid}_inpMask`)?.click());
    host.querySelector(`#${uid}_inpRef`)?.addEventListener('change', async (e) => {
      const f = e.target.files?.[0];
      if (!f) return;
      state.baseImageB64 = await fileToDataUrl(f);
      state.baseImageName = f.name;
      render();
    });
    host.querySelector(`#${uid}_inpMask`)?.addEventListener('change', async (e) => {
      const f = e.target.files?.[0];
      if (!f) return;
      state.maskImageB64 = await fileToDataUrl(f);
      state.maskImageName = f.name;
      render();
    });

    host.querySelector(`#${uid}_btnGen`)?.addEventListener('click', async () => {
      if (state.busy) return;
      const latestCtx = getContext() || {};
      const jobId = `nbjob_${Date.now().toString(36)}`;
      state.busy = true;
      state.activeJobId = jobId;
      state.statusTone = 'info';
      state.statusText = `Requesting ${effectiveModelForSelection()} candidate...`;
      render();
      try {
        const refs = [];
        if (state.baseImageB64) refs.push({ role: state.maskImageB64 ? 'base_image' : 'reference', label: state.baseImageName || 'ref', dataBase64: state.baseImageB64 });
        if (state.maskImageB64) refs.push({ role: 'mask', label: state.maskImageName || 'mask', dataBase64: state.maskImageB64 });
        const out = await generateNanoBananaCandidate({
          jobId,
          operation: state.operation,
          model: effectiveModelForSelection(),
          biomeId: latestCtx.biomeId || state.biomeId,
          materialId: latestCtx.materialId || state.materialId,
          aspectRatio: state.aspectRatio,
          transparent: state.transparent,
          prompt: state.prompt,
          itemContext: latestCtx.itemContext || null,
          references: refs,
        }, resolveStudioToken());
        state.statusTone = 'ok';
        state.statusText = `Staged UNREVIEWED candidate ${out.candidate.id} (${out.candidate.OUTPUT_HASH.slice(0, 10)}...)`;
        await refreshData();
      } catch (err) {
        if (err?.status === 403) state.needsStudioToken = true;
        state.statusTone = 'error';
        state.statusText = `${err?.code ? `[${err.code}] ` : ''}${err?.message || 'Generation failed.'}`;
        state.busy = false;
        state.activeJobId = '';
        await refreshData();
      } finally {
        state.busy = false;
        state.activeJobId = '';
        render();
      }
    });

    host.querySelector(`#${uid}_btnCancel`)?.addEventListener('click', async () => {
      if (!state.activeJobId) return;
      await cancelNanoBananaJob(state.activeJobId, resolveStudioToken()).catch(() => {});
      state.busy = false;
      state.statusTone = 'info';
      state.statusText = 'Cancelled active generation job.';
      render();
    });

    host.querySelector(`#${uid}_btnImport`)?.addEventListener('click', () => host.querySelector(`#${uid}_inpImport`)?.click());
    host.querySelector(`#${uid}_inpImport`)?.addEventListener('change', async (e) => {
      const f = e.target.files?.[0];
      if (!f) return;
      const latestCtx = getContext() || {};
      state.busy = true;
      state.statusTone = 'info';
      state.statusText = `Importing "${f.name}" into Candidate Vault...`;
      render();
      try {
        const dataBase64 = await fileToDataUrl(f);
        const out = await importNanoBananaCandidate({
          filename: f.name,
          dataBase64,
          operation: state.operation,
          biomeId: latestCtx.biomeId || state.biomeId,
          materialId: latestCtx.materialId || state.materialId,
          itemId: latestCtx.itemContext?.id || null,
          prompt: state.prompt,
        }, resolveStudioToken());
        state.statusTone = 'ok';
        state.statusText = `Imported candidate ${out.candidate.id} — click Preview PBR or Promote.`;
        onPreviewCandidate(out.candidate);
      } catch (err) {
        if (err?.status === 403) state.needsStudioToken = true;
        state.statusTone = 'error';
        state.statusText = `Import error: ${err?.message || err}`;
      } finally {
        state.busy = false;
        e.target.value = '';
        await refreshData();
      }
    });

    host.querySelector(`#${uid}_btnRefresh`)?.addEventListener('click', () => refreshData());

    host.querySelectorAll('[data-nb-act]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.nbId;
        const act = btn.dataset.nbAct;
        const cand = state.candidates.find((x) => x.id === id);
        if (!cand) return;
        try {
          if (act === 'preview') {
            await onPreviewCandidate(cand);
            state.statusTone = 'ok';
            state.statusText = `Previewing ${cand.id} with Sobel Normal/Roughness + 38° ASCII.`;
            render();
          } else if (act === 'promote') {
            const res = await promoteNanoBananaCandidate(id, {}, resolveStudioToken());
            state.statusTone = 'ok';
            state.statusText = `Promoted -> ${res.asset.url} (v${res.candidate.EXPORT_VERSION})`;
            await onPromoted(res.candidate, res.asset);
            await refreshData();
          } else if (act === 'rollback') {
            const res = await rollbackNanoBananaCandidate(id, resolveStudioToken());
            state.statusTone = 'info';
            state.statusText = `Rolled back ${res.candidate.id} (previous target restored).`;
            await onRolledBack(res.candidate);
            await refreshData();
          } else if (act === 'delete') {
            await deleteNanoBananaCandidate(id, resolveStudioToken());
            state.statusTone = 'info';
            state.statusText = `Removed candidate ${id} from vault.`;
            await refreshData();
          }
        } catch (err) {
          if (err?.status === 403) state.needsStudioToken = true;
          state.statusTone = 'error';
          state.statusText = `Action failed: ${err?.message || err}`;
          render();
        }
      });
    });
  }

  refreshData();
  return { refresh: refreshData, render };
}
