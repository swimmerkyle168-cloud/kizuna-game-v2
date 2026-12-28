# KIZUNA / Anvil2D — Master System Flowchart & Ownership Contract

> **Single Architectural Map** of the KIZUNA / Anvil2D runtime, 60 Hz unified render pipeline, 38° orthographic combat loop, 233-item loot/forge ecosystem, two-tier cinema director, and KPACK streaming layer.
> Verified automatically against live disk files and exported symbols via `node scripts/verify_flowchart_links.mjs`.

---

## Flowchart-First Change Protocol (Mandatory)

Before modifying any runtime, shader, combat, forge, or server subsystem:
1. **Locate the owning loop** in Charts 1–6 and the **Ownership & Loop Contract Table** below to identify the authoritative file, its callers, and its invariants.
2. **Respect layer & contract boundaries**:
   - **Layer 1 (`src/engine/`)** is 100% KIZUNA-agnostic, zero-GC hot-loop, deterministic, and NEVER imports `src/game/` or `src/forge/`.
   - **Layer 2 (`src/shared/`)** holds shared math (`projection_38deg.mjs`), WebGL2/Three.js renderers (`webgl_ascii_shader.mjs`, `three_world_scenes.mjs`), pure ASCII VFX (`ascii_vfx_renderer.mjs`), and data catalogs (`kizuna_items_db_233.mjs`).
   - **Layer 3 (`src/game/`, `src/ui/`)** owns combat simulation, boss AI, rendering orchestration, cinematics, persistence, and HUD.
   - **Layer 4 (`src/forge/`, `src/server/`)** owns Creator Sandbox, Character Forge, Cold Review, GLB/Nano-Banana tooling, and HTTP/Drive APIs.
3. **Never ship drifted docs**: whenever you add, move, or rename a core module, exported entrypoint, or render/combat invariant, update `docs/SYSTEM_FLOWCHART.md` (and `docs/ARCHITECTURE.md` / `docs/ART_PIPELINE.md` per `AGENTS.md`) and run `node scripts/verify_flowchart_links.mjs` in the same change set.

---

## Chart 1 — Boot, Entry HTMLs, Creator Studio & Backend APIs

```mermaid
flowchart TD
  SRV["server.js<br/>enqueueAtomicWrite() · HTTP/WS Server (:3000)"]

  subgraph HTML["Root Entry Applications"]
    MAIN["KIZUNA.html (/play)<br/>Production Game Client"]
    SBOX["KIZUNA_CREATOR_SANDBOX.html (/sandbox)<br/>Boss / Attack / ECA Inspector"]
    FORGE["KIZUNA_CHARACTER_FORGE.html (/forge)<br/>3D/ASCII Character & Item Forge"]
    COLD["KIZUNA_COLD_REVIEW.html (/review)<br/>Visual Diff & Verdict Studio"]
    BACKUP["DRIVE_BACKUP.html<br/>GitHub -> Drive Packager"]
  end

  subgraph STUDIO_SYNC["Live Studio Sync & Mod Registry"]
    SYNC["src/forge/live_sync_bridge.mjs<br/>createEngineLiveSyncBridge · ascii-engine-forge-sync"]
    MODS["src/game/mod_registry.mjs<br/>createModRegistry (IndexedDB + localStorage)"]
  end

  subgraph API["Backend Services (src/server/*)"]
    ATOMIC["src/server/path_and_atomic_io.mjs<br/>enqueueAtomicFileWrite · enqueueAtomicChunkWrite"]
    GLBS["src/server/glb_asset_store.mjs<br/>listGlbManifest · saveGlbAssetFromBase64"]
    NANO["src/server/nano_banana_service.mjs<br/>composeKizunaArtPrompt · buildNanoBananaInteractionRequest"]
    VID["src/server/gemini_video_analyzer.mjs<br/>analyzeSingleReferenceVideo · listReferenceVideosWithStatus"]
    DRIVE["src/server/drive_backup_service.mjs<br/>getBackupPreview · saveSyncBaseline · startBackupJob"]
  end

  subgraph NET["Persistence & Multiplayer"]
    SAVE["src/game/save_codex.mjs<br/>Local Save Slots & Trigger Ledger"]
    CLOUD["src/game/cloud_save.mjs<br/>initCloudSaveContext · uploadCloudBackup"]
    COOP["src/game/coop_session_manager.mjs<br/>CoopPveSessionManager · CoopPveClientSync"]
    LAN["src/game/lan_multiplayer_server.mjs<br/>LAN 60Hz Server & Snapshot Delta"]
    LANC["src/game/lan_multiplayer_client.mjs<br/>LanCoopClient"]
  end

  SRV -->|/play| MAIN
  SRV -->|/sandbox| SBOX
  SRV -->|/forge| FORGE
  SRV -->|/review| COLD
  SRV --> BACKUP
  SRV -->|/api/workspace/* · /api/cold-verdicts · /api/studio/review-notes · /api/forge/* · /api/pipeline/*| ATOMIC
  SRV -->|/api/glb/*| GLBS
  SRV -->|/api/nano-banana/*| NANO
  SRV -->|/api/video-lab/*| VID
  SRV -->|/api/drive/*| DRIVE
  SRV -->|/api/coop/sessions| COOP
  SRV -->|/api/lan/info · /ws/lan| LAN

  FORGE <--> SYNC
  SBOX <--> SYNC
  COLD <--> SYNC
  MAIN <--> SYNC
  MAIN <--> MODS
  MAIN --> SAVE & CLOUD & LANC & COOP
  SBOX --> GLBS & NANO & VID
  FORGE --> GLBS & ATOMIC
  COLD --> ATOMIC
  BACKUP --> DRIVE
```

