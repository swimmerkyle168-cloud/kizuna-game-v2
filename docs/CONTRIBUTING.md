# Contributing to KIZUNA

## Engineering Principles

1. **Optimize for the next reader.** Keep exports focused, name functions after domain intent, and avoid clever abstractions where plain typed data works.
2. **Preserve behavior during refactors.** Make small, verified changes backed by `npm run test:all` rather than sweeping rewrites.
3. **Respect layer boundaries.** Core (`src/engine/`) and shared (`src/shared/`) modules never import renderers or Forge tools. Gameplay (`src/game/`) never imports `src/forge/` or legacy `kizuna-2-handoff/`.
4. **Never break hot-loop invariants.** No `ctx.filter`, no `shadowBlur`, no per-frame gradient allocation, no `.filter(` inside `combat_engine.mjs` ticks, and no `drawActors.sort` inside `arena_renderer.mjs`.
5. **Respect SHA-256 protected locks.** Never edit locked baseline packs (`ronin`, `brinebeard`, `frost`, `lina_reverse`, `vespa`, `moonhowl`), `KIZUNA_Complete_Edition.html`, `KIZUNA_CREATOR_SANDBOX.html`, or `src/shared/kizuna_items_db_233.mjs`. Extend Sandbox features via `src/forge/sandbox_calibration_overlay.mjs`.
6. **Never invent unapproved content.** Keep `Storm Sovereign` explicitly flagged `EXCEL_SLOT_TBD` until the Creator specifies its design.

## How to Add or Modify Features Safely

### Adding a Boss Attack
1. Update the boss entry in `src/game/boss_attack_catalog.mjs` (keep canonical projectile keys non-empty).
2. Add or adjust its spatial envelope in `src/game/attack_spatial_contract.mjs`.
3. Wire its timeline slot in `src/game/boss_director.mjs` with explicit telegraph warning frames (`unwarnedHazardSlots === 0` for non-protected bosses).
4. Validate with `tests/kizuna_boss_attack_recovery.test.mjs` and inspect in `KIZUNA_CREATOR_SANDBOX.html` (`Insights` panel).

### Adding or Modifying Boundary Data
1. Update or validate against the corresponding contract in `src/shared/boundary_schemas.mjs`.
2. Add valid + adversarial (`NaN`, `Infinity`, missing ID, wrong schema version) assertions to `tests/architecture_boundaries_and_schemas.test.mjs`.

### Adding a New Test or Verification Script
- Place unit/integration/contract tests in `tests/*.test.mjs` using `node:test` and `node:assert/strict`.
- Use `scripts/tools/run_playwright_bounded.mjs` for any headless Chromium verification (single-browser lock + guaranteed teardown).

## Pre-Completion Checklist

- [ ] `npm run test:all` passes with 0 failures
- [ ] `npm run build` and `npm run lint` pass
- [ ] `tests/protected_baseline_lock.test.mjs` confirms all protected SHA-256 locks intact
- [ ] `tests/architecture_boundaries_and_schemas.test.mjs` confirms zero forbidden imports
- [ ] `pipeline/KIZUNA_COMPLETION_WORKLIST.json` and `pipeline/current_resume_checkpoint.json` updated (never invent a new master worklist)
- [ ] Any security-relevant route/rule change verified against `server.js` production gating and `firestore.rules` ESLint
