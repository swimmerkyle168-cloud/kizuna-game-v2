import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  DIR8_TO_ANGLE,
  PROTECTED_BENCHMARK_BOSS_IDS,
  buildAuthoritativeAttackEnvelope,
  computeSpatialAlignmentMetrics,
  isPointInsideSpatialShape,
} from '../src/game/attack_spatial_contract.mjs';
import {
  CANONICAL_BOSS_ATTACK_SPECS,
  CANONICAL_BOSS_PROJECTILE_KEYS,
} from '../src/game/boss_attack_catalog.mjs';
import {
  BOSS_CATALOG_28,
  REGULAR_24_BOSS_IDS,
  createDirectorState,
  createRunSchedule,
  getMainLevelEncounterDef,
  spawnMainLevelEncounter,
  spawnSecretPorkKingEncounter,
  spawnSecretGatekeeperEncounter,
  spawnSecretStormEncounter,
  recordLevelCompletion,
  stepBossDirector,
  isWaveCleared,
} from '../src/game/boss_director.mjs';
import {
  MASTER_233_ITEMS_CATALOG,
  createStarterEconomy,
  rollItemStats,
  equipItemFromEconomy,
  computeLoadoutStats,
  applyPreRunStashLoadout,
} from '../src/game/loot_economy.mjs';
import {
  SAVE_SCHEMA_VERSION,
  SAVE_STORAGE_KEY,
  SAVE_RECOVERY_KEY,
  createDefaultSaveData,
  migrateAndSanitizeSave,
  migrateEquippedSchema,
  loadSaveData,
  writeSaveData,
  createRecoverySnapshot,
  restoreFromRecoverySnapshot,
  extractItemsToStash,
  withdrawStashItem,
} from '../src/game/save_codex.mjs';
import {
  createCombatState,
  stepCombatFrame,
  applyDamageToEnemy,
} from '../src/game/combat_engine.mjs';
import { KpackStreamer, encodePackedFrameToRle } from '../src/game/kpack_streamer.mjs';
import { createSeededRng } from '../src/game/contracts.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

function makeMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => { map.set(k, String(v)); },
    removeItem: (k) => { map.delete(k); },
  };
}

function sha256File(relPath) {
  return crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, relPath))).digest('hex');
}

function stableHashObj(obj) {
  return crypto.createHash('sha256').update(JSON.stringify(obj)).digest('hex');
}

// ============================================================================
// PART A — 9 AUTHORITATIVE COMBAT READABILITY & SPATIAL PARITY TESTS
// ============================================================================

test('1. test_boss_attack_visual_telegraph_parity', () => {
  for (const bossId of ['wobble', 'honeybear', 'conductor', 'isoka']) {
    const attacks = CANONICAL_BOSS_ATTACK_SPECS[bossId];
    for (const [atkId, spec] of Object.entries(attacks)) {
      const m = computeSpatialAlignmentMetrics({ bossId, attackId: atkId, aimAngle: 0, scale: 1.0, spec });
      assert.ok(
        m.telegraphVsCollisionIoU >= 0.45,
        `${bossId}.${atkId} IoU ${m.telegraphVsCollisionIoU} below threshold`
      );
      assert.equal(m.uncoveredActivePct, 0, `${bossId}.${atkId} active hitbox leaked outside telegraph`);
    }
  }
});

test('2. test_melee_weapon_swept_collision', () => {
  for (const [bossId, atkId] of [['wobble', 'A01'], ['honeybear', 'A01'], ['honeybear', 'A03']]) {
    const spec = CANONICAL_BOSS_ATTACK_SPECS[bossId][atkId];
    const envWindup = buildAuthoritativeAttackEnvelope({
      bossId, attackId: atkId, originX: 400, originY: 320, aimAngle: 0, frameIdx: 2, totalFrames: 16, spec,
    });
    assert.equal(envWindup.isActive, false);
    assert.equal(envWindup.collisionShapes.length, 0);

    const envActive = buildAuthoritativeAttackEnvelope({
      bossId, attackId: atkId, originX: 400, originY: 320, aimAngle: 0, frameIdx: 8, totalFrames: 16, spec,
    });
    assert.equal(envActive.isActive, true);
    assert.ok(envActive.collisionShapes.some((s) => s.kind === 'sector' || s.kind === 'capsule' || s.kind === 'obb'));
    // Weapon head and tip during peak swing must be inside the swept collision envelope
    const tipInside = envActive.collisionShapes.some((s) =>
      isPointInsideSpatialShape(envActive.weaponTip.x, envActive.weaponTip.y, s)
    );
    const headInside = envActive.collisionShapes.some((s) =>
      isPointInsideSpatialShape(envActive.weaponHead.x, envActive.weaponHead.y, s)
    );
    assert.ok(tipInside || headInside, `${bossId}.${atkId} weapon swing point must lie inside active collision`);
  }
});

