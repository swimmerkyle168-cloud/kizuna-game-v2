# KIZUNA Track C — Dense Sprite Integration & Authority Audit

- **Total Inspected `DENSE_*.json` Files:** 1728 (`t=0` literal: 748, `t=1` 8x8 tile-atlas: 980 [322 exact, 658 with omitted TILE8 tokens])
- **Adapted Runtime Pack:** `models/pack/core_secrets.kpack.json` (32 entities, 1120 KB)
- **Alias Normalization:** `pyre` → `lina_reverse` (`boss_lina_reverse`)
- **Authority Gate (`BLOCKED_AUTHORITY`):** Frost Maiden / Crystal Warden swap skipped; `boss_frost.kpack.json` and `frost_full_body_ascii_golden_v1.json` untouched.

| Entity ID | Source Dense File | Status | Dims | Decoded Cells / Color Array | Omitted TILE8 Tokens |
|---|---|---|---|---|---|
| `gatekeeper` | `DENSE_GATEKEEPER.json` | ADAPTED_EXACT | 48x80 | 1701 / 1701 | None |
| `gatekeeper_proj` | `DENSE_BOSSPROJ_GATEKEEPER.json` | ADAPTED_EXACT | 32x32 | 695 / 695 | None |
| `jamina` | `DENSE_JAMINA.json` | ADAPTED_WITH_OMITTED_TILE8_GAPS | 48x100 | 2517 / 2523 | Eg, Aq |
| `feather` | `DENSE_FEATHER.json` | ADAPTED_EXACT | 32x24 | 309 / 309 | None |
| `sign_echo` | `DENSE_SIGN_ECHO.json` | ADAPTED_EXACT | 32x32 | 379 / 379 | None |
| `sign_gate` | `DENSE_SIGN_GATE.json` | ADAPTED_EXACT | 32x32 | 404 / 404 | None |
| `sign_petal` | `DENSE_SIGN_PETAL.json` | ADAPTED_WITH_OMITTED_TILE8_GAPS | 32x32 | 393 / 397 | JI, DY |
| `sign_quill` | `DENSE_SIGN_QUILL.json` | ADAPTED_EXACT | 32x32 | 258 / 258 | None |
| `sign_ribbon` | `DENSE_SIGN_RIBBON.json` | ADAPTED_EXACT | 32x32 | 287 / 287 | None |
| `stone_storm` | `DENSE_TRIGGER_RUNE.json` | ADAPTED_EXACT | 32x32 | 572 / 572 | None |
| `porkking_seal` | `DENSE_PORKKING_MUDBLOB.json` | ADAPTED_EXACT | 32x32 | 497 / 497 | None |
| `door` | `DENSE_DOOR.json` | ADAPTED_EXACT | 32x32 | 569 / 569 | None |
| `dropskill_orb` | `DENSE_PICKUP_ORB.json` | ADAPTED_WITH_OMITTED_TILE8_GAPS | 32x32 | 594 / 601 | La |
| `dropskill_fire` | `DENSE_DROPSKILL_FIRE.json` | ADAPTED_WITH_OMITTED_TILE8_GAPS | 32x32 | 389 / 393 | As, EJ, Aw |
| `dropskill_ice` | `DENSE_DROPSKILL_ICE.json` | ADAPTED_EXACT | 32x32 | 284 / 284 | None |
| `dropskill_homing` | `DENSE_DROPSKILL_HOMING.json` | ADAPTED_WITH_OMITTED_TILE8_GAPS | 32x32 | 369 / 373 | PR |
| `dropskill_pierce` | `DENSE_DROPSKILL_PIERCE.json` | ADAPTED_EXACT | 32x32 | 165 / 165 | None |
| `dropskill_tri` | `DENSE_DROPSKILL_TRI.json` | ADAPTED_EXACT | 32x32 | 377 / 377 | None |
| `dropskill_split` | `DENSE_DROPSKILL_SPLIT.json` | ADAPTED_EXACT | 32x32 | 284 / 284 | None |
| `dropskill_rapid` | `DENSE_DROPSKILL_RAPID.json` | ADAPTED_EXACT | 32x32 | 246 / 246 | None |
| `dropskill_bomb` | `DENSE_DROPSKILL_BOMB.json` | ADAPTED_WITH_OMITTED_TILE8_GAPS | 32x32 | 285 / 289 | Ba, E2 |
| `pickup_gold` | `DENSE_PICKUP_GOLD.json` | ADAPTED_EXACT | 32x32 | 564 / 564 | None |
| `pickup_gem` | `DENSE_PICKUP_GEM.json` | ADAPTED_WITH_OMITTED_TILE8_GAPS | 32x32 | 467 / 471 | BP, Bz |
| `pickup_gift` | `DENSE_PICKUP_GIFT.json` | ADAPTED_EXACT | 32x32 | 697 / 697 | None |
| `pickup_heart` | `DENSE_PICKUP_HEART.json` | ADAPTED_WITH_OMITTED_TILE8_GAPS | 32x32 | 588 / 592 | F$, Mz |
| `hero_sevf_ref` | `DENSE_SEVF.json` | ADAPTED_WITH_OMITTED_TILE8_GAPS | 48x100 | 2199 / 2206 | As, Cg, At, Aq |
| `hero_sevice_ref` | `DENSE_SEVICE.json` | ADAPTED_EXACT | 48x100 | 3614 / 3614 | None |
| `hero_sevsun_ref` | `DENSE_SEVSUN.json` | ADAPTED_EXACT | 48x100 | 3188 / 3188 | None |
| `hero_sevswarm_ref` | `DENSE_SEVSWARM.json` | ADAPTED_EXACT | 48x100 | 3484 / 3484 | None |
| `hero_sevtempest_ref` | `DENSE_SEVTEMPEST.json` | ADAPTED_EXACT | 48x100 | 3733 / 3733 | None |
| `hero_sevwolf_ref` | `DENSE_SEVWOLF.json` | ADAPTED_WITH_OMITTED_TILE8_GAPS | 48x100 | 2928 / 2931 | CU, Bg |
| `hero_sevvoid_ref` | `DENSE_SEVVOID.json` | ADAPTED_WITH_OMITTED_TILE8_GAPS | 48x100 | 2678 / 2687 | Dj, CP, At, BJ, BV |
