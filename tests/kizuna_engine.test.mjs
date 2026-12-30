import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import {
  createSeededRng, getBiomeForWave, KIRBY_8_DROP_SKILLS, KIRBY_COMBO_NAMES,
  resolveDropComboSpec, DROP_SKILL_RADIUS_RULES, D2_IAS_BREAKPOINTS_PCT,
  calcD2BreakpointTierPct, calcStarMultiplier, calcSignatureStarMultiplier,
  SECRET_SIGNS, LOCKED_SACRED_VICTORY_LINE, BITTERSWEET_TRUE_ENDING_LINE,
  resolveEndingDialogue, calcNgAutoWeaponScale,
} from '../src/game/contracts.mjs';
import {
  encodePackedFrameToRle, decodeRleFrameToSpans, rasterizeRleFrameToCanvas, KpackStreamer,
} from '../src/game/kpack_streamer.mjs';
import {
  pointTestCombatShape, evaluateHitAndGraze, calcAttackPeriodFrames, calcD2BreakpointPeriodFrames,
  createCombatState, resetCombatInputs, stepCombatFrame, triggerBufferedAction,
  spawnProjectile, applyDamageToEnemy, applyDamageToPlayer, equipDropSkill, toggleDropSkillLock,
  getEffectiveDropSkillState, executeDropSkillRelease, startSpaceInvadersMode, stepSpaceInvadersFrame,
} from '../src/game/combat_engine.mjs';
import {
  BOSS_CATALOG_28, SECRET_BOSS_CATALOG, REGULAR_24_BOSS_IDS, CITADEL_31_WAVES, createDirectorState,
  createRunSchedule, assignSignWavesForSchedule, getMainLevelEncounterDef, spawnWaveEncounter, stepBossDirector, isWaveCleared,
  getWaveDefinition, isExcelSlotTbd, spawnSecretGatekeeperEncounter, spawnSecretStormEncounter,
  LEGACY_WAVE15_PORKKING_DISABLED,
} from '../src/game/boss_director.mjs';
import {
  MASTER_233_ITEMS_CATALOG, AFFIX_POOL_59, BOSS_SIGNATURE_LOOT_TABLES,
  createStarterEconomy, computeLoadoutStats, rollLootDropForWave,
  equipItemFromEconomy, sellItemForGold, gambleMysteryItem,
  rollItemStats, rollRandomD2Item, applyStarUpgrade, rollBossSignatureDrop,
} from '../src/game/loot_economy.mjs';
import {
  createDefaultSaveData, migrateAndSanitizeSave, loadSaveData, writeSaveData,
  recordBossDefeat, recordDiscoveredItem, exportSaveJson, importSaveJson,
} from '../src/game/save_codex.mjs';
import { DACERD_STORY, typographicQuotes, getDacerLoreForWave } from '../src/game/dacerd_story.mjs';
import {
  KizunaAudioEngine, BANANA_MOTIF_ID, BOSS_MOTIFS_21, BOSS_MOTIFS_30, TERRAIN_MOTIFS_7,
} from '../src/game/audio_engine.mjs';
import {
  createPresentationState, MILESTONE_BOSS_CUES, startMilestoneBossCue,
  startRotationTransitionCue, stepBossCueFrame,
} from '../src/game/cinematics_tutorial.mjs';

test('1. RLE encode/decode round-trip and tight-crop + LRU cap', () => {
  const palette = [];
  const lookup = new Map();
  const sample = {
    cols: 12, rows: 8,
    g: '            ' + '   /\\       ' + '  <**>      ' + '   \\/       ' + '            '.repeat(4),
    p: ['#38bdf8', '#facc15'], ci: [0, 0, 0, 1, 1, 0, 0, 0],
  };
  const rle = encodePackedFrameToRle(sample, lookup, palette);
  const dec = decodeRleFrameToSpans(rle, palette);
  assert.equal(dec.cols, 12);
  assert.equal(dec.rows, 8);
  assert.ok(dec.spans.length >= 3);

  const cropped = rasterizeRleFrameToCanvas(rle, palette, 2.6, 4.05);
  assert.ok(cropped.width < cropped.fullW);
  assert.ok(cropped.height < cropped.fullH);

  const garg = JSON.parse(fs.readFileSync(path.resolve('models/pack/boss_gargantua.kpack.json'), 'utf8'));
  const gDec = decodeRleFrameToSpans(garg.attacks.S.A01[0], garg.palette);
  assert.ok(gDec.spans.length > 50);

  const streamer = new KpackStreamer('/models/pack', 16);
  for (let i = 0; i < 24; i++) streamer.getFrameBitmap('boss_gargantua', `f_${i}`, rle, palette);
  assert.equal(streamer.getCacheStats().cachedBitmaps, 16);
});

