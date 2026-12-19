# KIZUNA COMPLETE EDITION — AAA STUDIO PRODUCTION PREMORTEM

- **Audit Mode:** Read-Only Verification Checkpoint (Zero production code, artwork, server, or Firebase rules modified)
- **Generated:** 2026-12-18T07:05:00Z
- **Verdict if Launched Tomorrow:** **FAILS AT LAUNCH (`NO_GO`)**
- **Overall Production Readiness:** **~58% Complete** (Core loop, loot DB, and local persistence are strong, but **10 P0 blockers** and **13 P1 blockers** prevent a shippable commercial launch)

---

## 1. Executive Classification Summary

Using strict evidence-based studio gates (no passing test treated as proof of visual or browser readiness):

| Classification | Count | Systems |
|---|---:|---|
| `PRODUCTION_READY` | 1 | Local Save & Recovery (`src/game/save_codex.mjs` v3 + `KIZUNA_RECOVERY_SNAPSHOT_V2`) |
| `REQUIRES_CREATOR_APPROVAL` | 3 | Boss Spatial Contract (`attack_spatial_contract.mjs` Wave 1), Sev/SevF Wave 1 Avatars (`core_heroes.kpack.json`), 233 Item Art Craftsmanship (`item_art_engine.mjs`) |
| `PARTIAL_NEEDS_INTEGRATION` | 8 | Core Combat Loop (`combat_engine.mjs`), UI/UX & Settings (`KIZUNA.html`), Story & Cinematics (`dacerd_story.mjs`, `cinematics_tutorial.mjs`), Procedural Audio (`audio_engine.mjs`), Accessibility, KPack Streamer & Chrome 60 FPS, Automated Testing (`tests/`), Architecture Hygiene |
| `PROTOTYPE_OR_SANDBOX_ONLY` | 2 | Character Forge Studio (`KIZUNA_CHARACTER_FORGE.html`, `src/forge/*.mjs`), Cooperative PvE Multiplayer (`coop_session_manager.mjs`) |
| `MISSING_OR_BROKEN` | 3 | Missing Secret/Storm/Gatekeeper `.kpack.json` Assets (`core_secrets.kpack.json` 404), Progression/Secret Reachability (`EXCEL_TBD_BOSS_SLOTS`, orphaned `hollowwarden`), Server Security / Entry Routing / Build Packaging (`server.js`, `index.html`, `package.json`) |

---

## 2. Studio Discipline Audit (Verified Evidence)

### 2.1 Core Combat Engine & Universal Collision (`combat_engine.mjs`, `boss_director.mjs`, `attack_spatial_contract.mjs`, `hero_avatar_rig.mjs`)
- **Universal Engine Gap (`CONFIRMED_DEFECT`, P0):** Only **3 of 210 boss attack slots** (`ronin.A01`, `wobble.A01`, `honeybear.A01`) route through `buildCanonicalEventTimeline()`, `evaluateAttackNotifyState()`, `computeSweptWeaponHitboxes()`, and `evaluateWorld25DWeaponContact()` (`boss_director.mjs:2785–2909`, `combat_engine.mjs:1419–1455`). The remaining **207 boss slots**, plus mobs, elites, and summons, run legacy timing scaling (`castTick / castDuration * 16` at `boss_director.mjs:2745`) and branched `effectKind` handlers (`L2328–2565`).
- **Player Melee Is Projectile-Faked (`CONFIRMED_DEFECT`, P0):** `firePlayerPrimary()` (`combat_engine.mjs:832–862`) calls `spawnProjectile()` even for melee classes (`Sword`, `Dagger`, `Spear`, `Shield`), capped at `getCanonicalWeaponRangePx()`, while `hero_avatar_rig.mjs:233–274` (`drawHeroAttackRibbon`) renders a purely cosmetic swing arc disconnected from projectile collision.
- **Level 31 Dual-Boss Pattern Overlap (`HYPOTHETICAL_RISK`, P3):** Pip & Pop spawn together on Level 31 (`boss_director.mjs`) without a mutual attack-cadence token guaranteeing a dodge corridor when both trigger radial/OHK attacks.

