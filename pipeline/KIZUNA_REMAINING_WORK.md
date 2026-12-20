# KIZUNA Complete Edition — Remaining Work & Gates

**Date:** 2026-12-20  
Mapped strictly to existing `CMP-01..25` tasks (zero duplicate master plans).

---

## 1. Held / Creator-Blocked Items

| Item | CMP | Current State | Action Needed |
| --- | --- | --- | --- |
| **Storm Sovereign (`EXCEL_SLOT_TBD`)** | CMP-14 | **HELD** (22 Excel-TBD refs flagged) | Creator supplies canonical boss design & slot or formally excludes for v1.0 |
| **`CG-05` Final Gold Sign-Off** | CMP-21 | **PENDING** | Sign off only after external playtest, iGPU soak, and Creator visual/audio approvals |

---

## 2. External Verification Required (Cannot Run Inside Container)

| Check | CMP | Why External | Acceptance Criteria |
| --- | --- | --- | --- |
| **5–10 Real Human Playtests** | CMP-25 | No humans in container | Combat feel, clarity, difficulty curve, shop pacing, FTUE comprehension logged |
| **15-min Integrated-GPU 60 FPS Soak** | CMP-18 | Headless software Skia only | `F3` HUD p95 `<= 16.6 ms`, heap growth `< 15 MB`, Wave 1–34 incl. Pip & Pop |
| **Physical 2-Machine Wi-Fi/LAN Test** | CMP-17 | Loopback-only sockets | Reconnect, jitter tolerance, 0 desyncs over real home Wi-Fi/Ethernet |
| **JDK Firestore Emulator 16-Case Run** | CMP-02 | Java runtime absent (`eslint` + `DeployRules` already done) | `npm run test:firestore:emulator` returns 16/16 PASS |
| **Cross-Browser (Firefox / Safari) & Gamepad** | CMP-16/25 | Headless Chromium only | Clean ASCII metrics, zero focus traps with physical controller |
| **CDN Compression Headers (`dist/`)** | CMP-20 | Hosting target external | Verify `.gz`/brotli serving + lazy caching for `351.9 MB` pack set |

---

## 3. Creator Visual / Audio / Narrative Sign-Off Queue

| Task | Review Focus | Artifact / Route |
| --- | --- | --- |
| **CMP-06** | Audio mix & fatigue across 30 boss motifs | `KIZUNA.html` / `src/game/audio_engine.mjs` |
| **CMP-07** | Dacerd / milestone dialogue tone | `src/game/dacerd_story.mjs` |
| **CMP-09** | King Wobble cape & ASCII spring trail feel | `KIZUNA_CREATOR_SANDBOX.html` (`Insights`) |
| **CMP-10** | Wave 2 Swarm / Tempest / Void silhouettes | `models/pack/core_heroes.kpack.json` |
| **CMP-11** | Aura-OFF blind recognition pass (233 items) | `KIZUNA_CHARACTER_FORGE.html` contact sheet |
| **CMP-13** | 2 tightened non-protected `P2_MEDIUM` attacks + awareness of 19 locked `RC_B` slots | `KIZUNA_COLD_REVIEW.html#combat-calibration` |

---

## 4. Engineering Hygiene Backlog (Post-Playtest / Non-Blocking for M1)

| Item | Priority | Owner / CMP | Notes |
| --- | --- | --- | --- |
| Initialize `.git` repo & tag `kizuna-pre-playtest` | P0 | CMP-20 | Workspace currently `NO_GIT_REPO` |
| Capture live Chromium hover screenshot for Inventory DnD | P1 | CMP-15 | Unit tests pass; visual confirm pending |
| Dev-mode stub/cleanup for Sandbox `/models/export/*.json` 404s | P2 | CMP-22 | Keep `KIZUNA_CREATOR_SANDBOX.html` SHA-256 locked |
| Incremental helper split of `boss_director.mjs` (3,660), `attack_spatial_contract.mjs` (3,245), `item_art_engine.mjs` (3,165) | P2 | Arch | Only after `.git` baseline + playtest freeze |
| Add one-click "Copy Seed + Replay Hash" button for playtesters | P2 | CMP-25 | Improves external bug reproducibility |
