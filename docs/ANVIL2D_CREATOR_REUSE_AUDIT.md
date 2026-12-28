# Anvil2D / KIZUNA — Creator Forge Reuse & Context Ownership Audit (Wave 1)

> **Scope:** Source-verified audit of `KIZUNA_CREATOR_SANDBOX.html`, `KIZUNA_CHARACTER_FORGE.html`, `KIZUNA_COLD_REVIEW.html`, all `src/forge/*.mjs` modules, and `server.js` prior to Wave 1 Studio UI & disk-sync upgrades. Zero files deleted; zero `.kpack.json` or `kizuna_items_db_233.mjs` IDs altered.

---

## 1. WebGL & Canvas Context Ownership Audit

| Surface / Module | `new THREE.WebGLRenderer` Count | Rendering Owner | Tab-Switch Cleanup | Risk Status |
|---|---:|---|---|---|
| `src/forge/*.mjs` (all 19 modules) | `0` | Pure Canvas2D + pure JS helpers | `unified_studio_ui.mjs` cancels `animRaf` on every tab switch | **CLEAN** |
| `src/forge/candidate_preview_renderer.mjs` | `0` | Pure Canvas2D (`renderCandidatePreview`) | Stateless per-frame draw | **CLEAN** |
| `KIZUNA_CREATOR_SANDBOX.html` | `0` inline | Shared singleton `renderArenaBiome3D` (`src/shared/three_world_scenes.mjs`) | Single shared WebGL context | **CLEAN** |
| `KIZUNA_CHARACTER_FORGE.html` | `1` (line `2192`) | Local Three.js viewport + shared `renderArenaBiome3D`, `renderPartPreview3D`, `renderItemArtifact3D` | Reuses single local renderer | **SAFE** |
| `KIZUNA_COLD_REVIEW.html` | `0` | Pure Canvas2D / DOM review sheet | No GPU context allocation | **CLEAN** |

**Verdict:** Switching Studio tabs never allocates competing or leaked `WebGLRenderer` contexts.

---

## 2. Capability Reuse Matrix

