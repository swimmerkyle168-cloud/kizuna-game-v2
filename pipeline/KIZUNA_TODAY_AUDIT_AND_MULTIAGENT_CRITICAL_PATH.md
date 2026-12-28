# KIZUNA — Daily Build Audit, Change Inventory & Asynchronous Multi-Agent Critical Path

**Date:** 2026-12-22  
**Engine Contract:** 38° Orthographic Projection (`BAKE_PITCH_DEG = 38`, `FLOOR_SQUASH = 0.6157`, `HEIGHT_SCALE = 0.7880`) · Lossless `.krecipe.json` + `KIZUNA_PROVENANCE_V1` · Signed `.kwad.json` (`KIZUNA_KWAD_V1`) · Lean Render Laws (`0 ctx.filter`, `0 shadowBlur`, `0 getImageData`)

---

## 1. Live Verification Scorecard (All Gates Passed)

| Gate / Check | Result | Verified Metrics |
|---|---|---|
| **3-Phase Upgrade Unit Suite** (`tests/engine_3phase_upgrade.test.mjs`) | **PASS (6/6)** | `.krecipe.json` round-trip, 16-frame timeline & `seekFrame`, `playSynthPatch` cached noise buffers + filter sweep + voice cap, 38° grid-locked particle bounce/`inward_windup`, `executeCustomRecipeAttack` (all 5 event types), `.kwad.json` SHA-256 tamper rejection & hot-load |
| **38° Projection Unity Gate** (`scripts/verify_38deg_projection_unity.mjs`) | **PASS (9/9)** | 30/30 packs at `bakePitchDeg = 38`, 0 ortho clips (`|ndc| <= 0.92`), 3,546/3,546 dual sockets (`worldPos`, `muzzleOffset`, `floorOffset`), round-trip `maxErr = 0.000e+0`, `minArenaH = 1920`, `ctx.shadowBlur = 0`, `ctx.filter = 0` |
| **Boss Telegraph Unity Gate** (`scripts/verify_boss_telegraph_unity.mjs`) | **PASS (210/210)** | 30 bosses × 7 attack slots passed, 0 failed, 6/6 protected benchmark locks intact |
| **Lean Budget & Law Gate** (`scripts/check_lean_budgets.mjs`) | **PASS** | `runtimeCodeMB: 2.083`, `engineCoreKB: 49.3`, `engineLayerLeaks: 0`, `removedSystemResidue: 0`, `monomorphicProjShapeOk: true`, `curatedSeedsOk: true`, `strategyStackGateOk: true` |
| **Standalone Production Export** (`npm run build:standalone`) | **PASS** | `dist_standalone/` (`17.36 MB`, 191 files, 33 `.gz` + 33 `.br` sidecars), **9/9 SHA-256 protected locks verified** (3 archive/DB + 6 canonical boss packs), `NODE_ENV=production` boot verified (HTTP 200 `/play` with `window.__KIZUNA_STANDALONE__ = true`, HTTP 403 `/forge` & `/sandbox`) |
| **Headless Chromium Smoke Check** (`playwright-cli`, Rounds 1 & 2) | **PASS** | `0 console errors`, `0 warnings` across `/play`, `/forge` (Dope Sheet 0–15 + Particles & SFX drawer + Trigger Burst + Test Sound), and `dist_standalone/server.js` (`prod-locked` active, dev topbar stripped, full Citadel ASCII plates rendered, `LOAD MOD (.KWAD)` active) |

---

## 2. Audit of New Files Created Today

