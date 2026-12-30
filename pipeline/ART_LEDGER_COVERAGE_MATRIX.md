# Art Ledger Coverage Matrix, Validation & Versioned Research Baseline (`v2.0.0-art-baseline`)

> **Authority Split (Zero Duplication):**
> 1. **Master Art Department Skill (`.github/skills/anvil2d-master-art-department/`):** Defines *HOW* agents research, construct, animate, shade, and QA artwork (**32 specialist manuals**).
> 2. **Permanent Art Ledger (`.github/skills/kizuna-video-reference-craft/SKILL.md` + `video_reference_checkpoint.json` + this Baseline Manifest):** Records *WHAT* verified research has established, with evidence paths, confidence grades, and baseline version freeze.
> 3. **CMP Implementation Worklist (`pipeline/ANVIL2D_ART_ENGINE_REPAIR_WORKLIST.md` & `pipeline/FLASH_LITE_ART_REPAIR_WORKLIST.md`):** Tracks *WHO* fixes *WHAT* and how live visual/video verification proves completion.

---

## 1. Research Coverage Matrix & Independent Validation Audit

| Record Group | Domain / Subject | Canonical Reference File(s) | Coverage Status | Validation Grade | Known Gaps / Notes |
|---|---|---|---|---|---|
| `AL-ART-01` | 15 Preferred Artists + Indigenous Group of Seven (Odjig, Janvier, Morrisseau, Beardy, Ray, Cobiness, Sanchez) | `references/preferred_artists.md`, `pipeline/PREFERRED_ARTIST_TECHNIQUES.md` | `VALIDATED` | `VERIFIED` | Museum-cited works & dates; strict cultural/sacred boundary enforced |
| `AL-ART-02` | 9 Secondary Modern/Contemporary Masters + 16 Global Artists + 10 Regional Craft Traditions | `references/global_art_history.md`, `pipeline/GLOBAL_FINE_ART_RESEARCH.md` | `VALIDATED` | `VERIFIED` | All 40 total artists cited to museum/foundation holdings |
| `AL-CRAFT-01` | Fashion, Haute Couture, Textiles, Armour, Weapons, Metallurgy, Jewellery & Horology | `references/fashion_costume_history.md`, `historical_armour.md`, `weapons_and_martial_culture.md`, `metallurgy_material_science.md`, `character_equipment_construction.md` | `VALIDATED` | `VERIFIED` | 8 verified fashion designers + Met/V&A/Wallace/TNM arms & armour |
| `AL-WORLD-01` | Global World History (8 Civilizations) + 12 Architectural Archetypes + Modular Biome Component Library | `references/global_world_history.md`, `pipeline/WORLD_ARCHITECTURE_RESEARCH.md`, `pipeline/MODULAR_ENVIRONMENT_ASSET_LIBRARY.md`, `pipeline/KIZUNA_MODULAR_ENVIRONMENT_PRODUCTION.md` | `VALIDATED` | `VERIFIED` | Structural vs. decorative separation + Stage 0 & 5 Citadel biomes |
| `AL-GENRE-01` | Science Fiction (Moebius, Mead, Giger, McQuarrie, Foss), Wuxia, Xianxia, Anime (7 Studios) & Light Novels | `references/science_fiction_design.md`, `wuxia_research.md`, `xianxia_research.md`, `anime_light_novel_art.md` | `VALIDATED` | `VERIFIED` | Literary Xianxia strictly separated from living religions |
| `AL-VID-01` | GitHub On-Disk Video Library (21 Unique Verified Streams + 1 Preserved Duplicate = 22 MP4s) | `video_reference_checkpoint.json`, `pipeline/video_lab/VIDEO_FIDELITY_AUDIT.md`, `REFERENCE_ATTACK_ANALYSIS.md`, `KIZUNA_GAMEPLAY_VIDEO_FORENSIC_REPORT.md` | `VALIDATED` | `VERIFIED` | 100% of on-disk MP4s (D2R Cinematics, D2R ROTW, Secret of Mana PS4) frame-verified; Dota 2/WoW/PoE/WC/SC/Stardew MP4s not uploaded on disk |
| `AL-ARPG-01` | Diablo II/D2R/ROTW, PoE1, PoE2, WoW Raids (Vanilla–Cataclysm), 25-Mechanic Taxonomy & KIZUNA Attack Mapping | `references/diablo2_skill_visuals.md`, `poe1_skill_visuals.md`, `poe2_skill_visuals.md`, `wow_*_raid_mechanics.md`, `boss_mechanic_taxonomy.md`, `projectile_telegraph_patterns.md`, `kizuna_attack_reference_mapping.md` | `VALIDATED` | `VERIFIED (Mechanics) / PROPOSED (Anvil2D)` | Strictly separates verified mechanics, visual observations, and Anvil2D engineering proposals (text/diagram library only) |
| `AL-ASCII-01` | Expanded Painterly ASCII Glyph System (`14 → 32/64/128/256` Atlas, 8 Material Banks, `1,152,000` Cells) | `pipeline/ASCII_MATERIAL_GRAMMAR.md`, `src/shared/webgl_ascii_shader.mjs`, `pipeline/KIZUNA_ARTISTIC_SYNTHESIS.md` | `VALIDATED + IMPLEMENTED` | `VERIFIED` | Live WebGL2 shader upgraded to 128-glyph (8-bank × 16) material-aware directional atlas in this baseline |

