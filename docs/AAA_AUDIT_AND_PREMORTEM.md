# KIZUNA / Anvil2D — Senior Engineering & Senior Game Design AAA Gap Audit & Launch Pre-Mortem

**Prepared:** 2026-12-24  
**Scope:** Full-release readiness audit of the KIZUNA / Anvil2D repository (`KIZUNA.html`, `src/engine/`, `src/game/`, `src/shared/`, `src/server/`, `server.js`, `models/pack/`, `KIZUNA_CHARACTER_FORGE.html`, `KIZUNA_CREATOR_SANDBOX.html`).  
**Standard Benchmarked Against:** Commercial AAA / AA+ action-RPG & boss-rush shipping quality (visual unity, combat readability, 60 FPS streaming budgets, zero placeholder leakage, onboarding & retention, online multiplayer reliability, accessibility, and sustainable production pipelines).

---

## Executive Verdict

KIZUNA / Anvil2D already possesses **rare, genuinely impressive core engineering**:
- A clean zero-GC fixed-timestep engine kernel (`src/engine/`), 1:1 `38°` projection-to-telegraph unity (`verify:38deg`, `maxErr = 0.000e+0`), a GPU WebGL2 micro-ASCII shader (`src/shared/webgl_ascii_shader.mjs`), 70 automated `.test.mjs` suites, hardened atomic persistence + LAN co-op WebSocket synchronization, and a rich creator suite (Character Forge + Creator Sandbox + new `lore_factory_ingest.mjs` pipeline).

**However, KIZUNA is NOT ready for a commercial AAA full release.** Today it sits at a strong **vertical-slice / early-access technical prototype (~55–65% of full-release polish)**. Shipping in its current state would trigger severe player drop-off from **500 MB of uncompressed JSON pack downloads**, **unfinished `EXCEL_SLOT_TBD` encounters & debug text leaking into player UI**, **23,000-line single-file HTML monoliths**, **visual style fracture across biomes/silhouettes**, and **high onboarding cognitive overload**.

Below is the complete **Senior Dev Audit**, **Senior Game Design Audit**, **Launch Pre-Mortem**, and **Phased AAA Remediation Plan**.

---

## Part 1: Senior Engineering Director — Technical AAA Gap Audit

### 1.1 Unfinished Content & Dev Strings Leaking into Player Runtime (Severity: P0 — Ship Blocker)
Several unfinished boss slots and placeholder packs exist in production registries and surface directly in live gameplay:
- **Live placeholder UI leakage:**
  - `KIZUNA.html:4990` announces directly to the player: `SECRET 3: STORM SOVEREIGN — Optional Three-Stone Encounter (EXCEL_SLOT_TBD Guard Active)`.
  - `src/game/terrain_arena_system.mjs:362` names an arena `'Stormpeak Arena (HELD EXCEL_SLOT_TBD)'`.
- **5 unfinished boss / attack slots tracked in `src/game/contracts.mjs:370–374`:**
  - `crystalwarden` (`0/7` completed — also absent from `BOSS_CATALOG_28` / `SECRET_BOSS_CATALOG`), `porkking` (`0/7`), `hollowwarden` (`0/7`), `storm` (`0/7`), and `indie_a06` (`6/7`).
- **3 stub `.kpack.json` bundles in `models/pack/`:**
  - `boss_gatekeeper.kpack.json` (**3.0 KB**), `boss_storm.kpack.json` (**3.2 KB**), and `core_secrets.kpack.json` (**3.3 KB**) compared to **11–30 MB** for full boss packs.

**Fix Required:** Complete or cut every `EXCEL_SLOT_TBD` boss before release, replace all stub packs with full authored packs, and add a CI release gate that fails the build if `EXCEL_SLOT_TBD`, `HELD`, or `< 50 KB` boss packs appear in player-facing registries.

---

