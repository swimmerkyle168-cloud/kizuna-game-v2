# Flash-Lite Atomic Art Repair Worklist

> **Execution Protocol:** Every task below is scoped for deterministic, atomic implementation **ONLY AFTER** Creator Gate G14 approval in `pipeline/CREATOR_ART_REVIEW_QUEUE.md`. Never run Playwright, FFmpeg, and `npm run test:all` in parallel; run targeted unit tests first, then sequential `30–60s` Video Cold Tests (`G13`). All 13 required fields are populated verbatim per task.

---

### Task `FL-ART-01` — Fix Wind-Field Grass `w.dx` → `w.vx` `NaN` Coordinate Crash
- **TASK_ID:** `FL-ART-01`
- **EXACT_FILES:** `src/shared/ascii_material_shaders.mjs`, `tests/ascii_material_shaders.test.mjs` (or targeted shader unit test)
- **EXACT_FUNCTIONS:** `sampleWindWaveGrassGlyph`, `sampleWindField2D`
- **SOURCE_REFERENCES:** `.github/skills/anvil2d-master-art-department/references/preferred_artists.md` (Joan Mitchell), `references/material_ascii_grammar.md`
- **CURRENT_FAILURE:** Wind-animated grass/moss tufts disappear or fail to sway across Title, `shot_1_sahra_missing`, and lush arenas (`VISUAL_DESYNC`).
- **ROOT_CAUSE:** `sampleWindWaveGrassGlyph` (`src/shared/ascii_material_shaders.mjs:677–682`) reads `w.dx`, but `sampleWindField2D` returns `{ vx, vy, gust }`, causing `out.swayX = NaN`.
- **IMPLEMENTATION_STEPS:**
  1. Replace `w.dx` with `w.vx` inside `sampleWindWaveGrassGlyph` (`src/shared/ascii_material_shaders.mjs:677–682`).
  2. Guard `out.swayX` and `out.alpha` with finite clamping (`Number.isFinite`) without allocating new objects (preserve zero-GC `out` scratch contract).
  3. Add a unit test asserting `Number.isFinite(out.swayX)` and non-zero wind travel across `tick = 0, 30, 60`.
- **EXPECTED_VISUAL_RESULT:** Grass and moss clusters visibly sway in continuous directional wind waves across Title, Shot 1, and lush biome floors.
- **TEST_COMMAND:** `npm run lint && node --test tests/ascii_material_shaders.test.mjs`
- **VIDEO_TEST:** `30s` live capture of Title + Shot 1 inspecting `t=0s, 1.5s, 3.0s` consecutive frames confirming visible horizontal grass wave propagation.
- **PASS_CRITERIA:** Zero `NaN` values from `sampleWindWaveGrassGlyph`; zero GC allocations; visible continuous grass sway across consecutive video frames.
- **ROLLBACK:** Revert `w.vx` line change in `src/shared/ascii_material_shaders.mjs`.
- **DEPENDENCIES:** None (highest-priority prerequisite for `FL-ART-04` and `FL-ART-09`).

---

