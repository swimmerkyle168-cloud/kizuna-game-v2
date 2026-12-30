---
name: unified-38deg-projection-and-telegraph-unity
description: Enforce canonical 38-degree orthographic projection (FLOOR_SQUASH = 0.6157, HEIGHT_SCALE = 0.788), 2.5D collision bands, and single-source hitbox-derived telegraphs across 3D cameras, sprites, and arenas.
---

# Unified 38° Projection & Telegraph-to-Hitbox Unity

> **Canonical Scope:** Owns 2.5D/3D coordinate math, 2.5D elevation band gates, Frost benchmark height scaling, and 1:1 hitbox-to-telegraph derivation (`src/shared/projection_38deg.mjs`, `src/game/telegraph_truth.mjs`, `docs/MATH_AND_COMBAT.md`).

## Triggers
- Modifying cameras, sprite `pxPerMeter` framing, pointer unprojection, melee/projectile collision volumes, or ground telegraphs.

## Core Workflow
1. **Single Projection Source:** Import `PITCH_RAD = 38°`, `FLOOR_SQUASH = sin(38°)`, `HEIGHT_SCALE = cos(38°)`, `worldToScreen`, and `screenToFloor` solely from `src/shared/projection_38deg.mjs` (`< 1e-6` round-trip error).
2. **Keep Hitboxes Un-Squashed:** Store `circle`, `ellipse`, `obb`, `capsule`, `swept_multi_capsule`, and `ring_arc` in isotropic world `(wx, wy)` coordinates; apply `FLOOR_SQUASH` ONLY at projection/render time.
3. **Gate 2.5D Elevation & Single-Source Telegraphs:** Require `[elevationZ - thickness/2, elevationZ + thickness/2] ∩ [zMin, zMax]` alongside 2D overlap (`0.85` inner hero hurtbox grace), and drive floor warnings via `deriveTelegraphFromHitbox` (`null` immediately on `RECOVERY`).
4. **Lock Dual Sockets & Scaling:** Bind baked `{ worldPos, muzzleOffset, floorOffset }` sockets and maintain `HERO_TARGET_FROST_RATIO = 0.72` vs Frost `139px` visible body benchmark with matched camera `pxPerMeter`.

## Non-Duplicated Invariants
- Zero double-squashed radii (`ry * 0.64`) in gameplay math; `|ndc| <= 0.92` and `bakePitchDeg === 38` on baked rigs.
- Align 3D ortho cameras at `(targetX, dist * FLOOR_SQUASH, targetZ + dist * HEIGHT_SCALE)`; never linger telegraphs into recovery frames.

## Failure Modes & Output Contract
- **Failure Modes:** Neutral vs attack KPACK camera zoom jumps (`ART-0`); separate hardcoded telegraph vs hitbox coords; dashed tracking rings lingering after `lockFrame`.
- **Output / Checkpoint Contract:** Run `node scripts/verify_38deg_projection_unity.mjs` and report `ROUND_TRIP_ERR | NDC_MAX | TELEGRAPH_PARITY | RECOVERY_LINGER_MS`.
