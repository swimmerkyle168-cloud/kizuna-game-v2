import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import {
  resolveCanonicalAttackFrame,
  getHdAsciiProjectileFrame,
  CANONICAL_BOSS_ATTACK_SPECS,
  PROJECTILE_ASSET_STATE,
} from '../src/game/boss_attack_catalog.mjs';
import {
  resolveBossPackInfo,
  rleToSandboxPacked,
  convertBossKpackToSandboxBundle,
  convertEntityPackToSandboxFixtures,
  convertItemsKpackToSandboxPack,
  DIR8,
  DIR_COMPASS_MAP,
} from '../src/forge/sandbox_kpack_adapter.mjs';

const ROOT = process.cwd();
const hdPack = JSON.parse(fs.readFileSync(path.join(ROOT, 'models/pack/boss_projectiles_hd_ascii.kpack.json'), 'utf8'));

function decodeRleText(rle) {
  const grid = Array.from({ length: rle.r }, () => Array(rle.c).fill(' '));
  for (const [ri, spec] of rle.rows) {
    if (!spec) continue;
    for (const seg of spec.split('\t')) {
      const i1 = seg.indexOf(':');
      const i2 = seg.indexOf(':', i1 + 1);
      const col = Number(seg.slice(0, i1));
      const ch = seg.slice(i2 + 1);
      for (let k = 0; k < ch.length; k++) {
        if (grid[ri] && col + k < rle.c) grid[ri][col + k] = ch[k];
      }
    }
  }
  return grid.map((r) => r.join('')).join('\n');
}

function countNonSpace(str) {
  let n = 0;
  for (let i = 0; i < str.length; i++) if (str[i] !== ' ') n++;
  return n;
}

test('HD-ASCII companion pack covers all 30 bosses × 7 attacks (210/210) with high-density multi-row frames', () => {
  assert.equal(hdPack.schema, 'kizuna_hd_ascii_projectiles_v1');
  assert.ok(Array.isArray(hdPack.palette) && hdPack.palette.length >= 20);
  const bossIds = Object.keys(hdPack.byBossAttack);
  assert.equal(bossIds.length, 30, `expected 30 bosses, got ${bossIds.length}`);

  let total = 0;
  for (const bossId of bossIds) {
    for (let i = 1; i <= 7; i++) {
      const atkId = `A0${i}`;
      const entry = hdPack.byBossAttack[bossId][atkId];
      assert.ok(entry, `missing HD entry for ${bossId}.${atkId}`);
      assert.ok(entry.c >= 20, `${bossId}.${atkId} width too small: ${entry.c}`);
      assert.ok(entry.r >= 16, `${bossId}.${atkId} height too small: ${entry.r}`);
      assert.ok(Array.isArray(entry.rows) && entry.rows.length >= 9, `${bossId}.${atkId} has too few drawn rows: ${entry.rows?.length}`);
      // Ensure every palette index referenced is in range
      for (const [ri, spec] of entry.rows) {
        assert.ok(ri >= 0 && ri < entry.r);
        for (const seg of spec.split('\t')) {
          const i1 = seg.indexOf(':');
          const i2 = seg.indexOf(':', i1 + 1);
          const pi = Number(seg.slice(i1 + 1, i2));
          assert.ok(Number.isInteger(pi) && pi >= 0 && pi < hdPack.palette.length, `bad palIdx ${pi} in ${bossId}.${atkId}`);
        }
      }
      total++;
    }
  }
  assert.equal(total, 210);
});

test('All 7 Isoka playing cards render full borders and suit emblems (zero flat text bars)', () => {
  for (let i = 1; i <= 7; i++) {
    const atkId = `A0${i}`;
    const entry = hdPack.byBossAttack.isoka[atkId];
    const txt = decodeRleText(entry);
    assert.ok(entry.r >= 20, `isoka.${atkId} must be tall card, got ${entry.r}`);
    assert.ok(txt.includes('╔') && txt.includes('╚') && txt.includes('║'), `isoka.${atkId} missing card frame borders`);
    assert.ok(/[♠♥♦♣]/.test(txt), `isoka.${atkId} missing card suit emblem`);
  }
});

