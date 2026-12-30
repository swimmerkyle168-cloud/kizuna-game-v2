# Functional Architecture, Settlement Ecology & Cinematic Geography

> **Canonical Reference for `.github/skills/anvil2d-master-art-department/SKILL.md`**
> Consolidates KIZUNA's verified world lore, hydrology, functional architecture, settlement resource logic, historical layering, `ECO-E2..E5` flora/fauna placement rules, Tier 1–2 cinematic geography, and `ART-0` source-to-composite forensic rules.
> **Zero-Invention Law:** Derived strictly from `docs/KIZUNA_WORLD_ART_BIBLE.md`, `docs/KIZUNA_ECOSYSTEM_BIBLE.md`, `src/shared/ecosystem_placement_rules.mjs`, `pipeline/approved_boss_baselines.json`, and `references/citadel_architectural_craft_and_biomes.md`.

---

## 1. Functional Architecture, Settlement Resource Logic & Circulation

Every KIZUNA biome is a **working settlement or civic infrastructure** built around gravity, water, climate, and guild maintenance—never decorative random fantasy rooms:

| Region / Biome | Civic Function & Settlement Resource Logic | Hydrology & Micro-Climate | Primary Circulation & Sightlines | Structural Pillars & Material Stratigraphy |
|---|---|---|---|---|
| **`stage_0_surface`** *(Dawn-Lantern Village)* | Living alpine orchard commune & threshold watch: timber houses, grain stores, spring basins fed by mountain snowmelt. | Rain catchment + sweet spring basins; `light 0.75–1.00`; `10–22°C`. | Open sunken-road avenue lined by ginkgo/sakura framing the karst sinkhole lip & timber eaves. | `wuxia_pavilion_post` mortised wood over dry-stone honey-limestone footings (`limestone`, `wood`, `ceramic`). |
| **`obsidian_courtyard`** *(W1–7 Outer Keep)* | Fortified descent gatehouse controlling access below the sinkhole; twin rainwater/aqueduct runoff cisterns & watch-braziers. | Oculus shaft drip (`light 0.35–0.70`) feeding central mirror basin; outer arches damp & cool (`8–14°C`, `<0.15` light). | Axial obsidian bridge crossing shallow mirror water directly onto raised threshold dais -> flanking stepped ramp tunnels (`depth 2.15`). | `gothic_compound_pier` fluted basalt columns + battered granite foundations + carved `8-petal` Five-Sign Rose Window. |
| **`amber_catacombs`** *(W8–13 Sealed Granary & Vaults)* | Subterranean dry-stone ossuary, sealed granary spires, and royal apiary vaults fed by mountain root-fissure sap. | Dry stagnant air (`20–35%` RH), trace fissure sap drips, high ventilation shafts (`12–17°C`). | Radial hexagonal resin corridors & terraced pantry ledges kept navigable by detritivores (`fungi_waxcap_saprophyte`, scarabs). | `inca_corbelled_monolith` dry-coursed chevron granite (`granite`, `bronze`, `gold`); **`hasFoliage: false`**. |
| **`sunken_foundry`** *(W14–20 Hydraulic Forge)* | Subterranean metallurgy hall powered by geothermal slag furnaces, brine-quench sluices, and water-driven bellows. | Molten core (`>60°C`, sterile) vs cooled brine-quench drains (`25–45°C`, steam `65–80%`). | Orthogonal iron-plate catwalks elevated cleanly over recessed sluice grates and banquet annex rooms. | `scifi_conduit_pylon` riveted wrought iron, cast bronze gear trains, basalt forge aprons (`iron`, `bronze`, `copper`). |
| **`briar_abyss`** *(W21–27 Drowned Harbor & Aqueduct)* | Ruptured karst aqueduct & submerged **Sunken Quay** mooring lock reclaimed by roots from the ravine canopy above. | Hyper-humid (`85–98%`), brackish flooded quay & cistern shafts (`light 0.20–0.55`). | Tide-worn timber causeways curving around broken quay pilings and moss-clasped root piers (`>=120px` clear dodge lanes). | `xianxia_dougong_column` timber brackets + drowned quay piles + Prasat root-clasped basalt (`wood`, `stone`, `water`). |
| **`astral_sanctum`** *(W28–31 Summit Observatory)* | High-altitude horological observatory & twin mirror lock sealing Sahra beyond the gate (`W28–W31`). | Arid cryo-frost (`10–20%` vapor, `-18..2°C`); trace rime melt near bronze sconces. | Symmetrical concentric armillary rings centered on the Twin Mirror axis (`>=140px` dodge corridor). | Midnight mirror marble + engraved astrolabe brass (`marble`, `gold`, `crystal`, `arcane`). |

