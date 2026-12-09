---
name: kizuna-boss-sprite-pipeline
description: >
  End-to-end production pipeline for KIZUNA bosses, ASCII/pixel sprites,
  articulated 16-frame attack cycles, weight-driven windups, causal socket energy
  accumulation, multi-stage projectiles, OHK transformations, creator cold-review
  sandbox integration, and game UI scale standards. Benchmarks Frost Warden
  (Boss #0) and Lina Reverse V5 (Boss #1) for all subsequent bosses (Moonhowl,
  Hollow Warden, etc.).
---

# KIZUNA Boss, Sprite, Projectile & UI Production Pipeline (V2)

This skill codifies the perfected **Frost Warden + Lina Reverse Benchmark V2** workflow so every remaining KIZUNA boss, sprite sheet, projectile family, attack AoE, and combat UI element is built, cold-tested, and approved with identical rigor and zero rework.

---

## 1. Non-Negotiable Guardrails

1. **Never Touch Live Game Early**: Do NOT modify `/KIZUNA_Complete_Edition.html` (protected SHA-256 `88a9c5ef86016f180b398f81421d39eb80fa1170cdea1c78709dd445c5d37d7d`) until a boss's body AND all 7 attacks have passed creator cold review and entered the final integration stage.
2. **One Boss Active at a Time**: Complete and freeze the active boss in `KIZUNA_CREATOR_SANDBOX.html` before moving to the next boss in `pipeline/roster_body_production_queue.json`.
3. **Zero Baked Ghost SFX**: Every boss body frame (`ascii.body`) must contain **pure physical anatomy, garments/armor, and weapon/natural appendages only** (`energy` occupied cells = `0`). Never bake glowing blobs, projectiles, or floor rings into the physical body grid.
4. **No Fake Fallbacks**: Never present a placeholder, static composite shift, upright humanoid proxy for a non-biped, or unarticulated sprite as a cold-review pass. Every attack must run real joint/layer articulation and export real runtime JSON + PNG proof sheets.

---

## 2. Authoritative Scale, Body Plan & Visual Centerline Contract

### 2.1 Real-Game Scale Authority (`KIZUNA_Complete_Edition.html`)
- **Player Sprite (`player_sev`)**: `64px` vertical height.
- **Boss Sprite**: `88px` vertical height (`player / boss = 64 / 88 = 0.7273`).
- In `KIZUNA_CREATOR_SANDBOX.html`, derive every gameplay proportion dynamically from the rendered boss height:
  - `bossVisibleH = Math.round(drawH * (visibleRows / gridRows))`
  - `playerSpriteRefH = Math.round(bossVisibleH * (64 / 88))`
  - **Barriers / Walls** (e.g., Frost A04): `>= 1.15 * playerSpriteRefH`, depth-sorted (`REAR` behind player, `FRONT` in front of player) with a dashed `PLAYER (64/88)` reference box.
  - **Sky / Overhead Canopies & Summon Portals** (e.g., Frost A05 Blizzard clouds, Lina A04 Meteor portal, Moonhowl A06 Starfall): `1.5 * bossVisibleH` to `2.0 * bossVisibleH` above ground plane (`bossVisibleH * 2.0`), with camera auto-framing (`scaleMul` & `bossAnchorY` adjustment) so overhead portals never clip top screen bounds.
  - **Ground Eruptions / Spires / Geysers** (e.g., Frost A06 Ice Spikes, Lina A03 Magma Geysers): `1.0 * bossVisibleH` full vertical height; long-range linear/volcanic arrays use camera zoom-out + shifted `bossAnchorX` so every node fits unclipped.

### 2.2 Body-Plan & Character-Theme Authority Lock
- **Strict Silhouette Fidelity**: Match each boss's canonical body plan (`biped_floating`, `biped_grounded_split_dress`, `quadruped_wolf_beast`, `colossal_stone_behemoth`, etc.) directly against concept art (`moonhowl.authority.json`, `roster_body_production_queue.json`).
  - Quadruped beasts (Moonhowl) MUST remain strictly horizontal 4-legged, 4-pawed quadrupeds across all 8 directions and all 7 attack cycles — **zero upright werewolf/biped fallback**.
- **Character Anatomy -> Combat Instrument Ownership**:
  - Attacks must originate from the character's actual signature weapons/organs (e.g., Frost's crystal staff; Lina's right-hand greatsword vs left-hand pyro palm; Moonhowl's **twin-crescent shoulder crest**, **open fanged lunar maw**, and **crimson-charged right forepaw**).

