# KIZUNA — Execution Workplan for Helium: Unified 38° Orthographic Projection Refactor & Creator Toolbox Completion

**Status:** Approved & Ready for Execution by Helium  
**Reference Audit:** `pipeline/KIZUNA_38DEG_UNIFIED_PROJECTION_AUDIT.md`  
**Execution Order:** Strict sequential Phases **1 → 2 → 3 → 4 (Toolbox) → Final Verification Gate**

---

## 0. Authorizations, Non-Negotiable Engine Laws & Protected Files

### Explicit Creator Sign-Offs (Already Approved)
1. **Regenerate `pipeline/approved_boss_baselines.json` SHA-256 hashes** for the 6 benchmark bosses (`ronin`, `brinebeard`, `frost`, `lina_reverse`, `vespa`, `moonhowl`) *after* the 38° re-bake passes all clipping, socket, and visual checks.
2. **Minimum Arena Height:** Enforce `arenaH >= 1320` in `buildArenaLayoutForWave` (`src/game/terrain_arena_system.mjs:292`) so `arenaH * FLOOR_SQUASH (0.6157) >= 812px` always fills the `760px` viewport cleanly.
3. **3D Rig Fixes Pre-Bake:** Fix `bananqueen`'s `sceptreL.add(sceptreL)` typo, add standardized `WEAPON_TIP_R` / `GROUND_ANCHOR` aliases on Batch-1 rigs, and add downward thrust dips on the 9 flagged high/flat `MELEE_LUNGE` 3D animations.

### Permanent Engine Laws & Hard Locks (NEVER Violate)
* **NEVER MODIFY** the 3 permanent SHA-256 locked files:
  * `pipeline/archive/KIZUNA_CREATOR_SANDBOX.pre_upgrade.html`
  * `KIZUNA_Complete_Edition.html`
  * `src/shared/kizuna_items_db_233.mjs`
* **ZERO `ctx.shadowBlur`**, **ZERO `ctx.filter`**, **ZERO per-frame gradient allocations**, and **ZERO per-frame `Math.hypot`/object allocations inside hot render loops** in `arena_renderer.mjs`.
* **Canvas Transform Law:** On EVERY rotated floor telegraph or zone, apply **`ctx.scale(1, FLOOR_SQUASH)` BEFORE `ctx.rotate(worldAngle)`** — NEVER after!

---

## Phase 1 — Unified 38° Math, Three.js Baker, Rig Fixes & Full `.kpack.json` Re-Bake

### Step 1.1 — Create `src/shared/projection_38deg.mjs` (Single Source of Truth)
Create a pure ES module (Node + Browser compatible, zero external deps) exporting:
```js
export const BAKE_PITCH_DEG = 38;
export const PITCH_RAD      = (BAKE_PITCH_DEG * Math.PI) / 180; // 0.6632251 rad
export const FLOOR_SQUASH   = Math.sin(PITCH_RAD);               // 0.6156615
export const HEIGHT_SCALE   = Math.cos(PITCH_RAD);               // 0.7880108

export function worldToScreen(wx, wy, wz = 0) {
  return { sx: wx, sy: wy * FLOOR_SQUASH - wz * HEIGHT_SCALE };
}
export function worldYToScreenY(wy, wz = 0) {
  return wy * FLOOR_SQUASH - wz * HEIGHT_SCALE;
}
export function screenToFloor(mx, my, camX = 0, camY = 0) {
  return { wx: mx + camX, wy: (my + camY) / FLOOR_SQUASH };
}
export function projectTelegraphTransform(ctx, wx, wy, worldAngle = 0) {
  ctx.translate(wx, wy * FLOOR_SQUASH);
  ctx.scale(1, FLOOR_SQUASH);
  if (worldAngle) ctx.rotate(worldAngle);
}
```

