# KIZUNA — Unified 38° Orthographic Projection Audit & Pipeline Patch Plan

**Audit Status:** Strictly Read-Only (zero source, script, HTML, or `.kpack.json` files modified).  
**Target Standard:** Unified **38° orthographic camera pitch** (Warcraft III / Dota 2 perspective feel) shared across the headless Three.js `.kpack.json` baker, live custom hero ASCII baker, terrain/obstacle stamps, and Vanilla JS HTML5 Canvas 2D runtime.

---

## 0. Executive Summary & Unified 38° Projection Contract

### Core Mathematical Constants (Single Source of Truth)
All baking and runtime projection code must lock to one immutable constant module (proposed `src/shared/projection_38deg.mjs`):

```js
export const BAKE_PITCH_DEG = 38;
export const PITCH_RAD      = (BAKE_PITCH_DEG * Math.PI) / 180; // 0.6632251 rad
export const FLOOR_SQUASH   = Math.sin(PITCH_RAD);               // 0.6156615 (~0.6157)
export const HEIGHT_SCALE   = Math.cos(PITCH_RAD);               // 0.7880108 (~0.7880)
```

| Coordinate Space | Axis Convention | Formula |
|---|---|---|
| **3D Rig Space (Three.js Baker)** | `+X` right, `+Y` up (height above floor), `+Z` toward South camera; feet center = `(0, 0, 0)` | Camera azimuth `az` around `+Y`, pitch `38°` downward toward `(0, targetY, 0)` |
| **2D World Floor Space (Simulation)** | Flat `(wx, wy)` ground plane (`wz = 0` at floor); all movement, collision radii, and telegraph hitboxes live in un-squashed `(wx, wy)` | `dist = Math.hypot(wx1 - wx2, wy1 - wy2)` |
| **2.5D Screen Projection (Canvas 2D)** | Elevated point `(wx, wy, wz)` -> Canvas world-render space `(sx, sy)` | `sx = wx`, `sy = (wy * FLOOR_SQUASH) - (wz * HEIGHT_SCALE)` |
| **Mouse Unprojection (Screen -> Floor)** | Screen pixel `(mx, my)` with camera `(camX, camY)` -> Floor `(wx, wy)` at `wz = 0` | `wx = mx + camX`, `wy = (my + camY) / FLOOR_SQUASH` |

### Critical Blockers & Audit Headlines
1. **Pitch Fragmentation Today:** Current 3D boss rigs bake at **11°–14°** (`11°` Pip/Pop, `13°` Stage-2/Ronin/Isoka/Lina, `14°` Frost/Moonhowl/Wobble/Honeybear/Vespa/Porkking/Insects), the live custom hero baker (`src/game/live_hero_ascii_baker.mjs`) bakes at **0°** (pure side-on front elevation, no X-tilt!), and 3D terrain architecture (`src/game/terrain_arena_system.mjs`) bakes at **12.6°–14.9°** (`rotation.x = 0.22–0.26 rad`). Meanwhile decorative inner floor telegraphs squash by `0.62–0.64` (implying `~38°–40°`), creating an immediate visual mismatch between upright sprites and foreshortened rings.
2. **Missing Dual 3D + Floor Sockets Across Almost Entire Roster:** Out of **25 dedicated boss packs**, **23 packs (`904` frames each = `20,792` frames)** export **zero 3D `worldPos` coordinates** (2D `pixel`/`cell` only), and **0 of 30 packs** export `floorOffset: [dx_floor, dy_floor]` or `bakePitchDeg` metadata. Only `boss_frost.kpack.json` (896/904 frames) and `boss_moonhowl.kpack.json` (904/904 frames) carry a legacy `world` field, and neither carries `floorOffset`.
3. **SHA-256 Protected Benchmark Baselines (Requires Creator Unlock Sign-Off):** `pipeline/approved_boss_baselines.json` and `scripts/tools/incremental_kpack_baker.mjs:57` SHA-256 lock **6 benchmark boss packs**: `ronin`, `brinebeard`, `frost`, `lina_reverse`, `vespa`, and `moonhowl`. Re-baking all packs to 38° + dual sockets **requires explicit creator sign-off** to regenerate `pipeline/approved_boss_baselines.json` hashes after 38° visual QA. (The 3 permanent archive/DB locks — `pipeline/archive/KIZUNA_CREATOR_SANDBOX.pre_upgrade.html`, `KIZUNA_Complete_Edition.html`, `src/shared/kizuna_items_db_233.mjs` — remain **untouched**.)
4. **38° Ortho Frustum Clipping Confirmed Programmatically:** Measuring every 3D rig across 8 azimuths at `38°`: **7 rigs clip in neutral pose** (`frost`, `ronin`, `lina_reverse`, `forge_broodmother_widow`, `vespa`, `leviathan`, `sugarplum`, `pop` = **8 neutral clips**), and **11 additional rigs clip during attack lunges/overhead poses** (`isoka`, `porkking`, `gargantua`, `librarian`, `thorndjinn`, `hollowwarden`, `sora`, `timeoracle`, `pip`, plus deepened clips on `ronin.A05` at `minNdcY = -1.58` and `vespa.A02` at `maxNdcY = 1.36`). Baking at 38° without auto-fitting `halfHeight` & `targetY` across **neutral + all A01–A07 frames** will slice off heads, weapons, and lunging feet.
5. **Double-Squash Trap Discovered (`wobble_seismic_slam`):** `src/game/boss_director.mjs:1184, 2559` pre-squashes `wobble_seismic_slam` in simulation space (`ry = rx * 0.64`). Applying `FLOOR_SQUASH = 0.6157` globally to `ellipse` telegraphs will double-squash it to `0.394` unless migrated to a world-space `circle`.
6. **Mouse Aim & Camera Inversion Required:** `KIZUNA.html:3958–3961` maps cursor to world 1:1 (`ay = screenY + camY`). Changing the world canvas Y scale to `FLOOR_SQUASH` without dividing by `FLOOR_SQUASH` on mouse pick, loot hover, camera clamp, and minimap viewport will break aiming across the entire arena.

---

## 1. Programmatic Rig & `.kpack.json` Inventory Table

### 1.1 Roster Clarification (28 `BOSS_CATALOG_28` + 2 `SECRET_BOSS_CATALOG` = 30 Bosses)
- **`BOSS_CATALOG_28` (28 entries):**
  - **25 dedicated 3D-baked boss packs** (`models/pack/boss_<id>.kpack.json`, 904 frames each across 8 dirs neutral + 7 attacks × 16 frames × 8 dirs).
  - **3 Forged Insect bosses** (`forge_crimson_hornet`, `forge_broodmother_widow`, `forge_scarab_juggernaut`) packed into `models/pack/core_insects.kpack.json` (32 frames each, baked via `src/shared/kizuna_modular_part_kit.mjs`).
- **`SECRET_BOSS_CATALOG` (2 entries):**
  - `gatekeeper` (`core_secrets.kpack.json` / stub `boss_gatekeeper.kpack.json`, 8 frames of `8×6` 2D ASCII, **no 3D rig**).
  - `storm` (`boss_conductor.kpack.json` proxy / stub `boss_storm.kpack.json`, 8 frames of `8×5` 2D ASCII, **no 3D rig**).
