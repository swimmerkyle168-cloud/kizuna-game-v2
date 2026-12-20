# KIZUNA Boundary Schemas

Central dependency-free validators live in `src/shared/boundary_schemas.mjs` and are exercised by `tests/architecture_boundaries_and_schemas.test.mjs`.

## Validated Contracts (14)

| Schema Key | Purpose | Critical Invariants |
| --- | --- | --- |
| `entity` | Live actor records | Non-empty `id`, valid `kind` (`hero`/`boss`/`mob`/`elite`/`npc`), finite `transform` |
| `transform` | World coordinates | Finite `x`, `y`, optional `z`, `vx`, `vy`, `dir` (rejects `NaN`/`Infinity`) |
| `attackDef` | Canonical attack definition | `id`, `bossId`, `resolutionType` (`SWEPT_MELEE`, `PROJECTILE`, `GROUND_AOE`, `PERSISTENT_FIELD`), positive timing |
| `animationEvent` | Animation notify/FSM event | `entityId`, `clipId`, `frame >= 0`, `eventType` |
| `weaponSocket` | Directional socket offset | `socketId`, `dir` (0..7 or named), finite `x`, `y`, `z` |
| `collisionShape` | Hurtbox/hitbox/telegraph shape | `kind`, finite origin & positive radii/dimensions |
| `projectile` | Active & network projectiles | Finite `x`, `y`, `vx`, `vy`, positive `radius` & `ttl` |
| `kpack` | Packed sprite bundle header | `schema === 'KIZUNA_KPACK_RLE_V1'`, non-empty `packId`/`entities` |
| `itemRecipe` | Item art & stat recipe | `id`, `slot` (`neck`, `leftArm`, `rightArm`, etc.), valid tier |
| `partCatalogEntry` | Modular Forge part metadata | `id`, `category`, `version`, `dimensions`, `dependencies` |
| `saveData` | Local & Cloud Save v3 | `version === 3`, `settings`, `stats`, `secrets`, `runSecrets`, finite numbers |
| `lanMessage` | WebSocket `/ws/lan` packet | Valid `type`, numeric `tick` or `seq`, non-null payload |
| `assetManifest` | `models/pack/pack_manifest.json` | `schema === 'KIZUNA_KPACK_RLE_V1'`, `packs` map, finite byte totals |
| `approvalRecord` | `CREATOR_DECISIONS_RECORD.json` | `record_id`, `approved_by`, `gates`, `held_actions` |

## External Schema Anchors

- **Cloud Save & Firestore Rules:** `firebase-blueprint.json` + `firestore.rules` (enforces ownership, required `settings`/`stats`/`secrets` fields including `totalGrazes`, and server-aligned clamping). `src/game/cloud_save.mjs` guarantees every required field before writes.
- **Save Migrations:** `src/game/save_codex.mjs` upgrades `v1`/`v2` saves to `v3`, separating per-run `runSecrets` from account-level `codex` flags so NG+ re-triggers secret portals cleanly.
