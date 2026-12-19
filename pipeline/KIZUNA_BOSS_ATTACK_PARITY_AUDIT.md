# KIZUNA Full Boss Roster Combat Readability & Parity Audit (AFTER)

- Generated: 2026-12-19T02:18:40.298Z
- Canonical Bosses: 30 (24 Regular + 2 Twin Finale + 4 Secret/Excluded) — 0 Alias Double-Counting
- Total Attack Slots Audited: 210
- Universal 2.5D Engine Migration: **210/210 migrated** (0 unmigrated)
- Resolution Breakdown: SWEPT_MELEE=37, PROJECTILE=94, GROUND_AOE=62, PERSISTENT_FIELD=17, TARGETED_MELEE=0 (+ all ordinary mobs/elites/summons)
- Severity Distribution: P0=0, P1=20, P2=1, P3/PASS=189
- Roster Mean Telegraph/Collision IoU: 89.0% | Mean Precision: 90.6%
- Slots with Unwarned Damage (>5%): 20 | Oversized Warnings: 16 | Undersized Warnings: 17 | Timing Errors: 0 | Missing Visual Assets: 0

## Shared Root-Cause Breakdown
- **RC_J:EXCEL_SLOT_TBD_FLAGGED**: 22 slots
- **RC_B:UNWARNED_DAMAGE**: 20 slots
- **RC_G:OVERSIZED_TELEGRAPH_LOW_PRECISION**: 16 slots
- **RC_G:REACH_MISMATCH**: 11 slots

## Protected Benchmark SHA-256 Verification
- **ronin**: INTACT (`572cbdde79b740978973cc7104c028cdfd3aac5d34d34b8cebedfe0edc9ba907`)
- **brinebeard**: INTACT (`b98d1d5d8af1e99d99793b40d04b89b02b7381685ee610fcdb6eb559319079af`)
- **frost**: INTACT (`ae140520cd6dadde8137e5b139acba4fbe78af740d3d5b033446a23ea6f3d551`)
- **lina_reverse**: INTACT (`65c834dbe8f993c841df58a7d338cfcf3297187d104b8840769f3529913d37ec`)
- **vespa**: INTACT (`e9cf16341eee6f505bbda651cec42c7770f778a90257017c2e90cca02db553cb`)
- **moonhowl**: INTACT (`b98b6347855e5f3a87922e5458e09fac05817a2a40456b0ee56c0c5bafa3d189`)

