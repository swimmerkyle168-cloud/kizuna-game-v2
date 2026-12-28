# KIZUNA — Deep-End 3D Sprite-Baking, Pivot/Socket, 2.5D Projection & Collision Architecture

> **Scope:** Read-only architectural reference extracted directly from the KIZUNA codebase (`src/shared/`, `src/game/`, `models/pack/*.kpack.json`, `package.json`). No game code or assets were modified.

---

## Executive Summary (Quick Answers)

| Topic | Exact Current KIZUNA Reality | Alignment vs. Strict 2.5D Spec |
|---|---|---|
| **3D Sprite-Baking Tool** | **Custom headless Three.js (`three@^0.187.0`) CPU triangle-to-ASCII rasterizer in Node.js** (`src/shared/kizuna_3d_skeletal_engine.mjs`) baking sparse RLE JSON packs (`models/pack/*.kpack.json`), **not** Blender/Unity PNGs. Customized heroes also use a separate zero-Three.js parametric 3D ellipsoid/capsule baker (`src/game/live_hero_ascii_baker.mjs`). | Custom in-repo Three.js pipeline (100% code-controllable). |
| **Game Language & Framework** | **Vanilla JavaScript ES Modules (`.mjs`) + HTML5 Canvas 2D** (`KIZUNA.html`, `src/game/arena_renderer.mjs`, `src/game/combat_engine.mjs`) hosted by **Node.js + Express + WebSockets (`server.js`)**. | Zero React/Unity/Godot runtime; pure 60Hz JS + Canvas 2D. |
| **Camera Projection** | **100% Orthographic (`THREE.OrthographicCamera`)** everywhere (`0` `PerspectiveCamera` calls). | **MATCHES** (already Orthographic). |
| **Camera Pitch Angle ($\theta$)** | **Not uniform:** Default skeletal baker is **`14°`**, most bosses are **`11°–16°`** (mostly **`13°–14°`**), Frost is **`18°`** (`6°` studio neutral), Moonhowl is **`7°`**, and live custom Hero baker is **`0°`**. | **MISMATCH:** Shallow side-ish sprite pitch (`7°–18°`) vs. `~40°` (`0.62–0.66`) decorative floor ellipses and `90°` (`1.0`) flat arena collision/telegraphs. |
| **3D Axis Convention** | **Right-handed Three.js Y-Up:** **`+Y` = Up** (feet at `y = 0`), **`+Z` = Toward Camera / Forward**, **`+X` = Character's Left** (viewer's right in South view). | **Matches Godot/Unity/Three.js (`+Y` Up)**, NOT Blender/Unreal (`+Z` Up). |
| **Sprite Root Pivot** | 3D rigs place `GROUND_ANCHOR` at `(0, 0, 0)` between the feet, and runtime `blitGroundAnchoredSprite` aligns that cell to `(feetX, feetY)`. **However**, gameplay `(en.x, en.y)` is **torso center**, not feet — runtime adds hardcoded `HERO_FOOT_OFFSET_Y = +36`, `BOSS_FOOT_OFFSET_Y = +44`, `MOB_FOOT_OFFSET_Y = +24` to draw feet & shadows below `(x, y)`. | **PARTIAL:** 3D rig pivot is `(0,0,0)` at feet, but runtime `(x, y)` is offset above the feet by `24–44 px`. |
| **Weapon Muzzle `(X, Y, Z)` & Floor Drop `(X, 0, Z)`** | Out of 28 boss `.kpack.json` packs: **23 store projected 2D `{ pixel, cell }` only**; **2 (`frost`, `moonhowl`) store 3D `world: [x,y,z]` + `pixel`**; **3 have no attack frame sockets**. **0 packs** export a floor-projected drop point `(X, 0, Z)`. Runtime boss projectile spawns mostly ignore `.kpack.json` sockets and use `boss.x + cos(ang) * 28`. | **GAP:** Missing 3D `world` coords on 23/28 packs, missing floor drop point on 28/28 packs, and runtime spawn uses radial offset rather than socket tip + floor drop. |
| **Single Ground-Plane Sim** | Movement, walls, telegraphs, and swept checks run in flat 2D `(x, y)` (`1 WU = 64 px`), **PLUS** an explicit 2.5D vertical Z-band gate (`elevationZ ± strikeThicknessZ/2` vs target `[zMin, zMax]`). | **HYBRID:** Flat `(x, y)` simulation with an extra Z-band contact filter (does not ignore Z). |
| **Unified `sin(θ)` / `cos(θ)` Screen Projection** | **Not implemented.** Arena camera is pure 1:1 translation (`screen_x = world_x - camX`, `screen_y = world_y - camY`). Projectiles do not offset visually by `elevationZ`. | **GAP:** No unified `sin(θ)` / `cos(θ)` world-to-screen transform. |
| **Floor Telegraph Y-Squash** | Authoritative outer telegraphs (`circle`, `capsule`, `ring_arc`) are drawn **1:1 un-squashed** to match flat `(x, y)` collision, with **decorative `0.62–0.66` Y-squashed inner ellipses** drawn inside circles/rings. | **HYBRID:** Outer edges match flat 1:1 collision; inner rings fake `~39°` tilt. |
| **Projectile Visual-to-Floor Bridging** | Every projectile draws a ground shadow via `computeUnifiedShadowEllipse(pr.x, pr.y, r, 18)` (hardcoded `elevationPx = 18`, ignoring `pr.elevationZ`), placing the shadow **`11–20 px` *below* `(pr.x, pr.y)`** while the sprite draws *at* `(pr.x, pr.y)`. True Z-dive exists only in bespoke descending zones (`lina_light_strike` / `meteor_strike`, `frost A05` Blizzard), not generic pooled projectiles. | **PARTIAL / INVERTED:** Shadow drops *below* the collision centerline instead of sitting at `world_z = 0` inside the telegraph while the sprite floats *above* it. |

