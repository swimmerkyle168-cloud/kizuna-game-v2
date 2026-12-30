/**
 * KIZUNA Canonical Player Projectiles, Kirby-64 Drop Skills, Mob->Skill Mapping & Elemental Reactions
 *
 * Enforces Cold-Test Round Two laws:
 *  - Player projectiles obey the 6-beat projectile law (Origin, Formation, Material, Travel, Contact, Result)
 *  - Dense multi-line ASCII glyph matrices (never generic glow balls or 1-char bullets)
 *  - Zero player telegraphs (player attacks never spawn warning rings/lanes)
 *  - Specific Mob -> Specific Drop Skill mapping (no random drop skills from generic mobs)
 *  - All 8 base skills + all 36 pairwise combinations (including doubles) have distinct fused ASCII forms
 *    AND genuinely distinct playstyles (range, rhythm, movement multiplier, crowd/boss role, physics pattern)
 *  - Order-dependent Genshin-style elemental aura states & KIZUNA original reactions on mobs & bosses
 *  - LRU-cached offscreen ASCII stamps (zero per-frame hot-loop allocation)
 */

// Pure handcrafted directional ASCII projectile renderer (zero alphabet-soup bypass)
import {
  resolveItemSpellVisualSpec,
  drawTailoredItemSpellProjectile,
} from '../shared/item_spell_vfx.mjs';

// ---------------------------------------------------------------------------
// 1. Canonical Dense-ASCII Weapon & Elemental Player Projectiles (6-Beat Law)
// ---------------------------------------------------------------------------

export const ELEMENT_ASCII_PALETTES = Object.freeze({
  physical: Object.freeze({ core: '#f8fafc', mid: '#cbd5e1', edge: '#64748b', trail: '#94a3b8' }),
  fire:     Object.freeze({ core: '#fef08a', mid: '#fb923c', edge: '#ea580c', trail: '#ef4444' }),
  ice:      Object.freeze({ core: '#f0f9ff', mid: '#7dd3fc', edge: '#0284c7', trail: '#38bdf8' }),
  lightning:Object.freeze({ core: '#fefce8', mid: '#facc15', edge: '#eab308', trail: '#38bdf8' }),
  poison:   Object.freeze({ core: '#ecfccb', mid: '#4ade80', edge: '#15803d', trail: '#84cc16' }),
  void:     Object.freeze({ core: '#faf5ff', mid: '#c084fc', edge: '#7e22ce', trail: '#6366f1' }),
});

export const PLAYER_WEAPON_PROJECTILES = Object.freeze({
  Fist: Object.freeze({
    id: 'wp_fist_shockwave',
    name: 'Iron Knuckle Shockwave',
    weaponType: 'Fist',
    defaultElement: 'physical',
    origin: 'lead_knuckle_socket',
    formation: 'compressed air-ridge arc bursts 4px ahead of bare fist',
    material: 'dense kinetic wind-shear bands with bright leading crest',
    travel: 'short forceful punch-wave expanding slightly as it drives forward',
    contact: 'crisp impact cross-flash with micro-debris sparks',
    result: 'staggering close-range kinetic strike that teaches spacing',
    rowsA: [
      '     .,===\\.     ',
      '   .:==###))>    ',
      ' .:==##@@@@)))>  ',
      '::==##@@@@@@))))>',
      ' .:==##@@@@)))>  ',
      '   .:==###))>    ',
      '     .,===/      ',
    ],
    rowsB: [
      '      .:==\\.     ',
      '    .:=###)))>   ',
      '  .:=##@@@@))))> ',
      '.::=##@@@@@@>>>>>',
      '  .:=##@@@@))))> ',
      '    .:=###)))>   ',
      '      .:==/      ',
    ],
  }),
  Sword: Object.freeze({
    id: 'wp_sword_crescent',
    name: 'Forged Blade Crescent',
    weaponType: 'Sword',
    defaultElement: 'physical',
    origin: 'blade_tip_arc',
    formation: 'steel-sheathed crescent tears off the edge on follow-through',
    material: 'folded citadel steel core with gleaming bevel edge',
    travel: 'sweeping curved slash blade carving horizontally',
    contact: 'bright metallic spark-cross and severed air-ribbons',
    result: 'cleaving mid-short arc capable of slicing adjacent foes',
    rowsA: [
      '       .,/##\\    ',
      '     .:/###@@\\   ',
      '   .:/##@@@@@>>  ',
      '  ::/##@@@@@@>>> ',
      '   .:\\##@@@@@>>  ',
      '     .:\\###@@/   ',
      '       .`\\##/    ',
    ],
    rowsB: [
      '        ,/##\\    ',
      '      ./###@@\\   ',
      '    ./##@@@@@>>> ',
      '   :/##@@@@@@>>>>',
      '    .\\##@@@@@>>> ',
      '      .\\###@@/   ',
      '        `\\##/    ',
    ],
  }),
  Dagger: Object.freeze({
    id: 'wp_dagger_needle',
    name: 'Barbed Stiletto Dart',
    weaponType: 'Dagger',
    defaultElement: 'physical',
    origin: 'offhand_wrist_flick',
    formation: 'twin razor slivers snap forward from wrist pivot',
    material: 'needle-tempered dark steel with barbed tail fin',
    travel: 'high-velocity flat trajectory with tight slipstream',
    contact: 'puncture flash with directional bleed-sparks',
    result: 'rapid high-crit precision puncture',
    rowsA: [
      '       ..        ',
      '   ~--==##\\      ',
      ' ~---===##@@>>>> ',
      '   ~--==##/      ',
      '       ..        ',
    ],
    rowsB: [
      '        ..       ',
      '  ~---==##\\      ',
      '~----===##@@>>>>>',
      '  ~---==##/      ',
      '        ..       ',
    ],
  }),
  Spear: Object.freeze({
    id: 'wp_spear_lance',
    name: 'Fluted Citadel Lance',
    weaponType: 'Spear',
    defaultElement: 'physical',
    origin: 'thrust_spearhead',
    formation: 'steel spearhead projects a fluted shock-cone down the lane',
    material: 'fluted heavy iron head with trailing battle pennon',
    travel: 'long piercing straight-line thrust bolt',
    contact: 'deep armor-breach spike burst',
    result: 'long-reach piercing strike through lined-up mobs',
    rowsA: [
      '            .\\   ',
      '  ~~===####@@##> ',
      '~~~~====###@@@@>>',
      '  ~~===####@@##> ',
      '            ./   ',
    ],
    rowsB: [
      '             .\\  ',
      ' ~~~===####@@##>>',
      '~~~=====###@@@@>>',
      ' ~~~===####@@##>>',
      '             ./  ',
    ],
  }),
  Javelin: Object.freeze({
    id: 'wp_javelin_harpoon',
    name: 'Serrated War Javelin',
    weaponType: 'Javelin',
    defaultElement: 'lightning',
    origin: 'overhand_throw_socket',
    formation: 'heavy barbed shaft leaves hand with coiled wind-rings',
    material: 'ashwood shaft bound in iron with serrated broadhead',
    travel: 'fast flat-arcing javelin with trailing feathers',
    contact: 'impalement shock-ring on entry and exit',
    result: 'high-impact penetrating throw',
    rowsA: [
      '  \\         .,\\  ',
      ' ===-------###@@>',
      '====-------###@@>',
      '  /         .`/  ',
    ],
    rowsB: [
      '  \\          ,\\  ',
      '====-------###@@>',
      ' ===-------###@@>',
      '  /          `/  ',
    ],
  }),
  Crossbow: Object.freeze({
    id: 'wp_crossbow_quarrel',
    name: 'Bodkin Steel Quarrel',
    weaponType: 'Crossbow',
    defaultElement: 'physical',
    origin: 'crossbow_rail_muzzle',
    formation: 'bowstring snap launches iron-fletched heavy bolt',
    material: 'dense square-section iron quarrel with broad triangular head',
    travel: 'flat ballistic flight with crisp feather wake',
    contact: 'armor-cracking kinetic impact burst',
    result: 'long-range high-velocity precision bolt',
    rowsA: [
      ' >\\        ./\\   ',
      '>>===[#####]@@@>>',
      ' >/        .\\/   ',
    ],
    rowsB: [
      ' >\\         /\\   ',
      '>>===[#####]@@@@>',
      ' >/         \\/   ',
    ],
  }),
  Bow: Object.freeze({
    id: 'wp_bow_arrow',
    name: 'Longbow Broadhead Arrow',
    weaponType: 'Bow',
    defaultElement: 'physical',
    origin: 'bowstring_nock_release',
    formation: 'taut sinew snaps a feathered ash-shaft arrow into flight',
    material: 'fletched white-feather tail with wicked broadhead steel tip',
    travel: 'flat whistling arrow flight with crisp slipstream tail',
    contact: 'clean piercing punch with splintered feather sparks',
    result: 'reliable long-range precision shot',
    rowsA: [
      '       ..  .,\\   ',
      '  \\         .,\\  ',
      '>>>=====[#####]@>',
      '  /         .`/  ',
      '       ..  .`/   ',
    ],
    rowsB: [
      '        ..  ,\\   ',
      '  \\          ,\\  ',
      '>>>=====[#####]@@>',
      '  /          `/  ',
      '        ..  `/   ',
    ],
  }),
  Wand: Object.freeze({
    id: 'wp_wand_focus',
    name: 'Elemental Focus Bolt',
    weaponType: 'Wand',
    defaultElement: 'fire',
    origin: 'wand_tip_ember',
    formation: 'condensed elemental core ignites at wand tip',
    material: 'sculpted elemental mass (flame tongues / ice crystal / volt fork / venom barb / void eye)',
    travel: 'pulsing elemental mass trailing element-specific ASCII motes',
    contact: 'elemental burst that imprints elemental aura on target',
    result: 'triggers or primes elemental reactions at mid-long range',
    rowsA: [
      '   .,;*##*,.     ',
      ' ,;*##@@@@##*;.  ',
      ';*##@@@@@@@@##>>>',
      ' ,;*##@@@@##*;.  ',
      '   .,;*##*,.     ',
    ],
    rowsB: [
      '    ,;*%#%;.     ',
      ' ,;*%#@@@@#%*;   ',
      '*%##@@@@@@@@##>>>',
      ' ,;*%#@@@@#%*;   ',
      '    ,;*%#%;.     ',
    ],
  }),
  Staff: Object.freeze({
    id: 'wp_staff_spire',
    name: 'Arcane Conduit Spire',
    weaponType: 'Staff',
    defaultElement: 'void',
    origin: 'staff_crown_ring',
    formation: 'twin concentric glyph rings align at staff head and fire',
    material: 'dense layered elemental core wrapped in arcane lattice',
    travel: 'commanding heavy bolt radiating trailing glyph sparks',
    contact: 'resonant elemental nova that primes wide aura',
    result: 'heavy spell impact built to detonate elemental reactions',
    rowsA: [
      '    .:/===\\:.    ',
      '  .:/##@@@##\\:.  ',
      ' ::(#@@@@@@@##>>>',
      '  .:\\##@@@##/:.  ',
      '    .:\\===/:.    ',
    ],
    rowsB: [
      '     :/===\\:     ',
      '   :/##@@@##\\:   ',
      ' ::{#@@@@@@@##>>>',
      '   :\\##@@@##/:   ',
      '     :\\===/:     ',
    ],
  }),
  Shield: Object.freeze({
    id: 'wp_shield_bash',
    name: 'Aegis Shock Crest',
    weaponType: 'Shield',
    defaultElement: 'physical',
    origin: 'shield_boss_front',
    formation: 'heavy riveted shield face slams a dense wall of force forward',
    material: 'riveted iron plate-wave with thick concave front ridge',
    travel: 'broad short-range battering wall pushing enemies back',
    contact: 'resonant iron clang and stagger wave',
    result: 'defensive space-clearing shove',
    rowsA: [
      '    ./#####\\     ',
      '   .|##@@@##|    ',
      '  .||##@@@##||>  ',
      '  .||##@@@##||>  ',
      '   .|##@@@##|    ',
      '    .\\#####/     ',
    ],
    rowsB: [
      '     /#####\\     ',
      '    |##@@@##|>   ',
      '   ||##@@@##||>> ',
      '   ||##@@@##||>> ',
      '    |##@@@##|>   ',
      '     \\#####/     ',
    ],
  }),
});

