# KIZUNA Artistic Synthesis — Production Hierarchy, Governance Laws & Discipline-to-Asset Mapping

> **Scope:** The unifying artistic constitution that transforms all Master Art Department research (24 preferred/secondary artists, 16 global masters, 10 regional craft traditions, fashion, armour, weapons, metallurgy, world history, architecture, sci-fi, wuxia, xianxia, anime, and live gameplay video forensics) into one **original, cohesive, production-ready KIZUNA visual language**—without turning into an incoherent "style soup."

---

## 1. The 10-Stage Art-Production Hierarchy (Mandatory Execution Order)

Every major KIZUNA asset—character, boss, weapon, relic, architectural component, or biome—must progress sequentially through all **10 stages**. Skipping a stage is a blocking defect.

| Stage | Name | Primary Owner Roles | Concrete Exit Deliverable |
|---|---|---|---|
| **Stage 1** | **Research** | Fine Art Historian, Global Art Researcher, Cultural & Craft Specialists | Verified 9-field evidence cards (no fabricated citations, no cultural copying) |
| **Stage 2** | **Concept** | Art Director, Concept Artist, Character/Creature/Environment Designer | Monochrome 3-hook silhouette sheet + 3-value layout + selective research direction |
| **Stage 3** | **Construction** | Sculptor, Architectural/Armour/Weapon/Fashion Designer | Load-bearing geometry, garment seams, articulation joints, sockets & dimensions |
| **Stage 4** | **Materials** | Metallurgy Specialist, Material/Texture Artist | Physically distinct base albedos, roughness/specular response, patina & wear map |
| **Stage 5** | **Animation** | Rigger/Skinning Specialist, Animation Director, Cloth/Secondary Motion Specialist | Grounded foot-locked locomotion, anticipation/impact/recovery beats, damped secondary springs |
| **Stage 6** | **Lighting** | Colour Script Artist, Lighting Artist | Biome-accurate key/fill/rim temperatures, coloured shadows (zero `#030408` crush), dynamic floor bounce |
| **Stage 7** | **ASCII** | ASCII/Pixel Art Specialist, Technical Artist | `1,152,000`-cell painterly ASCII material grammar verification (`ASCII_MATERIAL_GRAMMAR.md`) |
| **Stage 8** | **Integration** | Technical Artist, Gameplay Readability Designer | Assembled inside `three_world_scenes.mjs` at `38°` camera; synchronized telegraph → projectile → impact → damage |
| **Stage 9** | **QA** | Visual QA Director, Gameplay Readability Designer | Multi-keyframe live gameplay capture (`visual-qa-verification`) + Cold-Test Checklist pass |
| **Stage 10** | **Creator Approval** | **Creator (Gate G14)** | Queued cleanly in `pipeline/CREATOR_ART_REVIEW_QUEUE.md`; zero silent auto-promotion |

---

## 2. Three Permanent Master Art Department Laws

### Law 1 — The Two-Review Rule (Individual Craft + World Integration)
Every asset MUST pass **two separate, non-negotiable reviews**:
1. **Review A — Individual Craftsmanship Review:** Inspected in isolation (turntable / neutral backdrop, monochrome + full colour + high-res ASCII). Does this column, blade, cloak, or enemy stand on its own as a believably engineered, museum-grade craft object?
2. **Review B — World Integration Review:** Inspected live inside the actual `38°` KIZUNA arena alongside Happi, lighting, shadows, VFX, and combat motion. Does it harmonize with the biome colour script, preserve combat readability, and stay grounded on the floor?  
*An asset that looks gorgeous in isolation but clutters combat fails Review B. An asset that blends into the arena because it is blurry and under-constructed fails Review A.*

### Law 2 — The No-ASCII-Masking-Unfinished-Source Law
> **PERMANENT RULE:** The `1,152,000`-cell WebGL2 ASCII shader is a **painterly finish and material-texture lens—NEVER a disguise for bad source art, broken rigging, flat lighting, or unconstructed geometry.**  
> If the underlying 3D mesh, 2D sprite, pose silhouette, garment seam, or shadow pass looks amateurish or unreadable *before* ASCII conversion, the asset is **REJECTED at Stage 3–6**. Never tune ASCII glyph contrast to hide an unfinished source asset.

### Law 3 — Selective Research Synthesis (Anti-"Style Soup" Rule)
Never throw every researched artist and historical culture onto one asset. Each KIZUNA domain selects **2–3 primary research anchors** that share structural harmony, leaving the rest out:
- **Rule of Cohesion:** KIZUNA's unifying visual spine is **hand-crafted monumental warmth-vs-stone contrast**—grounded human cloth & forged craft (**Happi / Ronin**) moving through **ancient horological-masonry architecture (Citadel)** illuminated by **calligraphic fine-art colour scripts** and rendered through **crisp `1,152,000`-cell painterly ASCII**.

---

## 3. Discipline-to-Asset Synthesis Matrix (Concrete KIZUNA Examples)

