# KIZUNA Art Calibration Plan & Flash-Lite Atomic Worklist

**Purpose:** Define the three mandatory visual calibration anchor scenes, the 6-study visual calibration matrix, the multi-second video cold-test verification protocol, and an unambiguous atomic execution worklist executable cleanly by Gemini Helium and Flash-Lite 3.5 after Planning Mode approval.

---

## 1. Three Mandatory Calibration Scenes

Before touching all 31 campaign waves or Forge screens en masse, calibrate lighting, color, micro-ASCII glyph banks, and combat readability against three reference scenes inside the existing KIZUNA Sandbox / Cold Review harness:

### Scene A — Living Surface World (`Stage 0`: Morning / Golden Sunlit Opening)
- **Visual Goal:** Prove KIZUNA shines as a radiant, inviting, lush living world filled with warmth, breeze, and wonder (Frankenthaler washes, Thomas mosaic shimmer, Mitchell wildflower hues, *Secret of Mana* / *PoE2 Ogham* pastoral glow).
- **Contents:** Asymmetrical sun-warmed limestone path bordered by swaying green grass clusters (`Bank 1` foliage glyphs), dappled canopy shadow (`#1b353b` chromatic slate-teal—NO black crush), meandering sunlit brook (`Bank 2` ripple glyphs), Happi + glowing Sahra Ribbon landmark, plus live combat test orbs/telegraphs confirming **dark-skirt crimson/amber danger pops over bright sunlit turf**.

### Scene B — Mysterious Citadel Discovery (`Stage 2`: Ancient Sanctuary Wonder + Subtle Unease)
- **Visual Goal:** Prove beauty + mystery + ancient mystical sci-fi coexist in awe (Norman Lewis deep Prussian/plum air, Hedda Sterne atmospheric horizon depth, Alex Janvier curvilinear plaza arcs, Jasper Johns bevel relief).
- **Contents:** Monumental mossy basalt Watch-Gate illuminated by cool cyan Five-Sign inlays (`#38bdf8`), warm flickering wall braziers (`#ff9c42`), an overhead daylight sky-shaft cutting indigo mist, asymmetric cracked flagstones (`Bank 0` stone glyphs), and Dacer’s engraved threshold stone.

### Scene C — Earned Corrupted Abyss (`Stage 3 -> 4`: Blighted Trench / Astral Climax)
- **Visual Goal:** Prove darkness feels **earned, ominous, textured, and readable** without collapsing back into `#030408` black screens.
- **Contents:** Sunken verdigris steel and damp oak transitioning into cosmic violet Astrolabe stone (`Bank 3` star/crystal glyphs), poisoned olive/amber spore clusters bleeding into rich plum-indigo mist, radiant tarnished-gold filigree highlights, and crisp telegraphed boss barrage readability at full combat density.

---

## 2. Six-Study Calibration Matrix

| Study ID | Domain Focus | Key Critique Questions | Quantitative Pass Target |
|---|---|---|---|
| **CAL-01** | **Environments & Terrain** | Are uniform brick/ellipse grids gone? Do warm/cool transitions bleed organically without `#030408` voids? Does wind sway smoothly (`w.vx`)? | Zero `4×4` rectangular tile stamps; 0 `NaN` wind frames; stage luminance matches target (`Stage 0: 30–46%`, `Stage 2: 18–30%`, `Stage 4: 12–22%`). |
| **CAL-02** | **Character & Silhouette** | Does Happi stay unmistakable in bright meadow, warm brazier light, and indigo abyss? Are shadows grounded (`04_sandbox_wobble` fix) and all `SEV` strings purged? | Minimum `>= 22%` actor-to-floor value delta or crisp contour separation; zero `SEV` strings in UI/HUD; grounded shadow radius matches `38°` projection. |
| **CAL-03** | **Boss Encounter & Telegraphs** | Do protected SHA-256 bosses retain canonical silhouette? Do crisp dual-ring engraved telegraphs replace ugly flat purple circles (`01_live_wave1_normal.png`)? | 100% `verify_38deg_projection_unity.mjs` pass; immediate telegraph despawn on `RECOVERY`; 0 HUD `[#]` stubs. |
| **CAL-04** | **Projectile & Impact Clarity** | Are projectiles effortlessly trackable against both sunlit Stage 0 grass AND dark Stage 4 astral floors? | Incandescent core (`>= 85%` lum) + chromatic aura + `1–2px` dark contrast skirt visible across all 5 light stages. |
| **CAL-05** | **Item, HUD & Forge Framing** | Do Forge pedestals, Item icons, and Citadel HUD plates carry raking bronze/stone depth without floating in dead black voids? | Zero `#000000` unlit Forge previews; WCAG AA contrast across HUD numbers (`tabular-nums`); `0` `backdrop-filter` or `shadowBlur` regressions. |
| **CAL-06** | **Opening 4-Beat & Title Scene** | Does Beat 1 open in warm sunlit beauty with Sahra before the fissure strikes? Is Title Screen architecture pixel-locked (`t=0s` vs `t=3s`) under Golden Dawn light? | Beat 1 -> Beat 4 colour progression verified frame-by-frame; Title architecture pixel diff = `0px` movement while foliage/particles breathe. |

