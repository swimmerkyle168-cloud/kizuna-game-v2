# KIZUNA / ANVIL2D — Asynchronous Multi-Agent Orchestration, Critical Path DAG & Realistic ETA

**Document Authority:** Canonical Orchestration & ETA Supplement (`pipeline/KIZUNA_CRITICAL_PATH_ETA.md`)  
**Single Source of Truth Coupling (Zero Competing Master Plans):**
- **Canonical Worklist:** `pipeline/KIZUNA_COMPLETION_WORKLIST.json` (`CMP-01..CMP-25`, historical baseline) — extended seamlessly by `FL-01..FL-14` (`pipeline/KIZUNA_FLASHLITE_EXECUTION_WORKLIST.md`).
- **Canonical Requirements Ledger:** `pipeline/KIZUNA_REQUIREMENTS_CANONICAL.json` (65 append-only requirements).
- **Canonical File Ownership:** `pipeline/KIZUNA_FILE_OWNERSHIP.json` (`single_writer_per_file: true`).
- **Canonical Resume Checkpoint:** `pipeline/current_resume_checkpoint.json` (updated after every verified atomic task).
- **Roles:** **Orchestrator / Integration / Shared Contracts:** Gemini Helium | **Planning & DAG:** Gemini Neon | **Atomic Implementation:** Flash-Lite 3.5 + Parallel Agents | **Independent QA:** Separate Verification Pass (no self-certification).

---

## 1. Measured Hardware Capacity & Safe Concurrency Policy

Measured directly in the execution container on `2026-12-24` (`nproc`, `free -h`, `df -h`, `/dev/dri`):

| Resource | Measured Capacity | Safe Orchestration Cap | Lease Rule |
| :--- | :--- | :--- | :--- |
| **CPU Cores** | `4` vCPUs | Up to **`3–4` concurrent CPU-only tasks** (code edits, unit tests, docs, static analysis) | Parallel non-overlapping file leases |
| **RAM** | `4.0 GiB` total / **`2.2 GiB` available** / `0 B` swap | Max **`1` heavy Node process** (`NODE_OPTIONS="--max-old-space-size=1536"`) alongside lightweight edits | Prevent OOM kills; close processes immediately |
| **Disk** | `504 GB` total / `503 GB` available | Rolling capture paths (`tmp/qa_capture/latest.webm`, `sheet.png`) | Never accumulate unbounded videos |
| **GPU / Browser** | **No hardware `/dev/dri`** (Software WebGL / SwiftShader) | **`EXCLUSIVE_GPU_BROWSER` = max `1` headless Chromium / shader bake / perf soak at a time** | Physical weak-iGPU 30m soak deferred to Runbook B |

---

## 2. Canonical 7-State Task Classification Table (`FL-01..FL-14`)

**Statuses:** `READY` | `WAITING_DEPENDENCY` | `ACTIVE` | `VERIFYING` | `COMPLETE` | `BLOCKED` | `CREATOR_REVIEW`