### 1.2 Asset Payload Bloat & Streaming Architecture (Severity: P0 — Ship Blocker)
- **`models/pack/` totals 500 MB** of uncompressed `.kpack.json` text files:
  - `boss_conductor.kpack.json`: **30 MB**
  - `boss_timeoracle.kpack.json`: **28 MB**
  - `boss_bananqueen.kpack.json` & `boss_sugarplum.kpack.json`: **21 MB** each
  - `boss_dreadnot.kpack.json`, `boss_gargantua.kpack.json`, `boss_thorndjinn.kpack.json`: **20 MB** each
  - `core_heroes.kpack.json`: **12 MB**
- **Impact on real players:**
  - Parsing a 20–30 MB JSON file on the main browser thread (`JSON.parse`) causes **300–900 ms frame hitches** on mid-tier hardware and spikes V8 heap by 3–5× raw JSON size (~100–150 MB per boss swap).
  - Over a typical 25 Mbps connection, downloading a single 30 MB uncompressed boss pack stalls transition by **10+ seconds** without gzip/Brotli or binary delta compression.
- **GLB pipeline under-populated:** `models/glb/` currently holds only **2.0 KB**; bespoke 3D meshes are not yet populated across the roster (the newly added `scripts/tools/lore_factory_ingest.mjs` CLI directly enables fixing this).

**Fix Required:**
1. Introduce a binary `.kpackb` (or gzipped/zstd MessagePack + flat `Uint8Array`/`Uint16Array` RLE buffers) format decoded inside a **Web Worker**, reducing 500 MB to ~35–60 MB on wire and eliminating main-thread `JSON.parse` stalls.
2. Add an async preload queue + deterministic loading screen progress bar + LRU eviction cache (max 2 active boss packs resident in RAM).
3. Serve immutable content-hashed assets with `Cache-Control: public, max-age=31536000, immutable` + Brotli/gzip compression in `server.js` (currently dev/static routes disable caching or serve uncompressed JSON).

---

### 1.3 Monolithic File Concentration & Maintainability Risk (Severity: P0 — Production Velocity Blocker)
Current line counts across core files (65,460 lines concentrated in just 10 files):
| File | Lines | Risk |
| --- | ---: | --- |
| `KIZUNA_CREATOR_SANDBOX.html` | **23,331** | Untestable inline JS/CSS/HTML monolith; impossible to diff or refactor safely |
| `src/shared/kizuna_modular_part_kit.mjs` | **8,821** | Mixes geometry builders, palettes, serialization, recipes, and rigging in one module |
| `KIZUNA_CHARACTER_FORGE.html` | **8,206** | Inline UI + 3D viewport + material lab + export logic tightly coupled |
| `KIZUNA.html` | **6,356** | Game loop, HUD, menus, cutscenes, save UI, co-op glue, and debug overlays in one HTML file |
| `src/game/boss_director.mjs` | **4,765** | All 28+ boss catalogs, AI policies, attack scripts, and phase hooks in a single file |
| `src/shared/three_world_scenes.mjs` | **4,520** | Title cathedral, citadel hub, and all biome 3D scenes coupled in one file |
| `src/game/arena_renderer.mjs` | **3,445** | 15-layer composite, HUD overlays, telegraph rendering, VFX draw calls combined |
| `src/game/combat_engine.mjs` | **3,254** | Player kinematics, damage formulas, combo triggers, projectiles, and status effects |
| `server.js` | **1,496** | Static routing, REST APIs, pipeline process spawning, and WebSocket server in one file |

**Fix Required:**
- Split `KIZUNA.html`, `KIZUNA_CHARACTER_FORGE.html`, and `KIZUNA_CREATOR_SANDBOX.html` into thin HTML shells + ES module feature packages (`src/ui/`, `src/forge/`, `src/sandbox/`).
- Split `boss_director.mjs` into per-boss data/behavior modules (`src/game/bosses/<bossId>.mjs`) and `three_world_scenes.mjs` into per-biome scene modules.
- Adopt a real production build pipeline (Vite/esbuild bundle + tree-shaking + source maps + SRI hashes) instead of shipping raw unminified ESM and inline HTML scripts.

---

