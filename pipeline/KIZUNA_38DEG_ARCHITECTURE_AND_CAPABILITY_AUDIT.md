# KIZUNA — Unified 38° Architecture Guide, Read-Only Engine Capability Audit & 3-Phase Integration Plan

> **Document Scope:**
> 1. **Part 1 — Unified 38° Projection & Creator Toolbox Architecture:** Complete reference for the shipped 38° orthographic camera standard, dual 3D/floor sockets, runtime `GROUND_ANCHOR` math, lossless `.krecipe.json` + `provenanceLog` pipeline, and live hot-loading.
> 2. **Part 2 — Read-Only Engine Capability Audit:** Exact file/class/function inventory across `KIZUNA_CHARACTER_FORGE.html`, `KIZUNA_CREATOR_SANDBOX.html`, `src/forge/*`, `src/game/*`, `src/shared/*`, `src/engine/*`, `scripts/*`, and `server.js` for (1) Visual Attack & Frame-Event Editing, (2) Procedural SFX & Grid-Locked Particle Design, and (3) One-Click Mod (`.kwad.json`) & Standalone Export — including verified gaps, duplication warnings, and an existing build-time crash bug discovered during audit.
> 3. **Part 3 — 3-Phase Integration Plan (Pillars A, B, C):** Actionable, zero-duplication engineering plan anchored to `FLOOR_SQUASH = 0.6157`, `.krecipe.json`, `provenanceLog`, and existing KIZUNA engine primitives.

---

# PART 1: Unified 38° Projection & Creator Toolbox Architecture

## 1.1 Single Source of Projection Truth (`src/shared/projection_38deg.mjs`)

Every 3D sprite baker, live hero baker, ItemForge preview, arena terrain system, telegraph renderer, mouse unprojection, and camera/minimap transform now consumes one canonical math module: **`/src/shared/projection_38deg.mjs`**.

| Constant / Helper | Exact Value / Formula | Purpose |
|---|---|---|
| `BAKE_PITCH_DEG` | `38` | Unified downward orthographic camera pitch (WC3 / Dota 2 feel) |
| `PITCH_RAD` | `(38 * Math.PI) / 180` (`≈ 0.663225 rad`) | Pitch in radians |
| `FLOOR_SQUASH` | `Math.sin(PITCH_RAD)` (`≈ 0.615661`) | Ground-plane Y foreshortening ratio (`wy → screenY`) |
| `HEIGHT_SCALE` | `Math.cos(PITCH_RAD)` (`≈ 0.788011`) | Vertical elevation screen ratio (`wz → -screenY`) |
| `worldToScreen(wx, wy, wz)` | `{ sx: wx, sy: wy * FLOOR_SQUASH - wz * HEIGHT_SCALE }` | Projects 3D simulation coordinates `(wx, wy, wz)` to Canvas 2D screen pixels |
| `screenToFloor(mx, my, camX, camY)` | `{ wx: mx + camX, wy: (my + camY) / FLOOR_SQUASH }` | Unprojects mouse cursor / viewport coordinates onto the `wz = 0` ground plane |
| `projectTelegraphTransform(ctx, wx, wy, angle)` | Translates to `(wx, wy * FLOOR_SQUASH)`, scales `(1, FLOOR_SQUASH)`, rotates by `angle` | Renders circles, cones, corridors, and beams cleanly onto the 38° floor plane |
| `pitchPoint38(x, y, z)` | Projects rig-space `[x, y, z]` (`+Y` up, `+Z` toward camera) onto camera plane | Exact parity between Three.js orthographic bake and Canvas 2D runtime |

### 3D Coordinate & Anchor Contract
- **3D Rig Convention:** `+Y` Up, `+Z` toward camera, Orthographic projection locked to `BAKE_PITCH_DEG = 38`.
- **Root Origin (`GROUND_ANCHOR`):** Sprite `(0, 0)` is anchored strictly at `(0, 0, 0)` on the ground plane between the character's feet. Visual torso/bounds elevation is exported separately as `centerOffsetY` so simulation `(wx, wy)` never drifts.
- **Auto-Fitted Frustum:** `createCameraForRig()` scans neutral + `A01–A07` attack frames to fit `halfHeight`/`targetY`, achieving **0 clipped rigs** (`|ndc| <= 0.92`) across all **30 baked `.kpack.json` bundles**.

---

## 1.2 Dual 3D + Floor-Projected Socket Contract (`.kpack.json`)

Every `.kpack.json` header records `bakePitchDeg: 38` and `groundAnchor: [0, 0, 0]`. For every weapon/muzzle socket per frame and facing angle (`WEAPON_TIP_R`, `WEAPON_TIP_L`, `STINGER_TIP`, `MAW_MOUTH`, etc.), `sampleRigSockets()` exports **both** elevated and ground-projected coordinates relative to `GROUND_ANCHOR`:

```json
{
  "worldPos": [0.82, 1.35, 0.44],
  "muzzleOffset": [42, -58],
  "floorOffset": [42, 18]
}
```

- **`worldPos: [x, y, z]`** — Rig-space 3D coordinates (`y` = vertical elevation above floor).
- **`muzzleOffset: [dx, dy]`** — Screen pixel offset of `[x, y, z]` for spawning floating projectiles, weapon glints, and muzzle sparks.
- **`floorOffset: [dx_floor, dy_floor]`** — Screen pixel offset of `[x, 0, z]` (`y = 0`) directly underneath the weapon tip for spawning floor telegraphs, ground impact rings, and projectile ground shadows.
- **Verified Coverage:** All **3,546 / 3,546** exported sockets across the 30 `.kpack.json` packs carry full dual-socket payloads, with SHA-256 hashes sealed in `pipeline/approved_boss_baselines.json`.

---

## 1.3 Runtime 2.5D Simulation & Rendering Rules

Implemented across `KIZUNA.html`, `src/game/combat_engine.mjs`, `src/game/arena_renderer.mjs`, and `src/game/boss_director.mjs`:

