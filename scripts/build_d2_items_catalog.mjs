import fs from 'fs';

const sourcePath = 'public/assets/aistudio/items-affix-system_aa52f882.md';
const text = fs.readFileSync(sourcePath, 'utf8').replace(/\r/g, '');

// ============================================================================
// 1. AUTHORITATIVE 59-AFFIX POOL (34 PREFIXES / 25 SUFFIXES, NO BLOODBATH)
//    `bloodgain` removed per Kyle's direction; `goldfind` (Gold Find %) added
//    to anchor Diablo 2 resell-for-gold itemization at an exact 59-affix pool.
// ============================================================================
const AFFIX_POOL_59 = {
  // ── 34 PREFIXES (OFFENSE, SCALING, PROJECTILE GEOMETRY, MECHANICS) ───────
  edmg:      { key: 'edmg',      name: 'Enhanced Damage',        stat: 'Weapon Damage %',     side: 'Prefix', group: 'damage%',       slots: ['Weapon'],           lock: null,           unit: '%',   magicMin: 15, magicMax: 30, rareMin: 30, rareMax: 50, uniqueMin: 50, uniqueMax: 75, mythicMin: 75, mythicMax: 105, setMin: 75, setMax: 105, d2Prefix: 'Brutal',     tiers: ['Jagged', 'Deadly', 'Vicious', 'Brutal', 'Massive'], desc: '+% weapon damage.' },
  flatdmg:   { key: 'flatdmg',   name: 'Flat Damage',            stat: 'Flat Damage',         side: 'Prefix', group: 'flatdamage',    slots: ['Weapon'],           lock: null,           unit: '',    magicMin: 1,  magicMax: 2,  rareMin: 2,  rareMax: 3,  uniqueMin: 3,  uniqueMax: 5,  mythicMin: 5,  mythicMax: 7,   setMin: 5,  setMax: 7,   d2Prefix: 'Cruel',      desc: 'Adds flat damage to every hit before % multipliers.' },
  flatele:   { key: 'flatele',   name: 'Flat Elemental Damage',  stat: 'Flat Elem Dmg',       side: 'Prefix', group: 'flatelemental', slots: ['Weapon'],           lock: 'item_element', unit: '',    magicMin: 1,  magicMax: 3,  rareMin: 2,  rareMax: 4,  uniqueMin: 3,  uniqueMax: 6,  mythicMin: 5,  mythicMax: 8,   setMin: 5,  setMax: 8,   d2Prefix: 'Elemental',  desc: 'Adds flat elemental damage per hit matching item element.' },
  eledmg:    { key: 'eledmg',    name: 'Elemental Damage %',     stat: 'Elemental Damage %',  side: 'Prefix', group: 'elemental%',    slots: ['Weapon', 'Charm'],  lock: 'item_element', unit: '%',   magicMin: 8,  magicMax: 13, rareMin: 13, rareMax: 18, uniqueMin: 18, uniqueMax: 25, mythicMin: 25, mythicMax: 32,  setMin: 25, setMax: 32,  d2Prefix: 'Runic',      desc: '+% damage of item element.' },
  precise:   { key: 'precise',   name: 'Crit Chance',            stat: 'Crit Chance',         side: 'Prefix', group: 'critchance',    slots: ['Weapon', 'Charm'],  lock: null,           unit: '%',   magicMin: 8,  magicMax: 12, rareMin: 12, rareMax: 18, uniqueMin: 20, uniqueMax: 25, mythicMin: 25, mythicMax: 30,  setMin: 25, setMax: 30,  d2Prefix: 'Precise',    cap: 75, desc: 'Chance to crit (cap 75%).' },
  critdmg:   { key: 'critdmg',   name: 'Crit Damage',            stat: 'Crit Damage %',       side: 'Prefix', group: 'critdamage',    slots: ['Weapon', 'Charm'],  lock: null,           unit: '%',   magicMin: 10, magicMax: 20, rareMin: 20, rareMax: 30, uniqueMin: 30, uniqueMax: 45, mythicMin: 45, mythicMax: 60,  setMin: 45, setMax: 60,  d2Prefix: 'Merciless',  desc: '+% crit damage (crits start at 2x; uncapped).' },
  crush:     { key: 'crush',     name: 'Crushing Blow',          stat: 'Crushing Blow %',     side: 'Prefix', group: 'crushing',      slots: ['Weapon'],           lock: null,           unit: '%',   magicMin: 3,  magicMax: 5,  rareMin: 5,  rareMax: 8,  uniqueMin: 8,  uniqueMax: 12, mythicMin: 12, mythicMax: 16,  setMin: 12, setMax: 16,  d2Prefix: 'Crushing',   desc: 'Chance on hit to remove % of enemy current HP.' },
  deadly:    { key: 'deadly',    name: 'Deadly Strike',          stat: 'Deadly Strike %',     side: 'Prefix', group: 'deadly',        slots: ['Weapon'],           lock: null,           unit: '%',   magicMin: 5,  magicMax: 8,  rareMin: 8,  rareMax: 12, uniqueMin: 12, uniqueMax: 18, mythicMin: 18, mythicMax: 25,  setMin: 18, setMax: 25,  d2Prefix: 'Lethal',     desc: 'Chance for 2x damage; rolls separately from crit.' },
  wounds:    { key: 'wounds',    name: 'Open Wounds',            stat: 'Bleed Chance %',      side: 'Prefix', group: 'bleed',         slots: ['Weapon'],           lock: null,           unit: '%',   magicMin: 8,  magicMax: 12, rareMin: 12, rareMax: 18, uniqueMin: 18, uniqueMax: 25, mythicMin: 25, mythicMax: 32,  setMin: 25, setMax: 32,  d2Prefix: 'Serrated',   desc: 'Chance to inflict armor-ignoring bleed DoT.' },
  swift:     { key: 'swift',     name: 'Fire Rate',              stat: 'Fire Rate %',         side: 'Prefix', group: 'firerate',      slots: ['Weapon', 'Charm'],  lock: null,           unit: '%',   magicMin: 8,  magicMax: 13, rareMin: 13, rareMax: 18, uniqueMin: 18, uniqueMax: 23, mythicMin: 23, mythicMax: 28,  setMin: 23, setMax: 28,  d2Prefix: 'Rapid',      desc: '+Fire rate on all shots (drop skills + weapons).' },
  pierce:    { key: 'pierce',    name: 'Pierce',                 stat: 'Pierce',              side: 'Prefix', group: 'pierce',        slots: ['Weapon'],           lock: null,           unit: '',    fixed: 1, d2Prefix: 'Piercing', desc: 'Shots pass through +1 additional enemy.' },
  heavy:     { key: 'heavy',     name: 'AoE Size',               stat: 'AoE Size %',          side: 'Prefix', group: 'aoe',           slots: ['Weapon', 'Charm'],  lock: null,           unit: '%',   magicMin: 12, magicMax: 18, rareMin: 18, rareMax: 24, uniqueMin: 25, uniqueMax: 30, mythicMin: 30, mythicMax: 35,  setMin: 30, setMax: 35,  d2Prefix: 'Colossal',   desc: '+Area of effect radius.' },
  quick:     { key: 'quick',     name: 'Projectile Speed',       stat: 'Projectile Speed %',  side: 'Prefix', group: 'projspeed',     slots: ['Weapon', 'Charm'],  lock: null,           unit: '%',   magicMin: 8,  magicMax: 13, rareMin: 13, rareMax: 18, uniqueMin: 18, uniqueMax: 23, mythicMin: 23, mythicMax: 28,  setMin: 23, setMax: 28,  d2Prefix: 'Velocity',   desc: '+Projectile velocity.' },
  projsize:  { key: 'projsize',  name: 'Projectile Size',        stat: 'Projectile Size %',   side: 'Prefix', group: 'projsize',      slots: ['Weapon'],           lock: null,           unit: '%',   magicMin: 10, magicMax: 15, rareMin: 15, rareMax: 22, uniqueMin: 22, uniqueMax: 30, mythicMin: 30, mythicMax: 40,  setMin: 30, setMax: 40,  d2Prefix: 'Broad',      desc: 'Larger projectiles for wider hit coverage.' },
  projrange: { key: 'projrange', name: 'Projectile Range',       stat: 'Projectile Range %',  side: 'Prefix', group: 'projrange',     slots: ['Weapon'],           lock: null,           unit: '%',   magicMin: 10, magicMax: 15, rareMin: 15, rareMax: 20, uniqueMin: 20, uniqueMax: 28, mythicMin: 28, mythicMax: 36,  setMin: 28, setMax: 36,  d2Prefix: 'Far-Sight',  desc: 'Projectiles travel farther before expiring.' },
  bounce:    { key: 'bounce',    name: 'Bounce',                 stat: 'Bounce',              side: 'Prefix', group: 'bounce',        slots: ['Weapon'],           lock: null,           unit: '',    fixed: 1, d2Prefix: 'Ricochet', desc: 'Projectile bounces to +1 nearby enemy on hit.' },
  skilllvl:  { key: 'skilllvl',  name: '+Element Skill Levels',  stat: '+Element Skills',     side: 'Prefix', group: 'skilllevels',   slots: ['Weapon', 'Charm'],  lock: 'item_element', unit: ' lvl', magicMin: 1, magicMax: 1, rareMin: 1, rareMax: 1, uniqueMin: 1, uniqueMax: 1, mythicMin: 1, mythicMax: 2, setMin: 1, setMax: 2, d2Prefix: 'Archmage', desc: '+Levels to skills of the item element.' },
  droplvl:   { key: 'droplvl',   name: '+Drop Skill Levels',     stat: '+Drop Skills',        side: 'Prefix', group: 'droplevels',    slots: ['Weapon', 'Charm'],  lock: null,           unit: ' lvl', magicMin: 1, magicMax: 1, rareMin: 1, rareMax: 1, uniqueMin: 1, uniqueMax: 1, mythicMin: 1, mythicMax: 2, setMin: 1, setMax: 2, d2Prefix: 'Mastery',  desc: '+Levels to all drop skills.' },
  sigdmg:    { key: 'sigdmg',    name: 'Signature Damage %',     stat: 'Signature Dmg %',     side: 'Prefix', group: 'sigdamage',     slots: ['Weapon', 'Shield', 'Charm'], lock: null,  unit: '%',   magicMin: 10, magicMax: 15, rareMin: 15, rareMax: 22, uniqueMin: 22, uniqueMax: 30, mythicMin: 30, mythicMax: 40,  setMin: 30, setMax: 40,  d2Prefix: 'Fabled',     desc: '+% damage on the item signature spell.' },
  bossdmg:   { key: 'bossdmg',   name: 'Elite/Boss Damage %',    stat: 'Boss Damage %',       side: 'Prefix', group: 'bossdamage',    slots: ['Weapon'],           lock: null,           unit: '%',   magicMin: 8,  magicMax: 12, rareMin: 12, rareMax: 18, uniqueMin: 18, uniqueMax: 25, mythicMin: 25, mythicMax: 35,  setMin: 25, setMax: 35,  d2Prefix: 'Slayer',     desc: '+% damage against elites and bosses.' },
  execute:   { key: 'execute',   name: 'Execute Damage %',       stat: 'Execute Dmg %',       side: 'Prefix', group: 'posture',       slots: ['Weapon'],           lock: null,           unit: '%',   magicMin: 10, magicMax: 15, rareMin: 15, rareMax: 20, uniqueMin: 20, uniqueMax: 28, mythicMin: 28, mythicMax: 36,  setMin: 28, setMax: 36,  d2Prefix: 'Reaping',    desc: '+% damage to low-health enemies.' },
  opener:    { key: 'opener',    name: 'Opening Damage %',       stat: 'Opening Dmg %',       side: 'Prefix', group: 'posture',       slots: ['Weapon'],           lock: null,           unit: '%',   magicMin: 10, magicMax: 15, rareMin: 15, rareMax: 20, uniqueMin: 20, uniqueMax: 28, mythicMin: 28, mythicMax: 36,  setMin: 28, setMax: 36,  d2Prefix: 'Ambush',     desc: '+% damage to full-health enemies.' },
  ailment:   { key: 'ailment',   name: 'Ailment Magnitude %',    stat: 'Ailment Power %',     side: 'Prefix', group: 'ailment',       slots: ['Weapon', 'Charm'],  lock: 'item_element', unit: '%',   magicMin: 10, magicMax: 15, rareMin: 15, rareMax: 22, uniqueMin: 22, uniqueMax: 30, mythicMin: 30, mythicMax: 40,  setMin: 30, setMax: 40,  d2Prefix: 'Blighted',   desc: 'Stronger burn, chill, shock, poison, or void ailments.' },
  pen:       { key: 'pen',       name: 'Elemental Penetration %',stat: 'Elem Penetration %',  side: 'Prefix', group: 'penetration',   slots: ['Weapon', 'Charm'],  lock: 'item_element', unit: '%',   magicMin: 5,  magicMax: 8,  rareMin: 8,  rareMax: 12, uniqueMin: 12, uniqueMax: 18, mythicMin: 18, mythicMax: 25,  setMin: 18, setMax: 25,  d2Prefix: 'Searing',    desc: 'Ignores enemy resistance to item element.' },
  knockback: { key: 'knockback', name: 'Knockback',              stat: 'Knockback',           side: 'Prefix', group: 'control',       slots: ['Weapon'],           lock: null,           unit: '',    magicMin: 4,  magicMax: 6,  rareMin: 6,  rareMax: 9,  uniqueMin: 9,  uniqueMax: 13, mythicMin: 13, mythicMax: 18,  setMin: 13, setMax: 18,  d2Prefix: 'Heavy',      desc: 'Hits push enemies backward.' },
  stun:      { key: 'stun',      name: 'Stun Chance',            stat: 'Stun Chance %',       side: 'Prefix', group: 'control',       slots: ['Weapon'],           lock: null,           unit: '%',   magicMin: 3,  magicMax: 5,  rareMin: 5,  rareMax: 7,  uniqueMin: 7,  uniqueMax: 10, mythicMin: 10, mythicMax: 14,  setMin: 10, setMax: 14,  d2Prefix: 'Concussive', desc: 'Chance to stun enemies on hit.' },
  slowhit:   { key: 'slowhit',   name: 'Slow on Hit %',          stat: 'Slow on Hit %',       side: 'Prefix', group: 'slow',          slots: ['Weapon'],           lock: null,           unit: '%',   magicMin: 8,  magicMax: 12, rareMin: 12, rareMax: 16, uniqueMin: 16, uniqueMax: 22, mythicMin: 22, mythicMax: 28,  setMin: 22, setMax: 28,  d2Prefix: 'Snaring',    desc: 'Hits slow enemy movement speed.' },
  fireA:     { key: 'fireA',     name: 'Ember',                  stat: 'Fire Patch',          side: 'Prefix', group: 'mechanic',      slots: ['Weapon', 'Charm'],  lock: 'fire',         unit: 'f',   magicMin: 25, magicMax: 35, rareMin: 35, rareMax: 45, uniqueMin: 50, uniqueMax: 60, mythicMin: 60, mythicMax: 70,  setMin: 60, setMax: 70,  d2Prefix: 'Cinder',     desc: 'Fire Patch left on kill (burn/slow duration).' },
  fireB:     { key: 'fireB',     name: 'Ignite',                 stat: 'Ignite Spread',       side: 'Prefix', group: 'mechanic',      slots: ['Weapon', 'Charm'],  lock: 'fire',         unit: 'f',   magicMin: 25, magicMax: 35, rareMin: 35, rareMax: 45, uniqueMin: 50, uniqueMax: 60, mythicMin: 60, mythicMax: 70,  setMin: 60, setMax: 70,  d2Prefix: 'Blazing',    desc: 'Ignite spreads to nearby enemies (duration).' },
  frostA:    { key: 'frostA',    name: 'Brittle',                stat: 'Frost Vulnerability', side: 'Prefix', group: 'mechanic',      slots: ['Weapon', 'Charm'],  lock: 'ice',          unit: 'f',   magicMin: 25, magicMax: 35, rareMin: 35, rareMax: 45, uniqueMin: 50, uniqueMax: 60, mythicMin: 60, mythicMax: 70,  setMin: 60, setMax: 70,  d2Prefix: 'Rime',       desc: 'Chilled enemies take increased damage (duration).' },
  frostB:    { key: 'frostB',    name: 'Glacial',                stat: 'Deep Freeze',         side: 'Prefix', group: 'mechanic',      slots: ['Weapon', 'Charm'],  lock: 'ice',          unit: 'f',   magicMin: 25, magicMax: 35, rareMin: 35, rareMax: 45, uniqueMin: 50, uniqueMax: 60, mythicMin: 60, mythicMax: 70,  setMin: 60, setMax: 70,  d2Prefix: 'Glacial',    desc: 'Deep Freeze immobilizes enemies (duration).' },
  shock:     { key: 'shock',     name: 'Voltaic',                stat: 'Lightning Overload',  side: 'Prefix', group: 'mechanic',      slots: ['Weapon', 'Charm'],  lock: 'lightning',    unit: '',    presence: true, d2Prefix: 'Voltaic', desc: 'Static Charge + Overload lightning mechanic.' },
  voidt:     { key: 'voidt',     name: 'Null',                   stat: 'Void Singularity',    side: 'Prefix', group: 'mechanic',      slots: ['Weapon', 'Charm'],  lock: 'void',         unit: '',    presence: true, d2Prefix: 'Null',    desc: 'Mini Singularity + Rift void mechanic.' },
  venom:     { key: 'venom',     name: 'Toxic',                  stat: 'Venom Cloud',         side: 'Prefix', group: 'mechanic',      slots: ['Weapon', 'Charm'],  lock: 'poison',       unit: '',    presence: true, d2Prefix: 'Venomous',desc: 'Venom Stacks + Toxic Cloud + Slow poison mechanic.' },

  // ── 25 SUFFIXES (DEFENSE, SUSTAIN, MOBILITY, UTILITY, POSTURE) ───────────
  sturdy:     { key: 'sturdy',     name: 'Max HP',                stat: 'Max HP',              side: 'Suffix', group: 'maxhp',         slots: ['Weapon', 'Shield', 'Charm'], lock: null,          unit: ' HP', magicMin: 1,    magicMax: 1,    rareMin: 1,    rareMax: 2,    uniqueMin: 2,    uniqueMax: 3,    mythicMin: 3,    mythicMax: 4,    setMin: 3,    setMax: 4,    d2Suffix: 'of the Titan',    desc: '+Max HP.' },
  iron:       { key: 'iron',       name: 'Armor %',               stat: 'Armor %',             side: 'Suffix', group: 'armor',         slots: ['Weapon', 'Shield', 'Charm'], lock: null,          unit: '%',   magicMin: 8,    magicMax: 13,   rareMin: 13,   rareMax: 18,   uniqueMin: 18,   uniqueMax: 23,   mythicMin: 23,   mythicMax: 28,   setMin: 23,   setMax: 28,   d2Suffix: 'of Protection',   desc: 'Reduces incoming damage.' },
  res:        { key: 'res',        name: 'Elemental Resistance %',stat: 'Elem Resistance %',   side: 'Suffix', group: 'resistance',    slots: ['Weapon', 'Shield', 'Charm'], lock: 'one_element', unit: '%',   magicMin: 8,    magicMax: 12,   rareMin: 12,   rareMax: 18,   uniqueMin: 18,   uniqueMax: 25,   mythicMin: 25,   mythicMax: 32,   setMin: 25,   setMax: 32,   d2Suffix: 'of Warding',      desc: 'Reduces damage taken from one element.' },
  flatred:    { key: 'flatred',    name: 'Flat Damage Reduction', stat: 'Flat Dmg Reduction',  side: 'Suffix', group: 'flatred',       slots: ['Weapon', 'Shield', 'Charm'], lock: null,          unit: '',    magicMin: 1,    magicMax: 1,    rareMin: 1,    rareMax: 2,    uniqueMin: 2,    uniqueMax: 3,    mythicMin: 3,    mythicMax: 4,    setMin: 3,    setMax: 4,    d2Suffix: 'of Deflection',   desc: 'Reduces every hit taken by a flat amount.' },
  vamp:       { key: 'vamp',       name: 'Life Steal %',          stat: 'Life Steal %',        side: 'Suffix', group: 'lifesteal',     slots: ['Weapon', 'Charm'],           lock: null,          unit: '%',   magicMin: 6,    magicMax: 10,   rareMin: 10,   rareMax: 15,   uniqueMin: 20,   uniqueMax: 25,   mythicMin: 25,   mythicMax: 30,   setMin: 25,   setMax: 30,   d2Suffix: 'of the Leech',    desc: 'Heals a fraction of damage dealt.' },
  loh:        { key: 'loh',        name: 'Life on Hit',           stat: 'Life on Hit',         side: 'Suffix', group: 'lifeonhit',     slots: ['Weapon', 'Charm'],           lock: null,          unit: ' HP', magicMin: 1,    magicMax: 1,    rareMin: 1,    rareMax: 2,    uniqueMin: 2,    uniqueMax: 3,    mythicMin: 3,    mythicMax: 4,    setMin: 3,    setMax: 4,    d2Suffix: 'of Siphoning',    desc: 'Flat heal per hit; scales with fire rate.' },
  lok:        { key: 'lok',        name: 'Life on Kill',          stat: 'Life on Kill',        side: 'Suffix', group: 'lifeonkill',    slots: ['Weapon', 'Shield', 'Charm'], lock: null,          unit: ' HP', magicMin: 1,    magicMax: 2,    rareMin: 2,    rareMax: 3,    uniqueMin: 3,    uniqueMax: 4,    mythicMin: 4,    mythicMax: 6,    setMin: 4,    setMax: 6,    d2Suffix: 'of Triumph',      desc: 'Flat heal on every kill.' },
  mend:       { key: 'mend',       name: 'HP Regen',              stat: 'HP Regen /s',         side: 'Suffix', group: 'regen',         slots: ['Weapon', 'Shield', 'Charm'], lock: null,          unit: '/s',  magicMin: 0.05, magicMax: 0.10, rareMin: 0.10, rareMax: 0.15, uniqueMin: 0.15, uniqueMax: 0.25, mythicMin: 0.25, mythicMax: 0.35, setMin: 0.25, setMax: 0.35, step: 0.01, d2Suffix: 'of Regeneration', desc: 'Passive health regeneration per second.' },
  fleet:      { key: 'fleet',      name: 'Move Speed',            stat: 'Move Speed %',        side: 'Suffix', group: 'movespeed',     slots: ['Weapon', 'Shield', 'Charm'], lock: null,          unit: '%',   magicMin: 6,    magicMax: 10,   rareMin: 10,   rareMax: 14,   uniqueMin: 18,   uniqueMax: 23,   mythicMin: 23,   mythicMax: 28,   setMin: 23,   setMax: 28,   d2Suffix: 'of Haste',        desc: '+Movement speed.' },
  dashcdr:    { key: 'dashcdr',    name: 'Dash Cooldown %',       stat: 'Dash CDR %',          side: 'Suffix', group: 'dashcdr',       slots: ['Weapon', 'Shield', 'Charm'], lock: null,          unit: '%',   magicMin: 8,    magicMax: 12,   rareMin: 12,   rareMax: 16,   uniqueMin: 16,   uniqueMax: 22,   mythicMin: 22,   mythicMax: 28,   setMin: 22,   setMax: 28,   d2Suffix: 'of Striding',     desc: 'Dash recharges faster.' },
  dashcharge: { key: 'dashcharge', name: 'Extra Dash Charge',     stat: 'Dash Charges',        side: 'Suffix', group: 'dashcharge',    slots: ['Weapon', 'Shield', 'Charm'], lock: null,          unit: '',    fixed: 1, minRarity: 'Unique', d2Suffix: 'of the Gale', desc: '+1 dash charge (Unique+ chase suffix).' },
  iframe:     { key: 'iframe',     name: 'Dodge Window',          stat: 'Dash I-Frames',       side: 'Suffix', group: 'iframe',        slots: ['Weapon', 'Shield', 'Charm'], lock: null,          unit: 'f',   magicMin: 2,    magicMax: 3,    rareMin: 3,    rareMax: 4,    uniqueMin: 4,    uniqueMax: 6,    mythicMin: 6,    mythicMax: 8,    setMin: 6,    setMax: 8,    d2Suffix: 'of Evasion',      desc: 'Longer invulnerability window per dash (frames).' },
  dodgeproc:  { key: 'dodgeproc',  name: 'On-Dodge Burst %',      stat: 'Dodge Burst %',       side: 'Suffix', group: 'dodgeproc',     slots: ['Weapon', 'Charm'],           lock: null,          unit: '%',   magicMin: 15,   magicMax: 20,   rareMin: 20,   rareMax: 28,   uniqueMin: 28,   uniqueMax: 38,   mythicMin: 38,   mythicMax: 50,   setMin: 38,   setMax: 50,   d2Suffix: 'of Riposte',      desc: 'Brief damage spike after dodging.' },
  cdr:        { key: 'cdr',        name: 'Cooldown Reduction %',  stat: 'Cooldown Red %',      side: 'Suffix', group: 'cdr',           slots: ['Weapon', 'Shield', 'Charm'], lock: null,          unit: '%',   magicMin: 5,    magicMax: 8,    rareMin: 8,    rareMax: 12,   uniqueMin: 15,   uniqueMax: 20,   mythicMin: 20,   mythicMax: 25,   setMin: 20,   setMax: 25,   d2Suffix: 'of Quickening',   cap: 50, desc: 'Reduces sig, drop-skill & weapon cooldowns (cap 50%).' },
  greedy:     { key: 'greedy',     name: 'Magic Find',            stat: 'Magic Find',          side: 'Suffix', group: 'magicfind',     slots: ['Weapon', 'Shield', 'Charm'], lock: null,          unit: ' MF', magicMin: 10,   magicMax: 20,   rareMin: 20,   rareMax: 35,   uniqueMin: 30,   uniqueMax: 50,   mythicMin: 40,   mythicMax: 60,   setMin: 40,   setMax: 60,   d2Suffix: 'of Fortune',      desc: 'Raises rarity quality of loot drops.' },
  goldfind:   { key: 'goldfind',   name: 'Gold Find %',           stat: 'Gold Find %',         side: 'Suffix', group: 'goldfind',      slots: ['Weapon', 'Shield', 'Charm'], lock: null,          unit: '%',   magicMin: 15,   magicMax: 25,   rareMin: 25,   rareMax: 40,   uniqueMin: 40,   uniqueMax: 65,   mythicMin: 65,   mythicMax: 100,  setMin: 65,   setMax: 100,  d2Suffix: 'of Greed',        desc: '+% extra gold from kills and loot sales.' },
  pickup:     { key: 'pickup',     name: 'Pickup Radius %',       stat: 'Pickup Radius %',     side: 'Suffix', group: 'pickup',        slots: ['Weapon', 'Shield', 'Charm'], lock: null,          unit: '%',   magicMin: 15,   magicMax: 25,   rareMin: 25,   rareMax: 40,   uniqueMin: 40,   uniqueMax: 60,   mythicMin: 60,   mythicMax: 85,   setMin: 60,   setMax: 85,   d2Suffix: 'of Magnetism',    desc: 'Vacuums gold and loot drops from farther away.' },
  xp:         { key: 'xp',         name: 'Experience Gain %',     stat: 'XP Gain %',           side: 'Suffix', group: 'xp',            slots: ['Weapon', 'Shield', 'Charm'], lock: null,          unit: '%',   magicMin: 5,    magicMax: 8,    rareMin: 8,    rareMax: 12,   uniqueMin: 12,   uniqueMax: 18,   mythicMin: 18,   mythicMax: 25,   setMin: 18,   setMax: 25,   d2Suffix: 'of Enlightenment',desc: '+% experience gain.' },
  graze:      { key: 'graze',      name: 'Graze Gain %',          stat: 'Graze Charge %',      side: 'Suffix', group: 'graze',         slots: ['Weapon', 'Shield', 'Charm'], lock: null,          unit: '%',   magicMin: 10,   magicMax: 15,   rareMin: 15,   rareMax: 22,   uniqueMin: 22,   uniqueMax: 30,   mythicMin: 30,   mythicMax: 40,   setMin: 30,   setMax: 40,   d2Suffix: 'of the Razor',    desc: 'Enemy shots passing close grant faster skill/meter charge.' },
  barrier:    { key: 'barrier',    name: 'Barrier',               stat: 'Barrier Shield',      side: 'Suffix', group: 'barrier',       slots: ['Weapon', 'Shield', 'Charm'], lock: null,          unit: '',    magicMin: 1,    magicMax: 2,    rareMin: 2,    rareMax: 3,    uniqueMin: 3,    uniqueMax: 4,    mythicMin: 4,    mythicMax: 6,    setMin: 4,    setMax: 6,    d2Suffix: 'of the Bastion',  desc: 'Regenerating shield pool out of combat.' },
  thorns:     { key: 'thorns',     name: 'Thorns %',              stat: 'Thorns %',            side: 'Suffix', group: 'thorns',        slots: ['Shield', 'Charm'],           lock: null,          unit: '%',   magicMin: 10,   magicMax: 15,   rareMin: 15,   rareMax: 22,   uniqueMin: 22,   uniqueMax: 30,   mythicMin: 30,   mythicMax: 40,   setMin: 30,   setMax: 40,   d2Suffix: 'of Thorns',       desc: 'Reflects a portion of damage taken back to attackers.' },
  aura:       { key: 'aura',       name: 'Aura Radius/Power %',   stat: 'Aura Power %',        side: 'Suffix', group: 'aura',          slots: ['Weapon', 'Shield', 'Charm'], lock: null,          unit: '%',   magicMin: 10,   magicMax: 15,   rareMin: 15,   rareMax: 20,   uniqueMin: 20,   uniqueMax: 28,   mythicMin: 28,   mythicMax: 36,   setMin: 28,   setMax: 36,   d2Suffix: 'of Radiance',     desc: 'Expands aura radius and pulse power.' },
  streak:     { key: 'streak',     name: 'Kill Streak Damage %',  stat: 'Kill Streak %',       side: 'Suffix', group: 'streak',        slots: ['Weapon', 'Charm'],           lock: null,          unit: '%',   magicMin: 10,   magicMax: 15,   rareMin: 15,   rareMax: 20,   uniqueMin: 20,   uniqueMax: 28,   mythicMin: 28,   mythicMax: 36,   setMin: 28,   setMax: 36,   d2Suffix: 'of Momentum',     desc: 'Damage stacks per kill; decays when out of kills.' },
  berserk:    { key: 'berserk',    name: 'Berserk Damage %',      stat: 'Low-HP Damage %',     side: 'Suffix', group: 'posture-s',     slots: ['Weapon', 'Charm'],           lock: null,          unit: '%',   magicMin: 10,   magicMax: 15,   rareMin: 15,   rareMax: 20,   uniqueMin: 20,   uniqueMax: 28,   mythicMin: 28,   mythicMax: 36,   setMin: 28,   setMax: 36,   d2Suffix: 'of Fury',         desc: 'Increased damage at low health.' },
  pristine:   { key: 'pristine',   name: 'Pristine Damage %',     stat: 'Full-HP Damage %',    side: 'Suffix', group: 'posture-s',     slots: ['Weapon', 'Charm'],           lock: null,          unit: '%',   magicMin: 10,   magicMax: 15,   rareMin: 15,   rareMax: 20,   uniqueMin: 20,   uniqueMax: 28,   mythicMin: 28,   mythicMax: 36,   setMin: 28,   setMax: 36,   d2Suffix: 'of Perfection',   desc: 'Increased damage at full health.' }
};

