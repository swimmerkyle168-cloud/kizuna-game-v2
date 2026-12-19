# KIZUNA — Six Engine Founders Review & Lean Systems Adoption Audit

- **Date:** 2026-12-19
- **Generator Version:** `KIZUNA_GEN_V1`
- **Canonical Verification Commands:** `node scripts/check_lean_budgets.mjs`, `node scripts/audit_full_boss_roster_parity.mjs`, `node scripts/verify_boss_telegraph_unity.mjs`, `node --test --test-concurrency=1 tests/*.test.mjs`

---

## 1. Six Engine Founders Audit Summary & Reconciled Decisions

Each founding engine perspective audited KIZUNA's live requirements: dense ASCII rendering, 30-boss / 210-slot telegraph = hitbox unity, elite-quota descent, pure RNG + curated seeds, 4-player LAN co-op, 60 FPS Chrome budget, and solo-creator maintainability.

| Founder Seat | Primary Failure Mode Flagged | Mistake Explicitly Avoided | Reconciled Engineering Action |
| --- | --- | --- | --- |
| **Unreal (Pipeline & Authoring)** | Unvalidated boss specs drifting across HTML/MJS copies; cold runtime recomputation | Splitting tools into separate standalone repo or premature heavy editor suite | Enforced single canonical catalog (`src/game/boss_attack_catalog.mjs`), flat-ID cooker `cookFlatIdTable()`, build-time `bake_lean_assets.mjs`, and schema-validated live hot-reload with rollback |
| **Unity (Component & Iteration Speed)** | V8 hidden-class polymorphism (`undefined` / `null` transitions on projectile & hitbox pools) and per-frame `.filter()`/`.sort()` | Premature archetype-ECS rewrite of working `src/game/` loops | Added missing `bungeeFixedSign: 0` + 11 hitbox pool fields, stabilized string/NaN fields, scrubbed `arena_renderer.mjs`/`combat_engine.mjs`/`KIZUNA.html` allocations, and wired `createMonomorphicShapeVerifier()` |
| **id Tech (Determinism & Minimalism)** | Coupled fixed-step clock (`accumSec`) + shared RNG rolling FX/Shop into Combat state; unbudgeted runtime bloat | Assembly tricks, `eval`, or `SharedArrayBuffer`/`OffscreenCanvas` thread complexity | Wired `createEngineClock()`, separated `createSeededRngStreams` (`drops`, `bossDraw`, `shop`, `combat`, `ai`, `fx`), replay recorder/hash checkpoints, and hard `check_lean_budgets.mjs` fail gates |
| **Source (Live Content Longevity)** | Content-pack or balance tweaks breaking saved runs or benchmark SHA-256 locks | Mutating `kizuna-2-handoff` legacy locked banks or deleting calibration assets unapproved | Locked `GENERATOR_VERSION` + schema-versioned RLE save snapshots (`RLE1:`), protected `pipeline/approved_protected_locks.json` + 6 benchmark boss packs across every gate |
| **Godot (Small-Team Craft)** | Game identifiers leaking into reusable engine modules; runaway multi-file abstractions | Over-abstracted DI containers or bloated plug-in trees one person cannot hold in their head | Enforced `src/engine/` clean separation (`0` game/shared imports verified by CI gate; `49.2 KB` engine core) and plain inspectable JS modules |
| **Blizzard / Riot (Ability & Telegraph Discipline)** | Telegraph geometry diverging from swept-melee/projectile hitbox contact or hidden cast-point lag; audio alerts buried in SFX | Rollback netcode (GGPO) complexity for 4-player PvE boss co-op | Unified telegraph-to-hitbox mathematical oracle (`verify_boss_telegraph_unity.mjs`: **210/210 slots PASS**), generated **Boss Cold-Test Batch 1**, and added boss telegraph audio sidechain ducking (`0.55` / `0.32`) |

---

## 2. Ranked 12 Lean Systems Disposition

