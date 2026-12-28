import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import {
  PILLAR_ORDERS,
  BIOME_PILLAR_ORDER_MAP,
  buildEngineeredPillar,
  buildEngineeredArchedButtress,
  buildRecessedCeramicChannel,
  buildStonePlanterBed,
  buildProportionedRitualBrazier,
  buildCrossBeamPurlinArcade,
} from '../src/shared/architectural_block_kit.mjs';
import {
  drawAsciiVolumetricFireball,
  drawAsciiMeteorDescentAndImpact,
  drawAsciiBlizzardStorm,
  drawAsciiIceCage,
  drawAsciiElementalProjectile,
} from '../src/shared/ascii_vfx_renderer.mjs';
import { WORLD_3D_SCALE_CONTRACT } from '../src/shared/projection_38deg.mjs';

function makeMockCanvasCtx() {
  const stats = { fillText: 0, arc: 0, fillRect: 0, stroke: 0, glyphs: new Set(), colors: new Set() };
  const ctx = {
    font: '',
    textAlign: 'center',
    textBaseline: 'middle',
    fillStyle: '#fff',
    strokeStyle: '#fff',
    lineWidth: 1,
    globalAlpha: 1,
    save() {},
    restore() {},
    beginPath() {},
    ellipse() {},
    stroke() { stats.stroke++; },
    fill() {},
    fillRect() { stats.fillRect++; },
    arc() { stats.arc++; },
    fillText(ch) {
      stats.fillText++;
      stats.glyphs.add(String(ch));
      stats.colors.add(String(ctx.fillStyle));
    },
  };
  return { ctx, stats };
}

test('1. All 8 engineered pillar orders construct gravity-grounded multi-part Three.js assemblies across all 5 biomes', () => {
  assert.equal(PILLAR_ORDERS.length, 8);
  const biomeIds = ['obsidian_courtyard', 'amber_catacombs', 'sunken_foundry', 'briar_abyss', 'astral_sanctum'];
  for (const bId of biomeIds) {
    const orders = BIOME_PILLAR_ORDER_MAP[bId];
    assert.ok(Array.isArray(orders) && orders.length >= 2, `Biome ${bId} must specify >= 2 pillar orders`);
    for (const ord of orders) {
      assert.ok(PILLAR_ORDERS.includes(ord), `Unknown pillar order ${ord} in ${bId}`);
    }
  }

  for (const order of PILLAR_ORDERS) {
    const g = buildEngineeredPillar(order, { height: 4.5, radius: 0.45 });
    assert.ok(g instanceof THREE.Group, `${order} must return a THREE.Group`);
    assert.ok(g.children.length >= 8, `${order} must have >= 8 articulated structural parts, got ${g.children.length}`);
    const box = new THREE.Box3().setFromObject(g);
    assert.ok(!box.isEmpty(), `${order} must have non-empty geometry`);
    assert.ok(Number.isFinite(box.min.y) && Number.isFinite(box.max.y), `${order} bounds must be finite`);
    assert.ok(box.min.y >= -0.05 && box.min.y <= 0.10, `${order} must rest cleanly on y=0 ground plane (min.y=${box.min.y})`);
  }
});

test('2. All 5 modular architectural building blocks build grounded load-bearing geometry with human-scale brazier', () => {
  const buttressL = buildEngineeredArchedButtress({ side: -1 });
  const buttressR = buildEngineeredArchedButtress({ side: 1 });
  const channel = buildRecessedCeramicChannel({ width: 2.48, length: 6.8 });
  const planter = buildStonePlanterBed({ width: 1.5, depth: 1.1 });
  const brazier = buildProportionedRitualBrazier();
  const purlin = buildCrossBeamPurlinArcade({ span: 10.6 });

  assert.ok(buttressL.children.filter((c) => c.name.startsWith('FLYER_VOUSSOIR_')).length >= 8, 'Arched buttress must use individual curved voussoir blocks');
  assert.ok(brazier.flameAnchorY > 0.9 && brazier.flameAnchorY < 1.35, `Proportioned brazier flame anchor must be human waist/chest height, got ${brazier.flameAnchorY}`);

  for (const g of [buttressL, buttressR, channel, planter, brazier.group]) {
    const box = new THREE.Box3().setFromObject(g);
    assert.ok(!box.isEmpty(), `${g.name} must have geometry`);
    assert.ok(box.min.y >= -0.05, `${g.name} must anchor cleanly at/above y=0 (min.y=${box.min.y})`);
  }
  assert.ok(purlin.children.length >= 5, 'Cross-beam purlin must include main beam, cornice, trim, and corbel brackets');
});

