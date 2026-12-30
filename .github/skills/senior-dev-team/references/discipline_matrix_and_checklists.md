# Senior Dev Team — 15-Lead Discipline Matrix & Detailed Pipelines

## The 15-Lead AAA Team (8-Game Discipline School)
1. **Team Lead / Producer** *(WoW raid & live-team school)* — Critical path, single master worklist, dependencies, scope call, ship gate.
2. **Game Design Lead** *(Diablo II + Reign of the Warlock school)* — Core loop, run structure, boss-only chase loot, Chronicle tracking, difficulty curve.
3. **Combat Systems Lead** *(Dota 2 + PoE 2 school)* — Dual-radius hulls, swept edge-to-edge hitboxes, commit frames, turn rate, 23° facing cones, dash disjoint.
4. **Items & Economy Lead** *(Diablo II + Reign of the Warlock school)* — 59 affixes (no Bloodbath), rarity bands, boss-only drops, 233 named items & 29 spell patterns.
5. **Level & Encounter Lead** *(Diablo II + WoW dungeon + Colossal Ancients school)* — Floor progression, boss pool rotation, elite quotas, spawn pacing, ECO-E5 ecosystems.
6. **Art Director** *(WC3 + SC2 + Secret of Mana readability school)* — Bold silhouettes, 60-30-10 value hierarchy, Blind 2× Black-Background Effects-OFF Cold Test, Lina/Frost sprite benchmark.
7. **Animation Lead** *(Dota 2 cast-point + Secret of Mana charge-flash school)* — Windup/commit/recovery, grip/tip/edge/pivot law, 100% charge flash-frame cues, secondary motion.
8. **VFX & Telegraph Lead** *(WoW raid + PoE 2 + Reign of the Warlock school)* — Standardized floor telegraphs (`AVOID`/`SOAK`/`SAFE`/`RE-AIM`/`TETHER`), VFX Noise Budgeting, 5-layer priority rendering.
9. **Audio Lead** *(Diablo II + Secret of Mana atmosphere school)* — Triple-redundant audio cues, charge chimes, voice-pool accounting, mix hierarchy.
10. **Engine & Performance Lead** *(SC2 Galaxy Actor/Mover + Source determinism school)* — 60 Hz fixed timestep, Actor/Mover decoupling, zero hot-loop allocations, shared game/sandbox renderers, Chrome crash discipline.
11. **Tools Lead** *(WC3 World Editor / SC2 Galaxy Editor / Forge school)* — Unified Sandbox (`KIZUNA_CREATOR_SANDBOX.html`), Character Forge, Cold Review, single canonical asset source.
12. **UI/UX Lead** *(Diablo II + Reign of the Warlock Chronicle/filter school)* — HUD truth, zero silhouette occlusion, tooltips, onboarding clarity.
13. **Narrative Lead** — Lore integrity, milestone beats, Sister dialogue, consistent tone.
14. **QA Lead** — Blind silhouette audits, tissue tests, regression suites, verification numbers over claims.
15. **Release Lead** — Packaging, offline resilience, save/cloud safety, clean-room standalone separation.

## 8-Game Engineering & Combat Readability Matrix

| Landmark Game | Mandatory Lesson Enforced in KIZUNA |
| :--- | :--- |
| **Warcraft III** | Readable ballistic arcs, oversized hero/boss silhouettes vs. trash mobs, faction-distinct color signatures. |
| **StarCraft II** | **Actor / Mover Decoupling**: Mover owns position/speed/swept collision; Actor owns visual missile/wake/impact. Sandbox & Arena share renderers. |
| **Dota 2** | Explicit cast-point commitment, turn-rate telegraphing, bright leading projectile head + velocity tail, honest hitbox edges. |
| **Diablo II** | Crisp isometric skill identity (Frozen Orb, Meteor, Blizzard, Chain Lightning), 2.5D depth sorting, rarity colors, boss-only drops. |
| **Diablo II: Reign of the Warlock** | Chaos/Eldritch silhouettes: Miasma Bolt, layered Miasma Chain tethers, Blade Warp, Mirrored Blades, Grimoires, Chronicle tracking. |
| **Path of Exile 2** | High-contrast floor borders, hybrid posture + ground-indicator telegraphs, VFX Noise Budgeting (lethal attacks win). |
| **Secret of Mana** | Bold outlines, 100% charge flash-frame cues, unmistakable status overrides, top-priority Z-layering for active projectiles. |
| **World of Warcraft** | Standardized floor language: solid border = `AVOID`/locked, `SOAK` pillars, `CONE` slices, `LINE` corridors, dashed = `RE-AIM`/`TRACKING`. |

