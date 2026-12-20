/**
 * KIZUNA Wave & Boss Schedule Helpers (Behavior-Preserving Extraction)
 *
 * Pure, read-only helper surface for junior developers and tooling so common
 * wave, biome, arena-clearance, and enhancement lookups do not require scanning
 * the 3,800-line boss_director.mjs monolith.
 */

import { EXCEL_TBD_BOSS_SLOTS, NG_TIERS, getBiomeForWave, getArenaDimensionsForWave } from './contracts.mjs';
import { buildArenaLayoutForWave, validateArenaAgainstBossEnvelope } from './terrain_arena_system.mjs';
import { resolveBossEnhancement, verifyEnhancementSourceHash, BOSS_ENHANCEMENT_SCHEMA_VERSION } from './boss_enhancement_layer.mjs';

export function getWaveContextSummary(wave = 1, bossId = '', attackId = '') {
  const safeWave = Math.max(1, Math.floor(Number(wave) || 1));
  const biome = getBiomeForWave(safeWave);
  const arena = getArenaDimensionsForWave(safeWave);
  const layout = buildArenaLayoutForWave(safeWave);
  const tier = NG_TIERS.find((t) => safeWave >= t.waveRange[0] && safeWave <= t.waveRange[1]) || NG_TIERS[NG_TIERS.length - 1];
  const enhancement = bossId ? resolveBossEnhancement(bossId, attackId) : null;
  const excelTbdHeld = bossId ? Boolean(EXCEL_TBD_BOSS_SLOTS[bossId]) : false;
  return {
    wave: safeWave,
    ngTier: tier.ngPlus,
    tierName: tier.name,
    biomeId: biome.id,
    biomeName: biome.name,
    arenaWidth: arena.width,
    arenaHeight: arena.height,
    arenaScale: arena.scale,
    heroSpawn: layout.heroSpawn,
    bossSpawn: layout.bossSpawn,
    secretAnchor: layout.secretAnchor,
    enhancementSchemaVersion: BOSS_ENHANCEMENT_SCHEMA_VERSION,
    enhancement,
    excelTbdHeld,
  };
}

export function checkAllStandardWavesDodgeClearance(maxBossAttackRadiusPx = 220) {
  const results = [];
  for (let w = 1; w <= 31; w++) {
    results.push(validateArenaAgainstBossEnvelope(w, maxBossAttackRadiusPx));
  }
  const failed = results.filter((r) => !r.ok);
  return {
    ok: failed.length === 0,
    checkedWaves: results.length,
    failedWaves: failed,
    minRemainingMarginPx: Math.min(...results.map((r) => r.remainingMarginPx)),
  };
}

export { verifyEnhancementSourceHash };