| TASK_ID | CMP Link | Product | Priority | Status | Depth | Dependencies | Resource Lease | File Write Lease (One Writer/File) | Critical Path? | Est. Duration | Integration Risk |
| :--- | :--- | :--- | :---: | :---: | :---: | :--- | :--- | :--- | :---: | :---: | :---: |
| **`FL-01`** | `CMP-14/25` | A | `P0` | **`READY`** | `0` | — | `CPU` | `KIZUNA.html`, `src/game/terrain_arena_system.mjs`, `tests/release_bugfixes_and_locked_rules.test.mjs` | **NO** | `1.5–2.5 h` | Low |
| **`FL-02`** | `CMP-08` | A+B | `P0` | **`READY`** | `0` | — | `CPU` | `src/game/kpack_streamer.mjs`, `src/game/kpack_decode_worker.mjs`, `server.js`, `tests/kizuna_chrome_perf.test.mjs` | **YES** | `4–7 h` | Medium |
| **`FL-03`** | `CMP-23` | A+B | `P0` | **`READY`** | `0` | — | `CPU` (`GPU` verify) | `src/shared/webgl_ascii_shader.mjs`, `tests/webgl_ascii_3d_world.test.mjs` | **NO** | `3–5 h` | Medium |
| **`FL-04`** | `CMP-04/25` | A+B | `P0` | **`READY`** | `0` | — | `CPU` (`EXCLUSIVE_GPU_BROWSER` on run) | `scripts/tools/capture_gameplay_qa.mjs`, `package.json` | **YES** | `2.5–4 h` | Low |
| **`FL-05`** | `CMP-12/13` | A | `P0` | `WAITING_DEPENDENCY` | `1` | `FL-04` | `CPU` | `src/game/arena_renderer.mjs`, `src/game/telegraph_truth.mjs`, `tests/telegraph_truth_and_full_grip_rework.test.mjs` | **YES** | `4–6 h` | Medium |
| **`FL-06`** | `CMP-22/24` | A+B | `P0` | `WAITING_DEPENDENCY` | `1` | `FL-02` | `CPU` | `src/game/kpack_streamer.mjs` *(re-leased post-FL-02)*, `src/forge/unified_studio_ui.mjs`, `tests/cmp24_forge_tools_and_catalog.test.mjs` | **YES** | `2.5–4 h` | Low |
| **`FL-07`** | `CMP-13` | A | `P0` | `WAITING_DEPENDENCY` | `2` | `FL-05` | `CPU` | `src/game/material_ascii_vfx.mjs`, `src/game/hd_ascii_vfx_engine.mjs`, `tests/hd_ascii_projectiles_and_sandbox_loader.test.mjs` | **NO** | `5–8 h` | Medium |
| **`FL-08`** | `CMP-12` | A | `P1` | `WAITING_DEPENDENCY` | `2` | `FL-05` | `CPU` | `src/game/universal_animation_controller.mjs`, `src/game/combat_engine.mjs`, `tests/universal_animation_and_secondary_motion.test.mjs` | **NO** | `3–5 h` | Low |
| **`FL-09`** | `CMP-08/23` | A+B | `P0` | `WAITING_DEPENDENCY` | `2` | `FL-03`, `FL-06` | `CPU` + `EXCLUSIVE_GPU_BROWSER` (bake) | `src/shared/three_world_scenes.mjs`, `src/game/terrain_arena_system.mjs` *(post-FL-01)*, `models/glb/props/*`, `tests/glb_pbr_pipeline.test.mjs` | **YES** | `8–16 h` | High |
| **`FL-10`** | `CMP-03` | A+B | `P0` | `WAITING_DEPENDENCY` | `1` | `FL-01`, `FL-02` | `CPU` | `server.js` *(post-FL-02)*, `KIZUNA.html` *(post-FL-01)*, `src/ui/hud_controller.mjs`, `src/ui/settings_accessibility_panel.mjs` | **NO** | `4–7 h` | Medium |
| **`FL-11`** | `CMP-14/15` | A | `P0` | `WAITING_DEPENDENCY` | `2` | `FL-05`, `FL-10` | `CPU` | `src/game/cinematics_tutorial.mjs`, `src/ui/settings_accessibility_panel.mjs` *(post-FL-10)*, `src/game/telegraph_truth.mjs` *(post-FL-05)*, `src/game/ui_theme.css` | **NO** | `5–9 h` | Medium |
| **`FL-12`** | `CMP-24` | B | `P1` | `WAITING_DEPENDENCY` | `2` | `FL-02`, `FL-06`, `FL-10` | `CPU` | `tests/reusable_engine_future_game.test.mjs`, `docs/ANVIL2D_ENGINE_API.md` | **NO** | `2.5–4 h` | Low |
| **`FL-13`** | `CMP-07` | A | `P1` | **`BLOCKED`** *(external key/clips)* | `1` | `FL-04` + **Funded `GEMINI_API_KEY` or local clips** | `CPU` (API/ffmpeg) | `pipeline/KIZUNA_REFERENCE_VIDEO_ANALYSIS.md`, `pipeline/KIZUNA_MIDWAY_FULL_RUN_ANALYSIS.md`, `pipeline/video_lab/gemini_youtube_analyses.json` | **NO** | `3–6 h` | Low |
| **`FL-14`** | `CMP-25` | A+B | `P0` | `WAITING_DEPENDENCY` | `3` | `FL-01..FL-12` | `EXCLUSIVE_GPU_BROWSER` (serial) | `pipeline/KIZUNA_FULL_ATTACK_VISUAL_AUDIT.md`, `pipeline/current_resume_checkpoint.json` | **YES** | `6–10 h` | High |

