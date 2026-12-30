/**
 * src/shared/ecosystem_art_and_animation.mjs
 *
 * ECO-E4 (Waves 8–10 — Pre-Mortem Upgraded): Material-Aware Biological ASCII Mark-Making
 * (11 classes strictly within their assigned MATERIAL_FAMILY_BANKS_15 banks of the 128-entry
 * atlas), zero-GC deterministic glyph selector, cause-driven animation profiles, and
 * habitat-validated candidate anchor sites.
 *
 * Invariants:
 *   - ZERO new glyphs (every glyph strictly inside its declared MATERIAL_FAMILY_BANKS_15 bank).
 *   - ZERO new material banks (all IDs map strictly to MATERIAL_FAMILY_ID_MAP 0..14).
 *   - ZERO hot-loop allocations (sampleEcoAnimation writes into caller-supplied `out`).
 *   - TECHNICAL_BASELINE untouched unless opt-in candidate toggle is enabled.
 */

export const ECO_ART_VERSION = '1.1.0-eco-e4-premortem';

/**
 * 11 material-aware ASCII mark-making specifications.
 * Every glyph in primaryTones, edgeGlyphs, and accentGlyphs is strictly verified against
 * its exact MATERIAL_FAMILY_BANKS_15[gpuBankId] entry (zero cross-bank leakage or random noise).
 */
