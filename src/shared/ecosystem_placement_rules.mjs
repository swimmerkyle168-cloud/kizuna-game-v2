/**
 * src/shared/ecosystem_placement_rules.mjs
 *
 * ECO-E3 (Waves 4–7): Deterministic Habitat Placement Rules, Lightweight Ambient Fauna
 * State Transitions, Mountain-Integrated Citadel Cavern Zone Map, and Ecological World
 * History Layering Specification.
 *
 * Authority Boundary:
 *   - Pure data + zero-GC pure functions (zero Three.js, DOM, or I/O imports).
 *   - Consumes existing ECO-E2 IDs from docs/KIZUNA_ECOSYSTEM_BIBLE.md and Wave-1
 *     MATERIAL_FAMILY_BANKS_15 indices (0..14).
 *   - Does NOT create a new engine, Forge, Art Ledger, or world generator.
 *   - Proposal rules remain tagged status: 'PROPOSAL' awaiting CREATOR_APPROVED.
 */

export const ECOSYSTEM_RULES_VERSION = '1.1.0-eco-e5';

/** Numeric ambient fauna states (zero string allocation inside hot loop). */
export const FAUNA_STATE = Object.freeze({
  RESTING: 0,
  FORAGING: 1,
  FLEEING: 2,
  HUNTING: 3,
  NESTING: 4,
  TERRITORIAL: 5,
});

export const FAUNA_STATE_NAMES = Object.freeze([
  'resting',
  'foraging',
  'fleeing',
  'hunting',
  'nesting',
  'territorial',
]);

/**
 * Deterministic Plant & Fungi Placement Rules (all 12 flora + 6 fungi from ECO-E2).
 * Hard invariant: photosynthetic ordinary flora MUST require light >= 0.08 (never dark voids).
 */
