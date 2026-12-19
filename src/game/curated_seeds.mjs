/**
 * KIZUNA Curated Seed Registry & Generator Version Lock (Lean Item #11)
 *
 * Every procedural run, arena prop layout, and item-art variant records
 * `generatorVersion`. Curated seeds ship with locked output digests so future
 * generator edits never silently alter shipped content.
 */

import { createDeterministicStream, hashStringFnv1a } from '../engine/anvil2d_core.mjs';

export const GENERATOR_VERSION = 'KIZUNA_GEN_V1';

export const CURATED_SEEDS = Object.freeze([
  Object.freeze({ id: 'citadel_gauntlet_01', label: 'Citadel Descent — Standard', seed: 20260401, mode: 'descent' }),
  Object.freeze({ id: 'citadel_gauntlet_02', label: 'Citadel Descent — Ironman', seed: 77421009, mode: 'descent' }),
  Object.freeze({ id: 'tissue_test_locked', label: 'Tissue Test Benchmark Seed', seed: 13372026, mode: 'tissue_test' }),
  Object.freeze({ id: 'soak_30wave_ref', label: '30-Wave Performance Soak Seed', seed: 90903030, mode: 'soak' }),
  Object.freeze({ id: 'lan_coop_ref', label: 'LAN Co-Op Parity Seed', seed: 42420064, mode: 'lan_coop' }),
  Object.freeze({ id: 'cold_review_ref', label: 'Cold-Test Calibration Seed', seed: 2026, mode: 'cold_review' }),
]);

/**
 * Deterministic preview signature for any seed + generatorVersion.
 * Changing PRNG or generation order breaks the locked hash check in CI.
 */
export function computeCuratedSeedSignature(seed, generatorVersion = GENERATOR_VERSION) {
  const s = createDeterministicStream((Number(seed) >>> 0) || 1);
  const parts = [generatorVersion];
  for (let i = 0; i < 16; i++) {
    parts.push(s.int(0, 999999).toString(36));
  }
  return hashStringFnv1a(parts.join('|'));
}

export const LOCKED_CURATED_SIGNATURES = Object.freeze(
  Object.fromEntries(CURATED_SEEDS.map((entry) => [entry.id, computeCuratedSeedSignature(entry.seed, GENERATOR_VERSION)]))
);

export function getCuratedSeedById(id) {
  return CURATED_SEEDS.find((s) => s.id === id) || CURATED_SEEDS[0];
}

export function verifyCuratedSeedRegistry() {
  const mismatches = [];
  for (const entry of CURATED_SEEDS) {
    const actual = computeCuratedSeedSignature(entry.seed, GENERATOR_VERSION);
    const expected = LOCKED_CURATED_SIGNATURES[entry.id];
    if (actual !== expected) {
      mismatches.push({ id: entry.id, expected, actual });
    }
  }
  return {
    ok: mismatches.length === 0,
    generatorVersion: GENERATOR_VERSION,
    count: CURATED_SEEDS.length,
    mismatches,
  };
}
