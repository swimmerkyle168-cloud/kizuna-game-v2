# KIZUNA / Anvil2D System Architecture

> **Living Document:** Update this file whenever directories, execution flow, server endpoints, persistence schemas, or engine/game boundaries change.

## 1. Layer Topology & Ownership

KIZUNA pairs a pure, game-agnostic 2D/2.5D simulation engine (**`Anvil2D v1.0.0`** in `src/engine/`, 11 modules) with KIZUNA's deterministic 60 Hz boss-rush action-RPG runtime (`src/game/`, 46 modules), cross-surface 3D/shader/schema modules (`src/shared/`, 20+ modules), and an in-browser creator suite (`src/forge/`, 18 modules).

```text
models/pack/*.kpack.json + models/glb/* + models/custom/*
                     │
                     ▼
  +--------------------------------+     +-----------------------------------+
  | src/shared/                    |     | src/engine/ (Anvil2D v1.0.0)      |
  | projection_38deg, shaders,     |     | clock, Mulberry32 RNG, ECS,       |
  | three_world_scenes, glb loader,|     | spatial hash, SoA pools,          |
  | kmap/kwad/recipe/boundary db   |     | modifier stack, tag effect tree,  |
  +--------------------------------+     | transform graph, timeline, ECA VM,|
                     │                   | light solver, 2ms stream scheduler|
                     └─────────┬─────────+-----------------------------------+
                               ▼
  +--------------------------------------------------------------------------+
  | src/game/ (KIZUNA Runtime)                                               |
  | combat_engine, boss_director, universal_animation_controller,            |
  | player_projectiles_and_skills, loot_economy, arena_renderer,             |
  | kpack_streamer, audio_engine, trigger_engine, mod_registry,              |
  | save_codex, cloud_save, lan_multiplayer_server/client, coop_session_mgr  |
  +--------------------------------------------------------------------------+
                     │                                 ▲
           read-only │                                 │ shared contracts
                     ▼                                 │
  +--------------------------------+     +-----------------------------------+
  | KIZUNA.html (Player SPA)       |     | src/forge/ + Creator Studios      |
  | /play, /kizuna                 |     | /forge, /sandbox, /review         |
  | (Shipped in dist_standalone/)  |     | (Stripped in dist_standalone/)    |
  +--------------------------------+     +-----------------------------------+
```

| Layer | Directory / Key Files | Responsibility | Must NOT Import |
|---|---|---|---|
| Pure Engine | `src/engine/*` (11 modules) | Fixed clock, 6 Mulberry32 streams, profiler, ECS, integer spatial hash, SoA pools, modifier stack, tag effect tree, transform graph, timeline sequencer, ECA VM, CPU light solver, 2 ms scheduler | `src/game/`, `src/shared/`, `src/forge/`, `kizuna-2-handoff/` |
| Shared Core | `src/shared/*` | Canonical 38° projection, WebGL2 micro-ASCII & fire shaders, Three.js scenes, GLB loader, CPU 128×74 rasterizer, IK gait, modular recipe kit, `.kmap`/`.kwad`/boundary schemas, 233-item DB, Universal Art Bible | `src/forge/`, `kizuna-2-handoff/` |
| Game Runtime | `src/game/*` | 60 Hz deterministic combat, 30-boss director, 22-state anim FSM, 36 Drop Skill combos, loot/economy, 15-layer renderer, LRU RLE streamer, WebAudio synth, KMAP triggers, KWAD mod registry, local/cloud saves, LAN/Co-op | `src/forge/`, `kizuna-2-handoff/` |
| Creator Suite | `src/forge/*`, `KIZUNA_CHARACTER_FORGE.html`, `KIZUNA_CREATOR_SANDBOX.html`, `KIZUNA_COLD_REVIEW.html` | 3D modular forge, attack dope sheet, SFX/particle designer, KMAP editor, KWAD bundler, GLB PBR panel, live `BroadcastChannel` sync, calibration & cold review | Shipped inside `dist_standalone/` |
| Server / CLI | `server.js`, `src/server/*`, `scripts/*` | Express HTTP/SSE + `/ws/lan` WebSocket hub, dev-guarded studio writes, GLB asset store, build/release clean-room packer, lean budget & 38° unity gates | Unvalidated writes or client-trusted progression |

## 2. Startup-to-Shutdown & Single-Frame Hot Loop

