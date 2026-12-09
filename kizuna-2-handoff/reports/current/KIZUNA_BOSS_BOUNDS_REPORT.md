# KIZUNA Universal Boss Bounds Audit Report

- **Generated:** 2026-12-07T01:15:03.867Z
- **Overall Gate Status:** **PASS**
- **Live Game Untouched (`KIZUNA_Complete_Edition.html`):** YES (`88a9c5ef86016f180b398f81421d39eb80fa1170cdea1c78709dd445c5d37d7d`)
- **Registered Bosses Audited:** 25 × 7 states × 8 directions = **1400 / 1400 PASS**
- **Mirror Symmetry & Handed-Label Swap:** 25 / 25 PASS
- **Legacy Fake Sockets Omitted:** 24 / 24 legacy fixtures verified (zero fabricated sockets)
- **`crystalwarden` Alias Guard:** PASS (points strictly to Frost golden authority)
- **`TEST_BROKEN_CLIPPED_MISSING` Isolation & Failure Trap:** Isolated=true · Clipped Cells Caught=464 · Statuses=FAIL_CLIPPED_TOP, FAIL_CLIPPED_BOTTOM, FAIL_CLIPPED_RIGHT, FAIL_DETACHED_COMPONENT_CLIPPED

## 1. Root-Cause Audit of Previous Frost-Only Coupling

| Sandbox File | Previous Coupling Defect | Shared Module Resolution |
|---|---|---|
| `ROSTER_REVIEW.html` | Frost branched out via `if (b.id === "frost" && window.KIZUNA_FROST_FIXTURE_REGISTRY) { ... return; }` before bounds evaluation, while the remaining 24 bosses had zero bounds calculation, zero detached-part detection, and zero coverage inspection. | Refactored drawBossSprite() and controls to route ALL 25 bosses + TEST_BROKEN_CLIPPED_MISSING through shared KIZUNA_BOSS_REGISTRY, KIZUNA_BOUNDS_DEBUG, and KIZUNA_COVERAGE_DEBUG. |
| `FROST_PLAYABLE_25D_SANDBOX.html` | Hardcoded Frost-only anchor fractions (0.38, 0.94 / 0.5, 0.94) and custom inline anchor/margin drawing bypassed any reusable module. | Replaced inline anchor/box drawing with shared renderSharedFrostDebugOverlays() powered by KIZUNA_BOSS_REGISTRY + KIZUNA_BOUNDS_DEBUG + KIZUNA_COVERAGE_DEBUG, defaulting overlays strictly OFF. |
| `FROST_PROJECTILE_SANDBOX.html` | Hardcoded boss bounds placement (bw*0.46, bh*0.56) and isolated hitbox rectangles without shared manifest bounds or concept coverage. | Added shared renderSharedBossBoundsOverlay() with Bounds Off / Coverage Off toggles synced into Reset. |

## 2. Per-Boss Universal Bounds Verification (25 Bosses)

