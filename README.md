# KIZUNA — Complete Edition

HTML5 2.5D action boss-rush game (30 canonical bosses, 31 Citadel waves + 3 secret levels + NG+), paired with local developer studio tools (Boss Sandbox, Character Forge, and Cold Review).

## Quick Start

```bash
npm install
npm run dev
```

| Route | Purpose | Access |
| --- | --- | --- |
| `http://localhost:3000/` or `/KIZUNA.html` | Live playable game (`KIZUNA.html`) | Public |
| `http://localhost:3000/KIZUNA.html?dev=1` | Live game with Developer Tools menu | Dev / `KIZUNA_ALLOW_DEV_TOOLS=1` |
| `http://localhost:3000/KIZUNA.html?autostart=1` | Skip title screen directly into Wave 1 | Dev / Player |
| `http://localhost:3000/KIZUNA_CREATOR_SANDBOX.html` | 2.5D Boss Arena & Calibration Sandbox (SHA-256 locked) | Dev |
| `http://localhost:3000/KIZUNA_CHARACTER_FORGE.html` | 3D/ASCII Character & Item Forge | Dev |
| `http://localhost:3000/KIZUNA_COLD_REVIEW.html` | Decision Deck & Parity Cold Review | Dev |

The server entry point is `server.js` (Express + `ws` LAN hub at `/ws/lan`). Production mode blocks studio tools and write routes with HTTP `403`.

## Common Commands

```bash
npm run test:all         # Run all Node unit, parity, boundary, and security tests (48 suites)
npm run build            # Syntax-check server.js, src/game/*.mjs, src/forge/*.mjs
npm run lint             # Same syntax validation used in CI
npm run build:release    # Clean-room dist/ packager + gzip sidecars + protected SHA-256 check
npm run test:firestore:emulator  # Requires local Java/JVM + Firebase CLI (absent in container)
```

## Runtime Controls & Debugging

- `WASD` / Arrows: Move · `Space`: Dash · `J` / Click: Primary · `K`: Signature · `I`: Inventory · `Escape`: Pause / Back
- `F3`: Toggle unified Frame Profiler & Animation Insights HUD (default OFF)
- `H`: Toggle spatial hitbox/telegraph hulls (when dev mode is active)

## Repository Map

- `KIZUNA.html` — Active live game entry point (`KIZUNA_Complete_Edition.html` is a SHA-256 locked archival baseline)
- `src/engine/` — Pure engine primitives (clock, RNG, frame profiler, contracts; 4 modules, 1,508 LOC)
- `src/shared/` — Runtime-shared databases, boundary schemas, and 3D/2D adapters (10 modules, 29,480 LOC)
- `src/game/` — Gameplay, combat, animation, rendering, AI director, saves, audio, LAN (34 modules, 30,400 LOC)
- `src/forge/` — Developer Sandbox overlay and Forge authoring modules (6 modules, 5,051 LOC)
- `models/pack/` — 32 packed `KIZUNA_KPACK_RLE_V1` binary-text sprite packs (`351.9 MB` + `pack_manifest.json`)
- `pipeline/` — Machine-readable parity audits, protected locks, completion worklist, and release reports
- `docs/` — Canonical developer docs, performance soak, LAN verification, and 100-run QC reports
- `tests/` — Automated unit, integration, boundary-schema, security, and release checks

## Documentation

- [Architecture](docs/ARCHITECTURE.md) · [Contributing](docs/CONTRIBUTING.md) · [Content Pipeline](docs/CONTENT_PIPELINE.md)
- [Schemas](docs/SCHEMAS.md) · [Debugging](docs/DEBUGGING.md) · [Testing](docs/TESTING.md) · [Performance](docs/PERFORMANCE.md)
- Completion & ETA Reports: `pipeline/KIZUNA_FULL_COMPLETION_AUDIT.md`, `pipeline/KIZUNA_RELEASE_ETA.md`, `pipeline/KIZUNA_CHAT_REQUIREMENTS_TRACEABILITY.md`, `pipeline/KIZUNA_ENGINE_TRANSFER_MATRIX.md`, `pipeline/KIZUNA_FULL_RELEASE_PREMORTEM.md`, `pipeline/KIZUNA_REMAINING_WORK.md`

## Source Control Note

This workspace currently has no `.git` history (`NO_GIT_REPO`). Protected baselines are enforced via SHA-256 locks in `pipeline/approved_protected_locks.json`, `pipeline/approved_boss_baselines.json`, and `tests/protected_baseline_lock.test.mjs`. Initialize a git repository and commit a baseline before performing destructive cleanups or external publishing.
