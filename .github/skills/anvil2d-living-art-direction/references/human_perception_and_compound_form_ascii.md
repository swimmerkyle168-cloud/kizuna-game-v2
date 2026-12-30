# Human Visual Perception & Compound-Form ASCII Craft Standards

> Companion craft reference for `.github/skills/anvil2d-living-art-direction/SKILL.md`.
> Grounded in human vision science (retinal/cortical processing), fine-art tonal composition, and high-density ASCII sprite/world rendering for KIZUNA / Anvil2D.

---

## 1. Pure-Glyph Colored ASCII vs. Colored Cell Backgrounds
- **Negative Space Is the Canvas:** Colored ASCII cells must carry hue and luminance in the **foreground glyph stroke itself**, resting on pure dark atmospheric obsidian (`bgScale = 0.0` in sprite and world shader passes). Painting opaque colored cell backgrounds turns ASCII into low-resolution pixel blocks and destroys calligraphic texture.
- **Perceived Brightness = Glyph Ink Coverage × Chromatic Luminance:** Because human vision integrates sparse ink strokes over dark gaps (spatial pooling in V1), bright mid-tone/highlight glyphs (`# @ W M & 8 %`) carry 4–6× more perceived light energy than sparse shadow glyphs (`. , : ; '`). Therefore, shading must pair **glyph ink density** with **foreground hue/value**, never rely on flat background fill.

---

## 2. Retinal & Cortical Visual Perception Principles Applied to ASCII

### A. Gestalt Figure–Ground Segregation
- The human visual cortex separates foreground actors/props from background terrain primarily through **orientation contrast**, **spatial frequency contrast**, and **closure**.
- **Rule (Floor vs. Vertical Infrastructure Grammar):**
  - Walkable horizontal ground planes (`worldNormal.y > 0.62`) must use low-variance, horizontal/calm glyph rhythms (`- = _ . , ~`) with bounded local contrast (`<= 14%`), acting as a visual resting surface.
  - Vertical architectural facades, pillars, statues, and flora (`worldNormal.y <= 0.62`) must switch to structural/vertical/diagonal glyph grammars (`| ! [ ] / \ # + *`) so infrastructure separates immediately from the floor even when sharing the exact same stone or marble palette.

### B. Same-Material Silhouette Separation (Mach-Band Rim & Crevice Occlusion)
- When two objects of the same material (e.g., stone pillar against stone wall, or armored pauldron overlapping an armored chest) meet, human vision looks for **depth discontinuities** and **surface-normal breaks** (exploiting lateral inhibition / Mach bands in retinal ganglion cells).
- **3D Scene Shader Rule:** Depth-jump edge detection + grazing-angle Fresnel rim + surface normal curvature modulation carve a crisp dark occlusion crevice on the recessed surface and a clean 1-cell luminance highlight lip on the foreground silhouette.
- **ASCII Sprite Rasterizer Rule (2nd-Pass Cell Depth/Normal Post-Pass):**
  1. **Depth-Jump Crevice Darkening:** When an adjacent cell is significantly closer to the 38° camera (`neighborFrontZ < cellFrontZ - 0.045`), darken the recessed cell (`× 0.64`) and step its ASCII density downward to create an unmistakable ink-crease behind overlapping armor, capes, limbs, or horns.
  2. **Foreground Overlap Lip Lift:** Conversely, the foreground edge cell (`cellFrontZ < neighborFrontZ - 0.045`) receives a subtle highlight lift (`× 1.10`) so overlapping compound parts read like sculpted relief rather than flat blobs.
  3. **Normal-Break Bevel Crease:** Where adjacent cells share similar depth (`|dz| < 0.045`) but their surface normals diverge sharply (`dot(nA, nB) < 0.48`), apply a bevel crease shadow (`× 0.82`) so faceted armor plates, jawlines, folds, and ribs remain legible at combat distance.