---

## 3. Video Cold-Test Verification Protocol (Mandatory Multi-Keyframe Gate)

**Single-screenshot inspection is banned.** Every visual milestone runs automated Playwright multi-second captures via headless Chromium (`1600×900` viewport, `NODE_OPTIONS="--max-old-space-size=1536"`) covering:
1. **Title Screen Stability Sequence (`0s -> 3s`, 15 frames):** Confirm golden-dawn lighting, living grass breeze, and 100% locked static Citadel stonework.
2. **Opening 4-Beat Progression Sequence (`Beat 1 -> Beat 2 -> Beat 3 -> Beat 4 -> Wave 1`):** Capture 4 keyframes per beat + active `Space` skip test verifying zero desync.
3. **Scene A / B / C Combat Sequences (`idle -> wind sway -> dash -> telegraph windup -> projectile volley -> impact -> recovery`):** Inspect all 3 shader passes (`uPassMode = 0 FINAL_ASCII`, `1 LIT_3D_PBR`, `2 NORMALS_AND_DEPTH`) and `?dev=1` `KeyH` hitbox alignment overlays.
4. **Performance Telemetry Check:** Verify sustained `>= 60 FPS` (`p95 frame time <= 16.67 ms`) with zero `ctx.getImageData`, `shadowBlur`, or heap climb across 60s soak.

---

## 4. Flash-Lite 3.5 Atomic Execution Worklist

> Execution Order: `ART-01` -> `ART-02` -> (`ART-03` || `ART-04`) -> (`ART-05` || `ART-06`) -> (`ART-07` || `ART-08`) -> (`ART-09` || `ART-10`) -> `ART-11` -> `ART-12`.

---

### `ART-01` — Stage-Parameterized Living Colour Bible & Value Ladder
- **TASK_ID:** `ART-01`
- **EXACT_FILES:** `src/shared/universe_art_bible.mjs`, `src/game/one_lens_direction.mjs`, `src/game/contracts.mjs`
- **EXACT_FUNCTIONS:** `UNIVERSE_BIOME_BIBLE`, `PROGRESSION_LIGHT_STAGES` (new), `ONE_LENS_VALUE_LADDER`, `getValueLadderForStage` (new), `CITADEL_BIOMES`
- **CURRENT_VISUAL_DEFECT:** `ONE_LENS_VALUE_LADDER.floor` globally locks `minValuePct: 8, maxValuePct: 22`; `CITADEL_BIOMES` forces `#060911`/`#0a0f1c`; `UNIVERSE_BIOME_BIBLE` has zero sunlit stage.
- **CANONICAL_LORE_SOURCE:** `KIZUNA_ORGANIC_ASCII_ART_DIRECTION.md` §1 (`Stage 0 -> Stage 4`), `docs/KIZUNA_NARRATIVE_BIBLE.md`
- **REQUIRED_ART_DIRECTION:** Define 5 progression stages (`stage0_sunlit_living` through `stage4_earned_abyss`) with chromatic shadow tints (`#1b353b`..`#100f22`), daylight/twilight/sanctuary sky fills, and calm floor value bounds (`Stage 0: 30–46%`) keeping `>= 22%` actor separation.
- **IMPLEMENTATION_STEPS:**
  1. Export `PROGRESSION_LIGHT_STAGES` from `src/shared/universe_art_bible.mjs` with deterministic hex/RGB light, skyFill, sunKey, shadowFloor, and floorValueBand fields.
  2. Add `getValueLadderForStage(stageId)` in `src/game/one_lens_direction.mjs` defaulting safely for existing callers while allowing Stage 0–4 calibration.
  3. Update `CITADEL_BIOMES` in `src/game/contracts.mjs` so each biome wave tier maps to its earned stage palette (`W1–7` Stage 2 weathered sky-lit stone `#233044`, `W8–13` warm amber `#3d2b16`, `W14–20` oxidized teal `#1c323a`, `W21–27` sunken emerald `#162d28`, `W28–31` astral plum `#19152e`) plus a `surface_meadow` preset for Scene A & Beat 1.
