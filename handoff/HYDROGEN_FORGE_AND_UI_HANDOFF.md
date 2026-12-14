# HYDROGEN ENGINEERING HANDOFF — KIZUNA FORGE & UI MODERNIZATION

## 1. Critical Path & Architecture Summary

- **Legacy Purge & Hardened Express Server**: 12 retired yellow sandbox files deleted with cryptographic manifest in `pipeline/kizuna_legacy_purge_receipt.json`; retired routes return HTTP `410`; `server.js` enforces an explicit static mount allowlist and exposes Firebase client config via `/api/firebase-config`.
- **In-House 3D Forge (`src/forge/*` + `KIZUNA_CHARACTER_FORGE.html`)**:
  - `asset_registry.mjs`: Exact ID catalog resolution (no fuzzy filename heuristics), 4-part independent weapon assembly (`WEAPON_NODE_{GRIP,POMMEL,GUARD,BLADE}`), surgical part replacement, and hole-free bilateral shoulder/collarbone/trapezius underlay.
  - `rigging_skinning.mjs`: All 9 body plans (`biped`, `quadruped`, `floating_biped`, `giant`, `winged`, `mounted`, `serpentine`, `segmented`, `amorphous`), real `THREE.Bone` + `THREE.Skeleton` + `THREE.SkinnedMesh`, 2-bone IK/FK with biomechanical joint limits, weight painting/validation, explicit sockets, and morph-target + bone-transformed CPU ASCII 128×74 rasterizer.
  - `animation_timeline.mjs`: `THREE.AnimationClip` / `AnimationMixer` keyframes (`STEP`/`LINEAR`/`CUBICSPLINE`), 7-attack boss presets, event tags, root motion, socket trails, and secondary springs.
  - `materials_vfx.mjs`: Strict 9-Layer material contract + non-destructive faceted Crystal Shell Growth modifier.
  - `history_intent_export.mjs`: Command Undo/Redo, 8-class Intent Router, live ASCII pixel-diff verification gates, and deterministic 11-stage `.GLB` + v5 pack export.
- **Playable Game UI, Shared Inspector & Hybrid Cloud Saves (`src/game/*` + `KIZUNA.html`)**:
  - `ui_theme.css`: *Forged Citadel & Arcane Instrumentation* tokens (`Cinzel`, `Plus Jakarta Sans`, `JetBrains Mono` `tabular-nums`, WCAG AA contrast, `prefers-reduced-motion`).
  - `artifact_inspector.mjs`: Shared Level 1 Hover/Focus Quick Tooltip (`64px` Canvas2D) and Level 2 Right-Click / `[I]` Expanded Non-Destructive Inspection Modal (`128px` Canvas2D, Aura ON/OFF, roll bands, spell telemetry + `INCOMPLETE_UNIQUE_ITEM_DATA` guard, Compare vs. Equipped).
  - `cloud_save.mjs` + `firestore.rules` + `firebase-blueprint.json`: Lazy CDN ESM Google Auth + manual Cloud Backup/Restore (`users/{uid}/saves/primary`) with zero gameplay-loop network calls, strict owner/email-verified rules, zero PII, and ESLint security validation.

## 2. Immutable Protected Assets

- `KIZUNA_Complete_Edition.html` (sha256 intact)
- `KIZUNA_CREATOR_SANDBOX.html` & `kizuna-2-handoff/KIZUNA_CREATOR_SANDBOX.html`
- `kizuna-2-handoff/models/source/frost/frost_full_body_ascii_golden_v1.json`
- `kizuna-2-handoff/scripts/lib/kizuna_items_db_233.mjs`
- All 16 frozen pre-Vespa files verified by `npm run pipeline:audit`.

## 3. Verification & Resume Commands

```bash
node --test tests/*.test.mjs
npm run pipeline:audit
npx eslint firestore.rules
npm run build && npm run lint
```
