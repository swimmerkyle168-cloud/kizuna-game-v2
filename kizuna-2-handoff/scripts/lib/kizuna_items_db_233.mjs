/**
 * KIZUNA 233-ITEM DIABLO 2 AFFIX CATALOG, RANDOM DROP ROLLER & LOOT FILTER
 * ──────────────────────────────────────────────────────────────────────────
 * - 59 structured Prefixes (34) & Suffixes (25) with Groups, Slot Pools & Element Locks.
 * - Zero Bloodbath (replaced by Gold Find for resell-for-gold economy); zero Homing remnants.
 * - Strict affix counts: Magic 2, Rare 3, Unique 4, Mythic 5, Set 5.
 * - All 59 affixes actively woven thematically across the 233 named items.
 * - 9 canonical Base Types with Base Damage, Attack Speed & per-drop Rolling Implicits.
 * - Deterministic local-first roller showing [Min–Max] bands + Gold Sell Value.
 * - 60 FPS Fire-Rate Breakpoints & Hard Caps exported for Manual/Options reference only.
 */

export const RARITY_AFFIX_COUNTS = {
  Magic: 2,
  Rare: 3,
  Unique: 4,
  Mythic: 5,
  Set: 5
};

export const BASE_TYPES_TABLE = {
  "Dagger": {
    "type": "Dagger",
    "itemClass": "Weapon",
    "slot": "hand",
    "dmgMin": 5,
    "dmgMax": 9,
    "speedMult": 1.3,
    "speedLabel": "Fast (1.30x)",
    "baseFrames": 18,
    "implicitKey": "precise",
    "implicitName": "Crit Chance",
    "implicitMin": 5,
    "implicitMax": 10,
    "implicitUnit": "%",
    "identity": "Single-target crit fishing. Lowest base damage, fastest swings."
  },
  "Sword": {
    "type": "Sword",
    "itemClass": "Weapon",
    "slot": "hand",
    "dmgMin": 9,
    "dmgMax": 15,
    "speedMult": 1,
    "speedLabel": "Medium (1.00x)",
    "baseFrames": 24,
    "implicitKey": "edmg",
    "implicitName": "Enhanced Damage",
    "implicitMin": 10,
    "implicitMax": 20,
    "implicitUnit": "%",
    "identity": "Balanced all-rounder."
  },
  "Spear": {
    "type": "Spear",
    "itemClass": "Weapon",
    "slot": "hand",
    "dmgMin": 8,
    "dmgMax": 14,
    "speedMult": 1,
    "speedLabel": "Medium (1.00x)",
    "baseFrames": 24,
    "implicitKey": "quick",
    "implicitName": "Projectile Speed",
    "implicitMin": 10,
    "implicitMax": 18,
    "implicitUnit": "%",
    "identity": "Reach and velocity."
  },
  "Crossbow": {
    "type": "Crossbow",
    "itemClass": "Weapon",
    "slot": "hand",
    "dmgMin": 11,
    "dmgMax": 18,
    "speedMult": 0.85,
    "speedLabel": "Slow-Med (0.85x)",
    "baseFrames": 28,
    "implicitKey": "pierce",
    "implicitName": "Pierce",
    "implicitFixed": 1,
    "implicitUnit": "",
    "identity": "Punch through lines. Implicit pierce stacks with affix pierce."
  },
  "Javelin": {
    "type": "Javelin",
    "itemClass": "Weapon",
    "slot": "hand",
    "dmgMin": 8,
    "dmgMax": 13,
    "speedMult": 1.1,
    "speedLabel": "Med-Fast (1.10x)",
    "baseFrames": 22,
    "implicitKey": "bounce",
    "implicitName": "Bounce",
    "implicitFixed": 1,
    "implicitUnit": "",
    "identity": "Chain through packs."
  },
  "Wand": {
    "type": "Wand",
    "itemClass": "Weapon",
    "slot": "hand",
    "dmgMin": 7,
    "dmgMax": 12,
    "speedMult": 1.1,
    "speedLabel": "Med-Fast (1.10x)",
    "baseFrames": 22,
    "implicitKey": "sigdmg",
    "implicitName": "Signature Damage",
    "implicitMin": 12,
    "implicitMax": 20,
    "implicitUnit": "%",
    "identity": "Signature spell engine."
  },
  "Staff": {
    "type": "Staff",
    "itemClass": "Weapon",
    "slot": "hand",
    "dmgMin": 13,
    "dmgMax": 21,
    "speedMult": 0.7,
    "speedLabel": "Slow (0.70x)",
    "baseFrames": 34,
    "implicitKey": "eledmg",
    "implicitName": "Elemental Damage",
    "implicitMin": 12,
    "implicitMax": 20,
    "implicitUnit": "%",
    "identity": "Highest base damage, slowest. Element builds."
  },
  "Shield": {
    "type": "Shield",
    "itemClass": "Shield",
    "slot": "hand",
    "dmgMin": 0,
    "dmgMax": 0,
    "speedMult": 0,
    "speedLabel": "Defense Base",
    "baseFrames": 0,
    "implicitKey": "iron",
    "implicitName": "Armor",
    "implicitMin": 10,
    "implicitMax": 18,
    "implicitUnit": "%",
    "identity": "Defense base. Suffix-leaning pool."
  },
  "Charm": {
    "type": "Charm",
    "itemClass": "Charm",
    "slot": "neck",
    "dmgMin": 0,
    "dmgMax": 0,
    "speedMult": 0,
    "speedLabel": "Utility Base",
    "baseFrames": 0,
    "implicitKey": "greedy",
    "implicitName": "Magic Find",
    "implicitMin": 10,
    "implicitMax": 20,
    "implicitUnit": " MF",
    "identity": "Utility base. Suffix-leaning pool."
  }
};

export const AFFIX_POOL_59 = {
  "edmg": {
    "key": "edmg",
    "name": "Enhanced Damage",
    "stat": "Weapon Damage %",
    "side": "Prefix",
    "group": "damage%",
    "slots": [
      "Weapon"
    ],
    "lock": null,
    "unit": "%",
    "magicMin": 15,
    "magicMax": 30,
    "rareMin": 30,
    "rareMax": 50,
    "uniqueMin": 50,
    "uniqueMax": 75,
    "mythicMin": 75,
    "mythicMax": 105,
    "setMin": 75,
    "setMax": 105,
    "d2Prefix": "Brutal",
    "tiers": [
      "Jagged",
      "Deadly",
      "Vicious",
      "Brutal",
      "Massive"
    ],
    "desc": "+% weapon damage."
  },
  "flatdmg": {
    "key": "flatdmg",
    "name": "Flat Damage",
    "stat": "Flat Damage",
    "side": "Prefix",
    "group": "flatdamage",
    "slots": [
      "Weapon"
    ],
    "lock": null,
    "unit": "",
    "magicMin": 1,
    "magicMax": 2,
    "rareMin": 2,
    "rareMax": 3,
    "uniqueMin": 3,
    "uniqueMax": 5,
    "mythicMin": 5,
    "mythicMax": 7,
    "setMin": 5,
    "setMax": 7,
    "d2Prefix": "Cruel",
    "desc": "Adds flat damage to every hit before % multipliers."
  },
  "flatele": {
    "key": "flatele",
    "name": "Flat Elemental Damage",
    "stat": "Flat Elem Dmg",
    "side": "Prefix",
    "group": "flatelemental",
    "slots": [
      "Weapon"
    ],
    "lock": "item_element",
    "unit": "",
    "magicMin": 1,
    "magicMax": 3,
    "rareMin": 2,
    "rareMax": 4,
    "uniqueMin": 3,
    "uniqueMax": 6,
    "mythicMin": 5,
    "mythicMax": 8,
    "setMin": 5,
    "setMax": 8,
    "d2Prefix": "Elemental",
    "desc": "Adds flat elemental damage per hit matching item element."
  },
  "eledmg": {
    "key": "eledmg",
    "name": "Elemental Damage %",
    "stat": "Elemental Damage %",
    "side": "Prefix",
    "group": "elemental%",
    "slots": [
      "Weapon",
      "Charm"
    ],
    "lock": "item_element",
    "unit": "%",
    "magicMin": 8,
    "magicMax": 13,
    "rareMin": 13,
    "rareMax": 18,
    "uniqueMin": 18,
    "uniqueMax": 25,
    "mythicMin": 25,
    "mythicMax": 32,
    "setMin": 25,
    "setMax": 32,
    "d2Prefix": "Runic",
    "desc": "+% damage of item element."
  },
  "precise": {
    "key": "precise",
    "name": "Crit Chance",
    "stat": "Crit Chance",
    "side": "Prefix",
    "group": "critchance",
    "slots": [
      "Weapon",
      "Charm"
    ],
    "lock": null,
    "unit": "%",
    "magicMin": 8,
    "magicMax": 12,
    "rareMin": 12,
    "rareMax": 18,
    "uniqueMin": 20,
    "uniqueMax": 25,
    "mythicMin": 25,
    "mythicMax": 30,
    "setMin": 25,
    "setMax": 30,
    "d2Prefix": "Precise",
    "cap": 75,
    "desc": "Chance to crit (cap 75%)."
  },
  "critdmg": {
    "key": "critdmg",
    "name": "Crit Damage",
    "stat": "Crit Damage %",
    "side": "Prefix",
    "group": "critdamage",
    "slots": [
      "Weapon",
      "Charm"
    ],
    "lock": null,
    "unit": "%",
    "magicMin": 10,
    "magicMax": 20,
    "rareMin": 20,
    "rareMax": 30,
    "uniqueMin": 30,
    "uniqueMax": 45,
    "mythicMin": 45,
    "mythicMax": 60,
    "setMin": 45,
    "setMax": 60,
    "d2Prefix": "Merciless",
    "desc": "+% crit damage (crits start at 2x; uncapped)."
  },
  "crush": {
    "key": "crush",
    "name": "Crushing Blow",
    "stat": "Crushing Blow %",
    "side": "Prefix",
    "group": "crushing",
    "slots": [
      "Weapon"
    ],
    "lock": null,
    "unit": "%",
    "magicMin": 3,
    "magicMax": 5,
    "rareMin": 5,
    "rareMax": 8,
    "uniqueMin": 8,
    "uniqueMax": 12,
    "mythicMin": 12,
    "mythicMax": 16,
    "setMin": 12,
    "setMax": 16,
    "d2Prefix": "Crushing",
    "desc": "Chance on hit to remove % of enemy current HP."
  },
  "deadly": {
    "key": "deadly",
    "name": "Deadly Strike",
    "stat": "Deadly Strike %",
    "side": "Prefix",
    "group": "deadly",
    "slots": [
      "Weapon"
    ],
    "lock": null,
    "unit": "%",
    "magicMin": 5,
    "magicMax": 8,
    "rareMin": 8,
    "rareMax": 12,
    "uniqueMin": 12,
    "uniqueMax": 18,
    "mythicMin": 18,
    "mythicMax": 25,
    "setMin": 18,
    "setMax": 25,
    "d2Prefix": "Lethal",
    "desc": "Chance for 2x damage; rolls separately from crit."
  },
  "wounds": {
    "key": "wounds",
    "name": "Open Wounds",
    "stat": "Bleed Chance %",
    "side": "Prefix",
    "group": "bleed",
    "slots": [
      "Weapon"
    ],
    "lock": null,
    "unit": "%",
    "magicMin": 8,
    "magicMax": 12,
    "rareMin": 12,
    "rareMax": 18,
    "uniqueMin": 18,
    "uniqueMax": 25,
    "mythicMin": 25,
    "mythicMax": 32,
    "setMin": 25,
    "setMax": 32,
    "d2Prefix": "Serrated",
    "desc": "Chance to inflict armor-ignoring bleed DoT."
  },
  "swift": {
    "key": "swift",
    "name": "Fire Rate",
    "stat": "Fire Rate %",
    "side": "Prefix",
    "group": "firerate",
    "slots": [
      "Weapon",
      "Charm"
    ],
    "lock": null,
    "unit": "%",
    "magicMin": 8,
    "magicMax": 13,
    "rareMin": 13,
    "rareMax": 18,
    "uniqueMin": 18,
    "uniqueMax": 23,
    "mythicMin": 23,
    "mythicMax": 28,
    "setMin": 23,
    "setMax": 28,
    "d2Prefix": "Rapid",
    "desc": "+Fire rate on all shots (drop skills + weapons)."
  },
  "pierce": {
    "key": "pierce",
    "name": "Pierce",
    "stat": "Pierce",
    "side": "Prefix",
    "group": "pierce",
    "slots": [
      "Weapon"
    ],
    "lock": null,
    "unit": "",
    "fixed": 1,
    "d2Prefix": "Piercing",
    "desc": "Shots pass through +1 additional enemy."
  },
  "heavy": {
    "key": "heavy",
    "name": "AoE Size",
    "stat": "AoE Size %",
    "side": "Prefix",
    "group": "aoe",
    "slots": [
      "Weapon",
      "Charm"
    ],
    "lock": null,
    "unit": "%",
    "magicMin": 12,
    "magicMax": 18,
    "rareMin": 18,
    "rareMax": 24,
    "uniqueMin": 25,
    "uniqueMax": 30,
    "mythicMin": 30,
    "mythicMax": 35,
    "setMin": 30,
    "setMax": 35,
    "d2Prefix": "Colossal",
    "desc": "+Area of effect radius."
  },
  "quick": {
    "key": "quick",
    "name": "Projectile Speed",
    "stat": "Projectile Speed %",
    "side": "Prefix",
    "group": "projspeed",
    "slots": [
      "Weapon",
      "Charm"
    ],
    "lock": null,
    "unit": "%",
    "magicMin": 8,
    "magicMax": 13,
    "rareMin": 13,
    "rareMax": 18,
    "uniqueMin": 18,
    "uniqueMax": 23,
    "mythicMin": 23,
    "mythicMax": 28,
    "setMin": 23,
    "setMax": 28,
    "d2Prefix": "Velocity",
    "desc": "+Projectile velocity."
  },
  "projsize": {
    "key": "projsize",
    "name": "Projectile Size",
    "stat": "Projectile Size %",
    "side": "Prefix",
    "group": "projsize",
    "slots": [
      "Weapon"
    ],
    "lock": null,
    "unit": "%",
    "magicMin": 10,
    "magicMax": 15,
    "rareMin": 15,
    "rareMax": 22,
    "uniqueMin": 22,
    "uniqueMax": 30,
    "mythicMin": 30,
    "mythicMax": 40,
    "setMin": 30,
    "setMax": 40,
    "d2Prefix": "Broad",
    "desc": "Larger projectiles for wider hit coverage."
  },
  "projrange": {
    "key": "projrange",
    "name": "Projectile Range",
    "stat": "Projectile Range %",
    "side": "Prefix",
    "group": "projrange",
    "slots": [
      "Weapon"
    ],
    "lock": null,
    "unit": "%",
    "magicMin": 10,
    "magicMax": 15,
    "rareMin": 15,
    "rareMax": 20,
    "uniqueMin": 20,
    "uniqueMax": 28,
    "mythicMin": 28,
    "mythicMax": 36,
    "setMin": 28,
    "setMax": 36,
    "d2Prefix": "Far-Sight",
    "desc": "Projectiles travel farther before expiring."
  },
  "bounce": {
    "key": "bounce",
    "name": "Bounce",
    "stat": "Bounce",
    "side": "Prefix",
    "group": "bounce",
    "slots": [
      "Weapon"
    ],
    "lock": null,
    "unit": "",
    "fixed": 1,
    "d2Prefix": "Ricochet",
    "desc": "Projectile bounces to +1 nearby enemy on hit."
  },
  "skilllvl": {
    "key": "skilllvl",
    "name": "+Element Skill Levels",
    "stat": "+Element Skills",
    "side": "Prefix",
    "group": "skilllevels",
    "slots": [
      "Weapon",
      "Charm"
    ],
    "lock": "item_element",
    "unit": " lvl",
    "magicMin": 1,
    "magicMax": 1,
    "rareMin": 1,
    "rareMax": 1,
    "uniqueMin": 1,
    "uniqueMax": 1,
    "mythicMin": 1,
    "mythicMax": 2,
    "setMin": 1,
    "setMax": 2,
    "d2Prefix": "Archmage",
    "desc": "+Levels to skills of the item element."
  },
  "droplvl": {
    "key": "droplvl",
    "name": "+Drop Skill Levels",
    "stat": "+Drop Skills",
    "side": "Prefix",
    "group": "droplevels",
    "slots": [
      "Weapon",
      "Charm"
    ],
    "lock": null,
    "unit": " lvl",
    "magicMin": 1,
    "magicMax": 1,
    "rareMin": 1,
    "rareMax": 1,
    "uniqueMin": 1,
    "uniqueMax": 1,
    "mythicMin": 1,
    "mythicMax": 2,
    "setMin": 1,
    "setMax": 2,
    "d2Prefix": "Mastery",
    "desc": "+Levels to all drop skills."
  },
  "sigdmg": {
    "key": "sigdmg",
    "name": "Signature Damage %",
    "stat": "Signature Dmg %",
    "side": "Prefix",
    "group": "sigdamage",
    "slots": [
      "Weapon",
      "Shield",
      "Charm"
    ],
    "lock": null,
    "unit": "%",
    "magicMin": 10,
    "magicMax": 15,
    "rareMin": 15,
    "rareMax": 22,
    "uniqueMin": 22,
    "uniqueMax": 30,
    "mythicMin": 30,
    "mythicMax": 40,
    "setMin": 30,
    "setMax": 40,
    "d2Prefix": "Fabled",
    "desc": "+% damage on the item signature spell."
  },
  "bossdmg": {
    "key": "bossdmg",
    "name": "Elite/Boss Damage %",
    "stat": "Boss Damage %",
    "side": "Prefix",
    "group": "bossdamage",
    "slots": [
      "Weapon"
    ],
    "lock": null,
    "unit": "%",
    "magicMin": 8,
    "magicMax": 12,
    "rareMin": 12,
    "rareMax": 18,
    "uniqueMin": 18,
    "uniqueMax": 25,
    "mythicMin": 25,
    "mythicMax": 35,
    "setMin": 25,
    "setMax": 35,
    "d2Prefix": "Slayer",
    "desc": "+% damage against elites and bosses."
  },
  "execute": {
    "key": "execute",
    "name": "Execute Damage %",
    "stat": "Execute Dmg %",
    "side": "Prefix",
    "group": "posture",
    "slots": [
      "Weapon"
    ],
    "lock": null,
    "unit": "%",
    "magicMin": 10,
    "magicMax": 15,
    "rareMin": 15,
    "rareMax": 20,
    "uniqueMin": 20,
    "uniqueMax": 28,
    "mythicMin": 28,
    "mythicMax": 36,
    "setMin": 28,
    "setMax": 36,
    "d2Prefix": "Reaping",
    "desc": "+% damage to low-health enemies."
  },
  "opener": {
    "key": "opener",
    "name": "Opening Damage %",
    "stat": "Opening Dmg %",
    "side": "Prefix",
    "group": "posture",
    "slots": [
      "Weapon"
    ],
    "lock": null,
    "unit": "%",
    "magicMin": 10,
    "magicMax": 15,
    "rareMin": 15,
    "rareMax": 20,
    "uniqueMin": 20,
    "uniqueMax": 28,
    "mythicMin": 28,
    "mythicMax": 36,
    "setMin": 28,
    "setMax": 36,
    "d2Prefix": "Ambush",
    "desc": "+% damage to full-health enemies."
  },
  "ailment": {
    "key": "ailment",
    "name": "Ailment Magnitude %",
    "stat": "Ailment Power %",
    "side": "Prefix",
    "group": "ailment",
    "slots": [
      "Weapon",
      "Charm"
    ],
    "lock": "item_element",
    "unit": "%",
    "magicMin": 10,
    "magicMax": 15,
    "rareMin": 15,
    "rareMax": 22,
    "uniqueMin": 22,
    "uniqueMax": 30,
    "mythicMin": 30,
    "mythicMax": 40,
    "setMin": 30,
    "setMax": 40,
    "d2Prefix": "Blighted",
    "desc": "Stronger burn, chill, shock, poison, or void ailments."
  },
  "pen": {
    "key": "pen",
    "name": "Elemental Penetration %",
    "stat": "Elem Penetration %",
    "side": "Prefix",
    "group": "penetration",
    "slots": [
      "Weapon",
      "Charm"
    ],
    "lock": "item_element",
    "unit": "%",
    "magicMin": 5,
    "magicMax": 8,
    "rareMin": 8,
    "rareMax": 12,
    "uniqueMin": 12,
    "uniqueMax": 18,
    "mythicMin": 18,
    "mythicMax": 25,
    "setMin": 18,
    "setMax": 25,
    "d2Prefix": "Searing",
    "desc": "Ignores enemy resistance to item element."
  },
  "knockback": {
    "key": "knockback",
    "name": "Knockback",
    "stat": "Knockback",
    "side": "Prefix",
    "group": "control",
    "slots": [
      "Weapon"
    ],
    "lock": null,
    "unit": "",
    "magicMin": 4,
    "magicMax": 6,
    "rareMin": 6,
    "rareMax": 9,
    "uniqueMin": 9,
    "uniqueMax": 13,
    "mythicMin": 13,
    "mythicMax": 18,
    "setMin": 13,
    "setMax": 18,
    "d2Prefix": "Heavy",
    "desc": "Hits push enemies backward."
  },
  "stun": {
    "key": "stun",
    "name": "Stun Chance",
    "stat": "Stun Chance %",
    "side": "Prefix",
    "group": "control",
    "slots": [
      "Weapon"
    ],
    "lock": null,
    "unit": "%",
    "magicMin": 3,
    "magicMax": 5,
    "rareMin": 5,
    "rareMax": 7,
    "uniqueMin": 7,
    "uniqueMax": 10,
    "mythicMin": 10,
    "mythicMax": 14,
    "setMin": 10,
    "setMax": 14,
    "d2Prefix": "Concussive",
    "desc": "Chance to stun enemies on hit."
  },
  "slowhit": {
    "key": "slowhit",
    "name": "Slow on Hit %",
    "stat": "Slow on Hit %",
    "side": "Prefix",
    "group": "slow",
    "slots": [
      "Weapon"
    ],
    "lock": null,
    "unit": "%",
    "magicMin": 8,
    "magicMax": 12,
    "rareMin": 12,
    "rareMax": 16,
    "uniqueMin": 16,
    "uniqueMax": 22,
    "mythicMin": 22,
    "mythicMax": 28,
    "setMin": 22,
    "setMax": 28,
    "d2Prefix": "Snaring",
    "desc": "Hits slow enemy movement speed."
  },
  "fireA": {
    "key": "fireA",
    "name": "Ember",
    "stat": "Fire Patch",
    "side": "Prefix",
    "group": "mechanic",
    "slots": [
      "Weapon",
      "Charm"
    ],
    "lock": "fire",
    "unit": "f",
    "magicMin": 25,
    "magicMax": 35,
    "rareMin": 35,
    "rareMax": 45,
    "uniqueMin": 50,
    "uniqueMax": 60,
    "mythicMin": 60,
    "mythicMax": 70,
    "setMin": 60,
    "setMax": 70,
    "d2Prefix": "Cinder",
    "desc": "Fire Patch left on kill (burn/slow duration)."
  },
  "fireB": {
    "key": "fireB",
    "name": "Ignite",
    "stat": "Ignite Spread",
    "side": "Prefix",
    "group": "mechanic",
    "slots": [
      "Weapon",
      "Charm"
    ],
    "lock": "fire",
    "unit": "f",
    "magicMin": 25,
    "magicMax": 35,
    "rareMin": 35,
    "rareMax": 45,
    "uniqueMin": 50,
    "uniqueMax": 60,
    "mythicMin": 60,
    "mythicMax": 70,
    "setMin": 60,
    "setMax": 70,
    "d2Prefix": "Blazing",
    "desc": "Ignite spreads to nearby enemies (duration)."
  },
  "frostA": {
    "key": "frostA",
    "name": "Brittle",
    "stat": "Frost Vulnerability",
    "side": "Prefix",
    "group": "mechanic",
    "slots": [
      "Weapon",
      "Charm"
    ],
    "lock": "ice",
    "unit": "f",
    "magicMin": 25,
    "magicMax": 35,
    "rareMin": 35,
    "rareMax": 45,
    "uniqueMin": 50,
    "uniqueMax": 60,
    "mythicMin": 60,
    "mythicMax": 70,
    "setMin": 60,
    "setMax": 70,
    "d2Prefix": "Rime",
    "desc": "Chilled enemies take increased damage (duration)."
  },
  "frostB": {
    "key": "frostB",
    "name": "Glacial",
    "stat": "Deep Freeze",
    "side": "Prefix",
    "group": "mechanic",
    "slots": [
      "Weapon",
      "Charm"
    ],
    "lock": "ice",
    "unit": "f",
    "magicMin": 25,
    "magicMax": 35,
    "rareMin": 35,
    "rareMax": 45,
    "uniqueMin": 50,
    "uniqueMax": 60,
    "mythicMin": 60,
    "mythicMax": 70,
    "setMin": 60,
    "setMax": 70,
    "d2Prefix": "Glacial",
    "desc": "Deep Freeze immobilizes enemies (duration)."
  },
  "shock": {
    "key": "shock",
    "name": "Voltaic",
    "stat": "Lightning Overload",
    "side": "Prefix",
    "group": "mechanic",
    "slots": [
      "Weapon",
      "Charm"
    ],
    "lock": "lightning",
    "unit": "",
    "presence": true,
    "d2Prefix": "Voltaic",
    "desc": "Static Charge + Overload lightning mechanic."
  },
  "voidt": {
    "key": "voidt",
    "name": "Null",
    "stat": "Void Singularity",
    "side": "Prefix",
    "group": "mechanic",
    "slots": [
      "Weapon",
      "Charm"
    ],
    "lock": "void",
    "unit": "",
    "presence": true,
    "d2Prefix": "Null",
    "desc": "Mini Singularity + Rift void mechanic."
  },
  "venom": {
    "key": "venom",
    "name": "Toxic",
    "stat": "Venom Cloud",
    "side": "Prefix",
    "group": "mechanic",
    "slots": [
      "Weapon",
      "Charm"
    ],
    "lock": "poison",
    "unit": "",
    "presence": true,
    "d2Prefix": "Venomous",
    "desc": "Venom Stacks + Toxic Cloud + Slow poison mechanic."
  },
  "sturdy": {
    "key": "sturdy",
    "name": "Max HP",
    "stat": "Max HP",
    "side": "Suffix",
    "group": "maxhp",
    "slots": [
      "Weapon",
      "Shield",
      "Charm"
    ],
    "lock": null,
    "unit": " HP",
    "magicMin": 1,
    "magicMax": 1,
    "rareMin": 1,
    "rareMax": 2,
    "uniqueMin": 2,
    "uniqueMax": 3,
    "mythicMin": 3,
    "mythicMax": 4,
    "setMin": 3,
    "setMax": 4,
    "d2Suffix": "of the Titan",
    "desc": "+Max HP."
  },
  "iron": {
    "key": "iron",
    "name": "Armor %",
    "stat": "Armor %",
    "side": "Suffix",
    "group": "armor",
    "slots": [
      "Weapon",
      "Shield",
      "Charm"
    ],
    "lock": null,
    "unit": "%",
    "magicMin": 8,
    "magicMax": 13,
    "rareMin": 13,
    "rareMax": 18,
    "uniqueMin": 18,
    "uniqueMax": 23,
    "mythicMin": 23,
    "mythicMax": 28,
    "setMin": 23,
    "setMax": 28,
    "d2Suffix": "of Protection",
    "desc": "Reduces incoming damage."
  },
  "res": {
    "key": "res",
    "name": "Elemental Resistance %",
    "stat": "Elem Resistance %",
    "side": "Suffix",
    "group": "resistance",
    "slots": [
      "Weapon",
      "Shield",
      "Charm"
    ],
    "lock": "one_element",
    "unit": "%",
    "magicMin": 8,
    "magicMax": 12,
    "rareMin": 12,
    "rareMax": 18,
    "uniqueMin": 18,
    "uniqueMax": 25,
    "mythicMin": 25,
    "mythicMax": 32,
    "setMin": 25,
    "setMax": 32,
    "d2Suffix": "of Warding",
    "desc": "Reduces damage taken from one element."
  },
  "flatred": {
    "key": "flatred",
    "name": "Flat Damage Reduction",
    "stat": "Flat Dmg Reduction",
    "side": "Suffix",
    "group": "flatred",
    "slots": [
      "Weapon",
      "Shield",
      "Charm"
    ],
    "lock": null,
    "unit": "",
    "magicMin": 1,
    "magicMax": 1,
    "rareMin": 1,
    "rareMax": 2,
    "uniqueMin": 2,
    "uniqueMax": 3,
    "mythicMin": 3,
    "mythicMax": 4,
    "setMin": 3,
    "setMax": 4,
    "d2Suffix": "of Deflection",
    "desc": "Reduces every hit taken by a flat amount."
  },
  "vamp": {
    "key": "vamp",
    "name": "Life Steal %",
    "stat": "Life Steal %",
    "side": "Suffix",
    "group": "lifesteal",
    "slots": [
      "Weapon",
      "Charm"
    ],
    "lock": null,
    "unit": "%",
    "magicMin": 6,
    "magicMax": 10,
    "rareMin": 10,
    "rareMax": 15,
    "uniqueMin": 20,
    "uniqueMax": 25,
    "mythicMin": 25,
    "mythicMax": 30,
    "setMin": 25,
    "setMax": 30,
    "d2Suffix": "of the Leech",
    "desc": "Heals a fraction of damage dealt."
  },
  "loh": {
    "key": "loh",
    "name": "Life on Hit",
    "stat": "Life on Hit",
    "side": "Suffix",
    "group": "lifeonhit",
    "slots": [
      "Weapon",
      "Charm"
    ],
    "lock": null,
    "unit": " HP",
    "magicMin": 1,
    "magicMax": 1,
    "rareMin": 1,
    "rareMax": 2,
    "uniqueMin": 2,
    "uniqueMax": 3,
    "mythicMin": 3,
    "mythicMax": 4,
    "setMin": 3,
    "setMax": 4,
    "d2Suffix": "of Siphoning",
    "desc": "Flat heal per hit; scales with fire rate."
  },
  "lok": {
    "key": "lok",
    "name": "Life on Kill",
    "stat": "Life on Kill",
    "side": "Suffix",
    "group": "lifeonkill",
    "slots": [
      "Weapon",
      "Shield",
      "Charm"
    ],
    "lock": null,
    "unit": " HP",
    "magicMin": 1,
    "magicMax": 2,
    "rareMin": 2,
    "rareMax": 3,
    "uniqueMin": 3,
    "uniqueMax": 4,
    "mythicMin": 4,
    "mythicMax": 6,
    "setMin": 4,
    "setMax": 6,
    "d2Suffix": "of Triumph",
    "desc": "Flat heal on every kill."
  },
  "mend": {
    "key": "mend",
    "name": "HP Regen",
    "stat": "HP Regen /s",
    "side": "Suffix",
    "group": "regen",
    "slots": [
      "Weapon",
      "Shield",
      "Charm"
    ],
    "lock": null,
    "unit": "/s",
    "magicMin": 0.05,
    "magicMax": 0.1,
    "rareMin": 0.1,
    "rareMax": 0.15,
    "uniqueMin": 0.15,
    "uniqueMax": 0.25,
    "mythicMin": 0.25,
    "mythicMax": 0.35,
    "setMin": 0.25,
    "setMax": 0.35,
    "step": 0.01,
    "d2Suffix": "of Regeneration",
    "desc": "Passive health regeneration per second."
  },
  "fleet": {
    "key": "fleet",
    "name": "Move Speed",
    "stat": "Move Speed %",
    "side": "Suffix",
    "group": "movespeed",
    "slots": [
      "Weapon",
      "Shield",
      "Charm"
    ],
    "lock": null,
    "unit": "%",
    "magicMin": 6,
    "magicMax": 10,
    "rareMin": 10,
    "rareMax": 14,
    "uniqueMin": 18,
    "uniqueMax": 23,
    "mythicMin": 23,
    "mythicMax": 28,
    "setMin": 23,
    "setMax": 28,
    "d2Suffix": "of Haste",
    "desc": "+Movement speed."
  },
  "dashcdr": {
    "key": "dashcdr",
    "name": "Dash Cooldown %",
    "stat": "Dash CDR %",
    "side": "Suffix",
    "group": "dashcdr",
    "slots": [
      "Weapon",
      "Shield",
      "Charm"
    ],
    "lock": null,
    "unit": "%",
    "magicMin": 8,
    "magicMax": 12,
    "rareMin": 12,
    "rareMax": 16,
    "uniqueMin": 16,
    "uniqueMax": 22,
    "mythicMin": 22,
    "mythicMax": 28,
    "setMin": 22,
    "setMax": 28,
    "d2Suffix": "of Striding",
    "desc": "Dash recharges faster."
  },
  "dashcharge": {
    "key": "dashcharge",
    "name": "Extra Dash Charge",
    "stat": "Dash Charges",
    "side": "Suffix",
    "group": "dashcharge",
    "slots": [
      "Weapon",
      "Shield",
      "Charm"
    ],
    "lock": null,
    "unit": "",
    "fixed": 1,
    "minRarity": "Unique",
    "d2Suffix": "of the Gale",
    "desc": "+1 dash charge (Unique+ chase suffix)."
  },
  "iframe": {
    "key": "iframe",
    "name": "Dodge Window",
    "stat": "Dash I-Frames",
    "side": "Suffix",
    "group": "iframe",
    "slots": [
      "Weapon",
      "Shield",
      "Charm"
    ],
    "lock": null,
    "unit": "f",
    "magicMin": 2,
    "magicMax": 3,
    "rareMin": 3,
    "rareMax": 4,
    "uniqueMin": 4,
    "uniqueMax": 6,
    "mythicMin": 6,
    "mythicMax": 8,
    "setMin": 6,
    "setMax": 8,
    "d2Suffix": "of Evasion",
    "desc": "Longer invulnerability window per dash (frames)."
  },
  "dodgeproc": {
    "key": "dodgeproc",
    "name": "On-Dodge Burst %",
    "stat": "Dodge Burst %",
    "side": "Suffix",
    "group": "dodgeproc",
    "slots": [
      "Weapon",
      "Charm"
    ],
    "lock": null,
    "unit": "%",
    "magicMin": 15,
    "magicMax": 20,
    "rareMin": 20,
    "rareMax": 28,
    "uniqueMin": 28,
    "uniqueMax": 38,
    "mythicMin": 38,
    "mythicMax": 50,
    "setMin": 38,
    "setMax": 50,
    "d2Suffix": "of Riposte",
    "desc": "Brief damage spike after dodging."
  },
  "cdr": {
    "key": "cdr",
    "name": "Cooldown Reduction %",
    "stat": "Cooldown Red %",
    "side": "Suffix",
    "group": "cdr",
    "slots": [
      "Weapon",
      "Shield",
      "Charm"
    ],
    "lock": null,
    "unit": "%",
    "magicMin": 5,
    "magicMax": 8,
    "rareMin": 8,
    "rareMax": 12,
    "uniqueMin": 15,
    "uniqueMax": 20,
    "mythicMin": 20,
    "mythicMax": 25,
    "setMin": 20,
    "setMax": 25,
    "d2Suffix": "of Quickening",
    "cap": 50,
    "desc": "Reduces sig, drop-skill & weapon cooldowns (cap 50%)."
  },
  "greedy": {
    "key": "greedy",
    "name": "Magic Find",
    "stat": "Magic Find",
    "side": "Suffix",
    "group": "magicfind",
    "slots": [
      "Weapon",
      "Shield",
      "Charm"
    ],
    "lock": null,
    "unit": " MF",
    "magicMin": 10,
    "magicMax": 20,
    "rareMin": 20,
    "rareMax": 35,
    "uniqueMin": 30,
    "uniqueMax": 50,
    "mythicMin": 40,
    "mythicMax": 60,
    "setMin": 40,
    "setMax": 60,
    "d2Suffix": "of Fortune",
    "desc": "Raises rarity quality of loot drops."
  },
  "goldfind": {
    "key": "goldfind",
    "name": "Gold Find %",
    "stat": "Gold Find %",
    "side": "Suffix",
    "group": "goldfind",
    "slots": [
      "Weapon",
      "Shield",
      "Charm"
    ],
    "lock": null,
    "unit": "%",
    "magicMin": 15,
    "magicMax": 25,
    "rareMin": 25,
    "rareMax": 40,
    "uniqueMin": 40,
    "uniqueMax": 65,
    "mythicMin": 65,
    "mythicMax": 100,
    "setMin": 65,
    "setMax": 100,
    "d2Suffix": "of Greed",
    "desc": "+% extra gold from kills and loot sales."
  },
  "pickup": {
    "key": "pickup",
    "name": "Pickup Radius %",
    "stat": "Pickup Radius %",
    "side": "Suffix",
    "group": "pickup",
    "slots": [
      "Weapon",
      "Shield",
      "Charm"
    ],
    "lock": null,
    "unit": "%",
    "magicMin": 15,
    "magicMax": 25,
    "rareMin": 25,
    "rareMax": 40,
    "uniqueMin": 40,
    "uniqueMax": 60,
    "mythicMin": 60,
    "mythicMax": 85,
    "setMin": 60,
    "setMax": 85,
    "d2Suffix": "of Magnetism",
    "desc": "Vacuums gold and loot drops from farther away."
  },
  "xp": {
    "key": "xp",
    "name": "Experience Gain %",
    "stat": "XP Gain %",
    "side": "Suffix",
    "group": "xp",
    "slots": [
      "Weapon",
      "Shield",
      "Charm"
    ],
    "lock": null,
    "unit": "%",
    "magicMin": 5,
    "magicMax": 8,
    "rareMin": 8,
    "rareMax": 12,
    "uniqueMin": 12,
    "uniqueMax": 18,
    "mythicMin": 18,
    "mythicMax": 25,
    "setMin": 18,
    "setMax": 25,
    "d2Suffix": "of Enlightenment",
    "desc": "+% experience gain."
  },
  "graze": {
    "key": "graze",
    "name": "Graze Gain %",
    "stat": "Graze Charge %",
    "side": "Suffix",
    "group": "graze",
    "slots": [
      "Weapon",
      "Shield",
      "Charm"
    ],
    "lock": null,
    "unit": "%",
    "magicMin": 10,
    "magicMax": 15,
    "rareMin": 15,
    "rareMax": 22,
    "uniqueMin": 22,
    "uniqueMax": 30,
    "mythicMin": 30,
    "mythicMax": 40,
    "setMin": 30,
    "setMax": 40,
    "d2Suffix": "of the Razor",
    "desc": "Enemy shots passing close grant faster skill/meter charge."
  },
  "barrier": {
    "key": "barrier",
    "name": "Barrier",
    "stat": "Barrier Shield",
    "side": "Suffix",
    "group": "barrier",
    "slots": [
      "Weapon",
      "Shield",
      "Charm"
    ],
    "lock": null,
    "unit": "",
    "magicMin": 1,
    "magicMax": 2,
    "rareMin": 2,
    "rareMax": 3,
    "uniqueMin": 3,
    "uniqueMax": 4,
    "mythicMin": 4,
    "mythicMax": 6,
    "setMin": 4,
    "setMax": 6,
    "d2Suffix": "of the Bastion",
    "desc": "Regenerating shield pool out of combat."
  },
  "thorns": {
    "key": "thorns",
    "name": "Thorns %",
    "stat": "Thorns %",
    "side": "Suffix",
    "group": "thorns",
    "slots": [
      "Shield",
      "Charm"
    ],
    "lock": null,
    "unit": "%",
    "magicMin": 10,
    "magicMax": 15,
    "rareMin": 15,
    "rareMax": 22,
    "uniqueMin": 22,
    "uniqueMax": 30,
    "mythicMin": 30,
    "mythicMax": 40,
    "setMin": 30,
    "setMax": 40,
    "d2Suffix": "of Thorns",
    "desc": "Reflects a portion of damage taken back to attackers."
  },
  "aura": {
    "key": "aura",
    "name": "Aura Radius/Power %",
    "stat": "Aura Power %",
    "side": "Suffix",
    "group": "aura",
    "slots": [
      "Weapon",
      "Shield",
      "Charm"
    ],
    "lock": null,
    "unit": "%",
    "magicMin": 10,
    "magicMax": 15,
    "rareMin": 15,
    "rareMax": 20,
    "uniqueMin": 20,
    "uniqueMax": 28,
    "mythicMin": 28,
    "mythicMax": 36,
    "setMin": 28,
    "setMax": 36,
    "d2Suffix": "of Radiance",
    "desc": "Expands aura radius and pulse power."
  },
  "streak": {
    "key": "streak",
    "name": "Kill Streak Damage %",
    "stat": "Kill Streak %",
    "side": "Suffix",
    "group": "streak",
    "slots": [
      "Weapon",
      "Charm"
    ],
    "lock": null,
    "unit": "%",
    "magicMin": 10,
    "magicMax": 15,
    "rareMin": 15,
    "rareMax": 20,
    "uniqueMin": 20,
    "uniqueMax": 28,
    "mythicMin": 28,
    "mythicMax": 36,
    "setMin": 28,
    "setMax": 36,
    "d2Suffix": "of Momentum",
    "desc": "Damage stacks per kill; decays when out of kills."
  },
  "berserk": {
    "key": "berserk",
    "name": "Berserk Damage %",
    "stat": "Low-HP Damage %",
    "side": "Suffix",
    "group": "posture-s",
    "slots": [
      "Weapon",
      "Charm"
    ],
    "lock": null,
    "unit": "%",
    "magicMin": 10,
    "magicMax": 15,
    "rareMin": 15,
    "rareMax": 20,
    "uniqueMin": 20,
    "uniqueMax": 28,
    "mythicMin": 28,
    "mythicMax": 36,
    "setMin": 28,
    "setMax": 36,
    "d2Suffix": "of Fury",
    "desc": "Increased damage at low health."
  },
  "pristine": {
    "key": "pristine",
    "name": "Pristine Damage %",
    "stat": "Full-HP Damage %",
    "side": "Suffix",
    "group": "posture-s",
    "slots": [
      "Weapon",
      "Charm"
    ],
    "lock": null,
    "unit": "%",
    "magicMin": 10,
    "magicMax": 15,
    "rareMin": 15,
    "rareMax": 20,
    "uniqueMin": 20,
    "uniqueMax": 28,
    "mythicMin": 28,
    "mythicMax": 36,
    "setMin": 28,
    "setMax": 36,
    "d2Suffix": "of Perfection",
    "desc": "Increased damage at full health."
  }
};