### 2.3 True Visual Spine Centerline Rule (Learned from Frost A07 & Lina A07)
- Asymmetric weapons, tails, muzzles, and capes pull the bounding box away from `cols / 2`.
- **Always compute and export `visual_centerline`** in the boss's runtime JSON:
  ```json
  "visual_centerline": {
    "spine_col": 65,
    "core_row": 31,
    "feet_row": 69,
    "cols": 128,
    "rows": 74,
    "norm_x": 0.507813,
    "norm_core_y": 0.418919,
    "norm_feet_y": 0.932432
  }
  ```
- In `KIZUNA_CREATOR_SANDBOX.html`, align `drawX = Math.round(bossAnchorX - drawW * spineNormX)` so `bodyCenterX === bossAnchorX === groundOriginX`. Ground lights/shadows, radial novas, floor telegraphs, fracture cores, and OHK radial shatters MUST originate from `(bodyCenterX, bodyCoreY)` with **0.0px offset**.

---

## 3. Standard 5-Stage Boss Production Pipeline (V2)

### Stage A — Disassembly / Volumetric 3D Construction, Neutral Body & 8-Direction Turnaround
1. Establish the boss's authoritative physical body (`models/export/<boss>_neutral_body_runtime.json`):
   - **Volumetric 3D-Shaded ASCII (Preferred for New / Redesigned Bosses)**: Build a composite hierarchical 3D Three.js rig (`models/source/<boss>/`), export `.glb` interchange, render via orthographic multi-pass rasterizer into `128×74` volumetric ASCII with directional normal bevels (`/ \ | - = # @`), zero black-pit interiors, and clear material contrast in both GLOW ON and GLOW OFF modes.
   - Separate physical anatomy, armor/garments, primary weapon/emblem, and rear/attached/front energy layers.
   - Export **8 compass directions** (`FRONT`, `SOUTHEAST`, `LEFT_SIDE`, `NORTHEAST`, `REAR`, `NORTHWEST`, `RIGHT_SIDE`, `SOUTHWEST`) plus inspection layers (Physical Body Only, Weapon/Paw Chain, Energy Only, Full Composite).
   - Record all real-time anatomical release sockets (`SWORD_TIP` / `STAFF_TIP`, `LEFT_HAND_ORB` / `CRIMSON_PAW`, `MAW_MOUTH`, `CRESCENT_CREST`, `CHEST_CORE`, `GROUND_ANCHOR`) and `visual_centerline`.

### Stage B — Weight-Driven 16-Frame Attack Cycles (`attack_body_cycles.A01..A07`)
1. Extract the boss's 7 canonical attacks from `BOSS_7_ATTACK_CATALOG` in `KIZUNA_Complete_Edition.html` (read-only).
2. Build `models/export/<boss>_attack_calibration_runtime.json` with `attack_body_cycles.A01..A07`, each containing **16 articulated frames (`F00..F15`)**:
   - `F00–F01`: **Intent & Grounded Brace** — drop pelvis/crouch, shift weight onto rear paws/legs, coil weapon/limb opposite the strike vector.
   - `F02–F05`: **Two-Stage Anticipation & Escalating Load** — wind back into peak extension/reach/heave (e.g., overhead cleave wind-back, sky-caller arm lift, deep wolf hind-leg haunch crouch); follow-through elements (hair, cape, mane, bushy tail) lag 1–2 frames for authentic inertia.
   - `F06–F07`: **Explosive Drive, Snap & Release** — violent follow-through arc (downward overhead cleave, sharp downward meteor pull, forward cross-arena pounce lunge, crimson claw rake) with **0.00px spatial continuity jump** at the active release socket.
   - `F08–F11`: **Active Projectile / AoE / Multi-Stage Impact** — maintain physical recoil / sustained howl / pounce slide.
   - `F12–F13`: **Follow-Through / Shatter / Residue** — heavy recovery drag / lunar rebirth / tremor.
   - `F14–F15`: **Grounded Stance Recovery** — settle cleanly back into idle weight balance.
3. **Mandatory Kinetic & Differentiation Gates**:
   - All 7 attacks MUST have **7 unique silhouettes at F05 and F07** (`0` pairwise duplicates).
   - Primary casting/striking socket MUST travel `>= 12px` across each cycle (typically `150–500px` in reference space for big heavy strikes) and stay **100% unclipped** inside the `128×74` grid (`0 <= col < cols`, `0 <= row < rows`).
   - Slashes and swipes follow **true physical swing arcs** (overhead cleave down, horizontal claw rake) with curving motion/elemental ribbons — never stiff pokes or disconnected noodle lines.
   - `0` baked ghost SFX cells inside `ascii.body`.

