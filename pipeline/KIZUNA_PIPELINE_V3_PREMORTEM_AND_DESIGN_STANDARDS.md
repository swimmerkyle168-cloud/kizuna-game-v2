# KIZUNA Design & Production Pipeline v3 — Standards & Premortem Registry

- **Schema Version**: `3.0.0`
- **Updated**: `2026-12-09`
- **Protected Live Game Lock (`KIZUNA_Complete_Edition.html`)**: `88a9c5ef86016f180b398f81421d39eb80fa1170cdea1c78709dd445c5d37d7d`

---

## 1. Core Boss Design Philosophy (Creator Standard)

Every boss, sprite, companion, telegraph, and projectile in KIZUNA must satisfy three non-negotiable creative pillars:

1. **Thematic Logic & Causality**: Every boss has a unified mechanical and visual lore chain (`Neutral Form -> Idle Presence -> Windup Telegraph -> Cast Socket -> Projectile/Entity -> Impact/Floor Residue`). Attacks and weapons belong strictly to that boss's material identity (no generic blobs, floating dots, or disconnected effects).
2. **Cross-Layer Art-Style & Palette Consistency**: 3D-baked volumetric ASCII sprites and 2D Canvas companions/VFX share the same luminance range, saturation curve, silhouette sharpness, and glow behavior (`Glow ON` and `Glow OFF` both remain readable). Example: Lina's twin 2D fire dragons share the exact 4-stop thermal palette (`#e42a16` -> `#ff7420` -> `#ffd446` -> `#fffcd0`) and swept pinion plume grammar of her 3D flame wings.
3. **Crafted Detail & Motion Fidelity**: Every attack slot (`A01`–`A07`) receives individualized 3D rig/wing articulation and individualized companion choreography synchronized to windup, active release, and recovery beats.

---

## 2. Premortem Registry — Past Failures & Permanent v3 Safeguards

| Premortem Failure Mode | Root Cause Observed | Permanent v3 Blocking Gate |
|---|---|---|
| **1. Silent `NaN` Limb / Wing Wipeout** | Property type mismatch (`rot[0]` vs `rot.x`, missing arg coercion) silently produced `NaN` bone Euler values, stripping Lina's 3D flame wings out of all `A01`–`A07` frames without throwing. | `PASS_RIG_MATH_AND_ATTACK_MOTION`: `assertRigFinite` validates finite `pos`/`rot`/`scale` on every baked frame, paired with minimum silhouette occupancy & per-attack delta checks. |
| **2. Generic Motion Reuse Across Attacks** | New visual parts (wings, companions) defaulted to one idle sinusoidal flutter or circular orbit instead of responding uniquely to each attack slot. | `PASS_RIG_MATH_AND_ATTACK_MOTION`: Enforces distinct per-attack rig wing profiles and per-attack 2D companion trajectories across all 7 slots (`A01`–`A07`). |
| **3. Cross-Layer Palette & Brightness Drift** | Hand-authored 2D companions used dimmer/redder stops while 3D baked meshes used bright high-saturation thermal ramps, causing 2D companions to look dull beside the sprite. | `PASS_ART_STYLE_PALETTE_COHESION`: Shared canonical color/luminance tokens (`wing_flame`, frost crystal, moonhowl spectral, isoka violet-crimson) verified across both 3D shader & Canvas renderer. |
| **4. Stale Contracts & Missing Audit Scripts** | Contract JSONs drifted behind live sandbox reworks (e.g., old Lina fireball/flamethrower notes vs. live Solar Greatwave / Dragon-Breath Convergence), while referenced audit scripts (`kizuna_pipeline.mjs`) were unimplemented. | `PASS_THEMATIC_LOGIC_SYNC`: Executable `kizuna_pipeline.mjs audit` enforces 1:1 contract-to-sandbox attack metadata parity across all 8 roster bosses. |
| **5. Working-Directory Coupling in Build Tools** | Bake scripts resolved relative `'kizuna-2-handoff/models/export'` paths while the runner spawned inside `kizuna-2-handoff`, failing with `ENOENT`. | `PASS_SYNC_AND_LIVE_GAME_LOCK`: Bake scripts resolve paths strictly from `import.meta.url` so builds are cwd-independent. |
| **6. Dual-Sandbox & Export Desync** | Updating root sandbox without handoff mirror, or baking exports without `--sync-exports` and `?v=...` cache-busting, served stale sprites. | `PASS_SYNC_AND_LIVE_GAME_LOCK`: Automated byte-for-byte parity checks on dual sandboxes, export mirrors, cache-bust tags, and live-game SHA-256 checksum. |

---

## 3. Roster Thematic & Causal Summary (8 Active Calibration Bosses)

- **Boss 01 — Lina Reverse (Princess Fire Maiden)**: Living `wing_flame` 4-stop thermal palette (`#e42a16 -> #ff7420 -> #ffd446 -> #fffcd0`), royal Solar Blade + bare-shoulder flame gown, sculpted 3D flame wings + matching twin Eastern fire dragons choreographed uniquely across `A01`–`A07`.
- **Boss 02 — Frost (Ice Empress)**: Crystalline facet & frost-wing silhouette, `STAFF_TIP` casting origin, shell-shatter OHK transformation, zero generic ghost SFX.
- **Boss 03 — Moonhowl (Spectral Wolf Beast)**: True quadruped wolf rig (`body_plan: quadruped`), crescent crest chakrams, sonic maw howl, pounce/claw physics, and crimson Blood-Moon dash.
- **Boss 04 — Isoka (Phantom Magician)**: Playing-card deck orbit, elastic pink Bungee Gum tethers, color-coded throw/fan/hover cards, pre-cast ramping dark-purple lightning alternating faint/strong, Bloodlust Ace OHK.
- **Boss 05 — Ronin (Wandering Blademaster)**: Scabbard (`SCABBARD_MOUTH`) iaijutsu draw tensions, staggered katana windslashes, shuriken cone, spinning caltrops, and Kyudo Yumi longbow draw.
- **Boss 06 — Captain Brinebeard (Admiral Brawler)**: Expanded 3D iron gauntlet (`BRINE_IRON_FIST_R`), detachable chained 3D Sea Anchor hook/whirlwind, abyssal whirlpools, War Galleon cannonade, and curling Tsunami wall.
- **Boss 07 — The Grand Conductor (Phantom Maestro)**: Musical 4/4 score staffs, 3D transverse silver flute + Vocal Echo harmony, floating 7-string Guzheng, twin Taiko drums, and rotating silver baton OHK.
- **Boss 08 — Queen Vespa (Royal Hive Empress)**: Quad-wing insectoid anatomy, `STINGER_TIP` chitin lance detach/lunge/dash, amber slinky hornet helix, turret/worker bee formations, and crimson royal stinger charge.
