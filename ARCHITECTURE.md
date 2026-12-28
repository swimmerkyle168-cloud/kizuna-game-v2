# KIZUNA / Anvil2D — Eight-Domain Engine Architecture

> **Scope:** Authoritative architectural specification of the KIZUNA / Anvil2D runtime, rendering pipeline, combat math, creator tooling, networking, and verification gates.  
> **Runtime Target:** ESM JavaScript (`"type": "module"`), Express + WebSocket server (`server.js`), Three.js `^0.187.0` WebGL2 + Canvas 2D fallback, Web Audio API, and optional Firebase Firestore persistence.

---

## Architectural Layering & Module Boundaries

KIZUNA enforces a strict four-tier dependency hierarchy. Lower layers never import upward, and `src/engine/` is verified by automated boundary gates to contain zero game-specific identifiers or imports.

```
+-----------------------------------------------------------------------------------+
|  HTML Entry Surfaces                                                              |
|  - index.html                   (Landing hub)                                     |
|  - KIZUNA.html                  (Playable runtime client)                         |
|  - KIZUNA_CREATOR_SANDBOX.html  (Unified 17-tab creator & cold-test review suite) |
|  - KIZUNA_CHARACTER_FORGE.html  (Modular 3D-to-ASCII skeletal & GLB/PBR forge)     |
|  - KIZUNA_COLD_REVIEW.html      (Wave 1 calibration cold-review surface)          |
+-----------------------------------------+-----------------------------------------+
                                          |
          +-------------------------------+-------------------------------+
          v                                                               v
+-----------------------------+                             +-----------------------------+
|  src/forge/ (18 modules)    | <-- BroadcastChannel /      |  server.js + src/server/    |
|  Studio UI, Timeline, KMap  |     /api/forge/* / .kwad    |  Express + /ws/lan WS Hub   |
|  Live Sync, Excel Export    | --------------------------> |  GLB/PBR Store, SSE Co-op   |
+-------------+---------------+                             +-------------+---------------+
              |                                                           |
              v                                                           v
+-----------------------------------------------------------------------------------+
|  src/game/ (49 modules + ui_theme.css)                                            |
|  Combat, 30-Boss Director, 233-Item Economy, Arena Renderer, Triggers, Audio,     |
|  LAN/Co-op Netcode, Save Codex, Cloud Save, Cinematics & Dacerd Story             |
+-----------------------------------------+-----------------------------------------+
                                          |
                                          v
+-----------------------------------------------------------------------------------+
|  src/shared/ (22 modules)                                                         |
|  WebGL2 GLSL ASCII Shader, 3D World Scenes, 38° Projection Contract, KMap Schema, |
|  3D Skeletal Engine, Procedural Locomotion IK, GLB/PBR Loader, KWAD Bundler       |
+-----------------------------------------+-----------------------------------------+
                                          |
                                          v
+-----------------------------------------------------------------------------------+
|  src/engine/ (11 modules — 100% Pure, Zero Game/Shared/Forge Imports)             |
|  Anvil2D Core Loop, Contracts, SoA Pools, Modifiers, Tag/Effect Tree,             |
|  ASCII Light Solver, ECA Trigger VM, Streaming Scheduler, Timeline, TransformGraph|
+-----------------------------------------------------------------------------------+
```

### Verified Boundary & Budget Telemetry
Measured via `scripts/check_lean_budgets.mjs`, `scripts/verify_38deg_projection_unity.mjs`, and `npm run test:all`:

| Metric | Measured Value | Budget / Gate | Source |
|---|---:|---:|---|
| Runtime Code Size (`src/engine` + `src/shared` + `src/game`) | `2.402 MB` | `<= 32.0 MB` (`256 Mbit`) | `scripts/check_lean_budgets.mjs` |
| Total Source Size | `10.943 MB` | `<= 48.0 MB` | `scripts/check_lean_budgets.mjs` |
| Pure Engine Core (`src/engine/`) | `114.6 KB` | Isolated pure core | `scripts/check_lean_budgets.mjs` |
| Engine Layer Leaks (`engine -> game/shared/forge`) | `0` | `0` | `scripts/check_lean_budgets.mjs` |
| Workspace Footprint | `1013.33 MB` (`2,268` files) | `<= 1200 MB` | `scripts/check_lean_budgets.mjs` |
| Cooked Boss Attacks / Master Items | `210` / `233` | Exact catalog parity | `scripts/check_lean_budgets.mjs` |
| Bake Manifest Size | `102.8 KB` | `<= 512 KB` | `scripts/check_lean_budgets.mjs` |
| 38° Projection Unity Audit | `9 / 9 passed` (`maxErr = 0.000e+0`) | Exact `0` error | `scripts/verify_38deg_projection_unity.mjs` |
| Automated Test Suite (`tests/*.test.mjs`) | `343 / 343 passed` | Zero failures | `npm run test:all` |

