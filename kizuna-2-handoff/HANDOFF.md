# AI HANDOFF

## Repository of Record

swimmerkyle168-cloud/kizuna

This repository is the source of truth.

All work must be committed and pushed here before ending a session.

## Current Objective

Set up the single-source relay in this repo so Gemini, Antigravity,
Google AI Studio, and Muse can pick up work from the same GitHub repo
without losing context or overwriting each other.

## Completed This Session

- Single-source relay design approved by Kyle: one repo holds a body of
  work's state, every AI reads it first, switching AIs cannot drift.
- HANDOFF.md adopted as the conversation file. It replaces
  CURRENT_STATE.md so there is one state file, not two.
- Repo created: private swimmerkyle168-cloud/kizuna, branch main, empty.
- Scaffold decided: five files (README, HANDOFF, ARCHITECTURE, QUEUE,
  DECISIONS). DONE.md, runs/, templates/, and governance/ yaml are
  deferred, not rejected.
- Scaffold pushed and verified byte-identical: commits 6496c2e and
  864d64a. Seat rotation recorded in DECISIONS.md.
- Windows setup completed by Kyle: GitHub CLI installed and
  authenticated as swimmerkyle168-cloud; Git installed
  (git version 2.56.0.windows.3); repo list retrieved, including
  swimmerkyle168-cloud/kizuna.
- Copilot CLI cold-start validation passed: launched from
  C:\Users\swimm\kizuna with the folder trusted, Copilot read README,
  HANDOFF, ARCHITECTURE, QUEUE, and DECISIONS with no external
  explanation, and correctly identified the repo purpose, the relay
  architecture, the next task, and the current state. It also identified
  simplification opportunities.
- Canonical repo URL added to the top of README.md, Repository of
  Record added to HANDOFF.md, and copilot-instructions.md created, so
  any AI opening the repo cold immediately knows the destination.
- Relay smoke test, leg 1, Muse, 2026-10-25 01:24 EDT: claimed KZ-003
  in QUEUE.md, created relay-smoke-test.md, updated HANDOFF.md, pushed
  to main. This is an early smoke leg authorized by Kyle. The full
  KZ-003 trial still waits for the V1 TASK-001 proof.
- Addendum added 2026-10-25: Kyle decided the proper code going
  forward is the Gemini version, the most up to date version. The Muse
  KizunaCleaned snapshot is old and must not be treated as current
  without checking Gemini first. No full game archive was uploaded,
  by Kyle's decision. ADDENDUM.md records this and why the relay was
  built this way. Gemini code location is not yet recorded in the
  repo.
- Relay smoke test, leg 2 verification, Google AI Studio, 2026-10-25
  01:48 EDT: pointed Google AI Studio workspace remote origin to
  https://github.com/swimmerkyle168-cloud/kizuna.git, pulled main
  (through commit 58d42ea), read HANDOFF.md, README.md,
  ARCHITECTURE.md, QUEUE.md, DECISIONS.md, copilot-instructions.md,
  ADDENDUM.md, and relay-smoke-test.md, verified Muse's leg 1 commit
  ee8b169 (ee8b169a209b349629439950c90275f2245af912) on main, appended
  verification to relay-smoke-test.md, updated HANDOFF.md, and pushed
  back to main.
- Kizuna Testing Ground & Cartridge Build (`KIZUNA_Complete_Edition.html` on `game-release-import`, Google AI Studio, 2026-10-25):
  1. **Prominent 26-Boss & 7-Attack Sandbox Command Deck:** Added top-of-canvas quick-pick boss buttons (`#1..#26`), boss dropdown, Start Screen modal 26-boss picker, and a live 7-Attack Selector Grid (`#1..#7` + keyboard `1..7` + Auto-Cycle / Lock toggle).
  2. **26 Bosses × 7 Unique Themed Attacks (182 Total Attacks) + Attack-Specific 32×32 Pixel-Art Projectiles:** Fixed `drawBespokeProjectileApparatus` so bosses no longer reuse a single `proj_<boss>` anvil/weapon sprite for every attack; Pyre's Fire Ring now fires blazing Fireball Orbs (`fireballOrb`), Fire Slash fires a Crescent Flame Wave (`pyreGreatWave`), Inferno erupts Magma Pillars (`flamePillar`), etc., across all 182 boss attacks.
  3. **Sev 2-Hand Equipment Rig + Jewelry Slot Aegis Pendant:** Fixed Sev (`drawPlayerArticulatedRig`) holding 3 hand items; Sev now strictly holds his 2 equipped hand weapons (`Left-Hand` + `Right-Hand`, cyclable in UI), while his Jewelry Slot (`Aegis Pendant`) renders as an orbiting Arcane Halo Crest and Hexagonal Ward Barrier Dome.
  4. **KIZUNA Dash System Directive + Dedicated Dash Bar:** Implemented the 6.0s base dash cooldown (`360f`), Permanent Progression Upgrades (`Base: 6.0s`, `Up1: 5.5s`, `Up2: 5.0s`, `Up3: 4.5s`, `Up4: 4.0s`), Combat Cooldown Reduction (`Hit: -0.10s`, `Crit/Sig: -0.15s`, `Perfect Dodge: -0.25s`, `Kill/Segment Break: -0.50s`), and a strict 50% / `2.0s` minimum floor cap so infinite 0.0s dash chains are impossible.
  5. **Canonical 8 Drop Skills + Kirby 64 Dual-Skill Combination Mixer:** Restored the 8 canonical Kizuna Drop Skills (`FIRE`, `ICE`, `HOMING`, `PIERCE`, `TRI`, `SPLIT`, `RAPID`, `BOMB`) and all 36 Kirby 64 dual-skill combinations (`DENSE_COMBO_<A>_<B>`), with interactive Slot A + Slot B mixing in the UI and clearly labeled elemental skill pedestals in the arena.

