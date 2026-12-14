# KIZUNA — Complete Game Handoff

What the game is, how it is meant to be played, the waves, the bosses, the New Game system, and every locked system an implementer must respect.

Source of truth note: the current game code is the Gemini version Kyle maintains. The older local snapshot (kizuna-CLEAN.html) is reference only. Attack truth lives in the master workbook (KIZUNA-26-BOSS-ART-ANIMATION-MASTER) and Spreadsheet 6. Item truth lives in the item affix files. Where this document and those files disagree on numbers, those files win. Where this document states a design rule, the rule wins.

## 1. What KIZUNA is

KIZUNA is a single-player dense-ASCII action RPG for Steam. You play Sev, a kid fighting through waves of the Rot to reach his sister Jamina, who was taken through a gate that does not keep the Rot out. It keeps it in.

The design canon is Diablo 2 plus Pokemon plus Dota 2 plus StarCraft, in that order of weight. Diablo 2 is the soul: dark, chunky, item-driven, build-defining loot, bosses with real mechanics. The philosophy is Diablo 1 and 2, never Diablo 3 or 4. No cooldown-rotation combat, no stat sticks that play the game for you, no mobile-game gloss. If it belongs in a mobile game it is wrong. If it belongs in Diablo 2 it is right.

Three pillars hold everything up:

1. **Dodge is the gate.** Survival comes from reading telegraphs and moving, not from out-statting damage. A player who cannot dodge dies in good gear. A player who can dodge clears in mediocre gear.
2. **Items multiply skill, never replace it.** Loot makes a good player stronger and a build more itself. Loot never aims, dodges, or decides for the player. This is why homing, multishot, and splitshot were removed from the item pool.
3. **Everything is readable.** Telegraphs show the full danger shape from the first frame of the windup. Attacks read from the character's body motion with all effects turned off. The player always knows why they died.

Price and release shape: $3 Early Access, $5 full release, 20% launch discount. Single-player only at launch, with New Game Plus as the long tail. No multiplayer at launch.

## 2. The player: Sev

Sev is the player character, drawn as a dense ASCII sprite (48x100 grid) with 8 forms: base plus 7 element forms (Fire, Ice, Sun, Swarm, Tempest, Void, Wolf). His sister Jamina has her own sprite, a blonde version of his. The victory line is sacred and never rewritten: "You wanted to bring her home... at least you found her."

Controls and combat basics:

- Left mouse hold: set and fire skill 1. Right mouse: set skill 2 and toggle skill lock.
- Two skill slots. Skills come from drops. There are 8 drop skills, and every pair combines: 28 combos. Fire plus Ice makes Thermal Shock. Zero skills means a plain orb shot.
- Projectile ranges: plain orb 300px, skilled and combo shots 475px, auto-weapon shots 250/350/450px by type.
- Auto-weapon damage formula: rarity base times type damage multiplier times roll (0.85 to 1.0) times 1.3 to the power of New Game Plus level.
- Base shot speed is 102 frames (1.70s). Increased attack speed has breakpoints at 0/15/30/45/60%. Stats between breakpoints do nothing, D2 style. Players gear toward breakpoints.
- Elements: Fire, Frost, Lightning, Poison/Venom, Void, Bleed. Element identity matters for items, skills, and boss mechanics.
- Crits start at double damage. Crit chance caps at 75%. Crit damage is uncapped and raised by gear.

## 3. Removed systems

Bloodbath, the old aggression meter, was removed. Do not implement it, do not reference it in UI, items, or code. Aggression is rewarded through positioning, kill streak and on-dodge affixes, and signature spells, not a meter.

## 4. Items

Full detail lives in the item affix files (items-affix-system parts 1-3). Summary for this handoff:

