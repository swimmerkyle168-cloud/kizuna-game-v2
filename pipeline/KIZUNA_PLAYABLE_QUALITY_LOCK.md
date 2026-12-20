# KIZUNA — Playable Quality Lock & 6-Phase Reference Motion Proof

**Schema:** `1.0.0-quality-lock`  
**Structured Data:** `pipeline/KIZUNA_PLAYABLE_QUALITY_LOCK.json`  
**Enhancement Policy:** *Protect the Art, Do Not Freeze the Engine* (`1.0.0-nondestructive`)  
**Interactive Review View:** `KIZUNA_COLD_REVIEW.html?tab=quality_lock`

---

## 1. Engine Integration Verdict (Single Authoritative Runtime)

**Verdict: PASS** — Zero duplicate simulation authority, zero legacy `kizuna-2-handoff` imports, zero circular dependencies.

| Module | Authority / Responsibility | Status |
| --- | --- | --- |
| `universal_animation_controller.mjs` | 15-state FSM & 12 distinct weapon-class phase curves | PASS |
| `attack_spatial_contract.mjs` | 2.5D swept contact, elevationZ bands & semantic body sockets | PASS |
| `boss_enhancement_layer.mjs` | Non-destructive runtime overlay (6/6 SHA-256 hash-verified) | PASS |
| `combat_engine.mjs` | 60 Hz simulation, damage, `SPACE = DASH`, automatic signatures | PASS |
| `boss_director.mjs` | 30-boss AI, 210 canonical attacks, exact telegraph projection | PASS |
| `hero_avatar_rig.mjs` | 14-form Sev / SevF scales, foot anchor & socket aliases | PASS |
| `arena_renderer.mjs` + `terrain_arena_system.mjs` | Static cached 5-biome + 3-secret ASCII arena renderer | PASS |

---

## 2. 6-Phase Animation & Reference Comparison Matrix

Ground truth combines **live KIZUNA 60 Hz timeline/curve evaluations** (zero fabricated measurements) against **documented reference timing architectures**:
- **Diablo II:** 25 FPS tick rate, Action Frame vs total FPA, Faster Hit Recovery (FHR) stun-lock thresholds.
- **Dota 2 & Warcraft III: TFT:** Uncancellable Damage/Attack Point vs cancellable Backswing; proportional Attack Speed scaling.
- **Path of Exile 1 vs 2:** High-density clarity (PoE1) vs deliberate boss anticipation, dodge-roll animation cancel & recovery punish windows (PoE2).
- **StarCraft / SC2 & Secret of Mana:** Silhouette frame economy, direct sprite control, recognizable unit identity.
- **Midway of Madness:** Wave/shop progression & cooperative pacing design reference.

| Attack Class | KIZUNA Target | Curve / Release / Cancel | Windup · Active · Recovery | Hitstop (Visual Only) | Root Disp. | Reference Grounding & Finding | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **Sword** | Ronin A01 (`Iaijutsu`) | `crescent_arc` · `0.32` · `0.62` | `F00-F05` · `F06-F09` · `F10-F15` | `3f` (0f whiff) | `+88px` | Matches WC3/Dota Damage Point (~32%) + cancellable backswing; swept capsule hits TORSO cleanly. Minor spring label nuance (`cloth_cape` vs `robe_hem`). | PASS |
| **Hammer** | King Wobble A01 (`Mallet Swipe`) | `overhead_crush` · `0.42` · `0.72` | `F00-F05` · `F06-F09` · `F10-F15` | `4f` (0f whiff) | `+64px` | Matches PoE2 heavy-weapon telegraph weight & punish window; `cloth_cape` spring lags & whips cleanly (CMP-09 visual approval pending). | PASS |
| **Multi-Strike** | Honey Bear A01 (`Fury Swipes`) | `overhead_crush` · `0.42` · `0.72` | `F00-F03` · `F04-F12` · `F13-F15` | `3f` (0f whiff) | `+72px` | Diablo II-style multi-hit active envelope across 3 swipes; `fur_mane` secondary spring verified; Sev/SevF 2.5D fair. | PASS |
| **Punch** | Brinebeard A01 (`Anchor Punch`) | `bash_wave` · `0.34` · `0.64` | `F00-F05` · `F06-F10` · `F11-F15` | `3f` (0f whiff) | `+68px` | Crisp WC3/Dota brawl timing with straight anchor return axis. Minor spring label nuance (`cloth_cape` vs `chain_link`). | PASS |
| **Projectile** | Frost A02 & A07 (`Orb Shatter` & `Crystal`) | `arcane_bloom` · `0.38` · `0.64` | `F00-F05` · `F06-F10` · `F11-F15` | `2f` | `null` | **A07 CLEARED this pass** (8 fragment spokes widened `15px → 26px`); A02 warns flight + shatter ring (`0.99%` unw.). Frost A01–A07 = `0warn`. | PASS |
| **Remote AoE** | Lina Reverse A06 (`5-Way Sunlance`) | `arcane_bloom` · `0.38` · `0.64` | `F00-F05` · `F06-F10` · `F11-F15` | `2f` | `null` | 5 exact lane capsules replace blunt wedge (`0.00%` unwarned, IoU `0.226 → 0.803`). Lina A01–A07 = `0warn`. | PASS |
| **Player Melee** | Sev / SevF Melee, Dash & Auto-Sigs | 12 weapon curves (`0.32` base) | `F00-F05` · `F06-F09` · `F10-F15` | `2f` (0f whiff) | Input-driven | Secret of Mana direct control + live `SPACE = DASH` (`0.7s` cd verified in Chromium) + `autoSignaturesCast = 1`. Wave 1 locked; Wave 2 awaits CMP-10. | PASS |