---

## 2. Versioned Research Baseline Manifest (Freeze Gate)

```json
{
  "ledgerVersion": "2.0.0-art-baseline",
  "frozenAt": "2026-12-25T08:55:00Z",
  "masterSkillPath": ".github/skills/anvil2d-master-art-department/SKILL.md",
  "specialistManualCount": 32,
  "permanentArtLedgerPath": ".github/skills/kizuna-video-reference-craft/SKILL.md",
  "videoCheckpointPath": "pipeline/video_lab/video_reference_checkpoint.json",
  "verifiedUniqueVideoStreams": 21,
  "preservedDuplicateMp4s": 1,
  "creatorAssetsDeleted": false,
  "sha256LockedBossesIntact": 6,
  "frostIceMaidenOwnershipLocked": true,
  "microAsciiCellLock": 1152000,
  "activeDefaultGlyphAtlasSize": 128,
  "status": "BASELINE_FROZEN_READY_FOR_IMPLEMENTATION",
  "revisionPolicy": "Append new video clips or studies via versioned v2.x revisions without reopening already-validated domains."
}
```

---

## 3. Research-to-Implementation Mapping Summary

| Finding Category | Classification | Target Product(s) | Implementation Task ID |
|---|---|---|---|
| 14-glyph luminance-only GPU ASCII + `#030408` black crush + `greenExcess` mud | `ENGINE_REPAIR_TASK` | **Product A (KIZUNA) + Product B (Anvil2D)** | `ENG-ASCII-128` (**IMPLEMENTED THIS TURN**) |
| `sampleWindWaveGrassGlyph` `w.dx` → `NaN` + literal `'[#]'` bracket arena walls | `ENVIRONMENT_TASK` | **Product A + Product B** | `ENG-ENV-CLEAN` (**IMPLEMENTED THIS TURN**) |
| Happi wall-clock bobbing skating + static cape without velocity lag | `ANIMATION_TASK` | **Product A + Product B** | `ENG-HAPPI-LOCO` (**IMPLEMENTED THIS TURN**) |
| `ENG-RONIN-01` & Socket Parity | `ANIMATION_TASK` | **Product A + Product B** | `ENG-RONIN-SOCKET-PARITY` (**IMPLEMENTED: `atk_render_size` + `.cell` normalization + `flipHoriz` spine mirror**) |
| Citadel Modular Assembly + Coherent 128-Glyph Material Banks | `ENVIRONMENT_TASK` | **Product A + Product B** | `ENG-ASCII-COHESION` (**IMPLEMENTED: strict material-faithful `renderBank`, calm `isFarSky`, `_uniformDirtyCache`**) |
| Happi Pure Negative-Space Lina/Frost ASCII Parity & Baker LUTs | `ART_PIPELINE_TASK` | **Product A + Product B** | `ENG-HAPPI-LINA-PARITY` (**IMPLEMENTED: `underFill: false, dpr: 2, noRim: true`, `liftForegroundAsciiHex`, 256-entry power LUTs**) |
| Universal Cold-Test Verdict (`Save Note & Sync`) Across All Tools | `STUDIO_UX_TASK` | **Product A + Product B** | `ENG-COLD-VERDICTS-SYNC` (**IMPLEMENTED: `/api/cold-verdicts` + 17-tab Studio + Forge + Cold Review**) |
| Fireball / Meteor / Blizzard / Ice Cage / Hook / Bungee Gum distinct VFX | `VFX_TASK` | **Product A + Product B** | `ENG-PROJ-01..04` (**IMPLEMENTED**) |
| Directed Cutscene Beat (`SAHRA MISSING -> HAPPI SEARCHES -> FALL -> CITADEL`) | `CINEMATIC_TASK` | **Product A** | `ENG-CINE-01` (**IMPLEMENTED**) |
| `38°` Projection Unity & Dual Socket Parity (`3450/3450` sockets) | `ALREADY_SOLVED` | **Product A + Product B** | Verified `9/9 PASS` |
| Unuploaded reference game videos (Midway of Madness Topson / Dota 2, WoW, PoE, Stardew) | `BLOCKED (Awaiting User MP4 / GEMINI_API_KEY)` | Research Only | Text/diagram manuals + web-researched *Cogliacci* mechanics documented; `0` fabricated timestamps |
| **Wave 1 P0 — Authoritative 15-Material-ID GPU Glyphs (`tMatAux` + `tMaterialLut`) & Legible `6×8` Grid** | `ENGINE_REPAIR_TASK` | **Product A + Product B** | `W1-GLYPH-15MAT` (**VERIFIED `PASS`**: `128/128` reachable, `107` distinct live glyphs across 9 diagnostic materials, `6.0×7.96px` cells, `1,296,000` micro-samples @ `1440×900`, Rec.709 unified, `0` RGB heuristics) |
| **Wave 1 P0 — Silhouette-Opaque Character Body Occlusion (`bodyOcclusion: 'silhouette_opaque'`)** | `ART_PIPELINE_TASK` | **Product A + Product B** | `W1-OPACITY-SILHOUETTE` (**VERIFIED `PASS`**: solid opaque interior body mass + 1-cell pinhole seal + 100% transparent exterior & multi-cell limb/cloak/weapon gaps across 8 dirs; `occV2` cache hash invalidation; projectiles stay `'none'`) |
| **Wave 1 P0 — Universal Scale Standardization & Zero `THREE.Material` Warnings** | `ENGINE_REPAIR_TASK` | **Product A + Product B** | `W1-SCALE-UNITY` (**VERIFIED `PASS`**: `FINAL_SCALE = CANONICAL_BASE_SCALE * ENTITY_MULTIPLIER` (`2D 0.52 / 3D 1.78`), 14 measured 2-decimal multipliers, fixed Start Screen double-scale bug & `makePartMesh` undefined color warning; `0` console warnings/errors) |