export const ELEMENTAL_PROJECTILE_FORMS = Object.freeze({
  fire: Object.freeze({
    label: 'Flame Mass',
    rowsA: [
      '    .,;*###*;.   ',
      '  ,;*%##@@@##%;  ',
      ',;*%##@@@@@@@##>>',
      '  ,;*%##@@@##%;  ',
      '    .,;*###*;.   ',
    ],
    rowsB: [
      '   ,;*%###%;.    ',
      ' ,;*##@@@@##*;.  ',
      ';*%###@@@@@@@###>',
      ' ,;*##@@@@##*;.  ',
      '   ,;*%###%;.    ',
    ],
  }),
  ice: Object.freeze({
    label: 'Crystalline Frost Spike',
    rowsA: [
      '       .:/\\:.    ',
      '   .:+*##@@##*\\  ',
      '.:+*===##@@@@###>',
      '   .:+*##@@##*/  ',
      '       .:\\/:.    ',
    ],
    rowsB: [
      '        :/\\:     ',
      '    :+*##@@##*\\  ',
      ' :+*===##@@@@####',
      '    :+*##@@##*/  ',
      '        :\\/:     ',
    ],
  }),
  lightning: Object.freeze({
    label: 'Volt Arc Spear',
    rowsA: [
      '     /\\   /\\     ',
      ' ~/\\/==##@@##\\   ',
      '~/\\/===##@@@@#>>>',
      ' ~\\/\\==##@@##/   ',
      '     \\/   \\/     ',
    ],
    rowsB: [
      '    /\\   /\\      ',
      '~\\/\\===##@@##\\   ',
      '~/\\/===##@@@@>>>>',
      '~/\\/===##@@##/   ',
      '    \\/   \\/      ',
    ],
  }),
  poison: Object.freeze({
    label: 'Barbed Venom Stinger',
    rowsA: [
      '   .,   ./\\      ',
      ' :.,=<%%##@@\\    ',
      ':.,==<%%###@@@>>>',
      ' :.,=<%%##@@/    ',
      '   .,   .\\/      ',
    ],
    rowsB: [
      '    .,  ./\\      ',
      '  .,=<%%##@@\\    ',
      ' .,==<%%###@@@>>>',
      '  .,=<%%##@@/    ',
      '    .,  .\\/      ',
    ],
  }),
  void: Object.freeze({
    label: 'Rift Crescent',
    rowsA: [
      '    .((###)).    ',
      '  .((##...##))>  ',
      ' .((##..@..##))>>',
      '  .((##...##))>  ',
      '    .((###)).    ',
    ],
    rowsB: [
      '    .((###)).    ',
      '  .((##.@.##))>  ',
      ' .((##.@@@.##))>>',
      '  .((##.@.##))>  ',
      '    .((###)).    ',
    ],
  }),
  physical: PLAYER_WEAPON_PROJECTILES.Sword,
});

// ---------------------------------------------------------------------------
// 2. Canonical Mob -> Drop Skill Mapping (No Generic Random Drops!)
// ---------------------------------------------------------------------------

