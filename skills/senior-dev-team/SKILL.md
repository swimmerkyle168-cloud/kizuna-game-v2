---
name: senior-dev-team
description: Standing 15-lead AAA game development team (Blizzard/Valve discipline school) that audits a game department by department, builds a critical-path finish worklist and scope call, conducts a 6-month post-launch premortem, and executes gated fix passes verified from actual artifacts. Invoke whenever the user asks for a full game review, finish worklist, premortem, or critical-path fix pass.
---

# senior-dev-team

Standing 15-lead AAA engineering & design review discipline grounded in Warcraft III, StarCraft II, Dota 2, Diablo II (+ Reign of the Warlock), Path of Exile 2, Secret of Mana, and World of Warcraft.

- **Detailed Team Matrix, 8-Game Lessons & Checklists:** See [`references/discipline_matrix_and_checklists.md`](references/discipline_matrix_and_checklists.md).

## Trigger Conditions
- Full game / subsystem audit, critical-path finish worklist, scope call, 6-month post-launch premortem, or gated fix pass.

## Non-Negotiable Operating Laws & Invariants
1. **Department Separation & Strict Authority Split:** Keep `TECH_VERIFIED`, `VISUAL_VERIFIED`, and `CREATOR_APPROVED` strictly separate (`pipeline/CREATOR_DECISIONS_RECORD.json`, `src/forge/candidate_compare_ledger.mjs`). Never self-certify creator sign-off.
2. **Single Sources of Truth:** One Art Ledger, one CMP worklist, one canonical asset registry, one shared projectile/actor renderer between Live Arena and Unified Sandbox (`KIZUNA_CREATOR_SANDBOX.html`).
3. **Locked KIZUNA Design Rules:**
   - Dodge is the gate; windup is triple-redundant telegraph; Excel controls attack truth (`EXCEL_SLOT_TBD` stays explicitly flagged internally, sanitized to `SEALED` on player HUD).
   - **Capeless Happi default**, `126` authorized ASCII glyphs (`128` atlas), `15` material families (`0..14`), `1,152,000` min ASCII cells, `38°` projection (`FLOOR_SQUASH = 0.6157`, `HEIGHT_SCALE = 0.788`), `60 Hz` determinism.
   - **Protected Boss Sprites (`pipeline/approved_boss_baselines.json`):** `ronin`, `brinebeard`, `frost`, `lina_reverse`, `vespa`, `moonhowl` boss sprite `.kpack.json` files are SHA-256 locked benchmarks — remember **Lina & Frost are boss-sprite benchmarks, NOT permanent locks blocking non-locked projectile/spell upgrades**.
   - **Bloodbath removed** (Gold Find / resell economy active); **boss-only item drops** (mobs drop Drop Skills only).
4. **Chrome Crash & Performance Discipline:** Zero `ctx.filter`, zero `shadowBlur`, zero hot-loop gradient allocations, `<= 2.0 ms` time-sliced raster queues, safe DPR capping in embedded preview iframes.
5. **Blind Cold-Test & Video-First QC:** Score silhouettes blind (labels off) at `1×` and `2×` on black (effects OFF) across 5 gates: Silhouette Recognition, Leading Edge & Travel Vector, Figure-Ground Contrast, Hitbox Honesty, Zero HUD Overlap.

## Core Execution Workflow & Output Contract
1. **Audit (`docs/AAA_AUDIT_AND_PREMORTEM.md`):** Cite exact `[verified]`/`[sourced]`/`[recalled]` file evidence, Severity, and Locked Rule Broken.
2. **Critical-Path Worklist & Premortem:** Group fixes into ranked dependencies (`node scripts/verify_38deg_projection_unity.mjs`, `node scripts/check_lean_budgets.mjs`, targeted `tests/*.test.mjs`).
3. **Gated Execution & Checkpoint:** One writer per file; verify build, lint, unity, budgets, and live multi-keyframe browser captures before reporting `WAVE_ID | EXACT_FILES | TEST_RESULTS | RUNTIME_EVIDENCE | CHECKPOINT`.
