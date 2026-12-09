# KIZUNA Gemini Full Technical Handoff

KIZUNA

Gemini Full Technical, Vision, and Decision Handoff

Project intent • mechanical invariants • presentation hardpoints • audit evidence • checkpoint history • continuation protocol

Prepared for Gemini or another coding agent • 23 October 2026

## 0. How Gemini Must Use This Handoff

- Read the entire handoff before editing any code.
- Treat uncertainty honestly. Distinguish proven ownership from historical evidence and inference.
- Do not collapse separate checkpoint branches into a claimed merged build without an explicit, validated merge.
- Audit the exact source owner before changing visuals that may also carry gameplay information.
- Make one contained repair at a time, validate it, save a clearly named checkpoint, then proceed.
- Do not “improve” mechanics that the owner has explicitly approved.
## 1. Project Identity and Product Vision

KIZUNA is a compact cartridge-era-inspired bullet-hell action game whose deeper identity is build discovery. The visible loop is immediate arcade combat; the long-term loop is learning items, skills, elemental interactions, signatures, secrets, boss behaviors, veteran attack pools, and unexpected combinations.

- Simple controls and readable immediate objectives.
- Deep interaction discovery across many runs.
- Equipped items can contribute auto-attack projectiles and signature abilities, not only passive stats.
- Collected skills combine with gear and elemental systems to create distinct builds.
- A run presents only a subset of the 26-boss roster, protecting replay value.
- Later progression opens fuller boss attack lists, increasing mastery demands without overloading first-time players.
- Pip and Pop are a coupled encounter. Secret, summoned, compatibility, and normal-rotation bosses require different review assumptions.
- A Space Invaders-inspired post-completion secret level is a concise historical tribute, not a second full game mode.
## 2. What Is Already Right and Must Be Preserved

## 3. Authoritative Source and Evidence Hierarchy

- `kizuna-REPAIR11-FIRELASH-WORKING.html`: authoritative protected source for the repaired Fire Slash mechanics and carrier implementation.
- `kizuna-REPAIR12-PRESENTATION-CLEANUP.html`: presentation branch name used during cleanup; many similarly numbered cloud copies exist, so never trust the filename alone. Inspect content and hashes.
- `kizuna-CLEAN (4).html`: historical comparison only. Never use as the implementation base.
- `kizuna-BOSS-CAPTURE-CHAMBER.html`: boss isolation and capture derivative, not the shipping implementation source.
- `boss-visual-audit-20261022.zip`: evidence package containing captures, ownership maps, controls, traces, validation documents, and chamber tooling.
- Historical census and validation documents are evidence about older builds. They must be rechecked against the current source before code changes.
## 4. Protected Fire Slash Contract

Fire Slash is the quality benchmark and must not be casually rewritten.

- Body coil and visible anticipation.
- Continuous shoulder → arm → grip → sword relationship.
- One visible arm and one visible sword; no duplicate weapon overlays.
- Fire visibly traveling from the body into the blade.
- Blade load state before release.
- Aiming through the weapon.
- Slice-caused release from the sword tip.
- Projectile trajectory, speed, reach, collision, damage, and timing.
- Carrier lifecycle and separation of visual authority from gameplay authority.
Validation rule: after every repair, compare the protected Fire Slash code slice or known identifiers against Repair 11. Syntax success alone is insufficient.

## 5. Global Boss-Attack Causality Standard

The player should be able to understand an attack without depending on a large floating label. Labels may reinforce identity, but they may not substitute for causality.

## 6. Global Presentation Hardpoints and Decisions

## 7. Audit Findings and Why They Matter

- The upper-right black panel was confirmed as shipped minimap/HUD behavior, not simply debug output.
- The game includes an explicit debug color framework, but visible green/blue clutter required exact live-path tracing rather than color-based assumptions.
- Generic particle counts had been increased dramatically, producing layered confetti-like death and hit presentations.
- The terrain pass used dense stamps and contrast that could show through sprite transparency, making sprites appear internally speckled.
- Many boss sprites are independently authored and visually strong. Runtime continuity, effect dominance, and release ownership are the recurring failures.
- The capture package provides full-state evidence across 26 bosses, usually idle, movement, standard windup/release, signature windup/release, hit reaction, and phase-two states.
- Pork King had a capture-completeness anomaly and should be recaptured before final grading.
## 8. Presentation Cleanup Attempted or Completed

