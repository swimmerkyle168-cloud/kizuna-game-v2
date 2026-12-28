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

export {
  TIMELINE_STATES,
  TIMELINE_EASINGS,
  evalEasing,
  sampleNumericTrack,
  sampleDiscreteTrack,
  createTimelineRunner,
  loadTimelineClip,
  seekTimeline,
  skipTimelineToHandoff,
  evaluateTimelineAt,
  stepTimeline,
} from './timeline_sequencer.mjs';

export {
  ECA_EVENTS,
  ECA_CONDITIONS,
  ECA_ACTIONS,
  createEcaTriggerVm,
  setStoryFlag,
  getStoryFlag,
  registerEcaTrigger,
  registerInteractZone,
  evaluateEcaCondition,
  dispatchEcaEvent,
  stepEcaZones,
  exportEcaBlackboard,
  importEcaBlackboard,
} from './eca_trigger_vm.mjs';

export {
  STREAM_PRIORITY,
  createStreamingScheduler,
  enqueueStreamTask,
  cancelStreamTag,
  getPendingStreamCount,
  stepStreamingBudget,
} from './streaming_scheduler.mjs';

export {
  LIGHT_GLYPH_RAMP,
  LIGHT_ARCHETYPES,
  getLightArchetype,
  createAsciiLightSolver,
  beginLightFrame,
  setCellNormal,
  stampOccluderRect,
  stampOccluderEllipse,
  traceShadowRay,
  submitLightSource,
  submitArchetypeLight,
  sampleCellLight,
  sampleLightGlyphDensity,
} from './ascii_light_solver.mjs';

export {
  MOD_STATE_FLAGS,
  MOD_HOOKS,
  createModifierPool,
  registerModifierDef,
  applyModifier,
  removeModifier,
  clearOwnerModifiers,
  stepModifierPool,
  evaluateOwnerModifiers,
  hasModifierState,
  dispatchModifierTakeDamage,
  computeModifierPoolHash,
} from './modifier_stack.mjs';

export {
  ABILITY_TAGS,
  EFFECT_NODE_TYPES,
  buildTagMask,
  computeTaggedAbilityStats,
  createEffectRuntime,
  executeEffectNode,
  stepEffectRuntime,
} from './tag_effect_tree.mjs';

export {
  TRANSFORM_SOCKET_KIND,
  createTransformGraph,
  resetTransformGraph,
  addTransformNode,
  setLocalTransform,
  setLocalPosition,
  setLocalYaw,
  updateWorldTransforms,
  getWorldTransform,
} from './transform_graph.mjs';