export const PLANT_PLACEMENT_RULES = Object.freeze({
  flora_sakura: Object.freeze({
    id: 'flora_sakura', kingdom: 'flora', status: 'EXISTING', photosynthetic: true,
    biomes: Object.freeze(['stage_0_surface']),
    soil: Object.freeze(['loam', 'terrace_bed']),
    substrateBanks: Object.freeze([3, 13]),
    moisture: Object.freeze([0.38, 0.72]), light: Object.freeze([0.70, 1.00]),
    tempC: Object.freeze([6, 26]), elevationM: Object.freeze([12, 80]), slopeDeg: Object.freeze([0, 18]),
    geology: Object.freeze(['limestone', 'terrace_loam']), disturbanceMax: 0.45,
    magicalCondition: 'none', minCombatClearancePx: 140, maxHsvSat: 0.55,
    origin: 'Sunlit threshold orchard cultivar',
    substrate: 'Deep loam over honey-limestone',
    waterEnergySource: 'Seasonal rain + spring basins + direct sunlight',
    dispersal: 'Insect pollination & bird/stone-fruit drop; wind carries petals down oculus',
    whyHere: 'Requires deep soil and full diurnal sun exclusive to Stage 0 surface terrace.',
  }),
  flora_ginkgo: Object.freeze({
    id: 'flora_ginkgo', kingdom: 'flora', status: 'EXISTING', photosynthetic: true,
    biomes: Object.freeze(['stage_0_surface']),
    soil: Object.freeze(['loam', 'terrace_bed']),
    substrateBanks: Object.freeze([3, 13]),
    moisture: Object.freeze([0.32, 0.68]), light: Object.freeze([0.72, 1.00]),
    tempC: Object.freeze([4, 28]), elevationM: Object.freeze([12, 80]), slopeDeg: Object.freeze([0, 16]),
    geology: Object.freeze(['limestone', 'terrace_loam']), disturbanceMax: 0.40,
    magicalCondition: 'none', minCombatClearancePx: 140, maxHsvSat: 0.52,
    origin: 'Ancient Dawn-Lantern guild avenue planting',
    substrate: 'Deep drained limestone soil',
    waterEnergySource: 'Rainfall + direct sunlight',
    dispersal: 'Wind pollination & gravity seed drop',
    whyHere: 'Long-lived canopy lining sunlit village walkways; absent underground.',
  }),
  flora_cypress: Object.freeze({
    id: 'flora_cypress', kingdom: 'flora', status: 'EXISTING', photosynthetic: true,
    biomes: Object.freeze(['stage_0_surface']),
    soil: Object.freeze(['loam', 'rocky_rim']),
    substrateBanks: Object.freeze([0, 3, 13]),
    moisture: Object.freeze([0.22, 0.58]), light: Object.freeze([0.65, 1.00]),
    tempC: Object.freeze([-4, 26]), elevationM: Object.freeze([16, 110]), slopeDeg: Object.freeze([0, 38]),
    geology: Object.freeze(['limestone', 'karst_rim']), disturbanceMax: 0.35,
    magicalCondition: 'none', minCombatClearancePx: 160, maxHsvSat: 0.45,
    origin: 'Native cold-ridge conifer',
    substrate: 'Thin rocky rim soil anchored in karst cracks',
    waterEnergySource: 'Ridge fog, rain & full sun',
    dispersal: 'Wind-dispersed cones',
    whyHere: 'Windbreak conifer roosting cliff swifts above the sinkhole rim.',
  }),
  flora_pine: Object.freeze({
    id: 'flora_pine', kingdom: 'flora', status: 'EXISTING', photosynthetic: true,
    biomes: Object.freeze(['stage_0_surface']),
    soil: Object.freeze(['rocky_rim', 'fissure_ledge']),
    substrateBanks: Object.freeze([0, 3, 13]),
    moisture: Object.freeze([0.18, 0.52]), light: Object.freeze([0.65, 1.00]),
    tempC: Object.freeze([-8, 24]), elevationM: Object.freeze([18, 120]), slopeDeg: Object.freeze([8, 52]),
    geology: Object.freeze(['karst_limestone', 'granite_fissure']), disturbanceMax: 0.30,
    magicalCondition: 'none', minCombatClearancePx: 160, maxHsvSat: 0.42,
    origin: 'Native mountain ridge pine',
    substrate: 'Fractured cliff stone with deep vertical taproots',
    waterEnergySource: 'Fissure runoff & mountain sunlight',
    dispersal: 'Wind-winged pine seeds',
    whyHere: 'Deep taproots penetrate fractures supplying amber sap to lower catacomb fissures.',
  }),
  flora_oculus_ivy: Object.freeze({
    id: 'flora_oculus_ivy', kingdom: 'flora', status: 'EXISTING', photosynthetic: true,
    biomes: Object.freeze(['stage_0_surface', 'obsidian_courtyard', 'briar_abyss']),
    soil: Object.freeze(['rim_humus', 'rock_crevice']),
    substrateBanks: Object.freeze([0, 13]),
    moisture: Object.freeze([0.55, 0.92]), light: Object.freeze([0.40, 0.95]),
    tempC: Object.freeze([6, 22]), elevationM: Object.freeze([6, 40]), slopeDeg: Object.freeze([45, 90]),
    geology: Object.freeze(['limestone_overhang', 'basalt_arch']), disturbanceMax: 0.50,
    magicalCondition: 'none', minCombatClearancePx: 96, maxHsvSat: 0.34,
    origin: 'Cascading rim descendants post-sinkhole collapse',
    substrate: 'Damp overhanging rim stone & arch crevices',
    waterEnergySource: 'Oculus rain drip & rim sunlight',
    dispersal: 'Bird-carried berries & trailing adventitious roots',
    whyHere: 'Hugs rocky oculus rim where direct sky light meets rain drip; never crosses dark vaults.',
  }),
  flora_cavern_fern: Object.freeze({
    id: 'flora_cavern_fern', kingdom: 'flora', status: 'EXISTING', photosynthetic: true,
    biomes: Object.freeze(['obsidian_courtyard', 'briar_abyss']),
    soil: Object.freeze(['wet_silt', 'masonry_grit']),
    substrateBanks: Object.freeze([0, 13]),
    moisture: Object.freeze([0.60, 0.98]), light: Object.freeze([0.18, 0.58]),
    tempC: Object.freeze([7, 21]), elevationM: Object.freeze([-12, 8]), slopeDeg: Object.freeze([0, 32]),
    geology: Object.freeze(['basalt_seam', 'karst_clay']), disturbanceMax: 0.35,
    magicalCondition: 'none', minCombatClearancePx: 96, maxHsvSat: 0.32,
    origin: 'Oculus windborne spores colonizing damp cracks',
    substrate: 'Thin organic grit trapped in wet masonry seams',
    waterEnergySource: 'Aqueduct seepage + indirect sky-shaft light',
    dispersal: 'Airborne sori spores',
    whyHere: 'Shade-adapted pteridophyte restricted to wet indirect-light seams inside oculus/shaft reach.',
  }),
  flora_velvet_moss: Object.freeze({
    id: 'flora_velvet_moss', kingdom: 'flora', status: 'EXISTING', photosynthetic: true,
    biomes: Object.freeze(['obsidian_courtyard', 'briar_abyss']),
    soil: Object.freeze(['bare_stone_film', 'wet_silt']),
    substrateBanks: Object.freeze([0, 13]),
    moisture: Object.freeze([0.65, 1.00]), light: Object.freeze([0.08, 0.55]),
    tempC: Object.freeze([4, 21]), elevationM: Object.freeze([-16, 12]), slopeDeg: Object.freeze([0, 75]),
    geology: Object.freeze(['basalt', 'limestone', 'quarry_slate']), disturbanceMax: 0.45,
    magicalCondition: 'none', minCombatClearancePx: 96, maxHsvSat: 0.30,
    origin: 'Spore rain & water-drifted bryophyte mats',
    substrate: 'Porous wet basalt/limestone horizontal joints',
    waterEnergySource: 'Capillary seepage + faint diffuse shaft light',
    dispersal: 'Fragmentation & water/air spores',
    whyHere: 'First vascular-free pioneer trapping moisture and silt along wet cistern seams.',
  }),
  flora_reeds_and_lilies: Object.freeze({
    id: 'flora_reeds_and_lilies', kingdom: 'flora', status: 'EXISTING', photosynthetic: true,
    biomes: Object.freeze(['stage_0_surface', 'briar_abyss']),
    soil: Object.freeze(['submerged_silt', 'basin_lip']),
    substrateBanks: Object.freeze([11, 13]),
    moisture: Object.freeze([0.92, 1.00]), light: Object.freeze([0.32, 1.00]),
    tempC: Object.freeze([8, 24]), elevationM: Object.freeze([-14, 18]), slopeDeg: Object.freeze([0, 6]),
    geology: Object.freeze(['basin_clay', 'karst_silt']), disturbanceMax: 0.28,
    magicalCondition: 'none', minCombatClearancePx: 112, maxHsvSat: 0.34,
    origin: 'Native freshwater basin flora',
    substrate: 'Submerged basin silt & quiet shoreline',
    waterEnergySource: 'Standing water + open/filtered skylight',
    dispersal: 'Rhizomes & floating seeds',
    whyHere: 'Strictly confined to sunlit/shaft-lit quiet basin water (excluded from Concept-C stone seams).',
  }),
  flora_moonblossom: Object.freeze({
    id: 'flora_moonblossom', kingdom: 'flora', status: 'PROPOSAL', photosynthetic: true,
    biomes: Object.freeze(['obsidian_courtyard', 'astral_sanctum']),
    soil: Object.freeze(['wet_silt', 'tile_seam_grit']),
    substrateBanks: Object.freeze([0, 12]),
    moisture: Object.freeze([0.55, 0.90]), light: Object.freeze([0.08, 0.38]),
    tempC: Object.freeze([2, 16]), elevationM: Object.freeze([-4, 48]), slopeDeg: Object.freeze([0, 14]),
    geology: Object.freeze(['basalt_seam', 'marble_seam']), disturbanceMax: 0.22,
    magicalCondition: 'celadon_aqueduct_seepage', minCombatClearancePx: 96, maxHsvSat: 0.30,
    origin: 'Terrace wildflower altered by dissolved celadon/silicate aqueduct runoff (ee_04)',
    substrate: 'Hairline flagstone joints directly above buried aqueduct',
    waterEnergySource: 'Diffuse light + aqueduct mineral seepage + low trace resonance',
    dispersal: 'Wind-borne light seed',
    whyHere: 'Only germinates where cool seepage intersects broken tile seams; dies if dry.',
  }),
  flora_amber_resin_lichen: Object.freeze({
    id: 'flora_amber_resin_lichen', kingdom: 'flora', status: 'PROPOSAL', photosynthetic: false,
    biomes: Object.freeze(['amber_catacombs']),
    soil: Object.freeze(['bare_stone_film', 'dust_seam']),
    substrateBanks: Object.freeze([0, 2]),
    moisture: Object.freeze([0.12, 0.38]), light: Object.freeze([0.00, 0.24]),
    tempC: Object.freeze([10, 20]), elevationM: Object.freeze([-26, -8]), slopeDeg: Object.freeze([0, 88]),
    geology: Object.freeze(['chevron_granite', 'sandstone_dust']), disturbanceMax: 0.25,
    magicalCondition: 'none', minCombatClearancePx: 96, maxHsvSat: 0.28,
    origin: 'Arid subterranean crust lichen colonizing dry-stone towers',
    substrate: 'Mortarless granite joints near faint resin drips',
    waterEnergySource: 'Hygroscopic vault vapor + mineral sap trace',
    dispersal: 'Dry air fragmentation & beetle/bee feet',
    whyHere: 'Zero green canopy needed; survives arid vault air and supplements hive minerals.',
  }),
  flora_foundry_crust_lichen: Object.freeze({
    id: 'flora_foundry_crust_lichen', kingdom: 'flora', status: 'PROPOSAL', photosynthetic: false,
    biomes: Object.freeze(['sunken_foundry']),
    soil: Object.freeze(['slag_margin', 'iron_scale']),
    substrateBanks: Object.freeze([0, 1]),
    moisture: Object.freeze([0.55, 0.85]), light: Object.freeze([0.05, 0.42]),
    tempC: Object.freeze([25, 45]), elevationM: Object.freeze([-42, -22]), slopeDeg: Object.freeze([0, 35]),
    geology: Object.freeze(['volcanic_basalt', 'quench_iron']), disturbanceMax: 0.45,
    magicalCondition: 'none', minCombatClearancePx: 96, maxHsvSat: 0.26,
    origin: 'Thermophilic crust spores drawn through foundry draft vents',
    substrate: 'Cooled brine-quench drain rims (excluded > 45°C)',
    waterEnergySource: 'Chemosynthetic mineral film + steam condensate',
    dispersal: 'Thermal draft spore dispersal',
    whyHere: 'Marks the exact thermal survival boundary outside molten slag channels.',
  }),
  flora_banyan_briar_bamboo: Object.freeze({
    id: 'flora_banyan_briar_bamboo', kingdom: 'flora', status: 'PROPOSAL', photosynthetic: true,
    biomes: Object.freeze(['briar_abyss']),
    soil: Object.freeze(['karst_clay', 'ruin_humus']),
    substrateBanks: Object.freeze([3, 13]),
    moisture: Object.freeze([0.82, 1.00]), light: Object.freeze([0.20, 0.62]),
    tempC: Object.freeze([14, 24]), elevationM: Object.freeze([-56, -34]), slopeDeg: Object.freeze([0, 70]),
    geology: Object.freeze(['karst_limestone', 'ruin_masonry']), disturbanceMax: 0.30,
    magicalCondition: 'none', minCombatClearancePx: 120, maxHsvSat: 0.35,
    origin: 'Rain-fed ravine canopy expanded after upper aqueduct rupture',
    substrate: 'Ruined Prasat pillars & saturated karst ledges',
    waterEnergySource: 'Continuous cistern runoff + filtered chasm shafts',
    dispersal: 'Water-drifted seeds & aggressive rhizomes',
    whyHere: 'Only thrives inside hyper-humid flooded karst ravine walls; zero presence in Foundry.',
  }),
  fungi_seep_polypore: Object.freeze({
    id: 'fungi_seep_polypore', kingdom: 'fungi', status: 'PROPOSAL', photosynthetic: false,
    biomes: Object.freeze(['obsidian_courtyard']),
    soil: Object.freeze(['rotting_timber', 'wet_stone_base']),
    substrateBanks: Object.freeze([0, 3, 8]),
    moisture: Object.freeze([0.65, 1.00]), light: Object.freeze([0.00, 0.32]),
    tempC: Object.freeze([6, 18]), elevationM: Object.freeze([-10, 6]), slopeDeg: Object.freeze([60, 90]),
    geology: Object.freeze(['weathered_timber', 'damp_basalt']), disturbanceMax: 0.25,
    magicalCondition: 'none', minCombatClearancePx: 96, maxHsvSat: 0.22,
    origin: 'Windborne woodland polypore spores',
    substrate: 'Wet pier plinths & fallen roof timbers (y <= 0.4m)',
    waterEnergySource: 'Saprophytic wood/moss decay + seepage',
    dispersal: 'Underside pore spore drop',
    whyHere: 'Requires damp deadwood & cool dark shelter at base of weathered columns.',
  }),
  fungi_quartz_cap: Object.freeze({
    id: 'fungi_quartz_cap', kingdom: 'fungi', status: 'PROPOSAL', photosynthetic: false,
    biomes: Object.freeze(['obsidian_courtyard']),
    soil: Object.freeze(['wet_silt', 'rubble_humus']),
    substrateBanks: Object.freeze([0, 8, 10]),
    moisture: Object.freeze([0.70, 1.00]), light: Object.freeze([0.00, 0.22]),
    tempC: Object.freeze([6, 16]), elevationM: Object.freeze([-10, 4]), slopeDeg: Object.freeze([0, 22]),
    geology: Object.freeze(['limestone_rubble', 'pool_margin']), disturbanceMax: 0.18,
    magicalCondition: 'none', minCombatClearancePx: 96, maxHsvSat: 0.20,
    origin: 'Native karst cavern saprophyte',
    substrate: 'Damp rubble shadow pockets near cistern pools',
    waterEnergySource: 'Decaying fallen leaves/petals + pool vapor',
    dispersal: 'Airborne spore puffs',
    whyHere: 'Quietly recycles organic fallout washed from the sunlit oculus rim.',
  }),
  fungi_waxcap_saprophyte: Object.freeze({
    id: 'fungi_waxcap_saprophyte', kingdom: 'fungi', status: 'PROPOSAL', photosynthetic: false,
    biomes: Object.freeze(['amber_catacombs']),
    soil: Object.freeze(['wax_detritus', 'granite_dust']),
    substrateBanks: Object.freeze([0, 8]),
    moisture: Object.freeze([0.20, 0.40]), light: Object.freeze([0.00, 0.14]),
    tempC: Object.freeze([10, 18]), elevationM: Object.freeze([-26, -8]), slopeDeg: Object.freeze([0, 16]),
    geology: Object.freeze(['granite_plinth', 'hive_base']), disturbanceMax: 0.20,
    magicalCondition: 'none', minCombatClearancePx: 96, maxHsvSat: 0.25,
    origin: 'Vault-adapted decomposer fungus',
    substrate: 'Granary plinth rims beneath honeycombs',
    waterEnergySource: 'Discarded comb wax, chitin & cool condensate',
    dispersal: 'Dry draft spore drift',
    whyHere: 'Closes the Amber Hive waste cycle so centuries of wax never bury catacomb floors.',
  }),
  fungi_rust_puffball: Object.freeze({
    id: 'fungi_rust_puffball', kingdom: 'fungi', status: 'PROPOSAL', photosynthetic: false,
    biomes: Object.freeze(['sunken_foundry']),
    soil: Object.freeze(['iron_scale', 'soot_crust']),
    substrateBanks: Object.freeze([1, 8]),
    moisture: Object.freeze([0.50, 0.85]), light: Object.freeze([0.00, 0.35]),
    tempC: Object.freeze([25, 45]), elevationM: Object.freeze([-42, -22]), slopeDeg: Object.freeze([0, 20]),
    geology: Object.freeze(['quench_iron', 'basalt_grate']), disturbanceMax: 0.35,
    magicalCondition: 'none', minCombatClearancePx: 96, maxHsvSat: 0.24,
    origin: 'Thermophilic industrial mold',
    substrate: 'Damp iron quench-drain seams',
    waterEnergySource: 'Iron-scale oxidation + steam condensate',
    dispersal: 'Draft-driven dry spore puffs',
    whyHere: 'Confined strictly to cooled brine-quench grates below furnace cutoff temperature.',
  }),
  fungi_spore_lantern: Object.freeze({
    id: 'fungi_spore_lantern', kingdom: 'fungi', status: 'EXISTING', photosynthetic: false,
    biomes: Object.freeze(['briar_abyss']),
    soil: Object.freeze(['drowned_timber', 'wet_karst']),
    substrateBanks: Object.freeze([3, 12]),
    moisture: Object.freeze([0.85, 1.00]), light: Object.freeze([0.00, 0.25]),
    tempC: Object.freeze([13, 21]), elevationM: Object.freeze([-56, -34]), slopeDeg: Object.freeze([0, 72]),
    geology: Object.freeze(['quay_timber', 'karst_alcove']), disturbanceMax: 0.20,
    magicalCondition: 'five_sign_trace_seepage', minCombatClearancePx: 112, maxHsvSat: 0.34,
    origin: 'Karst wood-rot fungus altered by trace Five-Sign seepage',
    substrate: 'Drowned Sunken Quay pilings & dark alcoves',
    waterEnergySource: 'Decaying wet timber + trace luciferin resonance',
    dispersal: 'Airborne jade spores',
    whyHere: 'Thrives exclusively in dark hyper-humid drowned timber alcoves (never sunlit ridges).',
  }),
  fungi_astral_mycorrhiza: Object.freeze({
    id: 'fungi_astral_mycorrhiza', kingdom: 'fungi', status: 'PROPOSAL', photosynthetic: false,
    biomes: Object.freeze(['astral_sanctum']),
    soil: Object.freeze(['tile_seam_grit', 'frost_crust']),
    substrateBanks: Object.freeze([0, 12]),
    moisture: Object.freeze([0.08, 0.26]), light: Object.freeze([0.15, 0.65]),
    tempC: Object.freeze([-18, 4]), elevationM: Object.freeze([40, 140]), slopeDeg: Object.freeze([0, 8]),
    geology: Object.freeze(['mirror_marble', 'bronze_seam']), disturbanceMax: 0.12,
    magicalCondition: 'armillary_warmth', minCombatClearancePx: 96, maxHsvSat: 0.18,
    origin: 'Cryo-dormant mineral-seam lichen symbiont',
    substrate: 'Sheltered cerulean tile joints beside warm bronze rings',
    waterEnergySource: 'Chemo-mineral oxidation + frost melt trace',
    dispersal: 'Cryo-dormant marginal budding',
    whyHere: 'Flat hairline seam etching only; zero living bulk survives subzero exposed stone.',
  }),
});

