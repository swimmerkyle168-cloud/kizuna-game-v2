# KIZUNA Organic Micro-ASCII & Progressive Darkness Art Direction

**Status:** Canonical Visual Specification (Supersedes dark-only floor locks in earlier docs while preserving KIZUNA’s 4-beat canon, `1,152,000` ASCII cells/frame, `38°` projection parity, SHA-256 locked bosses, and 60 FPS iGPU budget)

---

## 1. The Core Correction: Earned Darkness Over Default Night

KIZUNA is **not** a relentlessly pitch-black cave crawler from second zero.  
Its emotional power comes from **contrast over time**:
- **Players care about saving Sahra and reclaiming home because they first *see and feel* a radiant, colourful, living sunlit world worth saving.**
- Darkness, fractured stone, blighted vegetation, and alien ancient tech hit exponentially harder when they **invade and erode warmth step by step**.

### 1.1 Five-Stage Progressive Darkness Architecture (`PROGRESSION_LIGHT_STAGES`)

| Stage | Story / Campaign Context | Sky / Ambient Mood | Playable Floor Luminance & Saturation | Shadow Floor Tint (No `#000`/`#030408` Crush) | Dominant Emotional Colour Script |
|---|---|---|---|---|---|
| **Stage 0: Sunlit Living World** | Opening **Beat 1**, pastoral Title Option / Surface Prologue, bright Surface Calibration | Crisp morning/golden-hour sunlight (`Sun Key #fff3d1`, Sky Fill `#7dc4f5`) | `30%–46%` luminance, `28%–45%` restrained warm grass/limestone sat | Cool botanical slate-teal `#1b353b` (`~14%–18%` lum) | Golden wheat, warm meadow sage, sunlit stone, wildflower coral/sky blue, crisp ribbon crimson |
| **Stage 1: Twilight & Gathering Unease** | Opening **Beat 2**, Transition Glades, early signs of fissure decay | Cooling horizon haze (`Sun Low #ffd09b`, Dusk Sky `#697db8`) | `25%–38%` luminance, `20%–34%` cooling moss/slate | Deep twilight indigo-moss `#142334` (`~12%–15%` lum) | Faded amber, lengthening slate shadows, pale violet mist seams, rust-ochre leaves |
| **Stage 2: Ancient Citadel Wonder** | Opening **Beat 4**, **W1–W7 Outer Citadel**, **W8–W13 Amber Hive** | Torchlit & sky-shaft sanctuary (`Lantern/Amber #ffbe66`, Sky Shaft `#6ba4d9`) | `18%–30%` luminance, `18%–30%` carved stone & honey resin | Atmospheric Prussian indigo `#121b2c` (`~10%–13%` lum) | Weathered limestone-blue, warm brazier gold, turquoise Sign glow, golden resin catacombs |
| **Stage 3: Blighted & Sunken Depths** | **W14–W20 Foundry**, **W21–W27 Briar Trench & Sunken Sea** | Industrial ember + humid bioluminescent moss fog | `15%–25%` luminance, `16%–28%` oxidized steel & sea timber | Rich sea-emerald slate `#0e2124` (`~9%–12%` lum) | Verdigris bronze, cold forge cyan, muted plum blight, damp sunken oak, toxic amber spores |
| **Stage 4: Earned Abyssal & Astral Climax** | **W28–W31 Astral Gate & Twin Sanctum**, Secret **Hollow Warden** | High-contrast monumental void cut by star-gold & mirror luminescence | `12%–22%` floor luminance paired with luminous celestial line arcs | Deep velvety astral plum-indigo `#100f22` (`~8%–11%` lum) | Starlight ivory, tarnished astrolabe gold, deep cosmic violet, crystalline cyan, radiant crimson |

### 1.2 Invariant Combat Value Law Across ALL 5 Stages
Even in **Stage 0 Sunlit Meadows**, combat readability never breaks:
1. **Walkable Floor Calmness:** Even bright grass/stone avoids chaotic high-frequency white-vs-black speckles (`local contrast delta <= 14%`).
2. **Minimum Actor Floor Separation:** Hero, allies, and enemies always keep **>= 22% luminance separation** or a **crisp dark-or-bright rim halo** against local floor value.
3. **High-Contrast Dark Skirt on Bright Arenas:** Because bright arenas make bright yellow/red fireballs harder to see, every projectile and telegraph in Stage 0–1 receives a crisp **`1px–2px` deep chromatic umber/indigo outer skirt** behind its glowing incandescent core (`85%–100%` peak brightness).
4. **Always-Visible Hurtbox:** Happi's inner diamond (`85%`) and graze rim (`100%`) remain unmistakably readable on sunlit grass, honey resin, and astral stone alike.