| KIZUNA Asset / System | Primary Research Disciplines Applied | Concrete Construction & Material Decisions | Ownership & Safety Boundary |
|---|---|---|---|
| **Ronin's Sword (*Katana / Odachi*)** | `weapons_and_martial_culture.md` + `metallurgy_material_science.md` + `wuxia_research.md` + `anime_light_novel_art.md` (Bones *Sword of the Stranger*) | Authentic *tsuka-ito* diamond-wrapped hilt, cast *shakudo* *tsuba* guard, subtle *hamon* temper-line specular gleam, counterweight rear-hip draw mechanics, tapered calligraphic slash arc + 2-frame impact flash | Original KIZUNA design; zero copied anime blades |
| **Happi's Clothing & Travel Kit** | `fashion_costume_history.md` (Yamamoto drape + Miyake pleat structure) + `global_world_history.md` (Edo *sashiko* indigo + Andean woven emblem) + `preferred_artists.md` (Odjig warm terracotta-gold) + `anime_light_novel_art.md` (Ghibli/KyoAni secondary cloth) | Tailored indigo-linen travel tunic with visible *sashiko* shoulder reinforcement, terracotta-ochre wrapped sash carrying Sahra's bond knot, grounded leather boots with stride foot-lock, damped secondary cloak spring (`stepSecondarySpring`) | Fixes cold-test "rigid cardboard / skating" defect; preserves Happi canon |
| **Crystal Warden (Boss Concept)** | `metallurgy_material_science.md` (supernatural quartz vs. oxidized bronze cage) + `GLOBAL_FINE_ART_RESEARCH.md` (Chu Teh-Chun backlit prism light) + `xianxia_research.md` (floating geometric shard arrays) + `historical_armour.md` (articulated guardian pauldrons) | Original **crystalline sentinel** built from dark patinated bronze armature ribs clamping translucent backlit quartz-crystal plates + radial floating crystal volley array (`38°` projected floor lock-on) | **HARD LOCK:** Strictly distinct from **Frost's Ice Maiden sprite** (`crystal_warden_reassignment_prevented: true`) and held `Hollow Warden` (`EXCEL_SLOT_TBD`) |
| **Citadel Entrance & Arenas** | `WORLD_ARCHITECTURE_RESEARCH.md` (Citadel/Cathedral/Courtyard) + `MODULAR_ENVIRONMENT_ASSET_LIBRARY.md` (7-Component Slice) + `science_fiction_design.md` (McQuarrie backlit lighting + Syd Mead gate hardware) + `PREFERRED_ARTIST_TECHNIQUES.md` (Kline structural weight + Mehretu arena flow) | Assembled exclusively from modular load-bearing components (battered basalt plinths, banded columns, keystoned arches, cast-bronze gates, worn stairs, pierced braziers, calm radial paving—zero `[#]` bracket stamps) | No single uneditable environment image generations; zero competing Forges |
| **Unique Jewellery & Relics** | `metallurgy_material_science.md` (lost-wax bronze, cloisonné enamel, lapidary bezel settings) + `global_world_history.md` (Byzantine/Islamic astrolabe brasswork) + `GLOBAL_FINE_ART_RESEARCH.md` (Hilma af Klint sacred diagrams) | Real hinged bezels, braided wire settings, engraved horological degree rings, recessed stone/amber inlays—never weightless floating glowing rings | Original KIZUNA horological-bond heraldry only |
| **Xianxia / Sovereign Boss Techniques** | `xianxia_research.md` (3-tier power readability) + `anime_light_novel_art.md` (ufotable graphic contour + floor light-casting) + `PREFERRED_ARTIST_TECHNIQUES.md` (Janvier ribbon arcs + Lee Ufan calligraphic taper) + `KIZUNA_GAMEPLAY_VIDEO_FORENSIC_REPORT.md` | Crisp `38°` geometric floor array (`Bindu` dark center + luminous rim) → synchronized telegraph lock → discrete opaque-core + dark-rim graphic projectiles casting dynamic floor bounce | Original geometric sigils only (zero copied real Daoist *fulu* or religious scripts) |
| **Ancient Citadel / Sci-Fi Machinery** | `science_fiction_design.md` (Syd Mead fasteners/vents + Moebius contour clarity + Chris Foss painted enamel liveries) + `global_world_history.md` (Song/monastic hydraulic engineering) | Visible power intake (quartz socket/waterwheel), transmission (gears/chains/pistons), maintenance hatches, weathered enamel hazard stripes, and bronze patina—ancient tech patched with newer iron braces | Grounded horological-archaeological voice—never generic neon cyberpunk circuits |

---

## 4. Pipeline Gap & Repair Cross-Link (Zero Duplication)
- Existing comprehensive engine/art gap audit: `pipeline/ANVIL2D_ART_PIPELINE_GAP_AUDIT.md`
- Existing live cold-test defect matrix: `pipeline/KIZUNA_VISUAL_DEFECT_MATRIX.md`
- Existing prioritized engineering/art worklist (including `FL-ENV-01..03` & 10-phase Happi-first roadmap): `pipeline/FLASH_LITE_ART_REPAIR_WORKLIST.md`
- Existing Creator Approval Gate G14 staging ledger: `pipeline/CREATOR_ART_REVIEW_QUEUE.md`