1. **Single Ground-Plane Simulation (`wx, wy`):** Movement, hurtboxes (`wz = 0` foot circles), hitboxes, telegraphs, and swept projectile collision all run in un-squashed world ground coordinates `(wx, wy)` with `minArenaH = 1920` (enforcing `arenaH >= 1320` so the 38° foreshortened viewport never reveals empty margins).
2. **Pure `wy` Y-Sorting:** Entities, props, and floor-anchored structures depth-sort strictly by ground-plane `wy`.
3. **38° Unprojection Everywhere:** Mouse aiming, loot pickup hover, camera clamping, frustum culling, and minimap viewport rectangles all use `FLOOR_SQUASH` (`0.6157`) / `screenToFloor()`.
4. **Dual-Socket Attack Sync:** Launch origins resolve elevated `muzzleOffset` (floating sprite) alongside `floorOffset` (ground shadow & telegraph origin), including `beam_corridor` and `wobble_seismic_slam` world-space circles.
5. **Render Performance Law (Enforced by `scripts/check_lean_budgets.mjs`):**
   - `0` `ctx.filter` calls, `0` `shadowBlur` calls, `0` `getImageData()` GPU readbacks in hot render paths.
   - `KpackStreamer` enforces `maxFrameBudgetMs = 2.0` glyph-bounded slicing, split `frameCache` / `effectCache` / `stampCache`, and `PersistentStampStore` with hash invalidation.
   - PoE-style dynamic clutter culling (`effectCullLevel`) scales down secondary particles/wakes under heavy load while never culling lethal telegraphs or boss projectiles.

---

## 1.4 Creator Toolbox, Non-Destructive `.krecipe.json` & Provenance Pipeline

| Capability | Files / Endpoints | Architecture Summary |
|---|---|---|
| **Lossless `.krecipe.json`** | `KIZUNA_CHARACTER_FORGE.html`, `src/forge/forge_command_history.mjs` | Preserves `parts`, `weaponSubOverrides`, `nineLayerMaterial`, `crystalModifier`, `customClips`, `glbAttachment`, and `provenanceLog` alongside baked `.kpack.json` — full non-destructive re-editability. |
| **Copyright Provenance Log** | `ForgeCommandHistory.recordEditEvent()`, `getProvenanceLog()` | Automatically timestamps and records human part selections, bone/mouse transforms, material/color edits, and exports into `.krecipe.json`. |
| **Custom Asset Persistence API** | `server.js` (`/api/forge/characters`, `/api/forge/items`) | Secured behind `requireDevToolsAccess` + `requireDevStudioWriteAccess`; persists custom heroes/bosses (`models/custom/*.krecipe.json` + `.kpack.json`) and custom items (`models/custom/items/*.krecipe.json`). |
| **Runtime Hot-Load Sync** | `src/forge/live_sync_bridge.mjs`, `KIZUNA.html` (`CUSTOM_ASSET_HOTLOAD`), `injectRuntimeKpack()`, `convertForgePackToRuntimeKpack()` | Publishes freshly baked Forge assets via `BroadcastChannel` + `localStorage` directly into the live `KIZUNA.html` combat arena without restarting the server. |

### Latest Verification Gate Snapshot
- `verify_38deg_projection_unity.mjs`: **9 / 9 PASS**
- `verify_boss_telegraph_unity.mjs`: **210 / 210 PASS** (6 / 6 protected locks intact)
- `compile_applet` + `lint_applet`: **PASS**
- Headless Chromium smoke across `KIZUNA.html`, `KIZUNA_CHARACTER_FORGE.html`, `KIZUNA_CREATOR_SANDBOX.html`: **0 console errors / 0 warnings**

---

# PART 2: Read-Only Engine Capability Audit

*(Conducted strictly read-only across `KIZUNA_CHARACTER_FORGE.html`, `KIZUNA_CREATOR_SANDBOX.html`, `src/forge/*`, `src/game/*`, `src/shared/*`, `src/engine/*`, `scripts/*`, and `server.js`.)*

---

## Area 1: Visual Attack & Frame-Event Editor

### 1.1 What Already Exists (Exact Files, Classes & Functions)

| File | Key Symbols / Components | Visually Editable Today | Hardcoded in JS Today |
|---|---|---|---|
| `src/forge/animation_timeline.mjs` | `INTERPOLATION_MODES` (`STEP`, `LINEAR`, `CUBICSPLINE`), `ATTACK_STAGE_MARKERS` (`['windup', 'telegraph_peak', 'active_strike', 'follow_through', 'recovery']`), `normalizeForgeAnimationClip()`, `buildClipFromPoseKeyframes()`, `compileForgeClipToThreeClip()`, `SecondarySpringSolver`, `POSE_LIBRARY`, `applyLibraryPoseToRig()`, `sampleSocketArcTrajectory()`, `ForgeTimelinePlayer`, `DEFAULT_7_ATTACK_BOSS_CLIPS` | Clip selection & time scrubbing (`seek(clipId, timeSec)` returns `{ clipId, time, activeEvents }`). | All 7 clips in `DEFAULT_7_ATTACK_BOSS_CLIPS` (`attack_1_cleave_windup` .. `attack_7_ultimate_ohk`), their bone pose keyframes, and their `events` (`{ time, stage, label, vfxBurst }`) are hardcoded. Clips 5 & 6 omit `events` entirely. |
| `KIZUNA_CHARACTER_FORGE.html` (lines 7467–7512) | `#selTimelineClip`, `#rngTimelineScrub`, `#lblTimelineTime`, `#timelineEventBar`, `#btnTimelinePlay`, `syncTimelineUi()` | Select 1 of 7 hardcoded clips, scrub continuous seconds, click existing event chips to jump playhead. | `#btnTimelinePlay` is a **toggle between `0s` and `0.45s`** (not real-time animation playback!). No UI to add/move/delete event markers, bind discrete `0..15` frames, author telegraph geometry, or save custom clips into `.krecipe.json` from the timeline UI. |
| `src/forge/unified_studio_ui.mjs` (lines 1–885, 1200–1695) | `UnifiedStudioUI`, `ANIMATION_STAGES_10` (`1. Formation` .. `10. Recovery`), 60Hz Attack Inspector (`activeTab === 'inspector'`), Boss Forge (`activeTab === 'boss'`), Timeline/Material/VFX/Collision tabs (`activeTab === 'timeline'`) | **Boss Forge tab:** edits only 3 scalar fields (`rangePx`, `dur`, `fire`) saved to `syncBridge.saveDraft('attack:boss.atk')`. **Inspector tab:** read-only 60Hz tick scrubber (`createAttackTrajectory`, `evaluateTrajectoryAtTick`, `sweptProjectileHitsCircle`, `computeTelegraphVisualSemantics`), 7 diagnostic layer toggles, BEFORE vs REPAIRED, JSON trace export. | **Timeline (10) tab (`0..60` scrubber):** mutates `sceneState.timelineFrame` only — **does NOT drive `renderCandidatePreview` or real clips** (the canvas runs a canned loop in `candidate_preview_renderer.mjs`). **Inspector canvas** still renders telegraphs flat (`ctx.translate` + `ctx.rotate` **without `FLOOR_SQUASH = 0.6157`**). |
| `KIZUNA_CREATOR_SANDBOX.html` | 16-layer Canvas 2D composite (`COMPOSITE_16_LAYER`), `Attack & Effects` tab, `Sockets` tab, `#attackDeckRow`, per-boss range/tier table (lines 1098–1330) | Visual inspection of 16-frame attack playback (`attack_16f`), socket overlays, bounds/coverage inspection. | Attack metadata (`A01–A07` descriptors, `windup_signature`, `tier`, `rangePx`, `halfW`, `aoeR`) is hardcoded in inline `<script>` objects; read-only review surface. |
| `src/game/boss_attack_catalog.mjs` | `CANONICAL_BOSS_ATTACK_SPECS` (`Object.freeze` 30 bosses × 7 = 210 attacks), `resolveCanonicalBossProjectileFrame()` (8-dir & stage frame resolver) | None (frozen runtime table). | All 210 attack definitions (`attackClass`, `effectKind`, `spriteKey`, `rangePx`, `halfW`, `aoeR`, `speed`, `dur`, `lock`, `fire`, `cd`, `weight`, `dmgMult`, `status`, `ohk`, `tier2`). |
| `src/game/boss_director.mjs` | Boss AI state machine & `effectKind` execution branches | None. | Hardcoded `switch`/`if` attack choreography per `effectKind` and hardcoded `state.events.push({ type: 'bossWindup' | 'ohkWarning' })` emission. |