### Shared-File Conflict Matrix (Zero Concurrent Write Collisions Guaranteed)
- `KIZUNA.html`: `FL-01` **THEN** `FL-10` (strictly sequenced).
- `src/game/terrain_arena_system.mjs`: `FL-01` **THEN** `FL-09` (strictly sequenced).
- `src/game/kpack_streamer.mjs`: `FL-02` **THEN** `FL-06` (strictly sequenced).
- `server.js`: `FL-02` **THEN** `FL-10` (strictly sequenced).
- `src/game/telegraph_truth.mjs`: `FL-05` **THEN** `FL-11` (strictly sequenced).
- `src/ui/settings_accessibility_panel.mjs`: `FL-10` **THEN** `FL-11` (strictly sequenced).
- **Protected Read-Only Files (Zero Write Leases Permitted):** 6 SHA-256 locked boss packs (`ronin`, `brinebeard`, `frost`, `lina_reverse`, `vespa`, `moonhowl`), `src/shared/kizuna_items_db_233.mjs`, `KIZUNA_Complete_Edition.html`, `KIZUNA_CREATOR_SANDBOX.html` (pre-upgrade archive locked).

---

## 3. Parallel Research Domains (A–I) & Research-to-Implementation Handoff

| Domain | Research Scope | Status | Authoritative Evidence Path | Handoff Classification | Downstream Task |
| :---: | :--- | :---: | :--- | :--- | :--- |
| **A** | Professional art fundamentals (23 laws, Notan, Dota 2 gradient, global craft: China/Japan/Korea/Brazil/Africa/Andean) | `COMPLETE` | `pipeline/KIZUNA_ART_RESEARCH_BIBLE.md` | `IMPLEMENTATION_TASK` | `FL-05`, `FL-06`, `FL-09` |
| **B** | ASCII / pixel-art craftsmanship (1.152M cells, bit-packed masks, directional edges, under-fill) | `COMPLETE` | `pipeline/KIZUNA_ART_RESEARCH_BIBLE.md` (§6) | `IMPLEMENTATION_TASK` | `FL-03`, `FL-06` |
| **C** | Real-world materials & physics (17 materials, realism vs. stylization) | `COMPLETE` | `pipeline/KIZUNA_ART_RESEARCH_BIBLE.md` (§5) | `IMPLEMENTATION_TASK` | `FL-07`, `FL-09` |
| **D** | WoW / Dota 2 / PoE / PoE2 combat videos | `BLOCKED` (`HTTP 402`) | `pipeline/KIZUNA_REFERENCE_VIDEO_ANALYSIS.md` | `BLOCKED_EVIDENCE` | `FL-13` |
| **E** | Diablo II: Resurrected / Secret of Mana references | `BLOCKED` (`HTTP 402`) | `pipeline/KIZUNA_REFERENCE_VIDEO_ANALYSIS.md` | `BLOCKED_EVIDENCE` | `FL-13` |
| **F** | Midway of Madness full-run 60s window analysis | `BLOCKED` (`HTTP 402`) | `pipeline/KIZUNA_MIDWAY_FULL_RUN_ANALYSIS.md` | `BLOCKED_EVIDENCE` | `FL-13` |
| **G** | Unreal / Unity / Godot / Source 2 / SC2 documented engine architecture | `COMPLETE` | `pipeline/KIZUNA_REFERENCE_VIDEO_ANALYSIS.md` (§4) | `ALREADY_SOLVED` (math) / `IMPLEMENTATION_TASK` (visuals) | `FL-05`, `FL-07`, `FL-08` |
| **H** | KIZUNA production-video capture & frame sheets | `PARTIAL` (5/30 bosses) | `pipeline/video_qa_captures/`, `KIZUNA_REFERENCE_VIDEO_FINDINGS.md` | `IMPLEMENTATION_TASK` | `FL-04`, `FL-14` |
| **I** | Existing engine architecture, P0 blockers & 210-attack audit | `COMPLETE` | `docs/AAA_AUDIT_AND_PREMORTEM.md`, `pipeline/KIZUNA_VISUAL_AND_CODE_GAP_MATRIX.md`, `pipeline/KIZUNA_FULL_ATTACK_VISUAL_AUDIT.md` | `IMPLEMENTATION_TASK` + `CREATOR_DECISION` (`CG-03`, `SevF`) | `FL-01..FL-12` |

