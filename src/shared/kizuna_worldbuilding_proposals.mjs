/**
 * src/shared/kizuna_worldbuilding_proposals.mjs
 *
 * Wave 3 Deep Universe Worldbuilding, Faction Histories, Ancient Craft & Magic Systems,
 * All 30 Boss Provenance Histories, Hidden Locations, and Original Lore-Grounded Easter Eggs.
 *
 * CANON APPROVAL BOUNDARY:
 * Confirmed canon (Happi, Sahra, Dacer, Five Signs, Citadel Mirror Gate, 30-Boss Roster,
 * 233 Item IDs/mechanics, and Stage 0 -> Stage 5 progression) is preserved untouched.
 * Every major lore expansion in this file is explicitly tagged `status: 'CREATOR_PROPOSAL'`
 * pending explicit Creator sign-off.
 */

export const CANON_APPROVAL_BOUNDARY = Object.freeze({
  status: 'CREATOR_PROPOSAL',
  version: '3.0.0-wave3',
  confirmedCanonPreserved: Object.freeze([
    'Happi searches for missing sister Sahra after the sinkhole splits their sunlit terrace village.',
    'Dacer (The Archivist) guards the historical record of the Five Signs and the Mirror Gate.',
    'Five Signs keep the deeper Citadel lock shut across 31 main levels and 5 distinct biomes.',
    'Original 30-boss roster, 233 item IDs/stats in kizuna_items_db_233.mjs, and 6 SHA-256 benchmark KPACKs remain immutable.',
  ]),
  approvalRule: 'All expansions below are staged as CREATOR_PROPOSAL until explicitly ratified or revised by the Creator.',
});

