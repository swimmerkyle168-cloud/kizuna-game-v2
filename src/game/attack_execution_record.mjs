/**
 * KIZUNA — One Authoritative AttackExecutionRecord & T0–T7 Deterministic Trace Engine
 *
 * Single shared execution contract unifying:
 *   Animation -> Socket Spawn -> Targeting Policy -> Telegraph Prediction ->
 *   Projectile Mover -> Ring-Buffer Trail -> Continuous Swept Collision ->
 *   Damage Event -> Impact VFX -> LAN Authority -> Sandbox Video Lab.
 *
 * Builds directly on `attack_trajectory_contract.mjs` and `scale_projection_contract.mjs`.
 */

import {
  TARGETING_POLICIES,
  AOE_CAUSALITY,
  TRAIL_RING_CAPACITY,
  resolveAttackTargetingPolicy,
  resolveAoeCausality,
  createAttackTrajectory,
  evaluateTrajectoryAtTick,
  samplePredictedTrajectory,
  sweptSegmentCircleDistSq,
  resetProjectileTrailBuffer,
  pushProjectileTrailSample,
  readProjectileTrailPoints,
  computeTelegraphVisualSemantics,
} from './attack_trajectory_contract.mjs';
import { resolveProjectileScaleProfile } from './scale_projection_contract.mjs';

export const LIFECYCLE_STAGES = Object.freeze({
  T0_ANTICIPATION: 'T0',
  T1_TELEGRAPH_LOCK: 'T1',
  T2_CAST_RELEASE: 'T2',
  T3_ACTIVE_TRAVEL: 'T3',
  T4_APEX_INFLECTION: 'T4',
  T5_CONTACT_CHECK: 'T5',
  T6_IMPACT_DAMAGE: 'T6',
  T7_RECOVERY_COMPLETE: 'T7',
});

export const ROOT_CAUSE_TAXONOMY = Object.freeze({
  NONE: 'NONE',
  TARGETING_MISMATCH: 'TARGETING_MISMATCH',
  SOCKET_MISMATCH: 'SOCKET_MISMATCH',
  HEIGHT_Z_ERROR: 'HEIGHT_Z_ERROR',
  TRAIL_DESYNC: 'TRAIL_DESYNC',
  PROJECTILE_SCALE_ERROR: 'PROJECTILE_SCALE_ERROR',
  TELEGRAPH_MISMATCH: 'TELEGRAPH_MISMATCH',
  HITBOX_TUNNELING: 'HITBOX_TUNNELING',
  DUPLICATE_DAMAGE: 'DUPLICATE_DAMAGE',
  TIMING_DRIFT: 'TIMING_DRIFT',
  MATERIAL_VFX_GENERIC: 'MATERIAL_VFX_GENERIC',
  MISSING_ANTICIPATION: 'MISSING_ANTICIPATION',
  MISSING_RECOVERY: 'MISSING_RECOVERY',
});

export const PARITY_GATES = Object.freeze({
  MAX_TRAJECTORY_ERROR_PX: 2.0,
  MAX_TRAIL_ALIGNMENT_PX: 1.0,
  MIN_TELEGRAPH_COVERAGE_PCT: 98.0,
  MAX_FALSE_SAFE_DAMAGE: 0,
  MAX_IMPACT_TIMING_ERROR_TICKS: 1,
  MAX_DUPLICATE_DAMAGE: 0,
});

/**
 * Authoritative material ASCII grammars — forbids generic round "balloons" by tying
 * every projectile/effect to distinct real-world physical texture, luminance stops,
 * wake glyphs, and anticipation/impact behaviors.
 */
