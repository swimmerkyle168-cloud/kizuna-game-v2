# HYDROGEN Hand-Off — KIZUNA Presentation, Cloud Security & First 10 Minutes Plan

## 1. Completed Milestones Ready for Review
- **Firebase Cloud Backup Release Gate (Staged Locally — NOT Deployed)**:
  - `firestore.rules` enforces strict owner + `email_verified` access on `/users/{userId}/saves/primary`, `allow list: if false;`, nested `settings`/`stats`/`secrets`/`activeRun` key allowlists, monotonic `saveRevision >= existing().saveRevision`, and anti-privilege-escalation rejection of admin/role/other-UID mutations.
  - `src/game/save_codex.mjs` & `src/game/cloud_save.mjs` add monotonic `saveRevision`, automatic `KIZUNA_RECOVERY_SNAPSHOT_V2` capture before cloud restores, catalog/star/secret repair validation, and a confirmation modal in `KIZUNA.html` whenever local and cloud saves diverge.
  - **Deployment Gate**: `firestore.rules` was intentionally NOT deployed to Firebase; deploy only after explicit creator sign-off and running `npm run test:firestore:emulator` in an environment with JDK 11+ installed.
- **60 FPS Clean Sweep & Presentation Architecture**:
  - `src/game/arena_renderer.mjs` caches static floor geometry offscreen per biome/NG tier and eliminates `ctx.shadowBlur` stalls in the 60 Hz loop.
  - `src/game/cinematics_tutorial.mjs` owns the brief skippable 3-beat Citadel Opening (`600f`), play-through-action Wave 1 tutorial (`move` -> `dash_graze` -> `attack_loot`), and Wave 2 Frost kinetic ice-shelf entrance + shatter defeat beat.

## 2. Preserved Protected Assets
Zero bytes modified on `KIZUNA_Complete_Edition.html`, `KIZUNA_CREATOR_SANDBOX.html`, `frost_full_body_ascii_golden_v1.json`, `kizuna_items_db_233.mjs`, `src/forge/*`, `item_art_engine.mjs`, `artifact_inspector.mjs`, and `combat_engine.mjs` hitboxes/damage math.
