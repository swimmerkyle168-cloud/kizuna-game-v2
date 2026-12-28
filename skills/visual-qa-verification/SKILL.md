---
name: visual-qa-verification
description: Enforce live multi-keyframe gameplay capture and visual inspection whenever modifying art, shaders, cameras, cinematics, projectiles, hitboxes, or telegraphs. Use as a mandatory Visual QA Gate before closing visual or combat presentation changes.
---

# Visual QA Verification Gate

## Trigger Conditions
- Modifying any GLSL shader (`webgl_ascii_shader.mjs`), 3D scene (`three_world_scenes.mjs`), title/hub backdrop (`title_citadel_scene.mjs`), arena renderer (`arena_renderer.mjs`), cinematic (`cinematics_tutorial.mjs`), projectile visual, hitbox, or telegraph.
- Auditing readability, silhouette separation, value hierarchy, camera stability, or 1:1 hitbox-to-telegraph alignment.

## Core Architectural Rules & Contracts
1. **Multi-Frame Motion Inspection (Never Single-Frame Only):** Capture a sequence of keyframes spanning idle, anticipation/windup, active impact, and recovery (or static screen T0 vs T+3s) so camera drift, micro-ASCII shimmer, telegraph linger, and animation snappiness are verified over time.
2. **Static Screen Camera Lock:** On non-scrolling menus (Title Screen, Character Creation), verify that background architecture coordinates remain pixel-locked between `t = 0s` and `t = 3s` (zero sinusoidal camera drift/panning), while only local emissive/particle details animate.
3. **3-Pass Shader Verification:** Inspect `uPassMode = 0 (FINAL_ASCII)`, `1 (LIT_3D_PBR)`, and `2 (NORMALS_AND_DEPTH)` when changing lighting, geometry, or GLB assets so PBR shading flaws are not masked by ASCII glyphs.
4. **Readability & Value Hierarchy Check (`UNIVERSAL_ART_LAWS`):** Verify floor rest areas stay low-contrast (`0.12–0.34`), actors pop clearly (`0.48–0.94`), and attack cores peak (`0.74–1.0`) with zero HUD occlusion of combat space.
5. **1:1 Telegraph & Hitbox Parity:** Run `node scripts/verify_38deg_projection_unity.mjs` and inspect `?dev=1` + `KeyH` hull overlays during live attacks to confirm zero offset, zero double-squash, and immediate telegraph removal on `RECOVERY`.
6. **Container Memory Safety:** Always cap Node heap (`NODE_OPTIONS="--max-old-space-size=1536"`), close headless browser instances immediately after capture, and overwrite temporary screenshot paths so `/tmp` never bloats.

## Step-by-Step Verification Blueprint
1. Run automated structural gates first:
   - `node scripts/verify_38deg_projection_unity.mjs`
   - `node scripts/check_lean_budgets.mjs`
2. Boot/verify against live server (`http://127.0.0.1:3000/play`, `/sandbox`, `/forge`).
3. Capture multi-keyframe samples across:
   - Title Screen (`t=0s` vs `t=3s` diff to confirm static architecture stability).
   - Active Combat Wave (neutral movement, telegraph windup, active impact frame, recovery frame).
   - Creator Forge / Sandbox (newly ingested `.glb` / `.krecipe.json` asset under `FINAL_ASCII` and `LIT_3D_PBR`).
4. Critique every capture against 5 player-eye criteria:
   - Silhouette readability at normal viewing distance
   - Floor vs. actor vs. hazard value separation
   - Animation weight & anticipation/snap clarity
   - Camera steadiness & zero unintended shimmer
   - Exact telegraph-to-hitbox alignment
5. Fix any defect and re-capture until every criterion passes; clean up temp capture files.

## Anti-Patterns & Pitfalls Solved
- **Relying solely on unit tests for visual changes:** Unit tests pass even when cameras drift, silhouettes blend into noisy floors, or GLB pivots float above ground.
- **Checking only a single static screenshot of combat:** Misses camera sway shimmer, lingering post-recovery telegraphs, and erratic frame pacing.
- **Forgetting software-WebGL parity:** Always confirm `isSoftwareGl` only tunes cost (resolution/shadow map) and never drops scene content or layout.
