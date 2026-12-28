# KIZUNA / Anvil2D — Complete Backend, Architecture, Formula & Loop Audit Report

> **Audience & Purpose:** A single, source-grounded engineering encyclopedia covering how **every subsystem, server route, mathematical formula, hot loop, data pool, shader pass, and security lock** works inside KIZUNA and the reusable Anvil2D engine. Written so a junior developer can trace any bug from symptom to line of code in minutes, and a senior architect can audit invariants, bottlenecks, and refactor boundaries directly.

**Snapshot Date:** 2026-12-25 · **Active Codebase Size:** ~107,200 LOC across `server.js`, `src/engine/`, `src/shared/`, `src/game/`, `src/forge/` · **Verified Architecture Targets (`KIZUNA.html`, 1440×900):** `128/128` selectable atlas glyphs, coherent per-material `renderBank` sampling (zero cross-bank symbol soup), `>= 1,152,000` micro-ASCII cells/frame (`1381×835 = 1,153,135` cells), pure negative-space `core_heroes` (`underFill: false, dpr: 2, noRim: true`), and universal `/api/cold-verdicts` persistence.

---

## 1. End-to-End Architecture Diagram

```text
┌──────────────────────────────────────────────────────────────────────────────────┐
│  HTML ENTRY POINTS (Workspace Root)                                              │
│  • KIZUNA.html                  — Main Game (Title, Camp Hub, Combat, Cutscenes) │
│  • KIZUNA_CHARACTER_FORGE.html  — 3D/ASCII Character, Item & Part Catalog Forge  │
│  • KIZUNA_CREATOR_SANDBOX.html  — Live Boss/Combat Sandbox & Cold-Test Studio    │
│  • KIZUNA_COLD_REVIEW.html      — Creator Visual Sign-Off Workbench              │
│  • index.html                   — Redirects cleanly to KIZUNA.html               │
└────────────────────────────────────────┬─────────────────────────────────────────┘
                                         │ ES Modules (Vite Dev Middleware / Static Build)
┌────────────────────────────────────────▼─────────────────────────────────────────┐
│  LAYER 1 — PURE ENGINE (`src/engine/`, 12 modules, ~117 KB)                      │
│  Zero DOM · Zero Three.js · Zero GC allocations in hot paths                     │
│  • anvil2d_core.mjs       — Clock, Mulberry32 6-stream PRNG, FNV-1a, Pool, Grid  │
│  • anvil2d_contracts.mjs  — Attack/weapon/pack/item validators, 16-system map    │
│  • lean_primitives.mjs    — SoA projectile/particle pools, RLE1, delta snapshots │
│  • ascii_light_solver.mjs — CPU normal/shadow-ray solver + LIGHT_ARCHETYPES      │
│  • modifier_stack.mjs     — Pooled buff/debuff/flag hooks + state hash           │
│  • tag_effect_tree.mjs    — Bitmask tags + composable persistent effect runtime  │
│  • transform_graph.mjs    — Hierarchical local→world transform solver            │
│  • timeline_sequencer.mjs — Eased deterministic keyframe/cutscene sequencer      │
│  • eca_trigger_vm.mjs     — Event-Condition-Action story/zone trigger VM         │
│  • streaming_scheduler.mjs— Priority frame-budgeted async streaming queue        │
└────────────────────────────────────────┬─────────────────────────────────────────┘
                                         │
┌────────────────────────────────────────▼─────────────────────────────────────────┐
│  LAYER 2 — SHARED 3D / SHADER / MODULAR ART / LORE (`src/shared/`)               │
│  • projection_38deg.mjs        — Canonical 38° math + WORLD_3D_SCALE_CONTRACT    │
│  • webgl_ascii_shader.mjs      — 1,152,000-cell, 128-glyph, 8-bank GLSL shader   │
│  • architectural_block_kit.mjs — 8 Pillar Orders, Buttresses, Purity Laws        │
│  • three_world_scenes.mjs      — Start Citadel + 5 Biomes + 3D Actors (4,507 LOC)│
│  • world_scene_modular_kit.mjs — Shared fBM shaders + 7 modular Citadel parts (594)│
│  • grounded_locomotion_3d.mjs  — Zero-GC foot-locked 3D locomotion driver (149)  │
│  • ascii_vfx_renderer.mjs      — Pure luminous painterly ASCII VFX (zero arcs)   │
│  • ascii_material_shaders.mjs  — Material breathing profiles & ASCII shading     │
│  • kizuna_modular_part_kit.mjs — Segmented 3D cloth + universal breathing (9,344)│
│  • glb_ascii_loader.mjs        — Watertight GLB ingestion & ground anchor        │
│  • universe_art_bible.mjs      — 5-Biome lineage, materials, Stage 0 light script│
│  • kizuna_items_db_233.mjs     — 233 canonical items DB (10,386 LOC)             │
│  • kizuna_item_lore_233.mjs    — 233 deep item lore cards (215 KB)               │
└────────────────────────────────────────┬─────────────────────────────────────────┘
                                         │
┌────────────────────────────────────────▼─────────────────────────────────────────┐
│  LAYER 3 — GAMEPLAY, COMBAT & RENDERING (`src/game/`)                            │
│  • contracts.mjs                    — ENGINE_CONSTANTS, DIR8, Biomes, Breakpoints│
│  • combat_engine.mjs                — 60 Hz sim loop, damage, dashes, pooling    │
│  • boss_director.mjs                — 30-Boss FSM, 31-wave schedule, OHK/twins   │
│  • loot_economy.mjs                 — Drops, star upgrades, 30 boss tables, MF   │
│  • attack_spatial_contract.mjs      — 2.5D volumes, Z-band gates, aim math       │
│  • attack_trajectory_contract.mjs   — Fixed-lock, swept capsule, trail ring      │
│  • universal_animation_controller.mjs— 22-state FSM, 15 material breath presets  │
│  • procedural_locomotion.mjs        — 2-bone analytical IK + stride locking      │
│  • arena_renderer.mjs               — 15-layer composite + hybrid .kpack toggle  │
│  • hero_avatar_rig.mjs              — Live-baked Happi ASCII rig + dark contact  │
│  • kpack_streamer.mjs               — Split LRU .kpack RLE1 sprite decoder       │
│  • cinematics_tutorial.mjs          — 4-beat opening story + 30 boss cues        │
│  • save_codex.mjs                   — Versioned atomic save + discovery ledger   │
│  • lan_multiplayer_server.mjs       — Authoritative 1–4P LAN delta snapshots     │
│  • audio_engine.mjs                 — Web Audio compressor, reverb IR, BGM synth │
└────────────────────────────────────────┬─────────────────────────────────────────┘
                                         │
┌────────────────────────────────────────▼─────────────────────────────────────────┐
│  LAYER 4 — STUDIO / AUTHORING TOOLS (`src/forge/`)                               │
│  • unified_studio_ui.mjs         — Dockable Studio tabs & Cold-Test Compare      │
│  • candidate_preview_renderer.mjs— Before/Candidate pure-ASCII VFX previews      │
│  • unified_layered_forge.mjs     — Layer/part sculpting & assembly               │
│  • asset_registry.mjs            — Canonical fixtures, hashes, approval badges   │
│  • rigging_skinning.mjs          — Joint binding & weight helpers                │
│  • nano_banana_client.mjs        — Dev-only non-destructive concept studio client│
└────────────────────────────────────────┬─────────────────────────────────────────┘
                                         │ HTTP / REST / JSON
┌────────────────────────────────────────▼─────────────────────────────────────────┐
│  LAYER 5 — NODE.JS BACKEND (`server.js` + `src/server/`)                         │
│  • server.js                     — Express + Vite dev middleware on port 3000    │
│  • src/server/path_and_atomic_io.mjs — Canonical boundary & serialized atomic I/O│
│  • src/server/glb_asset_store.mjs— GLB/texture upload validator (18 MB, magic)   │
│  • src/server/nano_banana_service.mjs — Server-side Gemini proxy (403 in prod)   │
│  • src/server/gemini_video_analyzer.mjs — Internal video frame analysis proxy    │
└──────────────────────────────────────────────────────────────────────────────────┘
```

---

## 2. Largest Modules & Ownership Map

| LOC | File | Primary Responsibility | Safe Owner / Status |
|---:|---|---|---|
| 10,386 | `src/shared/kizuna_items_db_233.mjs` | Canonical 233-item definitions (stats, slots, types, affixes, sets) | Data table — never mutate IDs |
| 9,344 | `src/shared/kizuna_modular_part_kit.mjs` | 3D modular body parts, segmented cloth, `MATERIAL_BREATHING_PROFILES` | Shared rig library |
| 4,507 | `src/shared/three_world_scenes.mjs` | Start Citadel, 5 combat biomes, landmarks, 3D boss/mob pools, portraits | Split Phase 1 done (M10); re-exports modular kit + locomotion |
| 594 | `src/shared/world_scene_modular_kit.mjs` | Shared fBM GLSL shaders, fluted pillar, warlock statue, 7 modular Citadel parts | Extracted in M10 |
| 149 | `src/shared/grounded_locomotion_3d.mjs` | Pure zero-GC foot-locked 3D locomotion & cloth kinematics driver | Extracted in M10 |
| 4,765 | `src/game/boss_director.mjs` | 30-boss AI FSM, attack decks A01–A07, twin token, NG+ escalation | Core combat simulation |
| 3,561 | `src/shared/kizuna_stage2_combat_2d.mjs` | Legacy/canonical 2D attack choreography sheets & sprites | Preserved pre-overhaul ref |
| 3,365 | `src/game/arena_renderer.mjs` | 15-layer composite renderer, telegraphs, `.kpack` + hybrid toggle | Render orchestration |
| 3,262 | `src/game/attack_spatial_contract.mjs` | 2.5D body hulls, socket origins, swept hit shapes | Single spatial truth |
| 3,254 | `src/game/combat_engine.mjs` | 60 Hz deterministic simulation loop, damage, dashes, status ticks | Core simulation |
| 3,208 | `src/game/item_art_engine.mjs` | Weapon ranges, rarity visuals, item icon rendering | Item presentation |
| 2,189 | `src/shared/kizuna_avatars_mobs_items_3d.mjs` | Procedural 3D hero/mob/item geometry builders | Shared 3D factory |
| 1,975 | `src/game/save_codex.mjs` | Save schema, revision monotonicity, discovery ledger, stash caps | Persistence authority |
| 1,964 | `src/shared/webgl_ascii_shader.mjs` | 128-glyph, 8-bank GLSL shader, atlas generator, live telemetry | GPU ASCII authority |
| 1,893 | `src/game/kpack_streamer.mjs` | Split RLE1 `.kpack` loader & bounded LRU sprite cache | Asset streaming |
| 1,825 | `src/game/cinematics_tutorial.mjs` | 4-beat opening story, trigger ledger, 30 boss intro/outro cues | Narrative staging |
| 1,716 | `src/forge/unified_studio_ui.mjs` | Studio workbench chrome, Cold-Test verdict capture, tabs | Authoring UI |
| 1,657 | `server.js` | HTTP/Express routes, auth guards, workspace sync, LAN endpoints | Backend server |
| 1,606 | `src/game/title_citadel_scene.mjs` | Start Screen orchestrator & Happi hero stage | Front-door scene |
| 1,599 | `src/game/hero_avatar_rig.mjs` | Live-baked ASCII hero rig & dark ground-contact shadow | Hero visuals |
| 1,595 | `src/game/terrain_arena_system.mjs` | Biome obstacle layout & circle/projectile collision | Arena geometry |
| 1,553 | `src/game/player_projectiles_and_skills.mjs` | Drop Skills (8 base → 36 combos), elemental aura reactions | Player abilities |