---

## 4. Video Research Ownership Ledger (Single Primary Owner Per Video Window)

| VIDEO_ID | SOURCE | TIMESTAMP_START | TIMESTAMP_END | ASSIGNED_AGENT | ANALYSIS_STATUS | EVIDENCE_PATH | FINDINGS |
| :--- | :--- | :---: | :---: | :--- | :---: | :--- | :--- |
| `midway_of_madness_full` | `https://www.youtube.com/watch?v=s3lIbtPav8Q` | `00:00` | `END` (60s windows `W01..W11+`) | `RefVideo-Agent-F` | `BLOCKED_HTTP_402` | `pipeline/KIZUNA_MIDWAY_FULL_RUN_ANALYSIS.md` | Structural benchmark documented; timestamps NOT fabricated pending key/clip |
| `d2r_rotw_overview` | `https://www.youtube.com/watch?v=motj_X3Qaas` | `00:00` | `END` | `RefVideo-Agent-E` | `BLOCKED_HTTP_402` | `pipeline/KIZUNA_REFERENCE_VIDEO_ANALYSIS.md` | Documented D2R depth/stencil & Meteor/Blizzard lifecycle recorded |
| `som_every_boss` | `https://www.youtube.com/watch?v=xSgi9f6nWqU` | `00:00` | `END` | `RefVideo-Agent-E` | `BLOCKED_HTTP_402` | `pipeline/KIZUNA_REFERENCE_VIDEO_ANALYSIS.md` | Documented SoM color/contrast readability recorded |
| `som_mana_final_boss` | `https://www.youtube.com/watch?v=UZE9hTxfdkw` | `00:00` | `END` | `RefVideo-Agent-E` | `BLOCKED_HTTP_402` | `pipeline/KIZUNA_REFERENCE_VIDEO_ANALYSIS.md` | Pending funded key or local clip |
| `wow_midnight_raid` | `https://www.youtube.com/watch?v=EjHnsRKgtxw` | `00:00` | `END` | `RefVideo-Agent-D` | `BLOCKED_HTTP_402` | `pipeline/KIZUNA_REFERENCE_VIDEO_ANALYSIS.md` | Documented WoW hard-border raid telegraph grammar recorded |
| `poe2_jamanra_boss` | `https://www.youtube.com/watch?v=9qU6yR9FLNk` | `00:00` | `END` | `RefVideo-Agent-D` | `BLOCKED_HTTP_402` | `pipeline/KIZUNA_REFERENCE_VIDEO_ANALYSIS.md` | Documented PoE2 anticipation/recovery arc recorded |
| `poe2_act6_beast` | `https://www.youtube.com/watch?v=K88FvazfEPE` | `00:00` | `END` | `RefVideo-Agent-D` | `BLOCKED_HTTP_402` | `pipeline/KIZUNA_REFERENCE_VIDEO_ANALYSIS.md` | Pending funded key or local clip |
| `kizuna_live_5boss_before_after` | Local production Chromium captures | `0s` | `~9s–10s` each | `QA-Capture-Agent-H` | `COMPLETE` | `pipeline/KIZUNA_REFERENCE_VIDEO_FINDINGS.md`, `pipeline/video_qa_captures/` | Found flat purple AoE over hero, `[#]` floor corners, Frost dot-dissolve, `SEV` HUD drift |

---

## 5. Shared Engine Contracts (Helium Sole Ownership — Locked Before Dependent Edits)

