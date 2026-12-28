# KIZUNA / ANVIL2D — Flash-Lite 3.5 Unambiguous Execution Worklist

**Document Authority:** Planning Mode Deliverable 5 (`pipeline/KIZUNA_FLASHLITE_EXECUTION_WORKLIST.md`)  
**Planning Agent:** Gemini Neon | **Integration Owner (Mode B):** Gemini Helium | **Implementation Workers:** Flash-Lite 3.5 + Parallel Agents  
**Hard Locks (NEVER VIOLATE IN ANY TASK):**
1. **NEVER mutate the 6 SHA-256 protected benchmark boss packs** (`ronin`, `brinebeard`, `frost`, `lina_reverse`, `vespa`, `moonhowl`), `src/shared/kizuna_items_db_233.mjs`, `KIZUNA_Complete_Edition.html`, or `pipeline/archive/KIZUNA_CREATOR_SANDBOX.pre_upgrade.html`.
2. **NEVER reduce `TARGET_MICRO_ASCII_CELLS` below `1,152,000`** (`src/shared/webgl_ascii_shader.mjs:23`). Optimize GPU execution instead.
3. **NEVER import Three.js, DOM, or KIZUNA-specific code into `src/engine/`** (`engineLayerLeaks === 0`).
4. **NEVER allocate inside the 60 Hz hot loop** (`maxHotLoopAllocs === 0`) or add `ctx.filter` / `ctx.shadowBlur` / `backdrop-filter`.
5. **NEVER invent unapproved lore or `EXCEL_SLOT_TBD` boss mechanics** without explicit Creator sign-off.
6. **One writer per file per wave.** Helium owns shared engine contracts, merges, independent QA verification, and continuous dispatch (immediately launching newly `READY` tasks without waiting for full waves).
7. **Single Authoritative Worklist Coupling (Zero Competing Master Plans):** `FL-01..FL-14` extend `pipeline/KIZUNA_COMPLETION_WORKLIST.json` (`CMP-01..CMP-25`), trace to `pipeline/KIZUNA_REQUIREMENTS_CANONICAL.json` (65 append-only requirements), obey `pipeline/KIZUNA_FILE_OWNERSHIP.json`, and checkpoint into `pipeline/current_resume_checkpoint.json` after every verified task.
8. **Initial Status & Hardware Resource Leases (Measured: 4 vCPU, 2.2 GiB free RAM, software WebGL/no `/dev/dri`):**
   - **`READY` (Immediate Parallel Batch, `CPU`):** `FL-01`, `FL-02`, `FL-03`, `FL-04`
   - **`WAITING_DEPENDENCY`:** `FL-05`, `FL-06`, `FL-07`, `FL-08`, `FL-09`, `FL-10`, `FL-11`, `FL-12`, `FL-14`
   - **`BLOCKED` (External key/local clips):** `FL-13`
   - **Exclusive GPU/Browser Lease:** Max **`1`** headless Chromium / perf soak / shader bake job at a time (`NODE_OPTIONS="--max-old-space-size=1536"`).
   - **No Self-Certification:** Implementing Flash-Lite agents never mark tasks `COMPLETE`; separate QA verifies code, visual sheets, SHA-256 locks, and performance.

---

## WAVE 1 — P0 SHARED ENGINE, INTEGRITY & CAPTURE INFRASTRUCTURE (DISPATCH IMMEDIATELY AFTER APPROVAL)

### TASK `FL-01`: Scrub Live `EXCEL_SLOT_TBD` Dev Strings & Enforce Shipping Content Gate
- **TASK_ID:** `FL-01`
- **PRODUCT:** Product A (`KIZUNA Complete Edition`)
- **OBJECTIVE:** Remove all developer placeholder strings (`EXCEL_SLOT_TBD`, `HELD EXCEL_SLOT_TBD`) from player-facing live announcements and arena names while keeping held bosses strictly gated off (`maxPerRun: 0`) per Creator ruling `CG-03`, and add an automated release-integrity test that fails if dev strings or `<50 KB` active boss packs ship.
- **PRIORITY:** `P0` (Addresses `P0-BLK-02`)
- **DEPENDENCIES:** `NONE` (Wave 1 Ready)
- **EXACT_FILES:** `KIZUNA.html`, `src/game/terrain_arena_system.mjs`, `tests/release_bugfixes_and_locked_rules.test.mjs`
- **EXACT_FUNCTIONS:** `KIZUNA.html` (around line `4990`, `queueAnnouncement(...)`), `SECRET_ARENA_LAYOUTS` in `src/game/terrain_arena_system.mjs:341–370`
- **INPUT_ASSETS:** `pipeline/CREATOR_DECISIONS_RECORD.json` (`CG-03`), `models/pack/boss_gatekeeper.kpack.json`, `models/pack/boss_storm.kpack.json`
- **REFERENCE_VIDEO:** N/A (Release Polish Gate)
- **RESEARCH_FINDINGS:** AAA Pre-Mortem #2 (`docs/AAA_AUDIT_AND_PREMORTEM.md`): live streamers hitting `EXCEL_SLOT_TBD` text causes instant beta-quality backlash.
- **CURRENT_FAILURE:** `KIZUNA.html:4990` displays `'Optional Three-Stone Encounter (EXCEL_SLOT_TBD Guard Active)'` and `src/game/terrain_arena_system.mjs:362` displays `'Stormpeak Arena (HELD EXCEL_SLOT_TBD)'`.
- **ROOT_CAUSE:** Internal tracking flags from `contracts.mjs` were copied directly into player-visible strings.
- **IMPLEMENTATION_STEPS:**
  1. In `KIZUNA.html` around line `4990`, replace the live announcement subtitle with clean in-universe copy: `'The Three Summoning Stones resonate—the Storm Sanctum remains sealed for now.'` while preserving the `maxPerRun: 0` guard intact.
  2. In `src/game/terrain_arena_system.mjs:362`, keep internal key `stormpeak_tbd` and `maxPerRun: 0` untouched for save compatibility, but change `name` to `'Stormpeak Sanctum'` and add `sealedForRelease: true`.
  3. In `tests/release_bugfixes_and_locked_rules.test.mjs`, add a unit test asserting that player-facing strings in `KIZUNA.html` (`queueAnnouncement` calls) and `SECRET_ARENA_LAYOUTS.*.name` contain zero occurrences of `EXCEL_SLOT_TBD` or `HELD`.
  4. Do NOT alter `src/game/contracts.mjs` `EXCEL_TBD_BOSS_SLOTS` registry or invent Storm Sovereign attacks.
- **EXPECTED_OUTPUT:** Zero `EXCEL_SLOT_TBD` / `HELD` strings visible in player UI; held encounter stays safely locked behind `maxPerRun: 0`.
- **TEST_COMMAND:** `node --test tests/release_bugfixes_and_locked_rules.test.mjs && npm run verify:38deg`
- **VISUAL_PASS_CRITERIA:** Triggering the 3-stone status notice shows clean atmospheric Citadel text with zero debug tokens.
- **CODE_PASS_CRITERIA:** New assertion in `tests/release_bugfixes_and_locked_rules.test.mjs` passes; `contracts.mjs` remains intact; `0` lint/syntax errors.
- **PERFORMANCE_CRITERIA:** `0 ms` runtime delta; `0` hot-loop allocations.
- **ROLLBACK:** `git checkout -- KIZUNA.html src/game/terrain_arena_system.mjs tests/release_bugfixes_and_locked_rules.test.mjs`
- **NEXT_ACTION:** Unlocks `FL-13` (Final Gold Content Integrity Gate).

---

