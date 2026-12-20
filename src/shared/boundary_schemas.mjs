/**
 * KIZUNA Central Boundary Schema Validator
 *
 * Contract:
 * - Zero external dependencies; zero allocations inside 60 Hz hot loops.
 * - Validate ONLY at system boundaries: pack load, save import/restore, LAN packet
 *   ingest, projectile/attack creation, item recipe import, part catalog load,
 *   manifest read, and creator approval records.
 * - Rejects NaN, Infinity, -Infinity, missing required IDs, malformed payloads,
 *   and incompatible schema versions with explicit error codes.
 */

export const BOUNDARY_SCHEMA_VERSION = '1.0.0-kizuna-boundary';

function isFiniteNum(v) {
  return typeof v === 'number' && Number.isFinite(v);
}

function isNonEmptyString(v, maxLen = 256) {
  return typeof v === 'string' && v.trim().length > 0 && v.length <= maxLen;
}

function isPlainObject(v) {
  return Boolean(v && typeof v === 'object' && !Array.isArray(v));
}

function ok(schemaId, version) {
  return { ok: true, schemaId, version, errors: [] };
}

function fail(schemaId, version, errors) {
  return { ok: false, schemaId, version, errors };
}

function assertFiniteFields(obj, fields, errors, prefix = '') {
  for (let i = 0; i < fields.length; i++) {
    const f = fields[i];
    if (obj[f] !== undefined && !isFiniteNum(obj[f])) {
      errors.push(`${prefix}${f} must be a finite number`);
    }
  }
}

export function validateEntityRecord(rec) {
  const schemaId = 'kizuna.entity.v1';
  if (!isPlainObject(rec)) return fail(schemaId, 1, ['payload must be an object']);
  const errors = [];
  if (!isNonEmptyString(rec.id || rec.entityId || rec.bossId, 80)) errors.push('missing id/entityId/bossId');
  if (rec.x !== undefined && !isFiniteNum(rec.x)) errors.push('x must be finite');
  if (rec.y !== undefined && !isFiniteNum(rec.y)) errors.push('y must be finite');
  if (rec.hp !== undefined && (!isFiniteNum(rec.hp) || rec.hp < 0)) errors.push('hp must be finite >= 0');
  if (rec.maxHp !== undefined && (!isFiniteNum(rec.maxHp) || rec.maxHp <= 0)) errors.push('maxHp must be finite > 0');
  if (rec.baseZ !== undefined && !isFiniteNum(rec.baseZ)) errors.push('baseZ must be finite');
  return errors.length ? fail(schemaId, 1, errors) : ok(schemaId, 1);
}

export function validateTransformRecord(rec) {
  const schemaId = 'kizuna.transform.v1';
  if (!isPlainObject(rec)) return fail(schemaId, 1, ['payload must be an object']);
  const errors = [];
  if (!isFiniteNum(rec.x) || !isFiniteNum(rec.y)) errors.push('x and y must be finite numbers');
  assertFiniteFields(rec, ['z', 'rotation', 'angle', 'scale', 'scaleX', 'scaleY', 'vx', 'vy'], errors);
  if (rec.scale !== undefined && rec.scale <= 0) errors.push('scale must be > 0');
  return errors.length ? fail(schemaId, 1, errors) : ok(schemaId, 1);
}

export function validateAttackDefinition(rec) {
  const schemaId = 'kizuna.attack.v1';
  if (!isPlainObject(rec)) return fail(schemaId, 1, ['payload must be an object']);
  const errors = [];
  if (!isNonEmptyString(rec.bossId, 64)) errors.push('bossId required');
  if (!isNonEmptyString(rec.attackId, 32)) errors.push('attackId required');
  if (!isNonEmptyString(rec.attackClass, 48)) errors.push('attackClass required');
  assertFiniteFields(rec, ['rangePx', 'dur', 'lock', 'fire', 'dmgMult', 'radius', 'elevationZ'], errors);
  if (rec.rangePx !== undefined && rec.rangePx <= 0) errors.push('rangePx must be > 0');
  if (rec.dur !== undefined && rec.dur <= 0) errors.push('dur must be > 0');
  if (rec.dmgMult !== undefined && rec.dmgMult < 0) errors.push('dmgMult must be >= 0');
  return errors.length ? fail(schemaId, 1, errors) : ok(schemaId, 1);
}