export const CIVILIZATIONS_AND_FACTIONS_PROPOSALS = Object.freeze([
  Object.freeze({
    id: 'dawn_lantern_village_guilds',
    name: 'Dawn-Lantern Threshold Guilds',
    status: 'CREATOR_PROPOSAL',
    biomeId: 'sunlit_threshold_village',
    materials: Object.freeze(['limestone', 'wood', 'ceramic', 'fabric', 'bronze']),
    governance: 'Rotating council of orchard wardens, kiln masters, and lantern-smiths on the sunlit upper terrace.',
    philosophy: 'Warmth kept in ordinary things—a lit eaves-lamp, a swept tile runner, a knotted silk ribbon—holds back abyssal cold.',
    tradeGoods: Object.freeze(['Honey-limestone terrace slabs', 'Cerulean celadon tiles', 'Orchard silk & lantern oil']),
    conflict: 'Split between elders who wanted to wall off the old aqueduct grates and younger surveyors like Sahra who mapped the hollow tremors beneath the cobblestones.',
  }),
  Object.freeze({
    id: 'azure_cloud_sword_sect',
    name: 'Azure-Cloud Sword Sect (Outer Courtyard)',
    status: 'CREATOR_PROPOSAL',
    biomeId: 'obsidian_courtyard',
    materials: Object.freeze(['stone', 'steel', 'wood', 'bronze', 'copper']),
    governance: 'Monastic sword-magistrates who maintained the First Quarantine Sign and seismic Dougong eaves.',
    philosophy: 'Yielding timber absorbs the quake; unyielding folded steel answers what crosses the threshold.',
    tradeGoods: Object.freeze(['Differential-quenched river steel', 'Ding-alloy clamp bands', 'Cloud-scroll slate']),
    conflict: 'Fractured when Lina Reverse inverted the Dawn Bell and Ronin swore an exile oath rather than abandon the outer steps.',
  }),
  Object.freeze({
    id: 'dzimbabwe_lalibela_custodians',
    name: 'Dzimbabwe-Lalibela Vault Custodians',
    status: 'CREATOR_PROPOSAL',
    biomeId: 'amber_catacombs',
    materials: Object.freeze(['granite', 'gold', 'bone', 'leather', 'ceramic']),
    governance: 'Lineage tally-keepers overseeing dry-stone granary towers and rock-hewn cruciform reliquaries.',
    philosophy: 'Nothing true needs mortar: balanced mass and carved memory outlast every empire above.',
    tradeGoods: Object.freeze(['Dry-coursed chevron granite', 'Hammered electrum tallies', 'Amber hive-wax seals']),
    conflict: 'Cut off when the upper aqueduct burst and flooded the lower cisterns, leaving Honeybear and Vespa to seal the amber granary vaults.',
  }),
  Object.freeze({
    id: 'coricancha_solar_anvil_guild',
    name: 'Coricancha Solar-Anvil Smelters',
    status: 'CREATOR_PROPOSAL',
    biomeId: 'sunken_foundry',
    materials: Object.freeze(['iron', 'gold', 'copper', 'fire', 'stone']),
    governance: 'Guild-state metallurgists who ran twin molten crucibles and seismic polygonal lock walls.',
    philosophy: 'Heat without channel destroys; heat guided through knife-tight basalt builds keys that hold worlds shut.',
    tradeGoods: Object.freeze(['Wootz crucible iron', 'Coricancha tumbaga gold sheathing', 'Quenched lock-chains']),
    conflict: 'Over-fired the Crucible Locks during the Fracture of the Mirror Astrolabe, letting Dreadnought and Conductor breach the furnace halls while Indie and the Librarian sealed the annexed archives.',
  }),
  Object.freeze({
    id: 'ta_prohm_root_wardens',
    name: 'Ta Prohm Root-Wardens & Mist Herbalists',
    status: 'CREATOR_PROPOSAL',
    biomeId: 'briar_abyss',
    materials: Object.freeze(['wood', 'water', 'copper', 'fur', 'feathers']),
    governance: 'Decentralized circles of root-binders, bridge-tenders, and exiled apothecaries.',
    philosophy: 'Patient roots split every proud stone wall; better to weave the living root into the arch than fight the rain.',
    tradeGoods: Object.freeze(['Spirit-bamboo lacquer', 'Verdigris humidity chimes', 'Resin salves & soapstone wards']),
    conflict: 'Subsumed by Thorn Djinn’s encroaching briar court and flooded Sunken Quay waters once the aqueduct spilled into the ravine.',
  }),
  Object.freeze({
    id: 'intihuatana_nine_heavens_order',
    name: 'Intihuatana Nine-Heavens Astronomers',
    status: 'CREATOR_PROPOSAL',
    biomeId: 'astral_sanctum',
    materials: Object.freeze(['marble', 'silver', 'crystal', 'glass', 'arcane', 'ice']),
    governance: 'Solstice calculators and Five-Sign harmonic lock-keepers stationed above the cloud line.',
    philosophy: 'Every earthly corridor is a projection of an orbital cadence; keep the armillary rings aligned and the deeper lock holds.',
    tradeGoods: Object.freeze(['Lunar-mirror silver backing', 'Faceted resonance crystals', 'Lead-camed Five-Sign rose glass']),
    conflict: 'Divided over whether to shatter or preserve the Mirror Conduit when Sora barred the gate and Pip & Pop hijacked the celestial tempo.',
  }),
]);

export const HISTORICAL_EVENTS_TIMELINE_PROPOSALS = Object.freeze([
  Object.freeze({
    id: 'evt_first_sealing',
    era: 'Era I · The Founding Accord',
    title: 'The First Sealing of the Five Signs',
    status: 'CREATOR_PROPOSAL',
    summary: 'Five regional craft orders united to bind the deeper Mirror Lock using five tuned materials: Ruby Fire, Amber Gold, Emerald Root, Cerulean Water, and Amethyst Crystal.',
    architecturalTrace: 'Encoded directly into the five primary stained-glass colour tones of the 8-petal Cathedral Rose Window and the cerulean ceramic sanctuary runner.',
  }),
  Object.freeze({
    id: 'evt_aqueduct_rupture',
    era: 'Era II · The Silent Thaw',
    title: 'The Quenching of the Twin Channels',
    status: 'CREATOR_PROPOSAL',
    summary: 'An underground tremor sheared the Citadel’s upper cistern aqueduct, flooding Briar Abyss and sending cold brine into Coricancha’s outer quench pits.',
    architecturalTrace: 'Visible in the broken right-side aqueduct arch on the Title Screen and the mossy moonblossom floor seams.',
  }),
  Object.freeze({
    id: 'evt_reversed_dawn_bell',
    era: 'Era III · The Schism of the Outer Steps',
    title: 'The Ringing of the Reversed Dawn Bell',
    status: 'CREATOR_PROPOSAL',
    summary: 'Lina Reverse inverted the Outer Courtyard’s bronze bell to melt Frost’s advancing rime-seal, cracking the right foreground nave pier before Dacer clamped it with bronze bands.',
    architecturalTrace: 'The right foreground Citadel column still wears Dacer’s bolted bronze-and-verdigris repair collars.',
  }),
  Object.freeze({
    id: 'evt_astrolabe_fracture',
    era: 'Era IV · The Night of Split Mirrors',
    title: 'The Fracture of the Mirror Astrolabe',
    status: 'CREATOR_PROPOSAL',
    summary: 'Starweaver and Time Oracle fell out of harmonic phase; the Nine-Heavens rings sheared a vertical resonance bore straight up beneath the sunlit village terrace.',
    architecturalTrace: 'Caused the hollow paving stones and hairline ozone fissure seen at the edge of Happi & Sahra’s morning village.',
  }),
  Object.freeze({
    id: 'evt_sahra_crossing',
    era: 'Present · Morning of the Sinkhole',
    title: 'Sahra’s Crossing & Happi’s Descent',
    status: 'CREATOR_PROPOSAL',
    summary: 'Sahra traced the cerulean runner tiles to the cracking terrace edge, knotted her crimson ribbon to the lantern post as a breadcrumb, and crossed before the flagstones collapsed beneath Happi.',
    architecturalTrace: 'Connects Stage 0’s sunlit cerulean runner directly to Stage 1’s Obsidian Courtyard Mirror Gate.',
  }),
]);