test('2. 85% bullet-hell inner hurtbox grace (no dodge graze bonus or CDR)', () => {
  const r = 20;
  // Inner hurtbox = 20 * 0.85 = 17px. Projectile radius 5 -> hit when dist <= 22, harmless miss when dist > 22.
  assert.equal(evaluateHitAndGraze(0, 0, r, { kind: 'circle', x: 23, y: 0, radius: 5 }), 'miss');
  assert.equal(evaluateHitAndGraze(0, 0, r, { kind: 'circle', x: 20, y: 0, radius: 5 }), 'hit');
  assert.equal(evaluateHitAndGraze(0, 0, r, { kind: 'circle', x: 26, y: 0, radius: 5 }), 'miss');
  assert.equal(pointTestCombatShape(50, 0, 5, { kind: 'capsule', x: 0, y: 0, length: 100, radius: 10, angle: 0 }), true);
  assert.equal(pointTestCombatShape(80, 0, 5, { kind: 'ring_arc', x: 0, y: 0, innerRadius: 60, outerRadius: 100, angle: 0, halfAngle: 0.4 }), true);
  assert.equal(pointTestCombatShape(0, 80, 5, { kind: 'ring_arc', x: 0, y: 0, innerRadius: 60, outerRadius: 100, angle: 0, halfAngle: 0.2 }), false);

  const st = createCombatState({ rng: createSeededRng(42) });
  st.player.x = 400; st.player.y = 400;
  st.player.dashCooldownFrames = 180;
  st.player.framesSinceLastDash = 10;
  for (let i = 0; i < 8; i++) {
    // 14.5px offset lies inside outer 15% grace rim (15 * 0.85 = 12.75 < 14.0 <= 15.0)
    spawnProjectile(st, { owner: 'enemy', x: 400 + 14.5, y: 400, vx: 0, vy: 0, radius: 0.5, damage: 20 });
  }
  stepCombatFrame(st);
  assert.equal(st.player.hp, st.player.maxHp, 'Outer 15% grace must deal zero damage');
  assert.equal(st.player.grazeCount, undefined, 'Dodge graze counter must be removed');
  assert.equal(st.player.dashCooldownFrames, 179, 'Dash cooldown must tick normally (-1f) with zero graze CDR');
  assert.equal(st.events.some((e) => e.type === 'graze'), false, 'No graze events emitted');

  st.input.up = true; st.input.right = true;
  const x0 = st.player.x; const y0 = st.player.y;
  stepCombatFrame(st);
  assert.ok(Math.abs(Math.hypot(st.player.x - x0, st.player.y - y0) - 4.2) < 0.05);
  resetCombatInputs(st);
  assert.equal(st.input.up, false);
});

test('3. 28 Bosses, 24-Boss 15+15+Finale Rotation, Pork King Off Wave 15, Phase 2 Enrage & Pip/Pop Wave 31', () => {
  assert.equal(Object.keys(BOSS_CATALOG_28).length, 28);
  assert.equal(Object.keys(SECRET_BOSS_CATALOG).length, 2);
  assert.equal(REGULAR_24_BOSS_IDS.length, 24);
  assert.equal(CITADEL_31_WAVES.length, 31);
  assert.equal(LEGACY_WAVE15_PORKKING_DISABLED, true);
  assert.ok(!getWaveDefinition(15).bosses?.includes('porkking'), 'Pork King must not spawn on Wave 15');

  const sched = createRunSchedule(20260401, 0);
  assert.equal(sched.levels.length, 31);
  assert.equal(sched.levels.filter((l) => l.rotationTier === 1).length, 15);
  assert.equal(sched.levels.filter((l) => l.rotationTier === 2).length, 16);
  assert.deepEqual(sched.levels[30].bosses, ['pip', 'pop']);
  assert.ok(!sched.levels.some((l) => (l.bosses || []).includes('porkking')));
  void getMainLevelEncounterDef;

  const ng = getWaveDefinition(32);
  assert.equal(ng.ngPlus, 1);
  assert.equal(getBiomeForWave(31).id, 'astral_sanctum');

  const st = createCombatState({ rng: createSeededRng(99) });
  const dir = createDirectorState();
  spawnWaveEncounter(st, dir, 31);
  const bosses = st.enemies.filter((e) => e.isBoss);
  assert.equal(bosses.length, 2);

  applyDamageToEnemy(st, bosses[0], Math.ceil(bosses[0].maxHp * 0.55));
  for (let f = 0; f < 180; f++) stepCombatFrame(st, (s) => stepBossDirector(s, dir));
  assert.equal(bosses[0].phase2, true);

  st.player.dashCooldownFrames = 0; st.player.framesSinceLastDash = 999;
  triggerBufferedAction(st.inputBuffer, 'dash');
  stepCombatFrame(st, (s) => stepBossDirector(s, dir));
  assert.ok(st.player.dashActiveFrames > 0);
  assert.equal(isWaveCleared(st), false);
});