No Flash-Lite worker may independently redefine these contracts; any interface change routes through **Helium**:
1. **Attack Execution & Trajectory:** `src/game/attack_execution_record.mjs`, `src/game/attack_trajectory_contract.mjs` (`0 px` err)
2. **Spatial & 38° Projection Unity:** `src/game/attack_spatial_contract.mjs` (`FLOOR_SQUASH = 0.6157`, `HEIGHT_SCALE = 0.7880`, `verify:38deg`)
3. **Telegraph & Material Grammar:** `src/game/telegraph_truth.mjs`, `MATERIAL_GRAMMARS`
4. **Animation Event Lifecycle (`T0–T7`):** `src/game/universal_animation_controller.mjs`
5. **Asset Registry & Pack Schema:** `src/game/kpack_streamer.mjs` (`KIZUNA_KPACK_RLE_V1`), `src/shared/kizuna_modular_part_kit.mjs` (`glbAttachment`)
6. **Universal Art & Shader Constants:** `src/shared/universe_art_bible.mjs`, `TARGET_MICRO_ASCII_CELLS = 1152000` (`src/shared/webgl_ascii_shader.mjs`)

---

## 6. Continuous Dispatch, QA Independence, Conflict Resolution & Checkpoints

- **Continuous Dispatch Loop (Do NOT Wait for Full Waves):**
  `Task completes -> Independent QA verifies (code + runtime + visual + protected SHA-256 + perf) -> Checkpoint updated -> File lease released -> Dependency DAG recomputed -> Immediately dispatch EVERY newly READY task.`
- **Wait-When-Necessary Conditions:** Wait ONLY when a task's target file is leased, upstream contract/dependency is unverified, exclusive GPU/browser lease is busy, or Creator sign-off is required. Meanwhile, dispatch unrelated `READY` CPU tasks.
- **No Self-Certification:** Implementing Flash-Lite agents do not mark their own tasks `COMPLETE`. Separate QA pass verifies tests, visual sheet, SHA-256 locks, and performance. Technical `PASS` never implies Creator artistic approval.
- **Conflict Resolution:** Preserve both findings -> compare authoritative evidence/contracts -> Helium resolves architecture -> escalate to Creator ONLY for genuine artistic/canonical choices (`SevF` name, `CG-01..CG-05`, `EXCEL_SLOT_TBD`).
- **Failure Recovery:** Preserve partial diff -> record exact failure -> release file lease -> fix prompt or reassign -> never restart completed work or repeat unchanged failing commands.
- **Durable Pre/Post-Compaction Checkpoint:** After every verified task, persist source hashes, test results, task status, DAG state, and rollback command into `pipeline/current_resume_checkpoint.json` (plus `git` tag/commit when appropriate). After compaction, reload canonical files instead of re-researching.
- **Stop Conditions:**
  - **Mode A (Neon — Current):** Deliver verified research, worklist, DAG, critical path, ETA, Wave 1 batch, and Creator gates -> **STOP for Creator approval.**
  - **Mode B (Helium — After Approval):** Continue dispatching continuously until **all safe authorized `READY` tasks are implemented and verified**, OR **no safe `READY` tasks remain** (only external/Creator-blocked items left).
- **Compact Progress Report Format (Max 8 Lines Per Update):**
  ```text
  COMPLETED: <task IDs>
  ACTIVE: <task IDs + file/resource leases>
  READY: <newly unlocked task IDs>
  WAITING: <task IDs + blocking dependency/Creator gate>
  CRITICAL PATH: FL-02 -> FL-06 -> FL-09 -> FL-14 (and FL-04 -> FL-05 -> FL-14)
  TESTS: <pass/fail counts + verify:38deg + check:budgets + SHA-256>
  CHECKPOINT: <git rev / checkpoint timestamp>
  NEXT: <immediate dispatched batch>
  ```

---

## 7. Asynchronous Critical Path DAG Diagram

```text
CRITICAL PATH A (Data/World): [FL-02: Gzip+Worker Pack] ──▶ [FL-06: Frost Under-Fill] ──▶ [FL-09: 5-Biome GLBs] ──┐
                                      │                                                           ▲                 │
                                      ├──▶ [FL-10: UI Split & Legacy] ──▶ [FL-11: 15m/A11y]       │                 ├──▶ [FL-14: 30-Boss QA Sweep]
                                      │                                   [FL-12: Anvil2D SDK]    │                 │         ▲
PARALLEL P0: [FL-01: Scrub TBD UI] ───┴──▶ (unlocks FL-10 & FL-09 terrain)                        │                 │         │
PARALLEL P0: [FL-03: 1.15M iGPU Shader] ──────────────────────────────────────────────────────────┘                 │         │
CRITICAL PATH B (Video/Visual): [FL-04: 30–60s QA CLI] ──▶ [FL-05: 38° Floor + Tier-3 Dim] ──▶ [FL-07: Material] ───┤         │
                                      │                                                    └──▶ [FL-08: 3-Beat] ────┘         │
                                      └──▶ [FL-13: Ref Video 60s Windows] *(BLOCKED: needs funded key or local clips)* ───────┘
```

