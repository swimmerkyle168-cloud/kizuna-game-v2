# Kizuna — Item Affix System: prefixes, suffixes, base types, items by rarity

233 named items: 171 Unique, 23 Mythic, 39 Set (13 sets x 3 pieces). D2-style affix system: prefixes are damage, suffixes are stats.

## Item rules (Kyle, Dec 12-13)

- Every named item rolls its affix values PER DROP inside the band for its rarity. Uniques, mythics, and set items all roll. Two copies of the same item can differ. A perfect roll is the chase.
- Affix counts: Magic 2, Rare 3, Unique 4, Mythic 5, Set 5. Prefix/suffix split inside those counts.
- Magic and rare items roll random affix identities from the pool; names generated from affixes. Named items keep fixed affix identities; values roll.
- One affix per group per item. Duplicates can never stack.
- Slot pools: weapons roll the damage pool, shields lean defense suffixes, charms lean utility suffixes.
- Mechanic affixes are theme-locked: Ember/Ignite fire only, Brittle/Glacial frost only, Voltaic lightning only, Null void only, Toxic poison only.
- Affix tiers are NOT gated. Any tier can roll on any drop. Rarity sets the band, luck sets the roll.
- Removed: homing, multishot, splitshot, boss influence, ethereal, sockets (for now).
- Crit damage is uncapped. Crits start at x2; Crit Damage affix raises the multiplier.
- Base stats roll in ranges on every rarity. Set items use Mythic bands; their edge is the set bonus.

## Affix pool

| Affix (key) | Side | Group | Rolls on | Element lock | What it does | Magic | Rare | Unique | Mythic/Set |
|---|---|---|---|---|---|---|---|---|---|
| Enhanced Damage (edmg) | Prefix | damage% | Weapons | — | +% weapon damage. Tier names: Jagged / Deadly / Vicious / Brutal / Massive by roll. | 15–30% | 30–50% | 50–75% | 75–105% |
| Flat Damage (flatdmg) | Prefix | flatdamage | Weapons | — | Adds flat damage to every hit, before % multipliers. | +1–2 | +2–3 | +3–5 | +5–7 |
| Flat Elemental Damage (flatele) | Prefix | flatelemental | Weapons | Item element | Adds flat elemental damage per hit (fire/frost/lightning/poison/void). | 1–3 | 2–4 | 3–6 | 5–8 |
| Elemental Damage % (eledmg) | Prefix | elemental% | Weapons, Charms | Item element | +% damage of one element. The build-defining affix. | 8–13% | 13–18% | 18–25% | 25–32% |
| Crit Chance (precise) | Prefix | critchance | Weapons, Charms | — | Chance to crit. Cap 75%. | 8–12% | 12–18% | 20–25% | 25–30% |
| Crit Damage (critdmg) | Prefix | critdamage | Weapons, Charms | — | +% crit damage. Crits start at x2; this raises the multiplier. No cap. | +10–20% | +20–30% | +30–45% | +45–60% |
| Crushing Blow (crush) | Prefix | crushing | Weapons | — | Chance on hit to deal a % of the enemy current health. Boss killer. | 3–5% | 5–8% | 8–12% | 12–16% |
| Deadly Strike (deadly) | Prefix | deadly | Weapons | — | Chance to deal double damage. Rolls separately from crit, so both can proc. | 5–8% | 8–12% | 12–18% | 18–25% |
| Open Wounds (wounds) | Prefix | bleed | Weapons | — | Chance to bleed: damage over time that ignores armor. | 8–12% | 12–18% | 18–25% | 25–32% |
| Fire Rate (swift) | Prefix | firerate | Weapons, Charms | — | +Fire rate on all shots (drop skills + auto-weapons). Swift and Haste merged. | 8–13% | 13–18% | 18–23% | 23–28% |
| Pierce (pierce) | Prefix | pierce | Weapons | — | Shots pass through one extra enemy. | +1 (fixed) | +1 (fixed) | +1 (fixed) | +1 (fixed) |
| AoE Size (heavy) | Prefix | aoe | Weapons, Charms | — | +Area of effect size. | 12–18% | 18–24% | 25–30% | 30–35% |
| Projectile Speed (quick) | Prefix | projspeed | Weapons, Charms | — | +Projectile speed. Quick and Quickness merged. | 8–13% | 13–18% | 18–23% | 23–28% |
| Projectile Size (projsize) | Prefix | projsize | Weapons | — | Bigger projectiles, easier hits. | 10–15% | 15–22% | 22–30% | 30–40% |
| Projectile Range (projrange) | Prefix | projrange | Weapons | — | Projectiles travel further before dying. | 10–15% | 15–20% | 20–28% | 28–36% |
| Bounce (bounce) | Prefix | bounce | Weapons | — | Projectile bounces to another enemy after hitting. Does not add projectiles. | +1 (fixed) | +1 (fixed) | +1 (fixed) | +1 (fixed) |
| +Element Skill Levels (skilllvl) | Prefix | skilllevels | Weapons, Charms | Item element | +Levels to skills of one element. Each level raises skill damage. | +1 (fixed) | +1 (fixed) | +1 (fixed) | +1–2 |
| +Drop Skill Levels (droplvl) | Prefix | droplevels | Weapons, Charms | — | +Levels to drop skills. Drop skills hit harder and open build diversity. | +1 (fixed) | +1 (fixed) | +1 (fixed) | +1–2 |
| Signature Damage % (sigdmg) | Prefix | sigdamage | All | — | +% damage for the item signature spell/effect. | 10–15% | 15–22% | 22–30% | 30–40% |
| Elite/Boss Damage % (bossdmg) | Prefix | bossdamage | Weapons | — | +% damage to elites and bosses. | 8–12% | 12–18% | 18–25% | 25–35% |
| Execute Damage % (execute) | Prefix | posture | Weapons | — | +% damage to low-health enemies. | 10–15% | 15–20% | 20–28% | 28–36% |
| Opening Damage % (opener) | Prefix | posture | Weapons | — | +% damage to full-health enemies. Same group as Execute: one or the other. | 10–15% | 15–20% | 20–28% | 28–36% |
| Ailment Magnitude % (ailment) | Prefix | ailment | Weapons, Charms | Item element | Stronger ignite / chill / shock / poison from your element. | 10–15% | 15–22% | 22–30% | 30–40% |
| Elemental Penetration % (pen) | Prefix | penetration | Weapons | Item element | Ignores part of enemy resistance to your element. | 5–8% | 8–12% | 12–18% | 18–25% |
| Knockback (knockback) | Prefix | control | Weapons | — | Hits push enemies back. Draft units, tune in code. | 4–6 | 6–9 | 9–13 | 13–18 |
| Stun Chance (stun) | Prefix | control | Weapons | — | Chance to stun on hit. Same group as Knockback. | 3–5% | 5–7% | 7–10% | 10–14% |
| Slow on Hit % (slowhit) | Prefix | slow | Weapons | — | Hits slow enemies. Strength rolls; duration fixed in code. | 8–12% | 12–16% | 16–22% | 22–28% |
| Ember (fireA) | Prefix | mechanic | Weapons, Charms | Fire only | Fire Patch left on kill (burn/slow duration). | 25–35f | 35–45f | 50–60f | 60–70f |
| Ignite (fireB) | Prefix | mechanic | Weapons, Charms | Fire only | Ignite spreads to nearby enemies (duration). | 25–35f | 35–45f | 50–60f | 60–70f |
| Brittle (frostA) | Prefix | mechanic | Weapons, Charms | Frost only | Hit enemies take more damage (duration). | 25–35f | 35–45f | 50–60f | 60–70f |
| Glacial (frostB) | Prefix | mechanic | Weapons, Charms | Frost only | Deep Freeze (duration). | 25–35f | 35–45f | 50–60f | 60–70f |
| Voltaic (shock) | Prefix | mechanic | Weapons, Charms | Lightning only | Static Charge + Overload. Presence mechanic, on/off. | Presence | Presence | Presence | Presence |
| Null (voidt) | Prefix | mechanic | Weapons, Charms | Void only | Mini Singularity + Rift. Presence mechanic, on/off. | Presence | Presence | Presence | Presence |
| Toxic (venom) | Prefix | mechanic | Weapons, Charms | Poison only | Venom Stacks + Toxic Cloud + Slow. Presence mechanic, on/off. | Presence | Presence | Presence | Presence |
| Max HP (sturdy) | Suffix | maxhp | All | — | +Max HP. Now rolls in a range (was fixed +1). | +1 | +1–2 | +2–3 | +3–4 |
| Armor % (iron) | Suffix | armor | All | — | Armor: reduces damage taken. | 8–13% | 13–18% | 18–23% | 23–28% |
| Elemental Resistance % (res) | Suffix | resistance | All | One element | Reduces damage taken from one element. | 8–12% | 12–18% | 18–25% | 25–32% |
| Flat Damage Reduction (flatred) | Suffix | flatred | All | — | Every hit taken reduced by a flat amount. Strong vs chip damage. | 1 | 1–2 | 2–3 | 3–4 |
| Life Steal % (vamp) | Suffix | lifesteal | Weapons, Charms | — | Heal a fraction of damage dealt. | 6–10% | 10–15% | 20–25% | 25–30% |
| Life on Hit (loh) | Suffix | lifeonhit | Weapons, Charms | — | Flat heal per hit. Scales with fire rate. Draft values. | 1 | 1–2 | 2–3 | 3–4 |
| Life on Kill (lok) | Suffix | lifeonkill | All | — | Flat heal per kill. Scales with clear speed. Draft values. | 1–2 | 2–3 | 3–4 | 4–6 |
| HP Regen (mend) | Suffix | regen | All | — | Health regeneration per second. Mending returns, tuned. Draft values. | 0.05–0.10/s | 0.10–0.15/s | 0.15–0.25/s | 0.25–0.35/s |
| Move Speed (fleet) | Suffix | movespeed | All | — | +Move speed. | 6–10% | 10–14% | 18–23% | 23–28% |
| Dash Cooldown % (dashcdr) | Suffix | dashcdr | All | — | Dash recharges faster. | 8–12% | 12–16% | 16–22% | 22–28% |
| Extra Dash Charge (dashcharge) | Suffix | dashcharge | All | — | +1 dash charge. Unique and above only. Chase suffix. | — | — | +1 (fixed) | +1 (fixed) |
| Dodge Window (iframe) | Suffix | iframe | All | — | Longer invulnerability window per dash (frames). | +2–3f | +3–4f | +4–6f | +6–8f |
| On-Dodge Burst % (dodgeproc) | Suffix | dodgeproc | Weapons, Charms | — | After a dodge, damage spikes briefly / next shot crits. | 15–20% | 20–28% | 28–38% | 38–50% |
| Cooldown Reduction % (cdr) | Suffix | cdr | All | — | Cooldown reduction on sig, drop-skill and auto-weapon cooldowns. Hard cap 50%. | 5–8% | 8–12% | 15–20% | 20–25% |
| Magic Find (greedy) | Suffix | magicfind | All | — | Magic Find points (rarity of loot rolls). Greedy and Lucky merged; now scales by rarity. | 10–20 | 20–35 | 30–50 | 40–60 |
| Pickup Radius % (pickup) | Suffix | pickup | All | — | Loot and pickups vacuum from further away. | 15–25% | 25–40% | 40–60% | 60–85% |
| Experience Gain % (xp) | Suffix | xp | All | — | +Experience gain. | 5–8% | 8–12% | 12–18% | 18–25% |
| Bloodbath Gain % (bloodgain) | Suffix | bloodbath | All | — | Bloodbath meter fills faster. Cap/decay variants share this group. | 10–15% | 15–22% | 22–30% | 30–40% |
| Graze Gain % (graze) | Suffix | graze | All | — | Enemy bullets passing close charge your meter faster. | 10–15% | 15–22% | 22–30% | 30–40% |
| Barrier (barrier) | Suffix | barrier | All | — | Shield pool that regens out of combat. Draft values. | 1–2 | 2–3 | 3–4 | 4–6 |
| Thorns % (thorns) | Suffix | thorns | Shields, Charms | — | Reflect part of damage taken back at attackers. | 10–15% | 15–22% | 22–30% | 30–40% |
| Aura Radius/Power % (aura) | Suffix | aura | All | — | Bigger, stronger auras. For aura items. | 10–15% | 15–20% | 20–28% | 28–36% |
| Kill Streak Damage % (streak) | Suffix | streak | Weapons, Charms | — | Damage stacks per kill, decays when you stop killing. Band is max bonus. | 10–15% | 15–20% | 20–28% | 28–36% |
| Berserk Damage % (berserk) | Suffix | posture-s | Weapons, Charms | — | More damage at low health. | 10–15% | 15–20% | 20–28% | 28–36% |
| Pristine Damage % (pristine) | Suffix | posture-s | Weapons, Charms | — | More damage at full health. Same group as Berserk. | 10–15% | 15–20% | 20–28% | 28–36% |

## Base types (draft numbers, tune in code)

| Base type | Class | Base damage range | Attack speed | Implicit (rolls per drop) | Identity |
|---|---|---|---|---|---|
| Dagger | Weapon | 5–9 | Fast (1.30x) | Crit Chance +5–10% | Single-target crit fishing. Lowest base damage, fastest swings. |
| Sword | Weapon | 9–15 | Medium (1.00x) | Enhanced Damage +10–20% | Balanced all-rounder. |
| Spear | Weapon | 8–14 | Medium (1.00x) | Projectile Speed +10–18% | Reach and velocity. |
| Crossbow | Weapon | 11–18 | Slow-medium (0.85x) | Pierce +1 (fixed) | Punch through lines. Implicit pierce stacks with affix pierce. |
| Javelin | Weapon | 8–13 | Medium-fast (1.10x) | Bounce +1 (fixed) | Chain through packs. |
| Wand | Weapon | 7–12 | Medium-fast (1.10x) | Signature Damage +12–20% | Sig spell engine. |
| Staff | Weapon | 13–21 | Slow (0.70x) | Elemental Damage +12–20% | Highest base damage, slowest. Element builds. |
| Shield | Shield | — (defense base) | — | Armor +10–18% | Defense base. Suffix-leaning pool. |
| Charm (neck) | Charm | — (utility base) | — | Magic Find +10–20 | Utility base. Suffix-leaning pool. |

## Sets (13 sets, 3 pieces each)

### MOONFANG — Active
- 2-piece: 2pc +15% bullet speed
- 3-piece: 3pc WEREWOLF (+30% armor, +25% bullet speed, +2 pierce)
- Items: Fang of the Moon, Moonstone Collar, Pelt of Night

### SUNFIRE — Active
- 2-piece: 2pc +60 pyro
- 3-piece: 3pc SUNFIRE FORM (fire always active, +15% AoE, burn stacks)
- Items: Ashen Aegis, Cinder Blade, Ember Pendant

### FROSTBOUND — Active
- 2-piece: 2pc +60 frost
- 3-piece: 3pc ICE FORM (frost always active, +1 max HP, enemies shatter)
- Items: Frostbound Blade, Glacial Aegis, Winter's Heart

### VENOM — Active
- 2-piece: 2pc +1 pierce
- 3-piece: 3pc SWARM FORM (swarm attacks, +25% move speed, poison spreads)
- Items: Swarm Carapace, Swarmheart, Venomfang

### TEMPEST — Active
- 2-piece: 2pc +15% bullet speed
- 3-piece: 3pc TEMPEST FORM (+20% bullet speed, +15% AoE, chain lightning)
- Items: Tempest Aegis, Tempest Blade, Tempest Heart

### VOID — Active
- 2-piece: 2pc +1 max HP
- 3-piece: 3pc VOID FORM (+10% armor, heal on kill)
- Items: Void Aegis, Void Blade, Voidheart

### STARWEAVER — Disabled in code (later patch)
- 2-piece: 2pc +20% homing
- 3-piece: 3pc STAR FORM (homing max, +20% bullet speed)
- Items: Star Pendant, Star Shield, Star Wand

### STORMCALLER — Disabled in code (later patch)
- 2-piece: 2pc +15% AoE
- 3-piece: 3pc STORM FORM (AoE +25%, chain lightning)
- Items: Storm Pendant, Storm Shield, Storm Staff

### DRAGONLANCE — Disabled in code (later patch)
- 2-piece: 2pc +1 pierce
- 3-piece: 3pc DRAGON FORM (pierce +2)
- Items: Dragon Lance, Dragon Pendant, Dragon Shield

### THUNDERBOLT — Disabled in code (later patch)
- 2-piece: 2pc +15% bullet speed
- 3-piece: 3pc THUNDER FORM (+30% bullet speed, +15% fire rate)
- Items: Thunder Pendant, Thunder Shield, Thunderbolt

### DEADEYE — Disabled in code (later patch)
- 2-piece: 2pc —
- 3-piece: 3pc DEADEYE FORM (+20% homing)
- Items: Deadeye, Deadeye Pendant, Deadeye Shield

### AEGIS — Disabled in code (later patch)
- 2-piece: 2pc +15% armor
- 3-piece: 3pc AEGIS FORM (+40% armor, +1 max HP)
- Items: Aegis Blade, Aegis Pendant, Aegis Shield

### CROWN — Disabled in code (later patch)
- 2-piece: 2pc +10 MF
- 3-piece: 3pc CROWN FORM (+25 MF, +1 max HP, Magic Find)
- Items: Crown Blade, Crown Jewel, Crown Shield

## Unique items (171)

### Abyss Pearl — Unique · Charm (neck) · neck · void
- Base stat (roll range): Max HP +2–4
- Prefixes: Null
- Suffixes: Max HP, Armor %, Magic Find
- Roll ranges (per drop): Max HP: +2–3 · Armor %: 18–23% · Magic Find: 30–50 · Null: Presence
- What it does: No signature spell. Power is base stat and affixes. Affixes: Max HP, Armor %, Magic Find, Null.
- Lore: "It glows with light that never was. The deep keeps its own counsel."
- ID: abysspearl · trait keys: sturdy, iron, greedy, voidt

### Baron's Goblet — Unique · Charm (neck) · hand · physical
- Base stat (roll range): Magic Find +12–19%
- Prefixes: AoE Size
- Suffixes: Magic Find, Pickup Radius %, Armor %
- Roll ranges (per drop): Magic Find: 30–50 · Pickup Radius %: 40–60% · Armor %: 18–23% · AoE Size: 25–30%
- Effect: effect key `gobletshot` · spell GOBLET SHOT · pattern arc · cooldown 600f / 10s
- What it does: GOBLET SHOT (signature spell (periodic auto-cast)), arc pattern, every 10s. Affixes: Magic Find, Pickup Radius %, Armor %, AoE Size.
- Lore: "He drank to every victory. The cup outlasted them all."
- ID: baronsgoblet · trait keys: greedy, pickup, iron, heavy

### Captain's Compass — Unique · Charm (neck) · neck · physical
- Base stat (roll range): Max HP +1–3
- Prefixes: none
- Suffixes: Max HP, Magic Find, Pickup Radius %, Armor %
- Roll ranges (per drop): Max HP: +2–3 · Magic Find: 30–50 · Pickup Radius %: 40–60% · Armor %: 18–23%
- Effect: effect key `cannonbarrage` · spell CANNON BARRAGE · cooldown 900f / 15s
- What it does: CANNON BARRAGE (signature spell (periodic auto-cast)), every 15s. Missile barrage: telegraphed target circles, then cannon missiles land. One of the three original signature spells — implemented in its own cast function, so no pattern field in the spell table. Affixes: Max HP, Magic Find, Pickup Radius %, Armor %.
- Lore: "It points to treasure. Or trouble. The captain never learned the difference."
- ID: captainscompass · trait keys: sturdy, greedy, pickup, iron

### Cinder Crown — Unique · Charm (neck) · neck · fire
- Base stat (roll range): Max HP +1–3
- Prefixes: Ember
- Suffixes: Max HP, Armor %, Magic Find
- Roll ranges (per drop): Ember: 50–60f · Max HP: +2–3 · Armor %: 18–23% · Magic Find: 30–50
- Effect: effect key `holyfire` · spell HOLY FIRE AURA
- What it does: HOLY FIRE AURA (item effect (not a periodic signature spell)). Always-on aura while equipped: enemies within 120px take damage every 60 frames (1s). Affixes: Ember, Max HP, Armor %, Magic Find.
- Lore: "Lina Reverse's crown. Warm to the touch, forever."
- ID: cindercrown · trait keys: fireA, sturdy, iron, greedy

### Colossus Belt — Unique · Charm (neck) · neck · physical
- Base stat (roll range): Max HP +2–4
- Prefixes: none
- Suffixes: Max HP, Armor %, Move Speed, Magic Find
- Roll ranges (per drop): Max HP: +2–3 · Armor %: 18–23% · Move Speed: 18–23% · Magic Find: 30–50
- Effect: effect key `unstoppable` · spell UNSTOPPABLE · cooldown 1200f / 20s
- What it does: UNSTOPPABLE (signature spell (periodic auto-cast)), every 20s. Buff spell: Unstoppable for 300 frames (5s) — immune to knockback while active. Affixes: Max HP, Armor %, Move Speed, Magic Find.
- Lore: "It held up the sky for a giant. It barely holds your trousers."
- ID: colossusbelt · trait keys: sturdy, iron, fleet, greedy

### Deadeye Lens — Unique · Charm (neck) · neck · physical
- Base stat (roll range): Max HP +1–3
- Prefixes: Crit Chance, Fire Rate
- Suffixes: Armor %, Magic Find
- Roll ranges (per drop): Crit Chance: 20–25% · Armor %: 18–23% · Fire Rate: 18–23% · Magic Find: 30–50
- Effect: effect key `lensmark` · spell DEADEYE MARK · pattern piercing · cooldown 600f / 10s
- What it does: DEADEYE MARK (signature spell (periodic auto-cast)), piercing pattern, every 10s. Affixes: Crit Chance, Armor %, Fire Rate, Magic Find.
- Lore: "It sees the one weak spot. Imogen's. Everything else is scenery."
- ID: deadeyelens · trait keys: precise, iron, swift, greedy

### Double-Barrel Charm — Unique · Charm (neck) · neck · physical
- Base stat (roll range): Max HP +1–3
- Prefixes: Fire Rate
- Suffixes: Magic Find, Dash Cooldown %, Pickup Radius %
- Roll ranges (per drop): Fire Rate: 18–23% · Magic Find: 30–50 · Dash Cooldown %: 16–22% · Pickup Radius %: 40–60%
- Effect: effect key `doublebarrel` · spell DOUBLE BARREL · pattern fan x2 · cooldown 600f / 10s
- What it does: DOUBLE BARREL (signature spell (periodic auto-cast)), fan x2 pattern, every 10s. Affixes: Fire Rate, Magic Find, Dash Cooldown %, Pickup Radius %.
- Lore: "Two barrels. Twice the luck. Warden Hart's. He needed it."
- ID: doublebarrelcharm · trait keys: swift, greedy, dashcdr, pickup

### Emberheart Pendant — Unique · Charm (neck) · neck · fire
- Base stat (roll range): Max HP +1–3
- Prefixes: Ember, AoE Size
- Suffixes: Max HP, Armor %
- Roll ranges (per drop): Ember: 50–60f · AoE Size: 25–30% · Max HP: +2–3 · Armor %: 18–23%
- Effect: effect key `emberheart` · spell EMBERHEART · pattern single · cooldown 600f / 10s
- What it does: EMBERHEART (signature spell (periodic auto-cast)), single pattern, every 10s. Affixes: Ember, AoE Size, Max HP, Armor %.
- Lore: "A coal that never goes out. Lina's first ember. She kept it."
- ID: emberheartpendant · trait keys: fireA, heavy, sturdy, iron

### Fedora — Unique · Charm (neck) · neck · physical
- Base stat (roll range): Max HP +1–3
- Prefixes: none
- Suffixes: Max HP, Magic Find, Move Speed, Armor %
- Roll ranges (per drop): Max HP: +2–3 · Magic Find: 30–50 · Move Speed: 18–23% · Armor %: 18–23%
- Effect: effect key `whipcrack` · spell WHIP CRACK · pattern fan x7 · cooldown 600f / 10s
- What it does: WHIP CRACK (signature spell (periodic auto-cast)), fan x7 pattern, every 10s. Affixes: Max HP, Magic Find, Move Speed, Armor %.
- Lore: "It has seen every trap. It tipped itself to none of them."
- ID: fedora · trait keys: sturdy, greedy, fleet, iron

### Furnace Core — Unique · Charm (neck) · neck · fire
- Base stat (roll range): Max HP +1–3
- Prefixes: Ember
- Suffixes: Max HP, Armor %, Magic Find
- Roll ranges (per drop): Ember: 50–60f · Max HP: +2–3 · Armor %: 18–23% · Magic Find: 30–50
- Effect: effect key `furnaceblast` · spell FURNACE BLAST · pattern single · cooldown 600f / 10s
- What it does: FURNACE BLAST (signature spell (periodic auto-cast)), single pattern, every 10s. Affixes: Ember, Max HP, Armor %, Magic Find.
- Lore: "The heart of the machine. It burns coal and grudges."
- ID: furnacecore · trait keys: fireA, sturdy, iron, greedy

### Glacier Pendant — Unique · Charm (neck) · neck · ice
- Base stat (roll range): Max HP +1–3
- Prefixes: Glacial
- Suffixes: Armor %, Max HP, Move Speed
- Roll ranges (per drop): Glacial: 50–60f · Armor %: 18–23% · Max HP: +2–3 · Move Speed: 18–23%
- Effect: effect key `glaciershard` · spell GLACIER SHARD · pattern single · cooldown 600f / 10s
- What it does: GLACIER SHARD (signature spell (periodic auto-cast)), single pattern, every 10s. Affixes: Glacial, Armor %, Max HP, Move Speed.
- Lore: "Cold that waited ten thousand years. It can wait for you."
- ID: glacierpendant · trait keys: frostB, iron, sturdy, fleet

