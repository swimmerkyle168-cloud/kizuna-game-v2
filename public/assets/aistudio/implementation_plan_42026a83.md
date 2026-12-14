# Kizuna Full-Roster Rebuild, Diablo 2 Item Engine, Mob Expansion & Interactive Forge Plan

Unifies the 26-roster boss overhaul and WoW/Diablo II combat synchronization with full Male/Female player avatars across all forms, the complete 233-item Excel database implementing true Diablo 2 per-drop stat rolling and Unique/Mythic special-spell casting, all 9 base mobs plus boss minion adds, a full 3D rig anatomical audit (fixing Scarab legs and wings), and direct mouse drag-move and click-resize tooling in the Character Forge.

---

## User Review & Critical Decisions

> [!IMPORTANT]
> **Spreadsheet & Diablo 2 Roll Model Verified**: Both authoritative spreadsheet sources are fully integrated — the **27-boss attack matrix** and the **233-item Diablo 2 stat-roll dataset** (`171` Unique, `23` Mythic, `39` Set across `13` 3-piece sets; `185` periodic signature spells, `10` When-Struck shields at `25%`, `26` named non-periodic/on-hit/aura effects, and `12` trait-only items). No traits, spells, patterns, or roll bands will be invented.

> [!NOTE]
> **Open Design Choice — Item Base Stats (`Keep Fixed` Recommended)**: The newly attached item specification flags that primary base stats (such as `Max HP +2`, `Armor +10%`, `Fire Rate +15%`) are currently fixed per item while all non-fixed traits roll per drop inside their rarity bands. **Recommended default**: keep primary base stats fixed exactly as defined in the spreadsheet, roll every eligible trait independently per drop/reroll inside its Unique or Mythic/Set band, and expose a Sandbox **"Roll Copy / Reroll Drop"** control so two copies of the same item visibly roll different stats toward a `Perfect Roll` chase.

