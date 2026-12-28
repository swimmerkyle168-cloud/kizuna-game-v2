# WoW Raid Mechanics — Vanilla ("WoW Forever"), SoD, TBC, WotLK & Cataclysm

> **Authority Role:** **HOW** raid encounter choreography informs Anvil2D boss mechanics. **Text + ASCII/mechanical diagrams only.**  
> **Epistemic Discipline:** Separates **Vanilla/Classic Era (1.x)** from **Season of Discovery (SoD)** twists — never conflate them. Uncertain phase timings, exact SoD tuning numbers, or undocumented boss sub-mechanics are explicitly marked **`UNVERIFIED`**. No WoW footage is mounted in `public/assets/aistudio/` (`VIDEO_NOT_UPLOADED_ON_DISK`).

---

## 1. 25-Pattern Universal Boss Mechanics Taxonomy

| # | Pattern | Visual Cue | Counterplay | Anvil2D Primitive |
|---:|---|---|---|---|
| 1 | Frontal Cone | Snout/weapon rear + floor cone | Sidestep to flank (`90°–180°`) | `TelegraphCone(origin, heading, half, r)` |
| 2 | Tail Sweep | Rear coil + dust drag | Stay on flanks, never behind | `TelegraphCone(origin, heading+PI, half, r)` |
| 3 | Cleave | Wide weapon pullback glint | Dash past tip reach | `SweptArcHitbox` synced to weapon phase |
| 4 | Ground AoE | Geometric `38°` floor ring | Exit perimeter before fill=1 | `deriveTelegraphFromHitbox` (`FLOOR_SQUASH`) |
| 5 | Falling Shard/Blizzard | Mist + sky-descending shards | Weave storm / dodge shadows | `HeightZRainSpawner` |
| 6 | Meteor | Locked reticle + falling rock | Sprint out (`distance = falloff`) | `DelayedSkyImpact` |
| 7 | Persistent Hazard | Animated rim floor pool | Bait edge; don't re-enter | `PersistentZone(r, tickMs, grow)` |
| 8 | Spread | Tightening personal ring | Separate beyond min distance | `ActorRadiusRing(minSep)` |
| 9 | Stack | Friendly-hue convergence beacon | Group to split damage | `SharedSoakZone(minActors)` |
| 10 | Soak | Draining pillar/orb | Stand inside until depleted | `DrainablePillarZone(charge01)` |
| 11 | Line Attack | Locked origin-to-end lane | Sidestep perpendicular | `TelegraphBeam(p0, p1, w, trackRate)` |
| 12 | Chain Attack | Instant jagged target links | Break spread proximity | `ChainJumpSolver(maxJumps, r)` |
| 13 | Fixate | Overhead mark + colored tether | Kite smoothly around perimeter | `FixateTether(src, dst, color)` |
| 14 | Homing Orb | Curved glowing orb + wake | Out-turn curve or intercept | `SteeredProjectile(maxTurnRate)` |
| 15 | Interrupt | Gold-bordered cast bar + glow | Strike/parry/gong before fill | `CastWindow(interruptible)` |
| 16 | Dispel / Cleanse | Full-actor tint + overhead sigil | Cleanse/reposition before pop | `StatusTintChannel` + micro-sigil |
| 17 | Line of Sight (LoS) | Solid pillar + safe shadow cone | Shelter behind occluder | `OccluderShadowCheck` |
| 18 | Knockback | Expanding radial pressure ring | Anchor back / dash counter | `RadialImpulse(origin, force)` |
| 19 | Positional Bait | Pre-drop countdown on actor | Drop at edge, then dash away | `PlayerAnchorDropTimer` |
| 20 | Summon / Adds | Glowing rift `~1.5s` pre-spawn | Focus high-threat add tier | `PortalSpawnTelegraph` |
| 21 | Phase Transition | Silhouette/lighting/arena shift | Shift DPS→survival rule | `BossDirectorPhaseFSM` |
| 22 | Arena Transform | Cracked seam / lit floor band | Evacuate doomed floor mask | `DynamicArenaTileMask` |
| 23 | Env Interaction | Gleaming prop + tether feedback | Trigger relic/gong/trap | `InteractiveArenaProp` |
| 24 | Elastic Tether | Taut glowing dual-anchor cord | Manage distance / avoid midpoint | `ElasticTether` |
| 25 | Multi-Boss | Distinct silhouette/hue per boss | Track simultaneous cadences | `MultiBossDirector` |