- Rarities: Normal, Magic, Rare, Unique, Mythic, Set. Affix counts: Magic 2, Rare 3, Unique 4, Mythic 5, Set 5.
- D2-style affix system. Prefixes are damage (enhanced damage %, flat damage, elemental damage %, crit chance, crit damage, crushing blow, deadly strike, open wounds, fire rate, pierce, AoE size, projectile speed/size/range, bounce, +element skill levels, +drop skill levels, signature damage %, boss damage %, execute/opening damage, ailment magnitude, penetration, knockback, stun, slow on hit). Suffixes are stats (max HP, armor %, resistances, flat damage reduction, life steal, life on hit, life on kill, HP regen, move speed, dash cooldown/charge/window, on-dodge burst, cooldown reduction, magic find, pickup radius, XP gain, barrier, thorns, aura, kill streak, berserk/pristine).
- Every item rolls its affix values per drop inside the band for its rarity. Uniques, mythics, and set items all roll. Two copies of the same item can differ. A perfect roll is the chase.
- Magic and rare items roll random affix identities from the pool; their names are generated from their affixes. Named items (unique/mythic/set) keep fixed affix identities so the theme holds; only the values roll.
- One affix per group per item. Duplicates never stack. Slot pools: weapons roll the damage pool, shields lean defense, charms lean utility.
- Mechanic affixes are theme-locked by element: Ember/Ignite fire only, Brittle/Glacial frost only, Voltaic lightning only, Null void only, Toxic poison only.
- Affix tiers are not gated. Any tier can roll on any drop. Rarity sets the band, luck sets the roll.
- Base stats roll in ranges on every rarity. Weapon bases have damage ranges, attack speed identity, and an implicit per type (dagger crit chance, staff elemental damage, crossbow pierce, javelin bounce, wand signature damage, spear projectile speed, sword enhanced damage, shield armor, charm magic find).
- Removed from the pool by design: homing, multishot, splitshot, boss influence, ethereal, sockets (for now).
- 233 named items exist: 171 unique, 23 mythic, 39 set pieces in 13 sets. 185 auto-cast a periodic signature spell. 10 shields proc when struck at 25%. 26 have a named non-periodic effect. 12 have no effect; their power is base stat plus affixes.
- Signature spells cast from the equipped item. The item is the spell source, so swapping gear swaps your spell identity.
- Magic Find affects rarity of loot rolls only. It never touches skill-drop chance.
- Traits and signature damage scale with item stars: traits times (1 + 0.25 per star), max x1.5 at 2 stars. Signature damage is min(0.6, 0.5 x (1 + 0.25 per star)).

## 5. Enemies

- 68 mob types, no palette-swap tints. Every mob is its own sprite and behavior.
- 161 per-mob per-attack windups. Mobs telegraph like bosses do, at smaller scale.
- 17 sight-reaction types: mobs react when they see Sev, each family differently.
- Elites carry auras and bigger kill rewards. Trash carries no aura. Bosses always carry auras. The player only has an aura with aura items equipped.
- Deaths: trash and elites share death sequences; every boss has a unique death. Souls ascend: 70px for trash/elites, 130px for bosses.
- Player death: fall, persistent corpse from Sev's sprite, then the D2-style YOU DIED panel. Wording is locked.

## 6. Bosses

### Roster structure

- 26 defined bosses. 20 are in the normal rotation. 5 are special defined bosses: Pip, Pop, Pork King, Gatekeeper, Hollow Warden. Crystal Warden is the 26th defined boss and sits outside normal rotation unless separately scheduled.
- Storm is a secret optional triggered boss outside the 26. Storm has no boss definition entry, no rotation slot, and is never counted in the 26. Do not remove Storm, do not silently add Storm to the main roster, do not call Storm a duplicate.
- Storm trigger: 3 summoning stones in the map. Trigger all 3 to open a portal. One chance to proc per run. Can be done before or after the level boss. Optional either way.

### The roster

Rotation bosses: Ronin; Lina Reverse (fire sovereign, big golden wings, two fire dragons revolving around her); Frost Maiden (ice sovereign, wings, no cape); The Grand Conductor; Honey Bear; Isoka the Phantom Duelist (jester); Moonhowl (quadruped spectral wolf, four legs, never upright); Captain Brinebeard; Queen Vespa; King Wobble (red penguin king, blue royal robe, gold crown, iron-banded wooden mallet with no emblem, beak in every frame); The Librarian; Gargantua; Dreadnought; Starweaver; Banana Queen; Time Oracle; Sugar Plum Witch; Thorn Regent; Leviathan; Indie Jones.

Special bosses: Pip and Pop (normally orbs, green and pink; evil reveal morph; they keep the Banana Motif in their music, evil, A minor); Pork King; Sora Gateguard the Gatekeeper; Hollow Warden. Outside rotation: Crystal Warden. Secret: Storm.

### How every boss fight works

- Every boss has exactly 7 attacks: 4 regular attacks, signature 1, signature 2, and an OHK (one-hit-kill tier attack that is slow and readable, a dodge check, not a stat check).
- The windup is the telegraph. Windup durations by class: Quick 30 frames, Medium 50, Heavy 75, Signature 65, OHK 105. Cooldown is windup times 2. The full telegraph shape is visible, bright and complete, from the first frame of the windup. Concept text saying "3-6 seconds" means ample readable warning; it never means stretch the windup.
- Attack classes: projectile, AoE field, melee collision, channel, summon, self-buff, and combinations. 137 of 140 defined attacks require telegraphs. The 3 exceptions are self-buffs.
- Where an attack's class label disagrees with its written description, the description governs.
- Counts, sizes, and speeds not specified in the Excel are not invented. They are flagged NOT SPECIFIED IN EXCEL until Kyle defines them.
- Every boss drops from a signature loot table: exactly 3 signature items per boss, 3% signature drop rate. Gatekeeper and Hollow Warden drop at 6%.
- Boss HP bars are segmented, element-colored, 10 chunks, D2 style.
- Boss music: JRPG-EDM, 21 boss themes plus 7 terrain themes. No Banana Motif in boss themes except Pip and Pop.