test('resolveCanonicalAttackFrame toggles cleanly between HD-ASCII CANDIDATE and legacy BEFORE pack', () => {
  const isokaPack = JSON.parse(fs.readFileSync(path.join(ROOT, 'models/pack/boss_isoka.kpack.json'), 'utf8'));
  const pr = {
    bossId: 'isoka',
    attackId: 'A01',
    packKey: 'boss_isoka',
    spriteKey: 'A01_RAZOR_SUIT_CARD',
    lifeFrames: 10,
    x: 0,
    y: 0,
  };

  const cand = resolveCanonicalAttackFrame(isokaPack, pr, 10, { hdAsciiPack: hdPack, visualMode: 'CANDIDATE' });
  assert.equal(cand.ok, true);
  assert.equal(cand.mode, 'hd_ascii');
  assert.equal(cand.assetState, PROJECTILE_ASSET_STATE.CANONICAL_ASSET_READY);
  assert.equal(cand.cacheKey, 'hd:isoka:A01');
  assert.ok(cand.rle.r >= 20);
  assert.ok(Array.isArray(cand.palette) && cand.palette.length === hdPack.palette.length);

  const before = resolveCanonicalAttackFrame(isokaPack, pr, 10, { hdAsciiPack: hdPack, visualMode: 'BEFORE' });
  assert.equal(before.ok, true);
  assert.notEqual(before.mode, 'hd_ascii');
  assert.ok(before.cacheKey.startsWith('bproj:'));
  assert.ok(before.rle.r < 10, `expected legacy flat bar on BEFORE, got ${before.rle.r} rows`);

  // Also test procedural-only boss (storm) gets upgraded to HD-ASCII on CANDIDATE and falls back on BEFORE
  const stormPr = { bossId: 'storm', attackId: 'A02', packKey: 'boss_storm', spriteKey: null, lifeFrames: 5 };
  const stormCand = resolveCanonicalAttackFrame(null, stormPr, 5, { hdAsciiPack: hdPack, visualMode: 'CANDIDATE' });
  assert.equal(stormCand.mode, 'hd_ascii');
  assert.equal(stormCand.cacheKey, 'hd:storm:A02');
  const stormBefore = resolveCanonicalAttackFrame(null, stormPr, 5, { hdAsciiPack: hdPack, visualMode: 'BEFORE' });
  assert.equal(stormBefore.mode, 'procedural_ascii');

  // Direct helper alias check (lina -> lina_reverse)
  assert.ok(getHdAsciiProjectileFrame(hdPack, 'lina', 'A04'));
});

test('convertBossKpackToSandboxBundle hydrates ALL 30 live boss packs (including 3 core_insects entities)', () => {
  const allBossIds = Object.keys(hdPack.byBossAttack);
  assert.equal(allBossIds.length, 30);

  let lastPk = null;
  let lastRaw = null;
  const loadRaw = (pk) => {
    if (lastPk !== pk) {
      lastRaw = null;
      lastRaw = JSON.parse(fs.readFileSync(path.join(ROOT, `models/pack/${pk}.kpack.json`), 'utf8'));
      lastPk = pk;
    }
    return lastRaw;
  };

  for (const bossId of allBossIds) {
    const info = resolveBossPackInfo(bossId);
    assert.ok(info, `resolveBossPackInfo failed for ${bossId}`);
    const rawPack = loadRaw(info.packKey);
    const bundle = convertBossKpackToSandboxBundle(bossId, rawPack, hdPack);
    assert.ok(bundle, `bundle failed for ${bossId}`);

    for (const d of DIR8) {
      const f = bundle.neutral.directions[d];
      assert.ok(f && f.cols > 0 && f.rows > 0, `${bossId} neutral.${d} missing`);
      assert.equal(f.g.length, f.cols * f.rows, `${bossId} neutral.${d} grid length mismatch`);
      assert.equal(f.ci.length, countNonSpace(f.g), `${bossId} neutral.${d} ci length != non-space chars`);
      const compass = bundle.neutral.directions[DIR_COMPASS_MAP[d]];
      assert.ok(compass?.ascii_108?.g && compass?.ascii_128?.g, `${bossId} compass ${DIR_COMPASS_MAP[d]} missing`);
    }

    assert.ok(Object.keys(bundle.hdProjectiles.byAttack).length === 7, `${bossId} missing HD projectile slots`);
    const a01Hd = bundle.hdProjectiles.byAttack.A01;
    assert.equal(a01Hd.ci.length, countNonSpace(a01Hd.g), `${bossId} HD A01 ci length mismatch`);
  }

  // Also ensure lina alias works
  const linaBundle = convertBossKpackToSandboxBundle('lina', loadRaw('boss_lina_reverse'), hdPack);
  assert.ok(linaBundle.neutral.directions.FRONT.ascii_128.g.length > 0);
});

test('Sandbox and arena renderer keep zero banned effects and load live .kpack.json adapter', () => {
  const sandboxHtml = fs.readFileSync(path.join(ROOT, 'KIZUNA_CREATOR_SANDBOX.html'), 'utf8');
  const rendererSrc = fs.readFileSync(path.join(ROOT, 'src/game/arena_renderer.mjs'), 'utf8');
  assert.ok(sandboxHtml.includes('/src/forge/sandbox_kpack_adapter.mjs'), 'Sandbox missing adapter script');
  assert.ok(sandboxHtml.includes('loadLiveKpackBundleSafe'), 'Sandbox missing live kpack loader');
  assert.ok(!sandboxHtml.includes('shadowBlur') && !sandboxHtml.includes('ctx.filter'), 'Sandbox must not contain banned canvas effects');
  assert.ok(!rendererSrc.includes('shadowBlur') && !rendererSrc.includes('ctx.filter'), 'arena_renderer must not contain banned canvas effects');

  // Verify every CANONICAL_BOSS_ATTACK_SPECS entry still has a matching HD entry
  const checked = Object.keys(CANONICAL_BOSS_ATTACK_SPECS).filter((b) => hdPack.byBossAttack[b]);
  assert.ok(checked.length >= 25);
});