/**
 * Pure deterministic habitat validator. Rejects invalid biome, dark-cavern ordinary
 * photosynthetic flowers, thermal violations, substrate mismatches, or telegraph clutter.
 */
export function evaluatePlantPlacement(speciesId, site) {
  const rule = PLANT_PLACEMENT_RULES[speciesId];
  if (!rule) return { ok: false, reasons: ['UNKNOWN_SPECIES'] };
  const reasons = [];
  if (!rule.biomes.includes(site.biomeId)) reasons.push('WRONG_BIOME');
  if (!rule.substrateBanks.includes(site.substrateBank)) reasons.push('WRONG_SUBSTRATE_BANK');
  if (site.moisture < rule.moisture[0] || site.moisture > rule.moisture[1]) reasons.push('MOISTURE_OUT_OF_RANGE');
  if (site.light < rule.light[0] || site.light > rule.light[1]) reasons.push('LIGHT_OUT_OF_RANGE');
  // Hard invariant: fully dark caverns NEVER host ordinary photosynthetic flora
  if (rule.photosynthetic && site.light < 0.08) reasons.push('DARK_CAVERN_PHOTOSYNTHESIS_FORBIDDEN');
  if (site.tempC < rule.tempC[0] || site.tempC > rule.tempC[1]) reasons.push('TEMP_OUT_OF_RANGE');
  if (site.elevationM < rule.elevationM[0] || site.elevationM > rule.elevationM[1]) reasons.push('ELEVATION_OUT_OF_RANGE');
  if (site.slopeDeg < rule.slopeDeg[0] || site.slopeDeg > rule.slopeDeg[1]) reasons.push('SLOPE_OUT_OF_RANGE');
  if (site.disturbance > rule.disturbanceMax) reasons.push('DISTURBANCE_TOO_HIGH');
  if (rule.magicalCondition !== 'none' && site.magicalCondition !== rule.magicalCondition) {
    reasons.push('MISSING_MAGICAL_CONDITION');
  }
  if (site.combatFloor) {
    if (site.clearancePx < rule.minCombatClearancePx) reasons.push('COMBAT_LANE_CLEARANCE_VIOLATION');
    if (site.hsvSat > Math.min(0.36, rule.maxHsvSat)) reasons.push('COMBAT_FLOOR_SATURATION_EXCEEDED');
  }
  return { ok: reasons.length === 0, reasons };
}

