# ANVIL2D — Coordinate Space Audit

**Mode:** Read-Only Forensic Audit (No source files modified)  
**Baseline Verification:** `npm run verify:38deg` → PASS 9/9 (`FLOOR_SQUASH = 0.615661`, `HEIGHT_SCALE = 0.788011`, `maxErr = 0.000e+0`)  
**Scope:** Canonical audit of all 6 coordinate spaces, units, transforms, per-pack scale jumps, duplicate entity proportion tables, and camera projection seams.

---

## 1. Canonical Six-Space Contract

| Space ID | Representation & Units | Authoritative Transform In | Authoritative Transform Out | Primary Modules |
|---|---|---|---|---|
| `LOCAL_ASSET` | 3D mesh/rig meters relative to ground-center origin `[0, 0, 0]`, `+Y` up, `+Z` forward (South) | GLB / `.krecipe.json` bone hierarchy | Baked into 2D orthographic cell at `38°` pitch via pack-specific `pxPerMeter` | `models/pack/*.kpack.json`, `src/engine/transform_graph.mjs` (unused in `src/game/`) |
| `WORLD_3D` | Right-handed 3D gameplay coordinates `(wx, wy, wz)` in world pixels (`wx` East, `wy` South floor depth, `wz` vertical elevation up) | `resolveBossDualSocketOrigin()`, `spawnProjectile()`, `resolveEntity25DSpatialBody()` | `projectWorldToScreen38()` | `src/shared/projection_38deg.mjs`, `src/game/attack_spatial_contract.mjs` |
| `WORLD_FLOOR` | 2D ground plane `(wx, wy)` in canonical world pixels (`1 WU = 64 px`) with implicit `wz = 0` | `stepCombatFrame()`, `pointTestCombatShape()`, `state.zones`, `state.pools.projectiles` | `sy = wy * FLOOR_SQUASH` | `src/game/combat_engine.mjs`, `src/game/scale_projection_contract.mjs` |
| `GROUND_PROJECTION` | Orthographic floor-plane projected coordinates `(sx, sy)` where `sy = wy * FLOOR_SQUASH` (`0.615661...`) | `ctx.ellipse(x, y * FLOOR_SQUASH, r, r * FLOOR_SQUASH)` | Subtract rounded `camera.x, camera.y` | `src/game/arena_renderer.mjs`, `src/game/telegraph_truth.mjs` |
| `SCREEN` | Viewport CSS/logical pixels relative to camera top-left `(camX, camY)` with `cueZoom` and integer-rounded shake | `sx - camX`, `sy = wy * FLOOR_SQUASH - wz * HEIGHT_SCALE - camY` | Inverse `screenToFloor()` in `KIZUNA.html` | `src/game/arena_renderer.mjs`, `KIZUNA.html`, `src/shared/three_world_scenes.mjs` |
| `ASCII_FRAME` | Quantized character cell buffer `(col, row)` with anchor `(feetCol, feetRow)` and pack-specific `cellW × cellH` | RLE decode in `kpack_streamer.mjs` | `blitGroundAnchoredSprite()` / `blitCroppedSprite()` | `src/game/kpack_streamer.mjs`, `src/game/hero_avatar_rig.mjs`, `src/shared/webgl_ascii_shader.mjs` |

### Projection Constants (`src/shared/projection_38deg.mjs`)
- `BAKE_PITCH_DEG = 38`
- `FLOOR_SQUASH = Math.sin(38°) ≈ 0.615661475`
- `HEIGHT_SCALE = Math.cos(38°) ≈ 0.788010754`
- `WORLD_SCALE = 0.02` in `src/shared/three_world_scenes.mjs` (`1 Three.js unit = 50 world px`, versus `WORLD_UNIT_PX = 64` in `src/game/scale_projection_contract.mjs`).

---

## 2. Confirmed Coordinate-Space Defects

### DEF-03 [CRITICAL — CONFIRMED] Hardcoded Socket Scaling (`18`, `36`) vs. Per-Pack `pxPerMeter`
- **Files:** `src/game/boss_director.mjs` (`resolveBossDualSocketOrigin`, lines `2058–2097`).
- **Observed Behavior:**
  - Baker `entry.worldPos[0/2]` is multiplied by hardcoded `18 * scale` and `entry.worldPos[1]` by hardcoded `36 * scale`, ignoring both `.kpack.json`'s own `pxPerMeter` and `WORLD_UNIT_PX = 64`.
  - Worse, `neutralCam.pxPerMeter` and `attackCam.pxPerMeter` differ **within the same `.kpack.json` pack** AND across bosses:

| Boss Pack | `neutralCam.pxPerMeter` | Neutral Cell | `attackCam.pxPerMeter` | Attack Cell | Scale Jump |
|---|---:|---|---:|---|---:|
| `boss_frost` | `95.7549` | `108 × 60` | `85.4579` | `108 × 60` | `-10.8%` |
| `boss_ronin` | `124.7121` | `128 × 74` | `137.5928` | `232 × 144` | `+10.3%` |
| `boss_brinebeard` | `153.3785` | `128 × 74` | `159.3390` | `232 × 144` | `+3.9%` |
| `boss_isoka` | `155.1471` | `128 × 74` | `230.0442` | `232 × 144` | **`+48.3%`** |
| `boss_lina_reverse` | `114.3740` | `128 × 74` | `147.6301` | `236 × 152` | `+29.1%` |

