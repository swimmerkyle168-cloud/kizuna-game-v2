# KIZUNA Performance Guide

## Runtime Budgets & Hot-Loop Rules

| Metric | Target | Current Enforced Mechanism |
| --- | --- | --- |
| Simulation Tick | Fixed `60 Hz` (`16.67 ms`) | Decoupled from visual-only hitstop micro-freeze |
| Frame Budget (Hardware GPU Target) | p95 `<= 16.6 ms` | Zero `ctx.filter`, zero `shadowBlur`, zero per-frame gradients in `arena_renderer.mjs` |
| Heap Allocation Discipline | Zero per-frame filter/sort churn | Zero `.filter(` in `combat_engine.mjs`; zero `drawActors.sort` in `arena_renderer.mjs`; pooled projectiles |
| Bitmap LRU Cache | `<= 48 MB`, `<= 128` bitmaps | `src/game/kpack_streamer.mjs` (`8.01 MB` / `69` bitmaps observed in Wave 10 soak, `0` evictions) |
| Cold-Frame Sync Raster Cap | `<= 3` bitmaps / `2.5 ms` per frame | Excess RLE chunks deferred to `flushRasterQueue`; secondary `trailRle` uses `{ allowSync: false }` |
| Profiler Overhead | Minimal, typed ring buffers | `src/game/engine_profiler_insights.mjs` (120-frame Float64 ring buffer + 64-entry trace ring, HUD default OFF) |

## Measured Evidence (Headless Software Skia — NOT Hardware GPU)

| Checkpoint | Measurement | Source |
| --- | --- | --- |
| Wave 10 Cold Raster Spike | Cut **63.8%**: `7,542.2 ms -> 2,730.7 ms` | `docs/PERFORMANCE_SOAK_REPORT.md` |
| Frost A04 / A05 / A06 Worst Frame | `33.5 ms` / `5.7 ms` / `6.9 ms` | `docs/PERFORMANCE_SOAK_REPORT.md` |
| 40 Descent Runs Worst Frame | `41.9 ms` (`< 50 ms` software gate) | `docs/PLAYER_100RUN_QC_REPORT.md` |
| Live `F3` HUD (`?autostart=1`) | Avg `5.525 ms`, p95 `13.3 ms` | Live Chromium check (2026-12-20) |
| 4P LAN Delta Bandwidth | **`-72.17%`** vs full snapshots | `docs/LAN_VERIFICATION_REPORT.md` |

## Pending External Performance Proof

Software Skia numbers validate allocation discipline and cold-raster pacing, but **cannot prove locked 60 FPS across a 15-minute Wave 1–34 run on consumer integrated GPUs** (`CMP-18`). Run the `F3` profiler HUD on target Intel/AMD/Apple laptops before public gold sign-off.
