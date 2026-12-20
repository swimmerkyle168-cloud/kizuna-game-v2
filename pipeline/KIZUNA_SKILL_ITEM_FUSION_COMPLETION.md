# KIZUNA Skill Fusion & 233-Item Completion Ledger

## Part I — Kirby 64 8-Base + 36-Pairwise Drop Skill Fusion Matrix
**Sources:** `src/game/contracts.mjs` (`KIRBY_8_DROP_SKILLS`, `KIRBY_COMBO_NAMES`), `src/game/player_projectiles_and_skills.mjs` (`BASE_DROP_SKILLS_8`, `DROP_SKILL_COMBINATIONS_36`, `resolveFullDropSkillSpec`), `src/game/combat_engine.mjs` (`seedCitadelExplorationProps`, projectile-prop handlers), `src/game/drop_artifact_engine.mjs`.

### 8 Base Drop Skills
Every base skill provides distinct 3D sculpted ASCII geometry, tactical cadence/mobility trade-offs, and Citadel arena prop interaction tags:
- **`FIRE` (`Pyre Lash`)**: Forged obsidian ember chalice; melts frost barriers, ignites `ember_vent` flares, breaches `cracked_cache`.
- **`ICE` (`Rime Shard`)**: Hexagonal frost monolith; quenches `ember_vent` hazards into healing/gold caches & freezes bosses.
- **`HOMING` (`Rift Seeker`)**: Abyssal astrolabe sphere; phase-bends around pillars to ping `rune_pylon` sigils cleanly.
- **`PIERCE` (`Volt Javelin`)**: Twin-conductor lightning spearhead; triggers `rune_pylon` conductors and shatters armored shields.
- **`TRI` (`Venom Barb`)**: Three-tine hydra trident crown; wide-fan crowd sweep & poison amplification.
- **`SPLIT` (`Prism Cutter`)**: Faceted kaleidoscope crystal; bounces off `shard_mirror` reflectors into multi-angle refractions.
- **`RAPID` (`Gale Fang`)**: Winged zephyr vane; high-cadence needle stream (`movementWhileAttacking: 1.0`).
- **`BOMB` (`Cinder Keg`)**: Iron-hooped siege mortar keg; heavy windup/weight trade-off, detonates `cracked_cache` secrets cleanly.

### 36 Pairwise Fusions (`8 self-doubled + 28 mixed = 36`)
All 36 combinations resolve deterministically via `resolveDropComboSpec(slotA, slotB)` and `resolveFullDropSkillSpec(slotA, slotB)` with:
1. Canonical combo title & dual-element palette blending (`palA` + `palB`)
2. Distinct projectile behavior matrix (`executeDropSkillRelease` + multi-stage `splitChildSpec` / shrapnel / seeker / frost / DoT rules)
3. Tactical movement/range trade-off metadata (`tacticalTradeoff`, `playstyle.defensiveCost`)
4. Citadel exploration prop interaction coverage (`cracked_cache`, `ember_vent`, `rune_pylon`, `shard_mirror`) across `boss_director.mjs` wave spawns.

### Gate 3 Verified Highlight Fusions
- **`ICE+BOMB` (`Glacier Mine` / `CRYO-NOVA SHATTER BOMB`)**: Verified HUD thumbnail continuity, `FIRE` button fused cast, orbital relic transition, and `ember_vent` / `cracked_cache` Citadel utility tags.
- **`SPLIT+RAPID` (`RICOCHET SHARD GATLING`)**: Verified dual-element resolver and `shard_mirror` bounce compatibility.
- **`PIERCE+BOMB` (`BUNKER-BUSTER WARHEAD`)**: Verified armor-piercing demolition fusion resolution and Codex Grail registration.

---

## Part II — 233-Item Deterministic Trait Contracts & 171 Unique Special Spells
**Modules:** `src/shared/item_spell_contracts.mjs` (non-destructive overlay over SHA-256 locked `src/shared/kizuna_items_db_233.mjs`), `src/game/loot_economy.mjs`, `src/game/combat_engine.mjs`.
**Exports:** `pipeline/KIZUNA_233_ITEMS_EXCEL_EXPORT.csv` and `pipeline/KIZUNA_233_ITEMS_EXCEL_EXPORT.json`.
*(Note: No external `.xlsx` / `.xls` / external 233-item `.csv` workbook exists in the workspace; exports are generated cleanly from the canonical locked database + deterministic trait contracts.)*

### 1. Catalog Coverage
- **Total Canonical Items Enforced:** `233 / 233` (`171 Unique`, `39 Set`, `23 Mythic`)
- **Unique Special Spell Execution Keys:** `233 / 233` (including `171 / 171` Uniques verified firing cleanly through `triggerSignatureSpell` without falling back to the generic 5-bolt fan)
- **Immutable Trait Preservation:** `enforceItemTraitContract(item)` guarantees that random stat rolls (`rollItemStats`) vary magnitudes cleanly within D2 bands while never overwriting or dropping canonical item traits, element, slot, set identity, or `specialSpell` contract.
- **Boss Hold Policy Preserved:** `Storm Sovereign` (`bossId: 'storm'`) remains `HELD / EXCEL_SLOT_TBD` (`maxPerRun: 0` in `boss_director.mjs`).

### 2. Mechanical Pattern Dispatch (`ITEM_SPECIAL_SPELL_PROFILES_233`)
Implemented distinct execution geometry in `triggerSignatureSpell`:
- **Radial & Multi-Ring:** `ring`, `ring8 x8` + `spawnRadialWavefront` + shield nova variants
- **Precision & Armor-Piercing:** `piercing`, `single` (element-tuned `explodeRadius`, `shatterOnEnd`, `splitOnImpact`)
- **Arcs, Fans & Waveforms:** `arc`, `fan`, `fan x2..x7`, `sinefan x5`, `zigzag`, `spiral`
- **Kinetic Return & Ricochet:** `boomerang` (both enemy & player return-to-caster leg supported), `bounce`, `bounce x3`
- **Telegraphs & Confinement:** `rain x3..x7`, `burst`, `burst2 x12`, `prison x8`
- **Autonomous Summons & Aura Relics:** `roamer`, `summon x1..x2`, `wolves x3`, `passive`, `aoeAttacker`

### 3. Deterministic Execution Order & Anti-Infinite-Loop Circuit Breaker
- **Slot Evaluation Order:** Fixed strictly to `DETERMINISTIC_EQUIP_ORDER = ['neck', 'leftArm', 'rightArm']`.
- **Circuit Breaker (`guardSpellTrigger`):** Enforces `MAX_SPELL_CHAIN_DEPTH = 2`, per-tick spell trigger cap `MAX_ITEM_SPELLS_PER_TICK = 4`, minimum cooldown floor `MIN_ITEM_SPELL_COOLDOWN_FRAMES = 90`, and same-spell re-entrancy block on cascaded triggers.