if (Object.keys(AFFIX_POOL_59).length !== 59) {
  throw new Error(`Expected 59 affixes, got ${Object.keys(AFFIX_POOL_59).length}`);
}

// ============================================================================
// 2. 9 CANONICAL BASE TYPES (DAMAGE, ATTACK SPEED, ROLLING IMPLICIT)
// ============================================================================
const BASE_TYPES_TABLE = {
  Dagger:   { type: 'Dagger',   itemClass: 'Weapon', slot: 'hand', dmgMin: 5,  dmgMax: 9,  speedMult: 1.30, speedLabel: 'Fast (1.30x)',        baseFrames: 18, implicitKey: 'precise', implicitName: 'Crit Chance',       implicitMin: 5,  implicitMax: 10, implicitUnit: '%',   identity: 'Single-target crit fishing. Lowest base damage, fastest swings.' },
  Sword:    { type: 'Sword',    itemClass: 'Weapon', slot: 'hand', dmgMin: 9,  dmgMax: 15, speedMult: 1.00, speedLabel: 'Medium (1.00x)',      baseFrames: 24, implicitKey: 'edmg',    implicitName: 'Enhanced Damage',   implicitMin: 10, implicitMax: 20, implicitUnit: '%',   identity: 'Balanced all-rounder.' },
  Spear:    { type: 'Spear',    itemClass: 'Weapon', slot: 'hand', dmgMin: 8,  dmgMax: 14, speedMult: 1.00, speedLabel: 'Medium (1.00x)',      baseFrames: 24, implicitKey: 'quick',   implicitName: 'Projectile Speed',  implicitMin: 10, implicitMax: 18, implicitUnit: '%',   identity: 'Reach and velocity.' },
  Crossbow: { type: 'Crossbow', itemClass: 'Weapon', slot: 'hand', dmgMin: 11, dmgMax: 18, speedMult: 0.85, speedLabel: 'Slow-Med (0.85x)',    baseFrames: 28, implicitKey: 'pierce',  implicitName: 'Pierce',            implicitFixed: 1, implicitUnit: '',                  identity: 'Punch through lines. Implicit pierce stacks with affix pierce.' },
  Javelin:  { type: 'Javelin',  itemClass: 'Weapon', slot: 'hand', dmgMin: 8,  dmgMax: 13, speedMult: 1.10, speedLabel: 'Med-Fast (1.10x)',    baseFrames: 22, implicitKey: 'bounce',  implicitName: 'Bounce',            implicitFixed: 1, implicitUnit: '',                  identity: 'Chain through packs.' },
  Wand:     { type: 'Wand',     itemClass: 'Weapon', slot: 'hand', dmgMin: 7,  dmgMax: 12, speedMult: 1.10, speedLabel: 'Med-Fast (1.10x)',    baseFrames: 22, implicitKey: 'sigdmg',  implicitName: 'Signature Damage',  implicitMin: 12, implicitMax: 20, implicitUnit: '%',   identity: 'Signature spell engine.' },
  Staff:    { type: 'Staff',    itemClass: 'Weapon', slot: 'hand', dmgMin: 13, dmgMax: 21, speedMult: 0.70, speedLabel: 'Slow (0.70x)',        baseFrames: 34, implicitKey: 'eledmg',  implicitName: 'Elemental Damage',  implicitMin: 12, implicitMax: 20, implicitUnit: '%',   identity: 'Highest base damage, slowest. Element builds.' },
  Shield:   { type: 'Shield',   itemClass: 'Shield', slot: 'hand', dmgMin: 0,  dmgMax: 0,  speedMult: 0,    speedLabel: 'Defense Base',        baseFrames: 0,  implicitKey: 'iron',    implicitName: 'Armor',             implicitMin: 10, implicitMax: 18, implicitUnit: '%',   identity: 'Defense base. Suffix-leaning pool.' },
  Charm:    { type: 'Charm',    itemClass: 'Charm',  slot: 'neck', dmgMin: 0,  dmgMax: 0,  speedMult: 0,    speedLabel: 'Utility Base',        baseFrames: 0,  implicitKey: 'greedy',  implicitName: 'Magic Find',        implicitMin: 10, implicitMax: 20, implicitUnit: ' MF', identity: 'Utility base. Suffix-leaning pool.' }
};