---

## 3. Complete Backend REST API Map (`server.js`)

| Method | Route | Access Guard | Purpose |
|---|---|---|---|
| `GET` | `/api/pipeline/audit-status` | `requireDevToolsAccess` | Reports pipeline audit & lock summary |
| `GET` | `/api/pipeline/queue` | `requireDevToolsAccess` | Reads creator art review queue |
| `GET` | `/api/video-lab/references` | `requireDevToolsAccess` | Lists preserved reference videos in `public/assets/aistudio/` |
| `POST` | `/api/video-lab/analyze-youtube` | `requireDevStudioWriteAccess` | Triggers internal video segment analysis |
| `GET` | `/api/forge/characters` | `requireDevToolsAccess` | Lists Character Forge `.krecipe` records |
| `GET` | `/api/forge/characters/:id` | `requireDevToolsAccess` | Reads a single character recipe |
| `POST` | `/api/forge/characters` | `requireDevStudioWriteAccess` | Creates/updates a character recipe |
| `DELETE` | `/api/forge/characters/:id` | `requireDevStudioWriteAccess` | Deletes a non-locked character recipe |
| `GET` | `/api/forge/items` | `requireDevToolsAccess` | Lists Item Forge records |
| `GET` | `/api/forge/items/:id` | `requireDevToolsAccess` | Reads a single item record |
| `POST` | `/api/forge/items` | `requireDevStudioWriteAccess` | Saves custom item record |
| `DELETE` | `/api/forge/items/:id` | `requireDevStudioWriteAccess` | Deletes custom item record |
| `GET` | `/api/forge/mods` | `requireDevToolsAccess` | Lists mounted `.kwad` / mod packages |
| `GET` | `/api/forge/mods/:id` | `requireDevToolsAccess` | Reads a single mod package |
| `POST` | `/api/forge/mods` | `requireDevStudioWriteAccess` | Saves/mounts a mod package |
| `DELETE` | `/api/forge/mods/:id` | `requireDevStudioWriteAccess` | Removes a mod package |
| `GET` | `/api/cold-verdicts` | `requireDevToolsAccess` | Reads `pipeline/creator_cold_verdicts.json` universal verdict & creator note ledger |
| `POST` | `/api/cold-verdicts` | `requireColdVerdictWriteAccess` | Atomically merges & persists Cold-Test verdicts + notes across Sandbox, Forge & Cold Review (allows local loopback dev writes + token/prod locks) |
| `GET` | `/api/studio/auth-status` | Open | Returns studio auth/dev-write availability |
| `GET` | `/api/glb/manifest` | `requireDevToolsAccess` | Lists validated GLB uploads & metadata |
| `POST` | `/api/glb/upload` | `requireDevStudioWriteAccess` | Validates magic bytes (`glTF`), slug regex, `18 MB` cap |
| `GET` | `/api/nano-banana/status` | `requireDevToolsAccess` | Reports server-side Gemini proxy readiness |
| `GET` | `/api/nano-banana/candidates` | `requireDevToolsAccess` | Lists staged `UNREVIEWED` concept candidates |
| `POST` | `/api/nano-banana/generate` | `requireDevStudioWriteAccess` | Generates dev-only concept candidate (blocked `403` in prod) |
| `POST` | `/api/nano-banana/cancel/:jobId` | `requireDevStudioWriteAccess` | Cancels an active concept job |
| `POST` | `/api/nano-banana/candidates/import` | `requireDevStudioWriteAccess` | Imports local reference image as candidate |
| `POST` | `/api/nano-banana/candidates/:id/review` | `requireDevStudioWriteAccess` | Updates review metadata/notes |
| `POST` | `/api/nano-banana/candidates/:id/promote` | `requireDevStudioWriteAccess` | Promotes approved candidate non-destructively |
| `POST` | `/api/nano-banana/candidates/:id/rollback` | `requireDevStudioWriteAccess` | Restores previous candidate revision |
| `DELETE` | `/api/nano-banana/candidates/:id` | `requireDevStudioWriteAccess` | Deletes an unpromoted candidate |
| `GET` | `/api/lan/info` | Open | Returns LAN host IP/port for co-op joining |
| `POST` | `/api/coop/sessions` | Open | Creates authoritative 1–4P co-op session |
| `POST` | `/api/coop/sessions/:id/join` | Open | Joins co-op session slot |
| `GET` | `/api/coop/sessions/:id` | Open | Reads authoritative session state snapshot |
| `POST` | `/api/coop/sessions/:id/encounter` | Explicit `X-Host-Secret` | Updates encounter/wave state (host secret only, timing-safe) |
| `POST` | `/api/coop/sessions/:id/attack` | Player Bearer token | Submits player attack action to host |
| `POST` | `/api/coop/sessions/:id/ngplus` | Explicit `X-Host-Secret` | Syncs NG+ tier transition (host secret only, timing-safe) |
| `GET` | `/api/coop/sessions/:id/events` | Player Bearer token | SSE stream or `?mode=poll&since=<seq>` bounded 64-event ring buffer |
| `GET` | `/api/firebase-config` | Open | Returns public Firebase config if configured |
| `GET` | `/api/workspace/files` | `requireDevToolsAccess` | Lists allowed workspace files |
| `POST` | `/api/workspace/write-file` | `requireDevStudioWriteAccess` | Serialized atomic workspace write (`skipIfExists` inside lock) |
| `POST` | `/api/workspace/write-chunk` | `requireDevStudioWriteAccess` | Serialized chunked write restricted to `tmp_video_refs/` |
| `GET` | `/api/drive/pull-status` | `requireDevToolsAccess` | Reports Google Drive sync status |
| `POST` | `/api/drive/pull-videos` | `requireDevStudioWriteAccess` | Pulls missing videos from configured Drive |

**Security & Persistence Notes:**
- Canonical directory containment is enforced everywhere via `isPathInsideDir()` in `src/server/path_and_atomic_io.mjs` (blocks sibling prefix collisions and relative traversal).
- Concurrent file/chunk mutations serialize per path and use temp-file write, byte-count validation, and atomic rename (`enqueueAtomicFileWrite` / `enqueueAtomicChunkWrite`).
- Co-op sessions separate `hostSecret` (returned only from `createSession`, omitted from public state and `joinSession`) from player tokens, compare secrets with `crypto.timingSafeEqual`, reap idle sessions automatically, and expose a bounded 64-event polling ring buffer.
- `save_codex.mjs` enforces monotonic `saveRevision`, optional `rejectStaleRevision`, and Node-only atomic disk writes (`writeSaveFileAtomicNode`) while staying browser-compatible via dynamic imports.
- `GEMINI_API_KEY` stays strictly server-side inside `src/server/nano_banana_service.mjs`; never exposed to browsers.
- `src/server/glb_asset_store.mjs` enforces slug regex `^[a-z0-9][a-z0-9._-]{0,80}$`, `18 MB` cap, and binary magic bytes (`0x67 0x6C 0x54 0x46` for `.glb`, PNG/JPEG/WebP signatures).
- SHA-256 locks protect canonical creator `.kpack.json` packs from silent overwrite. Note: SHA-256 verifies **content integrity**, not third-party publisher signatures.

---

## 4. Complete Formula & Constant Ledger (Source-Verified)

### A. Unified 38° Orthographic Projection (`src/shared/projection_38deg.mjs`)
- `BAKE_PITCH_DEG = 38`
- `FLOOR_SQUASH = sin(38°) ≈ 0.6156614753`
- `HEIGHT_SCALE = cos(38°) ≈ 0.7880107536`
- **Forward:** `screenX = worldX - camX`, `screenY = worldY * FLOOR_SQUASH - worldZ * HEIGHT_SCALE - camY`
- **Inverse floor pick (`z = 0`):** `worldX = screenX + camX`, `worldY = (screenY + camY) / FLOOR_SQUASH`
- **Automated proof:** `node scripts/verify_38deg_projection_unity.mjs` (`9/9 PASS`, `maxErr = 0.000e+0`)

### B. Global Scale Contract (`WORLD_3D_SCALE_CONTRACT` & `ENGINE_CONSTANTS`)
- **Actors relative to Happi (`1.0x`):** `hero: 1.78`, `npc: 1.70`, `swarmer: 1.12`, `mob_standard: 1.36`, `mob_brute: 1.66`, `boss_standard: 2.22`, `boss_heavy: 2.46`, `boss_guardian: 2.64`
- **Arena & Camera:** `VIEWPORT = 1280×760` (base), `ARENA = 2880×1920` (`×1.2` for `wave > 15` → `3456×2304`), `ARENA_MARGIN = (72, 84)`, `CELL_W = 2.6`, `CELL_H = 4.05`
- **Pools (Zero Hot-Loop GC):** `POOL_PROJECTILES_MAX = 512`, `POOL_PARTICLES_MAX = 400`, `POOL_FLOAT_TEXT_MAX = 64`, `POOL_HITBOXES_MAX = 128`
- **Timing:** `SIM_HZ = 60`, `SIM_DT_SEC = 1/60`, `MAX_FRAME_DT_SEC = 0.05` (anti-spiral cap), `INPUT_BUFFER_FRAMES = 6` (`100 ms`), `DASH_MIN_FLOOR_FRAMES = 120` (`2.0 s`), `HITSTOP_CRIT_FRAMES = 2`, `HITSTOP_KILL_FRAMES = 4`