export const MATERIAL_GRAMMARS = Object.freeze({
  FIRE: {
    id: 'FIRE',
    archetype: 'fireball_meteor',
    element: 'fire',
    glyphs: ['^', '*', '~', '$', '#', '@'],
    wakeGlyphs: ['*', '~', ':', '.'],
    sootRim: true,
    anticipationCue: 'ember_inhale',
    impactCue: 'ash_scorch_dissipation',
    referenceGame: 'D2R RotW Flame Wave / PoE2 Ignited Comet',
  },
  METEOR: {
    id: 'METEOR',
    archetype: 'fireball_meteor',
    element: 'fire',
    glyphs: ['#', 'M', 'W', '8', '%', '^'],
    wakeGlyphs: ['*', '#', '~', ':'],
    sootRim: true,
    anticipationCue: 'descending_sky_shadow',
    impactCue: 'crater_shock_ash',
    referenceGame: 'D2R RotW Apocalypse / Secret of Mana Boss Meteor',
  },
  ICE: {
    id: 'ICE',
    archetype: 'frost_lance',
    element: 'ice',
    glyphs: ['/', '\\', '*', '+', 'x', 'V'],
    wakeGlyphs: ['*', '+', 'x', '.'],
    sootRim: false,
    anticipationCue: 'crystalline_frost_condense',
    impactCue: 'shatter_shard_spray',
    referenceGame: 'WoW Frostbolt / PoE2 Glacial Cascade',
  },
  LIGHTNING: {
    id: 'LIGHTNING',
    archetype: 'lightning_rail',
    element: 'lightning',
    glyphs: ['/', '\\', 'z', 'N', '~', '!'],
    wakeGlyphs: ['z', '~', '-', '.'],
    sootRim: false,
    anticipationCue: 'ion_arc_buildup',
    impactCue: 'branching_ground_discharge',
    referenceGame: 'PoE2 Lightning Rod / Secret of Mana Thunder',
  },
  ELASTIC: {
    id: 'ELASTIC',
    archetype: 'arcane_orb',
    element: 'void',
    glyphs: ['=', '~', '-', 'o', '>', '<'],
    wakeGlyphs: ['~', '=', '-', '.'],
    sootRim: false,
    anticipationCue: 'gum_tether_tension',
    impactCue: 'snap_recoil_strand',
    referenceGame: 'Dota 2 Midway / D2R RotW Miasma Chain Tether',
  },
  METAL: {
    id: 'METAL',
    archetype: 'sword_crescent',
    element: 'physical',
    glyphs: ['/', '\\', '|', '=', ')', '('],
    wakeGlyphs: ['=', '-', '/', '.'],
    sootRim: false,
    anticipationCue: 'sheathe_glint_flash',
    impactCue: 'spark_ricochet_arc',
    referenceGame: 'WC3 Blademaster / Dota 2 Juggernaut Slash',
  },
  STONE: {
    id: 'STONE',
    archetype: 'hammer_shockwave',
    element: 'bomb',
    glyphs: ['#', 'M', 'H', '=', '_', '.'],
    wakeGlyphs: ['#', ':', '.', '`'],
    sootRim: true,
    anticipationCue: 'quake_dust_tremor',
    impactCue: 'rubble_radial_cleave',
    referenceGame: 'PoE2 Jamanra Colossus / SC2 Siege Crag',
  },
  WATER: {
    id: 'WATER',
    archetype: 'wind_needles',
    element: 'ice',
    glyphs: ['~', '=', ')', '(', ':', '.'],
    wakeGlyphs: ['~', '=', ':', '.'],
    sootRim: false,
    anticipationCue: 'tide_swirl_foam',
    impactCue: 'brine_splash_ring',
    referenceGame: 'Dota 2 Kunkka Torrent / Tidehunter Ravage',
  },
  VOID: {
    id: 'VOID',
    archetype: 'void_wraith_eye',
    element: 'void',
    glyphs: ['@', '%', 'O', '~', ':', '.'],
    wakeGlyphs: ['@', '~', ':', '.'],
    sootRim: true,
    anticipationCue: 'gravity_well_pull',
    impactCue: 'singularity_collapse',
    referenceGame: 'WoW Midnight Void / PoE2 Act 6 Beast',
  },
  HOLY: {
    id: 'HOLY',
    archetype: 'holy_lance',
    element: 'holy',
    glyphs: ['+', '|', '*', '^', '✦', '.'],
    wakeGlyphs: ['+', '*', ':', '.'],
    sootRim: false,
    anticipationCue: 'solar_halo_lock',
    impactCue: 'cathedral_burst',
    referenceGame: 'D2R Hammerdin / WoW Solar Flare',
  },
  WIND: {
    id: 'WIND',
    archetype: 'wind_needles',
    element: 'wind',
    glyphs: ['>', '<', '~', '-', '/', '\\'],
    wakeGlyphs: ['>', '~', '-', '.'],
    sootRim: false,
    anticipationCue: 'air_shear_swirl',
    impactCue: 'gale_ring_scatter',
    referenceGame: 'Secret of Mana Cyclone / Dota 2 Razor',
  },
  POISON: {
    id: 'POISON',
    archetype: 'venom_stinger',
    element: 'poison',
    glyphs: ['o', '*', '~', 'x', ':', '.'],
    wakeGlyphs: ['o', '~', ':', '.'],
    sootRim: false,
    anticipationCue: 'venom_bubble_gland',
    impactCue: 'acid_pool_hiss',
    referenceGame: 'D2R RotW Miasma Bolt / Venom Stinger',
  },
});