### 1.4 Legacy Coupling & Dead-Weight Artifacts (Severity: P1)
- `server.js:280, 392, 1385–1466` still spawns `kizuna-2-handoff/scripts/kizuna_pipeline.mjs`, reads `kizuna-2-handoff/pipeline/roster_body_production_queue.json`, and serves `/kizuna-2-handoff/` static directories.
- `KIZUNA_Complete_Edition.html` (**1.38 MB**) sits in the repository root as a deprecated legacy artifact.
- Duplicate/legacy files inflate surface area and risk accidental edits to dead code paths.

**Fix Required:** Migrate the remaining pipeline scripts out of `kizuna-2-handoff/` into `scripts/`, remove `/kizuna-2-handoff/` routes from `server.js`, and archive/delete `KIZUNA_Complete_Edition.html`.

---

### 1.5 Networking & Multiplayer Reality Check (Severity: P1)
- Current co-op (`src/server/lan_multiplayer.mjs` + `src/game/lan_coop_client.mjs`) is **LAN-only WebSocket** over a local Node host.
- **Missing for AAA Online Co-op:**
  - No NAT traversal / WebRTC data channels / authoritative relay or dedicated matchmaker for internet play.
  - No lag compensation, input buffer tuning, or smooth client-side prediction + server reconciliation for `80–180 ms` RTT (players outside LAN will feel rubber-banding on dashes and unfair hit registration on fast boss tells).
  - No reconnection/session-resume token if a player drops mid-boss-fight.
  - No host migration or anti-cheat sanity bounds on client-submitted custom `.krecipe.json` / item stats in co-op lobbies.

---

### 1.6 Production Operations, Packaging & Observability (Severity: P1)
- **No crash/error telemetry:** Unhandled WebGL context loss (`webglcontextlost`), shader compile errors on Intel/Apple/AMD mobile GPUs, or out-of-memory pack failures fail silently with no structured diagnostic capture or graceful fallback.
- **No automated visual-regression CI:** 70 logic/math tests exist, which is great, but there is no headless Chromium golden-frame SSIM/perceptual-diff gate in CI to catch regressions in the 1.1M-cell micro-ASCII shader, lighting balance, or HUD clipping (partially mitigated now by adding `.github/skills/visual-qa-verification/SKILL.md`, but needs CI automation).
- **No desktop/distribution packaging:** No Electron/Tauri/Steamworks wrapper, no cloud-save conflict resolution, no auto-updater, and no hardware-tier auto-benchmarking (e.g., auto-scaling micro-ASCII cell density from 1.15M down to 600K/350K on integrated GPUs to preserve locked 60 FPS).

---

## Part 2: Senior Game Design Director — AAA Experience & Art Audit

### 2.1 Visual Cohesion & "One-World" Art Direction (Severity: P0 — Core Aesthetic Blocker)
The user themselves accurately diagnosed this at ~55%:
- **Procedural-primitive silhouette bleed:** Too many world props, arena landmarks, and secondary characters still read as recognizable geometric primitives (cylinders, cones, icosahedrons, stacked boxes) rather than hand-sculpted architecture and organic anatomy.
- **Cross-surface tonal fragmentation:** Title screen, Citadel Hub, combat arenas, character portraits, and UI overlays still vary in value contrast, saturation discipline, and shadow anchoring. When the 1.1M-cell micro-ASCII filter compresses tones, muddy mid-tones collapse into noise unless **3-value lighting separation** (bright focal rim, controlled desaturated mid-ground, deep grounded cast shadow) is enforced universally.
- **Micro-ASCII readability vs. shimmer:** At `~1,440 × 780` (`1.12M` cells), sub-pixel camera drift causes shimmering moiré (which we just eliminated on the Title Screen by locking camera drift in `src/shared/three_world_scenes.mjs:2272–2275`). The same discipline must apply to every static UI backdrop, cutscene establishing shot, and subtle ambient motion.

**Design Prescription:**
1. Enforce the **Dota 2 Value Pyramid** strictly across all 5 biomes: ground plane luminance capped at `22%–38%`, architectural props `30%–55%`, hero/boss silhouettes and key attacks `65%–98%` with dark contact shadows underneath.
2. Replace generic primitive props with authored `.glb` silhouettes built via the new `lore:ingest` Nano Banana Pro -> GLB -> Character Forge pipeline, grounded in the Xianxia / Wuxia / Incan / West African sacred-horology material vocabulary in `src/shared/universe_art_bible.mjs`.
3. Add **per-biome color scripts** (mood boards + LUT/shader uniform presets) so every biome has an unmistakable 3-color identity without breaking character readability.

