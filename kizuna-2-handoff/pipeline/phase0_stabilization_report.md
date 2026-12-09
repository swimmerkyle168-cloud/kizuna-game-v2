# KIZUNA Phase 0 Stabilization & Frost Calibration Report

Generated: `2026-12-07T01:14:56.559Z`  
Schema: `1.1.0-phase0-stabilization-ledger`  
Live Game Untouched (`KIZUNA_Complete_Edition.html`): **VERIFIED** (`sha256: 88a9c5ef86016f180b398f81421d39eb80fa1170cdea1c78709dd445c5d37d7d`)  
Frost Ownership Lock: **Frost** (`frost`) · Instrument: `CRYSTAL_STAFF` · Release Socket: `STAFF_TIP`  
Sandbox Parity Status: **PASS_SANDBOX_FIXTURE_PARITY**

## 1. Explicit Artifact Status Inventory (15-Field Contract)

| Path | Asset | Status | Freshness | SHA-256 | Command |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `KIZUNA_Complete_Edition.html` | kizuna_live_game | **CREATOR_APPROVED** | FRESH | `88a9c5ef86016f…` | `sha256sum KIZUNA_Complete_Edition.html` |
| `pipeline/authority/frost.authority.json` | frost | **CREATOR_APPROVED** | FRESH | `4f72af63ddd6ae…` | `node scripts/kizuna_pipeline.mjs validate frost` |
| `models/source/frost/frost_full_body_ascii_golden_v1.json` | frost | **CREATOR_APPROVED** | FRESH | `b0e1477d80bb62…` | `node scripts/kizuna_pipeline.mjs build frost` |
| `models/interchange/frost/frost_ice_maiden_neutral.glb` | frost | **EXECUTED_PASS** | FRESH | `ae02e3c613ef22…` | `node scripts/build_frost_3d_attack_calibration.mjs` |
| `models/export/frost_3d_attack_calibration_runtime.json` | frost | **EXECUTED_PASS** | FRESH | `babf3b4715ed6c…` | `node scripts/build_frost_3d_attack_calibration.mjs` |
| `FROST_PLAYABLE_25D_SANDBOX.html` | frost | **EXECUTED_PASS** | FRESH | `5e20b45af258fb…` | `node --check & HTTP 200 GET /FROST_PLAYABLE_25D_SANDBOX.html` |
| `models/interchange/frost/frost_bolt_projectile.glb` | frost_projectile_family1 | **EXECUTED_PASS** | FRESH | `597783dfacf03a…` | `node scripts/build_frost_projectile_calibration.mjs` |
| `models/export/frost_projectile_family1_runtime.json` | frost_projectile_family1 | **EXECUTED_PASS** | FRESH | `efbbd5b3e0d226…` | `node scripts/build_frost_projectile_calibration.mjs` |
| `FROST_PROJECTILE_SANDBOX.html` | frost_projectile_family1 | **EXECUTED_PASS** | FRESH | `59f42cd059f611…` | `node --check & HTTP 200 GET /FROST_PROJECTILE_SANDBOX.html` |
| `models/source/frost/frost_automated_gates_report.json` | frost | **EXECUTED_PASS** | FRESH | `dcda2d1b7ffd84…` | `node scripts/run_frost_automated_gates.mjs` |
| `KIZUNA_CREATOR_REVIEW_HUB.html` | phase0_hub | **EXECUTED_PASS** | FRESH | `151e598878e210…` | `node --check & HTTP 200 GET /KIZUNA_CREATOR_REVIEW_HUB.html` |
| `models/source/lina/lina_disassembly_report.json` | lina_reverse | **EXECUTED_PASS** | FRESH | `96ed1fa6692262…` | `node scripts/build_lina_disassembly.mjs` |
| `models/interchange/lina/lina_reverse_neutral.glb` | lina_reverse | **PLANNED** | NOT_APPLICABLE_UNRUN | `—` | `—` |
| `models/interchange/moonhowl/moonhowl_quadruped_neutral.glb` | moonhowl | **PLANNED** | NOT_APPLICABLE_UNRUN | `—` | `—` |
| `models/source/frost/frost_3d_model.mjs` | frost | **SUPERSEDED** | SUPERSEDED | `83d037e73347d0…` | `—` |

## 2. Normalized Automated Gates (12 Premortem + 6 Phase 0 Hard Gates: 18/18 PASS)

| Gate | Status |
| :--- | :--- |
| `GATE_01_ONE_COMMAND_REPRODUCIBILITY` | PASS |
| `GATE_02_AUTHORITY_STATUS_LOCKED` | PASS |
| `GATE_03_SEMANTIC_DISSECTION_COMPLETE` | PASS |
| `GATE_04_NEUTRAL_3D_FIDELITY_AND_UNLIT_APPROVAL` | PASS |
| `GATE_05_BODY_ONLY_ANIMATION_ENERGY_OFF` | PASS |
| `GATE_06_ENERGY_SOURCE_AND_CAUSALITY_NO_SILHOUETTE_OUTLINE` | PASS |
| `GATE_07_ELEMENT_BY_ELEMENT_ASCII_COMPLETENESS` | PASS |
| `GATE_08_TEMPORAL_STABILITY_GE_90_PCT_TARGET_95_CRIT_97` | PASS |
| `GATE_09_LOCKED_NATIVE_8DIR_ORTHO_ZERO_CLIPPING` | PASS |
| `GATE_10_SANDBOX_FIXTURE_HASH_PARITY` | PASS |
| `GATE_11_CALIBRATION_CLASSES_BEFORE_ROSTER_ROLLOUT` | PASS |
| `GATE_12_LIVE_GAME_UNTOUCHED_UNTIL_CREATOR_INTEGRATION_APPROVAL` | PASS |
| `GATE_A_GOLDEN_FIXTURE_REGRESSION` | PASS |
| `GATE_B_CONCEPT_ELEMENT_OMISSION_AUDIT` | PASS |
| `GATE_C_MATERIAL_SEMANTIC_ID_PURITY` | PASS |
| `GATE_D_MANUAL_CORRECTION_PATCH_LOADER` | PASS |
| `GATE_E_CANVAS2D_ROUND_TRIP_PARITY` | PASS |
| `GATE_F_CANVAS2D_PERFORMANCE_BENCHMARK` | PASS |

## 3. Measured Quality Telemetry

- **Frost Boss Temporal Stability**: `95.12%` min (`>=90%`), `99.34%` avg (`>=95%`), `1137` active moving cells/frame, `94.9%` min base detail preserved (`>=94%`).
- **Frost Projectile Family 1 Stability**: `99.53%` min, `99.81%` avg, `99.22%` critical-core (`>=97%`).
- **Camera Margins**: Boss 8-dir `22px` (0 clipped), Projectile 8-dir `33px` (0 clipped) — both `>= 20px`.
- **Release Socket Alignment (`STAFF_TIP`)**: 3D error `0 wu` (`<=0.001`), projected pre-snap `0 px` (`<=0.25`), exact same snapped integer pixel `[289, 80]`.
- **ID Buffer Purity**: `0` unknown semantic/material pixels across all scanned buffers.
- **Canvas2D Round-Trip Parity**: `1047136` cells verified, `0` mismatches.
- **Canvas2D Subsystem Render Budget**: Worst heavy combat scenario (`boss_plus_projectiles_and_impacts`) `p95=1.345ms` (`<=8ms`), `p99=3.407ms` (`<=12ms`).
