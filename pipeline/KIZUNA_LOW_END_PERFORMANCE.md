# KIZUNA — Low-End & Weak Integrated-GPU Performance Proof

- **Date:** 2026-12-20
- **Frame Budget Target:** `16.67 ms` (60 Hz simulation + render)
- **Telemetry Sources:** `tests/kizuna_chrome_perf.test.mjs`, live 600-frame concurrent 3-boss stress benchmark (`frost`, `ronin`, `vespa`), and active runtime renderer static audits.

---

## 1. Active Runtime Rendering Invariants (`KIZUNA.html`)

Static verification across every active runtime renderer module used by `KIZUNA.html`:

| Module | `ctx.filter` | Per-Frame `shadowBlur` | `backdrop-filter` | Per-Frame Gradient Allocation | Caching Strategy |
|---|---:|---:|---:|---:|---|
| `src/game/title_citadel_scene.mjs` | `0` | `0` | `0` | `0` (`0` in live draw; prebaked once on resize) | Full offscreen atmospheric sky/Citadel monolith bake + light shafts |
| `src/game/arena_renderer.mjs` | `0` | `0` | `0` | `0` (only prebaked terrain & aura LUTs) | 5-biome + 3-secret static floor canvas cache + telegraph batching |
| `src/game/kpack_streamer.mjs` | `0` | `0` (only explicit reset `= 0`) | `0` | `0` | Bounded `128`-slot / `96 MB` OffscreenCanvas/bitmap RLE sprite cache |
| `src/game/hero_avatar_rig.mjs` | `0` | `0` | `0` | `0` | Prebaked body + socket layers with integer pixel blitting |
| `src/game/item_art_engine.mjs` | `0` | `0` | `0` | Cached per item seed/size | Stamp LRU cache for 233 bespoke Aura-OFF item renders |
| `src/game/ui_theme.css` | `0` | `0` | `0` | CSS solid dark-stone/brass surfaces | GPU-friendly hairline filigree SVGs; reduced-motion media & setting toggle |

> **Honest Scope Note:** `src/shared/kizuna_stage2_combat_2d.mjs` (a standalone Stage-2 sandbox helper not imported by `KIZUNA.html`) retains legacy linear gradients for offline calibration rendering. The live player runtime (`KIZUNA.html`) executes zero per-frame filters, blurs, backdrop-filters, or radial gradient reallocations.

---

## 2. Headless 60 Hz Simulation Stress Benchmark (Measured)

- **Scenario:** `600` consecutive 60 Hz frames with **3 active bosses simultaneously** (`frost`, `ronin`, `vespa`) firing canonical multi-stage projectiles, swept cones, and telegraphs:
  - **Mean frame tick (`avgMs`):** **`0.470 ms`**
  - **95th percentile (`p95Ms`):** **`0.854 ms`**
  - **99th percentile (`p99Ms`):** **`3.185 ms`**
- **Container Chromium Runbook (`docs/PERFORMANCE_SOAK_REPORT.md`):**
  - Wave 1 Combat HUD: `avgMs = 7.68 ms` (`p50 = 4.0 ms`), JS heap `77.63 MB`, cached bitmaps `98/128 (45.1/96 MB)`.
  - Wave 31 Finale: `avgMs = 7.33 ms`, JS heap `92.89 MB`, `0` missing assets.

---

## 3. External Hardware Gate Still Required

- **Physical Weak Integrated-GPU 30-Min Soak (Runbook B):** Headless SwiftShader / Linux container measurements verify CPU simulation and render-path discipline, not physical Intel UHD / Apple Silicon thermal throttling or compositor frame pacing over a 30-minute run. Must be executed externally before Gold Release (`G12`).