| # | Lean System Item | Status | Verification Evidence |
| --- | --- | --- | --- |
| 1 | **Cell-grid tilemap, glyph atlas, dirty-cell diff, row batching** | **Built & Verified** | `src/engine/lean_primitives.mjs` (`createCellGridRenderer`), contiguous row run batching & explicit `invalidateAtlas()`; tested in `tests/lean_systems_and_parity.test.mjs #1` |
| 2 | **SoA typed arrays, object pools, zero-alloc hot loop** | **Already Present + Built & Verified** | Pre-allocated pools upgraded with `createSoaProjectilePool`, `createSoaParticlePool`, `createMonomorphicShapeVerifier()` (`0` projectile/hitbox/player shape violations over 600 combat frames & 30 Chromium waves); `.filter()` / `drawActors.sort()` scrubbed |
| 3 | **Single-source schema-validated definitions cooked to flat ID tables** | **Already Present + Built & Verified** | `CANONICAL_BOSS_ATTACK_SPECS` (210 slots) & `MASTER_233_ITEMS_CATALOG` (233 items) cooked & round-trip checked via `cookFlatIdTable()` in `check_lean_budgets.mjs` + schema-validated live hot-reload |
| 4 | **Fixed timestep, seeded RNG per system, input recording, state hash** | **Built & Verified** | `createEngineClock()`, 6 isolated RNG streams (`drops`, `bossDraw`, `shop`, `combat`, `ai`, `fx`), `createReplayRecorder`/`createReplayPlayer`, FNV-1a `computeSimStateHash()`, and `CURATED_SEEDS` verified in test #3 |
| 5 | **Host-authoritative LAN snapshots with interpolation, delta & interest management** | **Built & Verified** | `LanMultiplayerHub` + `computeDeltaSnapshot`/`applyDeltaSnapshot` + `900 px` spatial interest culling; verified in 621-tick 4P WebSocket soak (`0 / 360` hash mismatches, **`-72.17%` bytes**: `1,384,856 B` → `385,422 B`) |
| 6 | **Budgets as automated gates that fail the build** | **Built & Verified** | `scripts/check_lean_budgets.mjs` enforces 10 hard budgets (`workspaceMB <= 1100`, `runtimeCodeMB <= 1.6`, `totalSrcMB <= 5.2`, `0` engine layer leaks, `0` removed-system residue, `0 ctx.filter/shadowBlur`, CMP-22 locks, cooked schemas) |
| 7 | **Bake at build time with explicit invalidation** | **Built & Verified** | `scripts/bake_lean_assets.mjs` generates `/models/baked/lean_bake_manifest.json` (`102.5 KB`, SHA-256 hashed) + `210` telegraph shapes + `512`-entry trig LUT + `.br` Brotli sidecars (`server.js` negotiates `Content-Encoding: br`: `7.46 MB` → `1.24 MB` on `boss_frost.kpack.json`) |
| 8 | **Compression-oriented engine extraction (2nd-game test)** | **Already Present + Verified** | `src/engine/` (`49.2 KB`) has `0` imports or identifiers referencing `game/` or `shared/`, enforced by automated CI check #4 |
| 9 | **Data layout, delta encoding, RLE saves & audio ducking** | **Built & Verified** | `encodeRleString`/`decodeRleString` (`RLE1:` compact exports verified round-trip), LAN delta codec, and `KizunaAudioEngine` boss/OHK sidechain ducking (`0.55` / `0.32`) |
| 10 | **HUD DOM dirty-checking & live frame budget profiler** | **Built & Verified** | `setTextCached`/`setHtmlCached`/`setStyleCached` in `KIZUNA.html` + `createFrameProfiler()` reporting `sim`, `render`, `fx`, `ui`, `network`, `total` headroom (`0.267 ms` sim, `0.377 ms` UI, `6.509 ms` total at Wave 30) |
| 11 | **Curated seed library & generator versioning** | **Built & Verified** | `src/game/curated_seeds.mjs` (`KIZUNA_GEN_V1`, 6 curated seeds including `soak_30wave_ref`) signature-locked in `check_lean_budgets.mjs` |
| 12 | **Single-step debug, schema hot-reload, monomorphic shape discipline** | **Built & Verified** | `__KIZUNA_LEAN_API__` (`setTimeScale`, `stepFrames`, `hotReloadBossAttack`, `restoreHotReloadSnapshot`, `getShapeReport`), verified live in Chromium (`SCHEMA_VALIDATION_FAILED` auto-rollback + `0` shape violations) |

