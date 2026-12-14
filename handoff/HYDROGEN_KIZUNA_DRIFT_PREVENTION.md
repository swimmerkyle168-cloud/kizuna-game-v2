# HYDROGEN KIZUNA DRIFT PREVENTION PROTOCOL

1. Never edit `KIZUNA_Complete_Edition.html`, `frost_full_body_ascii_golden_v1.json`, `KIZUNA_CREATOR_SANDBOX.html`, or `kizuna_items_db_233.mjs`.
2. Never introduce a second item art renderer — all surfaces import `src/game/item_art_engine.mjs`.
3. Never copy a generic 9-template sprite over UP items; all 233 catalog items require collision-free component signatures.
4. Never expose Cross-Run Stash inside Sanctuary during an active run; strictly Pre-Run Title Vault and Post-Run 3-Item Extraction.
5. Always run `node --test tests/*.test.mjs` and `node scripts/run-handoff.mjs kizuna_pipeline.mjs audit` after edits.