// Backward-compatible alias for existing Sandbox/Forge/Test imports
export const DIABLO2_TRAITS_METADATA = AFFIX_POOL_59;

export const HARD_CAPS = {
  "critChance": {
    "label": "Crit Chance",
    "cap": "75%",
    "note": "Crits start at 2.0x; Crit Damage affix is uncapped."
  },
  "cooldownReduction": {
    "label": "Cooldown Reduction (CDR)",
    "cap": "50%",
    "note": "Applies to signature spells, drop skills, and auto-weapons."
  },
  "deadlyStrike": {
    "label": "Deadly Strike",
    "cap": "100%",
    "note": "Rolls independently from Crit; both can proc together for 4x+."
  },
  "armor": {
    "label": "Armor Mitigation",
    "cap": "75%",
    "note": "Flat Damage Reduction applies after % armor mitigation."
  }
};

export const FRAME_BREAKPOINTS_60FPS = [
  {
    "weaponType": "Dagger",
    "speedLabel": "Fast (1.30x)",
    "baseFrames": 18,
    "breakpoints": [
      {
        "fireRatePct": 0,
        "frames": 18,
        "attacksPerSec": 3.33
      },
      {
        "fireRatePct": 3,
        "frames": 17,
        "attacksPerSec": 3.53
      },
      {
        "fireRatePct": 10,
        "frames": 16,
        "attacksPerSec": 3.75
      },
      {
        "fireRatePct": 17,
        "frames": 15,
        "attacksPerSec": 4
      },
      {
        "fireRatePct": 25,
        "frames": 14,
        "attacksPerSec": 4.29
      },
      {
        "fireRatePct": 34,
        "frames": 13,
        "attacksPerSec": 4.62
      },
      {
        "fireRatePct": 45,
        "frames": 12,
        "attacksPerSec": 5
      },
      {
        "fireRatePct": 57,
        "frames": 11,
        "attacksPerSec": 5.45
      },
      {
        "fireRatePct": 72,
        "frames": 10,
        "attacksPerSec": 6
      },
      {
        "fireRatePct": 90,
        "frames": 9,
        "attacksPerSec": 6.67
      },
      {
        "fireRatePct": 112,
        "frames": 8,
        "attacksPerSec": 7.5
      },
      {
        "fireRatePct": 141,
        "frames": 7,
        "attacksPerSec": 8.57
      }
    ]
  },
  {
    "weaponType": "Sword",
    "speedLabel": "Medium (1.00x)",
    "baseFrames": 24,
    "breakpoints": [
      {
        "fireRatePct": 0,
        "frames": 24,
        "attacksPerSec": 2.5
      },
      {
        "fireRatePct": 3,
        "frames": 23,
        "attacksPerSec": 2.61
      },
      {
        "fireRatePct": 7,
        "frames": 22,
        "attacksPerSec": 2.73
      },
      {
        "fireRatePct": 12,
        "frames": 21,
        "attacksPerSec": 2.86
      },
      {
        "fireRatePct": 18,
        "frames": 20,
        "attacksPerSec": 3
      },
      {
        "fireRatePct": 24,
        "frames": 19,
        "attacksPerSec": 3.16
      },
      {
        "fireRatePct": 30,
        "frames": 18,
        "attacksPerSec": 3.33
      },
      {
        "fireRatePct": 38,
        "frames": 17,
        "attacksPerSec": 3.53
      },
      {
        "fireRatePct": 46,
        "frames": 16,
        "attacksPerSec": 3.75
      },
      {
        "fireRatePct": 55,
        "frames": 15,
        "attacksPerSec": 4
      },
      {
        "fireRatePct": 66,
        "frames": 14,
        "attacksPerSec": 4.29
      },
      {
        "fireRatePct": 78,
        "frames": 13,
        "attacksPerSec": 4.62
      },
      {
        "fireRatePct": 93,
        "frames": 12,
        "attacksPerSec": 5
      },
      {
        "fireRatePct": 109,
        "frames": 11,
        "attacksPerSec": 5.45
      },
      {
        "fireRatePct": 129,
        "frames": 10,
        "attacksPerSec": 6
      }
    ]
  },
  {
    "weaponType": "Spear",
    "speedLabel": "Medium (1.00x)",
    "baseFrames": 24,
    "breakpoints": [
      {
        "fireRatePct": 0,
        "frames": 24,
        "attacksPerSec": 2.5
      },
      {
        "fireRatePct": 3,
        "frames": 23,
        "attacksPerSec": 2.61
      },
      {
        "fireRatePct": 7,
        "frames": 22,
        "attacksPerSec": 2.73
      },
      {
        "fireRatePct": 12,
        "frames": 21,
        "attacksPerSec": 2.86
      },
      {
        "fireRatePct": 18,
        "frames": 20,
        "attacksPerSec": 3
      },
      {
        "fireRatePct": 24,
        "frames": 19,
        "attacksPerSec": 3.16
      },
      {
        "fireRatePct": 30,
        "frames": 18,
        "attacksPerSec": 3.33
      },
      {
        "fireRatePct": 38,
        "frames": 17,
        "attacksPerSec": 3.53
      },
      {
        "fireRatePct": 46,
        "frames": 16,
        "attacksPerSec": 3.75
      },
      {
        "fireRatePct": 55,
        "frames": 15,
        "attacksPerSec": 4
      },
      {
        "fireRatePct": 66,
        "frames": 14,
        "attacksPerSec": 4.29
      },
      {
        "fireRatePct": 78,
        "frames": 13,
        "attacksPerSec": 4.62
      },
      {
        "fireRatePct": 93,
        "frames": 12,
        "attacksPerSec": 5
      },
      {
        "fireRatePct": 109,
        "frames": 11,
        "attacksPerSec": 5.45
      },
      {
        "fireRatePct": 129,
        "frames": 10,
        "attacksPerSec": 6
      }
    ]
  },
  {
    "weaponType": "Crossbow",
    "speedLabel": "Slow-Med (0.85x)",
    "baseFrames": 28,
    "breakpoints": [
      {
        "fireRatePct": 0,
        "frames": 28,
        "attacksPerSec": 2.14
      },
      {
        "fireRatePct": 2,
        "frames": 27,
        "attacksPerSec": 2.22
      },
      {
        "fireRatePct": 6,
        "frames": 26,
        "attacksPerSec": 2.31
      },
      {
        "fireRatePct": 10,
        "frames": 25,
        "attacksPerSec": 2.4
      },
      {
        "fireRatePct": 15,
        "frames": 24,
        "attacksPerSec": 2.5
      },
      {
        "fireRatePct": 20,
        "frames": 23,
        "attacksPerSec": 2.61
      },
      {
        "fireRatePct": 25,
        "frames": 22,
        "attacksPerSec": 2.73
      },
      {
        "fireRatePct": 31,
        "frames": 21,
        "attacksPerSec": 2.86
      },
      {
        "fireRatePct": 37,
        "frames": 20,
        "attacksPerSec": 3
      },
      {
        "fireRatePct": 44,
        "frames": 19,
        "attacksPerSec": 3.16
      },
      {
        "fireRatePct": 52,
        "frames": 18,
        "attacksPerSec": 3.33
      },
      {
        "fireRatePct": 61,
        "frames": 17,
        "attacksPerSec": 3.53
      },
      {
        "fireRatePct": 70,
        "frames": 16,
        "attacksPerSec": 3.75
      },
      {
        "fireRatePct": 81,
        "frames": 15,
        "attacksPerSec": 4
      },
      {
        "fireRatePct": 94,
        "frames": 14,
        "attacksPerSec": 4.29
      },
      {
        "fireRatePct": 108,
        "frames": 13,
        "attacksPerSec": 4.62
      },
      {
        "fireRatePct": 124,
        "frames": 12,
        "attacksPerSec": 5
      },
      {
        "fireRatePct": 144,
        "frames": 11,
        "attacksPerSec": 5.45
      }
    ]
  },
  {
    "weaponType": "Javelin",
    "speedLabel": "Med-Fast (1.10x)",
    "baseFrames": 22,
    "breakpoints": [
      {
        "fireRatePct": 0,
        "frames": 22,
        "attacksPerSec": 2.73
      },
      {
        "fireRatePct": 3,
        "frames": 21,
        "attacksPerSec": 2.86
      },
      {
        "fireRatePct": 8,
        "frames": 20,
        "attacksPerSec": 3
      },
      {
        "fireRatePct": 13,
        "frames": 19,
        "attacksPerSec": 3.16
      },
      {
        "fireRatePct": 19,
        "frames": 18,
        "attacksPerSec": 3.33
      },
      {
        "fireRatePct": 26,
        "frames": 17,
        "attacksPerSec": 3.53
      },
      {
        "fireRatePct": 34,
        "frames": 16,
        "attacksPerSec": 3.75
      },
      {
        "fireRatePct": 42,
        "frames": 15,
        "attacksPerSec": 4
      },
      {
        "fireRatePct": 52,
        "frames": 14,
        "attacksPerSec": 4.29
      },
      {
        "fireRatePct": 63,
        "frames": 13,
        "attacksPerSec": 4.62
      },
      {
        "fireRatePct": 77,
        "frames": 12,
        "attacksPerSec": 5
      },
      {
        "fireRatePct": 92,
        "frames": 11,
        "attacksPerSec": 5.45
      },
      {
        "fireRatePct": 110,
        "frames": 10,
        "attacksPerSec": 6
      },
      {
        "fireRatePct": 132,
        "frames": 9,
        "attacksPerSec": 6.67
      }
    ]
  },
  {
    "weaponType": "Wand",
    "speedLabel": "Med-Fast (1.10x)",
    "baseFrames": 22,
    "breakpoints": [
      {
        "fireRatePct": 0,
        "frames": 22,
        "attacksPerSec": 2.73
      },
      {
        "fireRatePct": 3,
        "frames": 21,
        "attacksPerSec": 2.86
      },
      {
        "fireRatePct": 8,
        "frames": 20,
        "attacksPerSec": 3
      },
      {
        "fireRatePct": 13,
        "frames": 19,
        "attacksPerSec": 3.16
      },
      {
        "fireRatePct": 19,
        "frames": 18,
        "attacksPerSec": 3.33
      },
      {
        "fireRatePct": 26,
        "frames": 17,
        "attacksPerSec": 3.53
      },
      {
        "fireRatePct": 34,
        "frames": 16,
        "attacksPerSec": 3.75
      },
      {
        "fireRatePct": 42,
        "frames": 15,
        "attacksPerSec": 4
      },
      {
        "fireRatePct": 52,
        "frames": 14,
        "attacksPerSec": 4.29
      },
      {
        "fireRatePct": 63,
        "frames": 13,
        "attacksPerSec": 4.62
      },
      {
        "fireRatePct": 77,
        "frames": 12,
        "attacksPerSec": 5
      },
      {
        "fireRatePct": 92,
        "frames": 11,
        "attacksPerSec": 5.45
      },
      {
        "fireRatePct": 110,
        "frames": 10,
        "attacksPerSec": 6
      },
      {
        "fireRatePct": 132,
        "frames": 9,
        "attacksPerSec": 6.67
      }
    ]
  },
  {
    "weaponType": "Staff",
    "speedLabel": "Slow (0.70x)",
    "baseFrames": 34,
    "breakpoints": [
      {
        "fireRatePct": 0,
        "frames": 34,
        "attacksPerSec": 1.76
      },
      {
        "fireRatePct": 2,
        "frames": 33,
        "attacksPerSec": 1.82
      },
      {
        "fireRatePct": 5,
        "frames": 32,
        "attacksPerSec": 1.88
      },
      {
        "fireRatePct": 8,
        "frames": 31,
        "attacksPerSec": 1.94
      },
      {
        "fireRatePct": 12,
        "frames": 30,
        "attacksPerSec": 2
      },
      {
        "fireRatePct": 16,
        "frames": 29,
        "attacksPerSec": 2.07
      },
      {
        "fireRatePct": 20,
        "frames": 28,
        "attacksPerSec": 2.14
      },
      {
        "fireRatePct": 24,
        "frames": 27,
        "attacksPerSec": 2.22
      },
      {
        "fireRatePct": 29,
        "frames": 26,
        "attacksPerSec": 2.31
      },
      {
        "fireRatePct": 34,
        "frames": 25,
        "attacksPerSec": 2.4
      },
      {
        "fireRatePct": 39,
        "frames": 24,
        "attacksPerSec": 2.5
      },
      {
        "fireRatePct": 45,
        "frames": 23,
        "attacksPerSec": 2.61
      },
      {
        "fireRatePct": 52,
        "frames": 22,
        "attacksPerSec": 2.73
      },
      {
        "fireRatePct": 59,
        "frames": 21,
        "attacksPerSec": 2.86
      },
      {
        "fireRatePct": 66,
        "frames": 20,
        "attacksPerSec": 3
      },
      {
        "fireRatePct": 75,
        "frames": 19,
        "attacksPerSec": 3.16
      },
      {
        "fireRatePct": 84,
        "frames": 18,
        "attacksPerSec": 3.33
      },
      {
        "fireRatePct": 95,
        "frames": 17,
        "attacksPerSec": 3.53
      },
      {
        "fireRatePct": 107,
        "frames": 16,
        "attacksPerSec": 3.75
      },
      {
        "fireRatePct": 120,
        "frames": 15,
        "attacksPerSec": 4
      },
      {
        "fireRatePct": 135,
        "frames": 14,
        "attacksPerSec": 4.29
      }
    ]
  }
];

export const SETS_DEFINITION = {
  "MOONFANG": {
    "name": "Moonfang",
    "active": true,
    "bonus2pc": "+15% projectile speed",
    "bonus3pc": "WEREWOLF (+30% armor, +25% projectile speed, +2 pierce)",
    "items": [
      "Fang of the Moon",
      "Moonstone Collar",
      "Pelt of Night"
    ]
  },
  "SUNFIRE": {
    "name": "Sunfire",
    "active": true,
    "bonus2pc": "+60 pyro",
    "bonus3pc": "SUNFIRE FORM (fire always active, +15% AoE, burn stacks)",
    "items": [
      "Ashen Aegis",
      "Cinder Blade",
      "Ember Pendant"
    ]
  },
  "FROSTBOUND": {
    "name": "Frostbound",
    "active": true,
    "bonus2pc": "+60 frost",
    "bonus3pc": "ICE FORM (frost always active, +1 max HP, enemies shatter)",
    "items": [
      "Frostbound Blade",
      "Glacial Aegis",
      "Winter's Heart"
    ]
  },
  "VENOM": {
    "name": "Venom",
    "active": true,
    "bonus2pc": "+1 pierce",
    "bonus3pc": "SWARM FORM (swarm attacks, +25% move speed, poison spreads)",
    "items": [
      "Swarm Carapace",
      "Swarmheart",
      "Venomfang"
    ]
  },
  "TEMPEST": {
    "name": "Tempest",
    "active": true,
    "bonus2pc": "+15% projectile speed",
    "bonus3pc": "TEMPEST FORM (+20% projectile speed, +15% AoE, chain lightning)",
    "items": [
      "Tempest Aegis",
      "Tempest Blade",
      "Tempest Heart"
    ]
  },
  "VOID": {
    "name": "Void",
    "active": true,
    "bonus2pc": "+1 max HP",
    "bonus3pc": "VOID FORM (+10% armor, heal on kill)",
    "items": [
      "Void Aegis",
      "Void Blade",
      "Voidheart"
    ]
  },
  "STARWEAVER": {
    "name": "Starweaver",
    "active": false,
    "bonus2pc": "+18% projectile speed",
    "bonus3pc": "STAR FORM (+1 bounce, +25% projectile speed, +25% crit dmg)",
    "items": [
      "Star Pendant",
      "Star Shield",
      "Star Wand"
    ]
  },
  "STORMCALLER": {
    "name": "Stormcaller",
    "active": false,
    "bonus2pc": "+15% AoE",
    "bonus3pc": "STORM FORM (AoE +25%, chain lightning)",
    "items": [
      "Storm Pendant",
      "Storm Shield",
      "Storm Staff"
    ]
  },
  "DRAGONLANCE": {
    "name": "Dragonlance",
    "active": false,
    "bonus2pc": "+1 pierce",
    "bonus3pc": "DRAGON FORM (pierce +2)",
    "items": [
      "Dragon Lance",
      "Dragon Pendant",
      "Dragon Shield"
    ]
  },
  "THUNDERBOLT": {
    "name": "Thunderbolt",
    "active": false,
    "bonus2pc": "+15% projectile speed",
    "bonus3pc": "THUNDER FORM (+30% projectile speed, +15% fire rate)",
    "items": [
      "Thunder Pendant",
      "Thunder Shield",
      "Thunderbolt"
    ]
  },
  "DEADEYE": {
    "name": "Deadeye",
    "active": false,
    "bonus2pc": "+15% crit chance",
    "bonus3pc": "DEADEYE FORM (+2 pierce, +35% crit damage, +20% projectile speed)",
    "items": [
      "Deadeye",
      "Deadeye Pendant",
      "Deadeye Shield"
    ]
  },
  "AEGIS": {
    "name": "Aegis",
    "active": false,
    "bonus2pc": "+15% armor",
    "bonus3pc": "AEGIS FORM (+40% armor, +1 max HP)",
    "items": [
      "Aegis Blade",
      "Aegis Pendant",
      "Aegis Shield"
    ]
  },
  "CROWN": {
    "name": "Crown",
    "active": false,
    "bonus2pc": "+10 MF, +25% Gold Find",
    "bonus3pc": "CROWN FORM (+25 MF, +50% Gold Find, +1 max HP)",
    "items": [
      "Crown Blade",
      "Crown Jewel",
      "Crown Shield"
    ]
  }
};