### Explicitly Rejected Systems (Clean-Room Discipline)
- Custom assembly micro-tricks, `eval` dynamic codegen, or custom embedded scripting languages (Lua / Forth / Lisp).
- Archetype ECS full rewrite of functional domain modules (`combat_engine.mjs`, `boss_director.mjs`).
- Fiber/job systems, `SharedArrayBuffer` / `OffscreenCanvas` Web Workers (avoids COOP/COEP header fragility and main-thread latency win < complexity cost).
- GGPO rollback netcode (host-authoritative PvE snapshots are simpler, cheat-resistant, and measured `0` hash desyncs across 4 sockets).
- Custom LZ/Huffman compressors (native Brotli `.br` + Gzip sidecars + `RLE1:` cover HTTP & save footprints without maintenance burden).
- Bit-packed binary authoring files, feature-flag sprawl, multi-repo split, or Service Worker caching complexity targeting Steam/desktop wrappers.

---

## 3. Measurable Before / After Summary

| Metric | Measured Result | Evidence Source |
| --- | --- | --- |
| Workspace Disk Usage (`walk` excl. `.git`/`node_modules`) | `1,010.07 MB` (`<= 1,100 MB` budget) | `check_lean_budgets.mjs` |
| Core Engine Bundle (`src/engine/`) | `49.2 KB` (`0` game leaks) | `check_lean_budgets.mjs` |
| Runtime Code Footprint (`src/engine+game + KIZUNA.html + server.js`) | `1.33 MB` (`<= 1.6 MB` budget) | `check_lean_budgets.mjs` |
| `boss_frost.kpack.json` HTTP Transfer (Brotli `.br`) | `7,459,914 B` → `1,242,934 B` (`-83.3%`) | `curl -H "Accept-Encoding: br"` against `server.js` |
| LAN Snapshot Bandwidth (621 ticks, 4 WS players) | `1,384,856 B` raw → `385,422 B` wire (`-72.17%`) | `docs/LAN_VERIFICATION_REPORT.md` |
| Headless Chromium Heap (`wave_1` → `wave_30`) | `98.23 MB` flat (`+0.00 MB` drift, `0` console errors) | `docs/PERFORMANCE_SOAK_REPORT.md` |
| 30-Boss / 210-Slot Telegraph = Hitbox Parity | `210 / 210` PASS (`0` failures) | `pipeline/cold_test_batch1/unity_30boss_report.json` |
| Boss Cold-Test Batch 1 (Hardest 6) | Generated & sprite-verified (`pip`, `pop`, `starweaver`, `timeoracle`, `conductor`, `forge_broodmother_widow`) | `pipeline/cold_test_batch1/*_cold_sheet.png` |

---

## 4. Explicitly Unverified List (Zero Overclaiming)

1. **Physical Desktop Hardware GPU 30-Wave 60 FPS Playtest:** **UNVERIFIED** (headless Chromium software Canvas showed `6.509 ms` steady avg at Wave 30, plus single-frame `3.2s`–`7.5s` cold wave-pack rasterization spikes at Wave 1/10 that need physical hardware profiling).
2. **Physical Two-Machine Wi-Fi / LAN Playtest:** **UNVERIFIED** (`621`-tick soak passed on localhost `127.0.0.1` loopback with 4 real `ws` clients; real cross-host RF latency/NAT remains untested).
3. **Human Tissue Test & Visual Sign-Off:** **UNVERIFIED** (awaiting creator visual inspection of Batch 1 sheets `pipeline/cold_test_batch1/*_cold_sheet.png` and Batch 2–5 generation).

---

## 5. Creator Decisions Queue

1. **Duplicate File Cleanup Approval:** Confirm deletion of legacy duplicate `kizuna-2-handoff/scripts/lib/kizuna_items_db_233.mjs` (currently flagged `PENDING_CLEANUP_DUPLICATE` warning in `check_lean_budgets.mjs`; canonical file is `src/shared/kizuna_items_db_233.mjs`).
2. **Boss Cold-Test Batch 1 Visual Sign-Off:** Review the 6 hardest-boss sheets in `pipeline/cold_test_batch1/` (`pip`, `pop`, `starweaver`, `timeoracle`, `conductor`, `forge_broodmother_widow`) and approve Batch 2 selection.
3. **`CMP-02` Firestore Rules Hold:** Remains **ON HOLD** pending explicit deploy clearance.
4. **`EXCEL_SLOT_TBD` Deferred Slots:** `storm`, `porkking`, `hollowwarden`, and `indie.A06` remain **DEFERRED** pending canonical spec sign-off.
