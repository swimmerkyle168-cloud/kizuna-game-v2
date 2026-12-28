import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

import {
  createSeededRng,
  D2_IAS_NEGATIVE_BREAKPOINTS_PCT,
  calcD2BreakpointTierPct,
  calcSignatureStarMultiplier,
  SIGNATURE_BONUS_TIER_MAX,
  SIGNATURE_BONUS_TIER_TABLE,
  calcSignatureBonusTierMult,
  calcNgAutoWeaponScale,
} from '../src/game/contracts.mjs';
import {
  createStarterEconomy,
  createDefaultVendorBuffs,
  applyGemVendorPurchase,
  applyVendorBuffsToStats,
  compareCandidateWithEquipped,
} from '../src/game/loot_economy.mjs';
import {
  SIGNATURE_RELIC_ARCHETYPES,
  generateSignatureRelicOffers,
} from '../src/game/boss_director.mjs';
import {
  createCombatState,
  calcD2BreakpointPeriodFrames,
  computePlayerHitDamage,
  applyDamageToPlayer,
  applyDamageToEnemy,
  applyStatusToPlayer,
  pointTestCombatShape,
  stepCombatFrame,
} from '../src/game/combat_engine.mjs';
import {
  distPointToSeg2D,
  testShapeXYAgainstRadius,
} from '../src/game/attack_spatial_contract.mjs';
import { sweptSegmentCircleDistSq } from '../src/game/attack_trajectory_contract.mjs';
import {
  isPathInsideDir,
  enqueueAtomicFileWrite,
  enqueueAtomicChunkWrite,
} from '../src/server/path_and_atomic_io.mjs';
import {
  CoopPveSessionManager,
  COOP_EVENT_RING_CAPACITY,
} from '../src/game/coop_session_manager.mjs';
import {
  createDefaultSaveData,
  sanitizeStashItem,
  saveSlotData,
  loadSaveSlot,
  writeSaveFileAtomicNode,
} from '../src/game/save_codex.mjs';

test('Wave 3.1: sigStarMult is 0 / 30% / 60% and sigBonusTier scales cleanly to +3 cap', () => {
  assert.equal(calcSignatureStarMultiplier(0), 0);
  assert.equal(calcSignatureStarMultiplier(1), 0.3);
  assert.equal(calcSignatureStarMultiplier(2), 0.6);
  assert.equal(calcSignatureStarMultiplier(5), 0.6);
  assert.equal(calcSignatureStarMultiplier(-2), 0);

  assert.equal(SIGNATURE_BONUS_TIER_MAX, 3);
  assert.deepEqual(Array.from(SIGNATURE_BONUS_TIER_TABLE), [0, 0.2, 0.35, 0.45]);
  assert.equal(calcSignatureBonusTierMult(0), 0);
  assert.equal(calcSignatureBonusTierMult(1), 0.2);
  assert.equal(calcSignatureBonusTierMult(2), 0.35);
  assert.equal(calcSignatureBonusTierMult(3), 0.45);
  assert.equal(calcSignatureBonusTierMult(9), 0.45);

  const rawStash = sanitizeStashItem({ id: 'w_test', name: 'Test Blade', rarity: 'Rare', type: 'Sword', stars: 1 });
  assert.equal(rawStash.sigStarMult, 0.3);
});

