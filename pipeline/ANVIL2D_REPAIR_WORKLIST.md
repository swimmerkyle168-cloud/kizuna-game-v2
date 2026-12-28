# ANVIL2D — Dependency-Ordered Repair Worklist (Flash-Lite 3.5 Executable)

**Mode:** Read-Only Audit Deliverable — **DO NOT EXECUTE** until approved by senior code review.  
**Execution Rule:** Complete tasks strictly in order (`T-01` → `T-12`). Every task targets a shared contract defect rather than per-attack magic offsets.

---

### `T-01` — Fix `spawnProjectile()` Elevation/Muzzle Propagation & Pool `wz` Reset
- **ROOT_CAUSE:** `DEF-02`
- **EXACT_FILES:** `src/game/combat_engine.mjs`, `src/game/arena_renderer.mjs`
- **EXACT_FUNCTIONS:** `createCombatState` (projectile pool factory), `spawnProjectile`, `stepCombatFrame` (lines `2917–2919`, `2950`, `2975–2982`)
- **CURRENT_BEHAVIOR:** Pool objects omit `wz`, `startWz`, `targetWz`, `muzzleOffX`, `muzzleOffY`. `spawnProjectile()` drops them and never resets stale dynamic `pr.wz` left by expired hopping projectiles. Collision reads static `pr.elevationZ` while rendering reads `pr.wz`.
- **REQUIRED_BEHAVIOR:** Pool objects pre-allocate all 5 fields initialized to `0`. `spawnProjectile()` deterministically writes/resets them from `cfg` (`startWz`/`wz`, `targetWz`, `muzzleOffX`, `muzzleOffY`). Dynamic `pr.wz` drives both collision elevation tests and renderer height.
- **IMPLEMENTATION_STEPS:**
  1. Add `wz: 0, startWz: 0, targetWz: 0, muzzleOffX: 0, muzzleOffY: 0` to pool template (`lines 284–313`).
  2. In `spawnProjectile()` (`lines 1009–1110`), assign `pr.startWz`, `pr.targetWz`, `pr.wz = cfg.wz ?? cfg.startWz ?? pr.elevationZ`, `pr.muzzleOffX`, `pr.muzzleOffY` (resetting to `0` when omitted).
  3. Update projectile-vs-player collision (`2975–2982`) to read `pr.wz` instead of static `pr.elevationZ`.
  4. Gate pillar obstacle collision (`2950`) on `pr.wz <= (obs.heightZ ?? 64)`.
- **TEST_COMMAND:** `node tests/projectile_pool_wz.test.mjs && npm run test:all`
- **EXPECTED_RESULT:** Zero leaked `wz` across pooled reuse; Brinebeard tether uses real `muzzleOffX/Y`.
- **PASS_CRITERIA:** `reused.wz === expectedStartWz`, zero NaNs, `0` elevation mismatch between collision and render.
- **ROLLBACK:** Revert single commit touching `combat_engine.mjs`.
- **DEPENDENCIES:** None
- **EXPECTED_VISUAL_RESULT:** Bouncing/hopping projectiles (`gargantua`, `bananqueen`, `sugarplum`) never corrupt subsequent straight shots; Brinebeard hook chain attaches to true anchor hand.
- **REPLAY_SEED:** `20260401`
- **CAPTURE_SCENARIO:** `gargantua:A01` followed immediately by `frost:A01` reusing pool slot 0; `brinebeard:A02` chain cast.
- **VIDEO_DURATION:** `8s`

---

### `T-02` — Unify Simulation Tick Order (Eliminate 1-Tick Desync & Same-Tick Muzzle Jump)
- **ROOT_CAUSE:** `DEF-04`
- **EXACT_FILES:** `src/game/combat_engine.mjs`
- **EXACT_FUNCTIONS:** `stepCombatFrame` (`lines 2345, 2370, 2885`)
- **CURRENT_BEHAVIOR:** `stepBossDirectorFn` spawns hitboxes and projectiles at line `2345`, and then lines `2370` and `2885` immediately increment `hb.elapsedFrames` and step projectiles on the same tick (`164/164` slots jump forward immediately; `76/210` enter `active` before `castFireTick`).
- **REQUIRED_BEHAVIOR:** Hitboxes/projectiles spawned during tick `N` start tick `N` render at exact spawn position (`traveledPx === 0`, `hb.elapsedFrames === 0`) and advance starting on tick `N + 1`.
- **IMPLEMENTATION_STEPS:**
  1. Step existing hitboxes, zones, and projectiles *before* `stepBossDirectorFn(state)`, OR tag newly spawned entries with `spawnedTick === state.tick` and skip first-tick advance.
  2. Verify `hb.elapsedFrames === boss.castTick` on every windup frame.