### TASK `FL-02`: Compressed Binary `.kpackb` / Gzip Streaming + Web Worker Decode + 2-Boss LRU Eviction
- **TASK_ID:** `FL-02`
- **PRODUCT:** Both (`KIZUNA Complete Edition` & `Anvil2D Creator Engine`)
- **OBJECTIVE:** Eliminate 500 MB uncompressed `.kpack.json` download bottlenecks and 300–900 ms main-thread `JSON.parse` boss-swap stalls by adding gzip/Brotli static delivery + a non-destructive binary/compressed RLE stream path, Web Worker off-thread decode, and strict 2-boss LRU eviction in `KpackStreamer` while keeping all 6 SHA-256 locked `.kpack.json` source files 100% untouched.
- **PRIORITY:** `P0` (Addresses `P0-BLK-01`)
- **DEPENDENCIES:** `NONE` (Wave 1 Ready)
- **EXACT_FILES:** `src/game/kpack_streamer.mjs`, `src/game/kpack_decode_worker.mjs` (new), `server.js`, `tests/kizuna_chrome_perf.test.mjs`
- **EXACT_FUNCTIONS:** `KpackStreamer` (`src/game/kpack_streamer.mjs:830`), `decodeRleFrameToSpans` (`:221`), `rasterizeRleFrameToCanvas` (`:249`), static `/models/pack` middleware in `server.js`
- **INPUT_ASSETS:** `models/pack/*.kpack.json` (read-only; 500 MB uncompressed, 30 MB max `boss_conductor.kpack.json`)
- **REFERENCE_VIDEO:** N/A (Infrastructure / Streaming Budget)
- **RESEARCH_FINDINGS:** AAA Pre-Mortem #1 (`docs/AAA_AUDIT_AND_PREMORTEM.md`): synchronous main-thread `JSON.parse` on 20–30 MB packs spikes V8 heap 3–5× and causes multi-second transitions on 25 Mbps links.
- **CURRENT_FAILURE:** `server.js` serves raw uncompressed 20–30 MB JSON text; `KpackStreamer` parses JSON on the main UI thread without active boss-pack LRU eviction cap.
- **ROOT_CAUSE:** Missing HTTP `Content-Encoding: gzip` streaming on `/models/pack`, missing Web Worker JSON/RLE parse offload, and unbounded resident boss pack retention.
- **IMPLEMENTATION_STEPS:**
  1. In `server.js`, add on-the-fly cached gzip response middleware (`node:zlib` `createGzip` / pre-cached `.gz` buffer in `/tmp` or memory LRU) for `/models/pack/*.kpack.json` when client sends `Accept-Encoding: gzip`, setting `Vary: Accept-Encoding` and `ETag` while keeping original `.kpack.json` bytes untouched on disk.
  2. Create `src/game/kpack_decode_worker.mjs` (module Worker) that fetches and parses `.kpack.json` off the main thread and returns structured pack metadata + frame indices via `postMessage` (with automatic main-thread fallback in Node tests where `Worker` is undefined).
  3. In `src/game/kpack_streamer.mjs` (`KpackStreamer`), route browser pack loading through `kpack_decode_worker.mjs` when available, add an explicit `maxResidentBossPacks = 2` LRU eviction policy (preserving `core_heroes`, `core_mobs`, `core_items`, `boss_projectiles_hd_ascii`), and expose `getStreamingStats()` returning `{ residentBossPacks, lastLoadMs, totalCompressedBytes }`.
  4. Verify all 6 protected boss packs pass `tests/protected_baseline_lock.test.mjs` untouched.
- **EXPECTED_OUTPUT:** Wire transfer size of `boss_conductor.kpack.json` drops from `30 MB` to `< 3.5 MB` gzipped; boss pack swap completes without blocking main-thread animation (`< 250 ms`); max 2 boss packs resident simultaneously.
- **TEST_COMMAND:** `node --test tests/protected_baseline_lock.test.mjs tests/kizuna_chrome_perf.test.mjs && npm run check:budgets`
- **VISUAL_PASS_CRITERIA:** Boss swap transitions show zero frozen-frame hitches and zero missing frame-0 sprites.
- **CODE_PASS_CRITERIA:** `protected_baseline_lock.test.mjs` 100% PASS; `KpackStreamer` Node fallback passes all unit tests; `engineLayerLeaks === 0`.
- **PERFORMANCE_CRITERIA:** Gzip compression ratio `>= 75%` on `models/pack/*.kpack.json`; main-thread parse stall `< 16 ms`; steady JS heap `< 250 MB` across waves 1–31.
- **ROLLBACK:** `git checkout -- src/game/kpack_streamer.mjs server.js && rm -f src/game/kpack_decode_worker.mjs`
- **NEXT_ACTION:** Unlocks `FL-04` (Weak-iGPU 60 FPS Shader Soak) and `FL-14` (30–60s Live Capture QA).

---

### TASK `FL-03`: Optimize `1,152,000`-Cell WebGL2 Micro-ASCII Shader for Weak Integrated GPUs (`60 FPS` Without Dropping Cell Count)
- **TASK_ID:** `FL-03`
- **PRODUCT:** Both (`KIZUNA Complete Edition` & `Anvil2D Creator Engine`)
- **OBJECTIVE:** Optimize `ASCII_POST_FRAGMENT_SHADER` and `createWebglAsciiRenderer` so the full **`1,152,000`-cell micro-ASCII grid** runs at locked `60 FPS` on weak integrated GPUs (Intel UHD / Vega / Steam Deck) via single-pass 5-tap Sobel + register/fast-atlas sampling, DPR cap (`1.0–1.5`), static shadow-map caching, and graceful `webglcontextlost` recovery—without ever lowering `TARGET_MICRO_ASCII_CELLS`.
- **PRIORITY:** `P0` (Addresses `P0-BLK-04` & Section 23)
- **DEPENDENCIES:** `NONE` (Wave 1 Ready)
- **EXACT_FILES:** `src/shared/webgl_ascii_shader.mjs`, `tests/webgl_ascii_3d_world.test.mjs`
- **EXACT_FUNCTIONS:** `TARGET_MICRO_ASCII_CELLS` (`:23`), `computeMicroAsciiGrid` (`:62`), `ASCII_POST_FRAGMENT_SHADER` (`:586`), `createWebglAsciiRenderer` (`:881`)
- **INPUT_ASSETS:** `pipeline/KIZUNA_ART_RESEARCH_BIBLE.md` (Section 6.1), `src/shared/universe_art_bible.mjs` (`UNIVERSAL_ART_LAWS`)
- **REFERENCE_VIDEO:** N/A (Demoscene WebGL2 Optimization Research)
- **RESEARCH_FINDINGS:** Shared-RAM integrated GPUs bottleneck on redundant 9-tap texture fetches and DPR=2.0 fill-rate (8M+ fragments/frame). Switching to 5-tap Sobel (`center` + 4 cardinal/diagonal taps), capping canvas DPR to `1.25–1.5` while keeping logical `cols × rows >= 1,152,000`, and using nearest `texelFetch` / bit-packed mask fallback cuts fragment bandwidth by `~55%` at identical glyph count.
- **CURRENT_FAILURE:** Multi-tap atlas/color lookups + high DPR push fragment fill-rate too high on weak iGPUs; no `webglcontextlost` listener recovers gracefully if GPU driver resets.
- **ROOT_CAUSE:** High per-fragment texture sample count and uncapped DPR up to `2.0` on non-discrete GPUs.
- **IMPLEMENTATION_STEPS:**
  1. Preserve `export const TARGET_MICRO_ASCII_CELLS = 1152000` and `computeMicroAsciiGrid` guaranteeing `cols * rows >= 1_100_000` at 1080p/compact viewports.
  2. In `ASCII_POST_FRAGMENT_SHADER` (`src/shared/webgl_ascii_shader.mjs:586`), consolidate redundant texture taps into a tight **5-tap Sobel luminance kernel** (`C, L, R, U, D`) with `restZoneEdgeWeight` dampening (`0.24` on low-luminance ground floors, `1.0` on high-contrast focal silhouettes) so floors stay calm and readable while actors pop razor-sharp.
  3. Add hardware-tier DPR budgeting inside `createWebglAsciiRenderer` (`maxDpr = detectSoftwareWebGl(gl) ? 1.0 : 1.5`) while preserving the full `1,152,000` micro-ASCII cell count in `uCellSize`.
  4. Attach `webglcontextlost` (`e.preventDefault()`) and `webglcontextrestored` handlers inside `createWebglAsciiRenderer` to rebuild FBOs/atlas cleanly without crashing the game loop.
  5. Update `tests/webgl_ascii_3d_world.test.mjs` to assert `TARGET_MICRO_ASCII_CELLS === 1152000`, `cols * rows >= 1150000`, 5-tap Sobel presence, and context-loss handler safety.
- **EXPECTED_OUTPUT:** Identical or cleaner `1,152,000`-cell micro-ASCII image with `~40–55%` lower GPU fragment memory bandwidth and resilient WebGL recovery.
- **TEST_COMMAND:** `node --test tests/webgl_ascii_3d_world.test.mjs && npm run check:budgets`
- **VISUAL_PASS_CRITERIA:** `KeyP` shader pass check confirms crisp `| / \ - _` focal edges on bosses/pillars, zero noisy floor grain, and `>= 1,152,000` active cells logged.
- **CODE_PASS_CRITERIA:** `tests/webgl_ascii_3d_world.test.mjs` 100% PASS; `0` GLSL compile warnings.
- **PERFORMANCE_CRITERIA:** `<= 16.67 ms` total frame budget (`60 FPS`) with `1,152,000` active micro-ASCII cells; `0` per-frame texture/FBO allocations.
- **ROLLBACK:** `git checkout -- src/shared/webgl_ascii_shader.mjs tests/webgl_ascii_3d_world.test.mjs`
- **NEXT_ACTION:** Unlocks `FL-06` (Biome GLB Lighting Integration) and `FL-14` (Live 60 FPS Video Capture).