---

## 0. Tech Stack & 3D Sprite-Baking Pipeline (Reference Answers)

If you want to describe KIZUNA to another AI or technical artist, these are the exact tools and runtime frameworks in use:

* **3D Sprite-Baking Tool:** Custom **Node.js + Three.js (`three@^0.187.0`) headless CPU software rasterizer** (`src/shared/kizuna_3d_skeletal_engine.mjs`).
  * Builds procedural 3D articulated skeletons (`THREE.Group`) with sculpted geometry (`LatheGeometry`, `ExtrudeGeometry`, `SphereGeometry`, `BufferGeometry`), bone-locked procedural surface shaders (filigree, scales, feathers, armor plates, living flame), and 3-point lighting.
  * Rasterizes triangles on the CPU into a **3×4 supersampled Z-buffer** (`rasterizeRigToAscii128`), then downsamples into **24-bit quantized ASCII glyph grids** (standard neutral `128×74` cells; expanded action-box attack frames `232×144` cells; Frost `108×60`; Moonhowl `224×110`).
  * Serializes frames into **sparse Run-Length Encoded JSON packs** (`models/pack/*.kpack.json`, schema `KIZUNA_KPACK_RLE_V1`) instead of PNG sprite sheets.
  * **Secondary Hero Baker:** For character-creation customization, `src/game/live_hero_ascii_baker.mjs` uses a standalone **real-time analytical 3D ellipsoid/capsule raycaster** (no Three.js) writing directly to a `60×82` micro-ASCII offscreen canvas (`cellW = 2.32`, `cellH = 3.05`, `dpr = 2`).
* **Game Language & Framework:** **JavaScript ES Modules (`"type": "module"`, `.mjs`)** rendered via **HTML5 Canvas 2D** (`src/game/arena_renderer.mjs`, entry point `KIZUNA.html`) with a deterministic 60Hz fixed-tick combat loop (`src/game/combat_engine.mjs`, `src/game/boss_director.mjs`), served by **Node.js + Express (`express@^4.21.2`) + WebSockets (`ws@^8.23.4`)** in `server.js`.
* **Runtime Canvas Rasterization:** At runtime, `src/game/kpack_streamer.mjs` decodes `.kpack.json` RLE rows into cropped offscreen HTML5 canvases (`dpr = 1.5` for actors, `dpr = 2.0` for projectiles), cached in a bounded LRU + IndexedDB persistent stamp store (`KIZUNA_STAMP_CACHE_V1`).

---

## 1. 3D Sprite-Baking Camera Setup