### Step 1.2 — Upgrade `createCameraForRig()` & Dual-Socket `sampleRigSockets()`
**Files:** `src/shared/kizuna_3d_skeletal_engine.mjs` (`lines 105, 1159–1176`), `src/shared/kizuna_modular_part_kit.mjs` (`ARCHETYPES`, `lines 234–380`).
1. Default `elevationDeg` in `createCameraForRig(spec)` to `BAKE_PITCH_DEG` (`38`) and update all 10 `ARCHETYPES[*].camSpec.elevationDeg` (currently `11°–16°`) to `38`.
2. Add an **`autoFitOrtho38Camera(rig, poseCallbackList, baseCamSpec)`** helper:
   * Sweeps neutral + all attack frames (`A01..A07`, `f = 0..15`) across all **8 azimuths (`0°, 45°, ..., 315°`)** at `elevationDeg = 38`.
   * Measures camera-space `maxAbsCamX`, `maxCamY`, `minCamY`.
   * Locks per-boss `targetY` to center `(minCamY + maxCamY) * 0.5` and `halfHeight = Math.max(baseHalfHeight, spanY / 1.80, maxAbsCamX / (0.90 * aspect))` so **every frame of every clip stays within `|ndc| <= 0.90` (0 clipping, 0 inter-frame scale jitter)**.
   * Computes `pxPerMeter`, `groundAnchorPx` (projection of `(0, 0, 0)`), and `centerOffsetY` (projection of torso/bounds center minus `groundAnchorPx.y`).
3. Update `sampleRigSockets(rig, camera, opts)` (`src/shared/kizuna_3d_skeletal_engine.mjs:1159–1176`):
   * Previously discarded 3D world coords immediately after projecting.
   * For every socket, compute relative to `GROUND_ANCHOR (0, 0, 0)` (projected to `[gaPx, gaPy]`):
     * `worldPos`: `[+wx.toFixed(4), +wy.toFixed(4), +wz.toFixed(4)]` (3D rig-space meters; `y` = height above floor).
     * `muzzleOffset`: `[Math.round(px - gaPx), Math.round(py - gaPy)]` (screen pixel offset of `[x, y, z]`).
     * `floorOffset`: `[Math.round(floorPx - gaPx), Math.round(floorPy - gaPy)]` (screen pixel offset of `[x, 0, z]` projected through the same 38° ortho camera).
     * Keep legacy `pixel: [px, py]` and `cell: [col, row]` for backwards compatibility with inspection tools.

### Step 1.3 — Surgical 3D Rig Fixes (Pre-Bake)
1. **`bananqueen` Self-Parenting Bug:**
   * In **both** `src/shared/boss_sources/stage2/stage2_worst_drift_part1_3d.mjs:740` and `src/shared/sources/stage2_worst_drift_part1_3d.mjs:740`:
     Change `sceptreL.add(sceptreL);` -> `sceptreL.add(tipL);`.
2. **Standardize Batch-1 Weapon/Ground Sockets (`src/shared/boss_sources/batch1/batch1_five_bosses_3d.mjs`):**
   * Ensure `GROUND_ANCHOR` at `(0, 0, 0)` and standardized `WEAPON_TIP_R` socket aliases exist on all 5 Batch-1 rigs:
     * `isoka` (`line 257`): alias/add `WEAPON_TIP_R` at `CARD_HAND_R` (`bones.weapon_R, 0, 0.18, 0.06`).
     * `ronin` (`line 558`): alias/add `WEAPON_TIP_R` at `KATANA_TIP` (`bones.weapon_R, 0.11, 1.66, 0`).
     * `brinebeard` (`line 1117`): alias/add `WEAPON_TIP_R` at `BRAWLER_FIST` & `WEAPON_TIP_L` at `ANCHOR_HEAD`.
     * `conductor` (`line 1703`): alias/add `WEAPON_TIP_R` at `BATON_TIP` (`bones.weapon_R, 0, 0.78, 0`).
     * `vespa` (`line 2360`): keep `STINGER_TIP` (`stinger, 0, -0.22, 0.30`) and also alias `WEAPON_TIP_R` to `STINGER_TIP` so shared runtime code resolves both seamlessly.