### C. Weber–Fechner Luminance Hierarchy & Warm-Key / Cool-Shadow Modeling
- Human brightness perception is logarithmic (Weber–Fechner law): shadow steps need finer tonal differentiation than highlights, while chromatic contrast amplifies perceived depth.
- **Warm-Key / Cool-Shadow Shift:** Under KIZUNA's elevated 38° key light:
  - Lit planes (`ndl > 0.35`) shift subtly warm (sunlit gold / ivory-amber), advancing visually toward the viewer.
  - Turned-away shadow planes (`ndl < -0.10`) shift subtly cool (twilight slate / indigo-teal), receding visually into depth.
  - **Anti-Washout Rule:** Core body masses (including floating orb entities like `Pip` and `Pop`) must **never** set `emissive: true` on their primary structural hull; reserve `emissive: true` strictly for small accent cores, eyes, runes, and energy sparks (`<= 10%` surface area) so 3D form shading never washes out into a flat white/neon circle.

---

## 3. Compound-Form Sculpting ("Shapes on Top of Shapes", 60–30–10 Rule)
Primitive spheres, capsules, and raw boxes fail silhouette readability at 38° isometric combat scale. Every boss and creature must be sculpted with layered compound forms:
1. **60% Primary Structural Silhouette (Big Forms):** Anatomically grounded mass with clear posture, asymmetrical weight distribution, and recognizable silhouette even in pure black-and-white shadow.
2. **30% Secondary Layered Forms (Medium Forms):** Pauldrons over shoulders, vest lapels/corset bodice flanking torso, scalloped tassets/peplum overskirts over robes, brow ridges + cheekbones + jawlines over heads, gill rakers + fin ridges + draped chains on beasts, beveled filigree brow-plates + astrolabe girdles on native `ORB_ENTITY` bosses.
3. **10% Tertiary Focal Accents (Small Forms):** Rivets, buckle clasps, crown prongs, layered beard/hair tufts, weapon crossguards, glowing eyes/runes, and fluttering stole/cape hems that break straight geometric edges.

---

## 4. Photorealistic Craft, Terrain Grounding & Classic Remaster Laws (V7)

- **Matte Stone & Negative-Space Substrate (Vermeer / Caravaggio):** Stone, basalt, and dirt floors use high roughness (`0.88–0.96`), subtle non-uniform highlights (`found edges` at focal lit transitions; `lost edges` fading into quiet recessed vaults), and **strictly `bgScale = 0.0`** pure-glyph foreground rendering (`webgl_ascii_shader.mjs`). Deep `#030408` belongs exclusively to un-inked negative-space cell gaps (`solidShadowVeil = 0.0`); **lit and ambient shadow glyphs/surfaces (`uShadowFloorColor`) always hold living chromatic temperature** (never flat dead grey or unlit black-crushed floors).
- **WC3 / SC1 / SC2 Organic Silhouette Breaking:** Break ruler curbs, uniform stair stripes, and mirrored CAD twins (`70/30` asymmetry) with settled plinths, fractured rubble wedges, damp seam splats, and dark matte crevice moss (`roughness: 0.98`, `emissiveIntensity: 0.0`—zero glowing floating green blobs).
- **Atmospheric Perspective & Non-CRT Grid (D2R / FF Pixel Remaster / SoM Anti-Pattern):** Recede distant cavern vaults toward cool mist (`veilDepth` + `mistTint`); avoid uniform `=` horizontal scanlines on matte stone floors/ceilings, thick wireframe outlines on interior brickwork, or bright yellow escalator stair stripes. Apply non-periodic cell stagger (`brickOffX` / `brickOffY`) so colored ASCII reads hand-etched rather than a photographed CRT.
- **Strict Dormant Light Gating:** When `ignition = 0` on idle/dormant scenes, braziers, lanterns, wall sconces, portal cores, and reflections remain unlit until player interaction or scripted ignition.

---

## 5. Verification Checklist for Craft Compliance
- Confirm pure-glyph rendering (`bgScale === 0.0`, zero painted under-tile rectangles/`solidShadowVeil`).
- Confirm zero unshaded geometric circle/capsule/box blobs across the full 30-boss lineup in `KIZUNA_CREATOR_SANDBOX.html`.
- Confirm zero `8×5` placeholder text stubs in runtime boss packs (`boss_storm` & `boss_gatekeeper` upgraded; track `core_secrets.kpack.json` audit in `STAB-1`).
- Confirm all 6 SHA-256 protected benchmark packs (`ronin`, `brinebeard`, `frost`, `lina_reverse`, `vespa`, `moonhowl`) remain byte-identical (`pipeline/approved_boss_baselines.json`).
