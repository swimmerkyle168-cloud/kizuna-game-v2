# KIZUNA / Anvil2D — Modular Environment Art Production & Character Fidelity Program

> **Creator Sovereignty & Reuse Mandate:** **STOP generating entire Citadels as single uneditable AI screenshots.** Use Nano Banana strictly to explore **individual architectural components and tileable materials** (`models/custom/candidates/` as `UNREVIEWED`), then assemble editable, physically constructed 3D modules inside our **existing Anvil2D Creator Forge** (`unified_layered_forge.mjs`, `KIZUNA_CHARACTER_FORGE.html`, `lore_factory_ingest.mjs`). **Zero new engines, zero new Forges, zero new Video Lab UIs, zero live game source mutations prior to Gate G14 Creator Approval.**

---

## 1. Existing Anvil2D Environment Pipeline Audit (12 Capabilities)

| Capability | Existing Workspace Module(s) | Current Maturity & Verified Gap | Reuse Strategy (Do NOT Rebuild!) |
|---|---|---|---|
| **1. Modular Geometry** | `src/shared/kizuna_modular_part_kit.mjs`, `src/shared/three_world_scenes.mjs` | Procedural Three.js primitives (`createUpwardLatheGeo`, `createCurvedPanelGeo`, `createExtrudedGeo`) work well for characters/bosses, but arenas still repeat cloned simple columns and `'[#]'` 2D text stubs (`terrain_arena_system.mjs:1388,1557,1572`). | Extend `kizuna_modular_part_kit.mjs` / `three_world_scenes.mjs` with a generic Anvil2D `MODULAR_ENV_KIT_REGISTRY` (reusable across KIZUNA and future games). |
| **2. Component Assembly** | `src/forge/unified_layered_forge.mjs` (10 modes incl. `environment` & `material`, undo/redo, layers) | `environment` mode exists in schema (`UNIFIED_FORGE_MODES[4]`) with `offset`/`rotation` kitbash controls, but lacks architectural snap-socket definitions (`BASE_PLINTH`, `CAPITAL_LOAD`, `ARCH_SPRING`, `BRAZIER_MOUNT`). | Add generic modular snap-sockets to existing `unified_layered_forge.mjs` `environment` mode. |
| **3. Materials** | `FORGE_14_MATERIALS`, `src/game/lighting_shadow_engine.mjs` (`MATERIAL_RESPONSE_PROFILES`), `src/shared/kizuna_craft_library.mjs` | Strong ACES PBR bounds (`maxMetalness <= 0.45`, `minRoughness >= 0.28`) and 14 Forge materials, but Pass 2 collapses them into 14 shared glyphs. | Bind all 10 architectural materials (Stone, Bronze, Iron, Copper, Wood, Ceramic, Glass, Crystal, Fabric, Vegetation) to distinct roughness/normal/ASCII Bank `0–3` recipes. |
| **4. Textures** | `src/shared/three_world_scenes.mjs` (256×256 procedural PBR), `src/server/nano_banana_service.mjs` | Supports custom diffuse upload → auto Sobel normal/roughness/AO (`deriveSobelNormalAndRoughnessRgba`) + 1-click rollback. | Stage single-material Nano Banana studies (`flagstone`, `carved_basalt`, `verdigris_bronze`, `moss_root`) into `models/custom/candidates/`. |
| **5. UV Mapping** | `scripts/tools/lore_factory_ingest.mjs`, Three.js geometry builders | Bevel/lathe/plane exporters write valid `POSITION`, `NORMAL`, `UV`, `COLOR_0` buffers. | Preserve world-scale UV density (`1 tile = 1.0 m`) on every modular environment piece to prevent stretched stone courses. |
| **6. GLB Import** | `src/shared/glb_ascii_loader.mjs`, `src/server/glb_asset_store.mjs` | Validated `< 18 MB`, magic-byte checked (`glTF`), ground-anchored (`Box3.min.y === 0`), category `models/glb/props/`. | Route all approved modular architectural components into `models/glb/props/` cleanly. |
| **7. Transforms** | `unified_layered_forge.mjs`, Three.js `Object3D` | Supports translation, rotation, scale (`offset`, `rotation`). | Add deterministic grid/plinth snapping (`0.25 m` / `15°` increments) + controlled organic asymmetry jitter (`±2°`). |
| **8. Parenting** | `kizuna_3d_skeletal_engine.mjs`, Three.js `Group` hierarchy | Full parent-child transform hierarchy exists. | Parent modular sub-parts structurally: `Foundation → Column Base → Shaft → Capital → Arch Springing` so editing a plinth moves its load cleanly. |
| **9. Scene Hierarchies** | `src/shared/three_world_scenes.mjs` | Supports foreground/midground/background Three.js groups + `InstancedMesh` potential. | Enforce explicit `FOREGROUND_SILHOUETTE`, `PLAYABLE_FLOOR_CALM`, `PERIMETER_ARCHITECTURE`, and `BACKGROUND_HAZE` scene groups. |
| **10. Lighting** | `src/game/lighting_shadow_engine.mjs`, `src/shared/three_world_scenes.mjs` | Weak-GPU-safe `STATIC / STATIONARY / MOVABLE` tiers, 2.5D light probe grid, irregular fire flicker; currently locked to nocturnal fog/moon across all 5 biomes. | Unlock Stage 0–4 lighting rigs (`SUN` daylight → `FIRE` brazier + cool sky-shaft → `RUNE` abyss) and ban floating embers without physical light fixtures. |
| **11. Asset Export** | `.krecipe.json`, `.kmap.json`, `.glb`, `.kpack.json` | Lossless provenance logging and SHA-256 verification operational. | Export reusable `.kmap.json` / `.krecipe.json` modular environment assemblies without hardcoding Citadel logic in Anvil2D core. |
| **12. ASCII Conversion** | `src/shared/webgl_ascii_shader.mjs` (Pass 2 `1,152,000` cells), `src/shared/ascii_rasterizer_128.mjs` | O(1) fullscreen post-processor works at `7.68 ms` avg; limited by 14-glyph strip + `greenExcess` choke + `#030408` shadow crush. | Upgrade to 48-glyph 4-bank calligraphic atlas + chromatic shadow floor (`FL-ART-02`) preserving `1,152,000` cells @ 60 FPS. |