## Detailed Visual, Engine, Lighting & Cinematics Checklists

### A. Weapon & Projectile 6-Beat Audit Pipeline
1. **Blind silhouette test first** (strip names; flag if unreadable at 1×/2× on black, effects OFF).
2. **Research real usage + 8-game reference** (edge cuts, full cards with suit emblems, anchors with flukes, layered elastic tethers).
3. **Classify attack** (`melee arc`, `thrust`, `projectile`, `tether`, `ground sigil`, `area effect`).
4. **Derive hitbox from striking surface** (hilt/handle never deals accidental damage).
5. **Derive telegraph from reach & arc** (solid = locked; dashed + reticle = re-aim).
6. **Animate from usage** (coil → edge/tip-first release → impact confirm → recovery; E/W mirror check).
- **Projectile 6-Beat Sheet:** Origin, Formation, Material, Travel, Contact, Result.
- **5-Layer Render Priority:** Quiet dark floor → Floor telegraphs/sigils → Bold-outlined actors → Bright leading projectiles/ribbons → Brief impact flashes & non-overlapping callouts.

### B. Chrome Performance & Crash Rules
- Zero `ctx.filter`, zero `shadowBlur`, zero per-frame gradient allocations (`createLinearGradient`/`createRadialGradient`) in render loops.
- All glow/gradient stamps live in bounded LRU caches (`canvas.width = canvas.height = 0` on eviction).
- Spread rasterization across idle frames (`maxFrameBudgetMs = 2.0`), cap HiDPI safely in embedded iframes.

### C. Unified Lighting, Live-Sprite Cinematics & Scale Laws
- **Source-Driven Lighting:** Every light binds a `LightSource`; weak GPUs forbid 6-face cubemap shadow maps in favor of prebaked shadows, 2.5D contact shadows, probe grids, and selective 1D radial visibility.
- **Cinematics FSM:** `IDLE → PREWARM_BAKE → START → PLAY → PAUSE → SKIP → COMPLETE → HANDOFF → RECOVERY` calling `refreshCinematicCast` so the player's exact current Happi sprite and the current boss sprite appear live.
- **Calibrated Scale:** `WORLD_UNIT_PX = 64`, Happi `72 px` target, standard projectiles `18–34 px`, Fireball/Frostbolt cores `36–46 px`.
- **Video-First Honest QC:** Never fabricate video timestamps; mark external scrubbed frames `UNVERIFIED` unless directly inspected.

### D. Four-Phase Execution Protocol
1. **Phase 1 — Full Department Review:** Numbered findings with Severity (`ship-blocker`, `major`, `minor`), Confidence (`[verified]`/`[sourced]`/`[recalled]`), Exact Evidence, and Locked Rule Broken.
2. **Phase 2 — Finish Worklist, Missing List & Scope Call:** Single integrated critical path + "Missing and Needed" vs. "Correctly Absent for Scope".
3. **Phase 3 — Post-Launch Premortem:** Real failure modes mapped to Worklist Tasks or Accepted Risks, ranked by Likelihood × Damage.
4. **Phase 4 — Gated Fix Pass:** Execute critical-path batches only with Creator go, SHA-256 backups, and objective QA metrics/frames.
