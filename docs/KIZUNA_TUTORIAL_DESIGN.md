# KIZUNA Tutorial Design — Play-Through-Action Onboarding

## Principles
- **Zero Blocking Modals During Combat**: Never freeze action with multi-paragraph tutorial popups. Teach every mechanic inside active Wave 1 (`Courtyard Vanguard`) via one unobtrusive 1-line HUD guide chip that auto-advances on player proof-of-action.
- **Respect Experienced Players**: Include an explicit **`Skip Action Tutorial`** toggle on the Title / Settings screens (`saveData.settings.skipTutorial`) and auto-suppress tutorial prompts cleanly on Wave >= 3 or NG+.

## 3-Step Wave 1 Contextual Curriculum (`TUTORIAL_STEPS`)
1. **`STEP 1/3 · MOVE`**: *"Move with WASD or Arrow Keys to reposition across the flagstones."*
   - **Completion Trigger**: Player covers `>= 90px` cumulative displacement (`moveAccumPx >= 90`).
2. **`STEP 2/3 · DASH & GRAZE`**: *"Press Shift or Right-Click to Dash (i-frames) — Graze rims to shave 0.25s off Dash."*
   - **Completion Trigger**: Player triggers a buffered Dash (`dashActiveFrames > 0`) OR scores a projectile Graze (`grazeCount > initialGraze`).
3. **`STEP 3/3 · STRIKE & RELICS`**: *"Aim & strike the vanguard — press [F] to pick up Relics or [Tab] for Loadout."*
   - **Completion Trigger**: Player slays an enemy (`kills > initialKills`) OR collects a ground Relic/Backpack item, fading out silently upon mastery.
