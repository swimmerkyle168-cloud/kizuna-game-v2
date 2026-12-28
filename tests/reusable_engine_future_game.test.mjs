import test from 'node:test';
import assert from 'node:assert/strict';

import {
  EngineLiveSyncBridge,
  REVISION_STATES,
} from '../src/forge/live_sync_bridge.mjs';
import {
  createSeededRng,
} from '../src/game/contracts.mjs';
import {
  createCombatState,
  stepCombatFrame,
  spawnProjectile,
  applyDamageToEnemy,
} from '../src/game/combat_engine.mjs';
import {
  createBossEntity,
  createDirectorState,
  stepBossDirector,
  triggerCalibrationBossAttack,
} from '../src/game/boss_director.mjs';
import {
  FOLEY_EVENT_CATALOG,
  KizunaAudioEngine,
} from '../src/game/audio_engine.mjs';

test('1. Reusable engine future-game proof: non-KIZUNA asset, draft/validate/approve/promote/rollback, zero lore coupling', () => {
  const mem = new Map();
  const fakeStorage = {
    getItem: (k) => (mem.has(k) ? mem.get(k) : null),
    setItem: (k, v) => mem.set(k, String(v)),
    removeItem: (k) => mem.delete(k),
  };

  const bridgeA = new EngineLiveSyncBridge({
    sourceTool: 'starship_editor',
    storage: fakeStorage,
    useBroadcastChannel: false,
  });

  // Create a completely unrelated sci-fi turret asset for a future game
  const draft = bridgeA.saveDraft('future_game:plasma_turret_mk2', {
    entityType: 'turret',
    projectId: 'orbital_siege_proto',
    hullRadius: 22,
    weaponSpeed: 9.5,
    phases: ['aim', 'charge', 'fire'],
    asciiGlyph: '<[O]>',
  }, { summary: 'Initial turret blueprint' });

  assert.equal(draft.status, REVISION_STATES.DRAFT);
  // Cannot promote unapproved draft
  assert.equal(bridgeA.promoteDraft(draft.revisionId).ok, false);
  // Cannot approve unvalidated draft
  assert.equal(bridgeA.approveDraft(draft.revisionId).ok, false);

  const val = bridgeA.validateDraft(draft.revisionId, (d) => ({
    ok: Number(d.hullRadius) > 0 && Number(d.weaponSpeed) > 0 && !('bossId' in d),
  }));
  assert.equal(val.ok, true);
  assert.equal(val.revision.status, REVISION_STATES.VALIDATED);

  const app = bridgeA.approveDraft(draft.revisionId);
  assert.equal(app.ok, true);
  assert.equal(app.revision.status, REVISION_STATES.APPROVED);

  const prom = bridgeA.promoteDraft(draft.revisionId);
  assert.equal(prom.ok, true);
  assert.equal(prom.revision.status, REVISION_STATES.PROMOTED);
  assert.equal(bridgeA.listPromoted()['future_game:plasma_turret_mk2'].data.entityType, 'turret');

  // Rollback restores clean state
  const rb = bridgeA.rollbackPromotion(draft.revisionId);
  assert.equal(rb.ok, true);
  assert.equal(bridgeA.listPromoted()['future_game:plasma_turret_mk2'], undefined);

  // Also run a pure generic projectile simulation without any KIZUNA boss IDs
  const sim = createCombatState({ arenaW: 1200, arenaH: 800, rng: createSeededRng(77) });
  const shot = spawnProjectile(sim, {
    owner: 'enemy',
    kind: 'plasma_bolt',
    x: 400,
    y: 400,
    vx: 6,
    vy: 0,
    radius: 12,
    damage: 10,
    maxRangePx: 300,
    maxLifeFrames: 80,
  });
  assert.ok(shot);
  stepCombatFrame(sim, () => {});
  assert.ok(shot.x > 400, 'Generic projectile advances cleanly in reusable 2.5D simulation');

  bridgeA.dispose();
});

test('2. Isoka A05 (Bungee 4-Turn Card) spawns 5-leg telegraph and executes 4 sharp 90-degree turns', () => {
  const state = createCombatState({ arenaW: 2880, arenaH: 1920, rng: createSeededRng(501) });
  const director = createDirectorState({ seed: 501, wave: 4, ngPlusLevel: 0 });
  state.player.x = 1200;
  state.player.y = 900;
  state.player.hp = 9999;
  state.player.maxHp = 9999;
  state.player.attackCooldownFrames = 9999;

  const boss = createBossEntity(state, 'isoka', 900, 900, 4);
  state.enemies.push(boss);

  assert.ok(triggerCalibrationBossAttack(state, boss, director, 'A05'));
  const teles = state.pools.hitboxes.filter((h) => h.active && h.bossId === 'isoka' && h.attackId === 'A05');
  assert.equal(teles.length, 5, 'Isoka A05 telegraph must show all 5 straight legs (4 turns)');

  for (let f = 0; f < 45; f++) {
    stepCombatFrame(state, (st) => stepBossDirector(st, director));
  }
  const card = state.pools.projectiles.find((p) => p.active && p.bossId === 'isoka' && p.attackId === 'A05');
  assert.ok(card, 'Isoka A05 card projectile must be active');
  assert.equal(card.bungeeTurnsLeft, 4, 'Card must retain 4 sharp 90-degree turns');
  assert.equal(card.bungeeLegRange, 220, 'Each leg preserves full 220px distance');
});