---

### TASK `FL-04`: Build Standardized 30–60s Headless Gameplay + Diagnostic Video Capture CLI
- **TASK_ID:** `FL-04`
- **PRODUCT:** Both (`KIZUNA Complete Edition` & `Anvil2D Creator Engine`)
- **OBJECTIVE:** Create `scripts/tools/capture_gameplay_qa.mjs` to capture reproducible 30–60s live production gameplay recordings (`Normal` clip + `Diagnostic Overlay` clip + deterministic JSON simulation trace + 6-frame contact sheet via `ffmpeg`) with strict RAM guardrails (`--max-old-space-size=1536`, immediate Chromium shutdown, single rolling output path).
- **PRIORITY:** `P0` (Addresses `P0-BLK-08`, Sections 16 & 25)
- **DEPENDENCIES:** `NONE` (Wave 1 Ready)
- **EXACT_FILES:** `scripts/tools/capture_gameplay_qa.mjs` (new), `package.json`
- **EXACT_FUNCTIONS:** `exportTraceJson` (`src/game/attack_execution_record.mjs:691`), `triggerCalibrationBossAttack` (`src/game/boss_director.mjs:975`)
- **INPUT_ASSETS:** `KIZUNA.html`, `/usr/bin/ffmpeg`, `/usr/bin/ffprobe`, `.github/skills/visual-qa-verification/SKILL.md`
- **REFERENCE_VIDEO:** Enables side-by-side comparison against `pipeline/KIZUNA_REFERENCE_VIDEO_ANALYSIS.md`
- **RESEARCH_FINDINGS:** Static 1-frame screenshots miss animation cadence, flicker, telegraph lead time, and projectile motion coherence (`visual-qa-verification` skill).
- **CURRENT_FAILURE:** No single CLI command captures normal + diagnostic live KIZUNA gameplay video + synchronized simulation trace JSON + `ffmpeg` frame contact sheet.
- **ROOT_CAUSE:** Prior captures were ad-hoc one-off scripts.
- **IMPLEMENTATION_STEPS:**
  1. Write `scripts/tools/capture_gameplay_qa.mjs` accepting `--boss <id>` (default `frost`), `--duration <sec>` (default `30`), `--seed <int>` (default `20260401`), `--mode <normal|diagnostic>`, and `--out-dir tmp/qa_capture`.
  2. Boot a deterministic trace via `src/game/attack_execution_record.mjs` + launch headless Chromium (if available) against local `http://127.0.0.1:3000/KIZUNA.html`, recording build hash, boss ID, seed, FPS, player position, projectile paths, telegraph state, and damage events to `tmp/qa_capture/trace.json`.
  3. Always close Chromium in a `finally` block; invoke `ffmpeg` to extract a 6-frame contact sheet (`tmp/qa_capture/sheet.png`) and overwrite rolling video files (`tmp/qa_capture/latest.webm`) so disk never fills.
  4. Add `"qa:capture": "node scripts/tools/capture_gameplay_qa.mjs"` to `package.json` via `replace_file_content`.
- **EXPECTED_OUTPUT:** One-command repeatable capture producing `latest.webm`, `sheet.png`, and `trace.json` with `0` console errors and `0` leftover Chromium processes.
- **TEST_COMMAND:** `node --check scripts/tools/capture_gameplay_qa.mjs && npm run qa:capture -- --boss frost --duration 5 --dry-run`
- **VISUAL_PASS_CRITERIA:** Generated `sheet.png` displays 6 crisp sequential frames with timestamp + boss ID + build hash metadata.
- **CODE_PASS_CRITERIA:** Clean exit code `0`, valid `trace.json` schema, guaranteed browser cleanup.
- **PERFORMANCE_CRITERIA:** Runs strictly under `NODE_OPTIONS="--max-old-space-size=1536"`; temp footprint `< 40 MB`.
- **ROLLBACK:** `rm -f scripts/tools/capture_gameplay_qa.mjs && git checkout -- package.json`
- **NEXT_ACTION:** Used as mandatory verification harness by Waves 2, 3, and 4 (`FL-05..FL-14`).

---

## WAVE 2 — SHARED VISUAL READABILITY, TELEGRAPHS, VFX HIERARCHY & FLOATING SILHOUETTES

### TASK `FL-05`: Fix 38° Floor Telegraph Layer Order, Tier-3 VFX Auto-Dimming & 10 Oversized Telegraphs
- **TASK_ID:** `FL-05`
- **PRODUCT:** Product A (`KIZUNA Complete Edition`)
- **OBJECTIVE:** Fix the 3 highest-impact combat visual readability defects proven in `01_live_wave1_normal.png` and `KIZUNA_BOSS_ATTACK_PARITY_AUDIT.md`: (1) draw all circular/zone telegraphs strictly **beneath actor feet** with `38°` perspective squash (`FLOOR_SQUASH = 0.6157`) and material-authored hard-edge borders instead of flat opaque purple discs over the hero, (2) auto-dim Tier-3 player/ambient VFX by `50%` whenever a Tier-1 lethal boss telegraph is in lock phase, and (3) tighten the 10 `RC_G:OVERSIZED_TELEGRAPH_LOW_PRECISION` warning margins.
- **PRIORITY:** `P0` (Addresses `P0-BLK-03` & `P0-BLK-05`)
- **DEPENDENCIES:** `FL-04`
- **EXACT_FILES:** `src/game/arena_renderer.mjs`, `src/game/telegraph_truth.mjs`, `tests/telegraph_truth_and_full_grip_rework.test.mjs`
- **EXACT_FUNCTIONS:** `renderArenaFrame` (`src/game/arena_renderer.mjs:1642`), `resolveTelegraphDangerStyle` (`src/game/telegraph_truth.mjs:188`), `deriveTelegraphFromHitbox` (`:265`)
- **INPUT_ASSETS:** `pipeline/video_qa_captures/01_live_wave1_normal.png`, `pipeline/KIZUNA_BOSS_ATTACK_PARITY_AUDIT.json`, `pipeline/KIZUNA_ART_RESEARCH_BIBLE.md`
- **REFERENCE_VIDEO:** Documented D2R depth-stenciled floor decals + PoE2/WoW 3-Tier VFX priority hierarchy (`pipeline/KIZUNA_REFERENCE_VIDEO_ANALYSIS.md` §4.1)
- **RESEARCH_FINDINGS:** `01_live_wave1_normal.png` proved flat purple `rgba` circles render *over* the hero sprite without `38°` squash; dense player Drop Skill VFX can mask lethal boss lock warnings.
- **CURRENT_FAILURE:** Circular AoEs render un-squashed over the hero torso; Tier-3 particles stay at 100% alpha during Tier-1 lethal locks; 10 slots have oversized warning radii.
- **ROOT_CAUSE:** Floor zone draw call executes after actor blit without `0.6157` Y-squash; renderer lacks a Tier-1 lock check to dampen Tier-3 particle alpha.
- **IMPLEMENTATION_STEPS:**
  1. In `src/game/arena_renderer.mjs` (`renderArenaFrame`), move all ground telegraph & zone fills strictly **before** the Y-sorted actor/boss draw pass so characters always stand *on top* of ground warnings; keep only thin outer rim edge ticks legible if partially occluded.
  2. Apply `FLOOR_SQUASH = 0.6157` (`ctx.ellipse(x, y, r, r * 0.6157, ...)`) to ground AoE rings and render a crisp inner countdown progress ring + elemental glyph ticks (horological ticks for `timeoracle`, ice crystals for `frost`, flame embers for `lina_reverse`)—zero `ctx.filter`, zero `shadowBlur`, zero per-frame gradients.
  3. Add a zero-allocation boolean scan `hasActiveTier1LethalLock` per frame in `renderArenaFrame`; when true, multiply Tier-3 non-lethal player/ambient particle alpha by `0.50` while keeping Tier-1 boss telegraphs & projectiles at `1.0`.
  4. In `src/game/telegraph_truth.mjs` (`deriveTelegraphFromHitbox`), tighten the 10 oversized non-protected warning padding constants so `RC_G:OVERSIZED_TELEGRAPH_LOW_PRECISION` drops to `0` while keeping `unwarnedDamage === 0` (`>=98%` coverage).
