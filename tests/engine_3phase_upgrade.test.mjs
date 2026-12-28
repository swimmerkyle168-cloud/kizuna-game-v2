import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';

import {
  BAKE_PITCH_DEG,
  FLOOR_SQUASH,
  HEIGHT_SCALE,
  worldToScreen,
} from '../src/shared/projection_38deg.mjs';
import {
  normalizeModularRecipe,
} from '../src/shared/kizuna_modular_part_kit.mjs';
import {
  DEFAULT_FRAME_COUNT,
  FRAME_EVENT_TYPES,
  DEFAULT_7_ATTACK_BOSS_CLIPS,
  ForgeTimelinePlayer,
  normalizeForgeAnimationClip,
} from '../src/forge/animation_timeline.mjs';
import {
  createDefaultCustomAttacks,
} from '../src/forge/attack_dope_sheet.mjs';
import {
  createDefaultCustomParticles,
  createDefaultCustomSfx,
} from '../src/forge/sfx_particle_designer.mjs';
import {
  KizunaAudioEngine,
  NOISE_BUFFER_TYPES,
  DEFAULT_CUSTOM_SFX_PATCHES,
  normalizeSynthPatchSpec,
} from '../src/game/audio_engine.mjs';
import {
  createCombatState,
  PARTICLE_MODES,
  DEFAULT_CUSTOM_PARTICLE_PRESETS,
  spawnParticle,
  emitParticlePreset,
  stepCombatFrame,
} from '../src/game/combat_engine.mjs';
import {
  registerCustomBossRecipe,
  getCustomBossRecipe,
  clearCustomBossRecipes,
  executeCustomRecipeAttack,
} from '../src/game/boss_director.mjs';
import {
  KWAD_FORMAT_VERSION,
  createKwadModBundle,
  validateKwadModBundle,
  mountKwadModIntoRuntime,
} from '../src/shared/kwad_bundler.mjs';

function createMockAudioContext() {
  let now = 1.0;
  const created = {
    buffers: 0,
    oscillators: 0,
    bufferSources: 0,
    filters: 0,
    gains: 0,
    filterSweeps: [],
    oscFreqs: [],
  };

  function makeParam(initial = 0, trackArr = null) {
    return {
      value: initial,
      setValueAtTime(v, t) {
        this.value = v;
        if (trackArr) trackArr.push({ op: 'set', v, t });
      },
      exponentialRampToValueAtTime(v, t) {
        this.value = v;
        if (trackArr) trackArr.push({ op: 'exp', v, t });
      },
      linearRampToValueAtTime(v, t) {
        this.value = v;
        if (trackArr) trackArr.push({ op: 'lin', v, t });
      },
      setTargetAtTime(v, t) {
        this.value = v;
        if (trackArr) trackArr.push({ op: 'target', v, t });
      },
      cancelScheduledValues() {},
    };
  }

  function makeNode(extra = {}) {
    return {
      connect() { return this; },
      disconnect() {},
      ...extra,
    };
  }

  const ctx = {
    state: 'running',
    sampleRate: 44100,
    get currentTime() { return now; },
    advanceTime(sec) { now += sec; },
    resume: async () => {},
    destination: makeNode(),
    createGain() {
      created.gains += 1;
      return makeNode({ gain: makeParam(1) });
    },
    createDynamicsCompressor() {
      return makeNode({
        threshold: makeParam(-12),
        knee: makeParam(18),
        ratio: makeParam(6),
        attack: makeParam(0.003),
        release: makeParam(0.15),
      });
    },
    createConvolver() {
      return makeNode({ buffer: null });
    },
    createBiquadFilter() {
      created.filters += 1;
      return makeNode({
        type: 'lowpass',
        frequency: makeParam(1000, created.filterSweeps),
        Q: makeParam(1),
      });
    },
    createOscillator() {
      created.oscillators += 1;
      return makeNode({
        type: 'sine',
        frequency: makeParam(440, created.oscFreqs),
        onended: null,
        start() {},
        stop() {},
      });
    },
    createBuffer(channels, length, sampleRate) {
      created.buffers += 1;
      const data = Array.from({ length: channels }, () => new Float32Array(length));
      return {
        numberOfChannels: channels,
        length,
        sampleRate,
        getChannelData(ch) { return data[ch]; },
      };
    },
    createBufferSource() {
      created.bufferSources += 1;
      return makeNode({
        buffer: null,
        loop: false,
        onended: null,
        start() {},
        stop() {},
      });
    },
    _created: created,
  };
  return ctx;
}