3. **Downward Pitch Dip on 9 Flagged High/Flat `MELEE_LUNGE` 3D Animations:**
   Apply downward weapon/torso pitch dips on active strike frames (`f = 6..10`) so elevated thrusts point visibly into the 38° floor telegraph:
   * `hollowwarden.A06` (`+1.33m` high -> dip `-0.55 rad`)
   * `thorndjinn.A01` (`+1.12m` high -> dip `-0.35 rad`)
   * `gargantua.A03` (`+1.03m` high -> dip `-0.30 rad`) & `gargantua.A04` (`+0.30m` -> dip `-0.22 rad`)
   * `timeoracle.A05` (`+0.39m` high -> dip `-0.28 rad`)
   * `sugarplum.A04` (`+0.27m` high -> dip `-0.25 rad`)
   * `pip.A02` (`+0.01m` flat -> dip `-0.20 rad`)
   * `librarian.A06` (`1.76m` flat high -> lower arc toward `~1.15m`)
   * `porkking.A02` (`-0.08m` flat chest-high -> dip `-0.22 rad`)
   * *(Note: `bananqueen.A03` at `-0.62m` and `sora.A01` at `-0.71m` already dip well — do not alter.)*

### Step 1.4 — Update Live Hero Baker, ItemForge Preview & Terrain Stamps to 38°
1. **`src/game/live_hero_ascii_baker.mjs`:**
   * Apply 38° X-pitch rotation to 3D hero landmarks/raycasts (`y' = y * HEIGHT_SCALE - z * FLOOR_SQUASH`, `z' = y * FLOOR_SQUASH + z * HEIGHT_SCALE`) instead of 0° flat elevation.
   * Return `{ canvas, width, height, logicalW, logicalH, bakePitchDeg: 38, groundAnchorPx: [gx, gy], centerOffsetY, weaponSockets: { WEAPON_TIP_R: { worldPos, muzzleOffset, floorOffset } } }`.
2. **`KIZUNA_CHARACTER_FORGE.html:2882–2883` (ItemForge Showcase):**
   * Update `elevationDeg: 14` -> `elevationDeg: BAKE_PITCH_DEG` (`38`).
3. **`src/game/terrain_arena_system.mjs`:**
   * `buildArenaLayoutForWave` (`line 292`): enforce `arenaH = Math.max(1320, layout.arenaH)`.
   * `getBiomeArchitectureStamp`: replace `root.rotation.x = 0.26` / `0.22` (`12.6°–14.9°`) with `PITCH_RAD` (`38°`).
   * `getHdAsciiObstacleStamp`: lock top/bottom ellipse aspect strictly to `FLOOR_SQUASH` and height to `HEIGHT_SCALE`.
   * `drawScrollingBiomeFloor`: squash flagstone `rowH` by `FLOOR_SQUASH` and draw `oathR` / astrolabe circles as `ctx.ellipse(cx, cy * FLOOR_SQUASH, r, r * FLOOR_SQUASH, 0, 0, Math.PI * 2)`.

### Step 1.5 — Re-Bake All `.kpack.json` Packs & Regenerate Approved Baseline Hashes
1. Update the pack baker (`scripts/build_kpack_runtime.mjs` + 3D boss rasterization runner) to:
   * Bake all **25 dedicated boss packs** (`models/pack/boss_*.kpack.json`), **3 forged insect bosses** (`models/pack/core_insects.kpack.json`), **14 heroes** (`models/pack/core_heroes.kpack.json`), and **15 mobs** (`models/pack/core_mobs.kpack.json`) at `BAKE_PITCH_DEG = 38` with 2-pass auto-fitted `halfHeight`/`targetY`.
   * Write header metadata into every `.kpack.json`: `{ bakePitchDeg: 38, halfHeight, targetY, pxPerMeter, groundAnchorPx, centerOffsetY }`.
   * Write dual socket objects (`worldPos`, `muzzleOffset`, `floorOffset`, `pixel`, `cell`) on every frame (`s`).
   * Ensure `boss_gatekeeper.kpack.json` / `boss_storm.kpack.json` carry explicit `bakePitchDeg: 38` & `GROUND_ANCHOR` metadata (or proxy `conductor` 38° rig for `storm`).
