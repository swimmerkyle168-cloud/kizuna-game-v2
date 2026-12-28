# ARPG Skill Visuals — Diablo II/D2R (incl. ROTW), PoE1 & PoE2

> **Authority Role:** **HOW** verified ARPG combat craft informs Anvil2D projectiles, combos, and boss readability. **Text + ASCII/mechanical diagrams only.**  
> **Mandatory 3-Way Split:** Every record explicitly separates **VERIFIED MECHANIC | PLAYER VISUALS | ANVIL2D IMPLEMENTATION**.  
> **Epistemic Discipline:** Never conflate PoE1 with PoE2, and never fabricate internal engine code or unverified patch notes. Uncertain details (especially post-launch D2R *Reign of the Warlock* specifics not seen in `public/assets/aistudio/`) are marked **`UNVERIFIED`**.

---

## 1. Diablo II / LoD / D2R (Including Verified ROTW Footage)

| Skill / Archetype | **VERIFIED MECHANIC** | **PLAYER VISUALS** | **ANVIL2D IMPLEMENTATION** |
|---|---|---|---|
| **Fireball** *(Sorc)* | Linear fire shot detonating on first solid contact into small splash AoE. | Compact white-gold core, turbulent amber licking flames, short ember tail, dark outer contrast rim, brief floor light bounce (`~0.25s`). | Velocity-aligned organic teardrop silhouette + `1–2px` dark skirt on Stage 0–1 + dynamic floor light-pool impulse. |
| **Meteor** *(Sorc)* | Fixed ground lock; delayed heavy molten rock impact + burning ground DoT patch. | Floor target reticle locks immediately → huge blazing rock drops diagonally from sky (`heightZ → 0`) → heavy radial blast + residual fire tiles. | `DelayedSkyImpact(targetXZ, dropTime)` synced to `38°` shrinking floor countdown ring + persistent ember decal. |
| **Blizzard** *(Sorc / Mephisto)* | Persistent circular storm zone raining discrete random cold shards + chill slow. | Swirling frost-mist perimeter + individual sharp blue-white crystalline needles shattering on contact; struck actors turn cobalt blue. | `HeightZRainSpawner` bounded inside `FLOOR_SQUASH` radius + cobalt actor chill tint channel. |
| **Frozen Orb** *(Sorc)* | Slow-moving parent frost orb spraying rotating radial ice bolts + terminal burst. | Spinning faceted cyan sphere trailing spiral thin ice needles → bright crystalline pop at max range. | Parent mover emitting synchronized radial child shards (`< > ◈`) along `38°` ground ring. |
| **Bone Prison / Spear** *(Necro / Diablo)* | *Prison* erupts closed ring of destructible bone walls; *Spear* pierces entire line. | Pale ivory jagged pillars rise vertically casting real shadows (*Prison*); slender bone lance with ectoplasmic wake (*Spear*). | Reusable `RingBarrierSpawner` with collision + LoS occlusion (*Ice Cage* template); swept piercing line segment. |
| **Ring of Fire & Sigils** *(D2R ROTW — Verified footage `zOVbpaO0TvI`)* | Expanding radial fire nova centered on caster + status sigils + foot anchor aura. *(Exact ROTW patch tuning/synergy coefficients: `UNVERIFIED`.)* | `1–2` frame white-gold starburst ring (`14+` sparks) → discrete evenly-spaced flame tongues → rapid full-clear decay; readable on `~60%` luma Arreat snow. | `RadialWavefrontRenderer` with starburst initiation frame, discrete flame tongues, dark amber outer rim, and fast clear. |
| **Diablo Lightning Hose** *(Boss)* | Sustained tracking crimson beam sweeping floor after torso brace. | Two-handed brace → roaring crimson-pink beam with white-hot core sweeping floor. | Raycast beam with explicit `0.45s` brace telegraph + glowing ignition core before damage ticks. |
| **Ancients Leap / WW** *(Boss)* | *Korlic* parabolic leap slam; *Talic* spinning cleave chase. | Clear vertical Z-separation from ground shadow (*Leap*); circular weapon-blur ribbon around centered axis (*WW*). | Grounded oval shadow scales down softly with `heightZ`; swept arc trails around spin center. |

```text
DIABLO II SKY-DESCENT (METEOR / BLIZZARD)            D2R ROTW RADIAL NOVA
         \  (blazing boulder / ice needle)                 *  .  *  .  *       t=0.03s starburst
          \                                              (   ~  ~  ~   )       t=0.20s discrete tongues
           v  heightZ -> 0                              (  ~  clear  ~  )      t=0.45s thin outer rim
      .---------.  <- locked 38° floor ring              .   .     .   .       t=0.70s embers fade clear
     (  [ x ]    ) <- shadow shrinks as Z->0
      '---------'
```

*(Note: Classic D2/D2R non-ROTW video clips are `VIDEO_NOT_UPLOADED_ON_DISK`; mechanics verified from official LoD/D2R documentation while ROTW Ring of Fire / Ancients / Diablo Hose / Izual Nova are verified directly from mounted creator MP4s in `VIDEO_FIDELITY_AUDIT.md`.)*

---

## 2. Path of Exile 1 (PoE1 — Modular Support-Gem Geometry)

