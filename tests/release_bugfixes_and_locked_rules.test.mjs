import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  createDefaultSaveData,
  migrateAndSanitizeSave,
  evaluateAchievements,
  ACHIEVEMENTS_CATALOG,
} from '../src/game/save_codex.mjs';
import { computeLoadoutStats, compareCandidateWithEquipped } from '../src/game/loot_economy.mjs';
import { generateGemVendorOffers } from '../src/game/boss_director.mjs';
import { getArenaScaleForWave, getArenaDimensionsForWave, LOCKED_SACRED_VICTORY_LINE } from '../src/game/contracts.mjs';
import { DACERD_STORY } from '../src/game/dacerd_story.mjs';

test('Save integrity: reducedMotion, audioCaptions, and hollowWardenCleared survive migrateAndSanitizeSave', () => {
  const raw = createDefaultSaveData();
  raw.settings.reducedMotion = true;
  raw.settings.audioCaptions = true;
  raw.secrets.hollowWardenCleared = true;
  const cleaned = migrateAndSanitizeSave(raw);
  assert.equal(cleaned.settings.reducedMotion, true);
  assert.equal(cleaned.settings.audioCaptions, true);
  assert.equal(cleaned.secrets.hollowWardenCleared, true);
});

test('Locked rule: graze/bloodbath equipment affixes are blocked at runtime & shop uses amethyst_cdr', () => {
  const resolved = computeLoadoutStats({
    leftArm: {
      id: 'test_blade',
      type: 'Sword',
      slot: 'hand',
      rolledTraits: { graze: 40, bloodbath: 25, edmg: 20, leechPct: undefined, vamp: 12 },
    },
  });
  assert.equal(resolved.stats.cdrPct, 0, 'Graze Gain affix must never grant CDR');
  assert.equal(resolved.stats.edmgPct, 20);
  assert.equal(resolved.stats.leechPct, 12);

  const offers = generateGemVendorOffers(1, 1, 0);
  assert.equal(offers.length, 10, 'Gem Vendor must expose exactly 10 offers');
  assert.equal(offers.some((o) => o.archetypeId === 'amethyst_graze' || /graze/i.test(o.stat)), false);
  assert.equal(offers.some((o) => o.archetypeId === 'amethyst_cdr'), true);
});

test('Item compare bugfix: Life Leech% delta reads stats.leechPct properly', () => {
  const econ = {
    equipped: { neck: null, leftArm: { id: 'w1', type: 'Sword', slot: 'hand', rolledTraits: { vamp: 5 } }, rightArm: null },
  };
  const cand = { id: 'w2', type: 'Sword', slot: 'hand', rolledTraits: { vamp: 18 } };
  const cmp = compareCandidateWithEquipped(econ, cand, 'leftArm');
  const leechDelta = cmp.deltas.find((d) => d.label === 'Life Leech%');
  assert.ok(leechDelta, 'Expected Life Leech% delta in comparison');
  assert.equal(leechDelta.from, 5);
  assert.equal(leechDelta.to, 18);
  assert.equal(leechDelta.diff, 13);
});

test('Story, Sister Sahra (internal sister_jamina) sprite, Ash Threshold typo, arena scale >15 & achievements', () => {
  assert.equal(LOCKED_SACRED_VICTORY_LINE, 'You wanted to bring her home... at least you found her.');
  assert.equal(DACERD_STORY[0].title, 'Outer Ash Threshold');
  const secrets = JSON.parse(fs.readFileSync('models/pack/core_secrets.kpack.json', 'utf8'));
  assert.ok(secrets.entities?.sister_jamina, 'Sister Sahra (internal key sister_jamina) must have her own dedicated sprite');
  assert.equal(getArenaScaleForWave(15), 1.0);
  assert.equal(getArenaScaleForWave(16), 1.2);
  assert.deepEqual(getArenaDimensionsForWave(16), { scale: 1.2, width: 3456, height: 2304 });

  const save = createDefaultSaveData();
  save.bestiary.frost = { kills: 1, fastestSec: 20 };
  save.secrets.jaminaFound = true;
  save.secrets.hollowWardenCleared = true;
  const newly = evaluateAchievements(save);
  assert.equal(ACHIEVEMENTS_CATALOG.length, 10);
  assert.ok(newly.includes('first_blood'));
  assert.ok(newly.includes('jamina_found'));
  assert.ok(newly.includes('hollow_oath'));
});

test('FL-01 release hygiene: zero EXCEL_SLOT_TBD or HELD strings leak into player announcements or secret arena names', async () => {
  const html = fs.readFileSync('KIZUNA.html', 'utf8');
  const announcements = [...html.matchAll(/queueAnnouncement\(([^)]+)\)/g)].map((m) => m[1]);
  assert.ok(announcements.length > 0, 'Expected live queueAnnouncement calls in KIZUNA.html');
  for (const call of announcements) {
    assert.equal(/EXCEL_SLOT_TBD|\bHELD\b/i.test(call), false, `Dev flag leaked in announcement: ${call}`);
  }
  const { SECRET_ARENA_LAYOUTS } = await import('../src/game/terrain_arena_system.mjs');
  for (const layout of Object.values(SECRET_ARENA_LAYOUTS)) {
    assert.equal(/EXCEL_SLOT_TBD|\bHELD\b/i.test(layout.name), false, `Dev flag leaked in arena name: ${layout.name}`);
  }
  assert.equal(SECRET_ARENA_LAYOUTS.stormpeak_tbd.maxPerRun, 0, 'Stormpeak must remain sealed (maxPerRun: 0)');
  assert.equal(SECRET_ARENA_LAYOUTS.stormpeak_tbd.sealedForRelease, true);
});