test('4. 233 Items, 59 Affixes, Hard Caps, 60 FPS Breakpoints, Set Forms & Gold Economy', () => {
  assert.equal(MASTER_233_ITEMS_CATALOG.length, 233);
  assert.equal(Object.keys(AFFIX_POOL_59).length, 59);
  assert.equal(calcAttackPeriodFrames(18, 0), 18);
  assert.equal(calcAttackPeriodFrames(18, 45), 12);
  assert.equal(calcAttackPeriodFrames(24, 18), 20);
  assert.equal(calcAttackPeriodFrames(34, 66), 20);

  assert.equal(rollRandomD2Item('Magic').rolledAffixes.length, 2);
  assert.equal(rollRandomD2Item('Rare').rolledAffixes.length, 3);
  assert.equal(rollItemStats(MASTER_233_ITEMS_CATALOG.find((i) => i.rarity === 'Unique')).rolledAffixes.length, 4);
  assert.equal(rollItemStats(MASTER_233_ITEMS_CATALOG.find((i) => i.rarity === 'Mythic')).rolledAffixes.length, 5);

  const econ = createStarterEconomy(createSeededRng(7));
  MASTER_233_ITEMS_CATALOG.filter((i) => i.set === 'SUNFIRE').map((i) => rollItemStats(i)).forEach((it) => equipItemFromEconomy(econ, it));
  const res = computeLoadoutStats(econ.equipped);
  assert.equal(res.heroForm, 'sunfire');
  assert.ok(res.stats.critChancePct <= 75);
  assert.ok(res.stats.cdrPct <= 50);
  assert.ok(res.stats.deadlyChancePct <= 100);
  assert.ok(res.stats.armorMitigationPct <= 75);

  econ.gold = 1000;
  const gambled = gambleMysteryItem(econ, 'Weapon', 12, 20, createSeededRng(123));
  assert.equal(gambled.ok, true);
  assert.ok(sellItemForGold(econ, gambled.item) > 0);
  void rollLootDropForWave;
});

test('5. Local-first Save migration, corrupt JSON resilience & Bestiary/Codex', () => {
  const mem = new Map();
  const fakeStorage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)) };
  fakeStorage.setItem('KIZUNA_PLAYABLE_SAVE_V2', '{bad-json!!');
  const recovered = loadSaveData(fakeStorage);
  assert.equal(recovered.version, 3);

  recordBossDefeat(recovered, 'gargantua', 42);
  recordDiscoveredItem(recovered, 'voidblade');
  writeSaveData(recovered, fakeStorage);

  const reloaded = loadSaveData(fakeStorage);
  assert.equal(reloaded.bestiary.gargantua.kills, 1);
  assert.ok(reloaded.discoveredItems.includes('voidblade'));
  const imported = importSaveJson(exportSaveJson(reloaded), fakeStorage);
  assert.equal(imported.bestiary.gargantua.kills, 1);
  void createDefaultSaveData; void migrateAndSanitizeSave;
});

