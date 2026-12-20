# KIZUNA 100-Run Human Experience Premortem & Senior Studio Completion Review

> **Epistemic Discipline:** Every claim below is explicitly labeled as one of four categories:
> - **MEASURED FACT** — observed directly from repository code, test suites, JSON audits, or deterministic scripts.
> - **UNAVAILABLE TELEMETRY** — data not recorded by existing artifacts (never fabricated).
> - **EXPERT DESIGN JUDGMENT** — studio craft evaluation grounded in actual code/design systems.
> - **HYPOTHETICAL PERSONA RESPONSE** — simulated/expected reactions of 8 archetype players (NOT real human playtest feedback).
> - **ACTUAL HUMAN PLAYTEST FEEDBACK** — **0 sessions recorded in this environment** (pending external testers).

---

## 1. Recovery & Meaningfulness of the Existing 100-Run Test (**MEASURED FACT**)

- Existing artifact: `docs/PLAYER_100RUN_QC_REPORT.md` (100/100 PASS, worst frame `41.9 ms` under headless SwiftShader).
- Breakdown of what those 100 runs actually executed: **40 descent runs + 30 menu checks + 20 shop checks + 10 LAN modal checks**.
- **Honest verdict:** The existing 100-run QC report validates UI/flow stability and zero crash regressions. It is **NOT** 100 independent full-campaign (Levels 1–31 + NG+) human-enjoyment playthroughs across randomized equipment builds, player failures, and secret branches.
- **Additional verified baselines:**
  - Automated unit/integration suite: `204/204 PASS` (baseline before this pass) + new Universal Animation/Secondary Motion & Host+2 Client LAN Co-op PvE suites added in this pass.
  - Boss attack parity audit (`pipeline/KIZUNA_BOSS_ATTACK_PARITY_AUDIT.json`): **30 bosses, 210/210 attack slots migrated**, `P0_CRITICAL: 0`, `P1_HIGH: 19` (strictly on the 6 SHA-256 protected benchmark bosses), `P2_MEDIUM: 2` (`isoka.A03`, `dreadnot.A02` — tightened in this pass), `P3_PASS: 189`, `avgRosterIoU: 0.886`, `avgRosterPrecision: 0.900`.
  - Narrative coverage (`src/game/dacerd_story.mjs`): **31/31 main levels** have `DACERD_STORY` entries + **8 milestone dialogue beats** (`frost`, `ronin`, `porkking`, `hollowwarden`, `gatekeeper`, `storm`, `pip_pop`, `ng_plus_crown`) now wired directly into `KIZUNA.html`.
  - Wave 2 hero forms (`CMP-10`, `models/pack/core_heroes.kpack.json`): all 6 Wave 2 entities (`hero_sev`/`hero_sevf` × `swarm`, `tempest`, `void`) verified with **8/8 directions** and **8/8 poses**.
  - Performance soak (`docs/PERFORMANCE_SOAK_REPORT.md`): Frost A04/A05/A06 worst frames `33.5 / 5.7 / 6.9 ms` with `maxSyncRastersPerFrame = 1` (headless Chromium).
  - LAN loopback report (`docs/LAN_VERIFICATION_REPORT.md`): 621-tick 4-player soak, `-72.17%` delta bandwidth, `0/360` hash mismatches.

### Explicitly Unavailable Telemetry (`UNAVAILABLE`)
- Per-run deterministic seeds for full 31-level balance clears across all 100 runs.
- Per-level player death heatmaps, damage-taken histograms, and failed-run abandonment curves.
- Shop purchase frequency distributions and item-forge build diversity metrics across 100 real runs.
- Hardware GPU 60 FPS frame-time histograms (only headless SwiftShader measured).
- Physical 2-machine Wi-Fi/LAN packet-loss and jitter measurements.
- Real human emotional engagement, frustration, and comprehension observations.

---

## 2. Secret of Mana (1993) Engine Research & Upgrades Applied

**Research sources applied:** Third-party SNES reverse-engineering analyses of *Secret of Mana* entity records, animation bytecode, modular body+weapon metasprites, OAM priority bits, frame-locked hitboxes, weapon power charge, hitstop (on contact only), and knockback/flinch states, plus Koichi Ishii & Hiromichi Tanaka interviews on Ring Command real-time action flow.

