# ANVIL2D — Simulation Timing & Frame-Order Audit

**Mode:** Read-Only Forensic Audit (No source files modified)  
**Deterministic Seed:** `20260401` (`pipeline/diagnostic_trace_output.json`)  
**Scope:** Single-tick execution ordering inside `stepCombatFrame()`, boss cast/lock/fire alignment, hitbox phase transitions, projectile stepping, and render interpolation.

---

## 1. Exact Live Tick Execution Order

Observed directly in `src/game/combat_engine.mjs` (`stepCombatFrame`, lines `2063–3255`):

1. **`state.tick++`** (`combat_engine.mjs:2065`) — Single authoritative 60 Hz tick advances.
2. **Input, hitstop, player status timers, player movement & attacks** (`combat_engine.mjs:2066–2344`).
3. **`stepBossDirectorFn(state)`** (`combat_engine.mjs:2345`)
   - Advances `boss.castTick` (`0 → 1 → ...`).
   - On `boss.castTick === 0`, initializes hitboxes with `hb.elapsedFrames = 0`.
   - On `boss.castTick === boss.castFireTick`, executes `executeBossCastRelease()` → spawns projectiles into `state.pools.projectiles` and zones into `state.zones`.
4. **Hitbox Update Loop** (`combat_engine.mjs:2365–2595`)
   - Increments `hb.elapsedFrames++` on line **`2370`**, *on the exact same tick* that `stepBossDirectorFn` spawned `hb` with `elapsedFrames = 0`.
   - Evaluates tracking/lock/active windows and sets `hb.phase = 'linger'` post-active (`line 2582`).
5. **Sandbox Attack Zone Loop** (`combat_engine.mjs:2596–2784`)
   - Increments `z.lifeFrames++` immediately on spawn tick (`z.lifeFrames === 1` after first step).
6. **Projectile Update Loop** (`combat_engine.mjs:2785–3132`)
   - Steps **all** active projectiles, *including those just spawned during step 3 on this exact same tick*.
   - Adds `stepVx, stepVy` to `(pr.x, pr.y)` and increments `pr.traveledPx` (`line 2885`).
   - Evaluates obstacle collisions (`line 2950`) and player collisions (`line 2975–2982`).
7. **Camera Smoothing & Clamping** (`combat_engine.mjs:3225–3233`).
8. **Render Pass** (`KIZUNA.html` → `renderArenaFrame` → `renderArenaBiome3D` + Canvas2D).

---

## 2. Confirmed Timing Defects

### DEF-04a [CRITICAL — CONFIRMED] Permanent 1-Tick Desync (`hb.elapsedFrames` = `boss.castTick + 1`)
- **Files:** `src/game/combat_engine.mjs:2345, 2370`, `src/game/boss_director.mjs`.
- **Verified Trace Evidence (all 9 deep-trace benchmark cases):**
  - After `triggerCalibrationBossAttack()`, `initCastTick = 0`, `initHitboxes[0].elapsedFrames = 0`.
  - After **one** call to `stepCombatFrame(state, st => stepBossDirector(st, director))`:
    - `t=0` post-step: `boss.castTick = 1`, `hb.elapsedFrames = 1` (for ticks spawned in `triggerCalibrationBossAttack`), **and** for hitboxes spawned *inside* `stepBossDirectorFn` at `boss.castTick === 0`, `hb.elapsedFrames` jumps straight to **`1` while `boss.castTick === 0`**.
  - Across **every** deep-trace attack, hitboxes transition to `active` **1 tick before** `initFireTick`:

| Attack | `initFireTick` | `firstHbActiveTick` (0-indexed step) | `firstProjTick` | `firstZoneTick` | Delta vs `initFireTick` |
|---|---:|---:|---:|---:|---:|
| `isoka:A05` | `32` | `31` | `31` | — | `-1` tick |
| `frost:A01` (P2) | `25` | `24` | `24` | `33` | `-1` tick |
| `frost:A04` | `42` | `41` | — | `41` | `-1` tick |
| `frost:A05` | `44` | `43` | — | `43` | `-1` tick |
| `ronin:A01` | `32` | `31` | `31` | — | `-1` tick |
| `brinebeard:A02` | `30` | `29` | `29` | — | `-1` tick |
| `lina_reverse:A04` | `42` | `41` | `41` | `41` | `-1` tick |
| `lina_reverse:A05` | `46` | `45` | — | `45` | `-1` tick |
| `lina_reverse:A07` | `78` | `77` | `77` | `77` | `-1` tick |