| File Path | Category | Purpose & Key Exports |
|---|---|---|
| `src/shared/projection_38deg.mjs` | Core Math Contract | Single source of truth for `BAKE_PITCH_DEG = 38`, `PITCH_RAD`, `FLOOR_SQUASH = 0.6157`, `HEIGHT_SCALE = 0.7880`, `worldToScreen()`, `screenToFloor()`, `projectTelegraphTransform()` |
| `src/shared/ascii_rasterizer_128.mjs` | Shared Runtime Engine | Extracted CPU-skinned & morph-target 128×74 ASCII rasterizer (`rasterizeSkinnedRigToAscii128`) out of `src/forge/` so standalone builds have zero runtime imports from Forge |
| `src/shared/kwad_bundler.mjs` | Mod Packaging (Pillar C) | Signed `KIZUNA_KWAD_V1` mod archiver (`createKwadModBundle`, `validateKwadModBundle`, `mountKwadModIntoRuntime`, `sha256Hex`, `canonicalStringify`, `sanitizeModSlug`) with SHA-256 tamper rejection and 38° pitch enforcement |
| `src/forge/attack_dope_sheet.mjs` | Forge UI (Pillar A) | Visual 16-column Attack Dope Sheet (`0..15` frames, 5 typed event lanes, socket/param inspector, live 38° telegraph + dual-socket preview canvas); exports `mountAttackDopeSheet`, `createDefaultCustomAttacks`, `normalizeCustomAttackSpec`, `renderTelegraphPreview38` |
| `src/forge/sfx_particle_designer.mjs` | Forge UI (Pillar B) | Procedural WebAudio Synth & Grid-Locked 38° Particle Designer (`mountSfxParticleDesigner`, `createDefaultCustomParticles`, `createDefaultCustomSfx`) with live Canvas2D "Trigger Burst" and WebAudio "Test Sound" audition |
| `scripts/verify_38deg_projection_unity.mjs` | Automated Gate | 9-point automated verifier locking 38° bake pitch, zero clipping, dual sockets, round-trip precision, `bananqueen` rig, seismic circles, arena height, `.krecipe.json` provenance, and renderer hygiene |
| `tests/engine_3phase_upgrade.test.mjs` | Automated Unit Suite | 6 end-to-end `node:test` assertions covering `.krecipe.json` round-trip, 16-frame timeline, WebAudio synth caching/voice cap, 38° grid-locked particles, `executeCustomRecipeAttack`, and `.kwad.json` SHA-256 verification |
| `pipeline/KIZUNA_38DEG_ARCHITECTURE_AND_CAPABILITY_AUDIT.md` | Architecture Doc | Unified 38° architecture spec & read-only capability audit that blueprinted the 3-phase upgrade |
| `pipeline/KIZUNA_TODAY_AUDIT_AND_MULTIAGENT_CRITICAL_PATH.md` | Audit & Roadmap | This document — complete change ledger, prioritized worklist, and async multi-agent critical path |

---

## 3. Audit of Modified Files Today (By Architectural Pillar)

### A. Unified 38° Orthographic Projection, Dual Sockets & Creator Toolbox Gaps
- **`src/shared/kizuna_3d_skeletal_engine.mjs`**: Locked camera baker to `BAKE_PITCH_DEG = 38`, auto-fitted `halfHeight`/`targetY` across Neutral + A01–A07 (0 clips), anchored origin strictly to `GROUND_ANCHOR (0,0,0)` with separate `centerOffsetY`, fixed `bananqueen` `BQ_SCEPTRE_HILT_L` self-parenting, added missing Batch-1 weapon sockets, and upgraded `sampleRigSockets()` to emit `worldPos`, `muzzleOffset`, and `floorOffset`.
- **`models/pack/*.kpack.json` (30 packs) & `pipeline/approved_boss_baselines.json`**: Re-baked all packs at `bakePitchDeg: 38` with dual sockets and regenerated baseline SHA-256 locks while preserving the 3 archive/DB locks untouched.
- **`src/shared/kizuna_modular_part_kit.mjs`**: Updated `normalizeModularRecipe()` to losslessly preserve `customAttacks`, `customParticles`, `customSfx`, `weaponSubOverrides`, `nineLayerMaterial`, `crystalModifier`, `glbAttachment`, and `provenanceLog` (`KIZUNA_PROVENANCE_V1`).
- **`src/game/live_hero_ascii_baker.mjs`, `src/game/terrain_arena_system.mjs`, `src/game/kpack_streamer.mjs`**: Unified on `BAKE_PITCH_DEG = 38`, `FLOOR_SQUASH`, `HEIGHT_SCALE`, and `GROUND_ANCHOR` rendering.

