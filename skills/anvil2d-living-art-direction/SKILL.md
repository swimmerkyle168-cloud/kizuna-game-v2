---
name: anvil2d-living-art-direction
description: Enforce KIZUNA's Living World & Progressive Darkness art direction (Stage 0 sunlit opening through Stage 4 earned abyss), fine-art color/value rules, 126 authorized ASCII glyphs (128-entry atlas) across 15 GPU material banks, chromatic shadows, and multi-frame visual QA at 60 FPS.
---

# Anvil2D Living World & Progressive Darkness Art Direction

> **Unified Art Department Charter:** This living-world contract is unified into our permanent Art Department at `.github/skills/anvil2d-master-art-department/SKILL.md` and its companion Fine-Art & Living-World module at `.github/skills/anvil2d-living-art-direction/SKILL.md`. Keep both `skills/` and `.github/skills/` copies SHA-256 synced; do not create competing art skills.

## Trigger Conditions
- Modifying lighting, biomes, shaders, terrain generation, 3D world scenes, title backdrops, opening cinematics, VFX/telegraphs, HUD framing, or art calibration tools in KIZUNA / Anvil2D.
- Auditing visual contrast, color progression, organic silhouettes, or micro-ASCII texture richness.

## Core Artistic & Technical Contracts
1. **Progressive Darkness Curve (`Stage 0 -> Stage 4`) — Never Open Pitch-Black:**
   - **Stage 0 (Sunlit Living World — Beat 1, Surface Calibration):** `30%–46%` floor luminance, `28%–45%` warm grass/stone saturation, `SUN` key (`#fff3d1`) + sky hemisphere fill (`#7dc4f5`), chromatic botanical slate-teal shadows (`#1b353b`).
   - **Stage 1 (Twilight & Gathering Unease — Beat 2, Transition Glades):** `25%–38%` floor luminance, low amber key + dusk indigo sky, shadow floor `#142334`.
   - **Stage 2 (Ancient Citadel Wonder — Beat 4, W1–13):** `18%–30%` floor luminance, warm brazier gold (`#ff9c42`) balanced against sky-shaft cyan/sapphire mist, shadow floor `#121b2c`.
   - **Stage 3 (Blighted & Sunken Depths — W14–27):** `15%–25%` floor luminance, verdigris steel, oxidized bronze, and misty emerald/umber depth (`#0e2124`).
   - **Stage 4 (Earned Abyssal & Astral Climax — W28–31):** `12%–22%` floor luminance, deep velvety plum-indigo shadows (`#100f22`) pierced by tarnished gold, astral cyan, and starlight ivory.
   - **Hard Rule:** Zero `#000000` or `#030408` black-crushed shadow floors anywhere; shadows always hold living atmospheric color temperature.
2. **Inviolable Combat Readability ("Value Before Hue"):**
   - Walkable floor texture stays calm (`local contrast delta <= 14%`) across bright and dark stages alike.
   - Actors maintain `>= 22%` luminance separation (or strong Hartigan/Morrisseau-inspired structural contour contrast) above the floor.
   - Projectiles (`85%–100%` incandescent core) and telegraphs (`amber -> pulsing lock -> crimson`) use a crisp **`1–2px` dark chromatic outer contrast skirt** on bright Stage 0–1 arenas so daylight grass never swallows shots or danger rings. Zero muddy flat purple decal circles.
3. **126 Authorized ASCII Glyphs (`128`-Entry Atlas) & `15` GPU Material Banks (`1,152,000` Min Cells @ 60 FPS):**
   - Preserve the O(1) single-texture-sample Pass-2 GLSL post-processor while routing surfaces (**Stone/Masonry**, **Living Foliage**, **Water/Ice**, **Wood/Timber**, **Forged Metal**, **Fabric/Cloth**, **Fire/Arcane**, **Crystal/Glass**, and specialized biome/organic banks `0..14`) through distinct calligraphic character banks inside the `128`-entry atlas (`126` authorized glyphs).
   - Remove green-channel attenuation so verdant foliage renders cleanly, and replace repeating `4×4` rectangular brick textures with jittered organic flagstones and soft Frankenthaler wash transitions baked once into `staticFloorCache`.
4. **Canonical & Ethical Guardrails:**
   - Preserve the 4-beat opening skeleton (`SAHRA MISSING -> HAPPI SEARCHES -> FALL -> CITADEL ARRIVAL`), canonical hero name **`HAPPI`** (never `SEV` in UI/HUD/dialogue), SHA-256 locked bosses (`ronin`, `brinebeard`, `frost`, `lina_reverse`, `vespa`, `moonhowl`), and held `Storm Sovereign` (`maxPerRun: 0`).
   - Apply formal craft principles (colour harmony, curve rhythm, negative space, surface strata) only—never copy specific fine-art paintings or sacred/restricted Indigenous cultural iconography.

## Multi-Frame Calibration Checklist (Mandatory Before Closing Visual Changes)
1. Inspect live captures across **Scene A (Sunlit Surface)**, **Scene B (Citadel Wonder)**, and **Scene C (Earned Abyss)** in all 3 shader passes (`uPassMode = 0, 1, 2`).
2. Verify multi-second motion sequences (`Title t=0s vs t=3s`, `Beat 1->4`, `Wind sway`, `Telegraph -> Impact -> Recovery`, `Sandbox grounding`)—never approve from a single static frame.
3. Confirm `verify_38deg_projection_unity.mjs`, `check_lean_budgets.mjs`, `npm run lint`, and sustained `60 FPS` (`p95 <= 16.67 ms`) with zero `ctx.filter` or `shadowBlur` in the combat loop.

## References
- `references/human_perception_and_compound_form_ascii.md` — Pure-glyph foreground color, Gestalt floor-vs-infrastructure grammar, Mach-band depth-crevice & normal-break separation, warm-key/cool-shadow modeling, and 60-30-10 compound-form sculpting rules.