---

## Domain 1: Core Loop, ECS & Memory Management

**Primary Modules:** `src/engine/index.mjs`, `src/engine/anvil2d_core.mjs`, `src/engine/anvil2d_contracts.mjs`, `src/engine/lean_primitives.mjs`, `src/engine/streaming_scheduler.mjs`, `src/engine/transform_graph.mjs`

### 1.1 Deterministic Fixed-Timestep Loop & Frame Budget
`createEngineClock` (`src/engine/anvil2d_core.mjs`) drives a deterministic `60 Hz` (`1 / 60` s) fixed-step simulation loop:
- **Clamping & Spiral-of-Death Guard:** Incoming frame deltas are clamped to `0.25 s`, scaled by `timeScale` (clamped `[0.1, 8.0]`), and capped at `maxStepsPerTick = 8` fixed sub-steps per animation tick.
- **Step Inspection:** Supports `paused`, `requestSingleStep()`, and interpolated `alpha` emission for visual smoothing.
- **16.67 ms Frame Budget (`ANVIL_BUDGET_MS`):**
  - `simMs`: `3.0 ms`
  - `renderMs`: `6.0 ms`
  - `fxMs`: `2.0 ms`
  - `uiMs`: `1.5 ms`
  - `networkMs`: `0.5 ms`
  - `headroomMs`: `3.67 ms`
- **Ring-Buffer Profiler:** `createFrameProfiler` records per-frame timings into preallocated `Float32Array` ring buffers (`[16..600]` sample window) with zero per-frame heap allocations.

### 1.2 Hybrid ECS & SoA Typed-Array Memory Architecture
Anvil2D separates flexible low-frequency entity composition from hot-loop simulation pools:
- **Lightweight AoS Entity World (`createEntityWorld`):** Stores `{ id, tag, alive, components }` in a `Map` with priority-sorted systems (`order`) for modular world queries and lifecycle dispatch.
- **Zero-Allocation Hot-Loop SoA Pools (`src/engine/lean_primitives.mjs`):**
  - **`createSoaProjectilePool(capacity)`:** Parallel typed arrays (`active`, `x`, `y`, `vx`, `vy`, `radius`, `life`, `maxLife`, `damage`, `owner`, `kindId`) indexed via a fast ring cursor.
  - **`createSoaParticlePool(capacity)`:** Ring-buffered SoA typed arrays that overwrite the oldest active slot on saturation, guaranteeing constant memory usage during dense VFX bursts.
  - **`createObjectPool` (`anvil2d_core.mjs`):** Preallocated resettable object pool for non-typed-array scratch structures.
  - **`cookFlatIdTable`:** Compiles static catalogs into `byIndex`, `idToIndex`, and `Float64Array` `numericCols` with `roundTripCheck()` validation.
  - **`createMonomorphicShapeVerifier`:** Guards V8 hidden-class shape stability to prevent polymorphic inline-cache deoptimization cliffs (verified in `scripts/check_lean_budgets.mjs`: `monomorphicProjShapeOk: true`).

### 1.3 Spatial Partitioning, Streaming & Transform Graph
- **Spatial Hash Grid (`createSpatialHashGrid`):** Uses `96 px` default cells and 12-bit shifted integer keys `((cx + 2048) << 12) | ((cy + 2048) & 0xfff)` paired with a reusable `seenScratch` `Set` for O(1) neighbor queries without per-query array allocations.
- **3-Lane Streaming Scheduler (`src/engine/streaming_scheduler.mjs`):** `HIGH: 0`, `NORMAL: 1`, `LOW: 2` priority lanes capped at `DEFAULT_MAX_FRAME_BUDGET_MS = 2.0`, featuring key deduplication, `cancelStreamTag`, error isolation, and a preallocated `_stepStatsScratch` summary.
- **Transform Graph (`src/engine/transform_graph.mjs`):** Flat typed-array hierarchy (`parent`, `kind` from `ROOT..CUSTOM`, local and world `x/y/z/yaw/sx/sy/sz`) propagating parent-to-child transforms iteratively via preallocated `visited` and `stack` arrays. *(Exported via `src/engine/index.mjs` and verified by `tests/transform_graph_and_pbr.test.mjs`; not yet directly imported by `src/game/` combat loops.)*
- **Asset & Pack Contracts (`src/engine/anvil2d_contracts.mjs`):** Enforces `PROJECTILE_6_BEATS` (`origin, formation, material, travel, contact, result`), `WEAPON_7_POINTS` (`grip, tip, edgeDirection, swingPivot, bladeLeads, commitFrame, ewMirrorCheck`), `createAttackFrameContract`, `createDefinitionRegistry`, `createPackBudgetTracker` (LRU cap default `3`), and `ANVIL2D_16_SYSTEMS_MAP`.

