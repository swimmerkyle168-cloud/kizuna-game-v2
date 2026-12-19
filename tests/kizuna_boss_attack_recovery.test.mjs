import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { createSeededRng } from '../src/game/contracts.mjs';
import { decodeRleFrameToSpans } from '../src/game/kpack_streamer.mjs';
import { createCombatState, stepCombatFrame, spawnProjectile } from '../src/game/combat_engine.mjs';
import { BOSS_CATALOG_28, CITADEL_31_WAVES, createDirectorState, spawnWaveEncounter, stepBossDirector } from '../src/game/boss_director.mjs';
import { CANONICAL_BOSS_PROJECTILE_KEYS, CANONICAL_BOSS_ATTACK_SPECS, resolveCanonicalAttackFrame } from '../src/game/boss_attack_catalog.mjs';
import { renderArenaFrame } from '../src/game/arena_renderer.mjs';

function makeMockCtx() {
  const noop = () => {};
  const grad = { addColorStop: noop };
  return {
    save: noop,
    restore: noop,
    translate: noop,
    rotate: noop,
    beginPath: noop,
    closePath: noop,
    moveTo: noop,
    lineTo: noop,
    quadraticCurveTo: noop,
    bezierCurveTo: noop,
    arc: noop,
    ellipse: noop,
    rect: noop,
    roundRect: noop,
    fill: noop,
    stroke: noop,
    fillRect: noop,
    strokeRect: noop,
    fillText: noop,
    strokeText: noop,
    drawImage: noop,
    setLineDash: noop,
    measureText: (t) => ({ width: String(t).length * 7 }),
    createRadialGradient: () => grad,
    createLinearGradient: () => grad,
    lineDashOffset: 0,
    globalAlpha: 1,
    fillStyle: '#000',
    strokeStyle: '#000',
    lineWidth: 1,
    font: '12px monospace',
    textAlign: 'left',
    textBaseline: 'alphabetic',
    filter: 'none',
  };
}

function makePackStreamerForPacks(packKeys = []) {
  const rawPacks = new Map();
  const dir = path.resolve('models/pack');
  for (const key of packKeys) {
    const filePath = path.join(dir, `${key}.kpack.json`);
    if (fs.existsSync(filePath)) {
      rawPacks.set(key, JSON.parse(fs.readFileSync(filePath, 'utf8')));
    }
  }
  return {
    rawPacks,
    getFrameBitmap: (packKey, frameKey, rleFrame) => {
      if (!rleFrame) return null;
      return {
        canvas: { width: rleFrame.c || 32, height: rleFrame.r || 24 },
        width: rleFrame.c || 32,
        height: rleFrame.r || 24,
        fullW: rleFrame.c || 32,
        fullH: rleFrame.r || 24,
        offsetX: 0,
        offsetY: 0,
      };
    },
  };
}

test('1. All 25 canonical bosses in BOSS_CATALOG_28 match real .kpack.json projectile keys with zero broken keys', () => {
  const packDir = path.resolve('models/pack');
  for (const [bossId, meta] of Object.entries(BOSS_CATALOG_28)) {
    assert.ok(meta.pack, `${bossId} must specify a pack`);
    if (meta.isInsect) continue;
    const packPath = path.join(packDir, `${meta.pack}.kpack.json`);
    assert.equal(fs.existsSync(packPath), true, `Missing pack ${packPath}`);
    const pack = JSON.parse(fs.readFileSync(packPath, 'utf8'));
    const availKeys = Object.keys(pack.projectiles || {});
    assert.ok(meta.projKeys.length > 0, `${bossId} must map real projKeys from ${meta.pack}`);
    for (const k of meta.projKeys) {
      assert.ok(availKeys.includes(k), `${bossId}.projKeys references missing key '${k}' (available: ${availKeys.join(', ')})`);
    }
    assert.deepEqual(meta.projKeys, CANONICAL_BOSS_PROJECTILE_KEYS[bossId]);
  }
});