test('6. Kirby 8 Drop Skills -> 36 Combos, Lock A/B, 300px/475px Radius & Zero Equipment Multishot', () => {
  assert.equal(KIRBY_8_DROP_SKILLS.length, 8);
  assert.equal(Object.keys(KIRBY_COMBO_NAMES).length, 36);
  const comboSet = new Set();
  for (let i = 0; i < KIRBY_8_DROP_SKILLS.length; i++) {
    for (let j = i; j < KIRBY_8_DROP_SKILLS.length; j++) {
      const spec = resolveDropComboSpec(KIRBY_8_DROP_SKILLS[i].id, KIRBY_8_DROP_SKILLS[j].id);
      assert.ok(spec && spec.name);
      comboSet.add(spec.key);
    }
  }
  assert.equal(comboSet.size, 36);

  const st = createCombatState({ rng: createSeededRng(55) });
  assert.equal(getEffectiveDropSkillState(st).reachPx, DROP_SKILL_RADIUS_RULES.BASE_ORB_RADIUS);
  executeDropSkillRelease(st);
  const baseProj = st.pools.projectiles.find((pr) => pr.active && pr.isDropSkill);
  assert.equal(baseProj.maxRangePx, 300);

  equipDropSkill(st, 'FIRE', 'A');
  assert.equal(toggleDropSkillLock(st, 'A'), true);
  equipDropSkill(st, 'HOMING', 'auto');
  assert.equal(st.player.dropSkillSlotA, 'FIRE');
  assert.equal(st.player.dropSkillSlotB, 'HOMING');
  const eff = getEffectiveDropSkillState(st);
  assert.equal(eff.isCombo, true);
  assert.equal(eff.reachPx, 475);
  assert.equal(eff.combo.key, 'FIRE+HOMING');

  // Even full 3pc VENOM set MUST yield multiShot === 1 (zero equipment multishot)
  const econ = createStarterEconomy(createSeededRng(11));
  MASTER_233_ITEMS_CATALOG.filter((i) => i.set === 'VENOM').map((i) => rollItemStats(i)).forEach((it) => equipItemFromEconomy(econ, it));
  const ven = computeLoadoutStats(econ.equipped);
  assert.equal(ven.heroForm, 'swarm');
  assert.equal(ven.stats.multiShot, 1);

  assert.deepEqual(Array.from(D2_IAS_BREAKPOINTS_PCT), [0, 15, 30, 45, 60]);
  assert.equal(calcD2BreakpointTierPct(22), 15);
  assert.equal(calcD2BreakpointTierPct(59), 45);
  assert.equal(calcD2BreakpointPeriodFrames(24, 22), calcAttackPeriodFrames(24, 15));
});

test('7. Item Stars (0..2) 1.5x/0.6x Hard Caps & Boss Signature Drop Tables (3% / 6%)', () => {
  assert.equal(calcStarMultiplier(0), 1);
  assert.equal(calcStarMultiplier(1), 1.25);
  assert.equal(calcStarMultiplier(2), 1.5);
  assert.equal(calcStarMultiplier(5), 1.5);
  assert.equal(calcSignatureStarMultiplier(0), 0);
  assert.equal(calcSignatureStarMultiplier(1), 0.3);
  assert.equal(calcSignatureStarMultiplier(2), 0.6);

  const sample = rollItemStats(MASTER_233_ITEMS_CATALOG[0], createSeededRng(3));
  applyStarUpgrade(sample, 2);
  assert.equal(sample.stars, 2);
  assert.equal(sample.starMult, 1.5);
  assert.equal(sample.sigStarMult, 0.6);

  const validIds = new Set(MASTER_233_ITEMS_CATALOG.map((it) => it.id));
  for (const [bossId, ids] of Object.entries(BOSS_SIGNATURE_LOOT_TABLES)) {
    assert.equal(ids.length, 3, `${bossId} must have 3 signature items`);
    for (const id of ids) assert.ok(validIds.has(id), `Signature item ${id} for ${bossId} missing in 233 catalog`);
  }

  let gkHits = 0;
  let normalHits = 0;
  const rng = createSeededRng(2026);
  for (let i = 0; i < 4000; i++) {
    if (rollBossSignatureDrop('gatekeeper', 26, rng)) gkHits++;
    if (rollBossSignatureDrop('frost', 2, rng)) normalHits++;
  }
  assert.ok(gkHits > normalHits, 'Gatekeeper 6% signature rate should exceed standard 3% rate');
});

