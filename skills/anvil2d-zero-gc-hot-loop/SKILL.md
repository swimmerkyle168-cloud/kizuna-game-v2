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
1. **Core Timing & Determinism (`src/engine/anvil2d_core.mjs`):**
   - Implement `createDeterministicStream(seed)` (Mulberry32) and `hashStringFnv1a(str)` for stream derivation and FNV-1a state hashing.
   - Implement `createEngineClock(fixedDt = 1/60, maxSteps = 8)` and `createFrameProfiler(120)` backed by a `Float32Array` ring buffer.
   - Implement `createSpatialHashGrid(cellSize = 96)` with integer cell keys `((cx + 2048) << 12) | ((cy + 2048) & 0xfff)`.
2. **SoA Pools & Scratch Buffers (`src/engine/lean_primitives.mjs` & `src/engine/modifier_stack.mjs`):**
   - Allocate fixed-capacity `Float32Array`/`Int32Array`/`Uint8Array` pools for projectiles, particles, modifiers (with bitmask `stateMask`), and hierarchical transforms (iterative ancestor stack).
   - Provide reusable module-level scratch objects (`_outScratch`, `_optsScratch`) passed into hot math and rendering helpers.
3. **Wire the Main Loop:**
   - Measure `frameDeltaMs`, update honest worst-frame telemetry, and compute dynamic effect cull level (`0 | 1 | 2`).
   - Poll inputs into a fixed input buffer.
   - Call `clock.advance(Math.min(0.05, frameDeltaMs / 1000), fixedStep)`.
   - Submit render commands, then drain background streaming/raster queues only when elapsed frame time `< 11 ms` (capped at `<= 2.0 ms`).
4. **Automated Budget Gate (`scripts/check_lean_budgets.mjs`):**
   - Assert zero engine layer leaks, zero forbidden Canvas2D stalls, `0` net hot-loop heap growth over 60 simulated ticks, monomorphic object shapes, and flat-ID table round-trip integrity.

## Anti-Patterns & Pitfalls Solved
- **Using `Math.random()` inside combat or VFX:** Breaks replay determinism and causes visual toggles to change combat rolls.
- **String keys (`"${cx},${cy}"`) in spatial hashes:** Triggers thousands of short-lived string allocations per second and GC pauses.
- **Global `hitstop` pausing the simulation clock:** Desyncs multiplayer timers and projectile lifecycles; freeze only the impacted entity's visual/local tick counter (`entityHitstopFrames`) instead.
- **Filtering out `>= 250 ms` frame spikes from telemetry:** Masks shader compilation and synchronous sprite rasterization hitches.