---

## 4. Wave 1 of 3 Gate Checkpoint Record (`v2.1.0-wave1-p0-gate`)

```json
{
  "checkpointId": "v2.1.0-wave1-p0-gate",
  "recordedAt": "2026-12-26T00:59:00Z",
  "note": "Workspace has no .git directory; Wave 1 checkpoint recorded directly in Permanent Art Ledger.",
  "gates": {
    "SOURCE_PARITY_PASS": true,
    "MATERIAL_GLYPH_PASS": true,
    "OPACITY_PASS": true,
    "SCALE_PASS": true,
    "PERFORMANCE_PASS": true,
    "CREATOR_REVIEW": "READY_FOR_WAVE_2"
  },
  "cellSizeProof_1440x900": {
    "framebufferWidth": 1440,
    "framebufferHeight": 900,
    "microSampleCount": 1296000,
    "gridCols": 240,
    "gridRows": 113,
    "glyphCellCount": 27120,
    "pixelsPerCellX": 6.0,
    "pixelsPerCellY": 7.9646,
    "atlasTilePx": "12x16 (2:1 supersampled)"
  },
  "liveDiagnostic9MaterialTelemetry": {
    "AUTHORIZED_GLYPHS": 128,
    "REGISTERED_GLYPHS": 128,
    "SHADER_REACHABLE_GLYPHS": 128,
    "ACTUALLY_SELECTED_GLYPHS": 107,
    "DISTINCT_GLYPHS_PER_MATERIAL": {
      "STONE": 12,
      "METAL": 16,
      "WOOD": 15,
      "FABRIC": 14,
      "FUR": 14,
      "FIRE": 13,
      "ICE": 12,
      "WATER": 14,
      "CRYSTAL": 14
    }
  },
  "multimodalArtifactsVerified": [
    ".aistudio/artifacts/computer_use/wave1_start_screen.png",
    ".aistudio/artifacts/computer_use/wave1_start_idle.webm",
    ".aistudio/artifacts/computer_use/wave1_live_combat_frame.png",
    ".aistudio/artifacts/computer_use/wave1_live_combat.webm",
    ".aistudio/artifacts/computer_use/wave1_forge_turntable_8dir.png",
    ".aistudio/artifacts/computer_use/wave1_forge_breathing.webm",
    ".aistudio/artifacts/computer_use/wave1_item_forge.png",
    ".aistudio/artifacts/computer_use/wave1_diagnostic_materials_9.png",
    ".aistudio/artifacts/computer_use/wave1_cold_review_strips.png"
  ]
}
```

---

## 5. Wave 2 of 3 Gate Checkpoint Record (`v2.2.0-wave2-combat-scale-gate`)