---

### 2.2 Combat Clarity, Anticipation & "Game Feel" (Juice) (Severity: P0)
- **Telegraph-to-Animation Unity:** Math parity (`maxErr = 0.000e+0`) guarantees fair hitboxes, which is rare and commendable. However, **fair hitboxes alone do not create great combat feel.** Players read boss attacks by **silhouette anticipation poses** (wind-up recoil, weapon glint, audio pitch rise, squash-and-stretch, hitstop freeze frames, and recovery vulnerability windows) *before* they read floor decals.
- **Visual Noise Ceiling in Multi-Effect Fights:** With 36 Drop Skill combos, elemental reactions, item auras, adds, and boss bullet patterns active simultaneously, screen readability can collapse during phase transitions.

**Design Prescription:**
- Enforce a strict **3-Beat Attack Grammar** on all 28 bosses:
  1. **Anticipation (350–700 ms):** Distinct silhouette pose + directional glint + rising audio cue + ground telegraph fill.
  2. **Active Impact (80–160 ms):** Crisp hitstop (`40–65 ms` on heavy hits), directional camera impulse (clamped, never nauseating), high-contrast impact flash.
  3. **Recovery / Punish Window (500–900 ms):** Visible boss stagger/exhaustion pose that clearly invites the player to commit a heavy combo.
- Add a **VFX Priority Budget**: Boss lethal attacks > Player dodge/parry window > Elemental procs > Ambient particles. Auto-dim non-lethal ally/ambient particles by 50% when a lethal boss telegraph is active.

---

### 2.3 Onboarding & Cognitive Overload (Severity: P0 — Day-1 Retention Killer)
- KIZUNA exposes an enormous system surface area rapidly: **233 items**, **36 Drop Skill combos**, elemental synergies, crafting/forging, boss escalation tiers, secret stones, and co-op mechanics.
- Without staged progressive disclosure, new players hit **decision paralysis within 15 minutes** and either mash basic attack (missing the depth) or bounce off the inventory/UI density.

**Design Prescription:**
- **The 15-Minute Golden Path:**
  - **Minutes 0–3:** Movement, dodge-roll i-frames, and 1 basic combo in a focused opening encounter with zero menu clutter.
  - **Minutes 3–8:** Introduce 1 signature Drop Skill + 1 boss telegraph punish loop (forced readable success moment).
  - **Minutes 8–15:** Unlock first crafted gear upgrade and elemental reaction with a clear visual side-by-side stat delta (`+24% Break Damage`, live DPS dummy feedback).
- Hide advanced Forge/Sandbox/Escalation knobs behind clean progression milestones or an explicit "Veteran / Creator Mode" toggle.

---

### 2.4 Audio Identity & Adaptive Soundscape (Severity: P1)
- Procedural WebAudio synthesis (`src/game/sound_engine.mjs`) keeps bundle size tiny and guarantees zero copyright risk, **but** pure synth/chiptune-style cues cannot match AAA tactile weight (metallic clangs, sub-bass boss footsteps, fabric/wind ambience, layered orchestral/taiko/koto/kalimba/andean-flute interactive stems that escalate across Boss Phases 1 → 2 → 3).
- **Fix Required:** Hybrid audio engine — keep procedural pitch/variation DSP, but layer real high-bitrate `.opus`/`.ogg` sample stems for core impacts, footsteps, elemental foley, and 3-tier adaptive boss music transitions.

---