export const ANCIENT_TECH_AND_MAGIC_SYSTEMS_PROPOSALS = Object.freeze({
  status: 'CREATOR_PROPOSAL',
  harmonicResonanceLaw: 'Magic in KIZUNA is acoustic-metallurgical: Five-Sign Resonance requires a physical conductor (metal, crystal, ceramic, or bone) tuned to one of five harmonic elements (Fire, Ice, Lightning/Storm, Briar/Earth, Arcane/Mirror).',
  ancientTechnologies: Object.freeze([
    Object.freeze({ id: 'tech_dougong_dampers', name: 'Seismic Dougong Timber-Bronze Dampers', materials: ['wood', 'bronze'], function: 'Absorb subterranean Mirror-Lock tremors without mortar failure.' }),
    Object.freeze({ id: 'tech_celadon_conduits', name: 'Glazed Cerulean Mirror Runners', materials: ['ceramic', 'silver'], function: 'Channel faint spirit-light along floor sightlines so travelers find the Mirror Portal even in total blackout.' }),
    Object.freeze({ id: 'tech_tumbaga_armillaries', name: 'Coricancha Tumbaga Armillary Bearings', materials: ['gold', 'copper', 'crystal'], function: 'Maintain frictionless orbital lock timing across Astral Sanctum floors.' }),
    Object.freeze({ id: 'tech_crucible_locks', name: 'Brine-Quenched Polygonal Crucible Gates', materials: ['iron', 'granite', 'water'], function: 'Thermal-expansion bulkhead locks that seal furnace corridors automatically during slag surges.' }),
  ]),
  materialSupplyChains: Object.freeze([
    'Limestone & Cedar flow downward from the Sunlit Threshold Village via crane baskets in exchange for Coricancha lamp-bronze and celadon tiles.',
    'Wootz Iron & Tumbaga Gold move upward from Sunken Foundry smelters to Azure-Cloud swordsmiths and Astral clockmakers.',
    'Spirit-Bamboo Lacquer & Verdigris Copper travel from Briar Abyss to protect damp outer courtyard armor from rust.',
  ]),
});

