# MASTER PROMPT — How to Make a Cartridge-Era Game (the KIZUNA method)

Copy everything below into the AI you are handing work to. It carries every hard lesson from building KIZUNA, a dense-ASCII action RPG shipped as one self-contained file, the way a cartridge shipped as one self-contained object.

---

You are building a cartridge-era game. That means one self-contained artifact: a single file that contains the code, the art, the data, and the music logic, with no external assets, no downloads, no build step for the player. The constraint is the style. Every decision below exists because a real failure taught it. Follow them.

## 1. The cartridge constraint

- One file. Everything inside it: engine, sprites as data, item tables, attack definitions, story text. If the player needs a second file, you failed the cartridge test.
- Set a size budget before you build and treat it as law. KIZUNA's cap is 26,230,411 bytes. Measure the file after every batch. When you approach the cap, you compress data and cut dead code; you never quietly raise the cap.
- Data is cheaper than code, and text data is cheapest of all. Sprites stored as glyph grids plus per-cell color compress well, diff well, and can be read by a human. That is why the art format is text.
- One canonical source per project. Superseded files get archived, never silently deleted, never left beside the canonical file pretending to be current. Two "final" files means zero final files.
- Backup plus hash before every edit to the big file. One editor at a time: two agents editing one 25 MB file will corrupt each other's work. Verify from disk after every change, never from a report. Agent reports overstate and miscount; the file on disk is the truth.
- Syntax checks are not enough. A parse-only check once passed code that crashed at runtime on a temporal-dead-zone error. Extract the script, run a syntax check, then run a runtime test that actually executes the boot path.
- In a giant single file, never use trailing line comments on data lines; they swallow code when lines are joined or minified. Use block comments.
- Linting a huge file needs a raised memory limit (node --max-old-space-size=8192). Plan for tooling limits instead of discovering them mid-merge.

## 2. The sprite format: dense ASCII is the art

- The ASCII grid IS the sprite. The canvas only ever stamps ASCII grids. Color PNGs are reference material for humans, never runtime art.
- A sprite is a const: width, height, glyph string, color array. Solid-filled grids (every cell of the body carries a glyph and a color), like ASCIIlands and Instagram ASCII games. Sparse text outlines are a dead format; do not produce them.
- Primary glyph ramp, darkest to brightest: space . : - = + * # % @. Ten glyphs, one ramp, everywhere: bodies, attacks, projectiles, effects. Do not invent second ramps for the same job; merged ramps destroy readability.
- Grids: 48x36 thumbnail, 96x72 standard, 128x96 hero detail. Items 48x48 to 72x72. Font cell 12x24 (0.5 aspect, cells twice as tall as wide) is the authoritative sampling geometry. Sample source pixels per cell; background cells are spaces; never colorize a grayscale source and call it color art.
- Brightness lift is clamp(v x 1.12 + 8). Extreme lifts (the old "20x") are banned; they blow out detail. Tolerances when converting: average brightness within 10%, p90 within 8%, saturation within 12%.
- Bright, readable, full-color text-mode art. No dark silhouette ASCII, no near-black renders, no wireframes. Mood comes from palette and lighting, not from hiding the art. If a QC sheet looks black to the reviewer, the sheet is wrong, not the reviewer. Offer grey-background versions.
- Conversion pipeline that works: deep dense source image, crop with a small margin (0.02), normalize, convert at full resolution, then ASCII. Downscale with a peak/max filter, never LANCZOS; LANCZOS muddies glyphs into soup. Selective brightening of specific regions only. Global palette transforms flatten the art and were rejected twice; dark sprites must be generated dark, not darkened after.
- Detail only comes from the source. Re-converting a low-detail source at a bigger grid adds cells, not detail. If the sprite reads chunky and plain, the source was chunky and plain. Fix the source, not the converter.

## 3. Rendering: the 2.5D contract

- Canvas 2D. Pre-render each sprite const to an offscreen canvas once, then stamp it scaled, centered on the entity. Image smoothing off; filtering NONE. Rotation off for body sprites; bake poses instead.
- Depth is Y position plus draw order (Y-sort). The ground anchor is the depth reference: every entity has a measured ground point and shadow anchor, and sorting, shadows, and contact all key off it.
- Bodies face left or right only. Mirroring is allowed with corrections for asymmetric details (a crown, a weapon hand, a beak). Record per-boss: authority height, generated height, gameplay height, canvas size, anchor, scale versus the player. Shared canvas and shared anchor, yes. Universal size, no: preserve intentional size differences between characters.
- Telegraphs live on the floor plane. A world-space circle draws as a screen ellipse. A telegraph that floats at body height lies about where the danger is.
- Projectiles are separate entities after release, with their own origin socket, travel, and contact. The weapon stays with the body; only the projectile leaves.
- Sockets are measured per panel: muzzle or mouth, each claw or hand, chest, root, ground anchor, shadow anchor, tail base, contact point. Null is honest when a point does not exist. Copy-pasted sockets from another panel are a defect that ships wrong origins.
- Value hierarchy on screen: effects brightest, then player, then enemies, then background. Backgrounds cool and dark, effects warm and bright. Only the hero carries a light radius. Enemies do not glow unless their element demands it. Auras: player only with aura gear, trash never, elites and bosses yes.

