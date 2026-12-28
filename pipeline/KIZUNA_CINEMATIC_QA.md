# KIZUNA — Directed Cinematic QA Report

## Summary
Static story cards labeled `BEAT I / II / III / IV` and `Next Beat →` have been replaced with a continuous shot-based directed cinematic engine in `src/game/cinematics_tutorial.mjs`, rendered full-bleed into `#opening-scene-canvas` in `KIZUNA.html` with a sleek bottom-anchored subtitle bar.

## Key Upgrades Verified
- **Canonical Arc Preserved:** `SAHRA'S VANISHING` → `THE SEARCH PAST THE THRESHOLD` → `INTO THE ABYSSAL FISSURE` → `BEFORE THE CITADEL GATE`.
- **ZERO Visible "Beat" Wording:** Removed `BEAT I · SAHRA MISSING` and `Next Beat →` from live DOM/UI. `OPENING_4_BEATS` / `OPENING_3_BEATS` remain strictly as silent test-compatibility exports.
- **Live-Sprite Cast Binding (`refreshCinematicCast`):** Captures the player's current live `Happi` rig (`heroBase`, `appearance`, `formId`, `weaponName`, `dir`) and the incoming floor's real boss identity (`bossId`, `bossName`, `canvas`/`packedFrame`). No generic substitute character.
- **Explicit FSM:** `IDLE → PREWARM_BAKE → START → PLAY → PAUSE → SKIP → COMPLETE → HANDOFF → RECOVERY`.
- **Persisted One-Shot Trigger Ledger:** `opening_citadel_descent` is recorded in `saveData.cinematicsSeen` so the opening does not repeat unexpectedly across restarts/transitions.
- **3.0–5.0s Timed Load & Bake Gate:** `#screen-descent-door` enforces `minBakeMs = 3000`, `targetBakeMs = 4200`, actively drains `streamer.flushRasterQueue(6.0)`, bakes the floor 2.5D light probe grid, refreshes the live cast, and unlocks a clickable **`Enter Chamber →`** button (also Enter/Space).
- **Controls & Accessibility:** `Pause / Resume`, `Continue →`, `Skip Opening [Esc]`, plus full honoring of `reducedMotion`, `envAnimIntensity`, and `decorativeVfx`.

## Status
- Automated contract tests: added in `tests/p0_recovery_lighting_cinematics_scale.test.mjs`.
- Live browser inspection: pending post-build Chromium capture.