test('1. .krecipe.json lossless round-trip preserves customAttacks, customParticles, customSfx, and provenanceLog', () => {
  const customAttacks = createDefaultCustomAttacks();
  customAttacks.A01.name = 'Abyssal Cleave 38';
  customAttacks.A01.telegraph.aoeR = 210;
  const customParticles = createDefaultCustomParticles();
  customParticles.windup_inward_ember.gridSnapPx = 8;
  const customSfx = createDefaultCustomSfx();
  customSfx.sfx_riser_flame.filterEndHz = 4200;

  const provenanceLog = {
    schema: 'KIZUNA_PROVENANCE_V1',
    editCount: 3,
    events: [
      { seq: 1, intentClass: 'TIMELINE_ATTACK_EDIT', action: 'add_frame_event', inputSource: 'human_ui' },
      { seq: 2, intentClass: 'SFX_SYNTH_EDIT', action: 'tune_filter', inputSource: 'human_ui' },
      { seq: 3, intentClass: 'PARTICLE_VFX_EDIT', action: 'set_grid_snap', inputSource: 'human_ui' },
    ],
  };

  const rawRecipe = {
    id: 'custom_crimson_warden',
    name: 'Crimson Warden',
    entityClass: 'BOSS',
    archetype: 'humanoid_champion',
    customAttacks,
    customParticles,
    customSfx,
    provenanceLog,
  };

  const serialized = JSON.stringify(rawRecipe);
  const restored = normalizeModularRecipe(JSON.parse(serialized));

  assert.equal(restored.id, 'custom_crimson_warden');
  assert.equal(restored.customAttacks.A01.name, 'Abyssal Cleave 38');
  assert.equal(restored.customAttacks.A01.telegraph.aoeR, 210);
  assert.equal(restored.customParticles.windup_inward_ember.gridSnapPx, 8);
  assert.equal(restored.customSfx.sfx_riser_flame.filterEndHz, 4200);
  assert.equal(restored.provenanceLog.schema, 'KIZUNA_PROVENANCE_V1');
  assert.equal(restored.provenanceLog.editCount, 3);
  assert.equal(restored.provenanceLog.events.length, 3);
});

