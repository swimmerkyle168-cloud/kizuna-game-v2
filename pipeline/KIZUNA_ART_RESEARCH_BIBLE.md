# KIZUNA / ANVIL2D — Master Art Research Bible & Global Craft Constitution

**Document Authority:** Planning Mode Deliverable 1 (`pipeline/KIZUNA_ART_RESEARCH_BIBLE.md`)  
**Companion Canon:** `docs/KIZUNA_WORLD_ART_BIBLE.md`, `docs/KIZUNA_NARRATIVE_BIBLE.md`, `src/shared/universe_art_bible.mjs`, `src/shared/kizuna_craft_library.mjs`  
**Canon Story Lock:** `Sahra Missing → Happi Searches → Fall Into Hole → Citadel Arrival` (`SevF` canonical display name `PENDING_CREATOR_NAMING_DECISION`; `Storm Sovereign` held `EXCEL_SLOT_TBD`, `maxPerRun: 0`).  
**Micro-ASCII Density Lock:** Preserve **`1,152,000` ASCII cells per screen** (`TARGET_MICRO_ASCII_CELLS = 1152000` in `src/shared/webgl_ascii_shader.mjs:23`). Never reduce cell density to solve performance; optimize GPU passes instead.

---

## 1. Specialist Art Research Panel (Review Responsibilities)

Every visual specification and Flash-Lite implementation task in this program is evaluated through 19 independent craft lenses (review responsibilities used to audit work, not studio employment claims):

| Lens | Core Question Applied to KIZUNA |
| :--- | :--- |
| **Fine Art Director** | Does the whole screen obey Notan (light/dark shape design), focal hierarchy, and emotional unity? |
| **Traditional Painter** | Do brush/glyph strokes follow form curvature, edge softness vs. sharpness, and temperature shift (warm light / cool shadow)? |
| **Digital Painter** | Are value keys, occlusion creases, and atmospheric depth locked before high-frequency texture detail? |
| **Concept Artist** | Does every prop, boss, and biome tell a civilization's story without needing a tooltip? |
| **Character Designer** | Does the silhouette read hero/boss class, facing, weight, and threat at 1280×720 in `< 200 ms`? |
| **Environment Artist** | Does the floor stay in low-contrast Rest Area luminance (`12%–34%`) while still showing sculpted stonework and cultural lineage? |
| **Lighting Artist** | Is every bright pool physically motivated (brazier, portal, spell core) with grounded 38° cast shadows? |
| **Colour Script Artist** | Does each of the 5 Citadel biomes hold a disciplined 3-color harmonic identity without drowning elemental attacks? |
| **Animation Director** | Does every action obey Anticipation → Loading → Active Release → Contact/Hitstop → Follow-Through → Recovery? |
| **VFX Artist** | Does every spell resemble its physical phenomenon (combustion, ice fracture, elastic tension, chain weight) rather than a recolored orb? |
| **Cinematic Director** | Do Title, 4-Beat Opening, and Boss Entrances frame focal subjects cleanly with stationary architectural anchors? |
| **Gameplay Readability Designer** | Can a cold player instantly separate Safe Floor, Lethal Danger Zone, Boss Intent, and Player Hurtbox under peak VFX? |
| **ASCII / Pixel Art Specialist** | Does every micro-ASCII glyph carry directional contour or tonal value rather than noisy high-frequency static? |
| **Technical Artist** | Where does detail degrade between `3D Source → Material → Animation → Bake → KPack → WebGL → Final Pixel`? |
| **Rendering Engineer** | Can we sustain `1,152,000` micro-ASCII cells at `60 FPS` on weak integrated GPUs via single-pass/bit-packed GPU shaders? |
| **Combat Engineer** | Is `38°` projection-to-telegraph parity (`maxErr = 0.000e+0`) 100% preserved across every visual upgrade? |
| **UX / UI Art Director** | Do HUD, Shop, Stash, and Forges feel forged from the same Citadel masonry and horological brass as the world? |
| **Visual QA Director** | Do live 30–60s gameplay recordings prove before/after improvement with zero placeholder leakage? |
| **Demoscene Optimization Engineer** | Are redundant texture fetches, CPU Canvas2D overdraw, and synchronous 30 MB JSON stalls eliminated? |

---

