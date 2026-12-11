import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ROOT_DIR = process.cwd();
const HANDOFF_DIR = path.join(ROOT_DIR, 'kizuna-2-handoff');

const SYNC_DIRS = [
  'models/export',
  'models/source/frost',
  'models/source/lina',
  'assets/bosses',
  'assets/fixtures',
  'sandbox/debug',
];

const SYNC_FILES = [
  'pipeline/brinebeard_7_attacks_contracts.json',
  'pipeline/conductor_7_attacks_contracts.json',
  'pipeline/effect_polish_queue.json',
  'pipeline/frost_7_attacks_contracts.json',
  'pipeline/interrupted_task_chains.json',
  'pipeline/isoka_7_attacks_contracts.json',
  'pipeline/kizuna_complete_requirement_ledger.json',
  'pipeline/lina_7_attacks_contracts.json',
  'pipeline/lina_reverse_7_attacks_contracts.json',
  'pipeline/moonhowl_7_attacks_contracts.json',
  'pipeline/ronin_7_attacks_contracts.json',
  'pipeline/roster_body_production_queue.json',
  'pipeline/vespa_7_attacks_contracts.json',
  'pipeline/KIZUNA_PIPELINE_V3_PREMORTEM_AND_DESIGN_STANDARDS.md',
  'pipeline/KIZUNA_PIPELINE_V4_MODULAR_ENGINE_STANDARDS.md',
  'pipeline_quality_gates_v3.json',
  'pipeline_quality_gates_v4.json',
];

function copyIfChanged(src, dst) {
  if (!fs.existsSync(src)) return false;
  const srcBuf = fs.readFileSync(src);
  if (fs.existsSync(dst)) {
    const dstBuf = fs.readFileSync(dst);
    if (srcBuf.equals(dstBuf)) return false;
  }
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  fs.writeFileSync(dst, srcBuf);
  return true;
}

function syncDirRecursive(srcDir, dstDir) {
  if (!fs.existsSync(srcDir)) return 0;
  let updated = 0;
  for (const ent of fs.readdirSync(srcDir, { withFileTypes: true })) {
    const srcPath = path.join(srcDir, ent.name);
    const dstPath = path.join(dstDir, ent.name);
    if (ent.isDirectory()) {
      updated += syncDirRecursive(srcPath, dstPath);
    } else if (ent.isFile()) {
      if (copyIfChanged(srcPath, dstPath)) updated++;
    }
  }
  return updated;
}

function syncHandoffExportsToRoot() {
  let updated = 0;
  for (const relDir of SYNC_DIRS) {
    updated += syncDirRecursive(path.join(HANDOFF_DIR, relDir), path.join(ROOT_DIR, relDir));
  }
  for (const relFile of SYNC_FILES) {
    if (copyIfChanged(path.join(HANDOFF_DIR, relFile), path.join(ROOT_DIR, relFile))) {
      updated++;
    }
  }
  console.log(`Synced runtime exports from kizuna-2-handoff -> root (${updated} file(s) updated).`);
}

function main() {
  const args = process.argv.slice(2);
  if (args.length === 0) {
    console.error('Usage: node scripts/run-handoff.mjs <script.mjs> [...args] | --sync-exports');
    process.exit(1);
  }

  if (args[0] === '--sync-exports') {
    syncHandoffExportsToRoot();
    return;
  }

  const rawScript = args[0].replace(/^scripts\//, '');
  const scriptRel = path.posix.join('scripts', rawScript);
  const scriptAbs = path.join(HANDOFF_DIR, scriptRel);

  if (!fs.existsSync(scriptAbs)) {
    console.error(`Script not found: ${scriptAbs}`);
    process.exit(1);
  }

  execFileSync(process.execPath, [scriptRel, ...args.slice(1)], {
    cwd: HANDOFF_DIR,
    stdio: 'inherit',
  });
}

main();