### 2.5 Progression Economy, Endgame Loop & Accessibility (Severity: P1)
- **Endgame Motivation:** Beyond beating the boss roster once, AAA action-RPG players expect a clear mastery ladder: transparent build crafting (deterministic target-farming for item sets), seasonal/challenge modifiers with cosmetic rewards, combat breakdown recap ("Killed by Frost Shatter — 420 Ice DMG, missed 220 ms dodge window"), and an in-game Bestiary/Codex with lore entries unlocked by defeating bosses cleanly.
- **Accessibility & Input Parity (Required for Modern Releases):**
  - Full **key rebinding** (keyboard + mouse + gamepad) persisted per profile.
  - **100% Gamepad UI Navigation** (D-pad/stick focus ring across Title, Citadel Hub, Inventory, Stash, Pause, and Co-op Lobby — currently heavily mouse-centric).
  - **Colorblind telegraph presets** (Deuteranopia / Protanopia / Tritanopia — do not rely solely on red vs. cyan telegraphs; pair colors with distinct patterns/shapes: dashed vs. hatched vs. concentric rings).
  - **UI Scale (80%–140%)**, **Screen-Shake Intensity slider (0%–100%)**, **Micro-ASCII Density Quality preset (Ultra 1.15M / High 650K / Performance 350K / Clean 3D)**, and **i18n/localization string table extraction** (currently English strings are hardcoded across 40,000+ lines of HTML/JS).

---

## Part 3: Launch Pre-Mortem — *"It's 6 Months Post-Launch and KIZUNA Failed. Why?"*

Assuming we shipped the current codebase commercially without fixing the gaps above, here are the **7 most likely failure modes**, ranked by lethal impact:

| Rank | Failure Scenario | Likelihood | Impact | Exact Codebase Root Cause | Preventative Exit Gate |
| :---: | :--- | :---: | :---: | :--- | :--- |
| **1** | **"Unplayable Loading & Mid-Fight Stutters"** — Reviews cite 15-second freezes before bosses and browser tab crashes on 8 GB laptops. | **95%** | **Fatal (P0)** | `models/pack/` is **500 MB** of uncompressed JSON (`boss_conductor` 30 MB, `boss_timeoracle` 28 MB) parsed synchronously without Worker streaming or LRU eviction. | Convert packs to binary compressed format + Web Worker decode; total initial boot `< 15 MB`, boss swap `< 250 ms`, steady heap `< 450 MB`. |
| **2** | **"Feels Like an Unfinished Beta"** — Streamers hit `EXCEL_SLOT_TBD` banners and 3 KB stub bosses live on Twitch. | **90%** | **Fatal (P0)** | `KIZUNA.html:4990` live announcement, `terrain_arena_system.mjs:362`, `contracts.mjs:370–374`, 3 KB stub packs (`boss_gatekeeper`, `boss_storm`, `core_secrets`). | Zero `EXCEL_SLOT_TBD` / `HELD` strings in shipping builds; 100% of playable bosses pass 7/7 attack parity + visual sign-off. |
| **3** | **"Pretty Tech Demo, Can't Tell What Hit Me"** — Players praise the ASCII shader on screenshots but refund after 40 minutes because primitive shapes + dense VFX obscure boss tells. | **80%** | **Severe (P0)** | Geometric-primitive props mixed with high-frequency 1.1M-cell micro-ASCII + uncapped simultaneous VFX + uneven boss anticipation poses. | Enforce Dota 2 3-value lighting pyramid, VFX priority budget, 3-beat boss anticipation audit, and golden-frame 1080p visual QA pass on all 5 biomes. |
| **4** | **"Overwhelmed in the First 20 Minutes"** — 65%+ of players quit before Boss 2 due to UI/item/combo wall of complexity. | **75%** | **Severe (P0)** | 233 items + 36 combos + dense HUD presented without progressive onboarding or clear stat feedback. | Playtest 15-minute Golden Path with 10+ cold testers; require `>= 85%` completion of Boss 1 without external explanation. |
| **5** | **"Patch Day Broke Everything"** — Hotfixes to combat or UI cause cascading regressions across Forge/Sandbox/Live game; dev velocity collapses. | **85%** | **High (P1)** | `KIZUNA_CREATOR_SANDBOX.html` (23,331 lines), `kizuna_modular_part_kit.mjs` (8,821 lines), `KIZUNA_CHARACTER_FORGE.html` (8,206 lines), `KIZUNA.html` (6,356 lines), plus `kizuna-2-handoff/` coupling. | Modularize HTML monoliths into ES packages + bundler; remove `kizuna-2-handoff/` & `KIZUNA_Complete_Edition.html`; CI enforces bundle + unit + visual diff. |
| **6** | **"Co-op Only Works on LAN / Laggy Online"** — Players buy KIZUNA to play with friends online and refund when LAN-only WebSockets fail across routers. | **70%** | **High (P1)** | `src/server/lan_multiplayer.mjs` lacks NAT traversal/relay, client prediction/reconciliation for >80 ms RTT, and reconnect recovery. | Ship WebRTC / relay lobby codes + 150 ms simulated-latency soak test (`0` desyncs over 30-min boss run) OR market strictly as Local/LAN Co-op. |
| **7** | **"Integrated GPUs & Steam Deck Crawl at 18 FPS"** — Non-RTX players hit sub-20 FPS from 1.15M micro-ASCII + 2048px shadows with no quality ladder. | **65%** | **High (P1)** | Fixed high-density shader grid & shadow resolution without hardware tier auto-detection or user graphics presets. | Add 4-tier graphics quality scaler (`Ultra / High / Medium / Steam Deck`) verified at locked 60 FPS on integrated GPU baseline. |

