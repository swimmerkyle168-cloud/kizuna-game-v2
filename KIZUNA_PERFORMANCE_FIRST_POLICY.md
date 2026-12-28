# KIZUNA PERFORMANCE-FIRST INFRASTRUCTURE AND DATABASE USAGE POLICY

PERMANENT PROJECT RULE
PRIORITY: HIGH
APPLIES TO: ALL FUTURE KIZUNA DEVELOPMENT

## 1. Primary Objective
KIZUNA is a dense micro-glyph ASCII 2.5D Canvas2D action game.
The primary technical objective is **SUSTAINED 60 FPS ON ENTRY-LEVEL INTEGRATED GRAPHICS HARDWARE**.
Firebase, SQL, cloud services, databases, and network infrastructure are available tools, but their availability does not justify their use.

## 2. Firebase and SQL are Opt-In
Default:
- `FIREBASE_ENABLED = FALSE`
- `SQL_RUNTIME_DEPENDENCY = FALSE`
- `CLOUD_REQUIRED_FOR_GAMEPLAY = FALSE`
Firebase or SQL may be used only when there is a clear, documented, measurable benefit (e.g., optional cloud saves, leaderboards, build-time authoring databases).

## 3. Never Use Databases for Frame-by-Frame Gameplay
The following systems must remain local and deterministic:
- player movement, enemy movement, boss AI, collision detection, attack timing, projectile simulation, telegraph timing, animation playback, ASCII frame selection, damage calculations, status effects, particle systems, camera movement, Y sorting, rendering, hitboxes, hurtboxes, combat state transitions.
Do not query Firebase or SQL inside `requestAnimationFrame()` or the fixed simulation update loop.

## 4. Local-First Gameplay
Prefer in-memory state, precompiled ASCII atlases, local asset manifests, local animation timelines, local collision data, deterministic simulation, and local save storage. Cloud synchronization must not block movement, attacks, rendering, or ordinary combat.

## 5. Performance Budget
Target: **60 FPS (16.67 ms frame duration)**.
- Game simulation: 3.0 ms
- Canvas2D rendering: 6.0 ms
- Animation and effect updates: 2.0 ms
- UI and main-thread work: 1.5 ms
- Headroom: 4.17 ms

## 5B. Memory Budget — PSP-2000 / PSP-3000 Class (64 MB Game-Managed Runtime Target)
Replaces prior N64-class cartridge assumptions while preserving every zero-GC, atlas, RLE1, and DMA streaming optimization. Visual quality (`1,152,000` ASCII micro-samples, `128` authorized glyphs, cached opaque silhouette underlays, `512` partitioned SoA projectiles) must NEVER be reduced to save bytes.

**Game-Managed Runtime Memory (`PSP_MEMORY_BUDGET_BYTES`, exact `64 MiB` cap):**
- `KPACK / Sprite & Opaque Underlay LRU Cache`: **24 MB** (`maxBitmaps = 256`, `maxBossPacks = 3` in game / `2` default constructor)
- `3D Geometry, Rigs & Animation Buffers`: **12 MB**
- `Audio & SFX Buffers`: **10 MB**
- `Simulation SoA Pools & Deterministic Combat State`: **6 MB** (`512` proj [256/256], `400` particles, `128` hitboxes, `64` float texts)
- `UI, 233-Item Catalog & Runtime Registries`: **4 MB** (`kizuna_items_db_233.mjs` ~243 KB, lore ~600 KB, glyph tile cache)
- `Streaming Scratchpad & Transition Headroom`: **8 MB** (`rasterQueue` scratchpads, inflight decode buffers)

**Strictly Separated Budgets (NEVER conflated with the 64 MB target):**
- **JavaScript Heap**: `performance.memory.usedJSHeapSize` (diagnostic only)
- **GPU Textures, Buffers & Render Targets (VRAM estimate)**: computed deterministically from `renderer.info.memory` + tracked `width * height * bpp` (`getGpuMemoryEstimate()`)
- **Editor / Creator Forge Memory**: tracked separately and stripped from `dist_standalone/`
- **Development Reference Media (`public/assets/aistudio/`) & `1,200 MB` Workspace Disk Budget**: excluded from runtime RAM and `dist_standalone/`
- **Standalone Release Package Size**: verified independently via `scripts/check_lean_budgets.mjs`


## 6. Integrated Graphics Testing
Test on representative integrated-graphics hardware across idle arena, ordinary combat, multiple mobs, elite encounters, boss encounters, and maximum visual-effect density.

## 7. When Firebase or SQL May Be Considered
Every proposed cloud integration must be evaluated against strict evidence-based criteria (Problem, Baseline, Proposed Change, Alternatives, Performance, Cost, Offline Behavior, Failure Mode, Rollback, Decision).

## 8. No Synchronous Network Work in Combat
Network operations must be asynchronous and isolated from gameplay. Never await network requests during active combat or animation ticks.

## 9. Save-System Policy
Local-first save architecture with safe background queues for optional cloud save synchronization. Never silently overwrite newer local progress with stale cloud data.

## 10. Permanent Operating Rule
Before using Firebase, SQL, or another external service, ask internally:
"Does this feature genuinely need this service, and will using it improve the player experience enough to justify its cost?"
If no -> Do not use it.
If uncertain -> Profile or prototype locally first.
If yes -> Implement the smallest necessary integration and benchmark the result.