### C. Determinism, Hashing & Spatial Grid (`src/engine/anvil2d_core.mjs`, `src/game/contracts.mjs`)
- **Mulberry32 PRNG (6 isolated streams: `drops`, `bossDraw`, `shop`, `combat`, `ai`, `fx`):**
  ```text
  state = (state + 0x6D2B79F5) | 0
  t = imul(state ^ (state >>> 15), 1 | state)
  t = (t + imul(t ^ (t >>> 7), 61 | t)) ^ t
  out = ((t ^ (t >>> 14)) >>> 0) / 4294967296
  ```
- **FNV-1a 32-bit Hash:** `h = 0x811c9dc5; h = imul(h ^ byte, 0x01000193) >>> 0`
- **Spatial Hash Key (`cellSize = 96 px`):** `((floor(x / 96) + 2048) << 12) | ((floor(y / 96) + 2048) & 0xfff)`
- **Moonhowl SHA-Lock Facing Correction:** `moonhowl: -2` octant steps (`-90°`) so its `+X` locked `.kpack` aligns with canonical `+Z` without mutating locked bytes.

### D. 2.5D Collision & Single-Source Telegraph Unity (`src/game/combat_engine.mjs`, `attack_spatial_contract.mjs`)
- **Inner Hurtbox Forgiveness:** `innerR = playerBaseRadius * 0.85` (`HITBOX_FORGIVENESS_SCALE = 0.85`, outer 15% passes harmlessly).
- **Vertical Z-Band Gate:** `weaponBottomZ = elevationZ - strikeThicknessZ * 0.5`, `weaponTopZ = elevationZ + strikeThicknessZ * 0.5`; hits iff `weaponBottomZ <= targetZMax && weaponTopZ >= targetZMin`.
- **Rotated Ellipse:** Exact 4-iteration Chatillon evolute closest-point distance (transformed by `-θ` into first quadrant).
- **OBB:** Hit iff `|lx| <= halfW + r && |ly| <= halfH + r`.
- **Swept Segment / Capsule:** `lenSq <= 1e-8 -> t = 0`, else `t = clamp(((px-ax)(bx-ax)+(py-ay)(by-ay)) / lenSq, 0, 1)`; hit iff `dist² <= (radRaw + r)²`.
- **Ring-Arc / Sector:** Supports `arcSpan` / `arcRad` halved alias, origin overlap check, angular wedge test, and straight boundary ray checks.
- **Telegraph Truth:** `deriveTelegraphFromHitbox()` reads live `hb.shape` and immediately returns `null` in `RECOVERY` (zero ghost warning linger).

### E. Combat Damage, Mitigation, Breakpoints & Scaling (`src/game/combat_engine.mjs`, `loot_economy.mjs`, `contracts.mjs`)
- **Player Hit Damage (`computePlayerHitDamage`):**
  ```text
  roll       = minD + rng() * (maxD - minD)
  edmg       = 1 + edmgPct / 100
  eleMult    = 1 + eleDmgPct / 100
  sigTier    = calcSignatureBonusTierMult(sigBonusTier) // [0, 0.20, 0.35, 0.45]
  sigBonus   = isSig ? (1 + sigDmgPct/100) * (1 + sigStarMult) * (1 + sigTier) : 1
  ngScale    = overrides?.ngScaledBaseDmg ? 1 : 1.3^ngPlus
  physPart   = isEleChannel ? 0 : (roll + flatDmg) * edmg * sigBonus * ngScale * dmgMult
  elePart    = isEleChannel ? ((roll + flatDmg) * edmg + flatEle) * eleMult * ... : flatEle * eleMult * ...
  isCrit     = rng() < clamp(critChancePct / 100, 0, 0.75)         -> * (2.0 + max(0, critDmgPct) / 100)
  isDeadly   = !isCrit && rng() < clamp(deadlyChancePct / 100, 0, 1.0) -> * 2.0
  physDamage = max(0, round(physPart)); eleDamage = max(0, round(elePart))
  finalDmg   = max(1, physDamage + eleDamage)
  ```
- **Enemy Multipliers (`applyDamageToEnemy`):**
  - Armor Shred: `round(physPart * 1.25 + elePart)` (physical portion only)
  - Execute (`hp / maxHp <= 0.25`): `actualDmg = round(actualDmg * (1 + executePct / 100))`
- **Player Mitigation (`applyDamageToPlayer`):**
  - `armorMit = clamp(armorMitigationPct / 100, 0, 0.75)`
  - `reduced = round(rawDmg * (1 - armorMit) - flatDr)` — if `<= 0`, full chip absorption (`0` dmg/trauma/hitstop/i-frames).
  - Absorbs `shieldHp` first (`hitstop = 0` if shield-absorbed or `< 3% maxHp`); light non-boss hits grant `grazeInvulnFrames = 10` vs heavy/boss/OHK `invulnFrames = 36`; status ailments are skipped while invulnerable.
- **Elemental Aura Reactions:** `eleScale = 1 + max(0, eleDmgPct)/100 + formBonus` (`+0.25` matching 3-pc Avatar Form); `totalDamage = max(8, round(baseDamage * reaction.dmgMult * eleScale))`; chain splash `55%` of bonus damage.
- **Discrete D2 IAS Breakpoints (`calcD2BreakpointPeriodFrames`):**
  - Positive tiers `[0, 15, 30, 45, 60]`; negative slows `[-50, -35, -20, -10]` return `max(-50, pct)` (fair chill slow)
  - `eff = max(0.25, 1 + max(-50, tierPct) / 100)`
  - `periodFrames = max(7, round(baseFrames / eff))`
- **Cooldowns (`cdr = clamp(cdrPct / 100, 0, 0.50)`):**
  - Dash recharge: `max(120, round(180 * (1 - cdr)))` frames (`2.0 s` floor, max `3` charges)
  - Drop Skill CD: `max(28, round(118 * cadenceMult * (1 - cdr)))` frames
- **Star & Wave Scaling:**
  - `starMult = min(1.5, 1 + 0.25 * clamp(stars, 0, 2))`
  - `sigStarMult = min(0.6, 0.3 * clamp(stars, 0, 2))` (`0.00 / 0.30 / 0.60`)
  - `waveScale = (1 + (waveNumber - 1) * 0.045) * 1.28^ngPlus`
- **Loot Drop Curves (`getLootDropRatesForWave` + `rollLootDropForWave`):**
  - Driven by `prog = clamp((wave - 1) / 29, 0, 1)` and `mfMult = 1 + clamp(magicFindPct, 0, 200) / 100`
  - Boss caps: Mythic `12%`, Set `22%`, Unique `35%`; star drop chance on bosses `22%` (`2` stars if `wave >= 20`).
  - Mounted `.kwad` mod items blend at `28%` on bosses / `14%` on waves.
  - **30-Boss Signature Tables (`BOSS_SIGNATURE_LOOT_TABLES`):** 3 curated verified IDs per boss (`glacierpendant`/`frostlance`/`frostshield`, `roninscode`/`seppukublade`/`duelistrapier`, etc.).
- **Drop Skills (Kirby 64 Dual-Slot):** 8 base skills (`FIRE`, `ICE`, `HOMING`, `PIERCE`, `TRI`, `SPLIT`, `RAPID`, `BOMB`) → 36 combos (`475 px` slotted reach vs `300 px` unslotted).

### F. Animation FSM, 15-Material Breathing, Springs & 2-Bone IK
- **22-State Animation FSM (`src/game/universal_animation_controller.mjs`):** 16 combat/lifecycle states + 6 poses; 13 weapon curves (`easeInQuad` coil → `1 - (1 - u)^3.2` snap → hold → `easeOutBackSoft` recovery).
- **15 Physical Material Breathing Classes (`SECONDARY_MATERIAL_PRESETS`):** `cloth_cape`, `fur_mane`, `wing_membrane`, `chain_link`, `robe_hem`, `silk_ribbon`, `feather_plume`, `hair_strand`, `leather_strap`, `armor_plate`, `stone_golem`, `crystal_shard`, `flame_aura`, `frost_rime`, `arcane_wisp` — each linked to `computeMaterialBreathModulation()` in `src/shared/ascii_material_shaders.mjs` so cloth/silk sway with damped harmonics while rigid metal/stone lift vertically with zero horizontal cloth flutter. Bound across **26 bosses**.
- **Secondary Motion Spring:** `target = clamp(-rootV * drag + flutter, -maxDisp, maxDisp)`, `vel = (vel + (target - disp) * k + impulse) * damping`, `disp = clamp(disp + vel, -maxDisp, maxDisp)` (visual only).
- **2-Bone Analytical IK (`src/shared/procedural_locomotion.mjs`):** `cycleHz = (1.35 + speed * 1.15) * (0.88 / avgLegLen)`; swing lift `sin(sT * π) * stepHeight * HEIGHT_SCALE * min(1.25, 0.35 + speed * 0.75)`.

### G. Boss Director (`src/game/boss_director.mjs`)
- 30 bosses (24 rotation pool + twin duo `pip`/`pop` + 4 secret encounters), 31-wave run schedule (`maxAppearancesPerBoss = 2`).
- Phase 2 enrage at `hp <= 0.5 * maxHp`: `×1.25` movement speed, `×0.78` attack cadence, `28`-frame post-cast recovery floor.
- `A07` OHK unlocked only at `ngPlus >= 1` with `globalOhkCooldownFrames = 240`.
- Twin duo (`pip`/`pop`) shares a `210`-frame alternating attack token to prevent unfair overlapping OHKs.