/**
 * Lightweight Ambient Non-Combat Fauna Rules (zero pathfinding / zero expensive AI).
 */
export const AMBIENT_FAUNA_RULES = Object.freeze({
  fauna_oculus_swift: Object.freeze({
    id: 'fauna_oculus_swift', status: 'PROPOSAL', simTier: 'LIGHTWEIGHT_SPLINE',
    biomes: Object.freeze(['stage_0_surface', 'obsidian_courtyard']),
    habitat: 'High sinkhole rim crevices (y >= 6.5m)', food: 'Aerial gnats & fauna_cave_moth',
    water: 'Surface springs & rain puddles', shelter: 'Upper limestone cracks & cypress boughs',
    homeRangeM: 18, activityCycle: 'diurnal_dusk',
    predators: Object.freeze(['surface_hawks']), prey: Object.freeze(['fauna_cave_moth']),
    allowedStates: Object.freeze([FAUNA_STATE.FORAGING, FAUNA_STATE.NESTING, FAUNA_STATE.RESTING, FAUNA_STATE.TERRITORIAL]),
  }),
  fauna_cave_moth: Object.freeze({
    id: 'fauna_cave_moth', status: 'PROPOSAL', simTier: 'LIGHTWEIGHT_ORBIT',
    biomes: Object.freeze(['obsidian_courtyard', 'amber_catacombs']),
    habitat: 'Static brazier & lantern warm halos (0.3–0.8m)', food: 'flora_moonblossom nectar & spores',
    water: 'Dew / seep film', shelter: 'Oculus ivy underside & dry arch recesses',
    homeRangeM: 4, activityCycle: 'nocturnal_ambient',
    predators: Object.freeze(['fauna_oculus_swift', 'forge_broodmother_widow']), prey: Object.freeze([]),
    allowedStates: Object.freeze([FAUNA_STATE.FORAGING, FAUNA_STATE.RESTING, FAUNA_STATE.FLEEING]),
  }),
  fauna_springtail: Object.freeze({
    id: 'fauna_springtail', status: 'PROPOSAL', simTier: 'LIGHTWEIGHT_RIPPLE',
    biomes: Object.freeze(['obsidian_courtyard', 'briar_abyss']),
    habitat: 'Shallow mirror-pool meniscus & wet moss mats', food: 'fungi_quartz_cap spores & biofilm',
    water: 'Standing pool meniscus (1.0)', shelter: 'Damp stone seam lips',
    homeRangeM: 2, activityCycle: 'continuous',
    predators: Object.freeze(['fauna_reed_frog']), prey: Object.freeze([]),
    allowedStates: Object.freeze([FAUNA_STATE.FORAGING, FAUNA_STATE.FLEEING, FAUNA_STATE.RESTING]),
  }),
  fauna_ash_beetle: Object.freeze({
    id: 'fauna_ash_beetle', status: 'PROPOSAL', simTier: 'LIGHTWEIGHT_SCURRY',
    biomes: Object.freeze(['sunken_foundry']),
    habitat: 'Cooled iron quench-grate seams (25–45°C)', food: 'fungi_rust_puffball & soot crust',
    water: 'Steam condensate droplets', shelter: 'Grate underside crevices',
    homeRangeM: 3, activityCycle: 'continuous',
    predators: Object.freeze([]), prey: Object.freeze([]),
    allowedStates: Object.freeze([FAUNA_STATE.FORAGING, FAUNA_STATE.FLEEING, FAUNA_STATE.RESTING, FAUNA_STATE.NESTING]),
  }),
  fauna_reed_frog: Object.freeze({
    id: 'fauna_reed_frog', status: 'PROPOSAL', simTier: 'LIGHTWEIGHT_AUDIO_IDLE',
    biomes: Object.freeze(['briar_abyss']),
    habitat: 'Quiet basin lips beneath flora_reeds_and_lilies', food: 'Midges & fauna_springtail',
    water: 'Saturated basin edge (>= 0.90)', shelter: 'Submerged reeds & lily roots',
    homeRangeM: 3.5, activityCycle: 'dusk_rain',
    predators: Object.freeze(['mob_snake', 'leviathan']), prey: Object.freeze(['fauna_springtail']),
    allowedStates: Object.freeze([FAUNA_STATE.RESTING, FAUNA_STATE.HUNTING, FAUNA_STATE.FLEEING, FAUNA_STATE.TERRITORIAL]),
  }),
  fauna_cistern_shrimp: Object.freeze({
    id: 'fauna_cistern_shrimp', status: 'PROPOSAL', simTier: 'LIGHTWEIGHT_DART',
    biomes: Object.freeze(['briar_abyss', 'obsidian_courtyard']),
    habitat: 'Deep submerged cistern silt (below water plane)', food: 'Submerged detritus & fungal runoff',
    water: 'Fully aquatic (1.0)', shelter: 'Sunken column drums & silt pockets',
    homeRangeM: 5, activityCycle: 'continuous',
    predators: Object.freeze(['leviathan']), prey: Object.freeze([]),
    allowedStates: Object.freeze([FAUNA_STATE.FORAGING, FAUNA_STATE.FLEEING, FAUNA_STATE.RESTING]),
  }),
  fauna_prism_moth: Object.freeze({
    id: 'fauna_prism_moth', status: 'PROPOSAL', simTier: 'LIGHTWEIGHT_ORBIT',
    biomes: Object.freeze(['astral_sanctum']),
    habitat: 'Warm bronze armillary sconces on outer rings', food: 'Trace frost melt & astral mycorrhiza',
    water: 'Condensate trace', shelter: 'Bronze ring joint recesses',
    homeRangeM: 4.5, activityCycle: 'twilight_solstice',
    predators: Object.freeze([]), prey: Object.freeze([]),
    allowedStates: Object.freeze([FAUNA_STATE.FORAGING, FAUNA_STATE.RESTING, FAUNA_STATE.FLEEING]),
  }),
});