### 1.1 Camera Projection Type
* **Projection:** **Orthographic (`THREE.OrthographicCamera`)** across **100%** of 3D sprite bakers. There are **zero** `PerspectiveCamera` calls in the entire `src/` or `scripts/` tree.
* **Exact Camera Factory (`src/shared/kizuna_3d_skeletal_engine.mjs:105-119`):**
  ```js
  const halfH = spec.halfHeight ?? 1.24;
  // Matches 128x74 ASCII display cell aspect (cellW=2.6, cellH=4.05 -> 332.8 / 299.7 = 1.11044)
  const aspect = spec.aspect ?? ((128 * 2.6) / (74 * 4.05));
  const halfW = halfH * aspect;
  const cam = new THREE.OrthographicCamera(-halfW, halfW, halfH, -halfH, 0.1, 30);
  const el = THREE.MathUtils.degToRad(spec.elevationDeg ?? 14);
  const d = 8.0;
  const [tx, ty, tz] = spec.target ?? [0.0, 1.02, 0.0];
  cam.position.set(tx, ty + Math.sin(el) * d, tz + Math.cos(el) * d);
  cam.lookAt(tx, ty, tz);
  ```
* **Action-Box Attack Framing (`scripts/rebake_wobble_honeybear_a01.mjs:129`):** When baking wider `232×144` attack frames, `halfHeight` is scaled proportionally (`spec.camSpec.halfHeight * (ATK_ROWS / ROWS)`) so the character maintains identical pixel height between neutral (`128×74`) and attack (`232×144`) clips.

### 1.2 Camera Pitch Angle ($\theta$)
KIZUNA does **not** use a single locked 30° (Diablo II) or 45° (WC3/Dota 2) pitch angle. Instead, pitch varies per baker/rig between **`0°` and `18°`**:

| Source / Rig Group | File | Camera Type | Pitch Angle ($\theta$) | Distance / Target |
|---|---|---|---|---|
| **Default Skeletal Baker** | `src/shared/kizuna_3d_skeletal_engine.mjs:111` | `OrthographicCamera` | **`14°`** | `d = 8.0`, target `[0, 1.02, 0]` |
| **Main Boss Roster** (Batch 1, Lina, Stage 2) | `src/shared/sources/batch1_five_bosses_3d.mjs`, `lina_solar_blade_3d.mjs`, `stage2_*_3d.mjs` | `OrthographicCamera` | **`11°–14°`** (predominantly **`13°`**) | `d = 8.0`, `halfHeight = 1.24–1.44` |
| **Modular Part Kit Archetypes** | `src/shared/kizuna_modular_part_kit.mjs:245-383` | `OrthographicCamera` | **`11°`, `13°`, `15°`, `16°`** (quadrupeds/low beasts use `15°–16°`) | `d = 8.0`, target `y = 0.70–1.22` |
| **Frost (Combat Pack)** | `src/shared/boss_sources/frost/frost_3d_model.mjs:67` | `OrthographicCamera` | **`18°`** | `d = 6.5`, target `[0, 1.02, 0]` |
| **Frost (Neutral Studio Sheet)** | `src/shared/sources/frost_ice_maiden_neutral.mjs:86` | `OrthographicCamera` | **`6°`** (`3°–14°` for close-ups) | `d = 8.0` |
| **Moonhowl (Quadruped Wolf)** | `src/shared/sources/moonhowl_quadruped_neutral.mjs:64` | `OrthographicCamera` | **`7°`** | `d = 8.0`, target `[-0.08, 0.66, 0]` |
| **Live Custom Hero Baker** | `src/game/live_hero_ascii_baker.mjs:305-311` | Analytical Orthographic | **`0°`** (flat front/side raycast over `mx, my`) | Model `y ∈ [0, 2.04]`, `x ∈ [-0.74, +0.74]` |

> **Architectural Takeaway:** Most KIZUNA sprites are baked from a **low heroic 3/4 elevation (`13°–14°`)** rather than a steep tactical isometric angle (`30°–45°`). That preserves crisp vertical character silhouettes in ASCII, **but** $\sin(13.5^\circ) \approx 0.233$ is far flatter than the arena's `0.62–0.66` decorative floor ellipses ($\approx 38^\circ–41^\circ$) and `1.0` flat circular collision hitboxes (`90°`).