## Boss-by-Boss Summary
| Boss | Group | Protected | P0 | P1 | P2 | Mean IoU | Mean Prec | Max Unwarned% |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| frost (Frost Titan) | REGULAR_24 | YES | 0 | 2 | 0 | 79.6% | 86.4% | 43.35% |
| ronin (Ronin) | REGULAR_24 | YES | 0 | 4 | 0 | 41.3% | 48.6% | 96.08% |
| isoka (Isoka) | REGULAR_24 | NO | 0 | 0 | 0 | 90.0% | 90.5% | 3.92% |
| moonhowl (Moonhowl) | REGULAR_24 | YES | 0 | 3 | 0 | 81.8% | 86.4% | 18.75% |
| lina_reverse (Lina Reverse) | REGULAR_24 | YES | 0 | 4 | 0 | 64.0% | 75.3% | 70.22% |
| wobble (Wobble) | REGULAR_24 | NO | 0 | 0 | 0 | 98.4% | 99.0% | 3.49% |
| forge_crimson_hornet (Crimson Hornet) | REGULAR_24 | NO | 0 | 0 | 0 | 93.2% | 93.3% | 0.44% |
| forge_broodmother_widow (Broodmother Widow) | REGULAR_24 | NO | 0 | 0 | 0 | 93.6% | 93.7% | 0.42% |
| forge_scarab_juggernaut (Scarab Juggernaut) | REGULAR_24 | NO | 0 | 0 | 0 | 93.7% | 93.8% | 0.42% |
| honeybear (Honeybear) | REGULAR_24 | NO | 0 | 0 | 0 | 94.8% | 95.0% | 1.05% |
| vespa (Vespa) | REGULAR_24 | YES | 0 | 4 | 0 | 57.0% | 65.0% | 100% |
| gargantua (Gargantua) | REGULAR_24 | NO | 0 | 0 | 0 | 97.4% | 97.6% | 0.94% |
| conductor (The Conductor) | REGULAR_24 | NO | 0 | 0 | 0 | 91.4% | 91.5% | 0.28% |
| dreadnot (Dreadnought) | REGULAR_24 | NO | 0 | 0 | 0 | 97.0% | 97.0% | 0% |
| indie (Indie) | REGULAR_24 | NO | 0 | 0 | 1 | 93.5% | 93.5% | 0% |
| librarian (The Librarian) | REGULAR_24 | NO | 0 | 0 | 0 | 98.1% | 98.2% | 0.37% |
| brinebeard (Captain Brinebeard) | REGULAR_24 | YES | 0 | 3 | 0 | 78.6% | 84.0% | 44.29% |
| leviathan (Leviathan) | REGULAR_24 | NO | 0 | 0 | 0 | 95.4% | 95.6% | 0.84% |
| thorndjinn (Thorn Djinn) | REGULAR_24 | NO | 0 | 0 | 0 | 97.8% | 98.3% | 3.28% |
| bananqueen (Banan Queen) | REGULAR_24 | NO | 0 | 0 | 0 | 96.6% | 96.9% | 2.13% |
| sugarplum (Sugarplum) | REGULAR_24 | NO | 0 | 0 | 0 | 94.7% | 94.7% | 0.31% |
| sora (Sora) | REGULAR_24 | NO | 0 | 0 | 0 | 95.2% | 95.7% | 3.33% |
| starweaver (Starweaver) | REGULAR_24 | NO | 0 | 0 | 0 | 96.9% | 97.0% | 0.46% |
| timeoracle (Time Oracle) | REGULAR_24 | NO | 0 | 0 | 0 | 94.4% | 94.6% | 1.05% |
| pip (Pip (Solar Twin)) | TWIN_FINALE | NO | 0 | 0 | 0 | 90.2% | 90.2% | 0.41% |
| pop (Pop (Lunar Twin)) | TWIN_FINALE | NO | 0 | 0 | 0 | 90.5% | 90.7% | 0.53% |
| porkking (Pork King) | SECRET_OR_EXCLUDED | NO | 0 | 0 | 0 | 93.6% | 93.6% | 0.53% |
| hollowwarden (Hollow Warden) | SECRET_OR_EXCLUDED | NO | 0 | 0 | 0 | 92.5% | 92.5% | 0% |
| gatekeeper (Sora Gateguard) | SECRET_OR_EXCLUDED | NO | 0 | 0 | 0 | 94.3% | 94.4% | 0.4% |
| storm (Storm Sovereign) | SECRET_OR_EXCLUDED | NO | 0 | 0 | 0 | 93.8% | 93.8% | 0.38% |

