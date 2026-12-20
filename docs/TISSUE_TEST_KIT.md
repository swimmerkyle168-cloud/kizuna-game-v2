# KIZUNA — Tissue Test Kit & Readiness Protocol

## 1. Purpose
Run an unbiased **cold-stranger Tissue Test** on KIZUNA with zero coaching, zero developer UI visible, and structured observation mapped to the core learning loop:

`discover → hypothesize → test → observe → understand → adapt → repeat`

---

## 2. Ten Readiness Bars (Current Build Verification)

| # | Bar | Status | Verification Proof |
|---|---|---|---|
| 1 | Clean first run (no debug UI, fresh profile) | **READY** | Dev Tools launcher & Review tabs gated strictly behind `?dev=1`; fresh profile starts with 0 gear, 0/30 bosses, 0/233 items, 0/6 set forms. |
| 2 | First 5 minutes teach the game without a manual | **READY** | Title → Save File → 4-beat Opening Cinematic (Sahra & descent, skippable) → Character Creation → Wave 1 bare-handed with in-arena action tutorial chip. |
| 3 | End-to-end Wave 1 → Shop → Wave 2 + Death path | **READY** | Elite-kill quota spawns Level 1 Guardian → Sanctuary Outpost shop → Level 2 descent; lethal HP/DoT triggers clean Defeat screen & restart. |
| 4 | Telegraph truth | **READY** | Canonical single-source `CANONICAL_BOSS_ATTACK_SPECS` wired to both Sandbox and live combat; locked `0.85` inner hurtbox grace only. |
| 5 | Performance stability | **READY (Software CPU)** | Pooled projectiles/particles, cached radial stamps, idle-frame rasterization; GPU soak remains hardware-gated outside headless container. |
| 6 | Cold-read UI clarity | **READY** | Live character summary, clear HUD counters (HP, Gold, Kills, Elites X/Y, Wave, Skill chips), zero unrequested dev clutter. |
| 7 | Audio mix | **READY** | Procedural JRPG-EDM BGM + SFX + volume sliders + optional captions; auto-unlocks cleanly on first user gesture. |
| 8 | Death & crash recovery | **READY** | Corrupt JSON localStorage resilience + clean restart on death + recovery snapshot support. |
| 9 | Session instrumentation | **READY** | `src/game/tissue_telemetry.mjs` (`window.__KIZUNA_TISSUE__` + `Ctrl+Shift+L` JSON download) records timestamps, wave starts/clears, deaths, loot taken/sold, set forms, and >15s stuck points. |
| 10 | Zero-setup playable build | **READY** | Single URL (`/KIZUNA.html`) with no login wall and local-first saves. |

---

## 3. Recording & Telemetry Setup (Before Tester Arrives)
1. Open an **Incognito / Fresh Browser Profile** (so `localStorage` is empty and Bestiary/Grail/Set Forms are 100% masked).
2. Navigate to `/KIZUNA.html` (**do NOT** add `?dev=1`).
3. Start screen + mic recording (OBS or browser tab capture, 1080p @ 60 FPS).
4. Confirm audio is audible at comfortable volume.
5. At the end of the session, press **`Ctrl + Shift + L`** to export `kizuna-tissue-log-<timestamp>.json` (or run `copy(window.__KIZUNA_TISSUE__.exportJson())` in DevTools).

---

## 4. Facilitator Script (Read Verbatim — Zero Coaching)
> "Thanks for testing KIZUNA today. Please think out loud as you play — tell me what you expect to happen, what confuses you, and what feels good or frustrating. I'm testing the game, not you, so there are no wrong moves. I won't give hints or explain controls unless the game physically breaks. Take it from the title screen whenever you're ready."

**Strict Facilitator Rules:**
- **Never** explain controls, stats, elite quota, shop mechanics, or boss telegraphs.
- If the player asks *"What does this do?"*, reply: *"What do you think it does? Try what feels natural."*
- Only intervene if a browser crash or hard freeze occurs (mark exact timestamp).

---

## 5. Observation Sheet (Mapped to the 7-Stage Learning Loop)

| Stage | Target Moment | What to Watch For | Pass Signal | Failure Signal (Log Timestamp) |
|---|---|---|---|---|
| **1. Discover** | Title → Opening → Char Create → Wave 1 | Notices Sahra setup, creates adventurer, enters Level 1 bare-handed. | Completes creation & begins moving/attacking within 90s. | Stuck on save slot or confused why equipment slots are empty. |
| **2. Hypothesize** | First mob pack & Elite counter | Notices `Elites: X/Y` counter and tests attacking/dashing. | Predicts killing elites summons the floor boss. | Wanders >15s asking where the boss is (`stuck_point` logged). |
| **3. Test** | First boss telegraph & dash | Tests walking out of / dashing through red telegraph zones. | Uses Space/Right-Click dash or strafes out of windup. | Eats repeated hits believing telegraph edge != hitbox. |
| **4. Observe** | First damage / death or boss loot drop | Sees HP bar, potion `[Q]`, and boss relic drop `[F]`/`[G]`. | Picks up loot or uses potion on their own. | Never notices `[Q]` potion or ground loot interaction. |
| **5. Understand** | Sanctuary Outpost (after Wave 1) | Opens loadout, drags/equips relic, inspects stats/range, checks Gamble/Vendor. | Equips first weapon into Left/Right Arm and sees DPS jump. | Leaves Outpost still bare-handed despite holding a weapon. |
| **6. Adapt** | Level 2 (or Retry after Death) | Adjusts spacing/dash timing for boss patterns & build stats. | Survives longer or clears Level 2 faster than Level 1. | Repeats identical death without recognizing why they died. |
| **7. Repeat** | Post-death or Wave 2→3 loop | Willingness to immediately start another run / hunt drops. | Clicks retry/continue organically to chase better gear. | Closes tab out of confusion or perceived unfairness. |

---

## 6. Cold-Stranger Simulation Findings & Fixes Applied Before Tissue Test
1. **Dev UI Leak Fixed:** Previously `probeServerDevToolsCapability()` exposed `⚙ DEVELOPER TOOLS` on the Title Screen for every local visitor. Gated strictly behind `?dev=1` so cold testers see zero internal tools.
2. **Opening → Character Creation Order Fixed:** Previously `skipOpening` ran after Wave 1 spawned. Wired Title → Save File → 4-Beat Opening Cinematic (Sahra missing → Happi searches → falls into hole → Citadel arrival, with Next Beat & Skip) → Character Creation (Male/Female, Name, Hair/Hair Color/Face/Eyes/Lips/Nose/Body/Skin, live preview, Randomize, Back, Summary) → Wave 1 naked start.
3. **Pure RNG & Zero Hidden Charity:** Removed Wave 1 guaranteed weapon drop, hidden Gamble `+4 wave / +40 MF / 45% catalog` boosts, lethal DoT 1-HP clamp, and stationary nearest-enemy auto-aim snap.
4. **Set Avatar Forms Spoiling Fixed:** Removed any ability to select special forms at character creation and added masked (`???`) Set Avatar Forms Codex tracking that unlocks permanently only upon equipping a full 3-piece set.