| Boss | Archetype | Bounds Origin | Grid | Active Cells | Body Cells | Detached | 56 State×Dir | Mirror | Union |
|---|---|---|---|---|---|---|---|---|---|
| Lina Reverse (`lina`) | HUMANOID | `LEGACY_DERIVED_BOUNDS` | 72x67 | 72x67 | 72x66 | 0 | PASS (56/56) | PASS | PASS |
| Frost (`frost`) | FLOATING | `CANONICAL_EXPLICIT_BOUNDS` | 76x52 | 50x42 | 50x42 | 0 | PASS (56/56) | PASS | PASS |
| Moonhowl (`moonhowl`) | QUADRUPED | `LEGACY_DERIVED_BOUNDS` | 68x67 | 68x67 | 68x67 | 0 | PASS (56/56) | PASS | PASS |
| Isoka (Jester) (`isoka`) | HUMANOID | `LEGACY_DERIVED_BOUNDS` | 69x67 | 69x67 | 69x67 | 1 | PASS (56/56) | PASS | PASS |
| Captain Brinebeard (`brinebeard`) | WIDE | `LEGACY_DERIVED_BOUNDS` | 70x67 | 70x67 | 70x67 | 0 | PASS (56/56) | PASS | PASS |
| Ronin (`ronin`) | HUMANOID | `LEGACY_DERIVED_BOUNDS` | 58x67 | 58x67 | 58x67 | 0 | PASS (56/56) | PASS | PASS |
| Conductor (`conductor`) | TALL | `LEGACY_DERIVED_BOUNDS` | 59x67 | 59x67 | 59x67 | 1 | PASS (56/56) | PASS | PASS |
| Honey Bear (`honeybear`) | WIDE | `LEGACY_DERIVED_BOUNDS` | 78x68 | 78x68 | 78x68 | 0 | PASS (56/56) | PASS | PASS |
| Queen Vespa (`vespa`) | WIDE | `LEGACY_DERIVED_BOUNDS` | 115x66 | 115x66 | 115x66 | 1 | PASS (56/56) | PASS | PASS |
| King Wobble (`wobble`) | WIDE | `LEGACY_DERIVED_BOUNDS` | 98x68 | 98x68 | 98x68 | 0 | PASS (56/56) | PASS | PASS |
| Librarian (`librarian`) | HUMANOID | `LEGACY_DERIVED_BOUNDS` | 71x68 | 71x68 | 71x68 | 0 | PASS (56/56) | PASS | PASS |
| Gargantua (`gargantua`) | WIDE | `LEGACY_DERIVED_BOUNDS` | 86x68 | 86x68 | 86x68 | 0 | PASS (56/56) | PASS | PASS |
| Dreadnought (`dreadnot`) | WIDE | `LEGACY_DERIVED_BOUNDS` | 86x68 | 86x68 | 86x68 | 0 | PASS (56/56) | PASS | PASS |
| Starweaver (`starweaver`) | FLOATING | `LEGACY_DERIVED_BOUNDS` | 64x68 | 64x68 | 64x68 | 1 | PASS (56/56) | PASS | PASS |
| Banana Queen (`bananqueen`) | HUMANOID | `LEGACY_DERIVED_BOUNDS` | 68x68 | 68x68 | 68x68 | 0 | PASS (56/56) | PASS | PASS |
| Time Oracle (`timeoracle`) | TALL | `LEGACY_DERIVED_BOUNDS` | 70x68 | 70x68 | 70x68 | 0 | PASS (56/56) | PASS | PASS |
| Sugar Plum Witch (`sugarplum`) | HUMANOID | `LEGACY_DERIVED_BOUNDS` | 68x68 | 68x68 | 68x68 | 0 | PASS (56/56) | PASS | PASS |
| Thorn Elemental Djinn (`thorndjinn`) | TALL | `LEGACY_DERIVED_BOUNDS` | 68x68 | 68x68 | 68x68 | 0 | PASS (56/56) | PASS | PASS |
| Leviathan (`leviathan`) | WIDE | `LEGACY_DERIVED_BOUNDS` | 70x68 | 70x68 | 70x68 | 1 | PASS (56/56) | PASS | PASS |
| Indie Jones (`indie`) | HUMANOID | `LEGACY_DERIVED_BOUNDS` | 61x68 | 61x68 | 61x68 | 0 | PASS (56/56) | PASS | PASS |
| Sora (Gatekeeper) (`sora`) | TALL | `LEGACY_DERIVED_BOUNDS` | 54x68 | 54x68 | 54x68 | 0 | PASS (56/56) | PASS | PASS |
| Pip (Duo Twin) (`pip`) | DUO | `LEGACY_DERIVED_BOUNDS` | 112x66 | 112x66 | 112x66 | 2 | PASS (56/56) | PASS | PASS |
| Pop (Duo Twin) (`pop`) | DUO | `LEGACY_DERIVED_BOUNDS` | 91x66 | 91x66 | 91x66 | 3 | PASS (56/56) | PASS | PASS |
| Pork King (`porkking`) | WIDE | `LEGACY_DERIVED_BOUNDS` | 87x68 | 87x68 | 87x68 | 0 | PASS (56/56) | PASS | PASS |
| Hollow Warden (`hollowwarden`) | TALL | `LEGACY_DERIVED_BOUNDS` | 76x68 | 76x68 | 76x68 | 2 | PASS (56/56) | PASS | PASS |