Warning: because workspace refreshes occurred, these repairs exist across reconstructed files and cloud checkpoints. A final authoritative merged build has not yet been proven. Reconstruct and merge deliberately rather than assuming the latest filename contains every fix.

## 9. Boss-Specific Decisions and Checkpoint History

## 10. Boss Roster Classification

The project contains these 26 boss definitions: Ronin, Pyre, Frost, Conductor, Honeybear, Jester, Moonhowl, Brinebeard, Vespa, Wobble, Librarian, Gargantua, Dreadnought, Starweaver, Banana King, Pip, Pop, Oracle, Sugar Witch, Thorn Regent, Leviathan, Crystal Warden, Indie, Pork King, Gatekeeper, and Hollow Warden.

- Pyre: Fire Slash is protected; remaining attacks require current-build causality grading.
- Frost Warden: existing formation machinery should be refined, not replaced wholesale.
- Ronin: presentation obstruction first; base sprite redraw only if still needed after clutter removal.
- Moonhowl: authored sprites are generally KEEP; runtime causality was the main defect class.
- Jester: cards are baked into sprite variants and are not individual runtime objects in historical evidence. Avoid continuous duplicate cards.
- Brinebeard: spear and anchor identities conflict; decide intentional separation before repairing Anchor Drop.
- Pip and Pop: coupled three-phase encounter; audit together.
- Crystal Warden: compatibility/dormant status; lower gameplay-impact priority unless reactivated.
- Pork King, Gatekeeper, Hollow Warden: secret/summoned assumptions require bespoke capture and test paths.
## 11. Exact Next Major Boss: Jester Card Ownership

Goal: make one depicted card become the actual dangerous object without adding a second unrelated card layer.

1. Identify which baked card should be treated as the departing card during the selected attack.
1. During the relevant windup, reduce or mask that single baked card only when the runtime card starts separating.
1. Show the card move from orbit/deck position toward the hand.
1. Hold/load the card at the hand long enough for ownership to read.
1. Align the loaded card with the exact projectile trajectory.
1. Release that same card into the existing projectile authority.
1. Preserve count, speed, damage, collision, timing, telegraph, and balance.
1. Validate that no duplicate baked/runtime card is visible in the same state.
1. Save a separate, clearly named OneDrive checkpoint.
## 12. Next Boss After Jester: Brinebeard

- Determine whether spear and anchor are intentionally distinct tools or an unresolved identity conflict.
- Protect the existing figure and authored anchor projectile asset.
- Do not place a new held anchor over a baked or procedural weapon without ownership proof.
- Create a readable hand/instrument → release → travel → impact chain for Anchor Drop.
- Differentiate Anchor Drop and Sea Shanty windups if they remain visually identical.
## 13. Mobs and Elite Repair Standard

- Apply the same causal chain to mobs: tell, material gather, release source, projectile continuity, contact, cleanup.
- Shambler sight-reaction state and gameplay buff stay; oversized variant-colored flash/ring/confetti presentation may be suppressed or redesigned.
- Hidden/phased enemies must remain mechanically hidden even if visible enemies receive readability lighting.
- Death presentation should confirm enemy removal without confetti, screen obstruction, or stacked redundant rings.
- Mob projectiles should visibly belong to the firing sprite or instrument, not appear as generic unrelated shapes.
- Use the boss/mob code reorganization pass to clarify ownership, state, render, collision, and cleanup boundaries for humans and coding agents.
## 14. UI and World-Label Spatial Contract

- NPC names should sit above or beside the NPC.
- Terrain obstacle names should sit below the obstacle footprint.
- Terrain-condition labels should use a compact offset lane.
- Nearby labels should stagger rather than stack.
- The known labels DACERD, STICKY, and THORN PETAL are meaningful owner labels, not random clutter.
## 15. Source-Code Architecture Hardpoints