test('2. Frost F1_BOLT and F2_ORB packs preserve lossless dimensions, multi-stage frames, travel_8dir, and 8 radial fragments', () => {
  const fPack = JSON.parse(fs.readFileSync(path.resolve('models/pack/boss_frost.kpack.json'), 'utf8'));
  const f1Exp = JSON.parse(fs.readFileSync(path.resolve('models/export/frost_projectile_family1_runtime.json'), 'utf8'));
  const f2Exp = JSON.parse(fs.readFileSync(path.resolve('models/export/frost_projectile_family2_orb_runtime.json'), 'utf8'));

  // Base frames round-trip with exact dims
  assert.ok(fPack.projectiles.F1_BOLT);
  assert.ok(fPack.projectiles.F2_ORB);
  const dec1 = decodeRleFrameToSpans(fPack.projectiles.F1_BOLT, fPack.palette);
  const dec2 = decodeRleFrameToSpans(fPack.projectiles.F2_ORB, fPack.palette);
  assert.equal(dec1.cols, f1Exp.travel_frames[0].ascii.glowFinal.cols);
  assert.equal(dec1.rows, f1Exp.travel_frames[0].ascii.glowFinal.rows);
  assert.equal(dec2.cols, f2Exp.travel_frames[0].ascii.cols);
  assert.equal(dec2.rows, f2Exp.travel_frames[0].ascii.rows);
  assert.ok(dec1.spans.length > 50);
  assert.ok(dec2.spans.length > 100);

  // Full multi-stage preservation
  const s1 = fPack.projectileStages.F1_BOLT;
  const s2 = fPack.projectileStages.F2_ORB;
  assert.equal(s1.formation.length, f1Exp.formation_frames.length);
  assert.equal(s1.travel.length, f1Exp.travel_frames.length);
  assert.equal(s1.trailOnly.length, f1Exp.travel_frames.length);
  assert.equal(s1.contact.length, f1Exp.contact_frames.length);
  assert.equal(s1.impact.length, f1Exp.impact_frames.length);
  assert.equal(s1.residue.length, f1Exp.residue_frames.length);
  assert.equal(Object.keys(s1.travel8dir).length, 8);

  assert.equal(s2.formation.length, f2Exp.formation_frames.length);
  assert.equal(s2.travel.length, f2Exp.travel_frames.length);
  assert.equal(s2.contact.length, f2Exp.contact_frames.length);
  assert.equal(s2.shatterPrep.length, f2Exp.shatter_aoe_contract.shatter_preparation_frames.length);
  assert.equal(s2.impact.length, f2Exp.impact_frames.length);
  assert.equal(s2.eightBlueFragments.length, 8);

  // Canonical frame resolver chooses formation -> travel8dir+trail -> fragment
  const f1Form = resolveCanonicalAttackFrame(fPack, { spriteKey: 'F1_BOLT', lifeFrames: 1, vx: 8, vy: 0, angle: 0 }, 10);
  assert.equal(f1Form.ok, true);
  assert.ok(f1Form.cacheKey.includes('form:'));

  const f1Travel = resolveCanonicalAttackFrame(fPack, { spriteKey: 'F1_BOLT', lifeFrames: 10, vx: 8, vy: 0, angle: 0 }, 10);
  assert.equal(f1Travel.ok, true);
  assert.equal(f1Travel.alreadyOriented, true);
  assert.ok(f1Travel.trailRle);

  const f2Frag = resolveCanonicalAttackFrame(fPack, { spriteKey: 'F2_ORB', isFragment: true, fragmentIndex: 5, lifeFrames: 2 }, 10);
  assert.equal(f2Frag.ok, true);
  assert.equal(f2Frag.cacheKey, 'bproj:F2_ORB:frag:5');
});