export const MASTER_233_ITEMS_CATALOG = [
  {
    "id": "abysspearl",
    "name": "Abyss Pearl",
    "rarity": "Unique",
    "type": "Charm",
    "slot": "neck",
    "element": "void",
    "set": null,
    "baseStat": "Utility Base · Implicit: +10–20 MF Magic Find",
    "legacyBaseStat": "Max HP +2–4",
    "traits": [
      "sturdy",
      "iron",
      "lok",
      "voidt"
    ],
    "specialSpell": {
      "name": "ABYSSAL PEARL",
      "key": "abyssalpearl",
      "pattern": "ring",
      "cooldown": "600f / 10s",
      "desc": "ABYSSAL PEARL (signature spell (periodic auto-cast)), ring pattern, every 10s; range 220px"
    },
    "lore": "It glows with light that never was. The deep keeps its own counsel.",
    "prefixes": [
      "voidt"
    ],
    "suffixes": [
      "sturdy",
      "iron",
      "lok"
    ]
  },
  {
    "id": "baronsgoblet",
    "name": "Baron's Goblet",
    "rarity": "Unique",
    "type": "Charm",
    "slot": "neck",
    "element": "physical",
    "set": null,
    "baseStat": "Utility Base · Implicit: +10–20 MF Magic Find",
    "legacyBaseStat": "Magic Find +12–19%",
    "traits": [
      "greedy",
      "goldfind",
      "iron",
      "heavy"
    ],
    "specialSpell": {
      "name": "GOBLET SHOT",
      "key": "gobletshot",
      "pattern": "arc",
      "cooldown": "600f / 10s",
      "desc": "GOBLET SHOT (signature spell (periodic auto-cast)), arc pattern, every 10s"
    },
    "lore": "He drank to every victory. The cup outlasted them all.",
    "prefixes": [
      "heavy"
    ],
    "suffixes": [
      "greedy",
      "goldfind",
      "iron"
    ]
  },
  {
    "id": "captainscompass",
    "name": "Captain's Compass",
    "rarity": "Unique",
    "type": "Charm",
    "slot": "neck",
    "element": "physical",
    "set": null,
    "baseStat": "Utility Base · Implicit: +10–20 MF Magic Find",
    "legacyBaseStat": "Max HP +1–3",
    "traits": [
      "sturdy",
      "greedy",
      "sigdmg",
      "iron"
    ],
    "specialSpell": {
      "name": "CANNON BARRAGE",
      "key": "cannonbarrage",
      "pattern": "passive",
      "cooldown": "900f / 15s",
      "desc": "CANNON BARRAGE (signature spell (periodic auto-cast)), every 15s. Missile barrage: telegraphed target circles, then cannon missiles land. One of the three original signature spells — implemented in its own cast function, so no pattern field in the spell table"
    },
    "lore": "It points to treasure. Or trouble. The captain never learned the difference.",
    "prefixes": [
      "sigdmg"
    ],
    "suffixes": [
      "sturdy",
      "greedy",
      "iron"
    ]
  },
  {
    "id": "cindercrown",
    "name": "Cinder Crown",
    "rarity": "Unique",
    "type": "Charm",
    "slot": "neck",
    "element": "fire",
    "set": null,
    "baseStat": "Utility Base · Implicit: +10–20 MF Magic Find",
    "legacyBaseStat": "Max HP +1–3",
    "traits": [
      "fireA",
      "sturdy",
      "iron",
      "aura"
    ],
    "specialSpell": {
      "name": "HOLY FIRE AURA",
      "key": "holyfire",
      "pattern": "passive",
      "cooldown": "passive",
      "desc": "HOLY FIRE AURA (item effect (not a periodic signature spell)). Always-on aura while equipped: enemies within 120px take damage every 60 frames (1s)"
    },
    "lore": "Lina Reverse's crown. Warm to the touch, forever.",
    "prefixes": [
      "fireA"
    ],
    "suffixes": [
      "sturdy",
      "iron",
      "aura"
    ]
  },
  {
    "id": "colossusbelt",
    "name": "Colossus Belt",
    "rarity": "Unique",
    "type": "Charm",
    "slot": "neck",
    "element": "physical",
    "set": null,
    "baseStat": "Utility Base · Implicit: +10–20 MF Magic Find",
    "legacyBaseStat": "Max HP +2–4",
    "traits": [
      "sturdy",
      "iron",
      "berserk",
      "mend"
    ],
    "specialSpell": {
      "name": "UNSTOPPABLE",
      "key": "unstoppable",
      "pattern": "passive",
      "cooldown": "1200f / 20s",
      "desc": "UNSTOPPABLE (signature spell (periodic auto-cast)), every 20s. Buff spell: Unstoppable for 300 frames (5s) — immune to knockback while active"
    },
    "lore": "It held up the sky for a giant. It barely holds your trousers.",
    "prefixes": [],
    "suffixes": [
      "sturdy",
      "iron",
      "berserk",
      "mend"
    ]
  },
  {
    "id": "deadeyelens",
    "name": "Deadeye Lens",
    "rarity": "Unique",
    "type": "Charm",
    "slot": "neck",
    "element": "physical",
    "set": null,
    "baseStat": "Utility Base · Implicit: +10–20 MF Magic Find",
    "legacyBaseStat": "Max HP +1–3",
    "traits": [
      "precise",
      "dodgeproc",
      "swift",
      "greedy"
    ],
    "specialSpell": {
      "name": "DEADEYE MARK",
      "key": "lensmark",
      "pattern": "piercing",
      "cooldown": "600f / 10s",
      "desc": "DEADEYE MARK (signature spell (periodic auto-cast)), piercing pattern, every 10s"
    },
    "lore": "It sees the one weak spot. Imogen's. Everything else is scenery.",
    "prefixes": [
      "precise",
      "swift"
    ],
    "suffixes": [
      "dodgeproc",
      "greedy"
    ]
  },
  {
    "id": "doublebarrelcharm",
    "name": "Double-Barrel Charm",
    "rarity": "Unique",
    "type": "Charm",
    "slot": "neck",
    "element": "physical",
    "set": null,
    "baseStat": "Utility Base · Implicit: +10–20 MF Magic Find",
    "legacyBaseStat": "Max HP +1–3",
    "traits": [
      "swift",
      "greedy",
      "dashcdr",
      "dodgeproc"
    ],
    "specialSpell": {
      "name": "DOUBLE BARREL",
      "key": "doublebarrel",
      "pattern": "fan x2",
      "cooldown": "600f / 10s",
      "desc": "DOUBLE BARREL (signature spell (periodic auto-cast)), fan x2 pattern, every 10s"
    },
    "lore": "Two barrels. Twice the luck. Warden Hart's. He needed it.",
    "prefixes": [
      "swift"
    ],
    "suffixes": [
      "greedy",
      "dashcdr",
      "dodgeproc"
    ]
  },
  {
    "id": "emberheartpendant",
    "name": "Emberheart Pendant",
    "rarity": "Unique",
    "type": "Charm",
    "slot": "neck",
    "element": "fire",
    "set": null,
    "baseStat": "Utility Base · Implicit: +10–20 MF Magic Find",
    "legacyBaseStat": "Max HP +1–3",
    "traits": [
      "fireA",
      "heavy",
      "sturdy",
      "skilllvl"
    ],
    "specialSpell": {
      "name": "EMBERHEART",
      "key": "emberheart",
      "pattern": "single",
      "cooldown": "600f / 10s",
      "desc": "EMBERHEART (signature spell (periodic auto-cast)), single pattern, every 10s"
    },
    "lore": "A coal that never goes out. Lina's first ember. She kept it.",
    "prefixes": [
      "fireA",
      "heavy",
      "skilllvl"
    ],
    "suffixes": [
      "sturdy"
    ]
  },
  {
    "id": "fedora",
    "name": "Fedora",
    "rarity": "Unique",
    "type": "Charm",
    "slot": "neck",
    "element": "physical",
    "set": null,
    "baseStat": "Utility Base · Implicit: +10–20 MF Magic Find",
    "legacyBaseStat": "Max HP +1–3",
    "traits": [
      "sturdy",
      "iframe",
      "fleet",
      "iron"
    ],
    "specialSpell": {
      "name": "WHIP CRACK",
      "key": "whipcrack",
      "pattern": "fan x7",
      "cooldown": "600f / 10s",
      "desc": "WHIP CRACK (signature spell (periodic auto-cast)), fan x7 pattern, every 10s"
    },
    "lore": "It has seen every trap. It tipped itself to none of them.",
    "prefixes": [],
    "suffixes": [
      "sturdy",
      "iframe",
      "fleet",
      "iron"
    ]
  },
  {
    "id": "furnacecore",
    "name": "Furnace Core",
    "rarity": "Unique",
    "type": "Charm",
    "slot": "neck",
    "element": "fire",
    "set": null,
    "baseStat": "Utility Base · Implicit: +10–20 MF Magic Find",
    "legacyBaseStat": "Max HP +1–3",
    "traits": [
      "fireA",
      "sturdy",
      "iron",
      "sigdmg"
    ],
    "specialSpell": {
      "name": "FURNACE BLAST",
      "key": "furnaceblast",
      "pattern": "single",
      "cooldown": "600f / 10s",
      "desc": "FURNACE BLAST (signature spell (periodic auto-cast)), single pattern, every 10s"
    },
    "lore": "The heart of the machine. It burns coal and grudges.",
    "prefixes": [
      "fireA",
      "sigdmg"
    ],
    "suffixes": [
      "sturdy",
      "iron"
    ]
  },
  {
    "id": "glacierpendant",
    "name": "Glacier Pendant",
    "rarity": "Unique",
    "type": "Charm",
    "slot": "neck",
    "element": "ice",
    "set": null,
    "baseStat": "Utility Base · Implicit: +10–20 MF Magic Find",
    "legacyBaseStat": "Max HP +1–3",
    "traits": [
      "frostB",
      "skilllvl",
      "sturdy",
      "fleet"
    ],
    "specialSpell": {
      "name": "GLACIER SHARD",
      "key": "glaciershard",
      "pattern": "single",
      "cooldown": "600f / 10s",
      "desc": "GLACIER SHARD (signature spell (periodic auto-cast)), single pattern, every 10s"
    },
    "lore": "Cold that waited ten thousand years. It can wait for you.",
    "prefixes": [
      "frostB",
      "skilllvl"
    ],
    "suffixes": [
      "sturdy",
      "fleet"
    ]
  },
  {
    "id": "idol",
    "name": "Golden Idol",
    "rarity": "Unique",
    "type": "Charm",
    "slot": "neck",
    "element": "physical",
    "set": null,
    "baseStat": "Utility Base · Implicit: +10–20 MF Magic Find",
    "legacyBaseStat": "Magic Find +16–25%",
    "traits": [
      "greedy",
      "goldfind",
      "heavy",
      "iron"
    ],
    "specialSpell": {
      "name": "BOULDER RUN",
      "key": "boulderrun",
      "pattern": "roamer",
      "cooldown": "600f / 10s",
      "desc": "BOULDER RUN (signature spell (periodic auto-cast)), roamer pattern, every 10s"
    },
    "lore": "Worth the boulder. She says. The boulder disagrees.",
    "prefixes": [
      "heavy"
    ],
    "suffixes": [
      "greedy",
      "goldfind",
      "iron"
    ]
  },
  {
    "id": "goldenpeel",
    "name": "Golden Peel",
    "rarity": "Unique",
    "type": "Charm",
    "slot": "neck",
    "element": "physical",
    "set": null,
    "baseStat": "Utility Base · Implicit: +10–20 MF Magic Find",
    "legacyBaseStat": "Max HP +2–4; Magic Find +16–25%",
    "traits": [
      "sturdy",
      "greedy",
      "pickup",
      "goldfind"
    ],
    "specialSpell": {
      "name": "CHANCE TO CAST METEOR",
      "key": "meteorcast",
      "pattern": "passive",
      "cooldown": "passive",
      "desc": "CHANCE TO CAST METEOR (item effect (not a periodic signature spell)). On kill: 25% chance to cast Meteor on the kill spot (boss kills included)"
    },
    "lore": "The Banana Queen's peel. Royalty is slippery.",
    "prefixes": [],
    "suffixes": [
      "sturdy",
      "greedy",
      "pickup",
      "goldfind"
    ]
  },
  {
    "id": "gumball",
    "name": "Gumball",
    "rarity": "Unique",
    "type": "Charm",
    "slot": "neck",
    "element": "physical",
    "set": null,
    "baseStat": "Utility Base · Implicit: +10–20 MF Magic Find",
    "legacyBaseStat": "Max HP +1–3",
    "traits": [
      "sturdy",
      "greedy",
      "fleet",
      "mend"
    ],
    "specialSpell": {
      "name": "SUGAR CRYSTALS",
      "key": "sugarcrystals",
      "pattern": "fan x4",
      "cooldown": "600f / 10s",
      "desc": "SUGAR CRYSTALS (signature spell (periodic auto-cast)), fan x4 pattern, every 10s"
    },
    "lore": "Chewed by the Sugar Witch herself. She blew a bubble the size of the Hole.",
    "prefixes": [],
    "suffixes": [
      "sturdy",
      "greedy",
      "fleet",
      "mend"
    ]
  },
  {
    "id": "hollowkey",
    "name": "Hollow Key",
    "rarity": "Unique",
    "type": "Charm",
    "slot": "neck",
    "element": "physical",
    "set": null,
    "baseStat": "Utility Base · Implicit: +10–20 MF Magic Find",
    "legacyBaseStat": "Max HP +1–3",
    "traits": [
      "sturdy",
      "xp",
      "fleet",
      "greedy"
    ],
    "specialSpell": {
      "name": "HOLLOW UNLOCK",
      "key": "hollowunlock",
      "pattern": "single",
      "cooldown": "540f / 9s",
      "desc": "HOLLOW UNLOCK (signature spell (periodic auto-cast)), single pattern, every 9s; range 380px"
    },
    "lore": "Not a key. A tooth. The Hollow sheds them.",
    "prefixes": [],
    "suffixes": [
      "sturdy",
      "xp",
      "fleet",
      "greedy"
    ]
  },
  {
    "id": "honeycomb",
    "name": "Honeycomb",
    "rarity": "Unique",
    "type": "Charm",
    "slot": "neck",
    "element": "physical",
    "set": null,
    "baseStat": "Utility Base · Implicit: +10–20 MF Magic Find",
    "legacyBaseStat": "Max HP +1–3",
    "traits": [
      "sturdy",
      "greedy",
      "loh",
      "pickup"
    ],
    "specialSpell": {
      "name": "HONEY SHOT",
      "key": "honeyshot",
      "pattern": "single",
      "cooldown": "600f / 10s",
      "desc": "HONEY SHOT (signature spell (periodic auto-cast)), single pattern, every 10s"
    },
    "lore": "From the hive behind the throne. The bees objected.",
    "prefixes": [],
    "suffixes": [
      "sturdy",
      "greedy",
      "loh",
      "pickup"
    ]
  },
  {
    "id": "hourglasspendant",
    "name": "Hourglass Pendant",
    "rarity": "Unique",
    "type": "Charm",
    "slot": "neck",
    "element": "physical",
    "set": null,
    "baseStat": "Utility Base · Implicit: +10–20 MF Magic Find",
    "legacyBaseStat": "Max HP +1–3",
    "traits": [
      "cdr",
      "quick",
      "dashcharge",
      "greedy"
    ],
    "specialSpell": {
      "name": "HOURGLASS",
      "key": "hourglass",
      "pattern": "single",
      "cooldown": "600f / 10s",
      "desc": "HOURGLASS (signature spell (periodic auto-cast)), single pattern, every 10s"
    },
    "lore": "The sand falls faster when you wear it. The Oracle's joke.",
    "prefixes": [
      "quick"
    ],
    "suffixes": [
      "cdr",
      "dashcharge",
      "greedy"
    ]
  },
  {
    "id": "inkwell",
    "name": "Inkwell of Endings",
    "rarity": "Unique",
    "type": "Charm",
    "slot": "neck",
    "element": "ice",
    "set": null,
    "baseStat": "Utility Base · Implicit: +10–20 MF Magic Find",
    "legacyBaseStat": "Max HP +1–3",
    "traits": [
      "sturdy",
      "droplvl",
      "frostA",
      "greedy"
    ],
    "specialSpell": {
      "name": "INK BLOT",
      "key": "inkblot",
      "pattern": "arc",
      "cooldown": "600f / 10s",
      "desc": "INK BLOT (signature spell (periodic auto-cast)), arc pattern, every 10s; range 350px"
    },
    "lore": "Every story ends in ink. Hers ended mid-sentence.",
    "prefixes": [
      "droplvl",
      "frostA"
    ],
    "suffixes": [
      "sturdy",
      "greedy"
    ]
  },
  {
    "id": "keyward",
    "name": "Key Ward",
    "rarity": "Unique",
    "type": "Charm",
    "slot": "neck",
    "element": "physical",
    "set": null,
    "baseStat": "Utility Base · Implicit: +10–20 MF Magic Find",
    "legacyBaseStat": "Max HP +1–3",
    "traits": [
      "sturdy",
      "xp",
      "fleet",
      "greedy"
    ],
    "specialSpell": {
      "name": "WARD SEAL",
      "key": "wardseal",
      "pattern": "ring",
      "cooldown": "600f / 10s",
      "desc": "WARD SEAL (signature spell (periodic auto-cast)), ring pattern, every 10s; range 220px"
    },
    "lore": "The last warden's key. It never turned. He wouldn't let it.",
    "prefixes": [],
    "suffixes": [
      "sturdy",
      "xp",
      "fleet",
      "greedy"
    ]
  },
  {
    "id": "nightweave",
    "name": "Nightweave",
    "rarity": "Unique",
    "type": "Charm",
    "slot": "neck",
    "element": "void",
    "set": null,
    "baseStat": "Utility Base · Implicit: +10–20 MF Magic Find",
    "legacyBaseStat": "Max HP +1–3",
    "traits": [
      "sturdy",
      "fleet",
      "voidt",
      "ailment"
    ],
    "specialSpell": {
      "name": "NIGHT BOLT",
      "key": "nightbolt",
      "pattern": "single",
      "cooldown": "600f / 10s",
      "desc": "NIGHT BOLT (signature spell (periodic auto-cast)), single pattern, every 10s"
    },
    "lore": "Woven from the night sky. It smells like cold.",
    "prefixes": [
      "voidt",
      "ailment"
    ],
    "suffixes": [
      "sturdy",
      "fleet"
    ]
  },
  {
    "id": "nullcharm",
    "name": "Null Charm",
    "rarity": "Unique",
    "type": "Charm",
    "slot": "neck",
    "element": "void",
    "set": null,
    "baseStat": "Utility Base · Implicit: +10–20 MF Magic Find",
    "legacyBaseStat": "Max HP +1–3",
    "traits": [
      "voidt",
      "precise",
      "pen",
      "greedy"
    ],
    "specialSpell": {
      "name": "NULL BOLT",
      "key": "nullbolt",
      "pattern": "single",
      "cooldown": "600f / 10s",
      "desc": "NULL BOLT (signature spell (periodic auto-cast)), single pattern, every 10s"
    },
    "lore": "It cancels everything it touches. Including doubt. Especially doubt.",
    "prefixes": [
      "voidt",
      "precise",
      "pen"
    ],
    "suffixes": [
      "greedy"
    ]
  },
  {
    "id": "oraclegear",
    "name": "Oracle Gear",
    "rarity": "Unique",
    "type": "Charm",
    "slot": "neck",
    "element": "physical",
    "set": null,
    "baseStat": "Utility Base · Implicit: +10–20 MF Magic Find",
    "legacyBaseStat": "Fire Rate +8–12%",
    "traits": [
      "droplvl",
      "quick",
      "pickup",
      "cdr"
    ],
    "specialSpell": {
      "name": "GEAR SHOT",
      "key": "gearshot",
      "pattern": "single",
      "cooldown": "600f / 10s",
      "desc": "GEAR SHOT (signature spell (periodic auto-cast)), single pattern, every 10s"
    },
    "lore": "A gear that turns before it is wound. The Oracle never explained.",
    "prefixes": [
      "droplvl",
      "quick"
    ],
    "suffixes": [
      "pickup",
      "cdr"
    ]
  },
  {
    "id": "porkcrown",
    "name": "Pork Crown",
    "rarity": "Unique",
    "type": "Charm",
    "slot": "neck",
    "element": "physical",
    "set": null,
    "baseStat": "Utility Base · Implicit: +10–20 MF Magic Find",
    "legacyBaseStat": "Max HP +1–3",
    "traits": [
      "sturdy",
      "greedy",
      "goldfind",
      "pickup"
    ],
    "specialSpell": {
      "name": "ONE GIANT PIG",
      "key": "giantpig",
      "pattern": "passive",
      "cooldown": "passive",
      "desc": "ONE GIANT PIG (item effect (not a periodic signature spell)). Periodic, every 900 frames (15s): one giant pig charges/spirals for about 4.5s, damaging what it hits"
    },
    "lore": "The Pork King's crown. It fits. That's the worst part.",
    "prefixes": [],
    "suffixes": [
      "sturdy",
      "greedy",
      "goldfind",
      "pickup"
    ]
  },
  {
    "id": "prismcharm",
    "name": "Prism Charm",
    "rarity": "Unique",
    "type": "Charm",
    "slot": "neck",
    "element": "physical",
    "set": null,
    "baseStat": "Utility Base · Implicit: +10–20 MF Magic Find",
    "legacyBaseStat": "Max HP +1–3",
    "traits": [
      "heavy",
      "dashcdr",
      "xp",
      "pristine"
    ],
    "specialSpell": {
      "name": "PRISM SPLIT",
      "key": "prismsplit",
      "pattern": "fan x3",
      "cooldown": "600f / 10s",
      "desc": "PRISM SPLIT (signature spell (periodic auto-cast)), fan x3 pattern, every 10s"
    },
    "lore": "One beam in. A fan out. The Warden's spare eye.",
    "prefixes": [
      "heavy"
    ],
    "suffixes": [
      "dashcdr",
      "xp",
      "pristine"
    ]
  },
  {
    "id": "roninscode",
    "name": "Ronin's Code",
    "rarity": "Unique",
    "type": "Charm",
    "slot": "neck",
    "element": "physical",
    "set": null,
    "baseStat": "Utility Base · Implicit: +10–20 MF Magic Find",
    "legacyBaseStat": "Max HP +1–3",
    "traits": [
      "sturdy",
      "swift",
      "dashcharge",
      "dodgeproc"
    ],
    "specialSpell": {
      "name": "CODE SLASH",
      "key": "codeslash",
      "pattern": "single",
      "cooldown": "600f / 10s",
      "desc": "CODE SLASH (signature spell (periodic auto-cast)), single pattern, every 10s"
    },
    "lore": "Seven rules. He broke the eighth: survive.",
    "prefixes": [
      "swift"
    ],
    "suffixes": [
      "sturdy",
      "dashcharge",
      "dodgeproc"
    ]
  },
  {
    "id": "seedpouch",
    "name": "Seed Pouch",
    "rarity": "Unique",
    "type": "Charm",
    "slot": "neck",
    "element": "physical",
    "set": null,
    "baseStat": "Utility Base · Implicit: +10–20 MF Magic Find",
    "legacyBaseStat": "Magic Find +12–19%",
    "traits": [
      "greedy",
      "pickup",
      "mend",
      "sturdy"
    ],
    "specialSpell": {
      "name": "BRIAR BLOOM",
      "key": "briarbloom",
      "pattern": "burst",
      "cooldown": "600f / 10s",
      "desc": "BRIAR BLOOM (signature spell (periodic auto-cast)), burst pattern, every 10s; range 320px"
    },
    "lore": "Plant one. Get a forest. The forest remembers being planted.",
    "prefixes": [],
    "suffixes": [
      "greedy",
      "pickup",
      "mend",
      "sturdy"
    ]
  },
  {
    "id": "silencingveil",
    "name": "Silencing Veil",
    "rarity": "Unique",
    "type": "Charm",
    "slot": "neck",
    "element": "void",
    "set": null,
    "baseStat": "Utility Base · Implicit: +10–20 MF Magic Find",
    "legacyBaseStat": "Max HP +1–3",
    "traits": [
      "voidt",
      "eledmg",
      "ailment",
      "greedy"
    ],
    "specialSpell": {
      "name": "SILENCING VEIL",
      "key": "silencingveil",
      "pattern": "ring",
      "cooldown": "600f / 10s",
      "desc": "SILENCING VEIL (signature spell (periodic auto-cast)), ring pattern, every 10s"
    },
    "lore": "Spells die beneath it. The Librarian's bookmark for loud pages.",
    "prefixes": [
      "voidt",
      "eledmg",
      "ailment"
    ],
    "suffixes": [
      "greedy"
    ]
  },
  {
    "id": "stormeye",
    "name": "Storm Eye",
    "rarity": "Unique",
    "type": "Charm",
    "slot": "neck",
    "element": "lightning",
    "set": null,
    "baseStat": "Utility Base · Implicit: +10–20 MF Magic Find",
    "legacyBaseStat": "Max HP +1–3",
    "traits": [
      "shock",
      "sigdmg",
      "eledmg",
      "swift"
    ],
    "specialSpell": {
      "name": "STORM EYE",
      "key": "stormeye",
      "pattern": "bounce",
      "cooldown": "600f / 10s",
      "desc": "STORM EYE (signature spell (periodic auto-cast)), ricochet bounce pattern, every 10s"
    },
    "lore": "The calm in the center. Maren's eye. It watched the storm.",
    "prefixes": [
      "shock",
      "sigdmg",
      "eledmg",
      "swift"
    ],
    "suffixes": []
  },
  {
    "id": "thorncrown",
    "name": "Thorn Crown",
    "rarity": "Unique",
    "type": "Charm",
    "slot": "neck",
    "element": "physical",
    "set": null,
    "baseStat": "Utility Base · Implicit: +10–20 MF Magic Find",
    "legacyBaseStat": "Max HP +1–3",
    "traits": [
      "sturdy",
      "fleet",
      "thorns",
      "quick"
    ],
    "specialSpell": {
      "name": "THORN SHOT",
      "key": "thornshot",
      "pattern": "piercing",
      "cooldown": "600f / 10s",
      "desc": "THORN SHOT (signature spell (periodic auto-cast)), piercing pattern, every 10s"
    },
    "lore": "Every rose has its price. His was the whole garden.",
    "prefixes": [
      "quick"
    ],
    "suffixes": [
      "sturdy",
      "fleet",
      "thorns"
    ]
  },
  {
    "id": "thunderheartpendant",
    "name": "Thunderheart Pendant",
    "rarity": "Unique",
    "type": "Charm",
    "slot": "neck",
    "element": "lightning",
    "set": null,
    "baseStat": "Utility Base · Implicit: +10–20 MF Magic Find",
    "legacyBaseStat": "Max HP +1–3",
    "traits": [
      "shock",
      "skilllvl",
      "quick",
      "greedy"
    ],
    "specialSpell": {
      "name": "THUNDERHEART",
      "key": "thunderheart",
      "pattern": "single",
      "cooldown": "600f / 10s",
      "desc": "THUNDERHEART (signature spell (periodic auto-cast)), single pattern, every 10s"
    },
    "lore": "It beats with the storm. Maren's heart, some say.",
    "prefixes": [
      "shock",
      "skilllvl",
      "quick"
    ],
    "suffixes": [
      "greedy"
    ]
  },
  {
    "id": "timepiece",
    "name": "Timepiece",
    "rarity": "Unique",
    "type": "Charm",
    "slot": "neck",
    "element": "physical",
    "set": null,
    "baseStat": "Utility Base · Implicit: +10–20 MF Magic Find",
    "legacyBaseStat": "Max HP +1–3",
    "traits": [
      "sturdy",
      "dashcharge",
      "greedy",
      "cdr"
    ],
    "specialSpell": {
      "name": "TIME SHARD",
      "key": "timeshard",
      "pattern": "fan x3",
      "cooldown": "600f / 10s",
      "desc": "TIME SHARD (signature spell (periodic auto-cast)), fan x3 pattern, every 10s"
    },
    "lore": "It ticks backward. The Oracle called it 'early.",
    "prefixes": [],
    "suffixes": [
      "sturdy",
      "dashcharge",
      "greedy",
      "cdr"
    ]
  },
  {
    "id": "toxinpendant",
    "name": "Toxin Pendant",
    "rarity": "Unique",
    "type": "Charm",
    "slot": "neck",
    "element": "poison",
    "set": null,
    "baseStat": "Utility Base · Implicit: +10–20 MF Magic Find",
    "legacyBaseStat": "Max HP +1–3",
    "traits": [
      "venom",
      "vamp",
      "sturdy",
      "ailment"
    ],
    "specialSpell": {
      "name": "TOXIN BOLT",
      "key": "toxinbolt",
      "pattern": "single",
      "cooldown": "540f / 9s",
      "desc": "TOXIN BOLT (signature spell (periodic auto-cast)), single pattern, every 9s"
    },
    "lore": "A drop of venom, sealed in glass. The glass sweats. So will you.",
    "prefixes": [
      "venom",
      "ailment"
    ],
    "suffixes": [
      "vamp",
      "sturdy"
    ]
  },
  {
    "id": "wardenlens",
    "name": "Warden Lens",
    "rarity": "Unique",
    "type": "Charm",
    "slot": "neck",
    "element": "ice",
    "set": null,
    "baseStat": "Utility Base · Implicit: +10–20 MF Magic Find",
    "legacyBaseStat": "Max HP +1–3",
    "traits": [
      "sturdy",
      "xp",
      "frostA",
      "precise"
    ],
    "specialSpell": {
      "name": "PRISM GAZE",
      "key": "prismgaze",
      "pattern": "fan",
      "cooldown": "540f / 9s",
      "desc": "PRISM GAZE (signature spell (periodic auto-cast)), fan x3 pattern, every 9s; range 340px"
    },
    "lore": "See every facet. Including your own. Especially your own.",
    "prefixes": [
      "frostA",
      "precise"
    ],
    "suffixes": [
      "sturdy",
      "xp"
    ]
  },
  {
    "id": "wobbleflask",
    "name": "Wobble Flask",
    "rarity": "Unique",
    "type": "Charm",
    "slot": "neck",
    "element": "physical",
    "set": null,
    "baseStat": "Utility Base · Implicit: +10–20 MF Magic Find",
    "legacyBaseStat": "Max HP +1–3",
    "traits": [
      "sturdy",
      "greedy",
      "mend",
      "fleet"
    ],
    "specialSpell": {
      "name": "NOBLE STUMBLE",
      "key": "noblestumble",
      "pattern": "burst2 x12",
      "cooldown": "600f / 10s",
      "desc": "NOBLE STUMBLE (signature spell (periodic auto-cast)), burst2 x12 pattern, every 10s"
    },
    "lore": "Never empty. Never full. Like his promises.",
    "prefixes": [],
    "suffixes": [
      "sturdy",
      "greedy",
      "mend",
      "fleet"
    ]
  },
  {
    "id": "bonebow",
    "name": "Bone Bow",
    "rarity": "Unique",
    "type": "Crossbow",
    "slot": "hand",
    "element": "physical",
    "set": null,
    "baseStat": "11–18 Dmg (0.85x) · Implicit: +1 Pierce",
    "legacyBaseStat": "Fire Rate +8–12%",
    "traits": [
      "heavy",
      "wounds",
      "sturdy",
      "pierce"
    ],
    "specialSpell": {
      "name": "BONE SUMMON",
      "key": "bonesummonarcher",
      "pattern": "summon x1",
      "cooldown": "900f / 15s",
      "desc": "BONE SUMMON (signature spell (periodic auto-cast)), summon x1 pattern, every 15s"
    },
    "lore": "Strung with sinew. Carved from something big. Don't ask.",
    "prefixes": [
      "heavy",
      "wounds",
      "pierce"
    ],
    "suffixes": [
      "sturdy"
    ]
  },
  {
    "id": "boulderfist",
    "name": "Boulderfist",
    "rarity": "Unique",
    "type": "Crossbow",
    "slot": "hand",
    "element": "physical",
    "set": null,
    "baseStat": "11–18 Dmg (0.85x) · Implicit: +1 Pierce",
    "legacyBaseStat": "Fire Rate +8–12%",
    "traits": [
      "heavy",
      "crush",
      "flatdmg",
      "sturdy"
    ],
    "specialSpell": {
      "name": "EARTHQUAKE",
      "key": "earthquake",
      "pattern": "passive",
      "cooldown": "450f / 7.5s",
      "desc": "EARTHQUAKE (signature spell (periodic auto-cast)), every 7.5s. A crack line radiates from the player and damages along it. One of the three original signature spells — implemented in its own cast function, so no pattern field in the spell table"
    },
    "lore": "Gargantua's glove. He moved a mountain with it. The mountain remembers.",
    "prefixes": [
      "heavy",
      "crush",
      "flatdmg"
    ],
    "suffixes": [
      "sturdy"
    ]
  },
  {
    "id": "doombow",
    "name": "Doom Bow",
    "rarity": "Unique",
    "type": "Crossbow",
    "slot": "hand",
    "element": "physical",
    "set": null,
    "baseStat": "11–18 Dmg (0.85x) · Implicit: +1 Pierce",
    "legacyBaseStat": "Fire Rate +8–12%",
    "traits": [
      "flatdmg",
      "vamp",
      "crush",
      "pierce"
    ],
    "specialSpell": {
      "name": "DOOM ARROW",
      "key": "doomarrow",
      "pattern": "single",
      "cooldown": "600f / 10s",
      "desc": "DOOM ARROW (signature spell (periodic auto-cast)), single pattern, every 10s"
    },
    "lore": "It ends things. The Hollow's bell-ringers. One shot, one silence.",
    "prefixes": [
      "flatdmg",
      "crush",
      "pierce"
    ],
    "suffixes": [
      "vamp"
    ]
  },
  {
    "id": "emberbow",
    "name": "Ember Bow",
    "rarity": "Unique",
    "type": "Crossbow",
    "slot": "hand",
    "element": "fire",
    "set": null,
    "baseStat": "11–18 Dmg (0.85x) · Implicit: +1 Pierce",
    "legacyBaseStat": "Fire Rate +8–12%",
    "traits": [
      "fireA",
      "heavy",
      "flatele",
      "pierce"
    ],
    "specialSpell": {
      "name": "EMBER ARROW",
      "key": "emberarrow",
      "pattern": "single",
      "cooldown": "600f / 10s",
      "desc": "EMBER ARROW (signature spell (periodic auto-cast)), single pattern, every 10s"
    },
    "lore": "Its bolts burn. Lina's archers never aimed. They didn't need to.",
    "prefixes": [
      "fireA",
      "heavy",
      "flatele",
      "pierce"
    ],
    "suffixes": []
  },
  {
    "id": "frostbow",
    "name": "Frost Bow",
    "rarity": "Unique",
    "type": "Crossbow",
    "slot": "hand",
    "element": "ice",
    "set": null,
    "baseStat": "11–18 Dmg (0.85x) · Implicit: +1 Pierce",
    "legacyBaseStat": "Fire Rate +8–12%",
    "traits": [
      "frostA",
      "iron",
      "flatele",
      "pierce"
    ],
    "specialSpell": {
      "name": "FROST ARROW",
      "key": "frostarrow",
      "pattern": "single",
      "cooldown": "600f / 10s",
      "desc": "FROST ARROW (signature spell (periodic auto-cast)), single pattern, every 10s"
    },
    "lore": "Its bolts freeze. Frostbite's honor guard. Polite. Lethal.",
    "prefixes": [
      "frostA",
      "flatele",
      "pierce"
    ],
    "suffixes": [
      "iron"
    ]
  },
  {
    "id": "gildedbow",
    "name": "Gilded Bow",
    "rarity": "Unique",
    "type": "Crossbow",
    "slot": "hand",
    "element": "physical",
    "set": null,
    "baseStat": "11–18 Dmg (0.85x) · Implicit: +1 Pierce",
    "legacyBaseStat": "Fire Rate +8–12%",
    "traits": [
      "goldfind",
      "iron",
      "swift",
      "pickup"
    ],
    "specialSpell": {
      "name": "GILDED VOLLEY",
      "key": "gildedvolley",
      "pattern": "fan x3",
      "cooldown": "600f / 10s",
      "desc": "GILDED VOLLEY (signature spell (periodic auto-cast)), fan x3 pattern, every 10s"
    },
    "lore": "Gold bolts. The queen's guard. They missed. A lot.",
    "prefixes": [
      "swift"
    ],
    "suffixes": [
      "goldfind",
      "iron",
      "pickup"
    ]
  },
  {
    "id": "honeybow",
    "name": "Honey Bow",
    "rarity": "Unique",
    "type": "Crossbow",
    "slot": "hand",
    "element": "physical",
    "set": null,
    "baseStat": "11–18 Dmg (0.85x) · Implicit: +1 Pierce",
    "legacyBaseStat": "Fire Rate +8–12%",
    "traits": [
      "greedy",
      "pickup",
      "slowhit",
      "critdmg"
    ],
    "specialSpell": {
      "name": "HONEY ARROW",
      "key": "honeyarrow",
      "pattern": "single",
      "cooldown": "600f / 10s",
      "desc": "HONEY ARROW (signature spell (periodic auto-cast)), single pattern, every 10s"
    },
    "lore": "Sticky bolts. Honeybear's archers. The enemy stays for dinner.",
    "prefixes": [
      "slowhit",
      "critdmg"
    ],
    "suffixes": [
      "greedy",
      "pickup"
    ]
  },
  {
    "id": "moonbow",
    "name": "Moon Bow",
    "rarity": "Unique",
    "type": "Crossbow",
    "slot": "hand",
    "element": "physical",
    "set": null,
    "baseStat": "11–18 Dmg (0.85x) · Implicit: +1 Pierce",
    "legacyBaseStat": "Fire Rate +8–12%",
    "traits": [
      "precise",
      "fleet",
      "projrange",
      "critdmg"
    ],
    "specialSpell": {
      "name": "MOON ARROW",
      "key": "moonarrow",
      "pattern": "piercing",
      "cooldown": "600f / 10s",
      "desc": "MOON ARROW (signature spell (periodic auto-cast)), piercing pattern, every 10s"
    },
    "lore": "It shoots moonlight. The pack hunts by it.",
    "prefixes": [
      "precise",
      "projrange",
      "critdmg"
    ],
    "suffixes": [
      "fleet"
    ]
  },
  {
    "id": "nightbow",
    "name": "Night Bow",
    "rarity": "Unique",
    "type": "Crossbow",
    "slot": "hand",
    "element": "physical",
    "set": null,
    "baseStat": "11–18 Dmg (0.85x) · Implicit: +1 Pierce",
    "legacyBaseStat": "Fire Rate +8–12%",
    "traits": [
      "precise",
      "execute",
      "swift",
      "fleet"
    ],
    "specialSpell": {
      "name": "NIGHT ARROW",
      "key": "nightarrow",
      "pattern": "single",
      "cooldown": "450f / 7.5s",
      "desc": "NIGHT ARROW (signature spell (periodic auto-cast)), single pattern, every 7.5s"
    },
    "lore": "It shoots from the dark. The dark doesn't miss.",
    "prefixes": [
      "precise",
      "execute",
      "swift"
    ],
    "suffixes": [
      "fleet"
    ]
  },
  {
    "id": "quicksilverbow",
    "name": "Quicksilver Bow",
    "rarity": "Unique",
    "type": "Crossbow",
    "slot": "hand",
    "element": "physical",
    "set": null,
    "baseStat": "11–18 Dmg (0.85x) · Implicit: +1 Pierce",
    "legacyBaseStat": "Fire Rate +8–12%",
    "traits": [
      "quick",
      "projsize",
      "projrange",
      "pierce"
    ],
    "specialSpell": {
      "name": "QUICKSILVER SHOT",
      "key": "quicksilvershot",
      "pattern": "single",
      "cooldown": "450f / 7.5s",
      "desc": "QUICKSILVER SHOT (signature spell (periodic auto-cast)), single pattern, every 7.5s"
    },
    "lore": "Faster than the eye. Warden Pell again. She was that good.",
    "prefixes": [
      "quick",
      "projsize",
      "projrange",
      "pierce"
    ],
    "suffixes": []
  },
  {
    "id": "sharpshooter",
    "name": "Sharpshooter",
    "rarity": "Unique",
    "type": "Crossbow",
    "slot": "hand",
    "element": "physical",
    "set": null,
    "baseStat": "11–18 Dmg (0.85x) · Implicit: +1 Pierce",
    "legacyBaseStat": "Fire Rate +8–12%",
    "traits": [
      "precise",
      "deadly",
      "swift",
      "pierce"
    ],
    "specialSpell": {
      "name": "SHARPSHOT",
      "key": "sharpshot",
      "pattern": "piercing",
      "cooldown": "600f / 10s",
      "desc": "SHARPSHOT (signature spell (periodic auto-cast)), piercing pattern, every 10s"
    },
    "lore": "One shot. One hit. Warden Imogen's. She saw the Rot coming.",
    "prefixes": [
      "precise",
      "deadly",
      "swift",
      "pierce"
    ],
    "suffixes": []
  },
  {
    "id": "splinterbow",
    "name": "Splinter Bow",
    "rarity": "Unique",
    "type": "Crossbow",
    "slot": "hand",
    "element": "physical",
    "set": null,
    "baseStat": "11–18 Dmg (0.85x) · Implicit: +1 Pierce",
    "legacyBaseStat": "Fire Rate +8–12%",
    "traits": [
      "heavy",
      "pierce",
      "critdmg",
      "streak"
    ],
    "specialSpell": {
      "name": "SPLINTER",
      "key": "splinter",
      "pattern": "fan x3",
      "cooldown": "600f / 10s",
      "desc": "SPLINTER (signature spell (periodic auto-cast)), fan x3 pattern, every 10s"
    },
    "lore": "The arrow splinters mid-flight. Every splinter finds a mark.",
    "prefixes": [
      "heavy",
      "pierce",
      "critdmg"
    ],
    "suffixes": [
      "streak"
    ]
  },
  {
    "id": "stormbow",
    "name": "Storm Bow",
    "rarity": "Unique",
    "type": "Crossbow",
    "slot": "hand",
    "element": "lightning",
    "set": null,
    "baseStat": "11–18 Dmg (0.85x) · Implicit: +1 Pierce",
    "legacyBaseStat": "Fire Rate +8–12%",
    "traits": [
      "shock",
      "flatele",
      "swift",
      "pierce"
    ],
    "specialSpell": {
      "name": "STORM ARROW",
      "key": "stormarrow",
      "pattern": "single",
      "cooldown": "600f / 10s",
      "desc": "STORM ARROW (signature spell (periodic auto-cast)), single pattern, every 10s"
    },
    "lore": "Its bolts are lightning. The storm provides the ammunition.",
    "prefixes": [
      "shock",
      "flatele",
      "swift",
      "pierce"
    ],
    "suffixes": []
  },
  {
    "id": "sunfire_crossbow",
    "name": "Sunfire Crossbow",
    "rarity": "Unique",
    "type": "Crossbow",
    "slot": "hand",
    "element": "fire",
    "set": null,
    "baseStat": "11–18 Dmg (0.85x) · Implicit: +1 Pierce",
    "legacyBaseStat": "Fire Rate +8–12%",
    "traits": [
      "fireA",
      "quick",
      "eledmg",
      "bossdmg"
    ],
    "specialSpell": {
      "name": "SUNFIRE BOLT",
      "key": "sunfirebolt",
      "pattern": "single",
      "cooldown": "600f / 10s",
      "desc": "SUNFIRE BOLT (signature spell (periodic auto-cast)), single pattern, every 10s"
    },
    "lore": "Bolts of pure dawn.",
    "prefixes": [
      "fireA",
      "quick",
      "eledmg",
      "bossdmg"
    ],
    "suffixes": []
  },
  {
    "id": "thornbow",
    "name": "Thorn Bow",
    "rarity": "Unique",
    "type": "Crossbow",
    "slot": "hand",
    "element": "physical",
    "set": null,
    "baseStat": "11–18 Dmg (0.85x) · Implicit: +1 Pierce",
    "legacyBaseStat": "Fire Rate +8–12%",
    "traits": [
      "pierce",
      "wounds",
      "heavy",
      "critdmg"
    ],
    "specialSpell": {
      "name": "THORN VOLLEY",
      "key": "thornvolley",
      "pattern": "fan x3",
      "cooldown": "600f / 10s",
      "desc": "THORN VOLLEY (signature spell (periodic auto-cast)), fan x3 pattern, every 10s"
    },
    "lore": "It shoots thorns. The garden approves of ranged combat.",
    "prefixes": [
      "pierce",
      "wounds",
      "heavy",
      "critdmg"
    ],
    "suffixes": []
  },
  {
    "id": "tidebow",
    "name": "Tide Bow",
    "rarity": "Unique",
    "type": "Crossbow",
    "slot": "hand",
    "element": "physical",
    "set": null,
    "baseStat": "11–18 Dmg (0.85x) · Implicit: +1 Pierce",
    "legacyBaseStat": "Fire Rate +8–12%",
    "traits": [
      "heavy",
      "fleet",
      "knockback",
      "pierce"
    ],
    "specialSpell": {
      "name": "TIDE VOLLEY",
      "key": "tidevolley",
      "pattern": "fan x3",
      "cooldown": "600f / 10s",
      "desc": "TIDE VOLLEY (signature spell (periodic auto-cast)), fan x3 pattern, every 10s"
    },
    "lore": "It shoots the tide. Leviathan's reef-guard.",
    "prefixes": [
      "heavy",
      "knockback",
      "pierce"
    ],
    "suffixes": [
      "fleet"
    ]
  },
  {
    "id": "deadeye",
    "name": "True Aim",
    "rarity": "Unique",
    "type": "Crossbow",
    "slot": "hand",
    "element": "physical",
    "set": null,
    "baseStat": "11–18 Dmg (0.85x) · Implicit: +1 Pierce",
    "legacyBaseStat": "Fire Rate +10–15%",
    "traits": [
      "projrange",
      "swift",
      "precise",
      "pierce"
    ],
    "specialSpell": {
      "name": "TRUE AIM",
      "key": "trueshot",
      "pattern": "piercing",
      "cooldown": "passive",
      "desc": "TRUE AIM (Passive focus: +35% Projectile Speed, piercing precision bolts)"
    },
    "lore": "Never misses. Never forgives. Imogen's.",
    "prefixes": [
      "projrange",
      "swift",
      "precise",
      "pierce"
    ],
    "suffixes": []
  },
  {
    "id": "voidbow",
    "name": "Void Bow",
    "rarity": "Unique",
    "type": "Crossbow",
    "slot": "hand",
    "element": "void",
    "set": null,
    "baseStat": "11–18 Dmg (0.85x) · Implicit: +1 Pierce",
    "legacyBaseStat": "Fire Rate +8–12%",
    "traits": [
      "voidt",
      "flatele",
      "swift",
      "pierce"
    ],
    "specialSpell": {
      "name": "VOID ARROW",
      "key": "voidarrow",
      "pattern": "single",
      "cooldown": "600f / 10s",
      "desc": "VOID ARROW (signature spell (periodic auto-cast)), single pattern, every 10s"
    },
    "lore": "Its bolts unmake. The Jester's idea of archery.",
    "prefixes": [
      "voidt",
      "flatele",
      "swift",
      "pierce"
    ],
    "suffixes": []
  },
  {
    "id": "anchorchain",
    "name": "Anchor Chain",
    "rarity": "Unique",
    "type": "Dagger",
    "slot": "hand",
    "element": "ice",
    "set": null,
    "baseStat": "5–9 Dmg (1.30x) · Implicit: +5–10% Crit Chance",
    "legacyBaseStat": "Armor +8–12%",
    "traits": [
      "pen",
      "sturdy",
      "frostA",
      "fleet"
    ],
    "specialSpell": {
      "name": "ANCHOR HOOK",
      "key": "anchorhook",
      "pattern": "single",
      "cooldown": "480f / 8s",
      "desc": "ANCHOR HOOK (signature spell (periodic auto-cast)), single pattern, every 8s; range 360px"
    },
    "lore": "From the deepest wreck. It held the ship. It holds grudges.",
    "prefixes": [
      "pen",
      "frostA"
    ],
    "suffixes": [
      "sturdy",
      "fleet"
    ]
  },
  {
    "id": "banishdagger",
    "name": "Banish Dagger",
    "rarity": "Unique",
    "type": "Dagger",
    "slot": "hand",
    "element": "void",
    "set": null,
    "baseStat": "5–9 Dmg (1.30x) · Implicit: +5–10% Crit Chance",
    "legacyBaseStat": "Fire Rate +8–12%",
    "traits": [
      "voidt",
      "precise",
      "deadly",
      "swift"
    ],
    "specialSpell": {
      "name": "BANISH",
      "key": "banish",
      "pattern": "single",
      "cooldown": "450f / 7.5s",
      "desc": "BANISH (signature spell (periodic auto-cast)), single pattern, every 7.5s"
    },
    "lore": "It banishes what it touches. Vex's. She banished her doubts first.",
    "prefixes": [
      "voidt",
      "precise",
      "deadly",
      "swift"
    ],
    "suffixes": []
  },
  {
    "id": "bookmark",
    "name": "Bookmark of Silence",
    "rarity": "Unique",
    "type": "Dagger",
    "slot": "hand",
    "element": "ice",
    "set": null,
    "baseStat": "5–9 Dmg (1.30x) · Implicit: +5–10% Crit Chance",
    "legacyBaseStat": "Fire Rate +8–12%",
    "traits": [
      "frostB",
      "swift",
      "precise",
      "droplvl"
    ],
    "specialSpell": {
      "name": "BOOKMARK DART",
      "key": "bookmarkdart",
      "pattern": "single",
      "cooldown": "450f / 7.5s",
      "desc": "BOOKMARK DART (signature spell (periodic auto-cast)), single pattern, every 7.5s"
    },
    "lore": "It marks the page where the wardens' names stop.",
    "prefixes": [
      "frostB",
      "swift",
      "precise",
      "droplvl"
    ],
    "suffixes": []
  },
  {
    "id": "brasskey",
    "name": "Brass Key",
    "rarity": "Unique",
    "type": "Dagger",
    "slot": "hand",
    "element": "physical",
    "set": null,
    "baseStat": "5–9 Dmg (1.30x) · Implicit: +5–10% Crit Chance",
    "legacyBaseStat": "Pierce +1–2",
    "traits": [
      "fleet",
      "stun",
      "pierce",
      "precise"
    ],
    "specialSpell": {
      "name": "TEMPORAL KEY",
      "key": "temporalkey",
      "pattern": "fan",
      "cooldown": "540f / 9s",
      "desc": "TEMPORAL KEY (signature spell (periodic auto-cast)), fan x3 pattern, every 9s; range 340px"
    },
    "lore": "It opens yesterday. Getting back is the hard part.",
    "prefixes": [
      "stun",
      "pierce",
      "precise"
    ],
    "suffixes": [
      "fleet"
    ]
  },
  {
    "id": "crystalshard",
    "name": "Crystal Shard",
    "rarity": "Unique",
    "type": "Dagger",
    "slot": "hand",
    "element": "ice",
    "set": null,
    "baseStat": "5–9 Dmg (1.30x) · Implicit: +5–10% Crit Chance",
    "legacyBaseStat": "- Prefixes: Brittle, Fire Rate, Crit Chance",
    "traits": [
      "frostA",
      "iron",
      "pen",
      "precise"
    ],
    "specialSpell": {
      "name": "FROZEN NOVA",
      "key": "frozennova",
      "pattern": "ring",
      "cooldown": "600f / 10s",
      "desc": "FROZEN NOVA (signature spell (periodic auto-cast)), ring pattern, every 10s"
    },
    "lore": "A splinter of the Warden's gaze. Don't meet its eye.",
    "prefixes": [
      "frostA",
      "pen",
      "precise"
    ],
    "suffixes": [
      "iron"
    ]
  },
  {
    "id": "embershiv",
    "name": "Ember Shiv",
    "rarity": "Unique",
    "type": "Dagger",
    "slot": "hand",
    "element": "fire",
    "set": null,
    "baseStat": "5–9 Dmg (1.30x) · Implicit: +5–10% Crit Chance",
    "legacyBaseStat": "Fire Rate +8–12%",
    "traits": [
      "fireA",
      "heavy",
      "swift",
      "flatele"
    ],
    "specialSpell": {
      "name": "EMBER SHIV",
      "key": "embershiv",
      "pattern": "single",
      "cooldown": "450f / 7.5s",
      "desc": "EMBER SHIV (signature spell (periodic auto-cast)), single pattern, every 7.5s"
    },
    "lore": "A shiv left in Lina's coals. Still warm. Still angry.",
    "prefixes": [
      "fireA",
      "heavy",
      "swift",
      "flatele"
    ],
    "suffixes": []
  },
  {
    "id": "fanofblades",
    "name": "Fan of Blades",
    "rarity": "Unique",
    "type": "Dagger",
    "slot": "hand",
    "element": "physical",
    "set": null,
    "baseStat": "5–9 Dmg (1.30x) · Implicit: +5–10% Crit Chance",
    "legacyBaseStat": "Fire Rate +8–12%",
    "traits": [
      "heavy",
      "streak",
      "fleet",
      "opener"
    ],
    "specialSpell": {
      "name": "FAN OF BLADES",
      "key": "bladefan",
      "pattern": "fan x5",
      "cooldown": "600f / 10s",
      "desc": "FAN OF BLADES (signature spell (periodic auto-cast)), fan x5 pattern, every 10s"
    },
    "lore": "Throw one. The air throws the rest. The Jester's idea of help.",
    "prefixes": [
      "heavy",
      "opener"
    ],
    "suffixes": [
      "streak",
      "fleet"
    ]
  },
  {
    "id": "hydrafang",
    "name": "Hydra Fang",
    "rarity": "Unique",
    "type": "Dagger",
    "slot": "hand",
    "element": "poison",
    "set": null,
    "baseStat": "5–9 Dmg (1.30x) · Implicit: +5–10% Crit Chance",
    "legacyBaseStat": "Fire Rate +8–12%",
    "traits": [
      "wounds",
      "venom",
      "vamp",
      "critdmg"
    ],
    "specialSpell": {
      "name": "HYDRA SUMMON",
      "key": "hydrasummon",
      "pattern": "passive",
      "cooldown": "passive",
      "desc": "HYDRA SUMMON (item effect (not a periodic signature spell)). Periodic, every 900 frames (15s): summons 2 serpent minions"
    },
    "lore": "Cut one head off. Two grow back. The Rot's whole philosophy.",
    "prefixes": [
      "wounds",
      "venom",
      "critdmg"
    ],
    "suffixes": [
      "vamp"
    ]
  },
  {
    "id": "lockbreaker",
    "name": "Lockbreaker",
    "rarity": "Unique",
    "type": "Dagger",
    "slot": "hand",
    "element": "physical",
    "set": null,
    "baseStat": "5–9 Dmg (1.30x) · Implicit: +5–10% Crit Chance",
    "legacyBaseStat": "Fire Rate +8–12%",
    "traits": [
      "pierce",
      "heavy",
      "stun",
      "precise"
    ],
    "specialSpell": {
      "name": "KEY STORM",
      "key": "keystorm",
      "pattern": "rain x7",
      "cooldown": "900f / 15s",
      "desc": "KEY STORM (signature spell (periodic auto-cast)), rain x7 pattern, every 15s"
    },
    "lore": "Made to open the gate. The wardens broke every one.",
    "prefixes": [
      "pierce",
      "heavy",
      "stun",
      "precise"
    ],
    "suffixes": []
  },
  {
    "id": "mudflinger",
    "name": "Mudflinger",
    "rarity": "Unique",
    "type": "Dagger",
    "slot": "hand",
    "element": "physical",
    "set": null,
    "baseStat": "5–9 Dmg (1.30x) · Implicit: +5–10% Crit Chance",
    "legacyBaseStat": "Fire Rate +8–12%",
    "traits": [
      "heavy",
      "knockback",
      "iron",
      "pierce"
    ],
    "specialSpell": {
      "name": "MUD BOMB",
      "key": "mudbomb",
      "pattern": "passive",
      "cooldown": "passive",
      "desc": "MUD BOMB (item effect (not a periodic signature spell)). Periodic, every 600 frames (10s): drops a mud bomb that sits 120 frames (2s), then explodes in a small AoE"
    },
    "lore": "It flings. It sticks. The king's whole philosophy.",
    "prefixes": [
      "heavy",
      "knockback",
      "pierce"
    ],
    "suffixes": [
      "iron"
    ]
  },
  {
    "id": "nullblade",
    "name": "Nullblade",
    "rarity": "Unique",
    "type": "Dagger",
    "slot": "hand",
    "element": "void",
    "set": null,
    "baseStat": "5–9 Dmg (1.30x) · Implicit: +5–10% Crit Chance",
    "legacyBaseStat": "Fire Rate +8–12%",
    "traits": [
      "voidt",
      "precise",
      "flatele",
      "swift"
    ],
    "specialSpell": {
      "name": "NULLBLADE",
      "key": "nullblade",
      "pattern": "boomerang",
      "cooldown": "600f / 10s",
      "desc": "NULLBLADE (signature spell (periodic auto-cast)), boomerang pattern, every 10s"
    },
    "lore": "It cuts nothing. Nothing bleeds. Vex's other one.",
    "prefixes": [
      "voidt",
      "precise",
      "flatele",
      "swift"
    ],
    "suffixes": []
  },
  {
    "id": "starshard",
    "name": "Star Shard",
    "rarity": "Unique",
    "type": "Dagger",
    "slot": "hand",
    "element": "physical",
    "set": null,
    "baseStat": "5–9 Dmg (1.30x) · Implicit: +5–10% Crit Chance",
    "legacyBaseStat": "Crit Chance +8–12%",
    "traits": [
      "swift",
      "critdmg",
      "precise",
      "opener"
    ],
    "specialSpell": {
      "name": "STAR SHARD",
      "key": "starshard",
      "pattern": "fan x3",
      "cooldown": "600f / 10s",
      "desc": "STAR SHARD (signature spell (periodic auto-cast)), fan x3 pattern, every 10s"
    },
    "lore": "A shard of a fallen star. It still finds its mark.",
    "prefixes": [
      "swift",
      "critdmg",
      "precise",
      "opener"
    ],
    "suffixes": []
  },
  {
    "id": "stinger",
    "name": "Stinger",
    "rarity": "Unique",
    "type": "Dagger",
    "slot": "hand",
    "element": "physical",
    "set": null,
    "baseStat": "5–9 Dmg (1.30x) · Implicit: +5–10% Crit Chance",
    "legacyBaseStat": "- Prefixes: Fire Rate, Crit Chance, Pierce",
    "traits": [
      "fleet",
      "slowhit",
      "precise",
      "pierce"
    ],
    "specialSpell": {
      "name": "SUMMON",
      "key": "stingersummon",
      "pattern": "passive",
      "cooldown": "passive",
      "desc": "SUMMON (Stinger minions) (item effect (not a periodic signature spell)). Periodic, every 600 frames (10s): summons up to 2 Stinger minions per equipped Stinger"
    },
    "lore": "Queen Vespa's stinger. Do not lick.",
    "prefixes": [
      "slowhit",
      "precise",
      "pierce"
    ],
    "suffixes": [
      "fleet"
    ]
  },
  {
    "id": "stormstrike",
    "name": "Stormstrike",
    "rarity": "Unique",
    "type": "Dagger",
    "slot": "hand",
    "element": "lightning",
    "set": null,
    "baseStat": "5–9 Dmg (1.30x) · Implicit: +5–10% Crit Chance",
    "legacyBaseStat": "Fire Rate +8–12%",
    "traits": [
      "shock",
      "swift",
      "flatele",
      "fleet"
    ],
    "specialSpell": {
      "name": "STORMSTRIKE",
      "key": "stormstrike",
      "pattern": "single",
      "cooldown": "450f / 7.5s",
      "desc": "STORMSTRIKE (signature spell (periodic auto-cast)), single pattern, every 7.5s"
    },
    "lore": "It strikes like lightning. Maren's. She struck first.",
    "prefixes": [
      "shock",
      "swift",
      "flatele"
    ],
    "suffixes": [
      "fleet"
    ]
  },
  {
    "id": "twinfangdagger",
    "name": "Twin Fang Dagger",
    "rarity": "Unique",
    "type": "Dagger",
    "slot": "hand",
    "element": "physical",
    "set": null,
    "baseStat": "5–9 Dmg (1.30x) · Implicit: +5–10% Crit Chance",
    "legacyBaseStat": "Fire Rate +8–12%",
    "traits": [
      "deadly",
      "critdmg",
      "loh",
      "edmg"
    ],
    "specialSpell": {
      "name": "TWIN FANG",
      "key": "twinfang",
      "pattern": "fan x2",
      "cooldown": "600f / 10s",
      "desc": "TWIN FANG (signature spell (periodic auto-cast)), fan x2 pattern, every 10s"
    },
    "lore": "One throw. Two fangs. Vespa's twins. They share everything.",
    "prefixes": [
      "deadly",
      "critdmg",
      "edmg"
    ],
    "suffixes": [
      "loh"
    ]
  },
  {
    "id": "viperfang",
    "name": "Viper Fang",
    "rarity": "Unique",
    "type": "Dagger",
    "slot": "hand",
    "element": "poison",
    "set": null,
    "baseStat": "5–9 Dmg (1.30x) · Implicit: +5–10% Crit Chance",
    "legacyBaseStat": "Fire Rate +8–12%",
    "traits": [
      "venom",
      "vamp",
      "lok",
      "wounds"
    ],
    "specialSpell": {
      "name": "VIPER STRIKE",
      "key": "viperstrike",
      "pattern": "piercing",
      "cooldown": "600f / 10s",
      "desc": "VIPER STRIKE (signature spell (periodic auto-cast)), piercing pattern, every 10s"
    },
    "lore": "One bite. Vespa's smallest. The small ones are the worst.",
    "prefixes": [
      "venom",
      "wounds"
    ],
    "suffixes": [
      "vamp",
      "lok"
    ]
  },
  {
    "id": "winterbite",
    "name": "Winterbite",
    "rarity": "Unique",
    "type": "Dagger",
    "slot": "hand",
    "element": "ice",
    "set": null,
    "baseStat": "5–9 Dmg (1.30x) · Implicit: +5–10% Crit Chance",
    "legacyBaseStat": "Fire Rate +8–12%",
    "traits": [
      "frostA",
      "precise",
      "iron",
      "flatele"
    ],
    "specialSpell": {
      "name": "WINTERBITE",
      "key": "winterbite",
      "pattern": "single",
      "cooldown": "600f / 10s",
      "desc": "WINTERBITE (signature spell (periodic auto-cast)), single pattern, every 10s"
    },
    "lore": "One nick. The blood freezes. Frostbite's mercy.",
    "prefixes": [
      "frostA",
      "precise",
      "flatele"
    ],
    "suffixes": [
      "iron"
    ]
  },
  {
    "id": "bonejavelin",
    "name": "Bone Javelin",
    "rarity": "Unique",
    "type": "Javelin",
    "slot": "hand",
    "element": "physical",
    "set": null,
    "baseStat": "8–13 Dmg (1.10x) · Implicit: +1 Bounce",
    "legacyBaseStat": "Bullet Speed +8–12%",
    "traits": [
      "heavy",
      "wounds",
      "sturdy",
      "pierce"
    ],
    "specialSpell": {
      "name": "BONE JAVELIN",
      "key": "bonejavelin",
      "pattern": "boomerang",
      "cooldown": "600f / 10s",
      "desc": "BONE JAVELIN (signature spell (periodic auto-cast)), boomerang pattern, every 10s"
    },
    "lore": "Carved from a giant's femur. Gargantua donated. Unwillingly.",
    "prefixes": [
      "heavy",
      "wounds",
      "pierce"
    ],
    "suffixes": [
      "sturdy"
    ]
  },
  {
    "id": "crystaljavelin",
    "name": "Crystal Javelin",
    "rarity": "Unique",
    "type": "Javelin",
    "slot": "hand",
    "element": "physical",
    "set": null,
    "baseStat": "8–13 Dmg (1.10x) · Implicit: +1 Bounce",
    "legacyBaseStat": "Bullet Speed +8–12%",
    "traits": [
      "precise",
      "bounce",
      "swift",
      "pierce"
    ],
    "specialSpell": {
      "name": "CRYSTAL VOLLEY",
      "key": "crystalvolleyjavelin",
      "pattern": "fan x3",
      "cooldown": "600f / 10s",
      "desc": "CRYSTAL VOLLEY (signature spell (periodic auto-cast)), fan x3 pattern, every 10s"
    },
    "lore": "It shines. The Warden's gaze, thrown.",
    "prefixes": [
      "precise",
      "bounce",
      "swift",
      "pierce"
    ],
    "suffixes": []
  },
  {
    "id": "doomjavelin",
    "name": "Doom Javelin",
    "rarity": "Unique",
    "type": "Javelin",
    "slot": "hand",
    "element": "physical",
    "set": null,
    "baseStat": "8–13 Dmg (1.10x) · Implicit: +1 Bounce",
    "legacyBaseStat": "Bullet Speed +8–12%",
    "traits": [
      "flatdmg",
      "vamp",
      "crush",
      "pierce"
    ],
    "specialSpell": {
      "name": "DOOM ROLL",
      "key": "doomroll",
      "pattern": "roamer",
      "cooldown": "600f / 10s",
      "desc": "DOOM ROLL (signature spell (periodic auto-cast)), roamer pattern, every 10s"
    },
    "lore": "It dooms. The chapel's last word.",
    "prefixes": [
      "flatdmg",
      "crush",
      "pierce"
    ],
    "suffixes": [
      "vamp"
    ]
  },
  {
    "id": "emberjavelin",
    "name": "Ember Javelin",
    "rarity": "Unique",
    "type": "Javelin",
    "slot": "hand",
    "element": "fire",
    "set": null,
    "baseStat": "8–13 Dmg (1.10x) · Implicit: +1 Bounce",
    "legacyBaseStat": "Bullet Speed +8–12%",
    "traits": [
      "fireA",
      "heavy",
      "ailment",
      "pierce"
    ],
    "specialSpell": {
      "name": "EMBER JAVELIN",
      "key": "emberjavelin",
      "pattern": "boomerang",
      "cooldown": "600f / 10s",
      "desc": "EMBER JAVELIN (signature spell (periodic auto-cast)), boomerang pattern, every 10s"
    },
    "lore": "It burns in flight. Lina's skirmishers.",
    "prefixes": [
      "fireA",
      "heavy",
      "ailment",
      "pierce"
    ],
    "suffixes": []
  },
  {
    "id": "frostjavelin",
    "name": "Frost Javelin",
    "rarity": "Unique",
    "type": "Javelin",
    "slot": "hand",
    "element": "ice",
    "set": null,
    "baseStat": "8–13 Dmg (1.10x) · Implicit: +1 Bounce",
    "legacyBaseStat": "Bullet Speed +8–12%",
    "traits": [
      "frostA",
      "iron",
      "ailment",
      "pierce"
    ],
    "specialSpell": {
      "name": "FROST JAVELIN",
      "key": "frostjavelin",
      "pattern": "boomerang",
      "cooldown": "600f / 10s",
      "desc": "FROST JAVELIN (signature spell (periodic auto-cast)), boomerang pattern, every 10s"
    },
    "lore": "It freezes in flight. The east door's guard.",
    "prefixes": [
      "frostA",
      "ailment",
      "pierce"
    ],
    "suffixes": [
      "iron"
    ]
  },
  {
    "id": "gildedjavelin",
    "name": "Gilded Javelin",
    "rarity": "Unique",
    "type": "Javelin",
    "slot": "hand",
    "element": "physical",
    "set": null,
    "baseStat": "8–13 Dmg (1.10x) · Implicit: +1 Bounce",
    "legacyBaseStat": "Bullet Speed +8–12%",
    "traits": [
      "goldfind",
      "iron",
      "swift",
      "pickup"
    ],
    "specialSpell": {
      "name": "GILDED JAVELIN",
      "key": "gildedjavelin",
      "pattern": "boomerang",
      "cooldown": "600f / 10s",
      "desc": "GILDED JAVELIN (signature spell (periodic auto-cast)), boomerang pattern, every 10s"
    },
    "lore": "Gold, thrown. The queen's idea of diplomacy.",
    "prefixes": [
      "swift"
    ],
    "suffixes": [
      "goldfind",
      "iron",
      "pickup"
    ]
  },
  {
    "id": "honeyjavelin",
    "name": "Honey Javelin",
    "rarity": "Unique",
    "type": "Javelin",
    "slot": "hand",
    "element": "physical",
    "set": null,
    "baseStat": "8–13 Dmg (1.10x) · Implicit: +1 Bounce",
    "legacyBaseStat": "Bullet Speed +8–12%",
    "traits": [
      "greedy",
      "pickup",
      "slowhit",
      "critdmg"
    ],
    "specialSpell": {
      "name": "HONEY JAVELIN",
      "key": "honeyjavelin",
      "pattern": "boomerang",
      "cooldown": "600f / 10s",
      "desc": "HONEY JAVELIN (signature spell (periodic auto-cast)), boomerang pattern, every 10s"
    },
    "lore": "Sticky, thrown. Honeybear's guard. You stay.",
    "prefixes": [
      "slowhit",
      "critdmg"
    ],
    "suffixes": [
      "greedy",
      "pickup"
    ]
  },
  {
    "id": "moonjavelin",
    "name": "Moon Javelin",
    "rarity": "Unique",
    "type": "Javelin",
    "slot": "hand",
    "element": "physical",
    "set": null,
    "baseStat": "8–13 Dmg (1.10x) · Implicit: +1 Bounce",
    "legacyBaseStat": "Bullet Speed +8–12%",
    "traits": [
      "precise",
      "fleet",
      "bounce",
      "critdmg"
    ],
    "specialSpell": {
      "name": "MOON JAVELIN",
      "key": "moonjavelin",
      "pattern": "boomerang",
      "cooldown": "600f / 10s",
      "desc": "MOON JAVELIN (signature spell (periodic auto-cast)), boomerang pattern, every 10s"
    },
    "lore": "It flies by moonlight. The pack's night hunt.",
    "prefixes": [
      "precise",
      "bounce",
      "critdmg"
    ],
    "suffixes": [
      "fleet"
    ]
  },
  {
    "id": "nightjavelin",
    "name": "Night Javelin",
    "rarity": "Unique",
    "type": "Javelin",
    "slot": "hand",
    "element": "physical",
    "set": null,
    "baseStat": "8–13 Dmg (1.10x) · Implicit: +1 Bounce",
    "legacyBaseStat": "Bullet Speed +8–12%",
    "traits": [
      "precise",
      "execute",
      "swift",
      "fleet"
    ],
    "specialSpell": {
      "name": "NIGHT SPIRAL",
      "key": "nightspiral",
      "pattern": "spiral",
      "cooldown": "600f / 10s",
      "desc": "NIGHT SPIRAL (signature spell (periodic auto-cast)), spiral pattern, every 10s"
    },
    "lore": "It flies in the dark. The dark delivers.",
    "prefixes": [
      "precise",
      "execute",
      "swift"
    ],
    "suffixes": [
      "fleet"
    ]
  },
  {
    "id": "quicksilverjavelin",
    "name": "Quicksilver Javelin",
    "rarity": "Unique",
    "type": "Javelin",
    "slot": "hand",
    "element": "physical",
    "set": null,
    "baseStat": "8–13 Dmg (1.10x) · Implicit: +1 Bounce",
    "legacyBaseStat": "Bullet Speed +8–12%",
    "traits": [
      "quick",
      "projsize",
      "opener",
      "pierce"
    ],
    "specialSpell": {
      "name": "QUICKSILVER JAVELIN",
      "key": "quicksilverjavelin",
      "pattern": "boomerang",
      "cooldown": "600f / 10s",
      "desc": "QUICKSILVER JAVELIN (signature spell (periodic auto-cast)), boomerang pattern, every 10s"
    },
    "lore": "Faster than thrown. Pell's. She threw first.",
    "prefixes": [
      "quick",
      "projsize",
      "opener",
      "pierce"
    ],
    "suffixes": []
  },
  {
    "id": "seekerjavelin",
    "name": "Seeker Javelin",
    "rarity": "Unique",
    "type": "Javelin",
    "slot": "hand",
    "element": "physical",
    "set": null,
    "baseStat": "8–13 Dmg (1.10x) · Implicit: +1 Bounce",
    "legacyBaseStat": "Bullet Speed +8–12%",
    "traits": [
      "critdmg",
      "bounce",
      "swift",
      "pierce"
    ],
    "specialSpell": {
      "name": "SEEKER JAVELIN",
      "key": "seekerjavelin",
      "pattern": "boomerang",
      "cooldown": "600f / 10s",
      "desc": "SEEKER JAVELIN (signature spell (periodic auto-cast)), boomerang pattern, every 10s"
    },
    "lore": "It finds. It found the ninth warden.",
    "prefixes": [
      "critdmg",
      "bounce",
      "swift",
      "pierce"
    ],
    "suffixes": []
  },
  {
    "id": "siegecannon",
    "name": "Siege Cannon",
    "rarity": "Unique",
    "type": "Javelin",
    "slot": "hand",
    "element": "fire",
    "set": null,
    "baseStat": "8–13 Dmg (1.10x) · Implicit: +1 Bounce",
    "legacyBaseStat": "Bullet Speed +8–12%",
    "traits": [
      "fireA",
      "knockback",
      "crush",
      "eledmg"
    ],
    "specialSpell": {
      "name": "MORTAR BARRAGE",
      "key": "mortarbarrage",
      "pattern": "rain x6",
      "cooldown": "900f / 15s",
      "desc": "MORTAR BARRAGE (signature spell (periodic auto-cast)), rain x6 pattern, every 15s"
    },
    "lore": "DREADNOT's cannon. It only fires forward. Like DREADNOT.",
    "prefixes": [
      "fireA",
      "knockback",
      "crush",
      "eledmg"
    ],
    "suffixes": []
  },
  {
    "id": "skyjavelin",
    "name": "Sky Javelin",
    "rarity": "Unique",
    "type": "Javelin",
    "slot": "hand",
    "element": "physical",
    "set": null,
    "baseStat": "8–13 Dmg (1.10x) · Implicit: +1 Bounce",
    "legacyBaseStat": "Bullet Speed +10–15%",
    "traits": [
      "swift",
      "bounce",
      "cdr",
      "pierce"
    ],
    "specialSpell": {
      "name": "VELOCITY",
      "key": "velocity",
      "pattern": "passive",
      "cooldown": "passive",
      "desc": "VELOCITY (effect key: velocity) (item effect (not a periodic signature spell)). Passive: Sky Javelin shots travel +30% faster"
    },
    "lore": "It never lands. It just keeps going.",
    "prefixes": [
      "swift",
      "bounce",
      "pierce"
    ],
    "suffixes": [
      "cdr"
    ]
  },
  {
    "id": "stormjavelin",
    "name": "Storm Javelin",
    "rarity": "Unique",
    "type": "Javelin",
    "slot": "hand",
    "element": "lightning",
    "set": null,
    "baseStat": "8–13 Dmg (1.10x) · Implicit: +1 Bounce",
    "legacyBaseStat": "Bullet Speed +8–12%",
    "traits": [
      "shock",
      "bounce",
      "swift",
      "pierce"
    ],
    "specialSpell": {
      "name": "STORM JAVELIN",
      "key": "stormjavelin",
      "pattern": "boomerang",
      "cooldown": "600f / 10s",
      "desc": "STORM JAVELIN (signature spell (periodic auto-cast)), boomerang pattern, every 10s"
    },
    "lore": "It is lightning, thrown. Maren's signature.",
    "prefixes": [
      "shock",
      "bounce",
      "swift",
      "pierce"
    ],
    "suffixes": []
  },
  {
    "id": "sunfire_javelin",
    "name": "Sunfire Javelin",
    "rarity": "Unique",
    "type": "Javelin",
    "slot": "hand",
    "element": "fire",
    "set": null,
    "baseStat": "8–13 Dmg (1.10x) · Implicit: +1 Bounce",
    "legacyBaseStat": "Bullet Speed +8–12%",
    "traits": [
      "fireB",
      "swift",
      "bossdmg",
      "critdmg"
    ],
    "specialSpell": {
      "name": "SUNFIRE JAVELIN",
      "key": "sunfirejavelin",
      "pattern": "bounce",
      "cooldown": "600f / 10s",
      "desc": "SUNFIRE JAVELIN (signature spell (periodic auto-cast)), ricochet bounce pattern, every 10s"
    },
    "lore": "A falling star, thrown.",
    "prefixes": [
      "fireB",
      "swift",
      "bossdmg",
      "critdmg"
    ],
    "suffixes": []
  },
  {
    "id": "thornjavelin",
    "name": "Thorn Javelin",
    "rarity": "Unique",
    "type": "Javelin",
    "slot": "hand",
    "element": "physical",
    "set": null,
    "baseStat": "8–13 Dmg (1.10x) · Implicit: +1 Bounce",
    "legacyBaseStat": "Bullet Speed +8–12%",
    "traits": [
      "pierce",
      "wounds",
      "heavy",
      "critdmg"
    ],
    "specialSpell": {
      "name": "THORN JAVELIN",
      "key": "thornjavelin",
      "pattern": "boomerang",
      "cooldown": "600f / 10s",
      "desc": "THORN JAVELIN (signature spell (periodic auto-cast)), boomerang pattern, every 10s"
    },
    "lore": "A thorn, thrown. The garden has range now.",
    "prefixes": [
      "pierce",
      "wounds",
      "heavy",
      "critdmg"
    ],
    "suffixes": []
  },
  {
    "id": "tidejavelin",
    "name": "Tide Javelin",
    "rarity": "Unique",
    "type": "Javelin",
    "slot": "hand",
    "element": "physical",
    "set": null,
    "baseStat": "8–13 Dmg (1.10x) · Implicit: +1 Bounce",
    "legacyBaseStat": "Bullet Speed +8–12%",
    "traits": [
      "heavy",
      "fleet",
      "knockback",
      "pierce"
    ],
    "specialSpell": {
      "name": "TIDE CHAIN",
      "key": "tidechain",
      "pattern": "bounce x3",
      "cooldown": "600f / 10s",
      "desc": "TIDE CHAIN (signature spell (periodic auto-cast)), bounce x3 pattern, every 10s"
    },
    "lore": "It rides the tide. Leviathan's reef-guard.",
    "prefixes": [
      "heavy",
      "knockback",
      "pierce"
    ],
    "suffixes": [
      "fleet"
    ]
  },
  {
    "id": "voidjavelin",
    "name": "Void Javelin",
    "rarity": "Unique",
    "type": "Javelin",
    "slot": "hand",
    "element": "void",
    "set": null,
    "baseStat": "8–13 Dmg (1.10x) · Implicit: +1 Bounce",
    "legacyBaseStat": "Bullet Speed +8–12%",
    "traits": [
      "voidt",
      "bossdmg",
      "swift",
      "pierce"
    ],
    "specialSpell": {
      "name": "VOID JAVELIN",
      "key": "voidjavelin",
      "pattern": "bounce",
      "cooldown": "600f / 10s",
      "desc": "VOID JAVELIN (signature spell (periodic auto-cast)), ricochet bounce pattern, every 10s"
    },
    "lore": "It unmakes in flight. The Jester's idea of fair.",
    "prefixes": [
      "voidt",
      "bossdmg",
      "swift",
      "pierce"
    ],
    "suffixes": []
  },
  {
    "id": "antimagicshield",
    "name": "Anti-Magic Shield",
    "rarity": "Unique",
    "type": "Shield",
    "slot": "hand",
    "element": "void",
    "set": null,
    "baseStat": "Defense Base · Implicit: +10–18% Armor",
    "legacyBaseStat": "Armor +8–12%",
    "traits": [
      "voidt",
      "iron",
      "sturdy",
      "res"
    ],
    "specialSpell": {
      "name": "UNMADE",
      "key": "unmade",
      "pattern": "single",
      "cooldown": "passive",
      "desc": "UNMADE (shield spell (when-struck proc, 25%)), single pattern. When-Struck proc at 25% per equipped shield; range 400px"
    },
    "lore": "It doesn't block magic. It unmakes it. The wardens' last resort.",
    "prefixes": [
      "voidt"
    ],
    "suffixes": [
      "iron",
      "sturdy",
      "res"
    ]
  },
  {
    "id": "embershield",
    "name": "Ember Shield",
    "rarity": "Unique",
    "type": "Shield",
    "slot": "hand",
    "element": "fire",
    "set": null,
    "baseStat": "Defense Base · Implicit: +10–18% Armor",
    "legacyBaseStat": "Armor +8–12%",
    "traits": [
      "res",
      "sturdy",
      "fireB",
      "heavy"
    ],
    "specialSpell": {
      "name": "EMBER COUNTER",
      "key": "embercounter",
      "pattern": "single",
      "cooldown": "passive",
      "desc": "EMBER COUNTER (shield spell (when-struck proc, 25%)), single pattern. When-Struck proc at 25% per equipped shield; range 400px"
    },
    "lore": "It burns the hand that strikes it. Lina's guard.",
    "prefixes": [
      "fireB",
      "heavy"
    ],
    "suffixes": [
      "res",
      "sturdy"
    ]
  },
  {
    "id": "frostshield",
    "name": "Frost Shield",
    "rarity": "Unique",
    "type": "Shield",
    "slot": "hand",
    "element": "ice",
    "set": null,
    "baseStat": "Defense Base · Implicit: +10–18% Armor",
    "legacyBaseStat": "Armor +8–12%",
    "traits": [
      "iron",
      "sturdy",
      "frostA",
      "slowhit"
    ],
    "specialSpell": {
      "name": "FROSTBITE",
      "key": "frostbite",
      "pattern": "single",
      "cooldown": "passive",
      "desc": "FROSTBITE (shield spell (when-struck proc, 25%)), single pattern. When-Struck proc at 25% per equipped shield; range 400px"
    },
    "lore": "It freezes the blow before it lands. The east door's shield-wall.",
    "prefixes": [
      "frostA",
      "slowhit"
    ],
    "suffixes": [
      "iron",
      "sturdy"
    ]
  },
  {
    "id": "galvanicshield",
    "name": "Galvanic Shield",
    "rarity": "Unique",
    "type": "Shield",
    "slot": "hand",
    "element": "lightning",
    "set": null,
    "baseStat": "Defense Base · Implicit: +10–18% Armor",
    "legacyBaseStat": "Armor +8–12%",
    "traits": [
      "iron",
      "sturdy",
      "shock",
      "res"
    ],
    "specialSpell": {
      "name": "GALVANIC ZAP",
      "key": "galvaniczap",
      "pattern": "zigzag",
      "cooldown": "passive",
      "desc": "GALVANIC ZAP (shield spell (when-struck proc, 25%)), zigzag pattern. When-Struck proc at 25% per equipped shield; range 600px"
    },
    "lore": "It grounds the lightning. Then returns it. With interest.",
    "prefixes": [
      "shock"
    ],
    "suffixes": [
      "iron",
      "sturdy",
      "res"
    ]
  },
  {
    "id": "gildedshield",
    "name": "Gilded Shield",
    "rarity": "Unique",
    "type": "Shield",
    "slot": "hand",
    "element": "physical",
    "set": null,
    "baseStat": "Defense Base · Implicit: +10–18% Armor",
    "legacyBaseStat": "Armor +8–12%",
    "traits": [
      "iron",
      "sturdy",
      "goldfind",
      "pickup"
    ],
    "specialSpell": {
      "name": "GILDED SPRAY",
      "key": "gildedspray",
      "pattern": "fan x5",
      "cooldown": "passive",
      "desc": "GILDED SPRAY (shield spell (when-struck proc, 25%)), fan x5 pattern. When-Struck proc at 25% per equipped shield; range 250px"
    },
    "lore": "Gold-plated. The queen's guard. It paid for itself. Barely.",
    "prefixes": [],
    "suffixes": [
      "iron",
      "sturdy",
      "goldfind",
      "pickup"
    ]
  },
  {
    "id": "ironplating",
    "name": "Iron Plating",
    "rarity": "Unique",
    "type": "Shield",
    "slot": "hand",
    "element": "fire",
    "set": null,
    "baseStat": "Defense Base · Implicit: +10–18% Armor",
    "legacyBaseStat": "Armor +10–15%",
    "traits": [
      "iron",
      "sturdy",
      "fireA",
      "barrier"
    ],
    "specialSpell": {
      "name": "FURNACE COUNTER",
      "key": "furnacecounter",
      "pattern": "ring",
      "cooldown": "passive",
      "desc": "FURNACE COUNTER (shield spell (when-struck proc, 25%)), ring pattern. When-Struck proc at 25% per equipped shield; range 220px"
    },
    "lore": "Plating from the war machine. Still warm. Still angry.",
    "prefixes": [
      "fireA"
    ],
    "suffixes": [
      "iron",
      "sturdy",
      "barrier"
    ]
  },
  {
    "id": "leviathanscale",
    "name": "Leviathan Scale",
    "rarity": "Unique",
    "type": "Shield",
    "slot": "hand",
    "element": "ice",
    "set": null,
    "baseStat": "Defense Base · Implicit: +10–18% Armor",
    "legacyBaseStat": "Armor +8–12%",
    "traits": [
      "res",
      "sturdy",
      "frostA",
      "fleet"
    ],
    "specialSpell": {
      "name": "SCALE SHOT",
      "key": "scaleshot",
      "pattern": "piercing",
      "cooldown": "600f / 10s",
      "desc": "SCALE SHOT (signature spell (periodic auto-cast)), piercing pattern, every 10s"
    },
    "lore": "Harder than the deep is dark. The deep is very dark.",
    "prefixes": [
      "frostA"
    ],
    "suffixes": [
      "res",
      "sturdy",
      "fleet"
    ]
  },
  {
    "id": "moonshield",
    "name": "Moon Shield",
    "rarity": "Unique",
    "type": "Shield",
    "slot": "hand",
    "element": "physical",
    "set": null,
    "baseStat": "Defense Base · Implicit: +10–18% Armor",
    "legacyBaseStat": "Armor +8–12%",
    "traits": [
      "dashcharge",
      "sturdy",
      "precise",
      "fleet"
    ],
    "specialSpell": {
      "name": "MOONBEAM",
      "key": "moonbeam",
      "pattern": "piercing",
      "cooldown": "passive",
      "desc": "MOONBEAM (shield spell (when-struck proc, 25%)), piercing pattern. When-Struck proc at 25% per equipped shield; range 800px"
    },
    "lore": "It waxes and wanes. So does the damage. The pack's shield.",
    "prefixes": [
      "precise"
    ],
    "suffixes": [
      "dashcharge",
      "sturdy",
      "fleet"
    ]
  },
  {
    "id": "nullshield",
    "name": "Null Shield",
    "rarity": "Unique",
    "type": "Shield",
    "slot": "hand",
    "element": "void",
    "set": null,
    "baseStat": "Defense Base · Implicit: +10–18% Armor",
    "legacyBaseStat": "Armor +8–12%",
    "traits": [
      "voidt",
      "iron",
      "sturdy",
      "barrier"
    ],
    "specialSpell": {
      "name": "NULL DRAIN",
      "key": "nulldrain",
      "pattern": "single",
      "cooldown": "passive",
      "desc": "NULL DRAIN (shield spell (when-struck proc, 25%)), single pattern. When-Struck proc at 25% per equipped shield; range 400px"
    },
    "lore": "It drinks what it blocks. Warden Vex's. She drank deep.",
    "prefixes": [
      "voidt"
    ],
    "suffixes": [
      "iron",
      "sturdy",
      "barrier"
    ]
  },
  {
    "id": "ledger",
    "name": "Overdue Ledger",
    "rarity": "Unique",
    "type": "Shield",
    "slot": "hand",
    "element": "ice",
    "set": null,
    "baseStat": "Defense Base · Implicit: +10–18% Armor",
    "legacyBaseStat": "Armor +8–12%",
    "traits": [
      "droplvl",
      "sturdy",
      "frostB",
      "precise"
    ],
    "specialSpell": {
      "name": "BOOK AVALANCHE",
      "key": "bookavalanche",
      "pattern": "rain x6",
      "cooldown": "900f / 15s",
      "desc": "BOOK AVALANCHE (signature spell (periodic auto-cast)), rain x6 pattern, every 15s"
    },
    "lore": "Twenty-one names, paid in full. Nine still owe.",
    "prefixes": [
      "droplvl",
      "frostB",
      "precise"
    ],
    "suffixes": [
      "sturdy"
    ]
  },
  {
    "id": "royalpeelshield",
    "name": "Royal Peel Shield",
    "rarity": "Unique",
    "type": "Shield",
    "slot": "hand",
    "element": "physical",
    "set": null,
    "baseStat": "Defense Base · Implicit: +10–18% Armor",
    "legacyBaseStat": "Armor +8–12%",
    "traits": [
      "sturdy",
      "barrier",
      "pickup",
      "iron"
    ],
    "specialSpell": {
      "name": "ROYAL BURST",
      "key": "royalburst",
      "pattern": "aoeAttacker",
      "cooldown": "passive",
      "desc": "ROYAL BURST (shield spell (when-struck proc, 25%)), aoeAttacker pattern. When-Struck proc at 25% per equipped shield; range 100px"
    },
    "lore": "The queen's guard. Slippery, but royal.",
    "prefixes": [],
    "suffixes": [
      "sturdy",
      "barrier",
      "pickup",
      "iron"
    ]
  },
  {
    "id": "thornshield",
    "name": "Thorn Shield",
    "rarity": "Unique",
    "type": "Shield",
    "slot": "hand",
    "element": "physical",
    "set": null,
    "baseStat": "Defense Base · Implicit: +10–18% Armor",
    "legacyBaseStat": "Armor +8–12%",
    "traits": [
      "iron",
      "sturdy",
      "fleet",
      "thorns"
    ],
    "specialSpell": {
      "name": "THORN BURST",
      "key": "thornburst",
      "pattern": "ring8 x8",
      "cooldown": "passive",
      "desc": "THORN BURST (shield spell (when-struck proc, 25%)), ring8 x8 pattern. When-Struck proc at 25% per equipped shield; range 200px"
    },
    "lore": "It bites back. The garden's idea of defense.",
    "prefixes": [],
    "suffixes": [
      "iron",
      "sturdy",
      "fleet",
      "thorns"
    ]
  },
  {
    "id": "wobbleshield",
    "name": "Wobble Shield",
    "rarity": "Unique",
    "type": "Shield",
    "slot": "hand",
    "element": "physical",
    "set": null,
    "baseStat": "Defense Base · Implicit: +10–18% Armor",
    "legacyBaseStat": "Armor +8–12%",
    "traits": [
      "iron",
      "sturdy",
      "fleet",
      "iframe"
    ],
    "specialSpell": {
      "name": "WOBBLE BURST",
      "key": "wobble",
      "pattern": "sinefan x5",
      "cooldown": "passive",
      "desc": "WOBBLE BURST (shield spell (when-struck proc, 25%)), sinefan x5 pattern. When-Struck proc at 25% per equipped shield; range 250px"
    },
    "lore": "The Baron's shield. Wobbles, but never falls.",
    "prefixes": [],
    "suffixes": [
      "iron",
      "sturdy",
      "fleet",
      "iframe"
    ]
  },
  {
    "id": "crystalspear",
    "name": "Crystal Spear",
    "rarity": "Unique",
    "type": "Spear",
    "slot": "hand",
    "element": "physical",
    "set": null,
    "baseStat": "8–14 Dmg (1.00x) · Implicit: +10–18% Projectile Speed",
    "legacyBaseStat": "Pierce +1–2",
    "traits": [
      "precise",
      "pierce",
      "quick",
      "critdmg"
    ],
    "specialSpell": {
      "name": "CRYSTAL LANCE",
      "key": "crystallance",
      "pattern": "piercing",
      "cooldown": "600f / 10s",
      "desc": "CRYSTAL LANCE (signature spell (periodic auto-cast)), piercing pattern, every 10s"
    },
    "lore": "It finds the crack in any armor. The Warden sees all cracks.",
    "prefixes": [
      "precise",
      "pierce",
      "quick",
      "critdmg"
    ],
    "suffixes": []
  },
  {
    "id": "doomlance",
    "name": "Doom Lance",
    "rarity": "Unique",
    "type": "Spear",
    "slot": "hand",
    "element": "physical",
    "set": null,
    "baseStat": "8–14 Dmg (1.00x) · Implicit: +10–18% Projectile Speed",
    "legacyBaseStat": "Pierce +1–2",
    "traits": [
      "flatdmg",
      "pierce",
      "vamp",
      "heavy"
    ],
    "specialSpell": {
      "name": "DOOM LANCE",
      "key": "doomlance",
      "pattern": "piercing",
      "cooldown": "600f / 10s",
      "desc": "DOOM LANCE (signature spell (periodic auto-cast)), piercing pattern, every 10s"
    },
    "lore": "It ends arguments. The Hollow's chapel bell-ringers carried them.",
    "prefixes": [
      "flatdmg",
      "pierce",
      "heavy"
    ],
    "suffixes": [
      "vamp"
    ]
  },
  {
    "id": "emberlance",
    "name": "Ember Lance",
    "rarity": "Unique",
    "type": "Spear",
    "slot": "hand",
    "element": "fire",
    "set": null,
    "baseStat": "8–14 Dmg (1.00x) · Implicit: +10–18% Projectile Speed",
    "legacyBaseStat": "Pierce +1–2",
    "traits": [
      "fireA",
      "pierce",
      "quick",
      "heavy"
    ],
    "specialSpell": {
      "name": "EMBER LANCE",
      "key": "emberlance",
      "pattern": "piercing",
      "cooldown": "600f / 10s",
      "desc": "EMBER LANCE (signature spell (periodic auto-cast)), piercing pattern, every 10s"
    },
    "lore": "A lance of embers from Lina's first fire. Still warm.",
    "prefixes": [
      "fireA",
      "pierce",
      "quick",
      "heavy"
    ],
    "suffixes": []
  },
  {
    "id": "frostlance",
    "name": "Frost Lance",
    "rarity": "Unique",
    "type": "Spear",
    "slot": "hand",
    "element": "ice",
    "set": null,
    "baseStat": "8–14 Dmg (1.00x) · Implicit: +10–18% Projectile Speed",
    "legacyBaseStat": "Pierce +1–2",
    "traits": [
      "frostA",
      "pierce",
      "quick",
      "iron"
    ],
    "specialSpell": {
      "name": "FROST LANCE",
      "key": "frostlance",
      "pattern": "piercing",
      "cooldown": "600f / 10s",
      "desc": "FROST LANCE (signature spell (periodic auto-cast)), piercing pattern, every 10s"
    },
    "lore": "It pierced the blizzard that buried the east door. Kept going.",
    "prefixes": [
      "frostA",
      "pierce",
      "quick"
    ],
    "suffixes": [
      "iron"
    ]
  },
  {
    "id": "gildedlance",
    "name": "Gilded Lance",
    "rarity": "Unique",
    "type": "Spear",
    "slot": "hand",
    "element": "physical",
    "set": null,
    "baseStat": "8–14 Dmg (1.00x) · Implicit: +10–18% Projectile Speed",
    "legacyBaseStat": "Pierce +1–2",
    "traits": [
      "greedy",
      "pierce",
      "iron",
      "pickup"
    ],
    "specialSpell": {
      "name": "GILDED LANCE",
      "key": "gildedlance",
      "pattern": "piercing",
      "cooldown": "600f / 10s",
      "desc": "GILDED LANCE (signature spell (periodic auto-cast)), piercing pattern, every 10s"
    },
    "lore": "Gold-tipped. It finds gold. It found the queen's treasury. Once.",
    "prefixes": [
      "pierce"
    ],
    "suffixes": [
      "greedy",
      "iron",
      "pickup"
    ]
  },
  {
    "id": "honeylance",
    "name": "Honey Lance",
    "rarity": "Unique",
    "type": "Spear",
    "slot": "hand",
    "element": "physical",
    "set": null,
    "baseStat": "8–14 Dmg (1.00x) · Implicit: +10–18% Projectile Speed",
    "legacyBaseStat": "Pierce +1–2",
    "traits": [
      "greedy",
      "pierce",
      "pickup",
      "iron"
    ],
    "specialSpell": {
      "name": "HONEY LANCE",
      "key": "honeylance",
      "pattern": "piercing",
      "cooldown": "600f / 10s",
      "desc": "HONEY LANCE (signature spell (periodic auto-cast)), piercing pattern, every 10s"
    },
    "lore": "Sticky and sharp. Honeybear's honor guard. They never let go.",
    "prefixes": [
      "pierce"
    ],
    "suffixes": [
      "greedy",
      "pickup",
      "iron"
    ]
  },
  {
    "id": "moonlance",
    "name": "Moon Lance",
    "rarity": "Unique",
    "type": "Spear",
    "slot": "hand",
    "element": "physical",
    "set": null,
    "baseStat": "8–14 Dmg (1.00x) · Implicit: +10–18% Projectile Speed",
    "legacyBaseStat": "Pierce +1–2",
    "traits": [
      "precise",
      "pierce",
      "fleet",
      "swift"
    ],
    "specialSpell": {
      "name": "MOON LANCE",
      "key": "moonlance",
      "pattern": "piercing",
      "cooldown": "600f / 10s",
      "desc": "MOON LANCE (signature spell (periodic auto-cast)), piercing pattern, every 10s"
    },
    "lore": "It strikes by moonlight. The moon approves.",
    "prefixes": [
      "precise",
      "pierce",
      "swift"
    ],
    "suffixes": [
      "fleet"
    ]
  },
  {
    "id": "mountainshard",
    "name": "Mountain Shard",
    "rarity": "Unique",
    "type": "Spear",
    "slot": "hand",
    "element": "physical",
    "set": null,
    "baseStat": "8–14 Dmg (1.00x) · Implicit: +10–18% Projectile Speed",
    "legacyBaseStat": "Pierce +1–2",
    "traits": [
      "heavy",
      "quick",
      "pierce",
      "flatdmg"
    ],
    "specialSpell": {
      "name": "MONOLITH SPIRE",
      "key": "monolithspire",
      "pattern": "piercing",
      "cooldown": "600f / 10s",
      "desc": "MONOLITH SPIRE (signature spell (periodic auto-cast)), piercing pattern, every 10s; range 410px"
    },
    "lore": "A chip off the mountain he moved. It still leans that way.",
    "prefixes": [
      "heavy",
      "quick",
      "pierce",
      "flatdmg"
    ],
    "suffixes": []
  },
  {
    "id": "nightlance",
    "name": "Night Lance",
    "rarity": "Unique",
    "type": "Spear",
    "slot": "hand",
    "element": "physical",
    "set": null,
    "baseStat": "8–14 Dmg (1.00x) · Implicit: +10–18% Projectile Speed",
    "legacyBaseStat": "Pierce +1–2",
    "traits": [
      "precise",
      "pierce",
      "fleet",
      "swift"
    ],
    "specialSpell": {
      "name": "NIGHT LANCE",
      "key": "nightlance",
      "pattern": "piercing",
      "cooldown": "600f / 10s",
      "desc": "NIGHT LANCE (signature spell (periodic auto-cast)), piercing pattern, every 10s"
    },
    "lore": "It strikes from the night. The night provides.",
    "prefixes": [
      "precise",
      "pierce",
      "swift"
    ],
    "suffixes": [
      "fleet"
    ]
  },
  {
    "id": "piercer",
    "name": "Piercer",
    "rarity": "Unique",
    "type": "Spear",
    "slot": "hand",
    "element": "physical",
    "set": null,
    "baseStat": "8–14 Dmg (1.00x) · Implicit: +10–18% Projectile Speed",
    "legacyBaseStat": "Pierce +1–2",
    "traits": [
      "quick",
      "swift",
      "pierce",
      "precise"
    ],
    "specialSpell": {
      "name": "PIERCER",
      "key": "pierce1",
      "pattern": "passive",
      "cooldown": "passive",
      "desc": "PIERCER (effect key: pierce1) (item effect (not a periodic signature spell)). Passive: your shots gain +1 pierce"
    },
    "lore": "One thrust, three enemies. Warden Hart's. He was economical.",
    "prefixes": [
      "quick",
      "swift",
      "pierce",
      "precise"
    ],
    "suffixes": []
  },
  {
    "id": "quicksilverlance",
    "name": "Quicksilver Lance",
    "rarity": "Unique",
    "type": "Spear",
    "slot": "hand",
    "element": "physical",
    "set": null,
    "baseStat": "8–14 Dmg (1.00x) · Implicit: +10–18% Projectile Speed",
    "legacyBaseStat": "Pierce +1–2",
    "traits": [
      "quick",
      "pierce",
      "projsize",
      "swift"
    ],
    "specialSpell": {
      "name": "QUICKSILVER FAN",
      "key": "quicksilverfan",
      "pattern": "fan x3",
      "cooldown": "600f / 10s",
      "desc": "QUICKSILVER FAN (signature spell (periodic auto-cast)), fan x3 pattern, every 10s"
    },
    "lore": "Faster than sight. Warden Pell's favorite. She never missed.",
    "prefixes": [
      "quick",
      "pierce",
      "projsize",
      "swift"
    ],
    "suffixes": []
  },
  {
    "id": "stormlance",
    "name": "Storm Lance",
    "rarity": "Unique",
    "type": "Spear",
    "slot": "hand",
    "element": "lightning",
    "set": null,
    "baseStat": "8–14 Dmg (1.00x) · Implicit: +10–18% Projectile Speed",
    "legacyBaseStat": "Pierce +1–2",
    "traits": [
      "shock",
      "pierce",
      "swift",
      "quick"
    ],
    "specialSpell": {
      "name": "STORM CHAIN",
      "key": "stormchain",
      "pattern": "bounce x3",
      "cooldown": "600f / 10s",
      "desc": "STORM CHAIN (signature spell (periodic auto-cast)), bounce x3 pattern, every 10s"
    },
    "lore": "Warden Maren threw it at the sky. The sky threw it back.",
    "prefixes": [
      "shock",
      "pierce",
      "swift",
      "quick"
    ],
    "suffixes": []
  },
  {
    "id": "sunfire_spear",
    "name": "Sunfire Spear",
    "rarity": "Unique",
    "type": "Spear",
    "slot": "hand",
    "element": "fire",
    "set": null,
    "baseStat": "8–14 Dmg (1.00x) · Implicit: +10–18% Projectile Speed",
    "legacyBaseStat": "Pierce +1–2",
    "traits": [
      "fireB",
      "projrange",
      "swift",
      "pierce"
    ],
    "specialSpell": {
      "name": "SUNFIRE LANCE",
      "key": "sunfirelance",
      "pattern": "piercing",
      "cooldown": "600f / 10s",
      "desc": "SUNFIRE LANCE (signature spell (periodic auto-cast)), piercing pattern, every 10s"
    },
    "lore": "Burns through ranks.",
    "prefixes": [
      "fireB",
      "projrange",
      "swift",
      "pierce"
    ],
    "suffixes": []
  },
  {
    "id": "thornlance",
    "name": "Thorn Lance",
    "rarity": "Unique",
    "type": "Spear",
    "slot": "hand",
    "element": "physical",
    "set": null,
    "baseStat": "8–14 Dmg (1.00x) · Implicit: +10–18% Projectile Speed",
    "legacyBaseStat": "Pierce +1–2",
    "traits": [
      "pierce",
      "iron",
      "heavy",
      "sturdy"
    ],
    "specialSpell": {
      "name": "THORN LANCE",
      "key": "thornlance",
      "pattern": "piercing",
      "cooldown": "600f / 10s",
      "desc": "THORN LANCE (signature spell (periodic auto-cast)), piercing pattern, every 10s"
    },
    "lore": "A thorn grown to lance-size. The garden is getting ideas.",
    "prefixes": [
      "pierce",
      "heavy"
    ],
    "suffixes": [
      "iron",
      "sturdy"
    ]
  },
  {
    "id": "tidelance",
    "name": "Tide Lance",
    "rarity": "Unique",
    "type": "Spear",
    "slot": "hand",
    "element": "physical",
    "set": null,
    "baseStat": "8–14 Dmg (1.00x) · Implicit: +10–18% Projectile Speed",
    "legacyBaseStat": "Pierce +1–2",
    "traits": [
      "pierce",
      "fleet",
      "heavy",
      "critdmg"
    ],
    "specialSpell": {
      "name": "TIDE WAVE",
      "key": "tidewave",
      "pattern": "roamer",
      "cooldown": "600f / 10s",
      "desc": "TIDE WAVE (signature spell (periodic auto-cast)), roamer pattern, every 10s"
    },
    "lore": "It rides the tide. The tide rides Leviathan. Mind the chain.",
    "prefixes": [
      "pierce",
      "heavy",
      "critdmg"
    ],
    "suffixes": [
      "fleet"
    ]
  },
  {
    "id": "voidlance",
    "name": "Void Lance",
    "rarity": "Unique",
    "type": "Spear",
    "slot": "hand",
    "element": "void",
    "set": null,
    "baseStat": "8–14 Dmg (1.00x) · Implicit: +10–18% Projectile Speed",
    "legacyBaseStat": "Pierce +1–2",
    "traits": [
      "voidt",
      "pierce",
      "quick",
      "vamp"
    ],
    "specialSpell": {
      "name": "VOID LANCE",
      "key": "voidlance",
      "pattern": "piercing",
      "cooldown": "600f / 10s",
      "desc": "VOID LANCE (signature spell (periodic auto-cast)), piercing pattern, every 10s"
    },
    "lore": "It pierces the void. The void doesn't mind. That's the scary part.",
    "prefixes": [
      "voidt",
      "pierce",
      "quick"
    ],
    "suffixes": [
      "vamp"
    ]
  },
  {
    "id": "voltaicspear",
    "name": "Voltaic Spear",
    "rarity": "Unique",
    "type": "Spear",
    "slot": "hand",
    "element": "lightning",
    "set": null,
    "baseStat": "8–14 Dmg (1.00x) · Implicit: +10–18% Projectile Speed",
    "legacyBaseStat": "Pierce +1–2",
    "traits": [
      "shock",
      "pierce",
      "quick",
      "projsize"
    ],
    "specialSpell": {
      "name": "VOLTAIC LANCE",
      "key": "voltaiclance",
      "pattern": "piercing",
      "cooldown": "600f / 10s",
      "desc": "VOLTAIC LANCE (signature spell (periodic auto-cast)), piercing pattern, every 10s"
    },
    "lore": "Thrown once. The lightning threw it back. They've been arguing since.",
    "prefixes": [
      "shock",
      "pierce",
      "quick",
      "projsize"
    ],
    "suffixes": []
  },
  {
    "id": "wyrmlance",
    "name": "Wyrm Lance",
    "rarity": "Unique",
    "type": "Spear",
    "slot": "hand",
    "element": "fire",
    "set": null,
    "baseStat": "8–14 Dmg (1.00x) · Implicit: +10–18% Projectile Speed",
    "legacyBaseStat": "Pierce +1–2",
    "traits": [
      "fireB",
      "pierce",
      "quick",
      "heavy"
    ],
    "specialSpell": {
      "name": "WYRM LANCE",
      "key": "wyrmlance",
      "pattern": "piercing",
      "cooldown": "600f / 10s",
      "desc": "WYRM LANCE (signature spell (periodic auto-cast)), piercing pattern, every 10s"
    },
    "lore": "Forged from a wyrm's tooth. The wyrm wants it back.",
    "prefixes": [
      "fireB",
      "pierce",
      "quick",
      "heavy"
    ],
    "suffixes": []
  },
  {
    "id": "bonestaff",
    "name": "Bone Staff",
    "rarity": "Unique",
    "type": "Staff",
    "slot": "hand",
    "element": "physical",
    "set": null,
    "baseStat": "13–21 Dmg (0.70x) · Implicit: +12–20% Elemental Damage",
    "legacyBaseStat": "AoE Size +8–12%",
    "traits": [
      "heavy",
      "fleet",
      "sturdy",
      "iron"
    ],
    "specialSpell": {
      "name": "BONE SUMMON",
      "key": "bonesummon",
      "pattern": "summon x1",
      "cooldown": "900f / 15s",
      "desc": "BONE SUMMON (signature spell (periodic auto-cast)), summon x1 pattern, every 15s"
    },
    "lore": "Carved from bone. Whose? The staff isn't saying.",
    "prefixes": [
      "heavy"
    ],
    "suffixes": [
      "fleet",
      "sturdy",
      "iron"
    ]
  },
  {
    "id": "crystalstaff",
    "name": "Crystal Staff",
    "rarity": "Unique",
    "type": "Staff",
    "slot": "hand",
    "element": "physical",
    "set": null,
    "baseStat": "13–21 Dmg (0.70x) · Implicit: +12–20% Elemental Damage",
    "legacyBaseStat": "AoE Size +8–12%",
    "traits": [
      "precise",
      "heavy",
      "quick",
      "swift"
    ],
    "specialSpell": {
      "name": "CRYSTAL VOLLEY",
      "key": "crystalvolley",
      "pattern": "fan x3",
      "cooldown": "600f / 10s",
      "desc": "CRYSTAL VOLLEY (signature spell (periodic auto-cast)), fan x3 pattern, every 10s"
    },
    "lore": "It focuses light. The Crystal Warden's spare lens.",
    "prefixes": [
      "precise",
      "heavy",
      "quick",
      "swift"
    ],
    "suffixes": []
  },
  {
    "id": "doomstaff",
    "name": "Doom Staff",
    "rarity": "Unique",
    "type": "Staff",
    "slot": "hand",
    "element": "physical",
    "set": null,
    "baseStat": "13–21 Dmg (0.70x) · Implicit: +12–20% Elemental Damage",
    "legacyBaseStat": "AoE Size +8–12%",
    "traits": [
      "flatdmg",
      "heavy",
      "vamp",
      "swift"
    ],
    "specialSpell": {
      "name": "DOOM NOVA",
      "key": "doomnova",
      "pattern": "ring",
      "cooldown": "900f / 15s",
      "desc": "DOOM NOVA (signature spell (periodic auto-cast)), ring pattern, every 15s"
    },
    "lore": "It dooms. The chapel's last sermon, in staff form.",
    "prefixes": [
      "flatdmg",
      "heavy",
      "swift"
    ],
    "suffixes": [
      "vamp"
    ]
  },
  {
    "id": "emberstaff",
    "name": "Ember Staff",
    "rarity": "Unique",
    "type": "Staff",
    "slot": "hand",
    "element": "fire",
    "set": null,
    "baseStat": "13–21 Dmg (0.70x) · Implicit: +12–20% Elemental Damage",
    "legacyBaseStat": "AoE Size +8–12%",
    "traits": [
      "fireA",
      "heavy",
      "quick",
      "swift"
    ],
    "specialSpell": {
      "name": "EMBER NOVA",
      "key": "embernova",
      "pattern": "ring",
      "cooldown": "600f / 10s",
      "desc": "EMBER NOVA (signature spell (periodic auto-cast)), ring pattern, every 10s"
    },
    "lore": "It burns. Lina's first staff. She outgrew it. It didn't.",
    "prefixes": [
      "fireA",
      "heavy",
      "quick",
      "swift"
    ],
    "suffixes": []
  },
  {
    "id": "gildedsceptre",
    "name": "Gilded Sceptre",
    "rarity": "Unique",
    "type": "Staff",
    "slot": "hand",
    "element": "physical",
    "set": null,
    "baseStat": "13–21 Dmg (0.70x) · Implicit: +12–20% Elemental Damage",
    "legacyBaseStat": "AoE Size +8–12%",
    "traits": [
      "greedy",
      "pickup",
      "sturdy",
      "heavy"
    ],
    "specialSpell": {
      "name": "GOLDEN RAIN",
      "key": "goldenrain",
      "pattern": "rain x7",
      "cooldown": "900f / 15s",
      "desc": "GOLDEN RAIN (signature spell (periodic auto-cast)), rain x7 pattern, every 15s"
    },
    "lore": "Gold all the way down. Like her excuses.",
    "prefixes": [
      "heavy"
    ],
    "suffixes": [
      "greedy",
      "pickup",
      "sturdy"
    ]
  },
  {
    "id": "gildedstaff",
    "name": "Gilded Staff",
    "rarity": "Unique",
    "type": "Staff",
    "slot": "hand",
    "element": "physical",
    "set": null,
    "baseStat": "13–21 Dmg (0.70x) · Implicit: +12–20% Elemental Damage",
    "legacyBaseStat": "AoE Size +8–12%",
    "traits": [
      "greedy",
      "pickup",
      "heavy",
      "iron"
    ],
    "specialSpell": {
      "name": "GILDED NOVA",
      "key": "gildednova",
      "pattern": "ring",
      "cooldown": "600f / 10s",
      "desc": "GILDED NOVA (signature spell (periodic auto-cast)), ring pattern, every 10s"
    },
    "lore": "Gold staff. The queen's tax collectors. They taxed the magic too.",
    "prefixes": [
      "heavy"
    ],
    "suffixes": [
      "greedy",
      "pickup",
      "iron"
    ]
  },
  {
    "id": "glacierstaff",
    "name": "Glacier Staff",
    "rarity": "Unique",
    "type": "Staff",
    "slot": "hand",
    "element": "ice",
    "set": null,
    "baseStat": "13–21 Dmg (0.70x) · Implicit: +12–20% Elemental Damage",
    "legacyBaseStat": "AoE Size +8–12%",
    "traits": [
      "frostB",
      "iron",
      "sturdy",
      "fleet"
    ],
    "specialSpell": {
      "name": "GLACIER NOVA",
      "key": "glaciernova",
      "pattern": "ring",
      "cooldown": "900f / 15s",
      "desc": "GLACIER NOVA (signature spell (periodic auto-cast)), ring pattern, every 15s"
    },
    "lore": "It freezes. The east door's last winter, bottled.",
    "prefixes": [
      "frostB"
    ],
    "suffixes": [
      "iron",
      "sturdy",
      "fleet"
    ]
  },
  {
    "id": "honeystaff",
    "name": "Honey Staff",
    "rarity": "Unique",
    "type": "Staff",
    "slot": "hand",
    "element": "physical",
    "set": null,
    "baseStat": "13–21 Dmg (0.70x) · Implicit: +12–20% Elemental Damage",
    "legacyBaseStat": "AoE Size +8–12%",
    "traits": [
      "greedy",
      "iron",
      "pickup",
      "heavy"
    ],
    "specialSpell": {
      "name": "HONEY NOVA",
      "key": "honeynova",
      "pattern": "ring",
      "cooldown": "600f / 10s",
      "desc": "HONEY NOVA (signature spell (periodic auto-cast)), ring pattern, every 10s"
    },
    "lore": "Sweet staff. Honeybear's court. Everything sticks.",
    "prefixes": [
      "heavy"
    ],
    "suffixes": [
      "greedy",
      "iron",
      "pickup"
    ]
  },
  {
    "id": "moonstaff",
    "name": "Moon Staff",
    "rarity": "Unique",
    "type": "Staff",
    "slot": "hand",
    "element": "physical",
    "set": null,
    "baseStat": "13–21 Dmg (0.70x) · Implicit: +12–20% Elemental Damage",
    "legacyBaseStat": "AoE Size +8–12%",
    "traits": [
      "precise",
      "heavy",
      "swift",
      "fleet"
    ],
    "specialSpell": {
      "name": "MOON NOVA",
      "key": "moonnova",
      "pattern": "ring",
      "cooldown": "600f / 10s",
      "desc": "MOON NOVA (signature spell (periodic auto-cast)), ring pattern, every 10s"
    },
    "lore": "It channels moonlight. The pack-shamans' focus.",
    "prefixes": [
      "precise",
      "heavy",
      "swift"
    ],
    "suffixes": [
      "fleet"
    ]
  },
  {
    "id": "prismstaff",
    "name": "Prism Staff",
    "rarity": "Unique",
    "type": "Staff",
    "slot": "hand",
    "element": "physical",
    "set": null,
    "baseStat": "13–21 Dmg (0.70x) · Implicit: +12–20% Elemental Damage",
    "legacyBaseStat": "AoE Size +8–12%",
    "traits": [
      "precise",
      "critdmg",
      "swift",
      "quick"
    ],
    "specialSpell": {
      "name": "PRISM VOLLEY",
      "key": "prismvolley",
      "pattern": "fan x5",
      "cooldown": "600f / 10s",
      "desc": "PRISM VOLLEY (signature spell (periodic auto-cast)), fan x5 pattern, every 10s"
    },
    "lore": "Light bends. So do its bolts. So did the Warden's morals.",
    "prefixes": [
      "precise",
      "critdmg",
      "swift",
      "quick"
    ],
    "suffixes": []
  },
  {
    "id": "quicksilverstaff",
    "name": "Quicksilver Staff",
    "rarity": "Unique",
    "type": "Staff",
    "slot": "hand",
    "element": "physical",
    "set": null,
    "baseStat": "13–21 Dmg (0.70x) · Implicit: +12–20% Elemental Damage",
    "legacyBaseStat": "AoE Size +8–12%",
    "traits": [
      "quick",
      "heavy",
      "swift",
      "projsize"
    ],
    "specialSpell": {
      "name": "QUICKSILVER SPIRAL",
      "key": "quicksilverspiral",
      "pattern": "spiral",
      "cooldown": "600f / 10s",
      "desc": "QUICKSILVER SPIRAL (signature spell (periodic auto-cast)), spiral pattern, every 10s"
    },
    "lore": "Faster than thought. Warden Pell's. Obviously.",
    "prefixes": [
      "quick",
      "heavy",
      "swift",
      "projsize"
    ],
    "suffixes": []
  },
  {
    "id": "seekingstaff",
    "name": "Seeking Staff",
    "rarity": "Unique",
    "type": "Staff",
    "slot": "hand",
    "element": "physical",
    "set": null,
    "baseStat": "13–21 Dmg (0.70x) · Implicit: +12–20% Elemental Damage",
    "legacyBaseStat": "AoE Size +8–12%",
    "traits": [
      "critdmg",
      "heavy",
      "swift",
      "quick"
    ],
    "specialSpell": {
      "name": "SEEKING BOLT",
      "key": "seekingbolt",
      "pattern": "arc",
      "cooldown": "600f / 10s",
      "desc": "SEEKING BOLT (signature spell (periodic auto-cast)), sweeping arc pattern, every 10s"
    },
    "lore": "It seeks. It found the ninth warden. She wishes it hadn't.",
    "prefixes": [
      "critdmg",
      "heavy",
      "swift",
      "quick"
    ],
    "suffixes": []
  },
  {
    "id": "sunfire_staff",
    "name": "Sunfire Staff",
    "rarity": "Unique",
    "type": "Staff",
    "slot": "hand",
    "element": "fire",
    "set": null,
    "baseStat": "13–21 Dmg (0.70x) · Implicit: +12–20% Elemental Damage",
    "legacyBaseStat": "AoE Size +8–12%",
    "traits": [
      "fireA",
      "aura",
      "eledmg",
      "skilllvl"
    ],
    "specialSpell": {
      "name": "SUNFIRE RAIN",
      "key": "sunfirerain",
      "pattern": "rain x3",
      "cooldown": "900f / 15s",
      "desc": "SUNFIRE RAIN (signature spell (periodic auto-cast)), rain x3 pattern, every 15s"
    },
    "lore": "The sun's own scepter.",
    "prefixes": [
      "fireA",
      "eledmg",
      "skilllvl"
    ],
    "suffixes": [
      "aura"
    ]
  },
  {
    "id": "stormstaff",
    "name": "Tempest Staff",
    "rarity": "Unique",
    "type": "Staff",
    "slot": "hand",
    "element": "lightning",
    "set": null,
    "baseStat": "13–21 Dmg (0.70x) · Implicit: +12–20% Elemental Damage",
    "legacyBaseStat": "AoE Size +10–15%",
    "traits": [
      "heavy",
      "shock",
      "swift",
      "quick"
    ],
    "specialSpell": {
      "name": "TEMPEST",
      "key": "tempest",
      "pattern": "passive",
      "cooldown": "passive",
      "desc": "TEMPEST (item effect (not a periodic signature spell)). Periodic: tempest bolts strike nearby enemies (element of the firing weapon)"
    },
    "lore": "The Conductor's rehearsal baton. The storm learned its part.",
    "prefixes": [
      "heavy",
      "shock",
      "swift",
      "quick"
    ],
    "suffixes": []
  },
  {
    "id": "thornstaff",
    "name": "Thorn Staff",
    "rarity": "Unique",
    "type": "Staff",
    "slot": "hand",
    "element": "physical",
    "set": null,
    "baseStat": "13–21 Dmg (0.70x) · Implicit: +12–20% Elemental Damage",
    "legacyBaseStat": "AoE Size +8–12%",
    "traits": [
      "heavy",
      "iron",
      "sturdy",
      "fleet"
    ],
    "specialSpell": {
      "name": "THORN NOVA",
      "key": "thornnova",
      "pattern": "ring",
      "cooldown": "600f / 10s",
      "desc": "THORN NOVA (signature spell (periodic auto-cast)), ring pattern, every 10s"
    },
    "lore": "It grows thorns. The gardeners' walking stick.",
    "prefixes": [
      "heavy"
    ],
    "suffixes": [
      "iron",
      "sturdy",
      "fleet"
    ]
  },
  {
    "id": "thunderstaff",
    "name": "Thunder Staff",
    "rarity": "Unique",
    "type": "Staff",
    "slot": "hand",
    "element": "lightning",
    "set": null,
    "baseStat": "13–21 Dmg (0.70x) · Implicit: +12–20% Elemental Damage",
    "legacyBaseStat": "AoE Size +8–12%",
    "traits": [
      "shock",
      "heavy",
      "swift",
      "quick"
    ],
    "specialSpell": {
      "name": "THUNDER NOVA",
      "key": "thundernova",
      "pattern": "ring",
      "cooldown": "600f / 10s",
      "desc": "THUNDER NOVA (signature spell (periodic auto-cast)), ring pattern, every 10s"
    },
    "lore": "It calls thunder. Warden Maren's. She liked the noise.",
    "prefixes": [
      "shock",
      "heavy",
      "swift",
      "quick"
    ],
    "suffixes": []
  },
  {
    "id": "tidestaff",
    "name": "Tide Staff",
    "rarity": "Unique",
    "type": "Staff",
    "slot": "hand",
    "element": "physical",
    "set": null,
    "baseStat": "13–21 Dmg (0.70x) · Implicit: +12–20% Elemental Damage",
    "legacyBaseStat": "AoE Size +8–12%",
    "traits": [
      "heavy",
      "critdmg",
      "swift",
      "fleet"
    ],
    "specialSpell": {
      "name": "TIDE NOVA",
      "key": "tidenova",
      "pattern": "ring",
      "cooldown": "600f / 10s",
      "desc": "TIDE NOVA (signature spell (periodic auto-cast)), ring pattern, every 10s"
    },
    "lore": "It commands the tide. The tide pretends to listen.",
    "prefixes": [
      "heavy",
      "critdmg",
      "swift"
    ],
    "suffixes": [
      "fleet"
    ]
  },
  {
    "id": "voidstaff",
    "name": "Void Staff",
    "rarity": "Unique",
    "type": "Staff",
    "slot": "hand",
    "element": "void",
    "set": null,
    "baseStat": "13–21 Dmg (0.70x) · Implicit: +12–20% Elemental Damage",
    "legacyBaseStat": "AoE Size +8–12%",
    "traits": [
      "voidt",
      "heavy",
      "eledmg",
      "quick"
    ],
    "specialSpell": {
      "name": "VOID NOVA",
      "key": "voidnova",
      "pattern": "ring",
      "cooldown": "600f / 10s",
      "desc": "VOID NOVA (signature spell (periodic auto-cast)), ring pattern, every 10s"
    },
    "lore": "It opens the void. The Jester's doorstop.",
    "prefixes": [
      "voidt",
      "heavy",
      "eledmg",
      "quick"
    ],
    "suffixes": []
  },
  {
    "id": "assassinsblade",
    "name": "Assassin's Blade",
    "rarity": "Unique",
    "type": "Sword",
    "slot": "hand",
    "element": "physical",
    "set": null,
    "baseStat": "9–15 Dmg (1.00x) · Implicit: +10–20% Enhanced Damage",
    "legacyBaseStat": "Bullet Speed +8–12%",
    "traits": [
      "precise",
      "flatdmg",
      "pierce",
      "iron"
    ],
    "specialSpell": {
      "name": "ASSASSIN'S STRIKE",
      "key": "assassinstrike",
      "pattern": "single",
      "cooldown": "450f / 7.5s",
      "desc": "ASSASSIN'S STRIKE (signature spell (periodic auto-cast)), single pattern, every 7.5s"
    },
    "lore": "One cut. No second. The ninth warden's last argument.",
    "prefixes": [
      "precise",
      "flatdmg",
      "pierce"
    ],
    "suffixes": [
      "iron"
    ]
  },
  {
    "id": "bearclaw",
    "name": "Bear Claw",
    "rarity": "Unique",
    "type": "Sword",
    "slot": "hand",
    "element": "physical",
    "set": null,
    "baseStat": "9–15 Dmg (1.00x) · Implicit: +10–20% Enhanced Damage",
    "legacyBaseStat": "Bullet Speed +8–12%",
    "traits": [
      "heavy",
      "iron",
      "vamp",
      "flatdmg"
    ],
    "specialSpell": {
      "name": "BEAR CLAW",
      "key": "bearclaw",
      "pattern": "fan x3",
      "cooldown": "600f / 10s",
      "desc": "BEAR CLAW (signature spell (periodic auto-cast)), fan x3 pattern, every 10s"
    },
    "lore": "Honeybear's claw. It still drips. The bees follow it.",
    "prefixes": [
      "heavy",
      "flatdmg"
    ],
    "suffixes": [
      "iron",
      "vamp"
    ]
  },
  {
    "id": "brambleblade",
    "name": "Bramble Blade",
    "rarity": "Unique",
    "type": "Sword",
    "slot": "hand",
    "element": "physical",
    "set": null,
    "baseStat": "9–15 Dmg (1.00x) · Implicit: +10–20% Enhanced Damage",
    "legacyBaseStat": "Bullet Speed +8–12%",
    "traits": [
      "iron",
      "swift",
      "vamp",
      "pierce"
    ],
    "specialSpell": {
      "name": "BRAMBLE SLASH",
      "key": "brambleslash",
      "pattern": "fan x3",
      "cooldown": "600f / 10s",
      "desc": "BRAMBLE SLASH (signature spell (periodic auto-cast)), fan x3 pattern, every 10s"
    },
    "lore": "The thorns grow toward warm things. This one grew toward you.",
    "prefixes": [
      "swift",
      "pierce"
    ],
    "suffixes": [
      "iron",
      "vamp"
    ]
  },
  {
    "id": "brinecutlass",
    "name": "Brine Cutlass",
    "rarity": "Unique",
    "type": "Sword",
    "slot": "hand",
    "element": "ice",
    "set": null,
    "baseStat": "9–15 Dmg (1.00x) · Implicit: +10–20% Enhanced Damage",
    "legacyBaseStat": "Bullet Speed +8–12%",
    "traits": [
      "frostB",
      "quick",
      "swift",
      "iron"
    ],
    "specialSpell": {
      "name": "SEA SHANTY",
      "key": "seashanty",
      "pattern": "passive",
      "cooldown": "600f / 10s",
      "desc": "SEA SHANTY (signature spell (periodic auto-cast)), every 10s. Cone shock cast from the item (telegraphed cone). One of the three original signature spells — implemented in its own cast function, so no pattern field in the spell table"
    },
    "lore": "Brinebeard's cutlass. It sang the SEA SHANTY once. The sea sang back.",
    "prefixes": [
      "frostB",
      "quick",
      "swift"
    ],
    "suffixes": [
      "iron"
    ]
  },
  {
    "id": "bullwhip",
    "name": "Bullwhip",
    "rarity": "Unique",
    "type": "Sword",
    "slot": "hand",
    "element": "physical",
    "set": null,
    "baseStat": "9–15 Dmg (1.00x) · Implicit: +10–20% Enhanced Damage",
    "legacyBaseStat": "AoE Size +8–12%",
    "traits": [
      "heavy",
      "iron",
      "pierce",
      "greedy"
    ],
    "specialSpell": {
      "name": "WHIP LASH",
      "key": "indie",
      "pattern": "passive",
      "cooldown": "passive",
      "desc": "WHIP LASH (item effect (not a periodic signature spell)). Periodic Whip Lash cast (Indie Jones signature effect, §29.146)"
    },
    "lore": "It dragged the fight to her. The fight regrets it.",
    "prefixes": [
      "heavy",
      "pierce"
    ],
    "suffixes": [
      "iron",
      "greedy"
    ]
  },
  {
    "id": "candycane",
    "name": "Candy Cane",
    "rarity": "Unique",
    "type": "Sword",
    "slot": "hand",
    "element": "fire",
    "set": null,
    "baseStat": "9–15 Dmg (1.00x) · Implicit: +10–20% Enhanced Damage",
    "legacyBaseStat": "Bullet Speed +8–12%",
    "traits": [
      "fireA",
      "swift",
      "heavy",
      "eledmg"
    ],
    "specialSpell": {
      "name": "SUGAR STORM",
      "key": "sugarstorm",
      "pattern": "fan x5",
      "cooldown": "900f / 15s",
      "desc": "SUGAR STORM (signature spell (periodic auto-cast)), fan x5 pattern, every 15s"
    },
    "lore": "Sweet, sharp, slightly sticky. Like her advice.",
    "prefixes": [
      "fireA",
      "swift",
      "heavy",
      "eledmg"
    ],
    "suffixes": []
  },
  {
    "id": "duelistrapier",
    "name": "Duelist's Rapier",
    "rarity": "Unique",
    "type": "Sword",
    "slot": "hand",
    "element": "physical",
    "set": null,
    "baseStat": "9–15 Dmg (1.00x) · Implicit: +10–20% Enhanced Damage",
    "legacyBaseStat": "Bullet Speed +8–12%",
    "traits": [
      "precise",
      "swift",
      "iron",
      "fleet"
    ],
    "specialSpell": {
      "name": "RIPOSTE",
      "key": "riposte",
      "pattern": "boomerang",
      "cooldown": "600f / 10s",
      "desc": "RIPOSTE (signature spell (periodic auto-cast)), boomerang pattern, every 10s"
    },
    "lore": "The duel ends at the first touch. Ronin's student. Briefly.",
    "prefixes": [
      "precise",
      "swift"
    ],
    "suffixes": [
      "iron",
      "fleet"
    ]
  },
  {
    "id": "fallenblade",
    "name": "Fallen Blade",
    "rarity": "Unique",
    "type": "Sword",
    "slot": "hand",
    "element": "physical",
    "set": null,
    "baseStat": "9–15 Dmg (1.00x) · Implicit: +10–20% Enhanced Damage",
    "legacyBaseStat": "Bullet Speed +8–12%",
    "traits": [
      "vamp",
      "swift",
      "heavy",
      "pierce"
    ],
    "specialSpell": {
      "name": "BLEED",
      "key": "fallenbleed",
      "pattern": "passive",
      "cooldown": "passive",
      "desc": "BLEED (item effect (not a periodic signature spell)). On hit: first hit on each enemy makes it bleed (damage over time, 1 dmg / 30 frames)"
    },
    "lore": "The blade Ronin dropped. It still remembers duels.",
    "prefixes": [
      "swift",
      "heavy",
      "pierce"
    ],
    "suffixes": [
      "vamp"
    ]
  },
  {
    "id": "hollowblade",
    "name": "Hollow Blade",
    "rarity": "Unique",
    "type": "Sword",
    "slot": "hand",
    "element": "physical",
    "set": null,
    "baseStat": "9–15 Dmg (1.00x) · Implicit: +10–20% Enhanced Damage",
    "legacyBaseStat": "Fire Rate +8–12%",
    "traits": [
      "pierce",
      "heavy",
      "swift",
      "precise"
    ],
    "specialSpell": {
      "name": "HOLLOW GATE",
      "key": "hollowgate",
      "pattern": "single",
      "cooldown": "900f / 15s",
      "desc": "HOLLOW GATE (signature spell (periodic auto-cast)), single pattern, every 15s"
    },
    "lore": "It cuts toward the Hollow. Everything down here does, eventually.",
    "prefixes": [
      "pierce",
      "heavy",
      "swift",
      "precise"
    ],
    "suffixes": []
  },
  {
    "id": "nulledge",
    "name": "Null Edge",
    "rarity": "Unique",
    "type": "Sword",
    "slot": "hand",
    "element": "void",
    "set": null,
    "baseStat": "9–15 Dmg (1.00x) · Implicit: +10–20% Enhanced Damage",
    "legacyBaseStat": "Bullet Speed +8–12%",
    "traits": [
      "voidt",
      "quick",
      "vamp",
      "pierce"
    ],
    "specialSpell": {
      "name": "NULL EDGE",
      "key": "nulledge",
      "pattern": "piercing",
      "cooldown": "600f / 10s",
      "desc": "NULL EDGE (signature spell (periodic auto-cast)), piercing pattern, every 10s"
    },
    "lore": "The edge of nothing. The cut stays cut. So does the silence.",
    "prefixes": [
      "voidt",
      "quick",
      "pierce"
    ],
    "suffixes": [
      "vamp"
    ]
  },
  {
    "id": "pyrebrand",
    "name": "Pyrebrand",
    "rarity": "Unique",
    "type": "Sword",
    "slot": "hand",
    "element": "fire",
    "set": null,
    "baseStat": "9–15 Dmg (1.00x) · Implicit: +10–20% Enhanced Damage",
    "legacyBaseStat": "Bullet Speed +8–12%",
    "traits": [
      "fireB",
      "heavy",
      "quick",
      "flatdmg"
    ],
    "specialSpell": {
      "name": "PYRE SLASH",
      "key": "pyreslash",
      "pattern": "fan x3",
      "cooldown": "600f / 10s",
      "desc": "PYRE SLASH (signature spell (periodic auto-cast)), fan x3 pattern, every 10s"
    },
    "lore": "Branded by the pyre. It burns on both ends. Like Lina's temper.",
    "prefixes": [
      "fireB",
      "heavy",
      "quick",
      "flatdmg"
    ],
    "suffixes": []
  },
  {
    "id": "quicksilverblade",
    "name": "Quicksilver Blade",
    "rarity": "Unique",
    "type": "Sword",
    "slot": "hand",
    "element": "physical",
    "set": null,
    "baseStat": "9–15 Dmg (1.00x) · Implicit: +10–20% Enhanced Damage",
    "legacyBaseStat": "Bullet Speed +8–12%",
    "traits": [
      "cdr",
      "quick",
      "projsize",
      "iron"
    ],
    "specialSpell": {
      "name": "QUICKSILVER SLASH",
      "key": "quicksilverslash",
      "pattern": "single",
      "cooldown": "450f / 7.5s",
      "desc": "QUICKSILVER SLASH (signature spell (periodic auto-cast)), single pattern, every 7.5s"
    },
    "lore": "Liquid metal. Pell's. It was already where she aimed.",
    "prefixes": [
      "quick",
      "projsize"
    ],
    "suffixes": [
      "cdr",
      "iron"
    ]
  },
  {
    "id": "seppukublade",
    "name": "Seppuku Blade",
    "rarity": "Unique",
    "type": "Sword",
    "slot": "hand",
    "element": "physical",
    "set": null,
    "baseStat": "9–15 Dmg (1.00x) · Implicit: +10–20% Enhanced Damage",
    "legacyBaseStat": "Bullet Speed +8–12%",
    "traits": [
      "iron",
      "swift",
      "vamp",
      "pierce"
    ],
    "specialSpell": {
      "name": "SEPPUKU BLADE",
      "key": "seppukublade",
      "pattern": "piercing",
      "cooldown": "600f / 10s",
      "desc": "SEPPUKU BLADE (signature spell (periodic auto-cast)), piercing pattern, every 10s"
    },
    "lore": "The second blade. He never used it. That's the tragedy.",
    "prefixes": [
      "swift",
      "pierce"
    ],
    "suffixes": [
      "iron",
      "vamp"
    ]
  },
  {
    "id": "squeakhammer",
    "name": "Squeak Hammer",
    "rarity": "Unique",
    "type": "Sword",
    "slot": "hand",
    "element": "physical",
    "set": null,
    "baseStat": "9–15 Dmg (1.00x) · Implicit: +10–20% Enhanced Damage",
    "legacyBaseStat": "Fire Rate +8–12%",
    "traits": [
      "swift",
      "greedy",
      "quick",
      "heavy"
    ],
    "specialSpell": {
      "name": "SQUEAK KNOCKBACK",
      "key": "squeak",
      "pattern": "passive",
      "cooldown": "passive",
      "desc": "SQUEAK KNOCKBACK (item effect (not a periodic signature spell)). On hit: knocks back ALL nearby enemies (200px radius, 30px push)"
    },
    "lore": "The Jester's hammer. Squeaks on impact. Devastating.",
    "prefixes": [
      "swift",
      "quick",
      "heavy"
    ],
    "suffixes": [
      "greedy"
    ]
  },
  {
    "id": "stormbrand",
    "name": "Stormbrand",
    "rarity": "Unique",
    "type": "Sword",
    "slot": "hand",
    "element": "lightning",
    "set": null,
    "baseStat": "9–15 Dmg (1.00x) · Implicit: +10–20% Enhanced Damage",
    "legacyBaseStat": "Bullet Speed +8–12%",
    "traits": [
      "shock",
      "swift",
      "quick",
      "fleet"
    ],
    "specialSpell": {
      "name": "STORM SLASH",
      "key": "stormslash",
      "pattern": "fan x3",
      "cooldown": "600f / 10s",
      "desc": "STORM SLASH (signature spell (periodic auto-cast)), fan x3 pattern, every 10s"
    },
    "lore": "Struck by lightning twice. The third time it struck back. Maren's.",
    "prefixes": [
      "shock",
      "swift",
      "quick"
    ],
    "suffixes": [
      "fleet"
    ]
  },
  {
    "id": "stormreaver",
    "name": "Stormreaver",
    "rarity": "Unique",
    "type": "Sword",
    "slot": "hand",
    "element": "lightning",
    "set": null,
    "baseStat": "9–15 Dmg (1.00x) · Implicit: +10–20% Enhanced Damage",
    "legacyBaseStat": "Bullet Speed +8–12%",
    "traits": [
      "shock",
      "swift",
      "quick",
      "fleet"
    ],
    "specialSpell": {
      "name": "STORM REAVER",
      "key": "stormreaver",
      "pattern": "spiral",
      "cooldown": "600f / 10s",
      "desc": "STORM REAVER (signature spell (periodic auto-cast)), spiral pattern, every 10s"
    },
    "lore": "It reaves the storm. The storm reaves back. Maren's last.",
    "prefixes": [
      "shock",
      "swift",
      "quick"
    ],
    "suffixes": [
      "fleet"
    ]
  },
  {
    "id": "wintersedge",
    "name": "Winter's Edge",
    "rarity": "Unique",
    "type": "Sword",
    "slot": "hand",
    "element": "ice",
    "set": null,
    "baseStat": "9–15 Dmg (1.00x) · Implicit: +10–20% Enhanced Damage",
    "legacyBaseStat": "Bullet Speed +8–12%",
    "traits": [
      "frostA",
      "iron",
      "quick",
      "flatdmg"
    ],
    "specialSpell": {
      "name": "WINTER'S EDGE",
      "key": "winteredge",
      "pattern": "fan x3",
      "cooldown": "600f / 10s",
      "desc": "WINTER'S EDGE (signature spell (periodic auto-cast)), fan x3 pattern, every 10s"
    },
    "lore": "The edge of winter. Frostbite's. It cuts and stays cut.",
    "prefixes": [
      "frostA",
      "quick",
      "flatdmg"
    ],
    "suffixes": [
      "iron"
    ]
  },
  {
    "id": "baton",
    "name": "Baton of Endings",
    "rarity": "Unique",
    "type": "Wand",
    "slot": "hand",
    "element": "physical",
    "set": null,
    "baseStat": "7–12 Dmg (1.10x) · Implicit: +12–20% Signature Damage",
    "legacyBaseStat": "AoE Size +8–12%",
    "traits": [
      "heavy",
      "swift",
      "quick",
      "cdr"
    ],
    "specialSpell": {
      "name": "MUSICAL CHORD",
      "key": "chord",
      "pattern": "passive",
      "cooldown": "passive",
      "desc": "MUSICAL CHORD (item effect (not a periodic signature spell)). Periodic cast: a 4-note chord of bolts in a row, every 600 frames (10s)"
    },
    "lore": "The Conductor's baton. Every end has a score.",
    "prefixes": [
      "heavy",
      "swift",
      "quick"
    ],
    "suffixes": [
      "cdr"
    ]
  },
  {
    "id": "bloomwand",
    "name": "Bloom Wand",
    "rarity": "Unique",
    "type": "Wand",
    "slot": "hand",
    "element": "physical",
    "set": null,
    "baseStat": "7–12 Dmg (1.10x) · Implicit: +12–20% Signature Damage",
    "legacyBaseStat": "AoE Size +8–12%",
    "traits": [
      "heavy",
      "iron",
      "greedy",
      "sturdy"
    ],
    "specialSpell": {
      "name": "BLOOM",
      "key": "bloomsummon",
      "pattern": "summon x1",
      "cooldown": "900f / 15s",
      "desc": "BLOOM (signature spell (periodic auto-cast)), summon x1 pattern, every 15s"
    },
    "lore": "The Thorn Regent's gardeners carried these. Things grew. Things.",
    "prefixes": [
      "heavy"
    ],
    "suffixes": [
      "iron",
      "greedy",
      "sturdy"
    ]
  },
  {
    "id": "chronomancerswand",
    "name": "Chronomancer's Wand",
    "rarity": "Unique",
    "type": "Wand",
    "slot": "hand",
    "element": "physical",
    "set": null,
    "baseStat": "7–12 Dmg (1.10x) · Implicit: +12–20% Signature Damage",
    "legacyBaseStat": "Fire Rate +8–12%",
    "traits": [
      "cdr",
      "swift",
      "quick",
      "critdmg"
    ],
    "specialSpell": {
      "name": "CHRONO BOLT",
      "key": "chronobolt",
      "pattern": "single",
      "cooldown": "450f / 7.5s",
      "desc": "CHRONO BOLT (signature spell (periodic auto-cast)), single pattern, every 7.5s"
    },
    "lore": "It casts tomorrow's spell today. The Oracle's spare.",
    "prefixes": [
      "swift",
      "quick",
      "critdmg"
    ],
    "suffixes": [
      "cdr"
    ]
  },
  {
    "id": "emberwand",
    "name": "Ember Wand",
    "rarity": "Unique",
    "type": "Wand",
    "slot": "hand",
    "element": "fire",
    "set": null,
    "baseStat": "7–12 Dmg (1.10x) · Implicit: +12–20% Signature Damage",
    "legacyBaseStat": "AoE Size +8–12%",
    "traits": [
      "fireA",
      "heavy",
      "swift",
      "quick"
    ],
    "specialSpell": {
      "name": "EMBER BOLT",
      "key": "emberbolt",
      "pattern": "single",
      "cooldown": "600f / 10s",
      "desc": "EMBER BOLT (signature spell (periodic auto-cast)), single pattern, every 10s"
    },
    "lore": "Warden Hart's wand. He warmed his hands on it for thirty years.",
    "prefixes": [
      "fireA",
      "heavy",
      "swift",
      "quick"
    ],
    "suffixes": []
  },
  {
    "id": "galvanicstormwand",
    "name": "Galvanic Storm Wand",
    "rarity": "Unique",
    "type": "Wand",
    "slot": "hand",
    "element": "lightning",
    "set": null,
    "baseStat": "7–12 Dmg (1.10x) · Implicit: +12–20% Signature Damage",
    "legacyBaseStat": "Crit Chance +8–12%",
    "traits": [
      "shock",
      "eledmg",
      "swift",
      "critdmg"
    ],
    "specialSpell": {
      "name": "GALVANIC STORM",
      "key": "galvanicstorm",
      "pattern": "zigzag",
      "cooldown": "600f / 10s",
      "desc": "GALVANIC STORM (signature spell (periodic auto-cast)), zigzag pattern, every 10s"
    },
    "lore": "The current that never rests. Neither did Maren.",
    "prefixes": [
      "shock",
      "eledmg",
      "swift",
      "critdmg"
    ],
    "suffixes": []
  },
  {
    "id": "gildedwand",
    "name": "Gilded Wand",
    "rarity": "Unique",
    "type": "Wand",
    "slot": "hand",
    "element": "physical",
    "set": null,
    "baseStat": "7–12 Dmg (1.10x) · Implicit: +12–20% Signature Damage",
    "legacyBaseStat": "AoE Size +8–12%",
    "traits": [
      "greedy",
      "pickup",
      "swift",
      "iron"
    ],
    "specialSpell": {
      "name": "GILDED BOLT",
      "key": "gildedbolt",
      "pattern": "single",
      "cooldown": "600f / 10s",
      "desc": "GILDED BOLT (signature spell (periodic auto-cast)), single pattern, every 10s"
    },
    "lore": "Gold in, gold out. The Banana Queen's tax collectors carried them.",
    "prefixes": [
      "swift"
    ],
    "suffixes": [
      "greedy",
      "pickup",
      "iron"
    ]
  },
  {
    "id": "glacialshard",
    "name": "Glacial Shard",
    "rarity": "Unique",
    "type": "Wand",
    "slot": "hand",
    "element": "ice",
    "set": null,
    "baseStat": "7–12 Dmg (1.10x) · Implicit: +12–20% Signature Damage",
    "legacyBaseStat": "Crit Chance +8–12%",
    "traits": [
      "frostB",
      "quick",
      "iron",
      "fleet"
    ],
    "specialSpell": {
      "name": "CHILL SHOT",
      "key": "chillshot",
      "pattern": "passive",
      "cooldown": "passive",
      "desc": "CHILL SHOT (effect key: chillshot) (item effect (not a periodic signature spell)). On hit: shots slow the enemy (slow 120 frames)"
    },
    "lore": "A splinter of Frostbite's heart. It melts a little every spring.",
    "prefixes": [
      "frostB",
      "quick"
    ],
    "suffixes": [
      "iron",
      "fleet"
    ]
  },
  {
    "id": "glacierwand",
    "name": "Glacier Wand",
    "rarity": "Unique",
    "type": "Wand",
    "slot": "hand",
    "element": "ice",
    "set": null,
    "baseStat": "7–12 Dmg (1.10x) · Implicit: +12–20% Signature Damage",
    "legacyBaseStat": "AoE Size +8–12%",
    "traits": [
      "frostB",
      "iron",
      "sturdy",
      "fleet"
    ],
    "specialSpell": {
      "name": "GLACIER BOLT",
      "key": "glacierbolt",
      "pattern": "single",
      "cooldown": "600f / 10s",
      "desc": "GLACIER BOLT (signature spell (periodic auto-cast)), single pattern, every 10s"
    },
    "lore": "It froze the east door shut. The wardens thanked it. Then cursed it.",
    "prefixes": [
      "frostB"
    ],
    "suffixes": [
      "iron",
      "sturdy",
      "fleet"
    ]
  },
  {
    "id": "honeydipper",
    "name": "Honey Dipper",
    "rarity": "Unique",
    "type": "Wand",
    "slot": "hand",
    "element": "physical",
    "set": null,
    "baseStat": "7–12 Dmg (1.10x) · Implicit: +12–20% Signature Damage",
    "legacyBaseStat": "Magic Find +12–19%",
    "traits": [
      "greedy",
      "pickup",
      "iron",
      "heavy"
    ],
    "specialSpell": {
      "name": "TECHIES MINES",
      "key": "honeymines",
      "pattern": "passive",
      "cooldown": "passive",
      "desc": "TECHIES MINES (honey mines) (item effect (not a periodic signature spell)). Periodic: lays honey mines that explode and slow enemies"
    },
    "lore": "Honeybear's dipper. Everything sticks to it, even luck.",
    "prefixes": [
      "heavy"
    ],
    "suffixes": [
      "greedy",
      "pickup",
      "iron"
    ]
  },
  {
    "id": "honeywand",
    "name": "Honey Wand",
    "rarity": "Unique",
    "type": "Wand",
    "slot": "hand",
    "element": "physical",
    "set": null,
    "baseStat": "7–12 Dmg (1.10x) · Implicit: +12–20% Signature Damage",
    "legacyBaseStat": "AoE Size +8–12%",
    "traits": [
      "greedy",
      "iron",
      "pickup",
      "critdmg"
    ],
    "specialSpell": {
      "name": "HONEY SWARM",
      "key": "honeyswarm",
      "pattern": "summon x2",
      "cooldown": "900f / 15s",
      "desc": "HONEY SWARM (signature spell (periodic auto-cast)), summon x2 pattern, every 15s"
    },
    "lore": "Honeybear's court wizards. Their spells stuck. Literally.",
    "prefixes": [
      "critdmg"
    ],
    "suffixes": [
      "greedy",
      "iron",
      "pickup"
    ]
  },
  {
    "id": "inkwand",
    "name": "Ink Wand",
    "rarity": "Unique",
    "type": "Wand",
    "slot": "hand",
    "element": "ice",
    "set": null,
    "baseStat": "7–12 Dmg (1.10x) · Implicit: +12–20% Signature Damage",
    "legacyBaseStat": "AoE Size +8–12%",
    "traits": [
      "frostA",
      "eledmg",
      "swift",
      "iron"
    ],
    "specialSpell": {
      "name": "INK SHOT",
      "key": "inkshot",
      "pattern": "single",
      "cooldown": "600f / 10s",
      "desc": "INK SHOT (signature spell (periodic auto-cast)), single pattern, every 10s"
    },
    "lore": "The Librarian's pen. It writes in ice. The ice never melts.",
    "prefixes": [
      "frostA",
      "eledmg",
      "swift"
    ],
    "suffixes": [
      "iron"
    ]
  },
  {
    "id": "lunarwand",
    "name": "Lunar Wand",
    "rarity": "Unique",
    "type": "Wand",
    "slot": "hand",
    "element": "physical",
    "set": null,
    "baseStat": "7–12 Dmg (1.10x) · Implicit: +12–20% Signature Damage",
    "legacyBaseStat": "AoE Size +8–12%",
    "traits": [
      "precise",
      "swift",
      "fleet",
      "critdmg"
    ],
    "specialSpell": {
      "name": "LUNAR BOLT",
      "key": "lunarbolt",
      "pattern": "single",
      "cooldown": "600f / 10s",
      "desc": "LUNAR BOLT (signature spell (periodic auto-cast)), single pattern, every 10s"
    },
    "lore": "Moonhowl's pack-shamans howled through it. It still echoes.",
    "prefixes": [
      "precise",
      "swift",
      "critdmg"
    ],
    "suffixes": [
      "fleet"
    ]
  },
  {
    "id": "nullwand",
    "name": "Null Wand",
    "rarity": "Unique",
    "type": "Wand",
    "slot": "hand",
    "element": "void",
    "set": null,
    "baseStat": "7–12 Dmg (1.10x) · Implicit: +12–20% Signature Damage",
    "legacyBaseStat": "AoE Size +8–12%",
    "traits": [
      "voidt",
      "eledmg",
      "swift",
      "quick"
    ],
    "specialSpell": {
      "name": "NULL SPIRAL",
      "key": "nullspiral",
      "pattern": "spiral",
      "cooldown": "600f / 10s",
      "desc": "NULL SPIRAL (signature spell (periodic auto-cast)), spiral pattern, every 10s"
    },
    "lore": "It unmakes what it points at. Warden Vex pointed it at her doubts.",
    "prefixes": [
      "voidt",
      "eledmg",
      "swift",
      "quick"
    ],
    "suffixes": []
  },
  {
    "id": "prismcore",
    "name": "Prism Core",
    "rarity": "Unique",
    "type": "Wand",
    "slot": "hand",
    "element": "physical",
    "set": null,
    "baseStat": "7–12 Dmg (1.10x) · Implicit: +12–20% Signature Damage",
    "legacyBaseStat": "AoE Size +8–12%",
    "traits": [
      "precise",
      "swift",
      "critdmg",
      "iron"
    ],
    "specialSpell": {
      "name": "ICE PRISON",
      "key": "iceprison",
      "pattern": "prison x8",
      "cooldown": "600f / 10s",
      "desc": "ICE PRISON (signature spell (periodic auto-cast)), prison x8 pattern, every 10s"
    },
    "lore": "Light goes in. The Warden decides what comes out.",
    "prefixes": [
      "precise",
      "swift",
      "critdmg"
    ],
    "suffixes": [
      "iron"
    ]
  },
  {
    "id": "starwand",
    "name": "Starlight Wand",
    "rarity": "Unique",
    "type": "Wand",
    "slot": "hand",
    "element": "physical",
    "set": null,
    "baseStat": "7–12 Dmg (1.10x) · Implicit: +12–20% Signature Damage",
    "legacyBaseStat": "Crit Chance +12–19%",
    "traits": [
      "swift",
      "critdmg",
      "edmg",
      "greedy"
    ],
    "specialSpell": {
      "name": "FROZEN ORB",
      "key": "frozenorb",
      "pattern": "passive",
      "cooldown": "passive",
      "desc": "FROZEN ORB (item effect (not a periodic signature spell)). Periodic, every 900 frames (15s): an orb spirals toward the target, shooting star bolts as it travels"
    },
    "lore": "Starweaver dropped a stitch of the night sky. This is the needle.",
    "prefixes": [
      "swift",
      "critdmg",
      "edmg"
    ],
    "suffixes": [
      "greedy"
    ]
  },
  {
    "id": "sugarwand",
    "name": "Sugar Wand",
    "rarity": "Unique",
    "type": "Wand",
    "slot": "hand",
    "element": "fire",
    "set": null,
    "baseStat": "7–12 Dmg (1.10x) · Implicit: +12–20% Signature Damage",
    "legacyBaseStat": "AoE Size +8–12%",
    "traits": [
      "fireB",
      "heavy",
      "swift",
      "greedy"
    ],
    "specialSpell": {
      "name": "CARAMEL FLARE",
      "key": "caramelflare",
      "pattern": "burst",
      "cooldown": "540f / 9s",
      "desc": "CARAMEL FLARE (signature spell (periodic auto-cast)), burst pattern, every 9s; range 320px"
    },
    "lore": "It grants wishes. The wishes have cavities.",
    "prefixes": [
      "fireB",
      "heavy",
      "swift"
    ],
    "suffixes": [
      "greedy"
    ]
  },
  {
    "id": "thunderwand",
    "name": "Thunder Wand",
    "rarity": "Unique",
    "type": "Wand",
    "slot": "hand",
    "element": "lightning",
    "set": null,
    "baseStat": "7–12 Dmg (1.10x) · Implicit: +12–20% Signature Damage",
    "legacyBaseStat": "AoE Size +8–12%",
    "traits": [
      "shock",
      "eledmg",
      "swift",
      "critdmg"
    ],
    "specialSpell": {
      "name": "THUNDER CHAIN",
      "key": "thunderchain",
      "pattern": "bounce x3",
      "cooldown": "600f / 10s",
      "desc": "THUNDER CHAIN (signature spell (periodic auto-cast)), bounce x3 pattern, every 10s"
    },
    "lore": "It called the thunder. The thunder came. It always comes.",
    "prefixes": [
      "shock",
      "eledmg",
      "swift",
      "critdmg"
    ],
    "suffixes": []
  },
  {
    "id": "tidecaller",
    "name": "Tidecaller",
    "rarity": "Unique",
    "type": "Wand",
    "slot": "hand",
    "element": "physical",
    "set": null,
    "baseStat": "7–12 Dmg (1.10x) · Implicit: +12–20% Signature Damage",
    "legacyBaseStat": "Crit Chance +8–12%",
    "traits": [
      "swift",
      "critdmg",
      "edmg",
      "greedy"
    ],
    "specialSpell": {
      "name": "TSUNAMI",
      "key": "tsunami",
      "pattern": "roamer",
      "cooldown": "900f / 15s",
      "desc": "TSUNAMI (signature spell (periodic auto-cast)), roamer pattern, every 15s"
    },
    "lore": "The tide comes when it calls. It never asks why.",
    "prefixes": [
      "swift",
      "critdmg",
      "edmg"
    ],
    "suffixes": [
      "greedy"
    ]
  },
  {
    "id": "betrayerswhisper",
    "name": "Betrayer's Whisper",
    "rarity": "Mythic",
    "type": "Charm",
    "slot": "neck",
    "element": "void",
    "set": null,
    "baseStat": "Utility Base · Implicit: +10–20 MF Magic Find",
    "legacyBaseStat": "Max HP +2–4",
    "traits": [
      "vamp",
      "sturdy",
      "iron",
      "voidt",
      "fleet"
    ],
    "specialSpell": {
      "name": "WHISPER BOLT",
      "key": "whisperbolt",
      "pattern": "single",
      "cooldown": "450f / 7.5s",
      "desc": "WHISPER BOLT (signature spell (periodic auto-cast)), single pattern, every 7.5s"
    },
    "lore": "Pop whispered. Pip laughed. You fell. The Hole carries sound down. Never up. Remember that.",
    "prefixes": [
      "voidt"
    ],
    "suffixes": [
      "vamp",
      "sturdy",
      "iron",
      "fleet"
    ]
  },
  {
    "id": "embertreachery",
    "name": "Ember of Treachery",
    "rarity": "Mythic",
    "type": "Charm",
    "slot": "neck",
    "element": "fire",
    "set": null,
    "baseStat": "Utility Base · Implicit: +10–20 MF Magic Find",
    "legacyBaseStat": "Max HP +2–4",
    "traits": [
      "fireA",
      "sturdy",
      "greedy",
      "iron",
      "heavy"
    ],
    "specialSpell": {
      "name": "EMBER SHOT",
      "key": "embershot",
      "pattern": "single",
      "cooldown": "600f / 10s",
      "desc": "EMBER SHOT (signature spell (periodic auto-cast)), single pattern, every 10s"
    },
    "lore": "An ember from Pip's first lie. It never cooled. Grudges don't need oxygen.",
    "prefixes": [
      "fireA",
      "heavy"
    ],
    "suffixes": [
      "sturdy",
      "greedy",
      "iron"
    ]
  },
  {
    "id": "heartmountain",
    "name": "Heart of the Mountain",
    "rarity": "Mythic",
    "type": "Charm",
    "slot": "neck",
    "element": "physical",
    "set": null,
    "baseStat": "Utility Base · Implicit: +10–20 MF Magic Find",
    "legacyBaseStat": "Max HP +3–5",
    "traits": [
      "sturdy",
      "fleet",
      "iron",
      "greedy",
      "heavy"
    ],
    "specialSpell": {
      "name": "THORNS",
      "key": "thorns",
      "pattern": "passive",
      "cooldown": "passive",
      "desc": "THORNS (item effect (not a periodic signature spell)). When you are hit: the attacker takes 1 damage"
    },
    "lore": "Gargantua's heart. Or a piece of it. He never noticed. It beats slower every year. So does the mountain.",
    "prefixes": [
      "heavy"
    ],
    "suffixes": [
      "sturdy",
      "fleet",
      "iron",
      "greedy"
    ]
  },
  {
    "id": "doombringer",
    "name": "Doombringer",
    "rarity": "Mythic",
    "type": "Crossbow",
    "slot": "hand",
    "element": "physical",
    "set": null,
    "baseStat": "11–18 Dmg (0.85x) · Implicit: +1 Pierce",
    "legacyBaseStat": "Fire Rate +12–19%",
    "traits": [
      "iron",
      "crush",
      "precise",
      "heavy",
      "vamp"
    ],
    "specialSpell": {
      "name": "DOOM",
      "key": "doom",
      "pattern": "passive",
      "cooldown": "passive",
      "desc": "DOOM (item effect (not a periodic signature spell)). On kill (non-boss): nearby enemies (80px) take 1 damage"
    },
    "lore": "The bell of the Hollow's chapel. It rang once. Everyone who heard it is gone. You're holding the clapper.",
    "prefixes": [
      "crush",
      "precise",
      "heavy"
    ],
    "suffixes": [
      "iron",
      "vamp"
    ]
  },
  {
    "id": "godslayerbow",
    "name": "Godslayer Bow",
    "rarity": "Mythic",
    "type": "Crossbow",
    "slot": "hand",
    "element": "physical",
    "set": null,
    "baseStat": "11–18 Dmg (0.85x) · Implicit: +1 Pierce",
    "legacyBaseStat": "Fire Rate +12–19%",
    "traits": [
      "precise",
      "quick",
      "swift",
      "pierce",
      "flatdmg"
    ],
    "specialSpell": {
      "name": "GODSLAYER",
      "key": "godslayer",
      "pattern": "piercing",
      "cooldown": "900f / 15s",
      "desc": "GODSLAYER (signature spell (periodic auto-cast)), piercing pattern, every 15s"
    },
    "lore": "No god was ever slain with it. The name was the weapon. Dacerd: 'Call it anything. Fear does the aiming.",
    "prefixes": [
      "precise",
      "quick",
      "swift",
      "pierce",
      "flatdmg"
    ],
    "suffixes": []
  },
  {
    "id": "heartseeker",
    "name": "Heartseeker",
    "rarity": "Mythic",
    "type": "Dagger",
    "slot": "hand",
    "element": "physical",
    "set": null,
    "baseStat": "5–9 Dmg (1.30x) · Implicit: +5–10% Crit Chance",
    "legacyBaseStat": "Fire Rate +12–19%",
    "traits": [
      "precise",
      "execute",
      "swift",
      "deadly",
      "pierce"
    ],
    "specialSpell": {
      "name": "HEARTSEEKER",
      "key": "heartseeker",
      "pattern": "piercing",
      "cooldown": "600f / 10s",
      "desc": "HEARTSEEKER (signature spell (periodic auto-cast)), piercing pattern, every 10s"
    },
    "lore": "Warden Pell's dagger. She never missed the heart. The heart always knows. That's the problem.",
    "prefixes": [
      "precise",
      "execute",
      "swift",
      "deadly",
      "pierce"
    ],
    "suffixes": []
  },
  {
    "id": "voidgrasp",
    "name": "Void Grasp",
    "rarity": "Mythic",
    "type": "Dagger",
    "slot": "hand",
    "element": "void",
    "set": null,
    "baseStat": "5–9 Dmg (1.30x) · Implicit: +5–10% Crit Chance",
    "legacyBaseStat": "Fire Rate +12–19%",
    "traits": [
      "vamp",
      "swift",
      "voidt",
      "quick",
      "pierce"
    ],
    "specialSpell": {
      "name": "VOID GRASP",
      "key": "voidgrasp",
      "pattern": "single",
      "cooldown": "600f / 10s",
      "desc": "VOID GRASP (signature spell (periodic auto-cast)), single pattern, every 10s"
    },
    "lore": "Pop's grasp. It pulls you into the void. She held Sev's hand once. Just to see if he'd flinch.",
    "prefixes": [
      "swift",
      "voidt",
      "quick",
      "pierce"
    ],
    "suffixes": [
      "vamp"
    ]
  },
  {
    "id": "voiddagger",
    "name": "Voidtouched Dagger",
    "rarity": "Mythic",
    "type": "Dagger",
    "slot": "hand",
    "element": "void",
    "set": null,
    "baseStat": "5–9 Dmg (1.30x) · Implicit: +5–10% Crit Chance",
    "legacyBaseStat": "Fire Rate +12–19%; Pierce +1–2",
    "traits": [
      "swift",
      "quick",
      "vamp",
      "pierce",
      "voidt"
    ],
    "specialSpell": {
      "name": "DAGGER LINE-TRAP",
      "key": "linetrap",
      "pattern": "passive",
      "cooldown": "passive",
      "desc": "DAGGER LINE-TRAP (item effect (not a periodic signature spell)). Every 120 frames (2s), your next shot leaves a line (320px, lasts 180 frames / 3s) that deals 4 dmg once per enemy"
    },
    "lore": "Pop's dagger. She never raised her voice. She didn't need to. It cuts the line between what you saw and what happened.",
    "prefixes": [
      "swift",
      "quick",
      "pierce",
      "voidt"
    ],
    "suffixes": [
      "vamp"
    ]
  },
  {
    "id": "thunderbolt",
    "name": "Skybreaker",
    "rarity": "Mythic",
    "type": "Javelin",
    "slot": "hand",
    "element": "lightning",
    "set": null,
    "baseStat": "8–13 Dmg (1.10x) · Implicit: +1 Bounce",
    "legacyBaseStat": "Bullet Speed +12–19%; Fire Rate +8–12%",
    "traits": [
      "swift",
      "quick",
      "shock",
      "cdr",
      "pierce"
    ],
    "specialSpell": {
      "name": "SKY STORM",
      "key": "skystorm",
      "pattern": "passive",
      "cooldown": "passive",
      "desc": "SKY STORM (item effect (not a periodic signature spell)). Periodic: sky-storm lightning strikes (3 dmg, lightning) on enemies while equipped"
    },
    "lore": "The stormpeak's own bolt, caught by Warden Okafor. She held it three seconds. Her hair never lay flat again.",
    "prefixes": [
      "swift",
      "quick",
      "shock",
      "pierce"
    ],
    "suffixes": [
      "cdr"
    ]
  },
  {
    "id": "worldbreakerjavelin",
    "name": "Worldbreaker Javelin",
    "rarity": "Mythic",
    "type": "Javelin",
    "slot": "hand",
    "element": "physical",
    "set": null,
    "baseStat": "8–13 Dmg (1.10x) · Implicit: +1 Bounce",
    "legacyBaseStat": "Bullet Speed +12–19%; Fire Rate +8–12%",
    "traits": [
      "flatdmg",
      "quick",
      "swift",
      "pierce",
      "precise"
    ],
    "specialSpell": {
      "name": "WORLDBREAKER ROLL",
      "key": "worldbreakerroll",
      "pattern": "roamer",
      "cooldown": "600f / 10s",
      "desc": "WORLDBREAKER ROLL (signature spell (periodic auto-cast)), roamer pattern, every 10s"
    },
    "lore": "Thrown at the sky by the ninth warden, in anger. It came back down. Everything does.",
    "prefixes": [
      "flatdmg",
      "quick",
      "swift",
      "pierce",
      "precise"
    ],
    "suffixes": []
  },
  {
    "id": "aegisdawn",
    "name": "Aegis of Dawn",
    "rarity": "Mythic",
    "type": "Shield",
    "slot": "hand",
    "element": "physical",
    "set": null,
    "baseStat": "Defense Base · Implicit: +10–18% Armor",
    "legacyBaseStat": "Armor +12–19%; Max HP +1–3",
    "traits": [
      "iron",
      "sturdy",
      "fleet",
      "greedy",
      "flatred"
    ],
    "specialSpell": {
      "name": "DAWN SHIELD — NEGATE ONE DEATH",
      "key": "dawnshield",
      "pattern": "passive",
      "cooldown": "passive",
      "desc": "DAWN SHIELD — NEGATE ONE DEATH (item effect (not a periodic signature spell)). Once per wave: if you would die, you survive at 1 HP instead (redesigned §29.255; non-lethal hits do not use it up)"
    },
    "lore": "The first warden's shield. It saw the first sunrise over the Hole. There hasn't been one since.",
    "prefixes": [],
    "suffixes": [
      "iron",
      "sturdy",
      "fleet",
      "greedy",
      "flatred"
    ]
  },
  {
    "id": "portcullis",
    "name": "Portcullis",
    "rarity": "Mythic",
    "type": "Shield",
    "slot": "hand",
    "element": "physical",
    "set": null,
    "baseStat": "Defense Base · Implicit: +10–18% Armor",
    "legacyBaseStat": "Max HP +1–3",
    "traits": [
      "iron",
      "sturdy",
      "heavy",
      "fleet",
      "barrier"
    ],
    "specialSpell": {
      "name": "PORTCULLIS DROP",
      "key": "portcullisdrop",
      "pattern": "single",
      "cooldown": "600f / 10s",
      "desc": "PORTCULLIS DROP (signature spell (periodic auto-cast)), single pattern, every 10s"
    },
    "lore": "A piece of the gate itself. The last warden tore it free. 'If the gate must fall,' he said, 'let it fall swinging.",
    "prefixes": [
      "heavy"
    ],
    "suffixes": [
      "iron",
      "sturdy",
      "fleet",
      "barrier"
    ]
  },
  {
    "id": "voidward",
    "name": "Void Ward",
    "rarity": "Mythic",
    "type": "Shield",
    "slot": "hand",
    "element": "physical",
    "set": null,
    "baseStat": "Defense Base · Implicit: +10–18% Armor",
    "legacyBaseStat": "Max HP +1–3",
    "traits": [
      "iron",
      "sturdy",
      "heavy",
      "fleet",
      "res"
    ],
    "specialSpell": {
      "name": "VOID STORM",
      "key": "voidstorm",
      "pattern": "rain x7",
      "cooldown": "900f / 15s",
      "desc": "VOID STORM (signature spell (periodic auto-cast)), rain x7 pattern, every 15s"
    },
    "lore": "The ward that held the Hollow for a hundred years. It held. Then came a farm boy.",
    "prefixes": [
      "heavy"
    ],
    "suffixes": [
      "iron",
      "sturdy",
      "fleet",
      "res"
    ]
  },
  {
    "id": "worldbreakerlance",
    "name": "Worldbreaker Lance",
    "rarity": "Mythic",
    "type": "Spear",
    "slot": "hand",
    "element": "physical",
    "set": null,
    "baseStat": "8–14 Dmg (1.00x) · Implicit: +10–18% Projectile Speed",
    "legacyBaseStat": "Pierce +1–2; Bullet Speed +8–12%",
    "traits": [
      "flatdmg",
      "pierce",
      "quick",
      "heavy",
      "precise"
    ],
    "specialSpell": {
      "name": "WORLDBREAKER LANCE",
      "key": "worldbreakerlance",
      "pattern": "piercing",
      "cooldown": "600f / 10s",
      "desc": "WORLDBREAKER LANCE (signature spell (periodic auto-cast)), piercing pattern, every 10s"
    },
    "lore": "The Homeland's vanguard carried it through the first gate. It broke a world once. The Hole is next.",
    "prefixes": [
      "flatdmg",
      "pierce",
      "quick",
      "heavy",
      "precise"
    ],
    "suffixes": []
  },
  {
    "id": "dragonlance",
    "name": "Worldpiercer",
    "rarity": "Mythic",
    "type": "Spear",
    "slot": "hand",
    "element": "physical",
    "set": null,
    "baseStat": "8–14 Dmg (1.00x) · Implicit: +10–18% Projectile Speed",
    "legacyBaseStat": "Pierce +1–2",
    "traits": [
      "fleet",
      "swift",
      "pierce",
      "heavy",
      "edmg"
    ],
    "specialSpell": {
      "name": "WORLDPIERCE",
      "key": "worldpierce",
      "pattern": "passive",
      "cooldown": "passive",
      "desc": "WORLDPIERCE (effect key: worldpierce) (item effect (not a periodic signature spell)). Passive: this weapon’s shots pierce everything (effectively infinite pierce)"
    },
    "lore": "No dragons in the Hole. That's what the last one said. Its tooth is in the lance. Its story isn't.",
    "prefixes": [
      "swift",
      "pierce",
      "heavy",
      "edmg"
    ],
    "suffixes": [
      "fleet"
    ]
  },
  {
    "id": "worldstaff",
    "name": "World Staff",
    "rarity": "Mythic",
    "type": "Staff",
    "slot": "hand",
    "element": "physical",
    "set": null,
    "baseStat": "13–21 Dmg (0.70x) · Implicit: +12–20% Elemental Damage",
    "legacyBaseStat": "AoE Size +12–19%",
    "traits": [
      "heavy",
      "critdmg",
      "swift",
      "quick",
      "edmg"
    ],
    "specialSpell": {
      "name": "KNOCKBACK",
      "key": "knockback",
      "pattern": "passive",
      "cooldown": "passive",
      "desc": "KNOCKBACK (item effect (not a periodic signature spell)). On hit: knocks the enemy back (30px, World Staff)"
    },
    "lore": "Dacerd's walking staff, before the cane. Before everything. He leaned on it for forty years. It remembers his weight.",
    "prefixes": [
      "heavy",
      "critdmg",
      "swift",
      "quick",
      "edmg"
    ],
    "suffixes": []
  },
  {
    "id": "worldbreakerstaff",
    "name": "Worldbreaker Staff",
    "rarity": "Mythic",
    "type": "Staff",
    "slot": "hand",
    "element": "physical",
    "set": null,
    "baseStat": "13–21 Dmg (0.70x) · Implicit: +12–20% Elemental Damage",
    "legacyBaseStat": "AoE Size +12–19%",
    "traits": [
      "flatdmg",
      "heavy",
      "quick",
      "swift",
      "precise"
    ],
    "specialSpell": {
      "name": "WORLDBREAKER NOVA",
      "key": "worldbreakernova",
      "pattern": "ring",
      "cooldown": "900f / 15s",
      "desc": "WORLDBREAKER NOVA (signature spell (periodic auto-cast)), ring pattern, every 15s"
    },
    "lore": "The Homeland's first surveyor mapped the Hole with it, going down. She never mapped the way back up.",
    "prefixes": [
      "flatdmg",
      "heavy",
      "quick",
      "swift",
      "precise"
    ],
    "suffixes": []
  },
  {
    "id": "hamhammer",
    "name": "Ham Hammer",
    "rarity": "Mythic",
    "type": "Sword",
    "slot": "hand",
    "element": "physical",
    "set": null,
    "baseStat": "9–15 Dmg (1.00x) · Implicit: +10–20% Enhanced Damage",
    "legacyBaseStat": "Bullet Speed +8–12%",
    "traits": [
      "heavy",
      "berserk",
      "flatdmg",
      "crush",
      "stun"
    ],
    "specialSpell": {
      "name": "HAM SMASH",
      "key": "hamsmash",
      "pattern": "single",
      "cooldown": "600f / 10s",
      "desc": "HAM SMASH (signature spell (periodic auto-cast)), single pattern, every 10s"
    },
    "lore": "The Pork King's scepter of office. It is a ham. He knighted a hundred pigs with it. They all oinked.",
    "prefixes": [
      "heavy",
      "flatdmg",
      "crush",
      "stun"
    ],
    "suffixes": [
      "berserk"
    ]
  },
  {
    "id": "pipsgrin",
    "name": "Pip's Grin",
    "rarity": "Mythic",
    "type": "Sword",
    "slot": "hand",
    "element": "fire",
    "set": null,
    "baseStat": "9–15 Dmg (1.00x) · Implicit: +10–20% Enhanced Damage",
    "legacyBaseStat": "Bullet Speed +12–19%",
    "traits": [
      "fireB",
      "swift",
      "heavy",
      "quick",
      "precise"
    ],
    "specialSpell": {
      "name": "SOLAR GRIN",
      "key": "solargrin",
      "pattern": "spiral",
      "cooldown": "540f / 9s",
      "desc": "SOLAR GRIN (signature spell (periodic auto-cast)), spiral flame pattern, every 9s; range 360px"
    },
    "lore": "He was smiling when he lied. He's smiling now. Count the teeth. Then count your friends.",
    "prefixes": [
      "fireB",
      "swift",
      "heavy",
      "quick",
      "precise"
    ],
    "suffixes": []
  },
  {
    "id": "worldsplitter",
    "name": "Worldsplitter",
    "rarity": "Mythic",
    "type": "Sword",
    "slot": "hand",
    "element": "physical",
    "set": null,
    "baseStat": "9–15 Dmg (1.00x) · Implicit: +10–20% Enhanced Damage",
    "legacyBaseStat": "Bullet Speed +12–19%",
    "traits": [
      "iron",
      "swift",
      "heavy",
      "critdmg",
      "pierce"
    ],
    "specialSpell": {
      "name": "SHOCKWAVE",
      "key": "shockwave",
      "pattern": "passive",
      "cooldown": "passive",
      "desc": "SHOCKWAVE (item effect (not a periodic signature spell)). On kill (non-boss): the kill explodes in a small shockwave (40px, 1 dmg, element of the firing weapon)"
    },
    "lore": "The Banana Queen split the sky with it once, showing off. The sky never forgave her. Neither did the ground.",
    "prefixes": [
      "swift",
      "heavy",
      "critdmg",
      "pierce"
    ],
    "suffixes": [
      "iron"
    ]
  },
  {
    "id": "betrayersflame",
    "name": "Betrayer's Flame",
    "rarity": "Mythic",
    "type": "Wand",
    "slot": "hand",
    "element": "fire",
    "set": null,
    "baseStat": "7–12 Dmg (1.10x) · Implicit: +12–20% Signature Damage",
    "legacyBaseStat": "AoE Size +12–19%",
    "traits": [
      "fireA",
      "heavy",
      "precise",
      "berserk",
      "skilllvl"
    ],
    "specialSpell": {
      "name": "BETRAYER'S FLAME",
      "key": "betrayerflame",
      "pattern": "arc",
      "cooldown": "600f / 10s",
      "desc": "BETRAYER'S FLAME (signature spell (periodic auto-cast)), sweeping arc pattern, every 10s"
    },
    "lore": "Pip lit the fire. Pop blamed you. The fire's still burning. So is the lie.",
    "prefixes": [
      "fireA",
      "heavy",
      "precise",
      "skilllvl"
    ],
    "suffixes": [
      "berserk"
    ]
  },
  {
    "id": "starfallwand",
    "name": "Starfall Wand",
    "rarity": "Mythic",
    "type": "Wand",
    "slot": "hand",
    "element": "physical",
    "set": null,
    "baseStat": "7–12 Dmg (1.10x) · Implicit: +12–20% Signature Damage",
    "legacyBaseStat": "AoE Size +12–19%; Crit Chance +8–12%",
    "traits": [
      "precise",
      "droplvl",
      "swift",
      "critdmg",
      "edmg"
    ],
    "specialSpell": {
      "name": "STAR RAIN",
      "key": "starrain",
      "pattern": "rain x3",
      "cooldown": "900f / 15s",
      "desc": "STAR RAIN (signature spell (periodic auto-cast)), rain x3 pattern, every 15s"
    },
    "lore": "Starweaver wove it from a dying star's last light. It falls every night. It never lands.",
    "prefixes": [
      "precise",
      "droplvl",
      "swift",
      "critdmg",
      "edmg"
    ],
    "suffixes": []
  },
  {
    "id": "stormwand",
    "name": "Stormcaller Wand",
    "rarity": "Mythic",
    "type": "Wand",
    "slot": "hand",
    "element": "lightning",
    "set": null,
    "baseStat": "7–12 Dmg (1.10x) · Implicit: +12–20% Signature Damage",
    "legacyBaseStat": "AoE Size +12–19%; Crit Chance +8–12%",
    "traits": [
      "heavy",
      "shock",
      "streak",
      "skilllvl",
      "critdmg"
    ],
    "specialSpell": {
      "name": "STORMCALL",
      "key": "stormcall",
      "pattern": "passive",
      "cooldown": "passive",
      "desc": "STORMCALL (item effect (not a periodic signature spell)). Periodic: storm/lightning strikes on nearby enemies while equipped"
    },
    "lore": "The Conductor's spare baton. He only ever needed one. It pointed at a storm once. The storm apologized.",
    "prefixes": [
      "heavy",
      "shock",
      "skilllvl",
      "critdmg"
    ],
    "suffixes": [
      "streak"
    ]
  },
  {
    "id": "aegispendant",
    "name": "Aegis Pendant",
    "rarity": "Set",
    "type": "Charm",
    "slot": "neck",
    "element": "physical",
    "set": "AEGIS",
    "baseStat": "Utility Base · Implicit: +10–20 MF Magic Find",
    "legacyBaseStat": "Max HP +1–3",
    "traits": [
      "iron",
      "sturdy",
      "barrier",
      "fleet",
      "dashcdr"
    ],
    "specialSpell": {
      "name": "AEGIS BOLT",
      "key": "aegisbolt",
      "pattern": "single",
      "cooldown": "600f / 10s",
      "desc": "AEGIS BOLT (signature spell (periodic auto-cast)), single pattern, every 10s"
    },
    "lore": "The wardens wore them for luck. Luck ran out first.",
    "prefixes": [],
    "suffixes": [
      "iron",
      "sturdy",
      "barrier",
      "fleet",
      "dashcdr"
    ]
  },
  {
    "id": "crownjewel",
    "name": "Crown Jewel",
    "rarity": "Set",
    "type": "Charm",
    "slot": "neck",
    "element": "physical",
    "set": "CROWN",
    "baseStat": "Utility Base · Implicit: +10–20 MF Magic Find",
    "legacyBaseStat": "Max HP +2–4",
    "traits": [
      "sturdy",
      "greedy",
      "goldfind",
      "iron",
      "dashcdr"
    ],
    "specialSpell": {
      "name": "JEWEL SHOT",
      "key": "jewelshot",
      "pattern": "single",
      "cooldown": "600f / 10s",
      "desc": "JEWEL SHOT (signature spell (periodic auto-cast)), single pattern, every 10s"
    },
    "lore": "From the Banana Queen's crown. She never noticed it missing.",
    "prefixes": [],
    "suffixes": [
      "sturdy",
      "greedy",
      "goldfind",
      "iron",
      "dashcdr"
    ]
  },
  {
    "id": "deadeyependant",
    "name": "Deadeye Pendant",
    "rarity": "Set",
    "type": "Charm",
    "slot": "neck",
    "element": "physical",
    "set": "DEADEYE",
    "baseStat": "Utility Base · Implicit: +10–20 MF Magic Find",
    "legacyBaseStat": "Max HP +1–3",
    "traits": [
      "sturdy",
      "dashcdr",
      "greedy",
      "iron",
      "iframe"
    ],
    "specialSpell": {
      "name": "DEADEYE MARK",
      "key": "deadeyemark",
      "pattern": "piercing",
      "cooldown": "600f / 10s",
      "desc": "DEADEYE MARK (signature spell (periodic auto-cast)), piercing pattern, every 10s"
    },
    "lore": "Warden Imogen's lens. She saw the Rot coming.",
    "prefixes": [],
    "suffixes": [
      "sturdy",
      "dashcdr",
      "greedy",
      "iron",
      "iframe"
    ]
  },
  {
    "id": "dragonpendant",
    "name": "Dragon Pendant",
    "rarity": "Set",
    "type": "Charm",
    "slot": "neck",
    "element": "physical",
    "set": "DRAGONLANCE",
    "baseStat": "Utility Base · Implicit: +10–20 MF Magic Find",
    "legacyBaseStat": "Max HP +1–3",
    "traits": [
      "sturdy",
      "iron",
      "greedy",
      "fleet",
      "sigdmg"
    ],
    "specialSpell": {
      "name": "DRAGON BREATH",
      "key": "dragonbreath",
      "pattern": "fan x3",
      "cooldown": "600f / 10s",
      "desc": "DRAGON BREATH (signature spell (periodic auto-cast)), fan x3 pattern, every 10s"
    },
    "lore": "A trophy tooth. The dragon disagrees about the word trophy.",
    "prefixes": [
      "sigdmg"
    ],
    "suffixes": [
      "sturdy",
      "iron",
      "greedy",
      "fleet"
    ]
  },
  {
    "id": "emberpendant",
    "name": "Ember Pendant",
    "rarity": "Set",
    "type": "Charm",
    "slot": "neck",
    "element": "fire",
    "set": "SUNFIRE",
    "baseStat": "Utility Base · Implicit: +10–20 MF Magic Find",
    "legacyBaseStat": "Max HP +1–3",
    "traits": [
      "fireA",
      "sturdy",
      "pen",
      "iron",
      "aura"
    ],
    "specialSpell": {
      "name": "EMBER SHOT",
      "key": "emberpendant",
      "pattern": "single",
      "cooldown": "600f / 10s",
      "desc": "EMBER SHOT (signature spell (periodic auto-cast)), single pattern, every 10s"
    },
    "lore": "The last ember of the first fire she ever lit.",
    "prefixes": [
      "fireA",
      "pen"
    ],
    "suffixes": [
      "sturdy",
      "iron",
      "aura"
    ]
  },
  {
    "id": "mooncollar",
    "name": "Moonstone Collar",
    "rarity": "Set",
    "type": "Charm",
    "slot": "neck",
    "element": "physical",
    "set": "MOONFANG",
    "baseStat": "Utility Base · Implicit: +10–20 MF Magic Find",
    "legacyBaseStat": "Max HP +1–3",
    "traits": [
      "sturdy",
      "iron",
      "lok",
      "streak",
      "fleet"
    ],
    "specialSpell": {
      "name": "WOLFPACK",
      "key": "wolfpack",
      "pattern": "wolves x3",
      "cooldown": "900f / 15s",
      "desc": "WOLFPACK (signature spell (periodic auto-cast)), wolves x3 pattern, every 15s"
    },
    "lore": "The first tame wolf's collar. It chose the wardens.",
    "prefixes": [],
    "suffixes": [
      "sturdy",
      "iron",
      "lok",
      "streak",
      "fleet"
    ]
  },
  {
    "id": "starpendant",
    "name": "Star Pendant",
    "rarity": "Set",
    "type": "Charm",
    "slot": "neck",
    "element": "physical",
    "set": "STARWEAVER",
    "baseStat": "Utility Base · Implicit: +10–20 MF Magic Find",
    "legacyBaseStat": "Max HP +1–3",
    "traits": [
      "sturdy",
      "dashcdr",
      "greedy",
      "graze",
      "sigdmg"
    ],
    "specialSpell": {
      "name": "STARFALL",
      "key": "starfall",
      "pattern": "ring",
      "cooldown": "900f / 15s",
      "desc": "STARFALL (signature spell (periodic auto-cast)), ring pattern, every 15s"
    },
    "lore": "A star, worn close. She gave it to the ninth warden.",
    "prefixes": [
      "sigdmg"
    ],
    "suffixes": [
      "sturdy",
      "dashcdr",
      "greedy",
      "graze"
    ]
  },
  {
    "id": "stormpendant",
    "name": "Storm Pendant",
    "rarity": "Set",
    "type": "Charm",
    "slot": "neck",
    "element": "lightning",
    "set": "STORMCALLER",
    "baseStat": "Utility Base · Implicit: +10–20 MF Magic Find",
    "legacyBaseStat": "Max HP +1–3",
    "traits": [
      "sturdy",
      "heavy",
      "sigdmg",
      "iron",
      "dashcdr"
    ],
    "specialSpell": {
      "name": "STORM CALL",
      "key": "stormcall2",
      "pattern": "bounce",
      "cooldown": "600f / 10s",
      "desc": "STORM CALL (signature spell (periodic auto-cast)), ricochet bounce pattern, every 10s"
    },
    "lore": "Thunder, bottled by Warden Maren. She liked the noise.",
    "prefixes": [
      "heavy",
      "sigdmg"
    ],
    "suffixes": [
      "sturdy",
      "iron",
      "dashcdr"
    ]
  },
  {
    "id": "swarmheart",
    "name": "Swarmheart",
    "rarity": "Set",
    "type": "Charm",
    "slot": "neck",
    "element": "poison",
    "set": "VENOM",
    "baseStat": "Utility Base · Implicit: +10–20 MF Magic Find",
    "legacyBaseStat": "Max HP +1–3",
    "traits": [
      "vamp",
      "sturdy",
      "venom",
      "fleet",
      "ailment"
    ],
    "specialSpell": {
      "name": "SWARM SHOT",
      "key": "swarmshot",
      "pattern": "fan x5",
      "cooldown": "600f / 10s",
      "desc": "SWARM SHOT (signature spell (periodic auto-cast)), fan x5 pattern, every 10s"
    },
    "lore": "The hive's heart. It beats for the queen alone.",
    "prefixes": [
      "venom",
      "ailment"
    ],
    "suffixes": [
      "vamp",
      "sturdy",
      "fleet"
    ]
  },
  {
    "id": "tempestheart",
    "name": "Tempest Heart",
    "rarity": "Set",
    "type": "Charm",
    "slot": "neck",
    "element": "lightning",
    "set": "TEMPEST",
    "baseStat": "Utility Base · Implicit: +10–20 MF Magic Find",
    "legacyBaseStat": "Max HP +1–3",
    "traits": [
      "swift",
      "sturdy",
      "skilllvl",
      "aura",
      "shock"
    ],
    "specialSpell": {
      "name": "HEART SHOCK",
      "key": "heartshock",
      "pattern": "fan x3",
      "cooldown": "600f / 10s",
      "desc": "HEART SHOCK (signature spell (periodic auto-cast)), fan x3 pattern, every 10s"
    },
    "lore": "The tempo of the Hole itself. It never changes.",
    "prefixes": [
      "swift",
      "skilllvl",
      "shock"
    ],
    "suffixes": [
      "sturdy",
      "aura"
    ]
  },
  {
    "id": "thunderpendant",
    "name": "Thunder Pendant",
    "rarity": "Set",
    "type": "Charm",
    "slot": "neck",
    "element": "lightning",
    "set": "THUNDERBOLT",
    "baseStat": "Utility Base · Implicit: +10–20 MF Magic Find",
    "legacyBaseStat": "Max HP +1–3",
    "traits": [
      "sturdy",
      "swift",
      "sigdmg",
      "iron",
      "dashcdr"
    ],
    "specialSpell": {
      "name": "THUNDER CALL",
      "key": "thundercall",
      "pattern": "bounce",
      "cooldown": "600f / 10s",
      "desc": "THUNDER CALL (signature spell (periodic auto-cast)), ricochet bounce pattern, every 10s"
    },
    "lore": "A spark from the first lightning to hit the Hole.",
    "prefixes": [
      "swift",
      "sigdmg"
    ],
    "suffixes": [
      "sturdy",
      "iron",
      "dashcdr"
    ]
  },
  {
    "id": "voidheart",
    "name": "Voidheart",
    "rarity": "Set",
    "type": "Charm",
    "slot": "neck",
    "element": "void",
    "set": "VOID",
    "baseStat": "Utility Base · Implicit: +10–20 MF Magic Find",
    "legacyBaseStat": "Max HP +1–3",
    "traits": [
      "vamp",
      "sturdy",
      "iron",
      "skilllvl",
      "voidt"
    ],
    "specialSpell": {
      "name": "VOID PULSE",
      "key": "voidpulse",
      "pattern": "ring",
      "cooldown": "600f / 10s",
      "desc": "VOID PULSE (signature spell (periodic auto-cast)), ring pattern, every 10s"
    },
    "lore": "The Jester's heart. It beats once per void. Nobody laughs.",
    "prefixes": [
      "skilllvl",
      "voidt"
    ],
    "suffixes": [
      "vamp",
      "sturdy",
      "iron"
    ]
  },
  {
    "id": "wintersheart",
    "name": "Winter's Heart",
    "rarity": "Set",
    "type": "Charm",
    "slot": "neck",
    "element": "ice",
    "set": "FROSTBOUND",
    "baseStat": "Utility Base · Implicit: +10–20 MF Magic Find",
    "legacyBaseStat": "Max HP +1–3",
    "traits": [
      "frostA",
      "sturdy",
      "skilllvl",
      "greedy",
      "iron"
    ],
    "specialSpell": {
      "name": "WINTER BOLT",
      "key": "winterbolt",
      "pattern": "single",
      "cooldown": "600f / 10s",
      "desc": "WINTER BOLT (signature spell (periodic auto-cast)), single pattern, every 10s"
    },
    "lore": "The blizzard that buried the east door. Still beating.",
    "prefixes": [
      "frostA",
      "skilllvl"
    ],
    "suffixes": [
      "sturdy",
      "greedy",
      "iron"
    ]
  },
  {
    "id": "deadeye2",
    "name": "Deadeye",
    "rarity": "Set",
    "type": "Crossbow",
    "slot": "hand",
    "element": "physical",
    "set": "DEADEYE",
    "baseStat": "11–18 Dmg (0.85x) · Implicit: +1 Pierce",
    "legacyBaseStat": "Fire Rate +8–12%",
    "traits": [
      "opener",
      "swift",
      "critdmg",
      "deadly",
      "pierce"
    ],
    "specialSpell": {
      "name": "DEADEYE SHOT",
      "key": "deadeye2",
      "pattern": "piercing",
      "cooldown": "600f / 10s",
      "desc": "DEADEYE SHOT (signature spell (periodic auto-cast)), piercing pattern, every 10s"
    },
    "lore": "The eye that never blinks. It watched the gate for a century.",
    "prefixes": [
      "opener",
      "swift",
      "critdmg",
      "deadly",
      "pierce"
    ],
    "suffixes": []
  },
  {
    "id": "fangmoon",
    "name": "Fang of the Moon",
    "rarity": "Set",
    "type": "Dagger",
    "slot": "hand",
    "element": "physical",
    "set": "MOONFANG",
    "baseStat": "5–9 Dmg (1.30x) · Implicit: +5–10% Crit Chance",
    "legacyBaseStat": "Fire Rate +8–12%",
    "traits": [
      "deadly",
      "dodgeproc",
      "vamp",
      "precise",
      "pierce"
    ],
    "specialSpell": {
      "name": "MOON FANG",
      "key": "moonfang",
      "pattern": "piercing",
      "cooldown": "600f / 10s",
      "desc": "MOON FANG (signature spell (periodic auto-cast)), piercing pattern, every 10s"
    },
    "lore": "Moonhowl's fang. The pack follows the white one.",
    "prefixes": [
      "deadly",
      "precise",
      "pierce"
    ],
    "suffixes": [
      "dodgeproc",
      "vamp"
    ]
  },
  {
    "id": "venomfang",
    "name": "Venomfang",
    "rarity": "Set",
    "type": "Dagger",
    "slot": "hand",
    "element": "poison",
    "set": "VENOM",
    "baseStat": "5–9 Dmg (1.30x) · Implicit: +5–10% Crit Chance",
    "legacyBaseStat": "Fire Rate +8–12%",
    "traits": [
      "wounds",
      "precise",
      "vamp",
      "venom",
      "pierce"
    ],
    "specialSpell": {
      "name": "VENOM STING",
      "key": "venomsting",
      "pattern": "piercing",
      "cooldown": "600f / 10s",
      "desc": "VENOM STING (signature spell (periodic auto-cast)), piercing pattern, every 10s"
    },
    "lore": "Queen Vespa's spare fang. She has more. She always has more.",
    "prefixes": [
      "wounds",
      "precise",
      "venom",
      "pierce"
    ],
    "suffixes": [
      "vamp"
    ]
  },
  {
    "id": "thunderbolt2",
    "name": "Thunderbolt",
    "rarity": "Set",
    "type": "Javelin",
    "slot": "hand",
    "element": "lightning",
    "set": "THUNDERBOLT",
    "baseStat": "8–13 Dmg (1.10x) · Implicit: +1 Bounce",
    "legacyBaseStat": "Bullet Speed +8–12%",
    "traits": [
      "swift",
      "bounce",
      "critdmg",
      "stun",
      "pierce"
    ],
    "specialSpell": {
      "name": "THUNDERBOLT",
      "key": "thunderbolt2",
      "pattern": "single",
      "cooldown": "600f / 10s",
      "desc": "THUNDERBOLT (signature spell (periodic auto-cast)), single pattern, every 10s"
    },
    "lore": "Faster than the storm it summons.",
    "prefixes": [
      "swift",
      "bounce",
      "critdmg",
      "stun",
      "pierce"
    ],
    "suffixes": []
  },
  {
    "id": "aegisshield",
    "name": "Aegis Shield",
    "rarity": "Set",
    "type": "Shield",
    "slot": "hand",
    "element": "physical",
    "set": "AEGIS",
    "baseStat": "Defense Base · Implicit: +10–18% Armor",
    "legacyBaseStat": "Armor +12–19%",
    "traits": [
      "iron",
      "sturdy",
      "thorns",
      "mend",
      "flatred"
    ],
    "specialSpell": {
      "name": "AEGIS SHOT",
      "key": "aegisshot",
      "pattern": "single",
      "cooldown": "600f / 10s",
      "desc": "AEGIS SHOT (signature spell (periodic auto-cast)), single pattern, every 10s"
    },
    "lore": "The shield that never broke. Its bearer did.",
    "prefixes": [],
    "suffixes": [
      "iron",
      "sturdy",
      "thorns",
      "mend",
      "flatred"
    ]
  },
  {
    "id": "ashenaegis",
    "name": "Ashen Aegis",
    "rarity": "Set",
    "type": "Shield",
    "slot": "hand",
    "element": "fire",
    "set": "SUNFIRE",
    "baseStat": "Defense Base · Implicit: +10–18% Armor",
    "legacyBaseStat": "Armor +8–12%",
    "traits": [
      "fireA",
      "iron",
      "sturdy",
      "fleet",
      "res"
    ],
    "specialSpell": {
      "name": "ASH BLAST",
      "key": "ashblast",
      "pattern": "single",
      "cooldown": "600f / 10s",
      "desc": "ASH BLAST (signature spell (periodic auto-cast)), single pattern, every 10s"
    },
    "lore": "Ash that refused to fall. Like her.",
    "prefixes": [
      "fireA"
    ],
    "suffixes": [
      "iron",
      "sturdy",
      "fleet",
      "res"
    ]
  },
  {
    "id": "crownshield",
    "name": "Crown Shield",
    "rarity": "Set",
    "type": "Shield",
    "slot": "hand",
    "element": "physical",
    "set": "CROWN",
    "baseStat": "Defense Base · Implicit: +10–18% Armor",
    "legacyBaseStat": "Armor +8–12%",
    "traits": [
      "sturdy",
      "greedy",
      "goldfind",
      "iron",
      "fleet"
    ],
    "specialSpell": {
      "name": "CROWN SHOT",
      "key": "crownshot",
      "pattern": "single",
      "cooldown": "600f / 10s",
      "desc": "CROWN SHOT (signature spell (periodic auto-cast)), single pattern, every 10s"
    },
    "lore": "The royal guard's shield. It guarded nothing but dessert.",
    "prefixes": [],
    "suffixes": [
      "sturdy",
      "greedy",
      "goldfind",
      "iron",
      "fleet"
    ]
  },
  {
    "id": "deadeyeshield",
    "name": "Deadeye Shield",
    "rarity": "Set",
    "type": "Shield",
    "slot": "hand",
    "element": "physical",
    "set": "DEADEYE",
    "baseStat": "Defense Base · Implicit: +10–18% Armor",
    "legacyBaseStat": "Armor +8–12%",
    "traits": [
      "iron",
      "sturdy",
      "flatred",
      "fleet",
      "graze"
    ],
    "specialSpell": {
      "name": "DEADEYE BOLT",
      "key": "deadeyebolt",
      "pattern": "single",
      "cooldown": "600f / 10s",
      "desc": "DEADEYE BOLT (signature spell (periodic auto-cast)), single pattern, every 10s"
    },
    "lore": "The third warden's crosshair. He never missed.",
    "prefixes": [],
    "suffixes": [
      "iron",
      "sturdy",
      "flatred",
      "fleet",
      "graze"
    ]
  },
  {
    "id": "dragonshield",
    "name": "Dragon Shield",
    "rarity": "Set",
    "type": "Shield",
    "slot": "hand",
    "element": "physical",
    "set": "DRAGONLANCE",
    "baseStat": "Defense Base · Implicit: +10–18% Armor",
    "legacyBaseStat": "Armor +8–12%",
    "traits": [
      "iron",
      "sturdy",
      "fleet",
      "quick",
      "barrier"
    ],
    "specialSpell": {
      "name": "DRAGON SHOT",
      "key": "dragonshot",
      "pattern": "single",
      "cooldown": "600f / 10s",
      "desc": "DRAGON SHOT (signature spell (periodic auto-cast)), single pattern, every 10s"
    },
    "lore": "Its scales. It gave them willingly. That's the sad part.",
    "prefixes": [
      "quick"
    ],
    "suffixes": [
      "iron",
      "sturdy",
      "fleet",
      "barrier"
    ]
  },
  {
    "id": "glacialaegis",
    "name": "Glacial Aegis",
    "rarity": "Set",
    "type": "Shield",
    "slot": "hand",
    "element": "ice",
    "set": "FROSTBOUND",
    "baseStat": "Defense Base · Implicit: +10–18% Armor",
    "legacyBaseStat": "Armor +8–12%",
    "traits": [
      "frostB",
      "iron",
      "sturdy",
      "fleet",
      "res"
    ],
    "specialSpell": {
      "name": "GLACIAL SHOT",
      "key": "glacialshot",
      "pattern": "single",
      "cooldown": "600f / 10s",
      "desc": "GLACIAL SHOT (signature spell (periodic auto-cast)), single pattern, every 10s"
    },
    "lore": "The winter the wardens hid behind. It held.",
    "prefixes": [
      "frostB"
    ],
    "suffixes": [
      "iron",
      "sturdy",
      "fleet",
      "res"
    ]
  },
  {
    "id": "peltmight",
    "name": "Pelt of Night",
    "rarity": "Set",
    "type": "Shield",
    "slot": "hand",
    "element": "physical",
    "set": "MOONFANG",
    "baseStat": "Defense Base · Implicit: +10–18% Armor",
    "legacyBaseStat": "Armor +8–12%",
    "traits": [
      "iron",
      "sturdy",
      "wounds",
      "vamp",
      "berserk"
    ],
    "specialSpell": {
      "name": "PELT SHOT",
      "key": "peltshot",
      "pattern": "single",
      "cooldown": "600f / 10s",
      "desc": "PELT SHOT (signature spell (periodic auto-cast)), single pattern, every 10s"
    },
    "lore": "The pack-mother's pelt. She died facing the gate.",
    "prefixes": [
      "wounds"
    ],
    "suffixes": [
      "iron",
      "sturdy",
      "vamp",
      "berserk"
    ]
  },
  {
    "id": "starshield",
    "name": "Star Shield",
    "rarity": "Set",
    "type": "Shield",
    "slot": "hand",
    "element": "physical",
    "set": "STARWEAVER",
    "baseStat": "Defense Base · Implicit: +10–18% Armor",
    "legacyBaseStat": "Armor +8–12%",
    "traits": [
      "iron",
      "sturdy",
      "flatred",
      "iframe",
      "greedy"
    ],
    "specialSpell": {
      "name": "STAR SHOT",
      "key": "starshot",
      "pattern": "single",
      "cooldown": "600f / 10s",
      "desc": "STAR SHOT (signature spell (periodic auto-cast)), single pattern, every 10s"
    },
    "lore": "Starlight, captured. It dimmed the day she fell.",
    "prefixes": [],
    "suffixes": [
      "iron",
      "sturdy",
      "flatred",
      "iframe",
      "greedy"
    ]
  },
  {
    "id": "stormshield",
    "name": "Storm Shield",
    "rarity": "Set",
    "type": "Shield",
    "slot": "hand",
    "element": "lightning",
    "set": "STORMCALLER",
    "baseStat": "Defense Base · Implicit: +10–18% Armor",
    "legacyBaseStat": "Armor +8–12%",
    "traits": [
      "iron",
      "sturdy",
      "heavy",
      "fleet",
      "graze"
    ],
    "specialSpell": {
      "name": "STORM SHOT",
      "key": "stormshot2",
      "pattern": "fan x3",
      "cooldown": "600f / 10s",
      "desc": "STORM SHOT (signature spell (periodic auto-cast)), fan x3 pattern, every 10s"
    },
    "lore": "Struck by lightning. It said thank you.",
    "prefixes": [
      "heavy"
    ],
    "suffixes": [
      "iron",
      "sturdy",
      "fleet",
      "graze"
    ]
  },
  {
    "id": "carapace",
    "name": "Swarm Carapace",
    "rarity": "Set",
    "type": "Shield",
    "slot": "hand",
    "element": "poison",
    "set": "VENOM",
    "baseStat": "Defense Base · Implicit: +10–18% Armor",
    "legacyBaseStat": "Armor +8–12%",
    "traits": [
      "iron",
      "venom",
      "vamp",
      "thorns",
      "loh"
    ],
    "specialSpell": {
      "name": "CARAPACE SHOT",
      "key": "carapaceshot",
      "pattern": "single",
      "cooldown": "600f / 10s",
      "desc": "CARAPACE SHOT (signature spell (periodic auto-cast)), single pattern, every 10s"
    },
    "lore": "Woven from a thousand wings. Each one carried a message.",
    "prefixes": [
      "venom"
    ],
    "suffixes": [
      "iron",
      "vamp",
      "thorns",
      "loh"
    ]
  },
  {
    "id": "tempestaegis",
    "name": "Tempest Aegis",
    "rarity": "Set",
    "type": "Shield",
    "slot": "hand",
    "element": "lightning",
    "set": "TEMPEST",
    "baseStat": "Defense Base · Implicit: +10–18% Armor",
    "legacyBaseStat": "Armor +8–12%",
    "traits": [
      "iron",
      "sturdy",
      "swift",
      "fleet",
      "res"
    ],
    "specialSpell": {
      "name": "STORM SHOT",
      "key": "stormshot",
      "pattern": "single",
      "cooldown": "600f / 10s",
      "desc": "STORM SHOT (signature spell (periodic auto-cast)), single pattern, every 10s"
    },
    "lore": "The rest between movements. Silence, armored.",
    "prefixes": [
      "swift"
    ],
    "suffixes": [
      "iron",
      "sturdy",
      "fleet",
      "res"
    ]
  },
  {
    "id": "thundershield",
    "name": "Thunder Shield",
    "rarity": "Set",
    "type": "Shield",
    "slot": "hand",
    "element": "lightning",
    "set": "THUNDERBOLT",
    "baseStat": "Defense Base · Implicit: +10–18% Armor",
    "legacyBaseStat": "Armor +8–12%",
    "traits": [
      "iron",
      "sturdy",
      "swift",
      "fleet",
      "graze"
    ],
    "specialSpell": {
      "name": "THUNDER SHOT",
      "key": "thundershot",
      "pattern": "fan x3",
      "cooldown": "600f / 10s",
      "desc": "THUNDER SHOT (signature spell (periodic auto-cast)), fan x3 pattern, every 10s"
    },
    "lore": "It rings when struck. The wardens used it as an alarm.",
    "prefixes": [
      "swift"
    ],
    "suffixes": [
      "iron",
      "sturdy",
      "fleet",
      "graze"
    ]
  },
  {
    "id": "voidaegis",
    "name": "Void Aegis",
    "rarity": "Set",
    "type": "Shield",
    "slot": "hand",
    "element": "void",
    "set": "VOID",
    "baseStat": "Defense Base · Implicit: +10–18% Armor",
    "legacyBaseStat": "Armor +8–12%",
    "traits": [
      "vamp",
      "iron",
      "sturdy",
      "res",
      "flatred"
    ],
    "specialSpell": {
      "name": "VOID SHOT",
      "key": "voidshot",
      "pattern": "single",
      "cooldown": "600f / 10s",
      "desc": "VOID SHOT (signature spell (periodic auto-cast)), single pattern, every 10s"
    },
    "lore": "It hungers, quietly. Like an audience.",
    "prefixes": [],
    "suffixes": [
      "vamp",
      "iron",
      "sturdy",
      "res",
      "flatred"
    ]
  },
  {
    "id": "dragonlance2",
    "name": "Dragon Lance",
    "rarity": "Set",
    "type": "Spear",
    "slot": "hand",
    "element": "physical",
    "set": "DRAGONLANCE",
    "baseStat": "8–14 Dmg (1.00x) · Implicit: +10–18% Projectile Speed",
    "legacyBaseStat": "Pierce +1–2",
    "traits": [
      "bossdmg",
      "swift",
      "pierce",
      "heavy",
      "projrange"
    ],
    "specialSpell": {
      "name": "DRAGON LANCE",
      "key": "dragonlance",
      "pattern": "piercing",
      "cooldown": "600f / 10s",
      "desc": "DRAGON LANCE (signature spell (periodic auto-cast)), piercing pattern, every 10s"
    },
    "lore": "The last dragon's tooth, made into a lance.",
    "prefixes": [
      "bossdmg",
      "swift",
      "pierce",
      "heavy",
      "projrange"
    ],
    "suffixes": []
  },
  {
    "id": "stormstaff2",
    "name": "Storm Staff",
    "rarity": "Set",
    "type": "Staff",
    "slot": "hand",
    "element": "lightning",
    "set": "STORMCALLER",
    "baseStat": "13–21 Dmg (0.70x) · Implicit: +12–20% Elemental Damage",
    "legacyBaseStat": "AoE Size +8–12%",
    "traits": [
      "heavy",
      "critdmg",
      "swift",
      "skilllvl",
      "edmg"
    ],
    "specialSpell": {
      "name": "STORM BLAST",
      "key": "stormblast",
      "pattern": "single",
      "cooldown": "600f / 10s",
      "desc": "STORM BLAST (signature spell (periodic auto-cast)), single pattern, every 10s"
    },
    "lore": "The storm's own walking stick. It walks alone now.",
    "prefixes": [
      "heavy",
      "critdmg",
      "swift",
      "skilllvl",
      "edmg"
    ],
    "suffixes": []
  },
  {
    "id": "aegisblade",
    "name": "Aegis Blade",
    "rarity": "Set",
    "type": "Sword",
    "slot": "hand",
    "element": "physical",
    "set": "AEGIS",
    "baseStat": "9–15 Dmg (1.00x) · Implicit: +10–20% Enhanced Damage",
    "legacyBaseStat": "Bullet Speed +8–12%",
    "traits": [
      "iron",
      "bossdmg",
      "swift",
      "pristine",
      "pierce"
    ],
    "specialSpell": {
      "name": "AEGIS SLASH",
      "key": "aegisslash",
      "pattern": "single",
      "cooldown": "600f / 10s",
      "desc": "AEGIS SLASH (signature spell (periodic auto-cast)), single pattern, every 10s"
    },
    "lore": "Forged from shield-metal. Defense, given an edge.",
    "prefixes": [
      "bossdmg",
      "swift",
      "pierce"
    ],
    "suffixes": [
      "iron",
      "pristine"
    ]
  },
  {
    "id": "cinderblade",
    "name": "Cinder Blade",
    "rarity": "Set",
    "type": "Sword",
    "slot": "hand",
    "element": "fire",
    "set": "SUNFIRE",
    "baseStat": "9–15 Dmg (1.00x) · Implicit: +10–20% Enhanced Damage",
    "legacyBaseStat": "Bullet Speed +8–12%",
    "traits": [
      "fireA",
      "swift",
      "flatele",
      "heavy",
      "critdmg"
    ],
    "specialSpell": {
      "name": "CINDER SLASH",
      "key": "cinderslash",
      "pattern": "single",
      "cooldown": "600f / 10s",
      "desc": "CINDER SLASH (signature spell (periodic auto-cast)), single pattern, every 10s"
    },
    "lore": "Quenched in Lina Reverse's tears. She cried forward.",
    "prefixes": [
      "fireA",
      "swift",
      "flatele",
      "heavy",
      "critdmg"
    ],
    "suffixes": []
  },
  {
    "id": "crownblade",
    "name": "Crown Blade",
    "rarity": "Set",
    "type": "Sword",
    "slot": "hand",
    "element": "physical",
    "set": "CROWN",
    "baseStat": "9–15 Dmg (1.00x) · Implicit: +10–20% Enhanced Damage",
    "legacyBaseStat": "Bullet Speed +8–12%",
    "traits": [
      "greedy",
      "pristine",
      "goldfind",
      "swift",
      "pierce"
    ],
    "specialSpell": {
      "name": "CROWN SLASH",
      "key": "crownslash",
      "pattern": "single",
      "cooldown": "600f / 10s",
      "desc": "CROWN SLASH (signature spell (periodic auto-cast)), single pattern, every 10s"
    },
    "lore": "A blade fit for a king. The queen used it to cut cake.",
    "prefixes": [
      "swift",
      "pierce"
    ],
    "suffixes": [
      "greedy",
      "pristine",
      "goldfind"
    ]
  },
  {
    "id": "frostblade",
    "name": "Frostbound Blade",
    "rarity": "Set",
    "type": "Sword",
    "slot": "hand",
    "element": "ice",
    "set": "FROSTBOUND",
    "baseStat": "9–15 Dmg (1.00x) · Implicit: +10–20% Enhanced Damage",
    "legacyBaseStat": "Bullet Speed +8–12%",
    "traits": [
      "frostB",
      "swift",
      "flatele",
      "cdr",
      "pierce"
    ],
    "specialSpell": {
      "name": "FROST SLASH",
      "key": "frostslash",
      "pattern": "single",
      "cooldown": "600f / 10s",
      "desc": "FROST SLASH (signature spell (periodic auto-cast)), single pattern, every 10s"
    },
    "lore": "Frostbite's apology. It never melts.",
    "prefixes": [
      "frostB",
      "swift",
      "flatele",
      "pierce"
    ],
    "suffixes": [
      "cdr"
    ]
  },
  {
    "id": "tempestblade",
    "name": "Tempest Blade",
    "rarity": "Set",
    "type": "Sword",
    "slot": "hand",
    "element": "lightning",
    "set": "TEMPEST",
    "baseStat": "9–15 Dmg (1.00x) · Implicit: +10–20% Enhanced Damage",
    "legacyBaseStat": "Bullet Speed +8–12%",
    "traits": [
      "swift",
      "pen",
      "critdmg",
      "quick",
      "shock"
    ],
    "specialSpell": {
      "name": "TEMPEST SLASH",
      "key": "tempestslash",
      "pattern": "single",
      "cooldown": "600f / 10s",
      "desc": "TEMPEST SLASH (signature spell (periodic auto-cast)), single pattern, every 10s"
    },
    "lore": "The Conductor's downbeat. Every storm starts here.",
    "prefixes": [
      "swift",
      "pen",
      "critdmg",
      "quick",
      "shock"
    ],
    "suffixes": []
  },
  {
    "id": "voidblade",
    "name": "Void Blade",
    "rarity": "Set",
    "type": "Sword",
    "slot": "hand",
    "element": "void",
    "set": "VOID",
    "baseStat": "9–15 Dmg (1.00x) · Implicit: +10–20% Enhanced Damage",
    "legacyBaseStat": "Bullet Speed +8–12%",
    "traits": [
      "vamp",
      "lok",
      "voidt",
      "execute",
      "pierce"
    ],
    "specialSpell": {
      "name": "VOID SLASH",
      "key": "voidslash",
      "pattern": "single",
      "cooldown": "600f / 10s",
      "desc": "VOID SLASH (signature spell (periodic auto-cast)), single pattern, every 10s"
    },
    "lore": "The Jester's punchline. You won't get it.",
    "prefixes": [
      "voidt",
      "execute",
      "pierce"
    ],
    "suffixes": [
      "vamp",
      "lok"
    ]
  },
  {
    "id": "starwand2",
    "name": "Star Wand",
    "rarity": "Set",
    "type": "Wand",
    "slot": "hand",
    "element": "physical",
    "set": "STARWEAVER",
    "baseStat": "7–12 Dmg (1.10x) · Implicit: +12–20% Signature Damage",
    "legacyBaseStat": "Crit Chance +8–12%",
    "traits": [
      "critdmg",
      "swift",
      "edmg",
      "pristine",
      "droplvl"
    ],
    "specialSpell": {
      "name": "STAR BOLT",
      "key": "starbolt",
      "pattern": "single",
      "cooldown": "600f / 10s",
      "desc": "STAR BOLT (signature spell (periodic auto-cast)), single pattern, every 10s"
    },
    "lore": "Starweaver's own wand. It hums with starlight.",
    "prefixes": [
      "critdmg",
      "swift",
      "edmg",
      "droplvl"
    ],
    "suffixes": [
      "pristine"
    ]
  }
];