- **EXPECTED_RENDER:** Biome config lookups return vibrant Stage 0 daylight palettes and rich multi-temperature Citadel/abyssal palettes with zero `#030408` defaults.
- **VIDEO_TEST:** Run Scene A/B/C harness check verifying color tokens load across Wave 1, Wave 14, and Wave 28.
- **PASS_CRITERIA:** Unit tests assert Stage 0 floor value `30–46%`, zero `#000000`/`#030408` shadow floors, and backward-compatible exports.
- **PERFORMANCE_CRITERIA:** Pure static config lookup (`0 ms` runtime overhead, zero allocations).
- **ROLLBACK:** Revert changes to the 3 config modules via git checkout.
- **DEPENDENCIES:** None.

---

### `ART-02` — Fix `w.dx` -> `w.vx` Wind Bug & Wind Field Unit Verification
- **TASK_ID:** `ART-02`
- **EXACT_FILES:** `src/shared/ascii_material_shaders.mjs`, `tests/ascii_wind_shader.test.mjs` (new)
- **EXACT_FUNCTIONS:** `sampleWindWaveGrassGlyph`, `sampleWindField2D`
- **CURRENT_VISUAL_DEFECT:** `sampleWindWaveGrassGlyph` (lines 681–682) reads `w.dx` from `sampleWindField2D` which returns `{ vx, vy, gust }`, causing `swayX = NaN`.
- **CANONICAL_LORE_SOURCE:** `KIZUNA_ARTISTIC_INFLUENCE_MATRIX.md` (Jackson Beardy / Eddy Cobiness wind currents), `KIZUNA_VISUAL_PIPELINE_GAP_AUDIT.md` §3.4
- **REQUIRED_ART_DIRECTION:** Living grass, reeds, and canopy leaves must sway gracefully in coherent traveling breeze gusts without `NaN` corruption.
- **IMPLEMENTATION_STEPS:**
  1. Replace `w.dx` with `w.vx` (and `w.dy` if present with `w.vy`) inside `sampleWindWaveGrassGlyph`.
  2. Add unit test file `tests/ascii_wind_shader.test.mjs` using `node:test` asserting `Number.isFinite` and non-zero directional sway across timestamps.
- **EXPECTED_RENDER:** Procedural Canvas2D grass tufts animate smoothly along directional gusts.
- **VIDEO_TEST:** Multi-frame Scene A wind idle capture (`0s -> 2s`) checking grass glyph phase progression.
- **PASS_CRITERIA:** `node --test tests/ascii_wind_shader.test.mjs` passes 100%.
- **PERFORMANCE_CRITERIA:** Zero allocations added in `sampleWindWaveGrassGlyph`.
- **ROLLBACK:** Revert `sampleWindWaveGrassGlyph` change and delete new test file.
- **DEPENDENCIES:** None.

---

### `ART-03` — WebGL2 Micro-ASCII 48-Glyph Material Atlas & Un-Crushed Color Shader
- **TASK_ID:** `ART-03`
- **EXACT_FILES:** `src/shared/webgl_ascii_shader.mjs`
- **EXACT_FUNCTIONS:** `createAsciiGlyphAtlas`, `createProceduralPbrMaps`, WebGL Pass-2 fragment shader (`uShadowFloorColor`, `uStageSaturation`, green/shadow logic)
- **CURRENT_VISUAL_DEFECT:** Only 14 boxy glyphs (`'  ·:;+=#▓|/\\-_'`); repeating 4×4 brick map; line 697 hard-cuts background to `#030408`; line 745 crushes green hues; line 779 multiplies shadow floor `* 0.65`.
- **CANONICAL_LORE_SOURCE:** `KIZUNA_ORGANIC_ASCII_ART_DIRECTION.md` §3 (`48-Glyph Calligraphic Strip Atlas`), Alma Thomas mosaic cells & Norman Lewis shadow color.
- **REQUIRED_ART_DIRECTION:** Maintain `1,152,000` cells/frame (`O(1)` lookup) using 4 material glyph banks (Architectural, Living Foliage, Water/Mist, Astral/Rune), natural green/warm daylight preservation, and chromatic `uShadowFloorColor`.
- **IMPLEMENTATION_STEPS:**
  1. Expand procedural glyph strip canvas to 48 crisp glyphs (`4 banks × 12 luminance/edge steps` or unified 16 architectural + 12 foliage + 10 water + 10 astral packed cleanly in one row with `NearestFilter`).
  2. Encode material bank selector cleanly via a lightweight `uMaterialMode` / green-roughness cue or vertex color hint in Pass 1 so foliage, water, stone, and runes pick matching glyphs with 0 extra texture reads.
  3. Remove the `greenExcess` attenuation on line 745; soften depth cutoff (`centerDepth >= 0.992`) to blend cleanly into atmospheric sky/horizon gradient; remove `* 0.65` hard floor darkening on line 779 so `uShadowFloorColor` sets exact chromatic floor depth.
  4. Replace `createProceduralPbrMaps` uniform 4×4 brick grid with deterministic Voronoi-perturbed stone slabs + organic mossy seams.
