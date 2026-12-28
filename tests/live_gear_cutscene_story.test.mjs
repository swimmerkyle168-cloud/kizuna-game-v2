import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import {
  buildAppearanceCacheKey,
  extractEquippedVisualKeys,
} from '../src/game/live_hero_ascii_baker.mjs';
import {
  renderHeroPortraitWithAppearance,
  getCachedPortraitPedestalStamp,
} from '../src/game/hero_avatar_rig.mjs';
import {
  UNIVERSAL_ANIM_STATES,
  ACTING_ANIM_STATES,
  isActingAnimState,
  resolveActingPose,
} from '../src/game/universal_animation_controller.mjs';
import {
  SCENE_BLOCK_SLOTS,
  MILESTONE_BOSS_CUES,
  createPresentationState,
  refreshCinematicCast,
  drawLiveHeroActor,
  startArenaSceneBlock,
  stepBossCueFrame,
  fastForwardBossCue,
  skipBossCue,
} from '../src/game/cinematics_tutorial.mjs';
import { BOSS_MOTIFS_30 } from '../src/game/audio_engine.mjs';
import { createCombatState, stepCombatFrame } from '../src/game/combat_engine.mjs';
import { selectStoryBeatForRun } from '../src/game/dacerd_story.mjs';
import { migrateAndSanitizeSave, createDefaultSaveData } from '../src/game/save_codex.mjs';
import { buildCloudSaveDocument } from '../src/game/cloud_save.mjs';
import {
  CITADEL_31_WAVES,
  REGULAR_24_BOSS_IDS,
  SECRET_BOSS_IDS,
  createRunSchedule,
} from '../src/game/boss_director.mjs';

function createMockCanvas2dContext() {
  const ops = [];
  let fillStyle = '#000000';
  let strokeStyle = '#000000';
  return {
    ops,
    set fillStyle(v) { fillStyle = v; ops.push({ op: 'fillStyle', v }); },
    get fillStyle() { return fillStyle; },
    set strokeStyle(v) { strokeStyle = v; ops.push({ op: 'strokeStyle', v }); },
    get strokeStyle() { return strokeStyle; },
    lineWidth: 1,
    globalAlpha: 1,
    font: '12px monospace',
    textAlign: 'left',
    textBaseline: 'alphabetic',
    imageSmoothingEnabled: false,
    save() { ops.push({ op: 'save' }); },
    restore() { ops.push({ op: 'restore' }); },
    translate(x, y) { ops.push({ op: 'translate', x, y }); },
    rotate(r) { ops.push({ op: 'rotate', r }); },
    scale(x, y) { ops.push({ op: 'scale', x, y }); },
    beginPath() { ops.push({ op: 'beginPath' }); },
    closePath() {},
    moveTo(x, y) { ops.push({ op: 'moveTo', x, y }); },
    lineTo(x, y) { ops.push({ op: 'lineTo', x, y }); },
    ellipse(x, y, rx, ry) { ops.push({ op: 'ellipse', x, y, rx, ry }); },
    arc(x, y, r) { ops.push({ op: 'arc', x, y, r }); },
    rect(x, y, w, h) { ops.push({ op: 'rect', x, y, w, h }); },
    clip() {},
    fill() { ops.push({ op: 'fill', fillStyle }); },
    stroke() { ops.push({ op: 'stroke', strokeStyle }); },
    fillRect(x, y, w, h) { ops.push({ op: 'fillRect', x, y, w, h, fillStyle }); },
    strokeRect(x, y, w, h) { ops.push({ op: 'strokeRect', x, y, w, h, strokeStyle }); },
    clearRect(x, y, w, h) { ops.push({ op: 'clearRect', x, y, w, h }); },
    fillText(t, x, y) { ops.push({ op: 'fillText', t: String(t), x, y, fillStyle }); },
    setLineDash() {},
    drawImage() { ops.push({ op: 'drawImage' }); },
    createRadialGradient() {
      ops.push({ op: 'createRadialGradient' });
      return { addColorStop() {} };
    },
  };
}

