/**
 * KIZUNA STAGE-2 17-BOSS UNIFIED 3D SKELETAL REGISTRY (BESPOKE V2 REBUILD)
 */
import { STAGE2_WORST_PART1_REGISTRY } from './stage2_worst_drift_part1_3d.mjs';
import { STAGE2_WORST_PART2_REGISTRY } from './stage2_worst_drift_part2_3d.mjs';
import { STAGE2_REMAINING_PART1_REGISTRY } from './stage2_remaining_part1_3d.mjs';
import { STAGE2_REMAINING_PART2_REGISTRY } from './stage2_remaining_part2_3d.mjs';

// Preserve exact canonical 17-boss registry keys & ordering
export const STAGE2_3D_REGISTRY = {
  hollowwarden: STAGE2_WORST_PART1_REGISTRY.hollowwarden,
  honeybear: STAGE2_REMAINING_PART1_REGISTRY.honeybear,
  wobble: STAGE2_REMAINING_PART1_REGISTRY.wobble,
  librarian: STAGE2_REMAINING_PART1_REGISTRY.librarian,
  gargantua: STAGE2_WORST_PART1_REGISTRY.gargantua,
  dreadnot: STAGE2_WORST_PART2_REGISTRY.dreadnot,
  starweaver: STAGE2_REMAINING_PART2_REGISTRY.starweaver,
  bananqueen: STAGE2_WORST_PART1_REGISTRY.bananqueen,
  timeoracle: STAGE2_WORST_PART2_REGISTRY.timeoracle,
  sugarplum: STAGE2_REMAINING_PART1_REGISTRY.sugarplum,
  thorndjinn: STAGE2_WORST_PART2_REGISTRY.thorndjinn,
  leviathan: STAGE2_WORST_PART2_REGISTRY.leviathan,
  indie: STAGE2_REMAINING_PART2_REGISTRY.indie,
  sora: STAGE2_REMAINING_PART2_REGISTRY.sora,
  pip: STAGE2_WORST_PART1_REGISTRY.pip,
  pop: STAGE2_WORST_PART1_REGISTRY.pop,
  porkking: STAGE2_REMAINING_PART2_REGISTRY.porkking
};

export const STAGE2_BOSS_IDS = Object.keys(STAGE2_3D_REGISTRY);
