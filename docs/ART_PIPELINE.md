# KIZUNA Art, Rendering, Shader & Asset Ingestion Pipeline

> **Living Document:** Update this file whenever shaders, uniforms, lighting rigs, render layers, GLB ingestion, or creator/CLI asset tools change.

## 1. Universal Art & Readability Laws (`src/shared/universe_art_bible.mjs`)

- **Reconciled Micro-ASCII Density & Fine Architectural Cell Grid (`src/shared/webgl_ascii_shader.mjs`, `src/shared/three_world_scenes.mjs`):** Tightened legible world cells to `LEGIBLE_GLYPH_CELL_W = 5`, `LEGIBLE_GLYPH_CELL_H = 7` (`4×6` when viewport `>= 1280 px`), blending `35%` cell center + `65%` per-pixel scene shading with pixel-level `1.5 px` sub-cell `#05080d` dark ink contours (zero full-cell black bricks) and sharing one `UNIFIED_WORLD_ASCII_PROFILE` across Start Screen and Arena (`hemi=0.92`, `moonDir=1.85`).
- **Value Hierarchy & Unified Rec.709 Luminance:** All shaders, light solvers, rasterizers, and KPACK pipelines standardize on Rec.709 (`[0.2126, 0.7152, 0.0722]`). Low-contrast architectural rest areas (`luminance 0.12–0.34`), high-contrast actor focal values (`0.48–0.94`), and crisp luminous attack cores (`0.74–1.0`).
- **Cross-Cultural Biome Lineages (`UNIVERSE_BIOME_BIBLE`):**
  1. `obsidian_courtyard`: Tang-Song Dougong + High-Gothic Vaulting
  2. `amber_catacombs`: Great Zimbabwe Dry-Stone Chevron + Lalibela Rock-Hewn Monoliths
  3. `sunken_foundry`: Inca Coricancha Polygonal Basalt + Andean Solar Metallurgy
  4. `briar_abyss`: Khmer Ta Prohm Root-Bound Granite + Great Zimbabwe Stele + Wuxia Bamboo Ravine
  5. `astral_sanctum`: Andean Intihuatana Solar Observatory + Xianxia Nine-Heavens Armillary Spheres
- **Expanded World Material, Relic & Easter-Egg Lore (`UNIVERSE_MATERIAL_CATALOG`, `BOSS_RELIC_PROVENANCE_WEB`, `WORLD_EASTER_EGGS`):** 12 tactile world material profiles (stone, timber, bronze, verdigris copper, glazed ceramic, jacquard tapestry, stained crystal, moss/fern, fire, water/ice), 8 boss-linked relic provenances (`getBossRelicProvenance`), and 4 architectural easter eggs across the Citadel and 5 biomes.
- **Unified Actor Compositor, Frost/Happi Scale Parity & Zero-Letter-Cloud Projectiles (`src/shared/projection_38deg.mjs`, `src/game/kpack_streamer.mjs`, `src/game/hero_avatar_rig.mjs`, `src/game/player_projectiles_and_skills.mjs`, `src/game/hd_ascii_vfx_engine.mjs`, `src/shared/ascii_vfx_renderer.mjs`):** All actors (Happi, 30 bosses, mobs) share `2.6×4.05` cell density, `bodyOcclusion: 'silhouette_opaque'`, `foregroundMinLuma: 72/76`, `#03060a` exterior ink rim, and `isDownscaling` smoothing guard. `FROST_VISIBLE_BODY_BENCHMARK` (`34 × 4.05 = 137.7 px`, `BASE_BOSS_SCALE = 1.0094`) locks Frost at `139 px` (`<= 45%` viewport cap) and Happi strictly smaller at `0.72×` (`100 px`; Werewolf `0.80× = 111 px`); Isoka cards render at hand-sized `~17.5×24.5 px`. Player weapons, 8 base skills, and 36 fusions render velocity-oriented handcrafted ASCII stamps with tight `#05080f` backing (`alpha 0.90`) and zero `[A-Za-z0-9]` letter clouds. See also `docs/SYSTEM_FLOWCHART.md`.

## 2. End-to-End Rendering Flow

```text
[Procedural 3D Rigs / Boss Sources / Uploaded .GLB / Lore Factory .GLB]
       │
       ├──► Offline / Forge Baker (src/shared/ascii_rasterizer_128.mjs)
       │      38° Ortho Camera -> 3×4 Supersampled Z-Buffer (384×296)
       │      -> 11 Material Banks -> RLE1 128×74 .kpack.json (+ .br/.gz)
       │      -> KpackStreamer (Split LRU 48MB/128 + IndexedDB Stamp Cache + 2ms Queue)
       │      -> Canvas2D Ground-Anchored Sprite Blit
       │
       └──► Real-Time WebGL2 Pipeline (src/shared/three_world_scenes.mjs)
              Three.js Scene + RoomEnvironment PMREM + 256×256 Procedural PBR Maps
              + 3-Light Rig (Hemisphere 0x6e85ad/0x242b3a + Key 0xfff2d6 @ 38° + Rim 0x8fb2e3)
              + 2048×2048 PCFSoftShadowMap
              -> Pass 1: WebGLRenderTarget (RGBA + DepthTexture)
              -> Pass 2: Fullscreen GLSL Micro-ASCII Post-Processor (webgl_ascii_shader.mjs)
              -> Composited as Layers 1–2 under Canvas2D Gameplay/Telegraphs/HUD
```

## 3. Custom GLSL Shaders (`src/shared/webgl_ascii_shader.mjs`)