```text
C'THUN ROTATING BEAM (PATTERN #11)        SINDRAGOSA LOS SHELTER (PATTERN #17)
        .---*---.                                 [BOMB ORIGIN]
       /    |    \   locked gaze 1.2s                   | \
      |     O---->|  sweeps clockwise                   |  \   safe shadow
       \    ^    /   at constant rad/s             [TOMB]:::>  wedge behind
        '-------'                                  (solid)     solid ice pillar
```

---

## 2. Twenty Priority Raid Boss Choreography Studies

| # | Boss (Era / Instance) | Era Key Mechanics & Visual Craft (SoD Separated!) | Coverage |
|---:|---|---|---|
| 1 | **Ragnaros** (`Vanilla MC 1.1`) | Stationary lava-pit lord; *Wrath* melee knockback + threat drop; P2 submerge spawns 8 *Sons of Flame*. (No floor circles in Vanilla.) | `STUDIED` |
| 2 | **Onyxia** (`Vanilla 1.1`) | 3-phase: flank positioning (breath/tail) → air *Deep Breath* diagonal lane → floor crack glow before lava fissures. | `STUDIED` |
| 3 | **Nefarian** (`Vanilla BWL 1.6`) | Throne add waves (corpses persist) → dragon *Shadow Flame* + class calls → P3 resurrects fallen P1 corpses in place. | `STUDIED` |
| 4 | **C'Thun** (`Vanilla AQ40 1.9`) | Forced radial spread (*Eye Beam* doubles per jump) → rotating 180° *Dark Glare* sweep → stomach add phase exposes core. | `STUDIED` |
| 5 | **Kel'Thuzad** (`Vanilla Naxx 1.11`) | 7-alcove P1 → *Frost Blast* ice blocks + early red-black *Shadow Fissure* void circle → P3 guardian kiting. | `STUDIED` |
| 6 | **Baron Geddon / Heigan** (`Vanilla`) | *Living Bomb* run-out countdown (MC) & *Safety Dance* rhythmic 4-band floor wave choreography (Naxx). | `STUDIED` |
| 7 | **SoD Twist — Blackfathom / Gnomeregan / Sunken Temple** (`SoD 1.15.x`) | New level-up raids (10/20p) introducing modern telegraphing, rotating shields, and rune-era burst pacing on Classic engine. *(Specific boss phase HP thresholds/tuning: `UNVERIFIED`.)* | `UNVERIFIED` |
| 8 | **SoD Twist — Molten Core Heat Levels / Scarlet Enclave** (`SoD 1.15.x`) | Vanilla MC augmented with selectable *Heat* resistance/affix tiers + new *Swirling/Meteor* pressure; distinct from original Vanilla 1.1. *(Exact SoD *Heat 3*/*Scarlet Enclave* phase scripts: `UNVERIFIED`.)* | `UNVERIFIED` |
| 9 | **Lady Vashj** (`TBC SSC 2.0`) | 4 glowing energy tethers to shield bubble; kill adds for thrown *Tainted Core* relay → P3 neon *Toxic Spore* compression. | `STUDIED` |
| 10 | **Kael'thas Sunstrider** (`TBC TK 2.0`) | 5-phase theater: corpse-memory advisors, lootable temporary legendary weapons, *Flame Strike* runes, *Gravity Lapse*. | `STUDIED` |
| 11 | **Illidan Stormrage** (`TBC BT 2.1`) | Plants twin emerald Warglaives anchoring elementals; *Eye Beam* fel walls; silhouette-swap Demon Form + *Cage Traps*. | `STUDIED` |
| 12 | **Kil'jaeden** (`TBC SWP 2.4`) | *Armageddon* staggered meteors + room dimming during *Darkness of a Thousand Souls* requiring sapphire shield dome shelter. | `STUDIED` |
| 13 | **The Lich King** (`WotLK ICC 3.3`) | Pale stone vs. creeping *Defile* black stain; crumbling outer ice rim (*Remorseless Winter*); *Val'kyr* grab; *Shadow Trap*. | `STUDIED` |
| 14 | **Sindragosa** (`WotLK ICC 3.3`) | *Icy Grip → Blistering Cold* sprint-out; *Frost Beacon* tomb placement; real geometric LoS shadow cones behind *Ice Tombs*. | `STUDIED` |
| 15 | **Algalon the Observer** (`WotLK Ulduar 3.1`) | Deep indigo starfield floor separating 4 channels: warm *Cosmic Smash* meteor, pale *Collapsing Stars*, violet *Black Holes*, *Big Bang*. | `STUDIED` |
| 16 | **Yogg-Saron** (`WotLK Ulduar 3.1`) | Sanity meter, *Brain Room* visions, *Lunatic Gaze* facing-away check (`dot(forward, toBoss) < 0`). | `STUDIED` |
| 17 | **Professor Putricide** (`WotLK ICC 3.3`) | Color-coded fixate tethers (**green = stack**, **orange = kite**) + bouncing *Malleable Goo* landing arcs. | `STUDIED` |
| 18 | **Ragnaros (Firelands)** (`Cata 4.2`) | *Sulfuras Smash* → 3 rolling lava walls; concentric floor-band ignition; knockback-redirectable *Living Meteors*; *Frost Patch* refuge. | `STUDIED` |
| 19 | **Atramedes** (`Cata BWD 4.0`) | Sound meter + slow golden *Sonar Pulse* rings + 10 finite clickable/destructible bronze gongs interrupting *Searing Flame*. | `STUDIED` |
| 20 | **Sinestra & Deathwing** (`Cata 4.0 / 4.3`) | *Twilight Slicer* twin-orb cutting laser (*Sinestra*); *Time Zone* golden dome visibly slowing descending asteroids (*Madness*). | `STUDIED` |

---

## 3. Honest Coverage Index

| Era | Scope Status | Notes |
|---|---|---|
| **Vanilla / Classic Era ("WoW Forever", 1.1–1.12)** | `STUDIED` (core 5 + MC/Naxx landmarks) / `TAXONOMY_COVERED` (remaining AQ20/ZG/BWL/Naxx bosses) | Detailed rosters stored in companion archive `wow_classic_raid_mechanics.md`. |
| **Season of Discovery (SoD 1.15.x)** | `UNVERIFIED` (exact phase scripts & Scarlet Enclave tuning) | Clearly separated from Vanilla; never mix SoD mechanics into Vanilla rows. |
| **The Burning Crusade (2.0–2.4)** | `STUDIED` (Vashj, Kael'thas, Illidan, Kil'jaeden) / `TAXONOMY_COVERED` (Kara/Gruul/Mag/Hyjal/ZA) | Companion archive: `wow_tbc_raid_mechanics.md`. |
| **Wrath of the Lich King (3.0–3.3.5)** | `STUDIED` (LK, Sindragosa, Algalon, Yogg, Putricide, Malygos) / `TAXONOMY_COVERED` (rest of Ulduar/ToC/ICC/RS) | Companion archive: `wow_wotlk_raid_mechanics.md`. |
| **Cataclysm (4.0–4.3)** | `STUDIED` (Firelands Rag, Atramedes, Cho'gall, Sinestra, Deathwing) / `TAXONOMY_COVERED` (rest of BWD/BoT/TotFW/FL/DS) | Companion archive: `wow_cataclysm_raid_mechanics.md`. |
