# Citadel Architectural Craft & Biome Material Logic

> **Authority Role:** **HOW** architectural references translate into modular, physically grounded Anvil2D environments for the **Citadel** and KIZUNA's **5 canonical biomes**. Builds directly on `civilization_sociology_philosophy_biome_logic.md` and `modular_environment_art.md`.  
> **Anti-Slop Law:** Never assemble rooms from flat boxes, uniform `4×4` bricks, or literal `'[#]'` stubs. Every module is ground-anchored (`Box3.min.y === 0`), obeys `FLOOR_SQUASH = sin(38°)`, and separates structural architecture from combat-lane floor contrast (`<= 14%` delta).

---

## 1. Ten Architectural Masters Scoped to the Citadel (Columns, Arches, Stairs, Portal)

| Architect / Reference | Core Craft Principle (Verified) | Do-Not-Copy / Scope | Direct Citadel Application |
|---|---|---|---|
| **Antoni Gaudí** | Catenary gravity-true arches, organic tapering piers, sculptural stone transition | Avoid copying Sagrada Família literal facades/spires | **Arches & Vaults:** Ribbed catenary voussoir curvature redirecting load naturally into clustered piers. |
| **Peter Zumthor** | Mass, shadow quietude, thermal stone honesty, narrow shaft light entering dark chambers | No literal Therme Vals pool copying | **Sanctum Portal & Stairs:** Deeply recessed monolithic jambs (`PORTAL_FRAG` dark interior), quiet unnoisy masonry letting one warm shaft dramatize entry. |
| **Diébédo Francis Kéré** | Thermal/climate-responsive courtyards, perforated canopy daylighting, local honest craft | Do not copy literal school/pavilion plans | **Citadel Courtyard Perimeter:** Stepped perforated stone screens & breathable eaves casting clean rhythmic dappled light bands. |
| **Leandro Locsin** | Poetic cantilevered massing floating lightly over recessed water/shadow plinths | No literal CCP/palace silhouette cloning | **Upper Balconies & Plinths:** Broad overhanging stone cantilevers set over dark recessed shadow undercuts (`min.y === 0`). |
| **Francisco Mañosa** | Vernacular timber-and-stone eaves, warm tropical-dusk shelter, natural weave/lattice craft | Avoid modern resort motifs | **Stage 0 Village & Timber Eaves:** Sweeping warm timber roofs, mortised joinery, lantern-lit porches bridging into ancient stone. |
| **Francesco Borromini** | Dynamic concave/convex stone geometry, undulating light-catching pilasters | No Baroque gilded cherub clutter | **Columns & Piers:** Fluted concave-ribbed pier shafts catching crisp directional moonlight & brazier rims without noisy wall faces. |
| **Augustus Pugin** | Structural honesty — every buttress, rib, and iron tie expresses a real load path | No Victorian decorative excess | **Flying Buttresses & Doors:** Iron strap hinges, portcullis slots, carved keystones visibly carrying lateral thrust. |
| **Herzog & de Meuron** | Stratified tactile skins, filtered perforation, raw material juxtaposition | Avoid contemporary glass-stadium clichés | **Traceried Windows & Grates:** Pierced stone/bronze lattice screens moderating moonlight into crisp layered ASCII shadow patterns. |
| **Tadao Ando** | Razor-clean monolithic planes, silence, sculpted diagonal daylight blades | No sterile bare poured-concrete minimalism | **Portal Approach & Stairways:** Calm dark stair risers (`0x1e2430`) framing a single sharp diagonal beam of moonlight offset cleanly from Happi's doorway. |
| **Kengo Kuma** | Rhythmic interlocking wooden slats (*dougong* / *kigumi*), soft porosity, nature-structure blend | Avoid modern mall timber-fin styling | **Pavilion Posts & Bridges:** Layered interlocking timber brackets (`xianxia_dougong_column`) uniting timber warmth with mossy basalt footings. |

