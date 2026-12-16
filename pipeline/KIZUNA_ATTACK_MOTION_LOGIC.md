# KIZUNA Attack Motion, Weapon Ownership, and Visual-vs-Hitbox Reality Audit

**Audit Date:** 2026-12-16  
**Mode:** STRICT READ-ONLY TECHNICAL INVESTIGATION

---

## 1. Fundamental Truth: How Boss Attacks Actually Animate and Collide

KIZUNA does **NOT** simulate live 3D weapon physics or compute swept hitboxes from animated weapon bones at runtime. Instead, two **loosely coupled, largely independent pipelines** run simultaneously:

### Pipeline A — Visual Boss Body Animation (`kpack_streamer.mjs` + `arena_renderer.mjs`)
1. Every canonical boss has pre-baked ASCII-RLE bitmaps inside `models/pack/boss_<id>.kpack.json`:
   - `pack.neutral[dir]` (`128×74` grid, **0 sockets**, no `GROUND_ANCHOR`)
   - `pack.attacks[dir][A01..A07]` (16 frames each on a `232×144` grid for 24 bosses; `108×60` for Frost; contains `GROUND_ANCHOR` + 5–10 weapon sockets like `WEAPON_TIP_R`, `WEAPON_GRIP_R`, `KATANA_TIP`, `ANCHOR_HEAD`, etc.)
2. Every 60 Hz tick during a cast (`boss_director.mjs` L2248):
   ```js
   boss.attackFrame = Math.min(15, Math.floor((boss.castTick / Math.max(1, boss.castDurFrames)) * 16));
   ```
3. On render (`arena_renderer.mjs` L414–425), `getBossBitmap()` selects `pack.attacks[boss.facingDir][boss.attackId][boss.attackFrame]`.
   - **Important:** `boss.facingDir` is snapped to 1 of 8 discrete compass directions (`S, SE, E, NE, N, NW, W, SW`), while `boss.castAngle` is a continuous radian angle toward the player!
   - **Important:** If the requested frame is not yet in the 128-bitmap LRU cache, `requestFrameBitmap()` queues it for background rasterization and **renders a fallback frame (previous frame or neutral idle pose)** until `flushRasterQueue()` finishes it!
   - **Important:** `arena_renderer.mjs` L896 draws the boss at `(en.x, en.y + BOSS_FOOT_OFFSET_Y)` — it **never applies `liftY`** (so leap-slam bosses never lift off the ground in production unless vertical lift is baked into the 2D bitmap).

### Pipeline B — Parametric Telegraph, Hitbox & Projectile Execution (`boss_director.mjs` + `combat_engine.mjs`)
1. At cast start (`castTick = 0`), `beginBossAttack()` (`boss_director.mjs` L842–1000) snapshots `boss.castAngle`, `boss.castTargetX = player.x`, `boss.castTargetY = player.y` and spawns 1 or more static 2D telegraph shapes (`capsule`, `circle`, `ellipse`, `ring_arc`) into `state.pools.hitboxes` using numbers from `CANONICAL_BOSS_ATTACK_SPECS` (`rangePx`, `halfW`, `aoeR`, `lock`, `fire`, `dur`).
2. **Only 2 of 28 bosses (`wobble` and `honeybear`)** call `buildAuthoritativeAttackEnvelope()` at all (`boss_director.mjs` L883), and even they call it **only once at cast start with hardcoded `frameIdx: 8`**, NOT per frame!
3. During `windup_track` (`castTick < castLockTick`), `stepBossDirector()` updates `boss.castAngle` and `boss.facingDir` to track the player — **but NEVER updates `boss.castTargetX` or `boss.castTargetY`!**
4. Simultaneously, `stepCombatFrame()` (L1206–1207) moves `trackPlayer: true` `circle`/`ellipse` telegraphs to live `(player.x, player.y)` until `lockFrame`, and rotates `capsule`/`ring_arc` telegraphs to `boss.castAngle` from `(boss.x, boss.y)`.
5. At `castTick === castFireTick`, `executeCanonicalBossRelease()` (L1113–2115) spawns projectiles, hazard zones, or sets `boss.chargeActive = true` (which pushes the boss body forward with `vx/vy`!).
6. Meanwhile, `pools.hitboxes` transitions from `windup_lock` -> `active` at `activeStartFrame` (`castFireTick`) and checks static collision against `player` (only if `hb.damage > 0`; for projectile/zone attacks, `hb.damage = 0` so the telegraph is purely visual).