test('Live-equipped gear updates hero bake cache key, cutscene hero render, and portrait pedestal avoids per-call radial gradient', () => {
  const baseApp = {
    hairStyle: 'classic_swept',
    hairColor: 'obsidian',
    paletteId: 'obsidian_gold',
    bladeFinish: 'citadel_steel',
    torso: 'citadel_tunic',
    headgear: 'none',
  };

  const kBase = buildAppearanceCacheKey('sev', baseApp, 'S', {
    weaponType: 'Sword',
    bladeFinish: 'citadel_steel',
    formId: 'base',
  });
  const kArmorSwap = buildAppearanceCacheKey('sev', baseApp, 'S', {
    armor: 'obsidian_plate',
    helm: 'gold_circlet',
    formId: 'base',
    weaponType: 'Sword',
    bladeFinish: 'citadel_steel',
  });
  const kWeaponFormSwap = buildAppearanceCacheKey('sev', baseApp, 'S', {
    armor: 'obsidian_plate',
    helm: 'gold_circlet',
    formId: 'crimson_vanguard',
    weaponType: 'Greatsword',
    bladeFinish: 'glacial_ice',
  });

  assert.notEqual(kBase, kArmorSwap, 'changing armor/helm must invalidate hero appearance cache key');
  assert.notEqual(kArmorSwap, kWeaponFormSwap, 'changing weaponType/bladeFinish/formId must invalidate hero appearance cache key');

  const visKeys = extractEquippedVisualKeys(baseApp, {
    equipped: {
      leftArm: { id: 'ice_greatsword', type: 'Greatsword', element: 'ice' },
      neck: { id: 'rime_amulet', type: 'Charm' },
    },
    formId: 'rime_sovereign',
    bladeFinish: 'glacial_ice',
  });
  assert.equal(visKeys.weaponId, 'ice_greatsword');
  assert.equal(visKeys.bladeFinish, 'glacial_ice');
  assert.equal(visKeys.formId, 'rime_sovereign');

  // Verify drawLiveHeroActor renders through renderHeroAvatarRig and reflects weapon/bladeFinish changes
  const testLight = { lightId: 'test_torch', sourcePosition: { x: 260, y: 120 }, radius: 240, intensity: 0.9, sourceRadius: 16 };
  const ctxA = createMockCanvas2dContext();
  const castA = refreshCinematicCast({
    heroState: {
      heroBase: 'sev',
      name: 'Happi',
      appearance: { ...baseApp, bladeFinish: 'citadel_steel' },
      weaponType: 'Sword',
      bladeFinish: 'citadel_steel',
      element: 'physical',
      formId: 'base',
      equipped: { leftArm: { id: 'iron_sword', name: 'Iron Sword', type: 'Sword', element: 'physical' } },
      weaponSockets: { rightHand: { x: 10, y: -12 } },
      actingState: 'POSE_READY',
    },
  });
  drawLiveHeroActor(ctxA, castA.hero, 320, 220, 120, 'NE', testLight, 0.44, 12);

  const ctxB = createMockCanvas2dContext();
  const castB = refreshCinematicCast({
    heroState: {
      heroBase: 'sev',
      name: 'Happi',
      appearance: { ...baseApp, bladeFinish: 'glacial_ice' },
      weaponType: 'Staff',
      bladeFinish: 'glacial_ice',
      element: 'ice',
      formId: 'rime_sovereign',
      equipped: { leftArm: { id: 'glacial_staff', name: 'Glacial Staff', type: 'Staff', element: 'ice' } },
      weaponSockets: { rightHand: { x: 14, y: -18 } },
      actingState: 'POSE_CHANNEL',
    },
  });
  drawLiveHeroActor(ctxB, castB.hero, 320, 220, 120, 'NE', testLight, 0.44, 12);

  const colorsA = new Set(ctxA.ops.filter((o) => o.op === 'fillStyle' || o.op === 'strokeStyle').map((o) => o.v));
  const colorsB = new Set(ctxB.ops.filter((o) => o.op === 'fillStyle' || o.op === 'strokeStyle').map((o) => o.v));
  assert.ok(ctxA.ops.length > 20, 'cutscene hero draw must emit rig draw commands');
  assert.ok(colorsB.has('#7dd3fc') || colorsB.has('#e0f2fe'), 'glacial_ice bladeFinish / ice weapon glint must appear in cutscene render');
  assert.notDeepEqual(Array.from(colorsA), Array.from(colorsB), 'weapon/bladeFinish change must visually change cutscene hero render');

  // Verify portrait pedestal no longer allocates per-call ctx.createRadialGradient
  const portraitCtx = createMockCanvas2dContext();
  renderHeroPortraitWithAppearance(portraitCtx, 220, 220, 'sev', baseApp, 8, { formId: 'base' });
  const gradCalls = portraitCtx.ops.filter((o) => o.op === 'createRadialGradient');
  assert.equal(gradCalls.length, 0, 'renderHeroPortraitWithAppearance must not call ctx.createRadialGradient per call');
  assert.equal(getCachedPortraitPedestalStamp(220, 220, '#d4a938'), null, 'Node headless env safely skips offscreen canvas creation');
});