## 2. What Makes Art Good — Observable Craft Principles vs. Creator Judgment

Beauty is **not** purely objective; cultural taste, personal nostalgia, and emotional resonance always require **Creator Judgment**. However, decades of fine art pedagogy and commercial game art direction (notably Valve's *Dota 2 Character Art Guide*, *Diablo II: Resurrected*, *Secret of Mana*, and traditional global painting schools) establish **observable craft laws** that separate amateur geometric clutter from readable, believable, memorable art:

### 2.1 The 23 Foundational Art Principles Mapped to KIZUNA

1. **Drawing & Observation:** Build forms from observed structural anatomy and real architecture (load-bearing pillars, jointed limbs, drapery folds), never raw unshaped primitives (spheres/cylinders/cones).
2. **Proportion & Silhouette:** Iconic characters obey a clear Big-Medium-Small shape hierarchy (e.g., `60%` primary mass, `30%` secondary costume/weapon mass, `10%` crisp focal ornament). **Valve Dota 2 Rule:** A silhouette must identify the character and facing direction before color or texture is seen.
3. **Anatomy & Gesture:** Even stylized or monstrous bosses (Wobble, Honeybear, Vespa, Moonhowl) must exhibit a clear Line of Action (C-curve or S-curve spine), weight distribution over planted feet/hips, and counter-rotation during wind-ups.
4. **Perspective (`38°` Orthographic Unity):** Every architectural prop, character shadow, and floor telegraph must obey KIZUNA's unified `38°` pitch (`FLOOR_SQUASH = 0.6157`, `HEIGHT_SCALE = 0.7880`) so nothing looks "pasted flat" onto the screen.
5. **Form & Volume:** Flat colored planes die in ASCII. Every object needs 3 distinct value planes: **Lit Plane** (top-left warm ivory 38° key), **Halftone Turning Plane** (chromatic local color), and **Core Shadow + Bounce Light** (cool indigo/ambient crevice occlusion).
6. **Composition & Notan (濃淡):** Japanese *Notan* reduces any scene to 2–3 flat light/dark shapes before detail. If KIZUNA's screen is squinted at in grayscale, the player must immediately see: Dark Rest Floor → Medium Architectural Framing → Bright Hero/Boss Crown & Active Spell Core.
7. **Value & Vertical Gradient (Dota 2 Law):** Characters and bosses MUST be darkest at their feet (`0.56×`), mid-value at the torso (`0.88×`), and brightest with highest contrast at the shoulders/head/weapon (`1.18×`)—already encoded in `UNIVERSAL_ART_LAWS.valueGradientBottomToTop` (`src/shared/universe_art_bible.mjs:20–24`) and must be enforced visually across all 30 bosses.
8. **Areas of Rest (Detail Density Control):** Detail everywhere equals noise everywhere. Leave `60–70%` of the arena floor and `40–50%` of character silhouettes as low-contrast "rest areas" so focal filigree, eyes, runes, and weapon edges command attention.
9. **Colour Theory & Temperature Shift:** Warm light produces cool shadows; cool light produces warm shadows. Reserve high saturation (`>70%`) exclusively for Tier-1 combat danger, spell cores, and small hero focal accents.
10. **Edge Control (Hard vs. Soft vs. Lost Edges):** Traditional oil painters and *Shanshui* masters use **hard edges** ONLY at focal silhouettes, metallic glints, and lethal telegraph borders; **soft/lost edges** on mist, floor stone interiors, and shadow transitions (`restZoneEdgeWeight = 0.24` vs. `focalEdgeWeight = 1.0`).
11. **Lighting, Shadow & Contact Occlusion:** Every grounded actor, pillar, and low-altitude projectile requires a tight dark **contact shadow** directly beneath its root anchor (`computeUnifiedShadowEllipse`) so nothing floats.
12. **Materials & Texture:** Differentiate materials by **specular tightness + glyph rhythm**—not just hue (see Section 4).
13. **Depth & Atmosphere:** Foreground elements have sharpest edges and deepest darks; background abyss/chasm layers compress value contrast and shift toward cool atmospheric haze.
14. **Rhythm, Movement & Visual Storytelling:** Every boss arena, costume notch, and relic must visually communicate *who lives here and what happened before Happi arrived* (e.g., Frost's rime shelf, Ronin's broken scabbard, Wobble's cracked alchemical core).

### 2.2 What Requires Mandatory Creator Judgment (Never Auto-Finalized)
- Character emotional expression, face/body proportions (e.g., `SevF` canonical name and Wave 2 hero silhouettes, `Wobble` cape drape).
- Subjective palette warmth vs. coldness preferences per biome.
- Final artistic sign-off on any evolved boss attack (`BEFORE / CANDIDATE / SPLIT` Cold Review).
- Approval of unauthored `EXCEL_SLOT_TBD` boss concepts (`Storm Sovereign`, `Pork King`, `Hollow Warden`, `Crystal Warden`, `indie.A06`).

---

## 3. Global Art & Craft Traditions Research (Asia, Americas, Africa, Europe)

KIZUNA's universe (`Dark Medieval Fantasy × Mystical Sci-Fi × Ancient Supernatural Power`) gains authentic visual gravity by synthesizing real historical art craftsmanship from across the world—strictly respecting original craft mechanics without copying copyrighted modern IP:

| Region / Tradition | Signature Craft Technique | Why It Works Visually | Direct Application to KIZUNA Biomes, Bosses, Items & VFX | Implementation Method in Anvil2D |
| :--- | :--- | :--- | :--- | :--- |
| **China — Shanshui (山水) Ink Wash** | `Liubai / Liuzhen` (intentional misty negative space), bone-stroke dry brush (`cunfa`) vs. wet atmospheric wash | Controls eye flow and creates monumental vertical scale without clutter | **Outer Obsidian Courtyard (W1–7)** misty chasm edges, floating sword crags, wind/void spell wakes, and Opening Beats 1–4 | Low-contrast rest floor (`0.12–0.34` lum) + Sobel edge suppression on mist zones (`restZoneEdgeWeight = 0.24`) |
| **China — Gongbi (工筆) & Qinglv (青綠)** | Crisp fine-line contour (`baimiao`) filled with mineral azurite blue, malachite green, cinnabar, and gold outlines | Gives mythic clarity and luxury even at small viewport sizes | **Astral Sanctum (W28–31)**, `Sora`, `Starweaver`, `Lina Reverse`, and Xianxia relic filigree | Hard silhouette rim (`silhouetteRimThreshold = 0.22`) + mineral pigment palette ramps in `universe_art_bible.mjs` |
| **China — Tang-Song Dougong (斗拱)** | Layered interlocking timber bracket eaves & carved cloud-scroll stone balustrades | Immediately reads as ancient monumental architecture instead of generic boxes | Courtyard watch-gates, Paifang arches, sculpted pillar capitals via `lore:ingest` -> `.glb` | Replace primitive pillar blocks in `three_world_scenes.mjs` with authored beveled `.glb` kits |
| **Japan — Ukiyo-e (浮世絵) & Notan (濃淡)** | Bold sweeping contour rhythms, flat-graded color planes (`bokashi`), asymmetrical framing, dark-light shape balance | Instant readability in motion; iconic water/wave/flame silhouette shapes (Hokusai-style claw crests) | **Brinebeard** tidal wave fans, **Ronin** iaijutsu wind-blade arcs, UI title framing (`>65%` vista) | Author directional contour glyphs (`\| / \ - _`) aligned to wave/slash tangent angles in `webgl_ascii_shader.mjs` |
| **Japan — Urushi Lacquer, Makie & Gotō Nanako** | Deep gloss black/cinnabar lacquer dusted with gold powder (`makie`) & micro-stippled metal punch texture (`nanako`) | Creates tactile high-contrast specular pops against matte stone | **233-Item Armory** hilts, scabbards, katana tsuba (`seppukublade`), dark lacquered boss armor | Stippled ASCII dot/colon mid-tone texture (`· :`) paired with tight high-value specular highlights (`# ▓`) |
| **Korea — Goryeo Celadon & Joseon Buncheong** | Translucent jade-gray glaze over carved inlaid clay (`sanggam`) & expressive white brushed slip (`bunjang`) | Quiet, dignified cool-gray/jade mineral palette that never fights neon VFX | **Frost / Rime Sanctuary**, jade ceremonial armor, weathered sanctuary pottery & shrine vessels | Cool desaturated celadon mid-tones + subtle brushed directional hatching in `createProceduralPbrMaps` |
| **Korea — Dancheong (단청) & Minhwa (민화)** | Five cardinal mineral colors (`Obangsaek`: blue, red, yellow, white, black) in rhythmic structural bands; bold folk tiger/magpie storytelling | Establishes architectural rank, sacred thresholds, and unmistakable landmark focal bands | Threshold gate lintels, Citadel Sign shrines (`5 Signs`), symbolic boss banners | Restrict saturated `Obangsaek` accents strictly to narrow architectural frieze bands (`<8%` screen area) |
| **Korea — Najeonchilgi (나전칠기)** | Iridescent mother-of-pearl (`jagae`) filaments inlaid into dark obsidian lacquer | Creates shimmering astral/cosmic detail on dark surfaces without muddy glow blur | **Time Oracle**, **Starweaver**, **Void** items, and Astral Sanctum floor inlays | Micro-cell high-contrast specular flecks (`· + ✦`) inside dark `#0b0b0f`–`#141326` obsidian plates |
| **Brazil — Marajoara Ceramics (Amazon)** | Deeply incised symmetrical labyrinthine relief bands, zoomorphic/anthropomorphic red-and-white slip geometry | Gives ancient subterranean vessels and guardian monoliths unmistakable non-European carved weight | **Briar Abyss / Sunken Reliquary** monoliths, guardian totem pillars, tribal relic shields | High-relief normal/bump maps + incised bevel geometry generated via `scripts/tools/lore_factory_ingest.mjs` |
| **Brazil — Minas Gerais Soapstone Baroque (Aleijadinho)** | Deeply undercut expressive drapery, dramatic diagonal S-curves, theatrical chiaroscuro in matte green-gray soapstone (`pedra-sabão`) + gold leaf | Makes statues, cathedral reliefs, and heavy bosses feel emotionally alive and deeply sculpted | **Title Cathedral** statues, **Gargantua**, **Hollow Warden**, **Librarian** stonework reliefs | Strong 38° directional key (`intensity = 2.8`) + deep crevice AO on sculpted `.glb` meshes |
| **Brazil — Xilogravura / Cordel Woodcut** | Stark high-contrast carved black-and-white hatching & bold narrative silhouettes | Directly mirrors ASCII/woodblock tonal economics: every single mark must earn its place | Boss encounter intro cards, Dacerd chronicle codex borders, dramatic hitstop silhouettes | 2-value Notan silhouette checks during Visual QA + carved woodcut SVG frame ornaments |
| **Andean / Inca — Coricancha & Intihuatana** | Interlocking mortarless polygonal volcanic basalt fitted tighter than a blade + hammered tumbaga sun-gold channels | Reads as ancient indestructible masonry + astronomical precision | **Sunken Foundry (W14–20)** & **Astral Sanctum (W28–31)** terraces, crucibles, sun-tying gnomon | Polygonal ashlar floor textures (`biome_sunken_foundry`, `biome_astral_sanctum`) + brass sun-channel rim lights |
| **East/Southern/West Africa — Great Zimbabwe, Lalibela & Akan** | Mortarless granite chevron towers, monolithic downward rock-hewn cruciform shrines, Akan lost-wax gold filigree | Monumental geometric rhythm without modern steel tropes | **Amber Catacombs (W8–13)**, **Briar Abyss**, Honeybear/Vespa royal vaults, gold relic jewellery | Chevron relief pillar `.glb` assets + warm ochre-umber low-contrast floor values (`#241c14`–`#453526`) |
| **Southeast Asia (Khmer Ta Prohm) & India (Mughal Kundan/Meenakari)** | Giant banyan roots embracing carved lotus granite; jewel-enamel recessed gold settings | Organic-vs-architectural tension + vivid micro-jewel focal points | **Briar Abyss (W21–27)** root-wrapped shrines, **Thorn Djinn**, and Royal Jewellery item family (44 items) | Root-wrapped pillar silhouettes + recessed ruby/emerald focal pixels in `item_art_engine.mjs` |
| **Swiss & Saxon Haute Horlogerie** | Openworked tourbillon cages, Côtes de Genève chapter rings, flame-blued steel hands, ruby pivot bearings | Bridges medieval stone into KIZUNA's mystical sci-fi clockwork machinery | **Time Oracle**, **Conductor**, **Dreadnought**, `oraclegear` / `chronomancerswand` items | Precision radial tick rings & flame-blued contrast accents already wired in `kizuna_craft_library.mjs` |

---

## 4. Professional Art Production Workflow Translated to KIZUNA / Anvil2D

| Professional Stage | Traditional / Studio Practice | Why It Works | KIZUNA / Anvil2D Pipeline Implementation |
| :--- | :--- | :--- | :--- |
| **1. Reference & Mood Board** | Curate real materials, lighting photos, and cultural craft references before drawing | Anchors realism and stops generic "AI/primitive" clichés | Ground every prompt in `UNIVERSE_BIOME_BIBLE` (`src/shared/universe_art_bible.mjs`) + real craft library (`src/shared/kizuna_craft_library.mjs`) |
| **2. Thumbnails & Silhouette Studies** | Paint 20px–60px pure black shapes to verify instant recognition | If it fails at thumbnail scale, surface detail will never save it | Enforce Blind Silhouette Gate (`inspectProjectileSilhouette` + Character Forge silhouette preview) before baking |
| **3. Value & Notan Studies** | Lock 3-value hierarchy (Dark Rest / Mid Form / Bright Focal) in grayscale | Prevents visual mud and guarantees gameplay readability | Use `KeyP` Shader Pass Debugger (`SHADER_PASS_MODES`) in grayscale/luminance check before approving any scene |
| **4. Perspective & 3D Blocking** | Establish camera pitch, eye level, and massing proportions | Guarantees consistent ground contact and scale ratios (`1 WU = 64px`) | Lock `38°` orthographic projection (`verify:38deg`), block modular kits via `lore:ingest --mesh-style bevel\|lathe` |
| **5. Anatomy & Secondary Motion** | Build articulated skeletal joints, weight shifts, and cape/cloth follow-through | Eliminates stiff robotic sliding | Author poses through `universal_animation_controller.mjs` (`WEAPON_CLASS_PHASE_CURVES` + secondary spring cloth) |
| **6. Material & Lighting Passes** | Separate matte stone, hammered metal, translucent crystal, and emissive fire | Makes world surfaces feel tangible under ASCII compression | Author `nineLayerMaterial` recipes in Character Forge + PBR roughness/normal maps (`createProceduralPbrMaps`) |
| **7. Edge Control & Detail Passes** | Sharpen focal silhouettes and weapon tips; soften background/floor transitions | Directs player eyes directly to threats and targets | Tune `uEdgeThreshold`, `uDepthEdgeWeight`, and rest-zone edge dampening in `webgl_ascii_shader.mjs` |
| **8. Live Motion & QA Review** | Inspect in motion at 60 FPS with combat VFX active, never just static renders | Catches flicker, moiré, camera shimmer, and telegraph obscuration | Run 30–60s headless Chromium capture + frame-sheet review (`visual-qa-verification` skill) |

---

## 5. Physical Realism vs. Stylized Exaggeration — 17-Material ASCII Grammar

Every material in KIZUNA must be recognizable from its **physical silhouette, motion cadence, light response, and ASCII glyph selection** — never by simply tinting a circle a different hue:

| Material | Real-World Physics & Light Behavior | Stylized KIZUNA ASCII Exaggeration | Glyph & Color Ramp Grammar | Motion & Contact Behavior |
| :--- | :--- | :--- | :--- | :--- |
| **1. Fire** | Buoyant turbulent plasma; hottest white-yellow at base/core, cooling orange→crimson→dark soot smoke tips; illuminates surroundings warmly | High-contrast incandescent throat (`#fff7d6`) with licking asymmetric tongues + dark carbon soot rim (`#1b0804`) for dark-floor separation | Core `▓ #`, mid `+ *`, wisps `~ ^ ·`, soot `. :` | Upward buoyant curl, 2–4 Hz calm breathing on sconces (never 30Hz strobe), fiery scorch crater + rising sparks on impact |
| **2. Ice** | Translucent specular crystal facets; cold cyan-white sharp rims, deep sapphire internal refraction, brittle angular shatter | Hard faceted hexagonal shards with bright white specular edge ticks and frosted ground halo | Facets `/ \ \| ◇ ❄`, specular `# ▓`, mist `· :` | Rigid linear glide, zero soft wobble; shatters into directional angular fragments + lingering rime floor ring |
| **3. Water** | Reflective surface tension, foamy turbulent crests, curved wave refraction, gravity splash arcs | Ukiyo-e curved claw-crest foam lips (`~ ≈`) over deep slate-teal troughs | Foam `▓ * ~`, body `= - :`, spray `· '` | Rolling sine crest + trailing wet sheen darkening flagstones beneath |
| **4. Lightning** | Instantaneous stepped-leader ionized plasma; blinding white core, violet-cyan corona, jagged branching forks | 2–3 frame high-contrast jagged forks with brief afterimage ghosting + ozone ground scorch | Core `█ / \ \|`, corona `* + :`, sparks `·` | Instant snap-telegraph → sharp branched strike → crisp 3-frame decay |
| **5. Stone** | Matte diffuse roughness (`0.78–0.86`), chipped chamfered bevels, dark recessed mortar crevices, zero mirror glare | Sculpted ashlar/polygonal blocks with warm key top-left edge catch and deep cool crevice AO | Lit `= +`, halftone `: ·`, mortar ` ` / deep dark | Immovable grounded weight; debris chunks bounce with gravity + dust puffs |
| **6. Metal** | High specular contrast (dark shadowed body right next to razor-sharp white highlight), anisotropic brushed grain, colored metallic reflections (gold/bronze/steel) | Forged wootz/damascus dark-iron base (`#1e2633`) + crisp 1-cell white-hot glint (`✦ #`) on bevels | Specular `▓ # ✦`, body `= - :`, dark core `.` | Sharp metallic flash on lock frames (`ronin.A01`), directional spark shower on clash |
| **7. Wood** | Matte-satin fibrous grain along growth direction, warm umber/cedar mid-tones, weathered splits | Directional horizontal/vertical grain glyphs (`- = \|`) with warm rim light and iron bracket rivets | Grain `= - :`, knots `# +`, shadow `.` | Splinters into elongated shards rather than dust clouds |
| **8. Leather** | Soft broad specular sheen, tension creases at joints, stitched edges, warm desaturated brown/charcoal | Broad low-contrast halftone rest zones with subtle seam ticks (`: ;`) | Surface `: ; ·`, creases `- _`, brass studs `+` | Flexes cleanly with body joint deformation |
| **9. Fabric** | Thin translucent hems, soft S-curve folds, aerodynamic lag & whip | Flowing multi-segment secondary spring ribbon with bright rim along leading wind fold | Folds `/ \ ~`, shadow `: ·`, gold trim `=` | Lags behind root motion by 2–4 frames and settles smoothly during recovery |
| **10. Fur** | Soft jagged edge silhouette (clumped tufts), directional sheen band across the crown, matte deep roots | Tufted jagged silhouette breaks (`^ v / \`) on beasts (`Moonhowl`, `Honeybear`) with brighter shoulder ruff | Ruff `# + ^`, mid `: ;`, deep undercoat `.` | Clump-shifts on lunge and bristles during roar anticipation |
| **11. Feathers** | Layered overlapping barbs, iridescent sheen at grazing angle, aerodynamic float | Layered chevron fan shapes (`< > / \`) with crisp luminous tips (`Sora`, `5 Feathers`) | Quills `/ \ \|`, tips `▓ +`, down `·` | Drifts down in sinusoidal pendulum flutter |
| **12. Bone** | Warm matte ivory (`#e8dfc8`), porous recessed joints, subtle yellow-ochre crevices | High-contrast pale skeletal silhouettes against dark catacomb stone | Highlight `▓ #`, shaft `= :`, socket shadow `.` | Clatters into rigid spinning fragments on shatter |
| **13. Crystal** | Sharp geometric prisms, internal glow gradient, intense Fresnel edge rim | Clean polygonal facets with contrasting dark internal planes and razor-bright edge lines (`Crystal Warden`, `Frost`) | Prism edges `/ \ \|`, core `# ▓`, internal `: ·` | Resonant harmonic pulse (`0.8–1.5 Hz`), prismatic scatter burst on break |
| **14. Smoke** | Expanding cooling plume, soft billowy edges, rises and dissipates from opaque dark gray to transparent mist | Soft-edged low-density glyph dissipation (`# -> + -> : -> · -> space`), never hard circular disks | Dense `+ =`, mid `: ;`, edge `·` | Expands while decelerating and fading upward |
| **15. Fog / Mist** | Soft depth-dependent contrast compression, hides ground seams gently | Sparse drifting horizontal bands (`· : ~`) strictly capped below `24%` luminance | `· : ~` (soft-edge suppressed) | Slow laminar horizontal drift (`0.15–0.35×` actor speed) |
| **16. Dust** | Fine dry particulate kicked up by heavy footfalls and impacts | Rapid outward ground-level puff (`· :`) that settles in `18–30` frames | `· : ,` | Ejects opposite foot push vector or radially from slam crater |
| **17. Magical / Arcane Energy** | Self-luminous volumetric distortion, geometric rune containment, pulsing core-to-corona falloff | Strict distinction by school: **Void** (obsidian core + violet rim), **Elastic/Nen** (translucent magenta ribbon with white specular tension spine), **Astral** (gold horological rings + cyan star core) | Core `▓ ✦`, runes `+ ◇ =`, corona `: ·` | Coils inward during Anticipation (`T0–T1`), snaps taut on Release (`T2`), ripples cleanly on Impact (`T6`) |

---

## 6. ASCII as a Professional 3D Art Medium — Approved Benchmark Analysis

KIZUNA's approved benchmark bosses (`frost`, `lina_reverse`, `moonhowl`, `ronin`, plus `brinebeard` and `vespa`) are **SHA-256 locked** (`pipeline/approved_boss_baselines.json`) and serve as our primary artistic standard:
- **What makes `lina_reverse` and `frost` work:** Sculpted 3D volume read from `38°` pitch, clear bottom-to-top value lift, unmistakable silhouette separation (floating crystalline dress & open neckline on `frost`; flowing split-dress flame poise on `lina_reverse`), and clean contact shadows.
- **What still breaks across the broader game (verified via direct visual inspection of `pipeline/video_qa_captures/01_live_wave1_normal.png` & `04_sandbox_wobble_a01.png`):**
  1. **Flat/empty dark grid arena floor** in live captures (`01_live_wave1_normal.png`) with crude `[#]` corner text placeholders instead of sculpted biome masonry & motivated sconce pools.
  2. **Sparse dot-dissolve on floating silhouettes** in Sandbox preview (`04_sandbox_wobble_a01.png` Frost body) when mid-tone cell under-fill drops too low.
  3. **Flat translucent 2D floor decals** (`rgba` purple/yellow circles) floating *over* characters instead of integrating beneath character feet with crisp hard-edge borders and elemental texture.
  4. **HUD canon drift in legacy capture** (`SEV · BASE FORM`, `"to Sev"` instead of `HAPPI`).

### 6.1 How to Increase Meaningful Visual Information at `1,152,000` Cells (Without Noise)
1. **Directional Edge Orientation:** Use Sobel gradient angle (`atan(gy, gx)`) ONLY on high-gradient foreground/focal boundaries (`focalEdgeWeight = 1.0`) to select `| / \ - _`, while suppressing edge noise on rest-area stone floors (`restZoneEdgeWeight = 0.24`).
2. **Sculptural Colored Cell Under-Fill (`0.72`):** Maintain rich painterly volume by pairing crisp foreground glyphs with tuned cell under-fill so characters never dissolve into sparse floating dots.
3. **Zero Double-ASCII Conversion:** Pre-baked `.kpack.json` ASCII sprites must composite cleanly without undergoing a second destructive coarse ASCII downsample pass.
4. **Integrated-GPU 60 FPS Optimization at Full `1,152,000` Cell Density:**
   - Replace multi-tap bilinear atlas lookups with a **single-pass WebGL2 fragment shader** using **register bit-packed 4×4 / 5×5 glyph masks** (or a tightly cached `R8` nearest atlas) + **5-tap Sobel luminance** (`texelFetch`), cap DPR strictly to `1.0–1.5` on weak integrated GPUs while keeping the logical micro-ASCII grid locked at `1,440 × 800 = 1,152,000` cells, cache static biome shadow maps on resize/wave change, and eliminate redundant Canvas2D intermediate copies.