### 2.2 Boss Sprite Roster, Protected Benchmarks & Secondary Motion (`audit_full_boss_roster_parity.mjs`, `boss_attack_catalog.mjs`, `animation_timeline.mjs`)
- **Live Parity Discrepancy (`CONFIRMED_DEFECT`, P0):** Running `node scripts/audit_full_boss_roster_parity.mjs` live (`2026-12-18T07:01:21Z`) measures `canonicalBossCount: 30`, `totalAttackSlots: 210`, `P0_CRITICAL: 0`, `P1_HIGH: 21`, `P2_MEDIUM: 1`, `P3_PASS: 188`, `avgRosterIoU: 0.888`, `avgRosterPrecision: 0.904`, `unwarnedHazardSlots: 21`. Note that `pipeline/HYDROGEN_ROSTER_COMBAT_SWEEP_HANDOFF.md` under-reports `P1_HIGH` as `20`.
  - All **21 `P1_BENCHMARK_PARITY` slots** belong to the 6 SHA-protected benchmark bosses (`frost.A02/A07`, `ronin.A01/A03/A04/A05/A06`, `moonhowl.A01/A02/A04`, `lina_reverse.A02/A04/A06/A07`, `vespa.A01/A04/A05/A06`, `brinebeard.A04/A05/A06`), where comparator geometry shows up to `100%` unwarned offset (`vespa.A05` 436 vs 81px; `ronin.A06` 96.08%; `ronin.A03` 88.52%; `frost.A02` 43.35%).
  - `indie.A02` fails non-benchmark precision (`P2_MEDIUM`, `RC_G:OVERSIZED_TELEGRAPH_LOW_PRECISION_66%`).
- **6/6 Protected Benchmark Packs Intact (`VERIFIED`):** `ronin`, `brinebeard`, `frost`, `lina_reverse`, `vespa`, and `moonhowl` match `pipeline/approved_boss_baselines.json` SHA-256 hashes 100%.
- **Hard-Frozen Empty Projectile Keys (`CONFIRMED_DEFECT`, P1):** `CANONICAL_BOSS_PROJECTILE_KEYS` is `[]` for `forge_crimson_hornet`, `forge_broodmother_widow`, `forge_scarab_juggernaut`, `gatekeeper`, and `storm` (`boss_attack_catalog.mjs:48–52`); 35 slots use `spriteKey: null, sandboxProcedural: true` (`L286–330`) and `getBossProjPackAndKey` returns nulls (`boss_director.mjs:836–845`).
- **Missing Packs (`CONFIRMED_DEFECT`, P0):** `models/pack/core_secrets.kpack.json` is declared in `pack_manifest.json:171–174` (`1,146,690` bytes, 32 entities) and fetched by `KIZUNA.html:860,1856`, **but is absent from `models/pack/` on disk (HTTP 404)**. `boss_gatekeeper.kpack.json` and `boss_storm.kpack.json` also do not exist (`triggerStorm` at `KIZUNA.html:1864` reuses `boss_conductor`).
- **Secondary Motion Gap (`CONFIRMED_DEFECT`, P1):** `src/forge/animation_timeline.mjs:220` implements `SecondarySpringSolver` for 3D Forge bones (`back_prop`, `hair_*`, `skirt_*`, `wing_*`, `tail*`), but prebaked `.kpack.json` gameplay sprites render static directional bitmaps with no runtime secondary cloth/cape settle.