### Micro-ASCII Post-Processor (`ASCII_POST_FRAGMENT_SHADER`)
- **Authoritative 15-Material-ID G-Buffer (`tMatAux`) + `32×15` GPU LUT (`tMaterialLut`) + 128-Unique `12×16` Atlas (`tAtlas`):** Replaces fragile post-lit RGB heuristics (`selectMaterialBank`/`bankStep`) with a dedicated Pass 1 auxiliary G-Buffer (`tMatAux`: `R = MATERIAL_ID / 16`, `GB = view-space SURFACE_NORMAL`, `A = ROUGHNESS`) and a `32×15` `NearestFilter` LUT (`createMaterialBankLutTexture`) mapping all **15 authoritative material families** (`STONE, METAL, GOLD, WOOD, FABRIC, LEATHER, FUR, FEATHERS, BONE, FIRE, ICE, WATER, CRYSTAL, VEGETATION, ARCANE`) across all **128 strictly unique BMP glyphs** (`SHADER_REACHABLE_GLYPH_COUNT === 128`). Pass 2 applies ACES Filmic + linear-to-sRGB encoding, 9-factor deterministic glyph selection (`MATERIAL_ID`, Rec.709 `LUMINANCE`, `SURFACE_NORMAL`, `EDGE_DIRECTION`, `CURVATURE`, `ROUGHNESS`, `TEXTURE_DIRECTION`, `LOCAL_DETAIL`, `WORLD_POSITION`), and `lookupMaterialLut(matId, lutCol)` + 2:1 supersampled `sampleGlyphMask`.
- **10 Procedural PBR Texture Kinds (`PBR_MAP_KINDS`):** `stone_brick`, `cracked_basalt`, `carved_marble`, `weathered_iron`, `wood`, `moss`, `verdigris_copper`, `glazed_ceramic`, `woven_tapestry`, and `stained_crystal` driving Pass 1 polychrome world surfaces, all explicitly tagged via `tagAsciiMaterialFamily`.
- **Uniforms, Pass Modes & Diagnostic Tooling:** Uniforms include `tColor`, `tDepth`, `tMatAux`, `tMaterialLut`, `tAtlas`, `uExposure`, `uResolution`, `uCellSize`, `uGlyphCount`, `uAtlasCols`, `uAtlasRows`, `uToneCount`, `uEdgeStart`, `uNear`, `uFar`, `uIsOrtho`, `uEdgeThreshold`, `uDepthEdgeWeight`, `uAmbientFloor`, `uContrast`, `uSaturation`, `uShadowFloorColor`, `uMenuDimWidth`, `uTime`, `uDpr` with `SHADER_PASS_MODES`: `FINAL_ASCII | LIT_3D_PBR | NORMALS_AND_DEPTH | GLYPH_ATLAS_DIAGNOSTIC`.
- **Zero-Drift Runtime Telemetry & 9-Material Diagnostic Scene:** `evaluateCellGlyphSelection` mirrors the exact GLSL 9-factor selection math in JS so `sampleGlyphUsageTelemetry` reports `AUTHORIZED_GLYPHS`, `REGISTERED_GLYPHS`, `SHADER_REACHABLE_GLYPHS`, `ACTUALLY_SELECTED_GLYPHS`, `DISTINCT_GLYPHS_PER_MATERIAL`, and `GLYPH_FREQUENCY_PER_MATERIAL` with zero shader drift. `renderDiagnosticMaterialScene3D` is mounted in `KIZUNA_CHARACTER_FORGE.html?view=material-diagnostic` and side-by-side Wave 1 Before/Candidate comparison strips are mounted in `KIZUNA_COLD_REVIEW.html?tab=wave1_p0`.
- **Silhouette-Opaque Character Body Occlusion (`src/game/kpack_streamer.mjs`):** `buildSilhouetteOcclusionMask` classifies every character/boss KPACK cell into interior opaque body mass (`1`), 1-cell enclosed pinhole seal (`2`), thin isolated tip tight ink halo (`3`), or 100% transparent exterior & multi-cell limb/cloak/weapon gap (`0`). Activated via `bodyOcclusion: 'silhouette_opaque'` across `arena_renderer.mjs` and `title_citadel_scene.mjs` (projectiles stay `'none'`), with `occV2:${occlusionMode}` hashed into `computeRleFrameDefinitionHash` for automatic IndexedDB stamp invalidation.

### Procedural Volumetric Fire (`PROCEDURAL_FIRE_FRAGMENT_SHADER`)
- **6 Uniforms:** `uTime`, `uSeed`, `uCoreColor`, `uMidColor`, `uOuterColor`, `uOpacity`.
- **Algorithm:** 4-octave scrolling FBM turbulence on displaced billboard UVs inside Pass 1 so flames natively inherit Pass 2 fire-bank ASCII rasterization.

## 4. 15-Layer Arena Composite Order (`src/game/arena_renderer.mjs`)

1. **Layers 1–2:** Real-time 3D 38° WebGL2 Micro-ASCII biome world (`renderArenaBiome3D`) or CPU floor fallback.
2. **Layer 3:** CPU dynamic ASCII lightmap fallback (`128×72`), brazier/puddle cells, weather particles, One-Lens color grade, boss entrance cues.
3. **Layers 4 & 4.5:** Single-source floor telegraphs (`deriveTelegraphFromHitbox`) & persistent zones.
4. **Layer 5:** Secret collectibles & Drop Skill pickups.
5. **Layer 6:** Ground loot beams & rarity badges.
6. **Layer 7:** Ground-anchored 38° shadows & boss/elite auras.
7. **Layers 8–9:** Y-sorted 2.5D actors (Hero rig + secondary motion, Boss `.kpack` sprites, Mobs).
8. **Layer 10:** Projectiles & 2.5D projectile shadows.
9. **Layers 11 & 11b:** Ascending Souls & 6-phase material-distinct Radial Wavefronts.
10. **Layers 12–13:** Dynamically culled 2.5D particles & floating combat text.
11. **Layers 14a–14d:** Cached vignette, low-HP pulse border, minimap, cutscene letterbox/captions.
12. **Layer 15 (Dev `?dev=1` + `KeyH`):** Dual-radius hulls, 23° facing cone, live FNV-1a state hash.

## 5. GLB & PBR Texture Standards (`src/shared/glb_ascii_loader.mjs`, `src/server/glb_asset_store.mjs`)

- **Allowed Categories:** `characters`, `bosses`, `props`, `textures` stored under `models/glb/<category>/`.
- **Validation:** Lowercase slug regex `^[a-z0-9][a-z0-9._-]{0,80}$`, max `18 MB`, strict magic-byte check (`glTF` `0x67 0x6C 0x54 0x46` for `.glb`, PNG/JPEG/WebP headers for textures).
- **Normalization (`normalizeGlbGroupGroundAnchor`):** Centers X/Z to `0`, snaps exact `Box3.min.y === 0` (`GROUND_ANCHOR`), clamps ACES-safe PBR material bounds (`maxMetalness <= 0.45`, `minRoughness >= 0.28`), auto-derives seamless Sobel normal/roughness/AO maps when only diffuse is provided, and auto-binds 6 semantic sockets via bone-name regexes.

## 6. Lore Factory Rough-Clay CLI (`scripts/tools/lore_factory_ingest.mjs`)

Developer CLI tool turning orthographic concept sheets (from Nano Banana Pro / `gemini-3-pro-image` or local 2K PNG grids) into watertight, editable `.glb` prototypes and starter `.krecipe.json` drafts ready for `KIZUNA_CHARACTER_FORGE.html` and Item Forge.

### Invocation
```bash
npm run lore:ingest -- --name coricancha_blade --image path/to/sheet.png --grid 3x3 --category props --target character --mesh-style bevel --socket WEAPON_SOCKET_R
npm run lore:ingest -- --name sun_halberd --lore-prompt "Andean solar halberd relic" --faction sunken_foundry --grid 3x3 --category props --target item --mesh-style lathe
npm run lore:ingest -- --self-test
```

### Supported CLI Flags
| Flag | Default | Description |
|---|---|---|
| `--name <slug>` / `--name-prefix <slug>` | *(required unless `--self-test`)* | Lowercase base slug for output `.glb` and `.krecipe.json` files (`<slug>_01`, `<slug>_02`, ...). |
| `--image <path>` | *(Mode B)* | Local PNG sheet (supports `#FF00FF` chroma-key, pure white `#FFFFFF`, or native alpha transparency). |
| `--lore-prompt "<text>"` | *(Mode A)* | Calls `@google/genai` `ai.interactions.create` (`gemini-3-pro-image`, server/CLI `GEMINI_API_KEY`) grounded in `UNIVERSE_BIOME_BIBLE`, saving raw PNG to `models/source/prototypes/<slug>_sheet.png`. |
| `--faction <biomeId>` / `--lore-file <path>` | `obsidian_courtyard` | Selects `UNIVERSE_BIOME_BIBLE` architectural lineage or external lore text file for prompt grounding. |
| `--model <id>` | `gemini-3-pro-image` | Override Gemini image generation model. |
| `--grid <cols>x<rows>` | `3x3` | Grid slicing dimensions (`1x1` supported for single prototypes). |
| `--category <cat>` | `props` | Target `models/glb/<cat>/` folder (`characters \| bosses \| props \| textures`). |
| `--target <character\|item>` | `character` | Emits `models/custom/<slug>_NN.krecipe.json` (modular character) or `models/custom/items/<slug>_NN.krecipe.json` (`KIZUNA_ITEM_RECIPE_V1`). |
| `--mesh-style <bevel\|lathe\|plane>` | `bevel` | `bevel`: double-sided contour extrusion with beveled edge loops; `lathe`: Y-axis rotational revolve; `plane`: crisp 2-sided quad. |
| `--socket <slot>` | `WEAPON_SOCKET_R` | Pre-wired socket (`WEAPON_SOCKET_R \| BACK_WING_L \| BACK_WING_R \| CROWN_APEX \| CHEST_CORE \| NONE`). |
| `--chroma-tolerance <0-255>` | `48` | Color distance threshold for `#FF00FF` magenta / `#FFFFFF` white background stripping + 1 px erosion/de-fringe. |
| `--push-server <url>` | *(off)* | Optional live upload via `POST /api/glb/upload` and `POST /api/forge/characters` or `/api/forge/items` (uses `KIZUNA_STUDIO_TOKEN` if set). |
| `--self-test` | *(off)* | Generates an offline synthetic 2×2 test grid PNG, verifies `.glb` magic bytes (`0x46546C67`), pivot/socket metadata, and lossless `.krecipe.json` round-trip. |