export function getAffixBandForRarity(meta, rarity) {
  if (!meta) return null;
  if (meta.presence) return { presence: true };
  if (meta.fixed !== undefined) return { fixed: meta.fixed, unit: meta.unit || '' };
  const r = String(rarity || 'Unique').toLowerCase();
  if (r === 'magic') return { min: meta.magicMin, max: meta.magicMax, unit: meta.unit || '', step: meta.step || 1 };
  if (r === 'rare') return { min: meta.rareMin, max: meta.rareMax, unit: meta.unit || '', step: meta.step || 1 };
  if (r === 'mythic' || r === 'set') return { min: meta.mythicMin, max: meta.mythicMax, unit: meta.unit || '', step: meta.step || 1 };
  return { min: meta.uniqueMin, max: meta.uniqueMax, unit: meta.unit || '', step: meta.step || 1 };
}

function rollInBand(min, max, step = 1, rng = Math.random) {
  if (min === max) return min;
  if (step < 1) {
    const steps = Math.round((max - min) / step);
    const val = min + Math.floor(rng() * (steps + 1)) * step;
    return Number(val.toFixed(2));
  }
  return min + Math.floor(rng() * (max - min + 1));
}

export function getEdmgTierName(val) {
  if (val >= 90) return 'Massive';
  if (val >= 70) return 'Brutal';
  if (val >= 50) return 'Vicious';
  if (val >= 30) return 'Deadly';
  return 'Jagged';
}