const VALID_ANIM_EVENTS = new Set([
  'ENTER', 'COIL_START', 'SNAP_START', 'POINT_RELEASE', 'CONTACT_FRAME',
  'FOLLOW_THROUGH', 'CANCEL_WINDOW_OPEN', 'RECOVERY_SETTLE', 'EXIT',
  'WARNING_START', 'ACTIVE_START', 'ACTIVE_END', 'RECOVERY_END',
]);

export function validateAnimationEvent(rec) {
  const schemaId = 'kizuna.animation_event.v1';
  if (!isPlainObject(rec)) return fail(schemaId, 1, ['payload must be an object']);
  const errors = [];
  if (!isNonEmptyString(rec.stage || rec.type, 48)) errors.push('stage/type required');
  else if (!VALID_ANIM_EVENTS.has(rec.stage || rec.type)) errors.push(`unknown animation event stage: ${rec.stage || rec.type}`);
  if (!isFiniteNum(rec.frame) || rec.frame < 0) errors.push('frame must be finite >= 0');
  return errors.length ? fail(schemaId, 1, errors) : ok(schemaId, 1);
}

export function validateWeaponSocket(rec) {
  const schemaId = 'kizuna.weapon_socket.v1';
  if (!isPlainObject(rec)) return fail(schemaId, 1, ['payload must be an object']);
  const errors = [];
  if (!isNonEmptyString(rec.name || rec.socketId, 64)) errors.push('socket name/socketId required');
  if (!isFiniteNum(rec.x) || !isFiniteNum(rec.y)) errors.push('x and y must be finite numbers');
  if (rec.z !== undefined && !isFiniteNum(rec.z)) errors.push('z must be finite');
  return errors.length ? fail(schemaId, 1, errors) : ok(schemaId, 1);
}

const VALID_SHAPES = new Set(['circle', 'ellipse', 'obb', 'capsule', 'swept_multi_capsule', 'rect', 'sector', 'arc', 'ring']);

export function validateCollisionShape(rec) {
  const schemaId = 'kizuna.collision_shape.v1';
  if (!isPlainObject(rec)) return fail(schemaId, 1, ['payload must be an object']);
  const errors = [];
  const kind = String(rec.kind || 'circle');
  if (!VALID_SHAPES.has(kind)) errors.push(`unsupported shape kind: ${kind}`);
  assertFiniteFields(rec, ['x', 'y', 'x1', 'y1', 'x2', 'y2', 'r', 'radius', 'rx', 'ry', 'w', 'h', 'halfW', 'halfH', 'length', 'angle', 'elevationZ', 'strikeThicknessZ'], errors);
  if ((rec.r !== undefined && rec.r <= 0) || (rec.radius !== undefined && rec.radius <= 0)) {
    errors.push('radius/r must be > 0');
  }
  return errors.length ? fail(schemaId, 1, errors) : ok(schemaId, 1);
}

export function validateProjectileRecord(rec) {
  const schemaId = 'kizuna.projectile.v1';
  if (!isPlainObject(rec)) return fail(schemaId, 1, ['payload must be an object']);
  const errors = [];
  if (!isFiniteNum(rec.x) || !isFiniteNum(rec.y)) errors.push('x and y must be finite numbers');
  assertFiniteFields(rec, ['vx', 'vy', 'ax', 'ay', 'radius', 'damage', 'maxLifeFrames', 'elevationZ'], errors);
  if (rec.radius !== undefined && rec.radius <= 0) errors.push('radius must be > 0');
  if (rec.damage !== undefined && rec.damage < 0) errors.push('damage must be >= 0');
  if (rec.maxLifeFrames !== undefined && rec.maxLifeFrames <= 0) errors.push('maxLifeFrames must be > 0');
  return errors.length ? fail(schemaId, 1, errors) : ok(schemaId, 1);
}

export function validateKpackHeader(rec) {
  const schemaId = 'kizuna.kpack.v1';
  if (!isPlainObject(rec)) return fail(schemaId, 1, ['payload must be an object']);
  const errors = [];
  const schema = rec.schema || rec.format;
  if (schema !== 'KIZUNA_KPACK_RLE_V1') errors.push(`incompatible kpack schema: ${String(schema)}`);
  if (!isNonEmptyString(rec.packId || rec.id, 80)) errors.push('packId/id required');
  if (!isPlainObject(rec.entities) && !isPlainObject(rec.frames) && !Array.isArray(rec.palette)) {
    errors.push('kpack must include entities, frames, or palette');
  }
  return errors.length ? fail(schemaId, 1, errors) : ok(schemaId, 1);
}

