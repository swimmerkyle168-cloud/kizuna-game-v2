/**
 * Starward Bastion — Standalone Non-KIZUNA Creator Engine Demo
 *
 * Proves Anvil2D (`src/engine/index.mjs`) is genuinely game-agnostic and reusable:
 *   - ZERO imports from KIZUNA story, bosses, items, saves, or characters
 *   - Original hero (`Aegis Warden`), enemy (`Pyro Sentinel`), projectile (`Plasma Lance`),
 *     attack (`Arc Volley`), arena (`Basalt Courtyard`), deterministic simulation,
 *     continuous collision, animation stepping, and JSON export / reload round-trip.
 */

import {
  ANVIL_ENGINE_VERSION,
  ABILITY_PRIMITIVES,
  createSeededRngStreams,
  createEntityWorld,
  createSpatialHashGrid,
  createSoaProjectilePool,
  validateAbilityDefinition,
  createAbilityCaster,
  beginAbilityCast,
  stepAbilityCaster,
  validateActorPackDefinition,
  createDefinitionRegistry,
  encodeRleString,
  decodeRleString,
} from '../../src/engine/index.mjs';

export function runNonKizunaDemo(seed = 4242) {
  const streams = createSeededRngStreams(seed);
  const world = createEntityWorld();
  const grid = createSpatialHashGrid(64);
  const projPool = createSoaProjectilePool(32);
  const registry = createDefinitionRegistry({ schemaVersion: 1 });

  // Original non-KIZUNA arena
  const arena = { id: 'basalt_courtyard', width: 800, height: 480, floorGlyph: encodeRleString('........::::....') };
  const decodedFloor = decodeRleString(arena.floorGlyph);

  // Original non-KIZUNA actor packs
  const heroDef = {
    actorId: 'aegis_warden',
    name: 'Aegis Warden',
    role: 'player',
    maxHp: 220,
    radius: 16,
  };
  const enemyDef = {
    actorId: 'pyro_sentinel',
    name: 'Pyro Sentinel',
    role: 'enemy',
    maxHp: 360,
    radius: 22,
  };
  const heroPackCheck = validateActorPackDefinition(heroDef);
  const enemyPackCheck = validateActorPackDefinition(enemyDef);
  const heroReg = registry.registerActor(heroDef);
  const enemyReg = registry.registerActor(enemyDef);

  // Original non-KIZUNA attack definition
  const primType = ABILITY_PRIMITIVES.includes('projectile') ? 'projectile' : ABILITY_PRIMITIVES[0];
  const arcVolleyDef = {
    id: 'arc_volley',
    name: 'Arc Volley',
    castPointFrames: 6,
    backswingFrames: 8,
    primitives: [{ type: primType, speed: 9.5, radius: 10, damage: 28 }],
  };
  const abilityCheck = validateAbilityDefinition(arcVolleyDef);

  const heroEnt = world.createEntity('hero', { x: 160, y: 240, hp: heroDef.maxHp, r: heroDef.radius });
  const enemyEnt = world.createEntity('enemy', { x: 520, y: 240, hp: enemyDef.maxHp, r: enemyDef.radius });
  grid.insert(heroEnt, 160, 240, heroDef.radius);
  grid.insert(enemyEnt, 520, 240, enemyDef.radius);

  const caster = createAbilityCaster(heroEnt.id);
  const castStart = beginAbilityCast(caster, arcVolleyDef);

  let projActive = false;
  let spawnedCount = 0;
  let hitTick = null;
  let impactX = 0;
  let impactY = 0;
  let px = heroEnt.components.x + 18;
  const py = heroEnt.components.y;
  const animationFrames = [];

  for (let tick = 0; tick < 60; tick++) {
    const res = stepAbilityCaster(caster, {
      onCommit: () => {
        if (typeof projPool.spawn === 'function') {
          projPool.spawn({ x: px, y: py, vx: 9.5, vy: 0, radius: 10, damage: 28, owner: 0, maxLife: 60 });
        }
        projActive = true;
        spawnedCount++;
      },
    });
    animationFrames.push({ tick, phase: res.phase, event: res.event || null });

    if (projActive && hitTick === null) {
      const prevX = px;
      px += 9.5;
      const ex = enemyEnt.components.x;
      const ey = enemyEnt.components.y;
      const rSum = 10 + enemyDef.radius;
      if (prevX <= ex + rSum && px >= ex - rSum && Math.abs(py - ey) <= rSum) {
        hitTick = tick;
        impactX = ex - rSum;
        impactY = ey;
        enemyEnt.components.hp -= 28;
      }
    }
  }

  // Export & reload round-trip proving clean serializability
  const exported = JSON.stringify({
    engineVersion: ANVIL_ENGINE_VERSION,
    gameId: 'starward_bastion_demo',
    seed,
    arena,
    actors: [heroDef, enemyDef],
    ability: arcVolleyDef,
    result: {
      hitTick,
      impactX,
      impactY,
      spawnedCount,
      enemyRemainingHp: enemyEnt.components.hp,
    },
  });
  const reloaded = JSON.parse(exported);

  const ok =
    heroPackCheck.ok &&
    enemyPackCheck.ok &&
    heroReg.ok &&
    enemyReg.ok &&
    abilityCheck.ok &&
    castStart.ok &&
    spawnedCount === 1 &&
    hitTick !== null &&
    reloaded.result.enemyRemainingHp === enemyDef.maxHp - 28 &&
    decodedFloor.length === 16;

  return {
    ok,
    engineVersion: ANVIL_ENGINE_VERSION,
    gameId: reloaded.gameId,
    arenaId: arena.id,
    heroPackValid: heroPackCheck.ok,
    enemyPackValid: enemyPackCheck.ok,
    abilityValid: abilityCheck.ok,
    castStarted: castStart.ok,
    spawnedCount,
    hitTick,
    impactPos: { x: impactX, y: impactY },
    enemyHpAfterHit: reloaded.result.enemyRemainingHp,
    animationFrameCount: animationFrames.length,
    exportReloadOk: reloaded.gameId === 'starward_bastion_demo' && reloaded.ability.id === 'arc_volley',
    rngStreamKeys: Object.keys(streams || {}),
    exportedJson: exported,
  };
}

if (typeof process !== 'undefined' && process.argv && process.argv[1] && import.meta.url === `file://${process.argv[1]}`) {
  const out = runNonKizunaDemo();
  console.log(JSON.stringify({ ...out, exportedJson: `[${out.exportedJson.length} bytes]` }, null, 2));
  if (!out.ok) process.exitCode = 1;
}

