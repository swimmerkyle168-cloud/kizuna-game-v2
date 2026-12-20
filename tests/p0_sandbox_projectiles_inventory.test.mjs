import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';

import {
  CANONICAL_BOSS_ATTACK_SPECS,
  CANONICAL_BOSS_PROJECTILE_KEYS,
  PROJECTILE_ASSET_STATE,
  resolveCanonicalAttackFrame,
  resolveCanonicalProjectileCellMetrics,
} from '../src/game/boss_attack_catalog.mjs';
import { KpackStreamer } from '../src/game/kpack_streamer.mjs';
import { createCombatState } from '../src/game/combat_engine.mjs';
import { createDirectorState } from '../src/game/boss_director.mjs';
import { renderArenaFrame } from '../src/game/arena_renderer.mjs';
import {
  CANONICAL_EQUIP_SLOTS,
  MASTER_233_ITEMS_CATALOG,
  createStarterEconomy,
  ensureItemInstanceId,
  rollItemStats,
  applyStarUpgrade,
  applyLoadoutToPlayer,
  computeLoadoutStats,
  getItemCompatibleSlots,
  isItemCompatibleWithSlot,
  moveOrSwapInventoryItem,
  compareCandidateWithEquipped,
} from '../src/game/loot_economy.mjs';
import { buildArtifactInspectionSnapshot } from '../src/game/artifact_inspector.mjs';
import { exportSaveJson, importSaveJson, createDefaultSaveData, extractItemsToStash } from '../src/game/save_codex.mjs';

const ROOT = process.cwd();

function makeMockCanvas(width = 1280, height = 760) {
  const calls = [];
  const ctx = {
    canvas: { width, height },
    save() {},
    restore() {},
    translate() {},
    rotate() {},
    scale() {},
    beginPath() {},
    closePath() {},
    moveTo() {},
    lineTo() {},
    arc(x, y, r) { calls.push({ op: 'arc', x, y, r }); },
    ellipse(x, y, rx, ry) { calls.push({ op: 'ellipse', x, y, rx, ry }); },
    rect() {},
    roundRect() {},
    clip() {},
    fill() {},
    stroke() {},
    fillRect() {},
    strokeRect() {},
    clearRect() {},
    fillText(txt) { calls.push({ op: 'fillText', txt }); },
    strokeText() {},
    drawImage(_img, x, y, w, h) { calls.push({ op: 'drawImage', x, y, w, h }); },
    setLineDash() {},
    measureText(s) { return { width: String(s || '').length * 7 }; },
    createLinearGradient() { return { addColorStop() {} }; },
    createRadialGradient() { return { addColorStop() {} }; },
    getImageData(_x, _y, w, h) { return { data: new Uint8ClampedArray(w * h * 4) }; },
    putImageData() {},
  };
  return {
    width,
    height,
    getContext() { return ctx; },
    _calls: calls,
    _ctx: ctx,
  };
}

