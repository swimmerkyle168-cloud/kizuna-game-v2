# ANVIL2D — Canvas2D / WebGL2 / Three.js Render Parity Audit

**Mode:** Read-Only Forensic Audit (No source files modified)  
**Primary Modules:** `src/game/arena_renderer.mjs`, `src/shared/three_world_scenes.mjs`, `src/shared/webgl_ascii_shader.mjs`, `src/game/kpack_streamer.mjs`, `src/game/hero_avatar_rig.mjs`, `KIZUNA.html`

---

## 1. Camera Math Parity Verification
- `src/shared/three_world_scenes.mjs:3620`:
  - `targetZ = ((camY + viewH * 0.5) / FLOOR_SQUASH) * WORLD_SCALE`
  - `orthoCam.position.set(targetX, dist * FLOOR_SQUASH, targetZ + dist * HEIGHT_SCALE)` looking at `(targetX, 0, targetZ)`.
  - Screen vertical projection along camera up `(0, cos(38°), -sin(38°))` equals `wz * WORLD_SCALE * cos(38°) - wy * WORLD_SCALE * sin(38°)`, matching `projection_38deg.mjs` (`sy = wy * FLOOR_SQUASH - wz * HEIGHT_SCALE`).
  - **Classification:** `NOT_A_DEFECT` (camera pitch angle itself is mathematically aligned).

---

## 2. Confirmed Render Parity Defects

### DEF-08a [CRITICAL — CONFIRMED] 3D Actor Pass Reads Non-Existent Hero & Boss Fields
- **File:** `src/game/arena_renderer.mjs:1845–1867`.
- **Verified against live object schemas (`combat_engine.mjs:390–418`, `boss_director.mjs:517–545`):**

| 3D Opt Field (`arena_renderer.mjs`) | Code Reads | Actual Live Field | Runtime Result |
|---|---|---|---|
| `heroZ` (`1847`) | `p.z` | *(none)* | Always `0` |
| `heroFacing` (`1848`) | `p.facingAngle` | `p.facingRad` | Falls back to `p.aimY/p.aimX` (also missing on `p` — lives on `state.input`!) |
| `heroPose` (`1849–1852`) | `p.dashTimer`, `p.attackTimer`, `p.fireCooldown`, `p.castTimer` | `p.dashActiveFrames` | Can **never** enter `'lunge'`, `'slash'`, or `'cast'` — stuck in `'run'`/`'idle'` |
| `bossFacing` (`1862`) | `Math.atan2(p.y - boss.y, p.x - boss.x)` | `boss.castAngle` / `boss.lockedCastAngle` | Ignores locked cast facing during attacks |
| `bossPose` (`1863`) | `boss.windupTimer > 0`, `boss.casting` | `boss.attackState === 'casting'` | **Stuck in `'idle'` forever** |
| `bossName` (`1864`) | `boss.name` | `boss.displayName` | Always `''` |
| `bossId` (`1865`) | `boss.id` | `boss.bossId` | Passes **numeric UID** (e.g., `1`, `2`) instead of `'frost'`, `'ronin'`, etc.! |

### DEF-08c [CRITICAL — CONFIRMED] 3D Slash Pass Permanently Empty (`0` Slashes Rendered)
- **File:** `src/game/arena_renderer.mjs:1810–1811`.
- **Code:** Checks `Number.isFinite(hb.x) && Number.isFinite(hb.y)` and `hb.kind === 'slash' || hb.kind === 'melee' || hb.arc`.
- **Actual Pool Shape:** Live hitboxes store geometry inside `hb.shape` (`hb.shape.kind`, `hb.shape.x`, `hb.shape.y`), NOT top-level `hb.x`, `hb.y`, `hb.kind`.
- **Result:** `_arenaSlashActiveScratch.length` is **always `0`**.

### DEF-08d [HIGH — CONFIRMED] Single-Boss-Only 3D Forward (Dual Bosses Invisible in 3D)
- **File:** `src/game/arena_renderer.mjs:1859–1867`.
- **Code:** `if (!primaryBoss && (e.isBoss || e.isActiveBoss)) { primaryBoss = e; continue; }`.
- **Impact:** In multi-boss encounters (`pip` & `pop`, etc.), the second boss is skipped from the 3D scene while skipped in Canvas2D when `use3dActors === true`.

