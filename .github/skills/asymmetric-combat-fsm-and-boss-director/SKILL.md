---
name: asymmetric-combat-fsm-and-boss-director
description: Implement the 22-state asymmetric animation FSM, 4-phase weapon curves, contact-only entity hitstop, damped secondary-motion springs, deterministic boss schedules, and Phase 2 encounter state machines.
---

# Asymmetric Combat FSM & Boss Director

> **Canonical Scope:** Owns `src/game/universal_animation_controller.mjs`, `src/game/boss_director.mjs`, `src/game/combat_engine.mjs`, movement/attack pacing, and progression unlock rules (`docs/MATH_AND_COMBAT.md`).

## Triggers
- Tuning melee/ranged feel, dash-cancel windows, muzzle release sockets, secondary-motion springs, boss movement policies, or boss attack rotation schedules.

## Core Workflow
1. **Separate Clips & Playback State:** Keep immutable `ANIMATION_CLIP_DATA_REGISTRY` and `LEGAL_STATE_TRANSITIONS` (`DEFEAT` interrupts any state) decoupled from per-entity cursors.
2. **Drive Asymmetric 4-Phase Weapon Curves:** Evaluate `(coilEnd, snapEnd, holdEnd, cancelAt, releaseT)` via nonlinear easings (`easeInQuad -> easeOutExpoish -> hold -> easeOutBackSoft`) into caller scratch structs (`evaluateWeaponPhaseMotion`) and spawn missiles at `computeWeaponTipReleaseOrigin`.
3. **Commit Hitstop & Visual Springs Safely:** Apply `1–4` frame entity hitstop, sparks, and knockback ONLY on confirmed contact (`didHit === true`), and step damped cape/wing springs strictly outside hurtbox math.
4. **Enforce Director Schedules & Facing Locks:** Gate pools solely on `(mainLevel, ngPlusLevel)`, cap appearances (`maxAppearancesPerBoss`), lock boss facing at `lockFrame`, trigger Phase 2 at `hp <= 0.5 * maxHp`, and route forged bosses through `executeCustomRecipeAttack`.

## Non-Duplicated Invariants
- Global `60 Hz` simulation never pauses on impact; twin bosses coordinate via alternating attack token + `globalOhkCooldownFrames`.
- Prove schedule & progression invariants across `300+` deterministic seeds in CI (`tests/full_boss_roster_combat_parity.test.mjs`, `tests/kizuna_boss_attack_recovery.test.mjs`).

## Failure Modes & Output Contract
- **Failure Modes:** Aim-tracking past `lockFrame`; spawning projectiles at actor center instead of weapon tip; secondary springs mutating collision hulls.
- **Output / Checkpoint Contract:** Report `SEEDS_VERIFIED | PHASE_TIMINGS | LOCK_FRAME_PARITY | RECOVERY_CLEAN`, passing `npm run verify:38deg` and targeted combat tests.
