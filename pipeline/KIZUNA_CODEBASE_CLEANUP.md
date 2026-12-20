# KIZUNA — Codebase & Asset Hygiene Audit

- **Date:** 2026-12-20
- **Policy:** Consolidate active runtime, keep Creator tools & sandboxes functional, and protect immutable SHA-256 baselines (`tests/protected_baseline_lock.test.mjs`).

---

## 1. Runtime & Source Module Verification

- **`src/game/` Active Usage:** **`39 / 39`** `.mjs` runtime modules are actively referenced across `KIZUNA.html`, `server.js`, `src/`, `scripts/`, or `tests/` (`unrefGame: []`).
- **`src/shared/` Decoupling:** Runtime imports in `KIZUNA.html`, `src/game/`, and `src/forge/` depend on `src/shared/` rather than legacy `kizuna-2-handoff/` paths (`CMP-03`).
- **Root HTML Entry Surfaces (`6` tracked):**
  - Player Runtime: `KIZUNA.html` (`/` & `/index.html` route directly to `KIZUNA.html`)
  - Creator Tools: `KIZUNA_CREATOR_SANDBOX.html`, `KIZUNA_CHARACTER_FORGE.html`, `KIZUNA_COLD_REVIEW.html` (dev-gated; return HTTP `403` in production unless explicitly enabled)
  - Immutable Archive Reference: `KIZUNA_Complete_Edition.html` (SHA-256 locked)
  - Retired legacy preview HTML routes return HTTP `410` in `server.js`.

## 2. Asset & Script Preservation Discipline

- **Protected Immutable Assets (`6` Boss Packs + `4` Anchor Artifacts):** Byte-verified intact (`boss_ronin`, `boss_brinebeard`, `boss_frost`, `boss_lina_reverse`, `boss_vespa`, `boss_moonhowl`, `KIZUNA_Complete_Edition.html`, `KIZUNA_CREATOR_SANDBOX.html`, `src/shared/kizuna_items_db_233.mjs`, Valkyrie wings).
- **Tooling Scripts (`19` root scripts under `scripts/`):** Retained cleanly as bake, release-build, parity-audit, and proof-harness entrypoints; no protected assets or creator sandboxes deleted.
- **Transient Capture Rule:** Live Chromium verification screenshots are written to external AI Studio artifact folders (`qa_shots/`) so the Git worktree stays free of untracked PNG clutter.