---

## Domain 2: 3D / 2.5D Rendering, Shaders & Lighting Pipeline

**Primary Modules:** `src/shared/projection_38deg.mjs`, `src/shared/webgl_ascii_shader.mjs`, `src/shared/three_world_scenes.mjs`, `src/shared/ascii_material_shaders.mjs`, `src/shared/kizuna_3d_skeletal_engine.mjs`, `src/shared/procedural_locomotion.mjs`, `src/shared/glb_ascii_loader.mjs`, `src/engine/ascii_light_solver.mjs`, `src/game/lighting_shadow_engine.mjs`, `src/game/arena_renderer.mjs`, `src/game/title_citadel_scene.mjs`, `src/game/terrain_arena_system.mjs`, `src/game/hd_ascii_vfx_engine.mjs`

### 2.1 Unified 38° Projection Standard
Every 3D camera, 2.5D combat sprite, and ground telegraph adheres to one projection invariant in `src/shared/projection_38deg.mjs`:

```
BAKE_PITCH_DEG = 38°
FLOOR_SQUASH   = sin(38°) ≈ 0.615661475
HEIGHT_SCALE   = cos(38°) ≈ 0.788010754

Screen Projection from World (wx, wy, wz):
  sx = wx
  sy = wy * FLOOR_SQUASH - wz * HEIGHT_SCALE
```

- `projectTelegraphTransform` scales ground telegraphs along local Y by `FLOOR_SQUASH` prior to rotation so ellipses, sectors, and OBBs match the orthographic 38° floor tilt exactly (`verify_38deg_projection_unity.mjs`: `maxErr = 0.000e+0`).

### 2.2 Three.js 3D World & GPU GLSL Post-Process ASCII Pipeline
`src/shared/webgl_ascii_shader.mjs` and `src/shared/three_world_scenes.mjs` implement the shared Three.js (`r187`) world-to-ASCII rendering pipeline (`WORLD_SCALE = 0.02`):

```
[Three.js 3D Scene: Cathedral / Arena Biomes / Rigs / .GLB Overrides]
   |-- Lighting: THREE.ACESFilmicToneMapping (exposure 1.15)
   |-- Shadows:  THREE.PCFShadowMap (512px SW WebGL / 1024px HW WebGL)
   |-- Materials: Cached 256x256 Procedural PBR DataTextures (6 kinds)
   v
[Offscreen Color + Depth RenderTargets]
   v
[WebGL2 GLSL Post-Process Fragment Shader]
   |-- 1. 3x3 Sobel luminance gradient + 4-neighbor slope-invariant depth Laplacian
   |-- 2. Green-channel damping (eliminates rainbow normal-vector artifacts)
   |-- 3. Obsidian shadow floor (#030408) preserving midtone dark-slate glyphs
   |-- 4. 14-Glyph NearestFilter Atlas:
   |        Luminance ramp: '  ·:;+=#▓'
   |        Edge strokes:   '|/\-_'
   v
[Selectable Inspection Pass Modes (`SHADER_PASS_MODES`)]
   - FINAL_ASCII        (Default full GLSL ASCII composite)
   - LIT_3D_PBR         (Direct lit 3D geometry + procedural PBR textures)
   - NORMALS_AND_DEPTH  (Diagnostic normal & depth pass)
```

- **Software WebGL Safeguard:** `detectSoftwareWebGl` / `isWebGlSupported` scales shadow maps down (`512` SW vs `1024` HW) and maintains clean Canvas 2D fallback parity (`ctx.shadowBlur = 0`, `ctx.filter = 0`) enforced by `verify_38deg_projection_unity.mjs`.
- **Procedural PBR & VFX Shaders:** `createProceduralPbrMaps` synthesizes cached tileable `256x256` height/roughness/AO `DataTexture`s with Sobel-derived normal maps; `createProceduralFireMaterial` runs 4-octave fBM GLSL turbulence.
- **2.5D Material Shaders (`src/shared/ascii_material_shaders.mjs`):** Scrubs alphanumeric character noise from stone plates (`STONE_STIPPLE_RAMP = ' ·:;+=#▓'`), drives 60 Hz 2D wind fields across foliage/cloaks (`sampleWindField2D`), computes specular blade highlights (`BLADE_FINISH_PROFILES`), and stamps 1-cell dark actor contours against bright VFX.

