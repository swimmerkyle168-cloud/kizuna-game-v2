/**
 * Anvil2D v1.0.0 — Public Engine API Barrel
 * Clean-room reusable 2.5D dense-ASCII action engine.
 */

export {
  ANVIL_ENGINE_VERSION,
  ANVIL_BUDGET_MS,
  ABILITY_PRIMITIVES,
  createDeterministicStream,
  createSeededRngStreams,
  createEngineClock,
  createFrameProfiler,
  createObjectPool,
  createReplayRecorder,
  createReplayPlayer,
  createEntityWorld,
  createSpatialHashGrid,
  validateAbilityDefinition,
  createAbilityCaster,
  beginAbilityCast,
  interruptAbilityCast,
  stepAbilityCaster,
  hashStringFnv1a,
} from './anvil2d_core.mjs';

export {
  PROJECTILE_6_BEATS,
  WEAPON_7_POINTS,
  createAttackFrameContract,
  validateProjectile6Beat,
  validateWeaponMetadata7Pt,
  validateActorPackDefinition,
  validateItemDefinitionWithPolicy,
  createDefinitionRegistry,
  createPackBudgetTracker,
  ANVIL2D_16_SYSTEMS_MAP,
} from './anvil2d_contracts.mjs';

export {
  createCellGridRenderer,
  createSoaProjectilePool,
  createSoaParticlePool,
  cookFlatIdTable,
  createMonomorphicShapeVerifier,
  encodeRleString,
  decodeRleString,
  computeDeltaSnapshot,
  applyDeltaSnapshot,
} from './lean_primitives.mjs';
