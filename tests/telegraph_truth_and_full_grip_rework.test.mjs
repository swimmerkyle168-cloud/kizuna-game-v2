import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {
  TELEGRAPH_SOURCE,
  TELEGRAPH_PHASE,
  resolveProjectileVolleyGeometry,
  resolveRadialSpokeGeometry,
  resolveGroundZoneGeometry,
  deriveTelegraphFromHitbox,
  resetHitboxTelegraphs,
  auditTelegraphTruthParity,
} from '../src/game/telegraph_truth.mjs';
import { getEnrichedItemLore } from '../src/shared/kizuna_item_lore_233.mjs';
import { buildArtifactInspectionSnapshot } from '../src/game/artifact_inspector.mjs';

function sha256Json(obj) {
  return crypto.createHash('sha256').update(JSON.stringify(obj)).digest('hex');
}

test('Track 1: telegraph_truth derives exact projectile volley, radial spoke, and zone geometry with zero recovery linger', () => {
  const lanes = resolveProjectileVolleyGeometry({
    originX: 100, originY: 200, aimAngle: 0,
    rayCount: 5, spreadStep: 0.2, rayRangePx: 360, projRadius: 16,
  });
  assert.equal(lanes.length, 5);
  assert.equal(lanes[2].angleOffset, 0);
  assert.equal(lanes[0].total, 5);
  assert.equal(lanes[0].shape.radius, 16);
  assert.equal(lanes[0].shape.length, 360);
  assert.equal(lanes[0].source, TELEGRAPH_SOURCE.PROJECTILE_CORRIDOR);

  const spokes = resolveRadialSpokeGeometry({ originX: 0, originY: 0, spokeCount: 9, rangePx: 210, projRadius: 15 });
  assert.equal(spokes.length, 9);
  assert.equal(spokes[0].shape.radius, 15);

  const zones = resolveGroundZoneGeometry({ anchorX: 300, anchorY: 240, zoneCount: 4, zoneRadius: 82 });
  assert.equal(zones.length, 4);
  assert.equal(zones[0].shape.radius, 82);

  // Mock active hitboxes matching volley lanes -> parity pass
  const mockHbs = lanes.map((l) => ({
    active: true,
    owner: 'enemy',
    sourceEntityId: 42,
    phase: TELEGRAPH_PHASE.TRACKING,
    elapsedFrames: 5,
    activeStartFrame: 30,
    shape: l.shape,
    telegraphSource: l.source,
    projectileIndex: l.index,
    projectileTotal: l.total,
    isOhk: false,
  }));
  const parity = auditTelegraphTruthParity(lanes, mockHbs);
  assert.equal(parity.pass, true);
  assert.equal(parity.recoveryLeaks, 0);
  assert.equal(parity.radiusMismatches.length, 0);

  // Strict zero-linger on RECOVERY
  const activeDesc = deriveTelegraphFromHitbox(mockHbs[0]);
  assert.ok(activeDesc);
  assert.equal(activeDesc.projectileIndex, 0);
  assert.equal(activeDesc.projectileTotal, 5);

  mockHbs[0].phase = TELEGRAPH_PHASE.RECOVERY;
  assert.equal(deriveTelegraphFromHitbox(mockHbs[0]), null);

  // Reset clears only targeted boss entity
  const state = { pools: { hitboxes: [...mockHbs, { active: true, sourceEntityId: 99, phase: 'windup_track', shape: { kind: 'circle', x: 0, y: 0, radius: 20 } }] } };
  const cleared = resetHitboxTelegraphs(state, 42);
  assert.equal(cleared, 5);
  assert.equal(state.pools.hitboxes.filter((h) => h.active).length, 1);
});

test('Track 2: ZERO grip/edge errors across all 30 bosses, indie.A06 preserved TBD, and 12 reworked bosses hold neutral/projectile SHA locks + measured sheets', () => {
  const audit = JSON.parse(fs.readFileSync(path.resolve('pipeline/fidelity/KIZUNA_WEAPON_PROJECTILE_AUDIT.json'), 'utf8'));
  assert.equal(audit.summary.totalRows, 45);
  assert.equal(audit.summary.verdicts['grip/edge error'] || 0, 0);
  assert.equal(audit.summary.row1ReferenceOwner, 'bananqueen');
  assert.equal(audit.summary.row1ReferenceVerdict, 'pass');

  const backupManifest = JSON.parse(fs.readFileSync(path.resolve('pipeline/fidelity/backup_manifest.json'), 'utf8'));
  const reworkedIds = [
    'sora', 'leviathan', 'wobble', 'honeybear', 'porkking', 'librarian',
    'hollowwarden', 'gargantua', 'indie', 'thorndjinn', 'timeoracle', 'dreadnot',
  ];
  for (const id of reworkedIds) {
    const pack = JSON.parse(fs.readFileSync(path.resolve(`models/pack/boss_${id}.kpack.json`), 'utf8'));
    const meta = backupManifest[`boss_${id}`];
    assert.ok(meta, `Missing backup manifest entry for ${id}`);
    assert.equal(sha256Json(pack.neutral), meta.neutralSha256, `Neutral drift on ${id}`);
    assert.equal(sha256Json(pack.projectiles), meta.projectilesSha256, `Projectile drift on ${id}`);
    assert.ok(pack.weaponMetadata, `Missing 7-pt weaponMetadata on ${id}`);
    const projKeys = Object.keys(pack.projectiles || {});
    assert.ok(Object.keys(pack.projectileDesignSheets || {}).length >= projKeys.length, `Missing measured sheets on ${id}`);
    for (const s of Object.values(pack.projectileDesignSheets)) {
      assert.equal(s.coldTestVerdict, 'PASS');
      assert.ok(s.measuredBounds.widthCells > 0 && s.measuredBounds.heightCells > 0);
    }
  }
  const indieRow = audit.rows.find((r) => r.ownerId === 'indie');
  assert.equal(indieRow.excelSlotStatus, 'PARTIAL_EXCEL_SLOT_TBD(A06)');
});

