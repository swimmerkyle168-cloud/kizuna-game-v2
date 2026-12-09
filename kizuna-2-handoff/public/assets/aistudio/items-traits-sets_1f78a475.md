KIZUNA — ITEM TRAITS, SETS, AND READ ME

Source: kizuna-unique-mythic-set-items.xlsx. Converted to plain text so Google AI Studio can read it. The Excel is the authority; if this file and the Excel disagree, the Excel wins. These are the item attacks: each item's spell/effect, its pattern, its cooldown, and how it works. Do not invent spells.

## Traits Reference

- Ranges are the code's per-rarity bands (TRAIT_RANGE / MF_RARITY_RANGE in traits-and-drops.js). A named item's actual value is a deterministic pick inside its band, so the same item always has the same values.
- Trait Key (code) | Trait Name | Gear Stat | What It Does | Base Value | Unique Range | Mythic Range | Set Range
- swift | Swift | Fire Rate | +Fire Rate on all shots. | 0.08 | 18–23% | 23–28% | 23–28%
- heavy | Heavy | AoE Size | +AoE size. | 0.15 | 25–30% | 30–35% | 30–35%
- sturdy | Sturdy | Max HP | +1 Max HP per item. | 1 | +1 (fixed) | +1 (fixed) | +1 (fixed)
- greedy | Treasure | Magic Find (points) | Magic Find points (rarity of loot rolls). Ranged by rarity — see MF ranges. | 15 | 30–50 MF points | 30–50 MF points | 30–50 MF points
- lucky | Magic Find | Magic Find (points) | Magic Find points (rarity of loot rolls). Ranged by rarity — see MF ranges. | 20 | 35–55 MF points | 35–55 MF points | 35–55 MF points
- vamp | Vampiric | Life Steal | Life steal — heal a fraction of damage dealt. | 0.1 | 20–25% | 25–30% | 25–30%
- fireA | Ember | Fire — Patch | Fire mechanic A: Fire Patch left on kill (burn/slow duration in frames). | 30 | 50–60 frames | 60–70 frames | 60–70 frames
- fireB | Ignite | Fire — Ignite | Fire mechanic B: Ignite spreads to nearby enemies (duration in frames). | 30 | 50–60 frames | 60–70 frames | 60–70 frames
- frostA | Brittle | Frost — Vulnerability | Frost mechanic A: Vulnerability — hit enemies take more damage (duration in frames). | 30 | 50–60 frames | 60–70 frames | 60–70 frames
- frostB | Glacial | Frost — Deep Freeze | Frost mechanic B: Deep Freeze (duration in frames). | 30 | 50–60 frames | 60–70 frames | 60–70 frames
- pierce | Piercing | Pierce | +1 pierce per item — shots pass through one extra enemy. | 1 | +1 (fixed) | +1 (fixed) | +1 (fixed)
- iron | Ironclad | Armor | Armor — reduces damage taken. | 0.08 | 18–23% | 23–28% | 23–28%
- quick | Quick | Bullet Speed | +Bullet (projectile) speed. | 0.08 | 18–23% | 23–28% | 23–28%
- haste | Haste | Fire Rate | +Fire Rate on all shots (drop skills + auto-weapons). | 0.15 | 25–30% | 30–35% | 30–35%
- mend | Mending | Mending (removed) | HP regen — REMOVED in code (grants nothing; no current item carries it). Kept here because the trait still exists in the code table. | 0 | Removed (0) | Removed (0) | Removed (0)
- seek | Seeking | Homing | Homing strength on shots. | 0.2 | 30–35% | 35–40% | 35–40%
- shock | Voltaic | Lightning Mechanic | Lightning mechanic: Static Charge + Overload. Presence trait (on/off, no roll). | 1 | Presence (on/off) | Presence (on/off) | Presence (on/off)
- voidt | Null | Void Mechanic | Void mechanic: Mini Singularity + Rift. Presence trait (on/off, no roll). | 1 | Presence (on/off) | Presence (on/off) | Presence (on/off)
- venom | Toxic | Poison Mechanic | Poison mechanic: Venom Stacks + Toxic Cloud + Slow. Presence trait (on/off, no roll). | 1 | Presence (on/off) | Presence (on/off) | Presence (on/off)
- fleet | Fleet | Move Speed | +Move speed. | 0.08 | 18–23% | 23–28% | 23–28%
- quickness | Quickness | Quickness (projectile speed) | Quickness points (max 3 items): projectile speed = 1 + 0.15 x harmonic(points) for drop skills. | 1 | +1 (fixed) | +1 (fixed) | +1 (fixed)
- cdr | Quickening | Cooldown Reduction | Cooldown Reduction on set-skill, drop-skill and auto-weapon cooldowns. Hard cap 50%. | 0.05 | 15–20% | 20–25% | 20–25%
- multishot | Twin Fangs | Multishot (equipped weapons) | +1 projectile for EQUIPPED weapons only (cap +2). | 1 | +1 (fixed) | +1 (fixed) | +1 (fixed)
- splitshot | Split Shot | Split Shot (drop skills) | +1 projectile for DROP SKILLS only (cap +2). | 1 | +1 (fixed) | +1 (fixed) | +1 (fixed)
- precise | Precise | Precise Strike (crit chance) | Crit chance: chance to deal DOUBLE damage (cap 75%). Crit damage never rises above x2. | 0.1 | 20–25% | 25–30% | 25–30%
- grief | Grief | Grief Flat Damage | Grief flat damage added to base damage BEFORE all % multipliers. Fixed per rarity (not rolled). | 1 | +2 flat (fixed) | +3 flat (fixed) | +4 flat (fixed)