```json
{
  "checkpointId": "v2.2.0-wave2-combat-scale-gate",
  "recordedAt": "2026-12-26T01:58:00Z",
  "note": "Workspace has no .git directory; Wave 2 checkpoint recorded directly in Permanent Art Ledger. All Wave 1 P0 invariants preserved.",
  "gates": {
    "VIDEO_HONESTY_PASS": true,
    "BOSS_SCALE_PARITY_PASS": true,
    "ANIMATED_SOCKET_PARITY_PASS": true,
    "PROJECTILE_AND_MELEE_VFX_PASS": true,
    "TELEGRAPH_COUNTDOWN_AND_ACCESSIBILITY_PASS": true,
    "SANDBOX_100PCT_COVERAGE_PASS": true,
    "LIVE_BROWSER_ZERO_CONSOLE_ERROR_PASS": true,
    "SHA256_LOCKED_KPACKS_INTACT": "6/6 (0 bytes mutated)",
    "CREATOR_REVIEW": "READY_FOR_WAVE_3"
  },
  "footageAuditDisclosure": {
    "topsonMidwayMadnessUrl": "https://www.youtube.com/watch?v=s3lIbtPav8Q",
    "status": "NOT_MOUNTED_ON_DISK",
    "localMp4sInventoried": 20,
    "hallucinatedTimestamps": 0
  },
  "frostAnchoredBossScaleContract": {
    "BASE_BOSS_SCALE": 0.6812,
    "frostVisibleRows": 34,
    "frostRenderedHeightPx": 139,
    "measuredBossCount": 30,
    "doubleScalingRemovedSites": [
      "src/game/arena_renderer.mjs (boss & mob instanceScale)",
      "KIZUNA_CREATOR_SANDBOX.html (GAMEPLAY_SCALE)"
    ]
  },
  "animatedSocketSidecar": {
    "module": "src/game/boss_socket_sidecar.mjs",
    "bossCoverage": "30/30",
    "kpackBytesMutated": 0,
    "zeroElevationUnprojDrift": true,
    "roninDoubleCountAndYCollapseFixed": true
  },
  "combatAndTelegraphFixes": {
    "missingMeleeSlashVfxRestored": 29,
    "crampedSpreadsWidenedGe024Rad": 17,
    "shortRangedProjectilesRaisedGe460Px": true,
    "nonOhkSpeed16BeamsModerated": 5,
    "outerCountdownRingScale": "1.52 -> 1.00 (impactTickSync on activeStartFrame)",
    "recoveryClearCaseInsensitiveImmediate": true,
    "accessibilityModes": ["off", "deuteranopia", "protanopia", "tritanopia", "high_contrast"],
    "reducedFlashingSafeHz": "<= 2.5 Hz (steady 0.88 alpha when ON)"
  },
  "multimodalArtifactsVerified": [
    ".aistudio/artifacts/computer_use/wave2_ronin_a01.webm",
    ".aistudio/artifacts/computer_use/wave2_ronin_forensic_strip.png",
    ".aistudio/artifacts/computer_use/wave2_sandbox_lina_forensic.png",
    ".aistudio/artifacts/computer_use/wave2_sandbox_player_weapons_fusions.png",
    ".aistudio/artifacts/computer_use/wave2_cold_review_strips.png",
    ".aistudio/artifacts/computer_use/wave2_cold_review_strips_bottom.png",
    ".aistudio/artifacts/computer_use/wave2_live_combat.webm",
    ".aistudio/artifacts/computer_use/wave2_live_combat_impact_1.png",
    ".aistudio/artifacts/computer_use/wave2_live_combat_impact_2.png"
  ]
}
```

---

## 6. Unified Cross-Wave Trace Table (Waves 1 + 2 + 3 — Single Permanent Art Ledger)