---

## 2. Historical Architecture Logic — Citadel vs. Cathedral in KIZUNA
- **Why Distinction Matters:** A **Citadel** is a commanding fortified stronghold built for defense (battered stone foundations, heavy curtain walls, bastion piers, iron portcullis gates, defensive battlements, drainage channels). A **Cathedral** is a soaring sacred sanctuary engineered to direct light and awe upward (ribbed groin vaults, clustered columns, pointed arches, flying buttresses, pierced stone tracery, carved sculptural capitals).
- **KIZUNA Architectural Logic (Coherent Lore Fusion):** KIZUNA's Citadel was originally built as an **ancient fortified sanctuary-observatory**—combining **fortress foundations and polygonal basalt bastion masonry** (Inca *Coricancha* / Great Zimbabwe dry-stone) at ground level, **sacred cathedral vault ribs, carved *dougong*-inspired bracket eaves, and tall lancet light shafts** rising overhead, and **horological brass-and-crystal mystical mechanisms** inlaid into portals and plinths. Every single ornament serves a physical load, drainage, lighting, or lore purpose—zero random floating spikes!

---

## 3. Hierarchical Decomposition — Citadel Entrance (`obsidian_courtyard`)
```text
CITADEL_ENTRANCE (Stage 2: Ancient Citadel Wonder — Warm Brazier + Cool Sky-Shaft)
├── 01_FOUNDATIONS       : Bedrock footing, battered retaining plinth, beveled hazard curb, drainage channel
├── 02_GATE_STRUCTURE    : Recessed jambs, iron-banded bronze leaves, portcullis groove, worn threshold slab
├── 03_SUPPORT_COLUMNS   : Primary load-bearing pier, carved decorative shaft, damaged/iron-cramped column, ancient-conduit column
├── 04_ARCHES_VAULTS     : Keystoned radial voussoir arch, Gothic vault rib springer, Tang-Song timber/stone corbel eave
├── 05_STAIRS_ACCESS     : Beveled stepped risers, worn central landing, carved stone balustrade railing
├── 06_BRAZIERS_LIGHTS   : Forged bronze tripod brazier, wall iron sconce, sunlit/sky-shaft clerestory lancet, crystal emitter
├── 07_SCULPTURES        : Guardian weathered stele, carved chevron frieze band, cracked heraldic relief plaque
├── 08_MASONRY_PAVING    : Jittered polygonal flagstones, dry-stone chevron wall course, mortar seams, recessed Oath Circle
├── 09_METAL_FITTINGS    : Riveted bronze reinforcement bands, iron repair staple cramps, forged chains, hinges
├── 10_PORTAL_MECHANISM  : Horological brass astrolabe threshold ring, carved obsidian conduit socket, rune seal
├── 11_VEGETATION        : Wind-swept perimeter moss/grass tufts, clasping Ta Prohm root cluster, creeping stone ivy
├── 12_WATER_WEATHERING  : Rain-streaked parapet stains, damp base moss band, shimmering rainwater puddle
├── 13_ANCIENT_TECH      : Recessed bronze energy waveguide, carved gear-drum housing (non-neon mystical sci-fi)
└── 14_ENV_PROPS         : Tattered heraldic banner (spring cloth), fallen carved cornice chunk, iron lantern post
```

---

## 4. First Calibration Slice — Seven Editable Modular Components (14-Field Spec Each)

