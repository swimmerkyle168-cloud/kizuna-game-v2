---
name: asymmetric-combat-fsm-and-boss-director
description: Implement a 22-state animation FSM with asymmetric 4-phase weapon curves, contact-only entity hitstop, damped secondary-motion springs, deterministic boss progression schedules, and multi-policy boss AI state machines. Use for responsive action-RPG combat.
---

# Asymmetric Combat Animation FSM & Boss Director

## Trigger Conditions
- Building crisp, tactile melee/ranged combat with distinct weapon feel, dash-cancelable recovery windows, and readable multi-phase boss encounters.

## Core Architectural Rules & Contracts
1. **Data vs. Playback Separation:** Keep immutable clip definitions (`ANIMATION_CLIP_DATA_REGISTRY`) and legal transition matrices (`LEGAL_STATE_TRANSITIONS`) separate from per-entity playback cursors (`frame`, `duration`, `currentState`).
2. **Asymmetric 4-Phase Weapon Curves:** Every weapon class defines normalized durations (`coilEnd`, `snapEnd`, `holdEnd`, `cancelAt`, `releaseT`) evaluated through nonlinear easings (`easeInQuad` coil → `easeOutExpoish` snap → weight hold → `easeOutBackSoft` elastic guard recovery).
3. **Impact Weight Trio (Zero Hitstop on Whiff):** Apply micro-hitstop (`1–4` frames), directional sparks, camera trauma, and knockback ONLY on confirmed hit (`didHit === true`), and freeze only the struck/striking entity so the global 60 Hz clock never stalls.
4. **Purely Visual Secondary Motion:** Drive capes, manes, wings, chains, and tails from root velocity and attack-release impulses using a clamped damped spring (`vel = (vel + (target - disp) * k + impulse) * damping`) that NEVER mutates hurtboxes.
5. **Progression-Locked Boss Director:** Gate boss attack pools strictly on `(mainLevel, ngPlusLevel)` (never total/secret clears), enforce per-boss appearance caps (`maxAppearancesPerBoss`), lock boss facing once windup crosses `lockFrame`, and coordinate twin bosses via an alternating attack token + anti-overlap safe corridor check.

## Step-by-Step Implementation Blueprint
1. **Animation Controller (`universal_animation_controller.mjs`):**
   - Define legal state transitions (allowing `DEFEAT` to interrupt any state) and per-weapon phase curves.
   - Implement `evaluateWeaponPhaseMotion(weaponType, t, outScratch)` writing into a caller-supplied scratch struct.
   - Implement `computeWeaponTipReleaseOrigin` so ranged projectiles spawn at the rendered muzzle/bowstring/staff tip rather than entity center.
2. **Boss Director (`boss_director.mjs`):**
   - Build a seeded run scheduler (`createRunSchedule`) enforcing rotation tiers and max-appearance invariants; prove invariants across 300+ seeds in CI.
   - Implement movement policies (`bruiser`, `kiter`, `orbiter`, `charger`, `turret`), `stepFacingTowardAngle` with windup facing lock, and a Phase 2 enrage transition at `hp <= 0.5 * maxHp` (speed/cadence multiplier + ring burst + arena lighting shift).
   - Provide a generic `executeCustomRecipeAttack` path so user-forged bosses run on the exact same FSM as built-in bosses.

## Anti-Patterns & Pitfalls Solved
- **Linear attack animations:** Linearly interpolating swing angles feels weightless; short explosive snaps framed by coil anticipation and follow-through hold create impact readability.
- **Tracking the player through the entire attack frame:** Makes dodging unfair; always split casts into `TRACKING (< lockFrame) → LOCKED → RELEASED → RECOVERY`.
- **Unrestricted simultaneous twin-boss OHKs:** Creates undodgeable overlaps; use an alternating active token plus global OHK cooldown (`globalOhkCooldownFrames`).