### Golden Idol — Unique · Charm (neck) · hand · physical
- Base stat (roll range): Magic Find +16–25%
- Prefixes: AoE Size
- Suffixes: Magic Find, Pickup Radius %, Armor %
- Roll ranges (per drop): Magic Find: 30–50 · Pickup Radius %: 40–60% · AoE Size: 25–30% · Armor %: 18–23%
- Effect: effect key `boulderrun` · spell BOULDER RUN · pattern roamer · cooldown 600f / 10s
- What it does: BOULDER RUN (signature spell (periodic auto-cast)), roamer pattern, every 10s. Affixes: Magic Find, Pickup Radius %, AoE Size, Armor %.
- Lore: "Worth the boulder. She says. The boulder disagrees."
- ID: idol · trait keys: greedy, pickup, heavy, iron

### Golden Peel — Unique · Charm (neck) · neck · physical
- Base stat (roll range): Max HP +2–4; Magic Find +16–25%
- Prefixes: none
- Suffixes: Max HP, Magic Find, Pickup Radius %, Move Speed
- Roll ranges (per drop): Max HP: +2–3 · Magic Find: 30–50 · Pickup Radius %: 40–60% · Move Speed: 18–23%
- Effect: effect key `meteorcast` · spell CHANCE TO CAST METEOR
- What it does: CHANCE TO CAST METEOR (item effect (not a periodic signature spell)). On kill: 25% chance to cast Meteor on the kill spot (boss kills included). Affixes: Max HP, Magic Find, Pickup Radius %, Move Speed.
- Lore: "The Banana Queen's peel. Royalty is slippery."
- ID: goldenpeel · trait keys: sturdy, greedy, pickup, fleet

### Gumball — Unique · Charm (neck) · neck · physical
- Base stat (roll range): Max HP +1–3
- Prefixes: none
- Suffixes: Max HP, Magic Find, Move Speed, Armor %
- Roll ranges (per drop): Max HP: +2–3 · Magic Find: 30–50 · Move Speed: 18–23% · Armor %: 18–23%
- Effect: effect key `sugarcrystals` · spell SUGAR CRYSTALS · pattern fan x4 · cooldown 600f / 10s
- What it does: SUGAR CRYSTALS (signature spell (periodic auto-cast)), fan x4 pattern, every 10s. Affixes: Max HP, Magic Find, Move Speed, Armor %.
- Lore: "Chewed by the Sugar Witch herself. She blew a bubble the size of the Hole."
- ID: gumball · trait keys: sturdy, greedy, fleet, iron

### Hollow Key — Unique · Charm (neck) · neck · physical
- Base stat (roll range): Max HP +1–3
- Prefixes: none
- Suffixes: Max HP, Armor %, Move Speed, Magic Find
- Roll ranges (per drop): Max HP: +2–3 · Armor %: 18–23% · Move Speed: 18–23% · Magic Find: 30–50
- What it does: No signature spell. Power is base stat and affixes. Affixes: Max HP, Armor %, Move Speed, Magic Find.
- Lore: "Not a key. A tooth. The Hollow sheds them."
- ID: hollowkey · trait keys: sturdy, iron, fleet, greedy

### Honeycomb — Unique · Charm (neck) · neck · physical
- Base stat (roll range): Max HP +1–3
- Prefixes: none
- Suffixes: Max HP, Magic Find, Armor %, Pickup Radius %
- Roll ranges (per drop): Max HP: +2–3 · Magic Find: 30–50 · Armor %: 18–23% · Pickup Radius %: 40–60%
- Effect: effect key `honeyshot` · spell HONEY SHOT · pattern single · cooldown 600f / 10s
- What it does: HONEY SHOT (signature spell (periodic auto-cast)), single pattern, every 10s. Affixes: Max HP, Magic Find, Armor %, Pickup Radius %.
- Lore: "From the hive behind the throne. The bees objected."
- ID: honeycomb · trait keys: sturdy, greedy, iron, pickup

### Hourglass Pendant — Unique · Charm (neck) · neck · physical
- Base stat (roll range): Max HP +1–3
- Prefixes: Projectile Speed, Fire Rate
- Suffixes: Cooldown Reduction %, Magic Find
- Roll ranges (per drop): Cooldown Reduction %: 15–20% · Projectile Speed: 18–23% · Fire Rate: 18–23% · Magic Find: 30–50
- Effect: effect key `hourglass` · spell HOURGLASS · pattern single · cooldown 600f / 10s
- What it does: HOURGLASS (signature spell (periodic auto-cast)), single pattern, every 10s. Affixes: Cooldown Reduction %, Projectile Speed, Fire Rate, Magic Find.
- Lore: "The sand falls faster when you wear it. The Oracle's joke."
- ID: hourglasspendant · trait keys: cdr, quick, swift, greedy

### Inkwell of Endings — Unique · Charm (neck) · neck · ice
- Base stat (roll range): Max HP +1–3
- Prefixes: Brittle
- Suffixes: Max HP, Armor %, Magic Find
- Roll ranges (per drop): Max HP: +2–3 · Armor %: 18–23% · Brittle: 50–60f · Magic Find: 30–50
- What it does: No signature spell. Power is base stat and affixes. Affixes: Max HP, Armor %, Brittle, Magic Find.
- Lore: "Every story ends in ink. Hers ended mid-sentence."
- ID: inkwell · trait keys: sturdy, iron, frostA, greedy

### Key Ward — Unique · Charm (neck) · neck · physical
- Base stat (roll range): Max HP +1–3
- Prefixes: none
- Suffixes: Max HP, Armor %, Move Speed, Magic Find
- Roll ranges (per drop): Max HP: +2–3 · Armor %: 18–23% · Move Speed: 18–23% · Magic Find: 30–50
- What it does: No signature spell. Power is base stat and affixes. Affixes: Max HP, Armor %, Move Speed, Magic Find.
- Lore: "The last warden's key. It never turned. He wouldn't let it."
- ID: keyward · trait keys: sturdy, iron, fleet, greedy

### Nightweave — Unique · Charm (neck) · neck · void
- Base stat (roll range): Max HP +1–3
- Prefixes: Null
- Suffixes: Max HP, Move Speed, Armor %
- Roll ranges (per drop): Max HP: +2–3 · Move Speed: 18–23% · Null: Presence · Armor %: 18–23%
- Effect: effect key `nightbolt` · spell NIGHT BOLT · pattern single · cooldown 600f / 10s
- What it does: NIGHT BOLT (signature spell (periodic auto-cast)), single pattern, every 10s. Affixes: Max HP, Move Speed, Null, Armor %.
- Lore: "Woven from the night sky. It smells like cold."
- ID: nightweave · trait keys: sturdy, fleet, voidt, iron

### Null Charm — Unique · Charm (neck) · neck · void
- Base stat (roll range): Max HP +1–3
- Prefixes: Null, Crit Chance, Fire Rate
- Suffixes: Magic Find
- Roll ranges (per drop): Null: Presence · Crit Chance: 20–25% · Fire Rate: 18–23% · Magic Find: 30–50
- Effect: effect key `nullbolt` · spell NULL BOLT · pattern single · cooldown 600f / 10s
- What it does: NULL BOLT (signature spell (periodic auto-cast)), single pattern, every 10s. Affixes: Null, Crit Chance, Fire Rate, Magic Find.
- Lore: "It cancels everything it touches. Including doubt. Especially doubt."
- ID: nullcharm · trait keys: voidt, precise, swift, greedy

### Oracle Gear — Unique · Charm (neck) · hand · physical
- Base stat (roll range): Fire Rate +8–12%
- Prefixes: Fire Rate, Projectile Speed
- Suffixes: Pickup Radius %, Cooldown Reduction %
- Roll ranges (per drop): Fire Rate: 18–23% · Projectile Speed: 18–23% · Pickup Radius %: 40–60% · Cooldown Reduction %: 15–20%
- Effect: effect key `gearshot` · spell GEAR SHOT · pattern single · cooldown 600f / 10s
- What it does: GEAR SHOT (signature spell (periodic auto-cast)), single pattern, every 10s. Affixes: Fire Rate, Projectile Speed, Pickup Radius %, Cooldown Reduction %.
- Lore: "A gear that turns before it is wound. The Oracle never explained."
- ID: oraclegear · trait keys: swift, quick, pickup, cdr

### Pork Crown — Unique · Charm (neck) · neck · physical
- Base stat (roll range): Max HP +1–3
- Prefixes: none
- Suffixes: Max HP, Magic Find, Armor %, Pickup Radius %
- Roll ranges (per drop): Max HP: +2–3 · Magic Find: 30–50 · Armor %: 18–23% · Pickup Radius %: 40–60%
- Effect: effect key `giantpig` · spell ONE GIANT PIG
- What it does: ONE GIANT PIG (item effect (not a periodic signature spell)). Periodic, every 900 frames (15s): one giant pig charges/spirals for about 4.5s, damaging what it hits. Affixes: Max HP, Magic Find, Armor %, Pickup Radius %.
- Lore: "The Pork King's crown. It fits. That's the worst part."
- ID: porkcrown · trait keys: sturdy, greedy, iron, pickup

### Prism Charm — Unique · Charm (neck) · neck · physical
- Base stat (roll range): Max HP +1–3
- Prefixes: AoE Size, Projectile Speed
- Suffixes: Dash Cooldown %, Magic Find
- Roll ranges (per drop): AoE Size: 25–30% · Dash Cooldown %: 16–22% · Projectile Speed: 18–23% · Magic Find: 30–50
- Effect: effect key `prismsplit` · spell PRISM SPLIT · pattern fan x3 · cooldown 600f / 10s
- What it does: PRISM SPLIT (signature spell (periodic auto-cast)), fan x3 pattern, every 10s. Affixes: AoE Size, Dash Cooldown %, Projectile Speed, Magic Find.
- Lore: "One beam in. A fan out. The Warden's spare eye."
- ID: prismcharm · trait keys: heavy, dashcdr, quick, greedy

### Ronin's Code — Unique · Charm (neck) · neck · physical
- Base stat (roll range): Max HP +1–3
- Prefixes: Fire Rate
- Suffixes: Max HP, Armor %, Magic Find
- Roll ranges (per drop): Max HP: +2–3 · Fire Rate: 18–23% · Armor %: 18–23% · Magic Find: 30–50
- Effect: effect key `codeslash` · spell CODE SLASH · pattern single · cooldown 600f / 10s
- What it does: CODE SLASH (signature spell (periodic auto-cast)), single pattern, every 10s. Affixes: Max HP, Fire Rate, Armor %, Magic Find.
- Lore: "Seven rules. He broke the eighth: survive."
- ID: roninscode · trait keys: sturdy, swift, iron, greedy

### Seed Pouch — Unique · Charm (neck) · neck · physical
- Base stat (roll range): Magic Find +12–19%
- Prefixes: none
- Suffixes: Magic Find, Pickup Radius %, Armor %, Max HP
- Roll ranges (per drop): Magic Find: 30–50 · Pickup Radius %: 40–60% · Armor %: 18–23% · Max HP: +2–3
- What it does: No signature spell. Power is base stat and affixes. Affixes: Magic Find, Pickup Radius %, Armor %, Max HP.
- Lore: "Plant one. Get a forest. The forest remembers being planted."
- ID: seedpouch · trait keys: greedy, pickup, iron, sturdy

### Silencing Veil — Unique · Charm (neck) · neck · void
- Base stat (roll range): Max HP +1–3
- Prefixes: Null, Elemental Damage %, Fire Rate
- Suffixes: Magic Find
- Roll ranges (per drop): Null: Presence · Elemental Damage %: 18–25% · Fire Rate: 18–23% · Magic Find: 30–50
- Effect: effect key `silencingveil` · spell SILENCING VEIL · pattern ring · cooldown 600f / 10s
- What it does: SILENCING VEIL (signature spell (periodic auto-cast)), ring pattern, every 10s. Affixes: Null, Elemental Damage %, Fire Rate, Magic Find.
- Lore: "Spells die beneath it. The Librarian's bookmark for loud pages."
- ID: silencingveil · trait keys: voidt, eledmg, swift, greedy

### Storm Eye — Unique · Charm (neck) · neck · lightning
- Base stat (roll range): Max HP +1–3
- Prefixes: Voltaic, Elemental Damage %, Fire Rate
- Suffixes: Magic Find
- Roll ranges (per drop): Voltaic: Presence · Magic Find: 30–50 · Elemental Damage %: 18–25% · Fire Rate: 18–23%
- Effect: effect key `stormeye` · spell STORM EYE · pattern homing · cooldown 600f / 10s
- What it does: STORM EYE (signature spell (periodic auto-cast)), homing pattern, every 10s. Affixes: Voltaic, Magic Find, Elemental Damage %, Fire Rate.
- Lore: "The calm in the center. Maren's eye. It watched the storm."
- ID: stormeye · trait keys: shock, greedy, eledmg, swift

### Thorn Crown — Unique · Charm (neck) · neck · physical
- Base stat (roll range): Max HP +1–3
- Prefixes: Projectile Speed
- Suffixes: Max HP, Move Speed, Armor %
- Roll ranges (per drop): Max HP: +2–3 · Move Speed: 18–23% · Armor %: 18–23% · Projectile Speed: 18–23%
- Effect: effect key `thornshot` · spell THORN SHOT · pattern piercing · cooldown 600f / 10s
- What it does: THORN SHOT (signature spell (periodic auto-cast)), piercing pattern, every 10s. Affixes: Max HP, Move Speed, Armor %, Projectile Speed.
- Lore: "Every rose has its price. His was the whole garden."
- ID: thorncrown · trait keys: sturdy, fleet, iron, quick

### Thunderheart Pendant — Unique · Charm (neck) · neck · lightning
- Base stat (roll range): Max HP +1–3
- Prefixes: Voltaic, Fire Rate, Projectile Speed
- Suffixes: Magic Find
- Roll ranges (per drop): Voltaic: Presence · Fire Rate: 18–23% · Projectile Speed: 18–23% · Magic Find: 30–50
- Effect: effect key `thunderheart` · spell THUNDERHEART · pattern single · cooldown 600f / 10s
- What it does: THUNDERHEART (signature spell (periodic auto-cast)), single pattern, every 10s. Affixes: Voltaic, Fire Rate, Projectile Speed, Magic Find.
- Lore: "It beats with the storm. Maren's heart, some say."
- ID: thunderheartpendant · trait keys: shock, swift, quick, greedy

### Timepiece — Unique · Charm (neck) · neck · physical
- Base stat (roll range): Max HP +1–3
- Prefixes: none
- Suffixes: Max HP, Armor %, Magic Find, Cooldown Reduction %
- Roll ranges (per drop): Max HP: +2–3 · Armor %: 18–23% · Magic Find: 30–50 · Cooldown Reduction %: 15–20%
- Effect: effect key `timeshard` · spell TIME SHARD · pattern fan x3 · cooldown 600f / 10s
- What it does: TIME SHARD (signature spell (periodic auto-cast)), fan x3 pattern, every 10s. Affixes: Max HP, Armor %, Magic Find, Cooldown Reduction %.
- Lore: "It ticks backward. The Oracle called it 'early.'"
- ID: timepiece · trait keys: sturdy, iron, greedy, cdr

### Toxin Pendant — Unique · Charm (neck) · neck · physical
- Base stat (roll range): Max HP +1–3
- Prefixes: Toxic
- Suffixes: Life Steal %, Max HP, Armor %
- Roll ranges (per drop): Toxic: Presence · Life Steal %: 20–25% · Max HP: +2–3 · Armor %: 18–23%
- Effect: effect key `toxinbolt` · spell TOXIN BOLT · pattern single · cooldown 540f / 9s
- What it does: TOXIN BOLT (signature spell (periodic auto-cast)), single pattern, every 9s. Affixes: Toxic, Life Steal %, Max HP, Armor %.
- Lore: "A drop of venom, sealed in glass. The glass sweats. So will you."
- ID: toxinpendant · trait keys: venom, vamp, sturdy, iron

### Warden Lens — Unique · Charm (neck) · neck · ice
- Base stat (roll range): Max HP +1–3
- Prefixes: Brittle, Crit Chance
- Suffixes: Max HP, Armor %
- Roll ranges (per drop): Max HP: +2–3 · Armor %: 18–23% · Brittle: 50–60f · Crit Chance: 20–25%
- What it does: No signature spell. Power is base stat and affixes. Affixes: Max HP, Armor %, Brittle, Crit Chance.
- Lore: "See every facet. Including your own. Especially your own."
- ID: wardenlens · trait keys: sturdy, iron, frostA, precise

### Wobble Flask — Unique · Charm (neck) · neck · physical
- Base stat (roll range): Max HP +1–3
- Prefixes: none
- Suffixes: Max HP, Magic Find, Armor %, Move Speed
- Roll ranges (per drop): Max HP: +2–3 · Magic Find: 30–50 · Armor %: 18–23% · Move Speed: 18–23%
- Effect: effect key `noblestumble` · spell NOBLE STUMBLE · pattern burst2 x12 · cooldown 600f / 10s
- What it does: NOBLE STUMBLE (signature spell (periodic auto-cast)), burst2 x12 pattern, every 10s. Affixes: Max HP, Magic Find, Armor %, Move Speed.
- Lore: "Never empty. Never full. Like his promises."
- ID: wobbleflask · trait keys: sturdy, greedy, iron, fleet

### Bone Bow — Unique · Crossbow · hand · physical
- Base stat (roll range): Fire Rate +8–12%
- Prefixes: AoE Size, Pierce
- Suffixes: Armor %, Max HP
- Roll ranges (per drop): AoE Size: 25–30% · Armor %: 18–23% · Max HP: +2–3 · Pierce: +1 (fixed)
- Effect: effect key `bonesummonarcher` · spell BONE SUMMON · pattern summon x1 · cooldown 900f / 15s
- What it does: BONE SUMMON (signature spell (periodic auto-cast)), summon x1 pattern, every 15s. Affixes: AoE Size, Armor %, Max HP, Pierce.
- Lore: "Strung with sinew. Carved from something big. Don't ask."
- ID: bonebow · trait keys: heavy, iron, sturdy, pierce

### Boulderfist — Unique · Crossbow · hand · physical
- Base stat (roll range): Fire Rate +8–12%
- Prefixes: AoE Size, Projectile Speed, Flat Damage
- Suffixes: Max HP
- Roll ranges (per drop): AoE Size: 25–30% · Projectile Speed: 18–23% · Flat Damage: +3–5 · Max HP: +2–3
- Effect: effect key `earthquake` · spell EARTHQUAKE · cooldown 450f / 7.5s
- What it does: EARTHQUAKE (signature spell (periodic auto-cast)), every 7.5s. A crack line radiates from the player and damages along it. One of the three original signature spells — implemented in its own cast function, so no pattern field in the spell table. Affixes: AoE Size, Projectile Speed, Flat Damage, Max HP.
- Lore: "Gargantua's glove. He moved a mountain with it. The mountain remembers."
- ID: boulderfist · trait keys: heavy, quick, flatdmg, sturdy

### Doom Bow — Unique · Crossbow · hand · physical
- Base stat (roll range): Fire Rate +8–12%
- Prefixes: Flat Damage, Fire Rate, Pierce
- Suffixes: Life Steal %
- Roll ranges (per drop): Flat Damage: +3–5 · Life Steal %: 20–25% · Fire Rate: 18–23% · Pierce: +1 (fixed)
- Effect: effect key `doomarrow` · spell DOOM ARROW · pattern single · cooldown 600f / 10s
- What it does: DOOM ARROW (signature spell (periodic auto-cast)), single pattern, every 10s. Affixes: Flat Damage, Life Steal %, Fire Rate, Pierce.
- Lore: "It ends things. The Hollow's bell-ringers. One shot, one silence."
- ID: doombow · trait keys: flatdmg, vamp, swift, pierce

### Ember Bow — Unique · Crossbow · hand · fire
- Base stat (roll range): Fire Rate +8–12%
- Prefixes: Ember, AoE Size, Fire Rate, Pierce
- Suffixes: none
- Roll ranges (per drop): Ember: 50–60f · AoE Size: 25–30% · Fire Rate: 18–23% · Pierce: +1 (fixed)
- Effect: effect key `emberarrow` · spell EMBER ARROW · pattern single · cooldown 600f / 10s
- What it does: EMBER ARROW (signature spell (periodic auto-cast)), single pattern, every 10s. Affixes: Ember, AoE Size, Fire Rate, Pierce.
- Lore: "Its bolts burn. Lina's archers never aimed. They didn't need to."
- ID: emberbow · trait keys: fireA, heavy, swift, pierce

### Frost Bow — Unique · Crossbow · hand · ice
- Base stat (roll range): Fire Rate +8–12%
- Prefixes: Brittle, Fire Rate, Pierce
- Suffixes: Armor %
- Roll ranges (per drop): Brittle: 50–60f · Armor %: 18–23% · Fire Rate: 18–23% · Pierce: +1 (fixed)
- Effect: effect key `frostarrow` · spell FROST ARROW · pattern single · cooldown 600f / 10s
- What it does: FROST ARROW (signature spell (periodic auto-cast)), single pattern, every 10s. Affixes: Brittle, Armor %, Fire Rate, Pierce.
- Lore: "Its bolts freeze. Frostbite's honor guard. Polite. Lethal."
- ID: frostbow · trait keys: frostA, iron, swift, pierce

### Gilded Bow — Unique · Crossbow · hand · physical
- Base stat (roll range): Fire Rate +8–12%
- Prefixes: Fire Rate
- Suffixes: Magic Find, Armor %, Pickup Radius %
- Roll ranges (per drop): Magic Find: 30–50 · Armor %: 18–23% · Fire Rate: 18–23% · Pickup Radius %: 40–60%
- Effect: effect key `gildedvolley` · spell GILDED VOLLEY · pattern fan x3 · cooldown 600f / 10s
- What it does: GILDED VOLLEY (signature spell (periodic auto-cast)), fan x3 pattern, every 10s. Affixes: Magic Find, Armor %, Fire Rate, Pickup Radius %.
- Lore: "Gold bolts. The queen's guard. They missed. A lot."
- ID: gildedbow · trait keys: greedy, iron, swift, pickup

### Honey Bow — Unique · Crossbow · hand · physical
- Base stat (roll range): Fire Rate +8–12%
- Prefixes: Fire Rate, Crit Damage
- Suffixes: Magic Find, Pickup Radius %
- Roll ranges (per drop): Magic Find: 30–50 · Pickup Radius %: 40–60% · Fire Rate: 18–23% · Crit Damage: +30–45%
- Effect: effect key `honeyarrow` · spell HONEY ARROW · pattern single · cooldown 600f / 10s
- What it does: HONEY ARROW (signature spell (periodic auto-cast)), single pattern, every 10s. Affixes: Magic Find, Pickup Radius %, Fire Rate, Crit Damage.
- Lore: "Sticky bolts. Honeybear's archers. The enemy stays for dinner."
- ID: honeybow · trait keys: greedy, pickup, swift, critdmg

### Moon Bow — Unique · Crossbow · hand · physical
- Base stat (roll range): Fire Rate +8–12%
- Prefixes: Crit Chance, Fire Rate, Crit Damage
- Suffixes: Move Speed
- Roll ranges (per drop): Crit Chance: 20–25% · Move Speed: 18–23% · Fire Rate: 18–23% · Crit Damage: +30–45%
- Effect: effect key `moonarrow` · spell MOON ARROW · pattern homing · cooldown 600f / 10s
- What it does: MOON ARROW (signature spell (periodic auto-cast)), homing pattern, every 10s. Affixes: Crit Chance, Move Speed, Fire Rate, Crit Damage.
- Lore: "It shoots moonlight. The pack hunts by it."
- ID: moonbow · trait keys: precise, fleet, swift, critdmg

### Night Bow — Unique · Crossbow · hand · physical
- Base stat (roll range): Fire Rate +8–12%
- Prefixes: Crit Chance, Projectile Speed, Fire Rate
- Suffixes: Move Speed
- Roll ranges (per drop): Crit Chance: 20–25% · Projectile Speed: 18–23% · Fire Rate: 18–23% · Move Speed: 18–23%
- Effect: effect key `nightarrow` · spell NIGHT ARROW · pattern single · cooldown 450f / 7.5s
- What it does: NIGHT ARROW (signature spell (periodic auto-cast)), single pattern, every 7.5s. Affixes: Crit Chance, Projectile Speed, Fire Rate, Move Speed.
- Lore: "It shoots from the dark. The dark doesn't miss."
- ID: nightbow · trait keys: precise, quick, swift, fleet

### Quicksilver Bow — Unique · Crossbow · hand · physical
- Base stat (roll range): Fire Rate +8–12%
- Prefixes: Projectile Speed, Projectile Size, Fire Rate, Pierce
- Suffixes: none
- Roll ranges (per drop): Projectile Speed: 18–23% · Projectile Size: 22–30% · Fire Rate: 18–23% · Pierce: +1 (fixed)
- Effect: effect key `quicksilvershot` · spell QUICKSILVER SHOT · pattern single · cooldown 450f / 7.5s
- What it does: QUICKSILVER SHOT (signature spell (periodic auto-cast)), single pattern, every 7.5s. Affixes: Projectile Speed, Projectile Size, Fire Rate, Pierce.
- Lore: "Faster than the eye. Warden Pell again. She was that good."
- ID: quicksilverbow · trait keys: quick, projsize, swift, pierce