- **EXPECTED_RENDER:** Crisp organic grass, flowing water ripples, stone masonry, and luminous chromatic shadows visible across all 3 `uPassMode` views (`0`, `1`, `2`).
- **VIDEO_TEST:** Capture Scene A, B, and C across `uPassMode = 0, 1, 2` + frame-time benchmark.
- **PASS_CRITERIA:** Zero clipped `#030408` voids in Scene A/B; vibrant sunlit green & sky gradients preserved; `p95 <= 16.67 ms` @ `1,152,000` cells.
- **PERFORMANCE_CRITERIA:** Strictly 1 atlas sample per fragment, zero dynamic branching loops, `SwiftShader` fallback guard intact.
- **ROLLBACK:** Restore previous `webgl_ascii_shader.mjs` atlas/fragment string.
- **DEPENDENCIES:** `ART-01`.

---

### `ART-04` — 3D World Scenes & Daylight / Stage Lighting Rigs
- **TASK_ID:** `ART-04`
- **EXACT_FILES:** `src/shared/three_world_scenes.mjs`, `src/game/lighting_shadow_engine.mjs`
- **EXACT_FUNCTIONS:** `BIOME_3D_PALETTES`, `renderArenaBiome3D`, `renderLivingSurfaceScene3D` (new), lighting rig helpers in `lighting_shadow_engine.mjs`
- **CURRENT_VISUAL_DEFECT:** All 5 `BIOME_3D_PALETTES` force nocturnal fog and `shadowFloorHex: '#030408'`; `renderArenaBiome3D` forces `moonDir` (`0xfff2d6`) and tight night falloff.
- **CANONICAL_LORE_SOURCE:** `KIZUNA_FINE_ART_RESEARCH.md` (Frankenthaler, Sterne, Lewis), `KIZUNA_ORGANIC_ASCII_ART_DIRECTION.md` §4 (`SUN`, `DUSK`, `FIRE`, `RUNE`).
- **REQUIRED_ART_DIRECTION:** Build source-driven lighting (`SUN` warm key + sky hemisphere fill + chromatic slate-teal bounce in Stage 0–1; atmospheric Sanctuary/Foundry/Astral bounce in Stage 2–4) paired with organic asymmetric rock/tree/ruin clusters.
- **IMPLEMENTATION_STEPS:**
  1. Add Stage 0 (`surface_meadow`) & Stage 1 (`twilight_approach`) palettes to `BIOME_3D_PALETTES` and update Citadel palettes to remove `#030408` fog/shadow floors.
  2. Update `renderArenaBiome3D` light rig setup to configure hemisphere sky/ground light + directional sun/moon key + warm brazier fill scaled smoothly by `progressionStage`.
  3. Update `lighting_shadow_engine.mjs` so open-sky stages provide full readable floor skylight rather than dark tunnel-vision pools around Happi.
  4. Replace mirrored symmetric scene pillars with seeded asymmetric cliff terraces, varied organic tree/shrub canopy lobes, and angled monolith reliefs.
- **EXPECTED_RENDER:** Bright warm sunlit terrain & atmospheric Citadel sanctuaries with clear shadow depth and asymmetric living silhouettes.
- **VIDEO_TEST:** Multi-frame Scene A -> B -> C capture in `uPassMode = 1 (LIT_3D_PBR)` and `0 (FINAL_ASCII)`.
- **PASS_CRITERIA:** Clear value gradient from sky -> ground -> hero -> hazard across all stages; zero `floating obstacle` shadow gaps.
- **PERFORMANCE_CRITERIA:** Static geometry instanced/merged cleanly per biome change; `0` per-frame mesh allocations.
- **ROLLBACK:** Revert `three_world_scenes.mjs` and `lighting_shadow_engine.mjs`.
- **DEPENDENCIES:** `ART-01`, `ART-03`.

---

