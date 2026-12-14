/**
 * KIZUNA 233-ITEM DIABLO 2 CATALOG & PER-DROP STAT ROLLING ENGINE
 * Parsed from authoritative Excel specification (171 Unique, 23 Mythic, 39 Set across 13 sets).
 * Implements per-drop stat rolling within rarity bands, Perfect Roll detection,
 * set bonuses, and live Unique/Mythic Special Spell stat lines and combat activation.
 */

export const DIABLO2_TRAITS_METADATA = {
  swift: { name: 'Swift', stat: 'Fire Rate', uniqueMin: 18, uniqueMax: 23, mythicMin: 23, mythicMax: 28, setMin: 23, setMax: 28, unit: '%' },
  heavy: { name: 'Heavy', stat: 'AoE Size', uniqueMin: 25, uniqueMax: 30, mythicMin: 30, mythicMax: 35, setMin: 30, setMax: 35, unit: '%' },
  sturdy: { name: 'Sturdy', stat: 'Max HP', fixed: 1, unit: ' HP' },
  greedy: { name: 'Treasure', stat: 'Magic Find', uniqueMin: 30, uniqueMax: 50, mythicMin: 30, mythicMax: 50, setMin: 30, setMax: 50, unit: ' MF' },
  lucky: { name: 'Magic Find', stat: 'Magic Find', uniqueMin: 35, uniqueMax: 55, mythicMin: 35, mythicMax: 55, setMin: 35, setMax: 55, unit: ' MF' },
  vamp: { name: 'Vampiric', stat: 'Life Steal', uniqueMin: 20, uniqueMax: 25, mythicMin: 25, mythicMax: 30, setMin: 25, setMax: 30, unit: '%' },
  fireA: { name: 'Ember', stat: 'Fire Patch', uniqueMin: 50, uniqueMax: 60, mythicMin: 60, mythicMax: 70, setMin: 60, setMax: 70, unit: 'f' },
  fireB: { name: 'Ignite', stat: 'Ignite Spread', uniqueMin: 50, uniqueMax: 60, mythicMin: 60, mythicMax: 70, setMin: 60, setMax: 70, unit: 'f' },
  frostA: { name: 'Brittle', stat: 'Frost Vuln', uniqueMin: 50, uniqueMax: 60, mythicMin: 60, mythicMax: 70, setMin: 60, setMax: 70, unit: 'f' },
  frostB: { name: 'Glacial', stat: 'Deep Freeze', uniqueMin: 50, uniqueMax: 60, mythicMin: 60, mythicMax: 70, setMin: 60, setMax: 70, unit: 'f' },
  pierce: { name: 'Piercing', stat: 'Pierce', fixed: 1, unit: '' },
  iron: { name: 'Ironclad', stat: 'Armor', uniqueMin: 18, uniqueMax: 23, mythicMin: 23, mythicMax: 28, setMin: 23, setMax: 28, unit: '%' },
  quick: { name: 'Quick', stat: 'Bullet Speed', uniqueMin: 18, uniqueMax: 23, mythicMin: 23, mythicMax: 28, setMin: 23, setMax: 28, unit: '%' },
  haste: { name: 'Haste', stat: 'Fire Rate', uniqueMin: 25, uniqueMax: 30, mythicMin: 30, mythicMax: 35, setMin: 30, setMax: 35, unit: '%' },
  seek: { name: 'Seeking', stat: 'Homing', uniqueMin: 30, uniqueMax: 35, mythicMin: 35, mythicMax: 40, setMin: 35, setMax: 40, unit: '%' },
  shock: { name: 'Voltaic', stat: 'Lightning', presence: true },
  voidt: { name: 'Null', stat: 'Void', presence: true },
  venom: { name: 'Toxic', stat: 'Poison', presence: true },
  fleet: { name: 'Fleet', stat: 'Move Speed', uniqueMin: 18, uniqueMax: 23, mythicMin: 23, mythicMax: 28, setMin: 23, setMax: 28, unit: '%' },
  quickness: { name: 'Quickness', stat: 'Projectile Speed', fixed: 1, unit: '' },
  cdr: { name: 'Quickening', stat: 'Cooldown Reduction', uniqueMin: 15, uniqueMax: 20, mythicMin: 20, mythicMax: 25, setMin: 20, setMax: 25, unit: '%' },
  multishot: { name: 'Twin Fangs', stat: 'Multishot', fixed: 1, unit: '' },
  splitshot: { name: 'Split Shot', stat: 'Split Shot', fixed: 1, unit: '' },
  precise: { name: 'Precise', stat: 'Crit Chance', uniqueMin: 20, uniqueMax: 25, mythicMin: 25, mythicMax: 30, setMin: 25, setMax: 30, unit: '%' },
  grief: { name: 'Grief', stat: 'Flat Damage', uniqueFixed: 2, mythicFixed: 3, setFixed: 4, unit: ' dmg' }
};

export const SETS_DEFINITION = {
  MOONFANG: { name: 'Moonfang', active: true, bonus2pc: '+15% bullet speed', bonus3pc: 'WEREWOLF (+30% armor, +25% bullet speed, +2 pierce)', items: ['Fang of the Moon', 'Moonstone Collar', 'Pelt of Night'] },
  SUNFIRE: { name: 'Sunfire', active: true, bonus2pc: '+60 pyro', bonus3pc: 'SUNFIRE FORM (fire always active, +15% AoE, burn stacks)', items: ['Ashen Aegis', 'Cinder Blade', 'Ember Pendant'] },
  FROSTBOUND: { name: 'Frostbound', active: true, bonus2pc: '+60 frost', bonus3pc: 'ICE FORM (frost always active, +1 max HP, enemies shatter)', items: ['Frostbound Blade', 'Glacial Aegis', "Winter's Heart"] },
  VENOM: { name: 'Venom', active: true, bonus2pc: '+1 pierce', bonus3pc: 'SWARM FORM (swarm attacks, +25% move speed, poison spreads)', items: ['Swarm Carapace', 'Swarmheart', 'Venomfang'] },
  TEMPEST: { name: 'Tempest', active: true, bonus2pc: '+15% bullet speed', bonus3pc: 'TEMPEST FORM (+20% bullet speed, +15% AoE, chain lightning)', items: ['Tempest Aegis', 'Tempest Blade', 'Tempest Heart'] },
  VOID: { name: 'Void', active: true, bonus2pc: '+1 max HP', bonus3pc: 'VOID FORM (+10% armor, heal on kill)', items: ['Void Aegis', 'Void Blade', 'Voidheart'] },
  STARWEAVER: { name: 'Starweaver', active: false, bonus2pc: '+20% homing', bonus3pc: 'STAR FORM (homing max, +20% bullet speed)', items: ['Star Pendant', 'Star Shield', 'Star Wand'] },
  STORMCALLER: { name: 'Stormcaller', active: false, bonus2pc: '+15% AoE', bonus3pc: 'STORM FORM (AoE +25%, chain lightning)', items: ['Storm Pendant', 'Storm Shield', 'Storm Staff'] },
  DRAGONLANCE: { name: 'Dragonlance', active: false, bonus2pc: '+1 pierce', bonus3pc: 'DRAGON FORM (pierce +2)', items: ['Dragon Lance', 'Dragon Pendant', 'Dragon Shield'] },
  THUNDERBOLT: { name: 'Thunderbolt', active: false, bonus2pc: '+15% bullet speed', bonus3pc: 'THUNDER FORM (+30% bullet speed, +15% fire rate)', items: ['Thunder Pendant', 'Thunder Shield', 'Thunderbolt'] },
  DEADEYE: { name: 'Deadeye', active: false, bonus2pc: '—', bonus3pc: 'DEADEYE FORM (+20% homing)', items: ['Deadeye', 'Deadeye Pendant', 'Deadeye Shield'] },
  AEGIS: { name: 'Aegis', active: false, bonus2pc: '+15% armor', bonus3pc: 'AEGIS FORM (+40% armor, +1 max HP)', items: ['Aegis Blade', 'Aegis Pendant', 'Aegis Shield'] },
  CROWN: { name: 'Crown', active: false, bonus2pc: '+10 MF', bonus3pc: 'CROWN FORM (+25 MF, +1 max HP, Magic Find)', items: ['Crown Blade', 'Crown Jewel', 'Crown Shield'] }
};