---

## 2. Root Causes of Visual / Telegraph / Collision Contradictions (Engine-Wide)

| Defect ID | Shared Engine Defect | Exact Code Location | Runtime Effect on Players |
|---|---|---|---|
| **MOT-01** | **Stale `castTargetX`/`castTargetY` Target Desync** | `src/game/boss_director.mjs` L852–853 (captured once at tick 0) vs L2254–2258 (only `castAngle`/`facingDir` updated during `windup_track`) vs `src/game/combat_engine.mjs` L1206–1207 (telegraph tracks live player until `lockFrame`) | Every targeted zone attack that reads `boss.castTargetX/Y` at `castFireTick` (`frost_barrier_cage`, `frost_blizzard`, `lina_meteor_shower`, `lina_light_strike`, `moonhowl_starfall`, `isoka_bungee_wall`, `wobble_tomato_drop`, `honeybear_thrown_pot`, `honeybear_drum_rings`, and ALL 17+ `MULTI_ZONE_EKS` like `cond_taiko_drums`, `brine_whirlpools`, `dread_rocket_zones`) **shows a ground telegraph tracking the player until `lockFrame`, then detonates the real hazard at where the player stood 18–28 frames earlier at cast start!** |
| **MOT-02** | **Melee Lunge Body Moves Away From Stationary Active Hitbox** | `src/game/boss_director.mjs` L899–941 (capsule anchored at lock-frame `boss.x, boss.y`), L1113+ (`boss.chargeActive = true`, `boss.vx = cos(ang)*spd`) | When a boss lunges (`wobble_mallet_swipe`, `honeybear_fury_swipes`, `honeybear_honeypot_uppercut`, `ronin_iaijutsu`, `isoka_crimson_lunge`, `vespa_triple_dash`), the sprite slides forward across the floor while the active capsule hitbox stays frozen at the lock-frame starting position. On `honeybear_fury_swipes` (3 lunge beats at `fire`, `fire+12`, `fire+24`), Honeybear lunges forward 3 times while the single hitbox never advances! |
| **MOT-03** | **Discrete 8-Direction Art vs Continuous-Angle Telegraph** | `src/game/boss_director.mjs` L855 (`angleToDir8`), `src/game/arena_renderer.mjs` L410 vs `drawTelegraphShape` (uses continuous `sh.angle`) | Boss body art snaps to 45° increments (`E, SE, S...`), whereas the ground capsule/corridor points along exact continuous `atan2(dy, dx)`. Up to 22.5° angular visual mismatch between where the boss's weapon swings and where the capsule lies. |
| **MOT-04** | **`extractKpackAttackEnvelope()` Broken Active Window & Frost Zero-Reach** | `src/game/kpack_streamer.mjs` L967–1035 | Uses 2D Euclidean distance `Math.hypot(tipDx, tipDy)` from `GROUND_ANCHOR` to `WEAPON_TIP_R`. Because a standing boss's held weapon already has large vertical `tipDy`, `reachPx >= 0.72 * maxTipReachPx` is true on Frame 0 through Frame 15 (`activeStartFrame = 0, activeEndFrame = 15`) on virtually every boss attack! On `frost`, `maxTipReachPx = 0` on all 7 attacks. |
| **MOT-05** | **Synthetic Self-Audit Illusion in `computeSpatialAlignmentMetrics()`** | `src/game/attack_spatial_contract.mjs` L911–1011 | Evaluates `buildAuthoritativeAttackEnvelope()`'s own generated `telegraphShapes` against its own generated `collisionShapes` — completely ignoring actual `boss_director.mjs` hitboxes, projectile travel distances (`maxRangePx`), `boss.chargeActive` displacement, and `castTargetX/Y` desync! |
| **MOT-06** | **Projectile Travel Exceeds Clamped Ring/Corridor Telegraphs** | `src/game/boss_director.mjs` L965 (`Math.min(270, aoeR)`), L977 (`Math.min(260, aoeR)`), L1697 (`aoeR + 40`) | Projectiles frequently travel 40–75 px PAST their warning telegraph (`wobble_barrel_spin` ring 146px vs projectiles 186px; `isoka_blessed_hammer` ring 260px vs 9 cards 320px; `cond_sonic_howl` ring 270px vs projectiles 345px). |
| **MOT-07** | **Mixed 2D Circle Collision vs 2.5D Elliptical Visuals & Capsule Back-Overhang** | `src/game/arena_renderer.mjs` L265–340 vs `src/game/combat_engine.mjs` L13–70 | `circle` and `ring_arc` hitboxes collide as true 2D circles while rendering a decorative foreshortened inner ellipse (`ry = rx * 0.64`), whereas `ellipse` hitboxes collide as flattened ellipses (`ry = rx * 0.56`). Meanwhile `capsule` draws `roundRect(-r, -r, ...)` extending `r` pixels behind the boss origin. |
| **MOT-08** | **Neutral-to-Attack Resolution & Height Pop** | `models/pack/boss_*.kpack.json` (`128×74` neutral, 0 sockets vs `232×144` attack with `GROUND_ANCHOR`) | Transitioning from neutral to attack causes sudden sprite height pops (`honeybear`: `145.0px -> 171.4px`, `+26.4px`; `hollowwarden`: `185.1px -> 232.0px`, `+46.9px`). |
| **MOT-09** | **Unimplemented Boss Status Effects (`PUSH`, `PULL`, `POISON`)** | `src/game/combat_engine.mjs` L424–452 (`applyStatusToPlayer`) | Only handles `CHILL`, `SLOW`, `HONEYED`, `ROOT`, `BURN`. Attacks specifying `PUSH`, `PULL`, or `POISON` (e.g., `brinebeard`, `gargantua`, `timeoracle`, `starweaver`, `thorndjinn`) silently drop their status effect. |