### Output Guarantees
- **Pure-Node PNG Decoding:** Zero native binary npm deps; decodes 8-bit RGB/RGBA PNGs via `node:zlib` (`inflateSync`) + scanline unfiltering (`None | Sub | Up | Average | Paeth`), strips chroma/white backgrounds, applies 1-pixel morphological erosion & edge de-fringe, trims padding, and skips empty cells.
- **Pivot Normalization:** Bottom-center `(0, 0, 0)` for weapons/crowns/props (`min.y === 0`), root-edge `(0, 0.5, 0)` for wings (`BACK_WING_L` / `BACK_WING_R`).
- **Watertight `.glb` Export:** Constructs valid `THREE.BufferGeometry` with `POSITION`, `NORMAL`, `UV`, and `COLOR_0` vertex colors + embedded `MeshStandardMaterial`, packed into a spec-compliant glTF 2.0 binary `.glb` (`glTF` magic `0x46546C67`, `< 18 MB`) passing `verifyAssetMagicBytes`.
- **Lossless Recipe + Provenance:** Seeds `glbAttachment` (`name`, `url`, `category`, `meshStyle`, `boneName`, `socket`, `scale`, `offsetY`), default `nineLayerMaterial`, and `provenanceLog` (`action: "IMPORT_LORE_PROTOTYPE"`, `source`, `sheet`, `cell`, `timestamp`).

## 7. Non-Destructive Nano Banana Art Assistant (`src/server/nano_banana_service.mjs`)

Dev-only authoring integration embedded directly into existing studios (`src/forge/glb_pbr_studio_panel.mjs`, `KIZUNA_CHARACTER_FORGE.html` Material tab & 233 Item Forge) via `src/forge/nano_banana_client.mjs`:
- **Models & `v1beta` Capabilities:** Uses `@google/genai` `ai.interactions.create` (`gemini-3.1-flash-lite-image` default exploration, `gemini-nano-banana-3` on `v1beta` for transparent PNG, hard mask editing with `image_metadata`, `2K`/`4K` upscale with image-only inputs, and 3–6 layer decomposition with `thinking_level: 'high'`, plus `gemini-3-pro-image`).
- **Strictly Non-Destructive Vault:** All generated and locally imported PNG studies stage into `models/custom/candidates/` as `UNREVIEWED` candidates with SHA-256 `SOURCE_HASH`/`OUTPUT_HASH` provenance and append-only `CREATOR_EDIT_HISTORY`, audit JSONL, rate limits, session budgets, and job cancellation.
- **3D/ASCII Preview, Promote & Rollback:** Texture candidates feed `setArenaCustomPbrTextures` → `deriveSobelNormalAndRoughnessRgba` → Three.js 38° Pass 1 → GLSL 1.15M-cell Micro-ASCII Pass 2; explicit promotion writes into `models/glb/textures/` with backup snapshot for 1-click rollback. Completely stripped from `dist_standalone/` builds (`NODE_ENV=production` returns `403`).

## 8. Permanent Master Art Department & Visual QC System (`.github/skills/anvil2d-master-art-department/`)

- **Master Constitution & Specialist Library:** `.github/skills/anvil2d-master-art-department/SKILL.md` (**32 specialist reference manuals** covering preferred/global fine art, fashion/costume history, historical armour, weapons/martial culture, metallurgy/material science, character equipment contracts, world history, sci-fi design, wuxia, xianxia, anime/light-novel craft, modular environments, animation, ASCII material grammar, G1–G14 QA gates, plus 10 ARPG/WoW raid mechanics manuals covering D2/D2R, PoE1, PoE2, WoW Classic–Cataclysm, 25-mechanic boss taxonomy, projectile/telegraph patterns, and KIZUNA attack mapping) + `.github/skills/anvil2d-living-art-direction/SKILL.md` (24-artist fine-art matrix, 12 principles library, 16-category identity guide, painterly ASCII application, and 6 validation studies).
- **Global Art, Architecture & Synthesis Deliverables (`/pipeline/`):** `GLOBAL_FINE_ART_RESEARCH.md` (16 global masters + 10 regional craft traditions), `PREFERRED_ARTIST_TECHNIQUES.md` (10-field Art Principle Library), `WORLD_ARCHITECTURE_RESEARCH.md` (12 structural architectural archetypes), `MODULAR_ENVIRONMENT_ASSET_LIBRARY.md` (editable Stage 0 + 5-biome component catalog), `KIZUNA_ARTISTIC_SYNTHESIS.md` (hierarchy, governance laws & discipline-to-asset mapping), `ASCII_MATERIAL_GRAMMAR.md` (10 architectural + 8 animated physical material behaviors), and `ART_LEDGER_COVERAGE_MATRIX.md` (`v2.0.0-art-baseline` freeze covering `21/21` verified on-disk reference streams).
- **Operational Audits, Forensic Reports & Review Queues (`/pipeline/`):** `KIZUNA_GAMEPLAY_VIDEO_FORENSIC_REPORT.md`, `KIZUNA_MODULAR_ENVIRONMENT_PRODUCTION.md`, `KIZUNA_VISUAL_DEFECT_MATRIX.md`, `ANVIL2D_ART_PIPELINE_GAP_AUDIT.md`, `KIZUNA_SIX_CALIBRATION_CASE_STUDIES.md`, `FLASH_LITE_ART_REPAIR_WORKLIST.md`, `video_lab/VIDEO_FIDELITY_AUDIT.md`, `video_lab/REFERENCE_ATTACK_ANALYSIS.md`, `video_lab/VIDEO_ART_AND_ANIMATION_FINDINGS.md`, `ANVIL2D_ART_ENGINE_REPAIR_WORKLIST.md`, and `CREATOR_ART_REVIEW_QUEUE.md`.

## 9. Live 3D Multi-Segment Cloth, Foot-Locked Gait & Modular Citadel Calibration Slice

