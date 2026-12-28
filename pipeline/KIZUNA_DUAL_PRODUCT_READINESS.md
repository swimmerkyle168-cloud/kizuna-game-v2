# KIZUNA — Dual-Product Readiness Report

**Builder:** `scripts/build_dual_releases.mjs`  
**Legacy Clean-Room Builder:** `scripts/build_release.mjs` (maintained & passing)

## 1. Release Matrix
| Product | Directory | Version | Files | Size | Security Audit | Key Guarantee |
|---|---|---|---|---|---|---|
| **Product A** — KIZUNA Complete Edition | `dist/kizuna_game/` | `1.0.0-rc1` | 253 | 443.52 MB | PASS | Authoring tools (`src/forge/`, Sandbox, Character Forge, Inspector HTML, Gemini analyzer) strictly stripped |
| **Product B** — Anvil2D Creator Engine / Forge Suite | `dist/creator_engine/` | `1.0.0` | 26 | 0.57 MB | PASS | Zero KIZUNA leakage in `src/engine/` & standalone demo; zero external npm dependencies |

## 2. Protected SHA-256 Locks
- `pipeline/archive/KIZUNA_CREATOR_SANDBOX.pre_upgrade.html` — verified unchanged
- `KIZUNA_Complete_Edition.html` — verified unchanged
- `src/shared/kizuna_items_db_233.mjs` — verified unchanged

## 3. Readiness Caveat
- **Live YouTube Reference Video Analysis:** Ready in code (`src/server/gemini_video_analyzer.mjs`, gated by `requireDevToolsAccess`, zero API key UI), awaiting `GEMINI_API_KEY` in **Settings > Secrets**.
- **Release Execution Order:** Always run `node scripts/build_release.mjs` first, then `node scripts/build_dual_releases.mjs` so both `dist/kizuna_game/` and `dist/creator_engine/` remain populated.