- **Live Custom Hero & Core Packs:**
  - `src/game/live_hero_ascii_baker.mjs` (procedural raycasted 3D ellipsoid/capsule hero baker, `60×82` grid, **0° pitch**).
  - `core_heroes.kpack.json` (14 hero variants, `128×74`, 72 frames/hero, `0` 3D sockets), `core_mobs.kpack.json` (15 mob types, `128×74`, 32 frames/mob, `0` 3D sockets).

### 1.2 Full Programmatic Inventory Matrix (Measured Directly from Three.js Rigs & `.kpack.json` Packs)

> **Column Guide:**  
> `curPitch` = current camera `elevationDeg` in 3D rig source (`0` for live hero baker; `NONE` for 2D stubs).  
> `gaRow / grid` = baked `GROUND_ANCHOR` row/px in existing pack vs `cols×rows` grid (`GA38%` = projected Y-fraction of `(0,0,0)` from top of frame at 38°).  
> `miss3D / totFr` = frames lacking 3D `worldPos` (note: **100% of frames across all 30 bosses lack `floorOffset` and `bakePitchDeg`**).  
> `ortho38Clip` = neutral-pose 8-azimuth NDC bounds (`maxY / minY / max|X|`) at 38° with current `halfHeight (HH)` + recommended `recHH` for `≤0.90` neutral headroom (attack-pose clips noted with `⚠️ATK`).

