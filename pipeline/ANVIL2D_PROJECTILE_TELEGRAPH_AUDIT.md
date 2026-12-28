# ANVIL2D — Projectile, Telegraph & Attack Record Audit

**Mode:** Read-Only Forensic Audit (No source files modified)  
**Sweep Coverage:** `30 bosses × 7 attacks = 210` canonical slots (`missingSpecs = 0`, `errorCount = 0`)  
**Deterministic Seed:** `20260401` (`pipeline/diagnostic_trace_output.json`)

---

## 1. Disconnected Canonical Contracts

### DEF-01 [CRITICAL — CONFIRMED] Live Combat Bypasses Shared Attack Record & Trajectory Modules
- `createAttackExecutionRecord()` (`src/game/attack_execution_record.mjs`) is **never called** by `boss_director.mjs`, `combat_engine.mjs`, `arena_renderer.mjs`, or `KIZUNA.html`.
- `createAttackTrajectory()`, `evaluateTrajectoryAtTick()`, and `samplePredictedTrajectory()` (`src/game/attack_trajectory_contract.mjs`) are **never called** in live combat.
- **Consequence:** `simulateAttackExecutionTrace(rec)` reports `parity.gatesPassed: true` (`trajectoryErrorPx: 0, telegraphCoveragePct: 100`) on *all 9* deep-trace cases **purely in isolation**, while live combat executes a completely separate ad-hoc Euler integrator (`combat_engine.mjs:2785–3132`) with incompatible turn counts, offsets, and elevation state.

---

## 2. Projectile Elevation & Pool Hygiene Defects

### DEF-02 [CRITICAL — CONFIRMED] `spawnProjectile()` Drops 2.5D Elevation/Muzzle Fields + Leaks Pooled `pr.wz`
- **Files:** `src/game/combat_engine.mjs:284–313` (pool factory), `1009–1110` (`spawnProjectile`), `2917–2919` (hop/interp update), `2975–2982` (collision), `src/game/arena_renderer.mjs:2791` (render).
- **Missing Pool Properties:** `wz`, `startWz`, `targetWz`, `muzzleOffX`, `muzzleOffY` are absent from the pool template and never copied from `cfg` in `spawnProjectile()` — despite `spawnCanonicalBossProj` (`boss_director.mjs:2104–2136`), `lev_shark_fins` (`3341–3343`), and `beam_corridor` (`3435–3436`) explicitly supplying them.
- **Dead Code:** `combat_engine.mjs:2919` (`else if (pr.startWz > 0)`) is unreachable because `pr.startWz` is always `undefined`.
- **Reproducible Pool Leak Proof (`wzLeakProof` from live test):**
  1. Spawn projectile #1 with `hopAmp: 28, maxLifeFrames: 5` and step 6 frames until expired (`active: false`).
  2. Spawn projectile #2 in the **same pooled slot** (`samePoolSlot: true`) with `hopAmp: 0, startWz: 32, targetWz: 0, muzzleOffX: 12, muzzleOffY: -24`.
  3. **Measured state immediately after `spawnProjectile()`:**
     ```json
     {
       "samePoolSlot": true,
       "activeAfterHopper": false,
       "wzAfterHopperExpired": 26.097094407082338,
       "reusedWzBeforeStep": 26.097094407082338,
       "reusedStartWz": undefined,
       "reusedTargetWz": undefined,
       "reusedMuzzleOffX": undefined,
       "reusedMuzzleOffY": undefined,
       "reusedElevationZ": 46
     }
     ```
- **Collision vs. Render Vertical Desync:** Collision tests static `pr.elevationZ` (`46`), while `arena_renderer.mjs:2791` draws using dynamic `pr.wz` (if finite) else `pr.elevationZ`.
- **Sweep Offenders Creating Dynamic `pr.wz` (`4 / 210` slots):** `gargantua:A01`, `gargantua:A07`, `bananqueen:A06`, `sugarplum:A01`.
- **Obstacle Height Ignored:** `combat_engine.mjs:2950` tests 2D circle distance against pillar bases regardless of `pr.wz` elevation.

---

## 3. Priority Attack Deep-Dive Findings