### H. 128-Glyph, 8-Bank GPU ASCII Shader & Pure-ASCII Hero Parity (`src/shared/webgl_ascii_shader.mjs`, `kpack_streamer.mjs`)
- **Atlas Layout:** `16 cols × 8 rows = 128` strictly unique BMP glyphs (`NearestFilter`, `uToneCount = 12`, `uEdgeStart = 12`), plus `PBR_MAP_KINDS` (`10` seamless map kinds) and `SHADER_PASS_MODES` (`4` modes: `FINAL_ASCII`, `LIT_3D_PBR`, `NORMALS_AND_DEPTH`, `GLYPH_ATLAS_DIAGNOSTIC`).
- **Resolution Target:** `TARGET_MICRO_ASCII_CELLS = 1,152,000` (measured live at `1440×900`: `1381×835 = 1,153,135` cells, buffer `1547×952`).
- **Coherent Material-Faithful `renderBank` Contract (Zero Cross-Bank Symbol Soup):** Every surface stays strictly inside its deterministic `selectMaterialBank()` row (`stone_masonry`, `wood_timber`, `forged_metal`, `fabric_cloth`, `foliage_organic`, `crystal_glass`, `fire_arcane`, `water_ice`) — plus paired ornament bank `mod(bankRow, 8.0) + 8.0` on sharp focal detail when `uAtlasRows > 8.5`. Fire runes never leak onto marble columns, and `isFarSky` zeroes sky glyph grit (`glyphCol = 0.0`).
- **GPU State Uniform Caching (`_uniformDirtyCache`):** `createWebglAsciiRenderer().render()` caches scalar shader uniforms (`uEdgeThreshold`, `uDepthEdgeWeight`, `uAmbientFloor`, `uContrast`, `uSaturation`, tone mapping exposure) and skips redundant WebGL uniform mutations on steady frames.
- **Lina/Frost Hero Negative-Space Parity (`kpack_streamer.mjs`, `arena_renderer.mjs`, `hero_avatar_rig.mjs`, `title_citadel_scene.mjs`):** Combat `core_heroes` rasterizes at hi-res `dpr: 2` with **`underFill: false`** (no opaque `0.92` cell bricks), **`noRim: true`** (zero 4× dark ink contouring smudge), and `liftForegroundAsciiHex` stroke lift so Happi renders with crisp open negative-space calligraphy matching `boss_lina_reverse` and `boss_frost`. On the sunlit/bright Title Portal (`title_citadel_scene.mjs`), a dedicated `:title` glyph cache passes `underFill: true, underFillAlpha: 0.88, foregroundMinLuma: 92` so bright portal mist never bleeds through Happi's silhouette while interior ASCII weaves remain vibrant.
- **Expanded-Frame Boss Socket Parity (`sandbox_kpack_adapter.mjs`, `KIZUNA_CREATOR_SANDBOX.html`):** Bosses with expanded attack canvases (e.g., Ronin `E.A01` at `232×144` cells vs `128×74`) export `atk_render_size = [maxCols * 4, maxRows * 6]`; sockets normalize via `sock.cell / [fCols, fRows]` and mirror around `g.spineNormX` when `g.flipHoriz` is set.
- **Combat Arena Contrast & Aim Safety:** `ensureArenaAscii` / `renderArenaBiome3D` match Start Screen chiaroscuro (`edgeThreshold: 0.14`, `depthEdgeWeight: 22.0`, `ambientFloor: 0.06`, `contrast: 0.90`, `saturation: 1.20`); cursor projection in `KIZUNA.html` reads `floorPt.wx ?? floorPt.x` / `floorPt.wy ?? floorPt.y` with `Number.isFinite` aim guards in `combat_engine.mjs`.

### I. CPU ASCII Light Solver & Web Audio DSP
- **Light Solver (`src/engine/ascii_light_solver.mjs`):** `smoothstep(t) = t²(3 - 2t)`; `diffuse = 0.28 + max(0, dot(N, L)) * 0.72`; `lum = 0.299R + 0.587G + 0.114B`.
- **Web Audio (`src/game/audio_engine.mjs`):** `DynamicsCompressorNode` (`-12 dB`, `12:1`, `3 ms` attack, `250 ms` release), `0.45 s` reverb IR `(rand*2-1)*(1 - i/len)^2.6`, LCG (`1664525`, `1013904223`) white/3-pole pink/metallic (`1430 Hz × 2270 Hz`) buffers, `240 ms` step BGM sequencer.

---

## 5. Hot-Loop Execution Order (`60 Hz` Simulation + Render)

```text
stepCombatFrame(state, stepBossDirectorFn, activeSpells, opts)
  1. Clear state.events (length = 0, zero alloc) & state.tick++
  2. Decay camera trauma -> shakeMag = trauma² * 12 (uses isolated fxRng)
  3. Tick visual hitstop & player entityHitstopFrames (never pauses sim clock)
  4. Tick 6-frame inputBuffer & player status timers (invuln/flash/chill/slow/root/burn/poison)
  5. Recharge dash charges (floor 120f) & decrement attack/signature/drop cooldowns
  6. Move player (WASD/analog), resolve circle-vs-obstacle & arena clamp
  7. Process auto-weapon firing (D2 IAS breakpoint), drop skills, & signature spells
  8. Call stepBossDirectorFn(state, director) -> boss AI, telegraphs, attack spawns
  9. Step pooled projectiles (512 max) -> swept segment/capsule + Z-band + obstacle hits
 10. Step modifierPool, persistent effectRuntime, particles (400), floatTexts (64)
 11. Resolve player/mob separation & death/loot/soul triggers

renderArenaFrame(ctx, state, options)
  1. Sync 3D biome layout & lighting (only when key = fx:fy:fw:fh:biomeId changes!)
  2. Pass 1 (WebGL): Three.js PBR scene -> offscreen render target + DepthTexture
  3. Pass 2 (WebGL): 128-glyph, 8-bank fullscreen ASCII shader (>= 1,152,000 cells)
  4. Pass 3 (Canvas2D): Ground telegraphs -> Y-sorted actors/sprites (hybrid .kpack toggle)
     -> 15-material breathing offsets -> pure luminous painterly ASCII VFX (zero ctx.filter/shadowBlur)
```

---

## 6. Persistence, Saves, Provenance & Disk Hygiene

- **`src/game/save_codex.mjs`:** Strictly monotonic `saveRevision` (`clampInt(..., 1, MAX_SAVE_REVISION)`), `DISCOVERY_VERSION` migration flag, bounded `MAX_STASH_CAPACITY`, atomic server persistence.
- **Locked `.kpack.json` Integrity:** Canonical creator sprites (Frost, Lina Reverse, Moonhowl, etc.) remain SHA-256 locked; runtime facing/breathing offsets happen externally without rewriting pack bytes.
- **Workspace Bloat Separation & Honest `check_lean_budgets.mjs` Note:** `public/assets/aistudio/` holds ~1.5–2.0 GB of preserved creator reference MP4s (20 files = 19 unique SHA-256 streams + 1 exact duplicate `part09__1__29d72def.mp4`). Keep them excluded from standalone release bundles (`dist_standalone/`), NEVER delete them; because of those preserved videos, `scripts/check_lean_budgets.mjs` intentionally reports `WORKSPACE_BUDGET: 1606.32 MB > 1200 MB` while all runtime/code budgets pass cleanly (`runtimeCodeMB: 2.448`, `totalSrcMB: 20.524`, `engineCoreKB: 114.6`, `engineLayerLeaks: 0`, `bakeManifestKB: 102.8`).

---

## 7. Refactor & Cleanup Roadmap (For Any Future Developer or AI)

| Priority | Item | Location | Action | Status |
|---|---|---|---|---|
| Done | Pure-ASCII primary & secondary VFX | `src/shared/ascii_vfx_renderer.mjs`, `candidate_preview_renderer.mjs`, `arena_renderer.mjs` | All fire/ice/meteor/bungee/ronin/hook/nova/lightning skills unified onto zero-`arc` pure ASCII (`11–14` glyphs per bank) | **DONE (M2, M6 & M13)** |
| Done | 15-material sprite breathing across all rigs | `universal_animation_controller.mjs`, `arena_renderer.mjs` | Wired `computeMaterialBreathModulation()` for 26 bosses + mobs (`frost` synced to `robe_hem`) | **DONE (M6 & M13)** |
| Done | Hybrid `.kpack` boss toggle in 3D arena | `arena_renderer.mjs`, `three_world_scenes.mjs` | `hybridKpackBosses` / `window.__KIZUNA_HYBRID_KPACK_BOSSES__` | **DONE (M7)** |
| Done | Gravity-true modular pillars & buttresses | `src/shared/architectural_block_kit.mjs` | **8** engineered orders (incl. `filipino_bahay_torogan` & `african_dry_stone_chevron`), zero sky-chains, zero floor pancakes, dark contact shadow | **DONE (M3, M4 & M13)** |
| Done | Biome material-purity contract | `architectural_block_kit.mjs`, `three_world_scenes.mjs` | Fixed `tr.visible = Boolean(pal.hasFoliage)` preventing exterior trees leaking into arid/volcanic/cosmic arenas | **DONE (M8 & M13)** |
| Done | Monolith split Phase 1 (`three_world_scenes.mjs`) | `world_scene_modular_kit.mjs`, `grounded_locomotion_3d.mjs` | Extracted 7 modular Citadel parts + fBM shaders (594 LOC) and pure locomotion driver (149 LOC); `three_world_scenes.mjs` dropped 5,196 → 4,507 LOC | **DONE (M10a)** |
| Done | Start Screen ruined sanctuary, Nano Banana plates & 127/128 glyph freedom | `three_world_scenes.mjs`, `webgl_ascii_shader.mjs`, `live_hero_ascii_baker.mjs` | Rebuilt dilapidated Start Screen sanctuary (breached left roof, charred rafters, claw gouges, sagging chains `ruinSagChainMesh`, hanging ivy, Nano Banana plates), `127/128` distinct live atlas glyphs, full `HD_RAMP` hero chiaroscuro, tight combat arena contrast (`edgeThreshold: 0.14`, `ambientFloor: 0.06`) | **DONE (M13)** |
| Done | Gameplay video QA cursor aim/dash fix | `KIZUNA.html`, `src/game/combat_engine.mjs`, `cinematics_tutorial.mjs` | Fixed `screenToFloor` `{wx, wy}` aim/dash NaN bug caught in `gameplay_r2.webm` and re-verified 16s+ Wave 1 combat (`gameplay_r3.webm`, `0` console errors) | **DONE (M13)** |
| Done | 30-boss identity lock & default authored `.kpack` ASCII actors | `arena_renderer.mjs`, `three_world_scenes.mjs`, `KIZUNA.html`, `universe_art_bible.mjs` | Fixed numeric UID / missing `.name` causing silent Lina fallback (`resolveBossRecipeId` returns `null` on empty/numeric/unknown keys), routed `gatekeeper` → `boss_sora`, defaulted `render3dEntities: false` + `hybridKpackBosses: true` so authored 128×74 `.kpack` Hero/Boss/Mob ASCII sprites & projectiles render over the 3D WebGL2 ASCII arena, and added `SECRET_BOSS_CATALOG` + `?autostart=1&boss=<id>` | **DONE (Verified Live)** |
| Done | Material-faithful ASCII shader, Hero Lina/Frost parity, Ronin `A01` socket parity & Universal `Save Note & Sync` | `webgl_ascii_shader.mjs`, `kpack_streamer.mjs`, `sandbox_kpack_adapter.mjs`, `candidate_compare_ledger.mjs`, `server.js` | Removed random 8-bank `bankStep` soup, enabled `underFill: false, dpr: 2, noRim: true` for Happi, fixed `atk_render_size` + `.cell` socket normalization, added `_uniformDirtyCache` + 256-entry baker LUTs, and wired `/api/cold-verdicts` across Sandbox (17 tabs), Forge, and Cold Review | **DONE** |
| Blocked | Midway of Madness Per-Frame Video Analysis | `pipeline/KIZUNA_MIDWAY_FULL_RUN_ANALYSIS.md` | Marked `API_KEY_REQUIRED` / `BLOCKED` (no `.git`, no local Midway MP4 on disk, `GEMINI_API_KEY` unset; `0` timestamps fabricated; web-researched *Cogliacci* encounter mechanics documented) | **BLOCKED (External Key/MP4)** |
| Next | Hardware GPU perf soak (`p95 <= 16.67 ms`) & Creator Sign-Off | `pipeline/CREATOR_ART_REVIEW_QUEUE.md` | Real integrated-GPU 30–60s video cold test + Gate G14 Creator Approval remain (plus `WORKSPACE_BUDGET` exemption for protected `public/assets/aistudio/*.mp4`) | **CREATOR_REVIEW (G14)** |

