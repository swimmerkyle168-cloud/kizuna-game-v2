import test from 'node:test';
import assert from 'node:assert/strict';

import {
  DEFAULT_SISTER_NAME,
  MAX_SISTER_NAME_LENGTH,
  normalizeSisterName,
  resolveDialogueVariables,
} from '../src/game/canonical_names.mjs';
import {
  sanitizeCharacterProfile,
  createDefaultSaveData,
  migrateAndSanitizeSave,
  createNewSaveSlot,
  buildSaveSlotSummary,
} from '../src/game/save_codex.mjs';
import { buildCloudSaveDocument } from '../src/game/cloud_save.mjs';
import {
  BASE_DROP_SKILLS_8,
  DROP_SKILL_COMBINATIONS_36,
} from '../src/game/player_projectiles_and_skills.mjs';
import {
  RELIC_LIFECYCLE_STATES,
  getDropRelicStamp,
  resolveDropRelicLifecycle,
} from '../src/game/drop_artifact_engine.mjs';
import { MASTER_233_ITEMS_CATALOG } from '../src/game/loot_economy.mjs';
import {
  ITEM_TRAIT_CONTRACTS_233,
  ITEM_SPECIAL_SPELL_PROFILES_233,
  DETERMINISTIC_EQUIP_ORDER,
  MAX_SPELL_CHAIN_DEPTH,
  enforceItemTraitContract,
  resolveItemSpellExecutionSpec,
  guardSpellTrigger,
} from '../src/shared/item_spell_contracts.mjs';
import { createCombatState, triggerSignatureSpell } from '../src/game/combat_engine.mjs';
import {
  TERRAIN_SCHEMA_VERSION,
  getBiomeArchitectureStamp,
  buildArenaLayoutForWave,
} from '../src/game/terrain_arena_system.mjs';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => { map.set(k, String(v)); },
    removeItem: (k) => { map.delete(k); },
  };
}

test('Drop Relic Engine: all 8 base skills + 36 fusions bake non-empty 3D-to-ASCII spans across 6 lifecycle states', () => {
  const baseList = Object.values(BASE_DROP_SKILLS_8);
  const comboList = Object.values(DROP_SKILL_COMBINATIONS_36);
  assert.equal(baseList.length, 8);
  assert.equal(comboList.length, 36);
  assert.deepEqual(
    Object.values(RELIC_LIFECYCLE_STATES),
    ['SPAWN', 'FORMATION', 'SETTLING', 'IDLE', 'PICKUP', 'DISSOLUTION']
  );

  for (const sk of baseList) {
    const stamp = getDropRelicStamp(sk.id, null, 0);
    assert.ok(stamp && Array.isArray(stamp.spans) && stamp.spans.length > 0, `base relic ${sk.id} must have sculpted ASCII spans`);
  }
  for (const combo of comboList) {
    const key = combo.comboKey || combo.key;
    const [a, b] = String(key).split('+');
    const stamp = getDropRelicStamp(a, b, 0);
    assert.ok(stamp && Array.isArray(stamp.spans) && stamp.spans.length > 0, `fusion relic ${key} must have sculpted ASCII spans`);
  }

  const spawnVis = resolveDropRelicLifecycle({ life: 1, maxLife: 900, picked: false }, 10);
  const idleVis = resolveDropRelicLifecycle({ life: 120, maxLife: 900, picked: false }, 120);
  const dissVis = resolveDropRelicLifecycle({ life: 880, maxLife: 900, picked: false }, 880);
  assert.equal(spawnVis.state, 'SPAWN');
  assert.equal(idleVis.state, 'IDLE');
  assert.equal(dissVis.state, 'DISSOLUTION');
});