- **Zero-GC Multi-Segment 3D Cloth Mesh Solver (`src/shared/kizuna_modular_part_kit.mjs`):**
  - Exports `CLOTH_MATERIAL_PRESETS` (`silk_sash`, `woven_cloak`, `heavy_leather`, `feathered_mantle`), `createSegmentedClothMesh(opts)`, and `stepSegmentedClothMesh(mesh, input)`.
  - `conductor_jojo_cape` (used by Happi `hero_sev_base`) builds continuous `6×8` shoulder-pinned cloth meshes (`MOD_COND_CAPE_CLOTH_OUTER` + `MOD_COND_CAPE_CLOTH_LINING`) anchored with gilded clasps & a shoulder yoke. Row `0` stays strictly pinned; rows `1..8` propagate delayed travelling waves driven by velocity, acceleration spikes, yaw turn rate, and ambient wind with torso body-clearance clamping (`bodyClearanceZ`) and zero per-frame allocations.
  - Registered on `rig.dynamicFxRefs.clothMeshes` and stepped cleanly by `updateRigDynamicFx3D(rig, tSec, motionInput)`.
- **Zero-GC 3D World-Distance Foot-Locked Locomotion (`src/shared/three_world_scenes.mjs`):**
  - Exports `createGrounded3dLocoState()` and `stepGrounded3dLocomotion(loco, input)`.
  - Advances 3D stride phase strictly by actual world displacement (`dist / strideLength`) with zero foot skating while stationary, decays cleanly to planted neutral stance on sudden stops, drives calm `0.42 Hz` IDLE ribcage breathing + hip weight shift, applies subtle banking roll into `90°` turns, and pipes local velocity/acceleration/yawRate directly into the 3D cloth solver.
- **7-Component Modular Citadel Entrance Calibration Slice (`src/shared/three_world_scenes.mjs`):**
  - Exports 7 reusable, independently editable architectural builders assembled with deliberate weathering/repair asymmetry inside `createTitleCathedralScene3D`:
    1. `buildModularCitadelColumn` (`'intact' | 'weathered' | 'repaired'` variants with stepped plinth, fluted shaft, bronze collar/repair straps, or rubble/moss)
    2. `buildModularCitadelArch` (`11` individual radial stone voussoir blocks, stepped central keystone, bronze inner soffit rib, flanking pinnacles)
    3. `buildModularCitadelStairSection` (beveled marble treads, recessed shadow risers, bronze nosings, carved side cheek-wall balustrades & corner newels)
    4. `buildModularCitadelBrazier` (stepped octagonal hearth plinth, riveted bronze-rimmed iron vessel, glowing embers, volumetric GLSL fire plume)
    5. `buildModularCitadelSculpture` (weathered guardian sentinel stele with relief plaque & asymmetric poise)
    6. `buildModularCitadelNatureElement` (organic moss cushions, crossed botanical fern blades, gnarled creeping root vines)
    7. `buildModularCitadelPortal` (carved threshold sill, recessed arcane bronze rune-conduit ring with 8 cardinal nodes, non-periodic fBM swirling energy mirror)
  - **Polychrome Sanctuary & Five-Biome Material Upgrade (`createTitleCathedralScene3D`, `BIOME_3D_PALETTES`, `src/game/ui_theme.css`):** Start Screen Cathedral layers warm honey-limestone (`0x9e8c78`) against twilight slate (`0x566987`), `verdigris_copper` bronze-patina fittings, a `glazed_ceramic` cerulean sanctuary runner, `wood` choir beams, `woven_tapestry` crimson jacquard banners, a polychrome Gaudí 8-petal stained-glass Rose Window with ruby/emerald/amethyst/amber side lancets and tinted light shafts, deep forest-emerald ferns (`0x266b43`), and glowing marigold/moonblossom wildflowers while preserving the mirror portal and drifting fog. All 5 combat biomes use enriched polychrome palettes and oxidized verdigris/stained-crystal accents paired with the upgraded Five-Signs stained-glass hairline & verdigris-gold filigree `ui_theme.css` (zero `backdrop-filter`).
  - Verified by `tests/happi_3d_cloth_and_modular_citadel.test.mjs`, `tests/ascii_128_glyph_and_scale_unity.test.mjs`, `tests/webgl_ascii_3d_world.test.mjs`, `tests/architectural_kit_and_ascii_vfx.test.mjs`, and live Playwright gameplay capture.

## 10. Engineer-Grade Multi-Order Architectural Block Kit & Pure Luminous ASCII VFX

- **Modular Architectural Block & Pillar Kit (`src/shared/architectural_block_kit.mjs`):**
  - **6 Engineered Structural Pillar Orders (`PILLAR_ORDERS`):** `gothic_compound_pier`, `xianxia_dougong_column`, `inca_corbelled_monolith`, `wuxia_pavilion_post` (with bolted wrought-iron bracketed lantern arm), `scifi_conduit_pylon` (Five-Signs glowing crystal channel), and `weathered_ruin_stump` (forged bronze repair straps + crevice-rooted ferns).
  - **5 Load-Bearing Modular Blocks:** `buildEngineeredArchedButtress` (true curved stone voussoir flyer arch replacing tilted planks), `buildRecessedCeramicChannel` (carved ashlar curbs + inset mosaic + bronze threshold bars), `buildStonePlanterBed` (grounded masonry planter curb + soil + arched ferns replacing floating floor pancakes), `buildProportionedRitualBrazier` (human waist/chest height seated on stepped stone plinth), and `buildCrossBeamPurlinArcade`.
  - Wired across the Start Screen Citadel (`createTitleCathedralScene3D`, with floating sky-chains & flat moss blobs removed) and all 5 Combat Biomes (`BIOME_PILLAR_ORDER_MAP` inside `createArenaScene3D`).
- **Pure Luminous Painterly ASCII VFX Renderer (`src/shared/ascii_vfx_renderer.mjs`):**
  - Implements the **Lina / Frost 90% Pure Luminous ASCII Standard** (`drawAsciiVolumetricFireball`, `drawAsciiMeteorDescentAndImpact`, `drawAsciiBlizzardStorm`, `drawAsciiIceCage`, `drawAsciiElementalProjectile`) using dense deterministic multi-octave pseudo-FBM ASCII glyph lattices with zero flat `ctx.arc()` colored balls and zero `ctx.filter`/`ctx.shadowBlur`.
  - Wired identically into live combat (`src/game/arena_renderer.mjs`) and the Cold-Test Creator Studio (`src/forge/candidate_preview_renderer.mjs`).
- **Cinematics & Grounding Fidelity:** Opening story shots (`sahra_missing`, `happi_search`, `chasm_fall` in `src/game/cinematics_tutorial.mjs`) render canonical live ASCII Happi sprites over the 3D WebGL ASCII world with zero hardcoded `'lina'` fallback, and `drawActorRimAndFillLight` (`src/game/hero_avatar_rig.mjs`) casts a crisp dark ground-contact shadow beneath actor boots.

## 11. M6 Pure-ASCII Secondary Skills, M7 Hybrid `.kpack` Boss Toggle & Engine-Wide Sprite Material Breathing

- **Pure-ASCII Secondary Skill VFX (`src/shared/ascii_vfx_renderer.mjs`):**
  - Added 5 zero-`ctx.arc()`, zero-`ctx.filter`, zero-GC renderers matching the Lina/Frost 90% standard: `drawAsciiBungeeGumTether`, `drawAsciiRoninIaijutsuSlash`, `drawAsciiBrinebeardHookChain`, `drawAsciiElementalNovaRing`, and `drawAsciiChainLightningBolt`.
  - Wired identically into Creator Studio previews (`src/forge/candidate_preview_renderer.mjs`) and live arena rendering (`src/game/arena_renderer.mjs`).
