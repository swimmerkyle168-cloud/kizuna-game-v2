# KIZUNA Engine, 3D Forge, Part Catalog & Pipeline Maturity Report

**Audit Mode:** Strictly READ-ONLY Evidence Audit (`2026-12-18`)
**Scope:** Universal Combat/Engine Services, 3D Forge Executable Parity, 530-Part Catalog, Source-to-Production Pipeline Gates, Technical Debt & Comment Policy.

---

## 1. Universal Engine Services Audit

A playable action-RPG must share one canonical physics/contact/lifecycle owner per mechanic instead of re-implementing spatial math per boss.

| Engine Service | Primary Owner (`src/game/`) | Maturity Status | Actual Code Evidence |
|---|---|---|---|
| **Entity Lifecycle** | `combat_engine.mjs`, `boss_director.mjs` | `FUNCTIONAL_NEEDS_POLISH` | Deterministic 60Hz fixed-step loop ticks players, mobs, elites, bosses, hazards, projectiles. Lacks unified entity component descriptors across player vs mobs vs bosses. |
| **Transforms & Coordinate Spaces** | `attack_spatial_contract.mjs` | `FUNCTIONAL_WITH_DEFECTS` | Defines `SPACE_KINDS_8` (`L90`) and `GROUND_ANCHOR`, but 3 unit scales (3D meters, ASCII cells, arena px) lack a single conversion helper module (`scale_projection_contract.mjs`). |
| **Collision Primitives** | `combat_engine.mjs`, `attack_spatial_contract.mjs` | `FUNCTIONAL_WITH_DEFECTS` | `pointTestCombatShape`, `evaluateHitAndGraze` (`combat_engine.mjs:139, 1444, 1680`) work cleanly, yet `evaluateWorld25DWeaponContact` (`attack_spatial_contract.mjs:815`) is bypassed by 207/210 boss slots & mobs (`boss_director.mjs:2745-2909`). |
| **Player Hurtbox & Grazing** | `combat_engine.mjs`, `contracts.mjs` | `PRODUCTION_READY` | `hurtboxRadius = 15` (`combat_engine.mjs:232`) × `HITBOX_FORGIVENESS_SCALE = 0.85` (`12.75px` core) with separate `22.2px` graze ring & CDR (`2.0s` floor). |
| **Boss/Mob Hurtboxes** | `boss_attack_catalog.mjs`, `boss_director.mjs` | `FUNCTIONAL_NEEDS_POLISH` | `Math.round(44 * meta.scale)` (`44–53px` radius) for bosses, `15/21/28px` for swat/mob/elite; decoupled cleanly from large visual sprite bounds. |
| **Swept Melee** | `attack_spatial_contract.mjs`, `combat_engine.mjs` | `PARTIALLY_IMPLEMENTED` | Wobble/Honeybear/Ronin A01 use swept envelopes; **207/210 boss slots**, mobs, and `firePlayerPrimary()` (`combat_engine.mjs:832-862`, spawns invisible short-range projectiles for Sword/Dagger/Spear/Shield) do not. |
| **Projectiles & Ownership** | `combat_engine.mjs`, `boss_attack_catalog.mjs` | `FUNCTIONAL_WITH_DEFECTS` | `OWNERSHIP_CLASSES_10` (`attack_spatial_contract.mjs:101`) classifies ownership cleanly, but 35 Forged Insect / Gatekeeper / Storm slots have empty `spriteKeys` (`[]`) causing procedural fallback circles. |
| **Target Locking** | `boss_director.mjs` | `FUNCTIONAL_NEEDS_POLISH` | `lock` tick snapshots aim angle cleanly for windup->fire lock, but non-profile slots allow aim drift on some dashes/teleports until migrated to `buildCanonicalEventTimeline`. |
| **Attack Events / Timeline** | `attack_spatial_contract.mjs`, `boss_director.mjs` | `PARTIALLY_IMPLEMENTED` | `buildCanonicalEventTimeline` (`L570`) and `evaluateAttackNotifyState` (`L631`) implemented; wired only at `boss_director.mjs:2796-2797` for profiled A01s. |
| **Damage & Status Effects** | `combat_engine.mjs` | `PRODUCTION_READY` | Consistent burn, chill, honey slow (`L474`), armor mitigation, invulnerability frames, and boss star multipliers (`contracts.mjs`). |
| **Animation & Secondary Motion** | `hero_avatar_rig.mjs`, `arena_renderer.mjs`, `src/forge/animation_timeline.mjs` | `PARTIALLY_IMPLEMENTED` | RLE multi-direction frame decoding, `computeBossFrameScaleFactor` anti-pop clamp, and Hero 8-dir socket layer Z work. `SecondarySpringSolver` is unused on prebaked boss rigs; heroes only have 3 base poses vs 8 `HERO_ANIMATION_STATES`. |
| **Rendering & Depth Sort** | `arena_renderer.mjs` | `FUNCTIONAL_NEEDS_POLISH` | Ground-anchored `feetY` actor sort (`L1043-1055`), `48 MB` bounded LRU bitmap blitter, static floor & radial stamp caches. Missing runtime heightZ elevation visual offset vs ground shadow on aerial swings. |
| **Asset Loading / Streaming** | `kpack_streamer.mjs` | `FUNCTIONAL_WITH_DEFECTS` | LRU byte budget + prefetch works well, but `core_secrets.kpack.json` returns **404** and `boss_gatekeeper` / `boss_storm` packs are missing. |
| **Persistence (Local & Cloud)** | `save_codex.mjs`, `cloud_save.mjs`, `firestore.rules` | `FUNCTIONAL_WITH_DEFECTS` | Local `save_codex` v3 & recovery snapshot v2 are solid; `firestore.rules` only validates index `[0]` of stash arrays, `server.js` write routes are unauthenticated, and emulator tests have 0 live runs. |