### `ART-05` — Organic Asymmetric Terrain, Voronoi Flagstones & `[#]` Purge
- **TASK_ID:** `ART-05`
- **EXACT_FILES:** `src/game/terrain_arena_system.mjs`, `src/game/arena_renderer.mjs`
- **EXACT_FUNCTIONS:** `getTiledBiomeFloorChunk`, `paintStaticTerrainFloor`, `generateBiomeObstacles`, `getHdAsciiObstacleStamp`, floor/corner chrome renderers in `arena_renderer.mjs`
- **CURRENT_VISUAL_DEFECT:** Rectangular `rowH × colW` floor bricks (`terrain_arena_system.mjs:1226`), symmetrical obstacle rings (`908–1059`), literal `[#]` corner markers & uniform grid lines seen in `01_live_wave1_normal.png`.
- **CANONICAL_LORE_SOURCE:** `KIZUNA_ARTISTIC_INFLUENCE_MATRIX.md` (Krasner faceted shards, Frankenthaler soft wash, Janvier curvilinear arcs, Cobiness sparse foliage).
- **REQUIRED_ART_DIRECTION:** Static offscreen-cached terrain painted with soft biome wash transitions, irregular faceted stone plates / curvilinear sanctuary rings, clustered organic obstacles, and clean engraved corner borders (no `[#]` text stubs).
- **IMPLEMENTATION_STEPS:**
  1. Refactor `getTiledBiomeFloorChunk` / `paintStaticTerrainFloor` to paint soft multi-stop Frankenthaler-style wash noise + jittered irregular stone seams / sweeping radial arcs (in sanctuaries) into the offscreen `staticFloorCache`.
  2. Break symmetry in `generateBiomeObstacles` and `getHdAsciiObstacleStamp` using deterministic seeded angle/radius/lobe jitter while preserving exact `projection_38deg.mjs` collision hulls.
  3. Remove `[#]` literal text markers and harsh uniform grid lines in `arena_renderer.mjs`, replacing them with subtle chamfered Citadel stone border glyphs and grounded contact shadows.
- **EXPECTED_RENDER:** Natural organic stone/meadow floors baked cleanly once per wave/biome with zero blocky grid lines or `[#]` artifacts.
- **VIDEO_TEST:** Wave 1, Wave 8, Wave 21, and Scene A floor & collision hull (`KeyH`) parity captures.
- **PASS_CRITERIA:** `verify_38deg_projection_unity.mjs` passes 100%; `staticFloorCache` renders once per biome shift (`0 ms` grid rebuild overhead at 60 Hz).
- **PERFORMANCE_CRITERIA:** Zero `ctx.filter`, zero `shadowBlur`, zero per-frame gradients in render loop.
- **ROLLBACK:** Restore `terrain_arena_system.mjs` and `arena_renderer.mjs` static floor painters.
- **DEPENDENCIES:** `ART-01`.

---

### `ART-06` — Dark-Skirt Telegraphs, Incandescent Projectiles & HUD `HAPPI` Canon Fix
- **TASK_ID:** `ART-06`
- **EXACT_FILES:** `src/game/arena_renderer.mjs`, `src/shared/ascii_rasterizer_128.mjs`, `KIZUNA.html` / UI HUD & Dacer strings where `SEV` leaks
- **EXACT_FUNCTIONS:** `drawTelegraphShape`, projectile draw path, HUD character-name binding, Dacer prompt formatting
- **CURRENT_VISUAL_DEFECT:** `01_live_wave1_normal.png` shows flat purple translucent circle blobs, missing dark-skirt contrast for bright arenas, and legacy HUD `SEV · BASE FORM` + `"to Sev"` text.
- **CANONICAL_LORE_SOURCE:** `KIZUNA_ARTISTIC_INFLUENCE_MATRIX.md` §2.4, `docs/KIZUNA_NARRATIVE_BIBLE.md` (`Happi` canonical hero).
- **REQUIRED_ART_DIRECTION:** Replace muddy purple circles with crisp dual-ring engraved warning ticks (`amber -> lock pulse -> crimson`) plus a `1–2px` deep indigo/umber outer skirt so shots & telegraphs pop on bright sunlit grass AND dark stone; enforce `HAPPI` everywhere.
- **IMPLEMENTATION_STEPS:**
  1. Refactor `drawTelegraphShape` to render crisp radial tick rings + etched directional edge accents + dark outer contrast skirt, immediately clearing on `RECOVERY`.
  2. Add outer dark contrast halo (`1–2px` `#121826`) around bright projectiles in Stage 0–1 and crisp inner incandescent core.
  3. Audit and replace remaining UI/HUD/Dacer `SEV` display leaks with canonical `HAPPI` (preserving internal pack key `hero_sev_base` strictly where persistence/pack lookup requires).
- **EXPECTED_RENDER:** Razor-sharp danger rings and bullets readable over bright grass & dark stone; HUD cleanly reads `HAPPI`.
- **VIDEO_TEST:** Live Wave 1 + Scene A combat sequence capturing telegraph windup -> projectile impact -> recovery frames + `KeyH` overlay.
- **PASS_CRITERIA:** 0 flat purple blob decals; 0 UI `SEV` strings; 1:1 hitbox-to-telegraph match verified visually.
- **PERFORMANCE_CRITERIA:** Uses pre-cached arcs/stamps or batched Canvas2D paths with zero `shadowBlur` and `<= 1.5 ms` synchronous raster budget.
- **ROLLBACK:** Revert telegraph/projectile/HUD string edits.
- **DEPENDENCIES:** `ART-01`, `ART-05`.