- **Engine-Wide Sprite Material Breathing & Secondary Motion (`src/game/universal_animation_controller.mjs`, `src/game/arena_renderer.mjs`):**
  - Expanded `SECONDARY_MATERIAL_PRESETS` to 15 physical material classes (`cloth_cape`, `fur_mane`, `wing_membrane`, `chain_link`, `robe_hem`, `silk_ribbon`, `feather_plume`, `hair_strand`, `leather_strap`, `armor_plate`, `stone_golem`, `crystal_shard`, `flame_aura`, `frost_rime`, `arcane_wisp`), each paired with a `breathClass` mapped into `ASCII_MATERIAL_BREATH_PROFILES`.
  - Wired `computeMaterialBreathModulation()` directly into boss and mob `.kpack` rendering in `src/game/arena_renderer.mjs` so **all** sprites breathe distinctly (fabric sways gently, metal plates lift vertically with zero horizontal cloth sway, crystals pulse luminously).
  - Expanded `BOSS_SECONDARY_MOTION_BINDINGS` to 26 bosses across the roster.
- **M7 Hybrid `.kpack` Luminous Boss Sprite Toggle (`src/game/arena_renderer.mjs`, `src/shared/three_world_scenes.mjs`):**
  - `options.hybridKpackBosses` defaults to `true` and `options.render3dEntities` defaults to `false` (opt-in via `options.render3dEntities: true` or `window.__KIZUNA_3D_ACTORS__ = true`). The 3D WebGL2 ASCII arena floor, pillars, volumetric fire braziers, lighting, and shadows remain active while authored Canvas2D `.kpack` ASCII sprites (`core_heroes`, `boss_*`, `core_insects`, `core_mobs`) and pure ASCII projectiles composite cleanly on the 38° ground plane with material breathing and contact shadows.
- **128-Glyph 8-Bank Shader Refinement (`src/shared/webgl_ascii_shader.mjs`):**
  - Sharpened `selectMaterialBank()` in both GLSL and the synced JS telemetry classifier so smooth bronze/gold/steel armor, timber, fabric/velvet, organic foliage, crystal facets, arcane/fire embers, cyan water/ice, and ashlar stone each map cleanly to their own 16-glyph material bank without collapsing into `stone_masonry` (bank 0).

## 12. M13 Cross-Bank 128-Glyph Freedom, Ruined Sanctuary Start Screen & Contrast Parity

- **Cross-Bank `renderBank` 128-Glyph Freedom (`src/shared/webgl_ascii_shader.mjs`):**
  - `ASCII_POST_FRAGMENT_SHADER` and `sampleGlyphUsageTelemetry()` now combine ~26% primary surface-bank glyphs with spatial/luminance/anisotropic `renderBank` rotation (`mod(bankRow + bankStep, 8.0)`) across all 8 banks (`16×8 = 128` strictly unique glyphs) plus tightened chiaroscuro contrast.
  - Verified live at `1440×900` (`1,153,135` cells, `1381×835`): **`127/128`** distinct atlas glyphs rendered simultaneously across the Start Screen (`stone_masonry: 123`, `water_ice: 118`, `wood_timber: 84`, `foliage_organic: 78`, `fabric_cloth: 73`, `forged_metal: 54`, `fire_arcane: 48`, `crystal_glass: 43`).
- **Dilapidated Haunted Ruined Sanctuary & Seamless Nano Banana Plates (`src/shared/three_world_scenes.mjs`):**
  - `createTitleCathedralScene3D` now binds seamless Nano Banana PBR surface textures (`getCitadelSurfaceTexture`: `/src/assets/images/weathered_masonry_tex_1798202763264.jpg`, `verdigris_roof_tex_1798202765301.jpg`, `bark_earth_tex_1798202764441.jpg`, referencing `citadel_ruin_concept_1798202764399.jpg`) inside browser-safe guards.
  - Rebuilt cathedral structure with a breached left roof exposing charred cedar rafters, beast claw gouges, broken parapets/shattered pier, hanging ivy vines, heavy courtyard-grounded sagging iron chains (`ruinSagChainMesh`), subdued rose medallion, enlarged right pine tree, and clean readable foreground flagstones.
- **Hero Chiaroscuro Baker, Pure-ASCII VFX & 8 Cultural Pillar Orders:**
  - `src/game/live_hero_ascii_baker.mjs`: Deepened shading contrast (`k = (0.14 + diff * 0.86) * ao`, shadow clamp `8`, removed additive wash floor lift), added optional `'wanderer_kasa'` headgear, and switched baking from a 14-glyph subset to the full 70+ glyph `HD_RAMP` plus directional calligraphic strokes (`║ │ ─ _ ╱ ╲`).
  - `src/shared/ascii_vfx_renderer.mjs`: Expanded all elemental glyph banks (`FIRE_*`, `ICE_*`, `LIGHTNING_*`, `VOID_*`, `HOLY_*`, `POISON_*`, `STEEL_*`) to `11–14` glyphs each with explicit `.length` modulo bounds.
  - `src/shared/architectural_block_kit.mjs` & `src/shared/universe_art_bible.mjs`: Expanded `PILLAR_ORDERS` from `6` to `8` by adding `filipino_bahay_torogan` and `african_dry_stone_chevron`, paired with Xianxia/Wuxia metallurgy & Maranao Torogan okir lore prefixes.
- **Arena Contrast Parity & Biome Foliage Purity:**
  - `src/shared/three_world_scenes.mjs`: Fixed `tr.visible = Boolean(pal.hasFoliage)` so exterior trees never leak into arid, volcanic, or cosmic combat arenas, and sharpened `ensureArenaAscii` / `renderArenaBiome3D` (`edgeThreshold: 0.14`, `depthEdgeWeight: 22.0`, `ambientFloor: 0.06`, `contrast: 0.90`, `saturation: 1.20`).

## 13. Boss Identity Lock, Synchronous Frame-1 ASCII Actors & Midway Video Disclosure

- **Strict 30-Boss Identity Mapping (`src/shared/three_world_scenes.mjs`, `src/game/arena_renderer.mjs`, `src/shared/universe_art_bible.mjs`):**
  - `resolveBossRecipeId()` maps all 30 canonical IDs (`BOSS_CATALOG_28` + `SECRET_BOSS_CATALOG`, including `thorndjinn`, `dreadnot`, `indie`, `gatekeeper`, `storm`) and strictly returns `null` for empty, numeric UID (`/^\d+$/`), or unknown keys (zero silent Lina substitution; hides `activeBossRig`).
  - `arena_renderer.mjs` passes `primaryBoss.displayName` + string `primaryBoss.bossId` cleanly, and `resolveBossVisualPackKey()` routes `gatekeeper` (`packKey: 'core_secrets'`) to `boss_sora` without altering SHA-locked packs.
  - Sync frame-1 fallback in `getHeroBitmap()` / `getMobBitmap()` / `getBossBitmap()` ensures Happi, all 30 bosses, and all 15 mobs display authored `.kpack` ASCII sprites on frame 1 over the WebGL2 3D ASCII biome background. `BOSS_RELIC_PROVENANCE_WEB` aligned (`wobble`, `brinebeard`). Verified by `tests/boss_identity_and_ascii_defaults.test.mjs`.
- **Midway of Madness Reference Video (`pipeline/KIZUNA_MIDWAY_FULL_RUN_ANALYSIS.md`):**
  - Remains honestly marked `API_KEY_REQUIRED` / `BLOCKED` for exact per-frame video timestamps (no `.git` history, no local MP4 on disk, and `GEMINI_API_KEY` unset — zero fabricated timestamps), alongside researched Dota 2 *Midway of Madness* (*Cogliacci, the Puppet King*) boss phase mechanics.