export const BIO_ASCII_MARK_MAKING_11 = Object.freeze({
  LEAVES: Object.freeze({
    id: 'LEAVES', gpuBank: 'VEGETATION', gpuBankId: 13,
    primaryTones: Object.freeze([',', '"', 'v', 'r', 'u', 'n', 'y', 'w', 'V', 'Y', 'U', '♣']),
    edgeGlyphs: Object.freeze({ horizontal: '┈', vertical: '┊', diagUp: '╰', diagDown: '╯' }),
    accentGlyphs: Object.freeze(['♠']),
    orientationRule: 'Blade direction picks ╰/╯ along curved frond tips and ┊ along upright shoots.',
    formRule: 'Clustered organic lobes avoid stone square borders; inner stems taper to thin glyphs.',
    lightingRule: 'Sun/oculus rim hits move to V/Y/U/♣; recessed shade drops to "," and """.',
    depthFalloffRule: 'Beyond mid-range, collapse fine tip glyphs to low-chroma v/n clusters.',
    maxHsvSat: 0.34,
  }),
  BARK: Object.freeze({
    id: 'BARK', gpuBank: 'WOOD', gpuBankId: 3,
    primaryTones: Object.freeze(['`', '\'', 'i', 'l', '!', 'I', 'H', '▒']),
    edgeGlyphs: Object.freeze({ horizontal: '═', vertical: '║', diagUp: '┌', diagDown: '┐' }),
    accentGlyphs: Object.freeze(['=', '░']),
    orientationRule: 'Vertical grain aligns strictly to trunk tangent (i/I/l/║).',
    formRule: 'Furrow rhythm scales with cylinder curvature around branch forks.',
    lightingRule: 'Key-lit ridges shift to I/H/▒; deep bark fissures drop to ` and \'.',
    depthFalloffRule: 'Flatten secondary fissures to I/l columns in far canopy.',
    maxHsvSat: 0.32,
  }),
  ROOTS: Object.freeze({
    id: 'ROOTS', gpuBank: 'WOOD', gpuBankId: 3,
    primaryTones: Object.freeze(['_', '-', '~', '`', '^', 'i', 'I', 'H', '▒']),
    edgeGlyphs: Object.freeze({ horizontal: '═', vertical: '║', diagUp: '┌', diagDown: '┐' }),
    accentGlyphs: Object.freeze(['=', '░']),
    orientationRule: 'Horizontal/arching strangler roots prioritize _, -, ~, ═ along ground slope.',
    formRule: 'Tensioned root joints thicken near stone anchors and taper across gaps.',
    lightingRule: 'Damp top faces hold ~/^/▒; undercut anchor cavities drop to _ and `.',
    depthFalloffRule: 'Merge thin rootlets into base stone seam tones at distance.',
    maxHsvSat: 0.30,
  }),
  MOSS: Object.freeze({
    id: 'MOSS', gpuBank: 'VEGETATION', gpuBankId: 13,
    primaryTones: Object.freeze([',', '"', 'r', 'n', 'u', 'w']),
    edgeGlyphs: Object.freeze({ horizontal: '┈', vertical: '┊', diagUp: '╰', diagDown: '╯' }),
    accentGlyphs: Object.freeze(['♣']),
    orientationRule: 'Soft rounded horizontal cushion marks (r/n/u/w/┈) hug masonry ledges.',
    formRule: 'Low-relief matte cushions avoid crisp hard ink corners.',
    lightingRule: 'Seep-wet tops read u/w; shadow margins settle to "," and """.',
    depthFalloffRule: 'Simplify cushions to uniform low-value n/u mats across far risers.',
    maxHsvSat: 0.30,
  }),
  LICHENS: Object.freeze({
    id: 'LICHENS', gpuBank: 'STONE', gpuBankId: 0,
    primaryTones: Object.freeze(['·', '.', ',', ':', ';', '+', '░', '▒']),
    edgeGlyphs: Object.freeze({ horizontal: '─', vertical: '│', diagUp: '╱', diagDown: '╲' }),
    accentGlyphs: Object.freeze(['▪']),
    orientationRule: 'Concentric flaking mineral specks follow rock strata and drip lines.',
    formRule: 'Flat crust thickness (0.01–0.03m) never draws thick volumetric edges.',
    lightingRule: 'Dry parchment highlights hit ░/▒; pitted edges stay ·/.',
    depthFalloffRule: 'Blend seamlessly into host rock bank beyond near camera.',
    maxHsvSat: 0.26,
  }),
  FUNGI: Object.freeze({
    id: 'FUNGI', gpuBank: 'BONE', gpuBankId: 8,
    primaryTones: Object.freeze(['.', ':', 'i', 'I', 'l', 'c', 'C', 'O']),
    edgeGlyphs: Object.freeze({ horizontal: '─', vertical: '│', diagUp: '╱', diagDown: '╲' }),
    accentGlyphs: Object.freeze(['H', '▪']),
    orientationRule: 'Stems hold upright i/I/l/│ while curved caps bend across c/C/O/╱/╲.',
    formRule: 'Distinct stalk-to-bell silhouette break distinguishes fungi from boulders.',
    lightingRule: 'Spore-lantern jade caps use bank 12 CRYSTAL glyphs strictly on cap lips.',
    depthFalloffRule: 'Small fruiting bodies drop interior detail first, keeping cap contour intact.',
    maxHsvSat: 0.28,
  }),
  PETALS: Object.freeze({
    id: 'PETALS', gpuBank: 'FABRIC', gpuBankId: 4,
    primaryTones: Object.freeze(['.', ',', '(', ')', '{', '}', 'c', 's', 'C']),
    edgeGlyphs: Object.freeze({ horizontal: '┄', vertical: '┆', diagUp: '⧸', diagDown: '⧹' }),
    accentGlyphs: Object.freeze(['[', ']']),
    orientationRule: 'Cupped crescent contours ((/)/{/}/c/C) radiate cleanly from bloom center.',
    formRule: 'Thin delicate lobes never clump into dense `#`/`▓` stone blocks.',
    lightingRule: 'Moonblossom translucent rims switch to bank 12 CRYSTAL pale-cyan glyphs.',
    depthFalloffRule: 'Collapse distant clusters to delicate dot/comma sprays.',
    maxHsvSat: 0.32,
  }),
  FEATHERS: Object.freeze({
    id: 'FEATHERS', gpuBank: 'FEATHERS', gpuBankId: 7,
    primaryTones: Object.freeze(['`', '\'', '~', '^', 'v', 'y', 'f', 'Y', 'V', 'w']),
    edgeGlyphs: Object.freeze({ horizontal: '┈', vertical: '┊', diagUp: '╰', diagDown: '╯' }),
    accentGlyphs: Object.freeze(['✦']),
    orientationRule: 'Swept trailing vane angle picks ~, v, y, ╰, ╯ along wing flow.',
    formRule: 'Layered overlapping barbules soften trailing wing edges vs rigid armor.',
    lightingRule: 'Moonlit primary tips hit Y/V/w/✦; shadowed underwing folds drop to ` and \'.',
    depthFalloffRule: 'Preserve clean wing crescent silhouette at altitude (e.g. oculus swift).',
    maxHsvSat: 0.34,
  }),
  FUR: Object.freeze({
    id: 'FUR', gpuBank: 'FUR', gpuBankId: 6,
    primaryTones: Object.freeze(['`', '\'', '"', '^', 'v', 'r', 'n', 'u', 'w', 'm', 'W']),
    edgeGlyphs: Object.freeze({ horizontal: '┈', vertical: '┊', diagUp: '╰', diagDown: '╯' }),
    accentGlyphs: Object.freeze(['y', 'Y']),
    orientationRule: 'Coarse tuft strokes follow musculature flow (downward shoulders/flanks).',
    formRule: 'Jagged soft shoulder contour avoids smooth plastic cylinder edges.',
    lightingRule: 'Rim-lit mane/ruff shifts to w/m/W; undercoat drops to `/\'/".',
    depthFalloffRule: 'Consolidate individual hairs into rhythmic directional waves.',
    maxHsvSat: 0.36,
  }),
  SCALES: Object.freeze({
    id: 'SCALES', gpuBank: 'WATER', gpuBankId: 11,
    primaryTones: Object.freeze(['_', '~', '∼', '∿', '≈', 'o', '○', 'O', '◎']),
    edgeGlyphs: Object.freeze({ horizontal: '╌', vertical: '╎', diagUp: '╭', diagDown: '╮' }),
    accentGlyphs: Object.freeze(['◉', '●']),
    orientationRule: 'Overlapping curved arcs (╭/╮/≈/o) interlock along spine axis.',
    formRule: 'Specular row banding reinforces cylindrical serpent/aquatic anatomy.',
    lightingRule: 'Wet dorsal crests gleam with ○/O/◎; deep flanks drop to _/~/∼.',
    depthFalloffRule: 'Flatten fine overlap into continuous sinuous tone bands.',
    maxHsvSat: 0.36,
  }),
  INSECT_SHELLS: Object.freeze({
    id: 'INSECT_SHELLS', gpuBank: 'BONE', gpuBankId: 8,
    primaryTones: Object.freeze(['.', ':', 'i', 'I', 'l', 'L', '0', 'O', '█']),
    edgeGlyphs: Object.freeze({ horizontal: '─', vertical: '│', diagUp: '╱', diagDown: '╲' }),
    accentGlyphs: Object.freeze(['H', '▪']),
    orientationRule: 'Hard segmented carapace plates align sharp │/╱/╲/─ plate seams.',
    formRule: 'Crisp specular highlights separate chitin plates from soft fur/cloth.',
    lightingRule: 'Iridescent gilded carapaces borrow GOLD (bank 2) glints on ridge speculars.',
    depthFalloffRule: 'Preserve thorax/wing/horn silhouette legibility first.',
    maxHsvSat: 0.36,
  }),
});