### DEF-08e [HIGH — CONFIRMED] 24-Projectile 3D Cap Hides Excess Projectiles
- **Files:** `src/game/arena_renderer.mjs:1742, 2889, 2911`, `src/shared/three_world_scenes.mjs:3940`.
- **Code:** `_arenaProjLightsScratch` caps synced 3D projectiles at **`24`**, yet when `use3dActors` is `true`, Canvas2D suppresses **all** player projectiles (`2889`) and mob shots (`2911`).
- **Impact:** Projectile #25+ becomes **100% invisible** in bullet-hell bursts.

### DEF-08f [CRITICAL — CONFIRMED] 3D Projectile Height & Entity Anchor Offsets
- `arena_renderer.mjs:1748` copies `slot.z = Number(pr.z ?? pr.wz) || 0` — always `0` due to DEF-02 (unless `hopAmp` leaked!).
- `three_world_scenes.mjs:3946` renders 3D projectiles at `Y = 1.08 + slot.z * WORLD_SCALE` (`1.08` units = **`54 px`** hardcoded elevation vs canonical `elevationZ = 46 px`).
- `three_world_scenes.mjs:3808, 3816, 3833, 3841, 3861` lift 3D entity anchors by hardcoded **`+0.08` Y** (`+4 world px`), while Canvas2D hurtbox rings/pips render at `y = 0` (`p.y * FLOOR_SQUASH`).

### DEF-09 [HIGH — CONFIRMED] Hybrid 3D/2D Split & Canvas2D Alignment Defects
1. **Hybrid 3D/2D Boss Overlay (`arena_renderer.mjs:1878, 2521, 2575–2622, 2682, 2889, 2923–3038`):** When `use3dActors === true`, Canvas2D hides 2D hero/boss/mob bodies and player/mob projectiles, **yet still draws** 2D boss ASCII cape/hem overlays, Phase-2 embers, and 2D boss projectiles on top of the 3D scene.
2. **Projectile Trail History Height Bug (`arena_renderer.mjs:2957–2958`):** Uses **current** `prWz` for all historical trail samples instead of per-sample stored `wz`, causing hopping/descending projectile wakes to float flat at the head's current altitude.
3. **Bungee Corner Height Break (`arena_renderer.mjs:2852–2861`):** Past bungee turn corners render at `y * FLOOR_SQUASH` (`wz = 0`), while the final segment jumps straight up to `prScreenY` (`prGroundY - prWz * HEIGHT_SCALE`).
4. **Brinebeard Chain Tether Fallback (`arena_renderer.mjs:2797–2798`):** Reads `pr.muzzleOffX` / `pr.muzzleOffY` (always `undefined` due to DEF-02), falling back to `(0, -28 * HEIGHT_SCALE)`.
5. **Camera Rounding Jitter Seam (`arena_renderer.mjs:1835–1836` vs `1885`):** Passes unrounded `camX` into `renderArenaBiome3D` while Canvas2D applies `ctx.translate(-Math.round(camX), -Math.round(camY))`, allowing up to `0.5 px` floor-to-telegraph shimmer during slow scrolling.
6. **Software GL Sub-Resolution RT (`webgl_ascii_shader.mjs:1002–1014`):** On SwiftShader/software rasterizers, internal 3D render target drops to `720 × 428` and output buffer caps at `1280 × 760` while Canvas2D draws at full DPR (`1.0–2.0`).
7. **Sprite Scale Guard Masking Pack Drift (`arena_renderer.mjs:1480–1486, 2560–2566, 2622`):** `getBossBitmap` passes constant `ENGINE_CONSTANTS.CELL_W, CELL_H` for both neutral and attack packs, masked by `0.62 * (en.scale || 1) * frameScaleGuard` even though `neutralCam.pxPerMeter` vs `attackCam.pxPerMeter` jumps up to `+48.3%` (`boss_isoka`).