---

## Part 4: Prioritized AAA Ship-Readiness Roadmap

### Phase 1 — Stop the Bleeding & Lock Content Integrity (Weeks 1–3)
1. **Eliminate all `EXCEL_SLOT_TBD` & stub packs:** Finish or cleanly cut `crystalwarden`, `porkking`, `hollowwarden`, `storm`, `indie:A06`, `boss_gatekeeper`, and `core_secrets`. Remove debug strings from `KIZUNA.html:4990` and `src/game/terrain_arena_system.mjs:362`.
2. **Binary compressed pack format + Web Worker streaming:** Shrink `models/pack/` from 500 MB raw JSON to `< 60 MB` binary compressed, add loading bar & LRU boss pack eviction.
3. **Retire legacy baggage:** Remove `KIZUNA_Complete_Edition.html` and migrate `kizuna-2-handoff/` dependencies out of `server.js`.
4. **Graphics Quality Ladder + WebGL Context-Loss Recovery:** Add 4-tier Micro-ASCII/shadow quality selector + automatic FPS fallback.

### Phase 2 — Visual Unity & Combat Feel Elevation (Weeks 4–8)
1. **Populate `models/glb/` via `npm run lore:ingest` + Character Forge:** Replace primitive placeholder props and biome landmarks across all 5 biomes with sculpted beveled/lathed `.glb` assets grounded in `universe_art_bible.mjs`.
2. **Biome Value & Lighting Audit:** Apply automated Chromium visual-regression QA (`visual-qa-verification` skill) across Title, Citadel, and all 5 biomes; enforce 3-value separation and stationary UI camera framing.
3. **Combat Juice & VFX Priority Pass:** Implement 3-beat anticipation/hitstop/recovery polish and lethal-telegraph VFX dimming across the boss roster.
4. **Hybrid Adaptive Audio:** Layer real foley + 3-phase adaptive boss music stems over `sound_engine.mjs`.

### Phase 3 — Architecture Modularization, UX & Release Engineering (Weeks 9–14)
1. **Decompose Monoliths:** Split `KIZUNA.html`, `KIZUNA_CHARACTER_FORGE.html`, `KIZUNA_CREATOR_SANDBOX.html`, `boss_director.mjs`, and `kizuna_modular_part_kit.mjs` into bundled feature modules.
2. **15-Minute Golden Path Onboarding + Accessibility:** Progressive system unlocks, full gamepad UI navigation, key rebinding, colorblind telegraph patterns, UI scale, and extracted i18n string tables.
3. **Online Co-op & Release Packaging:** Add relay/WebRTC lobby codes + latency soak testing, crash diagnostics, desktop/store wrapper, and closed-beta telemetry before 1.0 launch.

---

## Part 5: Wave 1–3 Blocker Closure & 12-Month Premortem Governance Addendum (2026-12-28)

