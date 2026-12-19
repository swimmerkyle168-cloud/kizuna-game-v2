# KIZUNA — Six-Month Post-Launch Premortem (Phase 3)

**Premise:** It is six months after launch and KIZUNA failed. Each department states only real, concrete failure modes (zero padding; departments with no real launch-killing failure state `None`). Every failure mode maps either to a **Worklist Task ID** (`SDT-01`–`SDT-13`) or to a **Documented Accepted Risk** requiring Chief Engineer sign-off.

---

## Department Failure Modes

1. **Team Lead / Producer:** *Premature batch-shipping without Creator cold-test gates.* Unreviewed boss reworks or unverified CMP changes shipped under time pressure, introducing visual/mechanical regressions that eroded player trust in week one. **Disposition:** Eliminated by **`SDT-02`** & **`SDT-12`**.
2. **Game Design Lead:** *Player melee feels detached from the avatar.* Because physical melee weapons spawn projectile bolts while ribbons are decorative, Diablo/Hades players complain that melee combat feels weightless and refund within 30 minutes. **Disposition:** Eliminated by **`SDT-03`**.
3. **Combat Systems Lead:** *Per-boss hitbox exceptions create "unfair death" Steam reviews.* Hardcoded exceptions (`isHoneyBearA01`, `isWobbleA01`, `roninA01`) drift from telegraphs during late-wave speedups, causing players to die outside visible danger edges and blame "broken hitboxes." **Disposition:** Eliminated by **`SDT-03`** & **`SDT-04`**.
4. **Items & Economy Lead:** *Unique items feel like stat spreadsheets instead of iconic Diablo 2 treasures.* Players drop 15 Uniques that look like recolored swords with different glows, killing the chase loop that retains ARPG players past hour 2. **Disposition:** Eliminated by **`SDT-09`**.
5. **Level & Encounter Lead:** *Secret levels disappoint the most dedicated players.* Players who hunt all 3 Tristram Summoning Stones or reach Storm Sovereign discover placeholder `attacks: {}` encounters (`EXCEL_SLOT_TBD`), turning KIZUNA's coolest secrets into negative Reddit/Steam posts. **Disposition:** Eliminated by **`SDT-10`** (and gated cleanly out of EA claims via Scope Call).
6. **Art Director:** *Screenshots fail the 2-second Steam capsule/trailer test.* Rejected Sev/SevF/Werewolf/Valkyrie avatars and generic glowing-orb projectiles make the game look like an amateur prototype next to its stunning approved bosses, crushing store-page conversion. **Disposition:** Eliminated by **`SDT-07`** & **`SDT-08`**.
7. **Animation Lead:** *Hilt-first boss swings go viral as comedy clips.* Reviewers zoom in on Sora (`-55` cells), Leviathan (`-47` cells), or Wobble (`-37` cells) swinging weapons backward by the handle, overshadowing KIZUNA's genuine dense-ASCII craft. **Disposition:** Eliminated by **`SDT-06`**.
8. **VFX & Telegraph Lead:** *Bullet-hell clutter hides lethal edges.* Without strict `AVOID`/`SOAK`/`SAFE` floor semantics drawn cleanly under sprites and synced to cast audio, players cannot distinguish lethal OHKs from safe/soak zones in Waves 16–31. **Disposition:** Eliminated by **`SDT-04`**.
9. **Audio Lead:** *Silent boss windups cause "came out of nowhere" hits.* Because `boss_director.mjs` emits zero cast-start audio cues, players watching their feet for bullets miss off-axis windups and blame unfair difficulty. **Disposition:** Eliminated by **`SDT-04`**.
10. **Engine & Performance Lead:** *Integrated-graphics stutter & 347 MB JSON parse freezes kill 60 FPS.* Parsing 15–21 MB raw JSON boss packs on wave transition freezes the main thread for 150–400ms and triggers Chrome/Electron OOM crashes on 8 GB laptops; per-frame drop/soul gradients compound frame drops. **Disposition:** Eliminated by **`SDT-05`** & **`SDT-11`**.
11. **Tools Lead:** *Single-source drift breaks a hotfix.* A patch updates `KIZUNA_CREATOR_SANDBOX.html` or `kizuna_items_db_233.mjs` without updating its `kizuna-2-handoff` mirror, causing hotfix regressions or broken asset exports mid-launch. **Disposition:** Eliminated by **`SDT-11`**.
12. **UI/UX Lead:** *First-five-minutes bounce.* Fresh players do not grasp Drop Skill combining, Graze Dash CDR, or why regular mobs don't drop gear, leading to early confusion and refunds before they ever reach Wave 5. **Disposition:** Eliminated by **`SDT-12`** (fresh-player tissue test).
13. **Narrative Lead:** *None* as a standalone launch-killing failure mode (the core lore, Dacerd quotes, and sacred victory line are intact; thin secret-boss dialogue is strictly downstream of `SDT-10`).
14. **QA Lead:** *Green unit tests mask real runtime crashes.* A hanging test harness (`p0_sandbox_projectiles_inventory.test.mjs`) causes skipped regression runs, and lack of a full 34-level live browser playthrough lets a Wave 16+ progression or save-resume bug reach paying players. **Disposition:** Eliminated by **`SDT-01`** & **`SDT-12`**.
15. **Release Lead:** *Players never find it — or cannot run it cleanly.* Shipping a browser-only `node server.js` build without a native Steam desktop wrapper, clear $3 Early Access roadmap, or discoverable store trailer/capsule results in <200 wishlists and near-zero organic Steam discovery ("players did not find it"). **Disposition:** Desktop packaging & store vertical slice eliminated by **`SDT-13`**; organic Steam discovery / marketing reach beyond store-page readiness is a **Documented Accepted Risk (Chief Engineer Sign-Off Required: Kyle)** since this team's scope excludes paid marketing/advertising.