- **EXPECTED_OUTPUT:** Heroes stand cleanly on `38°`-perspective elemental floor telegraphs; lethal boss warnings cut cleanly through chaotic multi-skill combat; `0` oversized telegraph warnings.
- **TEST_COMMAND:** `node --test tests/telegraph_truth_and_full_grip_rework.test.mjs tests/full_boss_roster_combat_parity.test.mjs && npm run verify:38deg`
- **VISUAL_PASS_CRITERIA:** Live capture of Time Oracle & Frost shows crisp `38°` squashed floor rings under Happi's feet and instant readability during simultaneous Fireball + Drop Skill bursts.
- **CODE_PASS_CRITERIA:** `verify:38deg` 9/9 PASS (`ctx.shadowBlur=0`, `ctx.filter=0`); `0` unwarned damage; `0` hot-loop allocations.
- **PERFORMANCE_CRITERIA:** Frame time `<= 8.0 ms` in Wave 1 / Wave 31 stress benchmark.
- **ROLLBACK:** `git checkout -- src/game/arena_renderer.mjs src/game/telegraph_truth.mjs tests/telegraph_truth_and_full_grip_rework.test.mjs`
- **NEXT_ACTION:** Unlocks `FL-07` (Attack Material VFX Completion) and `FL-08` (Universal 3-Beat Anticipation/Recovery Polish).

---

### TASK `FL-06`: Fix Floating Boss Dot-Dissolve Under-Fill & Sandbox Inspector `undefined` Binding
- **TASK_ID:** `FL-06`
- **PRODUCT:** Both (`KIZUNA Complete Edition` & `Anvil2D Creator Engine`)
- **OBJECTIVE:** Fix the sparse dot-dissolve silhouette defect captured on Frost in `04_sandbox_wobble_a01.png` by clamping minimum sculptural under-fill opacity in `deriveSculpturalUnderFillStyle` / `rasterizeRleFrameToCanvas`, and fix the `Hitbox / Dodge Rule: undefined` inspector bug non-destructively via studio modules.
- **PRIORITY:** `P0` (Addresses `P0-BLK-03`)
- **DEPENDENCIES:** `FL-02`
- **EXACT_FILES:** `src/game/kpack_streamer.mjs`, `src/forge/unified_studio_ui.mjs`, `tests/cmp24_forge_tools_and_catalog.test.mjs`
- **EXACT_FUNCTIONS:** `deriveSculpturalUnderFillStyle` (`src/game/kpack_streamer.mjs:13`), `rasterizeRleFrameToCanvas` (`:249`), studio inspector binding in `src/forge/unified_studio_ui.mjs`
- **INPUT_ASSETS:** `pipeline/video_qa_captures/04_sandbox_wobble_a01.png`
- **REFERENCE_VIDEO:** Dota 2 Character Art Guide silhouette solidity & vertical value gradient (`pipeline/KIZUNA_ART_RESEARCH_BIBLE.md` §2.1)
- **RESEARCH_FINDINGS:** Floating/translucent bosses (`frost`, `librarian`, `sora`, `starweaver`) lose internal body mass against `#050912` dark floors when cell under-fill drops too low, turning sculpted 3D rigs into scattered dots.
- **CURRENT_FAILURE:** Frost's silhouette dissolves into sparse cyan speckles on the left side of `04_sandbox_wobble_a01.png`; right inspector shows `Hitbox / Dodge Rule: undefined`.
- **ROOT_CAUSE:** `deriveSculpturalUnderFillStyle` permits dark/cool mid-tone pixels to drop below readable luminance (`< 0.16`) without a dark-slate body silhouette backing; Sandbox inspector reads an unmapped field name.
- **IMPLEMENTATION_STEPS:**
  1. In `src/game/kpack_streamer.mjs` (`deriveSculpturalUnderFillStyle` & `rasterizeRleFrameToCanvas`), enforce a minimum coherent silhouette cell backing alpha (`>= 0.78`) and bottom-to-top Dota 2 value lift (`0.56×` feet → `1.18×` crown) on rasterized actor tiles without altering `.kpack.json` source files.
  2. In `src/forge/unified_studio_ui.mjs`, resolve the inspector's `Hitbox / Dodge Rule` field cleanly from `resolveAttackContractDescriptor` (displaying e.g. `'TORSO 2.5D · Dash i-frame / Side-step'` instead of `'undefined'`), keeping `KIZUNA_CREATOR_SANDBOX.html` SHA-256 untouched.
  3. Add unit assertions verifying `deriveSculpturalUnderFillStyle` never returns transparent/empty backing for solid glyph cells and inspector rule formatter never returns `'undefined'`.
- **EXPECTED_OUTPUT:** Frost, Librarian, Sora, and all 30 bosses render as solid, sculptural, immediately readable 3D-to-ASCII silhouettes; Sandbox inspector shows accurate dodge/hitbox rules.
- **TEST_COMMAND:** `node --test tests/cmp24_forge_tools_and_catalog.test.mjs tests/protected_baseline_lock.test.mjs && npm run verify:38deg`
- **VISUAL_PASS_CRITERIA:** Re-capturing Frost in Sandbox and Wave 2 live combat shows a continuous, sculptural ice-maiden silhouette (zero floating dot gaps) and valid dodge-rule text.
- **CODE_PASS_CRITERIA:** `protected_baseline_lock.test.mjs` 100% PASS; zero `'undefined'` strings in inspector output.
- **PERFORMANCE_CRITERIA:** Baked once per cached sprite frame; `0 ms` per-frame runtime overhead.
- **ROLLBACK:** `git checkout -- src/game/kpack_streamer.mjs src/forge/unified_studio_ui.mjs tests/cmp24_forge_tools_and_catalog.test.mjs`
- **NEXT_ACTION:** Unlocks `FL-09` (Biome GLB Prop Population & Value Balance).

---

### TASK `FL-07`: Upgrade Remaining Attack Material VFX (`Ice Cage`, `Blizzard`, `Starweaver Meteors`, `Conductor A02/A05/A06`, `Brinebeard Waves`)
- **TASK_ID:** `FL-07`
- **PRODUCT:** Product A (`KIZUNA Complete Edition`)
- **OBJECTIVE:** Bring Blind Projectile Silhouette Audit from `201/210` to **`210/210` PASS** and replace every remaining generic zone/orb visual with physically recognizable painterly ASCII phenomena (`Frost.A04` rising 3-gap icicle pillars, `Frost.A05` staggered sky-to-ground blizzard shafts, `Starweaver` descending star-meteors, `Brinebeard.A03` Ukiyo-e curved foam lips, `Conductor.A02/A05/A06` high-contrast voltaic brass arcs).
- **PRIORITY:** `P0` (Addresses Sections 15, 20 & `KIZUNA_FULL_ATTACK_VISUAL_AUDIT.md`)
- **DEPENDENCIES:** `FL-05`
- **EXACT_FILES:** `src/game/material_ascii_vfx.mjs`, `src/game/hd_ascii_vfx_engine.mjs`, `tests/hd_ascii_projectiles_and_sandbox_loader.test.mjs`
- **EXACT_FUNCTIONS:** `drawMaterialAnticipationCue` (`src/game/material_ascii_vfx.mjs:142`), `drawMaterialImpactBurst` (`:180`), `getHdAsciiProjectileStamp` (`src/game/hd_ascii_vfx_engine.mjs:559`), `drawHdAsciiProjectile` (`:795`)
- **INPUT_ASSETS:** `pipeline/KIZUNA_BLIND_VISUAL_AUDIT.md`, `pipeline/KIZUNA_ART_RESEARCH_BIBLE.md` (§5 17-Material Grammar)
- **REFERENCE_VIDEO:** Diablo II Blizzard/Bone Prison/Meteor, Dota 2 Tidehunter/Kunkka waves, Ukiyo-e curved foam lips (`pipeline/KIZUNA_REFERENCE_VIDEO_ANALYSIS.md` §5)
- **RESEARCH_FINDINGS:** `conductor.A02/A05/A06` scored `81` (WARN) in blind audit; `frost.A04/A05` and `starweaver` sky-drops still rely on minimal zone glyphs rather than rising icicles and falling shards/comets.
- **CURRENT_FAILURE:** `9/210` projectile silhouettes remain WARN; Ice Cage & Blizzard lack vertical 3D-to-ASCII rising/falling physical construction.
- **ROOT_CAUSE:** Multi-stage material renderers were built for `lina_light_strike` and `isoka` Bungee Gum but not yet generalized across `ICE_CAGE`, `BLIZZARD`, `STAR_METEOR`, `TIDAL_WAVE`, and `VOLTAIC_NOTE`.
- **IMPLEMENTATION_STEPS:**
  1. In `src/game/hd_ascii_vfx_engine.mjs`, raise silhouette rim contrast and directional glyph structure on `conductor.A02/A05/A06` and remaining 6 WARN projectile stamps so `inspectProjectileSilhouette` scores `>= 88` (`PASS`) on all `210/210` slots (zero mutation to locked boss packs).
  2. In `src/game/material_ascii_vfx.mjs`, add zero-allocation multi-stage ASCII renderers:
     - `drawIceCageEnclosure`: rising vertical crystalline icicle pillars around the perimeter leaving the 3 exact escape gaps brightly framed.
     - `drawBlizzardFallingShafts`: staggered diagonal sky-to-ground crystal shafts (`z -> 0`) with individual ground frost-ring bursts.
     - `drawStarMeteorDescent`: reuse descending comet + shrinking shadow + cosmic gold-indigo burst grammar for `starweaver` sky-drops.
     - `drawUkiyoTidalCrest`: layered curved foam lip (`▓ * ~`) over dark slate wave body for `brinebeard.A03` & `leviathan`.
  3. Wire these material renderers into `arena_renderer.mjs` strictly via `resolveMaterialGrammar` (zero hardcoded per-attack coordinate hacks; `maxErr = 0.000e+0`).