## 14. Material-Faithful Coherent ASCII, Lina/Frost Hero Parity & Cartridge GPU Optimizations

- **Coherent Material-Faithful `renderBank` Sampling (`src/shared/webgl_ascii_shader.mjs`):**
  - Eliminated random 8-bank `bankStep` modulo rotation that scrambled fire runes onto stone walls and crystal glyphs onto foliage. Every surface stays strictly inside its deterministic `selectMaterialBank()` row (plus its paired ornament bank `mod(bankRow, 8.0) + 8.0` on sharp focal details when `uAtlasRows > 8.5`).
  - Calm sky suppression (`isFarSky -> glyphCol = 0.0`) keeps twilight/sky gradients crisp without grainy glyph confetti, and `_uniformDirtyCache` inside `createWebglAsciiRenderer().render()` skips redundant WebGL uniform/exposure state mutations on steady frames.
- **Happi Pure Negative-Space Lina/Frost ASCII Parity (`src/game/kpack_streamer.mjs`, `arena_renderer.mjs`, `hero_avatar_rig.mjs`, `title_citadel_scene.mjs`):**
  - Removed `underFill: true` opaque `fillRect` cell squares and 4× `drawActorDarkRimContour` ink smudging from `core_heroes` rendering. `core_heroes` now rasterizes at crisp `dpr: 2` (`3.9×6.0` in-arena / `4.2×6.4` title citadel) with `underFill: false`, `noRim: true`, gentle dark-stroke legibility lift (`liftForegroundAsciiHex`), and world-scale compensation (`cellScaleComp = 2.6 / _cellW`) so Happi displays crisp luminous calligraphy over open negative space matching `boss_lina_reverse` and `boss_frost`.
- **Cartridge-Era Baker LUT Acceleration (`src/game/live_hero_ascii_baker.mjs`):**
  - Replaced per-cell inner-loop `Math.pow(..., 9|18|20|108)` across `108×144` baked frames with precomputed 256-entry `Float32Array` lookup tables (`_SPEC_POW9_LUT`, `_EDGE_POW18_LUT`, `_EDGE_POW20_LUT`, `_CHIARO_POW108_LUT`).

## 15. Wave 2 Combat Parity, External Socket Sidecar, Forensic Overlay & 100% Sandbox Coverage

- **Frost-Anchored 30-Boss Scale Parity (`src/shared/projection_38deg.mjs`, `src/game/arena_renderer.mjs`, `KIZUNA_CREATOR_SANDBOX.html`):**
  - Anchors all 30 bosses to Frost's visible rendered body (`BASE_BOSS_SCALE = 0.6812`, `34` visible rows → `139 px` = `1.00×`) via `BOSS_SCALE_MULTIPLIERS` and `resolveCanonicalBossScale()`, removing `en.scale` double-scaling across both boss and mob arena passes.
- **External Animated Weapon Socket Sidecar (`src/game/boss_socket_sidecar.mjs`):**
  - Calibrates weapon sockets for all 30 bosses externally without mutating any SHA-256-locked `.kpack.json` packs. Guarantees one-way world-space projection (`zeroElevationUnprojDrift: true`), fixes Ronin's legacy `0.10` Y-collapse and `dispFwd + tipFwd` double-counting across all 8 facings, and drives `drawRoninLiveSpriteSwordHitbox` in `KIZUNA_CREATOR_SANDBOX.html`.
- **Restored Melee ASCII VFX, Countdown Rings & Accessibility (`boss_director.mjs`, `telegraph_truth.mjs`, `arena_renderer.mjs`, `settings_accessibility_panel.mjs`):**
  - Restores visible ASCII slash/lunge waves (`visualOnly: true`) for all 29 previously invisible melee attacks, widens 17 spreads (`>= 0.24 rad`), keeps player ASCII projectiles visible even without 3D projectile geometry, draws outer contracting countdown rings (`1.52× → 1.00×` syncing on `activeStartFrame`) with immediate `RECOVERY` clear, and supports `reducedFlashing` (`<= 2.5 Hz` safe cadence) + 5 colorblind palettes (`off | deuteranopia | protanopia | tritanopia | high_contrast`).
- **100% Production Coverage in Sandbox & Cold Review (`sandbox_calibration_overlay.mjs`, `unified_studio_ui.mjs`, `KIZUNA_COLD_REVIEW.html`):**
  - `drawWave2ForensicOverlay` + 10-stage step-through (`WAVE2_TEN_STAGES`) mounted inside `#canvasStage` with zero footer overlap (`window.__KIZUNA_WAVE2_BRIDGE__.selectPreset()`).
  - Unified Studio expanded to **18 tabs** with `combat_coverage` (`Wave 2 Combat (100%)`) inspecting all 30 bosses × A01–A07, 10 Player Weapons × 6 Elemental Forms, 8 Drop Skills, 36 Dual-Slot Fusions, Elemental Aura Reactions, 233 Items, and Accessibility modes on live production modules.
  - `KIZUNA_COLD_REVIEW.html?tab=wave2_combat` renders 4 live comparison strips (Ronin alignment, 30-Boss Frost scale parity, widened corridors, countdown rings & colorblind swatches).

## 16. Wave 3 Directed Opening Cinematic, 23-Material Library & 233-Item Lore

- **Sunlit-to-Dread 4-Shot Opening Cinematic (`src/game/cinematics_tutorial.mjs`, `KIZUNA.html`):**
  - Exports `OPENING_SHOT_PALETTE_PROGRESSION` (`targetLuminance: 0.64 -> 0.39 -> 0.25 -> 0.20`, `5200K -> 3600K -> 2700K -> 3100K`) and `CINEMATIC_CRAFT_PRINCIPLES` (grounded in mounted D2R Cinematics `RIW5LguE49Y` & Secret of Mana PS4 `xSgi9f6nWqU`, with `D2 (2000)`, `WC3`, `SC2`, and `SoM (1993 SNES)` honestly marked `NOT_MOUNTED_ON_DISK`).
  - **Shot 1 (`sahra_missing`):** Sunlit cerulean morning sky, diagonal golden sunbeams, drifting ASCII clouds, Tang-Song curved-eave timber pavilions with hearth smoke, curved bronze-trimmed garden lantern-posts framed cleanly inside letterbox/zoom, multi-lobe gnarled orchard/blossom trees with ASCII leaves, glazed cerulean runner, hairline ozone crack, swinging brass lantern + Sahra's fluttering crimson ribbon, and live animated Happi backed by an optional crisp opaque silhouette pre-pass (`opaqueBackdropAlpha: 0.86` for bright daylight readability without altering `live_hero_ascii_baker.mjs`).
  - **Shot 2 (`happi_search`):** Seamless radial sunset-to-ozone twilight sky, continuous twilight mountain ridge gradient, warm receding village lantern, Sahra's boot-prints, and jagged 20-vertex fractured abyssal chasm with rising cyan ASCII mist.
  - **Shot 3 (`chasm_fall`):** Smooth tapered volumetric sky-cone spotlight (zero hard rectangular box), continuous limestone-to-indigo shaft wall gradient (zero horizontal seam), plunging Happi with trailing crimson scarf, vertical airflow speed lines, and rising brazier glow.
  - **Shot 4 (`citadel_gate`):** Live painterly ASCII Citadel Gate (`renderCitadelSceneCanvas`).
