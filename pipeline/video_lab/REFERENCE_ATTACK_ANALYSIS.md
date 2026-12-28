# Reference Attack Analysis — Timestamped Consecutive-Frame Combat Evidence

> **Scope:** Timestamped, frame-verified attack breakdowns extracted exclusively from **decoded video frames examined on disk** (`public/assets/aistudio/*.mp4` + recovered Secret of Mana MP4s), strictly separating **Observed Visual Events** from **Inferred/Unverified Mechanics**. Complements the text-and-diagram ARPG/WoW reference manuals in `.github/skills/anvil2d-master-art-department/references/`.

---

## 1. Verified Consecutive-Frame Attack Sequences

### Sequence A — Diablo Red Lightning Hose (`zOVbpaO0TvI`, Part 06 `1df7347a`, `00:58.0–01:02.0`)
- **Evidence Sheet:** `.playwright-cli/ref_part06_1df7347a/part06_diablo_hose_consecutive.jpg` (`0.5s` consecutive frames).
- **Observed Visual Events:**
  - `00:58.5`: Diablo locks stance facing target, planting both heels and pulling claws back across torso (**Anticipation / Body Loading**).
  - `00:59.0`: Bright crimson-white ignition flares at chest/mouth origin (**Telegraph / Release**).
  - `00:59.5–01:01.0`: Continuous roaring crimson-pink beam with pure white core sweeps smoothly across dark stone floor, casting warm red reflections onto adjacent pillars (**Travel / Active Damage**).
  - `01:01.5`: Beam cuts cleanly without lingering visual fog; Diablo drops back to stride recovery (**Recovery**).
- **KIZUNA Engineering Decision:** Continuous boss beams require a `0.45s` torso-brace + chest-ignition telegraph before damage ticks begin, pure-white inner spine for `1,152,000`-cell ASCII legibility, and immediate clean shutoff.

### Sequence B — Izual Frost Nova & Cold Cleave (`zOVbpaO0TvI`, Part 10 `da980d6c`, `00:16.5–00:19.5`)
- **Evidence Sheet:** `.playwright-cli/forensic_strips/izual_cold_nova_consec.jpg` (`0.5s` consecutive frames).
- **Observed Visual Events:**
  - `00:17.0`: Izual's sapphire-winged torso compresses; crisp pale-cyan frost spark forms at chest center.
  - `00:17.5–00:18.0`: Thin circular crystalline frost ring expands smoothly flush along the isometric floor plane, staying razor-sharp over dark ash stone.
  - `00:18.5`: Ring reaches max radius and clears completely; chilled hero/minion silhouettes shift unmistakably to deep cobalt blue (`#2563eb`).
- **KIZUNA Engineering Decision:** Radial novas must clear completely after peaking (never leaving muddy blue fog) and use instant cobalt silhouette tinting to communicate slow/chill state.

### Sequence C — Arreat Summit Daylight-Snow Combat: Ancients Whirlwind, Leap & Warlock Ring of Fire (`zOVbpaO0TvI`, Part 09 `29d72def`, `01:12.0–01:18.0`)
- **Evidence Sheet:** `.playwright-cli/forensic_strips/ancients_ww_leap_consec.jpg` (`0.5s` consecutive frames).
- **Observed Visual Events:**
  - `01:12.5–01:14.0`: On bright `~60%` luma daylight snow, **Korlic's Leap Attack** lifts his dark bronze silhouette cleanly off its projected oval ground shadow—immediately communicating height and landing point.
  - `01:14.5`: **Talic's Whirlwind** reads via dark spinning torso + circular metallic weapon-arc ribbon.
  - `01:15.0–01:16.5`: **Warlock Ring of Fire** remains 100% readable *directly on white snow* because discrete flame plumes carry bright white-gold centers bounded by **dark amber-crimson outer contrast rims**.
- **KIZUNA Engineering Decision:** Proves KIZUNA's bright Stage 0 Meadow & Frost/Snow arenas can display crisp fire and melee combat without darkening the floor—enforce dark-amber fire rims and crisp projected ground shadows!

### Sequence D — Warlock Ring of Fire Starburst Initiation (`zOVbpaO0TvI`, Part 16 `b964673d`, `01:51.8–01:59.8`)
- **Evidence Sheet:** `.playwright-cli/ref_part16/part16_grid.jpg`.
- **Observed Visual Events:**
  - `01:51.878`: Exact spawn frame displays `14+` evenly spaced **near-white geometric starburst cores** arranged in a tight ring around the caster.
  - `01:59.869`: Ring expands into discrete flame tongues over warm crimson Worldstone flagstones without washing out Baal's pale ivory silhouette.
