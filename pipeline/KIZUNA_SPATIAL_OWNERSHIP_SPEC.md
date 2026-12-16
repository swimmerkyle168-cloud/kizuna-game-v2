# KIZUNA Spatial Ownership Specification

## 1. Eight Canonical Coordinate Spaces (`SPACE_KINDS_8`)
1. `WORLD_ARENA` — Absolute arena coordinates `[0..width, 0..height]`.
2. `BOSS_GROUND_ANCHOR` — Boss foot contact point `(boss.x, boss.y + 44)`.
3. `BOSS_SOCKET_LOCAL` — Directional rig socket offset from `GROUND_ANCHOR`.
4. `WEAPON_SWEPT_CAPSULE` — Live moving melee segment `[origin -> origin + cos/sin(lockedAngle) * reach]` advancing with `boss.x/y`.
5. `LOCKED_CORRIDOR` — Frozen windup telegraph corridor locked at commit frame.
6. `TARGETED_GROUND_ZONE` — Floor hazard zone that tracks pre-lock and freezes at lock commit.
7. `PROJECTILE_BALLISTIC` — Independent world projectile clamped to `maxRangePx`.
8. `AERIAL_LIFT_PROJECTION` — Elevated sprite `(x, feetY - liftY)` paired with ground-anchored shadow `(x, feetY)`.

## 2. Ten Attack Ownership Classes (`OWNERSHIP_CLASSES_10`)
- `STATIC_MELEE_ARC`, `MOVING_MELEE_SWEEP`, `DASH_BODY_COLLISION`, `LINEAR_PROJECTILE`, `SPREAD_VOLLEY`, `RADIAL_RING_BURST`, `TARGETED_GROUND_SLAM`, `PERSISTENT_HAZARD_ZONE`, `AERIAL_DROP_IMPACT`, `SUMMON_OR_ORBITAL`.

## 3. Target-Lock Lifecycle
`IDLE -> TRACKING -> LOCKED -> RELEASED` guarantees 100% dodgeable, readable telegraphs matching World of Warcraft encounter clarity and Captain Brinebeard benchmark parity.