### Stage C — Causal Energy Accumulation, Theme-Matched Projectiles & Combat Clarity
Every projectile or active hazard family exports structured runtime data (`models/export/<boss>_projectiles_runtime.json`) obeying these strict V2 visual & physical laws:
- **5 Lifecycle Phases**: `FORMATION (at socket)` -> `TRAVEL (+ separate non-colliding wake)` -> `CONTACT` -> `IMPACT` -> `RESIDUE`.
- **Visual === Collision Parity**: `visual_outer_radius_px === collision_outer_radius_px` (`0px` delta).
- **Theme-Matched Accumulation & Causal Socket Morphing (Learned from Lina V1–V5)**:
  - **Idle vs Pre-Cast Contrast**: Keep idle ambient particles subtle (~50% density so the boss sprite stays crisp) and **ramp density + speed + color temperature during windup (`F02–F06`)**:
    - Fire: dark red ember (`#7f1d1d`) -> red-orange (`#ea580c`) -> yellow-white flame (`#fde047`).
    - Frost: pale ice shimmer -> deep cryo blue -> blinding diamond cyan.
    - Lunar/Astral + Blood Claw (Moonhowl): deep twilight indigo/slate -> luminous moonlight silver-cyan (`#bae6fd` / `#e0f2fe`) -> incandescent moon-white (`#ffffff`); crimson claw attacks ramp dark arterial crimson (`#7f1d1d`) -> glowing blood-scarlet (`#ef4444`) -> seared white-rose core (`#fecdd3`).
  - **Physical Charge Geometry on Socket**: Never use giant flat circles on hands/paws or raw straight canvas bars over weapons. Shape the charge to fit the lore (candle/teardrop flame on palm, **4-stage heated weapon edge + ribbon trail**, swirling lunar crescent vortex at wolf muzzle, pulsing crimson claw-sheath over forepaw).
  - **Causal Continuity (`No Teleporting Spells`)**: Fire, energy beams, moons, and claw waves MUST **emanate directly from the charging socket**, travel along a visible **connected conduit/stream** (e.g., arched hand-to-sky portal vortex, grounded crescent launch arc), and **physically morph from the charge mass into the projectile**.
- **Organic, Irregular Hazards & Continuous Trails**:
  - **No Geometric Cones or Closed Cylinder Lids**: Volcanic magma, infernos, starfalls, and shock plumes must use **irregular asymmetric multi-tongue flames, splintered rock/ice debris, and open flickering bonfire tops**.
  - **Edge-Touching Arrays & Continuous Floor Hazards**: Multi-node ground lines/rings (e.g., Lina A02 fireball ring, A03 10 tangent magma craters) place nodes **edge-to-edge (tangent)** or link back to the boss source with **continuous touching floor trails** (burn/frost/moon-scorch lasting `3.0s–5.0s` that visibly react when touching `@ PLAYER`).
  - **Dynamic Exits & Auto-Framed High Portals**: Enclosures rotate/shift entry/exit angles every cast; high sky portals (`1.5x–2.0x bossVisibleH`) and ultra-long lines auto-frame camera scale/anchor cleanly so zero art clips off-canvas.
- **Self-Lit Floor Illumination Rule**:
  - Luminous elemental bosses (Fire, Astral Moon, Holy) emit a **bright-inside, outward-fading radial floor glow** directly beneath `groundOriginX` rather than a dead dark/black oval shadow.