2. Re-compress any `.br`/`.gz` sidecars (`scripts/bake_lean_assets.mjs` / `scripts/tools/compress_packs_gzip.mjs` if used).
3. Regenerate `pipeline/approved_boss_baselines.json` SHA-256 hashes for the 6 benchmark bosses (`ronin`, `brinebeard`, `frost`, `lina_reverse`, `vespa`, `moonhowl`) **only after verifying 0 clips and 0 missing sockets**.

---

## Phase 2 — Runtime `GROUND_ANCHOR`, Camera/Mouse Unprojection, Y-Sort & Foot Hurtboxes

### Step 2.1 — Refactor Entity Coordinates to `GROUND_ANCHOR (wx, wy, wz = 0)`
**Files:** `src/game/combat_engine.mjs`, `src/game/boss_director.mjs`, `src/game/arena_renderer.mjs`.
1. Treat `(p.x, p.y)`, `(en.x, en.y)`, `(ob.x, ob.y)`, and `(drop.x, drop.y)` strictly as **flat world floor coordinates `(wx, wy)` at `GROUND_ANCHOR (wz = 0)`** between the character's feet.
2. Separate visual torso height as `centerOffsetY` (sourced from `.kpack.json` header or `live_hero_ascii_baker` return value):
   * Use `centerOffsetY` **only** for HP bars, status badges, floating combat text (`spawnFloatText`), and target-lock reticles — NEVER for floor collision or hurtboxes.
3. **Sprite Blitting (`arena_renderer.mjs:1831–2080`):**
   * Anchor every hero, boss, mob, and obstacle sprite so its baked `groundAnchorPx` lands directly on `(ent.x, ent.y * FLOOR_SQUASH - (ent.wz || 0) * HEIGHT_SCALE)`.
   * Anchor ground contact shadows (`arena_renderer.mjs:1726–1754`) directly at `(ent.x, ent.y * FLOOR_SQUASH)` with `ry = rx * FLOOR_SQUASH`.
4. **Pure `wy` Y-Sorting (`arena_renderer.mjs:1787–1829`):**
   * Remove legacy `+36 / +44 / +24 / +10` `FOOT_OFFSET_Y` hacks in `drawActors`; sort all standing actors (Hero, Boss, Mobs, Obstacles) strictly by `actor.y` (`wy`).
   * Keep Layer 4 (Telegraphs) & Layer 4.5 (Ground Zones) strictly below Layer 7 (Shadows) and Layer 8/9 (Standing Actors).
5. **Tight Foot Hurtboxes (`combat_engine.mjs:374, 1967, 2202, 2451, 2846`):**
   * All hurtbox & obstacle collision checks run in flat `(wx, wy)` at `wz = 0`, matching the rendered foot-shadow ellipse width (`HERO: 15px * HITBOX_FORGIVENESS_SCALE`, `SMALL_MOB: 14px`, `REGULAR_MOB: 22px`, `BOSS: 36–48px`).

### Step 2.2 — Mouse Unprojection, Camera Bounds, Culling & Minimap Sync
1. **Mouse Picking & Loot Hover (`KIZUNA.html:3951–3969`):**
   * Replace 1:1 `ay = screenY + camY` with `screenToFloor(screenX, screenY, camX, camY)` (`wy = (screenY + camY) / FLOOR_SQUASH`).
   * Keep `groundDrops` hover distance test in flat world `(wx, wy)`.
2. **Camera Follow & Clamping (`src/game/combat_engine.mjs:478–489`, `src/game/arena_renderer.mjs:1447–1466`):**
   * Compute `maxCamY = Math.max(0, Math.round((state.arenaH || viewH) * FLOOR_SQUASH) - viewH)`.
   * Target `state.camera.y = clamp(state.player.y * FLOOR_SQUASH - viewH * 0.5, 0, maxCamY)`.
3. **Frustum Culling (`src/game/arena_renderer.mjs:1516, 1801`):**
   * Cull obstacles and actors using projected `screenY = ob.y * FLOOR_SQUASH` against `[camY - 220, camY + viewH + 220]`.