### 1.2 Gaps & Duplication Warnings (Area 1)
1. **DUPLICATION WARNING — 3 Fragmented Timeline Surfaces:** The codebase currently has **three** disconnected attack/timeline UIs:
   - `KIZUNA_CHARACTER_FORGE.html` (`ForgeTimelinePlayer` + `DEFAULT_7_ATTACK_BOSS_CLIPS`)
   - `src/forge/unified_studio_ui.mjs` (`ANIMATION_STAGES_10` 0..60 stub + Boss Forge 3-field draft + 60Hz Attack Inspector)
   - `KIZUNA_CREATOR_SANDBOX.html` (16-frame composite attack deck)
   - **Rule:** Do **NOT** build a 4th timeline engine. Extend **`ForgeTimelinePlayer` (`src/forge/animation_timeline.mjs`)** as the single canonical clip & frame-event runtime, and build one reusable **Frame-Event Dope Sheet component** (`src/forge/attack_dope_sheet.mjs`) embedded inside `KIZUNA_CHARACTER_FORGE.html` (and optionally read by `unified_studio_ui.mjs`).
2. **GAP — Missing Typed Frame-Event Schema (`0..15`):** `normalizeForgeAnimationClip()` only stores `{ time, stage, label, vfxBurst }` in seconds. It lacks discrete `frame` (`0..15`), typed engine commands (`SPAWN_TELEGRAPH`, `FIRE_SOCKET`, `HITBOX_ACTIVE`, `SFX_TRIGGER`, `EMIT_PARTICLES`), socket bindings (`WEAPON_TIP_R`, `GROUND_ANCHOR`), and telegraph geometry params (`shape`, `rangePx`, `halfW`, `aoeR`, `coneDeg`).
3. **GAP — Projection Drift in Studio Inspector:** `src/forge/unified_studio_ui.mjs` still draws Attack Inspector telegraphs flat without `projectTelegraphTransform()` / `FLOOR_SQUASH = 0.6157`.
4. **GAP — Non-Persistent Boss Attack Edits:** `unified_studio_ui.mjs` Boss Forge edits only write ephemeral `syncBridge.saveDraft(...)` entries instead of persisting custom 7-attack movesets inside `.krecipe.json` (`customAttacks: { A01..A07 }`).

---

## Area 2: Procedural SFX & Grid-Locked Particle Designer

### 2.1 What Already Exists (Exact Files, Classes & Functions)