1. **Server Startup (`server.js`):** Configures security headers (CSP, `nosniff`, `Referrer-Policy`, `Permissions-Policy`), mounts `LanMultiplayerHub` on `/ws/lan`, instantiates `CoopPveSessionManager`, enables `.br`/`.gz` + ETag compression middleware on `/models/pack`, `/models/export`, and `/pipeline`, mounts HTML routes and dev-guarded APIs, and binds `0.0.0.0:3000`.
2. **Client Bootstrap (`index.html` → `KIZUNA.html`):** Routes query views (`?view=sandbox|forge|review`) or boots the playable SPA via native ESM + `importmap`, initializing `KpackStreamer`, `KizunaAudioEngine`, `createModRegistry`, `EngineLiveSyncBridge`, `createEngineClock`, `createFrameProfiler`, `createSeededRngStreams`, `createCombatState`, `createDirectorState`, local saves, and optional Firebase Auth/Firestore.
3. **Single-Frame Hot Loop (`KIZUNA.html:mainLoop`):**
   - **Frame Begin:** Compute `frameDeltaMs`, record honest worst-frame telemetry (never filtering `>= 250 ms` spikes), adapt `_dynamicEffectCullLevel` (`0|1|2`), clamp `rawDt = Math.min(0.05, frameDeltaMs / 1000)`, call `frameProfiler.beginFrame(now)`.
   - **Input Poll (Variable Rate):** Poll Gamepad + keyboard + cursor unprojected via `screenToFloor(sx, sy, camX, camY)` (returning `{ wx, wy }` finite world coordinates guarded against non-finite `aimX`/`aimY` in `KIZUNA.html` and `combat_engine.mjs`) into `state.inputBuffer`.
   - **Fixed-Step Simulation (`1/60 s`, `maxSteps = 8`):**
     - `stepCombatFrame` (`src/game/combat_engine.mjs`): increment tick, decay trauma, step modifier stack & effect runtime, dash/movement/obstacle clamp, weapon breakpoint attacks & Drop Skills, advance pooled hitboxes (`windup_track → locked → active → recovery`), step zones, swept projectile integration + elemental reactions, `stepBossDirector` (elite quota, Pip/Pop twin token, turn rate, Phase 2 enrage at 50% HP, boss AI policies & casts), souls/particles/floatTexts, unit separation, damped follow-camera, FNV-1a state hash.
     - `stepKmapTriggers` (`src/game/trigger_engine.mjs`): zero-alloc ECA map trigger & region hazard step.
     - Drain `state.events` into WebAudio, bestiary/codex, loot drops, and cutscenes.
    - **Draw Submission (`renderArenaFrame`, `src/game/arena_renderer.mjs`):** `streamer.beginFrame()` (max 1 sync raster / `1.5 ms`) → `renderArenaBiome3D` (Three.js 38° ortho Pass 1 + auxiliary Material-ID/Normal/Roughness G-Buffer `tMatAux` + WebGL2 15-Material-ID LUT `tMaterialLut` Pass 2 @ `6×8` legible glyphs backed by `>= 1,152,000` framebuffer micro-samples; `render3dEntities: false` and `hybridKpackBosses: true` by default so authored Canvas2D `.kpack` ASCII sprites render with `bodyOcclusion: 'silhouette_opaque'`, Frost-anchored `resolveCanonicalBossScale` / `resolveCanonicalEntityScale` with zero `en.scale` double-scaling, external `boss_socket_sidecar.mjs` world sockets, strict `bossId`/`displayName` identity, and zero Lina fallback) → Canvas2D Layers 3–15 (including `deriveTelegraphFromHitbox` outer contracting countdown rings `1.52× → 1.00×`, `reducedFlashing` / colorblind modes, restored 29 melee `visualOnly` ASCII slash waves, and visible player ASCII projectiles; `KIZUNA.html` also resolves `SECRET_BOSS_CATALOG`, `boss_sora` for `gatekeeper`, and `?autostart=1&boss=<bossId>`).
    - **Idle Drain & Frame End:** Throttled DOM HUD sync → budget-gated `streamer.flushRasterQueue()` only if frame elapsed `< 11 ms` (hard cap `<= 2.0 ms`) → `frameProfiler.endFrame()`.
4. **Shutdown Cleanup:** Suspends WebAudio, saves `KIZUNA_RECOVERY_SNAPSHOT_V2`, closes WS/SSE connections, and calls `disposeThreeWorldScenes()` (automatically wired to `pagehide` in `KIZUNA.html`, disposing all cached geometries, array materials, `_citadelTexCache`, and `disposeFloraTexCache()`).

## 3. Backend, Custom Formats & Persistence

