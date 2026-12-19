# HYDROGEN — KIZUNA COMPLETE EDITION MASTER COMPLETION PLAN

- **Checkpoint Type:** Read-Only Architecture & Production Completion Handoff
- **Created:** 2026-12-18T07:05:00Z
- **Authoritative Control Files:**
  - `pipeline/KIZUNA_AAA_PREMORTEM.md`
  - `pipeline/KIZUNA_AAA_RISK_REGISTER.json`
  - `pipeline/KIZUNA_PRODUCTION_READINESS_MATRIX.json`
  - `pipeline/KIZUNA_COMPLETION_WORK_BREAKDOWN.json`
  - `pipeline/KIZUNA_COMPLETION_CRITICAL_PATH.json`
  - `pipeline/KIZUNA_COMPLETION_AGENT_ASSIGNMENTS.json`
  - `pipeline/KIZUNA_RELEASE_BLOCKERS.json`

---

## 1. Anti-Drift Invariants (NON-NEGOTIABLE)

1. **DO NOT create a second combat engine.** Upgrade `src/game/combat_engine.mjs`, `src/game/boss_director.mjs`, and `src/game/attack_spatial_contract.mjs` in place.
2. **DO NOT alter or regenerate Creator-approved artwork.** Preserve exact SHA-256 hashes in `pipeline/approved_boss_baselines.json` for `ronin`, `brinebeard`, `frost`, `lina_reverse`, `vespa`, and `moonhowl`.
3. **DO NOT repeat completed baseline work (`H-01..H-06`, `WS-P0.1..WS-P3.3`).** Reuse `save_codex.mjs` v3, `cloud_save.mjs` v3, `attack_spatial_contract.mjs`, and `kpack_streamer.mjs` LRU budgeting.
4. **DO NOT bypass Single-Writer File Ownership:** Never edit `combat_engine.mjs`, `boss_director.mjs`, `attack_spatial_contract.mjs`, `arena_renderer.mjs`, `save_codex.mjs`, `KIZUNA.html`, or `server.js` concurrently across two agents.
5. **Never load all `.kpack.json` files at once in Node.** Keep scripts streaming one pack at a time to avoid container OOM.
6. **Never trust Node tests alone as shipping proof.** Gate every wave on real Playwright Chromium verification and Creator cold-review gates `CG-01..CG-05`.

---

## 2. Critical Path Options & Schedule

| Launch Track | Expected Critical Path Duration | Total Agent Effort | Critical Chain |
|---|---:|---:|---|
| **Option A — Full Scope (Real-Time Co-op Included in v1.0)** | **26.21 days** (~5.2 wks) | 52.71 agent-days | `CMP-01 → CMP-04 → CMP-05 → CMP-08/12 → CMP-13 → CMP-14 → CMP-17 → CMP-19 → CMP-20 → CMP-21` |
| **Option B — Recommended Single-Player v1.0 (Co-op in v1.1)** | **22.38 days** (~4.5 wks) | 44.75 agent-days | `CMP-01 → CMP-04 → CMP-05 → CMP-08/12 → CMP-13 → CMP-14 → CMP-15 → CMP-18 → CMP-19 → CMP-20 → CMP-21` |

---

## 3. Execution Waves (Step-by-Step for Hydrogen)

### Wave 1 — Foundation, Security & Creator Decisions (Start Immediately in Parallel)
- **Agent N (`CMP-01`):** Add `tests/protected_baseline_lock.test.mjs` enforcing all 6 benchmark SHA-256 hashes; mark Dec 14–16 traces superseded by this premortem.
- **Agent K (`CMP-02`):** Lock down `server.js` unauthenticated `/api/workspace/write-file` & `/api/forge/characters` routes; add cloud save v1/v2→v3 migration tests; run `firestore.rules.test.ts` inside Firebase Emulator.
- **Agent A (`CMP-03`):** Promote shared canonical modules (`kizuna_items_db_233.mjs`, `kizuna_3d_skeletal_engine.mjs`, etc.) from `kizuna-2-handoff/` into `src/shared/`, update `loot_economy.mjs` & `src/forge/*`, and switch `index.html` default route from Forge to `KIZUNA.html`.
- **Agent I (`CMP-06`):** Upgrade `audio_engine.mjs` to all 30 boss motifs, cancellable scheduler, and combat Foley punch.
- **Agent H (`CMP-07`):** Expand `dacerd_story.mjs` and milestone boss/ending cues in `cinematics_tutorial.mjs`.
- **Agent G (`CMP-04`) → Creator (`CMP-05`):** Present `CG-01..CG-04` for Creator rulings (Wave 1 combat/avatars, benchmark parity exception policy, Hollow Warden/Gatekeeper/Storm specs, Co-op v1.0 scope).

