import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  SAVE_STORAGE_KEY,
  SAVE_SLOTS_KEY,
  SAVE_SLOT_IDS,
  DEFAULT_KEYBINDS,
  PLAYER_CUSTOMIZATION_OPTIONS,
  DEFAULT_PLAYER_APPEARANCE,
  sanitizeCharacterProfile,
  createDefaultSaveData,
  listSaveSlots,
  loadSaveSlot,
  saveSlotData,
  selectActiveSaveSlot,
  createNewSaveSlot,
  deleteSaveSlot,
  loadSaveData,
  writeSaveData,
  pollGamepadInput,
} from '../src/game/save_codex.mjs';
import {
  createCombatState,
  stepCombatFrame,
  triggerBufferedAction,
} from '../src/game/combat_engine.mjs';
import {
  HERO_DEFAULT_SCALE,
  HERO_WEREWOLF_SCALE,
  renderHeroPortraitWithAppearance,
} from '../src/game/hero_avatar_rig.mjs';
import { TUTORIAL_STEPS } from '../src/game/cinematics_tutorial.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

function makeMemStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    _map: map,
  };
}

function makeMockCtx() {
  const noop = () => {};
  return {
    save: noop,
    restore: noop,
    clearRect: noop,
    fillRect: noop,
    strokeRect: noop,
    rect: noop,
    roundRect: noop,
    beginPath: noop,
    closePath: noop,
    moveTo: noop,
    lineTo: noop,
    quadraticCurveTo: noop,
    bezierCurveTo: noop,
    arc: noop,
    ellipse: noop,
    fill: noop,
    stroke: noop,
    translate: noop,
    rotate: noop,
    scale: noop,
    drawImage: noop,
    setLineDash: noop,
    createRadialGradient: () => ({ addColorStop: noop }),
    createLinearGradient: () => ({ addColorStop: noop }),
  };
}

test('P0-1: 3 isolated save slots, legacy V2 migration into slot_1, overwrite guard, and deletion isolation', () => {
  const storage = makeMemStorage();
  const legacySave = createDefaultSaveData();
  legacySave.stats.highestWave = 14;
  legacySave.stats.victories = 1;
  storage.setItem(SAVE_STORAGE_KEY, JSON.stringify(legacySave));

  const slotsAfterMigrate = listSaveSlots(storage);
  assert.equal(slotsAfterMigrate.length, 3);
  assert.deepEqual(slotsAfterMigrate.map((s) => s.slotId), SAVE_SLOT_IDS);
  assert.equal(slotsAfterMigrate[0].occupied, true);
  assert.equal(slotsAfterMigrate[0].highestWave, 14);
  assert.equal(slotsAfterMigrate[1].occupied, false);
  assert.equal(slotsAfterMigrate[2].occupied, false);
  assert.ok(storage.getItem(SAVE_SLOTS_KEY), 'multi-slot store should be persisted');

  // Guard prevents accidental overwrite of occupied slot_1
  const blocked = createNewSaveSlot('slot_1', { name: 'Blocked', heroBase: 'sevf' }, storage);
  assert.equal(blocked.ok, false);
  assert.equal(blocked.reason, 'SLOT_OCCUPIED');

  // Create distinct character in slot_2
  const created2 = createNewSaveSlot('slot_2', {
    name: 'Lyra',
    heroBase: 'sevf',
    appearance: {
      hair: 'high_ponytail',
      headgear: 'gold_circlet',
      torso: 'rime_coat',
      backProp: 'dawn_wings',
      paletteId: 'rime_silver',
      bladeFinish: 'glacial_ice',
    },
  }, storage);
  assert.equal(created2.ok, true);
  assert.equal(created2.saveData.character.name, 'Lyra');
  assert.equal(created2.saveData.character.appearance.paletteId, 'rime_silver');

  // Mutate slot_2 without affecting slot_1
  created2.saveData.stats.highestWave = 7;
  saveSlotData('slot_2', created2.saveData, storage);

  const slot1Check = loadSaveSlot('slot_1', storage);
  const slot2Check = loadSaveSlot('slot_2', storage);
  assert.equal(slot1Check.stats.highestWave, 14);
  assert.equal(slot2Check.stats.highestWave, 7);
  assert.equal(slot2Check.character.name, 'Lyra');

  // Explicit allowOverwrite replaces slot_1 cleanly
  const overwritten = createNewSaveSlot('slot_1', { name: 'Aurelia', heroBase: 'sev' }, storage, { allowOverwrite: true });
  assert.equal(overwritten.ok, true);
  assert.equal(loadSaveSlot('slot_1', storage).character.name, 'Aurelia');
  assert.equal(loadSaveSlot('slot_2', storage).character.name, 'Lyra');

  // Deleting slot_1 preserves slot_2
  const delRes = deleteSaveSlot('slot_1', storage);
  assert.equal(delRes.ok, true);
  assert.equal(loadSaveSlot('slot_1', storage), null);
  assert.equal(loadSaveSlot('slot_2', storage).character.name, 'Lyra');
  selectActiveSaveSlot('slot_2', storage);
  assert.equal(loadSaveData(storage).character.name, 'Lyra');
});

