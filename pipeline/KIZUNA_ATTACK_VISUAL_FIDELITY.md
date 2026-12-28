# KIZUNA — Attack Visual Fidelity & Material ASCII Calibration

## 1. Material Grammar Distribution (All 210 Boss Attacks)
Measured from `pipeline/video_lab/audit_210_parity.json`:

| Material Grammar | Boss Attack Count | Archetype | Key Visual Signature |
|---|---|---|---|
| `METAL` | 92 | `sword_crescent` | Sheathe glint anticipation, crisp blade arc, interlocking iron chain links (`O =`) |
| `POISON` | 21 | `venom_stinger` | Barbed stinger needle, bulbous venom sac, acid hiss droplets |
| `STONE` | 18 | `hammer_shockwave` | Heavy concussive wedge, rubble radial cleave |
| `VOID` | 16 | `void_wraith_eye` | Dark event-horizon core, tilted accretion ring, vertical slit eye |
| `LIGHTNING` | 11 | `lightning_rail` | Jagged plasma spear, deterministic branching arc (`z`, `N`) |
| `WATER` | 11 | `wind_needles` | Foam swirl anticipation, brine splash wave |
| `WIND` | 10 | `wind_needles` | Swept aerodynamic chevron, gale scatter |
| `FIRE` | 9 | `fireball_meteor` | Asymmetric teardrop comet, soot contrast rim, forked tongues, ash dissipation |
| `ICE` | 8 | `frost_lance` | Faceted hexagonal crystal spearhead, shatter crystal spray |
| `ELASTIC` | 7 | `arcane_orb` | Multi-strand vibrating Bungee Gum tether ribbons (Isoka) |
| `METEOR` | 4 | `fireball_meteor` | Descending sky-shadow telegraph, crater debris + scorch ash |
| `HOLY` | 3 | `holy_lance` | Winged gothic spear, cathedral flare |

## 2. Foundational Trio & Core Benchmarks
- **Isoka (`A05` Bungee 4-Turn / `A06` Snare Wall):** Elastic multi-strand undulating gum tether + snap recoil + square-turn predicted path.
- **Frost (`A01` Frost Bolt / `A05` Blizzard Hail):** Faceted ice lance + descending hail ground-shadow telegraphs.
- **Ronin (`A01` Iaijutsu / `A02` Windslash):** Hilt crossflash glint anticipation + swept horizontal blade crescent + crisp recovery.
- **Brinebeard (`A02` Chained Anchor):** Interlocking forged iron chain links (`O =`) spanning boss socket to anchor projectile.
- **King Wobble & Honey Bear (`A01`):** Heavy mallet/hammer windup ring + stone/shockwave dissipation.

## 3. Title Screen 1:1 Dense Painterly ASCII Verification
- **Plate:** `src/assets/ascii_plates/title_citadel.plate.json` (`230 × 96 = 22,080` cells, 453 palette colors, 5,337 semantic animated cells).
- **Lighting & Performance Law:** Zero canvas blur shadows, zero filter passes, zero per-frame gradients. Mid-tone gamma lift (`0.76`) baked once per resize into offscreen canvas; stepped dark veil behind left menu card.
- **Browser Check:** Verified via headless Chromium screenshot (`title_wave1_r2.png`) and `.webm` motion clip (`title_wave1_r1.webm`) with **0 console errors**.
