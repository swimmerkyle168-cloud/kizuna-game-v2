# KIZUNA — Whole-Game Blind Visual Readability Audit

Generated: 2026-12-21T10:16:30.057Z
Reference School (8 Games): Warcraft III · StarCraft II · Dota 2 · Diablo II · Diablo II: Resurrected — Reign of the Warlock · Path of Exile 2 · Secret of Mana · World of Warcraft

## 1. Executive Summary (Measured)

- **Boss Sprites Audited:** 30 (all 8 dirs loaded from live `.kpack.json`)
- **Boss Projectiles Audited (Blind):** 210
  - Legacy packs failing blind silhouette test: **71 / 210**
  - HD-ASCII companion pack passing blind silhouette test: **201 / 210**
- **Player Hero Forms Audited:** 14 (Sev + SevF × 7 forms × 8 dirs × 8 poses)
- **Mobs Audited:** 15
- **Drop Skills Audited:** 8 base + 36 combos (**44 total**)
- **Weapon Auto-Skills Audited:** 10
- **Equip Items Audited:** 233 (bottleneck: **9** shared `core_items` buckets)
- **Special Trait Spells Audited:** 233 (bottleneck: **12** shared `core_items` spell templates)
- **Engine Gaps Identified:** 11 (**7** fixed in this pass)

## 2. Screenshot Root Cause (Isoka / Sandbox Capture)

1. **Missing flying card sprite:** `drawBatch1ProjSprite` only read deleted `DATA.isokaProjectiles.families`, returning `false` so Isoka A01 drew only a thin pink vertical drop-stick with NO card attached.
2. **Tiny box field cards:** `STATE.isokaFieldCards` drew 20×28 `fillRect` boxes with `#1`/`#2` instead of bordered multi-row playing cards.
3. **Overlapping HUD text:** `FIELD OBSTRUCTIONS: 4/5` rendered across Isoka's torso; `[ DODGED · CLEAR ]` collided with `#2` over `Sev`.
4. **Thin tether lines:** A05/A06 Bungee Gum lines lacked dark outline + thick saturated band + white specular core (fixed using *Reign of the Warlock* Miasma Chain ribbon architecture).

## 3. Critical Boss Projectile Blind Audit (Sample Worst Legacy → HD-ASCII)

