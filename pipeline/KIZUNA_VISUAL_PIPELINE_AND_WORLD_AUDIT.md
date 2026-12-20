# KIZUNA — Visual Pipeline & World Cohesion Audit

**Program:** KIZUNA Engine-Wide Painterly ASCII Overhaul, Unified Creator Sandbox, Skill Fusion & Item Completion  
**Visual Law:** *"ASCII as a Painting Medium"* — Characters act as tonal pigment (` .:-=+*#%@`) over three-dimensional forms with Z-buffer crevice AO, material-specific BRDF speculars, and Fresnel rim lighting.

---

## 1. Engine Pigment Baker & Runtime Rasterizer Parity
- **Enhanced 3D-to-ASCII Baker (`src/shared/ascii_rig_rasterizer_128.mjs`):**
  - Preserves deterministic `legacy` mode for all SHA-256 locked benchmark packs while enabling `pigmentQuality: 'enhanced'` for newly authored Citadel scenes, hero parity rigs, sculpted drop relics, and 5-biome arena architecture.
  - Combines directional key/rim/fill lighting, Z-buffer neighbor crevice occlusion, per-material roughness/specular terms (metal, obsidian, frost, flame, cloth, bone, stone), and calibrated pigment value mapping (` .:-=+*#%@`).
- **Prebaked Citadel Vista & 4-Beat Opening (`src/game/title_citadel_scene.mjs`):**
  - Renders the monumental 2.5D Citadel approach, 4 opening story beats, and atmospheric lighting using prebaked painterly ASCII layers with zero runtime `ctx.filter` or `ctx.shadowBlur` stalls.

---

## 2. Unified Non-Destructive Creator Sandbox & Layered Forge
- **Non-Destructive Extension (`pipeline/KIZUNA_SANDBOX_FORGE_INTEGRATION.md`):**
  - `KIZUNA_CREATOR_SANDBOX.html` remains SHA-256 untouched while modular studio panels extend the workflow into a unified 10-mode, 5-zone studio covering Bosses, Heroes, Weapons, Items, Drop Relics, Elemental VFX, Kitbash Transforms, Geometry Sculpting, Surface Painting, Undo/Redo, and Live Runtime Preview.

---

## 3. Kirby 64 Drop Skills & Painted Relic Pipeline
- **Sculpted 3D-to-ASCII Drop Relics (`src/game/drop_artifact_engine.mjs`):**
  - Replaces flat diamond/emoji/placeholder markers with sculpted 3D-to-ASCII forms across all **6 lifecycle states** (`SPAWN`, `FORMATION`, `SETTLING`, `IDLE`, `PICKUP`, `DISSOLUTION`) and unified continuity from Ground Relic -> Pickup -> HUD Slot A/B -> Fusion Preview -> Orbiters -> Codex Alchemy Grail.
  - Completes all **8 Base Drop Skills** and **36 Fusions** with distinct Citadel environmental interactions and visual QA sign-off (`pipeline/KIZUNA_DROP_SKILL_VISUAL_QA.md`).

---

## 4. Complete 233-Item Deterministic Traits & 171 Unique Special Spells
- **Non-Destructive Trait & Spell Contracts (`src/shared/item_spell_contracts.mjs`):**
  - Leaves SHA-256 locked `src/shared/kizuna_items_db_233.mjs` untouched while overlaying immutable trait contracts for all **233 items** (`171 Unique`, `39 Set`, `23 Mythic`) and distinct deterministic spell execution profiles across all 171 Unique Special Spells.
  - Enforces deterministic slot evaluation order (`neck -> leftArm -> rightArm`) and anti-infinite-loop circuit breaker (`MAX_SPELL_CHAIN_DEPTH = 2`, `MAX_ITEM_SPELLS_PER_TICK = 4`, `MIN_ITEM_SPELL_COOLDOWN_FRAMES = 90`).
  - Exported to `pipeline/KIZUNA_233_ITEMS_EXCEL_EXPORT.csv` and `pipeline/KIZUNA_233_ITEMS_EXCEL_EXPORT.json` (`pipeline/KIZUNA_SKILL_ITEM_FUSION_COMPLETION.md`).

---

## 5. Five Biomes / 31 Arenas Architectural Cohesion
- **Prebaked 3D-to-ASCII Architectural Stamps (`src/game/terrain_arena_system.mjs`, schema `1.1.0-kizuna-painterly-terrain`):**
  - Replaces flat `[#]` corner squares with biome-sculpted 3D-to-ASCII corner pillars and carved perimeter ashlar masonry blocks across all 5 Citadel biomes:
    1. `obsidian_courtyard` — Fluted basalt obelisk capitals & dark carved stone courses
    2. `amber_catacombs` — Chiseled ossuary monoliths & gilded sandstone stonework
    3. `sunken_foundry` — Riveted slag-iron pylons & forged cinder masonry
    4. `briar_abyss` — Root-bound ruin columns & moss-etched plinths
    5. `astral_sanctum` — Faceted crystalline spire piers & star-veined marble
  - Strictly preserves arena floor luminance `<= 24%` so player silhouettes, boss telegraphs, and projectiles maintain crisp figure-ground contrast.

---

## 6. Optional Personalized `sisterName` (Default `"Sahra"`)
- **Character Creation with Confirmation Before Continuing (`KIZUNA.html`, `src/game/canonical_names.mjs`):**
  - Optional `#cc-sister-name-input` (1–24 chars, defaults to `"Sahra"`) with XSS-safe sanitization (`normalizeSisterName` strips control chars, `<`, `>`, `` ` ``) and a mandatory confirmation modal (`#screen-slot-confirm`, rendered strictly via `.textContent`) showing both Adventurer Name and Sister's Name before creating the save slot and descending to Level 1.
  - Dynamically resolves narrative dialogue across Opening 4-beats, Dacer lore banners, Milestone boss entrance/defeat announcements, Secret Ending unlock & victory line, Save Slot cards, NG+ carry-over, Cloud Save (`src/game/cloud_save.mjs`), synchronized `firebase-blueprint.json` + `firestore.rules` (deployed & ESLint clean), and LAN Host sync (`src/game/lan_multiplayer_client.mjs` & `src/game/lan_multiplayer_server.mjs`).
  - Preserves all internal runtime IDs (`sister_jamina`, `jaminaFound`, `sev`, `sevf`) for 100% save, `.kpack`, and LAN compatibility.
