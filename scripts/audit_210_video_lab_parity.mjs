#!/usr/bin/env node
/**
 * KIZUNA — Full 210-Attack + Player/Drop Skill Deterministic Video-Lab Parity Audit (Wave 5)
 *
 * Runs every canonical boss attack (all 30 bosses x 7 slots = 210) plus the 8 base drop skills
 * and 36 fusion combinations through `AttackExecutionRecord` and `simulateAttackExecutionTrace`,
 * verifying:
 *   - TRAJECTORY_ERROR <= 2px
 *   - TRAIL_ALIGNMENT <= 1px
 *   - TELEGRAPH_COVERAGE >= 98%
 *   - FALSE_SAFE_DAMAGE === 0
 *   - IMPACT_TIMING_ERROR <= 1 tick
 *   - DUPLICATE_DAMAGE === 0
 *   - zero NaN / Infinity
 *   - material ASCII grammar assigned (non-generic)
 *   - scale strictly calibrated below Happi 72px for non-OHK projectiles
 */

import fs from 'node:fs';
import path from 'node:path';
import { CANONICAL_BOSS_ATTACK_SPECS } from '../src/game/boss_attack_catalog.mjs';
import {
  BASE_DROP_SKILLS_8,
  DROP_SKILL_COMBINATIONS_36,
  PLAYER_WEAPON_PROJECTILES,
} from '../src/game/player_projectiles_and_skills.mjs';
import {
  createAttackExecutionRecord,
  simulateAttackExecutionTrace,
  PARITY_GATES,
} from '../src/game/attack_execution_record.mjs';

const OUT_DIR = path.resolve('pipeline/video_lab');
const OUT_FILE = path.join(OUT_DIR, 'audit_210_parity.json');

function runOne(bossId, attackId, spec, seed = 1337, targetMode = 'intercept') {
  const rec = createAttackExecutionRecord({
    bossId,
    attackId,
    spec,
    seed,
    sourceX: 200,
    sourceY: 320,
    targetX: 460,
    targetY: 320,
  });
  const trace = simulateAttackExecutionTrace(rec, { targetMode });
  return {
    attackId: rec.ATTACK_ID,
    name: rec.NAME,
    bossId,
    slot: attackId,
    material: rec.MATERIAL_GRAMMAR,
    archetype: rec.MATERIAL_ARCHETYPE,
    targetingPolicy: rec.TARGETING_POLICY,
    aoeCausality: rec.AOE_CAUSALITY,
    scalePx: rec.PROJECTILE_SCALE.lengthPx,
    maxScalePx: rec.PROJECTILE_SCALE.maxLengthPx,
    ohk: Boolean(spec.ohk),
    referenceGame: rec.MATERIAL_REFERENCE_GAME,
    metrics: trace.metrics,
    rootCauses: rec.ROOT_CAUSES,
  };
}

const bossIds = Object.keys(CANONICAL_BOSS_ATTACK_SPECS);
const bossResults = [];
const materialCounts = {};
let maxTrajErr = 0;
let maxTrailErr = 0;
let minTeleCov = 100;
let totalFalseSafe = 0;
let totalDupDmg = 0;
let totalNaN = 0;

for (const bossId of bossIds) {
  const slots = CANONICAL_BOSS_ATTACK_SPECS[bossId] || {};
  for (const [slotId, spec] of Object.entries(slots)) {
    const res = runOne(bossId, slotId, spec, 1337, 'intercept');
    bossResults.push(res);
    materialCounts[res.material] = (materialCounts[res.material] || 0) + 1;
    maxTrajErr = Math.max(maxTrajErr, res.metrics.trajectoryErrorPx);
    maxTrailErr = Math.max(maxTrailErr, res.metrics.trailAlignmentErrorPx);
    minTeleCov = Math.min(minTeleCov, res.metrics.telegraphCoveragePct);
    totalFalseSafe += res.metrics.falseSafeDamageCount;
    totalDupDmg += res.metrics.duplicateDamageCount;
    if (res.metrics.hasNaN) totalNaN++;
  }
}