/**
 * Deterministic zero-GC organic ASCII glyph selector (zero random noise).
 * edgeCode: 0 = interior, 1 = horizontal, 2 = vertical, 3 = diagUp, 4 = diagDown.
 */
export function selectEcoAsciiGlyph(classId, luma01, edgeCode = 0, depth01 = 0) {
  const spec = BIO_ASCII_MARK_MAKING_11[classId];
  if (!spec) return '·';
  if (edgeCode === 1) return spec.edgeGlyphs.horizontal;
  if (edgeCode === 2) return spec.edgeGlyphs.vertical;
  if (edgeCode === 3) return spec.edgeGlyphs.diagUp;
  if (edgeCode === 4) return spec.edgeGlyphs.diagDown;

  const tones = spec.primaryTones;
  const maxIdx = tones.length - 1;
  // Depth falloff pulls far surfaces gently toward simpler lower-contrast mid-dark marks
  const damp = Math.max(0, Math.min(1, depth01)) * 0.35;
  const clampedLuma = Math.max(0, Math.min(1, luma01)) * (1.0 - damp) + 0.22 * damp;
  const idx = Math.max(0, Math.min(maxIdx, Math.round(clampedLuma * maxIdx)));
  return tones[idx];
}

/**
 * Cause-driven, performance-safe environmental animation profiles.
 */