---

## 3. Full 210-Attack Boss Parity Summary (Post-`frost.A07` Fix)

- **Baseline (`24ec929`):** `P0: 0` · `P1_HIGH: 19` · `P2_MEDIUM: 2` · `P3_PASS: 189` · `avgIoU: 0.886` · `avgPrec: 0.900`
- **Current Quality Lock:** **`P0: 0` · `P1_HIGH: 8` · `P2_MEDIUM: 0` · `P3_PASS: 202 (96.2%)`** · **`avgIoU: 0.909`** · **`avgPrec: 0.914`** · **`timingErrorSlots: 0`** · **`missingVisualAssetSlots: 0`**
- **Bosses at 0 warnings:** **`26 / 30`** bosses clean across all 7 attacks (`frost`, `lina_reverse`, `wobble`, `honeybear`, `isoka`, `dreadnot`, `gargantua`, `conductor`, `indie`, `librarian`, `leviathan`, `thorndjinn`, `bananqueen`, `sugarplum`, `sora`, `starweaver`, `timeoracle`, `pip`, `pop`, `porkking`, `hollowwarden`, `gatekeeper`, `storm*`, plus 3 Forge insect bosses).
- **Protected SHA-256 locks:** **`6 / 6` intact** (`ronin`, `brinebeard`, `frost`, `lina_reverse`, `vespa`, `moonhowl`).
- **Remaining 8 `P1_BENCHMARK_PARITY` slots:** All dynamic multi-beat re-aims, curved boomerang/sinusoidal waves, or throw splash edges on 4 protected bosses (`ronin.A03/A05`, `moonhowl.A01/A04`, `vespa.A01/A04/A06`, `brinebeard.A05`). Note `ronin.A05` improved `14.14% → 12.90%`, `moonhowl.A04` `6.95% → 6.53%`, and `vespa.A06` `29.31% → 26.77%` with `precision = 1.0`.

---

## 4. Entity Compatibility Matrix Summary (`72` Tracked Entities)

- **`PASS`:** `58` (25 clean bosses, 15 mobs/elites, 3 Forge insect bosses, 8 Wave 1 hero forms, 5 secret/portal anchors, 2 summons/player sigs)
- **`METADATA_FIX`:** `5` (`ronin`, `moonhowl`, `vespa`, `brinebeard` dynamic re-aim warnings + `vespa_turret_bee`)
- **`ART_REVIEW`:** `9` (`storm` + `stone_storm` + `portal_storm` held as `EXCEL_SLOT_TBD`, plus 6 deferred Wave 2 hero forms: `swarm`, `tempest`, `void` × M/F)
- **`MISSING`:** `0`

---

## 5. Terrain, Dungeons & Live 31-Level + NG+ Browser Journey

- **Terrain:** 5 Citadel biomes (`obsidian_courtyard`, `amber_catacombs`, `sunken_foundry`, `briar_abyss`, `astral_sanctum`) + 3 secret specs (`hollow_tristram`, `pork_hearth`, `stormpeak_tbd` held `maxPerRun: 0`). **`31 / 31` standard waves pass dodge clearance (`minRemainingMarginPx: 180`)**.
- **Live Chromium Journey (`0` Console Errors, `0` Warnings):**
  - Title Screen → Save Files (**3 slots**) → Opening / Char Create (`Sev` / `SevF`) → Tutorial: **PASS**
  - Wave 1 Playing → `autoSignaturesCast: 1` · `SPACE = DASH` verified (`DASH [Space]0.7s`) · `missingAssets: []` · `genericCircleFallbacks: 0` · `cachedBitmaps: 98/128 (45.1/96 MB)` · `avgMs: 7.68 ms` (`p50: 4.0 ms`, `p95: 36.6 ms` during initial raster burst) · `heap: 77.63 MB`: **PASS**
  - Sanctuary Outpost Shop → `Cinder Blade ★★` side-by-side hover comparison viewport-clamped (`rightOk: true`, `bottomOk: true`): **PASS**
  - Wave 31 Finale → Victory (`end-ngplus-btn: Enter NG+1 (Level 1)`), `avgMs: 7.33 ms`, `heap: 92.89 MB`, `missingAssets: []`: **PASS**
  - **NG+1 Entry** → `gameState: "playing"`, `wave: 1`, `ngPlus: 1`, `audioMotif: "whip_spark"`, `missingAssets: []`: **PASS**

*Honest caveat:* Headless container timings are NOT hardware integrated-GPU soak results. Runbooks A–F (`docs/EXTERNAL_VERIFICATION_RUNBOOKS.md`) govern real hardware iGPU soak, physical 2-PC Wi-Fi/LAN, 5–10 human playtests, JDK Firestore Emulator, cross-browser/gamepad matrix, and CDN gzip/brotli headers.

---

## 6. Exact Unresolved Decisions & External Gates

1. `HOLD-STORM`: **Storm Sovereign** remains strictly `HELD EXCEL_SLOT_TBD` (`stormpeak_tbd.maxPerRun === 0`).
2. `REVIEW-CMP10`: 6 deferred Wave 2 hero forms (`swarm`, `tempest`, `void` × Sev/SevF) await Creator sign-off.
3. `REVIEW-CMP09`: King Wobble cape secondary motion visual sign-off pending.
4. `REVIEW-CMP06-07`: Audio (30 motifs) and Citadel narrative sign-off pending in `#unified-review-queue`.
5. `REVIEW-SPRING-LABEL`: Align `cloth_cape` vs `robe_hem`/`chain_link` cosmetic label names on `ronin` and `brinebeard`.
6. `EXT-RUNBOOKS`: Execute Runbooks A–F externally prior to Gold Release (`G12`).