test('3. test_hammer_head_impact_alignment (King Wobble & Honeybear)', () => {
  // Wobble A01 Royal Mallet Swipe & A04 Seismic Floor Smack + Honeybear A01/A03
  const wA04 = computeSpatialAlignmentMetrics({
    bossId: 'wobble', attackId: 'A04', aimAngle: 0, spec: CANONICAL_BOSS_ATTACK_SPECS.wobble.A04,
  });
  assert.equal(wA04.impactDisplacementPx, 0, 'Wobble A04 seismic impact must align with active slam zone');

  const envA04Peak = buildAuthoritativeAttackEnvelope({
    bossId: 'wobble', attackId: 'A04', originX: 500, originY: 340, aimAngle: 0, frameIdx: 7, totalFrames: 16,
    spec: CANONICAL_BOSS_ATTACK_SPECS.wobble.A04,
  });
  assert.equal(envA04Peak.isActive, true);
  assert.ok(envA04Peak.impactPoints.length >= 1);
  assert.ok(
    envA04Peak.collisionShapes.some((s) => isPointInsideSpatialShape(envA04Peak.impactPoints[0].x, envA04Peak.impactPoints[0].y, s)),
    'Wobble A04 impact point must sit strictly inside active collision ellipse'
  );

  const hbA03 = computeSpatialAlignmentMetrics({
    bossId: 'honeybear', attackId: 'A03', aimAngle: 0, spec: CANONICAL_BOSS_ATTACK_SPECS.honeybear.A03,
  });
  assert.equal(hbA03.impactDisplacementPx, 0, 'Honeybear A03 uppercut impact must align with collision lane');
});

test('4. test_attack_timeline_contact_sync', () => {
  for (const bossId of ['wobble', 'honeybear', 'conductor', 'isoka']) {
    for (const [atkId, spec] of Object.entries(CANONICAL_BOSS_ATTACK_SPECS[bossId])) {
      const m = computeSpatialAlignmentMetrics({ bossId, attackId: atkId, spec });
      assert.equal(m.timingOffsetFrames, 0, `${bossId}.${atkId} collision start must synchronize with visual swing frame`);
    }
  }
});

test('5. test_weapon_reach_matches_visual', () => {
  for (const bossId of ['wobble', 'honeybear', 'conductor', 'isoka']) {
    for (const [atkId, spec] of Object.entries(CANONICAL_BOSS_ATTACK_SPECS[bossId])) {
      const m = computeSpatialAlignmentMetrics({ bossId, attackId: atkId, spec });
      assert.ok(
        m.reachMatchRatio >= 0.72 && m.reachMatchRatio <= 1.25,
        `${bossId}.${atkId} reachMatchRatio=${m.reachMatchRatio} drifted outside [0.72, 1.25]`
      );
    }
  }
});

test('6. test_directional_transform_parity (All 8 Compass Directions)', () => {
  const dirs = Object.entries(DIR8_TO_ANGLE);
  assert.equal(dirs.length, 8);
  for (const [dir, ang] of dirs) {
    const m = computeSpatialAlignmentMetrics({
      bossId: 'wobble', attackId: 'A01', originX: 600, originY: 360, aimAngle: ang,
      spec: CANONICAL_BOSS_ATTACK_SPECS.wobble.A01,
    });
    assert.equal(m.uncoveredActivePct, 0, `Wobble A01 dir=${dir} uncoveredActivePct must remain 0`);
    assert.ok(m.telegraphVsCollisionIoU >= 0.7, `Wobble A01 dir=${dir} IoU must remain consistent`);
  }
});

