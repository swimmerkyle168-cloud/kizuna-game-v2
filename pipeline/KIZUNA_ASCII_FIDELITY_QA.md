# KIZUNA — Painterly ASCII Fidelity QA Report

## Changes Implemented
- **Living Citadel Title Scene (`src/game/title_citadel_scene.mjs`):**
  - Replaced static shifted backdrop plate and floating unanchored embers with a dense 4×4 Bayer ordered-dithering + structural ASCII Citadel (`/` `\` `|` `=` `M` `#` `[` `]` `_` `~`).
  - Anchored all particles/embers directly to their physical braziers and wind field (`evaluateCitadelWind`).
  - Added mirrored water pool reflections (`drawWaterLightReflection`), wind-responsive banners/grass/distant birds, pulsing Five-Sign rune dais, and the **live canonical Happi sprite** (`bakeLiveHeroAsciiSprite`).
  - Preserved a quiet left framing margin so UI buttons maintain strong contrast without obscuring the focal gate.
- **Accessibility & Low-End Controls:**
  - Wired `saveData.settings.reducedMotion`, `envAnimIntensity`, and `decorativeVfx` across both Title and Opening Cinematic renderers so toggling them produces immediate, verifiable visual differences.
- **No Blur / Filter Slop:**
  - Kept 100% pure canvas 2D primitives + LRU-cached offscreen ASCII stamps for crisp glyph edges at 1× and 2× zoom.