- **23-Material Craft Library (`src/shared/universe_art_bible.mjs`, `src/shared/ascii_material_shaders.mjs`, `src/game/universal_animation_controller.mjs`):**
  - Adds `MATERIAL_LIBRARY_23` (preserving legacy `UNIVERSE_MATERIAL_CATALOG.length === 12`) with 9 craft fields mapped to Wave 1's 15 GPU Material-ID banks (`0..14`), `MATERIAL_23_SHADER_PROFILES`, zero-allocation `sampleMaterial23AsciiCell(materialId, lum01, gradX, gradY, col, row, tick, out)`, and `MATERIAL_23_ANIMATION_BINDINGS`.
  - Live visual showcase mounted at `KIZUNA_COLD_REVIEW.html?tab=wave3_materials` across 5 contrast clusters, plus enriched 233-item lore inspection in `KIZUNA_CHARACTER_FORGE.html` (`Item Forge (233)` — `craftIdInfo` scoping fix verified with 0 console errors).
- **Universal Actor Clarity Restoration (`src/game/kpack_streamer.mjs`, `src/shared/ascii_material_shaders.mjs`, `src/game/hero_avatar_rig.mjs`, `src/game/live_hero_ascii_baker.mjs`, `KIZUNA_CREATOR_SANDBOX.html`):**
  - Flood-fill enclosed-interior hole sealing (`computeEnclosedInteriorHoleMask`) seals multi-cell hollow torso/robe cavities while keeping exterior limb/cloak/weapon gaps 100% transparent, paired with hue-harmonized obsidian-navy opaque underlay (`deriveActorOpaqueUnderlayStyle`: `#060a12` 78% + actor pigment 22%, alpha `[0.92..0.96]`).
  - `drawActorDarkRimContour` upgraded to crisp 8-direction (4 orthogonal + 4 diagonal) WeakMap-cached `#03060a` silhouette contour with zero per-frame allocations.
  - Removed `noRim: !usingLiveBaked` suppression on `.kpack` heroes (`hero_avatar_rig.mjs`) so Happi, Sev/SevF, all Avatar Forms, all 30 bosses, and all mobs share one identical readability standard.
  - Zero mutation to SHA-256-locked `.kpack.json` files.

## 17. Wave 2 of 6 — Universal Actor Opacity, Citadel 4-Tier Dark-Ink Hierarchy & Topson/D2R Readability

- **Universal Solid Actor Opacity & Ground Anchors (`kizuna_3d_skeletal_engine.mjs`, `three_world_scenes.mjs`, `kpack_streamer.mjs`, `live_hero_ascii_baker.mjs`, `hero_avatar_rig.mjs`, `KIZUNA_CREATOR_SANDBOX.html`):**
  - `makePartMesh` and `enforceSolidActorMeshOpacity` enforce `transparent: false, opacity: 1.0, depthWrite: true, depthTest: true` on all solid actor/boss/mob meshes and `THREE.DoubleSide` on open garments (cloaks/robes/wings), while skipping dedicated VFX/aura meshes.
  - `.kpack` and live-baked actors use cached runtime silhouette underlays (`alpha: 0.97`, 1-cell interior pinhole seal via `buildSilhouetteOcclusionMask` + `computeEnclosedInteriorHoleMask`) with crisp dark-ink rims, preserving exterior limb/cloak/weapon gaps without creating bounding rectangles.
  - Grounded dark oval contact shadows under heroes and dark radial cracked boss footplates across Arena and Sandbox; Sandbox VFX-OFF isolation cleanly gates socket item overlays and debug labels.
- **Citadel 4-Tier Dark-Ink Silhouette Hierarchy (`webgl_ascii_shader.mjs`, `world_scene_modular_kit.mjs`, `three_world_scenes.mjs`, `title_citadel_scene.mjs`, `ui_theme.css`):**
  - Replaced noisy bright-edge white outlines with a 4-tier dark-ink hierarchy in `ASCII_POST_FRAGMENT_SHADER` (`isPrimarySilhouette`, `isStructuralEdge`, `darkInkPrimary`, `uDebugTier` via `window.__KIZUNA_CITADEL_DEBUG_TIER__ = 1|2|3|0`), moonlit stone highlight rolloff (`sLum > 0.28`), 1-cell `nearSilhouette` AO feather (`silAo = 0.40`), deep shadow recess calm, and combat-floor `STONE` HSV saturation cap (`<= 0.36`).
  - Centered title camera (`x = 0.0`) & Happi (`x = 0.500`), widened obsidian doorway recess (`doorHalfW = 2.02`, dark `PORTAL_VOID_BACKING = 0x020610`, `PORTAL_THRESHOLD_SPILL` `0.08`), boosted Happi foreground luma (`218`) with crisp `#03060a` rim, and slimmed the Start Menu (`width: min(276px, 21.8vw, 90vw)`) so it never overlaps the Citadel focal box or top bar at `1440×900` or `1280×720`.
- **Verified Hard Gates & Proof Artifacts:**
  - `scripts/verify_visual_cold_gates.mjs --surface=all` -> **PASS (`exit 0`, V1–V5 + V6 Q1–Q7 `NO_DEFECT`)**: `V2 edgePixelShare = 6.00%`, `masonrySaltPepperMax = 0.00%`, `distinctGlyphsRendered = 98`; `V3 bleed: frost 0.05%, sev_happi 2.39%, ronin 4.14%` (`translucentInkPixels = 0`); `V4 archwayMeanLuma = 0.1066`, `contrastDelta = 0.2623`, `combat burial frost 4.16% / sev 0.93%`; `V5` zero clipping/duplicates/overlap.
  - Proof sheets inspected: `pipeline/visual_qa/wave2_citadel_4stage.png`, `pipeline/visual_qa/wave2_actor_opacity_4pass.png`, `pipeline/visual_qa/wave2_live_combat_keyframes.png` (`0` console errors). Regression suite: `tests/wave2_opacity_citadel_readability.test.mjs` (`6/6 PASS`).

## 18. Sky-Edge 2×2 Sub-Sample Bleed Guard & Clean Standalone Packaging

- **Sky/Void Contour Protection (`src/shared/webgl_ascii_shader.mjs`):**
  - `ASCII_POST_FRAGMENT_SHADER` classifies `centerDepth` and `tMatAux` (`isAuxSky`) before averaging the `2×2` sub-cell taps (`c00..c11`), snapping off-center foreground sub-samples (`a.a > 0.004 && a.r < 0.90`) inside sky cells back to `cCenter`. This eliminates the symmetric cyan-white halo outside moonlit roof/spire ink silhouettes (`roof.contourMeanLuma: 0.3105 -> 0.2033`, `brightContourShare = 0`, `silhouetteBand.contourMeanLuma = 0.2356`).
  - Non-emissive architectural highlights apply a smooth shoulder above `archLum > 0.40`, and `nearContour` calms background cells directly adjacent to both depth silhouettes and `normalCurvature > 0.65` structural creases (`bLum > 0.30`).
- **Moonlit Citadel & Portal Recess Polish (`src/shared/three_world_scenes.mjs`, `src/game/title_citadel_scene.mjs`):**
  - Darkened moonlit slate/celadon roof tiles, bronze trim, verdigris copper, and blossoms (`heroLight` `8.6 -> 5.6`), and switched rose-window `stainedGlassMats` to matte jewel panes (`roughness: 0.90`, `metalness: 0.02`, `roughnessMap = null`, `emissiveIntensity = 0.04`, `envMapIntensity = 0.18`) to stop untinted GGX glare adjacent to black iron mullions.
  - Excluded decorative floating `DUST_GLYPHS` from the central portal doorway box (`[0.42W..0.58W] × [0.41H..0.66H]`), yielding `archwayMeanLuma = 0.0590`, `archwayEdgeDensity = 1.64%`, and `contrastDelta = 0.3172` for Happi (`V4` PASS in `scripts/verify_visual_cold_gates.mjs`).