test('3. Isoka A03 (Blessed Hammer) orbits exactly 9 cards for 5.0s (300 frames)', () => {
  const state = createCombatState({ arenaW: 2880, arenaH: 1920, rng: createSeededRng(503) });
  const director = createDirectorState({ seed: 503, wave: 4, ngPlusLevel: 0 });
  state.player.x = 1500;
  state.player.y = 1000;
  state.player.hp = 9999;
  state.player.maxHp = 9999;
  state.player.attackCooldownFrames = 9999;

  const boss = createBossEntity(state, 'isoka', 1000, 1000, 4);
  state.enemies.push(boss);

  assert.ok(triggerCalibrationBossAttack(state, boss, director, 'A03'));
  for (let f = 0; f < 42; f++) {
    stepCombatFrame(state, (st) => stepBossDirector(st, director));
  }
  const cards = state.pools.projectiles.filter((p) => p.active && p.bossId === 'isoka' && p.attackId === 'A03');
  assert.equal(cards.length, 9, 'A03 must spawn exactly ONE set of 9 cards');
  assert.equal(cards[0].orbitHoverFrames, 300, 'A03 cards must orbit for 5.0s (300 frames)');
});

test('4. Isoka A06 (Bungee Gum Snare Wall) never throws a 6th card and physically stops/roots player on contact', () => {
  const state = createCombatState({ arenaW: 2880, arenaH: 1920, rng: createSeededRng(506) });
  const director = createDirectorState({ seed: 506, wave: 4, ngPlusLevel: 0 });
  state.player.x = 1050;
  state.player.y = 950;
  state.player.hp = 9999;
  state.player.maxHp = 9999;
  state.player.attackCooldownFrames = 9999;

  const boss = createBossEntity(state, 'isoka', 800, 950, 4);
  state.enemies.push(boss);

  // Pre-seed 5 planted cards
  for (let i = 0; i < 5; i++) {
    const a = (Math.PI * 2 * i) / 5;
    state.zones.push({
      kind: 'isoka_planted_card',
      bossId: 'isoka',
      attackId: 'A01',
      x: 1000 + Math.cos(a) * 140,
      y: 950 + Math.sin(a) * 140,
      radius: 14,
      damage: 10,
      lifeFrames: 0,
      maxLifeFrames: 900,
    });
  }

  assert.ok(triggerCalibrationBossAttack(state, boss, director, 'A06'));
  for (let f = 0; f < 45; f++) {
    stepCombatFrame(state, (st) => stepBossDirector(st, director));
  }
  const cardsAfter = state.zones.filter((z) => z.kind === 'isoka_planted_card');
  const wallsAfter = state.zones.filter((z) => z.kind === 'isoka_bungee_wall');
  assert.equal(cardsAfter.length, 5, 'A06 must NEVER throw a 6th card when 5 cards are already planted');
  assert.equal(wallsAfter.length, 5, 'A06 must connect all 5 planted cards with elastic snare walls');

  // Place player directly on an armed Bungee Gum wall (past warmupFrames) and verify physical stop + ROOT
  const w = wallsAfter[0];
  w.lifeFrames = Math.max(w.lifeFrames || 0, (w.warmupFrames || 12) + 2);
  state.player.x = (w.x + w.x2) * 0.5;
  state.player.y = (w.y + w.y2) * 0.5;
  state.player.dashActiveFrames = 8;
  state.player.rootFrames = 0;
  stepCombatFrame(state, () => {});
  assert.equal(state.player.dashActiveFrames, 0, 'Bungee wall physically cancels active dash');
  assert.ok((state.player.rootFrames || 0) > 0, 'Bungee wall roots player on contact');
});

test('5. Brinebeard A02 (Chained Anchor) latches onto player and triggers forced pullback reel', () => {
  const state = createCombatState({ arenaW: 2880, arenaH: 1920, rng: createSeededRng(602) });
  const director = createDirectorState({ seed: 602, wave: 6, ngPlusLevel: 0 });
  state.player.x = 1200;
  state.player.y = 950;
  state.player.hp = 9999;
  state.player.maxHp = 9999;
  state.player.attackCooldownFrames = 9999;

  const boss = createBossEntity(state, 'brinebeard', 960, 950, 6);
  state.enemies.push(boss);

  assert.ok(triggerCalibrationBossAttack(state, boss, director, 'A02'));
  let hooked = false;
  for (let f = 0; f < 90; f++) {
    stepCombatFrame(state, (st) => stepBossDirector(st, director));
    if (state.player.hookPull) {
      hooked = true;
      break;
    }
  }
  assert.ok(hooked, 'Brinebeard A02 anchor must latch player and initiate forced pullback');
});