### Sharpshooter — Unique · Crossbow · hand · physical
- Base stat (roll range): Fire Rate +8–12%
- Prefixes: Crit Chance, Projectile Speed, Fire Rate, Pierce
- Suffixes: none
- Roll ranges (per drop): Crit Chance: 20–25% · Projectile Speed: 18–23% · Fire Rate: 18–23% · Pierce: +1 (fixed)
- Effect: effect key `sharpshot` · spell SHARPSHOT · pattern piercing · cooldown 600f / 10s
- What it does: SHARPSHOT (signature spell (periodic auto-cast)), piercing pattern, every 10s. Affixes: Crit Chance, Projectile Speed, Fire Rate, Pierce.
- Lore: "One shot. One hit. Warden Imogen's. She saw the Rot coming."
- ID: sharpshooter · trait keys: precise, quick, swift, pierce

### Splinter Bow — Unique · Crossbow · hand · physical
- Base stat (roll range): Fire Rate +8–12%
- Prefixes: AoE Size, Pierce, Crit Damage, Projectile Speed
- Suffixes: none
- Roll ranges (per drop): AoE Size: 25–30% · Pierce: +1 (fixed) · Crit Damage: +30–45% · Projectile Speed: 18–23%
- Effect: effect key `splinter` · spell SPLINTER · pattern fan x3 · cooldown 600f / 10s
- What it does: SPLINTER (signature spell (periodic auto-cast)), fan x3 pattern, every 10s. Affixes: AoE Size, Pierce, Crit Damage, Projectile Speed.
- Lore: "The arrow splinters mid-flight. Every splinter finds a mark."
- ID: splinterbow · trait keys: heavy, pierce, critdmg, quick

### Storm Bow — Unique · Crossbow · hand · lightning
- Base stat (roll range): Fire Rate +8–12%
- Prefixes: Voltaic, Projectile Speed, Fire Rate, Pierce
- Suffixes: none
- Roll ranges (per drop): Voltaic: Presence · Projectile Speed: 18–23% · Fire Rate: 18–23% · Pierce: +1 (fixed)
- Effect: effect key `stormarrow` · spell STORM ARROW · pattern single · cooldown 600f / 10s
- What it does: STORM ARROW (signature spell (periodic auto-cast)), single pattern, every 10s. Affixes: Voltaic, Projectile Speed, Fire Rate, Pierce.
- Lore: "Its bolts are lightning. The storm provides the ammunition."
- ID: stormbow · trait keys: shock, quick, swift, pierce

### Sunfire Crossbow — Unique · Crossbow · hand · fire
- Base stat (roll range): Fire Rate +8–12%
- Prefixes: Ember, Projectile Speed, Elemental Damage %, AoE Size
- Suffixes: none
- Roll ranges (per drop): Ember: 50–60f · Projectile Speed: 18–23% · Elemental Damage %: 18–25% · AoE Size: 25–30%
- Effect: effect key `sunfirebolt` · spell SUNFIRE BOLT · pattern single · cooldown 600f / 10s
- What it does: SUNFIRE BOLT (signature spell (periodic auto-cast)), single pattern, every 10s. Affixes: Ember, Projectile Speed, Elemental Damage %, AoE Size.
- Lore: "Bolts of pure dawn."
- ID: sunfire crossbow · trait keys: fireA, quick, eledmg, heavy

### Thorn Bow — Unique · Crossbow · hand · physical
- Base stat (roll range): Fire Rate +8–12%
- Prefixes: Pierce, AoE Size, Crit Damage
- Suffixes: Armor %
- Roll ranges (per drop): Pierce: +1 (fixed) · Armor %: 18–23% · AoE Size: 25–30% · Crit Damage: +30–45%
- Effect: effect key `thornvolley` · spell THORN VOLLEY · pattern fan x3 · cooldown 600f / 10s
- What it does: THORN VOLLEY (signature spell (periodic auto-cast)), fan x3 pattern, every 10s. Affixes: Pierce, Armor %, AoE Size, Crit Damage.
- Lore: "It shoots thorns. The garden approves of ranged combat."
- ID: thornbow · trait keys: pierce, iron, heavy, critdmg

### Tide Bow — Unique · Crossbow · hand · physical
- Base stat (roll range): Fire Rate +8–12%
- Prefixes: AoE Size, Fire Rate, Pierce
- Suffixes: Move Speed
- Roll ranges (per drop): AoE Size: 25–30% · Move Speed: 18–23% · Fire Rate: 18–23% · Pierce: +1 (fixed)
- Effect: effect key `tidevolley` · spell TIDE VOLLEY · pattern fan x3 · cooldown 600f / 10s
- What it does: TIDE VOLLEY (signature spell (periodic auto-cast)), fan x3 pattern, every 10s. Affixes: AoE Size, Move Speed, Fire Rate, Pierce.
- Lore: "It shoots the tide. Leviathan's reef-guard."
- ID: tidebow · trait keys: heavy, fleet, swift, pierce

### True Aim — Unique · Crossbow · hand · physical
- Base stat (roll range): Fire Rate +10–15%
- Prefixes: Projectile Speed, Fire Rate, Crit Chance, Pierce
- Suffixes: none
- Roll ranges (per drop): Projectile Speed: 18–23% · Fire Rate: 18–23% · Crit Chance: 20–25% · Pierce: +1 (fixed)
- Effect: effect key `trueshot` · spell TRUE AIM (effect key: trueshot)
- What it does: TRUE AIM (effect key: trueshot) (item effect (not a periodic signature spell)). Passive: all your shots gain homing. Affixes: Projectile Speed, Fire Rate, Crit Chance, Pierce.
- Lore: "Never misses. Never forgives. Imogen's."
- ID: deadeye · trait keys: quick, swift, precise, pierce

### Void Bow — Unique · Crossbow · hand · void
- Base stat (roll range): Fire Rate +8–12%
- Prefixes: Null, Projectile Speed, Fire Rate, Pierce
- Suffixes: none
- Roll ranges (per drop): Null: Presence · Projectile Speed: 18–23% · Fire Rate: 18–23% · Pierce: +1 (fixed)
- Effect: effect key `voidarrow` · spell VOID ARROW · pattern single · cooldown 600f / 10s
- What it does: VOID ARROW (signature spell (periodic auto-cast)), single pattern, every 10s. Affixes: Null, Projectile Speed, Fire Rate, Pierce.
- Lore: "Its bolts unmake. The Jester's idea of archery."
- ID: voidbow · trait keys: voidt, quick, swift, pierce

### Anchor Chain — Unique · Dagger · hand · ice
- Base stat (roll range): Armor +8–12%
- Prefixes: Brittle
- Suffixes: Armor %, Max HP, Move Speed
- Roll ranges (per drop): Armor %: 18–23% · Max HP: +2–3 · Brittle: 50–60f · Move Speed: 18–23%
- What it does: No signature spell. Power is base stat and affixes. Affixes: Armor %, Max HP, Brittle, Move Speed.
- Lore: "From the deepest wreck. It held the ship. It holds grudges."
- ID: anchorchain · trait keys: iron, sturdy, frostA, fleet

### Banish Dagger — Unique · Dagger · hand · void
- Base stat (roll range): Fire Rate +8–12%
- Prefixes: Null, Crit Chance, Projectile Speed, Fire Rate
- Suffixes: none
- Roll ranges (per drop): Null: Presence · Crit Chance: 20–25% · Projectile Speed: 18–23% · Fire Rate: 18–23%
- Effect: effect key `banish` · spell BANISH · pattern single · cooldown 450f / 7.5s
- What it does: BANISH (signature spell (periodic auto-cast)), single pattern, every 7.5s. Affixes: Null, Crit Chance, Projectile Speed, Fire Rate.
- Lore: "It banishes what it touches. Vex's. She banished her doubts first."
- ID: banishdagger · trait keys: voidt, precise, quick, swift

### Bookmark of Silence — Unique · Dagger · hand · ice
- Base stat (roll range): Fire Rate +8–12%
- Prefixes: Glacial, Fire Rate, Crit Chance, Projectile Speed
- Suffixes: none
- Roll ranges (per drop): Glacial: 50–60f · Fire Rate: 18–23% · Crit Chance: 20–25% · Projectile Speed: 18–23%
- Effect: effect key `bookmarkdart` · spell BOOKMARK DART · pattern single · cooldown 450f / 7.5s
- What it does: BOOKMARK DART (signature spell (periodic auto-cast)), single pattern, every 7.5s. Affixes: Glacial, Fire Rate, Crit Chance, Projectile Speed.
- Lore: "It marks the page where the wardens' names stop."
- ID: bookmark · trait keys: frostB, swift, precise, quick

### Brass Key — Unique · Dagger · hand · physical
- Base stat (roll range): Pierce +1–2
- Prefixes: Fire Rate, Pierce, Crit Chance
- Suffixes: Move Speed
- Roll ranges (per drop): Move Speed: 18–23% · Fire Rate: 18–23% · Pierce: +1 (fixed) · Crit Chance: 20–25%
- What it does: No signature spell. Power is base stat and affixes. Affixes: Move Speed, Fire Rate, Pierce, Crit Chance.
- Lore: "It opens yesterday. Getting back is the hard part."
- ID: brasskey · trait keys: fleet, swift, pierce, precise

### Crystal Shard — Unique · Dagger · hand · ice
- Base stat (roll range): 
- Prefixes: Brittle, Fire Rate, Crit Chance
- Suffixes: Armor %
- Roll ranges (per drop): Brittle: 50–60f · Armor %: 18–23% · Fire Rate: 18–23% · Crit Chance: 20–25%
- Effect: effect key `frozennova` · spell FROZEN NOVA · pattern ring · cooldown 600f / 10s
- What it does: FROZEN NOVA (signature spell (periodic auto-cast)), ring pattern, every 10s. Affixes: Brittle, Armor %, Fire Rate, Crit Chance.
- Lore: "A splinter of the Warden's gaze. Don't meet its eye."
- ID: crystalshard · trait keys: frostA, iron, swift, precise

### Ember Shiv — Unique · Dagger · hand · fire
- Base stat (roll range): Fire Rate +8–12%
- Prefixes: Ember, AoE Size, Fire Rate, Projectile Speed
- Suffixes: none
- Roll ranges (per drop): Ember: 50–60f · AoE Size: 25–30% · Fire Rate: 18–23% · Projectile Speed: 18–23%
- Effect: effect key `embershiv` · spell EMBER SHIV · pattern single · cooldown 450f / 7.5s
- What it does: EMBER SHIV (signature spell (periodic auto-cast)), single pattern, every 7.5s. Affixes: Ember, AoE Size, Fire Rate, Projectile Speed.
- Lore: "A shiv left in Lina's coals. Still warm. Still angry."
- ID: embershiv · trait keys: fireA, heavy, swift, quick

### Fan of Blades — Unique · Dagger · hand · physical
- Base stat (roll range): Fire Rate +8–12%
- Prefixes: AoE Size, Pierce, Fire Rate
- Suffixes: Move Speed
- Roll ranges (per drop): AoE Size: 25–30% · Pierce: +1 (fixed) · Move Speed: 18–23% · Fire Rate: 18–23%
- Effect: effect key `bladefan` · spell FAN OF BLADES · pattern fan x5 · cooldown 600f / 10s
- What it does: FAN OF BLADES (signature spell (periodic auto-cast)), fan x5 pattern, every 10s. Affixes: AoE Size, Pierce, Move Speed, Fire Rate.
- Lore: "Throw one. The air throws the rest. The Jester's idea of help."
- ID: fanofblades · trait keys: heavy, pierce, fleet, swift

### Hydra Fang — Unique · Dagger · hand · physical
- Base stat (roll range): Fire Rate +8–12%
- Prefixes: Fire Rate, Toxic, Crit Damage
- Suffixes: Life Steal %
- Roll ranges (per drop): Fire Rate: 18–23% · Toxic: Presence · Life Steal %: 20–25% · Crit Damage: +30–45%
- Effect: effect key `hydrasummon` · spell HYDRA SUMMON
- What it does: HYDRA SUMMON (item effect (not a periodic signature spell)). Periodic, every 900 frames (15s): summons 2 serpent minions. Affixes: Fire Rate, Toxic, Life Steal %, Crit Damage.
- Lore: "Cut one head off. Two grow back. The Rot's whole philosophy."
- ID: hydrafang · trait keys: swift, venom, vamp, critdmg

### Lockbreaker — Unique · Dagger · hand · physical
- Base stat (roll range): Fire Rate +8–12%
- Prefixes: Pierce, AoE Size, Fire Rate, Crit Chance
- Suffixes: none
- Roll ranges (per drop): Pierce: +1 (fixed) · AoE Size: 25–30% · Fire Rate: 18–23% · Crit Chance: 20–25%
- Effect: effect key `keystorm` · spell KEY STORM · pattern rain x7 · cooldown 900f / 15s
- What it does: KEY STORM (signature spell (periodic auto-cast)), rain x7 pattern, every 15s. Affixes: Pierce, AoE Size, Fire Rate, Crit Chance.
- Lore: "Made to open the gate. The wardens broke every one."
- ID: lockbreaker · trait keys: pierce, heavy, swift, precise

### Mudflinger — Unique · Dagger · hand · physical
- Base stat (roll range): Fire Rate +8–12%
- Prefixes: AoE Size, Fire Rate, Pierce
- Suffixes: Armor %
- Roll ranges (per drop): AoE Size: 25–30% · Fire Rate: 18–23% · Armor %: 18–23% · Pierce: +1 (fixed)
- Effect: effect key `mudbomb` · spell MUD BOMB
- What it does: MUD BOMB (item effect (not a periodic signature spell)). Periodic, every 600 frames (10s): drops a mud bomb that sits 120 frames (2s), then explodes in a small AoE. Affixes: AoE Size, Fire Rate, Armor %, Pierce.
- Lore: "It flings. It sticks. The king's whole philosophy."
- ID: mudflinger · trait keys: heavy, swift, iron, pierce

### Nullblade — Unique · Dagger · hand · void
- Base stat (roll range): Fire Rate +8–12%
- Prefixes: Null, Crit Chance, Projectile Speed, Fire Rate
- Suffixes: none
- Roll ranges (per drop): Null: Presence · Crit Chance: 20–25% · Projectile Speed: 18–23% · Fire Rate: 18–23%
- Effect: effect key `nullblade` · spell NULLBLADE · pattern boomerang · cooldown 600f / 10s
- What it does: NULLBLADE (signature spell (periodic auto-cast)), boomerang pattern, every 10s. Affixes: Null, Crit Chance, Projectile Speed, Fire Rate.
- Lore: "It cuts nothing. Nothing bleeds. Vex's other one."
- ID: nullblade · trait keys: voidt, precise, quick, swift

### Star Shard — Unique · Dagger · hand · physical
- Base stat (roll range): Crit Chance +8–12%
- Prefixes: Fire Rate, Crit Damage, Crit Chance, Projectile Speed
- Suffixes: none
- Roll ranges (per drop): Fire Rate: 18–23% · Crit Damage: +30–45% · Crit Chance: 20–25% · Projectile Speed: 18–23%
- Effect: effect key `starshard` · spell STAR SHARD · pattern fan x3 · cooldown 600f / 10s
- What it does: STAR SHARD (signature spell (periodic auto-cast)), fan x3 pattern, every 10s. Affixes: Fire Rate, Crit Damage, Crit Chance, Projectile Speed.
- Lore: "A shard of a fallen star. It still finds its mark."
- ID: starshard · trait keys: swift, critdmg, precise, quick

### Stinger — Unique · Dagger · hand · physical
- Base stat (roll range): 
- Prefixes: Fire Rate, Crit Chance, Pierce
- Suffixes: Move Speed
- Roll ranges (per drop): Move Speed: 18–23% · Fire Rate: 18–23% · Crit Chance: 20–25% · Pierce: +1 (fixed)
- Effect: effect key `stingersummon` · spell SUMMON (Stinger minions)
- What it does: SUMMON (Stinger minions) (item effect (not a periodic signature spell)). Periodic, every 600 frames (10s): summons up to 2 Stinger minions per equipped Stinger. Affixes: Move Speed, Fire Rate, Crit Chance, Pierce.
- Lore: "Queen Vespa's stinger. Do not lick."
- ID: stinger · trait keys: fleet, swift, precise, pierce

### Stormstrike — Unique · Dagger · hand · lightning
- Base stat (roll range): Fire Rate +8–12%
- Prefixes: Voltaic, Fire Rate, Projectile Speed
- Suffixes: Move Speed
- Roll ranges (per drop): Voltaic: Presence · Fire Rate: 18–23% · Projectile Speed: 18–23% · Move Speed: 18–23%
- Effect: effect key `stormstrike` · spell STORMSTRIKE · pattern single · cooldown 450f / 7.5s
- What it does: STORMSTRIKE (signature spell (periodic auto-cast)), single pattern, every 7.5s. Affixes: Voltaic, Fire Rate, Projectile Speed, Move Speed.
- Lore: "It strikes like lightning. Maren's. She struck first."
- ID: stormstrike · trait keys: shock, swift, quick, fleet

### Twin Fang Dagger — Unique · Dagger · hand · physical
- Base stat (roll range): Fire Rate +8–12%
- Prefixes: Fire Rate, Crit Damage, Enhanced Damage
- Suffixes: Move Speed
- Roll ranges (per drop): Fire Rate: 18–23% · Crit Damage: +30–45% · Move Speed: 18–23% · Enhanced Damage: 50–75%
- Effect: effect key `twinfang` · spell TWIN FANG · pattern fan x2 · cooldown 600f / 10s
- What it does: TWIN FANG (signature spell (periodic auto-cast)), fan x2 pattern, every 10s. Affixes: Fire Rate, Crit Damage, Move Speed, Enhanced Damage.
- Lore: "One throw. Two fangs. Vespa's twins. They share everything."
- ID: twinfangdagger · trait keys: swift, critdmg, fleet, edmg

### Viper Fang — Unique · Dagger · hand · physical
- Base stat (roll range): Fire Rate +8–12%
- Prefixes: Toxic, Pierce, Projectile Speed
- Suffixes: Life Steal %
- Roll ranges (per drop): Toxic: Presence · Life Steal %: 20–25% · Pierce: +1 (fixed) · Projectile Speed: 18–23%
- Effect: effect key `viperstrike` · spell VIPER STRIKE · pattern homing · cooldown 600f / 10s
- What it does: VIPER STRIKE (signature spell (periodic auto-cast)), homing pattern, every 10s. Affixes: Toxic, Life Steal %, Pierce, Projectile Speed.
- Lore: "One bite. Vespa's smallest. The small ones are the worst."
- ID: viperfang · trait keys: venom, vamp, pierce, quick

### Winterbite — Unique · Dagger · hand · ice
- Base stat (roll range): Fire Rate +8–12%
- Prefixes: Brittle, Crit Chance, Fire Rate
- Suffixes: Armor %
- Roll ranges (per drop): Brittle: 50–60f · Crit Chance: 20–25% · Armor %: 18–23% · Fire Rate: 18–23%
- Effect: effect key `winterbite` · spell WINTERBITE · pattern single · cooldown 600f / 10s
- What it does: WINTERBITE (signature spell (periodic auto-cast)), single pattern, every 10s. Affixes: Brittle, Crit Chance, Armor %, Fire Rate.
- Lore: "One nick. The blood freezes. Frostbite's mercy."
- ID: winterbite · trait keys: frostA, precise, iron, swift

### Bone Javelin — Unique · Javelin · hand · physical
- Base stat (roll range): Bullet Speed +8–12%
- Prefixes: AoE Size, Pierce
- Suffixes: Armor %, Max HP
- Roll ranges (per drop): AoE Size: 25–30% · Armor %: 18–23% · Max HP: +2–3 · Pierce: +1 (fixed)
- Effect: effect key `bonejavelin` · spell BONE JAVELIN · pattern boomerang · cooldown 600f / 10s
- What it does: BONE JAVELIN (signature spell (periodic auto-cast)), boomerang pattern, every 10s. Affixes: AoE Size, Armor %, Max HP, Pierce.
- Lore: "Carved from a giant's femur. Gargantua donated. Unwillingly."
- ID: bonejavelin · trait keys: heavy, iron, sturdy, pierce

### Crystal Javelin — Unique · Javelin · hand · physical
- Base stat (roll range): Bullet Speed +8–12%
- Prefixes: Crit Chance, Projectile Speed, Fire Rate, Pierce
- Suffixes: none
- Roll ranges (per drop): Crit Chance: 20–25% · Projectile Speed: 18–23% · Fire Rate: 18–23% · Pierce: +1 (fixed)
- Effect: effect key `crystalvolleyjavelin` · spell CRYSTAL VOLLEY · pattern fan x3 · cooldown 600f / 10s
- What it does: CRYSTAL VOLLEY (signature spell (periodic auto-cast)), fan x3 pattern, every 10s. Affixes: Crit Chance, Projectile Speed, Fire Rate, Pierce.
- Lore: "It shines. The Warden's gaze, thrown."
- ID: crystaljavelin · trait keys: precise, quick, swift, pierce

### Doom Javelin — Unique · Javelin · hand · physical
- Base stat (roll range): Bullet Speed +8–12%
- Prefixes: Flat Damage, Fire Rate, Pierce
- Suffixes: Life Steal %
- Roll ranges (per drop): Flat Damage: +3–5 · Life Steal %: 20–25% · Fire Rate: 18–23% · Pierce: +1 (fixed)
- Effect: effect key `doomroll` · spell DOOM ROLL · pattern roamer · cooldown 600f / 10s
- What it does: DOOM ROLL (signature spell (periodic auto-cast)), roamer pattern, every 10s. Affixes: Flat Damage, Life Steal %, Fire Rate, Pierce.
- Lore: "It dooms. The chapel's last word."
- ID: doomjavelin · trait keys: flatdmg, vamp, swift, pierce

### Ember Javelin — Unique · Javelin · hand · fire
- Base stat (roll range): Bullet Speed +8–12%
- Prefixes: Ember, AoE Size, Fire Rate, Pierce
- Suffixes: none
- Roll ranges (per drop): Ember: 50–60f · AoE Size: 25–30% · Fire Rate: 18–23% · Pierce: +1 (fixed)
- Effect: effect key `emberjavelin` · spell EMBER JAVELIN · pattern boomerang · cooldown 600f / 10s
- What it does: EMBER JAVELIN (signature spell (periodic auto-cast)), boomerang pattern, every 10s. Affixes: Ember, AoE Size, Fire Rate, Pierce.
- Lore: "It burns in flight. Lina's skirmishers."
- ID: emberjavelin · trait keys: fireA, heavy, swift, pierce

### Frost Javelin — Unique · Javelin · hand · ice
- Base stat (roll range): Bullet Speed +8–12%
- Prefixes: Brittle, Fire Rate, Pierce
- Suffixes: Armor %
- Roll ranges (per drop): Brittle: 50–60f · Armor %: 18–23% · Fire Rate: 18–23% · Pierce: +1 (fixed)
- Effect: effect key `frostjavelin` · spell FROST JAVELIN · pattern boomerang · cooldown 600f / 10s
- What it does: FROST JAVELIN (signature spell (periodic auto-cast)), boomerang pattern, every 10s. Affixes: Brittle, Armor %, Fire Rate, Pierce.
- Lore: "It freezes in flight. The east door's guard."
- ID: frostjavelin · trait keys: frostA, iron, swift, pierce

### Gilded Javelin — Unique · Javelin · hand · physical
- Base stat (roll range): Bullet Speed +8–12%
- Prefixes: Fire Rate
- Suffixes: Magic Find, Armor %, Pickup Radius %
- Roll ranges (per drop): Magic Find: 30–50 · Armor %: 18–23% · Fire Rate: 18–23% · Pickup Radius %: 40–60%
- Effect: effect key `gildedjavelin` · spell GILDED JAVELIN · pattern boomerang · cooldown 600f / 10s
- What it does: GILDED JAVELIN (signature spell (periodic auto-cast)), boomerang pattern, every 10s. Affixes: Magic Find, Armor %, Fire Rate, Pickup Radius %.
- Lore: "Gold, thrown. The queen's idea of diplomacy."
- ID: gildedjavelin · trait keys: greedy, iron, swift, pickup

### Honey Javelin — Unique · Javelin · hand · physical
- Base stat (roll range): Bullet Speed +8–12%
- Prefixes: Fire Rate, Crit Damage
- Suffixes: Magic Find, Pickup Radius %
- Roll ranges (per drop): Magic Find: 30–50 · Pickup Radius %: 40–60% · Fire Rate: 18–23% · Crit Damage: +30–45%
- Effect: effect key `honeyjavelin` · spell HONEY JAVELIN · pattern boomerang · cooldown 600f / 10s
- What it does: HONEY JAVELIN (signature spell (periodic auto-cast)), boomerang pattern, every 10s. Affixes: Magic Find, Pickup Radius %, Fire Rate, Crit Damage.
- Lore: "Sticky, thrown. Honeybear's guard. You stay."
- ID: honeyjavelin · trait keys: greedy, pickup, swift, critdmg

### Moon Javelin — Unique · Javelin · hand · physical
- Base stat (roll range): Bullet Speed +8–12%
- Prefixes: Crit Chance, Fire Rate, Crit Damage
- Suffixes: Move Speed
- Roll ranges (per drop): Crit Chance: 20–25% · Move Speed: 18–23% · Fire Rate: 18–23% · Crit Damage: +30–45%
- Effect: effect key `moonjavelin` · spell MOON JAVELIN · pattern boomerang · cooldown 600f / 10s
- What it does: MOON JAVELIN (signature spell (periodic auto-cast)), boomerang pattern, every 10s. Affixes: Crit Chance, Move Speed, Fire Rate, Crit Damage.
- Lore: "It flies by moonlight. The pack's night hunt."
- ID: moonjavelin · trait keys: precise, fleet, swift, critdmg

