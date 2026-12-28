/**
 * src/shared/universe_art_bible.mjs
 *
 * KIZUNA Universal Art Bible, Cross-Cultural Architectural Lore Library,
 * Dota 2 / Diablo II / Secret of Mana Readability Constitution, and
 * Nano Banana Prompt Composer.
 *
 * Every visual surface in KIZUNA (Title Screen, Character Creation, Citadel Hub,
 * all 5 Combat Biomes, Multi-Beat Cutscenes, Boss Sandbox, Character Forge,
 * Item Forge, and Part Catalog) draws its palette, architectural lineage,
 * Nano Banana painted texture plates, and readability rules from this single module.
 */

export const UNIVERSAL_ART_LAWS = Object.freeze({
  minAsciiCellsPerScreen: 1_100_000,
  targetAsciiCellsPerScreen: 1_152_000,
  restAreaLuminanceRange: Object.freeze([0.12, 0.34]),
  actorFocalLuminanceRange: Object.freeze([0.48, 0.94]),
  attackCoreLuminanceRange: Object.freeze([0.74, 1.0]),
  valueGradientBottomToTop: Object.freeze({
    feetMultiplier: 0.56,
    torsoMultiplier: 0.88,
    crownFocalMultiplier: 1.18,
  }),
  softVsSharpContrast: Object.freeze({
    restZoneEdgeWeight: 0.24,
    focalEdgeWeight: 1.0,
    silhouetteRimThreshold: 0.22,
  }),
});

export const UNIVERSE_BIOME_BIBLE = Object.freeze({
  obsidian_courtyard: Object.freeze({
    biomeId: 'obsidian_courtyard',
    sectTitle: 'Outer Obsidian Courtyard · Azure-Cloud Sword Sect',
    architecturalLineage: 'Tang-Song Dougong Interlocking Timber Eaves + High-Gothic Flying Buttresses + Carved Cloud-Scroll Slate',
    culturalTraditions: Object.freeze(['Xianxia / Wuxia (Tang-Song Dougong)', 'High-Gothic Cathedral Vaulting']),
    realmSubtitle: 'Rain-washed dark indigo ashlar courtyards beneath sweeping upturned pagoda eaves and floating spirit-sword crags.',
    nanoBananaTextureUrl: '/src/assets/images/biome_obsidian_courtyard_1798145810029.jpg',
    nanoBananaPrompt:
      'Seamless tileable top-down orthographic dark fantasy ARPG stone courtyard floor texture in the painterly style of Diablo II Resurrected and Dota 2 Source 2, weathered dark indigo-slate ashlar stonework with subtle Xianxia carved cloud-scroll border motifs, rain-dampened mortar crevices, soft organic emerald lichen and moss in recessed cracks, muted low-contrast rest-area dark stone values (#182030 to #2c3850).',
    relicMaterials: Object.freeze(['Azure Cloud-Scroll Slate', 'Bronze Ding Incense Alloy', 'Sword-Vein Obsidian']),
    landmarkSpec: 'Xianxia 3-Bay White-Jade Paifang Archway & Floating Sword Peaks',
    pillarArchetype: 'xianxia_dougong',
    restTintHex: 0xdbe7f6,
    floorRoughness: 0.78,
    floorEnvIntensity: 0.76,
  }),
  amber_catacombs: Object.freeze({
    biomeId: 'amber_catacombs',
    sectTitle: 'Amber Catacombs · Dzimbabwe-Lalibela Sunken Reliquary',
    architecturalLineage: 'Great Zimbabwe Mortarless Chevron Granite Towers + Lalibela Monolithic Rock-Hewn Cruciform Shrines',
    culturalTraditions: Object.freeze(['Great Zimbabwe (Shona Dry-Stone Chevron Masonry)', 'Lalibela (Zagwe Rock-Hewn Monoliths)']),
    realmSubtitle: 'Subterranean ochre basalt chambers carved by subtraction beneath curved dry-stone chevron walls and conical royal granary towers.',
    nanoBananaTextureUrl: '/src/assets/images/biome_amber_catacombs_1798145809634.jpg',
    nanoBananaPrompt:
      'Seamless tileable top-down orthographic dark fantasy ARPG sandstone sanctuary floor texture inspired by Great Zimbabwe dry-stone granite masonry and Lalibela Ethiopian rock-hewn catacombs, warm weathered ochre-umber stone slabs with subtle carved Shona chevron relief bands and recessed cruciform stone channels, windblown golden desert dust settling softly in crevices, painterly Diablo II and Dota 2 low-contrast rest-area floor values (#241c14 to #453526).',
    relicMaterials: Object.freeze(['Shona Chevron Granite', 'Lalibela Red Tuff Basalt', 'Hammered Nubian Electrum']),
    landmarkSpec: 'Great Zimbabwe Conical Tower + Chevron Enclosure & Lalibela Sunken Cruciform Portal',
    pillarArchetype: 'zimbabwe_chevron',
    restTintHex: 0xf2dfc2,
    floorRoughness: 0.82,
    floorEnvIntensity: 0.72,
  }),
  sunken_foundry: Object.freeze({
    biomeId: 'sunken_foundry',
    sectTitle: 'Sunken Foundry · Coricancha Sun-Anvil Terraces',
    architecturalLineage: 'Inca Coricancha Interlocking Polygonal Dry-Stone Masonry + Battered Talud-Tablero Solar Smelters',
    culturalTraditions: Object.freeze(['Inca Empire (Coricancha & Sacsayhuaman Polygonal Masonry)', 'Andean Solar Metallurgy']),
    realmSubtitle: 'Seismic-locked polygonal dark basalt terraces fitted tighter than a knife blade, veined with gilded sun-channels and molten crucible trenches.',
    nanoBananaTextureUrl: '/src/assets/images/biome_sunken_foundry_1798145811356.jpg',
    nanoBananaPrompt:
      'Seamless tileable top-down orthographic dark fantasy ARPG temple foundry floor texture inspired by Inca Coricancha polygonal dry-stone masonry, irregular interlocking multi-sided dark volcanic basalt megaliths fitted seamlessly without mortar, recessed tarnished bronze sun-temple channels and subtle warm ember-veined stone seams, painterly Diablo II Resurrected and Dota 2 low-contrast dark basalt values (#1a1e28 to #363945).',
    relicMaterials: Object.freeze(['Coricancha Polygonal Basalt', 'Andean Sun-Sheathed Tumbaga Gold', 'Quenched Crucible Iron']),
    landmarkSpec: 'Inca Coricancha Battered Sun-Wall, Polygonal Megaliths & Twin Molten Crucibles',
    pillarArchetype: 'inca_coricancha',
    restTintHex: 0xdde4f0,
    floorRoughness: 0.78,
    floorEnvIntensity: 0.76,
  }),
  briar_abyss: Object.freeze({
    biomeId: 'briar_abyss',
    sectTitle: 'Briar Abyss · Ta Prohm & Shona Mist Ravine',
    architecturalLineage: 'Ta Prohm Root-Bound Khmer Granite + Great Zimbabwe Monolith Stele + Wuxia Misty Bamboo Gorge',
    culturalTraditions: Object.freeze(['Khmer Ta Prohm Sanctuary', 'Great Zimbabwe Granite Monoliths', 'Wuxia Jade-Bamboo Ravine']),
    realmSubtitle: 'Damp lotus-carved slate swallowed by century-old banyan roots, granite bird-stele monoliths, and drifting jade-green valley mist.',
    nanoBananaTextureUrl: '/src/assets/images/biome_briar_abyss_1798145811612.jpg',
    nanoBananaPrompt:
      'Seamless tileable top-down orthographic dark fantasy ARPG overgrown sunken ruin floor texture blending Ta Prohm ancient temple stonework with Great Zimbabwe granite and Wuxia misty bamboo ravine, weathered dark teal-slate flagstones laced with sinuous ancient dark-bark tree roots, soft velvet moss patches, damp carved lotus stone reliefs and faint jade rainwater sheen, painterly Secret of Mana and Dota 2 low-contrast rest-area values (#122022 to #294144).',
    relicMaterials: Object.freeze(['Root-Bound Jade Slate', 'Great Zimbabwe Soapstone', 'Spirit-Bamboo Lacquer']),
    landmarkSpec: 'Ta Prohm Root-Wrapped Prasat Shrine, Carved Granite Stele & Wuxia Bamboo Ravine',
    pillarArchetype: 'lalibela_root',
    restTintHex: 0xcdeae4,
    floorRoughness: 0.76,
    floorEnvIntensity: 0.74,
  }),
  astral_sanctum: Object.freeze({
    biomeId: 'astral_sanctum',
    sectTitle: 'Astral Sanctum · Intihuatana Nine-Heavens Observatory',
    architecturalLineage: 'Andean Intihuatana Sun-Tying Megalith + Xianxia Nine-Heavens Rotating Bronze Armillary Spheres',
    culturalTraditions: Object.freeze(['Inca Intihuatana Solar Observatory', 'Xianxia Nine-Heavens Celestial Daoism']),
    realmSubtitle: 'A sky-suspended observatory where an Andean sun-tying gnomon anchors interlocking golden Daoist armillary rings above midnight marble.',
    nanoBananaTextureUrl: '/src/assets/images/biome_astral_sanctum_1798145812915.jpg',
    nanoBananaPrompt:
      'Seamless tileable top-down orthographic dark fantasy ARPG celestial observatory floor texture uniting Andean Inca Intihuatana sun-tying stone geometry with Xianxia Nine-Heavens Daoist astrolabe sanctuaries, deep midnight-indigo polished dark marble and obsidian flagstones with delicate inlaid antique-gold solar arcs and faint constellation engravings, soft cosmic dust in stone joints, painterly Diablo II and Dota 2 low-contrast dark floor values (#141326 to #2c2a4a).',
    relicMaterials: Object.freeze(['Intihuatana Star-Granite', 'Nine-Heavens Celestial Bronze', 'Midnight Mirror Marble']),
    landmarkSpec: 'Andean Intihuatana Sun-Tying Altar & Rotating Xianxia Golden Armillary Rings',
    pillarArchetype: 'intihuatana_astral',
    restTintHex: 0xdad6f8,
    floorRoughness: 0.74,
    floorEnvIntensity: 0.82,
  }),
});