---

## 8. Mandatory Automated Health Gates

```bash
npm run lint
node scripts/verify_38deg_projection_unity.mjs
node scripts/check_lean_budgets.mjs
npm run test:all
```

---

## 9. WebGL2 / Three.js & Cartridge-Era Optimization Audit Matrix

| Optimization Law | Implemented Today | Target Module(s) | Next Hardware Scaling Opportunity |
|---|---|---|---|
| **Precomputed LUTs over `Math.pow`** | 256-entry `Float32Array` `_SPEC_POW9_LUT`, `_EDGE_POW18_LUT`, `_EDGE_POW20_LUT`, `_CHIARO_POW108_LUT` | `src/game/live_hero_ascii_baker.mjs` | Extend LUT quantization to CPU fallback lighting in `ascii_light_solver.mjs` |
| **Zero-Alloc SoA Pools & Ring Buffers** | Fixed SoA pools (`512` projectiles, `400` particles, `128` hitboxes, `64` float texts) + spatial integer hash `cellSize = 96` | `src/engine/lean_primitives.mjs`, `combat_engine.mjs` | Merge static arena cover geometry into `THREE.InstancedMesh` per biome |
| **Dirty-Flag Uniform Cache** | `_uniformDirtyCache` guards uniform writes + renderer tone exposure per frame | `src/shared/webgl_ascii_shader.mjs` | Promote uniform block (`UBO` when WebGL2 UBO binding active) for multi-pass shaders |
| **Progressive RLE1 + Budgeted LRU Decode** | `.kpack.json` + `.br`/`.gz` HTTP streaming, **PSP 24 MB / 256-bitmap** memory LRU (`64 MB` total runtime contract), max `1.5 ms` sync / `<= 2 ms` idle raster flush | `src/game/kpack_streamer.mjs`, `server.js` | Move RLE1 decompression to Dedicated Worker `OffscreenCanvas` bitmap pipeline |
| **No Expensive 2D State Stalls** | `0` runtime `ctx.filter`, `ctx.shadowBlur`, `backdrop-filter`, or live `ctx.getImageData()` | `src/game/ui_theme.css`, `arena_renderer.mjs`, `ascii_vfx_renderer.mjs` | Batch dynamic Canvas2D glyphs into single-atlas WebGL2 instanced quad pass (`gl.drawElementsInstanced`) |

---

## 10. Midway of Madness (`Topson` / Dota 2 PvE) Honest Status

- **Verification Audit:** Workspace `/app/applet` contains **no `.git` directory**, **no Midway of Madness local MP4** under `public/assets/aistudio/`, and **no `GEMINI_API_KEY`** secret in environment variables.
- **Exact Frame-Level Data:** Remains honestly **`BLOCKED`** — zero timestamps, build DPS numbers, or item slot timings have been fabricated.
- **Verified Mechanics Applied:** Web-researched Dota 2 *Midway of Madness* final boss (*Cogliacci, the Puppet King*: *Whip Lash*, *Unicycle Charge*, *Rotating Saws* + Wind Waker avoidance window, *Darkness/Spotlight* drain, Difficulty 4+ Phase 2 *Encore*) are documented in `pipeline/KIZUNA_MIDWAY_FULL_RUN_ANALYSIS.md`.

---

## 11. Step 4 — GPU Profiling, Render Pipeline Calibration & Canonical Alias Cleanup

> **Environment Disclosure:** All browser timings below are labeled **`SWIFTSHADER_DIAGNOSTIC_ONLY`** (`ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)`). GPU timestamps come from live `EXT_disjoint_timer_query_webgl2` queries with CPU fallback when unavailable. Real integrated-GPU Gate G14 sign-off (`p95 <= 16.67 ms`) requires running the soak command below on local Windows hardware.

### A. Toggleable Profiling Harness (`window.__KIZUNA_PERF_PROFILE__`)
- Mounted in `KIZUNA.html` using preallocated zero-alloc `Float32Array` ring buffers (zero hot-loop overhead when inactive).
- Measures all 6 stages: `cpuSim`, `cpuRenderSubmit`, `webglPass1` (+ `renderer.info`), `webglPass2` (`EXT_disjoint_timer_query_webgl2` + CPU fallback), `canvas2dPass3` (`getLastArenaRenderSplit()`), and `streamingUpload` (+ JS heap start/end/delta).
- Wired via `setThreeWorldPerfProbeEnabled()` / `getLastRenderStats()` in `src/shared/three_world_scenes.mjs` and `setPerfProbeEnabled()` in `src/shared/webgl_ascii_shader.mjs`.

### B. Reconciled `1,152,000` Cell Math & `renderer.info` (`1440×900`)

| Surface | Framebuffer (`W×H`) | Micro-Samples | Glyph Grid (`cols×rows`) | Glyph Count | `px/cell` | Atlas Glyphs |
|---|---:|---:|---:|---:|---:|---:|
| **Start Screen (Citadel)** | `1440×900` | `1,296,000` | `240×113` | `27,120` | `6.00×7.96` | `128/128` |
| **Combat Arena (Frost)** | `1393×828` | `1,153,404` | `213×95` | `20,235` | `6.01×8.00` | `128/128` |
| **Creator Sandbox** | `1374×839` | `1,152,786` | `137×63` | `8,631` | `10.03×13.32` | `128/128` |

- **Combat Arena (`Frost`, `renderer.info`):** BEFORE `pass1aCalls: 136` (`6,470` tris) + `pass1bCalls: 445` (`17,004` tris) = `581` calls (`23,474` tris); AFTER `pass1aCalls: 151` (`6,084` tris) + `pass1bCalls: 460` (`16,618` tris) = `611` calls (`22,702` tris); `pass2Calls: 1` (`2` tris); `geometries: 329, textures: 21, programs: 15`.
- **Start Screen (`Citadel`, `renderer.info`):** `pass1aCalls: 1,036` (`23,242` tris) + `pass1bCalls: 1,438` (`32,536` tris) = **`2,474` Pass 1 calls** (`55,778` tris), `geometries: 524, textures: 87, programs: 26`, `pass2GpuMs: 151.81 ms` — primary future batching candidate (`InstancedMesh` / static `mergeGeometries`).

### C. A/B Controlled Measurements (`SWIFTSHADER_DIAGNOSTIC_ONLY`, Frost Encounter, `1440×900`)

| Stage / Metric (ms unless noted) | BEFORE (36 frames) | AFTER (42 frames) | Delta | Verdict |
|---|---:|---:|---:|---|
| `frameTotal` P50 / P95 | `569.40 / 1,131.90` | `385.30 / 1,065.80` | `-32.3% / -5.8%` | **KEPT (WIN)** |
| `cpuSim` P50 / P95 | `0.30 / 0.50` | `0.30 / 0.80` | `< 1 ms` | SOLID |
| `webglPass1` P50 / P95 (CPU) | `9.60 / 15.00` | `11.10 / 18.70` | noise | MONITOR (`581–611` calls) |
| `webglPass2` GPU P50 | `149.07` | `150.99` | `+1.3%` | NEUTRAL (no sky in courtyard) |
| `webglPass2` GPU P95 / P99 / MAX | `172.77 / 201.33 / 207.93` | `156.33 / 156.33 / 184.99` | **`-9.5% / -22.4% / -11.0%`** | **KEPT (WIN)** |
| `canvas2dPass3` P50 / P95 | `1.20 / 1.90` | `1.30 / 2.50` | `<= 2.5 ms` | **KEEP HYBRID** |
| `streamingUpload` P95 / P99 / MAX | `3.70 / 6.20 / 10.20` | **`0.00 / 0.90 / 4.30`** | **`-100% / -85.5% / -57.8%`** | **KEPT (MAJOR WIN)** |
| `maxObservedFlushMs` | `10.50` | `5.90` | `-43.8%` | **KEPT (WIN)** |
| JS Heap (start → end / delta) | `82.40 → 82.40 MB` (`0.00`) | `73.05 → 73.05 MB` (`0.00`) | `-9.35 MB` (`-11.3%`) | **KEPT (ZERO LEAK)** |
| `uiSync` P50 / P95 | `0.10 / 0.20` | `0.10 / 0.20` | `< 0.3 ms` | SOLID |