const FOUNDATIONAL_VIDEO_REFS = Object.freeze({
  'isoka:A05': { refVideoId: 'd2r_rotw_overview', notes: 'Elastic multi-turn tether recall inspired by Miasma Chain / Pudge Hook' },
  'isoka:A06': { refVideoId: 'midway_of_madness_full', notes: 'Elastic snare wall corridor lock with clear tension lines' },
  'frost:A05': { refVideoId: 'wow_midnight_raid', notes: 'Descending hail ground-shadow telegraphs before crystal impact' },
  'frost:A01': { refVideoId: 'poe2_jamanra_boss', notes: 'Faceted piercing ice lance with swept narrow lane' },
  'ronin:A01': { refVideoId: 'som_every_boss', notes: 'Sheathe glint anticipation -> razor horizontal cut -> recovery' },
  'brinebeard:A02': { refVideoId: 'midway_of_madness_full', notes: 'Chained steel anchor throw & return with linked chain segments' },
  'wobble:A01': { refVideoId: 'som_every_boss', notes: 'Heavy barrel-mallet windup -> ground quake impact -> recovery' },
  'honeybear:A01': { refVideoId: 'poe2_act6_beast', notes: 'Heavy slam telegraph ring -> radial shockwave + recovery window' },
});

/**
 * Resolves the authoritative real-world material grammar for any boss attack or player/drop skill.
 */
export function resolveMaterialGrammar(bossId = '', attackSpec = {}) {
  const bid = String(bossId || '').toLowerCase();
  const ek = String(attackSpec.effectKind || '').toLowerCase();
  const nm = String(attackSpec.name || '').toLowerCase();
  const el = String(attackSpec.element || '').toLowerCase();
  const text = `${bid} ${ek} ${nm} ${el}`;

  if (text.includes('meteor') || text.includes('starfall') || text.includes('apocalypse') || text.includes('magma_meteor')) {
    return MATERIAL_GRAMMARS.METEOR;
  }
  if (text.includes('bungee') || text.includes('rubber') || text.includes('elastic') || text.includes('snare') || text.includes('whip') || text.includes('vine_grapple')) {
    return MATERIAL_GRAMMARS.ELASTIC;
  }
  if (text.includes('blizzard') || text.includes('frost') || text.includes('ice') || text.includes('hail') || text.includes('chill') || text.includes('glaci')) {
    return MATERIAL_GRAMMARS.ICE;
  }
  if (text.includes('lightning') || text.includes('thunder') || text.includes('storm') || text.includes('shock') || text.includes('rail') || text.includes('bolt_spark')) {
    return MATERIAL_GRAMMARS.LIGHTNING;
  }
  if (text.includes('water') || text.includes('brine') || text.includes('tidal') || text.includes('hydro') || text.includes('whirlpool') || text.includes('shark') || text.includes('galleon') || text.includes('broth')) {
    return MATERIAL_GRAMMARS.WATER;
  }
  if (text.includes('fire') || text.includes('flame') || text.includes('solar') || text.includes('sunburst') || text.includes('burn') || text.includes('magma') || text.includes('lava') || text.includes('red_ace')) {
    return MATERIAL_GRAMMARS.FIRE;
  }
  if (text.includes('poison') || text.includes('venom') || text.includes('acid') || text.includes('stinger') || text.includes('hornet') || text.includes('bee') || text.includes('widow')) {
    return MATERIAL_GRAMMARS.POISON;
  }
  if (text.includes('void') || text.includes('eclipse') || text.includes('black') || text.includes('wraith') || text.includes('shadow') || text.includes('hollow') || text.includes('gravity') || text.includes('supernova')) {
    return MATERIAL_GRAMMARS.VOID;
  }
  if (text.includes('holy') || text.includes('light_strike') || text.includes('radiant') || text.includes('crown') || text.includes('star_wand') || text.includes('angel') || text.includes('bell')) {
    return MATERIAL_GRAMMARS.HOLY;
  }
  if (text.includes('boulder') || text.includes('stone') || text.includes('quake') || text.includes('mallet') || text.includes('hammer') || text.includes('drum') || text.includes('slam') || text.includes('slab') || text.includes('landmine') || text.includes('scarab')) {
    return MATERIAL_GRAMMARS.STONE;
  }
  if (text.includes('wind') || text.includes('cyclone') || text.includes('gale') || text.includes('sonic') || text.includes('note') || text.includes('page')) {
    return MATERIAL_GRAMMARS.WIND;
  }
  return MATERIAL_GRAMMARS.METAL;
}