| File | Key Symbols / Components | Current Capabilities | Hardcoded / Missing |
|---|---|---|---|
| `src/game/audio_engine.mjs` (850 lines) | `KizunaAudioEngine`, `FOLEY_EVENT_CATALOG` (51 named events), `AUDIO_EVENT_THROTTLES_MS`, `AUDIO_PRIORITY_EVENTS`, `AUDIO_EVENT_CAPTIONS`, `BOSS_MOTIFS_30`, `TERRAIN_MOTIFS_7`, `BANANA_MOTIF_ID`, `_scheduleTone()`, `_reapExpiredVoices()`, `playEvent(type)` | Production-grade WebAudio graph: `masterGain`, `sfxGain`, `bgmGain`, `duckGain`, `DynamicsCompressor` limiter (`-12dB` / `12:1`), procedural impulse-response `ConvolverNode` reverb, leak-safe voice pool (`maxVoices = 24` + `6` priority headroom), per-event throttling, accessibility captions. | **100% hardcoded `switch (type)` recipes** in `playEvent(type)` calling `_scheduleTone(delaySec, freq, type, dur, gainVal, targetNode, endFreq, opts)`. No noise buffer generator (white/pink/metallic crunch), no biquad filter envelope sweep, no data-driven JSON synth patch player (`playSynthPatch(patchSpec)`), no Forge SFX designer UI, and no animation frame-event binding. |
| `src/forge/materials_vfx.mjs` (418 lines) | `MATERIAL_VFX_LAYERS` (9-layer contract: `physical`, `surfaceDetail`, `emission`, `attachedEnergy`, `aura`, `activeSpell`, `contact`, `impact`, `residue`), `MATERIAL_SURFACE_PRESETS` (8 presets), `createDefaultNineLayerSpec()`, `applyMaterialLayerSpec()`, `applyCrystalShellModifier()`, `removeCrystalShellModifier()` | Non-destructive 3D material presets + crystal shell mesh modifier; saves full 9-layer spec inside `.krecipe.json`. | **`applyMaterialLayerSpec()` only applies layers 1–3** (`physical`, `surfaceDetail`, `emission`) to Three.js meshes. Layers 4–9 (`attachedEnergy`, `aura`, `activeSpell`, `contact`, `impact`, `residue`) are stored passively in `userData.nineLayerMaterial` and **never drive Canvas 2D particles or runtime attack VFX**. |
| `src/game/material_ascii_vfx.mjs` | `PALETTES` (12 elemental palettes: FIRE, METEOR, ICE, LIGHTNING, ELASTIC, METAL, STONE, WATER, VOID, HOLY, WIND, POISON), `drawMaterialTetherArc()`, `drawMaterialAnticipationCue()`, `drawMaterialImpactBurst()`, `renderVideoLabTraceFrame()` | Material-distinct inward-converging windup glyph ring (`drawMaterialAnticipationCue`), tethers, and impact bursts. | **Projection Drift:** `drawMaterialAnticipationCue()` uses hardcoded `0.72` / `0.45` ellipse squash and `drawMaterialImpactBurst()` uses `0.62` instead of `FLOOR_SQUASH = 0.6157`. Not data-driven from `.krecipe.json`. |
| `src/game/hd_ascii_vfx_engine.mjs` (949 lines) | `HD_ELEMENT_RAMPS` (11 5-stop 24-bit ramps), `_HD_STAMP_CACHE` (LRU 220), `evaluate3DProjectileVoxel()` | Analytical 3D SDF-to-ASCII volumetric micro-glyph stamps (`36×22`–`44×26` cells) with directional light, Fresnel rim, zero blur, offscreen stamp blit. | Hardcoded archetype SDFs (`fireball_meteor`, `frost_lance`, etc.) — no custom creator particle/emitter authoring hook. |
| `src/game/vfx_readability_layer.mjs` (260 lines) | `RENDER_LAYERS`, `ELEMENT_VISUAL_PALETTES`, `RARITY_RIM_STYLES`, `computeVfxBudgetState()`, `bindActorToMover()`, `drawMiasmaChainRibbon()`, `drawGroundSigilRing()` | Zero-blur clutter budget (`CLEAR` / `BUSY_RAID` / `CRITICAL_CLUTTER`) and Diablo/SC2 readability actors. | Pure helper library; not connected to a creator-facing emitter graph or `.krecipe.json`. |
| `src/shared/kizuna_modular_fx_2d.mjs` (1,252 lines) | `ENERGY_TYPES` (9 palettes), `COMPANION_CATALOG` (Slot #14), Socket-to-Socket Tethers (Slot #15), Body Overlays (Slot #16) | Shared 2D FX layer between Forge (`/forge`) and Sandbox (`/kizuna`). | Ambient/cosmetic character layers only — no one-shot frame-triggered emitter bursts (`inward_windup`, `ground_burn`, `dust_wake`). |
| `src/game/combat_engine.mjs` (lines 316–319, 639–651) & `src/game/arena_renderer.mjs` (lines 2477–2492) | `state.pools.particles` (`POOL_PARTICLES_MAX`), `spawnParticle()`, Layer 12 particle loop | Pre-allocated particle pool rendered with 38° height projection (`pt.y * FLOOR_SQUASH - (pt.wz || 0) * HEIGHT_SCALE`) and PoE dynamic stride culling (`effectCullLevel`). | **1)** Sub-pixel floating positions (NOT grid/texel-locked to ASCII cell steps). **2)** `spawnParticle()` never initializes `p.wz`, `p.vz`, `p.gravity`, or `p.gridSnapPx` (so `pt.wz` is always `undefined`/`0`). **3)** Only supports linear drag—no inward-converging target attraction (`targetX, targetY`), ground burn decals, or socket attachment. |
| `src/engine/lean_primitives.mjs` (lines 1–663) | `createCellGridRenderer()`, `createSoaParticlePool()`, `createSoaProjectilePool()` | Zero-allocation TypedArray SoA particle pool + versioned glyph atlas already built and verified in `check_lean_budgets.mjs`! | **Unused by `combat_engine.mjs`!** The game still uses an array of JS objects (`state.pools.particles`) instead of wiring into or aligning with `createSoaParticlePool()`. |