| Boss / Asset ID | Pack File | Current Pitch | Current `HH` / `tY` | `GROUND_ANCHOR` / Grid (`GA38%`) | Missing 3D Sockets (`miss/tot`) | Ortho 38° Clip Check (`maxY / minY / maxX` -> `recHH`) | Attack Archetypes Used (7 Slots) |
|---|---|---|---|---|---|---|---|
| `frost` 🔒 | `boss_frost.kpack.json` | 14° | `1.40 / 0.90` | `NONE` / `108×60` (`78.7%`) | `8 / 904` (`0` floorOff) | **CLIP (X)** `0.70 / -0.82 / 1.13` -> `1.76` | `LIN:2, RAD:1, ZONE:3, OHK:1` |
| `ronin` 🔒 | `boss_ronin.kpack.json` | 13° | `1.38 / 0.90` | `px 107` / `128×74` (`79.1%`) | `904 / 904` | **CLIP (Top + ⚠️ATK A05 `-1.58`)** `1.22 / -0.71 / 0.44` -> `1.48+` | `LUNGE:2, LIN:2, FAN:1, ZONE:1, OHK:1` |
| `isoka` | `boss_isoka.kpack.json` | 13° | `1.38 / 0.90` | `px 107` / `128×74` (`79.1%`) | `904 / 904` | OK neut / **⚠️ATK CLIP (A04 `-1.15`)** `0.93 / -0.78 / 0.51` -> `1.38+` | `THROW:1, FAN:1, SWARM:1, LUNGE:1, LIN:1, ZONE:1, OHK:1` |
| `moonhowl` 🔒 | `boss_moonhowl.kpack.json` | 14° | `1.40 / 0.90` | `row 58/80` / `128×74` (`78.7%`) | `0 / 904` (`0` floorOff) | OK neut `0.47 / -0.87 / 0.82` -> `1.40` | `FAN:1, BEAM:1, LUNGE:1, SWEEP:1, BUFF:1, ZONE:1, OHK:1` |
| `lina_reverse` 🔒 | `boss_lina_reverse.kpack.json` | 13° | `1.50 / 0.90` | `px 68/108` / `128×74` (`76.8%`) | `904 / 904` | **CLIP (X)** `0.84 / -0.74 / 1.05` -> `1.76` | `LIN:1, RAD:2, ZONE:3, FAN:1` |
| `wobble` | `boss_wobble.kpack.json` | 14° | `1.24 / 0.90` | `px 99` / `128×74` (`82.4%`) | `904 / 904` | OK neut `0.85 / -0.80 / 0.74` -> `1.24` | `SWEEP:1, RAD:1, THROW:1, SLAM:1, ZONE:2, OHK:1` |
| `forge_crimson_hornet` | `core_insects.kpack.json` | 14° | `1.35 / 0.72` | `NONE` / `128×74` (`79.8%`) | `32 / 32` | OK neut `0.52 / -0.40 / 0.85` -> `1.35` | `FAN:1, LIN:1, SWEEP:1, LUNGE:1, RAD:1, SWARM:1, OHK:1` |
| `forge_broodmother_widow` | `core_insects.kpack.json` | 14° | `1.35 / 0.72` | `NONE` / `128×74` (`79.8%`) | `32 / 32` | **CLIP (Bot)** `0.51 / -1.03 / 0.79` -> `1.35 (tY 0.28)` | `FAN:1, LIN:1, SWEEP:1, LUNGE:1, RAD:1, SWARM:1, OHK:1` |
| `forge_scarab_juggernaut` | `core_insects.kpack.json` | 14° | `1.35 / 0.72` | `NONE` / `128×74` (`79.8%`) | `32 / 32` | OK neut `0.52 / -0.92 / 0.67` -> `1.35 (tY 0.37)` | `FAN:1, LIN:1, SWEEP:1, LUNGE:1, RAD:1, SWARM:1, OHK:1` |
| `honeybear` | `boss_honeybear.kpack.json` | 14° | `1.66 / 0.90` | `px 95` / `128×74` (`74.2%`) | `904 / 904` | OK neut `0.78 / -0.64 / 0.84` -> `1.66` | `SWEEP:1, LIN:1, LUNGE:1, RAD:1, ZONE:2, OHK:1` |
| `vespa` 🔒 | `boss_vespa.kpack.json` | 14° | `1.60 / 0.90` | `px 99` / `128×74` (`75.1%`) | `904 / 904` | **CLIP (Top + ⚠️ATK A02 `1.36/-1.10`)** `1.11 / -0.90 / 0.69` -> `1.79+` | `FAN:2, LUNGE:2, LIN:1, SWARM:1, OHK:1` |
| `porkking` | `boss_porkking.kpack.json` | 14° | `1.26 / 0.90` | `px 99` / `128×74` (`81.9%`) | `904 / 904` | OK neut / **⚠️ATK CLIP (A02 `-1.04`, A04 `1.01`)** `0.80 / -0.79 / 0.51` | `SWEEP:1, LUNGE:1, ZONE:1, THROW:1, SWARM:1, SLAM:1, OHK:1` |
| `gargantua` | `boss_gargantua.kpack.json` | 13° | `1.30 / 0.90` | `px 100` / `128×74` (`80.9%`) | `904 / 904` | OK neut / **⚠️ATK CLIP (A03 `-1.10`)** `0.66 / -0.85 / 0.67` | `LIN:1, ZONE:1, LUNGE:2, RAD:1, BUFF:1, OHK:1` |
| `conductor` | `boss_conductor.kpack.json` | 13° | `1.38 / 0.90` | `px 107` / `128×74` (`79.1%`) | `904 / 904` | OK neut `0.79 / -0.72 / 0.48` -> `1.38` | `LIN:2, FAN:2, RAD:1, ZONE:1, OHK:1` |
| `dreadnot` | `boss_dreadnot.kpack.json` | 13° | `1.36 / 0.90` | `px 99` / `128×74` (`79.6%`) | `904 / 904` | OK neut `0.85 / -0.80 / 0.59` -> `1.36` | `LIN:2, BEAM:2, ZONE:2, FAN:1` |
| `indie` | `boss_indie.kpack.json` | 13° | `1.32 / 0.90` | `px 102` / `128×74` (`80.4%`) | `904 / 904` | OK neut `0.85 / -0.72 / 0.40` -> `1.32` | `RAD:1, THROW:1, ZONE:2, SWARM:1, LIN:1, OHK:1` |
| `librarian` | `boss_librarian.kpack.json` | 13° | `1.34 / 0.90` | `px 102` / `128×74` (`80.0%`) | `904 / 904` | OK neut / **⚠️ATK CLIP (A06 `1.07`)** `0.91 / -0.78 / 0.56` | `FAN:1, RAD:2, ZONE:2, LUNGE:1, OHK:1` |
| `brinebeard` 🔒 | `boss_brinebeard.kpack.json` | 13° | `1.42 / 0.90` | `px 107` / `128×74` (`78.3%`) | `904 / 904` | OK neut `0.81 / -0.74 / 0.62` -> `1.42` | `LUNGE:1, THROW:1, ZONE:2, RAD:1, FAN:1, OHK:1` |
| `leviathan` | `boss_leviathan.kpack.json` | 13° | `1.34 / 0.90` | `px 100` / `128×74` (`80.0%`) | `904 / 904` | **CLIP (X)** `0.85 / -0.85 / 1.00` -> `1.48` | `LIN:2, ZONE:3, RAD:1, BUFF:1` |
| `thorndjinn` | `boss_thorndjinn.kpack.json` | 13° | `1.38 / 0.90` | `px 98` / `128×74` (`79.1%`) | `904 / 904` | OK neut / **⚠️ATK CLIP (A01 `1.12`)** `0.94 / -0.71 / 0.71` | `LUNGE:1, THROW:1, ZONE:3, RAD:1, OHK:1` |
| `bananqueen` 🐞 | `boss_bananqueen.kpack.json` | 13° | `1.32 / 0.90` | `px 101` / `128×74` (`80.4%`) | `904 / 904` | OK neut `0.85 / -0.84 / 0.55` -> `1.32` | `ZONE:2, LUNGE:1, BUFF:1, SLAM:1, FAN:1, OHK:1` |
| `sugarplum` | `boss_sugarplum.kpack.json` | 13° | `1.38 / 0.90` | `px 100` / `128×74` (`79.1%`) | `904 / 904` | **CLIP (X + ⚠️ATK A04 `1.15/-1.12`)** `0.95 / -0.88 / 1.04` -> `1.59+` | `LIN:1, RAD:1, SWEEP:1, LUNGE:1, SWARM:1, ZONE:1, OHK:1` |
| `hollowwarden` | `boss_hollowwarden.kpack.json` | 13° | `1.44 / 0.90` | `px 102` / `128×74` (`77.9%`) | `904 / 904` | OK neut / **⚠️ATK CLIP (A06 `-1.04`)** `0.87 / -0.68 / 0.39` | `SWEEP:2, FAN:1, ZONE:1, SWARM:1, LUNGE:1, OHK:1` |
| `sora` | `boss_sora.kpack.json` | 13° | `1.28 / 0.90` | `px 101` / `128×74` (`81.4%`) | `904 / 904` | OK neut / **⚠️ATK CLIP (A01 `1.05`)** `0.88 / -0.80 / 0.51` | `LUNGE:1, THROW:1, FAN:1, SWEEP:1, ZONE:2, RAD:1` |
| `starweaver` | `boss_starweaver.kpack.json` | 13° | `1.36 / 0.90` | `px 102` / `128×74` (`79.6%`) | `904 / 904` | OK neut `0.92 / -0.76 / 0.48` -> `1.36` | `LIN:1, ZONE:3, BEAM:1, RAD:2` |
| `timeoracle` | `boss_timeoracle.kpack.json` | 13° | `1.44 / 0.90` | `px 100` / `128×74` (`77.9%`) | `904 / 904` | OK neut / **⚠️ATK CLIP (A05 `1.14`)** `0.92 / -0.77 / 0.69` | `LIN:1, ZONE:2, BUFF:1, LUNGE:1, FAN:1, RAD:1` |
| `pip` | `boss_pip.kpack.json` | 11° | `1.24 / 0.90` | `px 107` / `128×74` (`82.4%`) | `904 / 904` | OK neut / **⚠️ATK CLIP (A02 `-0.99`)** `0.76 / -0.56 / 0.91` | `RAD:3, LUNGE:1, SWARM:2, THROW:1` |
| `pop` | `boss_pop.kpack.json` | 11° | `1.24 / 0.90` | `px 106` / `128×74` (`82.4%`) | `904 / 904` | **CLIP (X)** `0.66 / -0.65 / 1.00` -> `1.37` | `RAD:4, SWARM:2, THROW:1` |
| `gatekeeper` *(Secret)* | `core_secrets.kpack.json` / `boss_gatekeeper.kpack.json` | `NONE` (2D) | `-` | `NONE` / `8×6` stub | `8 / 8` (No 3D rig) | `NO_3D_RIG` (needs Forge 3D rig or 2D ground anchor) | `FAN:1, LIN:1, SWEEP:1, LUNGE:1, RAD:1, SWARM:1, OHK:1` |
| `storm` *(Secret)* | `boss_conductor.kpack.json` / `boss_storm.kpack.json` | `NONE` (2D) | `-` | `NONE` / `8×5` stub | `8 / 8` (No 3D rig) | `NO_3D_RIG` (proxies `conductor` 3D rig at runtime) | `FAN:1, LIN:1, SWEEP:1, LUNGE:1, RAD:1, SWARM:1, OHK:1` |
| **Live Hero Baker** | `src/game/live_hero_ascii_baker.mjs` | **0°** | `Y∈[0, 2.04]` | Row `~78/82` (`footYRatio`) | Runtime 2D canvas | Needs 38° X-pitch rotation `(y', z') = rotX(y, z, 38°)` | Player hero (`sev`/`sevf`) + weapon sockets |
| **Core Heroes (14)** | `core_heroes.kpack.json` | 14° | `1.32 / 0.85` | `NONE` / `128×74` | `1,008 / 1,008` | Needs 38° re-bake + `GROUND_ANCHOR` + `RIGHT_HAND` dual socket | Player class skins |
| **Core Mobs (15)** | `core_mobs.kpack.json` | 14° | `1.32 / 0.85` | `NONE` / `128×74` | `480 / 480` | Needs 38° re-bake + `GROUND_ANCHOR` + dual sockets | Arena wave mobs |

> 🔒 = SHA-256 protected in `pipeline/approved_boss_baselines.json`.  
> 🐞 = Rig hygiene note: `bananqueen` emits a Three.js warning `THREE.Object3D.add: object can't be added as a child of itself` on `BQ_SCEPTRE_HILT_L` (`stage2_remaining_part2_3d.mjs`) — worth fixing during Phase 1 re-bake.

---

## 2. Shared Attack Archetype & Engine Handler Breakdown (All 210 Catalogued Attacks)

All **210 canonical boss attacks** (`30 bosses × 7 slots` in `src/game/boss_attack_catalog.mjs`) route through **12 `attackClass` enums** backed by **4 core engine handler families** in `src/game/boss_director.mjs`, `src/game/combat_engine.mjs`, and `src/game/arena_renderer.mjs`. Fixing these 4 shared handlers resolves **~93% of attacks systematically** with zero per-attack hacks.