### Citadel Focal-Element Rules (P0 Verified Framing)
- **Columns:** Base plinth + fluted/octagonal shaft + carved capital; zero sky-floating chains or ungrounded stubs.
- **Arches & Portal:** Deep obsidian archway framing Happi (`u=0.586, v=0.631` menu view), dark recessed portal interior (`0.002, 0.004, 0.010`), clean `1-cell` roof bevel edge without white circuit-board static.
- **Stairs:** Individual beveled risers (`0x1e2430`) + proud nosing lips + calm flanked balustrades reading step-by-step in `38°` projection.
- **Menu/Camera Composition:** Offset camera (`camOffsetX = -2.60`) when Start Menu is open so the left UI never slices the Citadel's focal wing; suppress `menuDimWidth` when `Hide UI` is toggled ON.

---

## 2. Genre Internal-Consistency Law (Wuxia · Xianxia · Mystical Sci-Fi)
- **Wuxia (Physical Gravity & Craft):** Heavy mortised timber, forged steel blades, weathered limestone steps, cloth banners reacting to wind — everything obeys real weight and wear.
- **Xianxia (Verticality & Cosmic Resonance):** Elevated stone terraces, *dougong* eaves, floating-illusion inlays supported by real recessed plinths or faint harmonic energy lines, backlit crystal resonators.
- **Mystical Sci-Fi (Horological Precision):** Concentric brass astrolabe rings, carved basalt gears, waveguide stone cradles, oil-darkened axle bearings (`sunken_foundry`, `astral_sanctum`) — **never** glossy white plastic sci-fi panels.

---

## 3. Five Canonical Biomes — Ecology, Architecture & Material Purity

*(Extends `civilization_sociology_philosophy_biome_logic.md` and `BIOME_MATERIAL_PURITY_RULES` in `src/shared/architectural_block_kit.mjs`.)*

| Biome | Stage / Floor Luma | Primary Pillar Order | Civilization & Purpose | Allowed Dominant Materials | Hard Material Purity Bans | Key Landmark |
|---|---|---|---|---|---|---|
| **Stage 0 Surface Village** *(Opening Beat)* | `0.30–0.46` sunlit (`5200K`) | `wuxia_pavilion_post` | Warm agrarian-artisan commune (Sahra & Happi's lived home) | `wood`, `limestone`, `fabric`, `ceramic`, living flora | No obsidian abyss crush, no glowing sci-fi conduits | Sunlit lantern square, timber eaves, well & market stalls |
| **1. `obsidian_courtyard`** *(Ancient Citadel)* | `0.18–0.30` brazier + moon | `gothic_compound_pier` | Fortified threshold watch-keep regulating descent into the ruin | `stone`, `granite`, `iron`, `bronze`, `fabric`, `fire` | No lush meadow grass carpeting flat combat slabs | Wide obsidian archway, stepped stair, twin brazier axis |
| **2. `amber_catacombs`** *(Arid Crypts)* | `0.18–0.28` ochre torch | `inca_corbelled_monolith` | Sealed ancestral ossuary & solar record vault | `limestone`, `marble`, `bronze`, `gold`, `bone`, `ceramic` | **`hasFoliage: false`** — zero living grass/moss/vines in arid crypts | Stepped solar archive obelisks & recessed urn niches |
| **3. `briar_abyss`** *(Overgrown Sanctum)* | `0.16–0.26` dappled jade | `xianxia_dougong_column` | Reclaimed botanical temple where root networks preserve memory | `stone`, `wood`, `ceramic`, living flora/roots, `water` | Zero unweathered chrome/sterile modern steel | Root-clasped temple gate, mossy cistern, hanging lanterns |
| **4. `sunken_foundry`** *(Industrial Forge)* | `0.15–0.25` slag amber | `scifi_conduit_pylon` | Subterranean hydraulic forge crafting ancient horological relics | `granite`, `iron`, `bronze`, `copper`, `fire`, `water` | No delicate floral garlands over molten crucibles | Giant cast-bronze gear wheel, sluice channels, tripod braziers |
| **5. `astral_sanctum`** *(Climax / Finale)* | `0.12–0.22` starlight indigo | `gothic_compound_pier` + `scifi_conduit_pylon` | High-altitude celestial observatory locking planetary cycles | `marble`, `silver`, `gold`, `glass`, `crystal`, `arcane` | No earthy barn wood or rustic mudbrick clutter | Suspended brass armillary dome, starfield floor mosaic, sanctuary pillars |
