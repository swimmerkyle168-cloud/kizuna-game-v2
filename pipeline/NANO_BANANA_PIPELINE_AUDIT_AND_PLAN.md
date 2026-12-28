# KIZUNA / ANVIL2D — P0 Nano Banana Pipeline Integration
## Mode A: Read-Only Codebase Audit, Gap Analysis & Executable Plan

**Status:** Mode A Verified Read-Only Audit Complete → Ready for Mode B Minimal Implementation  
**Guardrails:** No new engine, no new Forge, no replacement of ASCII/38° renderer, no regeneration of approved boss `.kpack.json` packs, no modification of canonical attack mechanics (`combat_engine.mjs`, `boss_director.mjs`), zero runtime dependency in standalone `KIZUNA.html`.

---

## 1. Environment & Video Ingestion Reality Check (Verified Live)

Before designing Nano Banana video/image inputs, we tested external clip retrieval and billing directly in this workspace container:

| Check | Command / Path | Verified Result | Operational Consequence |
|---|---|---|---|
| YouTube Downloader CLI (`yt-dlp v2026.12.12`) | `/tmp/yt-dlp -F "https://www.youtube.com/watch?v=s3lIbtPav8Q"` | **`ERROR: [youtube] s3lIbtPav8Q: Sign in to confirm you're not a bot`** | YouTube blocks anonymous server/datacenter extraction without authenticated user cookies. |
| YouTube Media CDN Egress | `curl -I https://rr1---sn-n4v7sn7y.googlevideo.com` | **`502 Bad Gateway` (egress tunnel blocked)** | Direct `googlevideo.com` stream fetches are blocked by container egress proxy. |
| Gemini API Billing (`GEMINI_API_KEY`) | `analyzeSingleReferenceVideo('.', 'midway_of_madness_full')` | **`HTTP 402 Your prepayment credits are depleted`** | Live paid Gemini / Nano Banana API calls are currently halted at upstream billing until prepayment credits are replenished in AI Studio. |
| Google Drive Clip Puller (`server.js:1248`) | `POST /api/drive/pull-videos` + `runFfmpegExtractFrames` (`fps=1/30,scale=960:-1`) + `/usr/bin/ffmpeg` | **READY (`WORKING`)** | Once supplied a valid Drive OAuth Bearer token + file IDs, local `.mp4`/`.webm` clips & keyframes extract offline on the VM cleanly. |

**Architecture Consequence:** Both Product A (`KIZUNA`) and Product B (`ANVIL2D Creator Engine`) **must** remain 100% functional without live external Gemini credits. Every Nano Banana workflow supports:
1. Clean upstream billing/rate error propagation (`402`, `403`, `429`, `503`) with zero fabricated AI outputs.
2. Offline **Local PNG Candidate Import** (`POST /api/nano-banana/candidates/import`) so creators can stage, inspect with Sobel Normal/Roughness & 3D-to-ASCII, compare, promote, and roll back local artwork through the exact same versioned candidate pipeline.

---

## 2. Existing Engine & Creator Pipeline Audit (`WORKING` / `PARTIAL` / `DISCONNECTED` / `MISSING`)

Every module listed in the directive was read and cross-checked directly from disk (`src/`, `KIZUNA*.html`, `server.js`, `scripts/`):