4. **Tactical Minimap Viewport Rect (`src/game/arena_renderer.mjs:2619`):**
   * Update viewport stroke rect to:
     `ctx.strokeRect(mapX + camX * sx, mapY + (camY / FLOOR_SQUASH) * sy, Math.min(mapW, viewW * sx), Math.min(mapH, (viewH / FLOOR_SQUASH) * sy))`.

---

## Phase 3 — Unified Telegraphs, Socket-Anchored Origins & Attack-Archetype Visual Sync

### Step 3.1 — Unified Floor Telegraph Squash & Transform Order
**Files:** `src/game/arena_renderer.mjs` (`drawTelegraphShape:745–1095`, `drawSandboxAttackZones:460–743`), `src/game/boss_director.mjs`.
1. Route ALL floor telegraph shapes (`circle`, `ellipse`, `capsule`, `obb`, `sector`, `ring_arc`, `swept_multi_capsule`, plus custom `wobbleA01`, `honeybearA01`, `roninA01`) through `projectTelegraphTransform(ctx, wx, wy, worldAngle)` (`translate` -> `scale(1, FLOOR_SQUASH)` -> `rotate`).
2. Remove all inconsistent hardcoded `0.62 / 0.64 / 0.66` decorative inner-ring overrides so outer hit boundary and inner fill/lock rings are true concentric circles/capsules in world space projected once by `FLOOR_SQUASH`.
3. **Fix `wobble_seismic_slam` Double-Squash Bug (`src/game/boss_director.mjs:1184, 2559`):**
   * Remove pre-baked `slamRy = Math.round(slamRx * 0.64)` in simulation space; emit a world-space `circle` (`radius: slamRx`) so `FLOOR_SQUASH` projects it once to `0.6157`.

### Step 3.2 — Socket-Anchored Telegraph & Spawn Origins (`boss_director.mjs`)
* Update `beginBossAttack`, `resolveLinearOrFanRaySpec`, `spawnCanonicalBossProj`, and `executeCanonicalBossRelease` to read the boss's active-frame dual socket (`WEAPON_TIP_R`, `STINGER_TIP`, `STAFF_TIP`, `MOUTH_CAST`, etc.):
  * Floor telegraph & projectile centerline origin: `wx = boss.x + sock.worldPos[0] * scale`, `wy = boss.y + sock.worldPos[2] * scale`.
  * Initial projectile altitude: `wz = Math.max(0, sock.worldPos[1] * scale)`.

### Step 3.3 — Sync All 4 Shared Attack Handler Families + Custom Outliers
1. **Family A — Projectiles, Fans, OHKs & Boomerangs (75 attacks, `arena_renderer.mjs:2182–2295`):**
   * Remove hardcoded `const elevationPx = 18;`.
   * Draw contact shadow at `(pr.x, pr.y * FLOOR_SQUASH)` scaled inversely with `pr.wz`.
   * Draw projectile sprite lifted to `sy = pr.y * FLOOR_SQUASH - pr.wz * HEIGHT_SCALE`.
   * Linearly interpolate `pr.wz` down toward `0–8` across travel distance on aimed/slam projectiles; keep flat `(wx, wy)` collision with Z-band acceptance (`wz <= 72`).
2. **Family B — Beam Corridors (`moonhowl.A02`, `dreadnot.A03/A04`, `starweaver.A03–A05`, + beam OHKs; `boss_director.mjs:3085–3105`):**
   * Replace staggered 3-projectile fallback with a shared `renderElevatedBeamRibbon(ctx, beam)` pass:
     * Elevated beam core angled from boss `muzzleOffset` down to floor endpoint `(endWx, endWy * FLOOR_SQUASH - 8 * HEIGHT_SCALE)`.
     * Ground-burn / spark strip stroked along `wz = 0` (`(startWx, startWy * FLOOR_SQUASH)` -> `(endWx, endWy * FLOOR_SQUASH)`) matching the squashed floor telegraph.
