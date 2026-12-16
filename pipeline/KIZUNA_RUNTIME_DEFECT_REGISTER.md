# KIZUNA Runtime Defect Register (Wave 1 Calibration)

**Status:** `EXECUTED_PASS_PENDING_CREATOR_REVIEW`

| ID | Priority | System | Defect Summary | Wave 1 Resolution |
| --- | --- | --- | --- | --- |
| DEF-001 | P0 | `combat_engine.mjs`, `boss_director.mjs` | Moving melee lunges detached hitboxes from boss body | Added `followBossMotion`, `chargeSpanPx`, `weaponReachPx`, `lockedAngle`; live swept melee capsule tracks boss motion strictly inside locked telegraph corridor (verified on King Wobble `A01` & Honeybear `A01`). |
| DEF-002 | P0 | `boss_director.mjs`, `attack_spatial_contract.mjs` | Missing explicit Target-Lock lifecycle | Implemented `TRACKING -> LOCKED -> RELEASED` state machine with `lockedCastAngle`, `lockedTargetX/Y`, `originAnchorX/Y`; zero post-lock homing. |
| DEF-003 | P0 | `boss_director.mjs` | Projectile overrun beyond telegraph reach | Clamped `maxRangePx` & lifetime across King Wobble, Honeybear, and post-Vespa projectiles. |
| DEF-004 | P0 | `arena_renderer.mjs`, `attack_spatial_contract.mjs` | Missing 2.5D feet-Y depth sort, aerial `liftY`, and scale guard | Implemented feet-Y actor sorting, `liftY` sprite elevation with ground-anchored shrinking shadow, and `computeBossFrameScaleFactor` (protected benchmarks locked at `1.0x`). |
| DEF-005 | P1 | `combat_engine.mjs` | Missing `PUSH`/`PULL`/`POISON` statuses & `thorns`/`dashChargeMax` affixes | Wired all three statuses, thorns reflection, and multi-charge dashes (up to 3) directly in combat simulation. |
| DEF-006 | P0 | `item_art_engine.mjs` | Generic procedural appearance on Unique+ items | Added 8 Global Craft Traditions (`direct_copy_prohibited: true`), 5 mechanical stone settings, 3 metallurgy presets, cultural surface overlays, and 8 Blind Calibration Items (`IoU < 0.80`, `233/233` Aura-OFF unique). |
| DEF-007 | P0 | `core_heroes.kpack.json`, `hero_avatar_rig.mjs` | Baked hero weapons & upright humanoid Werewolf | Reconstructed unarmed Sev, distinct female SevF (`IoU 0.684`), and Hunched Digitigrade Werewolf (`IoU 0.453`), preserved Fire/Ice Valkyrie wings, and upgraded rig to 8 states + calibrated sockets. |
