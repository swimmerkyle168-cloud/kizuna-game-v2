# KIZUNA Cinematic Direction — Forged Citadel & Micro-Glyph Grammar

## Core Visual Tenets
1. **Canvas2D Value Hierarchy**: The outer abyss (`bgHex`) stays strictly darker than playable floor tiles (`floorHex`), lit solely by a hero-centered radial lantern glow (`270px`) so telegraphs (`amber -> pulsing lock -> crimson active`) and projectiles remain effortlessly legible at 60 FPS.
2. **Always-On Combat Clarity**: The player's **antique-gold 85% inner hurtbox diamond** and 85%–100% outer graze dotted rim stay readable during normal waves, phase shifts, and kinetic boss cues.
3. **Skippable 3-Beat Citadel Opening (`cinematics_tutorial.mjs`)**:
   - **Beat 1 (`0–180f`) — Sealed Threshold**: Obsidian stone framing, muted bronze seal glow, Dacer warning line.
   - **Beat 2 (`180–400f`) — Mirror & Ribbon Echo**: Cyan reflection rift across flagstones, Sev's resolve line toward Jamina.
   - **Beat 3 (`400–600f`) — Courtyard Vanguard**: Warm crimson flare signals the vanguard breaking seal into live combat with zero dead-air transition.
4. **Skip & Accessibility Guarantees**:
   - Pressing `Space`, `Escape`, or clicking **Skip Opening** immediately completes the timeline cleanly without desyncing `combat` or resetting Wave 1 spawns.
   - Respecting `prefers-reduced-motion: reduce`, beat durations compress cleanly with zero camera shake or rapid strobe transitions.