// Also audit dodge scenario on foundational trio + benchmark roster
const dodgeResults = [
  ['isoka', 'A01'], ['isoka', 'A05'], ['isoka', 'A06'],
  ['frost', 'A01'], ['frost', 'A05'], ['frost', 'A07'],
  ['ronin', 'A01'], ['ronin', 'A02'], ['ronin', 'A07'],
  ['brinebeard', 'A02'], ['wobble', 'A01'], ['honeybear', 'A01'],
].map(([b, s]) => runOne(b, s, CANONICAL_BOSS_ATTACK_SPECS[b][s], 2026, 'dodge'));

// Audit base 8 drop skills + 36 fusions + weapon projectiles
const playerSkillResults = [];
for (const [key, sk] of Object.entries(BASE_DROP_SKILLS_8 || {})) {
  playerSkillResults.push(runOne('player_drop', key, {
    id: key,
    name: sk.name || key,
    effectKind: sk.element || key.toLowerCase(),
    element: sk.element || key.toLowerCase(),
    rangePx: sk.range || 380,
    speed: sk.speed || 9,
    halfW: sk.radius || 14,
    dur: 56,
    lock: 10,
    fire: 18,
    dmgMult: sk.dmgMult || 1.0,
  }, 1337, 'intercept'));
}
for (const [key, combo] of Object.entries(DROP_SKILL_COMBINATIONS_36 || {})) {
  playerSkillResults.push(runOne('player_fusion', key, {
    id: key,
    name: combo.name || key,
    effectKind: `${combo.primary || ''}_${combo.secondary || ''}_${key}`.toLowerCase(),
    element: combo.element || combo.primary || 'fire',
    rangePx: 400,
    speed: 9.5,
    halfW: 15,
    dur: 58,
    lock: 10,
    fire: 18,
    dmgMult: combo.dmgMult || 1.35,
  }, 1337, 'intercept'));
}
for (const [key, wp] of Object.entries(PLAYER_WEAPON_PROJECTILES || {})) {
  playerSkillResults.push(runOne('player_weapon', key, {
    id: key,
    name: wp.name || key,
    effectKind: key.toLowerCase(),
    element: wp.element || 'physical',
    rangePx: wp.range || 320,
    speed: wp.speed || 10,
    halfW: wp.radius || 12,
    dur: 46,
    lock: 8,
    fire: 14,
    dmgMult: 1.0,
  }, 1337, 'intercept'));
}

const bossPassed = bossResults.filter((r) => r.metrics.gatesPassed).length;
const bossFailed = bossResults.filter((r) => !r.metrics.gatesPassed);
const playerPassed = playerSkillResults.filter((r) => r.metrics.gatesPassed).length;
const playerFailed = playerSkillResults.filter((r) => !r.metrics.gatesPassed);
const dodgePassed = dodgeResults.filter((r) => r.metrics.gatesPassed).length;

const report = {
  generatedAt: new Date().toISOString(),
  gates: PARITY_GATES,
  summary: {
    bossCount: bossIds.length,
    totalBossAttacks: bossResults.length,
    bossAttacksPassed: bossPassed,
    bossAttacksFailed: bossFailed.length,
    dodgeScenariosTotal: dodgeResults.length,
    dodgeScenariosPassed: dodgePassed,
    totalPlayerSkillsAudited: playerSkillResults.length,
    playerSkillsPassed: playerPassed,
    playerSkillsFailed: playerFailed.length,
    maxTrajectoryErrorPx: Number(maxTrajErr.toFixed(4)),
    maxTrailAlignmentErrorPx: Number(maxTrailErr.toFixed(4)),
    minTelegraphCoveragePct: Number(minTeleCov.toFixed(2)),
    totalFalseSafeDamage: totalFalseSafe,
    totalDuplicateDamage: totalDupDmg,
    totalNaN,
    materialCounts,
  },
  failedBossAttacks: bossFailed,
  failedPlayerSkills: playerFailed,
  dodgeResults,
  bossResults,
};

fs.mkdirSync(OUT_DIR, { recursive: true });
fs.writeFileSync(OUT_FILE, JSON.stringify(report, null, 2));

console.log(JSON.stringify(report.summary, null, 2));
if (bossFailed.length > 0 || playerFailed.length > 0 || dodgePassed < dodgeResults.length) {
  process.exitCode = 1;
}
