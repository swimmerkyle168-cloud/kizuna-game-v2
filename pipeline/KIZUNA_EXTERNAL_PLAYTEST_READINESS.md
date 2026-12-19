# KIZUNA External Playtest Readiness Assessment (M4 Gate)

**Audit Mode:** Strictly READ-ONLY Player-Journey Verification (`2026-12-18`)
**Playtest Policy (Confirmed):** Do **NOT** block initial single-player external playtesting on Co-op PvE multiplayer (`BLK-07`), Wave 2 hero cosmetics (`CMP-10`), all-233 Aura-OFF bespoke overrides (`CMP-11`), full boss secondary-motion springs (`CMP-09`), or 29 non-Frost boss entrance cinematics (`CMP-07`).
**Earliest Verified External Playtest Date:** **17.000 calendar days** (`CMP-01 -> CMP-04 -> CMP-05 -> CMP-23 -> CMP-12 -> CMP-13 -> CMP-14 -> CMP-15 -> CMP-25`).

---

## 1. 14-Step External Player Journey Walkthrough

| Step | Player Capability | Current Verdict | Exact Code / Asset Evidence & Blocker | Fixing Task |
|---:|---|---|---|---|
| **1** | **Launch the Game** | **FAIL (`BLK-06`)** | `index.html:19-24` redirects `/` to `/KIZUNA_CHARACTER_FORGE.html` instead of `KIZUNA.html`. Players hit a 3D authoring tool on boot. | `CMP-03` |
| **2** | **Select a Character** | **PASS_WITH_CAVEAT** | `KIZUNA.html` loads reconstructed Wave 1 Sev, SevF, Werewolf, and Fire/Ice Valkyrie (`core_heroes.kpack.json`), though UI still claims `"28-Boss"` (`KIZUNA.html:380,509`). | `CMP-15` |
| **3** | **Understand Controls** | **FAIL (`BLK-13`)** | Controls run in engine (`saveData.settings.keybinds`), but `KIZUNA.html` lacks an interactive Settings keybind remapper and clear visual telegraph/graze color legend. | `CMP-15` |
| **4** | **Complete the Tutorial** | **FAIL (`BLK-13`)** | `KIZUNA.html:715` sets `skipOpening: true` by default, silently bypassing opening story/tutorial beats on brand-new saves. | `CMP-15` |
| **5** | **Fight Fairly** | **FAIL (`BLK-01`, `BLK-09`)** | `firePlayerPrimary()` (`combat_engine.mjs:832-862`) fires invisible projectiles instead of swept melee; 207/210 boss slots + `indie.A02` skip `evaluateWorld25DWeaponContact` + `buildCanonicalEventTimeline`; Pip & Pop lack dual-boss lane coordinator. | `CMP-12`, `CMP-13` |
| **6** | **Understand Telegraphs** | **FAIL (`BLK-01`, `BLK-10`)** | 21 unwarned damage slots in `KIZUNA_BOSS_ATTACK_PARITY_AUDIT.json`; 35 Forged Insect / Gatekeeper / Storm slots have `[]` projectile keys yielding generic fallbacks. | `CMP-08`, `CMP-13` |
| **7** | **Acquire Items** | **PASS** | 233 canonical items with `specialSpell`, rarity rolls, Trait Stats, and boss-specific drops execute cleanly in `loot_economy.mjs`. | — |
| **8** | **Inspect Equipment** | **PASS_WITH_POLISH** | Paperdoll slots, stat compare, Aura ON/OFF art preview, and `artifact_inspector.mjs` work (high-IoU Shield pairs deferred to M5 `CMP-11`). | — |
| **9** | **Use the Shop** | **PASS** | Post-level shop, selling, gambling, rerolling, and Cross-Run Stash transitions execute reliably. | — |
| **10** | **Save & Resume** | **PASS_LOCAL / FAIL_SEC (`BLK-05`)** | Local `save_codex` v3 + recovery snapshot v2 preserve runs across reload; however `server.js:235, 307, 490` leaves unauthenticated write routes open and Firestore Emulator CI has 0 live runs. | `CMP-02` |
| **11** | **Discover Secrets** | **FAIL (`BLK-03`, `BLK-12`)** | `models/pack/core_secrets.kpack.json`, `boss_gatekeeper.kpack.json`, `boss_storm.kpack.json` are missing (**404**); Pork King/Storm locked to A01 (`EXCEL_TBD_BOSS_SLOTS`). | `CMP-08`, `CMP-14` |
| **12** | **Complete the Campaign (31+3)** | **FAIL (`BLK-02`, `BLK-04`)** | `hollowwarden` (`contracts.mjs:350`) is excluded from both `REGULAR_24_BOSS_IDS` and `SECRET_BOSS_IDS` (unreachable); `EXCEL_TBD_BOSS_SLOTS` disables A02–A07 on 4 bosses + Indie A06. | `CMP-14` |
| **13** | **Enter NG+** | **FAIL (`BLK-12`)** | `saveData.secrets` mixes account flags with per-run flags (`save_codex.mjs:385`), blocking Pork King / Gatekeeper / Storm secret re-entry on NG+ cycles; A07 unlocks limited by `EXCEL_TBD_BOSS_SLOTS`. | `CMP-14` |
| **14** | **Recover From Errors & Stability** | **UNVERIFIED (`BLK-08`)** | 0 real headless Chromium E2E tests, 0 multi-minute heap leak telemetry runs, and 0 verified recovery paths on failed network fetch. | `CMP-25` |

