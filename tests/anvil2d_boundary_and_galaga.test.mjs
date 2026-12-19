import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  ANVIL_ENGINE_VERSION,
  ANVIL2D_16_SYSTEMS_MAP,
  createDefinitionRegistry,
  createAttackFrameContract,
  createPackBudgetTracker,
  createReplayPlayer,
} from '../src/engine/index.mjs';
import {
  createStarfieldArcadeState,
  stepStarfieldArcadeFrame,
  computeStarfieldArcadeHash,
} from '../src/games/secret_galaga/galaga_game.mjs';

const FORBIDDEN_BLEED_PATTERNS = [
  /\bkizuna\b/i,
  /\bronin\b/i,
  /\bbrinebeard\b/i,
  /\bfrost\b/i,
  /\bmoonhowl\b/i,
  /\blina_reverse\b/i,
  /\bvespa\b/i,
  /\bjamina\b/i,
  /\bporkking\b/i,
  /\bbloodbath\b/i,
  /\bgraze\b/i,
  /\bamethyst\b/i,
  /\bdacer\b/i,
  /\bsevf?\b/i,
  /\bMath\.random\b/,
  /\bDate\.now\b/,
  /src\/game\//i,
  /\.\.\/game\//i,
];

function listMjsFiles(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...listMjsFiles(full));
    else if (entry.name.endsWith('.mjs')) out.push(full);
  }
  return out;
}

test('Zero-Bleed Boundary: Anvil2D & Secret Starfield Arcade contain zero primary-game tokens or nondeterminism', () => {
  assert.equal(ANVIL_ENGINE_VERSION, '1.0.0');
  assert.equal(ANVIL2D_16_SYSTEMS_MAP.length, 16);

  const files = [
    ...listMjsFiles('src/engine'),
    ...listMjsFiles('src/games/secret_galaga'),
  ];
  assert.ok(files.length >= 4, 'Expected engine + second-game modules on disk');

  for (const file of files) {
    const content = fs.readFileSync(file, 'utf8');
    for (const pat of FORBIDDEN_BLEED_PATTERNS) {
      assert.equal(pat.test(content), false, `Boundary breach in ${file}: matched ${pat}`);
    }
  }
});

test('Data-only boss registration & malformed-definition fuzz rejection work without engine edits', () => {
  const reg = createDefinitionRegistry({
    schemaVersion: 1,
    itemPolicy: { allowedRarities: ['Common', 'Relic'], bannedTraits: ['cursed_legacy'] },
  });

  const valid = reg.registerActor({
    actorId: 'ember_moth',
    projectiles: { cindermoth_needle: { damage: 14 } },
    projectileDesignSheets: {
      cindermoth_needle: {
        origin: 'Forewing brass lantern nozzle',
        formation: 'Alternating 5-needle crescent',
        material: 'Spun ember-quartz filament',
        travel: 'Gentle sinusoidal glide outward',
        contact: 'Brittle crackle spark burst',
        result: 'Leaves brief glowing soot drift',
      },
    },
    weaponMetadata: {
      grip: [12, 18],
      tip: [48, 12],
      edgeDirection: 'forward',
      swingPivot: [14, 20],
      bladeLeads: true,
      commitFrame: 7,
      ewMirrorCheck: true,
    },
  });
  assert.equal(valid.ok, true);
  assert.equal(reg.getActor('ember_moth').schemaVersion, 1);

  const malformed = [
    null,
    {},
    { actorId: 'bad1', projectiles: { orb: {} }, projectileDesignSheets: {} },
    { actorId: 'bad2', projectiles: { bullet: {} }, projectileDesignSheets: { bullet: { origin: 'hand' } } },
    { actorId: 'bad3', weaponMetadata: { grip: [0, 0] } },
  ];
  for (const bad of malformed) {
    assert.equal(reg.registerActor(bad).ok, false);
  }
  assert.equal(reg.registerItem({ id: 'x', name: 'X', rarity: 'Relic', traits: ['cursed_legacy'] }).ok, false);
  assert.equal(reg.registerItem({ id: 'y', name: 'Y', rarity: 'Common', traits: [] }).ok, true);
});

test('Single-source AttackFrameContract stays frozen & PackBudgetTracker enforces LRU eviction', () => {
  const c = createAttackFrameContract({
    id: 'swept_arc_01',
    commitFrame: 8,
    activeStartFrame: 8,
    activeEndFrame: 12,
    totalFrames: 20,
    shape: { kind: 'ring_arc', innerRadius: 40, outerRadius: 96, halfAngle: 0.6 },
  });
  assert.equal(Object.isFrozen(c), true);
  assert.equal(Object.isFrozen(c.shape), true);
  assert.equal(c.telegraph.outerRadius, c.shape.outerRadius);
  assert.equal(c.activeStartFrame, c.commitFrame);

  const tracker = createPackBudgetTracker(3);
  assert.deepEqual(tracker.markUsed('pack_a'), []);
  assert.deepEqual(tracker.markUsed('pack_b'), []);
  assert.deepEqual(tracker.markUsed('pack_c'), []);
  assert.deepEqual(tracker.markUsed('pack_d'), ['pack_a']);
  assert.equal(tracker.snapshot().count, 3);
  assert.equal(tracker.snapshot().evictions, 1);
});

test('Second-Game Proof: Secret Starfield Arcade runs deterministically on Anvil2D with replay verification', () => {
  const run = (seed) => {
    const st = createStarfieldArcadeState(seed);
    for (let t = 0; t < 300; t++) {
      const inp = {
        left: t % 80 < 40,
        right: t % 80 >= 40,
        fire: t % 15 === 0,
      };
      stepStarfieldArcadeFrame(st, inp);
      if (t % 60 === 0) st.replay.recordHash(st.tick, computeStarfieldArcadeHash(st));
    }
    return { hash: computeStarfieldArcadeHash(st), score: st.score, replay: st.replay.exportReplay(), tick: st.tick };
  };

  const a = run(1981);
  const b = run(1981);
  assert.equal(a.tick, 300);
  assert.equal(a.hash, b.hash, 'Identical seeds must produce bit-identical Game #2 hashes');
  assert.ok(a.score > 0, 'Player cannon must score hits against formation raiders');

  const player = createReplayPlayer(a.replay, 'ANVIL2D_REPLAY_V1');
  assert.equal(player.verifyCheckpoint(61, a.replay.checkpoints[1].hash).ok, true);
  assert.equal(player.verifyCheckpoint(61, '00000000').ok, false);
});
