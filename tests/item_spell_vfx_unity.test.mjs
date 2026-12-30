import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { MASTER_233_ITEMS_CATALOG } from '../src/shared/kizuna_items_db_233.mjs';
import { resolveItemSpellExecutionSpec } from '../src/shared/item_spell_contracts.mjs';
import {
  resolveItemSpellVisualSpec,
  getAll233ItemSpellVisualSpecs,
  drawTailoredItemSpellProjectile,
  spawnSandboxItemSpellProjectiles,
  stepAndDrawSandboxItemSpellProjectile,
  drawSandboxItemShowcaseSpellLane,
} from '../src/shared/item_spell_vfx.mjs';
import { drawDenseAsciiPlayerProjectile } from '../src/game/player_projectiles_and_skills.mjs';

function makeStrictCanvas2dMock() {
  let fillTexts = 0;
  let fillRects = 0;
  let arcs = 0;
  let filterSets = 0;
  let shadowSets = 0;

  const ctx = {
    globalAlpha: 1,
    fillStyle: '#000',
    strokeStyle: '#000',
    lineWidth: 1,
    lineJoin: 'round',
    font: '800 9px monospace',
    textAlign: 'center',
    textBaseline: 'middle',
    imageSmoothingEnabled: false,
    imageSmoothingQuality: 'low',
    save() {},
    restore() {},
    translate() {},
    rotate() {},
    scale() {},
    beginPath() {},
    moveTo() {},
    lineTo() {},
    closePath() {},
    stroke() {},
    fill() {},
    ellipse() {},
    setLineDash() {},
    strokeRect() {},
    fillRect() { fillRects++; },
    fillText() { fillTexts++; },
    strokeText() {},
    arc() { arcs++; },
    drawImage() {},
  };
  Object.defineProperty(ctx, 'filter', {
    get() { return 'none'; },
    set(v) {
      if (v && v !== 'none') filterSets++;
    },
  });
  Object.defineProperty(ctx, 'shadowBlur', {
    get() { return 0; },
    set(v) {
      if (Number(v) > 0) shadowSets++;
    },
  });

  return {
    ctx,
    getStats: () => ({ fillTexts, fillRects, arcs, filterSets, shadowSets }),
  };
}

test('All 233 items and all 29 unique spell patterns resolve valid 3-frame geometric ASCII specs', () => {
  assert.equal(MASTER_233_ITEMS_CATALOG.length, 233);
  const uniquePatterns = new Set(
    MASTER_233_ITEMS_CATALOG.map((it) => it.specialSpell?.pattern).filter(Boolean)
  );
  assert.equal(uniquePatterns.size, 29, `Expected 29 unique patterns, got ${uniquePatterns.size}`);

  const specs = getAll233ItemSpellVisualSpecs();
  assert.equal(specs.length, 233);

  for (let i = 0; i < specs.length; i++) {
    const s = specs[i];
    assert.ok(Array.isArray(s.rowsA) && s.rowsA.length >= 4, `Item ${i} missing rowsA`);
    assert.ok(Array.isArray(s.rowsB) && s.rowsB.length >= 4, `Item ${i} missing rowsB`);
    assert.ok(Array.isArray(s.rowsC) && s.rowsC.length >= 4, `Item ${i} missing rowsC`);
    for (const rows of [s.rowsA, s.rowsB, s.rowsC]) {
      const joined = rows.join('');
      assert.equal(/[A-Za-z0-9]/.test(joined), false, `Item ${s.itemName} has letter-cloud glyph: ${joined}`);
      assert.ok(joined.trim().length > 10, `Item ${s.itemName} has empty motif`);
    }
  }
});

test('Distinct motifs and physics trajectories across all special spell archetypes', () => {
  const byArchetype = new Map();
  for (const item of MASTER_233_ITEMS_CATALOG) {
    if (!item.specialSpell?.key) continue;
    const exec = resolveItemSpellExecutionSpec(item.specialSpell.key);
    if (!byArchetype.has(exec.archetype)) {
      byArchetype.set(exec.archetype, item);
    }
  }

  for (const arch of ['wolves', 'prison', 'rain', 'boomerang', 'ring', 'burst', 'fan', 'sinefan', 'zigzag', 'bounce', 'spiral', 'piercing', 'passive', 'aoeAttacker', 'single']) {
    assert.ok(byArchetype.has(arch), `Missing representative catalog item for archetype ${arch}`);
  }

  const { ctx, getStats } = makeStrictCanvas2dMock();

  for (const [arch, item] of byArchetype.entries()) {
    const list = [];
    const count = spawnSandboxItemSpellProjectiles(
      list,
      300,
      360,
      0.1,
      item,
      { glow: '#38bdf8' },
      { spDmg: 95, isCrit: true },
      { x: 920, y: 360 }
    );
    assert.ok(count >= 1, `Archetype ${arch} spawned 0 projectiles`);
    assert.equal(list.length, count);

    for (let tick = 0; tick < 18; tick++) {
      for (const p of list) {
        stepAndDrawSandboxItemSpellProjectile(ctx, p, {
          targetX: 920,
          targetY: 360,
          arenaW: 1280,
          arenaH: 720,
          scaleMul: 1,
        });
      }
    }

    drawSandboxItemShowcaseSpellLane(
      ctx,
      { rangeStartX: 520, rangeEndX: 1120, rangeMidX: 820, laneSpellY: 420, dummyX: 1120 },
      item,
      6,
      1.25
    );

    drawDenseAsciiPlayerProjectile(ctx, {
      owner: 'player',
      kind: 'spell',
      spriteKey: item.specialSpell.key,
      item,
      x: 500,
      y: 350,
      vx: 8,
      vy: 0,
      radius: 14,
      element: item.element,
      lifeFrames: 8,
      maxLife: 40,
    }, 10);
  }

  const stats = getStats();
  assert.equal(stats.filterSets, 0, 'Must NEVER set ctx.filter in spell VFX');
  assert.equal(stats.shadowSets, 0, 'Must NEVER set ctx.shadowBlur in spell VFX');
  assert.equal(stats.arcs, 0, 'Must NEVER draw solid colored ctx.arc blobs in spell VFX');
  assert.ok(stats.fillTexts > 100, 'Expected substantial ASCII glyph rendering');
  assert.ok(stats.fillRects > 100, 'Expected dark ink silhouette backing rendering');
});

test('Unified Sandbox exposes item spell adapter, quick-equip, and cast wiring without CSS filter regressions', () => {
  const html = fs.readFileSync(path.join(process.cwd(), 'KIZUNA_CREATOR_SANDBOX.html'), 'utf8');
  assert.ok(html.includes('window.__KIZUNA_ITEM_SPELL_VFX__'), 'Missing ESM spell VFX bridge');
  assert.ok(html.includes('id="btnOverviewEquipOnly"'), 'Missing Equip on Happi quick button');
  assert.ok(html.includes('id="btnOverviewCastSpell"'), 'Missing Cast Special quick button');
  assert.ok(html.includes('id="btnOverviewEquipD2"'), 'Missing Equip & Fight Boss button');
  assert.ok(html.includes('stepAndDrawSandboxItemSpellProjectile'), 'Missing tailored sandbox projectile stepper');
  assert.ok(html.includes('drawSandboxItemShowcaseSpellLane'), 'Missing tailored showcase spell lane');
});