### 2.3 Dynamic 2D/ASCII Lighting & Shadow Solvers
KIZUNA combines a pure SoA solver in `src/engine/` with a game-level light/probe registry in `src/game/`:
- **Engine Solver (`src/engine/ascii_light_solver.mjs`):** Maintains flat `Float32Array` RGB buffers (`lightR/G/B`), surface normal buffers (`normalX/Y/Z`), and a `Uint8Array occluderMask`. `stampOccluderRect` / `stampOccluderEllipse` write bevel normals; `traceShadowRay` executes integer Bresenham occlusion; `submitLightSource` applies 60 Hz multi-harmonic flicker across 9 `LIGHT_ARCHETYPES` separating `corePalette` from desaturated `bounceLight`.
- **Game Light Registry (`src/game/lighting_shadow_engine.mjs`):** Defines 6 `LIGHT_TYPES`, 3 `LIGHT_MOBILITY` states (`STATIC`, `STATIONARY`, `MOVABLE`), 5 `SHADOW_POLICIES`, and 6 `MATERIAL_RESPONSE_PROFILES`. `bakeLightProbeGrid` + `sampleLightProbe` provide O(1) bilinear GI lookups; `compute1DRadialVisibilityPolygon` casts 32 slab ray-AABB rays; `drawLightPool2D` renders 8 flat-alpha concentric bands with zero `shadowBlur` or canvas gradients.
- **Cell Grid Renderer (`src/engine/lean_primitives.mjs`):** `createCellGridRenderer` diffs `Uint16Array` `glyphCode`/`fgIdx`/`bgIdx` against `prev*` buffers using `dirtyMask`/`dirtyRow` and horizontal run batching.

### 2.4 Skeletal 3D Rigs, Procedural IK & Drop-In `.GLB` Pipeline
- **128×74 Skeletal Rasterizer (`src/shared/kizuna_3d_skeletal_engine.mjs`):** Enforces canonical right-handed XYZ coordinates (`+Y` up, `+Z` forward, `autoFitOrtho38Camera`), anatomical joint constraints (`applyAnatomicalPose`), `createTaperedLimbGeo`/`createUpwardLatheGeo`/`createCurvedPanelGeo`, and 8-direction (`DIRS_8_SPEC`) packing (`packAscii128`).
- **Procedural Gait & 2-Bone IK (`src/shared/procedural_locomotion.mjs`):** Exposes `solveTwoBoneIK`, `createProceduralRigState`, `stepProceduralCreatureGait`, and `applyProceduralGaitToThreeRig` across 6 `PART_ROLES` (`leg, wing, tail, head, weapon, crest`).
- **Drop-In `.GLB` & PBR Loader (`src/shared/glb_ascii_loader.mjs`):** Auto-normalizes `min.y === 0` (`GROUND_ANCHOR`), derives Sobel normal/roughness buffers (`deriveSobelNormalAndRoughnessRgba`), clamps material response (`metalness <= 0.45`, `roughness >= 0.28`), auto-binds sockets (`head, chest, back_prop, weapon_R, weapon_L, pelvis`), and wires live preview overrides in `src/shared/three_world_scenes.mjs`.

---

## Domain 3: Physics, Collision, Hitboxes & Spatial Contracts

**Primary Modules:** `src/game/combat_core.mjs`, `src/game/combat_engine.mjs`, `src/game/attack_spatial_contract.mjs`, `src/game/attack_trajectory_contract.mjs`, `src/game/scale_projection_contract.mjs`, `src/game/terrain_arena_system.mjs`, `src/game/telegraph_truth.mjs`

### 3.1 Hull Separation & Continuous Anti-Tunneling Collision
- **Hull Classes (`STANDARD_HULL_CLASSES` in `combat_core.mjs`):** Separates physical `collisionRadius` (push/separation) from visual `boundRadius` and `turnRateRadPerSec` across 6 unit classes. `resolveUnitSeparation` resolves actor-actor overlap; `resolveCircleObstacleCollisions` / `projectileHitsObstacle` (`terrain_arena_system.mjs`) enforce destructible/solid biome obstacle collision.
- **Continuous Swept Collision:** Fast dashes and high-velocity projectiles use `sweptCircleHitsTarget` (continuous segment-circle intersection) and `claimSweepHitMarker` (per-swing hit deduplication) to prevent frame-skip tunneling.
- **2.5D Z-Band Strike Gating (`combat_engine.mjs`):** `pointTestCombatShape` tests horizontal shapes (`circle`, `ellipse`, `obb`, `capsule`, `swept_multi_capsule`, `ring_arc`/`sector`) gated by vertical strike bands (`elevationZ ± strikeThicknessZ * 0.5` intersecting `[targetZMin, targetZMax]`).

