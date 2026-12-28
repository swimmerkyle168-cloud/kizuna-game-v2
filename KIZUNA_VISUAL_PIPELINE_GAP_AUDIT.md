# KIZUNA Visual Pipeline Gap Audit

**Scope:** Evidence-grounded code and live-screenshot audit of KIZUNA’s rendering, art bible, shaders, terrain generation, 3D scenes, title screen, opening cinematics, VFX/telegraphs, and Forge pipeline.  
**Live Screenshot Evidence Inspected:**
- `pipeline/video_qa_captures/01_live_wave1_normal.png`
- `pipeline/video_qa_captures/04_sandbox_wobble_a01.png`

---

## 1. Executive Summary of Root Causes

KIZUNA currently looks oppressive, nearly pitch-black, rigidly grid-locked, and visually repetitive from Frame 1—not by accident, but because **five independent subsystems independently hard-clamp darkness, suppress green/living hue saturation, tile rectangular grids, and force nocturnal lighting** even on surface openings and early encounters.

---

## 2. Live Screenshot Evidence Breakdown

### 2.1 `pipeline/video_qa_captures/01_live_wave1_normal.png`
1. **Pitch-Black Void Floor & Walls:** Outer arena (`#060911`) and walkable tiles (`#0a0f1c`) collapse together into nearly indistinguishable midnight navy, eliminating sunlit warmth, spatial landmarks, and narrative wonder.
2. **Rigid Rectangular Tile Grid & Corner Text Artifacts:** Faint straight grid strokes (`#131c31`) cut uniformly across the floor while literal ASCII bracket markers (`[#]`) sit unblended in corners like unstyled terminal debug borders.
3. **Flat Translucent Purple Decals:** Ground effect/telegraph rings render as flat, low-craft translucent lavender discs stacked over/around Happi without structural inner warning contrast, directional ticks, or environmental grounding.
4. **Canonical Identity Regression in Live UI:** Top-left HUD still prints **`SEV · BASE FORM`** and Dacer/UI banner strings still reference **`"to Sev"`** instead of canonical **`HAPPI`**.

### 2.2 `pipeline/video_qa_captures/04_sandbox_wobble_a01.png`
1. **Void Float & Missing Atmospheric Grounding:** Boss/mob meshes float above sparse black/navy grid cells (`#000`–`#050811`) with thin, disconnected contact shadows rather than sitting on believable textured soil/stone with bounce-tinted ground occlusion.

---

## 3. Module-by-Module Technical Audit

### 3.1 `src/game/one_lens_direction.mjs` (Lines 10–16)
- **Verified Code State:** `ONE_LENS_VALUE_LADDER.floor` globally enforces `{ minValuePct: 8, maxValuePct: 22, maxSatPct: 25 }` across every floor in the entire game; `uiChrome` enforces flat `#0b0b0f` obsidian chrome everywhere.
- **Root Impact:** Makes a sunlit opening meadow or airy Citadel courtyard mathematically illegal under the value ladder.
- **Required Fix:** Parameterize `ONE_LENS_VALUE_LADDER` by **`progressionStage` (`0` through `4`)** so Stage 0 allows `30%–46%` daylight floor luminance and `28%–45%` warm grass/stone saturation while preserving `>= 22%` actor separation and `80%–100%` peak projectile/telegraph prominence.

### 3.2 `src/shared/universe_art_bible.mjs`
- **Verified Code State:** `UNIVERSE_BIOME_BIBLE` defines 5 biomes (`obsidian_courtyard`, `amber_hive`, `sunken_foundry`, `briar_abyss`, `astral_sanctum`) all tuned to nocturnal low values (`#182030`–`#2c3850` etc.) and explicitly labels Wave 1 `'torchlit nocturnal sanctuary'`. Zero `surface_sunlit` stage, zero narrative light curve, zero daylight ambient/sky presets.
- **Required Fix:** Add `PROGRESSION_LIGHT_STAGES` (`stage0_sunlit_living`, `stage1_twilight_unease`, `stage2_citadel_wonder`, `stage3_blighted_depths`, `stage4_earned_abyss`) plus biome-calibrated daylight/twilight/lantern bounce tokens (`sunKeyHex`, `skyFillHex`, `shadowFloorHex`, `materialBankHint`).