export const CULTURAL_RELIC_LORE_PREFIXES = Object.freeze([
  Object.freeze({ id: 'coricancha', culture: 'Inca', title: 'Coricancha Sun-Sheathed', material: 'polygonal basalt & tumbaga gold' }),
  Object.freeze({ id: 'intihuatana', culture: 'Andean', title: 'Intihuatana Solstice', material: 'carved solar granite & star-brass' }),
  Object.freeze({ id: 'dzimbabwe', culture: 'Shona / Great Zimbabwe', title: 'Dzimbabwe Chevron', material: 'dry-coursed granite & soapstone' }),
  Object.freeze({ id: 'lalibela', culture: 'Zagwe / Ethiopia', title: 'Lalibela Rock-Hewn', material: 'monolithic volcanic tuff & cross-bronze' }),
  Object.freeze({ id: 'dougong', culture: 'Xianxia / Tang-Song', title: 'Azure-Cloud Dougong', material: 'lacquered spirit-cedar, spring-steel tenons & jade iron' }),
  Object.freeze({ id: 'wuxia_qi', culture: 'Wuxia', title: 'Nine-Heavens Qi-Forged', material: 'differential-quenched folded river-steel, bronze-tinned quillons & cinnabar seal' }),
  Object.freeze({ id: 'torogan_okir', culture: 'Maranao / Filipino', title: 'Panolong Haligi-Carved', material: 'molave hardwood buried on coral-stone river boulders & brass-inlaid okir joinery' }),
]);

/**
 * 12 Canonical World Materials linking PBR texture kinds, 128-glyph ASCII material banks,
 * and historical artisanal traditions across KIZUNA's Citadel and all 5 Biomes.
 */
export const UNIVERSE_MATERIAL_CATALOG = Object.freeze([
  Object.freeze({ id: 'honey_limestone', pbrKind: 'stone_brick', asciiBank: 'stone_masonry', hex: '#9e8c78', origin: 'Warm ashlar nave piers catching firelight against twilight slate' }),
  Object.freeze({ id: 'twilight_slate', pbrKind: 'cracked_basalt', asciiBank: 'stone_masonry', hex: '#465875', origin: 'Rain-washed outer courtyard flagstones & buttresses' }),
  Object.freeze({ id: 'veined_sanctuary_marble', pbrKind: 'carved_marble', asciiBank: 'stone_masonry', hex: '#c8bfb2', origin: 'Choir steps and Nine-Heavens observatory inlays' }),
  Object.freeze({ id: 'spirit_cedar_timber', pbrKind: 'wood', asciiBank: 'wood_timber', hex: '#6e472d', origin: 'Tang-Song interlocking Dougong brackets and choir beams' }),
  Object.freeze({ id: 'wootz_forged_iron', pbrKind: 'weathered_iron', asciiBank: 'forged_metal', hex: '#58657a', origin: 'Wrought-iron portcullis spears, chains, and crucible ribs' }),
  Object.freeze({ id: 'antique_tumbaga_gold', pbrKind: 'weathered_iron', asciiBank: 'forged_metal', hex: '#d4a938', origin: 'Inca Coricancha solar trim and bronze bell-filigree' }),
  Object.freeze({ id: 'verdigris_copper', pbrKind: 'verdigris_copper', asciiBank: 'foliage_organic', hex: '#3d8f7d', origin: 'Oxidized cathedral spire sheathing & sanctuary lantern hoods' }),
  Object.freeze({ id: 'cerulean_glazed_ceramic', pbrKind: 'glazed_ceramic', asciiBank: 'water_ice', hex: '#28749c', origin: 'Hand-fired sanctuary runner tiles & Song dynasty celadon inlays' }),
  Object.freeze({ id: 'crimson_jacquard_tapestry', pbrKind: 'woven_tapestry', asciiBank: 'fabric_cloth', hex: '#8f2434', origin: 'Woven guild banners bearing the Five Signs in gold thread' }),
  Object.freeze({ id: 'gaudi_stained_crystal', pbrKind: 'stained_crystal', asciiBank: 'crystal_glass', hex: '#8a5cf6', origin: 'Polychrome ruby, emerald, amethyst & amber rose-window glass' }),
  Object.freeze({ id: 'sanctuary_velvet_moss', pbrKind: 'moss', asciiBank: 'foliage_organic', hex: '#348c58', origin: 'Living courtyard ferns, clover tufts & moonblossom wildflowers' }),
  Object.freeze({ id: 'mirror_conduit_fire', pbrKind: 'stained_crystal', asciiBank: 'fire_arcane', hex: '#ff9438', origin: 'Brazier ember plumes, ruby sigils & Sahra mirror-shard flare' }),
]);

/**
 * Wave 3 Authoritative 23-Material Craft Library (`MATERIAL_LIBRARY_23`).
 * Every material carries distinct physical properties, surface construction, PBR roughness,
 * colour/patina palette, weathering, light response, unique ASCII glyph grammar mapped onto
 * Wave 1's 15 GPU Material-ID banks (0..14), animation breathing response, and KIZUNA lore relevance.
 */