function formatBaseStatLine(type) {
  const b = BASE_TYPES_TABLE[type] || BASE_TYPES_TABLE.Sword;
  const imp = b.implicitFixed !== undefined
    ? `+${b.implicitFixed} ${b.implicitName}`
    : `+${b.implicitMin}–${b.implicitMax}${b.implicitUnit} ${b.implicitName}`;
  if (b.itemClass === 'Weapon') {
    return `${b.dmgMin}–${b.dmgMax} Dmg (${b.speedMult.toFixed(2)}x) · Implicit: ${imp}`;
  }
  return `${b.speedLabel} · Implicit: ${imp}`;
}

// ============================================================================
// 3. PARSE ALL 233 ITEMS FROM DEC 12-13 SPEC
// ============================================================================
const blocks = text.split(/\n(?=### )/).filter((b) => /^### .+ — (Unique|Mythic|Set)\b/i.test(b));
const items = [];
const usedIds = new Set();

for (const block of blocks) {
  const h = block.match(/^### (.+?) — ([^\n]+)/);
  if (!h) continue;
  const name = h[1].trim();
  const metaParts = h[2].split(/[\u00b7·]/).map((s) => s.trim());
  const rarityRaw = metaParts[0] || 'Unique';
  const rarity = rarityRaw.charAt(0).toUpperCase() + rarityRaw.slice(1).toLowerCase();
  const type = (metaParts[1] || 'Sword').replace(/\s*\(.*\)/, '').trim();
  let slot = (metaParts[2] || 'hand').toLowerCase();
  let element = (metaParts[3] || 'physical').toLowerCase();

  const idLine = (block.match(/^- ID:\s*(.+)$/m) || [, ''])[1];
  const [rawIdPart, rawKeysPart] = idLine.split(/[\u00b7·]/).map((s) => s.trim());
  let id = (rawIdPart || '').replace(/\s+/g, '_').toLowerCase();
  if (!id || usedIds.has(id)) {
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
    id = usedIds.has(slug) ? `${rarity.toLowerCase().slice(0, 4)}_${slug}` : slug;
  }
  usedIds.add(id);

  let traits = (rawKeysPart || '')
    .replace(/^trait keys:\s*/i, '')
    .split(',')
    .map((s) => s.trim())
    .filter((k) => Boolean(AFFIX_POOL_59[k]));

  const legacyBaseStat = ((block.match(/^- Base stat[^:]*:\s*(.+)$/m) || [, ''])[1] || '').trim();
  const effectRaw = ((block.match(/^- Effect:\s*(.+)$/m) || [, ''])[1] || '').trim();
  const descRaw = ((block.match(/^- What it does:\s*(.+)$/m) || [, ''])[1] || '').trim();
  const lore = ((block.match(/^- Lore:\s*(.+)$/m) || [, ''])[1] || '').replace(/^["'\s]+|["'\s]+$/g, '').trim();
  const setMatch = block.match(/^- Set:\s*([A-Z0-9_]+)/m);

  // Determine Set membership from name or Set line
  let setId = setMatch ? setMatch[1].trim() : null;

  // Build Special Spell object & remove homing patterns
  let specialSpell = null;
  if (effectRaw || (descRaw && !descRaw.startsWith('No signature spell'))) {
    let spellName = name.toUpperCase();
    const spNameMatch = effectRaw.match(/spell\s+([^·\n(]+)/i);
    if (spNameMatch && spNameMatch[1].trim().length > 1) {
      spellName = spNameMatch[1].trim();
    } else if (descRaw) {
      const m = descRaw.match(/^([A-Z0-9\s'—–-]+?)(?:\s*\(|\s*:)/);
      if (m && m[1].trim().length > 2) spellName = m[1].trim();
    }
    const effKeyMatch = effectRaw.match(/effect key\s*`?([a-zA-Z0-9_-]+)`?/i);
    const cdMatch = effectRaw.match(/cooldown\s*([^·\n]+)/i);
    const patMatch = effectRaw.match(/pattern\s*([^·\n]+)/i);

    let pattern = patMatch ? patMatch[1].trim() : (effectRaw.includes('when struck') ? 'counter_nova' : 'passive');
    let cleanDesc = descRaw ? descRaw.split('Affixes:')[0].trim().replace(/\.$/, '') : 'Signature item spell';

    // Fix Homing remnants cleanly (no homing anywhere!)
    if (/homingboomerang/i.test(pattern)) {
      pattern = 'boomerang';
      cleanDesc = cleanDesc.replace(/homingboomerang|homing/gi, 'boomerang');
    } else if (/homing/i.test(pattern)) {
      const nLow = name.toLowerCase();
      if (nLow.includes('bow') || nLow.includes('fang') || nLow.includes('heartseeker') || nLow.includes('deadeye')) {
        pattern = 'piercing';
        cleanDesc = cleanDesc.replace(/homing/gi, 'piercing');
      } else if (nLow.includes('storm') || nLow.includes('thunder') || nLow.includes('javelin')) {
        pattern = 'bounce';
        cleanDesc = cleanDesc.replace(/homing/gi, 'ricochet bounce');
      } else {
        pattern = 'arc';
        cleanDesc = cleanDesc.replace(/homing/gi, 'sweeping arc');
      }
    }
    if (name === 'True Aim') {
      pattern = 'piercing';
      cleanDesc = 'TRUE AIM (Passive focus: +35% Projectile Speed, piercing precision bolts)';
    }

    specialSpell = {
      name: spellName,
      key: effKeyMatch ? effKeyMatch[1] : id,
      pattern,
      cooldown: cdMatch ? cdMatch[1].trim() : (effectRaw.includes('every') ? 'auto' : 'passive'),
      desc: cleanDesc
    };
  }

  items.push({
    id,
    name,
    rarity,
    type,
    slot,
    element,
    set: setId,
    baseStat: formatBaseStatLine(type),
    legacyBaseStat,
    traits,
    specialSpell,
    lore
  });
}

// ============================================================================
// 4. SETS DEFINITION (HOMING FIXED ON STARWEAVER & DEADEYE)
// ============================================================================
const SETS_DEFINITION = {
  MOONFANG:    { name: 'Moonfang',    active: true,  bonus2pc: '+15% projectile speed', bonus3pc: 'WEREWOLF (+30% armor, +25% projectile speed, +2 pierce)', items: ['Fang of the Moon', 'Moonstone Collar', 'Pelt of Night'] },
  SUNFIRE:     { name: 'Sunfire',     active: true,  bonus2pc: '+60 pyro',              bonus3pc: 'SUNFIRE FORM (fire always active, +15% AoE, burn stacks)', items: ['Ashen Aegis', 'Cinder Blade', 'Ember Pendant'] },
  FROSTBOUND:  { name: 'Frostbound',  active: true,  bonus2pc: '+60 frost',             bonus3pc: 'ICE FORM (frost always active, +1 max HP, enemies shatter)', items: ['Frostbound Blade', 'Glacial Aegis', "Winter's Heart"] },
  VENOM:       { name: 'Venom',       active: true,  bonus2pc: '+1 pierce',             bonus3pc: 'SWARM FORM (swarm attacks, +25% move speed, poison spreads)', items: ['Swarm Carapace', 'Swarmheart', 'Venomfang'] },
  TEMPEST:     { name: 'Tempest',     active: true,  bonus2pc: '+15% projectile speed', bonus3pc: 'TEMPEST FORM (+20% projectile speed, +15% AoE, chain lightning)', items: ['Tempest Aegis', 'Tempest Blade', 'Tempest Heart'] },
  VOID:        { name: 'Void',        active: true,  bonus2pc: '+1 max HP',             bonus3pc: 'VOID FORM (+10% armor, heal on kill)', items: ['Void Aegis', 'Void Blade', 'Voidheart'] },
  STARWEAVER:  { name: 'Starweaver',  active: false, bonus2pc: '+18% projectile speed', bonus3pc: 'STAR FORM (+1 bounce, +25% projectile speed, +25% crit dmg)', items: ['Star Pendant', 'Star Shield', 'Star Wand'] },
  STORMCALLER: { name: 'Stormcaller', active: false, bonus2pc: '+15% AoE',              bonus3pc: 'STORM FORM (AoE +25%, chain lightning)', items: ['Storm Pendant', 'Storm Shield', 'Storm Staff'] },
  DRAGONLANCE: { name: 'Dragonlance', active: false, bonus2pc: '+1 pierce',             bonus3pc: 'DRAGON FORM (pierce +2)', items: ['Dragon Lance', 'Dragon Pendant', 'Dragon Shield'] },
  THUNDERBOLT: { name: 'Thunderbolt', active: false, bonus2pc: '+15% projectile speed', bonus3pc: 'THUNDER FORM (+30% projectile speed, +15% fire rate)', items: ['Thunder Pendant', 'Thunder Shield', 'Thunderbolt'] },
  DEADEYE:     { name: 'Deadeye',     active: false, bonus2pc: '+15% crit chance',      bonus3pc: 'DEADEYE FORM (+2 pierce, +35% crit damage, +20% projectile speed)', items: ['Deadeye', 'Deadeye Pendant', 'Deadeye Shield'] },
  AEGIS:       { name: 'Aegis',       active: false, bonus2pc: '+15% armor',            bonus3pc: 'AEGIS FORM (+40% armor, +1 max HP)', items: ['Aegis Blade', 'Aegis Pendant', 'Aegis Shield'] },
  CROWN:       { name: 'Crown',       active: false, bonus2pc: '+10 MF, +25% Gold Find',bonus3pc: 'CROWN FORM (+25 MF, +50% Gold Find, +1 max HP)', items: ['Crown Blade', 'Crown Jewel', 'Crown Shield'] }
};

// Link every set item cleanly to its set key
for (const [sKey, sDef] of Object.entries(SETS_DEFINITION)) {
  for (const iName of sDef.items) {
    const it = items.find((x) => x.name === iName);
    if (it) it.set = sKey;
  }
}

// ============================================================================
// 5. FIX ALL SPEC DISCREPANCIES (CHARMS, ELEMENTS, MYTHIC 5-AFFIX COUNTS)
// ============================================================================
const POISON_NAMES = new Set(['Toxin Pendant', 'Hydra Fang', 'Viper Fang', 'Venomfang', 'Swarmheart', 'Swarm Carapace']);
const FIRE_NAMES = new Set(['Ember Pendant', 'Ashen Aegis', 'Cinder Blade']);
const ICE_NAMES = new Set(['Frostbound Blade', 'Glacial Aegis']);
const LIGHTNING_NAMES = new Set(['Tempest Heart', 'Tempest Blade', 'Tempest Aegis', 'Storm Pendant', 'Storm Shield', 'Storm Staff', 'Thunder Pendant', 'Thunder Shield', 'Thunderbolt']);
const VOID_NAMES = new Set(['Voidheart', 'Void Blade', 'Void Aegis']);

for (const it of items) {
  // Fix 3 hand-slot Charms -> neck
  if (it.type === 'Charm') it.slot = 'neck';

  // Fix 16+ elemental mismatches
  if (POISON_NAMES.has(it.name)) it.element = 'poison';
  else if (FIRE_NAMES.has(it.name)) it.element = 'fire';
  else if (ICE_NAMES.has(it.name)) it.element = 'ice';
  else if (LIGHTNING_NAMES.has(it.name)) it.element = 'lightning';
  else if (VOID_NAMES.has(it.name)) it.element = 'void';

  // Fix Moonfang Pelt of Night (physical werewolf shield shouldn't hold frostA)
  if (it.name === 'Pelt of Night') {
    it.traits = it.traits.map((k) => (k === 'frostA' ? 'wounds' : k));
  }

  // Fix 3 Mythics that only had 4 affixes -> restore to 5 thematic affixes
  if (it.name === 'Portcullis' && it.traits.length === 4) it.traits.push('barrier');
  if (it.name === 'Void Ward' && it.traits.length === 4) it.traits.push('res');
  if (it.name === 'Ham Hammer' && it.traits.length === 4) it.traits.push('stun');
}

// ============================================================================
// 6. THEMATIC WEAVING OF ALL 59 AFFIXES ACROSS THE 233 NAMED ITEMS
//    Weaves every previously-unused affix onto matching items by name, lore,
//    element, base type & special spell while preserving exact counts (4/5/5)
//    and strict 1-per-group + element-lock rules!
// ============================================================================
function replaceTraitSafely(item, newKey, preferDropList = []) {
  if (!item || !AFFIX_POOL_59[newKey]) return false;
  if (item.traits.includes(newKey)) return true;
  const newMeta = AFFIX_POOL_59[newKey];

  // Check element lock
  if (newMeta.lock === 'item_element' && item.element === 'physical') return false;
  if (newMeta.lock && !['item_element', 'one_element'].includes(newMeta.lock) && item.element !== newMeta.lock) return false;

  // Check if same group already exists -> replace that exact slot!
  const sameGroupIdx = item.traits.findIndex((k) => AFFIX_POOL_59[k]?.group === newMeta.group);
  if (sameGroupIdx >= 0) {
    item.traits[sameGroupIdx] = newKey;
    return true;
  }

  // Otherwise replace one of the preferred filler keys (preserving signature mechanics)
  const protectedKeys = new Set(['fireA', 'fireB', 'frostA', 'frostB', 'shock', 'voidt', 'venom']);
  const candidates = [...preferDropList, 'swift', 'iron', 'quick', 'sturdy', 'greedy', 'fleet', 'heavy', 'pierce'];
  for (const dropKey of candidates) {
    if (protectedKeys.has(dropKey)) continue;
    const idx = item.traits.indexOf(dropKey);
    if (idx >= 0) {
      item.traits[idx] = newKey;
      return true;
    }
  }
  return false;
}

const byName = new Map(items.map((it) => [it.name, it]));

// Hand-curated thematic weaving matched to item name, lore, element, and spell
const THEMATIC_WEAVES = [
  // Gold Find (goldfind) — greed/royal/gilded/merchant/goblet/crown items
  ['Baron\'s Goblet', 'goldfind', ['pickup']],
  ['Golden Idol', 'goldfind', ['pickup']],
  ['Golden Peel', 'goldfind', ['fleet']],
  ['Gilded Bow', 'goldfind', ['greedy']],
  ['Gilded Javelin', 'goldfind', ['greedy']],
  ['Gilded Shield', 'goldfind', ['greedy']],
  ['Crown Jewel', 'goldfind', ['pickup']],
  ['Crown Blade', 'goldfind', ['pickup']],
  ['Crown Shield', 'goldfind', ['pickup']],
  ['Pork Crown', 'goldfind', ['fleet']],

  // Crushing Blow (crush) — heavy hammers, boulder, siege, colossus, doom weapons
  ['Ham Hammer', 'crush', ['pierce']],
  ['Boulderfist', 'crush', ['quick']],
  ['Siege Cannon', 'crush', ['quick']],
  ['Doom Bow', 'crush', ['quick']],
  ['Doom Javelin', 'crush', ['quick']],
  ['Doombringer', 'crush', ['quick']],

  // Deadly Strike (deadly) — assassins, heartseeker, sharpshooter, deadeye, blades
  ['Heartseeker', 'deadly', ['quick']],
  ['Sharpshooter', 'deadly', ['quick']],
  ['Deadeye', 'deadly', ['heavy']],
  ['Twin Fang Dagger', 'deadly', ['swift']],
  ['Fang of the Moon', 'deadly', ['quick']],
  ['Banish Dagger', 'deadly', ['quick']],

  // Open Wounds (wounds) — serrated/fang/thorn/blood/claws/werewolf
  ['Viper Fang', 'wounds', ['quick']],
  ['Hydra Fang', 'wounds', ['quick']],
  ['Venomfang', 'wounds', ['quick']],
  ['Thorn Bow', 'wounds', ['quick']],
  ['Thorn Javelin', 'wounds', ['quick']],
  ['Bone Bow', 'wounds', ['quick']],
  ['Bone Javelin', 'wounds', ['quick']],

  // Bounce (bounce) — javelins, chains, ricochet, prism, tempest
  ['Moon Javelin', 'bounce', ['quick']],
  ['Storm Javelin', 'bounce', ['quick']],
  ['Sky Javelin', 'bounce', ['quick']],
  ['Thunderbolt', 'bounce', ['fleet']],
  ['Seeker Javelin', 'bounce', ['quick']],
  ['Crystal Javelin', 'bounce', ['quick']],

  // Projectile Range (projrange) — long-range bows, spears, telescope/compass/horizon
  ['Moon Bow', 'projrange', ['quick']],
  ['True Aim', 'projrange', ['quick']],
  ['Dragon Lance', 'projrange', ['pickup']],
  ['Sunfire Spear', 'projrange', ['heavy']],
  ['Quicksilver Bow', 'projrange', ['heavy']],

  // Flat Elemental Damage (flatele) — elemental weapons
  ['Ember Bow', 'flatele', ['quick']],
  ['Frost Bow', 'flatele', ['quick']],
  ['Storm Bow', 'flatele', ['quick']],
  ['Void Bow', 'flatele', ['quick']],
  ['Ember Shiv', 'flatele', ['quick']],
  ['Winterbite', 'flatele', ['quick']],
  ['Stormstrike', 'flatele', ['quick']],
  ['Nullblade', 'flatele', ['quick']],
  ['Cinder Blade', 'flatele', ['quick']],
  ['Frostbound Blade', 'flatele', ['iron']],

  // +Element Skill Levels (skilllvl) — elemental staves, wands, hearts, pendants
  ['Stormcaller Wand', 'skilllvl', ['quick']],
  ['Betrayer\'s Flame', 'skilllvl', ['quick']],
  ['Sunfire Staff', 'skilllvl', ['quick']],
  ['Storm Staff', 'skilllvl', ['quick']],
  ['Emberheart Pendant', 'skilllvl', ['iron']],
  ['Glacier Pendant', 'skilllvl', ['iron']],
  ['Thunderheart Pendant', 'skilllvl', ['iron']],
  ['Winter\'s Heart', 'skilllvl', ['fleet']],
  ['Tempest Heart', 'skilllvl', ['greedy']],
  ['Voidheart', 'skilllvl', ['greedy']],

  // +Drop Skill Levels (droplvl) — spellbooks, staves, oracle, starfall, master wands
  ['Starfall Wand', 'droplvl', ['fleet']],
  ['Star Wand', 'droplvl', ['greedy']],
  ['Oracle Gear', 'droplvl', ['iron']],
  ['Inkwell of Endings', 'droplvl', ['iron']],
  ['Bookmark of Silence', 'droplvl', ['quick']],
  ['Overdue Ledger', 'droplvl', ['iron']],

  // Signature Damage % (sigdmg) — signature spell engines, wands, staffs, pendants
  ['Furnace Core', 'sigdmg', ['greedy']],
  ['Storm Eye', 'sigdmg', ['greedy']],
  ['Captain\'s Compass', 'sigdmg', ['pickup']],
  ['Star Pendant', 'sigdmg', ['pickup']],
  ['Storm Pendant', 'sigdmg', ['greedy']],
  ['Thunder Pendant', 'sigdmg', ['greedy']],
  ['Dragon Pendant', 'sigdmg', ['pickup']],

  // Elite/Boss Damage % (bossdmg) — boss slayers, siege, doom, dragonlance
  ['Dragon Lance', 'bossdmg', ['greedy']],
  ['Sunfire Crossbow', 'bossdmg', ['heavy']],
  ['Void Javelin', 'bossdmg', ['quick']],
  ['Sunfire Javelin', 'bossdmg', ['quick']],
  ['Aegis Blade', 'bossdmg', ['fleet']],

  // Execute Damage % (execute) — finishers, night, ender, silence, shadow
  ['Night Bow', 'execute', ['quick']],
  ['Night Javelin', 'execute', ['quick']],
  ['Void Blade', 'execute', ['quick']],
  ['Heartseeker', 'execute', ['fleet']],

  // Opening Damage % (opener) — ambush, first-strike, deadeye, sniper, star
  ['Deadeye', 'opener', ['quick']],
  ['Star Shard', 'opener', ['quick']],
  ['Quicksilver Javelin', 'opener', ['heavy']],
  ['Fan of Blades', 'opener', ['quick']],

  // Ailment Magnitude % (ailment) — elemental DoT/debuff masters
  ['Toxin Pendant', 'ailment', ['iron']],
  ['Swarmheart', 'ailment', ['iron']],
  ['Ember Javelin', 'ailment', ['quick']],
  ['Frost Javelin', 'ailment', ['quick']],
  ['Silencing Veil', 'ailment', ['iron']],
  ['Nightweave', 'ailment', ['iron']],

  // Elemental Penetration % (pen) — piercing elemental lances/blades/wands
  ['Tempest Blade', 'pen', ['fleet']],
  ['Null Charm', 'pen', ['iron']],
  ['Ember Pendant', 'pen', ['greedy']],
  ['Crystal Shard', 'pen', ['quick']],
  ['Anchor Chain', 'pen', ['quick']],

  // Knockback (knockback) — heavy impact, cannon, tide, boulder, whip
  ['Tide Bow', 'knockback', ['quick']],
  ['Tide Javelin', 'knockback', ['quick']],
  ['Siege Cannon', 'knockback', ['pierce']],
  ['Mudflinger', 'knockback', ['quick']],

  // Stun Chance (stun) — hammers, thunder, lockbreaker, heavy clubs
  ['Lockbreaker', 'stun', ['quick']],
  ['Brass Key', 'stun', ['quick']],
  ['Thunderbolt', 'stun', ['quick']],

  // Slow on Hit % (slowhit) — honey, frost, mud, anchor, web/swarm
  ['Honey Bow', 'slowhit', ['quick']],
  ['Honey Javelin', 'slowhit', ['quick']],
  ['Stinger', 'slowhit', ['quick']],
  ['Frost Shield', 'slowhit', ['precise']],

  // Elemental Resistance % (res) — anti-magic, elemental aegises & wards
  ['Anti-Magic Shield', 'res', ['fleet']],
  ['Ember Shield', 'res', ['greedy']],
  ['Galvanic Shield', 'res', ['swift']],
  ['Leviathan Scale', 'res', ['greedy']],
  ['Ashen Aegis', 'res', ['greedy']],
  ['Glacial Aegis', 'res', ['greedy']],
  ['Tempest Aegis', 'res', ['greedy']],
  ['Void Aegis', 'res', ['fleet']],

  // Life on Hit (loh) — fast daggers, swarm, honey, honeycomb
  ['Honeycomb', 'loh', ['iron']],
  ['Swarm Carapace', 'loh', ['fleet']],
  ['Twin Fang Dagger', 'loh', ['pierce']],
  ['Hydra Fang', 'loh', ['pierce']],

  // Life on Kill (lok) — vampiric, moonfang, void, triumph blades
  ['Moonstone Collar', 'lok', ['greedy']],
  ['Void Blade', 'lok', ['fleet']],
  ['Abyss Pearl', 'lok', ['greedy']],
  ['Viper Fang', 'lok', ['pierce']],

  // HP Regen (mend) — flasks, seeds, honeycomb, bastion shields, colossus
  ['Wobble Flask', 'mend', ['iron']],
  ['Seed Pouch', 'mend', ['iron']],
  ['Gumball', 'mend', ['iron']],
  ['Colossus Belt', 'mend', ['greedy']],
  ['Aegis Shield', 'mend', ['greedy']],

  // Extra Dash Charge (dashcharge) — chase suffix on Mythics & high-mobility Uniques
  ['Timepiece', 'dashcharge', ['iron']],
  ['Hourglass Pendant', 'dashcharge', ['iron']],
  ['Ronin\'s Code', 'dashcharge', ['iron']],
  ['Moon Shield', 'dashcharge', ['greedy']],

  // Dodge Window (iframe) — fedora, shadow, veil, agile charms/shields
  ['Fedora', 'iframe', ['greedy']],
  ['Wobble Shield', 'iframe', ['greedy']],
  ['Deadeye Pendant', 'iframe', ['fleet']],
  ['Star Shield', 'iframe', ['fleet']],

  // On-Dodge Burst % (dodgeproc) — duelist, ronin, counter, deadeye lens
  ['Deadeye Lens', 'dodgeproc', ['iron']],
  ['Ronin\'s Code', 'dodgeproc', ['greedy']],
  ['Double-Barrel Charm', 'dodgeproc', ['pickup']],
  ['Fang of the Moon', 'dodgeproc', ['fleet']],

  // Experience Gain % (xp) — scholar, compass, prism, key, warden
  ['Prism Charm', 'xp', ['iron']],
  ['Warden Lens', 'xp', ['iron']],
  ['Hollow Key', 'xp', ['iron']],
  ['Key Ward', 'xp', ['iron']],

  // Graze Gain % (graze) — bullet-dance, wind, feather, star, storm
  ['Star Pendant', 'graze', ['fleet']],
  ['Deadeye Shield', 'graze', ['greedy']],
  ['Storm Shield', 'graze', ['greedy']],
  ['Thunder Shield', 'graze', ['greedy']],

  // Barrier (barrier) — shields, wards, aegis, key ward, royal peel
  ['Aegis Pendant', 'barrier', ['greedy']],
  ['Iron Plating', 'barrier', ['fleet']],
  ['Royal Peel Shield', 'barrier', ['greedy']],
  ['Null Shield', 'barrier', ['vamp']],
  ['Dragon Shield', 'barrier', ['greedy']],

  // Thorns % (thorns) — thorn items, carapace, spiky shields
  ['Thorn Shield', 'thorns', ['quick']],
  ['Thorn Crown', 'thorns', ['greedy']],
  ['Swarm Carapace', 'thorns', ['sturdy']],
  ['Aegis Shield', 'thorns', ['fleet']],

  // Aura Radius/Power % (aura) — holy fire crown, furnace, sunfire, storm
  ['Cinder Crown', 'aura', ['greedy']],
  ['Ember Pendant', 'aura', ['dashcdr']],
  ['Tempest Heart', 'aura', ['iron']],
  ['Sunfire Staff', 'aura', ['swift']],

  // Kill Streak Damage % (streak) — blitz, frenzy, fan of blades, splinter
  ['Splinter Bow', 'streak', ['quick']],
  ['Fan of Blades', 'streak', ['pierce']],
  ['Moonstone Collar', 'streak', ['quick']],
  ['Stormcaller Wand', 'streak', ['quick']],

  // Berserk Damage % (berserk) — low-HP rage, colossus, betrayer, werewolf
  ['Colossus Belt', 'berserk', ['fleet']],
  ['Betrayer\'s Flame', 'berserk', ['fleet']],
  ['Pelt of Night', 'berserk', ['fleet']],
  ['Ham Hammer', 'berserk', ['iron']],

  // Pristine Damage % (pristine) — full-HP perfection, crystal, star, royal
  ['Aegis Blade', 'pristine', ['sturdy']],
  ['Star Wand', 'pristine', ['quick']],
  ['Prism Charm', 'pristine', ['greedy']],
  ['Crown Blade', 'pristine', ['iron']]
];

for (const [name, key, dropList] of THEMATIC_WEAVES) {
  const it = byName.get(name);
  if (it) replaceTraitSafely(it, key, dropList);
}

// Also ensure EVERY item obeys strict count (4 Unique, 5 Mythic, 5 Set), 1-per-group, and element locks!
const fallbackFillersByType = {
  Weapon: ['edmg', 'flatdmg', 'critdmg', 'precise', 'swift', 'quick', 'heavy', 'bossdmg', 'projsize', 'projrange', 'fleet', 'sturdy', 'iron', 'goldfind'],
  Shield: ['iron', 'sturdy', 'flatred', 'barrier', 'res', 'thorns', 'mend', 'lok', 'fleet', 'dashcdr', 'iframe', 'cdr', 'greedy', 'goldfind'],
  Charm:  ['greedy', 'goldfind', 'pickup', 'sturdy', 'iron', 'fleet', 'dashcdr', 'cdr', 'iframe', 'xp', 'graze', 'mend', 'barrier', 'aura']
};

for (const it of items) {
  // Remove any element-lock violation just in case
  it.traits = it.traits.filter((k) => {
    const m = AFFIX_POOL_59[k];
    if (!m) return false;
    if (m.lock === 'item_element' && it.element === 'physical') return false;
    if (m.lock && !['item_element', 'one_element'].includes(m.lock) && it.element !== m.lock) return false;
    return true;
  });

  // Deduplicate groups
  const seenG = new Set();
  it.traits = it.traits.filter((k) => {
    const g = AFFIX_POOL_59[k].group;
    if (seenG.has(g)) return false;
    seenG.add(g);
    return true;
  });

  const expected = it.rarity === 'Unique' ? 4 : 5;
  const cls = BASE_TYPES_TABLE[it.type]?.itemClass || 'Weapon';
  const fillers = fallbackFillersByType[cls] || fallbackFillersByType.Weapon;
  for (const fk of fillers) {
    if (it.traits.length >= expected) break;
    const m = AFFIX_POOL_59[fk];
    if (seenG.has(m.group)) continue;
    it.traits.push(fk);
    seenG.add(m.group);
  }
  if (it.traits.length > expected) it.traits = it.traits.slice(0, expected);

  // Split prefixes / suffixes metadata on each item for fast UI display
  it.prefixes = it.traits.filter((k) => AFFIX_POOL_59[k].side === 'Prefix');
  it.suffixes = it.traits.filter((k) => AFFIX_POOL_59[k].side === 'Suffix');
}

// Verify ALL 59 affixes are actively used across the 233 named items!
const usageCount = new Map();
for (const it of items) {
  const expected = it.rarity === 'Unique' ? 4 : 5;
  if (it.traits.length !== expected) {
    throw new Error(`Item ${it.name} (${it.rarity}) has ${it.traits.length} affixes, expected ${expected}`);
  }
  for (const k of it.traits) usageCount.set(k, (usageCount.get(k) || 0) + 1);
}
const missingFromNamed = Object.keys(AFFIX_POOL_59).filter((k) => !usageCount.has(k));
if (missingFromNamed.length > 0) {
  throw new Error(`Unused affixes on 233 named items: ${missingFromNamed.join(', ')}`);
}

// ============================================================================
// 7. 60 FPS FRAME BREAKPOINTS & HARD CAPS (FOR MANUAL / OPTIONS REFERENCE)
// ============================================================================
const HARD_CAPS = {
  critChance: { label: 'Crit Chance', cap: '75%', note: 'Crits start at 2.0x; Crit Damage affix is uncapped.' },
  cooldownReduction: { label: 'Cooldown Reduction (CDR)', cap: '50%', note: 'Applies to signature spells, drop skills, and auto-weapons.' },
  deadlyStrike: { label: 'Deadly Strike', cap: '100%', note: 'Rolls independently from Crit; both can proc together for 4x+.' },
  armor: { label: 'Armor Mitigation', cap: '75%', note: 'Flat Damage Reduction applies after % armor mitigation.' }
};

const FRAME_BREAKPOINTS_60FPS = Object.values(BASE_TYPES_TABLE)
  .filter((b) => b.itemClass === 'Weapon')
  .map((b) => {
    const bps = [];
    let lastFrames = b.baseFrames;
    for (let fr = 0; fr <= 150; fr += 1) {
      const f = Math.max(4, Math.round(b.baseFrames / (1 + fr / 100)));
      if (f < lastFrames || fr === 0) {
        bps.push({ fireRatePct: fr, frames: f, attacksPerSec: +(60 / f).toFixed(2) });
        lastFrames = f;
      }
    }
    return {
      weaponType: b.type,
      speedLabel: b.speedLabel,
      baseFrames: b.baseFrames,
      breakpoints: bps
    };
  });

console.log(`Validated ${items.length} items across ALL ${usageCount.size}/59 affixes (0 bloodbath, 0 homing, 0 element mismatches, 0 hand-charms)!`);

// ============================================================================
// 8. WRITE kizuna-2-handoff/scripts/lib/kizuna_items_db_233.mjs
// ============================================================================
const moduleSource = `/**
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

export const BASE_TYPES_TABLE = ${JSON.stringify(BASE_TYPES_TABLE, null, 2)};

export const AFFIX_POOL_59 = ${JSON.stringify(AFFIX_POOL_59, null, 2)};

// Backward-compatible alias for existing Sandbox/Forge/Test imports
export const DIABLO2_TRAITS_METADATA = AFFIX_POOL_59;

export const HARD_CAPS = ${JSON.stringify(HARD_CAPS, null, 2)};

export const FRAME_BREAKPOINTS_60FPS = ${JSON.stringify(FRAME_BREAKPOINTS_60FPS, null, 2)};

export const SETS_DEFINITION = ${JSON.stringify(SETS_DEFINITION, null, 2)};

export const MASTER_233_ITEMS_CATALOG = ${JSON.stringify(items, null, 2)};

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
    const pre = pPicked[0]?.d2Prefix ? \`\${pPicked[0].d2Prefix} \` : '';
    const suf = sPicked[0]?.d2Suffix ? \` \${sPicked[0].d2Suffix}\` : '';
    name = \`\${pre}\${type}\${suf}\`.trim();
  } else {
    const tA = RARE_TITLES_A[Math.floor(customRng() * RARE_TITLES_A.length)];
    const tB = RARE_TITLES_B[Math.floor(customRng() * RARE_TITLES_B.length)];
    name = \`\${tA} \${tB} (\${type})\`;
  }

  const baseStat = baseSpec.itemClass === 'Weapon'
    ? \`\${baseSpec.dmgMin}–\${baseSpec.dmgMax} Dmg (\${baseSpec.speedMult.toFixed(2)}x) · Implicit: \${baseSpec.implicitFixed !== undefined ? '+' + baseSpec.implicitFixed : '+' + baseSpec.implicitMin + '–' + baseSpec.implicitMax + baseSpec.implicitUnit} \${baseSpec.implicitName}\`
    : \`\${baseSpec.speedLabel} · Implicit: +\${baseSpec.implicitMin}–\${baseSpec.implicitMax}\${baseSpec.implicitUnit} \${baseSpec.implicitName}\`;

  const draftItem = {
    id: \`rand_\${targetRarity.toLowerCase()}_\${type.toLowerCase()}_\${Math.floor(customRng() * 1e9).toString(36)}\`,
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
    const hay = \`\${item.name} \${item.type} \${item.element} \${item.set || ''} \${item.specialSpell?.name || ''} \${(item.traits || []).join(' ')}\`.toLowerCase();
    if (!hay.includes(s)) return false;
  }
  return true;
}
`;

fs.writeFileSync('kizuna-2-handoff/scripts/lib/kizuna_items_db_233.mjs', moduleSource, 'utf8');
console.log('Wrote kizuna-2-handoff/scripts/lib/kizuna_items_db_233.mjs successfully.');

// ============================================================================
// 9. ALSO GENERATE CLEAN MANUAL & BREAKPOINTS DOC FOR DESIGNERS/MANUAL SCREEN
// ============================================================================
fs.mkdirSync('docs', { recursive: true });
const bpRows = FRAME_BREAKPOINTS_60FPS.map((w) =>
  `### ${w.weaponType} — ${w.speedLabel} (Base ${w.baseFrames}f)\n| Fire Rate % Needed | Attack Frames | Attacks / Sec |\n|---|---|---|\n` +
  w.breakpoints.map((bp) => `| +${bp.fireRatePct}% | ${bp.frames}f | ${bp.attacksPerSec}/s |`).join('\n')
).join('\n\n');

const manualMd = `# KIZUNA — Item System Manual, Hard Caps & 60 FPS Breakpoints

*(Designer & Manual Reference — intentionally kept out of the live combat HUD so players discover or consult the Manual/Options screen.)*

## 1. Item Rarity & Affix Counts
- **Magic**: 2 random affixes (D2 random loot, Prefix/Suffix naming)
- **Rare**: 3 random affixes (D2 random loot, Rare title naming)
- **Unique**: 4 fixed affix identities (values roll per drop inside [Min–Max] bands)
- **Mythic**: 5 fixed affix identities (higher Mythic bands)
- **Set**: 5 fixed affix identities (Mythic bands + 2pc/3pc Set Form bonuses)

Every drop displays its exact **[Min–Max]** range on Base Damage, Base Implicit, and every Prefix/Suffix so players immediately see lowest-tier vs top-tier rolls. Unwanted loot resells for **Gold** scaled by rarity and roll quality.

## 2. Hard Caps
${Object.values(HARD_CAPS).map((c) => `- **${c.label}**: **${c.cap}** — ${c.note}`).join('\n')}

## 3. 9 Canonical Base Types
| Base Type | Class | Base Damage | Speed | Rolling Implicit |
|---|---|---|---|---|
${Object.values(BASE_TYPES_TABLE).map((b) => `| ${b.type} | ${b.itemClass} | ${b.itemClass === 'Weapon' ? `${b.dmgMin}–${b.dmgMax}` : '—'} | ${b.speedLabel} | ${b.implicitFixed !== undefined ? `+${b.implicitFixed} ${b.implicitName}` : `+${b.implicitMin}–${b.implicitMax}${b.implicitUnit} ${b.implicitName}`} |`).join('\n')}

## 4. 60 FPS Fire-Rate Breakpoint Tables
${bpRows}
`;
fs.writeFileSync('docs/KIZUNA_ITEM_MANUAL_BREAKPOINTS.md', manualMd, 'utf8');
console.log('Wrote docs/KIZUNA_ITEM_MANUAL_BREAKPOINTS.md successfully.');