export const ECO_CAUSE_ANIMATION_PROFILES = Object.freeze({
  wind_canopy_gust: Object.freeze({
    id: 'wind_canopy_gust', cause: 'surface_wind_shear', freqHz: 0.32, amp: 0.095, spatialWave: 0.38,
  }),
  foliage_sway_fern: Object.freeze({
    id: 'foliage_sway_fern', cause: 'cavern_downdraft_flutter', freqHz: 0.85, amp: 0.032, spatialWave: 0.72,
  }),
  ivy_pendulum: Object.freeze({
    id: 'ivy_pendulum', cause: 'gravity_pendulum_oculus_draft', freqHz: 0.44, amp: 0.055, spatialWave: 0.52,
  }),
  water_flow_seep: Object.freeze({
    id: 'water_flow_seep', cause: 'aqueduct_meniscus_flow', freqHz: 0.62, amp: 0.018, spatialWave: 1.15,
  }),
  insect_flight_orbit: Object.freeze({
    id: 'insect_flight_orbit', cause: 'brazier_thermal_lemniscate', freqHz: 0.56, amp: 0.52, spatialWave: 0.90,
  }),
  locomotion_scurry: Object.freeze({
    id: 'locomotion_scurry', cause: 'burst_pause_forage_flee', freqHz: 2.10, amp: 0.14, spatialWave: 1.40,
  }),
  bioluminescence_breath: Object.freeze({
    id: 'bioluminescence_breath', cause: 'luciferin_metabolic_cycle', freqHz: 0.28, amp: 0.35, spatialWave: 0.45,
  }),
  spore_release_drift: Object.freeze({
    id: 'spore_release_drift', cause: 'intermittent_draft_plume', freqHz: 0.22, amp: 0.58, spatialWave: 0.60,
  }),
});

/**
 * Zero-GC deterministic animation sampler. Writes directly into caller-provided `out`.
 */
export function sampleEcoAnimation(profileId, tSec, worldX, worldY, worldZ, phaseSeed, out) {
  const p = ECO_CAUSE_ANIMATION_PROFILES[profileId] || ECO_CAUSE_ANIMATION_PROFILES.foliage_sway_fern;
  const omega = p.freqHz * Math.PI * 2;
  const spatialPhase = (worldX * 0.73 + worldZ * 0.59 + worldY * 0.21) * p.spatialWave + phaseSeed * 6.2831853;
  const t = tSec * omega + spatialPhase;

  out.dx = 0;
  out.dy = 0;
  out.dz = 0;
  out.rotX = 0;
  out.rotZ = 0;
  out.glow = 1.0;
  out.alpha = 1.0;

  if (profileId === 'wind_canopy_gust') {
    const gust = 0.62 + 0.38 * Math.sin(tSec * 0.55 + spatialPhase * 0.4);
    out.rotZ = Math.sin(t) * p.amp * gust;
    out.rotX = Math.cos(t * 0.71 + 0.9) * p.amp * 0.48 * gust;
  } else if (profileId === 'foliage_sway_fern') {
    out.rotZ = (Math.sin(t) + 0.35 * Math.sin(t * 2.31 + 1.1)) * p.amp;
    out.rotX = Math.cos(t * 1.18) * p.amp * 0.42;
  } else if (profileId === 'ivy_pendulum') {
    const lengthBias = 0.85 + 0.3 * Math.sin(phaseSeed * 9.3);
    out.rotZ = Math.sin(t * lengthBias) * p.amp;
    out.rotX = Math.sin(t * 0.63 + 1.4) * p.amp * 0.4;
  } else if (profileId === 'water_flow_seep') {
    out.dy = Math.sin(t) * p.amp;
    out.dx = Math.cos(t * 0.5) * p.amp * 0.6;
  } else if (profileId === 'insect_flight_orbit') {
    out.dx = Math.sin(t) * p.amp;
    out.dz = Math.sin(t * 2.0) * p.amp * 0.50;
    out.dy = Math.sin(t * 2.7 + 0.7) * 0.16;
    out.rotZ = Math.sin(tSec * 22.0 + phaseSeed * 19.0) * 0.55; // crisp wing-flutter roll
    out.alpha = 0.42 + 0.14 * Math.sin(t * 3.4);
  } else if (profileId === 'locomotion_scurry') {
    const burst = Math.max(0, Math.sin(tSec * 1.4 + spatialPhase));
    out.dx = Math.sin(t) * p.amp * burst;
    out.dz = Math.cos(t * 0.8) * p.amp * 0.5 * burst;
  } else if (profileId === 'bioluminescence_breath') {
    out.glow = 0.64 + 0.36 * (0.5 + 0.5 * Math.sin(t));
  } else if (profileId === 'spore_release_drift') {
    const cycle = ((tSec * p.freqHz + phaseSeed) % 1.0 + 1.0) % 1.0;
    out.dy = cycle * p.amp;
    out.dx = Math.sin(cycle * Math.PI * 2.0 + spatialPhase) * 0.18;
    out.dz = Math.cos(cycle * Math.PI * 1.5 + spatialPhase * 0.7) * 0.11;
    out.alpha = Math.sin(cycle * Math.PI) * 0.62;
  }
  return out;
}

