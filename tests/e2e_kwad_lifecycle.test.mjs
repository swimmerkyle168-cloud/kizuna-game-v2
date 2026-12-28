import test from 'node:test';
import assert from 'node:assert/strict';

import { BAKE_PITCH_DEG } from '../src/shared/projection_38deg.mjs';
import {
  DEFAULT_FORGE_RECIPES,
  normalizeModularRecipe,
} from '../src/shared/kizuna_modular_part_kit.mjs';
import { createDefaultKmap } from '../src/shared/kmap_schema.mjs';
import {
  createKwadModBundle,
  validateKwadModBundle,
} from '../src/shared/kwad_bundler.mjs';
import { createModRegistry } from '../src/game/mod_registry.mjs';
import {
  createCombatState,
  applyKmapToCombatState,
  stepCombatFrame,
} from '../src/game/combat_engine.mjs';
import {
  registerCustomBossRecipe,
  clearCustomBossRecipes,
  spawnCustomModBoss,
  forceCustomBossAttackSlot,
  executeCustomRecipeAttack,
} from '../src/game/boss_director.mjs';
import { KizunaAudioEngine, BANANA_MOTIF_ID } from '../src/game/audio_engine.mjs';
import {
  registerModItems,
  clearModItems,
  getRegisteredModItems,
  rollLootDropForWave,
} from '../src/game/loot_economy.mjs';
import {
  registerCustomBiomePreset,
  clearCustomBiomePresets,
  getCustomBiomePreset,
  applyBiomePresetOverride,
  capColorHsvSaturation,
  COMBAT_FLOOR_MAX_HSV_SAT,
} from '../src/game/terrain_arena_system.mjs';
import { getBiomeForWave } from '../src/game/contracts.mjs';