export function validateItemRecipe(rec) {
  const schemaId = 'kizuna.item_recipe.v1';
  if (!isPlainObject(rec)) return fail(schemaId, 1, ['payload must be an object']);
  const errors = [];
  if (!isNonEmptyString(rec.id, 80)) errors.push('id required');
  if (!isNonEmptyString(rec.name, 120)) errors.push('name required');
  if (!isNonEmptyString(rec.type, 48)) errors.push('type required');
  if (!isNonEmptyString(rec.rarity, 32)) errors.push('rarity required');
  assertFiniteFields(rec, ['goldValue', 'stars', 'baseDmg', 'reqLevel'], errors);
  return errors.length ? fail(schemaId, 1, errors) : ok(schemaId, 1);
}

export function validatePartCatalogEntry(rec) {
  const schemaId = 'kizuna.part_catalog.v1';
  if (!isPlainObject(rec)) return fail(schemaId, 1, ['payload must be an object']);
  const errors = [];
  if (!isNonEmptyString(rec.id || rec.partId, 80)) errors.push('id/partId required');
  if (!isNonEmptyString(rec.category || rec.slot, 48)) errors.push('category/slot required');
  if (!isNonEmptyString(rec.version, 24)) errors.push('version required');
  return errors.length ? fail(schemaId, 1, errors) : ok(schemaId, 1);
}

export function validateSaveDataEnvelope(rec) {
  const schemaId = 'kizuna.save.v3';
  if (!isPlainObject(rec)) return fail(schemaId, 3, ['payload must be an object']);
  const errors = [];
  if (![1, 2, 3].includes(rec.version)) errors.push(`unsupported save version: ${String(rec.version)}`);
  if (!isPlainObject(rec.settings)) errors.push('settings object required');
  if (!isPlainObject(rec.stats)) errors.push('stats object required');
  if (!isPlainObject(rec.secrets)) errors.push('secrets object required');
  if (rec.stash !== undefined && (!Array.isArray(rec.stash) || rec.stash.length > 60)) {
    errors.push('stash must be an array <= 60 items');
  }
  return errors.length ? fail(schemaId, 3, errors) : ok(schemaId, 3);
}

const VALID_LAN_MSG_TYPES = new Set([
  'hello', 'join', 'input', 'snap', 'delta', 'event', 'revive', 'pickup', 'ping', 'pong', 'error', 'leave', 'ready', 'chat', 'attack',
]);

export function validateLanMessage(rec) {
  const schemaId = 'kizuna.lan_message.v1';
  if (!isPlainObject(rec)) return fail(schemaId, 1, ['payload must be an object']);
  const errors = [];
  if (!isNonEmptyString(rec.type, 32)) errors.push('type required');
  else if (!VALID_LAN_MSG_TYPES.has(rec.type)) errors.push(`unknown LAN message type: ${rec.type}`);
  if (rec.tick !== undefined && (!isFiniteNum(rec.tick) || rec.tick < 0)) errors.push('tick must be finite >= 0');
  if (rec.seq !== undefined && (!isFiniteNum(rec.seq) || rec.seq < 0)) errors.push('seq must be finite >= 0');
  return errors.length ? fail(schemaId, 1, errors) : ok(schemaId, 1);
}

export function validateAssetManifest(rec) {
  const schemaId = 'kizuna.asset_manifest.v1';
  if (!isPlainObject(rec)) return fail(schemaId, 1, ['payload must be an object']);
  const errors = [];
  if (!isPlainObject(rec.packs) && !Array.isArray(rec.packs)) errors.push('packs map or array required');
  if (rec.version !== undefined && !isNonEmptyString(String(rec.version), 32)) errors.push('invalid manifest version');
  return errors.length ? fail(schemaId, 1, errors) : ok(schemaId, 1);
}

export function validateApprovalRecord(rec) {
  const schemaId = 'kizuna.approval_record.v1';
  if (!isPlainObject(rec)) return fail(schemaId, 1, ['payload must be an object']);
  const errors = [];
  if (!isNonEmptyString(rec.record_id || rec.id, 128)) errors.push('record_id/id required');
  if (typeof rec.creator_approved !== 'boolean') errors.push('creator_approved boolean required');
  if (!isNonEmptyString(rec.approved_by, 128)) errors.push('approved_by required');
  if (!isNonEmptyString(rec.approved_at, 64)) errors.push('approved_at ISO timestamp required');
  return errors.length ? fail(schemaId, 1, errors) : ok(schemaId, 1);
}

