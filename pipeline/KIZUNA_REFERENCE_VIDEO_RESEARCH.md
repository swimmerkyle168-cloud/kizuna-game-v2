# KIZUNA — Engine Reference & Video Research Ledger (Honest Provenance)

This ledger separates **verified engine documentation / technical references** from **unverified external video frame inspections** so no timestamp or claim is ever fabricated.

## Sourced Engine Documentation & Architecture References `[sourced]`
1. **Godot Engine Docs — 2D Lights and Shadows:** Separates ambient illumination, point/directional `Light2D`, `LightOccluder2D`, and `PCF13` shadow costs. Adapted into KIZUNA's ambient + source-attached pools + capped 1D radial visibility polygons.
2. **Unreal Engine Docs — Static / Stationary / Movable Mobility & Lightmass / Volumetric Lightmaps:** Hybrid mobility tiers with distinct shadow cost. Adapted into `LIGHT_MOBILITY` (`STATIC`, `STATIONARY`, `MOVABLE`) + 2.5D bilinear Light Probe Grid.
3. **Unreal Engine Docs — `PredictProjectilePath` / `ProjectileMovementComponent`:** Trajectory prediction and collision share the same launch state. Adapted into `attack_trajectory_contract.mjs`.
4. **Unity URP Docs — Point Light Shadow Maps:** Identifies the 6-face cubemap cost on mobile/low-end hardware. Explicitly informs our decision **not** to run cubemap shadows in KIZUNA.
5. **Blender Docs — Eevee / Cycles Lighting, Contact Shadows & Normal Maps:** Source-radius penumbra softness and material response profiles (`STONE`, `FORGED_METAL`, `ICE_CRYSTAL`, `CLOTH`, `WATER`, `EMISSIVE_RUNE`).
6. **Blizzard D2R (GDC 2022) & WC3 / SC2 / WoW:** Local flickering torchlights anchored to brazier props, high-contrast spell silhouettes, and shot-driven cutscene staging using live game actors.
7. **id Tech (Doom) Technical Heritage:** Sector/ambient illumination efficiency, deterministic fixed-timestep simulation, and crisp pixel/glyph readability over blur filters.
8. **Dota 2 Scripting (`CreateLinearProjectile`) & Path of Exile 2 Spell Readability:** Authoritative spawn origin, velocity, acceleration, distance, and collision radius shared between simulation and rendered spell presentation.
9. **Hideo Kojima Cinematography Principles:** Widescreen letterbox framing, deliberate camera pan/zoom blocking, environmental storytelling before dialogue, and clean live-character continuity.

## External 30-Minute Gameplay Video Frame-by-Frame Timestamps `[UNVERIFIED]`
- **Status:** **`UNVERIFIED`** — This container cannot stream or scrub external 30-minute video playthroughs directly.
- **No timestamps have been fabricated.** When creator-supplied gameplay clips or frame sequences are added to the workspace, consecutive-frame timestamp analysis will be appended here and promoted from `UNVERIFIED` to `VERIFIED`.