### Night Javelin — Unique · Javelin · hand · physical
- Base stat (roll range): Bullet Speed +8–12%
- Prefixes: Crit Chance, Projectile Speed, Fire Rate
- Suffixes: Move Speed
- Roll ranges (per drop): Crit Chance: 20–25% · Projectile Speed: 18–23% · Fire Rate: 18–23% · Move Speed: 18–23%
- Effect: effect key `nightspiral` · spell NIGHT SPIRAL · pattern spiral · cooldown 600f / 10s
- What it does: NIGHT SPIRAL (signature spell (periodic auto-cast)), spiral pattern, every 10s. Affixes: Crit Chance, Projectile Speed, Fire Rate, Move Speed.
- Lore: "It flies in the dark. The dark delivers."
- ID: nightjavelin · trait keys: precise, quick, swift, fleet

### Quicksilver Javelin — Unique · Javelin · hand · physical
- Base stat (roll range): Bullet Speed +8–12%
- Prefixes: Projectile Speed, Projectile Size, Fire Rate, Pierce
- Suffixes: none
- Roll ranges (per drop): Projectile Speed: 18–23% · Projectile Size: 22–30% · Fire Rate: 18–23% · Pierce: +1 (fixed)
- Effect: effect key `quicksilverjavelin` · spell QUICKSILVER JAVELIN · pattern boomerang · cooldown 600f / 10s
- What it does: QUICKSILVER JAVELIN (signature spell (periodic auto-cast)), boomerang pattern, every 10s. Affixes: Projectile Speed, Projectile Size, Fire Rate, Pierce.
- Lore: "Faster than thrown. Pell's. She threw first."
- ID: quicksilverjavelin · trait keys: quick, projsize, swift, pierce

### Seeker Javelin — Unique · Javelin · hand · physical
- Base stat (roll range): Bullet Speed +8–12%
- Prefixes: Crit Damage, Projectile Speed, Fire Rate, Pierce
- Suffixes: none
- Roll ranges (per drop): Crit Damage: +30–45% · Projectile Speed: 18–23% · Fire Rate: 18–23% · Pierce: +1 (fixed)
- Effect: effect key `seekerjavelin` · spell SEEKER JAVELIN · pattern homingboomerang · cooldown 600f / 10s
- What it does: SEEKER JAVELIN (signature spell (periodic auto-cast)), homingboomerang pattern, every 10s. Affixes: Crit Damage, Projectile Speed, Fire Rate, Pierce.
- Lore: "It finds. It found the ninth warden."
- ID: seekerjavelin · trait keys: critdmg, quick, swift, pierce

### Siege Cannon — Unique · Javelin · hand · fire
- Base stat (roll range): Bullet Speed +8–12%
- Prefixes: Ember, AoE Size, Projectile Speed, Elemental Damage %
- Suffixes: none
- Roll ranges (per drop): Ember: 50–60f · AoE Size: 25–30% · Projectile Speed: 18–23% · Elemental Damage %: 18–25%
- Effect: effect key `mortarbarrage` · spell MORTAR BARRAGE · pattern rain x6 · cooldown 900f / 15s
- What it does: MORTAR BARRAGE (signature spell (periodic auto-cast)), rain x6 pattern, every 15s. Affixes: Ember, AoE Size, Projectile Speed, Elemental Damage %.
- Lore: "DREADNOT's cannon. It only fires forward. Like DREADNOT."
- ID: siegecannon · trait keys: fireA, heavy, quick, eledmg

### Sky Javelin — Unique · Javelin · hand · physical
- Base stat (roll range): Bullet Speed +10–15%
- Prefixes: Fire Rate, Projectile Speed, Pierce
- Suffixes: Cooldown Reduction %
- Roll ranges (per drop): Fire Rate: 18–23% · Projectile Speed: 18–23% · Cooldown Reduction %: 15–20% · Pierce: +1 (fixed)
- Effect: effect key `velocity` · spell VELOCITY (effect key: velocity)
- What it does: VELOCITY (effect key: velocity) (item effect (not a periodic signature spell)). Passive: Sky Javelin shots travel +30% faster. Affixes: Fire Rate, Projectile Speed, Cooldown Reduction %, Pierce.
- Lore: "It never lands. It just keeps going."
- ID: skyjavelin · trait keys: swift, quick, cdr, pierce

### Storm Javelin — Unique · Javelin · hand · lightning
- Base stat (roll range): Bullet Speed +8–12%
- Prefixes: Voltaic, Projectile Speed, Fire Rate, Pierce
- Suffixes: none
- Roll ranges (per drop): Voltaic: Presence · Projectile Speed: 18–23% · Fire Rate: 18–23% · Pierce: +1 (fixed)
- Effect: effect key `stormjavelin` · spell STORM JAVELIN · pattern boomerang · cooldown 600f / 10s
- What it does: STORM JAVELIN (signature spell (periodic auto-cast)), boomerang pattern, every 10s. Affixes: Voltaic, Projectile Speed, Fire Rate, Pierce.
- Lore: "It is lightning, thrown. Maren's signature."
- ID: stormjavelin · trait keys: shock, quick, swift, pierce

### Sunfire Javelin — Unique · Javelin · hand · fire
- Base stat (roll range): Bullet Speed +8–12%
- Prefixes: Ignite, Fire Rate, Projectile Speed, Crit Damage
- Suffixes: none
- Roll ranges (per drop): Ignite: 50–60f · Fire Rate: 18–23% · Projectile Speed: 18–23% · Crit Damage: +30–45%
- Effect: effect key `sunfirejavelin` · spell SUNFIRE JAVELIN · pattern homing · cooldown 600f / 10s
- What it does: SUNFIRE JAVELIN (signature spell (periodic auto-cast)), homing pattern, every 10s. Affixes: Ignite, Fire Rate, Projectile Speed, Crit Damage.
- Lore: "A falling star, thrown."
- ID: sunfire javelin · trait keys: fireB, swift, quick, critdmg

### Thorn Javelin — Unique · Javelin · hand · physical
- Base stat (roll range): Bullet Speed +8–12%
- Prefixes: Pierce, AoE Size, Crit Damage
- Suffixes: Armor %
- Roll ranges (per drop): Pierce: +1 (fixed) · Armor %: 18–23% · AoE Size: 25–30% · Crit Damage: +30–45%
- Effect: effect key `thornjavelin` · spell THORN JAVELIN · pattern boomerang · cooldown 600f / 10s
- What it does: THORN JAVELIN (signature spell (periodic auto-cast)), boomerang pattern, every 10s. Affixes: Pierce, Armor %, AoE Size, Crit Damage.
- Lore: "A thorn, thrown. The garden has range now."
- ID: thornjavelin · trait keys: pierce, iron, heavy, critdmg

### Tide Javelin — Unique · Javelin · hand · physical
- Base stat (roll range): Bullet Speed +8–12%
- Prefixes: AoE Size, Fire Rate, Pierce
- Suffixes: Move Speed
- Roll ranges (per drop): AoE Size: 25–30% · Move Speed: 18–23% · Fire Rate: 18–23% · Pierce: +1 (fixed)
- Effect: effect key `tidechain` · spell TIDE CHAIN · pattern bounce x3 · cooldown 600f / 10s
- What it does: TIDE CHAIN (signature spell (periodic auto-cast)), bounce x3 pattern, every 10s. Affixes: AoE Size, Move Speed, Fire Rate, Pierce.
- Lore: "It rides the tide. Leviathan's reef-guard."
- ID: tidejavelin · trait keys: heavy, fleet, swift, pierce

### Void Javelin — Unique · Javelin · hand · void
- Base stat (roll range): Bullet Speed +8–12%
- Prefixes: Null, Projectile Speed, Fire Rate, Pierce
- Suffixes: none
- Roll ranges (per drop): Null: Presence · Projectile Speed: 18–23% · Fire Rate: 18–23% · Pierce: +1 (fixed)
- Effect: effect key `voidjavelin` · spell VOID JAVELIN · pattern homing · cooldown 600f / 10s
- What it does: VOID JAVELIN (signature spell (periodic auto-cast)), homing pattern, every 10s. Affixes: Null, Projectile Speed, Fire Rate, Pierce.
- Lore: "It unmakes in flight. The Jester's idea of fair."
- ID: voidjavelin · trait keys: voidt, quick, swift, pierce

### Anti-Magic Shield — Unique · Shield · hand · void
- Base stat (roll range): Armor +8–12%
- Prefixes: Null
- Suffixes: Armor %, Max HP, Move Speed
- Roll ranges (per drop): Null: Presence · Armor %: 18–23% · Max HP: +2–3 · Move Speed: 18–23%
- Effect: effect key `unmade` · spell UNMADE · pattern single
- What it does: UNMADE (shield spell (when-struck proc, 25%)), single pattern. When-Struck proc at 25% per equipped shield; range 400px. Affixes: Null, Armor %, Max HP, Move Speed.
- Lore: "It doesn't block magic. It unmakes it. The wardens' last resort."
- ID: antimagicshield · trait keys: voidt, iron, sturdy, fleet

### Ember Shield — Unique · Shield · hand · fire
- Base stat (roll range): Armor +8–12%
- Prefixes: Ignite, AoE Size
- Suffixes: Armor %, Max HP
- Roll ranges (per drop): Armor %: 18–23% · Max HP: +2–3 · Ignite: 50–60f · AoE Size: 25–30%
- Effect: effect key `embercounter` · spell EMBER COUNTER · pattern single
- What it does: EMBER COUNTER (shield spell (when-struck proc, 25%)), single pattern. When-Struck proc at 25% per equipped shield; range 400px. Affixes: Armor %, Max HP, Ignite, AoE Size.
- Lore: "It burns the hand that strikes it. Lina's guard."
- ID: embershield · trait keys: iron, sturdy, fireB, heavy

### Frost Shield — Unique · Shield · hand · ice
- Base stat (roll range): Armor +8–12%
- Prefixes: Brittle, Crit Chance
- Suffixes: Armor %, Max HP
- Roll ranges (per drop): Armor %: 18–23% · Max HP: +2–3 · Brittle: 50–60f · Crit Chance: 20–25%
- Effect: effect key `frostbite` · spell FROSTBITE · pattern single
- What it does: FROSTBITE (shield spell (when-struck proc, 25%)), single pattern. When-Struck proc at 25% per equipped shield; range 400px. Affixes: Armor %, Max HP, Brittle, Crit Chance.
- Lore: "It freezes the blow before it lands. The east door's shield-wall."
- ID: frostshield · trait keys: iron, sturdy, frostA, precise

### Galvanic Shield — Unique · Shield · hand · lightning
- Base stat (roll range): Armor +8–12%
- Prefixes: Voltaic, Fire Rate
- Suffixes: Armor %, Max HP
- Roll ranges (per drop): Armor %: 18–23% · Max HP: +2–3 · Voltaic: Presence · Fire Rate: 18–23%
- Effect: effect key `galvaniczap` · spell GALVANIC ZAP · pattern zigzag
- What it does: GALVANIC ZAP (shield spell (when-struck proc, 25%)), zigzag pattern. When-Struck proc at 25% per equipped shield; range 600px. Affixes: Armor %, Max HP, Voltaic, Fire Rate.
- Lore: "It grounds the lightning. Then returns it. With interest."
- ID: galvanicshield · trait keys: iron, sturdy, shock, swift

### Gilded Shield — Unique · Shield · hand · physical
- Base stat (roll range): Armor +8–12%
- Prefixes: none
- Suffixes: Armor %, Max HP, Magic Find, Pickup Radius %
- Roll ranges (per drop): Armor %: 18–23% · Max HP: +2–3 · Magic Find: 30–50 · Pickup Radius %: 40–60%
- Effect: effect key `gildedspray` · spell GILDED SPRAY · pattern fan x5
- What it does: GILDED SPRAY (shield spell (when-struck proc, 25%)), fan x5 pattern. When-Struck proc at 25% per equipped shield; range 250px. Affixes: Armor %, Max HP, Magic Find, Pickup Radius %.
- Lore: "Gold-plated. The queen's guard. It paid for itself. Barely."
- ID: gildedshield · trait keys: iron, sturdy, greedy, pickup

### Iron Plating — Unique · Shield · hand · fire
- Base stat (roll range): Armor +10–15%
- Prefixes: Ember
- Suffixes: Armor %, Max HP, Move Speed
- Roll ranges (per drop): Armor %: 18–23% · Max HP: +2–3 · Ember: 50–60f · Move Speed: 18–23%
- What it does: No signature spell. Power is base stat and affixes. Affixes: Armor %, Max HP, Ember, Move Speed.
- Lore: "Plating from the war machine. Still warm. Still angry."
- ID: ironplating · trait keys: iron, sturdy, fireA, fleet

### Leviathan Scale — Unique · Shield · hand · ice
- Base stat (roll range): Armor +8–12%
- Prefixes: Brittle
- Suffixes: Armor %, Max HP, Move Speed
- Roll ranges (per drop): Armor %: 18–23% · Max HP: +2–3 · Brittle: 50–60f · Move Speed: 18–23%
- Effect: effect key `scaleshot` · spell SCALE SHOT · pattern piercing · cooldown 600f / 10s
- What it does: SCALE SHOT (signature spell (periodic auto-cast)), piercing pattern, every 10s. Affixes: Armor %, Max HP, Brittle, Move Speed.
- Lore: "Harder than the deep is dark. The deep is very dark."
- ID: leviathanscale · trait keys: iron, sturdy, frostA, fleet

### Moon Shield — Unique · Shield · hand · physical
- Base stat (roll range): Armor +8–12%
- Prefixes: Crit Chance
- Suffixes: Armor %, Max HP, Move Speed
- Roll ranges (per drop): Armor %: 18–23% · Max HP: +2–3 · Crit Chance: 20–25% · Move Speed: 18–23%
- Effect: effect key `moonbeam` · spell MOONBEAM · pattern piercing
- What it does: MOONBEAM (shield spell (when-struck proc, 25%)), piercing pattern. When-Struck proc at 25% per equipped shield; range 800px. Affixes: Armor %, Max HP, Crit Chance, Move Speed.
- Lore: "It waxes and wanes. So does the damage. The pack's shield."
- ID: moonshield · trait keys: iron, sturdy, precise, fleet

### Null Shield — Unique · Shield · hand · void
- Base stat (roll range): Armor +8–12%
- Prefixes: Null
- Suffixes: Armor %, Max HP, Life Steal %
- Roll ranges (per drop): Null: Presence · Armor %: 18–23% · Max HP: +2–3 · Life Steal %: 20–25%
- Effect: effect key `nulldrain` · spell NULL DRAIN · pattern single
- What it does: NULL DRAIN (shield spell (when-struck proc, 25%)), single pattern. When-Struck proc at 25% per equipped shield; range 400px. Affixes: Null, Armor %, Max HP, Life Steal %.
- Lore: "It drinks what it blocks. Warden Vex's. She drank deep."
- ID: nullshield · trait keys: voidt, iron, sturdy, vamp

### Overdue Ledger — Unique · Shield · hand · ice
- Base stat (roll range): Armor +8–12%
- Prefixes: Glacial, Crit Chance
- Suffixes: Armor %, Max HP
- Roll ranges (per drop): Armor %: 18–23% · Max HP: +2–3 · Glacial: 50–60f · Crit Chance: 20–25%
- Effect: effect key `bookavalanche` · spell BOOK AVALANCHE · pattern rain x6 · cooldown 900f / 15s
- What it does: BOOK AVALANCHE (signature spell (periodic auto-cast)), rain x6 pattern, every 15s. Affixes: Armor %, Max HP, Glacial, Crit Chance.
- Lore: "Twenty-one names, paid in full. Nine still owe."
- ID: ledger · trait keys: iron, sturdy, frostB, precise

### Royal Peel Shield — Unique · Shield · hand · physical
- Base stat (roll range): Armor +8–12%
- Prefixes: none
- Suffixes: Max HP, Magic Find, Pickup Radius %, Armor %
- Roll ranges (per drop): Max HP: +2–3 · Magic Find: 30–50 · Pickup Radius %: 40–60% · Armor %: 18–23%
- Effect: effect key `royalburst` · spell ROYAL BURST · pattern aoeAttacker
- What it does: ROYAL BURST (shield spell (when-struck proc, 25%)), aoeAttacker pattern. When-Struck proc at 25% per equipped shield; range 100px. Affixes: Max HP, Magic Find, Pickup Radius %, Armor %.
- Lore: "The queen's guard. Slippery, but royal."
- ID: royalpeelshield · trait keys: sturdy, greedy, pickup, iron

### Thorn Shield — Unique · Shield · hand · physical
- Base stat (roll range): Armor +8–12%
- Prefixes: Projectile Speed
- Suffixes: Armor %, Max HP, Move Speed
- Roll ranges (per drop): Armor %: 18–23% · Max HP: +2–3 · Move Speed: 18–23% · Projectile Speed: 18–23%
- Effect: effect key `thornburst` · spell THORN BURST · pattern ring8 x8
- What it does: THORN BURST (shield spell (when-struck proc, 25%)), ring8 x8 pattern. When-Struck proc at 25% per equipped shield; range 200px. Affixes: Armor %, Max HP, Move Speed, Projectile Speed.
- Lore: "It bites back. The garden's idea of defense."
- ID: thornshield · trait keys: iron, sturdy, fleet, quick

### Wobble Shield — Unique · Shield · hand · physical
- Base stat (roll range): Armor +8–12%
- Prefixes: none
- Suffixes: Armor %, Max HP, Move Speed, Magic Find
- Roll ranges (per drop): Armor %: 18–23% · Max HP: +2–3 · Move Speed: 18–23% · Magic Find: 30–50
- Effect: effect key `wobble` · spell WOBBLE BURST · pattern sinefan x5
- What it does: WOBBLE BURST (shield spell (when-struck proc, 25%)), sinefan x5 pattern. When-Struck proc at 25% per equipped shield; range 250px. Affixes: Armor %, Max HP, Move Speed, Magic Find.
- Lore: "The Baron's shield. Wobbles, but never falls."
- ID: wobbleshield · trait keys: iron, sturdy, fleet, greedy

### Crystal Spear — Unique · Spear · hand · physical
- Base stat (roll range): Pierce +1–2
- Prefixes: Crit Chance, Pierce, Projectile Speed, Crit Damage
- Suffixes: none
- Roll ranges (per drop): Crit Chance: 20–25% · Pierce: +1 (fixed) · Projectile Speed: 18–23% · Crit Damage: +30–45%
- Effect: effect key `crystallance` · spell CRYSTAL LANCE · pattern piercing · cooldown 600f / 10s
- What it does: CRYSTAL LANCE (signature spell (periodic auto-cast)), piercing pattern, every 10s. Affixes: Crit Chance, Pierce, Projectile Speed, Crit Damage.
- Lore: "It finds the crack in any armor. The Warden sees all cracks."
- ID: crystalspear · trait keys: precise, pierce, quick, critdmg

### Doom Lance — Unique · Spear · hand · physical
- Base stat (roll range): Pierce +1–2
- Prefixes: Flat Damage, Pierce, AoE Size
- Suffixes: Life Steal %
- Roll ranges (per drop): Flat Damage: +3–5 · Pierce: +1 (fixed) · Life Steal %: 20–25% · AoE Size: 25–30%
- Effect: effect key `doomlance` · spell DOOM LANCE · pattern piercing · cooldown 600f / 10s
- What it does: DOOM LANCE (signature spell (periodic auto-cast)), piercing pattern, every 10s. Affixes: Flat Damage, Pierce, Life Steal %, AoE Size.
- Lore: "It ends arguments. The Hollow's chapel bell-ringers carried them."
- ID: doomlance · trait keys: flatdmg, pierce, vamp, heavy

### Ember Lance — Unique · Spear · hand · fire
- Base stat (roll range): Pierce +1–2
- Prefixes: Ember, Pierce, Projectile Speed, AoE Size
- Suffixes: none
- Roll ranges (per drop): Ember: 50–60f · Pierce: +1 (fixed) · Projectile Speed: 18–23% · AoE Size: 25–30%
- Effect: effect key `emberlance` · spell EMBER LANCE · pattern piercing · cooldown 600f / 10s
- What it does: EMBER LANCE (signature spell (periodic auto-cast)), piercing pattern, every 10s. Affixes: Ember, Pierce, Projectile Speed, AoE Size.
- Lore: "A lance of embers from Lina's first fire. Still warm."
- ID: emberlance · trait keys: fireA, pierce, quick, heavy

### Frost Lance — Unique · Spear · hand · ice
- Base stat (roll range): Pierce +1–2
- Prefixes: Brittle, Pierce, Projectile Speed
- Suffixes: Armor %
- Roll ranges (per drop): Brittle: 50–60f · Pierce: +1 (fixed) · Projectile Speed: 18–23% · Armor %: 18–23%
- Effect: effect key `frostlance` · spell FROST LANCE · pattern piercing · cooldown 600f / 10s
- What it does: FROST LANCE (signature spell (periodic auto-cast)), piercing pattern, every 10s. Affixes: Brittle, Pierce, Projectile Speed, Armor %.
- Lore: "It pierced the blizzard that buried the east door. Kept going."
- ID: frostlance · trait keys: frostA, pierce, quick, iron

### Gilded Lance — Unique · Spear · hand · physical
- Base stat (roll range): Pierce +1–2
- Prefixes: Pierce
- Suffixes: Magic Find, Armor %, Pickup Radius %
- Roll ranges (per drop): Magic Find: 30–50 · Pierce: +1 (fixed) · Armor %: 18–23% · Pickup Radius %: 40–60%
- Effect: effect key `gildedlance` · spell GILDED LANCE · pattern piercing · cooldown 600f / 10s
- What it does: GILDED LANCE (signature spell (periodic auto-cast)), piercing pattern, every 10s. Affixes: Magic Find, Pierce, Armor %, Pickup Radius %.
- Lore: "Gold-tipped. It finds gold. It found the queen's treasury. Once."
- ID: gildedlance · trait keys: greedy, pierce, iron, pickup

### Honey Lance — Unique · Spear · hand · physical
- Base stat (roll range): Pierce +1–2
- Prefixes: Pierce
- Suffixes: Magic Find, Pickup Radius %, Armor %
- Roll ranges (per drop): Magic Find: 30–50 · Pierce: +1 (fixed) · Pickup Radius %: 40–60% · Armor %: 18–23%
- Effect: effect key `honeylance` · spell HONEY LANCE · pattern piercing · cooldown 600f / 10s
- What it does: HONEY LANCE (signature spell (periodic auto-cast)), piercing pattern, every 10s. Affixes: Magic Find, Pierce, Pickup Radius %, Armor %.
- Lore: "Sticky and sharp. Honeybear's honor guard. They never let go."
- ID: honeylance · trait keys: greedy, pierce, pickup, iron

### Moon Lance — Unique · Spear · hand · physical
- Base stat (roll range): Pierce +1–2
- Prefixes: Crit Chance, Pierce, Fire Rate
- Suffixes: Move Speed
- Roll ranges (per drop): Crit Chance: 20–25% · Pierce: +1 (fixed) · Move Speed: 18–23% · Fire Rate: 18–23%
- Effect: effect key `moonlance` · spell MOON LANCE · pattern piercing · cooldown 600f / 10s
- What it does: MOON LANCE (signature spell (periodic auto-cast)), piercing pattern, every 10s. Affixes: Crit Chance, Pierce, Move Speed, Fire Rate.
- Lore: "It strikes by moonlight. The moon approves."
- ID: moonlance · trait keys: precise, pierce, fleet, swift

### Mountain Shard — Unique · Spear · hand · physical
- Base stat (roll range): Pierce +1–2
- Prefixes: AoE Size, Projectile Speed, Pierce, Flat Damage
- Suffixes: none
- Roll ranges (per drop): AoE Size: 25–30% · Projectile Speed: 18–23% · Pierce: +1 (fixed) · Flat Damage: +3–5
- What it does: No signature spell. Power is base stat and affixes. Affixes: AoE Size, Projectile Speed, Pierce, Flat Damage.
- Lore: "A chip off the mountain he moved. It still leans that way."
- ID: mountainshard · trait keys: heavy, quick, pierce, flatdmg

### Night Lance — Unique · Spear · hand · physical
- Base stat (roll range): Pierce +1–2
- Prefixes: Crit Chance, Pierce, Fire Rate
- Suffixes: Move Speed
- Roll ranges (per drop): Crit Chance: 20–25% · Pierce: +1 (fixed) · Move Speed: 18–23% · Fire Rate: 18–23%
- Effect: effect key `nightlance` · spell NIGHT LANCE · pattern piercing · cooldown 600f / 10s
- What it does: NIGHT LANCE (signature spell (periodic auto-cast)), piercing pattern, every 10s. Affixes: Crit Chance, Pierce, Move Speed, Fire Rate.
- Lore: "It strikes from the night. The night provides."
- ID: nightlance · trait keys: precise, pierce, fleet, swift

### Piercer — Unique · Spear · hand · physical
- Base stat (roll range): Pierce +1–2
- Prefixes: Projectile Speed, Fire Rate, Pierce, Crit Chance
- Suffixes: none
- Roll ranges (per drop): Projectile Speed: 18–23% · Fire Rate: 18–23% · Pierce: +1 (fixed) · Crit Chance: 20–25%
- Effect: effect key `pierce1` · spell PIERCER (effect key: pierce1)
- What it does: PIERCER (effect key: pierce1) (item effect (not a periodic signature spell)). Passive: your shots gain +1 pierce. Affixes: Projectile Speed, Fire Rate, Pierce, Crit Chance.
- Lore: "One thrust, three enemies. Warden Hart's. He was economical."
- ID: piercer · trait keys: quick, swift, pierce, precise

