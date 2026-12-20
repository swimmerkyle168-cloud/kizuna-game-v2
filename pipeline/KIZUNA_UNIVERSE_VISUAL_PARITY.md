# KIZUNA Universe Visual Provenance & Parity Audit

**Status:** VERIFIED (Runtime + Asset Audit)  
**Baseline Alignment:** Dark Medieval Fantasy × Mystical Science Fiction × Ancient Supernatural Power × Dense Painterly ASCII Craftsmanship  
**Canon Lock:** `JAMINA -> SAHRA`, `SEV -> HAPPI`, `SevF` `PENDING_CREATOR_NAMING_DECISION` (zero invented names), `Storm Sovereign` held `EXCEL_SLOT_TBD` (`maxPerRun: 0`)

---

## 1. Canonical Provenance Chain (`LORE -> BIOME -> UI -> ITEM -> VFX`)

| Layer | Authoritative Source | Verification Outcome |
| :--- | :--- | :--- |
| **Literary & Narrative Canon** | `docs/KIZUNA_NARRATIVE_BIBLE.md`, `src/game/dacerd_story.mjs`, `src/game/cinematics_tutorial.mjs`, `src/game/canonical_names.mjs` | 4-beat Opening (`Sahra missing -> Happi searches -> falls into hole -> Citadel arrival`), Dacerd descent chapters, 5 Signs + 5 Feathers + 3 Stones (`Sister Sahra` ending), runtime display mapping preserving all save/LAN/SHA-256 keys. |
| **Title & Opening Visuals** | `src/game/title_citadel_scene.mjs`, `KIZUNA.html`, `src/game/ui_theme.css` | Prebaked painterly ASCII monumental Citadel vista (`#title-scene-canvas`), left-third docked menu (`362px`), **Hide UI / Show UI** toggle, custom prebaked Beats 1–4 (`#opening-scene-canvas`), verified `0` `ctx.filter` / `shadowBlur` / `backdrop-filter`. |
| **World Biomes & Sanctuaries** | `docs/KIZUNA_WORLD_ART_BIBLE.md`, `src/game/arena_renderer.mjs`, `src/game/sanctuary_shop.mjs` | 31-wave Citadel descent across distinct stone/forge/ossarium/hive/sanctum strata with procedural stone masonry, prebaked room ambiance, and zero invented lore. |
| **233-Item Metallurgy, Horology & Jewellery** | `src/shared/kizuna_craft_library.mjs`, `src/game/item_art_engine.mjs`, `src/game/artifact_inspector.mjs`, `src/shared/kizuna_item_lore_233.mjs` | `src/shared/kizuna_items_db_233.mjs` remains **100% locked/untouched**. Narrative references inside item flavor text route through `mapDisplayNarrativeText()` so player-facing tooltips honor `Happi` / `Sahra`. |
| **Held / Excluded Canon** | `Storm Sovereign` (`storm`), `EXCEL_SLOT_TBD` bosses | Held out of active 31-wave spawn pools (`maxPerRun: 0`) and clearly labeled rather than fabricated. |

---

## 2. 233-Item Metallurgy, Haute Horlogerie & Aura-OFF Audit

- **Catalog Coverage:** `233 / 233` canonical items (`171 Unique`, `39 Set`, `23 Mythic`) produce `233` distinct visual signatures and `233` distinct **Aura-OFF** Canvas2D silhouettes (`0` collisions).
- **Same-Class Silhouette Distinction Threshold (`<= 0.72` IoU):** Max same-class Aura-OFF IoU is **`0.7145`** (`Shield`: `ironplating` vs `royalpeelshield`), **0** pairs above `0.72`.
- **Protected Calibration Gate:** `CALIBRATION_5_RECIPES` (`starter_citadel_blade`, `pyrebrand`, `sunfire_spear`, `frostlance`, `voidgrasp`) and `CALIBRATION_8_RECIPES` (`seppukublade`, `twinfangdagger`, `glacierstaff`, `portcullis`, `gildedbow`, `hourglasspendant`, `frostlance`, `voidgrasp`) remain bit-identical.
- **Global Craft Library (`CRAFT_LIBRARY_META` v2.0.0):**
  - **29** World Historical & Workshop Craft Traditions (`GLOBAL_CRAFT_TRADITIONS`), newly adding **`swiss_saxon_haute_horlogerie`** (openworked tourbillon cages, Côtes de Genève / guilloché chapter rings, flame-blued steel hands, synthetic ruby jewel bearings) alongside Gotō `nanako` stippling on `japanese_sword_fittings`, Akan lost-wax goldwork, Mughal Kundan/Meenakari enamel, Byzantine cloisonné, and Etruscan granulation.
  - **8** Genre Design Traditions (`Wuxia`, `Xianxia`, `Xuanhuan`, `JLN`, `Anime/Donghua`, `ARPG/Sci-Fi`) strictly separated between `HISTORICAL_CRAFT`, `HYBRID_HISTORICAL_FICTIONAL`, and `FICTIONAL_DESIGN`.
  - **22** Material Science Profiles (`20 REAL_PHYSICAL` + `2 FICTIONAL` / `FICTIONAL_EXTRAPOLATION`).
  - **8** Item Families (`forged_steel_relics`: 50, `royal_jewellery`: 44, `spectral_metalwork`: 37, `industrial_arcane_devices`: 33, `ancient_ceremonial_equipment`: 24, `crystalline_weapons`: 16, `organic_bone_equipment`: 16, `mechanical_scifi_artifacts`: 13).
  - **12** Documented Master Artisan Lineages (`copyProhibited: true` on all modern jewellery houses).
- **Horology Runtime Verification:** Five catalog items (`oraclegear`, `thunderheartpendant`, `galvanicshield`, `baton`, `chronomancerswand`) resolve live to `swiss_saxon_haute_horlogerie` and render engraved chapter rings, flame-blued Breguet hands, and ruby pivot jewels in Layer 3 (`drawCraftsmanshipOverlay`) without altering Aura-OFF outer silhouette IoU gates.
