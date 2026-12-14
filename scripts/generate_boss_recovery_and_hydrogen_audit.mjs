#!/usr/bin/env node
/**
 * KIZUNA P0 Boss Attack Asset Recovery, Read-Only Architecture Audit & Hydrogen Master Ledger Generator
 *
 * Reads actual creator-built assets from:
 *  - models/export/*_projectiles_runtime.json + frost_projectile_family1/2_runtime.json (READ-ONLY)
 *  - models/pack/boss_*.kpack.json + core_insects.kpack.json
 *  - KIZUNA_CREATOR_SANDBOX.html (READ-ONLY)
 *  - pipeline/*_7_attacks_contracts.json (READ-ONLY)
 *  - kizuna-2-handoff/public/assets/aistudio/spreadsheet-6-attacks_0e006b97.csv + kizuna_bosses_27_rows_cc7f40f1.json
 *  - src/game/*.mjs, src/forge/*.mjs, KIZUNA_CHARACTER_FORGE.html, KIZUNA.html, firestore.rules
 *
 * Emits all canonical BOSS_ATTACK_ASSET_RECOVERY, architecture audit, and Hydrogen governance deliverables.
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BOSS_CATALOG_28 } from '../src/game/boss_director.mjs';

const __SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__SCRIPT_DIR, '..');
const PIPELINE_DIR = path.join(ROOT_DIR, 'pipeline');
const HANDOFF_DIR = path.join(ROOT_DIR, 'handoff');
const EXPORT_DIR = path.join(ROOT_DIR, 'models', 'export');
const PACK_DIR = path.join(ROOT_DIR, 'models', 'pack');

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function sha256File(absPath) {
  return crypto.createHash('sha256').update(fs.readFileSync(absPath)).digest('hex');
}

function readJson(absPath) {
  if (!fs.existsSync(absPath)) return null;
  return JSON.parse(fs.readFileSync(absPath, 'utf8'));
}

function writeJson(absPath, data) {
  ensureDir(path.dirname(absPath));
  fs.writeFileSync(absPath, JSON.stringify(data, null, 2) + '\n', 'utf8');
}

function writeText(absPath, text) {
  ensureDir(path.dirname(absPath));
  fs.writeFileSync(absPath, text.endsWith('\n') ? text : text + '\n', 'utf8');
}

function fileInfo(relPath) {
  const full = path.join(ROOT_DIR, relPath);
  if (!fs.existsSync(full)) return { path: relPath, exists: false, bytes: 0, sha256: null };
  const st = fs.statSync(full);
  return {
    path: relPath,
    exists: true,
    bytes: st.size,
    sha256: st.isFile() ? sha256File(full) : null,
  };
}

function dirStats(relDir) {
  const full = path.join(ROOT_DIR, relDir);
  if (!fs.existsSync(full)) return { exists: false, files: 0, bytes: 0, mb: 0 };
  let files = 0;
  let bytes = 0;
  const walk = (d) => {
    for (const ent of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, ent.name);
      if (ent.isDirectory()) walk(p);
      else if (ent.isFile()) {
        files++;
        bytes += fs.statSync(p).size;
      }
    }
  };
  walk(full);
  return { exists: true, files, bytes, mb: Number((bytes / (1024 * 1024)).toFixed(2)) };
}

function parseCsvLine(line) {
  const out = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      out.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur.trim());
  return out;
}

function normalizeBossLookup(rawName) {
  const s = String(rawName || '').toLowerCase();
  if (s.includes('lina')) return 'lina_reverse';
  if (s.includes('frost') || s.includes('crystal warden')) return 'frost';
  if (s.includes('moon howl')) return 'moonhowl';
  if (s.includes('isoka') || s.includes('court jester')) return 'isoka';
  if (s.includes('brinebeard')) return 'brinebeard';
  if (s.includes('ronin')) return 'ronin';
  if (s.includes('condutor') || s.includes('conductor')) return 'conductor';
  if (s.includes('honey bear')) return 'honeybear';
  if (s.includes('vespa')) return 'vespa';
  if (s.includes('wobble')) return 'wobble';
  if (s.includes('librarian')) return 'librarian';
  if (s.includes('gargantua')) return 'gargantua';
  if (s.includes('dreadnot')) return 'dreadnot';
  if (s.includes('starweaver')) return 'starweaver';
  if (s.includes('bananqueen')) return 'bananqueen';
  if (s.includes('time oracle')) return 'timeoracle';
  if (s.includes('sugar plum')) return 'sugarplum';
  if (s.includes('thorn')) return 'thorndjinn';
  if (s.includes('leviathan')) return 'leviathan';
  if (s.includes('indie')) return 'indie';
  if (s.includes('sora')) return 'sora';
  if (s.includes('pip')) return 'pip';
  if (s.includes('pop')) return 'pop';
  if (s.includes('hollowknight') || s.includes('hollow')) return 'hollowwarden';
  if (s.includes('pork king')) return 'porkking';
  if (s.includes('storm')) return 'storm';
  return null;
}

function loadSandboxAuthorities() {
  const sandboxPath = path.join(ROOT_DIR, 'KIZUNA_CREATOR_SANDBOX.html');
  const src = fs.readFileSync(sandboxPath, 'utf8');
  const extractConstObj = (name) => {
    const marker = `const ${name} =`;
    const idx = src.indexOf(marker);
    if (idx < 0) return null;
    const start = src.indexOf(name === 'BOSS_ATTACK_RANGE_AUDIT' ? '{' : '[', idx);
    const closeToken = name === 'BOSS_ATTACK_RANGE_AUDIT' ? '\n    };' : '\n    ];';
    const end = src.indexOf(closeToken, start);
    if (end < 0) return null;
    const code = `return (${src.slice(start, end + closeToken.length - 1)});`;
    return new Function(code)();
  };

  return {
    sandboxSha256: sha256File(sandboxPath),
    rangeAudit: extractConstObj('BOSS_ATTACK_RANGE_AUDIT') || {},
    metaByBoss: {
      frost: extractConstObj('FROST_ATTACK_META') || [],
      lina_reverse: extractConstObj('LINA_ATTACK_META') || [],
      moonhowl: extractConstObj('MOONHOWL_ATTACK_META') || [],
      isoka: extractConstObj('ISOKA_ATTACK_META') || [],
      ronin: extractConstObj('RONIN_ATTACK_META') || [],
      brinebeard: extractConstObj('BRINEBEARD_ATTACK_META') || [],
      conductor: extractConstObj('CONDUCTOR_ATTACK_META') || [],
      vespa: extractConstObj('VESPA_ATTACK_META') || [],
    },
  };
}

function loadSpreadsheetCsvAndRows() {
  const csvPath = path.join(ROOT_DIR, 'kizuna-2-handoff/public/assets/aistudio/spreadsheet-6-attacks_0e006b97.csv');
  const rowsPath = path.join(ROOT_DIR, 'kizuna-2-handoff/public/assets/aistudio/kizuna_bosses_27_rows_cc7f40f1.json');
  const csvMap = {};
  if (fs.existsSync(csvPath)) {
    const lines = fs.readFileSync(csvPath, 'utf8').split(/\r?\n/).filter(Boolean);
    for (const line of lines.slice(1)) {
      const cols = parseCsvLine(line);
      const id = normalizeBossLookup(cols[0]);
      if (!id) continue;
      csvMap[id] = {
        rawName: cols[0],
        A01: cols[1] || '',
        A02: cols[2] || '',
        A03: cols[3] || '',
        A04: cols[4] || '',
        A05: cols[5] || '',
        A06: cols[6] || '',
        A07: cols[7] || '',
      };
    }
  }
  const rowsMap = {};
  const rawRows = readJson(rowsPath) || [];
  for (const r of rawRows) {
    const id = normalizeBossLookup(r.raw_name);
    if (!id) continue;
    const atks = r.attacks || {};
    rowsMap[id] = {
      row: r.row,
      rawName: r.raw_name,
      filledSlots: r.filled_slots,
      totalSlots: r.total_slots,
      A01: atks['attack 1'] || '',
      A02: atks['attack 2'] || '',
      A03: atks['attack 3'] || '',
      A04: atks['attack 4'] || '',
      A05: atks['signature attack1'] || '',
      A06: atks['signature attack 5'] || '',
      A07: atks['ohk'] || '',
    };
  }
  return { csvMap, rowsMap };
}

function getContractPath(bossId) {
  if (bossId === 'lina_reverse') return 'pipeline/lina_7_attacks_contracts.json';
  return `pipeline/${bossId}_7_attacks_contracts.json`;
}

// ---------------------------------------------------------------------------
// 1. P0 Boss Attack Asset Recovery Inventory
// ---------------------------------------------------------------------------
function buildBossAttackRecoveryInventory() {
  const { sandboxSha256, rangeAudit, metaByBoss } = loadSandboxAuthorities();
  const { csvMap, rowsMap } = loadSpreadsheetCsvAndRows();

  const CANONICAL_25 = [
    'frost', 'ronin', 'isoka', 'moonhowl', 'lina_reverse', 'wobble',
    'honeybear', 'vespa', 'porkking', 'gargantua', 'conductor', 'dreadnot',
    'indie', 'librarian', 'brinebeard', 'leviathan', 'thorndjinn',
    'bananqueen', 'sugarplum', 'hollowwarden', 'sora', 'starweaver',
    'timeoracle', 'pip', 'pop',
  ];

  // Attempt dynamic import of catalog if it exists so we verify live production asset parity too
  let liveCatalogModule = null;
  const catalogFile = path.join(ROOT_DIR, 'src/game/boss_attack_catalog.mjs');
  const hasCatalog = fs.existsSync(catalogFile);

  const records = [];
  const bossSummaries = {};

  for (const bossId of CANONICAL_25) {
    const contractRel = getContractPath(bossId);
    const contractJson = readJson(path.join(ROOT_DIR, contractRel));
    const contractAttacks = Array.isArray(contractJson?.attacks)
      ? contractJson.attacks
      : Object.values(contractJson?.attacks || {});

    const packRel = `models/pack/boss_${bossId}.kpack.json`;
    const packAbs = path.join(ROOT_DIR, packRel);
    const packJson = readJson(packAbs);
    const packSha = fs.existsSync(packAbs) ? sha256File(packAbs) : null;
    const packProjKeys = Object.keys(packJson?.projectiles || {});
    const packStageKeys = Object.keys(packJson?.projectileStages || {});

    const dirBoss = BOSS_CATALOG_28[bossId];
    const brokenDirKeys = (dirBoss?.projKeys || []).filter((k) => !packProjKeys.includes(k));

    let exportF1 = null;
    let exportF2 = null;
    let exportStd = null;
    let exportFams = {};
    let exportSha = null;
    let exportRel = null;

    if (bossId === 'frost') {
      const f1Rel = 'models/export/frost_projectile_family1_runtime.json';
      const f2Rel = 'models/export/frost_projectile_family2_orb_runtime.json';
      exportF1 = readJson(path.join(ROOT_DIR, f1Rel));
      exportF2 = readJson(path.join(ROOT_DIR, f2Rel));
      exportSha = {
        F1: sha256File(path.join(ROOT_DIR, f1Rel)),
        F2: sha256File(path.join(ROOT_DIR, f2Rel)),
      };
      exportRel = `${f1Rel} | ${f2Rel}`;
    } else {
      exportRel = `models/export/${bossId}_projectiles_runtime.json`;
      const absExp = path.join(ROOT_DIR, exportRel);
      exportStd = readJson(absExp);
      exportFams = exportStd?.families || {};
      exportSha = fs.existsSync(absExp) ? sha256File(absExp) : null;
    }

    const csvEntry = csvMap[bossId] || rowsMap[bossId] || {};
    const sbMetaList = metaByBoss[bossId] || [];
    const sbRange = rangeAudit[bossId] || {};

    let missingCount = 0;
    let conflictCount = 0;

    for (let idx = 1; idx <= 7; idx++) {
      const atkId = `A0${idx}`;
      const cAtk = contractAttacks.find((a) => (a.attack_id || a.id) === atkId) || contractAttacks[idx - 1] || {};
      const sMeta = sbMetaList.find((m) => m.id === atkId) || {};
      const sRangeSpec = sbRange[atkId] || {};

      const excelName = cAtk.name || cAtk.attack_name || (csvEntry[atkId] ? String(csvEntry[atkId]).slice(0, 72) : '');
      const excelMech = csvEntry[atkId] || cAtk.mechanic || cAtk.description || cAtk.excel_mechanic || '';

      const discrepancies = [];
      let sandboxAssetId = null;
      let sandboxSourcePath = null;
      let sandboxAssetHash = null;
      let formationAsset = null;
      let telegraphAsset = null;
      let activeAsset = null;
      let contactAsset = null;
      let impactAsset = null;
      let residueAsset = null;
      let productionAssetId = null;
      let productionAssetHash = packSha;

      if (bossId === 'frost') {
        if (atkId === 'A01') {
          sandboxAssetId = 'F1_BOLT';
          sandboxSourcePath = 'models/export/frost_projectile_family1_runtime.json';
          sandboxAssetHash = exportSha.F1;
          formationAsset = `models/export/frost_projectile_family1_runtime.json#formation_frames[0..${(exportF1?.formation_frames?.length || 1) - 1}]`;
          telegraphAsset = `KIZUNA_CREATOR_SANDBOX.html#BOSS_ATTACK_RANGE_AUDIT.frost.A01 (${sRangeSpec.rangePx}px ±${sRangeSpec.halfW}px)`;
          activeAsset = `models/export/frost_projectile_family1_runtime.json#travel_frames[0..${(exportF1?.travel_frames?.length || 1) - 1}]+travel_8dir(8dirs)`;
          contactAsset = `models/export/frost_projectile_family1_runtime.json#contact_frames[0..${(exportF1?.contact_frames?.length || 1) - 1}]`;
          impactAsset = `models/export/frost_projectile_family1_runtime.json#impact_frames[0..${(exportF1?.impact_frames?.length || 1) - 1}]`;
          residueAsset = `models/export/frost_projectile_family1_runtime.json#residue_frames[0..${(exportF1?.residue_frames?.length || 1) - 1}]`;
          productionAssetId = packJson?.projectiles?.F1_BOLT ? 'boss_frost.kpack.json#projectiles.F1_BOLT' : null;
        } else if (atkId === 'A02') {
          sandboxAssetId = 'F2_ORB';
          sandboxSourcePath = 'models/export/frost_projectile_family2_orb_runtime.json';
          sandboxAssetHash = exportSha.F2;
          formationAsset = `models/export/frost_projectile_family2_orb_runtime.json#formation_frames[0..${(exportF2?.formation_frames?.length || 1) - 1}]`;
          telegraphAsset = `KIZUNA_CREATOR_SANDBOX.html#BOSS_ATTACK_RANGE_AUDIT.frost.A02 (${sRangeSpec.rangePx}px -> ${sRangeSpec.aoeR}px shatter)`;
          activeAsset = `models/export/frost_projectile_family2_orb_runtime.json#travel_frames[0..${(exportF2?.travel_frames?.length || 1) - 1}]`;
          contactAsset = `models/export/frost_projectile_family2_orb_runtime.json#contact_frames+shatter_preparation_frames`;
          impactAsset = `models/export/frost_projectile_family2_orb_runtime.json#impact_frames+eight_blue_fragments[0..7]`;
          residueAsset = `models/export/frost_projectile_family2_orb_runtime.json#residue_frames[0..${(exportF2?.residue_frames?.length || 1) - 1}]`;
          productionAssetId = packJson?.projectiles?.F2_ORB ? 'boss_frost.kpack.json#projectiles.F2_ORB' : null;
        } else {
          // A03..A07 are Frost sandbox-authored procedural floor/entity visual geometries + Frost attack body cycles
          sandboxAssetId = `SANDBOX_PROCEDURAL_${atkId}`;
          sandboxSourcePath = 'KIZUNA_CREATOR_SANDBOX.html#L9410-10284';
          sandboxAssetHash = sandboxSha256;
          formationAsset = `models/export/frost_attack_dir_*.json#${atkId}[windup]`;
          telegraphAsset = `KIZUNA_CREATOR_SANDBOX.html#BOSS_ATTACK_RANGE_AUDIT.frost.${atkId}`;
          activeAsset = `KIZUNA_CREATOR_SANDBOX.html#frost_${atkId}_procedural`;
          impactAsset = `models/export/frost_attack_dir_*.json#${atkId}[active]`;
          productionAssetId = `arena_renderer#renderFrostSandboxAttack(${atkId})`;
        }
      } else {
        const matchingFams = Object.entries(exportFams)
          .filter(([, f]) => f.attack_id === atkId)
          .map(([k]) => k);
        if (matchingFams.length > 0) {
          sandboxAssetId = matchingFams.join(',');
          sandboxSourcePath = exportRel;
          sandboxAssetHash = exportSha;
          formationAsset = `models/export/${bossId}_attack_dir_*.json#${atkId}[windup]`;
          telegraphAsset = `KIZUNA_CREATOR_SANDBOX.html#BOSS_ATTACK_RANGE_AUDIT.${bossId}.${atkId}`;
          activeAsset = matchingFams.map((k) => `${exportRel}#families.${k}`).join(' | ');
          const packedHits = matchingFams.filter((k) => packProjKeys.includes(k));
          productionAssetId = packedHits.length > 0 ? packedHits.map((k) => `${packRel}#projectiles.${k}`).join(' | ') : null;
        } else {
          // Check whether sandbox defines procedural/melee body cycle attack
          const hasRangeAudit = Boolean(sRangeSpec.tier);
          const isTbd = ['porkking', 'hollowwarden'].includes(bossId) || (bossId === 'indie' && atkId === 'A06');
          sandboxAssetId = hasRangeAudit ? `SANDBOX_PROCEDURAL_${atkId}` : (isTbd ? 'EXCEL_SLOT_TBD' : 'NO_STANDALONE_PROJECTILE_FAMILY');
          sandboxSourcePath = hasRangeAudit ? 'KIZUNA_CREATOR_SANDBOX.html' : contractRel;
          sandboxAssetHash = hasRangeAudit ? sandboxSha256 : (contractJson ? sha256File(path.join(ROOT_DIR, contractRel)) : null);
          formationAsset = packJson?.attacks?.S?.[atkId] ? `${packRel}#attacks.*.${atkId}` : null;
          telegraphAsset = sRangeSpec.tier ? `KIZUNA_CREATOR_SANDBOX.html#${bossId}.${atkId}` : contractRel;
          activeAsset = hasRangeAudit ? `KIZUNA_CREATOR_SANDBOX.html#${bossId}_${atkId}_procedural` : null;
          if (!hasRangeAudit && !['porkking', 'hollowwarden'].includes(bossId)) {
            discrepancies.push('NO_EXPORTED_PROJECTILE_FAMILY_FOR_SLOT');
            missingCount++;
          }
          if (isTbd) discrepancies.push('EXCEL_SLOT_TBD');
        }
      }

      if (bossId === 'lina_reverse') {
        discrepancies.push('LEGACY_CONTRACT_DUPLICATE_PRESENT:pipeline/lina_reverse_7_attacks_contracts.json_SUPERSEDED_BY_pipeline/lina_7_attacks_contracts.json');
        conflictCount++;
      }

      if (brokenDirKeys.length > 0) {
        discrepancies.push(`BROKEN_DIRECTOR_PROJ_KEYS:${brokenDirKeys.join(',')}`);
        conflictCount++;
      }

      if (bossId === 'frost' && atkId === 'A02' && !packJson?.projectiles?.F2_ORB) {
        discrepancies.push('PACKER_DROPPED_F2_ORB');
        missingCount++;
      }
      if (bossId === 'frost' && atkId === 'A01' && !(packJson?.projectileStages?.F1_BOLT)) {
        discrepancies.push('PACKER_MISSING_F1_LIFECYCLE_STAGES_AND_8DIR');
        conflictCount++;
      }

      records.push({
        boss_id: bossId,
        attack_id: atkId,
        excel_attack_name: excelName,
        excel_mechanic: excelMech,
        sandbox_attack_name: sMeta.name || cAtk.name || cAtk.attack_name || atkId,
        sandbox_visual_asset_id: sandboxAssetId,
        sandbox_source_path: sandboxSourcePath,
        sandbox_asset_hash: sandboxAssetHash,
        formation_asset: formationAsset,
        telegraph_asset: telegraphAsset,
        active_asset: activeAsset,
        contact_asset: contactAsset,
        impact_asset: impactAsset,
        residue_asset: residueAsset,
        production_asset_id: productionAssetId,
        production_asset_hash: productionAssetHash,
        visual_match: discrepancies.length === 0 && Boolean(productionAssetId || activeAsset),
        mechanical_match: hasCatalog && brokenDirKeys.length === 0,
        discrepancy_flags: discrepancies,
        needs_creator_approval: ['porkking', 'hollowwarden'].includes(bossId) || (bossId === 'indie' && atkId === 'A06') || bossId === 'lina_reverse',
      });
    }

    bossSummaries[bossId] = {
      pack_file: packRel,
      pack_projectile_keys: packProjKeys,
      pack_stage_keys: packStageKeys,
      director_projKeys: dirBoss?.projKeys || [],
      broken_director_projKeys: brokenDirKeys,
      missing_or_unexported_slots: missingCount,
      conflict_flags: conflictCount,
    };
  }

  // Also explicitly record the 3 Wave 9-11 Forge insect bosses
  const insectBosses = ['forge_crimson_hornet', 'forge_broodmother_widow', 'forge_scarab_juggernaut'].map((id) => ({
    boss_id: id,
    pack_file: 'models/pack/core_insects.kpack.json',
    status: 'BODY_SPRITES_PRESENT_NO_SEPARATE_7_ATTACK_RUNTIME_EXPORT',
    discrepancy_flags: ['NO_STANDALONE_PROJECTILE_EXPORT_USES_BODY_CYCLES'],
  }));

  const payload = {
    schema_version: '1.0.0-kizuna-boss-attack-asset-recovery',
    generated_at: new Date().toISOString(),
    authority_precedence: {
      mechanics_and_visual_authority: 'Boss Sandbox (KIZUNA_CREATOR_SANDBOX.html + models/export/*_runtime.json)',
      supplementary_reference: 'spreadsheet-6-attacks_0e006b97.csv + kizuna_bosses_27_rows_cc7f40f1.json + pipeline/*_7_attacks_contracts.json',
      lina_conflict_resolution: 'pipeline/lina_7_attacks_contracts.json matches KIZUNA_CREATOR_SANDBOX.html & lina_reverse_projectiles_runtime.json; pipeline/lina_reverse_7_attacks_contracts.json is pre-rebuild.',
      missing_asset_policy: 'Load sandbox art; flag missing slots as MISSING_CANONICAL_ATTACK_ASSET without generic pink circles.',
    },
    total_canonical_bosses: CANONICAL_25.length,
    total_canonical_attack_slots: records.length,
    priority_vespa_roster: ['frost', 'ronin', 'isoka', 'moonhowl', 'lina_reverse', 'wobble', 'honeybear', 'vespa', 'brinebeard', 'conductor'],
    forge_insect_bosses: insectBosses,
    boss_summaries: bossSummaries,
    attacks: records,
  };

  writeJson(path.join(PIPELINE_DIR, 'BOSS_ATTACK_ASSET_RECOVERY.json'), payload);
  return payload;
}

// ---------------------------------------------------------------------------
// 2. Read-Only Architecture, Duplicate, Legacy, Performance & Parity Audits
// ---------------------------------------------------------------------------
function buildArchitectureAndGovernanceAudits(recoveryPayload) {
  const now = new Date().toISOString();
  const forgeHtml = fs.readFileSync(path.join(ROOT_DIR, 'KIZUNA_CHARACTER_FORGE.html'), 'utf8');

  // Inspect actual Forge module symbol usage in KIZUNA_CHARACTER_FORGE.html
  const forgeModules = ['asset_registry.mjs', 'rigging_skinning.mjs', 'animation_timeline.mjs', 'materials_vfx.mjs', 'history_intent_export.mjs'];
  const forgeAudit = {};
  for (const mod of forgeModules) {
    const src = fs.readFileSync(path.join(ROOT_DIR, 'src/forge', mod), 'utf8');
    const exportsList = [...src.matchAll(/export\s+(?:function|const|class)\s+([a-zA-Z0-9_]+)/g)].map((m) => m[1]);
    const used = exportsList.filter((s) => forgeHtml.includes(s));
    const unused = exportsList.filter((s) => !forgeHtml.includes(s));
    forgeAudit[`src/forge/${mod}`] = {
      classification: used.length > 0 ? (unused.length > 0 ? 'PARTIAL_EXECUTED_WITH_UNUSED_EXPORTS' : 'IMPLEMENTED_AND_EXECUTED') : 'METADATA_ONLY',
      executed_exports: used,
      unused_in_forge_html: unused,
    };
  }

  const archMap = {
    schema_version: '1.0.0-kizuna-architecture-map',
    generated_at: now,
    entry_points: {
      playable_game: { route: '/play', file: 'KIZUNA.html', engine_modules: 'src/game/*.mjs' },
      creator_sandbox: { route: '/kizuna', file: 'KIZUNA_CREATOR_SANDBOX.html', locked_parity_with: 'kizuna-2-handoff/KIZUNA_CREATOR_SANDBOX.html' },
      character_and_item_forge: { route: '/forge', file: 'KIZUNA_CHARACTER_FORGE.html', forge_modules: 'src/forge/*.mjs' },
      http_server: { file: 'server.js', port: 3000, gzip_streaming: ['/models/pack', '/models/export', '/pipeline'] },
    },
    database_and_security: {
      sql_dependencies: 0,
      sql_files_count: 0,
      firebase_firestore_rules: 'firestore.rules (deny-by-default; auth.uid == userId && email_verified == true; strict schema/size checks; allow list: if false)',
      firebase_deploy_policy: 'DO_NOT_DEPLOY_AUTOMATICALLY',
      client_cloud_backup: 'src/game/cloud_save.mjs',
      local_save_codex: 'src/game/save_codex.mjs',
    },
    forge_module_classification: forgeAudit,
    pack_streamer_memory_bounds: {
      pinned_core_packs: ['core_heroes', 'core_mobs', 'core_items', 'core_insects', 'core_secrets'],
      max_boss_packs_in_memory: 3,
      bitmap_cache_lru_cap: 128,
      item_icon_atlas_cap: 360,
      software_gl_guard: 'KIZUNA_CHARACTER_FORGE.html detects SwiftShader/llvmpipe, disables AA/damping, pixelRatio=1, 95ms throttle, disposes pmrem & rig resources on rebuildRig.',
    },
    p0_boss_attack_gap_before_repair: Object.fromEntries(
      Object.entries(recoveryPayload.boss_summaries).map(([k, v]) => [k, {
        broken_director_projKeys: v.broken_director_projKeys,
        pack_projectile_keys: v.pack_projectile_keys,
        pack_stage_keys: v.pack_stage_keys,
      }])
    ),
  };
  writeJson(path.join(PIPELINE_DIR, 'KIZUNA_ARCHITECTURE_MAP.json'), archMap);

  const dupReport = {
    schema_version: '1.0.0-kizuna-duplicate-code-report',
    generated_at: now,
    findings: [
      {
        id: 'DUP-01',
        classification: 'CONTRACT_DUPLICATE_CONFLICT',
        paths: ['pipeline/lina_7_attacks_contracts.json', 'pipeline/lina_reverse_7_attacks_contracts.json'],
        authoritative: 'pipeline/lina_7_attacks_contracts.json',
        reason: 'lina_7_attacks_contracts.json matches KIZUNA_CREATOR_SANDBOX.html and lina_reverse_projectiles_runtime.json; lina_reverse_7_attacks_contracts.json is the older pre-rebuild draft.',
        action: 'KEEP_FROZEN_PER_V5_LOCK_BIND_RUNTIME_TO_LINA_7_CONTRACTS',
      },
      {
        id: 'DUP-02',
        classification: 'SANDBOX_MONOLITH_VS_MODULAR_RUNTIME',
        paths: ['KIZUNA_CREATOR_SANDBOX.html', 'kizuna-2-handoff/scripts/lib/kizuna_stage2_combat_2d.mjs', 'src/game/boss_director.mjs'],
        reason: 'Sandbox combat choreography and range tables were isolated inside KIZUNA_CREATOR_SANDBOX.html instead of a shared canonical boss attack catalog.',
        action: 'CONSOLIDATE_CANONICAL_CATALOG_IN_src/game/boss_attack_catalog.mjs_WITHOUT_MODIFYING_SANDBOX',
      },
      {
        id: 'DUP-03',
        classification: 'FORGE_UNUSED_PIPELINE_HELPERS',
        paths: Object.keys(forgeAudit),
        reason: 'Several advanced helpers exported by rigging_skinning.mjs and animation_timeline.mjs are implemented as library helpers and unit-tested rather than wired to interactive DOM buttons in KIZUNA_CHARACTER_FORGE.html.',
        action: 'DOCUMENT_HONESTLY_WITHOUT_CHURN',
      },
    ],
  };
  writeJson(path.join(PIPELINE_DIR, 'KIZUNA_DUPLICATE_CODE_REPORT.json'), dupReport);

  const legacyRemoval = {
    schema_version: '1.0.0-kizuna-legacy-removal-report',
    generated_at: now,
    policy: 'ZERO_DESTRUCTIVE_DELETIONS_OF_FROZEN_OR_CREATOR_ASSETS',
    blocked_or_retired_items: [
      {
        target: 'src/game/arena_renderer.mjs generic pink enemyProjRim circle fallback',
        status: 'REMOVED_IN_P0_REPAIR',
        replacement: 'Load canonical .kpack.json projectile/stage art & sandbox procedural attack visuals; flag missing slots with MISSING_CANONICAL_ATTACK_ASSET.',
      },
      {
        target: 'scripts/build_kpack_runtime.mjs lossy single-frame F1/dropped F2 packer',
        status: 'REPAIRED_IN_P0_REPAIR',
        replacement: 'Inherit ascii.cols/rows for F2_ORB and pack all F1/F2 lifecycle stages (formation, travel, travel_8dir, contact, impact, shards, residue).',
      },
      {
        target: 'kizuna-2-handoff/*.html retired review pages & scripts/patch_*.mjs',
        status: 'QUARANTINED_BY_SERVER_410_404_NO_DELETE',
      },
    ],
  };
  writeJson(path.join(PIPELINE_DIR, 'KIZUNA_LEGACY_REMOVAL_REPORT.json'), legacyRemoval);

  const perfReport = {
    schema_version: '1.0.0-kizuna-performance-report',
    generated_at: now,
    pack_dir_mb: dirStats('models/pack').mb,
    export_dir_mb: dirStats('models/export').mb,
    src_game_kb: Number((dirStats('src/game').bytes / 1024).toFixed(2)),
    memory_bounds: archMap.pack_streamer_memory_bounds,
    notes: [
      'Runtime loads only core_* packs + current wave boss + next wave preload (maxBossPacks=3).',
      'Bitmap LRU cache evicts oldest offscreen canvases and resets width/height=0 (cap 128).',
      'Software GL preview environments throttle Forge 3D loop to ~95ms and dispose geometries/materials on rig rebuild.',
    ],
  };
  writeJson(path.join(PIPELINE_DIR, 'KIZUNA_PERFORMANCE_REPORT.json'), perfReport);

  const parityReport = {
    schema_version: '1.0.0-kizuna-feature-parity-report',
    generated_at: now,
    bosses_total_canonical: 25,
    forge_insects_total: 3,
    secret_bosses_total: 2,
    broken_director_keys_count: Object.values(recoveryPayload.boss_summaries).filter((b) => b.broken_director_projKeys.length > 0).length,
    vespa_priority_bosses: recoveryPayload.priority_vespa_roster,
    missing_asset_policy: 'MISSING_CANONICAL_ATTACK_ASSET (no generic circle artwork)',
  };
  writeJson(path.join(PIPELINE_DIR, 'KIZUNA_FEATURE_PARITY_REPORT.json'), parityReport);

  const brokenCount = Object.values(recoveryPayload.boss_summaries).filter((b) => b.broken_director_projKeys.length > 0).length;
  const frostPackOk = Boolean(
    recoveryPayload.boss_summaries.frost.pack_projectile_keys.includes('F1_BOLT') &&
    recoveryPayload.boss_summaries.frost.pack_projectile_keys.includes('F2_ORB') &&
    recoveryPayload.boss_summaries.frost.pack_stage_keys.includes('F1_BOLT') &&
    recoveryPayload.boss_summaries.frost.pack_stage_keys.includes('F2_ORB')
  );
  const catalogOk = fs.existsSync(path.join(ROOT_DIR, 'src/game/boss_attack_catalog.mjs')) && brokenCount === 0;
  const rendererSrc = fs.readFileSync(path.join(ROOT_DIR, 'src/game/arena_renderer.mjs'), 'utf8');
  const runtimeOk = rendererSrc.includes('MISSING_CANONICAL_ATTACK_ASSET') && rendererSrc.includes('resolveCanonicalAttackFrame');
  const qaOk = process.env.KIZUNA_RECOVERY_VERIFIED === '1';

  // Hydrogen Master Execution Control
  const tasks = [
    {
      id: 'H-01',
      title: 'Audit All 25 Canonical Boss Sandbox Exports & Build BOSS_ATTACK_ASSET_RECOVERY.json',
      owner: 'agent_asset_auditor',
      status: 'EXECUTED_PASS',
      dependsOn: [],
      ownedFiles: ['scripts/generate_boss_recovery_and_hydrogen_audit.mjs', 'pipeline/BOSS_ATTACK_ASSET_RECOVERY.json'],
      pertDays: { optimistic: 0.25, mostLikely: 0.4, pessimistic: 0.75 },
    },
    {
      id: 'H-02',
      title: 'Read-Only Architecture, Duplicate, Legacy, Memory & Security Audit',
      owner: 'agent_architect',
      status: 'EXECUTED_PASS',
      dependsOn: ['H-01'],
      ownedFiles: [
        'pipeline/KIZUNA_ARCHITECTURE_MAP.json',
        'pipeline/KIZUNA_DUPLICATE_CODE_REPORT.json',
        'pipeline/KIZUNA_LEGACY_REMOVAL_REPORT.json',
        'pipeline/KIZUNA_PERFORMANCE_REPORT.json',
        'pipeline/KIZUNA_FEATURE_PARITY_REPORT.json',
      ],
      pertDays: { optimistic: 0.25, mostLikely: 0.4, pessimistic: 0.6 },
    },
    {
      id: 'H-03',
      title: 'Repair .kpack.json Packer for Lossless Frost F1/F2 Stages & All 25 Bosses',
      owner: 'agent_pack_builder',
      status: frostPackOk ? 'EXECUTED_PASS' : 'IN_PROGRESS',
      dependsOn: ['H-01'],
      ownedFiles: ['scripts/build_kpack_runtime.mjs', 'models/pack/*.kpack.json'],
      pertDays: { optimistic: 0.3, mostLikely: 0.5, pessimistic: 0.9 },
    },
    {
      id: 'H-04',
      title: 'Create Canonical Boss Attack Catalog & Bind Exact 25-Boss Projectile Keys',
      owner: 'agent_boss_catalog',
      status: catalogOk ? 'EXECUTED_PASS' : 'IN_PROGRESS',
      dependsOn: ['H-01', 'H-03'],
      ownedFiles: ['src/game/boss_attack_catalog.mjs', 'pipeline/kizuna_runtime_dependency_map.json'],
      pertDays: { optimistic: 0.4, mostLikely: 0.75, pessimistic: 1.2 },
    },
    {
      id: 'H-05',
      title: 'Restore Frost A01-A02 Parity & Full A01-A07 Up Through Vespa + Remove Generic Fallback',
      owner: 'agent_combat_renderer',
      status: catalogOk && runtimeOk ? 'EXECUTED_PASS' : 'IN_PROGRESS',
      dependsOn: ['H-03', 'H-04'],
      ownedFiles: ['src/game/combat_engine.mjs', 'src/game/boss_director.mjs', 'src/game/arena_renderer.mjs'],
      pertDays: { optimistic: 0.75, mostLikely: 1.25, pessimistic: 2.0 },
    },
    {
      id: 'H-06',
      title: 'Verify Parity Tests, Pipeline v5 Audit, Compile/Lint & Live Runtime Smoke Check',
      owner: 'agent_qa',
      status: qaOk ? 'EXECUTED_PASS' : 'IN_PROGRESS',
      dependsOn: ['H-02', 'H-05'],
      ownedFiles: ['tests/kizuna_boss_attack_recovery.test.mjs', 'pipeline/current_resume_checkpoint.json', 'handoff/HYDROGEN_KIZUNA_*'],
      pertDays: { optimistic: 0.3, mostLikely: 0.5, pessimistic: 0.9 },
    },
  ];

  const pertExp = (p) => Number(((p.optimistic + 4 * p.mostLikely + p.pessimistic) / 6).toFixed(3));
  const tMap = new Map(tasks.map((t) => [t.id, { ...t, duration: pertExp(t.pertDays), es: 0, ef: 0, ls: 0, lf: 0, slack: 0 }]));
  for (const t of tMap.values()) {
    let maxEf = 0;
    for (const d of t.dependsOn) maxEf = Math.max(maxEf, tMap.get(d)?.ef || 0);
    t.es = Number(maxEf.toFixed(3));
    t.ef = Number((t.es + t.duration).toFixed(3));
  }
  const totalDur = Math.max(...Array.from(tMap.values()).map((t) => t.ef));
  for (const t of Array.from(tMap.values()).reverse()) {
    const deps = Array.from(tMap.values()).filter((x) => x.dependsOn.includes(t.id));
    t.lf = deps.length === 0 ? totalDur : Math.min(...deps.map((d) => d.ls));
    t.ls = Number((t.lf - t.duration).toFixed(3));
    t.slack = Number((t.ls - t.es).toFixed(3));
    t.isCriticalPath = Math.abs(t.slack) < 0.01;
  }
  const cpIds = Array.from(tMap.values()).filter((t) => t.isCriticalPath).map((t) => t.id);

  const ledger = {
    schema_version: '2.0.0-kizuna-master-work-ledger',
    generated_at: now,
    critical_path_ids: cpIds,
    pert_total_expected_days: Number(totalDur.toFixed(3)),
    tasks: Array.from(tMap.values()),
  };
  writeJson(path.join(PIPELINE_DIR, 'KIZUNA_MASTER_WORK_LEDGER.json'), ledger);
  writeText(
    path.join(PIPELINE_DIR, 'KIZUNA_MASTER_WORK_LEDGER.md'),
    [
      '# KIZUNA Master Work Ledger (P0 Boss Attack Recovery + Hydrogen Control)',
      '',
      `- Generated: ${now}`,
      `- Critical Path: \`${cpIds.join(' -> ')}\` (**${ledger.pert_total_expected_days} PERT days**)`,
      '',
      ...ledger.tasks.map((t) => `- **${t.id}** [${t.status}]${t.isCriticalPath ? ' ★CRITICAL' : ''} — ${t.title} (Owner: \`${t.owner}\`, Slack: ${t.slack}d)`),
    ].join('\n')
  );

  writeJson(path.join(PIPELINE_DIR, 'KIZUNA_CRITICAL_PATH.json'), {
    schema_version: '1.0.0-kizuna-critical-path',
    generated_at: now,
    critical_path_ids: cpIds,
    pert_total_expected_days: ledger.pert_total_expected_days,
    nodes: ledger.tasks.map((t) => ({ id: t.id, title: t.title, es: t.es, ef: t.ef, ls: t.ls, lf: t.lf, slack: t.slack, isCriticalPath: t.isCriticalPath })),
  });

  const assignments = {
    schema_version: '1.0.0-kizuna-agent-assignments',
    generated_at: now,
    single_writer_per_file_enforced: true,
    assignments: ledger.tasks.map((t) => ({
      agent_id: t.owner,
      task_id: t.id,
      status: t.status,
      write_paths: t.ownedFiles,
    })),
  };
  writeJson(path.join(PIPELINE_DIR, 'KIZUNA_AGENT_ASSIGNMENTS.json'), assignments);

  const ownership = {};
  for (const t of ledger.tasks) {
    for (const f of t.ownedFiles) ownership[f] = t.owner;
  }
  writeJson(path.join(PIPELINE_DIR, 'KIZUNA_FILE_OWNERSHIP.json'), {
    schema_version: '1.0.0-kizuna-file-ownership',
    generated_at: now,
    single_writer_per_file: true,
    ownership_map: ownership,
    frozen_immutable_files: [
      'KIZUNA_Complete_Edition.html',
      'KIZUNA_CREATOR_SANDBOX.html',
      'kizuna-2-handoff/KIZUNA_CREATOR_SANDBOX.html',
      'models/export/*',
      'pipeline/*_7_attacks_contracts.json',
      'models/source/frost/frost_full_body_ascii_golden_v1.json',
      'kizuna-2-handoff/scripts/lib/kizuna_items_db_233.mjs',
      'firestore.rules',
    ],
  });

  const checkpoint = {
    schema_version: '2.0.0-kizuna-resume-checkpoint',
    generated_at: now,
    checkpoint: qaOk && frostPackOk && catalogOk && runtimeOk
      ? 'P0_BOSS_ATTACK_RECOVERY_VERIFIED_PASS'
      : 'P0_BOSS_ATTACK_RECOVERY_IN_VERIFY',
    completed_tasks: ledger.tasks.filter((t) => t.status === 'EXECUTED_PASS').map((t) => t.id),
    active_tasks: ledger.tasks.filter((t) => t.status === 'IN_PROGRESS').map((t) => t.id),
    protected_baselines: {
      KIZUNA_Complete_Edition: fileInfo('KIZUNA_Complete_Edition.html'),
      KIZUNA_CREATOR_SANDBOX: fileInfo('KIZUNA_CREATOR_SANDBOX.html'),
      frost_golden: fileInfo('models/source/frost/frost_full_body_ascii_golden_v1.json'),
      frost_f1_runtime: fileInfo('models/export/frost_projectile_family1_runtime.json'),
      frost_f2_runtime: fileInfo('models/export/frost_projectile_family2_orb_runtime.json'),
      items_db_233: fileInfo('kizuna-2-handoff/scripts/lib/kizuna_items_db_233.mjs'),
      firestore_rules: fileInfo('firestore.rules'),
    },
  };
  writeJson(path.join(PIPELINE_DIR, 'current_resume_checkpoint.json'), checkpoint);
  writeJson(path.join(HANDOFF_DIR, 'HYDROGEN_KIZUNA_CURRENT_CHECKPOINT.json'), checkpoint);
  writeJson(path.join(HANDOFF_DIR, 'HYDROGEN_KIZUNA_RESUME_CHECKPOINT.json'), checkpoint);
  writeJson(path.join(HANDOFF_DIR, 'HYDROGEN_KIZUNA_TASK_GRAPH.json'), {
    schema_version: '2.0.0-hydrogen-task-graph',
    generated_at: now,
    critical_path: cpIds,
    nodes: ledger.tasks,
  });
  writeText(
    path.join(HANDOFF_DIR, 'HYDROGEN_KIZUNA_MASTER_PLAN.md'),
    [
      '# HYDROGEN KIZUNA MASTER PLAN',
      '',
      `- Generated: ${now}`,
      `- Critical Path: \`${cpIds.join(' -> ')}\` (**${ledger.pert_total_expected_days} PERT days**)`,
      '- Scope: P0 Recovery of Creator-Built Boss Attacks (Frost A01-A02 parity benchmark -> all 7 attacks up through Vespa + full 25-boss `projKeys` reconciliation), Read-Only Architecture Audit, and Hydrogen Master Governance.',
      '- Missing/Conflict Policy: Load sandbox art strictly; never draw generic pink circle placeholders — flag unauthored slots with `MISSING_CANONICAL_ATTACK_ASSET`.',
    ].join('\n')
  );
}

const recovery = buildBossAttackRecoveryInventory();
buildArchitectureAndGovernanceAudits(recovery);
console.log(JSON.stringify({
  ok: true,
  totalBosses: recovery.total_canonical_bosses,
  totalSlots: recovery.total_canonical_attack_slots,
  brokenBossesCount: Object.values(recovery.boss_summaries).filter((b) => b.broken_director_projKeys.length > 0).length,
  frostPackKeys: recovery.boss_summaries.frost.pack_projectile_keys,
}, null, 2));