---

## 3. Specific Boss Deep-Dive Traces

### 3.1 Benchmarks: Ronin & Captain Brinebeard (Why They Feel Better — And Their Remaining Flaws)
- **Ronin (`boss_ronin.kpack.json`, scale `0.62`, neutral `178.3px` -> attack `180.8px`, only `+2.5px` delta!):**
  - All 7 attacks (`A01–A07`) have explicit handlers in `executeCanonicalBossRelease()`.
  - Neutral-to-attack height parity is near-exact (`178.3px` vs `180.8px`), so Ronin does not visibly pop when swinging.
  - Clear weapon silhouettes (`A01_KATANA_SLASH`, `A02_WINDSLASH`, `A04_SHURIKEN`, `A06_CALTROPS`, `A07_YUMI_ARROW`), linear corridors match windslash trajectories.
  - *Remaining latent flaws:* `ronin_iaijutsu` (`A01`, `specRange: 420`) and `ronin_omnislash` (`A05`) still use `boss.chargeActive = true` while their melee capsule remains anchored at the lock point; `ronin_caltrops` (`A06`) spawns caltrops around stale tick-0 `castTargetX/Y`.
- **Captain Brinebeard (`boss_brinebeard.kpack.json`, scale `0.65`, neutral `171.4px` -> attack `176.6px`):**
  - Tight neutral/attack proportion match (`+5.2px`).
  - Clear silhouette projectiles (`A02_ANCHOR_HOOK` boomerang with `boomerang: true`, `A03_WHIRLPOOL`, `A04_ANCHOR_SPIN`, `A05_CANNONBALL`, `A07_WATER_ORB`).
  - *Remaining latent flaws:* `A03` (`brine_whirlpools`) and `A05` (`brine_galleon_barrage`) fall into `MULTI_ZONE_EKS` using tick-0 `castTargetX/Y`; `A06` (`brine_tidal_wave`) and `A07` (`brine_water_orb_ohk`) fall into the generic linear/spread fallback loop (`boss_director.mjs` L2057); `PULL` status on `A02`/`A03` is ignored by `applyStatusToPlayer()`.

