# KIZUNA — Canonical Lighting & Hybrid Shadow QA Report

## Engine Laws Enforced
- **No light without a source:** `validateLightRegistry()` fails if any `LightSource` lacks a non-empty `sourceEntity` or valid `sourcePosition`.
- **No shadow inconsistent with its source:** `computeProjectedShadow25D()` flips and scales cast shadows opposite the dominant light vector; `sourceRadius` drives soft penumbra width and `heightZ` governs contact ellipse tightening.
- **Low-end GPU Safe (Zero 6-Face Cubemap Overhead):** No per-frame blur filters, no canvas filter passes, no per-frame gradient allocations.

## Shadow Technique Evaluation Matrix
| Technique | Hardware Cost | Chosen Role in KIZUNA |
| :--- | :--- | :--- |
| Prebaked Shadows | Very low runtime | Static wall/pillar contact AO on Citadel plate |
| 2.5D Occluder Shadows | Low | Dominant directional cast shadows (`computeProjectedShadow25D`) |
| Contact Shadows | Very low | Grounding ellipse under every actor, prop, and projectile |
| Lightmaps / Probe Grid | Low (O(1) bilinear lookup) | 2.5D Light Probe Grid (`bakeLightProbeGrid` / `sampleLightProbe`) |
| 1D Radial Visibility Polygon | Moderate (capped ≤ 2 hero lights) | Brazier firelight clipped against flanking Citadel pillars |
| Full Unity-style Point-Light Cubemaps | High (rejected) | Excluded — unsuitable for weak/integrated GPUs & SwiftShader |

## Supported Light Types & Divergence
- `FIRE`: warm local pool + irregular multi-harmonic flicker + source-attached embers.
- `RUNE`: localized cyan/arcane harmonic emissive pulse (divergent curve from fire).
- `MOON`: cool directional top-down illumination across masonry & water.
- `SUN`: directional daylight key support for outdoor/biome variants.
- `CRYSTAL`: slow material-specific refractive shimmer.
- `PROJECTILE`: moving local ground-plane illumination (banned from `RADIAL_1D`).

## Diagnostics
Exposed in Boss Sandbox under the new **`Lighting & Scale`** tab (`#kiz-ls-title-cv`, toggleable overlay showing light sources, radii, occluders, and probe grid).