### 3.3 `src/shared/webgl_ascii_shader.mjs` (Lines 19–21, 234–300, 697–699, 745, 779)
- **Verified Code State:**
  - **Lines 19–21:** Procedural glyph strip contains only **14 static glyphs** (`'  ·:;+=#▓|/\\-_'`). Living organic foliage, grass blades, flowing ripples, and cosmic starlight motifs all collapse into boxy `+`, `=`, `#`, `▓`.
  - **Lines 234–300:** `createProceduralPbrMaps` generates an identical repeating `4×4` rectangular brick pattern and uniform 4-strip timber planks.
  - **Lines 697–699:** `centerDepth >= 0.992 && lum < 0.022` hard-snaps sky/distant backdrop directly to `uShadowFloorColor` (default `#030408`).
  - **Line 745:** Explicit `greenExcess` attenuation dampens vibrant green channels—actively strangling sunny foliage, moss, and emerald biomes.
  - **Line 779:** Multiplies final shaded dark floors by `uShadowFloorColor * 0.65`, crushing shadows into dead `#020305` soot.
- **Required Fix:**
  - Expand procedural strip texture to the **48-glyph 4-bank calligraphic strip atlas** (Architectural Stone/Metal, Living Foliage, Water/Mist, Astral/Rune) preserving O(1) single-sample lookup and `1,152,000` cells/frame @ 60 FPS.
  - Replace repeating 4×4 brick map with seeded asymmetric flagstone/organic soil noise + organic timber grain.
  - Remove `greenExcess` color-crushing choke and `#030408 * 0.65` black crush; drive `uShadowFloorColor` and atmospheric sky-depth gradient cleanly from the active `PROGRESSION_LIGHT_STAGES` uniform.

### 3.4 `src/shared/ascii_material_shaders.mjs` (Lines 681–682 — Confirmed Runtime Bug)
- **Verified Code State:** `sampleWindField2D` returns `{ vx, vy, gust }`, but `sampleWindWaveGrassGlyph` (lines 681–682) reads **`w.dx`**, evaluating `swayX = NaN` and freezing or corrupting procedural foliage sway!
- **Required Fix:** Patch `w.dx -> w.vx`, add unit test verification in `tests/`, and couple wind phase smoothly into sunlit grass/reed clusters.

### 3.5 `src/shared/three_world_scenes.mjs` (Lines 290–396, 1796–1797, 3736)
- **Verified Code State:**
  - All 5 `BIOME_3D_PALETTES` force nocturnal dark fog (`0x080c15`, `0x0e0a06`, `0x0c0908`, `0x070d0e`, `0x090814`), low-albedo stone (`0x253044`..`0x382c21`), and `shadowFloorHex: '#030408'`.
  - Line 3736 (`renderArenaBiome3D`): `dimMult` barely varies (`0.96–1.12`) and keeps `moonDir` (`0xfff2d6`) rather than true golden Sun key + bright sky-blue hemisphere fill for Surface / Stage 0–1 arenas.
- **Required Fix:** Introduce `Stage 0` & `Stage 1` 3D scene rigs (`renderLivingSurfaceScene3D` / parameterized `BIOME_3D_PALETTES` with `sunDir`, `skyHemiLight`, asymmetric boulder/tree/ruin clusters, atmospheric mist horizons, and chromatic shadow floors).

### 3.6 `src/game/lighting_shadow_engine.mjs`
- **Verified Code State:** Lantern falloff assumes near-zero base ambient outside a tight player radius, reinforcing tunnel-vision darkness even in open-sky biomes.
- **Required Fix:** Support **Stage-Driven Base Skylight + Source-Driven Local Lights** (`SUN`, `DUSK`, `FIRE`, `RUNE`, `PORTAL`): Stage 0–1 illuminate open floors with broad sky/sun directional light + soft contact bounce shadows; Stage 2–4 scale local lantern contrast gracefully without turning unlit corners into flat `#000000`.

### 3.7 `src/game/terrain_arena_system.mjs` (Lines 908–1059, 1226–1267)
- **Verified Code State:**
  - `getTiledBiomeFloorChunk` (1226–1267) stamps uniform `rowH × colW` rectangular bricks.
  - `getHdAsciiObstacleStamp` paints vertically symmetrical pillars; `generateBiomeObstacles` (908–1059) places concentric symmetrical ellipses around center.
- **Required Fix:** Implement **Voronoi/jittered polygon stone flags**, soft multi-wash Frankenthaler floor transitions (moss/soil/flagstone seams), asymmetric clustered ruin/tree/boulder placement (respecting walkable collision bounds & 38° projection unity), and sparse Eddy Cobiness-inspired wind-grass clusters.