---

## 2. Re-Authored Opening 4-Beat Colour & Visual Script (Canon Preserved)

The canonical 4 beats remain untouched in structure (`SAHRA MISSING -> HAPPI SEARCHES -> FALL -> CITADEL ARRIVAL`), but their visual opening is completely liberated from premature pitch-black frost:

- **Beat 1 (`0–180f`) — Sunlit Home & Sahra's Vanishing:**
  - *Visual:* Warm golden-morning pastoral clearing (`Stage 0`), wildflower specks and swaying meadow glyphs (`v w , '`), warm sunlit timber threshold, and soft sunlit clouds overhead. For the first ~90 frames, warmth and serenity establish attachment to Sahra & home; then a sudden shimmering hairline fracture of cold astral violet opens beneath the flowerbed—Sahra vanishes, leaving her vivid **crimson ribbon** trembling over sunlit blades of grass.
- **Beat 2 (`180–360f`) — Happi Searches:**
  - *Visual:* Shifts cleanly from Stage 0 -> **Stage 1 Twilight Unease**. Golden light dims toward slanting slate-blue shadows; wind surges sideways across swaying grass tufts (`w.vx` / `w.vy` wind field fixed from `NaN`); Happi traces disturbed stone flags and glowing dust motes toward a crumbling mossy ring where ancient carved geometry cracks beneath normal soil.
- **Beat 3 (`360–540f`) — Plunge Into the Earth:**
  - *Visual:* Vertical speed rush past layered geologic strata: sunlit roots & topsoil -> warm pale limestone -> bronze Citadel conduits -> cool mist-lit indigo chasm. Speed lines derive cleanly from Elaine de Kooning-inspired tapered stroke streams.
- **Beat 4 (`540–720f`) — Citadel Arrival:**
  - *Visual:* Lands on mist-kissed carved basalt (**Stage 2 Ancient Wonder**). Not a flat black pit—an awe-inspiring vaulted sanctuary illuminated by an overhead surface sky-shaft, warm flickering wall braziers, glowing turquoise Five-Sign runes, and Dacer's inscribed threshold stone.

---

## 3. Expanded Material-Aware Micro-ASCII Grammar (1,152,000 Cells/Frame @ 60 FPS)

### 3.1 Why the Current 14-Glyph Shader Feels Rigid & Repetitive
Currently (`src/shared/webgl_ascii_shader.mjs`), Pass 2 samples from a 14-character strip (`'  ·:;+=#▓|/\\-_'`) determined solely by scalar luminance + 4-way depth Sobel edges. Every surface—living wind-blown meadow grass, flowing river water, carved basalt, polished bronze, or glowing crystal—renders out of identical boxy symbols (`#`, `=`, `+`, `▓`).

### 3.2 Material-Aware 48-Glyph Calligraphic Strip Atlas (Zero FPS Loss)
Preserve the exact **2-pass WebGL2 post-process**, exact **`1600×900` / `1,152,000` cell grid**, exact **4-neighbor depth Laplacian** (`|dL + dR - 2dC| + |dU + dD - 2dC|`), and exact **one `NearestFilter` texture lookup per pixel**—expanding the horizontal glyph strip from **14 glyphs to 48 curated glyphs** organized into **4 material/luminance banks** (selectable via a compact 2-bit / quantized green-or-roughness material channel encoded cleanly in `Pass 1` alpha or material uniform!):