### 2.3 Forge 3D Engine & 233 Item Individuality (`KIZUNA_CHARACTER_FORGE.html`, `src/forge/*.mjs`, `item_art_engine.mjs`)
- **Archival Coupling (`CONFIRMED_DEFECT`, P0/P1):** All 5 `src/forge/*.mjs` modules, `KIZUNA_CHARACTER_FORGE.html:1690–1713`, `KIZUNA_CREATOR_SANDBOX.html`, `src/game/loot_economy.mjs:18`, and `src/game/item_art_engine.mjs:18` import directly from `../../kizuna-2-handoff/` (1.3 GB archive).
- **Forge UI Disconnection (`CONFIRMED_DEFECT`, P2):** Per `pipeline/KIZUNA_DUPLICATE_CODE_REPORT.json` (`DUP-03`), several helpers in `src/forge/*.mjs` remain unit-tested library exports rather than wired controls in the 7,322-line `KIZUNA_CHARACTER_FORGE.html`.
- **Item Individuality Gap (`CONFIRMED_DEFECT`, P1):** `MASTER_233_ITEMS_CATALOG` spans 233 Unique/Set/Mythic items (`Charm: 50, Shield: 29, Sword: 26, Dagger: 22, Wand: 22, Crossbow: 21, Javelin: 21, Spear: 21, Staff: 21`; `0` missing spells). Yet `item_art_engine.mjs` contains only **11 distinct hand-tuned recipes** (`CALIBRATION_5_RECIPES` L424 + `CALIBRATION_8_RECIPES` L520 with 2 overlapping IDs). The remaining 222 items rely on keyword matching + `hashString()` over finite pools (e.g., 13 sword shapes across 26+ swords), yielding Shield IoU up to `0.7967` (`thornshield` vs `dragonshield`) and Charm IoU `0.7646`.

### 2.4 Sev & SevF Avatars (`hero_avatar_rig.mjs`, `KIZUNA_AVATAR_AUDIT_AND_CALIBRATION.json`)
- **Wave 2 Incomplete (`CONFIRMED_DEFECT`, P1):** Wave 1 (8 forms: `base`, `sunfire`, `ice`, `werewolf` × Sev/SevF) sits at `EXECUTED_PASS_PENDING_CREATOR_REVIEW`. The remaining **6 forms** (`swarm`, `tempest`, `void` × Sev/SevF) are `DEFERRED_WAVE2_PENDING_REVIEW`.
- **Scale Metadata Drift (`CONFIRMED_DEFECT`, P2):** Audit metadata states `humanoidBaseline: 0.42`, whereas `hero_avatar_rig.mjs:18–19` runs `0.52 / 0.58`.

### 2.5 Progression, NG+ & Secret Levels (`boss_director.mjs`, `contracts.mjs`, `KIZUNA.html`)
- **`EXCEL_TBD_BOSS_SLOTS` Lock (`CONFIRMED_DEFECT`, P0):** `contracts.mjs:347–353` and `boss_director.mjs:786` silently restrict `porkking`, `hollowwarden`, `storm`, and `crystalwarden` to `A01`-only and lock `indie.A06` across Rot 1, Rot 2, and NG+, producing `RC_J:EXCEL_SLOT_TBD_FLAGGED: 22`.
- **Orphaned Boss `hollowwarden` (`CONFIRMED_DEFECT`, P0):** Excluded from `REGULAR_24_BOSS_IDS` (`boss_director.mjs:108–112`) and absent from `SECRET_BOSS_IDS` (`['porkking','gatekeeper','storm']`), making Hollow Warden unreachable in any run.
- **Global Secret Flags Break NG+ Re-Triggers (`CONFIRMED_DEFECT`, P1):** `KIZUNA.html:907–917,1019–1027` copy global `saveData.secrets` into `combat.secrets`; clearing secrets in NG permanently disables Pork King/Sign/Feather/Stone spawns in NG+. Furthermore, `mob_pig_elite` never spawns in `spawnMainLevelEncounter`.

### 2.6 UI/UX, Story, Cinematics, Audio & Accessibility (`KIZUNA.html`, `dacerd_story.mjs`, `cinematics_tutorial.mjs`, `audio_engine.mjs`)
- **Stale UI Copy & Missing Remap UI (`CONFIRMED_DEFECT`, P1):** `KIZUNA.html:380,509` still labels the game `28-Boss` despite 30 canonical bosses. `saveData.settings.keybinds` exists in `save_codex.mjs:61` and `KIZUNA.html:1718`, but Settings has **zero UI** to remap keys.
- **Thin Story & Skipped Opening (`CONFIRMED_DEFECT`, P1):** `dacerd_story.mjs` is 57 lines (27 static strings). `KIZUNA.html:715` sets `skipOpening: true` by default. Only Wave 2 Frost has an entrance/shatter cue (`KIZUNA.html:952,2356`); 29 other bosses spawn without cinematic beats.
- **Audio Engine (`CONFIRMED_DEFECT`, P1):** 240ms `setInterval` 2-voice WebAudio oscillator; `BOSS_MOTIFS` covers 21 bosses (missing 9: `forge_*`, `hollowwarden`, `starweaver`, `gatekeeper`, `storm`, `porkking`, `pip`, `pop` except Banana); zero sampled Foley; `setTimeout` chains don't cancel cleanly on mute/pause.
- **Accessibility (`CONFIRMED_DEFECT`, P1):** `reducedMotion` reads OS `prefers-reduced-motion` (`KIZUNA.html:713`) with no Settings toggle; no audio captions/subtitles; no touch controls.

