# HYDROGEN KIZUNA Game Logic & Architecture Handoff

**Generated:** 2026-12-16  
**Status:** Code-Verified Read-Only Technical Disclosure (Zero production code altered)  
**Target:** Hydrogen Engineering Team migrating or hardening KIZUNA Complete Edition.

---

## 1. Ground-Truth Architecture Summary

Do **not** assume KIZUNA is a 3D physics/skeleton-driven combat engine or a full multiplayer game today. Here is the exact executable baseline:

1. **Runtime Stack:** Vanilla ES-module JavaScript + Canvas2D (`1280×760`, 60 Hz fixed timestep, max 4 substeps/frame) served by Express (`server.js`, port 3000). Playable entry point is `/play` (`/KIZUNA.html`); `/` routes to the Three.js Character/Item Forge (`KIZUNA_CHARACTER_FORGE.html`).
2. **Asset Format:** 29 pre-baked sparse-RLE ASCII `.kpack.json` bundles totaling **347.71 MB** (`scripts/build_kpack_runtime.mjs` -> `models/pack/`), streamed via `KpackStreamer` (LRU cap: 128 bitmaps, 48 MB, max 3 boss packs, 4 ms incremental raster queue).
3. **Persistence:** Local-first `localStorage['KIZUNA_PLAYABLE_SAVE_V2']` (schema v3) + optional manual Firebase Auth/Firestore backup (`/users/{uid}/saves/primary`, currently stuck on schema v2). **Zero SQL database exists.**
4. **Protected Immutable Assets (Do NOT overwrite or regenerate):**
   - `KIZUNA_Complete_Edition.html`
   - `models/source/frost/frost_full_body_ascii_golden_v1.json`
   - `KIZUNA_CREATOR_SANDBOX.html` & `kizuna-2-handoff/KIZUNA_CREATOR_SANDBOX.html`
   - `kizuna-2-handoff/scripts/lib/kizuna_items_db_233.mjs`
   - Protected combat benchmarks: `ronin`, `brinebeard`, `frost`, `lina_reverse`, `vespa`, `moonhowl`.

---

## 2. Authoritative Rules Already Implemented vs Broken

### Working Rules (Preserve)
- **31 Main Levels + 3 Optional Secret Levels (Max 34):** `createRunSchedule(seed, ngPlusLevel)` selects 15 distinct regular bosses for Levels 1–15, 15 distinct regular bosses for Levels 16–30 with `bossAppearanceCount[id] < 2` (max 1 per rotation, max 2 across run), and always spawns `pip` + `pop` at Level 31.
- **Shop After Every Level:** `handleWaveVictoryStep()` always opens the Shop after every main level (1–30) and after every secret level, returning to `pendingNextMainLevel` after secrets.
- **Equipment Slots (1 Neck + 2 Arms):** `economy.equipped = { neck, leftArm, rightArm }` with v2 migration, dual-wielding weapons or shields, and 3-piece set checks.
- **Cross-Run Stash Stat Preservation:** `sanitizeStashItem()` preserves full rolled affixes, traits, base damage, implicit, stars, and spells across save/load and extraction (max 3/run, vault cap 60, unlocked on victory).
- **NG+ Entry & Escalation Thresholds:** `getAvailableBossAttacks()` enforces `A01–A05` (L1–15 NG), `A01–A06` (L16–31 NG), and `A01–A07` (NG+1+). Title NG+ launch and Victory NG+ carry-over work.

### Critical Defects Hydrogen Must Fix First (In Exact Dependency Order)

1. **Fix `castTargetX`/`castTargetY` Stale-Lock Desync (`DEF-001`):**
   - In `src/game/boss_director.mjs:stepBossDirector()` (L2254–2258), update `boss.castTargetX = p.x; boss.castTargetY = p.y;` during `castTick < castLockTick` (and clamp to arena) so released zones match the exact point where `trackPlayer: true` telegraphs locked!
2. **Couple Active Melee Hitboxes to Live Boss Displacement & Weapon Sweep (`DEF-002`, `DEF-005`):**
   - Stop calling `buildAuthoritativeAttackEnvelope()` once at `frameIdx: 8` for only 2 bosses. Either translate melee capsule hitboxes with boss `chargeActive` motion or derive both boss displacement and active hitbox per tick from one shared attack timeline, and clamp all radial/ring projectile `maxRangePx` to `<= telegraphRadius` (`DEF-008`).
   - Fix `extractKpackAttackEnvelope()` (`kpack_streamer.mjs` L967) to measure horizontal/forward extension delta from frame-0 neutral hold rather than raw `Math.hypot(tipDx, tipDy)` (which currently reports `activeWindow = 0..15` on every boss and `0px` on Frost).
   - Replace self-referential `computeSpatialAlignmentMetrics()` with a live runtime verification harness that steps `boss_director.mjs` + `combat_engine.mjs` and compares actual spawned hitboxes/projectiles against weapon trajectories.