---

## Chart 2 — Master 60Hz Frame & Unified Render Loop

```mermaid
flowchart TD
  RAF["KIZUNA.html Main 60Hz Frame Loop<br/>requestAnimationFrame + Fixed-Step Accumulator"]
  SIM["src/game/combat_engine.mjs<br/>createCombatState · stepCombatFrame"]
  PROF["src/game/engine_profiler_insights.mjs<br/>createEngineProfilerInsights"]

  subgraph WORLD3D["Unified 3D World + Fine Architectural WebGL2 ASCII Pass"]
    SCENE["src/shared/three_world_scenes.mjs<br/>UNIFIED_WORLD_ASCII_PROFILE<br/>renderTitleCathedral3D · renderArenaBiome3D · renderCinematicShot3D"]
    SHADER["src/shared/webgl_ascii_shader.mjs<br/>LEGIBLE_GLYPH_CELL_W=5 · LEGIBLE_GLYPH_CELL_H=7 (4x6 >=1280px)<br/>computeMicroAsciiGrid · ASCII_POST_FRAGMENT_SHADER<br/>35% Cell / 65% Pixel Blend + 1.5px Sub-Cell Dark Ink Contours"]
    LIGHT["src/engine/ascii_light_solver.mjs<br/>beginLightFrame · submitLightSource · sampleCellLight"]
    TERR["src/game/terrain_arena_system.mjs<br/>drawScrollingBiomeFloor · drawSingleSculptedObstacle"]
  end

  subgraph COMPOSITOR["Unified 2.6x4.05 Actor & Projectile Compositor"]
    ARENA["src/game/arena_renderer.mjs<br/>renderArenaFrame · getHeroBitmap · getBossBitmap · getMobBitmap"]
    KPACK["src/game/kpack_streamer.mjs<br/>getCachedGlyphAtlasTile (#03060a rim)<br/>silhouette_opaque · foregroundMinLuma: 72 (Hero) / 76 (Boss) · dpr: 2"]
    SCALE["src/shared/projection_38deg.mjs<br/>FROST_VISIBLE_BODY_BENCHMARK (34 rows * 4.05 = 137.7px)<br/>BASE_BOSS_SCALE=1.0094 -> Frost 139px (<=45% Viewport Cap)<br/>HERO_TARGET_FROST_RATIO=0.72 -> Happi 100px (Werewolf 111px)"]
    HERO["src/game/hero_avatar_rig.mjs<br/>renderHeroAvatarRig · blitGroundAnchoredSprite (isDownscaling guard)"]
    PPROJ["src/game/player_projectiles_and_skills.mjs<br/>resolvePlayerProjectileVisualSpec · getDenseAsciiProjectileStamp<br/>drawDenseAsciiPlayerProjectile (#05080f backing, zero A-Z/0-9)"]
    VFX["src/shared/ascii_vfx_renderer.mjs & src/game/hd_ascii_vfx_engine.mjs<br/>drawAsciiVolumetricFireball · drawAsciiElementalProjectile · drawHdAsciiProjectile<br/>Pure Directional Geometric Symbols + #05080f Backing"]
  end

  HUD["src/ui/hud_controller.mjs<br/>applyHudSnapshot · sanitizeHudTextCanon"]

  RAF --> SIM --> ARENA
  RAF --> PROF
  ARENA --> SCENE --> SHADER
  ARENA --> LIGHT & TERR
  ARENA --> KPACK & SCALE
  ARENA --> HERO
  ARENA --> PPROJ & VFX
  SCALE --> HERO
  KPACK --> HERO
  ARENA --> HUD
```