export const BASE_DROP_SKILLS_8 = Object.freeze({
  FIRE: Object.freeze({
    id: 'FIRE',
    name: 'Pyre Lash',
    element: 'fire',
    color: '#fb923c',
    accent: '#fef08a',
    sourceMobId: 'mob_wisp',
    sourceMobName: 'Cinder Wisp',
    sourceMobCue: 'Radiates drifting ASCII ember sparks and fires rolling flame masses.',
    origin: 'palms_hearth_ignition',
    formation: 'dense billowing cinder mass gathers and surges forward',
    material: 'churning flame body with incandescent core and soot sparks',
    travel: 'broad rolling fire mass burning along mid-range path',
    contact: 'ignites target with Fire Aura and splashes embers',
    result: 'mid-range sustained flame wave that primes Melt/Detonation',
    playstyle: Object.freeze({
      preferredRange: 'mid',
      fireRhythm: 'burst_salvo',
      movementWhileAttacking: 0.92,
      defensiveCost: 'Moderate cast recoil; best fired while strafing across lanes.',
      crowdBehavior: 'Scorches packed packs with wide flame hulls.',
      bossBehavior: 'Applies steady Fire Aura to trigger Flash Melt or Arc Detonation.',
      weakAgainst: 'Long-range snipers that out-range mid fire lanes.',
    }),
    mechanics: Object.freeze({
      pattern: 'flame_wave',
      cadenceMult: 1.0,
      moveSpeedMult: 0.92,
      count: 3,
      spreadRad: 0.24,
      speed: 8.4,
      radius: 15,
      lifeFrames: 68,
      dmgMult: 1.15,
      pierce: 0,
      bounce: 0,
      homing: 0,
      explodeRadius: 0,
      auraElement: 'fire',
    }),
    citadelUtility: Object.freeze({
      tag: 'breach_ignite',
      label: 'Thaws Ice Seals & Cracks Oil Braziers',
      interactsWith: Object.freeze(['cracked_cache', 'frost_seal']),
    }),
    tacticalTradeoff: 'High mid-range coverage and Fire Aura priming, at slight cast-commit recoil.',
    rowsA: ELEMENTAL_PROJECTILE_FORMS.fire.rowsA,
    rowsB: ELEMENTAL_PROJECTILE_FORMS.fire.rowsB,
  }),

  ICE: Object.freeze({
    id: 'ICE',
    name: 'Rime Shard',
    element: 'ice',
    color: '#38bdf8',
    accent: '#e0f2fe',
    sourceMobId: 'mob_nutcracker',
    sourceMobName: 'Glacial Nutcracker',
    sourceMobCue: 'Crystalline blue-white carapace; fires jagged frost spikes that chill.',
    origin: 'frost_lattice_condensation',
    formation: 'crystalline hexagonal spike freezes mid-air before launching',
    material: 'faceted transparent ice core with razor frost needles',
    travel: 'crisp straight crystalline spear leaving snowflakes',
    contact: 'shatters into frost mist and imprints Ice Aura + chill slow',
    result: 'controlling mid-long spike that slows chargers and primes Shatter',
    playstyle: Object.freeze({
      preferredRange: 'long',
      fireRhythm: 'charge_lance',
      movementWhileAttacking: 0.88,
      defensiveCost: 'Slight draw slowdown rewarded by strong chill crowd-control.',
      crowdBehavior: 'Chills lead chargers to hold back rushes.',
      bossBehavior: 'Primes Ice Aura for 2.0x Flash Melt or Brittle Shatter.',
      weakAgainst: 'Swarming flankers if player tunnels on one angle.',
    }),
    mechanics: Object.freeze({
      pattern: 'frost_lance',
      cadenceMult: 1.08,
      moveSpeedMult: 0.88,
      count: 2,
      spreadRad: 0.14,
      speed: 10.4,
      radius: 14,
      lifeFrames: 82,
      dmgMult: 1.25,
      pierce: 1,
      bounce: 0,
      homing: 0,
      explodeRadius: 0,
      auraElement: 'ice',
    }),
    citadelUtility: Object.freeze({
      tag: 'quench_bridge',
      label: 'Cools Ember Vents & Chills Boss Dash Lanes',
      interactsWith: Object.freeze(['ember_vent']),
    }),
    tacticalTradeoff: 'Strong chill control and pierce, trading swiftness for draw poise.',
    rowsA: ELEMENTAL_PROJECTILE_FORMS.ice.rowsA,
    rowsB: ELEMENTAL_PROJECTILE_FORMS.ice.rowsB,
  }),

  HOMING: Object.freeze({
    id: 'HOMING',
    name: 'Rift Seeker',
    element: 'void',
    color: '#c084fc',
    accent: '#f3e8ff',
    sourceMobId: 'mob_ghost',
    sourceMobName: 'Astral Phantom',
    sourceMobCue: 'Translucent violet silhouette that releases curving rift crescents.',
    origin: 'void_halo_release',
    formation: 'curved hollow rift-eye peels away from caster aura',
    material: 'dark gravitational crescent ringed with bright astral glyphs',
    travel: 'deliberately curves toward nearest hostile while dodging obstacles',
    contact: 'implodes with violet rift pulse and imprints Void Aura',
    result: 'evasive kiting skill allowing full focus on dodging bullet-hell',
    playstyle: Object.freeze({
      preferredRange: 'long',
      fireRhythm: 'seeking_volley',
      movementWhileAttacking: 1.05,
      defensiveCost: 'Lower single-bolt burst in exchange for safe full-speed evasion.',
      crowdBehavior: 'Picks off scattered stragglers around pillars.',
      bossBehavior: 'Maintains uninterrupted DPS during heavy boss dodge phases.',
      weakAgainst: 'Dense add waves that soak seekers meant for the boss.',
    }),
    mechanics: Object.freeze({
      pattern: 'homing_swarm',
      cadenceMult: 1.12,
      moveSpeedMult: 1.05,
      count: 3,
      spreadRad: 0.48,
      speed: 7.4,
      radius: 13,
      lifeFrames: 110,
      dmgMult: 0.92,
      pierce: 0,
      bounce: 0,
      homing: 0.14,
      explodeRadius: 0,
      auraElement: 'void',
    }),
    citadelUtility: Object.freeze({
      tag: 'astral_beacon',
      label: 'Triggers Hidden Switches & Hunts Around Pillars',
      interactsWith: Object.freeze(['rune_pylon', 'shard_mirror']),
    }),
    tacticalTradeoff: 'Effortless evasion uptime (+5% strafe), trading raw single-target burst.',
    rowsA: ELEMENTAL_PROJECTILE_FORMS.void.rowsA,
    rowsB: ELEMENTAL_PROJECTILE_FORMS.void.rowsB,
  }),

  PIERCE: Object.freeze({
    id: 'PIERCE',
    name: 'Volt Javelin',
    element: 'lightning',
    color: '#facc15',
    accent: '#fef9c3',
    sourceMobId: 'mob_mech',
    sourceMobName: 'Voltaic Automaton',
    sourceMobCue: 'Crackling brass-gold chassis that discharges piercing lightning spears.',
    origin: 'coil_discharge_rail',
    formation: 'jagged yellow-white plasma spear snaps tight along aim line',
    material: 'ionized lightning fork with crackling zigzag halo',
    travel: 'blistering rail-speed linear spear boring through every enemy in line',
    contact: 'electrocutes entire file and applies Lightning Aura',
    result: 'line-clearing sniper lance rewarding disciplined positioning',
    playstyle: Object.freeze({
      preferredRange: 'full_lane',
      fireRhythm: 'charge_lance',
      movementWhileAttacking: 0.78,
      defensiveCost: 'Heavy stance slows strafing briefly; demands clean aim-line read.',
      crowdBehavior: 'Skewers entire corridors of lined-up enemies in one shot.',
      bossBehavior: 'High-speed Lightning Aura primer through adds directly into boss.',
      weakAgainst: 'Enemies flanking from 90° angles simultaneously.',
    }),
    mechanics: Object.freeze({
      pattern: 'chain_pierce',
      cadenceMult: 1.22,
      moveSpeedMult: 0.78,
      count: 1,
      spreadRad: 0.0,
      speed: 14.5,
      radius: 13,
      lifeFrames: 75,
      dmgMult: 1.75,
      pierce: 5,
      bounce: 0,
      homing: 0,
      explodeRadius: 0,
      auraElement: 'lightning',
    }),
    citadelUtility: Object.freeze({
      tag: 'rune_resonate',
      label: 'Charges Citadel Rune Pylons & Pierces Guard Shields',
      interactsWith: Object.freeze(['rune_pylon']),
    }),
    tacticalTradeoff: 'Wall-to-wall rail penetration, balanced by rooted firing stance (-22% strafe).',
    rowsA: ELEMENTAL_PROJECTILE_FORMS.lightning.rowsA,
    rowsB: ELEMENTAL_PROJECTILE_FORMS.lightning.rowsB,
  }),

  TRI: Object.freeze({
    id: 'TRI',
    name: 'Venom Barb',
    element: 'poison',
    color: '#4ade80',
    accent: '#dcfce7',
    sourceMobId: 'mob_bee',
    sourceMobName: 'Blight Stinger',
    sourceMobCue: 'Hovers aggressively and fires three-prong barbed acid stingers.',
    origin: 'triple_chitin_fan',
    formation: 'three hooked venom stingers splay outward with dripping droplets',
    material: 'barbed organic chitin spines coated in glowing green toxin',
    travel: 'medium-speed 3-way fan carpeting close-mid cone',
    contact: 'embeds barbs that drip venom and apply Poison Aura',
    result: 'shotgun-cone pressure that punishes close range & primes Blight Ignition',
    playstyle: Object.freeze({
      preferredRange: 'close',
      fireRhythm: 'burst_salvo',
      movementWhileAttacking: 1.0,
      defensiveCost: 'Must step inside close-mid danger zone to land all 3 barbs.',
      crowdBehavior: 'Sweeps wide swarms rushing from one flank.',
      bossBehavior: 'Point-blank shotgun lands 3x Poison Aura hits for massive DPS.',
      weakAgainst: 'Zone-denial bosses that punish close approach.',
    }),
    mechanics: Object.freeze({
      pattern: 'fan_trident',
      cadenceMult: 0.96,
      moveSpeedMult: 1.0,
      count: 3,
      spreadRad: 0.42,
      speed: 9.0,
      radius: 12,
      lifeFrames: 64,
      dmgMult: 0.88,
      pierce: 0,
      bounce: 0,
      homing: 0,
      explodeRadius: 0,
      auraElement: 'poison',
    }),
    citadelUtility: Object.freeze({
      tag: 'wide_sweep',
      label: 'Sweeps Briar Clusters & Multi-Trigger Seals',
      interactsWith: Object.freeze(['cracked_cache', 'shard_mirror']),
    }),
    tacticalTradeoff: 'Deadly 3-barb close shotgun, risking proximity to boss slam arcs.',
    rowsA: ELEMENTAL_PROJECTILE_FORMS.poison.rowsA,
    rowsB: ELEMENTAL_PROJECTILE_FORMS.poison.rowsB,
  }),

  SPLIT: Object.freeze({
    id: 'SPLIT',
    name: 'Prism Cutter',
    element: 'void',
    color: '#e879f9',
    accent: '#fae8ff',
    sourceMobId: 'mob_mirror',
    sourceMobName: 'Shard Mirror',
    sourceMobCue: 'Reflective crystalline frame firing refracting prism discs that split.',
    origin: 'refracted_prism_core',
    formation: 'spinning diamond mirror-blade splits light as it launches',
    material: 'faceted obsidian-glass cutter wheel with bright specular edge',
    travel: 'ricochets off walls and fractures into twin shards on hit',
    contact: 'shatters into cross-angled splitter blades applying Void Aura',
    result: 'bank-shot geometric ricochet weapon for arena mastery',
    playstyle: Object.freeze({
      preferredRange: 'mid',
      fireRhythm: 'burst_salvo',
      movementWhileAttacking: 0.96,
      defensiveCost: 'Rewards banking shots off walls; weaker in empty open center.',
      crowdBehavior: 'Fracturing shards shred tightly grouped packs.',
      bossBehavior: 'Banked ricochets hit bosses hiding behind barriers or adds.',
      weakAgainst: 'Single fast-dashing targets in wide open arenas.',
    }),
    mechanics: Object.freeze({
      pattern: 'splitter_prism',
      cadenceMult: 1.06,
      moveSpeedMult: 0.96,
      count: 2,
      spreadRad: 0.18,
      speed: 9.4,
      radius: 14,
      lifeFrames: 86,
      dmgMult: 1.05,
      pierce: 0,
      bounce: 2,
      homing: 0,
      splitOnHit: true,
      explodeRadius: 0,
      auraElement: 'void',
    }),
    citadelUtility: Object.freeze({
      tag: 'prism_reflect',
      label: 'Refracts Off Sanctuary Mirrors & Vault Angles',
      interactsWith: Object.freeze(['shard_mirror', 'rune_pylon']),
    }),
    tacticalTradeoff: 'Wall-bank geometric coverage; relies on room edges for multi-hit bounce.',
    rowsA: [
      '      ./\\      ',
      '   .:/##@\\:.   ',
      '  <###@@@###>  ',
      '   .:\\##@/:.   ',
      '      .\\/      ',
    ],
    rowsB: [
      '     ./##\\     ',
      '   .:/#@@#\\:   ',
      '  <##@@@@@##>  ',
      '   .:\\#@@#/:   ',
      '     .\\##/     ',
    ],
  }),

  RAPID: Object.freeze({
    id: 'RAPID',
    name: 'Gale Fang',
    element: 'physical',
    color: '#34d399',
    accent: '#d1fae5',
    sourceMobId: 'mob_sprinter',
    sourceMobName: 'Razor Sprinter',
    sourceMobCue: 'Fast lean hunter that dashes and sprays razor wind-flechettes.',
    origin: 'alternating_knuckle_stream',
    formation: 'rapid succession of razor wind-needles slices out at blistering cadence',
    material: 'compressed emerald wind-blade flechettes with sharp slipstream',
    travel: 'ultra-fast dart stream allowing full sprint-strafing',
    contact: 'staccato slicing sparks with micro-knockback',
    result: 'high-mobility skirmisher rhythm built for non-stop footwork',
    playstyle: Object.freeze({
      preferredRange: 'mid',
      fireRhythm: 'rapid_stream',
      movementWhileAttacking: 1.12,
      defensiveCost: 'Low per-hit armor punch; relies on continuous sustained uptime.',
      crowdBehavior: 'Mows down low-HP runners while sprinting circles.',
      bossBehavior: 'Grants +12% firing strafe speed to weave bullet curtains effortlessly.',
      weakAgainst: 'High-armor tanks when no Brittle Shatter is active.',
    }),
    mechanics: Object.freeze({
      pattern: 'rapid_darts',
      cadenceMult: 0.56,
      moveSpeedMult: 1.12,
      count: 2,
      spreadRad: 0.08,
      speed: 13.4,
      radius: 10,
      lifeFrames: 56,
      dmgMult: 0.62,
      pierce: 0,
      bounce: 0,
      homing: 0,
      explodeRadius: 0,
      auraElement: 'physical',
    }),
    citadelUtility: Object.freeze({
      tag: 'gale_stride',
      label: 'Grants +12% Strafe Swiftness & Clears Swarms',
      interactsWith: Object.freeze(['rune_pylon']),
    }),
    tacticalTradeoff: 'Highest strafe mobility and cadence, trading single-hit armor punch.',
    rowsA: [
      '     ..---\\     ',
      ' ~~--===##@@>>> ',
      '     ..---/     ',
    ],
    rowsB: [
      '      ..--\\     ',
      '~~~--===##@@>>>>',
      '      ..--/     ',
    ],
  }),

  BOMB: Object.freeze({
    id: 'BOMB',
    name: 'Cinder Keg',
    element: 'fire',
    color: '#f43f5e',
    accent: '#fecdd3',
    sourceMobId: 'mob_pig_elite',
    sourceMobName: 'Sapper Boar',
    sourceMobCue: 'Heavy iron-banded sapper carrying lit gunpowder kegs.',
    origin: 'heavy_underhand_lob',
    formation: 'iron-hooped gunpowder keg with sizzling ASCII fuse arcs outward',
    material: 'cast-iron banded cask trailing burning sparks (`*\'~`)',
    travel: 'heavy slower shell that detonates on contact or fuse expiry',
    contact: 'wide shrapnel blast radius igniting all foes in blast zone',
    result: 'area-denial heavy ordnance with unmistakable punch',
    playstyle: Object.freeze({
      preferredRange: 'mid',
      fireRhythm: 'lobbed_mortar',
      movementWhileAttacking: 0.72,
      defensiveCost: 'Slow reload and heavy throw commitment; must lead moving foes.',
      crowdBehavior: 'Obliterates clustered waves in a single blast radius.',
      bossBehavior: 'Chunky burst + wide Fire Aura that clears boss adds simultaneously.',
      weakAgainst: 'Ultra-fast sprinters that sidestep slow mortar fuses.',
    }),
    mechanics: Object.freeze({
      pattern: 'mortar_burst',
      cadenceMult: 1.48,
      moveSpeedMult: 0.72,
      count: 1,
      spreadRad: 0.0,
      speed: 6.4,
      radius: 17,
      lifeFrames: 68,
      dmgMult: 1.95,
      pierce: 0,
      bounce: 0,
      homing: 0,
      explodeRadius: 92,
      auraElement: 'fire',
    }),
    citadelUtility: Object.freeze({
      tag: 'demolition_breach',
      label: 'Shatters Cracked Citadel Caches & Barricades',
      interactsWith: Object.freeze(['cracked_cache', 'frost_seal']),
    }),
    tacticalTradeoff: 'Colossal blast burst and demolition utility, at heavy -28% throw slowdown.',
    rowsA: [
      '      .,*\'~     ',
      '    ./[###]\\.   ',
      '   |[##@@@##]|  ',
      '   |[##@@@##]|  ',
      '    .\\[###]/.   ',
    ],
    rowsB: [
      '      .*\'~*     ',
      '    ./[###]\\.   ',
      '   |[##@#@##]|  ',
      '   |[##@@@##]|  ',
      '    .\\[###]/.   ',
    ],
  }),
});

