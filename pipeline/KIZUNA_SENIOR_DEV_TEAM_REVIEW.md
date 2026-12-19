# KIZUNA — Senior Dev Team Full Review (Phase 1)

**Invoked Skill:** `senior-dev-team` (`/skills/senior-dev-team/SKILL.md`)  
**Audit Date:** 2026-12-19  
**Verification Basis:** Direct inspection of repository source files, `.kpack.json` packs on disk, `pipeline/` ledgers, and live test results (`24/24` targeted pass, `compile_applet` + `lint_applet` green).

---

## 1. Team Lead / Producer (WoW Raid & Live-Team School)
1. **[Major] `[verified]` Competing completion ledgers & unmerged worklist statuses.** `pipeline/KIZUNA_COMPLETION_WORKLIST.json` tracks 25 CMP tasks (9 Completed, 1 Partially Complete, 7 Pending Creator Review, 8 Blocked), while Phase 1 weapon/projectile fidelity, combat-core upgrades, and avatar/item craft redesigns sit in separate handoff docs (`handoff/HYDROGEN_KIZUNA_STUDIO_COMPLETION_PLAN.md`, `pipeline/fidelity/`). *Rule broken:* One master worklist / single canonical source of truth.
2. **[Major] `[verified]` Pending Creator Sign-Off Gate on Banana Queen + 7 CMP tasks.** `pipeline/current_resume_checkpoint.json` records `CMP-07, 08, 12, 13, 14, 15, 25` as `EXECUTED_PASS_PENDING_CREATOR_REVIEW` and Banana Queen Row 1 awaiting visual sign-off; downstream waves cannot legally advance without explicit gate clearance. *Rule broken:* Chief Engineer gate discipline.

## 2. Game Design Lead (Diablo 2 School)
1. **[Major] `[verified]` Player physical melee vs. projectile identity drift.** `src/game/combat_engine.mjs` routes player attacks through `owner: 'player'` projectile spawns (12 call sites) even when `isPlayerMeleeWeapon()` identifies a Sword/Axe/Spear; melee ribbons remain largely decorative instead of executing a shared swept-melee arc. *Rule broken:* Authentic weapon usage & combat identity.
2. **[Minor] `[verified]` Roster catalog naming vs. actual boss count ambiguity.** `src/game/boss_director.mjs` exports `BOSS_CATALOG_28` (28 keys) alongside `SECRET_BOSS_CATALOG`, while `models/pack/` contains 27 `boss_*.kpack.json` files + 3 forged insect bosses (`core_insects.kpack.json`) = 30 total boss entities, and `EXCEL_TBD_BOSS_SLOTS` in `src/game/contracts.mjs:347` references `crystalwarden` which has no `.kpack.json` file on disk. *Rule broken:* Roster & pool count consistency.
3. **[Verified Pass — No Finding]`[verified]`** Bloodbath is cleanly removed (`0` active gameplay references; comment only in `src/shared/kizuna_items_db_233.mjs:5`), and strict boss-only equipment drops are enforced in `KIZUNA.html`.

## 3. Combat Systems Lead (Dota 2 School)
1. **[Ship-Blocker] `[verified]` Boss-specific collision hardcodes still live inside `src/game/combat_engine.mjs`.** Lines `240, 707, 709, 711, 1651` carry explicit per-boss branches (`isHoneyBearA01`, `isWobbleA01`, `roninA01`) instead of routing all moving melee attacks through one data-driven universal swept-contact service. *Rule broken:* Universal Engine Principle (no per-boss collision algorithms).
2. **[Major] `[verified]` Unauthored `EXCEL_SLOT_TBD` boss attacks block full-roster combat completeness.** `src/game/contracts.mjs:347–353` flags 4 bosses (`crystalwarden`, `porkking`, `hollowwarden`, `storm`) at `0/7` Excel attacks plus `indie` slot `A06` (`6/7`), totaling 29 unauthored attack definitions. Correctly flagged (not invented), but remains a release blocker for secret/full-roster encounters until Creator supplies Excel rows. *Rule broken:* Content completeness (Excel truth required before implementation).
3. **[Minor] `[verified]` Edge-to-edge melee & swept-circle utilities exist in `src/game/combat_core.mjs` but are not yet wired into player melee & enemy contact sweeps.** `combat_core.mjs` ships `computeEdgeToEdgeDistance`, `sweptCircleHitsTarget`, and `claimSweepHitMarker`, while `combat_engine.mjs` currently invokes unit separation, dash disjoint, and state hashing but still evaluates legacy `pointTestCombatShape` for projectile/melee contact.

