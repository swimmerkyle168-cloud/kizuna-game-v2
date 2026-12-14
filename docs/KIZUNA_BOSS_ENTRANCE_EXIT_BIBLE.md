# KIZUNA Boss Entrance, Weapon Continuity & Defeat Bible

## Calibration Archetype: Frost Titan (Wave 2 — Glacial Sovereign)
1. **Kinetic Physical Entrance (`FROST_ENTRANCE_FRAMES = 126` / `2.1s`, skippable)**:
   - **Action**: Frost Titan descends smoothly from `-32px` onto `(arenaW/2, 210)` using a cubic ease-out while a 6-sided translucent ice-shelf polygon expands and fractures onto the obsidian floor (`arena_renderer.mjs`).
   - **Control Contract**: During arrival, boss AI stays paused (`controlsLocked: true`) for crisp framing with an unmistakable HUD countdown (`"CONTROL RETURNS IN 1.4s · [Skip]"`). Once settled or skipped, full combat control returns seamlessly.
2. **Mid-Fight Phase 2 Beat (`<= 50% HP`)**:
   - Deterministic `PHASE 2 ENRAGE!` float callout, 14-radial frost orb burst, and crimson-rimmed HUD phase tag—maintaining 100% consistent attack hurtboxes.
3. **Shattering Defeat & Relic Release (`54f` transition window)**:
   - 10 radial glacial shatter crystal lines expand cleanly from Frost's final coordinates (`frost_shatter`), paired with a **130px Sovereign Ascending Soul**, signature/boss drop spawn (`Frostlance` / rolled Relic), and clean transition into **Sanctuary Outpost**.

## Roster Generalization Blueprint (28 Bosses)
- **Bruisers / Chargers (`Ronin`, `Moonhowl`, `Pork King`)**: Ground dust dash cleave arrival + heavy weapon drop tremor on defeat.
- **Constructs / Volt (`Conductor`, `Dreadnought`, `Gargantua`)**: Pillar stomp / lightning pylon descent + core overload spark dissipation.
- **Mystics / Twin Finale (`Isoka`, `Librarian`, `Sora`, `Pip & Pop`)**: Mirror portal step-in + dual astral ribbon/starfield dissolution.