export const MATERIAL_LIBRARY_23 = Object.freeze([
  Object.freeze({
    id: 'stone', code: 'STONE', name: 'Weathered Ashlar Stone', category: 'lithic',
    wave1MaterialFamilyId: 0, wave1MaterialFamily: 'STONE',
    physicalProperties: Object.freeze({ densityKgM3: 2450, hardnessMohs: 5.5, thermalConductivity: 'low', fractureMode: 'blocky_cleavage', acousticSignature: 'dull_thud' }),
    surfaceConstruction: 'Hand-dressed horizontal ashlar courses with recessed mortar joints and tool-chiseled bevels',
    roughness: Object.freeze({ min: 0.72, base: 0.84, max: 0.96 }),
    colour: Object.freeze({ baseHex: '#596578', highlightHex: '#94a3b8', shadowHex: '#1e2636', patinaHex: '#3f5d4e' }),
    weathering: 'Rain-darkened mortar beds, lichen tufts on north bevels, frost-spalled arrises',
    lightResponse: Object.freeze({ specularModel: 'oren_nayar_matte', fresnelBias: 0.04, subsurfaceScatter: 0.0, emissiveFloor: 0.0, keyRimBehavior: 'broad_chalky_bounce' }),
    asciiGlyphGrammar: Object.freeze({ tonalRamp: ' ·.,:;+=#%▓', edgeStrokes: Object.freeze(['│', '╱', '╲', '─']), accentGlyphs: Object.freeze(['░', '▪']), densityBias: 0.56 }),
    animationBreathingResponse: Object.freeze({ profileKey: 'stone', freqHz: 0.14, swayAmp: 0.0, liftAmp: 0.04, lumAmp: 0.01, stretchAllowed: false }),
    loreRelevance: 'Foundation ashlar of the Outer Obsidian Courtyard quarried by Azure-Cloud Sword Sect masons.',
  }),
  Object.freeze({
    id: 'marble', code: 'MARBLE', name: 'Veined Sanctuary Marble', category: 'lithic',
    wave1MaterialFamilyId: 0, wave1MaterialFamily: 'STONE',
    physicalProperties: Object.freeze({ densityKgM3: 2710, hardnessMohs: 3.5, thermalConductivity: 'medium_low', fractureMode: 'sugary_crystalline', acousticSignature: 'clear_ring' }),
    surfaceConstruction: 'Honed metamorphic calcite slabs with flowing mineral veins and mitered temple plinths',
    roughness: Object.freeze({ min: 0.18, base: 0.30, max: 0.48 }),
    colour: Object.freeze({ baseHex: '#d8d2c7', highlightHex: '#f8fafc', shadowHex: '#6e6a66', patinaHex: '#9c9388' }),
    weathering: 'Foot-polished stair treads, faint acid-rain vein etching, warm wax sheen on choir rails',
    lightResponse: Object.freeze({ specularModel: 'polished_dielectric', fresnelBias: 0.12, subsurfaceScatter: 0.14, emissiveFloor: 0.0, keyRimBehavior: 'soft_translucent_highlight_roll' }),
    asciiGlyphGrammar: Object.freeze({ tonalRamp: ' ·,;:~=+▒░█', edgeStrokes: Object.freeze(['│', '╱', '╲', '─']), accentGlyphs: Object.freeze(['~', '·']), densityBias: 0.42 }),
    animationBreathingResponse: Object.freeze({ profileKey: 'marble', freqHz: 0.16, swayAmp: 0.0, liftAmp: 0.03, lumAmp: 0.03, stretchAllowed: false }),
    loreRelevance: 'Choir steps of the Citadel Nave and mirror-veined observatory decks of the Astral Sanctum.',
  }),
  Object.freeze({
    id: 'granite', code: 'GRANITE', name: 'Dry-Coursed Chevron Granite', category: 'lithic',
    wave1MaterialFamilyId: 0, wave1MaterialFamily: 'STONE',
    physicalProperties: Object.freeze({ densityKgM3: 2750, hardnessMohs: 6.8, thermalConductivity: 'medium', fractureMode: 'granular_conchoidal', acousticSignature: 'sharp_clack' }),
    surfaceConstruction: 'Interlocking mortarless speckled igneous blocks with feldspar crystal glints and chevron banding',
    roughness: Object.freeze({ min: 0.58, base: 0.74, max: 0.90 }),
    colour: Object.freeze({ baseHex: '#6c665f', highlightHex: '#b4aca0', shadowHex: '#2a2724', patinaHex: '#8a7356' }),
    weathering: 'Mica-fleck micro-sparkle under torchlight, wind-scoured dry joints, desert dust pockets',
    lightResponse: Object.freeze({ specularModel: 'microflake_mineral', fresnelBias: 0.07, subsurfaceScatter: 0.0, emissiveFloor: 0.0, keyRimBehavior: 'speckled_quartz_glints' }),
    asciiGlyphGrammar: Object.freeze({ tonalRamp: ' .,:;%#▓▒░#', edgeStrokes: Object.freeze(['│', '╱', '╲', '─']), accentGlyphs: Object.freeze([':', '%']), densityBias: 0.68 }),
    animationBreathingResponse: Object.freeze({ profileKey: 'granite', freqHz: 0.12, swayAmp: 0.0, liftAmp: 0.02, lumAmp: 0.02, stretchAllowed: false }),
    loreRelevance: 'Great Zimbabwe mortarless chevron towers of the Amber Catacombs and Intihuatana solar gnomons.',
  }),
  Object.freeze({
    id: 'limestone', code: 'LIMESTONE', name: 'Warm Honey Limestone', category: 'lithic',
    wave1MaterialFamilyId: 0, wave1MaterialFamily: 'STONE',
    physicalProperties: Object.freeze({ densityKgM3: 2320, hardnessMohs: 3.2, thermalConductivity: 'low', fractureMode: 'layered_sedimentary', acousticSignature: 'warm_hollow_tap' }),
    surfaceConstruction: 'Porous sedimentary travertine and honey-ochre nave blocks laid in stepped village terraces',
    roughness: Object.freeze({ min: 0.78, base: 0.88, max: 0.97 }),
    colour: Object.freeze({ baseHex: '#b8a386', highlightHex: '#eadac0', shadowHex: '#594836', patinaHex: '#8c7250' }),
    weathering: 'Soft rounded wind-carved corners, warm soot halos near lanterns, mossy rain drip streaks',
    lightResponse: Object.freeze({ specularModel: 'warm_diffuse_absorber', fresnelBias: 0.03, subsurfaceScatter: 0.05, emissiveFloor: 0.0, keyRimBehavior: 'golden_firelight_bloom' }),
    asciiGlyphGrammar: Object.freeze({ tonalRamp: ' ·.:-=+░▒▓', edgeStrokes: Object.freeze(['│', '╱', '╲', '─']), accentGlyphs: Object.freeze(['_', '·']), densityBias: 0.50 }),
    animationBreathingResponse: Object.freeze({ profileKey: 'limestone', freqHz: 0.14, swayAmp: 0.0, liftAmp: 0.03, lumAmp: 0.015, stretchAllowed: false }),
    loreRelevance: 'Sunlit Threshold Village balustrades where Happi & Sahra lived, and the warm upper piers of the Citadel.',
  }),
  Object.freeze({
    id: 'wood', code: 'WOOD', name: 'Spirit-Cedar & Molave Timber', category: 'timber',
    wave1MaterialFamilyId: 3, wave1MaterialFamily: 'WOOD',
    physicalProperties: Object.freeze({ densityKgM3: 720, hardnessMohs: 2.5, thermalConductivity: 'very_low', fractureMode: 'fibrous_splinter', acousticSignature: 'resonant_knock' }),
    surfaceConstruction: 'Interlocking Tang-Song Dougong bracket joinery and hand-planed okir-carved molave beams',
    roughness: Object.freeze({ min: 0.52, base: 0.68, max: 0.86 }),
    colour: Object.freeze({ baseHex: '#7c4d2e', highlightHex: '#b88254', shadowHex: '#331d10', patinaHex: '#524034' }),
    weathering: 'Longitudinal grain checks, silvered rain exposure, dark linseed-oil sheen on handled hafts',
    lightResponse: Object.freeze({ specularModel: 'anisotropic_grain', fresnelBias: 0.05, subsurfaceScatter: 0.02, emissiveFloor: 0.0, keyRimBehavior: 'silky_grain_band' }),
    asciiGlyphGrammar: Object.freeze({ tonalRamp: '_-~^\'iI!lH▒', edgeStrokes: Object.freeze(['║', '┌', '┐', '═']), accentGlyphs: Object.freeze(['=', '~']), densityBias: 0.54 }),
    animationBreathingResponse: Object.freeze({ profileKey: 'wood', freqHz: 0.22, swayAmp: 0.24, liftAmp: 0.12, lumAmp: 0.015, stretchAllowed: false }),
    loreRelevance: 'Seismic-flexing Dougong pagoda eaves, orchard pergolas, and weapon hafts of the Dawn-Lantern guilds.',
  }),
  Object.freeze({
    id: 'bronze', code: 'BRONZE', name: 'Ding-Alloy Cast Bronze', category: 'metallic',
    wave1MaterialFamilyId: 1, wave1MaterialFamily: 'METAL',
    physicalProperties: Object.freeze({ densityKgM3: 8800, hardnessMohs: 4.0, thermalConductivity: 'high', fractureMode: 'ductile_peen', acousticSignature: 'deep_bell_sustain' }),
    surfaceConstruction: 'Lost-wax cast ritual vessels, clamped column repair bands, and engraved temple bells',
    roughness: Object.freeze({ min: 0.24, base: 0.38, max: 0.58 }),
    colour: Object.freeze({ baseHex: '#a97942', highlightHex: '#e6c286', shadowHex: '#3f2814', patinaHex: '#467d6e' }),
    weathering: 'Olive-brown oil patina in recesses with burnished amber high-points and damp verdigris seam bloom',
    lightResponse: Object.freeze({ specularModel: 'ggx_warm_conductor', fresnelBias: 0.76, subsurfaceScatter: 0.0, emissiveFloor: 0.0, keyRimBehavior: 'warm_ochre_mirror_edge' }),
    asciiGlyphGrammar: Object.freeze({ tonalRamp: '·-=7LTxFEM█', edgeStrokes: Object.freeze(['┃', '⟋', '⟍', '━']), accentGlyphs: Object.freeze(['+', '▪']), densityBias: 0.62 }),
    animationBreathingResponse: Object.freeze({ profileKey: 'bronze', freqHz: 0.28, swayAmp: 0.0, liftAmp: 0.32, lumAmp: 0.07, stretchAllowed: false }),
    loreRelevance: 'Cast by Dacer’s lock-keepers into bell-clamps, incense braziers, and Nine-Heavens armillary gears.',
  }),
  Object.freeze({
    id: 'copper', code: 'COPPER', name: 'Verdigris-Sheathed Copper', category: 'metallic',
    wave1MaterialFamilyId: 1, wave1MaterialFamily: 'METAL',
    physicalProperties: Object.freeze({ densityKgM3: 8960, hardnessMohs: 3.0, thermalConductivity: 'very_high', fractureMode: 'malleable_dent', acousticSignature: 'warm_gong' }),
    surfaceConstruction: 'Planished sheet-copper spire tiles, riveted conduit pipes, and hammered sanctuary lantern hoods',
    roughness: Object.freeze({ min: 0.20, base: 0.42, max: 0.70 }),
    colour: Object.freeze({ baseHex: '#c86d48', highlightHex: '#f5b392', shadowHex: '#4d2215', patinaHex: '#3d9982' }),
    weathering: 'Signature turquoise-verdigris carbonate crust forming along rain drips while rivets gleam salmon-orange',
    lightResponse: Object.freeze({ specularModel: 'ggx_rosy_conductor', fresnelBias: 0.80, subsurfaceScatter: 0.0, emissiveFloor: 0.0, keyRimBehavior: 'rosy_copper_specular_vs_matte_patina' }),
    asciiGlyphGrammar: Object.freeze({ tonalRamp: '·:-17xTFE#█', edgeStrokes: Object.freeze(['┃', '⟋', '⟍', '━']), accentGlyphs: Object.freeze([':', '0']), densityBias: 0.60 }),
    animationBreathingResponse: Object.freeze({ profileKey: 'copper', freqHz: 0.30, swayAmp: 0.0, liftAmp: 0.34, lumAmp: 0.08, stretchAllowed: false }),
    loreRelevance: 'Citadel roof sheathing, Briar Abyss humidity-proof chimes, and Hollow Warden’s verdigris halberd.',
  }),
  Object.freeze({
    id: 'iron', code: 'IRON', name: 'Wootz Crucible Iron', category: 'metallic',
    wave1MaterialFamilyId: 1, wave1MaterialFamily: 'METAL',
    physicalProperties: Object.freeze({ densityKgM3: 7870, hardnessMohs: 4.5, thermalConductivity: 'high', fractureMode: 'forge_scale_chip', acousticSignature: 'heavy_clang' }),
    surfaceConstruction: 'Hammer-forged portcullis bars, heavy anchor chains, and brine-quenched crucible plates',
    roughness: Object.freeze({ min: 0.42, base: 0.60, max: 0.82 }),
    colour: Object.freeze({ baseHex: '#505b6d', highlightHex: '#9aa8bd', shadowHex: '#181d26', patinaHex: '#7c4328' }),
    weathering: 'Black mill-scale hammer dimples, red-brown oxide crust near brine channels, worn silver chain links',
    lightResponse: Object.freeze({ specularModel: 'ggx_rough_conductor', fresnelBias: 0.62, subsurfaceScatter: 0.0, emissiveFloor: 0.0, keyRimBehavior: 'gritty_gunmetal_edge_flash' }),
    asciiGlyphGrammar: Object.freeze({ tonalRamp: '·-=1xTLFM█▓', edgeStrokes: Object.freeze(['┃', '⟋', '⟍', '━']), accentGlyphs: Object.freeze(['#', '▪']), densityBias: 0.66 }),
    animationBreathingResponse: Object.freeze({ profileKey: 'iron', freqHz: 0.26, swayAmp: 0.0, liftAmp: 0.28, lumAmp: 0.05, stretchAllowed: false }),
    loreRelevance: 'Quenched in the Sunken Foundry’s brine locks for Citadel portcullises, cages, and Brinebeard’s anchor.',
  }),
  Object.freeze({
    id: 'steel', code: 'STEEL', name: 'Differential-Quenched River Steel', category: 'metallic',
    wave1MaterialFamilyId: 1, wave1MaterialFamily: 'METAL',
    physicalProperties: Object.freeze({ densityKgM3: 7850, hardnessMohs: 6.5, thermalConductivity: 'high', fractureMode: 'elastic_razor_flex', acousticSignature: 'singing_blade_ring' }),
    surfaceConstruction: 'Folded clay-tempered blades with subtle hamon wave line, fuller channels, and mirror-honed bevels',
    roughness: Object.freeze({ min: 0.12, base: 0.22, max: 0.36 }),
    colour: Object.freeze({ baseHex: '#94a3b8', highlightHex: '#f1f5f9', shadowHex: '#2b3648', patinaHex: '#64748b' }),
    weathering: 'Micro-scratches parallel to whetstone strokes, faint oil sheen, crisp white specular edge line',
    lightResponse: Object.freeze({ specularModel: 'ggx_anisotropic_blade', fresnelBias: 0.88, subsurfaceScatter: 0.0, emissiveFloor: 0.0, keyRimBehavior: 'knife_sharp_specular_glint' }),
    asciiGlyphGrammar: Object.freeze({ tonalRamp: '·-17XTLFE█*', edgeStrokes: Object.freeze(['┃', '⟋', '⟍', '━']), accentGlyphs: Object.freeze(['*', '+']), densityBias: 0.58 }),
    animationBreathingResponse: Object.freeze({ profileKey: 'steel', freqHz: 0.32, swayAmp: 0.0, liftAmp: 0.42, lumAmp: 0.10, stretchAllowed: false }),
    loreRelevance: 'Ronin’s iaijutsu steel and Happi’s Citadel blades tempered by Azure-Cloud swordsmiths.',
  }),
  Object.freeze({
    id: 'gold', code: 'GOLD', name: 'Coricancha Tumbaga Gold', category: 'metallic',
    wave1MaterialFamilyId: 2, wave1MaterialFamily: 'GOLD',
    physicalProperties: Object.freeze({ densityKgM3: 19300, hardnessMohs: 2.8, thermalConductivity: 'very_high', fractureMode: 'soft_burnish', acousticSignature: 'rich_chime' }),
    surfaceConstruction: 'Repoussé sun-sheathing, chased gold filigree bands, and gilded armillary inlay rings',
    roughness: Object.freeze({ min: 0.10, base: 0.20, max: 0.34 }),
    colour: Object.freeze({ baseHex: '#d4a938', highlightHex: '#fef08a', shadowHex: '#6b450d', patinaHex: '#b47b24' }),
    weathering: 'Never rusts; acquires warm satin micro-scuffs and darkened recessed chased grooves',
    lightResponse: Object.freeze({ specularModel: 'ggx_precious_conductor', fresnelBias: 0.94, subsurfaceScatter: 0.0, emissiveFloor: 0.04, keyRimBehavior: 'radiant_warm_star_sparkle' }),
    asciiGlyphGrammar: Object.freeze({ tonalRamp: '·:+▪0TX◈$✦█', edgeStrokes: Object.freeze(['┃', '⟋', '⟍', '━']), accentGlyphs: Object.freeze(['✦', '✹']), densityBias: 0.60 }),
    animationBreathingResponse: Object.freeze({ profileKey: 'gold', freqHz: 0.34, swayAmp: 0.0, liftAmp: 0.38, lumAmp: 0.12, stretchAllowed: false }),
    loreRelevance: 'Inca Coricancha solar-anvil sheathing, Five-Sign UI crestwork, and royal treasury talismans.',
  }),
  Object.freeze({
    id: 'silver', code: 'SILVER', name: 'Lunar-Mirror Silver', category: 'metallic',
    wave1MaterialFamilyId: 2, wave1MaterialFamily: 'GOLD',
    physicalProperties: Object.freeze({ densityKgM3: 10490, hardnessMohs: 2.7, thermalConductivity: 'highest', fractureMode: 'soft_ductile', acousticSignature: 'high_crystalline_chime' }),
    surfaceConstruction: 'Niello-inlaid lunar clasps, hammered mirror-frames, and filigree moon-ward chains',
    roughness: Object.freeze({ min: 0.08, base: 0.18, max: 0.32 }),
    colour: Object.freeze({ baseHex: '#cbd5e1', highlightHex: '#ffffff', shadowHex: '#475569', patinaHex: '#636c82' }),
    weathering: 'Cool blue-black sulfide tarnish collecting inside engraved crescents against blinding mirror ridges',
    lightResponse: Object.freeze({ specularModel: 'ggx_high_reflectance', fresnelBias: 0.96, subsurfaceScatter: 0.0, emissiveFloor: 0.02, keyRimBehavior: 'cool_lunar_pinpoint_flash' }),
    asciiGlyphGrammar: Object.freeze({ tonalRamp: '·:+0TX◈M✦♦█', edgeStrokes: Object.freeze(['┃', '⟋', '⟍', '━']), accentGlyphs: Object.freeze(['✦', '◈']), densityBias: 0.56 }),
    animationBreathingResponse: Object.freeze({ profileKey: 'silver', freqHz: 0.36, swayAmp: 0.0, liftAmp: 0.36, lumAmp: 0.11, stretchAllowed: false }),
    loreRelevance: 'Mirror-conduit backing of the Five-Sign Gate and Moonhowl’s lunar wards.',
  }),
  Object.freeze({
    id: 'ceramic', code: 'CERAMIC', name: 'Cerulean Celadon Ceramic', category: 'vitreous',
    wave1MaterialFamilyId: 12, wave1MaterialFamily: 'CRYSTAL',
    physicalProperties: Object.freeze({ densityKgM3: 2400, hardnessMohs: 6.0, thermalConductivity: 'low', fractureMode: 'clean_shard_snap', acousticSignature: 'porcelain_tink' }),
    surfaceConstruction: 'Kiln-fired stoneware runner tiles and Song-celadon basins with fine craquelure glaze',
    roughness: Object.freeze({ min: 0.14, base: 0.24, max: 0.42 }),
    colour: Object.freeze({ baseHex: '#28749c', highlightHex: '#93dcf5', shadowHex: '#10344a', patinaHex: '#3c8f88' }),
    weathering: 'Hairline crazing network darkened by centuries of rainwater and chipped terracotta biscuit edges',
    lightResponse: Object.freeze({ specularModel: 'clearcoat_glaze', fresnelBias: 0.28, subsurfaceScatter: 0.06, emissiveFloor: 0.0, keyRimBehavior: 'wet_glossy_tile_sheen' }),
    asciiGlyphGrammar: Object.freeze({ tonalRamp: '·:<>aAdK◇◈◊', edgeStrokes: Object.freeze(['╽', '◿', '◺', '╾']), accentGlyphs: Object.freeze(['°', '◇']), densityBias: 0.48 }),
    animationBreathingResponse: Object.freeze({ profileKey: 'ceramic', freqHz: 0.20, swayAmp: 0.0, liftAmp: 0.10, lumAmp: 0.04, stretchAllowed: false }),
    loreRelevance: 'Cerulean glazed runner guiding pilgrims from the sunlit village terrace into the Citadel Mirror Portal.',
  }),
  Object.freeze({
    id: 'glass', code: 'GLASS', name: 'Lead-Camed Stained Glass', category: 'vitreous',
    wave1MaterialFamilyId: 12, wave1MaterialFamily: 'CRYSTAL',
    physicalProperties: Object.freeze({ densityKgM3: 2520, hardnessMohs: 5.5, thermalConductivity: 'low', fractureMode: 'conchoidal_shatter', acousticSignature: 'sharp_chime' }),
    surfaceConstruction: 'Crown-blown polychrome rose-window panes set in dark lead cames and alchemy flasks',
    roughness: Object.freeze({ min: 0.04, base: 0.10, max: 0.20 }),
    colour: Object.freeze({ baseHex: '#60a5fa', highlightHex: '#e0f2fe', shadowHex: '#1e3a5f', patinaHex: '#a78bfa' }),
    weathering: 'Seed bubbles trapped inside hand-blown panes, iridescent frost bloom, leaded solder seams',
    lightResponse: Object.freeze({ specularModel: 'transmissive_fresnel', fresnelBias: 0.42, subsurfaceScatter: 0.48, emissiveFloor: 0.12, keyRimBehavior: 'colored_caustic_transmission' }),
    asciiGlyphGrammar: Object.freeze({ tonalRamp: ' ·`<>aAk◇◈♦', edgeStrokes: Object.freeze(['╽', '◿', '◺', '╾']), accentGlyphs: Object.freeze(['✧', '·']), densityBias: 0.36 }),
    animationBreathingResponse: Object.freeze({ profileKey: 'glass', freqHz: 0.44, swayAmp: 0.0, liftAmp: 0.14, lumAmp: 0.12, stretchAllowed: false }),
    loreRelevance: 'Five-Signs Cathedral Rose Window panes and Sahra’s resonant mirror-glass boundary.',
  }),
  Object.freeze({
    id: 'crystal', code: 'CRYSTAL', name: 'Faceted Resonance Crystal', category: 'vitreous',
    wave1MaterialFamilyId: 12, wave1MaterialFamily: 'CRYSTAL',
    physicalProperties: Object.freeze({ densityKgM3: 2650, hardnessMohs: 7.5, thermalConductivity: 'medium', fractureMode: 'prismatic_cleavage', acousticSignature: 'harmonic_chord' }),
    surfaceConstruction: 'Naturally terminated hexagonal quartz & amethyst prisms with razor facet junctions',
    roughness: Object.freeze({ min: 0.03, base: 0.09, max: 0.18 }),
    colour: Object.freeze({ baseHex: '#8b5cf6', highlightHex: '#f5d0fe', shadowHex: '#2e1065', patinaHex: '#38bdf8' }),
    weathering: 'Internal fracture rainbows, frost-dusted base matrices, pulsing harmonic core refractions',
    lightResponse: Object.freeze({ specularModel: 'prismatic_refraction', fresnelBias: 0.56, subsurfaceScatter: 0.65, emissiveFloor: 0.22, keyRimBehavior: 'sharp_facet_prism_flare' }),
    asciiGlyphGrammar: Object.freeze({ tonalRamp: '·<>aAdDk◇◈◊♦', edgeStrokes: Object.freeze(['╽', '◿', '◺', '╾']), accentGlyphs: Object.freeze(['✦', '♦']), densityBias: 0.52 }),
    animationBreathingResponse: Object.freeze({ profileKey: 'crystal', freqHz: 0.58, swayAmp: 0.0, liftAmp: 0.18, lumAmp: 0.18, stretchAllowed: false }),
    loreRelevance: 'Five-Sign Keystone prisms and Starweaver’s harmonic conduit shards.',
  }),
  Object.freeze({
    id: 'leather', code: 'LEATHER', name: 'Oil-Tanned Harness Leather', category: 'organic',
    wave1MaterialFamilyId: 5, wave1MaterialFamily: 'LEATHER',
    physicalProperties: Object.freeze({ densityKgM3: 860, hardnessMohs: 1.5, thermalConductivity: 'low', fractureMode: 'creased_tear', acousticSignature: 'supple_creak' }),
    surfaceConstruction: 'Vegetable-tanned thick hide panels with saddle-stitched welts, brass buckles, and flexed creases',
    roughness: Object.freeze({ min: 0.44, base: 0.62, max: 0.80 }),
    colour: Object.freeze({ baseHex: '#6b4226', highlightHex: '#a97149', shadowHex: '#29160b', patinaHex: '#4a2c18' }),
    weathering: 'Burnished knee/elbow highlights, darkened oil creases, scuff marks along scabbard throats',
    lightResponse: Object.freeze({ specularModel: 'soft_sheen_dielectric', fresnelBias: 0.10, subsurfaceScatter: 0.04, emissiveFloor: 0.0, keyRimBehavior: 'warm_waxed_crease_sheen' }),
    asciiGlyphGrammar: Object.freeze({ tonalRamp: '.:_~()[]nm▒', edgeStrokes: Object.freeze(['┆', '⧸', '⧹', '┄']), accentGlyphs: Object.freeze(['#', '=']), densityBias: 0.58 }),
    animationBreathingResponse: Object.freeze({ profileKey: 'leather', freqHz: 0.28, swayAmp: 0.72, liftAmp: 0.22, lumAmp: 0.02, stretchAllowed: false }),
    loreRelevance: 'Adventurer boots, scabbard rigs, and Indie’s blueprint satchel straps.',
  }),
  Object.freeze({
    id: 'fabric', code: 'FABRIC', name: 'Jacquard Guild Cloth & Silk', category: 'organic',
    wave1MaterialFamilyId: 4, wave1MaterialFamily: 'FABRIC',
    physicalProperties: Object.freeze({ densityKgM3: 320, hardnessMohs: 1.0, thermalConductivity: 'very_low', fractureMode: 'thread_fray', acousticSignature: 'soft_rustle' }),
    surfaceConstruction: 'Woven heavy cloak wool, gold-threaded Five-Sign banners, and bias-cut fluttering crimson silk',
    roughness: Object.freeze({ min: 0.62, base: 0.82, max: 0.96 }),
    colour: Object.freeze({ baseHex: '#9f1d35', highlightHex: '#fb7185', shadowHex: '#3d0914', patinaHex: '#c9a227' }),
    weathering: 'Frayed hems, rain-heavy lower borders, sun-faded folds catching soft grazing rim light',
    lightResponse: Object.freeze({ specularModel: 'charlie_velvet_sheen', fresnelBias: 0.22, subsurfaceScatter: 0.16, emissiveFloor: 0.0, keyRimBehavior: 'broad_grazing_cloth_rim' }),
    asciiGlyphGrammar: Object.freeze({ tonalRamp: '.,(){}csCSmW', edgeStrokes: Object.freeze(['┆', '⧸', '⧹', '┄']), accentGlyphs: Object.freeze(['[', ']']), densityBias: 0.48 }),
    animationBreathingResponse: Object.freeze({ profileKey: 'fabric', freqHz: 0.38, swayAmp: 1.85, liftAmp: 0.42, lumAmp: 0.05, stretchAllowed: false }),
    loreRelevance: 'Sahra’s crimson ribbon, Happi’s traveling cloak, and Citadel Sanctuary guild banners.',
  }),
  Object.freeze({
    id: 'fur', code: 'FUR', name: 'Layered Alpine Pelt & Mane', category: 'organic',
    wave1MaterialFamilyId: 6, wave1MaterialFamily: 'FUR',
    physicalProperties: Object.freeze({ densityKgM3: 280, hardnessMohs: 1.0, thermalConductivity: 'insulating', fractureMode: 'tufted_parting', acousticSignature: 'muffled_brush' }),
    surfaceConstruction: 'Dense directional undercoat tufts overlaid with longer guard hairs clumped along limb contour',
    roughness: Object.freeze({ min: 0.68, base: 0.84, max: 0.96 }),
    colour: Object.freeze({ baseHex: '#785032', highlightHex: '#d6b48c', shadowHex: '#28180e', patinaHex: '#94a3b8' }),
    weathering: 'Frost-tipped outer guard hairs, rain-matted shoulder clumps, silvered ridge highlights',
    lightResponse: Object.freeze({ specularModel: 'kajiya_kay_strand', fresnelBias: 0.34, subsurfaceScatter: 0.18, emissiveFloor: 0.0, keyRimBehavior: 'haloed_backlit_tuft_rim' }),
    asciiGlyphGrammar: Object.freeze({ tonalRamp: '`\'\"^vrnuwVmW', edgeStrokes: Object.freeze(['┊', '╰', '╯', '┈']), accentGlyphs: Object.freeze(['y', 'Y']), densityBias: 0.64 }),
    animationBreathingResponse: Object.freeze({ profileKey: 'fur', freqHz: 0.32, swayAmp: 1.15, liftAmp: 0.32, lumAmp: 0.03, stretchAllowed: false }),
    loreRelevance: 'Honeybear’s resin-crusted winter coat and Moonhowl’s silver-tipped lycan mane.',
  }),
  Object.freeze({
    id: 'feathers', code: 'FEATHERS', name: 'Barbed Seraph & Raptor Plumes', category: 'organic',
    wave1MaterialFamilyId: 7, wave1MaterialFamily: 'FEATHERS',
    physicalProperties: Object.freeze({ densityKgM3: 180, hardnessMohs: 1.5, thermalConductivity: 'insulating', fractureMode: 'vane_split', acousticSignature: 'whispering_whoosh' }),
    surfaceConstruction: 'Overlapping shingled vanes radiating off a central rachis shaft with iridescent edge barbs',
    roughness: Object.freeze({ min: 0.32, base: 0.50, max: 0.72 }),
    colour: Object.freeze({ baseHex: '#e2e8f0', highlightHex: '#fffbeb', shadowHex: '#475569', patinaHex: '#38bdf8' }),
    weathering: 'Notched flight-tip barbs, subtle iridescent oil sheen along wing primaries, buoyant breeze lift',
    lightResponse: Object.freeze({ specularModel: 'iridescent_anisotropic', fresnelBias: 0.38, subsurfaceScatter: 0.28, emissiveFloor: 0.04, keyRimBehavior: 'luminous_shingled_vane_glow' }),
    asciiGlyphGrammar: Object.freeze({ tonalRamp: '`\'~^vyfYVw✦', edgeStrokes: Object.freeze(['┊', '╰', '╯', '┈']), accentGlyphs: Object.freeze(['~', '✦']), densityBias: 0.44 }),
    animationBreathingResponse: Object.freeze({ profileKey: 'feathers', freqHz: 0.36, swayAmp: 1.45, liftAmp: 0.68, lumAmp: 0.05, stretchAllowed: false }),
    loreRelevance: 'Sora’s skybound seraph wings and the rare Sanctuary Feathers hidden across Citadel strata.',
  }),
  Object.freeze({
    id: 'bone', code: 'BONE', name: 'Fossilized Ivory & Ossuary Bone', category: 'organic',
    wave1MaterialFamilyId: 8, wave1MaterialFamily: 'BONE',
    physicalProperties: Object.freeze({ densityKgM3: 1900, hardnessMohs: 4.5, thermalConductivity: 'low', fractureMode: 'splinter_chalk', acousticSignature: 'dry_clatter' }),
    surfaceConstruction: 'Dense cortical ivory ridges transitioning into porous spongy joints and carved rune inlays',
    roughness: Object.freeze({ min: 0.36, base: 0.54, max: 0.76 }),
    colour: Object.freeze({ baseHex: '#dfd5c0', highlightHex: '#fbf8f1', shadowHex: '#5c5243', patinaHex: '#998768' }),
    weathering: 'Amber nicotine-aged crevices, hairline drying checks, satin polish on handled relic grips',
    lightResponse: Object.freeze({ specularModel: 'waxy_organic_subsurface', fresnelBias: 0.14, subsurfaceScatter: 0.20, emissiveFloor: 0.0, keyRimBehavior: 'warm_ivory_parchment_roll' }),
    asciiGlyphGrammar: Object.freeze({ tonalRamp: '.:iIlcCL0O█', edgeStrokes: Object.freeze(['│', '╱', '╲', '─']), accentGlyphs: Object.freeze(['H', '▪']), densityBias: 0.50 }),
    animationBreathingResponse: Object.freeze({ profileKey: 'bone', freqHz: 0.18, swayAmp: 0.06, liftAmp: 0.14, lumAmp: 0.02, stretchAllowed: false }),
    loreRelevance: 'Carved Dzimbabwe ancestor tallies, beast trophies, and ossuary guardian relics.',
  }),
  Object.freeze({
    id: 'water', code: 'WATER', name: 'Reflective Cistern & Mirror Water', category: 'elemental',
    wave1MaterialFamilyId: 11, wave1MaterialFamily: 'WATER',
    physicalProperties: Object.freeze({ densityKgM3: 1000, hardnessMohs: 0.0, thermalConductivity: 'medium', fractureMode: 'ripple_dispersion', acousticSignature: 'lapping_echo' }),
    surfaceConstruction: 'Traveling horizontal wave troughs reflecting inverted firelight, architecture, and sky colour',
    roughness: Object.freeze({ min: 0.02, base: 0.06, max: 0.14 }),
    colour: Object.freeze({ baseHex: '#1e5f8a', highlightHex: '#bae6fd', shadowHex: '#0a1f33', patinaHex: '#2dd4bf' }),
    weathering: 'Continuous concentric raindrop rings, shoreline foam bands, depth-attenuated turquoise absorption',
    lightResponse: Object.freeze({ specularModel: 'schlick_water_reflection', fresnelBias: 0.65, subsurfaceScatter: 0.35, emissiveFloor: 0.05, keyRimBehavior: 'dancing_horizontal_caustic_glints' }),
    asciiGlyphGrammar: Object.freeze({ tonalRamp: '_~∼∿≈°◌o○O◎◐', edgeStrokes: Object.freeze(['╎', '╭', '╮', '╌']), accentGlyphs: Object.freeze(['≈', '◉']), densityBias: 0.46 }),
    animationBreathingResponse: Object.freeze({ profileKey: 'water', freqHz: 0.62, swayAmp: 1.90, liftAmp: 0.24, lumAmp: 0.14, stretchAllowed: true }),
    loreRelevance: 'Flooded aqueducts of Briar Abyss, sunken foundry quench channels, and the Mirror Portal threshold.',
  }),
  Object.freeze({
    id: 'fire', code: 'FIRE', name: 'Multi-Stage Brazier & Pyro Flame', category: 'elemental',
    wave1MaterialFamilyId: 9, wave1MaterialFamily: 'FIRE',
    physicalProperties: Object.freeze({ densityKgM3: 0.3, hardnessMohs: 0.0, thermalConductivity: 'radiative', fractureMode: 'turbulent_advection', acousticSignature: 'crackling_roar' }),
    surfaceConstruction: 'Three-stage buoyant plasma plume: white-gold core -> curling amber tongues -> crimson ash sparks',
    roughness: Object.freeze({ min: 0.0, base: 0.04, max: 0.10 }),
    colour: Object.freeze({ baseHex: '#f97316', highlightHex: '#fffbeb', shadowHex: '#991b1b', patinaHex: '#fde047' }),
    weathering: 'Never static; casts flickering warm pools onto neighboring masonry and sheds upward ember trails',
    lightResponse: Object.freeze({ specularModel: 'blackbody_emissive', fresnelBias: 0.0, subsurfaceScatter: 1.0, emissiveFloor: 0.92, keyRimBehavior: 'self_illuminated_hdr_core' }),
    asciiGlyphGrammar: Object.freeze({ tonalRamp: '`^~jfzJZ*&✦✹', edgeStrokes: Object.freeze(['╿', '◸', '◹', '╼']), accentGlyphs: Object.freeze(['@', '✹']), densityBias: 0.72 }),
    animationBreathingResponse: Object.freeze({ profileKey: 'fire', freqHz: 1.35, swayAmp: 2.60, liftAmp: 1.85, lumAmp: 0.28, stretchAllowed: true }),
    loreRelevance: 'Twin Citadel entrance braziers, Coricancha molten crucibles, and Lina Reverse’s twin-dragon pyromancy.',
  }),
  Object.freeze({
    id: 'ice', code: 'ICE', name: 'Glacial Rime & Sovereign Ice', category: 'elemental',
    wave1MaterialFamilyId: 10, wave1MaterialFamily: 'ICE',
    physicalProperties: Object.freeze({ densityKgM3: 917, hardnessMohs: 2.0, thermalConductivity: 'medium_low', fractureMode: 'brittle_crystalline_spall', acousticSignature: 'sharp_glass_crack' }),
    surfaceConstruction: 'Translucent deep-cyan glacial core veiled in frosted white rime crusts and fractured icicle spears',
    roughness: Object.freeze({ min: 0.06, base: 0.18, max: 0.45 }),
    colour: Object.freeze({ baseHex: '#38bdf8', highlightHex: '#f0f9ff', shadowHex: '#0c4a6e', patinaHex: '#a5f3fc' }),
    weathering: 'Sublimating cold vapor wisps, internal trapped air-bubble strata, razor frost edges',
    lightResponse: Object.freeze({ specularModel: 'deep_subsurface_ice', fresnelBias: 0.50, subsurfaceScatter: 0.74, emissiveFloor: 0.14, keyRimBehavior: 'cyan_internal_scatter_white_rim' }),
    asciiGlyphGrammar: Object.freeze({ tonalRamp: '·`<>°kK◇◈◊♦✦', edgeStrokes: Object.freeze(['╽', '◿', '◺', '╾']), accentGlyphs: Object.freeze(['°', '✦']), densityBias: 0.50 }),
    animationBreathingResponse: Object.freeze({ profileKey: 'ice', freqHz: 0.46, swayAmp: 0.12, liftAmp: 0.20, lumAmp: 0.15, stretchAllowed: false }),
    loreRelevance: 'Frost Titan’s glacial barricades, Sugarplum’s spun-frost lace, and Astral Sanctum vacuum rime.',
  }),
  Object.freeze({
    id: 'arcane', code: 'ARCANE', name: 'Five-Signs Harmonic Arcane', category: 'elemental',
    wave1MaterialFamilyId: 14, wave1MaterialFamily: 'ARCANE',
    physicalProperties: Object.freeze({ densityKgM3: 0.05, hardnessMohs: 0.0, thermalConductivity: 'non_thermal_harmonic', fractureMode: 'phase_interference', acousticSignature: 'glass_harmonica_hum' }),
    surfaceConstruction: 'Rotating concentric glyph rings, violet-indigo phase filaments, and synchronized Five-Sign sparks',
    roughness: Object.freeze({ min: 0.0, base: 0.05, max: 0.12 }),
    colour: Object.freeze({ baseHex: '#a855f7', highlightHex: '#f3e8ff', shadowHex: '#3b0764', patinaHex: '#38bdf8' }),
    weathering: 'Harmonic interference ripples shifting between amethyst, cerulean, and starlight gold',
    lightResponse: Object.freeze({ specularModel: 'harmonic_emissive_field', fresnelBias: 0.40, subsurfaceScatter: 0.90, emissiveFloor: 0.84, keyRimBehavior: 'luminous_rune_vortex_bloom' }),
    asciiGlyphGrammar: Object.freeze({ tonalRamp: '·?°◌jzZ&@◉●✦✹', edgeStrokes: Object.freeze(['╿', '◸', '◹', '╼']), accentGlyphs: Object.freeze(['◈', '✦']), densityBias: 0.64 }),
    animationBreathingResponse: Object.freeze({ profileKey: 'arcane', freqHz: 0.88, swayAmp: 1.75, liftAmp: 1.10, lumAmp: 0.24, stretchAllowed: true }),
    loreRelevance: 'The Five-Signs Mirror Conduit binding the Citadel depths, Time Oracle’s chronos rings, and Sora’s seal.',
  }),
]);