test('P0-2: SPACE is Dash, Signature has no manual keybind, legacy Shift migrates to Space, and gamepad sigEdge is false', () => {
  assert.deepEqual(DEFAULT_KEYBINDS.dash, ['Space']);
  assert.deepEqual(DEFAULT_KEYBINDS.signature, []);
  assert.ok(TUTORIAL_STEPS[1].prompt.includes('Space'), 'Dash tutorial prompt must reference Space');
  assert.ok(!TUTORIAL_STEPS[1].prompt.includes('Shift'), 'Dash tutorial prompt must not reference Shift');

  const storage = makeMemStorage();
  const legacyShiftSave = createDefaultSaveData();
  legacyShiftSave.settings.keybinds = {
    ...DEFAULT_KEYBINDS,
    dash: ['ShiftLeft', 'ShiftRight'],
    signature: ['Space'],
  };
  writeSaveData(legacyShiftSave, storage);
  const loaded = loadSaveData(storage);
  assert.deepEqual(loaded.settings.keybinds.dash, ['Space']);
  assert.deepEqual(loaded.settings.keybinds.signature, []);

  const pad = pollGamepadInput({});
  assert.equal(pad.sigEdge, false);
});

test('P0-3: Signature spells cast automatically in range on cooldown, manual signature buffer is ignored, and dash still grants i-frames', () => {
  const state = createCombatState({
    heroBase: 'sev',
    characterName: 'Kael',
    appearance: { ...DEFAULT_PLAYER_APPEARANCE, bladeFinish: 'antique_gold' },
  });
  state.player.x = 400;
  state.player.y = 380;

  // Out of range: should NOT auto-cast even if manual 'signature' action is buffered
  state.enemies.push({
    id: 'e_far',
    entityId: 'mob_far',
    x: 1180,
    y: 380,
    hp: 200,
    maxHp: 200,
    radius: 22,
    dead: false,
    isBoss: false,
  });
  triggerBufferedAction(state.inputBuffer, 'signature');
  stepCombatFrame(state, null, ['spell_fan_volley']);
  assert.equal(state.player.autoSignaturesCast, 0, 'Manual signature buffer must not cast out-of-range spell');
  assert.equal(state.player.signatureCooldownFrames, 0);

  // Move enemy within directional auto-signature range (<= 580px)
  state.enemies[0].x = 720;
  stepCombatFrame(state, null, ['spell_fan_volley']);
  assert.equal(state.player.autoSignaturesCast, 1, 'Signature spell must cast automatically when living enemy is in range');
  assert.ok(state.player.signatureCooldownFrames >= 120, 'Auto-cast must engage canonical signature cooldown');

  // Next frame on cooldown should not double-cast
  stepCombatFrame(state, null, ['spell_fan_volley']);
  assert.equal(state.player.autoSignaturesCast, 1);

  // Dash buffer still executes Dash with i-frames
  state.player.framesSinceLastDash = 200;
  state.player.dashCooldownFrames = 0;
  triggerBufferedAction(state.inputBuffer, 'dash');
  stepCombatFrame(state, null, ['spell_fan_volley']);
  assert.ok(state.player.dashActiveFrames > 0, 'Dash must trigger cleanly from dash buffer');
  assert.ok(state.player.invulnFrames > 0, 'Dash must grant invulnerability i-frames');
});

