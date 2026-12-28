# Anvil2D Art & Engine Repair Worklist — First Implementation Batch & Flash-Lite Task Contracts

> **Scope:** Actionable dependency-aware implementation worklist connecting validated Art Ledger findings (`v2.0.0-art-baseline`) directly to **Product A (KIZUNA Complete Edition)** and **Product B (Anvil2D Creator Engine)**. Strictly preserves all existing Forge/Sandbox creator tools, SHA-256 locked bosses, Frost's Ice Maiden ownership, and `1,152,000` ASCII cells/frame.  
> **Companion Worklist:** Extends `pipeline/FLASH_LITE_ART_REPAIR_WORKLIST.md` (`FL-ENV-01..03`) without duplicating task IDs.

---

## 1. Priority Implementation Batch (First 6 Core Targets)

### `ENG-ASCII-128` — Expand GPU Micro-ASCII Shader from 14 Glyphs to 128-Glyph Material-Aware Painterly Atlas *(STATUS: IMPLEMENTING NOW)*
- **PRODUCT:** Product A (KIZUNA) + Product B (Anvil2D Creator Engine — Forges, Sandbox, World Scenes)
- **ART_LEDGER_RECORD_ID:** `AL-ASCII-01`, `AL-ART-01` (Paul Klee / Alma Thomas / Joan Mitchell), `AL-VID-01` (`d2r_part6_grid.jpg`, `step_1223_grid.jpg`)
- **PRIORITY:** `P0`
- **EXACT_FILES:** `src/shared/webgl_ascii_shader.mjs`, `tests/webgl_ascii_128_atlas.test.mjs`
- **EXACT_FUNCTIONS:** `ASCII_ATLAS_PRESETS`, `createAsciiGlyphAtlas`, `ASCII_POST_FRAGMENT_SHADER`, `createWebglAsciiRenderer`
- **DEPENDENCIES:** None (shared foundation)
- **CURRENT_DEFECT:** `ASCII_GLYPH_COUNT = 14` renders stone, metal, cloth, wood, foliage, fire, water, and crystal with identical repetitive characters; `greenExcess` dampens natural greens to mud; shadow floor clamps near dead `#030408`.
- **ROOT_CAUSE:** Single 14-glyph horizontal luminance ramp + aggressive green channel suppression + luminance-only glyph index selection.
- **IMPLEMENTATION_STEPS:**
  1. Add `ASCII_ATLAS_PRESETS` supporting `14`, `32`, `64`, `128` (default), and `256` glyphs arranged in an **8-bank × 16-glyph 2D atlas texture** (zero extra draw calls; 1-tap `NearestFilter` in rest zones, 2×2 supersampling on focal silhouettes).
  2. Define 8 distinct painterly material banks: **Bank 0 Stone/Masonry**, **Bank 1 Wood/Timber**, **Bank 2 Forged Metal/Armour**, **Bank 3 Fabric/Cloth**, **Bank 4 Foliage/Fur/Organic**, **Bank 5 Crystal/Glass**, **Bank 6 Fire/Ember/Arcane**, **Bank 7 Water/Ice** — each containing value, curvature, hatching, stippling, and directional contour glyphs.
  3. Select bank & glyph deterministically in GLSL from **chroma/hue signature + surface normal/gradient orientation + local curvature + luminance + deterministic world-coherent spatial jitter** (zero random flicker during camera motion!).
  4. Remove `greenExcess` mud desaturation and replace dead `#030408` shadow crush with chromatic shadow preservation while preserving `TARGET_MICRO_ASCII_CELLS = 1152000`.
- **EXPECTED_VISUAL_RESULT:** Stone shows fractured masonry hatching, foliage shows organic leaf strokes in sunlit greens, metal/crystal glint with diagonal/angular facets, fire curls turbulently, and zero repetitive vertical stripes appear across floors.
- **TEST_COMMAND:** `node --test tests/webgl_ascii_128_atlas.test.mjs && node scripts/verify_38deg_projection_unity.mjs`
- **VIDEO_TEST:** Live headless Chromium capture of Title Screen & Wave 1 (`FINAL_ASCII` pass) verifying crisp material separation and zero console errors.
- **PASS_CRITERIA:** All unit tests pass; `totalCells >= 1,152,000`; zero WebGL shader compile errors; visually verified distinct glyph banks on stone/foliage/fire/metal.
- **ROLLBACK:** Pass `atlasSize: 14` to `createWebglAsciiRenderer` or revert `src/shared/webgl_ascii_shader.mjs`.
- **NEXT_ACTION:** Verify in browser cold test, then promote to Gate G14 review.