- **EXPECTED_OUTPUT:** Every iconic attack immediately reads as its real-world phenomenon without needing text labels; `210/210` blind projectile audit PASS.
- **TEST_COMMAND:** `node --test tests/hd_ascii_projectiles_and_sandbox_loader.test.mjs tests/blind_audit_and_8game_upgrades.test.mjs && npm run verify:38deg`
- **VISUAL_PASS_CRITERIA:** Blind reviewer identifies Fireball, Meteor, Ice Cage (3 gaps), Blizzard, Hook, Bungee Gum, Tidal Wave, and Voltaic Arc from silent 5-second clips.
- **CODE_PASS_CRITERIA:** `210/210` blind silhouette score `>= 85`; `0` per-frame allocations; `6/6` protected packs SHA-256 intact.
- **PERFORMANCE_CRITERIA:** `<= 0.4 ms` added draw cost across 3 concurrent bosses; `0` `ctx.filter` / `shadowBlur`.
- **ROLLBACK:** `git checkout -- src/game/material_ascii_vfx.mjs src/game/hd_ascii_vfx_engine.mjs tests/hd_ascii_projectiles_and_sandbox_loader.test.mjs`
- **NEXT_ACTION:** Unlocks `FL-08` and `FL-14` (25-Boss Live Capture Sweep).

---

### TASK `FL-08`: Universal 3-Beat Anticipation Glint, Hitstop & Recovery Punish Posture Across All 30 Bosses
- **TASK_ID:** `FL-08`
- **PRODUCT:** Product A (`KIZUNA Complete Edition`)
- **OBJECTIVE:** Make every boss attack's 3 beats (`Anticipation T0–T1`, `Active Impact T2–T6`, `Punish Recovery T7`) unmistakably readable in live motion across all 30 bosses by connecting `universal_animation_controller.mjs` phase curves to visible silhouette coil, weapon lock glint (`✦`), clamped `3–4f` hitstop, and `T7` recovery posture cues.
- **PRIORITY:** `P1` (Addresses `P0-BLK-05` & Section 11)
- **DEPENDENCIES:** `FL-05`
- **EXACT_FILES:** `src/game/universal_animation_controller.mjs`, `src/game/combat_engine.mjs`, `tests/universal_animation_and_secondary_motion.test.mjs`
- **EXACT_FUNCTIONS:** `resolveActingPose` (`src/game/universal_animation_controller.mjs:463`), `resolveImpactWeightSpec` (`:355`), `triggerEntityHitstop` (`src/game/combat_engine.mjs:111`)
- **INPUT_ASSETS:** `pipeline/video_qa_captures/03_cold_review_quality_lock.png`, `pipeline/KIZUNA_ART_RESEARCH_BIBLE.md` (§2.1 & §4)
- **REFERENCE_VIDEO:** PoE2 / Diablo II / Warcraft III anticipation-impact-recovery action combat arc (`pipeline/KIZUNA_REFERENCE_VIDEO_ANALYSIS.md` §4.1)
- **RESEARCH_FINDINGS:** Players react to boss body anticipation *before* floor decals; currently non-benchmark bosses have valid logic windows (`T0–T7`) but subtle silhouette differentiation between wind-up and recovery.
- **CURRENT_FAILURE:** Visual silhouette recoil (`T0–T1`) and punish vulnerability (`T7`) are faint on 24 non-benchmark bosses.
- **ROOT_CAUSE:** `resolveActingPose` computes phase squash/offset, but `arena_renderer.mjs` only triggers weapon hilt glint on `ronin` and skips recovery visual cueing.
- **IMPLEMENTATION_STEPS:**
  1. In `src/game/universal_animation_controller.mjs` (`resolveActingPose`), standardize output fields `{ coilOffsetX, coilOffsetY, scaleX, scaleY, glintAlpha, recoveryCueAlpha }` into the pre-allocated `out` object (zero GC allocs) for all weapon/boss archetypes (`Sword`, `Hammer`, `Multi-Strike`, `Projectile`, `Remote AoE`).
  2. In `src/game/combat_engine.mjs`, verify `triggerEntityHitstop` applies `3f` (medium) / `4f` (heavy) visual-only hitstop on clean contact without drifting hurtboxes or desyncing deterministic `T0–T7` ticks.
  3. Add deterministic trace tests in `tests/universal_animation_and_secondary_motion.test.mjs` verifying `glintAlpha > 0.8` at `T1` lock frame, `recoveryCueAlpha > 0.5` during `T7`, and `0` hurtbox drift during hitstop.
- **EXPECTED_OUTPUT:** Every boss visibly loads weight with a lock glint before release, impacts with tactile weight, and signals a clear recovery punish window.
- **TEST_COMMAND:** `node --test tests/universal_animation_and_secondary_motion.test.mjs tests/kizuna_boss_attack_recovery.test.mjs`
- **VISUAL_PASS_CRITERIA:** Side-by-side 6-frame sheet clearly distinguishes `T1` coiled glint pose from `T5` strike extension and `T7` relaxed punish stance.
- **CODE_PASS_CRITERIA:** `0` allocations in `resolveActingPose`; `0` hurtbox drift during hitstop; all existing parity tests PASS.
- **PERFORMANCE_CRITERIA:** `< 0.1 ms` per frame across 3 active bosses.
- **ROLLBACK:** `git checkout -- src/game/universal_animation_controller.mjs src/game/combat_engine.mjs tests/universal_animation_and_secondary_motion.test.mjs`
- **NEXT_ACTION:** Unlocks `FL-14` (Live 30–60s Gameplay Verification).

---

## WAVE 3 — ONE-WORLD BIOME GLB ARCHITECTURE, GLOBAL CRAFT COHESION & MONOLITH CLEANUP