### Confirmed Decisions Across Both Passes & Attachment
- **Roster Telegraph Sync Scope**: **Full 26+ roster** (all 8 Pre-Vespa bosses + 17 Stage-2 bosses + Sandbox Duo), preserving protected live-game and frozen Pre-Vespa reference checksums.
- **Dreadnought Visual & Beam Rework**: Crimson-red optic lenses, deep purple reactor/trim coils, hazard-yellow eye glints and warning chevrons, deeper armor sculpting, muzzle charge rings, and a **strictly linear (`arcH = 0`) circular plasma orb** (zero droop).
- **Librarian Rework & Excel Parity**: **3x circling bound gold-trimmed grimoires** with open ink-glyph pages, reduced curated back scrolls (`3–4`), distinct ink-blot/calligraphy torn-page projectiles passing ASCII and silhouette tests, and exact Excel separation of `A02` (thrown tome pops open at `tPos` into 8 white linear rays) vs `A03` (8 blue frost spiral pages spinning 360° around him with `SLOW`).
- **Gargantua Sentient River-Stones**: **Smooth river-stone spirits with dark etched smile runes** converging into a central chest smiley face, visibly detaching on throws/strikes and rolling/floating back onto his body to regrow across all 7 attacks.
- **Banana Queen**: **Curved Twin Banana Scimitar Blades** dual-wielded and swept directly across her telegraphed corridors and impact rings.
- **Player Avatars (Male & Female)**: **Male (`Sev`) and Female (`SevF / Kizuna`) 3D rigs and baked sprite packs for ALL forms** (Base + Sunfire, Ice, Swarm, Tempest, Void, Werewolf) playable inside the Sandbox and editable in the Forge.
- **Full 233-Item Catalog & Diablo 2 Per-Drop Rolling**: Complete progression from `Normal -> Magic -> Rare` baselines into all `171` Unique (`4` traits, lower roll bands), `39` Set (`5` traits using Mythic roll bands + `2pc`/`3pc` bonuses across all 13 sets), and `23` Mythic (`5` traits using higher Mythic roll bands + explicit **Special Spell Stat Line** that casts the item's secondary special attack alongside basic weapon fire).
- **All Mobs in Sandbox & Forge**: **All 9 main mobs** (`Shambler`, `Sprinter`, `Tank`, `Mech`, `Ghost`, `Pig`, `Pig Elite`, `Mr Saturn`, `Gold Mob`) **plus boss minion adds** (`Bee`, `Wisp`, `Snake`, `Nutcracker`, `Mirror`) built with 3D rigs, bakes, and interactive Sandbox combat behaviors.
- **All-Rig Anatomical Audit & Forge Mouse Tools**: Full joint/limb/wing anatomical audit across every 3D rig archetype (repairing **Scarab** detached/inward-tilted legs and missing unfolded hindwings + **Flying Insect** 6-leg continuity), plus **click-part 3D move/scale gizmo + mouse-wheel resizing** inside the Forge viewport synced live into presets and bakes.

---

## 1. Overview & Core Concept

### Asynchronous Multi-Agent Workstreams & Critical Path

Work is partitioned into **9 non-overlapping asynchronous agent tracks** with clean handoff contracts so no two specialists modify the same rig section, item dataset, or combat handler at the same time:

```
[Track A: Shared Sync, Anatomical & D2 Item Schema Contracts] ────(Critical Path Start)
       │
       ├──► [Track B: 3D Rig Anatomical Audit & Scarab/Insect Repair]   (Async)
       ├──► [Track C: Dreadnought, Librarian, Gargantua & Banana Queen] (Async)
       ├──► [Track D: Player Avatars — Male & Female All-Form 3D Rigs]  (Async)
       ├──► [Track E: Full 9 Mobs + Boss Minion Adds (3D + 2D AI)]      (Async)
       └──► [Track F: 233-Item D2 Roll Engine, Sets & Special Spells]   (Async)
              │
              ▼
[Track G: Remaining 21-Boss WoW/D2 Sync Audit (Stage-2 & Pre-Vespa)] ◄───┘ (Critical Path Mid)
              │
              ├──► [Track H: Forge Direct Mouse Drag-Move, Resize & Full Roster Sync]
              │
              ▼
[Track I: Final Bake, Dual-Sandbox Mirror Parity & Pipeline Gate Audit] ──(Critical Path End)
```

#### Critical Path & Handoff Contracts
1. **Critical Gate 1 — Lock Shared Contracts (`Track A`)**: Define the motion-over-telegraph sweep helpers, zero-droop projectile emission rules, anatomical bone/ground-contact invariants, Diablo 2 per-drop trait-band roller schema (`Fixed`, `Presence`, and `Unique` vs `Mythic/Set` bands), and Forge gizmo selection contract. Unlocks **Tracks B, C, D, E, and F** simultaneously.
2. **Parallel Production Burst (`Tracks B–F` simultaneous)**:
   - `Track B` audits and repairs every 3D creature/humanoid/orb rig (`ground_insect` scarab legs & wings first).
   - `Track C` executes the 4 Spotlight Boss 3D/projectile/combat overhauls.
   - `Track D` builds Male & Female 3D rigs + elemental textures for all 7 avatar forms (`14` complete playable rigs/bakes).
   - `Track E` builds 3D anatomical presets, bakes, and 2D combat AI/hitboxes for all `9` base mobs plus boss minion adds.
   - `Track F` encodes all `233` items from the Excel dump with per-drop random rolls inside rarity bands, weapon archetypes/elements, `13` sets, and live `Weapon Attack + Special Spell` combat dispatch.
3. **Critical Gate 2 — Full Roster Sync & Forge Tooling (`Tracks G & H`)**: Audits the remaining 21 bosses against the locked skeletons and sync laws (`Track G`), while `Track H` mounts all finished characters, avatars, mobs, scarabs, and weapons into the Forge with live mouse drag-move and click-resize tooling.
4. **Critical Gate 3 — Unified Bake, Mirror & Pipeline Verification (`Track I`)**: Re-bakes updated sprite packs and 8-dir projectiles, mirrors exports, and runs automated hitbox + item + pipeline gate checks.

---

## 2. User Experience & Visual Design

### Combat Readability Standard (WoW + Diablo II Synthesis)
- **WoW Spatial Telegraphs**: Ground lanes, cones, rings, and spiral markers draw locked deterministic bounds and windup fill timing so safe dodge zones remain exact.
- **Diablo II Body-Committed Strikes**: Entities turn along their locked telegraph vector during windup, flare eyes/muzzle/blade charge rings at live limb sockets, and drive every lunge, blade sweep, extending limb, and linear orb (`arcH = 0`) cleanly through the telegraphed hazard area.

### Forge Direct Mouse Manipulation UX (Three.js Viewport)
- **Open 3D Viewport**: Keep the viewport center completely unobstructed with studio environment reflection (`RoomEnvironment` + key/fill/rim rig) and quiet static UI controls (no glowing status dots or cluttered pill islands).
- **Click-to-Select & 3D Transform Gizmo**:
  - Clicking any body part, armor plate, wing, limb, or held weapon highlights that part and attaches a 3D **Move / Resize Gizmo (`TransformControls`)**.
  - Dragging a gizmo handle suspends `OrbitControls` automatically so camera rotation never fights part positioning or scaling; releasing restores camera orbit cleanly.
  - **Direct Mouse-Wheel & Gizmo Resize**: Dragging the Scale gizmo handles (or scrolling while holding a scale modifier on a selected part) adjusts uniform or axis-locked scale cleanly (`<= 200ms` settle), writes live offsets/scales into part tweak state, updates inspector sliders, and refreshes preview bakes.

### Sandbox Player, Mob & 233-Item Armory UX
- **Male / Female Avatar Form Bar**: Toggle gender (`Male Sev` / `Female SevF`) and transformation form (`Base`, `Sunfire`, `Ice`, `Swarm`, `Tempest`, `Void`, `Werewolf`) live in the Sandbox arena.
- **Diablo 2 Item Armory & Drop Roller**: Filter all `233` items by Type (`Shield`, `Sword`, `Dagger`, `Wand`, `Crossbow`, `Javelin`, `Staff`, `Spear`, `Charm`), Rarity (`Normal -> Magic -> Rare -> Unique -> Set -> Mythic`), Element, or Set. Inspect fixed base stats, per-drop rolled trait values with `[min–max]` band indicators, `Perfect Roll` highlight when max-rolled, `2pc`/`3pc` Set tracker, italicized lore, and a highlighted **Special Spell Stat Line** (pattern, element, cooldown, proc rule, and live equip/cast preview alongside the weapon's basic attack), plus a **"Roll New Drop"** button.
- **Mob Spawner Controls**: Spawn any of the `9` base mobs or boss minion adds individually or as wave packs to test piercing, knockback, and Mythic special spell procs.

---

## 3. Key Product Decisions & Trade-Offs

### Diablo 2 Per-Drop Stat Roll & Progression Specification (Track F)
| Rarity / Category | Count | Trait Roll Rules & Multiplier Bands | Combat & Special Spell Behavior |
| :--- | :--- | :--- | :--- |
| **Normal / Magic / Rare** | Baseline Tiers | `0` / `1–2` / `3` rolled baseline traits scaling cleanly across tier progression | Basic weapon swings/bolts (`Sword`, `Dagger`, `Wand`, `Crossbow`, `Javelin`, `Staff`, `Spear`, `Shield`); no signature spell. |
| **Unique** | `171` | `4` Excel traits rolled **per drop** inside Unique bands (e.g., Swift/Ironclad/Quick/Fleet `18–23%`, Precise `20–25%`, Heavy/Haste `25–30%`, Seeking `30–35%`, Elemental frames `50–60f`, Treasure `30–50 MF`, Lucky `35–55 MF`); fixed `Grief +2` | Unlocks Excel-defined item effect (`periodic signature spell`, `25% When-Struck shield proc`, `passive/on-hit/aura`, or `None in code` stat-stick) alongside base weapon attack. |
| **Set (13 × 3 pcs)** | `39` | `5` Excel traits rolled **per drop** inside **Mythic bands** (`23–28%` / `30–35%` / `35–40%` / `60–70f`), fixed `Grief +4` | Same Mythic-grade roll bands plus `2-piece` & `3-piece` transformation bonuses across `6` active sets and `7` toggleable weapon-type sets in Sandbox. |
| **Mythic** | `23` | `5` Excel traits (4 on select legacy relics) rolled **per drop** inside **Mythic bands** (`23–28%` / `25–30%` / `30–35%` / `35–40%` / `60–70f`), fixed `Grief +3`, strongest fixed base stats | Fires **base weapon attack** on normal attack cadence **plus** displays and triggers an explicit **Special Spell Stat Line** (e.g., `GODSLAYER` piercing `15s`, `VOID STORM x7` `15s`, `WORLDBREAKER NOVA` ring `15s`, `BETRAYER'S FLAME` homing `10s`, `DAWN SHIELD` death-negate). |

- **Fixed & Presence Rules**: `sturdy (+1)`, `pierce (+1)`, `quickness (+1)`, `multishot (+1)`, `splitshot (+1)`, and `grief (+2/+3/+4)` never roll randomly; `shock`, `voidt`, and `venom` remain boolean on/off presence mechanics; `mend` remains removed (`0`).

### Anatomical Audit Matrix Across All 3D Rig Archetypes (Track B)
| Rig Archetype | Target Entities | Diagnosed Defects | Corrective Fix |
| :--- | :--- | :--- | :--- |
| **`ground_insect`** | Scarab / Beetle tank mobs & bosses | Coxae parented to floating root; lower tibiae angle **inward underneath belly** while foot cones float outward; only 1 tiny inner wing sliver | Re-parent 6 hexapod legs to thorax/chassis sides with outward-arched femurs, downward-planted tibiae, and grounded tarsus tips on `y = 0`; add full bilateral veined hindwings folding under hinged `elytra_L/R` shells. |
| **`flying_insect`** | Queen Vespa, Bee / Hornet adds | `insect_six_tucked_legs` omits foreleg pair (`idx` 2 & 3 only) leaving 4 tucked legs | Restore 6-leg continuity synced with raptorial forelegs + 4 rapid-beating veined wings. |
| **`arachnid_spider`** | Arachnid bosses / mobs | Verify 8 radially fanned knees stay arched above body plane with all 8 feet grounded | Enforce outward knee arc angles and zero leg-crossing across stalk/rear/drop poses. |
| **`quadruped_beast`** | Moonhowl & wolf/beast forms | Verify carnivore elbow-back / hock-forward hinge signs and grounded paw contacts | Lock anatomical quadruped limb bend signs and tail-root transitions. |
| **`humanoid_*` & `arboreal`** | Sev/SevF avatars, Spotlights, Mobs, Thorn Djinn | Verify elbow/knee bend sign locks, palm weapon edge orientation (fixing hilt-first hammer hits), and Thorn Djinn hollow bark ribcage + extending punch arm | Align `WEAPON_TIP_R/L` strictly to strike surfaces and validate dual-hand & 2H grip continuity. |
| **`floating_orb`** | Pip, Pop, Wisp / Eye entities | Prevent orbital ring gimbal overlap and anchor chain/beam emitters to core aperture | Stabilize nested gyro ring hierarchy and core socket tracking. |

### Spotlight Boss, Player Avatar & Mob Decisions (Tracks C, D, E)
- **Spotlights (`Track C`)**:
  - **Dreadnought**: Red optic visors, purple reactor coils/trim, yellow eyes/chevrons, muzzle charge rings, strictly linear (`arcH = 0`) circular plasma orb & synced beams.
  - **Librarian**: 3x circling bound gold grimoires, 3–4 back scrolls, distinct ink/torn-page projectiles, strict Excel separation (`A02` thrown book bursting 8 white linear rays at `tPos` vs `A03` 8 blue frost 360° spiral pages with `SLOW`).
  - **Gargantua**: Smooth river-stone spirit pieces with dark etched smile runes assembling into a chest smiley face, visibly detaching and rolling/floating back onto his body to regrow across all 7 attacks.
  - **Banana Queen**: Curved Twin Banana Scimitar Blades sweeping directly across her `A03` lunge corridor and synced projectile/crown throws onto impact circles.
- **Player Male & Female All-Form Rigs (`Track D`)**: `player_sev` (Male) and `player_sevf` (Female) built across **all 7 forms** (`Base`, `Sunfire`, `Ice`, `Swarm`, `Tempest`, `Void`, `Werewolf` = `14` distinct rigs/bakes) preserving gender silhouette through every elemental shift.
- **All 9 Mobs + Minion Adds (`Track E`)**: 3D rigs, bakes, and 2D telegraphed attacks/movement for `Shambler`, `Sprinter`, `Tank`, `Mech`, `Ghost`, `Pig`, `Pig Elite`, `Mr Saturn`, `Gold Mob`, plus boss adds (`Bee`, `Wisp`, `Snake`, `Nutcracker`, `Mirror`).

---

## 4. Technical Architecture & Data Strategy

```
┌────────────────────────────────────────────────────────────────────────────┐
│                   AUTHORITATIVE EXCEL & GATE CONTRACTS                     │
│  [27-Boss Excel]     [233-Item D2 Roll & Set Excel]     [Pipeline Gates]   │
└─────────┬──────────────────────────┬─────────────────────────────┬─────────┘
          │                          │                             │
          ▼                          ▼                             ▼
┌───────────────────────────┐  ┌─────────────────────────┐  ┌────────────────┐
│ 3D RIG & ANATOMY ENGINE   │  │ 233-ITEM D2 ROLL ENGINE │  │ CHARACTER      │
│ • Audited Creature Rigs   │  │ • Per-Drop Band Roller  │  │ FORGE (3D)     │
│   (Scarab Legs + Wings)   │  │   (Fixed/Presence Rules)│  │ • Raycast Pick │
│ • Male/Female 14 Forms    │  │ • Normal -> Mythic Tier │  │ • 3D Move &    │
│ • 26 Bosses + Spotlights  │  │ • 13 Sets (2pc/3pc Form)│  │   Scale Gizmo  │
│ • 9 Mobs + Boss Adds      │  │ • Base + Special Spell  │  │ • Wheel Resize │
│ • 9 Weapon Type 3D Models │  │   Dual-Cast Runtime     │  │ • Full Sync    │
└─────────┬─────────────────┘  └───────────┬─────────────┘  └───────┬────────┘
          │                                │                        │
          └──────────────►  ┌──────────────▼──────────────┐  ◄──────┘
                            │       UNIFIED SANDBOX       │
                            │ • WoW/D2 Hitbox-to-Motion   │
                            │ • Avatar & Mob Spawner      │
                            │ • Live D2 Armory & Testing  │
                            │ • Sprite Bake & Gate Export │
                            └─────────────────────────────┘
```

---

## Verification & Parity Plan
- **3D Rig Anatomy & Finite Bounds Audit**: Verify all repaired archetypes (`ground_insect` scarab legs at `y = 0` + unfolded hindwings, `flying_insect` 6 legs + 4 wings, `quadruped`, `arachnid`, `humanoid`, `orb`), 14 Male/Female player forms, all `9` base mobs + minion adds, and Spotlight bosses have finite geometry and zero NaN transforms.
- **233-Item Excel & D2 Per-Drop Roll Audit**: Automated verification confirming all `171` Unique, `39` Set, and `23` Mythic entries match Excel trait keys, fixed/presence rules, roll bands, set bonuses, lore strings, and live dual-firing Special Spells across repeated random drops.
- **Full 26-Boss + Mob Hitbox Sweep**: Multi-frame (`F00–F15`) 2D simulation check ensuring every melee sweep, extending arm, linear beam/orb (`arcH = 0`), and thrown AoE overlaps its visual sprite/ribbon with its telegraphed hurtbox.
- **Interactive Browser Walkthrough**: Inspect Forge click-and-drag Move/Resize gizmo handles and wheel scaling, Male/Female all-form switching, D2 item rolling + Mythic Special Spell triggers, Scarab/Mob combat, and Spotlight Boss animations live in the running app with zero console errors.
- **Final Gate & Build Checks**: Run full pipeline audits, confirm Pre-Vespa freeze locks and live game SHA-256 protection remain valid, and verify clean applet compilation and linting.