| Attack | Telegraph Geometry | Actual Release Behavior | Confirmed Defect(s) |
|---|---|---|---|
| **Isoka A05** (`isoka_bungee_turn`) | 5 capsules (`exactReach: true`, `r = 15`, `length = 220`). Leg 0: `(960,560)→(960,765)`. Leg 1: `(960,780)→(755,780)` (`15 px` gap at every corner!). | Single card spawned at `bungeeCorners[0] = (960, 584)` (`+24 px` forward!), pre-stepped to `(960, 592.4)` (`+32.4 px` total), `bungeeTurnsLeft: 4, bungeeLegRange: 220`. | **15 px corner gaps**; **+24 px spawn shift** offsets all 4 turns; `attack_execution_record.mjs:342–343` simulates `3` turns / `rangePx * 0.38` instead of `4` / `220 px`; bungee path renders corners at `wz=0` while head jumps to `prScreenY`. |
| **Frost A01** (Phase 2) | **1** center capsule `(960,560)→(960,1162)`, `r=20, angle=1.571`. | Fires **3** lances (`firstProjCount: 3`, e.g., `vx: 1.79, vy: 8.82`, `traveledPx: 9.0` on spawn tick) + spawns `frost_bolt_residue` (`r: 38, visualOnly: true`) at tick 33. | **2 outer flanking lances have zero telegraph.** |
| **Frost A04** (`frost_barrier_cage`) | 3 `ring_arc` hitboxes (`innerRadius: 206, outerRadius: 242, halfAngle: 0.707, visualOnly: true, damage: 0`). | Spawns `frost_barrier_cage` zone at `(960, 820)`, `r: 224, damage: 10, warmupFrames: 10, maxLifeFrames: 360`. | Double warmup (`41` cast ticks + `10` zone warmup); `shape.radius` carries unused default `64`. |
| **Frost A05** (`frost_blizzard`) | 1 `circle` hitbox (`r: 186, visualOnly: true, damage: 0`). | Spawns `frost_blizzard` zone (`r: 186, damage: 11, warmupFrames: 12, maxLifeFrames: 600`). | Double warmup (`43` cast ticks + `12` zone warmup). |
| **Ronin A01** (`ronin_iaijutsu`) | 1 `capsule` `(960,560)→(960,1095)`, `r=36, damage=20`. | Spawns 1 projectile at `(960, 591.5)` (`+24 px` forward + `7.5 px` same-tick step!), `maxRangePx: 320, damage: 17`. | Telegraph length (`535 px`) exceeds projectile `maxRangePx` (`320 px`) by **`215 px`**; same-tick jump; separate hitbox damage (`20`) and projectile damage (`17`). |
| **Brinebeard A02** (`brine_anchor_hook`) | 1 `capsule` `(960,576)→(960,995)`, `r=25, length=460, exactReach: true, visualOnly: true`. | Spawns at **`(982, 584.6)`** (`+22 px` X right shift + `8.6 px` same-tick jump!), **`straightReturn: false`**, `boomerangAtFrame: 49, maxRangePx: 846`. | **Only boomerang slot (`1 / 210`) with `straightReturn: false`** (returns curving toward moving boss); missing `muzzleOffX/Y` causes chain tether fallback (`-28 * HEIGHT_SCALE`); `maxRangePx: 846` far exceeds `460 px` telegraph length. |
| **Lina Reverse A04** (`lina_meteor_shower`) | 1 `circle` `(960, 820)`, `r: 193, visualOnly: true`. | Spawns **4** projectiles at `y = 605.5` (`castTargetY - 220 + 5.5`), `vy: 5.5, maxRangePx: 230, elevationZ: 12` + `lina_meteor_zone` (`r: 175, warmupFrames: 14`). | Sky drop faked in `WORLD_FLOOR` Y; zone `r: 175` is `18 px` smaller than telegraph `r: 193`. |
| **Lina Reverse A05** | 1 `circle` `(960, 820)`, `r: 135, damage: 23`. | Spawns `lina_light_strike` zone (`r: 135, damage: 20, warmupFrames: 10`). | Double warmup + redundant damage sources (`hb: 23` vs `zone: 20`). |
| **Lina Reverse A07** (Nova) | 1 `ring_arc` (`innerRadius: 16, outerRadius: 440, halfAngle: π, visualOnly: true`). | Spawns **12** radial projectiles (`maxRangePx: 440, damage: 29, elevationZ: 12`) + `lina_phoenix_ohk` zone (`r: 320, damage: 38, warmupFrames: 0`). | Un-telegraphed inner OHK zone radius (`320 px`) overlaid against `440 px` radial ring; `shape.radius` carries unused default `64`. |

---

## 4. Complete 210-Slot Sweep Summary (`30 bosses × 7 attacks`)

| Metric | Count | Share |
|---|---:|---:|
| Total slots audited | `210` | `100.0%` |
| Missing canonical specs | `0` | `0.0%` |
| Runtime errors | `0` | `0.0%` |
| Slots spawning ≥1 telegraph hitbox | `210` | `100.0%` |
| Slots spawning ≥1 enemy projectile | `164` | `78.1%` |
| Slots spawning ≥1 zone | `93` | `44.3%` |
| **Same-tick projectile pre-step jump (`traveledPx > 0` on spawn tick)** | **`164 / 164`** | **`100.0%`** |
| **Hitbox enters `'active'` before `castFireTick` / projectile release** | **`76 / 210`** | **`36.2%`** |
| **Phase 2 spawns extra projectiles with ZERO extra telegraphs** | **`11 / 210`** | **`5.2%`** |
| **Dynamic `pr.wz` creation (pool-slot leak source)** | **`4 / 210`** | **`1.9%`** |
| **Boomerang missing `straightReturn: true`** | **`1 / 210`** | **`0.5%`** (`brinebeard:A02`) |
| Slots spawning projectile/damaging zone with zero initial hitbox | `0` | `0.0%` |

### All 11 Phase-2 Extra-Projectile Untelegraphed Slots

| Slot | P1 `maxProj` | P2 `maxProj` | P1 `maxHb` | P2 `maxHb` |
|---|---:|---:|---:|---:|
| `frost:A01` | 1 | **3** | 1 | 1 |
| `ronin:A07` | 1 | **2** | 1 | 1 |
| `lina_reverse:A01` | 1 | **4** | 1 | 1 |
| `lina_reverse:A02` | 10 | **13** | 1 | 1 |
| `brinebeard:A07` | 8 | **9** | 9 | 9 |
| `conductor:A07` | 1 | **9** | 1 | 1 |
| `dreadnot:A07` | 0 | **1** | 1 | 1 |
| `leviathan:A07` | 0 | **9** | 1 | 1 |
| `bananqueen:A01` | 1 | **5** | 2 | 2 |
| `gatekeeper:A06` | 0 | **9** | 3 | 3 |
| `storm:A07` | 1 | **5** | 5 | 5 |