### B. Step 0 — Standalone Boot-Crash Decoupling
- **`server.js`**: Replaced static top-level `gemini_video_analyzer.mjs` import with lazy `getVideoAnalyzerModule()` gated behind `isDevelopmentToolsEnabled()` + `fs.existsSync()`; added secured dev-only `/api/forge/mods` CRUD routes confined strictly inside `models/custom/mods/`.
- **`KIZUNA.html`**: Converted static `live_sync_bridge.mjs` import to dynamic `import()` skipped when `window.__KIZUNA_STANDALONE__ === true` or `prod-locked`; added `LOAD MOD (.KWAD)` title button, `Import Mod (.kwad)` creator-bar button, and `window.__KIZUNA_MOUNT_KWAD__`.
- **`src/game/terrain_arena_system.mjs`, `src/game/drop_artifact_engine.mjs`, `src/forge/rigging_skinning.mjs`**: Re-pointed `rasterizeSkinnedRigToAscii128` to `src/shared/ascii_rasterizer_128.mjs`.
- **`src/game/arena_renderer.mjs`**: Replaced static `../forge/candidate_compare_ledger.mjs` import with a standalone-safe lazy loader defaulting to `'AFTER'`.

### C. Pillar A — Visual Attack & Frame-Event Dope Sheet (`0..15`)
- **`src/forge/animation_timeline.mjs`**: Added `FRAME_EVENT_TYPES`, `DEFAULT_FRAME_COUNT = 16`, typed `frameEvents[]` with full legacy `events[]` sync, and `ForgeTimelinePlayer.seekFrame()` / `playLoop()` / `pause()`.
- **`src/forge/unified_studio_ui.mjs`**: Unified Attack Inspector floor telegraph preview on `projectTelegraphTransform()` (`FLOOR_SQUASH`) and wired 0–15 frame scrubbing to `ForgeTimelinePlayer.seekFrame()`.
- **`src/game/boss_director.mjs`**: Added `registerCustomBossRecipe()`, `getCustomBossRecipe()`, `clearCustomBossRecipes()`, and `executeCustomRecipeAttack()` executing all 5 frame event types (`SPAWN_TELEGRAPH`, `FIRE_SOCKET` with canonical `elevationZ`, `HITBOX_ACTIVE`, `EMIT_PARTICLES`, `SFX_TRIGGER`) for custom mods while strictly preventing overrides of canonical bosses.

### D. Pillar B — Procedural SFX & Grid-Locked 38° Particles
- **`src/game/audio_engine.mjs`**: Added `NOISE_BUFFER_TYPES` (`white`, `pink`, `metallic`), `DEFAULT_CUSTOM_SFX_PATCHES`, cached 1s noise buffers (`_ensureNoiseBuffers`), `registerCustomSfxPatches()`, `playSynthPatch()` (oscillator riser + cached noise + `BiquadFilterNode` sweep + impact transient reusing `sfxGain`, compressor, reverb, `maxVoices = 24`, and throttling), plus custom patch routing in `playEvent()`.
- **`src/game/combat_engine.mjs`**: Extended monomorphic `state.pools.particles` slots (`wz, vz, gravity, gridSnapPx, mode, targetX, targetY, targetZ`), exported `PARTICLE_MODES`, `DEFAULT_CUSTOM_PARTICLE_PRESETS`, `emitParticlePreset()`, and added 38° gravity floor bounce & `INWARD_WINDUP` convergence to `stepCombatFrame()`.
- **`src/game/arena_renderer.mjs` & `src/game/material_ascii_vfx.mjs`**: Added `gridSnapPx` texel quantization after 38° projection in Layer 12 particles, removed remaining hardcoded `0.72`/`0.45` squash drift in `material_ascii_vfx.mjs`, and removed banned comment token triggering `RENDER_PERF`.

### E. Pillar C — `.kwad.json` Mod Bundler & Standalone Exporter
- **`KIZUNA_CHARACTER_FORGE.html`**: Mounted `Dope Sheet (0–15)` and `Particles & SFX` as mutually exclusive scrollable bottom studio drawers (preventing 3D/2D viewport collapse), added `.kwad.json` Export/Import buttons with SHA-256 verification, and wired provenance logging (`TIMELINE_ATTACK_EDIT`, `SFX_SYNTH_EDIT`, `PARTICLE_VFX_EDIT`).
- **`scripts/build_release.mjs`, `scripts/check_lean_budgets.mjs`, `package.json`**: Added `npm run build:standalone` (`--standalone` with `--copy-assets` opt-in), verified all 9/9 SHA-256 locks (archive/DB + canonical boss packs), included `src/assets/` ASCII plates, stripped all Forge/sandbox/analyzer files, injected `window.__KIZUNA_STANDALONE__ = true`, and added automated `NODE_ENV=production` boot verification.

