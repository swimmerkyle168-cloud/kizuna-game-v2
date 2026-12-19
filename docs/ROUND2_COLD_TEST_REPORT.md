# KIZUNA — Cold-Test Round Two Verification Report

- **Date:** 2026-12-19
- **Verification Standard:** Evidence-only — verified fixes separated cleanly from held/deferred scope and unverified hardware/human sign-offs.

---

## 1. Verified Round 2 Fixes (Code, Cold Sheets, Unit Tests & Live Chromium)

### A. Player Projectiles & Drop Skills (`src/game/player_projectiles_and_skills.mjs`, `src/game/arena_renderer.mjs`)
- **Zero Player Telegraphs:** `drawTelegraphShape` in `arena_renderer.mjs` explicitly skips all `hb.owner === 'player'` hitboxes. Confirmed visually in `pipeline/cold_test_round2/live_wave1_projectiles.png` and `pipeline/cold_test_round2/live_skill_fight.png`.
- **Dense-ASCII Material Projectiles:** Rebuilt weapon projectiles (`Fist`, `Dagger`, `Sword`, `Axe`, `Hammer`, `Bow`, `Staff`, `Wand`) and all `6` Drop Skills (`FIRE`, `ICE`, `RAPID`, `TRI`, `PIERCE`, `ORB`) + `36` dynamic/fused combos as dense multi-row ASCII matrices (`>= 4–5` rows) matching boss sprite depth law (`origin -> formation -> material -> travel -> contact -> result`).
- **36 Combinations & 8 Elemental Reactions:** Full 6x6 combination matrix (`resolveFullDropSkillSpec`, `buildDynamicFusedCombo`) and 8 elemental reactions (`VAPORIZE`, `MELT`, `OVERLOAD`, `SUPERCONDUCT`, `ELECTRO_CHARGE`, `VENOM_IGNITE`, `SHATTER`, `CRYO_CORROSION`) implemented and tested. HUD `DROP B [2]` label updated to display `fullSpec.name` (e.g., `Hydra Stinger Crown` for `TRI+TRI`).
- **Dense-ASCII Floor Pickups & Aura Badges:** Floor Drop Skill pickups render as dense-ASCII glyphs (`[TRI] Venom Barb`, etc.), and active enemy elemental auras (`[POISON]`, `[ICE]`, etc.) render above affected mobs (`live_wave1_projectiles.png`).
- **Balanced 8 Skill-Carrying Mobs:** Wired Wave 1 skill-bearing mobs via `getDropSkillForMob(entityId)` returning canonical string skill IDs (`'FIRE'`, `'ICE'`, etc.) and `MOB_VS_PLAYER_SKILL_BALANCE` scaling (`speedMult`, `dmgMult`, `cadenceMult`).

### B. Shop, Gem Vendor & Economy (`src/game/boss_director.mjs`, `src/game/loot_economy.mjs`, `KIZUNA.html`)
- **Above-the-Fold 10-Offer Gem Vendor (`1440x900`):** Compacted `#screen-shop` and Sanctuary Merchant grid (`live_shop_gem_vendor.png`: `modalScrollH: 848`, `modalClientH: 842`, `vendorBottomPx: 863`, `offerCount: 10`).
- **Verified Dynamic Restock Flow in Live Chromium:** Before click `Restock (75g)` at `180g`; after click `105g` (`-75g`), button updated to `Restock (125g)`, status `"Vendor restocked (-75g)! Next restock: 125g"`.

### C. Sex-Tailored Character Creation & Presets (`src/game/save_codex.mjs`, `KIZUNA.html`)
- **Male (`sev`) & Female (`sevf`) Portraits (`272x284`):** Full-head and full-feet portrait framing (`live_cc_male.png`, `live_cc_female.png`) with 6 distinct sex-tailored presets each, distinct hair/adornment/mark catalogs (`Facial Hair / Mark` vs `Adornment / Mark`), and clean preset reset when switching hero base.

### D. Masked Bestiary & Grail (`src/game/save_codex.mjs`, `KIZUNA.html`)
- **All New Categories Masked Until Discovered:** Verified in live Chromium (`live_codex_masked.png`):
  - `Skill Carrier Bestiary`: `8` slots (`1/8` unmasked `Clockwork Railgunner` after Wave 1/10 encounter, `7/8` masked `???`).
  - `Drop Skill Alchemy Grail`: `36` slots (`0/36`, all masked `???`).
  - `Elemental Reactions Grail`: `8` slots (`0/8`, all masked `???`).
  - Existing Masked Codex: `30` Bosses (`2/30`), `6` Awakened Forms (`0/6`), `233` Named Items (`0/233`).

### E. Cold Sheets & Visual Assets (`scripts/generate_round2_cold_sheets.mjs`, `pipeline/cold_test_round2/`)
- Regenerated and inspected all 5 Round 2 cold sheets on pure `#000000` (effects off): `player_projectiles_2x.png`, `drop_skills_and_combos_2x.png`, `equipped_loadouts_3x.png`, plus live Chromium captures `live_cc_male.png`, `live_cc_female.png`, `live_wave1_projectiles.png`, `live_shop_gem_vendor.png`, `live_codex_masked.png`, `live_skill_fight.png`.
- Audited `233/233` item animations and regenerated Batch 2–5 boss evidence packs (`pipeline/cold_test_batch2/`–`batch5/`).

### F. Automated Pipeline & Engine Checks
- `node scripts/bake_lean_assets.mjs` -> `ok: true` (`32` packs, `210` telegraphs).
- `node scripts/verify_boss_telegraph_unity.mjs` -> `ok: true`, `210/210` passed, `benchmarkLocksIntact: true`.
- `node scripts/lan_two_machine_proof_harness.mjs` -> `ok: true`, `11` overlapping ticks, `0` hash mismatches.
- `node scripts/check_lean_budgets.mjs` -> `ok: true` (re-verified at final gate below).

---

## 2. Held / Deferred Scope (Untouched by Policy)

- **`CMP-02` Firestore Security Rules Deployment:** **ON HOLD** — not modified or deployed.
- **`EXCEL_SLOT_TBD` Deferred Boss/Lair Slots:** (`storm`, `porkking`, `hollowwarden`, `indie.A06`) — **DEFERRED**; no invented specs added.
- **Protected SHA-256 Locks:** `/pipeline/approved_protected_locks.json` and the 6 protected benchmark boss packs (`frost`, `ronin`, `moonhowl`, `lina_reverse`, `vespa`, `brinebeard`) preserved untouched (`benchmarkLocksIntact: true`).

---

## 3. Explicitly Unverified Items (Require External / Human Execution)

1. **Real Hardware GPU Frame Times:** **UNVERIFIED** — Only headless Chromium CPU software Skia timings exist (`Wave 10` transition max reduced from `7542.2 ms` to `2730.7 ms` in software mode; desktop GPU profiling required).
2. **Physical Two-Machine LAN Session:** **UNVERIFIED** — Requires two separate physical machines/devices on the same LAN running live co-op (`lan_two_machine_proof_harness.mjs` covers deterministic snapshot equivalence only).
3. **Human Boss Cold-Test Batch 1–5 Visual Sign-Off:** **UNVERIFIED** — Awaiting your visual review of Batch 1–5 and Round 2 cold sheets.