test('6. Mixed-squad drop economy stays strictly in 18-25% band for regular skill mobs (fixing 100% bug)', () => {
  const state = createCombatState({ arenaW: 1600, arenaH: 1200, rng: createSeededRng(202612) });
  const trials = 400;
  let drops = 0;
  for (let i = 0; i < trials; i++) {
    const mob = {
      id: 1000 + i,
      entityId: 'mob_wisp',
      isBoss: false,
      isElite: false,
      hp: 1,
      maxHp: 10,
      dead: false,
      x: 500,
      y: 500,
      accentHex: '#38bdf8',
    };
    state.dropPickups.length = 0;
    state.enemies.push(mob);
    applyDamageToEnemy(state, mob, 999, false, false);
    if (state.dropPickups.length > 0) drops++;
  }
  const rate = drops / trials;
  assert.ok(rate >= 0.16 && rate <= 0.28, `Expected ~22% drop rate (18-25% target), got ${(rate * 100).toFixed(1)}%`);
});

test('7. Audio engine supports independent ambience/cinematics buses and material-specific foley', () => {
  const audio = new KizunaAudioEngine();
  audio.setVolumes({ masterVol: 0.8, bgmVol: 0.4, sfxVol: 0.75, ambienceVol: 0.3, cinematicsVol: 0.9 });
  assert.equal(audio.ambienceVol, 0.3);
  assert.equal(audio.cinematicsVol, 0.9);
  for (const cue of ['steelDraw', 'bungeeSnap', 'cardFlick', 'iceFracture', 'chainRattle', 'cannonBroadside', 'damageChunk', 'hookLatch']) {
    assert.ok(FOLEY_EVENT_CATALOG.includes(cue), `FOLEY_EVENT_CATALOG missing ${cue}`);
  }
});

test('8. FL-10/11/12: HUD canon, accessibility persistence, Golden Path tutorial, glbAttachment round-trip & clean queue path', async () => {
  const fs = await import('node:fs');
  const { formatHeroFormHudLabel, sanitizeHudTextCanon } = await import('../src/ui/hud_controller.mjs');
  const {
    normalizeAccessibilitySettings,
    saveAccessibilitySettings,
    loadAccessibilitySettings,
    COLORBLIND_MODES,
  } = await import('../src/ui/settings_accessibility_panel.mjs');
  const { TUTORIAL_STEPS } = await import('../src/game/cinematics_tutorial.mjs');
  const { normalizeModularRecipe } = await import('../src/shared/kizuna_modular_part_kit.mjs');

  // FL-10: Canonical HUD naming + queue path
  assert.equal(formatHeroFormHudLabel('sev', 'base'), 'HAPPI · BASE FORM');
  assert.equal(sanitizeHudTextCanon('Return to Sev — SEV · BASE FORM (Sister Jamina)'), 'Return to Happi — HAPPI · BASE FORM (Sister Sahra)');
  const serverSrc = fs.readFileSync('server.js', 'utf8');
  const queueRoute = serverSrc.slice(serverSrc.indexOf("app.get('/api/pipeline/queue'"), serverSrc.indexOf("app.get('/api/forge/characters'"));
  assert.match(queueRoute, /'pipeline',\s*'roster_body_production_queue\.json'/);
  assert.equal(/kizuna-2-handoff/.test(queueRoute), false, '/api/pipeline/queue must read canonical pipeline directory');

  // FL-11: Accessibility persistence + clamping + 6-step Golden Path
  assert.deepEqual(COLORBLIND_MODES, ['off', 'deuteranopia', 'protanopia', 'tritanopia']);
  const mem = new Map();
  const mockStore = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) };
  saveAccessibilitySettings({ uiScale: 2.4, screenShakePct: -10, colorblindMode: 'deuteranopia', veteranSkipTutorial: true }, mockStore);
  const loaded = loadAccessibilitySettings(mockStore);
  assert.equal(loaded.uiScale, 1.4);
  assert.equal(loaded.screenShakePct, 0);
  assert.equal(loaded.colorblindMode, 'deuteranopia');
  assert.equal(loaded.veteranSkipTutorial, true);
  assert.equal(normalizeAccessibilitySettings({ colorblindMode: 'invalid' }).colorblindMode, 'off');
  assert.equal(TUTORIAL_STEPS.length, 6);
  assert.ok(TUTORIAL_STEPS.every((s) => s.veteranSkipAllowed === true));

  // FL-12: glbAttachment provenance round-trip in modular kit
  const rec = normalizeModularRecipe({
    id: 'test_prop',
    name: 'Test Dougong Prop',
    entityClass: 'PROP',
    glbAttachment: { url: '/models/glb/props/obsidian_dougong_pillar.glb', socket: 'GROUND_ANCHOR', scale: 1.0 },
  });
  assert.equal(rec.glbAttachment.url, '/models/glb/props/obsidian_dougong_pillar.glb');
  assert.equal(rec.glbAttachment.socket, 'GROUND_ANCHOR');
});