### 3.2 King Wobble (`boss_wobble.kpack.json`, scale `0.65`, neutral `176.6px` -> attack `184.6px`)
- **Why King Wobble Fails Cold-Test:**
  - **`A01` (`wobble_mallet_swipe`):** Calls `buildAuthoritativeAttackEnvelope` ONCE at `frameIdx: 8` (`boss_director.mjs` L883). Spawns a single stationary `capsule` (`exactReach: true`, `length = maxReachPx`, `radius = halfW`) that stops tracking at `lockFrame: 18`. At `fire: 28`, `boss.chargeActive = true` lunges Wobble forward (`vx = cos(ang)*9.5`), detaching Wobble's mallet swing animation from the stationary capsule! Meanwhile, `kpackMaxTipReach062 = 182.3px` at `peakF = 7`, while `CALIBRATED_ATTACK_PROFILES.wobble.A01` hardcodes `reachPx: 204` (`+21.7px` mismatch).
  - **`A02` (`wobble_barrel_spin`):** Telegraph is an `ellipse` (`rx: 146, ry: 81.8`, `damage: 0` visual-only? No — L911 passes `dmg`!). At `fire: 30`, it spawns 6 spinning `A02_BARREL` projectiles with `maxRangePx: aoeR + 40 = 186px` — flying **40px outside** the elliptical warning!
  - **`A03` (`wobble_mallet_throw`):** Throws `A03_MALLET` (`boomerang: true`, `maxRangePx: 390`), then at `castTick === fire + 10` pushes Wobble forward (`vx = cos(ang)*8.5`) to chase the hammer, which does not match the `dispFwd` curve in `attack_spatial_contract.mjs` L416!
  - **`A04` (`wobble_seismic_slam`):** `attack_spatial_contract.mjs` models a `58px` leap (`liftY`) landing at `impactFwdOffsetPx = 118px`, **but `arena_renderer.mjs` NEVER renders `liftY`**, so Wobble slides flat on the ground while the ellipse (`rx: 184, ry: 103`) sits 118px in front of him.
  - **`A05` (`wobble_tomato_drop`):** Telegraph ellipse tracks live player until `lockFrame: 22`, then at `fire: 36` drops the purple tomato zone at stale tick-0 `castTargetX/Y` (`MOT-01`).
  - **`A06` (`wobble_triple_slam`):** Spawns 6 ellipses arranged symmetrically at `145px` radius around Wobble's tick-0 position; actual slams fire staggered zones, while Wobble's body plays a single 16-frame animation.

### 3.3 Honeybear (`boss_honeybear.kpack.json`, scale `0.65`, neutral `145.0px` -> attack `171.4px`)
- **Why Honeybear Fails Cold-Test:**
  - **+26.4px Instant Height Pop:** Neutral sprite is `145.0px` tall; frame 0 of `A01` jumps instantly to `171.4px` (`+18%`).
  - **`A01` (`honeybear_fury_swipes`):** Spawns **ONE** capsule hitbox at cast start (`frameIdx: 8`), then `executeCanonicalBossRelease` triggers **THREE separate forward lunges** (at `fire`, `fire+12`, `fire+24`, speed `11.5 px/tick`), pushing Honeybear far past his own hitbox while the capsule never moves or re-arms!
  - **`A03` (`honeybear_honeypot_uppercut`):** Same static-capsule vs `chargeActive` lunge disconnect; `specRange: 220` vs `kpackMaxTipReach062: 159.3px` (`+60.7px` longer than the animated arm!).
  - **`A04` (`honeybear_nova_bees`):** Spawns ellipse telegraph (`rx: 138, ry: 77.3`) + 1-HP `mob_bee` swattable minions + 6 honey glob projectiles (`maxRangePx: 190` — **52px outside** the `138px` telegraph!).
  - **`A05` (`honeybear_thrown_pot`) & `A06` (`honeybear_drum_rings`):** Both suffer from `MOT-01` (telegraph tracks player to `lockFrame`, active honey puddle / drum rings spawn at tick-0 `castTargetX/Y`).

### 3.4 Isoka (`boss_isoka.kpack.json`, scale `0.62`, neutral `175.8px`)
- **`A03` (`isoka_blessed_hammer`):** Catalog calls it `"Blessed Hammer 9-Card Orbit"` (`attackClass: ORBIT_SWARM`, `aoeR: 320`). Actually spawns a `ring_arc` telegraph clamped to `Math.min(260, 320) = 260px` (`damage: 0`), then fires **9 straight-line radial projectiles** (`maxRangePx: 320` — **60px beyond the telegraph**, and they do **NOT** orbit!).
- **`A04` (`isoka_crimson_lunge`):** `specRange: 320` capsule (`kpackMaxTipReach062 = 123.2px`), boss lunges forward with `chargeActive` while capsule stays anchored.
- **`A05` (`isoka_bungee_turn`):** Fires 1 card with `bungeeTurnsLeft: 4` that snaps toward player 4 times mid-flight; its initial capsule telegraph only warns of the first straight segment.
- **`A06` (`isoka_bungee_wall`):** Telegraph is a `circle` (`radius: 150`, `trackPlayer: true`) following the player, while the released hazard is a **perpendicular line segment (`isoka_bungee_wall`)** placed at **stale tick-0 `castTargetX/Y`** — BOTH the shape (circle vs wall) AND the location (lock-frame vs tick-0) contradict the telegraph!

