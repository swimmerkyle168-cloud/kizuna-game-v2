# KIZUNA — Chat Requirements Traceability Matrix

**Date:** 2026-12-20  
**Epistemic Disclosure:** Pre-compaction verbatim chat turns beyond the accessible session summary are **not directly readable** in this context. Only accessible requirements, clarifying answers, and verified repository records (`pipeline/CREATOR_DECISIONS_RECORD.json`, `pipeline/KIZUNA_COMPLETION_WORKLIST.json`) are traced below.

| Requirement / Directive | Source | Status | Implementing Files | Verification Evidence | CMP Task |
| --- | --- | --- | --- | --- | --- |
| Consolidate new engine into existing runtime (no parallel engine) | User Req #1 | IMPLEMENTED_VERIFIED | `src/game/universal_animation_controller.mjs`, `combat_engine.mjs`, `boss_director.mjs`, `arena_renderer.mjs` | `tests/engine_consolidation_parity.test.mjs`, live Chromium | CMP-12/13 |
| Visual-only hitstop with zero simulation pause | Clarifying Answer | IMPLEMENTED_VERIFIED | `src/game/universal_animation_controller.mjs`, `combat_engine.mjs` | `engine_profiler_and_insights.test.mjs`, Sandbox 16-frame trace | CMP-12 |
| LAN host reuses canonical boss director & 2.5D spatial contract | Clarifying Answer | IMPLEMENTED_VERIFIED | `src/game/lan_multiplayer_server.mjs`, `lan_coop_client.mjs` | `docs/LAN_VERIFICATION_REPORT.md` (0/360 mismatch), `architecture_boundaries_and_schemas.test.mjs` | CMP-17 |
| ASCII-styled secondary motion spring trails matching palette | Clarifying Answer | IMPLEMENTED_VERIFIED | `src/game/arena_renderer.mjs`, `universal_animation_controller.mjs` | Sandbox Wobble A01 trace, zero filters/shadows | CMP-09 |
| Keep `KIZUNA_CREATOR_SANDBOX.html` SHA-256 locked, share via modules | Clarifying Answer | IMPLEMENTED_VERIFIED | `src/forge/sandbox_calibration_overlay.mjs` (`1.0.0-cmp22`) | `tests/protected_baseline_lock.test.mjs` PASS | CMP-22 |
| Execute approved SoM & Midway research transfer plan | User Req #3–4 | IMPLEMENTED_VERIFIED | `pipeline/KIZUNA_ENGINE_TRANSFER_MATRIX.md`, `universal_animation_controller.mjs` | Unit + browser checks | CMP-12/13 |
| Four-tier audit + premortem + Unreal/Unity/Godot profiler transfers | User Req #5–6 | IMPLEMENTED_VERIFIED | `src/game/engine_profiler_insights.mjs`, `sandbox_calibration_overlay.mjs`, `KIZUNA.html` | Live `F3` HUD (`avg 5.525 ms`, `p95 13.3 ms`) + `engine_profiler_and_insights.test.mjs` | CMP-18/22 |
| Implement, don't replan; follow `CMP-01..25` | User Req #7 | IMPLEMENTED_VERIFIED | `pipeline/KIZUNA_COMPLETION_WORKLIST.json` (no new master plan created) | Updated in-place | ALL |
| Deploy `CMP-02` Firestore rules (`deploy cmp02`) | Clarifying Answer #9 | DEPLOYED_CAVEAT | `firestore.rules`, `src/game/cloud_save.mjs`, `server.js` | `npx eslint firestore.rules` PASS + `fax.DeployRules` `{}` (JDK emulator absent in container) | CMP-02 |
| Keep `Storm Sovereign` held (`hold storm`) | Clarifying Answer #9 | HELD_BY_CREATOR | `src/game/contracts.mjs`, `boss_director.mjs`, `current_resume_checkpoint.json` | Still flagged `EXCEL_SLOT_TBD` | CMP-14 |
| Stable `src/game/` paths with clean domain boundaries | Clarifying Answer #9 | IMPLEMENTED_VERIFIED | `tests/architecture_boundaries_and_schemas.test.mjs` | 2/2 PASS, zero mass file moves | CMP-03 |
| Central schema validation (14 contracts) & safe helper boundaries | Clarifying Answer #9 | IMPLEMENTED_VERIFIED | `src/shared/boundary_schemas.mjs` | `tests/architecture_boundaries_and_schemas.test.mjs` PASS | CMP-03/24 |
| Canonical developer docs (`README` + 7 `docs/*.md`) | User Req #8–9 | IMPLEMENTED_VERIFIED | `README.md`, `docs/ARCHITECTURE.md`..`PERFORMANCE.md` | All 8 docs written & grounded | CMP-20 |
| 6 completion/ETA/premortem Markdown reports in `pipeline/` | User Req #8–9 | IMPLEMENTED_VERIFIED | `pipeline/KIZUNA_*.md` (6 files) | Written & grounded in measured data | CMP-21 |
| Preserve 6 benchmark boss SHA-256 locks & Wave 1 wing frames | Ongoing Gate | IMPLEMENTED_VERIFIED | `models/pack/boss_*.kpack.json`, `core_heroes.kpack.json` | `protected_baseline_lock.test.mjs` 6/6 intact | CMP-01/10 |
| Separate dev tools (HTTP 403 in prod) from live player mode | Prior Verified | IMPLEMENTED_VERIFIED | `server.js`, `KIZUNA.html` | Cold Chromium `?dev=1` + prod guard tests | CMP-02/20 |
| Fix 100-run QC UX bugs (LAN modal, Escape traps, emblem centering) | Prior Verified | IMPLEMENTED_VERIFIED | `KIZUNA.html`, `src/game/ui_theme.css` | `docs/PLAYER_100RUN_QC_REPORT.md` (100/100 PASS) | CMP-15/25 |
| Real human playtest / hardware GPU / physical 2-PC LAN | External Gate | EXTERNAL_PENDING | N/A | Clearly flagged pending outside container | CMP-17/18/25 |
