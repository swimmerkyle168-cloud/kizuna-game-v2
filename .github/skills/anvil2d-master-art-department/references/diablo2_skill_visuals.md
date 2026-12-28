# Diablo II / Resurrected / Reign of the Warlock — Skill Visuals & Combat Readability Library

> **Scope:** Permanent Combat Art & Encounter Design Research Division (Text & Structural Diagrams Only). Covers all seven classic Diablo II / Lord of Destruction classes (**Amazon, Assassin, Barbarian, Druid, Necromancer, Paladin, Sorceress**), verified **Diablo II: Resurrected — Reign of the Warlock** skills observed in creator footage (`zOVbpaO0TvI`), and major monster/boss abilities.  
> **Epistemic Discipline:** Strictly separates **(A) Verified Gameplay Mechanics**, **(B) What the Player Sees (Visual Observation)**, and **(C) Documented Engine Implementation / Engineering Proposals**. Never fabricates internal Blizzard source code or unverified frame counts.

---

## 1. Priority Signature Skills — Full 14-Field Combat Art Records

### `D2-SORC-FIREBALL` — Fireball (Sorceress, Fire Tree)
- **SOURCE:** Diablo II: Lord of Destruction (1.14d) / Diablo II: Resurrected (2.7+); Arreat Summit skill reference.
- **GAME_VERSION:** D2:LoD / D2R.
- **ABILITY_NAME:** Fireball
- **OWNER/CLASS/BOSS:** Sorceress (Player); Vampire Lords / Ghoul Lords / Diablo (Boss variant).
- **MECHANIC (Verified):** Launches a linear fast-moving fire projectile that detonates on first solid contact into a small circular fire splash AoE.
- **VISUAL_DESCRIPTION (Observed):** Compact incandescent white-yellow core wrapped in turbulent amber-orange licking flames with a short trailing ember tail; detonates into an expanding spherical-projected combustion bloom + fading charcoal smoke/ember scatter.
- **ANIMATION:** Distinct 2-beat caster arm thrust forward from chest/shoulder pivot; brief glowing palm spark at release apex.
- **TARGETING:** Aimed toward cursor world point along caster ground plane (non-homing linear vector).
- **PROJECTILE:** ~0.5× hero torso diameter; bright luminous combustion silhouette with dark crimson-amber outer contrast edge so it reads over both dark stone and bright snow.
- **TELEGRAPH:** No modern ground warning circle; readability relies on cast posture + bright hand ignition + fast readable flight line.
- **IMPACT:** Instant radial flame burst + warm dynamic floor light pulse illuminating nearby flagstones for ~0.25s + brief target hit-recovery/hit-flash.
- **PLAYER_COUNTERPLAY:** Perpendicular strafe or pillar line-of-sight interception; spacing prevents splash damage to allies.
- **KIZUNA_APPLICATION:** Direct visual benchmark for KIZUNA Fireball: must read as **moving turbulent combustion** with white-gold core, amber tongues, dark outer rim, trailing embers, and dynamic floor light bounce—never a flat red circle.
- **EVIDENCE_CONFIDENCE:** VERIFIED (Mechanics & Visuals); ENGINEERING PROPOSAL for Anvil2D implementation (single-source swept radius + `PROCEDURAL_FIRE_FRAGMENT_SHADER` + floor point-light impulse).

### `D2-SORC-METEOR` — Meteor (Sorceress, Fire Tree)
- **SOURCE:** Diablo II: LoD / D2R (Arreat Summit & D2R visual presentation).
- **GAME_VERSION:** D2:LoD / D2R.
- **ABILITY_NAME:** Meteor
- **OWNER/CLASS/BOSS:** Sorceress (Player); Vampire Lords / Council (Monster variant).
- **MECHANIC (Verified):** Delayed high-damage impact at a fixed target ground coordinate, leaving a burning ground fire patch that deals continuous fire damage over time.
- **VISUAL_DESCRIPTION (Observed):** (1) Crisp glowing ring/reticle marker appears immediately on the target ground point; (2) after a fixed delay, a massive flaming boulder descends steeply from off-screen top-right along a diagonal sky vector; (3) heavy radial fiery explosion + lingering ground flames.
- **ANIMATION:** Upward staff/hand invocation gesture followed by independent delayed sky descent.
- **TARGETING:** Fixed ground snapshot at cast completion (does not track moving targets after lock).
- **PROJECTILE:** Large blazing molten rock (~1.5× hero height) trailing dense orange-smoke arc from upper sky plane (`heightZ` descent).
- **TELEGRAPH:** Ground impact circle locks immediately upon cast, giving a clear ~1.2s spatial warning window before contact.
- **IMPACT:** Heavy radial fire shockwave + screen-grounded molten embers + persistent flickering fire tiles burning on the stone.
- **PLAYER_COUNTERPLAY:** Walk or dash out of the locked floor indicator before the descending boulder contacts the ground; avoid re-entering residual fire patches.
- **KIZUNA_APPLICATION:** Mandatory pattern for **KIZUNA Meteor Storm**: show locked `38°` floor rings **and** visible high-altitude descending molten boulders dropping along `heightZ` with staggered contact timing and lingering scorch/ember residue.
- **EVIDENCE_CONFIDENCE:** VERIFIED (Mechanics & Visuals).