export const MATERIAL_LIBRARY_23_CODES = Object.freeze(MATERIAL_LIBRARY_23.map((m) => m.code));
export const MATERIAL_LIBRARY_23_BY_ID = Object.freeze(
  Object.fromEntries(MATERIAL_LIBRARY_23.flatMap((m) => [[m.id, m], [m.code, m]]))
);

export function getMaterial23(idOrCode = 'stone') {
  const key = String(idOrCode || 'stone').trim();
  return MATERIAL_LIBRARY_23_BY_ID[key] || MATERIAL_LIBRARY_23_BY_ID[key.toLowerCase()] || MATERIAL_LIBRARY_23_BY_ID[key.toUpperCase()] || MATERIAL_LIBRARY_23[0];
}

export function listMaterials23() {
  return MATERIAL_LIBRARY_23;
}

/**
 * 8 Boss-Linked Relic Provenance Stories tying combat drops to world architecture and hidden easter eggs.
 */
export const BOSS_RELIC_PROVENANCE_WEB = Object.freeze([
  Object.freeze({ bossId: 'hollowwarden', relicName: 'Warden Key-Halberd of the First Lock', biomeId: 'obsidian_courtyard', materialId: 'verdigris_copper', lore: 'Cast when Dacer sealed the First Sign; its verdigris haft still rings when carried past the left weathered nave column.', easterEggHint: 'Examine the bronze-repaired right foreground column on the Citadel steps.' }),
  Object.freeze({ bossId: 'lina_reverse', relicName: 'Cinder-Rose Diadem of Reversed Dawn', biomeId: 'obsidian_courtyard', materialId: 'gaudi_stained_crystal', lore: 'Cut from the top ruby petal of the Citadel Rose Window after Lina inverted the sanctuary bell.', easterEggHint: 'The 8-petal rose window glows in the exact colour sequence of the Five Signs.' }),
  Object.freeze({ bossId: 'honeybear', relicName: 'Dzimbabwe Amber-Comb Greatmaul', biomeId: 'amber_catacombs', materialId: 'antique_tumbaga_gold', lore: 'Found wedged beneath the conical dry-stone granary tower where wild bees nested inside hollow electrum chimes.', easterEggHint: 'A carved chevron band on the catacomb monolith marks the secret honey vault.' }),
  Object.freeze({ bossId: 'wobble', relicName: 'Celadon Crown of the Sunken Cistern', biomeId: 'amber_catacombs', materialId: 'cerulean_glazed_ceramic', lore: 'A cracked Song-glazed ceremonial basin that absorbed centuries of runoff from the Citadel aqueduct.', easterEggHint: 'Notice the cerulean ceramic runner leading straight into the Mirror Portal.' }),
  Object.freeze({ bossId: 'brinebeard', relicName: 'Coricancha Barnacle-Cast Cutlass', biomeId: 'sunken_foundry', materialId: 'wootz_forged_iron', lore: 'Quenched in molten sun-anvil slag and salted with abyssal brine from the flooded foundry locks.', easterEggHint: 'Twin crucible runnels align with the equinox shadows on the polygonal floor.' }),
  Object.freeze({ bossId: 'vespa', relicName: 'Spirit-Bamboo Stinger Needle', biomeId: 'briar_abyss', materialId: 'sanctuary_velvet_moss', lore: 'Carved from a single banyan-strangled Prasat spire where jade dew never evaporates.', easterEggHint: 'Glowing wildflowers beside the Citadel stairs mirror the Briar Abyss flora.' }),
  Object.freeze({ bossId: 'moonhowl', relicName: 'Silver-Crescent Lupine Talisman', biomeId: 'briar_abyss', materialId: 'veined_sanctuary_marble', lore: 'Etched under the same waxing crescent that hangs above the ruined right aqueduct.', easterEggHint: 'The crescent moon on the Start Screen aligns with the third aqueduct arch.' }),
  Object.freeze({ bossId: 'storm', relicName: 'Intihuatana Nine-Heavens Astrolabe', biomeId: 'astral_sanctum', materialId: 'mirror_conduit_fire', lore: 'Its interlocking golden rings once tracked Sahra’s passage across the deeper mirror lock.', easterEggHint: 'The Five-Signs hairline atop Citadel frames encodes the astrolabe spectrum.' }),
]);