### 2.7 Security, Firebase, Co-op, Performance, Testing & Build (`server.js`, `firestore.rules`, `cloud_save.mjs`, `coop_session_manager.mjs`, `package.json`, `index.html`)
- **Unauthenticated Write Endpoints (`CONFIRMED_DEFECT`, P0):** `server.js:235–333,489–512` exposes `POST /api/workspace/write-file`, `POST /api/forge/characters`, and `DELETE /api/forge/characters/:id` without auth, CSRF tokens, or production guards.
- **Partial Firestore Array Rules (`CONFIRMED_DEFECT`, P1):** `cloud_save.mjs` was upgraded to `v3`, fixing earlier schema-v2 loss, but `firestore.rules:136–143` only validates `[0]` of `stash`/`discoveredItems` and skips `activeRun.schedule` internals. `firebase/firestore` is missing from `node_modules` and the 16-case emulator suite (`firestore.rules.test.ts`) has not run.
- **Co-op Not Playable (`CONFIRMED_DEFECT`, P0):** `coop_session_manager.mjs` + `server.js:516–605` is an in-memory (`new Map()`, max 64) HTTP POST + SSE seed/attack-pick broadcaster with **zero** WebSocket transport, **zero** 60Hz authoritative sim, **zero** player position/HP/projectile/loot sync, **zero** reconnect recovery, and **zero** UI in `KIZUNA.html`.
- **Wrong Default URL & Toy Build Script (`CONFIRMED_DEFECT`, P0):** `index.html:40` redirects default players to `KIZUNA_CHARACTER_FORGE.html`; `package.json:10–11` runs identical `node --check` scripts for `build` and `lint`; repo carries 2.7 GB raw assets (`models/export` 1.1G, `kizuna-2-handoff` 1.3G, `models/pack` 349M, legacy `KIZUNA_Complete_Edition.html` 1.4M).
- **Testing Premortem (`CONFIRMED_DEFECT`, P0/P2):** `tests/*.test.mjs` (4,023 lines across 14 files) contains 36 `fs.readFileSync` source-grep checks, self-referential canvas audits, **0 Playwright Chrome specs**, **0 real integrated-GPU FPS traces** (`RISK-022`), and exhibited a concurrent flake (89/90 pass on initial parallel run vs 90/90 sequential).

---

## 3. All 12 Premortem Failure Scenarios (Section 37)

1. **Scenario 1 — Players are hit outside telegraphs:**
   - *How it occurs:* Legacy timing scaling (`castTick / castDuration * 16`) or un-migrated 207/210 boss slots (`RISK-001`) + 21 protected benchmark parity mismatches (`RISK-009`) + projectile player melee (`RISK-008`) decouple visual arcs from hit volumes.
   - *Earliest warning sign:* `audit_full_boss_roster_parity.mjs` reports `21 P1_HIGH` / `21 unwarnedHazardSlots`.
   - *Existing safeguards:* `attack_spatial_contract.mjs` lock lifecycle & 3 calibrated A01 attacks.
   - *Missing safeguards:* Universal notify-window enforcement on all 210 slots + dual-boss lane coordinator + player melee swept capsules.
   - *Prevention / Detection / Recovery:* Migrate all slots in `CMP-12`/`CMP-13`; gate CI on 0 unwarned damage frames; review protected benchmarks in `KIZUNA_COLD_REVIEW.html`.