### DEF-04b [CRITICAL — CONFIRMED] Same-Tick Projectile Pre-Step Muzzle Jump (`164 / 164` Projectile Slots)
- **Files:** `src/game/combat_engine.mjs:2345 → 2885`.
- **Sweep Evidence:** Out of `210` canonical slots (`30 bosses × 7 attacks`), **`164` spawn projectiles**, and **`164 / 164` (100.0%)** have `pr.traveledPx > 0` on the **exact same tick** they are spawned!
- **Measured First-Render Muzzle Jumps:**
  - `isoka:A05`: `traveledPx = 8.40 px` (plus `+24 px` spawn offset = **`32.4 px`** past telegraph start!)
  - `frost:A01` (P2): `traveledPx = 9.00 px` (`vx = 1.79, vy = 8.82`)
  - `ronin:A01`: `traveledPx = 7.50 px`
  - `brinebeard:A02`: `traveledPx = 8.60 px` (plus `+22 px` X offset!)
  - `lina_reverse:A04`: `traveledPx = 5.50 px` (`y = 605.5` instead of `600`)
  - `lina_reverse:A07`: `traveledPx = 6.20 px`

### DEF-04c [HIGH — CONFIRMED] Hitbox Active Before Projectile Release (`76 / 210` Slots)
- **Sweep Evidence:** In the 210-slot sweep (`errorCount = 0`), **`76 / 210` (36.2%)** slots have at least one hitbox enter `hb.phase === 'active'` while `boss.castTick < boss.castFireTick` and before any projectile has spawned. Sample offenders: `frost:A03..A06`, `isoka:A06`, `moonhowl:A05..A06`, `lina_reverse:A03`, `lina_reverse:A05`, `wobble:A01/A04/A06`, `honeybear:A01/A03/A04`.

### DEF-06 [HIGH — CONFIRMED] `'linger'` Post-Active Phase Fails `TELEGRAPH_PHASE.RECOVERY` Contract
- **Files:** `src/game/combat_engine.mjs:2582`, `src/game/telegraph_truth.mjs:195–338`.
- **Live Verification Output:**
  When passing `{ active: true, phase: 'linger', elapsedFrames: 50, totalFrames: 60, owner: 'enemy', shape: { kind: 'circle', x: 0, y: 0, r: 40 } }`:
  - `deriveTelegraphFromHitbox(lingerHb)` returns:
    ```json
    {
      "style": { "key": "TRACKING", "stroke": "#facc15", "dashed": true, "isTrack": true },
      "isRecovery": false
    }
    ```
  - `resolveTelegraphDangerStyle(lingerHb)` returns `key: "TRACKING"` (yellow dashed tracking outline!) instead of hiding the exhausted telegraph (`TELEGRAPH_PHASE.RECOVERY`).
- **Root Cause:** `combat_engine.mjs:2582` writes `hb.phase = 'linger'`, while `telegraph_truth.mjs:303` only checks `hb.phase === 'recovery'`.

### DEF-07c [MEDIUM — CONFIRMED] Zone Double-Warmup Latency After Telegraph Completes
- For zone-releasing attacks, the boss windup telegraph finishes at `firstZoneTick`, **and only then** does the zone spawn with an *additional* `warmupFrames`:
  - `frost:A04` (`frost_barrier_cage`): telegraph runs `41` ticks → zone spawns with `warmupFrames: 10`, `maxLifeFrames: 360`.
  - `frost:A05` (`frost_blizzard`): telegraph runs `43` ticks → zone spawns with `warmupFrames: 12`, `maxLifeFrames: 600`.
  - `lina_reverse:A04` (`lina_meteor_zone`): telegraph runs `41` ticks → zone spawns with `warmupFrames: 14`, `maxLifeFrames: 600`.
  - `lina_reverse:A05` (`lina_light_strike`): telegraph runs `45` ticks → zone spawns with `warmupFrames: 10`, `maxLifeFrames: 120`.
  - `lina_reverse:A07` (`lina_phoenix_ohk`): `warmupFrames: 0`, `maxLifeFrames: 48` (immediate lethal zone on spawn tick).