---

## Chart 3 — Combat, Boss Director & 38° Hitbox Loop

```mermaid
flowchart TD
  PROJ["src/shared/projection_38deg.mjs<br/>BAKE_PITCH_DEG=38 · FLOOR_SQUASH=0.6157 · HEIGHT_SCALE=0.7880<br/>worldToScreen · screenToFloor · projectTelegraphTransform · resolveCanonicalBossScale"]
  CORE["src/game/combat_core.mjs<br/>resolveEntityHull · resolveUnitSeparation · sweptCircleHitsTarget"]
  ENG["src/game/combat_engine.mjs<br/>pointTestCombatShape · evaluateHitAndGraze · calcD2BreakpointPeriodFrames"]
  BDIR["src/game/boss_director.mjs<br/>30-Boss FSM · Wave Spawner · Attack Execution (incl. Isoka Cards & Bungee)"]
  BCAT["src/game/boss_attack_catalog.mjs<br/>BOSS_ATTACK_CATALOG · resolveCanonicalAttackFrame<br/>Isoka Hand-Sized Cards (~17.5x24.5px, A07 21x28px)"]
  SPAT["src/game/attack_spatial_contract.mjs<br/>KPACK_SOCKET_REF (PROD_BOSS_SCALE=1.0094)<br/>CALIBRATED_ATTACK_PROFILES · computeBossFrameScaleFactor"]
  TELE["src/game/telegraph_truth.mjs<br/>deriveTelegraphFromHitbox · hasActiveTier1LethalLock · auditTelegraphTruthParity"]
  ANIM["src/game/universal_animation_controller.mjs<br/>canTransitionAnimState · evaluateWeaponPhaseMotion · resolveImpactWeightSpec"]
  WAVE["src/game/radial_wavefront_grammar.mjs<br/>spawnRadialWavefront · renderActiveRadialWavefronts"]
  STG2["src/shared/kizuna_stage2_combat_2d.mjs<br/>STAGE2_BOSS_THEMES · getStage2RangeSpec · swatStage2MinionAtPoint"]

  PROJ --> CORE & ENG & SPAT & TELE
  BDIR --> BCAT & SPAT & STG2 & ANIM
  BDIR --> ENG
  ENG --> CORE & WAVE
  SPAT --> TELE
  TELE -->|"Read-Only Floor Telegraph"| ARENA_OUT["src/game/arena_renderer.mjs"]
```

---

## Chart 4 — Item (233), Loot Economy & Creator Forge Loop