### Quicksilver Lance — Unique · Spear · hand · physical
- Base stat (roll range): Pierce +1–2
- Prefixes: Projectile Speed, Pierce, Projectile Size, Fire Rate
- Suffixes: none
- Roll ranges (per drop): Projectile Speed: 18–23% · Pierce: +1 (fixed) · Projectile Size: 22–30% · Fire Rate: 18–23%
- Effect: effect key `quicksilverfan` · spell QUICKSILVER FAN · pattern fan x3 · cooldown 600f / 10s
- What it does: QUICKSILVER FAN (signature spell (periodic auto-cast)), fan x3 pattern, every 10s. Affixes: Projectile Speed, Pierce, Projectile Size, Fire Rate.
- Lore: "Faster than sight. Warden Pell's favorite. She never missed."
- ID: quicksilverlance · trait keys: quick, pierce, projsize, swift

### Storm Lance — Unique · Spear · hand · lightning
- Base stat (roll range): Pierce +1–2
- Prefixes: Voltaic, Pierce, Fire Rate, Projectile Speed
- Suffixes: none
- Roll ranges (per drop): Voltaic: Presence · Pierce: +1 (fixed) · Fire Rate: 18–23% · Projectile Speed: 18–23%
- Effect: effect key `stormchain` · spell STORM CHAIN · pattern bounce x3 · cooldown 600f / 10s
- What it does: STORM CHAIN (signature spell (periodic auto-cast)), bounce x3 pattern, every 10s. Affixes: Voltaic, Pierce, Fire Rate, Projectile Speed.
- Lore: "Warden Maren threw it at the sky. The sky threw it back."
- ID: stormlance · trait keys: shock, pierce, swift, quick

### Sunfire Spear — Unique · Spear · hand · fire
- Base stat (roll range): Pierce +1–2
- Prefixes: Ignite, AoE Size, Fire Rate, Pierce
- Suffixes: none
- Roll ranges (per drop): Ignite: 50–60f · AoE Size: 25–30% · Fire Rate: 18–23% · Pierce: +1 (fixed)
- Effect: effect key `sunfirelance` · spell SUNFIRE LANCE · pattern piercing · cooldown 600f / 10s
- What it does: SUNFIRE LANCE (signature spell (periodic auto-cast)), piercing pattern, every 10s. Affixes: Ignite, AoE Size, Fire Rate, Pierce.
- Lore: "Burns through ranks."
- ID: sunfire spear · trait keys: fireB, heavy, swift, pierce

### Thorn Lance — Unique · Spear · hand · physical
- Base stat (roll range): Pierce +1–2
- Prefixes: Pierce, AoE Size
- Suffixes: Armor %, Max HP
- Roll ranges (per drop): Pierce: +1 (fixed) · Armor %: 18–23% · AoE Size: 25–30% · Max HP: +2–3
- Effect: effect key `thornlance` · spell THORN LANCE · pattern piercing · cooldown 600f / 10s
- What it does: THORN LANCE (signature spell (periodic auto-cast)), piercing pattern, every 10s. Affixes: Pierce, Armor %, AoE Size, Max HP.
- Lore: "A thorn grown to lance-size. The garden is getting ideas."
- ID: thornlance · trait keys: pierce, iron, heavy, sturdy

### Tide Lance — Unique · Spear · hand · physical
- Base stat (roll range): Pierce +1–2
- Prefixes: Pierce, AoE Size, Crit Damage
- Suffixes: Move Speed
- Roll ranges (per drop): Pierce: +1 (fixed) · Move Speed: 18–23% · AoE Size: 25–30% · Crit Damage: +30–45%
- Effect: effect key `tidewave` · spell TIDE WAVE · pattern roamer · cooldown 600f / 10s
- What it does: TIDE WAVE (signature spell (periodic auto-cast)), roamer pattern, every 10s. Affixes: Pierce, Move Speed, AoE Size, Crit Damage.
- Lore: "It rides the tide. The tide rides Leviathan. Mind the chain."
- ID: tidelance · trait keys: pierce, fleet, heavy, critdmg

### Void Lance — Unique · Spear · hand · void
- Base stat (roll range): Pierce +1–2
- Prefixes: Null, Pierce, Projectile Speed
- Suffixes: Life Steal %
- Roll ranges (per drop): Null: Presence · Pierce: +1 (fixed) · Projectile Speed: 18–23% · Life Steal %: 20–25%
- Effect: effect key `voidlance` · spell VOID LANCE · pattern piercing · cooldown 600f / 10s
- What it does: VOID LANCE (signature spell (periodic auto-cast)), piercing pattern, every 10s. Affixes: Null, Pierce, Projectile Speed, Life Steal %.
- Lore: "It pierces the void. The void doesn't mind. That's the scary part."
- ID: voidlance · trait keys: voidt, pierce, quick, vamp

### Voltaic Spear — Unique · Spear · hand · lightning
- Base stat (roll range): Pierce +1–2
- Prefixes: Voltaic, Pierce, Projectile Speed, Projectile Size
- Suffixes: none
- Roll ranges (per drop): Voltaic: Presence · Pierce: +1 (fixed) · Projectile Speed: 18–23% · Projectile Size: 22–30%
- Effect: effect key `voltaiclance` · spell VOLTAIC LANCE · pattern piercing · cooldown 600f / 10s
- What it does: VOLTAIC LANCE (signature spell (periodic auto-cast)), piercing pattern, every 10s. Affixes: Voltaic, Pierce, Projectile Speed, Projectile Size.
- Lore: "Thrown once. The lightning threw it back. They've been arguing since."
- ID: voltaicspear · trait keys: shock, pierce, quick, projsize

### Wyrm Lance — Unique · Spear · hand · fire
- Base stat (roll range): Pierce +1–2
- Prefixes: Ignite, Pierce, Projectile Speed, AoE Size
- Suffixes: none
- Roll ranges (per drop): Ignite: 50–60f · Pierce: +1 (fixed) · Projectile Speed: 18–23% · AoE Size: 25–30%
- Effect: effect key `wyrmlance` · spell WYRM LANCE · pattern piercing · cooldown 600f / 10s
- What it does: WYRM LANCE (signature spell (periodic auto-cast)), piercing pattern, every 10s. Affixes: Ignite, Pierce, Projectile Speed, AoE Size.
- Lore: "Forged from a wyrm's tooth. The wyrm wants it back."
- ID: wyrmlance · trait keys: fireB, pierce, quick, heavy

### Bone Staff — Unique · Staff · hand · physical
- Base stat (roll range): AoE Size +8–12%
- Prefixes: AoE Size
- Suffixes: Move Speed, Max HP, Armor %
- Roll ranges (per drop): AoE Size: 25–30% · Move Speed: 18–23% · Max HP: +2–3 · Armor %: 18–23%
- Effect: effect key `bonesummon` · spell BONE SUMMON · pattern summon x1 · cooldown 900f / 15s
- What it does: BONE SUMMON (signature spell (periodic auto-cast)), summon x1 pattern, every 15s. Affixes: AoE Size, Move Speed, Max HP, Armor %.
- Lore: "Carved from bone. Whose? The staff isn't saying."
- ID: bonestaff · trait keys: heavy, fleet, sturdy, iron

### Crystal Staff — Unique · Staff · hand · physical
- Base stat (roll range): AoE Size +8–12%
- Prefixes: Crit Chance, AoE Size, Projectile Speed, Fire Rate
- Suffixes: none
- Roll ranges (per drop): Crit Chance: 20–25% · AoE Size: 25–30% · Projectile Speed: 18–23% · Fire Rate: 18–23%
- Effect: effect key `crystalvolley` · spell CRYSTAL VOLLEY · pattern fan x3 · cooldown 600f / 10s
- What it does: CRYSTAL VOLLEY (signature spell (periodic auto-cast)), fan x3 pattern, every 10s. Affixes: Crit Chance, AoE Size, Projectile Speed, Fire Rate.
- Lore: "It focuses light. The Crystal Warden's spare lens."
- ID: crystalstaff · trait keys: precise, heavy, quick, swift

### Doom Staff — Unique · Staff · hand · physical
- Base stat (roll range): AoE Size +8–12%
- Prefixes: Flat Damage, AoE Size, Fire Rate
- Suffixes: Life Steal %
- Roll ranges (per drop): Flat Damage: +3–5 · AoE Size: 25–30% · Life Steal %: 20–25% · Fire Rate: 18–23%
- Effect: effect key `doomnova` · spell DOOM NOVA · pattern ring · cooldown 900f / 15s
- What it does: DOOM NOVA (signature spell (periodic auto-cast)), ring pattern, every 15s. Affixes: Flat Damage, AoE Size, Life Steal %, Fire Rate.
- Lore: "It dooms. The chapel's last sermon, in staff form."
- ID: doomstaff · trait keys: flatdmg, heavy, vamp, swift

### Ember Staff — Unique · Staff · hand · fire
- Base stat (roll range): AoE Size +8–12%
- Prefixes: Ember, AoE Size, Projectile Speed, Fire Rate
- Suffixes: none
- Roll ranges (per drop): Ember: 50–60f · AoE Size: 25–30% · Projectile Speed: 18–23% · Fire Rate: 18–23%
- Effect: effect key `embernova` · spell EMBER NOVA · pattern ring · cooldown 600f / 10s
- What it does: EMBER NOVA (signature spell (periodic auto-cast)), ring pattern, every 10s. Affixes: Ember, AoE Size, Projectile Speed, Fire Rate.
- Lore: "It burns. Lina's first staff. She outgrew it. It didn't."
- ID: emberstaff · trait keys: fireA, heavy, quick, swift

### Gilded Sceptre — Unique · Staff · hand · physical
- Base stat (roll range): AoE Size +8–12%
- Prefixes: AoE Size
- Suffixes: Magic Find, Pickup Radius %, Max HP
- Roll ranges (per drop): Magic Find: 30–50 · Pickup Radius %: 40–60% · Max HP: +2–3 · AoE Size: 25–30%
- Effect: effect key `goldenrain` · spell GOLDEN RAIN · pattern rain x7 · cooldown 900f / 15s
- What it does: GOLDEN RAIN (signature spell (periodic auto-cast)), rain x7 pattern, every 15s. Affixes: Magic Find, Pickup Radius %, Max HP, AoE Size.
- Lore: "Gold all the way down. Like her excuses."
- ID: gildedsceptre · trait keys: greedy, pickup, sturdy, heavy

### Gilded Staff — Unique · Staff · hand · physical
- Base stat (roll range): AoE Size +8–12%
- Prefixes: AoE Size
- Suffixes: Magic Find, Pickup Radius %, Armor %
- Roll ranges (per drop): Magic Find: 30–50 · Pickup Radius %: 40–60% · AoE Size: 25–30% · Armor %: 18–23%
- Effect: effect key `gildednova` · spell GILDED NOVA · pattern ring · cooldown 600f / 10s
- What it does: GILDED NOVA (signature spell (periodic auto-cast)), ring pattern, every 10s. Affixes: Magic Find, Pickup Radius %, AoE Size, Armor %.
- Lore: "Gold staff. The queen's tax collectors. They taxed the magic too."
- ID: gildedstaff · trait keys: greedy, pickup, heavy, iron

### Glacier Staff — Unique · Staff · hand · ice
- Base stat (roll range): AoE Size +8–12%
- Prefixes: Glacial
- Suffixes: Armor %, Max HP, Move Speed
- Roll ranges (per drop): Glacial: 50–60f · Armor %: 18–23% · Max HP: +2–3 · Move Speed: 18–23%
- Effect: effect key `glaciernova` · spell GLACIER NOVA · pattern ring · cooldown 900f / 15s
- What it does: GLACIER NOVA (signature spell (periodic auto-cast)), ring pattern, every 15s. Affixes: Glacial, Armor %, Max HP, Move Speed.
- Lore: "It freezes. The east door's last winter, bottled."
- ID: glacierstaff · trait keys: frostB, iron, sturdy, fleet

### Honey Staff — Unique · Staff · hand · physical
- Base stat (roll range): AoE Size +8–12%
- Prefixes: AoE Size
- Suffixes: Magic Find, Armor %, Pickup Radius %
- Roll ranges (per drop): Magic Find: 30–50 · Armor %: 18–23% · Pickup Radius %: 40–60% · AoE Size: 25–30%
- Effect: effect key `honeynova` · spell HONEY NOVA · pattern ring · cooldown 600f / 10s
- What it does: HONEY NOVA (signature spell (periodic auto-cast)), ring pattern, every 10s. Affixes: Magic Find, Armor %, Pickup Radius %, AoE Size.
- Lore: "Sweet staff. Honeybear's court. Everything sticks."
- ID: honeystaff · trait keys: greedy, iron, pickup, heavy

### Moon Staff — Unique · Staff · hand · physical
- Base stat (roll range): AoE Size +8–12%
- Prefixes: Crit Chance, AoE Size, Fire Rate
- Suffixes: Move Speed
- Roll ranges (per drop): Crit Chance: 20–25% · AoE Size: 25–30% · Fire Rate: 18–23% · Move Speed: 18–23%
- Effect: effect key `moonnova` · spell MOON NOVA · pattern ring · cooldown 600f / 10s
- What it does: MOON NOVA (signature spell (periodic auto-cast)), ring pattern, every 10s. Affixes: Crit Chance, AoE Size, Fire Rate, Move Speed.
- Lore: "It channels moonlight. The pack-shamans' focus."
- ID: moonstaff · trait keys: precise, heavy, swift, fleet

### Prism Staff — Unique · Staff · hand · physical
- Base stat (roll range): AoE Size +8–12%
- Prefixes: Crit Chance, Crit Damage, Fire Rate, Projectile Speed
- Suffixes: none
- Roll ranges (per drop): Crit Chance: 20–25% · Crit Damage: +30–45% · Fire Rate: 18–23% · Projectile Speed: 18–23%
- Effect: effect key `prismvolley` · spell PRISM VOLLEY · pattern fan x5 · cooldown 600f / 10s
- What it does: PRISM VOLLEY (signature spell (periodic auto-cast)), fan x5 pattern, every 10s. Affixes: Crit Chance, Crit Damage, Fire Rate, Projectile Speed.
- Lore: "Light bends. So do its bolts. So did the Warden's morals."
- ID: prismstaff · trait keys: precise, critdmg, swift, quick

### Quicksilver Staff — Unique · Staff · hand · physical
- Base stat (roll range): AoE Size +8–12%
- Prefixes: Projectile Speed, AoE Size, Fire Rate, Projectile Size
- Suffixes: none
- Roll ranges (per drop): Projectile Speed: 18–23% · AoE Size: 25–30% · Fire Rate: 18–23% · Projectile Size: 22–30%
- Effect: effect key `quicksilverspiral` · spell QUICKSILVER SPIRAL · pattern spiral · cooldown 600f / 10s
- What it does: QUICKSILVER SPIRAL (signature spell (periodic auto-cast)), spiral pattern, every 10s. Affixes: Projectile Speed, AoE Size, Fire Rate, Projectile Size.
- Lore: "Faster than thought. Warden Pell's. Obviously."
- ID: quicksilverstaff · trait keys: quick, heavy, swift, projsize

### Seeking Staff — Unique · Staff · hand · physical
- Base stat (roll range): AoE Size +8–12%
- Prefixes: Crit Damage, AoE Size, Fire Rate, Projectile Speed
- Suffixes: none
- Roll ranges (per drop): Crit Damage: +30–45% · AoE Size: 25–30% · Fire Rate: 18–23% · Projectile Speed: 18–23%
- Effect: effect key `seekingbolt` · spell SEEKING BOLT · pattern homing · cooldown 600f / 10s
- What it does: SEEKING BOLT (signature spell (periodic auto-cast)), homing pattern, every 10s. Affixes: Crit Damage, AoE Size, Fire Rate, Projectile Speed.
- Lore: "It seeks. It found the ninth warden. She wishes it hadn't."
- ID: seekingstaff · trait keys: critdmg, heavy, swift, quick

### Sunfire Staff — Unique · Staff · hand · fire
- Base stat (roll range): AoE Size +8–12%
- Prefixes: Ember, AoE Size, Elemental Damage %, Fire Rate
- Suffixes: none
- Roll ranges (per drop): Ember: 50–60f · AoE Size: 25–30% · Elemental Damage %: 18–25% · Fire Rate: 18–23%
- Effect: effect key `sunfirerain` · spell SUNFIRE RAIN · pattern rain x3 · cooldown 900f / 15s
- What it does: SUNFIRE RAIN (signature spell (periodic auto-cast)), rain x3 pattern, every 15s. Affixes: Ember, AoE Size, Elemental Damage %, Fire Rate.
- Lore: "The sun's own scepter."
- ID: sunfire staff · trait keys: fireA, heavy, eledmg, swift

### Tempest Staff — Unique · Staff · hand · lightning
- Base stat (roll range): AoE Size +10–15%
- Prefixes: AoE Size, Voltaic, Fire Rate, Projectile Speed
- Suffixes: none
- Roll ranges (per drop): AoE Size: 25–30% · Voltaic: Presence · Fire Rate: 18–23% · Projectile Speed: 18–23%
- Effect: effect key `tempest` · spell TEMPEST
- What it does: TEMPEST (item effect (not a periodic signature spell)). Periodic: tempest bolts strike nearby enemies (element of the firing weapon). Affixes: AoE Size, Voltaic, Fire Rate, Projectile Speed.
- Lore: "The Conductor's rehearsal baton. The storm learned its part."
- ID: stormstaff · trait keys: heavy, shock, swift, quick

### Thorn Staff — Unique · Staff · hand · physical
- Base stat (roll range): AoE Size +8–12%
- Prefixes: AoE Size
- Suffixes: Armor %, Max HP, Move Speed
- Roll ranges (per drop): AoE Size: 25–30% · Armor %: 18–23% · Max HP: +2–3 · Move Speed: 18–23%
- Effect: effect key `thornnova` · spell THORN NOVA · pattern ring · cooldown 600f / 10s
- What it does: THORN NOVA (signature spell (periodic auto-cast)), ring pattern, every 10s. Affixes: AoE Size, Armor %, Max HP, Move Speed.
- Lore: "It grows thorns. The gardeners' walking stick."
- ID: thornstaff · trait keys: heavy, iron, sturdy, fleet

### Thunder Staff — Unique · Staff · hand · lightning
- Base stat (roll range): AoE Size +8–12%
- Prefixes: Voltaic, AoE Size, Fire Rate, Projectile Speed
- Suffixes: none
- Roll ranges (per drop): Voltaic: Presence · AoE Size: 25–30% · Fire Rate: 18–23% · Projectile Speed: 18–23%
- Effect: effect key `thundernova` · spell THUNDER NOVA · pattern ring · cooldown 600f / 10s
- What it does: THUNDER NOVA (signature spell (periodic auto-cast)), ring pattern, every 10s. Affixes: Voltaic, AoE Size, Fire Rate, Projectile Speed.
- Lore: "It calls thunder. Warden Maren's. She liked the noise."
- ID: thunderstaff · trait keys: shock, heavy, swift, quick

### Tide Staff — Unique · Staff · hand · physical
- Base stat (roll range): AoE Size +8–12%
- Prefixes: AoE Size, Crit Damage, Fire Rate
- Suffixes: Move Speed
- Roll ranges (per drop): AoE Size: 25–30% · Crit Damage: +30–45% · Fire Rate: 18–23% · Move Speed: 18–23%
- Effect: effect key `tidenova` · spell TIDE NOVA · pattern ring · cooldown 600f / 10s
- What it does: TIDE NOVA (signature spell (periodic auto-cast)), ring pattern, every 10s. Affixes: AoE Size, Crit Damage, Fire Rate, Move Speed.
- Lore: "It commands the tide. The tide pretends to listen."
- ID: tidestaff · trait keys: heavy, critdmg, swift, fleet

### Void Staff — Unique · Staff · hand · void
- Base stat (roll range): AoE Size +8–12%
- Prefixes: Null, AoE Size, Elemental Damage %, Projectile Speed
- Suffixes: none
- Roll ranges (per drop): Null: Presence · AoE Size: 25–30% · Elemental Damage %: 18–25% · Projectile Speed: 18–23%
- Effect: effect key `voidnova` · spell VOID NOVA · pattern ring · cooldown 600f / 10s
- What it does: VOID NOVA (signature spell (periodic auto-cast)), ring pattern, every 10s. Affixes: Null, AoE Size, Elemental Damage %, Projectile Speed.
- Lore: "It opens the void. The Jester's doorstop."
- ID: voidstaff · trait keys: voidt, heavy, eledmg, quick

### Assassin's Blade — Unique · Sword · hand · physical
- Base stat (roll range): Bullet Speed +8–12%
- Prefixes: Crit Chance, Flat Damage, Pierce
- Suffixes: Armor %
- Roll ranges (per drop): Crit Chance: 20–25% · Flat Damage: +3–5 · Pierce: +1 (fixed) · Armor %: 18–23%
- Effect: effect key `assassinstrike` · spell ASSASSIN'S STRIKE · pattern single · cooldown 450f / 7.5s
- What it does: ASSASSIN'S STRIKE (signature spell (periodic auto-cast)), single pattern, every 7.5s. Affixes: Crit Chance, Flat Damage, Pierce, Armor %.
- Lore: "One cut. No second. The ninth warden's last argument."
- ID: assassinsblade · trait keys: precise, flatdmg, pierce, iron

### Bear Claw — Unique · Sword · hand · physical
- Base stat (roll range): Bullet Speed +8–12%
- Prefixes: AoE Size, Flat Damage
- Suffixes: Armor %, Life Steal %
- Roll ranges (per drop): AoE Size: 25–30% · Armor %: 18–23% · Life Steal %: 20–25% · Flat Damage: +3–5
- Effect: effect key `bearclaw` · spell BEAR CLAW · pattern fan x3 · cooldown 600f / 10s
- What it does: BEAR CLAW (signature spell (periodic auto-cast)), fan x3 pattern, every 10s. Affixes: AoE Size, Armor %, Life Steal %, Flat Damage.
- Lore: "Honeybear's claw. It still drips. The bees follow it."
- ID: bearclaw · trait keys: heavy, iron, vamp, flatdmg

### Bramble Blade — Unique · Sword · hand · physical
- Base stat (roll range): Bullet Speed +8–12%
- Prefixes: Fire Rate, Pierce
- Suffixes: Armor %, Life Steal %
- Roll ranges (per drop): Armor %: 18–23% · Fire Rate: 18–23% · Life Steal %: 20–25% · Pierce: +1 (fixed)
- Effect: effect key `brambleslash` · spell BRAMBLE SLASH · pattern fan x3 · cooldown 600f / 10s
- What it does: BRAMBLE SLASH (signature spell (periodic auto-cast)), fan x3 pattern, every 10s. Affixes: Armor %, Fire Rate, Life Steal %, Pierce.
- Lore: "The thorns grow toward warm things. This one grew toward you."
- ID: brambleblade · trait keys: iron, swift, vamp, pierce

### Brine Cutlass — Unique · Sword · hand · ice
- Base stat (roll range): Bullet Speed +8–12%
- Prefixes: Glacial, Projectile Speed, Fire Rate
- Suffixes: Armor %
- Roll ranges (per drop): Glacial: 50–60f · Projectile Speed: 18–23% · Fire Rate: 18–23% · Armor %: 18–23%
- Effect: effect key `seashanty` · spell SEA SHANTY · cooldown 600f / 10s
- What it does: SEA SHANTY (signature spell (periodic auto-cast)), every 10s. Cone shock cast from the item (telegraphed cone). One of the three original signature spells — implemented in its own cast function, so no pattern field in the spell table. Affixes: Glacial, Projectile Speed, Fire Rate, Armor %.
- Lore: "Brinebeard's cutlass. It sang the SEA SHANTY once. The sea sang back."
- ID: brinecutlass · trait keys: frostB, quick, swift, iron

### Bullwhip — Unique · Sword · hand · physical
- Base stat (roll range): AoE Size +8–12%
- Prefixes: AoE Size, Pierce
- Suffixes: Armor %, Magic Find
- Roll ranges (per drop): AoE Size: 25–30% · Armor %: 18–23% · Pierce: +1 (fixed) · Magic Find: 30–50
- Effect: effect key `indie` · spell WHIP LASH
- What it does: WHIP LASH (item effect (not a periodic signature spell)). Periodic Whip Lash cast (Indie Jones signature effect, §29.146). Affixes: AoE Size, Armor %, Pierce, Magic Find.
- Lore: "It dragged the fight to her. The fight regrets it."
- ID: bullwhip · trait keys: heavy, iron, pierce, greedy

### Candy Cane — Unique · Sword · hand · fire
- Base stat (roll range): Bullet Speed +8–12%
- Prefixes: Ember, Fire Rate, AoE Size, Elemental Damage %
- Suffixes: none
- Roll ranges (per drop): Ember: 50–60f · Fire Rate: 18–23% · AoE Size: 25–30% · Elemental Damage %: 18–25%
- Effect: effect key `sugarstorm` · spell SUGAR STORM · pattern fan x5 · cooldown 900f / 15s
- What it does: SUGAR STORM (signature spell (periodic auto-cast)), fan x5 pattern, every 15s. Affixes: Ember, Fire Rate, AoE Size, Elemental Damage %.
- Lore: "Sweet, sharp, slightly sticky. Like her advice."
- ID: candycane · trait keys: fireA, swift, heavy, eledmg

