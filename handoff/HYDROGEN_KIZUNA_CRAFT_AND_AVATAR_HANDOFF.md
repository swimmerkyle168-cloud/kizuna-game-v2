# Hydrogen Handoff — KIZUNA Global Craftsmanship & Hero Avatar Calibration (Wave 1)

**Status:** `EXECUTED_PASS_PENDING_CREATOR_REVIEW`  
**Scope:** Track B (`pipeline/KIZUNA_GLOBAL_CRAFT_REFERENCE_LIBRARY.json`, `src/game/item_art_engine.mjs`) & Track C (`models/pack/core_heroes.kpack.json`, `src/game/hero_avatar_rig.mjs`)

## 1. Item Craftsmanship Engine
- **Reference Library:** `pipeline/KIZUNA_GLOBAL_CRAFT_REFERENCE_LIBRARY.json` encodes 8 global craftsmanship traditions (`tiffany_architectural`, `westwood_nana_punk`, `cartier_panthere_sculptural`, `etruscan_goldsmithing`, `mughal_kundan_meenakari`, `japanese_sword_fittings`, `akan_senegalese_goldwork`, `gia_mechanical_settings`) with `direct_copy_prohibited: true`.
- **Metallurgy & Mechanical Stone Settings:** `item_art_engine.mjs` adds `shakudo_patina`, `shibuichi_silver`, and `kundan_gold` finishes, `drawMechanicalStoneSetting` (`prong`, `bezel`, `kundan`, `channel`, `flush`), and cultural surface overlays inside the Aura-OFF physical pass.
- **8 Blind Calibration Items (`CALIBRATION_8_RECIPES`):** `seppukublade`, `twinfangdagger`, `glacierstaff`, `portcullis`, `gildedbow`, `hourglasspendant`, `frostlance`, `voidgrasp` — all 8 craft traditions represented, `233/233` Aura-OFF unique renders, `0` collisions, and `maxSameClassIoU < 0.80`.

## 2. Priority Hero Avatar Rig Reconstruction
- **Reconstructed Forms (`models/pack/core_heroes.kpack.json`):**
  - `hero_sev_base` (`humanoid_vanguard_male`): Broad pauldrons, V-taper armored cuirass, unarmed clean hands.
  - `hero_sevf_base` (`humanoid_bladedancer_female`): Distinct female anatomy — slender shoulders, cinched waist, flared pleated battle skirt, flowing twin hair plumes (`IoU 0.684` vs `hero_sev_base`).
  - `hero_sev_werewolf` & `hero_sevf_werewolf` (`hunched_digitigrade_beast`): Locked body plan with hunched lupine spine, heavy shaggy mane, elongated clawed forelimbs, bent digitigrade hind legs, projecting muzzle, and swept tail (`IoU 0.453` vs `hero_sev_base`).
- **Preserved Forms:** Fire/Ice Valkyrie wings (`hero_sev_sunfire`, `hero_sevf_sunfire`, `hero_sev_ice`, `hero_sevf_ice`) preserved byte-intact with verified socket bindings.
- **8-State Rig (`src/game/hero_avatar_rig.mjs`):** Supports `idle`, `walk`, `dash`, `attack_melee`, `attack_cast`, `hit_react`, `dead`, and `transform`, plus `getHeroEquipmentSockets` and Werewolf beast scale (`0.48x` vs `0.42x` humanoid baseline).

## Next Gate
Inspect all 3 calibration tracks at `/KIZUNA_COLD_REVIEW.html`, `/forge`, and `/kizuna` before approving Wave 2 full-catalog and remaining-form rollout.