- **KIZUNA Engineering Decision:** Add a `1–2` frame geometric starburst initiation flash to KIZUNA radial novas so origin and symmetry read in 16 milliseconds.

### Sequence E — Secret of Mana Aerial Z-Depth Dive & Projected Wing Shadows (`xSgi9f6nWqU`, Part 12 `step_1223_grid.jpg` & Part 13 `step_1219_grid.jpg` & Part 15 `som_part15_grid.jpg`)
- **Evidence Sheets:** `.playwright-cli/recovered_vids/step_1223_grid.jpg`, `step_1219_grid.jpg`, `.playwright-cli/ref_som_part15/som_part15_grid.jpg`.
- **Observed Visual Events:**
  - `step_1223_grid.jpg` (Frames 2–3, Snow Dragon): Enormous dark winged shadow sweeps flush across cool periwinkle-lavender snow directly under the hovering dragon while pale cyan `Freeze Level 7` frost orb blooms cleanly against warm yellow hit sparks.
  - `step_1219_grid.jpg` (Frames 1–2, Blue Dragon & Frames 7–8, Dread Slime): Sunlit stone cobbles with organic moss seams and crisp cast wall shadows keep vibrant hero silhouettes legible; Dread Slime uses a translucent specular shell enclosing bright orange/blue target nuclei.
  - `som_part15_grid.jpg` (`00:08.3` vs `00:24.8`): Distant Mana Beast softens into atmospheric haze while airborne, then snaps to full crisp foreground detail at deck-edge dive range.
- **KIZUNA Engineering Decision:** Every flying/leaping KIZUNA boss (`vespa`, plunging slams, `moonhowl` leaps) must render a crisp `38°` projected ground shadow directly below its XZ coordinate whose scale/opacity responds to `heightZ`.

---

### Sequence F — D2R Act II & Act V Cinematics: Silhouette, Backlighting & Impact Pacing (`RIW5LguE49Y`, Part 2 `956f9c1a` & Part 6 `664dda80`)
- **Evidence Sheets:** `.playwright-cli/d2r_frames/p2_w1_00_60.jpg`, `p2_w2_60_120.jpg`, `p2_w3_120_150.jpg`, `p6_w1_00_60.jpg`, `p6_w2_60_120.jpg`, `p6_w3_120_132.jpg` (yellow burned-in `PTS` timestamps).
- **Observed Visual Events:**
  - `P2 00:00:00.000–00:00:50.000`: Clear 3-plane depth stepping (dark foreground ridge → tiny dark silhouettes in sunlit haze → distant arch), followed by dusk crest transitioning to cool indigo night anchored by one warm campfire focal pool.
  - `P2 00:01:15.000`, `00:01:35.000`, `00:01:40.000`: High-intensity symmetrical cyan-white backlight bursts behind opaque dark armored silhouette in doorway — zero bleed-through across inner torso.
  - `P2 00:01:45.000`, `00:01:55.000`, `00:02:15.000`: Individual brazier chain links and weathered bronze rim catch warm fire specular; campfire renders discrete gold tongues over red coals and lit pebbles.
  - `P6 00:00:20.000–00:01:15.000`: Diagonal warm-brazier-lit flagstone ramp leads eye straight to cool-winged focal actor; anticipation hold (`00:55–01:05`) charges foreground braziers cyan (`01:00`, `01:10`) before asymmetric sword-throw release (`01:15`).
  - `P6 00:01:20.000–00:02:10.000`: Impact flash (`01:20`) → vertical abyss pullback (`01:35–01:50`) → pure white-blue flash (`01:55`) → crisp hard cut to black (`02:00–02:10`).
- **D2R Parts 3 & 5 (`part3-part1`, `part5-part1`, `part5-part2`):**
  - `part3-part1 00:00:25.000`, `00:00:50.000`, `00:01:52.500`, `00:02:05.000`: Doorway backlight silhouette, warm torch carving relief stone, overhead lone torch pool in indigo dark, symmetrical fire walls framing dark temple.
  - `part5-part1 00:00:37.500`, `00:01:40.000`, `00:01:52.500`, `00:02:05.000` & `part5-part2 00:01:52.500`: Backlit billowing cloak, dark foreground archway framing cloaked hero toward crimson banners, vertical courtyard drop, crimson energy ribbons rim-lighting shoulders.