> **Calibration Rule:** Do NOT rebuild the entire Citadel yet. Build, assemble, render, and video-test this **7-component Citadel Entrance Slice** first. Every piece must be independently editable in Forge, grounded (`min.y === 0`), and visually superior to current Wave 1 (`01_live_wave1_normal.png`).

### Component 1: `ENV_CIT_COL_01` — Primary Load-Bearing Citadel Column
- **ASSET_ID:** `env_citadel_column_primary_01`
- **NAME:** Fluted Basalt & Bronze-Banded Load-Bearing Column
- **FUNCTION:** Transfers overhead arch & eave vault thrust down into the courtyard plinth while acting as a tall foreground `38°` depth silhouette.
- **LORE_ORIGIN:** Outer Obsidian Courtyard sanctuary colonnade (High-Gothic shaft + Tang-Song corbel capital + bronze cramp bands).
- **MATERIALS:** Carved weathered basalt (`stone`, roughness `0.86`, metalness `0.05`) + riveted oxidized bronze collars (`bronze`, roughness `0.38`, metalness `0.42`).
- **DIMENSIONS:** `1.10 m × 1.10 m` stepped base plinth; `4.40 m` total height (visible `~2.8×` Happi height for true monumental player scale).
- **GEOMETRY:** 3 distinct parented sub-meshes: octagonal battered base plinth (`min.y === 0`), 8-fluted chamfered shaft with slight organic entasis taper, and tiered corbelled capital block.
- **CONSTRUCTION:** Stacked ashlar drums pinned vertically and braced mid-shaft by two riveted bronze clamping bands preventing seismic splitting.
- **CONNECTION_POINTS:** `SOCK_BASE_GROUND (0, 0, 0)`, `SOCK_COLLAR_MID (0, 1.9, 0)`, `SOCK_CAPITAL_LOAD (0, 4.4, 0)` (snaps directly to `ENV_CIT_ARCH_01`).
- **SURFACE_DETAILS:** Chiseled horizontal drum joints, chipped lower flute corners, recessed vertical shadow flutes, hammered bronze rivet heads.
- **ORNAMENTATION:** Subtle Great Zimbabwe-inspired carved chevron band tucked directly under the capital lip (asymmetric wear on windward side).
- **WEATHERING:** Dark damp moss band along lower `15%` plinth, rainwater streak lines below capital, verdigris pooled strictly around bronze rivet recesses.
- **LIGHTING_RESPONSE:** Matte cool-slate shadow faces (`#121b2c`), warm amber key catch along chamfered flute ridges, crisp warm metallic glint on bronze collar bevels.
- **ASCII_ART_RECIPE:** Bank 0 chiseled stone stipple/hatch (`:` `-` `=` `#`) on shaft; Bank 2 sharp metallic facets (`/ \ < > *`) on bronze collars; Bank 1 organic moss strokes (`,` `;` `'`) at plinth base.