2. **Scenario 2 — Boss artwork looks detailed but animations are physically unconvincing:**
   - *How it occurs:* Prebaked `.kpack.json` bosses render static bitmaps without runtime secondary cloth/cape motion (`RISK-012`) or swept impact weight.
   - *Earliest warning sign:* Rigid cape silhouettes during lunge-to-recovery transitions.
   - *Existing safeguards:* `SecondarySpringSolver` inside `src/forge/animation_timeline.mjs:220` + 2.5D feetY/liftY sorting.
   - *Missing safeguards:* Baking spring curves into `.kpack.json` packs and runtime velocity-coupled secondary settle in `arena_renderer.mjs`.
   - *Prevention / Detection / Recovery:* Execute `CMP-09` with side-by-side lunge frame capture before Creator review.

3. **Scenario 3 — Unique items look generic:**
   - *How it occurs:* 222 of 233 items depend on finite procedural shape pools (`RISK-014`); Shield max IoU hits `0.7967`.
   - *Earliest warning sign:* Two boss drops share near-identical silhouettes when Aura is toggled OFF.
   - *Existing safeguards:* `CALIBRATION_5_RECIPES`, `CALIBRATION_8_RECIPES`, 8 Craft Traditions.
   - *Missing safeguards:* Independent visual diff gate & Creator blind-test across all 29 Shields, 50 Charms, 26 Swords.
   - *Prevention / Detection / Recovery:* Expand bespoke overrides in `CMP-11` until max same-class IoU <= 0.72.

4. **Scenario 4 — Sev/SevF avatars look inferior to bosses:**
   - *How it occurs:* Wave 2 transformation forms (`swarm`, `tempest`, `void` × 2) remain uncalibrated (`RISK-013`) while scale baselines drift (`0.42` vs `0.52/0.58`).
   - *Earliest warning sign:* Transforming into Tempest/Void snaps hero proportions back to legacy base silhouettes.
   - *Existing safeguards:* Wave 1 Sev/SevF/Werewolf/Valkyrie calibration (`IoU 0.684`).
   - *Missing safeguards:* Wave 2 form execution and automated 8-direction socket check across all 14 forms.
   - *Prevention / Detection / Recovery:* Gate Wave 1 Creator sign-off in `CMP-05`, then deliver Wave 2 in `CMP-10`.

5. **Scenario 5 — Secret levels cannot be reached:**
   - *How it occurs:* `core_secrets.kpack.json` 404s (`RISK-003`), `hollowwarden` is orphaned (`RISK-004`), `mob_pig_elite` never spawns in main levels, and NG+ inherits cleared global flags (`RISK-015`).
   - *Earliest warning sign:* Butcher's Seal/Signs render as circles or fail to spawn in NG+.
   - *Existing safeguards:* 3 secret portal hooks in `boss_director.mjs`.
   - *Missing safeguards:* `core_secrets.kpack.json` on disk, dedicated `boss_gatekeeper`/`boss_storm` packs, per-run secret reset, Playwright 34-level traversal test.
   - *Prevention / Detection / Recovery:* Execute `CMP-08` + `CMP-14` + `CMP-19` E2E secret traversal.

6. **Scenario 6 — NG+ progression breaks:**
   - *How it occurs:* `EXCEL_TBD_BOSS_SLOTS` locks `porkking`, `hollowwarden`, `storm`, `crystalwarden` to `A01`-only even in NG+ (`RISK-002`); global `saveData.secrets` locks NG+ secret spawns (`RISK-015`).
   - *Earliest warning sign:* NG+ Storm Sovereign repeats only A01; cleared secret collectibles never reappear.
   - *Existing safeguards:* `createRunSchedule` 15+15+Finale + NG+ title unlock.
   - *Missing safeguards:* Unconditional `RC_J === 0` progression test and NG+ end-to-end playthrough test.
   - *Prevention / Detection / Recovery:* Execute `CMP-14` (`contracts.mjs` & `save_codex.mjs` run-secret split).

7. **Scenario 7 — Cloud restore loses player data:**
   - *How it occurs:* Unvalidated v1/v2 legacy cloud documents, partial Firestore rule array checks (`RISK-016`), or corrupted restore race (`RISK-029`).
   - *Earliest warning sign:* Restored stash lacks item affixes or NG+ clear counters after schema drift.
   - *Existing safeguards:* `cloud_save.mjs` v3 upgrade + `KIZUNA_RECOVERY_SNAPSHOT_V2` + `damagedLegacyStats`.
   - *Missing safeguards:* Live Firebase Emulator CI execution + v1/v2->v3 round-trip fixture tests.
   - *Prevention / Detection / Recovery:* Execute `CMP-02` + `CMP-19` Emulator CI gate before deploying `firestore.rules`.