### F. Real Defects Caught & Resolved During Verification
1. **3 hidden `src/game/* -> src/forge/*` static imports** crashed `dist_standalone/server.js` → fixed via `src/shared/ascii_rasterizer_128.mjs` + lazy `candidate_compare_ledger` fallback.
2. **Missing `src/assets/` in standalone build** caused 5 HTTP 404s and a blank title background → included `src/assets/` in `--standalone` (verified 0 console errors & full Citadel in Round 2).
3. **Character Forge bottom drawers collapsed 3D/2D viewports** when both opened simultaneously → made drawers mutually exclusive + `max-height: 295px; overflow-y: auto` (verified clean in Round 2).
4. **619 MB duplicate pack copy** stalled workspace sync → symlinked `models/pack` & `models/baked` by default in `--standalone` (`17.36 MB` footprint) with `--copy-assets` flag for archive distribution.
5. **Subtle runtime mismatches**: `material_ascii_vfx.mjs` line 283 still had `rr * 0.72` (fixed to `FLOOR_SQUASH`), `FIRE_SOCKET` passed `wz` instead of canonical `elevationZ` (fixed), and `inpKwadFile` read legacy keys instead of `KIZUNA_KWAD_V1` `assets.characters[0]` (fixed).

---

## 4. Next-Phase Master Worklist (Prioritized)

| ID | Priority | Work Item | Primary Files / Surface | Effort (hrs) | Dependencies |
|---|---|---|---|---|---|
| **W01** | P0 | **Runtime Mod Manager & Load-Order Registry** — UI drawer on Title + Pause screens to list mounted `.kwad.json` mods, toggle enabled/disabled, inspect SHA-256 & provenance, and persist mod roster in IndexedDB | `src/shared/kwad_bundler.mjs`, `src/game/mod_registry.mjs` (new), `KIZUNA.html` | 4h | None |
| **W02** | P0 | **Live Custom Boss Arena Injector** — Spawn any mounted `.kwad` custom boss directly into Wave 1 / Boss Rush / Custom Encounter mode with full 16-frame `executeCustomRecipeAttack()` cycling across A01–A07 | `src/game/boss_director.mjs`, `KIZUNA.html` | 4h | W01 |
| **W03** | P0 | **Multi-Asset `.kwad` Mod Composer** — Forge modal allowing creators to bundle multiple custom bosses + custom hero + custom D2 items + biome overrides into a single signed `.kwad.json` archive | `src/forge/kwad_composer_ui.mjs` (new), `KIZUNA_CHARACTER_FORGE.html`, `server.js` | 5h | None |
| **W04** | P1 | **Socket-Exact 3D-to-2D Sweep & Beam Events** — Upgrade `executeCustomRecipeAttack()` to read actual baked per-frame `muzzleOffset` / `floorOffset` from custom `.kpack.json` frames instead of fixed radial offsets, plus add `SPAWN_BEAM` event type | `src/game/boss_director.mjs`, `src/forge/attack_dope_sheet.mjs` | 4h | W02 |
| **W05** | P1 | **16-Frame Live Pose Preview Sync in Dope Sheet** — Bind Dope Sheet `Play 0–15` directly to live 3D rig pose scrubbing + synchronized particle burst + WebAudio audition on frame crossings | `src/forge/attack_dope_sheet.mjs`, `KIZUNA_CHARACTER_FORGE.html` | 3h | None |
| **W06** | P1 | **Procedural BGM Motif & Boss Phase-2 Composer** — Extend `sfx_particle_designer.mjs` & `audio_engine.mjs` with an 8-step boss BGM motif sequencer saved into `.krecipe.json` (`customBgmMotif`) and `.kwad.json` | `src/game/audio_engine.mjs`, `src/forge/sfx_particle_designer.mjs` | 4h | None |
| **W07** | P1 | **Custom Mod Item Drop Table Integration** — Wire `.kwad` custom items into `loot_economy.mjs` drop rolls and Item Codex inspection without touching the SHA-256 locked `kizuna_items_db_233.mjs` | `src/game/loot_economy.mjs`, `src/game/mod_registry.mjs` | 3h | W01 |
| **W08** | P1 | **Biome & Arena Palette Modding** — Support `biomePreset` overrides from `.kwad.json` inside `terrain_arena_system.mjs` (floor glyph ramp, pillar material, ambient lighting tint) with Forge preview | `src/game/terrain_arena_system.mjs`, `src/forge/kwad_composer_ui.mjs` | 3h | W01, W03 |
| **W09** | P2 | **Playwright E2E Mod Lifecycle Suite** — Automated browser test that authors a custom attack + SFX + particle in `/forge`, exports `.kwad.json`, mounts it in `dist_standalone/server.js`, spawns the custom boss, and verifies 0 console errors & hitboxes | `tests/e2e_kwad_lifecycle.test.mjs` (new) | 4h | W02, W03, W04 |
| **W10** | P2 | **Standalone Distribution Tarball & PWA Offline Bundle** — Add `--archive` mode to `build_release.mjs --standalone --copy-assets` producing a single deployable `.tar.gz` + optional Service Worker for offline play | `scripts/build_release.mjs`, `public/sw.js` (new) | 3h | W09 |
| **W11** | P2 | **Provenance Certificate & Copyright Ledger Exporter** — One-click export of human-authorship proof (`.json` + human-readable `.md` receipt with SHA-256 chain of edits) from any `.krecipe.json` or `.kwad.json` | `src/forge/history_intent_export.mjs`, `src/shared/kwad_bundler.mjs` | 2h | W03 |
| **W12** | P2 | **Performance & Allocation Soak Gate (600 Frames)** — Automated 10-second custom-boss combat soak test verifying 0 particle/projectile pool exhaustion, voice cap `<= 24`, and `< 16.6 ms` frame time | `tests/custom_boss_soak.test.mjs` (new) | 2h | W04, W06, W07 |

