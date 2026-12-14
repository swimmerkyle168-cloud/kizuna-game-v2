# KIZUNA Visual Quality Standard — 60 FPS Integrated-Graphics Baseline

## Forged Citadel & Arcane Instrumentation Tokens (`src/game/ui_theme.css`)
- **Color Palette (60 / 30 / 10)**: `#0b0b0f` obsidian canvas, `#121218` / `#171720` forged iron cards, `#523e1e` aged bronze hairline borders, `#d4a938` antique gold + `#38bdf8` arcane cyan semantic accents.
- **Typography**: `Cinzel` display headings, `Plus Jakarta Sans` UI copy, `JetBrains Mono` with strict `font-variant-numeric: tabular-nums` on every HP/Wave/Damage/Revision readout.
- **Anti-Slop Discipline**: Zero bouncing badges, zero thick left accent borders, zero stacked generic pill clusters, single-line `white-space: nowrap` interactive buttons, WCAG AA contrast, and complete `@media (prefers-reduced-motion: reduce)` parity.

## 60 FPS Rendering & Memory Discipline (`src/game/arena_renderer.mjs`, `kpack_streamer.mjs`)
- **Offscreen Biome Floor Cache**: Static arena background, walkable tiles, `64px` spatial grid, and border chrome rasterize once per biome/NG tier change (`staticFloorCache`), avoiding 60 Hz full-canvas path/rect churn.
- **Zero `shadowBlur` in 60 Hz Loop**: Drop Skill orbiters and glowing particles render via stacked translucent/opaque radial arcs rather than expensive GPU/CPU Canvas2D shadows.
- **Bounded Sprite Memory**: `KpackStreamer` retains the 5 pinned core packs plus an LRU window (`maxBossPacks <= 3`) and caps cached bitmaps (`<= 128`). Target frame pacing: **`p95 <= 16.67ms` (60 FPS sustained)**.
