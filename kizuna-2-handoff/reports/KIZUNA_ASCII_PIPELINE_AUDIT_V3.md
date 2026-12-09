# KIZUNA 3D-to-2.5D Micro-Glyph ASCII Pipeline Audit (V3)
**Scope:** End-to-end retrospective audit of **Frost Warden**, **Moonhowl**, and **Lina Reverse (PYRE)** — documenting what worked, what failed, why it happened, and the mandatory rules governing every boss going forward.

---

## 1. Comparative Milestone Audit (Frost vs. Moonhowl vs. Lina Reverse)

| Milestone Boss | Pipeline Generation | What Worked Best | What Broke & Root Cause | Permanent Fix Locked Into V3 |
|---|---|---|---|---|
| **Frost Warden** (Boss #0) | Multipass 3D Rig -> `108×60` / `128×74` Volumetric ASCII | Crisp directional bevel glyphs (`/ \ | - = # @`), unmistakable floating crystal mage silhouette, clean spine centerline (`col 42`), clear staff-tip causality, and rock-solid `GLOW ON / GLOW OFF` contrast. | Early ambient glow bled into body cells; floating pose hid leg-grounding issues that later appeared on grounded bipeds; narrow attack bounds didn't stress huge greatsword sweeps. | Strict `0` baked ghost SFX in `ascii.body`, explicit `visual_centerline`, separate 16-layer sandbox stack, and mandatory `GLOW OFF` structural readability check. |
| **Moonhowl** (Boss #3) | True 3D Three.js Quadruped Rig (`moonhowl_quadruped_neutral.mjs`) -> Native 8-Dir Rasterizer | **Upholds true 3D volume from all 8 angles** because every anatomical part (pelvis, ribcage, neck, fanged jaw, 4 legs/paws, twin-crescent shoulder crest, bushy tail) was sculpted in true XYZ 3D space with real front-to-back length along `Z`. | 1. Wide pounces/tail swings clipped the `128×74` attack box (`339/1008` frames clipped).<br>2. Expanding the attack grid briefly broke `A07` Blood-Moon stride until `A07` was decoupled to `128×74`. | Expanded `224×110` proportional action box (`0/1008` clipped frames, `0` clipped sockets) with identical on-screen scale and feet pinned to `expectedGroundOffsetY`. |
| **Lina Reverse / PYRE** (Boss #1) | Evolved from 2D Concept Disassembly -> True 3D XYZ Humanoid Skeletal Rig (`lina_solar_blade_3d.mjs`) | 1:1 PYRE fiery crimson-gold palette, 46 manipulable 3D part objects (including all 6 articulated hair segments), continuous spine corset, heavy monotonic 190° overhead-to-ground `A01` cleave, and causal `SWORD_TIP` projectile release. | 1. **2D-extrusion side collapse**: Early 2D front-art extrusion turned into a flat cardboard slab at `E`/`W` (`±90°`).<br>2. **Direction & aim mismatch**: Aiming from chest midpoint instead of ground feet plane sent `E`/`W` projectiles diagonally upward; West waves drew upside-down.<br>3. **Action-box clipping**: `896/896` attack frames clipped `128×74` and bent curved sword trails into 90° square corners.<br>4. **Chibi/stocky proportions**: `4.6`-head ratio, oversized helmet-like hair crown (`0.195×1.16`), wide bell-cone skirt (`0.88m`), and short legs (`46%` height) made Lina look stubby instead of tall and elegant like `PYRE`. | 1. Full 3D Three.js skeletal rig in canonical XYZ space (`+Y up, +Z aim, +X left, -X right`).<br>2. Ground-plane feet aiming + upright West projectile flip.<br>3. Expanded `236×152` proportional action box (`0/896` clipped frames & sockets).<br>4. **V3 Elegant Proportion Sculpt (`~7.0` heads tall)**: petite sculpted head, slender wasp waist, long legs (`54%` height), sleek shoulder pauldrons, and vertically draped high-slit coat-tails matching `PYRE`. |

---

## 2. The Four Mandatory V3 Production Laws

### Law 1 — Mandatory Concept Art + Word-Cue Contract Before Rendering
Never sculpt or run the ASCII renderer from generic humanoid templates or vague memory. Every boss rig MUST start from:
1. **Visual Concept Lock**: Direct side-by-side comparison with `Roster_reference_sheet_c13de4ce.png` (and individual concept JSON/PNG).
2. **Explicit Word-Cue Sculpt Sheet**:
   - **Proportion Ratio (Anti-Chibi Gate)**: Specify exact head-to-height count (`6.8–7.5` heads for elegant/mature heroines & tall fighters; `5.8–6.5` for broad brawlers; `3.5–4.5` ONLY for intentionally cute/chibi bosses).
   - **Silhouette & Posture Cues**: Explicitly call out waist taper, leg-to-torso ratio, coat/dress drape angle (vertical sleek drape vs. flared bell), hair flow direction, and weapon balance.
   - **Material & Color-Bank Cues**: Assign each surface to a tailored material ramp (`baseHex`, `shadowHex`, `hiHex`, `accentHex`, `bank`, `detailPattern`) so metallic gold filigree, crimson silk pleats, glowing blade cores, skin, and flowing flame-hair render with unmistakable textural separation.

### Law 2 — Critical Concept Detail Preservation (Nothing Iconic Gets Lost)
Before rasterization, list the **6–10 signature visual details** that make the character instantly recognizable in the concept art:
- Build every critical detail as its own named 3D `partId` (`makePartMesh`) parented to the true anatomical bone so it animates organically.
- Give each critical detail intentional sculptural clearance (`>= 2–3` ASCII cells wide at `128×74`) and luminance/hue contrast against neighbors so eyes, facial profile (nose/chin), filigree belts, open coat slits revealing sculpted legs, knee guards, and winged sword crossguards stay razor-sharp in ASCII.

### Law 3 — 3D-in-2.5D Player-Screen Perception & 8-Direction Honesty
Players view KIZUNA on a flat monitor looking down at a **2.5D orthographic tactical floor (`~13°–18°` elevation)**:
- **True XYZ Model Space**: `+Y = Up` (ground at `y = 0`), `+Z = Forward/Aim`, `+X = Character Left`, `-X = Character Right`. Rotate the entire 3D rig natively around `Y` for all 8 compass sectors (`S, SE, E, NE, N, NW, W, SW`) — **zero horizontal mirror cheats**.
- **Side-View (`E`/`W`) 3D Volume**: Side views are where 2D shortcuts instantly fail. Every boss MUST have real Z-depth on head (nose/jaw/cranium), elliptical torso/limbs, staggered feet, rearward-flowing hair/coat tails, and forward-reaching weapons.
- **Ground-Plane Aim & Monotonic Physics**: Projectiles aim parallel to the ground plane from the boss's feet origin (`groundOriginY`) and spawn directly from live animated sockets (`SWORD_TIP`, `LEFT_HAND_ORB`, `MAW_MOUTH`, `CRIMSON_PAW`). Heavy swings move monotonically with believable anticipation, drive, impact weight, and follow-through in every direction.
- **Proportional Expanded Action Boxes**: Keep Neutral 8-dir grids at `128×74`, but render dynamic attack cycles onto expanded canvases (`cols × rows`) with `halfHeight` scaled by `ATK_ROWS / 74` and feet locked to `expectedGroundOffsetY`. This gives **zero frame/socket clipping** and **zero square-corner trail bends** while keeping **100% identical on-screen character stature and glyph crispness**.

### Law 4 — Mandatory Visual Side-by-Side Gate Before Creator Review
Automated test suites verify structural invariants (`0` clipped frames, `7/7` unique F05/F07 silhouettes, `0` baked ghost SFX, intact live game SHA-256), but **aesthetic proportion, elegance, and concept-art faithfulness MUST be verified visually** by inspecting the rendered 8-direction neutral proof and attack motion strips directly beside `Roster_reference_sheet_c13de4ce.png`.
