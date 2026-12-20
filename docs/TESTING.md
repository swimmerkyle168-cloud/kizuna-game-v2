# Testing KIZUNA

## Verification Layers

| Layer | Command / Artifact | What It Verifies |
| --- | --- | --- |
| Unit & Contract Tests | `npm run test:all` (`node --test tests/*.test.mjs`) | 48 suites covering combat, spatial envelopes, animation FSM, audio, loot, save v3, cloud save schema alignment, profiler/insights, and release locks |
| Architecture & Boundary Schemas | `node --test tests/architecture_boundaries_and_schemas.test.mjs` | All 14 boundary schemas + dependency-direction enforcement + zero legacy `kizuna-2-handoff` imports |
| Protected SHA-256 Locks | `node --test tests/protected_baseline_lock.test.mjs` | 6 benchmark boss packs, `KIZUNA_Complete_Edition.html`, `KIZUNA_CREATOR_SANDBOX.html`, `kizuna_items_db_233.mjs` |
| Static Syntax & Build | `npm run build` / `npm run lint` | `node --check` on `server.js`, `sandbox/drive-sync.js`, `scripts/run-handoff.mjs`, `src/game/*.mjs`, `src/forge/*.mjs` |
| Firestore Rules Syntax | `npx eslint firestore.rules` | Firebase security rules ESLint plugin (PASS) |
| Firestore Emulator (External) | `npm run test:firestore:emulator` | **Unavailable in container** (Java/JVM not installed); run on a machine with JDK + Firebase CLI |
| Browser Cold Tests | `scripts/tools/run_playwright_bounded.mjs` | Headless Chromium verification (`docs/PLAYER_100RUN_QC_REPORT.md`, 100/100 PASS) |
| LAN Loopback Soak | `docs/LAN_VERIFICATION_REPORT.md` | 621-tick 4-player WebSocket soak, reconnect token resync, 0/360 hash mismatches |
| Clean-Room Release | `npm run build:release` | Builds standalone `dist/`, gzip sidecars, and verifies 3/3 protected locks |

## Known Coverage Limits (Honest Baseline)

- Automated browser tests run in **headless Chromium (CPU software Skia)** — NOT on hardware GPUs.
- LAN multiplayer is verified on **loopback (`127.0.0.1`)** — NOT across physical Wi-Fi/Ethernet machines.
- Zero **real human playtest sessions** have been recorded yet (`docs/HUMAN_EXPERIENCE_PREMORTEM_100RUN.md` uses measured telemetry + hypothetical personas clearly separated).
