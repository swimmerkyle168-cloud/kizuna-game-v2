# ASSET WORKFLOW

1. Run **TEST 1 (Frost Pure Micro-Glyph Golden Test)** and **TEST 2 (King Wobble Material Golden Test)**.
2. Verify both return `PASS_EXACT` / `PASS`.
3. Prepare boss manifest (`visualAuthority`, `bodyPlan`, `gridProfile`, `materialProfiles`, `conceptCrop`, `semanticRegions`, `negativeSpaceRequirements`, `sourceHashes`, `manualCorrections`, `anchors`, `sockets`).
4. Convert source via `scripts/convert_asset.py` and render close-up via `scripts/render_closeup.py`.
5. Build contact sheet via `scripts/build_contact_sheet.py` and validate via `scripts/validate_asset.py`.
