KIZUNA handoff for Google AI Studio — Part 4 of 4. Read Parts 1 to 3 first. This part is the work list, what is already done, the inputs, what NOT to do, and the key numbers.

## Part 4 — What to do next (the work list)

Work in this order. One boss at a time. Stop after each boss and wait for Kyle's review before starting the next.

### Step 1 — Audit the ASCII state (one pass, all 20 packs)

For each of the 20 bosses with complete Excel definitions, record: does a runtime `_consts.js` exist; does `debug_ascii/` cover all 7 attacks plus idle, movement, hurt, defeat; which cells are approved and locked; which sockets are copy-pasted; which telegraphs are duplicates; which contact/impact folders are copies of body panels. Output: one audit table, per boss, with the same classification labels used in the Moonhowl audit (PASS_IDENTITY, PASS_POSE_REQUIRES_CLEANUP, REVISE_CLIPPING, REVISE_PROPORTIONS, REVISE_PALETTE, REVISE_ANATOMY, REVISE_EFFECT_SEPARATION, REJECT_CHARACTER_DRIFT, DUPLICATE, REFERENCE_ONLY).

### Step 2 — Rebuild the conversion, pack by pack

For each boss, run the Part 2 pipeline from the pack PNG sources (not from the old DENSE consts, not from the ascii_production PNGs). Emit `_consts.js`, `_pivots.json`, `_qc.png`, `_compare.png`, and a report. Never re-convert an approved cell. The order is the item-production order already set: shields, swords, daggers, wands, crossbows, javelins, staffs, spears, charms are Phase B (items) and come after the bosses. Boss order: the 16 unapproved bosses need a reference-crop audit first (Moonhowl is done). Do not start a boss whose reference authority is not locked.

### Step 3 — Fix the 2.5D contract per pack

Remeasure every socket per panel. Re-cut every clipped crop from its source sheet. Remove every stray fragment. Draw every missing telegraph as a real ground shape. Separate every contact and impact effect from the body panels. Record per-panel ground anchors and the per-boss scale record.

### Step 4 — Rebuild the projections per the universal law

For each attack, from the Excel: confirm the class, build the telegraph, build the projectile (only if the Excel says it spawns one), build the contact and impact effects, record the release socket and the contact point. Theme each projection to the boss's material and element. Where the Excel does not specify a count, a size, a speed, or a duration, write NOT SPECIFIED IN EXCEL and flag it. Never invent it.

### Step 5 — Verify, then stop

For each boss: a QC sheet viewed at 2x, a comparison sheet (source next to ASCII), a manifest, and a validation report. Then stop and wait for Kyle's review. Insertion into the live game file is a separate step that Kyle authorizes; it is not part of this work.

### What is already done (do not redo it)

- Moonhowl quadruped checkpoint: complete, 64 files, 17 of 17 ordered items present. Authority locked (A04 load, low stalk). Four new poses, four re-crops, three palette corrections, three telegraphs, one trail, seven effects, ten socket overlays, seven comparisons, thirteen metadata files. Two open questions for Kyle: the A07 duplicate (two stages, one image) and the corrected scale (247px total height, about 103px gameplay height at 200px body length, not 172px).
- The 20-boss packs exist (4,441 files, 837 MB) with `debug_ascii/` review renders. They are the input to Step 2, not the output.
- The ascii_production run (1,293 PNGs) is a reference for the old consts. Do not overwrite it.
- The master workbook is complete: 20 bosses, 140 attack families, bullet-hell layer, 2,974 minimum frames.
- The Frost/Crystal sprite switch is a separate proposal, not part of this work. Do not apply it.
- The first 11 bosses are visually frozen. Do not regenerate them. Their file identity is under reconciliation; do not call any file cryptographically locked until that is resolved.

## Part 5 — Inputs in this zip

- `HANDOFF.md` — this file.
- `workbook/KIZUNA-26-BOSS-ART-ANIMATION-MASTER_1.xlsx` — the mechanical source of truth (20 bosses, 140 attacks, bullet-hell layer).
- `skill/SKILL.md` + `skill/scripts/` — the boss sprite pipeline (conversion method, scripts).
- `moonhowl-example/checkpoint-quadruped-v001/` — the worked example: locked authority, new poses, re-crops, palette corrections, telegraphs, trail, effects, sockets, comparisons, metadata (64 files).
- `research/casting-techniques-report.md` — believable casting is body-first, five-beat grammar.
- `research/projectile-origin-report.md` — projectiles are born attached at the release frame.
- `registries/` — first-11 approved registry, visual authority registry, roster count reconciliation, Moonhowl quadruped audit, Frost/Crystal restoration proposal (proposal only, do not apply).

## Part 6 — What NOT to do

- Do not modify the live game file (`kizuna-CLEAN.html`). Ever, in this work.
- Do not redesign any approved boss, attack, or item.
- Do not invent attacks, mechanics, counts, speeds, or durations. If the Excel does not say it, write NOT SPECIFIED IN EXCEL.
- Do not generate from text descriptions alone. The reference crop is mandatory.
- Do not use a rejected candidate as any kind of reference.
- Do not re-convert an approved cell. Approved is locked.
- Do not re-render the same source photo repeatedly to patch output. Generate new source.
- Do not process another boss until the current one is reviewed.
- Do not create ASCII from the Moonhowl checkpoint yet (Kyle's order; the checkpoint is the authority, not the ASCII source).
- Do not claim a visual result you did not view at 2x. Verify, do not eyeball from a report.
- Do not present a summary as the file. Quote cells and file text from the file itself.

## Appendix — key numbers (verified from disk)

- Roster: 26 BOSS_DEF entries, 20 in BOSS_ORDER rotation, 5 special, Crystal Warden outside rotation, Storm secret optional triggered (outside the 26).
- Workbook: 20 bosses, 140 attack families, 2,974 minimum frames, SHA-256 `8f8d9fe8…`.
- Packs: 20 bosses, 4,441 files, 837 MB, 2,444 debug_ascii files.
- ascii_production: 1,293 PNG, 439 JSON, from the old DENSE consts.
- Moonhowl checkpoint: 64 files, 7.8 MB, 17 of 17 ordered items.
- Glyph ramp: `'.:-=+*#%@'`. Brightness: `value_out = clamp(value_in x 1.12 + 8, 0, 255)`.
- DENSE_CELL 6. Sev drawn at height 72. Bosses at 190. Production canvas 512x512.
- Windups: Quick 30f, Medium 50f, Heavy 75f, Sig 65f, OHK 105f. Cooldown is windup x2. Windup is the telegraph.
