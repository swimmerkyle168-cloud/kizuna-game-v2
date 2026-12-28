# ASCII Material Grammar — `1,152,000`-Cell Painterly Shader Specification for KIZUNA

> **Scope:** Operational material-to-ASCII grammar for Anvil2D's `1,152,000`-cell WebGL2 painterly ASCII renderer (`src/engine/webgl_ascii_shader.mjs`, `src/engine/ascii_rasterizer_128.mjs`, `src/engine/ascii_material_shaders.mjs`). Maps **10 architectural/craft materials** and **8 animated physical material behaviors** to intentional glyph families, directional flow, luminance ramps, and coloured shadow rules.  
> **Non-Negotiable Rule:** Enforces the **No-ASCII-Masking-Unfinished-Source Law**—ASCII renders *already-constructed* lighting, silhouette, and material data into painterly mosaic texture (Paul Klee / Alma Thomas / El Anatsui discipline). Never stamp literal map-editor tokens like `'[#]'` onto terrain (`terrain_arena_system.mjs` defect `FL-ENV-02`).

---

## 1. Core Painterly ASCII Shader Discipline (Curing Current Defects)

1. **Retire the 14-Glyph Monochrome Ramp:** Replace uniform 14-glyph luminance mapping (`webgl_ascii_shader.mjs`) with **material-aware glyph families** (dense structural blocks for stone, crisp diagonal/specular strokes for forged metal, fluid wave glyphs for water/cloth, organic stipple for moss/foliage).
2. **Eliminate `#030408` Dead Shadow Crush:** Every shadow cell retains **biome-tinted chromatic value** (cool indigo-slate in Obsidian Courtyard, warm umber in Amber Catacombs, soot-teal in Sunken Foundry, nocturnal violet in Briar Abyss, deep Prussian blue in Astral Sanctum).
3. **Remove `greenExcess` Desaturation:** Preserve Joan Mitchell / Studio Ghibli sunlit botanical vibrancy on Stage 0 Meadow and Briar Abyss foliage without turning greens into grey mud.
4. **Preserve `1,152,000`-Cell Spatial Density & `38°` Projection Unity:** Character contours, specular highlights, and combat telegraphs align cleanly to the `38°` camera plane with crisp 1–2 cell edge contrast rims so fast gameplay stays 100% readable even on bright daylight snow (validated by `ancients_ww_leap_consec.jpg`).

---

## 2. Ten Architectural & Craft Materials — Painterly ASCII Grammar