test('Acting states, universal 30-boss scene block sequencer, and controlsLocked pause handoff', () => {
  const expectedActing = ['POSE_READY', 'POSE_KNEEL', 'POSE_TAUNT', 'POSE_CHANNEL', 'POSE_SUMMON', 'POSE_DESCEND'];
  for (const st of expectedActing) {
    assert.equal(UNIVERSAL_ANIM_STATES[st], st);
    assert.ok(ACTING_ANIM_STATES.includes(st));
    assert.equal(isActingAnimState(st), true);

    const heroPose = resolveActingPose(st, 'hero', 0.5, 30);
    const bossPose = resolveActingPose(st, 'boss', 0.5, 30);
    assert.equal(heroPose.stateId, st);
    assert.equal(bossPose.stateId, st);
    assert.ok(typeof bossPose.kpackClip === 'string' && bossPose.kpackClip.length > 0);
  }

  // All 30 bosses in BOSS_MOTIFS_30 must be wired into MILESTONE_BOSS_CUES
  const motifBossIds = Object.keys(BOSS_MOTIFS_30);
  assert.equal(motifBossIds.length, 30, 'BOSS_MOTIFS_30 must contain all 30 bosses');
  for (const bossId of motifBossIds) {
    const cue = MILESTONE_BOSS_CUES[bossId];
    assert.ok(cue, `MILESTONE_BOSS_CUES must define intro/outro beat for boss "${bossId}"`);
    assert.equal(cue.motifId, BOSS_MOTIFS_30[bossId].id, `motifId for "${bossId}" must match BOSS_MOTIFS_30`);
    assert.ok(isActingAnimState(cue.introActingState), `${bossId} introActingState must be a valid acting state`);
    assert.ok(isActingAnimState(cue.outroActingState), `${bossId} outroActingState must be a valid acting state`);
  }

  assert.deepEqual(Array.from(SCENE_BLOCK_SLOTS), ['floor_arrival', 'boss_intro', 'boss_outro', 'floor_descent']);

  const pres = createPresentationState({ skipOpening: true, skipTutorial: true });
  const combat = createCombatState({ heroBase: 'sev', seed: 12345 });
  const boss = { id: 99, isBoss: true, bossId: 'moonhowl', name: 'Moonhowl', x: 740, y: 310, hp: 900, maxHp: 900, dead: false };
  combat.enemies.push(boss);

  const started = startArenaSceneBlock(pres, 'boss_intro', {
    bossEntity: boss,
    bossId: 'moonhowl',
    heroEntity: combat.player,
    floor: 5,
    rotationTier: 1,
  });
  assert.equal(started.slot, 'boss_intro');
  assert.equal(started.controlsLocked, true);
  assert.equal(started.motifId, BOSS_MOTIFS_30.moonhowl.id);

  const startPlayerX = combat.player.x;
  combat.input.right = true;
  combat.input.fire = true;
  let bossDirectorCalls = 0;
  const step1 = stepBossCueFrame(pres, combat.enemies, combat.player);
  assert.equal(step1.active, true);
  assert.equal(step1.controlsLocked, true);
  assert.ok(step1.letterboxRatio > 0, 'boss_intro must open widescreen letterbox bars');
  assert.equal(boss.actingState, MILESTONE_BOSS_CUES.moonhowl.introActingState);

  stepCombatFrame(combat, () => { bossDirectorCalls++; }, [], { controlsLocked: step1.controlsLocked });
  assert.equal(bossDirectorCalls, 0, 'boss AI must stay paused while controlsLocked is true');
  assert.equal(combat.player.x, startPlayerX, 'player movement must be paused while controlsLocked is true');
  assert.ok(combat.player.animTime > 0, 'ambient animTime must continue ticking at 60 Hz during locked cutscene');

  // Fast-forward then skip cleanly hands back control
  fastForwardBossCue(pres, 4);
  const step2 = stepBossCueFrame(pres, combat.enemies, combat.player);
  assert.ok(step2.active);
  skipBossCue(pres, combat.enemies, combat.player);
  assert.equal(pres.bossCue.active, false);
  assert.equal(pres.bossCue.controlsLocked, false);
  assert.equal(boss.actingState, null);

  stepCombatFrame(combat, () => { bossDirectorCalls++; }, [], { controlsLocked: false });
  assert.equal(bossDirectorCalls, 1, 'boss AI must resume immediately after skip handoff');
  assert.ok(combat.player.x > startPlayerX, 'player movement must resume immediately after skip handoff');
});

