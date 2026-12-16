# Hydrogen Handoff — KIZUNA Combat Spatial Recovery (Wave 1)

**Status:** `EXECUTED_PASS_PENDING_CREATOR_REVIEW`  
**Scope:** Track A (`attack_spatial_contract.mjs`, `combat_engine.mjs`, `boss_director.mjs`, `arena_renderer.mjs`)

## Architecture Contract for Hydrogen Migration
1. **Spatial Contract (`src/game/attack_spatial_contract.mjs`)**
   - `SPACE_KINDS_8` and `OWNERSHIP_CLASSES_10` define deterministic coordinate spaces and ability ownership rules equivalent to Unreal GAS activation states & Unity root-motion sync.
   - `evaluateAttackSpatialState(boss, attackDef, player, ctx)` computes normalized lock-space geometry from a single source of truth shared by simulation, rendering, and Creator Sandbox.
   - `computeBossFrameScaleFactor(neutralFrame, activeFrame, bossId)` normalizes neutral-vs-attack ink height while keeping protected benchmark packs (`ronin`, `brinebeard`, `frost`, `lina_reverse`, `vespa`, `moonhowl`) pinned at `1.0`.

2. **Target-Lock & Moving-Boss Swept Melee (`src/game/boss_director.mjs`, `src/game/combat_engine.mjs`)**
   - `boss.targetLockState` transitions strictly `IDLE -> TRACKING -> LOCKED -> RELEASED`.
   - `King Wobble A01 (wobble_mallet_swipe)` and `Honeybear A01 (honeybear_fury_swipes)` bind `followBossMotion: true` with `chargeSpanPx`, `weaponReachPx`, and `lockedAngle`, syncing the active swept melee capsule directly to `boss.x/y` inside the locked telegraph corridor.
   - All Wave 1 projectiles enforce `maxRangePx` clamps to prevent telegraph overrun.

3. **2.5D Depth, Aerial Elevation & Status/Affix Parity (`src/game/arena_renderer.mjs`, `src/game/combat_engine.mjs`)**
   - Actors sort strictly by `feetY = y + FOOT_OFFSET_Y` (`hero: 30`, `boss: 44`, `mob: 24`).
   - Aerial boss states apply `drawY = feetY - liftY` while pinning and shrinking the floor shadow at `feetY`.
   - `POISON`, `PUSH`, `PULL`, `thorns`, and multi-charge `dashChargeMax` (up to 3) are wired directly in `combat_engine.mjs`.

## Next Gate
Pause at Wave 1 Calibration Cold Review (`/KIZUNA_COLD_REVIEW.html`, Creator Sandbox) before rolling out post-Vespa remaining boss tuning in Wave 2.
