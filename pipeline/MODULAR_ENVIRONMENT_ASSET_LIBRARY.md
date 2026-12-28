# Modular Environment Asset Library — Editable Component Catalog for KIZUNA

> **Scope:** Unified component-level inventory across **Stage 0 Surface Meadow** and all **5 canonical KIZUNA biomes** (`obsidian_courtyard`, `amber_catacombs`, `sunken_foundry`, `briar_abyss`, `astral_sanctum`), strictly enforcing the creator directive: **STOP generating complete uneditable environments; design, review, and assemble individual modular components using Anvil2D's existing `kizuna_modular_part_kit.mjs`, `unified_layered_forge.mjs`, and `three_world_scenes.mjs` pipeline.**  
> **Cross-Reference:** Full 14-field engineering specs for the **7-Component Citadel Entrance Vertical Slice** live in `pipeline/KIZUNA_MODULAR_ENVIRONMENT_PRODUCTION.md`. Repair worklist items live in `pipeline/FLASH_LITE_ART_REPAIR_WORKLIST.md` (`FL-ENV-01..03`).

---

## 1. Existing Anvil2D Modular Pipeline Integration (Zero Competing Systems)

| Existing Module | Responsibility in Component Workflow | Reuse Mandate |
|---|---|---|
| `src/forge/kizuna_modular_part_kit.mjs` | Authoritative part definitions, socket coordinates, scale anchors, and snap connections | Register every new environment component ID here—never create a parallel part registry |
| `src/forge/unified_layered_forge.mjs` | Component layering, material assignment, preview turntable, and `.kpack` / `.kmap` serialization | Review every component individually here before scene assembly (Two-Review Rule #1) |
| `src/engine/three_world_scenes.mjs` | 3D scene hierarchy, transforms, parent-child assembly, camera `38°` projection lock | Assemble biomes strictly from approved modular components—never paint flat static backdrops |
| `src/engine/lighting_shadow_engine.mjs` | Directional key light, colored biome shadows, dynamic point braziers/spells | Verify cast shadows and floor light response across assembled components |
| `src/engine/webgl_ascii_shader.mjs` & `src/engine/ascii_rasterizer_128.mjs` | `1,152,000`-cell painterly ASCII rasterization per material class | Validate crisp material differentiation (`Stone` vs `Bronze` vs `Wood` vs `Vegetation`) in live ASCII |

---

## 2. Canonical Component Catalog — Stage 0 & Five Citadel Biomes

### 2.0 Stage 0 — Surface Meadow & Threshold Ruins *(Beat 1–2: Sahra Missing → Happi Searches → The Fall)*
*Art Direction Anchor: Studio Ghibli sunlit gouache + Joan Mitchell high-chroma meadow + Inca/Edo dry-stone & lashed timber.*

| ASSET_ID | Component Name | Structural Purpose | Primary Materials | Connection Points | Weathering & Lighting Note |
|---|---|---|---|---|---|
| `MEAD_STONE_PLINTH_01` | Ancient Moss-Capped Shrine Plinth | Elevated dry-stone bedrock marker framing Sahra's trail | Weathered granite, velvet emerald moss | `base_ground`, `top_stele_socket` | Cool violet shadow side; warm sunlit ochre moss crest |
| `MEAD_TIMBER_BRIDGE_01` | Lashed Cedar Footbridge | Spans meadow brook; guides player north toward rift | Hewn cedar planks, hemp rope lashings, basalt abutments | `abutment_north`, `abutment_south` | Worn center footboards; damp darkened wood near water |
| `MEAD_WAYMARKER_LANTERN_01` | Carved Field Stone Lantern | Ambient landmark & sightline breadcrumb | Dressed sandstone, forged iron cap | `base_ground`, `flame_emitter` | Warm amber inner core; cool slate shadow drop |
| `MEAD_CLIFF_RIFT_01` | Fractured Sinkhole Rim Segment | Modular curved cliff edge framing the Fall into the Citadel | Stratified basalt, dangling grass roots, loose scree | `rim_left`, `rim_right`, `abyss_drop` | High-contrast backlit mist rising from below |
| `MEAD_FLORA_CLUSTER_01` | Layered Meadow Grass & Wildflower Tuft | Wind-reactive natural cover (replaces broken `NaN` grass) | Multi-tone grass blades, golden/terracotta wildflowers | `root_pivot` | Wind bend driven by valid velocity vector (fixes `FL-ENV-03`) |

---

### 2.1 Biome 1 — Obsidian Courtyard (`obsidian_courtyard`) *(Beat 4: Citadel Arrival & Primary Arena)*
*Art Direction Anchor: Citadel of Aleppo / Krak des Chevaliers + Byzantine banded masonry + Ralph McQuarrie backlit gate staging.*  
*(Directly extends the 7-Component Citadel Entrance Vertical Slice in `pipeline/KIZUNA_MODULAR_ENVIRONMENT_PRODUCTION.md`.)*

| ASSET_ID | Component Name | Structural Purpose | Primary Materials | Connection Points | Slice Link / Status |
|---|---|---|---|---|---|
| `CIT_FOUND_PLINTH_01` | Battered Basalt Foundation Block | Load-bearing footing + drainage scupper edge | Dark basalt ashlar, lime mortar, base moss | `wall_top`, `left_joint`, `right_joint` | **7-Component Slice #1** |
| `CIT_COL_FLUTED_01` | Banded Obsidian Load-Bearing Column | Transfers arch/entablature weight to plinth | Dressed obsidian-basalt, hammered bronze collar rings | `base_plinth`, `capital_arch` | **7-Component Slice #2** |
| `CIT_ARCH_POINTED_01` | Keystoned Portal Arch & Voussoirs | Spans entry/colonnade opening with iron tie-rod | Dressed voussoir stone, forged iron tie-bar, engraved keystone | `left_capital`, `right_capital`, `crown_lintel` | **7-Component Slice #3** |
| `CIT_GATE_BRONZE_01` | Ribbed Cast-Bronze Double Gate | Defensible threshold with hinge pintles & horological lock | Patinated cast bronze, riveted iron straps, recessed seal | `hinge_left`, `hinge_right`, `lock_center` | **7-Component Slice #4** |
| `CIT_STAIR_WORN_01` | Worn Ceremonial Approach Flight | Transitions terrace elevations with center foot-wear | Chiseled granite treads, low drainage curbs | `bottom_landing`, `top_landing`, `balustrade_LR` | **7-Component Slice #5** |
| `CIT_BRAZIER_TRIPOD_01` | Pierced Bronze Horological Brazier | Primary warm combat light source & landmark rhythm | Cast bronze bowl, forged iron tripod, ash/ember bed | `base_floor`, `flame_emitter_top` | **7-Component Slice #6** |
| `CIT_PAVING_RADIAL_01` | Radial Arena Flagstone Sector | Calm combat ground stage + subtle range cues (fixes `[#]` brackets) | Dressed slate/basalt slabs, recessed rainwater channels | `tile_N/S/E/W` seamless snap | **7-Component Slice #7 (`FL-ENV-02`)** |
| `CIT_BANNER_DRAPED_01` | Woven Kizuna Emblem Wall Standard | Vertical scale cue + wind direction indicator | Dyed linen/wool strip-weave, iron wall bracket | `wall_mount_bracket`, `cloth_spring_chain` | Secondary motion spring-ready |

---

### 2.2 Biome 2 — Amber Catacombs (`amber_catacombs`)
*Art Direction Anchor: Ibrahim El-Salahi ochre relief + Islamic *muqarnas* corbels + Andean recessed niches.*

| ASSET_ID | Component Name | Structural Purpose | Primary Materials | Connection Points | Weathering & Lighting Note |
|---|---|---|---|---|---|
| `AMB_NICHE_WALL_01` | Stepped Reliquary Wall Bay | Load-bearing vault wall with recessed funerary shelves | Warm sandstone, mineral amber resin veins, incised stone | `bay_left`, `bay_right`, `vault_spring` | Warm honey rim bounce; deep umber recess |
| `AMB_CORBEL_VAULT_01` | Tiered *Muqarnas*-Inspired Corbel Arch | Steps overhead weight inward across narrow catacomb spans | Carved limestone blocks, thin gold-ochre mineral inlay | `wall_spring_L/R`, `keystone_top` | Faceted light catches flickering torchlight cleanly |
| `AMB_LANTERN_GRATE_01` | Pierced Brass Wall Sconce | Casts geometric patterned light across catacomb floors | Hammered brass, aged amber glass lens | `wall_socket`, `light_projector` | Projects crisp warm shadow lattice on floor |
| `AMB_SARCOPHAGUS_01` | Stepped Stone Guardian Bier | Arena cover/landmark with readable collision footprint | Chiseled sandstone, bronze corner clamps | `base_floor` | Dusty top bevel; crisp 38° shadow footprint |
| `AMB_RESIN_CONDUIT_01` | Crystallized Amber Floor Channel | Carries fossilized resin/oil drainage across catacomb paths | Carved stone trough, translucent amber resin crust | `channel_in`, `channel_out` | Specular warm highlight line guiding eye forward |

---

### 2.3 Biome 3 — Sunken Foundry (`sunken_foundry`)
*Art Direction Anchor: Fontenay Abbey hydraulic forge + Syd Mead industrial plausibility + Chris Foss hazard-enamel colour coding + Song blast-furnace craft.*

| ASSET_ID | Component Name | Structural Purpose | Primary Materials | Connection Points | Weathering & Lighting Note |
|---|---|---|---|---|---|
| `FND_GIRD_BRIDGE_01` | Riveted Iron-and-Basalt Slag Span | Walkable combat bridge over molten/steam trenches | Riveted cast iron truss, basalt deck plates, chipped ochre stripe | `abutment_A`, `abutment_B`, `railing_LR` | High-contrast deck edge so chasm drop reads 100% clearly |
| `FND_CRUCIBLE_VAT_01` | Tilting Bronze Smelting Crucible | Environmental landmark & warm molten key-light hub | Cast iron frame, slag-crusted clay lining, molten ore core | `base_pier`, `gear_chain_top`, `glow_core` | Blazing amber-orange upward bounce onto surrounding iron |
| `FND_WATERWHEEL_01` | Hydraulic Trip-Hammer Wheel Assembly | Animated mechanical background power source | Timber paddles, forged iron hub, stone millrace wall | `axle_wall_mount`, `steam_vent` | Slow weighty rotation with wet specular drips |
| `FND_STEAM_PIPE_01` | Flanged Copper-and-Iron Conduit Elbow | Modular industrial pipe network routing pressure/heat | Bolted cast-iron flanges, verdigris copper pipe, pressure valve | `flange_in`, `flange_out`, `vent_nozzle` | Rust streaks under bolts; periodic rhythmic steam puff |
| `FND_ANVIL_STATION_01` | Forged Master Anvil & Quench Trough | Mid-arena prop & diegetic Forge craft anchor | Hardened steel face, ironstone block base, dark water trough | `base_floor` | Polished bright top horn contrasting soot-darkened base |

---

### 2.4 Biome 4 — Briar Abyss (`briar_abyss`)
*Art Direction Anchor: Wifredo Lam nocturnal vertical lattices + Khmer Angkor root-split sandstone + H. R. Giger selective ribbed carapace vaulting.*

| ASSET_ID | Component Name | Structural Purpose | Primary Materials | Connection Points | Weathering & Lighting Note |
|---|---|---|---|---|---|
| `BRI_ROOT_PILLAR_01` | Root-Strangled Temple Column | Ancient broken pier structurally bound by giant thorny roots | Cracked moss sandstone, gnarled dark ironwood bark | `base_floor`, `canopy_branch` | Moonlit jade edge rim; deep indigo core shadow |
| `BRI_THORN_ARCH_01` | Ribbed Organic-Stone Spanning Arch | Frames abyssal passages with silhouette threat | Weathered basalt ribs intertwined with dark briar coils | `pier_L`, `pier_R` | Crisp silhouette separation against pale abyssal mist |
| `BRI_STEPPED_BASIN_01` | Sunken Khmer-Style Reservoir Step | Flooded arena perimeter stepping into dark reflective water | Moss-slick sandstone blocks, shallow mirror water plane | `step_N/S/E/W` | Crisp inverted specular reflection of combat spells |
| `BRI_SPORE_LANTERN_01` | Bioluminescent Hanging Seed Pod | Cool jade-teal ambient contrast against warm hero fire | Translucent fibrous husk, luminous pale-jade spore core | `branch_hook`, `sway_spring` | Gentle damped pendulum sway; soft cool floor pool |

---

### 2.5 Biome 5 — Astral Sanctum (`astral_sanctum`)
*Art Direction Anchor: Moebius luminous vast monoliths + Hilma af Klint sacred geometry + Byzantine pendentive domes + Zao Wou-Ki atmospheric skies.*

| ASSET_ID | Component Name | Structural Purpose | Primary Materials | Connection Points | Weathering & Lighting Note |
|---|---|---|---|---|---|
| `AST_ASTROLABE_RING_01` | Concentric Horological Brass Ring | Suspended celestial mechanism framing boss sky-dome | Engraved brushed brass, inlaid obsidian degree marks, crystal pivots | `gimbal_axis_A`, `gimbal_axis_B` | Slow counter-rotating rings casting moving shadows |
| `AST_MONOLITH_PIER_01` | Split Quartz-Inlaid Basalt Obelisk | Vertical architectural landmark anchoring arena perimeter | Faceted dark basalt, inlaid clear-violet refractive quartz | `base_plinth`, `crystal_crown` | Backlit translucent edge glow (Chu Teh-Chun crystal light) |
| `AST_FLOOR_DIAL_01` | Inlaid Celestial Observatory Floor | High-craft boss stage signaling concentric combat zones | Honed slate slabs, flush inlaid brass circles & cardinal ticks | `center_origin`, `outer_ring_snap` | Low-noise surface value; subtle specular brass glints |
| `AST_PORTAL_FRAME_01` | Keystoned Astral Aperture Arch | Narrative climax gateway combining stonework + horological lens | Carved pale marble-basalt, interlocking brass shutters | `base_terrace`, `aperture_core` | Deep dark *Bindu* focal center (S. H. Raza) ringed in gold |

---

## 3. Component Production Lifecycle (Mandatory Zero-Shortcut Flow)
1. **Individual Design Sheet:** Every component gets an isolated orthographic + 3/4 reference (Nano Banana candidate or clean 3D blockout) showing **base footing, joinery, silhouette, and material bands**—never embedded inside an uneditable landscape image.
2. **Isolated Craftsmanship Review (Two-Review Rule #1):** Inspect the component alone on a neutral turntable in both high-res and `1,152,000`-cell ASCII mode. Reject if construction logic, seams, or material distinction fail.
3. **Biome Assembly & World Integration Review (Two-Review Rule #2):** Snap approved components together in `three_world_scenes.mjs` under the `38°` camera; inspect floor readability, lighting unity, cast shadows, and combat sightlines via `visual-qa-verification` multi-keyframe capture before queuing for Creator Gate G14.