## 4. Items & Economy Lead (Diablo 2 School)
1. **[Major] `[verified]` 233-item catalog counts are exact (`171 Unique / 39 Set / 23 Mythic`), but physical visual differentiation relies heavily on procedural templates & FNV hashing.** `src/game/item_art_engine.mjs` contains 13 `fnv`/`hash` procedural variation references; per Creator cold-test findings (`Paste_December_19__2026_-_4_55AM_bf29da01`), too many Unique+ items share base silhouettes differentiated mainly by recolor/aura rather than bespoke craft construction. *Rule broken:* Individual artistic identity for every Unique-or-higher item (aura-off cold test).
2. **[Minor] `[verified]` Boss-only item drop rule & Wave 3 rarity curve are fixed in `KIZUNA.html` and `src/game/loot_economy.mjs`, but full 30-wave economy balance (Gold sink vs. 10-offer Gem Vendor + Forge star/reroll costs) lacks a 300-run economic telemetry proof.** Currently `run300SeededRunProof` validates boss rotations, not Gold/drop inflation curves.

## 5. Level & Encounter Lead (Diablo 1 Descent & WoW Dungeon School)
1. **[Major] `[verified]` Secret boss encounters (`porkking`, `hollowwarden`, `storm`, `gatekeeper`) have placeholder/empty attack packs.** `models/pack/boss_gatekeeper.kpack.json` (`3,021` bytes) and `models/pack/boss_storm.kpack.json` (`3,239` bytes) contain `attacks: {}` (idle neutral + 4 basic baked projectiles only), while `porkking` and `hollowwarden` remain `EXCEL_SLOT_TBD`. *Rule broken:* Encounter parity across all 34 playable levels.
2. **[Minor] `[verified]` `mob_projCount === 0` across all 15 mob archetypes in `models/pack/core_mobs.kpack.json`.** Ranged/caster mobs (`mob_wisp`, `mob_mech`, `mob_mirror`, `mob_ghost`, `mob_bee`) have zero dedicated authored ASCII projectile sprites in `core_mobs.kpack.json`, forcing generic fallback rendering when mobs shoot. *Rule broken:* Projectile Law (every mob projectile needs material, origin, and sprite).

## 6. Art Director (WC3/SC2 Readability School)
1. **[Ship-Blocker] `[verified]` 15 bosses and 15 mobs still fail the Projectile Law (no 6-beat Design Sheets or bespoke silhouette cold-test proof).** `pipeline/fidelity/KIZUNA_WEAPON_PROJECTILE_AUDIT.json` verifies only **1/45** owners (`bananqueen`, Row 1) currently has complete 6-beat projectile design sheets + cold-test proof (`15` bosses marked `generic projectile` awaiting sheets/audit, `17` owners marked `missing` including `gatekeeper`, `storm`, and all 15 mobs). *Rule broken:* Projectile Law & Cold-Test Standard.
2. **[Ship-Blocker] `[verified]` Player avatar craftsmanship & missing Valkyrie form.** `models/pack/core_heroes.kpack.json` contains 14 forms (`sev` & `sevf` × `base, sunfire, ice, swarm, tempest, void, werewolf`)—there is **no Valkyrie form** in `core_heroes.kpack.json`, and Creator cold-test explicitly rejected normal Sev, normal SevF, Valkyrie, and Werewolf silhouettes (while approving Fire & Ice wings). *Rule broken:* Boss-grade craftsmanship benchmark for player avatars.
3. **[Major] `[verified]` 233 Unique/Set/Mythic items fail blind aura-off physical craftsmanship standard.** Calibration set (sword, dagger, staff, shield, crossbow, jewellery, boss relic, Mythic) has not yet passed blind Creator comparison without aura/labels (`pipeline/KIZUNA_GLOBAL_CRAFT_REFERENCE_LIBRARY.json` exists, but blind comparison sheets for the 8 calibration items are not yet approved).

## 7. Animation Lead (Dota 2 Cast-Point School)
1. **[Ship-Blocker] `[verified]` 12 bosses on disk have measured Weapon Grip/Edge Inversion errors on commit frame `f08`.** Verified directly from `.kpack.json` socket coordinates (`pipeline/fidelity/KIZUNA_WEAPON_PROJECTILE_AUDIT.json`):
   - `sora` (`E:-55 / W:-56`), `leviathan` (`E:-47 / W:-47`), `wobble` (`E:-37 / W:-37`), `honeybear` (`E:-32 / W:-32`), `porkking` (`E:-32 / W:-32`), `librarian` (`E:-27 / W:-26`), `hollowwarden` (`E:-21 / W:-21`), `gargantua` (`E:-4 / W:-4`), `indie` (`E:-4 / W:-4`), `thorndjinn` (`E:-2 / W:-1`), `timeoracle` (`E:-2 / W:-2`), `dreadnot` (`E:0 / W:0`).
   - Banana Queen (Row 1) has been reworked (`+47` cells E & W) and awaits Creator cold-test sign-off before rolling the method to the worst remaining offenders. *Rule broken:* Weapon Law (Blade Leads, Grip/Tip/Edge/Pivot).