| Material Class | Physical Lighting Signature | Shadow → Mid → Specular Glyph Ramp | Value & Hue Rule | Surface Breakup / Anti-Tiling Rule |
|---|---|---|---|---|
| **1. Stone (Basalt / Granite / Sandstone)** | Broad matte planes, crisp chamfer bevels, dark mortar seams | `.` `:` `-` `=` `+` `#` `@` | Cool slate/violet shadow; warm ochre/taupe bevel edge; never pure white specular | Macro block seams (`_` `|`) + Lee Krasner low-contrast flow modulation breaking grid repetition |
| **2. Bronze (Cast & Patinated)** | Warm golden-brown satin sheen + matte verdigris crevices | `:` `~` `=` `%` `&` `$` `*` | Verdigris teal-green in recessed crevices; warm antique gold-amber on raised ridges | Punch-stipple crevice marks (`:` `,`) contrasted with crisp specular ridge dots (`*`) |
| **3. Iron (Forged / Cast)** | Heavy dark matte body with sharp narrow grey-blue specular edges | `,` `;` `+` `x` `#` `%` `/` | Charcoal-slate core (never `#030408` dead black); rust-sienna vertical bleed under rivets | Vertical rust streaks (`|` `:`) below bolt heads; tight high-contrast edge highlights |
| **4. Copper (Hammered & Oxidized)** | High-chroma warm orange-rose highlights shifting sharply to turquoise patina | `.` `:` `o` `=` `%` `@` `*` | Deep rose-umber shadows; luminous salmon-copper highlight band; oxidized turquoise joints | Hammered dimple micro-variation (`o` `:` `=`) across curved pipes/vessels |
| **5. Wood (Cedar / Timber / Oak)** | Anisotropic directional grain running strictly along board/beam axis | `.` `-` `=` `~` `#` `H` | Warm sienna/umber midtones; weathered silver-grey on sun-bleached edges; dark damp bases | Align `-` `=` `~` glyphs strictly parallel to plank/beam orientation—never random noise |
| **6. Ceramic (Glazed Tile & Stoneware)** | Crisp high-gloss specular point highlight over smooth saturated glaze | `.` `:` `o` `0` `O` `@` `*` | Saturated celadon/cobalt/ochre body; tight sharp 1–2 cell bright glaze highlight (`*`) | Grout-line cell gaps separating individual mosaic tiles (Alma Thomas chromatic pulse) |
| **7. Glass (Beveled / Stained / Lantern)** | Low-opacity interior + razor-bright rim refraction + tinted floor projection | ` ` `.` `/` `\` `:` `+` `*` | Background visible through body; jewel-toned rim and projected floor light pool | Diagonal specular streak (`/` `\`) sliding smoothly across curvature |
| **8. Crystal (Quartz / Prism Shards)** | Hard planar facets + backlit luminous internal core + dark outer ink rim (Chu Teh-Chun) | `<` `>` `/` `\` `X` `%` `*` | Crisp dark outline framing bright translucent cyan/violet/amber internal facet jump | Sharp angular glyph transitions across facet planes—zero fuzzy blur |
| **9. Fabric (Linen / Silk / Wool)** | Soft draped fold gradients + crisp woven border trim + velvet shadow troughs | ` ` `.` `:` `~` `=` `m` `W` | Deep saturated fold shadows (never greyed out); warm/cool rim catch on crest of folds | Flow glyphs (`~` `=` `)`) follow physical drape tension lines (El Anatsui / Gilliam fold logic) |
| **10. Vegetation (Grass / Moss / Briar)** | Translucent sunlit backlit tips + dense cool-shadow interior clusters | `,` `'` `"` `;` `v` `Y` `W` | Sunlit chartreuse-gold tips over rich emerald midtones and deep cool indigo-green base | Organic irregular blade clusters (`'` `,` `v`)—zero uniform checkerboard turf |

---

## 3. Eight Animated Material Physical Behaviors — Motion-to-ASCII Rules

| Animated Material | Real-World Physical Law | Temporal Timing & Kinematics | Dynamic ASCII Glyph Behavior | Combat / Readability Guardrail |
|---|---|---|---|---|
| **1. Fabric (Cloaks, Sashes, Banners)** | Gravity + drag + root-acceleration lag (heavy wool swings slow; silk whips fast) | Damped spring chain (`stepSecondarySpring`), `2–4` frame lag behind body stop + `1` overshoot wave | Wave glyphs (`~`, `(`, `)`) ripple from shoulder anchor toward trailing hem along velocity vector | Keep torso core sharp and uncluttered so flowing cloth clarifies movement without widening apparent hitbox |
| **2. Fur (Trim, Pelts, Beast Manes)** | Short stiff root tufts + soft outer guard-hair ripple under wind/impact | High-frequency micro-lag (`1–2` frames) on outer silhouette rim; settles rapidly | Directional tuft strokes (`'`, `"`, `/`, `\`, `w`) ruffling outward on roar/dash and laying sleek along sprint vector | Never blur creature anatomy into fuzzy noise; cluster fur detail on shoulders, neck ruff, and spine |
| **3. Feathers (Plumes, Wings, Arrows)** | Rigid central quill + flexible barbs that fan apart on upstroke and lock tight on downstroke | Crisp snap on wingbeat/snap-turn followed by airy feathered float settle | Layered overlapping chevron strokes (`v`, `^`, `/`, `\`, `>`) fanning cleanly during spread frames | Keep individual primary wingtip silhouettes crisp against dark skies |
| **4. Fire (Braziers, Fireballs, Ring of Fire)** | Buoyant hot core expanding upward, breaking into discrete licking flame tongues + rising embers | Continuous upward advection + turbulent lateral curl (`12–24Hz` stepped painterly feel) | **Discrete flame silhouettes** (validated by `ancients_ww_leap_consec.jpg`): pure white-yellow core (`*`, `@`) → orange-amber body (`%`, `#`, `S`) → **dark crimson-charcoal rim** (`:`, `,`) + drifting upward sparks (`.`, `'`) | **Bright-Snow Rule:** Always retain dark-amber/soot rim around fire so flames read sharply even on `~60%` luma snow |
| **5. Water (Pools, Brooks, Rain, Frost-Melt)** | Gravity surface tension, concentric ripple interference, distorted sky/spell mirror reflections | Horizontal sine-wave caustics + expanding circular ripple rings from footsteps/impacts | Horizontal shimmer (`-`, `~`, `=`) breaking into crisp concentric ring arcs (`(`, `)`) on splash + inverted bright spell reflections | Calm low-contrast water body so shallow wadeable crossings vs. fatal chasms read instantly |
| **6. Vegetation (Meadow Grass, Vines, Trees)** | Root-anchored cantilever bending away from wind gusts and combat shockwave wakes | Valid 2D wind-field vector (`w.vx / w.vy` — never broken `w.dx` `NaN`!) + radial pushback wave on hero dash/slam | Upper blade tips (`'`, `,`, `/`, `\`) lean synchronously in traveling wind bands while base roots remain locked | Grounded base shadow stays anchored at root so swaying grass never feels detached from soil |
| **7. Metal (Swinging Blades, Chains, Armour)** | Rigid zero-stretch mass; specular highlight slides rapidly across bevel as angle rotates | Instant rigid-body rotation + high-speed 1–2 frame crescent smear on weapon swing + crisp hitstop lock | Traveling 1–2 cell bright glint (`*`, `/`, `\`) racing down blade fuller + bold calligraphic arc streak on fast cleave | Weapon tip carries peak luminance contrast during active swing frames so parry windows are 100% fair |
| **8. Crystal (Shards, Frost Spikes, Prism Arrays)** | Rigid brittle fracture; internal light pulses symmetrically; shatters into angular tumbling fragments | Hovering harmonic oscillation (pre-launch) → sharp angular lock-on snap → crisp radial shatter burst | Angular facet glyphs (`<`, `>`, `X`, `+`, `*`) flashing high-contrast white-cyan/violet on lock-on and scattering crisp geometric triangles on shatter | Floating shards must align point-first toward target before firing so dodge direction is unmistakable |

---

## 4. Verification Gate for ASCII Material Work
Every shader or material change must be verified via live Playwright capture across **three lighting extremes**:
1. **Low-Key Torchlit Stone** (`obsidian_courtyard` / `amber_catacombs`) — check coloured shadows (zero `#030408` black crush) and stone-vs-bronze material separation.
2. **High-Chroma Daylight Meadow** (`Stage 0 Meadow`) — check sunlit grass vibrancy (zero `greenExcess` mud) and valid wind-field sway (zero `NaN`).
3. **Bright-Snow / High-Luma Combat** (Arreat-benchmark snow/frost test) — check discrete fire/lightning readability via dark-amber/indigo rims and grounded contact shadows.