export const MOB_TO_DROP_SKILL_MAP = Object.freeze({
  mob_wisp: 'FIRE',
  mob_nutcracker: 'ICE',
  mob_ghost: 'HOMING',
  mob_mech: 'PIERCE',
  mob_bee: 'TRI',
  mob_mirror: 'SPLIT',
  mob_sprinter: 'RAPID',
  mob_pig_elite: 'BOMB',
});

export const MOB_VS_PLAYER_SKILL_BALANCE = Object.freeze({
  speedMult: 0.56,
  dmgMult: 0.42,
  cadenceMult: 2.3,
  mobSpeedScale: 0.56,
  mobDamageScale: 0.42,
  mobCadenceScale: 2.3,
  mobCountCap: 1,
  note: 'Skill-bearing mobs fire the EXACT same dense-ASCII projectile art as the drop skill they carry, tuned slower (0.56x speed) and single-shot so the player clearly reads, dodges, and learns the projectile before claiming it.',
});

export function getDropSkillForMob(entityId) {
  if (!entityId) return null;
  return MOB_TO_DROP_SKILL_MAP[entityId] || null;
}

// ---------------------------------------------------------------------------
// 3. Full 36-Pair Kirby-64 Fused Combinations (Unique ASCII + Distinct Playstyle)
// ---------------------------------------------------------------------------

function makeComboKey(a, b) {
  const arr = [a || b, b || a].filter(Boolean).sort();
  return arr.join('+');
}

