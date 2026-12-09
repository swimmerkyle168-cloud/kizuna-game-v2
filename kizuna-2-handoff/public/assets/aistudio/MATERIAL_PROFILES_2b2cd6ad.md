# MATERIAL PROFILES (`config/material_profiles_v1.json`)

1. **`crystalline_frost` (Authority: `Frost`):**
   - Channel gains: `R * 1.25`, `G * 1.22`, `B * 1.25`
   - Highlight white lift: `+0.20 * (255 - C)` when `L > 0.72`
   - Luminance curve: `L_lift = min(1.0, (L ** 0.82) * 1.12)`
   - Edge contour threshold: `grad > 0.22`
2. **`organic_cloth_wood_iron_pulp` (Authority: `King Wobble`):**
   - Covers skin, fur, blue coat, cream trim, oak mallet, iron bands, tomato projectile, pulp burst, and floor splat.