### 2.2 Gaps & Duplication Warnings (Area 2)
1. **DUPLICATION WARNING — Do NOT Create a Second Audio Engine or Particle Pool:**
   - Extend **`KizunaAudioEngine` (`src/game/audio_engine.mjs`)** directly with a noise buffer cache + Biquad filter + `playSynthPatch(patchSpec)` method (reusing its existing `sfxGain`, `DynamicsCompressor`, `ConvolverNode`, voice-cap limiter, and throttle table).
   - Extend **`state.pools.particles` (`combat_engine.mjs` + `arena_renderer.mjs`)** (or promote `src/engine/lean_primitives.mjs`'s `createSoaParticlePool` with `wz/vz/glyphId/gridLock`) rather than creating a separate VFX canvas or parallel particle array.
2. **DUPLICATION WARNING — Reuse `materials_vfx.mjs` Layers 4–9 & `HD_ELEMENT_RAMPS`:** Instead of inventing a brand-new palette/VFX metadata format, wire layers 4–9 of `nineLayerMaterial` (`attachedEnergy`, `aura`, `activeSpell`, `contact`, `impact`, `residue`) directly to the new grid-locked emitter presets.
3. **PROJECTION CONSISTENCY FIX:** Replace the hardcoded `0.72` / `0.45` / `0.62` squash constants in `src/game/material_ascii_vfx.mjs` (`drawMaterialAnticipationCue` and `drawMaterialImpactBurst`) with imported `FLOOR_SQUASH` (`0.6157`) from `src/shared/projection_38deg.mjs`.

---

## Area 3: One-Click Mod (`.kwad`) & Standalone Game Exporter

### 3.1 What Already Exists (Exact Files, Scripts & Server Gates)

| File | Key Commands / Functions | What It Currently Does | Gaps & Issues Found |
|---|---|---|---|
| `package.json` | `dev`, `start`, `build` (`node scripts/build_release.mjs`), `build:release`, `test:all`, `lint`, `pipeline:*`, `test:firestore:emulator` | Runs Express server, builds `./dist` via `build_release.mjs`, runs Playwright/unit verification suite. | `build_dual_releases.mjs` and `bake_lean_assets.mjs` are **not wired** into any `build:standalone` npm script. |
| `scripts/build_kpack_runtime.mjs` (351 lines) & `scripts/rebake_all_38deg_kpacks.mjs` | Packs `models/pack/*.kpack.json` + `pack_manifest.json` | RLE-encodes 38° orthographic sprites + dual sockets (`worldPos`, `muzzleOffset`, `floorOffset`) into compact runtime packs. | Only packs built-in roster/core assets — no custom creator mod packing. |
| `scripts/bake_lean_assets.mjs` (226 lines) | Cooks `models/baked/lean_bake_manifest.json` + `.gz` & `.br` Brotli sidecars | Pre-bakes glyph metrics, radial light LUT, arena flow-field, 210 flat-ID telegraph envelopes (`cookFlatIdTable`), SHA-256 content hashes, and Brotli/Gzip sidecars for every `models/pack/*.kpack.json`. | Must be run manually; not automatically invoked during release builds. |
| `scripts/check_lean_budgets.mjs` (274 lines) | 11 automated budget, perf, layer-isolation, and CMP-22 SHA-256 lock gates | Verifies workspace/runtime size budgets, `src/engine/` isolation (second-game test), `0 ctx.filter`/`shadowBlur`/`getImageData`, `lean_bake_manifest.json`, curated seeds, and CMP-22 locks. | Does not yet validate `.kwad.json` schema integrity or standalone output cleanliness. |
| `scripts/build_release.mjs` (131 lines) | `npm run build:release` → `./dist` | Clean-room copies `KIZUNA.html`, `server.js`, `package.json`, `src/`, `public/`, `models/pack/`; verifies **both** `approved_protected_locks.json` and `approved_boss_baselines.json`. | **1)** Copies ALL of `src/` — including `src/forge/` and `src/server/gemini_video_analyzer.mjs`! **2)** Does NOT strip Forge/Sandbox UI hooks from `KIZUNA.html`. **3)** Does NOT copy `models/baked/` or `.br`/`.gz` precompressed sidecars. |
| `scripts/build_dual_releases.mjs` (205 lines) | Splits build into **Product A (`dist/kizuna_game/`)** and **Product B (`dist/creator_engine/`)** | Strips `src/forge/`, `KIZUNA_CREATOR_SANDBOX.html`, `KIZUNA_CHARACTER_FORGE.html`, `KIZUNA_COLD_REVIEW.html`, and `src/server/gemini_video_analyzer.mjs` from Product A; scans for secret keys and KIZUNA leakage in Product B. | **CRITICAL BOOT-CRASH BUG DISCOVERED:** Stripping `src/server/gemini_video_analyzer.mjs` and `src/forge/` crashes `dist/kizuna_game/` immediately at startup because: **(a)** `server.js` (lines 16–20) has a **static top-level `import`** from `./src/server/gemini_video_analyzer.mjs`; **(b)** `KIZUNA.html` has a **static top-level `import { createEngineLiveSyncBridge } from '/src/forge/live_sync_bridge.mjs'`**! Also `build_dual_releases.mjs` verifies `approved_protected_locks.json` but **skips `approved_boss_baselines.json`**. |
| `server.js` (1,122 lines) | `requireDevToolsAccess`, `requireDevStudioWriteAccess`, `createGzipJsonMiddleware` (lines 935–1017), `/api/forge/characters`, `/api/forge/items` | Automatically serves precompressed `.br` / `.gz` sidecars with `ETag` for `/models/pack`, `/models/export`, and `/pipeline`. Hides `/sandbox`, `/forge`, `/review`, and `/api/forge/*` when `NODE_ENV=production` (unless `KIZUNA_ALLOW_DEV_TOOLS=1`). | No `/api/mods` or `.kwad.json` drop-in loader endpoint; custom assets are fragmented across `models/custom/*.krecipe.json`, `models/custom/items/*.krecipe.json`, and browser `localStorage`. |

### 3.2 Gaps & Duplication Warnings (Area 3)
1. **CRITICAL FIX BEFORE STANDALONE EXPORT — Decouple Static Dev Imports:**
   - In `server.js`: convert the top-level static import of `./src/server/gemini_video_analyzer.mjs` to a lazy dynamic `await import(...)` gated behind `DEV_TOOLS_ENABLED` so stripping `src/server/gemini_video_analyzer.mjs` never breaks production boot.
   - In `KIZUNA.html`: convert the static import of `/src/forge/live_sync_bridge.mjs` to a dynamic `import()` skipped when `prod-locked` / `window.__KIZUNA_STANDALONE__ === true` (or move the tiny `BroadcastChannel` listener into `src/shared/`).
2. **DUPLICATION WARNING — Unify `build_release.mjs` + `build_dual_releases.mjs` + `bake_lean_assets.mjs`:** Do not write a third unrelated bundler script. Upgrade `scripts/build_release.mjs` (or add a `--standalone` mode wired as `npm run build:standalone`) that runs: `bake_lean_assets.mjs` → `check_lean_budgets.mjs` → `approved_boss_baselines.json` + `approved_protected_locks.json` hash lock check → Product A clean-room copy (stripping `src/forge/`, dev HTML pages, and `gemini_video_analyzer.mjs`) → injects `window.__KIZUNA_STANDALONE__ = true` into `KIZUNA.html` and copies `models/baked/` + `.br`/`.gz` sidecars.
3. **GAP — No `.kwad.json` Mod Archive Format:** Creators currently cannot share a single file containing a custom boss/hero + its `.kpack.json` + `.krecipe.json` + custom attacks + custom items + biome layout + `provenanceLog`.

---

# PART 3: 3-Phase Integration Plan (Pillars A, B, C)

All three pillars preserve **zero duplication**, lock strictly to **`BAKE_PITCH_DEG = 38` / `FLOOR_SQUASH = 0.6157`**, keep all edits lossless inside **`.krecipe.json` + `provenanceLog`**, and respect all **6 protected SHA-256 locks + 30 boss baseline hashes**.