| Layer / Module | Classification | Verified Capabilities | Verified Gaps / Notes |
|---|---|---|---|
| **3D / GLSL / ASCII Core** | | | |
| `src/shared/webgl_ascii_shader.mjs` | **WORKING** | `TARGET_MICRO_ASCII_CELLS = 1,152,000`, 18-uniform depth-Laplacian GLSL pass (`FINAL_ASCII \| LIT_3D_PBR \| NORMALS_AND_DEPTH`), volumetric fire shader, procedural PBR map generator. | No changes needed. Reused directly to render promoted PBR diffuse/normal/roughness textures into Micro-ASCII. |
| `src/shared/ascii_rasterizer_128.mjs` | **WORKING** | CPU 3×4 supersampled skinned+morph Z-buffer rasterizer emitting RLE1 128×74 `.kpack.json` sprites + 11 material banks + `detailPattern` (`crystal_facets`, `filigree`, `blade_runes`). | No changes needed. Canonical bosses remain locked (`approved_boss_baselines.json`). |
| `src/shared/glb_ascii_loader.mjs` | **WORKING** | `normalizeGlbGroupGroundAnchor` (`min.y === 0`), ACES PBR calibration, `loadCustomPbrTextureSet`, **`deriveSobelNormalAndRoughnessRgba`** (synthesizes seamless wrap-around Sobel Normal, Roughness, and AO maps from Diffuse alone), `NANO_BANANA_PRO_PROMPTS`. | Can reuse Sobel Normal/Roughness synthesis on any Nano Banana diffuse texture candidate automatically. |
| `src/shared/three_world_scenes.mjs` | **WORKING** | 38° ortho camera, `RoomEnvironment` PMREM, 2048×2048 shadow map, `setGlbPreviewOverride`, `setArenaCustomPbrTextures`, live `getGlbPipelineState`, `setShaderPassMode`. | Ready target for previewing Candidate PBR maps & `.glb` sculpts in both Sandbox & Character Forge. |
| `src/game/live_hero_ascii_baker.mjs` | **WORKING** | 8-direction 38° parametric hero ASCII baker (`< 4ms`, bounded LRU cache, 10 skin tones, 10 hair colors, 6 body types, 6 palettes). | Completely independent of Nano Banana; preserved untouched. |
| `src/game/arena_renderer.mjs` & `src/game/kpack_streamer.mjs` | **WORKING** | 15-layer composite order, split LRU RLE streamer (`48MB/128`), IndexedDB stamp cache, `1.5ms/2ms` budget gates. | Completely offline-safe for Product A (`KIZUNA.html`). |
| `src/shared/universe_art_bible.mjs` | **WORKING** | `UNIVERSE_BIOME_BIBLE` (`obsidian_courtyard`, `amber_catacombs`, `sunken_foundry`, `briar_abyss`, `astral_sanctum`), existing plates in `src/assets/images/`, **`composeNanoBananaPrompt()`** for `biome_terrain`, `item_relic`, `boss_arena`. | Already contains prompt composer! Should be grounded into live server prompt generation instead of duplicating prompt builders. |
| `src/shared/kizuna_modular_part_kit.mjs` & `src/shared/kizuna_craft_library.mjs` | **WORKING** | Lossless `.krecipe.json` schema (`nineLayerMaterial`, `crystalModifier`, `glbAttachment`, `provenanceLog`), 28 historical crafts + 8 genre traditions. | Preserved intact; promoted Nano Banana candidate art attaches non-destructively via `glbAttachment` / texture URLs + `provenanceLog`. |
| `src/game/item_art_engine.mjs` | **WORKING** | Deterministic 233-item visual engine (`resolveItemArtRecipe`, `drawItemArtworkToCanvas`, `sharedItemIconAtlas`, Aura-OFF silhouette IoU `<= 0.72`). | Needs zero rewrite. Item Forge Nano Banana drawer should pass item's `craftTradition`, `material`, `type`, `element`, and `lore` as **read-only constraints** (never editing stats/affixes). |
| `src/engine/*` (11 modules) | **WORKING** | Pure game-agnostic simulation kernel (zero DOM/game imports, verified by `check_lean_budgets.mjs`). | Strictly forbidden from importing any `forge` or `server` Nano Banana code. |
| **Creator Tools, Forge & Server** | | | |
| `src/server/glb_asset_store.mjs` | **WORKING** | Allowed categories (`characters`, `bosses`, `props`, `textures`), slug regex `^[a-z0-9][a-z0-9._-]{0,80}$`, 18 MB limit, strict magic-byte checks (`.glb`, `.png`, `.jpg`, `.jpeg`, `.webp`), atomic temp+rename writes. | Reused verbatim when promoting approved Candidate PNG textures into `models/glb/textures/`. |
| `scripts/tools/lore_factory_ingest.mjs` | **WORKING (CLI)** | `npm run lore:ingest` (`gemini-3-pro-image` or `--image <path>`), chroma `#FF00FF`/white stripping + 1 px erosion, contour extrusion/lathe `.glb` export, `.krecipe.json` provenance seeding. | CLI-only today; not exposed via live Forge UI, and lacks `v1beta` transparency / mask editing / layer decompose / upscale helpers. |
| `src/forge/candidate_compare_ledger.mjs` | **WORKING** | `CandidateCompareLedger` (`BEFORE \| CANDIDATE \| SPLIT`, `UNREVIEWED \| KEEP_CANDIDATE \| KEEP_ORIGINAL \| NEEDS_TWEAK`), `BroadcastChannel` live cross-window sync. | Ready to record/mirror Nano Banana candidate verdicts alongside geometry/VFX candidates. |
| `src/forge/history_intent_export.mjs` | **WORKING** | `ForgeCommandHistory` (80-step undo/redo, checkpoints, `KIZUNA_PROVENANCE_V1` + SHA-256). | Provenance fields should align cleanly (`KIZUNA_PROVENANCE_V1` + Nano Banana `OUTPUT_HASH` / `MODEL_ID` / `PROMPT`). |
| `src/forge/materials_vfx.mjs` | **WORKING** | 9-layer material spec (`MATERIAL_SURFACE_PRESETS` 8 core presets; `FORGE_14_MATERIALS` in `unified_layered_forge.mjs`), crystal shell growth modifier. | Material preset IDs feed directly into Nano Banana surface/metallurgy study prompts. |
| `src/forge/glb_pbr_studio_panel.mjs` | **PARTIAL** | Working `.glb` drag-drop, upload (`POST /api/glb/upload`), custom PBR diffuse/normal/roughness slots + auto Sobel synthesis, `/play` BroadcastChannel push. **Gap:** Lines `228–239` ("NANO BANANA PRO PROMPTS") are only a static read-only `<textarea>` + "Copy Prompt" button. | **Target Upgrade #1:** Replace static copy-only box with working Candidate Generator / Local PNG Importer, Material & Operation selectors, Mask upload, Sobel PBR Preview, Approve/Promote, and Rollback controls. |
| `KIZUNA_CHARACTER_FORGE.html` (Material tab + Item Forge 233) | **PARTIAL** | Full 3D character/rigging/material/GLB export + complete 233 UP Item Forge (`drawItemArtworkToCanvas`, 3 variants, Aura-OFF IoU gate, `KIZUNA_ITEM_RECIPE_V1` save). **Gap:** Zero server-backed Nano Banana surface variation or item metallurgy reference generation inside either tab. | **Target Upgrade #2:** Add compact Nano Banana Candidate Studios inside existing `Material` tab & `Item Forge -> Modular Art & Stats` tab. |
| `src/forge/unified_layered_forge.mjs` | **DISCONNECTED** | Calls `fetch('/api/forge/layers/bake')` (line 530) and `fetch('/api/forge/layers/:id/save')` (line 835) — neither endpoint exists in `server.js`. | Out of scope for core Nano Banana P0; documented cleanly as pre-existing disconnected route. |
| **Candidate Art Store & `/api/nano-banana/*`** | **MISSING** | No server-side `@google/genai` Nano Banana endpoint, no versioned unapproved candidate vault (`models/custom/candidates/`), no rate/cost/cancellation guardrails, no promote/rollback API. | **Target Deliverable (`src/server/nano_banana_service.mjs` + `server.js`).** |

