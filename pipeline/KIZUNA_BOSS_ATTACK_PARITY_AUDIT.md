# KIZUNA Full Boss Roster Combat Readability & Parity Audit (SNAPSHOT)

- Generated: 2026-12-20T12:45:36.429Z
- Canonical Bosses: 30 (24 Regular + 2 Twin Finale + 4 Secret/Excluded) — 0 Alias Double-Counting
- Total Attack Slots Audited: 210
- Universal 2.5D Engine Migration: **210/210 migrated** (0 unmigrated)
- Resolution Breakdown: SWEPT_MELEE=37, PROJECTILE=94, GROUND_AOE=62, PERSISTENT_FIELD=17, TARGETED_MELEE=0 (+ all ordinary mobs/elites/summons)
- Severity Distribution: P0=0, P1=0, P2=0, P3/PASS=210
- Roster Mean Telegraph/Collision IoU: 92.2% | Mean Precision: 92.4%
- Slots with Unwarned Damage (>5%): 0 | Oversized Warnings: 10 | Undersized Warnings: 0 | Timing Errors: 0 | Missing Visual Assets: 0

## Shared Root-Cause Breakdown
- **RC_J:EXCEL_SLOT_TBD_FLAGGED**: 22 slots
- **RC_G:OVERSIZED_TELEGRAPH_LOW_PRECISION**: 10 slots
- **RC_G:REACH_MISMATCH**: 1 slots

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
| frost (Frost Titan) | REGULAR_24 | YES | 0 | 0 | 0 | 78.4% | 78.4% | 0.99% |
| ronin (Ronin) | REGULAR_24 | YES | 0 | 0 | 0 | 76.6% | 76.8% | 2.94% |
| isoka (Isoka) | REGULAR_24 | NO | 0 | 0 | 0 | 92.0% | 92.5% | 3.92% |
| moonhowl (Moonhowl) | REGULAR_24 | YES | 0 | 0 | 0 | 93.1% | 93.2% | 1.19% |
| lina_reverse (Lina Reverse) | REGULAR_24 | YES | 0 | 0 | 0 | 75.2% | 75.7% | 4.59% |
| wobble (Wobble) | REGULAR_24 | NO | 0 | 0 | 0 | 98.4% | 99.0% | 3.49% |
| forge_crimson_hornet (Crimson Hornet) | REGULAR_24 | NO | 0 | 0 | 0 | 93.2% | 93.3% | 0.44% |
| forge_broodmother_widow (Broodmother Widow) | REGULAR_24 | NO | 0 | 0 | 0 | 93.6% | 93.7% | 0.42% |
| forge_scarab_juggernaut (Scarab Juggernaut) | REGULAR_24 | NO | 0 | 0 | 0 | 93.7% | 93.8% | 0.42% |
| honeybear (Honeybear) | REGULAR_24 | NO | 0 | 0 | 0 | 94.8% | 95.0% | 1.05% |
| vespa (Vespa) | REGULAR_24 | YES | 0 | 0 | 0 | 82.0% | 82.0% | 0% |
| gargantua (Gargantua) | REGULAR_24 | NO | 0 | 0 | 0 | 97.4% | 97.6% | 0.94% |
| conductor (The Conductor) | REGULAR_24 | NO | 0 | 0 | 0 | 91.4% | 91.5% | 0.28% |
| dreadnot (Dreadnought) | REGULAR_24 | NO | 0 | 0 | 0 | 96.7% | 96.7% | 0% |
| indie (Indie) | REGULAR_24 | NO | 0 | 0 | 0 | 97.1% | 97.7% | 5% |
| librarian (The Librarian) | REGULAR_24 | NO | 0 | 0 | 0 | 98.1% | 98.2% | 0.37% |
| brinebeard (Captain Brinebeard) | REGULAR_24 | YES | 0 | 0 | 0 | 93.1% | 93.4% | 3.08% |
| leviathan (Leviathan) | REGULAR_24 | NO | 0 | 0 | 0 | 95.4% | 95.6% | 0.84% |
| thorndjinn (Thorn Djinn) | REGULAR_24 | NO | 0 | 0 | 0 | 97.8% | 98.3% | 3.28% |
| bananqueen (Banan Queen) | REGULAR_24 | NO | 0 | 0 | 0 | 96.6% | 96.9% | 2.13% |
| sugarplum (Sugarplum) | REGULAR_24 | NO | 0 | 0 | 0 | 94.7% | 94.7% | 0.31% |
| sora (Sora) | REGULAR_24 | NO | 0 | 0 | 0 | 95.2% | 95.7% | 3.33% |
| starweaver (Starweaver) | REGULAR_24 | NO | 0 | 0 | 0 | 95.9% | 96.0% | 0.46% |
| timeoracle (Time Oracle) | REGULAR_24 | NO | 0 | 0 | 0 | 94.4% | 94.6% | 1.05% |
| pip (Pip (Solar Twin)) | TWIN_FINALE | NO | 0 | 0 | 0 | 88.1% | 88.2% | 0.41% |
| pop (Pop (Lunar Twin)) | TWIN_FINALE | NO | 0 | 0 | 0 | 87.8% | 87.9% | 0.53% |
| porkking (Pork King) | SECRET_OR_EXCLUDED | NO | 0 | 0 | 0 | 93.6% | 93.6% | 0.53% |
| hollowwarden (Hollow Warden) | SECRET_OR_EXCLUDED | NO | 0 | 0 | 0 | 92.5% | 92.5% | 0% |
| gatekeeper (Sora Gateguard) | SECRET_OR_EXCLUDED | NO | 0 | 0 | 0 | 94.3% | 94.4% | 0.4% |
| storm (Storm Sovereign) | SECRET_OR_EXCLUDED | NO | 0 | 0 | 0 | 93.8% | 93.8% | 0.38% |

## Top 40 Severity-Ranked Failures
| Rank | Boss | Attack | Severity | Score | IoU | Prec | Unwarned% | Root Causes |
|---:|---|---|---|---:|---:|---:|---:|---|
