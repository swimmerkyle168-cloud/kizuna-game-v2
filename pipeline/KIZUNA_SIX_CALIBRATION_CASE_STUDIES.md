# KIZUNA Six Calibration Case Studies (Master Art Department Skill Validation)

> **Validation Mandate:** These six calibration case studies validate the upgraded `.github/skills/anvil2d-master-art-department/` system across character locomotion, boss animation, modular architecture, elemental projectiles, unique item metallurgy, and opening cinematics. **ZERO changes below have been promoted to live production code—all six remain `PENDING_CREATOR_APPROVAL` (Gate G14).**

---

## Case Study 1: Happi Locomotion, Grounded Breathing & Scarf/Cloak Secondary Motion
- **CURRENT_DEFECT:** `FOOT_SLIDING`, `MISSING_BREATHING`, `MISSING_CLOTH_MOTION`, `BAD_SKINNING` — Verified in `src/game/hero_avatar_rig.mjs:217–260, 877–886, 981–1011`: `IDLE` stretches the entire single baked bitmap vertically (`scaleY = 1 + Math.sin(tTime * 0.09) * 0.015`); `WALK` bounces/tilts one static sprite on wall-clock `tTime` with zero alternating foot-plant contact lock; `drawBackAppearanceLayer` uses uncoupled `Math.sin(animTime * 0.12)` and is not invoked for base-form live sprites.
- **RESEARCH_EVIDENCE:**
  - *Path of Exile 2* & *World of Warcraft* (`references/professional_game_art.md`): world-distance stride sync, foot-plant anchoring, upper-ribcage breathing, and damped cape chains.
  - *Dota 2 Character Art Guide*: calm grounded feet (`0.56`) ramping to focal head/shoulders/weapon (`1.18`).
  - *Eddy Cobiness* (*Watering the Horse*, 1974, WAG) & *character_animation.md*: crisp silhouette legibility via minimal expressive posture shifts rather than jittery bounce.
- **ARTISTIC_PRINCIPLE:** Biological life reads through **grounded weight transfer and delayed secondary follow-through**: feet stay nailed to the earth during stance and contact, breath lifts only the upper ribcage/clavicles, and soft fabric trails actor momentum + ambient wind.
- **PROPOSED_CHANGE:**
  1. Accumulate `strideDist += Math.hypot(dx, dy)` in `hero_avatar_rig.mjs` to drive a 4-phase Contact/Passing lower-limb foot-plant cycle (zero skating when speed changes or stops) with crisp foot-plant dust ticks.
  2. Split idle breathing from lower body: lock feet at `min.y === 0`, apply subtle `+1.5 px` ribcage/shoulder inhale rise and `4.5 s` asymmetric weight shift without rubbery armour stretching.
  3. Wire a 3-segment scarf/cloak ribbon in `renderHeroAvatarRig` to `stepSecondarySpring` (`universal_animation_controller.mjs`) driven by `-actorVelocity + sampleWindField2D(x, y, t)`, plus mass-weighted weapon angular inertia.
- **EXPECTED_RENDER:** Happi stands breathing calmly with planted feet and gently swaying scarf; running shows clear alternating steps, slight forward acceleration lean, trailing scarf ripple, and momentum forward-whip on sudden stop.
- **VIDEO_TEST:** Mandatory `30–45s` live Sandbox + Wave 1 recording (`G13`) inspecting `0.25s` consecutive frames across: (a) 4s Idle breathing, (b) Cardinal + Diagonal run loop confirming foot contact hold, (c) Abrupt stop showing scarf forward swing, (d) Dash trail + recovery settle.
- **CREATOR_STATUS:** `PENDING_CREATOR_APPROVAL`

---