test('W09 E2E: full .kwad.json authoring -> SHA-256 -> ModRegistry -> Custom Boss SPAWN_BEAM -> BGM -> Mod Loot -> Biome -> .kmap Triggers', async () => {
  clearCustomBossRecipes();
  clearModItems();
  clearCustomBiomePresets();

  const audio = new KizunaAudioEngine();

  // 1. Author custom boss with Spore gait, custom A01 SPAWN_BEAM + FIRE_SOCKET + SFX_TRIGGER, custom BGM motif, and provenanceLog
  const bossRecipe = normalizeModularRecipe({
    ...DEFAULT_FORGE_RECIPES[0],
    id: 'astral_hydra',
    name: 'Astral Hydra',
    entityClass: 'BOSS',
    proceduralGaitConfig: { enabled: true, strideScale: 1.3, flapHz: 2.8, tailDamping: 0.7 },
    customBgmMotif: {
      enabled: true,
      waveform: 'sawtooth',
      bpm: 142,
      phase2PitchMult: 1.15,
      steps: [196, 233.08, 293.66, 392, 349.23, 293.66, 233.08, 196],
    },
    customSfx: {
      sfx_hydra_beam: {
        id: 'sfx_hydra_beam',
        waveform: 'sawtooth',
        startFreqHz: 180,
        endFreqHz: 640,
        durationSec: 0.3,
      },
    },
    customAttacks: {
      A01: {
        id: 'A01',
        name: 'Prismatic Socket Beam',
        dmgMult: 1.4,
        telegraph: { shape: 'line', rangePx: 420, halfW: 28, colorHex: '#38bdf8' },
        frameEvents: [
          { frame: 4, type: 'SPAWN_BEAM', socket: 'WEAPON_TIP_R', params: { lengthPx: 420, halfW: 28, color: '#38bdf8' } },
          { frame: 4, type: 'SFX_TRIGGER', socket: 'WEAPON_TIP_R', params: { patchId: 'sfx_hydra_beam' } },
          { frame: 8, type: 'FIRE_SOCKET', socket: 'WEAPON_TIP_R', params: { count: 3, speed: 6.5, spreadRad: 0.2 } },
        ],
      },
    },
    provenanceLog: [
      { ts: '2026-12-22T20:00:00.000Z', action: 'part_select', detail: { slot: 'weaponR', partId: 'halberd' } },
      { ts: '2026-12-22T20:01:00.000Z', action: 'dope_sheet_event', detail: { slot: 'A01', type: 'SPAWN_BEAM' } },
    ],
  });

  // Mock 38° baked pack containing dual-socket muzzleOffset + floorOffset for WEAPON_TIP_R
  const bossKpack = {
    bakePitchDeg: BAKE_PITCH_DEG,
    frames: {},
    sockets: {
      A01: {
        E: {
          WEAPON_TIP_R: [
            { worldPos: [0.45, 1.2, 0.2], muzzleOffset: [42, -56], floorOffset: [42, 4] },
          ],
        },
      },
    },
  };

  // Custom item + custom .kmap.json + custom biome preset
  const modItem = {
    id: 'hydra_fang_blade',
    name: 'Hydra Fang Blade',
    rarity: 'Unique',
    type: 'Sword',
    slot: 'weapon',
    element: 'shock',
    baseDmg: [26, 42],
    affixes: [{ key: 'edmg', val: 45 }, { key: 'precise', val: 12 }],
  };

  const customMap = createDefaultKmap({
    id: 'hydra_sanctum',
    name: 'Hydra Sanctum',
    arenaW: 2048,
    arenaH: 1536,
    spawns: [
      { id: 'sp_player', kind: 'player', entityId: 'sev', x: 700, y: 1000 },
      { id: 'sp_boss', kind: 'boss', entityId: 'astral_hydra', x: 1024, y: 520 },
    ],
    triggers: [
      {
        id: 't_hydra_opener',
        name: 'Opener Beam',
        enabled: true,
        oneShot: true,
        event: { type: 'MAP_INIT', params: {} },
        conditions: [],
        actions: [
          { type: 'SHOW_BANNER_TEXT', params: { text: 'ASTRAL HYDRA AWAKENS', durationSec: 3 } },
          { type: 'FORCE_BOSS_ATTACK', params: { attackSlot: 'A01' } },
        ],
      },
    ],
  });

  const biomePreset = {
    id: 'astral_nebula',
    name: 'Astral Nebula Sanctum',
    floorBgHex: '#06071a',
    floorTileHex: '#111633',
    accentHex: '#38bdf8',
    trimHex: '#c084fc',
  };

  // 2. Pack into signed .kwad.json & validate SHA-256
  const kwad = await createKwadModBundle({
    id: 'hydra_expansion_pack',
    name: 'Hydra Expansion Pack',
    author: 'KIZUNA QA',
    version: '1.0.0',
    characters: [{ id: 'astral_hydra', name: 'Astral Hydra', entityClass: 'BOSS', recipe: bossRecipe, kpack: bossKpack }],
    items: [{ id: 'hydra_fang_blade', itemData: modItem }],
    maps: [customMap],
    biomePreset,
  });

  const val = await validateKwadModBundle(kwad);
  assert.equal(val.ok, true, `KWAD failed validation: ${val.errors.join(', ')}`);

  // 3. Mount via W01 ModRegistry
  const hotloaded = [];
  const registry = createModRegistry({
    onHotloadAsset: (a) => hotloaded.push(a),
    registerCustomBossRecipe,
    clearCustomBossRecipes,
    registerCustomSfxPatches: (p) => audio.registerCustomSfxPatches(p),
    clearCustomSfxPatches: () => audio.clearCustomSfxPatches(),
    registerCustomBgmMotif: (id, m) => audio.registerCustomBgmMotif(id, m),
    clearCustomBgmMotifs: () => audio.clearCustomBgmMotifs(),
    registerModItems,
    clearModItems,
    registerCustomBiomePreset,
    clearCustomBiomePresets,
  });

  const mountRes = await registry.mountKwadMod(kwad, { enabled: true, persist: false });
  assert.equal(mountRes.ok, true);
  assert.equal(registry.listMods().length, 1);
  assert.equal(registry.getActiveCustomBosses().length, 1);
  assert.equal(registry.getActiveCustomMaps().length, 1);
  assert.equal(getRegisteredModItems().length, 1);
  assert.ok(getCustomBiomePreset('astral_nebula'));

  // 4. Verify W06 Custom BGM Motif & Pip/Pop Banana Motif protection
  audio.setCurrentBossIds(['astral_hydra']);
  assert.equal(audio.getActiveBgmMotif().id, 'custom_bgm_astral_hydra');
  audio.setCurrentBossIds(['pip']);
  assert.equal(audio.getActiveBgmMotif().id, BANANA_MOTIF_ID, 'Pip/Pop must always preserve exclusive Banana Motif');
  assert.equal(audio.registerCustomBgmMotif('pip', bossRecipe.customBgmMotif), false, 'Cannot overwrite Pip BGM');

  // 5. Verify W07 Mod Item Loot Blending (deterministic rng forcing mod-item branch)
  let rngTick = 0;
  const detRng = () => {
    const seq = [0.05, 0.0, 0.5, 0.5, 0.5, 0.5];
    return seq[rngTick++ % seq.length];
  };
  const dropped = rollLootDropForWave(5, 0, true, detRng);
  assert.equal(dropped.id, 'hydra_fang_blade');
  assert.equal(dropped.isModItem, true);

  // 6. Verify W08 Custom Biome Override
  const baseBiome = getBiomeForWave(1);
  const overridden = applyBiomePresetOverride(baseBiome, registry.getActiveBiomeOverride());
  assert.equal(overridden.bg, capColorHsvSaturation('#06071a', COMBAT_FLOOR_MAX_HSV_SAT));
  assert.equal(overridden.accent, '#38bdf8');

  // 7. Verify W02 Custom Boss Spawn + W04 Dual-Socket SPAWN_BEAM + Pillar 2 .kmap.json Trigger Execution
  const state = createCombatState({ arenaW: 2048, arenaH: 1536 });
  applyKmapToCombatState(state, registry.getActiveCustomMaps()[0], {
    triggerHooks: {
      onForceBossAttack: (st, b, slot) => forceCustomBossAttackSlot(st, b, slot),
    },
  });
  const boss = spawnCustomModBoss(state, 'astral_hydra', {
    recipe: bossRecipe,
    kpack: bossKpack,
    x: 1024,
    y: 520,
  });
  assert.equal(boss.bossId, 'astral_hydra');
  assert.equal(boss.isCustomModBoss, true);

  // Step 1 frame -> MAP_INIT trigger fires banner & forces A01
  stepCombatFrame(state, null, { skipSpawn: true });
  assert.equal(state.bannerText, 'ASTRAL HYDRA AWAKENS');
  assert.equal(boss.attackState, 'casting');
  assert.equal(boss.attackId, 'A01');

  // Execute Frame 4 (SPAWN_BEAM + SFX_TRIGGER) and Frame 8 (FIRE_SOCKET) directly to verify dual-socket coordinates
  const beamRes = executeCustomRecipeAttack(state, boss, bossRecipe.customAttacks.A01, {
    frame: 4,
    aimAngle: 0,
    recipe: bossRecipe,
    kpack: bossKpack,
  });
  const beamEv = beamRes.executed.find((e) => e.type === 'SPAWN_BEAM');
  assert.ok(beamEv, 'Expected SPAWN_BEAM to execute on frame 4');
  assert.equal(beamEv.socket, 'WEAPON_TIP_R');
  assert.ok(Number.isFinite(beamEv.originX) && Number.isFinite(beamEv.originY));
  assert.ok(beamEv.originWz > 0, 'Expected elevated 3D socket wz from muzzleOffset/floorOffset');
  assert.ok(state.events.some((e) => e.type === 'sfx_hydra_beam'), 'Expected custom SFX_TRIGGER event');

  const fireRes = executeCustomRecipeAttack(state, boss, bossRecipe.customAttacks.A01, {
    frame: 8,
    aimAngle: 0,
    recipe: bossRecipe,
    kpack: bossKpack,
  });
  assert.ok(fireRes.executed.some((e) => e.type === 'FIRE_SOCKET' && e.count === 3));

  // 8. Verify W01 disable/unload cleans up hooks cleanly
  await registry.setModEnabled('hydra_expansion_pack', false, false);
  assert.equal(registry.getActiveCustomBosses().length, 0);
  assert.equal(getRegisteredModItems().length, 0);
  assert.equal(getCustomBiomePreset('astral_nebula'), null);

  clearCustomBossRecipes();
  clearModItems();
  clearCustomBiomePresets();
});