- **Clean-Room Standalone Bundle (`server.js`, `scripts/build_release.mjs`):**
  - `server.js` lazy-loads `./src/forge/studio_review_notes_sync.mjs` via `getStudioReviewNotesSyncModule()` and `scripts/build_release.mjs --standalone` copies `src/server/path_and_atomic_io.mjs`, verified end-to-end by `npm run build:standalone` (`cleanRoomOk: true`, `9/9` SHA-256 locks, `/play 200`, `/forge 403`, `/sandbox 403`).

## 19. Two-Tier Cinema Architecture & Cinematography Standards

- **Tier 2 Fullscreen Cinema / Trailer Player (`src/engine/cinema_video_player.mjs`, `assets/cinematics/cinematics_manifest.json`, `KIZUNA.html`):**
  - External lazy-loaded manifest (`ANVIL2D_CINEMATICS_MANIFEST_V1`) registers 6 canonical Tier 2 slots (`launch_trailer`, `opening_myth`, `act1_citadel_descent`, `act2_turning_point`, `act3_abyss_breach`, `finale_twins_outro`) with `videoSrc`, `videoSrcWebm`, `posterSrc`, `subtitlesTrack` (`ANVIL2D_SUBTITLES_V1` in `assets/cinematics/subtitles/*.json`), `durationSec`, `bridgeOutType` (`flash_cut | ascii_dissolve | black_fade`), `status` (`READY | PENDING_RENDER`), and `fallbackTier1SceneId`.
  - Renders above WebGL/Canvas2D in a fullscreen 2.39:1 / 16:9 theatre overlay (`#cinema-player-overlay`) with sustained BGM ducking (`audio.setCinemaBgmDuck`), crisp subtitle cue sync, hold-or-press `[Enter/Esc]` skip safety, 1–2 frame bridge-out handoff into Tier 1 or live control, graceful zero-error fallback on `PENDING_RENDER` / missing video, and Start Screen + Codex **Cinema Gallery** replay access.
- **Tier 1 4-Track Timeline Director (`src/game/cinematics_tutorial.mjs`, `src/shared/three_world_scenes.mjs`):**
  - Deterministic director (`OPENING_DIRECTOR_SCENE`, `TIER1_DIRECTOR_SCENES`, `evaluateTier1DirectorFrame`, `stepTier1Director`, `skipTier1Director`) orchestrating `cameraTrack` (ease-in/out pan, zoom, and Kojima continuous glide `handoffToLiveCam: 0 -> 1` converging directly onto Happi's 38° orthographic gameplay camera via `opts.cutsceneCam.blendToOrtho`), `actorTrack` (live equipped opaque foot-locked Happi, Sahra ribbon, and boss actors), `lightingAndVfxTrack` (sunlit-to-shadow luminance progression, warm torch pools, and charging cyan braziers with `0.45 s` anticipation), and `dialogueTrack` (terse captions + `2.39:1` letterbox slide-in/out).
  - Opening Shot 4 (`citadel_gate`) stages live equipped Happi at the Citadel threshold with charging cyan braziers and smoothly retracts the foreground archway and letterbox into live control (`p >= 0.78`, zero snap cut).
- **Master Art Department Cinematography Standard (`.github/skills/anvil2d-master-art-department/references/two_tier_cinematics_and_direction.md`):**
  - Codifies *Diablo II* (act bookends, Witness POV, backlighting, environmental contrast shock, silence before impact), *Warcraft III* (strict Tier 1 vs Tier 2 separation), and *Kojima* / *Dota 2* (seamless camera handoffs, tactile micro-details, eye-level silhouettes, zero exposition lectures), alongside the Creator Tier 2 Video Production Spec (`1920x1080` @ 24/30fps, `H.264 MP4` + `VP9 WebM`, bitrate/filesize budget, `ANVIL2D_SUBTITLES_V1` JSON format, and folder drop-in preview workflow).

## 20. Selective Contour Repair & 4-Tier Edge Classification (`src/shared/webgl_ascii_shader.mjs`)

- **Wave 0 Root-Cause Findings (A–G Capture Diagnosis):**
  - Drop 3 lowered `normalCurvature` from `0.94` to `0.48`, lowered `dSilPos` from `2.15` to `1.45`, crushed interior `bgScale` to `0.18..0.34`, cranked `tierGlyphStrength` to `0.64..0.96`, and applied a hard binary alpha cutoff (`>= 110 ? 255 : 0`) with tightened `smoothstep(0.26, 0.56, boxAvg)`.
  - Pass `E` (Structural Edge Mask) confirmed `normalCurvature > 0.48` + `inkCreaseMask` flooded the entire archway, stair treads, courtyard flagstones, rose window, and both tree canopies. Pass `D` confirmed internal alpha-tested leaf-card jumps exploded into fragmented cyan clouds across the cherry blossom and ginkgo trees.
- **Wave 1–3 Fixes (Form First, Texture Last — Preserving 128/128 Authorized Glyphs & 1,296,000 Micro-Samples):**
  - **Edge Classification & Hierarchy:** `silThresh = isVegetation ? uEdgeThreshold * 5.20 : uEdgeThreshold * 2.25` (with `isEmissiveMat` excluded and `isDistantVista < 0.55`). `isStructuralEdge` now suppresses `isVegetation`, `isEmissiveMat`, and coplanar courtyard floors (`isFlatFloor = surfNormal.y > 0.72 && dSilPos < uEdgeThreshold * 3.10`), requiring `normalCurvature > 0.90`, `isDistantVista < 0.30`, and `centerDepth < 0.52`. Pixel-level `inkSilMask` (`1.25px` step) and `inkCreaseMask` (`smoothstep(0.92, 1.18, pxNormCurv) * 0.36`) match this gating. JS parity helper `evaluateCellGlyphSelection()` synced to `2.25 / 0.90` with vegetation edge suppression.
  - **Harmonized Tonal Pairing & Atmospheric Distance Calm:** Restored sculptural cell `bgScale` (`0.54..0.76`) vs `fgScale` (`0.84..1.16`) with emissive (`0.52..0.70 / 1.14..1.40`) and vegetation (`0.54..0.74 / 0.92..1.22`) profiles, softened dark navy silhouette ink (`0.44` architecture, `0.22` vegetation), calmed `tierGlyphStrength` (`0.32..0.60` interior), blended `58%` cell-averaged / `42%` per-pixel color, and applied `distToneCalm` (`0.38` distant `STONE` hills) to eliminate radiator-stripe banding.
  - **Atlas Anti-Aliasing:** Replaced binary threshold in `createAsciiGlyphAtlas()` with a smooth gentle contrast curve (`raw <= 20 ? 0 : pow((raw - 20) / 235, 0.84) * 255`) and restored `smoothstep(0.14, 0.72, boxAvg)` in `sampleGlyphMask()`.
- **Diagnostic `uDebugTier` Modes (Read-Only, Zero Renderer Duplication):**
  - `0` Final 4-tier ASCII, `1` Clay Silhouettes, `2` Clay Silhouettes + Structural, `3` Quiet Shadows, `4` Material ID / Depth, `5` View-Space Normals (`tMatAux`), `6` Silhouette Mask, `7` Structural Edge Mask, `8` No Outline Pass (pure primary material glyphs), `9` Silhouettes Only, `10` Silhouettes + Structural Composite.