**Implemented in this pass (`src/game/universal_animation_controller.mjs`, `hero_avatar_rig.mjs`, `combat_engine.mjs`, `arena_renderer.mjs`):**
1. **Canonical 15+1 State Animation FSM** with legal transition rules, recovery dash-cancel window, and 9-stage event-notify hooks.
2. **Asymmetric Weapon-Class Phase Curves** (`Coil → Explosive Snap → Point Release → Follow-Through Hold → Elastic Guard Recovery`) across all **12 weapon classes** (`Sword`, `Dagger`, `Spear`, `Javelin`, `Hammer`, `Claw`, `Shield`, `Bow`, `Crossbow`, `Wand`, `Staff`, `Charm` + `Fist`).
3. **Class-Native Crisp Smears & Tip-Release Origins:** Sword crescent arc, Dagger tight twin-flick, Spear/Javelin piercing air-cone lance, Hammer heavy overhead arc + ground shock ring, Claw parallel 3-rake, Shield bash wave, and ranged tip/muzzle release rings matching exact projectile spawn coordinates.
4. **Impact Weight Trio:** Micro-hitstop **strictly on clean contact** (`0` frames on whiff), directional contact-point spark bursts, and non-boss flinch/knockback displacement.
5. **Material-Aware Secondary Motion (`CMP-09`):** Lightweight damped springs on boss capes/manes/robes/wings/chains (including King Wobble's royal crimson-and-gold cape lagging, whipping on swing, and settling — zero hurtbox mutation, zero `ctx.filter`, zero `shadowBlur`, zero per-frame gradients).

---

## 3. Midway of Madness (Dota 2 Arcade PvE) Gameplay-Flow Analysis (**EXPERT DESIGN JUDGMENT**)

Lessons mapped strictly inside KIZUNA's approved `31+3` campaign laws (no breaking changes to core progression):
- **Rotation 2 Escalation (Levels 16–30):** All 15 Rotation 2 bosses unlock `A06`. Previously there was no loud milestone transition separating Rotation 1 from Rotation 2. **Fixed:** entering Level 16 now triggers a distinct `ROTATION 2 BEGINS · A06 UNLOCKED` callout.
- **Boss Identity & Narrative Beat Pacing:** Previously `getMilestoneBossDialogue` existed in `src/game/dacerd_story.mjs` but had `0` call sites in `KIZUNA.html`. **Fixed:** entrance and defeat milestone quotes now fire directly in live combat.
- **Co-op PvE Loop:** Like Midway of Madness's cooperative survival loop, LAN Co-op now runs full host-authoritative boss AI attacks, server-owned projectiles, simultaneous multi-player damage, downed/revive rescue, atomic single-winner boss loot pickup, and synchronized wave progression (`CMP-17`).
- **Remaining pacing opportunity (non-breaking, for external playtest evaluation):** Observe whether Levels 16–30 feel like a meaningful escalation vs. repetition once real players test with unlocked `A06` attacks and shop build synergies.

---

## 4. Hypothetical Player Personas (8 Archetypes — **SIMULATED/EXPECTED, NOT HUMAN FEEDBACK**)

| # | Persona | Expected First-Impression Focus | Primary Risk to Validate with Real Testers |
|---|---|---|---|
| 1 | Action-RPG Purist (SoM/Hades) | Attack snap, tip release, hitstop, dash-cancel | Does recovery dash-cancel feel tight under latency? |
| 2 | Bullet-Hell Veteran | 0.85 inner hurtbox readability, telegraph precision | Do `dreadnot.A02` & `isoka.A03` feel completely fair after tightening? |
| 3 | Co-op Social Player | Revive clarity, loot fairness, wave readiness | Does atomic loot pickup feel fair vs. frustrating in 3–4p LAN? |
| 4 | Lore/Story Explorer | Citadel premise, Dacerd lines, milestone quotes | Are banner quotes readable mid-fight without interrupting flow? |
| 5 | Build/Loot Crafter | Boss-only gear drops, shop economy, Drop Skill combos | Do Rotation 2 shops offer compelling pivot decisions? |
| 6 | Casual First-Timer | FTUE cues, naked Wave 1 start, early death recovery | Is the opening 3 minutes clear without reading a manual? |
| 7 | Completionist / NG+ Hunter | Secrets (Pork King, Gatekeeper, Storm), A07 unlock | Are secret clues discoverable organically without wikis? |
| 8 | Accessibility-First Player | Reduced motion, audio captions, keybinds | Are milestone beats legible with captions & reduced motion enabled? |

---

## 5. Studio Leadership Review (13 Disciplines Summary)

1. **Game Director:** Cohesive 31+3 structure; Rotation 2 transition and milestone dialogue wiring close key narrative disconnects.
2. **Systems/Combat Designer:** Universal 2.5D + Secret of Mana weapon-class phase curves + Impact Weight Trio elevate hit-feel dramatically.
3. **Animation Director:** 12 distinct attack curves, tip-release muzzle origins, `CMP-09` secondary motion cape/mane/chain solver, `CMP-10` Wave 2 hero forms verified.
4. **Encounter Designer:** 210/210 migrated; `P0_CRITICAL: 0`; 2 non-protected `P2_MEDIUM` telegraphs (`isoka.A03`, `dreadnot.A02`) tightened.
5. **Economy/Shop Designer:** Boss-only equipment law intact; shop economy telemetry still requires real-run logs.
6. **Narrative Designer:** 31/31 wave lore + 8 milestone boss beats wired; zero invented lore added.
7. **Multiplayer/Network Engineer:** `CMP-17` upgraded to full Host+2 Client authoritative combat, downed/revive, atomic loot, wave advance, 30s reconnect.
8. **Rendering/Perf Engineer:** Zero `ctx.filter`, zero `shadowBlur`, zero per-frame gradients in new combat/cape render code.
9. **Audio/Accessibility Lead:** Reduced-motion, captions, keybind grid present; milestone beats emit clear banners.
10. **QA Lead:** Full automated suite green + new multi-client WS and animation/motion tests.
11. **Release Engineer:** Clean-room `scripts/build_release.mjs` (`CMP-20`) verifies exclusions and SHA-256 protected locks.
12. **Security/Authority Lead:** Server-authoritative boss attacks, loot claims, and Bearer reconnect; `CMP-02` Firestore deploy remains HELD.
13. **Producer:** Held gates strictly preserved (`CMP-02` Firestore deploy HELD, Storm Sovereign `EXCEL_SLOT_TBD`).

---

## 6. Top 20 Risks Mapped to CMP Tasks

| Rank | Severity | Risk | Mapped CMP | Status |
|---|---|---|---|---|
| 1 | P0 | Generic attack feel / center-spawn projectiles | CMP-09 / CMP-10 | **Mitigated (SoM Controller + muzzle origins)** |
| 2 | P0 | Unverified full LAN PvE combat authority | CMP-17 | **Verified on loopback Host+2 Clients** |
| 3 | P0 | No real external human playtest evidence | CMP-19 / Release | **EXTERNAL PENDING** |
| 4 | P1 | Rotation 2 (L16–30) feels unannounced vs. Rot 1 | CMP-16 | **Mitigated (L16 A06 unlock banner)** |
| 5 | P1 | Milestone dialogue authored but unwired | CMP-16 | **Mitigated (wired in KIZUNA.html)** |
| 6 | P1 | `dreadnot.A02` oversized telegraph (`50%` precision) | CMP-13 | **Tightened in boss_director.mjs** |
| 7 | P1 | `isoka.A03` hammer spoke overshoot (`71%` precision) | CMP-13 | **Tightened in boss_director.mjs** |
| 8 | P1 | Boss cape/mane stiffness (King Wobble case) | CMP-09 | **Mitigated (spring solver added)** |
| 9 | P1 | Missing clean-room `dist/` release bundler | CMP-20 | **Implemented (`scripts/build_release.mjs`)** |
| 10 | P1 | Physical 2-machine Wi-Fi/LAN untested | CMP-17 | **EXTERNAL PENDING** |
| 11 | P1 | Hardware GPU 60 FPS soak untested | CMP-18 | **EXTERNAL PENDING** |
| 12 | P1 | Firestore security rules undeployed | CMP-02 | **HELD (Creator Gate)** |
| 13 | P2 | Storm Sovereign slot unfinalized | CMP-04 / Secret 3 | **FLAGGED `EXCEL_SLOT_TBD` (Creator Gate)** |
| 14 | P2 | 19 `P1_BENCHMARK_PARITY` flags on 6 protected bosses | CMP-13 | **Protected SHA-256 baseline (do not mutate)** |
| 15 | P2 | No full 100-run seed-level balance telemetry | CMP-19 | **UNAVAILABLE (QC suite is UI/descent)** |
| 16 | P2 | Mid-fight dialogue banner readability under chaos | CMP-16 | **Validate with real testers** |
| 17 | P2 | Co-op loot pickup race UX fairness | CMP-17 | **Atomic server-authoritative (test with humans)** |
| 18 | P2 | NG+ A07 surprise difficulty spike | CMP-19 | **Validate with real testers** |
| 19 | P3 | Secret portal clue discoverability without guide | CMP-16 | **Validate with real testers** |
| 20 | P3 | Shop reroll/build-pivot satisfaction in Rot 2 | CMP-19 | **Validate with real testers** |

---

## 7. Actual Human Playtest Feedback (**UNAVAILABLE**)
- **0 external human playtest sessions** are recorded in this workspace.
- Next real-world validation required: recruit 5–8 human testers across casual/action-RPG/co-op profiles on hardware GPU + 2 physical LAN machines.