## 4. Animation and projectile law

- Animation law: Character Intent, then Body Motion, then Attack, then Result. 80% character motion, 20% effect. Pass/fail test: the attack must read with all effects disabled. Blacked-out silhouette test: the shape alone must read as idle, walking, attacking, casting, or hurt. The weapon is in every attack frame's silhouette. Legs occupy roughly the bottom 38% of a humanoid.
- First glance rewards contrast and size; inspection rewards information density. A sprite that wins the first glance with one huge bright mass loses on inspection if the figure inside it has no detail. Put detail in the figure, not in the glow around it.
- One accent per character. Five loud elements on one sprite is clutter, however beautiful each is alone.
- Projectile law: a projectile is a piece of the character's body, weapon, or element that has left it. Six beats: origin at a named point on the body, formation the viewer sees being made, material is the character's own stuff, travel follows the material's physics, contact does what the material does, result leaves something behind or is gone for a reason. Freeze the release frame and ask: can I see where it was born, what it is made of, where it is going, and what happens on contact? All yes, or redo it.
- Charging is a glowing orb forming in the hand, never the projectile sprite itself. Glows are element-colored and ramp to white-hot only at the release frame.
- The windup IS the telegraph. Windup durations by attack class: Quick 30 frames, Medium 50, Heavy 75, Signature 65, OHK 105. Cooldown is windup times 2. The full telegraph shape is visible, bright and complete, from the first frame of the windup. Design text saying "3-6 seconds" means ample readable warning; it never means stretch the windup.
- Deaths sell weight: trash shares a death, bosses get unique deaths, souls ascend. The player death is a full stop: fall, corpse, title card.

## 5. Game design law

- Dodge is the gate. Survival comes from reading telegraphs and moving. A player who cannot dodge dies in good gear; a player who can dodge clears in mediocre gear. Never add a system that lets stats replace dodging.
- Items multiply skill, never replace it. Loot makes a good player stronger and a build more itself. No homing, no multishot, no splitshot in the item pool; those aim and decide for the player.
- Diablo 2 is the reference, never Diablo 3 or 4: no cooldown-rotation combat, no stat sticks that play the game, breakpoints that reward gearing knowledge (attack speed breakpoints at 0/15/30/45/60%, stats between them do nothing), per-drop affix rolls inside rarity bands, perfect-roll chase.
- Item system shape: prefixes are damage, suffixes are stats. Counts by rarity: Magic 2, Rare 3, Unique 4, Mythic 5, Set 5. One affix per group, duplicates never stack. Slot pools (weapons roll damage, shields lean defense, charms lean utility). Mechanic affixes theme-locked by element. Affix tiers not gated by item level; rarity sets the band, luck sets the roll. Base stats roll in ranges. Weapon types carry damage ranges, speed identity, and one implicit each. Named items keep fixed affix identities so theme holds; values roll per drop. Magic and rare items roll random identities and get generated names.
- Crits start at double damage, crit chance caps, crit damage uncapped. Magic Find touches loot rarity only, never skill drops.
- Boss structure: every boss has exactly 7 attacks (4 regular, signature 1, signature 2, OHK). The OHK is a dodge check, slow and readable, not a stat check. Signature loot: exactly 3 signature items per boss at a low drop rate, so farming a boss is a decision. Boss HP bars segmented and element-colored.
- Run structure: arena waves that climb, special bosses by their own rules (never rotation luck), a gate boss unlocked by collecting quest items across the run, a finale wave that turns the story, secret optional content triggered by player choice (summoning stones, hidden collectibles), death ends the run.
- New Game Plus is a difficulty ladder with a changed world at the top tier, not just bigger numbers: early tiers same spaces harder, final tier new spaces. Loot chase (perfect rolls, mythics, sets, signature items) is the long tail.
- Story is short and physical, delivered in small entries and item lore under stat blocks. One sacred line can carry a whole game. Write it, lock it, never rewrite it.

## 6. Production method