test('Wave 3.2: Signature Spell NG+ scaling avoids double-dip, supports 3 Relics & diminishing vendor caps', () => {
  const basePlayer = {
    stats: {
      baseDmgMin: 100,
      baseDmgMax: 100,
      edmgPct: 0,
      eleDmgPct: 0,
      sigDmgPct: 0,
      sigCdrPct: 0,
      sigBonusTier: 0,
      sigStarMult: 0,
      critChancePct: 0,
      critDmgPct: 0,
      deadlyChancePct: 0,
    },
  };
  const ng0 = computePlayerHitDamage(basePlayer, 1, true, createSeededRng(7), 0);
  const ng3 = computePlayerHitDamage(basePlayer, 1, true, createSeededRng(7), 3);
  assert.ok(Math.abs(ng3.damage / ng0.damage - calcNgAutoWeaponScale(3)) < 0.05);

  // If a weapon drop already baked NG+ scaling into minD/maxD, ngScaledBaseDmg prevents double-dipping
  const ng3NoDoubleDip = computePlayerHitDamage(basePlayer, 1, true, createSeededRng(7), 3, { ngScaledBaseDmg: true });
  assert.equal(ng3NoDoubleDip.damage, ng0.damage);

  // Signature Relic offers & vendor diminishing returns / caps
  assert.equal(SIGNATURE_RELIC_ARCHETYPES.length, 3);
  const offers = generateSignatureRelicOffers(4, 123, 1);
  assert.deepEqual(offers.map((o) => o.archetypeId), ['sig_runestone', 'sig_hourglass', 'sig_catalyst']);

  const econ = createStarterEconomy();
  econ.gold = 99999;
  const vb = createDefaultVendorBuffs();
  econ.vendorBuffs = vb;

  const r1 = applyGemVendorPurchase(econ, { ...offers[0], purchased: false });
  const r2 = applyGemVendorPurchase(econ, { ...offers[1], purchased: false });
  const r3 = applyGemVendorPurchase(econ, { ...offers[2], purchased: false });
  assert.equal(r1.ok, true);
  assert.equal(r2.ok, true);
  assert.equal(r3.ok, true);
  assert.equal(econ.gold, 99999 - (offers[0].priceGold + offers[1].priceGold + offers[2].priceGold));

  // Push vendor buffs past caps and verify soft diminishing returns + hard caps
  vb.sigDmgPct = 240;
  vb.sigCdrPct = 80;
  vb.sigBonusTier = 10;
  const applied = applyVendorBuffsToStats({ sigDmgPct: 0, sigCdrPct: 0, sigBonusTier: 0, edmgPct: 0, eleDmgPct: 0 }, vb);
  assert.equal(applied.sigCdrPct, 40, 'sigCdrPct must cap at 40%');
  assert.equal(applied.sigBonusTier, 3, 'sigBonusTier must cap at +3');
  assert.equal(applied.sigDmgPct, 180, 'vendor sigDmgPct above 120% halves (120 + (240-120)*0.5 = 180)');

  // Candidate comparison exposes sigDmgPct / sigCdrPct / sigBonusTier deltas
  const cmp = compareCandidateWithEquipped(econ, {
    id: 'cmp_sig',
    name: 'Sigil Charm',
    type: 'Charm',
    slot: 'neck',
    rarity: 'Rare',
    rolledTraits: {
      sigdmg: 25,
      sigcdr: 12,
      sigtier: 1,
    },
  });
  assert.ok(Array.isArray(cmp.deltas));
  assert.ok(cmp.deltas.some((d) => d.label === 'Sig Dmg%' && d.diff === 25));
  assert.ok(cmp.deltas.some((d) => d.label === 'Sig CDR%' && d.diff === 12));
  assert.ok(cmp.deltas.some((d) => d.label === 'Sig Tier' && d.diff === 1));
});

test('Wave 3.3: Negative D2 IAS breakpoints & chill slow produce fair slower frame periods', () => {
  assert.deepEqual(Array.from(D2_IAS_NEGATIVE_BREAKPOINTS_PCT), [-50, -35, -20, -10]);
  assert.equal(calcD2BreakpointTierPct(-5), -5);
  assert.equal(calcD2BreakpointTierPct(-25), -25);
  assert.equal(calcD2BreakpointTierPct(-75), -50);
  assert.ok(calcD2BreakpointPeriodFrames(24, -25) > calcD2BreakpointPeriodFrames(24, 0));

  const st = createCombatState({ seed: 404 });
  st.player.stats.chillResistPct = 0;
  st.player.chillFrames = 120;
  st.player.hp = 9999;
  st.player.maxHp = 9999;
  st.player.invulnFrames = 999;
  st.enemies.push({ id: 'dummy', x: st.player.x + 120, y: st.player.y, hp: 99999, maxHp: 99999, hurtboxRadius: 24, dead: false });
  st.player.stats.armWeapons = [{ slot: 'rightArm', baseFrames: 24, element: 'physical', damageMin: 10, damageMax: 10, rangePx: 260, weaponType: 'Sword' }];
  st.input.fire = true;
  st.input.aimAngle = 0;
  stepCombatFrame(st, null, []);
  const chilledCd = st.player.itemAttackCooldowns[0];
  assert.equal(chilledCd, calcD2BreakpointPeriodFrames(24, -25), 'Chilled player should use negative D2 IAS breakpoint tier');
});