### 3.8 `src/game/contracts.mjs` (Lines 87–138)
- **Verified Code State:** `CITADEL_BIOMES` hardcodes `bgHex: '#060911'`, `floorHex: '#0a0f1c'`, `gridLineHex: '#131c31'` across biomes.
- **Required Fix:** Update `CITADEL_BIOMES` colors per progressive darkness stage (giving `Stage 0` Calibration & W1–W7 warmer weathered sky-lit limestone `#233044` / moss seams, `W8–W13` luminous honey-amber `#3d2b16`, `W14–W20` oxidized teal forge slate `#1c323a`, `W21–W27` sunken spruce/emerald `#162d28`, `W28–W31` deep cosmic plum `#19152e`) while keeping walkable floor contrast calm.

### 3.9 `src/game/title_citadel_scene.mjs` (Lines 1158–1295)
- **Verified Code State:** Hardcodes midnight ambient `[0.036, 0.052, 0.098]` and nocturnal `BIOME_FOG_RGB`, presenting KIZUNA as a black-void horror title immediately on page load.
- **Required Fix:** Re-light Title Citadel Scene as **Golden Dawn / Gathering Horizon Mist** behind the Five-Sign Citadel Threshold: warm sunrise gold skimming ancient mossy Citadel spires framed by cool sapphire mist and living swaying foreground grass—preserving strict **t=0s vs t=3s pixel-locked static architecture** (`visual-qa-verification` contract).

### 3.10 `src/game/cinematics_tutorial.mjs` (Lines 162–223, 683–960)
- **Verified Code State:** Beat 1 (`SAHRA'S VANISHING`) drops immediately into `#060a13` freezing midnight with snowflakes and crescent moon before the player ever experiences Sahra's joyful sunlit home!
- **Required Fix:** Re-paint Beats 1–4 across the earned progression arc:
  - Beat 1 (`0–180f`): **Sunlit Meadow & Home** -> subtle astral fissure steals Sahra -> crimson ribbon remains on sunlit grass (`Stage 0`).
  - Beat 2 (`180–360f`): **Dusk Gathering Wind** -> shadows lengthen across ancient cracked stone (`Stage 1`).
  - Beat 3 (`360–540f`): **Subterranean Strata Plunge** -> sunlit roots -> limestone -> ancient bronze -> chasm (`Stage 1 -> Stage 2`).
  - Beat 4 (`540–720f`): **Citadel Mirror Gate** -> awe-inspiring misty sanctuary lit by sky-shaft & warm braziers (`Stage 2`).
  - Preserve `Space`/`Escape` instant skip and `prefers-reduced-motion: reduce` guarantees.

### 3.11 `src/game/arena_renderer.mjs`, `src/shared/ascii_rasterizer_128.mjs`, `src/forge/materials_vfx.mjs`
- **Verified Code State:**
  - `arena_renderer.mjs`: Renders literal `[#]` corner stubs, uniform faint rectangular grid tiles, flat purple aura blobs (`01_live_wave1_normal.png`), and stale `SEV` UI/dialogue references.
  - `ascii_rasterizer_128.mjs`: Supports sprite RLE caching cleanly (`<= 128` bitmaps, `48 MB` cap) but lacks bright-stage dark-skirt halo helper for projectiles/telegraphs on Stage 0–1 daylight floors.
  - `materials_vfx.mjs`: Material previews sit on near-black `#050508` backgrounds without directional sky/key contrast, and VFX rings use flat low-craft alpha fills instead of crisp engraved wavefront rings.
- **Required Fix:**
  - Purge all `SEV` UI/dialogue text leaks (`-> HAPPI`); remove `[#]` debug brackets; replace flat purple blobs with crisp concentric Warning/Lock/Active telegraph rings featuring dark outer contrast skirts (`Stage 0–4` legibility); render static offscreen biome floor cache with organic Frankenthaler gradients + asymmetrical stone slabs.
  - Keep `p95 <= 16.67 ms` (`60 FPS`), zero `ctx.filter` / `shadowBlur` in the hot loop, zero per-frame allocations.

---

## 4. Non-Negotiable Regression Guardrails

1. **SHA-256 Locked Assets Untouched:** `ronin`, `brinebeard`, `frost`, `lina_reverse`, `vespa`, `moonhowl`, and `CORE` packs remain byte-for-byte locked.
2. **Held Content Untouched:** `Storm Sovereign` (`stormpeak_tbd`) stays `maxPerRun: 0` (`EXCEL_SLOT_TBD`).
3. **38° Projection Unity:** All terrain geometry, obstacle bounds, hero/boss grounding shadows, projectiles, and telegraphs flow strictly through `projection_38deg.mjs`.
4. **Budget Unity:** `1,152,000` WebGL micro-ASCII cells/frame, `KpackStreamer` LRU bounds (`<= 128` bitmaps / `48 MB`), `2.0 ms/flush` raster cap, and weak integrated GPU `60 FPS` verified by `check_lean_budgets.mjs` and live captures.
