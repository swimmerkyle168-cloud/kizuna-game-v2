# KIZUNA — Reusable Engine & Original Sandbox Recovery Report

**Generated:** 2026-12-21  
**Authority Hierarchy:** `(A) Latest Creator Decisions → (B) Excel Specs (*_7_attacks_contracts.json) → (C) Original Sandbox Artwork (.kpack.json) → (D) Protected SHA-256 Locks → (E) Shared Engine Runtime`

## Protected Immutable Asset Baselines (SHA-256 Verified)
| Asset | Bytes | SHA-256 | Lock Status |
|---|---:|---|---|
| `KIZUNA_CREATOR_SANDBOX.html` | 1,228,396 | `faa231788bb96baeb4e5781a67ec5ed7fd42402d7e0723563d9012521cf50ef5` | IMMUTABLE LOCKED |
| `KIZUNA_Complete_Edition.html` | 1,383,445 | `88a9c5ef86016f180b398f81421d39eb80fa1170cdea1c78709dd445c5d37d7d` | IMMUTABLE LOCKED |
| `src/shared/kizuna_items_db_233.mjs` | 248,842 | `f86810ec6df07fe15670db8f867fb88f472db1e7640600662d76c6aeaa77ad66` | IMMUTABLE LOCKED |

## Table A — Historical Tool & Capability Recovery Audit
| Capability | Historical Sandbox / Forge | Current Production / Workspace | Classification |
|---|---|---|---|
| Boss & Attack Selection (A01–A07) | `KIZUNA_CREATOR_SANDBOX.html` | Restored & accessible via always-visible `#creator-topbar` | `WORKING_NOW` |
| Character Forge (8-dir ASCII rigs) | `KIZUNA_CHARACTER_FORGE.html` | Full tabs intact + `SYNC: READY` header badge | `WORKING_NOW` |
| Item Forge (233 named relics) | `KIZUNA_CHARACTER_FORGE.html?tab=items` | Accessible directly from `#creator-topbar` | `WORKING_NOW` |
| Part Catalog & Kitbashing | `KIZUNA_CHARACTER_FORGE.html?tab=catalog` | Accessible directly from `#creator-topbar` | `WORKING_NOW` |
| Inspector / 3-Tier Cold Review | `KIZUNA_COLD_REVIEW.html` | Accessible directly from `#creator-topbar` | `WORKING_NOW` |
| Live Cross-Tab Sync (`BroadcastChannel`) | Missing previously | Added `src/forge/live_sync_bridge.mjs` (`DRAFT → VALIDATED → APPROVED → PROMOTED → ROLLED_BACK`) | `WORKING_NOW` |
| External Cold-Test Video Archives | Not stored in repo workspace | Cannot inspect externally hosted videos | `UNVERIFIED` |
| Future-Game Reusability (Zero KIZUNA IDs) | Untested | Verified by `tests/reusable_engine_future_game.test.mjs` | `WORKING_NOW` |