test('selectStoryBeatForRun prioritizes Rotation 2 rematch > equipped tags > rotation depth > wave fallback', () => {
  const defeatedHistory = [
    { floor: 2, rotationTier: 1, bossId: 'frost', weaponType: 'Sword', element: 'fire' },
  ];

  // Priority 1: Rematch awareness beats equipped relic/element and depth
  const rematchBeat = selectStoryBeatForRun({
    floor: 21,
    rotationTier: 2,
    bossId: 'frost',
    defeatedHistory,
    equipped: { leftArm: { id: 'mythic_blade', rarity: 'Mythic', element: 'fire' } },
    element: 'fire',
  });
  assert.equal(rematchBeat.priority, 1);
  assert.equal(rematchBeat.reason, 'rematch');
  assert.equal(rematchBeat.speaker, 'Frost');
  assert.match(rematchBeat.title, /Rematch/i);

  // Priority 2: Live equipped boss relic beats rotation depth and fallback
  const relicBeat = selectStoryBeatForRun({
    floor: 16,
    rotationTier: 2,
    bossId: 'gargantua',
    defeatedHistory,
    equipped: { leftArm: { id: 'boss_relic_axe', rarity: 'Mythic', element: 'fire' } },
  });
  assert.equal(relicBeat.priority, 2);
  assert.equal(relicBeat.reason, 'equipped_boss_relic');

  // Priority 2b: Elemental tag when boss_relic beat already seen
  const elemBeat = selectStoryBeatForRun({
    floor: 16,
    rotationTier: 2,
    bossId: 'gargantua',
    defeatedHistory,
    seenTriggers: ['story:tag:boss_relic'],
    equipped: { leftArm: { id: 'frost_edge', rarity: 'Rare', element: 'ice' } },
  });
  assert.equal(elemBeat.priority, 2);
  assert.equal(elemBeat.reason, 'equipped_element');

  // Priority 3: Rotation 2 depth beat when no rematch and tags already seen
  const depthBeat = selectStoryBeatForRun({
    floor: 16,
    rotationTier: 2,
    bossId: 'gargantua',
    defeatedHistory,
    seenTriggers: ['story:tag:boss_relic', 'story:tag:elem:ice'],
  });
  assert.equal(depthBeat.priority, 3);
  assert.equal(depthBeat.reason, 'rotation_depth');

  // Priority 4: Fallback DACERD_STORY wave beat
  const fallbackBeat = selectStoryBeatForRun({
    floor: 4,
    rotationTier: 1,
    bossId: 'isoka',
    defeatedHistory: [],
  });
  assert.equal(fallbackBeat.priority, 4);
  assert.equal(fallbackBeat.reason, 'wave_fallback');
  assert.equal(fallbackBeat.speaker, 'Isoka');
});