const FUSED_ASCII_TEMPLATES = Object.freeze({
  // Same-element doubles (8 escalated ultimate forms)
  'FIRE+FIRE': {
    name: 'Solar Furnace',
    concept: 'Superheated twin-core solar cauldron roaring forward',
    element: 'fire', color: '#ff6b00', accent: '#fef08a',
    playstyle: { preferredRange: 'close', fireRhythm: 'burst_salvo', movementWhileAttacking: 0.80, defensiveCost: 'Heavy furnace recoil; requires committed mid-close sweep.', crowdBehavior: 'Melts dense frontline clusters with roaring twin flame walls.', bossBehavior: 'Double-intensity Fire Aura melts Ice-primed bosses rapidly.', weakAgainst: 'Extreme long-range kiting bosses.' },
    mechanics: { pattern: 'flame_wave', cadenceMult: 1.15, moveSpeedMult: 0.80, count: 4, spreadRad: 0.34, speed: 7.8, radius: 19, lifeFrames: 74, dmgMult: 1.45, pierce: 1, explodeRadius: 56, auraElement: 'fire' },
    rowsA: ['   .,;*#####*;.   ', ' ,;*##@@(((@@##*; ', ';*##@@((@@@))@@##>', ' ,;*##@@(((@@##*; ', '   .,;*#####*;.   '],
    rowsB: ['  ,;*%#######%;.  ', ',;*%#@@((@))@@#%*;', '*%##@@((@@@))@@##>', ',;*%#@@((@))@@#%*;', '  ,;*%#######%;.  '],
  },
  'ICE+ICE': {
    name: 'Glacier Monolith',
    concept: 'Towering crystalline frost obelisk that shatters on impact',
    element: 'ice', color: '#0ea5e9', accent: '#f0f9ff',
    playstyle: { preferredRange: 'long', fireRhythm: 'charge_lance', movementWhileAttacking: 0.74, defensiveCost: 'Slow heavy draw; freezes an entire lane in return.', crowdBehavior: 'Pierces and deep-chills entire enemy columns.', bossBehavior: 'Massive Ice shard impact primes prolonged Ice Aura.', weakAgainst: 'Rapid flanking rushes while recharging.' },
    mechanics: { pattern: 'frost_lance', cadenceMult: 1.32, moveSpeedMult: 0.74, count: 1, spreadRad: 0, speed: 9.6, radius: 20, lifeFrames: 90, dmgMult: 2.25, pierce: 3, explodeRadius: 68, auraElement: 'ice' },
    rowsA: ['      .:/##\\:.    ', '   .:/*#@@@@#*\\:. ', '.:+**###@@@@@@###>', '   .:\\*#@@@@#*/:. ', '      .:\\##/:.    '],
    rowsB: ['       :/##\\:     ', '    :/*#@@@@#*\\:  ', ' :+**###@@@@@@####', '    :\\*#@@@@#*/:  ', '       :\\##/:     '],
  },
  'HOMING+HOMING': {
    name: 'Abyssal Flock',
    concept: 'Circling coven of hungry void eyes diving in spirals',
    element: 'void', color: '#a855f7', accent: '#f3e8ff',
    playstyle: { preferredRange: 'long', fireRhythm: 'seeking_volley', movementWhileAttacking: 1.10, defensiveCost: 'Delayed spiral lock-on; unstoppable once airborne.', crowdBehavior: 'Splits across every target on screen automatically.', bossBehavior: 'Continuous hands-free pursuit while dodging bullet hell.', weakAgainst: 'Sudden burst DPS checks.' },
    mechanics: { pattern: 'homing_swarm', cadenceMult: 1.18, moveSpeedMult: 1.10, count: 5, spreadRad: 0.95, speed: 7.2, radius: 13, lifeFrames: 125, dmgMult: 0.85, homing: 0.19, auraElement: 'void' },
    rowsA: ['  .(((#))).  ', ' ((#..@..#))>', '((#.@@@@@.#))', ' ((#..@..#))>', '  .(((#))).  '],
    rowsB: ['  .(((@))).  ', ' ((#.@@@.#))>', '((#.@@.@@.#))', ' ((#.@@@.#))>', '  .(((@))).  '],
  },
  'PIERCE+PIERCE': {
    name: 'Skyrail Spear',
    concept: 'Blinding twin-conductor railgun bolt spanning the arena',
    element: 'lightning', color: '#fde047', accent: '#ffffff',
    playstyle: { preferredRange: 'full_lane', fireRhythm: 'charge_lance', movementWhileAttacking: 0.64, defensiveCost: 'Rooted recoil frame; punishes careless firing timing.', crowdBehavior: 'Deletes any line of enemies wall-to-wall.', bossBehavior: 'Huge single-hit rail punch piercing shields and adds.', weakAgainst: 'Constant forced movement phases.' },
    mechanics: { pattern: 'chain_pierce', cadenceMult: 1.44, moveSpeedMult: 0.64, count: 1, spreadRad: 0, speed: 18.0, radius: 15, lifeFrames: 75, dmgMult: 2.55, pierce: 9, auraElement: 'lightning' },
    rowsA: ['    /\\/\\   /\\/\\    ', '===/====###@@@@###>', '====\\===###@@@@###>', '    \\/\\/   \\/\\/    '],
    rowsB: ['   /\\/\\   /\\/\\     ', '====\\===###@@@@###>', '===/====###@@@@###>', '   \\/\\/   \\/\\/     '],
  },
  'TRI+TRI': {
    name: 'Hydra Stinger Crown',
    concept: 'Six-barb venomous crown fan saturating close quarters',
    element: 'poison', color: '#22c55e', accent: '#ecfccb',
    playstyle: { preferredRange: 'point_blank', fireRhythm: 'burst_salvo', movementWhileAttacking: 0.96, defensiveCost: 'Wide spread requires bold close-in aggression for full damage.', crowdBehavior: 'Blankets an entire half-arena cone in barbed venom.', bossBehavior: 'Devastating point-blank 6-hit venom shotgun.', weakAgainst: 'Bosses with lethal close-range point-blank slams.' },
    mechanics: { pattern: 'fan_trident', cadenceMult: 1.05, moveSpeedMult: 0.96, count: 6, spreadRad: 0.78, speed: 8.8, radius: 12, lifeFrames: 58, dmgMult: 0.78, auraElement: 'poison' },
    rowsA: ['  .,/\\   .,/\\   ', ':=<%##\\:=<%##@@>', ':=<%##/:=<%##@@>', '  .,\\/   .,\\/   '],
    rowsB: ['   ,/\\    ,/\\   ', ':=<%##\\:=<%###@>', ':=<%##/:=<%###@>', '   ,\\/    ,\\/   '],
  },
  'SPLIT+SPLIT': {
    name: 'Kaleidoscope Saw',
    concept: 'Multi-bounce crystalline buzzsaw that shatters into cross-blades',
    element: 'void', color: '#f0abfc', accent: '#ffffff',
    playstyle: { preferredRange: 'mid', fireRhythm: 'orbital_sweep', movementWhileAttacking: 1.0, defensiveCost: 'Unpredictable bounce arcs demand reading arena geometry.', crowdBehavior: 'Fills enclosed rooms with ricocheting crystal blades.', bossBehavior: 'Multi-hit wall rebounds double effective damage.', weakAgainst: 'Targets pinned in dead center far from walls.' },
    mechanics: { pattern: 'splitter_prism', cadenceMult: 1.14, moveSpeedMult: 1.0, count: 3, spreadRad: 0.36, speed: 9.8, radius: 15, lifeFrames: 105, dmgMult: 1.02, bounce: 4, splitOnHit: true, auraElement: 'void' },
    rowsA: ['    ./\\  /\\.    ', ' .:/#@@\\/@@#\\:. ', '<###@@@@@@@@###>', ' .:\\#@@/\\@@#/:. ', '    .\\/  \\/.    '],
    rowsB: ['    /##\\/##\\    ', ' :/#@@@@@@@@#\\: ', '<###@@@**@@@###>', ' :\\#@@@@@@@@#/: ', '    \\##/\\##/    '],
  },
  'RAPID+RAPID': {
    name: 'Tempest Needlestorm',
    concept: 'Relentless twin-stream hurricane of razor wind needles',
    element: 'physical', color: '#10b981', accent: '#ecfdf5',
    playstyle: { preferredRange: 'mid', fireRhythm: 'rapid_stream', movementWhileAttacking: 1.18, defensiveCost: 'Featherweight hits; must keep tracking target continuously.', crowdBehavior: 'Hoses down swarms while sprinting at +18% combat speed.', bossBehavior: 'Fastest dodge-while-firing speed in the entire arsenal.', weakAgainst: 'Burst-window bosses that stay invulnerable between brief openings.' },
    mechanics: { pattern: 'rapid_darts', cadenceMult: 0.38, moveSpeedMult: 1.18, count: 2, spreadRad: 0.10, speed: 15.2, radius: 9, lifeFrames: 50, dmgMult: 0.52, auraElement: 'physical' },
    rowsA: ['  .,~---~,.  ', ' ~~==##@@>>> ', '~~~==##@@>>>>', ' ~~==##@@>>> ', '  .`~---~`.  '],
    rowsB: ['  ,:~---~:,  ', '~~~==##@@>>>>', ' ~~==##@@>>> ', '~~~==##@@>>>>', '  `:~---~:`  '],
  },
  'BOMB+BOMB': {
    name: 'Citadel Siege Mortar',
    concept: 'Colossal iron siege shell packed with twin powder charges',
    element: 'fire', color: '#e11d48', accent: '#fde047',
    playstyle: { preferredRange: 'mid', fireRhythm: 'lobbed_mortar', movementWhileAttacking: 0.62, defensiveCost: 'Heaviest movement penalty and longest reload in the game.', crowdBehavior: 'Single shell clears an entire swarm wave.', bossBehavior: 'Massive seismic chunk + shrapnel cluster burst.', weakAgainst: 'Agile teleporting bosses.' },
    mechanics: { pattern: 'mortar_burst', cadenceMult: 1.72, moveSpeedMult: 0.62, count: 1, spreadRad: 0, speed: 5.6, radius: 22, lifeFrames: 76, dmgMult: 2.85, explodeRadius: 136, splitOnHit: true, auraElement: 'fire' },
    rowsA: ['       .,*\'~*\'   ', '    ./[#####]\\.  ', '   |[##@@@@@##]| ', '   |[##@@*@@##]| ', '   |[##@@@@@##]| ', '    .\\[#####]/.  '],
    rowsB: ['       .*\'~*\'~   ', '    ./[#####]\\.  ', '   |[##@@*@@##]| ', '   |[##@@@@@##]| ', '   |[##@@*@@##]| ', '    .\\[#####]/.  '],
  },

  // Signature Cross-Element Kirby-64 Fusions (iconic, unmistakable fused forms!)
  'BOMB+FIRE': {
    name: 'Skyfire Cracker',
    concept: 'Ignited firework rocket shell bursting into aerial ember stars',
    element: 'fire', color: '#fb7185', accent: '#fef08a',
    playstyle: { preferredRange: 'long', fireRhythm: 'firework_cluster', movementWhileAttacking: 0.84, defensiveCost: 'Mid-flight fuse burst demands proper range spacing.', crowdBehavior: 'Rockets explode into firework star showers over swarms.', bossBehavior: 'Detonates into multi-star burst right on boss hitbox.', weakAgainst: 'Enemies hugging point-blank inside fuse arming distance.' },
    mechanics: { pattern: 'firework_cluster', cadenceMult: 1.24, moveSpeedMult: 0.84, count: 1, spreadRad: 0, speed: 9.8, radius: 16, lifeFrames: 52, dmgMult: 1.65, explodeRadius: 108, splitOnHit: true, auraElement: 'fire' },
    rowsA: ['     *  .,/\\    ', ' ~*\'~==[##@@\\   ', '~~*\'===[###@@>>>', ' ~*\'~==[##@@/   ', '     *  .`\\/    '],
    rowsB: ['    *\'  .,/\\    ', '~~*\'~==[##@@\\   ', ' ~*\'===[###@@>>>', '~~*\'~==[##@@/   ', '    *\'  .`\\/    '],
  },
  'FIRE+ICE': {
    name: 'Scald Geyser',
    concept: 'Pressurized frost-rimmed flame core erupting in scalding steam',
    element: 'fire', color: '#38bdf8', accent: '#fb923c',
    playstyle: { preferredRange: 'mid', fireRhythm: 'geyser_nova', movementWhileAttacking: 0.88, defensiveCost: 'Triggers immediate thermal shock on contact; shorter range.', crowdBehavior: 'Boils packs in alternating Ice+Fire shock ripples.', bossBehavior: 'Built-in Flash Melt catalyst dealing amplified thermal damage.', weakAgainst: 'Long-range snipers.' },
    mechanics: { pattern: 'geyser_nova', cadenceMult: 1.12, moveSpeedMult: 0.88, count: 2, spreadRad: 0.22, speed: 8.8, radius: 16, lifeFrames: 70, dmgMult: 1.48, explodeRadius: 72, auraElement: 'fire', secondaryAura: 'ice' },
    rowsA: ['   .:*#;,*:.    ', ' .:+*#@@@#*;:.  ', '::+*##@*@##*#>>>', ' .:+*#@@@#*;:.  ', '   .:*#;,*:.    '],
    rowsB: ['    :*#;,*:     ', '  :+*#@@@#*;:.  ', ' :+*##*@*##*#>>>', '  :+*#@@@#*;:.  ', '    :*#;,*:     '],
  },
  'ICE+PIERCE': {
    name: 'Permafrost Freezer',
    concept: 'Electrified glacial prism lance crackling with brittle shatter arcs',
    element: 'ice', color: '#67e8f9', accent: '#facc15',
    playstyle: { preferredRange: 'full_lane', fireRhythm: 'charge_lance', movementWhileAttacking: 0.80, defensiveCost: 'Measured charge cadence rewarded by armor-cracking pierce.', crowdBehavior: 'Freezes and shatters entire enemy files simultaneously.', bossBehavior: 'Self-primes Brittle Shatter (-30% boss armor!) in a single lane shot.', weakAgainst: 'Close encirclement.' },
    mechanics: { pattern: 'chain_pierce', cadenceMult: 1.24, moveSpeedMult: 0.80, count: 1, spreadRad: 0, speed: 13.8, radius: 15, lifeFrames: 82, dmgMult: 1.85, pierce: 5, auraElement: 'ice', secondaryAura: 'lightning' },
    rowsA: ['     /\\.:/\\     ', ' ~/\\+*##@@#*\\   ', '~/\\+*===##@@@>>>', ' ~\\/+*##@@#*/   ', '     \\/.:\\/     '],
    rowsB: ['    /\\ .:/\\     ', '~\\/\\+*##@@#*\\   ', '~/\\+*===##@@@>>>', '~\\/\\+*##@@#*/   ', '    \\/ .:\\/     '],
  },
  'BOMB+ICE': {
    name: 'Glacier Mine',
    concept: 'Frosted iron sea-mine that freezes and shatters outward on impact',
    element: 'ice', color: '#7dd3fc', accent: '#e0f2fe',
    playstyle: { preferredRange: 'close', fireRhythm: 'trap_mine', movementWhileAttacking: 0.90, defensiveCost: 'Drifts slowly like a sea-mine; enemies must walk into or be herded into it.', crowdBehavior: 'Anchors chokepoints and freezes entire rushing packs.', bossBehavior: 'Plant mines along boss charge paths for huge shatter chunks.', weakAgainst: 'Stationary turret bosses across the room.' },
    mechanics: { pattern: 'trap_mine', cadenceMult: 1.30, moveSpeedMult: 0.90, count: 2, spreadRad: 0.55, speed: 3.8, radius: 18, lifeFrames: 150, dmgMult: 1.90, explodeRadius: 112, auraElement: 'ice' },
    rowsA: ['     \\  |  /    ', '   .-*#####*-.  ', ' --*##@@*@@##*--', '   `-*#####*-\'  ', '     /  |  \\    '],
    rowsB: ['      \\ | /     ', '   .-+#####+-.  ', ' --+##@*@*@##+--', '   `-+#####+-\'  ', '      / | \\     '],
  },
  'BOMB+PIERCE': {
    name: 'Rail Detonator',
    concept: 'High-velocity shaped-charge bunker buster blasting along a rail',
    element: 'lightning', color: '#fbbf24', accent: '#f43f5e',
    playstyle: { preferredRange: 'full_lane', fireRhythm: 'charge_lance', movementWhileAttacking: 0.70, defensiveCost: 'Heavy kickback and long cooldown; massive payoff on line-up.', crowdBehavior: 'Punches through frontline mobs and detonates behind them.', bossBehavior: 'Triggers Arc Detonation right through boss shields.', weakAgainst: 'Fast erratic zig-zag adds.' },
    mechanics: { pattern: 'chain_pierce', cadenceMult: 1.42, moveSpeedMult: 0.70, count: 1, spreadRad: 0, speed: 13.5, radius: 16, lifeFrames: 76, dmgMult: 2.15, pierce: 3, explodeRadius: 98, auraElement: 'lightning', secondaryAura: 'fire' },
    rowsA: ['   /\\  /[##]\\   ', '==/===[##@@@#\\  ', '==\\===[##@@@@#>>', '   \\/  \\[##]/   '],
    rowsB: ['  /\\   /[##]\\   ', '==\\===[##@@@#\\  ', '==/===[##@@@@#>>', '  \\/   \\[##]/   '],
  },
  'FIRE+PIERCE': {
    name: 'Plasma Javelin',
    concept: 'White-hot superheated lance trailing lightning arcs and embers',
    element: 'fire', color: '#f97316', accent: '#fde047',
    playstyle: { preferredRange: 'long', fireRhythm: 'charge_lance', movementWhileAttacking: 0.82, defensiveCost: 'Narrow piercing beam requires accurate lead.', crowdBehavior: 'Ignites and blasts an entire lane via Arc Detonation.', bossBehavior: 'High-speed piercing bolt that self-triggers explosive reactions.', weakAgainst: 'Wide encirclement.' },
    mechanics: { pattern: 'chain_pierce', cadenceMult: 1.18, moveSpeedMult: 0.82, count: 1, spreadRad: 0, speed: 14.8, radius: 14, lifeFrames: 78, dmgMult: 1.80, pierce: 5, explodeRadius: 60, auraElement: 'fire', secondaryAura: 'lightning' },
    rowsA: ['     /\\;*#\\     ', ' ~/\\;*##@@@##>  ', '~/\\;*===##@@@@>>', ' ~\\/;*##@@@##>  ', '     \\/;*#/     '],
    rowsB: ['    /\\ ;*#\\     ', '~\\/\\;*##@@@##>> ', '~/\\;*===##@@@@>>', '~\\/\\;*##@@@##>> ', '    \\/ ;*#/     '],
  },
  'FIRE+TRI': {
    name: 'Blight Torch',
    concept: 'Three-prong burning venom-brand that ignites toxic fumes',
    element: 'poison', color: '#84cc16', accent: '#fb923c',
    playstyle: { preferredRange: 'close', fireRhythm: 'burst_salvo', movementWhileAttacking: 0.96, defensiveCost: 'Close cone engagement to bathe targets in burning acid.', crowdBehavior: 'Triggers Blight Ignition bursts across entire front packs.', bossBehavior: 'High sustained burning-venom DoT pressure.', weakAgainst: 'Long-range artillery bosses.' },
    mechanics: { pattern: 'fan_trident', cadenceMult: 1.0, moveSpeedMult: 0.96, count: 3, spreadRad: 0.40, speed: 9.2, radius: 14, lifeFrames: 64, dmgMult: 1.18, explodeRadius: 52, auraElement: 'poison', secondaryAura: 'fire' },
    rowsA: ['   .,;*./\\     ', ' :.,*<%##@@\\   ', ':.,;*<%###@@>>>', ' :.,*<%##@@/   ', '   .,;*.\\/     '],
    rowsB: ['    ,;*./\\     ', '  .,*<%##@@\\   ', ' .,;*<%###@@>>>', '  .,*<%##@@/   ', '    ,;*./\\     '],
  },
  'HOMING+TRI': {
    name: 'Swarm Fang',
    concept: 'Homing hornet-barb cluster curving into exposed flanks',
    element: 'poison', color: '#4ade80', accent: '#c084fc',
    playstyle: { preferredRange: 'mid', fireRhythm: 'seeking_volley', movementWhileAttacking: 1.06, defensiveCost: 'Lower velocity requires giving barbs room to curve.', crowdBehavior: 'Tri-barbs peel apart to hunt 3 different mobs at once.', bossBehavior: 'All 3 curving barbs converge on boss back during dashes.', weakAgainst: 'Wall-blocked narrow corridors.' },
    mechanics: { pattern: 'homing_swarm', cadenceMult: 1.04, moveSpeedMult: 1.06, count: 4, spreadRad: 0.62, speed: 7.8, radius: 12, lifeFrames: 108, dmgMult: 0.90, homing: 0.16, auraElement: 'poison', secondaryAura: 'void' },
    rowsA: ['   .(./\\).   ', ' .((<##@@\\))>', '.((<<###@@>>>', ' .((<##@@/))>', '   .(.\\/).   '],
    rowsB: ['   .((/\\)).  ', ' .((<###@\\))>', '.((<<###@@@>>', ' .((<###@/))>', '   .((\\/)).  '],
  },
  'RAPID+SPLIT': {
    name: 'Sawblade Gale',
    concept: 'Rapid-fire ricocheting emerald cutter discs shredding rooms',
    element: 'physical', color: '#34d399', accent: '#f0abfc',
    playstyle: { preferredRange: 'mid', fireRhythm: 'rapid_stream', movementWhileAttacking: 1.14, defensiveCost: 'Low single-disc impact; builds overwhelming blender pressure.', crowdBehavior: 'Turns arena walls into a ricochet meat-grinder.', bossBehavior: 'Ultra-mobile strafing fire that banks extra hits off walls.', weakAgainst: 'Open fields with distant walls.' },
    mechanics: { pattern: 'splitter_prism', cadenceMult: 0.64, moveSpeedMult: 1.14, count: 2, spreadRad: 0.16, speed: 12.2, radius: 12, lifeFrames: 82, dmgMult: 0.74, bounce: 2, splitOnHit: true, auraElement: 'void' },
    rowsA: ['   ./##\\.   ', ' ~</#@@#\\>~ ', ' ~<\\#@@#/>~ ', '   .\\##/.   '],
    rowsB: ['   .\\##/.   ', ' ~</@@@@\\>~ ', ' ~<\\@@@@/>~ ', '   ./##\\.   '],
  },
});