- **TEST_COMMAND:** `node scripts/verify_38deg_projection_unity.mjs && npm run test:all`
- **EXPECTED_RESULT:** `sameTickJumpOffendersCount === 0`; `activeBeforeFireCount === 0`.
- **PASS_CRITERIA:** Every projectile renders its first frame at `traveledPx === 0`; telegraph active transition matches exact `castFireTick`.
- **ROLLBACK:** Revert tick reorder in `stepCombatFrame`.
- **DEPENDENCIES:** `T-01`
- **EXPECTED_VISUAL_RESULT:** Projectiles emerge smoothly from the boss weapon/socket on frame 0 without snapping forward.
- **REPLAY_SEED:** `20260401`
- **CAPTURE_SCENARIO:** `ronin:A01`, `isoka:A05`, `frost:A01` slow-motion frame-by-frame release capture.
- **VIDEO_DURATION:** `10s`

---

### `T-03` — Align `'linger'` Post-Active Phase with `TELEGRAPH_PHASE.RECOVERY`
- **ROOT_CAUSE:** `DEF-06`
- **EXACT_FILES:** `src/game/combat_engine.mjs`, `src/game/telegraph_truth.mjs`
- **EXACT_FUNCTIONS:** `stepCombatFrame` (`line 2582`), `deriveTelegraphFromHitbox` (`line 301`), `resolveTelegraphDangerStyle` (`line 195`)
- **CURRENT_BEHAVIOR:** `hb.phase = 'linger'` falls through as yellow dashed `TRACKING` telegraph instead of disappearing.
- **REQUIRED_BEHAVIOR:** Post-active hitboxes return `isRecovery: true` and hide immediately with zero lingering warning outline.
- **IMPLEMENTATION_STEPS:**
  1. In `combat_engine.mjs:2582`, emit `hb.phase = 'recovery'` (or treat `'linger'` as recovery in `telegraph_truth.mjs`).
  2. Add unit test checking `deriveTelegraphFromHitbox` for every hitbox phase enum value.
- **TEST_COMMAND:** `node tests/telegraph_truth.test.mjs`
- **EXPECTED_RESULT:** `deriveTelegraphFromHitbox(lingerHb).isRecovery === true`.
- **PASS_CRITERIA:** Zero yellow dashed outlines after an attack finishes its active window.
- **ROLLBACK:** Revert phase check in `telegraph_truth.mjs` / `combat_engine.mjs`.
- **DEPENDENCIES:** None
- **EXPECTED_VISUAL_RESULT:** Telegraph shapes vanish cleanly the instant damage ends.
- **REPLAY_SEED:** `20260401`
- **CAPTURE_SCENARIO:** `ronin:A01` slash & `frost:A04` cage expiry.
- **VIDEO_DURATION:** `6s`

---

### `T-04` — Fix Initial Camera `startCamY` Missing `FLOOR_SQUASH`
- **ROOT_CAUSE:** `DEF-05`
- **EXACT_FILES:** `src/game/combat_engine.mjs`
- **EXACT_FUNCTIONS:** `createCombatState` (`line 362`)
- **CURRENT_BEHAVIOR:** Omits `* FLOOR_SQUASH` on `arenaH` and `startPlayerY`.
- **REQUIRED_BEHAVIOR:** Match `snapCameraToPlayer()` (`lines 582–587`) identically.
- **IMPLEMENTATION_STEPS:** Multiply `arenaH` and `startPlayerY` by `FLOOR_SQUASH` when clamping `startCamY`.
- **TEST_COMMAND:** `npm run test:all`
- **EXPECTED_RESULT:** Frame-0 `state.camera.y` matches snapped camera Y with `0 px` jump.
- **PASS_CRITERIA:** Zero camera pop on encounter load.
- **ROLLBACK:** Revert line `362`.
- **DEPENDENCIES:** None
- **EXPECTED_VISUAL_RESULT:** Encounter opens centered on hero with no first-frame vertical jump.
- **REPLAY_SEED:** `20260401`
- **CAPTURE_SCENARIO:** Fresh encounter start (`wave 1`).
- **VIDEO_DURATION:** `4s`

---