### Task `FL-ART-02` — 48-Glyph 4-Bank Calligraphic WebGL2 Atlas, Remove `greenExcess` Choke & Chromatic Shadow Floor
- **TASK_ID:** `FL-ART-02`
- **EXACT_FILES:** `src/shared/webgl_ascii_shader.mjs`, `docs/ART_PIPELINE.md`
- **EXACT_FUNCTIONS:** `createAsciiGlyphAtlasTexture`, `ASCII_POST_FRAGMENT_SHADER`, `createAsciiPostMaterial`
- **SOURCE_REFERENCES:** `references/material_ascii_grammar.md`, `references/preferred_artists.md` (Norman Lewis, Joan Mitchell, Jasper Johns), `references/global_art_history.md` (Albrecht Dürer hatching)
- **CURRENT_FAILURE:** All materials render through one repetitive 14-glyph ramp (`ASCII_GLYPH_COUNT = 14`), foliage greens are muted by `greenExcess`, and shadows black-crush via `uShadowFloorColor * 0.65` (`REPETITIVE_ASCII`, `GENERIC_MATERIAL`, `POOR_LIGHTING`).
- **ROOT_CAUSE:** Single-row 14-glyph atlas lacks material banks; legacy nocturnal fragment math attenuates green channel and crushes shadows to `#030408`.
- **IMPLEMENTATION_STEPS:**
  1. Expand `createAsciiGlyphAtlasTexture` to a `4-row × 12-col` (`48`-glyph) `NearestFilter` atlas (Bank 0 Stone/Wood, Bank 1 Foliage/Cloth, Bank 2 Metal/Crystal, Bank 3 Water/Fire/Runes) while keeping `TARGET_MICRO_ASCII_CELLS = 1152000` untouched.
  2. Route bank selection in `ASCII_POST_FRAGMENT_SHADER` using surface hue/saturation/luminance + depth-Laplacian edge cues (preserving O(1) single-texture sampling at 60 FPS).
  3. Remove `greenExcess` foliage attenuation; replace `uShadowFloorColor * 0.65` with stage-aware chromatic shadow floor uniform (`#1b353b` Stage 0 → `#100f22` Stage 4).
  4. Anchor ordered dithering strictly to world-space UVs so camera motion introduces zero random glyph boil.
  5. Update Section 3 of `docs/ART_PIPELINE.md` per Living Document Rule.
- **EXPECTED_VISUAL_RESULT:** Foliage reads in vibrant calligraphic strokes, masonry reads as carved stipple/cross-hatch, steel/gold glint crisply, shadows stay chromatically luminous, and cell count remains `1,152,000` at 60 FPS.
- **TEST_COMMAND:** `npm run lint && node scripts/verify_38deg_projection_unity.mjs`
- **VIDEO_TEST:** `45s` 3-pass capture (`uPassMode = 0, 1, 2`) panning across Stage 0 sunlit grass, Stage 2 Citadel stone, and Stage 4 Astral runes verifying zero glyph boil and `p95 <= 16.67 ms`.
- **PASS_CRITERIA:** `TARGET_MICRO_ASCII_CELLS === 1152000`, `48` distinct glyphs across 4 banks, zero `#000000`/`#030408` shadow crush, sustained 60 FPS, zero console/shader compile errors.
- **ROLLBACK:** Restore previous `src/shared/webgl_ascii_shader.mjs` and `docs/ART_PIPELINE.md` Section 3.
- **DEPENDENCIES:** Creator G14 sign-off; pairs cleanly with `FL-ART-03`.

---

### Task `FL-ART-03` — Stage 0–4 Progressive Lighting & Value Ladder (`universe_art_bible` → `three_world_scenes` → `one_lens_direction`)
- **TASK_ID:** `FL-ART-03`
- **EXACT_FILES:** `src/shared/three_world_scenes.mjs`, `src/game/one_lens_direction.mjs`, `src/game/contracts.mjs`, `src/shared/universe_art_bible.mjs`
- **EXACT_FUNCTIONS:** `BIOME_3D_PALETTES`, `ONE_LENS_VALUE_LADDER`, `CITADEL_BIOMES`, `resolveStageLightingRig`
- **SOURCE_REFERENCES:** `references/material_ascii_grammar.md` (§1 Stage 0–4), `references/professional_game_art.md` (Dota 2, WoW, Secret of Mana)
- **CURRENT_FAILURE:** All 5 biomes force nocturnal fog (`0x070d0e`–`0x0e0a06`), `moonHex`, `#030408` shadow floors, and global `8%–22%` floor value cap (`POOR_LIGHTING`, `ART_STYLE_MISMATCH`).
- **ROOT_CAUSE:** Legacy dark-only constants in `BIOME_3D_PALETTES`, `CITADEL_BIOMES`, and `ONE_LENS_VALUE_LADDER.floor` override KIZUNA's progressive Stage 0–4 living-world curve.
- **IMPLEMENTATION_STEPS:**
  1. Add Stage 0 (`surface_meadow` sunlit `#fff3d1` key / `#7dc4f5` sky fill / `#1b353b` shadow, `30–46%` floor luma) and Stage 1 (`twilight_glade`, `#142334` shadow, `25–38%` floor luma) profiles to `BIOME_3D_PALETTES`.
  2. Calibrate Stage 2 (`obsidian_courtyard`, `amber_catacombs`: `18–30%` floor luma, `#121b2c` shadow), Stage 3 (`sunken_foundry`, `briar_abyss`: `15–25%`, `#0e2124`), and Stage 4 (`astral_sanctum`: `12–22%`, `#100f22`) with zero `#000000`/`#030408` floors.
  3. Update `ONE_LENS_VALUE_LADDER` to expose stage-indexed floor ranges while preserving `local contrast delta <= 14%` and actor separation `>= 22%`.