### Duelist's Rapier — Unique · Sword · hand · physical
- Base stat (roll range): Bullet Speed +8–12%
- Prefixes: Crit Chance, Fire Rate
- Suffixes: Armor %, Move Speed
- Roll ranges (per drop): Crit Chance: 20–25% · Fire Rate: 18–23% · Armor %: 18–23% · Move Speed: 18–23%
- Effect: effect key `riposte` · spell RIPOSTE · pattern boomerang · cooldown 600f / 10s
- What it does: RIPOSTE (signature spell (periodic auto-cast)), boomerang pattern, every 10s. Affixes: Crit Chance, Fire Rate, Armor %, Move Speed.
- Lore: "The duel ends at the first touch. Ronin's student. Briefly."
- ID: duelistrapier · trait keys: precise, swift, iron, fleet

### Fallen Blade — Unique · Sword · hand · physical
- Base stat (roll range): Bullet Speed +8–12%
- Prefixes: Fire Rate, AoE Size, Pierce
- Suffixes: Life Steal %
- Roll ranges (per drop): Life Steal %: 20–25% · Fire Rate: 18–23% · AoE Size: 25–30% · Pierce: +1 (fixed)
- Effect: effect key `fallenbleed` · spell BLEED
- What it does: BLEED (item effect (not a periodic signature spell)). On hit: first hit on each enemy makes it bleed (damage over time, 1 dmg / 30 frames). Affixes: Life Steal %, Fire Rate, AoE Size, Pierce.
- Lore: "The blade Ronin dropped. It still remembers duels."
- ID: fallenblade · trait keys: vamp, swift, heavy, pierce

### Hollow Blade — Unique · Sword · hand · physical
- Base stat (roll range): Fire Rate +8–12%
- Prefixes: Pierce, AoE Size, Fire Rate, Crit Chance
- Suffixes: none
- Roll ranges (per drop): Pierce: +1 (fixed) · AoE Size: 25–30% · Fire Rate: 18–23% · Crit Chance: 20–25%
- Effect: effect key `hollowgate` · spell HOLLOW GATE · pattern single · cooldown 900f / 15s
- What it does: HOLLOW GATE (signature spell (periodic auto-cast)), single pattern, every 15s. Affixes: Pierce, AoE Size, Fire Rate, Crit Chance.
- Lore: "It cuts toward the Hollow. Everything down here does, eventually."
- ID: hollowblade · trait keys: pierce, heavy, swift, precise

### Null Edge — Unique · Sword · hand · void
- Base stat (roll range): Bullet Speed +8–12%
- Prefixes: Null, Projectile Speed, Pierce
- Suffixes: Life Steal %
- Roll ranges (per drop): Null: Presence · Projectile Speed: 18–23% · Life Steal %: 20–25% · Pierce: +1 (fixed)
- Effect: effect key `nulledge` · spell NULL EDGE · pattern piercing · cooldown 600f / 10s
- What it does: NULL EDGE (signature spell (periodic auto-cast)), piercing pattern, every 10s. Affixes: Null, Projectile Speed, Life Steal %, Pierce.
- Lore: "The edge of nothing. The cut stays cut. So does the silence."
- ID: nulledge · trait keys: voidt, quick, vamp, pierce

### Pyrebrand — Unique · Sword · hand · fire
- Base stat (roll range): Bullet Speed +8–12%
- Prefixes: Ignite, AoE Size, Projectile Speed, Flat Damage
- Suffixes: none
- Roll ranges (per drop): Ignite: 50–60f · AoE Size: 25–30% · Projectile Speed: 18–23% · Flat Damage: +3–5
- Effect: effect key `pyreslash` · spell PYRE SLASH · pattern fan x3 · cooldown 600f / 10s
- What it does: PYRE SLASH (signature spell (periodic auto-cast)), fan x3 pattern, every 10s. Affixes: Ignite, AoE Size, Projectile Speed, Flat Damage.
- Lore: "Branded by the pyre. It burns on both ends. Like Lina's temper."
- ID: pyrebrand · trait keys: fireB, heavy, quick, flatdmg

### Quicksilver Blade — Unique · Sword · hand · physical
- Base stat (roll range): Bullet Speed +8–12%
- Prefixes: Projectile Speed, Projectile Size
- Suffixes: Cooldown Reduction %, Armor %
- Roll ranges (per drop): Cooldown Reduction %: 15–20% · Projectile Speed: 18–23% · Projectile Size: 22–30% · Armor %: 18–23%
- Effect: effect key `quicksilverslash` · spell QUICKSILVER SLASH · pattern single · cooldown 450f / 7.5s
- What it does: QUICKSILVER SLASH (signature spell (periodic auto-cast)), single pattern, every 7.5s. Affixes: Cooldown Reduction %, Projectile Speed, Projectile Size, Armor %.
- Lore: "Liquid metal. Pell's. It was already where she aimed."
- ID: quicksilverblade · trait keys: cdr, quick, projsize, iron

### Seppuku Blade — Unique · Sword · hand · physical
- Base stat (roll range): Bullet Speed +8–12%
- Prefixes: Fire Rate, Pierce
- Suffixes: Armor %, Life Steal %
- Roll ranges (per drop): Armor %: 18–23% · Fire Rate: 18–23% · Life Steal %: 20–25% · Pierce: +1 (fixed)
- Effect: effect key `seppukublade` · spell SEPPUKU BLADE · pattern piercing · cooldown 600f / 10s
- What it does: SEPPUKU BLADE (signature spell (periodic auto-cast)), piercing pattern, every 10s. Affixes: Armor %, Fire Rate, Life Steal %, Pierce.
- Lore: "The second blade. He never used it. That's the tragedy."
- ID: seppukublade · trait keys: iron, swift, vamp, pierce

### Squeak Hammer — Unique · Sword · hand · physical
- Base stat (roll range): Fire Rate +8–12%
- Prefixes: Fire Rate, Projectile Speed, AoE Size
- Suffixes: Magic Find
- Roll ranges (per drop): Fire Rate: 18–23% · Magic Find: 30–50 · Projectile Speed: 18–23% · AoE Size: 25–30%
- Effect: effect key `squeak` · spell SQUEAK KNOCKBACK
- What it does: SQUEAK KNOCKBACK (item effect (not a periodic signature spell)). On hit: knocks back ALL nearby enemies (200px radius, 30px push). Affixes: Fire Rate, Magic Find, Projectile Speed, AoE Size.
- Lore: "The Jester's hammer. Squeaks on impact. Devastating."
- ID: squeakhammer · trait keys: swift, greedy, quick, heavy

### Stormbrand — Unique · Sword · hand · lightning
- Base stat (roll range): Bullet Speed +8–12%
- Prefixes: Voltaic, Fire Rate, Projectile Speed
- Suffixes: Move Speed
- Roll ranges (per drop): Voltaic: Presence · Fire Rate: 18–23% · Projectile Speed: 18–23% · Move Speed: 18–23%
- Effect: effect key `stormslash` · spell STORM SLASH · pattern fan x3 · cooldown 600f / 10s
- What it does: STORM SLASH (signature spell (periodic auto-cast)), fan x3 pattern, every 10s. Affixes: Voltaic, Fire Rate, Projectile Speed, Move Speed.
- Lore: "Struck by lightning twice. The third time it struck back. Maren's."
- ID: stormbrand · trait keys: shock, swift, quick, fleet

### Stormreaver — Unique · Sword · hand · lightning
- Base stat (roll range): Bullet Speed +8–12%
- Prefixes: Voltaic, Fire Rate, Projectile Speed
- Suffixes: Move Speed
- Roll ranges (per drop): Voltaic: Presence · Fire Rate: 18–23% · Projectile Speed: 18–23% · Move Speed: 18–23%
- Effect: effect key `stormreaver` · spell STORM REAVER · pattern spiral · cooldown 600f / 10s
- What it does: STORM REAVER (signature spell (periodic auto-cast)), spiral pattern, every 10s. Affixes: Voltaic, Fire Rate, Projectile Speed, Move Speed.
- Lore: "It reaves the storm. The storm reaves back. Maren's last."
- ID: stormreaver · trait keys: shock, swift, quick, fleet

### Winter's Edge — Unique · Sword · hand · ice
- Base stat (roll range): Bullet Speed +8–12%
- Prefixes: Brittle, Projectile Speed, Flat Damage
- Suffixes: Armor %
- Roll ranges (per drop): Brittle: 50–60f · Armor %: 18–23% · Projectile Speed: 18–23% · Flat Damage: +3–5
- Effect: effect key `winteredge` · spell WINTER'S EDGE · pattern fan x3 · cooldown 600f / 10s
- What it does: WINTER'S EDGE (signature spell (periodic auto-cast)), fan x3 pattern, every 10s. Affixes: Brittle, Armor %, Projectile Speed, Flat Damage.
- Lore: "The edge of winter. Frostbite's. It cuts and stays cut."
- ID: wintersedge · trait keys: frostA, iron, quick, flatdmg

### Baton of Endings — Unique · Wand · hand · physical
- Base stat (roll range): AoE Size +8–12%
- Prefixes: AoE Size, Fire Rate, Projectile Speed
- Suffixes: Cooldown Reduction %
- Roll ranges (per drop): AoE Size: 25–30% · Fire Rate: 18–23% · Projectile Speed: 18–23% · Cooldown Reduction %: 15–20%
- Effect: effect key `chord` · spell MUSICAL CHORD
- What it does: MUSICAL CHORD (item effect (not a periodic signature spell)). Periodic cast: a 4-note chord of bolts in a row, every 600 frames (10s). Affixes: AoE Size, Fire Rate, Projectile Speed, Cooldown Reduction %.
- Lore: "The Conductor's baton. Every end has a score."
- ID: baton · trait keys: heavy, swift, quick, cdr

### Bloom Wand — Unique · Wand · hand · physical
- Base stat (roll range): AoE Size +8–12%
- Prefixes: AoE Size
- Suffixes: Armor %, Magic Find, Max HP
- Roll ranges (per drop): AoE Size: 25–30% · Armor %: 18–23% · Magic Find: 30–50 · Max HP: +2–3
- Effect: effect key `bloomsummon` · spell BLOOM · pattern summon x1 · cooldown 900f / 15s
- What it does: BLOOM (signature spell (periodic auto-cast)), summon x1 pattern, every 15s. Affixes: AoE Size, Armor %, Magic Find, Max HP.
- Lore: "The Thorn Regent's gardeners carried these. Things grew. Things."
- ID: bloomwand · trait keys: heavy, iron, greedy, sturdy

### Chronomancer's Wand — Unique · Wand · hand · physical
- Base stat (roll range): Fire Rate +8–12%
- Prefixes: Fire Rate, Projectile Speed, Crit Damage
- Suffixes: Cooldown Reduction %
- Roll ranges (per drop): Cooldown Reduction %: 15–20% · Fire Rate: 18–23% · Projectile Speed: 18–23% · Crit Damage: +30–45%
- Effect: effect key `chronobolt` · spell CHRONO BOLT · pattern single · cooldown 450f / 7.5s
- What it does: CHRONO BOLT (signature spell (periodic auto-cast)), single pattern, every 7.5s. Affixes: Cooldown Reduction %, Fire Rate, Projectile Speed, Crit Damage.
- Lore: "It casts tomorrow's spell today. The Oracle's spare."
- ID: chronomancerswand · trait keys: cdr, swift, quick, critdmg

### Ember Wand — Unique · Wand · hand · fire
- Base stat (roll range): AoE Size +8–12%
- Prefixes: Ember, AoE Size, Fire Rate, Projectile Speed
- Suffixes: none
- Roll ranges (per drop): Ember: 50–60f · AoE Size: 25–30% · Fire Rate: 18–23% · Projectile Speed: 18–23%
- Effect: effect key `emberbolt` · spell EMBER BOLT · pattern single · cooldown 600f / 10s
- What it does: EMBER BOLT (signature spell (periodic auto-cast)), single pattern, every 10s. Affixes: Ember, AoE Size, Fire Rate, Projectile Speed.
- Lore: "Warden Hart's wand. He warmed his hands on it for thirty years."
- ID: emberwand · trait keys: fireA, heavy, swift, quick

### Galvanic Storm Wand — Unique · Wand · hand · lightning
- Base stat (roll range): Crit Chance +8–12%
- Prefixes: Voltaic, Elemental Damage %, Fire Rate, Crit Damage
- Suffixes: none
- Roll ranges (per drop): Voltaic: Presence · Elemental Damage %: 18–25% · Fire Rate: 18–23% · Crit Damage: +30–45%
- Effect: effect key `galvanicstorm` · spell GALVANIC STORM · pattern zigzag · cooldown 600f / 10s
- What it does: GALVANIC STORM (signature spell (periodic auto-cast)), zigzag pattern, every 10s. Affixes: Voltaic, Elemental Damage %, Fire Rate, Crit Damage.
- Lore: "The current that never rests. Neither did Maren."
- ID: galvanicstormwand · trait keys: shock, eledmg, swift, critdmg

### Gilded Wand — Unique · Wand · hand · physical
- Base stat (roll range): AoE Size +8–12%
- Prefixes: Fire Rate
- Suffixes: Magic Find, Pickup Radius %, Armor %
- Roll ranges (per drop): Magic Find: 30–50 · Pickup Radius %: 40–60% · Fire Rate: 18–23% · Armor %: 18–23%
- Effect: effect key `gildedbolt` · spell GILDED BOLT · pattern single · cooldown 600f / 10s
- What it does: GILDED BOLT (signature spell (periodic auto-cast)), single pattern, every 10s. Affixes: Magic Find, Pickup Radius %, Fire Rate, Armor %.
- Lore: "Gold in, gold out. The Banana Queen's tax collectors carried them."
- ID: gildedwand · trait keys: greedy, pickup, swift, iron

### Glacial Shard — Unique · Wand · hand · ice
- Base stat (roll range): Crit Chance +8–12%
- Prefixes: Glacial, Projectile Speed
- Suffixes: Armor %, Move Speed
- Roll ranges (per drop): Glacial: 50–60f · Projectile Speed: 18–23% · Armor %: 18–23% · Move Speed: 18–23%
- Effect: effect key `chillshot` · spell CHILL SHOT (effect key: chillshot)
- What it does: CHILL SHOT (effect key: chillshot) (item effect (not a periodic signature spell)). On hit: shots slow the enemy (slow 120 frames). Affixes: Glacial, Projectile Speed, Armor %, Move Speed.
- Lore: "A splinter of Frostbite's heart. It melts a little every spring."
- ID: glacialshard · trait keys: frostB, quick, iron, fleet

### Glacier Wand — Unique · Wand · hand · ice
- Base stat (roll range): AoE Size +8–12%
- Prefixes: Glacial
- Suffixes: Armor %, Max HP, Move Speed
- Roll ranges (per drop): Glacial: 50–60f · Armor %: 18–23% · Max HP: +2–3 · Move Speed: 18–23%
- Effect: effect key `glacierbolt` · spell GLACIER BOLT · pattern single · cooldown 600f / 10s
- What it does: GLACIER BOLT (signature spell (periodic auto-cast)), single pattern, every 10s. Affixes: Glacial, Armor %, Max HP, Move Speed.
- Lore: "It froze the east door shut. The wardens thanked it. Then cursed it."
- ID: glacierwand · trait keys: frostB, iron, sturdy, fleet

### Honey Dipper — Unique · Wand · hand · physical
- Base stat (roll range): Magic Find +12–19%
- Prefixes: AoE Size
- Suffixes: Magic Find, Pickup Radius %, Armor %
- Roll ranges (per drop): Magic Find: 30–50 · Pickup Radius %: 40–60% · Armor %: 18–23% · AoE Size: 25–30%
- Effect: effect key `honeymines` · spell TECHIES MINES (honey mines)
- What it does: TECHIES MINES (honey mines) (item effect (not a periodic signature spell)). Periodic: lays honey mines that explode and slow enemies. Affixes: Magic Find, Pickup Radius %, Armor %, AoE Size.
- Lore: "Honeybear's dipper. Everything sticks to it, even luck."
- ID: honeydipper · trait keys: greedy, pickup, iron, heavy

### Honey Wand — Unique · Wand · hand · physical
- Base stat (roll range): AoE Size +8–12%
- Prefixes: Crit Damage
- Suffixes: Magic Find, Armor %, Pickup Radius %
- Roll ranges (per drop): Magic Find: 30–50 · Armor %: 18–23% · Pickup Radius %: 40–60% · Crit Damage: +30–45%
- Effect: effect key `honeyswarm` · spell HONEY SWARM · pattern summon x2 · cooldown 900f / 15s
- What it does: HONEY SWARM (signature spell (periodic auto-cast)), summon x2 pattern, every 15s. Affixes: Magic Find, Armor %, Pickup Radius %, Crit Damage.
- Lore: "Honeybear's court wizards. Their spells stuck. Literally."
- ID: honeywand · trait keys: greedy, iron, pickup, critdmg

### Ink Wand — Unique · Wand · hand · ice
- Base stat (roll range): AoE Size +8–12%
- Prefixes: Brittle, Elemental Damage %, Fire Rate
- Suffixes: Armor %
- Roll ranges (per drop): Brittle: 50–60f · Elemental Damage %: 18–25% · Fire Rate: 18–23% · Armor %: 18–23%
- Effect: effect key `inkshot` · spell INK SHOT · pattern single · cooldown 600f / 10s
- What it does: INK SHOT (signature spell (periodic auto-cast)), single pattern, every 10s. Affixes: Brittle, Elemental Damage %, Fire Rate, Armor %.
- Lore: "The Librarian's pen. It writes in ice. The ice never melts."
- ID: inkwand · trait keys: frostA, eledmg, swift, iron

### Lunar Wand — Unique · Wand · hand · physical
- Base stat (roll range): AoE Size +8–12%
- Prefixes: Crit Chance, Fire Rate, Crit Damage
- Suffixes: Move Speed
- Roll ranges (per drop): Crit Chance: 20–25% · Fire Rate: 18–23% · Move Speed: 18–23% · Crit Damage: +30–45%
- Effect: effect key `lunarbolt` · spell LUNAR BOLT · pattern single · cooldown 600f / 10s
- What it does: LUNAR BOLT (signature spell (periodic auto-cast)), single pattern, every 10s. Affixes: Crit Chance, Fire Rate, Move Speed, Crit Damage.
- Lore: "Moonhowl's pack-shamans howled through it. It still echoes."
- ID: lunarwand · trait keys: precise, swift, fleet, critdmg

### Null Wand — Unique · Wand · hand · void
- Base stat (roll range): AoE Size +8–12%
- Prefixes: Null, Elemental Damage %, Fire Rate, Projectile Speed
- Suffixes: none
- Roll ranges (per drop): Null: Presence · Elemental Damage %: 18–25% · Fire Rate: 18–23% · Projectile Speed: 18–23%
- Effect: effect key `nullspiral` · spell NULL SPIRAL · pattern spiral · cooldown 600f / 10s
- What it does: NULL SPIRAL (signature spell (periodic auto-cast)), spiral pattern, every 10s. Affixes: Null, Elemental Damage %, Fire Rate, Projectile Speed.
- Lore: "It unmakes what it points at. Warden Vex pointed it at her doubts."
- ID: nullwand · trait keys: voidt, eledmg, swift, quick

### Prism Core — Unique · Wand · hand · physical
- Base stat (roll range): AoE Size +8–12%
- Prefixes: Crit Chance, Fire Rate, Crit Damage
- Suffixes: Armor %
- Roll ranges (per drop): Crit Chance: 20–25% · Fire Rate: 18–23% · Crit Damage: +30–45% · Armor %: 18–23%
- Effect: effect key `iceprison` · spell ICE PRISON · pattern prison x8 · cooldown 600f / 10s
- What it does: ICE PRISON (signature spell (periodic auto-cast)), prison x8 pattern, every 10s. Affixes: Crit Chance, Fire Rate, Crit Damage, Armor %.
- Lore: "Light goes in. The Warden decides what comes out."
- ID: prismcore · trait keys: precise, swift, critdmg, iron

### Starlight Wand — Unique · Wand · hand · physical
- Base stat (roll range): Crit Chance +12–19%
- Prefixes: Fire Rate, Crit Damage, Enhanced Damage
- Suffixes: Magic Find
- Roll ranges (per drop): Fire Rate: 18–23% · Crit Damage: +30–45% · Enhanced Damage: 50–75% · Magic Find: 30–50
- Effect: effect key `frozenorb` · spell FROZEN ORB
- What it does: FROZEN ORB (item effect (not a periodic signature spell)). Periodic, every 900 frames (15s): an orb spirals toward the target, shooting star bolts as it travels. Affixes: Fire Rate, Crit Damage, Enhanced Damage, Magic Find.
- Lore: "Starweaver dropped a stitch of the night sky. This is the needle."
- ID: starwand · trait keys: swift, critdmg, edmg, greedy

### Sugar Wand — Unique · Wand · hand · fire
- Base stat (roll range): AoE Size +8–12%
- Prefixes: Ignite, AoE Size, Fire Rate
- Suffixes: Magic Find
- Roll ranges (per drop): Ignite: 50–60f · AoE Size: 25–30% · Fire Rate: 18–23% · Magic Find: 30–50
- What it does: No signature spell. Power is base stat and affixes. Affixes: Ignite, AoE Size, Fire Rate, Magic Find.
- Lore: "It grants wishes. The wishes have cavities."
- ID: sugarwand · trait keys: fireB, heavy, swift, greedy

### Thunder Wand — Unique · Wand · hand · lightning
- Base stat (roll range): AoE Size +8–12%
- Prefixes: Voltaic, Elemental Damage %, Fire Rate, Crit Damage
- Suffixes: none
- Roll ranges (per drop): Voltaic: Presence · Elemental Damage %: 18–25% · Fire Rate: 18–23% · Crit Damage: +30–45%
- Effect: effect key `thunderchain` · spell THUNDER CHAIN · pattern bounce x3 · cooldown 600f / 10s
- What it does: THUNDER CHAIN (signature spell (periodic auto-cast)), bounce x3 pattern, every 10s. Affixes: Voltaic, Elemental Damage %, Fire Rate, Crit Damage.
- Lore: "It called the thunder. The thunder came. It always comes."
- ID: thunderwand · trait keys: shock, eledmg, swift, critdmg

### Tidecaller — Unique · Wand · hand · physical
- Base stat (roll range): Crit Chance +8–12%
- Prefixes: Fire Rate, Crit Damage, Enhanced Damage
- Suffixes: Magic Find
- Roll ranges (per drop): Fire Rate: 18–23% · Crit Damage: +30–45% · Enhanced Damage: 50–75% · Magic Find: 30–50
- Effect: effect key `tsunami` · spell TSUNAMI · pattern roamer · cooldown 900f / 15s
- What it does: TSUNAMI (signature spell (periodic auto-cast)), roamer pattern, every 15s. Affixes: Fire Rate, Crit Damage, Enhanced Damage, Magic Find.
- Lore: "The tide comes when it calls. It never asks why."
- ID: tidecaller · trait keys: swift, critdmg, edmg, greedy

## Mythic items (23)

### Betrayer's Whisper — Mythic · Charm (neck) · neck · void
- Base stat (roll range): Max HP +2–4
- Prefixes: Null
- Suffixes: Life Steal %, Max HP, Armor %, Move Speed
- Roll ranges (per drop): Life Steal %: 25–30% · Max HP: +3–4 · Armor %: 23–28% · Null: Presence · Move Speed: 23–28%
- Effect: effect key `whisperbolt` · spell WHISPER BOLT · pattern single · cooldown 450f / 7.5s
- What it does: WHISPER BOLT (signature spell (periodic auto-cast)), single pattern, every 7.5s. Affixes: Life Steal %, Max HP, Armor %, Null, Move Speed.
- Lore: "Pop whispered. Pip laughed. You fell. The Hole carries sound down. Never up. Remember that."
- ID: betrayerswhisper · trait keys: vamp, sturdy, iron, voidt, fleet

### Ember of Treachery — Mythic · Charm (neck) · neck · fire
- Base stat (roll range): Max HP +2–4
- Prefixes: Ember, AoE Size
- Suffixes: Max HP, Magic Find, Armor %
- Roll ranges (per drop): Ember: 60–70f · Max HP: +3–4 · Magic Find: 40–60 · Armor %: 23–28% · AoE Size: 30–35%
- Effect: effect key `embershot` · spell EMBER SHOT · pattern single · cooldown 600f / 10s
- What it does: EMBER SHOT (signature spell (periodic auto-cast)), single pattern, every 10s. Affixes: Ember, Max HP, Magic Find, Armor %, AoE Size.
- Lore: "An ember from Pip's first lie. It never cooled. Grudges don't need oxygen."
- ID: embertreachery · trait keys: fireA, sturdy, greedy, iron, heavy

### Heart of the Mountain — Mythic · Charm (neck) · neck · physical
- Base stat (roll range): Max HP +3–5
- Prefixes: AoE Size
- Suffixes: Max HP, Move Speed, Armor %, Magic Find
- Roll ranges (per drop): Max HP: +3–4 · Move Speed: 23–28% · Armor %: 23–28% · Magic Find: 40–60 · AoE Size: 30–35%
- Effect: effect key `thorns` · spell THORNS
- What it does: THORNS (item effect (not a periodic signature spell)). When you are hit: the attacker takes 1 damage. Affixes: Max HP, Move Speed, Armor %, Magic Find, AoE Size.
- Lore: "Gargantua's heart. Or a piece of it. He never noticed. It beats slower every year. So does the mountain."
- ID: heartmountain · trait keys: sturdy, fleet, iron, greedy, heavy