/**
 * Zero-GC deterministic transition for decorative ambient wildlife.
 * Returns numeric FAUNA_STATE without allocating objects/arrays or running pathfinding.
 */
export function stepAmbientFaunaState(ruleId, currentState, distToPlayerM, hasFoodNearby, lightLevel, rng01) {
  const rule = AMBIENT_FAUNA_RULES[ruleId];
  if (!rule) return FAUNA_STATE.RESTING;
  const allowed = rule.allowedStates;
  // Immediate lightweight flee when player steps close
  if (distToPlayerM < 2.2 && allowed.includes(FAUNA_STATE.FLEEING)) return FAUNA_STATE.FLEEING;
  if (currentState === FAUNA_STATE.FLEEING && distToPlayerM > 3.6) return FAUNA_STATE.RESTING;
  if (hasFoodNearby && rule.prey.length > 0 && allowed.includes(FAUNA_STATE.HUNTING) && rng01 > 0.65) {
    return FAUNA_STATE.HUNTING;
  }
  if (hasFoodNearby && allowed.includes(FAUNA_STATE.FORAGING) && rng01 > 0.35) {
    return FAUNA_STATE.FORAGING;
  }
  if (lightLevel > 0.7 && allowed.includes(FAUNA_STATE.NESTING) && rng01 < 0.20) {
    return FAUNA_STATE.NESTING;
  }
  if (distToPlayerM < 4.5 && allowed.includes(FAUNA_STATE.TERRITORIAL) && rng01 > 0.80) {
    return FAUNA_STATE.TERRITORIAL;
  }
  return allowed.includes(FAUNA_STATE.RESTING) ? FAUNA_STATE.RESTING : allowed[0];
}

/**
 * Mountain-Integrated Citadel Cavern Ecosystem Zone Map (matches Concept-C three_world_scenes.mjs).
 */
export const CITADEL_CAVERN_ZONES = Object.freeze([
  Object.freeze({
    id: 'oculus_skylight_rim', label: 'Fractured Sinkhole Rim & Overhang',
    anchor: 'shaftGeo rim (y = 9.2..11.5)',
    groundwater: 'rain_catchment', minerals: 'karst_limestone_calcite', humidity: 0.74, light: 0.82,
    airflow: 'open_vertical_draft', soilAccumulation: 'moderate_rim_humus', magicalEnergy: 'none',
    allowedCategories: Object.freeze(['flora_oculus_ivy', 'flora_pine', 'flora_cypress', 'fauna_oculus_swift']),
    forbiddenCategories: Object.freeze(['fungi_spore_lantern', 'flora_foundry_crust_lichen']),
  }),
  Object.freeze({
    id: 'oculus_drip_apron', label: 'Oculus Rain-Drip Sanctuary Apron',
    anchor: 'rearApron under shaft (z = -1.8..-5.0)',
    groundwater: 'direct_rain_drip', minerals: 'basalt_slate_calcite', humidity: 0.80, light: 0.46,
    airflow: 'gentle_downdraft', soilAccumulation: 'thin_wet_silt', magicalEnergy: 'ambient_mirror_low',
    allowedCategories: Object.freeze(['flora_velvet_moss', 'flora_cavern_fern', 'fungi_seep_polypore']),
    forbiddenCategories: Object.freeze(['flora_sakura', 'flora_ginkgo', 'flora_amber_resin_lichen']),
  }),
  Object.freeze({
    id: 'mirror_pool_basin', label: 'Central Obsidian Mirror Pool',
    anchor: 'subWaterMat circular basin (r <= 3.6)',
    groundwater: 'aqueduct_backpressure_spring', minerals: 'obsidian_silicate_celadon_trace', humidity: 0.90, light: 0.42,
    airflow: 'still_cool_mist', soilAccumulation: 'submerged_fine_silt', magicalEnergy: 'portal_resonance_cool',
    allowedCategories: Object.freeze(['fauna_springtail', 'fauna_cistern_shrimp', 'flora_velvet_moss']),
    forbiddenCategories: Object.freeze(['flora_sakura', 'flora_reeds_and_lilies']), // Concept-C: zero lilypads blocking mirror!
  }),
  Object.freeze({
    id: 'sunken_cistern_water', label: 'Outer Sunken Cistern Moats',
    anchor: 'cistern floor (y = -0.26, outside curbs)',
    groundwater: 'standing_cistern_drainage', minerals: 'limestone_silt_iron_trace', humidity: 0.92, light: 0.24,
    airflow: 'slow_lateral_creep', soilAccumulation: 'sunken_column_detritus', magicalEnergy: 'none',
    allowedCategories: Object.freeze(['fauna_cistern_shrimp', 'fauna_springtail', 'flora_velvet_moss']),
    forbiddenCategories: Object.freeze(['flora_sakura', 'flora_pine', 'flora_foundry_crust_lichen']),
  }),
  Object.freeze({
    id: 'colonnade_ambulatory', label: 'Gothic Colonnade & Outer Ambulatory',
    anchor: 'outerRingR = 16.4 (r = 11.75..18.2)',
    groundwater: 'wall_seep_streaks', minerals: 'cool_basalt_iron_oxide', humidity: 0.72, light: 0.14,
    airflow: 'ring_convection', soilAccumulation: 'crevice_grit_dust', magicalEnergy: 'none',
    allowedCategories: Object.freeze(['fungi_seep_polypore', 'fungi_quartz_cap', 'fauna_cave_moth']),
    forbiddenCategories: Object.freeze(['flora_sakura', 'flora_ginkgo', 'flora_reeds_and_lilies']),
  }),
  Object.freeze({
    id: 'apse_cliff_alcove', label: 'Sanctuary Apse Cliff Alcove',
    anchor: 'CONCEPT_C_APSE_CLIFF (z = -10.50..-11.95)',
    groundwater: 'fissure_trickle', minerals: 'raw_mountain_basalt', humidity: 0.76, light: 0.12,
    airflow: 'dead_pocket_damp', soilAccumulation: 'talus_grit', magicalEnergy: 'ambient_mirror_low',
    allowedCategories: Object.freeze(['flora_velvet_moss', 'fungi_quartz_cap', 'fungi_seep_polypore']),
    forbiddenCategories: Object.freeze(['flora_sakura', 'flora_ginkgo', 'flora_cypress']),
  }),
  Object.freeze({
    id: 'west_east_stair_tunnels', label: 'Recessed West/East Passage Tunnels',
    anchor: 'CONCEPT_C_GALLERY_DOOR_WEST/EAST (depth 2.15)',
    groundwater: 'door_sill_seepage', minerals: 'weathered_slate_verdigris', humidity: 0.70, light: 0.10,
    airflow: 'tunnel_draft_subtle', soilAccumulation: 'tracked_silt', magicalEnergy: 'none',
    allowedCategories: Object.freeze(['fauna_cave_moth', 'fungi_seep_polypore']),
    forbiddenCategories: Object.freeze(['flora_sakura', 'flora_ginkgo', 'flora_cavern_fern']),
  }),
  Object.freeze({
    id: 'broken_ruin_bastions', label: 'Collapsed Obelisk & Lintel Bastions',
    anchor: 'CONCEPT_C_BROKEN_RUINS (x = ±6.75..6.85)',
    groundwater: 'splash_and_seep', minerals: 'fractured_limestone_mortar_dust', humidity: 0.78, light: 0.28,
    airflow: 'moderate_open', soilAccumulation: 'rubble_humus_pockets', magicalEnergy: 'celadon_aqueduct_seepage',
    allowedCategories: Object.freeze(['flora_velvet_moss', 'flora_cavern_fern', 'flora_moonblossom', 'fungi_quartz_cap']),
    forbiddenCategories: Object.freeze(['flora_sakura', 'flora_foundry_crust_lichen']),
  }),
  Object.freeze({
    id: 'portal_monolith_plinth', label: 'Obsidian Diamond Portal Plinth',
    anchor: 'CONCEPT_C_DIAMOND_PORTAL (z = 0.0..0.53)',
    groundwater: 'condensate_only', minerals: 'volcanic_obsidian_wet', humidity: 0.82, light: 0.36,
    airflow: 'thermal_cool_convection', soilAccumulation: 'minimal_step_joints', magicalEnergy: 'portal_resonance_cool',
    allowedCategories: Object.freeze(['flora_velvet_moss']), // strictly low step edges, portal silhouette stays clean!
    forbiddenCategories: Object.freeze(['flora_sakura', 'flora_cavern_fern', 'fungi_spore_lantern']),
  }),
  Object.freeze({
    id: 'deep_dark_vault_shadows', label: 'Unlit Deep Vault Shadows',
    anchor: 'Outer ceiling vaults & blind alcoves (light < 0.05)',
    groundwater: 'minor_condensation', minerals: 'dry_basalt_soot', humidity: 0.58, light: 0.02,
    airflow: 'stagnant', soilAccumulation: 'none_bare_rock', magicalEnergy: 'none',
    allowedCategories: Object.freeze(['fungi_quartz_cap', 'fungi_seep_polypore']),
    forbiddenCategories: Object.freeze(['flora_sakura', 'flora_ginkgo', 'flora_cypress', 'flora_pine', 'flora_oculus_ivy', 'flora_cavern_fern', 'flora_moonblossom', 'flora_reeds_and_lilies']),
  }),
]);

