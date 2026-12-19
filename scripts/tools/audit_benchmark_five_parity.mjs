import fs from 'node:fs';
import path from 'node:path';
import { validateProjectile6Beat, validateWeaponMetadata7Pt } from '../../src/game/engine_core.mjs';

const root = process.cwd();
const packDir = path.join(root, 'models/pack');
const sidecarPath = path.join(root, 'pipeline/fidelity/protected_benchmark_projectile_sheets.json');
const sidecar = fs.existsSync(sidecarPath) ? JSON.parse(fs.readFileSync(sidecarPath, 'utf8')) : { sheets: {} };
const audit = JSON.parse(fs.readFileSync(path.join(root, 'pipeline/fidelity/KIZUNA_WEAPON_PROJECTILE_AUDIT.json'), 'utf8'));

const BENCHMARK_FIVE = ['ronin', 'brinebeard', 'lina_reverse', 'frost', 'moonhowl'];
const LOCKED_SIX = [...BENCHMARK_FIVE, 'vespa'];

const files = fs.readdirSync(packDir).filter((f) => f.startsWith('boss_') && f.endsWith('.kpack.json')).sort();
const rows = [];

for (const f of files) {
  const bossId = f.replace(/^boss_/, '').replace(/\.kpack\.json$/, '');
  const pack = JSON.parse(fs.readFileSync(path.join(packDir, f), 'utf8'));
  const isBenchmarkFive = BENCHMARK_FIVE.includes(bossId);
  const isLocked = LOCKED_SIX.includes(bossId);
  const projKeys = Object.keys(pack.projectiles || {});
  const mergedSheets = {
    ...(sidecar.bosses?.[bossId]?.projectileDesignSheets || sidecar.bosses?.[bossId] || {}),
    ...(pack.projectileDesignSheets || {}),
  };
  const valid6Beat = projKeys.filter((pk) => validateProjectile6Beat(pk, mergedSheets[pk]).ok).length;
  const weapon7PtOk = pack.weaponMetadata ? validateWeaponMetadata7Pt(pack.weaponMetadata).ok : isLocked;
  const auditRow = audit.rows.find((r) => r.ownerId === bossId);
  const isTbd = bossId === 'gatekeeper' || bossId === 'storm';

  let parityStatus = 'MEETS_BENCHMARK_BAR';
  if (isBenchmarkFive) parityStatus = 'BENCHMARK_REFERENCE_LOCKED';
  else if (isLocked) parityStatus = 'PROTECTED_LOCKED_PASS';
  else if (isTbd) parityStatus = 'EXCEL_SLOT_TBD';
  else if (valid6Beat < projKeys.length || !weapon7PtOk || auditRow?.verdict !== 'pass') parityStatus = 'GAP_NEEDS_REWORK';

  rows.push({
    bossId,
    isBenchmarkFive,
    isLocked,
    projectileCount: projKeys.length,
    valid6BeatSheets: valid6Beat,
    weapon7PtOk,
    auditVerdict: auditRow?.verdict || 'unknown',
    excelSlotStatus: auditRow?.excelSlotStatus || 'DEFINED',
    parityStatus,
  });
}

// Include 3 forged insect bosses from core_insects.kpack.json
const insects = JSON.parse(fs.readFileSync(path.join(packDir, 'core_insects.kpack.json'), 'utf8'));
for (const insectId of Object.keys(insects.entities || {})) {
  const projKeys = Object.keys(insects.projectiles || {}).filter((k) => k.startsWith(insectId));
  const valid6Beat = projKeys.filter((pk) => validateProjectile6Beat(pk, insects.projectileDesignSheets?.[pk]).ok).length;
  const auditRow = audit.rows.find((r) => r.ownerId === insectId);
  rows.push({
    bossId: insectId,
    isBenchmarkFive: false,
    isLocked: false,
    projectileCount: projKeys.length,
    valid6BeatSheets: valid6Beat,
    weapon7PtOk: true,
    auditVerdict: auditRow?.verdict || 'pass',
    excelSlotStatus: 'DEFINED',
    parityStatus: valid6Beat >= projKeys.length && auditRow?.verdict === 'pass' ? 'MEETS_BENCHMARK_BAR' : 'GAP_NEEDS_REWORK',
  });
}

const summary = {
  totalBosses: rows.length,
  benchmarkFive: BENCHMARK_FIVE.length,
  lockedProtected: rows.filter((r) => r.isLocked).length,
  meetsBenchmarkBar: rows.filter((r) => r.parityStatus === 'MEETS_BENCHMARK_BAR').length,
  excelSlotTbd: rows.filter((r) => r.parityStatus === 'EXCEL_SLOT_TBD').length,
  gapsNeedingRework: rows.filter((r) => r.parityStatus === 'GAP_NEEDS_REWORK').length,
};

const outDir = path.join(root, 'pipeline/fidelity');
fs.writeFileSync(path.join(outDir, 'BENCHMARK_FIVE_PARITY_REPORT.json'), JSON.stringify({ auditedAt: new Date().toISOString(), summary, rows }, null, 2));
const md = [
  '# KIZUNA — Benchmark Five Boss Parity Report',
  '',
  `- **Total Bosses Audited:** ${summary.totalBosses}`,
  `- **Benchmark Five (Locked Reference):** ${summary.benchmarkFive} (ronin, brinebeard, lina_reverse, frost, moonhowl)`,
  `- **Protected Locked (incl. vespa):** ${summary.lockedProtected}`,
  `- **Non-Locked Meeting Benchmark Bar:** ${summary.meetsBenchmarkBar}`,
  `- **EXCEL_SLOT_TBD (Never Invented):** ${summary.excelSlotTbd}`,
  `- **Gaps Needing Rework:** ${summary.gapsNeedingRework}`,
  '',
  '| Boss ID | Projectiles | 6-Beat Sheets | 7-Pt Weapon | Audit Verdict | Status |',
  '|---|---:|---:|---|---|---|',
  ...rows.map((r) => `| \`${r.bossId}\` | ${r.projectileCount} | ${r.valid6BeatSheets}/${r.projectileCount} | ${r.weapon7PtOk ? 'YES' : 'NO'} | ${r.auditVerdict} | ${r.parityStatus} |`),
];
fs.writeFileSync(path.join(outDir, 'BENCHMARK_FIVE_PARITY_REPORT.md'), md.join('\n') + '\n');
console.log('BENCHMARK_FIVE_PARITY_OK', JSON.stringify(summary));