---

## 3. Verified Nano Banana Model & `@google/genai` Capabilities (`^3.12.0` Installed)

Verified directly against installed SDK (`@google/genai ^3.12.0 >= 3.8.0`) and official Gemini API reference (`/skills/system_skills/gemini_api/references/image_video_music.md`):

| Model ID | API Surface | Supported Capabilities & Constraints | Best Fit in KIZUNA / ANVIL2D |
|---|---|---|---|
| `gemini-3.1-flash-lite-image` | `ai.interactions.create` (`v1beta`) | Fast iteration (`store: false` or multi-turn `store: true` + `previous_interaction_id`), multi-image reference editing via `input` content blocks, `aspect_ratio`. **No** `google_search`, **no** `2K/4K` `image_size`. | **Default interactive exploration:** quick material swatches, tile surface variants, projectile silhouette/palette studies, rapid iteration in Forge. |
| `gemini-nano-banana-3` | `ai.interactions.create` (`apiVersion: 'v1beta'`, `timeout: 300_000`) | `1K \| 2K \| 4K \| 8K` resolution, extreme ratios (`1:4`, `4:1`, `1:8`, `8:1`), `thinking_level: 'minimal' \| 'medium' \| 'high'` (never `'low'`/`'xhigh'`), `web_search`/`image_search`, plus 5 `v1beta` studio tools:<br>1) **Transparent PNG (`RGBA`)**: `response_format: { type: 'image', background: 'transparent', mime_type: 'image/png' }` (no JPEG).<br>2) **Raster Layer Decomposition (3–6 layers)**: omit `background`, `thinking_level: 'high'`, collect `model_output` image blocks.<br>3) **Layered SVG**: `generation_config: { image_config: { task: 'svg_layering' }, thinking_level: 'medium' }`.<br>4) **Upscale (`2K`/`4K`/`8K`)**: image inputs ONLY (**no text block**), `task: 'upscale'`, **omit `aspect_ratio`**.<br>5) **Hard Mask Edit**: `annotations: [{ type: 'image_metadata', reference_type: 'base_image' }]` + `reference_type: 'mask'` (`white = edit, black = preserve`). | **Production artist workflows:** seamless PBR diffuse plates, transparent isolated relic/item/projectile components, masked character armor/surface repainting, 2K/4K upscaling of approved studies, decomposed parallax/concept layers. |
| `gemini-3-pro-image` | `ai.interactions.create` | Already wired in `scripts/tools/lore_factory_ingest.mjs` (`1K`/`2K`/`4K`, `web_search` only). | **Legacy/CLI sheet compatibility:** orthographic `3x3` rough-clay sprite sheets in `lore_factory_ingest.mjs`. |