test('Wave 3.4: Phys/Ele split, zero critDmgPct dead zone, Crit/Deadly mutual exclusion & phys-only armorShred', () => {
  const player = {
    stats: {
      baseDmgMin: 150,
      baseDmgMax: 150,
      eleDmgPct: 0,
      flatEle: 100,
      edmgPct: 0,
      critChancePct: 100,
      critDmgPct: 0,
      deadlyChancePct: 100,
    },
  };
  const critHit = computePlayerHitDamage(player, 1, false, createSeededRng(11), 0);
  assert.equal(critHit.isCrit, true);
  assert.equal(critHit.isDeadly, false, 'Deadly must never stack on top of Crit');
  assert.equal(critHit.damage, 500, 'At critDmgPct=0, Crit must be exactly 2.0x with zero dead zone');

  const boosted = computePlayerHitDamage(
    { stats: { ...player.stats, critDmgPct: 10 } },
    1,
    false,
    createSeededRng(11),
    0,
  );
  assert.equal(boosted.damage, Math.round(250 * 2.1), 'critDmgPct=10 must immediately scale to 2.1x');

  const deadlyOnly = computePlayerHitDamage(
    { stats: { ...player.stats, critChancePct: 0, deadlyChancePct: 100 } },
    1,
    false,
    createSeededRng(11),
    0,
  );
  assert.equal(deadlyOnly.isCrit, false);
  assert.equal(deadlyOnly.isDeadly, true);
  assert.equal(deadlyOnly.damage, 500);

  // armorShred (1.25x) amplifies strictly physical portion, never elemental portion
  const st = createCombatState({ seed: 12 });
  const enemy = { id: 'shred_t', x: 300, y: 300, hp: 1000, maxHp: 1000, armorShredFrames: 120, dead: false };
  st.enemies.push(enemy);
  applyDamageToEnemy(st, enemy, 250, false, false, { physDamage: 150, eleDamage: 100 });
  assert.equal(1000 - enemy.hp, 288, 'Expected Math.round(150 * 1.25 + 100) = 288');
});

test('Wave 3.5: flatDr full chip absorption, shield hitstop=0, graze vs boss i-frames & status skip', () => {
  const st = createCombatState({ seed: 55 });
  st.player.hp = 100;
  st.player.maxHp = 100;
  st.player.stats.flatDr = 20;
  st.player.stats.armorMitigationPct = 0;

  // Fully absorbed chip hit -> 0 dmg, 0 trauma, 0 hitstop, 0 i-frames
  const chip = applyDamageToPlayer(st, 15, 0, 0, { isBoss: false });
  assert.equal(chip, 0);
  assert.equal(st.player.hp, 100);
  assert.equal(st.trauma, 0);
  assert.equal(st.hitstopFrames, 0);
  assert.equal(st.player.grazeInvulnFrames, 0);
  assert.equal(st.player.invulnFrames, 0);

  // Shield-absorbed small hit -> returns finalDmg, 0 HP loss, 0 hitstop
  st.player.stats.flatDr = 0;
  st.player.shieldHp = 50;
  const absorbed = applyDamageToPlayer(st, 10, 0, 0, { isBoss: false });
  assert.equal(absorbed, 10);
  assert.equal(st.player.hp, 100);
  assert.equal(st.player.shieldHp, 40);
  assert.equal(st.hitstopFrames, 0);

  // Light non-boss graze hit -> grazeInvulnFrames = 10 (not full 36f boss i-frames)
  st.player.shieldHp = 0;
  st.player.invulnFrames = 0;
  st.player.grazeInvulnFrames = 0;
  const grazeDmg = applyDamageToPlayer(st, 5, 0, 0, { isBoss: false });
  assert.equal(grazeDmg, 5);
  assert.equal(st.player.grazeInvulnFrames, 10);
  assert.equal(st.player.invulnFrames, 0);

  // Boss heavy hit -> full 36f invulnFrames + status skip while invulnerable
  st.player.grazeInvulnFrames = 0;
  st.player.invulnFrames = 0;
  st.trauma = 0;
  const bossDmg = applyDamageToPlayer(st, 40, 0, 0, { isBoss: true });
  assert.equal(bossDmg, 40);
  assert.equal(st.player.invulnFrames, 36);
  assert.ok(st.trauma > 0.1);

  // Skip status application when player is invulnerable inside stepCombatFrame
  st.player.chillFrames = 0;
  st.player.invulnFrames = 20;
  st.pools.projectiles.push({
    ...st.pools.projectiles[0],
    active: true,
    owner: 'enemy',
    x: st.player.x,
    y: st.player.y,
    vx: 0,
    vy: 0,
    radius: 20,
    damage: 15,
    statusEffect: 'CHILL',
    statusFrames: 90,
    lifeFrames: 60,
    maxLifeFrames: 60,
  });
  stepCombatFrame(st, null, []);
  assert.equal(st.player.chillFrames, 0, 'Status ailments must not apply during invulnerability');
  // Sanity: direct applyStatusToPlayer still works when caller explicitly invokes it
  applyStatusToPlayer(st, 'CHILL', 60);
  assert.ok(st.player.chillFrames >= 60);
});