## Case Study 2: Ronin Boss Animation, 3-Beat Iaijutsu Timing & Secondary Robe Motion
- **CURRENT_DEFECT:** `MISSING_CLOTH_MOTION`, `LOW_DETAIL`, `VISUAL_DESYNC` — Verified in `src/game/arena_renderer.mjs:2575–2622` and `03_cold_review_quality_lock.png`: `BOSS_SECONDARY_MOTION_BINDINGS.ronin` draws 3 crude placeholder text rows (`[' /::\\ ', '|::::|', '/~**~\\']`); `blitGroundAnchoredSprite` at line `2622` does not pass `evaluateThreeBeatPose` coil/snap/recovery modulation or scabbard/blade-tip glint timing into Ronin's draw call; Cold Review flags cosmetic `cloth_cape` vs. `robe_hem` profile mismatch. *(Protected SHA-256 `models/pack/boss_ronin.kpack.json` remains byte-intact!)*
- **RESEARCH_EVIDENCE:**
  - *GitHub Video Entry #20* (`part06_diablo_hose_consecutive.jpg`, `00:35.0–00:37.5`): consecutive frames prove readability comes from crisp **Coiled Anticipation → Focal Spark Ignition → Explosive Release → Recovery**.
  - *Wuxia & Sakuga Craft* (`references/wuxia_xianxia_anime.md`): *iaijutsu* coiled stillness before a `2–3 frame` crescent flash + cloth overshoot.
  - *Carl Ray* (*Spirit Fish*, 1975, McMichael) & *Japanese Swordcraft* (`fashion_armour_metallurgy.md`): restrained 3-tone value tension + tapered calligraphic slash line.
- **ARTISTIC_PRINCIPLE:** Martial menace is amplified by **contrast between coiled stillness and explosive release**—wrapping an intact authored boss sprite in synchronized timing cues, metallic draw-glint, and fluid haori/robe physics without corrupting its silhouette.
- **PROPOSED_CHANGE:**
  1. Preserve `models/pack/boss_ronin.kpack.json` byte-for-byte (zero re-bake without separate G14 sign-off).
  2. Replace the 3-row ASCII text cape stub (`arena_renderer.mjs:2575`) with a velocity-and-wind-driven 4-segment `stepSecondarySpring` calligraphic haori/sash silhouette aligned cleanly to `robe_hem`.
  3. Feed `evaluateThreeBeatPose` (`releaseT = 0.32`, `cancelAt = 0.62`) into Ronin's ground-anchored draw call: subtle horizontal coil compression + ivory metallic *tsuba* glint spark during `F00–F05` Anticipation → razor-sharp calligraphic crescent smear arc during `F06–F09` Active → crisp robe whip & settled punish posture during `F10–F15` Recovery.
- **EXPECTED_RENDER:** Ronin coils with unmistakable scabbard glint, snaps cleanly across the crescent arc with zero hitbox desync, and settles as his tattered haori whips past his waist—feeling like a prestige anime/D2R duel.
- **VIDEO_TEST:** Mandatory `30–45s` Boss Sandbox + Live Wave recording (`G13`) capturing 3 consecutive Ronin `A01` cycles with `0.15s` consecutive frames across `F00–F15` + 38° hitbox-telegraph overlay verification.
- **CREATOR_STATUS:** `PENDING_CREATOR_APPROVAL`

---

## Case Study 3: Citadel Modular Architecture (`obsidian_courtyard` & Progressive Biome Kits)
- **CURRENT_DEFECT:** `RIGID_GEOMETRY`, `LOW_DETAIL`, `POOR_LIGHTING`, `REPETITIVE_ASCII`, `ART_STYLE_MISMATCH` — Verified in `01_live_wave1_normal.png`, `src/game/terrain_arena_system.mjs:1388, 1557, 1572`, `src/shared/three_world_scenes.mjs:290–395`, and `src/game/one_lens_direction.mjs:11`: literal `'[#]'` brackets appear in all 4 arena corners and buttresses; Wave 1 floor renders as a dark `#060911` uniform rectangular grid; all 5 biomes clamp nocturnal fog and `#030408` shadow floors.
- **RESEARCH_EVIDENCE:**
  - *Global Architecture* (`references/global_art_history.md` & `modular_environment_art.md`): Tang-Song *dougong* eaves, High Gothic ribbed buttresses, Great Zimbabwe dry-stone chevron masonry, Inca *Coricancha* polygonal basalt.
  - *GitHub Video Entries #20 & #21*: recessed dark carved curbs framing hazards (`Entry #20`), cool grey-blue limestone eye-reset sanctuaries (`Pandemonium Fortress`), and tall dark foreground posts occluding bright novas (`Entry #21`, `01:24.0`).
  - *Lee Krasner* (*Imperative*, 1976, NGA) & *Robert Rauschenberg* (*Combines*): interlocking organic stone shards and tactile multi-material contrast (basalt + bronze + weathered timber).