- **HTTP / SSE / WebSocket Endpoints (`server.js`):**
  - Playable & studio routes: `/play`, `/kizuna`, `/forge`, `/sandbox`, `/review` (studio routes return `403` when `NODE_ENV=production`).
  - Studio persistence (per-path queued atomic `.tmp` → `fs.promises.rename` via `enqueueAtomicFileWrite` / `serializePathTask(..., '::rmw')`, gated by loopback or timing-safe token): `/api/forge/characters[/:id]`, `/api/forge/items[/:id]`, `/api/forge/mods[/:id]`, `/api/cold-verdicts` (`GET`/`POST` timestamp-merged verdicts & creator notes saved to `pipeline/creator_cold_verdicts.json` from `mountGlobalColdVerdictBar` across Sandbox 18 tabs including `combat_coverage`, Character Forge, and Cold Review `?tab=wave2_combat`), `/api/glb/manifest`, `/api/glb/upload` (`src/server/glb_asset_store.mjs`, 18 MB binary cap + magic-byte check), and non-destructive `/api/nano-banana/{status,candidates,generate,cancel/:jobId,candidates/import,candidates/:id/(review|promote|rollback)}` (`src/server/nano_banana_service.mjs` lazy-loaded dev-only).
  - Authoritative multiplayer: `/api/coop/sessions[/:id/(join|encounter|attack|ngplus|events)]` (SSE + 20 s ping, rejects tamper flags with `403`, server-owned progression & `activationTick = clientTick + 6`), `/api/lan/info`, `/ws/lan` (`LanMultiplayerHub`: 60 Hz sim, 30 Hz delta snapshots, full keyframe every 60 snaps, 900 px interest radius, 32 KB max payload, 30 s reconnect grace).
- **Custom Data Formats:**
  - `.kpack.json` (`KIZUNA_KPACK_RLE_V1`): 38° pre-baked 128×74 RLE ASCII sprite frames with dual sockets (`worldPos`, `muzzleOffset`, `floorOffset`), served with `.br`/`.gz` sidecars.
  - `.krecipe.json` (`src/shared/kizuna_modular_part_kit.mjs` & `KIZUNA_ITEM_RECIPE_V1`): Lossless modular character/item recipe preserving parts, `nineLayerMaterial`, `crystalModifier`, `customAttacks`, `customSfx`, `glbAttachment` (including `url`, `category`, `meshStyle`, `socket`), and `provenanceLog`.
  - `.kmap.json` (`KIZUNA_KMAP_V1`, `src/shared/kmap_schema.mjs`): Arena bounds (`>= 1600×1320`), obstacles, regions, spawns, and ECA triggers.
  - `.kwad.json` (`KIZUNA_KWAD_V1`, `src/shared/kwad_bundler.mjs`): SHA-256 signed mod bundle (`canonicalStringify(payload)`) mounted in IndexedDB via `src/game/mod_registry.mjs`.
- **Persistence:** Local multi-slot saves (`KIZUNA_PLAYABLE_SAVE_V2`, `KIZUNA_SAVE_SLOTS_V3`, `KIZUNA_RECOVERY_SNAPSHOT_V2`), IndexedDB stamp cache (`PersistentStampStore`), and hardened Firebase Firestore cloud saves (`/users/{userId}/saves/primary`, `<= 900 KB`, verified-email owner-only, monotonic `saveRevision`, server `request.time`, default-deny catch-all in `firestore.rules`).

## 4. Protected Design Laws & Automated Gates

