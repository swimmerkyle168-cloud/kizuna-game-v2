/**
 * KIZUNA — Runtime Mod Manager & Load-Order Registry (W01 + W02 + W07 + W08)
 *
 * Manages mounted `KIZUNA_KWAD_V1` mod archives with:
 *   - Deterministic load order, enable/disable toggle, remove, and SHA-256 / provenance inspection
 *   - IndexedDB persistence in browser (with localStorage fallback) and pure in-memory mode in Node
 *   - One-step runtime sync into boss_director, audio_engine, loot_economy, and terrain_arena_system
 */

import { validateKwadModBundle } from '../shared/kwad_bundler.mjs';

const IDB_NAME = 'kizuna_mod_registry_v1';
const IDB_STORE = 'mods';
const LS_FALLBACK_KEY = 'kizuna_mod_registry_fallback_v1';

function openRegistryIdb() {
  if (typeof globalThis.indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = globalThis.indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export function createModRegistry(hooks = {}) {
  /** @type {Array<{ id: string, enabled: boolean, loadOrder: number, installedAt: string, kwad: object }>} */
  let entries = [];

  function sortEntries() {
    entries.sort((a, b) => a.loadOrder - b.loadOrder);
    for (let i = 0; i < entries.length; i++) entries[i].loadOrder = i;
  }

  function syncRuntimeHooks() {
    if (typeof hooks.clearCustomBossRecipes === 'function') hooks.clearCustomBossRecipes();
    if (typeof hooks.clearCustomSfxPatches === 'function') hooks.clearCustomSfxPatches();
    if (typeof hooks.clearCustomBgmMotifs === 'function') hooks.clearCustomBgmMotifs();
    if (typeof hooks.clearModItems === 'function') hooks.clearModItems();
    if (typeof hooks.clearCustomBiomePresets === 'function') hooks.clearCustomBiomePresets();

    sortEntries();
    let activeBosses = 0;
    let activeItems = 0;
    let activeMaps = 0;

    for (let i = 0; i < entries.length; i++) {
      const ent = entries[i];
      if (!ent.enabled) continue;
      const kwad = ent.kwad;
      const modId = kwad.manifest.id;

      for (const ch of (kwad.assets?.characters || [])) {
        if (typeof hooks.onHotloadAsset === 'function') {
          hooks.onHotloadAsset({
            kind: ch.entityClass === 'HERO' ? 'hero' : 'boss',
            id: ch.id,
            kpack: ch.kpack,
            recipe: ch.recipe,
            entityClass: ch.entityClass,
            modId,
          });
        }
        if (ch.recipe && typeof hooks.registerCustomBossRecipe === 'function') {
          hooks.registerCustomBossRecipe(ch.id, ch.recipe);
        }
        if (ch.recipe?.customSfx && typeof hooks.registerCustomSfxPatches === 'function') {
          hooks.registerCustomSfxPatches(ch.recipe.customSfx);
        }
        if (ch.recipe?.customBgmMotif && typeof hooks.registerCustomBgmMotif === 'function') {
          hooks.registerCustomBgmMotif(ch.id, ch.recipe.customBgmMotif);
        }
        if (ch.entityClass !== 'HERO') activeBosses++;
      }

      const items = kwad.assets?.items || [];
      if (items.length > 0) {
        if (typeof hooks.registerModItems === 'function') {
          hooks.registerModItems(items.map((it) => it.itemData || it), modId);
        }
        if (typeof hooks.onHotloadAsset === 'function') {
          for (const it of items) {
            hooks.onHotloadAsset({ kind: 'item', id: it.id, itemData: it.itemData, recipe: it.recipe, modId });
          }
        }
        activeItems += items.length;
      }

      const maps = kwad.assets?.maps || [];
      activeMaps += maps.length;

      if (kwad.assets?.biomePreset && typeof hooks.registerCustomBiomePreset === 'function') {
        hooks.registerCustomBiomePreset(
          kwad.assets.biomePreset.id || `mod_${modId}`,
          kwad.assets.biomePreset
        );
      }
    }

    return { activeBosses, activeItems, activeMaps, activeMods: entries.filter((e) => e.enabled).length };
  }

  async function mountKwadMod(kwad, { enabled = true, persist = true } = {}) {
    const check = await validateKwadModBundle(kwad);
    if (!check.ok) {
      return { ok: false, errors: check.errors, entry: null };
    }
    const modId = kwad.manifest.id;
    const existingIdx = entries.findIndex((e) => e.id === modId);
    const entry = {
      id: modId,
      enabled: Boolean(enabled),
      loadOrder: existingIdx >= 0 ? entries[existingIdx].loadOrder : entries.length,
      installedAt: new Date().toISOString(),
      kwad: JSON.parse(JSON.stringify(kwad)),
    };
    if (existingIdx >= 0) entries[existingIdx] = entry;
    else entries.push(entry);

    const summary = syncRuntimeHooks();
    if (persist) await saveToStorage();
    return { ok: true, errors: [], entry, summary };
  }

  async function setModEnabled(modId, enabled, persist = true) {
    const ent = entries.find((e) => e.id === modId);
    if (!ent) return false;
    ent.enabled = Boolean(enabled);
    syncRuntimeHooks();
    if (persist) await saveToStorage();
    return true;
  }

  async function reorderMod(modId, delta, persist = true) {
    sortEntries();
    const idx = entries.findIndex((e) => e.id === modId);
    if (idx < 0) return false;
    const target = Math.max(0, Math.min(entries.length - 1, idx + delta));
    if (target === idx) return false;
    const [item] = entries.splice(idx, 1);
    entries.splice(target, 0, item);
    for (let i = 0; i < entries.length; i++) entries[i].loadOrder = i;
    syncRuntimeHooks();
    if (persist) await saveToStorage();
    return true;
  }

  async function removeMod(modId, persist = true) {
    const before = entries.length;
    entries = entries.filter((e) => e.id !== modId);
    if (entries.length === before) return false;
    syncRuntimeHooks();
    if (persist) await saveToStorage();
    return true;
  }

  function listMods() {
    sortEntries();
    return entries.map((e) => ({
      id: e.id,
      name: e.kwad.manifest?.name || e.id,
      author: e.kwad.manifest?.author || 'Creator',
      version: e.kwad.manifest?.version || '1.0.0',
      enabled: e.enabled,
      loadOrder: e.loadOrder,
      installedAt: e.installedAt,
      sha256: e.kwad.integrity?.payloadSha256 || '',
      bakePitchDeg: e.kwad.manifest?.bakePitchDeg || 38,
      characterCount: (e.kwad.assets?.characters || []).length,
      itemCount: (e.kwad.assets?.items || []).length,
      mapCount: (e.kwad.assets?.maps || []).length,
      hasBiome: Boolean(e.kwad.assets?.biomePreset),
      provenanceCount: (e.kwad.provenanceLog || []).length,
      provenanceLog: e.kwad.provenanceLog || [],
    }));
  }

  function getActiveCustomBosses() {
    sortEntries();
    const out = [];
    for (const e of entries) {
      if (!e.enabled) continue;
      for (const ch of (e.kwad.assets?.characters || [])) {
        if (ch.entityClass !== 'HERO') {
          out.push({ ...ch, modId: e.id, modName: e.kwad.manifest?.name || e.id });
        }
      }
    }
    return out;
  }

  function getActiveCustomMaps() {
    sortEntries();
    const out = [];
    for (const e of entries) {
      if (!e.enabled) continue;
      for (const mp of (e.kwad.assets?.maps || [])) {
        out.push({ ...mp, modId: e.id, modName: e.kwad.manifest?.name || e.id });
      }
    }
    return out;
  }

  function getActiveBiomeOverride() {
    sortEntries();
    let chosen = null;
    for (const e of entries) {
      if (e.enabled && e.kwad.assets?.biomePreset) {
        chosen = e.kwad.assets.biomePreset;
      }
    }
    return chosen;
  }

  async function saveToStorage() {
    const db = await openRegistryIdb();
    if (db) {
      await new Promise((resolve) => {
        try {
          const tx = db.transaction(IDB_STORE, 'readwrite');
          const store = tx.objectStore(IDB_STORE);
          store.clear();
          for (const e of entries) store.put(e);
          tx.oncomplete = () => resolve(true);
          tx.onerror = () => resolve(false);
        } catch {
          resolve(false);
        }
      });
      return true;
    }
    if (typeof globalThis.localStorage !== 'undefined') {
      try {
        globalThis.localStorage.setItem(LS_FALLBACK_KEY, JSON.stringify(entries));
        return true;
      } catch {
        return false;
      }
    }
    return false;
  }

  async function loadFromStorage() {
    let loaded = null;
    const db = await openRegistryIdb();
    if (db) {
      loaded = await new Promise((resolve) => {
        try {
          const tx = db.transaction(IDB_STORE, 'readonly');
          const req = tx.objectStore(IDB_STORE).getAll();
          req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
          req.onerror = () => resolve(null);
        } catch {
          resolve(null);
        }
      });
    }
    if (!loaded && typeof globalThis.localStorage !== 'undefined') {
      try {
        const raw = globalThis.localStorage.getItem(LS_FALLBACK_KEY);
        if (raw) loaded = JSON.parse(raw);
      } catch {
        loaded = null;
      }
    }
    if (!Array.isArray(loaded)) return listMods();

    entries = [];
    for (const item of loaded) {
      if (!item?.kwad) continue;
      const check = await validateKwadModBundle(item.kwad);
      if (check.ok) {
        entries.push({
          id: item.kwad.manifest.id,
          enabled: item.enabled !== false,
          loadOrder: Number.isFinite(Number(item.loadOrder)) ? Number(item.loadOrder) : entries.length,
          installedAt: item.installedAt || new Date().toISOString(),
          kwad: item.kwad,
        });
      }
    }
    syncRuntimeHooks();
    return listMods();
  }

  return {
    mountKwadMod,
    setModEnabled,
    reorderMod,
    removeMod,
    listMods,
    getActiveCustomBosses,
    getActiveCustomMaps,
    getActiveBiomeOverride,
    syncRuntimeHooks,
    saveToStorage,
    loadFromStorage,
  };
}