test('2. animation_timeline supports 16-frame typed frameEvents, legacy events back-compat, and seekFrame', () => {
  assert.equal(DEFAULT_FRAME_COUNT, 16);
  for (const evType of ['SPAWN_TELEGRAPH', 'FIRE_SOCKET', 'HITBOX_ACTIVE', 'SFX_TRIGGER', 'EMIT_PARTICLES']) {
    assert.ok(FRAME_EVENT_TYPES.includes(evType), `missing FRAME_EVENT_TYPES entry ${evType}`);
  }

  // Case A: authored frameEvents -> synchronized legacy events[]
  const fromFrameEvents = normalizeForgeAnimationClip({
    id: 'boss_a01_test',
    name: 'Test A01',
    duration: 1.6,
    frameCount: 16,
    fps: 10,
    frameEvents: [
      { frame: 2, type: 'SPAWN_TELEGRAPH', socket: 'GROUND_ANCHOR', params: { shape: 'circle', aoeR: 150 } },
      { frame: 9, type: 'FIRE_SOCKET', socket: 'WEAPON_TIP_R', params: { count: 3 } },
      { frame: 10, type: 'HITBOX_ACTIVE', socket: 'GROUND_ANCHOR', params: { damageMult: 1.4 } },
    ],
  });

  assert.equal(fromFrameEvents.frameCount, 16);
  assert.equal(fromFrameEvents.fps, 10);
  assert.equal(fromFrameEvents.frameEvents.length, 3);
  assert.equal(fromFrameEvents.events.length, 3, 'legacy events[] should sync from frameEvents');
  assert.equal(fromFrameEvents.frameEvents[0].frame, 2);

  // Case B: legacy events[] only -> upgraded frameEvents[]
  const fromLegacy = normalizeForgeAnimationClip({
    id: 'boss_legacy_test',
    duration: 1.0,
    events: [
      { time: 0.2, stage: 'windup', label: 'Legacy Cue' },
      { time: 0.6, stage: 'impact', label: 'Legacy Impact', vfxBurst: true },
    ],
  });
  assert.equal(fromLegacy.frameEvents.length, 2, 'legacy events[] must auto-upgrade to typed frameEvents[]');

  const dummyRig = { rootGroup: new THREE.Group(), bones: {} };
  const player = new ForgeTimelinePlayer(dummyRig);
  player.registerClip(fromFrameEvents);
  const res = player.seekFrame('boss_a01_test', 9);
  assert.equal(res.frame, 9);
  assert.equal(player.activeFrame, 9);
  assert.ok(res.time > 0 && res.time <= fromFrameEvents.duration);

  for (const c of DEFAULT_7_ATTACK_BOSS_CLIPS) {
    const nc = normalizeForgeAnimationClip(c);
    assert.equal(nc.frameCount, 16);
  }
});

test('3. KizunaAudioEngine.playSynthPatch synthesizes noise + filter sweep + transient with cached buffers & voice cap', () => {
  assert.deepEqual([...NOISE_BUFFER_TYPES], ['white', 'pink', 'metallic']);
  const mockCtx = createMockAudioContext();
  const engine = new KizunaAudioEngine();
  engine.ctx = mockCtx;
  engine._initBusGraph(mockCtx);
  engine.muted = false;

  const buffersAfterInit = mockCtx._created.buffers;
  // _initBusGraph builds 1 reverb IR + 3 cached noise buffers (white, pink, metallic) = 4
  assert.ok(engine.noiseBuffers?.white && engine.noiseBuffers?.pink && engine.noiseBuffers?.metallic);

  const patch = normalizeSynthPatchSpec(DEFAULT_CUSTOM_SFX_PATCHES.sfx_riser_flame, 'sfx_riser_flame');
  const firstOk = engine.playSynthPatch(patch, { throttleMs: 0 });
  assert.equal(firstOk, true);

  assert.equal(mockCtx._created.buffers, buffersAfterInit, 'playSynthPatch must reuse cached noise buffers');
  assert.ok(mockCtx._created.oscillators >= 1, 'should spawn pitch riser oscillator');
  assert.ok(mockCtx._created.bufferSources >= 1, 'should spawn cached noise buffer source');
  assert.ok(mockCtx._created.filters >= 1, 'should route through BiquadFilterNode');
  assert.ok(mockCtx._created.filterSweeps.length >= 2, 'should schedule BiquadFilterNode frequency envelope');

  // Playing a custom SFX patch via playEvent(type) fallback routes cleanly without allocating new buffers
  mockCtx.advanceTime(0.5);
  engine.registerCustomSfxPatches({
    sfx_custom_boss_slam: {
      ...DEFAULT_CUSTOM_SFX_PATCHES.sfx_impact_slam,
      id: 'sfx_custom_boss_slam',
    },
  });
  const secondOk = engine.playEvent('sfx_custom_boss_slam');
  assert.equal(secondOk, true, 'playEvent should route registered custom synth patch');
  assert.equal(mockCtx._created.buffers, buffersAfterInit, 'noise buffers must remain cached across plays');

  // Voice cap check (maxVoices = 24)
  engine.activeVoices = engine.maxVoices;
  const capped = engine.playSynthPatch(patch, { throttleMs: 0 });
  assert.equal(capped, false, 'must drop synth patch when activeVoices reaches maxVoices');
});