---

## Pillar A — Visual Attack & Frame-Event Dope Sheet

**Goal:** Scrub frames `0..15`, place typed frame events (`SPAWN_TELEGRAPH`, `FIRE_SOCKET`, `HITBOX_ACTIVE`, `SFX_TRIGGER`, `EMIT_PARTICLES`), preview live **38° (`FLOOR_SQUASH = 0.6157`)** floor telegraphs, and save complete 7-attack custom movesets directly inside `.krecipe.json`.

### 1. Schema Extension (`.krecipe.json`)
Extend `recipe.customAttacks` (keyed `A01`–`A07`, defaulting from `DEFAULT_7_ATTACK_BOSS_CLIPS`) with frame-locked `0..15` events:

```json
{
  "customAttacks": {
    "A01": {
      "id": "A01",
      "label": "Crimson Crescent Cleave",
      "attackClass": "MELEE_ARC",
      "fps": 12,
      "frameCount": 16,
      "clipId": "attack_1_cleave_windup",
      "telegraph": {
        "shape": "cone",
        "rangePx": 220,
        "halfW": 48,
        "coneDeg": 110,
        "aoeR": 0,
        "socket": "WEAPON_TIP_R",
        "useFloorProjection": true
      },
      "frameEvents": [
        { "id": "ev_1", "frame": 2,  "type": "SPAWN_TELEGRAPH", "socket": "GROUND_ANCHOR", "params": { "lockFrame": 6 } },
        { "id": "ev_2", "frame": 3,  "type": "EMIT_PARTICLES",  "socket": "WEAPON_TIP_R",  "params": { "presetId": "windup_inward_ember" } },
        { "id": "ev_3", "frame": 4,  "type": "SFX_TRIGGER",     "socket": "GROUND_ANCHOR", "params": { "patchId": "sfx_riser_flame" } },
        { "id": "ev_4", "frame": 8,  "type": "FIRE_SOCKET",     "socket": "WEAPON_TIP_R",  "params": { "projectileSpeed": 420, "dmgMult": 1.35 } },
        { "id": "ev_5", "frame": 9,  "type": "HITBOX_ACTIVE",   "socket": "GROUND_ANCHOR", "params": { "activeFrames": 3, "status": "BURN" } }
      ]
    }
  }
}
```

### 2. Files to Extend (Zero Duplication)
- **`src/forge/animation_timeline.mjs`:**
  - Extend `normalizeForgeAnimationClip()` to accept `frameCount: 16`, `fps`, and typed `frameEvents[]` alongside legacy `events[]` (auto-converting `frame ↔ timeSec`).
  - Add `ForgeTimelinePlayer.seekFrame(clipId, frameIdx)` and continuous `requestAnimationFrame` playback (`playLoop`/`pause`) so `#btnTimelinePlay` plays smoothly across frames `0..15`.
- **New modular UI panel `src/forge/attack_dope_sheet.mjs`:**
  - Compact 16-column horizontal dope sheet (`0..15`) with lane rows (`Telegraph`, `Socket Fire`, `Hitbox`, `Particles`, `SFX`), click-to-add/drag/delete event pins, and a live 2D Canvas telegraph preview using **`projectTelegraphTransform()` (`FLOOR_SQUASH = 0.6157`)** + dual-socket preview (`muzzleOffset` vs `floorOffset`).
  - Every add/edit/move logs through `ForgeCommandHistory.recordEditEvent('attack_dope_sheet', ...)`, updating `provenanceLog` automatically.
- **`KIZUNA_CHARACTER_FORGE.html`:** Mount `attack_dope_sheet.mjs` into the existing `#timelineEventBar` / Timeline panel, replacing the toggle-stub play button and read-only chips.
- **`src/forge/unified_studio_ui.mjs`:** Fix Attack Inspector canvas to use `projectTelegraphTransform()` (`FLOOR_SQUASH = 0.6157`) and wire the `ANIMATION_STAGES_10` scrubber to `ForgeTimelinePlayer.seekFrame()` so there are no dead controls.
- **`src/game/boss_director.mjs`:** Add a lightweight data-driven runner `executeCustomRecipeAttack(state, boss, attackSpec)` so any custom boss hot-loaded via `.krecipe.json` / `.kwad.json` fires its exact `frameEvents[]` (`SPAWN_TELEGRAPH`, `FIRE_SOCKET`, `HITBOX_ACTIVE`, `SFX_TRIGGER`, `EMIT_PARTICLES`) in the live game arena without modifying any of the 30 canonical bosses.

### 3. Pillar A Verification Gate
- Unit test (`node:test`): round-trip `.krecipe.json` save/reload of `customAttacks.A01..A07` + `provenanceLog` entries + deterministic frame-event dispatch at ticks `0..15`.
- Browser verification: scrub frame `0..15` in `/forge`, add `SPAWN_TELEGRAPH` + `FIRE_SOCKET` markers, confirm 38° squashed (`0.6157`) telegraph aligns with `floorOffset`, hot-load into `/play` and trigger the custom attack live.

---

## Pillar B — Procedural SFX & Grid-Locked Particle Designer

**Goal:** Author **texel/cell-grid-locked one-shot ASCII/Canvas particle emitters** (`inward_windup`, `ground_burn`, `dust_wake`, `radial_shatter`) attached to sockets (`WEAPON_TIP_R`, `GROUND_ANCHOR`), paired with a **frame-locked WebAudio synth** (windup pitch riser + filtered noise impact transient), saved cleanly inside `.krecipe.json`.

### 1. Schema Extension (`.krecipe.json`)
Store reusable per-asset synth patches and emitter presets right inside `.krecipe.json` (and reference layers 4–9 of `nineLayerMaterial`):