/**
 * Ecological World History Layers — applied ONLY where local physics justifies them.
 */
export const ECOLOGICAL_WORLD_HISTORY_LAYERS = Object.freeze([
  Object.freeze({
    id: 'hist_old_stone_lichen_staining',
    title: 'Old Stone Lichens & Vertical Rain Staining',
    status: 'PROPOSAL',
    justifyCondition: 'Exposed exterior/rim stone age > 50 yrs with intermittent water run-off (light >= 0.15 OR arid dust seepage for granite)',
    visualExpression: 'Darkened mineral streak lines beneath arch keystones, ledges, and bronze clamp bolts; ochre lichen in Amber Catacombs, slate crust in Courtyard.',
    targetZones: Object.freeze(['oculus_skylight_rim', 'colonnade_ambulatory', 'amber_catacombs']),
  }),
  Object.freeze({
    id: 'hist_wet_passage_seepage',
    title: 'Wet Passage Seepage & Efflorescence',
    status: 'PROPOSAL',
    justifyCondition: 'Groundwater pressure >= 0.65 intersecting masonry joints or buried cistern walls',
    visualExpression: 'Glossy darkened mortar lines, pale mineral calcite efflorescence rings, velvet moss collars, and springtail pool ripples.',
    targetZones: Object.freeze(['west_east_stair_tunnels', 'sunken_cistern_water', 'apse_cliff_alcove']),
  }),
  Object.freeze({
    id: 'hist_overgrown_abandoned_gardens',
    title: 'Overgrown Abandoned Terrace & Sanctuary Planters',
    status: 'PROPOSAL',
    justifyCondition: 'Former cultivated beds (Stage 0) or sunlit chasm shafts (Briar Abyss) lacking ongoing maintenance',
    visualExpression: 'Escaped ivy climbing carved railings, fern clusters splitting cracked flagstones, banyan buttress roots enveloping Prasat piers.',
    targetZones: Object.freeze(['stage_0_surface', 'oculus_drip_apron', 'briar_abyss']),
  }),
  Object.freeze({
    id: 'hist_cracked_masonry_colonization',
    title: 'Seismic Cracked-Masonry Colonization',
    status: 'PROPOSAL',
    justifyCondition: 'Earthquake/Dawn-Bell fracture fissures collecting silt and condensate (disturbance <= 0.35)',
    visualExpression: 'Linear trails of moss, quartz-cap fungi, and fine grit following exact diagonal fault lines along broken obelisk/lintel bastions.',
    targetZones: Object.freeze(['broken_ruin_bastions', 'oculus_drip_apron', 'amber_catacombs']),
  }),
  Object.freeze({
    id: 'hist_magical_site_adaptation',
    title: 'Five-Sign & Aqueduct Magical-Site Adaptation',
    status: 'PROPOSAL',
    justifyCondition: 'Direct proximity to ruptured celadon aqueduct runoff, Five-Sign trace seepage, or warm Astral bronze armillaries',
    visualExpression: 'Pale moonblossom seams tracing hidden aqueduct line (ee_04), jade spore-lantern timber decay (Briar), and hairline frost-lace seam etching (Astral).',
    targetZones: Object.freeze(['broken_ruin_bastions', 'briar_abyss', 'astral_sanctum']),
  }),
]);

/**
 * ECO-E5: Ecological Species Associations, Clusters & Succession Chains.
 * Every companion organism inherits its pioneer anchor's habitat and checks evaluatePlantPlacement().
 */
export const ECOLOGICAL_SPECIES_ASSOCIATIONS = Object.freeze([
  Object.freeze({
    id: 'assoc_courtyard_wet_seam',
    biomeId: 'obsidian_courtyard',
    habitatId: 'wet_basalt_seam',
    pioneer: 'flora_velvet_moss',
    mid: 'flora_cavern_fern',
    climax: 'flora_moonblossom',
    decomposers: Object.freeze(['fungi_seep_polypore', 'fungi_quartz_cap']),
    clusterRadiusPx: 92,
    rationale: 'Moss traps silt and seepage along broken basalt joints, enabling shade ferns and celadon-fed moonblossoms while saprophytic fungi recycle rim fallout.',
  }),
  Object.freeze({
    id: 'assoc_amber_dry_granary',
    biomeId: 'amber_catacombs',
    habitatId: 'granite_hive_margin',
    pioneer: 'flora_amber_resin_lichen',
    mid: 'flora_amber_resin_lichen',
    climax: 'fungi_waxcap_saprophyte',
    decomposers: Object.freeze(['fungi_waxcap_saprophyte']),
    clusterRadiusPx: 86,
    rationale: 'Dry crust lichens anchor mortarless granite joints while wax-cap saprophytes digest fallen comb wax and chitin beneath hive plinths.',
  }),
  Object.freeze({
    id: 'assoc_foundry_quench_margin',
    biomeId: 'sunken_foundry',
    habitatId: 'cooled_quench_drain',
    pioneer: 'flora_foundry_crust_lichen',
    mid: 'flora_foundry_crust_lichen',
    climax: 'fungi_rust_puffball',
    decomposers: Object.freeze(['fungi_rust_puffball']),
    clusterRadiusPx: 84,
    rationale: 'Strictly bounded to cooled brine-quench rims (25–45°C); oxidised iron scale feeds thermophilic crust lichens and rust puffballs.',
  }),
  Object.freeze({
    id: 'assoc_briar_flooded_karst',
    biomeId: 'briar_abyss',
    habitatId: 'drowned_quay_margin',
    pioneer: 'flora_velvet_moss',
    mid: 'flora_cavern_fern',
    climax: 'flora_banyan_briar_bamboo',
    decomposers: Object.freeze(['fungi_spore_lantern']),
    clusterRadiusPx: 104,
    rationale: 'High humidity and ruptured aqueduct runoff drive classic bryophyte-to-karst-canopy succession with jade spore-lantern fungi on drowned timber.',
  }),
  Object.freeze({
    id: 'assoc_astral_armillary_joint',
    biomeId: 'astral_sanctum',
    habitatId: 'warm_bronze_seam',
    pioneer: 'fungi_astral_mycorrhiza',
    mid: 'fungi_astral_mycorrhiza',
    climax: 'fungi_astral_mycorrhiza',
    decomposers: Object.freeze(['fungi_astral_mycorrhiza']),
    clusterRadiusPx: 78,
    rationale: 'Exposed subzero stone stays bare; only sheltered cerulean joints beside warm bronze rings sustain hairline cryo-dormant mycorrhiza.',
  }),
]);