### Blocker Closure Status (10/10 Remediation Applied)
1. **Sandbox Boot & HTML Inline Script Gate:** Repaired missing closing parenthesis in `KIZUNA_CREATOR_SANDBOX.html`, replaced broken `/kizuna-2-handoff/...` dynamic imports with `/src/shared/...`, fixed `pipeline/approved_boss_baselines.json` path, and wired `scripts/check_html_inline_scripts.mjs` into `npm run lint` and `npm run build`.
2. **Sandbox, Unified Studio & Cold Review Previews:** Wired live Boss, Creature, Hero, Mob, Item, and Projectile (`.kpack.json`) previews across `KIZUNA_CREATOR_SANDBOX.html`, `src/forge/unified_studio_ui.mjs`, and `KIZUNA_COLD_REVIEW.html` (`drawScaleComparisonRuler()` now renders real decoded `boss_wobble` and `boss_honeybear` sprites instead of placeholder boxes).
3. **Black WebGL Canvas Recovery:** Added persistent 2D snapshot buffering (`_lastTitleRenderCanvas`), immediate initial title/forge WebGL ASCII renders before async warmup, async stone texture re-render trigger, and software-WebGL (`isSoftwareGl`) shadow/compile guards across `/play` and `/forge`.
4. **Citadel `6×8` Stonework & Outline Restraint:** Restored `LEGIBLE_GLYPH_CELL_W = 6`, `LEGIBLE_GLYPH_CELL_H = 8` (`240×113` at `1440×900`, `1,296,000` micro-samples), stabilized `STONE` (`matId < 0.25`) into `6×3` macro ashlar courses with suppressed shadow noise, and disabled internal masonry double-outlining in favor of single-sided outer depth silhouettes.
5. **Wave 1 Bottom HUD Overlap:** Routed unlocked boss intro captions to the top banner in `arena_renderer.mjs` and hid `#hud-dacer-lore` during active cues in `KIZUNA.html`.
6. **Capeless Happi Redesign (`REMOVE THE CAPE`):** Removed the cape from default Happi across `kizuna_avatars_mobs_items_3d.mjs`, `save_codex.mjs`, `title_citadel_scene.mjs`, `KIZUNA_CHARACTER_FORGE.html`, `KIZUNA_COLD_REVIEW.html`, and rebuilt `models/pack/core_heroes.kpack.json` (+ `.br`) with 3 capeless design candidates (`happi_capeless_duelist_sash`, `happi_capeless_brigandine`, `happi_capeless_archivist_vest`).
7. **Stub `.kpack.json` Population:** Replaced the 3 KB stub bundles with full 38°-pitched packs (`boss_gatekeeper.kpack.json` 8.1 MB, `boss_storm.kpack.json` 7.4 MB, `core_secrets.kpack.json` 511 KB + `.br` sidecars) without mutating any SHA-256-locked packs.
8. **Unit Test & Reference Skill Reconciliation:** Restored `overheadPoolX` skylight shaft in `cinematics_tutorial.mjs` and added explicit `3-Authority Split`, `NOT_MOUNTED_ON_DISK`, and 6 `WAVE6_REFS` documentation in `.github/skills/anvil2d-master-art-department/`.
9. **Anvil2D Standalone SDK Closure & Scaffolder:** Updated `scripts/build_dual_releases.mjs` with transitive relative-import closure (`brokenRelativeImports.length === 0`) and added `scripts/create_anvil2d_project.mjs`.
10. **Playable Non-KIZUNA Engine Demo:** Upgraded `examples/non_kizuna_engine_demo/` into playable 60 Hz Canvas2D ASCII arena *Starward Bastion* powered strictly by `src/engine/index.mjs` while preserving deterministic `runNonKizunaDemo(4242)`.

### Remaining Structural Risks (Tracked by Independent Premortem)
- Creator visual approval (`CREATOR_APPROVED`) cannot be self-certified by automated scripts or agents.
- Monolithic HTML files (`KIZUNA_CREATOR_SANDBOX.html`, `KIZUNA_CHARACTER_FORGE.html`, `KIZUNA.html`) and large uncompressed `.kpack.json` assets (`~431.5 MB` raw / `.br` compressed) remain active medium-term release engineering risks requiring staged modularization and hardware-GPU frame-pacing verification.

