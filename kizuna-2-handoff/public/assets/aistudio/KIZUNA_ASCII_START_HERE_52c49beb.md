# KIZUNA ASCII PIPELINE — START HERE

The authoritative KIZUNA pure micro-glyph fixture is Frost, using the
approved reassigned crystalline ruler sprite historically stored as
DENSE_CRYSTALWARDEN.

King Wobble is the secondary material fixture.

Do not restore DENSE_FROST.

Do not call the active boss Frost Warden in new player-facing output.

Run both golden tests before converting a new boss.

---

## 1. Pipeline Contract
- **Master Structural Authority:** `Frost` (historical sprite constant: `DENSE_CRYSTALWARDEN`)
- **Secondary Material Fixture:** `King Wobble` (`wobble-arm-b-sprites-12.json`)
- **Rendering Mode:** Strict pure monospace ASCII grid (`pureMonospace: true`, `noPixelShadingMode: true`, `pixelUnderlayAlpha: 0.0`, `blurRadius: 0.0`, `glowRadius: 0.0`).
- **Default Reproduction Gate:** `PASS_EXACT` (`PIPELINE_CONTRACT.md`).

## 2. Reproduction Command
```bash
python3 tools/kizuna-ascii-pipeline/scripts/compare_golden_fixture.py --base-dir tools/kizuna-ascii-pipeline --out-dir tools/kizuna-ascii-pipeline/out/frost_repro
```

## 3. Golden Test Command
```bash
python3 -m unittest discover -s tools/kizuna-ascii-pipeline/tests -p "test_*.py" -v
```
Runs **TEST 1 (Frost Pure Micro-Glyph Golden Test)** and **TEST 2 (King Wobble Material Golden Test)**. Both must pass before any roster conversion continues.

## 4. Current Pipeline Version
- `v1.0.0` (`FROST PURE MICRO-GLYPH PIPELINE V1`)

## 5. Production Queue
1. **Lock & Preserve Frost Golden Fixture (`DENSE_CRYSTALWARDEN` -> Player Name: `Frost`)** — **LOCKED (`PASS_EXACT`)**
2. **Retain King Wobble Secondary Material Fixture** — **RETAINED (`PASS`)**
3. **Next Boss Roster Queue (Awaiting Pipeline-Preservation Review Sign-Off):**
   - `queen_vespa` (Chitin, wings, amber/gold carapace, stinger projectiles)
   - `pig_king` (Hide, tusk ivory, heavy iron/brass crown & armor)
   - `crystal_warden` (Reassigned distinct construct manifest — do not reuse `DENSE_CRYSTALWARDEN`)
   - Remaining 22 bosses per roster manifest schedule

## 6. Next Approved Boss
- **Hold / Awaiting Review:** Do not begin converting the next boss until pipeline-preservation review is approved. Next queued boss after sign-off: `Queen Vespa` (`queen_vespa`).

## 7. Current Manifest
- `tools/kizuna-ascii-pipeline/fixtures/frost_golden/fixture_manifest.json`

## 8. Current Review Path
- Contact Sheet: `tools/kizuna-ascii-pipeline/out/frost_repro/frost_review_sheet_v1.png`
- Full 128-Col Boss Review: `tools/kizuna-ascii-pipeline/out/frost_repro/frost_full_128x74.reproduced.png`
- Close-Up Review: `tools/kizuna-ascii-pipeline/out/frost_repro/frost_closeup_88x41.reproduced.png`
- Reproduction Report: `tools/kizuna-ascii-pipeline/out/frost_repro/frost_reproduction_report.json`

## 9. Prohibited References
- `DENSE_FROST` (prohibited; do not restore)
- Calling the active player-facing boss `Frost Warden` in new player-facing outputs or UI
- Assigning Frost's visual authority back to `Crystal Warden` due to the legacy constant `DENSE_CRYSTALWARDEN`
- Pixel-shaded underlays, `fillRect` body masses, Gaussian blur, or bloom substitutes in pure-glyph mode

## 10. Files That Must Remain Untouched
- Live game source files (`kizuna-CLEAN.html` and live runtime bundles)
- `tools/kizuna-ascii-pipeline/fixtures/frost_golden/source/frost_source_1024x1024.png`
- `tools/kizuna-ascii-pipeline/fixtures/frost_golden/expected/frost_full_128x74.png`
- `tools/kizuna-ascii-pipeline/fixtures/frost_golden/expected/DENSE_CRYSTALWARDEN.json`
- `tools/kizuna-ascii-pipeline/fixtures/frost_golden/closeups/frost_closeup_88x41.png`
- `tools/kizuna-ascii-pipeline/fixtures/king_wobble_secondary/expected/*`