---

### Sequence G — Topson (`s3lIbtPav8Q` Part 07): Mechanical Messiah Multi-Projectile & Sky-Beam Clarity (`00:00:54.000–00:01:09.000`)
- **Evidence Sheets:** `.playwright-cli/topson_frames/topson_part07.jpg` & `.playwright-cli/topson_frames/consec_p07_boss.jpg` (`1 fps` consecutive frames).
- **Observed Visual Events:**
  - `00:00:54.000`: Boss spawns cleanly above a **dark cracked radial crater ground decal**, giving instant visual weight and footprint lock.
  - `00:01:05.000`: Orbital sky-beam lands with a bright **pale-gold vertical shaft + crisp concentric yellow-white impact ring** over daylight sand.
  - `00:01:06.000`: Shaft narrows into a clean lime-green impact disc (zero lingering wash).
  - `00:01:07.000–00:01:09.000`: Diagonal fiery-orange trail + curving electric-blue projectile arc cross the arena simultaneously without occluding the boss core; clean lock rings separate boss and flank add.
- **KIZUNA Engineering Decision:** Bind vertical boss strikes (`boss_director.mjs`, `ascii_vfx_renderer.mjs`) to concentric ground rings + dark contact craters and cap burst fade tails to `<= 0.35s`.

### Sequence H — Topson (`s3lIbtPav8Q` Part 29): The Puppet King Choreography & Multi-Telegraph Hierarchy (`00:00:54.000–00:01:11.000`)
- **Evidence Sheets:** `.playwright-cli/topson_frames/topson_part29.jpg` & `.playwright-cli/topson_frames/consec_p29_boss.jpg` (`1 fps` consecutive frames).
- **Observed Visual Events:**
  - `00:00:54.000–00:01:04.000`: Full theatrical intro choreography wrapped in a tight green silhouette rim — upright pose (`00:54`), high side kick over planted support leg & shadow (`01:00`), raised bow flourish (`01:01`), deep lunge (`01:02`), wide arms-out ready stance (`01:03–01:04`).
  - `00:01:05.000–00:01:10.000`: Calm desaturated circular stone arena bounded by crimson rim + amber edge lamps; overlapping **translucent magenta AoE rings** use razor-sharp `2px` outer rims + concentric dashed inner rings while a **straight turquoise-white beam** cuts straight from the boss origin (`01:10.000`).
  - `00:01:11.000`: Molten orange fire golem pops immediately over the cool magenta telegraph ring via complementary warm/cool contrast.
- **KIZUNA Engineering Decision:** Enforce `>= 25°` pose separation + planted stance-foot XZ lock (`grounded_locomotion_3d.mjs`), `<= 0.16` AoE fill with solid outer + dashed inner timing rings (`attack_spatial_contract.mjs`), and complementary warm/cool summon tinting.

---

## 2. Items 1–4 Implementation & Visual Verification Log (2026-12-26)