---

### `ENG-ENV-CLEAN` — Fix `NaN` Wind-Wave Grass Bug & Remove Literal `'[#]'` Map-Editor Bracket Walls *(STATUS: IMPLEMENTING NOW)*
- **PRODUCT:** Product A + Product B
- **ART_LEDGER_RECORD_ID:** `AL-VID-01` (`step_1219_grid.jpg`, `step_1223_grid.jpg`), `FL-ENV-02`, `FL-ENV-03`
- **PRIORITY:** `P0`
- **EXACT_FILES:** `src/shared/ascii_material_shaders.mjs`, `src/game/terrain_arena_system.mjs`
- **EXACT_FUNCTIONS:** `sampleWindWaveGrassGlyph` (`ascii_material_shaders.mjs:677–688`), `renderArenaTerrainBase` (`terrain_arena_system.mjs:1388, 1557, 1572`)
- **DEPENDENCIES:** None
- **CURRENT_DEFECT:** `sampleWindWaveGrassGlyph` reads `w.dx` (always `undefined` because `sampleWindField2D` returns `w.vx / w.vy`), producing `swayX = NaN` and erasing all living meadow/courtyard wind-grass tufts; arena ramparts stamp literal `'[#]'` text strings.
- **ROOT_CAUSE:** Property name typo (`w.dx` vs `w.vx`) + placeholder bracket strings left in wall fallback loop.
- **IMPLEMENTATION_STEPS:**
  1. Replace `w.dx` with `w.vx` in `sampleWindWaveGrassGlyph` and guard against non-finite inputs.
  2. Replace literal `'[#]'` / `'[:]'` strings in `terrain_arena_system.mjs:1388, 1415, 1416, 1557, 1572` with sculptural architectural masonry cap motifs (`'╦▓╦'`, `'▓╬▓'`, `'║▓║'`).
- **EXPECTED_VISUAL_RESULT:** Wind-reactive grass tufts sway smoothly across lush arenas and zero raw bracket tokens (`[#]`) appear on walls or columns.
- **TEST_COMMAND:** `node --test tests/webgl_ascii_128_atlas.test.mjs` (includes finite `swayX` assertion + source hygiene check).
- **VIDEO_TEST:** Verified live in Wave 1 gameplay capture.
- **PASS_CRITERIA:** `Number.isFinite(sampleWindWaveGrassGlyph(...).swayX) === true` and `0` occurrences of `'[#]'` rendered on live arena walls.
- **ROLLBACK:** Revert `ascii_material_shaders.mjs` & `terrain_arena_system.mjs` hunks.
- **NEXT_ACTION:** Pair with `FL-ENV-01` modular 3D Citadel component assembly.

---

### `ENG-HAPPI-LOCO` — Fix Happi Foot-Sliding, Add Ribcage Breathing, Weight Lean & Velocity-Driven Secondary Cloak/Sash Motion *(STATUS: IMPLEMENTING NOW)*
- **PRODUCT:** Product A (KIZUNA) + Product B (Anvil2D Hero Rig)
- **ART_LEDGER_RECORD_ID:** `AL-VID-01` (`ancients_ww_leap_consec.jpg`), `AL-CRAFT-01` (`character_equipment_construction.md`), `AL-GENRE-01` (`anime_light_novel_art.md` Kyoto Animation / Ghibli secondary cloth)
- **PRIORITY:** `P0`
- **EXACT_FILES:** `src/game/hero_avatar_rig.mjs`, `tests/hero_locomotion_fidelity.test.mjs`
- **EXACT_FUNCTIONS:** `computeGroundedHeroKinematics` (new pure zero-GC helper), `drawBackAppearanceLayer`, `renderHeroAvatarRig`
- **DEPENDENCIES:** None
- **CURRENT_DEFECT:** Hero walk uses wall-clock `tTime * 0.24` sine bounce regardless of actual movement speed (causing visible ice-skating when starting/stopping), idle breathing barely registers, and `drawBackAppearanceLayer` (cloak/scarf) is not driven by real velocity-lagging damped spring physics during live `renderHeroAvatarRig`.
- **ROOT_CAUSE:** Decoupled wall-clock phase instead of world-distance stride accumulator + missing damped velocity-trail spring state on hero cloak/sash.
- **IMPLEMENTATION_STEPS:**
  1. Implement pure, zero-GC `computeGroundedHeroKinematics(player, animState, tTime, out)` advancing `walkStrideDist` strictly from actual displacement (`Math.hypot(vx, vy)`) with planted double-support foot contact pauses, subtle ribcage vertical/chest breathing curve (`0.55Hz` organic inhale/exhale) in IDLE, directional velocity lean + turn banking during WALK/DASH, and damped 2nd-order cloak/sash drag (`cloakLagX`, `cloakLagY`, `cloakRipple`) responding to acceleration and braking overshoot.
  2. Wire `drawBackAppearanceLayer` cleanly behind the hero body sprite in `renderHeroAvatarRig` using the live damped cloak lag vector (zero heap allocations in hot loop).
  3. Add unit tests verifying zero foot-phase advance at speed `0`, exact stride lock proportionality to speed, smooth braking cloak overshoot, and organic idle breathing amplitude.