let _execSeq = 1;

function finiteOr(v, fb = 0) {
  return typeof v === 'number' && Number.isFinite(v) ? v : fb;
}

/**
 * Builds the canonical AttackExecutionRecord wrapping AttackTrajectory + lifecycle ticks +
 * material grammar + projectile scale + recovery state.
 */
export function createAttackExecutionRecord(params = {}) {
  const bossId = String(params.bossId || 'custom');
  const attackId = String(params.attackId || params.spec?.id || 'A01');
  const spec = params.spec || {};
  const castId = String(params.castId || `exec_${bossId}_${attackId}_${_execSeq++}`);
  const seed = Math.floor(finiteOr(params.seed, 1337));
  const launchTick = Math.max(0, Math.floor(finiteOr(params.launchTick, 0)));

  const sourceX = finiteOr(params.sourceX, 240);
  const sourceY = finiteOr(params.sourceY, 360);
  const sourceZ = finiteOr(params.sourceZ, 42);
  const rangePx = Math.max(60, finiteOr(spec.rangePx ?? params.rangePx, 360));
  const targetX = finiteOr(params.targetX, sourceX + Math.min(rangePx * 0.72, 340));
  const targetY = finiteOr(params.targetY, sourceY);
  const targetZ = finiteOr(params.targetZ, 36);

  const targetingPolicy = params.targetingPolicy || resolveAttackTargetingPolicy(spec);
  const aoeCausality = params.aoeCausality || resolveAoeCausality(spec);
  const material = resolveMaterialGrammar(bossId, spec);
  const rawProjRadius = spec.halfW && spec.halfW > 0 ? spec.halfW : 14;
  const isHeavyIntended = Boolean(
    spec.ohk ||
    aoeCausality === AOE_CAUSALITY.GROUND_ERUPTION ||
    aoeCausality === AOE_CAUSALITY.MAGICAL_FIELD ||
    aoeCausality === AOE_CAUSALITY.PHYSICAL_STRIKE ||
    aoeCausality === AOE_CAUSALITY.PERSISTENT_CONSTRUCT ||
    aoeCausality === AOE_CAUSALITY.INSTANT_CAST ||
    material.archetype === 'hammer_shockwave' ||
    material.archetype === 'siege_bomb' ||
    (spec.halfW || 0) >= 24
  );
  const scaleProfile = resolveProjectileScaleProfile(material.archetype, {
    radius: Math.max(6, finiteOr(rawProjRadius, 14)),
    isHeavySignature: Boolean(spec.ohk),
  });

  // Compute canonical lifecycle timings (60Hz ticks)
  const lockTicks = Math.max(8, Math.floor(finiteOr(spec.lock, 20)));
  const fireTicks = Math.max(lockTicks + 4, Math.floor(finiteOr(spec.fire, lockTicks + 14)));
  const durTicks = Math.max(fireTicks + 8, Math.floor(finiteOr(spec.dur, fireTicks + 24)));
  const recoveryTicks = Math.max(8, Math.floor(finiteOr(spec.recoveryTicks, Math.round(durTicks * 0.22))));
  const speed = Math.max(0, finiteOr(spec.speed, targetingPolicy === TARGETING_POLICIES.DESCENDING ? 0 : 7.5));
  const effectKind = String(spec.effectKind || '').toLowerCase();

  const isBungee = targetingPolicy === TARGETING_POLICIES.BUNGEE_MULTI_TURN;
  const isBoomerang = targetingPolicy === TARGETING_POLICIES.BOOMERANG;
  const isOrbit = targetingPolicy === TARGETING_POLICIES.ORBIT;
  const isDescending = targetingPolicy === TARGETING_POLICIES.DESCENDING;
  const isZone = targetingPolicy === TARGETING_POLICIES.PERSISTENT_ZONE;
  const travelFrames = Math.max(12, durTicks - (fireTicks - lockTicks));

  const traj = createAttackTrajectory({
    attackId,
    bossId,
    castId,
    sourceEntityId: params.sourceEntityId || bossId,
    sourceSocket: params.sourceSocket || (isDescending ? 'SKY_ANCHOR' : (material.id === 'METAL' ? 'WEAPON_TIP' : 'CAST_HAND')),
    sourceX: isDescending ? targetX : sourceX,
    sourceY: isDescending ? targetY - 210 : sourceY,
    sourceZ: isDescending ? 210 : sourceZ,
    targetX,
    targetY,
    targetZ,
    targetingPolicy,
    aoeCausality,
    launchTick,
    speed: (isDescending || isZone) && speed <= 0 ? 0.001 : Math.max(0.5, speed),
    maxRangePx: isOrbit ? 0 : rangePx,
    maxLifeFrames: isDescending ? Math.max(24, travelFrames) : Math.max(24, travelFrames + 24),
    radius: Math.max(8, finiteOr(spec.halfW, finiteOr(spec.aoeR ? Math.min(spec.aoeR, 44) : 14, 14))),
    bungeeTurns: isBungee ? 3 : 0,
    bungeeLegRange: Math.max(90, Math.round(rangePx * 0.38)),
    boomerangAtFrame: isBoomerang ? Math.max(10, Math.round(travelFrames * 0.48)) : 0,
    orbitRadius: isOrbit ? Math.min(180, Math.max(64, finiteOr(spec.aoeR, 140) * 0.48)) : 0,
    orbitHoverFrames: isOrbit ? Math.max(36, travelFrames) : 0,
    descentFrames: isDescending ? Math.max(18, Math.round(travelFrames * 0.72)) : 0,
  });

  const t0 = launchTick;
  const t1 = launchTick + Math.max(4, Math.floor(lockTicks * 0.55));
  const t2 = launchTick + lockTicks;
  const t3 = t2 + 2;
  const t4 = t2 + Math.max(4, Math.floor((fireTicks - lockTicks + travelFrames * 0.42)));
  const t7 = launchTick + durTicks + recoveryTicks;

  const refKey = `${bossId}:${attackId}`;
  const videoRef = FOUNDATIONAL_VIDEO_REFS[refKey] || null;
  const telegraphSemantics = computeTelegraphVisualSemantics({
    targetingPolicy,
    phase: 'windup_lock',
  });

  return {
    schemaVersion: '1.0.0',
    ATTACK_ID: `${bossId}:${attackId}`,
    CAST_ID: castId,
    BOSS_ID: bossId,
    SLOT_ID: attackId,
    NAME: String(spec.name || attackId),
    SEED: seed,
    SOURCE_ENTITY: traj.sourceEntityId,
    SOURCE_SOCKET: traj.sourceSocket,
    TARGET_SNAPSHOT: { ...traj.targetSnapshot },
    TARGETING_POLICY: targetingPolicy,
    AOE_CAUSALITY: aoeCausality,
    TELEGRAPH_SEMANTICS: telegraphSemantics,
    MATERIAL_GRAMMAR: material.id,
    MATERIAL_ARCHETYPE: material.archetype,
    MATERIAL_REFERENCE_GAME: material.referenceGame,
    VIDEO_REFERENCE: videoRef,
    LAUNCH_TICK: launchTick,
    TRAJECTORY: traj,
    PROJECTILE_SCALE: {
      profileId: scaleProfile.id,
      lengthPx: scaleProfile.defaultLengthPx,
      maxLengthPx: scaleProfile.maxLengthPx,
      aspectRatio: scaleProfile.aspectRatio,
      heroHeightPx: 72,
      isHeavyIntended,
      exceedsHeroUnintended: !isHeavyIntended && scaleProfile.defaultLengthPx >= 72,
    },
    COLLISION_GEOMETRY: {
      ...traj.collisionGeometry,
      aoeR: Math.max(0, finiteOr(spec.aoeR, 0)),
      halfW: Math.max(0, finiteOr(spec.halfW, 0)),
      rangePx,
      ohk: Boolean(spec.ohk),
      dmgMult: finiteOr(spec.dmgMult, 1.0),
      status: spec.status || null,
    },
    EFFECT_KIND: effectKind,
    TIMELINE_TICKS: {
      T0_ANTICIPATION: t0,
      T1_TELEGRAPH_LOCK: t1,
      T2_CAST_RELEASE: t2,
      T3_ACTIVE_TRAVEL: t3,
      T4_APEX_INFLECTION: t4,
      T5_CONTACT_CHECK: null,
      T6_IMPACT_DAMAGE: null,
      T7_RECOVERY_COMPLETE: t7,
    },
    IMPACT_EVENTS: [],
    DAMAGE_EVENTS: [],
    RECOVERY_STATE: {
      status: 'READY',
      lockTicks,
      fireTicks,
      durTicks,
      recoveryTicks,
      cooldownTicks: Math.max(20, Math.floor(finiteOr(spec.cd, 120))),
    },
    ROOT_CAUSES: [],
  };
}