| Capability / Module | Status | Key Reusable Exports / Routes | Notes / Wave 1 Action |
|---|---|---|---|
| **Unified Studio Overlay** (`src/forge/unified_studio_ui.mjs`) | `WORKING_BUT_DISCONNECTED` | `initUnifiedStudioOverlay()`, `window.__KIZUNA_UNIFIED_STUDIO__` | Clipping at `1280x720`, duplicate verdict/mode bars, 18-tab horizontal scrollbar, missing unified right-rail sync. **Repaired in Wave 1.** |
| **Candidate Preview Renderer** (`src/forge/candidate_preview_renderer.mjs`) | `WORKING_END_TO_END` | `renderCandidatePreview(ctx, w, h, candidateId, mode, timeSec, splitRatio)` | Pure Canvas2D, zero `ctx.filter`/`shadowBlur`. Reused with centered `Fit / 1x / 2x` zoom & backdrop swatch. |
| **Candidate Compare Ledger** (`src/forge/candidate_compare_ledger.mjs`) | `WORKING_BUT_DISCONNECTED` | `createCandidateCompareLedger`, `CandidateCompareLedger`, `mountGlobalColdVerdictBar`, `COLD_TEST_VERDICTS`, `PREVIEW_MODES` | Synced only to `creator_cold_verdicts.json` and showed static `Synced` text before confirmation. **Upgraded to honest disk sync in Wave 1.** |
| **Review Notes Disk Sync** (`server.js` + `src/forge/studio_review_notes_sync.mjs`) | `MISSING` | `GET /api/studio/review-notes`, `POST /api/studio/review-notes` | Added atomic `.tmp -> rename` per-path async write queue writing `CREATOR_COLD_TEST_NOTES.json`, `CREATOR_COLD_TEST_NOTES.md`, and syncing `CREATOR_ART_REVIEW_QUEUE.md`. |
| **Legacy Cold Verdicts API** (`server.js`) | `WORKING_END_TO_END` | `GET /api/cold-verdicts`, `POST /api/cold-verdicts` | Preserved for backward compatibility and kept mirrored with `CREATOR_COLD_TEST_NOTES.json`. |
| **Unified Layered Forge** (`src/forge/unified_layered_forge.mjs`) | `WORKING_END_TO_END` | `createLayeredForgeDocument`, `createForgeHistoryController`, `mountUnifiedLayeredForgeDrawer` | Undo/redo history controller reusable across Forge views. |
| **Asset Registry** (`src/forge/asset_registry.mjs`) | `WORKING_END_TO_END` | `AssetRegistry`, `buildDefaultAssetRegistry`, `DEFAULT_FORGE_ASSET_REGISTRY`, `computeDeterministicContentHash`, `assembleModularWeapon`, `swapWeaponSubComponent`, `ensureAnatomicalUnderlay` | Authoritative modular parts & deterministic content hash helpers. |
| **Rigging & Skinning** (`src/forge/rigging_skinning.mjs`) | `WORKING_END_TO_END` | `BODY_PLANS`, `JOINT_LIMITS`, `createBodyPlanSkeleton`, `computeAutoWeights`, `normalizeVertexWeights`, `enforceRigJointLimits` | Clean Three.js skeleton/skinning pipeline. |
| **Nano Banana Client** (`src/forge/nano_banana_client.mjs` + `server.js`) | `WORKING_END_TO_END` | `mountNanoBananaStudioWidget`, `/api/nano-banana/*` (status, candidates, generate, cancel, import, review, promote, rollback) | Server-side guarded with `requireDevStudioWriteAccess`. |
| **Attack Dope Sheet** (`src/forge/attack_dope_sheet.mjs`) | `WORKING_END_TO_END` | `ATTACK_SLOT_IDS`, `normalizeCustomAttackSpec`, `renderTelegraphPreview38`, `mountAttackDopeSheet` | Pure 38° telegraph preview helpers. |
| **Calibration Overlay** (`src/forge/sandbox_calibration_overlay.mjs`) | `WORKING_END_TO_END` | `drawSandboxCalibrationOverlay`, `drawWave2ForensicOverlay`, `createSandboxCalibrationController` | Upgraded to thin 4-corner ground brackets (zero torso occlusion). |
| **Excel Sync Exporter** (`src/forge/excel_sync_exporter.mjs`) | `WORKING_END_TO_END` | `buildSpreadsheetMlWorkbook`, `buildSandboxMasterSyncBundle`, `triggerBrowserDownload` | Preserved and wired cleanly to right header button without clipping. |
| **Live Sync Bridge** (`src/forge/live_sync_bridge.mjs`) | `WORKING_END_TO_END` | `createEngineLiveSyncBridge` | BroadcastChannel + local draft lifecycle (`DRAFT -> VALIDATED -> APPROVED -> PROMOTED -> ROLLBACK`). |
| **Character / Item / Mod APIs** (`server.js`) | `WORKING_END_TO_END` | `/api/forge/characters*`, `/api/forge/items*`, `/api/forge/mods*`, `/api/glb/*` | All read routes use `requireDevToolsAccess`; all writes use `requireDevStudioWriteAccess`. |

---

## 3. Protected Assets & Invariants Preserved

- SHA-256-locked `.kpack.json` packs (`ronin`, `brinebeard`, `frost`, `lina_reverse`, `vespa`, `moonhowl`) — untouched.
- `public/assets/aistudio/*.mp4` reference videos — untouched.
- `src/shared/kizuna_items_db_233.mjs` canonical item IDs — read-only, untouched.
- `KIZUNA_CHARACTER_FORGE.html` & `KIZUNA_COLD_REVIEW.html` standalone functionality — preserved intact.