1. **Strict Engine Purity:** `src/engine/` must remain 100% game-agnostic (`scripts/check_lean_budgets.mjs` reports `0` engine layer leaks, `runtimeCodeMB: 2.597`, `engineCoreKB: 114.6`; note `workspaceMB > 900` solely reflects preserved creator MP4 reference videos in `public/assets/aistudio/`).
2. **Zero Hot-Loop Allocations & Forbidden Canvas2D Stalls:** Zero `{}`/`[]` churn in hot steps; zero `ctx.filter`, `ctx.shadowBlur`, or runtime `ctx.getImageData()`.
3. **Single 38° Projection & Visual-Only Hitstop:** `scripts/verify_38deg_projection_unity.mjs` enforces `bakePitchDeg === 38`, `< 1e-6` round-trip error (`9/9 PASS`, `maxErr = 0.000e+0`), and lossless `.krecipe.json` provenance across all `8` `PILLAR_ORDERS` and `.krecipe`/`.kpack` pipelines; hitstop freezes only entity visual frames, never the 60 Hz clock.
4. **Clean-Room Standalone Builds (`scripts/build_release.mjs --standalone`):** Verifies SHA-256 protected baseline locks, strips dev studios + `src/server/nano_banana_service.mjs` + `models/custom/candidates/`, injects `window.__KIZUNA_STANDALONE__ = true`, and asserts `200` on `/play` and `403` on `/forge`, `/sandbox`, & `/api/nano-banana/*`.
5. **Wave 3 Opening Trigger Persistence & Lore Proposal Boundary (`src/game/save_codex.mjs`, `KIZUNA.html`, `src/shared/kizuna_item_lore_233.mjs`, `src/shared/kizuna_worldbuilding_proposals.mjs`):**
   - `createDefaultSaveData()` initializes `cinematicsSeen: []`, and `migrateAndSanitizeSave()` preserves/sanitizes it across `KIZUNA_PLAYABLE_SAVE_V2` and `KIZUNA_SAVE_SLOTS_V3` so `opening_citadel_descent` suppresses repeat playback on reload (re-previewable via `?playOpening=1`).
   - `KIZUNA.html` advances the opening cinematic via real wall-clock `dtOpenFrames` (`_lastOpeningStepMs`, clamped `1..6`) so pacing never stalls in slow frames or freezes on `0.5` in `char-create`.
   - `src/shared/kizuna_items_db_233.mjs` remains locked and untouched (`0` bytes mutated); all `233/233` items are enriched externally in `src/shared/kizuna_item_lore_233.mjs` (`99` 6-link boss chains, `134` ordinary artisan/traveler relics, `0` `"Tristram"` leaks, `23/23` materials), and all major new lore (`6` factions, `5` eras, `30` boss histories, `12` Easter eggs) is staged in `src/shared/kizuna_worldbuilding_proposals.mjs` tagged `status: 'CREATOR_PROPOSAL'`.
6. **Hard 256/256 Projectile Pool Partition & Layer 10 Hierarchy (`src/game/contracts.mjs`, `src/engine/lean_primitives.mjs`, `src/game/combat_engine.mjs`, `src/game/arena_renderer.mjs`):**
   - `POOL_PROJECTILES_MAX = 512` is strictly partitioned into `player = [0..255]` (`POOL_PROJECTILES_PLAYER_MAX = 256`) and `enemy/boss = [256..511]` (`POOL_PROJECTILES_ENEMY_RESERVE = 256`) in both `spawnProjectile()` and `createSoaProjectilePool(512)`. Saturated player spam can never evict or drop boss/enemy spawns (`droppedEnemyProjectiles === 0`).
   - Layer 10 renders strictly in 3 passes: **10a** player projectiles (dimmed under Tier-1 lethal lock) → **10b** active boss/enemy ground telegraph safe-zone re-assertion (`alpha = 0.72`) → **10c** boss/enemy projectiles strictly on top at `100%` opacity. Zero-GC slot bitmask (`usedSlotMask`) replaces per-frame `Set` allocation inside `stepCombatFrame`.
7. **Universal Actor-Safe Layering & Socket Parity (`src/game/arena_renderer.mjs`, `src/forge/sandbox_calibration_overlay.mjs`, `src/game/boss_socket_sidecar.mjs`, `KIZUNA_CREATOR_SANDBOX.html`):**
   - **Layer A (Floor & Ground Telegraphs):** Floor → standardized dark contact shadows beneath `ROOT z=0` for every player, boss, and mob → `0.85× HURTBOX`, `TARGET SNAP`, and contracting countdown rings strictly **underneath** actor bodies.
   - **Layer B (Rear VFX Pass):** Charge rings, Frost's `ICE BUILD-UP` hex sigil, ambient auras, and back-wings rendered **behind** actor opaque silhouette underlays.
   - **Layer C (Actor Body Pass):** Cached 8-direction `#03060a` rim → hue-harmonized `#060a12` opaque underlay (`alpha 0.94`) → untouched foreground ASCII glyphs (Y-sorted across all players, bosses, and mobs).
   - **Layer D (Front Accent & HUD Pass):** Outgoing projectiles, impact flashes, sparse socket sparks, and non-occluding corner-tick body bounds + live animated socket pins (`drawGroundOnCanvas` + `groundPreDrawn: true`).
   - `BOSS_ANIMATED_SOCKET_SIDECAR.frost` calibrated to raised crystal staff apex (`grip: { fwd: 28, lat: -8, z: 72 }`, `tip: { fwd: 44, lat: -10, z: 112 }`) with zero `.kpack.json` mutation.
