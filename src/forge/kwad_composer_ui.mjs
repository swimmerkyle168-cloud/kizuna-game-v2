/**
 * KIZUNA — Multi-Asset `.kwad.json` Mod Composer Drawer (W03)
 *
 * Bundles the active character + saved characters + custom items + active `.kmap.json`
 * + custom biome palette override into a single SHA-256 signed `KIZUNA_KWAD_V1` archive.
 */

import { createKwadModBundle } from '../shared/kwad_bundler.mjs';

function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function mountKwadComposer(containerEl, opts = {}) {
  if (!containerEl) return null;

  let modName = opts.initialName || 'KIZUNA Creator Pack';
  let modAuthor = opts.initialAuthor || 'Creator';
  let modVersion = '1.0.0';
  let includeActiveChar = true;
  let includeActiveMap = true;
  let includeBiomeOverride = true;
  let includeSampleItem = true;
  let biomeFloorHex = '#0a0f1c';
  let biomeAccentHex = '#f59e0b';
  let lastStatus = 'Ready to bundle signed KIZUNA_KWAD_V1 archive.';

  function render() {
    const activeChar = opts.getActiveCharacter?.() || null;
    const activeMap = opts.getActiveKmap?.() || null;
    const provCount = activeChar?.recipe?.provenanceLog?.editCount || 0;

    containerEl.innerHTML = `
      <div style="display:flex;flex-direction:column;gap:6px;margin-top:6px;border-top:1px solid rgba(148,163,184,0.18);padding-top:6px;">
        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
          <span style="font-size:10px;font-weight:700;color:#f59e0b;letter-spacing:0.05em;">MULTI-ASSET MOD COMPOSER (.kwad.json)</span>
          <input id="kwadNameInp" type="text" value="${esc(modName)}" placeholder="Mod Name" style="width:155px;background:#0f172a;border:1px solid #334155;color:#f8fafc;border-radius:3px;padding:2px 6px;font-size:10.5px;" />
          <input id="kwadAuthorInp" type="text" value="${esc(modAuthor)}" placeholder="Author" style="width:105px;background:#0f172a;border:1px solid #334155;color:#f8fafc;border-radius:3px;padding:2px 6px;font-size:10.5px;" />
          <input id="kwadVerInp" type="text" value="${esc(modVersion)}" placeholder="1.0.0" style="width:58px;background:#0f172a;border:1px solid #334155;color:#f8fafc;border-radius:3px;padding:2px 6px;font-size:10.5px;" />
          <button type="button" id="btnBuildKwadBundle" class="cam-btn" style="margin-left:auto;padding:3px 10px;font-size:10.5px;border-color:#f59e0b;color:#fde68a;">Build &amp; Export .kwad.json</button>
        </div>

        <div style="display:grid;grid-template-columns:repeat(4, minmax(0,1fr));gap:6px;font-size:10px;color:#cbd5e1;background:#090d16;border:1px solid #1e293b;border-radius:5px;padding:6px;">
          <label style="display:flex;align-items:center;gap:5px;">
            <input id="kwadIncChar" type="checkbox" ${includeActiveChar ? 'checked' : ''} />
            Character: ${esc(activeChar?.recipe?.name || 'Active Rig')} (${provCount} edits)
          </label>
          <label style="display:flex;align-items:center;gap:5px;">
            <input id="kwadIncMap" type="checkbox" ${includeActiveMap ? 'checked' : ''} />
            Arena Map: ${esc(activeMap?.name || 'Default .kmap')}
          </label>
          <label style="display:flex;align-items:center;gap:5px;">
            <input id="kwadIncItem" type="checkbox" ${includeSampleItem ? 'checked' : ''} />
            Signature Relic Drop
          </label>
          <div style="display:flex;align-items:center;gap:6px;">
            <label style="display:inline-flex;align-items:center;gap:4px;">
              <input id="kwadIncBiome" type="checkbox" ${includeBiomeOverride ? 'checked' : ''} />
              Biome
            </label>
            <input id="kwadBiomeBg" type="color" value="${biomeFloorHex}" title="Floor Tint" style="width:24px;height:18px;border:1px solid #334155;background:#0f172a;" />
            <input id="kwadBiomeAcc" type="color" value="${biomeAccentHex}" title="Accent Tint" style="width:24px;height:18px;border:1px solid #334155;background:#0f172a;" />
          </div>
        </div>
        <div id="kwadComposerStatus" style="font-size:10px;font-family:monospace;color:#94a3b8;">${esc(lastStatus)}</div>
      </div>
    `;

    containerEl.querySelector('#kwadNameInp')?.addEventListener('change', (e) => { modName = e.target.value.trim() || 'KIZUNA Mod'; });
    containerEl.querySelector('#kwadAuthorInp')?.addEventListener('change', (e) => { modAuthor = e.target.value.trim() || 'Creator'; });
    containerEl.querySelector('#kwadVerInp')?.addEventListener('change', (e) => { modVersion = e.target.value.trim() || '1.0.0'; });
    containerEl.querySelector('#kwadIncChar')?.addEventListener('change', (e) => { includeActiveChar = e.target.checked; });
    containerEl.querySelector('#kwadIncMap')?.addEventListener('change', (e) => { includeActiveMap = e.target.checked; });
    containerEl.querySelector('#kwadIncItem')?.addEventListener('change', (e) => { includeSampleItem = e.target.checked; });
    containerEl.querySelector('#kwadIncBiome')?.addEventListener('change', (e) => { includeBiomeOverride = e.target.checked; });
    containerEl.querySelector('#kwadBiomeBg')?.addEventListener('change', (e) => { biomeFloorHex = e.target.value; });
    containerEl.querySelector('#kwadBiomeAcc')?.addEventListener('change', (e) => { biomeAccentHex = e.target.value; });

    containerEl.querySelector('#btnBuildKwadBundle')?.addEventListener('click', async () => {
      const charPayload = includeActiveChar ? opts.getActiveCharacter?.(true) : null;
      const mapPayload = includeActiveMap ? opts.getActiveKmap?.() : null;
      const characters = charPayload ? [charPayload] : [];
      const maps = mapPayload ? [mapPayload] : [];
      const items = includeSampleItem
        ? [{
            id: `${(charPayload?.id || 'mod')}_sig_relic`,
            itemData: {
              id: `${(charPayload?.id || 'mod')}_sig_relic`,
              name: `${charPayload?.recipe?.name || modName} Relic Blade`,
              rarity: 'Unique',
              type: 'Sword',
              slot: 'weapon',
              element: 'fire',
              baseDmgMin: 24,
              baseDmgMax: 42,
              affixes: { edmgPct: 45, fireRatePct: 15, critChancePct: 12 },
            },
          }]
        : [];
      const biomePreset = includeBiomeOverride
        ? {
            id: `biome_${modName.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`,
            name: `${modName} Arena`,
            baseBiomeId: mapPayload?.biomePreset || 'obsidian_courtyard',
            floorBgHex: biomeFloorHex,
            floorTileHex: biomeFloorHex,
            accentHex: biomeAccentHex,
            trimHex: biomeAccentHex,
          }
        : null;

      const bundle = await createKwadModBundle({
        id: modName,
        name: modName,
        author: modAuthor,
        version: modVersion,
        characters,
        items,
        maps,
        biomePreset,
      });

      const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${bundle.manifest.id}.kwad.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);

      lastStatus = `Exported ${bundle.manifest.id}.kwad.json (${characters.length} char, ${maps.length} map, ${items.length} item, SHA-256 ${bundle.integrity.payloadSha256.slice(0, 12)}…)`;
      render();
      if (typeof opts.onExported === 'function') opts.onExported(bundle);
    });
  }

  render();
  return { render };
}