- **Impact:** Attack socket origins shift dramatically relative to visible sprite muzzles/hands whenever a boss transitions between neutral and attack sheets, and `spawnCanonicalBossProj` discards computed `(sock.x, sock.y)` whenever callers pass manual offsets (`boss.x + Math.cos(a) * 16..32`).

### DEF-05 [HIGH — CONFIRMED] Initial `startCamY` Missing `FLOOR_SQUASH`
- **File:** `src/game/combat_engine.mjs:362`.
- **Current Code:**
  ```js
  const startCamY = Math.max(0, Math.min(Math.max(0, arenaH - viewH), startPlayerY - viewH * 0.5));
  ```
- **Contract Violation:** Omits `* FLOOR_SQUASH` on both `arenaH` and `startPlayerY`, contradicting `snapCameraToPlayer()` (`lines 582–587`) and `stepCombatFrame()` (`lines 3225–3233`). On initial spawn before the first frame snap, `camera.y` is placed `~1.62×` too low in projected screen space.

### DEF-07b [MEDIUM — CONFIRMED] Duplicate Disjoint Entity Dimension Tables
Two competing source-of-truth modules disagree on hero and boss sizes and collision radii:

| Entity | `src/game/scale_projection_contract.mjs` | `src/game/attack_spatial_contract.mjs` | Delta |
|---|---:|---:|---|
| Hero (`hero_humanoid` vs `sev`) | `visualHeightWu: 1.125` (~`72 px`), `collisionRadiusWu: 0.25` (`16 px`) | `heightPx: 92 px`, `radiusPx: 15 px` | `+20 px` height / `-1 px` radius |
| Werewolf (`hero_werewolf` vs `werewolf`) | `visualHeightWu: 1.25` (~`80 px`), `collisionRadiusWu: 0.28` (`17.9 px`) | `heightPx: 108 px`, `radiusPx: 18 px` | `+28 px` height |
| Boss (`boss_standard` vs `boss`) | `visualHeightWu: 1.75` (~`112 px`), `collisionRadiusWu: 0.50` (`32 px`) | `heightPx: 188 px`, `radiusPx: 44 px` | `+76 px` height / `+12 px` radius |

### DEF-01c [HIGH — CONFIRMED] `transform_graph.mjs` Completely Disconnected
- **File:** `src/engine/transform_graph.mjs`.
- **Classification:** `CONFIRMED`.
- `createTransformGraph()` and `updateWorldTransforms()` are **never imported or called anywhere in `src/game/`**.

### DEF-10b [MEDIUM — CONFIRMED] World Floor Y Mixed With Sky Elevation (Lina A04)
- **Attack:** `lina_reverse:A04` (`lina_meteor_shower`).
- **Evidence (diagnostic trace `seed: 20260401`):**
  - Ground telegraph circle: `(960, 820)`, `r = 193 px`.
  - Meteors spawn at `y = 605.5` (`castTargetY - 220 + 5.5` same-tick step) and travel in **`WORLD_FLOOR` Y** (`vy = 5.5, maxRangePx = 230, elevationZ = 12`) instead of falling along `wz` elevation above `(960, 820)`.
  - Ground residue zone `lina_meteor_zone` spawns at `(960, 820)` with `r = 175` (**`18 px` smaller** than telegraph `r = 193`).

### DEF-08b [CRITICAL — CONFIRMED] Three.js `WORLD_SCALE` & Hardcoded Entity/Projectile Elevation
- `three_world_scenes.mjs:3620`: `orthoCam` camera direction `(0, -sin(38°), -cos(38°))` and up vector `(0, cos(38°), -sin(38°))` **mathematically match** `sy = wy * FLOOR_SQUASH - wz * HEIGHT_SCALE`! (`NOT_A_DEFECT` on camera pitch itself.)
- **However**, `three_world_scenes.mjs:3808, 3816, 3833, 3841, 3861` apply a hardcoded **`+0.08` Y lift** (`+4 world px`) above the floor plane, whereas Canvas2D draws hurtbox pips at `y = 0` (`p.y * FLOOR_SQUASH`).
- `three_world_scenes.mjs:3946` positions 3D projectiles at `Y = 1.08 + slot.z * WORLD_SCALE` (`1.08` units = **`54 px`** baseline elevation vs canonical `elevationZ = 46 px`, plus `slot.z` is always `0` unless `pr.wz` leaks!).

---

## 3. Verified Non-Defects
- **38° Projection Roundtrip (`NOT_A_DEFECT`):** `projection_38deg.mjs` verified at `maxErr = 0.000e+0` across roundtrip checks.
- **No Double `FLOOR_SQUASH` on Attack Zones (`NOT_A_DEFECT`):** `drawSandboxAttackZones()` in `arena_renderer.mjs` uses `zy = z.y * FLOOR_SQUASH` and `ctx.ellipse(z.x, zy, r, r * FLOOR_SQUASH, ...)`, consistent with `projection_38deg.mjs`.
- **Three.js Orthographic Pitch Angle (`NOT_A_DEFECT`):** `orthoCam` matches `sin(38°)` / `cos(38°)` projection ratio.
