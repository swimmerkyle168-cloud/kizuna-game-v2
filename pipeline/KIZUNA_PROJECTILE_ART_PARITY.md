# KIZUNA — Projectile Scale & Art Parity QA Report

## Confirmed Root Cause (FIXED)
- Happi's canonical rendered height in `scale_projection_contract.mjs` is **`72 px`** (`WORLD_UNIT_PX = 64`, `visualHeightWu = 1.125`).
- Previously, `hd_ascii_vfx_engine.mjs` baked every stamp at `38×24` cells (`cellW=2.05, cellH=2.85, pad=3`) → **`84×74 px` at 1× scale**, and scaled up to `1.38×` → **`116×102 px`** (larger than Happi!).
- `fireball_meteor` previously started from a smooth centered sphere (`r2 < 0.82`), reading visually as a glowing balloon.

## Canonical Calibrated Scale Profiles (`PROJECTILE_SCALE_PROFILES`)
| Profile | Range (px) | Default (W×H) | Ratio vs Happi (72px) |
| :--- | :---: | :---: | :---: |
| `bolt_small` (needles, darts, cards) | 18–26 | 24×15 | 0.33× |
| `bolt_standard` (bolts, lances) | 28–34 | 32×20 | 0.44× |
| `fireball_core` (Fireball, Void Eye, Sawblade) | 36–46 | 44×29 | 0.61× |
| `sweep_crescent` (Sword crescent, Holy lance) | 44–58 | 52×37 | 0.72× |
| `heavy_signature` (Siege bomb, Boss ult) | 64–110 | 78×53 | 1.08× |

## Rebuilt `fireball_meteor` Architecture
- Replaced spherical balloon SDF with an **asymmetric swept teardrop combustion head** (`+u`).
- Added **dark soot/smoke rim contrast** so the fireball stays legible on both obsidian and lit flagstones.
- Added **forked, curling asymmetric flame tongues** peeling aft (`-u`) with phase-driven convection eddies.
- Added **`drawFireballImpactDissipation()`** for scorched ash ring + cooling ember lift + fading soot flecks on hit.
- Exposed **BEFORE (84×74 balloon) vs AFTER (44×29 turbulent comet)** side-by-side in Sandbox **`Lighting & Scale`** tab.