| SOURCE RESEARCH | ASSET ID | CANONICAL LORE | VISUAL DEFECT | ENGINE DEFECT | PROPOSED REPAIR | IMPLEMENTATION TASK | VIDEO EVIDENCE | CREATOR STATUS |
|---|---|---|---|---|---|---|---|---|
| `AL-ASCII-01` + D2R Citadel (`RIW5LguE49Y` #3, #14) | `shader:webgl_ascii_128` + `forge:9mat_diag` | Living Archive of Dacer material surface truth | Legacy 14-glyph luminance ramp made stone, wood, fabric, ice, and crystal read identically; `1.12px` cells crushed glyphs | RGB heuristic bank guessing + `1,152,000` cell-vs-pixel mismatch | Authoritative 15-Material-ID Aux G-Buffer (`tMatAux` + `tMaterialLut`), legible `6×8px` cells (`1,296,000` micro-samples), unified Rec.709 luma | `W1-GLYPH-15MAT` (`src/shared/webgl_ascii_shader.mjs`, `src/game/contracts.mjs`) | `.aistudio/artifacts/computer_use/wave1_diagnostic_materials_9.png`, `wave1_start_idle.webm` | `WAVE1_VERIFIED_PASS` |
| `AL-ART-01` + Lina/Frost Benchmark (`ae140520`, `65c834db`) | `sprites:kpack_opacity_all` | Solid physical forms against Citadel stone without ghosting | Arena floor bled through torso/cloak gaps on sprites | `underFill: false` left interior negative-space transparent | `bodyOcclusion: 'silhouette_opaque'` interior flood + 1-cell pinhole seal keeping exterior & multi-cell limb gaps 100% open | `W1-OPACITY-SILHOUETTE` (`src/game/kpack_streamer.mjs`, `src/game/arena_renderer.mjs`) | `.aistudio/artifacts/computer_use/wave1_cold_review_strips.png`, `wave1_forge_turntable_8dir.png` | `WAVE1_VERIFIED_PASS` |
| `AL-VID-01` + Frost Anchor (`ae140520`) | `scale:30_bosses_and_hero` | Happi `1.00×` hero baseline & Frost `139px` boss presence | Double-scaled bosses & drifting Start Screen hero height | Hardcoded `0.62` / double `instanceScale` & Start Screen double-comp | Single authority `FINAL_SCALE = CANONICAL_BASE_SCALE * ENTITY_MULTIPLIER` + Frost-anchored `BASE_BOSS_SCALE = 0.6812` | `W1-SCALE-UNITY` + `W2-BOSS-SCALE-30` (`src/shared/projection_38deg.mjs`, `src/game/arena_renderer.mjs`) | `.aistudio/artifacts/computer_use/wave2_cold_review_strips.png`, `wave2_sandbox_lina_forensic.png` | `WAVE2_VERIFIED_PASS` |
| `AL-ARPG-01` + D2R Boss Telegraphs (`zOVbpaO0TvI`) + SoM PS4 (`xSgi9f6nWqU`) | `combat:30_boss_sockets_telegraphs` | Exact-truth martial & arcane strike geometry | Ronin blade socket drifted on diagonal facings; missing 29 melee slashes; abrupt telegraphs | Elevation-Z unprojection drift, `2×` stride double-count, `0.10` Y-collapse, lingering RECOVERY danger | Zero-mutation `boss_socket_sidecar.mjs` (`30/30`), 29 melee slash waves, `≥0.24 rad` spreads, `1.52×→1.00×` countdown rings + 4 CB modes | `W2-SOCKET-TELEGRAPH-PARITY` (`src/game/boss_socket_sidecar.mjs`, `src/game/telegraph_truth.mjs`, `src/game/combat_engine.mjs`) | `.aistudio/artifacts/computer_use/wave2_ronin_a01.webm`, `wave2_live_combat.webm` | `WAVE2_VERIFIED_PASS` |
| `AL-VID-01` D2R Cinematics (`RIW5LguE49Y` #1, #3) + D2/WC3/SC2 (`NOT_MOUNTED_ON_DISK`) | `cinematic:opening_citadel_descent` | Stage 0 bright sunlit living world -> Sahra missing -> Happi searches & falls -> Citadel Gate | Dark `#060a13` opening from Frame 1; frozen `0.5` progress on char-create; replay bleed | Constant `0.5` progress in `char-create`, missing persisted `opening_citadel_descent` lock | 4-shot sunlit-to-dread palette arc (`0.64 -> 0.39 -> 0.25 -> 0.20` luma), Tang-Song lantern framing, Happi daylight silhouette backing, seamless Shot 2 sunset & Shot 3 volumetric cone, one-shot `cinematicsSeen` lock | `W3-CINEMATIC-SUNLIT-ARC` (`src/game/cinematics_tutorial.mjs`, `src/game/save_codex.mjs`, `KIZUNA.html`) | `.aistudio/artifacts/computer_use/wave3_opening_cinematic.webm`, `wave3_opening_shot1_v2.png`, `wave3_opening_shot2_v2.png`, `wave3_opening_shot3_v2.png`, `wave3_opening_shot4_citadel_gate.png` | `READY_FOR_CREATOR_SIGN_OFF` |
| `AL-CRAFT-01` + `AL-ASCII-01` + SoM PS4 (`xSgi9f6nWqU`) | `materials:library_23` | Material truth across Stone/Marble/Granite/Limestone, Metals, Vitreous, Organics & Elementals | 12-material subset left Marble/Granite/Limestone, Copper/Bronze/Iron/Steel, Ceramic/Glass/Crystal, Leather/Fur/Feathers/Bone undifferentiated | No unified 23-material shader/breathing/spring contract | Full 23-material 9-field craft library mapped to Wave 1's 15 GPU Material-ID banks + zero-GC shader & spring bindings + Cold Review showcase | `W3-MATERIAL-LIBRARY-23` (`src/shared/universe_art_bible.mjs`, `src/shared/ascii_material_shaders.mjs`, `src/game/universal_animation_controller.mjs`, `KIZUNA_COLD_REVIEW.html`) | `.aistudio/artifacts/computer_use/wave3_materials_23_matrix.png`, `wave3_materials_23_lore_bottom.png` | `READY_FOR_CREATOR_SIGN_OFF` |
| `AL-WORLD-01` + `AL-CRAFT-01` + Canon Guardrail | `lore:items_233_and_worldbuilding` | 233 distinct KIZUNA artifacts + authentic world strata (zero `"Tristram"` leakage) | 15 items leaked `"Tristram Ossuary"`; sparse craft/material/boss-chain fields in tooltips; out-of-scope `craftIdInfo` in Item Forge | Missing 10-field structured item lore & unseparated canon vs. proposals | Enrich `kizuna_item_lore_233.mjs` (`233/233`, `99` 6-link boss chains, `134` grounded artisan/traveler stories, `0` locked DB edits) + fix `craftIdInfo` scope + stage worldbuilding in `kizuna_worldbuilding_proposals.mjs` tagged `CREATOR_PROPOSAL` | `W3-LORE-233-AND-PROPOSALS` (`src/shared/kizuna_item_lore_233.mjs`, `src/shared/kizuna_worldbuilding_proposals.mjs`, `src/game/artifact_inspector.mjs`, `KIZUNA_CHARACTER_FORGE.html`) | `.aistudio/artifacts/computer_use/wave3_item_forge_lore_materials_tab.png`, `wave3_materials_23_lore_bottom.png` | `LORE_PROPOSAL_STAGED` |

---

## 7. Wave 3 of 3 Gate Checkpoint Record (`v2.3.0-wave3-cinematics-materials-lore-gate`)

```json
{
  "checkpointId": "v2.3.0-wave3-cinematics-materials-lore-gate",
  "recordedAt": "2026-12-26T03:06:00Z",
  "note": "Workspace has no .git directory; Wave 3 checkpoint recorded directly in the unified Permanent Art Ledger. All Wave 1 & Wave 2 P0/P1 invariants preserved.",
  "gates": {
    "CINEMATIC_PASS": true,
    "MATERIAL_LIBRARY_PASS": true,
    "LORE_PROPOSAL_STAGED": true,
    "ART_LEDGER_SYNCED": true,
    "OPENING_ONE_SHOT_PERSISTENCE_PASS": true,
    "LIVE_BROWSER_ZERO_CONSOLE_ERROR_PASS": true,
    "SHA256_LOCKED_KPACKS_INTACT": "6/6 (0 bytes mutated)",
    "LOCKED_ITEMS_DB_INTACT": "233/233 (0 bytes mutated)",
    "CREATOR_REVIEW": "READY_FOR_CREATOR_SIGN_OFF"
  },
  "footageHonestyDisclosure": {
    "mountedCinematicAndSomStreams": [
      "D2R Cinematics RIW5LguE49Y (Parts 2 & 6)",
      "Secret of Mana PS4 Remake xSgi9f6nWqU (Entries #2, #4, #5, #6, #19)",
      "D2R Gameplay zOVbpaO0TvI (15 Streams)"
    ],
    "explicitNotMountedOnDisk": [
      "Diablo II (2000)",
      "Warcraft III",
      "StarCraft II",
      "Secret of Mana (1993 SNES)",
      "Topson Midway Madness (s3lIbtPav8Q)"
    ],
    "hallucinatedTimestamps": 0
  },
  "materialLibrary23Summary": {
    "materialCount": 23,
    "fieldsPerMaterial": 9,
    "gpuMaterialIdBankMapping": "0..14 (Wave 1 authoritative 15-Material-ID contract preserved)",
    "shaderBreathProfiles": 23,
    "secondarySpringBindings": 23
  },
  "itemLore233Audit": {
    "totalItems": 233,
    "structuredFieldsPerItem": 10,
    "bossSignature6LinkChains": 99,
    "groundedNonBossArtisanTravelerStories": 134,
    "tristramOssuaryItemLoreLeaksRemaining": 0,
    "noteTristramCanon": "hollow_tristram optional 3-Stone Hollow Warden trigger remains intentional canon (dacerd_story.mjs:43, CG-03).",
    "materialsCovered": "23/23"
  },
  "stagedCreatorProposals": {
    "module": "src/shared/kizuna_worldbuilding_proposals.mjs",
    "statusTag": "CREATOR_PROPOSAL",
    "civilizationsAndFactions": 6,
    "historicalTimelineEras": 5,
    "bossHistories": 30,
    "loreGroundedEasterEggs": 12
  },
  "visualQaFixesVerified": [
    "Shot 1 (sahra_missing): curved bronze-trimmed Tang-Song lantern-posts framed cleanly inside letterbox + crisp opaque daylight silhouette backing behind Happi",
    "Shot 2 (happi_search): seamless radial sunset-to-ozone sky + continuous mountain ridge + jagged 20-vertex fractured chasm",
    "Shot 3 (chasm_fall): tapered volumetric light cone (zero rectangular gray box) + smooth limestone-to-indigo shaft wall gradient (zero horizontal seam)",
    "Item Forge (233): resolved out-of-scope craftIdInfo ReferenceError in Nano Banana context callback (0 console errors)"
  ],
  "multimodalArtifactsVerified": [
    ".aistudio/artifacts/computer_use/wave3_opening_cinematic.webm",
    ".aistudio/artifacts/computer_use/wave3_opening_shot1_v2.png",
    ".aistudio/artifacts/computer_use/wave3_opening_shot2_v2.png",
    ".aistudio/artifacts/computer_use/wave3_opening_shot3_v2.png",
    ".aistudio/artifacts/computer_use/wave3_opening_shot4_citadel_gate.png",
    ".aistudio/artifacts/computer_use/wave3_materials_23_matrix.png",
    ".aistudio/artifacts/computer_use/wave3_materials_23_lore_bottom.png",
    ".aistudio/artifacts/computer_use/wave3_item_forge_lore_materials_tab.png"
  ]
}
```

---

## 8. Wave 4 of 6 — Measured 30-Boss Visible-Body Scale Table & Checkpoint (`v2.4.0-wave4-scale-sockets-countdown-ik`)

Benchmark authority: `frost` (`visRows = 34`, `rawBodyH = 204px`, `BASE_BOSS_SCALE = 0.6812`, `renderedHeightPx = 139px`, `1.00x`). Happi hero target height (`~0.72x` Frost = `~100px`) stays visibly smaller than Frost.

| Boss ID | Vis Rows | Raw Body H (px) | Multiplier | Final Scale 2D | Rendered H (px) | Ratio vs Frost |
|---|---:|---:|---:|---:|---:|---:|
| `frost` | 34 | 204 | 1.00 | 0.6812 | 139 | 1.00x |
| `moonhowl` | 29 | 174 | 1.13 | 0.7698 | 134 | 0.96x |
| `pip` | 44 | 264 | 0.80 | 0.5450 | 144 | 1.04x |
| `pop` | 44 | 264 | 0.80 | 0.5450 | 144 | 1.04x |
| `sugarplum` | 43 | 258 | 0.84 | 0.5722 | 148 | 1.06x |
| `isoka` | 61 | 366 | 0.60 | 0.4087 | 150 | 1.08x |
| `indie` | 58 | 348 | 0.63 | 0.4292 | 149 | 1.07x |
| `sora` | 56 | 336 | 0.66 | 0.4496 | 151 | 1.09x |
| `ronin` | 55 | 330 | 0.68 | 0.4632 | 153 | 1.10x |
| `bananqueen` | 55 | 330 | 0.68 | 0.4632 | 153 | 1.10x |
| `vespa` | 48 | 288 | 0.79 | 0.5381 | 155 | 1.12x |
| `conductor` | 55 | 330 | 0.70 | 0.4768 | 157 | 1.13x |
| `librarian` | 56 | 336 | 0.69 | 0.4700 | 158 | 1.14x |
| `starweaver` | 56 | 336 | 0.70 | 0.4768 | 160 | 1.15x |
| `timeoracle` | 54 | 324 | 0.73 | 0.4973 | 161 | 1.16x |
| `wobble` | 45 | 270 | 0.89 | 0.6063 | 164 | 1.18x |
| `brinebeard` | 56 | 336 | 0.72 | 0.4905 | 165 | 1.19x |
| `honeybear` | 37 | 222 | 1.10 | 0.7493 | 166 | 1.19x |
| `thorndjinn` | 47 | 282 | 0.88 | 0.5995 | 169 | 1.22x |
| `lina_reverse` | 44 | 264 | 0.96 | 0.6540 | 173 | 1.24x |
| `dreadnot` | 56 | 336 | 0.75 | 0.5109 | 172 | 1.24x |
| `porkking` | 58 | 348 | 0.74 | 0.5041 | 175 | 1.26x |
| `gargantua` | 52 | 312 | 0.84 | 0.5722 | 179 | 1.29x |
| `leviathan` | 48 | 288 | 0.92 | 0.6267 | 180 | 1.29x |
| `gatekeeper` | 56 | 336 | 0.80 | 0.5450 | 183 | 1.32x |
| `storm` | 55 | 330 | 0.83 | 0.5654 | 187 | 1.35x |
| `hollowwarden` | 48 | 288 | 0.99 | 0.6744 | 194 | 1.40x |
| `forge_crimson_hornet` | 34 | 204 | 1.10 | 0.7493 | 153 | 1.10x |
| `forge_broodmother_widow` | 34 | 204 | 1.16 | 0.7902 | 161 | 1.16x |
| `forge_scarab_juggernaut` | 34 | 204 | 1.22 | 0.8311 | 170 | 1.22x |

- **Wave 4 Verification Artifacts:** `pipeline/visual_qa/wave4_sandbox_armory.png`, `pipeline/visual_qa/wave4_sandbox_ronin_real.png`, `pipeline/visual_qa/wave4_live_frost_active.png` (`0` console errors / `0` warnings).
- **Automated Verification:** `tests/wave4_scale_sockets_countdown_ik.test.mjs` (`6/6 PASS`), `tests/wave2_combat_scale_socket_telegraph.test.mjs` (`6/6 PASS`), `verify_38deg_projection_unity.mjs` (`9/9 PASS`, `maxErr=0.000e+0`), `check_lean_budgets.mjs` (`ok: true`), `npm run lint` PASS.

---

## 9. Wave 6 of 6 — 3-Authority Skill Unification, D2R Opening Cinematic Polish & `CREATOR_PROPOSAL` Sign-Off Packet

- **3-Authority Split Enforced:**
  1. `.github/skills/anvil2d-master-art-department/` = **HOW** (concise `SKILL.md` + 6 focused reference files; historical reference archives retained untouched).
  2. `pipeline/ART_LEDGER_COVERAGE_MATRIX.md` + `pipeline/video_lab/VIDEO_FIDELITY_AUDIT.md` = **WHAT** evidence proved & staged `CREATOR_PROPOSAL` ledger.
  3. `pipeline/AUTONOMOUS_AAA_WORKPLAN.md` = **WHAT** gets built and verified next (CMP DAG).
- **Epistemic Honesty Locks:** Ansenjeo (*Unlit Night*) clips = **`NOT_MOUNTED_ON_DISK`**; D2 (2000), WoW, PoE1, PoE2, WC3, SC2 = **`VIDEO_NOT_UPLOADED_ON_DISK`**; unverified artwork dates, D2R ROTW tuning, and WoW SoD phase scripts explicitly labeled **`UNVERIFIED`**.
- **D2R Opening Cinematic Upgrades (`src/game/cinematics_tutorial.mjs`):**
  - Wave 2 `#03060a` opaque silhouette backing (`0.95`) applied consistently across Shots 1, 2, and 3.
  - `shot_2_happi_searches`: warm overhead lone torch/lantern pool contrast carving Happi from cool indigo dusk (`D2R part3-part1 @ 01:52.5`).
  - `shot_3_fall_into_hole`: `0.35–0.55s` diegetic brazier charge-up anticipation (`p ∈ [0.58, 0.84]`) warming buried Citadel braziers + crisp `1–2` frame impact flash → `#030408` black cuts (`D2R part6 @ 01:00–02:00`).
  - `shot_4_citadel_arrival`: dark foreground obsidian archway framing toward rhythmic wind-swaying crimson heraldic banners + twin brazier charge-up halos (`D2R part5-part1 @ 01:40`).
- **233-Item Lore Audit (`src/shared/kizuna_item_lore_233.mjs`):**
  - Verified `233/233` match `MASTER_233_ITEMS_CATALOG` (`0` missing, `0` extra, `0` mutated DB IDs/stats, `0` invalid `MATERIAL_LIBRARY_23` IDs).
  - `99/99` `boss_signature_chain` items populate full 6-link chain (`bossId -> bossHistory -> faction -> location -> worldEvent -> itemAbilityChain`); `134/134` non-boss items populate grounded `creator` / `historicalOwner` / `craftGuild` / `worldContext`.
  - Breakdown: `CANON_ANCHORED: 38`, `CREATOR_PROPOSAL: 195`.

### Consolidated `CREATOR_PROPOSAL` Approval Checklist (Staged — Zero Canon Overwritten)

| Proposal Domain | Scope / Location | Status | Creator Decision Needed |
|---|---|---|---|
| **Item Lore Proposals (195 items)** | `src/shared/kizuna_item_lore_233.mjs` (`loreStatus: 'CREATOR_PROPOSAL'`) | `STAGED` | Approve/edit faction links, artisan lineages, and historical owners |
| **Civilizations & 5-Era Timeline** | `src/shared/kizuna_worldbuilding_proposals.mjs` (6 factions, 5 eras, 30 boss histories) | `STAGED` | Confirm canonical naming of Era II *"The Silent Thaw"* & faction titles |
| **Environmental Easter Eggs (12+)** | `kizuna_worldbuilding_proposals.mjs` (12) + `universe_art_bible.mjs` (`WORLD_EASTER_EGGS`, 4) + proposed Citadel bell/chiming-tile echoes & dry-stone masons' marks (`CREATOR_PROPOSAL`) | `STAGED` | Select which subtle observation-rewarding props enter live biome kits |
| **Reversible Art Candidates** | `pipeline/CREATOR_COLD_TEST_NOTES.md` (`vfx_fireball`: `KEEP CANDIDATE`; Start Screen `MODE: CANDIDATE` P0 shader) | `STAGED` | Confirm promotion from Candidate to Canonical Baseline |
| **Naming Review** | `SevF` hero variant (`PENDING_CREATOR_NAMING_DECISION`) | `OPEN` | Decide final canonical display name |
| **Future Anvil2D Combat Primitives** | Pillar LoS safe wedge, Interactive gong/bell interrupt, crumbling rim tiles, tethered shield pylons | `PROPOSED` | Prioritize for post-Wave-6 milestone |