### 1.3 Axis Convention in the 3D Tool
Defined canonically at the top of `src/shared/kizuna_3d_skeletal_engine.mjs:4-18` (standard **Three.js / Unity / Godot Right-Handed Y-Up**):
* **`+Y` = Up:** Feet rest on the ground plane **`y = 0.0`**; humanoid head crown sits around `y = 1.85–2.08 m`.
* **`+Z` = Toward the Camera / Character Forward:** In Front/South view (`yaw = 0`), the character faces `+Z` and the camera sits on `+Z` at `(0, ty + d·sin(θ), d·cos(θ))` looking back toward `(0, ty, 0)`.
* **`+X` = Character's LEFT** (viewer's right in South view); **`-X` = Character's RIGHT** (viewer's left in South view).
* **8-Direction Compass Baking (`DIRS_8_SPEC`):** Rather than orbiting the camera, the main skeletal baker keeps the camera locked on `+Z` and rotates `rootGroup.rotation.y`:
  * `S = 0°`, `SE = +45°`, `E = +90°`, `NE = +135°`, `N = 180°`, `NW = -135°`, `W = -90°`, `SW = -45°`.
  * *(Exception: `frost_3d_model.mjs` and `moonhowl_quadruped_neutral.mjs` orbit the camera around Y by `azimuth_deg` instead of rotating `rootGroup`.)*

---

## 2. Sprite Pivot & Socket Metadata

### 2.1 Root Pivot Point (`GROUND_ANCHOR`)
* **Inside the 3D Rig:** Confirmed — `createHumanoidSkeleton` (`src/shared/kizuna_3d_skeletal_engine.mjs:354`) creates:
  ```js
  addSocket('GROUND_ANCHOR', rootGroup, 0, 0, 0);
  ```
  So `(0, 0, 0)` in 3D space is strictly the **ground center between the character's feet (`y = 0`)**, NOT the center of the rendered bounding box.
* **Inside the 2D Canvas Blitter (`src/game/kpack_streamer.mjs:221-223`, `src/game/hero_avatar_rig.mjs:313-336`):**
  * When an RLE frame is rasterized into a cropped canvas, the streamer records:
    ```js
    const gaCell = decoded.sockets?.GROUND_ANCHOR?.cell;
    const feetCol = Array.isArray(gaCell) ? Number(gaCell[0]) : decoded.cols * 0.5;
    const feetRow = Array.isArray(gaCell) ? Number(gaCell[1]) : rawMaxRow;
    ```
  * `computeGroundAnchoredRect(bmp, feetX, feetY, targetScale, toeOffsetRows)` maps `(feetCol, feetRow)` directly onto `(feetX, feetY)` so the feet never float or jump when switching between compact `128×74` neutral frames and wide `232×144` attack frames (`getPackNeutralToeOffset` compensates for neutral frames that lack embedded per-frame `s` sockets).
* **CRITICAL RUNTIME CAVEAT — `(entity.x, entity.y)` is NOT `(feetX, feetY)`:**
  * In `src/game/hero_avatar_rig.mjs:49-51` and `src/game/arena_renderer.mjs:1729,1734,1889,1995`:
    * `HERO_FOOT_OFFSET_Y = 36`
    * `BOSS_FOOT_OFFSET_Y = 44`
    * `MOB_FOOT_OFFSET_Y = 24`
  * The simulation coordinate `(en.x, en.y)` sits at the **visual torso/hurtbox center**, while both the **ground contact shadow** and the **`GROUND_ANCHOR` foot pivot** are drawn at **`(en.x, en.y + FOOT_OFFSET_Y)`** (with leaping bosses subtracting `en.liftY`: `drawY = en.y + BOSS_FOOT_OFFSET_Y - (en.liftY || 0)`).
  * Consequently, floor telegraphs centered at `(boss.x, boss.y)` are centered **44 px above the boss's actual planted feet** on screen!

### 2.2 Weapon Muzzle Coordinates `(X, Y, Z)` vs. Floor Drop Point `(X, 0, Z)`
Auditing all **28** `models/pack/boss_*.kpack.json` files directly reveals the exact current state of socket metadata:

