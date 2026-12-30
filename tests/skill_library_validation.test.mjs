/**
 * Skill Library Consolidation & Functional Validation (Wave 3)
 *
 * Non-destructive audit + 5 real-subsystem smoke tests covering all 11 canonical
 * `.github/skills/*` modules, SKILL_ALIASES.json compatibility aliases, concise
 * line budgets, reference link integrity, and live engine parity checks.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { HERO_TARGET_FROST_RATIO, FROST_VISIBLE_BODY_BENCHMARK } from '../src/shared/projection_38deg.mjs';
import { ECOSYSTEM_RULES_VERSION, evaluatePlantPlacement } from '../src/shared/ecosystem_placement_rules.mjs';
import { OPENING_SHOT_LIST } from '../src/game/cinematics_tutorial.mjs';
import { CINEMA_MANIFEST_SCHEMA, validateCinemaManifest } from '../src/engine/cinema_video_player.mjs';
import {
  ASCII_128_UNIQUE_GLYPH_COUNT,
  MATERIAL_FAMILIES_15,
  TARGET_MICRO_ASCII_CELLS,
} from '../src/shared/webgl_ascii_shader.mjs';
import {
  createCandidateCompareLedger,
  COLD_TEST_VERDICTS,
} from '../src/forge/candidate_compare_ledger.mjs';

const ROOT = process.cwd();
const CANONICAL_DIR = path.join(ROOT, '.github', 'skills');

function listSkillDirs(baseDir) {
  if (!fs.existsSync(baseDir)) return [];
  return fs
    .readdirSync(baseDir, { withFileTypes: true })
    .filter((ent) => ent.isDirectory() && ent.name !== 'system_skills')
    .map((ent) => ent.name)
    .sort();
}

test('Skill consolidation: All 11 canonical skills exist with valid frontmatter, concise length, and valid references', () => {
  const dirs = listSkillDirs(CANONICAL_DIR);
  assert.equal(dirs.length, 11, `Expected 11 canonical skills, got ${dirs.length}: ${dirs.join(', ')}`);

  for (const dirName of dirs) {
    const skillDir = path.join(CANONICAL_DIR, dirName);
    const mdPath = path.join(skillDir, 'SKILL.md');
    assert.ok(fs.existsSync(mdPath), `Missing SKILL.md in ${dirName}`);
    const raw = fs.readFileSync(mdPath, 'utf8');
    const lines = raw.split(/\r?\n/);

    // Concise SKILL.md rule (heavy prose belongs in references/)
    assert.ok(lines.length <= 90, `${dirName}/SKILL.md exceeded 90-line concise budget (${lines.length} lines)`);

    // Valid YAML frontmatter with name + description
    const fm = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/);
    assert.ok(fm, `${dirName}/SKILL.md missing YAML frontmatter`);
    assert.match(fm[1], /^name:\s*\S+/m, `${dirName}/SKILL.md frontmatter missing name`);
    assert.match(fm[1], /^description:\s*.+/m, `${dirName}/SKILL.md frontmatter missing description`);

    // Zero broken relative markdown links to references/*.md or docs/*.md
    const refLinks = [...raw.matchAll(/\]\(([^)]+\.md)\)/g)].map((m) => m[1]);
    for (const rel of refLinks) {
      if (rel.startsWith('http://') || rel.startsWith('https://')) continue;
      const resolved = path.resolve(skillDir, rel);
      assert.ok(fs.existsSync(resolved), `${dirName}/SKILL.md broken link "${rel}" -> ${resolved}`);
    }

    // No contradictory legacy 8-material-banks claims
    assert.ok(
      !/one of the 8 material banks|8 material banks\s*\(/i.test(raw),
      `${dirName}/SKILL.md contains stale 8-material-banks contradiction`
    );
  }
});

test('SKILL_ALIASES.json maps every canonical skill, cited source file, skills/* mirror, and github-backup/* alias', () => {
  const aliasesPath = path.join(CANONICAL_DIR, 'SKILL_ALIASES.json');
  assert.ok(fs.existsSync(aliasesPath), 'Missing .github/skills/SKILL_ALIASES.json');
  const registry = JSON.parse(fs.readFileSync(aliasesPath, 'utf8'));

  assert.equal(registry.schema, 'ANVIL2D_SKILL_ALIASES_V1');
  const canonicalDirs = listSkillDirs(CANONICAL_DIR);
  for (const dirName of canonicalDirs) {
    const entry = registry.ownershipMatrix?.[dirName];
    assert.ok(entry, `SKILL_ALIASES.json missing ownershipMatrix entry for ${dirName}`);
    assert.ok(Array.isArray(entry.primarySources) && entry.primarySources.length >= 2, `Missing primarySources on ${dirName}`);
    for (const srcRel of entry.primarySources) {
      assert.ok(fs.existsSync(path.join(ROOT, srcRel)), `Primary source missing on disk: ${srcRel}`);
    }
  }

  for (const mirrorRoot of ['skills', 'github-backup/skills']) {
    const mirrorDirs = listSkillDirs(path.join(ROOT, mirrorRoot));
    for (const d of mirrorDirs) {
      const aliasKey = `${mirrorRoot}/${d}`;
      const target = registry.aliases?.[aliasKey];
      assert.ok(target, `Missing alias in SKILL_ALIASES.json for legacy dir "${aliasKey}"`);
      assert.ok(fs.existsSync(path.join(ROOT, target, 'SKILL.md')), `Alias target missing SKILL.md: ${target}`);
    }
  }

  // Authority separation contract stays strictly split
  assert.ok(registry.authoritySeparation?.TECH_VERIFIED);
  assert.ok(registry.authoritySeparation?.VISUAL_VERIFIED);
  assert.ok(registry.authoritySeparation?.CREATOR_APPROVED);
});

test('Smoke Check 1 (Art & Projection): Happi vs Frost ratio locked strictly at 0.72 and Lina/Frost note preserves non-boss projectile upgrades', () => {
  assert.equal(HERO_TARGET_FROST_RATIO, 0.72);
  assert.equal(FROST_VISIBLE_BODY_BENCHMARK.renderedBodyH, 139);
  const registry = JSON.parse(fs.readFileSync(path.join(CANONICAL_DIR, 'SKILL_ALIASES.json'), 'utf8'));
  const note = registry.ownershipMatrix['anvil2d-master-art-department']?.protectedBenchmarksNote || '';
  assert.match(note, /boss_lina_reverse/i);
  assert.match(note, /boss_frost/i);
  assert.match(note, /non-locked projectiles/i);
});

test('Smoke Check 2 (Ecology & Architecture): ECO-E5 placement evaluator enforces biome/habitat rules without competing generator', () => {
  assert.equal(ECOSYSTEM_RULES_VERSION, '1.1.0-eco-e5');
  const undergroundSakura = evaluatePlantPlacement('flora_sakura', {
    biomeId: 'obsidian_courtyard',
    substrateBank: 'STONE',
    moisture: 0.4,
    light: 0.4,
    tempC: 16,
    elevationM: -20,
    slopeDeg: 4,
    combatFloor: true,
    hsvSat: 0.30,
  });
  assert.equal(undergroundSakura.ok, false, 'Surface orchard sakura must be rejected in underground dungeon');
});

test('Smoke Check 3 (Cinematics): Tier 1 4-shot opening & live Tier 2 cinema manifest schema validate cleanly', () => {
  assert.equal(OPENING_SHOT_LIST.length, 4);
  const manifest = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'public', 'assets', 'cinematics', 'cinematics_manifest.json'), 'utf8')
  );
  const check = validateCinemaManifest(manifest);
  assert.equal(check.ok, true, `Cinema manifest invalid: ${check.errors.join(', ')}`);
  assert.ok(check.manifest.slots.length >= 6);
});

test('Smoke Check 4 (Shader & Streaming): 128-glyph atlas, 15 material families, and 1,152,000+ micro-ASCII cell budget match canon', () => {
  assert.equal(ASCII_128_UNIQUE_GLYPH_COUNT, 128);
  assert.equal(MATERIAL_FAMILIES_15.length, 15);
  assert.ok(TARGET_MICRO_ASCII_CELLS >= 1152000);
});

test('Smoke Check 5 (Cold Review Digest): CandidateCompareLedger sets verdicts and round-trips in-memory JSON without disk mutation', () => {
  const ledgerA = createCandidateCompareLedger({ sourceTool: 'skill_test', storage: null, enableServerSync: false, useBroadcastChannel: false });
  ledgerA.setVerdict('vfx_fireball', COLD_TEST_VERDICTS.KEEP_CANDIDATE, 'Crisp flame plume readability');
  ledgerA.setVerdict('vfx_ice_cage', COLD_TEST_VERDICTS.NEEDS_TWEAK, 'Widen escape gap slightly');
  const raw = ledgerA.exportJson();
  const ledgerB = createCandidateCompareLedger({ sourceTool: 'skill_test', storage: null, enableServerSync: false, useBroadcastChannel: false });
  ledgerB.importJson(raw);
  assert.equal(ledgerB.entries.vfx_fireball.verdict, COLD_TEST_VERDICTS.KEEP_CANDIDATE);
  assert.equal(ledgerB.entries.vfx_ice_cage.verdict, COLD_TEST_VERDICTS.NEEDS_TWEAK);
  assert.match(raw, /KIZUNA_COLD_VERDICT_BUNDLE_V1/);
});
