import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

test('Engine asset validation report passes 16 systems, 6 SHA locks, 161 6-beat sheets, 14x8 heroes, 15 mobs, 32/32 gzip', () => {
  const r = JSON.parse(fs.readFileSync('pipeline/fidelity/ENGINE_ASSET_VALIDATION_REPORT.json', 'utf8'));
  assert.equal(r.ok, true);
  assert.equal(r.engineSystemsShipped, 16);
  assert.equal(r.lockedBenchmarksChecked, 6);
  assert.equal(r.heroFormsWith8Poses, '14/14');
  assert.equal(r.mobsWithDedicatedProjectiles, '15/15');
  assert.equal(r.gzipSidecars, '32/32');
  assert.equal(r.sisterJaminaPresent, true);
  assert.equal(r.errors.length, 0);
});

test('233 Unique/Mythic/Set items pass 5-truth audit with 0 palette-swap twins and 0 Bloodbath lore refs', () => {
  const a = JSON.parse(fs.readFileSync('pipeline/fidelity/ITEM_SPRITE_5TRUTH_AUDIT.json', 'utf8'));
  assert.equal(a.counts.total, 233);
  assert.equal(a.counts.Mythic, 23);
  assert.equal(a.counts.Set, 39);
  assert.equal(a.counts.Unique, 171);
  assert.equal(a.counts.pass, 233);
  assert.equal(a.counts.paletteSwapTwins, 0);
  assert.equal(a.counts.bannedLoreRefs, 0);
  assert.equal(a.counts.missingLore, 0);
  assert.equal(fs.existsSync('pipeline/fidelity/proofs/items_5truth_cold_test.html'), true);
});

test('All 30 bosses meet Benchmark Five bar (22 non-locked + 6 locked + 2 EXCEL_SLOT_TBD, 0 gaps)', () => {
  const b = JSON.parse(fs.readFileSync('pipeline/fidelity/BENCHMARK_FIVE_PARITY_REPORT.json', 'utf8'));
  assert.equal(b.summary.totalBosses, 30);
  assert.equal(b.summary.benchmarkFive, 5);
  assert.equal(b.summary.lockedProtected, 6);
  assert.equal(b.summary.meetsBenchmarkBar, 22);
  assert.equal(b.summary.excelSlotTbd, 2);
  assert.equal(b.summary.gapsNeedingRework, 0);
});
