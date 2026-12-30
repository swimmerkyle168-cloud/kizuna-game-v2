---
name: modular-kpack-kmap-kwad-mod-pipeline
description: Manage lossless .krecipe.json recipes, zero-alloc ECA .kmap.json arenas (ECO-E5), SHA-256 .kwad.json mods, cross-tab BroadcastChannel sync, provenance locks, and clean-room dual standalone release builds.
---

# Modular Asset Packing, Mod Registry & Dual-Release Engineering

> **Canonical Scope:** Owns `.kpack.json`/`.krecipe.json`/`.kmap.json`/`.kwad.json` schemas, `BroadcastChannel` hot-reload (`src/forge/live_sync_bridge.mjs`), `src/game/mod_registry.mjs`, `ECO-E5` arena wiring (`src/game/terrain_arena_system.mjs`), protected hashes, and clean-room dual releases (`scripts/build_release.mjs`, `scripts/build_dual_releases.mjs`).

## Triggers
- Modifying pack schemas, authoring/ingest tools, `ECO-E5` map triggers, SHA-256 mod integrity, atomic disk routes, or standalone `KIZUNA` / `Anvil2D` release builds.

## Core Workflow
1. **Lossless Recipe & Zero-Alloc ECA Maps:** Round-trip `normalizeRecipe` with full `provenanceLog` zero field loss; pre-allocate typed arrays (`runCounts`, `timerAccum`, `firedOneShot`, `prevPlayerInRegion`) on `.kmap.json` load.
2. **Canonical Mod Hashes & Hot-Reload:** Sign `.kwad.json` bundles using key-sorted `canonicalStringify(payload)` SHA-256; reject tampering before IndexedDB persistence or `BroadcastChannel` live push.
3. **Protect Locked Hashes & Audit Classifications:** Verify `KIZUNA_Complete_Edition.html`, Frost `A01/A02/A05`, and protected `.kpack.json` locks (`pipeline/approved_protected_locks.json`); classify `boss_gatekeeper`, `boss_storm`, and `core_secrets` packs explicitly.
4. **Build Clean-Room Dual Releases:** Write studio edits via `.tmp` + `fs.promises.rename()` (timing-safe token auth), then run `scripts/build_release.mjs` / `scripts/build_dual_releases.mjs` stripping studio files and asserting `200` on `/play` and `403` on `/forge` & `/sandbox`.

## Non-Duplicated Invariants & Legacy Triage
- Never use raw `JSON.stringify` for SHA-256 signing; never ship editor HTML/forge routes inside `dist/kizuna_game/` or `dist_standalone/`.
- Classify unreferenced one-off `scripts/*.mjs` and `scripts/tools/*.mjs` utilities explicitly as archival/maintenance tools rather than adding competing runtime packers.

## Failure Modes & Output Contract
- **Failure Modes:** Non-canonical JSON key order breaking mod verification; shipping Forge tools inside standalone game builds; direct non-atomic overwrites corrupting JSON; silent mutation of locked packs.
- **Output / Checkpoint Contract:** Report `LOCKS_VERIFIED | DIST_SHA256 | STUDIO_403_CHECK | BUILD_STATUS`, passing `npm run lint`, `npm run build`, and `node --test tests/e2e_kwad_lifecycle.test.mjs tests/protected_baseline_lock.test.mjs`.