---

## 2. Explicit M4 Go / No-Go Exit Checklist (Section 43)

An external playtest build may only receive **`GO`** from Agent L & Agent N when all 13 mandatory checks pass in live headless Chromium:

- [ ] **Boot Routing:** `GET /` serves `KIZUNA.html` (no accidental Forge redirect); **0** runtime imports from `kizuna-2-handoff/` (`CMP-03`).
- [ ] **Server Security:** Production `server.js` returns `403`/`404` on `/api/workspace/write-file` and `/api/forge/characters`; 16-case `firestore.rules.test.ts` passes against live Firestore Emulator (`CMP-02`).
- [ ] **Creator Authority Locked:** `pipeline/CREATOR_DECISIONS_RECORD.json` records written sign-offs on **CG-01..CG-04**, including gating Co-op out of M4 playtest UI (`CMP-05`).
- [ ] **Protected Baselines Untouched:** Automated test confirms `6/6` protected boss `.kpack.json` SHA-256 hashes match `approved_boss_baselines.json` (`CMP-01`).
- [ ] **Zero Missing Packs:** `core_secrets.kpack.json`, `boss_gatekeeper.kpack.json`, `boss_storm.kpack.json`, and 35 Forged Insect projectile sprites exist and load with **0 HTTP 404s** (`CMP-08`).
- [ ] **Fair Combat & Scale:** Unified `scale_projection_contract.mjs` (`1 WU = 64px`), swept player melee, migrated 210 boss slots (per CG-02), repaired `indie.A02`, and Pip+Pop anti-overlap coordinator pass `audit_full_boss_roster_parity.mjs` with **0 unapproved P0/P1/P2 failures** (`CMP-23`, `CMP-12`, `CMP-13`).
- [ ] **Progression & NG+ Clean:** `EXCEL_TBD_BOSS_SLOTS === 0`, `hollowwarden` spawns cleanly, `runSecrets` resets per run/NG+ (`CMP-14`).
- [ ] **Onboarding & UI Truthful:** `KIZUNA.html` reads `30-Boss`, first-run opening active, keybinds remap + persist across reload, telegraph/graze FTUE legend visible (`CMP-15`).
- [ ] **Live Chrome Verification:** Playwright E2E completes all 14 journey steps (`Boot -> CharSelect -> Tutorial -> Combat -> Drop -> Inspect -> Shop -> Save/Reload -> Secret`), achieves **>= 60 FPS target** (`p95 <= 16.6ms`), and leaves **0 console/pageerrors** (`CMP-25`).
- [ ] **Rollback Ready:** `git tag kizuna-pre-playtest` verified (`CMP-25`).