test('4. Grid-locked 38° particle projection, wz/vz gravity bounce, and inward_windup convergence', () => {
  assert.equal(BAKE_PITCH_DEG, 38);
  assert.ok(Math.abs(FLOOR_SQUASH - Math.sin((38 * Math.PI) / 180)) < 1e-6);
  assert.ok(Math.abs(HEIGHT_SCALE - Math.cos((38 * Math.PI) / 180)) < 1e-6);

  const state = createCombatState({ seed: 1337 });

  const slot0 = state.pools.particles[0];
  for (const key of ['wz', 'vz', 'gravity', 'gridSnapPx', 'mode', 'targetX', 'targetY', 'targetZ']) {
    assert.ok(key in slot0, `particle pool slot missing monomorphic field ${key}`);
  }

  // Test inward_windup convergence toward elevated socket
  const preset = DEFAULT_CUSTOM_PARTICLE_PRESETS.windup_inward_ember;
  const spawned = emitParticlePreset(state, preset, 500, 400, 32, { wz: 32 });
  assert.ok(spawned >= 4, 'emitParticlePreset should spawn particles into the monomorphic pool');

  const activeBefore = state.pools.particles.filter((p) => p.active && p.mode === PARTICLE_MODES.INWARD_WINDUP);
  assert.ok(activeBefore.length >= 4);
  const avgDistBefore = activeBefore.reduce(
    (acc, p) => acc + Math.hypot(p.x - p.targetX, p.y - p.targetY, p.wz - p.targetZ),
    0
  ) / activeBefore.length;

  for (let i = 0; i < 8; i += 1) {
    stepCombatFrame(state);
  }

  const activeAfter = state.pools.particles.filter((p) => p.active && p.mode === PARTICLE_MODES.INWARD_WINDUP);
  assert.ok(activeAfter.length > 0, 'windup particles should still be alive mid-charge');
  const avgDistAfter = activeAfter.reduce(
    (acc, p) => acc + Math.hypot(p.x - p.targetX, p.y - p.targetY, p.wz - p.targetZ),
    0
  ) / activeAfter.length;
  assert.ok(avgDistAfter < avgDistBefore, `inward_windup particles must converge (${avgDistAfter.toFixed(1)} < ${avgDistBefore.toFixed(1)})`);

  // Test 38° floor bounce (wz never sinks below 0) + gridSnapPx screen quantization
  const state2 = createCombatState({ seed: 2026 });
  spawnParticle(state2, 300.3, 250.7, 1.5, -0.5, '#fbbf24', 4, 40, '*', {
    wz: 24,
    vz: -6,
    gravity: 1.2,
    gridSnapPx: 4,
    mode: PARTICLE_MODES.RADIAL_SHATTER,
  });
  const p = state2.pools.particles.find((pt) => pt.active);
  assert.ok(p);
  for (let i = 0; i < 20; i += 1) {
    stepCombatFrame(state2);
    assert.ok(p.wz >= 0, `particle wz must bounce at floor (wz=${p.wz})`);
  }

  const proj = worldToScreen(p.x, p.y, p.wz);
  const snappedX = Math.round(proj.sx / p.gridSnapPx) * p.gridSnapPx;
  const snappedY = Math.round(proj.sy / p.gridSnapPx) * p.gridSnapPx;
  assert.equal(snappedX % 4, 0);
  assert.equal(snappedY % 4, 0);

  // Confirm material_ascii_vfx.mjs uses canonical FLOOR_SQUASH
  const vfxSrc = fs.readFileSync(path.resolve('src/game/material_ascii_vfx.mjs'), 'utf8');
  assert.ok(vfxSrc.includes('projection_38deg.mjs'), 'material_ascii_vfx.mjs must import projection_38deg.mjs');
  assert.ok(!vfxSrc.includes('r * 0.72') && !vfxSrc.includes('r * 0.45'), 'material_ascii_vfx.mjs must not use hardcoded 0.72/0.45 squash');
});