test('7. test_no_invisible_damage', () => {
  for (const bossId of ['wobble', 'honeybear', 'conductor', 'isoka']) {
    for (const [atkId, spec] of Object.entries(CANONICAL_BOSS_ATTACK_SPECS[bossId])) {
      const m = computeSpatialAlignmentMetrics({ bossId, attackId: atkId, spec });
      assert.equal(m.uncoveredActivePct, 0, `${bossId}.${atkId} dealt damage outside telegraph (${m.uncoveredActivePct}%)`);
    }
  }
});

test('8. test_no_false_safe_region', () => {
  // Inside active melee & slam corridors, telegraphed interior at impact center must register collision
  const wobbleSwipe = buildAuthoritativeAttackEnvelope({
    bossId: 'wobble', attackId: 'A01', originX: 500, originY: 340, aimAngle: 0, frameIdx: 8, totalFrames: 16,
    spec: CANONICAL_BOSS_ATTACK_SPECS.wobble.A01,
  });
  const pt = wobbleSwipe.impactPoints[0];
  assert.ok(
    wobbleSwipe.collisionShapes.some((s) => isPointInsideSpatialShape(pt.x, pt.y, s)),
    'Center of active Wobble swipe must not be a false-safe pocket'
  );
  const hbA01 = computeSpatialAlignmentMetrics({
    bossId: 'honeybear', attackId: 'A01', spec: CANONICAL_BOSS_ATTACK_SPECS.honeybear.A01,
  });
  assert.ok(hbA01.telegraphedSafePct <= 35, `Honeybear A01 telegraphedSafePct ${hbA01.telegraphedSafePct}% too high`);
});

test('9. test_approved_attack_art_unchanged', () => {
  const baselines = JSON.parse(fs.readFileSync(path.join(ROOT, 'pipeline/approved_boss_baselines.json'), 'utf8'));
  for (const bossId of PROTECTED_BENCHMARK_BOSS_IDS) {
    const base = baselines[bossId];
    assert.ok(base, `Missing baseline for protected boss ${bossId}`);
    const rel = `models/pack/boss_${bossId}.kpack.json`;
    assert.equal(sha256File(rel), base.fileSha256, `Protected pack ${rel} sha256 changed!`);
    const pack = JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8'));
    assert.equal(stableHashObj(pack.neutral), base.neutralHash, `${bossId} neutral frames modified`);
    assert.equal(stableHashObj(pack.attacks), base.attacksHash, `${bossId} attack frames modified`);
    assert.equal(stableHashObj(pack.projectiles), base.projectilesHash, `${bossId} projectile frames modified`);
    assert.deepEqual(CANONICAL_BOSS_PROJECTILE_KEYS[bossId], base.projKeys);
  }
});

// ============================================================================
// PART B — STASH STAT PERSISTENCE, V2->V3 EQUIPMENT MIGRATION & DUAL-WIELD
// ============================================================================