const VALID_ENHANCEMENT_CLASSES = new Set([
  'ENHANCED_PASS', 'METADATA_REPAIR', 'ANIMATION_REPAIR', 'ART_REVISION_REQUIRED', 'CREATOR_REVIEW',
]);

export function validateBossEnhancementRecord(rec) {
  const schemaId = 'kizuna.boss_enhancement.v1';
  if (!isPlainObject(rec)) return fail(schemaId, 1, ['payload must be an object']);
  const errors = [];
  if (!isNonEmptyString(rec.schemaVersion, 48)) errors.push('schemaVersion required');
  else if (rec.schemaVersion !== '1.0.0-nondestructive') errors.push(`incompatible enhancement schemaVersion: ${rec.schemaVersion}`);
  if (!isNonEmptyString(rec.bossId, 64)) errors.push('bossId required');
  if (rec.expectedSourceSha256 !== null && rec.expectedSourceSha256 !== undefined) {
    if (typeof rec.expectedSourceSha256 !== 'string' || !/^[a-f0-9]{64}$/i.test(rec.expectedSourceSha256)) {
      errors.push('expectedSourceSha256 must be a 64-char hex sha256 or null');
    }
  }
  if (rec.classification !== undefined && !VALID_ENHANCEMENT_CLASSES.has(rec.classification)) {
    errors.push(`unknown enhancement classification: ${String(rec.classification)}`);
  }
  assertFiniteFields(rec, ['hitstopVisualFrames', 'rootMotionScale', 'rootDisplacementPx', 'recoveryBlendFrames'], errors);
  if (Number.isFinite(rec.hitstopVisualFrames) && (rec.hitstopVisualFrames < 0 || rec.hitstopVisualFrames > 30)) {
    errors.push(`hitstopVisualFrames out of bounds [0,30]: ${rec.hitstopVisualFrames}`);
  }
  if (Number.isFinite(rec.rootMotionScale) && (rec.rootMotionScale <= 0 || rec.rootMotionScale > 4)) {
    errors.push(`rootMotionScale out of bounds (0,4]: ${rec.rootMotionScale}`);
  }
  if (Number.isFinite(rec.recoveryBlendFrames) && (rec.recoveryBlendFrames < 0 || rec.recoveryBlendFrames > 120)) {
    errors.push(`recoveryBlendFrames out of bounds [0,120]: ${rec.recoveryBlendFrames}`);
  }
  return errors.length ? fail(schemaId, 1, errors) : ok(schemaId, 1);
}

const VALID_RADIAL_ELEMENTS = new Set(['lightning', 'ice', 'fire', 'void', 'poison', 'physical']);

export function validateRadialWavefrontEvent(rec) {
  const schemaId = 'kizuna.radial_wavefront.v1';
  if (!isPlainObject(rec)) return fail(schemaId, 1, ['payload must be an object']);
  const errors = [];
  if (rec.owner !== 'player' && rec.owner !== 'boss') errors.push('owner must be player or boss');
  if (!VALID_RADIAL_ELEMENTS.has(String(rec.element || '').toLowerCase())) {
    errors.push(`unknown radial element: ${String(rec.element)}`);
  }
  assertFiniteFields(rec, ['x', 'y', 'maxRadius', 'startTick', 'durationFrames'], errors);
  if (Number.isFinite(rec.maxRadius) && (rec.maxRadius < 24 || rec.maxRadius > 1200)) {
    errors.push(`maxRadius out of bounds [24,1200]: ${rec.maxRadius}`);
  }
  if (Number.isFinite(rec.durationFrames) && (rec.durationFrames < 8 || rec.durationFrames > 360)) {
    errors.push(`durationFrames out of bounds [8,360]: ${rec.durationFrames}`);
  }
  return errors.length ? fail(schemaId, 1, errors) : ok(schemaId, 1);
}

export const BOUNDARY_VALIDATORS = Object.freeze({
  entity: validateEntityRecord,
  transform: validateTransformRecord,
  attackDef: validateAttackDefinition,
  animationEvent: validateAnimationEvent,
  weaponSocket: validateWeaponSocket,
  collisionShape: validateCollisionShape,
  projectile: validateProjectileRecord,
  kpack: validateKpackHeader,
  itemRecipe: validateItemRecipe,
  partCatalogEntry: validatePartCatalogEntry,
  saveData: validateSaveDataEnvelope,
  lanMessage: validateLanMessage,
  assetManifest: validateAssetManifest,
  approvalRecord: validateApprovalRecord,
  bossEnhancement: validateBossEnhancementRecord,
  radialWavefront: validateRadialWavefrontEvent,
});
