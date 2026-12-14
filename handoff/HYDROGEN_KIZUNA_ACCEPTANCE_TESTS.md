# HYDROGEN KIZUNA ACCEPTANCE TESTS

All FAIL_* gates verified by automated tests (`node --test tests/*.test.mjs`) and headless Playwright:
1. `FAIL_MISSING_TRAIT_STATS`: Every equipped/dropped/catalog item exposes rolled trait stats.
2. `FAIL_MISSING_SPECIAL_SPELL_DATA`: Special spell items expose full activation/pattern/cooldown/range; the 12 incomplete catalog items explicitly flag `INCOMPLETE_UNIQUE_ITEM_DATA`.
3. `FAIL_MISSING_RANGE_VALUE`: All weapons show canonical range in `250–450px` matching `combat_engine.mjs`.
4. `FAIL_MISSING_FLAVOR_TEXT`: All 233 catalog items display lore flavor text in tooltip.
5. `FAIL_TOOLTIP_TRUNCATED_OR_CLIPPED`: Viewport edge clamping verified in headless Chromium.
6. `FAIL_LOW_CONTRAST_TOOLTIP`: WCAG AA dark-surface contrast tokens verified.
7. `FAIL_ICON_MISMATCH_WITH_ITEM_ART`: Cached atlas recipe matches between Forge, Backpack, Stash, Tooltip, and Drops.
8. `FAIL_STASH_LOCKED_RULE_VIOLATION` & `FAIL_EXTRACTION_OVER_3_LIMIT`: Stash strictly locked before victory #1 and caps extraction at <= 3 items per run.
9. `FAIL_LEGACY_PARITY_REGRESSION`: 9/9 engine tests + 38/38 pipeline v5 audit checks remain PASS.