test('10. Cross-Run Stash preserves full rolled stats, recovers via V2 snapshot, and flags damaged legacy items', () => {
  const storage = makeMemoryStorage();
  const tpl = MASTER_233_ITEMS_CATALOG.find((i) => i.id === 'frostlance');
  const rolled = rollItemStats(tpl, createSeededRng(777));
  rolled.stars = 2;
  rolled.customPrimaryHex = '#38bdf8';
  rolled.customHiHex = '#e0f2fe';
  rolled.artRecipe = { primaryShape: 'trident_prong', material: 'ice_crystal' };

  const save = createDefaultSaveData();
  save.stashUnlocked = true;
  save.stats.victories = 1;
  const ex = extractItemsToStash(save, [rolled]);
  assert.equal(ex.ok, true);

  createRecoverySnapshot(save, storage, 'backup_test');
  writeSaveData(save, storage);

  const reloaded = loadSaveData(storage);
  assert.equal(reloaded.version, SAVE_SCHEMA_VERSION);
  assert.equal(reloaded.stash.length, 1);
  const stItem = reloaded.stash[0];
  assert.deepEqual(stItem.rolledTraits, rolled.rolledTraits);
  assert.equal(stItem.rolledAffixes.length, rolled.rolledAffixes.length);
  assert.equal(stItem.stars, 2);
  assert.equal(stItem.customPrimaryHex, '#38bdf8');
  assert.equal(stItem.customHiHex, '#e0f2fe');
  assert.deepEqual(stItem.artRecipe, rolled.artRecipe);
  assert.equal(Boolean(stItem.damagedLegacyStats), false);

  // Simulate stat-stripped entry repaired automatically from KIZUNA_RECOVERY_SNAPSHOT_V2
  const stripped = { ...reloaded, stash: [{ id: stItem.id, instanceId: stItem.instanceId, name: stItem.name, rarity: stItem.rarity, type: stItem.type, stars: 2, rolledAt: stItem.rolledAt }] };
  storage.setItem(SAVE_STORAGE_KEY, JSON.stringify(stripped));
  const recovered = loadSaveData(storage);
  assert.deepEqual(recovered.stash[0].rolledTraits, rolled.rolledTraits);
  assert.equal(Boolean(recovered.stash[0].damagedLegacyStats), false);

  // Without recovery snapshot, a statless legacy stash item is cleanly flagged damagedLegacyStats: true
  storage.removeItem(SAVE_RECOVERY_KEY);
  storage.setItem(SAVE_STORAGE_KEY, JSON.stringify(stripped));
  const damaged = loadSaveData(storage);
  assert.equal(damaged.stash[0].damagedLegacyStats, true);

  // Explicit rollback restores full intact snapshot
  createRecoverySnapshot(save, storage, 'rollback_check');
  const rb = restoreFromRecoverySnapshot(storage);
  assert.equal(rb.ok, true);
  assert.deepEqual(rb.saveData.stash[0].rolledTraits, rolled.rolledTraits);
});

test('11. V2->V3 Equipment Migration (1 Neck + 2 Arms) & Dual-Wield preserves multiShot === 1', () => {
  const validIds = new Set(MASTER_233_ITEMS_CATALOG.map((i) => i.id));
  const charmA = rollItemStats(MASTER_233_ITEMS_CATALOG.find((i) => i.id === 'glacierpendant'), createSeededRng(1));
  const charmB = rollItemStats(MASTER_233_ITEMS_CATALOG.find((i) => i.id === 'mooncollar'), createSeededRng(2));
  const charmC = rollItemStats(MASTER_233_ITEMS_CATALOG.find((i) => i.id === 'prismcharm'), createSeededRng(3));
  const sword = rollItemStats(MASTER_233_ITEMS_CATALOG.find((i) => i.id === 'frostlance'), createSeededRng(4));
  const shield = rollItemStats(MASTER_233_ITEMS_CATALOG.find((i) => i.id === 'frostshield'), createSeededRng(5));

  const mig = migrateEquippedSchema(
    { weapon: sword, shield, charms: [charmA, charmB, charmC] },
    [],
    24,
    validIds
  );
  assert.equal(mig.migratedFromV2, true);
  assert.equal(mig.equipped.neck.id, charmA.id);
  assert.equal(mig.equipped.leftArm.id, sword.id);
  assert.equal(mig.equipped.rightArm.id, shield.id);
  assert.deepEqual(mig.backpack.map((b) => b.id), [charmB.id, charmC.id]);

  // Dual-wielding two weapons in leftArm & rightArm yields dualWield: true with multiShot strictly 1
  const econ = createStarterEconomy(createSeededRng(19));
  const offhand = rollItemStats(MASTER_233_ITEMS_CATALOG.find((i) => i.id === 'seppukublade'), createSeededRng(6));
  equipItemFromEconomy(econ, sword, 'leftArm');
  equipItemFromEconomy(econ, offhand, 'rightArm');
  equipItemFromEconomy(econ, charmA, 'neck');
  const loadout = computeLoadoutStats(econ.equipped);
  assert.equal(loadout.stats.dualWield, true);
  assert.equal(loadout.stats.offhandWeaponType, offhand.type);
  assert.equal(loadout.stats.multiShot, 1);

  const wSave = createDefaultSaveData();
  wSave.stashUnlocked = true;
  wSave.stash = [offhand];
  const wd = withdrawStashItem(wSave, 0);
  assert.equal(wd.ok, true);
  applyPreRunStashLoadout(econ, [wd.item]);
  assert.ok([econ.equipped.leftArm?.id, econ.equipped.rightArm?.id].includes(offhand.id));
});

