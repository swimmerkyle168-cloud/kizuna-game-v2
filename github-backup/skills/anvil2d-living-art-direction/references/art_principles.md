# Twelve Fine-Art Principles & Sixteen-Category KIZUNA Visual Identity Guide

---

## Part I: The Twelve Reusable Fine-Art Principles (7-Field Operational Rubric)

### 1. ORGANIC CONTOUR
- **DEFINITION:** Living, weight-bearing silhouettes formed from sweeping compound curves, tapered edges, and responsive bevels instead of rigid geometric primitives.
- **ARTIST REFERENCES:** Daphne Odjig, Keith Haring, Eddy Cobiness, Lee Krasner.
- **VISUAL PURPOSE:** Makes figures, ruins, roots, and garments feel grown, forged, or alive rather than extruded from basic boxes.
- **KIZUNA APPLICATION:** Curved dry-stone Citadel walls, beveled bastion piers, flowing cape hems, and wind-bent meadow grass.
- **ASCII IMPLEMENTATION:** Slope-invariant depth-Laplacian edge glyphs (`|` `/` `\` `-` `_`) curving smoothly around beveled 3D silhouettes; zero literal `'[#]'` corner blocks.
- **COMMON FAILURE:** Boxy cube pillars, flat rectangular bricks, and sharp 90° mechanical sprite bounding boxes.
- **QUALITY TEST:** Downscale silhouette to `120×68 px`—if it reads as plain rectangles/circles, fail Gate G2/G4.

### 2. GESTURAL RHYTHM
- **DEFINITION:** Directional energy and visual cadence built from clustered kinetic marks that accelerate, curve, and pause like music or wind.
- **ARTIST REFERENCES:** Joan Mitchell, Elaine de Kooning, Norman Lewis, Alex Janvier.
- **VISUAL PURPOSE:** Communicates vitality, breeze, combat velocity, and emotional pulse even in a single frame.
- **KIZUNA APPLICATION:** Wind-wave grass currents, Ronin's crescent slash trails, ascending soul flocks, and flowing water channels.
- **ASCII IMPLEMENTATION:** Bank 1 diagonal foliage strokes (`' , ; / \ ~`) aligned strictly to `sampleWindField2D` (`w.vx, w.vy`) with rhythmic breathing gaps.
- **COMMON FAILURE:** Static frozen foliage or uniform robotic sine oscillation across every tuft simultaneously.
- **QUALITY TEST:** Inspect `t=0s, 1.5s, 3.0s` consecutive frames—a traveling directional wave must visibly cross the scene.

### 3. EXPRESSIVE COLOUR
- **DEFINITION:** Purposeful warm-vs-cool chromatic chords and progressive narrative colour scripting where shadows hold living temperature instead of dead grey/black.
- **ARTIST REFERENCES:** Joan Mitchell, Alma Thomas, Helen Frankenthaler, Daphne Odjig, Anne Truitt.
- **VISUAL PURPOSE:** Drives immediate emotional resonance (cherished sunlit warmth in Stage 0 → awe in Stage 2 → earned dread in Stage 4).
- **KIZUNA APPLICATION:** 5-Stage Progressive Darkness curve (`#1b353b` botanical shadow → `#121b2c` Citadel slate → `#100f22` velvet plum-indigo abyss); zero all-black-and-gold uniformity.
- **ASCII IMPLEMENTATION:** Un-attenuated emerald/ochre foliage greens (remove `greenExcess`), chromatic `uShadowFloorColor` clamping, subtle foreground/background cell hue vibration.
- **COMMON FAILURE:** Pitch-black `#000000`/`#030408` shadow floors, desaturated muddy greens, or opening Shot 1 in midnight frost.
- **QUALITY TEST:** Sample shadow pixels across Stage 0–4—minimum luminance and hue chroma must remain non-black and stage-calibrated.

### 4. LAYERED MARK-MAKING
- **DEFINITION:** Visible physical stratigraphy—under-layers, ground washes, structural outlines, carved reliefs, and weathering marks accumulating with clear depth hierarchy.
- **ARTIST REFERENCES:** Jean-Michel Basquiat, Jasper Johns, Lee Krasner, Pat Steir.
- **VISUAL PURPOSE:** Gives ancient stone, iron relics, and spells centuries of tactile history instead of flat single-pass fills.
- **KIZUNA APPLICATION:** Inscribed Citadel monoliths, *hamon* + *shakudo* weapon patina (`seppukublade`), mossy damp stone footings over carved masonry.
- **ASCII IMPLEMENTATION:** Combine cell under-fill chromatic washes (`uCellFill`), Sobel normal-driven directional hatching, and crisp surface-specific top glyphs.
- **COMMON FAILURE:** Uniform single-tone fills where base stone, crevice, and trim look indistinguishable.
- **QUALITY TEST:** Compare Pass 1 (`LIT_3D_PBR`) vs. Pass 0 (`FINAL_ASCII`)—at least 3 distinct tonal/tactile strata must survive into ASCII.

### 5. ASYMMETRICAL COMPOSITION
- **DEFINITION:** Dynamic visual equilibrium achieved through unequal masses, diagonal sightlines, chipped silhouettes, and focal off-center balance rather than sterile mirror symmetry.
- **ARTIST REFERENCES:** Jean-Michel Basquiat, Lee Krasner, Hedda Sterne, Robert Rauschenberg.
- **VISUAL PURPOSE:** Prevents environments and bosses from looking procedurally stamped or mathematically sterile.
- **KIZUNA APPLICATION:** Weathered/repaired columns beside intact piers, asymmetric boss pauldrons/scabbards, rule-of-thirds cinematic framing (`Shot 1–4`).
- **ASCII IMPLEMENTATION:** Seed deterministic world-space polygon jitter (`hash2D`) and Large-Medium-Small prop clusters around arena perimeters.
- **COMMON FAILURE:** Identical cloned columns spaced at fixed equal intervals on all 4 sides of a flat square room.
- **QUALITY TEST:** Fold an arena screenshot vertically—if left and right halves mirror each other identically, break symmetry with weathering/props.

### 6. CONTROLLED REPETITION
- **DEFINITION:** Rhythmic recurring motifs (dabs, arches, chevron masonry, rune ticks) modulated by subtle human-scale variation in spacing, value, and tilt.
- **ARTIST REFERENCES:** Alma Thomas, Agnes Martin, Jasper Johns, Jackson Beardy.
- **VISUAL PURPOSE:** Creates architectural grandeur and painterly cohesion while keeping combat floors calm (`<= 14%` local delta).
- **KIZUNA APPLICATION:** Great Zimbabwe chevron stone courses, rhythmic colonnades, dappled Stage 0 sunlight pools, ordered floor paving.
- **ASCII IMPLEMENTATION:** World-space ordered Bayer/blue-noise dithering + gentle value drift across flagstones—never raw `Math.random()` flicker.
- **COMMON FAILURE:** Stamped identical `4×4` rectangular brick blocks OR chaotic flickering glyph noise.
- **QUALITY TEST:** Pan camera smoothly for `10s`—floor rhythm stays completely rock-steady with zero crawling pixels or obvious tile seams.

### 7. MATERIAL CONTRAST
- **DEFINITION:** Deliberate juxtaposition of distinct physical light-responses (burnished metal beside matte stone, translucent crystal beside oiled leather, fluid fire beside charred soot).
- **ARTIST REFERENCES:** Robert Rauschenberg, Jasper Johns, Maria Martinez (matte/gloss blackware), Benin/Japanese metallurgy.
- **VISUAL PURPOSE:** Eliminates "plastic/RuneScape" uniformity by making every material instantly readable by its light catch and glyph texture.
- **KIZUNA APPLICATION:** Bronze clamps binding carved basalt; frosted crystalline *hamon* gleaming beside deep matte *shakudo* guard; velvet cloth draped over riveted steel.
- **ASCII IMPLEMENTATION:** Route surfaces strictly across **4 ASCII Glyph Banks (48 glyphs)** + ACES-bounded PBR (`maxMetalness <= 0.45`, `minRoughness >= 0.28`).
- **COMMON FAILURE:** Rendering stone, grass, steel, cloth, and fire with the exact same 14-glyph luminance ramp.
- **QUALITY TEST:** Inspect grayscale render—metal, stone, foliage, and crystal must remain distinguishable without colour.

### 8. ATMOSPHERIC ABSTRACTION
- **DEFINITION:** Luminous veils of mist, aerial haze, dappled light shafts, and softened distant contours that establish immense spatial depth behind sharp foreground focal actors.
- **ARTIST REFERENCES:** Norman Lewis, Hedda Sterne, Helen Frankenthaler, Song *Shan Shui*.
- **VISUAL PURPOSE:** Separates background architecture cleanly from active foreground gameplay while delivering breathtaking scale.
- **KIZUNA APPLICATION:** Distant Citadel spires softening into sapphire/amber haze (`Stage 2`), `Mana Beast`-style aerial Z-depth, sunlit morning beams in `Shot 1`.
- **ASCII IMPLEMENTATION:** Sparse stippled glyphs (`.` `·` `,`) and lowered local contrast on distant elevation tiers; razor edges reserved strictly for combat plane (`z = 0`).
- **COMMON FAILURE:** High-contrast background clutter competing with projectiles, or flat black empty voids behind arena walls.
- **QUALITY TEST:** Squint at arena mid-combat—foreground actors and projectiles pop first, mid-plane architecture frames second, distant haze recedes third.

### 9. SYMBOLIC STRUCTURE
- **DEFINITION:** Original, culturally grounded geometric emblems, architectural proportions, and rune systems that carry clear narrative and gameplay meaning.
- **ARTIST REFERENCES:** Jasper Johns, Alex Janvier, Faith Ringgold, Islamic *mashrabiya* / Xianxia *jianzhen*.
- **VISUAL PURPOSE:** Unifies lore, UI crests, arena oath circles, and spell arrays under one unmistakable KIZUNA visual language without appropriating sacred real-world icons.
- **KIZUNA APPLICATION:** Central Sanctum Oath Circle, horological astrolabe rings (`astral_sanctum`), Drop Skill fusion sigils, heirloom item seals.
- **ASCII IMPLEMENTATION:** Crisp Bank 3 geometric rune punctuation (`✦ ✧ ◉ ◇`) projected strictly via `FLOOR_SQUASH = sin(38°)`.
- **COMMON FAILURE:** Random meaningless floating triangles or muddy translucent purple circles (`01_live_wave1_normal.png`).
- **QUALITY TEST:** Every floor sigil or rune communicates either a clear biome identity or an actionable gameplay state.

### 10. VISUAL MOVEMENT
- **DEFINITION:** Continuous eye-guiding flow lines, velocity-aligned trailing arcs, gravitational cascades, and weight-transferred body poses that pull the viewer through time and space.
- **ARTIST REFERENCES:** Keith Haring, Alex Janvier, Elaine de Kooning, Pat Steir, Jackson Beardy.
- **VISUAL PURPOSE:** Makes combat telegraphs, projectiles, capes, and waterfalls immediately readable in motion at 60 FPS.
- **KIZUNA APPLICATION:** World-distance foot-planted strides, 3-beat boss attacks, velocity-and-wind cape springs, descending meteors/blizzard shards, buoyant rising fire embers.
- **ASCII IMPLEMENTATION:** Velocity-oriented directional streaks (`/` `\` `-` `~`) + world-anchored secondary spring ribbons.
- **COMMON FAILURE:** Ice-skating static sprites, glued rigid capes, or symmetrical round balls drifting without trails.
- **QUALITY TEST:** Inspect `0.25s` consecutive frames—every moving actor/projectile clearly indicates direction, speed, and momentum.

### 11. EMOTIONAL CONTRAST
- **DEFINITION:** Deliberate tonal contrast between warmth/serenity and tension/dread, stillness and explosion, crowded danger and quiet aftermath.
- **ARTIST REFERENCES:** Daphne Odjig, Faith Ringgold, Norman Lewis, Carl Ray, Studio Ghibli / *Midway of Madness*.
- **VISUAL PURPOSE:** Makes KIZUNA's story feel deeply felt—players only mourn the Citadel's darkness because Stage 0's sunlit world felt genuinely joyful and alive.
- **KIZUNA APPLICATION:** Sunlit warm `Shot 1 (SAHRA MISSING)` → Twilight `Shot 2` → Citadel Wonder `Stage 2` → Velvet Abyss `Stage 4`; cool etheric defeat dish clearing fiery boss climaxes (`Entry #21`).
- **ASCII IMPLEMENTATION:** Stage-calibrated palettes, brief crisp `2f` hit flashes, and calm eye-reset sanctuary palettes between intense crimson/ember boss tiers.
- **COMMON FAILURE:** Relentless dark-fantasy grimdark from frame 1 through Wave 31 causing emotional numbness and visual fatigue.
- **QUALITY TEST:** Place Stage 0, Stage 2, and Stage 4 captures side-by-side—three distinct emotional chapters must read instantly.

### 12. HANDCRAFTED IMPERFECTION
- **DEFINITION:** Subtle structural wear, chipped bevels, hammered patina, irregular stone joints, and visible repair seams that prove an artisan touched the world.
- **ARTIST REFERENCES:** Jean-Michel Basquiat, Agnes Martin, Robert Rauschenberg, Japanese *Kintsugi* & *Joseon* moon jars.
- **VISUAL PURPOSE:** Eradicates the cold "CAD / MS Paint / procedural demo" feeling and replaces it with warm heirloom authenticity.
- **KIZUNA APPLICATION:** Worn central stair treads, iron staple cramps on cracked stone arches, soot-darkened brazier rims, notched boss blades, and subtly varied hand-ruled ground cadence.
- **ASCII IMPLEMENTATION:** Deterministic wear masks (moss at damp bases, edge brights on bevels, dark patina in recesses) baked into textures & modular Forge kits.
- **COMMON FAILURE:** Mirror-pristine uniform surfaces with identical roughness and zero environmental history.
- **QUALITY TEST:** Zoom into any modular column, weapon, or floor patch—at least 2 physical signs of craft/age must be legible.

---

## Part II: Sixteen-Category KIZUNA Unified Art Direction Matrix

| Category | Unified KIZUNA Identity Law | Key Distinction / Variation Guardrail |
|---|---|---|
| **1. Characters** | Warm expressive silhouettes, `0.56→1.18` vertical value ramp, grounded feet, living breath & spring cloth. | Happi embodies approachable warmth & agility; forms transform silhouette hooks cleanly without losing scale. |
| **2. Bosses** | Monumental distinct silhouettes (`1.0–1.4×` scale), signature 3-beat combat rhythm, intact creator `.kpack` craft. | Every boss owns distinct weapon geometry, elemental hue, and movement policy (never cloned clones). |
| **3. Mobs** | Compact readable silhouettes with clear role hooks (shambler, sprinter, tank, wisp) & directional hit recoil. | Subordinate luminance (`0.45–0.72`) so swarms never outshine boss or hero. |
| **4. Weapons** | Authentic tang/guard/collar/grip/pommel construction, metallic Bank 2 specular contrast, mass-weighted swing inertia. | Heavy weapons lag/overshoot; light blades snap briskly. |
| **5. Items (233)** | Bold iconic silhouette + layered tactile patina (Johns/Rauschenberg) over slate velvet pedestal bounce lighting. | Zero flat `#050508` void black-crush; clear rarity silhouettes. |
| **6. Jewellery** | Physical bezel/prong stone settings, filigree wirework, sharp specular gem catchlights (`◈ *`). | Distinct faceted vs. cabochon highlights, never pasted coloured circles. |
| **7. Projectiles** | 11-stage elemental physicality (teardrop fire, falling meteor/blizzard, crystalline ice, elastic tether) + bright-stage dark skirts. | Leading bright core matches exact hitbox; tail trails cleanly behind. |
| **8. Drop Skills** | Clean calligraphic rune sigils & twin-element fusion grammar (core + secondary rim) without flat purple discs. | Instantaneous pickup/cast recognition inside multi-enemy chaos. |
| **9. Environments** | Stage 0 sunlit living meadows → Stage 4 velvety plum-indigo abyss; calm walkable center (`<= 14%` delta). | Each of the 5 biomes preserves its distinct cross-cultural architectural lineage (`UNIVERSE_BIOME_BIBLE`). |
| **10. Architecture** | 14 physical load-bearing modular components (plinths, piers, keystoned arches, stairs, braziers, curbs) assembled in Forge. | Zero `'[#]'` text stubs; zero full-room flattened AI screenshots. |
| **11. UI** | Quiet edge-docked gothic-craft panels with warm textile/bronze trim & dark-backed serif loot tags; canonical **`HAPPI`** naming. | Never obstruct central combat lane; clear edge-tucked passive icons. |
| **12. Cinematics** | 4-beat living-world storybook framing (`SAHRA MISSING -> HAPPI SEARCHES -> FALL -> CITADEL ARRIVAL`) with real parallax & wind. | Beat 1 MUST shine in warm Stage 0 daylight before twilight unease. |
| **13. Lighting** | Motivated sources (`SUN`, `FIRE`, `RUNE`, `MOON`, `CRYSTAL`, `PROJECTILE`) + chromatic shadow floors + irregular torch flicker. | Zero unmotivated flat floodlighting; zero `#000000`/`#030408` black crush. |
| **14. Materials** | Physically bounded PBR (`metalness <= 0.45`, `roughness >= 0.28`) + 17-material response profiles + visible wear/patina. | Stone, metal, cloth, foliage, wood, ice, and water never share one texture ramp. |
| **15. Animation** | Zero foot sliding (world-distance stride lock), grounded upper-ribcage breathing, multi-point damped secondary cloth/hair. | Rigid armour articulates at joints without rubbery squash-stretch. |
| **16. VFX** | High-contrast brief impacts (`2f` white flash), directional debris, multi-hazard hue+filament split, clean etheric dissipation. | Zero lingering opaque smoke/fog obscuring next boss telegraph. |