### 3.2 Pure Hurtboxes, Turning Laws & Spatial Parity
- **Zero-Graze Layering (`COMBAT_COLLISION_LAYERS` in `attack_spatial_contract.mjs`):** Uses 4 collision layers with a strict `0.85` inner hurtbox ratio and zero graze zones (`elite_quota_and_graze_scrub.test.mjs`).
- **Turn-Rate & Instant Cone (`combat_core.mjs`):** `stepFacingTowardAngle` enforces finite angular turn rates (`INSTANT_FACING_CONE_DEG = 23`, i.e., `±11.5°`), and `canCancelBackswing` enables responsive post-commit animation canceling.
- **Dash Projectile Disjoint (`disjointHomingProjectilesOnDash`):** Mimics Dota 2 blink/dash disjointing to break incoming homing locks cleanly during evasive dashes.
- **1:1 `(wx, wy, wz)` Attack Spatial Contract (`attack_spatial_contract.mjs`):** Governs 13 `ATTACK_CLASSES`, 10 `ATTACK_TIMELINE_STAGES`, 9 `ATTACK_EVENT_STAGES`, 5 `ATTACK_RESOLUTION` modes (`TARGETED_MELEE, SWEPT_MELEE, PROJECTILE, GROUND_AOE, PERSISTENT_FIELD`), 7 ratio-based `BODY_TARGET_SOCKETS`, and 9 `ENTITY_ARCHETYPE_PROPORTIONS`. Ground telegraphs carry explicit `TELEGRAPH_SEMANTICS` (`AVOID`, `SOAK`, `SAFE`) rendered directly from authoritative hitbox math.

---

## Domain 4: Gameplay Framework: Modifiers, Ability/Tag Algebra & AI

**Primary Modules:** `src/engine/modifier_stack.mjs`, `src/engine/tag_effect_tree.mjs`, `src/engine/anvil2d_core.mjs` (`AbilityCaster`), `src/game/combat_engine.mjs`, `src/game/boss_director.mjs`, `src/game/boss_attack_catalog.mjs`, `src/game/loot_economy.mjs`, `src/shared/kizuna_items_db_233.mjs`

### 4.1 Zero-Alloc Modifier Stack (`src/engine/modifier_stack.mjs`)
Modeled after Source 2 / Dota 2's modifier system using a preallocated pool (`createModifierPool(256)`):
- **SoA State Layout:** 17 parallel typed arrays (`active`, `ownerId`, `defIndex`, `stateMask`, `priority`, `stacks`, `maxStacks`, `remainingFrames`, `durationFrames`, `intervalFrames`, `thinkAccum`, `magnitudePct`, `damageMult`, `speedMult`, `tagMask`, `sourceId`, `appliedSeq`).
- **State Bitmask (`MOD_STATE_FLAGS`):** `STUNNED`, `INVULNERABLE`, `PHASING`, `ROOTED`, `SILENCED`, `HASTED`, `ENRAGED`, `DISARMED`, `CINEMATIC_LOCK`, and `UNSTOPPABLE` (automatically masks off `STUNNED | ROOTED`).
- **Lifecycle Hooks (`MOD_HOOKS`):** `onCreated`, `onRefresh`, `onIntervalThink`, `onTakeDamage`, `onDestroy`, reading/writing via zero-alloc `_dmgScratch` and `_statsScratch` buffers and hashed deterministically via `computeModifierPoolHash` (FNV-1a).

### 4.2 Tag Algebra, Ability State Machine & Effect Trees
- **Caster State Machine (`anvil2d_core.mjs`):** `createAbilityCaster` -> `beginAbilityCast` -> `stepAbilityCaster` transitions strictly through `idle -> windup -> commit -> backswing` with `interruptAbilityCast` support.
- **Additive vs Multiplicative Damage Algebra (`tag_effect_tree.mjs`):** `ABILITY_TAGS` defines 12 orthogonal tags (`MELEE`..`DOT`). `computeTaggedAbilityStats` accumulates additive `% Increased` (`incDamagePct`) separately from multiplicative `% More` (`moreDamagePct`) and scales AoE radius via `Math.sqrt(1 + incAoePct * 0.01) * moreAoeMult` inside `_abilityStatsScratch`.
- **Declarative Effect Trees (`EFFECT_NODE_TYPES`):** `SET`, `CREATE_PERSISTENT`, `SEARCH_AREA`, `DAMAGE`, `APPLY_BEHAVIOR` execute inside a 64-slot typed-array `createEffectRuntime(64)` pool, emitting decoupled visual/audio events via `onActorCue(_cueScratch)`.
- **Hitstop:** `triggerEntityHitstop` (`combat_engine.mjs`) freezes affected entity animation/sim independently (`<= 12` frames) for tactile impact readability without halting unrelated actors.