export const MASTER_233_ITEMS_CATALOG = [
  {
    "name": "Abyss Pearl",
    "rarity": "Unique",
    "type": "Charm",
    "slot": "neck",
    "element": "void",
    "baseStat": "Max HP +3 (fixed)",
    "rollRanges": "Sturdy: +1 (fixed); Ironclad: 18–23%; Magic Find: 35–55 MF points; Null: Presence (mechanic on)",
    "desc": "No signature spell in code. Its power is its base stat and traits. Traits: Sturdy (sturdy), Ironclad (iron), Magic Find (lucky), Null (voidt).",
    "lore": "It glows with light that never was. The deep keeps its own counsel.",
    "id": "uniq_abyss_pearl",
    "traits": [
      "sturdy",
      "iron",
      "lucky",
      "voidt"
    ]
  },
  {
    "name": "Baron's Goblet",
    "rarity": "Unique",
    "type": "Charm",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Magic Find +15% (fixed)",
    "rollRanges": "Treasure: 30–50 MF points; Magic Find: 35–55 MF points; Ironclad: 18–23%; Heavy: 25–30%",
    "effect": "effect key `gobletshot` · pattern arc · cooldown 600f / 10s",
    "desc": "GOBLET SHOT (arcing projectile, physical element, auto-casts every 10s). Traits: Treasure (greedy), Magic Find (lucky), Ironclad (iron), Heavy (heavy).",
    "lore": "He drank to every victory. The cup outlasted them all.",
    "id": "uniq_baron_s_goblet",
    "traits": [
      "greedy",
      "lucky",
      "iron",
      "heavy"
    ],
    "specialSpell": {
      "name": "GOBLET SHOT",
      "key": "gobletshot",
      "pattern": "arc",
      "cooldown": "600f / 10s",
      "desc": "GOBLET SHOT (arcing projectile, physical element, auto-casts every 10s)"
    }
  },
  {
    "name": "Captain's Compass",
    "rarity": "Unique",
    "type": "Charm",
    "slot": "neck",
    "element": "physical",
    "baseStat": "Max HP +2 (fixed)",
    "rollRanges": "Sturdy: +1 (fixed); Magic Find: 35–55 MF points; Treasure: 30–50 MF points; Ironclad: 18–23%",
    "effect": "effect key `cannonbarrage` · cooldown 900f / 15s",
    "desc": "CANNON BARRAGE (auto-casts every 15s). Missile barrage: telegraphed target circles, then cannon missiles land. One of the three original signature spells — implemented in its own cast function, so no pattern field in the spell table. Traits: Sturdy (sturdy), Magic Find (lucky), Treasure (greedy), Ironclad (iron).",
    "lore": "It points to treasure. Or trouble. The captain never learned the difference.",
    "id": "uniq_captain_s_compass",
    "traits": [
      "sturdy",
      "lucky",
      "greedy",
      "iron"
    ],
    "specialSpell": {
      "name": "CANNON BARRAGE",
      "key": "cannonbarrage",
      "pattern": "forward",
      "cooldown": "900f / 15s",
      "desc": "CANNON BARRAGE (auto-casts every 15s)"
    }
  },
  {
    "name": "Cinder Crown",
    "rarity": "Unique",
    "type": "Charm",
    "slot": "neck",
    "element": "fire",
    "baseStat": "Max HP +2 (fixed)",
    "rollRanges": "Ember: 50–60 frames; Sturdy: +1 (fixed); Ironclad: 18–23%; Treasure: 30–50 MF points",
    "effect": "effect key `holyfire`",
    "desc": "HOLY FIRE AURA (item effect). Always-on aura while equipped: enemies within 120px take damage every 60 frames (1s). Traits: Ember (fireA), Sturdy (sturdy), Ironclad (iron), Treasure (greedy).",
    "lore": "Lina Reverse's crown. Warm to the touch, forever.",
    "id": "uniq_cinder_crown",
    "traits": [
      "fireA",
      "sturdy",
      "iron",
      "greedy"
    ],
    "specialSpell": {
      "name": "HOLY FIRE AURA",
      "key": "holyfire",
      "pattern": "forward",
      "cooldown": "passive",
      "desc": "HOLY FIRE AURA (item effect)"
    }
  },
  {
    "name": "Colossus Belt",
    "rarity": "Unique",
    "type": "Charm",
    "slot": "neck",
    "element": "physical",
    "baseStat": "Max HP +3 (fixed)",
    "rollRanges": "Sturdy: +1 (fixed); Ironclad: 18–23%; Fleet: 18–23%; Magic Find: 35–55 MF points",
    "effect": "effect key `unstoppable` · cooldown 1200f / 20s",
    "desc": "UNSTOPPABLE (auto-casts every 20s). Buff spell: Unstoppable for 300 frames (5s) — immune to knockback while active. Traits: Sturdy (sturdy), Ironclad (iron), Fleet (fleet), Magic Find (lucky).",
    "lore": "It held up the sky for a giant. It barely holds your trousers.",
    "id": "uniq_colossus_belt",
    "traits": [
      "sturdy",
      "iron",
      "fleet",
      "lucky"
    ],
    "specialSpell": {
      "name": "UNSTOPPABLE",
      "key": "unstoppable",
      "pattern": "forward",
      "cooldown": "1200f / 20s",
      "desc": "UNSTOPPABLE (auto-casts every 20s)"
    }
  },
  {
    "name": "Deadeye Lens",
    "rarity": "Unique",
    "type": "Charm",
    "slot": "neck",
    "element": "physical",
    "baseStat": "Max HP +2 (fixed)",
    "rollRanges": "Precise: 20–25%; Ironclad: 18–23%; Swift: 18–23%; Magic Find: 35–55 MF points",
    "effect": "effect key `lensmark` · pattern piercing · cooldown 600f / 10s",
    "desc": "DEADEYE MARK (piercing projectile, physical element, auto-casts every 10s). Traits: Precise (precise), Ironclad (iron), Swift (swift), Magic Find (lucky).",
    "lore": "It sees the one weak spot. Imogen's. Everything else is scenery.",
    "id": "uniq_deadeye_lens",
    "traits": [
      "precise",
      "iron",
      "swift",
      "lucky"
    ],
    "specialSpell": {
      "name": "DEADEYE MARK",
      "key": "lensmark",
      "pattern": "piercing",
      "cooldown": "600f / 10s",
      "desc": "DEADEYE MARK (piercing projectile, physical element, auto-casts every 10s)"
    }
  },
  {
    "name": "Double-Barrel Charm",
    "rarity": "Unique",
    "type": "Charm",
    "slot": "neck",
    "element": "physical",
    "baseStat": "Max HP +2 (fixed)",
    "rollRanges": "Twin Fangs: +1 (fixed); Magic Find: 35–55 MF points; Seeking: 30–35%; Swift: 18–23%",
    "effect": "effect key `doublebarrel` · pattern fan x2 · cooldown 600f / 10s",
    "desc": "DOUBLE BARREL (fan of 2, physical element, auto-casts every 10s). Traits: Twin Fangs (multishot), Magic Find (lucky), Seeking (seek), Swift (swift).",
    "lore": "Two barrels. Twice the luck. Warden Hart's. He needed it.",
    "id": "uniq_double_barrel_charm",
    "traits": [
      "multishot",
      "lucky",
      "seek",
      "swift"
    ],
    "specialSpell": {
      "name": "DOUBLE BARREL",
      "key": "doublebarrel",
      "pattern": "fan x2",
      "cooldown": "600f / 10s",
      "desc": "DOUBLE BARREL (fan of 2, physical element, auto-casts every 10s)"
    }
  },
  {
    "name": "Emberheart Pendant",
    "rarity": "Unique",
    "type": "Charm",
    "slot": "neck",
    "element": "fire",
    "baseStat": "Max HP +2 (fixed)",
    "rollRanges": "Ember: 50–60 frames; Heavy: 25–30%; Sturdy: +1 (fixed); Ironclad: 18–23%",
    "effect": "effect key `emberheart` · pattern single · cooldown 600f / 10s",
    "desc": "EMBERHEART (single projectile, fire element, auto-casts every 10s). Traits: Ember (fireA), Heavy (heavy), Sturdy (sturdy), Ironclad (iron).",
    "lore": "A coal that never goes out. Lina's first ember. She kept it.",
    "id": "uniq_emberheart_pendant",
    "traits": [
      "fireA",
      "heavy",
      "sturdy",
      "iron"
    ],
    "specialSpell": {
      "name": "EMBERHEART",
      "key": "emberheart",
      "pattern": "single",
      "cooldown": "600f / 10s",
      "desc": "EMBERHEART (single projectile, fire element, auto-casts every 10s)"
    }
  },
  {
    "name": "Fedora",
    "rarity": "Unique",
    "type": "Charm",
    "slot": "neck",
    "element": "physical",
    "baseStat": "Max HP +2 (fixed)",
    "rollRanges": "Sturdy: +1 (fixed); Magic Find: 35–55 MF points; Fleet: 18–23%; Ironclad: 18–23%",
    "effect": "effect key `whipcrack` · pattern fan x7 · cooldown 600f / 10s",
    "desc": "WHIP CRACK (fan of 7, physical element, auto-casts every 10s). Traits: Sturdy (sturdy), Magic Find (lucky), Fleet (fleet), Ironclad (iron).",
    "lore": "It has seen every trap. It tipped itself to none of them.",
    "id": "uniq_fedora",
    "traits": [
      "sturdy",
      "lucky",
      "fleet",
      "iron"
    ],
    "specialSpell": {
      "name": "WHIP CRACK",
      "key": "whipcrack",
      "pattern": "fan x7",
      "cooldown": "600f / 10s",
      "desc": "WHIP CRACK (fan of 7, physical element, auto-casts every 10s)"
    }
  },
  {
    "name": "Furnace Core",
    "rarity": "Unique",
    "type": "Charm",
    "slot": "neck",
    "element": "fire",
    "baseStat": "Max HP +2 (fixed)",
    "rollRanges": "Ember: 50–60 frames; Sturdy: +1 (fixed); Ironclad: 18–23%; Magic Find: 35–55 MF points",
    "effect": "effect key `furnaceblast` · pattern single · cooldown 600f / 10s",
    "desc": "FURNACE BLAST (single projectile, fire element, auto-casts every 10s). Traits: Ember (fireA), Sturdy (sturdy), Ironclad (iron), Magic Find (lucky).",
    "lore": "The heart of the machine. It burns coal and grudges.",
    "id": "uniq_furnace_core",
    "traits": [
      "fireA",
      "sturdy",
      "iron",
      "lucky"
    ],
    "specialSpell": {
      "name": "FURNACE BLAST",
      "key": "furnaceblast",
      "pattern": "single",
      "cooldown": "600f / 10s",
      "desc": "FURNACE BLAST (single projectile, fire element, auto-casts every 10s)"
    }
  },
  {
    "name": "Glacier Pendant",
    "rarity": "Unique",
    "type": "Charm",
    "slot": "neck",
    "element": "ice",
    "baseStat": "Max HP +2 (fixed)",
    "rollRanges": "Glacial: 50–60 frames; Ironclad: 18–23%; Sturdy: +1 (fixed); Fleet: 18–23%",
    "effect": "effect key `glaciershard` · pattern single · cooldown 600f / 10s",
    "desc": "GLACIER SHARD (single projectile, ice element, auto-casts every 10s). Traits: Glacial (frostB), Ironclad (iron), Sturdy (sturdy), Fleet (fleet).",
    "lore": "Cold that waited ten thousand years. It can wait for you.",
    "id": "uniq_glacier_pendant",
    "traits": [
      "frostB",
      "iron",
      "sturdy",
      "fleet"
    ],
    "specialSpell": {
      "name": "GLACIER SHARD",
      "key": "glaciershard",
      "pattern": "single",
      "cooldown": "600f / 10s",
      "desc": "GLACIER SHARD (single projectile, ice element, auto-casts every 10s)"
    }
  },
  {
    "name": "Golden Idol",
    "rarity": "Unique",
    "type": "Charm",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Magic Find +20% (fixed)",
    "rollRanges": "Treasure: 30–50 MF points; Magic Find: 35–55 MF points; Heavy: 25–30%; Ironclad: 18–23%",
    "effect": "effect key `boulderrun` · pattern roamer · cooldown 600f / 10s",
    "desc": "BOULDER RUN (roaming projectile, physical element, auto-casts every 10s). Traits: Treasure (greedy), Magic Find (lucky), Heavy (heavy), Ironclad (iron).",
    "lore": "Worth the boulder. She says. The boulder disagrees.",
    "id": "uniq_golden_idol",
    "traits": [
      "greedy",
      "lucky",
      "heavy",
      "iron"
    ],
    "specialSpell": {
      "name": "BOULDER RUN",
      "key": "boulderrun",
      "pattern": "roamer",
      "cooldown": "600f / 10s",
      "desc": "BOULDER RUN (roaming projectile, physical element, auto-casts every 10s)"
    }
  },
  {
    "name": "Golden Peel",
    "rarity": "Unique",
    "type": "Charm",
    "slot": "neck",
    "element": "physical",
    "baseStat": "Max HP +3; Magic Find +20% (fixed)",
    "rollRanges": "Sturdy: +1 (fixed); Treasure: 30–50 MF points; Magic Find: 35–55 MF points; Fleet: 18–23%",
    "effect": "effect key `meteorcast`",
    "desc": "CHANCE TO CAST METEOR (item effect). On kill: 25% chance to cast Meteor on the kill spot (boss kills included). Traits: Sturdy (sturdy), Treasure (greedy), Magic Find (lucky), Fleet (fleet).",
    "lore": "The Banana Queen's peel. Royalty is slippery.",
    "id": "uniq_golden_peel",
    "traits": [
      "sturdy",
      "greedy",
      "lucky",
      "fleet"
    ],
    "specialSpell": {
      "name": "CHANCE TO CAST METEOR",
      "key": "meteorcast",
      "pattern": "forward",
      "cooldown": "passive",
      "desc": "CHANCE TO CAST METEOR (item effect)"
    }
  },
  {
    "name": "Gumball",
    "rarity": "Unique",
    "type": "Charm",
    "slot": "neck",
    "element": "physical",
    "baseStat": "Max HP +2 (fixed)",
    "rollRanges": "Sturdy: +1 (fixed); Treasure: 30–50 MF points; Fleet: 18–23%; Ironclad: 18–23%",
    "effect": "effect key `sugarcrystals` · pattern fan x4 · cooldown 600f / 10s",
    "desc": "SUGAR CRYSTALS (fan of 4, physical element, auto-casts every 10s). Traits: Sturdy (sturdy), Treasure (greedy), Fleet (fleet), Ironclad (iron).",
    "lore": "Chewed by the Sugar Witch herself. She blew a bubble the size of the Hole.",
    "id": "uniq_gumball",
    "traits": [
      "sturdy",
      "greedy",
      "fleet",
      "iron"
    ],
    "specialSpell": {
      "name": "SUGAR CRYSTALS",
      "key": "sugarcrystals",
      "pattern": "fan x4",
      "cooldown": "600f / 10s",
      "desc": "SUGAR CRYSTALS (fan of 4, physical element, auto-casts every 10s)"
    }
  },
  {
    "name": "Hollow Key",
    "rarity": "Unique",
    "type": "Charm",
    "slot": "neck",
    "element": "physical",
    "baseStat": "Max HP +2 (fixed)",
    "rollRanges": "Sturdy: +1 (fixed); Ironclad: 18–23%; Fleet: 18–23%; Magic Find: 35–55 MF points",
    "desc": "No signature spell in code. Its power is its base stat and traits. Traits: Sturdy (sturdy), Ironclad (iron), Fleet (fleet), Magic Find (lucky).",
    "lore": "Not a key. A tooth. The Hollow sheds them.",
    "id": "uniq_hollow_key",
    "traits": [
      "sturdy",
      "iron",
      "fleet",
      "lucky"
    ]
  },
  {
    "name": "Honeycomb",
    "rarity": "Unique",
    "type": "Charm",
    "slot": "neck",
    "element": "physical",
    "baseStat": "Max HP +2 (fixed)",
    "rollRanges": "Sturdy: +1 (fixed); Treasure: 30–50 MF points; Ironclad: 18–23%; Magic Find: 35–55 MF points",
    "effect": "effect key `honeyshot` · pattern single · cooldown 600f / 10s",
    "desc": "HONEY SHOT (single projectile, physical element, auto-casts every 10s). Traits: Sturdy (sturdy), Treasure (greedy), Ironclad (iron), Magic Find (lucky).",
    "lore": "From the hive behind the throne. The bees objected.",
    "id": "uniq_honeycomb",
    "traits": [
      "sturdy",
      "greedy",
      "iron",
      "lucky"
    ],
    "specialSpell": {
      "name": "HONEY SHOT",
      "key": "honeyshot",
      "pattern": "single",
      "cooldown": "600f / 10s",
      "desc": "HONEY SHOT (single projectile, physical element, auto-casts every 10s)"
    }
  },
  {
    "name": "Hourglass Pendant",
    "rarity": "Unique",
    "type": "Charm",
    "slot": "neck",
    "element": "physical",
    "baseStat": "Max HP +2 (fixed)",
    "rollRanges": "Quickening: 15–20%; Quick: 18–23%; Haste: 25–30%; Magic Find: 35–55 MF points",
    "effect": "effect key `hourglass` · pattern single · cooldown 600f / 10s",
    "desc": "HOURGLASS (single projectile, physical element, auto-casts every 10s). Traits: Quickening (cdr), Quick (quick), Haste (haste), Magic Find (lucky).",
    "lore": "The sand falls faster when you wear it. The Oracle's joke.",
    "id": "uniq_hourglass_pendant",
    "traits": [
      "cdr",
      "quick",
      "haste",
      "lucky"
    ],
    "specialSpell": {
      "name": "HOURGLASS",
      "key": "hourglass",
      "pattern": "single",
      "cooldown": "600f / 10s",
      "desc": "HOURGLASS (single projectile, physical element, auto-casts every 10s)"
    }
  },
  {
    "name": "Inkwell of Endings",
    "rarity": "Unique",
    "type": "Charm",
    "slot": "neck",
    "element": "ice",
    "baseStat": "Max HP +2 (fixed)",
    "rollRanges": "Sturdy: +1 (fixed); Ironclad: 18–23%; Brittle: 50–60 frames; Magic Find: 35–55 MF points",
    "desc": "No signature spell in code. Its power is its base stat and traits. Traits: Sturdy (sturdy), Ironclad (iron), Brittle (frostA), Magic Find (lucky).",
    "lore": "Every story ends in ink. Hers ended mid-sentence.",
    "id": "uniq_inkwell_of_endings",
    "traits": [
      "sturdy",
      "iron",
      "frostA",
      "lucky"
    ]
  },
  {
    "name": "Key Ward",
    "rarity": "Unique",
    "type": "Charm",
    "slot": "neck",
    "element": "physical",
    "baseStat": "Max HP +2 (fixed)",
    "rollRanges": "Sturdy: +1 (fixed); Ironclad: 18–23%; Fleet: 18–23%; Magic Find: 35–55 MF points",
    "desc": "No signature spell in code. Its power is its base stat and traits. Traits: Sturdy (sturdy), Ironclad (iron), Fleet (fleet), Magic Find (lucky).",
    "lore": "The last warden's key. It never turned. He wouldn't let it.",
    "id": "uniq_key_ward",
    "traits": [
      "sturdy",
      "iron",
      "fleet",
      "lucky"
    ]
  },
  {
    "name": "Nightweave",
    "rarity": "Unique",
    "type": "Charm",
    "slot": "neck",
    "element": "void",
    "baseStat": "Max HP +2 (fixed)",
    "rollRanges": "Sturdy: +1 (fixed); Fleet: 18–23%; Null: Presence (mechanic on); Ironclad: 18–23%",
    "effect": "effect key `nightbolt` · pattern single · cooldown 600f / 10s",
    "desc": "NIGHT BOLT (single projectile, void element, auto-casts every 10s). Traits: Sturdy (sturdy), Fleet (fleet), Null (voidt), Ironclad (iron).",
    "lore": "Woven from the night sky. It smells like cold.",
    "id": "uniq_nightweave",
    "traits": [
      "sturdy",
      "fleet",
      "voidt",
      "iron"
    ],
    "specialSpell": {
      "name": "NIGHT BOLT",
      "key": "nightbolt",
      "pattern": "single",
      "cooldown": "600f / 10s",
      "desc": "NIGHT BOLT (single projectile, void element, auto-casts every 10s)"
    }
  },
  {
    "name": "Null Charm",
    "rarity": "Unique",
    "type": "Charm",
    "slot": "neck",
    "element": "void",
    "baseStat": "Max HP +2 (fixed)",
    "rollRanges": "Null: Presence (mechanic on); Precise: 20–25%; Swift: 18–23%; Magic Find: 35–55 MF points",
    "effect": "effect key `nullbolt` · pattern single · cooldown 600f / 10s",
    "desc": "NULL BOLT (single projectile, void element, auto-casts every 10s). Traits: Null (voidt), Precise (precise), Swift (swift), Magic Find (lucky).",
    "lore": "It cancels everything it touches. Including doubt. Especially doubt.",
    "id": "uniq_null_charm",
    "traits": [
      "voidt",
      "precise",
      "swift",
      "lucky"
    ],
    "specialSpell": {
      "name": "NULL BOLT",
      "key": "nullbolt",
      "pattern": "single",
      "cooldown": "600f / 10s",
      "desc": "NULL BOLT (single projectile, void element, auto-casts every 10s)"
    }
  },
  {
    "name": "Oracle Gear",
    "rarity": "Unique",
    "type": "Charm",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Fire Rate +10% (fixed)",
    "rollRanges": "Swift: 18–23%; Quick: 18–23%; Haste: 25–30%; Quickening: 15–20%",
    "effect": "effect key `gearshot` · pattern single · cooldown 600f / 10s",
    "desc": "GEAR SHOT (single projectile, physical element, auto-casts every 10s). Traits: Swift (swift), Quick (quick), Haste (haste), Quickening (cdr).",
    "lore": "A gear that turns before it is wound. The Oracle never explained.",
    "id": "uniq_oracle_gear",
    "traits": [
      "swift",
      "quick",
      "haste",
      "cdr"
    ],
    "specialSpell": {
      "name": "GEAR SHOT",
      "key": "gearshot",
      "pattern": "single",
      "cooldown": "600f / 10s",
      "desc": "GEAR SHOT (single projectile, physical element, auto-casts every 10s)"
    }
  },
  {
    "name": "Pork Crown",
    "rarity": "Unique",
    "type": "Charm",
    "slot": "neck",
    "element": "physical",
    "baseStat": "Max HP +2 (fixed)",
    "rollRanges": "Sturdy: +1 (fixed); Treasure: 30–50 MF points; Ironclad: 18–23%; Magic Find: 35–55 MF points",
    "effect": "effect key `giantpig`",
    "desc": "ONE GIANT PIG (item effect). Periodic, every 900 frames (15s): one giant pig charges/spirals for about 4.5s, damaging what it hits. Traits: Sturdy (sturdy), Treasure (greedy), Ironclad (iron), Magic Find (lucky).",
    "lore": "The Pork King's crown. It fits. That's the worst part.",
    "id": "uniq_pork_crown",
    "traits": [
      "sturdy",
      "greedy",
      "iron",
      "lucky"
    ],
    "specialSpell": {
      "name": "ONE GIANT PIG",
      "key": "giantpig",
      "pattern": "forward",
      "cooldown": "passive",
      "desc": "ONE GIANT PIG (item effect)"
    }
  },
  {
    "name": "Prism Charm",
    "rarity": "Unique",
    "type": "Charm",
    "slot": "neck",
    "element": "physical",
    "baseStat": "Max HP +2 (fixed)",
    "rollRanges": "Split Shot: +1 (fixed); Seeking: 30–35%; Quick: 18–23%; Magic Find: 35–55 MF points",
    "effect": "effect key `prismsplit` · pattern fan x3 · cooldown 600f / 10s",
    "desc": "PRISM SPLIT (fan of 3, physical element, auto-casts every 10s). Traits: Split Shot (splitshot), Seeking (seek), Quick (quick), Magic Find (lucky).",
    "lore": "One beam in. A fan out. The Warden's spare eye.",
    "id": "uniq_prism_charm",
    "traits": [
      "splitshot",
      "seek",
      "quick",
      "lucky"
    ],
    "specialSpell": {
      "name": "PRISM SPLIT",
      "key": "prismsplit",
      "pattern": "fan x3",
      "cooldown": "600f / 10s",
      "desc": "PRISM SPLIT (fan of 3, physical element, auto-casts every 10s)"
    }
  },
  {
    "name": "Ronin's Code",
    "rarity": "Unique",
    "type": "Charm",
    "slot": "neck",
    "element": "physical",
    "baseStat": "Max HP +2 (fixed)",
    "rollRanges": "Sturdy: +1 (fixed); Swift: 18–23%; Ironclad: 18–23%; Magic Find: 35–55 MF points",
    "effect": "effect key `codeslash` · pattern single · cooldown 600f / 10s",
    "desc": "CODE SLASH (single projectile, physical element, auto-casts every 10s). Traits: Sturdy (sturdy), Swift (swift), Ironclad (iron), Magic Find (lucky).",
    "lore": "Seven rules. He broke the eighth: survive.",
    "id": "uniq_ronin_s_code",
    "traits": [
      "sturdy",
      "swift",
      "iron",
      "lucky"
    ],
    "specialSpell": {
      "name": "CODE SLASH",
      "key": "codeslash",
      "pattern": "single",
      "cooldown": "600f / 10s",
      "desc": "CODE SLASH (single projectile, physical element, auto-casts every 10s)"
    }
  },
  {
    "name": "Seed Pouch",
    "rarity": "Unique",
    "type": "Charm",
    "slot": "neck",
    "element": "physical",
    "baseStat": "Magic Find +15% (fixed)",
    "rollRanges": "Treasure: 30–50 MF points; Magic Find: 35–55 MF points; Ironclad: 18–23%; Sturdy: +1 (fixed)",
    "desc": "No signature spell in code. Its power is its base stat and traits. Traits: Treasure (greedy), Magic Find (lucky), Ironclad (iron), Sturdy (sturdy).",
    "lore": "Plant one. Get a forest. The forest remembers being planted.",
    "id": "uniq_seed_pouch",
    "traits": [
      "greedy",
      "lucky",
      "iron",
      "sturdy"
    ]
  },
  {
    "name": "Silencing Veil",
    "rarity": "Unique",
    "type": "Charm",
    "slot": "neck",
    "element": "void",
    "baseStat": "Max HP +2 (fixed)",
    "rollRanges": "Null: Presence (mechanic on); Seeking: 30–35%; Swift: 18–23%; Magic Find: 35–55 MF points",
    "effect": "effect key `silencingveil` · pattern ring · cooldown 600f / 10s",
    "desc": "SILENCING VEIL (ring of projectiles, void element, auto-casts every 10s). Traits: Null (voidt), Seeking (seek), Swift (swift), Magic Find (lucky).",
    "lore": "Spells die beneath it. The Librarian's bookmark for loud pages.",
    "id": "uniq_silencing_veil",
    "traits": [
      "voidt",
      "seek",
      "swift",
      "lucky"
    ],
    "specialSpell": {
      "name": "SILENCING VEIL",
      "key": "silencingveil",
      "pattern": "ring",
      "cooldown": "600f / 10s",
      "desc": "SILENCING VEIL (ring of projectiles, void element, auto-casts every 10s)"
    }
  },
  {
    "name": "Storm Eye",
    "rarity": "Unique",
    "type": "Charm",
    "slot": "neck",
    "element": "lightning",
    "baseStat": "Max HP +2 (fixed)",
    "rollRanges": "Voltaic: Presence (mechanic on); Magic Find: 35–55 MF points; Seeking: 30–35%; Swift: 18–23%",
    "effect": "effect key `stormeye` · pattern homing · cooldown 600f / 10s",
    "desc": "STORM EYE (homing projectile, lightning element, auto-casts every 10s). Traits: Voltaic (shock), Magic Find (lucky), Seeking (seek), Swift (swift).",
    "lore": "The calm in the center. Maren's eye. It watched the storm.",
    "id": "uniq_storm_eye",
    "traits": [
      "shock",
      "lucky",
      "seek",
      "swift"
    ],
    "specialSpell": {
      "name": "STORM EYE",
      "key": "stormeye",
      "pattern": "homing",
      "cooldown": "600f / 10s",
      "desc": "STORM EYE (homing projectile, lightning element, auto-casts every 10s)"
    }
  },
  {
    "name": "Thorn Crown",
    "rarity": "Unique",
    "type": "Charm",
    "slot": "neck",
    "element": "physical",
    "baseStat": "Max HP +2 (fixed)",
    "rollRanges": "Sturdy: +1 (fixed); Fleet: 18–23%; Ironclad: 18–23%; Quick: 18–23%",
    "effect": "effect key `thornshot` · pattern piercing · cooldown 600f / 10s",
    "desc": "THORN SHOT (piercing projectile, physical element, auto-casts every 10s). Traits: Sturdy (sturdy), Fleet (fleet), Ironclad (iron), Quick (quick).",
    "lore": "Every rose has its price. His was the whole garden.",
    "id": "uniq_thorn_crown",
    "traits": [
      "sturdy",
      "fleet",
      "iron",
      "quick"
    ],
    "specialSpell": {
      "name": "THORN SHOT",
      "key": "thornshot",
      "pattern": "piercing",
      "cooldown": "600f / 10s",
      "desc": "THORN SHOT (piercing projectile, physical element, auto-casts every 10s)"
    }
  },
  {
    "name": "Thunderheart Pendant",
    "rarity": "Unique",
    "type": "Charm",
    "slot": "neck",
    "element": "lightning",
    "baseStat": "Max HP +2 (fixed)",
    "rollRanges": "Voltaic: Presence (mechanic on); Swift: 18–23%; Quick: 18–23%; Magic Find: 35–55 MF points",
    "effect": "effect key `thunderheart` · pattern single · cooldown 600f / 10s",
    "desc": "THUNDERHEART (single projectile, lightning element, auto-casts every 10s). Traits: Voltaic (shock), Swift (swift), Quick (quick), Magic Find (lucky).",
    "lore": "It beats with the storm. Maren's heart, some say.",
    "id": "uniq_thunderheart_pendant",
    "traits": [
      "shock",
      "swift",
      "quick",
      "lucky"
    ],
    "specialSpell": {
      "name": "THUNDERHEART",
      "key": "thunderheart",
      "pattern": "single",
      "cooldown": "600f / 10s",
      "desc": "THUNDERHEART (single projectile, lightning element, auto-casts every 10s)"
    }
  },
  {
    "name": "Timepiece",
    "rarity": "Unique",
    "type": "Charm",
    "slot": "neck",
    "element": "physical",
    "baseStat": "Max HP +2 (fixed)",
    "rollRanges": "Sturdy: +1 (fixed); Ironclad: 18–23%; Magic Find: 35–55 MF points; Quickening: 15–20%",
    "effect": "effect key `timeshard` · pattern fan x3 · cooldown 600f / 10s",
    "desc": "TIME SHARD (fan of 3, physical element, auto-casts every 10s). Traits: Sturdy (sturdy), Ironclad (iron), Magic Find (lucky), Quickening (cdr).",
    "lore": "It ticks backward. The Oracle called it 'early.",
    "id": "uniq_timepiece",
    "traits": [
      "sturdy",
      "iron",
      "lucky",
      "cdr"
    ],
    "specialSpell": {
      "name": "TIME SHARD",
      "key": "timeshard",
      "pattern": "fan x3",
      "cooldown": "600f / 10s",
      "desc": "TIME SHARD (fan of 3, physical element, auto-casts every 10s)"
    }
  },
  {
    "name": "Toxin Pendant",
    "rarity": "Unique",
    "type": "Charm",
    "slot": "neck",
    "element": "physical",
    "baseStat": "Max HP +2 (fixed)",
    "rollRanges": "Toxic: Presence (mechanic on); Vampiric: 20–25%; Sturdy: +1 (fixed); Ironclad: 18–23%",
    "effect": "effect key `toxinbolt` · pattern single · cooldown 540f / 9s",
    "desc": "TOXIN BOLT (single projectile, physical element, auto-casts every 9s). Traits: Toxic (venom), Vampiric (vamp), Sturdy (sturdy), Ironclad (iron).",
    "lore": "A drop of venom, sealed in glass. The glass sweats. So will you.",
    "id": "uniq_toxin_pendant",
    "traits": [
      "venom",
      "vamp",
      "sturdy",
      "iron"
    ],
    "specialSpell": {
      "name": "TOXIN BOLT",
      "key": "toxinbolt",
      "pattern": "single",
      "cooldown": "540f / 9s",
      "desc": "TOXIN BOLT (single projectile, physical element, auto-casts every 9s)"
    }
  },
  {
    "name": "Warden Lens",
    "rarity": "Unique",
    "type": "Charm",
    "slot": "neck",
    "element": "ice",
    "baseStat": "Max HP +2 (fixed)",
    "rollRanges": "Sturdy: +1 (fixed); Ironclad: 18–23%; Brittle: 50–60 frames; Precise: 20–25%",
    "desc": "No signature spell in code. Its power is its base stat and traits. Traits: Sturdy (sturdy), Ironclad (iron), Brittle (frostA), Precise (precise).",
    "lore": "See every facet. Including your own. Especially your own.",
    "id": "uniq_warden_lens",
    "traits": [
      "sturdy",
      "iron",
      "frostA",
      "precise"
    ]
  },
  {
    "name": "Wobble Flask",
    "rarity": "Unique",
    "type": "Charm",
    "slot": "neck",
    "element": "physical",
    "baseStat": "Max HP +2 (fixed)",
    "rollRanges": "Sturdy: +1 (fixed); Magic Find: 35–55 MF points; Ironclad: 18–23%; Fleet: 18–23%",
    "effect": "effect key `noblestumble` · pattern burst2 x12 · cooldown 600f / 10s",
    "desc": "NOBLE STUMBLE (burst of 12, void element, auto-casts every 10s). Traits: Sturdy (sturdy), Magic Find (lucky), Ironclad (iron), Fleet (fleet).",
    "lore": "Never empty. Never full. Like his promises.",
    "id": "uniq_wobble_flask",
    "traits": [
      "sturdy",
      "lucky",
      "iron",
      "fleet"
    ],
    "specialSpell": {
      "name": "NOBLE STUMBLE",
      "key": "noblestumble",
      "pattern": "burst2 x12",
      "cooldown": "600f / 10s",
      "desc": "NOBLE STUMBLE (burst of 12, void element, auto-casts every 10s)"
    }
  },
  {
    "name": "Bone Bow",
    "rarity": "Unique",
    "type": "Crossbow",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Fire Rate +10% (fixed)",
    "rollRanges": "Heavy: 25–30%; Ironclad: 18–23%; Sturdy: +1 (fixed); Piercing: +1 (fixed)",
    "effect": "effect key `bonesummonarcher` · pattern summon x1 · cooldown 900f / 15s",
    "desc": "BONE SUMMON (summons 1 ally, physical element, auto-casts every 15s). Traits: Heavy (heavy), Ironclad (iron), Sturdy (sturdy), Piercing (pierce).",
    "lore": "Strung with sinew. Carved from something big. Don't ask.",
    "id": "uniq_bone_bow",
    "traits": [
      "heavy",
      "iron",
      "sturdy",
      "pierce"
    ],
    "specialSpell": {
      "name": "BONE SUMMON",
      "key": "bonesummonarcher",
      "pattern": "summon x1",
      "cooldown": "900f / 15s",
      "desc": "BONE SUMMON (summons 1 ally, physical element, auto-casts every 15s)"
    }
  },
  {
    "name": "Boulderfist",
    "rarity": "Unique",
    "type": "Crossbow",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Fire Rate +10% (fixed)",
    "rollRanges": "Heavy: 25–30%; Quick: 18–23%; Grief: +2 flat damage (fixed); Sturdy: +1 (fixed)",
    "effect": "effect key `earthquake` · cooldown 450f / 7.5s",
    "desc": "EARTHQUAKE (auto-casts every 7.5s). A crack line radiates from the player and damages along it. One of the three original signature spells — implemented in its own cast function, so no pattern field in the spell table. Traits: Heavy (heavy), Quick (quick), Grief (grief), Sturdy (sturdy).",
    "lore": "Gargantua's glove. He moved a mountain with it. The mountain remembers.",
    "id": "uniq_boulderfist",
    "traits": [
      "heavy",
      "quick",
      "grief",
      "sturdy"
    ],
    "specialSpell": {
      "name": "EARTHQUAKE",
      "key": "earthquake",
      "pattern": "forward",
      "cooldown": "450f / 7.5s",
      "desc": "EARTHQUAKE (auto-casts every 7"
    }
  },
  {
    "name": "Doom Bow",
    "rarity": "Unique",
    "type": "Crossbow",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Fire Rate +10% (fixed)",
    "rollRanges": "Grief: +2 flat damage (fixed); Vampiric: 20–25%; Swift: 18–23%; Piercing: +1 (fixed)",
    "effect": "effect key `doomarrow` · pattern single · cooldown 600f / 10s",
    "desc": "DOOM ARROW (single projectile, physical element, auto-casts every 10s). Traits: Grief (grief), Vampiric (vamp), Swift (swift), Piercing (pierce).",
    "lore": "It ends things. The Hollow's bell-ringers. One shot, one silence.",
    "id": "uniq_doom_bow",
    "traits": [
      "grief",
      "vamp",
      "swift",
      "pierce"
    ],
    "specialSpell": {
      "name": "DOOM ARROW",
      "key": "doomarrow",
      "pattern": "single",
      "cooldown": "600f / 10s",
      "desc": "DOOM ARROW (single projectile, physical element, auto-casts every 10s)"
    }
  },
  {
    "name": "Ember Bow",
    "rarity": "Unique",
    "type": "Crossbow",
    "slot": "hand",
    "element": "fire",
    "baseStat": "Fire Rate +10% (fixed)",
    "rollRanges": "Ember: 50–60 frames; Heavy: 25–30%; Swift: 18–23%; Piercing: +1 (fixed)",
    "effect": "effect key `emberarrow` · pattern single · cooldown 600f / 10s",
    "desc": "EMBER ARROW (single projectile, fire element, auto-casts every 10s). Traits: Ember (fireA), Heavy (heavy), Swift (swift), Piercing (pierce).",
    "lore": "Its bolts burn. Lina's archers never aimed. They didn't need to.",
    "id": "uniq_ember_bow",
    "traits": [
      "fireA",
      "heavy",
      "swift",
      "pierce"
    ],
    "specialSpell": {
      "name": "EMBER ARROW",
      "key": "emberarrow",
      "pattern": "single",
      "cooldown": "600f / 10s",
      "desc": "EMBER ARROW (single projectile, fire element, auto-casts every 10s)"
    }
  },
  {
    "name": "Frost Bow",
    "rarity": "Unique",
    "type": "Crossbow",
    "slot": "hand",
    "element": "ice",
    "baseStat": "Fire Rate +10% (fixed)",
    "rollRanges": "Brittle: 50–60 frames; Ironclad: 18–23%; Swift: 18–23%; Piercing: +1 (fixed)",
    "effect": "effect key `frostarrow` · pattern single · cooldown 600f / 10s",
    "desc": "FROST ARROW (single projectile, ice element, auto-casts every 10s). Traits: Brittle (frostA), Ironclad (iron), Swift (swift), Piercing (pierce).",
    "lore": "Its bolts freeze. Frostbite's honor guard. Polite. Lethal.",
    "id": "uniq_frost_bow",
    "traits": [
      "frostA",
      "iron",
      "swift",
      "pierce"
    ],
    "specialSpell": {
      "name": "FROST ARROW",
      "key": "frostarrow",
      "pattern": "single",
      "cooldown": "600f / 10s",
      "desc": "FROST ARROW (single projectile, ice element, auto-casts every 10s)"
    }
  },
  {
    "name": "Gilded Bow",
    "rarity": "Unique",
    "type": "Crossbow",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Fire Rate +10% (fixed)",
    "rollRanges": "Treasure: 30–50 MF points; Ironclad: 18–23%; Swift: 18–23%; Magic Find: 35–55 MF points",
    "effect": "effect key `gildedvolley` · pattern fan x3 · cooldown 600f / 10s",
    "desc": "GILDED VOLLEY (fan of 3, physical element, auto-casts every 10s). Traits: Treasure (greedy), Ironclad (iron), Swift (swift), Magic Find (lucky).",
    "lore": "Gold bolts. The queen's guard. They missed. A lot.",
    "id": "uniq_gilded_bow",
    "traits": [
      "greedy",
      "iron",
      "swift",
      "lucky"
    ],
    "specialSpell": {
      "name": "GILDED VOLLEY",
      "key": "gildedvolley",
      "pattern": "fan x3",
      "cooldown": "600f / 10s",
      "desc": "GILDED VOLLEY (fan of 3, physical element, auto-casts every 10s)"
    }
  },
  {
    "name": "Honey Bow",
    "rarity": "Unique",
    "type": "Crossbow",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Fire Rate +10% (fixed)",
    "rollRanges": "Treasure: 30–50 MF points; Magic Find: 35–55 MF points; Swift: 18–23%; Seeking: 30–35%",
    "effect": "effect key `honeyarrow` · pattern single · cooldown 600f / 10s",
    "desc": "HONEY ARROW (single projectile, physical element, auto-casts every 10s). Traits: Treasure (greedy), Magic Find (lucky), Swift (swift), Seeking (seek).",
    "lore": "Sticky bolts. Honeybear's archers. The enemy stays for dinner.",
    "id": "uniq_honey_bow",
    "traits": [
      "greedy",
      "lucky",
      "swift",
      "seek"
    ],
    "specialSpell": {
      "name": "HONEY ARROW",
      "key": "honeyarrow",
      "pattern": "single",
      "cooldown": "600f / 10s",
      "desc": "HONEY ARROW (single projectile, physical element, auto-casts every 10s)"
    }
  },
  {
    "name": "Moon Bow",
    "rarity": "Unique",
    "type": "Crossbow",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Fire Rate +10% (fixed)",
    "rollRanges": "Precise: 20–25%; Fleet: 18–23%; Swift: 18–23%; Seeking: 30–35%",
    "effect": "effect key `moonarrow` · pattern homing · cooldown 600f / 10s",
    "desc": "MOON ARROW (homing projectile, physical element, auto-casts every 10s). Traits: Precise (precise), Fleet (fleet), Swift (swift), Seeking (seek).",
    "lore": "It shoots moonlight. The pack hunts by it.",
    "id": "uniq_moon_bow",
    "traits": [
      "precise",
      "fleet",
      "swift",
      "seek"
    ],
    "specialSpell": {
      "name": "MOON ARROW",
      "key": "moonarrow",
      "pattern": "homing",
      "cooldown": "600f / 10s",
      "desc": "MOON ARROW (homing projectile, physical element, auto-casts every 10s)"
    }
  },
  {
    "name": "Night Bow",
    "rarity": "Unique",
    "type": "Crossbow",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Fire Rate +10% (fixed)",
    "rollRanges": "Precise: 20–25%; Quick: 18–23%; Swift: 18–23%; Fleet: 18–23%",
    "effect": "effect key `nightarrow` · pattern single · cooldown 450f / 7.5s",
    "desc": "NIGHT ARROW (single projectile, physical element, auto-casts every 7.5s). Traits: Precise (precise), Quick (quick), Swift (swift), Fleet (fleet).",
    "lore": "It shoots from the dark. The dark doesn't miss.",
    "id": "uniq_night_bow",
    "traits": [
      "precise",
      "quick",
      "swift",
      "fleet"
    ],
    "specialSpell": {
      "name": "NIGHT ARROW",
      "key": "nightarrow",
      "pattern": "single",
      "cooldown": "450f / 7.5s",
      "desc": "NIGHT ARROW (single projectile, physical element, auto-casts every 7"
    }
  },
  {
    "name": "Quicksilver Bow",
    "rarity": "Unique",
    "type": "Crossbow",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Fire Rate +10% (fixed)",
    "rollRanges": "Quickness: +1 (fixed); Quick: 18–23%; Swift: 18–23%; Piercing: +1 (fixed)",
    "effect": "effect key `quicksilvershot` · pattern single · cooldown 450f / 7.5s",
    "desc": "QUICKSILVER SHOT (single projectile, physical element, auto-casts every 7.5s). Traits: Quickness (quickness), Quick (quick), Swift (swift), Piercing (pierce).",
    "lore": "Faster than the eye. Warden Pell again. She was that good.",
    "id": "uniq_quicksilver_bow",
    "traits": [
      "quickness",
      "quick",
      "swift",
      "pierce"
    ],
    "specialSpell": {
      "name": "QUICKSILVER SHOT",
      "key": "quicksilvershot",
      "pattern": "single",
      "cooldown": "450f / 7.5s",
      "desc": "QUICKSILVER SHOT (single projectile, physical element, auto-casts every 7"
    }
  },
  {
    "name": "Sharpshooter",
    "rarity": "Unique",
    "type": "Crossbow",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Fire Rate +10% (fixed)",
    "rollRanges": "Precise: 20–25%; Quick: 18–23%; Swift: 18–23%; Piercing: +1 (fixed)",
    "effect": "effect key `sharpshot` · pattern piercing · cooldown 600f / 10s",
    "desc": "SHARPSHOT (piercing projectile, physical element, auto-casts every 10s). Traits: Precise (precise), Quick (quick), Swift (swift), Piercing (pierce).",
    "lore": "One shot. One hit. Warden Imogen's. She saw the Rot coming.",
    "id": "uniq_sharpshooter",
    "traits": [
      "precise",
      "quick",
      "swift",
      "pierce"
    ],
    "specialSpell": {
      "name": "SHARPSHOT",
      "key": "sharpshot",
      "pattern": "piercing",
      "cooldown": "600f / 10s",
      "desc": "SHARPSHOT (piercing projectile, physical element, auto-casts every 10s)"
    }
  },
  {
    "name": "Splinter Bow",
    "rarity": "Unique",
    "type": "Crossbow",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Fire Rate +10% (fixed)",
    "rollRanges": "Split Shot: +1 (fixed); Piercing: +1 (fixed); Heavy: 25–30%; Quick: 18–23%",
    "effect": "effect key `splinter` · pattern fan x3 · cooldown 600f / 10s",
    "desc": "SPLINTER (fan of 3, physical element, auto-casts every 10s). Traits: Split Shot (splitshot), Piercing (pierce), Heavy (heavy), Quick (quick).",
    "lore": "The arrow splinters mid-flight. Every splinter finds a mark.",
    "id": "uniq_splinter_bow",
    "traits": [
      "splitshot",
      "pierce",
      "heavy",
      "quick"
    ],
    "specialSpell": {
      "name": "SPLINTER",
      "key": "splinter",
      "pattern": "fan x3",
      "cooldown": "600f / 10s",
      "desc": "SPLINTER (fan of 3, physical element, auto-casts every 10s)"
    }
  },
  {
    "name": "Storm Bow",
    "rarity": "Unique",
    "type": "Crossbow",
    "slot": "hand",
    "element": "lightning",
    "baseStat": "Fire Rate +10% (fixed)",
    "rollRanges": "Voltaic: Presence (mechanic on); Quick: 18–23%; Swift: 18–23%; Piercing: +1 (fixed)",
    "effect": "effect key `stormarrow` · pattern single · cooldown 600f / 10s",
    "desc": "STORM ARROW (single projectile, lightning element, auto-casts every 10s). Traits: Voltaic (shock), Quick (quick), Swift (swift), Piercing (pierce).",
    "lore": "Its bolts are lightning. The storm provides the ammunition.",
    "id": "uniq_storm_bow",
    "traits": [
      "shock",
      "quick",
      "swift",
      "pierce"
    ],
    "specialSpell": {
      "name": "STORM ARROW",
      "key": "stormarrow",
      "pattern": "single",
      "cooldown": "600f / 10s",
      "desc": "STORM ARROW (single projectile, lightning element, auto-casts every 10s)"
    }
  },
  {
    "name": "Sunfire Crossbow",
    "rarity": "Unique",
    "type": "Crossbow",
    "slot": "hand",
    "element": "fire",
    "baseStat": "Fire Rate +10% (fixed)",
    "rollRanges": "Ember: 50–60 frames; Quick: 18–23%; Seeking: 30–35%; Heavy: 25–30%",
    "effect": "effect key `sunfirebolt` · pattern single · cooldown 600f / 10s",
    "desc": "SUNFIRE BOLT (single projectile, fire element, auto-casts every 10s). Traits: Ember (fireA), Quick (quick), Seeking (seek), Heavy (heavy).",
    "lore": "Bolts of pure dawn.",
    "id": "uniq_sunfire_crossbow",
    "traits": [
      "fireA",
      "quick",
      "seek",
      "heavy"
    ],
    "specialSpell": {
      "name": "SUNFIRE BOLT",
      "key": "sunfirebolt",
      "pattern": "single",
      "cooldown": "600f / 10s",
      "desc": "SUNFIRE BOLT (single projectile, fire element, auto-casts every 10s)"
    }
  },
  {
    "name": "Thorn Bow",
    "rarity": "Unique",
    "type": "Crossbow",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Fire Rate +10% (fixed)",
    "rollRanges": "Piercing: +1 (fixed); Ironclad: 18–23%; Heavy: 25–30%; Seeking: 30–35%",
    "effect": "effect key `thornvolley` · pattern fan x3 · cooldown 600f / 10s",
    "desc": "THORN VOLLEY (fan of 3, physical element, auto-casts every 10s). Traits: Piercing (pierce), Ironclad (iron), Heavy (heavy), Seeking (seek).",
    "lore": "It shoots thorns. The garden approves of ranged combat.",
    "id": "uniq_thorn_bow",
    "traits": [
      "pierce",
      "iron",
      "heavy",
      "seek"
    ],
    "specialSpell": {
      "name": "THORN VOLLEY",
      "key": "thornvolley",
      "pattern": "fan x3",
      "cooldown": "600f / 10s",
      "desc": "THORN VOLLEY (fan of 3, physical element, auto-casts every 10s)"
    }
  },
  {
    "name": "Tide Bow",
    "rarity": "Unique",
    "type": "Crossbow",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Fire Rate +10% (fixed)",
    "rollRanges": "Heavy: 25–30%; Fleet: 18–23%; Swift: 18–23%; Piercing: +1 (fixed)",
    "effect": "effect key `tidevolley` · pattern fan x3 · cooldown 600f / 10s",
    "desc": "TIDE VOLLEY (fan of 3, physical element, auto-casts every 10s). Traits: Heavy (heavy), Fleet (fleet), Swift (swift), Piercing (pierce).",
    "lore": "It shoots the tide. Leviathan's reef-guard.",
    "id": "uniq_tide_bow",
    "traits": [
      "heavy",
      "fleet",
      "swift",
      "pierce"
    ],
    "specialSpell": {
      "name": "TIDE VOLLEY",
      "key": "tidevolley",
      "pattern": "fan x3",
      "cooldown": "600f / 10s",
      "desc": "TIDE VOLLEY (fan of 3, physical element, auto-casts every 10s)"
    }
  },
  {
    "name": "True Aim",
    "rarity": "Unique",
    "type": "Crossbow",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Fire Rate +12% (fixed)",
    "rollRanges": "Quick: 18–23%; Swift: 18–23%; Precise: 20–25%; Piercing: +1 (fixed)",
    "effect": "effect key `trueshot`",
    "desc": "TRUE AIM (effect key: trueshot) (item effect). Passive: all your shots gain homing. Traits: Quick (quick), Swift (swift), Precise (precise), Piercing (pierce).",
    "lore": "Never misses. Never forgives. Imogen's.",
    "id": "uniq_true_aim",
    "traits": [
      "quick",
      "swift",
      "precise",
      "pierce"
    ],
    "specialSpell": {
      "name": "TRUE AIM",
      "key": "trueshot",
      "pattern": "forward",
      "cooldown": "passive",
      "desc": "TRUE AIM (effect key: trueshot) (item effect)"
    }
  },
  {
    "name": "Void Bow",
    "rarity": "Unique",
    "type": "Crossbow",
    "slot": "hand",
    "element": "void",
    "baseStat": "Fire Rate +10% (fixed)",
    "rollRanges": "Null: Presence (mechanic on); Quick: 18–23%; Swift: 18–23%; Piercing: +1 (fixed)",
    "effect": "effect key `voidarrow` · pattern single · cooldown 600f / 10s",
    "desc": "VOID ARROW (single projectile, void element, auto-casts every 10s). Traits: Null (voidt), Quick (quick), Swift (swift), Piercing (pierce).",
    "lore": "Its bolts unmake. The Jester's idea of archery.",
    "id": "uniq_void_bow",
    "traits": [
      "voidt",
      "quick",
      "swift",
      "pierce"
    ],
    "specialSpell": {
      "name": "VOID ARROW",
      "key": "voidarrow",
      "pattern": "single",
      "cooldown": "600f / 10s",
      "desc": "VOID ARROW (single projectile, void element, auto-casts every 10s)"
    }
  },
  {
    "name": "Anchor Chain",
    "rarity": "Unique",
    "type": "Dagger",
    "slot": "hand",
    "element": "ice",
    "baseStat": "Armor +10% (fixed)",
    "rollRanges": "Ironclad: 18–23%; Sturdy: +1 (fixed); Brittle: 50–60 frames; Fleet: 18–23%",
    "desc": "No signature spell in code. Its power is its base stat and traits. Traits: Ironclad (iron), Sturdy (sturdy), Brittle (frostA), Fleet (fleet).",
    "lore": "From the deepest wreck. It held the ship. It holds grudges.",
    "id": "uniq_anchor_chain",
    "traits": [
      "iron",
      "sturdy",
      "frostA",
      "fleet"
    ]
  },
  {
    "name": "Banish Dagger",
    "rarity": "Unique",
    "type": "Dagger",
    "slot": "hand",
    "element": "void",
    "baseStat": "Fire Rate +10% (fixed)",
    "rollRanges": "Null: Presence (mechanic on); Precise: 20–25%; Quick: 18–23%; Swift: 18–23%",
    "effect": "effect key `banish` · pattern single · cooldown 450f / 7.5s",
    "desc": "BANISH (single projectile, void element, auto-casts every 7.5s). Traits: Null (voidt), Precise (precise), Quick (quick), Swift (swift).",
    "lore": "It banishes what it touches. Vex's. She banished her doubts first.",
    "id": "uniq_banish_dagger",
    "traits": [
      "voidt",
      "precise",
      "quick",
      "swift"
    ],
    "specialSpell": {
      "name": "BANISH",
      "key": "banish",
      "pattern": "single",
      "cooldown": "450f / 7.5s",
      "desc": "BANISH (single projectile, void element, auto-casts every 7"
    }
  },
  {
    "name": "Bookmark of Silence",
    "rarity": "Unique",
    "type": "Dagger",
    "slot": "hand",
    "element": "ice",
    "baseStat": "Fire Rate +10% (fixed)",
    "rollRanges": "Glacial: 50–60 frames; Swift: 18–23%; Precise: 20–25%; Quick: 18–23%",
    "effect": "effect key `bookmarkdart` · pattern single · cooldown 450f / 7.5s",
    "desc": "BOOKMARK DART (single projectile, ice element, auto-casts every 7.5s). Traits: Glacial (frostB), Swift (swift), Precise (precise), Quick (quick).",
    "lore": "It marks the page where the wardens' names stop.",
    "id": "uniq_bookmark_of_silence",
    "traits": [
      "frostB",
      "swift",
      "precise",
      "quick"
    ],
    "specialSpell": {
      "name": "BOOKMARK DART",
      "key": "bookmarkdart",
      "pattern": "single",
      "cooldown": "450f / 7.5s",
      "desc": "BOOKMARK DART (single projectile, ice element, auto-casts every 7"
    }
  },
  {
    "name": "Brass Key",
    "rarity": "Unique",
    "type": "Dagger",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Pierce +1 (fixed)",
    "rollRanges": "Fleet: 18–23%; Swift: 18–23%; Piercing: +1 (fixed); Precise: 20–25%",
    "desc": "No signature spell in code. Its power is its base stat and traits. Traits: Fleet (fleet), Swift (swift), Piercing (pierce), Precise (precise).",
    "lore": "It opens yesterday. Getting back is the hard part.",
    "id": "uniq_brass_key",
    "traits": [
      "fleet",
      "swift",
      "pierce",
      "precise"
    ]
  },
  {
    "name": "Crystal Shard",
    "rarity": "Unique",
    "type": "Dagger",
    "slot": "hand",
    "element": "ice",
    "baseStat": "(fixed)",
    "rollRanges": "Brittle: 50–60 frames; Ironclad: 18–23%; Swift: 18–23%; Precise: 20–25%",
    "effect": "effect key `frozennova` · pattern ring · cooldown 600f / 10s",
    "desc": "FROZEN NOVA (ring of projectiles, ice element, auto-casts every 10s). Traits: Brittle (frostA), Ironclad (iron), Swift (swift), Precise (precise).",
    "lore": "A splinter of the Warden's gaze. Don't meet its eye.",
    "id": "uniq_crystal_shard",
    "traits": [
      "frostA",
      "iron",
      "swift",
      "precise"
    ],
    "specialSpell": {
      "name": "FROZEN NOVA",
      "key": "frozennova",
      "pattern": "ring",
      "cooldown": "600f / 10s",
      "desc": "FROZEN NOVA (ring of projectiles, ice element, auto-casts every 10s)"
    }
  },
  {
    "name": "Ember Shiv",
    "rarity": "Unique",
    "type": "Dagger",
    "slot": "hand",
    "element": "fire",
    "baseStat": "Fire Rate +10% (fixed)",
    "rollRanges": "Ember: 50–60 frames; Heavy: 25–30%; Swift: 18–23%; Quick: 18–23%",
    "effect": "effect key `embershiv` · pattern single · cooldown 450f / 7.5s",
    "desc": "EMBER SHIV (single projectile, fire element, auto-casts every 7.5s). Traits: Ember (fireA), Heavy (heavy), Swift (swift), Quick (quick).",
    "lore": "A shiv left in Lina's coals. Still warm. Still angry.",
    "id": "uniq_ember_shiv",
    "traits": [
      "fireA",
      "heavy",
      "swift",
      "quick"
    ],
    "specialSpell": {
      "name": "EMBER SHIV",
      "key": "embershiv",
      "pattern": "single",
      "cooldown": "450f / 7.5s",
      "desc": "EMBER SHIV (single projectile, fire element, auto-casts every 7"
    }
  },
  {
    "name": "Fan of Blades",
    "rarity": "Unique",
    "type": "Dagger",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Fire Rate +10% (fixed)",
    "rollRanges": "Split Shot: +1 (fixed); Piercing: +1 (fixed); Fleet: 18–23%; Swift: 18–23%",
    "effect": "effect key `bladefan` · pattern fan x5 · cooldown 600f / 10s",
    "desc": "FAN OF BLADES (fan of 5, physical element, auto-casts every 10s). Traits: Split Shot (splitshot), Piercing (pierce), Fleet (fleet), Swift (swift).",
    "lore": "Throw one. The air throws the rest. The Jester's idea of help.",
    "id": "uniq_fan_of_blades",
    "traits": [
      "splitshot",
      "pierce",
      "fleet",
      "swift"
    ],
    "specialSpell": {
      "name": "FAN OF BLADES",
      "key": "bladefan",
      "pattern": "fan x5",
      "cooldown": "600f / 10s",
      "desc": "FAN OF BLADES (fan of 5, physical element, auto-casts every 10s)"
    }
  },
  {
    "name": "Hydra Fang",
    "rarity": "Unique",
    "type": "Dagger",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Fire Rate +10% (fixed)",
    "rollRanges": "Twin Fangs: +1 (fixed); Toxic: Presence (mechanic on); Vampiric: 20–25%; Swift: 18–23%",
    "effect": "effect key `hydrasummon`",
    "desc": "HYDRA SUMMON (item effect). Periodic, every 900 frames (15s): summons 2 serpent minions. Traits: Twin Fangs (multishot), Toxic (venom), Vampiric (vamp), Swift (swift).",
    "lore": "Cut one head off. Two grow back. The Rot's whole philosophy.",
    "id": "uniq_hydra_fang",
    "traits": [
      "multishot",
      "venom",
      "vamp",
      "swift"
    ],
    "specialSpell": {
      "name": "HYDRA SUMMON",
      "key": "hydrasummon",
      "pattern": "forward",
      "cooldown": "passive",
      "desc": "HYDRA SUMMON (item effect)"
    }
  },
  {
    "name": "Lockbreaker",
    "rarity": "Unique",
    "type": "Dagger",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Fire Rate +10% (fixed)",
    "rollRanges": "Piercing: +1 (fixed); Heavy: 25–30%; Swift: 18–23%; Precise: 20–25%",
    "effect": "effect key `keystorm` · pattern rain x7 · cooldown 900f / 15s",
    "desc": "KEY STORM (rain of 7, physical element, auto-casts every 15s). Traits: Piercing (pierce), Heavy (heavy), Swift (swift), Precise (precise).",
    "lore": "Made to open the gate. The wardens broke every one.",
    "id": "uniq_lockbreaker",
    "traits": [
      "pierce",
      "heavy",
      "swift",
      "precise"
    ],
    "specialSpell": {
      "name": "KEY STORM",
      "key": "keystorm",
      "pattern": "rain x7",
      "cooldown": "900f / 15s",
      "desc": "KEY STORM (rain of 7, physical element, auto-casts every 15s)"
    }
  },
  {
    "name": "Mudflinger",
    "rarity": "Unique",
    "type": "Dagger",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Fire Rate +10% (fixed)",
    "rollRanges": "Heavy: 25–30%; Swift: 18–23%; Ironclad: 18–23%; Piercing: +1 (fixed)",
    "effect": "effect key `mudbomb`",
    "desc": "MUD BOMB (item effect). Periodic, every 600 frames (10s): drops a mud bomb that sits 120 frames (2s), then explodes in a small AoE. Traits: Heavy (heavy), Swift (swift), Ironclad (iron), Piercing (pierce).",
    "lore": "It flings. It sticks. The king's whole philosophy.",
    "id": "uniq_mudflinger",
    "traits": [
      "heavy",
      "swift",
      "iron",
      "pierce"
    ],
    "specialSpell": {
      "name": "MUD BOMB",
      "key": "mudbomb",
      "pattern": "forward",
      "cooldown": "passive",
      "desc": "MUD BOMB (item effect)"
    }
  },
  {
    "name": "Nullblade",
    "rarity": "Unique",
    "type": "Dagger",
    "slot": "hand",
    "element": "void",
    "baseStat": "Fire Rate +10% (fixed)",
    "rollRanges": "Null: Presence (mechanic on); Precise: 20–25%; Quick: 18–23%; Swift: 18–23%",
    "effect": "effect key `nullblade` · pattern boomerang · cooldown 600f / 10s",
    "desc": "NULLBLADE (boomerang projectile, void element, auto-casts every 10s). Traits: Null (voidt), Precise (precise), Quick (quick), Swift (swift).",
    "lore": "It cuts nothing. Nothing bleeds. Vex's other one.",
    "id": "uniq_nullblade",
    "traits": [
      "voidt",
      "precise",
      "quick",
      "swift"
    ],
    "specialSpell": {
      "name": "NULLBLADE",
      "key": "nullblade",
      "pattern": "boomerang",
      "cooldown": "600f / 10s",
      "desc": "NULLBLADE (boomerang projectile, void element, auto-casts every 10s)"
    }
  },
  {
    "name": "Star Shard",
    "rarity": "Unique",
    "type": "Dagger",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Homing +10% (fixed)",
    "rollRanges": "Twin Fangs: +1 (fixed); Swift: 18–23%; Precise: 20–25%; Quick: 18–23%",
    "effect": "effect key `starshard` · pattern fan x3 · cooldown 600f / 10s",
    "desc": "STAR SHARD (fan of 3, physical element, auto-casts every 10s). Traits: Twin Fangs (multishot), Swift (swift), Precise (precise), Quick (quick).",
    "lore": "A shard of a fallen star. It still finds its mark.",
    "id": "uniq_star_shard",
    "traits": [
      "multishot",
      "swift",
      "precise",
      "quick"
    ],
    "specialSpell": {
      "name": "STAR SHARD",
      "key": "starshard",
      "pattern": "fan x3",
      "cooldown": "600f / 10s",
      "desc": "STAR SHARD (fan of 3, physical element, auto-casts every 10s)"
    }
  },
  {
    "name": "Stinger",
    "rarity": "Unique",
    "type": "Dagger",
    "slot": "hand",
    "element": "physical",
    "baseStat": "(fixed)",
    "rollRanges": "Fleet: 18–23%; Swift: 18–23%; Precise: 20–25%; Piercing: +1 (fixed)",
    "effect": "effect key `stingersummon`",
    "desc": "SUMMON (Stinger minions) (item effect). Periodic, every 600 frames (10s): summons up to 2 Stinger minions per equipped Stinger. Traits: Fleet (fleet), Swift (swift), Precise (precise), Piercing (pierce).",
    "lore": "Queen Vespa's stinger. Do not lick.",
    "id": "uniq_stinger",
    "traits": [
      "fleet",
      "swift",
      "precise",
      "pierce"
    ],
    "specialSpell": {
      "name": "SUMMON",
      "key": "stingersummon",
      "pattern": "forward",
      "cooldown": "passive",
      "desc": "SUMMON (Stinger minions) (item effect)"
    }
  },
  {
    "name": "Stormstrike",
    "rarity": "Unique",
    "type": "Dagger",
    "slot": "hand",
    "element": "lightning",
    "baseStat": "Fire Rate +10% (fixed)",
    "rollRanges": "Voltaic: Presence (mechanic on); Swift: 18–23%; Quick: 18–23%; Fleet: 18–23%",
    "effect": "effect key `stormstrike` · pattern single · cooldown 450f / 7.5s",
    "desc": "STORMSTRIKE (single projectile, lightning element, auto-casts every 7.5s). Traits: Voltaic (shock), Swift (swift), Quick (quick), Fleet (fleet).",
    "lore": "It strikes like lightning. Maren's. She struck first.",
    "id": "uniq_stormstrike",
    "traits": [
      "shock",
      "swift",
      "quick",
      "fleet"
    ],
    "specialSpell": {
      "name": "STORMSTRIKE",
      "key": "stormstrike",
      "pattern": "single",
      "cooldown": "450f / 7.5s",
      "desc": "STORMSTRIKE (single projectile, lightning element, auto-casts every 7"
    }
  },
  {
    "name": "Twin Fang Dagger",
    "rarity": "Unique",
    "type": "Dagger",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Fire Rate +10% (fixed)",
    "rollRanges": "Twin Fangs: +1 (fixed); Seeking: 30–35%; Fleet: 18–23%; Swift: 18–23%",
    "effect": "effect key `twinfang` · pattern fan x2 · cooldown 600f / 10s",
    "desc": "TWIN FANG (fan of 2, physical element, auto-casts every 10s). Traits: Twin Fangs (multishot), Seeking (seek), Fleet (fleet), Swift (swift).",
    "lore": "One throw. Two fangs. Vespa's twins. They share everything.",
    "id": "uniq_twin_fang_dagger",
    "traits": [
      "multishot",
      "seek",
      "fleet",
      "swift"
    ],
    "specialSpell": {
      "name": "TWIN FANG",
      "key": "twinfang",
      "pattern": "fan x2",
      "cooldown": "600f / 10s",
      "desc": "TWIN FANG (fan of 2, physical element, auto-casts every 10s)"
    }
  },
  {
    "name": "Viper Fang",
    "rarity": "Unique",
    "type": "Dagger",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Fire Rate +10% (fixed)",
    "rollRanges": "Toxic: Presence (mechanic on); Vampiric: 20–25%; Piercing: +1 (fixed); Quick: 18–23%",
    "effect": "effect key `viperstrike` · pattern homing · cooldown 600f / 10s",
    "desc": "VIPER STRIKE (homing projectile, physical element, auto-casts every 10s). Traits: Toxic (venom), Vampiric (vamp), Piercing (pierce), Quick (quick).",
    "lore": "One bite. Vespa's smallest. The small ones are the worst.",
    "id": "uniq_viper_fang",
    "traits": [
      "venom",
      "vamp",
      "pierce",
      "quick"
    ],
    "specialSpell": {
      "name": "VIPER STRIKE",
      "key": "viperstrike",
      "pattern": "homing",
      "cooldown": "600f / 10s",
      "desc": "VIPER STRIKE (homing projectile, physical element, auto-casts every 10s)"
    }
  },
  {
    "name": "Winterbite",
    "rarity": "Unique",
    "type": "Dagger",
    "slot": "hand",
    "element": "ice",
    "baseStat": "Fire Rate +10% (fixed)",
    "rollRanges": "Brittle: 50–60 frames; Precise: 20–25%; Ironclad: 18–23%; Swift: 18–23%",
    "effect": "effect key `winterbite` · pattern single · cooldown 600f / 10s",
    "desc": "WINTERBITE (single projectile, ice element, auto-casts every 10s). Traits: Brittle (frostA), Precise (precise), Ironclad (iron), Swift (swift).",
    "lore": "One nick. The blood freezes. Frostbite's mercy.",
    "id": "uniq_winterbite",
    "traits": [
      "frostA",
      "precise",
      "iron",
      "swift"
    ],
    "specialSpell": {
      "name": "WINTERBITE",
      "key": "winterbite",
      "pattern": "single",
      "cooldown": "600f / 10s",
      "desc": "WINTERBITE (single projectile, ice element, auto-casts every 10s)"
    }
  },
  {
    "name": "Bone Javelin",
    "rarity": "Unique",
    "type": "Javelin",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Bullet Speed +10% (fixed)",
    "rollRanges": "Heavy: 25–30%; Ironclad: 18–23%; Sturdy: +1 (fixed); Piercing: +1 (fixed)",
    "effect": "effect key `bonejavelin` · pattern boomerang · cooldown 600f / 10s",
    "desc": "BONE JAVELIN (boomerang projectile, physical element, auto-casts every 10s). Traits: Heavy (heavy), Ironclad (iron), Sturdy (sturdy), Piercing (pierce).",
    "lore": "Carved from a giant's femur. Gargantua donated. Unwillingly.",
    "id": "uniq_bone_javelin",
    "traits": [
      "heavy",
      "iron",
      "sturdy",
      "pierce"
    ],
    "specialSpell": {
      "name": "BONE JAVELIN",
      "key": "bonejavelin",
      "pattern": "boomerang",
      "cooldown": "600f / 10s",
      "desc": "BONE JAVELIN (boomerang projectile, physical element, auto-casts every 10s)"
    }
  },
  {
    "name": "Crystal Javelin",
    "rarity": "Unique",
    "type": "Javelin",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Bullet Speed +10% (fixed)",
    "rollRanges": "Precise: 20–25%; Quick: 18–23%; Swift: 18–23%; Piercing: +1 (fixed)",
    "effect": "effect key `crystalvolleyjavelin` · pattern fan x3 · cooldown 600f / 10s",
    "desc": "CRYSTAL VOLLEY (fan of 3, physical element, auto-casts every 10s). Traits: Precise (precise), Quick (quick), Swift (swift), Piercing (pierce).",
    "lore": "It shines. The Warden's gaze, thrown.",
    "id": "uniq_crystal_javelin",
    "traits": [
      "precise",
      "quick",
      "swift",
      "pierce"
    ],
    "specialSpell": {
      "name": "CRYSTAL VOLLEY",
      "key": "crystalvolleyjavelin",
      "pattern": "fan x3",
      "cooldown": "600f / 10s",
      "desc": "CRYSTAL VOLLEY (fan of 3, physical element, auto-casts every 10s)"
    }
  },
  {
    "name": "Doom Javelin",
    "rarity": "Unique",
    "type": "Javelin",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Bullet Speed +10% (fixed)",
    "rollRanges": "Grief: +2 flat damage (fixed); Vampiric: 20–25%; Swift: 18–23%; Piercing: +1 (fixed)",
    "effect": "effect key `doomroll` · pattern roamer · cooldown 600f / 10s",
    "desc": "DOOM ROLL (roaming projectile, physical element, auto-casts every 10s). Traits: Grief (grief), Vampiric (vamp), Swift (swift), Piercing (pierce).",
    "lore": "It dooms. The chapel's last word.",
    "id": "uniq_doom_javelin",
    "traits": [
      "grief",
      "vamp",
      "swift",
      "pierce"
    ],
    "specialSpell": {
      "name": "DOOM ROLL",
      "key": "doomroll",
      "pattern": "roamer",
      "cooldown": "600f / 10s",
      "desc": "DOOM ROLL (roaming projectile, physical element, auto-casts every 10s)"
    }
  },
  {
    "name": "Ember Javelin",
    "rarity": "Unique",
    "type": "Javelin",
    "slot": "hand",
    "element": "fire",
    "baseStat": "Bullet Speed +10% (fixed)",
    "rollRanges": "Ember: 50–60 frames; Heavy: 25–30%; Swift: 18–23%; Piercing: +1 (fixed)",
    "effect": "effect key `emberjavelin` · pattern boomerang · cooldown 600f / 10s",
    "desc": "EMBER JAVELIN (boomerang projectile, fire element, auto-casts every 10s). Traits: Ember (fireA), Heavy (heavy), Swift (swift), Piercing (pierce).",
    "lore": "It burns in flight. Lina's skirmishers.",
    "id": "uniq_ember_javelin",
    "traits": [
      "fireA",
      "heavy",
      "swift",
      "pierce"
    ],
    "specialSpell": {
      "name": "EMBER JAVELIN",
      "key": "emberjavelin",
      "pattern": "boomerang",
      "cooldown": "600f / 10s",
      "desc": "EMBER JAVELIN (boomerang projectile, fire element, auto-casts every 10s)"
    }
  },
  {
    "name": "Frost Javelin",
    "rarity": "Unique",
    "type": "Javelin",
    "slot": "hand",
    "element": "ice",
    "baseStat": "Bullet Speed +10% (fixed)",
    "rollRanges": "Brittle: 50–60 frames; Ironclad: 18–23%; Swift: 18–23%; Piercing: +1 (fixed)",
    "effect": "effect key `frostjavelin` · pattern boomerang · cooldown 600f / 10s",
    "desc": "FROST JAVELIN (boomerang projectile, ice element, auto-casts every 10s). Traits: Brittle (frostA), Ironclad (iron), Swift (swift), Piercing (pierce).",
    "lore": "It freezes in flight. The east door's guard.",
    "id": "uniq_frost_javelin",
    "traits": [
      "frostA",
      "iron",
      "swift",
      "pierce"
    ],
    "specialSpell": {
      "name": "FROST JAVELIN",
      "key": "frostjavelin",
      "pattern": "boomerang",
      "cooldown": "600f / 10s",
      "desc": "FROST JAVELIN (boomerang projectile, ice element, auto-casts every 10s)"
    }
  },
  {
    "name": "Gilded Javelin",
    "rarity": "Unique",
    "type": "Javelin",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Bullet Speed +10% (fixed)",
    "rollRanges": "Treasure: 30–50 MF points; Ironclad: 18–23%; Swift: 18–23%; Magic Find: 35–55 MF points",
    "effect": "effect key `gildedjavelin` · pattern boomerang · cooldown 600f / 10s",
    "desc": "GILDED JAVELIN (boomerang projectile, physical element, auto-casts every 10s). Traits: Treasure (greedy), Ironclad (iron), Swift (swift), Magic Find (lucky).",
    "lore": "Gold, thrown. The queen's idea of diplomacy.",
    "id": "uniq_gilded_javelin",
    "traits": [
      "greedy",
      "iron",
      "swift",
      "lucky"
    ],
    "specialSpell": {
      "name": "GILDED JAVELIN",
      "key": "gildedjavelin",
      "pattern": "boomerang",
      "cooldown": "600f / 10s",
      "desc": "GILDED JAVELIN (boomerang projectile, physical element, auto-casts every 10s)"
    }
  },
  {
    "name": "Honey Javelin",
    "rarity": "Unique",
    "type": "Javelin",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Bullet Speed +10% (fixed)",
    "rollRanges": "Treasure: 30–50 MF points; Magic Find: 35–55 MF points; Swift: 18–23%; Seeking: 30–35%",
    "effect": "effect key `honeyjavelin` · pattern boomerang · cooldown 600f / 10s",
    "desc": "HONEY JAVELIN (boomerang projectile, physical element, auto-casts every 10s). Traits: Treasure (greedy), Magic Find (lucky), Swift (swift), Seeking (seek).",
    "lore": "Sticky, thrown. Honeybear's guard. You stay.",
    "id": "uniq_honey_javelin",
    "traits": [
      "greedy",
      "lucky",
      "swift",
      "seek"
    ],
    "specialSpell": {
      "name": "HONEY JAVELIN",
      "key": "honeyjavelin",
      "pattern": "boomerang",
      "cooldown": "600f / 10s",
      "desc": "HONEY JAVELIN (boomerang projectile, physical element, auto-casts every 10s)"
    }
  },
  {
    "name": "Moon Javelin",
    "rarity": "Unique",
    "type": "Javelin",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Bullet Speed +10% (fixed)",
    "rollRanges": "Precise: 20–25%; Fleet: 18–23%; Swift: 18–23%; Seeking: 30–35%",
    "effect": "effect key `moonjavelin` · pattern boomerang · cooldown 600f / 10s",
    "desc": "MOON JAVELIN (boomerang projectile, physical element, auto-casts every 10s). Traits: Precise (precise), Fleet (fleet), Swift (swift), Seeking (seek).",
    "lore": "It flies by moonlight. The pack's night hunt.",
    "id": "uniq_moon_javelin",
    "traits": [
      "precise",
      "fleet",
      "swift",
      "seek"
    ],
    "specialSpell": {
      "name": "MOON JAVELIN",
      "key": "moonjavelin",
      "pattern": "boomerang",
      "cooldown": "600f / 10s",
      "desc": "MOON JAVELIN (boomerang projectile, physical element, auto-casts every 10s)"
    }
  },
  {
    "name": "Night Javelin",
    "rarity": "Unique",
    "type": "Javelin",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Bullet Speed +10% (fixed)",
    "rollRanges": "Precise: 20–25%; Quick: 18–23%; Swift: 18–23%; Fleet: 18–23%",
    "effect": "effect key `nightspiral` · pattern spiral · cooldown 600f / 10s",
    "desc": "NIGHT SPIRAL (spiral of projectiles, physical element, auto-casts every 10s). Traits: Precise (precise), Quick (quick), Swift (swift), Fleet (fleet).",
    "lore": "It flies in the dark. The dark delivers.",
    "id": "uniq_night_javelin",
    "traits": [
      "precise",
      "quick",
      "swift",
      "fleet"
    ],
    "specialSpell": {
      "name": "NIGHT SPIRAL",
      "key": "nightspiral",
      "pattern": "spiral",
      "cooldown": "600f / 10s",
      "desc": "NIGHT SPIRAL (spiral of projectiles, physical element, auto-casts every 10s)"
    }
  },
  {
    "name": "Quicksilver Javelin",
    "rarity": "Unique",
    "type": "Javelin",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Bullet Speed +10% (fixed)",
    "rollRanges": "Quickness: +1 (fixed); Quick: 18–23%; Swift: 18–23%; Piercing: +1 (fixed)",
    "effect": "effect key `quicksilverjavelin` · pattern boomerang · cooldown 600f / 10s",
    "desc": "QUICKSILVER JAVELIN (boomerang projectile, physical element, auto-casts every 10s). Traits: Quickness (quickness), Quick (quick), Swift (swift), Piercing (pierce).",
    "lore": "Faster than thrown. Pell's. She threw first.",
    "id": "uniq_quicksilver_javelin",
    "traits": [
      "quickness",
      "quick",
      "swift",
      "pierce"
    ],
    "specialSpell": {
      "name": "QUICKSILVER JAVELIN",
      "key": "quicksilverjavelin",
      "pattern": "boomerang",
      "cooldown": "600f / 10s",
      "desc": "QUICKSILVER JAVELIN (boomerang projectile, physical element, auto-casts every 10s)"
    }
  },
  {
    "name": "Seeker Javelin",
    "rarity": "Unique",
    "type": "Javelin",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Bullet Speed +10% (fixed)",
    "rollRanges": "Seeking: 30–35%; Quick: 18–23%; Swift: 18–23%; Piercing: +1 (fixed)",
    "effect": "effect key `seekerjavelin` · pattern homingboomerang · cooldown 600f / 10s",
    "desc": "SEEKER JAVELIN (homing boomerang, physical element, auto-casts every 10s). Traits: Seeking (seek), Quick (quick), Swift (swift), Piercing (pierce).",
    "lore": "It finds. It found the ninth warden.",
    "id": "uniq_seeker_javelin",
    "traits": [
      "seek",
      "quick",
      "swift",
      "pierce"
    ],
    "specialSpell": {
      "name": "SEEKER JAVELIN",
      "key": "seekerjavelin",
      "pattern": "homingboomerang",
      "cooldown": "600f / 10s",
      "desc": "SEEKER JAVELIN (homing boomerang, physical element, auto-casts every 10s)"
    }
  },
  {
    "name": "Siege Cannon",
    "rarity": "Unique",
    "type": "Javelin",
    "slot": "hand",
    "element": "fire",
    "baseStat": "Bullet Speed +10% (fixed)",
    "rollRanges": "Ember: 50–60 frames; Heavy: 25–30%; Quick: 18–23%; Split Shot: +1 (fixed)",
    "effect": "effect key `mortarbarrage` · pattern rain x6 · cooldown 900f / 15s",
    "desc": "MORTAR BARRAGE (rain of 6, physical element, auto-casts every 15s). Traits: Ember (fireA), Heavy (heavy), Quick (quick), Split Shot (splitshot).",
    "lore": "DREADNOT's cannon. It only fires forward. Like DREADNOT.",
    "id": "uniq_siege_cannon",
    "traits": [
      "fireA",
      "heavy",
      "quick",
      "splitshot"
    ],
    "specialSpell": {
      "name": "MORTAR BARRAGE",
      "key": "mortarbarrage",
      "pattern": "rain x6",
      "cooldown": "900f / 15s",
      "desc": "MORTAR BARRAGE (rain of 6, physical element, auto-casts every 15s)"
    }
  },
  {
    "name": "Sky Javelin",
    "rarity": "Unique",
    "type": "Javelin",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Bullet Speed +12% (fixed)",
    "rollRanges": "Swift: 18–23%; Quick: 18–23%; Quickening: 15–20%; Piercing: +1 (fixed)",
    "effect": "effect key `velocity`",
    "desc": "VELOCITY (effect key: velocity) (item effect). Passive: Sky Javelin shots travel +30% faster. Traits: Swift (swift), Quick (quick), Quickening (cdr), Piercing (pierce).",
    "lore": "It never lands. It just keeps going.",
    "id": "uniq_sky_javelin",
    "traits": [
      "swift",
      "quick",
      "cdr",
      "pierce"
    ],
    "specialSpell": {
      "name": "VELOCITY",
      "key": "velocity",
      "pattern": "forward",
      "cooldown": "passive",
      "desc": "VELOCITY (effect key: velocity) (item effect)"
    }
  },
  {
    "name": "Storm Javelin",
    "rarity": "Unique",
    "type": "Javelin",
    "slot": "hand",
    "element": "lightning",
    "baseStat": "Bullet Speed +10% (fixed)",
    "rollRanges": "Voltaic: Presence (mechanic on); Quick: 18–23%; Swift: 18–23%; Piercing: +1 (fixed)",
    "effect": "effect key `stormjavelin` · pattern boomerang · cooldown 600f / 10s",
    "desc": "STORM JAVELIN (boomerang projectile, lightning element, auto-casts every 10s). Traits: Voltaic (shock), Quick (quick), Swift (swift), Piercing (pierce).",
    "lore": "It is lightning, thrown. Maren's signature.",
    "id": "uniq_storm_javelin",
    "traits": [
      "shock",
      "quick",
      "swift",
      "pierce"
    ],
    "specialSpell": {
      "name": "STORM JAVELIN",
      "key": "stormjavelin",
      "pattern": "boomerang",
      "cooldown": "600f / 10s",
      "desc": "STORM JAVELIN (boomerang projectile, lightning element, auto-casts every 10s)"
    }
  },
  {
    "name": "Sunfire Javelin",
    "rarity": "Unique",
    "type": "Javelin",
    "slot": "hand",
    "element": "fire",
    "baseStat": "Bullet Speed +10% (fixed)",
    "rollRanges": "Ignite: 50–60 frames; Swift: 18–23%; Quick: 18–23%; Haste: 25–30%",
    "effect": "effect key `sunfirejavelin` · pattern homing · cooldown 600f / 10s",
    "desc": "SUNFIRE JAVELIN (homing projectile, fire element, auto-casts every 10s). Traits: Ignite (fireB), Swift (swift), Quick (quick), Haste (haste).",
    "lore": "A falling star, thrown.",
    "id": "uniq_sunfire_javelin",
    "traits": [
      "fireB",
      "swift",
      "quick",
      "haste"
    ],
    "specialSpell": {
      "name": "SUNFIRE JAVELIN",
      "key": "sunfirejavelin",
      "pattern": "homing",
      "cooldown": "600f / 10s",
      "desc": "SUNFIRE JAVELIN (homing projectile, fire element, auto-casts every 10s)"
    }
  },
  {
    "name": "Thorn Javelin",
    "rarity": "Unique",
    "type": "Javelin",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Bullet Speed +10% (fixed)",
    "rollRanges": "Piercing: +1 (fixed); Ironclad: 18–23%; Heavy: 25–30%; Seeking: 30–35%",
    "effect": "effect key `thornjavelin` · pattern boomerang · cooldown 600f / 10s",
    "desc": "THORN JAVELIN (boomerang projectile, physical element, auto-casts every 10s). Traits: Piercing (pierce), Ironclad (iron), Heavy (heavy), Seeking (seek).",
    "lore": "A thorn, thrown. The garden has range now.",
    "id": "uniq_thorn_javelin",
    "traits": [
      "pierce",
      "iron",
      "heavy",
      "seek"
    ],
    "specialSpell": {
      "name": "THORN JAVELIN",
      "key": "thornjavelin",
      "pattern": "boomerang",
      "cooldown": "600f / 10s",
      "desc": "THORN JAVELIN (boomerang projectile, physical element, auto-casts every 10s)"
    }
  },
  {
    "name": "Tide Javelin",
    "rarity": "Unique",
    "type": "Javelin",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Bullet Speed +10% (fixed)",
    "rollRanges": "Heavy: 25–30%; Fleet: 18–23%; Swift: 18–23%; Piercing: +1 (fixed)",
    "effect": "effect key `tidechain` · pattern bounce x3 · cooldown 600f / 10s",
    "desc": "TIDE CHAIN (bouncing projectile (3 bounces), physical element, auto-casts every 10s). Traits: Heavy (heavy), Fleet (fleet), Swift (swift), Piercing (pierce).",
    "lore": "It rides the tide. Leviathan's reef-guard.",
    "id": "uniq_tide_javelin",
    "traits": [
      "heavy",
      "fleet",
      "swift",
      "pierce"
    ],
    "specialSpell": {
      "name": "TIDE CHAIN",
      "key": "tidechain",
      "pattern": "bounce x3",
      "cooldown": "600f / 10s",
      "desc": "TIDE CHAIN (bouncing projectile (3 bounces), physical element, auto-casts every 10s)"
    }
  },
  {
    "name": "Void Javelin",
    "rarity": "Unique",
    "type": "Javelin",
    "slot": "hand",
    "element": "void",
    "baseStat": "Bullet Speed +10% (fixed)",
    "rollRanges": "Null: Presence (mechanic on); Quick: 18–23%; Swift: 18–23%; Piercing: +1 (fixed)",
    "effect": "effect key `voidjavelin` · pattern homing · cooldown 600f / 10s",
    "desc": "VOID JAVELIN (homing projectile, void element, auto-casts every 10s). Traits: Null (voidt), Quick (quick), Swift (swift), Piercing (pierce).",
    "lore": "It unmakes in flight. The Jester's idea of fair.",
    "id": "uniq_void_javelin",
    "traits": [
      "voidt",
      "quick",
      "swift",
      "pierce"
    ],
    "specialSpell": {
      "name": "VOID JAVELIN",
      "key": "voidjavelin",
      "pattern": "homing",
      "cooldown": "600f / 10s",
      "desc": "VOID JAVELIN (homing projectile, void element, auto-casts every 10s)"
    }
  },
  {
    "name": "Anti-Magic Shield",
    "rarity": "Unique",
    "type": "Shield",
    "slot": "hand",
    "element": "void",
    "baseStat": "Armor +10% (fixed)",
    "rollRanges": "Null: Presence (mechanic on); Ironclad: 18–23%; Sturdy: +1 (fixed); Fleet: 18–23%",
    "effect": "effect key `unmade` · pattern single",
    "desc": "UNMADE (single projectile, void element, triggers when struck, 25% chance). When-Struck proc at 25% per equipped shield; range 400px. Traits: Null (voidt), Ironclad (iron), Sturdy (sturdy), Fleet (fleet).",
    "lore": "It doesn't block magic. It unmakes it. The wardens' last resort.",
    "id": "uniq_anti_magic_shield",
    "traits": [
      "voidt",
      "iron",
      "sturdy",
      "fleet"
    ],
    "specialSpell": {
      "name": "UNMADE",
      "key": "unmade",
      "pattern": "single",
      "cooldown": "passive",
      "desc": "UNMADE (single projectile, void element, triggers when struck, 25% chance)"
    }
  },
  {
    "name": "Ember Shield",
    "rarity": "Unique",
    "type": "Shield",
    "slot": "hand",
    "element": "fire",
    "baseStat": "Armor +10% (fixed)",
    "rollRanges": "Ironclad: 18–23%; Sturdy: +1 (fixed); Ignite: 50–60 frames; Heavy: 25–30%",
    "effect": "effect key `embercounter` · pattern single",
    "desc": "EMBER COUNTER (single projectile, fire element, triggers when struck, 25% chance). When-Struck proc at 25% per equipped shield; range 400px. Traits: Ironclad (iron), Sturdy (sturdy), Ignite (fireB), Heavy (heavy).",
    "lore": "It burns the hand that strikes it. Lina's guard.",
    "id": "uniq_ember_shield",
    "traits": [
      "iron",
      "sturdy",
      "fireB",
      "heavy"
    ],
    "specialSpell": {
      "name": "EMBER COUNTER",
      "key": "embercounter",
      "pattern": "single",
      "cooldown": "passive",
      "desc": "EMBER COUNTER (single projectile, fire element, triggers when struck, 25% chance)"
    }
  },
  {
    "name": "Frost Shield",
    "rarity": "Unique",
    "type": "Shield",
    "slot": "hand",
    "element": "ice",
    "baseStat": "Armor +10% (fixed)",
    "rollRanges": "Ironclad: 18–23%; Sturdy: +1 (fixed); Brittle: 50–60 frames; Precise: 20–25%",
    "effect": "effect key `frostbite` · pattern single",
    "desc": "FROSTBITE (single projectile, ice element, triggers when struck, 25% chance). When-Struck proc at 25% per equipped shield; range 400px. Traits: Ironclad (iron), Sturdy (sturdy), Brittle (frostA), Precise (precise).",
    "lore": "It freezes the blow before it lands. The east door's shield-wall.",
    "id": "uniq_frost_shield",
    "traits": [
      "iron",
      "sturdy",
      "frostA",
      "precise"
    ],
    "specialSpell": {
      "name": "FROSTBITE",
      "key": "frostbite",
      "pattern": "single",
      "cooldown": "passive",
      "desc": "FROSTBITE (single projectile, ice element, triggers when struck, 25% chance)"
    }
  },
  {
    "name": "Galvanic Shield",
    "rarity": "Unique",
    "type": "Shield",
    "slot": "hand",
    "element": "lightning",
    "baseStat": "Armor +10% (fixed)",
    "rollRanges": "Ironclad: 18–23%; Sturdy: +1 (fixed); Voltaic: Presence (mechanic on); Swift: 18–23%",
    "effect": "effect key `galvaniczap` · pattern zigzag",
    "desc": "GALVANIC ZAP (zigzag projectile, lightning element, triggers when struck, 25% chance). When-Struck proc at 25% per equipped shield; range 600px. Traits: Ironclad (iron), Sturdy (sturdy), Voltaic (shock), Swift (swift).",
    "lore": "It grounds the lightning. Then returns it. With interest.",
    "id": "uniq_galvanic_shield",
    "traits": [
      "iron",
      "sturdy",
      "shock",
      "swift"
    ],
    "specialSpell": {
      "name": "GALVANIC ZAP",
      "key": "galvaniczap",
      "pattern": "zigzag",
      "cooldown": "passive",
      "desc": "GALVANIC ZAP (zigzag projectile, lightning element, triggers when struck, 25% chance)"
    }
  },
  {
    "name": "Gilded Shield",
    "rarity": "Unique",
    "type": "Shield",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Armor +10% (fixed)",
    "rollRanges": "Ironclad: 18–23%; Sturdy: +1 (fixed); Treasure: 30–50 MF points; Magic Find: 35–55 MF points",
    "effect": "effect key `gildedspray` · pattern fan x5",
    "desc": "GILDED SPRAY (fan of 5, physical element, triggers when struck, 25% chance). When-Struck proc at 25% per equipped shield; range 250px. Traits: Ironclad (iron), Sturdy (sturdy), Treasure (greedy), Magic Find (lucky).",
    "lore": "Gold-plated. The queen's guard. It paid for itself. Barely.",
    "id": "uniq_gilded_shield",
    "traits": [
      "iron",
      "sturdy",
      "greedy",
      "lucky"
    ],
    "specialSpell": {
      "name": "GILDED SPRAY",
      "key": "gildedspray",
      "pattern": "fan x5",
      "cooldown": "passive",
      "desc": "GILDED SPRAY (fan of 5, physical element, triggers when struck, 25% chance)"
    }
  },
  {
    "name": "Iron Plating",
    "rarity": "Unique",
    "type": "Shield",
    "slot": "hand",
    "element": "fire",
    "baseStat": "Armor +12% (fixed)",
    "rollRanges": "Ironclad: 18–23%; Sturdy: +1 (fixed); Ember: 50–60 frames; Fleet: 18–23%",
    "desc": "No signature spell in code. Its power is its base stat and traits. Traits: Ironclad (iron), Sturdy (sturdy), Ember (fireA), Fleet (fleet).",
    "lore": "Plating from the war machine. Still warm. Still angry.",
    "id": "uniq_iron_plating",
    "traits": [
      "iron",
      "sturdy",
      "fireA",
      "fleet"
    ]
  },
  {
    "name": "Leviathan Scale",
    "rarity": "Unique",
    "type": "Shield",
    "slot": "hand",
    "element": "ice",
    "baseStat": "Armor +10% (fixed)",
    "rollRanges": "Ironclad: 18–23%; Sturdy: +1 (fixed); Brittle: 50–60 frames; Fleet: 18–23%",
    "effect": "effect key `scaleshot` · pattern piercing · cooldown 600f / 10s",
    "desc": "SCALE SHOT (piercing projectile, ice element, auto-casts every 10s). Traits: Ironclad (iron), Sturdy (sturdy), Brittle (frostA), Fleet (fleet).",
    "lore": "Harder than the deep is dark. The deep is very dark.",
    "id": "uniq_leviathan_scale",
    "traits": [
      "iron",
      "sturdy",
      "frostA",
      "fleet"
    ],
    "specialSpell": {
      "name": "SCALE SHOT",
      "key": "scaleshot",
      "pattern": "piercing",
      "cooldown": "600f / 10s",
      "desc": "SCALE SHOT (piercing projectile, ice element, auto-casts every 10s)"
    }
  },
  {
    "name": "Moon Shield",
    "rarity": "Unique",
    "type": "Shield",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Armor +10% (fixed)",
    "rollRanges": "Ironclad: 18–23%; Sturdy: +1 (fixed); Precise: 20–25%; Fleet: 18–23%",
    "effect": "effect key `moonbeam` · pattern piercing",
    "desc": "MOONBEAM (piercing projectile, physical element, triggers when struck, 25% chance). When-Struck proc at 25% per equipped shield; range 800px. Traits: Ironclad (iron), Sturdy (sturdy), Precise (precise), Fleet (fleet).",
    "lore": "It waxes and wanes. So does the damage. The pack's shield.",
    "id": "uniq_moon_shield",
    "traits": [
      "iron",
      "sturdy",
      "precise",
      "fleet"
    ],
    "specialSpell": {
      "name": "MOONBEAM",
      "key": "moonbeam",
      "pattern": "piercing",
      "cooldown": "passive",
      "desc": "MOONBEAM (piercing projectile, physical element, triggers when struck, 25% chance)"
    }
  },
  {
    "name": "Null Shield",
    "rarity": "Unique",
    "type": "Shield",
    "slot": "hand",
    "element": "void",
    "baseStat": "Armor +10% (fixed)",
    "rollRanges": "Null: Presence (mechanic on); Ironclad: 18–23%; Sturdy: +1 (fixed); Vampiric: 20–25%",
    "effect": "effect key `nulldrain` · pattern single",
    "desc": "NULL DRAIN (single projectile, void element, triggers when struck, 25% chance). When-Struck proc at 25% per equipped shield; range 400px. Traits: Null (voidt), Ironclad (iron), Sturdy (sturdy), Vampiric (vamp).",
    "lore": "It drinks what it blocks. Warden Vex's. She drank deep.",
    "id": "uniq_null_shield",
    "traits": [
      "voidt",
      "iron",
      "sturdy",
      "vamp"
    ],
    "specialSpell": {
      "name": "NULL DRAIN",
      "key": "nulldrain",
      "pattern": "single",
      "cooldown": "passive",
      "desc": "NULL DRAIN (single projectile, void element, triggers when struck, 25% chance)"
    }
  },
  {
    "name": "Overdue Ledger",
    "rarity": "Unique",
    "type": "Shield",
    "slot": "hand",
    "element": "ice",
    "baseStat": "Armor +10% (fixed)",
    "rollRanges": "Ironclad: 18–23%; Sturdy: +1 (fixed); Glacial: 50–60 frames; Precise: 20–25%",
    "effect": "effect key `bookavalanche` · pattern rain x6 · cooldown 900f / 15s",
    "desc": "BOOK AVALANCHE (rain of 6, ice element, auto-casts every 15s). Traits: Ironclad (iron), Sturdy (sturdy), Glacial (frostB), Precise (precise).",
    "lore": "Twenty-one names, paid in full. Nine still owe.",
    "id": "uniq_overdue_ledger",
    "traits": [
      "iron",
      "sturdy",
      "frostB",
      "precise"
    ],
    "specialSpell": {
      "name": "BOOK AVALANCHE",
      "key": "bookavalanche",
      "pattern": "rain x6",
      "cooldown": "900f / 15s",
      "desc": "BOOK AVALANCHE (rain of 6, ice element, auto-casts every 15s)"
    }
  },
  {
    "name": "Royal Peel Shield",
    "rarity": "Unique",
    "type": "Shield",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Armor +10% (fixed)",
    "rollRanges": "Sturdy: +1 (fixed); Treasure: 30–50 MF points; Magic Find: 35–55 MF points; Ironclad: 18–23%",
    "effect": "effect key `royalburst` · pattern aoeAttacker",
    "desc": "ROYAL BURST (AoE attacker, physical element, triggers when struck, 25% chance). When-Struck proc at 25% per equipped shield; range 100px. Traits: Sturdy (sturdy), Treasure (greedy), Magic Find (lucky), Ironclad (iron).",
    "lore": "The queen's guard. Slippery, but royal.",
    "id": "uniq_royal_peel_shield",
    "traits": [
      "sturdy",
      "greedy",
      "lucky",
      "iron"
    ],
    "specialSpell": {
      "name": "ROYAL BURST",
      "key": "royalburst",
      "pattern": "aoeAttacker",
      "cooldown": "passive",
      "desc": "ROYAL BURST (AoE attacker, physical element, triggers when struck, 25% chance)"
    }
  },
  {
    "name": "Thorn Shield",
    "rarity": "Unique",
    "type": "Shield",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Armor +10% (fixed)",
    "rollRanges": "Ironclad: 18–23%; Sturdy: +1 (fixed); Fleet: 18–23%; Quick: 18–23%",
    "effect": "effect key `thornburst` · pattern ring8 x8",
    "desc": "THORN BURST (ring of 8, physical element, triggers when struck, 25% chance). When-Struck proc at 25% per equipped shield; range 200px. Traits: Ironclad (iron), Sturdy (sturdy), Fleet (fleet), Quick (quick).",
    "lore": "It bites back. The garden's idea of defense.",
    "id": "uniq_thorn_shield",
    "traits": [
      "iron",
      "sturdy",
      "fleet",
      "quick"
    ],
    "specialSpell": {
      "name": "THORN BURST",
      "key": "thornburst",
      "pattern": "ring8 x8",
      "cooldown": "passive",
      "desc": "THORN BURST (ring of 8, physical element, triggers when struck, 25% chance)"
    }
  },
  {
    "name": "Wobble Shield",
    "rarity": "Unique",
    "type": "Shield",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Armor +10% (fixed)",
    "rollRanges": "Ironclad: 18–23%; Sturdy: +1 (fixed); Fleet: 18–23%; Magic Find: 35–55 MF points",
    "effect": "effect key `wobble` · pattern sinefan x5",
    "desc": "WOBBLE BURST (sine-wave fan of 5, physical element, triggers when struck, 25% chance). When-Struck proc at 25% per equipped shield; range 250px. Traits: Ironclad (iron), Sturdy (sturdy), Fleet (fleet), Magic Find (lucky).",
    "lore": "The Baron's shield. Wobbles, but never falls.",
    "id": "uniq_wobble_shield",
    "traits": [
      "iron",
      "sturdy",
      "fleet",
      "lucky"
    ],
    "specialSpell": {
      "name": "WOBBLE BURST",
      "key": "wobble",
      "pattern": "sinefan x5",
      "cooldown": "passive",
      "desc": "WOBBLE BURST (sine-wave fan of 5, physical element, triggers when struck, 25% chance)"
    }
  },
  {
    "name": "Crystal Spear",
    "rarity": "Unique",
    "type": "Spear",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Pierce +1 (fixed)",
    "rollRanges": "Precise: 20–25%; Piercing: +1 (fixed); Quick: 18–23%; Seeking: 30–35%",
    "effect": "effect key `crystallance` · pattern piercing · cooldown 600f / 10s",
    "desc": "CRYSTAL LANCE (piercing projectile, physical element, auto-casts every 10s). Traits: Precise (precise), Piercing (pierce), Quick (quick), Seeking (seek).",
    "lore": "It finds the crack in any armor. The Warden sees all cracks.",
    "id": "uniq_crystal_spear",
    "traits": [
      "precise",
      "pierce",
      "quick",
      "seek"
    ],
    "specialSpell": {
      "name": "CRYSTAL LANCE",
      "key": "crystallance",
      "pattern": "piercing",
      "cooldown": "600f / 10s",
      "desc": "CRYSTAL LANCE (piercing projectile, physical element, auto-casts every 10s)"
    }
  },
  {
    "name": "Doom Lance",
    "rarity": "Unique",
    "type": "Spear",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Pierce +1 (fixed)",
    "rollRanges": "Grief: +2 flat damage (fixed); Piercing: +1 (fixed); Vampiric: 20–25%; Heavy: 25–30%",
    "effect": "effect key `doomlance` · pattern piercing · cooldown 600f / 10s",
    "desc": "DOOM LANCE (piercing projectile, physical element, auto-casts every 10s). Traits: Grief (grief), Piercing (pierce), Vampiric (vamp), Heavy (heavy).",
    "lore": "It ends arguments. The Hollow's chapel bell-ringers carried them.",
    "id": "uniq_doom_lance",
    "traits": [
      "grief",
      "pierce",
      "vamp",
      "heavy"
    ],
    "specialSpell": {
      "name": "DOOM LANCE",
      "key": "doomlance",
      "pattern": "piercing",
      "cooldown": "600f / 10s",
      "desc": "DOOM LANCE (piercing projectile, physical element, auto-casts every 10s)"
    }
  },
  {
    "name": "Ember Lance",
    "rarity": "Unique",
    "type": "Spear",
    "slot": "hand",
    "element": "fire",
    "baseStat": "Pierce +1 (fixed)",
    "rollRanges": "Ember: 50–60 frames; Piercing: +1 (fixed); Quick: 18–23%; Heavy: 25–30%",
    "effect": "effect key `emberlance` · pattern piercing · cooldown 600f / 10s",
    "desc": "EMBER LANCE (piercing projectile, fire element, auto-casts every 10s). Traits: Ember (fireA), Piercing (pierce), Quick (quick), Heavy (heavy).",
    "lore": "A lance of embers from Lina's first fire. Still warm.",
    "id": "uniq_ember_lance",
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
      "desc": "EMBER LANCE (piercing projectile, fire element, auto-casts every 10s)"
    }
  },
  {
    "name": "Frost Lance",
    "rarity": "Unique",
    "type": "Spear",
    "slot": "hand",
    "element": "ice",
    "baseStat": "Pierce +1 (fixed)",
    "rollRanges": "Brittle: 50–60 frames; Piercing: +1 (fixed); Quick: 18–23%; Ironclad: 18–23%",
    "effect": "effect key `frostlance` · pattern piercing · cooldown 600f / 10s",
    "desc": "FROST LANCE (piercing projectile, ice element, auto-casts every 10s). Traits: Brittle (frostA), Piercing (pierce), Quick (quick), Ironclad (iron).",
    "lore": "It pierced the blizzard that buried the east door. Kept going.",
    "id": "uniq_frost_lance",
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
      "desc": "FROST LANCE (piercing projectile, ice element, auto-casts every 10s)"
    }
  },
  {
    "name": "Gilded Lance",
    "rarity": "Unique",
    "type": "Spear",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Pierce +1 (fixed)",
    "rollRanges": "Treasure: 30–50 MF points; Piercing: +1 (fixed); Ironclad: 18–23%; Magic Find: 35–55 MF points",
    "effect": "effect key `gildedlance` · pattern piercing · cooldown 600f / 10s",
    "desc": "GILDED LANCE (piercing projectile, physical element, auto-casts every 10s). Traits: Treasure (greedy), Piercing (pierce), Ironclad (iron), Magic Find (lucky).",
    "lore": "Gold-tipped. It finds gold. It found the queen's treasury. Once.",
    "id": "uniq_gilded_lance",
    "traits": [
      "greedy",
      "pierce",
      "iron",
      "lucky"
    ],
    "specialSpell": {
      "name": "GILDED LANCE",
      "key": "gildedlance",
      "pattern": "piercing",
      "cooldown": "600f / 10s",
      "desc": "GILDED LANCE (piercing projectile, physical element, auto-casts every 10s)"
    }
  },
  {
    "name": "Honey Lance",
    "rarity": "Unique",
    "type": "Spear",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Pierce +1 (fixed)",
    "rollRanges": "Treasure: 30–50 MF points; Piercing: +1 (fixed); Magic Find: 35–55 MF points; Ironclad: 18–23%",
    "effect": "effect key `honeylance` · pattern piercing · cooldown 600f / 10s",
    "desc": "HONEY LANCE (piercing projectile, physical element, auto-casts every 10s). Traits: Treasure (greedy), Piercing (pierce), Magic Find (lucky), Ironclad (iron).",
    "lore": "Sticky and sharp. Honeybear's honor guard. They never let go.",
    "id": "uniq_honey_lance",
    "traits": [
      "greedy",
      "pierce",
      "lucky",
      "iron"
    ],
    "specialSpell": {
      "name": "HONEY LANCE",
      "key": "honeylance",
      "pattern": "piercing",
      "cooldown": "600f / 10s",
      "desc": "HONEY LANCE (piercing projectile, physical element, auto-casts every 10s)"
    }
  },
  {
    "name": "Moon Lance",
    "rarity": "Unique",
    "type": "Spear",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Pierce +1 (fixed)",
    "rollRanges": "Precise: 20–25%; Piercing: +1 (fixed); Fleet: 18–23%; Swift: 18–23%",
    "effect": "effect key `moonlance` · pattern piercing · cooldown 600f / 10s",
    "desc": "MOON LANCE (piercing projectile, physical element, auto-casts every 10s). Traits: Precise (precise), Piercing (pierce), Fleet (fleet), Swift (swift).",
    "lore": "It strikes by moonlight. The moon approves.",
    "id": "uniq_moon_lance",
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
      "desc": "MOON LANCE (piercing projectile, physical element, auto-casts every 10s)"
    }
  },
  {
    "name": "Mountain Shard",
    "rarity": "Unique",
    "type": "Spear",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Pierce +1 (fixed)",
    "rollRanges": "Heavy: 25–30%; Quick: 18–23%; Piercing: +1 (fixed); Grief: +2 flat damage (fixed)",
    "desc": "No signature spell in code. Its power is its base stat and traits. Traits: Heavy (heavy), Quick (quick), Piercing (pierce), Grief (grief).",
    "lore": "A chip off the mountain he moved. It still leans that way.",
    "id": "uniq_mountain_shard",
    "traits": [
      "heavy",
      "quick",
      "pierce",
      "grief"
    ]
  },
  {
    "name": "Night Lance",
    "rarity": "Unique",
    "type": "Spear",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Pierce +1 (fixed)",
    "rollRanges": "Precise: 20–25%; Piercing: +1 (fixed); Fleet: 18–23%; Swift: 18–23%",
    "effect": "effect key `nightlance` · pattern piercing · cooldown 600f / 10s",
    "desc": "NIGHT LANCE (piercing projectile, physical element, auto-casts every 10s). Traits: Precise (precise), Piercing (pierce), Fleet (fleet), Swift (swift).",
    "lore": "It strikes from the night. The night provides.",
    "id": "uniq_night_lance",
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
      "desc": "NIGHT LANCE (piercing projectile, physical element, auto-casts every 10s)"
    }
  },
  {
    "name": "Piercer",
    "rarity": "Unique",
    "type": "Spear",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Pierce +1 (fixed)",
    "rollRanges": "Quick: 18–23%; Swift: 18–23%; Piercing: +1 (fixed); Precise: 20–25%",
    "effect": "effect key `pierce1`",
    "desc": "PIERCER (effect key: pierce1) (item effect). Passive: your shots gain +1 pierce. Traits: Quick (quick), Swift (swift), Piercing (pierce), Precise (precise).",
    "lore": "One thrust, three enemies. Warden Hart's. He was economical.",
    "id": "uniq_piercer",
    "traits": [
      "quick",
      "swift",
      "pierce",
      "precise"
    ],
    "specialSpell": {
      "name": "PIERCER",
      "key": "pierce1",
      "pattern": "forward",
      "cooldown": "passive",
      "desc": "PIERCER (effect key: pierce1) (item effect)"
    }
  },
  {
    "name": "Quicksilver Lance",
    "rarity": "Unique",
    "type": "Spear",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Pierce +1 (fixed)",
    "rollRanges": "Quickness: +1 (fixed); Piercing: +1 (fixed); Quick: 18–23%; Swift: 18–23%",
    "effect": "effect key `quicksilverfan` · pattern fan x3 · cooldown 600f / 10s",
    "desc": "QUICKSILVER FAN (fan of 3, physical element, auto-casts every 10s). Traits: Quickness (quickness), Piercing (pierce), Quick (quick), Swift (swift).",
    "lore": "Faster than sight. Warden Pell's favorite. She never missed.",
    "id": "uniq_quicksilver_lance",
    "traits": [
      "quickness",
      "pierce",
      "quick",
      "swift"
    ],
    "specialSpell": {
      "name": "QUICKSILVER FAN",
      "key": "quicksilverfan",
      "pattern": "fan x3",
      "cooldown": "600f / 10s",
      "desc": "QUICKSILVER FAN (fan of 3, physical element, auto-casts every 10s)"
    }
  },
  {
    "name": "Storm Lance",
    "rarity": "Unique",
    "type": "Spear",
    "slot": "hand",
    "element": "lightning",
    "baseStat": "Pierce +1 (fixed)",
    "rollRanges": "Voltaic: Presence (mechanic on); Piercing: +1 (fixed); Swift: 18–23%; Quick: 18–23%",
    "effect": "effect key `stormchain` · pattern bounce x3 · cooldown 600f / 10s",
    "desc": "STORM CHAIN (bouncing projectile (3 bounces), lightning element, auto-casts every 10s). Traits: Voltaic (shock), Piercing (pierce), Swift (swift), Quick (quick).",
    "lore": "Warden Maren threw it at the sky. The sky threw it back.",
    "id": "uniq_storm_lance",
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
      "desc": "STORM CHAIN (bouncing projectile (3 bounces), lightning element, auto-casts every 10s)"
    }
  },
  {
    "name": "Sunfire Spear",
    "rarity": "Unique",
    "type": "Spear",
    "slot": "hand",
    "element": "fire",
    "baseStat": "Pierce +1 (fixed)",
    "rollRanges": "Ignite: 50–60 frames; Heavy: 25–30%; Swift: 18–23%; Piercing: +1 (fixed)",
    "effect": "effect key `sunfirelance` · pattern piercing · cooldown 600f / 10s",
    "desc": "SUNFIRE LANCE (piercing projectile, fire element, auto-casts every 10s). Traits: Ignite (fireB), Heavy (heavy), Swift (swift), Piercing (pierce).",
    "lore": "Burns through ranks.",
    "id": "uniq_sunfire_spear",
    "traits": [
      "fireB",
      "heavy",
      "swift",
      "pierce"
    ],
    "specialSpell": {
      "name": "SUNFIRE LANCE",
      "key": "sunfirelance",
      "pattern": "piercing",
      "cooldown": "600f / 10s",
      "desc": "SUNFIRE LANCE (piercing projectile, fire element, auto-casts every 10s)"
    }
  },
  {
    "name": "Thorn Lance",
    "rarity": "Unique",
    "type": "Spear",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Pierce +1 (fixed)",
    "rollRanges": "Piercing: +1 (fixed); Ironclad: 18–23%; Heavy: 25–30%; Sturdy: +1 (fixed)",
    "effect": "effect key `thornlance` · pattern piercing · cooldown 600f / 10s",
    "desc": "THORN LANCE (piercing projectile, physical element, auto-casts every 10s). Traits: Piercing (pierce), Ironclad (iron), Heavy (heavy), Sturdy (sturdy).",
    "lore": "A thorn grown to lance-size. The garden is getting ideas.",
    "id": "uniq_thorn_lance",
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
      "desc": "THORN LANCE (piercing projectile, physical element, auto-casts every 10s)"
    }
  },
  {
    "name": "Tide Lance",
    "rarity": "Unique",
    "type": "Spear",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Pierce +1 (fixed)",
    "rollRanges": "Piercing: +1 (fixed); Fleet: 18–23%; Heavy: 25–30%; Seeking: 30–35%",
    "effect": "effect key `tidewave` · pattern roamer · cooldown 600f / 10s",
    "desc": "TIDE WAVE (roaming projectile, physical element, auto-casts every 10s). Traits: Piercing (pierce), Fleet (fleet), Heavy (heavy), Seeking (seek).",
    "lore": "It rides the tide. The tide rides Leviathan. Mind the chain.",
    "id": "uniq_tide_lance",
    "traits": [
      "pierce",
      "fleet",
      "heavy",
      "seek"
    ],
    "specialSpell": {
      "name": "TIDE WAVE",
      "key": "tidewave",
      "pattern": "roamer",
      "cooldown": "600f / 10s",
      "desc": "TIDE WAVE (roaming projectile, physical element, auto-casts every 10s)"
    }
  },
  {
    "name": "Void Lance",
    "rarity": "Unique",
    "type": "Spear",
    "slot": "hand",
    "element": "void",
    "baseStat": "Pierce +1 (fixed)",
    "rollRanges": "Null: Presence (mechanic on); Piercing: +1 (fixed); Quick: 18–23%; Vampiric: 20–25%",
    "effect": "effect key `voidlance` · pattern piercing · cooldown 600f / 10s",
    "desc": "VOID LANCE (piercing projectile, void element, auto-casts every 10s). Traits: Null (voidt), Piercing (pierce), Quick (quick), Vampiric (vamp).",
    "lore": "It pierces the void. The void doesn't mind. That's the scary part.",
    "id": "uniq_void_lance",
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
      "desc": "VOID LANCE (piercing projectile, void element, auto-casts every 10s)"
    }
  },
  {
    "name": "Voltaic Spear",
    "rarity": "Unique",
    "type": "Spear",
    "slot": "hand",
    "element": "lightning",
    "baseStat": "Pierce +1 (fixed)",
    "rollRanges": "Voltaic: Presence (mechanic on); Piercing: +1 (fixed); Quickness: +1 (fixed); Quick: 18–23%",
    "effect": "effect key `voltaiclance` · pattern piercing · cooldown 600f / 10s",
    "desc": "VOLTAIC LANCE (piercing projectile, lightning element, auto-casts every 10s). Traits: Voltaic (shock), Piercing (pierce), Quickness (quickness), Quick (quick).",
    "lore": "Thrown once. The lightning threw it back. They've been arguing since.",
    "id": "uniq_voltaic_spear",
    "traits": [
      "shock",
      "pierce",
      "quickness",
      "quick"
    ],
    "specialSpell": {
      "name": "VOLTAIC LANCE",
      "key": "voltaiclance",
      "pattern": "piercing",
      "cooldown": "600f / 10s",
      "desc": "VOLTAIC LANCE (piercing projectile, lightning element, auto-casts every 10s)"
    }
  },
  {
    "name": "Wyrm Lance",
    "rarity": "Unique",
    "type": "Spear",
    "slot": "hand",
    "element": "fire",
    "baseStat": "Pierce +1 (fixed)",
    "rollRanges": "Ignite: 50–60 frames; Piercing: +1 (fixed); Quick: 18–23%; Heavy: 25–30%",
    "effect": "effect key `wyrmlance` · pattern piercing · cooldown 600f / 10s",
    "desc": "WYRM LANCE (piercing projectile, fire element, auto-casts every 10s). Traits: Ignite (fireB), Piercing (pierce), Quick (quick), Heavy (heavy).",
    "lore": "Forged from a wyrm's tooth. The wyrm wants it back.",
    "id": "uniq_wyrm_lance",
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
      "desc": "WYRM LANCE (piercing projectile, fire element, auto-casts every 10s)"
    }
  },
  {
    "name": "Bone Staff",
    "rarity": "Unique",
    "type": "Staff",
    "slot": "hand",
    "element": "physical",
    "baseStat": "AoE Size +10% (fixed)",
    "rollRanges": "Heavy: 25–30%; Fleet: 18–23%; Sturdy: +1 (fixed); Ironclad: 18–23%",
    "effect": "effect key `bonesummon` · pattern summon x1 · cooldown 900f / 15s",
    "desc": "BONE SUMMON (summons 1 ally, physical element, auto-casts every 15s). Traits: Heavy (heavy), Fleet (fleet), Sturdy (sturdy), Ironclad (iron).",
    "lore": "Carved from bone. Whose? The staff isn't saying.",
    "id": "uniq_bone_staff",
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
      "desc": "BONE SUMMON (summons 1 ally, physical element, auto-casts every 15s)"
    }
  },
  {
    "name": "Crystal Staff",
    "rarity": "Unique",
    "type": "Staff",
    "slot": "hand",
    "element": "physical",
    "baseStat": "AoE Size +10% (fixed)",
    "rollRanges": "Precise: 20–25%; Heavy: 25–30%; Quick: 18–23%; Swift: 18–23%",
    "effect": "effect key `crystalvolley` · pattern fan x3 · cooldown 600f / 10s",
    "desc": "CRYSTAL VOLLEY (fan of 3, physical element, auto-casts every 10s). Traits: Precise (precise), Heavy (heavy), Quick (quick), Swift (swift).",
    "lore": "It focuses light. The Crystal Warden's spare lens.",
    "id": "uniq_crystal_staff",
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
      "desc": "CRYSTAL VOLLEY (fan of 3, physical element, auto-casts every 10s)"
    }
  },
  {
    "name": "Doom Staff",
    "rarity": "Unique",
    "type": "Staff",
    "slot": "hand",
    "element": "physical",
    "baseStat": "AoE Size +10% (fixed)",
    "rollRanges": "Grief: +2 flat damage (fixed); Heavy: 25–30%; Vampiric: 20–25%; Swift: 18–23%",
    "effect": "effect key `doomnova` · pattern ring · cooldown 900f / 15s",
    "desc": "DOOM NOVA (ring of projectiles, physical element, auto-casts every 15s). Traits: Grief (grief), Heavy (heavy), Vampiric (vamp), Swift (swift).",
    "lore": "It dooms. The chapel's last sermon, in staff form.",
    "id": "uniq_doom_staff",
    "traits": [
      "grief",
      "heavy",
      "vamp",
      "swift"
    ],
    "specialSpell": {
      "name": "DOOM NOVA",
      "key": "doomnova",
      "pattern": "ring",
      "cooldown": "900f / 15s",
      "desc": "DOOM NOVA (ring of projectiles, physical element, auto-casts every 15s)"
    }
  },
  {
    "name": "Ember Staff",
    "rarity": "Unique",
    "type": "Staff",
    "slot": "hand",
    "element": "fire",
    "baseStat": "AoE Size +10% (fixed)",
    "rollRanges": "Ember: 50–60 frames; Heavy: 25–30%; Quick: 18–23%; Swift: 18–23%",
    "effect": "effect key `embernova` · pattern ring · cooldown 600f / 10s",
    "desc": "EMBER NOVA (ring of projectiles, fire element, auto-casts every 10s). Traits: Ember (fireA), Heavy (heavy), Quick (quick), Swift (swift).",
    "lore": "It burns. Lina's first staff. She outgrew it. It didn't.",
    "id": "uniq_ember_staff",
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
      "desc": "EMBER NOVA (ring of projectiles, fire element, auto-casts every 10s)"
    }
  },
  {
    "name": "Gilded Sceptre",
    "rarity": "Unique",
    "type": "Staff",
    "slot": "hand",
    "element": "physical",
    "baseStat": "AoE Size +10% (fixed)",
    "rollRanges": "Treasure: 30–50 MF points; Magic Find: 35–55 MF points; Sturdy: +1 (fixed); Heavy: 25–30%",
    "effect": "effect key `goldenrain` · pattern rain x7 · cooldown 900f / 15s",
    "desc": "GOLDEN RAIN (rain of 7, physical element, auto-casts every 15s). Traits: Treasure (greedy), Magic Find (lucky), Sturdy (sturdy), Heavy (heavy).",
    "lore": "Gold all the way down. Like her excuses.",
    "id": "uniq_gilded_sceptre",
    "traits": [
      "greedy",
      "lucky",
      "sturdy",
      "heavy"
    ],
    "specialSpell": {
      "name": "GOLDEN RAIN",
      "key": "goldenrain",
      "pattern": "rain x7",
      "cooldown": "900f / 15s",
      "desc": "GOLDEN RAIN (rain of 7, physical element, auto-casts every 15s)"
    }
  },
  {
    "name": "Gilded Staff",
    "rarity": "Unique",
    "type": "Staff",
    "slot": "hand",
    "element": "physical",
    "baseStat": "AoE Size +10% (fixed)",
    "rollRanges": "Treasure: 30–50 MF points; Magic Find: 35–55 MF points; Heavy: 25–30%; Ironclad: 18–23%",
    "effect": "effect key `gildednova` · pattern ring · cooldown 600f / 10s",
    "desc": "GILDED NOVA (ring of projectiles, physical element, auto-casts every 10s). Traits: Treasure (greedy), Magic Find (lucky), Heavy (heavy), Ironclad (iron).",
    "lore": "Gold staff. The queen's tax collectors. They taxed the magic too.",
    "id": "uniq_gilded_staff",
    "traits": [
      "greedy",
      "lucky",
      "heavy",
      "iron"
    ],
    "specialSpell": {
      "name": "GILDED NOVA",
      "key": "gildednova",
      "pattern": "ring",
      "cooldown": "600f / 10s",
      "desc": "GILDED NOVA (ring of projectiles, physical element, auto-casts every 10s)"
    }
  },
  {
    "name": "Glacier Staff",
    "rarity": "Unique",
    "type": "Staff",
    "slot": "hand",
    "element": "ice",
    "baseStat": "AoE Size +10% (fixed)",
    "rollRanges": "Glacial: 50–60 frames; Ironclad: 18–23%; Sturdy: +1 (fixed); Fleet: 18–23%",
    "effect": "effect key `glaciernova` · pattern ring · cooldown 900f / 15s",
    "desc": "GLACIER NOVA (ring of projectiles, ice element, auto-casts every 15s). Traits: Glacial (frostB), Ironclad (iron), Sturdy (sturdy), Fleet (fleet).",
    "lore": "It freezes. The east door's last winter, bottled.",
    "id": "uniq_glacier_staff",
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
      "desc": "GLACIER NOVA (ring of projectiles, ice element, auto-casts every 15s)"
    }
  },
  {
    "name": "Honey Staff",
    "rarity": "Unique",
    "type": "Staff",
    "slot": "hand",
    "element": "physical",
    "baseStat": "AoE Size +10% (fixed)",
    "rollRanges": "Treasure: 30–50 MF points; Ironclad: 18–23%; Magic Find: 35–55 MF points; Heavy: 25–30%",
    "effect": "effect key `honeynova` · pattern ring · cooldown 600f / 10s",
    "desc": "HONEY NOVA (ring of projectiles, physical element, auto-casts every 10s). Traits: Treasure (greedy), Ironclad (iron), Magic Find (lucky), Heavy (heavy).",
    "lore": "Sweet staff. Honeybear's court. Everything sticks.",
    "id": "uniq_honey_staff",
    "traits": [
      "greedy",
      "iron",
      "lucky",
      "heavy"
    ],
    "specialSpell": {
      "name": "HONEY NOVA",
      "key": "honeynova",
      "pattern": "ring",
      "cooldown": "600f / 10s",
      "desc": "HONEY NOVA (ring of projectiles, physical element, auto-casts every 10s)"
    }
  },
  {
    "name": "Moon Staff",
    "rarity": "Unique",
    "type": "Staff",
    "slot": "hand",
    "element": "physical",
    "baseStat": "AoE Size +10% (fixed)",
    "rollRanges": "Precise: 20–25%; Heavy: 25–30%; Swift: 18–23%; Fleet: 18–23%",
    "effect": "effect key `moonnova` · pattern ring · cooldown 600f / 10s",
    "desc": "MOON NOVA (ring of projectiles, physical element, auto-casts every 10s). Traits: Precise (precise), Heavy (heavy), Swift (swift), Fleet (fleet).",
    "lore": "It channels moonlight. The pack-shamans' focus.",
    "id": "uniq_moon_staff",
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
      "desc": "MOON NOVA (ring of projectiles, physical element, auto-casts every 10s)"
    }
  },
  {
    "name": "Prism Staff",
    "rarity": "Unique",
    "type": "Staff",
    "slot": "hand",
    "element": "physical",
    "baseStat": "AoE Size +10% (fixed)",
    "rollRanges": "Precise: 20–25%; Seeking: 30–35%; Swift: 18–23%; Quick: 18–23%",
    "effect": "effect key `prismvolley` · pattern fan x5 · cooldown 600f / 10s",
    "desc": "PRISM VOLLEY (fan of 5, physical element, auto-casts every 10s). Traits: Precise (precise), Seeking (seek), Swift (swift), Quick (quick).",
    "lore": "Light bends. So do its bolts. So did the Warden's morals.",
    "id": "uniq_prism_staff",
    "traits": [
      "precise",
      "seek",
      "swift",
      "quick"
    ],
    "specialSpell": {
      "name": "PRISM VOLLEY",
      "key": "prismvolley",
      "pattern": "fan x5",
      "cooldown": "600f / 10s",
      "desc": "PRISM VOLLEY (fan of 5, physical element, auto-casts every 10s)"
    }
  },
  {
    "name": "Quicksilver Staff",
    "rarity": "Unique",
    "type": "Staff",
    "slot": "hand",
    "element": "physical",
    "baseStat": "AoE Size +10% (fixed)",
    "rollRanges": "Quickness: +1 (fixed); Heavy: 25–30%; Swift: 18–23%; Quick: 18–23%",
    "effect": "effect key `quicksilverspiral` · pattern spiral · cooldown 600f / 10s",
    "desc": "QUICKSILVER SPIRAL (spiral of projectiles, physical element, auto-casts every 10s). Traits: Quickness (quickness), Heavy (heavy), Swift (swift), Quick (quick).",
    "lore": "Faster than thought. Warden Pell's. Obviously.",
    "id": "uniq_quicksilver_staff",
    "traits": [
      "quickness",
      "heavy",
      "swift",
      "quick"
    ],
    "specialSpell": {
      "name": "QUICKSILVER SPIRAL",
      "key": "quicksilverspiral",
      "pattern": "spiral",
      "cooldown": "600f / 10s",
      "desc": "QUICKSILVER SPIRAL (spiral of projectiles, physical element, auto-casts every 10s)"
    }
  },
  {
    "name": "Seeking Staff",
    "rarity": "Unique",
    "type": "Staff",
    "slot": "hand",
    "element": "physical",
    "baseStat": "AoE Size +10% (fixed)",
    "rollRanges": "Seeking: 30–35%; Heavy: 25–30%; Swift: 18–23%; Quick: 18–23%",
    "effect": "effect key `seekingbolt` · pattern homing · cooldown 600f / 10s",
    "desc": "SEEKING BOLT (homing projectile, physical element, auto-casts every 10s). Traits: Seeking (seek), Heavy (heavy), Swift (swift), Quick (quick).",
    "lore": "It seeks. It found the ninth warden. She wishes it hadn't.",
    "id": "uniq_seeking_staff",
    "traits": [
      "seek",
      "heavy",
      "swift",
      "quick"
    ],
    "specialSpell": {
      "name": "SEEKING BOLT",
      "key": "seekingbolt",
      "pattern": "homing",
      "cooldown": "600f / 10s",
      "desc": "SEEKING BOLT (homing projectile, physical element, auto-casts every 10s)"
    }
  },
  {
    "name": "Sunfire Staff",
    "rarity": "Unique",
    "type": "Staff",
    "slot": "hand",
    "element": "fire",
    "baseStat": "AoE Size +10% (fixed)",
    "rollRanges": "Ember: 50–60 frames; Heavy: 25–30%; Seeking: 30–35%; Haste: 25–30%",
    "effect": "effect key `sunfirerain` · pattern rain x3 · cooldown 900f / 15s",
    "desc": "SUNFIRE RAIN (rain of 3, fire element, auto-casts every 15s). Traits: Ember (fireA), Heavy (heavy), Seeking (seek), Haste (haste).",
    "lore": "The sun's own scepter.",
    "id": "uniq_sunfire_staff",
    "traits": [
      "fireA",
      "heavy",
      "seek",
      "haste"
    ],
    "specialSpell": {
      "name": "SUNFIRE RAIN",
      "key": "sunfirerain",
      "pattern": "rain x3",
      "cooldown": "900f / 15s",
      "desc": "SUNFIRE RAIN (rain of 3, fire element, auto-casts every 15s)"
    }
  },
  {
    "name": "Tempest Staff",
    "rarity": "Unique",
    "type": "Staff",
    "slot": "hand",
    "element": "lightning",
    "baseStat": "AoE Size +12% (fixed)",
    "rollRanges": "Heavy: 25–30%; Voltaic: Presence (mechanic on); Haste: 25–30%; Quick: 18–23%",
    "effect": "effect key `tempest`",
    "desc": "TEMPEST (item effect). Periodic: tempest bolts strike nearby enemies (element of the firing weapon). Traits: Heavy (heavy), Voltaic (shock), Haste (haste), Quick (quick).",
    "lore": "The Conductor's rehearsal baton. The storm learned its part.",
    "id": "uniq_tempest_staff",
    "traits": [
      "heavy",
      "shock",
      "haste",
      "quick"
    ],
    "specialSpell": {
      "name": "TEMPEST",
      "key": "tempest",
      "pattern": "forward",
      "cooldown": "passive",
      "desc": "TEMPEST (item effect)"
    }
  },
  {
    "name": "Thorn Staff",
    "rarity": "Unique",
    "type": "Staff",
    "slot": "hand",
    "element": "physical",
    "baseStat": "AoE Size +10% (fixed)",
    "rollRanges": "Heavy: 25–30%; Ironclad: 18–23%; Sturdy: +1 (fixed); Fleet: 18–23%",
    "effect": "effect key `thornnova` · pattern ring · cooldown 600f / 10s",
    "desc": "THORN NOVA (ring of projectiles, physical element, auto-casts every 10s). Traits: Heavy (heavy), Ironclad (iron), Sturdy (sturdy), Fleet (fleet).",
    "lore": "It grows thorns. The gardeners' walking stick.",
    "id": "uniq_thorn_staff",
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
      "desc": "THORN NOVA (ring of projectiles, physical element, auto-casts every 10s)"
    }
  },
  {
    "name": "Thunder Staff",
    "rarity": "Unique",
    "type": "Staff",
    "slot": "hand",
    "element": "lightning",
    "baseStat": "AoE Size +10% (fixed)",
    "rollRanges": "Voltaic: Presence (mechanic on); Heavy: 25–30%; Swift: 18–23%; Quick: 18–23%",
    "effect": "effect key `thundernova` · pattern ring · cooldown 600f / 10s",
    "desc": "THUNDER NOVA (ring of projectiles, lightning element, auto-casts every 10s). Traits: Voltaic (shock), Heavy (heavy), Swift (swift), Quick (quick).",
    "lore": "It calls thunder. Warden Maren's. She liked the noise.",
    "id": "uniq_thunder_staff",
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
      "desc": "THUNDER NOVA (ring of projectiles, lightning element, auto-casts every 10s)"
    }
  },
  {
    "name": "Tide Staff",
    "rarity": "Unique",
    "type": "Staff",
    "slot": "hand",
    "element": "physical",
    "baseStat": "AoE Size +10% (fixed)",
    "rollRanges": "Heavy: 25–30%; Seeking: 30–35%; Swift: 18–23%; Fleet: 18–23%",
    "effect": "effect key `tidenova` · pattern ring · cooldown 600f / 10s",
    "desc": "TIDE NOVA (ring of projectiles, physical element, auto-casts every 10s). Traits: Heavy (heavy), Seeking (seek), Swift (swift), Fleet (fleet).",
    "lore": "It commands the tide. The tide pretends to listen.",
    "id": "uniq_tide_staff",
    "traits": [
      "heavy",
      "seek",
      "swift",
      "fleet"
    ],
    "specialSpell": {
      "name": "TIDE NOVA",
      "key": "tidenova",
      "pattern": "ring",
      "cooldown": "600f / 10s",
      "desc": "TIDE NOVA (ring of projectiles, physical element, auto-casts every 10s)"
    }
  },
  {
    "name": "Void Staff",
    "rarity": "Unique",
    "type": "Staff",
    "slot": "hand",
    "element": "void",
    "baseStat": "AoE Size +10% (fixed)",
    "rollRanges": "Null: Presence (mechanic on); Heavy: 25–30%; Seeking: 30–35%; Quick: 18–23%",
    "effect": "effect key `voidnova` · pattern ring · cooldown 600f / 10s",
    "desc": "VOID NOVA (ring of projectiles, void element, auto-casts every 10s). Traits: Null (voidt), Heavy (heavy), Seeking (seek), Quick (quick).",
    "lore": "It opens the void. The Jester's doorstop.",
    "id": "uniq_void_staff",
    "traits": [
      "voidt",
      "heavy",
      "seek",
      "quick"
    ],
    "specialSpell": {
      "name": "VOID NOVA",
      "key": "voidnova",
      "pattern": "ring",
      "cooldown": "600f / 10s",
      "desc": "VOID NOVA (ring of projectiles, void element, auto-casts every 10s)"
    }
  },
  {
    "name": "Assassin's Blade",
    "rarity": "Unique",
    "type": "Sword",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Bullet Speed +10% (fixed)",
    "rollRanges": "Precise: 20–25%; Grief: +2 flat damage (fixed); Piercing: +1 (fixed); Ironclad: 18–23%",
    "effect": "effect key `assassinstrike` · pattern single · cooldown 450f / 7.5s",
    "desc": "ASSASSIN'S STRIKE (single projectile, physical element, auto-casts every 7.5s). Traits: Precise (precise), Grief (grief), Piercing (pierce), Ironclad (iron).",
    "lore": "One cut. No second. The ninth warden's last argument.",
    "id": "uniq_assassin_s_blade",
    "traits": [
      "precise",
      "grief",
      "pierce",
      "iron"
    ],
    "specialSpell": {
      "name": "ASSASSIN'S STRIKE",
      "key": "assassinstrike",
      "pattern": "single",
      "cooldown": "450f / 7.5s",
      "desc": "ASSASSIN'S STRIKE (single projectile, physical element, auto-casts every 7"
    }
  },
  {
    "name": "Bear Claw",
    "rarity": "Unique",
    "type": "Sword",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Bullet Speed +10% (fixed)",
    "rollRanges": "Heavy: 25–30%; Ironclad: 18–23%; Vampiric: 20–25%; Grief: +2 flat damage (fixed)",
    "effect": "effect key `bearclaw` · pattern fan x3 · cooldown 600f / 10s",
    "desc": "BEAR CLAW (fan of 3, physical element, auto-casts every 10s). Traits: Heavy (heavy), Ironclad (iron), Vampiric (vamp), Grief (grief).",
    "lore": "Honeybear's claw. It still drips. The bees follow it.",
    "id": "uniq_bear_claw",
    "traits": [
      "heavy",
      "iron",
      "vamp",
      "grief"
    ],
    "specialSpell": {
      "name": "BEAR CLAW",
      "key": "bearclaw",
      "pattern": "fan x3",
      "cooldown": "600f / 10s",
      "desc": "BEAR CLAW (fan of 3, physical element, auto-casts every 10s)"
    }
  },
  {
    "name": "Bramble Blade",
    "rarity": "Unique",
    "type": "Sword",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Bullet Speed +10% (fixed)",
    "rollRanges": "Ironclad: 18–23%; Swift: 18–23%; Vampiric: 20–25%; Piercing: +1 (fixed)",
    "effect": "effect key `brambleslash` · pattern fan x3 · cooldown 600f / 10s",
    "desc": "BRAMBLE SLASH (fan of 3, physical element, auto-casts every 10s). Traits: Ironclad (iron), Swift (swift), Vampiric (vamp), Piercing (pierce).",
    "lore": "The thorns grow toward warm things. This one grew toward you.",
    "id": "uniq_bramble_blade",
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
      "desc": "BRAMBLE SLASH (fan of 3, physical element, auto-casts every 10s)"
    }
  },
  {
    "name": "Brine Cutlass",
    "rarity": "Unique",
    "type": "Sword",
    "slot": "hand",
    "element": "ice",
    "baseStat": "Bullet Speed +10% (fixed)",
    "rollRanges": "Glacial: 50–60 frames; Quick: 18–23%; Swift: 18–23%; Ironclad: 18–23%",
    "effect": "effect key `seashanty` · cooldown 600f / 10s",
    "desc": "SEA SHANTY (auto-casts every 10s). Cone shock cast from the item (telegraphed cone). One of the three original signature spells — implemented in its own cast function, so no pattern field in the spell table. Traits: Glacial (frostB), Quick (quick), Swift (swift), Ironclad (iron).",
    "lore": "Brinebeard's cutlass. It sang the SEA SHANTY once. The sea sang back.",
    "id": "uniq_brine_cutlass",
    "traits": [
      "frostB",
      "quick",
      "swift",
      "iron"
    ],
    "specialSpell": {
      "name": "SEA SHANTY",
      "key": "seashanty",
      "pattern": "forward",
      "cooldown": "600f / 10s",
      "desc": "SEA SHANTY (auto-casts every 10s)"
    }
  },
  {
    "name": "Bullwhip",
    "rarity": "Unique",
    "type": "Sword",
    "slot": "hand",
    "element": "physical",
    "baseStat": "AoE Size +10% (fixed)",
    "rollRanges": "Heavy: 25–30%; Ironclad: 18–23%; Piercing: +1 (fixed); Magic Find: 35–55 MF points",
    "effect": "effect key `indie`",
    "desc": "WHIP LASH (item effect). Periodic Whip Lash cast (Indie Jones signature effect, §29.146). Traits: Heavy (heavy), Ironclad (iron), Piercing (pierce), Magic Find (lucky).",
    "lore": "It dragged the fight to her. The fight regrets it.",
    "id": "uniq_bullwhip",
    "traits": [
      "heavy",
      "iron",
      "pierce",
      "lucky"
    ],
    "specialSpell": {
      "name": "WHIP LASH",
      "key": "indie",
      "pattern": "forward",
      "cooldown": "passive",
      "desc": "WHIP LASH (item effect)"
    }
  },
  {
    "name": "Candy Cane",
    "rarity": "Unique",
    "type": "Sword",
    "slot": "hand",
    "element": "fire",
    "baseStat": "Bullet Speed +10% (fixed)",
    "rollRanges": "Ember: 50–60 frames; Swift: 18–23%; Heavy: 25–30%; Split Shot: +1 (fixed)",
    "effect": "effect key `sugarstorm` · pattern fan x5 · cooldown 900f / 15s",
    "desc": "SUGAR STORM (fan of 5, fire element, auto-casts every 15s). Traits: Ember (fireA), Swift (swift), Heavy (heavy), Split Shot (splitshot).",
    "lore": "Sweet, sharp, slightly sticky. Like her advice.",
    "id": "uniq_candy_cane",
    "traits": [
      "fireA",
      "swift",
      "heavy",
      "splitshot"
    ],
    "specialSpell": {
      "name": "SUGAR STORM",
      "key": "sugarstorm",
      "pattern": "fan x5",
      "cooldown": "900f / 15s",
      "desc": "SUGAR STORM (fan of 5, fire element, auto-casts every 15s)"
    }
  },
  {
    "name": "Duelist's Rapier",
    "rarity": "Unique",
    "type": "Sword",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Bullet Speed +10% (fixed)",
    "rollRanges": "Precise: 20–25%; Swift: 18–23%; Ironclad: 18–23%; Fleet: 18–23%",
    "effect": "effect key `riposte` · pattern boomerang · cooldown 600f / 10s",
    "desc": "RIPOSTE (boomerang projectile, physical element, auto-casts every 10s). Traits: Precise (precise), Swift (swift), Ironclad (iron), Fleet (fleet).",
    "lore": "The duel ends at the first touch. Ronin's student. Briefly.",
    "id": "uniq_duelist_s_rapier",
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
      "desc": "RIPOSTE (boomerang projectile, physical element, auto-casts every 10s)"
    }
  },
  {
    "name": "Fallen Blade",
    "rarity": "Unique",
    "type": "Sword",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Bullet Speed +10% (fixed)",
    "rollRanges": "Vampiric: 20–25%; Swift: 18–23%; Split Shot: +1 (fixed); Piercing: +1 (fixed)",
    "effect": "effect key `fallenbleed`",
    "desc": "BLEED (item effect). On hit: first hit on each enemy makes it bleed (damage over time, 1 dmg / 30 frames). Traits: Vampiric (vamp), Swift (swift), Split Shot (splitshot), Piercing (pierce).",
    "lore": "The blade Ronin dropped. It still remembers duels.",
    "id": "uniq_fallen_blade",
    "traits": [
      "vamp",
      "swift",
      "splitshot",
      "pierce"
    ],
    "specialSpell": {
      "name": "BLEED",
      "key": "fallenbleed",
      "pattern": "forward",
      "cooldown": "passive",
      "desc": "BLEED (item effect)"
    }
  },
  {
    "name": "Hollow Blade",
    "rarity": "Unique",
    "type": "Sword",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Fire Rate +10% (fixed)",
    "rollRanges": "Piercing: +1 (fixed); Heavy: 25–30%; Swift: 18–23%; Precise: 20–25%",
    "effect": "effect key `hollowgate` · pattern single · cooldown 900f / 15s",
    "desc": "HOLLOW GATE (single projectile, void element, auto-casts every 15s). Traits: Piercing (pierce), Heavy (heavy), Swift (swift), Precise (precise).",
    "lore": "It cuts toward the Hollow. Everything down here does, eventually.",
    "id": "uniq_hollow_blade",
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
      "desc": "HOLLOW GATE (single projectile, void element, auto-casts every 15s)"
    }
  },
  {
    "name": "Null Edge",
    "rarity": "Unique",
    "type": "Sword",
    "slot": "hand",
    "element": "void",
    "baseStat": "Bullet Speed +10% (fixed)",
    "rollRanges": "Null: Presence (mechanic on); Quick: 18–23%; Vampiric: 20–25%; Piercing: +1 (fixed)",
    "effect": "effect key `nulledge` · pattern piercing · cooldown 600f / 10s",
    "desc": "NULL EDGE (piercing projectile, void element, auto-casts every 10s). Traits: Null (voidt), Quick (quick), Vampiric (vamp), Piercing (pierce).",
    "lore": "The edge of nothing. The cut stays cut. So does the silence.",
    "id": "uniq_null_edge",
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
      "desc": "NULL EDGE (piercing projectile, void element, auto-casts every 10s)"
    }
  },
  {
    "name": "Pyrebrand",
    "rarity": "Unique",
    "type": "Sword",
    "slot": "hand",
    "element": "fire",
    "baseStat": "Bullet Speed +10% (fixed)",
    "rollRanges": "Ignite: 50–60 frames; Heavy: 25–30%; Quick: 18–23%; Grief: +2 flat damage (fixed)",
    "effect": "effect key `pyreslash` · pattern fan x3 · cooldown 600f / 10s",
    "desc": "PYRE SLASH (fan of 3, fire element, auto-casts every 10s). Traits: Ignite (fireB), Heavy (heavy), Quick (quick), Grief (grief).",
    "lore": "Branded by the pyre. It burns on both ends. Like Lina's temper.",
    "id": "uniq_pyrebrand",
    "traits": [
      "fireB",
      "heavy",
      "quick",
      "grief"
    ],
    "specialSpell": {
      "name": "PYRE SLASH",
      "key": "pyreslash",
      "pattern": "fan x3",
      "cooldown": "600f / 10s",
      "desc": "PYRE SLASH (fan of 3, fire element, auto-casts every 10s)"
    }
  },
  {
    "name": "Quicksilver Blade",
    "rarity": "Unique",
    "type": "Sword",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Bullet Speed +10% (fixed)",
    "rollRanges": "Quickening: 15–20%; Quickness: +1 (fixed); Quick: 18–23%; Ironclad: 18–23%",
    "effect": "effect key `quicksilverslash` · pattern single · cooldown 450f / 7.5s",
    "desc": "QUICKSILVER SLASH (single projectile, physical element, auto-casts every 7.5s). Traits: Quickening (cdr), Quickness (quickness), Quick (quick), Ironclad (iron).",
    "lore": "Liquid metal. Pell's. It was already where she aimed.",
    "id": "uniq_quicksilver_blade",
    "traits": [
      "cdr",
      "quickness",
      "quick",
      "iron"
    ],
    "specialSpell": {
      "name": "QUICKSILVER SLASH",
      "key": "quicksilverslash",
      "pattern": "single",
      "cooldown": "450f / 7.5s",
      "desc": "QUICKSILVER SLASH (single projectile, physical element, auto-casts every 7"
    }
  },
  {
    "name": "Seppuku Blade",
    "rarity": "Unique",
    "type": "Sword",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Bullet Speed +10% (fixed)",
    "rollRanges": "Ironclad: 18–23%; Swift: 18–23%; Vampiric: 20–25%; Piercing: +1 (fixed)",
    "effect": "effect key `seppukublade` · pattern piercing · cooldown 600f / 10s",
    "desc": "SEPPUKU BLADE (piercing projectile, physical element, auto-casts every 10s). Traits: Ironclad (iron), Swift (swift), Vampiric (vamp), Piercing (pierce).",
    "lore": "The second blade. He never used it. That's the tragedy.",
    "id": "uniq_seppuku_blade",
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
      "desc": "SEPPUKU BLADE (piercing projectile, physical element, auto-casts every 10s)"
    }
  },
  {
    "name": "Squeak Hammer",
    "rarity": "Unique",
    "type": "Sword",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Fire Rate +10% (fixed)",
    "rollRanges": "Swift: 18–23%; Magic Find: 35–55 MF points; Quick: 18–23%; Heavy: 25–30%",
    "effect": "effect key `squeak`",
    "desc": "SQUEAK KNOCKBACK (item effect). On hit: knocks back ALL nearby enemies (200px radius, 30px push). Traits: Swift (swift), Magic Find (lucky), Quick (quick), Heavy (heavy).",
    "lore": "The Jester's hammer. Squeaks on impact. Devastating.",
    "id": "uniq_squeak_hammer",
    "traits": [
      "swift",
      "lucky",
      "quick",
      "heavy"
    ],
    "specialSpell": {
      "name": "SQUEAK KNOCKBACK",
      "key": "squeak",
      "pattern": "forward",
      "cooldown": "passive",
      "desc": "SQUEAK KNOCKBACK (item effect)"
    }
  },
  {
    "name": "Stormbrand",
    "rarity": "Unique",
    "type": "Sword",
    "slot": "hand",
    "element": "lightning",
    "baseStat": "Bullet Speed +10% (fixed)",
    "rollRanges": "Voltaic: Presence (mechanic on); Swift: 18–23%; Quick: 18–23%; Fleet: 18–23%",
    "effect": "effect key `stormslash` · pattern fan x3 · cooldown 600f / 10s",
    "desc": "STORM SLASH (fan of 3, lightning element, auto-casts every 10s). Traits: Voltaic (shock), Swift (swift), Quick (quick), Fleet (fleet).",
    "lore": "Struck by lightning twice. The third time it struck back. Maren's.",
    "id": "uniq_stormbrand",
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
      "desc": "STORM SLASH (fan of 3, lightning element, auto-casts every 10s)"
    }
  },
  {
    "name": "Stormreaver",
    "rarity": "Unique",
    "type": "Sword",
    "slot": "hand",
    "element": "lightning",
    "baseStat": "Bullet Speed +10% (fixed)",
    "rollRanges": "Voltaic: Presence (mechanic on); Swift: 18–23%; Quick: 18–23%; Fleet: 18–23%",
    "effect": "effect key `stormreaver` · pattern spiral · cooldown 600f / 10s",
    "desc": "STORM REAVER (spiral of projectiles, lightning element, auto-casts every 10s). Traits: Voltaic (shock), Swift (swift), Quick (quick), Fleet (fleet).",
    "lore": "It reaves the storm. The storm reaves back. Maren's last.",
    "id": "uniq_stormreaver",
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
      "desc": "STORM REAVER (spiral of projectiles, lightning element, auto-casts every 10s)"
    }
  },
  {
    "name": "Winter's Edge",
    "rarity": "Unique",
    "type": "Sword",
    "slot": "hand",
    "element": "ice",
    "baseStat": "Bullet Speed +10% (fixed)",
    "rollRanges": "Brittle: 50–60 frames; Ironclad: 18–23%; Quick: 18–23%; Grief: +2 flat damage (fixed)",
    "effect": "effect key `winteredge` · pattern fan x3 · cooldown 600f / 10s",
    "desc": "WINTER'S EDGE (fan of 3, ice element, auto-casts every 10s). Traits: Brittle (frostA), Ironclad (iron), Quick (quick), Grief (grief).",
    "lore": "The edge of winter. Frostbite's. It cuts and stays cut.",
    "id": "uniq_winter_s_edge",
    "traits": [
      "frostA",
      "iron",
      "quick",
      "grief"
    ],
    "specialSpell": {
      "name": "WINTER'S EDGE",
      "key": "winteredge",
      "pattern": "fan x3",
      "cooldown": "600f / 10s",
      "desc": "WINTER'S EDGE (fan of 3, ice element, auto-casts every 10s)"
    }
  },
  {
    "name": "Baton of Endings",
    "rarity": "Unique",
    "type": "Wand",
    "slot": "hand",
    "element": "physical",
    "baseStat": "AoE Size +10% (fixed)",
    "rollRanges": "Heavy: 25–30%; Swift: 18–23%; Quick: 18–23%; Quickening: 15–20%",
    "effect": "effect key `chord`",
    "desc": "MUSICAL CHORD (item effect). Periodic cast: a 4-note chord of bolts in a row, every 600 frames (10s). Traits: Heavy (heavy), Swift (swift), Quick (quick), Quickening (cdr).",
    "lore": "The Conductor's baton. Every end has a score.",
    "id": "uniq_baton_of_endings",
    "traits": [
      "heavy",
      "swift",
      "quick",
      "cdr"
    ],
    "specialSpell": {
      "name": "MUSICAL CHORD",
      "key": "chord",
      "pattern": "forward",
      "cooldown": "passive",
      "desc": "MUSICAL CHORD (item effect)"
    }
  },
  {
    "name": "Bloom Wand",
    "rarity": "Unique",
    "type": "Wand",
    "slot": "hand",
    "element": "physical",
    "baseStat": "AoE Size +10% (fixed)",
    "rollRanges": "Heavy: 25–30%; Ironclad: 18–23%; Magic Find: 35–55 MF points; Sturdy: +1 (fixed)",
    "effect": "effect key `bloomsummon` · pattern summon x1 · cooldown 900f / 15s",
    "desc": "BLOOM (summons 1 ally, physical element, auto-casts every 15s). Traits: Heavy (heavy), Ironclad (iron), Magic Find (lucky), Sturdy (sturdy).",
    "lore": "The Thorn Regent's gardeners carried these. Things grew. Things.",
    "id": "uniq_bloom_wand",
    "traits": [
      "heavy",
      "iron",
      "lucky",
      "sturdy"
    ],
    "specialSpell": {
      "name": "BLOOM",
      "key": "bloomsummon",
      "pattern": "summon x1",
      "cooldown": "900f / 15s",
      "desc": "BLOOM (summons 1 ally, physical element, auto-casts every 15s)"
    }
  },
  {
    "name": "Chronomancer's Wand",
    "rarity": "Unique",
    "type": "Wand",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Fire Rate +10% (fixed)",
    "rollRanges": "Quickening: 15–20%; Haste: 25–30%; Quick: 18–23%; Swift: 18–23%",
    "effect": "effect key `chronobolt` · pattern single · cooldown 450f / 7.5s",
    "desc": "CHRONO BOLT (single projectile, physical element, auto-casts every 7.5s). Traits: Quickening (cdr), Haste (haste), Quick (quick), Swift (swift).",
    "lore": "It casts tomorrow's spell today. The Oracle's spare.",
    "id": "uniq_chronomancer_s_wand",
    "traits": [
      "cdr",
      "haste",
      "quick",
      "swift"
    ],
    "specialSpell": {
      "name": "CHRONO BOLT",
      "key": "chronobolt",
      "pattern": "single",
      "cooldown": "450f / 7.5s",
      "desc": "CHRONO BOLT (single projectile, physical element, auto-casts every 7"
    }
  },
  {
    "name": "Ember Wand",
    "rarity": "Unique",
    "type": "Wand",
    "slot": "hand",
    "element": "fire",
    "baseStat": "AoE Size +10% (fixed)",
    "rollRanges": "Ember: 50–60 frames; Heavy: 25–30%; Swift: 18–23%; Quick: 18–23%",
    "effect": "effect key `emberbolt` · pattern single · cooldown 600f / 10s",
    "desc": "EMBER BOLT (single projectile, fire element, auto-casts every 10s). Traits: Ember (fireA), Heavy (heavy), Swift (swift), Quick (quick).",
    "lore": "Warden Hart's wand. He warmed his hands on it for thirty years.",
    "id": "uniq_ember_wand",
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
      "desc": "EMBER BOLT (single projectile, fire element, auto-casts every 10s)"
    }
  },
  {
    "name": "Galvanic Storm Wand",
    "rarity": "Unique",
    "type": "Wand",
    "slot": "hand",
    "element": "lightning",
    "baseStat": "Homing +10% (fixed)",
    "rollRanges": "Voltaic: Presence (mechanic on); Seeking: 30–35%; Swift: 18–23%; Haste: 25–30%",
    "effect": "effect key `galvanicstorm` · pattern zigzag · cooldown 600f / 10s",
    "desc": "GALVANIC STORM (zigzag projectile, lightning element, auto-casts every 10s). Traits: Voltaic (shock), Seeking (seek), Swift (swift), Haste (haste).",
    "lore": "The current that never rests. Neither did Maren.",
    "id": "uniq_galvanic_storm_wand",
    "traits": [
      "shock",
      "seek",
      "swift",
      "haste"
    ],
    "specialSpell": {
      "name": "GALVANIC STORM",
      "key": "galvanicstorm",
      "pattern": "zigzag",
      "cooldown": "600f / 10s",
      "desc": "GALVANIC STORM (zigzag projectile, lightning element, auto-casts every 10s)"
    }
  },
  {
    "name": "Gilded Wand",
    "rarity": "Unique",
    "type": "Wand",
    "slot": "hand",
    "element": "physical",
    "baseStat": "AoE Size +10% (fixed)",
    "rollRanges": "Treasure: 30–50 MF points; Magic Find: 35–55 MF points; Swift: 18–23%; Ironclad: 18–23%",
    "effect": "effect key `gildedbolt` · pattern single · cooldown 600f / 10s",
    "desc": "GILDED BOLT (single projectile, physical element, auto-casts every 10s). Traits: Treasure (greedy), Magic Find (lucky), Swift (swift), Ironclad (iron).",
    "lore": "Gold in, gold out. The Banana Queen's tax collectors carried them.",
    "id": "uniq_gilded_wand",
    "traits": [
      "greedy",
      "lucky",
      "swift",
      "iron"
    ],
    "specialSpell": {
      "name": "GILDED BOLT",
      "key": "gildedbolt",
      "pattern": "single",
      "cooldown": "600f / 10s",
      "desc": "GILDED BOLT (single projectile, physical element, auto-casts every 10s)"
    }
  },
  {
    "name": "Glacial Shard",
    "rarity": "Unique",
    "type": "Wand",
    "slot": "hand",
    "element": "ice",
    "baseStat": "Homing +10% (fixed)",
    "rollRanges": "Glacial: 50–60 frames; Quick: 18–23%; Ironclad: 18–23%; Fleet: 18–23%",
    "effect": "effect key `chillshot`",
    "desc": "CHILL SHOT (effect key: chillshot) (item effect). On hit: shots slow the enemy (slow 120 frames). Traits: Glacial (frostB), Quick (quick), Ironclad (iron), Fleet (fleet).",
    "lore": "A splinter of Frostbite's heart. It melts a little every spring.",
    "id": "uniq_glacial_shard",
    "traits": [
      "frostB",
      "quick",
      "iron",
      "fleet"
    ],
    "specialSpell": {
      "name": "CHILL SHOT",
      "key": "chillshot",
      "pattern": "forward",
      "cooldown": "passive",
      "desc": "CHILL SHOT (effect key: chillshot) (item effect)"
    }
  },
  {
    "name": "Glacier Wand",
    "rarity": "Unique",
    "type": "Wand",
    "slot": "hand",
    "element": "ice",
    "baseStat": "AoE Size +10% (fixed)",
    "rollRanges": "Glacial: 50–60 frames; Ironclad: 18–23%; Sturdy: +1 (fixed); Fleet: 18–23%",
    "effect": "effect key `glacierbolt` · pattern single · cooldown 600f / 10s",
    "desc": "GLACIER BOLT (single projectile, ice element, auto-casts every 10s). Traits: Glacial (frostB), Ironclad (iron), Sturdy (sturdy), Fleet (fleet).",
    "lore": "It froze the east door shut. The wardens thanked it. Then cursed it.",
    "id": "uniq_glacier_wand",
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
      "desc": "GLACIER BOLT (single projectile, ice element, auto-casts every 10s)"
    }
  },
  {
    "name": "Honey Dipper",
    "rarity": "Unique",
    "type": "Wand",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Magic Find +15% (fixed)",
    "rollRanges": "Treasure: 30–50 MF points; Magic Find: 35–55 MF points; Ironclad: 18–23%; Heavy: 25–30%",
    "effect": "effect key `honeymines`",
    "desc": "TECHIES MINES (honey mines) (item effect). Periodic: lays honey mines that explode and slow enemies. Traits: Treasure (greedy), Magic Find (lucky), Ironclad (iron), Heavy (heavy).",
    "lore": "Honeybear's dipper. Everything sticks to it, even luck.",
    "id": "uniq_honey_dipper",
    "traits": [
      "greedy",
      "lucky",
      "iron",
      "heavy"
    ],
    "specialSpell": {
      "name": "TECHIES MINES",
      "key": "honeymines",
      "pattern": "forward",
      "cooldown": "passive",
      "desc": "TECHIES MINES (honey mines) (item effect)"
    }
  },
  {
    "name": "Honey Wand",
    "rarity": "Unique",
    "type": "Wand",
    "slot": "hand",
    "element": "physical",
    "baseStat": "AoE Size +10% (fixed)",
    "rollRanges": "Treasure: 30–50 MF points; Ironclad: 18–23%; Magic Find: 35–55 MF points; Seeking: 30–35%",
    "effect": "effect key `honeyswarm` · pattern summon x2 · cooldown 900f / 15s",
    "desc": "HONEY SWARM (summons 2 allies, physical element, auto-casts every 15s). Traits: Treasure (greedy), Ironclad (iron), Magic Find (lucky), Seeking (seek).",
    "lore": "Honeybear's court wizards. Their spells stuck. Literally.",
    "id": "uniq_honey_wand",
    "traits": [
      "greedy",
      "iron",
      "lucky",
      "seek"
    ],
    "specialSpell": {
      "name": "HONEY SWARM",
      "key": "honeyswarm",
      "pattern": "summon x2",
      "cooldown": "900f / 15s",
      "desc": "HONEY SWARM (summons 2 allies, physical element, auto-casts every 15s)"
    }
  },
  {
    "name": "Ink Wand",
    "rarity": "Unique",
    "type": "Wand",
    "slot": "hand",
    "element": "ice",
    "baseStat": "AoE Size +10% (fixed)",
    "rollRanges": "Brittle: 50–60 frames; Seeking: 30–35%; Swift: 18–23%; Ironclad: 18–23%",
    "effect": "effect key `inkshot` · pattern single · cooldown 600f / 10s",
    "desc": "INK SHOT (single projectile, ice element, auto-casts every 10s). Traits: Brittle (frostA), Seeking (seek), Swift (swift), Ironclad (iron).",
    "lore": "The Librarian's pen. It writes in ice. The ice never melts.",
    "id": "uniq_ink_wand",
    "traits": [
      "frostA",
      "seek",
      "swift",
      "iron"
    ],
    "specialSpell": {
      "name": "INK SHOT",
      "key": "inkshot",
      "pattern": "single",
      "cooldown": "600f / 10s",
      "desc": "INK SHOT (single projectile, ice element, auto-casts every 10s)"
    }
  },
  {
    "name": "Lunar Wand",
    "rarity": "Unique",
    "type": "Wand",
    "slot": "hand",
    "element": "physical",
    "baseStat": "AoE Size +10% (fixed)",
    "rollRanges": "Precise: 20–25%; Swift: 18–23%; Fleet: 18–23%; Seeking: 30–35%",
    "effect": "effect key `lunarbolt` · pattern single · cooldown 600f / 10s",
    "desc": "LUNAR BOLT (single projectile, physical element, auto-casts every 10s). Traits: Precise (precise), Swift (swift), Fleet (fleet), Seeking (seek).",
    "lore": "Moonhowl's pack-shamans howled through it. It still echoes.",
    "id": "uniq_lunar_wand",
    "traits": [
      "precise",
      "swift",
      "fleet",
      "seek"
    ],
    "specialSpell": {
      "name": "LUNAR BOLT",
      "key": "lunarbolt",
      "pattern": "single",
      "cooldown": "600f / 10s",
      "desc": "LUNAR BOLT (single projectile, physical element, auto-casts every 10s)"
    }
  },
  {
    "name": "Null Wand",
    "rarity": "Unique",
    "type": "Wand",
    "slot": "hand",
    "element": "void",
    "baseStat": "AoE Size +10% (fixed)",
    "rollRanges": "Null: Presence (mechanic on); Seeking: 30–35%; Swift: 18–23%; Quick: 18–23%",
    "effect": "effect key `nullspiral` · pattern spiral · cooldown 600f / 10s",
    "desc": "NULL SPIRAL (spiral of projectiles, void element, auto-casts every 10s). Traits: Null (voidt), Seeking (seek), Swift (swift), Quick (quick).",
    "lore": "It unmakes what it points at. Warden Vex pointed it at her doubts.",
    "id": "uniq_null_wand",
    "traits": [
      "voidt",
      "seek",
      "swift",
      "quick"
    ],
    "specialSpell": {
      "name": "NULL SPIRAL",
      "key": "nullspiral",
      "pattern": "spiral",
      "cooldown": "600f / 10s",
      "desc": "NULL SPIRAL (spiral of projectiles, void element, auto-casts every 10s)"
    }
  },
  {
    "name": "Prism Core",
    "rarity": "Unique",
    "type": "Wand",
    "slot": "hand",
    "element": "physical",
    "baseStat": "AoE Size +10% (fixed)",
    "rollRanges": "Precise: 20–25%; Twin Fangs: +1 (fixed); Haste: 25–30%; Ironclad: 18–23%",
    "effect": "effect key `iceprison` · pattern prison x8 · cooldown 600f / 10s",
    "desc": "ICE PRISON (prison of 8, ice element, auto-casts every 10s). Traits: Precise (precise), Twin Fangs (multishot), Haste (haste), Ironclad (iron).",
    "lore": "Light goes in. The Warden decides what comes out.",
    "id": "uniq_prism_core",
    "traits": [
      "precise",
      "multishot",
      "haste",
      "iron"
    ],
    "specialSpell": {
      "name": "ICE PRISON",
      "key": "iceprison",
      "pattern": "prison x8",
      "cooldown": "600f / 10s",
      "desc": "ICE PRISON (prison of 8, ice element, auto-casts every 10s)"
    }
  },
  {
    "name": "Starlight Wand",
    "rarity": "Unique",
    "type": "Wand",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Homing +15% (fixed)",
    "rollRanges": "Twin Fangs: +1 (fixed); Swift: 18–23%; Haste: 25–30%; Magic Find: 35–55 MF points",
    "effect": "effect key `frozenorb`",
    "desc": "FROZEN ORB (item effect). Periodic, every 900 frames (15s): an orb spirals toward the target, shooting star bolts as it travels. Traits: Twin Fangs (multishot), Swift (swift), Haste (haste), Magic Find (lucky).",
    "lore": "Starweaver dropped a stitch of the night sky. This is the needle.",
    "id": "uniq_starlight_wand",
    "traits": [
      "multishot",
      "swift",
      "haste",
      "lucky"
    ],
    "specialSpell": {
      "name": "FROZEN ORB",
      "key": "frozenorb",
      "pattern": "forward",
      "cooldown": "passive",
      "desc": "FROZEN ORB (item effect)"
    }
  },
  {
    "name": "Sugar Wand",
    "rarity": "Unique",
    "type": "Wand",
    "slot": "hand",
    "element": "fire",
    "baseStat": "AoE Size +10% (fixed)",
    "rollRanges": "Ignite: 50–60 frames; Split Shot: +1 (fixed); Haste: 25–30%; Treasure: 30–50 MF points",
    "desc": "No signature spell in code. Its power is its base stat and traits. Traits: Ignite (fireB), Split Shot (splitshot), Haste (haste), Treasure (greedy).",
    "lore": "It grants wishes. The wishes have cavities.",
    "id": "uniq_sugar_wand",
    "traits": [
      "fireB",
      "splitshot",
      "haste",
      "greedy"
    ]
  },
  {
    "name": "Thunder Wand",
    "rarity": "Unique",
    "type": "Wand",
    "slot": "hand",
    "element": "lightning",
    "baseStat": "AoE Size +10% (fixed)",
    "rollRanges": "Voltaic: Presence (mechanic on); Seeking: 30–35%; Swift: 18–23%; Haste: 25–30%",
    "effect": "effect key `thunderchain` · pattern bounce x3 · cooldown 600f / 10s",
    "desc": "THUNDER CHAIN (bouncing projectile (3 bounces), lightning element, auto-casts every 10s). Traits: Voltaic (shock), Seeking (seek), Swift (swift), Haste (haste).",
    "lore": "It called the thunder. The thunder came. It always comes.",
    "id": "uniq_thunder_wand",
    "traits": [
      "shock",
      "seek",
      "swift",
      "haste"
    ],
    "specialSpell": {
      "name": "THUNDER CHAIN",
      "key": "thunderchain",
      "pattern": "bounce x3",
      "cooldown": "600f / 10s",
      "desc": "THUNDER CHAIN (bouncing projectile (3 bounces), lightning element, auto-casts every 10s)"
    }
  },
  {
    "name": "Tidecaller",
    "rarity": "Unique",
    "type": "Wand",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Homing +10% (fixed)",
    "rollRanges": "Twin Fangs: +1 (fixed); Swift: 18–23%; Haste: 25–30%; Treasure: 30–50 MF points",
    "effect": "effect key `tsunami` · pattern roamer · cooldown 900f / 15s",
    "desc": "TSUNAMI (roaming projectile, ice element, auto-casts every 15s). Traits: Twin Fangs (multishot), Swift (swift), Haste (haste), Treasure (greedy).",
    "lore": "The tide comes when it calls. It never asks why.",
    "id": "uniq_tidecaller",
    "traits": [
      "multishot",
      "swift",
      "haste",
      "greedy"
    ],
    "specialSpell": {
      "name": "TSUNAMI",
      "key": "tsunami",
      "pattern": "roamer",
      "cooldown": "900f / 15s",
      "desc": "TSUNAMI (roaming projectile, ice element, auto-casts every 15s)"
    }
  },
  {
    "name": "Betrayer's Whisper",
    "rarity": "Mythic",
    "type": "Charm",
    "slot": "neck",
    "element": "void",
    "baseStat": "Max HP +3 (fixed)",
    "rollRanges": "Vampiric: 25–30%; Sturdy: +1 (fixed); Ironclad: 23–28%; Null: Presence (mechanic on); Fleet: 23–28%",
    "effect": "effect key `whisperbolt` · pattern single · cooldown 450f / 7.5s",
    "desc": "WHISPER BOLT (single projectile, void element, auto-casts every 7.5s). Traits: Vampiric (vamp), Sturdy (sturdy), Ironclad (iron), Null (voidt), Fleet (fleet).",
    "lore": "Pop whispered. Pip laughed. You fell. The Hole carries sound down. Never up. Remember that.",
    "id": "myth_betrayer_s_whisper",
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
      "desc": "WHISPER BOLT (single projectile, void element, auto-casts every 7"
    }
  },
  {
    "name": "Ember of Treachery",
    "rarity": "Mythic",
    "type": "Charm",
    "slot": "neck",
    "element": "fire",
    "baseStat": "Max HP +3 (fixed)",
    "rollRanges": "Ember: 60–70 frames; Sturdy: +1 (fixed); Treasure: 30–50 MF points; Ironclad: 23–28%; Heavy: 30–35%",
    "effect": "effect key `embershot` · pattern single · cooldown 600f / 10s",
    "desc": "EMBER SHOT (single projectile, fire element, auto-casts every 10s). Traits: Ember (fireA), Sturdy (sturdy), Treasure (greedy), Ironclad (iron), Heavy (heavy).",
    "lore": "An ember from Pip's first lie. It never cooled. Grudges don't need oxygen.",
    "id": "myth_ember_of_treachery",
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
      "desc": "EMBER SHOT (single projectile, fire element, auto-casts every 10s)"
    }
  },
  {
    "name": "Heart of the Mountain",
    "rarity": "Mythic",
    "type": "Charm",
    "slot": "neck",
    "element": "physical",
    "baseStat": "Max HP +4 (fixed)",
    "rollRanges": "Sturdy: +1 (fixed); Fleet: 23–28%; Ironclad: 23–28%; Magic Find: 35–55 MF points; Heavy: 30–35%",
    "effect": "effect key `thorns`",
    "desc": "THORNS (item effect). When you are hit: the attacker takes 1 damage. Traits: Sturdy (sturdy), Fleet (fleet), Ironclad (iron), Magic Find (lucky), Heavy (heavy).",
    "lore": "Gargantua's heart. Or a piece of it. He never noticed. It beats slower every year. So does the mountain.",
    "id": "myth_heart_of_the_mountain",
    "traits": [
      "sturdy",
      "fleet",
      "iron",
      "lucky",
      "heavy"
    ],
    "specialSpell": {
      "name": "THORNS",
      "key": "thorns",
      "pattern": "forward",
      "cooldown": "passive",
      "desc": "THORNS (item effect)"
    }
  },
  {
    "name": "Doombringer",
    "rarity": "Mythic",
    "type": "Crossbow",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Fire Rate +15% (fixed)",
    "rollRanges": "Ironclad: 23–28%; Swift: 23–28%; Precise: 25–30%; Heavy: 30–35%; Vampiric: 25–30%",
    "effect": "effect key `doom`",
    "desc": "DOOM (item effect). On kill (non-boss): nearby enemies (80px) take 1 damage. Traits: Ironclad (iron), Swift (swift), Precise (precise), Heavy (heavy), Vampiric (vamp).",
    "lore": "The bell of the Hollow's chapel. It rang once. Everyone who heard it is gone. You're holding the clapper.",
    "id": "myth_doombringer",
    "traits": [
      "iron",
      "swift",
      "precise",
      "heavy",
      "vamp"
    ],
    "specialSpell": {
      "name": "DOOM",
      "key": "doom",
      "pattern": "forward",
      "cooldown": "passive",
      "desc": "DOOM (item effect)"
    }
  },
  {
    "name": "Godslayer Bow",
    "rarity": "Mythic",
    "type": "Crossbow",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Fire Rate +15% (fixed)",
    "rollRanges": "Precise: 25–30%; Quick: 23–28%; Swift: 23–28%; Piercing: +1 (fixed); Grief: +3 flat damage (fixed)",
    "effect": "effect key `godslayer` · pattern piercing · cooldown 900f / 15s",
    "desc": "GODSLAYER (piercing projectile, physical element, auto-casts every 15s). Traits: Precise (precise), Quick (quick), Swift (swift), Piercing (pierce), Grief (grief).",
    "lore": "No god was ever slain with it. The name was the weapon. Dacerd: 'Call it anything. Fear does the aiming.",
    "id": "myth_godslayer_bow",
    "traits": [
      "precise",
      "quick",
      "swift",
      "pierce",
      "grief"
    ],
    "specialSpell": {
      "name": "GODSLAYER",
      "key": "godslayer",
      "pattern": "piercing",
      "cooldown": "900f / 15s",
      "desc": "GODSLAYER (piercing projectile, physical element, auto-casts every 15s)"
    }
  },
  {
    "name": "Heartseeker",
    "rarity": "Mythic",
    "type": "Dagger",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Fire Rate +15% (fixed)",
    "rollRanges": "Precise: 25–30%; Fleet: 23–28%; Swift: 23–28%; Quick: 23–28%; Piercing: +1 (fixed)",
    "effect": "effect key `heartseeker` · pattern homing · cooldown 600f / 10s",
    "desc": "HEARTSEEKER (homing projectile, physical element, auto-casts every 10s). Traits: Precise (precise), Fleet (fleet), Swift (swift), Quick (quick), Piercing (pierce).",
    "lore": "Warden Pell's dagger. She never missed the heart. The heart always knows. That's the problem.",
    "id": "myth_heartseeker",
    "traits": [
      "precise",
      "fleet",
      "swift",
      "quick",
      "pierce"
    ],
    "specialSpell": {
      "name": "HEARTSEEKER",
      "key": "heartseeker",
      "pattern": "homing",
      "cooldown": "600f / 10s",
      "desc": "HEARTSEEKER (homing projectile, physical element, auto-casts every 10s)"
    }
  },
  {
    "name": "Void Grasp",
    "rarity": "Mythic",
    "type": "Dagger",
    "slot": "hand",
    "element": "void",
    "baseStat": "Fire Rate +15% (fixed)",
    "rollRanges": "Vampiric: 25–30%; Swift: 23–28%; Null: Presence (mechanic on); Quick: 23–28%; Piercing: +1 (fixed)",
    "effect": "effect key `voidgrasp` · pattern single · cooldown 600f / 10s",
    "desc": "VOID GRASP (single projectile, void element, auto-casts every 10s). Traits: Vampiric (vamp), Swift (swift), Null (voidt), Quick (quick), Piercing (pierce).",
    "lore": "Pop's grasp. It pulls you into the void. She held Sev's hand once. Just to see if he'd flinch.",
    "id": "myth_void_grasp",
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
      "desc": "VOID GRASP (single projectile, void element, auto-casts every 10s)"
    }
  },
  {
    "name": "Voidtouched Dagger",
    "rarity": "Mythic",
    "type": "Dagger",
    "slot": "hand",
    "element": "void",
    "baseStat": "Fire Rate +15%; Pierce +1 (fixed)",
    "rollRanges": "Swift: 23–28%; Quick: 23–28%; Vampiric: 25–30%; Piercing: +1 (fixed); Null: Presence (mechanic on)",
    "effect": "effect key `linetrap`",
    "desc": "DAGGER LINE-TRAP (item effect). Every 120 frames (2s), your next shot leaves a line (320px, lasts 180 frames / 3s) that deals 4 dmg once per enemy. Traits: Swift (swift), Quick (quick), Vampiric (vamp), Piercing (pierce), Null (voidt).",
    "lore": "Pop's dagger. She never raised her voice. She didn't need to. It cuts the line between what you saw and what happened.",
    "id": "myth_voidtouched_dagger",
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
      "pattern": "forward",
      "cooldown": "passive",
      "desc": "DAGGER LINE-TRAP (item effect)"
    }
  },
  {
    "name": "Skybreaker",
    "rarity": "Mythic",
    "type": "Javelin",
    "slot": "hand",
    "element": "lightning",
    "baseStat": "Bullet Speed +15%; Fire Rate +10% (fixed)",
    "rollRanges": "Swift: 23–28%; Quick: 23–28%; Voltaic: Presence (mechanic on); Quickening: 20–25%; Piercing: +1 (fixed)",
    "effect": "effect key `skystorm`",
    "desc": "SKY STORM (item effect). Periodic: sky-storm lightning strikes (3 dmg, lightning) on enemies while equipped. Traits: Swift (swift), Quick (quick), Voltaic (shock), Quickening (cdr), Piercing (pierce).",
    "lore": "The stormpeak's own bolt, caught by Warden Okafor. She held it three seconds. Her hair never lay flat again.",
    "id": "myth_skybreaker",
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
      "pattern": "forward",
      "cooldown": "passive",
      "desc": "SKY STORM (item effect)"
    }
  },
  {
    "name": "Worldbreaker Javelin",
    "rarity": "Mythic",
    "type": "Javelin",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Bullet Speed +15%; Fire Rate +10% (fixed)",
    "rollRanges": "Grief: +3 flat damage (fixed); Quick: 23–28%; Swift: 23–28%; Piercing: +1 (fixed); Precise: 25–30%",
    "effect": "effect key `worldbreakerroll` · pattern roamer · cooldown 600f / 10s",
    "desc": "WORLDBREAKER ROLL (roaming projectile, physical element, auto-casts every 10s). Traits: Grief (grief), Quick (quick), Swift (swift), Piercing (pierce), Precise (precise).",
    "lore": "Thrown at the sky by the ninth warden, in anger. It came back down. Everything does.",
    "id": "myth_worldbreaker_javelin",
    "traits": [
      "grief",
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
      "desc": "WORLDBREAKER ROLL (roaming projectile, physical element, auto-casts every 10s)"
    }
  },
  {
    "name": "Aegis of Dawn",
    "rarity": "Mythic",
    "type": "Shield",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Armor +15%; Max HP +2 (fixed)",
    "rollRanges": "Ironclad: 23–28%; Sturdy: +1 (fixed); Fleet: 23–28%; Magic Find: 35–55 MF points; Seeking: 35–40%",
    "effect": "effect key `dawnshield`",
    "desc": "DAWN SHIELD — NEGATE ONE DEATH (item effect). Once per wave: if you would die, you survive at 1 HP instead (redesigned §29.255; non-lethal hits do not use it up). Traits: Ironclad (iron), Sturdy (sturdy), Fleet (fleet), Magic Find (lucky), Seeking (seek).",
    "lore": "The first warden's shield. It saw the first sunrise over the Hole. There hasn't been one since.",
    "id": "myth_aegis_of_dawn",
    "traits": [
      "iron",
      "sturdy",
      "fleet",
      "lucky",
      "seek"
    ],
    "specialSpell": {
      "name": "DAWN SHIELD — NEGATE ONE DEATH",
      "key": "dawnshield",
      "pattern": "forward",
      "cooldown": "passive",
      "desc": "DAWN SHIELD — NEGATE ONE DEATH (item effect)"
    }
  },
  {
    "name": "Portcullis",
    "rarity": "Mythic",
    "type": "Shield",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Max HP +2 (fixed)",
    "rollRanges": "Ironclad: 23–28%; Sturdy: +1 (fixed); Heavy: 30–35%; Fleet: 23–28%",
    "effect": "effect key `portcullisdrop` · pattern single · cooldown 600f / 10s",
    "desc": "PORTCULLIS DROP (single projectile, physical element, auto-casts every 10s). Traits: Ironclad (iron), Sturdy (sturdy), Heavy (heavy), Fleet (fleet).",
    "lore": "A piece of the gate itself. The last warden tore it free. 'If the gate must fall,' he said, 'let it fall swinging.",
    "id": "myth_portcullis",
    "traits": [
      "iron",
      "sturdy",
      "heavy",
      "fleet"
    ],
    "specialSpell": {
      "name": "PORTCULLIS DROP",
      "key": "portcullisdrop",
      "pattern": "single",
      "cooldown": "600f / 10s",
      "desc": "PORTCULLIS DROP (single projectile, physical element, auto-casts every 10s)"
    }
  },
  {
    "name": "Void Ward",
    "rarity": "Mythic",
    "type": "Shield",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Max HP +2 (fixed)",
    "rollRanges": "Ironclad: 23–28%; Sturdy: +1 (fixed); Heavy: 30–35%; Fleet: 23–28%",
    "effect": "effect key `voidstorm` · pattern rain x7 · cooldown 900f / 15s",
    "desc": "VOID STORM (rain of 7, void element, auto-casts every 15s). Traits: Ironclad (iron), Sturdy (sturdy), Heavy (heavy), Fleet (fleet).",
    "lore": "The ward that held the Hollow for a hundred years. It held. Then came a farm boy.",
    "id": "myth_void_ward",
    "traits": [
      "iron",
      "sturdy",
      "heavy",
      "fleet"
    ],
    "specialSpell": {
      "name": "VOID STORM",
      "key": "voidstorm",
      "pattern": "rain x7",
      "cooldown": "900f / 15s",
      "desc": "VOID STORM (rain of 7, void element, auto-casts every 15s)"
    }
  },
  {
    "name": "Worldbreaker Lance",
    "rarity": "Mythic",
    "type": "Spear",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Pierce +1; Bullet Speed +10% (fixed)",
    "rollRanges": "Grief: +3 flat damage (fixed); Piercing: +1 (fixed); Quick: 23–28%; Heavy: 30–35%; Precise: 25–30%",
    "effect": "effect key `worldbreakerlance` · pattern piercing · cooldown 600f / 10s",
    "desc": "WORLDBREAKER LANCE (piercing projectile, physical element, auto-casts every 10s). Traits: Grief (grief), Piercing (pierce), Quick (quick), Heavy (heavy), Precise (precise).",
    "lore": "The Homeland's vanguard carried it through the first gate. It broke a world once. The Hole is next.",
    "id": "myth_worldbreaker_lance",
    "traits": [
      "grief",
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
      "desc": "WORLDBREAKER LANCE (piercing projectile, physical element, auto-casts every 10s)"
    }
  },
  {
    "name": "Worldpiercer",
    "rarity": "Mythic",
    "type": "Spear",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Pierce +1 (fixed)",
    "rollRanges": "Fleet: 23–28%; Swift: 23–28%; Piercing: +1 (fixed); Heavy: 30–35%; Split Shot: +1 (fixed)",
    "effect": "effect key `worldpierce`",
    "desc": "WORLDPIERCE (effect key: worldpierce) (item effect). Passive: this weapon’s shots pierce everything (effectively infinite pierce). Traits: Fleet (fleet), Swift (swift), Piercing (pierce), Heavy (heavy), Split Shot (splitshot).",
    "lore": "No dragons in the Hole. That's what the last one said. Its tooth is in the lance. Its story isn't.",
    "id": "myth_worldpiercer",
    "traits": [
      "fleet",
      "swift",
      "pierce",
      "heavy",
      "splitshot"
    ],
    "specialSpell": {
      "name": "WORLDPIERCE",
      "key": "worldpierce",
      "pattern": "forward",
      "cooldown": "passive",
      "desc": "WORLDPIERCE (effect key: worldpierce) (item effect)"
    }
  },
  {
    "name": "World Staff",
    "rarity": "Mythic",
    "type": "Staff",
    "slot": "hand",
    "element": "physical",
    "baseStat": "AoE Size +15% (fixed)",
    "rollRanges": "Heavy: 30–35%; Seeking: 35–40%; Swift: 23–28%; Quick: 23–28%; Twin Fangs: +1 (fixed)",
    "effect": "effect key `knockback`",
    "desc": "KNOCKBACK (item effect). On hit: knocks the enemy back (30px, World Staff). Traits: Heavy (heavy), Seeking (seek), Swift (swift), Quick (quick), Twin Fangs (multishot).",
    "lore": "Dacerd's walking staff, before the cane. Before everything. He leaned on it for forty years. It remembers his weight.",
    "id": "myth_world_staff",
    "traits": [
      "heavy",
      "seek",
      "swift",
      "quick",
      "multishot"
    ],
    "specialSpell": {
      "name": "KNOCKBACK",
      "key": "knockback",
      "pattern": "forward",
      "cooldown": "passive",
      "desc": "KNOCKBACK (item effect)"
    }
  },
  {
    "name": "Worldbreaker Staff",
    "rarity": "Mythic",
    "type": "Staff",
    "slot": "hand",
    "element": "physical",
    "baseStat": "AoE Size +15% (fixed)",
    "rollRanges": "Grief: +3 flat damage (fixed); Heavy: 30–35%; Quick: 23–28%; Swift: 23–28%; Precise: 25–30%",
    "effect": "effect key `worldbreakernova` · pattern ring · cooldown 900f / 15s",
    "desc": "WORLDBREAKER NOVA (ring of projectiles, physical element, auto-casts every 15s). Traits: Grief (grief), Heavy (heavy), Quick (quick), Swift (swift), Precise (precise).",
    "lore": "The Homeland's first surveyor mapped the Hole with it, going down. She never mapped the way back up.",
    "id": "myth_worldbreaker_staff",
    "traits": [
      "grief",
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
      "desc": "WORLDBREAKER NOVA (ring of projectiles, physical element, auto-casts every 15s)"
    }
  },
  {
    "name": "Ham Hammer",
    "rarity": "Mythic",
    "type": "Sword",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Bullet Speed +10% (fixed)",
    "rollRanges": "Heavy: 30–35%; Ironclad: 23–28%; Grief: +3 flat damage (fixed); Piercing: +1 (fixed)",
    "effect": "effect key `hamsmash` · pattern single · cooldown 600f / 10s",
    "desc": "HAM SMASH (single projectile, physical element, auto-casts every 10s). Traits: Heavy (heavy), Ironclad (iron), Grief (grief), Piercing (pierce).",
    "lore": "The Pork King's scepter of office. It is a ham. He knighted a hundred pigs with it. They all oinked.",
    "id": "myth_ham_hammer",
    "traits": [
      "heavy",
      "iron",
      "grief",
      "pierce"
    ],
    "specialSpell": {
      "name": "HAM SMASH",
      "key": "hamsmash",
      "pattern": "single",
      "cooldown": "600f / 10s",
      "desc": "HAM SMASH (single projectile, physical element, auto-casts every 10s)"
    }
  },
  {
    "name": "Pip's Grin",
    "rarity": "Mythic",
    "type": "Sword",
    "slot": "hand",
    "element": "fire",
    "baseStat": "Bullet Speed +15% (fixed)",
    "rollRanges": "Ignite: 60–70 frames; Swift: 23–28%; Heavy: 30–35%; Quick: 23–28%; Precise: 25–30%",
    "desc": "No signature spell in code. Its power is its base stat and traits. Traits: Ignite (fireB), Swift (swift), Heavy (heavy), Quick (quick), Precise (precise).",
    "lore": "He was smiling when he lied. He's smiling now. Count the teeth. Then count your friends.",
    "id": "myth_pip_s_grin",
    "traits": [
      "fireB",
      "swift",
      "heavy",
      "quick",
      "precise"
    ]
  },
  {
    "name": "Worldsplitter",
    "rarity": "Mythic",
    "type": "Sword",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Bullet Speed +15% (fixed)",
    "rollRanges": "Ironclad: 23–28%; Swift: 23–28%; Split Shot: +1 (fixed); Heavy: 30–35%; Piercing: +1 (fixed)",
    "effect": "effect key `shockwave`",
    "desc": "SHOCKWAVE (item effect). On kill (non-boss): the kill explodes in a small shockwave (40px, 1 dmg, element of the firing weapon). Traits: Ironclad (iron), Swift (swift), Split Shot (splitshot), Heavy (heavy), Piercing (pierce).",
    "lore": "The Banana Queen split the sky with it once, showing off. The sky never forgave her. Neither did the ground.",
    "id": "myth_worldsplitter",
    "traits": [
      "iron",
      "swift",
      "splitshot",
      "heavy",
      "pierce"
    ],
    "specialSpell": {
      "name": "SHOCKWAVE",
      "key": "shockwave",
      "pattern": "forward",
      "cooldown": "passive",
      "desc": "SHOCKWAVE (item effect)"
    }
  },
  {
    "name": "Betrayer's Flame",
    "rarity": "Mythic",
    "type": "Wand",
    "slot": "hand",
    "element": "fire",
    "baseStat": "AoE Size +15% (fixed)",
    "rollRanges": "Ember: 60–70 frames; Heavy: 30–35%; Precise: 25–30%; Haste: 30–35%; Quick: 23–28%",
    "effect": "effect key `betrayerflame` · pattern homing · cooldown 600f / 10s",
    "desc": "BETRAYER'S FLAME (homing projectile, fire element, auto-casts every 10s). Traits: Ember (fireA), Heavy (heavy), Precise (precise), Haste (haste), Quick (quick).",
    "lore": "Pip lit the fire. Pop blamed you. The fire's still burning. So is the lie.",
    "id": "myth_betrayer_s_flame",
    "traits": [
      "fireA",
      "heavy",
      "precise",
      "haste",
      "quick"
    ],
    "specialSpell": {
      "name": "BETRAYER'S FLAME",
      "key": "betrayerflame",
      "pattern": "homing",
      "cooldown": "600f / 10s",
      "desc": "BETRAYER'S FLAME (homing projectile, fire element, auto-casts every 10s)"
    }
  },
  {
    "name": "Starfall Wand",
    "rarity": "Mythic",
    "type": "Wand",
    "slot": "hand",
    "element": "physical",
    "baseStat": "AoE Size +15%; Homing +10% (fixed)",
    "rollRanges": "Precise: 25–30%; Fleet: 23–28%; Swift: 23–28%; Seeking: 35–40%; Haste: 30–35%",
    "effect": "effect key `starrain` · pattern rain x3 · cooldown 900f / 15s",
    "desc": "STAR RAIN (rain of 3, physical element, auto-casts every 15s). Traits: Precise (precise), Fleet (fleet), Swift (swift), Seeking (seek), Haste (haste).",
    "lore": "Starweaver wove it from a dying star's last light. It falls every night. It never lands.",
    "id": "myth_starfall_wand",
    "traits": [
      "precise",
      "fleet",
      "swift",
      "seek",
      "haste"
    ],
    "specialSpell": {
      "name": "STAR RAIN",
      "key": "starrain",
      "pattern": "rain x3",
      "cooldown": "900f / 15s",
      "desc": "STAR RAIN (rain of 3, physical element, auto-casts every 15s)"
    }
  },
  {
    "name": "Stormcaller Wand",
    "rarity": "Mythic",
    "type": "Wand",
    "slot": "hand",
    "element": "lightning",
    "baseStat": "AoE Size +15%; Homing +10% (fixed)",
    "rollRanges": "Heavy: 30–35%; Voltaic: Presence (mechanic on); Haste: 30–35%; Quick: 23–28%; Swift: 23–28%",
    "effect": "effect key `stormcall`",
    "desc": "STORMCALL (item effect). Periodic: storm/lightning strikes on nearby enemies while equipped. Traits: Heavy (heavy), Voltaic (shock), Haste (haste), Quick (quick), Swift (swift).",
    "lore": "The Conductor's spare baton. He only ever needed one. It pointed at a storm once. The storm apologized.",
    "id": "myth_stormcaller_wand",
    "traits": [
      "heavy",
      "shock",
      "haste",
      "quick",
      "swift"
    ],
    "specialSpell": {
      "name": "STORMCALL",
      "key": "stormcall",
      "pattern": "forward",
      "cooldown": "passive",
      "desc": "STORMCALL (item effect)"
    }
  },
  {
    "name": "Aegis Pendant",
    "rarity": "Set",
    "type": "Charm",
    "slot": "neck",
    "element": "physical",
    "baseStat": "Max HP +2 (fixed)",
    "rollRanges": "Ironclad: 23–28%; Sturdy: +1 (fixed); Magic Find: 35–55 MF points; Fleet: 23–28%; Seeking: 35–40%",
    "effect": "effect key `aegisbolt` · pattern single · cooldown 600f / 10s",
    "desc": "AEGIS BOLT (single projectile, physical element, auto-casts every 10s). Traits: Ironclad (iron), Sturdy (sturdy), Magic Find (lucky), Fleet (fleet), Seeking (seek).",
    "lore": "The wardens wore them for luck. Luck ran out first.",
    "id": "set_aegis_pendant",
    "traits": [
      "iron",
      "sturdy",
      "lucky",
      "fleet",
      "seek"
    ],
    "specialSpell": {
      "name": "AEGIS BOLT",
      "key": "aegisbolt",
      "pattern": "single",
      "cooldown": "600f / 10s",
      "desc": "AEGIS BOLT (single projectile, physical element, auto-casts every 10s)"
    }
  },
  {
    "name": "Crown Jewel",
    "rarity": "Set",
    "type": "Charm",
    "slot": "neck",
    "element": "physical",
    "baseStat": "Max HP +3 (fixed)",
    "rollRanges": "Sturdy: +1 (fixed); Magic Find: 35–55 MF points; Treasure: 30–50 MF points; Ironclad: 23–28%; Seeking: 35–40%",
    "effect": "effect key `jewelshot` · pattern single · cooldown 600f / 10s",
    "desc": "JEWEL SHOT (single projectile, physical element, auto-casts every 10s). Traits: Sturdy (sturdy), Magic Find (lucky), Treasure (greedy), Ironclad (iron), Seeking (seek).",
    "lore": "From the Banana Queen's crown. She never noticed it missing.",
    "id": "set_crown_jewel",
    "traits": [
      "sturdy",
      "lucky",
      "greedy",
      "iron",
      "seek"
    ],
    "specialSpell": {
      "name": "JEWEL SHOT",
      "key": "jewelshot",
      "pattern": "single",
      "cooldown": "600f / 10s",
      "desc": "JEWEL SHOT (single projectile, physical element, auto-casts every 10s)"
    }
  },
  {
    "name": "Deadeye Pendant",
    "rarity": "Set",
    "type": "Charm",
    "slot": "neck",
    "element": "physical",
    "baseStat": "Max HP +2 (fixed)",
    "rollRanges": "Sturdy: +1 (fixed); Seeking: 35–40%; Magic Find: 35–55 MF points; Ironclad: 23–28%; Fleet: 23–28%",
    "effect": "effect key `deadeyemark` · pattern homing · cooldown 600f / 10s",
    "desc": "DEADEYE MARK (homing projectile, physical element, auto-casts every 10s). Traits: Sturdy (sturdy), Seeking (seek), Magic Find (lucky), Ironclad (iron), Fleet (fleet).",
    "lore": "Warden Imogen's lens. She saw the Rot coming.",
    "id": "set_deadeye_pendant",
    "traits": [
      "sturdy",
      "seek",
      "lucky",
      "iron",
      "fleet"
    ],
    "specialSpell": {
      "name": "DEADEYE MARK",
      "key": "deadeyemark",
      "pattern": "homing",
      "cooldown": "600f / 10s",
      "desc": "DEADEYE MARK (homing projectile, physical element, auto-casts every 10s)"
    }
  },
  {
    "name": "Dragon Pendant",
    "rarity": "Set",
    "type": "Charm",
    "slot": "neck",
    "element": "physical",
    "baseStat": "Max HP +2 (fixed)",
    "rollRanges": "Sturdy: +1 (fixed); Ironclad: 23–28%; Magic Find: 35–55 MF points; Fleet: 23–28%; Treasure: 30–50 MF points",
    "effect": "effect key `dragonbreath` · pattern fan x3 · cooldown 600f / 10s",
    "desc": "DRAGON BREATH (fan of 3, fire element, auto-casts every 10s). Traits: Sturdy (sturdy), Ironclad (iron), Magic Find (lucky), Fleet (fleet), Treasure (greedy).",
    "lore": "A trophy tooth. The dragon disagrees about the word trophy.",
    "id": "set_dragon_pendant",
    "traits": [
      "sturdy",
      "iron",
      "lucky",
      "fleet",
      "greedy"
    ],
    "specialSpell": {
      "name": "DRAGON BREATH",
      "key": "dragonbreath",
      "pattern": "fan x3",
      "cooldown": "600f / 10s",
      "desc": "DRAGON BREATH (fan of 3, fire element, auto-casts every 10s)"
    }
  },
  {
    "name": "Ember Pendant",
    "rarity": "Set",
    "type": "Charm",
    "slot": "neck",
    "element": "physical",
    "baseStat": "Max HP +2 (fixed)",
    "rollRanges": "Ember: 60–70 frames; Sturdy: +1 (fixed); Treasure: 30–50 MF points; Ironclad: 23–28%; Seeking: 35–40%",
    "effect": "effect key `emberpendant` · pattern single · cooldown 600f / 10s",
    "desc": "EMBER SHOT (single projectile, fire element, auto-casts every 10s). Traits: Ember (fireA), Sturdy (sturdy), Treasure (greedy), Ironclad (iron), Seeking (seek).",
    "lore": "The last ember of the first fire she ever lit.",
    "id": "set_ember_pendant",
    "traits": [
      "fireA",
      "sturdy",
      "greedy",
      "iron",
      "seek"
    ],
    "specialSpell": {
      "name": "EMBER SHOT",
      "key": "emberpendant",
      "pattern": "single",
      "cooldown": "600f / 10s",
      "desc": "EMBER SHOT (single projectile, fire element, auto-casts every 10s)"
    }
  },
  {
    "name": "Moonstone Collar",
    "rarity": "Set",
    "type": "Charm",
    "slot": "neck",
    "element": "physical",
    "baseStat": "Max HP +2 (fixed)",
    "rollRanges": "Sturdy: +1 (fixed); Ironclad: 23–28%; Magic Find: 35–55 MF points; Quick: 23–28%; Fleet: 23–28%",
    "effect": "effect key `wolfpack` · pattern wolves x3 · cooldown 900f / 15s",
    "desc": "WOLFPACK (summons 3 wolves, physical element, auto-casts every 15s). Traits: Sturdy (sturdy), Ironclad (iron), Magic Find (lucky), Quick (quick), Fleet (fleet).",
    "lore": "The first tame wolf's collar. It chose the wardens.",
    "id": "set_moonstone_collar",
    "traits": [
      "sturdy",
      "iron",
      "lucky",
      "quick",
      "fleet"
    ],
    "specialSpell": {
      "name": "WOLFPACK",
      "key": "wolfpack",
      "pattern": "wolves x3",
      "cooldown": "900f / 15s",
      "desc": "WOLFPACK (summons 3 wolves, physical element, auto-casts every 15s)"
    }
  },
  {
    "name": "Star Pendant",
    "rarity": "Set",
    "type": "Charm",
    "slot": "neck",
    "element": "physical",
    "baseStat": "Max HP +2 (fixed)",
    "rollRanges": "Sturdy: +1 (fixed); Seeking: 35–40%; Magic Find: 35–55 MF points; Ironclad: 23–28%; Treasure: 30–50 MF points",
    "effect": "effect key `starfall` · pattern ring · cooldown 900f / 15s",
    "desc": "STARFALL (ring of projectiles, physical element, auto-casts every 15s). Traits: Sturdy (sturdy), Seeking (seek), Magic Find (lucky), Ironclad (iron), Treasure (greedy).",
    "lore": "A star, worn close. She gave it to the ninth warden.",
    "id": "set_star_pendant",
    "traits": [
      "sturdy",
      "seek",
      "lucky",
      "iron",
      "greedy"
    ],
    "specialSpell": {
      "name": "STARFALL",
      "key": "starfall",
      "pattern": "ring",
      "cooldown": "900f / 15s",
      "desc": "STARFALL (ring of projectiles, physical element, auto-casts every 15s)"
    }
  },
  {
    "name": "Storm Pendant",
    "rarity": "Set",
    "type": "Charm",
    "slot": "neck",
    "element": "physical",
    "baseStat": "Max HP +2 (fixed)",
    "rollRanges": "Sturdy: +1 (fixed); Heavy: 30–35%; Magic Find: 35–55 MF points; Ironclad: 23–28%; Seeking: 35–40%",
    "effect": "effect key `stormcall2` · pattern homing · cooldown 600f / 10s",
    "desc": "STORM CALL (homing projectile, lightning element, auto-casts every 10s). Traits: Sturdy (sturdy), Heavy (heavy), Magic Find (lucky), Ironclad (iron), Seeking (seek).",
    "lore": "Thunder, bottled by Warden Maren. She liked the noise.",
    "id": "set_storm_pendant",
    "traits": [
      "sturdy",
      "heavy",
      "lucky",
      "iron",
      "seek"
    ],
    "specialSpell": {
      "name": "STORM CALL",
      "key": "stormcall2",
      "pattern": "homing",
      "cooldown": "600f / 10s",
      "desc": "STORM CALL (homing projectile, lightning element, auto-casts every 10s)"
    }
  },
  {
    "name": "Swarmheart",
    "rarity": "Set",
    "type": "Charm",
    "slot": "neck",
    "element": "physical",
    "baseStat": "Max HP +2 (fixed)",
    "rollRanges": "Vampiric: 25–30%; Sturdy: +1 (fixed); Toxic: Presence (mechanic on); Fleet: 23–28%; Ironclad: 23–28%",
    "effect": "effect key `swarmshot` · pattern fan x5 · cooldown 600f / 10s",
    "desc": "SWARM SHOT (fan of 5, physical element, auto-casts every 10s). Traits: Vampiric (vamp), Sturdy (sturdy), Toxic (venom), Fleet (fleet), Ironclad (iron).",
    "lore": "The hive's heart. It beats for the queen alone.",
    "id": "set_swarmheart",
    "traits": [
      "vamp",
      "sturdy",
      "venom",
      "fleet",
      "iron"
    ],
    "specialSpell": {
      "name": "SWARM SHOT",
      "key": "swarmshot",
      "pattern": "fan x5",
      "cooldown": "600f / 10s",
      "desc": "SWARM SHOT (fan of 5, physical element, auto-casts every 10s)"
    }
  },
  {
    "name": "Tempest Heart",
    "rarity": "Set",
    "type": "Charm",
    "slot": "neck",
    "element": "physical",
    "baseStat": "Max HP +2 (fixed)",
    "rollRanges": "Haste: 30–35%; Sturdy: +1 (fixed); Magic Find: 35–55 MF points; Ironclad: 23–28%; Voltaic: Presence (mechanic on)",
    "effect": "effect key `heartshock` · pattern fan x3 · cooldown 600f / 10s",
    "desc": "HEART SHOCK (fan of 3, lightning element, auto-casts every 10s). Traits: Haste (haste), Sturdy (sturdy), Magic Find (lucky), Ironclad (iron), Voltaic (shock).",
    "lore": "The tempo of the Hole itself. It never changes.",
    "id": "set_tempest_heart",
    "traits": [
      "haste",
      "sturdy",
      "lucky",
      "iron",
      "shock"
    ],
    "specialSpell": {
      "name": "HEART SHOCK",
      "key": "heartshock",
      "pattern": "fan x3",
      "cooldown": "600f / 10s",
      "desc": "HEART SHOCK (fan of 3, lightning element, auto-casts every 10s)"
    }
  },
  {
    "name": "Thunder Pendant",
    "rarity": "Set",
    "type": "Charm",
    "slot": "neck",
    "element": "physical",
    "baseStat": "Max HP +2 (fixed)",
    "rollRanges": "Sturdy: +1 (fixed); Swift: 23–28%; Magic Find: 35–55 MF points; Ironclad: 23–28%; Seeking: 35–40%",
    "effect": "effect key `thundercall` · pattern homing · cooldown 600f / 10s",
    "desc": "THUNDER CALL (homing projectile, lightning element, auto-casts every 10s). Traits: Sturdy (sturdy), Swift (swift), Magic Find (lucky), Ironclad (iron), Seeking (seek).",
    "lore": "A spark from the first lightning to hit the Hole.",
    "id": "set_thunder_pendant",
    "traits": [
      "sturdy",
      "swift",
      "lucky",
      "iron",
      "seek"
    ],
    "specialSpell": {
      "name": "THUNDER CALL",
      "key": "thundercall",
      "pattern": "homing",
      "cooldown": "600f / 10s",
      "desc": "THUNDER CALL (homing projectile, lightning element, auto-casts every 10s)"
    }
  },
  {
    "name": "Voidheart",
    "rarity": "Set",
    "type": "Charm",
    "slot": "neck",
    "element": "physical",
    "baseStat": "Max HP +2 (fixed)",
    "rollRanges": "Vampiric: 25–30%; Sturdy: +1 (fixed); Ironclad: 23–28%; Magic Find: 35–55 MF points; Null: Presence (mechanic on)",
    "effect": "effect key `voidpulse` · pattern ring · cooldown 600f / 10s",
    "desc": "VOID PULSE (ring of projectiles, void element, auto-casts every 10s). Traits: Vampiric (vamp), Sturdy (sturdy), Ironclad (iron), Magic Find (lucky), Null (voidt).",
    "lore": "The Jester's heart. It beats once per void. Nobody laughs.",
    "id": "set_voidheart",
    "traits": [
      "vamp",
      "sturdy",
      "iron",
      "lucky",
      "voidt"
    ],
    "specialSpell": {
      "name": "VOID PULSE",
      "key": "voidpulse",
      "pattern": "ring",
      "cooldown": "600f / 10s",
      "desc": "VOID PULSE (ring of projectiles, void element, auto-casts every 10s)"
    }
  },
  {
    "name": "Winter's Heart",
    "rarity": "Set",
    "type": "Charm",
    "slot": "neck",
    "element": "ice",
    "baseStat": "Max HP +2 (fixed)",
    "rollRanges": "Brittle: 60–70 frames; Sturdy: +1 (fixed); Fleet: 23–28%; Magic Find: 35–55 MF points; Ironclad: 23–28%",
    "effect": "effect key `winterbolt` · pattern single · cooldown 600f / 10s",
    "desc": "WINTER BOLT (single projectile, ice element, auto-casts every 10s). Traits: Brittle (frostA), Sturdy (sturdy), Fleet (fleet), Magic Find (lucky), Ironclad (iron).",
    "lore": "The blizzard that buried the east door. Still beating.",
    "id": "set_winter_s_heart",
    "traits": [
      "frostA",
      "sturdy",
      "fleet",
      "lucky",
      "iron"
    ],
    "specialSpell": {
      "name": "WINTER BOLT",
      "key": "winterbolt",
      "pattern": "single",
      "cooldown": "600f / 10s",
      "desc": "WINTER BOLT (single projectile, ice element, auto-casts every 10s)"
    }
  },
  {
    "name": "Deadeye",
    "rarity": "Set",
    "type": "Crossbow",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Fire Rate +10% (fixed)",
    "rollRanges": "Quick: 23–28%; Swift: 23–28%; Seeking: 35–40%; Heavy: 30–35%; Piercing: +1 (fixed)",
    "effect": "effect key `deadeye2` · pattern piercing · cooldown 600f / 10s",
    "desc": "DEADEYE SHOT (piercing projectile, physical element, auto-casts every 10s). Traits: Quick (quick), Swift (swift), Seeking (seek), Heavy (heavy), Piercing (pierce).",
    "lore": "The eye that never blinks. It watched the gate for a century.",
    "id": "set_deadeye",
    "traits": [
      "quick",
      "swift",
      "seek",
      "heavy",
      "pierce"
    ],
    "specialSpell": {
      "name": "DEADEYE SHOT",
      "key": "deadeye2",
      "pattern": "piercing",
      "cooldown": "600f / 10s",
      "desc": "DEADEYE SHOT (piercing projectile, physical element, auto-casts every 10s)"
    }
  },
  {
    "name": "Fang of the Moon",
    "rarity": "Set",
    "type": "Dagger",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Fire Rate +10% (fixed)",
    "rollRanges": "Swift: 23–28%; Fleet: 23–28%; Vampiric: 25–30%; Precise: 25–30%; Piercing: +1 (fixed)",
    "effect": "effect key `moonfang` · pattern piercing · cooldown 600f / 10s",
    "desc": "MOON FANG (piercing projectile, physical element, auto-casts every 10s). Traits: Swift (swift), Fleet (fleet), Vampiric (vamp), Precise (precise), Piercing (pierce).",
    "lore": "Moonhowl's fang. The pack follows the white one.",
    "id": "set_fang_of_the_moon",
    "traits": [
      "swift",
      "fleet",
      "vamp",
      "precise",
      "pierce"
    ],
    "specialSpell": {
      "name": "MOON FANG",
      "key": "moonfang",
      "pattern": "piercing",
      "cooldown": "600f / 10s",
      "desc": "MOON FANG (piercing projectile, physical element, auto-casts every 10s)"
    }
  },
  {
    "name": "Venomfang",
    "rarity": "Set",
    "type": "Dagger",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Fire Rate +10% (fixed)",
    "rollRanges": "Quick: 23–28%; Precise: 25–30%; Vampiric: 25–30%; Toxic: Presence (mechanic on); Piercing: +1 (fixed)",
    "effect": "effect key `venomsting` · pattern homing · cooldown 600f / 10s",
    "desc": "VENOM STING (homing projectile, physical element, auto-casts every 10s). Traits: Quick (quick), Precise (precise), Vampiric (vamp), Toxic (venom), Piercing (pierce).",
    "lore": "Queen Vespa's spare fang. She has more. She always has more.",
    "id": "set_venomfang",
    "traits": [
      "quick",
      "precise",
      "vamp",
      "venom",
      "pierce"
    ],
    "specialSpell": {
      "name": "VENOM STING",
      "key": "venomsting",
      "pattern": "homing",
      "cooldown": "600f / 10s",
      "desc": "VENOM STING (homing projectile, physical element, auto-casts every 10s)"
    }
  },
  {
    "name": "Thunderbolt",
    "rarity": "Set",
    "type": "Javelin",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Bullet Speed +10% (fixed)",
    "rollRanges": "Swift: 23–28%; Fleet: 23–28%; Haste: 30–35%; Quick: 23–28%; Piercing: +1 (fixed)",
    "effect": "effect key `thunderbolt2` · pattern single · cooldown 600f / 10s",
    "desc": "THUNDERBOLT (single projectile, lightning element, auto-casts every 10s). Traits: Swift (swift), Fleet (fleet), Haste (haste), Quick (quick), Piercing (pierce).",
    "lore": "Faster than the storm it summons.",
    "id": "set_thunderbolt",
    "traits": [
      "swift",
      "fleet",
      "haste",
      "quick",
      "pierce"
    ],
    "specialSpell": {
      "name": "THUNDERBOLT",
      "key": "thunderbolt2",
      "pattern": "single",
      "cooldown": "600f / 10s",
      "desc": "THUNDERBOLT (single projectile, lightning element, auto-casts every 10s)"
    }
  },
  {
    "name": "Aegis Shield",
    "rarity": "Set",
    "type": "Shield",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Armor +15% (fixed)",
    "rollRanges": "Ironclad: 23–28%; Sturdy: +1 (fixed); Fleet: 23–28%; Magic Find: 35–55 MF points; Seeking: 35–40%",
    "effect": "effect key `aegisshot` · pattern single · cooldown 600f / 10s",
    "desc": "AEGIS SHOT (single projectile, physical element, auto-casts every 10s). Traits: Ironclad (iron), Sturdy (sturdy), Fleet (fleet), Magic Find (lucky), Seeking (seek).",
    "lore": "The shield that never broke. Its bearer did.",
    "id": "set_aegis_shield",
    "traits": [
      "iron",
      "sturdy",
      "fleet",
      "lucky",
      "seek"
    ],
    "specialSpell": {
      "name": "AEGIS SHOT",
      "key": "aegisshot",
      "pattern": "single",
      "cooldown": "600f / 10s",
      "desc": "AEGIS SHOT (single projectile, physical element, auto-casts every 10s)"
    }
  },
  {
    "name": "Ashen Aegis",
    "rarity": "Set",
    "type": "Shield",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Armor +10% (fixed)",
    "rollRanges": "Ember: 60–70 frames; Ironclad: 23–28%; Sturdy: +1 (fixed); Fleet: 23–28%; Magic Find: 35–55 MF points",
    "effect": "effect key `ashblast` · pattern single · cooldown 600f / 10s",
    "desc": "ASH BLAST (single projectile, fire element, auto-casts every 10s). Traits: Ember (fireA), Ironclad (iron), Sturdy (sturdy), Fleet (fleet), Magic Find (lucky).",
    "lore": "Ash that refused to fall. Like her.",
    "id": "set_ashen_aegis",
    "traits": [
      "fireA",
      "iron",
      "sturdy",
      "fleet",
      "lucky"
    ],
    "specialSpell": {
      "name": "ASH BLAST",
      "key": "ashblast",
      "pattern": "single",
      "cooldown": "600f / 10s",
      "desc": "ASH BLAST (single projectile, fire element, auto-casts every 10s)"
    }
  },
  {
    "name": "Crown Shield",
    "rarity": "Set",
    "type": "Shield",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Armor +10% (fixed)",
    "rollRanges": "Sturdy: +1 (fixed); Magic Find: 35–55 MF points; Treasure: 30–50 MF points; Ironclad: 23–28%; Fleet: 23–28%",
    "effect": "effect key `crownshot` · pattern single · cooldown 600f / 10s",
    "desc": "CROWN SHOT (single projectile, physical element, auto-casts every 10s). Traits: Sturdy (sturdy), Magic Find (lucky), Treasure (greedy), Ironclad (iron), Fleet (fleet).",
    "lore": "The royal guard's shield. It guarded nothing but dessert.",
    "id": "set_crown_shield",
    "traits": [
      "sturdy",
      "lucky",
      "greedy",
      "iron",
      "fleet"
    ],
    "specialSpell": {
      "name": "CROWN SHOT",
      "key": "crownshot",
      "pattern": "single",
      "cooldown": "600f / 10s",
      "desc": "CROWN SHOT (single projectile, physical element, auto-casts every 10s)"
    }
  },
  {
    "name": "Deadeye Shield",
    "rarity": "Set",
    "type": "Shield",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Armor +10% (fixed)",
    "rollRanges": "Ironclad: 23–28%; Sturdy: +1 (fixed); Seeking: 35–40%; Fleet: 23–28%; Magic Find: 35–55 MF points",
    "effect": "effect key `deadeyebolt` · pattern single · cooldown 600f / 10s",
    "desc": "DEADEYE BOLT (single projectile, physical element, auto-casts every 10s). Traits: Ironclad (iron), Sturdy (sturdy), Seeking (seek), Fleet (fleet), Magic Find (lucky).",
    "lore": "The third warden's crosshair. He never missed.",
    "id": "set_deadeye_shield",
    "traits": [
      "iron",
      "sturdy",
      "seek",
      "fleet",
      "lucky"
    ],
    "specialSpell": {
      "name": "DEADEYE BOLT",
      "key": "deadeyebolt",
      "pattern": "single",
      "cooldown": "600f / 10s",
      "desc": "DEADEYE BOLT (single projectile, physical element, auto-casts every 10s)"
    }
  },
  {
    "name": "Dragon Shield",
    "rarity": "Set",
    "type": "Shield",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Armor +10% (fixed)",
    "rollRanges": "Ironclad: 23–28%; Sturdy: +1 (fixed); Fleet: 23–28%; Quick: 23–28%; Magic Find: 35–55 MF points",
    "effect": "effect key `dragonshot` · pattern single · cooldown 600f / 10s",
    "desc": "DRAGON SHOT (single projectile, fire element, auto-casts every 10s). Traits: Ironclad (iron), Sturdy (sturdy), Fleet (fleet), Quick (quick), Magic Find (lucky).",
    "lore": "Its scales. It gave them willingly. That's the sad part.",
    "id": "set_dragon_shield",
    "traits": [
      "iron",
      "sturdy",
      "fleet",
      "quick",
      "lucky"
    ],
    "specialSpell": {
      "name": "DRAGON SHOT",
      "key": "dragonshot",
      "pattern": "single",
      "cooldown": "600f / 10s",
      "desc": "DRAGON SHOT (single projectile, fire element, auto-casts every 10s)"
    }
  },
  {
    "name": "Glacial Aegis",
    "rarity": "Set",
    "type": "Shield",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Armor +10% (fixed)",
    "rollRanges": "Glacial: 60–70 frames; Ironclad: 23–28%; Sturdy: +1 (fixed); Fleet: 23–28%; Magic Find: 35–55 MF points",
    "effect": "effect key `glacialshot` · pattern single · cooldown 600f / 10s",
    "desc": "GLACIAL SHOT (single projectile, ice element, auto-casts every 10s). Traits: Glacial (frostB), Ironclad (iron), Sturdy (sturdy), Fleet (fleet), Magic Find (lucky).",
    "lore": "The winter the wardens hid behind. It held.",
    "id": "set_glacial_aegis",
    "traits": [
      "frostB",
      "iron",
      "sturdy",
      "fleet",
      "lucky"
    ],
    "specialSpell": {
      "name": "GLACIAL SHOT",
      "key": "glacialshot",
      "pattern": "single",
      "cooldown": "600f / 10s",
      "desc": "GLACIAL SHOT (single projectile, ice element, auto-casts every 10s)"
    }
  },
  {
    "name": "Pelt of Night",
    "rarity": "Set",
    "type": "Shield",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Armor +10% (fixed)",
    "rollRanges": "Ironclad: 23–28%; Sturdy: +1 (fixed); Brittle: 60–70 frames; Vampiric: 25–30%; Fleet: 23–28%",
    "effect": "effect key `peltshot` · pattern single · cooldown 600f / 10s",
    "desc": "PELT SHOT (single projectile, physical element, auto-casts every 10s). Traits: Ironclad (iron), Sturdy (sturdy), Brittle (frostA), Vampiric (vamp), Fleet (fleet).",
    "lore": "The pack-mother's pelt. She died facing the gate.",
    "id": "set_pelt_of_night",
    "traits": [
      "iron",
      "sturdy",
      "frostA",
      "vamp",
      "fleet"
    ],
    "specialSpell": {
      "name": "PELT SHOT",
      "key": "peltshot",
      "pattern": "single",
      "cooldown": "600f / 10s",
      "desc": "PELT SHOT (single projectile, physical element, auto-casts every 10s)"
    }
  },
  {
    "name": "Star Shield",
    "rarity": "Set",
    "type": "Shield",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Armor +10% (fixed)",
    "rollRanges": "Ironclad: 23–28%; Sturdy: +1 (fixed); Seeking: 35–40%; Fleet: 23–28%; Magic Find: 35–55 MF points",
    "effect": "effect key `starshot` · pattern single · cooldown 600f / 10s",
    "desc": "STAR SHOT (single projectile, physical element, auto-casts every 10s). Traits: Ironclad (iron), Sturdy (sturdy), Seeking (seek), Fleet (fleet), Magic Find (lucky).",
    "lore": "Starlight, captured. It dimmed the day she fell.",
    "id": "set_star_shield",
    "traits": [
      "iron",
      "sturdy",
      "seek",
      "fleet",
      "lucky"
    ],
    "specialSpell": {
      "name": "STAR SHOT",
      "key": "starshot",
      "pattern": "single",
      "cooldown": "600f / 10s",
      "desc": "STAR SHOT (single projectile, physical element, auto-casts every 10s)"
    }
  },
  {
    "name": "Storm Shield",
    "rarity": "Set",
    "type": "Shield",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Armor +10% (fixed)",
    "rollRanges": "Ironclad: 23–28%; Sturdy: +1 (fixed); Heavy: 30–35%; Fleet: 23–28%; Magic Find: 35–55 MF points",
    "effect": "effect key `stormshot2` · pattern fan x3 · cooldown 600f / 10s",
    "desc": "STORM SHOT (fan of 3, lightning element, auto-casts every 10s). Traits: Ironclad (iron), Sturdy (sturdy), Heavy (heavy), Fleet (fleet), Magic Find (lucky).",
    "lore": "Struck by lightning. It said thank you.",
    "id": "set_storm_shield",
    "traits": [
      "iron",
      "sturdy",
      "heavy",
      "fleet",
      "lucky"
    ],
    "specialSpell": {
      "name": "STORM SHOT",
      "key": "stormshot2",
      "pattern": "fan x3",
      "cooldown": "600f / 10s",
      "desc": "STORM SHOT (fan of 3, lightning element, auto-casts every 10s)"
    }
  },
  {
    "name": "Swarm Carapace",
    "rarity": "Set",
    "type": "Shield",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Armor +10% (fixed)",
    "rollRanges": "Ironclad: 23–28%; Toxic: Presence (mechanic on); Vampiric: 25–30%; Sturdy: +1 (fixed); Fleet: 23–28%",
    "effect": "effect key `carapaceshot` · pattern single · cooldown 600f / 10s",
    "desc": "CARAPACE SHOT (single projectile, physical element, auto-casts every 10s). Traits: Ironclad (iron), Toxic (venom), Vampiric (vamp), Sturdy (sturdy), Fleet (fleet).",
    "lore": "Woven from a thousand wings. Each one carried a message.",
    "id": "set_swarm_carapace",
    "traits": [
      "iron",
      "venom",
      "vamp",
      "sturdy",
      "fleet"
    ],
    "specialSpell": {
      "name": "CARAPACE SHOT",
      "key": "carapaceshot",
      "pattern": "single",
      "cooldown": "600f / 10s",
      "desc": "CARAPACE SHOT (single projectile, physical element, auto-casts every 10s)"
    }
  },
  {
    "name": "Tempest Aegis",
    "rarity": "Set",
    "type": "Shield",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Armor +10% (fixed)",
    "rollRanges": "Ironclad: 23–28%; Sturdy: +1 (fixed); Haste: 30–35%; Fleet: 23–28%; Magic Find: 35–55 MF points",
    "effect": "effect key `stormshot` · pattern single · cooldown 600f / 10s",
    "desc": "STORM SHOT (single projectile, lightning element, auto-casts every 10s). Traits: Ironclad (iron), Sturdy (sturdy), Haste (haste), Fleet (fleet), Magic Find (lucky).",
    "lore": "The rest between movements. Silence, armored.",
    "id": "set_tempest_aegis",
    "traits": [
      "iron",
      "sturdy",
      "haste",
      "fleet",
      "lucky"
    ],
    "specialSpell": {
      "name": "STORM SHOT",
      "key": "stormshot",
      "pattern": "single",
      "cooldown": "600f / 10s",
      "desc": "STORM SHOT (single projectile, lightning element, auto-casts every 10s)"
    }
  },
  {
    "name": "Thunder Shield",
    "rarity": "Set",
    "type": "Shield",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Armor +10% (fixed)",
    "rollRanges": "Ironclad: 23–28%; Sturdy: +1 (fixed); Swift: 23–28%; Fleet: 23–28%; Magic Find: 35–55 MF points",
    "effect": "effect key `thundershot` · pattern fan x3 · cooldown 600f / 10s",
    "desc": "THUNDER SHOT (fan of 3, lightning element, auto-casts every 10s). Traits: Ironclad (iron), Sturdy (sturdy), Swift (swift), Fleet (fleet), Magic Find (lucky).",
    "lore": "It rings when struck. The wardens used it as an alarm.",
    "id": "set_thunder_shield",
    "traits": [
      "iron",
      "sturdy",
      "swift",
      "fleet",
      "lucky"
    ],
    "specialSpell": {
      "name": "THUNDER SHOT",
      "key": "thundershot",
      "pattern": "fan x3",
      "cooldown": "600f / 10s",
      "desc": "THUNDER SHOT (fan of 3, lightning element, auto-casts every 10s)"
    }
  },
  {
    "name": "Void Aegis",
    "rarity": "Set",
    "type": "Shield",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Armor +10% (fixed)",
    "rollRanges": "Vampiric: 25–30%; Ironclad: 23–28%; Sturdy: +1 (fixed); Fleet: 23–28%; Seeking: 35–40%",
    "effect": "effect key `voidshot` · pattern single · cooldown 600f / 10s",
    "desc": "VOID SHOT (single projectile, void element, auto-casts every 10s). Traits: Vampiric (vamp), Ironclad (iron), Sturdy (sturdy), Fleet (fleet), Seeking (seek).",
    "lore": "It hungers, quietly. Like an audience.",
    "id": "set_void_aegis",
    "traits": [
      "vamp",
      "iron",
      "sturdy",
      "fleet",
      "seek"
    ],
    "specialSpell": {
      "name": "VOID SHOT",
      "key": "voidshot",
      "pattern": "single",
      "cooldown": "600f / 10s",
      "desc": "VOID SHOT (single projectile, void element, auto-casts every 10s)"
    }
  },
  {
    "name": "Dragon Lance",
    "rarity": "Set",
    "type": "Spear",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Pierce +1 (fixed)",
    "rollRanges": "Magic Find: 35–55 MF points; Swift: 23–28%; Piercing: +1 (fixed); Heavy: 30–35%; Treasure: 30–50 MF points",
    "effect": "effect key `dragonlance` · pattern piercing · cooldown 600f / 10s",
    "desc": "DRAGON LANCE (piercing projectile, fire element, auto-casts every 10s). Traits: Magic Find (lucky), Swift (swift), Piercing (pierce), Heavy (heavy), Treasure (greedy).",
    "lore": "The last dragon's tooth, made into a lance.",
    "id": "set_dragon_lance",
    "traits": [
      "lucky",
      "swift",
      "pierce",
      "heavy",
      "greedy"
    ],
    "specialSpell": {
      "name": "DRAGON LANCE",
      "key": "dragonlance",
      "pattern": "piercing",
      "cooldown": "600f / 10s",
      "desc": "DRAGON LANCE (piercing projectile, fire element, auto-casts every 10s)"
    }
  },
  {
    "name": "Storm Staff",
    "rarity": "Set",
    "type": "Staff",
    "slot": "hand",
    "element": "physical",
    "baseStat": "AoE Size +10% (fixed)",
    "rollRanges": "Heavy: 30–35%; Seeking: 35–40%; Haste: 30–35%; Quick: 23–28%; Swift: 23–28%",
    "effect": "effect key `stormblast` · pattern single · cooldown 600f / 10s",
    "desc": "STORM BLAST (single projectile, lightning element, auto-casts every 10s). Traits: Heavy (heavy), Seeking (seek), Haste (haste), Quick (quick), Swift (swift).",
    "lore": "The storm's own walking stick. It walks alone now.",
    "id": "set_storm_staff",
    "traits": [
      "heavy",
      "seek",
      "haste",
      "quick",
      "swift"
    ],
    "specialSpell": {
      "name": "STORM BLAST",
      "key": "stormblast",
      "pattern": "single",
      "cooldown": "600f / 10s",
      "desc": "STORM BLAST (single projectile, lightning element, auto-casts every 10s)"
    }
  },
  {
    "name": "Aegis Blade",
    "rarity": "Set",
    "type": "Sword",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Bullet Speed +10% (fixed)",
    "rollRanges": "Ironclad: 23–28%; Fleet: 23–28%; Swift: 23–28%; Sturdy: +1 (fixed); Piercing: +1 (fixed)",
    "effect": "effect key `aegisslash` · pattern single · cooldown 600f / 10s",
    "desc": "AEGIS SLASH (single projectile, physical element, auto-casts every 10s). Traits: Ironclad (iron), Fleet (fleet), Swift (swift), Sturdy (sturdy), Piercing (pierce).",
    "lore": "Forged from shield-metal. Defense, given an edge.",
    "id": "set_aegis_blade",
    "traits": [
      "iron",
      "fleet",
      "swift",
      "sturdy",
      "pierce"
    ],
    "specialSpell": {
      "name": "AEGIS SLASH",
      "key": "aegisslash",
      "pattern": "single",
      "cooldown": "600f / 10s",
      "desc": "AEGIS SLASH (single projectile, physical element, auto-casts every 10s)"
    }
  },
  {
    "name": "Cinder Blade",
    "rarity": "Set",
    "type": "Sword",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Bullet Speed +10% (fixed)",
    "rollRanges": "Ember: 60–70 frames; Swift: 23–28%; Quick: 23–28%; Heavy: 30–35%; Ignite: 60–70 frames",
    "effect": "effect key `cinderslash` · pattern single · cooldown 600f / 10s",
    "desc": "CINDER SLASH (single projectile, fire element, auto-casts every 10s). Traits: Ember (fireA), Swift (swift), Quick (quick), Heavy (heavy), Ignite (fireB).",
    "lore": "Quenched in Lina Reverse's tears. She cried forward.",
    "id": "set_cinder_blade",
    "traits": [
      "fireA",
      "swift",
      "quick",
      "heavy",
      "fireB"
    ],
    "specialSpell": {
      "name": "CINDER SLASH",
      "key": "cinderslash",
      "pattern": "single",
      "cooldown": "600f / 10s",
      "desc": "CINDER SLASH (single projectile, fire element, auto-casts every 10s)"
    }
  },
  {
    "name": "Crown Blade",
    "rarity": "Set",
    "type": "Sword",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Bullet Speed +10% (fixed)",
    "rollRanges": "Magic Find: 35–55 MF points; Ironclad: 23–28%; Treasure: 30–50 MF points; Swift: 23–28%; Piercing: +1 (fixed)",
    "effect": "effect key `crownslash` · pattern single · cooldown 600f / 10s",
    "desc": "CROWN SLASH (single projectile, physical element, auto-casts every 10s). Traits: Magic Find (lucky), Ironclad (iron), Treasure (greedy), Swift (swift), Piercing (pierce).",
    "lore": "A blade fit for a king. The queen used it to cut cake.",
    "id": "set_crown_blade",
    "traits": [
      "lucky",
      "iron",
      "greedy",
      "swift",
      "pierce"
    ],
    "specialSpell": {
      "name": "CROWN SLASH",
      "key": "crownslash",
      "pattern": "single",
      "cooldown": "600f / 10s",
      "desc": "CROWN SLASH (single projectile, physical element, auto-casts every 10s)"
    }
  },
  {
    "name": "Frostbound Blade",
    "rarity": "Set",
    "type": "Sword",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Bullet Speed +10% (fixed)",
    "rollRanges": "Glacial: 60–70 frames; Swift: 23–28%; Ironclad: 23–28%; Quickening: 20–25%; Piercing: +1 (fixed)",
    "effect": "effect key `frostslash` · pattern single · cooldown 600f / 10s",
    "desc": "FROST SLASH (single projectile, ice element, auto-casts every 10s). Traits: Glacial (frostB), Swift (swift), Ironclad (iron), Quickening (cdr), Piercing (pierce).",
    "lore": "Frostbite's apology. It never melts.",
    "id": "set_frostbound_blade",
    "traits": [
      "frostB",
      "swift",
      "iron",
      "cdr",
      "pierce"
    ],
    "specialSpell": {
      "name": "FROST SLASH",
      "key": "frostslash",
      "pattern": "single",
      "cooldown": "600f / 10s",
      "desc": "FROST SLASH (single projectile, ice element, auto-casts every 10s)"
    }
  },
  {
    "name": "Tempest Blade",
    "rarity": "Set",
    "type": "Sword",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Bullet Speed +10% (fixed)",
    "rollRanges": "Swift: 23–28%; Fleet: 23–28%; Haste: 30–35%; Quick: 23–28%; Voltaic: Presence (mechanic on)",
    "effect": "effect key `tempestslash` · pattern single · cooldown 600f / 10s",
    "desc": "TEMPEST SLASH (single projectile, lightning element, auto-casts every 10s). Traits: Swift (swift), Fleet (fleet), Haste (haste), Quick (quick), Voltaic (shock).",
    "lore": "The Conductor's downbeat. Every storm starts here.",
    "id": "set_tempest_blade",
    "traits": [
      "swift",
      "fleet",
      "haste",
      "quick",
      "shock"
    ],
    "specialSpell": {
      "name": "TEMPEST SLASH",
      "key": "tempestslash",
      "pattern": "single",
      "cooldown": "600f / 10s",
      "desc": "TEMPEST SLASH (single projectile, lightning element, auto-casts every 10s)"
    }
  },
  {
    "name": "Void Blade",
    "rarity": "Set",
    "type": "Sword",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Bullet Speed +10% (fixed)",
    "rollRanges": "Vampiric: 25–30%; Fleet: 23–28%; Null: Presence (mechanic on); Quick: 23–28%; Piercing: +1 (fixed)",
    "effect": "effect key `voidslash` · pattern single · cooldown 600f / 10s",
    "desc": "VOID SLASH (single projectile, void element, auto-casts every 10s). Traits: Vampiric (vamp), Fleet (fleet), Null (voidt), Quick (quick), Piercing (pierce).",
    "lore": "The Jester's punchline. You won't get it.",
    "id": "set_void_blade",
    "traits": [
      "vamp",
      "fleet",
      "voidt",
      "quick",
      "pierce"
    ],
    "specialSpell": {
      "name": "VOID SLASH",
      "key": "voidslash",
      "pattern": "single",
      "cooldown": "600f / 10s",
      "desc": "VOID SLASH (single projectile, void element, auto-casts every 10s)"
    }
  },
  {
    "name": "Star Wand",
    "rarity": "Set",
    "type": "Wand",
    "slot": "hand",
    "element": "physical",
    "baseStat": "Homing +10% (fixed)",
    "rollRanges": "Seeking: 35–40%; Swift: 23–28%; Haste: 30–35%; Quick: 23–28%; Magic Find: 35–55 MF points",
    "effect": "effect key `starbolt` · pattern single · cooldown 600f / 10s",
    "desc": "STAR BOLT (single projectile, physical element, auto-casts every 10s). Traits: Seeking (seek), Swift (swift), Haste (haste), Quick (quick), Magic Find (lucky).",
    "lore": "Starweaver's own wand. It hums with starlight.",
    "id": "set_star_wand",
    "traits": [
      "seek",
      "swift",
      "haste",
      "quick",
      "lucky"
    ],
    "specialSpell": {
      "name": "STAR BOLT",
      "key": "starbolt",
      "pattern": "single",
      "cooldown": "600f / 10s",
      "desc": "STAR BOLT (single projectile, physical element, auto-casts every 10s)"
    }
  }
];