/**
 * 4 Canonical Architectural & Environmental Easter Eggs embedded across KIZUNA's world.
 */
export const WORLD_EASTER_EGGS = Object.freeze([
  Object.freeze({ id: 'five_signs_rose_spectrum', location: 'Title Cathedral Rose Window & UI Crest', clue: 'Ruby, Amber, Emerald, Cerulean, and Amethyst panes echo the Five Signs keeping the deeper lock shut.' }),
  Object.freeze({ id: 'asymmetric_column_repair', location: 'Citadel Entrance Foreground Piers', clue: 'The left column yields to creeping emerald ivy while the right bears Dacer’s bronze-and-verdigris clamp bands.' }),
  Object.freeze({ id: 'cerulean_mirror_runner', location: 'Sanctuary Stairway & Mirror Portal', clue: 'Glazed cerulean tiles carry the eye from Happi’s boots directly to Sahra’s mirror conduit.' }),
  Object.freeze({ id: 'moonblossom_seam_bloom', location: 'Courtyard Flagstone Crevices', clue: 'Small glowing marigold and moonblossom tufts mark where spirit-water seeps beneath the obsidian flagstones.' }),
]);

/**
 * Progressive Light & Emotional Color Script:
 * Stage 0 opens in a warm, sunlit living village morning before descending through dusk
 * and progressively darker, colder, more mythic Citadel strata.
 */
