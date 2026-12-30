---
name: visual-qa-verification
description: Enforce multi-keyframe live browser capture, 3-pass shader inspection, V1-V5 cold gates, and strict memory/software-WebGL parity before closing visual or combat presentation changes.
---

# Visual QA Verification Gate

> **Canonical Scope:** Sole owner of live Playwright multi-keyframe capture verification (`scripts/verify_visual_cold_gates.mjs`, `scripts/tools/capture_gameplay_qa.mjs`, `KIZUNA_COLD_REVIEW.html`, `src/forge/sandbox_unified_workspace_adapter.mjs`). Referenced by [`AGENTS.md`](../../../AGENTS.md) and all rendering/art skills.

## Triggers
- Modifying `src/shared/webgl_ascii_shader.mjs`, `src/shared/three_world_scenes.mjs`, `src/game/title_citadel_scene.mjs`, `src/game/arena_renderer.mjs`, `src/game/cinematics_tutorial.mjs`, projectiles, hitboxes, or telegraphs.

## Core Workflow
1. **Structural Pre-Checks First:** Run `node scripts/verify_38deg_projection_unity.mjs` and `node scripts/check_lean_budgets.mjs` before launching headless Chromium.
2. **Capture Live Multi-Keyframe Sequences:** Query `/play` (`KIZUNA.html`), `/sandbox` (`KIZUNA_CREATOR_SANDBOX.html`), and `/forge` (`KIZUNA_CHARACTER_FORGE.html`) across **idle, windup, impact, and recovery**, plus `t = 0s` vs `t = 3s` static camera lock checks (zero `npm run test:all` concurrency during Chromium runs!).
3. **Inspect All 3 Shader Passes & V1–V5 Gates:** Verify `FINAL_ASCII`, `LIT_3D_PBR`, and `NORMALS_AND_DEPTH` so glyph ink never masks 3D geometry flaws (`scripts/verify_visual_cold_gates.mjs --surface=all`). Inspect PNGs directly, check `?dev=1` + `KeyH` telegraph/hitbox alignment, and verify console error count `=== 0`.
4. **Enforce Memory & Cleanup Hygiene:** Bound Node heap (`NODE_OPTIONS="--max-old-space-size=1536"`), close Chromium via `trap 'playwright-cli close' EXIT`, and clean temp screenshots immediately after inspection.

## Non-Duplicated Invariants & Pitfalls
- **Single-Frame Check Forbidden:** Static frames miss shimmer, camera drift, and lingering post-recovery telegraphs.
- **Software-WebGL vs Real-GPU Parity:** `isSoftwareGl` (`SwiftShader`) may tune cell resolution/shadow maps but must never omit geometry, actors, or layout; physical-GPU FPS claims stay `UNVERIFIED` until `REL-0A`.

## Failure Modes & Output Contract
- **Failure Modes:** Claiming `VISUAL_VERIFIED` from unit tests alone; orphaned Chromium processes exhausting RAM; Canvas2D actors painted outside WebGL2 shader passes.
- **Output / Checkpoint Contract:** Report `SURFACES_CAPTURED | PASS_MODES_INSPECTED | CONSOLE_ERRORS | 5_CRITERIA_SCORE | TEMP_CLEANUP` cleanly under `VISUAL_VERIFIED` (separate from `CREATOR_APPROVED`).
