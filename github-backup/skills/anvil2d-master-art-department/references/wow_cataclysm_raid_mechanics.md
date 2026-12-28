# World of Warcraft: Cataclysm (4.x) — Complete Raid Encounter & Boss Mechanics Library

> **Scope:** Permanent Combat Art & Encounter Design Research Division (Text & Structural Diagrams Only). Complete inventory of all **Cataclysm (Patch 4.0–4.3)** raids (10/25 Normal & Heroic), with deep priority studies of **Cho'gall, Sinestra, Atramedes, Ragnaros (Firelands), and Deathwing (Spine & Madness)**.  
> **Epistemic Discipline:** Strictly separates **(A) Verified Mechanics**, **(B) What the Player Sees**, and **(C) Documented / Proposed Engine Implementation for Anvil2D**.

---

## 1. Complete Cataclysm Raid Encounter Inventory

| Raid Instance (Original Era) | Complete Boss Roster in Scope | Signature Design Breakthroughs |
|---|---|---|
| **Blackwing Descent** (4.0) | Magmaw, Omnotron Defense System, Maloriak, **Atramedes**, Chimaeron, Nefarian's End | **Sound-Meter Stealth/Dodge Encounter (`Atramedes`)**, 4-golem rotating shield/zone synergy (`Omnotron`), rising magma platform phase (`Nefarian's End`). |
| **The Bastion of Twilight** (4.0) | Halfus Wyrmbreaker, Theralion & Valiona, Ascendant Council, **Cho'gall**, **Sinestra** (Heroic-only) | Dual-dragon ground/air swap (`Theralion & Valiona`), 4-elemental merging council (`Ascendant Council`), Corruption resource bar (`Cho'gall`), **Tethered Twin-Orb Slicer (`Wrack` + `Twilight Slicer` on Sinestra)**. |
| **Throne of the Four Winds** (4.0) | Conclave of Wind (Anshal, Nezir, Rohash), Al'Akir | Multi-platform wind-bridge jumping (`Conclave`), rotating **Squall Line** tornado wall with single visible gap + vertical 3D wind-tunnel phase (`Al'Akir`). |
| **Firelands** (4.2) | Beth'tilac, Lord Rhyolith, Alysrazor, Shannox, Baleroc, Majordomo Staghelm, **Ragnaros (Firelands)** | Steering a giant boss by damaging Left vs. Right feet (`Rhyolith`), 3D aerial flame-ring flight (`Alysrazor`), dynamic cat/scorpion stack-vs-spread phase control (`Staghelm`), **Multi-Stage Arena-Transforming Fire Climax (`Ragnaros Firelands`)**. |
| **Dragon Soul** (4.3) | Morchok, Warlord Zon'ozz, Yor'sahj the Unsleeping, Hagara the Stormbinder, Ultraxion, Warmaster Blackhorn, **Spine of Deathwing**, **Madness of Deathwing** | Bouncing pinball *Void of the Unmaking* orb (`Zon'ozz`), kill-1-of-3 colour-globule combo crafting (`Yor'sahj`), rotating ice-wall / lightning-conductor phase (`Hagara`), boss-as-arena roll physics (`Spine`) & multi-island aspect buffs (`Madness`). |
| **Baradin Hold** (4.0–4.3) | Argaloth, Occu'thar, Alizabal | Clean single-room PvP-vault split-soak (`Meteor Slash`), exploding eye adds, and whirling blade-dance chase (`Alizabal`). |

---

## 2. Priority Deep Boss Studies (Cataclysm)

### `WOW4-FL-RAGNAROS` — Ragnaros (Firelands, Patch 4.2) — *Priority Benchmark #4*
- **VERIFIED MECHANICS (Normal & Heroic):** Landmark 4-phase fire & arena-transformation encounter inside Sulfuron Keep:
  - **Phase 1 (100%–70%):** **Sulfuras Smash** (Ragnaros raises his colossal hammer, marking a bright glowing floor impact zone, then slams down unleashing **3 blazing Lava Waves** rolling straight outward in a 3-way fan across the circular stone platform!), **Magma Trap** (lands glowing volcanic mine beneath a ranged player; stepping on it launches the player sky-high—requiring intentional single-player detonation with slow-fall/blink rather than letting traps choke the room!), *Wrath of Ragnaros* knockback, *Hand of Ragnaros*.
  - **Intermission 1 (70%):** Ragnaros submerges and **throws Sulfuras into one of 3 floor positions**, summoning **8 Sons of Flame** racing toward the embedded hammer (if any touches Sulfuras, massive raid wipe explosion—must slow/stun/kill them before arrival!).
  - **Phase 2 (70%–40%):** **Engulfing Flames** (sequentially ignites **one entire third of the semicircular arena**—Front, Middle, or Back band—forcing instant band-to-band dodging!) + **Molten Seed** (volcanic seeds fall from sky, erupt into *Molten Elementals* fixating targets, requiring coordinated run-out at explosion).
  - **Intermission 2 (40%):** Second *Sons of Flame* wave + 2 giant *Lava Scions* casting *Blazing Heat* (leaves permanent fire trails behind chased targets).
  - **Phase 3 (40%–10% Normal / 0% Heroic):** **Living Meteors** drop from the sky and **fixate-chase players** leaving burning trails; hitting a meteor **knocks it backwards across the room** (*Combustible* cooldown), turning combat into spatial billiard-kiting!
  - **Heroic Phase 4 (`Ragnaros Stands Up on Legs!`):** Steps out of the lava pool onto the platform—*Superheated* stacks raid-wide fire DoT unless players shelter inside spawned **Frost Patches** (*Breadth of Frost* created by Cenarius), *Dreadflame* spreading floor fire extinguished by **player-picked-up Deluge water aura**, and *Entrapping Roots* baited onto Ragnaros to freeze him for burn!
- **WHAT THE PLAYER SEES:** **Masterclass in Fire Visual Variety & Multi-Stage Readability:**
  - *Sulfuras Smash* never looks like generic fire: bright circular impact crater telegraph → hammer slams → **three crisp tall rolling walls of orange-gold magma** sliding along radial rays so safe wedges between them read instantly.
  - *Engulfing Flames* lights up exact architectural concentric stone bands (Front / Mid / Rear) in pulsing amber heat-shimmer `~1.5s` before erupting into roaring flames—using floor architecture itself as the band boundary!
  - *Living Meteors* glow blazing crimson-gold with clear fixate target lines and physically bounce back when struck.
  - Heroic *Breadth of Frost* creates unmistakable pale icy-blue refuge circles directly inside an inferno—peak warm-vs-cool focal contrast!
- **ENGINEERING PROPOSAL FOR ANVIL2D:** **Multi-Stage Impact-to-Wave Spawner** (`slamPoint -> spawnRadialWaves(count=3, spreadAngle)`), **Architectural Band Ignition** (pre-defined floor sector masks glowing prior to flame eruption), and **Knockback-Redirectable Fixate Hazard** (*Living Meteor*).
- **KIZUNA APPLICATION:** Premier reference for **Sunken Foundry / Fire Sovereign Bosses** and **KIZUNA Fireball / Meteor / Ring of Fire Variety**—proving one fire boss can have 5 completely unmistakable silhouettes (crater slam, rolling wave walls, concentric floor bands, chasing knockback meteors, and glowing traps).

### `WOW4-BWD-ATRAMEDES` — Atramedes (Blackwing Descent, Patch 4.0)
- **VERIFIED MECHANICS:** Blind black dragon who tracks players purely via a visible **Sound Resource Bar (`0–100`)**. Getting hit by *Sonar Pulses* (expanding golden acoustic floor rings), *Modulation*, or *Sonic Breath* adds Sound; reaching `100` Sound causes Atramedes to unleash lethal *Searing Flame* / instant kill. Around the circular hall stand **10 Ancient Dwarven Shields (Gongs)**—clicking a gong emits a loud ring that **interrupts Searing Flame**, stuns Atramedes, and resets raid Sound, **destroying that gong permanently** (finite encounter resource!). During Air Phase, Atramedes tracks the loudest player with sweeping **Roaring Flame Breath** laser while raining *Sonar Bombs*.
- **WHAT THE PLAYER SEES:** Clean pale-gold acoustic floor rings (*Sonar Pulse*) gliding slowly across dark stone tiles so dodging feels rhythmic and fair; interactive bronze Dwarven Gongs gleam along the perimeter walls so remaining interrupts are physically countable in the world.
- **ENGINEERING PROPOSAL FOR ANVIL2D:** **Finite Interactive Arena Props** (destructible perimeter bells/pillars that interrupt boss ultimates and visually shatter once used) + **Slow Traveling Ring Projectiles**.
- **KIZUNA APPLICATION:** Inspires **Interactive Citadel Bell/Gong Interrupt Mechanics** in KIZUNA boss chambers.

### `WOW4-BOT-CHOGALL` & `WOW4-BOT-SINESTRA` (Bastion of Twilight, Patch 4.0)
- **`WOW4-BOT-CHOGALL`:**
  - *Verified Mechanics:* Introduces a personal **Corrupted Blood (`0–100`)** meter increased by avoidable void mechanics (*Crash* shadow puddles, *Corrupting Adherent* blood pools). Crossing `25 / 50 / 75 / 100` visually mutates the player's body (purple shadow veins → vomiting cone → dark tentacles → monstrous transformation with `+100%` damage & unhealable state!).
  - *Visual Lesson:* Progressive diegetic body/aura transformation communicates risk-reward resource corruption cleanly right on the character silhouette.
- **`WOW4-BOT-SINESTRA` (Heroic-Only Climax):**
  - *Verified Mechanics:* *Wrack* (jumping shadow DoT escalating damage exponentially until dispelled cleanly onto two fresh targets—tactical dispel cadence), **Twilight Slicer** (two glowing violet **Twilight Orbs** spawn and fixate two separate players while linked by a **deadly slicing magenta laser beam stretched between them**—forcing both players to coordinate parallel kiting paths so the tether never bisects the raid!), *Flame Breath*, and *Twilight Carapace* egg-burn phase.
  - *Visual Lesson:* **Tethered Twin-Orb Laser Slicer**—two clear moving orb anchors connected by a razor-bright cutting beam is one of the highest-readability spatial positioning mechanics ever designed. Directly informs KIZUNA **Tether / Bungee / Twin-Crystal Beam** clarity!

### `WOW4-DS-DEATHWING` — Spine of Deathwing & Madness of Deathwing (Dragon Soul, Patch 4.3)
- **VERIFIED MECHANICS:**
  - *Spine of Deathwing:* Entire arena IS Deathwing's flying back! Standing unevenly on Left vs. Right side triggers **"Deathwing feels players on his left/right... he's about to roll!"**, physically tilting the dragon and throwing un-anchored players off into the sky unless tethered inside *Grasping Tendrils* pits; players feed `9` *Corrupted Bloods* to an *Amalgamation* until it reaches `Nuclear Blast`, blowing open an armor plate to expose the *Burning Tendon*!
  - *Madness of Deathwing:* Four rock-island platforms aided by the 4 Dragon Aspects (each granting a unique arena buff—*Time Zone* bubble slowing projectiles/asteroids, *Spellweaving*, *Dream* personal damage-reduction button); defeating each platform's limb sacrifices that Aspect's buff for the remaining platforms, culminating in *Elementium Bolt* (giant descending fiery asteroid slowed by the golden *Time Zone* dome) and final head burn.
- **WHAT THE PLAYER SEES:** *Time Zone* (golden translucent dome visibly slowing an incoming blazing asteroid in mid-air) proves how **visible time-dilation zones** create unforgettable tactical clarity; *Spine*'s glowing molten armor cracks clearly telegraph plate separation.
- **KIZUNA APPLICATION:** Inspires **Horological Time-Dilation Zones** in KIZUNA's Citadel/Astral arenas (golden astrolabe dome visibly slowing enemy projectiles inside its ring!).