### 4.3 30-Boss Escalation Director & 233-Item Economy
- **Boss Director (`src/game/boss_director.mjs`):** Orchestrates `CITADEL_31_WAVES` across 28 cataloged bosses (`BOSS_CATALOG_28`) plus 2 secret bosses (`SECRET_BOSS_CATALOG`: `gatekeeper`, `storm`), distinguishing `REGULAR_24_BOSS_IDS` and 4 `SECRET_BOSS_IDS` (`porkking`, `hollowwarden`, `gatekeeper`, `storm`). Enforces `BOSS_PROGRESSION_INVARIANTS`: 15 Rotation-1 encounters + 15 Rotation-2 encounters, max 2 appearances per boss, double-boss finale at Wave 31 (`pip` + `pop`), and `A07LockedBeforeNGPlus: true` (7th pinnacle attack unlocked only in NG+).
- **Master 233-Item Economy (`src/game/loot_economy.mjs` & `src/shared/kizuna_items_db_233.mjs`):** Combines `BASE_TYPES_TABLE`, `AFFIX_POOL_59`, `HARD_CAPS`, `FRAME_BREAKPOINTS_60FPS`, `CANONICAL_EQUIP_SLOTS` (`neck`, `leftArm`, `rightArm`), `BOSS_SIGNATURE_LOOT_TABLES`, and 6 `SETS_DEFINITION` transforming the hero into distinct forms (`sunfire`, `ice`, `swarm`, `tempest`, `void`, `werewolf`), under a strict zero-homing/multishot/splitshot player projectile policy.

---

## Domain 5: World, Scripting, Cutscenes & State Persistence

**Primary Modules:** `src/engine/eca_trigger_vm.mjs`, `src/engine/timeline_sequencer.mjs`, `src/game/trigger_engine.mjs`, `src/shared/kmap_schema.mjs`, `src/game/cinematics_tutorial.mjs`, `src/game/dacerd_story.mjs`, `src/game/save_codex.mjs`, `src/game/cloud_save.mjs`, `firestore.rules`

### 5.1 ECA Trigger VM & `.kmap` Authoring
- **Pure Trigger VM (`src/engine/eca_trigger_vm.mjs`):** Evaluates 7 `ECA_EVENTS`, 5 `ECA_CONDITIONS`, and 8 `ECA_ACTIONS` against a serializable blackboard (`storyFlags`, `counters`, `firedRunIds`). `stepEcaZones` uses `_zonePayloadScratch` for zero-allocation spatial zone checks.
- **Game Integration & Schema (`src/game/trigger_engine.mjs`, `src/shared/kmap_schema.mjs`):** Compiles `.kmap` room/biome layouts (`arena`, `biome`, `triggers`, `obstacles`, `lights`) and executes `stepKmapTriggers` inside `combat_engine.mjs`.

### 5.2 Timeline Sequencer, Cutscenes & Narrative
- **Generic Engine Sequencer (`src/engine/timeline_sequencer.mjs`):** State machine (`IDLE -> PLAYING -> PAUSED -> HANDOFF -> RECOVERY -> COMPLETE`) driving numeric and discrete track samplers with 4 `TIMELINE_EASINGS` (`linear`, `easeOutCubic`, `easeInOutCubic`, `step`), frame markers, and `skipTimelineToHandoff`.
- **Cinematics & Tutorial Director (`src/game/cinematics_tutorial.mjs`):** Manages `OPENING_SHOT_LIST` (`OPENING_TOTAL_FRAMES = 840`), `FROST_ENTRANCE_FRAMES = 126`, `SCENE_BLOCK_SLOTS`, `MILESTONE_BOSS_CUES`, `TUTORIAL_STEPS`, and `renderDirectedCinematicFrame`, using `createTriggerLedger` so one-shot story cues never replay erratically.
- **Story Progression (`src/game/dacerd_story.mjs`):** Coordinates Dacerd narrative beats, dialogue gates, and lore progression across the Citadel climb.

