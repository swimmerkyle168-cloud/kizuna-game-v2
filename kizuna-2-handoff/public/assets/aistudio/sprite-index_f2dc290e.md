KIZUNA — SPRITE INDEX (everything we have, per boss)

Read the handoff Parts 1-4 first. This file is the map of every sprite pack on disk.
The packs are the input to the work, not the output. The runtime art is ASCII (DENSE consts); the pack PNGs are production references.
Base path on the VM: ~/workspace/your_files/banana-blaster/

## What lives where

- Game file (do NOT edit): your_files/banana-blaster/kizuna-CLEAN.html — 25,512,778 bytes, 36,203 lines. All runtime DENSE consts live here.
- Master workbook: user/files/KIZUNA-26-BOSS-ART-ANIMATION-MASTER_1.xlsx — 20 bosses, 140 attacks, bullet-hell layer.
- Roster reference sheet (Oct 19 REFERENCE LOCK): user/media_library/image/all26-densecolfix.png — Sev + 26 bosses, 850x2040. This is the visual anchor for the first 11 bosses.
- ASCII production (old consts): roster-audit/ascii_production/ — 1,293 PNG + 439 JSON, converted from the live-game DENSE consts. Reference only, do not overwrite.
- Moonhowl checkpoint (locked authority + 17/17 items): concepts/moonhowl/checkpoint-quadruped-v001/ — 64 files, 7.8 MB. The worked example.
- Registries: roster-audit/first_11_approved_registry.json, visual_authority_registry.json, roster_count_reconciliation.json, moonhowl_quadruped_audit.md.

## Per-boss packs (20 bosses, 4,441 files, 837 MB total)

### lina-reverse — concepts/lina-reverse
- Total files: 232. debug_ascii: 113. body: 48. telegraphs: 7. projectiles: 8.

### frost-warden — concepts/frost-warden
- Total files: 156. debug_ascii: 71. body: 47. telegraphs: 7. projectiles: 7.
- Manifest: frost_warden_production_manifest.xlsx

### moonhowl — concepts/moonhowl
- Total files: 269. debug_ascii: 109. body: 46. telegraphs: 8. projectiles: 6.
- Manifest: moonhowl_production_manifest.xlsx

### isoka — concepts/isoka
- Total files: 217. debug_ascii: 123. body: 46. telegraphs: 7. projectiles: 7.

### brinebeard — concepts/brinebeard
- Total files: 305. debug_ascii: 204. body: 40. telegraphs: 7. projectiles: 8.
- Manifest: brinebeard_production_manifest.xlsx

### ronin — concepts/ronin
- Total files: 253. debug_ascii: 155. body: 50. telegraphs: 7. projectiles: 6.
- Manifest: ronin_production_manifest.xlsx

### conductor — concepts/conductor
- Total files: 213. debug_ascii: 104. body: 63. telegraphs: 7. projectiles: 10.
- Manifest: conductor_production_manifest.xlsx

### honeybear — concepts/honeybear
- Total files: 232. debug_ascii: 133. body: 53. telegraphs: 7. projectiles: 5.
- Manifest: honeybear_production_manifest.xlsx

### vespa — concepts/vespa-redesign/production-pack
- Total files: 261. debug_ascii: 101. body: 43. telegraphs: 7. projectiles: 6.

### wobble — concepts/king-wobble-redesign/production-pack
- Total files: 208. debug_ascii: 152. body: 35. telegraphs: 3. projectiles: 4.

### librarian — concepts/librarian
- Total files: 164. debug_ascii: 69. body: 50. telegraphs: 7. projectiles: 6.
- Manifest: librarian_production_manifest.xlsx

### gargantua — concepts/gargantua
- Total files: 180. debug_ascii: 85. body: 46. telegraphs: 7. projectiles: 7.
- Manifest: gargantua_production_manifest.xlsx

### dreadnought — concepts/dreadnought
- Total files: 182. debug_ascii: 76. body: 48. telegraphs: 7. projectiles: 9.
- Manifest: dreadnought_production_manifest.xlsx

### starweaver — concepts/starweaver
- Total files: 377. debug_ascii: 266. body: 48. telegraphs: 8. projectiles: 8.
- Manifest: starweaver_production_manifest.xlsx

### bananaking — concepts/bananaking
- Total files: 262. debug_ascii: 148. body: 46. telegraphs: 7. projectiles: 6.
- Manifest: bananaking_production_manifest.xlsx

### oracle — concepts/oracle
- Total files: 171. debug_ascii: 73. body: 42. telegraphs: 8. projectiles: 7.
- Manifest: oracle_production_manifest.xlsx

### sugarwitch — concepts/sugarwitch
- Total files: 281. debug_ascii: 87. body: 50. telegraphs: 7. projectiles: 12.
- Manifest: sugarwitch_production_manifest.xlsx

### thornregent — concepts/thornregent
- Total files: 202. debug_ascii: 86. body: 46. telegraphs: 7. projectiles: 5.

### leviathan — concepts/leviathan
- Total files: 224. debug_ascii: 119. body: 52. telegraphs: 7. projectiles: 7.
- Manifest: leviathan_production_manifest.xlsx

### gatekeeper — concepts/gatekeeper
- Total files: 255. debug_ascii: 170. body: 48. telegraphs: 7. projectiles: 6.
- Manifest: gatekeeper_production_manifest.xlsx

## Key reference images (upload these with the brief)

- user/media_library/image/all26-densecolfix.png — the roster sheet, Sev + 26 bosses. The visual anchor.
- concepts/moonhowl/checkpoint-quadruped-v001/body/moonhowl_quadruped_authority_v001.png — Moonhowl locked authority (quadruped, A04 load low stalk).
- concepts/king-wobble-redesign/production-pack/ — Wobble v3 authority sheet (red skin, no mallet emblem).
- concepts/vespa-redesign/pilot/ — Vespa approved cells only (A01 + POSE_FRONT). The rest of Vespa is NOT approved.
- concepts/moonhowl/checkpoint-quadruped-v001/comparisons/authority_vs_all_body_poses.png — authority next to all checkpoint poses.

## Bosses with NO pack (identity only, attacks not defined — do not invent)

- crystalwarden, porkking, pip, pop, hollowwarden — 0/7 attacks in the Excel. Storm — secret optional triggered boss, 0/7. Indie — 6/7 (missing signature attack 2).

## Status notes

- First 11 bosses are visually frozen. Do not regenerate them. Their file identity is under reconciliation; do not call any file cryptographically locked.
- Wobble gate is closed (A03 v002 + A06 v004 strips repaired) but not yet promoted into the production pack.
- Vespa A03 ships LINEAR per the Excel; the game file's homing windup contradicts it. Flagged for Kyle.
- Frost/Crystal runtime assignment is a reciprocal switch (proposal only, NOT applied, NOT part of this work).
- No pack ships a runtime _consts.js except the Wobble and Vespa pilots. That is the gap Step 2 of the work list closes.