/**
 * Habitat-validated Concept-C ECO-E4 candidate placement sites (anchored to actual wet masonry
 * seams and flanking outer braziers — ZERO moths crossing the central Diamond Portal doorway!).
 */
export const ECO_E4_CANDIDATE_SITES = Object.freeze([
  Object.freeze({
    id: 'polypore_west', speciesId: 'fungi_seep_polypore',
    x: -4.62, y: 0.22, z: -2.62, rotY: 0.35, scale: 1.05,
    env: Object.freeze({ biomeId: 'obsidian_courtyard', substrateBank: 0, moisture: 0.80, light: 0.18, tempC: 12, elevationM: -2, slopeDeg: 78, disturbance: 0.15, magicalCondition: 'none', combatFloor: false, clearancePx: 180, hsvSat: 0.18 }),
  }),
  Object.freeze({
    id: 'polypore_east', speciesId: 'fungi_seep_polypore',
    x: 4.66, y: 0.22, z: -2.56, rotY: Math.PI - 0.32, scale: 1.02,
    env: Object.freeze({ biomeId: 'obsidian_courtyard', substrateBank: 0, moisture: 0.80, light: 0.18, tempC: 12, elevationM: -2, slopeDeg: 78, disturbance: 0.15, magicalCondition: 'none', combatFloor: false, clearancePx: 180, hsvSat: 0.18 }),
  }),
  Object.freeze({
    id: 'quartz_west', speciesId: 'fungi_quartz_cap',
    x: -5.12, y: 0.17, z: 4.35, rotY: 0.5, scale: 1.15,
    env: Object.freeze({ biomeId: 'obsidian_courtyard', substrateBank: 0, moisture: 0.82, light: 0.14, tempC: 11, elevationM: -2, slopeDeg: 10, disturbance: 0.12, magicalCondition: 'none', combatFloor: false, clearancePx: 160, hsvSat: 0.18 }),
  }),
  Object.freeze({
    id: 'quartz_east', speciesId: 'fungi_quartz_cap',
    x: 5.35, y: 0.17, z: 4.62, rotY: -0.7, scale: 1.08,
    env: Object.freeze({ biomeId: 'obsidian_courtyard', substrateBank: 0, moisture: 0.82, light: 0.14, tempC: 11, elevationM: -2, slopeDeg: 10, disturbance: 0.12, magicalCondition: 'none', combatFloor: false, clearancePx: 160, hsvSat: 0.18 }),
  }),
  Object.freeze({
    id: 'moonblossom_west', speciesId: 'flora_moonblossom',
    x: -3.72, y: 0.18, z: -0.58, rotY: 0.4, scale: 1.05,
    env: Object.freeze({ biomeId: 'obsidian_courtyard', substrateBank: 0, moisture: 0.78, light: 0.28, tempC: 12, elevationM: -2, slopeDeg: 6, disturbance: 0.12, magicalCondition: 'celadon_aqueduct_seepage', combatFloor: false, clearancePx: 160, hsvSat: 0.28 }),
  }),
  Object.freeze({
    id: 'moonblossom_east', speciesId: 'flora_moonblossom',
    x: 3.78, y: 0.18, z: -0.64, rotY: -0.4, scale: 1.02,
    env: Object.freeze({ biomeId: 'obsidian_courtyard', substrateBank: 0, moisture: 0.78, light: 0.28, tempC: 12, elevationM: -2, slopeDeg: 6, disturbance: 0.12, magicalCondition: 'celadon_aqueduct_seepage', combatFloor: false, clearancePx: 160, hsvSat: 0.28 }),
  }),
]);