test('activeRun round-trips defeatedHistory and seenTriggers through save_codex and cloud_save', () => {
  const rawSave = createDefaultSaveData();
  rawSave.activeRun = {
    wave: 21,
    mainLevelIndex: 21,
    mainLevelsCompleted: 20,
    secretLevelsCompleted: 0,
    totalLevelsCompleted: 20,
    ngPlus: 0,
    runSeed: 987654,
    heroBase: 'sev',
    gold: 420,
    equipped: { neck: null, leftArm: null, rightArm: null },
    backpack: [],
    kills: 88,
    defeatedHistory: [
      { floor: 2, rotationTier: 1, bossId: 'frost', weaponType: 'Sword', element: 'fire' },
      { floor: 5, rotationTier: 1, bossId: 'moonhowl', weaponType: 'Greatsword', element: 'lightning' },
    ],
    seenTriggers: ['opening_citadel_descent', 'scene:boss_intro:frost:f2:r1', 'story:tag:boss_relic'],
  };

  const sanitized = migrateAndSanitizeSave(rawSave);
  assert.equal(sanitized.activeRun.defeatedHistory.length, 2);
  assert.deepEqual(sanitized.activeRun.defeatedHistory[0], {
    floor: 2,
    rotationTier: 1,
    bossId: 'frost',
    weaponType: 'Sword',
    element: 'fire',
  });
  assert.deepEqual(sanitized.activeRun.seenTriggers, [
    'opening_citadel_descent',
    'scene:boss_intro:frost:f2:r1',
    'story:tag:boss_relic',
  ]);

  const cloudDoc = buildCloudSaveDocument(sanitized, 'uid_test_123', 'Manual Backup');
  assert.equal(cloudDoc.payload.activeRun.defeatedHistory.length, 2);
  assert.equal(cloudDoc.payload.activeRun.defeatedHistory[1].bossId, 'moonhowl');
  assert.deepEqual(cloudDoc.payload.activeRun.seenTriggers, sanitized.activeRun.seenTriggers);
});

