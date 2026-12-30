# Active Work Checkpoint — KIZUNA / Anvil2D (Wave V9: Unified Fire & Braziers, Zero Aligned Gaps Across Stone/Water/Portal, Rich Floor Color, Lit Happi & Faster Start Screen)

## 1. DONE (Completed & Verified Live in Wave V9)
- **Unified ALL Braziers, Lanterns, Sconces & Flames:**
  - All 4 ritual braziers (`subBraziers`), both foreground wrought-iron gothic lantern cages (`pedFlames`), and both upper gallery sconces (`galleryTorchLights._flames`) now use the exact same `buildFirePlumeCluster` flame shader, fire palette (`UNIFIED_FIRE_CORE=0xffe07a`, `UNIFIED_FIRE_MID=0xff7b1c`, `UNIFIED_FIRE_OUTER=0xa62006`), light color (`UNIFIED_FIRE_LIGHT=0xff9130`), height scale (`sc=1.00`), and synchronized `fireWake` + organic breathing flicker.
  - Replaced both mismatched glowing `OctahedronGeometry` gems (on foreground pedestals and upper gallery sconces) with real dormant-gated flame plumes.
- **Eliminated Aligned ASCII Gaps (Blue Circles — Columns, Arches, Floor, Water & Portal):**
  - Enabled 2D organic checkerboard cell stagger (`brickOffX` + `brickOffY`) across matte stone/rock/floor/water **and** the cyan portal (adding gentle flowing wave drift inside water `matId=11` and portal `matId=14` so CRT scanlines dissolve into living texture).
  - Filled inter-stroke negative space with **material-chromatic under-glyph shadow fill** (`veilDepth`: `0.74` water/portal, `0.56` floor, `0.48..0.64` stone/walls) while preserving `bgScale = 0.0` and crisp high-contrast foreground strokes.
- **Fixed Flat Single-Color Floors (Red Circles):**
  - Upgraded `buildFastMasonryTexture()` to larger, richer warm ochre/sandstone, cool blue-slate, mossy olive, and deep indigo-seam flagstones (`repeatX: 1, repeatY: 3` on `wetCausewayMat`) plus a broad world-smooth painterly color wash (`macroTint`) in `webgl_ascii_shader.mjs`, lifted flat-floor `fgScale` (`0.98..1.28`), and kept highlight shoulders controlled so stair treads/risers don't clip flat white.
- **Brightened Happi Against the Portal:**
  - Lifted `heroTitleMinLuma` (`146 -> 194` ignited), added a subtle `screen`-blended value-lift pass (avoiding the overbright `lighter` hologram caught during V9a visual QA!), strengthened cyan/amber outer rim glow, and synced crown/shoulder/coat bounce ticks to active portal + brazier fire.
- **Cut Start Screen Shader Lag (~7.8M fewer texture fetches/frame):**
  - Replaced the 4-tap `seamBridge` atlas fetches with zero-fetch analytical cohesion (~5.2M fetches/frame saved).
  - Switched dense small cells (`minCell <= 6.5`) in `sampleGlyphMask` to crisp 2-tap diagonal AA (~2.6M fetches/frame saved).
  - Raised idle software-WebGL re-render throttle (`280ms -> 650ms`, keeping `140ms` during hover ignition).
  - Measured live in Playwright Chromium: `loadEnd: 574ms`, `avgMs: 21ms` (`~48 FPS`), WebGL2 init `2237–2543ms`, 0 errors/warnings.
- **Verification Gates:**
  - Live Playwright visual inspection: `diag_v9_dormant.png`, `diag_v9_ignited.png` (caught & fixed Happi `lighter` washout), and `diag_v9b_ignited.png` (verified clean!). Temp `.playwright-cli/diag_v9*.png` removed afterward.
  - `verify_38deg_projection_unity.mjs`: **9/9 PASS**
  - `check_lean_budgets.mjs`: **PASS** (`ok: true`, 0 warnings, 0 failures)
  - `compile_applet` + `lint_applet`: **PASS**

## 2. Still Open / Deferred
- **Raw MP4 videos:** Not mounted in this workspace (no `.mp4`/`.webm` on disk, no git remote).
- **Cinematics:** Deferred until Creator asks to resume.
- **2 pre-existing test failures (outside Wave V9):** `tests/kizuna_engine.test.mjs:106` (`'clockwork_oracle_spire'`) and `tests/offline_creator_authoring_e2e.test.mjs:178` (`#kiz-off-mat-ramp`).
- **Live combat mob-projectile capture:** Not captured yet.