test('3. Pure luminous ASCII VFX renders dense multi-tone glyphs for Fireball, Meteor, Blizzard & Ice Cage with ZERO flat arc circles', () => {
  const fb = makeMockCanvasCtx();
  drawAsciiVolumetricFireball(fb.ctx, 200, 140, 0, 20, 42, { element: 'fire', groundOffsetY: 32 });
  assert.equal(fb.stats.arc, 0, 'Pure ASCII fireball must emit ZERO flat ctx.arc circles');
  assert.ok(fb.stats.fillText >= 90, `Expected dense multi-layer ASCII fireball (>=90 glyphs), got ${fb.stats.fillText}`);
  assert.ok(fb.stats.colors.size >= 4, `Expected multi-tone incandescent fire palette (>=4 colors), got ${fb.stats.colors.size}`);

  const metDescent = makeMockCanvasCtx();
  drawAsciiMeteorDescentAndImpact(metDescent.ctx, 240, 200, 62, 0.55, false, 0, 35);
  assert.equal(metDescent.stats.arc, 0, 'Pure ASCII meteor descent must emit ZERO flat ctx.arc circles');
  assert.ok(metDescent.stats.fillText >= 110, `Expected dense ASCII meteor comet (>=110 glyphs), got ${metDescent.stats.fillText}`);

  const metImpact = makeMockCanvasCtx();
  drawAsciiMeteorDescentAndImpact(metImpact.ctx, 240, 200, 62, 1.0, true, 0.18, 60);
  assert.equal(metImpact.stats.arc, 0, 'Pure ASCII meteor impact must emit ZERO flat ctx.arc circles');
  assert.ok(metImpact.stats.fillText >= 100, `Expected dense ASCII crater/flames (>=100 glyphs), got ${metImpact.stats.fillText}`);

  const bliz = makeMockCanvasCtx();
  drawAsciiBlizzardStorm(bliz.ctx, 240, 220, 100, 48);
  assert.equal(bliz.stats.arc, 0, 'Pure ASCII blizzard must emit ZERO flat ctx.arc circles');
  assert.ok(bliz.stats.fillText >= 80, `Expected dense ASCII blizzard (>=80 glyphs), got ${bliz.stats.fillText}`);

  const cage = makeMockCanvasCtx();
  drawAsciiIceCage(cage.ctx, 240, 180, 86, 46, 1.0, 20);
  assert.equal(cage.stats.arc, 0, 'Pure ASCII ice cage must emit ZERO flat ctx.arc circles');
  assert.ok(cage.stats.fillText >= 80, `Expected dense ASCII ice spires (>=80 glyphs), got ${cage.stats.fillText}`);

  const slash = makeMockCanvasCtx();
  drawAsciiElementalProjectile(slash.ctx, 180, 120, 0.3, 18, 'physical', 'sword', 12);
  assert.equal(slash.stats.arc, 0);
  assert.ok(slash.stats.fillText >= 40);
});

test('4. Start Screen removes floating sky-chains & flat moss blobs, scales Happi heroically, and Cinematics never hardcodes lina in opening shots', () => {
  const worldSrc = fs.readFileSync('src/shared/three_world_scenes.mjs', 'utf8');
  const cinSrc = fs.readFileSync('src/game/cinematics_tutorial.mjs', 'utf8');
  const vfxSrc = fs.readFileSync('src/shared/ascii_vfx_renderer.mjs', 'utf8');

  assert.equal(/\bchainMesh\b|\bchainCols\b/.test(worldSrc), false, 'Floating Start Screen sky-chains must be removed');
  assert.equal(/\bmossMesh\b/.test(worldSrc), false, 'Floating flat green dodecahedron moss pancakes must be removed');
  assert.match(worldSrc, /buildStonePlanterBed/);
  assert.match(worldSrc, /buildRecessedCeramicChannel/);
  assert.match(worldSrc, /buildProportionedRitualBrazier/);
  assert.match(worldSrc, /buildEngineeredArchedButtress/);
  assert.match(worldSrc, /BIOME_PILLAR_ORDER_MAP/);

  assert.ok(WORLD_3D_SCALE_CONTRACT.startScreenHeroHeightRatio >= 130, `Expected heroic Start Screen Happi height ratio >= 130, got ${WORLD_3D_SCALE_CONTRACT.startScreenHeroHeightRatio}`);
  assert.equal(/bossName:\s*cast\?\.boss\?\.name\s*\|\|\s*'lina'/.test(cinSrc), false, 'Opening cinematics must never default bossName to lina');
  assert.equal(/\.filter\s*=|\.shadowBlur\s*=/.test(vfxSrc), false, 'ascii_vfx_renderer.mjs must never use ctx.filter or ctx.shadowBlur');
});

