---
name: anvil2d-living-art-direction
description: Material-aware colored ASCII craft, Stage 0->4 progressive darkness curve, Value-Before-Hue combat readability, and chromatic atmospheric modeling across biome surfaces and actors.
---

# Anvil2D Living World & Material-Aware ASCII Direction

> **Scope Split:** Companion to [`../anvil2d-master-art-department/SKILL.md`](../anvil2d-master-art-department/SKILL.md) (world/benchmarks/ecology). GPU shader passes live in [`../webgl2-micro-ascii-shader-and-rle-streaming/SKILL.md`](../webgl2-micro-ascii-shader-and-rle-streaming/SKILL.md).

## Triggers
- Calibrating stage lighting, foliage/stone/water contrast, material-bank glyph character, dormant scene gating, or multi-stage tonal hierarchy (`Stage 0 -> Stage 4`).
- Fixing CRT grid lines, plastic stone sheen, washed-out orb bosses, or muddied foreground silhouettes.

## Core Workflow
1. **Separate Substrate vs. Shadow Planes:** Keep `bgScale = 0.0` (deep obsidian `#030408` negative-space gaps with `ZERO solidShadowVeil` filled tiles) while driving **lit & ambient shadow glyphs (`uShadowFloorColor`)** with living stage color temperature.
2. **Enforce Value-Before-Hue:** Lock floor contrast `delta <= 14%` (`HSV sat <= 0.36` on combat lanes), actor luminance separation `>= 22%`, and `1–2px` dark chromatic skirts around sunlit projectiles/telegraphs.
3. **Break Geometric Uniformity:** Apply non-periodic cell stagger (`brickOffX`/`brickOffY`), high stone roughness (`0.88–0.96`), depth-jump Mach crevices (`×0.64`), and zero `=` CRT scanlines on matte stone.
4. **Verify Live:** Hand off to [`../visual-qa-verification/SKILL.md`](../visual-qa-verification/SKILL.md) across `Scene A/B/C` and `uPassMode = 0, 1, 2`.

## Non-Duplicated Invariants (`Stage 0 -> Stage 4`)
- **Progressive Darkness Curve (Chromatic Shadow Floors — Never Flat Dead Grey):**
  - `Stage 0 (Sunlit Village)`: `30–46%` floor luma, `#fff3d1` sun + `#7dc4f5` sky, botanical shadow `#1b353b`.
  - `Stage 1 (Twilight Glades)`: `25–38%` floor luma, low amber + dusk indigo, shadow `#142334`.
  - `Stage 2 (Ancient Citadel, W1–13)`: `18–30%` floor luma, warm `#ff9c42` vs mist cyan, shadow `#121b2c`.
  - `Stage 3 (Sunken Depths, W14–27)`: `15–25%` floor luma, verdigris/bronze/umber shadow `#0e2124`.
  - `Stage 4 (Earned Abyss, W28–31)`: `12–22%` floor luma, deep plum-indigo shadow `#100f22`.
- **Material-Aware ASCII & Anti-Washout:** Route stone (`matIds 0`), iron/gold, wood, foliage (un-attenuated emerald chroma), water, and arcane accents into distinct calligraphic banks inside the shader's `15`-family system. Never set `emissive: true` on primary boss hulls (`<= 10%` core accents only); keep dormant `ignition = 0` emitters/reflections dark until triggered.

## Heavy Craft References (`references/`)
- [`references/human_perception_and_compound_form_ascii.md`](references/human_perception_and_compound_form_ascii.md) — Pure-glyph physics, Gestalt floor-vs-vertical grammar, 60-30-10 compound sculpting, Vermeer/Caravaggio/WC3/D2R/FF/SoM craft rules.
- [`references/art_principles.md`](references/art_principles.md) — 12 operational fine-art principles & 16-category identity checks.
- [`references/artist_research.md`](references/artist_research.md) — Formal master color/brushwork principles (zero cultural copying).

## Failure Modes & Output Contract
- **Failure Modes:** Under-tile painted rectangles (`bgScale > 0`), flat grey shadow veils erasing mortar detail, glowing floating green moss blobs, neon stair stripes, or opening Stage 0 in midnight darkness.
- **Output / Checkpoint Contract:** Report `STAGE_RANGE | CONTRAST_DELTAS | MATERIAL_BANKS_CHECKED | MOTION_CAPTURES | NEXT_GATE` after running `npm run lint`, `node scripts/verify_38deg_projection_unity.mjs`, and `node scripts/check_lean_budgets.mjs`.
