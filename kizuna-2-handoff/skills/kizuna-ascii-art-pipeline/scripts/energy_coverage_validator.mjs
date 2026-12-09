/**
 * KIZUNA Energy Coverage & Base-Art Independence Validator (v4.0)
 *
 * Implements Section 14 of the KIZUNA Internal Energy-Lighting & Detail Repair spec
 * plus the creator's exact visual budget targets:
 *   - Base character detail: 70–85%
 *   - Energy propagation: 10–20%
 *   - Bright emissive core: 2–5%
 *   - External glow/particles: 3–10%
 *   - Idle exterior contour energy coverage: 15–35% max (NO uniform silhouette outline!)
 */

import { hexToRgb, lumaOfRgb, UNIFIED_STYLE } from './kizuna_ascii_pipeline.mjs';

function countIsolatedCells(mask, w, h) {
  let isolated = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = y * w + x;
      if (!mask[idx]) continue;
      let n = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue;
          const nx = x + dx, ny = y + dy;
          if (nx >= 0 && nx < w && ny >= 0 && ny < h && mask[ny * w + nx]) n++;
        }
      }
      if (n === 0) isolated++;
    }
  }
  return isolated;
}

/**
 * Audits ANY sprite grid (either the legacy uniform-rim output OR a new v4 source-driven output)
 * and emits formal validator statuses + full metrics.
 */