test('Wave 3.6: 2.5D collision handles zero-length segments, sector rays/origin, and rotated ellipses', () => {
  // Zero-length segments must not produce NaN
  assert.equal(distPointToSeg2D(3, 4, 0, 0, 0, 0), 5);
  assert.equal(sweptSegmentCircleDistSq(10, 10, 10, 10, 13, 14), 25);
  assert.equal(
    pointTestCombatShape(10, 10, 5, { kind: 'capsule', x: 10, y: 10, x2: 10, y2: 10, width: 8 }),
    true,
  );
  assert.equal(
    testShapeXYAgainstRadius(10, 10, 5, { kind: 'capsule', x: 10, y: 10, x1: 10, y1: 10, width: 8 }),
    true,
  );

  // Sector / ring_arc origin overlap, straight boundary ray & arcSpan halved alias
  const sector = { kind: 'sector', x: 100, y: 100, angle: 0, arcSpan: Math.PI / 2, innerRadius: 0, outerRadius: 120 };
  assert.equal(pointTestCombatShape(100, 100, 6, sector), true, 'Origin inside sector hits');
  assert.equal(testShapeXYAgainstRadius(100, 100, 6, sector), true);
  // Point just outside the +45° straight edge within radius -> hits via straight ray check
  const edgeX = 100 + Math.cos(Math.PI / 4) * 60 - Math.sin(Math.PI / 4) * 4;
  const edgeY = 100 + Math.sin(Math.PI / 4) * 60 + Math.cos(Math.PI / 4) * 4;
  assert.equal(pointTestCombatShape(edgeX, edgeY, 8, sector), true, 'Circle clipping straight sector edge hits');
  assert.equal(testShapeXYAgainstRadius(edgeX, edgeY, 8, sector), true);
  // Point well outside arcSpan (90° from facing 0) -> misses
  assert.equal(pointTestCombatShape(100, 180, 6, sector), false);
  assert.equal(testShapeXYAgainstRadius(100, 180, 6, sector), false);

  // Stretched & rotated ellipse (exact 4-iteration Chatillon evolute test)
  const ellipse = { kind: 'ellipse', x: 200, y: 200, rx: 100, ry: 20, angle: Math.PI / 4 };
  // Along major axis inside -> hit
  assert.equal(pointTestCombatShape(200 + 50, 200 + 50, 5, ellipse), true);
  assert.equal(testShapeXYAgainstRadius(200 + 50, 200 + 50, 5, ellipse), true);
  // Along minor axis just outside ry=20 by 12px with r=5 -> must miss (naive scaling wrongly hits near corners)
  const perpX = 200 - Math.SQRT1_2 * 32;
  const perpY = 200 + Math.SQRT1_2 * 32;
  assert.equal(pointTestCombatShape(perpX, perpY, 5, ellipse), false);
  assert.equal(testShapeXYAgainstRadius(perpX, perpY, 5, ellipse), false);
});

test('Wave 3.7: Path confinement, serialized atomic writes, and chunk writes', async () => {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'kizuna-w3-io-'));
  try {
    assert.equal(isPathInsideDir(path.join(tmpDir, 'nested', 'a.json'), tmpDir), true);
    assert.equal(isPathInsideDir(tmpDir, tmpDir), false);
    assert.equal(isPathInsideDir(`${tmpDir}-evil/file.json`, tmpDir), false, 'Sibling prefix collision must be rejected');
    assert.equal(isPathInsideDir(path.join(tmpDir, '..', 'escape.txt'), tmpDir), false);

    const target = path.join(tmpDir, 'concurrent.json');
    await Promise.all([
      enqueueAtomicFileWrite(target, '{"n":1}', { baseDir: tmpDir }),
      enqueueAtomicFileWrite(target, '{"n":2}', { baseDir: tmpDir }),
      enqueueAtomicFileWrite(target, '{"n":3}', { baseDir: tmpDir }),
    ]);
    assert.equal(await fs.readFile(target, 'utf8'), '{"n":3}');

    const skipRes = await enqueueAtomicFileWrite(target, '{"n":999}', { baseDir: tmpDir, skipIfExists: true });
    assert.equal(skipRes.status, 'skipped');
    assert.equal(await fs.readFile(target, 'utf8'), '{"n":3}');

    const chunkTarget = path.join(tmpDir, 'chunked.bin');
    await enqueueAtomicChunkWrite(chunkTarget, Buffer.from('hello '), 0, { baseDir: tmpDir });
    await enqueueAtomicChunkWrite(chunkTarget, Buffer.from('world'), 6, { baseDir: tmpDir });
    assert.equal(await fs.readFile(chunkTarget, 'utf8'), 'hello world');
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
});