### Distribution of All 210 Attacks by `attackClass`
| Handler Family | `attackClass` Values | Attack Count | % of 210 | Shared Code Paths |
|---|---|---:|---:|---|
| **A. Projectiles, Fans, OHK Lanes & Boomerangs** | `LINEAR_PROJECTILE` (24), `SPREAD_FAN` (20), `OHK_CORRIDOR` (22), `THROW_RETRIEVE` (9) | **75** | 35.7% | `resolveLinearOrFanRaySpec`, `beginBossAttack`, `spawnCanonicalBossProj`, `executeCanonicalBossRelease`, `arena_renderer.mjs:2083–2295` |
| **B. Beam Corridors** | `BEAM_CORRIDOR` (4) + 7 beam-named `OHK_CORRIDOR`/`TARGETED_ZONE` attacks | **4** (+7) | 1.9% | `boss_director.mjs:3085–3105`, `drawTelegraphShape` (`capsule`), `arena_renderer.mjs` |
| **C. Forward Stabs, Thrusts, Lunges & Melee Cleaves** | `MELEE_LUNGE` (24), `MELEE_SWEEP` (13) | **37** | 17.6% | `boss_director.mjs:2380–2660`, `drawTelegraphShape` (`capsule`, `ring_arc`, `roninA01`, `honeybearA01`, `wobbleA01`) |
| **D. Ground / Radial / Descending Zones, Swarms & Buffs** | `TARGETED_ZONE` (41), `RADIAL_AOE` (30), `ORBIT_SWARM` (15), `SELF_BUFF` (5), `LEAP_SLAM` (3) | **94** | 44.8% | `spawnTelegraphHitbox`, `spawnAttackZone`, `drawTelegraphShape` (`circle`, `ellipse`), `drawSandboxAttackZones` (`arena_renderer.mjs:460–743`) |
| **Total** | **12 classes** | **210** | **100%** | |

---

### Family A: Projectiles, Spread Fans, OHK Corridors & Throw-Retrieve (75 Attacks)
- **Current Desyncs (Exact File/Line):**
  1. **Origin Mismatch (`boss_director.mjs:2228–2320, 2750–2810`):** `beginBossAttack` and `spawnCanonicalBossProj` spawn telegraphs and projectiles at `(boss.x, boss.y)` (torso center) + flat `16–28px` radial offset instead of dual-socket floor coordinates `(boss.wx + socket.worldPos[0], boss.wy + socket.worldPos[2])`.
  2. **Hardcoded Flat Shadow & Ignored `elevationZ` (`arena_renderer.mjs:2182, 2275–2285`):** Every projectile renders its contact shadow at `pr.y + 18` (`const elevationPx = 18;`) and renders its sprite at `(pr.x, pr.y)`, completely ignoring `pr.elevationZ`!
  3. **No Elevation Descent on Aimed/Slam Projectiles:** Projectiles spawned from elevated hands/staves (`wz ≈ 35–65px` in world units) stay visually detached above the squashed floor corridor unless `wz` linearly interpolates down to `0–8px` at target distance / impact.
- **Unified 38° Fix:**
  - Read `socket.worldPos` (`[x, y, z]` in rig meters scaled by entity render scale) at the fire frame:
    - Floor centerline & telegraph anchor: `wx = boss.wx + worldPos[0]`, `wy = boss.wy + worldPos[2]`.
    - Initial projectile altitude: `pr.wz = Math.max(0, worldPos[1])`, `pr.targetWz = spec.groundsAtImpact ? 4 : Math.min(14, pr.wz * 0.35)`.
  - Render shadow strictly at `(pr.wx, pr.wy * FLOOR_SQUASH)` with `scale = 1 / (1 + pr.wz * 0.006)`.
  - Render projectile sprite lifted by `sy = pr.wy * FLOOR_SQUASH - pr.wz * HEIGHT_SCALE`.
  - Collision stays strictly in flat `(wx, wy)` with a generous Z-band acceptance window (`wz <= 72`) so any projectile visually inside its floor corridor registers cleanly.

### Family B: Beam Corridors (4 `BEAM_CORRIDOR` + 7 Beam OHKs/Zones)
- **Catalogued Attacks:** `moonhowl.A02`, `dreadnot.A03`, `dreadnot.A04`, `starweaver.A03` (`BEAM_CORRIDOR`); plus `starweaver.A04/A05`, `forge_crimson_hornet.A07`, `forge_broodmother_widow.A07`, `forge_scarab_juggernaut.A07`, `gatekeeper.A07`, `storm.A07`.
- **Current Desync (`boss_director.mjs:3085–3105`):** `BEAM_CORRIDOR` currently spawns **3 staggered discrete projectiles** down an un-squashed capsule rather than rendering a continuous elevated-to-floor beam!
- **Unified 38° Fix:**
  - Anchor the floor telegraph (`capsule`) at `floorOffset` (`wz = 0`) squashed by `FLOOR_SQUASH = 0.6157`.
  - Add a shared `renderElevatedBeamRibbon(ctx, beam)` pass:
    - **Start point:** elevated `muzzleOffset` `(boss.wx + dx_m, boss.wy * FLOOR_SQUASH + dy_m)`.
    - **End point:** floor endpoint `(endWx, endWy * FLOOR_SQUASH - 8 * HEIGHT_SCALE)`.
    - **Ground-burn / scorch & spark strip:** stroked along `wz = 0` from `(startWx, startWy * FLOOR_SQUASH)` to `(endWx, endWy * FLOOR_SQUASH)` so the player reads exact hit geometry on the floor while visually seeing the beam descend from the boss's weapon/eye/mouth.

### Family C: Forward Stabs / Thrusts, Melee Lunges & Melee Cleaves (37 Attacks)
- **Current Desyncs:**
  1. **Un-squashed Capsules & Arcs (`arena_renderer.mjs:960–1081`):** `capsule`, `ring_arc`, `swept_multi_capsule`, and `obb` draw 1:1 in screen space instead of under `scale(1, FLOOR_SQUASH)`.
  2. **Horizontal Slash Ribbons Un-squashed (`arena_renderer.mjs:790–895`):** `roninA01` crescent ribbon and `honeybearA01` claw-sweep ribbons draw un-squashed arcs, making horizontal cuts look tilted vertically toward the camera.
  3. **Elevated Thrusts Lack Ground-Plane Causality:** Forward thrusts (`MELEE_LUNGE`) hold weapons at chest/head height (`wz ≈ 45–95px`), visually floating above the floor capsule with no dust wake or floor scrape connecting weapon to hitbox.