### Wave 2 — Core Assets, Unified Combat & Progression (Sequenced Single-Writer)
- **Agent C (`CMP-08` → `CMP-09`):** Bake missing `core_secrets.kpack.json`, `boss_gatekeeper.kpack.json`, `boss_storm.kpack.json`, and 35 Forged Insect/Secret projectile assets (`boss_attack_catalog.mjs`); then implement boss secondary spring follow-through (`arena_renderer.mjs`).
- **Agent E (`CMP-10`):** Complete Wave 2 Sev/SevF forms (`swarm`, `tempest`, `void` × 2) and sync scale metadata (`hero_avatar_rig.mjs`).
- **Agent D (`CMP-11`):** After `CMP-03`, add bespoke Aura-OFF item art overrides in `item_art_engine.mjs` (bringing Shields/Charms max IoU `<= 0.72`) and finish Forge DOM wiring.
- **Agent B (`CMP-12` → `CMP-13`):** Migrate player melee (Sword/Dagger/Spear) and remaining boss attacks onto `attack_spatial_contract.mjs` + `combat_engine.mjs` swept 2.5D timelines; then finalize `boss_director.mjs` (all 210 slots, `indie.A02`, Pip/Pop dual-boss dodge-lane guarantee).
- **Agent F (`CMP-14`, strictly after `CMP-13`):** Clear `EXCEL_TBD_BOSS_SLOTS` in `contracts.mjs`, integrate `hollowwarden`, separate per-run secret progress from account unlocks, and add `mob_pig_elite` wave spawn.

### Wave 3 — UI, Accessibility, 60 FPS Profiling & Co-op
- **Agent G (`CMP-15`):** Update `KIZUNA.html` (`30-Boss` copy, interactive Settings keybind remapper, new-save opening beat, telegraph/graze FTUE).
- **Agent I (`CMP-16`, strictly after `CMP-15`):** Add Reduced Motion toggle, Audio Captions HUD channel, and full gamepad/keyboard menu verification.
- **Agent J (`CMP-18`, strictly after `CMP-09` & `CMP-15`):** Capture real Chromium integrated-GPU frame telemetry (`p95 <= 16.6ms`, heap growth `< 15 MB`) across Level 31 & Secret arenas.
- **Agent L (`CMP-17`):** Execute Track A (authoritative WebSocket 60Hz co-op room sync + Lobby UI) OR Track B (clean v1.0 single-player gate) per `CG-04`.

### Wave 4 — Real Browser QA, Production Packaging & Gold Gate
- **Agent M (`CMP-19` → `CMP-20`):** Build Playwright Chromium E2E + visual screenshot parity checks, fix `node --test` concurrency flake, verify 16-case Firestore Emulator pass, build standalone `dist/` excluding `kizuna-2-handoff/` and `models/export/`, enforce CSP & gzipped pack serving, and quarantine `KIZUNA_Complete_Edition.html`.
- **Agent N (`CMP-21`):** Assemble Gold RC verification packet for Creator Sign-Off `CG-05`.

---

## 4. Hydrogen Resume Checkpoint

When resuming implementation after this premortem:
1. Run `node --test tests/*.test.mjs` and `node scripts/audit_full_boss_roster_parity.mjs` to confirm clean baseline (`0` production edits made during premortem).
2. Present **Creator Gates CG-01..CG-04** (`CMP-05`) immediately while **Wave 1 engineering tasks (`CMP-01`, `CMP-02`, `CMP-03`, `CMP-06`, `CMP-07`)** execute in parallel with zero overlap.
3. Verify `pipeline/approved_boss_baselines.json` SHA-256 locks after every wave.