### 3.5 The Conductor (`boss_conductor.kpack.json`, scale `0.62`, neutral `160.7px`)
- **`A01`, `A02`, `A03`, `A05` ("Sine Score" / "Flute Echo" / "Guzheng 3-Way"):** All 4 lack explicit branches in `executeCanonicalBossRelease()` and fall through to the generic linear/spread loop (`boss_director.mjs` L2057) with **`loopAmp: 0`** — so "Sine Score" notes fly in plain straight lines!
- **`A04` (`cond_sonic_howl`):** `aoeR: 345`, but `beginBossAttack` clamps `ring_arc` telegraph to `Math.min(270, 345) = 270px` while radial projectiles travel `345px` (**75px past the telegraph**).
- **`A06` (`cond_taiko_drums`):** Falls into `MULTI_ZONE_EKS`, suffering `MOT-01` (telegraph tracks player, 3 Taiko drum zones detonate around stale tick-0 `castTargetX/Y`).

### 3.6 Later Bosses (Post-Vespa Audit Summary)
- **27 of 175 canonical boss attacks** have NO dedicated execution branch in `executeCanonicalBossRelease()` and drop into generic class loops (`LINEAR_PROJECTILE` / `SPREAD_FAN` / `RADIAL_AOE` / `MELEE` fallback at `boss_director.mjs` L2057–2114), including `conductor` (A01/A02/A03/A05), `dreadnot` (A03/A04/A06 — "Thin Beam" & "Heavy Beam" fire standard single projectiles instead of beams!), `gargantua` (A01/A07), `indie` (A06/A07), `librarian` (A01/A07), `leviathan` (A01/A05), `thorndjinn` (A07), `bananqueen` (A06), `sugarplum` (A01/A07), `hollowwarden` (A02/A07), `sora` (A03), `starweaver` (A01/A03 — "Tracking Telegraph Sunbeam" fires a straight projectile!), `porkking` (A07), and `brinebeard` (A06/A07).
- **3 Regular Pool Insect Bosses (`forge_crimson_hornet`, `forge_broodmother_widow`, `forge_scarab_juggernaut`) + 2 Secret Bosses (`gatekeeper`, `storm`)** are completely absent from `CANONICAL_BOSS_ATTACK_SPECS` and execute `GENERIC_ATTACK_DECK` with generic `mob_shot` / orb fallbacks.
- **5 Bosses locked by `EXCEL_TBD_BOSS_SLOTS`:** `porkking`, `hollowwarden`, `storm`, `crystalwarden` are hard-locked to `A01` only, and `indie` has `A06` hard-locked — even in Rotation 2 and NG+!

---

## 4. Hero Avatar (`Sev` & `SevF`) Motion & Weapon Ownership

- **Baked Art (`core_heroes.kpack.json`):** Contains 14 hero forms (`hero_sev_*`, `hero_sevf_*` across `base, ice, sunfire, swarm, tempest, void, werewolf`), each with only **3 static poses (`idle`, `windup`, `active`)** across 8 directions, `128×74` grid, **0 sockets**, no `GROUND_ANCHOR`.
- **Runtime Rig (`src/game/hero_avatar_rig.mjs`):**
  - Renders Sev at `0.42` scale (`53.5×110.6 px`) and SevF at `0.42` scale (`76.4×102.1 px`).
  - Synthesizes 7 states (`idle`, `walk`, `dash`, `attack_melee`, `attack_cast`, `hit_react`, `dead`) via **procedural Canvas2D affine transforms** (bobbing `offsetY`, tilt `rotation`, squash/stretch `scaleX/scaleY`, 4-frame translucent `dashTrail`, grayscale rotated `idle` sprite for `dead`).
  - Renders equipped `leftHand`, `rightHand`, and `neck` items from `sharedItemIconAtlas` (`32px` icons drawn at `22px` hand / `16px` neck) using hardcoded 8-direction offsets (`SOCKET_OFFSETS_8DIR`) and Z-layering (`HERO_SOCKET_LAYER_Z`: back before body, front after body), plus a Canvas2D arc slash or oval cast muzzle flash (`drawHeroAttackRibbon`).
  - **Limitation:** Player primary weapon attacks ALWAYS fire a **projectile** (`firePlayerPrimary` spawns a projectile into `pools.projectiles` with `maxRangePx = 255..435px` even for Swords/Daggers/Spears/Shields!). The melee slash ribbon is purely cosmetic visual feedback around the hero while actual damage is dealt by the launched projectile.