- **Sculpted 3D-Shaded ASCII Craft & Anti-Pixel-Smudge Law (`GLOW ON` + `GLOW OFF`)**:
  - Build projectile sprites using directional bevel glyphs (`/ \ - = | > ^ # @`), dark structural shadow facets, metallic/bone collars, glowing runes/emblems (e.g., Chinese `火`, twin crescent moons, crimson claw fangs), and detached trailing particles so both GLOW ON and GLOW OFF look razor-sharp.
  - **Crisp Readable ASCII When Enlarged (Learned from Lina A04 Meteors)**: NEVER shrink a dense `40+` col grid into small `cellW < 3.5px` / `cellH < 5px` cells where `fontPx` overlaps adjacent characters into a solid pixel block! When scaling up meteors, boulders, moons, or boss projectiles (`>= 75px` onscreen), use a compact, bold ASCII grid (`20–32 cols`, `10–16 rows`) with intentional open space (`' '`) between flame wisps and draw at `cellW >= 4.2px`, `cellH >= 6.5px` (with restrained `shadowBlur <= 6`) so every single `#`, `@`, `*`, `/`, `\`, `~`, `=` glyph reads unmistakably as **pure ASCII art**, never pixel mush.
- **Signature OHK (`A07`)**:
  - Features a monumental physical/aura transformation centered on `visual_centerline` (Frost 3-peak Iceberg `+2301c`, Lina Crested Phoenix `+2054c`, Moonhowl Blood-Moon Lupus Eclipse + Twin Scythes), a 12-way fracture + wide radial shatter (`>= 420px`), and a memorable aftermath (e.g., Phoenix Rebirth wings / Blood-Moon afterimage).

### Stage D — Creator Sandbox Wiring (`KIZUNA_CREATOR_SANDBOX.html`)
Wire the boss directly into the unified 16-layer stack in `KIZUNA_CREATOR_SANDBOX.html`:
- **Layer 1**: Arena background & floor plane (element-themed grid tint).
- **Layer 2**: Floor telegraph (`draw<Boss>FloorTelegraphLayer`) + persistent elemental floor hazards (`3.0s–5.0s` touching burn / lunar scorch / frost rime).
- **Layer 3**: Ground shadow or inner-bright floor light centered on `groundOriginX`.
- **Layer 4–5**: Rear circling aura / rebirth wings / depth-sorted rear obstacles (`REAR` pass behind `@ PLAYER`).
- **Layer 6–7**: Articulated physical body & appendages (`attack_body_cycles[atkId][fi]`).
- **Layer 8**: Attached socket pure-ASCII energy accumulation (`draw<Boss>AttachedFormationLayer`) + front circling motes & thermal/lunar sparks.
- **Layer 15**: `@ PLAYER` reference marker (+ real-game `64/88` height box where relevant, plus real hit/burn feedback).
- **Layer 9–14**: Active sculpted projectiles, wakes, conduits, storms, craters, `FRONT` depth-sorted obstacles, impacts, and residue (`draw<Boss>ActiveProjectilesAndEffects`).
- **Layer 16**: Optional Bounds / Coverage / Socket debug overlays.
- Bump query-string cache-busters (`?v=...`) whenever runtime JSONs change, add boss-specific `ATTACK_META` labels, and include any custom projectile preview gallery cleanly inside the boss's inspection views.

### Stage E — Automated Verification, Proof Sheets & Visual Inspection
1. Write a dedicated verification & PNG proof generator script (`scripts/test_<boss>_7_attacks_cold_review.mjs`):
   - Verifies `KIZUNA_Complete_Edition.html` SHA-256 untouched.
   - Verifies `visual_centerline`, 7 unique F05/F07 silhouettes, `>= 12px` socket travel, zero off-canvas socket clipping, `0` ghost SFX, projectile `glowFinal` + `glowOff`, and sandbox wiring.
   - Renders high-resolution contact sheet PNGs to `public/assets/proofs/`:
     - `<BOSS>_NEUTRAL_8DIR_AND_LAYERS_PROOF.png`
     - `<BOSS>_7_ATTACKS_COLD_REVIEW_PROOF.png`
     - `<BOSS>_PROJECTILES_AND_OHK_PROOF.png`
2. **Mandatory Visual Inspection**: Inspect every generated proof PNG with `view_file` before presenting to the creator.
3. **Final Build Check**: Validate all inline `<script>` blocks in `KIZUNA_CREATOR_SANDBOX.html` via `vm.Script`, run Frost & Lina regression tests to guarantee zero cross-boss breakage, and co-execute `compile_applet` + `lint_applet`.

---

## 4. Dual Gold-Standard Benchmark Reference (Frost Warden + Lina Reverse V5)

| Slot / Pillar | Frost Warden (Boss #0) | Lina Reverse V5 (Boss #1) |
|---------------|------------------------|---------------------------|
| **Neutral Body & Rig** | Bare-Shoulders V2 (`108×60`), `spine_col=42`, 8 dirs, 7 inspection layers, crystal staff + ice cape | Disassembled `128×74` (`2212c` physical, `0` ghost fire), `spine_col=65`, 26 joints, 8 dirs, 5 layers |
| **Ambient & Lighting** | Cool cryo floor aura + grounded shadow | Inner-bright radial floor glow (`0` dark shadow), circling flame ribbons, 50%-reduced idle sparks ramping dark-red -> orange -> yellow on cast |
| **A01 (Signature Bolt/Wave)** | Multi-stage crystal compression -> `0.25D` (`8×18`) lance + `4×32` wake | 4-stage heated greatsword overhead coil -> downward slash + fire trail -> `48×24` Solar Greatwave |
| **A02 (Orb / Nova)** | `32×32` carrier orb -> 3 cracks -> 8 blue shards (`360px` AoE) | Candle palm + chest core -> edge-touching circle of fireballs (`500px`) + continuous floor fire |
| **A03 (Floor / Line Hazard)** | `2x` floor radial frost nova (`480px`, `visual === collision`) | Overhead blade slam -> 10 tangent craters (`+50%` range) erupting irregular volcanic magma + rock chunks (`5.0s` burn) |
| **A04 (Portal / Containment)** | `3-Gap` depth-sorted barrier (`1.15x` player), dynamic rotating exit gaps | Two-stage Sky-Caller reach & downpull + conduit into `2.0x` overhead portal -> 9 staggered meteors |
| **A05 (Sky / Ground Seal)** | Diablo 2 Blizzard canopy (`1.5x` boss H), whipping snow curtain, 14 icicles | Left-hand fireball ignites Chinese `火` seal -> open multi-flame gasoline fire-pit plumes (`100%` AoE, `0` cylinder cap) |
| **A06 (Long Barrage / Spires)** | 5 faceted glacial obelisks erupting to `1.0x` boss vertical height | Palm flame morphs into 5 solid-shaft Sunlances (`48×10`, `1020px` range) + continuous floor scorch |
| **A07 (OHK Transformation)** | Sculpted 3-peak Iceberg (`+2301c`) -> 12-way fracture -> col 42 wide shatter (`440px`) | Sculpted Crested Spread-Wing Phoenix (`+2054c`) -> 12-way fracture -> col 65 shatter + Phoenix Rebirth wings |

---

## 5. Game UI & Creator Review HUD Standards

- Keep combat canvas uncluttered: never print verbose debug text over the boss or projectiles during normal playback; reserve telemetry for the side Inspector panel.
- Every reviewable boss MUST support:
  - **Body-Only Toggle** (`BODY_ONLY` vs `COMPOSITE_16_LAYER`) for blind silhouette & motion verification.
  - **Glow ON / OFF Toggle** to prove structural glyph readability without bloom.
  - **Frame Scrubber (`F00–F15`) + Play/Pause + Speed + Direction Selector (`S..SW`)**.
  - **Auto-Face Player Toggle (`AUTO-FACE: ON`) + Movable `@ PLAYER`** (`WASD` / `IJKL` / Click+Drag).
  - **Boss Switcher** updating the 7 attack buttons, sockets, centerline, and telemetry live with zero page reload.

---

## 6. Moonhowl V5 Learnings & Multi-Boss Theme/Spreadsheet Pipeline Extensions

Every boss from Moonhowl (`Boss #3`) onward (Isoka, Ronin, Captain Brinebeard, Conductor, Queen Vespa, etc.) MUST enforce these six additional standards:

1. **Theme + Spreadsheet Mechanic Audit First**:
   - Before writing a single sprite or projectile, audit `public/assets/aistudio/spreadsheet-6-attacks_0e006b97.csv` and `BOSS_7_ATTACK_CATALOG` in `KIZUNA_Complete_Edition.html` (read-only).
   - Every attack `A01..A07` MUST have its silhouette windup, projectile shape, timing, and floor telegraph built from what the attack **actually does on the Excel sheet** (e.g., Isoka's 90° Bungee-Gum turn + rubber snare wall + hair-down red-eye OHK; Ronin's staggered 0.5s non-overlapping triple slash + shuriken cone + caltrop slow circles + Yumi longbow OHK; Brinebeard's anchor reel-in + 3-turn expanding whirlwind + 3s crosshair pirate-ship cannon barrage + slow abyssal orb; Conductor's `4/4` 1s sine melody + 8 zigzag half-notes + Guqin 16-beat barrage + Timpani unstable slow/DoT drums + spinning baton chuck; Vespa's slinky helix bees + flanking turret bees + worker volley + triple dash + crimson royal stinger).
2. **True 2.5D 8-Direction Native Packages + Movable `@ PLAYER` Auto-Face**:
   - Never rely on runtime `ctx.scale(-1, 1)` horizontal mirror shortcuts. Export native `models/export/<boss>_attack_dir_{S,SE,E,NE,N,NW,W,SW}.json` containing 16 articulated frames per attack for all 8 compass sectors, snapped automatically toward movable `@ PLAYER`.
3. **Physical vs Energy vs Acoustic Differentiation**:
   - **Energy / Acoustic**: Inward vortex/resonance accumulation on casting socket (`MAW_MOUTH`, palm, baton, crown), parallel ground trails, parabolic acoustic pressure waves `)))` + oscillating sine-wave harmonics `~`.
   - **Physical**: Deep crouched/coiled muscular windup, skid scratches, parabolic lunge displacement, multi-prong claw/blade arcs shooting forward past impact target (`Stage 1 -> Stage 2 -> Stage 3`).
4. **Mounted Back/Prop Detachment & Zero Double-Draw**:
   - Back-mounted discs/weapons (Moonhowl's Cyclone Razor Circles, Isoka's deck card, Brinebeard's sea anchor, Vespa's barbed stinger, Conductor's baton) MUST visibly leave/swap on the boss body during `RELEASE/ACTIVE` frames so the flying weapon and resting weapon never double-draw.
5. **Enraged/Bloodlusted OHK Transforms Without Clunky Domes**:
   - Avoid opaque geometric spheres/domes covering the boss during OHK (`A07`). Apply a tight, silhouette-hugging fury/aura transformation (e.g., Moonhowl's crimson bloodlust recolor + jagged fury sparks; Isoka's hair-down + red eyes + black-flame crimson ace; Ronin's Yumi longbow draw; Vespa's glowing red royal stinger).
6. **UI-Matched Stylized ASCII OHK Telegraphs (`drawKizunaOhkTelegraphCorridor`)**:
   - Never render plain flat canvas rectangles for lethal OHK warnings. All OHK telegraphs MUST match the sandbox HUD aesthetic using chamfered ASCII corner brackets (`+==` / `==+`), layered danger-corridor scanlines, animated chevron flow (`>>>`), glowing inner fair-hitbox rails vs outer warning box, segmented countdown lock bars (`[|||||...] -> [!! LOCKED !!]`), and perpendicular `^ DASH SAFE ^` / `v DASH SAFE v` flank indicators.
7. **Multi-Second Buff & Cooldown Contracts**:
   - Sustained self-buffs/auras (e.g. Moonhowl `A05` Chakra Wisp Aura: `10.0s` active aura ring / `10.0s` CD) must drive explicit multi-second frame timing clocks and continuous orbiting/floor visuals across their full duration.
8. **Weight, Causal Energy Transfer & Socket Accumulation Matrix (`energy_accumulation_matrix`)**:
   - Every boss added to the pipeline MUST export an explicit `energy_accumulation_matrix` in both `models/export/<boss>_neutral_body_v1_runtime.json` and `pipeline/<boss>_7_attacks_contracts.json`.
   - For the boss overall (`energy_theme`, `weight_class`, `primary_sockets`, `accumulation_signature`, `transfer_law`) and for every single attack `A01..A07`, you MUST document and render the 3-stage causal chain:
     1. **Stage 1 — Weight Shift & Socket Accumulation (`F01–F05`)**: How the boss's physical body weight coils/anchors (`crouchSq`, `pelvisDx/Dy`, `torsoRot`) while energy or physical tension visibly gathers at the casting socket (`HAND_R`, `HAND_L`, `WEAPON_R`, `CROWN_CENTER`, `MAW_MOUTH`, `STINGER_TIP`) via in-frame ASCII socket stamps (`overlayFrameFn`) and Layer 9 `drawBatch1AttachedFormation`.
     2. **Stage 2 — Causal Energy Transfer at Release (`F06–F07`)**: How that exact accumulated energy/momentum transfers out of the socket into the weapon swing, tether, or launched projectile (e.g., Isoka's pink Bungee Gum elastic snap launching razor suit cards; Brinebeard's heavy iron chain link `O=O=O` transferring brawler torque into his sea anchor or condensing seawater vortex into 6 iron harpoons).
     3. **Stage 3 — Matched Floor Telegraph & Parallel 2.5D Ground Trail (`F06–F13`)**: Every floor telegraph and ground wake MUST match the exact physical weight or elemental energy gathered in Stage 1, and every airborne projectile MUST travel parallel to its ground trail (`sx + ux * d, sy + uy * d` over `groundOriginX + ux * d, groundOriginY + uy * d`).
9. **Concept-Art Authority & Interior Solidity (`solidifyConceptArtGrid`)**:
   - Before building any boss package, verify the source JSON against `public/assets/aistudio/Roster_reference_sheet_c13de4ce.png` (e.g., Captain Brinebeard MUST use `public/assets/aistudio/brinebeard_528d23d6.json` — the bare-chested Whitebeard-style Admiral Pirate Brawler with dark bandana, giant white crescent mustache, open white-and-gold Admiral cape-coat, and slung sea anchor).
   - Never leave dark interior clothing/body cavities hollow from threshold cutouts (`Lina Reverse` silhouette issue) and never use cute chibi proportions for mature sinister characters (`Isoka` tall `1:5.5` dark phantom-magician standard). Backfill interior dark pockets and lift sub-visible interior shading so every boss reads as a solid, dimensional 2.5D sculpture across all 8 directions.
10. **AAA True 3D XYZ Skeletal Rigs, Anatomical Joint Laws & Ground-Plane Directional Parity (`kizuna_3d_skeletal_engine.mjs`)**:
    - **NEVER extrude a single 2D front-view image to simulate 90° side views (`E`/`W`)**: a 2D front-image voxel extrusion collapses into a flat vertical cardboard slab at `yaw = ±90°`. Every boss MUST be constructed as a **true volumetric Three.js `THREE.Group` skeletal rig** (`scripts/lib/kizuna_3d_skeletal_engine.mjs`) in **Canonical Right-Handed XYZ Model Space** (`+Y Up`, `+Z Forward/Aim`, `+X Character Left`, `-X Character Right`) with sculpted 3D head/nose profile, real torso depth, staggered legs, forward-extended weapons, and backward-sweeping hair/capes/wings, rotated via `rootGroup.rotation.y = yaw` across all 8 directions (`S=0°, SE=+45°, E=+90°, NE=+135°, N=180°, NW=-135°, W=-90°, SW=-45°`).
    - **Anatomical Right-Handed Joint Signs (`applyAnatomicalPose`)**:
      - Downward-hanging limbs along `-Y` (`upper_arm`, `forearm`, `thigh`, `calf`): `rotation.x < 0` swings FORWARD (`+Z`), `rotation.x > 0` pulls BACKWARD (`-Z`). Elbows MUST only flex forward (`forearm.rotation.x <= 0`); knees MUST only flex backward (`calf.rotation.x >= 0`).
      - Upward spine/chest/head along `+Y`: `rotation.x > 0` leans FORWARD (`+Z`); `rotation.y > 0` drives Right shoulder (`-X`) forward (`+Z`), while `rotation.y < 0` drives Left shoulder (`+X`) forward (`+Z`). Keep attack torso coil yaw bounded (`~22°–35°`) with counter-rotating head gaze so the boss never spins off-axis in `E`/`W` views.
    - **Ground-Plane Aim & Upright West-Facing Projectiles**:
      - Anchor `basePlayerY` and `autoFacePlayer` relative to the boss's **ground feet plane (`groundOriginY = baseBossY + drawH * (feetNormY - 0.55)`)**, NEVER the chest midpoint `baseBossY`, so `E`/`W` horizontal attacks launch cleanly parallel along the arena floor (`dy === 0`) instead of shooting diagonally upward.
      - When rotating asymmetric ASCII projectile sprites via `ctx.rotate(angleRad)`, always apply `if (Math.cos(angleRad) < 0) ctx.scale(1, -1)` so West-facing (`W`, `NW`, `SW`) waves, lances, anchors, arrows, and cards stay 100% upright.

---

## 7. V3 Pipeline Audit & Mandatory Laws (Frost + Moonhowl + Lina Reverse Learnings)

A full retrospective audit of our three calibration milestones — **Frost Warden** (floating crystalline mage), **Moonhowl** (3D quadruped wolf beast), and **Lina Reverse / PYRE** (grounded 3D sword-and-flame heroine) — revealed why early ASCII rigs either lost concept fidelity, collapsed on side turns, looked chibi/stocky, or clipped during heavy swings. The following **4 Mandatory V3 Laws** are permanently enforced for every boss from this point forward (full audit report in `/reports/KIZUNA_ASCII_PIPELINE_AUDIT_V3.md`):

### 7.1 Mandatory Concept Art + Word-Cue Sculpting Contract (Never Render Blind)
Before sculpting 3D geometry or invoking the ASCII rasterizer, EVERY boss MUST pair its **approved concept art** (`Roster_reference_sheet_c13de4ce.png` / authority JSON) with an explicit **Word-Cue Sculpt Contract** embedded at the top of the rig file:
1. **Explicit Head-to-Height Proportion Lock (Anti-Chibi Gate)**:
   - Mature / Elegant Heroines & Warriors (Lina/PYRE, Ronin, Conductor, Isoka): **`6.8–7.5` heads tall** — petite sculpted head, slender wasp waist, long graceful legs (`52–56%` of total height), vertically draped narrow garments, never squat `4.5`-head chibi domes or wide bell cones.
   - Heavy / Broad Heroic Brawlers (Brinebeard, Dreadnought, Gargantua): **`5.8–6.5` heads tall** with intentional broad upper-chest V-taper and grounded wide stance.
   - Quadrupeds & Flyers (Moonhowl, Queen Vespa): true anatomical spine-length-to-height ratio (horizontal 4-paw stance or winged insectoid thorax/abdomen) — zero humanoid proxy compression.
   - Stylized Chibi (`3.5–4.5` heads): permitted **ONLY** when the concept art itself is intentionally chibi (e.g., King Wobble, Honeybear, Pip/Pop).
2. **Material & Word-Cue Descriptor Lock**:
   - Explicitly map descriptive cues from concept art (e.g., *"slender crimson-gold filigree corset, flowing flame-red hair cascading past hips, high front V-slit revealing slender thighs and bronze-gold heeled boots, diagonal razor-tapered solar greatsword"*) onto dedicated `LINA_MATS` / `<BOSS>_MATS` palette ramps (`baseHex`, `shadowHex`, `hiHex`, `accentHex`, `bank`, `detailPattern`) so the ASCII renderer generates rich readable glyph texture rather than flat single-tone shapes.

### 7.2 Mandatory Critical Concept Feature Lock (Detail-Preservation Gate)
Before rendering, list the **6–10 non-negotiable iconic details** of the concept art (e.g., Lina's glowing golden eyes & delicate chin, unbroken hourglass bodice/corset, 6 separate flowing hair segments, open front coat slit + visible thighs + golden knee guards, winged solar crossguard & bright blade core; Moonhowl's twin-crescent shoulder crest, open fanged maw, 4 grounded paws + crimson right forepaw; Frost's crystal crown, bare shoulders, faceted staff).
- **Own Manipulable Object Rule**: Every iconic detail MUST be built as its own named 3D `partId` mesh (`makePartMesh`) on the proper anatomical bone so animations can articulate it independently.
- **Minimum ASCII Survival Width Rule**: Every signature detail MUST maintain `>= 2–3` ASCII cells of visual presence and explicit luminance/hue contrast against adjacent armor/garments so the `128×74` quantizer NEVER swallows eyes, crossguards, facial profiles, waistlines, or limbs.

### 7.3 Mandatory 3D-in-2.5D Player-Screen Perception & 8-Direction Law
Because KIZUNA renders 3D characters onto a **2.5D orthographic Canvas2D arena (`~13°–18°` elevation)** viewed from the player's monitor:
1. **Monitor-Space Depth Honesty**: The viewer reads **X/Z as the flat battle floor** and **screen Y as vertical stature + gentle foreshortening**. Every character MUST carry genuine Z-axis sculptural depth (projecting nose/chin/brow, elliptical limbs/torso, staggered legs, rearward-sweeping hair/coats, angled weapons) so `E`/`W` (`±90°`) and diagonal views hold unmistakable 3D form from the player's viewpoint.
2. **Strict Anatomical Handedness (`+X = Left, -X = Right, +Z = Forward, +Y = Up`)**: Left-hand spellcraft and right-hand weapon swings MUST rotate naturally through 3D space around `rootGroup.rotation.y = yaw` across all 8 directions—never horizontally flipped—and every swing path MUST be monotonic in screen-projected player space (e.g., overhead-to-ground cleave sweeps cleanly from zenith down to the floor with zero backward zig-zag).
3. **Proportional Expanded Action Boxes (`0` Clipped Frames, `0` Character Shrinking)**:
   - Keep Neutral 8-dir turnaround & inspection sheets at `128×74`.
   - Render articulated attack cycles onto an **expanded action grid** (`cols × rows`, e.g., `236×152` for Lina, `224×110` for Moonhowl) while scaling the orthographic camera `halfHeight` by the **exact same ratio (`ATK_ROWS / 74`)** and pinning feet to `expectedGroundOffsetY` in `KIZUNA_CREATOR_SANDBOX.html`.
   - Result: **100% identical on-screen boss stature and glyph sharpness**, **`0` clipped attack frames**, **`0` clipped sockets**, and **zero square-corner clamping bends** on curved sword/claw energy trails!

### 7.4 Mandatory Visual Side-by-Side Proof Before Sign-Off
Never sign off on numbers alone. After every rig sculpt or renderer change, visually inspect BOTH the **8-Direction Neutral Turnaround Proof** (checking stature, elegance, face/silhouette fidelity, and side-view 3D depth directly against `Roster_reference_sheet_c13de4ce.png`) AND the **Attack Motion / Zero-Clipping Proof** before presenting to the creator.