| Metric across 28 Boss `.kpack.json` Packs | Count | Exact Details |
|---|---|---|
| Packs with 2D projected `{ pixel: [px, py], cell: [col, row] }` per attack frame | **23 / 28** | Exported by `sampleRigSockets()` (`kizuna_3d_skeletal_engine.mjs:1159-1176`), which calls `obj.getWorldPosition(_sockVec); _sockVec.project(camera)` and **discards the 3D world `(x, y, z)`** before writing JSON. Socket names include `GROUND_ANCHOR`, `CHEST_CORE`, `WEAPON_GRIP_R`, `WEAPON_TIP_R`, `HAND_CAST_L`, `KATANA_TIP`, `ANCHOR_HEAD`, `BATON_TIP`, etc. |
| Packs with **both** 3D `world: [x, y, z]` and 2D `pixel: [px, py]` | **2 / 28** | Only **`boss_frost.kpack.json`** (e.g., `STAFF_TIP: { world: [0.0205, 2.122, -0.9155], pixel: [218.6, 47.5] }`) and **`boss_moonhowl.kpack.json`**. |
| Packs with no per-frame attack socket tables | **3 / 28** | `boss_gatekeeper.kpack.json`, `boss_storm.kpack.json`, and `boss_projectiles_hd_ascii.kpack.json` (projectile atlas). |
| Packs exporting a **floor-projected drop point `(X, 0, Z)`** beneath the weapon tip | **0 / 28** | **Not yet exported anywhere.** Note: in Three.js Y-up, the floor drop point directly under a 3D weapon tip `(x, y, z)` is **`(x, 0, z)`** (setting height `y = 0`). |

#### How Weapon Spawns Work at Runtime Right Now
* **Boss Ranged Projectiles (`src/game/boss_director.mjs:2064-2580`):** Currently **do NOT read `.kpack.json` weapon-tip sockets** at runtime. They spawn at a fixed flat-2D radial offset from `(boss.x, boss.y)` along `castAngle` (e.g., `boss.x + Math.cos(ang) * 28, boss.y + Math.sin(ang) * 28`), using `resolveProjectileVolleyGeometry()` (`src/game/telegraph_truth.mjs:40-90`) so telegraph corridors and projectile spawns share the same `originX, originY, startOffsetPx`.
* **Calibrated Melee Bosses (`ronin A01`, `wobble A01`, `honeybear A01`):** Offline scripts (`scripts/rebake_wobble_honeybear_a01.mjs`) extract 16-frame socket trajectories (`gripFwd`, `tipFwd`, `tipLat`, `airH`, `tipWorldY`) into `CALIBRATED_ATTACK_PROFILES` in `src/game/attack_spatial_contract.mjs:309-607`.
* **Player Ranged Weapons (`src/game/universal_animation_controller.mjs:305-321`):** Uses a procedural 2D offset `computeWeaponTipReleaseOrigin(player, weaponType, aimAngle)` (`px + cos(ang) * tipDist + cos(perp) * gripLateral`, with `tipDist ∈ [18..54] px`).

---

## 3. 2.5D Runtime Projection & Collision Rules

### 3.1 Simulation Plane vs. Vertical Height (`Z`)
* **World Units (`src/game/scale_projection_contract.mjs:12`):** `1 World Unit (WU) = 64 px`. Arena size defaults to `2880 × 1920 px`.
* **Horizontal Movement & Collision:** Runs entirely in flat 2D `(x, y)`:
  * Player, bosses, mobs, obstacles, zones, and pooled projectiles move in `(x, y)` with `(vx, vy)` at fixed 60Hz.
  * Projectile hits use continuous **swept segment-to-circle** tests (`sweptProjectileHitsCircle` in `src/game/attack_trajectory_contract.mjs:298-303`) from `(prevX, prevY)` to `(x, y)` against the inner hurtbox radius (`p.hurtboxRadius * 0.85`).
* **Vertical Collision (Important Divergence from "Pure Flat 2D Ignoring Z"):**
  * KIZUNA **does NOT ignore Z in collision**. Both `pointTestCombatShape()` (`src/game/combat_engine.mjs:116-126`) and the projectile hit loop (`combat_engine.mjs:2633-2671`) enforce a **2.5D vertical Z-band overlap check**:
    ```js
    const weaponBottomZ = elevationZ - strikeThicknessZ * 0.5;
    const weaponTopZ    = elevationZ + strikeThicknessZ * 0.5;
    // Misses if [weaponBottomZ, weaponTopZ] does not overlap target [zMin, zMax]
    ```
  * Canonical height spans (`ENTITY_ARCHETYPE_PROPORTIONS` in `attack_spatial_contract.mjs:119-210` & `ELEVATION_Z_BANDS` in `scale_projection_contract.mjs:31-38`):
    * Grounded Hero (`sev`/`sevf`): `z ∈ [0, 92 px]` (default projectile `elevationZ = 46`, `strikeThicknessZ = 28–36`, so torso shots hit grounded targets).
    * Ground AoE / Slams: `elevationZ = 10 px` (`ground` band `0..18 px`).
    * Flying targets: `defaultBaseZ = 76 px` (`z ∈ [76, 134 px]`).