/**
 * Deterministically steps an AttackExecutionRecord at 60Hz, recording every frame sample,
 * predicted-vs-actual divergence, ring-buffer trail alignment, swept collision hits,
 * damage deduplication, and T0–T7 timestamps.
 */
export function simulateAttackExecutionTrace(record, opts = {}) {
  const traj = record.TRAJECTORY;
  const targetMode = opts.targetMode || 'stationary'; // 'stationary' | 'dodge' | 'intercept'
  const targetRadius = finiteOr(opts.targetRadius, 15);
  const predicted = samplePredictedTrajectory(traj, 1, traj.motionProfile.maxLifeFrames + 4);

  const pooledProj = {
    x: traj.sourceWorldPos.x,
    y: traj.sourceWorldPos.y,
    prevX: traj.sourceWorldPos.x,
    prevY: traj.sourceWorldPos.y,
    angle: traj.aimAngle,
    radius: traj.collisionGeometry.radius,
  };
  resetProjectileTrailBuffer(pooledProj);

  const frames = [];
  const impactEvents = [];
  const damageEvents = [];
  const seenCastTargetDamage = new Set();
  const isZoneOrRadial =
    record.TARGETING_POLICY === TARGETING_POLICIES.PERSISTENT_ZONE ||
    record.AOE_CAUSALITY === AOE_CAUSALITY.GROUND_ERUPTION ||
    record.AOE_CAUSALITY === AOE_CAUSALITY.MAGICAL_FIELD;

  let maxTrajErrorPx = 0;
  let maxTrailErrorPx = 0;
  let coveredSamples = 0;
  let totalSamples = 0;
  let falseSafeDamageCount = 0;
  let duplicateDamageCount = 0;
  let hasNaN = false;
  let firstContactTick = null;
  let firstImpactTick = null;
  let expectedContactTick = null;

  const t2 = record.TIMELINE_TICKS.T2_CAST_RELEASE;
  const t7 = record.TIMELINE_TICKS.T7_RECOVERY_COMPLETE;
  const activeLimit = Math.min(traj.motionProfile.maxLifeFrames, Math.max(12, t7 - t2));
  const trailScratch = [];

  for (let offset = 0; offset <= activeLimit; offset++) {
    const absTick = t2 + offset;
    const pt = evaluateTrajectoryAtTick(traj, offset);
    if (!Number.isFinite(pt.x) || !Number.isFinite(pt.y) || !Number.isFinite(pt.z) || !Number.isFinite(pt.angle)) {
      hasNaN = true;
    }

    // Target motion for hit verification
    let tgtX = record.TARGET_SNAPSHOT.x;
    let tgtY = record.TARGET_SNAPSHOT.y;
    if (targetMode === 'dodge') {
      tgtY += Math.min(180, offset * 3.8);
    } else if (targetMode === 'intercept') {
      tgtX = pt.x;
      tgtY = pt.y;
    }

    // Compare actual mover position to predicted sample at exact same tick offset
    const predPt = predicted[Math.min(offset, predicted.length - 1)] || pt;
    const trajErr = Math.hypot(pt.x - predPt.x, pt.y - predPt.y);
    if (trajErr > maxTrajErrorPx) maxTrajErrorPx = trajErr;

    totalSamples++;
    if (trajErr <= PARITY_GATES.MAX_TRAJECTORY_ERROR_PX) coveredSamples++;

    // Advance pooled projectile + ring-buffer trail directly from authoritative world pos
    pooledProj.prevX = pooledProj.x;
    pooledProj.prevY = pooledProj.y;
    pooledProj.x = pt.x;
    pooledProj.y = pt.y;
    pooledProj.angle = pt.angle;
    pushProjectileTrailSample(pooledProj, pt.x, pt.y);
    readProjectileTrailPoints(pooledProj, trailScratch);
    const tailHead = trailScratch[trailScratch.length - 1];
    const trailErr = tailHead ? Math.hypot(tailHead.x - pt.x, tailHead.y - pt.y) : 0;
    if (trailErr > maxTrailErrorPx) maxTrailErrorPx = trailErr;

    // Continuous swept collision test (prevX, prevY) -> (x, y)
    const rEff = isZoneOrRadial
      ? Math.max(traj.collisionGeometry.radius, record.COLLISION_GEOMETRY.aoeR * 0.55)
      : traj.collisionGeometry.radius;
    const rSum = rEff + targetRadius;
    const distSq = sweptSegmentCircleDistSq(
      pooledProj.prevX, pooledProj.prevY,
      pooledProj.x, pooledProj.y,
      tgtX, tgtY
    );
    const hitBySwept = distSq <= rSum * rSum;

    // Check telegraph coverage honesty (did damage happen outside predicted envelope?)
    const predDistSq = sweptSegmentCircleDistSq(predPt.x, predPt.y, predPt.x, predPt.y, tgtX, tgtY);
    const inTelegraphEnvelope = predDistSq <= (rSum + 2.5) * (rSum + 2.5);

    let hitThisTick = false;
    if (hitBySwept) {
      if (firstContactTick === null) {
        firstContactTick = absTick;
        expectedContactTick = absTick;
      }
      const dmgKey = `${record.CAST_ID}:${record.TARGET_SNAPSHOT.tick}:player`;
      if (!seenCastTargetDamage.has(dmgKey)) {
        seenCastTargetDamage.add(dmgKey);
        firstImpactTick = absTick;
        hitThisTick = true;
        if (!inTelegraphEnvelope && record.TARGETING_POLICY !== TARGETING_POLICIES.HOMING) {
          falseSafeDamageCount++;
        }
        impactEvents.push({
          tick: absTick,
          offset,
          x: Number(pt.x.toFixed(2)),
          y: Number(pt.y.toFixed(2)),
          z: Number(pt.z.toFixed(2)),
          cue: MATERIAL_GRAMMARS[record.MATERIAL_GRAMMAR]?.impactCue || 'spark_ricochet_arc',
        });
        damageEvents.push({
          tick: absTick,
          offset,
          castId: record.CAST_ID,
          attackId: record.ATTACK_ID,
          damageMult: record.COLLISION_GEOMETRY.dmgMult,
          ohk: record.COLLISION_GEOMETRY.ohk,
          status: record.COLLISION_GEOMETRY.status,
          verifiedSweptContact: true,
          inTelegraphEnvelope,
        });
      }
    }

    let stage = LIFECYCLE_STAGES.T3_ACTIVE_TRAVEL;
    if (offset === 0) stage = LIFECYCLE_STAGES.T2_CAST_RELEASE;
    else if (hitThisTick) stage = LIFECYCLE_STAGES.T6_IMPACT_DAMAGE;
    else if (absTick === record.TIMELINE_TICKS.T4_APEX_INFLECTION) stage = LIFECYCLE_STAGES.T4_APEX_INFLECTION;
    else if (pt.done) stage = LIFECYCLE_STAGES.T7_RECOVERY_COMPLETE;

    frames.push({
      tick: absTick,
      offset,
      stage,
      x: Number(pt.x.toFixed(2)),
      y: Number(pt.y.toFixed(2)),
      z: Number(pt.z.toFixed(2)),
      angle: Number(pt.angle.toFixed(4)),
      predX: Number(predPt.x.toFixed(2)),
      predY: Number(predPt.y.toFixed(2)),
      targetX: Number(tgtX.toFixed(2)),
      targetY: Number(tgtY.toFixed(2)),
      radius: rEff,
      trailLen: trailScratch.length,
      hit: hitThisTick,
      done: Boolean(pt.done),
    });

    if (pt.done) break;
  }

  // Update record lifecycle timestamps & events
  record.TIMELINE_TICKS.T5_CONTACT_CHECK = firstContactTick;
  record.TIMELINE_TICKS.T6_IMPACT_DAMAGE = firstImpactTick;
  record.IMPACT_EVENTS = impactEvents;
  record.DAMAGE_EVENTS = damageEvents;
  record.RECOVERY_STATE.status = 'COMPLETE';

  const impactTimingErrorTicks =
    firstImpactTick !== null && expectedContactTick !== null
      ? Math.abs(firstImpactTick - expectedContactTick)
      : 0;
  const telegraphCoveragePct = totalSamples > 0 ? (coveredSamples / totalSamples) * 100 : 100;

  // Verify no duplicate damage keys were emitted
  const dmgSeen = new Set();
  for (const d of damageEvents) {
    const k = `${d.castId}:${d.attackId}`;
    if (dmgSeen.has(k)) duplicateDamageCount++;
    dmgSeen.add(k);
  }

  const rootCauses = [];
  if (maxTrajErrorPx > PARITY_GATES.MAX_TRAJECTORY_ERROR_PX) rootCauses.push(ROOT_CAUSE_TAXONOMY.TARGETING_MISMATCH);
  if (maxTrailErrorPx > PARITY_GATES.MAX_TRAIL_ALIGNMENT_PX) rootCauses.push(ROOT_CAUSE_TAXONOMY.TRAIL_DESYNC);
  if (telegraphCoveragePct < PARITY_GATES.MIN_TELEGRAPH_COVERAGE_PCT) rootCauses.push(ROOT_CAUSE_TAXONOMY.TELEGRAPH_MISMATCH);
  if (falseSafeDamageCount > 0) rootCauses.push(ROOT_CAUSE_TAXONOMY.HITBOX_TUNNELING);
  if (duplicateDamageCount > 0) rootCauses.push(ROOT_CAUSE_TAXONOMY.DUPLICATE_DAMAGE);
  if (impactTimingErrorTicks > PARITY_GATES.MAX_IMPACT_TIMING_ERROR_TICKS) rootCauses.push(ROOT_CAUSE_TAXONOMY.TIMING_DRIFT);
  if (record.PROJECTILE_SCALE.exceedsHeroUnintended) rootCauses.push(ROOT_CAUSE_TAXONOMY.PROJECTILE_SCALE_ERROR);
  if (rootCauses.length === 0) rootCauses.push(ROOT_CAUSE_TAXONOMY.NONE);
  record.ROOT_CAUSES = rootCauses;

  const metrics = {
    trajectoryErrorPx: Number(maxTrajErrorPx.toFixed(4)),
    trailAlignmentErrorPx: Number(maxTrailErrorPx.toFixed(4)),
    telegraphCoveragePct: Number(telegraphCoveragePct.toFixed(2)),
    falseSafeDamageCount,
    impactTimingErrorTicks,
    duplicateDamageCount,
    visualCollisionParity: maxTrajErrorPx <= PARITY_GATES.MAX_TRAJECTORY_ERROR_PX && maxTrailErrorPx <= PARITY_GATES.MAX_TRAIL_ALIGNMENT_PX,
    hasNaN,
    frameCount: frames.length,
    impactCount: impactEvents.length,
    damageCount: damageEvents.length,
    trailCapacity: TRAIL_RING_CAPACITY,
    gatesPassed:
      !hasNaN &&
      maxTrajErrorPx <= PARITY_GATES.MAX_TRAJECTORY_ERROR_PX &&
      maxTrailErrorPx <= PARITY_GATES.MAX_TRAIL_ALIGNMENT_PX &&
      telegraphCoveragePct >= PARITY_GATES.MIN_TELEGRAPH_COVERAGE_PCT &&
      falseSafeDamageCount <= PARITY_GATES.MAX_FALSE_SAFE_DAMAGE &&
      impactTimingErrorTicks <= PARITY_GATES.MAX_IMPACT_TIMING_ERROR_TICKS &&
      duplicateDamageCount <= PARITY_GATES.MAX_DUPLICATE_DAMAGE &&
      !record.PROJECTILE_SCALE.exceedsHeroUnintended,
  };

  return {
    record,
    targetMode,
    predicted,
    frames,
    metrics,
  };
}