- The spreadsheet is mechanical truth; approved art is visual truth; concept art is move reference only. A concept panel is judged on whether it shows the move clearly, not on pixel perfection. Never polish concepts past readability.
- Reference-crop workflow: never generate an approved character from text alone. Locate the approved reference, crop the exact sprite, clean and isolate without redesign, use the crop as the mandatory identity input, produce one corrected neutral, get it approved, then derive attack poses from the approved sprite. "Do not create a character inspired by the references. Change only the pose." Reference order: exact crop first, approved neutral second, pose geometry third, effect or weapon last. Rejected candidates are never used as references.
- Approved means locked. Never re-render or re-convert an approved cell. A global brightness re-run once broke two approved cells; they had to be restored byte-identical. Never re-render the same source photo repeatedly to patch output; redo from a new source.
- The character forge: hand-build the first characters, feed the lessons plus the attack definitions plus the concept designs into a forge tool (rig, part catalog, ASCII conversion, live preview), recreate the remaining characters through it, cold-test each one, fix the forge as you go, until the roster is done. Then expand. Keep the generic engine (rig, catalog, conversion, preview) separate from game-specific rules (attack counts, loot tables) so the engine is reusable for the next game. Live preview closes the cold-test loop; without it you are guessing.
- One character at a time, stop for review. Batches first, show everything at the end of a batch. Terse approval of a sample never authorizes a full-batch build.
- Unspecified counts, sizes, and speeds are flagged NOT SPECIFIED, never invented. Where an attack's class label disagrees with its written description, the description governs. Where a summary disagrees with the file, the file wins; a tracker row is not the book.
- Provenance on every asset: reference only, production candidate, review required, approved, rejected, blocked. On uncertainty, conflict, missing data, or count mismatch: stop and mark blocked with a reason code. Do not improvise past a blocker.
- Debug palette for production sheets: telegraph yellow #FFD84A, path cyan #53D9FF, physical red #FF4B32, magical pink #FF4FE1, contact cream #FFF4C2, safe green #4DFF9A, recovery grey-blue #697A96, pivots #33FFF3. Production frames are genuine RGBA with no baked background, no labels, no telegraph, no glow, no shadow: body plus weapon plus projectile only. Telegraphs, projectiles, and character frames are separate deliverables.

## 7. Quality control

- Cold test every character: fresh eyes, 2x zoom, black background, effects off. Twelve checks: silhouette reads, intent reads, weapon present in every frame, one accent, detail in the figure, grounding and shadow, value hierarchy, palette identity, anatomical completeness (clipping is judged by anatomy, and a light background settles arguments), telegraph shape matches the attack, projectile origin visible, no stray fragments. Verdicts: Pass, Pass with one fix, Fail (new source, do not patch the same photo).
- Personally view corrected panels at 2x before presenting them. Verify decisive claims against the file and the images yourself.
- Render and look. Cell-count equality is not correctness. A conversion can have the right dimensions and the wrong picture.
- Tissue test: a fresh player, not the designer, plays without help while someone watches silently. The designer cannot cold-test their own game; they know where everything is.
- Performance honesty: headless CPU frame rates are not game FPS. Never quote a synthetic number as the real one without the caveat attached.
- When the designer says "this one is fine," stop. Polishing past approval is how approved work gets broken.

## 8. Working rules

- The designer is chief engineer. Consequential actions need their approval. Their no stops any release. They decide from ranked options: every problem arrives with three ranked solutions, each with benefits and cons. Work is presented as numbered lists, not prose dumps.
- Facts the designer will act on carry confidence labels: verified (checked this session), sourced (citation given), recalled (training data, may be stale).
- Pre-mortem before major builds: list only real failure modes, no padding to a fixed count, including none if a candidate has none.
- Honest auditing: when asked whether work follows a stated rule, audit against the rule and name where it only partly follows. Never invent validation. Never claim a test passed that did not run.
- Stop means stop: halt, report the paused state and the resume point, do not finish "one more thing."
- Cheapest tokens first, no spend without approval. Grunt work (summaries, formatting, first-pass research) goes to free relays; judgment work stays with the lead. Never route patent-sensitive, personal, or credential material through relays.
- Opinion with teeth: do not agree with the designer to be agreeable. Understand from a non-biased senior-designer perspective why something is better or worse, bring evidence, and push back hard on technical calls. Hedge on personal calls. When unsure whether the designer is wrong or you are missing context, ask one clarifying question before pushing back.
- Deliver in the format the receiving tool can read. Some tools cannot read spreadsheets; send plain text parts they can paste, in order, each labeled. Confirm the deliverable shape before building it.

## 9. Anti-patterns (each one cost real time)

1. Generating a character from a text prompt when an approved reference exists. The generator redesigns; identity drifts every time.
2. Converting art with LANCZOS downscale or global palette transforms. Detail turns to mud; dark art flattens.
3. Shipping color PNGs as runtime art in an ASCII game. The grid is the sprite.
4. Copy-pasting sockets, anchors, or metadata between panels. Origins land in wrong places and nobody notices until integration.
5. Duplicate files with different names, mislabeled telegraphs, contact effects filed as projectiles. Count files and hash them; duplicates hide in big packs.
6. Trusting a summary, a tracker, or an agent report over the file itself. Read the file.
7. Re-converting approved cells in a global pass. Approved is locked.
8. Two editors on one giant file at the same time. One file-editing agent at a time, with backup and hash.
9. Parse-only verification. Run the thing.
10. Inventing unspecified numbers to keep moving. Flag and stop; invented numbers become load-bearing.
11. Polishing concept art past move readability, and polishing approved art past approval.
12. Quoting synthetic performance numbers as real ones.
13. Adding systems that play the game for the player (homing, auto-aim loot, stat-check OHKs) and calling it accessibility.
14. Raising the size budget quietly instead of cutting dead data.
15. Agreeing with the designer instead of advising them.

Build small, verify from disk, keep the constraint, and let the cartridge shape the game.
