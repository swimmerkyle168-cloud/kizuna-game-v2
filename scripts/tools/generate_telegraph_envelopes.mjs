#!/usr/bin/env node
/**
 * KIZUNA CLI Tool: Auto-Telegraph Envelope Generator
 * Derives tight telegraph/hitbox bounds & alignment telemetry per boss attack slot
 * from canonical specs and calibrated physical socket envelopes.
 *
 * Usage:
 *   node scripts/tools/generate_telegraph_envelopes.mjs [--boss=wobble] [--out=dist/telegraph_envelopes.json] [--json]
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CANONICAL_BOSS_ATTACK_SPECS } from '../../src/game/boss_attack_catalog.mjs';
import {
  buildAuthoritativeAttackEnvelope,
  computeSpatialAlignmentMetrics,
  PROTECTED_BENCHMARK_BOSS_IDS,
} from '../../src/game/attack_spatial_contract.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..', '..');

function printHelp() {
  console.log(`Usage: node scripts/tools/generate_telegraph_envelopes.mjs [options]
  --boss=<id>    Filter to a single canonical boss ID (e.g., wobble, honeybear)
  --out=<file>   Write generated envelopes JSON to path
  --json         Print JSON output to stdout
  --help         Show this help message`);
}

export function generateTelegraphEnvelopes({ bossFilter = null } = {}) {
  const bosses = bossFilter
    ? Object.keys(CANONICAL_BOSS_ATTACK_SPECS).filter((b) => b === bossFilter)
    : Object.keys(CANONICAL_BOSS_ATTACK_SPECS);

  const entries = [];
  for (const bossId of bosses) {
    const slots = CANONICAL_BOSS_ATTACK_SPECS[bossId] || {};
    const isProtected = PROTECTED_BENCHMARK_BOSS_IDS.includes(bossId);
    for (const [attackId, spec] of Object.entries(slots)) {
      const peakEnv = buildAuthoritativeAttackEnvelope({
        bossId,
        attackId,
        originX: 500,
        originY: 340,
        aimAngle: 0,
        frameIdx: 8,
        totalFrames: 16,
        scale: 1.0,
        spec,
      });
      const metrics = computeSpatialAlignmentMetrics({
        bossId,
        attackId,
        originX: 500,
        originY: 340,
        aimAngle: 0,
        scale: 1.0,
        spec,
      });
      entries.push({
        bossId,
        attackId,
        name: spec.name,
        attackClass: spec.attackClass,
        protectedBenchmark: isProtected,
        maxReachPx: peakEnv.maxReachPx,
        telegraphShapes: peakEnv.telegraphShapes,
        peakCollisionShapes: peakEnv.collisionShapes,
        alignmentMetrics: metrics,
      });
    }
  }

  return {
    generatedAt: new Date().toISOString(),
    bossCount: bosses.length,
    slotCount: entries.length,
    entries,
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  if (args.includes('--help') || args.includes('-h')) {
    printHelp();
    process.exit(0);
  }
  const bossArg = args.find((a) => a.startsWith('--boss='));
  const bossFilter = bossArg ? bossArg.split('=')[1] : null;
  const outArg = args.find((a) => a.startsWith('--out='));
  const outPath = outArg ? path.resolve(ROOT, outArg.split('=')[1]) : null;
  const wantJson = args.includes('--json') || !outPath;

  const report = generateTelegraphEnvelopes({ bossFilter });
  if (outPath) {
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, JSON.stringify(report, null, 2));
  }
  if (wantJson) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(`Generated ${report.slotCount} telegraph envelopes across ${report.bossCount} bosses -> ${path.relative(ROOT, outPath)}`);
  }
}