- **ARTISTIC_PRINCIPLE:** Monumental arenas feel authentic when built from **structural load-bearing modular components** (plinths, fluted piers, keystoned arches, beveled flagstones, flickering braziers) surrounding a calm, readable combat floor (`local contrast delta <= 14%`).
- **PROPOSED_CHANGE:**
  1. Purge every literal `'[#]'` string from `terrain_arena_system.mjs` and replace corner/rampart markers with multi-row carved bastion piers, stepped stone plinths, and beveled parapet coping.
  2. Replace uniform `4×4` rectangular tile stamping in `getTiledBiomeFloorChunk` with jittered polygonal flagstones + soft chromatic wash transitions (`<= 14%` local value delta) and fix `sampleWindWaveGrassGlyph` (`w.dx -> w.vx`) for perimeter moss/grass.
  3. Stage Nano Banana **single-component** concept/material studies (`basalt_buttress_01`, `dougong_brazier_01`, `polygonal_flagstone_albedo`) into `models/custom/candidates/` (never flattened full-room screenshots) for Forge assembly into Three.js Pass 1, and upgrade `BIOME_3D_PALETTES` + `ONE_LENS_VALUE_LADDER` to Stage 0–4 progressive lighting (`Stage 2` Citadel Wonder: `18–30%` floor luma, `#121b2c` chromatic slate shadow, warm brazier gold + cool sky-shaft rim).
- **EXPECTED_RENDER:** Wave 1 Outer Obsidian Courtyard reads as an ancient carved monumental citadel bathed in warm brazier glow and cool sky-shaft mist—zero `'[#]'` text artifacts, zero flat blue grids, and sharp actor readability.
- **VIDEO_TEST:** Mandatory `45s` camera-pan & combat walkthrough (`G13`) captured in all 3 shader passes (`FINAL_ASCII`, `LIT_3D_PBR`, `NORMALS_AND_DEPTH`) confirming zero world-space glyph boiling, zero `'[#]'` remnants, and `60 FPS` (`p95 <= 16.67 ms`).
- **CREATOR_STATUS:** `PENDING_CREATOR_APPROVAL`

---

## Case Study 4: Fireball Visual Construction (11-Stage Elemental Readability)
- **CURRENT_DEFECT:** `GENERIC_MATERIAL`, `POOR_LIGHTING`, `ART_STYLE_MISMATCH` — Verified in `src/game/hd_ascii_vfx_engine.mjs:164–250` and `src/game/material_ascii_vfx.mjs:142–185`: `evaluate3DProjectileVoxel('fireball_meteor')` establishes an asymmetric comet shape and soot rim, yet lacks a **`1–2px` dark charcoal-umber outer contrast skirt** needed so luminous fire reads crisply over bright Stage 0–1 sunlit meadows, lacks **upward buoyant ember sparks decoupled from horizontal travel axis**, and needs verified dispatch over any legacy circular projectile fallback in `arena_renderer.mjs`.
- **RESEARCH_EVIDENCE:**
  - *GitHub Video Entries #20 & #21*: discrete vertical curling flame tongues (`Diablo Firestorm`, `Warlock Ring of Fire`), clear spacing between incandescent core (`#fef9c3`) and feathered amber outer rim (`#f97316`), and hue/filament separation when overlapping other attacks.
  - *Keith Haring* & *Norval Morrisseau* (formal contour law): dark structural contour boundaries keep high-chroma elements razor-sharp on bright backgrounds.
  - *Anime Sakuga Fire Craft* (`references/wuxia_xianxia_anime.md`): curling flame tongues + rising buoyant embers + dark soot curl + clean ash dissipation.