export const STAGE_PROGRESSION_LIGHT_SCRIPT = Object.freeze([
  Object.freeze({
    stage: 0,
    id: 'sunlit_threshold_village',
    label: 'Stage 0 · Sunlit Threshold Village',
    ambientHex: '#ffe6b8',
    keyLightHex: '#ffd27d',
    shadowHex: '#3f506e',
    fogDensity: 0.0022,
    meanLuminanceTarget: 0.62,
    warmthKelvin: 5200,
    mood: 'warm living morning orchards, lantern smoke, market hearth, serene everyday life before the fracture',
  }),
  Object.freeze({
    stage: 1,
    id: 'obsidian_courtyard',
    label: 'Stage 1 · Outer Obsidian Courtyard',
    ambientHex: '#8ba4cc',
    keyLightHex: '#ffc578',
    shadowHex: '#182236',
    fogDensity: 0.0042,
    meanLuminanceTarget: 0.38,
    warmthKelvin: 3900,
    mood: 'rain-washed twilight slate, warm bronze braziers holding back dusk mist',
  }),
  Object.freeze({
    stage: 2,
    id: 'amber_catacombs',
    label: 'Stage 2 · Amber Catacombs',
    ambientHex: '#a67b52',
    keyLightHex: '#ffb35c',
    shadowHex: '#1f140c',
    fogDensity: 0.0052,
    meanLuminanceTarget: 0.30,
    warmthKelvin: 2900,
    mood: 'subterranean dry-stone ochre shafts, oil-torch pools, ancestral dust and stillness',
  }),
  Object.freeze({
    stage: 3,
    id: 'sunken_foundry',
    label: 'Stage 3 · Sunken Foundry',
    ambientHex: '#6c7288',
    keyLightHex: '#ff8a38',
    shadowHex: '#121017',
    fogDensity: 0.0050,
    meanLuminanceTarget: 0.25,
    warmthKelvin: 2400,
    mood: 'high-contrast slag heat slashing across dark seismic polygonal basalt',
  }),
  Object.freeze({
    stage: 4,
    id: 'briar_abyss',
    label: 'Stage 4 · Briar Abyss',
    ambientHex: '#4f7f78',
    keyLightHex: '#7be0c3',
    shadowHex: '#0b1416',
    fogDensity: 0.0062,
    meanLuminanceTarget: 0.22,
    warmthKelvin: 6400,
    mood: 'damp jade gorge mist, bioluminescent spore-lanterns, reclaimed silent stone',
  }),
  Object.freeze({
    stage: 5,
    id: 'astral_sanctum',
    label: 'Stage 5 · Astral Sanctum',
    ambientHex: '#4f4a85',
    keyLightHex: '#c8b6ff',
    shadowHex: '#070612',
    fogDensity: 0.0058,
    meanLuminanceTarget: 0.19,
    warmthKelvin: 8200,
    mood: 'star-suspended obsidian marble lit only by solar gold armillary arcs and mirror fracture',
  }),
]);