### 3.2 Unified Screen Projection Formula
* **Requested Formula:**
  * `screen_x = world_x`
  * `screen_y = (world_y * sin(θ)) - (world_z * cos(θ))`
* **Actual Current KIZUNA Formula (`src/game/arena_renderer.mjs:1465`):**
  ```js
  ctx.translate(-Math.round(camX) + shakeX, -Math.round(camY) + shakeY);
  ```
  * `screen_x = world_x - camX` (**1:1 scale**)
  * `screen_y = world_y - camY` (**1:1 scale — NO `sin(θ)` squash, NO `- world_z * cos(θ)` height projection**)
* **Where Height Is Visually Applied Today:**
  * **Boss Leaps:** `drawY = en.y + BOSS_FOOT_OFFSET_Y - (en.liftY || 0)` (unprojected `-1.0 * liftY`).
  * **Authored Falling Zones (`lina_light_strike` / `meteor_strike`):** `my = z.y - (1 - prog) * 260` (unprojected `-1.0 * dropH`).
  * **Pooled Projectiles (`pr`):** Drawn directly at `(pr.x, pr.y)` (`arena_renderer.mjs:2276`) — **`pr.elevationZ` is completely ignored visually!**

### 3.3 Floor Telegraph Y-Squash
In `drawTelegraphShape()` (`src/game/arena_renderer.mjs:920-1075`):
* **Primary Hitbox / Telegraph Outlines:** **NOT Y-squashed (`scaleY = 1.0`).**
  * `circle` draws a true circle `ctx.arc(sh.x, sh.y, sh.radius, 0, 2π)` matching `dx² + dy² <= r²`.
  * `capsule` draws a uniform-width `ctx.roundRect` rotated along `drawAng`.
  * `ring_arc` draws a true circular annulus.
* **Secondary Decorative 2.5D Ellipses (Visual Cues Only):**
  * Inside `circle` telegraphs (`arena_renderer.mjs:930`): draws an inner ellipse with **`ry = radius * 0.64`** (implies $\theta \approx 40^\circ$).
  * Inside `ring_arc` telegraphs (`arena_renderer.mjs:1054`): draws a dashed inner arc with **`ry = outerR * 0.62`** (implies $\theta \approx 38^\circ$).
  * Inside `lina_light_strike` (`arena_renderer.mjs:625,634,678`): outer warning ring is `1.0` circle, inner countdown ring is `0.62`, post-impact crater is `0.66`.
  * Ground contact shadows (`one_lens_direction.mjs:75`, `arena_renderer.mjs:1729,1738`): `ry/rx ≈ 0.36–0.42` (implies $\theta \approx 21^\circ–25^\circ$).
* **Critical Consistency Rule:** Because KIZUNA currently simulates and renders the arena at `1:1` (`screen_y = world_y`), squashing outer floor telegraphs by `sin(θ)` *alone* would cause hitboxes to mismatch their drawn edges. True Y-squash parity requires **either** keeping `screen_y = world_y` (`1:1` top-down arena) **or** migrating the entire camera projection (`floor + entities + telegraphs + projectiles`) together to `screen_y = world_y * sin(θ) - world_z * cos(θ)`.

---

## 4. Projectile Visual-to-Floor Bridging

### 4.1 Ground Shadow + Parallel Flight (Current Behavior)
* **Code Path:** `src/game/arena_renderer.mjs:2181-2189` calling `computeUnifiedShadowEllipse()` (`src/game/one_lens_direction.mjs:67-78`):
  ```js
  const pShadow = computeUnifiedShadowEllipse(pr.x, pr.y, Math.max(8, pr.radius || 12), 18);
  // Inside computeUnifiedShadowEllipse:
  //   cx = x
  //   cy = y + Math.max(6, Math.min(20, r * 0.65 + elev * 0.16))
  //   rx = r * 0.88 * (1 - elev / 180)
  //   ry = r * 0.36 * (1 - elev / 180)
  ```