## Top 40 Severity-Ranked Failures
| Rank | Boss | Attack | Severity | Score | IoU | Prec | Unwarned% | Root Causes |
|---:|---|---|---|---:|---:|---:|---:|---|
| 1 | vespa | A05 (1-HP Killable Suicide Bee Swarm) | P1_BENCHMARK_PARITY | 99 | 0.0% | 0.0% | 100% | RC_B:UNWARNED_DAMAGE_100%; RC_G:OVERSIZED_TELEGRAPH_LOW_PRECISION_0%; RC_G:REACH_MISMATCH_436_VS_81px |
| 2 | ronin | A04 (6-Chakram / Shuriken Cone) | P1_BENCHMARK_PARITY | 95 | 12.9% | 20.8% | 74.73% | RC_B:UNWARNED_DAMAGE_74.73%; RC_G:OVERSIZED_TELEGRAPH_LOW_PRECISION_21%; RC_G:REACH_MISMATCH_342_VS_490px |
| 3 | vespa | A04 (3 Hovering Side-Turret Bees) | P1_BENCHMARK_PARITY | 93 | 18.0% | 25.2% | 61.49% | RC_B:UNWARNED_DAMAGE_61.49%; RC_G:OVERSIZED_TELEGRAPH_LOW_PRECISION_25%; RC_G:REACH_MISMATCH_342_VS_657px |
| 4 | lina_reverse | A06 (Twin Dragon-Breath 5-Way Sunlance) | P1_BENCHMARK_PARITY | 85 | 22.6% | 48.2% | 70.22% | RC_B:UNWARNED_DAMAGE_70.22%; RC_G:OVERSIZED_TELEGRAPH_LOW_PRECISION_48%; RC_G:REACH_MISMATCH_342_VS_918px |
| 5 | lina_reverse | A02 (Sovereign Radial Sunburst) | P1_BENCHMARK_PARITY | 84 | 26.3% | 32.7% | 42.59% | RC_B:UNWARNED_DAMAGE_42.59%; RC_G:OVERSIZED_TELEGRAPH_LOW_PRECISION_33%; RC_G:REACH_MISMATCH_262_VS_470px |
| 6 | frost | A02 (Frost Orb Shatter) | P1_BENCHMARK_PARITY | 83 | 28.0% | 35.6% | 43.35% | RC_B:UNWARNED_DAMAGE_43.35%; RC_G:OVERSIZED_TELEGRAPH_LOW_PRECISION_36%; RC_G:REACH_MISMATCH_474_VS_632px |
| 7 | ronin | A03 (3 Staggered Windslashes) | P1_BENCHMARK_PARITY | 79 | 3.5% | 4.8% | 88.52% | RC_B:UNWARNED_DAMAGE_88.52%; RC_G:OVERSIZED_TELEGRAPH_LOW_PRECISION_5% |
| 8 | ronin | A06 (Caltrop Spike Traps (10s)) | P1_BENCHMARK_PARITY | 73 | 3.6% | 27.6% | 96.08% | RC_B:UNWARNED_DAMAGE_96.08%; RC_G:OVERSIZED_TELEGRAPH_LOW_PRECISION_28% |
| 9 | vespa | A01 (3-Bee Slinky Loop Formation) | P1_BENCHMARK_PARITY | 73 | 26.5% | 29.6% | 28.72% | RC_B:UNWARNED_DAMAGE_28.72%; RC_G:OVERSIZED_TELEGRAPH_LOW_PRECISION_30%; RC_G:REACH_MISMATCH_342_VS_446px |
| 10 | brinebeard | A06 (Crashing Tsunami Tidal Wave) | P1_BENCHMARK_PARITY | 71 | 45.5% | 71.2% | 44.29% | RC_B:UNWARNED_DAMAGE_44.29%; RC_G:OVERSIZED_TELEGRAPH_LOW_PRECISION_71%; RC_G:REACH_MISMATCH_342_VS_534px |
| 11 | lina_reverse | A07 (Supernova Phoenix Rebirth OHK) | P1_BENCHMARK_PARITY | 57 | 59.4% | 100.0% | 40.56% | RC_B:UNWARNED_DAMAGE_40.56%; RC_G:REACH_MISMATCH_262_VS_443px |
| 12 | vespa | A06 (Triple Stinger Dash Lunge) | P1_BENCHMARK_PARITY | 56 | 60.5% | 100.0% | 39.53% | RC_B:UNWARNED_DAMAGE_39.53%; RC_G:REACH_MISMATCH_290_VS_472px |
| 13 | frost | A07 (Central Crystal Iceberg OHK) | P1_BENCHMARK_PARITY | 54 | 62.5% | 100.0% | 37.53% | RC_B:UNWARNED_DAMAGE_37.53%; RC_G:REACH_MISMATCH_460_VS_650px |
| 14 | moonhowl | A01 (Cyclone Wind Chakrams) | P1_BENCHMARK_PARITY | 39 | 30.7% | 32.3% | 14.12% | RC_B:UNWARNED_DAMAGE_14.12%; RC_G:OVERSIZED_TELEGRAPH_LOW_PRECISION_32% |
| 15 | brinebeard | A04 (3-Turn Whirlwind Anchor) | P1_BENCHMARK_PARITY | 29 | 38.9% | 39.9% | 6.25% | RC_B:UNWARNED_DAMAGE_6.25%; RC_G:OVERSIZED_TELEGRAPH_LOW_PRECISION_40% |
| 16 | moonhowl | A02 (Sonic Howl Sound Beam) | P1_BENCHMARK_PARITY | 17 | 81.3% | 100.0% | 18.75% | RC_B:UNWARNED_DAMAGE_18.75% |
| 17 | ronin | A05 (Omnislash 3x Dash) | P1_BENCHMARK_PARITY | 16 | 81.9% | 100.0% | 18.06% | RC_B:UNWARNED_DAMAGE_18.06% |
| 18 | indie | A02 (Red Grapple Pull Whip) | P2_MEDIUM | 13 | 65.6% | 65.6% | 0% | RC_G:OVERSIZED_TELEGRAPH_LOW_PRECISION_66% |
| 19 | brinebeard | A05 (Pirate Ship Crosshair Barrage) | P1_BENCHMARK_PARITY | 9 | 89.6% | 100.0% | 10.43% | RC_B:UNWARNED_DAMAGE_10.43% |
| 20 | moonhowl | A04 (Multi-Stage Double Claw) | P1_BENCHMARK_PARITY | 8 | 91.4% | 100.0% | 8.61% | RC_B:UNWARNED_DAMAGE_8.61% |
| 21 | lina_reverse | A04 (Sovereign Magma Meteor Shower) | P1_BENCHMARK_PARITY | 6 | 93.6% | 100.0% | 6.42% | RC_B:UNWARNED_DAMAGE_6.42% |