> **Distinction Lock:** PoE1 uses **stop-to-cast root pacing** and **Support Gems transforming a single spam skill's geometry** — never conflate with PoE2's WASD move-while-casting combo system.

| Skill / Support Pattern | **VERIFIED MECHANIC** | **PLAYER VISUALS** | **ANVIL2D IMPLEMENTATION** |
|---|---|---|---|
| **LMP / GMP Fan** | Splits 1 projectile into 3 or 5 angled projectiles. | Symmetrical fan from muzzle socket with widening crisp lane gaps. | Parameterized `projectileCount` + `spreadArcRad` on shared emitter. |
| **Pierce / Fork / Chain** | Pass through / Y-split into 2 / snap to next target. | Unbroken line (`Pierce`), crisp Y-split spark (`Fork`), jagged angle snap (`Chain`). | `onHitBehavior` enum + vertex micro-burst glyph at redirect point. |
| **Returning Projectiles** | Pauses briefly at max range and flies back to caster. | `~0.15s` apex hang-flash before reversing vector. | Two-phase linear mover with readable apex flare. |
| **Rolling Magma** | Molten orb bouncing `2–3+` times along parabolic arcs with splash per hit. | High-mass magma sphere separating from traveling ground shadow → scorch ring per bounce. | Ballistic `heightZ` gravity parabola + traveling floor shadow. |
| **Frostbolt + Ice Nova** | Casting *Ice Nova* detonates rings from traveling *Frostbolt* orbs remotely. | Slow drifting cyan orbs abruptly bloom into overlapping wide ice rings. | Emitter origin decoupled from hero (`origin = targetOrb.pos`) for visible Skill Fusions. |
| **Arc vs. Spark** | *Arc* chains instantaneously; *Spark* bounces erratically off walls. | Razor white-cyan polyline snapping target-to-target vs. ground-hugging ricocheting motes. | Instant linked vertex polyline vs. wall-reflecting low-Z movers. |
| **Shaper / Sirus / Maven / Exarch / Eater** | Beam baiting; concentric *Meteor Maze* walls with exit gaps; 3-wedge *Memory Game*; parallel fireball lanes; shrinking soak spheres. | Clean cosmic beam edges; lit maze openings; floor-sector emerald highlights; high-contrast rolling fiery lanes; draining pillar feedback. | Reusable `SectorHighlight`, `DrainablePillarZone`, and `0.12–0.34` floor-luma discipline. |

```text
POE1 SUPPORT GEOMETRY                               POE1 PINNACLE MAZE (SIRUS)
  LMP Fan:   \ | /     Fork:   --> <                .---[GAP]---.
  Chain:  o--^--v--o   Return: ===> *               |  .--.     |  concentric dark ring
                                <===                |  |EX|     |  lit exit guides eye out
```

---

## 3. Path of Exile 2 (PoE2 — Weighty Locomotion & Elemental Combos)

> **Distinction Lock:** PoE2 introduces **WASD move-while-casting** (upper/lower body split), **universal Dodge Roll**, **deliberate root-motion weight**, and **multi-skill elemental combos**.

| Skill / Boss Pattern | **VERIFIED MECHANIC** | **PLAYER VISUALS** | **ANVIL2D IMPLEMENTATION** |
|---|---|---|---|
| **Rolling Slam / Sunder** *(Warrior)* | Two steered forward leaping slams (*Rolling Slam*); widening traveling fissure (*Sunder*). | Slow knees-bent heft → airborne lag → violent smash raising sculpted rock shards, dust ring & glowing floor cracks. | Asymmetric 3-beat timing (`slow load -> fast snap -> hitstop -> stone debris`) + forward root step. |
| **Tempest Bell** *(Monk)* | Dropped bronze bell rings out elemental shockwaves every time melee/elemental skills hit it. | Heavy cast-bronze bell tilts/vibrates on impact emitting crisp concentric cold/lightning acoustic rings. | Interactive arena relic prop with recoil tilt + element-inherited radial wave emitter. |
| **Flame Wall + Spark / Frost Wall** *(Sorc)* | Projectiles crossing *Flame Wall* ignite with added fire; *Frost Wall* blocks & shatters explosively. | Translucent flame ribbon infuses blue bolts orange-white *at exact crossing plane*; faceted ice wall bursts into shards. | Intersection-plane projectile infusion flag + destructible faceted `RingBarrierSpawner` shatter. |
| **Count Geonor** *(Act 1 Boss)* | Human→Werewolf shift; mist arena with timed rushing wolf lunges; ice beam & blood rain. | Fog contracts arena into high-contrast moonlit ring; mist parts along directional lunge cue right before dash. | Framing vignette/mist contraction + crisp directional wind-part cue (`moonhowl` benchmark). |
| **Jamanra / Napuatzi / Arbiter** | Sandstorm safe barrier cone behind NPC; living spear-wall phalanx closing arena; obsidian platform corridors. | Dust storm parts cleanly around safe wedge; animated shields form arena edge; `~12%` dark floor contrasts glowing sweeps. | Diegetic prop walls/shelter cones (`isOccludedByPillar`) instead of generic neon fences. |

*(PoE2 post-0.1 Early Access balance/new-class skill changes are `UNVERIFIED` until verified against official footage or mounted clips.)*