- **ARTISTIC_PRINCIPLE:** Fire is **buoyant directional plasma + soot**, never a soft glowing orange sphere—its incandescent nose leads along velocity while heat plumes and glowing embers curl *upward* against gravity.
- **PROPOSED_CHANGE:**
  1. Add an adaptive **`1–2px` dark chromatic soot/charcoal contrast skirt (`#2a0b04` / `#1c1008`)** around the outer fireball silhouette whenever ambient arena luminance exceeds `24%` (Stage 0–1 daylight/twilight).
  2. Decouple secondary ember sparks in `material_ascii_vfx.mjs` so trail sparks drift **upward (`-vy_buoyancy`)** while curling back from the comet snout, using Bank 3 Fire/Smoke calligraphic glyphs (`· ~ * ✦ ▓`).
  3. Audit `arena_renderer.mjs` projectile dispatch so every fireball/meteor projectile routes exclusively through the 11-stage volumetric ASCII comet + impact dissipation path (replacing any flat radial circle fallback) while preserving exact creator hitbox radii.
- **EXPECTED_RENDER:** A roaring teardrop comet of incandescent ivory-gold core, curling vermilion flame tongues, dark soot edge, and rising buoyant embers that reads equally razor-sharp over Stage 0 sunlit grass and Stage 4 dark obsidian, shattering cleanly into fading embers on contact.
- **VIDEO_TEST:** Mandatory `30s` live combat capture (`G13`) firing fireballs across BOTH Stage 0 bright ground and Stage 2/4 Citadel stone, inspecting `0.15s` consecutive frames across Cast → Formation → Travel → Contact → Impact Dissipation.
- **CREATOR_STATUS:** `PENDING_CREATOR_APPROVAL`

---

## Case Study 5: Unique Item Calibration (`seppukublade` — Japanese Metallurgy & Forge-to-Equipped Parity)
- **CURRENT_DEFECT:** `POOR_LIGHTING`, `GENERIC_MATERIAL` — Verified in `src/game/item_art_engine.mjs:574–594` and `src/shared/kizuna_craft_library.mjs:928, 1029`: `CALIBRATION_8_RECIPES.seppukublade` already specifies authentic `japanese_sword_fittings`, `shakudo_patina`, `hamon_wave`, `tsuba`, `tsuka-ito`, and flush gold `menuki`, yet Forge/Inventory item cards render against flat near-black `#050508` void without raking pedestal bounce light, metallic bevel specular separation, or verified 1:1 silhouette parity when equipped on Happi.
- **RESEARCH_EVIDENCE:**
  - *Japanese Swordcraft & Metallurgy* (`references/global_art_history.md` & `fashion_armour_metallurgy.md`): differential clay-quenched crystalline *hamon* wave separating glossy martensite edge from darker *ji* steel, deep violet-black patinated *shakudo* *tsuba* guard, diamond-wrapped *tsuka-ito* over textured *samegawa* rayskin, and brass *habaki* collar.
  - *Jasper Johns* (*Flag*, 1954–55, MoMA) & *Path of Exile* item craft: bold iconic silhouette enriched by frozen tactile micro-strata and unmistakable metallic light response.
- **ARTISTIC_PRINCIPLE:** Legendary weapons look heirloom-grade when **every functional joint (tang → *tsuka* → *tsuba* → *habaki* → tapered *hamon* blade) responds differently to one motivated raking light**.
- **PROPOSED_CHANGE:**
  1. Upgrade the item presentation backdrop in `item_art_engine.mjs` from flat `#050508` to a subtle **warm-to-cool velvet slate pedestal vignette (`#141926 → #0d1018`)** with a motivated upper-left `38°` raking key catchlight and cool lower-right bounce rim so *shakudo* violet-black metal never disappears into the frame.
  2. Route `seppukublade`'s blade edge, frosted *hamon* wave, *shakudo* *tsuba*, and wrapped *tsuka-ito* through distinct ASCII material contrast (Bank 2 sharp metallic facets `< > / \ ◈` on steel/gold vs. Bank 0 matte cord-weave on grip).
  3. Verify `WEAPON_SOCKET_R` silhouette parity between `item_art_engine.mjs` card, `KIZUNA_CHARACTER_FORGE.html` 3D preview, and Happi's live equipped sprite.