export function calcGoldValue(rarity, rollQualityPct = 50, affixCount = 4) {
  const baseByRarity = { Magic: 65, Rare: 180, Unique: 520, Set: 950, Mythic: 1450 };
  const base = baseByRarity[rarity] || 250;
  const qualityMult = 0.75 + (Math.max(0, Math.min(100, rollQualityPct)) / 100) * 0.75;
  return Math.round(base * qualityMult + affixCount * 28);
}

/**
 * Rolls Base Damage, Base Implicit, and all Prefix/Suffix affixes inside their
 * exact [Min–Max] rarity bands. Returns transparent min/max bounds so players
 * immediately see top-tier vs lowest-tier roll quality + vendor Gold value.
 */
export function rollItemStats(item, customRng = Math.random) {
  if (!item) return null;
  const rarity = item.rarity || 'Unique';
  const baseSpec = BASE_TYPES_TABLE[item.type] || BASE_TYPES_TABLE.Sword;
  const rolledTraits = {};
  const rolledAffixes = [];

  let totalRollable = 0;
  let perfectCount = 0;
  let qualitySum = 0;

  // 1. Roll Base Damage (Weapons)
  let rolledBaseDmg = null;
  if (baseSpec.itemClass === 'Weapon') {
    const val = rollInBand(baseSpec.dmgMin, baseSpec.dmgMax, 1, customRng);
    const pct = baseSpec.dmgMax > baseSpec.dmgMin ? (val - baseSpec.dmgMin) / (baseSpec.dmgMax - baseSpec.dmgMin) : 1;
    totalRollable++;
    qualitySum += pct;
    if (val === baseSpec.dmgMax) perfectCount++;
    rolledBaseDmg = {
      value: val,
      min: baseSpec.dmgMin,
      max: baseSpec.dmgMax,
      speedMult: baseSpec.speedMult,
      speedLabel: baseSpec.speedLabel,
      isMax: val === baseSpec.dmgMax,
      isMin: val === baseSpec.dmgMin
    };
  }

  // 2. Roll Base Type Implicit
  let rolledImplicit = null;
  if (baseSpec.implicitFixed !== undefined) {
    rolledImplicit = {
      key: baseSpec.implicitKey,
      name: baseSpec.implicitName,
      value: baseSpec.implicitFixed,
      fixed: true,
      unit: baseSpec.implicitUnit || ''
    };
  } else {
    const val = rollInBand(baseSpec.implicitMin, baseSpec.implicitMax, 1, customRng);
    const pct = baseSpec.implicitMax > baseSpec.implicitMin ? (val - baseSpec.implicitMin) / (baseSpec.implicitMax - baseSpec.implicitMin) : 1;
    totalRollable++;
    qualitySum += pct;
    if (val === baseSpec.implicitMax) perfectCount++;
    rolledImplicit = {
      key: baseSpec.implicitKey,
      name: baseSpec.implicitName,
      value: val,
      min: baseSpec.implicitMin,
      max: baseSpec.implicitMax,
      unit: baseSpec.implicitUnit || '',
      isMax: val === baseSpec.implicitMax,
      isMin: val === baseSpec.implicitMin
    };
  }

  // 3. Roll each Prefix/Suffix inside its rarity band
  for (const traitKey of (item.traits || [])) {
    const meta = AFFIX_POOL_59[traitKey];
    if (!meta) continue;
    const band = getAffixBandForRarity(meta, rarity);

    if (band.presence) {
      rolledTraits[traitKey] = 1;
      rolledAffixes.push({
        key: traitKey, name: meta.name, stat: meta.stat, side: meta.side, group: meta.group,
        presence: true, value: 1, unit: ''
      });
      continue;
    }

    if (band.fixed !== undefined) {
      rolledTraits[traitKey] = band.fixed;
      rolledAffixes.push({
        key: traitKey, name: meta.name, stat: meta.stat, side: meta.side, group: meta.group,
        fixed: true, value: band.fixed, unit: band.unit || ''
      });
      continue;
    }

    if (band.min !== undefined && band.max !== undefined) {
      const val = rollInBand(band.min, band.max, band.step || 1, customRng);
      rolledTraits[traitKey] = val;
      const isRollableRange = band.max > band.min;
      if (isRollableRange) {
        totalRollable++;
        qualitySum += (val - band.min) / (band.max - band.min);
        if (val === band.max) perfectCount++;
      }
      rolledAffixes.push({
        key: traitKey,
        name: meta.name,
        stat: meta.stat,
        side: meta.side,
        group: meta.group,
        value: val,
        min: band.min,
        max: band.max,
        unit: band.unit || '',
        tierName: traitKey === 'edmg' ? getEdmgTierName(val) : null,
        isMax: isRollableRange && val === band.max,
        isMin: isRollableRange && val === band.min
      });
    }
  }

  const rollQualityPct = totalRollable > 0 ? Math.round((qualitySum / totalRollable) * 100) : 100;
  const isPerfect = totalRollable > 0 && perfectCount === totalRollable;
  const goldValue = calcGoldValue(rarity, rollQualityPct, rolledAffixes.length);

  return {
    ...item,
    baseSpec,
    rolledBaseDmg,
    rolledImplicit,
    rolledAffixes,
    rolledTraits,
    rollQualityPct,
    isPerfect,
    goldValue,
    rolledAt: Date.now()
  };
}

