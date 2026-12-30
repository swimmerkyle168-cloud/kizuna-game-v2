import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import {
  CANONICAL_NAMES,
  getHeroDisplayName,
  migrateDefaultHeroName,
  normalizeSisterName,
  mapDisplayNarrativeText,
} from '../src/game/canonical_names.mjs';
import { migrateAndSanitizeSave } from '../src/game/save_codex.mjs';
import {
  TARGET_MICRO_ASCII_CELLS,
  computeMicroAsciiGrid,
} from '../src/shared/webgl_ascii_shader.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');

test('legacy sev/jamina saves migrate display names without corrupting saveRevision or progress', () => {
  const legacySave = {
    version: 3,
    saveRevision: 17,
    sisterName: 'Jamina',
    character: {
      heroBase: 'sev',
      name: 'Sev',
      sisterName: 'Jamina',
    },
    stats: {
      highestWave: 14,
      totalKills: 312,
    },
    secrets: {
      jaminaFound: true,
    },
    bestiary: {
      frost: { seen: true, kills: 3, fastestSec: 21 },
    },
    stash: [],
  };

  const migrated = migrateAndSanitizeSave(legacySave);

  assert.equal(migrated.saveRevision, 17, 'saveRevision must be preserved verbatim');
  assert.equal(migrated.stats.highestWave, 14, 'stats.highestWave must be preserved');
  assert.equal(migrated.stats.totalKills, 312, 'stats.totalKills must be preserved');
  assert.equal(migrated.secrets.jaminaFound, true, 'internal secrets.jaminaFound key must be preserved');
  assert.equal(migrated.character.heroBase, 'sev', 'internal heroBase ID must stay sev');
  assert.equal(migrated.character.name, 'Happi', 'legacy default Sev display name must migrate to Happi');
  assert.equal(migrated.character.sisterName, 'Sahra', 'legacy character.sisterName Jamina must migrate to Sahra');
  assert.equal(migrated.sisterName, 'Sahra', 'legacy top-level sisterName Jamina must migrate to Sahra');
  assert.equal(migrated.bestiary.frost.seen, true);
  assert.equal(migrated.bestiary.frost.kills, 3);
  assert.equal(migrated.bestiary.frost.fastestSec, 21);

  assert.equal(migrateDefaultHeroName('Sev', 'sev'), 'Happi');
  assert.equal(migrateDefaultHeroName('CustomHero', 'sev'), 'CustomHero');
  assert.equal(normalizeSisterName('jamina'), 'Sahra');
  assert.equal(mapDisplayNarrativeText('Sev searches for Jamina.'), 'Happi searches for Sahra.');
});

test('SevF stays marked PENDING_CREATOR_NAMING_DECISION and internal IDs remain intact', () => {
  assert.equal(CANONICAL_NAMES.SEVF_INTERNAL_ID, 'sevf');
  assert.equal(CANONICAL_NAMES.SEVF_DISPLAY, 'SevF');
  assert.equal(CANONICAL_NAMES.SEVF_NAMING_STATUS, 'PENDING_CREATOR_NAMING_DECISION');
  assert.equal(getHeroDisplayName('sevf'), 'SevF');
  assert.equal(getHeroDisplayName('sev'), 'Happi');

  const sevfSave = migrateAndSanitizeSave({
    schemaVersion: 3,
    saveRevision: 9,
    character: { heroBase: 'sevf', name: 'SevF' },
  });
  assert.equal(sevfSave.character.heroBase, 'sevf');
  assert.equal(sevfSave.character.name, 'SevF');
  assert.equal(sevfSave.saveRevision, 9);
});

test('player-facing Sandbox, Forge, and male hero recipe labels use Happi without breaking hero_sev_* IDs', () => {
  const sandbox = fs.readFileSync(path.join(ROOT, 'KIZUNA_CREATOR_SANDBOX.html'), 'utf8');
  const forge = fs.readFileSync(path.join(ROOT, 'KIZUNA_CHARACTER_FORGE.html'), 'utf8');
  const recipes = fs.readFileSync(path.join(ROOT, 'src/shared/kizuna_avatars_mobs_items_3d.mjs'), 'utf8');

  assert.ok(sandbox.includes('Happi (M)'), 'Sandbox gender button must display Happi (M)');
  assert.ok(!sandbox.includes('>Sev (M)</button>'), 'Sandbox gender button must not show Sev (M)');
  assert.ok(forge.includes('Male Happi &amp; Female SevF'), 'Forge header must show Male Happi & Female SevF');
  assert.ok(!recipes.includes("name: 'Sev (Male"), 'Male hero recipes must not use Sev (Male display name');
  assert.ok(recipes.includes("name: 'Happi (Male"), 'Male hero recipes must use Happi (Male display name');
  assert.ok(recipes.includes("id: 'hero_sev_"), 'Internal hero_sev_* IDs must remain intact');
});

test('1440x900 micro-ASCII grid budget, shader optimizations, streamer slicing, and perf harness invariants hold', () => {
  assert.equal(TARGET_MICRO_ASCII_CELLS, 1152000);
  const grid = computeMicroAsciiGrid(1440, 900, { targetCells: TARGET_MICRO_ASCII_CELLS });
  assert.ok(grid.gridCols > 100 && grid.gridRows > 60, 'grid dimensions must be sane');
  assert.ok(grid.microSampleCount >= TARGET_MICRO_ASCII_CELLS, `expected >= ${TARGET_MICRO_ASCII_CELLS} samples, got ${grid.microSampleCount}`);
  assert.equal(grid.framebufferWidth * grid.framebufferHeight, grid.microSampleCount);
  assert.equal(grid.gridCols * grid.gridRows, grid.glyphCellCount);
  assert.ok(grid.pixelsPerCellX >= 4 && grid.pixelsPerCellY >= 6, 'glyph cells must remain legible');

  const shaderSrc = fs.readFileSync(path.join(ROOT, 'src/shared/webgl_ascii_shader.mjs'), 'utf8');
  const streamerSrc = fs.readFileSync(path.join(ROOT, 'src/game/kpack_streamer.mjs'), 'utf8');
  const gameHtml = fs.readFileSync(path.join(ROOT, 'KIZUNA.html'), 'utf8');

  assert.ok(shaderSrc.includes('EXT_disjoint_timer_query_webgl2'), 'GPU timer query extension probe must be wired');
  assert.ok(shaderSrc.includes('float hash12(vec2 p)'), 'trig-free hash12 must be present');
  assert.ok(shaderSrc.includes('float sampleLuma(vec2 uv)'), 'sampleLuma helper must be present');
  assert.ok(shaderSrc.includes('_auxMatArrayCache'), 'WeakMap auxiliary material cache must be present');
  assert.ok(streamerSrc.includes('job._useMaterialBacking'), 'material silhouette backing must support incremental job slicing');
  assert.ok(streamerSrc.includes('job.spanIndex'), 'incremental span cursor must be persisted across frames');
  assert.ok(gameHtml.includes('window.__KIZUNA_PERF_PROFILE__'), 'toggleable perf harness must be mounted on window');
});