- **Unified 38° Fix:**
  - Anchor lunge/cleave telegraphs at `floorOffset` (`wz = 0`) squashed by `0.6157` (see Pre-Mortem #4 transform order).
  - Squash all horizontal slash/cleave ribbons vertically by `0.6157` (lifted by `weaponWz * HEIGHT_SCALE`) and add a faint ground-wake/dust shear ribbon along `wz = 0` directly beneath forward stabs/lunges.
- **Programmatic Audit of 3D Rig Thrust/Lunge Animations (Flat/High vs Properly Dipped):**
  Measured real Three.js `WEAPON_TIP_R` / `RIGHT_HAND` world-Y height at neutral (`neutY`) vs active strike frames (`peakY`, `f = 7..8`) across thrust rigs:

| Boss & Slot | Attack Name | `neutY (m)` | `peakY (m)` | `ΔY (m)` | Audit Verdict |
|---|---|---:|---:|---:|---|
| **`hollowwarden.A06`** | Spectral Phalanx Dash | `1.33` | `2.66` | **`+1.33`** | **FLAG (Severe High/Upward)** — blade floats overhead during forward dash; add downward pitch dip (`-0.55 rad`) |
| **`thorndjinn.A01`** | Extending Oaken Arm Punch | `0.78` | `1.90` | **`+1.12`** | **FLAG (High)** — arm extends upward instead of waist-level; dip arm pitch `-0.35 rad` |
| **`gargantua.A03`** | Falcon Punch Windup | `1.02` | `2.05` | **`+1.03`** | **FLAG (High)** — punches above shoulder; dip torso/fist `-0.30 rad` toward floor lane |
| **`timeoracle.A05`** | Gear Rush Melee Smash | `1.24` | `1.63` | **`+0.39`** | **FLAG (High)** — weapon stays elevated during rush; add `-0.28 rad` forward dip |
| **`gargantua.A04`** | Falcon Kick Strike | `1.02` | `1.32` | **`+0.30`** | **FLAG (High)** — dips insufficient for 38° visual floor read |
| **`sugarplum.A04`** | Magic Wand Lunge Swipe | `1.13` | `1.40` | **`+0.27`** | **FLAG (High)** — wand lifts during lunge instead of dipping |
| **`pip.A02`** | Duo Charge / Chain Swing | `1.18` | `1.19` | **`+0.01`** | **FLAG (Flat)** — completely level thrust; dip `-0.20 rad` |
| **`librarian.A06`** | Giant Tome Lunge Swipe | `1.78` | `1.76` | **`-0.02`** | **FLAG (Flat High)** — stays at `1.76m` height; lower strike arc toward `1.15m` |
| **`porkking.A02`** | Rolling Boar Tusk Charge | `1.45` | `1.37` | **`-0.08`** | **FLAG (Flat)** — stays chest-high; dip tusk charge `-0.22 rad` |
| `porkking.A04` | Butcher's Meat-Hook Pull | `1.45` | `1.28` | `-0.17` | Borderline — acceptable if tethered from `muzzleOffset` down to floor hook |
| `bananqueen.A03` | Banana Sceptre Lunge Swipe | `2.05` | `1.43` | `-0.62` | **OK** — dips clearly downward into strike plane |
| `sora.A01` | Keyblade Slide Dash | `2.00` | `1.29` | `-0.71` | **OK** — strong downward lunge dip |
| `ronin.A01/A05`, `isoka.A04`, `vespa.A02/A06/A07` | Batch-1 Lunges/Stingers | *(no named `WEAPON_TIP_R` Object3D in rig)* | — | — | **FLAG (Missing 3D Socket Node)** — attach explicit `WEAPON_TIP_R` / `STINGER_TIP` child Object3Ds in `batch1_five_bosses_3d.mjs` and verify downward thrust angle during Phase 1 |

### Family D: Ground, Radial & Descending Zones, Swarms & Buffs (94 Attacks)
- **Current Desyncs (`arena_renderer.mjs:460–743`, `drawSandboxAttackZones`):**
  1. **Mixed Squash Factors:** `frost_ice_spire` (`line 510`) draws `radius * 0.62`; `lina_light_strike` / `meteor_strike` draws an **un-squashed `ctx.arc`** (`line 625`) for the outer hit ring, a `0.62` inner lock ring (`line 634`), and a `0.66` crater (`line 678`); generic zones (`line 721`) draw an **un-squashed `ctx.arc`**; `frost_crystal_ohk` (`line 537`) draws an **un-squashed hexagon**!
  2. **Descending Projectiles/Meteors (`lina_light_strike` `lines 645–647`, `frost_blizzard` `lines 465–485`):** `dropH = (1 - prog) * 260` uses raw vertical pixels rather than `wz * HEIGHT_SCALE`, and ground shadow ellipse (`line 641`) uses `0.45` instead of `FLOOR_SQUASH`.
- **Unified 38° Fix:**
  - Draw ALL outer & inner ground zone rings/polygons/craters with `ry = radius * FLOOR_SQUASH` (or inside a `scale(1, FLOOR_SQUASH)` transform) so every single ground AoE matches flat `(wx, wy)` circle collision at 38°.
  - Drive descending icicles, meteors, starfall, and purple tomatoes via `wz(t) = lerp(startWz, 0, prog)` projected to `sy = wy * FLOOR_SQUASH - wz * HEIGHT_SCALE`, landing on exact `(wx, wy * FLOOR_SQUASH)` at impact frame.

### Genuine Custom Outliers (Explicitly Catalogued — Require Targeted Fixes Beyond Shared Handlers)
| Boss & Attack | Custom Code Location | Specific 38° Adjustment Needed |
|---|---|---|
| **`wobble.A01`** (Staff Sweep) | `arena_renderer.mjs:755–792` (`wobbleA01`) | Convert custom arc/sweep ribbon to `scale(1, FLOOR_SQUASH)` before `rotate`. |
| **`wobble.A04`** (Seismic Floor Smack) | `boss_director.mjs:1184, 2559` | **CRITICAL DOUBLE-SQUASH FIX:** Remove pre-baked `ry = rx * 0.64` in simulation; emit true world `circle` (`radius: slamRx`) so global `FLOOR_SQUASH` renders `0.6157` once. |
| **`ronin.A01`** (Iaijutsu Horizon Cut) | `arena_renderer.mjs:835–895` (`roninA01`) | Wrap crescent slash ribbon + swept multi-capsule telegraph in `scale(1, FLOOR_SQUASH)` before `rotate`. |
| **`honeybear.A01 / A03`** | `arena_renderer.mjs:795–834` (`honeybearA01`) | Squash claw-swipe cone + slash trails by `FLOOR_SQUASH`; anchor honeypot puddle rings to `FLOOR_SQUASH`. |
| **`frost.A01–A07`** | `arena_renderer.mjs:460–548` | Unify blizzard hail drop (`wz -> 0`), spire base ellipse (`0.6157`), and `frost_crystal_ohk` hex polygon (`scale(1, FLOOR_SQUASH)`). |
| **`lina_reverse.A03–A05`** | `arena_renderer.mjs:614–714` | Replace `ctx.arc` on `lina_light_strike` / `meteor_strike` outer ring (`line 625`) with `ellipse(..., r, r * FLOOR_SQUASH)` and unify crater `0.66 -> 0.6157`. |
| **`isoka.A01 / A03 / A05 / A06`** | `arena_renderer.mjs:551–611, 2151–2180` | Project `isoka_bungee_wall` endpoints `(x, y * FLOOR_SQUASH)` to `(x2, y2 * FLOOR_SQUASH)`; lift elastic tether ribbon from boss `muzzleOffset` to pinned card elevation. |
| **`brinebeard.A02 / A04`** | `arena_renderer.mjs:2101–2149` | Anchor chain-hook tether start to elevated `muzzleOffset` (hand) and end to anchor projectile `(wx, wy * FLOOR_SQUASH - wz * HEIGHT_SCALE)`, with chain shadow on `wz = 0`. |
| **`vespa.A01 / A04 / A05`** | `boss_director.mjs` + `arena_renderer.mjs` | Orbiting hornet/bee swarm orbits in flat `(wx, wy)` at `wz = 36` (`HEIGHT_SCALE` lift) with matching `wz = 0` shadows so orbit ellipse visually reads at 38°. |
| **`moonhowl.A01 / A02 / A04`** | `boss_director.mjs` | `A02` sonic beam upgraded to continuous `renderElevatedBeamRibbon` from `MOUTH_CAST` socket down to floor strip. |
| **`indie.A01`** | `boss_director.mjs` + `arena_renderer.mjs` | Radial wave / whip tether anchored to `WEAPON_TIP_R` dual socket + squashed floor ring. |

---

## 3. All 5 Pre-Mortem Checks (Exact File Paths, Line Numbers & Math)

### Pre-Mortem #1: Arena, Terrain, Camera & Mouse Aim Projection Sync
- **Mouse Picking & Loot Hover (`KIZUNA.html:3956–3968`):**
  - *Current:* `ax = ((e.clientX - rect.left) / rect.width) * viewW + camX; ay = ((e.clientY - rect.top) / rect.height) * viewH + camY;`
  - *Required 38° Fix:* Convert screen-space Y back to flat world floor `wy` via:
    ```js
    const wx = ((e.clientX - rect.left) / rect.width) * viewW + camX;
    const wy = (((e.clientY - rect.top) / rect.height) * viewH + camY) / FLOOR_SQUASH;
    ```
    Both `combat.input.aimY` and `groundDrops` hover (`Math.hypot(wx - d.wx, wy - d.wy) <= 28`) MUST use unprojected `(wx, wy)` so clicking/aiming at a floor telegraph or loot orb never drifts vertically.
- **Camera Pan Clamping & Follow (`src/game/combat_engine.mjs:478–489`, `src/game/arena_renderer.mjs:1447–1466`):**
  - *Current:* `maxCamY = Math.max(0, arenaH - viewH)`, `camera.y = clamp(player.y - viewH * 0.5)`.
  - *Required 38° Fix:* In screen-Y space, the projected arena height is `arenaScreenH = arenaH * FLOOR_SQUASH`. Therefore:
    ```js
    const maxCamY = Math.max(0, Math.round(arenaH * FLOOR_SQUASH) - viewH);
    state.camera.y = clamp(state.player.wy * FLOOR_SQUASH - viewH * 0.5, 0, maxCamY);
    ```
    *Note on Arena Size:* Because `FLOOR_SQUASH = 0.6157`, if `arenaH` stays at `1140px`, `arenaScreenH = 702px` (smaller than `viewH = 760px`). Either keep `arenaH >= Math.ceil(viewH / FLOOR_SQUASH) ≈ 1240px` (current wave arenas are `1400–2200px`, so most waves fit cleanly, but verify minimum `arenaH >= 1320` in `buildArenaLayoutForWave`).
- **Obstacle & Entity Frustum Culling (`src/game/arena_renderer.mjs:1516, 1801`):**
  - *Current:* Checks `ob.y + 220 < camY || ob.y - 220 > camY + viewH` using raw `ob.y`.
  - *Required 38° Fix:* Compare projected `obScreenY = ob.wy * FLOOR_SQUASH` against `[camY - 220, camY + viewH + 220]`.
- **Tactical Minimap Viewport Rect (`src/game/arena_renderer.mjs:2619`):**
  - *Current:* `ctx.strokeRect(mapX + camX * sx, mapY + camY * sy, Math.min(mapW, viewW * sx), Math.min(mapH, viewH * sy))`.
  - *Required 38° Fix:* Minimap is drawn in flat `(wx, wy)` coordinates (`sy = mapH / arenaH`), so camera top-Y in world units is `camY / FLOOR_SQUASH` and visible world height is `viewH / FLOOR_SQUASH`:
    ```js
    ctx.strokeRect(
      mapX + camX * sx,
      mapY + (camY / FLOOR_SQUASH) * sy,
      Math.min(mapW, viewW * sx),
      Math.min(mapH, (viewH / FLOOR_SQUASH) * sy)
    );
    ```
- **Terrain & Obstacle Visual Sync (`src/game/terrain_arena_system.mjs`):**
  - `getBiomeArchitectureStamp` (`lines ~52–145`): Currently bakes 3D corner pillars/walls with `root.rotation.x = 0.26` (`14.9°`) / `0.22` (`12.6°`). Update to **`BAKE_PITCH_DEG = 38`** (`rotation.x = PITCH_RAD` or `createCameraForRig({ elevationDeg: 38 })`).
  - `getHdAsciiObstacleStamp` (`lines ~460–610`): Analytical 2D/3D cylinder pillar baker currently uses ad-hoc `ellipseBottom` ratio; lock top/bottom ellipse aspect strictly to `FLOOR_SQUASH = 0.6157` and cylinder height projection to `HEIGHT_SCALE = 0.7880`.
  - `drawScrollingBiomeFloor` (`lines ~950–1135`): Flagstone tiles (`rowH = 64, colW = 128`) must squash row height to `rowH * FLOOR_SQUASH` (`~39.4px`), and arena floor astrolabe/oath circles (`oathR`) MUST draw as `ellipse(cx, cy * FLOOR_SQUASH, r, r * FLOOR_SQUASH)` instead of un-squashed `arc`.

### Pre-Mortem #2: Y-Sort & Layer Ordering
- **Current Layer Order (`src/game/arena_renderer.mjs:1467–2465`):**
  - Layer 1: Scrolling Biome Floor (`1467`)
  - Layer 2: Biome Architecture / Wall Framing (`1500`)
  - Layer 4: Floor Telegraphs (`drawTelegraphShape`, `1580`)
  - Layer 4.5: Ground Attack Zones (`drawSandboxAttackZones`, `1670`)
  - Layer 7: Entity Ground Shadows (`1726–1754`)
  - Layer 8/9: Y-Sorted Standing Actors (`drawActors`: Obstacles + Hero + Boss + Mobs, `1787–2080`)
  - Layer 10: Projectiles & Tethers (`2083–2300`)
- **Finding:** Telegraphs (Layer 4) and ground zones (Layer 4.5) are **already strictly below** standing actors (Layer 8/9) — good!
- **Bug to Fix in `drawActors` (`1793, 1806, 1817`):** Currently sorts by `en.y + FOOT_OFFSET_Y` (`+36` hero, `+44` boss, `+24` mob, `+10` obstacle) because simulation `(x, y)` is torso center. Once refactored to `GROUND_ANCHOR`, **every actor, boss, mob, and obstacle sorts strictly by `actor.wy`** (their exact ground contact line), guaranteeing zero pop-through when walking closely behind or in front of bosses and pillars.
- **Projectile Depth Note:** Keep fast lethal projectiles in Layer 10 (above actors) for combat readability (Dota 2 / PoE standard), while drawing projectile **ground shadows** in Layer 7 (strictly above floor telegraphs, below actors' bodies).

### Pre-Mortem #3: Foot Hurtbox Tightness & Obstacle Collision Sync
- **Current Desync (`combat_engine.mjs:374, 1967, 2202, 2451, 2846`, `arena_renderer.mjs:1738, 1855, 2075`):**
  - Simulation `(p.x, p.y)` and `(en.x, en.y)` currently represent **torso center** (`36px` above hero feet, `44px` above boss feet, `24px` above mob feet), while `obstacles` (`ob.x, ob.y`) sit near the pillar base (`ob.y + 4`).
  - Result: When the hero's feet stand *outside* a floor telegraph ring (below it on screen), the hero's torso `(p.x, p.y)` is still `36px` higher inside the ring and takes a "phantom hit"! Conversely, standing visually *inside* the bottom rim of a telegraph misses because the torso is shifted up.
- **Required 38° Fix:**
  - Move `(wx, wy)` of hero, bosses, mobs, and obstacles strictly to **`GROUND_ANCHOR (wz = 0)`** between the character's feet.
  - Anchor sprite blitting so the sprite's baked `GROUND_ANCHOR` pixel aligns directly onto `(wx, wy * FLOOR_SQUASH)`.
  - Export torso visual center offset separately as `centerOffsetY` (used ONLY for HP bars, floating damage text, status badges, and aim-assist lock reticles — NEVER for floor collision).
  - Keep foot hurtbox radii tight in flat `(wx, wy)` (`HERO: 15px` with `HITBOX_FORGIVENESS_SCALE`, `SMALL_MOB: 14px`, `REGULAR_MOB: 22px`, `BOSS: 36–48px` matching foot-shadow ellipse width) so the visual foot shadow on the ground IS the hurtbox!

### Pre-Mortem #4: Canvas Transform Order (`scale` Before `rotate`) & Double-Squash Audit
- **Mathematical Proof:** To project a rotated flat floor shape (capsule, OBB, sector, swept arc, ring arc) centered at `(wx, wy)` with world heading `worldAngle` onto a 38° orthographic screen:
  ```js
  // CORRECT ORDER: translate to projected ground point -> squash Y -> rotate in flat world space
  ctx.save();
  ctx.translate(wx, wy * FLOOR_SQUASH);
  ctx.scale(1, FLOOR_SQUASH);
  ctx.rotate(worldAngle);
  // Draw shape in true un-squashed world coordinates (length L, halfWidth W, radius R)!
  ctx.restore();
  ```
  *Why `rotate` BEFORE `scale` is wrong:* Calling `ctx.rotate(worldAngle)` then `ctx.scale(1, 0.6157)` squashes the shape along its *local* perpendicular axis instead of the screen's vertical axis, turning an East–West beam skinny and a North–South beam fat!
- **Stroke Width Compensation Note:** Because `ctx.scale(1, FLOOR_SQUASH)` thins horizontal strokes slightly (`0.6157×`), either draw crisp borders with `lineWidth / Math.sqrt(FLOOR_SQUASH)` or project path vertices via `projectFloor(wx, wy)` when uniform pixel stroke width is desired.
- **Double-Squash Audit Results across Codebase:**
  - **FOUND (Critical):** `wobble_seismic_slam` (`boss_director.mjs:1184, 2559`) pre-squashes `ry = Math.round(slamRx * 0.64)` into `shape.kind === 'ellipse'`. Must convert to `shape.kind = 'circle', radius: slamRx` before enabling global `FLOOR_SQUASH`.
  - **FOUND (Decorative Inner Rings):** `drawTelegraphShape` (`arena_renderer.mjs:980–1065`) and `drawSandboxAttackZones` (`lines 510, 634, 678`) hardcode `0.62–0.66` on inner decorative ellipses while outer hit rings use `ctx.arc` (1:1). All must be unified to a single `scale(1, FLOOR_SQUASH)` pass so inner and outer rings are concentric circles in world space.

### Pre-Mortem #5: Ortho 38° Frustum Clipping Check (Neutral + Attack Poses)
- **Root Cause at 38° Pitch:** Increasing orthographic camera pitch from `13°` to `38°` changes projected vertical NDC from:
  $$y_{\text{proj}} = (y - \text{targetY})\cos\theta - z\sin\theta$$
  Because $\sin 38^\circ = 0.6157$ (vs $\sin 13^\circ = 0.2250$, a **2.74× jump** in depth-to-Y coupling!), any wide rig (`frost`, `lina_reverse`, `leviathan`, `sugarplum`, `pop`, `forge_broodmother_widow`) or forward-lunging attack (`lungeZ = +0.44m..+0.56m`) projects dramatically further down/up on screen.
- **Measured Clipping Tally (Programmatic Scan):**
  - **8 rigs clip at 38° even in Neutral Pose:** `frost` (`X=1.13`), `ronin` (`Y=+1.22`), `lina_reverse` (`X=1.05`), `forge_broodmother_widow` (`Y=-1.03`), `vespa` (`Y=+1.11`), `leviathan` (`X=1.00`), `sugarplum` (`X=1.04`), `pop` (`X=1.00`).
  - **11+ rigs clip at 38° during Peak Attack Frames (`f = 4, 8`):** `ronin.A05` (`Y=-1.58`!), `vespa.A02` (`Y=+1.36 / -1.10`), `isoka.A04` (`Y=-1.15`), `sugarplum.A04` (`Y=+1.15 / -1.12`), `timeoracle.A05` (`Y=+1.14`), `thorndjinn.A01` (`Y=+1.12`), `gargantua.A03` (`Y=-1.10`), `librarian.A06` (`Y=+1.07`), `sora.A01` (`Y=+1.05`), `porkking.A02` (`Y=-1.04`), `hollowwarden.A06` (`Y=-1.04`).
- **Automatic Baker Frustum-Safety Rule (Phase 1):**
  Instead of hand-tuning 28 `halfHeight` numbers, the 38° baker must run a **2-pass auto-fit envelope** per rig before rasterization:
  1. **Pass 1 (Bounds Sweep):** Sample neutral + all 7 attack clips (`f = 0..15`) across all 8 azimuths at `elevationDeg = 38`, recording global `maxAbsCamX`, `maxCamY`, and `minCamY` in camera space.
  2. **Pass 2 (Locked Per-Boss Camera):** Set `targetY` to center `(minCamY + maxCamY) * 0.5` and set `halfHeight = Math.max(baseHalfHeight, spanY / 1.80, maxAbsCamX / (0.90 * aspect))` (10% safety margin -> guaranteed `|ndc| <= 0.90` on every frame of every clip, with zero scale jitter between neutral and attack frames!).
  3. Record `{ bakePitchDeg: 38, halfHeight, targetY, pxPerMeter, groundAnchorPx, centerOffsetY }` in the `.kpack.json` header so runtime sprite scaling remains consistent across bosses regardless of padding headroom!

---

## 4. Ordered 4-Phase Pipeline-Level Patch Plan (Awaiting Creator Approval)

### Phase 1: Three.js Baker Standardization, Dual 3D/Floor Sockets & Full Pack Re-Bake
**Scope:**
1. Create shared constant & projection module `src/shared/projection_38deg.mjs` (`BAKE_PITCH_DEG = 38`, `FLOOR_SQUASH`, `HEIGHT_SCALE`, `worldToScreen`, `screenToWorldFloor`).
2. Update `src/shared/kizuna_modular_part_kit.mjs` (`createCameraForRig`, `sampleRigSockets`) and the boss baking pipeline (`scripts/build_kpack_runtime.mjs` + boss 3D bake entrypoints) to:
   - Enforce global `BAKE_PITCH_DEG = 38` (+Y up, +Z toward camera).
   - Run the **2-pass frustum-safe auto-fit** (`|ndc| <= 0.90` across neutral + all A01–A07 frames × 8 azimuths) and export `pxPerMeter` so larger frustum padding never shrinks a boss visually in-game.
   - Attach missing named 3D weapon-tip socket `Object3D`s to Batch-1 rigs (`ronin`, `isoka`, `wobble`, `honeybear`, `vespa`) and fix `bananqueen`'s `BQ_SCEPTRE_HILT_L` self-parenting warning.
   - Apply downward thrust pitch dips (`-0.20` to `-0.55 rad`) to the **9 flagged flat/high 3D thrust animations** (`hollowwarden.A06`, `thorndjinn.A01`, `gargantua.A03/A04`, `timeoracle.A05`, `sugarplum.A04`, `pip.A02`, `librarian.A06`, `porkking.A02`).
   - Export dual sockets per frame & facing angle relative to `GROUND_ANCHOR (0, 0, 0)`:
     ```json
     {
       "worldPos": [x, y, z],
       "muzzleOffset": [dx_px, dy_px],
       "floorOffset": [dx_floor_px, dy_floor_px]
     }
     ```
   - Write header metadata `{ bakePitchDeg: 38, groundAnchorPx: [gx, gy], centerOffsetY, pxPerMeter }` into every `.kpack.json`.
3. Update `src/game/live_hero_ascii_baker.mjs` to apply 38° X-axis pitch rotation to all 3D landmarks/raycasts (`y' = y*cos38 - z*sin38`, `z' = y*sin38 + z*cos38`) and return exact `groundAnchorPx`, `centerOffsetY`, and dual `WEAPON_TIP_R` offsets.
4. **Baseline Gate:** With creator sign-off, re-bake all 25 boss packs + `core_insects.kpack.json` (3 forged insects) + `core_heroes.kpack.json` + `core_mobs.kpack.json`, run a programmatic 0-clipping / 100%-dual-socket validator, and update `pipeline/approved_boss_baselines.json` SHA-256 hashes for the 6 benchmark bosses. *(Also note whether `gatekeeper`/`storm` stubs should remain 2D ground-anchored or be upgraded to modular 3D Forge rigs.)*

### Phase 2: Runtime 38° Projection, `GROUND_ANCHOR` Simulation & Camera/Input Inversion
**Scope:**
1. Refactor entity world coordinates `(wx, wy)` in `src/game/combat_engine.mjs`, `src/game/boss_director.mjs`, and `src/game/terrain_arena_system.mjs` so `(x, y)` is strictly **`GROUND_ANCHOR (wz = 0)`** between feet for player, bosses, mobs, loot drops, and obstacles.
2. Update `src/game/arena_renderer.mjs`:
   - Blit every sprite anchored by its baked `groundAnchorPx` directly onto `(wx, wy * FLOOR_SQUASH)`.
   - Position HP bars, status badges, and floating combat text using `centerOffsetY`.
   - Simplify Y-sort in `drawActors` to pure `actor.wy`.
   - Fix obstacle culling (`ob.wy * FLOOR_SQUASH`) and minimap viewport rect (`camY / FLOOR_SQUASH`, `viewH / FLOOR_SQUASH`).
3. Update `KIZUNA.html:3951–3968` mouse picking & loot hover to invert `wy = (screenY + camY) / FLOOR_SQUASH`, and update `snapCameraToPlayer` (`combat_engine.mjs:478–489`) to follow `player.wy * FLOOR_SQUASH` clamped to `arenaH * FLOOR_SQUASH - viewH`.
4. Sync `src/game/terrain_arena_system.mjs`: re-bake 3D corner architecture at `38°`, lock analytical pillar stamps to `FLOOR_SQUASH / HEIGHT_SCALE`, and squash scrolling floor flagstones & oath/astrolabe rings by `FLOOR_SQUASH`.

### Phase 3: Unified Telegraph Squash, Transform Order Fix & Socket-Anchored Origins
**Scope:**
1. Fix `drawTelegraphShape` (`src/game/arena_renderer.mjs:745–1095`) and `drawSandboxAttackZones` (`lines 460–743`) so EVERY floor shape (`circle`, `ellipse`, `capsule`, `obb`, `sector`, `ring_arc`, `swept_multi_capsule`, `roninA01`, `wobbleA01`, `honeybearA01`, `lina_light_strike`, `frost_crystal_ohk`, generic zones) renders strictly via:
   `ctx.translate(wx, wy * FLOOR_SQUASH)` -> `ctx.scale(1, FLOOR_SQUASH)` -> `ctx.rotate(worldAngle)`.
2. Fix the **double-squash bug** on `wobble_seismic_slam` (`boss_director.mjs:1184, 2559`) by emitting a world-space `circle` (`radius: slamRx`).
3. Update `beginBossAttack`, `resolveLinearOrFanRaySpec`, and `executeCanonicalBossRelease` (`boss_director.mjs`) to anchor telegraph and attack origins to the active frame's dual socket `(boss.wx + socket.worldPos[0], boss.wy + socket.worldPos[2])` (`floorOffset`) rather than torso center + arbitrary radial offset.

### Phase 4: Attack-Type Visual-to-Floor Causality Sync & Automated Verification
**Scope:**
1. **Projectiles (`combat_engine.mjs` + `arena_renderer.mjs:2180–2295`):**
   - Initialize `pr.wz = socket.worldPos[1]` and linearly interpolate `pr.wz` down to `0–8` across travel distance on aimed/slam projectiles.
   - Replace hardcoded `elevationPx = 18` shadow with exact `(pr.wx, pr.wy * FLOOR_SQUASH)` shadow + sprite lift `-pr.wz * HEIGHT_SCALE`.
   - Maintain flat `(wx, wy)` collision with Z-band hit acceptance.
2. **Beams (`boss_director.mjs:3085–3105` + `arena_renderer.mjs`):**
   - Replace staggered 3-projectile `BEAM_CORRIDOR` fallback with a continuous elevated-to-floor beam ribbon (from `muzzleOffset` down to floor endpoint `wz = 8`) paired with a `wz = 0` ground-burn & spark strip along the squashed floor telegraph.
3. **Melee Cleaves, Thrusts & Tethers (`arena_renderer.mjs`):**
   - Squash horizontal slash ribbons by `FLOOR_SQUASH` (lifted by `weaponWz * HEIGHT_SCALE`), add ground-wake/dust VFX along `wz = 0` beneath forward stabs/lunges, and anchor `brinebeard` anchor chains & `isoka` bungee ribbons to dual sockets.
4. **Descending Zones (`arena_renderer.mjs:460–714`):**
   - Drive blizzard hail, magma meteors, starfall, and purple tomato drops via `wz(t) -> 0` projected with `HEIGHT_SCALE` directly into squashed `FLOOR_SQUASH` impact rings.
5. **Automated Acceptance Gates (Zero-Regression Check):**
   - Run `scripts/verify_boss_telegraph_unity.mjs` (all 210 attacks timing/geometry parity).
   - Run new `scripts/verify_38deg_projection_unity.mjs`: asserts `bakePitchDeg === 38`, `|ndc| <= 0.92` on all neutral + attack frames, 100% dual-socket presence (`worldPos`, `muzzleOffset`, `floorOffset`), zero `shadowBlur`/`ctx.filter`, and round-trip mouse `screenToWorldFloor(worldToScreen(wx, wy, 0)) === (wx, wy)`.
   - Headless Playwright visual cold-test across representative bosses (`ronin`, `wobble`, `dreadnot`, `lina_reverse`, `vespa`, `hollowwarden`, `forge_broodmother_widow`) verifying feet on telegraphs, zero head/weapon clipping, and aligned beam/projectile/thrust impacts.