---

## 2. 3D Forge (`KIZUNA_CHARACTER_FORGE.html` + `src/forge/*.mjs`) Executable Maturity

Audit of actual UI wiring vs exported library functions (**26 of 53 exports** are dead-wired to `KIZUNA_CHARACTER_FORGE.html`):

| Capability | Status | Evidence |
|---|---|---|
| **Component Assembly** | `PARTIAL` | Forge loads 9 body plans and presets; `asset_registry.mjs` exports **10** helpers (`AssetRegistry`, `buildDefaultAssetRegistry`, `assembleModularWeapon`, etc.), **4/10** are unwired to Forge DOM controls. |
| **Scene Graph** | `IMPLEMENTED` | Three.js hierarchical root/limb group graph renders, orbits, and exports properly in `KIZUNA_CHARACTER_FORGE.html`. |
| **Rigging & Skin Weights** | `PARTIAL` | `rigging_skinning.mjs` exports **19** functions; **13/19** (`JOINT_LIMITS`, `computeAutoWeights`, `paintVertexBoneWeights`, `bindGeometryToSkeleton`, `blendIKFK`, etc.) have zero UI bindings in `KIZUNA_CHARACTER_FORGE.html`. |
| **Animation & Secondary Springs** | `PARTIAL` | `animation_timeline.mjs` exports **11** items; **9/11** (`SecondarySpringSolver`, `compileForgeClipToThreeClip`, `POSE_LIBRARY`, `ATTACK_STAGE_MARKERS`) are only unit-tested, never surfaced in Forge timeline controls. |
| **Materials & VFX** | `IMPLEMENTED` (`1/6` unwired) | PBR metalness/roughness, emissive, stone settings, and shader swatches execute cleanly in viewport (`materials_vfx.mjs`). |
| **Undo/Redo & Non-Destructive Edit** | `IMPLEMENTED` | Command-stack history records transforms and property edits cleanly. |
| **GLB Export & ASCII Conversion** | `PARTIAL` | GLB binary export works; `history_intent_export.mjs` exports **7** orchestrator/gate functions, **4/7** (`verifyVisualDiffGate`, `verifyClipDistinctnessGate`, multi-stage parity checks) are bypassed by the interactive UI. |
| **Final-Render Validation** | `METADATA_ONLY` | Gates exist in library modules/unit tests, not enforced before Forge saves/overwrites packs. |

---

## 3. Part Catalog Audit (`buildDefaultAssetRegistry()`, 530 Entries)

Measured directly from `src/forge/asset_registry.mjs`:
- **Inventory Counts:** **530 parts** (`character_part`: **283**, `armor_part`: **141**, `weapon_assembly`: **80**, `weapon_subcomponent`: **23**, `crystal_preset`: **3**). Note: calling `new AssetRegistry()` returns 0; catalog populates only via `buildDefaultAssetRegistry()`.
- **Stable IDs / Type / Material / Compatibility / Sockets:** Populated via modular kit builders.
- **Confirmed Metadata Gaps:**
  - **530 / 530 (`100%`)** lack explicit semantic `version` string and `owner` / `author` fields.
  - **503 / 530 (`94.9%`)** `sourceFile` paths point back into `kizuna-2-handoff/` (`src/forge/asset_registry.mjs:389-390`) instead of canonical `src/shared/` or `models/source/`.
  - **Approval Status (`draftCount = 0`):** Every catalog entry silently defaults to `'calibrated'` without tracking draft vs creator-signed state.
  - **Missing Explicit Bounds & Asset Dependencies:** `dimensions` (`width/height/depth` world-unit bounds) and explicit `.kpack` / texture `dependencies` arrays are missing on most modular subcomponents.