3. **Family C — Forward Stabs / Thrusts & Melee Cleaves (37 attacks):**
   * Squash horizontal slash/cleave ribbons (`roninA01`, `wobbleA01`, `honeybearA01`, generic cleaves) by `FLOOR_SQUASH`, lifted by `weaponWz * HEIGHT_SCALE`.
   * Render a ground-wake / dust shear trail along `wz = 0` directly beneath forward stabs/lunges (`MELEE_LUNGE`).
   * Anchor `brinebeard.A02` chain hook (`arena_renderer.mjs:2101–2149`) and `isoka.A06` bungee wall/tether (`lines 551–611, 2151–2180`) from `muzzleOffset` down to projected floor/projectile positions with `wz = 0` shadows.
4. **Family D — Ground & Descending Zones (`frost.A05/A06/A07`, `lina_reverse.A04/A05`, `moonhowl.A06`, `wobble.A05/A06`, `sora.A05`, `bananqueen.A05`, `vespa` orbit swarms):**
   * Convert `lina_light_strike` / `meteor_strike` outer `ctx.arc` (`arena_renderer.mjs:625`), `frost_crystal_ohk` hex (`line 537`), and generic zone `ctx.arc` (`line 721`) to `FLOOR_SQUASH`-projected ellipses/polygons.
   * Drive descending meteors, icicles, starfall, and purple tomatoes via `wz(t) = lerp(startWz, 0, prog)` projected with `-wz * HEIGHT_SCALE` into the exact `(wx, wy * FLOOR_SQUASH)` ground ring.

---

## Phase 4 — Creator Toolbox Completion (`.krecipe.json`, Provenance & Arena Hot-Reload)

### Step 4.1 — Lossless `.krecipe.json` Persistence (Character Forge + ItemForge)
1. **`src/shared/kizuna_modular_part_kit.mjs` (`normalizeModularRecipe`):**
   * Add first-class schema fields so 100% of Character Forge edits round-trip losslessly:
     `weaponSubOverrides`, `nineLayerMaterial`, `crystalModifier`, `customClips`, `glbAttachment`, and `provenanceLog`.
   * Update `KIZUNA_CHARACTER_FORGE.html` (`saveActiveCharacter`, `btnExportJson`, `inpRecipeFile` import) to read/write all 6 fields into `<id>.krecipe.json` alongside a runtime-compatible 38° RLE `<id>.kpack.json`.
2. **ItemForge Persistence (`server.js` + `KIZUNA_CHARACTER_FORGE.html`):**
   * Add `GET /api/forge/items`, `POST /api/forge/items` (protected by `requireDevStudioWriteAccess`), and `DELETE /api/forge/items/:id` saving `models/custom/items/<id>.krecipe.json`.
   * Add **"Save Item (.krecipe.json)"** and **"Export Item JSON"** buttons in ItemForge (`KIZUNA_CHARACTER_FORGE.html`, near `btnItemResetOrig:6768`) so `appState.itemEditsById` persists across reloads instead of remaining in-memory only.
3. **Server Character Endpoint Upgrade (`server.js:351–544`):**
   * Support reading/writing `<id>.krecipe.json` + `<id>.kpack.json` (preserving backwards read compatibility with any legacy `.recipe.json`/`.pack.json` files).

### Step 4.2 — Automatic Human-Edit Copyright Provenance Logging
**Files:** `src/forge/history_intent_export.mjs`, `KIZUNA_CHARACTER_FORGE.html`.
1. Extend `ForgeCommandHistory` (`history_intent_export.mjs:60–157`) with structured diff recording (`recordEditEvent({ intentClass, action, target, before, after, inputSource })`):
   * Log every **slot/part swap**, **3D mouse gizmo drag commit** (`TransformControls` `dragging-changed` end on `partTweaks` or `jointOverrides`), **proportion/Sword Smith/Crystal Shell slider commit**, **color/material change**, and **ItemForge `artRecipe` change**.