```mermaid
flowchart TD
  DB["src/shared/kizuna_items_db_233.mjs<br/>MASTER_233_ITEMS_CATALOG · AFFIX_POOL_59 · rollItemStats"]
  LORE["src/shared/kizuna_item_lore_233.mjs<br/>KIZUNA_ITEM_LORE_233 · getEnrichedItemLore"]
  SPELL["src/shared/item_spell_contracts.mjs<br/>ITEM_TRAIT_CONTRACTS_233 · resolveItemSpellExecutionSpec · guardSpellTrigger"]
  LOOT["src/game/loot_economy.mjs<br/>BOSS_SIGNATURE_LOOT_TABLES · rollBossSignatureDrop · applyStarUpgrade"]
  IART["src/game/item_art_engine.mjs<br/>MATERIAL_GRAMMAR · resolveItemCraftIdentity · sharedItemIconAtlas"]
  IANIM["src/game/item_animation_catalog.mjs<br/>getItemAnimationSpec · evaluateItemAnimationPose · getAnimatedItemAsciiStamp"]
  DROP["src/game/player_projectiles_and_skills.mjs<br/>BASE_DROP_SKILLS_8 · DROP_SKILL_COMBINATIONS_36 · resolveFullDropSkillSpec · applyElementalAuraAndReaction"]
  RELIC["src/game/drop_artifact_engine.mjs<br/>buildDropRelic3DGroup · getDropRelicStamp · drawDropRelicOnCanvas"]

  subgraph FORGE_PIPE["Creator Sandbox & Forge Tools"]
    STUDIO["src/forge/unified_studio_ui.mjs<br/>initUnifiedStudioOverlay"]
    LAYER["src/forge/unified_layered_forge.mjs<br/>createLayeredForgeDocument · mountUnifiedLayeredForgeDrawer"]
    CAL["src/forge/sandbox_calibration_overlay.mjs<br/>evaluateCalibrationSnapshot · drawSandboxCalibrationOverlay (Layer A 0.85x HB)"]
    SYNC["src/forge/live_sync_bridge.mjs<br/>EngineLiveSyncBridge · createEngineLiveSyncBridge"]
    HIST["src/forge/history_intent_export.mjs<br/>ForgeCommandHistory · runDeterministicExportPipeline"]
    MODKIT["src/shared/kizuna_modular_part_kit.mjs<br/>MODULAR_PART_CATALOG · normalizeModularRecipe"]
  end

  DB --> LORE & SPELL & LOOT & IART
  IART --> IANIM
  SPELL --> DROP
  LOOT --> RELIC
  DB --> STUDIO
  MODKIT --> LAYER & HIST
  STUDIO --> LAYER & CAL & SYNC
  SYNC -->|"Draft / Promoted Revision"| MAIN_OUT["KIZUNA.html & KIZUNA_CREATOR_SANDBOX.html"]
```

---

## Chart 5 — Story, Cinematics & Campaign Progression Loop

```mermaid
flowchart TD
  MAN["public/assets/cinematics/cinematics_manifest.json<br/>6 Canonical Tier 2 Slots (launch_trailer .. finale_twins_outro)<br/>video (MP4/WebM) · storyboard_plates (Ken Burns + Dissolve) · PENDING_MEDIA"]
  T2["src/engine/cinema_video_player.mjs<br/>loadCinemaManifest · resolveCinemaSlot · evaluateStoryboardPlateFrame · createCinemaVideoPlayer<br/>Diablo II Fullscreen Overlay (z-65) · Chiaroscuro Vignette + Grain · [Space] Pause · playLocalPreview"]
  SEQ["src/engine/timeline_sequencer.mjs<br/>createTimelineRunner · stepTimeline · skipTimelineToHandoff"]
  ECA["src/engine/eca_trigger_vm.mjs<br/>createEcaTriggerVm · registerEcaTrigger · dispatchEcaEvent"]

  T1["src/game/cinematics_tutorial.mjs<br/>createCinematicStateMachine · renderDirectedCinematicFrame · createTriggerLedger<br/>100% Unified ASCII Tier 1 Director (Zero Flat Canvas2D Cartoons/Gradients)"]
  C3D["src/shared/three_world_scenes.mjs<br/>renderCinematicShot3D (Reuses Title WebGL2 + UNIFIED_WORLD_ASCII_PROFILE)<br/>4 Shots: sahra_missing · happi_search · chasm_fall · citadel_gate"]
  STORY["src/game/dacerd_story.mjs<br/>DACERD_STORY · getMilestoneBossDialogue · selectStoryBeatForRun"]
  TITLE["src/game/title_citadel_scene.mjs<br/>renderCitadelSceneCanvas · preloadCitadelScenePlates<br/>Unified 2.6x4.05 Happi Idle Grounded on Citadel Bridge"]
  TRIG["src/game/trigger_engine.mjs<br/>createTriggerRuntimeState · stepKmapTriggers"]
  KMAP["src/shared/kmap_schema.mjs<br/>KMAP_TRIGGER_EVENTS · KMAP_TRIGGER_ACTIONS"]
  SAVE["src/game/save_codex.mjs<br/>Persisted Campaign Ledger (No Repeat Triggers)"]

  MAN --> T2
  T2 -->|"PENDING_MEDIA / Missing Fallback"| T1
  T2 -->|"Bridge Cut -> Gameplay"| TITLE
  SEQ --> T1
  T1 --> C3D
  ECA --> TRIG
  KMAP --> TRIG
  STORY --> T1
  T1 --> SAVE
  T2 --> SAVE
  TITLE --> T1
```