export function rollItemStats(item, customRng = Math.random) {
  if (!item) return null;
  const isMythic = item.rarity === 'Mythic';
  const isSet = item.rarity === 'Set';
  const rolledTraits = {};
  let totalRollable = 0;
  let perfectCount = 0;

  for (const traitKey of (item.traits || [])) {
    const meta = DIABLO2_TRAITS_METADATA[traitKey];
    if (!meta) continue;

    if (meta.fixed !== undefined) {
      rolledTraits[traitKey] = meta.fixed;
      continue;
    }
    if (meta.presence) {
      rolledTraits[traitKey] = 1;
      continue;
    }
    if (meta.uniqueFixed !== undefined) {
      rolledTraits[traitKey] = isMythic ? meta.mythicFixed : (isSet ? meta.setFixed : meta.uniqueFixed);
      continue;
    }

    const min = isMythic ? meta.mythicMin : (isSet ? meta.setMin : meta.uniqueMin);
    const max = isMythic ? meta.mythicMax : (isSet ? meta.setMax : meta.uniqueMax);
    if (min !== undefined && max !== undefined) {
      totalRollable++;
      const val = min + Math.floor(customRng() * (max - min + 1));
      rolledTraits[traitKey] = val;
      if (val === max) perfectCount++;
    }
  }

  const isPerfect = totalRollable > 0 && perfectCount === totalRollable;

  return {
    ...item,
    rolledTraits,
    isPerfect,
    rolledAt: Date.now()
  };
}