/**
 * Civilization sociology, ecology, metallurgy, and belief profiles linking each Citadel biome's
 * architecture to how its inhabitants lived, built, worshipped, and adapted physiologically.
 */
export const BIOME_ECOLOGY_AND_SOCIETY_PROFILES = Object.freeze({
  obsidian_courtyard: Object.freeze({
    biomeId: 'obsidian_courtyard',
    governance: 'Monastic sword-sect magistrate hierarchy enforcing the outer quarantine seal',
    economy: 'Slate quarrying, incense-bronze casting, rain-cistern tollway tariffs',
    philosophy: 'Harmony of yielding timber (dougong) flexing beneath unyielding stone doctrine',
    metallurgy: 'Quenched bronze ding-alloy clamped over cracked obsidian piers to arrest seismic shear',
    ecology: 'Damp alpine moss, crevice ferns, courtyard moonblossoms fed by aqueduct seepage',
    faunaPhysiology: 'Slate-armored sentinels and mist-stepped duellists built for rain traction on wide steps',
  }),
  amber_catacombs: Object.freeze({
    biomeId: 'amber_catacombs',
    governance: 'Ancestor-vault custodians preserving royal grain tallies and funerary memory rings',
    economy: 'Dry-stone masonry guilds, beeswax/electrum trade, subterranean cool-storage tithes',
    philosophy: 'Permanence carved by subtraction (Lalibela) paired with mortarless balance (Great Zimbabwe)',
    metallurgy: 'Hammered Nubian electrum bands and low-tin ochre-patina rivets resisting dry vault air',
    ecology: 'Arid subterranean reliquary — zero green canopy foliage; only amber resin, dust, and cave hive wax',
    faunaPhysiology: 'Broad-chested burrowers and hive-adapted guardians with amber-chitin insulation and low-light senses',
  }),
  sunken_foundry: Object.freeze({
    biomeId: 'sunken_foundry',
    governance: 'Guild-state solar engineers commanding bellows shifts and seismic lock maintenance',
    economy: 'Volcanic basalt dressing, tumbaga gold-sheathing, crucible iron export for the Five Locks',
    philosophy: 'Force channeled cleanly through battered walls and knife-tight polygonal joints',
    metallurgy: 'Wootz crucible iron quenched in brine channels beside gilded tumbaga solar conductors',
    ecology: 'Sterile thermal gorge — molten slag channels replace soil beds; no forest shrubs survive furnace heat',
    faunaPhysiology: 'Heat-vented forge constructs, slag-shelled brutes, and brine-seasoned iron corsairs',
  }),
  briar_abyss: Object.freeze({
    biomeId: 'briar_abyss',
    governance: 'Fragmented root-wardens and exiled herbalists who stayed when the aqueduct burst',
    economy: 'Spirit-bamboo lacquer, soapstone talismans, resin salves harvested from strangler roots',
    philosophy: 'Impervious stone always surrenders to patient living roots and flowing mist',
    metallurgy: 'Verdigris-passivated copper chimes and lacquered iron spikes shielded from relentless humidity',
    ecology: 'Hyper-humid flooded karst ravine: banyan strangler roots, velvet moss, lotus slate, bamboo mist',
    faunaPhysiology: 'Chitinous ambush pollinators, amphibious scavengers, and low-center-of-gravity ridge stalkers',
  }),
  astral_sanctum: Object.freeze({
    biomeId: 'astral_sanctum',
    governance: 'Solstice astrologers and lock-keepers bound to cosmic rhythm rather than ground politics',
    economy: 'Prestige star-bronze casting, observatory glass grinding, mirror-conduit calibration',
    philosophy: 'Every earthly wall is merely a shadow cast by celestial geometry above',
    metallurgy: 'Nine-Heavens celestial bronze bearings paired with polished midnight mirror marble',
    ecology: 'High-altitude vacuum-cold sky terrace — zero soil flora; starlight dust and static frost arcs only',
    faunaPhysiology: 'Weightless orbital sentries and faceted astral constructs attuned to harmonic resonance',
  }),
});

