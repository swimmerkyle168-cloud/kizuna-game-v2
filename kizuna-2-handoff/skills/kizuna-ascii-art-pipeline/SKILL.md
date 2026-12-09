---
name: kizuna-ascii-art-pipeline
description: Unified Source-Driven Internal Energy-Lighting & Pure-ASCII Art Pipeline for KIZUNA (v4.0). Use whenever converting, auditing, repairing, or animating any KIZUNA boss, player (Sev), enemy, projectile, terrain prop, or UI figure so the entire game shares one cohesive visual language.
---

# KIZUNA Source-Driven Internal Energy-Lighting & Pure-ASCII Skill (v4.0)

This skill is the canonical art-direction, material-lighting, and validation contract for remaking the entire **KIZUNA** game in one cohesive visual style.

## 1. Mandatory Hierarchy (Never Outline-First)

```
DETAILED BASE CHARACTER (70–85%)
 → INTERNAL ENERGY SOURCE (2–5% bright emissive core)
 → ENERGY PROPAGATION & REFLECTED LIGHT (10–20%)
 → LOCAL MATERIAL RESPONSE (METAL / CRYSTAL / CLOTH / FUR / WOOD / STONE / SKIN / SPECTRAL)
 → CONTROLLED EXTERNAL PARTICLES (3–10%)
```

- **Base Art Must Pass Independently (`BASE ART ONLY`)**: With energy, glow, rim light, ground ring, and debug overlays turned OFF, the complete character silhouette, face, torso, arms, hands/paws, legs, feet/hem, clothing, armour, trim, weapon/focus, materials, shadows, and negative space must be crisp and unmistakable (`FAIL_BASE_ART_DEPENDS_ON_GLOW` otherwise).
- **Zero Uniform Silhouette Outline**: Never trace the entire alpha boundary with energy color. Idle exterior contour energy coverage must stay within **15%–35%** (`FAIL_UNIFORM_ENERGY_OUTLINE` otherwise). No permanent glowing ground ellipse unless explicitly in the concept art.
- **Pure Monospace ASCII Only (`pixelUnderlayAlpha = 0.0`)**: `JetBrains Mono Bold`, `0.60` aspect ratio, `#050608` void.
- **Exact Visual Budget Targets (Idle/Standard)**:
  - Base character detail: **70–85%**
  - Energy propagation (active conduits + reflected light): **10–20%**
  - Bright emissive core: **2–5%**
  - External glow / particles: **3–10%**

## 2. Four-Band Energy Palette & Material Response

- **CORE** (`2–5%`, connected 2–8+ cell clusters, `@ % # *`): white-hot source center only.
- **ACTIVE ENERGY** (connected conduit chains along anatomy/facets/weapons): saturated energy hue, zero isolated random dots (`FAIL_ENERGY_SPECKLE`).
- **REFLECTED LIGHT** (source-based directional lighting `source_intensity × distance_falloff × material_response × visibility × surface_facing`): lower-value, lower-saturation tint mixed with the underlying material hue while **preserving the base glyph** (`>= 85%` base glyph preservation).
- **DISSIPATION**: sparse low-value particles returning cleanly to base material.

Material response is never uniform:
- **METAL**: sharp narrow specular edge, hard falloff
- **CRYSTAL**: travels through facets, sharp bright corners
- **CLOTH**: broad low-intensity fold tint, NO sharp neon contour
- **FUR**: broken tuft highlights, irregular local accents
- **WOOD**: subtle warm/cool edge tint, grain visible
- **STONE**: enters cracks, broad planes stay dark
- **SKIN**: subtle reflection, anatomy & natural hue visible
- **SPECTRAL**: broken controlled edge light, internal form preserved

## 3. Ten-Stage Attack Energy Progression

`IDLE → INTENT → FORMATION → LOAD → RELEASE → TRAVEL → CONTACT → IMPACT → RECOVERY → DISSIPATION`

- Idle: base detail dominates; minimal source pulse.
- Load: sources intensify, anatomical/facet conduits ignite, weapon/shard charges.
- Release / Travel: energy transfers into the projectile/beam while body returns toward base lighting.
- Recovery / Dissipation: residual light fades back to full detailed base art with zero permanent neon outline.

## 4. Reusable Skill Files

- `/skills/kizuna-ascii-art-pipeline/config/unified_style_v3.json` — Locked v4.0 art-direction, budget, material response, and gate contract
- `/skills/kizuna-ascii-art-pipeline/scripts/kizuna_ascii_pipeline.mjs` — `buildDetailedBaseArt()` + `applySourceDrivenEnergyLighting()`
- `/skills/kizuna-ascii-art-pipeline/scripts/energy_coverage_validator.mjs` — `validateSourceDrivenEnergy()` (Section 14 validator)
- `/scripts/run_frost_energy_calibration.mjs` — Reference calibration fixture script (Frost)