**Forbidden Legacy Usage Check:** Never pass `response_modalities`, `max_output_tokens`, JSON `response_format`, `'low'`/`'xhigh'` thinking levels, text prompts on `task: 'upscale'`, `aspect_ratio` on `task: 'upscale'`, or `image/jpeg` with `background: 'transparent'`.

---

## 4. Target Pipeline Architecture & Non-Destructive Governance

### 4.1 Hard Role Boundaries (Art Assistant vs Engine/Combat Authority)
- **Nano Banana MAY generate/assist:** material studies, seamless diffuse textures (auto-converted via Sobel into Normal/Roughness/AO), surface variations, masked region repaints, item metallurgy/gem/engraving studies, projectile visual plates/sprites, environment concepts, UI/title atmospheric frames, and clean transparent component sheets for beveled `.glb` extrusion.
- **Nano Banana NEVER owns or alters:** hitboxes, swept capsules, telegraphs (`deriveTelegraphFromHitbox`), projectile speed/trajectory/lifetimes, targeting policies, boss AI state machines, 233-item RPG stats/affixes/spells, or locked boss `.kpack.json` packs.

### 4.2 Product A (`KIZUNA`) vs Product B (`ANVIL2D Creator Engine`) Boundary
- **Product B (`server.js` dev routes + `src/forge/*` + `KIZUNA_CHARACTER_FORGE.html` + `KIZUNA_CREATOR_SANDBOX.html`):**
  - Lazily loads `src/server/nano_banana_service.mjs` only when `isDevelopmentToolsEnabled()` (`NODE_ENV !== 'production'`).
  - Browser **never** sees `GEMINI_API_KEY`, **never** renders any API-key input field, and continues working 100% offline via Local PNG Candidate Import & procedural/GLB tools if credits are depleted or unconfigured.