### Circulation & Spatial Separation Rules
- **Human/Combat Flow (`>= 96–140px` clearance):** Walkable combat floors stay low-contrast (`delta <= 14%`, `HSV sat <= 0.36`). Architecture, ruins, stairs, and planted margins frame the lane edge without swallowing dash sightlines.
- **No Unbroken CAD Geometry:** Break straight ruler steps, curbs, and mirrored wings (`70/30` asymmetry) via beveled nosings (`0x1e2430`), settled blocks, drainage channels, and crevice splats grounded at `Box3.min.y === 0`.

---

## 2. Historical Development & 5 Weathering Strata (`ECOLOGICAL_WORLD_HISTORY_LAYERS`)

Architecture visually records KIZUNA's chronological eras in order:
1. **`hist_old_stone_lichen_staining`** — Founding accord masonry (`>50 yrs`) marked by water-runoff patina beneath keystones, plinths, and clamp bolts.
2. **Guild & Horological Retrofit** — Riveted bronze conduits, blast-furnace sluices, and brass astrolabe rings grafted onto older carved basalt.
3. **`hist_cracked_masonry_colonization`** — Dawn-Bell seismic fractures splitting floors/lintels, trapping silt and linear moss/fungi seams.
4. **`hist_overgrown_abandoned_gardens` & `hist_wet_passage_seepage`** — Ruptured Briar aqueduct seepage (`>=0.65` moisture) creating calcite rings and cascading rim vegetation inside lit zones.
5. **`hist_magical_site_adaptation`** — Localized trace anomalies (`flora_moonblossom` along celadon seams, `fungi_spore_lantern` on drowned quay timber, `fungi_astral_mycorrhiza` in warm bronze joints).

---

## 3. Flora/Fauna Ecology & Deterministic Habitat Rules (`ECO-E2..E5`)

Source of truth: `src/shared/ecosystem_placement_rules.mjs` (`1.1.0-eco-e5`). Zero random scattering anywhere:
- **6-Class Disjoint Taxonomy:** `NATURAL` (19) | `MAGICALLY_ALTERED` (4) | `SUPERNATURAL` (4) | `ARTIFICIAL` (2) | `ANCIENT_TECH` (1) | `HYBRID` (2). Proposals stay `PROPOSAL` until `CREATOR_APPROVED`.
- **Hard Habitat & Photosynthesis Gates:** Every placement must pass `evaluatePlantPlacement(speciesId, site)` across 11 constraints (`BIOME_ID`, `HABITAT_ID`, `MOISTURE`, `LIGHT`, `TEMPERATURE`, `SLOPE`, `ELEVATION`, `MATERIAL` bank `0..14`, `WATER_DISTANCE`, `STRUCTURE_DISTANCE`, `MAGICAL_INFLUENCE`). Any `photosynthetic: true` flora is rejected if `light < 0.08` (`deep_dark_vault_shadows` @ `light 0.02` allows decomposers only).
- **10 Citadel Cavern Zones (`CITADEL_CAVERN_ZONES`):** `oculus_skylight_rim` (`0.82` -> rim pine/cypress/ivy/swifts), `oculus_drip_apron` (`0.46` -> moss/ferns/polypores), `mirror_pool_basin` (`0.42` -> edge springtails/shrimp; zero surface lilypads obscuring reflection), `sunken_cistern_water` (`y=-0.26`), `colonnade_ambulatory`, `apse_cliff_alcove`, `west_east_stair_tunnels`, `broken_ruin_bastions`, `portal_monolith_plinth` (clean threshold), `deep_dark_vault_shadows` (fungi only).
- **Zero-GC Ambient Fauna (`FAUNA_STATE`):** 7 non-combat species step purely via numeric states (`RESTING=0 .. TERRITORIAL=5`) with zero pathfinding allocations or combat hitboxes.