## Files Modified

- KIZUNA_Complete_Edition.html (26×7 Boss Attack Catalog, Attack-Specific 32×32 Pixel-Art Projectiles, Top Boss & Attack Picker Deck, 2-Hand + Jewelry Rig, Kizuna Dash System & Bar, Kirby 64 8-Skill Combination Mixer)
- HANDOFF.md (session progress recorded)

## Current Status

Scaffold live, with the canonical repo URL now at the top of README.md
and in HANDOFF.md. The relay concept is validated across multiple seats:
Copilot CLI cold-started from repo docs alone, Muse executed relay smoke
test leg 1 (commit ee8b169) and added ADDENDUM.md (commit 58d42ea), and
Google AI Studio pulled the repo cold, read ADDENDUM.md, verified commit
ee8b169 on main, appended its verification to relay-smoke-test.md,
updated HANDOFF.md, and pushed back to main. Scope note: Copilot and
Google AI Studio analyzed relay documentation only and have NOT analyzed
the actual Kizuna game project. The V1 filesystem relay and its TASK-001
three-seat proof (Sunday) are separate work on Kyle's machine and are
untouched by this repo. ADDENDUM.md now governs which code is current:
the Gemini version, not the old Muse snapshot. See that file before
touching game code. Full KZ-003 trial still waits for the V1 TASK-001
proof.

## Remaining Work

1. Point Gemini and Antigravity at this repo (clone it or set it as the
   remote of their workspace). (Google AI Studio is now pointed at
   swimmerkyle168-cloud/kizuna.)
2. Trial task through the full loop, after the V1 TASK-001 proof
   completes Sunday.
3. Decide the open options: queue mechanism (QUEUE.md file vs GitHub
   Issues) and branch strategy (main-only vs pull requests). The trial
   assumes QUEUE.md and main-only.
4. Kyle reviews the trial. Only after his approval does real work flow
   through this repo.
5. Next major validation target: verify Gemini, Google AI Studio, Muse,
   and Antigravity can each follow the same workflow (pull repo, read
   HANDOFF.md, work, update HANDOFF.md, push) and reliably continue one
   another's work.
6. Tomorrow's test: ask Gemini "What repository are you expected to push
   changes to?" If it answers swimmerkyle168-cloud/kizuna without
   hesitation, the documentation is doing its job.
7. Open simplification question, not approved: whether ARCHITECTURE.md
   eventually merges into README.md. Current files remain valid until
   Kyle decides.

## Known Issues

- The Muse GitHub connection cannot create repos (403). Repos are
  created by hand on github.com.
- Muse access to organization repos needs the Muse GitHub App installed
  on the org separately. Not needed while the owner is the personal
  account.

## Next Agent Instructions

Read these files first:
- HANDOFF.md
- README.md
- ARCHITECTURE.md
- ADDENDUM.md

Recommended next action: read ADDENDUM.md first. If another seat is
running an additional smoke verification leg, verify Google AI Studio's
leg 2 commit on main and append to relay-smoke-test.md; otherwise point
Gemini and Antigravity at this repo (KZ-002), or run the full trial task
if TASK-001 is already done. Open pointer: record the exact location of
the Gemini code in ADDENDUM.md (do not guess; ask Kyle or the Gemini
seat). When starting any seat, verify the repository is
swimmerkyle168-cloud/kizuna first.