test('3. Frost A02 orb shatters into 8 radial F2_ORB fragments & A01-A07 through Vespa render cleanly with zero missing assets', () => {
  const ctx = makeMockCtx();

  // Direct shatter simulation for Frost A02
  const frostStreamer = makePackStreamerForPacks(['boss_frost']);
  const st = createCombatState({ rng: createSeededRng(101) });
  const dir = createDirectorState();
  spawnWaveEncounter(st, dir, 2); // Wave 2 = Frost
  spawnProjectile(st, {
    owner: 'enemy',
    kind: 'boss_attack',
    packKey: 'boss_frost',
    spriteKey: 'F2_ORB',
    bossId: 'frost',
    attackId: 'A02',
    x: 400, y: 240, vx: 5, vy: 0,
    radius: 18, damage: 20, maxRangePx: 14, maxLifeFrames: 20,
    shatterOnEnd: true, shatterRadius: 180, shatterDamage: 24,
  });

  let sawShatter = false;
  for (let f = 0; f < 10; f++) {
    stepCombatFrame(st, (s) => stepBossDirector(s, dir));
    if (st.events.some((e) => e.type === 'frostOrbShatter')) sawShatter = true;
    renderArenaFrame(ctx, st, dir, frostStreamer);
  }
  assert.equal(sawShatter, true, 'Frost A02 orb must shatter on range end');
  const activeFrags = st.pools.projectiles.filter((p) => p.active && p.isFragment && p.spriteKey === 'F2_ORB');
  assert.equal(activeFrags.length, 8, 'Frost A02 shatter must emit 8 blue fragment projectiles');
  assert.equal(st.missingCanonicalAssets.length, 0);

  // Simulate Waves 2..13 (Frost -> Ronin -> Isoka -> Moonhowl -> Lina Reverse -> Wobble -> Honeybear -> Vespa)
  const vespaRosterWaves = [2, 3, 4, 5, 6, 7, 12, 13];
  for (const w of vespaRosterWaves) {
    const waveDef = CITADEL_31_WAVES[w - 1];
    const bossId = waveDef.bosses[0];
    assert.ok(CANONICAL_BOSS_ATTACK_SPECS[bossId], `Missing attack specs for ${bossId}`);

    const bossStreamer = makePackStreamerForPacks([`boss_${bossId}`]);
    const sim = createCombatState({ rng: createSeededRng(700 + w) });
    const simDir = createDirectorState();
    spawnWaveEncounter(sim, simDir, w);
    const boss = sim.enemies.find((e) => e.isBoss);
    assert.equal(boss.bossId, bossId);

    for (let f = 0; f < 420; f++) {
      stepCombatFrame(sim, (s) => stepBossDirector(s, simDir));
      if (f % 15 === 0) renderArenaFrame(ctx, sim, simDir, bossStreamer);
    }
    assert.equal(
      sim.missingCanonicalAssets.length,
      0,
      `${bossId} produced missing canonical assets: ${JSON.stringify(sim.missingCanonicalAssets)}`
    );
  }
});

test('4. Missing canonical sprite triggers explicit MISSING_CANONICAL_ATTACK_ASSET flag without generic circle art', () => {
  const streamer = makePackStreamerForPacks(['boss_frost']);
  const ctx = makeMockCtx();
  const st = createCombatState({ rng: createSeededRng(9) });
  const dir = createDirectorState();
  spawnWaveEncounter(st, dir, 2);

  spawnProjectile(st, {
    owner: 'enemy',
    kind: 'boss_attack',
    packKey: 'boss_frost',
    spriteKey: 'NON_EXISTENT_SPRITE_XYZ',
    bossId: 'frost',
    attackId: 'A99',
    x: 500, y: 300, vx: 0, vy: 2, radius: 12, damage: 10,
  });

  renderArenaFrame(ctx, st, dir, streamer);
  assert.equal(st.missingCanonicalAssets.length, 1);
  assert.equal(st.missingCanonicalAssets[0].reason, 'MISSING_CANONICAL_ATTACK_ASSET');
  assert.equal(st.missingCanonicalAssets[0].spriteKey, 'NON_EXISTENT_SPRITE_XYZ');
});
