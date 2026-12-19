/**
 * KIZUNA Thin Adapter over Anvil2D v1.0.0
 *
 * Expresses KIZUNA-specific policy (banned legacy traits, rarity tiers,
 * replay schema tag, and 16-system directory map) purely on top of the
 * standalone game-agnostic engine under src/engine/.
 */

import {
  ANVIL_ENGINE_VERSION,
  ANVIL_BUDGET_MS,
  ABILITY_PRIMITIVES,
  PROJECTILE_6_BEATS,
  WEAPON_7_POINTS,
  createDeterministicStream,
  createSeededRngStreams,
  createEngineClock,
  createFrameProfiler,
  createObjectPool,
  createReplayRecorder as createAnvilReplayRecorder,
  createReplayPlayer as createAnvilReplayPlayer,
  createEntityWorld,
  createSpatialHashGrid,
  validateAbilityDefinition,
  createAbilityCaster,
  beginAbilityCast,
  interruptAbilityCast,
  stepAbilityCaster,
  createAttackFrameContract,
  validateProjectile6Beat,
  validateWeaponMetadata7Pt,
  validateActorPackDefinition,
  validateItemDefinitionWithPolicy,
  createDefinitionRegistry,
  createPackBudgetTracker,
  hashStringFnv1a,
} from '../engine/index.mjs';

export const ENGINE_VERSION = `${ANVIL_ENGINE_VERSION}-kizuna-adapter`;
export const ENGINE_BUDGET_MS = ANVIL_BUDGET_MS;

export const KIZUNA_REPLAY_SCHEMA = 'KIZUNA_REPLAY_V1';
export const KIZUNA_ALLOWED_RARITIES = Object.freeze(['Magic', 'Rare', 'Unique', 'Mythic', 'Set']);
export const KIZUNA_BANNED_TRAITS = Object.freeze(['bloodbath', 'graze']);

export const CANONICAL_COMPONENT_TYPES = Object.freeze([
  'position',
  'velocity',
  'health',
  'hitbox',
  'sprite',
  'ai',
  'affixes',
  'ability',
  'projectile',
]);

export {
  ABILITY_PRIMITIVES,
  PROJECTILE_6_BEATS,
  WEAPON_7_POINTS,
  createDeterministicStream,
  createSeededRngStreams,
  createEngineClock,
  createFrameProfiler,
  createObjectPool,
  createEntityWorld,
  createSpatialHashGrid,
  validateAbilityDefinition,
  createAbilityCaster,
  beginAbilityCast,
  interruptAbilityCast,
  stepAbilityCaster,
  createAttackFrameContract,
  validateProjectile6Beat,
  validateWeaponMetadata7Pt,
  createDefinitionRegistry,
  createPackBudgetTracker,
  hashStringFnv1a,
};

/** Create a replay recorder tagged with KIZUNA's replay schema version. */
export function createReplayRecorder(seed = 1, meta = {}) {
  return createAnvilReplayRecorder(seed, meta, KIZUNA_REPLAY_SCHEMA);
}

/** Validate and play back a KIZUNA_REPLAY_V1 payload via Anvil2D. */
export function createReplayPlayer(replayData) {
  return createAnvilReplayPlayer(replayData, KIZUNA_REPLAY_SCHEMA);
}

/** Validate a KIZUNA boss pack definition through Anvil2D's generic validator. */
export function validateBossDefinition(bossPack) {
  return validateActorPackDefinition(bossPack);
}

/** Validate a KIZUNA item definition injecting KIZUNA rarities and banned traits. */
export function validateItemDefinition(item) {
  return validateItemDefinitionWithPolicy(item, {
    allowedRarities: KIZUNA_ALLOWED_RARITIES,
    bannedTraits: KIZUNA_BANNED_TRAITS,
  });
}

/** Create a KIZUNA-configured Anvil2D Definition Registry. */
export function createKizunaDefinitionRegistry(schemaVersion = 1) {
  return createDefinitionRegistry({
    schemaVersion,
    itemPolicy: {
      allowedRarities: KIZUNA_ALLOWED_RARITIES,
      bannedTraits: KIZUNA_BANNED_TRAITS,
    },
  });
}

/** Canonical registry mapping all 16 shipped systems across Anvil2D + KIZUNA adapter. */
export const KIZUNA_ENGINE_16_SYSTEMS_MAP = Object.freeze([
  { id: 1, name: 'Core Loop & Profiler', module: 'src/engine/anvil2d_core.mjs + src/game/contracts.mjs', status: 'SHIPPED' },
  { id: 2, name: 'Entity & Component System', module: 'src/engine/anvil2d_core.mjs', status: 'SHIPPED' },
  { id: 3, name: 'Data-Driven Content Definitions', module: 'src/engine/anvil2d_contracts.mjs + models/pack/*.kpack.json', status: 'SHIPPED' },
  { id: 4, name: 'Ability & Effect Primitives', module: 'src/engine/anvil2d_core.mjs + src/game/boss_attack_catalog.mjs', status: 'SHIPPED' },
  { id: 5, name: 'Animation & Event Timeline', module: 'src/forge/animation_timeline.mjs + src/game/weapon_projectile_fidelity.mjs', status: 'SHIPPED' },
  { id: 6, name: 'Dense-ASCII Native Renderer', module: 'src/game/arena_renderer.mjs + src/game/kpack_streamer.mjs + src/game/one_lens_direction.mjs', status: 'SHIPPED' },
  { id: 7, name: 'Physics, Swept Hitboxes & Spatial Hash', module: 'src/game/combat_core.mjs + src/game/telegraph_truth.mjs + src/engine/anvil2d_core.mjs', status: 'SHIPPED' },
  { id: 8, name: 'AI Director & Elite Quota', module: 'src/game/boss_director.mjs', status: 'SHIPPED' },
  { id: 9, name: 'LAN Multiplayer Service (WS)', module: 'src/game/lan_multiplayer_server.mjs + src/game/lan_multiplayer_client.mjs', status: 'SHIPPED' },
  { id: 10, name: 'Deterministic Multi-Stream RNG & Replays', module: 'src/engine/anvil2d_core.mjs', status: 'SHIPPED' },
  { id: 11, name: 'Versioned Save & Recovery', module: 'src/game/save_codex.mjs + src/game/cloud_save.mjs', status: 'SHIPPED' },
  { id: 12, name: 'Layered Audio Engine', module: 'src/game/audio_engine.mjs', status: 'SHIPPED' },
  { id: 13, name: 'Data-Bound UI Framework', module: 'KIZUNA.html + src/game/ui_theme.css + src/game/artifact_inspector.mjs', status: 'SHIPPED' },
  { id: 14, name: 'Editor, Forge, Sandbox & Cold-Test Tools', module: 'KIZUNA_CHARACTER_FORGE.html + KIZUNA_CREATOR_SANDBOX.html + KIZUNA_COLD_REVIEW.html', status: 'SHIPPED' },
  { id: 15, name: 'Asset Pipeline & Build Validator', module: 'scripts/tools/validate_engine_assets.mjs + scripts/tools/compress_packs_gzip.mjs', status: 'SHIPPED' },
  { id: 16, name: 'Content Safety & Zero-Bleed Boundary', module: 'src/engine/anvil2d_contracts.mjs + tests/anvil2d_boundary_and_galaga.test.mjs', status: 'SHIPPED' },
]);
