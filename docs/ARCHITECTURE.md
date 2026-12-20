# KIZUNA Architecture

KIZUNA uses stable `src/game/` paths with strict logical domain boundaries enforced by `tests/architecture_boundaries_and_schemas.test.mjs`.

## High-Level Data Flow

```text
  models/pack/*.kpack.json + pack_manifest.json
                    |
                    v
         +---------------------+       +---------------------------+
         |  src/shared/        |       |  src/engine/              |
         |  boundary_schemas   |       |  clock, RNG, profiler,    |
         |  items_db_233       |       |  lean_primitives          |
         +---------------------+       +---------------------------+
                    |                              |
                    +--------------+---------------+
                                   v
         +-------------------------------------------------+
         |  src/game/ (Production Runtime, 34 modules)     |
         |  Scale/Spatial -> Combat -> Universal Anim ->   |
         |  Boss Director -> Arena Renderer / Audio / HUD  |
         |  Save/Codex/Cloud Save  |  LAN Hub/Client       |
         +-------------------------------------------------+
                    |                              ^
          read-only |                              | shared contracts
                    v                              |
         +---------------------+       +---------------------------+
         |  KIZUNA.html        |       |  src/forge/ (Dev Tools)   |
         |  Player Entry Point |       |  Sandbox Overlay (CMP-22) |
         +---------------------+       +---------------------------+
```

## Subsystem Ownership

| Layer | Directory / Key Files | Responsibility | Must NOT Import |
| --- | --- | --- | --- |
| Core Primitives | `src/engine/` (`anvil2d_core.mjs`, `lean_primitives.mjs`, `anvil2d_contracts.mjs`) | Seeded RNG, fixed-step clock, frame profiler, spatial grid/pool primitives | `arena_renderer`, `src/forge/`, `kizuna-2-handoff/` |
| Shared Contracts | `src/shared/` (`boundary_schemas.mjs`, `kizuna_items_db_233.mjs`, `kizuna_canonical_boss_adapter.mjs`) | Boundary validation (14 schemas), canonical 233-item DB, boss/rig adapters | `src/forge/`, `kizuna-2-handoff/` |
| Scale & Spatial | `src/game/scale_projection_contract.mjs`, `src/game/attack_spatial_contract.mjs` | `1 WU = 64 px`, 2.5D `heightZ` elevation bands, authoritative swept weapon envelopes | `src/forge/` |
| Combat Simulation | `src/game/combat_engine.mjs`, `src/game/player_projectiles_and_skills.mjs`, `src/game/loot_economy.mjs` | 60 Hz deterministic sim, pooled projectiles, finite validation, loot & Gem Vendor | `src/forge/`, DOM layout |
| Animation & Motion | `src/game/universal_animation_controller.mjs`, `src/game/hero_avatar_rig.mjs` | Immutable clip data registry, FSM playback tree, visual-only micro-freeze hitstop, spring math | Simulation pause side-effects |
| AI & Progression | `src/game/boss_director.mjs`, `src/game/boss_attack_catalog.mjs`, `src/game/contracts.mjs` | 30-boss / 210-slot timeline dispatch, 31-wave schedule, Pip/Pop coordinator, Hollow Warden trigger | `src/forge/` |
| Rendering & Streaming | `src/game/arena_renderer.mjs`, `src/game/kpack_streamer.mjs`, `src/game/item_art_engine.mjs` | Pure Canvas2D ASCII rendering, `48 MB / 128` LRU bitmap cache, RLE streaming, ASCII spring trails | `ctx.filter`, `shadowBlur`, per-frame gradients |
| Observability | `src/game/engine_profiler_insights.mjs` | 120-frame typed ring buffer (p50/p95/p99), bottleneck detection, 64-entry Animation Insights trace | Heap churn inside hot loop |
| Audio & Narrative | `src/game/audio_engine.mjs`, `src/game/dacerd_story.mjs`, `src/game/cinematics_tutorial.mjs` | 30 boss motifs, 39 foley events, cancellable WebAudio bus, Dacerd/milestone dialogue | `setTimeout` SFX leaks |
| Persistence | `src/game/save_codex.mjs`, `src/game/cloud_save.mjs`, `firestore.rules` | `v1/v2->v3` migration, `runSecrets` vs account codex split, Firestore schema alignment | Unvalidated client writes |
| Multiplayer (LAN) | `src/game/lan_multiplayer_server.mjs`, `src/game/lan_coop_client.mjs`, `src/game/coop_session_manager.mjs` | Host-authoritative WebSocket `/ws/lan`, delta snapshots, reconnect tokens, canonical boss/spatial reuse | Divergent combat math |
| Developer Tools | `src/forge/sandbox_calibration_overlay.mjs`, `KIZUNA_CREATOR_SANDBOX.html`, `KIZUNA_CHARACTER_FORGE.html`, `KIZUNA_COLD_REVIEW.html` | Calibration overlay, Animation Insights strip, authoring tools, parity review deck | Shipping inside player `dist/` |

## Largest Modules (Monolith Watchlist)

| Module | LOC | Notes |
| --- | ---: | --- |
| `src/game/boss_director.mjs` | 3,660 | All 30 boss attack state machines; candidate for future per-tier split |
| `src/game/attack_spatial_contract.mjs` | 3,245 | Canonical 2.5D envelopes & boss contact descriptors |
| `src/game/item_art_engine.mjs` | 3,165 | Procedural ASCII metallurgy & Aura-OFF uniqueness engine |
| `src/game/combat_engine.mjs` | 2,334 | Fixed-timestep combat core & pooled entity simulation |
| `src/game/arena_renderer.mjs` | 2,029 | Canvas2D renderer (zero filters/shadows/gradients invariant) |
| `src/game/save_codex.mjs` | 1,858 | Save migration, codex unlocking, run/NG+ persistence |
| `src/game/kpack_streamer.mjs` | 1,606 | RLE pack decoder, LRU bitmap budget, sync raster capping |

## Protected Design Laws

1. **Single Combat Truth:** LAN host server, Sandbox overlay, and `KIZUNA.html` consume the same spatial, animation, and finite-projectile contracts.
2. **Visual-Only Hitstop:** Hitstop freezes sprite presentation only; the 60 Hz simulation clock, timers, projectiles, and LAN ticks never pause.
3. **Byte-Locked Baselines:** `KIZUNA_CREATOR_SANDBOX.html`, `KIZUNA_Complete_Edition.html`, `src/shared/kizuna_items_db_233.mjs`, Wave 1 Valkyrie wing frames, and 6 benchmark boss `.kpack.json` files are SHA-256 locked.