### `T-05` — Replace Hardcoded Socket Scaling (`18`, `36`) With Pack `pxPerMeter`
- **ROOT_CAUSE:** `DEF-03`
- **EXACT_FILES:** `src/game/boss_director.mjs`
- **EXACT_FUNCTIONS:** `resolveBossDualSocketOrigin`, `spawnCanonicalBossProj` (`lines 2058–2136`)
- **CURRENT_BEHAVIOR:** Scales baker `worldPos` by hardcoded `18`/`36`, ignoring per-pack `pxPerMeter` (`85.5..230.0`, `+48.3%` jump in `boss_isoka`), while callers override `(sock.x, sock.y)` with manual offsets.
- **REQUIRED_BEHAVIOR:** Derive socket screen/world offset from the active pose camera's `pxPerMeter` and remove manual caller spawn overrides unless explicitly flagged as muzzle spread.
- **IMPLEMENTATION_STEPS:**
  1. Pass active `.kpack.json` camera metadata (`neutralCam.pxPerMeter` / `attackCam.pxPerMeter`) into `resolveBossDualSocketOrigin()`.
  2. Convert `worldPos[0/2]` and `worldPos[1]` using canonical `pxPerMeter` and `frameScaleGuard`.
  3. Default `spawnCanonicalBossProj` origin to `sock.x, sock.y`.
- **TEST_COMMAND:** `node scripts/verify_38deg_projection_unity.mjs`
- **EXPECTED_RESULT:** Socket origins align to visible boss hands across all 30 bosses.
- **PASS_CRITERIA:** `<= 2 px` error between rendered muzzle pixel and projectile spawn origin on `frost`, `ronin`, `isoka`, `brinebeard`, `lina_reverse`.
- **ROLLBACK:** Revert `resolveBossDualSocketOrigin` changes.
- **DEPENDENCIES:** `T-01`, `T-02`
- **EXPECTED_VISUAL_RESULT:** Ice lances, bungee cards, anchor hooks, and iaijutsu waves launch directly from the boss's weapon/hand.
- **REPLAY_SEED:** `20260401`
- **CAPTURE_SCENARIO:** `isoka:A05`, `frost:A01`, `brinebeard:A02`, `ronin:A01`.
- **VIDEO_DURATION:** `12s`

---

### `T-06` — Reconcile Canonical Entity Dimension Tables
- **ROOT_CAUSE:** `DEF-07`
- **EXACT_FILES:** `src/game/scale_projection_contract.mjs`, `src/game/attack_spatial_contract.mjs`
- **EXACT_FUNCTIONS:** `ENTITY_SCALE_PROFILES`, `ENTITY_ARCHETYPE_PROPORTIONS`
- **CURRENT_BEHAVIOR:** Competing tables disagree (`hero: 72px/16px` vs `92px/15px`; `boss: 112px/32px` vs `188px/44px`).
- **REQUIRED_BEHAVIOR:** Single canonical dimension table imported by both contracts.
- **IMPLEMENTATION_STEPS:** Audit callers, pick canonical baseline values matching baked sprites, export from `scale_projection_contract.mjs`, and derive `attack_spatial_contract.mjs` entries from it.
- **TEST_COMMAND:** `node scripts/verify_38deg_projection_unity.mjs && npm run test:all`
- **EXPECTED_RESULT:** Zero duplicate hardcoded height/radius tables.
- **PASS_CRITERIA:** Single source verified via `grep` and passing unit tests.
- **ROLLBACK:** Revert table re-export.
- **DEPENDENCIES:** `T-05`
- **EXPECTED_VISUAL_RESULT:** Consistent hurtbox rings and targeting height sockets across hero and bosses.
- **REPLAY_SEED:** `20260401`
- **CAPTURE_SCENARIO:** Debug hurtbox overlay in hub and boss arena.
- **VIDEO_DURATION:** `6s`

---