export const BOSS_HISTORIES_30_PROPOSALS = Object.freeze({
  frost: { faction: 'intihuatana_nine_heavens_order', location: 'Outer Obsidian Courtyard · Rime Shelf', worldEvent: 'evt_reversed_dawn_bell', history: 'Once chief cryogenic seal-keeper of the Northern Arch, Frost froze his own cloak to the flagstones to stop the mirror thaw.' },
  ronin: { faction: 'azure_cloud_sword_sect', location: 'Outer Obsidian Courtyard · Rain Steps', worldEvent: 'evt_reversed_dawn_bell', history: 'Former duelling instructor of the Azure-Cloud Sect who chose solitary guard duty after the Dawn Bell cracked.' },
  isoka: { faction: 'azure_cloud_sword_sect', location: 'Outer Obsidian Courtyard · Lantern Gallery', worldEvent: 'evt_astrolabe_fracture', history: 'Mirror-illusion spy who mastered three-tail refraction inside the rose-window clerestory.' },
  moonhowl: { faction: 'azure_cloud_sword_sect', location: 'Outer Obsidian Courtyard · Cracked Aqueduct Watch', worldEvent: 'evt_aqueduct_rupture', history: 'Silver-maned ridge tracker keeping watch beneath the broken right aqueduct and outer sinkhole rim.' },
  lina_reverse: { faction: 'azure_cloud_sword_sect', location: 'Outer Obsidian Courtyard · Reversed Bell Nave', worldEvent: 'evt_reversed_dawn_bell', history: 'Pyromancer who inverted the sanctuary bell to burn away Frost’s quarantine, leaving charred crimson glass across the nave.' },
  wobble: { faction: 'azure_cloud_sword_sect', location: 'Outer Obsidian Courtyard · Cracked Alchemical Vat', worldEvent: 'evt_aqueduct_rupture', history: 'A royal alchemical vat-seal that absorbed centuries of celadon runoff beneath the outer courtyard and grew a crowned, clumsy will of its own.' },
  forge_crimson_hornet: { faction: 'dzimbabwe_lalibela_custodians', location: 'Amber Catacombs · Fissure Hive Arches', worldEvent: 'evt_aqueduct_rupture', history: 'Outrider sentry of the resin-sealed catacomb hives, armored in lacquered crimson chitin.' },
  forge_broodmother_widow: { faction: 'dzimbabwe_lalibela_custodians', location: 'Amber Catacombs · Silk Vaults', worldEvent: 'evt_aqueduct_rupture', history: 'Ancient weaver who draped the dry-stone tally chambers in tensioned silk warning threads.' },
  forge_scarab_juggernaut: { faction: 'dzimbabwe_lalibela_custodians', location: 'Amber Catacombs · Resin Causeway', worldEvent: 'evt_astrolabe_fracture', history: 'Gilded siege-beetle guardian hammered over dry-stone amber blocks guarding the Sign of Gate.' },
  honeybear: { faction: 'dzimbabwe_lalibela_custodians', location: 'Amber Catacombs · Conical Granary Tower', worldEvent: 'evt_first_sealing', history: 'Vault guardian who nested beneath the dry-stone granary where wild amber hives sealed the electrum chimes.' },
  vespa: { faction: 'dzimbabwe_lalibela_custodians', location: 'Amber Catacombs · Royal Resin Spire', worldEvent: 'evt_aqueduct_rupture', history: 'Sovereign of the hexagonal amber resin court, wielding venom-laced needles tempered by subterranean sap.' },
  porkking: { faction: 'coricancha_solar_anvil_guild', location: 'Sunken Foundry · Gilded Banquet Hall', worldEvent: 'evt_first_sealing', history: 'Self-crowned foundry magistrate hoarding scorched feast cauldrons and royal grain tallies beside the relic forge.' },
  gargantua: { faction: 'coricancha_solar_anvil_guild', location: 'Sunken Foundry · Basalt Monolith Quarry', worldEvent: 'evt_first_sealing', history: 'Living dry-stone monolith assembled from rejected quarry blocks that still cradles a dried orchard petal.' },
  conductor: { faction: 'coricancha_solar_anvil_guild', location: 'Sunken Foundry · Brass Solenoid Pit', worldEvent: 'evt_astrolabe_fracture', history: 'Voltaic maestro who orchestrated the foundry’s copper coils into thunderous four-bar discharges.' },
  dreadnot: { faction: 'coricancha_solar_anvil_guild', location: 'Sunken Foundry · Twin Crucible Locks', worldEvent: 'evt_astrolabe_fracture', history: 'Riveted iron relic-boiler meant to pump slag; awakened when mirror resonance seeped into its firebox.' },
  indie: { faction: 'dawn_lantern_village_guilds', location: 'Sunken Foundry · Surveyor Camp', worldEvent: 'evt_sahra_crossing', history: 'Eccentric relic cartographer whose tea-stained blueprints mapped the secret shortcut past the foundry cooling grates.' },
  librarian: { faction: 'intihuatana_nine_heavens_order', location: 'Sunken Foundry · Banned Ledger Annex', worldEvent: 'evt_first_sealing', history: 'Keeper of unreturned Five-Sign margins sheltered in the cooled foundry archive vault—including the page where Sahra sketched the cerulean tile cipher.' },
  brinebeard: { faction: 'ta_prohm_root_wardens', location: 'Briar Abyss · Sunken Quay', worldEvent: 'evt_aqueduct_rupture', history: 'Drowned harbor-lock captain whose barnacled wootz iron anchor still patrols the flooded briar quay timbers.' },
  leviathan: { faction: 'ta_prohm_root_wardens', location: 'Briar Abyss · Black Cistern Trench', worldEvent: 'evt_aqueduct_rupture', history: 'Subterranean aqueduct serpent awakened when fresh mountain rain flooded the karst chasm.' },
  thorndjinn: { faction: 'ta_prohm_root_wardens', location: 'Briar Abyss · Brass Lamp Terraces', worldEvent: 'evt_aqueduct_rupture', history: 'Bound spirit of pruned banyan groves whose brass lamp tumbled down the broken sluice.' },
  bananqueen: { faction: 'ta_prohm_root_wardens', location: 'Briar Abyss · Golden Canopy Alcove', worldEvent: 'evt_aqueduct_rupture', history: 'Voltaic canopy sovereign ruling the sunlit shaft where mountain daylight pierces the briar mist.' },
  sugarplum: { faction: 'ta_prohm_root_wardens', location: 'Briar Abyss · Spun-Frost Salon', worldEvent: 'evt_astrolabe_fracture', history: 'Clockwork frost-weaver whose music-box escapement froze mid-melody above the briar mist, guarding the Sign of Ribbon.' },
  hollowwarden: { faction: 'azure_cloud_sword_sect', location: 'Outer Obsidian Courtyard · Hollow Tristram Sanctum', worldEvent: 'evt_first_sealing', history: 'Empty bronze-and-verdigris oath armor animated solely by the three Summoning Stones (optional Wave 27 trigger).' },
  sora: { faction: 'intihuatana_nine_heavens_order', location: 'Astral Sanctum · Threshold Mirror', worldEvent: 'evt_sahra_crossing', history: 'Skybound seraph who barred the deeper mirror not out of malice, but to test whether anyone could bear what lies beyond.' },
  starweaver: { faction: 'intihuatana_nine_heavens_order', location: 'Astral Sanctum · Constellation Loom', worldEvent: 'evt_astrolabe_fracture', history: 'Celestial geometer weaving scorched tumbaga threads along broken solstice vectors.' },
  timeoracle: { faction: 'intihuatana_nine_heavens_order', location: 'Astral Sanctum · Escapement Spire', worldEvent: 'evt_astrolabe_fracture', history: 'Arbiter of the sandless glass who treats linear time as a five-pin lock cylinder.' },
  pip: { faction: 'intihuatana_nine_heavens_order', location: 'Astral Sanctum · Solar Stage', worldEvent: 'evt_astrolabe_fracture', history: 'Solar half of the twin stage-keepers who turned the Nine-Heavens observatory into an acrobatic gauntlet.' },
  pop: { faction: 'intihuatana_nine_heavens_order', location: 'Astral Sanctum · Lunar Stage', worldEvent: 'evt_astrolabe_fracture', history: 'Lunar half of the twin stage-keepers mirroring every solar cue in cold eclipse inversion.' },
  gatekeeper: { faction: 'intihuatana_nine_heavens_order', location: 'Astral Sanctum · Five-Sign Mirror Lock', worldEvent: 'evt_first_sealing', history: 'Final avatar of the Five-Sign Threshold demanding mastery of all five harmonic schools.' },
  storm: { faction: 'intihuatana_nine_heavens_order', location: 'Astral Sanctum · Thunderstone Peak', worldEvent: 'evt_astrolabe_fracture', history: 'Tempest Sovereign held at EXCEL_SLOT_TBD above the sealed summit terrace.' },
});

