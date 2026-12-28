# Technical & Architectural Audit: KIZUNA / Anvil2D

> **Audit Scope:** Strictly read-only architectural, mathematical, rendering, backend, gameplay, and reusable-pattern extraction grounded directly in this repository's source code.

---

## 1. Project Identity & Intent Analysis ("What I Am Making")

### (a) Exact Type of Game / Experience
Based directly on `KIZUNA.html`, `src/game/combat_engine.mjs`, `src/game/boss_director.mjs`, `src/game/loot_economy.mjs`, `src/shared/projection_38deg.mjs`, and `src/shared/webgl_ascii_shader.mjs`, this repository implements **KIZUNA**, a deterministic 60 Hz **2.5D orthographic (38° pitch) boss-rush action-RPG and bullet-hell dungeon ascender** rendered through a hybrid **real-time 3D PBR-to-GPU micro-ASCII post-processing pipeline** (`>= 1,152,000` ASCII character cells per frame at 1080p/HiDPI) composited with a **pre-baked RLE `128×74` ASCII sprite and Canvas2D gameplay layer**.

Players ascend a 31-floor Citadel run (plus multi-cycle NG+ tiers and hidden secret encounters), battling a 30-boss roster (24 regular pool bosses + 2 twin finale bosses `pip`/`pop` + 4 secret bosses `porkking`, `hollowwarden`, `gatekeeper`, `storm`) across 5 scrolling combat biomes (`2880×1920` world space, scaling `×1.2` after wave 15), while crafting builds from a 233-item catalog, dual-slot fusible Drop Skills (8 base skills → 36 pairwise combinations), and order-dependent elemental aura reactions. The application supports solo play, authoritative LAN WebSocket co-op (up to 4 players), authoritative REST/SSE co-op PvE progression sessions, local multi-slot and Firebase Firestore cloud saves, and a hidden arcade shooter tribute wave (`spaceInvaders` in `src/game/combat_engine.mjs:1875-1968`).

### (b) Capabilities & Scope of the Underlying Custom Engine (`Anvil2D`) & Creation Tools
Beneath the game sits a decoupled, strictly pure-JavaScript 2D/2.5D simulation engine named **`Anvil2D v1.0.0`** (`src/engine/`, 11 modules) paired with an in-browser modular content-authoring suite (`src/forge/`, 18 modules; `KIZUNA_CHARACTER_FORGE.html`; `KIZUNA_CREATOR_SANDBOX.html`; `KIZUNA_COLD_REVIEW.html`):

- **Zero-Coupling Pure Engine (`src/engine/`):** Layer isolation is enforced automatically by `scripts/check_lean_budgets.mjs:104-118` and proven by an independent second-game demo (`examples/non_kizuna_engine_demo/demo.mjs`, *Starward Bastion*). It provides deterministic fixed-timestep clocking, 6 isolated Mulberry32 PRNG streams, an ECS world, integer-packed spatial hashing, SoA typed-array projectile/particle pools, a 256-slot SoA modifier stack with bitmask state flags, a tag-driven effect tree, a 256-node hierarchical transform graph, a real-time `128×72` CPU Bresenham ray-cast ASCII light solver, a zero-allocation timeline sequencer, an Event-Condition-Action (ECA) trigger VM, a `2.0 ms/frame` priority streaming scheduler, flat-ID table cooking, RLE string compression, and delta-snapshot diffing.
- **Integrated Creator Studio Suite:**
  1. **Character & Asset Forge (`KIZUNA_CHARACTER_FORGE.html`, `/forge`):** Three.js 3D modular authoring studio with `OrbitControls`/`TransformControls`, GLB/glTF import & export, procedural creature locomotion preview, 9-layer material editor, crystal geometry modifier, 16-frame Attack Dope Sheet, Web Audio SFX & ASCII Particle Designer, visual `.kmap.json` Arena & ECA Trigger Editor, `.kwad.json` Mod Bundle Composer (with SHA-256 integrity hashing and edit provenance logging), and live cross-tab hot-reloading into the playable game via `BroadcastChannel('ascii-engine-forge-sync')`.
  2. **Boss & Combat Calibration Sandbox (`KIZUNA_CREATOR_SANDBOX.html`, `/sandbox`):** Isolated live harness for exercising individual boss attack slots, verifying 1:1 38° hitbox/telegraph parity, inspecting GLB PBR material calibration, and checking visual diff gates.
  3. **Cold Review Workbench (`KIZUNA_COLD_REVIEW.html`, `/review`):** Side-by-side candidate inspection, persistent verdict ledger (`CandidateCompareLedger`), 233-item visual inspection, and live hero/boss parity verification.
- **Clean-Room Dual Distribution (`scripts/build_release.mjs`):** Supports building a standalone player-only distribution (`dist_standalone/`) that strips `src/forge/`, `KIZUNA_CHARACTER_FORGE.html`, `KIZUNA_CREATOR_SANDBOX.html`, `KIZUNA_COLD_REVIEW.html`, and `src/server/gemini_video_analyzer.mjs`, injects `window.__KIZUNA_STANDALONE__ = true`, and returns HTTP `403` on `/forge` and `/sandbox` in production mode.