### `T-07` — Repair Priority Attack Telegraphs & Trajectories (Shared Volley Spec)
- **ROOT_CAUSE:** `DEF-07`
- **EXACT_FILES:** `src/game/boss_director.mjs`, `src/game/attack_execution_record.mjs`
- **EXACT_FUNCTIONS:** `beginBossAttack`, `executeCanonicalBossRelease`, `createAttackExecutionRecord`
- **CURRENT_BEHAVIOR:**
  - `11/210` slots fire extra Phase 2 projectiles without telegraphs (`frost:A01` 1→3, `ronin:A07` 1→2, `lina_reverse:A01` 1→4, `lina_reverse:A02` 10→13, `brinebeard:A07` 8→9, `conductor:A07` 1→9, `dreadnot:A07` 0→1, `leviathan:A07` 0→9, `bananqueen:A01` 1→5, `gatekeeper:A06` 0→9, `storm:A07` 1→5).
  - `isoka:A05` has 15px corner gaps, `+24 px` spawn shift, and record simulates `3` turns / `0.38*range` instead of `4` / `220 px`.
  - `brinebeard:A02` has `straightReturn: false` and `maxRangePx: 846` vs `460 px` telegraph.
  - `lina_reverse:A04` mixes sky fall into ground Y and mismatches `r: 193` vs zone `r: 175`.
  - `ronin:A01` capsule `535 px` exceeds `maxRangePx: 320`.
- **REQUIRED_BEHAVIOR:** Derive both windup telegraphs and release projectiles/zones from the exact same parameterized volley array per `(bossId, attackId, phase2)`. Fix `straightReturn: true` for `brinebeard:A02`.
- **IMPLEMENTATION_STEPS:**
  1. Refactor Phase-2 extra-proj slots (`11` listed) to iterate the shared volley array during `beginBossAttack`.
  2. Snap `isoka:A05` telegraph leg starts to exact leg endpoints with no gap, align spawn to Leg 0 start, and update `attack_execution_record.mjs:342–343` to `4` turns / `220 px`.
  3. Enable `straightReturn: true` for `brinebeard:A02` and match telegraph reach to `maxRangePx`.
  4. Match `lina_reverse:A04` zone radius to telegraph (`r = 175`) and animate meteor descent via `wz` above `(targetX, targetY)`.
  5. Align `ronin:A01` telegraph length to projectile reach and synchronize `lina_reverse:A07` inner OHK zone radius (`320 px`) telegraph.
- **TEST_COMMAND:** Run 210-slot sweep diagnostic asserting `phase2ExtraProjCount === 0`, `unprotectedBoomerangCount === 0`, `zeroTelegraphDamageCount === 0`.
- **EXPECTED_RESULT:** Zero unexplained damage outside warning outlines across all 210 slots in Phases 1 and 2.
- **PASS_CRITERIA:** 210/210 slots pass volley-telegraph parity.
- **ROLLBACK:** Revert per-attack volley spec edits in `boss_director.mjs`.
- **DEPENDENCIES:** `T-02`, `T-05`
- **EXPECTED_VISUAL_RESULT:** Every Phase-2 lance/fan/orb/meteor lands cleanly inside its warned lane; Brinebeard's hook returns straight down the chain lane.
- **REPLAY_SEED:** `20260401`
- **CAPTURE_SCENARIO:** `isoka:A05`, `frost:A01` P2, `frost:A04`, `frost:A05`, `ronin:A01`, `brinebeard:A02`, `lina_reverse:A04`, `lina_reverse:A07`.
- **VIDEO_DURATION:** `20s`

---

### `T-08` — Connect Live Combat to `attack_execution_record.mjs` & `attack_trajectory_contract.mjs`
- **ROOT_CAUSE:** `DEF-01`
- **EXACT_FILES:** `src/game/boss_director.mjs`, `src/game/combat_engine.mjs`, `src/game/attack_execution_record.mjs`
- **EXACT_FUNCTIONS:** `createAttackExecutionRecord`, `evaluateTrajectoryAtTick`, `stepCombatFrame`
- **CURRENT_BEHAVIOR:** Live combat ignores `attack_execution_record.mjs` and `attack_trajectory_contract.mjs`.
- **REQUIRED_BEHAVIOR:** Each live cast emits a pooled execution record ID binding telegraph, projectile, collision, and damage events; deterministic trajectories evaluate through `attack_trajectory_contract.mjs`.
- **IMPLEMENTATION_STEPS:**
  1. Attach lightweight `castId` + pooled record slot per active boss attack (zero per-frame allocations).
  2. Emit replay/diagnostic hook capturing `(tick, bossX/Y, socketX/Y, telegraphBounds, projX/Y/wz, damageTick)`.
  3. Add CI test comparing live trace against `simulateAttackExecutionTrace()`.
