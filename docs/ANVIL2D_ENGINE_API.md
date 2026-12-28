# Anvil2D v1.0.0 — Engine API & Data-Only Boss Authoring Guide

**Anvil2D** is a clean-room, deterministic, reusable 2.5D dense-ASCII action engine designed for locked 60 FPS cartridge-class performance on integrated GPUs. It enforces strict separation from any game layer: zero game-specific names, lore, boss IDs, or rules exist under `src/engine/`.

---

## 1. Public API Surface (`src/engine/index.mjs`)

### Core Simulation (`src/engine/anvil2d_core.mjs`)
- `ANVIL_ENGINE_VERSION` — `'1.0.0'`
- `ANVIL_BUDGET_MS` — `{ totalFrameMs: 16.67, simMs: 3.0, renderMs: 6.0, fxMs: 2.0, uiMs: 1.5, networkMs: 0.5, headroomMs: 3.67 }`
- `createDeterministicStream(seed)` — Mulberry32 PRNG returning `{ next, int, pick, getState, setState }`.
- `createSeededRngStreams(masterSeed)` — Isolated per-subsystem streams (`drops`, `bossDraw`, `shop`, `combat`, `ai`, `fx`) with `snapshot()` / `restore()`. Advancing cosmetic FX or shop rolls never disturbs combat or loot.
- `createEngineClock(fixedDtSec, maxStepsPerTick)` — Fixed-timestep accumulator with `setPaused`, `setTimeScale`, `requestSingleStep`, `advance`, and `reset`.
- `createFrameProfiler(windowSize)` — Ring-buffered `Float32Array` frame-time tracker returning avg/max per subsystem and `withinBudget60Fps`.
- `createObjectPool(capacity, factory)` — Fixed-capacity pool with `acquire`, `release`, `clear`, `activeCount`.
- `createReplayRecorder(seed, meta, schema)` / `createReplayPlayer(replayData, expectedSchema)` — Seed + input-stream capture and checkpoint hash verification.
- `createEntityWorld()` — Ordered deterministic ECS (`createEntity`, `destroyEntity`, `query`, `registerSystem`, `stepSystems`, `stats`).
- `createSpatialHashGrid(cellSize)` — Broadphase grid with reusable scratch `Set` to avoid per-query garbage.
- `ABILITY_PRIMITIVES`, `validateAbilityDefinition`, `createAbilityCaster`, `beginAbilityCast`, `interruptAbilityCast`, `stepAbilityCaster` — Cast-point / commit-frame / backswing state machine. Committed frames never cancel.
- `hashStringFnv1a(text)` — Fast deterministic 32-bit FNV-1a hex hash for replay and LAN desync checks.

### Contracts & Content Safety (`src/engine/anvil2d_contracts.mjs`)
- `createAttackFrameContract(spec)` — Freezes one authoritative record holding `commitFrame`, `activeStartFrame`, `activeEndFrame`, `totalFrames`, `shape`, and `telegraph`. Visuals and hitboxes read the same object, eliminating drift by construction.
- `validateProjectile6Beat(projKey, sheet)` — Rejects generic keys (`orb`, `bolt`, `ball`, `bullet`, `circle`, `placeholder`) and requires all 6 beats (`origin`, `formation`, `material`, `travel`, `contact`, `result`).
- `validateWeaponMetadata7Pt(meta)` — Requires all 7 weapon swing-truth points (`grip`, `tip`, `edgeDirection`, `swingPivot`, `bladeLeads`, `commitFrame`, `ewMirrorCheck`).
- `validateActorPackDefinition(packDef)` — Validates all declared projectile 6-beat sheets and optional 7-pt weapon metadata.
- `validateItemDefinitionWithPolicy(item, policy)` — Validates items using game-injected `allowedRarities` and `bannedTraits`.
- `createDefinitionRegistry({ schemaVersion, itemPolicy })` — Versioned runtime registry (`registerActor`, `registerItem`, `registerAttack`, `getActor`, `getItem`, `getAttack`, `counts`).
- `createPackBudgetTracker(maxLoadedPacks)` — Strict LRU stream/evict tracker bounding resident pack count.
- `ANVIL2D_16_SYSTEMS_MAP` — Canonical index of all 16 shipped engine systems.

---

## 2. Five-Minute Data-Only Boss Authoring Guide

Authoring a new boss requires **zero engine code edits**:

1. **Create a registry** configured with your game's policy:
   ```js
   import { createDefinitionRegistry } from './src/engine/index.mjs';

   const registry = createDefinitionRegistry({
     schemaVersion: 1,
     itemPolicy: { allowedRarities: ['Common', 'Relic'], bannedTraits: ['legacy_bad'] },
   });
   ```
2. **Register the boss pack** with specific projectile keys, full 6-beat sheets, and 7-pt weapon metadata:
   ```js
   const res = registry.registerActor({
     actorId: 'ember_moth',
     projectiles: { cindermoth_needle: { damage: 14 } },
     projectileDesignSheets: {
       cindermoth_needle: {
         origin: 'Forewing brass lantern nozzle',
         formation: 'Alternating 5-needle crescent',
         material: 'Spun ember-quartz filament',
         travel: 'Gentle sinusoidal glide outward',
         contact: 'Brittle crackle spark burst',
         result: 'Leaves brief glowing soot drift',
       },
     },
     weaponMetadata: {
       grip: [12, 18], tip: [48, 12], edgeDirection: 'forward',
       swingPivot: [14, 20], bladeLeads: true, commitFrame: 7, ewMirrorCheck: true,
     },
   });
   if (!res.ok) throw new Error(res.errors.join('; '));
   ```
3. **Register each attack contract** once so telegraph and hitbox share one frozen record:
   ```js
   registry.registerAttack({
     id: 'ember_moth_arc',
     commitFrame: 8,
     activeStartFrame: 8,
     activeEndFrame: 12,
     totalFrames: 20,
     shape: { kind: 'ring_arc', innerRadius: 40, outerRadius: 96, halfAngle: 0.6 },
   });
   ```
4. **Verify boundary compliance** by running `tests/anvil2d_boundary_and_galaga.test.mjs`.

---

## 3. Second-Game Proof (`src/games/secret_galaga/galaga_game.mjs`)

**Secret Starfield Arcade** (Galaga / Space Invaders remake) runs solely on `src/engine/index.mjs` with zero imports from `src/game/`. Automated tests enforce zero bleed tokens across both `src/engine/` and `src/games/secret_galaga/`.

---

## 4. Measured Performance Numbers (Headless Node Soak)

30 waves × 60 frames (`1,800` frames total) at `300` active projectiles peak:

| Metric | Before M2 Optimization | After M2 Optimization | Budget |
| --- | :---: | :---: | :---: |
| `avgSimMs` | `3.000 ms` | **`0.588 ms`** (-80.4%) | `3.000 ms` |
| `p95SimMs` | `5.435 ms` | **`1.260 ms`** (-76.8%) | `3.000 ms` |
| `p99SimMs` | `9.235 ms` | **`2.694 ms`** (-70.8%) | `3.000 ms` |
| `maxSimMs` | `35.421 ms` | **`11.851 ms`** (-66.5%) | `16.67 ms` |
| `heapDeltaMB` | `+1.53 MB` | **`+1.43 MB`** | Bounded |

*Note: Real-browser GPU render-pass soak numbers are distinct from headless Node simulation timings above and are verified separately.*

---

## 5. Modular Asset Pipeline & QA Tooling (FL-04 / FL-09 / FL-12)

- **Lore Factory GLB Ingest CLI**: `npm run lore:ingest -- --self-test` converts orthographic sprite sheets into beveled binary `.glb` meshes + lossless `.krecipe.json` drafts using `exportGeometryToGlbBuffer()`.
- **Global-Craft Biome Architecture GLBs**: `node scripts/tools/build_biome_architecture_glbs.mjs` deterministically builds the 5 canonical biome `.glb` props under `models/glb/props/` (`obsidian_dougong_pillar.glb`, `zimbabwe_chevron_monolith.glb`, `coricancha_crucible_pylon.glb`, `taprohm_marajoara_root_pier.glb`, `intihuatana_armillary_spire.glb`).
- **Deterministic Gameplay QA Capture CLI**: `npm run qa:capture -- --boss <id> --attack <A01..A07> --duration <sec> --seed <n> --mode <normal|diagnostic> --dry-run` emits deterministic `trace.json` parity metrics and captures rolling `latest.webm` + `sheet.png` when Playwright & `ffmpeg` are available.
- **Engine Boundary Guarantee**: Zero imports from `three`, DOM, or `src/game/` inside `src/engine/` (`engineLayerLeaks === 0`).

