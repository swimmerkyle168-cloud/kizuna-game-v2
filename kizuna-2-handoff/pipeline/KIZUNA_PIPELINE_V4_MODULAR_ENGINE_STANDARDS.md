# KIZUNA Pipeline v4 — Codified Combat Standards & Modular 3D-to-ASCII Engine

## 1. Summary of Audited Changes Through Today
All visual, mechanical, and rendering refinements developed across the 8 calibrated KIZUNA bosses are now locked as automated blocking gates in `pipeline_quality_gates_v4.json` and `scripts/kizuna_pipeline.mjs`:

1. **Render Layer Z-Ordering (Diablo 2 / WoW / PoE Discipline)**:
   - Ground telegraphs (`2:FLOOR_TELEGRAPH`) and ambient floor glow strictly render **underneath** all entity sprites (`6:PHYSICAL_BODY`) and player markers (`15:PLAYER_REFERENCE_MARKER`).
   - Elevated foreground VFX (`13:ACTIVE_PROJECTILES`) and Conductor A06 foreground rising debris (`DEBRIS_FRONT`) are cleanly separated from `FLOOR` drum-zone telegraphs so bosses, mobs, and the player never get buried under flat floor zones.
2. **Combat Clarity & Clutter Caps**:
   - **Grand Conductor (A01–A04)**: Staff ribbon spacing tightened (`4.2`), ribbon fill reduced (`0.11`), trailing wake halved (`6` steps, `2.2` width), weaponized note halo slimmed (`13px` radius, `1.9` stroke), and A04 inward qi accumulation streams halved (`8` streams) so every projectile silhouette stays unmistakable in bullet-hell combat.
   - **Isoka**: Ambient idle lightning reduced by **75%** with alternating faint/strong forks (`0.40` / `0.92`) plus a deliberate pre-cast intensity ramp during windup (`F00..F06`) so reactive lighting signals danger instead of creating idle noise.
3. **Cross-Layer Palette Cohesion**:
   - Shared 4-stop thermal palette (`wing_flame`: `#e42a16 -> #ff7420 -> #ffd446 -> #fffcd0`) enforced across both 3D skeletal rasterization and 2D Canvas overlays (Lina Flame Wings + Twin Orbiting Dragons).
4. **Build Script & Sync Integrity**:
   - All 3D bake scripts (`build_all_3d_skeletal_bosses.mjs`, `build_conductor_projectiles.mjs`) use `import.meta.url` path resolution (zero CWD coupling) and call `assertRigFinite()` on every baked frame.
   - Full export mirror parity between `kizuna-2-handoff/models/export` and `models/export`, dual-sandbox byte parity, and untouched SHA-256 lock on `KIZUNA_Complete_Edition.html`.

---

## 2. First-Time Developer Premortem (Why Modular Sprite Engines Fail & How v4 Prevents It)
| Risk | How It Fails | Pipeline v4 Safeguard |
|---|---|---|
| **Style Drift** | Mixing hand-drawn PNGs, raw Blender renders, and ASCII breaks KIZUNA's aesthetic. | **Single Volumetric Rasterizer**: Procedural parts AND imported Blender `.GLB` meshes pass through the exact same `rasterizeRigToAscii128` 3×4 supersampled engine with `MATERIAL_BANKS` + 12-step quantized RGB. |
| **Canvas2D Performance** | Running WebGL per-mob inside a 60fps Canvas2D bullet-hell drops frames. | **Author in 3D → Bake to Packed ASCII → Play on Canvas2D**: Runtime only blits pre-baked packed ASCII frames (`g`, `p`, `ci`) + projected 2D sockets. |
| **Socket & Clipping Drift** | Swapping weapons or wings breaks projectile origins and causes clipped boxes. | **7 Mandatory Canonical Sockets** (`GROUND_ANCHOR`, `CHEST_CORE`, `CROWN_APEX`, `WEAPON_TIP_R`, `HAND_CAST_L`, `BACK_WING_L`, `BACK_WING_R`) projected automatically per direction, plus `assertRigFinite()` on every pose. |
| **Scale Inconsistency** | New mobs look giant or tiny next to calibrated bosses. | **5 Locked Body Archetypes** (`humanoid_athletic`, `humanoid_regal`, `humanoid_heavy`, `quadruped_beast`, `hovering_insectoid`) calibrated to KIZUNA's `128×74` (`2.6×4.05`) cell ratio. |

---

## 3. In-House VTuber / Blender-Compatible Authoring Loop ("KIZUNA Character Forge")
1. Pick a **Body Archetype** (`humanoid_regal`, `humanoid_athletic`, `humanoid_heavy`, `quadruped_beast`, or `hovering_insectoid`).
2. Snap modular parts across **8 slots** (`head`, `hairOrHelm`, `torso`, `arms`, `legs`, `backProp`, `weaponR`, `weaponL`) — or drop a custom **Blender `.GLB`** onto any bone socket via `attachExternalGlbToSocket()`.
3. Pick a canonical **Theme Palette** (or fine-tune primary/secondary/accent/skin/glow colors).
4. Inspect live side-by-side in the **Dual 3D Orbit + 128×74 Canvas2D ASCII Viewport** across all 8 directions and 6 combat poses.
5. Click **Bake Sprite Pack** or **Test in Combat Arena** to bake all 8 directions + sockets and walk-test `@ PLAYER` immediately inside `KIZUNA_CREATOR_SANDBOX.html`.
6. Export **Recipe JSON**, **Canvas2D Runtime Pack JSON**, or **Blender `.GLB`** at any time.