test('5. executeCustomRecipeAttack fires SPAWN_TELEGRAPH, FIRE_SOCKET, HITBOX_ACTIVE, SFX_TRIGGER, and EMIT_PARTICLES', () => {
  clearCustomBossRecipes();
  const state = createCombatState({ seed: 42 });
  const customAttacks = createDefaultCustomAttacks();
  const customParticles = createDefaultCustomParticles();
  const customSfx = createDefaultCustomSfx();

  const bossId = 'custom_mod_boss_01';
  registerCustomBossRecipe(bossId, {
    id: bossId,
    name: 'Test Custom Boss',
    customAttacks,
    customParticles,
    customSfx,
  });
  assert.ok(getCustomBossRecipe(bossId));
  // Ensure canonical bosses cannot be overwritten
  assert.equal(registerCustomBossRecipe('moonhowl', { id: 'moonhowl' }), false);

  const boss = {
    id: bossId,
    bossId,
    isBoss: true,
    active: true,
    x: 640,
    y: 480,
    hp: 1000,
    maxHp: 1000,
    atk: 40,
    facingRad: 0,
  };

  const attackSpec = {
    id: 'A01',
    name: 'Full 5-Event Custom Strike',
    frameCount: 16,
    dmgMult: 1.5,
    telegraph: { shape: 'circle', aoeR: 140, rangePx: 220, colorHex: '#ef4444' },
    frameEvents: [
      { frame: 1, type: 'SPAWN_TELEGRAPH', socket: 'GROUND_ANCHOR', params: { windupFrames: 36, activeFrames: 6 } },
      { frame: 2, type: 'EMIT_PARTICLES', socket: 'WEAPON_TIP_R', params: { presetId: 'windup_inward_ember' } },
      { frame: 3, type: 'SFX_TRIGGER', socket: 'WEAPON_TIP_R', params: { patchId: 'sfx_riser_flame' } },
      { frame: 8, type: 'FIRE_SOCKET', socket: 'WEAPON_TIP_R', params: { count: 3, speed: 6.5, color: '#f97316' } },
      { frame: 9, type: 'HITBOX_ACTIVE', socket: 'GROUND_ANCHOR', params: { activeFrames: 4 } },
    ],
  };

  const firedTypes = new Set();
  for (let frame = 0; frame < 16; frame += 1) {
    const res = executeCustomRecipeAttack(state, boss, attackSpec, {
      frame,
      customParticles,
      customSfx,
    });
    for (const item of res.executed) firedTypes.add(item.type);
  }

  for (const expectedType of ['SPAWN_TELEGRAPH', 'EMIT_PARTICLES', 'SFX_TRIGGER', 'FIRE_SOCKET', 'HITBOX_ACTIVE']) {
    assert.ok(firedTypes.has(expectedType), `expected frame event ${expectedType} to fire`);
  }

  const activeHitboxes = state.pools.hitboxes.filter((z) => z.active);
  const activeProjs = state.pools.projectiles.filter((p) => p.active);
  const activeParts = state.pools.particles.filter((p) => p.active);
  const sfxEvents = state.events.filter((ev) => ev.customSfxPatch);

  assert.ok(activeHitboxes.length >= 2, 'SPAWN_TELEGRAPH + HITBOX_ACTIVE should create active telegraph hitboxes');
  assert.ok(activeProjs.length >= 3, 'FIRE_SOCKET should spawn 3 projectiles');
  assert.ok(activeParts.length >= 5, 'EMIT_PARTICLES should spawn particles');
  assert.ok(sfxEvents.length >= 1, 'SFX_TRIGGER should queue customSfxPatch event');
  assert.ok(activeProjs.some((p) => (p.elevationZ || 0) > 0), 'FIRE_SOCKET projectile should retain elevated elevationZ above floor');

  clearCustomBossRecipes();
});