// ============================================================================
// PART C — 31 MAIN + 3 SECRET LEVELS (34 MAX), ROTATION-2 TIER2 & NG+
// ============================================================================

test('12. 31 Main Levels (15+15+Finale), Rotation-2 Tier2, 3 Independent Secrets (34 Max) & NG+ Clears', () => {
  const sched = createRunSchedule(424242, 0);
  assert.equal(sched.levels.length, 31);
  const rot1 = sched.levels.slice(0, 15);
  const rot2 = sched.levels.slice(15, 30);
  assert.equal(new Set(rot1.map((l) => l.bossId)).size, 15, 'Rotation 1 must pick 15 distinct bosses');
  assert.equal(new Set(rot2.map((l) => l.bossId)).size, 15, 'Rotation 2 must pick 15 distinct bosses');
  for (const b of rot1.concat(rot2)) {
    assert.ok(REGULAR_24_BOSS_IDS.includes(b.bossId), `Boss ${b.bossId} must come from 24-boss pool`);
    assert.ok(!['porkking', 'gatekeeper', 'storm', 'pip', 'pop'].includes(b.bossId));
  }
  assert.deepEqual(sched.levels[30].bosses, ['pip', 'pop']);

  const dir = createDirectorState({ seed: 424242, ngPlusLevel: 1 });
  const st = createCombatState({ rng: createSeededRng(77), ngPlus: 1 });

  // Main level 16 spawns Rotation 2 tier2 boss
  const l16 = getMainLevelEncounterDef(dir, 16);
  assert.equal(l16.rotationTier, 2);
  spawnMainLevelEncounter(st, dir, 16);
  assert.equal(st.enemies.find((e) => e.isBoss).rotationTier, 2);

  // Killing mob_pig_elite arms Pork King secret portal without altering mainLevelIndex
  const pigElite = { id: 888, entityId: 'mob_pig_elite', isBoss: false, x: 300, y: 300, hp: 10, maxHp: 10, dead: false };
  st.enemies.push(pigElite);
  applyDamageToEnemy(st, pigElite, 50);
  assert.equal(st.secrets.porkKingArmed, true);

  // Entering Pork King, Gatekeeper, and Storm secrets keeps mainLevelIndex intact and totals 34 levels max
  const beforeMainIdx = dir.mainLevelIndex;
  spawnSecretPorkKingEncounter(st, dir);
  assert.equal(dir.isSecretEncounter, true);
  assert.equal(dir.activeSecretId, 'porkking');
  assert.equal(dir.mainLevelIndex, beforeMainIdx);
  recordLevelCompletion(dir);

  spawnSecretGatekeeperEncounter(st, dir);
  assert.equal(dir.activeSecretId, 'gatekeeper');
  recordLevelCompletion(dir);

  spawnSecretStormEncounter(st, dir);
  assert.equal(dir.activeSecretId, 'storm');
  recordLevelCompletion(dir);

  assert.equal(dir.secretLevelsCompleted, 3);
  assert.equal(dir.mainLevelsCompleted, 0);
  assert.equal(dir.totalLevelsCompleted, 3);
  assert.equal(dir.mainLevelIndex, beforeMainIdx);

  // Save persistence of highestClearedNgPlus & ngPlusClears
  const save = createDefaultSaveData();
  save.stats.victories = 2;
  save.stats.highestClearedNgPlus = 1;
  save.stats.ngPlusClears = 1;
  save.secrets.porkKingCleared = true;
  const cleanSave = migrateAndSanitizeSave(save);
  assert.equal(cleanSave.stats.highestClearedNgPlus, 1);
  assert.equal(cleanSave.stats.ngPlusClears, 1);
  assert.equal(cleanSave.secrets.porkKingCleared, true);

  void stepBossDirector;
  void isWaveCleared;
  void stepCombatFrame;
});