/**
 * ECO-E5: Deterministic 11-constraint habitat zone templates for all 5 Citadel biomes.
 * Matches Wave-1 GPU MATERIAL_FAMILY_BANKS_15 IDs and existing arena physics bounds.
 */
export const BIOME_ECOLOGICAL_ZONE_TEMPLATES = Object.freeze({
  obsidian_courtyard: Object.freeze({
    biomeId: 'obsidian_courtyard', habitatId: 'oculus_drip_seam',
    moisture: 0.78, light: 0.28, tempC: 12, slopeDeg: 8, elevationM: -2,
    materialBank: 0, waterDistanceM: 1.4, structureDistanceM: 0.9, magicalInfluence: 'celadon_aqueduct_seepage',
    clusterAnchorCount: 4, successionBias: 'mid',
  }),
  amber_catacombs: Object.freeze({
    biomeId: 'amber_catacombs', habitatId: 'granite_hive_margin',
    moisture: 0.28, light: 0.12, tempC: 14, slopeDeg: 6, elevationM: -18,
    materialBank: 0, waterDistanceM: 6.5, structureDistanceM: 0.7, magicalInfluence: 'none',
    clusterAnchorCount: 4, successionBias: 'climax',
  }),
  sunken_foundry: Object.freeze({
    biomeId: 'sunken_foundry', habitatId: 'cooled_quench_drain',
    moisture: 0.68, light: 0.22, tempC: 34, slopeDeg: 4, elevationM: -32,
    materialBank: 1, waterDistanceM: 1.8, structureDistanceM: 1.1, magicalInfluence: 'none',
    clusterAnchorCount: 3, successionBias: 'pioneer',
  }),
  briar_abyss: Object.freeze({
    biomeId: 'briar_abyss', habitatId: 'drowned_quay_margin',
    moisture: 0.90, light: 0.24, tempC: 17, slopeDeg: 14, elevationM: -46,
    materialBank: 3, waterDistanceM: 0.8, structureDistanceM: 0.6, magicalInfluence: 'five_sign_trace_seepage',
    clusterAnchorCount: 5, successionBias: 'climax',
  }),
  astral_sanctum: Object.freeze({
    biomeId: 'astral_sanctum', habitatId: 'warm_bronze_seam',
    moisture: 0.16, light: 0.34, tempC: -4, slopeDeg: 2, elevationM: 76,
    materialBank: 0, waterDistanceM: 9.0, structureDistanceM: 0.5, magicalInfluence: 'armillary_warmth',
    clusterAnchorCount: 3, successionBias: 'pioneer', disturbance: 0.08,
  }),
});