---

### `ART-07` — Golden Dawn Title Citadel Scene (Locked Static Architecture)
- **TASK_ID:** `ART-07`
- **EXACT_FILES:** `src/game/title_citadel_scene.mjs`
- **EXACT_FUNCTIONS:** Title backdrop lighting setup, mist/horizon layers, foreground meadow/stone silhouette layers
- **CURRENT_VISUAL_DEFECT:** Hardcodes dark midnight ambient `[0.036, 0.052, 0.098]` and nocturnal fog `BIOME_FOG_RGB`, projecting bleak horror before the title screen even introduces the world.
- **CANONICAL_LORE_SOURCE:** `KIZUNA_ORGANIC_ASCII_ART_DIRECTION.md`, `.github/skills/visual-qa-verification/SKILL.md` (Static Screen Camera Lock).
- **REQUIRED_ART_DIRECTION:** Illuminate the Citadel Gate at **Golden Dawn over living sunlit hills & sapphire horizon mist**—inviting wonder, scale, and adventure while hinting gently at ancient mystery inside the Five-Sign gate.
- **IMPLEMENTATION_STEPS:**
  1. Replace midnight ambient `[0.036, 0.052, 0.098]` with warm dawn gradient sky, sunlit golden edge light along the Citadel stonework, and cool atmospheric mist layers.
  2. Keep background Citadel architecture **100% pixel-locked** (zero camera sway/drift), animating only subtle foreground grass breeze, dawn dust motes, and soft Five-Sign shimmer.
- **EXPECTED_RENDER:** Lush, monumental, welcoming Golden Dawn Citadel Title Screen with vibrant sky contrast and zero pitch-black void.
- **VIDEO_TEST:** Capture Title Screen at `t = 0s` and `t = 3s`, diffing architectural regions (`0px` structural drift) while confirming subtle living motion.
- **PASS_CRITERIA:** Zero camera sway; readable Cinzel display title contrast; clear Golden Dawn -> Sanctuary mist palette.
- **PERFORMANCE_CRITERIA:** Steady `60 FPS`, zero `backdrop-filter` blur loops.
- **ROLLBACK:** Revert `title_citadel_scene.mjs`.
- **DEPENDENCIES:** `ART-01`, `ART-03`, `ART-04`.

---

### `ART-08` — Re-Authored 4-Beat Living Opening Cinematics
- **TASK_ID:** `ART-08`
- **EXACT_FILES:** `src/game/cinematics_tutorial.mjs`
- **EXACT_FUNCTIONS:** `OPENING_BEATS`, Beat 1 (`beat_1_sahra_missing`) through Beat 4 (`beat_4_citadel_arrival`) render routines
- **CURRENT_VISUAL_DEFECT:** Beat 1 (`683–960`) opens immediately in `#060a13` freezing midnight frost with crescent moon, never establishing the happy sunlit home Happi & Sahra shared.
- **CANONICAL_LORE_SOURCE:** `KIZUNA_ORGANIC_ASCII_ART_DIRECTION.md` §2 (`4-Beat Living Opening`), `docs/KIZUNA_CINEMATIC_DIRECTION.md` (skip & reduced-motion guarantees).
- **REQUIRED_ART_DIRECTION:** Beat 1 opens in luminous Stage 0 sunlit golden meadow with Happi & Sahra -> cold violet crack steals Sahra -> Beat 2 Stage 1 twilight wind & search -> Beat 3 stratified subterranean plunge -> Beat 4 Stage 2 misty Citadel Arrival with sky-shaft & warm braziers.
- **IMPLEMENTATION_STEPS:**
  1. Re-author Beat 1 scene canvas/shader palette to golden sunlit pasture, swaying wildflower grass tufts, warm timber frame, and crimson ribbon focal contrast after the sudden violet fissure.
  2. Animate Beat 2 color cross-fade from golden hour -> lavender-slate dusk with surging wind glyphs toward the fractured sinkhole.
  3. Paint Beat 3 geologic descent through sunlit root strata -> pale limestone -> bronze Citadel conduits -> cool indigo mist.
  4. Paint Beat 4 Citadel Arrival in dramatic sky-shaft + warm brazier wonder (`Stage 2`).
  5. Verify `Space`, `Escape`, Skip button, and `prefers-reduced-motion: reduce` work cleanly with zero Wave 1 desync.