## Sets

- Bonus text is the game's own SET_INFO text. Status: 6 sets are active; the 7 weapon-type sets are disabled in code for a later patch (their pieces still exist in the item pool and are listed in the Set Items sheet).
- Set | Status | Pieces | 2-Piece Bonus | 3-Piece Bonus / Form | Piece Items
- MOONFANG | Active | 3 | 2pc +15% bullet speed | 3pc WEREWOLF (+30% armor, +25% bullet speed, +2 pierce) | Fang of the Moon, Moonstone Collar, Pelt of Night
- SUNFIRE | Active | 3 | 2pc +60 pyro | 3pc SUNFIRE FORM (fire always active, +15% AoE, burn stacks) | Ashen Aegis, Cinder Blade, Ember Pendant
- FROSTBOUND | Active | 3 | 2pc +60 frost | 3pc ICE FORM (frost always active, +1 max HP, enemies shatter) | Frostbound Blade, Glacial Aegis, Winter's Heart
- VENOM | Active | 3 | 2pc +1 pierce | 3pc SWARM FORM (swarm attacks, +25% move speed, poison spreads) | Swarm Carapace, Swarmheart, Venomfang
- TEMPEST | Active | 3 | 2pc +15% bullet speed | 3pc TEMPEST FORM (+20% bullet speed, +15% AoE, chain lightning) | Tempest Aegis, Tempest Blade, Tempest Heart
- VOID | Active | 3 | 2pc +1 max HP | 3pc VOID FORM (+10% armor, heal on kill) | Void Aegis, Void Blade, Voidheart
- STARWEAVER | Disabled in code (later patch) | 3 | 2pc +20% homing | 3pc STAR FORM (homing max, +20% bullet speed) | Star Pendant, Star Shield, Star Wand
- STORMCALLER | Disabled in code (later patch) | 3 | 2pc +15% AoE | 3pc STORM FORM (AoE +25%, chain lightning) | Storm Pendant, Storm Shield, Storm Staff
- DRAGONLANCE | Disabled in code (later patch) | 3 | 2pc +1 pierce | 3pc DRAGON FORM (pierce +2) | Dragon Lance, Dragon Pendant, Dragon Shield
- THUNDERBOLT | Disabled in code (later patch) | 3 | 2pc +15% bullet speed | 3pc THUNDER FORM (+30% bullet speed, +15% fire rate) | Thunder Pendant, Thunder Shield, Thunderbolt
- DEADEYE | Disabled in code (later patch) | 3 | 2pc — | 3pc DEADEYE FORM (+20% homing) | Deadeye, Deadeye Pendant, Deadeye Shield
- AEGIS | Disabled in code (later patch) | 3 | 2pc +15% armor | 3pc AEGIS FORM (+40% armor, +1 max HP) | Aegis Blade, Aegis Pendant, Aegis Shield
- CROWN | Disabled in code (later patch) | 3 | 2pc +10 MF | 3pc CROWN FORM (+25 MF, +1 max HP, Magic Find) | Crown Blade, Crown Jewel, Crown Shield

## Read Me

Kizuna — Unique, Mythic & Set Items
What this is Every named item at Unique rarity and higher in Kizuna (Banana Blaster), with its traits and its signature spell / item effect. One row per item.
Source Canonical KizunaCleaned package, read 2026-10-26: src/items/traits-and-drops.js (ITEM_POOL, TRAITS, ITEM_SIG_SPELL, SET_INFO), signature-spell batches in src/diagnostics/metrics-and-game-over.js and src/combat/item-skills/skill-dispatch.js, and ITEM_SHIELD_SPELL in src/combat/item-skills/shields.js. Values are the game's own code values, not hand-typed copies.
Counts (live formulas) The counts in column B below are formulas over the 'All Items (Unique+)' sheet — they update if you edit that sheet.
Unique items 171
Mythic items 23
Set items 39
TOTAL 233
With a signature spell 185 Periodic auto-cast spells from ITEM_SIG_SPELL (185 items).
With a shield spell 10 When-Struck procs from ITEM_SHIELD_SPELL (25% chance per equipped shield).
With an item effect only 26 Named P6-style effects that are not periodic signature spells (on-hit / on-kill / passive / aura) — named in the Signature Spell column, described in How It Works.
With no spell or effect 12 These items carry traits only in the current code.
How to read a row Traits = the item's fixed, hand-picked trait list (named items never roll random traits). Trait Values at This Rarity = the value range each trait rolls inside for that rarity (deterministic per item in game). Cooldown (sec) is a formula: frames / 60.
Trait counts in code Unique = 4 traits, Mythic = 5 traits, Set = 5 traits. A few older signature items carry 4 traits even at Mythic/Set — the sheet shows what the code actually has.
Sets 13 sets x 3 pieces = 39 set items. 6 sets are active (Moonfang, Sunfire, Frostbound, Venom, Tempest, Void). The 7 weapon-type sets (Starweaver, Stormcaller, Dragonlance, Thunderbolt, Deadeye, Aegis, Crown) are in the item pool but their set bonuses are disabled in code for a later patch — see the Sets sheet.
Colours Rarity chips use the game's own rarity colours: Unique orange, Mythic pink, Set green.