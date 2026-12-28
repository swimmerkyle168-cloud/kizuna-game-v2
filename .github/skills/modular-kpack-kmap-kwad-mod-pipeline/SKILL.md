---
name: modular-kpack-kmap-kwad-mod-pipeline
description: Design lossless creator recipes (.krecipe.json), zero-alloc Event-Condition-Action arena maps (.kmap.json), SHA-256 signed mod bundles (.kwad.json), live cross-tab BroadcastChannel hot-reloading, and clean-room standalone builds. Use when building moddable games with embedded creation studios.
---

# Modular Asset Packing, ECA Scripting & Mod Registry Pipeline

## Trigger Conditions
- Shipping an in-browser creator suite alongside a playable game with instant hot-reload and player-mountable mod bundles.
- Stripping authoring studios cleanly out of standalone player distributions.

## Core Architectural Rules & Contracts
1. **Lossless Recipe + Provenance Schema (`.krecipe.json`):** Every authored character/item stores raw modular inputs, material overrides, custom attack dope sheets, custom SFX patches, GLB attachments, and an immutable `provenanceLog` of edit events. Round-tripping through `normalizeRecipe(JSON.parse(JSON.stringify(r)))` MUST lose zero fields.
2. **Zero-Alloc ECA Map Runtime (`.kmap.json`):** Allocate typed-array trigger state (`runCounts`, `timerAccum`, `firedOneShot`, `prevPlayerInRegion`, `hazardActive`) once at map load so `stepTriggers()` executes every 60 Hz frame with zero heap allocations.
3. **Canonical SHA-256 Mod Integrity (`.kwad.json`):** Bundle characters, items, maps, and biome presets into a single archive whose `integrity.payloadSha256` is computed over deterministic `canonicalStringify(payload)`. Reject tampered or malformed bundles before mounting.
4. **Atomic Disk Writes & Dual-Mode Distribution:** Server studio write routes MUST write to a `.tmp` sibling and call `fs.promises.rename()`, gated by loopback or timing-safe token auth (`crypto.timingSafeEqual`). Production/standalone builds MUST exclude all studio HTML/modules and return HTTP `403` on studio routes.

## Step-by-Step Implementation Blueprint
1. **Schema & Validator Layer (`src/shared/`):**
   - Implement `normalizeRecipe`, `normalizeKmap` (validating arena bounds, regions, spawns, and trigger enums), and `createKwadModBundle` / `validateKwadModBundle` (with Web Crypto / Node `crypto` SHA-256).
2. **Runtime Mod Registry (`src/game/mod_registry.mjs`):**
   - Persist mounted `.kwad.json` mods in IndexedDB (with `localStorage` fallback), maintain deterministic `loadOrder`, and expose `syncRuntimeHooks()` to atomically clear and re-register custom bosses, SFX patches, BGM motifs, mod items, and biome presets.
3. **Live Cross-Tab Sync (`src/forge/live_sync_bridge.mjs`):**
   - Use `BroadcastChannel` to push draft/promoted revisions from the Forge tab directly into the running Game tab without page reload.
4. **Clean-Room Release Script (`scripts/build_release.mjs`):**
   - Verify SHA-256 protected baseline locks, copy only runtime directories, strip studio paths, inject `window.__STANDALONE__ = true`, boot an ephemeral production server, and assert `200` on `/play` and `403` on `/forge` & `/sandbox`.

## Anti-Patterns & Pitfalls Solved
- **Non-deterministic `JSON.stringify` hashing:** Object key ordering differences invalidate SHA-256 mod signatures across runtimes; always sort keys via `canonicalStringify`.
- **Directly overwriting JSON files in `POST` handlers:** Mid-write crashes corrupt creator work; always write `.tmp` then atomically `rename`.
- **Shipping dev/editor code and write APIs in player builds:** Creates security exposure and bloats runtime bundles; enforce automated clean-room exclusion checks.