test('8. Secrets (5 Signs -> Gatekeeper, 5 Feathers -> Jamina, 3 Stones -> Storm), EXCEL_SLOT_TBD & NG+2 Maps', () => {
  const st = createCombatState({ rng: createSeededRng(88) });
  const dir = createDirectorState();

  assert.equal(SECRET_SIGNS.length, 5);
  const signLayoutA = assignSignWavesForSchedule(101, 0);
  const signLayoutB = assignSignWavesForSchedule(202, 0);
  const wavesA = Object.values(signLayoutA.signWaveList);
  const wavesB = Object.values(signLayoutB.signWaveList);
  assert.equal(new Set(wavesA).size, 5, 'All 5 randomized Signs must occupy distinct waves');
  assert.ok(wavesA.every((w) => w >= 2 && w <= 30), 'Signs must stay within waves 2..30');
  assert.notDeepEqual(wavesA, wavesB, 'Different run seeds should randomize Five Signs wave layout');

  for (const sign of SECRET_SIGNS) {
    const assignedWave = dir.schedule.signWaveList[sign.id];
    assert.ok(assignedWave >= 2 && assignedWave <= 30, `Sign ${sign.id} should be assigned within waves 2..30`);
    spawnWaveEncounter(st, dir, assignedWave);
    const signObj = st.secretObjects.find((o) => o.kind === 'sign');
    assert.ok(signObj, `Sign ${sign.id} should spawn at randomized wave ${assignedWave}`);
    assert.equal(signObj.signId, sign.id);
    st.player.x = signObj.x; st.player.y = signObj.y;
    stepCombatFrame(st);
  }
  assert.equal(st.secrets.signsCollected.length, 5);
  assert.equal(st.secrets.gatekeeperArmed, true);

  spawnSecretGatekeeperEncounter(st, dir);
  assert.equal(st.enemies[0].bossId, 'gatekeeper');
  assert.equal(st.enemies[0].isSecretBoss, true);
  assert.equal(SECRET_BOSS_CATALOG.gatekeeper.name, 'Sanctum Gatekeeper');
  assert.ok(REGULAR_24_BOSS_IDS.includes('sora'), 'Sora stays in the randomized regular boss pool');

  // ST-01: Sad standard ending vs bittersweet true ending
  const sadEnding = resolveEndingDialogue({ feathers: 0, jaminaFound: false });
  assert.equal(sadEnding.endingType, 'sad_standard');
  assert.equal(sadEnding.line, LOCKED_SACRED_VICTORY_LINE);

  for (const w of [5, 10, 15, 20, 25]) {
    spawnWaveEncounter(st, dir, w);
    const fObj = st.secretObjects.find((o) => o.kind === 'feather');
    st.player.x = fObj.x; st.player.y = fObj.y;
    stepCombatFrame(st);
  }
  assert.equal(st.secrets.jaminaFound, true);
  assert.equal(LOCKED_SACRED_VICTORY_LINE, 'You wanted to bring her home... at least you found her.');
  const trueEnding = resolveEndingDialogue({ feathers: st.secrets.feathers, jaminaFound: st.secrets.jaminaFound });
  assert.equal(trueEnding.endingType, 'bittersweet_true');
  assert.equal(trueEnding.line, BITTERSWEET_TRUE_ENDING_LINE);

  for (const w of [10, 18, 25]) {
    spawnWaveEncounter(st, dir, w);
    const sObj = st.secretObjects.find((o) => o.kind === 'stone');
    st.player.x = sObj.x; st.player.y = sObj.y;
    stepCombatFrame(st);
  }
  assert.equal(st.secrets.stones, 3);
  spawnSecretStormEncounter(st, dir);
  assert.equal(st.enemies[0].bossId, 'storm');
  assert.equal(isExcelSlotTbd('storm'), true);
  assert.equal(isExcelSlotTbd('porkking'), true);
  assert.equal(isExcelSlotTbd('hollowwarden'), true);
  assert.equal(isExcelSlotTbd('crystalwarden'), true);
  assert.equal(isExcelSlotTbd('indie', 'A06'), true);

  const ng1 = getWaveDefinition(32);
  const ng2A = getWaveDefinition(63);
  const ng2B = getWaveDefinition(64);
  assert.equal(ng1.mapTier, 'open_field');
  assert.equal(ng2A.mapTier, 'tristram_dungeon');
  assert.equal(ng2B.mapTier, 'stormpeak_maze');
  assert.ok(Math.abs(calcNgAutoWeaponScale(2) - 1.69) < 0.001);
});

