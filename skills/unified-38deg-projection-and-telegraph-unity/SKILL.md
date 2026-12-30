---
name: unified-38deg-projection-and-telegraph-unity
description: Enforce a single canonical orthographic pitch (38°) across 3D cameras, 2D sprites, pointer unprojection, and floor telegraphs, while deriving every floor warning directly from live 2.5D collision volumes. Use for top-down 2.5D action games with telegraphed attacks.
---

# Unified 38° 2.5D Projection & Telegraph-to-Hitbox Unity

## Trigger Conditions
- Combining 3D WebGL geometry or pre-baked 3D sprites with a 2D top-down collision plane and ground telegraphs.
- Eliminating visual/hitbox drift, double-squashed ellipses, lingering post-recovery warnings, or altitude mismatch bugs.

## Core Architectural Rules & Contracts
1. **Single Projection Source of Truth (`projection_38deg.mjs`):** Every camera, rasterizer, shadow, telegraph, and pointer unprojector MUST import `PITCH_RAD = 38°`, `FLOOR_SQUASH = sin(38°)`, and `HEIGHT_SCALE = cos(38°)` from one module.
2. **Exact Invertibility:** `screenToFloor(worldToScreen(wx, wy, 0))` MUST round-trip with error `< 1e-6`.
3. **Never Double-Squash Hitboxes:** Store all collision primitives (`circle`, `ellipse`, `obb`, `capsule`, `swept_multi_capsule`, `ring_arc`/`sector`) in true isotropic world `(wx, wy)` floor coordinates. Apply `FLOOR_SQUASH` ONLY at render time when projecting onto screen space.
4. **2.5D Elevation Band Gate:** Every attack volume carries `(elevationZ, strikeThicknessZ)` and every actor carries `(zMin, zMax)` derived from body proportions. Contact requires both 2D `(wx, wy)` overlap AND vertical band intersection `[elevationZ - thickness/2, elevationZ + thickness/2] ∩ [zMin, zMax]`.
5. **Single-Source Telegraph Derivation & Zero Linger:** Telegraphs MUST read geometry directly from the live hitbox struct (`deriveTelegraphFromHitbox`) and return `null` immediately upon entering `RECOVERY`.

## Step-by-Step Implementation Blueprint
1. **Create `projection_38deg.mjs`:**
   - Export `worldToScreen(wx, wy, wz, camX, camY)` → `{ sx: wx - camX, sy: wy * FLOOR_SQUASH - wz * HEIGHT_SCALE - camY }`.
   - Export `screenToFloor(sx, sy, camX, camY)` → `{ wx: sx + camX, wy: (sy + camY) / FLOOR_SQUASH }`.
2. **Align 3D Orthographic Camera to 2D Canvas:**
   - Position camera at `(targetX, dist * FLOOR_SQUASH, targetZ + dist * HEIGHT_SCALE)` looking at `(targetX, 0, targetZ)`, where `targetZ = ((camY + viewH * 0.5) / FLOOR_SQUASH) * WORLD_SCALE`.
3. **Bake Dual Sockets Into Sprites:**
   - Export each actor socket with `{ worldPos: [x,y,z], muzzleOffset: [dx,dy], floorOffset: [dx,dy] }` so projectile origins and ground-projected telegraphs stay locked at all 8 facings.
4. **Unify Collision & Telegraph Primitives:**
   - Implement `pointTestCombatShape` with continuous swept segment tests (`sweptProjectileHitsCircle`) and an inner player hurtbox grace scale (`0.85`).
   - Drive floor telegraph rendering directly from active hitbox objects; clear/deactivate hitboxes at the exact frame `RECOVERY` starts.
5. **Write an Automated Unity Test (`scripts/verify_38deg_projection_unity.mjs`):**
   - Assert `bakePitchDeg === 38` on all packs, `|ndc| <= 0.92` (zero clipping), dual-socket presence, and `< 1e-6` round-trip projection error.

## Anti-Patterns & Pitfalls Solved
- **Pre-squashing collision radii (`ry = r * 0.64`) in gameplay code:** Causes double-squashing when the renderer also multiplies by `FLOOR_SQUASH`.
- **Hard-coding separate telegraph coordinates from hitbox coordinates:** Guarantees desync when bosses lunge, clamp against arena walls, or scale with difficulty.
- **Allowing telegraphs to fade out during recovery frames:** Misleads players into wasting dashes after danger has ended.