function buildComboCitadelUtility(idA, idB, mechanics = {}) {
  const A = BASE_DROP_SKILLS_8[idA] || BASE_DROP_SKILLS_8.FIRE;
  const B = BASE_DROP_SKILLS_8[idB] || A;
  const interacts = Array.from(new Set([
    ...(A.citadelUtility?.interactsWith || []),
    ...(B.citadelUtility?.interactsWith || []),
  ]));
  const movePct = Math.round(((mechanics.moveSpeedMult ?? 1.0) - 1.0) * 100);
  const moveDesc = movePct >= 5
    ? `+${movePct}% evasion stride`
    : movePct <= -12
      ? `${movePct}% heavy brace`
      : 'balanced poise';
  return Object.freeze({
    tag: `${A.citadelUtility?.tag || 'breach'}+${B.citadelUtility?.tag || 'utility'}`,
    label: idA === idB
      ? `Apex ${A.citadelUtility?.label || 'Citadel Mastery'}`
      : `${A.name} + ${B.name}: ${interacts.join(' / ').replace(/_/g, ' ') || 'citadel resonance'}`,
    tacticalSummary: `${moveDesc} · cadence ${mechanics.cadenceMult || 1}x · power ${mechanics.dmgMult || 1}x`,
    interactsWith: Object.freeze(interacts),
  });
}

function buildDynamicFusedCombo(idA, idB) {
  const key = makeComboKey(idA, idB);
  if (FUSED_ASCII_TEMPLATES[key]) {
    const t = FUSED_ASCII_TEMPLATES[key];
    return Object.freeze({
      key,
      comboKey: key,
      idA,
      idB,
      isCombo: true,
      name: t.name,
      concept: t.concept,
      element: t.element,
      colorA: BASE_DROP_SKILLS_8[idA]?.color || t.color,
      colorB: BASE_DROP_SKILLS_8[idB]?.color || t.accent,
      color: t.color,
      accent: t.accent,
      playstyle: Object.freeze({ ...t.playstyle }),
      mechanics: Object.freeze({ ...t.mechanics }),
      citadelUtility: buildComboCitadelUtility(idA, idB, t.mechanics),
      tacticalTradeoff: t.playstyle?.defensiveCost || 'Balanced dual-element fusion.',
      rowsA: t.rowsA,
      rowsB: t.rowsB,
    });
  }

  // Deterministic handcrafted fusion synthesis for every remaining pair so ALL 36 pairs have
  // unique names, genuinely fused dual-ingredient ASCII glyphs, and distinct playstyles!
  const A = BASE_DROP_SKILLS_8[idA] || BASE_DROP_SKILLS_8.FIRE;
  const B = BASE_DROP_SKILLS_8[idB] || BASE_DROP_SKILLS_8.ICE;
  const PAIR_NAMES = {
    'BOMB+HOMING':   ['Rift Seeker Keg', 'Self-guided void warhead hunting clusters', 'void'],
    'BOMB+RAPID':    ['Flak Popper', 'Rapid-fire whistling mini-grenades blanketing mid-range', 'fire'],
    'BOMB+SPLIT':    ['Shrapnel Prism', 'Faceted demolition shell bursting into ricochet splinters', 'fire'],
    'BOMB+TRI':      ['Blight Mortar', 'Triple-lobed toxic cluster cask carpeting floor zones', 'poison'],
    'FIRE+HOMING':   ['Will-o-Wisp', 'Circling sentient flame-eyes curving around cover', 'fire'],
    'FIRE+RAPID':    ['Ember Jetstream', 'High-cadence blowtorch stream of scorching cinder darts', 'fire'],
    'FIRE+SPLIT':    ['Cinder Prism', 'Burning mirror-disc fracturing into fire-shards on walls', 'fire'],
    'HOMING+ICE':    ['Wraith Icicle', 'Seeking glacial crescent curving toward fleeing targets', 'ice'],
    'HOMING+PIERCE': ['Arc Seeker', 'Guided lightning harpoon banking through multiple targets', 'lightning'],
    'HOMING+RAPID':  ['Gale Wisps', 'Rapid stream of nimble auto-tracking wind needles', 'void'],
    'HOMING+SPLIT':  ['Phantom Ricochet', 'Seeking mirror-shards that split and re-acquire targets', 'void'],
    'ICE+RAPID':     ['Hailstone Flurry', 'Blistering machine-gun sleet of razor ice needles', 'ice'],
    'ICE+SPLIT':     ['Frost Kaleidoscope', 'Refracting crystal snowflake splitting into ricochet spears', 'ice'],
    'ICE+TRI':       ['Frostbite Barb', 'Three-prong glacial venom spikes inducing Frostbite Rot', 'ice'],
    'PIERCE+RAPID':  ['Needle Rail', 'Hyper-cadence piercing micro-bolts tearing straight lanes', 'lightning'],
    'PIERCE+SPLIT':  ['Prism Railgun', 'High-velocity laser-crystal bouncing off walls at full speed', 'lightning'],
    'PIERCE+TRI':    ['Volt Trident', 'Three-tine electrified venom fork piercing frontline ranks', 'lightning'],
    'RAPID+TRI':     ['Hornet Barrage', 'Rapid three-stinger gale burst shredding close-mid foes', 'poison'],
    'SPLIT+TRI':     ['Briar Ricochet', 'Bouncing barbed crystal triad saturating rooms with poison', 'poison'],
  };
  const meta = PAIR_NAMES[key] || [`${A.name.split(' ')[0]} ${B.name.split(' ')[1] || 'Fusion'}`, `Fused ${A.name} + ${B.name}`, A.element];
  const [name, concept, element] = meta;

  // Fuse ASCII geometry from BOTH ingredients (outer silhouette of A + core/tip of B)
  const topA = A.rowsA[0] || '   .,*##*,.   ';
  const botA = A.rowsA[A.rowsA.length - 1] || '   .,*##*,.   ';
  const midA = A.rowsA[Math.floor(A.rowsA.length / 2)] || '==###@@>>>';
  const midB = B.rowsA[Math.floor(B.rowsA.length / 2)] || '==###@@>>>';
  const fusedRowsA = [
    topA.slice(0, 14),
    ` .${midA.trim().slice(0, 6)}##${midB.trim().slice(-5)} `,
    `<=${midA.trim().slice(0, 5)}@@${midB.trim().slice(-6)}>`,
    ` .${midA.trim().slice(0, 6)}##${midB.trim().slice(-5)} `,
    botA.slice(0, 14),
  ];
  const fusedRowsB = [
    topA.slice(0, 14).replace(/=/g, '*'),
    ` :${midA.trim().slice(0, 6)}#@${midB.trim().slice(-5)} `,
    `<=${midA.trim().slice(0, 5)}*@${midB.trim().slice(-6)}>`,
    ` :${midA.trim().slice(0, 6)}#@${midB.trim().slice(-5)} `,
    botA.slice(0, 14).replace(/=/g, '*'),
  ];

  const mA = A.mechanics;
  const mB = B.mechanics;
  const moveSpeedMult = Number(((mA.moveSpeedMult + mB.moveSpeedMult) * 0.5).toFixed(2));
  const cadenceMult = Number(((mA.cadenceMult + mB.cadenceMult) * 0.48).toFixed(2));
  const explodeRadius = Math.max(mA.explodeRadius || 0, mB.explodeRadius || 0);
  const homing = Math.max(mA.homing || 0, mB.homing || 0);
  const pierce = Math.max(mA.pierce || 0, mB.pierce || 0) + (idA === 'PIERCE' || idB === 'PIERCE' ? 1 : 0);
  const bounce = Math.max(mA.bounce || 0, mB.bounce || 0);
  const splitOnHit = Boolean(mA.splitOnHit || mB.splitOnHit);
  const count = Math.min(5, Math.max(mA.count, mB.count) + (idA === 'TRI' || idB === 'TRI' ? 1 : 0));
  const speed = Number(((mA.speed + mB.speed) * 0.52).toFixed(1));
  const dmgMult = Number((((mA.dmgMult + mB.dmgMult) * 0.56)).toFixed(2));
  const pattern = explodeRadius > 0
    ? 'mortar_burst'
    : homing > 0
      ? 'homing_swarm'
      : pierce >= 3
        ? 'chain_pierce'
        : splitOnHit
          ? 'splitter_prism'
          : cadenceMult < 0.78
            ? 'rapid_darts'
            : 'fan_trident';

  const preferredRange = pattern === 'chain_pierce' ? 'full_lane' : pattern === 'homing_swarm' ? 'long' : count >= 4 ? 'close' : 'mid';
  const fireRhythm = pattern === 'mortar_burst' ? 'lobbed_mortar' : pattern === 'rapid_darts' ? 'rapid_stream' : pattern === 'homing_swarm' ? 'seeking_volley' : pattern === 'chain_pierce' ? 'charge_lance' : 'burst_salvo';

  return Object.freeze({
    key,
    comboKey: key,
    idA,
    idB,
    isCombo: true,
    name,
    concept,
    element,
    colorA: A.color,
    colorB: B.color,
    color: A.color,
    accent: B.accent,
    playstyle: Object.freeze({
      preferredRange,
      fireRhythm,
      movementWhileAttacking: moveSpeedMult,
      defensiveCost: moveSpeedMult < 0.85 ? 'Heavier stance slows strafing during release.' : 'Fluid footwork; requires managing dual-element spacing.',
      crowdBehavior: `${A.playstyle.crowdBehavior.split('.')[0]} fused with ${B.name.toLowerCase()} geometry.`,
      bossBehavior: `Applies ${A.element} + ${B.element} pressure (${pattern.replace(/_/g, ' ')}).`,
      weakAgainst: preferredRange === 'close' ? 'Point-blank slam bosses.' : 'Hyper-mobile flankers.',
    }),
    mechanics: Object.freeze({
      pattern,
      cadenceMult,
      moveSpeedMult,
      count,
      spreadRad: count > 1 ? Math.max(0.14, Math.max(mA.spreadRad, mB.spreadRad)) : 0,
      speed,
      radius: Math.max(mA.radius, mB.radius),
      lifeFrames: Math.round((mA.lifeFrames + mB.lifeFrames) * 0.52),
      dmgMult,
      pierce,
      bounce,
      homing,
      splitOnHit,
      explodeRadius,
      auraElement: A.element !== 'physical' ? A.element : B.element,
      secondaryAura: (B.element !== 'physical' && B.element !== A.element) ? B.element : null,
    }),
    citadelUtility: buildComboCitadelUtility(idA, idB, { moveSpeedMult, cadenceMult, dmgMult }),
    tacticalTradeoff: moveSpeedMult < 0.85
      ? 'Heavy dual-cast recoil exchanged for overwhelming burst control.'
      : 'Agile dual-element weaving tuned for sustained Citadel pressure.',
    rowsA: fusedRowsA,
    rowsB: fusedRowsB,
  });
}