test('Track 3: SharedArtifactInspector enriches all 233 items with metallurgy × Xianxia/Wuxia × Sci-Fi lore without touching locked db', () => {
  const recDb = JSON.parse(fs.readFileSync(path.resolve('pipeline/KIZUNA_233_ITEM_IDENTITY_RECORDS.json'), 'utf8'));
  assert.equal(recDb.records.length, 233);
  for (const r of recDb.records) {
    const enriched = getEnrichedItemLore(r.itemId);
    assert.ok(enriched, `Missing runtime lore for ${r.itemId}`);
    assert.ok(enriched.lore.length > 30);
    assert.ok(enriched.flavorText.length > 10);
    assert.ok(enriched.metallurgy?.id);
    assert.ok(enriched.spiritCraft?.id);
    assert.ok(enriched.scifiFusion?.id);
    assert.ok(enriched.scroll?.school);
  }
  const snap = buildArtifactInspectionSnapshot({ id: 'seppukublade', name: 'Seppuku Blade', rarity: 'Unique', type: 'Sword' });
  assert.ok(snap.lore.includes('Seppuku Blade') || snap.lore.includes('Tamahagane'));
  assert.ok(snap.flavorText.length > 10);
  assert.ok(snap.craftProvenance?.metallurgy?.id === 'japanese_tamahagane_mokume_shakudo');
});

test('FL-05 & FL-06: Telegraph padding clamp, Tier-1 lethal lock dimming, colorblind patterns, Frost under-fill lift, and Sandbox inspector guard', async () => {
  const { hasActiveTier1LethalLock, resolveTelegraphDangerStyle } = await import('../src/game/telegraph_truth.mjs');
  const { deriveSculpturalUnderFillStyle } = await import('../src/game/kpack_streamer.mjs');

  // 1. Padding clamp prevents oversized telegraph corridors
  const clamped = resolveProjectileVolleyGeometry({
    originX: 0, originY: 0, aimAngle: 0, rayCount: 1, rayRangePx: 300, projRadius: 16, telePaddingPx: 40,
  });
  assert.ok(clamped[0].shape.radius <= 20, `Expected <= 20px clamped telegraph radius, got ${clamped[0].shape.radius}`);

  // 2. Tier-1 lethal lock auto-dimming detection
  assert.equal(hasActiveTier1LethalLock([{ active: true, owner: 'enemy', phase: TELEGRAPH_PHASE.TRACKING, isOhk: true }]), false);
  assert.equal(hasActiveTier1LethalLock([{ active: true, owner: 'enemy', phase: TELEGRAPH_PHASE.LOCKED, isOhk: true }]), true);
  assert.equal(hasActiveTier1LethalLock([{ active: true, owner: 'enemy', phase: TELEGRAPH_PHASE.ACTIVE, tier: 1 }]), true);
  assert.equal(hasActiveTier1LethalLock([{ active: true, owner: 'player', phase: TELEGRAPH_PHASE.ACTIVE, isOhk: true }]), false);

  // 3. Colorblind geometric telegraph patterns
  const deut = resolveTelegraphDangerStyle({ owner: 'enemy', isOhk: true, phase: TELEGRAPH_PHASE.LOCKED }, 'deuteranopia');
  assert.equal(deut.rimPattern, 'double_chevron');
  assert.ok(Array.isArray(deut.lineDash) && deut.lineDash.length > 0);
  assert.notEqual(deut.stroke, '#ff2a55');

  // 4. Vertical value lift (top brighter than bottom for coherent floating boss silhouettes)
  const top = deriveSculpturalUnderFillStyle('#38bdf8', 't');
  const bot = deriveSculpturalUnderFillStyle('#38bdf8', 'b');
  const topR = Number(/rgba\((\d+),/.exec(top)[1]);
  const botR = Number(/rgba\((\d+),/.exec(bot)[1]);
  assert.ok(topR > botR, `Expected top under-fill lift (${top}) brighter than bottom (${bot})`);

  // 5. Sandbox Hitbox / Dodge Rule fallback guard
  const sbSrc = fs.readFileSync(path.resolve('KIZUNA_CREATOR_SANDBOX.html'), 'utf8');
  assert.match(sbSrc, /const dodgeNote = spec\.note \|\|/);
});