- **Product A (`KIZUNA.html` & `dist_standalone/`):**
  - `scripts/build_release.mjs --standalone` explicitly strips `src/server/nano_banana_service.mjs`, `models/custom/candidates/`, and all creator HTMLs/modules (`src/forge/`).
  - `/api/nano-banana/*` returns `403 DEV_TOOLS_DISABLED_IN_PRODUCTION` in `NODE_ENV=production`.
  - Standalone `KIZUNA.html` consumes only compiled `.kpack.json` / `.krecipe.json` / `models/glb/` assets with zero Nano Banana calls or SDK imports.

### 4.3 Non-Destructive Candidate Lifecycle & 38° ASCII Conversion Path

```text
[Reference Frame / Biome Bible / 233 Item Recipe / 9-Layer Spec / Mask]
   │
   ▼  POST /api/nano-banana/generate  OR  POST /api/nano-banana/candidates/import
[CANDIDATE VAULT: models/custom/candidates/<candidateId>.png + manifest.json]
   │  (APPROVAL_STATUS = UNREVIEWED | KEEP_CANDIDATE | NEEDS_TWEAK | REJECTED)
   │  (Original game assets & approved bosses UNTOUCHED)
   ▼
[In-Editor 38° / ASCII / Sobel Verification]
   ├── Texture / Surface Candidate ─► loadCustomPbrTextureSet (auto Sobel Normal + Roughness + AO)
   │                                  ─► Three.js 38° Pass 1 ─► WebGL2 1,152,000 Micro-ASCII Pass 2
   ├── Sculpt / Transparent Prop   ─► lore_factory_ingest / Three.js GLB ─► normalizeGlbGroupGroundAnchor
   │                                  ─► 128×74 RLE .kpack.json / Live Rig Preview
   └── Item / Projectile Study     ─► Canvas2D + 96/64/48 Scale Check + Blind/Aura-OFF Contrast Check
   │
   ▼  Explicit Creator Click: POST /api/nano-banana/candidates/:id/promote
[APPROVED ASSET: models/glb/textures/<slug>.png (magic-byte validated)]
   │  (Promotion snapshot saved for instant 1-click Rollback)
   ├── Optional Rollback: POST /api/nano-banana/candidates/:id/rollback
   └── Exported Recipe (.krecipe.json): appends full provenance entry
```

### 4.4 Mandatory Provenance Record Schema
Every generated or imported candidate stores:
- `ASSET_ID` (slug-safe unique versioned ID, e.g. `cand_fire_embers_1735000000_ab12`)
- `SOURCE_HASH` (SHA-256 of canonical prompt + parameters + sorted input reference hashes)
- `INPUT_REFERENCES` (`[{ role, pathOrLabel, sha256 }]`)
- `MODEL_ID` (`gemini-3.1-flash-lite-image` | `gemini-nano-banana-3` | `gemini-3-pro-image` | `local-png-import`)
- `PROMPT` (biome/material/item-grounded prompt text)
- `GENERATION_PARAMETERS` (`{ operation, aspectRatio, imageSize, transparent, task, thinkingLevel, materialId, biomeId, itemId }`)
- `OUTPUT_HASH` (SHA-256 of saved PNG bytes)
- `CREATOR_EDIT_HISTORY` (`[{ at, action, verdict, note, targetUrl }]`)
- `APPROVAL_STATUS` (`UNREVIEWED` | `APPROVED` | `PROMOTED` | `ROLLED_BACK` | `REJECTED`)
- `EXPORT_VERSION` (monotonic export/promotion integer + semver tag `'1.0.0'`)

### 4.5 Security, Cost & Reliability Controls (`src/server/nano_banana_service.mjs`)
- **Secrets:** `process.env.GEMINI_API_KEY` read strictly server-side; HTTP header `User-Agent: aistudio-build`; never logged or echoed.
- **Auth & Confinement:** Every `/api/nano-banana/*` route enforces `requireDevToolsAccess` (read) / `requireDevStudioWriteAccess` (write/generate/promote/rollback/delete), strict candidate ID regex `^[a-z0-9][a-z0-9_-]{1,95}$`, and `path.resolve` + `path.sep` confinement inside `models/custom/candidates/`.
- **Rate Limits, Budgets & Timeouts:** Sliding-window request rate limit (default 12 req/min), configurable generation budget cap (`KIZUNA_NANO_BANANA_MAX_CALLS`, default 40 per server run / tracked in `audit.log.jsonl`), max payload caps (10 MB request JSON / max 4 reference images / 1500 char prompt), `AbortController` timeouts (60s flash-lite, 300s `v1beta` `nano-banana-3`), bounded transient retry ONLY on `5xx` (never retrying `400`, `402`, `403`, `429`), live cancellation (`POST /api/nano-banana/cancel/:jobId`), and append-only audit JSONL (`models/custom/candidates/audit.log.jsonl`).