test('233 Items & 171 Unique Special Spells: deterministic contracts, distinct spell execution, and anti-loop circuit breaker', () => {
  assert.equal(MASTER_233_ITEMS_CATALOG.length, 233);
  assert.equal(Object.keys(ITEM_TRAIT_CONTRACTS_233).length, 233);
  assert.deepEqual(DETERMINISTIC_EQUIP_ORDER, ['neck', 'leftArm', 'rightArm']);

  const uniques = MASTER_233_ITEMS_CATALOG.filter((it) => it.rarity === 'Unique');
  assert.equal(uniques.length, 171);

  const combat = createCombatState({ heroBase: 'sev' });
  combat.enemies.push({
    id: 'dummy_1',
    entityId: 'boss_ronin',
    x: combat.player.x + 140,
    y: combat.player.y,
    vx: 0,
    vy: 0,
    radius: 30,
    hp: 99999,
    maxHp: 99999,
    dead: false,
    isBoss: true,
    status: {},
  });

  for (const item of MASTER_233_ITEMS_CATALOG) {
    const contract = ITEM_TRAIT_CONTRACTS_233[item.id];
    assert.ok(contract, `item ${item.id} must have an immutable trait contract`);
    const enforced = enforceItemTraitContract({ ...item });
    assert.equal(enforced.id, item.id);
    assert.equal(enforced.rarity, contract.rarity);
    assert.equal(enforced.type, contract.type);
  }

  let firedUniqueSpells = 0;
  for (const u of uniques) {
    const contract = ITEM_TRAIT_CONTRACTS_233[u.id];
    const spec = resolveItemSpellExecutionSpec(contract.specialSpellKey);
    assert.ok(spec && spec.archetype, `unique ${u.id} must resolve spell execution spec`);
    assert.ok(ITEM_SPECIAL_SPELL_PROFILES_233[contract.specialSpellKey], `unique ${u.id} must exist in 233 spell profile map`);

    combat.tick += 120;
    combat.player.signatureCooldown = 0;
    combat.player.specialSpell = contract.specialSpellKey;
    combat.player.specialSpellName = contract.specialSpell;
    combat.player.specialSpellItemId = u.id;
    combat.player.specialSpellItemName = u.name;
    combat.player.specialSpellCooldownFrames = 0;
    combat.player.spellChainDepth = 0;
    combat.player.itemSpellsFiredThisTick = 0;

    const ok = triggerSignatureSpell(combat, u);
    assert.equal(ok, true, `unique item ${u.id} (${u.name}) special spell must execute`);
    firedUniqueSpells++;
  }
  assert.equal(firedUniqueSpells, 171);

  // Circuit breaker check
  const guardState = { tick: 500, _spellGuard: null };
  const guardOk = guardSpellTrigger(guardState, 'test_spell_a', 0);
  assert.equal(guardOk.allowed, true);
  const guardBlockedDepth = guardSpellTrigger(guardState, 'test_spell_b', MAX_SPELL_CHAIN_DEPTH);
  assert.equal(guardBlockedDepth.allowed, false);
});

test('5 Biomes / 31 Arenas: sculpted 3D-to-ASCII corner pillars & masonry stamps bake cleanly for every biome', () => {
  assert.equal(TERRAIN_SCHEMA_VERSION, '1.1.0-kizuna-painterly-terrain');
  const biomes = ['obsidian_courtyard', 'amber_catacombs', 'sunken_foundry', 'briar_abyss', 'astral_sanctum'];
  for (const biomeId of biomes) {
    const pillar = getBiomeArchitectureStamp(biomeId, 'pillar');
    const masonry = getBiomeArchitectureStamp(biomeId, 'masonry');
    assert.ok(pillar && Array.isArray(pillar.spans) && pillar.spans.length > 0, `${biomeId} pillar must bake spans`);
    assert.ok(masonry && Array.isArray(masonry.spans) && masonry.spans.length > 0, `${biomeId} masonry must bake spans`);
  }
  for (const w of [1, 7, 13, 19, 25, 31]) {
    const layout = buildArenaLayoutForWave(w);
    assert.ok(layout && layout.biomeId, `wave ${w} layout must resolve biomeId`);
  }
});

test('Personalized sisterName: sanitization, XSS defense, dialogue resolution, save slots, and cloud document sync', () => {
  assert.equal(DEFAULT_SISTER_NAME, 'Sahra');
  assert.equal(normalizeSisterName(''), 'Sahra');
  assert.equal(normalizeSisterName('   '), 'Sahra');
  assert.equal(normalizeSisterName('  Lyra  '), 'Lyra');
  assert.ok(!normalizeSisterName('<img src=x>Elena').includes('<'));
  assert.ok(!normalizeSisterName('<img src=x>Elena').includes('>'));
  assert.equal(normalizeSisterName('A'.repeat(40)).length, MAX_SISTER_NAME_LENGTH);

  const line = 'Sahra waits beyond the Citadel. Happi will find Sahra.';
  assert.equal(resolveDialogueVariables(line, { sisterName: 'Sahra', heroName: 'Happi' }), line);
  assert.equal(
    resolveDialogueVariables(line, { sisterName: 'Mina', heroName: 'Kael' }),
    'Mina waits beyond the Citadel. Kael will find Mina.'
  );

  // Save slot + migration + cloud backup persistence while preserving internal IDs
  const storage = createMemoryStorage();
  const profile = sanitizeCharacterProfile({ name: 'Kael', sisterName: 'Mina', heroBase: 'sev' }, 'sev');
  assert.equal(profile.sisterName, 'Mina');
  assert.equal(profile.heroBase, 'sev'); // internal ID preserved

  const created = createNewSaveSlot('slot_1', profile, storage, { allowOverwrite: true });
  assert.equal(created.ok, true);
  assert.equal(created.saveData.sisterName, 'Mina');
  assert.equal(created.saveData.character.sisterName, 'Mina');
  assert.equal(created.saveData.secrets.jaminaFound, false); // internal ID preserved

  const summary = buildSaveSlotSummary('slot_1', created.saveData, true);
  assert.equal(summary.sisterName, 'Mina');

  const migrated = migrateAndSanitizeSave(created.saveData);
  assert.equal(migrated.sisterName, 'Mina');

  const def = createDefaultSaveData('sev');
  assert.equal(def.sisterName, 'Sahra');

  const cloudDoc = buildCloudSaveDocument(created.saveData, 'uid_test_1', 'Test Backup');
  assert.equal(cloudDoc.payload.sisterName, 'Mina');
});