2. **[Major] `[verified]` All 14 player hero forms in `models/pack/core_heroes.kpack.json` have only 3 baked poses (`idle`, `windup`, `active`).** Zero baked `walk`, `dash`, `hit`, `defeat`, or `transformation` frames exist; `src/game/hero_avatar_rig.mjs` substitutes procedural walk bobbing/tilting. *Rule broken:* Complete prebaked directional animation (no bob/tilt substitutes).
3. **[Minor] `[sourced]` Secondary motion (King Wobble's cape, robes, wings, fur) lacks acceleration/contact/settling physics calibration across non-protected bosses.**

## 8. VFX & Telegraph Lead (WoW Raid School)
1. **[Major] `[verified]` Triple-redundancy telegraph gap: boss attacks do not trigger standardized cast-start cues, and melee telegraphs still mix legacy shapes with weapon-derived arcs.** `src/game/boss_director.mjs` only emits `{ type: 'phase2' }` to `state.events`—normal/signature windup starts emit zero telegraph audio/VFX hook events, and `TELEGRAPH_SEMANTICS` (`AVOID`/`SOAK`/`SAFE`) defined in `src/game/combat_core.mjs` is not yet wired into `src/game/arena_renderer.mjs` floor telegraph drawing. *Rule broken:* Windup is the telegraph + standardized WoW floor semantics.
2. **[Minor] `[verified]` `arena_renderer.mjs` renders ground-drop pillars (line `999`) and ascending souls (line `1457`) with raw per-frame gradients instead of prebaked/cached effect stamps.**

## 9. Audio Lead (Diablo Atmosphere School)
1. **[Major] `[verified]` Missing boss windup/cast telegraph audio cues.** `src/game/audio_engine.mjs` has `playEvent` cases for `ohkWarning`, `bossRoar`, `bossBark`, `bossIdle`, and player combat, but **zero `bossCast`/`bossWindup` telegraph cue** wired from `boss_director.mjs` when bosses enter windup (`audioHasBossWindupCue: false`). *Rule broken:* Cast sounds as telegraphs (triple redundancy).
2. **[Minor] `[verified]` Stale fallback notice in `src/game/audio_engine.mjs:141`.** Code still logs `'core_secrets.kpack.json is an empty server fallback (fallback:true)'` even though CMP-08 baked `models/pack/core_secrets.kpack.json` (`2,813` bytes, `fallback: false`).
3. **[Minor] `[sourced]` Audio engine uses procedural WebAudio synthesis + 30 boss motifs without verified human mix-level balance check under dense bullet-hell clutter.**

## 10. Engine & Performance Lead (SC2 Determinism & Source School)
1. **[Major] `[verified]` Two per-frame `ctx.createLinearGradient` allocations remain in `src/game/arena_renderer.mjs` hot render loop.** Lines `999` (ground loot pillars) and `1457` (ascending souls) allocate new CanvasGradient objects every frame per active drop/soul. (`shadowBlur` = 0 and `ctx.filter` = 0 are clean!) *Rule broken:* Chrome crash & zero per-frame render-loop allocation discipline.
2. **[Major] `[verified]` Uncompressed raw JSON pack footprint is `347.6 MB` across 32 packs (`models/pack/pack_manifest.json`).** While `KpackStreamer` enforces a `48 MB` bitmap LRU cap and `4.0 ms` raster budget (`src/game/kpack_streamer.mjs:557–572`), shipping `347.6 MB` of uncompressed JSON causes slow initial downloads, heavy GC spikes on `JSON.parse()` of 13–21 MB single boss packs (`boss_moonhowl` = 21.2 MB, `boss_lina_reverse` = 19.7 MB), and high disk footprint for a $3–$5 Steam title.
3. **[Major] `[verified]` Monolithic runtime files (`KIZUNA.html` 3,769 lines, `boss_director.mjs` 3,399 lines, `combat_engine.mjs` 2,085 lines) violate clean module ownership and increase regression risk.**
4. **[Minor] `[verified]` Live Chrome heap & 60 FPS frame-time telemetry has not yet been re-measured post-Phase 1 changes.**

## 11. Tools Lead (Forge School)
1. **[Major] `[verified]` Duplicate canonical files & 1.23 MB monolithic Sandbox HTML.** `KIZUNA_CREATOR_SANDBOX.html` (`1,228,020` bytes) and `kizuna-2-handoff/KIZUNA_CREATOR_SANDBOX.html` must be manually kept byte-identical, and `src/shared/kizuna_items_db_233.mjs` is mirrored in `kizuna-2-handoff/scripts/lib/kizuna_items_db_233.mjs`. *Rule broken:* One canonical source.
2. **[Minor] `[verified]` `KIZUNA_CHARACTER_FORGE.html` (`365,162` bytes) has only 2 `dispose()` calls for Three.js WebGL resources.** Repeated model switches risk GPU context/geometry leaks in long authoring sessions.
3. **[Minor] `[verified]` No one-click cold-test generator inside Sandbox for non-Banana-Queen bosses.** Currently requires running CLI scripts (`rework_bananqueen_edge_first.mjs`, `generate_fidelity_audit.mjs`).

## 12. UI/UX Lead (Diablo 2 Panel School)
1. **[Minor] `[verified]` First-five-minutes onboarding & Gem Vendor feedback lack live tissue-test verification with fresh players.** `KIZUNA.html` implements FTUE legend, keybinds, drag-and-drop inventory comparison, and 10 Gem Vendor offers, but has zero recorded external tissue-test pass validating whether a brand-new player understands Drop Skills, Graze CDR, and boss-only item drops within 5 minutes.
2. **[Minor] `[verified]` No in-game settings toggle or indicator for accessibility contrast / telegraph colorblind presets beyond Reduced Motion and Captions.**

## 13. Narrative Lead
1. **[Minor] `[verified]` Sacred victory line (`LOCKED_SACRED_VICTORY_LINE`) and milestone beats (`src/game/dacerd_story.mjs`, 123 lines) are wired, but late-game secret boss narrative payoffs (`porkking`, `storm`, `gatekeeper`) are thin pending Excel/encounter completion.**
2. **[Minor] `[verified]` No dedicated Bestiary/Codex unlock audit verifying all 30 boss lore entries and 233 item flavor texts display cleanly without truncation in `KIZUNA.html`.**

## 14. QA Lead
1. **[Ship-Blocker] `[verified]` `tests/p0_sandbox_projectiles_inventory.test.mjs` leaks an open child `server.js` handle and triggers 15-minute `RPC::DEADLINE_EXCEEDED` hangs/container rollbacks.** Observed directly during Phase 1 verification: all 9 tests passed in `6.09s`, then Node hung indefinitely waiting for the spawned `server.js` stdio/socket to close. *Rule broken:* Reliable, fast, deterministic QA verification harness.
2. **[Major] `[verified]` Full 34-level live browser playthrough & external fresh-player tissue test have not been executed end-to-end.** Current Chromium proof covers Title, Dev Tools modal, and Wave 1 combat projectiles only (`pipeline/current_resume_checkpoint.json:104`).
3. **[Major] `[verified]` Live Firestore Emulator security rules execution (`npm run test:firestore:emulator`) cannot run in the current container (Java runtime absent); only static ESLint + 16 static assertions pass.**

## 15. Release Lead (Steam School)
1. **[Ship-Blocker] `[verified]` Zero Steam/desktop build packaging or distribution pipeline exists.** `package.json` has only `"dev": "node server.js"`, `"start": "node server.js"`, and syntax-only `"build"`/`"lint"` (`node --check`). There is no Electron/Tauri/NW.js wrapper, no Steamworks SDK / AppID hook, no offline single-binary bundle, no crash-dump handler, and no packaged asset compression (347.6 MB raw JSON). *Rule broken:* Ship-ready Steam distribution for $3 Early Access / $5 Full Release.
2. **[Major] `[verified]` `CMP-02` Firestore security rules (`firestore.rules`) remain undeployed (`firestoreRulesDeployed: false`, held by Creator).** Must be deployed and verified before any live cloud-save build ships to external users.
3. **[Minor] `[verified]` No Steam store-page vertical slice checklist (capsule art, 60-second combat trailer capture, Early Access roadmap disclosure, controller/Steam Deck input baseline).**

---

## Phase 1 Severity Counts

| Severity | Count |
|---|---:|
| **Ship-Blocker** | **6** |
| **Major** | **18** |
| **Minor** | **15** |
| **Total Findings** | **39** |
