import test from 'node:test';
import assert from 'node:assert/strict';

import {
  CALIBRATION_5_RECIPES,
  CALIBRATION_8_RECIPES,
  CALIBRATION_ITEM_IDS,
  CALIBRATION_8_ITEM_IDS,
  auditItemSilhouetteIoU,
  auditCatalogVisualCoverage,
  resolveItemArtRecipe,
} from '../src/game/item_art_engine.mjs';
import { MASTER_233_ITEMS_CATALOG } from '../src/game/loot_economy.mjs';

test('CMP-11: All 233 items have Aura-OFF same-class silhouette IoU <= 0.72 with 0 collisions', () => {
  const iouAudit = auditItemSilhouetteIoU(0.72);
  assert.equal(iouAudit.threshold, 0.72);
  assert.ok(
    iouAudit.maxSameClassIoU <= 0.72,
    `Expected maxSameClassIoU <= 0.72 across all 9 classes, got ${iouAudit.maxSameClassIoU} (${JSON.stringify(iouAudit.maxPair)})`
  );
  assert.equal(
    iouAudit.iouPairsOverThresholdCount,
    0,
    `Expected 0 pairs >= 0.72 IoU, got ${iouAudit.iouPairsOverThresholdCount}: ${JSON.stringify(iouAudit.iouPairsOverThreshold)}`
  );

  for (const [cls, classMax] of Object.entries(iouAudit.perClassMaxIoU)) {
    assert.ok(classMax <= 0.72, `Class ${cls} max IoU ${classMax} exceeds 0.72`);
  }
});

test('CMP-11: Catalog coverage maintains 233 distinct signatures and 233 distinct Aura-OFF renders', () => {
  const audit = auditCatalogVisualCoverage();
  assert.equal(audit.totalCatalogItems, 233);
  assert.equal(audit.distinctVisualSignatures, 233);
  assert.equal(audit.distinctAuraOffRenders, 233);
  assert.equal(audit.collisionCount, 0);
  assert.equal(audit.auraOffCollisionCount, 0);
  assert.equal(audit.silhouetteIoU.threshold, 0.72);
  assert.equal(audit.silhouetteIoU.iouPairsOverThresholdCount, 0);
});

test('CMP-11: Protected CALIBRATION_5_RECIPES and CALIBRATION_8_RECIPES remain untouched', () => {
  assert.deepEqual(CALIBRATION_ITEM_IDS, [
    'starter_citadel_blade',
    'pyrebrand',
    'sunfire_spear',
    'frostlance',
    'voidgrasp',
  ]);
  assert.deepEqual(CALIBRATION_8_ITEM_IDS, [
    'seppukublade',
    'twinfangdagger',
    'glacierstaff',
    'portcullis',
    'gildedbow',
    'hourglasspendant',
    'frostlance',
    'voidgrasp',
  ]);

  assert.equal(CALIBRATION_5_RECIPES.starter_citadel_blade.primaryShape, 'straight_fullered');
  assert.equal(CALIBRATION_5_RECIPES.pyrebrand.primaryShape, 'flamberge_wave');
  assert.equal(CALIBRATION_5_RECIPES.sunfire_spear.primaryShape, 'solar_pike');
  assert.equal(CALIBRATION_5_RECIPES.frostlance.primaryShape, 'crystal_lance');
  assert.equal(CALIBRATION_5_RECIPES.voidgrasp.primaryShape, 'void_claw_prism');

  assert.equal(CALIBRATION_8_RECIPES.seppukublade.primaryShape, 'curved_katana');
  assert.equal(CALIBRATION_8_RECIPES.twinfangdagger.primaryShape, 'curved_talon');
  assert.equal(CALIBRATION_8_RECIPES.glacierstaff.primaryShape, 'glacial_cathedral');
  assert.equal(CALIBRATION_8_RECIPES.portcullis.primaryShape, 'portcullis_gate');
  assert.equal(CALIBRATION_8_RECIPES.gildedbow.primaryShape, 'double_prod_arbalest');
  assert.equal(CALIBRATION_8_RECIPES.hourglasspendant.primaryShape, 'hourglass');
  assert.equal(CALIBRATION_8_RECIPES.frostlance.primaryShape, 'crystal_lance');
  assert.equal(CALIBRATION_8_RECIPES.voidgrasp.primaryShape, 'kris_wave');

  for (const id of CALIBRATION_8_ITEM_IDS) {
    const item = MASTER_233_ITEMS_CATALOG.find((x) => x.id === id);
    assert.ok(item, `Missing catalog item ${id}`);
    const resolved = resolveItemArtRecipe(item, 0);
    assert.equal(resolved.primaryShape, CALIBRATION_8_RECIPES[id].primaryShape);
    assert.equal(resolved.guard, CALIBRATION_8_RECIPES[id].guard);
    assert.equal(resolved.material, CALIBRATION_8_RECIPES[id].material);
  }
});