---

## Chart 6 — KPACK Streaming, Memory Budgets & Mod/Package Loop

```mermaid
flowchart TD
  SCHED["src/engine/streaming_scheduler.mjs<br/>createStreamingScheduler · enqueueStreamTask · stepStreamingBudget"]
  CONTR["src/engine/anvil2d_contracts.mjs<br/>validateActorPackDefinition · createPackBudgetTracker"]
  LEAN["src/engine/lean_primitives.mjs<br/>createSoaProjectilePool · encodeRleString · decodeRleString"]

  STREAM["src/game/kpack_streamer.mjs<br/>KpackStreamer · getCachedGlyphAtlasTile<br/>resolveCanonicalProjectileCellMetrics · prewarmHeroPackForLoadout"]
  WORK["src/game/kpack_decode_worker.mjs<br/>Off-Thread RLE Decode Worker"]
  ADAPT["src/forge/sandbox_kpack_adapter.mjs<br/>loadBossPackForSandbox · loadHdAsciiProjectilePack · rleToSandboxPacked"]
  GLBL["src/shared/glb_ascii_loader.mjs<br/>loadAsciiGlbAsset · calibrateGlbMaterial · normalizeGlbGroupGroundAnchor"]
  KWAD["src/shared/kwad_bundler.mjs<br/>createKwadModBundle · validateKwadModBundle · mountKwadModIntoRuntime"]
  MODR["src/game/mod_registry.mjs<br/>createModRegistry"]
  PROF["src/game/engine_profiler_insights.mjs<br/>FRAME_BUDGET_60HZ_MS · createEngineProfilerInsights"]
  BUDG["scripts/check_lean_budgets.mjs<br/>Lean Memory, Zero-GC & Layer Gate"]
  RELS["scripts/build_release.mjs<br/>Clean-Room Standalone Packer"]

  SCHED --> STREAM
  CONTR --> STREAM & KWAD
  LEAN --> STREAM
  STREAM <--> WORK
  STREAM --> ADAPT
  GLBL -->|"3D/GLB Ingestion"| SCENE_OUT["src/shared/three_world_scenes.mjs"]
  KWAD --> MODR --> STREAM
  STREAM --> PROF --> BUDG --> RELS
```

---

## Ownership & Loop Contract Table