const _COMBO_CATALOG = {};
const _BASE_IDS = Object.keys(BASE_DROP_SKILLS_8);
for (let i = 0; i < _BASE_IDS.length; i++) {
  for (let j = i; j < _BASE_IDS.length; j++) {
    const c = buildDynamicFusedCombo(_BASE_IDS[i], _BASE_IDS[j]);
    _COMBO_CATALOG[c.key] = c;
  }
}

export const DROP_SKILL_COMBINATIONS_36 = Object.freeze(_COMBO_CATALOG);

export function resolveFullDropSkillSpec(slotA, slotB) {
  if (!slotA && !slotB) return null;
  if (slotA && slotB) {
    const key = makeComboKey(slotA, slotB);
    return DROP_SKILL_COMBINATIONS_36[key] || buildDynamicFusedCombo(slotA, slotB);
  }
  const singleId = slotA || slotB;
  const base = BASE_DROP_SKILLS_8[singleId] || BASE_DROP_SKILLS_8.FIRE;
  return {
    key: singleId,
    comboKey: singleId,
    idA: singleId,
    idB: null,
    isCombo: false,
    name: base.name,
    concept: base.result,
    element: base.element,
    colorA: base.color,
    colorB: base.accent,
    color: base.color,
    accent: base.accent,
    playstyle: base.playstyle,
    mechanics: base.mechanics,
    citadelUtility: base.citadelUtility,
    tacticalTradeoff: base.tacticalTradeoff,
    rowsA: base.rowsA,
    rowsB: base.rowsB,
  };
}

// ---------------------------------------------------------------------------
// 4. Elemental Aura States & Order-Dependent Reactions (Original KIZUNA)
// ---------------------------------------------------------------------------

export const ELEMENTAL_REACTIONS_CATALOG = Object.freeze({
  flash_melt: Object.freeze({
    id: 'flash_melt',
    name: 'Flash Melt',
    existingAura: 'ice',
    triggerElement: 'fire',
    orderMatters: true,
    dmgMult: 2.0,
    mult: 2.0,
    aoeRadius: 56,
    colorHex: '#fb923c',
    desc: 'Fire striking Ice-chilled prey super-melts for 2.0x amplified burst damage.',
  }),
  quench_vapor: Object.freeze({
    id: 'quench_vapor',
    name: 'Quench Vapor',
    existingAura: 'fire',
    triggerElement: 'ice',
    orderMatters: true,
    dmgMult: 1.5,
    mult: 1.5,
    aoeRadius: 68,
    chillFrames: 180,
    colorHex: '#7dd3fc',
    desc: 'Ice quenching a burning foe deals 1.5x steam burst and deeply chills for 3s.',
  }),
  arc_detonation: Object.freeze({
    id: 'arc_detonation',
    name: 'Arc Detonation',
    pair: ['fire', 'lightning'],
    orderMatters: false,
    dmgMult: 1.45,
    mult: 1.45,
    aoeRadius: 96,
    knockbackPx: 26,
    colorHex: '#facc15',
    desc: 'Fire + Lightning violently overloads in a 96px concussive blast.',
  }),
  brittle_shatter: Object.freeze({
    id: 'brittle_shatter',
    name: 'Brittle Shatter',
    pair: ['ice', 'lightning'],
    orderMatters: false,
    dmgMult: 1.30,
    mult: 1.30,
    aoeRadius: 72,
    shredFrames: 300,
    shredMult: 1.30,
    colorHex: '#67e8f9',
    desc: 'Ice + Lightning fractures armor, increasing all damage taken by +30% for 5s.',
  }),
  blight_ignition: Object.freeze({
    id: 'blight_ignition',
    name: 'Blight Ignition',
    pair: ['fire', 'poison'],
    orderMatters: false,
    dmgMult: 1.55,
    mult: 1.55,
    aoeRadius: 84,
    burnTicks: 180,
    colorHex: '#a3e635',
    desc: 'Fire + Poison detonates toxic vapor for 84px caustic fire splash.',
  }),
  frostbite_rot: Object.freeze({
    id: 'frostbite_rot',
    name: 'Frostbite Rot',
    pair: ['ice', 'poison'],
    orderMatters: false,
    dmgMult: 1.35,
    mult: 1.35,
    aoeRadius: 64,
    chillFrames: 210,
    shredFrames: 240,
    shredMult: 1.22,
    colorHex: '#34d399',
    desc: 'Ice + Poison freezes necrotic lesions: chills target & cracks armor (+22% dmg taken).',
  }),
  volt_catalyze: Object.freeze({
    id: 'volt_catalyze',
    name: 'Volt Catalyze',
    pair: ['lightning', 'poison'],
    orderMatters: false,
    dmgMult: 1.40,
    mult: 1.40,
    aoeRadius: 118,
    chainCount: 3,
    colorHex: '#bef264',
    desc: 'Lightning + Poison arcs toxic volts to up to 3 nearby enemies.',
  }),
  rift_implosion: Object.freeze({
    id: 'rift_implosion',
    name: 'Rift Implosion',
    involvesVoid: true,
    orderMatters: false,
    dmgMult: 1.42,
    mult: 1.42,
    aoeRadius: 112,
    pullPx: 38,
    colorHex: '#c084fc',
    desc: 'Void + any element collapses space inward, pulling nearby foes into a 1.42x echo.',
  }),
});

export function resolveElementalReaction(existingAura, incomingElement) {
  const prev = String(existingAura || '').toLowerCase();
  const next = String(incomingElement || '').toLowerCase();
  if (!prev || !next || prev === 'physical' || next === 'physical' || prev === next) return null;

  if (prev === 'ice' && next === 'fire') return ELEMENTAL_REACTIONS_CATALOG.flash_melt;
  if (prev === 'fire' && next === 'ice') return ELEMENTAL_REACTIONS_CATALOG.quench_vapor;
  if (prev === 'void' || next === 'void') return ELEMENTAL_REACTIONS_CATALOG.rift_implosion;

  const pair = [prev, next].sort().join('+');
  if (pair === 'fire+lightning') return ELEMENTAL_REACTIONS_CATALOG.arc_detonation;
  if (pair === 'ice+lightning') return ELEMENTAL_REACTIONS_CATALOG.brittle_shatter;
  if (pair === 'fire+poison') return ELEMENTAL_REACTIONS_CATALOG.blight_ignition;
  if (pair === 'ice+poison') return ELEMENTAL_REACTIONS_CATALOG.frostbite_rot;
  if (pair === 'lightning+poison') return ELEMENTAL_REACTIONS_CATALOG.volt_catalyze;
  return null;
}

export function applyElementalAuraAndReaction(state, enemy, incomingElement, baseDamage = 10, eleDmgPct = 0, heroForm = 'base') {
  if (!enemy || !incomingElement || incomingElement === 'physical') {
    return { triggered: false, reaction: null, bonusDamage: 0, totalDamage: 0, auraElement: enemy?.auraElement || null };
  }
  const el = String(incomingElement).toLowerCase();
  if (!ELEMENT_ASCII_PALETTES[el]) {
    return { triggered: false, reaction: null, bonusDamage: 0, totalDamage: 0, auraElement: enemy.auraElement || null };
  }

  const activeAura = enemy.auraFrames > 0 ? (enemy.auraElement || enemy.elementalAura) : null;
  const reaction = resolveElementalReaction(activeAura, el);
  if (!reaction) {
    enemy.auraElement = el;
    enemy.elementalAura = el;
    enemy.auraFrames = 300;
    return { triggered: false, reaction: null, bonusDamage: 0, totalDamage: baseDamage, auraElement: el };
  }

  // Consume aura on reaction!
  enemy.auraElement = null;
  enemy.elementalAura = null;
  enemy.auraFrames = 0;

  // Item affixes & 3-piece Set Avatar Forms directly amplify reactions
  const formBonus = (
    (heroForm === 'sunfire' && (reaction.id === 'flash_melt' || reaction.id === 'blight_ignition' || reaction.id === 'arc_detonation')) ||
    (heroForm === 'ice' && (reaction.id === 'quench_vapor' || reaction.id === 'brittle_shatter' || reaction.id === 'frostbite_rot')) ||
    (heroForm === 'tempest' && (reaction.id === 'arc_detonation' || reaction.id === 'brittle_shatter' || reaction.id === 'volt_catalyze')) ||
    (heroForm === 'swarm' && (reaction.id === 'blight_ignition' || reaction.id === 'frostbite_rot' || reaction.id === 'volt_catalyze')) ||
    (heroForm === 'void' && reaction.id === 'rift_implosion')
  ) ? 0.25 : 0;
  const eleScale = 1 + Math.max(0, Number(eleDmgPct) || 0) / 100 + formBonus;
  const totalDamage = Math.max(8, Math.round(baseDamage * reaction.dmgMult * eleScale));
  const bonusDamage = Math.max(6, Math.round(baseDamage * (reaction.dmgMult - 1 + 0.35) * eleScale));

  if (reaction.chillFrames) {
    enemy.chillFrames = Math.max(enemy.chillFrames || 0, reaction.chillFrames);
  }
  if (reaction.shredFrames) {
    enemy.armorShredFrames = Math.max(enemy.armorShredFrames || 0, reaction.shredFrames);
    enemy.armorShredMult = Math.max(enemy.armorShredMult || 1, reaction.shredMult || 1.25);
  }

  // AoE splash / pull / chain on nearby enemies
  const enemies = state?.enemies || [];
  let chained = 0;
  for (let i = 0; i < enemies.length; i++) {
    const other = enemies[i];
    if (!other || other === enemy || other.dead || other.hp <= 0) continue;
    const dist = Math.hypot(other.x - enemy.x, other.y - enemy.y);
    if (dist <= (reaction.aoeRadius || 72)) {
      if (reaction.chainCount && chained >= reaction.chainCount) continue;
      other.hp = Math.max(0, other.hp - Math.round(bonusDamage * 0.55));
      other.hitFlashFrames = 5;
      if (reaction.pullPx && dist > 16) {
        const nx = (enemy.x - other.x) / dist;
        const ny = (enemy.y - other.y) / dist;
        other.x += nx * Math.min(reaction.pullPx, dist - 14);
        other.y += ny * Math.min(reaction.pullPx, dist - 14);
      } else if (reaction.knockbackPx && dist > 1) {
        const nx = (other.x - enemy.x) / dist;
        const ny = (other.y - enemy.y) / dist;
        other.x += nx * reaction.knockbackPx;
        other.y += ny * reaction.knockbackPx;
      }
      chained++;
    }
  }

  if (state?.events) {
    state.events.push({
      type: 'elementalReaction',
      reactionId: reaction.id,
      reactionName: reaction.name,
      element: el,
      x: enemy.x,
      y: enemy.y,
      bonusDamage,
      totalDamage,
      colorHex: reaction.colorHex,
    });
  }
  return { triggered: true, reaction, bonusDamage, totalDamage, auraElement: null };
}

