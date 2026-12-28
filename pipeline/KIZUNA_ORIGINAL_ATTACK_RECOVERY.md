# KIZUNA — Original Attack Recovery & Excel Parity Report

**Generated:** 2026-12-21  
**Gate Legend:** `SOURCE_RECOVERED` · `EXCEL_MATCHED` · `ENGINE_SUPPORTED` · `ART_RESTORED` · `ANIMATION_VERIFIED` · `COLLISION_VERIFIED` · `TELEGRAPH_VERIFIED` · `PRODUCTION_VIDEO_VERIFIED` · `CREATOR_APPROVED` · `SOURCE_MISSING` · `UNVERIFIED`

## Priority Vertical-Slice Restoration (Isoka, Ronin, Frost, Brinebeard)
| Boss | Attack | Excel Contract | Runtime Fix Applied | Honest Gate Status |
|---|---|---|---|---|
| **Isoka** | A01 Razor Suit Card | 6th card recalls 5 field cards & clears walls | Recall now clears both `isoka_planted_card` and `isoka_bungee_wall` zones | `EXCEL_MATCHED` / `ENGINE_SUPPORTED` / `COLLISION_VERIFIED` |
| **Isoka** | A03 Blessed Hammer | 1 set of 9 cards spiraling out, orbiting 5.0s | Added sustained `orbitMode` (`orbitHoverFrames: 300`, 9 cards exact) | `EXCEL_MATCHED` / `ENGINE_SUPPORTED` / `ANIMATION_VERIFIED` |
| **Isoka** | A05 Bungee 4-Turn Card | 4 sharp 90° turns across 5 full-length legs | Upgraded preview telegraph to 5 legs, projectile to `bungeeTurnsLeft: 4`, pink elastic wake rendered | `EXCEL_MATCHED` / `ENGINE_SUPPORTED` / `TELEGRAPH_VERIFIED` |
| **Isoka** | A06 Bungee Gum Snare Wall | Smart `<4` card injection; never throw 6th; 15s wall physically stops & roots 1.0s | Connected all field cards with quivering harmonic pink walls; physically halts movement/dash + applies 60f `ROOT` | `EXCEL_MATCHED` / `ENGINE_SUPPORTED` / `COLLISION_VERIFIED` |
| **Brinebeard** | A02 Chained Anchor | Hook launches with visible chain, latches & reels player back | Added articulated iron chain-link tether rendering + `hookPullCasterId` Dota 2 Pudge Meat Hook pullback reel | `EXCEL_MATCHED` / `ENGINE_SUPPORTED` / `COLLISION_VERIFIED` |
| **Frost** | A04 / A05 / A06 | 3-gap 224px barrier, 186px 10s Blizzard, 5-spire 460px line | Protected benchmark `.kpack.json` preserved untouched; all 3 verified by parity tests | `SOURCE_RECOVERED` / `EXCEL_MATCHED` / `COLLISION_VERIFIED` |
| **Ronin** | A01–A07 | Iaijutsu dash corridor, yumi, shuriken, caltrops | Protected `.kpack.json` preserved untouched; **note:** A04 (6 vs Excel 3) and A06 (6 vs Excel 3) deltas flagged honestly below pending creator decision | `SOURCE_RECOVERED` / `ART_RESTORED` / `UNVERIFIED` (A04/A06 count delta) |

## Remaining Full-Roster Status (210-Attack Matrix)
- **External creator cold-test video comparisons:** `UNVERIFIED` (no video binaries in workspace).
- **Protected benchmark `.kpack.json` packs:** Preserved SHA-256 identical (`boss_frost`, `boss_ronin`, `boss_brinebeard`, `boss_lina_reverse`, `boss_vespa`, `boss_moonhowl`).
- **Generic replacement policy:** Zero canonical `.kpack.json` boss projectiles replaced by generic circles; missing assets continue to surface explicit diagnostic markers.
