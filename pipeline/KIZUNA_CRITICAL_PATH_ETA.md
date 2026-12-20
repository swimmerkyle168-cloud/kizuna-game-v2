# KIZUNA — Critical Path & Milestone ETA Schedule

- **Date:** 2026-12-20
- **Current Milestone Reached:** `CREATOR_COLD_TEST_CANDIDATE` (Software, Art, Parity, Security & Tests **100% GREEN**)

---

## 1. Milestone Timeline Overview

| Milestone | Scope | Automated Status | External Owner | Critical Path ETA |
|---|---|---|---|---|
| **M1 — Creator Cold-Test Milestone** | Canon `Happi`/`Sahra`, Title/Opening art, `210/210` parity, `238/238` tests, hardened LAN/Cloud | **COMPLETE (`0` software blockers)** | Creator | **Ready Now (Today)** |
| **M2 — Creator Design Decisions** | `SevF` canonical name, `Storm Sovereign` move sheet, Wave 2 hero & Wobble cape review | Pending Creator input | Creator | `~0.5–1.0` creator review day |
| **M3 — Hardware & Emulator Validation** | Runbooks A–F (30m weak-iGPU soak, 2-PC LAN soak, JDK Firestore emulator, 5–10 playtests) | Scaffolds/runbooks ready | QA + Engineering | `~1.5–2.0` external lab days |
| **M4 — Steam Early Access ($3.00)** | Partner AppID swap (`480 -> Assigned`), Electron signing, SteamPipe VDF depot & 1080p capsules | Blueprint & runbook ready | Creator + Release Eng | `~1.0` packaging day post-M3 |
| **M5 — Mobile / PWA Release Phase** | Touch thumbstick + Dash overlay, SW offline cache, iOS/Android safe-area device QA | Spec & manifest ready | Mobile / UI Eng | `~2.0` mobile QA days |

---

## 2. Atomic Next-Action Task Breakdown (Flash-Lite 3.5 Actionable Tasks)

| ID | Priority | Task | Owner | Depends On | Est. Time | Rollback Plan |
|---|---|---|---|---|---|---|
| `EXT-01` | `P0` | Creator executes full Cold Playtest (`Title -> Saves -> 4-Beat Opening -> Char Create -> Level 1..31 -> Shop -> Ending`) and exports any Bug Reports | Creator | `M1` | `1.5h` | Tag `kizuna-aaa-complete-cold-test` |
| `EXT-02` | `P0` | Decide canonical `SevF` display name & update `CANONICAL_NAMES.SEVF_DISPLAY` / `SEVF_TITLE` inside `src/game/canonical_names.mjs` | Creator | `EXT-01` | `0.25h` | `git checkout -- src/game/canonical_names.mjs` |
| `EXT-03` | `P0` | Supply `Storm Sovereign` move sheet or approve Early Access exclusion (`maxPerRun: 0`) | Creator | `EXT-01` | `1.0h` | Keep `stormpeak_tbd.maxPerRun = 0` |
| `EXT-04` | `P1` | Execute Runbook B (`30-min` physical weak-iGPU soak) & Runbook C (`2-PC` Wi-Fi LAN soak) logging raw telemetry to `pipeline/evidence/` | QA Lead | `M1` | `2.0h` | Re-tune cache budget in `kpack_streamer.mjs` |
| `EXT-05` | `P1` | Execute Runbook D (`npm run test:firestore:emulator` — 16 cases) on JDK workstation | Backend Eng | `M1` | `0.5h` | Revert `firestore.rules` via backup |
| `EXT-06` | `P1` | Replace placeholder `480` in `release/steam_electron_blueprint.json` with Partner AppID, wrap via Electron + `steamworks.js`, sign Windows/macOS builds | Release Eng | `EXT-02..05` | `4.0h` | Keep `electron_config_blueprint.json` dev build |
| `EXT-07` | `P2` | Implement touch thumbstick/Dash overlay per `docs/MOBILE_TOUCH_AND_PWA_SPEC.md` and run physical iOS/Android test | Mobile Eng | `M4` | `8.0h` | Disable mobile touch CSS overlay class |