async function startTempServer(envOverrides = {}) {
  const port = 3400 + Math.floor(Math.random() * 500);
  const child = spawn(process.execPath, ['server.js'], {
    cwd: ROOT,
    env: { ...process.env, PORT: String(port), ...envOverrides },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let onDataRef = null;
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      try { child.stdout?.destroy(); child.stderr?.destroy(); } catch {}
      try { child.kill('SIGKILL'); } catch {}
      reject(new Error(`Server startup timeout on port ${port}`));
    }, 8000);
    onDataRef = (buf) => {
      const text = String(buf);
      if (text.includes('Kizuna server running on') || text.includes('listening on')) {
        clearTimeout(timer);
        resolve();
      }
    };
    child.stdout.on('data', onDataRef);
    child.stderr.on('data', onDataRef);
    child.once('exit', (code) => {
      clearTimeout(timer);
      reject(new Error(`Server exited prematurely (${code})`));
    });
  });
  // Detach data listeners so buffered pipes never keep the event loop alive
  if (onDataRef) {
    child.stdout?.removeListener('data', onDataRef);
    child.stderr?.removeListener('data', onDataRef);
  }
  child.stdout?.resume();
  child.stderr?.resume();
  return {
    baseUrl: `http://127.0.0.1:${port}`,
    stop: async () => {
      const cleanupPipes = () => {
        try { child.stdout?.removeAllListeners(); child.stdout?.destroy(); } catch {}
        try { child.stderr?.removeAllListeners(); child.stderr?.destroy(); } catch {}
        try { child.unref(); } catch {}
      };
      if (child.exitCode !== null || child.killed) {
        cleanupPipes();
        return;
      }
      await new Promise((resolve) => {
        let done = false;
        const finish = () => {
          if (done) return;
          done = true;
          clearTimeout(forceKill);
          cleanupPipes();
          resolve();
        };
        const forceKill = setTimeout(() => {
          try { child.kill('SIGKILL'); } catch {}
          setTimeout(finish, 80);
        }, 700);
        forceKill.unref?.();
        child.once('exit', finish);
        child.once('close', finish);
        try { child.kill('SIGTERM'); } catch { finish(); }
      });
    },
  };
}

test('Track 1: Server enforces strict Player vs Developer mode separation (production 403 vs dev 200) and preserves CMP-02', async () => {
  const prod = await startTempServer({ NODE_ENV: 'production', KIZUNA_ALLOW_DEV_TOOLS: '' });
  try {
    const statusRes = await fetch(`${prod.baseUrl}/api/studio/auth-status`, { headers: { Connection: 'close' } });
    assert.equal(statusRes.status, 200);
    const statusJson = await statusRes.json();
    assert.equal(statusJson.devToolsEnabled, false);
    assert.equal(statusJson.routes, null);

    // Public game route MUST stay accessible
    const homeRes = await fetch(`${prod.baseUrl}/`, { headers: { Connection: 'close' } });
    assert.equal(homeRes.status, 200);

    // All developer routes & sandbox query views MUST be blocked with 403 in production
    const blockedRoutes = [
      '/KIZUNA_CREATOR_SANDBOX.html',
      '/sandbox',
      '/kizuna',
      '/KIZUNA_CHARACTER_FORGE.html',
      '/forge',
      '/KIZUNA_COLD_REVIEW.html',
      '/review',
      '/?view=sandbox',
      '/?view=forge',
      '/?view=review',
      '/?fixture=ronin',
    ];
    for (const r of blockedRoutes) {
      const res = await fetch(`${prod.baseUrl}${r}`, { headers: { Connection: 'close' } });
      assert.equal(res.status, 403, `Expected 403 in production for ${r}, got ${res.status}`);
    }
  } finally {
    await prod.stop();
  }

  const dev = await startTempServer({ NODE_ENV: 'development', KIZUNA_STUDIO_WRITE_TOKEN: 'test-secret-token-xyz' });
  try {
    const statusRes = await fetch(`${dev.baseUrl}/api/studio/auth-status`, { headers: { Connection: 'close' } });
    assert.equal(statusRes.status, 200);
    const statusJson = await statusRes.json();
    assert.equal(statusJson.devToolsEnabled, true);
    assert.equal(statusJson.routes.bossSandbox, '/KIZUNA_CREATOR_SANDBOX.html');
    assert.equal(statusJson.routes.characterForge, '/KIZUNA_CHARACTER_FORGE.html');
    assert.equal(statusJson.routes.itemForge, '/KIZUNA_CHARACTER_FORGE.html?tab=items');
    assert.equal(statusJson.routes.coldReview, '/KIZUNA_COLD_REVIEW.html');
    assert.equal(statusJson.routes.combatCalibration, '/KIZUNA_COLD_REVIEW.html#combat-calibration');

    for (const r of ['/KIZUNA_CREATOR_SANDBOX.html', '/sandbox', '/KIZUNA_CHARACTER_FORGE.html', '/KIZUNA_COLD_REVIEW.html']) {
      const res = await fetch(`${dev.baseUrl}${r}`, { headers: { Connection: 'close' } });
      assert.equal(res.status, 200, `Expected 200 in development for ${r}, got ${res.status}`);
    }

    // CMP-02 write protection still rejects unauthorized studio writes
    const writeRes = await fetch(`${dev.baseUrl}/api/forge/characters`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Connection: 'close' },
      body: JSON.stringify({ id: 'test_unauth_char', name: 'Unauthorized' }),
    });
    assert.equal(writeRes.status, 403);
  } finally {
    await dev.stop();
  }
});