### Projectile and animation law

- A projectile is a piece of the boss's body, weapon, or element that has left it. Six beats: origin at a named point on the body, formation the viewer sees being made, material is the boss's own stuff, travel follows the material's physics, contact does what the material does, result leaves something or is gone for a reason. Freeze the release frame and ask five questions: spawn point, formation, material, travel, contact. All five must read yes.
- Animation law: Character Intent, then Body Motion, then Attack, then Result. 80% character motion, 20% effect. Pass/fail test: the attack must read with all effects disabled. Blacked-out silhouette must read as idle, walking, attacking, casting, or hurt. The weapon is in every attack frame's silhouette.
- Charging is a glowing orb forming in the hand, never the projectile sprite itself. Glows are element-colored and ramp to white-hot only at release.

## 7. Waves and run structure

A run is a climb through waves toward the finale. Each wave is an arena fight: trash and elites pressure space, the wave boss anchors the fight, loot drops, the player builds. Levels scale up as waves deepen (arena scale steps up past wave 15).

Key structure points:

- Boss waves pull from the 20-boss rotation. Special bosses appear by their own rules, not rotation luck.
- The Gatekeeper flow: collect all 5 Signs (quest items) across the run to become ARMED. Kill the level boss, finish the level, take the loot, confirm, and a portal opens. The Gatekeeper spawns inside the level. Kill the Gatekeeper to advance to the next wave tier. The Gatekeeper is a gate check on the whole run, not a random encounter.
- Wave 31 is the finale: THE BETRAYAL. Pip and Pop, the orbs who traveled with Sev, reveal their evil forms. Clearing W31 unlocks the Space Invaders mode (a full alternate screen, not a minigame stub).
- Secret ending: 5 feathers collected in a run triggers the secret ending variant. The feathers are hidden; finding them is exploration inside combat arenas.
- Storm can be triggered mid-run via the 3 summoning stones, before or after the level boss, once per run. It is a risk the player chooses.
- Death ends the run. The YOU DIED panel is the full stop. Loot and build knowledge carry into the next attempt through the player, not through checkpoints.

The intended feel of a run: early waves teach movement and build identity, mid waves test the build against boss mechanics, late waves combine elite pressure with boss patterns, W31 tests everything at once. A run should feel like a D2 act compressed into arena fights: farm, gear, boss, gate, deeper.

## 8. New Game Plus

Beating the game opens New Game Plus tiers. The loop is the D2 difficulty ladder: same journey, harder numbers, better loot bands, builds pushed to their limits.

- NG (first clear) and NG+1: OPEN FIELD. The arena structure as designed.
- NG++: the world changes. Two alternate routes: TRISTRAM becomes the DUNGEON, STORMPEAK becomes the MAZE. NG++ is not just bigger numbers; the spaces themselves are different.
- Scaling: auto-weapon damage scales by 1.3 to the power of NG level, and enemy health and damage scale to meet geared builds. Item stars scale traits and signature damage (see Items).
- Loot chase deepens each tier: perfect rolls, mythic hunting, set completion, and signature items at 3% (6% for Gatekeeper and Hollow Warden) are the long tail. Magic Find builds exist to farm rarity.
- The secret content layers stay live every tier: Storm trigger, feather secret ending, Gatekeeper signs, Space Invaders unlock.

Design intent: NG is learning, NG+1 is mastery, NG++ is a new game wearing the old game's face. A player who finishes NG++ has beaten KIZUNA. Everyone else is still climbing.

## 9. Story

- Sev is clearing the Rot to reach his sister Jamina. The truth, delivered by Dacer: "You are not clearing the Rot, kid. You are clearing the way." And: "The gate doesn't keep the Rot OUT, kid. It keeps it IN."
- Jamina has her own sprite and her own presence. She is not a palette swap and not a prize object; the victory line carries the whole game: "You wanted to bring her home... at least you found her."
- Story is delivered in 27 entries (DACERD_STORY), short and physical. No lore dumps. Item lore sits under the stat block in tooltips, italic, in curly quotes. Title colors: unique orange, mythic pink, set green.
- Source hierarchy for story truth: chat decisions first, then code, then addendum.

## 10. Art direction