export function getBiomeArtBible(biomeId = 'obsidian_courtyard') {
  return UNIVERSE_BIOME_BIBLE[biomeId] || UNIVERSE_BIOME_BIBLE.obsidian_courtyard;
}

export function getBossRelicProvenance(bossId = '') {
  const key = String(bossId || '').toLowerCase();
  return BOSS_RELIC_PROVENANCE_WEB.find((entry) => key.includes(entry.bossId)) || BOSS_RELIC_PROVENANCE_WEB[0];
}

/**
 * Generates a cohesive Nano Banana prompt grounded in KIZUNA's Universal Art Bible,
 * Valve's Dota 2 value/detail hierarchy, and real-world architectural traditions.
 */
export function composeNanoBananaPrompt({
  kind = 'biome_terrain',
  biomeId = 'obsidian_courtyard',
  subject = '',
  materials = '',
  mood = 'torchlit nocturnal sanctuary',
} = {}) {
  const b = getBiomeArtBible(biomeId);
  const matText = materials || b.relicMaterials.join(', ');
  if (kind === 'item_relic') {
    return [
      `Hand-painted Diablo II Resurrected and Dota 2 Source 2 dark fantasy relic showcase of ${subject || 'ancient weapon'},`,
      `forged from ${matText} in the tradition of ${b.architecturalLineage},`,
      `strong bottom-to-top value gradient, crisp readable silhouette with concentrated focal detail on hilt and edge,`,
      `rest areas of weathered dark metal, 38-degree warm ivory key light and subtle rim glow, ${mood}, no text or UI.`,
    ].join(' ');
  }
  if (kind === 'boss_arena' || kind === 'map_backdrop') {
    return [
      `Painterly 38-degree orthographic dark fantasy ARPG architectural vista of ${subject || b.sectTitle},`,
      `authentic ${b.architecturalLineage}, built with ${matText},`,
      `Dota 2 rest-area low-contrast ground values so combat silhouettes pop clearly,`,
      `warm firelight bounce pools against deep cool nocturnal stone shadows, soft atmospheric mist in the distance and sharp carved bevels in foreground, ${mood}, no characters, no text.`,
    ].join(' ');
  }
  return b.nanoBananaPrompt;
}