### Doombringer — Mythic · Crossbow · hand · physical
- Base stat (roll range): Fire Rate +12–19%
- Prefixes: Fire Rate, Crit Chance, AoE Size
- Suffixes: Armor %, Life Steal %
- Roll ranges (per drop): Armor %: 23–28% · Fire Rate: 23–28% · Crit Chance: 25–30% · AoE Size: 30–35% · Life Steal %: 25–30%
- Effect: effect key `doom` · spell DOOM
- What it does: DOOM (item effect (not a periodic signature spell)). On kill (non-boss): nearby enemies (80px) take 1 damage. Affixes: Armor %, Fire Rate, Crit Chance, AoE Size, Life Steal %.
- Lore: "The bell of the Hollow's chapel. It rang once. Everyone who heard it is gone. You're holding the clapper."
- ID: doombringer · trait keys: iron, swift, precise, heavy, vamp

### Godslayer Bow — Mythic · Crossbow · hand · physical
- Base stat (roll range): Fire Rate +12–19%
- Prefixes: Crit Chance, Projectile Speed, Fire Rate, Pierce, Flat Damage
- Suffixes: none
- Roll ranges (per drop): Crit Chance: 25–30% · Projectile Speed: 23–28% · Fire Rate: 23–28% · Pierce: +1 (fixed) · Flat Damage: +5–7
- Effect: effect key `godslayer` · spell GODSLAYER · pattern piercing · cooldown 900f / 15s
- What it does: GODSLAYER (signature spell (periodic auto-cast)), piercing pattern, every 15s. Affixes: Crit Chance, Projectile Speed, Fire Rate, Pierce, Flat Damage.
- Lore: "No god was ever slain with it. The name was the weapon. Dacerd: 'Call it anything. Fear does the aiming.'"
- ID: godslayerbow · trait keys: precise, quick, swift, pierce, flatdmg

### Heartseeker — Mythic · Dagger · hand · physical
- Base stat (roll range): Fire Rate +12–19%
- Prefixes: Crit Chance, Fire Rate, Projectile Speed, Pierce
- Suffixes: Move Speed
- Roll ranges (per drop): Crit Chance: 25–30% · Move Speed: 23–28% · Fire Rate: 23–28% · Projectile Speed: 23–28% · Pierce: +1 (fixed)
- Effect: effect key `heartseeker` · spell HEARTSEEKER · pattern homing · cooldown 600f / 10s
- What it does: HEARTSEEKER (signature spell (periodic auto-cast)), homing pattern, every 10s. Affixes: Crit Chance, Move Speed, Fire Rate, Projectile Speed, Pierce.
- Lore: "Warden Pell's dagger. She never missed the heart. The heart always knows. That's the problem."
- ID: heartseeker · trait keys: precise, fleet, swift, quick, pierce

### Void Grasp — Mythic · Dagger · hand · void
- Base stat (roll range): Fire Rate +12–19%
- Prefixes: Fire Rate, Null, Projectile Speed, Pierce
- Suffixes: Life Steal %
- Roll ranges (per drop): Life Steal %: 25–30% · Fire Rate: 23–28% · Null: Presence · Projectile Speed: 23–28% · Pierce: +1 (fixed)
- Effect: effect key `voidgrasp` · spell VOID GRASP · pattern single · cooldown 600f / 10s
- What it does: VOID GRASP (signature spell (periodic auto-cast)), single pattern, every 10s. Affixes: Life Steal %, Fire Rate, Null, Projectile Speed, Pierce.
- Lore: "Pop's grasp. It pulls you into the void. She held Sev's hand once. Just to see if he'd flinch."
- ID: voidgrasp · trait keys: vamp, swift, voidt, quick, pierce

### Voidtouched Dagger — Mythic · Dagger · hand · void
- Base stat (roll range): Fire Rate +12–19%; Pierce +1–2
- Prefixes: Fire Rate, Projectile Speed, Pierce, Null
- Suffixes: Life Steal %
- Roll ranges (per drop): Fire Rate: 23–28% · Projectile Speed: 23–28% · Life Steal %: 25–30% · Pierce: +1 (fixed) · Null: Presence
- Effect: effect key `linetrap` · spell DAGGER LINE-TRAP
- What it does: DAGGER LINE-TRAP (item effect (not a periodic signature spell)). Every 120 frames (2s), your next shot leaves a line (320px, lasts 180 frames / 3s) that deals 4 dmg once per enemy. Affixes: Fire Rate, Projectile Speed, Life Steal %, Pierce, Null.
- Lore: "Pop's dagger. She never raised her voice. She didn't need to. It cuts the line between what you saw and what happened."
- ID: voiddagger · trait keys: swift, quick, vamp, pierce, voidt

### Skybreaker — Mythic · Javelin · hand · lightning
- Base stat (roll range): Bullet Speed +12–19%; Fire Rate +8–12%
- Prefixes: Fire Rate, Projectile Speed, Voltaic, Pierce
- Suffixes: Cooldown Reduction %
- Roll ranges (per drop): Fire Rate: 23–28% · Projectile Speed: 23–28% · Voltaic: Presence · Cooldown Reduction %: 20–25% · Pierce: +1 (fixed)
- Effect: effect key `skystorm` · spell SKY STORM
- What it does: SKY STORM (item effect (not a periodic signature spell)). Periodic: sky-storm lightning strikes (3 dmg, lightning) on enemies while equipped. Affixes: Fire Rate, Projectile Speed, Voltaic, Cooldown Reduction %, Pierce.
- Lore: "The stormpeak's own bolt, caught by Warden Okafor. She held it three seconds. Her hair never lay flat again."
- ID: thunderbolt · trait keys: swift, quick, shock, cdr, pierce

### Worldbreaker Javelin — Mythic · Javelin · hand · physical
- Base stat (roll range): Bullet Speed +12–19%; Fire Rate +8–12%
- Prefixes: Flat Damage, Projectile Speed, Fire Rate, Pierce, Crit Chance
- Suffixes: none
- Roll ranges (per drop): Flat Damage: +5–7 · Projectile Speed: 23–28% · Fire Rate: 23–28% · Pierce: +1 (fixed) · Crit Chance: 25–30%
- Effect: effect key `worldbreakerroll` · spell WORLDBREAKER ROLL · pattern roamer · cooldown 600f / 10s
- What it does: WORLDBREAKER ROLL (signature spell (periodic auto-cast)), roamer pattern, every 10s. Affixes: Flat Damage, Projectile Speed, Fire Rate, Pierce, Crit Chance.
- Lore: "Thrown at the sky by the ninth warden, in anger. It came back down. Everything does."
- ID: worldbreakerjavelin · trait keys: flatdmg, quick, swift, pierce, precise

### Aegis of Dawn — Mythic · Shield · hand · physical
- Base stat (roll range): Armor +12–19%; Max HP +1–3
- Prefixes: none
- Suffixes: Armor %, Max HP, Move Speed, Magic Find, Flat Damage Reduction
- Roll ranges (per drop): Armor %: 23–28% · Max HP: +3–4 · Move Speed: 23–28% · Magic Find: 40–60 · Flat Damage Reduction: 3–4
- Effect: effect key `dawnshield` · spell DAWN SHIELD — NEGATE ONE DEATH
- What it does: DAWN SHIELD — NEGATE ONE DEATH (item effect (not a periodic signature spell)). Once per wave: if you would die, you survive at 1 HP instead (redesigned §29.255; non-lethal hits do not use it up). Affixes: Armor %, Max HP, Move Speed, Magic Find, Flat Damage Reduction.
- Lore: "The first warden's shield. It saw the first sunrise over the Hole. There hasn't been one since."
- ID: aegisdawn · trait keys: iron, sturdy, fleet, greedy, flatred

### Portcullis — Mythic · Shield · hand · physical
- Base stat (roll range): Max HP +1–3
- Prefixes: AoE Size
- Suffixes: Armor %, Max HP, Move Speed
- Roll ranges (per drop): Armor %: 23–28% · Max HP: +3–4 · AoE Size: 30–35% · Move Speed: 23–28%
- Effect: effect key `portcullisdrop` · spell PORTCULLIS DROP · pattern single · cooldown 600f / 10s
- What it does: PORTCULLIS DROP (signature spell (periodic auto-cast)), single pattern, every 10s. Affixes: Armor %, Max HP, AoE Size, Move Speed.
- Lore: "A piece of the gate itself. The last warden tore it free. 'If the gate must fall,' he said, 'let it fall swinging.'"
- ID: portcullis · trait keys: iron, sturdy, heavy, fleet

### Void Ward — Mythic · Shield · hand · physical
- Base stat (roll range): Max HP +1–3
- Prefixes: AoE Size
- Suffixes: Armor %, Max HP, Move Speed
- Roll ranges (per drop): Armor %: 23–28% · Max HP: +3–4 · AoE Size: 30–35% · Move Speed: 23–28%
- Effect: effect key `voidstorm` · spell VOID STORM · pattern rain x7 · cooldown 900f / 15s
- What it does: VOID STORM (signature spell (periodic auto-cast)), rain x7 pattern, every 15s. Affixes: Armor %, Max HP, AoE Size, Move Speed.
- Lore: "The ward that held the Hollow for a hundred years. It held. Then came a farm boy."
- ID: voidward · trait keys: iron, sturdy, heavy, fleet

### Worldbreaker Lance — Mythic · Spear · hand · physical
- Base stat (roll range): Pierce +1–2; Bullet Speed +8–12%
- Prefixes: Flat Damage, Pierce, Projectile Speed, AoE Size, Crit Chance
- Suffixes: none
- Roll ranges (per drop): Flat Damage: +5–7 · Pierce: +1 (fixed) · Projectile Speed: 23–28% · AoE Size: 30–35% · Crit Chance: 25–30%
- Effect: effect key `worldbreakerlance` · spell WORLDBREAKER LANCE · pattern piercing · cooldown 600f / 10s
- What it does: WORLDBREAKER LANCE (signature spell (periodic auto-cast)), piercing pattern, every 10s. Affixes: Flat Damage, Pierce, Projectile Speed, AoE Size, Crit Chance.
- Lore: "The Homeland's vanguard carried it through the first gate. It broke a world once. The Hole is next."
- ID: worldbreakerlance · trait keys: flatdmg, pierce, quick, heavy, precise

### Worldpiercer — Mythic · Spear · hand · physical
- Base stat (roll range): Pierce +1–2
- Prefixes: Fire Rate, Pierce, AoE Size, Enhanced Damage
- Suffixes: Move Speed
- Roll ranges (per drop): Move Speed: 23–28% · Fire Rate: 23–28% · Pierce: +1 (fixed) · AoE Size: 30–35% · Enhanced Damage: 75–105%
- Effect: effect key `worldpierce` · spell WORLDPIERCE (effect key: worldpierce)
- What it does: WORLDPIERCE (effect key: worldpierce) (item effect (not a periodic signature spell)). Passive: this weapon’s shots pierce everything (effectively infinite pierce). Affixes: Move Speed, Fire Rate, Pierce, AoE Size, Enhanced Damage.
- Lore: "No dragons in the Hole. That's what the last one said. Its tooth is in the lance. Its story isn't."
- ID: dragonlance · trait keys: fleet, swift, pierce, heavy, edmg

### World Staff — Mythic · Staff · hand · physical
- Base stat (roll range): AoE Size +12–19%
- Prefixes: AoE Size, Crit Damage, Fire Rate, Projectile Speed, Enhanced Damage
- Suffixes: none
- Roll ranges (per drop): AoE Size: 30–35% · Crit Damage: +45–60% · Fire Rate: 23–28% · Projectile Speed: 23–28% · Enhanced Damage: 75–105%
- Effect: effect key `knockback` · spell KNOCKBACK
- What it does: KNOCKBACK (item effect (not a periodic signature spell)). On hit: knocks the enemy back (30px, World Staff). Affixes: AoE Size, Crit Damage, Fire Rate, Projectile Speed, Enhanced Damage.
- Lore: "Dacerd's walking staff, before the cane. Before everything. He leaned on it for forty years. It remembers his weight."
- ID: worldstaff · trait keys: heavy, critdmg, swift, quick, edmg

### Worldbreaker Staff — Mythic · Staff · hand · physical
- Base stat (roll range): AoE Size +12–19%
- Prefixes: Flat Damage, AoE Size, Projectile Speed, Fire Rate, Crit Chance
- Suffixes: none
- Roll ranges (per drop): Flat Damage: +5–7 · AoE Size: 30–35% · Projectile Speed: 23–28% · Fire Rate: 23–28% · Crit Chance: 25–30%
- Effect: effect key `worldbreakernova` · spell WORLDBREAKER NOVA · pattern ring · cooldown 900f / 15s
- What it does: WORLDBREAKER NOVA (signature spell (periodic auto-cast)), ring pattern, every 15s. Affixes: Flat Damage, AoE Size, Projectile Speed, Fire Rate, Crit Chance.
- Lore: "The Homeland's first surveyor mapped the Hole with it, going down. She never mapped the way back up."
- ID: worldbreakerstaff · trait keys: flatdmg, heavy, quick, swift, precise

### Ham Hammer — Mythic · Sword · hand · physical
- Base stat (roll range): Bullet Speed +8–12%
- Prefixes: AoE Size, Flat Damage, Pierce
- Suffixes: Armor %
- Roll ranges (per drop): AoE Size: 30–35% · Armor %: 23–28% · Flat Damage: +5–7 · Pierce: +1 (fixed)
- Effect: effect key `hamsmash` · spell HAM SMASH · pattern single · cooldown 600f / 10s
- What it does: HAM SMASH (signature spell (periodic auto-cast)), single pattern, every 10s. Affixes: AoE Size, Armor %, Flat Damage, Pierce.
- Lore: "The Pork King's scepter of office. It is a ham. He knighted a hundred pigs with it. They all oinked."
- ID: hamhammer · trait keys: heavy, iron, flatdmg, pierce

### Pip's Grin — Mythic · Sword · hand · fire
- Base stat (roll range): Bullet Speed +12–19%
- Prefixes: Ignite, Fire Rate, AoE Size, Projectile Speed, Crit Chance
- Suffixes: none
- Roll ranges (per drop): Ignite: 60–70f · Fire Rate: 23–28% · AoE Size: 30–35% · Projectile Speed: 23–28% · Crit Chance: 25–30%
- What it does: No signature spell. Power is base stat and affixes. Affixes: Ignite, Fire Rate, AoE Size, Projectile Speed, Crit Chance.
- Lore: "He was smiling when he lied. He's smiling now. Count the teeth. Then count your friends."
- ID: pipsgrin · trait keys: fireB, swift, heavy, quick, precise

### Worldsplitter — Mythic · Sword · hand · physical
- Base stat (roll range): Bullet Speed +12–19%
- Prefixes: Fire Rate, AoE Size, Crit Damage, Pierce
- Suffixes: Armor %
- Roll ranges (per drop): Armor %: 23–28% · Fire Rate: 23–28% · AoE Size: 30–35% · Crit Damage: +45–60% · Pierce: +1 (fixed)
- Effect: effect key `shockwave` · spell SHOCKWAVE
- What it does: SHOCKWAVE (item effect (not a periodic signature spell)). On kill (non-boss): the kill explodes in a small shockwave (40px, 1 dmg, element of the firing weapon). Affixes: Armor %, Fire Rate, AoE Size, Crit Damage, Pierce.
- Lore: "The Banana Queen split the sky with it once, showing off. The sky never forgave her. Neither did the ground."
- ID: worldsplitter · trait keys: iron, swift, heavy, critdmg, pierce

### Betrayer's Flame — Mythic · Wand · hand · fire
- Base stat (roll range): AoE Size +12–19%
- Prefixes: Ember, AoE Size, Crit Chance, Fire Rate, Projectile Speed
- Suffixes: none
- Roll ranges (per drop): Ember: 60–70f · AoE Size: 30–35% · Crit Chance: 25–30% · Fire Rate: 23–28% · Projectile Speed: 23–28%
- Effect: effect key `betrayerflame` · spell BETRAYER'S FLAME · pattern homing · cooldown 600f / 10s
- What it does: BETRAYER'S FLAME (signature spell (periodic auto-cast)), homing pattern, every 10s. Affixes: Ember, AoE Size, Crit Chance, Fire Rate, Projectile Speed.
- Lore: "Pip lit the fire. Pop blamed you. The fire's still burning. So is the lie."
- ID: betrayersflame · trait keys: fireA, heavy, precise, swift, quick

### Starfall Wand — Mythic · Wand · hand · physical
- Base stat (roll range): AoE Size +12–19%; Crit Chance +8–12%
- Prefixes: Crit Chance, Fire Rate, Crit Damage, Enhanced Damage
- Suffixes: Move Speed
- Roll ranges (per drop): Crit Chance: 25–30% · Move Speed: 23–28% · Fire Rate: 23–28% · Crit Damage: +45–60% · Enhanced Damage: 75–105%
- Effect: effect key `starrain` · spell STAR RAIN · pattern rain x3 · cooldown 900f / 15s
- What it does: STAR RAIN (signature spell (periodic auto-cast)), rain x3 pattern, every 15s. Affixes: Crit Chance, Move Speed, Fire Rate, Crit Damage, Enhanced Damage.
- Lore: "Starweaver wove it from a dying star's last light. It falls every night. It never lands."
- ID: starfallwand · trait keys: precise, fleet, swift, critdmg, edmg

### Stormcaller Wand — Mythic · Wand · hand · lightning
- Base stat (roll range): AoE Size +12–19%; Crit Chance +8–12%
- Prefixes: AoE Size, Voltaic, Fire Rate, Projectile Speed, Crit Damage
- Suffixes: none
- Roll ranges (per drop): AoE Size: 30–35% · Voltaic: Presence · Fire Rate: 23–28% · Projectile Speed: 23–28% · Crit Damage: +45–60%
- Effect: effect key `stormcall` · spell STORMCALL
- What it does: STORMCALL (item effect (not a periodic signature spell)). Periodic: storm/lightning strikes on nearby enemies while equipped. Affixes: AoE Size, Voltaic, Fire Rate, Projectile Speed, Crit Damage.
- Lore: "The Conductor's spare baton. He only ever needed one. It pointed at a storm once. The storm apologized."
- ID: stormwand · trait keys: heavy, shock, swift, quick, critdmg

## Set items (39)

### Aegis Pendant — Set · Charm (neck) · neck · physical
- Set: aegis
- Base stat (roll range): Max HP +1–3
- Prefixes: none
- Suffixes: Armor %, Max HP, Magic Find, Move Speed, Dash Cooldown %
- Roll ranges (per drop): Armor %: 23–28% · Max HP: +3–4 · Magic Find: 40–60 · Move Speed: 23–28% · Dash Cooldown %: 22–28%
- Effect: effect key `aegisbolt` · spell AEGIS BOLT · pattern single · cooldown 600f / 10s
- What it does: AEGIS BOLT (signature spell (periodic auto-cast)), single pattern, every 10s. Affixes: Armor %, Max HP, Magic Find, Move Speed, Dash Cooldown %.
- Lore: "The wardens wore them for luck. Luck ran out first."
- ID: aegispendant · trait keys: iron, sturdy, greedy, fleet, dashcdr

### Crown Jewel — Set · Charm (neck) · neck · physical
- Set: crown
- Base stat (roll range): Max HP +2–4
- Prefixes: none
- Suffixes: Max HP, Magic Find, Pickup Radius %, Armor %, Dash Cooldown %
- Roll ranges (per drop): Max HP: +3–4 · Magic Find: 40–60 · Pickup Radius %: 60–85% · Armor %: 23–28% · Dash Cooldown %: 22–28%
- Effect: effect key `jewelshot` · spell JEWEL SHOT · pattern single · cooldown 600f / 10s
- What it does: JEWEL SHOT (signature spell (periodic auto-cast)), single pattern, every 10s. Affixes: Max HP, Magic Find, Pickup Radius %, Armor %, Dash Cooldown %.
- Lore: "From the Banana Queen's crown. She never noticed it missing."
- ID: crownjewel · trait keys: sturdy, greedy, pickup, iron, dashcdr

### Deadeye Pendant — Set · Charm (neck) · neck · physical
- Set: deadeye
- Base stat (roll range): Max HP +1–3
- Prefixes: none
- Suffixes: Max HP, Dash Cooldown %, Magic Find, Armor %, Move Speed
- Roll ranges (per drop): Max HP: +3–4 · Dash Cooldown %: 22–28% · Magic Find: 40–60 · Armor %: 23–28% · Move Speed: 23–28%
- Effect: effect key `deadeyemark` · spell DEADEYE MARK · pattern homing · cooldown 600f / 10s
- What it does: DEADEYE MARK (signature spell (periodic auto-cast)), homing pattern, every 10s. Affixes: Max HP, Dash Cooldown %, Magic Find, Armor %, Move Speed.
- Lore: "Warden Imogen's lens. She saw the Rot coming."
- ID: deadeyependant · trait keys: sturdy, dashcdr, greedy, iron, fleet

### Dragon Pendant — Set · Charm (neck) · neck · physical
- Set: dragonlance
- Base stat (roll range): Max HP +1–3
- Prefixes: none
- Suffixes: Max HP, Armor %, Magic Find, Move Speed, Pickup Radius %
- Roll ranges (per drop): Max HP: +3–4 · Armor %: 23–28% · Magic Find: 40–60 · Move Speed: 23–28% · Pickup Radius %: 60–85%
- Effect: effect key `dragonbreath` · spell DRAGON BREATH · pattern fan x3 · cooldown 600f / 10s
- What it does: DRAGON BREATH (signature spell (periodic auto-cast)), fan x3 pattern, every 10s. Affixes: Max HP, Armor %, Magic Find, Move Speed, Pickup Radius %.
- Lore: "A trophy tooth. The dragon disagrees about the word trophy."
- ID: dragonpendant · trait keys: sturdy, iron, greedy, fleet, pickup

### Ember Pendant — Set · Charm (neck) · neck · physical
- Set: sunfire
- Base stat (roll range): Max HP +1–3
- Prefixes: Ember
- Suffixes: Max HP, Magic Find, Armor %, Dash Cooldown %
- Roll ranges (per drop): Ember: 60–70f · Max HP: +3–4 · Magic Find: 40–60 · Armor %: 23–28% · Dash Cooldown %: 22–28%
- Effect: effect key `emberpendant` · spell EMBER SHOT · pattern single · cooldown 600f / 10s
- What it does: EMBER SHOT (signature spell (periodic auto-cast)), single pattern, every 10s. Affixes: Ember, Max HP, Magic Find, Armor %, Dash Cooldown %.
- Lore: "The last ember of the first fire she ever lit."
- ID: emberpendant · trait keys: fireA, sturdy, greedy, iron, dashcdr

### Moonstone Collar — Set · Charm (neck) · neck · physical
- Set: moonfang
- Base stat (roll range): Max HP +1–3
- Prefixes: Projectile Speed
- Suffixes: Max HP, Armor %, Magic Find, Move Speed
- Roll ranges (per drop): Max HP: +3–4 · Armor %: 23–28% · Magic Find: 40–60 · Projectile Speed: 23–28% · Move Speed: 23–28%
- Effect: effect key `wolfpack` · spell WOLFPACK · pattern wolves x3 · cooldown 900f / 15s
- What it does: WOLFPACK (signature spell (periodic auto-cast)), wolves x3 pattern, every 15s. Affixes: Max HP, Armor %, Magic Find, Projectile Speed, Move Speed.
- Lore: "The first tame wolf's collar. It chose the wardens."
- ID: mooncollar · trait keys: sturdy, iron, greedy, quick, fleet

### Star Pendant — Set · Charm (neck) · neck · physical
- Set: starweaver
- Base stat (roll range): Max HP +1–3
- Prefixes: none
- Suffixes: Max HP, Dash Cooldown %, Magic Find, Armor %, Pickup Radius %
- Roll ranges (per drop): Max HP: +3–4 · Dash Cooldown %: 22–28% · Magic Find: 40–60 · Armor %: 23–28% · Pickup Radius %: 60–85%
- Effect: effect key `starfall` · spell STARFALL · pattern ring · cooldown 900f / 15s
- What it does: STARFALL (signature spell (periodic auto-cast)), ring pattern, every 15s. Affixes: Max HP, Dash Cooldown %, Magic Find, Armor %, Pickup Radius %.
- Lore: "A star, worn close. She gave it to the ninth warden."
- ID: starpendant · trait keys: sturdy, dashcdr, greedy, iron, pickup

### Storm Pendant — Set · Charm (neck) · neck · physical
- Set: stormcaller
- Base stat (roll range): Max HP +1–3
- Prefixes: AoE Size
- Suffixes: Max HP, Magic Find, Armor %, Dash Cooldown %
- Roll ranges (per drop): Max HP: +3–4 · AoE Size: 30–35% · Magic Find: 40–60 · Armor %: 23–28% · Dash Cooldown %: 22–28%
- Effect: effect key `stormcall2` · spell STORM CALL · pattern homing · cooldown 600f / 10s
- What it does: STORM CALL (signature spell (periodic auto-cast)), homing pattern, every 10s. Affixes: Max HP, AoE Size, Magic Find, Armor %, Dash Cooldown %.
- Lore: "Thunder, bottled by Warden Maren. She liked the noise."
- ID: stormpendant · trait keys: sturdy, heavy, greedy, iron, dashcdr

### Swarmheart — Set · Charm (neck) · neck · physical
- Set: venom
- Base stat (roll range): Max HP +1–3
- Prefixes: Toxic
- Suffixes: Life Steal %, Max HP, Move Speed, Armor %
- Roll ranges (per drop): Life Steal %: 25–30% · Max HP: +3–4 · Toxic: Presence · Move Speed: 23–28% · Armor %: 23–28%
- Effect: effect key `swarmshot` · spell SWARM SHOT · pattern fan x5 · cooldown 600f / 10s
- What it does: SWARM SHOT (signature spell (periodic auto-cast)), fan x5 pattern, every 10s. Affixes: Life Steal %, Max HP, Toxic, Move Speed, Armor %.
- Lore: "The hive's heart. It beats for the queen alone."
- ID: swarmheart · trait keys: vamp, sturdy, venom, fleet, iron

