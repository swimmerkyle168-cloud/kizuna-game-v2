# KIZUNA — Attack Engine Gap Matrix (Wave 2–5)

## 1. Single Authoritative Execution Contract
| Concern | Legacy Risk | Upgraded Module / Contract | Status |
|---|---|---|---|
| Shared Trajectory | Separate telegraph vs mover math | `src/game/attack_trajectory_contract.mjs` (`evaluateTrajectoryAtTick`, `samplePredictedTrajectory`) | CLOSED (`0 px` err) |
| Lifecycle Timeline (`T0–T7`) | Implicit per-boss timers | `src/game/attack_execution_record.mjs` (`LIFECYCLE_STAGES`, `TIMELINE_TICKS`) | CLOSED |
| Continuous Swept Contact | Fast-projectile tunneling | `sweptSegmentCircleDistSq` inside `simulateAttackExecutionTrace` | CLOSED (`0` false safe) |
| Ring-Buffer Trail Alignment | Detached wake / GC churn | Pre-allocated `Float32Array(14)` ring buffer (`pushProjectileTrailSample`) | CLOSED (`0 px` err) |
| Duplicate Damage Prevention | Multi-tick overlapping hits | Per-cast target deduplication key inside `AttackExecutionRecord` | CLOSED (`0` duplicates) |
| Scale Budget Enforcement | AoE radius leaking into bolt stamps | Separated `rawProjRadius` (`halfW`) vs `aoeR` + `isHeavyIntended` check | CLOSED (`210/210` PASS) |
| Root-Cause Taxonomy | Ad-hoc debugging | Standardized `ROOT_CAUSE_TAXONOMY` (13 codes) | CLOSED |
| Sandbox Replay & Scrub | Static inspection only | **Video Lab** tab (`src/forge/video_lab_panel.mjs`) with Play/Pause, `-1f/+1f`, `T0–T7`, overlays, JSON export | CLOSED |
| Live YouTube Frame Matching | No API key / YouTube bot gate | Server-side `@google/genai` analyzer (`src/server/gemini_video_analyzer.mjs`) | `API_KEY_REQUIRED` |

## 2. Audit Catch Fixed During Wave 5
During the first run of `scripts/audit_210_video_lab_parity.mjs`, **141 / 210** boss attacks flagged `PROJECTILE_SCALE_ERROR` because `attack_execution_record.mjs` passed `spec.aoeR * 0.25` into `resolveProjectileScaleProfile` (inflating AoE rings like `frost:A03–A06` into `heavy_signature` `78 px` bolts) and flagged legitimate wide melee sweeps (`ronin:A01`) as unintended oversized projectiles. Decoupling projectile radius from AoE radius and marking `isHeavyIntended` cleanly brought the suite to **210 / 210 PASS** while still enforcing `< 72 px` on every standard non-heavy projectile.
