# KIZUNA / Anvil2D — Art, Game Design & Architectural Engineering Pre-Mortem

> **Purpose:** Permanent diagnostic constitution preventing visual, structural, and game-design regressions across KIZUNA and all future Anvil2D projects. Built from creator cold-review feedback (`image_00e94a51.png`, `image_4bfed3da.png`), full codebase forensics, and comparative study of **Diablo II: Resurrected / Reign of the Warlock**, **Path of Exile 2**, **Stardew Valley**, **Secret of Mana**, **Chrono Trigger**, and **Final Fantasy I & II Pixel Remasters**.

---

## 1. Root-Cause Diagnosis: Why Early Iterations Looked Like "OSRS + Bad MapleStory"

| Failure Pattern Observed | Why It Happened Technically | Permanent Engineering Rule |
|---|---|---|
| **Flat Orange Circles & Thick Sticks for Fireballs & Meteors** (`image_00e94a51.png` top-left & bottom-center) | `candidate_preview_renderer.mjs` and `arena_renderer.mjs` (`lina_light_strike`) drew solid flat Canvas2D `ctx.arc()` circles + thick `ctx.lineTo()` strokes with 2–3 text characters (`@#@`, `M#`) stamped on top. | **Lina/Frost 90% Pure ASCII Law:** Every projectile, meteor, blizzard, ice cage, slash wave, and elemental VFX MUST be constructed **100% from dense, multi-tone luminous monospace ASCII lattices** (`src/shared/ascii_vfx_renderer.mjs`) driven by multi-octave pseudo-FBM turbulence, white-gold incandescent cores (`#fffef2` → `#fef08a`), saturated mid-tones, crimson/indigo edges, and detached rising ASCII sparks. **ZERO solid `ctx.arc()` projectile blobs; ZERO thick MS-Paint lines.** |
| **Blocky Plastic Low-Poly 3D Rig Replacing 90% Luminous `.kpack` ASCII Art** (`image_00e94a51.png` right vs left) | Smooth untextured Three.js tubes/cylinders rendered via `render3dEntities: true` looked like cheap Roblox/plastic toys compared to the dense feathered `.kpack` ASCII Lina sprite on the left. | **Preserve `.kpack` ASCII Craftsmanship & High-Density Baking:** Never hide gorgeous high-density `.kpack` ASCII character art behind blocky untextured 3D tubes. In cinematics (`cinematics_tutorial.mjs`), composite canonical live ASCII actors over the 3D WebGL ASCII world and NEVER hardcode `bossName: cast?.boss?.name || 'lina'` in opening story shots. |
| **Floating Sky-Chains, Diagonal Grey Planks & Flat Green Floor Stickers** (`image_4bfed3da.png`) | `three_world_scenes.mjs` hung 3 `InstancedMesh` iron chains from empty sky (`y = 6.95`), used tilted rectangular `BoxGeometry` beams as "flying buttresses," floated a flat blue box runner on top of stone slabs, and scattered 22 squashed green `DodecahedronGeometry` pancakes on flagstones. | **Structural Gravity & Function Constitution:** Every single 3D object MUST obey physical gravity (`Box3.min.y >= -0.05` on its load-bearing support) and serve a recognizable architectural, mechanical, or lore function. Use `src/shared/architectural_block_kit.mjs` (true curved stone voussoir flying buttresses, carved stone planter beds with recessed soil and layered ferns, recessed curbed ceramic channels, bolted lantern brackets). |
| **Broken Human-to-Prop Scale & Washed-Out Pale Boot Halo** (`image_4bfed3da.png`) | Braziers placed near the camera at `z = 1.35` were 2.5× taller than Happi (`startScreenHeroHeightRatio: 104`), and `drawActorRimAndFillLight` drew additive bright cream/cyan ovals under Happi's feet over bright marble steps. | **Happi-Anchored Scale & Dark Ground-Contact Shadow:** Anchor all architectural/prop heights to Happi (`startScreenHeroHeightRatio: 136`, waist/chest-height ritual braziers seated on stepped stone pedestals). Ground actors with crisp **dark contact occlusion shadows** (`#050811`) beneath their boots plus delicate shoulder rim glints — never an additive pale floor disc! |
| **Single Generic Cylinder Repeated Everywhere** | One procedural column shape was reused across Start Screen and combat biomes, flattening cultural identity across Gothic, Xianxia, Wuxia, Inca, and Mystical Sci-Fi realms. | **Blender/CAD Modular Multi-Order Engineering Kit:** Author distinct multi-part building blocks and 6 engineered pillar families (`gothic_compound_pier`, `xianxia_dougong_column`, `inca_corbelled_monolith`, `wuxia_pavilion_post`, `scifi_conduit_pylon`, `weathered_ruin_stump`) so every realm expresses authentic load-bearing engineering and lore function. |