- **TEST_COMMAND:** `npm run test:all`
- **EXPECTED_RESULT:** Live and synthetic traces match within `<= 1 px` and `0` ticks.
- **PASS_CRITERIA:** Parity gates pass on real combat frames, not just synthetic records.
- **ROLLBACK:** Keep feature behind optional trace flag until verified.
- **DEPENDENCIES:** `T-02`, `T-07`
- **EXPECTED_VISUAL_RESULT:** Full alignment between telegraph, projectile, trail, and impact flash.
- **REPLAY_SEED:** `20260401`
- **CAPTURE_SCENARIO:** Automated replay of the 9 priority attack cases.
- **VIDEO_DURATION:** `18s`

---

### `T-09` — Fix 3D Actor Field Mapping, Multi-Boss Sync & Slash Extraction
- **ROOT_CAUSE:** `DEF-08`
- **EXACT_FILES:** `src/game/arena_renderer.mjs`
- **EXACT_FUNCTIONS:** `renderArenaFrame` (`lines 1800–1867`)
- **CURRENT_BEHAVIOR:** Reads nonexistent `p.dashTimer`, `p.attackTimer`, `p.castTimer`, `p.facingAngle`, `p.z`, `boss.windupTimer`, `boss.casting`, `boss.name`, `boss.id` (UID), and `hb.x/y/kind`. Forwards only 1 `primaryBoss`.
- **REQUIRED_BEHAVIOR:** Map live schema (`p.dashActiveFrames`, `p.facingRad`, `boss.attackState`, `boss.castAngle`, `boss.displayName`, `boss.bossId`, `hb.shape.kind/x/y`). Forward an array of active bosses (`bosses[]`).
- **IMPLEMENTATION_STEPS:**
  1. Update hero opt mapping (`1845–1856`).
  2. Update slash extraction (`1810–1811`) to inspect `hb.shape`.
  3. Replace single `primaryBoss` with pooled `_arenaBossActiveScratch` array and update `three_world_scenes.mjs` to render all active bosses.
- **TEST_COMMAND:** `npm run lint && npm run test:all`
- **EXPECTED_RESULT:** 3D hero dashes/slashes, 3D bosses telegraph poses, dual bosses (`pip`/`pop`) both visible, slashes appear.
- **PASS_CRITERIA:** Zero stuck-idle 3D rigs; both bosses visible in dual encounters.
- **ROLLBACK:** Revert `arena_renderer.mjs:1800–1867`.
- **DEPENDENCIES:** `T-06`
- **EXPECTED_VISUAL_RESULT:** Expressive 3D actor animation synced to combat states and both twin bosses rendered.
- **REPLAY_SEED:** `20260401`
- **CAPTURE_SCENARIO:** Hero dash/slash combo + Pip & Pop twin boss fight.
- **VIDEO_DURATION:** `12s`

---

### `T-10` — Fix 3D Projectile 24-Cap Visibility & Y Anchor Parity
- **ROOT_CAUSE:** `DEF-08`
- **EXACT_FILES:** `src/game/arena_renderer.mjs`, `src/shared/three_world_scenes.mjs`
- **EXACT_FUNCTIONS:** `renderArenaFrame` (`lines 1742, 2889, 2911`), `updateFrame` (`lines 3808–3861, 3940, 3946`)
- **CURRENT_BEHAVIOR:** Projectiles past index `23` vanish completely under `use3dActors`; 3D actors lift `+0.08` Y (`+4 px`); 3D projectiles render at `Y = 1.08` (`54 px` vs `46 px`).
- **REQUIRED_BEHAVIOR:** Render projectiles `0..23` in 3D and fall back cleanly to Canvas2D for `24+` (or raise instanced pool). Align 3D actor anchor Y to `0.0` and projectile base Y to `46 * WORLD_SCALE` (`0.92`).
- **IMPLEMENTATION_STEPS:**
  1. Remove hardcoded `+0.08` Y anchor lifts in `three_world_scenes.mjs`.
  2. Change `1.08` base projectile elevation to `46 * WORLD_SCALE` (`0.92`).
  3. Mark synced projectiles (`pr._renderedIn3dTick = state.tick`) and only skip Canvas2D draw for synced items.
- **TEST_COMMAND:** `npm run lint && npm run test:all`
- **EXPECTED_RESULT:** Zero invisible projectiles in dense bullet-hell bursts; ground pips centered beneath 3D feet.
- **PASS_CRITERIA:** 40-projectile stress burst displays 40/40 projectiles.
- **ROLLBACK:** Revert anchor/base height edits.
- **DEPENDENCIES:** `T-01`, `T-09`
- **EXPECTED_VISUAL_RESULT:** Grounded 3D feet inside hurtbox rings and zero disappearing player/mob projectiles.
- **REPLAY_SEED:** `20260401`
- **CAPTURE_SCENARIO:** Dense bullet-hell volley with 35+ simultaneous shots.
- **VIDEO_DURATION:** `8s`