// ---------------------------------------------------------------------------
// 5. LRU-Cached Dense ASCII Projectile Stamp Rasterizer (Zero Hot-Loop Alloc)
// ---------------------------------------------------------------------------

const _ASCII_STAMP_CACHE = new Map();
const _MAX_ASCII_STAMPS = 160;

export function resolvePlayerProjectileVisualSpec(pr) {
  if (!pr) return null;
  if (pr.dropComboKey) {
    const parts = String(pr.dropComboKey).split('+');
    const spec = parts.length === 2
      ? resolveFullDropSkillSpec(parts[0], parts[1])
      : resolveFullDropSkillSpec(parts[0], null);
    if (spec) {
      const pal = ELEMENT_ASCII_PALETTES[spec.element] || ELEMENT_ASCII_PALETTES.fire;
      return {
        key: `drop:${spec.key}`,
        rowsA: spec.rowsA,
        rowsB: spec.rowsB,
        coreHex: spec.accent || pal.core,
        midHex: spec.color || pal.mid,
        edgeHex: pal.edge,
        scale: Math.max(0.85, Math.min(1.55, (pr.radius || 14) / 13.5)),
      };
    }
  }

  if (pr.kind === 'spell' && !pr.dropComboKey) {
    const itemSpec = resolveItemSpellVisualSpec(pr.item || pr.spriteKey || pr.spellKey || pr);
    if (itemSpec) {
      return {
        key: itemSpec.key,
        rowsA: itemSpec.rowsA,
        rowsB: itemSpec.rowsB,
        rowsC: itemSpec.rowsC,
        motif: itemSpec.motif,
        archetype: itemSpec.archetype,
        trailGlyphs: itemSpec.trailGlyphs,
        trailHex: itemSpec.trailHex,
        coreHex: itemSpec.coreHex,
        midHex: pr.colorHex || itemSpec.midHex,
        edgeHex: itemSpec.edgeHex,
        scale: Math.max(0.88, Math.min(1.52, itemSpec.scale || ((pr.radius || 12) / 12.5))),
        itemSpellSpec: itemSpec,
      };
    }
  }

  const element = String(pr.element || 'physical').toLowerCase();
  const weaponType = pr.weaponType || (pr.kind === 'spell' ? 'Staff' : 'Fist');
  const pal = ELEMENT_ASCII_PALETTES[element] || ELEMENT_ASCII_PALETTES.physical;
  const tpl = (weaponType === 'Wand' || weaponType === 'Staff') && ELEMENTAL_PROJECTILE_FORMS[element]
    ? ELEMENTAL_PROJECTILE_FORMS[element]
    : (PLAYER_WEAPON_PROJECTILES[weaponType] || ELEMENTAL_PROJECTILE_FORMS[element] || PLAYER_WEAPON_PROJECTILES.Fist);

  return {
    key: `wp:${weaponType}:${element}`,
    rowsA: tpl.rowsA,
    rowsB: tpl.rowsB,
    coreHex: pal.core,
    midHex: pr.colorHex || pal.mid,
    edgeHex: pal.edge,
    scale: Math.max(0.82, Math.min(1.45, (pr.radius || 12) / 12.5)),
  };
}

export function getDenseAsciiProjectileStamp(spec, frameIdx = 0) {
  if (!spec || typeof document === 'undefined' || !document.createElement) return null;
  const f = frameIdx % 2 === 1 ? 1 : 0;
  const cacheKey = `${spec.key}:${spec.midHex}:${f}`;
  if (_ASCII_STAMP_CACHE.has(cacheKey)) {
    return _ASCII_STAMP_CACHE.get(cacheKey);
  }

  const rows = (f === 1 && spec.rowsB) ? spec.rowsB : spec.rowsA;
  if (!Array.isArray(rows) || rows.length === 0) return null;
  const maxCols = rows.reduce((m, r) => Math.max(m, r.length), 1);
  const cellW = 5.4;
  const cellH = 8.0;
  const pad = 4;
  const dpr = 2;
  const logicalW = Math.ceil(maxCols * cellW + pad * 2);
  const logicalH = Math.ceil(rows.length * cellH + pad * 2);

  const canvas = document.createElement('canvas');
  canvas.width = Math.max(8, logicalW * dpr);
  canvas.height = Math.max(8, logicalH * dpr);
  const ctx = canvas.getContext?.('2d');
  if (!ctx) return null;

  ctx.save();
  ctx.scale(dpr, dpr);

  // Pure glyph rendering with crisp dark ink stroke outline (no background cell boxes)
  ctx.font = '800 8.5px "JetBrains Mono", Consolas, monospace';
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';

  const coreChars = new Set(['@', '>', '<', '*']);
  const midChars = new Set(['#', '%', '=', '+', '|', '[', ']', '(', ')']);

  for (let r = 0; r < rows.length; r++) {
    const line = rows[r];
    const y = pad + r * cellH;
    for (let c = 0; c < line.length; c++) {
      const ch = line[c];
      if (ch === ' ') continue;
      const x = pad + c * cellW;
      if (typeof ctx.strokeText === 'function') {
        ctx.lineJoin = 'round';
        ctx.lineWidth = 2.0;
        ctx.strokeStyle = '#05080f';
        ctx.strokeText(ch, x, y);
      }
      if (coreChars.has(ch)) ctx.fillStyle = spec.coreHex;
      else if (midChars.has(ch)) ctx.fillStyle = spec.midHex;
      else ctx.fillStyle = spec.edgeHex;
      ctx.fillText(ch, x, y);
    }
  }
  ctx.restore();

  if (_ASCII_STAMP_CACHE.size >= _MAX_ASCII_STAMPS) {
    const first = _ASCII_STAMP_CACHE.keys().next().value;
    _ASCII_STAMP_CACHE.delete(first);
  }
  const entry = { canvas, width: logicalW, height: logicalH };
  _ASCII_STAMP_CACHE.set(cacheKey, entry);
  return entry;
}

const _PLAYER_WAKE_GLYPHS = Object.freeze(['*', '+', '~', ':', '.']);

export function drawDenseAsciiPlayerProjectile(ctx, pr, stateTick = 0) {
  if (!ctx || !pr) return false;
  const spec = resolvePlayerProjectileVisualSpec(pr);
  if (!spec) return false;
  if (spec.itemSpellSpec && pr.kind === 'spell' && !pr.dropComboKey) {
    return drawTailoredItemSpellProjectile(ctx, pr, stateTick, { spec: spec.itemSpellSpec });
  }

  const hasVel = Number.isFinite(pr.vx) && Number.isFinite(pr.vy) && (Math.abs(pr.vx) > 0.01 || Math.abs(pr.vy) > 0.01);
  const angle = hasVel ? Math.atan2(pr.vy, pr.vx) : (Number.isFinite(pr.angle) ? pr.angle : 0);
  const life = pr.lifeFrames || stateTick || 0;
  const frameIdx = Math.floor(life / 5) % 2;

  // Zero-GC pre-allocated 5-slot trail ring buffer for tight geometric slipstream wake
  if (!pr._pTrailX) {
    pr._pTrailX = new Float32Array(5);
    pr._pTrailY = new Float32Array(5);
    pr._pTrailLen = 0;
    pr._pTrailHead = 0;
    pr._pTrailLastTick = -1;
  }
  if (pr._pTrailLastTick !== stateTick) {
    pr._pTrailLastTick = stateTick;
    pr._pTrailHead = (pr._pTrailHead + 1) % 5;
    pr._pTrailX[pr._pTrailHead] = pr.x;
    pr._pTrailY[pr._pTrailHead] = pr.y;
    if (pr._pTrailLen < 5) pr._pTrailLen++;
  }

  ctx.save();
  if (pr._pTrailLen >= 2 && typeof ctx.fillText === 'function') {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '800 8px "JetBrains Mono", Consolas, monospace';
    for (let s = 1; s < pr._pTrailLen; s++) {
      const idx = (pr._pTrailHead - s + 5) % 5;
      const tx = pr._pTrailX[idx];
      const ty = pr._pTrailY[idx];
      const frac = 1 - s / pr._pTrailLen;
      ctx.globalAlpha = frac * 0.72;
      ctx.fillStyle = s === 1 ? spec.midHex : spec.edgeHex;
      ctx.fillText(_PLAYER_WAKE_GLYPHS[Math.min(_PLAYER_WAKE_GLYPHS.length - 1, s)], tx, ty);
    }
  }

  ctx.globalAlpha = 1;
  const stamp = getDenseAsciiProjectileStamp(spec, frameIdx);
  ctx.translate(pr.x, pr.y);
  ctx.rotate(angle);
  if (Math.cos(angle) < -0.15 && typeof ctx.scale === 'function') {
    ctx.scale(1, -1);
  }

  if (stamp && stamp.canvas && typeof ctx.drawImage === 'function') {
    const scale = Number(pr.renderScaleOverride) > 0 ? Number(pr.renderScaleOverride) : (spec.scale || 1.0);
    const dw = Math.max(8, Math.round(stamp.width * scale));
    const dh = Math.max(8, Math.round(stamp.height * scale));
    const isDownscaling = (stamp.canvas.width > dw + 2) || (stamp.canvas.height > dh + 2);
    const prevSmooth = ctx.imageSmoothingEnabled;
    const prevQuality = ctx.imageSmoothingQuality;
    if ('imageSmoothingEnabled' in ctx) ctx.imageSmoothingEnabled = isDownscaling;
    if (isDownscaling && 'imageSmoothingQuality' in ctx) ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(stamp.canvas, Math.round(-dw * 0.5), Math.round(-dh * 0.5), dw, dh);
    if ('imageSmoothingEnabled' in ctx) ctx.imageSmoothingEnabled = prevSmooth;
    if ('imageSmoothingQuality' in ctx && prevQuality !== undefined) ctx.imageSmoothingQuality = prevQuality;
    ctx.restore();
    return true;
  }

  // Headless Node mock-canvas fallback: render handcrafted directional geometric rows
  const rows = (frameIdx === 1 && spec.rowsB) ? spec.rowsB : spec.rowsA;
  if (Array.isArray(rows) && rows.length > 0 && typeof ctx.fillText === 'function') {
    ctx.font = '800 8px "JetBrains Mono", Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const mid = Math.floor(rows.length / 2);
    ctx.fillStyle = '#05080f';
    ctx.fillText(rows[mid].trim(), 1, 1);
    ctx.fillStyle = spec.coreHex || '#fef08a';
    ctx.fillText(rows[mid].trim(), 0, 0);
  }
  ctx.restore();
  return true;
}