### 5.3 Local Save Codex & Cloud Sync Persistence
- **Local Save & Codex (`src/game/save_codex.mjs`):** Persists run state, shared stash (`extractItemsToStash` / `withdrawStashItem`), Bestiary, Item Grail (233 items), Avatar Set Forms, Mob Bestiary, Drop Combos, Elemental Reactions, `ACHIEVEMENTS_CATALOG`, and compressed export/import (`exportSaveRle` / `importSaveRle` backed by `RLE1:` encoding in `lean_primitives.mjs`).
- **Firebase Cloud Save (`src/game/cloud_save.mjs` + `firestore.rules` + `/api/firebase-config`):** Syncs authenticated user saves, shared codex progression, and stash records to Cloud Firestore under strict owner-only read/write security rules validated via `@firebase/rules-unit-testing`.

---

## Domain 6: Audio & Procedural Synthesis

**Primary Module:** `src/game/audio_engine.mjs`

- **Pure Procedural Web Audio Graph (`KizunaAudioEngine`):** Zero external `.mp3`/`.wav` runtime dependency; synthesizes all music and combat foley on the fly:
  ```
  [Procedural BGM Oscillators] --> [bgmGain] --> [duckGain] --+
                                                              |--> [masterGain] --> [compressorNode (-12 dB, 12:1)] --> [AudioDestination]
  [Procedural SFX & Noise]   --> [sfxGain] ------------------+         |
                                                                       +--> [Optional ConvolverNode Reverb]
  ```
- **Voice Budget & Ducking:** Caps active WebAudio voices at `24` normal voices plus `6` reserved headroom voices for `AUDIO_PRIORITY_EVENTS`, pairing per-event millisecond cooldowns (`AUDIO_EVENT_THROTTLES_MS`) with automatic BGM ducking during high-impact boss cues.
- **Deterministic Synthesis & Catalogs:** Pre-generates deterministic PRNG noise buffers (`white`, `pink`, `metallic`), maps `51` `FOLEY_EVENT_CATALOG` actions (with accessibility `AUDIO_EVENT_CAPTIONS`), provides `3` customizable synthesizer patches (`DEFAULT_CUSTOM_SFX_PATCHES`), and composes adaptive musical motifs across `BOSS_MOTIFS_21`, `BOSS_MOTIFS_30`, `TERRAIN_MOTIFS_7`, and `BANANA_MOTIF_ID`.

---

## Domain 7: Networking, Determinism & Replay

**Primary Modules:** `src/engine/anvil2d_core.mjs`, `src/engine/lean_primitives.mjs`, `src/game/coop_session_manager.mjs`, `src/game/lan_multiplayer_server.mjs`, `src/game/lan_multiplayer_client.mjs`, `server.js`

### 7.1 Determinism & Replay Verification
- **Sub-Seeded PRNG (`createSeededRngStreams` in `anvil2d_core.mjs`):** Splits a run seed via FNV-1a (`hashStringFnv1a`) into independent Mulberry32 streams (`drops`, `bossDraw`, `shop`, `combat`, `ai`, `fx`) so UI/VFX randomness never perturbs loot or combat outcomes (`src/game/curated_seeds.mjs`).
- **Frame Input Replay (`createReplayRecorder` / `createReplayPlayer`):** Captures inputs and periodic FNV-1a `computeSimStateHash` state checksums (`ANVIL2D_REPLAY_V1`) in `combat_core.mjs` for deterministic desync detection and cold-review playback.

### 7.2 HTTP+SSE Co-op & WebSocket LAN Architecture
KIZUNA runs two complementary multiplayer transports hosted by `server.js`:

| Transport | Modules | Tick / Sync Model | Bandwidth & Security Features |
|---|---|---|---|
| **HTTP + SSE Co-op PvE** | `coop_session_manager.mjs`, `/api/coop/sessions/*` | Authoritative boss attack & RNG seed schedule pushed over SSE (`/events`) | Max `64` concurrent sessions, `4` players/session, `30 min` TTL, Bearer player tokens, anti-tamper rejection |
| **WebSocket LAN Co-op** | `lan_multiplayer_server.mjs`, `lan_multiplayer_client.mjs`, `/ws/lan` | `KIZUNA_LAN_WS_V1`: `60 Hz` server sim, `30 Hz` state snapshots | `computeDeltaSnapshot` / `applyDeltaSnapshot` (`110 B -> 89 B` verified), full keyframe every `60` snaps, `900 px` interest radius, max `3` queued snapshots, `30 s` reconnect grace, SHA-256 pack manifest handshake, client `> 8 px` prediction reconciliation + `0.45` remote lerp |

---

## Domain 8: Creator Tooling, Asset Pipeline & Build Telemetry

**Primary Modules:** `src/forge/*` (18 modules), `src/shared/kwad_bundler.mjs`, `src/game/kpack_streamer.mjs`, `src/server/glb_asset_store.mjs`, `server.js`, `scripts/check_lean_budgets.mjs`, `scripts/verify_38deg_projection_unity.mjs`