---

## 5. Calibration Test Cases (Grounded Proof Matrix)

| Case | Workflow | Target Asset / Anchor | Non-Destructive Verification Path |
|---|---|---|---|
| **A: Fireball Material Refinement** | `projectile_study` / `material_variation` (`ember_forge`) | Player Fireball / Flame VFX swatch | Candidate PNG generated/imported -> Sobel normal/roughness derived -> previewed in 38° WebGL Micro-ASCII; hitbox/trajectory in `combat_engine.mjs` strictly unchanged. |
| **B: Stone / Metal Environment Texture** | `surface_refine` / `env_concept` (`obsidian_stone`, `obsidian_courtyard`) | Dungeon Floor / Perimeter Wall PBR | Candidate PNG staged -> applied via `setArenaCustomPbrTextures` -> seamless Sobel normal/roughness renders cleanly in `FINAL_ASCII` -> Promote to `models/glb/textures/` -> Rollback removes safely. |
| **C: Item Forge Component / Metallurgy** | `item_component` (`pyrebrand` or active 233 item) | Forge Craft Study alongside 96/64/48 canvas icons | Grounded in `MATERIAL_GRAMMAR` + `CRAFT_TRADITIONS` + item lore; `item.traits`, `item.element`, `item.specialSpell` strictly immutable. |
| **D: Cinematic / Atmospheric Concept** | `environment_concept` (`briar_abyss` / `astral_sanctum`) | Title / Biome reference plate | Stored strictly as versioned `CANDIDATE` under `models/custom/candidates/`; never overwrites `models/pack/` or locked scenes. |

---

## 6. Dependency-Ordered Atomic Execution Plan (`NB-01` .. `NB-07`)