test('Track 2: Full 30-boss projectile catalog resolves to CANONICAL_ASSET_READY / PROCEDURAL_EFFECT_APPROVED with Sandbox cell scale and zero generic circles', () => {
  const prevDoc = globalThis.document;
  globalThis.document = { createElement: () => makeMockCanvas(128, 64) };
  try {
    const packDir = path.join(ROOT, 'models', 'pack');
    const streamer = new KpackStreamer('/models/pack', 128, 3, 48 * 1024 * 1024);

    // Verify all 6 explicit PROJECTILE_ASSET_STATE classifications
    assert.equal(resolveCanonicalAttackFrame(null, null).assetState, PROJECTILE_ASSET_STATE.CANONICAL_ASSET_INVALID);
    assert.equal(
      resolveCanonicalAttackFrame(null, { bossId: 'ronin', attackId: 'A02', spriteKey: 'A02_WINDSLASH_CRESCENT' }, 0, { packLoading: true }).assetState,
      PROJECTILE_ASSET_STATE.CANONICAL_ASSET_LOADING
    );
    assert.equal(
      resolveCanonicalAttackFrame(null, { bossId: 'ronin', attackId: 'A02', spriteKey: 'A02_WINDSLASH_CRESCENT' }, 0, { packLoading: false }).assetState,
      PROJECTILE_ASSET_STATE.CANONICAL_ASSET_MISSING
    );
    assert.equal(
      resolveCanonicalAttackFrame({ projectiles: {} }, { bossId: 'unmapped_boss', attackId: 'A99', spriteKey: null }).assetState,
      PROJECTILE_ASSET_STATE.CANONICAL_ATTACK_UNMAPPED
    );
    assert.equal(
      resolveCanonicalAttackFrame({ projectiles: { BAD: { c: 10, r: 4, rows: [] } } }, { spriteKey: 'BAD' }).assetState,
      PROJECTILE_ASSET_STATE.CANONICAL_ASSET_INVALID
    );
    assert.equal(
      resolveCanonicalAttackFrame(null, { bossId: 'gatekeeper', attackId: 'A01', kind: 'sandbox_effect' }).assetState,
      PROJECTILE_ASSET_STATE.PROCEDURAL_EFFECT_APPROVED
    );

    let canonicalCount = 0;
    let proceduralCount = 0;
    const representativeBosses = ['frost', 'lina_reverse', 'ronin', 'brinebeard', 'wobble', 'honeybear', 'isoka', 'conductor', 'vespa'];
    const repVerified = new Set();

    for (const [bossId, attacks] of Object.entries(CANONICAL_BOSS_ATTACK_SPECS)) {
      const expectedKeys = CANONICAL_BOSS_PROJECTILE_KEYS[bossId] || [];
      const packPath = path.join(packDir, `boss_${bossId}.kpack.json`);
      const hasPack = fs.existsSync(packPath);
      const pack = hasPack ? JSON.parse(fs.readFileSync(packPath, 'utf8')) : null;
      if (pack) {
        streamer.rawPacks.set(`boss_${bossId}`, pack);
        const warmed = streamer.prewarmBossPack(`boss_${bossId}`, pack);
        assert.ok(warmed > 0, `Expected prewarmBossPack to warm frames for ${bossId}`);
      }

      for (const [atkId, spec] of Object.entries(attacks)) {
        if (spec.sandboxProcedural && !spec.spriteKey) {
          const res = resolveCanonicalAttackFrame(pack, { bossId, attackId: atkId, kind: 'sandbox_effect' }, 10);
          assert.equal(res.assetState, PROJECTILE_ASSET_STATE.PROCEDURAL_EFFECT_APPROVED);
          assert.ok(res.proceduralProfile?.glyphRows?.length >= 3);
          proceduralCount++;
          continue;
        }
        if (spec.spriteKey) {
          assert.ok(pack, `Boss ${bossId} ${atkId} expects spriteKey ${spec.spriteKey} but pack missing`);
          const res = resolveCanonicalAttackFrame(pack, {
            bossId,
            attackId: atkId,
            packKey: `boss_${bossId}`,
            spriteKey: spec.spriteKey,
            lifeFrames: 12,
            vx: 5,
            vy: 0,
            angle: 0,
            cellW: spec.cellW,
            cellH: spec.cellH,
          }, 12);
          assert.equal(res.assetState, PROJECTILE_ASSET_STATE.CANONICAL_ASSET_READY, `Failed on ${bossId} ${atkId} (${spec.spriteKey}): ${res.reason}`);
          const metrics = resolveCanonicalProjectileCellMetrics(res.rle, spec);
          assert.ok(metrics.cellW >= 1.65, `Crushed cellW on ${bossId} ${atkId}: ${metrics.cellW}`);
          assert.ok(metrics.cellH >= 2.45, `Crushed cellH on ${bossId} ${atkId}: ${metrics.cellH}`);
          canonicalCount++;
          if (representativeBosses.includes(bossId)) repVerified.add(bossId);
        }
      }

      if (pack) {
        for (const k of expectedKeys) {
          const exists = Boolean(pack.projectiles?.[k] || pack.projectileStages?.[k]);
          assert.ok(exists, `Missing canonical key ${k} in boss_${bossId}.kpack.json`);
        }
        streamer.rawPacks.delete(`boss_${bossId}`);
      }
    }

    assert.equal(repVerified.size, representativeBosses.length, 'All 9 representative bosses must pass');
    assert.ok(canonicalCount >= 140, `Expected >=140 canonical attack projectile mappings, got ${canonicalCount}`);
    assert.ok(proceduralCount >= 20, `Expected >=20 procedural attack mappings, got ${proceduralCount}`);

    // End-to-end renderArenaFrame check with canonical + procedural projectiles
    const state = createCombatState();
    const director = createDirectorState();
    const renderCanvas = makeMockCanvas(1280, 760);
    const frostPack = JSON.parse(fs.readFileSync(path.join(packDir, 'boss_frost.kpack.json'), 'utf8'));
    const roninPack = JSON.parse(fs.readFileSync(path.join(packDir, 'boss_ronin.kpack.json'), 'utf8'));
    const testStreamer = new KpackStreamer('/models/pack', 128, 3, 48 * 1024 * 1024);
    testStreamer.rawPacks.set('boss_frost', frostPack);
    testStreamer.rawPacks.set('boss_ronin', roninPack);

    state.pools.projectiles[0] = {
      active: true, owner: 'enemy', bossId: 'frost', attackId: 'A01', packKey: 'boss_frost',
      spriteKey: 'F1_BOLT', x: 420, y: 300, vx: 8, vy: 0, angle: 0, radius: 14, lifeFrames: 10, colorHex: '#7dd3fc',
    };
    state.pools.projectiles[1] = {
      active: true, owner: 'enemy', bossId: 'ronin', attackId: 'A02', packKey: 'boss_ronin',
      spriteKey: 'A02_WINDSLASH_CRESCENT', x: 520, y: 340, vx: -7, vy: 0, angle: Math.PI, radius: 18, lifeFrames: 8, colorHex: '#e2e8f0',
    };
    state.pools.projectiles[2] = {
      active: true, owner: 'enemy', bossId: 'storm', attackId: 'A01', kind: 'sandbox_effect',
      x: 620, y: 360, vx: 6, vy: 2, angle: 0.3, radius: 16, lifeFrames: 6, colorHex: '#38bdf8',
    };

    // Step two frames so the per-frame cold-raster cap (maxSyncRastersPerFrame=1)
    // completes both canonical projectile bitmaps without causing a frame spike.
    renderArenaFrame(renderCanvas._ctx, state, director, testStreamer);
    renderArenaFrame(renderCanvas._ctx, state, director, testStreamer);
    assert.equal(state.projectileRenderStats.genericCircleFallbacks, 0);
    assert.equal(state.projectileRenderStats.missingAssetMarkersDrawn, 0);
    assert.equal(state.projectileRenderStats.canonicalAsciiDrawn, 2);
    assert.equal(state.projectileRenderStats.proceduralAsciiDrawn, 1);
    assert.equal((state.missingCanonicalAssets || []).length, 0);

    const cacheStats = testStreamer.getCacheStats();
    assert.ok(cacheStats.cachedBitmaps <= 128);
    assert.ok(cacheStats.currentBitmapBytes <= 48 * 1024 * 1024);
  } finally {
    globalThis.document = prevDoc;
  }
});

