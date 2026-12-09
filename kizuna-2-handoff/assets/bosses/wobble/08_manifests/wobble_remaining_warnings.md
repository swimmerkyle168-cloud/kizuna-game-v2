# King Wobble Active Repair Gate — Remaining Warnings & Notes

1. **Deferred King Wobble Attacks (`A01`, `A02`, `A04`, `A05`):**
   Per the Phase A1 Active Repair Gate directive, only King Wobble's approved **identity authority** plus **`A03` Hammer Throw**, **`A06` Three-Slam**, and **`A07` Tomato Finale** were rebuilt and converted in this checkpoint. `WOBBLE_A01` (Hammer Swipe), `WOBBLE_A02` (Whirlwind Spin), `WOBBLE_A04` (Single Floor Smack), and `WOBBLE_A05` (Tossed Joke Tomato Drop) remain queued for subsequent King Wobble completion after creator sign-off.
2. **External VM Concept Art (`concepts/king-wobble-redesign/`):**
   The external VM path `/home/user/kizuna/concepts/king-wobble-redesign/` was not included inside the workspace archives. Identity v3 (crimson/red-skinned monarch, sapphire-blue fur-trimmed coat, gold crown, riveted side-socketed oak barrel mallet without star emblem) was generated directly from the locked written v3 specification, and both historical drift versions (Old Penguin + Purple Jester Hood) are explicitly flagged `REJECT_IDENTITY_DRIFT` in `wobble_concept_vs_source_comparison.png`.
3. **Unspecified Excel Balance Fields (`NOT_SPECIFIED_IN_EXCEL`):**
   - `WOBBLE_A03` projectile throw speed, throw distance, rush speed, and exact windup ms (`30f` is a workbook default, not an Excel value).
   - `WOBBLE_A06` exact circle pixel radius (*"somewhat big"* in Excel) and exact pair placement geometry.
   - `WOBBLE_A07` exact projectile speed and medium-range cutoff distance in pixels.
   The isolated preview (`preview/wobble-preview.html`) uses clearly tagged `TEMPORARY_NONAUTHORITATIVE_TEST_VALUES` strictly for browser motion verification.
4. **Live Game & Legacy Sprites Untouched:**
   `KIZUNA_Complete_Edition.html` and `kizuna-sprites/dense-frames/DENSE_WOBBLE.json` still hold the legacy penguin Wobble and were intentionally **not** patched during Phase A1. Do not wire `wobble_consts.js` into the live HTML until creator approves this checkpoint and clears `Ronin` / `Moonhowl` rollout.
5. **Companion Manifest Pending Integration (`Pip` / `Pop` Sig 1):**
   `PIP_A05` and `POP_A05` (15s chained duo link + movement speed buff) sit only in `docs/companion-attack-reconciliation-manifest.*` (`RECONCILED_IN_COMPANION_MANIFEST`); confirm at runtime integration whether the chain activation emits a telegraph cue.