| TASK_ID | PRIORITY | MODULE | TARGET_FILES | DEPENDS_ON | GOAL | EXACT_CHANGES | ACCEPTANCE_CRITERIA | REQUIRED_TESTS | ROLLBACK_PLAN |
|---|---|---|---|---|---|---|---|---|---|
| `NB-01` | P0 | Nano Banana Server Core | `src/server/nano_banana_service.mjs` | — | Build standalone, injectable server service for candidate vault, prompt composition, API validation, rate/cost limits, audit logging, and promote/rollback. | Create `NanoBananaService` with `@google/genai` `v1beta` `ai.interactions.create`, pure request builders/validators, `models/custom/candidates/` store, PNG magic-byte verification, SHA-256 provenance, `AbortController` cancel map, rate/budget guards, offline PNG import, and atomic promote/rollback into `models/glb/textures/`. | All parameter validations (transparent PNG, upscale no-text/no-aspect, `thinking_level`, mask metadata), security confinement, and promote/rollback pass offline with mocked AI transport + clean HTTP 402 handling. | `tests/nano_banana_pipeline.test.mjs` | Delete `src/server/nano_banana_service.mjs`. |
| `NB-02` | P0 | Express Dev Routes & Clean-Room Strip | `server.js`, `scripts/build_release.mjs` | `NB-01` | Expose dev-guarded `/api/nano-banana/*` endpoints while keeping `dist_standalone/` & production zero-dependency. | Add lazy `getNanoBananaService()` in `server.js`, dev-guarded `/api/nano-banana/{status,candidates,generate,cancel/:jobId,candidates/import,candidates/:id/promote,candidates/:id/rollback,candidates/:id}`, serve `/models/custom/candidates` dev-only, and add exclusions to `scripts/build_release.mjs`. | `NODE_ENV=production` returns `403`; standalone `--standalone` build passes and boots cleanly with `200` on `/play` & `403` on `/forge`. | `tests/nano_banana_pipeline.test.mjs` + `npm run build:standalone` | Revert route block in `server.js` and 2 lines in `build_release.mjs`. |
| `NB-03` | P0 | Shared Forge Candidate Client | `src/forge/nano_banana_client.mjs` | `NB-02` | Provide reusable UI widget & API client shared by Sandbox GLB/PBR Panel and Character/Item Forge. | Build `mountNanoBananaStudioWidget` + HTTP client helpers (`fetchNanoBananaStatus`, `generateNanoBananaCandidate`, `importNanoBananaPngCandidate`, `promoteNanoBananaCandidate`, `rollbackNanoBananaCandidate`, `cancelNanoBananaJob`) with `CandidateCompareLedger` sync, offline PNG upload, optional mask file, and explicit error display. | Zero duplicate fetch code; renders accessible labels, handles HTTP 402/403 gracefully, and updates `CandidateCompareLedger`. | `tests/nano_banana_pipeline.test.mjs` + browser snapshot | Delete `src/forge/nano_banana_client.mjs`. |
| `NB-04` | P0 | Sandbox `.GLB & PBR` Panel Upgrade | `src/forge/glb_pbr_studio_panel.mjs` | `NB-03` | Turn static copy-only Nano Banana section into real Candidate Studio wired to 38° Three.js PBR + Sobel + GLSL Micro-ASCII. | Mount `mountNanoBananaStudioWidget` inside `glb_pbr_studio_panel.mjs` keeping Copy Prompt intact, wiring `Preview PBR + Sobel` directly into `setArenaCustomPbrTextures`, plus `/play` BroadcastChannel push on promoted textures. | Importing/previewing a candidate texture visibly updates Three.js 38° PBR + Micro-ASCII viewport with zero console errors. | Sandbox Playwright capture | Revert `src/forge/glb_pbr_studio_panel.mjs`. |
| `NB-05` | P0 | Character & Item Forge Integration | `KIZUNA_CHARACTER_FORGE.html` | `NB-03` | Wire Nano Banana Material/Surface Studio into Character Material tab and Item Metallurgy/Component Study into Item Forge (233). | Mount shared Nano Banana widget in `tab.id === 'material'` (grounded in `appState.nineLayerMaterial`) and in `renderItemForgeStudio` (grounded in selected `it.id`, `craftIdInfo`, `artRecipe`, `it.lore`; read-only stats). | Candidate studies generate/import, preview in real-time alongside rig/item canvases, promote & roll back cleanly with zero item stat mutation. | Character Forge & Item Forge Playwright captures | Revert 2 small mount blocks in `KIZUNA_CHARACTER_FORGE.html`. |
| `NB-06` | P0 | Documentation Sync (`AGENTS.md` Rule) | `docs/ART_PIPELINE.md`, `docs/ARCHITECTURE.md` | `NB-01`..`NB-05` | Keep architecture & pipeline docs synchronized with new routes, candidate vault, and standalone exclusion. | Document `models/custom/candidates/`, `/api/nano-banana/*`, `src/server/nano_banana_service.mjs`, and `src/forge/nano_banana_client.mjs`. | Zero doc drift against live code & routes. | Manual review | Revert doc edits. |
| `NB-07` | P0 | Full Regression, Budgets & Live Browser Verification | `tests/nano_banana_pipeline.test.mjs`, all `npm` gates, `playwright-cli` | `NB-01`..`NB-06` | Verify pure logic, standalone parity, protected baseline hashes, lean budgets, and real browser UI/gameplay. | Run `npm run lint`, `npm run build`, `npm run verify:38deg`, `npm run check:budgets`, `npm run test:all`, `npm run build:standalone`, plus live browser screenshots/snapshots on Sandbox, Character Forge, Item Forge, and offline `KIZUNA.html?autostart=1`. | 100% tests pass, 0 app console errors, clean captures inspected, temporary test artifacts cleaned up. | Full test suite + browser verification | Remove temporary files; fix any defects before finishing. |