* **What Actually Happens on Screen:**
  1. Every active projectile passes a **hardcoded `elevationPx = 18`**, ignoring `pr.elevationZ` (which defaults to `46 px`).
  2. The **projectile sprite** is drawn directly at the ground-plane collision coordinate `(pr.x, pr.y)`.
  3. The **ground shadow** is pushed **`11–20 px` *below* `(pr.x, pr.y)`** (`cy = pr.y + offset`).
* **Why This Differs From Strict 2.5D Parallel Flight:**
  * In the ideal spec, the **ground shadow & floor telegraph** sit together at `world_z = 0` (`screen_y = world_y * sin(θ)`), while the **projectile sprite** floats *above* them at `screen_y = world_y * sin(θ) - world_z * cos(θ)`.
  * Right now in KIZUNA, the **sprite** sits on the telegraph centerline `(pr.x, pr.y)`, and the **shadow** drops *below* the telegraph centerline.

### 4.2 Z-Height Dive (for Aimed / Slam / Descending Attacks)
* **Trajectory Contract (`src/game/attack_trajectory_contract.mjs:186-193`):**
  * Already defines `TARGETING_POLICIES.DESCENDING`, which linearly dives `z` from `Math.max(180, sourceWorldPos.z)` down to `0` over `descentFrames`.
* **Live Runtime Rendering:**
  * **Implemented for bespoke zone attacks:**
    * **`lina_light_strike` / `meteor_strike` (`arena_renderer.mjs:614-670`):** Flaming ASCII meteor descends from `dropH = (1 - prog) * 260` right into `(z.x, z.y)` as the ground shadow grows (`shR = 10 + prog * 28`) and locks at `prog = 1.0`, transitioning into a scorch crater + shockwave + rising flame tongues.
    * **`frost A05` Blizzard (`arena_renderer.mjs:470-495`):** Falling icicle stamps dive into growing `(8 * fallT, 4 * fallT)` ground shadows inside the blizzard zone.
  * **NOT implemented for pooled projectiles (`state.pools.projectiles`):**
    * In `combat_engine.mjs:2468-2665`, `pr.elevationZ` is **never modified** after spawn (no `vz`, no `muzzle_z -> 0` interpolation), and `arena_renderer.mjs` never subtracts `pr.elevationZ` from the sprite's draw Y.

---

## 5. Summary of Gaps (If You Decide to Unify KIZUNA's 2.5D Math Later)

If you later want to paste KIZUNA's exact setup into a prompt to unify the entire 2.5D projection pipeline, these are the exact 5 concrete deltas between KIZUNA today and the 4-point architectural spec:

1. **Unify Sprite-Baking Pitch ($\theta$):** Currently spread across `0°` (live hero), `7°` (Moonhowl), `11°–16°` (most bosses), and `18°` (Frost). Picking one canonical $\theta$ (e.g., `30°` D2-style or keeping `~26°–30°` for both sprites and arena) aligns sprite foreshortening with floor geometry.
2. **Export Dual 3D Sockets in `sampleRigSockets()` (`kizuna_3d_skeletal_engine.mjs:1159`):** Emit both `world: [x, y, z]` (3D weapon tip) and `floorDrop: [x, 0, z]` (Y-up floor projection directly under the tip) for all 28 boss `.kpack.json` packs instead of pixel-only on 23/28 packs.
3. **Align Entity `(x, y)` to Feet (`world_z = 0`):** Eliminate the `24 / 36 / 44 px` vertical split between `(en.x, en.y)` (currently torso/telegraph origin) and `en.y + FOOT_OFFSET_Y` (currently `GROUND_ANCHOR` feet & contact shadow).
4. **Introduce a Single `worldToScreen(wx, wy, wz)` Helper:** Apply `screen_x = wx - camX` and `screen_y = wy * sin(θ) - wz * cos(θ) - camY` consistently across floor tiles, obstacles, entities, floor telegraphs (Y-squashed by `sin(θ)`), and projectiles.
5. **Drive Projectile Shadow & Sprite Lift From True `world_z`:** Keep projectile ground shadows locked at `(pr.x, pr.y, z = 0)` inside the floor telegraph, lift the flying projectile sprite by `-pr.worldZ * cos(θ)`, and interpolate `pr.worldZ` from `muzzle_z → 0` for aimed/slam/descending attacks.
