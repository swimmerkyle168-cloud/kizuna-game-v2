# ANVIL2D / KIZUNA — Creator Package AI Integration Plan

> **Generated:** `2026-12-28T12:58:05.901Z` · **Schema:** `1.0.0` · **Package SHA-256:** `8d493ef7d1d54667419551a10e9a5088217c4c9d80d3c7075ff58643ec0154aa`

## 1. Validated Asset Summary

- **Asset ID:** `obsidian_warden`
- **Asset Type:** `BOSS`
- **Display Name:** Obsidian Warden
- **Validation Status:** **PASS**
- **3-Way Merge Status:** `CLEAN_NEW_ASSET`
- **38° Projection & Scale Parity:** `bakePitchDeg=38`, `scaleMultiplierVsFrost=1.05` (`146px`)

## 2. Creator Edits Preserved

- **Explicit Edit Log Entries:** 6
  - `#1` `components.nodes[id=node_part_wing_feather_2]` (add_part_catalog): `null` -> `"part_wing_feather"`
  - `#2` `components.nodes[id=node_part_pauldron_plate_3]` (add_part_catalog): `null` -> `"part_pauldron_plate"`
  - `#3` `components.nodes[id=node_part_blade_katana_4]` (add_part_catalog): `null` -> `"part_blade_katana"`
  - `#4` `materials.rampId` (material_ramp_change): `"FIRE"` -> `"VOID"`
  - `#5` `attacks.A01` (author_attack_and_material): `{"attackClass":"PROJECTILE","clipId":"clip_a01_strike","damage":24,"durFrames":64,"elevationZ...` -> `{"damage":38,"element":"FIRE","name":"Abyssal Ember Lance","speedPxPerFrame":10}`
  - `#6` `attacks.A01` (author_attack_and_material): `{"attackClass":"PROJECTILE","clipId":"clip_a01_strike","damage":38,"durFrames":64,"elevationZ...` -> `{"damage":44,"element":"FIRE","name":"Abyssal Ember Lance","speedPxPerFrame":10}`
- **Auto-Merged Creator Field Paths (220):** `animations[id=clip_a01_strike].durationSec`, `animations[id=clip_a01_strike].fps`, `animations[id=clip_a01_strike].id`, `animations[id=clip_a01_strike].keyframes`, `animations[id=clip_a01_strike].label`, `animations[id=clip_a01_strike].loopMode`, `animations[id=clip_a01_strike].stages10`, `animations[id=clip_idle].durationSec`, `animations[id=clip_idle].fps`, `animations[id=clip_idle].id`, `animations[id=clip_idle].keyframes`, `animations[id=clip_idle].label`, `animations[id=clip_idle].loopMode`, `animations[id=clip_idle].stages10`, `attacks.A01.attackClass`, `attacks.A01.clipId`, `attacks.A01.damage`, `attacks.A01.durFrames`, `attacks.A01.elevationZ`, `attacks.A01.fireFrame`, ...

## 3. Dependencies & Missing Items

- **Missing Dependencies:** None (10 declared dependencies verified).

## 4. 3-Way Conflict Manifest

- **Conflicts:** `0` — safe for clean registration without overwriting any creator or production work.

## 5. Linked Creator Cold-Test Notes

- **BOSS · Obsidian Warden** (`KEEP_CANDIDATE`): Offline boss silhouette & ember lance speed feel crisp vs Happi.

## 6. Exact Production Registration Steps

1. Verify `validateCreatorAssetPackage(pkg, { registry: DEFAULT_FORGE_ASSET_REGISTRY })` returns `ok: true` with zero missing dependencies.
2. Register asset via `registerCreatorPackageInRegistry(mergedPackage, DEFAULT_FORGE_ASSET_REGISTRY)` preserving 38° projection and Frost-anchored scale.
3. Sync boss attack slots (`attacks`) & projectiles (`projectiles`) with `attack_spatial_contract.mjs` and `telegraph_truth.mjs`, then run `node scripts/verify_38deg_projection_unity.mjs`.
4. Merge linked `reviewNotes` into `pipeline/CREATOR_COLD_TEST_NOTES.json` + `.md` and run `npm run lint` + targeted verification tests.