### Tempest Heart — Set · Charm (neck) · neck · physical
- Set: tempest
- Base stat (roll range): Max HP +1–3
- Prefixes: Fire Rate, Voltaic
- Suffixes: Max HP, Magic Find, Armor %
- Roll ranges (per drop): Fire Rate: 23–28% · Max HP: +3–4 · Magic Find: 40–60 · Armor %: 23–28% · Voltaic: Presence
- Effect: effect key `heartshock` · spell HEART SHOCK · pattern fan x3 · cooldown 600f / 10s
- What it does: HEART SHOCK (signature spell (periodic auto-cast)), fan x3 pattern, every 10s. Affixes: Fire Rate, Max HP, Magic Find, Armor %, Voltaic.
- Lore: "The tempo of the Hole itself. It never changes."
- ID: tempestheart · trait keys: swift, sturdy, greedy, iron, shock

### Thunder Pendant — Set · Charm (neck) · neck · physical
- Set: thunderbolt
- Base stat (roll range): Max HP +1–3
- Prefixes: Fire Rate
- Suffixes: Max HP, Magic Find, Armor %, Dash Cooldown %
- Roll ranges (per drop): Max HP: +3–4 · Fire Rate: 23–28% · Magic Find: 40–60 · Armor %: 23–28% · Dash Cooldown %: 22–28%
- Effect: effect key `thundercall` · spell THUNDER CALL · pattern homing · cooldown 600f / 10s
- What it does: THUNDER CALL (signature spell (periodic auto-cast)), homing pattern, every 10s. Affixes: Max HP, Fire Rate, Magic Find, Armor %, Dash Cooldown %.
- Lore: "A spark from the first lightning to hit the Hole."
- ID: thunderpendant · trait keys: sturdy, swift, greedy, iron, dashcdr

### Voidheart — Set · Charm (neck) · neck · physical
- Set: void
- Base stat (roll range): Max HP +1–3
- Prefixes: Null
- Suffixes: Life Steal %, Max HP, Armor %, Magic Find
- Roll ranges (per drop): Life Steal %: 25–30% · Max HP: +3–4 · Armor %: 23–28% · Magic Find: 40–60 · Null: Presence
- Effect: effect key `voidpulse` · spell VOID PULSE · pattern ring · cooldown 600f / 10s
- What it does: VOID PULSE (signature spell (periodic auto-cast)), ring pattern, every 10s. Affixes: Life Steal %, Max HP, Armor %, Magic Find, Null.
- Lore: "The Jester's heart. It beats once per void. Nobody laughs."
- ID: voidheart · trait keys: vamp, sturdy, iron, greedy, voidt

### Winter's Heart — Set · Charm (neck) · neck · ice
- Set: frostbound
- Base stat (roll range): Max HP +1–3
- Prefixes: Brittle
- Suffixes: Max HP, Move Speed, Magic Find, Armor %
- Roll ranges (per drop): Brittle: 60–70f · Max HP: +3–4 · Move Speed: 23–28% · Magic Find: 40–60 · Armor %: 23–28%
- Effect: effect key `winterbolt` · spell WINTER BOLT · pattern single · cooldown 600f / 10s
- What it does: WINTER BOLT (signature spell (periodic auto-cast)), single pattern, every 10s. Affixes: Brittle, Max HP, Move Speed, Magic Find, Armor %.
- Lore: "The blizzard that buried the east door. Still beating."
- ID: wintersheart · trait keys: frostA, sturdy, fleet, greedy, iron

### Deadeye — Set · Crossbow · hand · physical
- Set: deadeye
- Base stat (roll range): Fire Rate +8–12%
- Prefixes: Projectile Speed, Fire Rate, Crit Damage, AoE Size, Pierce
- Suffixes: none
- Roll ranges (per drop): Projectile Speed: 23–28% · Fire Rate: 23–28% · Crit Damage: +45–60% · AoE Size: 30–35% · Pierce: +1 (fixed)
- Effect: effect key `deadeye2` · spell DEADEYE SHOT · pattern piercing · cooldown 600f / 10s
- What it does: DEADEYE SHOT (signature spell (periodic auto-cast)), piercing pattern, every 10s. Affixes: Projectile Speed, Fire Rate, Crit Damage, AoE Size, Pierce.
- Lore: "The eye that never blinks. It watched the gate for a century."
- ID: deadeye2 · trait keys: quick, swift, critdmg, heavy, pierce

### Fang of the Moon — Set · Dagger · hand · physical
- Set: moonfang
- Base stat (roll range): Fire Rate +8–12%
- Prefixes: Fire Rate, Crit Chance, Pierce
- Suffixes: Move Speed, Life Steal %
- Roll ranges (per drop): Fire Rate: 23–28% · Move Speed: 23–28% · Life Steal %: 25–30% · Crit Chance: 25–30% · Pierce: +1 (fixed)
- Effect: effect key `moonfang` · spell MOON FANG · pattern piercing · cooldown 600f / 10s
- What it does: MOON FANG (signature spell (periodic auto-cast)), piercing pattern, every 10s. Affixes: Fire Rate, Move Speed, Life Steal %, Crit Chance, Pierce.
- Lore: "Moonhowl's fang. The pack follows the white one."
- ID: fangmoon · trait keys: swift, fleet, vamp, precise, pierce

### Venomfang — Set · Dagger · hand · physical
- Set: venom
- Base stat (roll range): Fire Rate +8–12%
- Prefixes: Projectile Speed, Crit Chance, Toxic, Pierce
- Suffixes: Life Steal %
- Roll ranges (per drop): Projectile Speed: 23–28% · Crit Chance: 25–30% · Life Steal %: 25–30% · Toxic: Presence · Pierce: +1 (fixed)
- Effect: effect key `venomsting` · spell VENOM STING · pattern homing · cooldown 600f / 10s
- What it does: VENOM STING (signature spell (periodic auto-cast)), homing pattern, every 10s. Affixes: Projectile Speed, Crit Chance, Life Steal %, Toxic, Pierce.
- Lore: "Queen Vespa's spare fang. She has more. She always has more."
- ID: venomfang · trait keys: quick, precise, vamp, venom, pierce

### Thunderbolt — Set · Javelin · hand · physical
- Set: thunderbolt
- Base stat (roll range): Bullet Speed +8–12%
- Prefixes: Fire Rate, Crit Damage, Projectile Speed, Pierce
- Suffixes: Move Speed
- Roll ranges (per drop): Fire Rate: 23–28% · Move Speed: 23–28% · Crit Damage: +45–60% · Projectile Speed: 23–28% · Pierce: +1 (fixed)
- Effect: effect key `thunderbolt2` · spell THUNDERBOLT · pattern single · cooldown 600f / 10s
- What it does: THUNDERBOLT (signature spell (periodic auto-cast)), single pattern, every 10s. Affixes: Fire Rate, Move Speed, Crit Damage, Projectile Speed, Pierce.
- Lore: "Faster than the storm it summons."
- ID: thunderbolt2 · trait keys: swift, fleet, critdmg, quick, pierce

### Aegis Shield — Set · Shield · hand · physical
- Set: aegis
- Base stat (roll range): Armor +12–19%
- Prefixes: none
- Suffixes: Armor %, Max HP, Move Speed, Magic Find, Flat Damage Reduction
- Roll ranges (per drop): Armor %: 23–28% · Max HP: +3–4 · Move Speed: 23–28% · Magic Find: 40–60 · Flat Damage Reduction: 3–4
- Effect: effect key `aegisshot` · spell AEGIS SHOT · pattern single · cooldown 600f / 10s
- What it does: AEGIS SHOT (signature spell (periodic auto-cast)), single pattern, every 10s. Affixes: Armor %, Max HP, Move Speed, Magic Find, Flat Damage Reduction.
- Lore: "The shield that never broke. Its bearer did."
- ID: aegisshield · trait keys: iron, sturdy, fleet, greedy, flatred

### Ashen Aegis — Set · Shield · hand · physical
- Set: sunfire
- Base stat (roll range): Armor +8–12%
- Prefixes: Ember
- Suffixes: Armor %, Max HP, Move Speed, Magic Find
- Roll ranges (per drop): Ember: 60–70f · Armor %: 23–28% · Max HP: +3–4 · Move Speed: 23–28% · Magic Find: 40–60
- Effect: effect key `ashblast` · spell ASH BLAST · pattern single · cooldown 600f / 10s
- What it does: ASH BLAST (signature spell (periodic auto-cast)), single pattern, every 10s. Affixes: Ember, Armor %, Max HP, Move Speed, Magic Find.
- Lore: "Ash that refused to fall. Like her."
- ID: ashenaegis · trait keys: fireA, iron, sturdy, fleet, greedy

### Crown Shield — Set · Shield · hand · physical
- Set: crown
- Base stat (roll range): Armor +8–12%
- Prefixes: none
- Suffixes: Max HP, Magic Find, Pickup Radius %, Armor %, Move Speed
- Roll ranges (per drop): Max HP: +3–4 · Magic Find: 40–60 · Pickup Radius %: 60–85% · Armor %: 23–28% · Move Speed: 23–28%
- Effect: effect key `crownshot` · spell CROWN SHOT · pattern single · cooldown 600f / 10s
- What it does: CROWN SHOT (signature spell (periodic auto-cast)), single pattern, every 10s. Affixes: Max HP, Magic Find, Pickup Radius %, Armor %, Move Speed.
- Lore: "The royal guard's shield. It guarded nothing but dessert."
- ID: crownshield · trait keys: sturdy, greedy, pickup, iron, fleet

### Deadeye Shield — Set · Shield · hand · physical
- Set: deadeye
- Base stat (roll range): Armor +8–12%
- Prefixes: none
- Suffixes: Armor %, Max HP, Flat Damage Reduction, Move Speed, Magic Find
- Roll ranges (per drop): Armor %: 23–28% · Max HP: +3–4 · Flat Damage Reduction: 3–4 · Move Speed: 23–28% · Magic Find: 40–60
- Effect: effect key `deadeyebolt` · spell DEADEYE BOLT · pattern single · cooldown 600f / 10s
- What it does: DEADEYE BOLT (signature spell (periodic auto-cast)), single pattern, every 10s. Affixes: Armor %, Max HP, Flat Damage Reduction, Move Speed, Magic Find.
- Lore: "The third warden's crosshair. He never missed."
- ID: deadeyeshield · trait keys: iron, sturdy, flatred, fleet, greedy

### Dragon Shield — Set · Shield · hand · physical
- Set: dragonlance
- Base stat (roll range): Armor +8–12%
- Prefixes: Projectile Speed
- Suffixes: Armor %, Max HP, Move Speed, Magic Find
- Roll ranges (per drop): Armor %: 23–28% · Max HP: +3–4 · Move Speed: 23–28% · Projectile Speed: 23–28% · Magic Find: 40–60
- Effect: effect key `dragonshot` · spell DRAGON SHOT · pattern single · cooldown 600f / 10s
- What it does: DRAGON SHOT (signature spell (periodic auto-cast)), single pattern, every 10s. Affixes: Armor %, Max HP, Move Speed, Projectile Speed, Magic Find.
- Lore: "Its scales. It gave them willingly. That's the sad part."
- ID: dragonshield · trait keys: iron, sturdy, fleet, quick, greedy

### Glacial Aegis — Set · Shield · hand · physical
- Set: frostbound
- Base stat (roll range): Armor +8–12%
- Prefixes: Glacial
- Suffixes: Armor %, Max HP, Move Speed, Magic Find
- Roll ranges (per drop): Glacial: 60–70f · Armor %: 23–28% · Max HP: +3–4 · Move Speed: 23–28% · Magic Find: 40–60
- Effect: effect key `glacialshot` · spell GLACIAL SHOT · pattern single · cooldown 600f / 10s
- What it does: GLACIAL SHOT (signature spell (periodic auto-cast)), single pattern, every 10s. Affixes: Glacial, Armor %, Max HP, Move Speed, Magic Find.
- Lore: "The winter the wardens hid behind. It held."
- ID: glacialaegis · trait keys: frostB, iron, sturdy, fleet, greedy

### Pelt of Night — Set · Shield · hand · physical
- Set: moonfang
- Base stat (roll range): Armor +8–12%
- Prefixes: Brittle
- Suffixes: Armor %, Max HP, Life Steal %, Move Speed
- Roll ranges (per drop): Armor %: 23–28% · Max HP: +3–4 · Brittle: 60–70f · Life Steal %: 25–30% · Move Speed: 23–28%
- Effect: effect key `peltshot` · spell PELT SHOT · pattern single · cooldown 600f / 10s
- What it does: PELT SHOT (signature spell (periodic auto-cast)), single pattern, every 10s. Affixes: Armor %, Max HP, Brittle, Life Steal %, Move Speed.
- Lore: "The pack-mother's pelt. She died facing the gate."
- ID: peltmight · trait keys: iron, sturdy, frostA, vamp, fleet

### Star Shield — Set · Shield · hand · physical
- Set: starweaver
- Base stat (roll range): Armor +8–12%
- Prefixes: none
- Suffixes: Armor %, Max HP, Flat Damage Reduction, Move Speed, Magic Find
- Roll ranges (per drop): Armor %: 23–28% · Max HP: +3–4 · Flat Damage Reduction: 3–4 · Move Speed: 23–28% · Magic Find: 40–60
- Effect: effect key `starshot` · spell STAR SHOT · pattern single · cooldown 600f / 10s
- What it does: STAR SHOT (signature spell (periodic auto-cast)), single pattern, every 10s. Affixes: Armor %, Max HP, Flat Damage Reduction, Move Speed, Magic Find.
- Lore: "Starlight, captured. It dimmed the day she fell."
- ID: starshield · trait keys: iron, sturdy, flatred, fleet, greedy

### Storm Shield — Set · Shield · hand · physical
- Set: stormcaller
- Base stat (roll range): Armor +8–12%
- Prefixes: AoE Size
- Suffixes: Armor %, Max HP, Move Speed, Magic Find
- Roll ranges (per drop): Armor %: 23–28% · Max HP: +3–4 · AoE Size: 30–35% · Move Speed: 23–28% · Magic Find: 40–60
- Effect: effect key `stormshot2` · spell STORM SHOT · pattern fan x3 · cooldown 600f / 10s
- What it does: STORM SHOT (signature spell (periodic auto-cast)), fan x3 pattern, every 10s. Affixes: Armor %, Max HP, AoE Size, Move Speed, Magic Find.
- Lore: "Struck by lightning. It said thank you."
- ID: stormshield · trait keys: iron, sturdy, heavy, fleet, greedy

### Swarm Carapace — Set · Shield · hand · physical
- Set: venom
- Base stat (roll range): Armor +8–12%
- Prefixes: Toxic
- Suffixes: Armor %, Life Steal %, Max HP, Move Speed
- Roll ranges (per drop): Armor %: 23–28% · Toxic: Presence · Life Steal %: 25–30% · Max HP: +3–4 · Move Speed: 23–28%
- Effect: effect key `carapaceshot` · spell CARAPACE SHOT · pattern single · cooldown 600f / 10s
- What it does: CARAPACE SHOT (signature spell (periodic auto-cast)), single pattern, every 10s. Affixes: Armor %, Toxic, Life Steal %, Max HP, Move Speed.
- Lore: "Woven from a thousand wings. Each one carried a message."
- ID: carapace · trait keys: iron, venom, vamp, sturdy, fleet

### Tempest Aegis — Set · Shield · hand · physical
- Set: tempest
- Base stat (roll range): Armor +8–12%
- Prefixes: Fire Rate
- Suffixes: Armor %, Max HP, Move Speed, Magic Find
- Roll ranges (per drop): Armor %: 23–28% · Max HP: +3–4 · Fire Rate: 23–28% · Move Speed: 23–28% · Magic Find: 40–60
- Effect: effect key `stormshot` · spell STORM SHOT · pattern single · cooldown 600f / 10s
- What it does: STORM SHOT (signature spell (periodic auto-cast)), single pattern, every 10s. Affixes: Armor %, Max HP, Fire Rate, Move Speed, Magic Find.
- Lore: "The rest between movements. Silence, armored."
- ID: tempestaegis · trait keys: iron, sturdy, swift, fleet, greedy

### Thunder Shield — Set · Shield · hand · physical
- Set: thunderbolt
- Base stat (roll range): Armor +8–12%
- Prefixes: Fire Rate
- Suffixes: Armor %, Max HP, Move Speed, Magic Find
- Roll ranges (per drop): Armor %: 23–28% · Max HP: +3–4 · Fire Rate: 23–28% · Move Speed: 23–28% · Magic Find: 40–60
- Effect: effect key `thundershot` · spell THUNDER SHOT · pattern fan x3 · cooldown 600f / 10s
- What it does: THUNDER SHOT (signature spell (periodic auto-cast)), fan x3 pattern, every 10s. Affixes: Armor %, Max HP, Fire Rate, Move Speed, Magic Find.
- Lore: "It rings when struck. The wardens used it as an alarm."
- ID: thundershield · trait keys: iron, sturdy, swift, fleet, greedy

### Void Aegis — Set · Shield · hand · physical
- Set: void
- Base stat (roll range): Armor +8–12%
- Prefixes: none
- Suffixes: Life Steal %, Armor %, Max HP, Move Speed, Flat Damage Reduction
- Roll ranges (per drop): Life Steal %: 25–30% · Armor %: 23–28% · Max HP: +3–4 · Move Speed: 23–28% · Flat Damage Reduction: 3–4
- Effect: effect key `voidshot` · spell VOID SHOT · pattern single · cooldown 600f / 10s
- What it does: VOID SHOT (signature spell (periodic auto-cast)), single pattern, every 10s. Affixes: Life Steal %, Armor %, Max HP, Move Speed, Flat Damage Reduction.
- Lore: "It hungers, quietly. Like an audience."
- ID: voidaegis · trait keys: vamp, iron, sturdy, fleet, flatred

### Dragon Lance — Set · Spear · hand · physical
- Set: dragonlance
- Base stat (roll range): Pierce +1–2
- Prefixes: Fire Rate, Pierce, AoE Size
- Suffixes: Magic Find, Pickup Radius %
- Roll ranges (per drop): Magic Find: 40–60 · Fire Rate: 23–28% · Pierce: +1 (fixed) · AoE Size: 30–35% · Pickup Radius %: 60–85%
- Effect: effect key `dragonlance` · spell DRAGON LANCE · pattern piercing · cooldown 600f / 10s
- What it does: DRAGON LANCE (signature spell (periodic auto-cast)), piercing pattern, every 10s. Affixes: Magic Find, Fire Rate, Pierce, AoE Size, Pickup Radius %.
- Lore: "The last dragon's tooth, made into a lance."
- ID: dragonlance2 · trait keys: greedy, swift, pierce, heavy, pickup

### Storm Staff — Set · Staff · hand · physical
- Set: stormcaller
- Base stat (roll range): AoE Size +8–12%
- Prefixes: AoE Size, Crit Damage, Fire Rate, Projectile Speed, Enhanced Damage
- Suffixes: none
- Roll ranges (per drop): AoE Size: 30–35% · Crit Damage: +45–60% · Fire Rate: 23–28% · Projectile Speed: 23–28% · Enhanced Damage: 75–105%
- Effect: effect key `stormblast` · spell STORM BLAST · pattern single · cooldown 600f / 10s
- What it does: STORM BLAST (signature spell (periodic auto-cast)), single pattern, every 10s. Affixes: AoE Size, Crit Damage, Fire Rate, Projectile Speed, Enhanced Damage.
- Lore: "The storm's own walking stick. It walks alone now."
- ID: stormstaff2 · trait keys: heavy, critdmg, swift, quick, edmg

### Aegis Blade — Set · Sword · hand · physical
- Set: aegis
- Base stat (roll range): Bullet Speed +8–12%
- Prefixes: Fire Rate, Pierce
- Suffixes: Armor %, Move Speed, Max HP
- Roll ranges (per drop): Armor %: 23–28% · Move Speed: 23–28% · Fire Rate: 23–28% · Max HP: +3–4 · Pierce: +1 (fixed)
- Effect: effect key `aegisslash` · spell AEGIS SLASH · pattern single · cooldown 600f / 10s
- What it does: AEGIS SLASH (signature spell (periodic auto-cast)), single pattern, every 10s. Affixes: Armor %, Move Speed, Fire Rate, Max HP, Pierce.
- Lore: "Forged from shield-metal. Defense, given an edge."
- ID: aegisblade · trait keys: iron, fleet, swift, sturdy, pierce

### Cinder Blade — Set · Sword · hand · physical
- Set: sunfire
- Base stat (roll range): Bullet Speed +8–12%
- Prefixes: Ember, Fire Rate, Projectile Speed, AoE Size, Crit Damage
- Suffixes: none
- Roll ranges (per drop): Ember: 60–70f · Fire Rate: 23–28% · Projectile Speed: 23–28% · AoE Size: 30–35% · Crit Damage: +45–60%
- Effect: effect key `cinderslash` · spell CINDER SLASH · pattern single · cooldown 600f / 10s
- What it does: CINDER SLASH (signature spell (periodic auto-cast)), single pattern, every 10s. Affixes: Ember, Fire Rate, Projectile Speed, AoE Size, Crit Damage.
- Lore: "Quenched in Lina Reverse's tears. She cried forward."
- ID: cinderblade · trait keys: fireA, swift, quick, heavy, critdmg

### Crown Blade — Set · Sword · hand · physical
- Set: crown
- Base stat (roll range): Bullet Speed +8–12%
- Prefixes: Fire Rate, Pierce
- Suffixes: Magic Find, Armor %, Pickup Radius %
- Roll ranges (per drop): Magic Find: 40–60 · Armor %: 23–28% · Pickup Radius %: 60–85% · Fire Rate: 23–28% · Pierce: +1 (fixed)
- Effect: effect key `crownslash` · spell CROWN SLASH · pattern single · cooldown 600f / 10s
- What it does: CROWN SLASH (signature spell (periodic auto-cast)), single pattern, every 10s. Affixes: Magic Find, Armor %, Pickup Radius %, Fire Rate, Pierce.
- Lore: "A blade fit for a king. The queen used it to cut cake."
- ID: crownblade · trait keys: greedy, iron, pickup, swift, pierce

### Frostbound Blade — Set · Sword · hand · physical
- Set: frostbound
- Base stat (roll range): Bullet Speed +8–12%
- Prefixes: Glacial, Fire Rate, Pierce
- Suffixes: Armor %, Cooldown Reduction %
- Roll ranges (per drop): Glacial: 60–70f · Fire Rate: 23–28% · Armor %: 23–28% · Cooldown Reduction %: 20–25% · Pierce: +1 (fixed)
- Effect: effect key `frostslash` · spell FROST SLASH · pattern single · cooldown 600f / 10s
- What it does: FROST SLASH (signature spell (periodic auto-cast)), single pattern, every 10s. Affixes: Glacial, Fire Rate, Armor %, Cooldown Reduction %, Pierce.
- Lore: "Frostbite's apology. It never melts."
- ID: frostblade · trait keys: frostB, swift, iron, cdr, pierce

### Tempest Blade — Set · Sword · hand · physical
- Set: tempest
- Base stat (roll range): Bullet Speed +8–12%
- Prefixes: Fire Rate, Crit Damage, Projectile Speed, Voltaic
- Suffixes: Move Speed
- Roll ranges (per drop): Fire Rate: 23–28% · Move Speed: 23–28% · Crit Damage: +45–60% · Projectile Speed: 23–28% · Voltaic: Presence
- Effect: effect key `tempestslash` · spell TEMPEST SLASH · pattern single · cooldown 600f / 10s
- What it does: TEMPEST SLASH (signature spell (periodic auto-cast)), single pattern, every 10s. Affixes: Fire Rate, Move Speed, Crit Damage, Projectile Speed, Voltaic.
- Lore: "The Conductor's downbeat. Every storm starts here."
- ID: tempestblade · trait keys: swift, fleet, critdmg, quick, shock

### Void Blade — Set · Sword · hand · physical
- Set: void
- Base stat (roll range): Bullet Speed +8–12%
- Prefixes: Null, Projectile Speed, Pierce
- Suffixes: Life Steal %, Move Speed
- Roll ranges (per drop): Life Steal %: 25–30% · Move Speed: 23–28% · Null: Presence · Projectile Speed: 23–28% · Pierce: +1 (fixed)
- Effect: effect key `voidslash` · spell VOID SLASH · pattern single · cooldown 600f / 10s
- What it does: VOID SLASH (signature spell (periodic auto-cast)), single pattern, every 10s. Affixes: Life Steal %, Move Speed, Null, Projectile Speed, Pierce.
- Lore: "The Jester's punchline. You won't get it."
- ID: voidblade · trait keys: vamp, fleet, voidt, quick, pierce

### Star Wand — Set · Wand · hand · physical
- Set: starweaver
- Base stat (roll range): Crit Chance +8–12%
- Prefixes: Crit Damage, Fire Rate, Enhanced Damage, Projectile Speed
- Suffixes: Magic Find
- Roll ranges (per drop): Crit Damage: +45–60% · Fire Rate: 23–28% · Enhanced Damage: 75–105% · Projectile Speed: 23–28% · Magic Find: 40–60
- Effect: effect key `starbolt` · spell STAR BOLT · pattern single · cooldown 600f / 10s
- What it does: STAR BOLT (signature spell (periodic auto-cast)), single pattern, every 10s. Affixes: Crit Damage, Fire Rate, Enhanced Damage, Projectile Speed, Magic Find.
- Lore: "Starweaver's own wand. It hums with starlight."
- ID: starwand2 · trait keys: critdmg, swift, edmg, quick, greedy