- Dense ASCII is the sprite format. Solid-filled DENSE consts (glyph grid plus per-cell color), like ASCIIlands and Instagram ASCII games. Sparse text grids are superseded. The ASCII grid is the sprite; the canvas only ever stamps ASCII grids.
- Bright, readable, full-color text-mode art. No dark silhouette ASCII, no near-black debug renders, no wireframes, no grayscale. Dark moody D2 mood comes from palette and lighting, not from hiding the art.
- Primary glyph ramp: space . : - = + * # % @ (10 glyphs). Grids: 48x36 thumbnail, 96x72 standard, 128x96 hero detail. Font cell 12x24 (0.5 aspect) is authoritative for sampling.
- Value hierarchy: effects brightest, then player, then enemies, then background. Backgrounds cool and dark, effects warm and bright. Only the hero carries a light radius. Enemy darkness rule: enemies do not glow unless their element demands it.
- UI language is locked D2: Cinzel for names and titles, mono for numbers, antique gold #c9a227, bronze #a67c2e, paneled chrome, segmented boss bars, gold diamond hitbox dot always on, announcements queued at top, 200ms fades. No neon green in UI chrome. No old bright gold in UI text.
- D2 is reference, never copy or trace. Approved art cells are locked and never re-rendered or re-converted. The same source photo is never re-rendered repeatedly to patch output; redo from a new source.
- Concepts are move reference only. A concept panel is judged on whether it shows the move clearly, not on pixel perfection.
- The character forge is the production path: hand-build bosses, feed lessons plus Excel attack definitions plus concept designs into the forge, recreate remaining bosses through it, cold-test each one, fix the forge as they go, until all 26 are done. Then expand. The generic engine (rig, part catalog, ASCII conversion, live preview) stays separate from KIZUNA-specific rules so the engine is reusable for any game.

## 11. Tech shape

- One HTML file, Canvas 2D. Sprites are DENSE consts: width, height, glyph string, color array. The runtime pre-renders consts to offscreen canvases and stamps them scaled, centered on the entity. Depth is draw order plus Y position; the ground anchor is the depth reference. This is the 2.5D contract: bodies face left/right, depth from Y, shadows and ground anchors sell the floor, telegraphs live on the floor plane (world circles draw as screen ellipses).
- Sockets are measured per panel (muzzle, claws, chest, root, ground anchor, shadow anchor, contact point). Null is honest; copy-pasted sockets are a defect.
- Current code is the Gemini version. Implementers check that version before touching game code. Changes land by subsystem with evidence and rollback, never by merging whole HTML files.
- No deployment without Kyle's separate approval. His no stops any release.

## 12. Locked rules for implementers

1. Dodge is the gate. Never add a system that lets gear or stats replace dodging.
2. Items multiply skill, never replace it. No homing, no multishot, no splitshot in the item pool.
3. The windup is the telegraph. Full shape visible from frame one. Windup durations by class never stretch to match concept seconds.
4. The Excel controls attack truth. Concept art is visual reference only. Where class label and attack text disagree, text governs.
5. Unspecified counts, sizes, and speeds are flagged, never invented.
6. Approved art is locked. Never re-render or re-convert an approved cell. Never re-render the same source photo to patch output.
7. Animation reads body-first: Intent, Body Motion, Attack, Result. Effects-off test is pass/fail.
8. Projectiles are born from the body at a measured socket, in the boss's own material, and follow physical travel.
9. Storm stays secret, optional, and outside the 26. Crystal Warden stays outside rotation unless Kyle schedules her. Moonhowl stays quadruped. King Wobble keeps his beak, robe, crown, and emblem-free mallet in every frame. Lina Reverse is the name; Pyre is a retired label that never appears in filenames, metadata, or runtime IDs.
10. The victory line is sacred. Story truth order: chat, code, addendum.
11. Affix tiers are not gated. One affix per group. Mechanic affixes theme-locked by element. Base stats roll. Crit damage uncapped.
12. Kyle decides from ranked options. Consequential actions need his approval. His no stops any release.

## 13. Open items (known, not blockers for reading this handoff)

- Attack definitions still missing: Crystal Warden, Pork King, Hollow Warden (0 of 7), Storm's 7, Indie Jones signature 2. Kyle defines these; nobody invents them.
- Pip and Pop attacks exist in Spreadsheet 6 but are not yet merged into the master workbook.
- Frost Maiden and Crystal Warden sprites are reciprocally switched in the old snapshot; a restoration proposal exists and waits on Kyle's authorization. Constants define identity: Frost Maiden is the tall hooded figure, Crystal Warden is the princess.
- Avatars/portraits do not exist yet for Sev or the female bosses. Crop busts versus generated portrait art is Kyle's pending call.
- Named-item prefix/suffix split leans hard to one side (inherited). Generation should enforce balanced splits; rebalancing named items is Kyle's call.
- Deep-pool affixes (crushing blow, deadly strike, +drop skill levels, bounce, barrier, and more) are pool-only until a second named-item pass or magic/rare generation puts them in players' hands.