test('Projection math hygiene and 15+15+Twin boss schedule reconciliation', () => {
  // Verify 30-boss clean partition: 24 regular + 4 secret + 2 twin = 30
  assert.equal(REGULAR_24_BOSS_IDS.length, 24);
  assert.equal(SECRET_BOSS_IDS.length, 4);
  assert.ok(SECRET_BOSS_IDS.includes('hollowwarden'));
  for (const sec of SECRET_BOSS_IDS) {
    assert.equal(REGULAR_24_BOSS_IDS.includes(sec), false, `secret boss ${sec} must not be in REGULAR_24_BOSS_IDS`);
  }

  // Verify CITADEL_31_WAVES is clean 15 + 15 + Twin with zero legacy swarm desyncs
  assert.equal(CITADEL_31_WAVES.length, 31);
  const rot1 = CITADEL_31_WAVES.slice(0, 15);
  const rot2 = CITADEL_31_WAVES.slice(15, 30);
  const finale = CITADEL_31_WAVES[30];

  assert.equal(new Set(rot1.map((w) => w.bosses[0])).size, 15, 'Rotation 1 (Floors 1-15) must have 15 distinct bosses');
  assert.equal(new Set(rot2.map((w) => w.bosses[0])).size, 15, 'Rotation 2 (Floors 16-30) must have 15 distinct bosses');
  const counts = {};
  for (const w of [...rot1, ...rot2]) {
    assert.equal(w.kind, 'boss', `Floor ${w.wave} must be kind: 'boss' (no legacy swarm desync)`);
    const bid = w.bosses[0];
    assert.ok(REGULAR_24_BOSS_IDS.includes(bid), `Floor ${w.wave} boss "${bid}" must belong to REGULAR_24_BOSS_IDS`);
    counts[bid] = (counts[bid] || 0) + 1;
    assert.ok(counts[bid] <= 2, `Boss "${bid}" must appear at most twice across Floors 1-30`);
  }
  assert.equal(finale.kind, 'twin');
  assert.deepEqual(finale.bosses, ['pip', 'pop']);

  const sched = createRunSchedule(20260401, 0);
  assert.equal(sched.levels.length, 31);
  assert.equal(sched.levels[0].wave, 1);
  assert.equal(sched.levels[15].wave, 16);
  assert.equal(sched.levels[30].wave, 31);

  // Verify single-source 38° projection math in live_hero_ascii_baker.mjs and kizuna_stage2_combat_2d.mjs
  const bakerSrc = fs.readFileSync(path.resolve('src/game/live_hero_ascii_baker.mjs'), 'utf8');
  assert.match(bakerSrc, /import\s*\{[^}]*pitchPoint38[^}]*\}\s*from\s*'\.\.\/shared\/projection_38deg\.mjs'/);
  assert.match(bakerSrc, /pitchPoint38\(/);

  const stage2Src = fs.readFileSync(path.resolve('src/shared/kizuna_stage2_combat_2d.mjs'), 'utf8');
  assert.match(stage2Src, /import\s*\{[^}]*FLOOR_SQUASH[^}]*\}\s*from\s*'\.\/projection_38deg\.mjs'/);
  assert.equal(/spec\.aoeR\s*\*\s*0\.64\s*\*\s*s/.test(stage2Src), false, 'hardcoded 0.64 squash must be replaced by FLOOR_SQUASH');
});

test('KIZUNA.html module imports resolve cleanly and Service Worker serves .mjs network-first', async () => {
  const html = fs.readFileSync(path.resolve('KIZUNA.html'), 'utf8');
  const re = /import\s+\{([^}]+)\}\s+from\s+['"](\/src\/[^'"]+)['"]/g;
  let match;
  let checked = 0;
  while ((match = re.exec(html)) !== null) {
    const names = match[1]
      .split(',')
      .map((s) => s.trim().split(/\s+as\s+/)[0].trim())
      .filter(Boolean);
    const modUrl = new URL(`..${match[2]}`, import.meta.url);
    const mod = await import(modUrl.href);
    for (const name of names) {
      checked += 1;
      assert.ok(name in mod, `Missing export "${name}" in ${match[2]}`);
    }
  }
  assert.ok(checked >= 150, `Expected >= 150 imported bindings checked, got ${checked}`);

  const swSrc = fs.readFileSync(path.resolve('public/sw.js'), 'utf8');
  assert.doesNotMatch(swSrc, /CACHE_NAME\s*=\s*['"]kizuna-runtime-v1['"]/, 'Service Worker must bump past legacy kizuna-runtime-v1 cache');
  assert.match(swSrc, /\.endsWith\(['"]\.mjs['"]\)/, 'Service Worker must route .mjs modules network-first');
  assert.match(swSrc, /url\.pathname\.startsWith\(['"]\/src\/['"]\)/, 'Service Worker must route /src/ modules network-first');
});