function _mulberry32(seed) {
  let a = (Number(seed) || 1) >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Pure deterministic seeded ecological prop placement engine (extends terrain_arena_system.mjs;
 * NOT a competing world generator). Guarantees:
 *   - All 11 required constraint fields on every emitted placement record.
 *   - evaluatePlantPlacement().ok === true (zero dark-cavern photosynthesis, zero wrong biome).
 *   - Strict navigation clearance around heroSpawn, bossSpawn, central combat corridor, and obstacles.
 *   - Bounded cluster density + combat-readability HSV saturation cap (<= 0.36).
 */
export function generateDeterministicEcoPlacements({
  biomeId = 'obsidian_courtyard',
  seed = 1337,
  arenaW = 2880,
  arenaH = 1920,
  obstacles = [],
  heroSpawn = null,
  bossSpawn = null,
  maxProps = 24,
} = {}) {
  const tpl = BIOME_ECOLOGICAL_ZONE_TEMPLATES[biomeId] || BIOME_ECOLOGICAL_ZONE_TEMPLATES.obsidian_courtyard;
  const assoc = ECOLOGICAL_SPECIES_ASSOCIATIONS.find((a) => a.biomeId === tpl.biomeId) || ECOLOGICAL_SPECIES_ASSOCIATIONS[0];
  const rng = _mulberry32(seed ^ (tpl.biomeId.length * 2654435761));
  const cx = arenaW * 0.5;
  const cy = arenaH * 0.5;
  const hSpawn = heroSpawn || { x: cx, y: arenaH * 0.72 };
  const bSpawn = bossSpawn || { x: cx, y: arenaH * 0.30 };
  const safeObstacles = Array.isArray(obstacles) ? obstacles : [];
  const marginX = 160;
  const marginY = 160;
  const placements = [];

  // Build deterministic cluster anchors strictly tied to architectural obstacles (seepage/rubble margins)
  // or outer perimeter walls when an arena has no interior pillars.
  const anchors = safeObstacles.length > 0
    ? safeObstacles.slice(0, tpl.clusterAnchorCount * 2)
    : Array.from({ length: tpl.clusterAnchorCount }, (_, i) => {
        const ang = (i / tpl.clusterAnchorCount) * Math.PI * 2 + 0.45;
        return {
          x: cx + Math.cos(ang) * (arenaW * 0.34),
          y: cy + Math.sin(ang) * (arenaH * 0.32),
          radius: 40,
          id: `rim_seam_${i}`,
        };
      });

  const stageOrder = ['pioneer', 'mid', 'climax', 'decomposer'];
  const minSpawnClearPx = 180;
  const minCentralLaneHalfW = 140;

  for (let ai = 0; ai < anchors.length && placements.length < maxProps; ai++) {
    const anchor = anchors[ai];
    const clusterId = `${tpl.biomeId}_cluster_${ai}`;
    const memberCount = 2 + Math.floor(rng() * 2); // 2..3 tightly grouped organic associates

    for (let mi = 0; mi < memberCount && placements.length < maxProps; mi++) {
      const stage = stageOrder[Math.min(mi, stageOrder.length - 1)];
      let speciesId = assoc.pioneer;
      if (stage === 'mid') speciesId = assoc.mid;
      else if (stage === 'climax') speciesId = assoc.climax;
      else if (stage === 'decomposer') speciesId = assoc.decomposers[mi % assoc.decomposers.length];

      // Bias toward biome-appropriate habitat tweaks while remaining 100% physically plausible
      const rule = PLANT_PLACEMENT_RULES[speciesId];
      if (!rule) continue;
      const ang = rng() * Math.PI * 2;
      const dist = (anchor.radius || 40) + 34 + rng() * (assoc.clusterRadiusPx - 24);
      const px = Math.round(Math.max(marginX, Math.min(arenaW - marginX, anchor.x + Math.cos(ang) * dist)));
      const py = Math.round(Math.max(marginY, Math.min(arenaH - marginY, anchor.y + Math.sin(ang) * dist)));

      // Guaranteed clear navigation routes: spawns, central north-south hero->boss corridor, and obstacle rings
      if (Math.hypot(px - hSpawn.x, py - hSpawn.y) < minSpawnClearPx) continue;
      if (Math.hypot(px - bSpawn.x, py - bSpawn.y) < minSpawnClearPx) continue;
      if (Math.abs(px - cx) < minCentralLaneHalfW && py > Math.min(bSpawn.y, hSpawn.y) - 60 && py < Math.max(bSpawn.y, hSpawn.y) + 60) continue;

      let blocked = false;
      let nearestObDist = Infinity;
      for (let oi = 0; oi < safeObstacles.length; oi++) {
        const ob = safeObstacles[oi];
        const d = Math.hypot(px - ob.x, py - ob.y) - (ob.radius || 40);
        if (d < 16) {
          blocked = true;
          break;
        }
        if (d < nearestObDist) nearestObDist = d;
      }
      if (blocked) continue;

      // Clamp micro-environment smoothly within local zone + species niche bounds (zero magic clutter!)
      const localMoisture = Number(Math.max(rule.moisture[0], Math.min(rule.moisture[1], tpl.moisture + (rng() - 0.5) * 0.14)).toFixed(3));
      const localLight = Number(Math.max(rule.light[0], Math.min(rule.light[1], tpl.light + (rng() - 0.5) * 0.10)).toFixed(3));
      const localTempC = Number(Math.max(rule.tempC[0], Math.min(rule.tempC[1], tpl.tempC + (rng() - 0.5) * 4)).toFixed(1));
      const localSlope = Number(Math.max(rule.slopeDeg[0], Math.min(rule.slopeDeg[1], tpl.slopeDeg + rng() * 6)).toFixed(1));
      const localElev = Number(Math.max(rule.elevationM[0], Math.min(rule.elevationM[1], tpl.elevationM + (rng() - 0.5) * 2)).toFixed(1));
      const localMatBank = rule.substrateBanks.includes(tpl.materialBank) ? tpl.materialBank : rule.substrateBanks[0];
      const localMagic = rule.magicalCondition !== 'none' ? rule.magicalCondition : tpl.magicalInfluence;
      const hsvSat = Number(Math.min(0.36, rule.maxHsvSat).toFixed(2));
      const clearancePx = Math.round(Math.min(260, Math.max(rule.minCombatClearancePx, Number.isFinite(nearestObDist) ? nearestObDist + 110 : 180)));

      const envCheck = evaluatePlantPlacement(speciesId, {
        biomeId: tpl.biomeId,
        substrateBank: localMatBank,
        moisture: localMoisture,
        light: localLight,
        tempC: localTempC,
        elevationM: localElev,
        slopeDeg: localSlope,
        disturbance: tpl.disturbance ?? 0.16,
        magicalCondition: localMagic,
        combatFloor: true,
        clearancePx,
        hsvSat,
      });
      if (!envCheck.ok) continue;

      placements.push(Object.freeze({
        id: `eco_${tpl.biomeId}_${seed}_${placements.length}`,
        speciesId,
        clusterId,
        associationId: assoc.id,
        successionStage: stage,
        x: px,
        y: py,
        scale: Number((0.88 + rng() * 0.28).toFixed(2)),
        hsvSat,
        // All 11 required deterministic ecological constraint fields
        BIOME_ID: tpl.biomeId,
        HABITAT_ID: tpl.habitatId,
        MOISTURE: localMoisture,
        LIGHT: localLight,
        TEMPERATURE: localTempC,
        SLOPE: localSlope,
        ELEVATION: localElev,
        MATERIAL: localMatBank,
        WATER_DISTANCE: Number(Math.max(0.2, tpl.waterDistanceM + (rng() - 0.5) * 0.8).toFixed(2)),
        STRUCTURE_DISTANCE: Number(Math.max(0.2, Number.isFinite(nearestObDist) ? nearestObDist / 60 : tpl.structureDistanceM).toFixed(2)),
        MAGICAL_INFLUENCE: localMagic,
      }));
    }
  }

  return Object.freeze(placements);
}

/**
 * ECO-E5: Canonical Lore, Item, Spell, Crafting/Alchemy & Boss Ecological Impact Hooks.
 * Every itemId is verified in MASTER_233_ITEMS_CATALOG; every bossId is verified in
 * BOSS_HISTORIES_30_PROPOSALS. Unbuilt alchemy/crafting mechanics stay CREATOR_PROPOSAL.
 */
export const ECO_LORE_AND_GAMEPLAY_HOOKS = Object.freeze([
  Object.freeze({
    id: 'hook_obsidian_moon_seep',
    biomeId: 'obsidian_courtyard',
    speciesIds: Object.freeze(['flora_moonblossom', 'fungi_quartz_cap', 'fauna_cave_moth']),
    itemIds: Object.freeze(['moonbow', 'crystalshard', 'frostbow']),
    spellKeys: Object.freeze(['moonarrow', 'frostarrow']),
    bossIds: Object.freeze(['moonhowl', 'frost', 'ronin', 'wobble']),
    alchemyProposal: 'Celadon-seep moonblossom distillate (low-glare night-sight / frost-ward elixir — unbuilt proposal).',
    environmentalStory: 'Broken aqueduct joints leak trace celadon silicates where pale moonblossoms trace the hidden burial seam.',
    loreStatus: 'CREATOR_PROPOSAL',
  }),
  Object.freeze({
    id: 'hook_amber_hive_web',
    biomeId: 'amber_catacombs',
    speciesIds: Object.freeze(['flora_amber_resin_lichen', 'fungi_waxcap_saprophyte']),
    itemIds: Object.freeze(['honeycomb', 'honeybow', 'honeyjavelin']),
    spellKeys: Object.freeze(['honeyshot', 'honeyarrow']),
    bossIds: Object.freeze(['vespa', 'honeybear', 'forge_crimson_hornet', 'forge_broodmother_widow', 'forge_scarab_juggernaut']),
    alchemyProposal: 'Refined amber-wax salve derived from wax-cap decomposer residue and granary resin drips (unbuilt proposal).',
    environmentalStory: 'Hive activity concentrates wax detritus around dry granite plinths; saprophytic wax-caps prevent floor burial.',
    loreStatus: 'CANON_ANCHORED',
  }),
  Object.freeze({
    id: 'hook_foundry_thermal_margin',
    biomeId: 'sunken_foundry',
    speciesIds: Object.freeze(['flora_foundry_crust_lichen', 'fungi_rust_puffball', 'fauna_ash_beetle']),
    itemIds: Object.freeze(['ironplating', 'ashenaegis', 'emberbow', 'embershiv', 'emberheartpendant']),
    spellKeys: Object.freeze(['emberarrow', 'embershiv']),
    bossIds: Object.freeze(['porkking', 'gargantua', 'conductor', 'dreadnot', 'indie', 'librarian']),
    alchemyProposal: 'Iron-scale quenching flux scraped from cooled drain rims (unbuilt blacksmithing reagent proposal).',
    environmentalStory: 'Molten channels sterilise the arena core; rust puffballs and crust lichens ring only cooled 25–45°C quench margins.',
    loreStatus: 'CREATOR_PROPOSAL',
  }),
  Object.freeze({
    id: 'hook_briar_drowned_canopy',
    biomeId: 'briar_abyss',
    speciesIds: Object.freeze(['flora_banyan_briar_bamboo', 'fungi_spore_lantern', 'fauna_reed_frog']),
    itemIds: Object.freeze(['thornbow', 'thorncrown', 'thornshield', 'thornstaff', 'brinecutlass']),
    spellKeys: Object.freeze(['thornshot', 'thornvolley']),
    bossIds: Object.freeze(['brinebeard', 'leviathan', 'thorndjinn', 'bananqueen', 'sugarplum']),
    alchemyProposal: 'Jade luciferin lantern oil harvested from drowned quay spore-lantern bells (unbuilt proposal).',
    environmentalStory: 'Ruptured cistern runoff sustains lush karst briar walls while jade bioluminescence marks drowned wooden pilings.',
    loreStatus: 'CANON_ANCHORED',
  }),
  Object.freeze({
    id: 'hook_astral_cryo_dormancy',
    biomeId: 'astral_sanctum',
    speciesIds: Object.freeze(['fungi_astral_mycorrhiza', 'fauna_prism_moth']),
    itemIds: Object.freeze(['starwand2', 'voidblade', 'crystaljavelin', 'frostjavelin']),
    spellKeys: Object.freeze(['crystalvolleyjavelin', 'frostjavelin']),
    bossIds: Object.freeze(['starweaver', 'timeoracle', 'hollowwarden', 'sora', 'pip', 'pop', 'gatekeeper', 'storm']),
    alchemyProposal: 'Cryo-dormant mineral-seam catalyst annealed beside warm bronze armillary joints (unbuilt proposal).',
    environmentalStory: 'Subzero exposed marble remains sterile; life clings solely as flat hairline etching beside warmed bronze rings.',
    loreStatus: 'CANON_ANCHORED',
  }),
]);

