# KIZUNA — Competitive Visual Audit & Universal HD-ASCII 3D Art Bible

**Prepared by:** KIZUNA Senior Design & Visual Architecture Team  
**Date:** December 2026  
**Benchmark Titles:** *Diablo II: Reign of the Warlock / Resurrected*, *World of Warcraft*, *StarCraft II*, *Warcraft III*, *Path of Exile / Path of Exile 2*, *Dota 2 (Midway Madness)*, *AsciiLands*, and *ansenjeo* (24-bit Painterly ASCII).

---

## 1. Honest Competitive Diagnosis: Why KIZUNA Previously Looked "Made in MS Paint"

| Visual Surface | Reference Standard (D2 RotW / PoE2 / SC2 / Dota 2 / AsciiLands) | Prior KIZUNA State | Root Technical Cause |
| :--- | :--- | :--- | :--- |
| **Title & Opening Cinematics** | Chiaroscuro gothic-sci-fi architecture, volumetric torch/portal lighting, weathered stone relief, dramatic rim-lit protagonist silhouettes, zero flat vector fills. | Flat Canvas2D trapezoids, triangle flames, stick-cloak hero silhouette, sparse box glyphs. | `title_citadel_scene.mjs` used hand-coded primitive Canvas2D polygons instead of dense 24-bit luminance+edge ASCII plates + animated ASCII matte layers. |
| **Drop Skills, Fusions & Projectiles** | Instantly legible elemental silhouettes (Diablo II Orb / SC2 Psionic Storm / PoE2 Meteor / Dota 2 spells): crisp dark core or hot specular heart, rich material mid-tones, tapered aerodynamic wake, grounded impact glow. | Giant coarse white/monochrome ASCII lumps (`===*===`) that visually obscure the combat read and hide which element or spell was cast. | `drawDenseAsciiPlayerProjectile` (`player_projectiles_and_skills.mjs`) stamped 5 coarse `8.5px` monospace lines scaled up to `1.55x` with only 3 flat colors; `drawProceduralAsciiProjectile` (`arena_renderer.mjs`) drew 1–3 oversized `10.5px` rows. |
| **Arena Scale, Terrain & Biomes** | *Dota 2 (Midway Madness)* / *Zelda* / *PoE2* dungeon exploration: expansive multi-screen navigable spaces (`4–5×` viewport area), sculpted stone pillars & ruins for tactical kiting, atmospheric floor masonry (`≤24%` luminance), and a live corner tactical minimap. | Cramped single-screen `1280×760` flat dark box with no camera scroll, no cover landmarks, and no spatial orientation. | `ENGINE_CONSTANTS.ARENA_W = 1280, ARENA_H = 760` locked world bounds to 1× viewport with no follow-camera or cover collision geometry. |
| **Character Creation Preview** | Live, unmistakable paper-doll / 3D-rig feedback where every click on body build, skin tone, hairstyle, hair color, face, and starter outfit visibly transforms the character sprite itself. | Static prebaked `hero_sev_base` bitmap with tiny flat Canvas2D overlay triangles; zero starter outfits/cloaks; body build and skin tone changes barely registered. | `renderHeroPortraitWithAppearance` blitted an immutable `.kpack` frame and only drew minimal accent overlays on top. |
| **Combat Hurtbox Clarity** | Clean bullet-hell fairness: single visible `0.85` inner hurtbox core, zero ambiguous outer rings or phantom graze bonuses. | Residual graze HUD legend in Settings, graze shell math in spatial contract, and yellow graze rings in calibration/forge tools. | Legacy graze fields remained in `KIZUNA.html`, `attack_spatial_contract.mjs`, `sandbox_calibration_overlay.mjs`, and `unified_layered_forge.mjs`. |

---

## 2. The Universal HD-ASCII 3D Pigment Standard ("ASCII as a Painting Medium")

Every visual surface in KIZUNA obeys a single unified medium law:

1. **Form First, Letters as Pigment:** Every asset — Title Key Art, Opening Beats, Hero Forms, 30 Bosses, Mobs, Relics, Sculpted Dungeon Cover, and Elemental Spells — is modeled or composed first as a real 3D lighted form (silhouette, surface curvature, ambient occlusion, directional key light, cool/warm rim light, material roughness) and then rendered purely through **dense 24-bit RGB shaded ASCII glyphs**.
2. **Continuous 70-Glyph Value + Edge-Orientation Ramp:**
   - Luminance density scale: ` .'\`^",:;Il!i><~+_-?][}{1)(|\/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$`
   - Structural edge characters (`/`, `\`, `|`, `-`, `_`, `=`) locked to local Sobel gradient direction on high-contrast silhouettes so armor bevels, cathedral buttresses, flames, blades, and stone fractures read sharply at normal viewing distance while resolving into crisp lettering up close.
3. **Strict 3-Tier Value Separation (Diablo II / PoE2 Readability Rule):**
   - **Tier 1 — Arena Floor & Distant Architecture:** `≤ 24%` peak luminance, desaturated obsidian/slate/ash/deep-biome undertones so active silhouettes pop effortlessly.
   - **Tier 2 — Interactive Actors & Kiting Cover:** `35%–72%` mid-tone material value with crisp grounded shadow ellipses (`2.5D` anchor) and subtle directional rim separation.
   - **Tier 3 — Active Spells, Weapon Edges & Telegraphs:** `75%–100%` high-chroma directional accents with structured **5-stop elemental shading** (deep dark core/shadow → saturated body → incandescent highlight → pinpoint specular spark — **never** blown-out solid white lumps).
4. **Weak-iGPU 60 FPS Performance Discipline:**
   - **ZERO** runtime `ctx.filter` and **ZERO** runtime `ctx.shadowBlur`.
   - All dense HD-ASCII plates, 3D-to-ASCII volumetric projectile stamps, biomechanical dungeon floor chunks, and parametric hero sprites are prebaked once into bounded offscreen LRU canvas caches and blitted via fast `drawImage` calls per frame.

---

## 3. The 4-Rule Player Visual Recognition Contract

Every spell, attack, enemy, and prop must pass the **250ms Glance Test**:
1. **Unmistakable Silhouette:** Fireballs read as roaring comet cores with ember wakes; Frost Lances read as faceted glacial spears; Siege Bombs read as riveted iron-and-fuse warheads; Lightning Rails read as forked plasma lances; Void Wraiths read as orbiting obsidian-amethyst eyes; Poison Stingers read as barbed emerald venom darts; Prism Saws read as toothed spinning crystal chakrams; Wind Needles read as aerodynamic jade chevron volleys.
2. **Chromatic Material Truth:** Each element owns an exclusive 5-stop 24-bit pigment ramp (no generic white text blocks).
3. **Grounded 2.5D Spatial Anchoring:** Every airborne projectile, actor, and kiting pillar casts a subtle dark ground-plane contact ellipse so the player immediately reads exact horizontal position and elevation.
4. **Pure 0.85 Inner Hurtbox Fairness:** Zero graze rings, zero graze cooldown bonuses, zero deceptive hitbox inflation. Active danger equals visible weapon/spell volume intersecting the player's `0.85` inner core.
