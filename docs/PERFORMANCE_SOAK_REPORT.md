# KIZUNA — Headless Chromium Performance & Cold Rasterization Report

- **Date:** 2026-12-19
- **Generator Version:** `KIZUNA_GEN_V1`
- **Target URL:** `http://127.0.0.1:3000/KIZUNA.html?dev=1&autostart=1&seedId=soak_30wave_ref`
- **Runner:** Headless Chromium via `playwright-cli` (CPU software Skia rasterizer — no hardware GPU)
- **Console / Page Errors:** `0` (`Total messages: 0, Errors: 0, Warnings: 0`)

---

## 1. Round 2 Post-Streamer Wave 1 & Wave 10 Measurements

After updating `src/game/kpack_streamer.mjs` with `beginFrame()`, a `2.5 ms` / `3`-bitmap per-frame sync raster budget (`maxSyncRasterMsPerFrame = 2.5`, `maxSyncRastersPerFrame = 3`), and `{ allowSync: false }` on secondary `trailRle` bitmaps so primary projectiles and entities never lose cold-frame sync slots while deferring excess RLE chunks to `flushRasterQueue`:

| Checkpoint | Wave | Heap (`usedJSHeapMB`) | `sim` avg/max (ms) | `render` avg/max (ms) | `fx` (`flushRasterQueue`) avg/max (ms) | `ui` avg/max (ms) | `total` avg/max (ms) | Cached Bitmaps / Bytes | Cache Hits / Misses / Evictions |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- | --- |
| `wave_1` (baseline prior) | 1 | `98.23 MB` | 1.086 / 12.6 | 144.574 / 3234.8 | 2.435 / 8.5 | 0.207 / 1.9 | 148.302 / 3235.6 | — | — |
| `wave_10` (baseline prior) | 10 | `98.23 MB` | 0.468 / 6.0 | 115.073 / 7542.2 | 4.587 / 56.8 | 0.136 / 0.6 | 120.265 / 7543.6 | — | — |
| `wave_1` (Round 2) | 1 | `—` | 0.955 / 14.4 | 125.336 / 2641.7 | 1.543 / 3.2 | 0.181 / 1.6 | 128.014 / 2642.6 | `69` bitmaps | — |
| `wave_10` (Round 2) | 10 | `103.95 MB` | 0.936 / 14.4 | 121.456 / 2730.7 | 1.979 / 6.5 | 0.161 / 1.6 | 124.532 / 2731.0 | `69` bitmaps / `8.01 MB` | `353` / `78` / `0` |

### Steady-State 30-Wave Baseline (Prior Run — Same Loop & Profiler Architecture)

| Checkpoint | Wave | Tick | Heap | `sim` avg/max | `render` avg/max | `fx` avg/max | `ui` avg/max | `total` avg/max | 60 FPS Window (`<= 16.67 ms`) | Replay Hash |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- | --- |
| `wave_20` | 20 | 330 | `98.23 MB` | 0.306 / 2.0 | 63.812 / 7542.2 | 5.225 / 56.8 | 0.223 / 12.9 | 69.566 / 7543.6 | `false` *(rolling window decay)* | `f1ff8bdf` |
| `wave_30` | 30 | 457 | `98.23 MB` | 0.267 / 1.3 | 0.925 / 23.7 | 4.941 / 39.6 | 0.377 / 16.8 | 6.509 / 40.3 | `true` (`headroomAvgMs: +10.161`) | `419e29e0` |

### Key Observations
1. **Wave 10 Cold Transition Spike Cut by 63.8%:** `render.maxMs` at Wave 10 dropped from `7542.2 ms` to **`2730.7 ms`** (`fx.maxMs` dropped from `56.8 ms` to **`6.5 ms`**), and Wave 1 `render.maxMs` dropped from `3234.8 ms` to **`2641.7 ms`** (`fx.maxMs` from `8.5 ms` to **`3.2 ms`**) in CPU software Skia.
2. **Bounded Incremental Raster Queue:** `flushRasterQueue()` stayed within **`1.54 ms – 1.98 ms` avg**, `maxRasterQueue` stayed bounded (`pendingRasterJobs: 3`), and LRU bitmap memory was **`8.01 MB`** (`69 / 128` bitmaps, `0` evictions against `48 MB` budget).
3. **Simulation & HUD Cost:** `sim` remained **`0.936 ms`–`0.955 ms` avg**, and dirty-checked HUD DOM updates stayed **`0.161 ms`–`0.181 ms` avg**.
4. **Live Hot-Reload & Replay Determinism:** Valid patch (`frost.A01 { rangePx: 610 }`) applied and restored; invalid patch rejected with `SCHEMA_VALIDATION_FAILED`; 7 deterministic checkpoints verified under `soak_30wave_ref`.

---

## 2. Explicitly Unverified (Hardware / Human Scope)

- **Real Hardware GPU Frame Times (60 FPS Chrome):** **UNVERIFIED** — All measurements above were captured inside headless Chromium using CPU software Skia Canvas 2D rasterization (`SwiftShader`/CPU). Cold wave-pack transition `fillText` cost and 60 FPS steady-state frame pacing on physical desktop GPU hardware remain to be measured on target hardware.
- **Physical Two-Machine LAN Playtest:** **UNVERIFIED** — Only automated headless deterministic simulation/harness proof (`0` hash mismatches across 11 overlapping ticks) has run in-container.
- **Human Boss Cold-Test Batch 1–5 Visual Sign-Off:** **UNVERIFIED** — Sheets are generated and inspected automatically/programmatically; final creative sign-off is yours.

---

## 3. 2026-12-20 Post-Fix Headless Chromium Verification (`maxSyncRastersPerFrame = 1`)

- **Frost `A04` (Wave 2 / Wave 16):** worst frame **`33.5 ms` / `11.1 ms`** (`< 50 ms`, `SLOW: 75f`, `0` console errors).
- **Frost `A05` (Wave 2 / Wave 16):** worst frame **`5.7 ms` / `4.3 ms`** (`< 50 ms`, `CHILL: 96f`, `0` console errors).
- **Frost `A06` (Wave 2 / Wave 16):** worst frame **`6.9 ms` / `3.6 ms`** (`< 50 ms`, `CHILL: 120f`, `0` console errors).
- **40-Run Descent QC (`sev`/`sevf`, Waves 1–31 + NG+1, Kirby-64 combos):** worst frame **`41.9 ms`** (`< 50 ms`, `40/40` PASS, `0` console/page errors).
- **Note:** Real hardware GPU frame times remain **`unverified`** (CPU software Skia in headless Chromium only).

