# KIZUNA Unique & UP Item Visual & Data Completeness Audit

- **Canonical Definition of UP Items**: `Unique`, `Set`, and `Mythic` (**233 items** across 9 base classes).
- **Legacy Artwork State**: All 233 items previously mapped to just **9** generic templates in `core_items.kpack.json`.
- **Modernized Component Atlas (`src/game/item_art_engine.mjs`)**: **233 / 233** distinct component-level signatures (**0** collisions).
- **Boss-Owned Relics Linked**: **90** signature items linked explicitly to their boss motif & tooltip origin.
- **Lore / Flavor Text Coverage**: **233 / 233** populated.
- **Incomplete Canonical Spell Flags (`INCOMPLETE_UNIQUE_ITEM_DATA`)**: **12** items currently lack a `specialSpell` entry in `kizuna_items_db_233.mjs` (never fabricated): `abysspearl`, `hollowkey`, `inkwell`, `keyward`, `seedpouch`, `wardenlens`, `anchorchain`, `brasskey`, `ironplating`, `mountainshard`, `sugarwand`, `pipsgrin`.

## 5 Calibration Items
1. **starter_citadel_blade** (Ordinary Weapon) — Type: `Sword`, Shape: `straight_fullered`, Guard: `t_bar`, Material: `forged_steel`, Aura: `none`. Clean Citadel steel arming sword with wrapped leather grip and zero aura.
2. **pyrebrand** (Unique Weapon) — Type: `Sword`, Shape: `flamberge_wave`, Guard: `horned_bronze`, Material: `obsidian_volcanic`, Aura: `embers`. Flamberge volcanic-obsidian sword with horned bronze guard; unmistakable wavy silhouette even with Aura OFF.
3. **sunfire_spear** (UP Item (Mythic)) — Type: `Spear`, Shape: `solar_pike`, Guard: `solar_disk`, Material: `tarnished_gold`, Aura: `corona`. Asymmetric phoenix-barbed solar halberd-spear with engraved sun-disk collar.
4. **frostlance** (Boss-Owned Relic (Frost)) — Type: `Spear`, Shape: `crystal_lance`, Guard: `snowflake_collar`, Material: `frost_crystal`, Aura: `shards`. Glacial Maiden boss relic featuring cleaved ice spire geometry and snowflake silver collar.
5. **voidgrasp** (Aura-Heavy Magical Item (Pop)) — Type: `Wand`, Shape: `void_claw_prism`, Guard: `twin_prongs`, Material: `void_onyx`, Aura: `rings`. Twin clawed brass/onyx wand cradling a suspended void prism and floating ring — readable with Aura OFF.