2. Track session metadata: `{ schema: 'KIZUNA_PROVENANCE_V1', tool: 'KIZUNA_CHARACTER_FORGE', sessionStartedAt, updatedAt, editCount, humanEditDurationMs, recipeSha256, events: [...] }`.
3. Serialize `provenanceLog` into **every saved/exported `.krecipe.json`** AND embed a compact summary + `recipeSha256` inside the paired **`.kpack.json` header**.

### Step 4.3 — One-Click Hot-Load Straight into the Main Game Arena (`KIZUNA.html`)
1. **`src/game/kpack_streamer.mjs`:**
   * Export `injectRuntimeKpack(streamer, packId, rlePackData)` which registers a runtime `KIZUNA_KPACK_RLE_V1` pack directly into `streamer.rawPacks`, invalidates any cached frames for `packId`, and makes it immediately renderable without a page reload.
   * Add a lightweight converter `convertForgePackToRuntimeKpack(forgePack)` using existing `encodePackedFrameToRle()` (`kpack_streamer.mjs:60`).
2. **`KIZUNA_CHARACTER_FORGE.html`:**
   * Wire an `EngineLiveSyncBridge({ sourceTool: 'character_forge' })` instance and add a **"Playtest in Arena"** button (in both Character Forge Export/Header bar and ItemForge toolbar).
   * Clicking **"Playtest in Arena"** bakes the 38° RLE `.kpack.json`, saves `.krecipe.json` + `provenanceLog`, and publishes `CUSTOM_ASSET_HOTLOAD` (`{ kind: 'boss' | 'hero' | 'item', id, kpack, recipe, itemData }`) over `EngineLiveSyncBridge`.
3. **`KIZUNA.html:1466–1484`:**
   * Extend `forgeSyncBridge.subscribe(...)` to handle `CUSTOM_ASSET_HOTLOAD`:
     * `boss`: calls `injectRuntimeKpack`, registers/updates custom boss entry, and offers immediate arena spawn / wave swap.
     * `hero`: injects custom hero `.kpack.json` and switches active hero skin live.
     * `item`: merges custom item/artRecipe into active item registry + refreshes icon atlas cache.
   * In dev mode, also auto-load saved custom packs from `/api/forge/characters` and `/api/forge/items` on boot.

---

## Final Verification Gate (Required After Phases 1–4)

Create and run **`scripts/verify_38deg_projection_unity.mjs`** (plus existing checks) and report exact pass/fail numbers:
1. **`node scripts/verify_38deg_projection_unity.mjs`:**
   * `bakePitchDeg === 38` on **100%** of `.kpack.json` packs (`25` boss packs + `core_insects` + `core_heroes` + `core_mobs`).
   * **0 ortho frustum clips** (`|ndc| <= 0.92`) across all 3D rigs on neutral + all `A01–A07` frames across all 8 azimuths.
   * **0 missing dual sockets** (`worldPos`, `muzzleOffset`, `floorOffset`, `GROUND_ANCHOR`) across all baked frames.
   * Round-trip mouse math identity: `screenToFloor(worldToScreen(wx, wy, 0)) === (wx, wy)` within `1e-6`.
   * `bananqueen` builds with **0 Three.js console warnings**.
   * `wobble_seismic_slam` emits world `circle` (no `0.64` double-squash).
   * `arenaH >= 1320` on all waves in `buildArenaLayoutForWave`.
   * `.krecipe.json` round-trip preserves `weaponSubOverrides`, `nineLayerMaterial`, `crystalModifier`, `customClips`, `glbAttachment`, and non-empty `provenanceLog`.
2. **`node scripts/verify_boss_telegraph_unity.mjs`** — all 210 boss attacks pass timing & geometry unity.
3. **Build / Lint & Runtime Smoke Check:** `npm run lint`, zero `NaN` / uncaught console errors across `KIZUNA.html`, `KIZUNA_CHARACTER_FORGE.html`, and `KIZUNA_CREATOR_SANDBOX.html`, plus Playwright visual sanity verification across `ronin`, `wobble`, `dreadnot`, `lina_reverse`, `vespa`, `hollowwarden`, and `forge_broodmother_widow`.