### 8.1 Unified 17-Module Creator Studio & Live Sync
`src/forge/unified_studio_ui.mjs` mounts a 17-tab authoring and calibration studio inside `KIZUNA_CREATOR_SANDBOX.html` (`compare`, `audit`, `lighting_scale`, `inspector`, `scene`, `boss`, `character`, `item`, `parts`, `kitbash`, `sculpt`, `material`, `timeline`, `vfx`, `collision`, `terrain`, `export`), backed by:
- **Cold-Test Compare & Calibration:** `candidate_compare_ledger.mjs` (`BEFORE | CANDIDATE | SPLIT` preview modes & verdict ledger), `candidate_preview_renderer.mjs`, `sandbox_calibration_overlay.mjs`.
- **Authoring Suites:** `kmap_editor.mjs` (`.kmap` dungeon/trigger authoring), `attack_dope_sheet.mjs` & `animation_timeline.mjs` (10-stage animation timing), `rigging_skinning.mjs`, `materials_vfx.mjs`, `sfx_particle_designer.mjs`, `unified_layered_forge.mjs`, `glb_pbr_studio_panel.mjs` (live `.glb` & PBR texture drop-in + Nano Banana Pro prompt presets).
- **Live Bridge & Exports:** `live_sync_bridge.mjs` syncs studio edits to `KIZUNA.html` in real time over `BroadcastChannel`; `excel_sync_exporter.mjs` & `history_intent_export.mjs` export `.xls`/JSON bundles; `kwad_composer_ui.mjs` authors mod bundles.

### 8.2 Binary Packing (`.kwad`), RLE `.kpack` Streaming & Server Store
- **`.kwad` Mod Bundler (`src/shared/kwad_bundler.mjs`):** Packages custom characters, items, bosses, `.kmap` stages, and patches into self-contained binary-friendly mod containers with SHA-256 verification (`e2e_kwad_lifecycle.test.mjs`).
- **RLE `.kpack` Streamer (`src/game/kpack_streamer.mjs`):** Streams `KIZUNA_KPACK_RLE_V1` boss/hero/mob sprite packs (`encodePackedFrameToRle` / `decodeRleFrameToSpans` / `rasterizeRleFrameToCanvas`), caches glyph atlas tiles (`getCachedGlyphAtlasTile`), extracts scaled hit envelopes (`extractKpackAttackEnvelope`), and injects runtime packs (`injectRuntimeKpack`) alongside `sandbox_kpack_adapter.mjs`.
- **Dev Server & `.glb`/PBR Upload Guard (`server.js`, `src/server/glb_asset_store.mjs`):**
  - Serves `KIZUNA.html` (`/play`), `KIZUNA_CREATOR_SANDBOX.html` (`/sandbox`), `KIZUNA_CHARACTER_FORGE.html` (`/forge`), `KIZUNA_COLD_REVIEW.html` (`/review`), gzipped `/models/pack` & `/models/export`, and `/vendor/three`.
  - Gates dev/studio mutation routes behind `requireDevToolsAccess` and `requireDevStudioWriteAccess`.
  - `glb_asset_store.mjs` enforces category allowlists (`characters`, `bosses`, `props`, `textures`), path-traversal sanitization, `18 MB` cap (`MAX_GLB_UPLOAD_BYTES`), and binary magic-byte verification (`glTF`, `PNG`, `JPEG`, `WebP`) for `/api/glb/manifest` and `/api/glb/upload`.
  - `/api/video-lab/analyze-youtube` exposes optional Gemini video reference analysis (`src/server/gemini_video_analyzer.mjs`).

### 8.3 Automated Build & Parity Gates
- `npm run build` / `npm run lint`: Syntax-checks `server.js`, `sandbox/drive-sync.js`, `scripts/run-handoff.mjs`, and every module in `src/forge/`, `src/game/`, and `src/shared/`.
- `node scripts/check_lean_budgets.mjs`: Enforces `32.0 MB` runtime code cap, zero `src/engine/` boundary leaks, zero removed-system residue, `210` boss attacks / `233` items parity, monomorphic projectile shapes, delta snapshot compression, and curated seed integrity.
- `node scripts/verify_38deg_projection_unity.mjs`: Verifies zero mathematical drift across the 38° projection, `1920 px` minimum arena height, and zero `ctx.shadowBlur` / `ctx.filter` usage.
- `npm run test:all`: Executes all 70 test suites (`tests/*.test.mjs`, `343` assertions) covering engine determinism, 2.5D spatial parity, shader/projection contracts, audio, `.kwad` lifecycle, Cloud Firestore security rules, and LAN/co-op synchronization.