- Keep draw-side presentation separate from collision/damage authority wherever possible.
- Tag effects and couriers with explicit ownership rather than inferring by color.
- Separate state owner, spawn owner, draw owner, hit owner, and cleanup owner in comments and code structure.
- Avoid global string/color replacements across shared systems such as aura, circle, heart, physical, or telegraph.
- Do not use `ctx.arc()` count alone as evidence; circles belong to multiple legitimate systems.
- Maintain pooling and cleanup systems even when suppressing visuals.
- Add regression checks around protected mechanics, especially Fire Slash, telegraph geometry, boss health, phase logic, and summon caps.
- Prefer named per-boss adapters over sprawling special cases inside generic render loops, but do not refactor mechanics and presentation simultaneously.
## 16. Validation Protocol After Every Repair

1. Run JavaScript syntax validation.
1. Compare protected Fire Slash identifiers/slice against Repair 11.
1. Confirm damage, collision, timing, reach, speed, cooldown, count, safe zones, and phase logic are unchanged unless explicitly approved.
1. Capture idle, windup, release, contact, and recovery where applicable.
1. Check for duplicate limbs, weapons, cards, projectiles, labels, or particles.
1. Check that the boss remains visible at native gameplay scale.
1. Check that the attack is understandable without the attack label.
1. Check cleanup/lifetime so effects and projectiles cannot stack indefinitely.
1. Save a new uniquely named checkpoint and record SHA-256 and parent file.
1. Update the 26-boss defect ledger.
## 17. Final Merge Protocol

The final merged Repair 12 must be built as an explicit operation, not by renaming a checkpoint.

1. Choose a verified base containing the approved global presentation cleanup.
1. Create a manifest of branch patches: Pyre, Frost, Ronin, Moonhowl subpasses, then later bosses.
1. Apply one branch at a time and run syntax plus protected-mechanics checks after each application.
1. Recapture the changed boss before continuing to the next branch.
1. After all branches merge, run the full capture chamber across 26 bosses.
1. Run gameplay smoke tests for HUD, minimap, terrain, player torchlight, enemy light, labels, particles, summons, phase changes, and secrets.
1. Publish one unmistakable authoritative filename and archive the old numbered copies.
1. Generate a machine-readable manifest containing file hash, included repairs, excluded/deferred work, and test results.
## 18. What Must Not Be “Fixed” Away

- Do not replace the game’s existing build depth with a simpler generic upgrade loop.
- Do not reduce late-game full attack pools merely because they are harder.
- Do not turn all bosses into the same attack grammar; individual instruments/materials must remain distinct.
- Do not replace mechanical telegraphs with animation that is beautiful but dishonest.
- Do not add more content to hide readability defects.
- Do not remove the Space Invaders secret’s concise throwback identity.
- Do not overwrite Repair 11 Fire Slash with CLEAN-era Pyre logic.
## 19. Review Questions for Gemini

- Does the player see the boss before the effects?
- Can the attack source be identified from the body, weapon, or instrument?
- Does the attack material visibly form and load?
- Does the release motion cause the dangerous object to separate?
- Does the projectile preserve the loaded material identity?
- Does contact happen where the body/projectile physically arrives?
- Does recovery show the source unloading?
- Can the attack be understood without reading its label?
- Do HUD and labels stay in reserved lanes?
- Do lighting and terrain improve readability without changing stealth/phase mechanics?
- Are mechanics unchanged and proven unchanged?
- Is the checkpoint relationship and source ancestry documented honestly?
## 20. Deliverables Expected From Gemini

- A short audit note naming exact owners and proposing one bounded repair.
- A separate patched HTML checkpoint with a clear filename.
- A change ledger: what changed, why, and what explicitly did not change.
- Syntax check and mechanical-invariant results.
- Clean before/after captures at native gameplay scale.
- Updated boss defect ledger row.
- A SHA-256 hash and parent-source declaration.
- No claim of a merged build unless an actual validated merge was performed.
## 21. Immediate Continue Prompt for Gemini

## 22. Bottom Line

KIZUNA does not need a replacement concept. The mechanics, builds, secrets, progression, and roster are the intended game. The work is to make the existing game communicate itself. Every boss and mob must convincingly own the danger created, and every UI or VFX decision must protect the player’s ability to read that ownership.

The final experience should let the player watch a boss for a few seconds and understand: who is attacking, what material or instrument is being controlled, where force is accumulating, how it will travel, when it becomes dangerous, and what happened at contact. That clarity is what allows the game’s existing depth and personality to become visible.

