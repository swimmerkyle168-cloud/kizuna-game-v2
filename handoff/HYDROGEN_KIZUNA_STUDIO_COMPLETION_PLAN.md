# Hydrogen Master Autonomous Completion Plan — KIZUNA Complete Edition

**Orchestrator:** Hydrogen
**Planning Mode:** Strictly Evidence-Based, `SINGLE_WRITER_PER_FILE`, Zero Duplicate Audits, Protected-Baseline Safe.
**Authoritative Machine-Readable Files:**
- `pipeline/KIZUNA_COMPLETION_WORKLIST.json` (`CMP-01` .. `CMP-25`)
- `pipeline/KIZUNA_COMPLETION_CRITICAL_PATH.json` (Dual PERT/CPM schedules)
- `pipeline/KIZUNA_COMPLETION_AGENT_ASSIGNMENTS.json` (Section 32 Agents `A`–`N`)
- `pipeline/KIZUNA_FILE_OWNERSHIP.json` (Exclusive locks + Protected hashes)
- `pipeline/KIZUNA_PRODUCTION_GAP_MATRIX.json` (M1–M7 & 58% Technical / 46% Creator scores)

---

## 1. Dual Schedules at a Glance

1. **M4 External Playtest Critical Path (Single-Player Scope):** **`17.000 calendar days`** (`25.916` agent effort days across 13 M4 tasks):
   `CMP-01 (0.5d) -> CMP-04 (0.542d) -> CMP-05 (1.083d) -> CMP-23 (1.292d) -> CMP-12 (4.167d) -> CMP-13 (3.167d) -> CMP-14 (2.083d) -> CMP-15 (2.083d) -> CMP-25 (2.083d)`
   *Parallel feeders absorbed inside float:* `CMP-02` (`11.751d` float), `CMP-03` (`11.751d` float), `CMP-22` (`3.876d` float), `CMP-08` (`1.292d` float).
2. **M7 Full Production Completion Critical Path (With Post-Playtest WebSocket Co-op PvE):** **`31.666 calendar days`** (`60.914` total effort days across all 25 tasks):
   `[M4 Critical Path 17.000d] -> CMP-17 (8.500d) -> CMP-19 (3.083d) -> CMP-20 (2.000d) -> CMP-21 (1.083d)`
   *Single-Player Gold Sub-Track (if CG-04 defers Co-op to v1.1):* **`24.833 calendar days`** (`CMP-17` shrinks to `0.542d` gate + `CMP-18` `18.667d` drives merge into `CMP-19 -> CMP-20 -> CMP-21`).

---

## 2. Shared Contract Gate (Lock Before Parallel Edits)

Before Waves 2–8 unlock shared modules, lock schemas cleanly across agents:
- **World-Unit & 2.5D Scale Contract (`CMP-23` -> `src/game/scale_projection_contract.mjs`):** `1 WU = 64px`, `HERO_DEFAULT_SCALE = 0.52`, `HERO_WEREWOLF_SCALE = 0.58`, independent Visual / Collision / Reach / Telegraph multipliers, `playerHeightZ = 92px` elevation gating.
- **Combat Event & Contact Schema (`CMP-12` -> `src/game/attack_spatial_contract.mjs`):** `buildCanonicalEventTimeline()`, `evaluateAttackNotifyState()`, `evaluateWorld25DWeaponContact()`, swept player melee hitbox interfaces.
- **Item Catalog & Part Catalog v2 (`CMP-03` -> `src/shared/`, `CMP-24` -> `src/forge/asset_registry.mjs`):** Relocated `MASTER_233_ITEMS_CATALOG` + required `version`, `owner`, `dimensions`, `dependencies` fields.
- **Progression & Secret Save v3 (`CMP-14` -> `src/game/contracts.mjs`, `save_codex.mjs`):** Cleared `EXCEL_TBD_BOSS_SLOTS`, split `runSecrets` vs account codex unlocks.
- **Approval Authority Record (`CMP-05` -> `pipeline/CREATOR_DECISIONS_RECORD.json`):** Written rulings for `CG-01..CG-04`.

---

## 3. Execution Waves (Scheduling Groups — Start Immediately When Dependencies Clear)

- **Wave 1 (Evidence & Security Stabilization — READY NOW):**
  - `CMP-01` (**Agent N**, Critical Path `0.0–0.5d`): Protected SHA-256 lock test & reconcile stale Dec 14–16 parity ledger counts.
  - `CMP-02` (**Agent A**, Parallel `0.0–1.583d`): Lock unauthenticated `server.js` write endpoints + run 16-case Firestore Emulator + Cloud Save v3 tests.
  - `CMP-06` (**Agent J**, Parallel `0.0–2.083d`): Expand `audio_engine.mjs` to 30 `BOSS_MOTIFS` + cancellable WebAudio GainNode scheduler.
- **Wave 2 (Creator Gates & Runtime Decoupling):**
  - `CMP-04` (**Agent G**, `0.5–1.042d`): Consolidated CG-01..CG-04 Cold Review deck.
  - `CMP-03` (**Agent A**, `1.583–3.166d`): Relocate `kizuna-2-handoff/` shared libs into `src/shared/` & flip `index.html` to `KIZUNA.html`.
  - `CMP-05` (**Agent N**, `1.042–2.125d`): Creator Authority Sign-Off (`CG-01..CG-04`).
  - `CMP-07` (**Agent J**, `2.083–4.666d`): Dacerd lore & milestone boss intro/defeat beats.