### (c) Core Gameplay Loop & Player Experience
1. **Title & Hero Creation (`KIZUNA.html`):** Real-time 3D Cathedral rendered through the WebGL micro-ASCII post-processor (`renderTitleCathedral3D`), profile/save-slot selection (local + optional Firebase Auth cloud sync), and hero appearance/sex customization (`sev`/`sevf`, blade finish, garb, hair).
2. **Citadel Hub & Wave Entry:** Players enter the 38° arena, interact with shrines, vendor, and shared stash (`MAX_STASH_CAPACITY = 60`, `MAX_EXTRACTION_PER_RUN = 3`), and initiate wave encounters (waiting-room prewarm pre-bakes incoming wave stamps before the descent door transition).
3. **Combat Loop (60 Hz Fixed Timestep):** Move in 8 directions, aim with cursor or gamepad, execute automatic/manual weapon attacks governed by discrete IAS frame breakpoints (`0/15/30/45/60%`), dash with invulnerability frames and homing-projectile disjointing (`disjointHomingProjectilesOnDash`), harvest skill-bearing mobs (`22%` base / `45%` elite drop chance) to fuse 2 Drop Skills into 36 combo abilities, prime and detonate elemental aura reactions, trigger interactive environmental citadel props (`cracked_cache`, `ember_vent`, `rune_pylon`, `shard_mirror`), and dodge boss telegraphs whose geometry derives 1:1 from active 2.5D `(wx, wy, wz)` hitboxes.
4. **Progression & Meta Loop:** Clear 31 floors across 2 Boss Rotations (Floors 1–15 = Rotation 1; Floors 16–30 = Rotation 2; Floor 31 = Twin Finale `pip` & `pop`, with every regular boss capped at `maxAppearancesPerBoss = 2`). Collect secret floor props (5 Signs, 5 Feathers, 3 Summoning Stones, Butcher's Seal) to arm secret bosses and narrative unlocks (`Jamina` / `Sahra`). Between waves, spend gold at the Gem Vendor or Star Upgrade Anvil (max 2 stars), then advance into NG+ (`ngPlus >= 1`), which unlocks bosses' lethal `A07` OHK slots and scales auto-weapons by `1.3^ngPlus` and encounter difficulty by `1.28^ngPlus`.

### (d) Unfinished, Stubbed, or Disconnected Features
Exact source-verified unfinished, held, or retired surfaces:
1. **`EXCEL_SLOT_TBD` Held Boss Slots (`src/game/contracts.mjs:369-375`, `src/game/boss_director.mjs:87, 98, 136, 905-909, 4338`):** Five slots remain explicitly flagged `EXCEL_SLOT_TBD`: `crystalwarden` (0/7), `porkking` (0/7), `hollowwarden` (0/7), `storm` (0/7), and `indie:A06` (6/7). At runtime, `getAvailableBossAttacks()` (`src/game/boss_director.mjs:905-909`) locks non-`A01` slots flagged `EXCEL_SLOT_TBD` unless `encounterState.ignoreExcelTbd` is supplied. Additionally, `crystalwarden` is declared in `EXCEL_TBD_BOSS_SLOTS` (`src/game/contracts.mjs:370`) but has no corresponding catalog entry in `BOSS_CATALOG_28` or `SECRET_BOSS_CATALOG`.
2. **Minimalist Placeholder Pack for `gatekeeper` (`models/pack/boss_gatekeeper.kpack.json`, 3,039 bytes):** Whereas all other boss `.kpack.json` packs range from 6.6 MB to 30.4 MB of 8-direction multi-frame `128×74` bakes, `boss_gatekeeper.kpack.json` contains a single `8×6` ASCII stub (`/\`, `[@@>`, `/|##|\`, `|<>|`) duplicated identically across all 8 directions, `"attacks": {}` (0 baked attack clips), and `"excelStatus": "EXCEL_SLOT_TBD"`.
3. **Held NG+2 Arena (`src/game/terrain_arena_system.mjs:362`):** `Stormpeak Arena (HELD EXCEL_SLOT_TBD)` is registered as a held NG+2 arena definition.
4. **Deprecated Export Compatibility Layer & Retired Preview Routes (`server.js:1398-1485`):**
   - `RETIRED_YELLOW_PREVIEW_ROUTES` (`server.js:1413-1455`) returns HTTP `410 Gone` for retired preview endpoints.
   - `/models/export/*.json` serves a deprecated compatibility shim (`deprecated: true` at `server.js:1406, 1475`).
5. **Legacy Parallel Artifacts on Disk:**
   - Root-level `KIZUNA_Complete_Edition.html` remains alongside active `KIZUNA.html`.
   - `kizuna-2-handoff/` is forbidden from being referenced inside `src/` (`scripts/check_lean_budgets.mjs:129`), yet `server.js` still spawns `kizuna-2-handoff/scripts/kizuna_pipeline.mjs audit` behind `/api/pipeline/audit-status`.
   - Duplicate source files `src/shared/boss_sources/frost/frost_ice_maiden_neutral.mjs` and `src/shared/sources/frost_ice_maiden_neutral.mjs` both exist and carry `deprecated: true` on `pauldrons` at line 55.
6. **Developer-Only Video Lab Integration (`src/server/gemini_video_analyzer.mjs`, `/api/video-lab/*`, `/api/drive/pull-videos`):** External reference video ingestion and server-side analysis endpoints are mounted behind `requireDevToolsAccess` and stripped from standalone builds.

---

## 2. System Architecture & Execution Flow

### Complete Directory Map
```text
/
├── index.html                           # Client router (?view=sandbox|forge|review -> target HTML)
├── KIZUNA.html                          # Main playable SPA (6,357 lines: UI, bootstrap, mainLoop)
├── KIZUNA_CHARACTER_FORGE.html          # 3D modular forge, dope sheet, SFX/particle, KMAP, KWAD studio
├── KIZUNA_CREATOR_SANDBOX.html          # Boss/combat calibration harness & GLB PBR inspector
├── KIZUNA_COLD_REVIEW.html              # Visual candidate review ledger & 233-item workbench
├── KIZUNA_Complete_Edition.html         # Legacy monolithic HTML artifact
├── server.js                            # Express HTTP + SSE + WebSocket LAN server (1,497 lines)
├── package.json                         # ESM config, runtime deps (express, three, ws, @google/genai), CLI scripts
├── metadata.json                        # App identity & capability declarations
├── firebase-blueprint.json              # Firestore collection/document schema specification
├── firebase-applet-config.json          # Firebase client configuration
├── firestore.rules / firestore.rules.test.ts  # Owner-only cloud save rules & rules unit tests
├── src/
│   ├── engine/                          # Pure game-agnostic Anvil2D v1.0.0 engine (11 modules, 0 game imports)
│   │   ├── index.mjs                    # Barrel export
│   │   ├── anvil2d_core.mjs             # Frame budgets, Mulberry32 streams, fixed clock, profiler, pool, replay, ECS, spatial hash, ability caster
│   │   ├── anvil2d_contracts.mjs        # Frame contracts, 6-beat projectile & 7-pt weapon validators, LRU pack budget tracker
│   │   ├── lean_primitives.mjs          # CellGridRenderer, SoA projectile/particle pools, flat-ID cooker, monomorphic checker, RLE1, delta snapshots
│   │   ├── ascii_light_solver.mjs       # 128×72 Float32Array/Uint8Array Bresenham ray-cast light solver & 9 archetypes
│   │   ├── modifier_stack.mjs           # 256-slot SoA typed-array modifier pool & 10 bitmask state flags
│   │   ├── tag_effect_tree.mjs          # 12-tag bitmask stat math & 64-slot effect runtime
│   │   ├── transform_graph.mjs          # 256-node SoA hierarchical transform & socket propagation
│   │   ├── timeline_sequencer.mjs       # Zero-alloc cinematic/action timeline state machine
│   │   ├── eca_trigger_vm.mjs           # Generic Event-Condition-Action trigger VM + serializable blackboard
│   │   └── streaming_scheduler.mjs      # 3-lane priority job scheduler (hard 2.0 ms/frame budget)
│   ├── shared/                          # Cross-surface 3D, shader, schema & data modules (20 files + 2 subdirs)
│   │   ├── projection_38deg.mjs         # Canonical 38° orthographic projection constants & transforms
│   │   ├── webgl_ascii_shader.mjs       # 2-pass WebGL2 PBR-to-1.15M micro-ASCII & procedural fire GLSL shaders
│   │   ├── three_world_scenes.mjs       # Three.js 3D Title Cathedral, 5 Combat Biomes, Portraits, Item & Part previews
│   │   ├── ascii_material_shaders.mjs   # CPU per-cell stone/wind/foliage/metal/water/fire/portal ASCII shaders
│   │   ├── ascii_rasterizer_128.mjs     # CPU 3×4 supersampled barycentric Z-buffer rasterizer (384×296 -> 128×74)
│   │   ├── glb_ascii_loader.mjs         # GLTFLoader + Sobel normal/roughness derivation + ground anchoring + socket regexes
│   │   ├── procedural_locomotion.mjs    # 2-bone analytical IK + multi-legged gait & damped spring solver
│   │   ├── kizuna_3d_skeletal_engine.mjs / kizuna_avatars_mobs_items_3d.mjs / kizuna_modular_part_kit.mjs
│   │   ├── kizuna_canonical_boss_adapter.mjs / kizuna_craft_library.mjs / universe_art_bible.mjs
│   │   ├── kizuna_items_db_233.mjs / kizuna_item_lore_233.mjs / item_spell_contracts.mjs
│   │   ├── kizuna_modular_fx_2d.mjs / kizuna_stage2_combat_2d.mjs
│   │   ├── kmap_schema.mjs              # KIZUNA_KMAP_V1 arena & ECA trigger schema
│   │   ├── kwad_bundler.mjs             # KIZUNA_KWAD_V1 SHA-256 mod archive packer & validator
│   │   ├── boundary_schemas.mjs         # 16 runtime boundary validators
│   │   ├── boss_sources/ & sources/     # Canonical 3D procedural boss source definitions
│   ├── game/                            # KIZUNA runtime gameplay, rendering, audio, persistence, networking (46 modules + ui_theme.css)
│   │   ├── engine_core.mjs              # Thin adapter re-exporting Anvil2D primitives for KIZUNA
│   │   ├── contracts.mjs                # Global constants, biomes, colorblind palettes, Drop Skills, breakpoints, NG/star math
│   │   ├── combat_core.mjs              # 6 hull classes, unit separation, swept circle collision, 23° facing cone, state hashing
│   │   ├── combat_engine.mjs            # Deterministic 60 Hz sim, object pools, damage/status/Drop Skill/Space Invaders/camera
│   │   ├── boss_director.mjs            # 30-boss catalog, 31-wave schedule, AI policies, phase 2, elite quotas, custom recipe runner
│   │   ├── boss_attack_catalog.mjs / boss_enhancement_layer.mjs / boss_wave_helpers.mjs
│   │   ├── attack_spatial_contract.mjs / attack_trajectory_contract.mjs / attack_execution_record.mjs / telegraph_truth.mjs
│   │   ├── scale_projection_contract.mjs / hydrogen_contracts.mjs / canonical_names.mjs / curated_seeds.mjs
│   │   ├── arena_renderer.mjs           # 15-layer Canvas2D + 3D WebGL composite renderer
│   │   ├── kpack_streamer.mjs           # LRU RLE .kpack streamer, split caches, IndexedDB PersistentStampStore, 2 ms raster queue
│   │   ├── audio_engine.mjs             # Procedural WebAudio synth, 30 boss motifs, 7 terrain motifs, dynamic limiter/reverb
│   │   ├── loot_economy.mjs             # 3-slot loadout, 59 affixes, 13 sets, drop rates, drag-and-drop inventory, vendor
│   │   ├── player_projectiles_and_skills.mjs # 6-beat weapon projectiles, 36 Drop Skill combos, elemental reactions
│   │   ├── universal_animation_controller.mjs # 22-state FSM, 13 weapon curves, impact weight trio, secondary motion springs
│   │   ├── radial_wavefront_grammar.mjs # 6-phase material-distinct Nova renderer
│   │   ├── trigger_engine.mjs           # Zero-alloc KMAP ECA trigger evaluator
│   │   ├── mod_registry.mjs             # IndexedDB KWAD mod load-order manager & runtime hook sync
│   │   ├── save_codex.mjs / cloud_save.mjs # Local multi-slot saves, recovery snapshot, Firebase Firestore sync
│   │   ├── lan_multiplayer_server.mjs / lan_multiplayer_client.mjs / coop_session_manager.mjs
│   │   └── hero_avatar_rig.mjs / live_hero_ascii_baker.mjs / title_citadel_scene.mjs / cinematics_tutorial.mjs /
│   │       terrain_arena_system.mjs / lighting_shadow_engine.mjs / hd_ascii_vfx_engine.mjs / material_ascii_vfx.mjs /
│   │       vfx_readability_layer.mjs / one_lens_direction.mjs / weapon_projectile_fidelity.mjs / drop_artifact_engine.mjs /
│   │       item_art_engine.mjs / item_5truth_specs.mjs / item_animation_catalog.mjs / artifact_inspector.mjs /
│   │       dacerd_story.mjs / engine_profiler_insights.mjs / tissue_telemetry.mjs
│   ├── forge/                           # In-browser creator tooling (18 modules)
│   ├── server/                          # Server-only helpers (glb_asset_store.mjs, gemini_video_analyzer.mjs)
│   └── assets/                          # ascii_plates/, images/
├── models/                              # pack/ (.kpack.json + .br/.gz), baked/, custom/, export/, glb/, source/
├── scripts/                             # Release builder, lean budget checker, 38° unity verifier, bakers, tools/
├── tests/                               # 60+ automated Node test suites (*.test.mjs)
├── examples/non_kizuna_engine_demo/     # Standalone Anvil2D proof-of-concept ("Starward Bastion")
├── pipeline/                            # Quality gate manifests, SHA-256 protected baseline locks, video lab cache
├── dist_standalone/                     # Clean-room standalone production output
└── kizuna-2-handoff/ / handoff/ / docs/ / release/ / sandbox/ / public/ / skills/
```

### Startup-to-Shutdown Module Wiring
1. **Server Startup (`server.js`):** Instantiates Express on `http.createServer(app)`, applies security headers (CSP, `nosniff`, `Referrer-Policy`, `Permissions-Policy`), attaches `LanMultiplayerHub` at `/ws/lan`, instantiates `CoopPveSessionManager`, mounts `createGzipJsonMiddleware` for `/models/pack`, `/models/export`, and `/pipeline`, wires HTML routes and dev-guarded studio/GLB/video/workspace APIs, and binds `0.0.0.0:3000`.
2. **Client Entry Routing (`index.html:1-50`):** Inspects `window.location.search` and redirects `?view=sandbox` or `?fixture=` → `KIZUNA_CREATOR_SANDBOX.html`, `?view=forge` → `KIZUNA_CHARACTER_FORGE.html`, `?view=review` → `KIZUNA_COLD_REVIEW.html`, default → `KIZUNA.html`.
3. **Playable Game Bootstrap (`KIZUNA.html:1419-1517`):** Uses native browser ESM with an `importmap` for `three` and `three/addons/`. Instantiates `KpackStreamer`, `KizunaAudioEngine`, `createModRegistry` (loading IndexedDB `.kwad.json` mods and syncing them into `boss_director`, `audio_engine`, `loot_economy`, and `terrain_arena_system`), `EngineLiveSyncBridge` (`BroadcastChannel('ascii-engine-forge-sync')`), `createEngineClock`, `createFrameProfiler`, `createSeededRngStreams`, `createCombatState`, `createDirectorState`, local saves (`save_codex.mjs`), and optional Firebase Auth/Firestore client (`cloud_save.mjs` via `/api/firebase-config`).
4. **Shutdown & Lifecycle Cleanup:** Visibility/`beforeunload` listeners suspend WebAudio (`audio.suspend()`), persist recovery snapshots (`KIZUNA_RECOVERY_SNAPSHOT_V2`), close WebSocket LAN / SSE streams, and `disposeThreeWorldScenes()` (`src/shared/three_world_scenes.mjs:4496`) disposes Three.js WebGL renderers, render targets, geometries, and materials.

### Exact Single-Frame Lifecycle (The Hot Loop)
Traced directly from `mainLoop(now)` (`KIZUNA.html:5570-5970`), `createEngineClock` (`src/engine/anvil2d_core.mjs`), `stepCombatFrame` (`src/game/combat_engine.mjs:2063-3252`), `stepBossDirector` (`src/game/boss_director.mjs:3597-4144`), and `renderArenaFrame` (`src/game/arena_renderer.mjs:1642-3195`):

1. **Frame Timing & Profiler Begin (`KIZUNA.html:5570-5615`):**
   - Computes `frameDeltaMs = now - lastFrameTime`.
   - Records honest worst-frame telemetry (`recordFrameTime` never discards `>= 250 ms` spikes, tracks `worstTransitionFrameByWave`, and adapts `_dynamicEffectCullLevel` between `0`, `1`, and `2`).
   - Clamps simulation delta `rawDt = Math.min(0.05, frameDeltaMs / 1000)` to prevent spiral of death.
   - Calls `frameProfiler.beginFrame(now)`.
2. **Input Polling (Variable Rate, Pre-Step):**
   - Polls HTML5 Gamepad API (`navigator.getGamepads()`), merges keyboard movement (`WASD`/arrows) and pointer aim coordinates unprojected via `screenToFloor(sx, sy, camX, camY)` (`src/shared/projection_38deg.mjs`), and records button edges into `state.inputBuffer` via `triggerBufferedAction`.
3. **Fixed-Timestep Simulation Sub-Loop (`1/60 s`, `maxSteps = 8` via `engineClock.advance(rawDt, stepFn)`):**
   Inside each 60 Hz deterministic tick:
   - **Boss Entrance/Defeat Cue:** Advances `presentation.bossCue` camera zoom/blend frame.
   - **`stepCombatFrame(state, stepBossDirector, activeSpells, opts)` (`src/game/combat_engine.mjs:2063`):**
     1. Increments `state.tick`, ticks `inputBuffer`, decays `trauma` and updates `shakeOffsetX`/`shakeOffsetY`, steps `modifierPool` (`stepModifierPool`) and `effectRuntime` (`stepEffectRuntime`).
     2. Updates dash charges/cooldowns, invulnerability frames, player DoTs/CC (`chill`, `slow`, `root`, `burn`, `poison`), dash velocity (`13.5 px/tick` for 10 frames + `disjointHomingProjectilesOnDash`), arena boundary clamping, and obstacle collision (`resolveCircleObstacleCollisions`).
     3. Executes primary weapon cadence (`calcD2BreakpointPeriodFrames`), Drop Skill release (`executeDropSkillRelease`), periodic auto-signature spells (`triggerSignatureSpell`), and Space Invaders mode when active.
     4. Advances pooled telegraphs/hitboxes (`state.pools.hitboxes`): steps `windup_track → locked → active → recovery`, tests `evaluateHitAndGraze` (`0.85` inner hurtbox grace + 2.5D Z-band intersection) against player and enemies.
     5. Advances persistent `state.zones` (floor hazards, walls, Bungee Gum barriers, Frost spires).
     6. Steps all active pooled projectiles (`state.pools.projectiles`): integrates ballistic, homing, boomerang, orbit, sinusoidal loop, and 4-turn Bungee Gum trajectories; tests obstacle collisions and swept circle hits (`sweptProjectileHitsCircle`); triggers elemental reactions (`applyElementalAuraAndReaction`), splash/split/pierce/bounce, and citadel prop activations.
     7. Invokes **`stepBossDirector(state, director)`** (`src/game/boss_director.mjs:3597`): updates elite quota progression, decrements `globalOhkCooldownFrames`, cycles the Pip/Pop 210-frame twin attack token, steps boss turn rate (`stepFacingTowardAngle`), checks `hp <= maxHp * 0.5` Phase 2 enrage transition, advances active boss attack state machines (`buildAuthoritativeAttackEnvelope`, 16-frame clips, triple-beat sub-steps, custom recipe attacks), or runs movement policies (`bruiser | kiter | orbiter | charger | turret`) and picks the next weighted attack (`pickBossAttack`). Steps non-boss mob movement, `TARGETED_MELEE`, and ranged cooldowns.
     8. Steps `ascendingSouls`, pooled `particles` (5 `PARTICLE_MODES` including 3D `wz`/`vz` gravity bounce), and `floatTexts`.
     9. Runs `resolveUnitSeparation` (dual-radius hulls) and smooth damped follow-camera with aim look-ahead (`0.14` exponential smoothing) projected via `FLOOR_SQUASH`.
     10. Optionally appends `simInputLog` and computes FNV-1a `computeSimStateHash(state)`.
   - **`stepKmapTriggers(state, triggerRuntime, 1/60, triggerHooks)`:** Evaluates `.kmap.json` ECA triggers and region hazard ticks with zero allocations.
   - **Replay & Event Dispatch:** Records inputs to `replayRecorder` and drains `state.events` into `KizunaAudioEngine.playEvent()`, bestiary/codex updates, loot drops (`rollLootDropForWave`), story beats, and cutscenes.
4. **Post-Sim State Sync (Variable Rate):**
   - Scans live bosses to update `audio.setCurrentBossIds` and `audio.setCombatIntensity(phase2, biomeIndex)`.
   - Handles wave clear and player death transitions.
5. **GPU/WebGL + Canvas2D Draw Submission (`renderArenaFrame`, `src/game/arena_renderer.mjs:1642`):**
   - Calls `streamer.beginFrame()` (resets per-frame sync raster budget: max 1 sync raster / `1.5 ms`).
   - Populates zero-allocation scratch arrays (`_arenaProjActiveScratch`, `_arenaMobActiveScratch`, `_arenaSlashActiveScratch`, `_arena3dOptsScratch`).
   - Invokes **`renderArenaBiome3D(ctx, _arena3dOptsScratch)`** (`src/shared/three_world_scenes.mjs:4059`): updates Three.js 38° orthographic camera, 3-light rig, `2048×2048` `PCFSoftShadowMap`, animated 3D hero/boss/mob/projectile/flame meshes → renders Pass 1 into `WebGLRenderTarget` (RGBA color + `DepthTexture`) → executes Pass 2 fullscreen `ShaderMaterial` (`ASCII_POST_FRAGMENT_SHADER`, ~1.15M micro-ASCII cells) → blits WebGL canvas onto the main Canvas2D surface.
   - Composites Canvas2D Layers 3–15 (fallback CPU ASCII light solver if no WebGL, weather particles, telegraphs, attack zones, secret objects, ground loot, grounded shadows, Y-sorted 2.5D `.kpack` sprites, projectiles, ascending souls, radial wavefronts, particles, floating combat text, vignette, minimap, widescreen letterbox, optional dev hull debug).
6. **HUD Sync, Idle Raster Drain & Frame End (`KIZUNA.html`):**
   - Throttled DOM HUD synchronization (`syncHud`).
   - Budget-gated `streamer.flushRasterQueue()` runs only when frame elapsed time `< 11 ms` (hard cap `<= 2.0 ms` per flush, glyph-bounded slicing).
   - Calls `frameProfiler.endFrame()` and schedules `requestAnimationFrame(mainLoop)`.

---

## 3. Backend, Server & Persistence Layer

### Node.js / Express Server & Network Architecture (`server.js`)
- **Runtime:** Single Node.js ESM process (`node server.js`, bound to `0.0.0.0:3000`, dependencies `express ^4.21.2`, `ws ^8.23.4`, `three ^0.187.0`, `@google/genai ^3.12.0`).
- **Security & Access Guards (`server.js`):**
  - Global HTTP headers: CSP, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`.
  - `requireDevToolsAccess`: blocks `/forge`, `/sandbox`, `/review`, and dev APIs with HTTP `403` when `NODE_ENV === 'production'`.
  - `requireDevStudioWriteAccess`: allows loopback or valid `x-kizuna-studio-token` / `Authorization: Bearer` verified via `crypto.timingSafeEqual`.
  - `safeResolveWorkspacePath`: blocks traversal outside workspace root as well as `PROTECTED_PATHS` and `BLOCKED_STATIC_FILES`.
- **Compression Middleware (`createGzipJsonMiddleware`, `server.js:1309-1378`):** Serves pre-compressed `.br` or `.gz` sidecars (or live `zlib.createGzip({ level: 5 })`) with weak ETag / `304 Not Modified` for `/models/pack`, `/models/export`, and `/pipeline`.

### Complete HTTP, SSE & WebSocket Endpoint Reference
| Endpoint | Method / Proto | Purpose & Implementation |
|---|---|---|
| `/`, `/index.html`, `/play`, `/KIZUNA.html`, `/kizuna` | `GET` | Client router / playable game SPA |
| `/sandbox`, `/boss-sandbox`, `/forge`, `/review` | `GET` | Dev-gated creator studios (`403` in production) |
| `/models/pack/core_secrets.kpack.json` | `GET` | Auto-restores pack via `scripts/tools/bake_missing_cmp08_packs.mjs` if missing |
| `/api/firebase-config` | `GET` | Serves sanitized public Firebase client config from `firebase-applet-config.json` |
| `/api/studio/auth-status` | `GET` | Reports studio write-access / token status |
| `/api/pipeline/audit-status`, `/api/pipeline/queue` | `GET` | 15s-cached audit status (`kizuna-2-handoff/scripts/kizuna_pipeline.mjs audit`) & bake queue |
| `/api/forge/characters[/:id]` | `GET/POST/DELETE` | Atomic (`.tmp` → `fs.promises.rename`) persistence for `models/custom/<slug>.krecipe.json` + `.kpack.json` |
| `/api/forge/items[/:id]` | `GET/POST/DELETE` | Atomic persistence for `models/custom/items/<slug>.krecipe.json` |
| `/api/forge/mods[/:id]` | `GET/POST/DELETE` | Atomic persistence for `models/custom/mods/<slug>.kwad.json` |
| `/api/glb/manifest`, `/api/glb/upload` | `GET/POST` | `src/server/glb_asset_store.mjs`: 25 MB JSON limit, 18 MB decoded cap, magic-byte validation (`glTF`, PNG, JPEG, WebP) into `models/glb/<category>/` (`characters\|bosses\|props\|textures`) |
| `/api/coop/sessions` | `POST` | Creates authoritative PvE co-op session (`CoopPveSessionManager`, max 64 sessions, 30 min idle TTL) |
| `/api/coop/sessions/:id/join` | `POST` | Joins session (max 4 players), returns in-memory Bearer `playerToken` |
| `/api/coop/sessions/:id` | `GET` | Returns serialized public session snapshot (Bearer auth) |
| `/api/coop/sessions/:id/encounter` | `POST` | Authoritatively advances main level (1..31) or optional secret (`porkking\|gatekeeper\|storm`) |
| `/api/coop/sessions/:id/attack` | `POST` | Authoritatively selects boss attack + `activationTick = clientTick + 6`; rejects tamper flags (`unlockA07`, `forceA07`, `bypassProgression`, `overrideNgPlus`, `pvpMode`, `isAdmin`, `role`) with `403` |
| `/api/coop/sessions/:id/ngplus` | `POST` | Host-only advance to NG+ cycle (resets `bossAppearanceCount`) |
| `/api/coop/sessions/:id/events` | `GET` (SSE) | Server-Sent Events stream (`player_joined`, `encounter_changed`, `boss_attack_selected`, `ngplus_started`, `run_finale_cleared`) + 20 s ping |
| `/api/lan/info` | `GET` | Local LAN IPv4 addresses & port for room discovery |
| `/ws/lan` | `WebSocket` | `LanMultiplayerHub` (`src/game/lan_multiplayer_server.mjs`): `maxPayload: 32KB`, max 32 rooms, max 4 players/room, 60 Hz authoritative sim, 30 Hz delta snapshots, full keyframe every 60 snaps, 900 px interest radius, 30 s reconnect grace, max 3 pending snapshots |
| `/api/video-lab/references`, `/api/video-lab/analyze-youtube` | `GET/POST` | `src/server/gemini_video_analyzer.mjs`: `@google/genai` Interactions API (`gemini-helium`), caches 8-phase T0–T7 JSON to `pipeline/video_lab/gemini_youtube_analyses.json` |
| `/api/workspace/files`, `/api/workspace/write-file`, `/api/workspace/write-chunk` | `GET/POST` | Dev-guarded workspace listing, 50 MB raw write, chunked write restricted to `tmp_video_refs/` |
| `/api/drive/pull-status`, `/api/drive/pull-videos` | `GET/POST` | Async Google Drive video pull + `ffmpeg` keyframe extraction |

### CLI Build, Bake & Verification Scripts (`package.json` & `scripts/`)
- **`scripts/build_release.mjs` (`npm run build:release`, `npm run build:standalone`):** Runs `bake_lean_assets.mjs` and `check_lean_budgets.mjs`, verifies SHA-256 locks (`pipeline/approved_protected_locks.json`, `pipeline/approved_boss_baselines.json`), copies runtime files, strips dev tools in `--standalone` mode, injects `window.__KIZUNA_STANDALONE__ = true`, boots an ephemeral production server to verify HTTP `200` on `/play` and `/models/pack/pack_manifest.json` and HTTP `403` on `/forge` & `/sandbox`, and emits `RELEASE_MANIFEST.json`.
- **`scripts/check_lean_budgets.mjs`:** 11 automated release gates:
  1. Workspace `<= 1200 MB`;
  2. Runtime code (`src/engine + src/game + KIZUNA.html + server.js`) `<= 32.0 MB`, total `src/` `<= 48.0 MB`;
  3. Zero duplicate forbidden mirror trees;
  4. Zero `src/engine/` imports or identifiers referencing game/shared/forge layers;
  5. Zero removed-system residue (`rollGuaranteedEarlyWeapon`, `kizuna-2-handoff` in `src/`, removed reroll symbols);
  6. Zero `ctx.filter` / `shadowBlur` in hot renderers;
  7. Flat-ID cook round-trip across all 210 boss attacks and 233 items;
  8. SoA hot-loop zero-alloc & monomorphic shape verification + RLE1 and delta-snapshot round-trip;
  9. Baked manifest `<= 512 KB` + `verifyCuratedSeedRegistry()`;
  10. CMP-22 SHA-256 protected baseline locks;
  11. Strategy Stack gate: zero `getImageData()` GPU readbacks, `maxFrameBudgetMs = 2.0`, split caches (`frameCache`, `effectCache`, `stampCache`), `PersistentStampStore` hash invalidation, honest worst-frame telemetry, waiting-room prewarm, and dynamic effect culling.
- **`scripts/verify_38deg_projection_unity.mjs`:** 9 projection & pipeline invariants (`bakePitchDeg === 38`, `|ndc| <= 0.92`, dual sockets `worldPos`/`muzzleOffset`/`floorOffset`, `screenToFloor(worldToScreen)` error `< 1e-6`, `bananqueen` rig check, `wobble` circle check, `arenaH >= 1320`, lossless `.krecipe.json` + provenance round-trip, zero `shadowBlur`/`ctx.filter`).
- **Offline Bakers:** `scripts/rebake_all_38deg_kpacks.mjs`, `scripts/tools/incremental_kpack_baker.mjs`, `scripts/tools/compress_packs_gzip.mjs`, `scripts/tools/bake_missing_cmp08_packs.mjs`, `scripts/tools/validate_pack_sockets.mjs`, `scripts/tools/validate_engine_assets.mjs`.

### Custom File Formats & Serialization Schemas
1. **`.kpack.json` (`KIZUNA_KPACK_RLE_V1`, `models/pack/*.kpack.json`):** Pre-baked 38° ASCII sprite archive containing `bakePitchDeg: 38`, `packId`, `bossId`, `palette: string[]`, `neutralSockets`, `neutral: Record<Dir8, RleFrame>`, `attacks: Record<Dir8, Record<AttackId, RleFrame[]>>`, `projectiles`, `projectileStages`, and `attackAssetIndex`. Each `RleFrame` stores `{ c, r, rows: Array<[rowIdx, tabSeparatedSpans]> }` where each span encodes `"col:palIdx:glyphRun"`, plus dual sockets `s: Record<SocketName, { worldPos: [x,y,z], muzzleOffset: [dx,dy], floorOffset: [dx,dy] }>`.
2. **`.krecipe.json` (`models/custom/*.krecipe.json`, `src/shared/kizuna_modular_part_kit.mjs`):** Lossless modular character/item definition preserving `id`, `name`, `entityClass` (`HERO|BOSS|MOB|ITEM`), `parts`, `weaponSubOverrides`, `nineLayerMaterial`, `crystalModifier`, `customClips`, `customAttacks`, `customSfx`, `customBgmMotif`, `glbAttachment`, `proceduralGait`, and `provenanceLog` (`ForgeCommandHistory`).
3. **`.kmap.json` (`KIZUNA_KMAP_V1`, `src/shared/kmap_schema.mjs`):** Arena definition enforcing `arenaW >= 1600`, `arenaH >= 1320`, `biomeId`, `obstacles[]`, `regions[]` (`circle|rect` with optional `hazardActive`/`hazardDps`), `spawns[]`, and `triggers[]` (6 event types, 4 condition types, 12 action types).
4. **`.kwad.json` (`KIZUNA_KWAD_V1`, `src/shared/kwad_bundler.mjs`):** Self-contained mod archive with `manifest` (`id`, `name`, `author`, `version`, `bakePitchDeg: 38`), `assets` (`characters[]`, `items[]`, `maps[]`, `biomePreset`), `provenanceLog[]`, and `integrity: { algorithm: 'SHA-256', payloadSha256 }` computed over `canonicalStringify(payload)`.

### Save Systems & Mod Registry
- **Local Saves (`src/game/save_codex.mjs`):** Uses `localStorage` keys `KIZUNA_PLAYABLE_SAVE_V2` (active profile), `KIZUNA_SAVE_SLOTS_V3` (multi-slot roster), and `KIZUNA_RECOVERY_SNAPSHOT_V2` (crash/reload recovery). Persists hero customization (`PLAYER_CUSTOMIZATION_BY_SEX`), 60-slot shared stash (`MAX_STASH_CAPACITY = 60`), run extraction quota (`MAX_EXTRACTION_PER_RUN = 3`), bestiary, and secret unlocks.
- **Cloud Saves (`src/game/cloud_save.mjs`, `firebase-blueprint.json`, `firestore.rules`):** Uses Firebase Web SDK `11.4.0` via CDN. Stores a single canonical document per user at `/users/{userId}/saves/primary` (`MAX_CLOUD_DOCUMENT_BYTES = 900_000`), migrating older saves via `migrateCloudPayloadToV3()`. `firestore.rules` enforces default-deny catch-all, verified-email owner-only `get`/`create`/`update` (`allow list: if false`), immutable `ownerId` and `createdAt`, server-verified `updatedAt == request.time`, strictly monotonic `saveRevision`, and schema validators (`isValidSettingsMap`, `isValidStatsMap`, `isValidSecretsMap`, `isValidActiveRun`, `isValidSavePayloadMap`, `isValidUserCloudSave`).
- **Persistent Stamp Cache (`PersistentStampStore` in `src/game/kpack_streamer.mjs`):** IndexedDB cache of pre-rasterized offscreen ASCII frames invalidated whenever `rec.hash !== expectedHash`.
- **Mod Registry (`src/game/mod_registry.mjs`):** IndexedDB (`kizuna_mod_registry_v1`, store `mods`, with `localStorage` fallback `kizuna_mod_registry_fallback_v1`). Re-validates `.kwad.json` SHA-256 digests on mount and load, maintains deterministic `loadOrder`, and atomically re-syncs all enabled mods into `boss_director`, `audio_engine`, `loot_economy`, and `terrain_arena_system` via `syncRuntimeHooks()`.

---

## 4. Core Engine & Subsystems

All 11 modules under `src/engine/` form **`Anvil2D v1.0.0`** (strictly zero imports from `src/game/`, `src/shared/`, or `src/forge/`):

1. **Clock, Budgets, Profiler & Replay (`src/engine/anvil2d_core.mjs`):**
   - `ANVIL_BUDGET_MS`: `16.67 ms` total (`sim: 3.0`, `render: 6.0`, `fx: 2.0`, `ui: 1.5`, `net: 0.5`, `headroom: 3.67`).
   - `createEngineClock`: Fixed `1/60 s` step, `maxSteps = 8`, `maxDt = 0.25 s`, `timeScale` clamped `0.1–8.0`, supports deterministic single-stepping.
   - `createFrameProfiler(windowSize = 120)`: `Float32Array` ring buffer computing rolling avg/p95/p99/max frame times without heap allocation.
   - `createSeededRngStreams(seed)`: Derives 6 isolated Mulberry32 streams (`drops`, `bossDraw`, `shop`, `combat`, `ai`, `fx`) via FNV-1a sub-seeding (`deriveSubSeed`), preventing cosmetic VFX RNG from perturbing combat or loot determinism.
   - `createReplayRecorder` / `createReplayPlayer`: Captures per-tick input frames for deterministic replay.
2. **Entity/Component World & Spatial Partitioning (`src/engine/anvil2d_core.mjs`):**
   - `createEntityWorld()`: Monotonic integer entity IDs, tag indexing, component storage.
   - `createSpatialHashGrid(cellSize = 96)`: Packs 2D cell coordinates into a single 24-bit integer key `((cx + 2048) << 12) | ((cy + 2048) & 0xfff)` to avoid string allocation during broad-phase spatial queries.
3. **Collision, Dual-Radius Hulls & Swept Hitboxes (`src/game/combat_core.mjs`, `src/game/attack_spatial_contract.mjs`, `src/game/combat_engine.mjs:139-266`):**
   - 6 `STANDARD_HULL_CLASSES` (`HERO`, `MOB_SMALL`, `MOB_STANDARD`, `ELITE`, `BOSS`, `BOSS_COLOSSAL`) separating inner `collisionRadius` (unit separation) from outer `boundRadius` (targeting) plus `turnRateRadPerSec`.
   - `resolveUnitSeparation`: Iterative pairwise push-out clamped inside arena bounds.
   - `pointTestCombatShape`: Evaluates 6 primitives (`circle`, `ellipse`, `obb`, `capsule`, `swept_multi_capsule`, `ring_arc`/`sector`) gated by a universal 2.5D vertical band overlap (`[weaponBottomZ, weaponTopZ] ∩ [targetZMin, targetZMax]`).
   - `sweptCircleHitsTarget` & `sweptProjectileHitsCircle`: Continuous segment-vs-circle tests preventing high-velocity tunneling.
   - `claimSweepHitMarker`: Prevents multi-frame swept swings from double-hitting the same target in a single swing.
   - `isWithinInstantFacingCone`: `23°` (`0.4014 rad`) instant-facing cone + `stepFacingTowardAngle` turn-rate limiter (locked once cast passes `lockFrame`).
4. **38° Orthographic Camera & Viewport Projection (`src/shared/projection_38deg.mjs`, `src/game/scale_projection_contract.mjs`):**
   - Single canonical pitch `BAKE_PITCH_DEG = 38`, `FLOOR_SQUASH = sin(38°) ≈ 0.6156614753`, `HEIGHT_SCALE = cos(38°) ≈ 0.7880107536`.
   - `WORLD_UNIT_PX = 64`, 6 `ELEVATION_Z_BANDS`, 6 `ENTITY_SCALE_PROFILES`, and `evaluateElevationContact` shared across 3D cameras, CPU rasterizer, Canvas2D telegraphs, and pointer unprojection (`maxErr < 1e-6`).
5. **Modifier Stack (`src/engine/modifier_stack.mjs`):**
   - Pre-allocated 256-slot SoA typed-array pool (`Int32Array`/`Float32Array`/`Uint32Array`) tracking `ownerId`, `defIdx`, `stacks`, `remainingFrames`, `intervalTimer`, and `stateMask`.
   - 10 bitmask `MOD_STATE_FLAGS` (`STUNNED`, `ROOTED`, `SILENCED`, `INVULNERABLE`, `PHASING`, `HASTED`, `ENRAGED`, `UNSTOPPABLE`, `DISARMED`, `CINEMATIC_LOCK`), where `UNSTOPPABLE` masks out `STUNNED | ROOTED`.
   - Supports 5 lifecycle callbacks (`onCreated`, `onRefresh`, `onIntervalThink`, `onTakeDamage`, `onDestroy`) and FNV-1a pool state hashing (`computeModifierPoolHash`).
6. **Tag-Driven Ability & Effect Tree (`src/engine/tag_effect_tree.mjs`, `src/engine/anvil2d_core.mjs`):**
   - 12-bit `ABILITY_TAGS` bitmask (`MELEE`, `PROJECTILE`, `AOE`, `FIRE`, `ICE`, `LIGHTNING`, `POISON`, `VOID`, `PHYSICAL`, `CHANNELED`, `SUMMON`, `SIGNATURE`).
   - 64-slot `createEffectRuntime` executing compositional effect nodes (`SET`, `CREATE_PERSISTENT`, `SEARCH_AREA`, `DAMAGE`, `APPLY_BEHAVIOR`) decoupled from presentation via a reusable `_cueScratch` object.
   - `createAbilityCaster`: 4-phase ability FSM (`idle → windup → commit → backswing → idle`).
7. **Hierarchical Transform Graph (`src/engine/transform_graph.mjs`):**
   - 256-node SoA parent-child hierarchy supporting 7 `TRANSFORM_SOCKET_KIND` values (`ROOT`, `GROUND_ANCHOR`, `TORSO`, `HAND_R`, `HAND_L`, `WEAPON_TIP`, `HEAD`), propagated iteratively with a pre-allocated ancestor stack (zero recursion, zero GC).
8. **Timeline Sequencer & ECA Trigger VM (`src/engine/timeline_sequencer.mjs`, `src/engine/eca_trigger_vm.mjs`, `src/game/trigger_engine.mjs`):**
   - `timeline_sequencer.mjs`: 6-state machine (`IDLE | PLAYING | PAUSED | HANDOFF | RECOVERY | COMPLETE`) with `linear`, `easeOutCubic`, `easeInOutCubic`, and `step` track samplers.
   - `eca_trigger_vm.mjs` & `trigger_engine.mjs`: Event-Condition-Action VM using pre-allocated typed arrays (`Int32Array`, `Float64Array`, `Uint8Array`) and reusable scratch contexts (`_zonePayloadScratch` / `runtime.context`) to evaluate `.kmap.json` triggers and region hazards at 0 bytes/frame.
9. **CPU ASCII Dynamic Light Solver (`src/engine/ascii_light_solver.mjs`):**
   - Flat `Float32Array`/`Uint8Array` `128×72` grid storing RGB irradiance, occluder occupancy, and surface normal `(nx, ny, nz)`.
   - `stampOccluderRect` / `stampOccluderEllipse` write beveled normals `(edgeX, edgeY, 0.72)`.
   - `submitLightSource` casts integer Bresenham shadow rays (`traceShadowRay`) and accumulates 3-harmonic flickering diffuse light across 9 `LIGHT_ARCHETYPES`.
10. **Procedural Web Audio Engine (`src/game/audio_engine.mjs`):**
    - Bus graph: `sfxGain → masterGain → DynamicsCompressorNode (threshold -12 dB, ratio 12:1, attack 3 ms, release 250 ms) → destination`; `bgmGain → duckGain → masterGain`; optional procedural `ConvolverNode` reverb send (0.45 s exponentially decaying impulse response).
    - Deterministic LCG-seeded noise buffers (`white`, `pink`, `metallic` ring-modulated at 1430 Hz × 2270 Hz).
    - Leak-safe voice tracking (`maxVoices = 24`, `priorityVoiceHeadroom = 6`, per-event throttles `AUDIO_EVENT_THROTTLES_MS`, `_reapExpiredVoices`, `playFree`).
    - 30 boss motifs (`BOSS_MOTIFS_30`), 7 terrain motifs (`TERRAIN_MOTIFS_7`), exclusive `BANANA_MOTIF_ID` for `pip`/`pop`, 48+ foley cues (`FOLEY_EVENT_CATALOG`), data-driven `playSynthPatch` (oscillator pitch sweep + `BiquadFilterNode` sweep + noise mix + delayed impact transient), and 240 ms step BGM sequencer (`startBgm`).
11. **Memory Pooling, Streaming Scheduler & Zero-GC Architecture (`src/engine/lean_primitives.mjs`, `src/engine/streaming_scheduler.mjs`, `src/game/kpack_streamer.mjs`):**
    - Pre-allocated fixed object pools in `combat_engine.mjs` (`projectiles`, `hitboxes`, `particles`, `floatTexts`) and SoA typed-array pools in `lean_primitives.mjs` (`createSoaProjectilePool(512)`, `createSoaParticlePool(512)`).
    - Module-level scratch structs (`_stepMotionScratch`, `_arena3dOptsScratch`, `_arenaProjLightsScratch`, `_arenaMobScratch`, `_arenaSlashScratch`, `_arenaLightOut`, `_weatherParticleScratch`) eliminate per-frame allocations in `renderArenaFrame` and `stepCombatFrame`.
    - `KpackStreamer` enforces split LRU caches (`frameCache`, `effectCache`, `stampCache`), `maxBitmaps = 128`, `maxBossPacks = 3`, `maxBitmapBytes = 48 MB`, hard `2.0 ms` raster queue budget (`MAX_GLYPHS_PER_CHECK`), and zero `getImageData()` GPU readbacks.

---

## 5. Art, Rendering & Shader Pipeline

### End-to-End Asset Flow
```text
[Procedural 3D Rigs (src/shared/kizuna_3d_skeletal_engine.mjs, boss_sources/)
   OR Uploaded .GLB/.glTF (src/shared/glb_ascii_loader.mjs)]
        │
        ├──► Offline / Forge Baker (src/shared/ascii_rasterizer_128.mjs)
        │      38° Ortho Camera -> 3×4 Supersampled Barycentric Z-Buffer (384×296)
        │      -> 11 Material Banks -> RLE1 Packed 128×74 .kpack.json (+ .br/.gz)
        │      -> KpackStreamer (LRU 48MB + IndexedDB PersistentStampStore)
        │      -> Canvas2D Ground-Anchored Sprite Blit (arena_renderer.mjs)
        │
        └──► Real-Time 3D WebGL2 Pipeline (src/shared/three_world_scenes.mjs)
               Three.js Scene + RoomEnvironment PMREM + Procedural 256×256 PBR Maps
               + 38° Ortho / Perspective Camera + 2048×2048 PCFSoftShadowMap
               -> Pass 1: WebGLRenderTarget (RGBA Color + DepthTexture)
               -> Pass 2: Fullscreen GLSL Micro-ASCII Post-Processor (webgl_ascii_shader.mjs)
                          (~1,152,000 micro-cells, NearestFilter 14-glyph strip atlas)
               -> Composited as Layer 1 & 2 beneath Canvas2D Gameplay/Telegraphs/HUD
```

### Custom GLSL Shaders (`src/shared/webgl_ascii_shader.mjs`)

#### 1. Micro-ASCII Post-Processing Shader (`ASCII_POST_VERTEX_SHADER` & `ASCII_POST_FRAGMENT_SHADER`)
- **Target Density:** `TARGET_MICRO_ASCII_CELLS = 1,152,000` cells/frame (computed dynamically by `computeMicroAsciiGrid` from viewport size & `dpr = min(devicePixelRatio, 2)`; capped for software WebGL via `detectSoftwareWebGl`).
- **Glyph Atlas (`createAsciiGlyphAtlas`):** Procedural `NearestFilter` horizontal strip (`8×12 px × 14`, scaled for HiDPI) containing `ASCII_ATLAS_GLYPHS = '  ·:;+=#▓|/\\-_'` (9 luminance ramp glyphs + 5 directional edge glyphs `| / \ - _`).
- **Vertex Shader Attributes / Varyings:** `position`, `uv` → `vUv`.
- **Fragment Shader Uniforms (18 total):**
  - `tDiffuse` (`sampler2D`): Pass 1 lit PBR color buffer.
  - `tDepth` (`sampler2D`): Pass 1 hardware `DepthTexture`.
  - `tAtlas` (`sampler2D`): 14-glyph monospace atlas strip.
  - `uResolution` (`vec2`): Output framebuffer pixel resolution.
  - `uGridSize` (`vec2`): `(cols, rows)` micro-ASCII cell grid dimensions.
  - `uCameraNear`, `uCameraFar` (`float`): Camera frustum planes for depth linearization.
  - `uIsOrtho` (`float`): `1.0` for 38° orthographic combat arenas, `0.0` for perspective title/portraits.
  - `uCellFill` (`float`): Colored under-fill blend factor behind glyphs.
  - `uEdgeStrength` (`float`): Weight of directional edge glyph substitution & silhouette ink.
  - `uContrast`, `uBrightness`, `uSaturation`, `uGamma` (`float`): Color grade controls.
  - `uFocalCenter` (`vec2`), `uFocalRadius` (`float`): Focal clarity zone (`focalSharpness`) preserving detail around hero/subject.
  - `uPassMode` (`float`): `0 = FINAL_ASCII`, `1 = LIT_3D_PBR` (bypass), `2 = NORMALS_AND_DEPTH` (via `depthDebugFrag`).
  - `uTime` (`float`): Elapsed time for subtle atmospheric micro-shimmer.
- **Fragment Algorithm:**
  1. Computes `cellId = floor(vUv * uGridSize)` and local sub-cell UV `cellUv = fract(vUv * uGridSize)`.
  2. Performs a **2×2 box color average** inside each cell to suppress sub-pixel aliasing.
  3. Samples 4-neighbor depths (linearized via ortho or perspective inverse formula) and luminances to compute a **slope-invariant depth Laplacian** (`abs(dL + dR - 2*dC) + abs(dU + dD - 2*dC)`) and **luminance gradient** `(gx, gy)`.
  4. Detects silhouette discontinuities (`isSilhouetteJump`) to darken perimeter edges (`silhouetteInk`), applies `greenDamp` balance correction, and selects directional edge glyphs `|`, `/`, `\`, `-`, `_` (indices `9..13`) when edge magnitude exceeds threshold, otherwise maps luminance to ramp indices `0..8`.
  5. Evaluates **2×2 supersampled glyph lookup** in `tAtlas` and composites glyph ink over the colored cell under-fill.

#### 2. Procedural Volumetric Fire Shader (`PROCEDURAL_FIRE_VERTEX_SHADER` & `PROCEDURAL_FIRE_FRAGMENT_SHADER`)
- **Uniforms (6):** `uTime` (`float`), `uColorCore` (`vec3`), `uColorMid` (`vec3`), `uColorOuter` (`vec3`), `uIntensity` (`float`), `uSeed` (`float`).
- **Algorithm:** Evaluates 4-octave scrolling FBM turbulence on displaced billboard UVs to drive wall-sconce braziers and obstacle fire plumes inside Pass 1 so flames natively rasterize through Pass 2.

### Lighting, Procedural PBR & GLB Ingestion
- **Three.js Lighting (`src/shared/three_world_scenes.mjs`):** Unified 3-light studio rig across Title Cathedral, Arenas, Portraits, and Item Previews:
  - `HemisphereLight(0x6e85ad, 0x242b3a, 1.15)`
  - Key `DirectionalLight(0xfff2d6, 2.8)` at 38° top-left with `PCFSoftShadowMap` (`2048×2048` shadow map, downscaled on software WebGL)
  - Rear rim `DirectionalLight(0x8fb2e3 / 0x88b4ef, 1.45–1.55)`
  - `RoomEnvironment` PMREM reflections (`applyUnifiedStudioEnvironment`).
- **Procedural Tileable PBR Maps (`createProceduralPbrMaps`, `src/shared/webgl_ascii_shader.mjs`):** Generates 6 tileable `256×256` FBM height fields converted via Sobel filter into tangent-space normal, roughness, and AO maps.
- **GLB Ingestion (`src/shared/glb_ascii_loader.mjs`):** Loads `.glb`/`.gltf` via `GLTFLoader`, derives Sobel normal/roughness RGBA maps (`deriveSobelNormalAndRoughnessRgba`), calibrates PBR material response (`calibrateGlbMaterial`), normalizes ground anchor so `Box3.min.y === 0` (`normalizeGlbGroupGroundAnchor`), and auto-binds 6 semantic sockets via bone-name regexes.
- **CPU `128×74` Rasterizer (`src/shared/ascii_rasterizer_128.mjs`):** Software-skins skeletal + morph-target meshes into a `384×296` (`3×4` supersampled) barycentric Z-buffer, evaluates 11 `BANK_LIST` material banks plus procedural surface patterns (`crystal_facets`, `filigree`, `blade_runes`), and packs down to `128×74` RLE ASCII.

### 15-Layer Canvas2D Composite Order (`renderArenaFrame`, `src/game/arena_renderer.mjs:1642-3195`)
1. **Layers 1 & 2 (`1685`):** Real-time 3D 38° Orthographic Three.js + GPU GLSL Micro-ASCII World (`renderArenaBiome3D`), or CPU scrolling biome floor fallback (`drawScrollingBiomeFloor`).
2. **Layer 3 (`1848`):** Fallback CPU ASCII dynamic lightmap (`128×72` `ascii_light_solver.mjs` composited via `globalCompositeOperation = 'lighter'`), pillar brazier fire cells, puddle glint reflections (`ascii_material_shaders.mjs`), biome weather particles (`sampleWeatherParticleCell`), One-Lens biome color grade, and boss entrance/defeat geometric cues.
3. **Layer 4 (`2154`) & 4.5 (`2158`):** Floor-plane elliptical telegraphs (`drawTelegraphShape` via `projectTelegraphTransform`) and persistent arena attack zones (`drawSandboxAttackZones`).
4. **Layer 5 (`2161`):** Secret floor objects (Signs, Feathers, Stones, Butcher's Seal) & Drop Skill pickups.
5. **Layer 6 (`2271`):** Ground loot drops with rarity beams/badges.
6. **Layer 7 (`2337`):** Ground-anchored floor shadows (`wy * FLOOR_SQUASH`) & boss/elite auras.
7. **Layers 8 & 9 (`2373`):** 2.5D Y-sorted actors (Hero rig + secondary motion capes/manes, Boss `.kpack` sprites with `liftY` & Phase 2 rims, Mobs).
8. **Layer 10 (`2722`):** Projectiles (6-beat dense ASCII matrices & canonical boss projectile sprites + 2.5D ground shadows).
9. **Layers 11 & 11b (`2998`, `3030`):** Ascending Souls (`70 px` minor / `130 px` Sovereign) and 6-phase `renderActiveRadialWavefronts` (`lightning | ice | fire | void | poison | physical`).
10. **Layers 12 & 13 (`3033`, `3055`):** 2.5D particles (dynamically culled under load via `effectCullLevel`) and floating combat text.
11. **Layers 14a–14d (`3076-3131`):** 1/4-res cached vignette stamp, LRU-cached low-HP pulse border, tactical corner minimap, and widescreen cutscene letterbox + live captions.
12. **Layer 15 (`3169`, Dev-Only `?dev=1` + `KeyH`):** Dual-radius hulls, `23°` facing cone, and live FNV-1a simulation state hash.

### Built-In Creation Tools (`src/forge/`, 18 Modules)
- `unified_studio_ui.mjs` & `unified_layered_forge.mjs`: Multi-mode authoring shell (`UNIFIED_FORGE_MODES`, 14 materials, 8 VFX phases, blade/guard/pommel builders, undo/redo history controller).
- `rigging_skinning.mjs` & `animation_timeline.mjs`: Bone hierarchy rigging, skin weight editor, keyframe timeline, and `SecondarySpringSolver` (parameter-reconciled with runtime via `reconcileSpringParamsWithForge`).
- `attack_dope_sheet.mjs`: 16-frame boss attack choreographer authoring hitboxes, projectiles, sockets, and timing curves into `recipe.customAttacks`.
- `sfx_particle_designer.mjs`: Interactive Web Audio synth patch designer (live audition via `KizunaAudioEngine.playSynthPatch`) + 5-mode ASCII particle emitter designer.
- `kmap_editor.mjs`: Visual `.kmap.json` obstacle, spawn, region, and ECA trigger authoring tool.
- `kwad_composer_ui.mjs`: Packages characters, items, maps, and biomes into SHA-256 signed `.kwad.json` archives.
- `glb_pbr_studio_panel.mjs`: Uploads `.glb` models, previews PBR maps, and inspects live `FINAL_ASCII / LIT_3D_PBR / NORMALS_AND_DEPTH` shader passes.
- `materials_vfx.mjs`, `asset_registry.mjs`, `history_intent_export.mjs` (`ForgeCommandHistory`, visual diff gates `verifyVisualDiffGate` / `verifyClipDistinctnessGate`, `runDeterministicExportPipeline`), `live_sync_bridge.mjs` (`BroadcastChannel`), `candidate_compare_ledger.mjs`, `candidate_preview_renderer.mjs`, `sandbox_calibration_overlay.mjs`, `sandbox_kpack_adapter.mjs`, `excel_sync_exporter.mjs`.

---

## 6. Game Mechanics, Systems & State Machines

### 1. Universal 22-State Animation Controller (`src/game/universal_animation_controller.mjs`)
- **States (`UNIVERSAL_ANIM_STATES`):** 16 combat/lifecycle states (`IDLE`, `WALK`, `RUN`, `DASH`, `WINDUP`, `ATTACK`, `CAST`, `CONTACT`, `HIT_REACT`, `KNOCKBACK`, `STUN`, `RECOVERY`, `DEFEAT`, `TRANSFORM`, `ENTRANCE`, `EXIT`) + 6 non-combat acting poses (`POSE_READY`, `POSE_KNEEL`, `POSE_TAUNT`, `POSE_CHANNEL`, `POSE_SUMMON`, `POSE_DESCEND`).
- **Transition Guard (`canTransitionAnimState`):** Validates every transition against `LEGAL_STATE_TRANSITIONS`; `DEFEAT` can interrupt any state.
- **13 Asymmetric Weapon Motion Curves (`WEAPON_CLASS_PHASE_CURVES`):** Distinct normalized phase windows (`coilEnd`, `snapEnd`, `holdEnd`, `cancelAt`, `releaseT`, `tipReachPx`, `arcSpanRad`, `lungePx`, `recoilPx`, `hitstopFrames`, `knockbackPx`) for `Sword`, `Dagger`, `Spear`, `Javelin`, `Hammer`, `Claw`, `Shield`, `Bow`, `Crossbow`, `Wand`, `Staff`, `Charm`, and `Fist`.
- **Impact Weight Trio (`resolveImpactWeightSpec`):** Fires visual + entity-local hitstop (`1–4+` frames) **only on contact (0 on whiff)** without pausing the global 60 Hz simulation clock or LAN ticks; scales `traumaAdd`, `sparkCount`, `knockbackPx` (0 on bosses), `flinchFrames`, and `stunFrames`.

### 2. Boss Director, AI Policies & Progression Invariants (`src/game/boss_director.mjs`)
- **Roster (`BOSS_CATALOG_28` + `SECRET_BOSS_CATALOG`):** 24 regular pool bosses + 2 finale twins (`pip`, `pop`) + 4 secret bosses (`porkking`, `hollowwarden`, `gatekeeper`, `storm`).
- **Run Schedule (`createRunSchedule`):** 31 main levels split into Rotation 1 (Waves 1–15), Rotation 2 (Waves 16–30), and Twin Finale (Wave 31: `pip` & `pop` sharing an alternating 210-frame `twinActiveTokenOwner` attack token plus anti-overlap corridor evaluation `evaluatePipPopAntiOverlapCorridor`). Enforces `BOSS_PROGRESSION_INVARIANTS.maxAppearancesPerBoss = 2` (verified across 300 seeded runs by `run300SeededRunProof`).
- **Attack Unlock Gate (`getAvailableBossAttacks`, lines 879–926):** Strictly keyed on `(mainLevel, ngPlusLevel)` — never `totalLevelsCompleted`:
  - NG (`ngPlusLevel === 0`, Levels 1–31): `A01–A06` unlocked (`A07` returns `LOCKED_NG_PLUS_ONLY`).
  - NG+ (`ngPlusLevel >= 1`): `A01–A07` unlocked (enables lethal `ohk` attacks gated by `globalOhkCooldownFrames = 240`).
- **Boss Combat FSM (`stepBossDirector`, lines 3597–4033):**
  - `idle` (executes movement policy `bruiser | kiter | orbiter | charger | turret`, decrements `aiCooldown` and `deckCooldowns`) → `casting` (`castTick < castLockTick` = `TRACKING` + `WINDUP`; `castLockTick <= castTick < castFireTick` = `LOCKED`; `castTick >= castFireTick` = `RELEASED` + `ATTACK/CAST` → `RECOVERY` → `idle`, resetting `aiCooldown = phase2 ? 28 : 44`).
  - **Phase 2 Enrage (`3635-3661`):** Triggers once at `en.hp <= en.maxHp * 0.5`: emits a 14-projectile ring, speeds movement by `×1.25`, shortens cast cadence by `×0.78`, reduces post-attack `aiCooldown` from 44 to 28 frames, and pushes a `phase2` arena transform event (lighting shift `#f43f5e`, ambient dim `0.78`, 36-frame camera beat).
- **Elite Quota & Secret Triggers:** Optional `useEliteQuota` mode requires slaying `getEliteQuotaForWave` elites (`1.65×` HP, `1.2×` radius) before spawning the wave boss. Secret collectibles spawn on deterministic waves (`SECRET_SIGNS` on waves 4/11/16/20/26; Feathers every 5th wave; Storm Stones on 10/18/25; Butcher's Seal on 6/12 or `mob_pig_elite` kill).

### 3. Telegraph-to-Hitbox Unity (`src/game/telegraph_truth.mjs`, `src/game/attack_spatial_contract.mjs`, `src/game/attack_trajectory_contract.mjs`)
- **Single-Source Derivation (`deriveTelegraphFromHitbox`):** Telegraphs read live `hb.shape` coordinates directly (`circle`, `ellipse`, `obb`, `capsule`, `swept_multi_capsule`, `ring_arc`/`sector`) and immediately return `null` upon entering `RECOVERY` (zero linger).
- **5 Hybrid Resolution Models (`ATTACK_RESOLUTION`):** `TARGETED_MELEE`, `SWEPT_MELEE`, `PROJECTILE`, `GROUND_AOE`, `PERSISTENT_FIELD`.
- **9 `TARGETING_POLICIES` & 7 `AOE_CAUSALITY` classes** govern trajectory locking and flight (`evaluateTrajectoryAtTick`: ballistic, descending, boomerang return, acceleration, sinusoidal loop, caster orbit, and 4-turn 90° Bungee Gum legs).
- **Player Forgiveness & Zero Player Telegraphs:** Enemy attacks test against `innerR = playerBaseRadius * 0.85` (`HITBOX_FORGIVENESS_SCALE = 0.85`; outer 15% passes harmlessly). Player attacks never render warning telegraphs (`isCommitted: true`).

### 4. Dual-Slot Drop Skills & Elemental Reactions (`src/game/contracts.mjs`, `src/game/player_projectiles_and_skills.mjs`, `src/game/combat_engine.mjs`)
- **8 Base Skills (`KIRBY_8_DROP_SKILLS`):** `FIRE`, `ICE`, `HOMING`, `PIERCE`, `TRI`, `SPLIT`, `RAPID`, `BOMB` — dropped exclusively by their 8 paired skill-bearing mob classes (`22%` base, `45%` elite).
- **36 Combinations (`KIRBY_COMBO_NAMES`, `resolveDropComboSpec`):** Two equip slots (`dropSkillSlotA`, `dropSkillSlotB`) with individual lock toggles (`dropSkillLockA/B`). Base unslotted orb reach is `300 px`; any equipped skill/combo extends reach to `475 px` (`DROP_SKILL_RADIUS_RULES`).
- **Elemental Aura Reactions (`applyElementalAuraAndReaction`, lines 1359–1414):** Non-physical hits imprint a 300-frame aura (`fire | ice | lightning | poison | void`). A subsequent distinct element consumes the aura and triggers an order-dependent reaction (`flash_melt`, `quench_vapor`, `arc_detonation`, `brittle_shatter`, `blight_ignition`, `frostbite_rot`, `volt_catalyze`, `rift_implosion`), applying bonus damage, optional chill (`chillFrames`), armor shred (`armorShredMult >= 1.25`), AoE chain splash (`55%` of bonus damage within `aoeRadius`), and vacuum pull (`pullPx`).

### 5. Loot, Stats, Inventory & Economy (`src/game/loot_economy.mjs`, `src/shared/kizuna_items_db_233.mjs`)
- **233-Item Catalog & 3 Canonical Slots (`CANONICAL_EQUIP_SLOTS`):** `neck` (Charms), `leftArm`, `rightArm` (Weapons/Shields; dual-wielding alternates main/offhand via `p._offhandTurn`).
- **Hard Stat Caps (`computeLoadoutStats`):** `critChancePct <= 75%`, `cdrPct <= 50%`, `deadlyChancePct <= 100%`, `armorMitigationPct <= 75%`, `multiShot = 1` (enforced; `BANNED_EQUIPMENT_AFFIX_KEYS = ['homing', 'multishot', 'splitshot', 'split']`).
- **59 Affixes, 13 Item Sets (3-piece Avatar Forms: `werewolf`, `sunfire`, `ice`, `tempest`, `swarm`, `void`), 30 Boss Signature Loot Tables (3 items each), Star Upgrades (`ITEM_STAR_MAX = 2`), Atomic Drag-and-Drop (`moveOrSwapInventoryItem`), Gem Vendor Restocks (`getGemVendorRestockCost`), and 60-Slot Stash.**

---

## 7. Complete Mathematical & Algorithmic Reference

### 1. 38° Orthographic Projection & Camera Transforms (`src/shared/projection_38deg.mjs`, `src/shared/three_world_scenes.mjs`, `src/game/combat_engine.mjs`)
- **Projection Constants:**
  - `PITCH_RAD = (38 * Math.PI) / 180` (`≈ 0.6632251158 rad`)
  - `FLOOR_SQUASH = Math.sin(PITCH_RAD)` (`≈ 0.6156614753`)
  - `HEIGHT_SCALE = Math.cos(PITCH_RAD)` (`≈ 0.7880107536`)
- **World-to-Screen (`worldToScreen(wx, wy, wz, camX, camY)`):**
  - `sx = wx - camX`
  - `sy = wy * FLOOR_SQUASH - wz * HEIGHT_SCALE - camY`
  - *Variables:* `(wx, wy)` world floor pixels, `wz` vertical elevation pixels, `(camX, camY)` camera top-left screen offset.
  - *Usage:* Actor, shadow, projectile, and particle projection.
- **Screen-to-Floor Inverse (`screenToFloor(sx, sy, camX, camY)`):**
  - `wx = sx + camX`
  - `wy = (sy + camY) / FLOOR_SQUASH`
  - *Usage:* Pointer unprojection for cursor aiming; round-trip error verified `< 1e-6`.
- **Three.js 38° Ortho Camera Alignment (`src/shared/three_world_scenes.mjs:3612-3622`):**
  - `halfW = (viewW * 0.5 * WORLD_SCALE) / cueZoom`, `halfH = (viewH * 0.5 * WORLD_SCALE) / cueZoom`
  - `targetX = (camX + viewW * 0.5) * WORLD_SCALE`
  - `targetZ = ((camY + viewH * 0.5) / FLOOR_SQUASH) * WORLD_SCALE`
  - `camera.position = (targetX, dist * FLOOR_SQUASH, targetZ + dist * HEIGHT_SCALE)` looking at `(targetX, 0, targetZ)` (`dist = 50`).
  - *Usage:* Keeps 3D WebGL terrain/actors pixel-locked to 2D Canvas telegraphs and hitboxes.
- **Smooth Damped Follow-Camera (`src/game/combat_engine.mjs:3226-3237`):**
  - `lookX = clamp((aimX - p.x) * 0.12, -54, 54)`
  - `lookY = clamp((aimY - p.y) * FLOOR_SQUASH * 0.12, -40, 40)`
  - `cam.x += (clamp(p.x + lookX - viewW * 0.5, 0, maxCamX) - cam.x) * 0.14`
  - `cam.y += (clamp(p.y * FLOOR_SQUASH + lookY - viewH * 0.5, 0, maxCamY) - cam.y) * 0.14`

### 2. PRNG, Hashing & Spatial Indexing (`src/engine/anvil2d_core.mjs`)
- **Mulberry32 (`createDeterministicStream`):**
  - `t = (state = (state + 0x6D2B79F5) >>> 0)`
  - `t = Math.imul(t ^ (t >>> 15), t | 1)`
  - `t ^= t + Math.imul(t ^ (t >>> 7), t | 61)`
  - `out = ((t ^ (t >>> 14)) >>> 0) / 4294967296`
  - *Usage:* All 6 isolated RNG streams (`drops | bossDraw | shop | combat | ai | fx`) and deterministic boss/loot rolls.
- **FNV-1a 32-bit Hash (`hashStringFnv1a`, `computeSimStateHash`, `computeModifierPoolHash`):**
  - `h = 0x811c9dc5`; for each byte/word `v`: `h = Math.imul(h ^ v, 0x01000193) >>> 0`
  - *Usage:* Sub-seed derivation, determinism verification, and LAN desync detection.
- **Spatial Hash Key (`createSpatialHashGrid`):**
  - `key = ((Math.floor(x / cellSize) + 2048) << 12) | ((Math.floor(y / cellSize) + 2048) & 0xfff)` (`cellSize = 96`).

### 3. Collision & 2.5D Contact Geometry (`src/game/combat_engine.mjs:139-266`)
- **Universal 2.5D Z-Band Overlap:**
  - `weaponBottomZ = elevationZ - strikeThicknessZ * 0.5`, `weaponTopZ = elevationZ + strikeThicknessZ * 0.5`
  - Contact requires `weaponBottomZ <= targetZMax && weaponTopZ >= targetZMin`.
- **Player Inner Hurtbox (`evaluateHitAndGraze`):**
  - `innerR = playerBaseRadius * 0.85` (`HITBOX_FORGIVENESS_SCALE = 0.85`).
- **Rotated Ellipse / OBB Local Transform:**
  - `lx = (px - cx) * cos(-θ) - (py - cy) * sin(-θ)`
  - `ly = (px - cx) * sin(-θ) + (py - cy) * cos(-θ)`
  - Ellipse: `(lx / (rx + r))² + (ly / (ry + r))² <= 1`
  - OBB: `|lx| <= halfW + r && |ly| <= halfH + r`
- **Capsule / Segment Closest-Point (`pointTestCombatShape`, `sweptProjectileHitsCircle`):**
  - `t = clamp(((px - ax)*(bx - ax) + (py - ay)*(by - ay)) / ((bx - ax)² + (by - ay)²), 0, 1)`
  - Hit iff `(px - (ax + (bx - ax)*t))² + (py - (ay + (by - ay)*t))² <= (radRaw + r)²`.
- **Sector / Ring-Arc Angular Tolerance:**
  - Hit iff `rInner - r <= dist <= rOuter + r` and `|wrapPi(atan2(dy, dx) - angCenter)| <= halfSpan + asin(min(1, r / max(1, dist)))`.

### 4. Combat Damage, Mitigation, Breakpoints & Scaling Formulas
- **Player Outgoing Hit Damage (`computePlayerHitDamage`, `src/game/combat_engine.mjs:1263-1283`):**
  - `roll = baseDmgMin + rng() * (baseDmgMax - baseDmgMin)`
  - `edmg = 1 + edmgPct / 100`, `eleMult = (element !== 'physical') ? (1 + eleDmgPct / 100) : 1`
  - `sigBonus = isSig ? (1 + sigDmgPct / 100) * (1 + sigStarMult) : 1`
  - `ngScale = !isSig ? Math.pow(1.3, ngPlus) : 1` (`calcNgAutoWeaponScale`, `src/game/contracts.mjs:366`)
  - `dmg = ((roll + flatDmg) * edmg + flatEle) * eleMult * sigBonus * ngScale * dmgMult`
  - Critical (`p = clamp(critChancePct / 100, 0, 0.75)`): `dmg *= 2.0 + max(0, critDmgPct - 100) / 100`
  - Deadly (`p = clamp(deadlyChancePct / 100, 0, 1.0)`): `dmg *= 2.0`
  - `final = max(1, round(dmg))`
- **Enemy Incoming Multipliers (`applyDamageToEnemy`, `src/game/combat_engine.mjs:1336-1346`):**
  - If `armorShredFrames > 0`: `actualDmg = round(actualDmg * armorShredMult)` (default `1.25`)
  - If `executePct > 0 && enemy.hp / enemy.maxHp <= 0.25`: `actualDmg = round(actualDmg * (1 + executePct / 100))`
  - Life leech: `heal = floor((actualDmg * leechPct) / 100)`
- **Player Incoming Damage Mitigation (`applyDamageToPlayer`, `src/game/combat_engine.mjs:1285-1305`):**
  - `armorMit = clamp(armorMitigationPct / 100, 0, 0.75)`
  - `finalDmg = max(1, round(rawDmg * (1 - armorMit) - flatDr))` → passed through `dispatchModifierTakeDamage` → deducted from `shieldHp` first, then `hp`; grants `36` invulnerability frames.
- **Elemental Aura Reaction Damage (`applyElementalAuraAndReaction`, `src/game/player_projectiles_and_skills.mjs:1390-1411`):**
  - `eleScale = 1 + max(0, eleDmgPct) / 100 + formBonus` (`formBonus = 0.25` when matching 3-piece Set Avatar Form)
  - `totalDamage = max(8, round(baseDamage * reaction.dmgMult * eleScale))`
  - `bonusDamage = max(6, round(baseDamage * (reaction.dmgMult - 1 + 0.35) * eleScale))`
  - Nearby splash (`dist <= aoeRadius`): `round(bonusDamage * 0.55)`.
- **Discrete IAS Attack Period (`calcD2BreakpointPeriodFrames`, `src/game/combat_engine.mjs:268-276`, `contracts.mjs:321-330`):**
  - `tierPct = max { b ∈ [0, 15, 30, 45, 60] | fireRatePct >= b }`
  - `periodFrames = max(7, round(baseFrames / max(0.25, 1 + max(-50, tierPct) / 100)))`
- **Dash & Drop Skill Cooldowns (`src/game/combat_engine.mjs:1611-1612, 2122`):**
  - `cdr = clamp(cdrPct / 100, 0, 0.5)`
  - `dashCd = max(DASH_MIN_FLOOR_FRAMES, round(180 * (1 - cdr)))`
  - `dropSkillCd = max(28, round(118 * cadenceMult * (1 - cdr)))`
- **Tagged Ability Stat Scaling (`computeTaggedAbilityStats`, `src/engine/tag_effect_tree.mjs`):**
  - `damage = baseDmg * (1 + incDmgPct * 0.01) * moreDmgMult`
  - `radius = baseR * Math.sqrt(Math.max(0.1, 1 + incAoePct * 0.01)) * moreAoeMult`
- **Star Multipliers (`src/game/contracts.mjs:334-342`):**
  - `starMult = min(1.5, 1 + 0.25 * clamp(stars, 0, 2))`
  - `sigStarMult = min(0.6, 0.5 * (1 + 0.25 * clamp(stars, 0, 2)))`
- **Wave & NG+ Difficulty Scaling (`src/game/boss_director.mjs:634-635, 696-697`):**
  - `ngMult = Math.pow(1.28, ngPlus)`
  - `waveScale = (1 + (waveNumber - 1) * 0.045) * ngMult`
- **Loot Drop Rarity Curves (`getLootDropRatesForWave`, `src/game/loot_economy.mjs:427-439`):**
  - `prog = clamp((clamp(wave, 1, 60) - 1) / 29, 0, 1)`, `mfMult = 1 + clamp(magicFindPct, 0, 200) / 100`
  - `mythicChance = min(isBoss ? 0.12 : 0.025, ((isBoss ? 0.005 : 0.001) + prog * (isBoss ? 0.025 : 0.005)) * mfMult)`
  - `setChance = min(isBoss ? 0.22 : 0.05, ((isBoss ? 0.02 : 0.004) + prog * (isBoss ? 0.055 : 0.012)) * mfMult)`
  - `uniqueChance = min(isBoss ? 0.35 : 0.10, ((isBoss ? 0.06 : 0.012) + prog * (isBoss ? 0.13 : 0.028)) * mfMult)`
  - `rareChance = isBoss ? max(0.25, 0.42 - prog * 0.04) : min(0.32, 0.18 + prog * 0.10)`
  - `magicChance = max(0, 1 - (mythicChance + setChance + uniqueChance + rareChance))`

### 5. Animation Easing, Radial Wavefronts, IK & Spring Physics
- **Weapon Motion Curves (`src/game/universal_animation_controller.mjs:232-247`):**
  - Coil: `easeInQuad(u) = u²`
  - Snap: `easeOutExpoish(u) = 1 - (1 - u)^3.2`
  - Recovery: `easeOutBackSoft(u) = 1 + (u - 1)² * (2.15 * (u - 1) + 1.15)` (`s = 1.15`)
- **Radial Wavefront Easings (`easeWavefrontRadius`, `src/game/radial_wavefront_grammar.mjs:147-158`):**
  - `snap_out`: `1 - (1 - t)^3.4`
  - `crystal_step`: `min(1, (1 - (1 - t)^2.2) * 0.94 + sin(3πt) * 0.03 * (1 - t) + 0.06t)`
  - `surge_out`: `1 - (1 - t)^2.6`
  - `implode_pop`: `t < 0.18 ? (t / 0.18) * 0.22 : 0.22 + (1 - (1 - (t - 0.18) / 0.82)^2.8) * 0.78`
  - `creep_out`: `t * (1.35 - 0.35t)`
  - `heavy_decel`: `1 - (1 - t)^2.9`
- **Secondary Motion Damped Spring (`stepSecondarySpring`, `src/game/universal_animation_controller.mjs:789-800`):**
  - `flutterX = sin(tick * flutterFreq + whipPhase) * flutterAmp`
  - `flutterY = cos(tick * flutterFreq * 0.7) * flutterAmp * 0.45`
  - `targetX = clamp(-rootVx * dragX + flutterX, -maxDisp, maxDisp)`
  - `velX = (velX + (targetX - dispX) * stiffness + attackImpulseX) * damping`
  - `dispX = clamp(dispX + velX, -maxDisp, maxDisp)` (identical structure for Y).
- **2-Bone Analytical IK & Procedural Gait (`src/shared/procedural_locomotion.mjs:264-395`):**
  - Cycle frequency: `cycleHz = (1.35 + speed * 1.15) * (0.88 / avgLegLen)`.
  - Swing vertical lift (`0 <= sT <= 1`): `liftY = sin(sT * π) * stepHeight * HEIGHT_SCALE * min(1.25, 0.35 + speed * 0.75)`.
  - Foot target Z projection: `footTarget.z = home.z + forwardZ * FLOOR_SQUASH`.
  - Law-of-Cosines 2-bone IK (`solveTwoBoneIK`) solves `upperAngle` and knee `bendAngle`.
  - Trailing tail/crest spring: `force = (targetAngle - springAngle) * 28.0 - springVel * (4.0 + tailDamping * 10.0)`, Euler-integrated with `safeDt`.

### 6. Lighting, ASCII Shading & Audio Synthesis Equations
- **CPU ASCII Light Solver (`src/engine/ascii_light_solver.mjs`):**
  - Radial falloff: `smoothstep(t) = t² * (3 - 2t)`
  - Surface diffuse: `diffuse = 0.28 + max(0, dot(N, L)) * 0.72` (beveled occluder normals `(edgeX, edgeY, 0.72)`)
  - Luminance (`sampleCellLight`): `lum = 0.299 * R + 0.587 * G + 0.114 * B`
- **Procedural Audio Synthesis (`src/game/audio_engine.mjs:377-436, 835-878`):**
  - Reverb impulse response (`len = floor(sr * 0.45)`): `ch[i] = (rand * 2 - 1) * (1 - i / len)^2.6`.
  - Deterministic LCG noise PRNG: `seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0`.
  - 3-pole Pink Noise filter: `b0 = 0.99765*b0 + 0.099046*w`, `b1 = 0.96300*b1 + 0.2965164*w`, `b2 = 0.57000*b2 + 1.0526913*w`, `out = clamp((b0 + b1 + b2 + 0.1848*w) * 0.22, -1, 1)`.
  - Metallic Noise buffer: `clamp(sin(2π * 1430 * t) * sin(2π * 2270 * t) * 0.55 + 0.45 * w, -1, 1)`.
  - Envelope & Pitch Ramp (`_scheduleTone`): `freq(t)` exponentially ramps from `max(40, freq)` to `max(40, endFreq)`; gain linearly attacks from `0.0001` to `gainVal` over `min(0.015, 0.25 * dur)`, then exponentially decays to `0.0001` at `startAt + dur`.
  - BGM Sequencer (`240 ms` step): bass at `notes[step % len] * p2Shift * 0.5`, arpeggio on Phase 2 or even steps at `notes[(step * 2 + 1) % len] * (phase2 ? 2 : 1)`.

---

## 8. Reusable Engine & Game-Building Skills (`SKILL.md` Extraction)

Each block below is a standalone, copy-pasteable `SKILL.md` distilled directly from proven subsystems in this codebase.

---

### Skill 1: Zero-GC Deterministic Hot-Loop & Pure Engine Architecture

```markdown
---
name: anvil2d-zero-gc-hot-loop
description: Build a deterministic 60 Hz fixed-timestep game loop with zero per-frame heap allocations, isolated Mulberry32 PRNG streams, SoA typed-array pools, and automated lean budget gates. Use when engineering performance-critical browser/Node games or simulations.
---

# Zero-GC Deterministic Hot-Loop Architecture

## Trigger Conditions
- Building a real-time 60 Hz browser or server-authoritative game loop in JavaScript/TypeScript.
- Preventing garbage-collection frame spikes, RNG desync between visuals and combat, or engine-to-game layer leakage.

## Core Architectural Rules & Contracts
1. **Strict Engine/Game Layer Boundary:** Pure engine modules (`src/engine/`) MUST have zero imports from game/content/editor layers and zero game-specific identifiers. Validate with a headless second-game smoke test.
2. **Isolated PRNG Streams:** Never share a single PRNG between gameplay and cosmetics. Derive isolated Mulberry32 streams (`drops`, `combat`, `ai`, `fx`, etc.) via FNV-1a sub-seeding so particle/audio rolls never alter simulation outcomes.
3. **Fixed-Timestep Clamping:** Step simulation at `fixedDt = 1/60`, clamp incoming frame `dt <= 0.05 s`, cap catch-up sub-steps (`maxSteps = 8`), and separate variable-rate input polling/rendering from fixed-step state mutation.
4. **Zero Hot-Loop Allocations:** Pre-allocate entity, projectile, particle, modifier, and transform pools (SoA typed arrays or fixed object pools) and module-level scratch structs before frame 1. Never allocate `{}` or `[]` inside `step*()` or `render*()`.
5. **Render & Budget Hygiene:** Forbid `ctx.filter`, `ctx.shadowBlur`, and `ctx.getImageData()` in hot Canvas2D paths. Enforce hard frame budgets (`<= 2.0 ms/frame` for background rasterization) and never filter out `>= 250 ms` frame spikes from profiling telemetry.

## Step-by-Step Implementation Blueprint
1. **Core Timing & Determinism (`src/engine/core.mjs`):**
   - Implement `createDeterministicStream(seed)` (Mulberry32) and `hashStringFnv1a(str)` for stream derivation and FNV-1a state hashing.
   - Implement `createEngineClock(fixedDt = 1/60, maxSteps = 8)` and `createFrameProfiler(120)` backed by a `Float32Array` ring buffer.
   - Implement `createSpatialHashGrid(cellSize = 96)` with integer cell keys `((cx + 2048) << 12) | ((cy + 2048) & 0xfff)`.
2. **SoA Pools & Scratch Buffers (`src/engine/pools.mjs`):**
   - Allocate fixed-capacity `Float32Array`/`Int32Array`/`Uint8Array` pools for projectiles, particles, modifiers (with bitmask `stateMask`), and hierarchical transforms (iterative ancestor stack).
   - Provide reusable module-level scratch objects (`_outScratch`, `_optsScratch`) passed into hot math and rendering helpers.
3. **Wire the Main Loop:**
   - Measure `frameDeltaMs`, update honest worst-frame telemetry, and compute dynamic effect cull level (`0 | 1 | 2`).
   - Poll inputs into a fixed input buffer.
   - Call `clock.advance(Math.min(0.05, frameDeltaMs / 1000), fixedStep)`.
   - Submit render commands, then drain background streaming/raster queues only when elapsed frame time `< 11 ms` (capped at `<= 2.0 ms`).
4. **Automated Budget Gate (`scripts/check_budgets.mjs`):**
   - Assert zero engine layer leaks, zero forbidden Canvas2D stalls, `0` net hot-loop heap growth over 60 simulated ticks, monomorphic object shapes, and flat-ID table round-trip integrity.

## Anti-Patterns & Pitfalls Solved
- **Using `Math.random()` inside combat or VFX:** Breaks replay determinism and causes visual toggles to change combat rolls.
- **String keys (`"${cx},${cy}"`) in spatial hashes:** Triggers thousands of short-lived string allocations per second and GC pauses.
- **Global `hitstop` pausing the simulation clock:** Desyncs multiplayer timers and projectile lifecycles; freeze only the impacted entity's visual/local tick counter (`entityHitstopFrames`) instead.
- **Filtering out `>= 250 ms` frame spikes from telemetry:** Masks shader compilation and synchronous sprite rasterization hitches.
```

---

### Skill 2: Unified 38° 2.5D Projection & Single-Source Telegraph-to-Hitbox Unity

```markdown
---
name: unified-38deg-projection-and-telegraph-unity
description: Enforce a single canonical orthographic pitch (38°) across 3D cameras, 2D sprites, pointer unprojection, and floor telegraphs, while deriving every floor warning directly from live 2.5D collision volumes. Use for top-down 2.5D action games with telegraphed attacks.
---

# Unified 38° 2.5D Projection & Telegraph-to-Hitbox Unity

## Trigger Conditions
- Combining 3D WebGL geometry or pre-baked 3D sprites with a 2D top-down collision plane and ground telegraphs.
- Eliminating visual/hitbox drift, double-squashed ellipses, lingering post-recovery warnings, or altitude mismatch bugs.

## Core Architectural Rules & Contracts
1. **Single Projection Source of Truth (`projection_38deg.mjs`):** Every camera, rasterizer, shadow, telegraph, and pointer unprojector MUST import `PITCH_RAD = 38°`, `FLOOR_SQUASH = sin(38°)`, and `HEIGHT_SCALE = cos(38°)` from one module.
2. **Exact Invertibility:** `screenToFloor(worldToScreen(wx, wy, 0))` MUST round-trip with error `< 1e-6`.
3. **Never Double-Squash Hitboxes:** Store all collision primitives (`circle`, `ellipse`, `obb`, `capsule`, `swept_multi_capsule`, `ring_arc`/`sector`) in true isotropic world `(wx, wy)` floor coordinates. Apply `FLOOR_SQUASH` ONLY at render time when projecting onto screen space.
4. **2.5D Elevation Band Gate:** Every attack volume carries `(elevationZ, strikeThicknessZ)` and every actor carries `(zMin, zMax)` derived from body proportions. Contact requires both 2D `(wx, wy)` overlap AND vertical band intersection `[elevationZ - thickness/2, elevationZ + thickness/2] ∩ [zMin, zMax]`.
5. **Single-Source Telegraph Derivation & Zero Linger:** Telegraphs MUST read geometry directly from the live hitbox struct (`deriveTelegraphFromHitbox`) and return `null` immediately upon entering `RECOVERY`.

## Step-by-Step Implementation Blueprint
1. **Create `projection_38deg.mjs`:**
   - Export `worldToScreen(wx, wy, wz, camX, camY)` → `{ sx: wx - camX, sy: wy * FLOOR_SQUASH - wz * HEIGHT_SCALE - camY }`.
   - Export `screenToFloor(sx, sy, camX, camY)` → `{ wx: sx + camX, wy: (sy + camY) / FLOOR_SQUASH }`.
2. **Align 3D Orthographic Camera to 2D Canvas:**
   - Position camera at `(targetX, dist * FLOOR_SQUASH, targetZ + dist * HEIGHT_SCALE)` looking at `(targetX, 0, targetZ)`, where `targetZ = ((camY + viewH * 0.5) / FLOOR_SQUASH) * WORLD_SCALE`.
3. **Bake Dual Sockets Into Sprites:**
   - Export each actor socket with `{ worldPos: [x,y,z], muzzleOffset: [dx,dy], floorOffset: [dx,dy] }` so projectile origins and ground-projected telegraphs stay locked at all 8 facings.
4. **Unify Collision & Telegraph Primitives:**
   - Implement `pointTestCombatShape` with continuous swept segment tests (`sweptProjectileHitsCircle`) and an inner player hurtbox grace scale (`0.85`).
   - Drive floor telegraph rendering directly from active hitbox objects; clear/deactivate hitboxes at the exact frame `RECOVERY` starts.
5. **Write an Automated Unity Test (`scripts/verify_projection_unity.mjs`):**
   - Assert `bakePitchDeg === 38` on all packs, `|ndc| <= 0.92` (zero clipping), dual-socket presence, and `< 1e-6` round-trip projection error.

## Anti-Patterns & Pitfalls Solved
- **Pre-squashing collision radii (`ry = r * 0.64`) in gameplay code:** Causes double-squashing when the renderer also multiplies by `FLOOR_SQUASH`.
- **Hard-coding separate telegraph coordinates from hitbox coordinates:** Guarantees desync when bosses lunge, clamp against arena walls, or scale with difficulty.
- **Allowing telegraphs to fade out during recovery frames:** Misleads players into wasting dashes after danger has ended.
```

---

### Skill 3: WebGL2 1.15M-Cell Micro-ASCII Shader & Time-Sliced RLE Sprite Streaming

```markdown
---
name: webgl2-micro-ascii-shader-and-rle-streaming
description: Render 3D PBR scenes through a 2-pass WebGL2 GLSL micro-ASCII post-processor (1.15M+ cells/frame with depth-Laplacian edge glyphs) paired with an LRU-bounded, IndexedDB-cached, 2 ms/frame time-sliced RLE ASCII sprite streamer. Use for stylized GPU ASCII 3D/2.5D renderers.
---

# WebGL2 Micro-ASCII Shader & Time-Sliced RLE Streaming

## Trigger Conditions
- Building a real-time 3D PBR-to-ASCII renderer that preserves crisp architectural depth, silhouettes, and lighting at 60 FPS.
- Streaming large multi-directional pre-baked ASCII sprite packs without main-thread frame hitches or GPU readback stalls.

## Core Architectural Rules & Contracts
1. **Two-Pass GPU Post-Process:** Render the lit 3D scene (with `RoomEnvironment` PMREM, directional key + rim + hemisphere lighting, and `PCFSoftShadowMap`) into an offscreen `WebGLRenderTarget` with an attached `DepthTexture`, then run a fullscreen fragment shader sampling a `NearestFilter` monospace glyph strip atlas.
2. **Slope-Invariant Silhouette Detection:** Use a 4-neighbor depth Laplacian (`|dL + dR - 2dC| + |dU + dD - 2dC|`) plus luminance gradient orientation to switch edge cells onto directional glyphs (`| / \ - _`) and darken silhouette perimeters without false edges on sloped floors.
3. **Software WebGL Graceful Degradation:** Detect software renderers (`SwiftShader`) and automatically cap cell grid density and shadow map resolution to preserve interactive frame rates.
4. **Split LRU & Bounded Byte Cache:** Partition sprite caches into `frameCache`, `effectCache`, and `stampCache`, enforce both entry-count and byte caps (e.g., `maxBitmaps = 128`, `maxBitmapBytes = 48 MB`), and zero canvas dimensions (`canvas.width = canvas.height = 0`) on eviction to release backing stores immediately.
5. **Hard 2.0 ms Time-Sliced Raster Queue:** Never synchronously rasterize an entire sprite pack on wave load. Prewarm in waiting rooms, cap synchronous in-frame rasters (`<= 1` / `<= 1.5 ms`), and drain background queues in glyph-bounded slices (`<= 2.0 ms/flush`) backed by an IndexedDB hash-validated stamp cache.

## Step-by-Step Implementation Blueprint
1. **Build the Procedural Glyph Atlas:** Render 14 glyphs (9 luminance ramp + 5 directional edges) onto a HiDPI strip canvas and upload as a `THREE.CanvasTexture` with `NearestFilter` and `generateMipmaps = false`.
2. **Write the Pass 2 Fragment Shader:**
   - Compute `cellId = floor(vUv * uGridSize)` and `cellUv = fract(vUv * uGridSize)`.
   - Average a 2×2 color box inside each cell; compute 4-neighbor linearized depth Laplacian and luminance gradient.
   - Blend colored cell under-fills with 2×2 supersampled atlas glyph lookups; expose a `uPassMode` uniform (`FINAL_ASCII | LIT_3D_PBR | NORMALS_AND_DEPTH`) for live visual debugging.
3. **Implement `KpackStreamer`:**
   - Store baked frames as row-indexed RLE spans (`"col:palIdx:glyphRun"`), pre-compressed on disk as `.br` / `.gz` sidecars served with ETag/304.
   - Persist rasterized stamps in IndexedDB (`PersistentStampStore`) keyed by `(packKey, clipKey, hash)` and invalidate on hash mismatch.
   - Gate `flushRasterQueue()` in the main loop so it only executes when frame work finished in `< 11 ms`.

## Anti-Patterns & Pitfalls Solved
- **Calling `ctx.getImageData()` on Canvas2D during combat:** Triggers synchronous GPU pipeline flushes and 20–80 ms stalls.
- **Using raw depth differences (`|dL - dC|`) for edge detection:** Turns flat angled 38° floors into noisy edge lines; a 2nd-derivative Laplacian cancels linear slope gradients.
- **Unbounded offscreen canvas caches:** Exhausts browser GPU memory on long sessions; always track `w * h * 4` bytes and zero evicted canvases.
```

---

### Skill 4: Modular Asset Packing, ECA Scripting & SHA-256 Mod Registry Pipeline

```markdown
---
name: modular-kpack-kmap-kwad-mod-pipeline
description: Design lossless creator recipes (.krecipe.json), zero-alloc Event-Condition-Action arena maps (.kmap.json), SHA-256 signed mod bundles (.kwad.json), live cross-tab BroadcastChannel hot-reloading, and clean-room standalone builds. Use when building moddable games with embedded creation studios.
---

# Modular Asset Packing, ECA Scripting & Mod Registry Pipeline

## Trigger Conditions
- Shipping an in-browser creator suite alongside a playable game with instant hot-reload and player-mountable mod bundles.
- Stripping authoring studios cleanly out of standalone player distributions.

## Core Architectural Rules & Contracts
1. **Lossless Recipe + Provenance Schema (`.krecipe.json`):** Every authored character/item stores raw modular inputs, material overrides, custom attack dope sheets, custom SFX patches, GLB attachments, and an immutable `provenanceLog` of edit events. Round-tripping through `normalizeRecipe(JSON.parse(JSON.stringify(r)))` MUST lose zero fields.
2. **Zero-Alloc ECA Map Runtime (`.kmap.json`):** Allocate typed-array trigger state (`runCounts`, `timerAccum`, `firedOneShot`, `prevPlayerInRegion`, `hazardActive`) once at map load so `stepTriggers()` executes every 60 Hz frame with zero heap allocations.
3. **Canonical SHA-256 Mod Integrity (`.kwad.json`):** Bundle characters, items, maps, and biome presets into a single archive whose `integrity.payloadSha256` is computed over deterministic `canonicalStringify(payload)`. Reject tampered or malformed bundles before mounting.
4. **Atomic Disk Writes & Dual-Mode Distribution:** Server studio write routes MUST write to a `.tmp` sibling and call `fs.promises.rename()`, gated by loopback or timing-safe token auth (`crypto.timingSafeEqual`). Production/standalone builds MUST exclude all studio HTML/modules and return HTTP `403` on studio routes.

## Step-by-Step Implementation Blueprint
1. **Schema & Validator Layer (`src/shared/`):**
   - Implement `normalizeRecipe`, `normalizeKmap` (validating arena bounds, regions, spawns, and trigger enums), and `createKwadModBundle` / `validateKwadModBundle` (with Web Crypto / Node `crypto` SHA-256).
2. **Runtime Mod Registry (`src/game/mod_registry.mjs`):**
   - Persist mounted `.kwad.json` mods in IndexedDB (with `localStorage` fallback), maintain deterministic `loadOrder`, and expose `syncRuntimeHooks()` to atomically clear and re-register custom bosses, SFX patches, BGM motifs, mod items, and biome presets.
3. **Live Cross-Tab Sync (`src/forge/live_sync_bridge.mjs`):**
   - Use `BroadcastChannel` to push draft/promoted revisions from the Forge tab directly into the running Game tab without page reload.
4. **Clean-Room Release Script (`scripts/build_release.mjs`):**
   - Verify SHA-256 protected baseline locks, copy only runtime directories, strip studio paths, inject `window.__STANDALONE__ = true`, boot an ephemeral production server, and assert `200` on `/play` and `403` on `/forge` & `/sandbox`.

## Anti-Patterns & Pitfalls Solved
- **Non-deterministic `JSON.stringify` hashing:** Object key ordering differences invalidate SHA-256 mod signatures across runtimes; always sort keys via `canonicalStringify`.
- **Directly overwriting JSON files in `POST` handlers:** Mid-write crashes corrupt creator work; always write `.tmp` then atomically `rename`.
- **Shipping dev/editor code and write APIs in player builds:** Creates security exposure and bloats runtime bundles; enforce automated clean-room exclusion checks.
```

---

### Skill 5: Asymmetric Combat Animation FSM, Secondary Motion & Boss Director

```markdown
---
name: asymmetric-combat-fsm-and-boss-director
description: Implement a 22-state animation FSM with asymmetric 4-phase weapon curves, contact-only entity hitstop, damped secondary-motion springs, deterministic boss progression schedules, and multi-policy boss AI state machines. Use for responsive action-RPG combat.
---

# Asymmetric Combat Animation FSM & Boss Director

## Trigger Conditions
- Building crisp, tactile melee/ranged combat with distinct weapon feel, dash-cancelable recovery windows, and readable multi-phase boss encounters.

## Core Architectural Rules & Contracts
1. **Data vs. Playback Separation:** Keep immutable clip definitions (`ANIMATION_CLIP_DATA_REGISTRY`) and legal transition matrices (`LEGAL_STATE_TRANSITIONS`) separate from per-entity playback cursors (`frame`, `duration`, `currentState`).
2. **Asymmetric 4-Phase Weapon Curves:** Every weapon class defines normalized durations (`coilEnd`, `snapEnd`, `holdEnd`, `cancelAt`, `releaseT`) evaluated through nonlinear easings (`easeInQuad` coil → `easeOutExpoish` snap → weight hold → `easeOutBackSoft` elastic guard recovery).
3. **Impact Weight Trio (Zero Hitstop on Whiff):** Apply micro-hitstop (`1–4` frames), directional sparks, camera trauma, and knockback ONLY on confirmed hit (`didHit === true`), and freeze only the struck/striking entity so the global 60 Hz clock never stalls.
4. **Purely Visual Secondary Motion:** Drive capes, manes, wings, chains, and tails from root velocity and attack-release impulses using a clamped damped spring (`vel = (vel + (target - disp) * k + impulse) * damping`) that NEVER mutates hurtboxes.
5. **Progression-Locked Boss Director:** Gate boss attack pools strictly on `(mainLevel, ngPlusLevel)` (never total/secret clears), enforce per-boss appearance caps (`maxAppearancesPerBoss`), lock boss facing once windup crosses `lockFrame`, and coordinate twin bosses via an alternating attack token + anti-overlap safe corridor check.

## Step-by-Step Implementation Blueprint
1. **Animation Controller (`universal_animation_controller.mjs`):**
   - Define legal state transitions (allowing `DEFEAT` to interrupt any state) and per-weapon phase curves.
   - Implement `evaluateWeaponPhaseMotion(weaponType, t, outScratch)` writing into a caller-supplied scratch struct.
   - Implement `computeWeaponTipReleaseOrigin` so ranged projectiles spawn at the rendered muzzle/bowstring/staff tip rather than entity center.
2. **Boss Director (`boss_director.mjs`):**
   - Build a seeded run scheduler (`createRunSchedule`) enforcing rotation tiers and max-appearance invariants; prove invariants across 300+ seeds in CI.
   - Implement movement policies (`bruiser`, `kiter`, `orbiter`, `charger`, `turret`), `stepFacingTowardAngle` with windup facing lock, and a Phase 2 enrage transition at `hp <= 0.5 * maxHp` (speed/cadence multiplier + ring burst + arena lighting shift).
   - Provide a generic `executeCustomRecipeAttack` path so user-forged bosses run on the exact same FSM as built-in bosses.

## Anti-Patterns & Pitfalls Solved
- **Linear attack animations:** Linearly interpolating swing angles feels weightless; short explosive snaps framed by coil anticipation and follow-through hold create impact readability.
- **Tracking the player through the entire attack frame:** Makes dodging unfair; always split casts into `TRACKING (< lockFrame) → LOCKED → RELEASED → RECOVERY`.
- **Unrestricted simultaneous twin-boss OHKs:** Creates undodgeable overlaps; use an alternating active token plus global OHK cooldown (`globalOhkCooldownFrames`).
```

---

### Skill 6: Authoritative Co-op LAN/REST Networking & Hardened Cloud Persistence

```markdown
---
name: authoritative-coop-lan-and-hardened-persistence
description: Build server-authoritative WebSocket LAN rooms (60 Hz sim / 30 Hz delta snapshots / interest culling), anti-tamper REST+SSE co-op progression sessions, and owner-only monotonic-revision Firestore cloud saves. Use when adding multiplayer or cloud persistence to browser games.
---

# Authoritative Co-op Networking & Hardened Cloud Persistence

## Trigger Conditions
- Adding low-latency co-op multiplayer (LAN WebSocket or REST+SSE progression sync) without trusting client progression flags.
- Persisting player saves to Firebase Firestore with strict schema validation, size ceilings, and rollback/tamper resistance.

## Core Architectural Rules & Contracts
1. **Server Owns Progression & RNG Authority:** The server generates the run seed, boss schedule, attack unlock eligibility, and selected boss attack (`activationTick = clientTick + 6`). Reject forbidden client flags (`unlockA07`, `bypassProgression`, `isAdmin`, `role`, etc.) with HTTP `403`.
2. **Bandwidth-Bounded LAN Streaming:** Simulate at `60 Hz`, broadcast delta-compressed snapshots at `30 Hz` with periodic full keyframes (every `60` snapshots), cull entities outside an interest radius (`900 px`), cap WebSocket payload (`32 KB`), limit pending snapshots (`max 3`), and support a `30 s` reconnect grace window.
3. **In-Memory Session Tokens:** Store co-op session Bearer tokens strictly in memory (never `localStorage`) and transmit only via `Authorization: Bearer` headers.
4. **Default-Deny Monotonic Cloud Saves:** Firestore rules MUST default-deny all unspecified paths, forbid collection `list`, require verified-email ownership (`request.auth.uid == userId`), enforce immutable `ownerId`/`createdAt`, require `updatedAt == request.time`, require strictly increasing `saveRevision`, and cap payload size (`<= 900 KB`) with versioned migration (`migrateCloudPayloadToV3`).

## Step-by-Step Implementation Blueprint
1. **WebSocket LAN Hub (`lan_multiplayer_server.mjs`):**
   - Attach `WebSocketServer({ noServer: true, maxPayload: 32768 })` on `/ws/lan`.
   - Cap active rooms (`32`) and players per room (`4`); run fixed 60 Hz ticks and emit `computeDeltaSnapshot(prev, next)` at 30 Hz with full keyframes every 60 ticks.
2. **Co-op Progression Manager (`coop_session_manager.mjs`):**
   - Expose `/api/coop/sessions` (`create`, `join`, `get`, `encounter`, `attack`, `ngplus`, and SSE `/events` with 20 s keepalive pings).
   - Prune idle sessions after 30 minutes (`idleTtlMs`) and bound total concurrent sessions (`64`).
3. **Cloud Save + Security Rules (`cloud_save.mjs`, `firestore.rules`):**
   - Store one document per user at `/users/{userId}/saves/primary`.
   - Write modular rule helpers (`isValidSettingsMap`, `isValidStatsMap`, `isValidSecretsMap`, `isValidActiveRun`, `isValidSavePayloadMap`) validating every key, type, and range, and cover allow/deny cases in `firestore.rules.test.ts` with `@firebase/rules-unit-testing`.

## Anti-Patterns & Pitfalls Solved
- **Sending full world JSON every tick over WebSocket:** Saturates bandwidth and causes jitter; 30 Hz delta snapshots with interest-radius culling and periodic keyframes cut payload size dramatically.
- **Allowing clients to request arbitrary boss attacks or write unvalidated JSON blobs to Firestore:** Enables trivial progression bypasses and storage abuse; validate both server-side and in security rules.
- **Losing player progress on tab crash:** Pair cloud saves with a local `KIZUNA_RECOVERY_SNAPSHOT_V2` snapshot flushed on lifecycle events.
```