- **EXPECTED_RENDER:** Seamless emotional visual descent from bright sunlit love/attachment -> unease -> wonder.
- **VIDEO_TEST:** Full automated Beat 1 -> Beat 4 sequence recording + mid-beat `Space` skip test + reduced-motion test.
- **PASS_CRITERIA:** 4-beat progression clearly legible; Beat 1 exhibits radiant daylight warmth (`30–46%` ground, bright sky); skip transitions cleanly into Wave 1.
- **PERFORMANCE_CRITERIA:** Sustained `60 FPS`, zero memory leaks across beat cleanup.
- **ROLLBACK:** Revert `cinematics_tutorial.mjs`.
- **DEPENDENCIES:** `ART-01`, `ART-02`.

---

### `ART-09` — Forge Pedestals, Item Clarity & Stage-Aware HUD Framing
- **TASK_ID:** `ART-09`
- **EXACT_FILES:** `src/forge/materials_vfx.mjs`, `src/game/ui_theme.css` (and/or `src/forge/item_art_engine.mjs`)
- **EXACT_FUNCTIONS:** Forge material/VFX preview renderers, HUD frame border tokens
- **CURRENT_VISUAL_DEFECT:** Forge material & item previews float on dark `#050508` voids; HUD chrome looks uniformly obsidian across opening & bright zones.
- **CANONICAL_LORE_SOURCE:** `KIZUNA_ARTISTIC_INFLUENCE_MATRIX.md` §2.3 (Jasper Johns encaustic bevel relief, Rauschenberg strata), `docs/KIZUNA_VISUAL_QUALITY_STANDARD.md`.
- **REQUIRED_ART_DIRECTION:** Illuminate Forge previews on warm stone/velvet plinths with clear rim light; support subtle HUD framing accents matching sunlit/sanctuary warmth while keeping strict WCAG AA legibility and zero AI-slop pill clusters.
- **IMPLEMENTATION_STEPS:**
  1. Add subtle key + rim illuminated plinth backdrop inside Forge preview renders in `materials_vfx.mjs` (never touching locked boss files).
  2. Add smooth chamfered stone-and-bronze bevel accents in `ui_theme.css` with high-contrast legible `tabular-nums` telemetry and zero `backdrop-filter: blur` regressions.
- **EXPECTED_RENDER:** Crisp illuminated item/material thumbnails and engraved HUD framing that complements both daylight meadows and Citadel stone.
- **VIDEO_TEST:** Capture Forge item gallery + in-game Wave 1 HUD overlay at `1600×900`.
- **PASS_CRITERIA:** Zero pitch-black unlit thumbnail cards; zero CSS blur/glow lag.
- **PERFORMANCE_CRITERIA:** `p95 <= 16.67 ms`; strictly zero CSS blur/keyframe animation spam.
- **ROLLBACK:** Revert `materials_vfx.mjs` and `ui_theme.css`.
- **DEPENDENCIES:** `ART-01`, `ART-06`.

---

### `ART-10` — Grounding Shadows & Boss/Hero Environmental Integration
- **TASK_ID:** `ART-10`
- **EXACT_FILES:** `src/game/arena_renderer.mjs`, `src/shared/three_world_scenes.mjs`
- **EXACT_FUNCTIONS:** Actor grounding shadow renderer, sandbox ground pedestal/shadow hooks
- **CURRENT_VISUAL_DEFECT:** `04_sandbox_wobble_a01.png` shows enemies/bodies floating loosely above sparse `#000`/`#050811` void grids.
- **CANONICAL_LORE_SOURCE:** `KIZUNA_VISUAL_PIPELINE_GAP_AUDIT.md` §2.2, `projection_38deg.mjs` grounding contract.
- **REQUIRED_ART_DIRECTION:** Ground every actor with a multi-tone atmospheric bounce contact shadow scaled cleanly in 38° projected coordinates plus subtle local stage-tinted rim illumination—never altering SHA-256 locked boss sprite pixels.
- **IMPLEMENTATION_STEPS:**
  1. Render dual-step soft chromatic grounding shadow ovals (stage-tinted slate/plum rather than flat black stamp) strictly derived from `projection_38deg.mjs` ground feet coordinates.
  2. Give Sandbox preview arenas a calibrated Stage 0 / Stage 2 ground plate instead of an empty black void grid.
- **EXPECTED_RENDER:** Happi, Wobble, Frost, and mobs sit solidly anchored on textured daylight grass or Citadel stone.
- **VIDEO_TEST:** Capture Sandbox Frost/Wobble idle + walk cycle (`t=0..2s`) confirming solid foot-to-shadow contact.
- **PASS_CRITERIA:** Zero floating gaps; zero SHA-256 changes to locked `.kpack` boss sprites.
- **PERFORMANCE_CRITERIA:** Batched shadow ellipses (`< 0.3 ms` per frame).
- **ROLLBACK:** Revert grounding shadow edits in `arena_renderer.mjs` & `three_world_scenes.mjs`.
- **DEPENDENCIES:** `ART-04`, `ART-05`.