test('9. Space Invaders Tribute, Persistent Corpse, 70/130px Souls, Dacer Quotes & Banana Motif', () => {
  const st = createCombatState({ rng: createSeededRng(31) });
  startSpaceInvadersMode(st);
  assert.equal(st.spaceInvaders.active, true);
  assert.equal(st.spaceInvaders.invaders.length, 32);
  for (let i = 0; i < 15; i++) stepCombatFrame(st);

  // Persistent corpse + 130px sovereign soul on player death
  st.player.invulnFrames = 0;
  applyDamageToPlayer(st, 99999);
  assert.equal(st.player.isDead, true);
  assert.equal(st.player.deadPose, 'dead');
  assert.ok(st.ascendingSouls.some((s) => s.heightPx === 130));

  // Minor enemy soul height 70px
  const minor = { id: 999, isBoss: false, x: 300, y: 300, hp: 10, maxHp: 10, dead: false };
  st.enemies.push(minor);
  applyDamageToEnemy(st, minor, 50);
  assert.ok(st.ascendingSouls.some((s) => s.heightPx === 70));

  // Dacer 31 entries + curly quotes + Sora gatekeeper truth
  assert.equal(DACERD_STORY.length, 31);
  assert.ok(typographicQuotes('"Home"').includes('“Home”'));
  assert.ok(getDacerLoreForWave(28).line.includes('Sahra'));

  // 30 Boss Motifs (preserving BOSS_MOTIFS_21) + 7 Terrain Motifs + Exclusive A-minor Banana Motif + Cancellable Scheduler
  assert.equal(Object.keys(BOSS_MOTIFS_21).length, 21);
  assert.equal(Object.keys(BOSS_MOTIFS_30).length, 30);
  assert.equal(TERRAIN_MOTIFS_7.length, 7);
  const audio = new KizunaAudioEngine();
  audio.setCurrentBossIds(['frost']);
  assert.notEqual(audio.getActiveBgmMotif().id, BANANA_MOTIF_ID);
  audio.setCurrentBossIds(['starweaver']);
  assert.equal(audio.getActiveBgmMotif().id, BOSS_MOTIFS_30.starweaver.id);
  audio.setCurrentBossIds(['pip', 'pop']);
  assert.equal(audio.getActiveBgmMotif().id, BANANA_MOTIF_ID);

  // Mock WebAudio context verifies victory/foley scheduling + immediate muteAll cancellation
  const mockParam = () => ({ setValueAtTime() {}, setTargetAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, cancelScheduledValues() {} });
  audio.ctx = {
    state: 'running',
    currentTime: 10,
    createGain: () => ({ gain: mockParam(), connect() {}, disconnect() {} }),
    createOscillator: () => ({ type: 'sine', frequency: mockParam(), connect() {}, disconnect() {}, start() {}, stop() {}, onended: null }),
  };
  audio.masterGain = audio.ctx.createGain();
  audio.bgmGain = audio.ctx.createGain();
  audio.sfxGain = audio.ctx.createGain();
  audio.playEvent('victory');
  assert.equal(audio.scheduledVoices.size, 4);
  audio.playEvent('meleeSwing');
  assert.equal(audio.scheduledVoices.size, 5);
  assert.equal(audio.muteAll(true), true);
  assert.equal(audio.scheduledVoices.size, 0);

  // ST-02: Dacer <-> Librarian |DACERD| rune echo
  assert.ok(MILESTONE_BOSS_CUES.librarian.outroLine.includes('|DACERD|'));
  assert.ok(getDacerLoreForWave(20).line.includes('|DACERD|'));

  // ST-03: Crimson ribbon knotted deliberately as a farewell
  assert.ok(MILESTONE_BOSS_CUES.isoka.outroLine.includes('knotted deliberately'));
  assert.ok(MILESTONE_BOSS_CUES.lina_reverse.outroLine.includes('knotted deliberately'));
  assert.ok(getDacerLoreForWave(4).line.includes('knotted deliberately'));
  assert.ok(getDacerLoreForWave(6).line.includes('knotted deliberately'));

  // ST-04: Sanctum Gatekeeper title separated from Sora
  assert.ok(MILESTONE_BOSS_CUES.gatekeeper.entranceLabel.startsWith('SANCTUM GATEKEEPER'));

  // Milestone & rotation transition cues
  const pres = createPresentationState({ skipOpening: true });
  assert.ok(MILESTONE_BOSS_CUES.gatekeeper && MILESTONE_BOSS_CUES.storm);
  startMilestoneBossCue(pres, 'gatekeeper', 'entrance');
  assert.equal(pres.bossCue.active, true);
  for (let i = 0; i < 120; i++) stepBossCueFrame(pres, []);
  assert.equal(pres.bossCue.active, false);
  startRotationTransitionCue(pres, 2, 0);
  assert.equal(pres.bossCue.kind, 'rotation_transition');
});