---

### `T-11` — Fix Projectile Trail `wz` History, Bungee Corner Height & Camera Rounding Seam
- **ROOT_CAUSE:** `DEF-09`
- **EXACT_FILES:** `src/game/arena_renderer.mjs`, `src/game/combat_engine.mjs`
- **EXACT_FUNCTIONS:** `renderArenaFrame` (`lines 1835–1836, 1885, 2852–2861, 2957–2958`)
- **CURRENT_BEHAVIOR:** Trail samples use current `prWz` instead of historical sample height; bungee turn corners draw at `wz = 0`; 3D camera receives unrounded `camX/Y` while Canvas2D rounds.
- **REQUIRED_BEHAVIOR:** Store `trailWz` ring buffer alongside `trailX/Y`; project bungee corners with stored `wz`; pass rounded `camX/Y` to both 3D and Canvas2D.
- **IMPLEMENTATION_STEPS:**
  1. Add pooled `trailWz` typed/fixed array next to `trailX/Y`.
  2. Record `pr.wz` on every trail push and use `trailWz[idx]` when drawing wakes.
  3. Store corner `wz` in `bungeePath` and project via `projectWorldToScreen38()`.
  4. Round `camX/camY` once before calling `renderArenaBiome3D()` and `ctx.translate()`.
- **TEST_COMMAND:** `npm run lint && node scripts/verify_38deg_projection_unity.mjs`
- **EXPECTED_RESULT:** Parabolic trails follow true hopping/descending arcs; zero seam jitter during smooth camera pan.
- **PASS_CRITERIA:** Smooth wake arcs on `gargantua:A01` and `isoka:A05`; `0 px` camera rounding seam.
- **ROLLBACK:** Revert trail & camera rounding changes.
- **DEPENDENCIES:** `T-01`
- **EXPECTED_VISUAL_RESULT:** Clean parabolic trails and unified 3D-to-telegraph lock during camera pan.
- **REPLAY_SEED:** `20260401`
- **CAPTURE_SCENARIO:** `gargantua:A01` hopping boulder + `isoka:A05` bungee gum + fast hero kite pan.
- **VIDEO_DURATION:** `10s`

---

### `T-12` — Add Automated Multi-Keyframe Visual QA Gate & Hybrid Overlay Cleanup
- **ROOT_CAUSE:** `DEF-09`
- **EXACT_FILES:** `src/game/arena_renderer.mjs`, `src/shared/webgl_ascii_shader.mjs`
- **EXACT_FUNCTIONS:** `renderArenaFrame` (`lines 2575–2622, 2923–3038`), `createWebglAsciiRenderer` (`lines 1002–1014`)
- **CURRENT_BEHAVIOR:** Under `use3dActors === true`, Canvas2D still paints 2D boss cape/hem ASCII overlays on top of 3D boss meshes, and Software GL drops RT to `720×428` while Canvas2D runs at full DPR.
- **REQUIRED_BEHAVIOR:** Gate 2D boss cape/hem overlays to `!use3dActors` (leaving 3D rigs clean), document Software GL RT scaling clearly, and run full multi-keyframe capture verification across Hardware & Software GL.
- **IMPLEMENTATION_STEPS:**
  1. Skip Canvas2D boss ASCII secondary-motion cape/hem overlay when `use3dActors === true`.
  2. Capture side-by-side Hardware/Software GL parity screenshots across the 9 calibration attacks.
- **TEST_COMMAND:** `npm run lint && node scripts/verify_38deg_projection_unity.mjs && node scripts/check_lean_budgets.mjs && npm run test:all`
- **EXPECTED_RESULT:** Clean 3D silhouettes without ghosted 2D ASCII hem overlays; all automated gates green.
- **PASS_CRITERIA:** Zero double-layered boss overlays and crisp aligned telegraphs.
- **ROLLBACK:** Re-enable overlay toggle if needed for 2D fallback parity.
- **DEPENDENCIES:** `T-09`, `T-10`, `T-11`
- **EXPECTED_VISUAL_RESULT:** Clean single-silhouette boss rendering with accurate shadows, telegraphs, and projectiles.
- **REPLAY_SEED:** `20260401`
- **CAPTURE_SCENARIO:** Full 9-attack visual QA reel + hub walk-around.
- **VIDEO_DURATION:** `25s`
