---
name: anvil2d-master-art-department
description: Master Art Department constitution covering functional architecture, settlement resource logic, circulation, historical stratigraphy, ECO-E2..E5 flora/fauna ecology, lore placement, cinematic geography, source-art forensics, and Lina/Frost/Ronin benchmark bounds.
---

# Anvil2D Master Art Department

> **Canonical Scope:** Owns art direction, functional world architecture, ecology, lore placement, two-tier cinematics, and source-art forensics under `.github/skills/`. Shader internals live in `webgl2-micro-ascii-shader-and-rle-streaming`; live browser gating lives in `visual-qa-verification`; decoded video forensics live in `kizuna-video-reference-craft`.

## Triggers
- Authoring or auditing Citadel/biome architecture, hydrology, settlements, flora/fauna placement (`ECO-E5`), lore props, Tier 1–2 cinematics, boss/hero source rigs, projectiles, or telegraphs.
- Reviewing Lina, Frost, Ronin, or capeless Happi visual parity against `pipeline/approved_boss_baselines.json`.

## Core Workflow
1. **Inspect Source-to-Composite (`ART-0` Trace):** Trace `CONCEPT -> SOURCE -> MATERIAL -> RIG -> ANIMATION -> ASCII BAKE -> KPACK -> GPU RENDER -> COMPOSITE` before touching shaders or packs.
2. **Ground Architecture & Ecology First:** Validate settlement function, water drainage, circulation lanes (`>= 96–140px`), and `evaluatePlantPlacement()` constraints (`src/shared/ecosystem_placement_rules.mjs`) before placing geometry or flora.
3. **Preserve Tier 1–2 Geography:** Stage Tier 1 (`src/game/cinematics_tutorial.mjs`) smoothly through `Stage 0 -> Twilight -> Chasm -> Citadel Gate` with `cutsceneCam.blendToOrtho`; keep Tier 2 MP4s (`src/engine/cinema_video_player.mjs`) strictly for landmark act hinges.
4. **Verify Across 3 Authorities:** Run structural checks, hand off to `visual-qa-verification` for multi-frame capture, and never self-certify creator verdicts.

## Non-Duplicated Invariants
- **Benchmarks & Non-Locked Upgrade Freedom:** `ronin`, `brinebeard`, `frost` (`139px` body, `HERO_TARGET_FROST_RATIO = 0.72`), `lina_reverse`, `vespa`, and `moonhowl` `.kpack.json` packs are SHA-256 sprite benchmarks—never block upgrades to non-locked projectiles, item spells, biomes, or WebGL2 actors. Track Frost's `108×60` KPACK remediation cleanly without unapproved overwrite.
- **Ecology & Historical Craft:** Zero random scattering; `light < 0.08` forbids photosynthetic flora (`deep_dark_vault_shadows` allows fungi only); `amber_catacombs` keeps `hasFoliage: false`.
- **Canon & 3-Authority Split:** Capeless **`Happi`** default (`backProp: 'none'`); `8-petal` Five-Sign Rose Window; `Storm Sovereign` (`stormpeak_tbd`) remains `HELD / EXCEL_SLOT_TBD`; strictly separate `TECH_VERIFIED | VISUAL_VERIFIED | CREATOR_APPROVED`.

## Reference Manuals (`references/`)
- **World Synthesis:** [`references/architecture_ecology_and_cinematic_geography.md`](references/architecture_ecology_and_cinematic_geography.md) (functional architecture, settlements, circulation, 5 history strata, `ECO-E2..E5`, lore, Tier 1 geography, `ART-0` forensics)
- **Cinematics & Craft:** [`references/two_tier_cinematics_and_direction.md`](references/two_tier_cinematics_and_direction.md) · [`references/citadel_architectural_craft_and_biomes.md`](references/citadel_architectural_craft_and_biomes.md) · [`references/art_design_engineering_premortem.md`](references/art_design_engineering_premortem.md)
- **Culture & Masters:** [`references/preferred_artists.md`](references/preferred_artists.md) · [`references/global_world_history.md`](references/global_world_history.md) · [`references/fashion_armour_metallurgy.md`](references/fashion_armour_metallurgy.md) · [`references/weapons_and_martial_culture.md`](references/weapons_and_martial_culture.md) · [`references/wuxia_research.md`](references/wuxia_research.md) · [`references/xianxia_research.md`](references/xianxia_research.md)
- **Combat VFX & Encounters:** [`references/diablo2_skill_visuals.md`](references/diablo2_skill_visuals.md) · [`references/arpg_skill_visuals_d2_poe.md`](references/arpg_skill_visuals_d2_poe.md) · [`references/projectile_telegraph_patterns.md`](references/projectile_telegraph_patterns.md) · [`references/wow_raid_mechanics_classic_to_cata_sod.md`](references/wow_raid_mechanics_classic_to_cata_sod.md) · [`references/wow_cataclysm_raid_mechanics.md`](references/wow_cataclysm_raid_mechanics.md)
- **Cross-Skill Pointers (Replaces Legacy Unmounted Wave-6 Docs):** Living ASCII rules -> [`../anvil2d-living-art-direction/SKILL.md`](../anvil2d-living-art-direction/SKILL.md); Gate verification -> [`../visual-qa-verification/SKILL.md`](../visual-qa-verification/SKILL.md); Attack footage -> [`../../../pipeline/video_lab/REFERENCE_ATTACK_ANALYSIS.md`](../../../pipeline/video_lab/REFERENCE_ATTACK_ANALYSIS.md). Unmounted external plates stay tagged `NOT_MOUNTED_ON_DISK`.

## Failure Modes & Output Contract
- **Failure Modes:** Canvas2D title/arena sprite bypasses with gradient shadows or `'screen'` blowout; straight CAD stairs/ruins; subterranean lilypads or out-of-biome flora; claiming external video knowledge without mounted plates.
- **Output / Checkpoint Contract:** Report `DOMAIN_SCOPE | EVIDENCE_REFS | BENCHMARK_IMPACT | ECO_CINEMA_CHECKS | AUTHORITY_STATUS (TECH/VISUAL/CREATOR)` and sync `PROJECT_CURRENT_STATE.json` / `src/forge/candidate_compare_ledger.mjs` (never mutate locked baselines silently).