/**
 * 12 Original, Lore-Grounded Environmental Stories & Easter Eggs (zero gimmicky pop-culture references).
 */
export const WORLD_EASTER_EGGS_PROPOSALS = Object.freeze([
  Object.freeze({ id: 'ee_01_cerulean_tile_continuity', status: 'CREATOR_PROPOSAL', category: 'visual_foreshadowing', location: 'Stage 0 Sunlit Terrace & Stage 1 Citadel Gate', clue: 'The exact glazed cerulean ceramic runner from Happi & Sahra’s sunlit orchard terrace reappears unbroken on the buried Citadel steps—proving both sites were built by the same kiln guild.' }),
  Object.freeze({ id: 'ee_02_five_signs_rose_order', status: 'CREATOR_PROPOSAL', category: 'architectural_detail', location: 'Title Cathedral Rose Window', clue: 'Clockwise from noon, the primary stained-glass lobes of the 8-petal Rose Window cycle through the Five Signs colour sequence: Ruby, Amber, Emerald, Cerulean, and Amethyst.' }),
  Object.freeze({ id: 'ee_03_dacer_bronze_clamps', status: 'CREATOR_PROPOSAL', category: 'environmental_clue', location: 'Citadel Entrance Right Column', clue: 'Three bolted verdigris-bronze clamp rings arrest a diagonal fracture caused when Lina Reverse inverted the Dawn Bell.' }),
  Object.freeze({ id: 'ee_04_moonblossom_seepage', status: 'CREATOR_PROPOSAL', category: 'environmental_clue', location: 'Obsidian Courtyard Flagstone Seams', clue: 'Glowing wildflowers only sprout along hairline joints directly above the subterranean Briar Abyss aqueduct.' }),
  Object.freeze({ id: 'ee_05_sahra_crimson_knot', status: 'CREATOR_PROPOSAL', category: 'recurring_symbol', location: 'Shot 1 Lantern Post & Sugarplum Defeat', clue: 'The fisherman’s bowline knot Sahra used on the morning lantern post matches the ribbon knot preserved inside Sugarplum’s frosted salon.' }),
  Object.freeze({ id: 'ee_06_chevron_honey_vault', status: 'CREATOR_PROPOSAL', category: 'hidden_room', location: 'Amber Catacombs Conical Tower', clue: 'A reversed Shona chevron masonry course marks the sealed amber-wax alcove where Honeybear hid the guild’s grain tallies.' }),
  Object.freeze({ id: 'ee_07_equinox_crucible_shadow', status: 'CREATOR_PROPOSAL', category: 'architectural_detail', location: 'Sunken Foundry Polygonal Floor', clue: 'Twin molten slag runnels align at 38 degrees with the sun-wall shadow—matching the engine’s canonical 38° orthographic light angle.' }),
  Object.freeze({ id: 'ee_08_gargantua_dried_petal', status: 'CREATOR_PROPOSAL', category: 'environmental_clue', location: 'Sunken Foundry Basalt Monolith Quarry', clue: 'When Gargantua kneels in defeat, a single pressed orchard blossom from Stage 0’s morning trees survives undamaged in its palm.' }),
  Object.freeze({ id: 'ee_09_librarian_inked_margin', status: 'CREATOR_PROPOSAL', category: 'npc_dialogue', location: 'Sunken Foundry Banned Ledger Annex', clue: 'The Librarian’s unreturned ledger contains Sahra’s own marginalia calculating the acoustic pitch of the Five-Sign Mirror.' }),
  Object.freeze({ id: 'ee_10_aqueduct_crescent_alignment', status: 'CREATOR_PROPOSAL', category: 'secret_interaction', location: 'Title Screen Right Aqueduct & Briar Abyss', clue: 'The waxing crescent moon frames the third broken aqueduct arch—the exact ridge linking outer watch to the flooded ravine.' }),
  Object.freeze({ id: 'ee_11_indie_tea_ring_map', status: 'CREATOR_PROPOSAL', category: 'hidden_location', location: 'Sunken Foundry Surveyor Camp', clue: 'Indie’s tea-cup stain on his blueprint accidentally circles the hidden cistern crawlway linking Amber Catacombs to Sunken Foundry.' }),
  Object.freeze({ id: 'ee_12_dacer_empty_lantern_hook', status: 'CREATOR_PROPOSAL', category: 'visual_foreshadowing', location: 'Citadel Camp Sanctuary Arch', clue: 'An empty brass lantern hook hangs beside Dacer’s archive desk—the twin of the lantern left swinging on Happi & Sahra’s sunlit terrace.' }),
]);