- **EXPECTED_VISUAL_RESULT:** Surface scenes open brightly and joyfully; Citadel Wonder feels rich and warm-vs-cool; darkness deepens naturally through Wave 31 without ever black-crushing.
- **TEST_COMMAND:** `npm run lint && node scripts/verify_38deg_projection_unity.mjs`
- **VIDEO_TEST:** `45s` sequential sweep across Stage 0 Calibration, Wave 1 Courtyard (Stage 2), Wave 15 Foundry (Stage 3), and Wave 30 Sanctum (Stage 4) verifying smooth progressive darkness.
- **PASS_CRITERIA:** Measured floor luminance matches Stage 0–4 targets; zero pitch-black shadows; actor-to-floor separation `>= 22%`.
- **ROLLBACK:** Revert palette and value-ladder edits in the 4 listed files.
- **DEPENDENCIES:** Pairs with `FL-ART-02`.

---

### Task `FL-ART-04` — Purge Literal `[#]` Placeholders & Build Organic Modular Citadel Ramparts/Flagstones
- **TASK_ID:** `FL-ART-04`
- **EXACT_FILES:** `src/game/terrain_arena_system.mjs`, `src/shared/three_world_scenes.mjs`
- **EXACT_FUNCTIONS:** `renderArenaTerrain25D`, `getTiledBiomeFloorChunk`, `buildModularCitadelPerimeter`
- **SOURCE_REFERENCES:** `references/modular_environment_art.md` (14 modular components), `references/global_art_history.md` (Great Zimbabwe, Dougong, Inca Coricancha), `references/github_video_findings.md` (Entries #20–#21)
- **CURRENT_FAILURE:** Literal monospace `'[#]'` brackets appear in all 4 arena corners and north/south buttresses (`01_live_wave1_normal.png`), and the floor renders as a uniform rectangular blue-black grid (`RIGID_GEOMETRY`, `LOW_DETAIL`).
- **ROOT_CAUSE:** Hardcoded `'[#]'` draw strings at `src/game/terrain_arena_system.mjs:1388, 1557, 1572` and regular Cartesian tile stamping in `getTiledBiomeFloorChunk`.
- **IMPLEMENTATION_STEPS:**
  1. Remove all `'[#]'` strings at lines `1388, 1557, 1572` (and any corner markers) in `src/game/terrain_arena_system.mjs`; replace with multi-row carved stone bastion piers, stepped plinth bases, and beveled coping glyphs routed through biome stone/trim palettes.
  2. Refactor `getTiledBiomeFloorChunk` to bake deterministic jittered polygonal flagstones + soft chromatic wash transitions into `staticFloorCache` (zero per-frame allocations, `<= 14%` local value delta).
  3. Add raised dark carved curb framing around hazard/edge boundaries (`38°` `FLOOR_SQUASH` compliant) and tall dark foreground perimeter pillar silhouettes that cleanly occlude bright spells.
- **EXPECTED_VISUAL_RESULT:** Zero `'[#]'` text artifacts anywhere; Wave 1 Courtyard reads as carved monumental stone architecture framing a calm organic flagstone floor.
- **TEST_COMMAND:** `npm run lint && node scripts/verify_38deg_projection_unity.mjs && ! grep -n "'\\[#\\]'" src/game/terrain_arena_system.mjs`
- **VIDEO_TEST:** `30s` Wave 1 camera walk covering all 4 arena corners, north rampart wall, south parapet, and central oath circle.
- **PASS_CRITERIA:** Zero `'[#]'` hits in codebase/render; `9/9` 38° unity PASS; frame time `<= 16.67 ms`.
- **ROLLBACK:** Restore `src/game/terrain_arena_system.mjs` and `src/shared/three_world_scenes.mjs`.
- **DEPENDENCIES:** `FL-ART-01` (wind grass), `FL-ART-03` (stage palettes).

---

### Task `FL-ART-05` — Happi World-Distance Anti-Foot-Sliding Stride, Grounded Breathing & Spring Scarf/Cloak
- **TASK_ID:** `FL-ART-05`
- **EXACT_FILES:** `src/game/hero_avatar_rig.mjs`, `src/game/universal_animation_controller.mjs`, `tests/hero_avatar_rig.test.mjs`
- **EXACT_FUNCTIONS:** `renderHeroAvatarRig`, `drawBackAppearanceLayer`, `stepSecondarySpring`
- **SOURCE_REFERENCES:** `references/character_animation.md`, `references/professional_game_art.md` (PoE2, WoW, Dota 2), `pipeline/KIZUNA_SIX_CALIBRATION_CASE_STUDIES.md` (Case Study 1)
- **CURRENT_FAILURE:** Happi squashes vertically as one rigid sprite on `IDLE`, bounces/tilts on wall-clock time while skating on `WALK`, and lacks dynamic trailing cloak/scarf motion on base form (`FOOT_SLIDING`, `MISSING_BREATHING`, `MISSING_CLOTH_MOTION`, `BAD_SKINNING`).
- **ROOT_CAUSE:** `src/game/hero_avatar_rig.mjs:217–260, 877–886, 981–1011` drives `WALK` from `tTime` instead of accumulated world distance, scales the whole bitmap on `IDLE`, and leaves `drawBackAppearanceLayer` uncoupled from `stepSecondarySpring` and omitted for base form.
- **IMPLEMENTATION_STEPS:**
  1. Track `strideDist += Math.hypot(dx, dy)` per hero rig instance (zero-GC preallocated state struct) to drive alternating Left/Right foot-plant contact poses and timed dust-kick ticks; freeze stride immediately at `speed < 1 px/s` into a two-foot stance.
  2. Replace full-sprite `IDLE` `scaleY` with grounded foot lock (`min.y === 0`) + upper-torso/clavicle inhale rise (`+1.5 px`) + `4.5 s` subtle pelvic weight shift (rigid torso armour stays un-squashed).
  3. Wire a 3-segment scarf/cloak ribbon inside `renderHeroAvatarRig` for base Happi (and all forms) using `stepSecondarySpring` driven by `-actorVelocity + sampleWindField2D(x, y, t)`.
  4. Add subtle mass-weighted weapon angular lag/overshoot on turns and swings without mutating hitboxes.
- **EXPECTED_VISUAL_RESULT:** Happi breathes naturally with planted feet, plants alternating steps cleanly without skating, leans into sprints, and trails a responsive scarf that whips forward on abrupt stops.
- **TEST_COMMAND:** `npm run lint && node --test tests/hero_avatar_rig.test.mjs`
- **VIDEO_TEST:** `30–45s` Sandbox + Wave 1 recording capturing `0.25s` consecutive frames across Idle (4s) → Cardinal/Diagonal Run → Hard Stop → Dash.
- **PASS_CRITERIA:** Zero foot sliding across consecutive run frames; locked feet during idle breathing; scarf visibly reacts to velocity reversal and wind; zero hurtbox drift.
- **ROLLBACK:** Revert `src/game/hero_avatar_rig.mjs` and `tests/hero_avatar_rig.test.mjs`.
- **DEPENDENCIES:** `FL-ART-01` (valid wind field), Creator G14 sign-off on Case Study 1.

---

### Task `FL-ART-06` — Ronin 3-Beat Iaijutsu Pose Wrapper, Scabbard Glint & Secondary Haori Spring (Zero KPACK Mutation)
- **TASK_ID:** `FL-ART-06`
- **EXACT_FILES:** `src/game/arena_renderer.mjs`, `src/game/universal_animation_controller.mjs`
- **EXACT_FUNCTIONS:** `BOSS_SECONDARY_MOTION_BINDINGS`, `blitGroundAnchoredSprite`, `evaluateThreeBeatPose`, `stepSecondarySpring`
- **SOURCE_REFERENCES:** `references/character_animation.md`, `references/wuxia_xianxia_anime.md`, `references/github_video_findings.md` (Entry #20 consecutive frames), `pipeline/KIZUNA_SIX_CALIBRATION_CASE_STUDIES.md` (Case Study 2)
- **CURRENT_FAILURE:** Ronin renders 3 crude monospace text rows behind his sprite (`[' /::\\ ', '|::::|', '/~**~\\']`), omits `evaluateThreeBeatPose` coil/snap/recovery timing and scabbard draw-glint in `blitGroundAnchoredSprite`, and logs cosmetic `cloth_cape` vs `robe_hem` mismatch (`MISSING_CLOTH_MOTION`, `LOW_DETAIL`, `VISUAL_DESYNC`).
- **ROOT_CAUSE:** `src/game/arena_renderer.mjs:2575–2622` uses a hardcoded text stub instead of spring-driven cloth and never passes 3-beat animation phase modifiers into the boss sprite blit.
- **IMPLEMENTATION_STEPS:**
  1. Do **NOT** touch `models/pack/boss_ronin.kpack.json` (verify SHA-256 remains unchanged!).
  2. Align `BOSS_SECONDARY_MOTION_BINDINGS.ronin` cleanly to `robe_hem` and replace the 3-row ASCII text stub with a 4-segment `stepSecondarySpring` haori/sash silhouette reacting to Ronin's dash velocity and ambient wind.
  3. Pass `evaluateThreeBeatPose` (`releaseT = 0.32`, `cancelAt = 0.62`) into `blitGroundAnchoredSprite` for Ronin's `A01` iaijutsu cycle: subtle coiled compression + ivory-gold scabbard/tsuba glint during `F00–F05` → crisp crescent smear arc during `F06–F09` → settled recovery + haori overshoot during `F10–F15`.
- **EXPECTED_VISUAL_RESULT:** Ronin's iaijutsu attack reads with unmistakable wuxia coil, draw glint, razor crescent snap, and flowing haori overshoot while preserving exact 2.5D hitboxes and locked SHA-256 `.kpack`.
- **TEST_COMMAND:** `npm run lint && node scripts/verify_38deg_projection_unity.mjs`
- **VIDEO_TEST:** `30–45s` Boss Sandbox recording capturing 3 full Ronin `A01` cycles with `0.15s` consecutive frames across `F00–F15` + Cold Review verification.
- **PASS_CRITERIA:** Protected SHA-256 `6/6` intact; zero text-stub cape rows; clean 3-beat visual timing synced with `A01` active swept sector.
- **ROLLBACK:** Revert `src/game/arena_renderer.mjs` lines `2575–2622`.
- **DEPENDENCIES:** `FL-ART-01`, Creator G14 sign-off on Case Study 2.

---

### Task `FL-ART-07` — Fireball Bright-Ground Dark Contrast Skirt, Buoyant Embers & Flat Purple Circle Purge
- **TASK_ID:** `FL-ART-07`
- **EXACT_FILES:** `src/game/hd_ascii_vfx_engine.mjs`, `src/game/material_ascii_vfx.mjs`, `src/game/arena_renderer.mjs`
- **EXACT_FUNCTIONS:** `evaluate3DProjectileVoxel`, `drawFireballImpactDissipation`, `renderProjectilesAndEffects`
- **SOURCE_REFERENCES:** `references/material_ascii_grammar.md` (§3 11-stage projectile craft), `references/github_video_findings.md` (Entries #20–#21), `references/preferred_artists.md` (Keith Haring contour law), `pipeline/KIZUNA_SIX_CALIBRATION_CASE_STUDIES.md` (Case Study 4)
- **CURRENT_FAILURE:** Fireballs lack a `1–2px` dark contrast skirt for Stage 0–1 bright sunlit ground and lack upward buoyant ember sparks decoupled from travel axis; live Wave 1 capture (`01_live_wave1_normal.png`) shows a large flat translucent purple circular overlay around the hero (`GENERIC_MATERIAL`, `ART_STYLE_MISMATCH`).
- **ROOT_CAUSE:** `hd_ascii_vfx_engine.mjs:164–250` assumes dark floors only; `material_ascii_vfx.mjs` couples embers strictly along inverse velocity; legacy circular hero aura/telegraph fallback draws a flat purple disc.
- **IMPLEMENTATION_STEPS:**
  1. Add a `1–2px` dark charcoal-umber (`#2a0b04`) outer silhouette rim around volumetric fireballs/telegraphs whenever ambient stage luminance `> 24%` (Stage 0–1).
  2. Decouple secondary fireball trail sparks in `material_ascii_vfx.mjs` so embers curl **upward (`-vy_buoyancy`)** with Bank 3 calligraphic fire glyphs (`· ~ * ✦ ▓`) using preallocated zero-GC pools.
  3. Locate and replace the flat translucent purple circle around the hero in `arena_renderer.mjs` with a subtle calligraphic ground rune ring that never obscures terrain or actors.
- **EXPECTED_VISUAL_RESULT:** Fireballs roar cleanly across both sunlit meadows and obsidian arenas with upward-drifting embers and crisp impact dissipation; zero muddy purple decal circles around Happi.
- **TEST_COMMAND:** `npm run lint && node scripts/verify_38deg_projection_unity.mjs`
- **VIDEO_TEST:** `30s` live combat video firing fireballs across Stage 0 bright ground and Stage 2 Citadel stone, inspecting `0.15s` consecutive frames from cast through impact dissipation.
- **PASS_CRITERIA:** Fireball reads cleanly on `40%` luma grass and `15%` luma stone; zero flat purple hero disc; zero GC spike; exact hitbox parity preserved.
- **ROLLBACK:** Revert edits in `hd_ascii_vfx_engine.mjs`, `material_ascii_vfx.mjs`, and `arena_renderer.mjs`.
- **DEPENDENCIES:** `FL-ART-03`, Creator G14 sign-off on Case Study 4.

---

### Task `FL-ART-08` — Item Forge Pedestal Lighting & `seppukublade` Metallurgy / Equipped Parity
- **TASK_ID:** `FL-ART-08`
- **EXACT_FILES:** `src/game/item_art_engine.mjs`, `KIZUNA_CHARACTER_FORGE.html`
- **EXACT_FUNCTIONS:** `renderItemArtCard`, `CALIBRATION_8_RECIPES`, `renderEquippedWeaponSocket`
- **SOURCE_REFERENCES:** `references/fashion_armour_metallurgy.md`, `references/preferred_artists.md` (Jasper Johns), `pipeline/KIZUNA_SIX_CALIBRATION_CASE_STUDIES.md` (Case Study 5)
- **CURRENT_FAILURE:** `seppukublade` and other item previews sit against flat near-black `#050508` backgrounds swallowing dark *shakudo* fittings and lacking raking bounce light (`POOR_LIGHTING`, `GENERIC_MATERIAL`).
- **ROOT_CAUSE:** Hardcoded `#050508` preview background fill and uniform flat lighting inside `src/game/item_art_engine.mjs:1–200, 574–594`.
- **IMPLEMENTATION_STEPS:**
  1. Replace flat `#050508` item card backdrop in `item_art_engine.mjs` with a warm-to-cool slate velvet pedestal gradient (`#141926 → #0d1018`) + motivated upper-left `38°` raking key specular and subtle lower-right bounce rim.
  2. Differentiate `seppukublade` blade *hamon* wave, *shakudo* *tsuba*, flush gold *menuki*, and cord-wrapped *tsuka-ito* via distinct Bank 2 metallic vs. Bank 0 matte cord glyphs.
  3. Verify `WEAPON_SOCKET_R` anchor scale and silhouette parity between Item Forge, Character Forge, and Happi's live equipped hand.
- **EXPECTED_VISUAL_RESULT:** `seppukublade` reads unmistakably as a patinated Japanese blade with glowing *hamon* contrast and crisp gold fittings in both Inventory/Forge cards and live combat.
- **TEST_COMMAND:** `npm run lint`
- **VIDEO_TEST:** `30s` capture across Item Forge turntable, Inventory tooltip, and live arena swing with `seppukublade` equipped.
- **PASS_CRITERIA:** Dark *shakudo* guard separates cleanly from pedestal backdrop; *hamon* and gold *menuki* legible at card size; zero black-crush.
- **ROLLBACK:** Revert backdrop/lighting changes in `src/game/item_art_engine.mjs`.
- **DEPENDENCIES:** Creator G14 sign-off on Case Study 5.

---

### Task `FL-ART-09` — Restage `shot_1_sahra_missing` to Stage 0 Sunlit World & Purge Live `SEV` HUD/Dialogue Strings
- **TASK_ID:** `FL-ART-09`
- **EXACT_FILES:** `src/game/cinematics_tutorial.mjs`, `src/game/canonical_names.mjs`, live HUD/dialogue renderer module(s) displaying `SEV · BASE FORM` and `Dacer (to Sev)`
- **EXACT_FUNCTIONS:** `renderShot1SahraMissing` / `CINEMATIC_SHOTS`, HUD header & dialogue formatter
- **SOURCE_REFERENCES:** `references/material_ascii_grammar.md` (§1 Stage 0 Canon), `references/preferred_artists.md` (Daphne Odjig, Joan Mitchell), `pipeline/KIZUNA_SIX_CALIBRATION_CASE_STUDIES.md` (Case Study 6)
- **CURRENT_FAILURE:** `shot_1_sahra_missing` opens in midnight `#0c1628` crescent moon + frost streaks ("pressed into the frost"); live Wave 1 HUD still shows `SEV · BASE FORM` and `Dacer · Outer Ash Threshold (to Sev)` (`ART_STYLE_MISMATCH`, `POOR_LIGHTING`).
- **ROOT_CAUSE:** `src/game/cinematics_tutorial.mjs:163–177, 740–890` hardcodes `'astral_sanctum'` frost midnight backdrop; HUD/dialogue strings bypass `canonical_names.mjs` (`HAPPI`).
- **IMPLEMENTATION_STEPS:**
  1. Re-light `shot_1_sahra_missing` to **Stage 0 Sunlit Living World** (`#7dc4f5` sunlit sky, `#fff3d1` golden morning sunbeams, warm sunlit garden flagstones, emerald wind-swaying grass via fixed `sampleWindWaveGrassGlyph`, `#1b353b` botanical shadows, drifting petals, Sahra's ribbon resting on warm sunlit stone).
  2. Preserve exact 4-beat canon (`SAHRA MISSING -> HAPPI SEARCHES -> FALL -> CITADEL ARRIVAL`), shifting naturally to Stage 1 amber twilight in Beat 2 before Beat 3 fall and Beat 4 Citadel Wonder.
  3. Route live male protagonist HUD (`SEV · BASE FORM` → `HAPPI · BASE FORM`) and Dacer dialogue (`to Sev` → `to Happi`) strictly through `src/game/canonical_names.mjs`. **Do NOT rename `SevF`** (kept pending Creator decision).
- **EXPECTED_VISUAL_RESULT:** Opening Beat 1 radiates warm living sunlit beauty with swaying grass and emotional warmth, smoothly descending into twilight and Citadel mystery; Wave 1 HUD and dialogue canonically address `HAPPI`.
- **TEST_COMMAND:** `npm run lint && node --test tests/canonical_names.test.mjs`
- **VIDEO_TEST:** `45–60s` full Beat 1 → Beat 4 opening cinematic capture + Wave 1 HUD start capture inspecting `t=0s, 2s, 4s` of Shot 1 and live HUD text.
- **PASS_CRITERIA:** Shot 1 renders Stage 0 sunlit living world with animated grass (zero midnight frost); zero `SEV` player labels in live HUD/dialogue; `SevF` untouched pending Creator review.
- **ROLLBACK:** Revert edits in `src/game/cinematics_tutorial.mjs` and HUD string binding.
- **DEPENDENCIES:** `FL-ART-01` (wind grass), `FL-ART-03` (Stage 0 palette), Creator G14 sign-off on Case Study 6.