test('P0-4: Character customization sanitization validates all 6 fields and portrait renders across all 8 directions without altering hero scales', () => {
  assert.equal(HERO_DEFAULT_SCALE, 0.52);
  assert.equal(HERO_WEREWOLF_SCALE, 0.58);

  const valid = sanitizeCharacterProfile({
    name: '  Sora   Vane  ',
    heroBase: 'sevf',
    appearance: {
      hair: 'long_mantle',
      headgear: 'citadel_hood',
      torso: 'gilded_tabard',
      backProp: 'gilded_scarf',
      paletteId: 'astral_violet',
      bladeFinish: 'void_edged',
    },
  });
  assert.equal(valid.name, 'Sora Vane');
  assert.equal(valid.heroBase, 'sevf');
  assert.equal(valid.appearance.hair, 'long_mantle');
  assert.equal(valid.appearance.headgear, 'citadel_hood');
  assert.equal(valid.appearance.torso, 'gilded_tabard');
  assert.equal(valid.appearance.backProp, 'gilded_scarf');
  assert.equal(valid.appearance.paletteId, 'astral_violet');
  assert.equal(valid.appearance.bladeFinish, 'void_edged');

  // Invalid fields fall back safely to canonical defaults
  const sanitized = sanitizeCharacterProfile({
    name: '',
    heroBase: 'invalid_hero',
    appearance: {
      hair: 'hacked',
      headgear: 'hacked',
      torso: 'hacked',
      backProp: 'hacked',
      paletteId: 'hacked',
      bladeFinish: 'hacked',
    },
  }, 'sev');
  assert.equal(sanitized.heroBase, 'sev');
  assert.equal(sanitized.name, 'Happi');
  assert.deepEqual(sanitized.appearance, DEFAULT_PLAYER_APPEARANCE);
  assert.ok(PLAYER_CUSTOMIZATION_OPTIONS.palettes.length >= 5);

  const mockCtx = makeMockCtx();
  for (const dir of ['S', 'SW', 'W', 'NW', 'N', 'NE', 'E', 'SE']) {
    const ok = renderHeroPortraitWithAppearance(mockCtx, 220, 248, null, 'sev', valid.appearance, dir, 12);
    assert.equal(ok, true, `Portrait render must succeed cleanly for dir ${dir}`);
  }
});

test('P0-5: KIZUNA.html enforces clean player onboarding, removes dev title clutter, and preserves creator authority gates', () => {
  const html = fs.readFileSync(path.join(ROOT, 'KIZUNA.html'), 'utf8');

  // Required player onboarding & input authority DOM/strings
  assert.ok(html.includes('id="btn-title-start-game"'), 'Title screen must have START GAME CTA');
  assert.ok(html.includes('id="screen-saves"'), 'Must include 3-slot Save File screen');
  assert.ok(html.includes('id="screen-char-create"'), 'Must include player-safe Character Creation screen');
  assert.ok(html.includes('id="screen-slot-confirm"'), 'Must include explicit overwrite/delete confirmation modal');
  assert.ok(html.includes('id="shop-paperdoll-canvas"'), 'Shop paperdoll must render customized avatar');
  assert.ok(html.includes('Dash [Space]'), 'HUD dash chip must advertise Space');
  assert.ok(html.includes('Signature casts automatically') || html.includes('Auto Signature'), 'HUD/title must advertise automatic Signature');
  assert.ok(html.includes('.dev-only-tab'), '3-Tier Review tab must be gated behind dev-only-tab');

  // Forbidden developer controls & legacy strings on Title / Input
  assert.ok(!html.includes('id="start-wave-select"'), 'Normal title screen must NOT expose Starting Wave dropdown');
  assert.ok(!html.includes('id="title-skip-tutorial"'), 'Title screen must NOT expose Skip Wave 1 Tutorial toggle');
  assert.ok(!html.includes('href="/forge"'), 'Title screen must NOT expose Character Forge dev link');
  assert.ok(!html.includes('href="/kizuna"'), 'Title screen must NOT expose Creator Sandbox dev link');
  assert.ok(!html.includes('28-Boss'), 'Title screen must NOT display 28-Boss copy');
  assert.ok(!html.includes('28 bosses'), 'HTML metadata must NOT display 28 bosses copy');
  assert.ok(!html.includes("triggerBufferedAction(combat.inputBuffer, 'signature')"), 'Manual signature trigger must be completely removed');

  // Creator authority gate: verify signed CREATOR_DECISIONS_RECORD.json
  const decisionsPath = path.join(ROOT, 'pipeline', 'CREATOR_DECISIONS_RECORD.json');
  assert.equal(fs.existsSync(decisionsPath), true, 'Signed CREATOR_DECISIONS_RECORD.json must exist after CMP-05 approval');
  const decisions = JSON.parse(fs.readFileSync(decisionsPath, 'utf8'));
  assert.equal(decisions.creator_approved, true, 'CREATOR_DECISIONS_RECORD.json must be explicitly creator-approved');
});