---

## 4. Pipeline & Approval Gates (`SOURCE -> PRODUCTION -> REGRESSION`)

| Pipeline Stage | Current Reality | Defect / Gap |
|---|---|---|
| **SOURCE -> AUTHORING** | Forge & Sandbox load `kizuna-2-handoff/` + `models/source/` | Split ownership: 503/530 source references live in `1.3 GB` archive directory (`CMP-03`). |
| **AUTHORING -> VALIDATION** | `scripts/audit_full_boss_roster_parity.mjs` + 90 Node tests | **Missing Chrome Gate**: 0 browser render diff, 0 Chromium 60 FPS, 0 Firestore Emulator run (`BLK-08`). **Brittle Tests**: 36 `readFileSync` source string greps; 1 transient parallel-test concurrency flake (`89/90`). |
| **VALIDATION -> APPROVAL** | `KIZUNA_COLD_REVIEW.html` & `pipeline/approved_boss_baselines.json` | **Stale Drift**: Dec 14–16 docs claim older `132 P0 / 45 P1` counts while live parity snapshot shows `0 P0 / 21 P1 / 1 P2`. |
| **APPROVAL -> PACKAGING** | Raw repository serving via `server.js` | **Missing Packager Gate**: `package.json` `build`/`lint` run `node --check` only; no `dist/` verification excluding `kizuna-2-handoff/` or `models/export/` (`CMP-20`). Missing `core_secrets`, `boss_gatekeeper`, `boss_storm`. |
| **PACKAGING -> PRODUCTION** | Direct HTML/ESM delivery | Unauthenticated write endpoints (`server.js:235, 307, 490`); `index.html` defaults to Forge instead of `KIZUNA.html`. |
| **PRODUCTION -> REGRESSION** | Manual inspection | No automated protected SHA-256 lock test (`CMP-01`) or clean-room `dist/` Chrome boot check. |

---

## 5. Top 10 Overengineered Areas & Cleanup Policy

1. **Duplicate Attack Range / Geometry Tables** (`KIZUNA_CREATOR_SANDBOX.html` 22,748 lines duplicating `src/game/boss_attack_catalog.mjs`).
2. **26 Unwired Forge Library Helpers** (`rigging_skinning.mjs`, `animation_timeline.mjs`, `history_intent_export.mjs` exported & unit-tested without Forge UI bindings).
3. **Two Competing `lina_*_7_attacks_contracts.json` Files** (`pipeline/lina_reverse_7_attacks_contracts.json` superseded by `lina_7_attacks_contracts.json`).
4. **Triple Legacy Server Static Mounts** (`server.js:577-620` serving both `models/` & `kizuna-2-handoff/models/`, plus `pipeline/` & `kizuna-2-handoff/pipeline/`).
5. **Dual Parallel Boss Execution Paths** (`profile`-driven `buildCanonicalEventTimeline` vs 207/210 legacy slot handlers in `boss_director.mjs`).
6. **1.3 GB `kizuna-2-handoff/` + 1.1 GB `models/export/` Left Adjacent to Runtime `src/`** (creates 2.7 GB workspace bloat and accidental runtime cross-imports).
7. **36 Self-Referential `readFileSync` Source Regex Tests** instead of runtime behavior & rendered Chrome assertions.
8. **Legacy `KIZUNA_Complete_Edition.html` (1.4 MB) Static Baseline** sitting unindexed next to root `KIZUNA.html` (preserve one tagged archive baseline; exclude from `dist/`).
9. **Stale Superseded Audit Files in `pipeline/`** (multiple Dec 14–16 parity/work-ledger snapshots disagreeing with live Dec 18 metrics).
10. **In-Memory REST/SSE Co-op Manager Without Transport Simulation** (`coop_session_manager.mjs` 64-lobby shell unhooked from UI or frame sync).

**Comment & Refactor Policy:** Keep engineering comments explaining coordinate systems (`SPACE_KINDS_8`), `HITBOX_FORGIVENESS_SCALE = 0.85`, Creator Authority locks (`protectedBenchmarks`), LRU bitmap memory budgets, and save v1->v3 compatibility. Strip obsolete narration, commented-out legacy Complete Edition blocks, and stale counts only during authorized `CMP-*` implementation phases.