- **Optimizations Kept:**
  1. `src/shared/webgl_ascii_shader.mjs`: fast Reinhard-proxy `sampleLuma()`, trig-free Dave Hoskins `hash12()` (removes 5× `sin()`/fragment), sky/void early-skip bypassing 12 neighbor taps, blank glyph supersample skip, and `_auxMatArrayCache` `WeakMap` inside `_renderMaterialAuxPass`.
  2. `src/game/kpack_streamer.mjs`: sliced `silhouette_opaque` underlay row loop in `stepIncrementalRasterJob()` against `deadlineMs` (`job._pendingSilhouette`, `job._silRow`, `job._silEnclosed`), removing `>10 ms` upload spikes.
- **Hybrid Canvas2D vs. Unified WebGL Decision:** `canvas2dPass3` stays at `1.20–1.30 ms` P50 (`<= 2.50 ms` P95) → **KEEP HYBRID Canvas2D**; no risky instanced WebGL rewrite warranted while Pass 2 fullscreen shader dominates (`~150 ms` SwiftShader, ~92% of active GPU frame).

### D. Canonical Display-Name Alias Cleanup (`SEV -> HAPPI`, `JAMINA -> SAHRA`)
- Cleaned remaining player-facing `Sev` labels in `KIZUNA_CREATOR_SANDBOX.html` (6 sites: `Happi (M)` / `Happi`), `KIZUNA_CHARACTER_FORGE.html:4477` (`Male Happi &amp; Female SevF`), `src/shared/kizuna_avatars_mobs_items_3d.mjs` (all 7 male hero recipe `name` fields), and `KIZUNA.html` (`getHeroDisplayName(combat.player.heroBase)` in `frameProfiler`).
- `Jamina` display strings were already mapped to `Sahra` via `src/game/canonical_names.mjs`.
- Preserved all internal IDs (`sev`, `sevf`, `hero_sev_*`, `sister_jamina`, `jaminaFound`, `jaminaLine`) and kept `SevF` explicitly marked `PENDING_CREATOR_NAMING_DECISION`.
- Protected SHA-256 `.kpack.json` files, `public/assets/aistudio/*` videos, and `src/shared/kizuna_items_db_233.mjs` remain untouched.
- Verified by `tests/canonical_names_and_perf_budget.test.mjs` (`bestiary.frost.{seen,kills,fastestSec}` and `saveRevision` preserved verbatim).

### E. Local Windows Integrated-GPU Gate G14 Soak Command
Open the hosted preview URL in your Windows browser (no DevTools required):
- `https://ais-dev-znuhvifwynnjocspi35sng-231704768644.us-west2.run.app/KIZUNA.html?autostart=1&boss=frost&perf=30`

Click **Enter Chamber →**, play for 30 seconds, then click **Copy Report** in the popup modal that appears automatically (target: `p95 <= 16.67 ms`).
*(Or if running a downloaded copy locally on your PC, start the server with `npm run dev` first and use `http://localhost:3000/KIZUNA.html?autostart=1&boss=frost&perf=30`.)*

### F. Real Hardware GPU Trace (`NVIDIA GeForce RTX 2070 SUPER`, `1,285` frames, `30.01s`)
- **True Bottleneck Revealed (Pass 2 is NOT slow on real GPU!):**
  - `webglPass2` GPU: **`p50 = 0.433 ms`, `p95 = 1.137 ms`** (blazing fast; SwiftShader was ~340× slower!)
  - `canvas2dPass3`: **`p50 = 0.9 ms`, `p95 = 1.8 ms`** (Hybrid Canvas2D confirmed!)
  - `cpuSim`: **`p50 = 0.2 ms`, `p95 = 0.6 ms`**
  - **Actual Over-Budget Drivers (`frameTotal p50 = 22.1 ms / p95 = 30.4 ms / max = 541.9 ms`):**
    1. `webglPass1` = `6.1 / 9.1 ms` (`679` calls: `185` Pass 1A + `494` Pass 1B including `~309` redundant shadow-map calls + `524.9 ms` D3D11 lazy shader hitch).
    2. `streamingUpload` = `2.1 / 2.6 ms` **every frame for 30s** (`maxBitmaps = 128` cap thrashed at `1.5×` DPR = `57.4 MB`, `pendingRasterJobs: 31`, `35` GC dips, `118.98 MB` peak heap).
    3. `1920×1140` (`2,188,800` px) WebGL output oversampling the exact same `213×95` glyph grid (~`1.9×` wasted WebGL→Canvas2D blit bytes).