---

## 4. Lore Placement & Cinematic Geography

- **Canonical Sign & Relic Anchors:** Every Wave-tier relic (`5 Signs`: `Echo` Isoka W4, `Gate` Scarab W10, `Petal` Gargantua W16, `Quill` Librarian W20, `Ribbon` Sugarplum W25; `3 Summoning Stones` -> `Hollow Warden` W27; `8-petal` Rose Window Five-Sign spectrum) sits inside its historically matched architectural wing. `Storm Sovereign` (`stormpeak_tbd`) remains `HELD / EXCEL_SLOT_TBD` (`maxPerRun: 0`); hero name is **`Happi`**; `SevF` display name stays `PENDING_CREATOR_NAMING_DECISION`.
- **Unbroken Cinematic Geography (`Tier 1 -> Live Gameplay`):**
  1. **Beat 1 (`Sunlit Morning Orchard`, `0.64` luma, `5200K`):** Dawn-Lantern Village above the karst ridge (`flora_sakura`, `flora_ginkgo`, Sahra's crimson ribbon).
  2. **Beat 2 (`Twilight Rift`, `0.39`, `3600K`):** Ridge breach past fractured windbreak pines (`flora_cypress`, `flora_pine`) where the sinkhole opens.
  3. **Beat 3 (`Chasm Descent`, `0.25`, `2700K`):** Vertical plunge past stratified limestone, bronze aqueduct conduits, and `flora_oculus_ivy` hanging from the rim (`never blocking sky silhouette`).
  4. **Beat 4 (`Citadel Gate Arrival`, `0.20`, `3100K`):** Smooth `cutsceneCam.blendToOrtho` Kojima handoff onto Happi's `38°` live stance on the Obsidian Courtyard causeway facing the Five-Sign Gate—zero black blink or camera snap.

---

## 5. Source-Art Forensics & Protected Benchmark Bounds (`ART-0` Verified)

- **9-Stage Forensic Trace Rule:** Always audit character/scene regressions across `CONCEPT -> SOURCE -> MATERIAL -> RIG -> ANIMATION -> ASCII BAKE -> KPACK -> GPU RENDER -> COMPOSITE`. Never leave Title/Arena actors composited on top of WebGL2 with off-grid `fillText`, smooth vector gradient shadows, or stackable `'screen'` Canvas2D glow hacks.
- **Lina / Frost / Ronin Benchmark Policy (`pipeline/approved_boss_baselines.json`):**
  - `ronin`, `brinebeard`, `frost`, `lina_reverse`, `vespa`, `moonhowl` `.kpack.json` packs are protected **sprite-only benchmarks** (`HERO_TARGET_FROST_RATIO = 0.72` against Frost's `139px` visible body).
  - Do **NOT** extrapolate sprite-pack locks to block upgrades on non-locked projectiles, item spells, arena biomes, shaders, or non-locked bosses.
  - **Known Forensic Remediation Target (`ART-0`):** `boss_frost.kpack.json` was baked at `108×60` (`85–95 px/m`) instead of `128×74` / `232×144` (`scripts/rebake_all_38deg_kpacks.mjs`); track under approved visual-parity fixes without unapproved mutation.