### TASK `FL-09`: Replace Primitive 3D Arena Props Across All 5 Biomes with Authored Global-Craft `.glb` Kits (`models/glb/props/`)
- **TASK_ID:** `FL-09`
- **PRODUCT:** Both (`KIZUNA Complete Edition` & `Anvil2D Creator Engine`)
- **OBJECTIVE:** Eliminate generic geometric primitives (`CylinderGeometry`, `BoxGeometry`, `[#]` fallback corners) across all 5 Citadel biomes by authoring sculpted beveled/lathed `.glb` architectural kits (Tang-Song Dougong courtyard pillars, Great Zimbabwe chevron monoliths + Lalibela shrines, Inca Coricancha polygonal crucibles, Khmer Ta Prohm root-wrapped pillars + Brazilian Marajoara totems, Andean Intihuatana + Korean Najeonchilgi/Xianxia armillary piers) using `npm run lore:ingest`, and wiring them into `three_world_scenes.mjs` & `terrain_arena_system.mjs`.
- **PRIORITY:** `P0` (Addresses `P0-BLK-03` & Global Craft Research)
- **DEPENDENCIES:** `FL-03`, `FL-06`
- **EXACT_FILES:** `src/shared/three_world_scenes.mjs`, `src/game/terrain_arena_system.mjs`, `models/glb/props/*` (new authored assets), `tests/glb_pbr_pipeline.test.mjs`
- **EXACT_FUNCTIONS:** `renderArenaBiome3D` (`src/shared/three_world_scenes.mjs:4060`), `getBiomeArchitectureStamp` (`src/game/terrain_arena_system.mjs:175`), `paintStaticTerrainFloor` (`:447`), `drawSingleSculptedObstacle` (`:1058`)
- **INPUT_ASSETS:** `src/shared/universe_art_bible.mjs`, `scripts/tools/lore_factory_ingest.mjs`, `src/assets/images/biome_*` (5 Nano Banana floor plates already on disk)
- **REFERENCE_VIDEO:** `01_live_wave1_normal.png` (proves `[#]` flat floor regression) + `pipeline/KIZUNA_ART_RESEARCH_BIBLE.md` §3 (Global Traditions)
- **RESEARCH_FINDINGS:** `models/glb/` holds only `2.0 KB`; `01_live_wave1_normal.png` showed an empty black grid with `[#]` corner brackets. Replacing primitives with sculpted cultural architecture + clamping rest floor luminance to `12%–34%` unifies the entire world immediately.
- **CURRENT_FAILURE:** Primitive cylinders/boxes in 3D arenas and sparse dark grid in Canvas2D fallback break visual immersion.
- **ROOT_CAUSE:** Bespoke `.glb` prop library not yet populated; fallback corner renderer draws text `[#]` instead of prebaked biome architectural stamps.
- **IMPLEMENTATION_STEPS:**
  1. Author 5 biome pillar/landmark `.glb` sets into `models/glb/props/` (using `npm run lore:ingest` from orthographic silhouettes or `three` procedural beveled/lathed builders) matching `UNIVERSE_BIOME_BIBLE`: `obsidian_dougong_pillar.glb`, `zimbabwe_chevron_monolith.glb`, `coricancha_crucible_pylon.glb`, `taprohm_marajoara_root_pier.glb`, `intihuatana_armillary_spire.glb`.
  2. In `src/shared/three_world_scenes.mjs` (`renderArenaBiome3D`), load and instance the biome `.glb` props via `normalizeGlbGroupGroundAnchor` with `castShadow = true`, `receiveShadow = true`, calibrated per-material roughness (`stone 0.84`, `bronze/gold 0.28`), and calm-breathing sconce fire emitters (`createProceduralFireMaterial`, `2–3 Hz`, zero strobe).
  3. In `src/game/terrain_arena_system.mjs` (`paintStaticTerrainFloor`), remove all `[#]` corner bracket text fallbacks and render biome-sculpted masonry + sconce light pools strictly within `12%–34%` rest luminance.
  4. Verify stationary Title camera remains locked (`src/shared/three_world_scenes.mjs:2272–2275`) and all 5 biome plates load with `0` HTTP 404s.
- **EXPECTED_OUTPUT:** Every combat arena reads as an authentic, torchlit ancient Citadel sanctuary rooted in world architecture while keeping floor contrast strictly subdued behind heroes and telegraphs.
- **TEST_COMMAND:** `node --test tests/glb_pbr_pipeline.test.mjs tests/boss_enhancement_and_terrain.test.mjs tests/webgl_ascii_3d_world.test.mjs`
- **VISUAL_PASS_CRITERIA:** 5-biome screenshot sheet shows zero `[#]` brackets, zero bare cylinder/box primitives, clear cultural silhouettes per biome, and floor luminance strictly `<= 34%`.
- **CODE_PASS_CRITERIA:** All 5 `.glb` files pass `0x46546C67` magic check + `normalizeGlbGroupGroundAnchor` (`min.y === 0`); `terrainClearance` 31/31 PASS.
- **PERFORMANCE_CRITERIA:** Instanced props keep draw calls `<= 25` per arena; static floor cached offscreen (`0` per-frame re-bake).
- **ROLLBACK:** `git checkout -- src/shared/three_world_scenes.mjs src/game/terrain_arena_system.mjs && rm -f models/glb/props/*.glb`
- **NEXT_ACTION:** Unlocks `FL-14` (Full 5-Biome Visual QA Verification).

---

### TASK `FL-10`: Decompose `KIZUNA.html` UI Panels & Retire Legacy `kizuna-2-handoff/` Server Coupling
- **TASK_ID:** `FL-10`
- **PRODUCT:** Both (`KIZUNA Complete Edition` & `Anvil2D Creator Engine`)
- **OBJECTIVE:** Reduce regression blast radius and clean up legacy coupling by migrating `server.js` pipeline references out of `kizuna-2-handoff/` into `scripts/` and extracting `KIZUNA.html` HUD/Settings/Accessibility/Codex controllers into clean ES modules (`src/ui/*`) while leaving SHA-256 locked files untouched.
- **PRIORITY:** `P0` (Addresses `P0-BLK-06`)
- **DEPENDENCIES:** `FL-01`, `FL-02`
- **EXACT_FILES:** `server.js`, `KIZUNA.html`, `src/ui/hud_controller.mjs` (new), `src/ui/settings_accessibility_panel.mjs` (new), `tests/cmp03_cmp04_decoupling_and_cold_review.test.mjs`
- **EXACT_FUNCTIONS:** `server.js` lines `280`, `392`, `1385–1466`; HUD/Settings DOM controllers inside `KIZUNA.html`
- **INPUT_ASSETS:** `docs/AAA_AUDIT_AND_PREMORTEM.md` (§1.3–1.4), `pipeline/approved_protected_locks.json`
- **REFERENCE_VIDEO:** N/A (Architecture Hygiene)
- **RESEARCH_FINDINGS:** `KIZUNA.html` is 6,356 lines; `server.js` still spawns `kizuna-2-handoff/scripts/kizuna_pipeline.mjs` and reads `kizuna-2-handoff/pipeline/roster_body_production_queue.json`.
- **CURRENT_FAILURE:** Production server couples to legacy handoff directory; UI edits inside 6,356-line `KIZUNA.html` carry high merge/regression risk.
- **ROOT_CAUSE:** Incomplete migration after `pipeline/kizuna_legacy_cleanup_report.md`.
- **IMPLEMENTATION_STEPS:**
  1. Point `server.js:392` to canonical `pipeline/roster_body_production_queue.json` (which already exists at root `pipeline/`). Copy or wrap `kizuna_pipeline.mjs` into `scripts/kizuna_pipeline.mjs` if still needed by `/api/pipeline/audit-status`, and remove `kizuna-2-handoff` fallback paths from runtime routes (keep dev-only archival route guarded if required by any existing test).
  2. Extract HUD rendering & canonical display-name enforcement (`Happi` / `Sahra` via `mapDisplayNarrativeText`, fixing `SEV · BASE FORM` drift seen in `01_live_wave1_normal.png`) into `src/ui/hud_controller.mjs`.
  3. Extract Settings, Keybind, Gamepad Focus, UI Scale, and Colorblind Telegraph toggles into `src/ui/settings_accessibility_panel.mjs` and import both modules cleanly from `KIZUNA.html`.
  4. Never touch `KIZUNA_Complete_Edition.html` or `KIZUNA_CREATOR_SANDBOX.html` (SHA-256 locked).
- **EXPECTED_OUTPUT:** Zero runtime references from `server.js` or `src/` into `kizuna-2-handoff/`; modular UI controllers; `HAPPI` / `SAHRA` 100% consistent across HUD and Dacerd banners.
- **TEST_COMMAND:** `node --test tests/cmp03_cmp04_decoupling_and_cold_review.test.mjs tests/protected_baseline_lock.test.mjs tests/aaa_canon_title_horology_security.test.mjs`
- **VISUAL_PASS_CRITERIA:** HUD displays `HAPPI · BASE FORM`, Dacer says `"to Happi"`, and Settings/Codex open with zero console errors or layout clipping.
- **CODE_PASS_CRITERIA:** `grep -rn "kizuna-2-handoff" src/ KIZUNA.html` returns `0` matches; all protected SHA-256 locks pass.
- **PERFORMANCE_CRITERIA:** Zero added DOM thrashing inside `requestAnimationFrame` (HUD updates strictly on dirty state change).
- **ROLLBACK:** `git checkout -- server.js KIZUNA.html && rm -rf src/ui/hud_controller.mjs src/ui/settings_accessibility_panel.mjs`
- **NEXT_ACTION:** Unlocks `FL-11` (15-Minute Golden Path Onboarding & Full Accessibility).

---

## WAVE 4 — 15-MINUTE GOLDEN PATH ONBOARDING, ACCESSIBILITY, DUAL-PRODUCT GATES & LIVE VIDEO QA SWEEP