---

## 8. Realistic Milestone ETA Schedule (Calibrated to Measured Velocity)

| Milestone | Scope | Agent-Hours | Optimistic | Likely | Pessimistic | Critical Path | Confidence | Primary Blockers |
| :--- | :--- | :---: | :---: | :---: | :---: | :--- | :---: | :--- |
| **1. Visual Calibration** | `FL-01`, `FL-03`, `FL-04`, `FL-05`, `FL-06` | `12–20 h` | `0.5 d` | `1.5 d` | `3.0 d` | `FL-04 → FL-05 → Capture` | **80%** | Software WebGL (SwiftShader) vs. real GPU |
| **2. Full Boss Attack Parity** | `FL-07`, `FL-08`, `FL-14` (`210/210` blind PASS + 25-boss video sweep) | `18–32 h` | `1.5 d` | `3.0 d` | `5.5 d` | `FL-05 → FL-07 → FL-14` | **70%** | `FL-13` `HTTP 402`, 5 `EXCEL_SLOT_TBD` slots, 3 KB stubs |
| **3. Complete Art & Environment** | `FL-02`, `FL-09` (gzip+worker pack, 5-biome `.glb` kits) | `24–45 h` | `2.5 d` | `5.0 d` | `9.0 d` | `FL-02 → FL-06 → FL-09 → FL-14` | **65%** | Authored `.glb` quality + Creator aesthetic review |
| **4. Cinematic & Onboarding** | `FL-11` (4-beat polish, 15m Golden Path, A11y) | `10–18 h` | `1.0 d` | `2.0 d` | `4.0 d` | `FL-10 → FL-11 → FL-14` | **75%** | `SevF` canonical display name decision |
| **5. KIZUNA Cold-Test Build** | Waves 1–5 (`FL-01..FL-12`, `FL-14`) | `60–105 h` | `5 d` | `9 d` | `16 d` | `FL-02 → FL-06 → FL-09 → FL-14` | **70%** | Creator approvals (`CG-01..03`, `SevF`) & `FL-13` unlock |
| **6. Anvil2D Engine Release (Product B)** | `FL-02`, `FL-03`, `FL-06`, `FL-10`, `FL-12` | `16–28 h` | `2 d` | `4 d` | `7 d` | `FL-02 → FL-06 → FL-10 → FL-12` | **85%** | Sandbox SHA-256 lock policy decision |
| **7. Public Gold 1.0** | Cold-Test + Hybrid Audio + Bundler + Runbooks A–F + Steam | `160–280 h` | `4 wks` | `7–10 wks` | `14 wks` | `Cold-Test → Audio/Bundler → Soaks/Playtests → Steam` | **60%** | Physical iGPU/LAN lab, human playtests, `CG-04` co-op scope |

---

## 9. Immediate First Dispatch Batch (Mode B Launch Upon Approval)

Dispatch **4 concurrent `READY` CPU tasks** (zero overlapping file leases; `1` heavy browser/GPU test reserved strictly for verification):
1. **`FL-01`** — Scrub live `EXCEL_SLOT_TBD` strings & add shipping guard (`KIZUNA.html`, `src/game/terrain_arena_system.mjs`, `tests/release_bugfixes_and_locked_rules.test.mjs`).
2. **`FL-02`** — Gzip streaming + Web Worker pack decode + 2-boss LRU cap (`src/game/kpack_streamer.mjs`, `src/game/kpack_decode_worker.mjs`, `server.js`).
3. **`FL-03`** — Weak-iGPU 5-tap Sobel + DPR budget + context-loss recovery keeping `1,152,000` cells (`src/shared/webgl_ascii_shader.mjs`).
4. **`FL-04`** — Standardized 30–60s live gameplay + diagnostic capture CLI (`scripts/tools/capture_gameplay_qa.mjs`, `package.json`).