- **EXPECTED_VISUAL_RESULT:** Happi visibly breathes while standing still, plants footsteps cleanly in sync with movement speed with zero skating, leans into turns/dashes, and trails a softly billowing cloak/sash that overshoots naturally when stopping.
- **TEST_COMMAND:** `node --test tests/hero_locomotion_fidelity.test.mjs`
- **VIDEO_TEST:** Record live Wave 1 movement/turn/stop/dash `.webm` clip in Playwright and inspect motion smoothness.
- **PASS_CRITERIA:** Unit tests pass + visible breathing, grounded footsteps, and trailing cloak motion in live browser capture.
- **ROLLBACK:** Revert `src/game/hero_avatar_rig.mjs`.
- **NEXT_ACTION:** Extend same grounded locomotion + secondary cloth spring to Ronin (`ENG-RONIN-01`).

---

### Queued Next-Batch Atomic Tasks (Post-Verification Scaling)

| Task ID | Target | Product | Art Ledger Ref | Exact Files | Core Deliverable |
|---|---|---|---|---|---|
| **`ENG-RONIN-01`** | Ronin Sword Choreography & Contact | A + B | `AL-GENRE-01` (`wuxia_research.md`), `AL-ARPG-01` (`KIZ-RONIN-SWORD`) | `src/game/boss_director.mjs`, `src/game/arena_renderer.mjs` | 5-beat *wuxia* coil→burst→hitstop→settle + 2-frame impact flash + swept arc sync (preserving SHA-256 `ronin.kpack.json`) |
| **`FL-ENV-01`** | Citadel 7-Component Modular Assembly | A + B | `AL-WORLD-01` (`MODULAR_ENVIRONMENT_ASSET_LIBRARY.md`) | `src/engine/three_world_scenes.mjs`, `src/forge/kizuna_modular_part_kit.mjs` | Replace flat courtyard props with modular plinths, fluted columns, keystoned arches, cast-bronze gate, worn stairs, braziers, radial flagstones |
| **`ENG-PROJ-01`** | Fireball Combustion + Floor Bounce | A + B | `AL-ARPG-01` (`D2-SORC-FIREBALL`, `KIZ-FIREBALL`) | `src/game/material_ascii_vfx.mjs`, `src/game/arena_renderer.mjs` | Velocity-aligned turbulent combustion Fireball with dark-amber snow-readable rim + traveling warm floor light pool |
| **`ENG-PROJ-02`** | Meteor Storm & Frost Blizzard `heightZ` | A + B | `AL-ARPG-01` (`D2-SORC-METEOR`, `D2-SORC-BLIZZARD`) | `src/game/material_ascii_vfx.mjs`, `src/game/arena_renderer.mjs` | Staggered falling sky boulders / ice needles descending along `heightZ` onto locked `38°` floor rings |
| **`ENG-PROJ-03`** | Brinebeard Chain Hook & Isoka Bungee Gum | A + B | `AL-ARPG-01` (`KIZ-BRINEBEARD-HOOK`, `KIZ-ISOKA-BUNGEEGUM`) | `src/game/material_ascii_vfx.mjs`, `src/game/boss_director.mjs` | Segmented iron chain-link hook + catenary-to-taut elastic gum ribbon with strain vibration |
| **`ENG-CINE-01`** | Directed Opening Scene (`Stage 0 -> Fall -> Citadel`) | A | `AL-VID-01` (`d2r_part2_grid.jpg`), `AL-GENRE-01` (Ghibli *ma*) | `src/game/cinematics_tutorial.mjs` | Complete camera-directed 4-beat sequence built solely from live modular assets & grounded actor rigs |
