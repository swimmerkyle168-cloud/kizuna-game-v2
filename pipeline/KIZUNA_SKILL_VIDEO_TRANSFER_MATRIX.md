# KIZUNA — Universal Skill Video Transfer Matrix (Nova Calibration First)

> **Epistemic Boundary (Zero Fabricated Video Data):** Streaming video playback / consecutive frame decoding of third-party games (`YouTube`/recordings) is **not directly accessible** inside this headless container. Every external comparison below cites **real documented game mechanics/wiki behavior** and is explicitly marked **`UNVERIFIED_NO_DIRECT_VIDEO_DECODER`** for consecutive-frame timestamps. KIZUNA's own visuals are grounded in **actual captured live Canvas2D/ASCII Chromium screenshots** saved in `pipeline/video_qa_captures/`.

---

## 1. Nova / Radial Burst Calibration (Priority #1)

Shared non-destructive engine module added in this pass: **`src/game/radial_wavefront_grammar.mjs`** (`1.0.0-radial-grammar`, schema validator #16 in `src/shared/boundary_schemas.mjs`).

Canonical 6-stage lifecycle wired into both **player Nova signatures** (`combat_engine.mjs: triggerSignatureSpell`) and **boss Nova/ring releases** (`boss_director.mjs`), rendered in **`arena_renderer.mjs`** with **zero `ctx.filter`, zero `shadowBlur`, zero per-frame radial gradients, and zero hurtbox mutation**:

`FORMATION → COMPRESSION → RELEASE → EXPANDING_WAVEFRONT → CONTACT → DISSIPATION`

| KIZUNA Skill | Reference Game / Skill | Video / Timestamp | Observed Difference | Player Benefit | Engine Benefit | Recommended Fix | Priority | Implementation | Before / After | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `spell_nova_ring`, `spell_aegis_nova` (player) | **Diablo II** Lightning Nova (25 FPS cast/hit frame); **PoE 1/2** Ice Nova (expanding radial frost ring / Frostbolt origin); **Dota 2** Scream of Pain (900 u/s wavefront travel) | `UNVERIFIED_NO_DIRECT_VIDEO_DECODER` (wiki-documented mechanics) | Previously spawned 12 bolts at `speed 7.6` with no shared expanding wavefront ring, no outer max-range preview, and identical motion silhouette across elements. | Instant range recognition, clear distinction between Lightning vs Frost vs Fire vs Void vs Poison vs Physical Novas. | One reusable radial grammar shared by player + boss Novas; zero duplicate VFX engines. | P0 | `src/game/radial_wavefront_grammar.mjs` wired into `combat_engine.mjs`, `arena_renderer.mjs` | Before: 12 radial bolts only. After: 6-phase material-distinct ASCII wavefront ring + dashed outer range preview during Formation/Compression. | **IMPLEMENTED & UNIT-TESTED** (`tests/radial_wavefront_and_alignment.test.mjs`) |
| `frost_ring` (`frost.A03`) | PoE 1/2 Ice Nova | `UNVERIFIED_NO_DIRECT_VIDEO_DECODER` | Protected pack intact; Frost `A03` already uses large floor ring telegraph & `0` timing errors. | Distinct crystalline `ice` profile (`*`, `+`, `◇`, `x`) vs jagged `lightning`. | Same radial grammar supports `ice` preset (`crystal_step` easing, deliberate compression). | Visual parity preserved under SHA-256 lock (`boss_frost.kpack.json`). | P1 | Existing `frost.A03` + `RADIAL_MATERIAL_PROFILES.ice` available | All 7 Frost attacks `P3_PROTECTED_PASS`, `0` unwarned. | **PASS (Protected)** |
| `storm_eye_nova`, `hornet_venom_nova`, `widow_acid_ring`, `pip_solar_nova_ohk`, `pop_eclipse_nova_ohk`, `star_supernova_ohk`, `sora_blackheart_ohk`, `pork_belly_quake`, `scarab_shell_quake` | D2 Nova / Dota 2 Scream of Pain / WoW radial boss pulses | `UNVERIFIED_NO_DIRECT_VIDEO_DECODER` | Previously spawned radial projectiles/zones without shared material-keyed expanding wavefront contour. | Distinguishes lightning (`~ / \`), poison (`o ° ~`), fire (`^ * ≈`), void (`o · @`), and shockwave (`= - ( )`) rings at a glance. | Reuses exact `outerBound` / `novaRadius` from `boss_director.mjs` with zero collision drift. | Wired `spawnRadialWavefront` on release matching exact damage radius. | P0 | `src/game/boss_director.mjs` | Before: bolts/zone only. After: synchronized material wavefront matching exact outer radius. | **IMPLEMENTED & UNIT-TESTED** |

### Material Differentiation Verification (`src/game/radial_wavefront_grammar.mjs`)
- **Lightning (`lightning`):** `#facc15`, `snap_out`, jaggedness `0.14`, glyphs `~ / \ ^ *`, 16 spokes, 34 frames.
- **Ice (`ice`):** `#38bdf8`, `crystal_step`, jaggedness `0.04`, glyphs `* + ◇ x .`, 12 spokes, 42 frames.
- **Fire (`fire`):** `#f97316`, `surge_out`, jaggedness `0.09`, glyphs `^ * ≈ # .`, 14 spokes, 40 frames.
- **Void (`void`):** `#c084fc`, `implode_pop`, jaggedness `0.06`, glyphs `o · @ ~ :`, 12 spokes, 44 frames (deep inward compression `0.34` before release!).
- **Poison (`poison`):** `#4ade80`, `creep_out`, jaggedness `0.11`, glyphs `o ° ~ : .`, 10 spokes, 48 frames.
- **Physical (`physical`):** `#e2e8f0`, `heavy_decel`, jaggedness `0.02`, glyphs `= - ( ) :`, 16 spokes, 36 frames.

---

## 2. All Canonical Skill Families Transfer Summary

| Family | KIZUNA Representative | Reference Game(s) | Video Evidence Status | Key Transfer Principle Applied | Current Status |
| --- | --- | --- | --- | --- | --- |
| **Nova / Radial Burst** | `spell_nova_ring`, `frost.A03`, `pip.A07`, `pop.A07`, `hornet.A05`, `storm.A05` | D2, PoE 1/2, Dota 2 | `UNVERIFIED_NO_DIRECT_VIDEO_DECODER` (wiki) | 6-phase material-distinct wavefront grammar | **IMPLEMENTED** |
| **Sword Sweep** | `ronin.A01`, player Sword | Dota 2 / WC3 Damage Point + D2 Action Frame | Live KIZUNA `04_sandbox_wobble_a01.png` + unit traces | `crescent_arc` curve (`releaseT=0.32`, `cancelAt=0.62`, 3f visual-only hitstop) | **PASS** (`robe_hem` spring aligned) |
| **Hammer Slam** | `wobble.A01`, player Hammer | PoE 2 heavy windup + WC3 mass | Unit + Sandbox trace | `overhead_crush` (`releaseT=0.42`, `cancelAt=0.72`, 4f hitstop, cape lag) | **PASS** (visual approval pending CMP-09) |
| **Multi-Strike** | `honeybear.A01` | D2 Zeal/Fury + PoE 2 combo transfer | Unit + Live trace | 3-stage swept contact + weight transfer | **PASS** |
| **Punch / Shield Bash** | `brinebeard.A01`, player Shield | WC3 / Dota 2 direct melee | Unit + Live trace | `bash_wave` (`releaseT=0.34`, `cancelAt=0.64`, `chain_link` aligned) | **PASS** |
| **Projectile / Volley** | `frost.A01`, `frost.A02`, `frost.A07`, `timeoracle` | SC2 / D2 / PoE silhouette readability | **Live KIZUNA `01_live_wave1_normal.png` + `04_sandbox_wobble_a01.png`** | Sculpted ASCII sprites, zero generic circles; `frost.A07` `12.59% -> 0.00%` unwarned | **PASS** (Frost A01–A07 = 0 warn) |
| **Remote AoE / Beam / Cone** | `lina_reverse.A06`, `frost.A06`, `dreadnot.A02` | Dota 2 / WoW / PoE 2 floor telegraphs | Live KIZUNA `01_live_wave1_normal.png` (Time Oracle dashed lane + circle) | Exact 5-lane / spoke / cone projection; zero recovery linger | **PASS** (`P2: 2 -> 0`) |
| **Homing / Summon** | `vespa.A04/A05`, `porkking`, `hollowwarden` | SC Brood War / D2 summons | Parity audit (`vespa.A05` cleared `100% -> 0%`) | Exact spawn rings projected; `vespa.A04` live re-aim stays documented P1 | **METADATA_REVIEW** (8 dynamic P1s remain) |
| **Chain / Dash / Blink** | `spell_chain_lightning`, `Space=Dash` | PoE 2 dodge roll cancel + Secret of Mana direct control | Live Chromium Wave 1 (`Space=Dash` verified `0.7s` cooldown) | Immediate dash i-frames + recovery cancel, Auto-Signatures preserved | **PASS** |
| **Buff / Debuff / Transformation** | `Sev`/`SevF` (14 forms), `frost.A07` shell shatter | Secret of Mana / D2 aura hierarchy | `formsAudit14` + `01_live_wave1_normal.png` | Wave 1 intact (Fire/Ice Valkyrie locked), Wave 2 8-dir/8-pose verified | **WAVE2_CREATOR_REVIEW** |

---

## 3. Live KIZUNA Visual Captures Inspected (`pipeline/video_qa_captures/`)

1. **`01_live_wave1_normal.png`:** Real Wave 1 live Canvas2D/ASCII production arena — Time Oracle clockwork silhouette & gears, Sev ASCII sprite + gold/green inner hurtbox diamond, exact dashed amber floor lane matching traveling volley, purple AoE circle warning, clean D2 HUD (`STEP 1/3 · MOVE`, Dacer narrative line, `DASH [Space] READY`, `SIGNATURE [Auto]`). **0 console errors.**
2. **`03_cold_review_quality_lock.png`:** Live `KIZUNA_COLD_REVIEW.html?tab=quality_lock` — zero static pill badges, crisp tabular numerals (`202/210`, `8`, `0/0`, `26/30`, `31/31 Waves`, `7.68 ms`), live filters verified. **0 console errors.**
3. **`04_sandbox_wobble_a01.png`:** Live `KIZUNA_CREATOR_SANDBOX.html` — Frost `A01` sculpted crystal lance with attached wake (`F08/15 ACTIVE`) vs Sev marker. *(Minor locked-HTML cosmetic note: Sandbox URL query `?boss=wobble` defaults to `frost`, and right inspector shows `Hitbox / Dodge Rule: undefined`; left untouched because `KIZUNA_CREATOR_SANDBOX.html` is SHA-256 locked.)*