- **Wave 3 (Canonical Scale, Sandbox Calibration & Missing Assets):**
  - `CMP-23` (**Agent C**, Critical Path `2.125–3.417d`): Canonical `1 WU = 64px` & 2.5D elevation contract + fix stale `0.42` hero metadata.
  - `CMP-22` (**Agent G**, `2.125–3.708d`): Universal Scale & Collision Calibration Mode + Timeline Inspector + Trajectory Recorder + Heatmap in Sandbox.
  - `CMP-08` (**Agent D**, `2.125–6.292d`): Bake `core_secrets.kpack.json`, `boss_gatekeeper.kpack.json`, `boss_storm.kpack.json`, and 35 Forged Insect projectile sprites.
  - `CMP-24` (**Agent M**, `3.166–6.249d`): Wire 26 Forge helpers, add Part Catalog `version`/`owner`, build batch Auto-Telegraph / Socket / Contact-Sheet / Smart-Baker CLI tools.
- **Wave 4 (Unified Swept Combat & Wave 2 Avatars):**
  - `CMP-12` (**Agent B**, Critical Path `3.417–7.584d`): Unified swept player melee + migrate non-benchmark boss melee onto `evaluateWorld25DWeaponContact`.
  - `CMP-10` (**Agent F**, `3.417–6.000d`): Wave 2 `swarm`/`tempest`/`void` Sev & SevF calibration + full animation poses (preserve Fire/Ice wings).
  - `CMP-09` (**Agent D**, `6.292–8.875d`): Secondary-motion `SecondarySpringSolver` cape/robe/hair/fur pass calibrated on King Wobble.
- **Wave 5 (Roster Parity & Item Individuality):**
  - `CMP-13` (**Agent B**, Critical Path `7.584–10.751d`): Full 210-slot director timeline migration per CG-02, `indie.A02` repair, Pip & Pop twin coordinator.
  - `CMP-11` (**Agent E**, `6.249–9.916d`): Aura-OFF item visual distinction overrides (`IoU <= 0.72` across Shields, Charms, Uniques+).
- **Wave 6 (Progression & Playtest UI/FTUE):**
  - `CMP-14` (**Agent H**, Critical Path `10.751–12.834d`): Clear `EXCEL_TBD_BOSS_SLOTS`, wire Hollow Warden, split NG+ `runSecrets`, add `mob_pig_elite`.
  - `CMP-15` (**Agent I**, Critical Path `12.834–14.917d`): Sync `30-Boss` copy, keybind UI, active first-run opening, telegraph/graze FTUE legend.
- **Wave 7 (M4 External Playtest Candidate Gate & Accessibility Polish):**
  - `CMP-25` (**Agent L**, Critical Path `14.917–17.000d`): Playwright Chrome 14-step playtest smoke + FPS telemetry + `kizuna-pre-playtest` rollback tag (**M4 UNLOCKED**).
  - `CMP-16` (**Agent I**, `14.917–16.500d`): Reduced Motion, Audio Captions, milestone cutscene UI wiring.
- **Wave 8–10 (Post-Playtest Stabilization, Co-op & Gold Release):**
  - `CMP-17` (**Agent N**, Critical Path `17.000–25.500d`): Authoritative WebSocket Co-op PvE sync + UI (or `0.542d` single-player gate per CG-04).
  - `CMP-18` (**Agent K**, `16.500–18.667d`): Integrated-GPU 60 FPS Chromium full-run stress profiling.
  - `CMP-19` (**Agent L**, Critical Path `25.500–28.583d`): Full Playwright Chrome + 16-case Firestore Emulator CI + concurrency flake fix.
  - `CMP-20` (**Agent L**, Critical Path `28.583–30.583d`): Standalone `dist/` build, gzip/CSP server config, clean-room boot verification.
  - `CMP-21` (**Agent N**, Critical Path `30.583–31.666d`): Final RC audit & Creator Gold Gate **CG-05**.

---

## 4. `SINGLE_WRITER_PER_FILE` Window Rules

Shared files (`server.js`, `boss_director.mjs`, `arena_renderer.mjs`, `KIZUNA.html`, `src/game/item_art_engine.mjs`, `src/forge/asset_registry.mjs`) never have two overlapping writers:
- `server.js`: **Agent A** (`CMP-02` only) -> **Agent N** (`CMP-17` post-playtest only).
- `src/game/boss_director.mjs`: **Agent B** (`CMP-13`) -> **Agent H** (`CMP-14` only after `CMP-13` signs off).
- `src/game/arena_renderer.mjs`: **Agent D** (`CMP-09`) -> **Agent K** (`CMP-18` only after `CMP-09` merges).
- `KIZUNA.html`: **Agent I** (`CMP-15` -> `CMP-16`) -> **Agent N** (`CMP-17` Co-op lobby after `CMP-16`).
- `src/game/item_art_engine.mjs` & `src/forge/asset_registry.mjs`: **Agent A** (`CMP-03` import path swap) -> **Agent E** (`CMP-11`) / **Agent M** (`CMP-24`) only after `CMP-03` completes.

---

## 5. False-Completion Protection Rules

Hydrogen **SHALL NOT** advance a `CMP-*` task to `COMPLETED` merely because `node --check` or string-grep unit tests pass or a JSON report is written. Every closure in `pipeline/current_resume_checkpoint.json` requires:
1. Actual runtime execution in headless Node and/or live Chromium.
2. Independent rendered evidence or geometric parity metrics (e.g., visual diff, contact heatmap, Aura-OFF contact sheet IoU `<= 0.72`).
3. Protected SHA-256 verification (`6/6` protected bosses + Fire/Ice Valkyrie wings intact).
4. Explicit Creator Gate approval entry (`CG-01..CG-05`) whenever artwork, mechanics, scale, items, or scope change.
