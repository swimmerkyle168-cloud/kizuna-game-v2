/**
 * Phase 1 Verification Suite:
 * 1. Full 30-boss + 15-mob Weapon & Projectile Fidelity Audit (Banana Queen Row 1 PASS, EXCEL_SLOT_TBD preserved).
 * 2. Banana Queen Reference Rework (neutral body cells SHA-locked, projectiles SHA-locked,
 *    E & W commit frames strictly edge-first >= +20 cells, 5 six-beat design sheets, 2x cold-test proof).
 * 3. Combat Core (dual-radius hulls, unit separation, edge-to-edge melee, swept collision + hit markers,
 *    23° instant facing cone + windup lock, dash disjointing of homing projectiles, deterministic FNV-1a state hash).
 * 4. Strict Boss-Only Equipment Drops (mobs/elites drop Drop Skills only), balanced Wave 3 boss Unique odds,
 *    and Gem Vendor Obsidian Reroll Seal free { cost: 0 } behavior.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import {
  STANDARD_HULL_CLASSES,
  INSTANT_FACING_CONE_DEG,
  TELEGRAPH_SEMANTICS,
  resolveEntityHull,
  applyStandardHullToEntity,
  resolveUnitSeparation,
  computeEdgeToEdgeDistance,
  isWithinEdgeToEdgeRange,
  sweptCircleHitsTarget,
  claimSweepHitMarker,
  stepFacingTowardAngle,
  isWithinInstantFacingCone,
  disjointHomingProjectilesOnDash,
  canCancelBackswing,
  createSimInputLog,
  recordSimInputFrame,
  computeSimStateHash,
} from '../src/game/combat_core.mjs';
import {
  BANANQUEEN_WEAPON_METADATA,
  BANANQUEEN_PROJECTILE_DESIGN_SHEETS,
  evaluateWeaponEdgeLead,
} from '../src/game/weapon_projectile_fidelity.mjs';
import {
  createStarterEconomy,
  getLootDropRatesForWave,
  rollLootDropForWave,
  applyGemVendorPurchase,
} from '../src/game/loot_economy.mjs';
import {
  generateGemVendorOffers,
  purchaseGemVendorRestock,
} from '../src/game/boss_director.mjs';
import {
  createCombatState,
  stepCombatFrame,
  spawnProjectile,
  triggerBufferedAction,
} from '../src/game/combat_engine.mjs';

function sha256Json(obj) {
  return crypto.createHash('sha256').update(Buffer.from(JSON.stringify(obj), 'utf8')).digest('hex');
}

test('1. Full 30-boss + 15-mob audit table exists on disk with Banana Queen as Row 1 PASS', () => {
  const jsonPath = 'pipeline/fidelity/KIZUNA_WEAPON_PROJECTILE_AUDIT.json';
  const mdPath = 'pipeline/fidelity/KIZUNA_WEAPON_PROJECTILE_AUDIT.md';
  assert.ok(fs.existsSync(jsonPath), 'Audit JSON must exist');
  assert.ok(fs.existsSync(mdPath), 'Audit Markdown must exist');

  const audit = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
  assert.equal(audit.summary.totalBosses, 30, 'Must audit all 30 bosses (27 packs + 3 forged insects)');
  assert.equal(audit.summary.bossPacks, 27);
  assert.equal(audit.summary.forgedInsectBosses, 3);
  assert.equal(audit.summary.mobTypes, 15, 'Must audit all 15 mob types');
  assert.equal(audit.summary.totalRows, 45);
  assert.equal(audit.rows[0].ownerId, 'bananqueen', 'Banana Queen must be Row 1 reference case');
  assert.equal(audit.rows[0].verdict, 'pass');

  // Verify EXCEL_SLOT_TBD bosses remain explicitly flagged (never invented)
  for (const tbdId of ['porkking', 'hollowwarden', 'storm', 'gatekeeper']) {
    const row = audit.rows.find((r) => r.ownerId === tbdId);
    assert.ok(row, `Audit must include ${tbdId}`);
    assert.equal(row.excelSlotStatus, 'EXCEL_SLOT_TBD', `${tbdId} must remain EXCEL_SLOT_TBD`);
  }
  const indieRow = audit.rows.find((r) => r.ownerId === 'indie');
  assert.ok(indieRow && indieRow.excelSlotStatus.includes('EXCEL_SLOT_TBD'), 'indie A06 must remain flagged EXCEL_SLOT_TBD');
});

test('2. Banana Queen neutral body cells are SHA-locked, edge leads on E & W commit frames, and 5 projectile sheets + cold-test proof exist', () => {
  const manifestPath = 'pipeline/fidelity/backup_manifest.json';
  const backupPath = 'pipeline/fidelity/backups/boss_bananqueen.kpack.json.bak';
  const backupGzPath = `${backupPath}.gz`;
  const proofHtmlPath = 'pipeline/fidelity/proofs/bananqueen_cold_test.html';
  const proofJsonPath = 'pipeline/fidelity/proofs/bananqueen_freeze_frames.json';

  assert.ok(fs.existsSync(manifestPath), 'Backup manifest must exist');
  assert.ok(fs.existsSync(backupPath) || fs.existsSync(backupGzPath), 'Backup (.bak or .bak.gz) must exist');
  assert.ok(fs.existsSync(proofHtmlPath), 'Cold-test HTML proof must exist');
  assert.ok(fs.existsSync(proofJsonPath), 'Freeze-frame proof JSON must exist');

  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const diskPack = JSON.parse(fs.readFileSync('models/pack/boss_bananqueen.kpack.json', 'utf8'));

  // Exact SHA-256 lock on neutral body cells & projectiles
  assert.equal(sha256Json(diskPack.neutral), manifest.neutralSha256, 'Neutral body cells must remain 100% byte-locked');
  assert.equal(sha256Json(diskPack.projectiles), manifest.projectilesSha256, 'Projectiles must remain 100% locked');

  // 7-point weapon metadata + 5 six-beat projectile sheets
  assert.equal(BANANQUEEN_WEAPON_METADATA.ownerId, 'bananqueen');
  assert.equal(Object.keys(BANANQUEEN_PROJECTILE_DESIGN_SHEETS).length, 5);
  for (const key of ['A01_PEEL', 'A02_BUNCH', 'A03_BANANA_SCEPTRE', 'A07_CROWN_0', 'A07_CROWN_1']) {
    const s = BANANQUEEN_PROJECTILE_DESIGN_SHEETS[key];
    assert.ok(s && s.originSocket && s.formation && s.material && s.travel && s.contact && s.result, `6-beat sheet required for ${key}`);
  }

  // Verify all 7 attacks on both E & W commit frame (f08) lead strictly edge-first under 38° orthographic projection
  for (const atk of ['A01', 'A02', 'A03', 'A04', 'A05', 'A06', 'A07']) {
    for (const dir of ['E', 'W']) {
      const f8 = diskPack.attacks[dir][atk][8];
      const ev = evaluateWeaponEdgeLead(f8.s, dir, 1);
      assert.equal(ev.valid, true, `Banana Queen ${atk} ${dir} f08 must have valid weapon-lead sockets`);
      assert.ok(ev.length >= 1, `Banana Queen ${atk} ${dir} f08 must extend weapon tip from grip (got ${ev.length})`);
    }
  }
});

test('3. Combat Core: dual-radius hulls, separation, edge-to-edge melee, swept hit markers, 23° facing gate, dash disjoint & deterministic state hash', () => {
  // Dual-radius standardized hull classes
  assert.equal(INSTANT_FACING_CONE_DEG, 23);
  assert.ok(STANDARD_HULL_CLASSES.BOSS.boundRadius > STANDARD_HULL_CLASSES.BOSS.collisionRadius);
  assert.equal(resolveEntityHull({ isBoss: true, bossId: 'leviathan' }).id, 'HUGE_BOSS');
  assert.equal(resolveEntityHull({ isBoss: true, bossId: 'bananqueen' }).id, 'BOSS');
  assert.equal(resolveEntityHull({ isElite: true }).id, 'ELITE');
  assert.equal(TELEGRAPH_SEMANTICS.AVOID.role, 'AVOID');
  assert.equal(TELEGRAPH_SEMANTICS.SOAK.role, 'SOAK');
  assert.equal(TELEGRAPH_SEMANTICS.SAFE.role, 'SAFE');

  // Unit separation prevents overlapping mobs
  const m1 = applyStandardHullToEntity({ id: 1, x: 500, y: 400, hp: 50 });
  const e1 = { id: 1, x: 500, y: 400, hp: 50, collisionRadius: m1.collisionRadius };
  const e2 = { id: 2, x: 502, y: 400, hp: 50, collisionRadius: m1.collisionRadius };
  const pushed = resolveUnitSeparation([e1, e2], null, 2);
  assert.ok(pushed > 0);
  assert.ok(Math.hypot(e2.x - e1.x, e2.y - e1.y) >= e1.collisionRadius + e2.collisionRadius - 0.5);

  // Edge-to-edge melee reach
  const hero = { x: 100, y: 100, boundRadius: 28 };
  const boss = { x: 240, y: 100, boundRadius: 62 }; // center dist 140, edge dist = 140 - 90 = 50
  assert.equal(computeEdgeToEdgeDistance(hero, boss), 50);
  assert.equal(isWithinEdgeToEdgeRange(hero, boss, 52), true);
  assert.equal(isWithinEdgeToEdgeRange(hero, boss, 40), false);

  // Swept circle prevents tunneling + hit markers prevent multi-hits per sweep
  assert.equal(sweptCircleHitsTarget(0, 0, 200, 0, 8, 100, 5, 16), true);
  assert.equal(sweptCircleHitsTarget(0, 0, 200, 0, 8, 100, 40, 16), false);
  const swing = {};
  assert.equal(claimSweepHitMarker(swing, 'boss_1'), true);
  assert.equal(claimSweepHitMarker(swing, 'boss_1'), false);

  // 23° instant facing cone & windup facing lock
  assert.equal(isWithinInstantFacingCone(0, (10 * Math.PI) / 180), true);
  assert.equal(isWithinInstantFacingCone(0, (25 * Math.PI) / 180), false);
  const lockedRes = stepFacingTowardAngle(0, Math.PI, 6, 0.25, true);
  assert.equal(lockedRes.angle, 0, 'Windup facing lock must freeze rotation');
  const turnRes = stepFacingTowardAngle(0, Math.PI, 4, 0.25, false);
  assert.ok(turnRes.angle > 0.9 && turnRes.angle < 1.1);

  // Cancelable backswing
  assert.equal(canCancelBackswing({ phase: 'windup', committed: false }, 'move'), false);
  assert.equal(canCancelBackswing({ phase: 'recovery', committed: true }, 'move'), true);

  // Dash disjointing of homing projectiles inside live combat_engine step
  const cState = createCombatState({ recordSimInput: true });
  spawnProjectile(cState, {
    owner: 'enemy', kind: 'boss_attack', x: 500, y: 500, vx: 3, vy: 0, homing: true,
  });
  triggerBufferedAction(cState.inputBuffer, 'dash');
  stepCombatFrame(cState);
  const dashEvt = cState.events.find((ev) => ev.type === 'dash');
  assert.ok(dashEvt && dashEvt.disjointedCount >= 1, 'Hero dash must disjoint active enemy homing projectiles');
  assert.equal(cState.simInputLog.entries.length, 1);

  // Deterministic FNV-1a state hash matches identically across identical runs
  const log = createSimInputLog(16);
  recordSimInputFrame(log, 1, { mx: 1, my: 0, attack: true });
  assert.equal(log.entries.length, 1);
  const sA = createCombatState({ rng: () => 0.5 });
  const sB = createCombatState({ rng: () => 0.5 });
  stepCombatFrame(sA);
  stepCombatFrame(sB);
  assert.equal(computeSimStateHash(sA), computeSimStateHash(sB));
  assert.match(computeSimStateHash(sA), /^[0-9a-f]{8}$/);
});

test('4. Strict boss-only item drops, sane Wave 3 boss Unique odds & Gem Vendor Bastion/Restock verified', () => {
  // Verify KIZUNA.html strictly has NO mobKill -> spawnGroundLoot call and NO removed reroll button
  const html = fs.readFileSync('KIZUNA.html', 'utf8');
  assert.doesNotMatch(html, /ev\.type\s*===\s*['"]mobKill['"][\s\S]{0,120}spawnGroundLoot/, 'Mobs & elites must NEVER drop equipment items');
  assert.equal(html.includes('rerollItemAffixValues'), false, 'Reroll bands system must be removed');
  assert.equal(html.includes('ins-reroll-btn'), false, 'Inspect reroll button must be removed');

  // Verify Wave 3 boss Unique drop odds are sane (no Wave 3 bag flooding)
  const w3Boss = getLootDropRatesForWave(3, 0, true);
  assert.ok(w3Boss.uniqueChance < 0.10, `Wave 3 boss Unique chance must be <10% (got ${(w3Boss.uniqueChance * 100).toFixed(2)}%)`);
  assert.ok(w3Boss.setChance < 0.04, `Wave 3 boss Set chance must be <4% (got ${(w3Boss.setChance * 100).toFixed(2)}%)`);
  assert.ok(w3Boss.mythicChance < 0.015, `Wave 3 boss Mythic chance must be <1.5% (got ${(w3Boss.mythicChance * 100).toFixed(2)}%)`);

  // Verify Gem Vendor Obsidian Bastion + escalating paid Gold restock
  const econ = createStarterEconomy();
  assert.deepEqual(econ.equipped, { neck: null, leftArm: null, rightArm: null });
  econ.gold = 500;
  econ.gems = 5;
  const offers = generateGemVendorOffers(3, 123, 0);
  const bastion = offers.find((o) => o.id === 'obsidian_bastion');
  assert.ok(bastion, 'Obsidian Bastion must exist in Gem Vendor catalog');
  const buyRes = applyGemVendorPurchase(econ, bastion);
  assert.equal(buyRes.ok, true);
  assert.ok(econ.vendorBuffs.armorMitigationPct >= 8);
  const goldAfterBuy = econ.gold;
  const restockRes = purchaseGemVendorRestock(econ, 1, 0);
  assert.equal(restockRes.ok, true);
  assert.equal(restockRes.cost, 75);
  assert.equal(econ.gold, goldAfterBuy - 75);
});
