import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import {
  CANONICAL_NAMES,
  getHeroDisplayName,
  mapDisplayNarrativeText,
  migrateDefaultHeroName,
  normalizeSisterName,
} from '../src/game/canonical_names.mjs';
import { createDefaultSaveData, migrateAndSanitizeSave } from '../src/game/save_codex.mjs';
import {
  REC709_LUMA_WEIGHTS,
  computeMicroAsciiGrid,
} from '../src/shared/webgl_ascii_shader.mjs';

test('Wave 5.1: Canonical display-alias contract preserves internal IDs & maps SEV->HAPPI, JAMINA->SAHRA', () => {
  assert.equal(CANONICAL_NAMES.PROTAGONIST_MALE_ID, 'sev');
  assert.equal(CANONICAL_NAMES.PROTAGONIST_MALE, 'Happi');
  assert.equal(CANONICAL_NAMES.COMPANION_INTERNAL_KEY, 'sister_jamina');
  assert.equal(CANONICAL_NAMES.COMPANION, 'Sahra');
  assert.equal(getHeroDisplayName('sev'), 'Happi');
  assert.equal(getHeroDisplayName('sevf'), 'SevF');
  assert.equal(migrateDefaultHeroName('Sev', 'sev'), 'Happi');
  assert.equal(migrateDefaultHeroName('Custom', 'sev'), 'Custom');
  assert.equal(normalizeSisterName('Jamina'), 'Sahra');
  assert.equal(normalizeSisterName('JAMINA'), 'Sahra');
  assert.equal(mapDisplayNarrativeText('Sev found Jamina'), 'Happi found Sahra');
  assert.equal(mapDisplayNarrativeText('SEV & JAMINA'), 'HAPPI & SAHRA');
});

test('Wave 5.2: Legacy sev/jamina save loads cleanly with zero saveRevision drift', () => {
  const base = createDefaultSaveData();
  const legacy = {
    ...base,
    saveRevision: 7,
    character: {
      ...base.character,
      heroBase: 'sev',
      name: 'Sev',
    },
    sisterName: 'Jamina',
    secrets: {
      ...base.secrets,
      jaminaFound: true,
    },
  };
  const migrated = migrateAndSanitizeSave(legacy);
  assert.equal(migrated.saveRevision, 7, 'legacy migration must not mutate saveRevision');
  assert.equal(migrated.character.heroBase, 'sev', 'internal heroBase ID must remain sev');
  assert.equal(migrated.character.name, 'Happi', 'legacy default display name migrates to Happi');
  assert.equal(migrated.sisterName, 'Sahra', 'legacy default companion name migrates to Sahra');
  assert.equal(migrated.secrets.jaminaFound, true, 'internal jaminaFound flag preserved');
});

test('Wave 5.3: Exact pixelsPerCell math and unified Rec.709 luminance weights across shader & light solver', () => {
  const g = computeMicroAsciiGrid(1440, 900, { dynamicGrid: false });
  assert.equal(g.pixelsPerCellX, Number((g.framebufferWidth / g.gridCols).toFixed(4)));
  assert.equal(g.pixelsPerCellY, Number((g.framebufferHeight / g.gridRows).toFixed(4)));
  assert.ok(g.microSampleCount >= 1_152_000, `microSampleCount ${g.microSampleCount} below 1,152,000`);
  assert.deepEqual([...REC709_LUMA_WEIGHTS], [0.2126, 0.7152, 0.0722]);

  const solverSrc = fs.readFileSync('src/engine/ascii_light_solver.mjs', 'utf8');
  assert.ok(solverSrc.includes('0.2126 * r + 0.7152 * g + 0.0722 * b'), 'light solver must use Rec.709 weights');

  const shaderSrc = fs.readFileSync('src/shared/webgl_ascii_shader.mjs', 'utf8');
  assert.ok(shaderSrc.includes('vec3(0.2126, 0.7152, 0.0722)'), 'shader must use Rec.709 weights');
  assert.ok(shaderSrc.includes('pixelsPerCellX: activeGrid.pixelsPerCellX'), 'telemetry must report exact pixelsPerCellX');
});

test('Wave 5.4: DMA-style upload cap in KpackStreamer & zero hot-loop filter allocation in arena_renderer', () => {
  const streamerSrc = fs.readFileSync('src/game/kpack_streamer.mjs', 'utf8');
  assert.ok(streamerSrc.includes('maxUploadsPerFrame'), 'KpackStreamer must enforce DMA maxUploadsPerFrame');

  const arenaSrc = fs.readFileSync('src/game/arena_renderer.mjs', 'utf8');
  assert.ok(!arenaSrc.includes('[p.dropSkillSlotA, p.dropSkillSlotB].filter(Boolean)'), 'drop orbiter allocation must be removed');
});
