# KIZUNA Drop Skill & Painterly Relic Visual QA Report

**Status:** Implemented & Browser-Verified (`1280×720`, 0 JS page/console errors)
**Visual Gate Screenshots:**
- `gate3_drop_relic_ground_idle.png` — All 8 sculpted 3D-to-ASCII Citadel Relics in ground `IDLE` state
- `gate3_fusion_hud_preview_and_cast.png` — HUD Slot A (`BOMB`), Slot B (`ICE`), Active Fusion Preview (`Glacier Mine`), painterly orbiters, and fused projectile cast (`CRYO-NOVA SHATTER BOMB`)
- `gate3_codex_combos_gallery.png` — Discovered Drop Skill Alchemy Grail cards rendering matching 3D-to-ASCII relic portraits

## 1. Visual Craftsmanship Upgrade ("ASCII as a Painting Medium")
- **Module:** `src/game/drop_artifact_engine.mjs`
- Replaced flat diamond/circle drop markers (`drawGoldDiamond` and flat colored ground ellipses) with multi-part sculpted Three.js Citadel Relics (`buildDropRelic3DGroup`) baked via `rasterizeSkinnedRigToAscii128` (`cols: 28, rows: 24, pigmentQuality: 'enhanced'`).
- Each base relic uses 4–7 sculpted geometric components combining **Engraved Gold**, **Forged Obsidian**, **Iron Hoop**, and elemental **Flame / Crystal / Metal** materials with Z-buffer crevice occlusion and tonal pigment runs unpacked into LRU-cached Canvas2D stamps (`_RELIC_BAKE_CACHE`).
- Fused combinations add a dual-elemental gimbal ring, flanking resonance satellites, and primary+secondary crown geometry matching `resolveFullDropSkillSpec(skillA, skillB)`.

## 2. Six Deterministic Lifecycle States (`RELIC_LIFECYCLE_STATES`)
Implemented in `resolveDropRelicLifecycle(pk, tick)` and rendered via `drawDropRelicOnCanvas`:
1. **`SPAWN` (`life < 10`):** Converging materialization scale (`0.42 → 1.14`) and orbiting spark glyphs (`*`, `+`).
2. **`FORMATION` (`10 <= life < 26`):** Condensing rune ring (`28px → 16px`) and relic settling descent.
3. **`SETTLING` (`26 <= life < 44`):** Damped gravitational bounce on the Citadel obsidian stone plinth disc.
4. **`IDLE` (`44 <= life < maxLife - 45`):** Gentle harmonic hover (`sin((tick + life) * 0.09) * 3.5`), rotating 4-glyph plinth circle, and readable element tag (`Name [ID]`).
5. **`PICKUP` (`absorbingDropRelics` 18-frame suction arc):** Parabolic vacuum pull into Happi's hands (`combat_engine.mjs` + `arena_renderer.mjs`).
6. **`DISSOLUTION` (`rem <= 45`):** Alpha/scale fade and upward ember dispersion (`.`, `^`) before expiry.

## 3. Cross-Surface Visual Continuity
Verified identical baked 3D-to-ASCII identity (`getDropRelicStamp` / `renderDropRelicPortrait`) across all 6 game surfaces:
1. **Ground Drop Pickup** (`arena_renderer.mjs` -> `drawPickups`)
2. **Absorption Suction Trail** (`combat_engine.mjs` `absorbingDropRelics` -> `drawDropRelicOnCanvas`)
3. **HUD Slot A & Slot B Thumbnails** (`#hud-relic-canvas-a`, `#hud-relic-canvas-b` in `KIZUNA.html`)
4. **HUD Active Fusion Preview Crest** (`#chip-fusion-preview` / `#hud-relic-canvas-fusion`)
5. **Equipped Happi Orbital Relics** (`drawPlayerAstralOrbit` in `arena_renderer.mjs`)
6. **Codex Alchemy Grail Gallery** (`.codex-relic-canvas` in `KIZUNA.html`)