// ============================================================================
// PART D — CHROME CACHE 48 MB BYTE-BUDGET LRU, STRICT FALLBACK & SANDBOX PARITY
// ============================================================================

test('13. KpackStreamer enforces 48 MB byte-budget LRU eviction, strict entity/attack fallback & Sandbox parity mode', async () => {
  const prevDoc = globalThis.document;
  const created = [];
  globalThis.document = {
    createElement() {
      const c = {
        width: 0,
        height: 0,
        getContext() {
          return {
            save() {}, restore() {}, scale() {}, fillText() {},
          };
        },
      };
      created.push(c);
      return c;
    },
  };

  try {
    // Set small 4 MB floor byte budget (each 400x400*4 = 640 KB entry) to force byte-budget eviction well below maxBitmaps=128
    const streamer = new KpackStreamer('/models/pack', 128, 3, 4 * 1024 * 1024);
    const pal = [];
    const lookup = new Map();
    const bigRle = encodePackedFrameToRle({
      cols: 120, rows: 80,
      g: '#'.repeat(120 * 80),
      p: ['#38bdf8'],
      ci: new Array(120 * 80).fill(0),
    }, lookup, pal);

    for (let i = 0; i < 30; i++) {
      streamer.getFrameBitmap('boss_wobble', `wobble:A01:S:${i}`, bigRle, pal, 2.6, 4.05);
    }
    const stats = streamer.getCacheStats();
    assert.ok(stats.currentBitmapBytes <= stats.maxBitmapBytes, `Bytes ${stats.currentBitmapBytes} exceeded cap ${stats.maxBitmapBytes}`);
    assert.ok(stats.evictions > 0, 'Expected byte-budget LRU evictions');
    assert.ok(created.some((c) => c.width === 0 && c.height === 0), 'Evicted canvases must be reset to 0x0');

    // Strict fallback must NOT return unrelated attack A02 when A01 is missing
    const strictStreamer = new KpackStreamer('/models/pack', 64, 3);
    strictStreamer.getFrameBitmap('boss_wobble', 'wobble:A02:S:0', bigRle, pal);
    const fb = strictStreamer.requestFrameBitmap('boss_wobble', 'wobble:A01:S:4', bigRle, pal, 2.6, 4.05, [], 2);
    assert.equal(fb, null, 'Strict fallback must not cross-substitute A02 frame for A01');

    // Once neutral pose exists, strict fallback may safely fall back to neutral
    strictStreamer.getFrameBitmap('boss_wobble', 'wobble:neutral:S', bigRle, pal);
    const fbNeutral = strictStreamer.requestFrameBitmap('boss_wobble', 'wobble:A01:S:5', bigRle, pal, 2.6, 4.05, [], 2);
    assert.ok(fbNeutral && fbNeutral._cacheKey === 'wobble:neutral:S');
    assert.ok(strictStreamer.getCacheStats().fallbackHits >= 1);
  } finally {
    globalThis.document = prevDoc;
  }

  // Verify Sandbox ATTACK_GEOMETRY_PARITY mode & CMP-22 SHA-256 lock
  const { createHash } = await import('node:crypto');
  const locks = JSON.parse(fs.readFileSync(path.join(ROOT, 'pipeline/approved_protected_locks.json'), 'utf8'));
  const archiveRel = 'pipeline/archive/KIZUNA_CREATOR_SANDBOX.pre_upgrade.html';
  const archiveBuf = fs.readFileSync(path.join(ROOT, archiveRel));
  assert.equal(createHash('sha256').update(archiveBuf).digest('hex'), locks.files[archiveRel].sha256);
  const rootSandbox = fs.readFileSync(path.join(ROOT, 'KIZUNA_CREATOR_SANDBOX.html'), 'utf8');
  assert.ok(rootSandbox.includes('value="ATTACK_GEOMETRY_PARITY"'));
  assert.ok(rootSandbox.includes('drawAttackGeometryParityOverlay'));
});
