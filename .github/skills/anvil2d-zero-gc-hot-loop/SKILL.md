---
name: anvil2d-zero-gc-hot-loop
description: Engineer the game-agnostic 60 Hz deterministic src/engine/ kernel with isolated Mulberry32 PRNG streams, SoA typed-array pools, hard memory/frame budgets, and second-game cartridge-era reuse.
---

# Anvil2D Zero-GC Deterministic Hot Loop & Engine Isolation

> **Canonical Scope:** Owns pure `src/engine/` kernel determinism, memory budgets, cartridge-era reuse isolation, and hot-loop performance telemetry (`docs/ARCHITECTURE.md`).

## Triggers
- Modifying `src/engine/anvil2d_core.mjs`, `src/engine/lean_primitives.mjs`, `src/engine/modifier_stack.mjs`, frame profiling, fixed-timestep clocks, or testing standalone 2nd-game engine independence.

## Core Workflow
1. **Enforce Strict Engine Boundary:** Keep `src/engine/` zero-import clean from `src/game/`, `src/forge/`, and KIZUNA identifiers; prove portability via `tests/reusable_engine_future_game.test.mjs` and standalone 2nd-game export.
2. **Isolate Deterministic Sub-Streams:** Derive dedicated `Mulberry32` + FNV-1a PRNG streams (`drops`, `combat`, `ai`, `fx`) so toggles or VFX rolls never alter gameplay outcomes.
3. **Pre-Allocate SoA & Scratch Memory:** Initialize typed-array pools (`Float32Array`, `Int32Array`, `Uint8Array`), integer-keyed `createSpatialHashGrid`, and module-level scratch structs before frame 1.
4. **Enforce 60 Hz Loop & Honest Telemetry:** Step at `fixedDt = 1/60` (`dt <= 0.05 s`, `maxSteps = 8`); drain background queues only when frame `< 11 ms` (`<= 2.0 ms`); never strip `>= 250 ms` spikes from `createFrameProfiler`.

## Non-Duplicated Invariants & Budgets
- Zero `{}` / `[]` allocations inside `step*()` or `render*()`; zero `ctx.filter`, `ctx.shadowBlur`, or `ctx.getImageData()` in hot loops.
- Separate visual entity hitstop counters (`entityHitstopFrames`) from the global `60 Hz` clock.
- Enforce `scripts/check_lean_budgets.mjs` (`0` net heap growth/60 ticks, monomorphic shapes, flat-ID table integrity, zero engine-to-game leaks).

## Failure Modes & Output Contract
- **Failure Modes:** `Math.random()` in combat/drops; string `"x,y"` spatial hash keys causing GC churn; hiding shader compile spikes in telemetry; KIZUNA imports leaking into `src/engine/`.
- **Output / Checkpoint Contract:** Report `HEAP_DELTA_BYTES | ENGINE_IMPORTS | BUDGET_GATES | P95_FRAME_MS`, verify via `node scripts/check_lean_budgets.mjs` and `node --test tests/reusable_engine_future_game.test.mjs tests/lean_systems_and_parity.test.mjs`.