### TASK `FL-11`: 15-Minute Golden Path Progressive Onboarding, Full Gamepad UI Navigation & Accessibility Suite
- **TASK_ID:** `FL-11`
- **PRODUCT:** Product A (`KIZUNA Complete Edition`)
- **OBJECTIVE:** Solve Day-1 cognitive overload across 233 items & 36 Drop Skill combos by implementing progressive disclosure in `cinematics_tutorial.mjs` (Minutes 0–3 Movement/Dash → Minutes 3–8 Signature Skill & Boss Punish → Minutes 8–15 First Gear Upgrade & Elemental Reaction), plus full keyboard/gamepad remapping, D-pad UI focus navigation, colorblind pattern-coded telegraphs, and `80%–140%` UI scale.
- **PRIORITY:** `P0` (Addresses `P0-BLK-07`)
- **DEPENDENCIES:** `FL-05`, `FL-10`
- **EXACT_FILES:** `src/game/cinematics_tutorial.mjs`, `src/ui/settings_accessibility_panel.mjs`, `src/game/telegraph_truth.mjs`, `src/game/ui_theme.css`, `tests/p0_onboarding_save_slots_dash_autosig.test.mjs`
- **EXACT_FUNCTIONS:** `TUTORIAL_STEPS` (`src/game/cinematics_tutorial.mjs:284`), `stepActionTutorial` (`:1747`), `resolveTelegraphDangerStyle` (`src/game/telegraph_truth.mjs:188`)
- **INPUT_ASSETS:** `docs/KIZUNA_TUTORIAL_DESIGN.md`, `docs/AAA_AUDIT_AND_PREMORTEM.md` (§2.3 & §2.5)
- **REFERENCE_VIDEO:** Midway of Madness / Diablo II onboarding pacing (`pipeline/KIZUNA_REFERENCE_VIDEO_ANALYSIS.md`)
- **RESEARCH_FINDINGS:** Exposing 233 items, 36 Drop Skill combos, and Forge knobs on Minute 1 triggers high early churn; mouse-only menus and red/cyan-only telegraphs fail modern accessibility standards.
- **CURRENT_FAILURE:** All HUD panels appear immediately without staged progression; menus lack D-pad focus rings; colorblind presets and UI scale slider are missing.
- **ROOT_CAUSE:** Tutorial only covered basic WASD/Dash; accessibility controls were deferred.
- **IMPLEMENTATION_STEPS:**
  1. Expand `TUTORIAL_STEPS` and `stepActionTutorial` in `src/game/cinematics_tutorial.mjs` into the 3-stage Golden Path (with an instant "Veteran Skip" toggle for returning players) plus clear side-by-side stat delta readout on first equipped item.
  2. In `src/ui/settings_accessibility_panel.mjs` + `src/game/ui_theme.css`, wire persisted profile settings (`localStorage` + Cloud Save sanitized schema) for: custom key/gamepad bindings, D-pad/Arrow menu focus ring (`[data-focusable]`), UI Scale (`0.8`–`1.4`), Screen Shake (`0%–100%`), and Colorblind Mode (`off | deuteranopia | protanopia | tritanopia`).
  3. In `src/game/telegraph_truth.mjs` (`resolveTelegraphDangerStyle`), pair colorblind presets with unmistakable **geometric line patterns** (solid double-ring = lethal OHK, diagonal hatch = persistent hazard, dashed ticks = linear projectile) so danger never depends on hue alone.
  4. Verify zero `backdrop-filter` or continuous CSS glow animations are added to `ui_theme.css`.
- **EXPECTED_OUTPUT:** Cold player completes Opening → Wave 1 → Boss 1 punish → First Relic Equip smoothly via keyboard OR gamepad alone; colorblind mode differentiates every hazard class by shape and pattern.
- **TEST_COMMAND:** `node --test tests/p0_onboarding_save_slots_dash_autosig.test.mjs tests/live_gear_cutscene_story.test.mjs`
- **VISUAL_PASS_CRITERIA:** 1080p capture shows clean progressive HUD disclosure, crisp gold focus rings on gamepad navigation, legible `120%` UI scale without overlap, and distinct hatched/dashed colorblind telegraphs.
- **CODE_PASS_CRITERIA:** `0` `backdrop-filter` in `ui_theme.css`; all keybinds & settings survive save/reload sanitization.
- **PERFORMANCE_CRITERIA:** `0 ms` combat loop impact.
- **ROLLBACK:** `git checkout -- src/game/cinematics_tutorial.mjs src/ui/settings_accessibility_panel.mjs src/game/telegraph_truth.mjs src/game/ui_theme.css`
- **NEXT_ACTION:** Unlocks `FL-14` (Final Cold-Test Build).

---

### TASK `FL-12`: Anvil2D Creator Engine Dual-Product Release Gate & Studio Packaging Audit
- **TASK_ID:** `FL-12`
- **PRODUCT:** Product B (`Anvil2D Creator Engine`)
- **OBJECTIVE:** Verify and harden Product B (`Anvil2D Creator Engine`) as an independently reusable, shippable creator suite supporting Sandbox, Character Forge, Boss Forge, Item Forge, Part Catalog, Kitbash, Sculpt/Contour, Paint/Materials, Animation, Projectile/VFX, Collision/Telegraph Editing, `lore:ingest` GLB pipeline, and `.kwad` mod round-trip export for future games—with zero leakage into `src/engine/`.
- **PRIORITY:** `P1` (Addresses Section 26)
- **DEPENDENCIES:** `FL-02`, `FL-06`, `FL-10`
- **EXACT_FILES:** `tests/reusable_engine_future_game.test.mjs`, `tests/anvil2d_boundary_and_galaga.test.mjs`, `tests/e2e_kwad_lifecycle.test.mjs`, `docs/ANVIL2D_ENGINE_API.md`
- **EXACT_FUNCTIONS:** `normalizeModularRecipe` (`src/shared/kizuna_modular_part_kit.mjs:1970`), `convertForgePackToRuntimeKpack` (`src/game/kpack_streamer.mjs:1733`), `scripts/tools/lore_factory_ingest.mjs`
- **INPUT_ASSETS:** `docs/ARCHITECTURE.md`, `docs/ART_PIPELINE.md`, `pipeline/KIZUNA_CREATOR_ENGINE_RELEASE.md`
- **REFERENCE_VIDEO:** N/A (Engine SDK Release Gate)
- **RESEARCH_FINDINGS:** Dual-product discipline requires proving a non-KIZUNA game (e.g., Galaga demo) and a full `lore:ingest -> GLB -> Character Forge -> .krecipe.json -> .kwad` authoring flow work end-to-end independently.
- **CURRENT_FAILURE:** `lore:ingest` GLB round-trip is verified via `--self-test` but not yet chained into the main `npm test` dual-product CI matrix.
- **ROOT_CAUSE:** Newly added `lore_factory_ingest.mjs` CLI needs integration into automated Anvil2D release verification.
- **IMPLEMENTATION_STEPS:**
  1. Add a test case in `tests/reusable_engine_future_game.test.mjs` executing the `lore_factory_ingest.mjs --self-test` pipeline and asserting lossless `glbAttachment` preservation through `normalizeModularRecipe` and `registerCustomBossRecipe` / `injectRuntimeKpack`.
  2. Update `docs/ANVIL2D_ENGINE_API.md` (per Living Document Rule) with the verified CLI workflow, engine boundary contract (`src/engine/` <= `128 KB`, `0` game/Three.js leaks), and `.kwad` / `.glb` / `.krecipe.json` export schemas.
  3. Run the complete Anvil2D engine isolation suite (`anvil2d_boundary_and_galaga`, `reusable_engine_future_game`, `e2e_kwad_lifecycle`, `check:budgets`).
- **EXPECTED_OUTPUT:** Both Product A (`KIZUNA Complete Edition`) and Product B (`Anvil2D Creator Engine`) pass independent automated release gates cleanly.
- **TEST_COMMAND:** `node --test tests/reusable_engine_future_game.test.mjs tests/anvil2d_boundary_and_galaga.test.mjs tests/e2e_kwad_lifecycle.test.mjs && npm run lore:ingest -- --self-test && npm run check:budgets`
- **VISUAL_PASS_CRITERIA:** Character Forge loads a `lore:ingest`-generated `.glb` + `.krecipe.json` cleanly with `nineLayerMaterial` editing and `0` console errors.
- **CODE_PASS_CRITERIA:** `engineLayerLeaks === 0`; `100%` PASS across all 3 engine suites + `--self-test`.
- **PERFORMANCE_CRITERIA:** `src/engine/` stays `<= 128 KB`; `0` hot-loop allocations.
- **ROLLBACK:** `git checkout -- tests/reusable_engine_future_game.test.mjs docs/ANVIL2D_ENGINE_API.md`
- **NEXT_ACTION:** Unlocks `FL-14` (Final Dual-Product Verification).

---