/**
 * Diablo 2 Random Drop Generator for Magic (2 affixes) and Rare (3 affixes) items.
 * Strictly obeys Slot Pools, Element Locks, and 1-Affix-Per-Group rules,
 * generating authentic D2 "<Prefix> <BaseType> <Suffix>" loot names.
 */
const RANDOM_ELEMENTS = ['physical', 'fire', 'ice', 'lightning', 'poison', 'void'];
const RARE_TITLES_A = ['Blood', 'Storm', 'Grim', 'Dread', 'Soul', 'Rune', 'Viper', 'Frost', 'Ember', 'Gale', 'Shadow', 'Iron'];
const RARE_TITLES_B = ['Fang', 'Bite', 'Edge', 'Ward', 'Grasp', 'Spire', 'Mark', 'Song', 'Bane', 'Crest', 'Heart', 'Shard'];

export function rollRandomD2Item(rarity = 'Rare', opts = {}, customRng = Math.random) {
  const targetRarity = rarity === 'Magic' ? 'Magic' : 'Rare';
  const count = RARITY_AFFIX_COUNTS[targetRarity];
  const baseKeys = Object.keys(BASE_TYPES_TABLE);
  const type = opts.type && BASE_TYPES_TABLE[opts.type]
    ? opts.type
    : baseKeys[Math.floor(customRng() * baseKeys.length)];
  const baseSpec = BASE_TYPES_TABLE[type];
  const element = opts.element && RANDOM_ELEMENTS.includes(opts.element)
    ? opts.element
    : RANDOM_ELEMENTS[Math.floor(customRng() * RANDOM_ELEMENTS.length)];

  // Eligible affixes by slot pool, element lock, and rarity gate (e.g. dashcharge is Unique+)
  const eligible = Object.values(AFFIX_POOL_59).filter((af) => {
    if (af.minRarity === 'Unique') return false;
    if (!af.slots.includes(baseSpec.itemClass)) return false;
    if (af.lock === 'item_element' && element === 'physical') return false;
    if (af.lock && !['item_element', 'one_element'].includes(af.lock) && af.lock !== element) return false;
    return true;
  });

  const prefixesPool = eligible.filter((a) => a.side === 'Prefix');
  const suffixesPool = eligible.filter((a) => a.side === 'Suffix');

  // Slot-leaning prefix/suffix split:
  // Magic (2): Weapons 1P+1S, Shields/Charms 0-1P+1-2S
  // Rare  (3): Weapons 2P+1S, Shields/Charms 1P+2S
  let wantP = targetRarity === 'Magic'
    ? (baseSpec.itemClass === 'Weapon' ? 1 : (customRng() < 0.5 ? 1 : 0))
    : (baseSpec.itemClass === 'Weapon' ? 2 : 1);
  let wantS = count - wantP;

  const picked = [];
  const usedGroups = new Set();

  const pickFrom = (pool, n) => {
    const copy = pool.slice();
    while (n > 0 && copy.length > 0) {
      const idx = Math.floor(customRng() * copy.length);
      const cand = copy.splice(idx, 1)[0];
      if (usedGroups.has(cand.group)) continue;
      usedGroups.add(cand.group);
      picked.push(cand);
      n--;
    }
  };

  pickFrom(prefixesPool, wantP);
  pickFrom(suffixesPool, wantS);
  if (picked.length < count) pickFrom(eligible, count - picked.length);

  const pPicked = picked.filter((a) => a.side === 'Prefix');
  const sPicked = picked.filter((a) => a.side === 'Suffix');

  let name = type;
  if (targetRarity === 'Magic') {
    const pre = pPicked[0]?.d2Prefix ? `${pPicked[0].d2Prefix} ` : '';
    const suf = sPicked[0]?.d2Suffix ? ` ${sPicked[0].d2Suffix}` : '';
    name = `${pre}${type}${suf}`.trim();
  } else {
    const tA = RARE_TITLES_A[Math.floor(customRng() * RARE_TITLES_A.length)];
    const tB = RARE_TITLES_B[Math.floor(customRng() * RARE_TITLES_B.length)];
    name = `${tA} ${tB} (${type})`;
  }

  const baseStat = baseSpec.itemClass === 'Weapon'
    ? `${baseSpec.dmgMin}–${baseSpec.dmgMax} Dmg (${baseSpec.speedMult.toFixed(2)}x) · Implicit: ${baseSpec.implicitFixed !== undefined ? '+' + baseSpec.implicitFixed : '+' + baseSpec.implicitMin + '–' + baseSpec.implicitMax + baseSpec.implicitUnit} ${baseSpec.implicitName}`
    : `${baseSpec.speedLabel} · Implicit: +${baseSpec.implicitMin}–${baseSpec.implicitMax}${baseSpec.implicitUnit} ${baseSpec.implicitName}`;

  const draftItem = {
    id: `rand_${targetRarity.toLowerCase()}_${type.toLowerCase()}_${Math.floor(customRng() * 1e9).toString(36)}`,
    name,
    rarity: targetRarity,
    type,
    slot: baseSpec.slot,
    element,
    set: null,
    baseStat,
    traits: picked.map((a) => a.key),
    prefixes: pPicked.map((a) => a.key),
    suffixes: sPicked.map((a) => a.key),
    specialSpell: null,
    lore: targetRarity === 'Magic'
      ? 'Random Diablo 2 Magic drop (2 affixes). Sell for gold or equip.'
      : 'Random Diablo 2 Rare drop (3 affixes). Sell for gold or equip.',
    isRandomDrop: true
  };

  return rollItemStats(draftItem, customRng);
}

/**
 * Lightweight, zero-allocation client-side Loot Filter.
 */
export function filterLootItem(item, cfg = {}) {
  if (!item) return false;
  if (cfg.rarities && Array.isArray(cfg.rarities) && cfg.rarities.length > 0 && !cfg.rarities.includes(item.rarity)) return false;
  if (cfg.element && cfg.element !== 'ALL' && item.element !== cfg.element) return false;
  if (cfg.type && cfg.type !== 'ALL' && item.type !== cfg.type) return false;
  if (cfg.affix && cfg.affix !== 'ALL' && !(item.traits || []).includes(cfg.affix)) return false;
  if (cfg.minRollPct && typeof item.rollQualityPct === 'number' && item.rollQualityPct < cfg.minRollPct) return false;
  if (cfg.perfectOnly && !item.isPerfect) return false;
  if (cfg.search) {
    const s = String(cfg.search).toLowerCase();
    const hay = `${item.name} ${item.type} ${item.element} ${item.set || ''} ${item.specialSpell?.name || ''} ${(item.traits || []).join(' ')}`.toLowerCase();
    if (!hay.includes(s)) return false;
  }
  return true;
}