---

## Ranked Premortem Risk Table (Likelihood × Damage, 1–5 Scale)

| Rank | Department | Failure Mode | Likelihood (1–5) | Damage (1–5) | Score (L×D) | Mitigation / Disposition |
|---:|---|---|---:|---:|---:|---|
| 1 | **Release Lead** | No native Steam desktop packaging & players never find the game on Steam | 5 | 5 | **25** | **`SDT-13`** (packaging/store slice) + **Accepted Risk** (external marketing — Creator sign-off) |
| 2 | **Art Director** | Rejected hero avatars (Sev/SevF/Werewolf/Valkyrie) & generic projectiles fail 2-second visual test | 5 | 4 | **20** | **`SDT-07`**, **`SDT-08`** |
| 3 | **Animation Lead** | 12 bosses swing weapons hilt-first on commit frames (`sora -55`, `leviathan -47`, `wobble -37`) | 5 | 4 | **20** | **`SDT-06`** |
| 4 | **Engine & Perf Lead** | 347.6 MB raw JSON parse stalls + per-frame gradients cause stutter/OOM on laptops | 4 | 5 | **20** | **`SDT-05`**, **`SDT-11`** |
| 5 | **QA Lead** | Hanging test harness & zero full-campaign live playthrough let Wave 16+ blockers ship | 4 | 5 | **20** | **`SDT-01`**, **`SDT-12`** |
| 6 | **Combat Systems Lead** | Per-boss hardcoded hitbox branches drift from telegraphs ("unfair hitbox" refunds) | 4 | 4 | **16** | **`SDT-03`**, **`SDT-04`** |
| 7 | **VFX & Audio Leads** | Silent boss windups & unstandardized floor telegraphs cause blind hits under clutter | 4 | 4 | **16** | **`SDT-04`** |
| 8 | **Level & Encounter Lead** | Players reach `EXCEL_SLOT_TBD` secret bosses (`porkking`/`hollowwarden`/`storm`) with empty attack kits | 4 | 4 | **16** | **`SDT-10`** (scoped cleanly to Full Release) |
| 9 | **Items & Economy Lead** | 233 Uniques read as recolored templates without aura, killing D2 loot chase | 4 | 3 | **12** | **`SDT-09`** |
| 10 | **Game Design Lead** | Player melee weapons fire projectiles instead of physical swept arcs (weightless feel) | 3 | 4 | **12** | **`SDT-03`** |
| 11 | **UI/UX Lead** | First-5-minutes confusion on Drop Skills, Graze CDR & boss-only loot drives early refunds | 3 | 4 | **12** | **`SDT-12`** (fresh-player tissue test) |
| 12 | **Team Lead / Producer** | Unapproved batches ship without Creator cold-test sign-off, causing regressions | 3 | 4 | **12** | **`SDT-02`**, **`SDT-12`** |
| 13 | **Tools Lead** | Duplicate Sandbox / Items DB mirror drift breaks hotfix packaging | 3 | 3 | **9** | **`SDT-11`** |
| 14 | **Narrative Lead** | *None* (standalone launch-killer; secret dialogue rides with `SDT-10`) | 1 | 1 | **1** | Downstream of **`SDT-10`** |