- **Fixes Applied for Re-Test (`?autostart=1&boss=frost&perf=30`):**
  1. `renderer.shadowMap.autoUpdate = false` + dirty-gated `shadowDirty` in `webgl_ascii_shader.mjs` / `three_world_scenes.mjs` (eliminates ~309 static shadow draw calls/frame).
  2. Dirty-gated `auxDirty` Pass 1A G-buffer caching when camera/biome/entities are unchanged.
  3. One-shot `renderer.compile(scene, camera)` per scene to eliminate the `524.9 ms` Pass 1B shader compile hitch.
  4. Capped HiDPI WebGL output at `MAX_HARDWARE_OUT_PIXELS = 1,360,000` (keeps `>= 1,152,000` micro-samples and exact `213×95` glyph grid, slashes WebGL→Canvas2D blit by ~38%).
  5. Aligned `KpackStreamer` to **PSP-2000/3000 `256` bitmaps / `24 MB` LRU** (`64 MB` total game-managed cap, replacing legacy `128 / 48 MB` defaults and `KIZUNA.html`'s `96 MB` override) to eliminate `1.5×` DPR LRU thrashing while staying inside 64 MB.
  6. Added `frameActive` & `presentGap` metrics to `window.__KIZUNA_PERF_PROFILE__` so the next RTX 2070 SUPER run isolates JS/GPU work vs. compositor wait cleanly.

### G. Honest Verification Boundaries
- Container has **no `.git` directory**, so git checkpoint commits were skipped.
- Full `npm run test:all` monolith exceeded the 15-minute container RPC timeout on a prior attempt and triggered a container restart; verification after rollback uses targeted suites covering all modified modules plus `verify_38deg_projection_unity.mjs`, `compile_applet`, `lint_applet`, and live Chromium sanity capture.

### H. Wave 2 Visual Cold-Test & Readability Verification
- **Hard Automated Visual Cold-Test Gates (`scripts/verify_visual_cold_gates.mjs --surface=all`):** `overallStatus: "PASS"` (`exit 0`, saved in `pipeline/visual_qa/last_gate_report.json`):
  - `V1_NOOP_DIFF`: `91.17% >= 3.0%` PASS.
  - `V2_START_CIRCUIT_STATIC_AND_OUTLINE_POLARITY`: `edgePixelShare = 6.00% <= 15%`, `masonrySaltPepperMax = 0.00%`, `masonryBroadStaticMax = 0.00% <= 8%`, `contourMeanLumaMax <= 0.250`, `distinctGlyphsRendered = 98` PASS.
  - `V3_DIFFERENTIAL_ACTOR_OPACITY`: `frost = 0.05%`, `sev_happi = 2.39%`, `ronin = 4.14%` (all `<= 5.0%`, `translucentInkPixels = 0`) PASS.
  - `V4_FIGURE_GROUND_AND_VFX_BURIAL`: Start archway (`archwayMeanLuma = 0.1066`, `archwayEdgeDensity = 9.90%`, `contrastDelta = 0.2623 >= 0.250`) + Combat burial (`frost = 4.16%`, `sev_happi = 0.93% <= 10.0%`) PASS.
  - `V5_LAYOUT_CLIPPING_DUPLICATES_AND_FRAMING`: Studio (`0` overflow/clipped, `1` Save Note, `1` Keep Candidate) + Start Menu framing (`1440×900` & `1280×720`) PASS.
  - `V6` Adversarial 2× Crop Inspection (`Q1–Q7` all `NO_DEFECT`) + 3 Proof Artifacts visually inspected (`wave2_citadel_4stage.png`, `wave2_actor_opacity_4pass.png`, `wave2_live_combat_keyframes.png` with `0` runtime console errors).
- **Regression & Invariants:** `tests/wave2_opacity_citadel_readability.test.mjs` (`6/6 PASS`), `tests/webgl_ascii_3d_world.test.mjs` (`12/12 PASS`), `verify_38deg_projection_unity.mjs` (`9/9 PASS`, `maxErr = 0.000e+0`), protected 6 benchmark `.kpack.json` SHA-256 lock PASS.

### I. Wave 4 Scale, Sockets, Countdown Rings, Stance-Foot IK & Sandbox Parity
- **Authoritative Countdown Ring Unification (`src/game/arena_renderer.mjs`):** Unified `circle`, `ellipse`, `capsule`, `ring_arc`, `swept_multi_capsule`, and `obb` telegraph shapes onto `deriveTelegraphFromHitbox().outerRingScale` (`1.52 -> 1.00`, synced with `impactTickSync` on `activeStartFrame`, immediate `RECOVERY` clear, `reducedFlashing` steady `0.88`, and colorblind palettes).
- **Animated Socket Boundary Precision (`tests/wave2_combat_scale_socket_telegraph.test.mjs`):** Measured Frost's `BOUNDARY` directly from its real animated staff socket tip `(wx, wy)` rather than collinear `y = 0`, preserving Frost's `-10px` lateral offset as a legitimate `OUT_OF_REACH` verdict.
- **Stance-Foot IK & Fixed-60Hz Springs (`src/shared/grounded_locomotion_3d.mjs`, `src/game/combat_engine.mjs`):** Added zero-alloc `ikBlendWeight` plant/toe-off ramp (`0 -> 1 -> 0`), `swingLiftFactor` zeroing at `speed < 1e-3`, early step recovery on `180°` turns (`|yawDiff| >= 1.8`) and dash leaps (`dist > strideLength * 0.55`), `plantedFootDrift <= 0.02`, and deterministic `stepFixedSecondaryMotion` (`cloak`, `hair`, `ribbon`, `armor`, `breathPhase`) stepped inside `stepCombatFrame`.
- **Full Boss Sandbox Parity Inspector (`KIZUNA_CREATOR_SANDBOX.html`):** Added production-backed `LOADOUT, REACTIONS & PARITY` panel inside `D2 Armory` surfacing `8` Drop Skills, `36` dual-slot fusions, `8` Elemental Aura Reactions, `233` Signature Spell items, Phase 2 / NG+1 OHK / Twin Duo / Reduced-Flashing / Colorblind Mode toggles, and live `38°` 8-direction parity telemetry.
- **30-Boss Visible-Body Scale Table & Gates:** Logged all 30 measured bosses (`frost` = `139px` / `1.00x`, `BASE_BOSS_SCALE = 0.6812`) in `pipeline/ART_LEDGER_COVERAGE_MATRIX.md` §8. Verified `41/41 PASS` across Wave 2/3/4, engine, loadout, and sandbox parity suites, `verify_38deg_projection_unity.mjs` (`9/9 PASS`), `check_lean_budgets.mjs` (`ok: true`), `npm run lint`, and visual cold-test captures (`0` console errors / `0` warnings).

### J. Wave 5 GPU Profiling, Cartridge-Era Optimizations, Alias Cleanup & 5 Integrated Acceptance Tests
- **Environment:** `SWIFTSHADER_DIAGNOSTIC_ONLY` (`ANGLE / Vulkan 1.3.0 / SwiftShader`), `1440×900`, `dpr: 1`, `gpuTimerSource: ext_disjoint_timer_query_webgl2` (diagnostic only — hardware Gate G14 must be validated on local Windows GPU).
- **Exact `pixelsPerCell` Reconciliation (`src/shared/webgl_ascii_shader.mjs`):**
  - `framebufferWidth × framebufferHeight`: `1393 × 828` (`1,153,404` micro-samples, `>= 1,152,000` budget).
  - `gridCols × gridRows`: `213 × 95` (`20,235` legible glyph cells, `128` atlas & shader-selectable glyphs).
  - `pixelsPerCellX × pixelsPerCellY`: fixed telemetry from CSS `6.0094 × 8.0` -> exact framebuffer ratio **`6.5399 × 8.7158`** (raw `shaderCellSizeX/Y` retained separately).
  - Rec.709 luminance (`0.2126, 0.7152, 0.0722`) unified across GLSL, JS telemetry, and `src/engine/ascii_light_solver.mjs`.
- **Before / After Profiling Breakdown (`window.__KIZUNA_PERF_PROFILE__`, 12 frames):**
  - `rendererInfo`: `pass1aCalls = 0` (dirty-gated cache hit), `pass1bCalls = 153` (`6,298` tris), `pass2Calls = 1` (`2` tris), `geometries = 329`, `textures = 21`, `programs = 31`.
  - `frameActive`: P50 `11.9 → 12.1 ms`, P95 `16.3 → 16.5 ms`, MAX `17.7 → 16.6 ms`.
  - `frameTotal` (SwiftShader `presentGap`-bound): P50 `534.1 → 603.3 ms`, P95 `1153.5 → 1224.7 ms`, MAX `1434.0 → 1613.9 ms`.
  - `cpuSim`: P50 `0.5 → 0.5 ms`, P95 `0.9 → 1.5 ms`, MAX `6.7 → 4.4 ms`.
  - `cpuRenderSubmit`: P50 `2.1 → 2.2 ms`, P95 **`5.8 → 3.2 ms`** (`-44.8%`).
  - `webglPass1`: P50 `4.5 → 4.7 ms`, P95 **`9.8 → 8.8 ms`** (`-10.2%`).
  - `webglPass2`: P50 **`0.1 → 0.1 ms`**, P95 `0.1 → 0.2 ms`.
  - `canvas2dPass3`: P50 **`2.0 → 2.2 ms`**, P95 `2.6 → 3.2 ms` (NOT a bottleneck — Hybrid Canvas2D **KEPT**).
  - `streaming.maxObservedFlushMs`: **`6.1 → 4.5 ms`** (`-26.2%` peak spike reduction); `heap deltaMB`: **`0.00 MB`** (`98.23 MB`, `gcDipCount: 0`).
- **A/B Optimization Log:**
  - `DMA maxUploadsPerFrame=2 + 65% early-stop` (`src/game/kpack_streamer.mjs`) — **KEPT** (cut `maxObservedFlushMs` from `6.1 ms` to `4.5 ms`).
  - `Zero-GC drop orbiter slot lookup` (`src/game/arena_renderer.mjs:2815`) — **KEPT** (removed last `.filter(Boolean)` hot-loop array alloc).
  - `pixelsPerCellX/Y telemetry fix` (`src/shared/webgl_ascii_shader.mjs`) — **KEPT** (exact `6.5399 × 8.7158`).
  - `tMaterialLut` 32×15 DataTexture & 14 `THREE.InstancedMesh` static layers — **KEPT** (already active; `153` total Pass 1 calls).
  - `Hybrid Canvas2D vs Unified WebGL Pass 3 rewrite` — **DEFERRED / KEPT HYBRID** (`canvas2dPass3 P50 = 2.2 ms`, zero bottleneck).
  - `KIZUNA_Complete_Edition.html` alias edit — **REVERTED** (protected by SHA-256 `CMP22_LOCK_DRIFT`).
- **Canonical Alias Cleanup:** Updated remaining player-facing male `Sev -> Happi` labels in `KIZUNA_COLD_REVIEW.html` and routed `src/forge/sandbox_calibration_overlay.mjs` through `getHeroDisplayName()`; preserved internal IDs (`sev`, `sevf`, `sister_jamina`), `SevF` pending naming review, and SHA-256 locked archive. Legacy `sev`/`jamina` save migration verified with zero `saveRevision` drift (`tests/wave5_perf_aliases_and_legacy_saves.test.mjs` `4/4 PASS`).
- **5 Integrated Acceptance Test Videos (`.aistudio/artifacts/computer_use/`, `1440×900`, `0` console errors / `0` warnings):**
  1. `wave5_test1_happi_movement.webm` (+ `.png`): **PASS** — Solid opaque Happi silhouette, grounded shadow, zero skating/bleed-through.
  2. `wave5_test2_ronin_attack.webm` (+ `.png`): **PASS** — Crisp raised-blade Ronin telegraph ring, twin sentinel mobs, live hit number (`11`).
  3. `wave5_test3_frost_and_test5_hud.webm` (+ `wave5_test3_frost_hud.png`): **PASS** — `(1)–(5)` unified contracting countdown rings, crystalline burst shards, live `-21` contact sync.
  4. `wave5_test4_citadel_env.webm` (+ `.png`): **PASS** — Moonlit dark-ink Citadel archway, columns, stairs, living foliage, `"find Sahra beyond the mirror."`, zero white maze noise.
  5. `wave5_test3_frost_and_test5_hud.webm` (+ `wave5_test3_frost_hud.png`): **PASS** — Uncluttered KIZUNA HUD, segmented `FROST TITAN` bar, 6-channel skill strip (`DASH`, `SIGNATURE`, `POTION`, `WEAPON`, `DROP A/B`), and `W1` minimap.
- **Verification Gates:** `npm run lint` PASS, `verify_38deg_projection_unity.mjs` `9/9 PASS`, `check_lean_budgets.mjs` `ok: true` (`0` warnings, `0` failures), `54/54 PASS` across 9 suites (`ZERO_COLOR_UNDEFINED_WARNINGS`).

### K. P0 Start Screen Shader & Framing Fix (Circuit-Board Static Eliminated)
- **Active Path Confirmed (`MODE: CANDIDATE`, `KIZUNA.html`, `1440×900`):** `src/shared/webgl_ascii_shader.mjs :: ASCII_POST_FRAGMENT_SHADER` (`240×113` grid, `6.00×7.96` px/cell, `uAtlasRows = 8`, `uEdgeStart = 12`, `uDebugTier = 0`).
- **Root Causes Fixed:**
  1. **Silhouette & Static (`src/shared/webgl_ascii_shader.mjs`):** Removed `isMatSil` material-boundary wireframe noise and double-wide 4-neighbor Laplacian edges; switched Tier 1 to single-sided outer depth discontinuity (`dSilPos > uEdgeThreshold * 2.15`) in solid dark navy ink (`mix(substrateCol * 0.14, vec3(0.02, 0.03, 0.05), 0.85)`); raised Tier 2 normal crease threshold (`normalCurvature > 0.94`) with restrained tonal ink; eliminated per-cell `localDetail` speckle burst and harmonized interior cell bg/fg (`0.60/0.84` shadow, `0.78/1.12` lit); added `4×4` Bayer/sparse ASCII sky & moon dither; calmed `1`-cell bevel fringe beside dark sky silhouettes; added `getActiveUniforms()` telemetry helper.
  2. **Archway, Moonbeam, Stairs & Lighting (`src/shared/world_scene_modular_kit.mjs`, `src/shared/three_world_scenes.mjs`):** Deepened `PORTAL_FRAG` recess (`deepInterior = vec3(0.002, 0.004, 0.010)`), darkened stair risers (`0x1e2430`), shifted diagonal moonbeams off Happi's doorway (`opacity 0.075 → 0.042`), softened `rearRim` (`0.92 → 0.36`).
  3. **Framing & Zero-Drift Hero Projection (`src/shared/three_world_scenes.mjs`, `src/game/title_citadel_scene.mjs`, `KIZUNA.html`):** Fixed `update()` overwriting `cam.position.x = 0`; offset Start Screen camera (`camOffsetX = -2.60`, `z = 14.95`) when UI is visible so Citadel & Happi center cleanly right of the `KIZUNA` menu card; exported projected 3D portal threshold anchor (`globalThis.__KIZUNA_TITLE_ANCHORS__.hero`) so Happi locks dead-center (`u = 0.586, v = 0.631` menu open; centered with `menuDimWidth = 0.0` when `Hide UI` is ON).
- **Before vs. After Metrics (`1440×900`, `MODE: CANDIDATE`):**
  - `darkInkPct` (foreground non-sky): **`22.52% → 5.64%`** (`-75%` black outline/block static).
  - `avgFgLuma`: **`0.221 → 0.302`**.
  - `distinctGlyphsRendered`: **`102 → 91`** (cleaner tonal grouping across calm stone & foliage).
  - Uniforms after: `uEdgeThreshold = 0.18`, `uDepthEdgeWeight = 20`, `uContrast = 0.90`, `uSaturation = 1.15`, `uExposure = 1.16`, `uAmbientFloor = 0.08`, `uMenuDimWidth = 0.19` (`0.0` when `Hide UI` ON).
- **Visual Captures Inspected (`.aistudio/artifacts/computer_use/`, `0` console errors):** `p0_after_start_menu.png`, `p0_after_start_clean.png`, `p0_crop_happi_archway.png`, `p0_crop_roof_stonework.png`, `p0_crop_stairs.png`.

### L. P0 Visual Cold-Test Gate Repair, Sky-Edge Sub-Sample Guard & Standalone Boot Fix
- **Shader Sky-Edge 2×2 Sub-Sample Bleed Guard (`src/shared/webgl_ascii_shader.mjs :: ASCII_POST_FRAGMENT_SHADER`):**
  - **Root Cause:** The post-pass previously averaged `2×2` sub-cells (`c00..c11`) before classifying sky (`centerDepth` / `tMatAux`), allowing lit roof/eave geometry at mesh borders to bleed cyan-white sub-samples into adjacent sky cells (`roof.contourMeanLuma = 0.3105`).
  - **Fix:** Classified `centerDepth` and `tMatAux` (`isAuxSky`) prior to the `2×2` box filter; any sky/deep-void cell (`isAuxSky || centerDepth >= 0.990`) rejects off-center foreground sub-samples (`a.a > 0.004 && a.r < 0.90`) by falling back to `cCenter`. Added non-emissive architectural highlight shoulder rolloff (`archLum > 0.40 -> 0.40 + (archLum - 0.40) * 0.38`) and extended `nearContour` rim calming beside `normalCurvature > 0.65` structural creases (`bLum > 0.30`).
- **Citadel Roof, Bronze Trim & Rose-Window Material Calibration (`src/shared/three_world_scenes.mjs`):**
  - Deepened moonlit celadon roof (`0x566c67`, `envMapIntensity = 0.42`), mossy ridge (`0x455a51`), hammered bronze (`0x82572e`), verdigris (`0x2f695b`), and pale blossoms so moonlight stays grounded without neon/white edge bloom.
  - Replaced glossy PBR `roughnessMap` on `stainedGlassMats` (`roseGrp`) with matte dark jewel panes (`roughness: 0.90`, `metalness: 0.02`, `roughnessMap = null`, `emissiveIntensity = 0.04`, `envMapIntensity = 0.18`) and swapped `roseStoneSurround` to `warmCliffMat`, eliminating untinted white GGX specular glare next to black iron bezels; lowered `heroLight` intensity `8.6 -> 5.6` (`range: 10`).
- **Title Portal Recess & Gate ROI Precision (`src/game/title_citadel_scene.mjs`, `scripts/verify_visual_cold_gates.mjs`):**
  - Kept decorative `DUST_GLYPHS` outside Happi's central doorway recess (`[0.42W..0.58W] × [0.41H..0.66H]`) so no stray confetti pixels clutter the obsidian background.
  - Separated `happiExcludeRoi` (`[0.464W..0.536W, 0.495H..0.650H]`) from `happiRoi` (`[0.483W..0.517W, 0.515H..0.645H]`) inside `evaluateGateV4Archway` so Happi's raised hat, shoulders, arm, and katana are excluded from the doorway stone noise check while measuring tight hero contrast.
- **Clean Standalone Production Packaging (`server.js`, `scripts/build_release.mjs`):**
  - Replaced the static top-level import of `./src/forge/studio_review_notes_sync.mjs` in `server.js` with a lazy dev-gated `getStudioReviewNotesSyncModule()` loader (preserving `403 DEV_TOOLS_DISABLED_IN_PRODUCTION` / `503 FORGE_TOOLS_STRIPPED`), and added `src/server/path_and_atomic_io.mjs` to `rootFiles` in `scripts/build_release.mjs --standalone`.
- **Verified Post-Fix Gate Outputs:**
  - `node scripts/verify_visual_cold_gates.mjs --surface=all` -> **`overallStatus: "PASS"` (`exit 0`)**:
    - `V2`: `edgePixelShare = 4.38%` (`distinctGlyphsRendered = 89`), `masonrySaltPepperMax = 0`, `roof.contourMeanLuma = 0.2033` (`brightContourShare = 0`), `silhouetteBand.contourMeanLuma = 0.2356 <= 0.250`.
    - `V3`: Interior bleed `frost = 0.05%`, `sev_happi = 2.39%`, `ronin = 4.14%` (`translucentInkPixels = 0`).
    - `V4`: `archwayMeanLuma = 0.0590`, `archwayEdgeDensity = 1.64%`, `happiMeanLuma = 0.3762`, `contrastDelta = 0.3172`; `combat_vfx_burial` `frost = 3.63%`, `sev_happi = 0.93%`.
    - `V5`: `0` horizontal overflow, `0` clipped controls, clean Start Menu framing at `1440×900` and `1280×720`.
  - `npm run build:standalone` -> **`cleanRoomOk: true` (`exit 0`)**: `279` files (`757.71 MB`), `9/9` protected SHA-256 locks passing, `standaloneBoot.ok: true` (`/play` `200`, `/forge` `403`, `/sandbox` `403`, `/api/pack-manifest` `200`, empty `stderr`).

### M. PSP-2000 / PSP-3000 64 MB Memory Budget Revision & 6-Scenario Live Profile
- **Contract (`src/game/contracts.mjs :: PSP_MEMORY_BUDGET_BYTES`, exact `64 MiB` = `67,108,864` B):**
  - `KPACK & Opaque Underlay LRU`: `24 MB` (`maxBitmaps = 256`, `maxBossPacks = 3` in-game / `2` constructor default)
  - `3D Geometry, Rigs & Animation`: `12 MB` · `Audio & SFX`: `10 MB` · `Sim SoA & Combat State`: `6 MB` (`512` proj [256/256], `400` particles, `128` hitboxes, `64` float texts) · `UI, 233-Item Catalog & Registries`: `4 MB` · `Streaming Scratchpad`: `8 MB`
- **Separated Diagnostic Categories (never added into 64 MB total):** JS Heap (`performance.memory`), Est. GPU VRAM (`getGpuMemoryEstimate()` = `renderer.info.memory` + tracked `width*height*bpp`), Forge Editor RAM, `public/assets/aistudio/` dev videos & `1,200 MB` workspace disk budget, and standalone package size (`scripts/check_lean_budgets.mjs`).
- **Audited Limits Updated:**
  - `scripts/check_lean_budgets.mjs:38` — `maxRuntimeCodeMB: 32.0` N64 cartridge comment → PSP-2000/3000 `64 MB` runtime / `24 MB` LRU contract gate added.
  - `src/game/kpack_streamer.mjs:1256` — `128 bmp / 48 MB` → `256 bmp / 24 MB` (`maxBossPacks` default kept at `2`) + `getMemoryBreakdown()`.
  - `KIZUNA.html:2118` — `256 bmp / 3 bp / 96 MB` → `PSP_MEMORY_BUDGET_BYTES` (`256 bmp / 3 bp / 24 MB`) + `window.__KIZUNA_MEMORY_PROFILE__`.
  - `KIZUNA.html:6970-6975` — profiler fallbacks `128 / 48 MB` → `256 / 24 MB`.
  - `src/game/hydrogen_contracts.mjs:65-67` — `128 / 48 MB` → `256 / 24 MB` + `MAX_GAME_MANAGED_BYTES: 64 MB`.
  - `src/game/engine_profiler_insights.mjs:82-84` — `128 / 48 MB` → `256 / 24 MB`.
- **6-Scenario Live Profile (`1440×900`, `SWIFTSHADER_DIAGNOSTIC_ONLY`, `0` console errors):**

| Scenario | Game-Managed MB | KPACK LRU MB | JS Heap MB (diag) | Est. GPU MB | Draw Calls | P50 / P95 / P99 ms | Under 64 MB? |
|---|---:|---:|---:|---:|---:|---:|---|
| 1. Title Screen (Citadel) | `9.22` | `4.99` (11 bmp, 1 bp) | `117.30` | `36.23` | `2,472` | `130.7 / 5502.7 / 5502.7` | YES |
| 2. Normal Combat (Frost + Mobs + Happi) | `9.38` | `5.08` (12 bmp, 1 bp) | `77.63` | `16.87` | `305` | `27.8 / 63.8 / 63.8` (`active 18.3`) | YES |
| 3. Dense Projectiles (NG+ OHK Frost) | `9.39` | `5.08` (12 bmp, 1 bp) | `77.63` | `16.87` | `154` | `935.1 / 1060.3 / 1060.3` (`active 12.2`) | YES |
| 4. Heavy Boss (Wave 31 Twin Finale: Pip & Pop) | `11.70` | `5.89` (14 bmp, 2 bp) | `77.63` | `18.96` | `174` | `251.2 / 881.1 / 881.1` (`active 13.8`) | YES |
| 5. Opening / Citadel Cinematic | `10.12` | `5.70` (12 bmp, 1 bp) | `110.63` | `16.87` | `0` (Canvas2D) | `18.6 / 2724.3 / 2724.3` | YES |
| 6. Asset Streaming Transition (`ronin→conductor→sugarplum→frost`) | `12.43` (pk `13.40`) | `5.36` (pk `6.22`, **3 bp cap**) | `77.63` | `19.21` | `305` | `939.3 / 1097.0 / 1097.0` (`active 12.3`) | YES |

- **Fidelity Confirmed:** `1,153,404` combat / `1,296,000` title micro-samples (`>= 1,152,000`), `128/128` authorized glyphs, `512` partitioned SoA projectile pool, `0` unbounded growth across 4 boss swaps.

*Keep this report synced whenever an API route, combat formula, shader constant, or pool cap changes.*