---

## 2. Benchmark Craft Lessons (Classic & Modern Masters)

1. **Diablo II: Resurrected / Reign of the Warlock (Atmosphere, Weight & Grounding):**
   - Architecture looks carved, weathered, and heavy — stepped plinths, chamfered stone curbs, masonry joints, and real cast contact shadows anchoring every character and prop to stone.
   - Fire, frost, and lightning read instantaneously against lower-contrast desaturated stone rest areas (`0.12–0.34` luma) because projectiles carry incandescent hot cores (`#fffef2`) stepping cleanly through mid-tone chroma into dark ambient embers.
2. **Path of Exile 2 (Combat Clarity, Directional Weight & Material Contrast):**
   - Every attack executes a readable **Anticipation → Load → Telegraph → Release → Travel → Impact → Residue → Recovery** curve.
   - Ground telegraphs project strictly onto the isometric floor plane (`FLOOR_SQUASH = sin(38°)`) while descending meteors/strikes travel along vertical world elevation (`wz`) with growing dark ground-contact shadows right at the impact center.
3. **Stardew Valley (Cozy Living-World Warmth & Readable Color Harmony):**
   - Foliage, planter beds, timber, glazed ceramic, and warm hearth light harmonize without muddy grey-brown desaturation or harsh neon cyan/magenta clash.
   - Every prop in a town or courtyard feels intentionally placed by the people who lived there (planter curbs, lanterns on sturdy brackets, worn stone steps).
4. **Secret of Mana & Chrono Trigger (Layered Depth, Palette Craft & Iconic Silhouette):**
   - Even at low pixel/glyph budgets, characters and spells read from across the room through **3-hook silhouettes**, colored shadows (indigo/slate-teal shadows instead of pure `#000000` crush), and shimmering multi-stage elemental sprite particles.
5. **Final Fantasy I & II Pixel Remasters (Architectural Rhythm & Tile Integrity):**
   - Columns, arches, carpets/runners, steps, and wall bays obey crisp modular rhythm and architectural framing (curbed borders framing inlaid runners, repeated bays receding cleanly into perspective depth, clear separation between walkable floor and vertical masonry).

---

## 3. Permanent Pre-Mortem Checklist (Mandatory Before Any Visual Sign-Off)

Before shipping or marking any visual task complete, verify EVERY item in a live rendered browser capture:

1. **Gravity & Load-Path Audit:** Is ANY chain, plank, rock, moss patch, banner, or beam floating in mid-air or sitting ungrounded? If yes → **FAIL & FIX**.
2. **Function & World-Lore Audit:** Does every pillar, brazier, curb, planter, and pylon serve a real structural or narrative purpose matching the biome's civilization? If no → **FAIL & FIX**.
3. **Scale & Proportion Audit:** Is Happi properly scaled relative to stairs, braziers, doorframes, and pillars? Are boots grounded with a dark contact shadow (zero pale floor disc)? If no → **FAIL & FIX**.
4. **Lina/Frost 90% Pure ASCII Projectile Audit:** Are ALL fireballs, meteors, blizzards, ice cages, and elemental shots 100% dense multi-tone luminous ASCII with zero flat `ctx.arc()` colored balls or thick MS-Paint sticks? If no → **FAIL & FIX**.
5. **Cinematics & Sprite Identity Audit:** Do opening story shots render canonical Happi ASCII sprites cleanly without mistakenly spawning `'lina'` or blocky 3D plastic actors? If no → **FAIL & FIX**.
6. **Runtime & Projection Integrity:** `38°` projection unity (`9/9 PASS`), `1,152,000` ASCII cells/frame, zero hot-loop GC allocations, zero `ctx.filter`/`ctx.shadowBlur`, and zero browser console errors.