8. **Scenario 8 — Chrome crashes during gameplay:**
   - *How it occurs:* Sustained bullet-hell frames on integrated GPUs with 15–21 MB `.kpack.json` decompressions and layered canvases trigger GC stalls or canvas exhaustion (`RISK-022`).
   - *Earliest warning sign:* Frame times > 16.6ms or rising JS heap during Wave 15 / Level 31 Pip & Pop.
   - *Existing safeguards:* 48 MB / 128-bitmap LRU eviction in `kpack_streamer.mjs`.
   - *Missing safeguards:* Real Chromium GPU telemetry (`performance.measure`, heap snapshots) in CI.
   - *Prevention / Detection / Recovery:* Profile and tune hot render/decompression paths in `CMP-18`.

9. **Scenario 9 — Creator-approved art is replaced during builds:**
   - *How it occurs:* Packager or agent re-runs overwrite one of the 6 protected benchmark `.kpack.json` files (`RISK-025`).
   - *Earliest warning sign:* `audit_full_boss_roster_parity.mjs` reports `intact: false` for a protected SHA-256.
   - *Existing safeguards:* `pipeline/approved_boss_baselines.json` SHA-256 hashes.
   - *Missing safeguards:* Hard automated test failure in `npm test` / pre-commit / build script.
   - *Prevention / Detection / Recovery:* Add mandatory `tests/protected_baseline_lock.test.mjs` in `CMP-01`; restore exact baseline from backup if hash drifts.

10. **Scenario 10 — Co-op players see different boss attacks:**
    - *How it occurs:* `coop_session_manager.mjs` only syncs seed and coarse attack-pick REST/SSE messages while each browser steps independent 60Hz local physics (`RISK-006`).
    - *Earliest warning sign:* Peer players never appear, projectiles/HP diverge immediately on dash timing.
    - *Existing safeguards:* In-memory lobby seed/encounter handshake.
    - *Missing safeguards:* WebSocket authoritative simulation server, state snapshots, input serialization, lobby UI.
    - *Prevention / Detection / Recovery:* Obtain Creator ruling `CG-04` in `CMP-05` — either build true WebSocket netcode (`CMP-17`) or cleanly gate Co-op to v1.1.

11. **Scenario 11 — A new AI agent repeats completed work:**
    - *How it occurs:* Conflicting pipeline docs (20 vs 21 P1, cloud_save v2 vs v3, 28 vs 30 bosses) mislead a fresh agent into re-auditing or rewriting `save_codex.mjs` (`RISK-025`, `RISK-033`).
    - *Earliest warning sign:* Agent proposes rewriting combat engine or re-fixing `WS-P0.2`.
    - *Existing safeguards:* `pipeline/KIZUNA_MASTER_WORK_LEDGER.json`.
    - *Missing safeguards:* Single active Hydrogen checkpoint superseding stale December traces.
    - *Prevention / Detection / Recovery:* Follow `/handoff/HYDROGEN_KIZUNA_COMPLETION_MASTER_PLAN.md` and `CMP-01`.

12. **Scenario 12 — All tests pass but the game remains visually broken:**
    - *How it occurs:* Current suite (`90/90` sequential, `89/90` observed parallel) relies on 36 static `readFileSync` checks and self-referential math while `core_secrets.kpack.json` 404s on disk and `index.html` launches the Forge instead of the game (`RISK-007`, `RISK-010`).
    - *Earliest warning sign:* Green terminal `node --test` output alongside broken Chrome visuals/404s.
    - *Existing safeguards:* Unit tests for combat math and save schemas.
    - *Missing safeguards:* Headless Playwright Chromium boot, network 0-404 assertion, canvas pixel/FPS verification, Creator visual review gates.
    - *Prevention / Detection / Recovery:* Deliver `CMP-19` Playwright E2E + `CMP-20` clean-room build + `CG-05` Creator playtest.