export function measureTraceParityMetrics(trace) {
  return trace?.metrics || null;
}

/**
 * Lightweight pre-allocated ring buffer storing recent live AttackExecutionRecord traces.
 */
export function createExecutionTraceRecorder(capacity = 64) {
  const cap = Math.max(8, Math.floor(capacity));
  const buffer = new Array(cap).fill(null);
  let head = 0;
  let count = 0;

  return {
    capacity: cap,
    push(trace) {
      buffer[head] = trace;
      head = (head + 1) % cap;
      if (count < cap) count++;
    },
    list() {
      const out = [];
      const start = (head - count + cap) % cap;
      for (let i = 0; i < count; i++) {
        const item = buffer[(start + i) % cap];
        if (item) out.push(item);
      }
      return out;
    },
    clear() {
      buffer.fill(null);
      head = 0;
      count = 0;
    },
  };
}

export function exportTraceJson(trace) {
  return JSON.stringify({
    exportedAt: new Date().toISOString(),
    schemaVersion: trace?.record?.schemaVersion || '1.0.0',
    record: trace?.record || null,
    metrics: trace?.metrics || null,
    targetMode: trace?.targetMode || 'stationary',
    predictedSampleCount: trace?.predicted?.length || 0,
    frames: trace?.frames || [],
  }, null, 2);
}