| Boss · Attack | Legacy (BEFORE) | Blind Verdict | HD-ASCII (CANDIDATE) | Blind Verdict | 8-Game Reference |
| :--- | :--- | :--- | :--- | :--- | :--- |
| frost.A03 | 0x0 (22) | FAIL | 28x22 (96) | PASS | Diablo II / Diablo II: ROTW: Meteor, Frozen Orb, Apocalypse & Ring of Fire |
| frost.A04 | 0x0 (22) | FAIL | 40x18 (92) | PASS | Diablo II / Warcraft III: Amazon Guided Arrow / Necromancer Bone Spear / Priestess Searing Arrow |
| frost.A05 | 0x0 (22) | FAIL | 40x18 (92) | PASS | Diablo II / Warcraft III: Amazon Guided Arrow / Necromancer Bone Spear / Priestess Searing Arrow |
| frost.A06 | 0x0 (22) | FAIL | 40x18 (92) | PASS | Diablo II / Warcraft III: Amazon Guided Arrow / Necromancer Bone Spear / Priestess Searing Arrow |
| ronin.A01 | 25x5 (51) | FAIL | 30x26 (87) | PASS | Diablo II: Reign of the Warlock / WC3: Blade Warp & Blademaster Mirror Slash |
| ronin.A02 | 25x5 (51) | FAIL | 30x26 (87) | PASS | Diablo II: Reign of the Warlock / WC3: Blade Warp & Blademaster Mirror Slash |
| ronin.A03 | 17x3 (46) | FAIL | 30x26 (87) | PASS | Diablo II: Reign of the Warlock / WC3: Blade Warp & Blademaster Mirror Slash |
| ronin.A04 | 12x3 (54) | FAIL | 26x22 (91) | PASS | Dota 2 / Warcraft III: Timbersaw Chakram & Huntress Moon Glaive |
| ronin.A05 | 17x3 (46) | FAIL | 30x26 (87) | PASS | Diablo II: Reign of the Warlock / WC3: Blade Warp & Blademaster Mirror Slash |
| ronin.A06 | 15x3 (54) | FAIL | 26x22 (91) | PASS | Diablo II: ROTW / Secret of Mana: Warlock Grimoire, Sigil of Death & Bardic Notes |
| ronin.A07 | 41x2 (51) | FAIL | 40x18 (85) | PASS | Diablo II / Warcraft III: Amazon Guided Arrow / Necromancer Bone Spear / Priestess Searing Arrow |
| isoka.A01 | 22x5 (60) | FAIL | 28x22 (84) | PASS | Diablo II: Reign of the Warlock / Warcraft III: Eldritch Mirrored Blades & Warden Fan of Knives |
| isoka.A02 | 16x5 (55) | FAIL | 28x22 (84) | PASS | Diablo II: Reign of the Warlock / Warcraft III: Eldritch Mirrored Blades & Warden Fan of Knives |
| isoka.A03 | 18x4 (55) | FAIL | 28x22 (84) | PASS | Diablo II: Reign of the Warlock / Warcraft III: Eldritch Mirrored Blades & Warden Fan of Knives |
| isoka.A04 | 25x4 (50) | FAIL | 28x22 (84) | PASS | Diablo II: Reign of the Warlock / Warcraft III: Eldritch Mirrored Blades & Warden Fan of Knives |
| isoka.A05 | 21x3 (47) | FAIL | 28x22 (92) | PASS | Diablo II: Reign of the Warlock: Miasma Chain (Chaos Tree tether) |
| isoka.A06 | 16x5 (50) | FAIL | 28x22 (92) | PASS | Diablo II: Reign of the Warlock: Miasma Chain (Chaos Tree tether) |
| isoka.A07 | 34x5 (60) | FAIL | 28x22 (92) | PASS | Diablo II: Reign of the Warlock / Warcraft III: Eldritch Mirrored Blades & Warden Fan of Knives |
| lina_reverse.A03 | 0x0 (22) | FAIL | 28x22 (96) | PASS | Diablo II / Diablo II: ROTW: Meteor, Frozen Orb, Apocalypse & Ring of Fire |
| vespa.A01 | 19x3 (59) | FAIL | 30x20 (96) | PASS | Warcraft III / StarCraft II: Carrion Swarm & Zerg Scourge/Mutalisk |
| vespa.A02 | 27x2 (51) | FAIL | 40x18 (85) | PASS | Diablo II / Warcraft III: Amazon Guided Arrow / Necromancer Bone Spear / Priestess Searing Arrow |
| vespa.A03 | 27x2 (51) | FAIL | 40x18 (85) | PASS | Diablo II / Warcraft III: Amazon Guided Arrow / Necromancer Bone Spear / Priestess Searing Arrow |
| vespa.A04 | 19x3 (59) | FAIL | 30x20 (96) | PASS | Warcraft III / StarCraft II: Carrion Swarm & Zerg Scourge/Mutalisk |
| vespa.A05 | 12x3 (54) | FAIL | 30x20 (96) | PASS | Warcraft III / StarCraft II: Carrion Swarm & Zerg Scourge/Mutalisk |
| vespa.A06 | 27x2 (51) | FAIL | 40x18 (85) | PASS | Diablo II / Warcraft III: Amazon Guided Arrow / Necromancer Bone Spear / Priestess Searing Arrow |
| vespa.A07 | 35x4 (59) | FAIL | 40x18 (92) | PASS | Diablo II / Warcraft III: Amazon Guided Arrow / Necromancer Bone Spear / Priestess Searing Arrow |
| brinebeard.A01 | 24x6 (80) | WARN | 32x24 (96) | PASS | Dota 2 / Warcraft III: Tidehunter Anchor Smash / Kunkka Ghostship |
| brinebeard.A02 | 24x6 (80) | WARN | 32x24 (96) | PASS | Dota 2 / Warcraft III: Tidehunter Anchor Smash / Kunkka Ghostship |
| brinebeard.A03 | 24x5 (59) | FAIL | 34x20 (85) | PASS | Dota 2 / Warcraft III: Tidehunter Anchor Smash / Kunkka Ghostship |
| brinebeard.A04 | 24x6 (80) | WARN | 32x24 (96) | PASS | Dota 2 / Warcraft III: Tidehunter Anchor Smash / Kunkka Ghostship |
| brinebeard.A05 | 31x6 (80) | WARN | 40x24 (96) | PASS | Dota 2 / Warcraft III: Tidehunter Anchor Smash / Kunkka Ghostship |
| brinebeard.A06 | 28x5 (51) | FAIL | 34x20 (85) | PASS | Dota 2 / Warcraft III: Tidehunter Anchor Smash / Kunkka Ghostship |
| brinebeard.A07 | 19x9 (79) | WARN | 28x22 (96) | PASS | Dota 2 / Warcraft III: Tidehunter Anchor Smash / Kunkka Ghostship |
| conductor.A02 | 18x5 (59) | FAIL | 26x22 (81) | WARN | Diablo II: ROTW / Secret of Mana: Warlock Grimoire, Sigil of Death & Bardic Notes |
| conductor.A03 | 24x5 (59) | FAIL | 26x22 (87) | PASS | Diablo II: ROTW / Secret of Mana: Warlock Grimoire, Sigil of Death & Bardic Notes |
| conductor.A04 | 18x4 (51) | FAIL | 26x22 (87) | PASS | Diablo II: ROTW / Secret of Mana: Warlock Grimoire, Sigil of Death & Bardic Notes |
| conductor.A05 | 22x5 (59) | FAIL | 26x22 (81) | WARN | Diablo II: ROTW / Secret of Mana: Warlock Grimoire, Sigil of Death & Bardic Notes |
| conductor.A06 | 19x5 (59) | FAIL | 26x22 (81) | WARN | Diablo II: ROTW / Secret of Mana: Warlock Grimoire, Sigil of Death & Bardic Notes |
| conductor.A07 | 22x1 (51) | FAIL | 40x18 (85) | PASS | Diablo II: ROTW / Secret of Mana: Warlock Grimoire, Sigil of Death & Bardic Notes |
| pip.A02 | 16x10 (49) | FAIL | 28x22 (96) | PASS | Diablo II / Diablo II: ROTW: Meteor, Frozen Orb, Apocalypse & Ring of Fire |
| pop.A02 | 16x10 (49) | FAIL | 28x22 (96) | PASS | Diablo II / Diablo II: ROTW: Meteor, Frozen Orb, Apocalypse & Ring of Fire |
| forge_crimson_hornet.A01 | 0x0 (22) | FAIL | 40x18 (92) | PASS | Warcraft III / StarCraft II: Carrion Swarm & Zerg Scourge/Mutalisk |
| forge_crimson_hornet.A02 | 0x0 (22) | FAIL | 40x18 (92) | PASS | Warcraft III / StarCraft II: Carrion Swarm & Zerg Scourge/Mutalisk |
| forge_crimson_hornet.A03 | 0x0 (22) | FAIL | 30x26 (87) | PASS | Warcraft III / StarCraft II: Carrion Swarm & Zerg Scourge/Mutalisk |
| forge_crimson_hornet.A04 | 0x0 (22) | FAIL | 30x20 (96) | PASS | Warcraft III / StarCraft II: Carrion Swarm & Zerg Scourge/Mutalisk |