| Bank | Target Surfaces | Glyph Vocabulary (Light -> Dense / Directional) | Visual Character |
|---|---|---|---|
| **Bank 0: Stone, Masonry & Metal (Architectural)** | Basalt slabs, Citadel pillars, iron grates, brass reliefs | `' .·:;=+*#%@|/\\-_'` *(kept ultra-crisp for architectural weight & Sobel edge lines)* | Chiseled, forged, steady, zero foliage wiggle |
| **Bank 1: Living Foliage, Grass & Canopy** | Sunlit meadow, moss mats, overgrown vines, swaying shrubs | `' ,\'`~^vwr*Y&|/\\'` *(organic curved stems, blades, dappled canopy breaks)* | Painterly calligraphic wind tufts (Eddy Cobiness / Alma Thomas mosaic sparkle) |
| **Bank 2: Water, Mist & Flowing Magic** | Streams, sunken trenches, fountain ripples, wind wisps, aura veils | `' ·~≈≃∿≈~≈oO|/\\'` *(horizontal wave crests, soft droplet eddies, mist curls)* | Flowing liquid shimmer without hard rectangular grid lines |
| **Bank 3: Astral, Rune & Luminous Strata** | Five Signs, Mirror Threshold, Astrolabe rings, Feathers, Starweaver | `' ˚·✦✧◊❖#▓|/\\'` *(crisp starlight points, diamond crystals, jewel facets)* | Radiant mystical sci-fi precision inside deep atmospheric indigo |

**Performance Guarantee:** Lookup inside Pass 2 fragment shader remains **`O(1)` (`1 texture2D` fetch for glyph atlas + 0 loops)**—zero branching penalty on weak integrated GPUs, keeping `1,152,000` cells locked at `>= 60 FPS` (`<= 16.67 ms` frame budget, `SwiftShader` gracefully clamps cell density only when software rendering is detected).

### 3.3 Breaking Grid & Symmetry at the Geometry / Terrain Source
1. **Asymmetric Terrain Tessellation (`terrain_arena_system.mjs`):** Replace uniform rectangular tiles (`rowH × colW`) with jittered Voronoi / staggered organic stone plates, diagonal cracked seams, scattered turf tufts, and corner ruin debris broken cleanly off exact 4-corner symmetry.
2. **Organic Prop & Flora Silhouettes:** Trees, shrubs, rock cairns, and ruined arches vary radius, tilt, foliage lobe counts, and canopy gaps using deterministic seeded noise per tile/wave (`mulberry32`), eliminating stamped identical pillars and concentric obstacle rings.
3. **Wind-Coupled Foliage & Water Phase:** Fix the `w.dx` -> `w.vx` bug in `ascii_material_shaders.mjs` so Canvas2D and WebGL foliage gently bend in coherent traveling wind gusts across sunlit openings.

---

## 4. Source-Driven Lighting & Chromatic Shadow Rules

Every scene declares an explicit **Primary + Bounce Lighting Pair** (never floating unlit darkness):
1. **`SUN` (Stage 0 / Outdoor Courtyard / Surface Calibration):** Warm directional key light (`#fff3d1`), sky-blue hemisphere upper fill (`#7cc0f0`), warm earth bounce (`#5b6b42`), chromatic slate-teal shadow floor (`#1b353b`).
2. **`DUSK` (Stage 1 / Transition / W1–3 Approach):** Slanted low gold key (`#ffbe7b`), lavender-indigo hemisphere sky (`#5a6ea8`), deep pine-indigo shadow floor (`#142334`).
3. **`FIRE / BRAZIER` (Stage 2–3 / Sanctuaries / Foundry):** Flickering amber-orange radial point lights (`#ff9c42`) balanced by cool overhead shaft/skylight bounce (`#486b99`) so shadows stay rich sapphire-slate rather than collapsing into brown-black soot.
4. **`RUNE / CRYSTAL / PORTAL` (Stage 3–4 / Signs / Astral Sanctum):** Crisp cyan (`#38bdf8`) or astral violet (`#c084fc`) focal radiance balanced by warm tarnished-gold metallic rim reflections (`#d4a938`) and velvety plum-indigo shadows (`#100f22`).

**Hard Shader Rule Check (`webgl_ascii_shader.mjs`):**
- Remove the green-channel suppression (`greenExcess` attenuation at line 745) that kills sunlit grass/foliage vibrancy.
- Replace the fixed `#030408 * 0.65` hard floor clamp (lines 697–699, 779) with dynamic `uShadowFloorColor` driven smoothly by the active biome/narrative stage (`Stage 0 #1b353b` -> `Stage 4 #100f22`), softening depth cutoffs so background skies and distant hills render with rich gradient color instead of clipped black ink.