---

### `ART-11` — Docs Sync & Canonical Art Bible Update (Living Document Rule)
- **TASK_ID:** `ART-11`
- **EXACT_FILES:** `docs/KIZUNA_WORLD_ART_BIBLE.md`, `docs/KIZUNA_CINEMATIC_DIRECTION.md`, `docs/ART_PIPELINE.md`, `docs/KIZUNA_VISUAL_QUALITY_STANDARD.md`
- **EXACT_FUNCTIONS:** N/A (documentation sync per `AGENTS.md` Mandatory Rule 1)
- **CURRENT_VISUAL_DEFECT:** Current `docs/*.md` canonizes dark-only `8–22%` floors and bleak night Beat 1, contradicting the new Living World & Progressive Darkness direction.
- **CANONICAL_LORE_SOURCE:** `KIZUNA_ORGANIC_ASCII_ART_DIRECTION.md`, `AGENTS.md` Living Document Rule.
- **REQUIRED_ART_DIRECTION:** Synchronize all four docs with the 5-stage progressive darkness curve, re-authored 4-beat living opening, 48-glyph shader atlas uniforms, and bright-stage telegraph skirt rules.
- **IMPLEMENTATION_STEPS:**
  1. Update `docs/KIZUNA_WORLD_ART_BIBLE.md` and `docs/KIZUNA_CINEMATIC_DIRECTION.md` to reflect `Stage 0 -> Stage 4` and Beat 1 sunlit opening.
  2. Document the 48-glyph material banks and shader uniforms in `docs/ART_PIPELINE.md` and stage value bounds in `docs/KIZUNA_VISUAL_QUALITY_STANDARD.md`.
- **EXPECTED_RENDER:** Clean, consistent single source of truth across docs and runtime code.
- **VIDEO_TEST:** N/A (doc consistency review).
- **PASS_CRITERIA:** Zero contradictions between `docs/*.md` and runtime modules.
- **PERFORMANCE_CRITERIA:** N/A.
- **ROLLBACK:** Revert doc updates.
- **DEPENDENCIES:** `ART-03` through `ART-10`.

---

### `ART-12` — Full Video Cold-Test Gate, Calibration Critique & Budget Verification
- **TASK_ID:** `ART-12`
- **EXACT_FILES:** `scripts/verify_38deg_projection_unity.mjs`, `scripts/check_lean_budgets.mjs`, `tests/*.test.mjs`, Playwright capture script in `scripts/` (non-destructive verification run)
- **EXACT_FUNCTIONS:** Automated gates + multi-keyframe Playwright video/frame audit across Title, Beats 1–4, Scene A/B/C, Wave 1 combat, and Sandbox
- **CURRENT_VISUAL_DEFECT:** Prior passes never checked multi-second color progression, daylight readability, wind continuity, or full opening narrative brightness together.
- **CANONICAL_LORE_SOURCE:** `.github/skills/visual-qa-verification/SKILL.md`, `AGENTS.md` Automated Verification Gates.
- **REQUIRED_ART_DIRECTION:** Zero defects across all 6 calibration studies (`CAL-01`..`CAL-06`), strict `60 FPS`, zero `console.error`, zero projection drift.
- **IMPLEMENTATION_STEPS:**
  1. Run `npm run lint`, `node scripts/verify_38deg_projection_unity.mjs`, `node scripts/check_lean_budgets.mjs`, and `npm run test:all`.
  2. Execute multi-keyframe headless captures covering Title (`t=0s, t=3s`), Beat 1–4 progression, Scene A/B/C combat, `uPassMode = 0,1,2`, and Sandbox grounding.
  3. Inspect rendered frames via `view_file`, fixing any remaining luminance, contrast, or `[#]`/`SEV` defects until all 6 Calibration Studies pass cleanly.
- **EXPECTED_RENDER:** Verified multi-frame footage demonstrating joyful sunlit opening -> earned darkness progression -> unmistakable combat readability @ 60 FPS.
- **VIDEO_TEST:** Full automated suite across all 4 sequences (`Title`, `Opening`, `Combat`, `Sandbox`).
- **PASS_CRITERIA:** 100% pass across all 6 Calibration Studies + all automated repository gates green.
- **PERFORMANCE_CRITERIA:** Sustained `p95 <= 16.67 ms` (`>= 60 FPS`) and lean bundle budgets green.
- **ROLLBACK:** Target-fix any failed task (`ART-01`..`ART-10`) before sign-off.
- **DEPENDENCIES:** `ART-01` through `ART-11`.