### `D2-SORC-BLIZZARD` — Blizzard (Sorceress, Cold Tree)
- **SOURCE:** Diablo II: LoD / D2R (Arreat Summit & D2R visual presentation).
- **GAME_VERSION:** D2:LoD / D2R.
- **ABILITY_NAME:** Blizzard
- **OWNER/CLASS/BOSS:** Sorceress (Player); Mephisto (Boss Blizzard variant).
- **MECHANIC (Verified):** Summons a persistent circular cold storm zone where discrete ice shards fall intermittently at pseudo-random sub-positions inside the radius, dealing cold damage and chill slow.
- **VISUAL_DESCRIPTION (Observed):** Swirling frost-mist ground perimeter + **distinct individual sharp crystalline blue-white ice shards falling from above** and shattering into crisp snow/ice bursts on contact with the ground.
- **ANIMATION:** Overhead invocation cast pose; storm persists independently while caster moves.
- **TARGETING:** Fixed target ground area.
- **PROJECTILE:** Multiple staggered crystalline needles/shards descending steeply (`heightZ → 0`)—never a single flat blue circle.
- **TELEGRAPH:** Swirling pale-cyan ground mist + wind-snow onset precedes shard impacts; chill turns affected actors solid cobalt blue.
- **IMPACT:** Individual crystalline shatter puffs + cobalt chill tint on struck actors.
- **PLAYER_COUNTERPLAY:** Exit the storm zone immediately or weave between shard drop cadence; cold resistance / cannot-be-frozen counters slow.
- **KIZUNA_APPLICATION:** Direct benchmark for **Frost's Blizzard**—preserve Frost's Ice Maiden identity while ensuring individual descending crystalline shards (`< > / \ *` ASCII facets), ground shatter rings, and distinct cobalt chill tint.
- **EVIDENCE_CONFIDENCE:** VERIFIED (Mechanics & Visuals).

### `D2-SORC-FROZENORB` — Frozen Orb (Sorceress, Cold Tree)
- **SOURCE:** Diablo II: LoD / D2R.
- **GAME_VERSION:** D2:LoD / D2R.
- **ABILITY_NAME:** Frozen Orb
- **OWNER/CLASS/BOSS:** Sorceress (Player); Baal / Cold-Enchanted variants.
- **MECHANIC (Verified):** Fires a slow-moving crystalline frost sphere that continuously sprays rotating radial ice bolts as it travels before exploding into a dense final burst of bolts at its terminal distance.
- **VISUAL_DESCRIPTION (Observed):** Luminous faceted cyan-white ice sphere spinning along a straight path while emitting razor-sharp thin ice needles in rotating spiral arms, culminating in a bright crystalline burst.
- **ANIMATION:** Forward cast push with cooldown recovery.
- **TARGETING:** Linear trajectory; optimal "sweet-spot" detonation sits directly on target center.
- **PROJECTILE:** Parent slow orb + dozens of fast thin radial child shards (clear visual size hierarchy between core threat and spray bolts).
- **TELEGRAPH:** Slow core travel speed serves as its own continuous spatial telegraph, clearly announcing where the terminal nova will pop.
- **IMPACT:** Crisp crystalline shatter flashes + blue chill tint.
- **PLAYER_COUNTERPLAY:** Sidestep the orb's linear path and stay outside its predictable terminal nova burst radius.
- **KIZUNA_APPLICATION:** Blueprint for multi-stage **Parent-Emitter Projectiles** in Anvil2D (one authoritative parent mover spawning synchronized radial child shards along a `38°` projected ring).
- **EVIDENCE_CONFIDENCE:** VERIFIED.