test('5. M6 secondary pure-ASCII VFX (Bungee Gum, Ronin Iaijutsu, Brinebeard Hook, Nova, Chain Lightning) emit zero flat circles', async () => {
  const {
    drawAsciiBungeeGumTether,
    drawAsciiRoninIaijutsuSlash,
    drawAsciiBrinebeardHookChain,
    drawAsciiElementalNovaRing,
    drawAsciiChainLightningBolt,
  } = await import('../src/shared/ascii_vfx_renderer.mjs');

  const cases = [
    ['bungee', (ctx) => drawAsciiBungeeGumTether(ctx, 40, 80, 260, 120, 14)],
    ['ronin', (ctx) => drawAsciiRoninIaijutsuSlash(ctx, 180, 140, 0.4, 72, 1.4, 18)],
    ['hook', (ctx) => drawAsciiBrinebeardHookChain(ctx, 30, 120, 240, 110, 22)],
    ['nova', (ctx) => drawAsciiElementalNovaRing(ctx, 200, 160, 80, 'frost', 9)],
    ['lightning', (ctx) => drawAsciiChainLightningBolt(ctx, 40, 60, 280, 190, 15)],
  ];
  for (const [label, fn] of cases) {
    const { ctx, stats } = makeMockCanvasCtx();
    fn(ctx);
    assert.equal(stats.arc, 0, `${label} must emit ZERO flat ctx.arc circles`);
    assert.ok(stats.fillText >= 24, `${label} must emit dense ASCII glyphs (>=24), got ${stats.fillText}`);
  }
});

test('6. Engine-wide material breathing covers all sprite material classes and M7 hybrid .kpack toggle is wired', async () => {
  const { SECONDARY_MATERIAL_PRESETS, BOSS_SECONDARY_MOTION_BINDINGS } = await import('../src/game/universal_animation_controller.mjs');
  const { ASCII_MATERIAL_BREATH_PROFILES, computeMaterialBreathModulation } = await import('../src/shared/ascii_material_shaders.mjs');
  const arenaSrc = fs.readFileSync('src/game/arena_renderer.mjs', 'utf8');
  const worldSrc = fs.readFileSync('src/shared/three_world_scenes.mjs', 'utf8');

  const requiredMats = [
    'cloth_cape', 'fur_mane', 'wing_membrane', 'chain_link', 'robe_hem',
    'silk_ribbon', 'feather_plume', 'hair_strand', 'leather_strap',
    'armor_plate', 'stone_golem', 'crystal_shard', 'flame_aura', 'frost_rime', 'arcane_wisp',
  ];
  for (const m of requiredMats) {
    assert.ok(SECONDARY_MATERIAL_PRESETS[m], `Missing secondary motion preset for ${m}`);
    assert.ok(ASCII_MATERIAL_BREATH_PROFILES[SECONDARY_MATERIAL_PRESETS[m].breathClass], `Missing breath profile for ${m}`);
  }
  assert.ok(Object.keys(BOSS_SECONDARY_MOTION_BINDINGS).length >= 24, 'Expected broad boss roster breathing/secondary bindings');

  const bCloth = computeMaterialBreathModulation('cloth', 1.2, 0, {});
  const bMetal = computeMaterialBreathModulation('metal', 1.2, 0, {});
  assert.notEqual(bCloth.swayX, bMetal.swayX, 'Cloth and rigid metal must breathe distinctly');
  assert.equal(bMetal.swayX, 0, 'Rigid metal plates must not sway horizontally like cloth');

  assert.match(arenaSrc, /hybridKpackBosses/, 'arena_renderer must support M7 hybrid .kpack boss toggle');
  assert.match(arenaSrc, /computeMaterialBreathModulation/, 'arena_renderer must drive material breathing for sprites');
  assert.match(worldSrc, /render3dBosses\s*!==\s*false/, 'three_world_scenes must honor render3dBosses guard for M7 hybrid mode');
});

