KIZUNA handoff for Google AI Studio — Part 3 of 4. Read Parts 1 and 2 first. This part is the universal projection law for skills and spells.

## Part 3 — The universal projection law (skills and spells)

Every skill and spell projection in the game obeys one law. It is the same law for every boss, because it is a law about how things work in this world, not a style choice per boss.

### 3.1 The law

**A projection is born from the spirit's body, at a measured socket, in the spirit's own material and element, and it follows a physical path: origin, travel, contact, result.**

- **Origin:** the projectile or effect starts attached to the body at the release frame, at the measured socket (muzzle, claw, hand, mouth). It is never pasted in from nowhere. (Research: "projectile BORN ATTACHED at the release frame." See `research/projectile-origin-report.md`.)
- **Body first:** the five-beat grammar is Character Intent, Body Motion, Attack, Result. The body moves first; the effect follows. The attack must read with all effects disabled (black-fill silhouette test). 80% character motion, 20% effect.
- **Material:** the projection is made of the spirit's own material. Moonhowl throws ice and stone because she is a spectral wolf of frost; her boulders are ground-swiped rock, lobbed in an arc, each with its own landing circle. Vespa's stinger is a thrust, not a projectile, because it stays attached to her body. A fire spirit throws fire; a frost spirit throws frost. Never a generic glow.
- **Physical path:** a thrown thing arcs and lands; a beam travels straight; a shockwave spreads on the ground; a howl spreads as rings. The path matches the Excel's PROJECTILE_BEHAVIOR and COLLISION_TYPE. A lobbed boulder does not fly flat. A ground shock does not float.
- **Contact:** the hit is a separate asset from the body and from the projectile: a claw slash, a frost burst, a shockwave ring. Contact effects are never copies of body panels.
- **Result:** the impact leaves a readable mark (burst, crater, lingering zone) for the duration the Excel states, then clears.

### 3.2 The Excel governs the mechanics

For every attack, read the workbook first. The columns are: ATTACK_CLASS, TELEGRAPH_REQUIRED, TELEGRAPH_TYPE, TELEGRAPH_DURATION_FRAMES, PROJECTILE_SPAWN, PROJECTILE_BEHAVIOR, COLLISION_TYPE, DODGE_READ, BULLET_HELL_NOTE. Classification totals across the 140 attacks: PROJECTILE 46, AOE_FIELD 35, MELEE_COLLISION 29, and the rest are combinations. Telegraphs: 137 yes, 3 no (self-buffs only).

Rules:
- Where the workbook class label disagrees with the attack text, **the text governs**. (Moonhowl A01/A02 are flagged for this.)
- "3-6 s" in concept text means **ample readable warning** (the full telegraph shape visible from the start of the windup, bright, complete). It does not mean stretching the windup. Windup stays at class duration: Quick 30f, Medium 50f, Heavy 75f, Sig 65f, OHK 105f.
- Counts and sizes that the Excel does not specify are **NOT SPECIFIED IN EXCEL**. Never invent them. Flag them for Kyle.
- Telegraphs are ground indicators: circles, arrows, and zones on the floor plane, showing the player where the danger is. Always show them clearly, on the floor, not floating.
- Projectiles are separate runtime entities after release. They are not part of the body sprite.

### 3.3 Per-boss theming (realistic to the spirit)

Each boss's projections must look like something that spirit would actually produce, as if it were a real creature with a real body and real materials:

- Moonhowl (spectral frost wolf): ice, frost, stone, cold. Boulders are swiped from the ground. Claws leave cyan crescent slashes. Howls leave expanding rings. Red paws are residual heat that fades, not wounds.
- Vespa (wasp queen): stinger thrusts (attached), needle volleys (linear, not homing), golden crescent blades. Her A03 is a single linear stinger, not homing.
- Wobble (penguin king): mallet strikes, ground shocks (radial circles on the floor), thrown tomatoes (hand-thrown, joke item, stays).
- Lina Reverse (fire sorceress): fire, shared fire style, never a shared release object. Load, blade moves, slash becomes lash. No projectile substitution.
- Every other boss: read its Excel rows and its approved art, and theme the projections to its element, its weapon, and its body. If you cannot tell from the Excel and the art what a projection should be made of, stop and flag it. Do not guess.

### 3.4 What a finished projection looks like

For one attack, the finished set is: body frames (5 stages), telegraph (ground shape, 512x256 transparent), projectile (separate transparent PNG, if the Excel says it spawns one), contact effect (separate transparent PNG), impact effect (separate transparent PNG), trail (if it moves across frames), sockets (measured per frame, including the release socket and the contact point). The Moonhowl checkpoint in this zip is the worked example of that set.