### TASK `FL-13`: Execute Authorized 60-Second Reference Video Window Decode (Conditional on Creator Key/Clips)
- **TASK_ID:** `FL-13`
- **PRODUCT:** Product A (`KIZUNA Complete Edition`)
- **OBJECTIVE:** As soon as the Creator supplies either a funded `GEMINI_API_KEY` or local `.mp4`/`.webm` gameplay clips in `pipeline/video_qa_captures/references/`, run sequential 60-second window analysis (especially the complete *Midway of Madness* playthrough + 5–10s consecutive-frame boss attack clips for D2R, PoE2, WoW, and Secret of Mana) via `src/server/gemini_video_analyzer.mjs` + `ffmpeg`, populating `pipeline/KIZUNA_REFERENCE_VIDEO_ANALYSIS.md` with verified timestamps and frame observations.
- **PRIORITY:** `P1` (Blocked only on external Creator key/clip input; zero fabricated viewing)
- **DEPENDENCIES:** `FL-04`, **EXTERNAL GATE: Funded `GEMINI_API_KEY` or local reference clips**
- **EXACT_FILES:** `pipeline/KIZUNA_REFERENCE_VIDEO_ANALYSIS.md`, `pipeline/KIZUNA_MIDWAY_FULL_RUN_ANALYSIS.md`, `pipeline/video_lab/gemini_youtube_analyses.json`
- **EXACT_FUNCTIONS:** `src/server/gemini_video_analyzer.mjs` (internal analyzer — do NOT rebuild Video Lab UI)
- **INPUT_ASSETS:** 7 recovered Creator YouTube URLs (`pipeline/KIZUNA_REFERENCE_VIDEO_ANALYSIS.md` §1) or local clips in `pipeline/video_qa_captures/references/`
- **REFERENCE_VIDEO:** All 7 Creator URLs (prioritizing `https://www.youtube.com/watch?v=s3lIbtPav8Q` Midway of Madness full run)
- **RESEARCH_FINDINGS:** Container YouTube scraping is blocked and previous `GEMINI_API_KEY` returned `HTTP 402`.
- **CURRENT_FAILURE:** External per-frame timestamps remain `BLOCKED` / `INSUFFICIENT_EVIDENCE`.
- **ROOT_CAUSE:** Depleted prepayment credits (`HTTP 402`) + no local reference video files uploaded yet.
- **IMPLEMENTATION_STEPS:**
  1. Check `pipeline/video_qa_captures/references/` for local `.mp4`/`.webm` files first; if present, slice 60-second windows with `ffmpeg` and extract 5–10s consecutive-frame attack sheets (`fps=15`) into `tmp/ref_sheets/` (rolling overwrite).
  2. Otherwise, if funded `GEMINI_API_KEY` is confirmed working (HTTP 200), call `src/server/gemini_video_analyzer.mjs` cleanly for each URL (1 URL per call, `store: false`).
  3. Update Section 2 of `pipeline/KIZUNA_REFERENCE_VIDEO_ANALYSIS.md` and `pipeline/KIZUNA_MIDWAY_FULL_RUN_ANALYSIS.md` strictly with observed timestamps, T0–T7 frame counts, dodge windows, and audio/visual cues.
- **EXPECTED_OUTPUT:** Completed timestamped 60-second window ledger for Midway of Madness + matched attack clips with zero fabricated data.
- **TEST_COMMAND:** `node -e "const fs=require('fs'); const md=fs.readFileSync('pipeline/KIZUNA_REFERENCE_VIDEO_ANALYSIS.md','utf8'); console.log('windows:', (md.match(/0[0-9]:00/g)||[]).length)"`
- **VISUAL_PASS_CRITERIA:** Every observed attack comparison pairs real extracted reference frames beside real KIZUNA `FL-04` capture frames.
- **CODE_PASS_CRITERIA:** Valid JSON written to `pipeline/video_lab/gemini_youtube_analyses.json`; `0` new Video Lab UI tabs created.
- **PERFORMANCE_CRITERIA:** `tmp/ref_sheets/` cleaned after inspection (`< 50 MB` temp footprint).
- **ROLLBACK:** `git checkout -- pipeline/KIZUNA_REFERENCE_VIDEO_ANALYSIS.md pipeline/KIZUNA_MIDWAY_FULL_RUN_ANALYSIS.md`
- **NEXT_ACTION:** Feeds direct frame-by-frame tuning into `FL-14`.

---

### TASK `FL-14`: Full 30-Boss & 5-Biome 30–60s Live Capture Visual QA Sweep + Regression Lock
- **TASK_ID:** `FL-14`
- **PRODUCT:** Both (`KIZUNA Complete Edition` & `Anvil2D Creator Engine`)
- **OBJECTIVE:** Execute the repeatable visual verification loop (`FL-04` capture -> side-by-side frame inspection -> code trace -> fix any regressions -> re-capture) across Title Screen, 4-Beat Opening, Citadel Hub, all 5 Biomes, Character Forge, and the 25 previously uncaptured bosses, then lock the full automated test + budget + parity + lint suite before Creator Cold Test.
- **PRIORITY:** `P0` (Final Mode B Integration Gate)
- **DEPENDENCIES:** `FL-01`, `FL-02`, `FL-03`, `FL-04`, `FL-05`, `FL-06`, `FL-07`, `FL-08`, `FL-09`, `FL-10`, `FL-11`, `FL-12`
- **EXACT_FILES:** `pipeline/KIZUNA_FULL_ATTACK_VISUAL_AUDIT.md`, `pipeline/current_resume_checkpoint.json`
- **EXACT_FUNCTIONS:** `scripts/tools/capture_gameplay_qa.mjs`, `scripts/verify_38deg_projection_unity.mjs`, `scripts/check_lean_budgets.mjs`
- **INPUT_ASSETS:** Live `KIZUNA.html`, `KIZUNA_CHARACTER_FORGE.html`, `KIZUNA_CREATOR_SANDBOX.html`
- **REFERENCE_VIDEO:** `pipeline/KIZUNA_REFERENCE_VIDEO_ANALYSIS.md` + `pipeline/KIZUNA_ART_RESEARCH_BIBLE.md`
- **RESEARCH_FINDINGS:** 25 of 30 bosses lack live 30–60s video capture verification; automated math tests alone cannot verify artistic unity and human readability.
- **CURRENT_FAILURE:** Visual QA status for 25 bosses is `INSUFFICIENT_EVIDENCE`.
- **ROOT_CAUSE:** Video capture sweep not yet executed post-Wave 2/3 upgrades.
- **IMPLEMENTATION_STEPS:**
  1. Run `npm run qa:capture` across Title Screen (confirm zero camera drift), all 5 Biomes, and batched boss encounters (`NODE_OPTIONS="--max-old-space-size=1536"`, closing Chromium immediately between captures, rolling output path).
  2. Visually inspect extracted 6-frame contact sheets against the 14 Visual Quality criteria (`Semantic Recognition`, `Craftsmanship`, `Material Identity`, `Silhouette`, `Scale`, `Animation`, `Trajectory`, `Trail`, `Telegraph`, `Contact`, `Impact`, `Recovery`, `Readability`, `World Consistency`).
  3. Update `pipeline/KIZUNA_FULL_ATTACK_VISUAL_AUDIT.md` transitioning verified bosses from `INSUFFICIENT_EVIDENCE` / `REPAIR` to `PASS` or `CREATOR_REVIEW` (never self-approving subjective Creator gates).
  4. Run full verification: `npm run verify:38deg && npm run check:budgets && npm run lint && node --test tests/*.test.mjs`.
- **EXPECTED_OUTPUT:** Verified visual evidence across every player-visible surface, `0` P0 software blockers, `1,152,000` micro-ASCII cells preserved, ready for Creator Cold Test & external hardware Runbooks A–F.
- **TEST_COMMAND:** `npm run verify:38deg && npm run check:budgets && npm run lint && node --test tests/protected_baseline_lock.test.mjs tests/webgl_ascii_3d_world.test.mjs tests/full_boss_roster_combat_parity.test.mjs`
- **VISUAL_PASS_CRITERIA:** Every screen reads as one unified dark-fantasy/horology/global-craft Citadel universe with unmistakable combat clarity, stationary Title architecture, `0` placeholder primitives, and `0` dev strings.
- **CODE_PASS_CRITERIA:** `9/9` `verify:38deg`, `check:budgets` `ok: true`, `6/6` protected SHA-256 intact, `0` console errors.
- **PERFORMANCE_CRITERIA:** Locked `60 FPS` (`<= 16.67 ms`) with `>= 1,152,000` micro-ASCII cells and `< 250 ms` boss pack swaps.
- **ROLLBACK:** Tag checkpoint prior to Wave 4 merge; revert any failing wave cleanly via `git checkout`.
- **NEXT_ACTION:** Hand off to Creator for subjective visual sign-off (`CG-05`, `SevF` name, `EXCEL_SLOT_TBD` rulings) and physical hardware Runbooks A–F.