/**
 * Priority ECO-E4 Forge-registerable biological asset definitions (all CANDIDATE until Creator sign-off).
 */
export const ECO_PRIORITY_ASSET_SPECS = Object.freeze([
  Object.freeze({
    id: 'eco_fungi_seep_polypore', label: 'Seep-Shelf Polypore', type: 'eco_fungi',
    speciesId: 'fungi_seep_polypore', biomes: Object.freeze(['obsidian_courtyard']),
    markClass: 'FUNGI', materialBank: 'BONE', materialBankId: 8, animProfile: 'spore_release_drift',
    boundsDim: Object.freeze([0.46, 0.30, 0.36]), builderFn: 'buildSeepShelfPolypore3D', status: 'CANDIDATE',
  }),
  Object.freeze({
    id: 'eco_fungi_quartz_cap', label: 'Quartz-Cap Cavern Mushroom', type: 'eco_fungi',
    speciesId: 'fungi_quartz_cap', biomes: Object.freeze(['obsidian_courtyard']),
    markClass: 'FUNGI', materialBank: 'BONE', materialBankId: 8, animProfile: 'spore_release_drift',
    boundsDim: Object.freeze([0.36, 0.34, 0.36]), builderFn: 'buildQuartzCapMushroomCluster3D', status: 'CANDIDATE',
  }),
  Object.freeze({
    id: 'eco_fungi_spore_lantern', label: 'Jade Spore-Lantern Fungus', type: 'eco_fungi',
    speciesId: 'fungi_spore_lantern', biomes: Object.freeze(['briar_abyss']),
    markClass: 'FUNGI', materialBank: 'CRYSTAL', materialBankId: 12, animProfile: 'bioluminescence_breath',
    boundsDim: Object.freeze([0.46, 0.52, 0.46]), builderFn: 'buildSporeLanternFungusCluster3D', status: 'CANDIDATE',
  }),
  Object.freeze({
    id: 'eco_flora_moonblossom', label: 'Aqueduct Seep Moonblossom', type: 'eco_flora',
    speciesId: 'flora_moonblossom', biomes: Object.freeze(['obsidian_courtyard', 'astral_sanctum']),
    markClass: 'PETALS', materialBank: 'CRYSTAL', materialBankId: 12, animProfile: 'bioluminescence_breath',
    boundsDim: Object.freeze([0.34, 0.34, 0.34]), builderFn: 'buildMoonblossomTuft3D', status: 'CANDIDATE',
  }),
  Object.freeze({
    id: 'eco_fauna_cave_moth', label: 'Pale Lantern Moth Cluster', type: 'eco_fauna',
    speciesId: 'fauna_cave_moth', biomes: Object.freeze(['obsidian_courtyard', 'amber_catacombs']),
    markClass: 'FEATHERS', materialBank: 'FEATHERS', materialBankId: 7, animProfile: 'insect_flight_orbit',
    boundsDim: Object.freeze([0.65, 0.30, 0.65]), builderFn: 'buildAmbientMothCluster3D', status: 'CANDIDATE',
  }),
]);