```json
{
  "customParticles": {
    "windup_inward_ember": {
      "behavior": "inward_windup",
      "socket": "WEAPON_TIP_R",
      "anchorPlane": "muzzle",
      "gridLockPx": 4,
      "count": 14,
      "radiusPx": 44,
      "lifeFrames": 18,
      "glyphs": ["✦", "*", "+", "."],
      "paletteRamp": "fire",
      "wzBase": 18,
      "vzRange": [-0.4, 0.8]
    },
    "slam_dust_wake": {
      "behavior": "dust_wake",
      "socket": "GROUND_ANCHOR",
      "anchorPlane": "floor",
      "gridLockPx": 4,
      "count": 18,
      "radiusPx": 68,
      "lifeFrames": 24,
      "glyphs": ["▒", "░", ".", ","],
      "paletteRamp": "physical",
      "wzBase": 0,
      "vzRange": [0.6, 1.8]
    }
  },
  "customSfx": {
    "sfx_riser_flame": {
      "category": "windup_riser",
      "waveform": "sawtooth",
      "startFreqHz": 140,
      "endFreqHz": 580,
      "durationSec": 0.38,
      "attackSec": 0.03,
      "releaseSec": 0.12,
      "filterType": "bandpass",
      "filterStartHz": 320,
      "filterEndHz": 2400,
      "filterQ": 3.5,
      "noiseMix": 0.25,
      "gain": 0.28,
      "impactTransient": {
        "enabled": true,
        "delaySec": 0.36,
        "subFreqHz": 72,
        "noiseBurstSec": 0.11,
        "gain": 0.42
      }
    }
  }
}
```

### 2. Files to Extend (Zero Duplication)
- **`src/game/audio_engine.mjs` (`KizunaAudioEngine`):**
  - Pre-allocate one shared 1-second white/pink `AudioBuffer` noise source at `init()` (zero runtime GC).
  - Add `playSynthPatch(patchSpec, opts)` routing oscillator pitch-ramp + optional noise burst through a `BiquadFilterNode` sweep into existing `this.sfxGain` (automatically inheriting limiter, optional reverb, `maxVoices = 24` budget, and mute/volume controls).
  - Keep all 51 existing `FOLEY_EVENT_CATALOG` events intact; allow `SFX_TRIGGER` frame events to invoke either a canonical event name OR a custom `patchId` from `recipe.customSfx`.
- **`src/game/combat_engine.mjs` & `src/game/arena_renderer.mjs`:**
  - Extend pooled particle slots (`state.pools.particles`) with pre-allocated monomorphic fields: `wz`, `vz`, `gravity`, `targetX`, `targetY`, `mode` (`0=ballistic`, `1=inward_windup`, `2=ground_burn`, `3=dust_wake`), and `gridLockPx` (default `4` to snap screen draw coordinates via `Math.round(x / g) * g` so ASCII glyphs lock cleanly to the pixel/cell grid with zero shimmer).
  - Add `emitParticlePreset(state, presetSpec, originWx, originWy, originWz)` respecting `computeVfxBudgetState()` / `effectCullLevel` and `0 ctx.filter` / `0 shadowBlur` perf laws.
  - Fix `src/game/material_ascii_vfx.mjs` (`drawMaterialAnticipationCue`, `drawMaterialImpactBurst`) to import `FLOOR_SQUASH` (`0.6157`) instead of hardcoded `0.72` / `0.45` / `0.62`.
  - Wire `materials_vfx.mjs` layers 4–9 (`attachedEnergy`, `aura`, `activeSpell`, `contact`, `impact`, `residue`) to select matching default `customParticles` presets automatically when a creator switches materials.
- **New compact Forge panel `src/forge/sfx_particle_designer.mjs`:**
  - Split tab inside `KIZUNA_CHARACTER_FORGE.html` (right alongside the Dope Sheet):
    - **Particles sub-pane:** pick behavior (`inward_windup` / `ground_burn` / `dust_wake` / `radial_burst`), socket (`WEAPON_TIP_R` / `GROUND_ANCHOR`), `gridLockPx` (`2/4/6/8`), glyph set, `HD_ELEMENT_RAMPS` palette, live one-shot preview directly on the 38° Forge canvas.
    - **SFX Synth sub-pane:** live WebAudio audition (`▶ Test Patch`) using `KizunaAudioEngine.playSynthPatch()`, sliders for riser freq start/end, duration, filter sweep, noise mix, and impact transient punch, plus a 1-click "Pin to Current Dope-Sheet Frame" button.
    - Logs all parameter edits to `ForgeCommandHistory.recordEditEvent('sfx_particle_edit', ...)`.

### 3. Pillar B Verification Gate
- `node scripts/check_lean_budgets.mjs`: confirms **0 `ctx.filter`**, **0 `shadowBlur`**, **0 `getImageData`**, monomorphic particle shape intact, runtime code under `1.6 MB`.
- Unit test (`node:test`): verify `gridLockPx` quantization math, inward-windup convergence toward `(targetX, targetY)`, `wz/vz` 38° floor bounce (`wz >= 0`), and `playSynthPatch` schema clamping/voice-cap safety.
- Browser verification: preview `windup_inward_ember` + `sfx_riser_flame` in `/forge`, trigger on frame `3` & `4` of the dope sheet, confirm zero console errors and zero audio leaks.

---

## Pillar C — One-Click `.kwad.json` Mod Bundle & Standalone Game Exporter

**Goal:** Package any creator's custom roster (`.kpack.json` + `.krecipe.json` + custom attacks/SFX/particles + custom items + biome layout + full `provenanceLog`) into a single portable **`.kwad.json`** drop-in mod file, AND ship a working **`npm run build:standalone`** exporter that strips all Forge/Studio dev UI, fixes the `build_dual_releases.mjs` boot-crash bug, bakes lean/Brotli assets, and seals `approved_boss_baselines.json` + `approved_protected_locks.json`.

### 1. Canonical `.kwad.json` Mod Archive Contract
Single self-contained, SHA-256 verifiable JSON archive (`format: "kizuna.kwad.v1"`):

```json
{
  "format": "kizuna.kwad.v1",
  "modId": "crimson_valkyrie_pack",
  "title": "Crimson Valkyrie Boss & Relic Pack",
  "author": "CreatorName",
  "version": "1.0.0",
  "engineContract": {
    "bakePitchDeg": 38,
    "floorSquash": 0.6156614753256583,
    "schemaVersion": 1
  },
  "manifestSha256": "<sha256 of canonicalized payload>",
  "assets": {
    "characters": [
      { "id": "valkyrie_boss", "role": "BOSS", "recipe": { "...": ".krecipe.json" }, "kpack": { "...": ".kpack.json" } }
    ],
    "items": [
      { "id": "item_crimson_glaive", "recipe": { "...": "custom item recipe" } }
    ],
    "biomes": [
      { "id": "crimson_sanctum", "layout": { "arenaW": 1920, "arenaH": 1920, "obstacles": [] } }
    ]
  },
  "provenanceBundle": [
    { "assetId": "valkyrie_boss", "entries": [ "...merged provenanceLog..." ] }
  ]
}
```