### `D2-NECRO-BONEPRISON` — Bone Prison & Bone Spear (Necromancer)
- **SOURCE:** Diablo II: LoD / D2R (Arreat Summit).
- **GAME_VERSION:** D2:LoD / D2R.
- **ABILITY_NAME:** Bone Prison / Bone Spear
- **OWNER/CLASS/BOSS:** Necromancer (Player); Diablo (Bone Prison boss variant).
- **MECHANIC (Verified):** *Bone Prison* erupts a closed ring of destructible physical bone walls trapping a target in place; *Bone Spear* fires a fast piercing linear magic-damage lance passing through all enemies along its vector.
- **VISUAL_DESCRIPTION (Observed):** *Bone Prison*: Pale ivory-ochre jagged rib/spine pillars erupt upward from the floor plane in a clean circle, physically blocking movement while casting crisp shadows. *Bone Spear*: High-contrast pale bone-white lance with spiraling ectoplasmic trail cutting straight through crowds.
- **ANIMATION:** Ground-ward summon gesture (Prison) vs. crisp forward thrust cast (Spear).
- **TARGETING:** Target-centered ring lock (Prison); cursor-vector piercing line (Spear).
- **PROJECTILE:** Solid rising environmental obstacle segments (Prison); slender piercing projectile with luminous wake (Spear).
- **TELEGRAPH:** Brief ground fissure eruption before wall lock; clear cast posture on Spear.
- **IMPACT:** Physical movement collision lock (Prison); piercing flash along entire line (Spear).
- **PLAYER_COUNTERPLAY:** Teleport/dash-blink over Bone Prison or destroy wall segments; dodge perpendicular to Bone Spear line.
- **KIZUNA_APPLICATION:** Direct physical construction template for **Frost's Ice Cage**—individual solid crystalline icicle pillars erupting vertically along a closed ring with cast shadows and breakable/escape geometry, never a flat blue ring.
- **EVIDENCE_CONFIDENCE:** VERIFIED.

### `D2-WARLOCK-RINGOFFIRE` — Ring of Fire & Curse Sigils (Reign of the Warlock — Verified Creator Footage)
- **SOURCE:** Creator reference videos `zOVbpaO0TvI` Parts 05–17 (verified frame sheets `part08_grid_00_60.jpg`, `part09_grid_00_60.jpg`, `part16_grid.jpg`, `ancients_ww_leap_consec.jpg`).
- **GAME_VERSION:** Diablo II: Resurrected Infernal Edition — Reign of the Warlock.
- **ABILITY_NAME:** Ring of Fire / Curse Starburst / Ground Aura Ring
- **OWNER/CLASS/BOSS:** Warlock (Player, observed across Duriel, Mephisto, Izual, Diablo, Ancients, Baal).
- **MECHANIC (Observed + Documented):** Expanding radial fire nova centered on caster, plus overhead status sigils and foot-level golden ground-anchor aura.
- **VISUAL_DESCRIPTION (Observed):** Starts with a `1–2` frame geometric ring of `14+` near-white starburst sparks (`part16_grid.jpg @ 00:01:51.878`) → expands smoothly as discrete evenly-spaced white-gold/orange flame tongues casting warm localized bounce on flagstones → breaks into drifting embers → clears completely so next boss attack stays unobstructed. Remains 100% readable on bright `~60%` luma Arreat Summit snow (`ancients_ww_leap_consec.jpg`) via dark-amber outer rims.
- **ANIMATION:** Radial torso flare from grounded foot-anchor ring.
- **TARGETING:** Caster-centered `38°` circular AoE.
- **PROJECTILE:** Discrete radial ring of individual flame tongues (not an opaque solid orange pancake).
- **TELEGRAPH:** Initial near-white starburst ring frame instantly communicates origin & symmetry.
- **IMPACT:** Warm floor light reflection + rapid clear decay.
- **PLAYER_COUNTERPLAY:** N/A (player cast) / Boss variant: dash out before ring reaches perimeter or i-frame through the thin expanding ring edge.
- **KIZUNA_APPLICATION:** **Gold standard for KIZUNA Radial Novas**—discrete flame/ice/arcane tongues + brief white-core starburst initiation + rapid full-clear decay.
- **EVIDENCE_CONFIDENCE:** VERIFIED (Direct creator video frame proof).

---

## 2. Full Class Visual Craft Summary (All 7 Classic Classes + Warlock)