| FILE | PRIMARY_FUNCTIONS | CALLERS | STATE_OWNED | RENDER/SIM INVARIANTS |
|---|---|---|---|---|
| `server.js` | `http.createServer` (API + static + WS router) | Node runtime (`npm start`) | In-memory job maps, WS sessions, static cache | Port 3000; zero secret leaks; atomic writes via `src/server/path_and_atomic_io.mjs` |
| `src/engine/anvil2d_core.mjs` | `createEngineClock`, `createObjectPool`, `createReplayRecorder`, `createSeededRngStreams` | `src/game/combat_engine.mjs`, `KIZUNA.html` | Fixed-step clock, deterministic PRNG streams, pools | Layer 1 zero-bleed: zero `Date.now`, zero `Math.random`, zero `src/game/` imports |
| `src/engine/ascii_light_solver.mjs` | `createAsciiLightSolver`, `beginLightFrame`, `submitLightSource`, `sampleCellLight` | `src/game/arena_renderer.mjs`, `src/game/terrain_arena_system.mjs` | Reusable typed light grid buffers | Zero per-frame heap allocations; deterministic light density sampling |
| `src/engine/cinema_video_player.mjs` | `loadCinemaManifest`, `resolveCinemaSlot`, `validateCinemaManifest`, `parseSubtitleTrack`, `evaluateStoryboardPlateFrame`, `createCinemaVideoPlayer` | `KIZUNA.html`, `KIZUNA_CREATOR_SANDBOX.html`, `src/game/cinematics_tutorial.mjs` | Manifest cache, active slot playback & pause state, storyboard plate cross-dissolve loop | Pure Layer 1; lazy-loads `public/assets/cinematics/`; supports `video` + `storyboard_plates` + `playLocalPreview`; graceful fallback to Tier 1 on `PENDING_MEDIA` |
| `src/engine/timeline_sequencer.mjs` | `createTimelineRunner`, `loadTimelineClip`, `stepTimeline`, `skipTimelineToHandoff` | `src/game/cinematics_tutorial.mjs` | Active timeline playhead, track interpolation state | Deterministic frame stepping; skip-safe Kojima handoff without soft-locking |
| `src/engine/eca_trigger_vm.mjs` | `createEcaTriggerVm`, `registerEcaTrigger`, `evaluateEcaCondition`, `dispatchEcaEvent` | `src/game/trigger_engine.mjs` | Story flags, trigger bindings, interact zones | Pure deterministic ECA evaluation; zero DOM coupling |
| `src/engine/streaming_scheduler.mjs` | `createStreamingScheduler`, `enqueueStreamTask`, `stepStreamingBudget` | `src/game/kpack_streamer.mjs` | Priority task queue | Strict <=2.0ms per-frame bake/decode budget |
| `src/shared/projection_38deg.mjs` | `worldToScreen`, `screenToFloor`, `projectTelegraphTransform`, `resolveCanonicalBossScale`, `computeNormalizedRenderScale` | `src/game/arena_renderer.mjs`, `src/game/combat_engine.mjs`, `src/game/hero_avatar_rig.mjs`, `KIZUNA_CREATOR_SANDBOX.html` | Immutable math constants (`BAKE_PITCH_DEG=38`, `FROST_VISIBLE_BODY_BENCHMARK` at `2.6x4.05`, `BASE_BOSS_SCALE=1.0094`, `HERO_TARGET_FROST_RATIO=0.72`) | `screenToFloor(worldToScreen(wx, wy, 0)) === (wx, wy)` err `< 1e-6`; Frost = `139px`, Happi = `100px` (`0.72x`) |
| `src/shared/webgl_ascii_shader.mjs` | `computeRec709Luminance`, `acesFilmicChannel`, `linearToSrgbChannel` | `src/shared/three_world_scenes.mjs` | Shader source (`ASCII_POST_FRAGMENT_SHADER`), `LEGIBLE_GLYPH_CELL_W=5`, `LEGIBLE_GLYPH_CELL_H=7` (`4x6` >=1280px) | 35% cell / 65% per-pixel surface blend; `1.5px` sub-cell dark ink contours; zero full-cell black bricks |
| `src/shared/three_world_scenes.mjs` | `UNIFIED_WORLD_ASCII_PROFILE`, `renderTitleCathedral3D`, `renderArenaBiome3D`, `renderCinematicShot3D`, `setShaderPassMode` | `KIZUNA.html`, `src/game/arena_renderer.mjs`, `src/game/cinematics_tutorial.mjs`, `KIZUNA_CREATOR_SANDBOX.html` | Shared Three.js scenes, WebGL2 render targets, reusable Tier 1 cinematic prop groups, GLB preview override | Start Screen, Tier 1 Cutscenes & Arena share identical `UNIFIED_WORLD_ASCII_PROFILE` & chiaroscuro lighting (`hemi=0.90`, `moonDir=1.85`), zero extra WebGL contexts |
| `src/shared/ascii_vfx_renderer.mjs` | `drawAsciiVolumetricFireball`, `drawAsciiElementalProjectile`, `drawAsciiMeteorDescentAndImpact`, `drawAsciiBungeeGumTether` | `src/game/arena_renderer.mjs`, `src/forge/candidate_preview_renderer.mjs` | Stateless pure Canvas2D ASCII VFX routines | Zero `ctx.arc`, zero `ctx.filter`/`shadowBlur`, zero `[A-Za-z0-9]` letter clouds; `#05080f` silhouette backing |
| `src/shared/kizuna_items_db_233.mjs` | `MASTER_233_ITEMS_CATALOG`, `rollItemStats`, `calcGoldValue`, `getAffixBandForRarity` | `src/game/loot_economy.mjs`, `src/shared/item_spell_contracts.mjs`, `src/forge/unified_studio_ui.mjs` | Canonical frozen 233-item catalog | Canonical 233 item IDs are immutable (never renamed or deleted) |
| `src/shared/item_spell_contracts.mjs` | `getItemContract`, `resolveItemSpellExecutionSpec`, `enforceItemTraitContract`, `guardSpellTrigger` | `src/game/combat_engine.mjs`, `src/game/player_projectiles_and_skills.mjs` | Frozen trait & spell contracts for all 233 items | Hard per-tick chain/cooldown guards (`MAX_SPELL_CHAIN_DEPTH`, `MAX_ITEM_SPELLS_PER_TICK`) |
| `src/shared/glb_ascii_loader.mjs` | `loadAsciiGlbAsset`, `calibrateGlbMaterial`, `normalizeGlbGroupGroundAnchor`, `stepGlbAnimationMixer` | `src/shared/three_world_scenes.mjs`, `src/forge/glb_pbr_studio_panel.mjs` | Cached GLB scenes & custom PBR textures | Ground-anchored at `y=0`; zero orphaned GPU textures on dispose |
| `src/shared/kwad_bundler.mjs` | `createKwadModBundle`, `validateKwadModBundle`, `mountKwadModIntoRuntime` | `src/forge/kwad_composer_ui.mjs`, `src/game/mod_registry.mjs` | Pure bundler/validator helpers | Deterministic SHA-256 checksum verification before mounting |
| `src/game/arena_renderer.mjs` | `getHeroBitmap`, `getMobBitmap`, `renderArenaFrame` | `KIZUNA.html` | Reusable scratch buffers (`_trailScratch`, draw-actor sort list) | Pure read-only presentation; zero `ctx.shadowBlur`/`ctx.filter`; unified `2.6x4.05` `foregroundMinLuma=72/76`; boss height `<=45%` viewport |
| `src/game/kpack_streamer.mjs` | `getCachedGlyphAtlasTile`, `resolveCanonicalProjectileCellMetrics`, `encodePackedFrameToRle` | `src/game/arena_renderer.mjs`, `src/game/title_citadel_scene.mjs`, `KIZUNA_CREATOR_SANDBOX.html` | Pack map, LRU bitmap cache, incremental raster queue, glyph atlas | Never mutates SHA-256-locked `.kpack.json`; `#03060a` exterior ink rim; Isoka cards capped at hand-sized `~18-24px` |
| `src/game/hero_avatar_rig.mjs` | `getHeroRenderScale`, `blitGroundAnchoredSprite`, `renderHeroAvatarRig`, `computeGroundedHeroKinematics` | `src/game/arena_renderer.mjs`, `src/game/title_citadel_scene.mjs`, `KIZUNA_CREATOR_SANDBOX.html` | Reusable kinematic & portrait caches | Ground-anchored `GROUND_ANCHOR` alignment; `isDownscaling` smoothing guard; Happi normalized strictly to `0.72x` Frost (`100px`) |
| `src/game/player_projectiles_and_skills.mjs` | `resolvePlayerProjectileVisualSpec`, `getDenseAsciiProjectileStamp`, `drawDenseAsciiPlayerProjectile`, `resolveFullDropSkillSpec`, `applyElementalAuraAndReaction` | `src/game/arena_renderer.mjs`, `src/game/combat_engine.mjs`, `src/forge/unified_studio_ui.mjs` | LRU stamp cache (`_ASCII_STAMP_CACHE`) | Velocity-oriented (`atan2(vy, vx)`) handcrafted ASCII stamps for all weapons, 8 base skills, 36 fusions; `#05080f` backing; zero `[A-Za-z0-9]` |
| `src/game/hd_ascii_vfx_engine.mjs` | `getHdAsciiProjectileStamp`, `resolveHdProjectileDescriptor`, `drawHdAsciiProjectile`, `drawFireballImpactDissipation` | `src/game/arena_renderer.mjs`, `src/forge/candidate_preview_renderer.mjs` | LRU HD stamp cache (`_HD_STAMP_CACHE`) | Pure geometric density ramp (zero `[A-Za-z0-9]`); tight `#05080f` silhouette backing |
| `src/game/combat_engine.mjs` | `createCombatState`, `stepCombatFrame`, `pointTestCombatShape`, `evaluateHitAndGraze` | `KIZUNA.html`, `src/game/lan_multiplayer_server.mjs` | Deterministic 60Hz world `state` (player, enemies, pools, zones, telegraphs) | Fixed 60Hz simulation; zero rendering side effects; 0.85x bullet-hell forgiveness hurtbox |
| `src/game/boss_director.mjs` | `createDirectorState`, `stepBossDirector`, `spawnWaveEncounter` | `src/game/combat_engine.mjs` | 30-boss wave progression, attack cooldowns, phase2 state, Isoka field cards | Single source of boss attack spawns synchronized with `boss_attack_catalog.mjs` |
| `src/game/boss_attack_catalog.mjs` | `resolveCanonicalAttackFrame`, `getHdAsciiProjectileFrame` | `src/game/arena_renderer.mjs`, `src/game/boss_director.mjs` | Immutable `BOSS_ATTACK_CATALOG` for all 30 bosses | Isoka HD cards normalized to `17.5x24.5px` (`21x28px` OHK) matched 1:1 to collision `halfW` |
| `src/game/attack_spatial_contract.mjs` | `computeBossFrameScaleFactor`, `KPACK_SOCKET_REF`, `CALIBRATED_ATTACK_PROFILES` | `src/game/arena_renderer.mjs`, `src/forge/sandbox_calibration_overlay.mjs` | Frozen socket & sweep contracts (`PROD_BOSS_SCALE = BASE_BOSS_SCALE = 1.0094`) | Weapon sweep, telegraph, and hitbox derive from one calibrated socket envelope |
| `src/game/telegraph_truth.mjs` | `deriveTelegraphFromHitbox`, `hasActiveTier1LethalLock`, `auditTelegraphTruthParity` | `src/game/arena_renderer.mjs`, `src/forge/sandbox_calibration_overlay.mjs` | Pure derived telegraph descriptors | Law 1: every telegraph maps 1:1 to a live hitbox and clears in `RECOVERY`; Law 2: zero player telegraphs |
| `src/game/cinematics_tutorial.mjs` | `createCinematicStateMachine`, `transitionCinematicState`, `renderDirectedCinematicFrame`, `createTriggerLedger`, `markTriggerPlayed` | `KIZUNA.html`, `src/game/save_codex.mjs` | Active Tier 1 cutscene state & played trigger ledger | 100% unified ASCII via `renderCinematicShot3D` (zero flat Canvas2D cartoons/gradients); canonical story order (`SAHRA MISSING -> HAPPI SEARCHES -> FALL -> CITADEL ARRIVAL`); no repeat triggers |
| `src/game/title_citadel_scene.mjs` | `renderCitadelSceneCanvas`, `preloadCitadelScenePlates`, `buildCitadelSceneLayout` | `KIZUNA.html` | Cached ASCII title plates | Unified `2.6x4.05`, `foregroundMinLuma=72` Happi grounded on Citadel bridge |
| `src/game/save_codex.mjs` | `SAVE_STORAGE_KEY`, `SAVE_SLOT_IDS`, `MAX_STASH_CAPACITY` | `KIZUNA.html`, `src/game/cloud_save.mjs` | LocalStorage save slots, extraction stash, codex & cinematic ledger | Schema-validated hardened persistence with recovery fallback |
| `src/forge/sandbox_calibration_overlay.mjs` | `evaluateCalibrationSnapshot`, `drawSandboxCalibrationOverlay`, `drawWave2ForensicOverlay` | `KIZUNA_CREATOR_SANDBOX.html` | Calibration frame traces & accuracy heatmap | `0.85x` hurtbox & `TARGET` lock brackets strictly ground-projected in Layer A under Happi's feet |
| `src/forge/unified_studio_ui.mjs` | `initUnifiedStudioOverlay` | `KIZUNA.html`, `KIZUNA_CREATOR_SANDBOX.html`, `KIZUNA_CHARACTER_FORGE.html` | Studio drawer DOM & live preview canvases | Shares live production `drawDenseAsciiPlayerProjectile()` and `FROST_VISIBLE_BODY_BENCHMARK` |
| `src/ui/hud_controller.mjs` | `applyHudSnapshot`, `sanitizeHudTextCanon`, `formatHeroDisplayName` | `KIZUNA.html` | Cached HUD DOM bindings | Zero unthrottled DOM thrash; canonical hero/form labels |