---

## 5. Asynchronous Multi-Agent Topology & Critical Path Analysis (CPM)

### Agent Roster & Strict File-Ownership Boundaries (Zero Merge Conflicts)

| Agent | Domain Ownership | Exclusive Write Scope |
|---|---|---|
| **Agent A (Runtime & Combat)** | Mod registry, boss execution, loot drops, arena biome overrides | `src/game/mod_registry.mjs`, `src/game/boss_director.mjs`, `src/game/loot_economy.mjs`, `src/game/terrain_arena_system.mjs`, `KIZUNA.html` |
| **Agent B (Forge Studio UX)** | Multi-asset `.kwad` composer, Dope Sheet live pose sync, provenance export | `src/forge/kwad_composer_ui.mjs`, `src/forge/attack_dope_sheet.mjs`, `src/forge/history_intent_export.mjs`, `KIZUNA_CHARACTER_FORGE.html` |
| **Agent C (Audio & VFX)** | Boss BGM motif sequencer, WebAudio synth extensions, grid-locked VFX | `src/game/audio_engine.mjs`, `src/forge/sfx_particle_designer.mjs` |
| **Agent D (Build & Packaging)** | Standalone archive bundler, PWA offline cache, `/api/forge/mods` endpoints | `scripts/build_release.mjs`, `server.js`, `public/sw.js` |
| **Agent E (QA & Verification)** | Playwright E2E lifecycle tests, 600-frame soak benchmark, lock & budget gates | `tests/e2e_kwad_lifecycle.test.mjs`, `tests/custom_boss_soak.test.mjs` |

### Dependency Graph (DAG) & Critical Path Method (CPM)

```text
CRITICAL PATH (0 SLACK — 19h total sequential span):
  [W01: Mod Registry (4h)] ──▶ [W02: Custom Boss Injector (4h)] ──▶ [W04: Socket-Exact Sweeps/Beams (4h)] ──▶ [W09: Playwright E2E Mod Lifecycle (4h)] ──▶ [W10: Standalone Archive/PWA (3h)]

PARALLEL NON-CRITICAL TRACKS (Run Asynchronously Alongside Critical Path):
  Track B1: [W03: Multi-Asset .kwad Composer (5h)] ──┬──▶ feeds [W09] (Slack: 7h)
                                                     ├──▶ [W08: Biome Modding (3h)] (Slack: 4h)
                                                     └──▶ [W11: Provenance Certificate (2h)] (Slack: 12h)
  Track B2: [W05: Dope Sheet Live Pose Sync (3h)] ───────▶ independent (Slack: 16h)
  Track C1: [W06: Procedural BGM Composer (4h)] ─────────▶ feeds [W12: 600f Soak Gate (2h)] (Slack: 13h)
  Track A2: [W07: Mod Item Drop Tables (3h)] (after W01) ▶ feeds [W12: 600f Soak Gate (2h)] (Slack: 10h)
```