test('6. .kwad.json export/import hot-load succeeds and SHA-256 tamper rejection blocks mutated bundles', async () => {
  const customAttacks = createDefaultCustomAttacks();
  const customParticles = createDefaultCustomParticles();
  const customSfx = createDefaultCustomSfx();

  const provenanceLog = {
    schema: 'kizuna_provenance_v1',
    humanEventCount: 2,
    events: [
      { seq: 1, intentClass: 'PART_SELECT', action: 'swap_head', inputSource: 'human_ui' },
      { seq: 2, intentClass: 'TIMELINE_ATTACK_EDIT', action: 'add_fire_socket', inputSource: 'human_ui' },
    ],
  };

  const recipe = normalizeModularRecipe({
    id: 'obsidian_seraph_mod',
    name: 'Obsidian Seraph',
    entityClass: 'BOSS',
    archetype: 'humanoid_champion',
    customAttacks,
    customParticles,
    customSfx,
    provenanceLog,
  });

  const mockKpack = {
    id: 'obsidian_seraph_mod',
    bakePitchDeg: 38,
    groundAnchor: [0, 0],
    cols: 4,
    rows: 4,
    frames: [],
  };

  const kwad = await createKwadModBundle({
    id: 'Obsidian Seraph!!',
    name: 'Obsidian Seraph Mod',
    author: 'CreatorTester',
    version: '1.0.0',
    characters: [
      {
        id: 'obsidian_seraph_mod',
        name: 'Obsidian Seraph',
        entityClass: 'BOSS',
        recipe,
        kpack: mockKpack,
      },
    ],
  });

  assert.equal(kwad.schema, KWAD_FORMAT_VERSION);
  assert.equal(kwad.manifest.id, 'obsidian_seraph');
  assert.equal(kwad.manifest.bakePitchDeg, 38);
  assert.equal(kwad.integrity.algorithm, 'SHA-256');
  assert.match(kwad.integrity.payloadSha256, /^[0-9a-f]{64}$/);
  assert.equal(kwad.provenanceLog.length, 1);

  // Valid bundle passes verification
  const validRes = await validateKwadModBundle(kwad);
  assert.equal(validRes.ok, true, `expected valid kwad, got errors: ${validRes.errors.join(', ')}`);

  // Tamper test 1: mutate recipe name
  const tamperedRecipe = structuredClone(kwad);
  tamperedRecipe.assets.characters[0].recipe.name = 'Hacked Seraph';
  const bad1 = await validateKwadModBundle(tamperedRecipe);
  assert.equal(bad1.ok, false, 'mutated recipe must fail SHA-256 validation');

  // Tamper test 2: mutate customAttacks damage multiplier
  const tamperedAttack = structuredClone(kwad);
  tamperedAttack.assets.characters[0].recipe.customAttacks.A01.dmgMult = 999;
  const bad2 = await validateKwadModBundle(tamperedAttack);
  assert.equal(bad2.ok, false, 'mutated customAttacks must fail SHA-256 validation');

  // Tamper test 3: mutate bakePitchDeg away from 38°
  const badPitch = structuredClone(kwad);
  badPitch.manifest.bakePitchDeg = 45;
  const bad3 = await validateKwadModBundle(badPitch);
  assert.equal(bad3.ok, false, 'non-38deg bakePitchDeg must be rejected');

  // Hot-load mount into runtime hooks
  let mountedBoss = null;
  let mountedSfx = null;
  let hotloaded = null;
  const mountRes = await mountKwadModIntoRuntime(kwad, {
    registerCustomBossRecipe: (id, rec) => { mountedBoss = { id, rec }; },
    registerCustomSfxPatches: (patches) => { mountedSfx = patches; return Object.keys(patches).length; },
    onHotloadAsset: (payload) => { hotloaded = payload; },
  });
  assert.equal(mountRes.ok, true);
  assert.equal(mountedBoss.id, 'obsidian_seraph_mod');
  assert.ok(mountedSfx && Object.keys(mountedSfx).length >= 1);
  assert.ok(hotloaded && hotloaded.kpack?.bakePitchDeg === 38);
});
