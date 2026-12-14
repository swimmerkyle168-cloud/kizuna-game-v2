# KIZUNA Legacy Code Cleanup & Production Optimization Report

Generated: 2026-12-13T17:15:19.663Z

## Workspace Footprint Reality Check
- **Lean Playable Runtime (`src/game/` + `KIZUNA.html`)**: ~332.1 KB source + **348.33 MB** compressed `.kpack.json` assets (streamed 1 active boss + 1 preload at a time).
- **Raw Expanded Exports (`models/export/`)**: **1.02 GB** (authoring/verification only, NOT loaded by `/play`).
- **Legacy Handoff Folder (`kizuna-2-handoff/`)**: **1.25 GB** (holds old Muse/Copilot review pages alongside v5 audit scripts & item DB).

## Proven Classification Summary
- **ACTIVE_REQUIRED**: 4
- **DEVELOPMENT_ONLY**: 3
- **CONDITIONALLY_REQUIRED**: 3
- **DEAD_UNREACHABLE**: 1
- **LEGACY_SUPERSEDED**: 11
- **UNKNOWN_DEPENDENCY**: 1
- **DUPLICATE_IMPLEMENTATION**: 1

## Candidate Register (Prove Before Deleting)
- **`KIZUNA.html`** — `ACTIVE_REQUIRED` → *KEEP_AND_UPGRADE*: Primary playable v2 HTML5 shell served on /play.
- **`server.js`** — `ACTIVE_REQUIRED` → *KEEP*: Express HTTP server on port 3000 with gzip static streaming for .kpack/.json.
- **`src/game/`** — `ACTIVE_REQUIRED` → *KEEP*: Modular combat, boss director, loot economy, item art engine, audio, kpack streamer, save/codex, and Dacerd story.
- **`models/pack/`** — `ACTIVE_REQUIRED` → *KEEP_WITH_LRU_EVICTION*: Compressed sparse RLE .kpack.json runtime packs (349 MB total vs 1.1 GB raw JSON exports).
- **`KIZUNA_CHARACTER_FORGE.html`** — `DEVELOPMENT_ONLY` → *KEEP_ISOLATED_FROM_PLAY*: Authoring tool for characters & modular 233-item visual Forge (/forge and default /). Isolated from /play shipping runtime.
- **`KIZUNA_CREATOR_SANDBOX.html`** — `DEVELOPMENT_ONLY` → *KEEP_LOCKED_PARITY*: Authoritative blue Creator Sandbox (/kizuna). Must match kizuna-2-handoff/KIZUNA_CREATOR_SANDBOX.html byte-for-byte per Pipeline v5 lock.
- **`KIZUNA_Complete_Edition.html`** — `CONDITIONALLY_REQUIRED` → *KEEP_IMMUTABLE_BASELINE*: Protected immutable historical baseline checked by sha256 in kizuna_pipeline.mjs & pipeline_quality_gates_v5.json.
- **`pipeline_quality_gates_v3.json`** — `CONDITIONALLY_REQUIRED` → *KEEP_UNTIL_RUN_HANDOFF_UPDATED*: Referenced explicitly by scripts/run-handoff.mjs SYNC_FILES — grep alone misses it, proved required by build sync.
- **`app/applet/scripts/patch_sandbox_tabs.mjs`** — `DEAD_UNREACHABLE` → *SAFE_TO_REMOVE_AFTER_CREATOR_REVIEW*: Accidental nested /app/applet/ path created by an earlier one-off patch script; not referenced by package.json, server.js, or pipeline audit.
- **`models/export/`** — `CONDITIONALLY_REQUIRED` → *EXCLUDE_FROM_SHIPPING_BUNDLE_OR_ARCHIVE_AFTER_GATE_UPDATE*: 1.07 GB raw expanded exports; runtime /play uses models/pack/, but kizuna_pipeline.mjs verifies export mirror parity with kizuna-2-handoff/models/export/.
- **`kizuna-2-handoff/ROSTER_REVIEW.html`** — `LEGACY_SUPERSEDED` → *EXCLUDE_FROM_PRODUCTION_AND_STAGE_REMOVAL_WITH_GATE_UPDATE*: Superseded yellow/fragmented review sandbox replaced by clean blue KIZUNA_CREATOR_SANDBOX.html (currently marked ARCHIVED_REGRESSION_ONLY).
- **`kizuna-2-handoff/FROST_ATTACK_SANDBOX.html`** — `LEGACY_SUPERSEDED` → *EXCLUDE_FROM_PRODUCTION*: Superseded per-attack preview sandbox replaced by unified KIZUNA_CREATOR_SANDBOX.html.
- **`kizuna-2-handoff/FROST_PROJECTILE_SANDBOX.html`** — `LEGACY_SUPERSEDED` → *EXCLUDE_FROM_PRODUCTION*: Superseded projectile preview sandbox replaced by unified KIZUNA_CREATOR_SANDBOX.html.
- **`kizuna-2-handoff/FROST_PLAYABLE_25D_SANDBOX.html`** — `LEGACY_SUPERSEDED` → *EXCLUDE_FROM_PRODUCTION*: Superseded prototype 2.5D sandbox replaced by KIZUNA.html (/play) and KIZUNA_CREATOR_SANDBOX.html.
- **`kizuna-2-handoff/FROST_CAUSAL_ANIMATION_SANDBOX.html`** — `LEGACY_SUPERSEDED` → *SAFE_TO_REMOVE_AFTER_CREATOR_REVIEW*: Early Frost causal animation preview superseded by unified KIZUNA_CREATOR_SANDBOX.html.
- **`kizuna-2-handoff/KIZUNA_CREATOR_REVIEW_HUB.html`** — `LEGACY_SUPERSEDED` → *EXCLUDE_FROM_PRODUCTION*: Superseded review hub replaced by unified KIZUNA_CREATOR_SANDBOX.html.
- **`kizuna-2-handoff/ENERGY_LIGHTING_CALIBRATION_REVIEW.html`** — `LEGACY_SUPERSEDED` → *SAFE_TO_REMOVE_AFTER_CREATOR_REVIEW*: Calibration review HTML from earlier Muse/Copilot turn; superseded by KIZUNA_CREATOR_SANDBOX.html & Forge.
- **`kizuna-2-handoff/NINETEEN_BOSS_COMPLETENESS_REVIEW.html`** — `LEGACY_SUPERSEDED` → *SAFE_TO_REMOVE_AFTER_CREATOR_REVIEW*: Older 19-boss completeness page superseded by 28-boss roster & Forge Gates view.
- **`kizuna-2-handoff/insert_item_ui.cjs`** — `LEGACY_SUPERSEDED` → *SAFE_TO_REMOVE_AFTER_CREATOR_REVIEW*: Old CommonJS DOM injection script superseded by modular Item Forge Studio + src/game/item_art_engine.mjs.
- **`scripts/patch_forge_gizmo.mjs`** — `LEGACY_SUPERSEDED` → *SAFE_TO_REMOVE_AFTER_CREATOR_REVIEW*: Completed historical patch script for Forge gizmos (patch already integrated into KIZUNA_CHARACTER_FORGE.html).
- **`scripts/patch_sandbox_features.mjs`** — `LEGACY_SUPERSEDED` → *SAFE_TO_REMOVE_AFTER_CREATOR_REVIEW*: Completed historical patch script for sandbox tabs (already integrated).
- **`public/assets/aistudio/`** — `DEVELOPMENT_ONLY` → *KEEP_AS_CREATOR_REFERENCE_EXCLUDE_FROM_DIST*: Uploaded chat attachments (prompt specs & reference screenshots) saved by AI Studio.
- **`firebase-applet-config.json`** — `UNKNOWN_DEPENDENCY` → *DO_NOT_DELETE_PROTECTED_BY_SERVER*: Template AI Studio Firebase config exposed via server.js:/api/firebase-config; unused by KIZUNA.html (local-first localStorage policy). Kept untouched per server.js PROTECTED_PATHS.
- **`core_items.kpack.json (9-type generic icons)`** — `DUPLICATE_IMPLEMENTATION` → *SUPERSEDE_ITEM_ICONS_KEEP_PROJECTILES*: Previously forced all 233 items to render from 9 generic base-type sprites; world drops & UI now upgrade to modular per-item Canvas2D Atlas (src/game/item_art_engine.mjs) while keeping weaponProjectiles & specialSpells in core_items.kpack.json.
