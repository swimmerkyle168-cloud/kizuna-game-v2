# KIZUNA Cinematic Direction — Forged Citadel & Micro-Glyph Grammar

## Core Visual Tenets
1. **Canvas2D Value Hierarchy**: The outer abyss (`bgHex`) stays strictly darker than playable floor tiles (`floorHex`), lit solely by a hero-centered radial lantern glow (`270px`) so telegraphs (`amber -> pulsing lock -> crimson active`) and projectiles remain effortlessly legible at 60 FPS on weak integrated GPUs.
2. **Always-On Combat Clarity**: The player's **antique-gold 85% inner hurtbox diamond** and 85%–100% outer graze dotted rim stay readable during normal waves, phase shifts, and kinetic boss cues.
3. **Skippable 4-Beat Canonical Opening (`src/game/cinematics_tutorial.mjs` + `src/game/title_citadel_scene.mjs`)**:
   - **Beat 1 (`0–180f`) — Sahra Missing**: Silent ash-swept threshold; a frayed crimson ribbon marks where Sahra vanished.
   - **Beat 2 (`180–360f`) — Happi Searches**: Happi sweeps past fractured cairns following faint bootmarks and Sign resonance before the ground fractures.
   - **Beat 3 (`360–540f`) — Falls Into Hole**: Vertical shaft plunge through ancient stratified stone and forgotten subterranean conduits.
   - **Beat 4 (`540–720f`) — Citadel Arrival**: Landing before the looming Five-Sign Citadel Gate as Dacer's chronicle awakens.
4. **Skip & Accessibility Guarantees**:
   - Pressing `Space`, `Escape`, or clicking **Skip Opening** immediately completes the timeline cleanly without desyncing `combat` or resetting Wave 1 spawns.
   - Respecting `prefers-reduced-motion: reduce`, beat durations compress cleanly with zero camera shake or rapid strobe transitions.