3. **Remove `EXCEL_TBD_BOSS_SLOTS` Locks & Close Boss Pool Gaps (`DEF-004`, `DEF-006`, `DEF-007`):**
   - Remove `porkking`, `hollowwarden`, `indie`, `storm` locks from `EXCEL_TBD_BOSS_SLOTS` once verified.
   - Resolve `hollowwarden` placement (currently excluded from `REGULAR_24_BOSS_IDS` AND absent from `SECRET_BOSS_IDS`).
   - Replace `GENERIC_ATTACK_DECK` for `forge_crimson_hornet`, `forge_broodmother_widow`, `forge_scarab_juggernaut`, `gatekeeper`, and `storm`, and implement explicit handlers for the 27 canonical `effectKind`s currently falling through to generic loops (including Conductor `loopAmp` sine waves, Dreadnought/Starweaver beams, and Isoka A03 true orbit + A06 line telegraph).
4. **Build Missing `core_secrets.kpack.json` & Fix 2.5D Depth/Scale (`DEF-003`, `DEF-009`, `DEF-013`):**
   - Add `core_secrets.kpack.json` generation to `scripts/build_kpack_runtime.mjs` so Gatekeeper, 5 Signs, 5 Feathers, 3 Stones, Butcher's Seal, and 8 Drop Skill pickups/projectiles stop 404ing into primitive circles.
   - Replace separate Layer 8 (Hero) / Layer 9 (Enemies) loops in `arena_renderer.mjs` with a single `footY`-sorted render list, and render `en.liftY` elevation for leap-slam bosses (`wobble` A04).
   - Normalize boss scale factors so Frost (`118px`) and the 3 insect bosses (`80–108px`) tower properly over Sev (`110.6px`), and eliminate neutral->attack height pops (`honeybear +26.4px`, `hollowwarden +46.9px`).
5. **Upgrade Firebase Cloud Save & `firestore.rules` to Schema v3 (`DEF-010`, `DEF-017`):**
   - Sync `buildCloudSaveDocument()` (`cloud_save.mjs`) and `firestore.rules` allowlists to preserve v3 `stats.{highestClearedNgPlus,ngPlusClears}`, `secrets.porkKingCleared`, and `activeRun.{mainLevelIndex,mainLevelsCompleted,secretLevelsCompleted,totalLevelsCompleted,ngPlus,runSeed,schedule,bossAppearanceCount}`.
   - Move run-scoped secret progress (`porkKingCleared`, `signsCollected`, `stones`) into per-run director state so NG+ runs can replay secret levels cleanly.
6. **Complete Combat Statuses, Affixes, Loop Timing, and Co-op Wiring (`DEF-011`, `DEF-012`, `DEF-015`, `DEF-016`):**
   - Implement `PUSH`, `PULL`, and `POISON` in `applyStatusToPlayer()`.
   - Wire `stats.thorns`, `stats.dashChargeMax` (multi-charge dash), and `knockback`/`stun`/`slowhit` affixes.
   - Move `waveClearPendingFrames` inside the 60 Hz fixed-step loop and move DOM HUD mutations outside the catch-up `while` loop.
   - If building live Co-op PvE in Hydrogen, expand `CoopPveSessionManager` beyond schedule/attack-selection metadata to authoritative multi-player entity/HP/input state and wire `CoopPveClientSync` into the client shell.

---

## 3. Companion Audit Artifacts in This Repository

- `/pipeline/KIZUNA_ACTUAL_GAME_ARCHITECTURE.md` — Full subsystem ownership matrix, initialization, loop, asset pipeline, storage/Firebase/SQL/co-op audit
- `/pipeline/KIZUNA_RUNTIME_EXECUTION_TRACE.json` — Machine-readable entry points, 60 Hz step order, 14 render layers, empirical pixel heights
- `/pipeline/KIZUNA_ATTACK_MOTION_LOGIC.md` — Visual vs parametric combat pipelines, 9 shared motion defects, deep dives on Ronin, Brinebeard, King Wobble, Honeybear, Isoka, Conductor, and Sev/SevF
- `/pipeline/KIZUNA_PROJECTILE_TELEGRAPH_COLLISION_TRACE.json` — Projectile pool, telegraph lifecycle, collision/graze math, and 5 critical telegraph mismatches
- `/pipeline/KIZUNA_LEVEL_PROGRESSION_TRACE.json` — 31+3 rotation, appearance caps, NG+, and progression defects
- `/pipeline/KIZUNA_SECRET_LEVEL_TRACE.json` — Pork King, Gatekeeper/Jamina Lore, and Storm Sovereign trigger/encounter audit
- `/pipeline/KIZUNA_ITEM_SYSTEM_TRACE.json` — 233-item DB, Neck+2 Arms, affix wiring, Stash, and `item_art_engine.mjs` IoU reality
- `/pipeline/KIZUNA_RUNTIME_DEFECT_REGISTER.json` — Complete 19-defect severity register (`DEF-001` through `DEF-019`)
- `/pipeline/KIZUNA_CRITICAL_PATH.json` — Updated PERT/CPM remediation graph (`CP-01` through `CP-08`)