### CPM Schedule Table (`ES` = Earliest Start, `EF` = Earliest Finish, `LS` = Latest Start, `LF` = Latest Finish)

| Task | Agent | Duration | Predecessors | ES | EF | LS | LF | Slack | Critical? |
|---|---|---|---|---:|---:|---:|---:|---:|---|
| **W01** | Agent A | 4h | — | 0 | 4 | 0 | 4 | **0h** | **YES** |
| **W03** | Agent B | 5h | — | 0 | 5 | 7 | 12 | 7h | No |
| **W05** | Agent B | 3h | — | 5 | 8 | 16 | 19 | 11h | No |
| **W06** | Agent C | 4h | — | 0 | 4 | 13 | 17 | 13h | No |
| **W02** | Agent A | 4h | W01 | 4 | 8 | 4 | 8 | **0h** | **YES** |
| **W07** | Agent A | 3h | W01 | 8 | 11 | 14 | 17 | 6h | No |
| **W04** | Agent A | 4h | W02 | 8 | 12 | 8 | 12 | **0h** | **YES** |
| **W08** | Agent A/B | 3h | W01, W03 | 5 | 8 | 13 | 16 | 8h | No |
| **W11** | Agent B | 2h | W03 | 8 | 10 | 17 | 19 | 9h | No |
| **W09** | Agent E | 4h | W02, W03, W04 | 12 | 16 | 12 | 16 | **0h** | **YES** |
| **W12** | Agent E | 2h | W04, W06, W07 | 12 | 14 | 17 | 19 | 5h | No |
| **W10** | Agent D | 3h | W09 | 16 | 19 | 16 | 19 | **0h** | **YES** |

### Asynchronous Execution Waves (4 Waves · 41h Total Work Compressed to 19h Wall-Clock = 2.16× Speedup)

1. **Wave 1 (Hours 0–5 — Maximum Parallel Fan-Out):**
   - **Agent A** executes **W01** (*Critical Path* — Mod Registry & IndexedDB persistence)
   - **Agent B** executes **W03** (Multi-Asset `.kwad` Composer)
   - **Agent C** executes **W06** (Procedural BGM Motif Composer)
   - *Sync Point 1:* Publish frozen `mod_registry.mjs` contract & `customBgmMotif` schema.
2. **Wave 2 (Hours 4–8 — Runtime Activation & UX Polish):**
   - **Agent A** executes **W02** (*Critical Path* — Live Custom Boss Arena Injector)
   - **Agent B** executes **W05** (Dope Sheet Live Pose Sync) + **W08** (Biome Modding UI)
   - *Sync Point 2:* Verify custom boss spawns in `/play` and runs A01–A07 without touching canonical bosses.
3. **Wave 3 (Hours 8–12 — Precision Mechanics & Ecosystem):**
   - **Agent A** executes **W04** (*Critical Path* — Socket-Exact `muzzleOffset`/`floorOffset` Sweeps & `SPAWN_BEAM`), then **W07** (Mod Item Drop Tables)
   - **Agent B** executes **W11** (Provenance Certificate & Copyright Ledger Exporter)
   - *Sync Point 3:* Run `verify_38deg_projection_unity.mjs` + `verify_boss_telegraph_unity.mjs` + `check_lean_budgets.mjs`.
4. **Wave 4 (Hours 12–19 — E2E Verification, Soak & Distribution):**
   - **Agent E** executes **W09** (*Critical Path* — Playwright E2E Forge→`.kwad`→Standalone lifecycle) in parallel with **W12** (600-Frame Combat Soak Gate)
   - **Agent D** executes **W10** (*Critical Path* — Standalone Distribution Tarball & PWA Offline Bundle) immediately after **W09** turns green
   - *Final Release Gate:* `npm run test:all` + `npm run build:standalone` + `compile_applet` + `lint_applet` + 0-error headless Chromium verification.