- **Scope Executed:** Checklist Items 1–4 merged with Universal Boss/Player Opacity fix. Item 5 (Cinematics) intentionally deferred. Zero `.kpack.json` files mutated; zero videos deleted.
- **Code Changes Applied:**
  1. **Universal Actor Opacity, Dark Rim & Boss Footplates:**
     - `src/shared/three_world_scenes.mjs`: exported and wired `enforceSolidActorMeshOpacity(rig.rootGroup)` on hero/boss/NPC rig mounts (`transparent: false, opacity: 1.0, depthWrite: true, depthTest: true`; VFX/aura/additive meshes excluded).
     - `src/game/kpack_streamer.mjs`: `deriveActorOpaqueUnderlayStyle` clamped `[0.94..0.98]` (`0.96` default); added `#03060a` `1–2px` exterior dark ink contour subpass in both sync `rasterizeRleFrameToCanvas` and incremental `stepIncrementalRasterJob`.
     - `src/game/arena_renderer.mjs`: Layer 7 dark radial cracked boss footplate beneath `ROOT z=0` + strengthened Happi/mob contact ovals.
  2. **Combat Floor Saturation Cap & Telegraph / Reticle Hierarchy:**
     - `src/game/terrain_arena_system.mjs`: exported `COMBAT_FLOOR_MAX_HSV_SAT = 0.36`, `capRgbHsvSaturation` (inward rounding so integer bytes never exceed `0.36`), `capColorHsvSaturation`; applied across all 5 `BIOME_ARCH_PALETTES` stone floors and `applyBiomePresetOverride`.
     - `src/shared/webgl_ascii_shader.mjs`: Pass 2 fragment shader clamps STONE (`matId < 0.25`) HSV saturation `<= 0.36` while preserving vibrant actors, fire, gold, and crystals.
     - `src/game/arena_renderer.mjs`: boss telegraph fill alphas clamped `<= 0.16` with `1.5–2px` solid outer rim + dashed inner timing ring.
     - `src/forge/sandbox_calibration_overlay.mjs`: replaced torso-blocking `TARGET SNAP` circle and `0.85× HURTBOX` oval with thin ground-projected 4-corner brackets and side-offset labels (`TARGET`, `0.85× HB`).
  3. **Beam Spine, Burst Tail Clamp & Back/Front VFX Split:**
     - `src/shared/ascii_vfx_renderer.mjs`: exported `VFX_CLAMPS` (`MAX_BEAM_CORE_PX: 6`, `MAX_BEAM_SHEATH_PX: 18`, `MAX_BURST_FADE_SEC: 0.35`), clamped `drawAsciiMeteorDescentAndImpact` post-impact burst tail `<= 0.35s`, added pure-ASCII `drawAsciiSkyBeamStrike` (zero `ctx.arc`/`shadowBlur`).
     - `KIZUNA_CREATOR_SANDBOX.html`: lifted `❄ ICE BUILD-UP ❄` label above crown (`-22 * scaleMul`); verified Back VFX ordering sits strictly behind Frost's opaque silhouette underlay.
  4. **Grounded Stance-Foot Lock & Pose Contrast:**
     - `src/shared/grounded_locomotion_3d.mjs`: added `plantedFootX`, `plantedFootZ`, `supportFoot`, `stanceLocked`, clean stride freeze when `speed < 1e-3`, plus `computePoseSeparationDeg` / `CANONICAL_COMBAT_POSE_ANGLES` enforcing `>= 25°` separation between idle, windup, and strike.
     - `src/shared/procedural_locomotion.mjs`: exported `clampSoftHipReach` (soft compression above 88% reach) and stride freeze when `speed < 1e-3`.
- **Visual Cold Test Captures (1440×900, Headless Chromium, 0 Errors / 0 Warnings):**
  - Sandbox (`KIZUNA_CREATOR_SANDBOX.html`, Frost A01 F02 default render): `.playwright-cli/items1_4-sandbox-frost-a01-f05.png` — opaque Frost body + `#03060a` rim, calm desaturated stone floor, hex `ICE BUILD-UP` sigil cleanly behind Frost's wings/head.
  - Live Arena Intro (`KIZUNA.html?autostart=1&boss=frost`): `.playwright-cli/items1_4-combat-frost-live.png` — dark cracked boss footplate beneath Frost `ROOT z=0`, opaque `#03060a` ink-rimmed Frost, orbiting mobs, and Happi popping cleanly over desaturated flagstones.
  - Live Arena Active Play + Movement Clip: `.playwright-cli/items1_4-combat-frost-after.png` & `.playwright-cli/items1_4-combat-clip-live.webm` — clean WASD movement/stop, zero console errors/warnings.
- **Observed Follow-Up Note:** In Sandbox view, `STATE` is module-scoped so automation landed on `F02` instead of `F05`, and Happi's Sandbox reference marker uses a separate cyan-green oval inside `KIZUNA_CREATOR_SANDBOX.html`.
- **Verification Gates Passed (Sequential):**
  - `compile_applet` & `lint_applet`: PASS
  - `node scripts/verify_38deg_projection_unity.mjs`: `9/9 passed` (`30/30` `.kpack.json` packs untouched, `maxErr=0.000e+0`, `ctx.shadowBlur=0 ctx.filter=0`)
  - Targeted `node --test`: `24/24 passed` (`combat_readability_and_parity_items_1_4`, `canonical_names_and_perf_budget`, `ascii_128_glyph_and_scale_unity`, `audit_verdicts_shader_and_ronin_parity`, `boss_identity_and_ascii_defaults`)
  - Caveat: Full `npm run test:all` was not re-run (previously hit a 15-min timeout); no `.git` directory exists in this container.