### Component 2: `ENV_CIT_ARCH_01` — Keystoned Courtyard Entry Arch
- **ASSET_ID:** `env_citadel_arch_keystone_01`
- **NAME:** Radial Voussoir & Proud-Keystone Citadel Arch
- **FUNCTION:** Spans between two `ENV_CIT_COL_01` capitals, framing the player's entrance sightline and motivating overhead shadow depth.
- **LORE_ORIGIN:** Citadel ceremonial archway uniting Gothic pointed compression geometry with Inca-precision beveled stone blocks.
- **MATERIALS:** Dressed grey-slate limestone (`stone`, roughness `0.84`) + forged iron tie-rod & repair cramps (`iron`, roughness `0.42`, metalness `0.44`).
- **DIMENSIONS:** `4.20 m` clear span, `1.65 m` arch rise, `0.95 m` soffit thickness.
- **GEOMETRY:** 11 distinct beveled wedge voussoirs + oversized proud central keystone + recessed inner intrados bevel + iron tie-rod span.
- **CONSTRUCTION:** True radial compression arch resting cleanly on `SOCK_CAPITAL_LOAD` springings, stabilized against outward thrust by a bolted wrought-iron tension bar.
- **CONNECTION_POINTS:** `SOCK_SPRING_L (-2.1, 0, 0)`, `SOCK_SPRING_R (+2.1, 0, 0)`, `SOCK_KEYSTONE_CENTER (0, 1.65, 0)`.
- **SURFACE_DETAILS:** Distinct mortar/dry-stone bevel seams between every voussoir, recessed chisel tool marks, iron staple clamp bridging one hairline fracture.
- **ORNAMENTATION:** Asymmetric weathered inscription marks (Basquiat-inspired layered stratigraphy—original KIZUNA glyph strata, no real-world letters) carved into the proud keystone.
- **WEATHERING:** Darker soot/moisture shadow inside the arch intrados; sunlit/sky-shaft erosion polishing upper outer extrados edges.
- **LIGHTING_RESPONSE:** Strong dark soffit shadow contrasting bright upper rim catchlight—instantly communicating `38°` overhead thickness.
- **ASCII_ART_RECIPE:** Bank 0 directional contour strokes (`/` `-` `\`) following radial arch curve; deep chromatic indigo shadow cells (`#121b2c`) underneath.

### Component 3: `ENV_CIT_STAIR_01` — Beveled Stone Stair Section & Balustrade
- **ASSET_ID:** `env_citadel_stair_flight_01`
- **NAME:** Worn Flagstone Ceremonial Stair & Low Parapet Cheek-Walls
- **FUNCTION:** Bridges elevation tiers smoothly along `FLOOR_SQUASH = sin(38°)` while showing centuries of human footsteps.
- **LORE_ORIGIN:** Courtyard descent stairs from the surface fall threshold into the Citadel outer court.
- **MATERIALS:** Honed slate-ochre flagstones (`stone`, roughness `0.78` on worn center, `0.90` at dusty edges).
- **DIMENSIONS:** `3.60 m` width, `5` steps (`0.22 m` rise × `0.42 m` tread each), flanked by `0.55 m` stepped cheek-walls.
- **GEOMETRY:** Five individual beveled treads with proud overhanging nosing lips + asymmetric cracked corner stone + stepped flanking cheek-walls.
- **CONSTRUCTION:** Solid mortared stone blocks resting on packed rubble foundation plinth (`min.y === 0`).
- **CONNECTION_POINTS:** `SOCK_STAIR_BOTTOM (0, 0, 0)`, `SOCK_STAIR_TOP (0, 1.10, -2.10)`, `SOCK_CHEEK_L / R`.
- **SURFACE_DETAILS:** Subtle concave wear trough down the center of each tread; horizontal shadow undercut beneath every nosing lip.
- **ORNAMENTATION:** Carved geometric scroll end-caps on cheek-wall plinths.
- **WEATHERING:** Warm dusty ochre/moss gathered tightly inside step riser corners where feet never tread; brighter honed sheen along center step edges.
- **LIGHTING_RESPONSE:** Crisp rhythmic bright horizontal rim catchlights along each step nosing alternating with cool recessed riser shadows.
- **ASCII_ART_RECIPE:** Bank 0 quiet low-contrast treads (`·` `.` `-` `=`) paired with crisp `_` / `=` nosing highlights (`local contrast delta <= 14%` on walkable surface).

### Component 4: `ENV_CIT_BRAZ_01` — Forged Bronze Tripod Brazier (Motivated Firelight)
- **ASSET_ID:** `env_citadel_brazier_bronze_01`
- **NAME:** Hammered Bronze & Basalt-Plinth Sanctuary Brazier
- **FUNCTION:** Primary **motivated `STATIONARY` fire light source** warming surrounding stone piers and anchoring warm-vs-cool Citadel Wonder lighting.
- **LORE_ORIGIN:** Ritual watch-fire hearth forged by Citadel metallurgists.
- **MATERIALS:** Cast hammered bronze bowl (`bronze`, roughness `0.36`, metalness `0.44`), blackened wrought-iron tripod legs (`iron`, roughness `0.50`), glowing ember ash bed (`flame`), stone pedestal base (`stone`).
- **DIMENSIONS:** `0.85 m` wide × `1.35 m` tall (flame crown rises to `1.85 m`).
- **GEOMETRY:** Stepped basalt pad (`min.y === 0`) + three curved wrought-iron clawed legs riveted to a fluted shallow bronze bowl + heaped charcoal bed + Pass-1 `PROCEDURAL_FIRE_FRAGMENT_SHADER` volumetric tongues.
- **CONSTRUCTION:** Tripod legs strap around the bowl rim with forged bronze rivets and cross-brace ring; bowl never floats off its legs.
- **CONNECTION_POINTS:** `SOCK_BASE_GROUND (0, 0, 0)`, `SOCK_FIRE_EMITTER (0, 1.32, 0)` (drives `createLightSource({ lightType: 'FIRE', flickerProfile: 'irregular_ember' })`).
- **SURFACE_DETAILS:** Hammer-dimpled bowl exterior, riveted band, charred ash crust, rising buoyant ember sparks (never floating without fire!).
- **ORNAMENTATION:** Pierced lotus-chevron air-draft cutouts around the bronze bowl rim letting glowing coals peek through.
- **WEATHERING:** Soot blackening along upper inner lip, heat-straw/violet patina around mid-bowl, ash dust settling on base stone.
- **LIGHTING_RESPONSE:** Emits irregular warm amber light (`#ff9c42`, radius `340 px`, `CONTACT_ONLY` shadow) catching warm highlights on nearby columns while leaving far shadows cool sapphire (`#121b2c`).
- **ASCII_ART_RECIPE:** Bank 2 specular metallic facets on bronze rim (`< > *`) + Bank 3 buoyant rising fire/smoke glyphs (`~ * ✦ ▓`) on volumetric flames.

### Component 5: `ENV_CIT_SCULP_01` — Weathered Carved Relief Stele
- **ASSET_ID:** `env_citadel_stele_relief_01`
- **NAME:** Fractured Basalt Guardian Relief Stele
- **FUNCTION:** Peripheral environmental storytelling and asymmetric focal punctuation outside the central combat lane.
- **LORE_ORIGIN:** Ancient commemorative marker depicting KIZUNA's original twin-star/horizon cosmology (100% original KIZUNA motifs—zero appropriated sacred symbols).
- **MATERIALS:** Carved fine-grained basalt (`stone`, roughness `0.80`) + recessed tarnished gold-leaf inlay remnants (`gold`, roughness `0.34`, metalness `0.42`).
- **DIMENSIONS:** `0.90 m` wide × `0.42 m` deep × `2.20 m` tall.
- **GEOMETRY:** Tapered beveled stone monolith with chipped upper-right crown fracture, stepped footing (`min.y === 0`), and recessed relief border framing raised stylized geometric relief planes.
- **CONSTRUCTION:** Mortised into a recessed base plinth socket with weathered stone wedges.
- **CONNECTION_POINTS:** `SOCK_BASE_GROUND (0, 0, 0)`, `SOCK_MOSS_ATTACH (0, 0.35, 0.2)`.
- **SURFACE_DETAILS:** Polished smooth raised relief ridges contrasting deeply undercut matte chisel channels (inspired by *Whakairo* / Benin relief value contrast—original KIZUNA shapes only).
- **ORNAMENTATION:** Original KIZUNA intertwined ring-and-horizon crest with faint remaining specks of tarnished gold leaf inside sheltered grooves.
- **WEATHERING:** Diagonal fracture near top corner, lichen/moss creeping up lower left face, wind-smoothed western bevel.
- **LIGHTING_RESPONSE:** Raking `38°` key light throws crisp directional micro-shadows across the recessed relief planes so carving reads cleanly in grayscale.
- **ASCII_ART_RECIPE:** Bank 0 dense/sparse relief contrast (`#` `:` `.`) with selective Bank 2 gold glint characters (`◈` `*`) strictly inside sheltered inlay crevices.

### Component 6: `ENV_CIT_NAT_01` — Living Wind-Swept Moss, Root & Wildflower Cluster
- **ASSET_ID:** `env_citadel_flora_root_moss_01`
- **NAME:** Clasping Stone-Root, Moss Cushion & Sun-Tipped Wildflower Tuft
- **FUNCTION:** Injects living organic vitality and natural wind movement into stone joints so the Citadel feels ancient and alive rather than sterile.
- **LORE_ORIGIN:** Surface life spilling down into the sunlit-to-twilight Citadel entrance (`Ta Prohm` clasping roots + Joan Mitchell sunlit green chords).
- **MATERIALS:** Damp emerald-olive moss (`vegetation`, roughness `0.90`, metalness `0.0`), fibrous weathered tree root (`wood`, roughness `0.88`), warm ochre-coral blossom accents.
- **DIMENSIONS:** `1.40 m` organic spreading cluster hugging plinth corners (`0.05–0.65 m` height).
- **GEOMETRY:** Tapered sinuous root tendrils wrapping physically over plinth bevels + layered multi-angle grass/fern blade cards driven by `sampleWindField2D` (`w.vx, w.vy` — NEVER `NaN`).
- **CONSTRUCTION:** Roots emerge visibly from stone mortar seams and anchor tightly around masonry corners rather than floating on flat slabs.
- **CONNECTION_POINTS:** `SOCK_CORNER_WRAP (0, 0, 0)` (snaps onto `ENV_CIT_COL_01` plinths or `ENV_CIT_STAIR_01` cheek-walls).
- **SURFACE_DETAILS:** Fibrous bark ridges on roots, warm sunlit yellow-green tips grading down to cool botanical slate-teal shadows (`#1b353b`).
- **ORNAMENTATION:** Occasional small warm coral/ochre surface blossoms connecting emotionally back to Stage 0's living world.
- **WEATHERING:** Darker damp moisture stain on the stone immediately beneath the moss mat.
- **LIGHTING_RESPONSE:** Un-attenuated emerald foliage greens (`greenExcess` removed!) with subtle subsurface sunlit warmth at leaf tips.
- **ASCII_ART_RECIPE:** Bank 1 organic calligraphic foliage strokes (`,` `;` `'` `"` `/` `\` `~`) waving smoothly with wind velocity.

### Component 7: `ENV_CIT_PORT_01` — Horological Rune Portal Threshold
- **ASSET_ID:** `env_citadel_portal_astrolabe_01`
- **NAME:** Inlaid Brass Astrolabe & Carved Obsidian Portal Threshold
- **FUNCTION:** Establishes KIZUNA's **medieval-meets-mystical-sci-fi** architectural signature and serves as an unmistakable stage-transition focal landmark beneath `ENV_CIT_ARCH_01`.
- **LORE_ORIGIN:** Ancient Citadel transit mechanism engineered like a monumental horological clockwork observatory rather than generic neon sci-fi.
- **MATERIALS:** Honed dark obsidian bezel ring (`obsidian`, roughness `0.45`), engraved horological brass vernier rings (`bronze`/`gold`, roughness `0.32`, metalness `0.44`), recessed sapphire-cyan crystal waveguide (`crystal`, emissive motivated `RUNE` light).
- **DIMENSIONS:** `2.40 m` diameter recessed floor threshold ring (`38°` ellipse via `FLOOR_SQUASH`) + two flanking `1.20 m` bronze conduit pylons.
- **GEOMETRY:** Concentric countersunk beveled stone kerb (`min.y === 0`), rotating notched brass gear-ring with visible mounting lugs, and sunken crystal waveguide groove.
- **CONSTRUCTION:** Brass vernier ring seats cleanly inside a carved basalt rabbet channel pinned by 6 bronze anchor bolts; flanking pylons bolt directly into the kerb.
- **CONNECTION_POINTS:** `SOCK_FLOOR_CENTER (0, 0, 0)`, `SOCK_RUNE_LIGHT (0, 0.25, 0)` (drives `createLightSource({ lightType: 'RUNE', flickerProfile: 'harmonic_rune' })`).
- **SURFACE_DETAILS:** Engraved vernier tick marks, bolted inspection plates, fine oil-darkened bearing grooves, hairline crystal refraction lines.
- **ORNAMENTATION:** Original KIZUNA concentric star-dial increments (Alex Janvier ribbon precision + watchmaker dial craft).
- **WEATHERING:** Scuffed footsteps across the front stone sill, tarnished bronze recesses contrasting bright rotating gear teeth.
- **LIGHTING_RESPONSE:** Emits cool sapphire-cyan upward bounce (`#38bdf8`) contrasting sharply with `ENV_CIT_BRAZ_01`'s warm amber firelight (`#ff9c42`)—creating instant Stage 2 Citadel Wonder!
- **ASCII_ART_RECIPE:** Bank 2 sharp brass gear ticks (`< > = x *`) framing Bank 3 crisp luminous rune waves (`· ~ ✦ ✧ ◉`).

---

## 5. Flash-Lite Atomic Modular Environment Worklist (13 Required Fields Each)

> **Reusable Anvil2D Rule:** All tasks below register components into a data-driven `MODULAR_ENV_KIT_REGISTRY` (usable by any future Anvil2D game, never hardcoding Citadel meshes inside core renderer loops). **Execution requires Creator G14 sign-off.**

### `FL-ENV-01` — Generic Anvil2D Modular Environment Kit Registry & Forge Snap-Sockets
- **TASK_ID:** `FL-ENV-01`
- **ASSET_ID:** `anvil2d_modular_env_registry`
- **EXACT_FILES:** `src/shared/kizuna_modular_part_kit.mjs`, `src/forge/unified_layered_forge.mjs`
- **EXACT_FUNCTIONS:** `registerModularEnvComponent`, `snapEnvComponentToSocket`, `createLayeredForgeDocument` (`mode: 'environment'`)
- **DEPENDENCIES:** Creator G14 sign-off on `CR-ENV-01`.
- **REFERENCE_IMAGES:** `.github/skills/anvil2d-master-art-department/references/modular_environment_art.md`, `models/custom/candidates/` (component studies)
- **CONSTRUCTION_REQUIREMENTS:** Game-agnostic schema supporting `ASSET_ID`, `parentSocket`, `childSockets`, `materials`, `lightEmitter`, `asciiBankHint`, and strict `Box3.min.y === 0` normalization.
- **IMPLEMENTATION_STEPS:**
  1. Add `MODULAR_ENV_KIT_REGISTRY` and `attachModularEnvPart(parentGroup, partSpec, socketName)` to `kizuna_modular_part_kit.mjs` without altering existing character/boss exports.
  2. Extend `unified_layered_forge.mjs` `environment` mode to list registered architectural components, snap via sockets, toggle asymmetric weathering overrides, and serialize lossless `.kmap.json`/`.krecipe.json` assemblies.
- **EXPECTED_RENDER:** Existing Forge `Environment` mode displays selectable, snap-parented modular pieces with live 38° preview and undo/redo.
- **TEST_COMMAND:** `npm run lint && node scripts/verify_38deg_projection_unity.mjs`
- **VISUAL_ACCEPTANCE:** Snap-assembled Column + Arch locks seamlessly with zero floating gaps at `38°` pitch.
- **PERFORMANCE_ACCEPTANCE:** Zero per-frame allocations; supports `THREE.InstancedMesh` batching for repeated columns/flagstones; `<= 16.67 ms` @ 60 FPS.
- **ROLLBACK:** Revert additions in `kizuna_modular_part_kit.mjs` and `unified_layered_forge.mjs`.

### `FL-ENV-02` — Nano Banana Single-Component Concept & Material Candidate Studies (7 Slice Pieces)
- **TASK_ID:** `FL-ENV-02`
- **ASSET_ID:** `env_citadel_slice_candidates_01..07`
- **EXACT_FILES:** `src/forge/nano_banana_client.mjs`, `models/custom/candidates/` (non-destructive vault only)
- **EXACT_FUNCTIONS:** `requestNanoBananaCandidate`, `stageUnreviewedCandidate`
- **DEPENDENCIES:** `FL-ENV-01`, Creator G14 sign-off.
- **REFERENCE_IMAGES:** Global architectural craft (`references/global_art_history.md`), D2R Entries `#20–#21` (`references/github_video_findings.md`)
- **CONSTRUCTION_REQUIREMENTS:** Generate **isolated single-component orthographic reference sheets & tileable material swatches** (never full flattened Citadel rooms!) for `ENV_CIT_COL_01` through `ENV_CIT_PORT_01`, tagged `UNREVIEWED` with SHA-256 provenance.
- **IMPLEMENTATION_STEPS:**
  1. Add single-component prompt preset templates (`COMPONENT_ORTHO_STUDY`, `TILEABLE_PBR_SWATCH`) in `nano_banana_client.mjs` enforcing isolated subject, neutral lighting, transparent/clean background, and zero whole-room generation.
  2. Generate candidate material swatches (weathered basalt, verdigris bronze, polygonal flagstone, mossy root) into `models/custom/candidates/` for Creator inspection in Cold Review.
- **EXPECTED_RENDER:** Crisp isolated architectural component & material reference sheets ready for Sobel normal/roughness derivation and Forge modeling.
- **TEST_COMMAND:** `npm run lint`
- **VISUAL_ACCEPTANCE:** Each candidate isolates ONE physical component/material with clear joinery and weathering; zero flattened full-room images.
- **PERFORMANCE_ACCEPTANCE:** Dev-only authoring tool; zero runtime production bundle footprint (`NODE_ENV=production` stays `403`).
- **ROLLBACK:** Remove unpromoted candidates from `models/custom/candidates/` via 1-click rollback.

### `FL-ENV-03` — Build & Assemble 7-Component Citadel Entrance Calibration Slice (`ENV_CIT_COL_01` .. `ENV_CIT_PORT_01`)
- **TASK_ID:** `FL-ENV-03`
- **ASSET_ID:** `env_citadel_entrance_calibration_slice_v1`
- **EXACT_FILES:** `src/shared/three_world_scenes.mjs`, `src/game/terrain_arena_system.mjs`, `src/game/lighting_shadow_engine.mjs`
- **EXACT_FUNCTIONS:** `buildModularCitadelSlice`, `renderArenaBiome3D`, `createLightSource`
- **DEPENDENCIES:** `FL-ENV-01`, `FL-ART-01` (`w.vx` wind fix), `FL-ART-02` (48-glyph atlas), `FL-ART-03` (Stage 0–4 lighting), `FL-ART-04` (`[#]` purge).
- **REFERENCE_IMAGES:** Approved candidates from `FL-ENV-02`, `01_live_wave1_normal.png` (Before baseline)
- **CONSTRUCTION_REQUIREMENTS:** Implement all 7 editable components from Section 4 (`ENV_CIT_COL_01`, `ENV_CIT_ARCH_01`, `ENV_CIT_STAIR_01`, `ENV_CIT_BRAZ_01`, `ENV_CIT_SCULP_01`, `ENV_CIT_NAT_01`, `ENV_CIT_PORT_01`) with real parented sub-meshes, motivated `FIRE` + `RUNE` lights, `FLOOR_SQUASH = sin(38°)`, and Happi standing beside the column at true `1:2.8` architectural scale.
- **IMPLEMENTATION_STEPS:**
  1. Author parametric beveled 3D builders (or ingested `.glb` modules via `lore_factory_ingest.mjs`) for all 7 components with distinct PBR maps (`metalness <= 0.45`, `roughness >= 0.28`) and `min.y === 0`.
  2. Assemble the 7 pieces asymmetrically into one Citadel Entrance calibration scene with Foreground Silhouette, Calm Walkable Flagstone (`<= 14%` delta), Midground Arch/Stairs/Brazier/Portal, and Background Sapphire Haze.
  3. Bind `ENV_CIT_BRAZ_01` to `STATIONARY` `FIRE` (`irregular_ember`) and `ENV_CIT_PORT_01` to `STATIONARY` `RUNE` (`harmonic_rune`); verify Happi stands clearly scaled beside the column/stairs.
- **EXPECTED_RENDER:** A breathtaking, handcrafted, organic Citadel Entrance slice in `1,152,000`-cell painterly ASCII showing stone, hammered bronze, glowing embers, horological brass, and swaying moss simultaneously—unmistakably superior to `01_live_wave1_normal.png`.
- **TEST_COMMAND:** `npm run lint && node scripts/verify_38deg_projection_unity.mjs`
- **VISUAL_ACCEPTANCE:** Side-by-side Cold Review (`FINAL_ASCII` / `LIT_3D_PBR` / `NORMALS_AND_DEPTH`) + `30–60s` live gameplay video verifying parallax, flickering firelight, swaying moss, player scale, and zero `'[#]'`/grid artifacts.
- **PERFORMANCE_ACCEPTANCE:** Sustained `60 FPS` (`p95 <= 16.67 ms`) at `1,152,000` ASCII cells on integrated/software-bounded WebGL via instancing and cached textures.
- **ROLLBACK:** Toggle calibration slice flag off in `three_world_scenes.mjs` to restore prior courtyard layout cleanly.

---

## 6. Character & World Fidelity Completion Program (Addressing Cold-Test Feedback)

> **Diagnosis from Friend Cold Test ("skeletons with no skin / skating / RuneScape OSR / no breathing / rigid capes"):** Anvil2D already has strong simulation math, 22 animation states, IK math, and `1,152,000`-cell rendering—what's missing is the **end-to-end artistic skin, muscles, foot-locked locomotion, and multi-point secondary motion connecting those systems**. Do **NOT** overhaul all 30 bosses at once; prove the complete 10-phase pipeline on **Happi first**, then **Ronin** (preserving SHA-256 locked `.kpack.json`), then scale!

| Phase | Target (`Happi` First → Then `Ronin / Moonhowl`) | Concrete Production Requirement | Linked Task(s) |
|---:|---|---|---|
| **1. Model** | Sculpted Anatomy & Garment Thickness | Connected believable proportions, layered tunic/leather/pauldrons, scarf/cloak collar clasp, zero stick-figure gaps. | `FL-ART-05`, Character Forge |
| **2. Rig & Skin** | Proper Pivots & Rigid Armour Separation | Clean socket hierarchy (`WEAPON_SOCKET_R`, `CROWN_APEX`, `CHEST_CORE`, `GROUND_ANCHOR`); rigid plates rotate without rubbery stretch. | `FL-ART-05` |
| **3. Locomotion** | **World-Space Foot-Plant Lock (Zero Skating)** | Accumulate `strideDist += hypot(dx, dy)`; planted foot holds world position during stance across Walk, Run, Sudden Stop, 90° Turn, Dash, and Moving Attack. | `FL-ART-05` |
| **4. Idle** | Grounded Ribcage Breathing & Weight Shift | Feet welded to `min.y === 0`; `+1.5 px` upper-ribcage/clavicle rise + `4.5 s` asymmetric pelvic weight shift. | `FL-ART-05` |
| **5. Secondary Motion** | **Multi-Point Coupled Cloth / Hair / Weapon Chains** | Upgrade beyond single spring displacement to **3–4 connected ribbon control points** (shoulder anchor → mid → weighted hem) with delayed wave propagation, damping, body collision clamp, and material stiffness (`silk` vs `leather` vs `haori` vs `fur`). | `FL-ART-05`, `FL-ART-06` |
| **6. Combat Weight** | 3-Beat Anticipation, Contact, Hitstop & Recovery | Visible body loading (`25–35%`), snappy smear release (`2–4f`), `2–3f` visual hitstop + directional knockback, follow-through recovery. | `FL-ART-05`, `FL-ART-06` |
| **7. Materials** | Distinct Surface Light Response | Metal, leather, wool, silk, skin, fur, stone, and crystal obey separate roughness/specular/patina curves. | `FL-ART-02`, `FL-ART-08` |
| **8. Painterly ASCII** | 48-Glyph 4-Bank Finishing (`1,152,000` Cells) | Happi and environments match or exceed the visual craft of your best locked boss sprites with zero black-crush or glyph boil. | `FL-ART-02`, `FL-ART-03` |
| **9. Video Cold Test** | Mandatory `30–60s` Production Gameplay Recording | Record 5s Idle, 5s Walk, 5s Run, 90° Turns, Sudden Stops, Dash, and Boss Combat + consecutive-frame foot-lock proof (`G13`). | Gate `G13` |
| **10. Forge Parity** | Sandbox === Production Export | Identical visual fidelity, sockets, scale, and secondary motion across Character Forge, Creator Sandbox, Cold Review, and Live Game (`G14`). | Gate `G14` |