test('Wave 3.8: Co-op session separates hostSecret, validates explicitly, reaps idle sessions & polls ring buffer', () => {
  const mgr = new CoopPveSessionManager({ enableReaper: false, idleTtlMs: 10_000 });
  const created = mgr.createSession({ hostName: 'Sev' });
  assert.ok(created.hostSecret && created.hostSecret.length >= 16);
  assert.equal('hostSecret' in created.session, false, 'hostSecret must never appear in public session state');
  assert.notEqual(created.hostSecret, created.playerToken, 'hostSecret must be distinct from playerToken');

  const joined = mgr.joinSession(created.session.sessionId, { playerName: 'Happi' });
  assert.equal('hostSecret' in joined, false);
  assert.equal('hostSecret' in joined.session, false);

  // Explicit hostSecret required when option is set
  assert.throws(
    () => mgr.commitNextEncounter(created.session.sessionId, created.playerToken, { nextMainLevel: 2 }, { requireExplicitHostSecret: true }),
    (err) => err.statusCode === 403,
  );
  assert.throws(
    () => mgr.commitNextEncounter(created.session.sessionId, joined.playerToken, { nextMainLevel: 2 }, { requireExplicitHostSecret: true }),
    (err) => err.statusCode === 403,
  );

  // Valid hostSecret succeeds
  const next = mgr.commitNextEncounter(
    created.session.sessionId,
    created.hostSecret,
    { nextMainLevel: 2, outcome: 'victory' },
    { requireExplicitHostSecret: true },
  );
  assert.equal(next.mainLevel, 2);

  // Bounded event ring poll
  const poll = mgr.getRecentEvents(created.session.sessionId, joined.playerToken, 0);
  assert.ok(poll.events.length >= 1);
  assert.equal(poll.capacity, COOP_EVENT_RING_CAPACITY);

  // Idle session reaper
  const stored = mgr.sessions.get(created.session.sessionId);
  stored.updatedAtMs = Date.now() - 25_000;
  assert.equal(mgr.reapExpiredSessions(Date.now()), 1);
  assert.equal(mgr.sessions.size, 0);
});

test('Wave 3.9: save_codex enforces monotonic saveRevision, stale rejection & atomic node writes', async () => {
  const mem = new Map();
  const storage = {
    getItem: (k) => (mem.has(k) ? mem.get(k) : null),
    setItem: (k, v) => mem.set(k, String(v)),
    removeItem: (k) => mem.delete(k),
  };

  const d1 = createDefaultSaveData();
  d1.saveRevision = 5;
  assert.equal(saveSlotData('slot_1', d1, storage, { preserveRevision: false }), true);
  const loaded1 = loadSaveSlot('slot_1', storage);
  assert.equal(loaded1.saveRevision, 6);

  const stale = createDefaultSaveData();
  stale.saveRevision = 2;
  assert.equal(saveSlotData('slot_1', stale, storage, { rejectStaleRevision: true }), false);
  assert.equal(loadSaveSlot('slot_1', storage).saveRevision, 6);

  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'kizuna-w3-save-'));
  try {
    const saveFile = path.join(tmpDir, 'save.json');
    const disk1 = createDefaultSaveData();
    disk1.saveRevision = 5;
    const w1 = await writeSaveFileAtomicNode(saveFile, disk1);
    assert.equal(w1.ok, true);
    assert.equal(w1.saveRevision, 6);

    const wStale = await writeSaveFileAtomicNode(saveFile, stale, { rejectStaleRevision: true });
    assert.equal(wStale.ok, false);
    assert.equal(wStale.reason, 'STALE_SAVE_REVISION');

    const w2 = await writeSaveFileAtomicNode(saveFile, { ...disk1, saveRevision: 6 });
    assert.equal(w2.ok, true);
    assert.equal(w2.saveRevision, 7);
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
});