test('7. M8 biome material-purity rules, arid amber_catacombs foliage fix, Stage 0 light script, and civilization/ecology profiles', async () => {
  const { BIOME_MATERIAL_PURITY_RULES, validateBiomeMaterialPurity } = await import('../src/shared/architectural_block_kit.mjs');
  const { STAGE_PROGRESSION_LIGHT_SCRIPT, BIOME_ECOLOGY_AND_SOCIETY_PROFILES } = await import('../src/shared/universe_art_bible.mjs');
  const worldSrc = fs.readFileSync('src/shared/three_world_scenes.mjs', 'utf8');
  const cinSrc = fs.readFileSync('src/game/cinematics_tutorial.mjs', 'utf8');

  const biomeIds = ['obsidian_courtyard', 'amber_catacombs', 'sunken_foundry', 'briar_abyss', 'astral_sanctum'];
  for (const id of biomeIds) {
    const rule = BIOME_MATERIAL_PURITY_RULES[id];
    assert.ok(rule, `Missing BIOME_MATERIAL_PURITY_RULES entry for ${id}`);
    assert.ok(rule.allowedMaterials.length >= 5, `${id} must declare >= 5 allowed materials`);
    assert.ok(rule.forbiddenMaterials.length >= 3, `${id} must declare >= 3 forbidden materials`);
    assert.ok(BIOME_ECOLOGY_AND_SOCIETY_PROFILES[id], `Missing BIOME_ECOLOGY_AND_SOCIETY_PROFILES entry for ${id}`);

    const passRes = validateBiomeMaterialPurity(id, rule.allowedMaterials.slice(0, 3));
    assert.equal(passRes.ok, true, `${id} should pass with native allowed materials`);
    const failRes = validateBiomeMaterialPurity(id, [rule.forbiddenMaterials[0]]);
    assert.equal(failRes.ok, false, `${id} should reject forbidden material ${rule.forbiddenMaterials[0]}`);
    assert.deepEqual(failRes.violations, [rule.forbiddenMaterials[0]]);
  }

  // Arid amber_catacombs must not enable lush emerald foliage in BIOME_3D_PALETTES
  assert.equal(BIOME_MATERIAL_PURITY_RULES.amber_catacombs.allowsFoliage, false);
  const amberBlock = worldSrc.match(/amber_catacombs:\s*\{[\s\S]*?hasFoliage:\s*(true|false)/);
  assert.ok(amberBlock, 'Could not locate amber_catacombs hasFoliage flag in three_world_scenes.mjs');
  assert.equal(amberBlock[1], 'false', 'amber_catacombs must have hasFoliage: false in BIOME_3D_PALETTES');

  // Stage 0 sunlit village must be strictly brighter than every deeper Citadel stage
  assert.equal(STAGE_PROGRESSION_LIGHT_SCRIPT.length, 6);
  const stage0 = STAGE_PROGRESSION_LIGHT_SCRIPT[0];
  assert.equal(stage0.stage, 0);
  for (let i = 1; i < STAGE_PROGRESSION_LIGHT_SCRIPT.length; i++) {
    assert.ok(
      stage0.meanLuminanceTarget > STAGE_PROGRESSION_LIGHT_SCRIPT[i].meanLuminanceTarget,
      `Stage 0 (${stage0.meanLuminanceTarget}) must be brighter than Stage ${STAGE_PROGRESSION_LIGHT_SCRIPT[i].stage}`
    );
    assert.ok(
      STAGE_PROGRESSION_LIGHT_SCRIPT[i].meanLuminanceTarget <= STAGE_PROGRESSION_LIGHT_SCRIPT[i - 1].meanLuminanceTarget,
      `Progressive darkness must step monotonically downward at Stage ${STAGE_PROGRESSION_LIGHT_SCRIPT[i].stage}`
    );
  }

  // Opening beat should reference the warm sunlit village threshold before the sinkhole descent
  assert.match(cinSrc, /sunlit terrace|morning lanterns/i);
});