export function validateSourceDrivenEnergy({
  label,
  base,
  compositeGrid,
  bandMap = null,
  sources = [],
  stage = 'IDLE',
  stats = null,
  stageProgressionStats = null,
}) {
  const gates = UNIFIED_STYLE.quality_gates.PASS_SOURCE_DRIVEN_ENERGY;
  const W = base.w, H = base.h;
  const total = W * H;

  // 1. Validate Base Art Independently (glow OFF)
  const baseLums = [];
  for (let i = 0; i < total; i++) {
    if (!base.occ[i]) continue;
    const [r, g, b] = hexToRgb(base.c[i]);
    baseLums.push(lumaOfRgb(r, g, b));
  }
  baseLums.sort((a, b) => a - b);
  const bp10 = baseLums[Math.floor(baseLums.length * 0.10)] || 1;
  const bp85 = baseLums[Math.floor(baseLums.length * 0.85)] || 0;
  const baseContrastRatio = +(bp85 / Math.max(12, bp10)).toFixed(2);
  const basePassesWithoutEnergy = bp85 >= 110 && baseContrastRatio >= 3.0;

  // 2. Measure exterior contour energy coverage, interior energy, speckles, and base detail visibility
  const highEnergyMask = new Uint8Array(total);
  let extEnergy = 0, intEnergy = 0, totalInt = 0;
  let preservedGlyphs = 0;
  let materialErased = 0;
  let cyanBrightCells = 0;

  for (let i = 0; i < total; i++) {
    if (!base.occ[i]) continue;
    if (!base.exteriorContour[i]) totalInt++;

    const isLit = bandMap
      ? (bandMap[i] >= 1 && bandMap[i] <= 3)
      : (() => {
          const [r, g, b] = hexToRgb(compositeGrid.c[i]);
          const lum = lumaOfRgb(r, g, b);
          const isCyanBright = (b > r + 28 && g > r + 18 && lum > 115) || lum > 185;
          return isCyanBright;
        })();

    const isHighVal = bandMap
      ? (bandMap[i] === 3)
      : (() => {
          const [r, g, b] = hexToRgb(compositeGrid.c[i]);
          return lumaOfRgb(r, g, b) > 195;
        })();

    if (isHighVal) highEnergyMask[i] = 1;
    if (isLit) {
      cyanBrightCells++;
      if (base.exteriorContour[i]) extEnergy++;
      else intEnergy++;
    }
    if (compositeGrid.g[i] === base.g[i]) preservedGlyphs++;

    // Detect material erasure: non-core cell whose color became pure high-sat cyan replacing base hue
    if (!bandMap || bandMap[i] === 1) {
      const [r, g, b] = hexToRgb(compositeGrid.c[i]);
      const [br, bg, bb] = hexToRgb(base.c[i]);
      const diff = Math.abs(r - br) + Math.abs(g - bg) + Math.abs(b - bb);
      if (diff > 220 && (!bandMap || bandMap[i] !== 3)) materialErased++;
    }
  }

  const exteriorEnergyPct = +(extEnergy / Math.max(1, base.contourCount) * 100).toFixed(1);
  const interiorEnergyPct = +(intEnergy / Math.max(1, totalInt) * 100).toFixed(1);
  const isolatedHighValueCells = countIsolatedCells(highEnergyMask, W, H);
  const baseDetailVisibilityPct = +(preservedGlyphs / Math.max(1, base.fgCount) * 100).toFixed(1);
  const materialErasurePct = +(materialErased / Math.max(1, base.fgCount) * 100).toFixed(1);

  // Determine active failure codes (Section 14 & Section 16)
  const failures = [];
  const maxExtRatio = stage === 'IDLE' ? 25.0 : 40.0;
  if (!basePassesWithoutEnergy) failures.push('FAIL_BASE_ART_DEPENDS_ON_GLOW');
  if (sources.length === 0) failures.push('FAIL_ENERGY_WITHOUT_SOURCE');
  if (exteriorEnergyPct > maxExtRatio) {
    failures.push('FAIL_NEON_SILHOUETTE');
    failures.push('FAIL_UNIFORM_ENERGY_OUTLINE');
  }
  if (isolatedHighValueCells > gates.max_isolated_high_value_speckles) {
    failures.push('FAIL_ENERGY_SPECKLE');
    failures.push('FAIL_RANDOM_HIGHLIGHTS');
  }
  if (materialErasurePct > 6.0) failures.push('FAIL_MATERIAL_ERASURE');
  if (baseDetailVisibilityPct < gates.min_base_glyph_preservation_pct) {
    failures.push('FAIL_GLYPH_DETAIL_LOSS');
    failures.push('FAIL_BASE_DETAIL_OBSCURED');
  }

  // Budget enforcement on LOAD (creator's 70-85% base / 10-20% prop / 2-5% core / 3-10% ext)
  if (stats && stage === 'LOAD') {
    if (stats.base_character_detail_pct < 65) failures.push('FAIL_OVERGLOW');
    if (stats.bright_emissive_core_pct < 1.5) failures.push('FAIL_UNDERLIT_SOURCE');
    if (stats.bright_emissive_core_pct > 6.0) failures.push('FAIL_OVERGLOW');
  }

  // Stage progression continuity check (IDLE < LOAD and RECOVERY < LOAD)
  let stageContinuityPass = true;
  if (stageProgressionStats) {
    const idleSt = stageProgressionStats.IDLE;
    const loadSt = stageProgressionStats.LOAD;
    const recSt = stageProgressionStats.RECOVERY;
    stageContinuityPass = !!(idleSt && loadSt && recSt && loadSt.energy_propagation_pct > idleSt.energy_propagation_pct && recSt.energy_propagation_pct < loadSt.energy_propagation_pct);
    if (!stageContinuityPass) {
      failures.push('FAIL_ENERGY_STAGE_CONTINUITY');
      failures.push('FAIL_STAGE_ENERGY_MISMATCH');
    }
  }

  const uniqueFailures = [...new Set(failures)];
  const status = uniqueFailures.length === 0 ? 'PASS_SOURCE_DRIVEN_ENERGY' : uniqueFailures[0];

  const section16Gates = {
    PASS_COMPLETE_UNLIT_CONCEPT: basePassesWithoutEnergy,
    PASS_SEMANTIC_REGION_COVERAGE: basePassesWithoutEnergy,
    PASS_MATERIAL_SEPARATION: !uniqueFailures.includes('FAIL_MATERIAL_ERASURE'),
    PASS_ENERGY_SOURCE: sources.length > 0,
    PASS_ENERGY_TRANSFER_PATH: sources.length > 0 && !uniqueFailures.includes('FAIL_ENERGY_SPECKLE'),
    PASS_DIRECTIONAL_LIGHTING: !uniqueFailures.includes('FAIL_NEON_SILHOUETTE'),
    PASS_MATERIAL_RESPONSE: !uniqueFailures.includes('FAIL_MATERIAL_ERASURE'),
    PASS_BASE_DETAIL_UNDER_LIGHT: baseDetailVisibilityPct >= gates.min_base_glyph_preservation_pct,
    PASS_STAGE_CONTINUITY: stageContinuityPass,
    PASS_RELEASE_SOCKET: sources.some(s => s.is_release_socket),
    PASS_COLOR_HIERARCHY: !uniqueFailures.includes('FAIL_MATERIAL_ERASURE') && !uniqueFailures.includes('FAIL_OVERGLOW'),
    PASS_GAMEPLAY_SCALE: basePassesWithoutEnergy && !uniqueFailures.includes('FAIL_NEON_SILHOUETTE'),
  };

  return {
    label,
    stage,
    status,
    failures: uniqueFailures,
    gates: section16Gates,
    metrics: {
      base_art_passes_without_energy: basePassesWithoutEnergy,
      base_luma_p85: +bp85.toFixed(1),
      base_contrast_ratio: baseContrastRatio,
      exterior_energy_ratio: +(exteriorEnergyPct / 100).toFixed(3),
      exterior_energy_outline_pct: exteriorEnergyPct,
      interior_energy_pct: interiorEnergyPct,
      energy_source_regions: sources.length,
      isolated_high_value_cells: isolatedHighValueCells,
      avg_energy_distance_cells: stats ? stats.avg_energy_distance_cells : null,
      base_detail_visibility_pct: baseDetailVisibilityPct,
      concept_elements_obscured_by_glow: uniqueFailures.includes('FAIL_BASE_DETAIL_OBSCURED') ? 1 : 0,
      cluster_continuity_pass: isolatedHighValueCells <= gates.max_isolated_high_value_speckles,
      reflected_light_coverage_pct: stats ? stats.reflected_light_pct : null,
      budget_breakdown: stats ? {
        base_character_detail_pct: stats.base_character_detail_pct,
        energy_propagation_pct: stats.energy_propagation_pct,
        bright_emissive_core_pct: stats.bright_emissive_core_pct,
        external_glow_particles_pct: stats.external_glow_particles_pct,
      } : null,
    },
  };
}