- **EXPECTED_RENDER:** `seppukublade` gleams as a museum-grade *wakizashi/tanto* relic where the wavy frosted *hamon*, flush gold *menuki* dots, patinated *shakudo* guard, and braided hilt read crisply both inside Inventory/Forge cards and in Happi's hand.
- **VIDEO_TEST:** Mandatory `30s` capture (`G13`) covering Item Forge turntable (`FINAL_ASCII` + `LIT_3D_PBR`), Inventory hover card, and live Arena equip + swing frames confirming visual parity and zero black-crush.
- **CREATOR_STATUS:** `PENDING_CREATOR_APPROVAL`

---

## Case Study 6: Opening Cinematic Shot 1 (`shot_1_sahra_missing` — Stage 0 Sunlit Living World)
- **CURRENT_DEFECT:** `ART_STYLE_MISMATCH`, `POOR_LIGHTING`, `VISUAL_DESYNC` — Verified in `src/game/cinematics_tutorial.mjs:163–177, 740–890`: `shot_1_sahra_missing` opens in midnight `#0c1628` with a crescent moon, starfield, `'astral_sanctum'` frost streaks, and caption `"pressed into the frost"`, directly contradicting KIZUNA's canonical joyful, colourful, sunlit living-world opening; additionally line `876` calls `sampleWindWaveGrassGlyph`, which evaluates `swayX = NaN` (`ascii_material_shaders.mjs:677`).
- **RESEARCH_EVIDENCE:**
  - *Daphne Odjig* (*Odjig Family*, AGO), *Joan Mitchell* (*La Grande Vallée* sunlit chords), *Secret of Mana* (`Entries #2, #6`), *Studio Ghibli* & *Stardew Valley*: living sunlit emerald-and-ochre worlds with drifting breeze petals and warm chromatic shadows build immediate emotional attachment.
  - *KIZUNA Canonical Arc* (`SKILL.md` §1): **`SAHRA MISSING -> HAPPI SEARCHES -> FALL -> CITADEL ARRIVAL`** — Beat 1 MUST shine in Stage 0 daylight so Beat 2 twilight unease, Beat 3 fall, and Beat 4 Citadel arrival feel earned.
- **ARTISTIC_PRINCIPLE:** Emotional tragedy hits hardest in **broad, warm daylight**—seeing Sahra's lone bright ribbon fluttering on warm sunlit garden flagstones while grass waves peacefully in the morning breeze hurts infinitely more than generic dark-fantasy midnight frost.
- **PROPOSED_CHANGE:**
  1. Fix `sampleWindWaveGrassGlyph` (`w.dx -> w.vx`) so morning meadow grass and wildflowers sway continuously across the foreground and sunlit courtyard edge.
  2. Re-light `shot_1_sahra_missing` strictly to **Stage 0 Sunlit Living World** (`#7dc4f5` sunlit sky wash, `#fff3d1` warm morning sunbreak beams, `34%–44%` warm sunlit flagstone & emerald meadow floor, `#1b353b` chromatic botanical shadows, drifting sunlit pollen/petals).
  3. Reframe the focal prop storytelling without breaking the 4-beat skeleton: Sahra's vivid ribbon rests on warm sunlit garden stone beside wildflowers (replacing `"pressed into the frost"` midnight imagery), then smoothly shifts lighting temperature toward **Stage 1 amber twilight** in `shot_2_happi_searches` before the fall into Stage 2 Citadel Wonder.
- **EXPECTED_RENDER:** Beat 1 opens like a living hand-painted storybook in `1,152,000`-cell painterly ASCII—warm golden sunbeams, swaying emerald grass, azure sky, and a heartbreakingly quiet sunlit courtyard where Sahra's ribbon catches the breeze—before darkening naturally across Beats 2–4.
- **VIDEO_TEST:** Mandatory `45–60s` full `Beat 1 -> Beat 4` opening cinematic video recording (`G13`) inspecting `t=0s, 2s, 4s` consecutive frames of Shot 1 (confirming live wind grass motion, zero `NaN` drops, warm Stage 0 palette) and smooth lighting transition through Shot 4 Citadel Arrival.
- **CREATOR_STATUS:** `PENDING_CREATOR_APPROVAL`