test('Track 3: Canonical equipment slots, atomic drag-and-drop equip/swap/unequip, expanded inspection, real-stat comparison & save integrity', () => {
  assert.deepEqual([...CANONICAL_EQUIP_SLOTS], ['neck', 'leftArm', 'rightArm']);

  const economy = createStarterEconomy(() => 0.5);
  assert.deepEqual(economy.equipped, { neck: null, leftArm: null, rightArm: null });
  const testBlade = ensureItemInstanceId(rollItemStats({
    id: 'starter_citadel_blade', name: 'Initiate Citadel Blade', rarity: 'Magic',
    type: 'Sword', slot: 'hand', element: 'physical', set: null,
    traits: ['edmg', 'fleet'], prefixes: ['edmg'], suffixes: ['fleet'], specialSpell: null,
  }, () => 0.5));
  const testShield = ensureItemInstanceId(rollItemStats({
    id: 'starter_iron_ward', name: 'Sturdy Iron Shield', rarity: 'Magic',
    type: 'Shield', slot: 'hand', element: 'physical', set: null,
    traits: ['iron', 'sturdy'], prefixes: ['iron'], suffixes: ['sturdy'], specialSpell: null,
  }, () => 0.5));
  economy.equipped.leftArm = testBlade;
  economy.equipped.rightArm = testShield;
  const player = { hp: 200, maxHp: 200, stats: {}, heroForm: 'base', equipment: {} };
  applyLoadoutToPlayer(player, economy);

  const charmTpl = MASTER_233_ITEMS_CATALOG.find((i) => i.type === 'Charm' && i.specialSpell);
  const swordTpl = MASTER_233_ITEMS_CATALOG.find((i) => i.type === 'Sword' && i.set === 'SUNFIRE');
  const shieldTpl = MASTER_233_ITEMS_CATALOG.find((i) => i.type === 'Shield' && i.set === 'SUNFIRE');
  const neckSetTpl = MASTER_233_ITEMS_CATALOG.find((i) => i.type === 'Charm' && i.set === 'SUNFIRE');
  assert.ok(charmTpl && swordTpl && shieldTpl && neckSetTpl);

  const charm = applyStarUpgrade(rollItemStats(charmTpl, () => 0.6), 1);
  const sword = applyStarUpgrade(rollItemStats(swordTpl, () => 0.7), 2);
  const shield = applyStarUpgrade(rollItemStats(shieldTpl, () => 0.65), 1);
  const sunNeck = applyStarUpgrade(rollItemStats(neckSetTpl, () => 0.55), 1);
  economy.backpack.push(charm, sword, shield, sunNeck);

  // Compatibility checks
  assert.deepEqual(getItemCompatibleSlots(charm), ['neck']);
  assert.deepEqual(getItemCompatibleSlots(sword), ['leftArm', 'rightArm']);
  assert.deepEqual(getItemCompatibleSlots(shield), ['leftArm', 'rightArm']);
  assert.equal(isItemCompatibleWithSlot(sword, 'neck'), false);
  assert.equal(isItemCompatibleWithSlot(charm, 'leftArm'), false);
  assert.equal(isItemCompatibleWithSlot(charm, 'rightArm'), false);
  assert.equal(isItemCompatibleWithSlot(charm, 'neck'), true);

  // 1. Reject incompatible drops with ZERO mutation
  const snapBeforeInvalid = JSON.stringify(economy);
  const bad1 = moveOrSwapInventoryItem(economy, { zone: 'backpack', index: 1 }, { zone: 'equipped', slot: 'neck' });
  assert.equal(bad1.ok, false);
  assert.equal(bad1.reason, 'INCOMPATIBLE_SLOT');
  const bad2 = moveOrSwapInventoryItem(economy, { zone: 'backpack', index: 0 }, { zone: 'equipped', slot: 'leftArm' });
  assert.equal(bad2.ok, false);
  assert.equal(bad2.reason, 'INCOMPATIBLE_SLOT');
  assert.equal(JSON.stringify(economy), snapBeforeInvalid, 'Invalid drop must never mutate inventory');

  // 2. Equip charm into empty Neck slot
  const eqCharm = moveOrSwapInventoryItem(economy, { zone: 'backpack', index: 0 }, { zone: 'equipped', slot: 'neck' });
  assert.equal(eqCharm.ok, true);
  assert.equal(eqCharm.action, 'equip');
  assert.equal(economy.equipped.neck.instanceId, charm.instanceId);
  assert.equal(economy.backpack.length, 3);

  // 3. Compare backpack SUNFIRE sword against currently equipped starter Left Arm before swapping
  const cmpSword = compareCandidateWithEquipped(economy, sword, 'leftArm');
  assert.equal(cmpSword.targetSlot, 'leftArm');
  assert.equal(cmpSword.compatible, true);
  assert.equal(cmpSword.current.id, 'starter_citadel_blade');
  assert.ok(cmpSword.deltas.length > 0, 'Expected real computeLoadoutStats deltas');
  assert.equal(cmpSword.setChanges.length, 1);
  assert.equal(cmpSword.setChanges[0].setKey, 'SUNFIRE');

  // Inspection snapshot integrity (no invented fields)
  const inspectSnap = buildArtifactInspectionSnapshot(sword, economy, 'leftArm');
  assert.equal(inspectSnap.name, sword.name);
  assert.equal(inspectSnap.stars, 2);
  assert.equal(inspectSnap.setInfo.key, 'SUNFIRE');
  assert.ok(inspectSnap.stats.length > 0);
  assert.equal(inspectSnap.comparison.current.id, 'starter_citadel_blade');

  // 4. Atomic swap backpack sword -> occupied leftArm (zero duplication/deletion)
  const prevLeftId = economy.equipped.leftArm.instanceId;
  const totalBeforeSwap = economy.backpack.length + [economy.equipped.neck, economy.equipped.leftArm, economy.equipped.rightArm].filter(Boolean).length;
  const swapRes = moveOrSwapInventoryItem(economy, { zone: 'backpack', index: 0 }, { zone: 'equipped', slot: 'leftArm' });
  assert.equal(swapRes.ok, true);
  assert.equal(swapRes.action, 'swap_backpack_equipped');
  assert.equal(economy.equipped.leftArm.instanceId, sword.instanceId);
  assert.equal(economy.backpack[0].instanceId, prevLeftId);
  assert.deepEqual(economy.equipped.leftArm.rolledAffixes, sword.rolledAffixes);
  assert.equal(economy.equipped.leftArm.stars, 2);
  const totalAfterSwap = economy.backpack.length + [economy.equipped.neck, economy.equipped.leftArm, economy.equipped.rightArm].filter(Boolean).length;
  assert.equal(totalAfterSwap, totalBeforeSwap);

  // 5. Equipped leftArm <-> rightArm atomic swap
  const rightBefore = economy.equipped.rightArm.instanceId;
  const armSwap = moveOrSwapInventoryItem(economy, { zone: 'equipped', slot: 'leftArm' }, { zone: 'equipped', slot: 'rightArm' });
  assert.equal(armSwap.ok, true);
  assert.equal(armSwap.action, 'swap_equipped');
  assert.equal(economy.equipped.rightArm.instanceId, sword.instanceId);
  assert.equal(economy.equipped.leftArm.instanceId, rightBefore);

  // 6. Equip SUNFIRE shield + neck to verify 3pc set bonus in comparison & real computeLoadoutStats
  moveOrSwapInventoryItem(economy, { zone: 'backpack', index: 1 }, { zone: 'equipped', slot: 'leftArm' });
  const cmp3pc = compareCandidateWithEquipped(economy, sunNeck, 'neck');
  assert.ok(cmp3pc.setChanges.some((s) => s.setKey === 'SUNFIRE' && s.toCount === 3 && s.activated.includes('3pc')));
  moveOrSwapInventoryItem(economy, { zone: 'backpack', index: 2 }, { zone: 'equipped', slot: 'neck' });
  const resolved3pc = computeLoadoutStats(economy.equipped);
  assert.equal(resolved3pc.heroForm, 'sunfire');

  // 7. Unequip equipped neck to backpack + reject unequip when backpack is full
  const unequipOk = moveOrSwapInventoryItem(economy, { zone: 'equipped', slot: 'neck' }, { zone: 'backpack' });
  assert.equal(unequipOk.ok, true);
  assert.equal(unequipOk.action, 'unequip');
  assert.equal(economy.equipped.neck, null);
  assert.ok(economy.backpack.some((b) => b.instanceId === sunNeck.instanceId));

  while (economy.backpack.length < economy.maxBackpack) {
    economy.backpack.push(applyStarUpgrade(rollItemStats(swordTpl, () => 0.4), 0));
  }
  const fullReject = moveOrSwapInventoryItem(economy, { zone: 'equipped', slot: 'leftArm' }, { zone: 'backpack' });
  assert.equal(fullReject.ok, false);
  assert.equal(fullReject.reason, 'BACKPACK_FULL');
  assert.ok(economy.equipped.leftArm, 'Full backpack rejection must preserve equipped item');

  // Direct swap with compatible backpack item still succeeds even at 24/24 capacity
  const fullDirectSwap = moveOrSwapInventoryItem(economy, { zone: 'equipped', slot: 'leftArm' }, { zone: 'backpack', index: 0 });
  assert.equal(fullDirectSwap.ok, true);
  assert.equal(economy.backpack.length, economy.maxBackpack);

  // 8. Save / Reload & Stash round-trip preserves instanceId, stars, affixes & set
  const save = createDefaultSaveData();
  save.stashUnlocked = true;
  save.activeRun = { economy, wave: 5 };
  const ex = extractItemsToStash(save, [sword]);
  assert.equal(ex.ok, true);
  const exported = exportSaveJson(save);
  const reimported = importSaveJson(exported, null);
  assert.ok(reimported && Array.isArray(reimported.stash));
  assert.equal(reimported.stash[0].instanceId, sword.instanceId);
  assert.equal(reimported.stash[0].stars, 2);
  assert.deepEqual(reimported.stash[0].rolledAffixes, sword.rolledAffixes);
});