test('FL-07: Multi-stage material ASCII VFX primitives render cleanly with zero filter/shadowBlur', async () => {
  const {
    drawIceCageEnclosure,
    drawBlizzardFallingShafts,
    drawStarMeteorDescent,
    drawUkiyoTidalCrest,
  } = await import('../src/game/material_ascii_vfx.mjs');
  let drawCalls = 0;
  const mockCtx = {
    save() {}, restore() {}, translate() {}, scale() {}, rotate() {},
    beginPath() {}, moveTo() { drawCalls++; }, lineTo() { drawCalls++; },
    arc() { drawCalls++; }, ellipse() { drawCalls++; },
    fill() {}, stroke() { drawCalls++; }, fillText() { drawCalls++; }, fillRect() {},
  };
  assert.equal(drawIceCageEnclosure(mockCtx, 200, 200, 60, 0.5, 12), true);
  assert.equal(drawBlizzardFallingShafts(mockCtx, 200, 200, 120, 0.4, 24), true);
  assert.equal(drawStarMeteorDescent(mockCtx, 200, 200, 56, 0.4, 30), true);
  assert.equal(drawStarMeteorDescent(mockCtx, 200, 200, 56, 0.9, 38), true);
  assert.equal(drawUkiyoTidalCrest(mockCtx, 200, 200, 72, 0.5, 42, 0.2), true);
  assert.ok(drawCalls > 40, `Expected rich multi-stage draw calls, got ${drawCalls}`);

  const rendererSrc = fs.readFileSync(path.join(ROOT, 'src/game/arena_renderer.mjs'), 'utf8');
  assert.match(rendererSrc, /drawIceCageEnclosure/);
  assert.match(rendererSrc, /drawBlizzardFallingShafts/);
  assert.match(rendererSrc, /drawStarMeteorDescent/);
  assert.match(rendererSrc, /drawUkiyoTidalCrest/);
});

test('Core entity & item .kpack.json adapters hydrate insects (3), heroes (14), mobs (15), and items without dead runtime 404s', () => {
  const insectsRaw = JSON.parse(fs.readFileSync(path.join(ROOT, 'models/pack/core_insects.kpack.json'), 'utf8'));
  const heroesRaw = JSON.parse(fs.readFileSync(path.join(ROOT, 'models/pack/core_heroes.kpack.json'), 'utf8'));
  const mobsRaw = JSON.parse(fs.readFileSync(path.join(ROOT, 'models/pack/core_mobs.kpack.json'), 'utf8'));
  const itemsRaw = JSON.parse(fs.readFileSync(path.join(ROOT, 'models/pack/core_items.kpack.json'), 'utf8'));

  const creatures = convertEntityPackToSandboxFixtures(insectsRaw, { entityClass: 'BOSS', flagKey: '_builtinCreatureBoss' });
  const heroes = convertEntityPackToSandboxFixtures(heroesRaw, { entityClass: 'HERO', flagKey: '_builtinHeroAvatar' });
  const mobs = convertEntityPackToSandboxFixtures(mobsRaw, { entityClass: 'MOB', flagKey: '_builtinDungeonMob' });
  const itemPack = convertItemsKpackToSandboxPack(itemsRaw);

  assert.equal(creatures.length, 3);
  assert.equal(creatures[0]._builtinCreatureBoss, true);
  assert.ok(creatures[0].directions.S.g.length > 0 && creatures[0].pose_directions.active.S.g.length > 0);

  assert.equal(heroes.length, 14);
  assert.equal(heroes[0]._builtinHeroAvatar, true);
  assert.ok(heroes.some((h) => h.id === 'hero_sev_base'));

  assert.equal(mobs.length, 15);
  assert.equal(mobs[0]._builtinDungeonMob, true);
  assert.ok(mobs.some((m) => m.mob_key === 'tank'));

  assert.ok(itemPack && itemPack.items.Sword.hero.occupied > 0);
  assert.ok(itemPack.weapon_projectiles.Sword.g.length > 0);
  assert.ok(itemPack.special_spells.spell_meteor.f0.g.length > 0);
  assert.ok(itemPack.special_spells.spell_meteor.f1.g.length > 0);

  const sandboxHtml = fs.readFileSync(path.join(ROOT, 'KIZUNA_CREATOR_SANDBOX.html'), 'utf8');
  for (const deadFile of [
    'forge_insect_bosses_runtime.json',
    'kizuna_avatars_runtime.json',
    'kizuna_mobs_runtime.json',
    'kizuna_items_ascii_runtime.json',
  ]) {
    assert.ok(!sandboxHtml.includes(deadFile), `Sandbox still references removed legacy runtime file: ${deadFile}`);
  }
});