### 2. Files to Extend / Add
- **New pure shared module `src/shared/kwad_mod_bundle.mjs`:**
  - `packKwadMod({ modId, title, author, characters, items, biomes })` — validates `bakePitchDeg === 38`, dual sockets (`worldPos`/`muzzleOffset`/`floorOffset`), merges `provenanceLog` records, computes deterministic SHA-256 checksum.
  - `validateKwadMod(raw)` — strict schema & size validation (rejects missing `GROUND_ANCHOR`, invalid `bakePitchDeg`, unsafe keys, or path traversal).
  - `mountKwadModIntoRuntime(kwad, { injectRuntimeKpack, registerCustomItem, registerCustomAttackSet, registerBiomeLayout })` — one-call runtime loader used identically by **drag-and-drop / file picker in `KIZUNA.html`** and `/api/mods` persistence.
- **`KIZUNA_CHARACTER_FORGE.html` & `KIZUNA_CREATOR_SANDBOX.html`:**
  - Add **"Export Mod (.kwad.json)"** one-click button that bundles selected custom characters (`.krecipe.json` + `.kpack.json`), custom items, custom attacks/SFX/particles, active biome layout, and full `provenanceLog` into a downloadable `<modId>.kwad.json`.
  - Add **"Import Mod (.kwad.json)"** button in `KIZUNA.html` (and optionally a `models/mods/` autoloader in `server.js`) so players can drop in any `.kwad.json` and immediately fight custom bosses, wield custom items, and play custom arenas.
- **Standalone Build Exporter (`scripts/build_standalone.mjs` + `package.json` `"build:standalone"`):**
  1. **Decouple static dev imports first** (fixing the crash bug discovered in `build_dual_releases.mjs`):
     - `server.js`: replace static top-level `import` of `./src/server/gemini_video_analyzer.mjs` with lazy `await import(...)` only when `DEV_TOOLS_ENABLED` is true.
     - `KIZUNA.html`: replace static top-level `import { createEngineLiveSyncBridge } from '/src/forge/live_sync_bridge.mjs'` with dynamic `import()` skipped when `window.__KIZUNA_STANDALONE__ === true`.
  2. **Automated pre-flight pipeline inside `npm run build:standalone`:**
     - Runs `node scripts/bake_lean_assets.mjs` (fresh `lean_bake_manifest.json` + `.br` / `.gz` sidecars).
     - Runs `node scripts/check_lean_budgets.mjs` (11 perf/budget/isolation gates).
     - Verifies **both** `pipeline/approved_protected_locks.json` (6 locks) AND `pipeline/approved_boss_baselines.json` (all 30 `.kpack.json` SHA-256 hashes).
  3. **Clean-room standalone output (`dist/kizuna_standalone/`):**
     - Strips `src/forge/`, `KIZUNA_CHARACTER_FORGE.html`, `KIZUNA_CREATOR_SANDBOX.html`, `KIZUNA_COLD_REVIEW.html`, `src/server/gemini_video_analyzer.mjs`, `pipeline/` docs, and `tests/`.
     - Rewrites `KIZUNA.html` in `dist/kizuna_standalone/` with `window.__KIZUNA_STANDALONE__ = true` + `prod-locked` body class (hiding all creator toolbars/links while preserving `.kwad.json` player mod import if enabled).
     - Bundles optional `--include-mod path/to/my_mod.kwad.json` directly into `dist/kizuna_standalone/models/mods/` for one-click standalone distribution of a creator's own game!
     - Copies `models/pack/*.kpack.json` + `.br`/`.gz` + `models/baked/lean_bake_manifest.json` + `approved_boss_baselines.json` lock manifest.
  4. **Post-build smoke test:** boots `dist/kizuna_standalone/server.js` in `NODE_ENV=production` on an ephemeral port and asserts `/play` returns HTTP 200, `/forge` and `/sandbox` return 403/404, and zero missing-module import errors occur!

### 3. Pillar C Verification Gate
- Unit test (`node:test`): `packKwadMod` → `validateKwadMod` → `mountKwadModIntoRuntime` round-trip including checksum tamper rejection and `provenanceBundle` preservation.
- End-to-end build verification: run `npm run build:standalone`, boot `dist/kizuna_standalone/server.js` with `NODE_ENV=production`, verify zero `src/forge/` references, 0 console errors in headless Chromium, and intact `approved_boss_baselines.json` + `approved_protected_locks.json`.

---

## Summary Execution Order (When Ready to Build)

| Phase | Pillar | Primary Deliverables | Key Files Touched |
|---|---|---|---|
| **Phase 1** | **Pillar A** | 16-frame Visual Attack & Frame-Event Dope Sheet + 38° Telegraph Preview + `.krecipe.json` `customAttacks` + Inspector `FLOOR_SQUASH` fix | `src/forge/animation_timeline.mjs`, `src/forge/attack_dope_sheet.mjs` (new), `KIZUNA_CHARACTER_FORGE.html`, `src/forge/unified_studio_ui.mjs`, `src/game/boss_director.mjs` |
| **Phase 2** | **Pillar B** | Grid-locked socket particle emitters + WebAudio `playSynthPatch` designer + `materials_vfx` layers 4–9 hookup + `material_ascii_vfx.mjs` `0.6157` parity fix | `src/game/audio_engine.mjs`, `src/game/combat_engine.mjs`, `src/game/arena_renderer.mjs`, `src/game/material_ascii_vfx.mjs`, `src/forge/sfx_particle_designer.mjs` (new), `KIZUNA_CHARACTER_FORGE.html` |
| **Phase 3** | **Pillar C** | `.kwad.json` one-click mod bundle + runtime loader + `server.js`/`KIZUNA.html` static dev-import decoupling + `npm run build:standalone` verified production export | `src/shared/kwad_mod_bundle.mjs` (new), `server.js`, `KIZUNA.html`, `KIZUNA_CHARACTER_FORGE.html`, `scripts/build_standalone.mjs` (new), `package.json` |