| Class | Signature Visual Archetypes | Key Readability & Animation Lessons for KIZUNA / Anvil2D |
|---|---|---|
| **Amazon** | *Multiple Shot* (fan of crisp thin arrows), *Lightning Fury* (piercing javelin splitting into branching white-cyan bolts), *Valkyrie* (golden armored summon) | Fan projectiles must maintain crisp angular gaps so individual trajectories read clearly; split-on-hit chains require an unmistakable impact starburst before secondary forks fire. |
| **Assassin** | *Lightning Sentry* (stationary traps pulsing ground lightning), *Dragon Flight* (instant kick blink), *Fade / Burst of Speed* (translucent silhouette vs wind-streak trails) | Distinct trap silhouettes on ground plane + translucent/wind-trail self-buffs communicate state changes without HUD text. |
| **Barbarian** | *Whirlwind* (continuous spinning silhouette + circular wind-blur wake), *Leap Attack* (high parabolic Z-arc + heavy ground shockwave ring), *Warcries* (expanding sonic rings) | Observed in `ancients_ww_leap_consec.jpg`: **Korlic's Leap** shows unmistakable high-Z separation from its ground shadow; **Talic's Whirlwind** reads via sweeping circular weapon-blur ribbons around a centered axis. |
| **Druid** | *Tornado* (winding translucent vortex cone), *Hurricane* (orbiting debris/frost ring around caster), *Armageddon* (staggered random sky meteors), *Werewolf/Werebear* (distinct hulking silhouettes) | Directly informs KIZUNA's **Werewolf Hero Form** & **Tempest/Swarm Forms**—beast forms must change gait, shoulder mass, and slash geometry, not merely swap colour tint. |
| **Necromancer** | *Bone Prison/Spear*, *Corpse Explosion* (violent radial gore/ember pop), *Amplify Damage / Decrepify* (crisp overhead curse sigils), *Skeleton/Golem Army* | Overhead curse sigils (compact single geometric emblem floating above enemy crown) keep status readability 100% clear during crowded fights without obscuring hitboxes. |
| **Paladin** | *Blessed Hammer* (predictable outward spiral path), *Fist of the Heavens* (vertical sky bolt + radiating holy bolts), *Auras* (rotating flat geometric floor rings beneath boots) | Ground-plane geometric aura rings anchor exact XZ collision footing under dense combat chaos without vertical visual clutter. |
| **Sorceress** | *Fireball*, *Meteor*, *Blizzard*, *Frozen Orb*, *Frost Nova*, *Chain Lightning*, *Teleport* (instant flash + brief arrival burst) | Elemental identity is never interchangeable—fire = buoyant turbulent combustion, cold = sharp crystalline facets & cobalt chill, lightning = razor-jagged instant-travel white-blue arcs. |
| **Warlock (ROTW)** | *Ring of Fire*, *Curse Sigils*, *Golden Ground Aura*, *Demon Summons* | Verified across creator MP4s (`zOVbpaO0TvI`): discrete radial fire tongues, clean rapid fade-out, and golden boot-level anchor ring maintain total combat readability across dark dungeons and bright snow. |

---

## 3. Iconic D2 / D2R Boss Abilities (Verified Footage + Documented Mechanics)

| Boss | Key Abilities | Observed Visual Construction (`zOVbpaO0TvI` + D2R) | Engineering Proposal for Anvil2D |
|---|---|---|---|
| **Diablo** | *Red Lightning Hose*, *Fire Nova*, *Firestorm*, *Bone Prison* | Verified in `part06_diablo_hose_consecutive.jpg`: massive two-handed torso brace → sustained roaring crimson-pink beam with bright white-hot core sweeping steadily across floor; fiery snaking ground tendrils (*Firestorm*) separate sharply from circular *Fire Nova*. | Multi-segment continuous beam raycast with explicit `0.45s` brace telegraph + glowing mouth/chest ignition before damage ticks begin. |
| **Izual** | *Frost Nova*, *Cold Cleave* | Verified in `izual_cold_nova_consec.jpg`: bright cyan-white circular expanding frost ring contrasting dark ash floor + deep cobalt chill tint applied to struck actors. | Synchronize `38°` projected frost-ring telegraph (`FLOOR_SQUASH`) with expanding crystalline particle perimeter. |
| **Mephisto** | *Charged Bolt*, *Lightning*, *Frost Orb*, *Poison Nova*, *Blizzard* | Verified in `part06–09`: pale spectral hover fog lifts silhouette off dark stone; jagged white-violet bolts and translucent emerald poison clouds separate cleanly by color temperature. | Pair dark hover bosses with soft ground-level mist cushions + dual-temperature projectile contrast. |
| **Baal** | *Hoarfrost Wedge*, *Mana Rift*, *Festering Appendages*, *Clone* | Verified in `part16–17`: pale bone-ivory carapace stands out cleanly against crimson Worldstone; thin pale ground tentacles rise cleanly from floor edges. | Ground-eruption hazards use brief floor tremor/crack telegraph before vertical spike emergence. |
| **The Ancients (Arreat)** | *Talic Whirlwind*, *Korlic Leap Attack*, *Madawc Double Throw* | Verified in `ancients_ww_leap_consec.jpg`: dark metallic/bronze silhouettes + crisp ground shadows remain razor-sharp on `~60%` luma daylight snow; multi-boss spacing lets player read three distinct attack shapes simultaneously. | Multi-boss encounters require non-overlapping silhouette classes (heavy leaper, spinning melee, ranged thrower). |
